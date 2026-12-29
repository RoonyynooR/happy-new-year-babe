'use strict';
const fs = require('fs');
const path = require('path');
const express = require('express');
const core = require('./core');

const COOKIE = 'hny_session';
const SESSION_HOURS = 12;
const WINDOW = 15 * 60 * 1000;

function createApp({
  passwordHash, secret, preview = false, production = false,
  now = Date.now, configFile, mediaDir = path.join(core.ROOT, 'media'),
}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // hosting providers sit one proxy in front of the app
  const config = () => core.loadConfig(configFile);
  const unlocked = cfg => preview || now() >= core.targetTime(cfg); // SERVER clock only

  app.use((req, res, next) => {
    res.set({
      'X-Robots-Tag': 'noindex, nofollow, noarchive, noimageindex',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    });
    if (production) res.set('Strict-Transport-Security', 'max-age=31536000');
    next();
  });

  // Only design files live here: no photos, videos, music or letter.
  app.use(express.static(path.join(core.ROOT, 'public'), { index: false, setHeaders: r => r.set('Cache-Control', 'public, max-age=300') }));

  const cookieOf = req => (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  const session = req => core.readToken(cookieOf(req), now(), secret, passwordHash);
  const cookieOptions = req => ({ httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/' });

  const escape = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const view = name => fs.readFileSync(path.join(core.ROOT, 'views', name), 'utf8');

  app.get('/', (req, res) => {
    const cfg = config();
    const fill = html => html.replace(/{{TITLE}}/g, () => escape(cfg.title))
      .replace('{{BODY_CLASS}}', [cfg.animations === false ? 'no-motion' : '', cfg.snowfall === false ? 'no-snow' : ''].join(' ').trim());
    if (!unlocked(cfg)) return res.send(fill(view('countdown.html')));
    const s = session(req);
    const remembered = Boolean(s && s.remember && cfg.allowRememberMe);
    if (!remembered) res.clearCookie(COOKIE, cookieOptions(req)); // every new visit asks again
    res.send(fill(view('site.html'))
      .replace('{{AUTHED}}', remembered ? '1' : '0')
      .replace('{{REMEMBER}}', cfg.allowRememberMe ? '' : 'hidden'));
  });

  app.get('/api/state', (req, res) => {
    const cfg = config();
    res.json({ unlocked: unlocked(cfg), msRemaining: Math.max(0, core.targetTime(cfg) - now()) });
  });

  // Brute-force protection: 8 wrong tries per visitor, 100 in total, per 15 minutes.
  const fails = new Map();
  let total = { n: 0, until: 0 };
  const entry = ip => {
    const e = fails.get(ip);
    return e && e.until > now() ? e : { n: 0, until: now() + WINDOW };
  };

  app.post('/api/login', express.json({ limit: '2kb' }), (req, res) => {
    const cfg = config();
    if (!unlocked(cfg)) return res.status(403).json({ error: 'Not yet ❤️' });
    if (total.until <= now()) total = { n: 0, until: now() + WINDOW };
    const e = entry(req.ip);
    if (e.n >= 8 || total.n >= 100) return res.status(429).json({ error: 'Too many tries. Please wait 15 minutes.' });
    const password = req.body && req.body.password;
    if (typeof password !== 'string' || !password || password.length > 200 || !core.verifyPassword(password.trim(), passwordHash)) {
      e.n++; total.n++; fails.set(req.ip, e);
      if (fails.size > 5000) fails.clear();
      return res.status(401).json({ error: 'That isn’t quite it… try again ❤️' });
    }
    fails.delete(req.ip);
    const remember = Boolean(cfg.allowRememberMe && req.body.remember === true);
    const life = remember ? (cfg.rememberMeDays || 30) * 86400e3 : SESSION_HOURS * 3600e3;
    res.cookie(COOKIE, core.makeToken(now() + life, remember, secret, passwordHash),
      { ...cookieOptions(req), ...(remember ? { maxAge: life } : {}) });
    res.json({ ok: true });
  });

  app.post('/api/logout', (req, res) => { res.clearCookie(COOKIE, cookieOptions(req)); res.json({ ok: true }); });

  // Everything below needs: countdown finished AND correct password.
  const guard = (req, res, next) => {
    if (!unlocked(config())) return res.status(403).json({ error: 'locked' });
    if (!session(req)) return res.status(401).json({ error: 'password required' });
    next();
  };
  const lists = cfg => ({
    photos: core.listMedia('photos', cfg.photos, mediaDir),
    videos: core.listMedia('videos', cfg.videos, mediaDir),
    music: cfg.musicFile ? core.listMedia('music', [cfg.musicFile], mediaDir) : [],
  });
  const url = (type, file) => `/media/${type}/${encodeURIComponent(file)}`;

  app.get('/api/content', guard, (req, res) => {
    const cfg = config();
    const m = lists(cfg);
    const pack = type => m[type].map(x => ({ src: url(type, x.file), caption: x.caption || '' }));
    res.json({
      title: cfg.title,
      photos: pack('photos'),
      videos: pack('videos'),
      music: pack('music')[0]?.src || null,
      volume: Math.min(1, Math.max(0, Number(cfg.musicVolume ?? 0.1))),
      secondsPerPhoto: Number(cfg.secondsPerPhoto) || 5,
      letter: String(cfg.letter || ''),
      signature: String(cfg.letterSignature || ''),
    });
  });

  app.get('/media/:type/:file', guard, (req, res) => {
    const { type, file } = req.params;
    const all = Object.hasOwn(lists(config()), type) ? lists(config())[type] : [];
    if (!all.some(x => x.file === file)) return res.sendStatus(404); // only listed files can be served
    res.sendFile(file, {
      root: path.join(mediaDir, type), // sendFile supports "Range", which iPhone video needs
      cacheControl: false,
      headers: { 'Cache-Control': 'private, no-cache' },
    });
  });

  app.use((req, res) => res.sendStatus(404));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (!err.status || err.status >= 500) console.error(err);
    res.status(err.status || 500).json({ error: 'Something went wrong' });
  });
  return app;
}

module.exports = { createApp };

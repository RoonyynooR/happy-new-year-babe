'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');

/* ---------- config (re-read on every request so edits show up immediately) ---------- */
let lastGood = null;
function loadConfig(file = path.join(ROOT, 'config.js')) {
  try {
    delete require.cache[require.resolve(file)];
    const cfg = require(file);
    if (Number.isNaN(targetTime(cfg))) throw new Error('countdownTarget is not a valid date');
    lastGood = cfg;
  } catch (err) {
    console.error('\n⚠️  There is a mistake in config.js:', err.message, '\n');
    if (!lastGood) throw err;
  }
  return lastGood;
}

/* ---------- time zone: turn "2027-01-01T00:00:00 in Africa/Cairo" into a real instant ---------- */
function offsetMs(instant, timeZone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(instant)).map(x => [x.type, x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instant / 1000) * 1000;
}
function targetTime(cfg) {
  const wall = Date.parse(cfg.countdownTarget + 'Z');
  if (Number.isNaN(wall)) return NaN;
  let t = wall - offsetMs(wall, cfg.timeZone);
  t = wall - offsetMs(t, cfg.timeZone); // second pass handles daylight-saving edges
  return t;
}

/* ---------- media ---------- */
const TYPES = {
  photos: /\.(jpe?g|png|webp|gif|avif)$/i,
  videos: /\.(mp4|m4v|webm)$/i,
  music: /\.(mp3|m4a)$/i,
};
function listMedia(type, wanted, mediaDir) {
  let files = [];
  try { files = fs.readdirSync(path.join(mediaDir, type)).filter(f => TYPES[type].test(f)); } catch { /* no folder */ }
  if (wanted && wanted.length) {
    return wanted.map(x => (typeof x === 'string' ? { file: x } : x)).filter(x => {
      if (files.includes(x.file)) return true;
      console.warn(`⚠️  config.js lists "${x.file}" but it is not in media/${type}/ (names are case-sensitive)`);
      return false;
    });
  }
  const own = files.filter(f => !f.startsWith('placeholder'));
  return (own.length ? own : files)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map(file => ({ file }));
}

/* ---------- password + sessions ---------- */
function hashPassword(password, salt = crypto.randomBytes(16)) {
  const key = crypto.scryptSync(password.normalize('NFC'), salt, 64);
  return `scrypt:${salt.toString('hex')}:${key.toString('hex')}`;
}
function verifyPassword(password, stored) {
  const [kind, salt, key] = String(stored).split(':');
  if (kind !== 'scrypt' || !salt || !key) return false;
  const a = Buffer.from(hashPassword(password, Buffer.from(salt, 'hex')).split(':')[2], 'hex');
  const b = Buffer.from(key, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
// The signature includes the password hash, so changing the password logs everyone out.
const sign = (data, secret, hash) => crypto.createHmac('sha256', secret).update(data + '|' + hash).digest('base64url');
function makeToken(expires, remember, secret, hash) {
  const data = `${expires}.${remember ? 1 : 0}`;
  return `${data}.${sign(data, secret, hash)}`;
}
function readToken(token, now, secret, hash) {
  const [exp, rem, sig] = String(token || '').split('.');
  if (!sig) return null;
  const good = Buffer.from(sign(`${exp}.${rem}`, secret, hash));
  const got = Buffer.from(sig);
  if (got.length !== good.length || !crypto.timingSafeEqual(got, good)) return null;
  if (now > Number(exp)) return null;
  return { remember: rem === '1' };
}

module.exports = { ROOT, loadConfig, targetTime, listMedia, hashPassword, verifyPassword, makeToken, readToken };

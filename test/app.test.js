'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../server/app');
const core = require('../server/core');

const cfg = core.loadConfig();
const target = core.targetTime(cfg);
const hash = core.hashPassword('test-secret-word');

async function start(opts = {}) {
  const clock = { t: target + 1000 };
  const app = createApp({ passwordHash: hash, secret: 'x'.repeat(40), now: () => clock.t, ...opts });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = (p, headers) => fetch(base + p, { headers });
  const login = password => fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
  });
  return { clock, get, login, close: () => server.close() };
}
const cookie = r => r.headers.get('set-cookie').split(';')[0];
const media = '/media/photos/placeholder-1.jpg';

test('target is midnight in Cairo (UTC+2 in winter)', () => {
  assert.strictEqual(new Date(core.targetTime({ countdownTarget: '2027-01-01T00:00:00', timeZone: 'Africa/Cairo' })).toISOString(), '2026-12-31T22:00:00.000Z');
});

test('before midnight: countdown only, nothing else opens, even with the right password', async t => {
  const s = await start(); t.after(s.close);
  s.clock.t = target - 1000;
  const page = await (await s.get('/')).text();
  assert.match(page, /page-countdown/);
  assert.doesNotMatch(page, /password/i);
  assert.strictEqual((await s.login('test-secret-word')).status, 403);
  assert.strictEqual((await s.get('/api/content')).status, 403);
  assert.strictEqual((await s.get(media)).status, 403);
  s.clock.t = target;
  assert.match(await (await s.get('/')).text(), /id="password"/);
});

test('password protects the content and media', async t => {
  const s = await start(); t.after(s.close);
  assert.strictEqual((await s.get('/api/content')).status, 401);
  assert.strictEqual((await s.get(media)).status, 401);
  assert.strictEqual((await s.get(media, { Cookie: 'hny_session=9999999999999.0.forged' })).status, 401);
  assert.strictEqual((await s.login('wrong')).status, 401);
  const ok = await s.login('test-secret-word');
  assert.strictEqual(ok.status, 200);
  assert.match(ok.headers.get('set-cookie'), /HttpOnly/i);
  const headers = { Cookie: cookie(ok) };
  const content = await (await s.get('/api/content', headers)).json();
  assert.strictEqual(content.volume, 0.1);
  for (const url of [content.music, ...content.photos.map(p => p.src), ...content.videos.map(v => v.src)]) {
    assert.strictEqual((await s.get(url, headers)).status, 200, url);
  }
  const part = await s.get(content.videos[0].src, { ...headers, Range: 'bytes=0-99' });
  assert.strictEqual(part.status, 206);
  s.clock.t += 13 * 3600e3;
  assert.strictEqual((await s.get('/api/content', headers)).status, 401, 'session expires');
});

test('private files cannot be reached directly', async t => {
  const s = await start(); t.after(s.close);
  const headers = { Cookie: cookie(await s.login('test-secret-word')) };
  for (const p of ['/config.js', '/.env', '/server/app.js', '/media/photos/..%2F..%2Fconfig.js', '/media/__proto__/x', '/photos/placeholder-1.jpg']) {
    assert.strictEqual((await s.get(p, headers)).status, 404, p);
  }
  assert.match((await s.get('/')).headers.get('x-robots-tag'), /noindex/);
});

test('guessing is slowed down', async t => {
  const s = await start(); t.after(s.close);
  for (let i = 0; i < 8; i++) assert.strictEqual((await s.login('nope')).status, 401);
  assert.strictEqual((await s.login('test-secret-word')).status, 429);
  s.clock.t += 16 * 60e3;
  assert.strictEqual((await s.login('test-secret-word')).status, 200);
});

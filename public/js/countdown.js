/* The server decides the time. The phone's clock is never used:
   we ask the server how long is left, then count with a stopwatch (performance.now). */
(() => {
  let end = null, done = false, checking = false;
  const el = id => document.getElementById(id);

  async function sync() {
    if (checking || done) return;
    checking = true;
    try {
      const r = await fetch('/api/state', { cache: 'no-store' });
      const s = await r.json();
      if (s.unlocked) finish();
      else end = performance.now() + s.msRemaining;
    } catch { /* offline: keep counting, try again later */ }
    checking = false;
  }
  function finish() {
    done = true;
    ['d', 'h', 'm', 's'].forEach(k => { el(k).textContent = '00'; });
    document.querySelector('.stage').classList.add('leaving');
    setTimeout(() => location.reload(), 1100);
  }
  function tick() {
    if (done || end === null) return;
    const left = Math.max(0, end - performance.now());
    const s = Math.ceil(left / 1000);
    const v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
    for (const k in v) el(k).textContent = String(v[k]).padStart(2, '0');
    if (left === 0) sync();
  }
  sync().then(tick);
  setInterval(tick, 250);
  setInterval(sync, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  addEventListener('pageshow', sync);
})();

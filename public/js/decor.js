/* Draws all the Christmas decorations (no image files needed). */
(() => {
  let seed = 7; // fixed "random" so the decorations look the same every visit
  const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const f = n => n.toFixed(1);
  const greens = ['#3f5c43', '#5b7a5c', '#6f8b67', '#4f6b52'];
  const still = document.body.classList.contains('no-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  function branch(x1, y1, cx, cy, x2, y2) {
    let out = `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="#7a5c3e" stroke-width="2"/>`;
    for (let i = 0; i < 34; i++) {
      const t = i / 34, u = 1 - t;
      const x = u * u * x1 + 2 * u * t * cx + t * t * x2, y = u * u * y1 + 2 * u * t * cy + t * t * y2;
      const dir = Math.atan2(2 * u * (cy - y1) + 2 * t * (y2 - cy), 2 * u * (cx - x1) + 2 * t * (x2 - cx));
      for (const side of [-1, 1]) {
        const a = dir + side * rnd(.6, 1.05), len = rnd(13, 27) * (1 - t * .45);
        out += `<path d="M${f(x)} ${f(y)}l${f(Math.cos(a) * len)} ${f(Math.sin(a) * len)}" stroke="${greens[i % 4]}" stroke-width="1.3" stroke-linecap="round"/>`;
      }
    }
    return out;
  }
  const bauble = (x, y, r, c) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 4}" fill="#fff" opacity=".7"/><rect x="${x - 2.5}" y="${y - r - 4}" width="5" height="5" fill="#b8944f"/>`;

  const corner = cls => `<svg class="corner ${cls}" viewBox="0 0 220 220">
    ${branch(0, 14, 90, 8, 196, 58)}${branch(14, 0, 12, 100, 62, 190)}${branch(0, 0, 55, 45, 112, 108)}
    <path d="M62 34V58" stroke="#b8944f"/>${bauble(62, 68, 11, '#a63d47')}${bauble(34, 88, 8, '#c9a45c')}
    <circle cx="28" cy="28" r="6" fill="#a63d47"/><circle cx="40" cy="24" r="5" fill="#b9505a"/><circle cx="34" cy="39" r="5" fill="#8f333c"/></svg>`;

  function lights() {
    const w = Math.max(320, innerWidth), span = w / Math.ceil(w / 130);
    let wire = '', bulbs = '';
    for (let x = 0, n = 0; x < w - 1; x += span) {
      wire += `M${f(x)} 4Q${f(x + span / 2)} 40 ${f(x + span)} 4`;
      for (const t of [.22, .5, .78]) {
        const bx = x + span * t, by = 4 * (1 - t) * (1 - t) + 80 * t * (1 - t) + 4 * t * t + 5;
        bulbs += `<circle class="glow twinkle" style="animation-delay:-${f((n % 7) * .5)}s" cx="${f(bx)}" cy="${f(by)}" r="10"/><ellipse class="bulb" cx="${f(bx)}" cy="${f(by)}" rx="2.8" ry="4"/>`;
        n++;
      }
    }
    return `<svg class="lights" viewBox="0 0 ${w} 56" preserveAspectRatio="none"><path d="${wire}" fill="none" stroke="#9c8660" stroke-width="1"/>${bulbs}</svg>`;
  }

  function tree() {
    let out = '<svg viewBox="0 0 240 300"><rect x="108" y="258" width="24" height="26" fill="#8a6846"/><ellipse cx="120" cy="287" rx="74" ry="7" fill="#000" opacity=".06"/>';
    // layers of needles, top to bottom
    const tiers = [[34, 108, 46], [72, 160, 68], [118, 214, 88], [164, 264, 106]];
    tiers.slice().reverse().forEach(([top, bottom, half]) => {
      out += `<path d="M120 ${top}Q${120 - half * .35} ${bottom - 30} ${120 - half} ${bottom}Q120 ${bottom - 16} ${120 + half} ${bottom}Q${120 + half * .35} ${bottom - 30} 120 ${top}Z" fill="#587457"/>`;
      for (let i = 0; i < 150; i++) {
        const t = Math.sqrt(rnd()), x = 120 + rnd(-1, 1) * half * t, y = top + (bottom - top - 8) * t;
        out += `<path d="M${f(x)} ${f(y)}l${f((x - 120) * .07 + rnd(-3, 3))} ${f(rnd(4, 10))}" stroke="${greens[i % 4]}" stroke-width="1.6" stroke-linecap="round"/>`;
      }
      out += `<path d="M${120 - half * .7} ${bottom - 30}Q120 ${bottom + 2} ${120 + half * .7} ${bottom - 40}" fill="none" stroke="#d8b96f" stroke-width="1.5" opacity=".85"/>`;
    });
    [[112, 86], [137, 126], [93, 141], [118, 172], [152, 190], [72, 196], [103, 224], [140, 236], [178, 244], [57, 246]]
      .forEach(([x, y], i) => { out += bauble(x, y, 6.5, ['#a63d47', '#c9a45c', '#eee3c8'][i % 3]); });
    [[121, 62], [105, 101], [134, 94], [118, 128], [146, 150], [87, 169], [129, 152], [100, 190], [138, 206], [166, 220], [82, 227], [120, 246], [196, 256], [42, 258], [158, 253], [80, 255]]
      .forEach(([x, y], i) => { out += `<circle class="glow" cx="${x}" cy="${y}" r="7"/><circle class="bulb led" style="animation-delay:-${(i % 6) * .5}s" cx="${x}" cy="${y}" r="2.8"/>`; });
    const star = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 7 : 17, a = -Math.PI / 2 + i * Math.PI / 5;
      return `${f(120 + r * Math.cos(a))},${f(30 + r * Math.sin(a))}`;
    }).join(' ');
    return out + `<circle class="glow" cx="120" cy="30" r="24"/><polygon points="${star}" fill="#d9b15c"/></svg>`;
  }

  const decor = document.getElementById('decor');
  decor.innerHTML = corner('tl') + corner('tr') + corner('bl') + corner('br') + lights();
  document.querySelectorAll('.tree').forEach(el => { el.innerHTML = tree(); });
  let lastWidth = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastWidth) return;
    lastWidth = innerWidth;
    decor.querySelector('.lights').outerHTML = lights();
  });

  /* gentle snowfall: few flakes, 30 frames a second, sleeps when the tab is hidden */
  if (still || document.body.classList.contains('no-snow')) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'snow';
  decor.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  size();
  addEventListener('resize', size);
  const flakes = Array.from({ length: Math.min(45, Math.round(innerWidth / 12)) }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: 1 + Math.random() * 2.2, v: 12 + Math.random() * 22, p: Math.random() * 6,
  }));
  let last = 0;
  requestAnimationFrame(function draw(t) {
    requestAnimationFrame(draw);
    if (t - last < 33) return;
    const dt = Math.min(.1, (t - last) / 1000);
    last = t;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(150,168,190,.45)';
    for (const s of flakes) {
      s.y += s.v * dt;
      s.x += Math.sin(t / 1400 + s.p) * 9 * dt;
      if (s.y > canvas.height) { s.y = -5; s.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 7);
      ctx.fill();
    }
  });
})();

(() => {
  const $ = id => document.getElementById(id);
  const icon = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const PLAY = icon('M7 5l12 7-12 7z'), PAUSE = icon('M7 5h4v14H7zM13 5h4v14h-4z');
  const SOUND = icon('M4 9h4l5-4v14l-5-4H4zM16 8.5a5 5 0 010 7l-1.200-1.2a3.300 3.300 0 000-4.600z');
  const MUTED = icon('M4 9h4l5-4v14l-5-4H4zM15 9.700l1.300-1.300 2 2.3 2-2.3 1.3 1.3-2.100 2.300 2.100 2.300-1.3 1.3-2-2.3-2 2.3-1.3-1.3 2.1-2.3z');

  /* ---------- music ----------
     iPhones ignore audio.volume, so the volume is set with a Web Audio "gain" instead. */
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  let ctx = null, gain = null, volume = 0.1, musicReady = false, pausedByVideo = false;

  function setupAudio() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      ctx = new AC();
      gain = ctx.createGain();
      gain.gain.value = volume;
      ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
    } catch { ctx = null; gain = null; }
  }
  const applyVolume = () => { if (gain) gain.gain.value = volume; else audio.volume = volume; };

  // Called directly inside the "Unlock" tap, so the browser lets us play a moment later.
  function primeAudio() {
    setupAudio();
    if (ctx) ctx.resume();
    const wav = new Uint8Array(844);
    const v = new DataView(wav.buffer);
    const text = (o, s) => [...s].forEach((c, i) => { wav[o + i] = c.charCodeAt(0); });
    text(0, 'RIFF'); v.setUint32(4, 836, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true); text(36, 'data'); v.setUint32(40, 800, true); wav.fill(128, 44);
    audio.src = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
    audio.play().catch(() => {});
  }

  async function playMusic() {
    setupAudio();
    applyVolume();
    try {
      if (ctx && ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 400))]);
      if (ctx && ctx.state !== 'running') throw new Error('blocked');
      await audio.play();
      $('music-start').hidden = true;
    } catch {
      audio.pause();
      $('music-start').hidden = false;
    }
    drawMusic();
  }
  function drawMusic() {
    $('music').classList.toggle('playing', !audio.paused);
    $('music-play').innerHTML = audio.paused ? PLAY : PAUSE;
    $('music-mute').innerHTML = audio.muted ? MUTED : SOUND;
    $('music-mute').setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute');
  }
  audio.addEventListener('play', drawMusic);
  audio.addEventListener('pause', drawMusic);

  function initMusic(src, vol) {
    if (!src) return;
    volume = vol;
    audio.src = src;
    musicReady = true;
    $('music').hidden = false;
    $('music-volume').value = Math.round(volume * 100);
    $('music-fab').onclick = () => {
      $('panel').hidden = !$('panel').hidden;
      $('music-fab').setAttribute('aria-expanded', String(!$('panel').hidden));
    };
    $('music-start').onclick = () => playMusic();
    $('music-play').onclick = () => { pausedByVideo = false; if (audio.paused) playMusic(); else audio.pause(); };
    $('music-mute').onclick = () => { audio.muted = !audio.muted; drawMusic(); };
    $('music-volume').oninput = e => { volume = e.target.value / 100; audio.muted = false; applyVolume(); drawMusic(); };
    playMusic();
  }

  /* ---------- slideshow ---------- */
  function initSlides(photos, seconds) {
    if (!photos.length) { $('photos-section').hidden = true; return; }
    const imgs = photos.map((p, i) => {
      const img = document.createElement('img');
      img.alt = p.caption || `Memory ${i + 1}`;
      img.decoding = 'async';
      $('slides').appendChild(img);
      return img;
    });
    const many = photos.length > 12;
    const dots = many ? [] : photos.map((_, i) => {
      const b = document.createElement('button');
      b.setAttribute('aria-label', `Photo ${i + 1}`);
      b.onclick = () => show(i);
      $('dots').appendChild(b);
      return b;
    });
    let at = 0, timer = null, visible = false;
    let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.classList.contains('no-motion');
    const load = i => { const n = (i + photos.length) % photos.length; if (!imgs[n].src) imgs[n].src = photos[n].src; };

    function show(i) {
      at = (i + photos.length) % photos.length;
      load(at); load(at + 1); load(at - 1); // only load photos that are about to be seen
      imgs.forEach((img, n) => img.classList.toggle('on', n === at));
      dots.forEach((d, n) => d.classList.toggle('on', n === at));
      if (many) $('dots').textContent = `${at + 1} / ${photos.length}`;
      $('caption').textContent = photos[at].caption;
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (playing && visible && photos.length > 1) timer = setTimeout(() => show(at + 1), seconds * 1000);
    }
    function drawToggle() {
      $('toggle').innerHTML = playing ? PAUSE : PLAY;
      $('toggle').setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
    }
    $('prev').onclick = () => show(at - 1);
    $('next').onclick = () => show(at + 1);
    $('toggle').onclick = () => { playing = !playing; drawToggle(); schedule(); };
    let x0 = null;
    $('slides').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    $('slides').addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1));
    });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }).observe($('slides'));
    drawToggle();
    show(0);
  }

  /* ---------- videos (never autoplay; music steps aside while one plays) ---------- */
  function initVideos(videos) {
    if (!videos.length) { $('videos-section').hidden = true; return; }
    for (const item of videos) {
      const fig = document.createElement('figure');
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.src = item.src + '#t=0.1'; // shows the first frame on iPhone
      const cap = document.createElement('figcaption');
      cap.textContent = item.caption;
      video.addEventListener('play', () => {
        document.querySelectorAll('video').forEach(v => { if (v !== video) v.pause(); });
        if (!audio.paused) { pausedByVideo = true; audio.pause(); }
      });
      const resume = () => setTimeout(() => {
        const busy = [...document.querySelectorAll('video')].some(v => !v.paused && !v.ended);
        if (!busy && pausedByVideo && musicReady) { pausedByVideo = false; playMusic(); }
      }, 300);
      video.addEventListener('pause', resume);
      video.addEventListener('ended', resume);
      fig.append(video, cap);
      $('videos').appendChild(fig);
    }
  }

  /* ---------- letter ---------- */
  function initLetter(text, signature) {
    $('letter-text').textContent = text;
    $('signature').textContent = signature;
    $('envelope').onclick = () => {
      $('envelope').classList.add('open');
      $('envelope').setAttribute('aria-expanded', 'true');
      setTimeout(() => { $('envelope').hidden = true; $('letter').hidden = false; }, 900);
    };
  }

  /* ---------- opening the site ---------- */
  async function openSite() {
    const r = await fetch('/api/content', { cache: 'no-store' });
    if (!r.ok) throw new Error('not allowed');
    const c = await r.json();
    $('lock').hidden = true;
    $('site').hidden = false;
    window.scrollTo(0, 0);
    initSlides(c.photos, c.secondsPerPhoto);
    initVideos(c.videos);
    initLetter(c.letter, c.signature);
    initMusic(c.music, c.volume);
    const seen = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) e.target.classList.add('visible');
    }), { threshold: 0.05 });
    document.querySelectorAll('.reveal').forEach(s => seen.observe(s));
  }

  $('form').addEventListener('submit', async e => {
    e.preventDefault();
    const input = $('password'), button = $('form').querySelector('button');
    if (!input.value) return input.focus();
    primeAudio(); // must happen before any "await"
    button.disabled = true;
    $('error').textContent = '';
    try {
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: input.value, remember: $('remember').checked }),
      });
      if (!r.ok) {
        audio.pause();
        const data = await r.json().catch(() => ({}));
        $('error').textContent = data.error || 'Something went wrong.';
        input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
        input.select();
      } else {
        input.blur();
        $('lock').classList.add('leaving');
        await new Promise(res => setTimeout(res, 900));
        await openSite();
      }
    } catch {
      $('lock').classList.remove('leaving');
      $('error').textContent = 'Connection problem. Please try again.';
    }
    button.disabled = false;
  });

  if (document.body.dataset.authed === '1') { $('lock').hidden = true; openSite().catch(() => location.reload()); }
})();

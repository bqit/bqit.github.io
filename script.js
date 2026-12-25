'use strict';
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const { sin, cos, abs, hypot, atan2, PI, max, min, round, floor } = Math;

/* Shared helpers ---------------------------------------------------- */

// Sharp canvas that follows its CSS size
function fit(cv) {
  const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== round(w * r) || cv.height !== round(h * r)) { cv.width = round(w * r); cv.height = round(h * r); }
  const g = cv.getContext('2d');
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, w, h);
  return [g, w, h];
}
// Runs draw(time) only while the element is on screen
function loop(el, fps, draw) {
  let on = false, last = 0;
  const tick = now => {
    if (!on) return;
    if (now - last >= 1000 / fps - 4) { draw(now / 1000, min(.1, (now - last) / 1000)); last = now; }
    requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; last = performance.now() - 1000; requestAnimationFrame(tick); }
    else if (!e.isIntersecting) on = false;
  }).observe(el);
}
const noise = (a, b) => { const h = sin(a * 127.1 + b * 311.7) * 43758.5453; return h - floor(h); };

/* Language ----------------------------------------------------------- */

function captions() {
  document.querySelectorAll('.art').forEach(b => b.setAttribute('aria-label', root.lang === 'it' ? b.dataset.altIt : b.dataset.altEn));
  const it = root.lang === 'it', name = (id, e, i) => document.getElementById(id).setAttribute('aria-label', it ? i : e);
  document.querySelectorAll('.zoom').forEach(z => z.setAttribute('aria-label', (it ? 'Ingrandisci: ' : 'Enlarge: ') + z.previousElementSibling.getAttribute('aria-label')));
  name('box-close', 'Close', 'Chiudi'); name('box-play', 'Play or pause', 'Riproduci o metti in pausa'); name('box-line', 'Timeline', 'Timeline');
  name('box-mute', 'Mute', 'Disattiva audio'); name('box-level', 'Volume', 'Volume');
  name('strip', 'Sliding gallery', 'Galleria scorrevole'); name('prev', 'Previous picture', 'Foto precedente'); name('next', 'Next picture', 'Foto successiva');
}
document.getElementById('lang').onclick = () => {
  root.lang = root.lang === 'it' ? 'en' : 'it';
  try { localStorage.setItem('lang', root.lang); } catch (e) {}
  captions();
};

/* The coin ------------------------------------------------------------ */

const coin = document.getElementById('coin');
const BASE = { '.': 2.1, ':': 3.2, '+': 4.4, '*': 5.1, '#': 5.8 };
const FACE = ['#636363', '#4c6aa2', '#a48a48'], EDGE = ['#8e8e8e', '#6688c6', '#c8aa5e'];
const SHADE = ['#939393', '#d8d8d8', '#f6f6f6'];
const hue = (a, b) => { const h = noise(a + 9, b + 3); return h < .07 ? 1 : h < .14 ? 2 : 0; };
const CRUISE = PI / 4;                         // one full turn every 8 seconds
let angle = -.35, speed = still.matches ? 0 : CRUISE, held = null;

function drawCoin(t, dt) {
  const rest = still.matches ? 0 : CRUISE;
  if (!held) { angle += speed * dt; speed += (rest - speed) * min(1, dt * 1.1); }
  const [g, w] = fit(coin), k = w / 346, X = 173, W = 340 / 47;
  g.scale(k, k); g.translate(0, -50);
  const half = round(angle / PI), a = angle - half * PI, c = cos(a), s = sin(a), z = 15 * s, back = abs(half) % 2 === 1;

  g.fillStyle = '#151515';                     // solid body, hides the pixels behind it
  g.beginPath();
  g.ellipse(X + z, 223.5, 170 * c + 1, 166, 0, 0, 7); g.ellipse(X - z, 223.5, 170 * c + 1, 166, 0, 0, 7);
  g.fill(); g.fillRect(X - abs(z), 57.5, 2 * abs(z), 332);

  RING.forEach((line, r) => {
    const y = 66 + r * 9, hw = line.trim().length / 2 * W, lo = -abs(z) - hw * c, hi = abs(z) + hw * c;
    for (let i = 0; i < 47; i++) {
      const x = (i - 23) * W; let ch = '', col;
      if (c > .12 && abs(x - z) <= hw * c + 1e-6) {
        const q = max(0, min(46, round((x - z) / c / W + 23)));
        ch = line[q]; col = FACE[hue(q, r)];
      } else if (x >= lo && x <= hi && abs(s) > .02) {
        ch = y > 330 ? '#' : y > 240 ? '*' : y > 110 ? '+' : ':';
        col = EDGE[hue(100 + round((x - (s > 0 ? lo : hi)) / W), r)];
      }
      if (!BASE[ch]) continue;
      const p = min(7, BASE[ch] * (1 + .3 * sin(6.283 * noise(i, r) + t * (noise(r, i) < .5 ? 1.6 : 3.1))));
      g.fillStyle = col; g.fillRect(X + x - p / 2, y - 4.5 - p / 2, p, p);
    }
  });
  if (c > .12) {
    g.font = '700 15px Mono, Consolas, monospace'; g.textAlign = 'center';
    for (let [x, y, sh, txt] of LOGO) {
      if (back) { x = -x; txt = [...txt].reverse().join(''); }
      const n = max(1, round(txt.length * c));
      g.fillStyle = SHADE[sh];
      for (let j = 0; j < n; j++) g.fillText(txt[floor((j + .5) * txt.length / n)], X + x * c + z + (j - (n - 1) / 2) * 9.03, y);
    }
  }
}
coin.onpointerdown = e => { held = { x: e.clientX, t: e.timeStamp }; speed = 0; coin.setPointerCapture(e.pointerId); coin.classList.add('held'); };
coin.onpointermove = e => {
  if (!held) return;
  const d = (e.clientX - held.x) * 2.4 / coin.clientWidth;
  angle += d;
  speed = max(-16, min(16, d / max(.008, (e.timeStamp - held.t) / 1000)));
  held = { x: e.clientX, t: e.timeStamp };
};
coin.onpointerup = coin.onpointercancel = e => { if (held && e.timeStamp - held.t > 90) speed = 0; held = null; coin.classList.remove('held'); };
coin.onkeydown = e => {
  const d = { ArrowRight: 7, ArrowLeft: -7 }[e.key];
  if (d) { speed = d; e.preventDefault(); }
};
loop(coin, 60, drawCoin);

/* Background: a fine grid of pixels over the whole site.
   They snap between sizes, hop to nearby cells, swell when a wave passes,
   and wake up around the pointer. Pressing anywhere sends out a ripple. ---- */

const field = document.getElementById('field');
const STEP = 9, GRAYS = ['#232323', '#292929', '#2f2f2f', '#373737', '#414141'], TINT = { 1: '#2f3d57', 2: '#544a30' };
let dots = [], seeded = '', ripples = [], mouse = null, beat = 0;
const pick = n => floor(Math.random() * n);
function seed(w, h) {
  dots = []; seeded = w + 'x' + h;
  for (let y = 0; y < h + STEP; y += STEP) for (let x = 0; x < w; x += STEP) {
    const corner = max(0, 1 - hypot((w - x) / max(520, w * .75), y / (h * .95)));
    if (Math.random() < .19 + .55 * corner ** 1.3)
      dots.push({ x, y, dx: 0, dy: 0, s: 1 + pick(4), c: pick(3), h: Math.random() < .035 ? 1 + pick(2) : 0, next: 0 });
  }
}
addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY]; }, { passive: true });
document.addEventListener('pointerleave', () => { mouse = null; });
addEventListener('pointerdown', e => { if (!still.matches) ripples.push({ x: e.clientX, y: e.clientY, t: performance.now() / 1000 }); });

loop(field, 20, t => {
  const [g, w, h] = fit(field);
  if (seeded !== w + 'x' + h) seed(w, h);
  const H = h + STEP, slide = still.matches ? 0 : scrollY * .12;       // drifts a little slower than the page
  ripples = ripples.filter(r => t - r.t < 1.6);
  for (const p of dots) {
    if (t > p.next && !still.matches) {
      if (p.next) {
        p.s = 1 + pick(4);
        if (Math.random() < .4) { p.dx = STEP * (pick(5) - 2); p.dy = STEP * (pick(5) - 2); }
      }
      p.next = t + .35 + Math.random() * 1.1;
    }
    const x = p.x + p.dx, y = ((p.y + p.dy - slide) % H + H) % H;
    let up = 0;
    if (!still.matches) {
      const wave = sin(x * .006 - y * .009 + t * .9) + sin(x * .011 + y * .004 - t * .6);
      if (wave > 1.35 - beat * 1.5) up = 1; if (wave > 1.75 - beat * 1.2) up = 2;   // music makes the waves wider
      if (mouse) { const d = hypot(x - mouse[0], y - mouse[1]); if (d < 90) up = max(up, d < 45 ? 3 : 2); }
      for (const r of ripples) if (abs(hypot(x - r.x, y - r.y) - (t - r.t) * 420) < 22) up = 3;
    }
    const s = min(7, p.s + up);
    g.fillStyle = p.h ? TINT[p.h] : GRAYS[min(4, p.c + (up > 1 ? up - 1 : 0))];
    g.fillRect(round(x - s / 2), round(y - s / 2), s, s);
  }
});

/* Pictures: black and white with a touch of ASCII.
   Pressing one brings back the original, block by block. ----------------- */

const RAMP = ' .:-=+*#%@';
const atlas = {};
function glyphs(cw, ch) {                       // the ramp, drawn once per cell size
  const key = cw + '|' + ch; if (atlas[key]) return atlas[key];
  const r = 2, c = document.createElement('canvas'); c.width = RAMP.length * cw * r; c.height = ch * r;
  const g = c.getContext('2d'); g.scale(r, r);
  g.font = `700 ${ch * 1.12}px Mono, Consolas, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...RAMP].forEach((s, i) => { const v = round(95 + 160 * i / (RAMP.length - 1)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillText(s, (i + .5) * cw, ch * .54); });
  return atlas[key] = c;
}

// The sliding gallery reuses every picture on the page, in the same order.
const strip = document.getElementById('strip');
document.querySelectorAll('.art').forEach(b => {
  const f = document.createElement('figure'), c = document.createElement('figcaption');
  for (const [l, t] of [['en', b.dataset.altEn], ['it', b.dataset.altIt]]) { const s = document.createElement('span'); s.lang = l; s.textContent = t; c.append(s); }
  f.append(b.cloneNode(true), c); strip.append(f);
});

document.querySelectorAll('.art').forEach(btn => {
  const src = btn.dataset.media, frames = +btn.dataset.frames || 1, fps = +btn.dataset.fps || 15, COLS = 8;
  const cv = document.createElement('canvas'), tiny = document.createElement('canvas');
  const el = new Image();
  let frame = 0, ready = false, dirty = true, levels = null, open = 0, target = 0, from = [.5, .5], size = '';
  // the symbol that enlarges, shown once the picture is in colour
  const frameBox = document.createElement('div'), zoom = document.createElement('button');
  frameBox.className = 'frame'; btn.before(frameBox); frameBox.append(btn, zoom);
  zoom.type = 'button'; zoom.className = 'zoom'; zoom.hidden = true;
  zoom.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7 1h4v4H9V4H8v1H7V4h1V3H7zM1 7h2v1h1V7h1v1H4v1h1v2H1z"/></svg>';
  zoom.onclick = () => enlarge(btn, el, frames, fps, COLS);
  btn.append(cv); cv.setAttribute('aria-hidden', 'true');
  const ok = () => { ready = dirty = true; };
  el.onload = ok;

  btn.onclick = e => {
    const b = btn.getBoundingClientRect();
    from = e.detail ? [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height] : [.5, .5];
    target = target ? 0 : 1; dirty = true;
    btn.setAttribute('aria-pressed', String(!!target));
    zoom.hidden = !target;
  };

  // same crop as object-fit: cover
  const cover = (g, w, h) => {
    const W = el.naturalWidth / (frames > 1 ? COLS : 1), Hh = el.naturalHeight / (frames > 1 ? Math.ceil(frames / COLS) : 1), k = max(w / W, h / Hh);
    const cx = W - w / k, cy = Hh - h / k;       // what the crop leaves out
    g.drawImage(el, (frame % COLS) * W + cx / 2, floor(frame / COLS) * Hh + cy / 2, W - cx, Hh - cy, 0, 0, w, h);
  };

  function ascii(g, w, h) {
    const cw = w < 330 ? 5 : 6, ch = cw * 1.6, C = Math.ceil(w / cw), R = Math.ceil(h / ch);
    cover(g, w, h);
    g.globalCompositeOperation = 'saturation'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    tiny.width = C; tiny.height = R;
    const q = tiny.getContext('2d', { willReadFrequently: true });
    let px;
    try { q.setTransform(1 / cw, 0, 0, 1 / ch, 0, 0); cover(q, w, h); px = q.getImageData(0, 0, C, R).data; } catch (e) { return; }  // opened from disk: stays plain black and white
    g.fillStyle = 'rgba(21,21,21,.3)'; g.fillRect(0, 0, w, h);
    const L = new Float32Array(C * R);
    for (let i = 0; i < L.length; i++) L[i] = px[i * 4] * .2126 + px[i * 4 + 1] * .7152 + px[i * 4 + 2] * .0722;
    if (!levels || levels[1] - levels[0] < 25) {
       const s = [...L].sort((a, b) => a - b); levels = [s[floor(s.length * .04)], s[floor(s.length * .97)]]; }
    const [a, b] = levels, A = glyphs(cw, ch), n = RAMP.length;
    g.globalAlpha = .5;                          // how strong the characters are
    for (let i = 0; i < L.length; i++) {
      const v = floor(max(0, min(.999, (L[i] - a) / (b - a || 1))) ** 1.4 * n);
      if (v) g.drawImage(A, v * cw * 2, 0, cw * 2, ch * 2, (i % C) * cw, floor(i / C) * ch, cw, ch);
    }
    g.globalAlpha = 1;
  }

  loop(btn, 30, (t, dt) => {
    if (!el.src) el.src = src;                  // loads only when it is about to be seen
    if (!ready) return;
    if (frames > 1 && (!still.matches || target)) {
      let f = floor(t * fps);
      if ('pingpong' in btn.dataset) { f %= 2 * frames - 2; if (f >= frames) f = 2 * frames - 2 - f; } else f %= frames;
      if (f !== frame) { frame = f; dirty = true; }
    }
    const now = cv.clientWidth + 'x' + cv.clientHeight;
    if (now !== size) { size = now; dirty = true; }
    if (open !== target) { open = still.matches ? target : max(0, min(1, open + (target ? dt : -dt) / .55)); dirty = true; }
    if (!dirty) return;
    dirty = open !== target;
    const [g, w, h] = fit(cv);
    if (open < 1) ascii(g, w, h);
    if (open >= 1) { cover(g, w, h); return; }
    if (open > 0) {
      const S = 14, X = from[0] * w, Y = from[1] * h, reach = hypot(max(X, w - X), max(Y, h - Y)) + 90, r = open * reach;
      g.save(); g.beginPath();
      for (let y = 0; y < h; y += S) for (let x = 0; x < w; x += S)
        if (hypot(x + 7 - X, y + 7 - Y) + noise(x, y) * 90 < r) g.rect(x, y, S, S);
      g.clip(); cover(g, w, h); g.restore();
    }
  });
});
/* Enlarged view: photos, films and flipbooks in the centre of the screen.
   Anything that moves gets a timeline, anything with sound a volume. ------- */

const box = document.getElementById('box'), $ = id => document.getElementById('box-' + id);
const stage = document.getElementById('stage'), controls = document.getElementById('controls');
let film = null, volume = 1, muted = false;

function filmFrom(v) {
  return { get length() { return v.duration || 0; }, get at() { return v.currentTime; }, get playing() { return !v.paused && !v.ended; },
    seek(t) { v.currentTime = t; }, play() { v.play().catch(() => {}); }, pause() { v.pause(); },
    sound() { v.volume = volume; v.muted = muted; } };
}
// used when a browser can't play the film: the same clip from its frames
function flipbook(el, frames, fps, COLS) {
  const cv = document.createElement('canvas'), W = el.naturalWidth / COLS, H = el.naturalHeight / Math.ceil(frames / COLS), g = cv.getContext('2d');
  cv.width = W; cv.height = H; stage.replaceChildren(cv);
  const f = { length: frames / fps, at: 0, playing: true, seek(t) { f.at = t; }, play() { f.playing = true; }, pause() { f.playing = false; }, sound() {},
    tick(dt) { if (f.playing) f.at = (f.at + dt) % f.length; const k = min(frames - 1, floor(f.at * fps)); g.drawImage(el, k % COLS * W, floor(k / COLS) * H, W, H, 0, 0, W, H); } };
  return f;
}
const bytes = async src => src.startsWith('data:') ? Uint8Array.from(atob(src.split(',')[1]), c => c.charCodeAt(0)).buffer : (await fetch(src)).arrayBuffer();
// full-length backup: all the frames on several sheets, plus the sound taken out of the film
function reel(d) {
  const [fps, count, W, H] = d.reel.split(',').map(Number), N = 64, list = d.sheets.split('|'), sheets = [];
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H; stage.replaceChildren(cv);
  let ctx, buf, node, gain, t0 = 0, shown = -1;
  const hush = () => { if (node) { node.stop(); node = null; } };
  const sing = () => { hush(); if (!buf || !f.playing) return; node = ctx.createBufferSource(); node.buffer = buf; node.connect(gain); node.start(0, f.at); t0 = ctx.currentTime - f.at; };
  const f = { length: count / fps, at: 0, playing: true,
    seek(t) { f.at = max(0, min(f.length - .05, t)); sing(); }, play() { if (f.at >= f.length - .1) f.at = 0; f.playing = true; sing(); }, pause() { f.playing = false; hush(); },
    sound() { if (gain) gain.gain.value = muted ? 0 : volume; },
    tick(dt) {
      if (f.playing) f.at = node ? ctx.currentTime - t0 : f.at + dt;
      if (f.at >= f.length) { if ('sound' in d) { f.at = f.length - .01; f.pause(); } else f.at = 0; }
      const k = min(count - 1, floor(f.at * fps)), n = floor(k / N);
      for (const m of [n, n + 1]) if (list[m] && !sheets[m]) { sheets[m] = new Image(); sheets[m].src = list[m]; }
      if (k !== shown && sheets[n].complete && sheets[n].naturalWidth) { shown = k; g.drawImage(sheets[n], k % N % 8 * W, floor(k % N / 8) * H, W, H, 0, 0, W, H); }
    } };
  if ('sound' in d) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); gain.connect(ctx.destination); f.sound(); ctx.resume();
    bytes(d.video).then(b => ctx.decodeAudioData(b)).then(b => { if (film === f) { buf = b; sing(); } }).catch(() => {});
  }
  return f;
}
function enlarge(btn, el, frames, fps, COLS) {
  const d = btn.dataset; stopMusic(); film = null;
  $('name').textContent = root.lang === 'it' ? d.altIt : d.altEn;
  $('volume').hidden = true;
  if (d.video) {
    const v = document.createElement('video');
    v.playsInline = true; v.loop = !('sound' in d); v.src = d.video;
    film = filmFrom(v); film.sound();
    if ('sound' in d) { $('volume').hidden = false; const keep = v.volume; v.volume = .5; $('level').hidden = v.volume !== .5; v.volume = keep; }   // iPhones only allow the side buttons
    v.onerror = async () => {
      if (!stage.contains(v)) return;
      if (d.video.startsWith('data:') && !v.src.startsWith('blob:')) { v.src = URL.createObjectURL(new Blob([await bytes(d.video)], { type: 'video/mp4' })); v.play().catch(() => {}); return; }
      if (d.reel) film = reel(d);
      else { film = flipbook(el, frames, fps, COLS); $('volume').hidden = true; }
    };
    v.onclick = () => $('play').click();
    stage.replaceChildren(v);
  } else {
    const i = new Image(); i.src = d.media; i.alt = $('name').textContent; stage.replaceChildren(i);
  }
  controls.hidden = !film;
  box.showModal(); document.documentElement.style.overflow = 'hidden';
  if (film) { film.play(); $('play').focus(); let last = performance.now(); requestAnimationFrame(function run(now) {
    if (!box.open || !film) return;
    if (film.tick) film.tick(min(.1, (now - last) / 1000)); last = now;
    const p = film.length ? film.at / film.length : 0;
    if (!scrub) $('line').value = p * 1000;
    $('line').style.setProperty('--p', $('line').value / 10 + '%');
    $('line').setAttribute('aria-valuetext', clock(film.at));
    $('time').textContent = clock(film.at) + ' / ' + clock(film.length);
    controls.classList.toggle('on', film.playing);
    requestAnimationFrame(run);
  }); }
}
let scrub = false;
$('line').oninput = () => { if (film) film.seek($('line').value / 1000 * film.length); };
$('line').onpointerdown = () => { scrub = true; };
addEventListener('pointerup', () => { scrub = false; });
$('line').onkeydown = e => { const k = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (k && film) { film.seek(max(0, min(film.length - .05, film.at + (film.length < 20 ? k / 10 : k)))); e.preventDefault(); } };
$('play').onclick = () => { if (film) film.playing ? film.pause() : film.play(); };
const level = () => { const v = muted ? 0 : volume; $('level').value = v * 100; $('level').style.setProperty('--p', v * 100 + '%'); $('mute').classList.toggle('muted', !v); if (film) film.sound(); };
$('level').oninput = () => { volume = $('level').value / 100; muted = false; level(); };
$('mute').onclick = () => { muted = !muted; if (!muted && !volume) volume = 1; level(); };
$('close').onclick = () => box.close();
box.addEventListener('click', e => { if (e.target === box || e.target === stage) box.close(); });
box.addEventListener('close', () => { if (film) film.pause(); film = null; stage.replaceChildren(); document.documentElement.style.overflow = ''; });
level();

/* Sliding gallery: drifts by itself, can be dragged, flicked or stepped.
   Each picture wraps around on its own, so it never ends. ---------------- */

{
  const items = [...strip.children], GAP = 18, DRIFT = 26;
  let pos = 0, vel = DRIFT, grab = null, moved = false, glide = null, total = 1, spans = [], over = false, width = 0, wait = 0;
  const measure = () => {
    let x = 0; width = strip.clientWidth;
    spans = items.map(f => { const w = f.offsetWidth, s = [x, w]; x += w + GAP; return s; });
    total = max(x, 1);
  };
  const place = () => items.forEach((f, i) => {
    const [x, w] = spans[i], room = max(w, (total - width) / 2);      // equal slack on both sides of the window
    f.style.transform = `translateX(${(((x - pos + room) % total) + total) % total - room}px)`;
  });
  const goTo = p => { glide = still.matches ? null : p; if (still.matches) { pos = p; place(); } };
  const step = dir => {
    const from = glide ?? pos, near = spans.map(([x]) => { const d = (((x - 24 - from) % total) + total) % total; return dir > 0 ? (d < 60 ? d + total : d) : (d > total - 60 ? d - total * 2 : d - total); });   // within 60px counts as the current one
    wait = performance.now() + 5000;
    goTo(from + near.reduce((a, b) => abs(b) < abs(a) ? b : a));
  };
  document.getElementById('prev').onclick = () => step(-1);
  document.getElementById('next').onclick = () => step(1);
  new ResizeObserver(() => { measure(); place(); }).observe(strip);

  strip.addEventListener('pointerenter', e => { over = e.pointerType === 'mouse'; });
  strip.addEventListener('pointerleave', () => { over = false; });
  strip.addEventListener('pointerdown', e => { if (e.button ) return; grab = { x: e.clientX, from: e.clientX, t: e.timeStamp }; moved = false; glide = null; vel = 0; });
  strip.addEventListener('pointermove', e => {
    if (!grab) return;
    if (!moved && abs(e.clientX - grab.from) > 6) { moved = true; strip.setPointerCapture(e.pointerId); strip.classList.add('held'); }
    if (!moved) return;
    const d = grab.x - e.clientX;
    pos += d; vel = max(-3000, min(3000, vel * .4 + .6 * d / max(.008, (e.timeStamp - grab.t) / 1000)));
    grab.x = e.clientX; grab.t = e.timeStamp; place();
  });
  const drop = e => { if (grab && e.timeStamp - grab.t > 90) vel = 0; if (grab) wait = performance.now() + 4000; grab = null; strip.classList.remove('held'); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  strip.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);   // a drag is not a press
  strip.addEventListener('dragstart', e => e.preventDefault());
  strip.addEventListener('wheel', e => { if (abs(e.deltaX) > abs(e.deltaY)) { e.preventDefault(); glide = null; pos += e.deltaX; place(); } }, { passive: false });
  strip.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { step(d); e.preventDefault(); } });
  strip.addEventListener('focusin', e => {       // keep the picture reached with the keyboard in view
    if (!e.target.matches(':focus-visible')) return;
    const f = e.target.closest('figure'), i = items.indexOf(f), b = f.getBoundingClientRect();
    if (b.left < 0 || b.right > width) { const d = b.left - 24; goTo(pos + d); }
  });
  loop(strip, 60, (t, dt) => {
    if (grab || !spans.length) return;
    if (glide !== null) { pos += (glide - pos) * min(1, dt * 8); if (abs(glide - pos) < .5) { pos = glide; glide = null; vel = 0; } place(); return; }
    const rest = still.matches || over || performance.now() < wait || strip.contains(document.activeElement) && document.activeElement.matches(':focus-visible') || strip.querySelector('[aria-pressed=true]') ? 0 : DRIFT;
    vel += (rest - vel) * min(1, dt * 2.2);
    if (abs(vel) > .2) { pos += vel * dt; place(); }
  });
}

/* Music: one track at a time, drawn as columns of pixels ------------------ */

let current = null;
const stopMusic = () => { if (current) current.pause(); };
const clock = s => floor(s / 60) + ':' + String(floor(s % 60)).padStart(2, '0');

document.querySelectorAll('.track').forEach(li => {
  const src = li.dataset.src, [length, levels] = TRACKS[li.dataset.key || src.split('/').pop()];
  const btn = li.querySelector('.play'), cv = li.querySelector('.wave'), time = li.querySelector('.time'), au = new Audio();
  au.preload = 'none'; au.src = src;
  let on = false, at = 0, dirty = true, size = '';
  // fallback for places that block audio files: decode the track by hand
  let ctx, buf, node, t0;
  const byHand = async () => {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const raw = src.startsWith('data:') ? Uint8Array.from(atob(src.split(',')[1]), c => c.charCodeAt(0)).buffer : await (await fetch(src)).arrayBuffer();
      buf = await ctx.decodeAudioData(raw);
    }
    await ctx.resume(); hush();
    if (!on || !buf) return;
    node = ctx.createBufferSource(); node.buffer = buf; node.connect(ctx.destination);
    node.start(0, at); t0 = ctx.currentTime - at;
  };
  const hush = () => { if (node) { node.onended = null; node.stop(); node = null; } };
  const track = {
    pause() { on = false; au.pause(); hush(); show(); if (current === track) current = null; },
    play() {
      if (current && current !== track) current.pause();
      current = track; on = true; show();
      if (ctx) byHand();
      else { if (abs(au.currentTime - at) > .3) au.currentTime = at; au.play().catch(e => { if (e.name !== 'AbortError' && on) byHand().catch(() => track.pause()); }); }
    },
    seek(s) { at = max(0, min(length - .2, s)); if (ctx) { if (on) byHand(); } else if (au.readyState) au.currentTime = at; show(); },
  };
  function show() {
    li.classList.toggle('on', on); dirty = true;
    btn.setAttribute('aria-label', (on ? (root.lang === 'it' ? 'Pausa' : 'Pause') : (root.lang === 'it' ? 'Riproduci' : 'Play')) + ' ' + li.querySelector('h4').textContent);
    cv.setAttribute('aria-valuenow', round(at)); cv.setAttribute('aria-valuetext', clock(at));
    time.textContent = clock(on || at ? at : length);
  }
  btn.onclick = () => on ? track.pause() : track.play();
  cv.onclick = e => { const b = cv.getBoundingClientRect(); track.seek((e.clientX - b.left) / b.width * length); if (!on) track.play(); };
  cv.onkeydown = e => { const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (d) { track.seek(at + d); e.preventDefault(); } else if (e.key === 'Enter' || e.key === ' ') { btn.click(); e.preventDefault(); } };

  setInterval(() => {                            // keeps time even when the player is off screen
    if (!on) return;
    if (ctx) { if (node) at = ctx.currentTime - t0; } else if (!au.seeking && au.readyState) at = au.currentTime;
    if (at >= length - .15 || au.ended) { at = 0; if (!ctx) au.currentTime = 0; track.pause(); show(); beat = 0; return; }
    beat = +levels[floor(at * 5)] / 9 || 0; show();
  }, 100);

  loop(cv, 20, t => {
    const now = cv.clientWidth + ''; if (now !== size) { size = now; dirty = true; }
    if (!dirty) return; dirty = on;
    const [g, w, h] = fit(cv), S = 6, C = floor(w / S), R = floor(h / S), head = at / length * C;
    for (let c = 0; c < C; c++) {
      const a = floor(c / C * levels.length), b = max(a + 1, floor((c + 1) / C * levels.length));
      let v = 0; for (let i = a; i < b; i++) v += +levels[i]; v /= (b - a) * 9;
      let n = max(1, round(v * R));
      if (on && abs(c - head) < 5) n = min(R, max(1, round(n * (.7 + beat * .7))));
      for (let y = 0; y < n; y++) {
        const near = on && abs(c - head) < 1.2, p = near ? 5 : c < head ? 4 : 3;
        g.fillStyle = near ? '#c8aa5e' : c < head ? '#d8d8d8' : '#636363';
        g.fillRect(c * S + (S - p) / 2, h - (y + 1) * S + (S - p) / 2, p, p);
      }
    }
  });
});
setInterval(() => { if (!current) beat = 0; }, 300);

if (document.fonts) document.fonts.load('700 10px Mono').then(() => { for (const k in atlas) delete atlas[k]; });
captions();

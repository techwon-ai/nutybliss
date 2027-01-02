// Homepage film player. The 3D is rendered in advance (tools/film), so this only draws
// pictures: the frame that matches the scroll position. Nothing runs while nobody scrolls.
{
  const DIR = '/film/v2/', $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
  const film = $('film'), stage = $('stage'), canvas = $('set'), ctx = canvas.getContext('2d'), nav = () => document.querySelector('.nav');
  const net = navigator.connection || {}, still = matchMedia('(prefers-reduced-motion: reduce)').matches || net.saveData || /2g|3g/.test(net.effectiveType || '');
  let M, T, set, p = 0, target = 0, last = 0, awake = false, shown = null, from = null, fade = 1;

  const shape = () => innerWidth / innerHeight > 0.95 ? 'l' : 'p';
  const travel = () => film.offsetHeight - innerHeight;
  const go = t => scrollTo({ top: film.offsetTop + travel() * t / T.end, behavior: still ? 'auto' : 'smooth' });

  // ── loading ──
  // Gate: every resting shot plus every other frame of the opening. The page opens once those
  // are in, so there is always something to show. The frames in between keep arriving after that.
  const sets = {};
  function prepare(k) {
    if (sets[k]) return sets[k];
    const flavours = [0, 1, 2, 3, 4].map(i => T.fl + i * T.step);
    const s = sets[k] = { k, stops: [T.hero, T.open, ...flavours, T.gym, T.kids].map((t, i) => ({ t, src: `${DIR}${k}-stop/${i}.webp`, stop: true })), frames: M[k].t.map((t, i) => ({ t, src: `${DIR}${k}/${String(i).padStart(3, '0')}.webp` })) };
    const opening = still ? [] : s.frames.filter(f => f.t <= T.hold), gate = [...s.stops.slice(0, 2), ...opening.filter((_, i) => i % 2 === 0), ...s.stops.slice(2)], queue = [...gate];
    if (!still) for (const list of [opening, ...[8, 4, 2, 1].map(n => s.frames.filter((_, i) => i % n === 0))]) for (const f of list) if (!queue.includes(f)) queue.push(f);
    let done = 0; const step = () => { if (++done <= gate.length) window.nbLoad && nbLoad(done / gate.length); };
    s.ready = Promise.all(gate.map(f => new Promise(ok => { f.gate = ok; }))).then(() => Promise.all([s.stops[0], s.stops[1], ...opening.slice(0, 12)].map(decode)));
    const next = () => { const f = queue.shift(); if (f) load(f).catch(() => {}).then(() => { if (f.gate) { f.gate(); step(); } next(); }); };
    for (let i = 0; i < 6; i++) next();
    return s;
  }
  const load = f => f.wait || (f.wait = fetch(f.src, f.gate ? {} : { priority: 'low' }).then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => { f.blob = b; if (f.stop) decode(f); else pump(); }));
  // Pictures are unpacked off the main thread and only around the current position, so
  // scrolling never waits for one and memory stays small.
  const decode = f => f.bmp || !f.blob ? null : f.busy || (f.busy = createImageBitmap(f.blob).then(b => { f.bmp = b; if (Math.abs(f.t - p) < 0.3) wake(); }).catch(() => { f.blob = null; }).then(() => { f.busy = null; }));
  let active = 0;
  function pump() {
    if (!set || active > 2) return;
    let best = null; const ahead = target >= p ? 0.05 : -0.05;
    for (const f of set.frames) { const d = Math.abs(f.t - p - ahead); if (d > 0.75) { if (f.bmp && f !== shown && f !== from) { // never the picture on screen
        f.bmp.close(); f.bmp = null; } } else if (d < 0.6 && f.blob && !f.bmp && !f.busy && (!best || d < best.d)) best = { f, d }; }
    if (best) { active++; decode(best.f).then(() => { active--; pump(); }); pump(); }
  }
  const nearest = (list, t) => list.reduce((b, f) => f.bmp && (!b || Math.abs(f.t - t) < Math.abs(b.t - t)) ? f : b, null);
  function pick(t) {
    const rest = set.stops.find(f => f.bmp && Math.abs(f.t - t) < 0.008), a = nearest(set.frames, t), b = nearest(set.stops, t);
    return rest || (a && b ? (Math.abs(a.t - t) <= Math.abs(b.t - t) + 0.06 ? a : b) : a || b);
  }

  // ── drawing: fill the screen, but never crop into the part that matters ──
  const box = { x: 0, y: 0, w: 1, h: 1 }, off = document.createElement('canvas'), tiny = document.createElement('canvas'); tiny.width = 24; tiny.height = 24;
  function fit(img) {
    const W = canvas.width, H = canvas.height, iw = img.width, ih = img.height, s = Math.min(Math.max(W / iw, H / ih), Math.min(W / iw / 0.78, H / ih / 0.8));
    box.w = iw * s; box.h = ih * s; box.x = (W - box.w) / 2; box.y = (H - box.h) / 2;
  }
  function paint(f, alpha) {
    const W = canvas.width, H = canvas.height; fit(f.bmp); ctx.globalAlpha = alpha;
    const gx = Math.max(0, box.x), gy = Math.max(0, box.y);
    if (gx < 1 && gy < 1) ctx.drawImage(f.bmp, box.x, box.y, box.w, box.h);
    else { // unusual window shape: carry the backdrop on past the picture and melt the edge
      const t = tiny.getContext('2d'); t.drawImage(f.bmp, 0, 0, 24, 24); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(tiny, 1, 1, 22, 22, 0, 0, W, H);
      off.width = W; off.height = H; const o = off.getContext('2d'); o.drawImage(f.bmp, box.x, box.y, box.w, box.h); o.globalCompositeOperation = 'destination-in';
      const across = gx >= 1, a = across ? gx : gy, z = across ? W - gx : H - gy, e = (z - a) * 0.12, g = across ? o.createLinearGradient(a, 0, z, 0) : o.createLinearGradient(0, a, 0, z), q = e / (z - a);
      g.addColorStop(0, 'transparent'); g.addColorStop(q, '#000'); g.addColorStop(1 - q, '#000'); g.addColorStop(1, 'transparent'); o.fillStyle = g; o.fillRect(0, 0, W, H); ctx.drawImage(off, 0, 0);
    }
    ctx.globalAlpha = 1;
  }

  const shots = $$('.shot'), tabs = $$('#tabs button'), calls = $$('.call'); let was = '';
  function captions(t) {
    const fl = Math.round((t - T.fl) / T.step), inFl = t > T.fl - 0.3 && t < T.fl + 4 * T.step + 0.3, near = inFl && Math.abs(t - (T.fl + fl * T.step)) < 0.26 ? fl : -1;
    const at = { hero: t < 0.4, open: t > T.open - 0.16 && t < T.hold + 0.2, gym: t > T.gym - 0.3 && t < T.gym + 0.32, kids: t > T.kids - 0.3 }, show = t > T.open - 0.03 && t < T.hold + 0.06;
    const now = [set.k, canvas.width, canvas.height, near, inFl && fl, show, t > 0.15, ...Object.values(at)].join(); if (now === was) return; was = now;
    shots.forEach(el => el.classList.toggle('on', el.dataset.fl !== undefined ? +el.dataset.fl === near : at[el.dataset.shot]));
    $('cue').classList.toggle('off', t > 0.15); $('tabs').classList.toggle('on', inFl);
    tabs.forEach((b, i) => { const on = inFl && i === Math.min(4, Math.max(0, fl)); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const r = canvas.width / canvas.clientWidth;
    calls.forEach(el => { const pt = M[set.k].points[+el.dataset[set.k]]; el.classList.toggle('on', show); el.style.transform = `translate(${((box.x + pt[0] * box.w) / r).toFixed(1)}px,${((box.y + pt[1] * box.h) / r).toFixed(1)}px)`; });
  }

  function tick(ms) {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms;
    p = still ? target : p + (target - p) * (1 - Math.exp(-dt * 8.5)); if (Math.abs(target - p) < 0.0012) p = target; // glides after the wheel instead of jumping with it
    pump();
    const f = pick(p);
    if (f && f !== shown) { const jump = shown && Math.abs(f.t - shown.t) > 0.09; from = jump || (f.stop && shown) ? shown : null; fade = from ? 0 : 1; shown = f; }
    if (shown && shown.bmp) { fade = Math.min(1, fade + dt * 6); if (fade >= 1) from = null; if (from && from.bmp) { paint(from, 1); paint(shown, fade); } else paint(shown, 1); stage.classList.add('ready'); }
    captions(p);
    if (p !== target || fade < 1) requestAnimationFrame(tick); else awake = false;
  }
  function wake() { if (!awake) { awake = true; last = performance.now(); requestAnimationFrame(tick); } }
  function read() {
    target = Math.min(T.end, Math.max(0, (scrollY - film.offsetTop) / travel() * T.end));
    if (still) target = set.stops.reduce((b, f) => Math.abs(f.t - target) < Math.abs(b - target) ? f.t : b, 0);
    const n = nav(), past = scrollY > film.offsetTop + travel() + 40; if (n) n.classList.toggle('solid', past); document.body.classList.toggle('in-film', !past); wake();
  }
  function size() { const d = Math.min(devicePixelRatio || 1, 1.5, Math.max(1600 / stage.clientWidth, 1600 / 2 / stage.clientHeight)); /* no point drawing more pixels than the pictures have */ canvas.width = Math.round(stage.clientWidth * d); canvas.height = Math.round(stage.clientHeight * d); const k = shape(); if (!set || set.k !== k) { set = prepare(k); shown = null; } read(); }

  fetch(DIR + 'film.json').then(r => r.json()).then(m => {
    M = m; T = m.T; size(); p = target; wake(); set.ready.then(() => { wake(); window.nbOpen && nbOpen(); }); addEventListener('scroll', read, { passive: true });
    let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 130 && matchMedia('(pointer: coarse)').matches) return; w = innerWidth; h = innerHeight; size(); }); // ignore the phone's address bar sliding away
    $$('#tabs button').forEach(b => b.addEventListener('click', () => go(T.fl + b.dataset.go * T.step)));
    $$('[data-jump="fl"]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); go(T.fl); }));
  }).catch(e => { console.error('[film]', e); window.nbOpen && nbOpen(); });

  // live prices from the admin catalogue
  fetch('/api/products').then(r => r.json()).then(({ data }) => {
    $$('[data-price]').forEach(el => { const x = data.find(d => d.id === el.dataset.price); if (x) el.firstElementChild.textContent = formatPrice(x.price); });
    $$('[data-from]').forEach(el => { const prices = data.filter(d => d.slug === el.dataset.from && d.inStock !== false).map(d => d.price); if (prices.length) el.textContent = 'from ' + formatPrice(Math.min(...prices)); });
  }).catch(() => {});
  $('news-form').addEventListener('submit', async e => {
    e.preventDefault(); const msg = $('news-msg'), email = $('news-email').value;
    try {
      const r = await (await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })).json();
      msg.textContent = r.success ? "You're on the list." : (r.message || "That didn't save. Please try again."); if (r.success) e.target.reset();
    } catch (_) { msg.textContent = "That didn't save. Check your connection and try again."; }
  });
}

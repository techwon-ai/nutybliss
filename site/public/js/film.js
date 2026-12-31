// Homepage film player. The 3D is rendered in advance (tools/film), so this only draws
// pictures: the frame that matches the scroll position. Nothing runs while nobody scrolls.
{
  const DIR = '/film/v1/', $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
  const film = $('film'), stage = $('stage'), canvas = $('set'), ctx = canvas.getContext('2d'), nav = () => document.querySelector('.nav');
  const net = navigator.connection || {}, still = matchMedia('(prefers-reduced-motion: reduce)').matches || net.saveData || /2g|3g/.test(net.effectiveType || '');
  let M, T, set, p = 0, target = 0, last = 0, awake = false, shown = null, from = null, fade = 1;

  const shape = () => innerWidth / innerHeight > 0.95 ? 'l' : 'p';
  const travel = () => film.offsetHeight - innerHeight;
  const go = t => scrollTo({ top: film.offsetTop + travel() * t / T.end, behavior: still ? 'auto' : 'smooth' });

  // ── loading: resting shots and the opening first, then ever finer steps in between ──
  const sets = {};
  function prepare(k) {
    if (sets[k]) return sets[k];
    const flavours = [0, 1, 2, 3, 4].map(i => T.fl + i * T.step);
    const s = sets[k] = { k, stops: [T.hero, T.open, ...flavours, T.gym, T.kids].map((t, i) => ({ t, src: `${DIR}${k}-stop/${i}.webp`, stop: true })), frames: M[k].t.map((t, i) => ({ t, src: `${DIR}${k}/${String(i).padStart(3, '0')}.webp` })) };
    const queue = [s.stops[0], s.stops[1]], add = f => { if (f && !queue.includes(f)) queue.push(f); };
    if (!still) { const n = s.frames.filter(f => f.t <= T.hold).length; for (const step of [4, 2, 1]) for (let i = 0; i < n; i += step) add(s.frames[i]); }
    s.stops.forEach(add); if (!still) for (const step of [8, 4, 2, 1]) for (let i = 0; i < s.frames.length; i += step) add(s.frames[i]);
    const next = () => { const f = queue.shift(); if (f) load(f).then(next, next); }; for (let i = 0; i < 5; i++) next();
    return s;
  }
  function load(f) {
    return f.wait || (f.wait = new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; if (!f.stop) im.fetchPriority = 'low'; im.onload = () => { f.img = im; ok(); if (Math.abs(f.t - p) < 0.3) wake(); }; im.onerror = no; im.src = f.src; }));
  }
  const nearest = (list, t) => list.reduce((b, f) => f.img && (!b || Math.abs(f.t - t) < Math.abs(b.t - t)) ? f : b, null);
  function pick(t) {
    const rest = set.stops.find(f => f.img && Math.abs(f.t - t) < 0.012), a = nearest(set.frames, t), b = nearest(set.stops, t);
    return rest || (a && b ? (Math.abs(a.t - t) <= Math.abs(b.t - t) + 0.06 ? a : b) : a || b);
  }

  // ── drawing: fill the screen, but never crop into the part that matters ──
  const box = { x: 0, y: 0, w: 1, h: 1 }, off = document.createElement('canvas'), tiny = document.createElement('canvas'); tiny.width = 24; tiny.height = 24;
  function fit(img) {
    const W = canvas.width, H = canvas.height, iw = img.naturalWidth, ih = img.naturalHeight, s = Math.min(Math.max(W / iw, H / ih), Math.min(W / iw / 0.78, H / ih / 0.8));
    box.w = iw * s; box.h = ih * s; box.x = (W - box.w) / 2; box.y = (H - box.h) / 2;
  }
  function paint(f, alpha) {
    const W = canvas.width, H = canvas.height; fit(f.img); ctx.globalAlpha = alpha;
    const gx = Math.max(0, box.x), gy = Math.max(0, box.y);
    if (gx < 1 && gy < 1) ctx.drawImage(f.img, box.x, box.y, box.w, box.h);
    else { // unusual window shape: carry the backdrop on past the picture and melt the edge
      const t = tiny.getContext('2d'); t.drawImage(f.img, 0, 0, 24, 24); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(tiny, 1, 1, 22, 22, 0, 0, W, H);
      off.width = W; off.height = H; const o = off.getContext('2d'); o.drawImage(f.img, box.x, box.y, box.w, box.h); o.globalCompositeOperation = 'destination-in';
      const across = gx >= 1, a = across ? gx : gy, z = across ? W - gx : H - gy, e = (z - a) * 0.12, g = across ? o.createLinearGradient(a, 0, z, 0) : o.createLinearGradient(0, a, 0, z), q = e / (z - a);
      g.addColorStop(0, 'transparent'); g.addColorStop(q, '#000'); g.addColorStop(1 - q, '#000'); g.addColorStop(1, 'transparent'); o.fillStyle = g; o.fillRect(0, 0, W, H); ctx.drawImage(off, 0, 0);
    }
    ctx.globalAlpha = 1;
  }

  function captions(t) {
    const fl = Math.round((t - T.fl) / T.step), inFl = t > T.fl - 0.3 && t < T.fl + 4 * T.step + 0.3, near = inFl && Math.abs(t - (T.fl + fl * T.step)) < 0.26 ? fl : -1;
    const at = { hero: t < 0.4, open: t > T.open - 0.16 && t < T.hold + 0.2, gym: t > T.gym - 0.3 && t < T.gym + 0.32, kids: t > T.kids - 0.3 };
    $$('.shot').forEach(el => el.classList.toggle('on', el.dataset.fl !== undefined ? +el.dataset.fl === near : at[el.dataset.shot]));
    $('cue').classList.toggle('off', t > 0.15); $('tabs').classList.toggle('on', inFl);
    $$('#tabs button').forEach((b, i) => { const on = inFl && i === Math.min(4, Math.max(0, fl)); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const show = t > T.open - 0.03 && t < T.hold + 0.06, r = canvas.width / canvas.clientWidth;
    $$('.call').forEach(el => { const pt = M[set.k].points[+el.dataset[set.k]]; el.classList.toggle('on', show); el.style.transform = `translate(${((box.x + pt[0] * box.w) / r).toFixed(1)}px,${((box.y + pt[1] * box.h) / r).toFixed(1)}px)`; });
  }

  function tick(ms) {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms;
    p = still ? target : p + (target - p) * (1 - Math.exp(-dt * 11)); if (Math.abs(target - p) < 0.0015) p = target;
    const f = pick(p);
    if (f && f !== shown) { const jump = shown && Math.abs(f.t - shown.t) > 0.11; from = jump || (f.stop && shown) ? shown : null; fade = from ? 0 : 1; shown = f; }
    if (shown) { fade = Math.min(1, fade + dt * 6); if (from && fade < 1) { paint(from, 1); paint(shown, fade); } else paint(shown, 1); stage.classList.add('ready'); }
    captions(p);
    if (p !== target || fade < 1) requestAnimationFrame(tick); else awake = false;
  }
  function wake() { if (!awake) { awake = true; last = performance.now(); requestAnimationFrame(tick); } }
  function read() {
    target = Math.min(T.end, Math.max(0, (scrollY - film.offsetTop) / travel() * T.end));
    if (still) target = set.stops.reduce((b, f) => Math.abs(f.t - target) < Math.abs(b - target) ? f.t : b, 0);
    const n = nav(), past = scrollY > film.offsetTop + travel() + 40; if (n) n.classList.toggle('solid', past); document.body.classList.toggle('in-film', !past); wake();
  }
  function size() { const d = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.round(stage.clientWidth * d); canvas.height = Math.round(stage.clientHeight * d); const k = shape(); if (!set || set.k !== k) { set = prepare(k); shown = null; } read(); }

  fetch(DIR + 'film.json').then(r => r.json()).then(m => {
    M = m; T = m.T; size(); p = target; wake(); addEventListener('scroll', read, { passive: true });
    let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 130 && matchMedia('(pointer: coarse)').matches) return; w = innerWidth; h = innerHeight; size(); }); // ignore the phone's address bar sliding away
    $$('#tabs button').forEach(b => b.addEventListener('click', () => go(T.fl + b.dataset.go * T.step)));
    $$('[data-jump="fl"]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); go(T.fl); }));
  }).catch(e => console.error('[film]', e));

  // live prices from the admin catalogue
  fetch('/api/products').then(r => r.json()).then(({ data }) => $$('[data-price]').forEach(el => { const x = data.find(d => d.id === el.dataset.price); if (x) el.firstElementChild.textContent = formatPrice(x.price); })).catch(() => {});
  $('news-form').addEventListener('submit', async e => {
    e.preventDefault(); const msg = $('news-msg'), email = $('news-email').value;
    try {
      const r = await (await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })).json();
      msg.textContent = r.success ? "You're on the list." : (r.message || "That didn't save. Please try again."); if (r.success) e.target.reset();
    } catch (_) { msg.textContent = "That didn't save. Check your connection and try again."; }
  });
}

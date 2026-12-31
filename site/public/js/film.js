// Homepage controller: maps scroll to the film timeline and shows the matching caption.
const film = document.getElementById('film'), stage = document.getElementById('stage'), nav = () => document.querySelector('.nav');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = s => [...document.querySelectorAll(s)];
let T, scene, p = 0, target = 0, running = false, last = 0, slow = 0.016, n = 0, q = 1;

const plain = () => document.body.classList.add('no3d');
const travel = () => film.offsetHeight - innerHeight;
const go = t => scrollTo({ top: film.offsetTop + travel() * t / T.end, behavior: reduced ? 'auto' : 'smooth' });

function captions(t) {
  const fl = Math.round((t - T.fl) / T.step), inFl = t > T.fl - 0.32 && t < T.fl + 4 * T.step + 0.34;
  const near = inFl && Math.abs(t - (T.fl + fl * T.step)) < 0.3 ? fl : -1;
  const at = { hero: t < 0.42, open: t > T.open - 0.12 && t < T.hold + 0.3, gym: t > T.gym - 0.36 && t < T.gym + 0.38, kids: t > T.kids - 0.36 };
  $$('.shot').forEach(el => el.classList.toggle('on', el.dataset.fl !== undefined ? +el.dataset.fl === near : at[el.dataset.shot]));
  document.getElementById('cue').classList.toggle('off', t > 0.2);
  document.getElementById('tabs').classList.toggle('on', inFl);
  $$('#tabs button').forEach((b, i) => { const on = inFl && i === Math.min(4, Math.max(0, fl)); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function read() {
  target = Math.min(T.end, Math.max(0, (scrollY - film.offsetTop) / travel() * T.end));
  if (reduced) { // no camera travel: hold on the nearest composed shot
    const stops = [T.hero, T.open, ...[0, 1, 2, 3, 4].map(i => T.fl + i * T.step), T.gym, T.kids];
    target = stops.reduce((a, b) => Math.abs(b - target) < Math.abs(a - target) ? b : a);
  }
  const n = nav(); if (n) n.classList.toggle('solid', scrollY > film.offsetTop + travel() + 40);
}
function frame(ms) {
  if (!running) return;
  const dt = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms;
  p = reduced ? target : p + (target - p) * (1 - Math.exp(-dt * 8)); // same feel at any frame rate
  if (Math.abs(target - p) < 0.0004) p = target;
  captions(p); scene.render(p, ms / 1000);
  // slower phone? drop resolution a step at a time until it keeps up
  slow = slow * 0.95 + dt * 0.05;
  if (++n > 45 && slow > 0.03 && q > 0.5) { q = Math.max(0.5, q - 0.17); scene.quality(q); n = 0; slow = 0.016; }
  requestAnimationFrame(frame);
}
function setRunning(on) { if (on && !running) { running = true; requestAnimationFrame(frame); } else if (!on) running = false; }

(async () => {
  try {
    const c = document.createElement('canvas'); if (!c.getContext('webgl2')) return plain();
    const m = await import('./scene.js'); T = m.TIMELINE;
    film.style.height = `calc(${T.end * 92}vh + 100vh)`;
    scene = await m.createScene({ canvas: document.getElementById('set'), callouts: $$('.call'), reduced });
    addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read(); p = target;
    scene.render(p, 0); stage.classList.add('ready');
    let seen = true; const sync = () => setRunning(seen && !document.hidden);
    new IntersectionObserver(e => { seen = e[0].isIntersecting; sync(); }).observe(stage);
    document.addEventListener('visibilitychange', sync); sync();
    $$('#tabs button').forEach(b => b.addEventListener('click', () => go(T.fl + b.dataset.go * T.step)));
    $$('[data-jump="fl"]').forEach(b => b.addEventListener('click', () => go(T.fl)));
  } catch (e) { console.error('[film]', e); film.style.height = ''; plain(); }
})();
$$('[data-jump="fl"]').forEach(b => b.addEventListener('click', () => { if (!T || document.body.classList.contains('no3d')) location.href = '/shop.html'; }));

// live prices from the admin catalogue
fetch('/api/products').then(r => r.json()).then(({ data }) => $$('[data-price]').forEach(el => {
  const x = data.find(d => d.id === el.dataset.price); if (x) el.firstElementChild.textContent = formatPrice(x.price);
})).catch(() => {});
document.getElementById('news-form').addEventListener('submit', async e => {
  e.preventDefault(); const msg = document.getElementById('news-msg'), email = document.getElementById('news-email').value;
  try {
    const r = await (await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })).json();
    msg.textContent = r.success ? "You're on the list." : (r.message || "That didn't save. Please try again."); if (r.success) e.target.reset();
  } catch (_) { msg.textContent = "That didn't save. Check your connection and try again."; }
});

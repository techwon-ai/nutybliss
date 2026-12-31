// Renders the homepage film to image frames.
//   node tools/film/bake.js            all frames, both shapes
//   node tools/film/bake.js points     only refresh where the callouts point
//   node tools/film/bake.js test 0,1.2 a few timeline positions into ./film-test
// Needs playwright. Output: public/film/v2/{l,p}/NNN.webp (moving frames),
// public/film/v2/{l,p}-stop/N.webp (sharp frames for the nine resting points), film.json.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.html': 'text/html' };
const SHAPES = { l: { w: 1600, h: 800, mw: 1120, mq: 0.56, sw: 1600, sq: 0.84, share: 1 }, p: { w: 720, h: 1440, mw: 480, mq: 0.56, sw: 720, sq: 0.82, share: 0.7 } };
const serve = () => new Promise(ok => { const s = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(q.url.split('?')[0]).replace(/^(\.\.[/\\])+/, '')); if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><body style="margin:0"><canvas id="c"></canvas>'); } fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); r.end(d); }); }).listen(0, () => ok(s)); });
// more frames where the camera moves most
const plan = (T, share) => { const stops = [T.hero, T.open, ...[0, 1, 2, 3, 4].map(i => T.fl + i * T.step), T.gym, T.kids], legs = [[T.hero, T.open, 42], [T.open, T.hold, 4], [T.hold, T.fl, 22], ...[0, 1, 2, 3].map(i => [T.fl + i * T.step, T.fl + (i + 1) * T.step, 19]), [T.fl + 4 * T.step, T.gym, 22], [T.gym, T.kids, 22], [T.kids, T.end, 5]]; const t = [T.hero]; legs.forEach(([a, b, n]) => { const k = Math.max(2, Math.round(n * share)); for (let i = 1; i <= k; i++) t.push(+(a + (b - a) * i / k).toFixed(4)); }); return { stops, t }; };
async function open(port, sh) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: sh.w, height: sh.h } });
  p.on('pageerror', e => console.error('page error', e.message)); await p.goto(`http://127.0.0.1:${port}/`);
  await p.evaluate(async sh => { const c = document.getElementById('c'); c.style.cssText = `width:${sh.w}px;height:${sh.h}px;display:block`; const m = await import('/scene.js'); window.T = m.TIMELINE; window.F = await m.createScene({ canvas: c });
    window.shot = async (t, w, q) => { F.render(t, t * 1.6); const o = document.createElement('canvas'); o.width = w; o.height = Math.round(w * sh.h / sh.w); const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); const bl = await new Promise(r => o.toBlob(r, 'image/webp', q)); return btoa(new Uint8Array(await bl.arrayBuffer()).reduce((s, n) => s + String.fromCharCode(n), '')); }; }, sh);
  return { b, p };
}
(async () => {
  const s = await serve(), port = s.address().port, [mode, list, only] = process.argv.slice(2), save = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(d, 'base64')); };
  if (mode === 'test') { await Promise.all((only || 'l,p').split(',').map(async k => { const { b, p } = await open(port, SHAPES[k]); for (const t of list.split(',')) save(`film-test/${k}-${t}.webp`, await p.evaluate(([t, w]) => shot(t, w, 0.85), [+t, SHAPES[k].w])); console.log(k, 'points', JSON.stringify(await p.evaluate(() => F.points()))); await b.close(); })); s.close(); return; }
  const OUT = path.join(ROOT, '../../public/film/v2'), meta = {}, WORKERS = 3;
  if (mode === 'points') { const f = path.join(OUT, 'film.json'), m = JSON.parse(fs.readFileSync(f)); await Promise.all(Object.keys(SHAPES).map(async k => { const { b, p } = await open(port, SHAPES[k]); m[k].points = await p.evaluate(() => F.points()); await b.close(); })); fs.writeFileSync(f, JSON.stringify(m)); s.close(); return; }
  for (const k of Object.keys(SHAPES)) {
    const sh = SHAPES[k], jobs = []; let points;
    await Promise.all(Array.from({ length: WORKERS }, async (_, n) => {
      const { b, p } = await open(port, sh);
      if (!n) { const T = await p.evaluate(() => T), pl = plan(T, sh.share); points = await p.evaluate(() => F.points()); meta.T = T; meta[k] = { t: pl.t, points, ratio: sh.w / sh.h }; pl.t.forEach((t, i) => jobs.push([t, sh.mw, sh.mq, `${k}/${String(i).padStart(3, '0')}.webp`])); pl.stops.forEach((t, i) => jobs.push([t, sh.sw, sh.sq, `${k}-stop/${i}.webp`])); }
      else while (!points) await new Promise(r => setTimeout(r, 200));
      for (let j; (j = jobs.shift());) save(path.join(OUT, j[3]), await p.evaluate(j => shot(j[0], j[1], j[2]), j)); await b.close();
    })); console.log(k, 'done');
  }
  fs.writeFileSync(path.join(OUT, 'film.json'), JSON.stringify(meta)); s.close();
})();

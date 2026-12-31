// Peanut butter surfaces, generated in the browser (nothing to download).
// One height field drives colour, normals and shine, so grain, smears, flecks and
// chunks line up: ridges catch light, hollows hold oil and look darker.
import * as THREE from './vendor/three.module.min.js';

const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t, sat = v => v < 0 ? 0 : v > 1 ? 1 : v, sm = t => t * t * (3 - 2 * t);
const step = (a, b, v) => sm(sat((v - a) / (b - a)));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

// tileable value noise: px, py are whole numbers of cells per tile
const table = (() => { const r = rnd(9176), t = new Float32Array(65536); for (let i = 0; i < 65536; i++) t[i] = r(); return t; })();
function noise(x, y, px, py, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi), w = (n, p) => ((n % p) + p) % p;
  const at = (a, b) => table[((w(a, px) + s * 37) & 255) + (((w(b, py) + s * 91) & 255) << 8)];
  return mix(mix(at(xi, yi), at(xi + 1, yi), fx), mix(at(xi, yi + 1), at(xi + 1, yi + 1), fx), fy);
}

// kind: 'smooth' or 'chunky'. Returns height, oil (0 dry to 1 wet) and chunk mask.
function field(N, kind) {
  const H = new Float32Array(N * N), oil = new Float32Array(N * N), bit = new Float32Array(N * N), tone = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = y * N + x;
    const low = noise(u * 4, v * 4, 4, 4, 1), wob = noise(u * 5, v * 5, 5, 5, 2) - 0.5;
    const s1 = noise(u * 3 + wob * 0.5, v * 15 + wob * 2.6, 3, 15, 3), s2 = noise(u * 6 + wob, v * 34 + wob * 4, 6, 34, 4);
    const smear = 1 - Math.abs(2 * s1 - 1), fine = 1 - Math.abs(2 * s2 - 1);
    const wx = noise(u * 17, v * 17, 17, 17, 8) - 0.5, wy = noise(u * 19, v * 19, 19, 19, 9) - 0.5; // bend the grain so no grid shows
    const g1 = noise(u * 44 + wx * 5, v * 41 + wy * 5, 44, 41, 5), g2 = noise(u * 92 + wy * 9 + g1, v * 101 + wx * 9, 92, 101, 6);
    H[i] = 0.42 * low + 0.3 * sm(smear) + 0.035 * fine + 0.13 * g1 * g1 + 0.12 * g2; // creamy folds first, grit on top
    tone[i] = 0.55 * s1 + 0.45 * low; oil[i] = step(0.52, 0.78, noise(u * 7 + wob * 2, v * 7, 7, 7, 7));
  }
  const r = rnd(kind === 'chunky' ? 311 : 77), stamp = (cx, cy, R, fn) => { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) fn((((cy + y) % N + N) % N) * N + ((cx + x) % N + N) % N, x / R, y / R); };
  // tiny pits where air got ground in
  for (let k = 0; k < 90; k++) { const R = Math.max(2, Math.round(N * (0.004 + r() * 0.007))); stamp(r() * N | 0, r() * N | 0, R, (i, x, y) => { const d = x * x + y * y; if (d < 1) H[i] -= 0.2 * (1 - d); }); }
  if (kind === 'chunky') for (let k = 0; k < 120; k++) { // broken nut pieces: rough edges, some nearly buried
    const R = Math.round(N * (0.013 + r() * r() * 0.04)), show = 0.35 + r() * 0.65, sq = 0.62 + r() * 0.38, seed = k * 7, sides = 5 + (r() * 3 | 0), rot = r() * 6.3, cut = Array.from({ length: sides }, () => 0.62 + r() * 0.36), tx = r() - 0.5, ty = r() - 0.5, cx = r() * N | 0, cy = r() * N | 0;
    stamp(cx, cy, R, (i, x, y) => { let d = -1; for (let n = 0; n < sides; n++) { const a = rot + n / sides * 6.2832; d = Math.max(d, (x * Math.cos(a) + y * Math.sin(a)) / cut[n]); } d += (noise((x + 2) * 2.6, (y + 2) * 2.6, 64, 64, seed) - 0.5) * 0.75 + Math.abs(x * Math.cos(rot) + y * Math.sin(rot)) * (1 / sq - 1) * 0.6; const m = step(1, 0.66, d) * show; if (m <= 0) return; H[i] = Math.max(H[i], mix(H[i], 0.78 + 0.34 * (x * tx + y * ty) + 0.3 * Math.max(0, 1 - d) + 0.12 * noise((x + 2) * 7, (y + 2) * 7, 64, 64, seed + 3), m)); bit[i] = Math.max(bit[i], m); });
  }
  return { N, H, oil, bit, tone };
}

const canvasTex = (N, fill, colour) => {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N);
  fill(im.data); x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t;
};
function surface(f) {
  const { N, H, oil, bit } = f, w = n => (n + N) % N, k = N / 512 * 4.4;
  const normal = canvasTex(N, d => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = (H[y * N + w(x - 1)] - H[y * N + w(x + 1)]) * k, ny = (H[w(y + 1) * N + x] - H[w(y - 1) * N + x]) * k, l = 1 / Math.hypot(nx, ny, 1), o = (y * N + x) * 4;
    d[o] = (nx * l * 0.5 + 0.5) * 255; d[o + 1] = (ny * l * 0.5 + 0.5) * 255; d[o + 2] = (l * 0.5 + 0.5) * 255; d[o + 3] = 255; } });
  const rough = canvasTex(N, d => { for (let i = 0; i < N * N; i++) { const o = i * 4; d[o] = d[o + 2] = 0; d[o + 1] = 255 * mix(mix(0.66, 0.24, oil[i] * (1 - sat(H[i] - 0.35))), 0.5, bit[i]); d[o + 3] = 255; } });
  return { normal, rough };
}
function colour(f, o) { // o: base, dark, light, bit, fleck, ribbon
  const { N, H, bit, tone } = f, B = rgb(o.base), D = rgb(o.dark), L = rgb(o.light), P = rgb(o.bit || o.base), F = rgb(o.fleck), R = o.ribbon && rgb(o.ribbon), r = rnd(1234);
  const fl = new Float32Array(N * N);
  for (let k = 0; k < 230; k++) { // ground-up skin
    const cx = r() * N, cy = r() * N, a = r() * 3.14, big = r() < 0.16, l = N * (big ? 0.008 + r() * 0.009 : 0.003 + r() * 0.004), q = l * (0.35 + r() * 0.5), s = 0.45 + r() * 0.55, m = Math.ceil(l) + 1;
    for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const e = (x * Math.cos(a) + y * Math.sin(a)) / l, g = (-x * Math.sin(a) + y * Math.cos(a)) / q, z = step(1.15, 0.6, e * e + g * g) * s, i = ((Math.round(cy + y) % N + N) % N) * N + (Math.round(cx + x) % N + N) % N; if (z > fl[i]) fl[i] = z; }
  }
  return canvasTex(N, d => { for (let i = 0; i < N * N; i++) {
    const h = sat((H[i] - 0.12) / 0.8), lo = step(0.55, 0.05, h) * 0.75, hi = step(0.5, 1, h) * 0.55 + (tone[i] - 0.5) * 0.35, rb = R ? step(0.6, 0.72, tone[i]) * 0.75 : 0, b = bit[i], g = fl[i] * (1 - b), p = b * (0.86 + 0.14 * table[(i * 13) & 65535]);
    for (let c = 0; c < 3; c++) { let v = mix(mix(B[c], D[c], lo), L[c], sat(hi)); if (R) v = mix(v, R[c], rb); v = mix(v, F[c], g * 0.8); v = mix(v, P[c] * (0.8 + 0.25 * h), p); d[i * 4 + c] = v; } d[i * 4 + 3] = 255; } }, true);
}

const LOOK = {
  classic:   { kind: 'smooth', base: '#c08a4c', dark: '#8a5626', light: '#e0b277', fleck: '#5d2c12' },
  crunchy:   { kind: 'chunky', base: '#bd8142', dark: '#84501f', light: '#dcaa6a', fleck: '#5a2910', bit: '#e9bf80' },
  honey:     { kind: 'smooth', base: '#cb8c42', dark: '#96571c', light: '#e8b970', fleck: '#6a3412', ribbon: '#c76a0a' },
  choco:     { kind: 'smooth', base: '#5e3520', dark: '#371a0d', light: '#855235', fleck: '#24100a' },
  chocoChip: { kind: 'chunky', base: '#c88a4a', dark: '#8f5824', light: '#e4b57a', fleck: '#5d2c12', bit: '#35180d' }
};
// Materials keyed by flavour; textures tile every 2 world units. Built one at a time with
// a breather in between, so the page keeps responding while the film loads.
export async function butterMaterials(keys, N) {
  const kinds = {}, out = [], rest = () => new Promise(r => setTimeout(r));
  for (const key of keys) {
    const o = LOOK[key]; await rest();
    if (!kinds[o.kind]) { const f = field(N, o.kind); await rest(); kinds[o.kind] = { f, ...surface(f) }; await rest(); }
    const s = kinds[o.kind];
    out.push(new THREE.MeshPhysicalMaterial({
      map: colour(s.f, o), normalMap: s.normal, normalScale: new THREE.Vector2(1, 1), roughnessMap: s.rough, roughness: 1,
      clearcoat: 0.42, clearcoatRoughness: 0.28, clearcoatNormalMap: s.normal, clearcoatNormalScale: new THREE.Vector2(0.35, 0.35),
      envMapIntensity: 0.75, emissive: new THREE.Color(o.base), emissiveIntensity: 0.035 // a little glow, as light bleeds through nut fat
    }));
  }
  return out;
}

// the butter itself: packed sides with shallow hollows, and a spooned swirl on top
export function butterGeometry(mobile) {
  const seg = mobile ? 96 : 168, rows = mobile ? 26 : 44, prof = [[0, 0.07], [0.74, 0.07], [0.86, 0.1], [0.92, 0.18], [0.952, 0.32], [0.965, 0.46], [0.965, 1.75], [0.945, 1.84], [0.9, 1.92], [0.86, 1.95]];
  const len = [0]; prof.forEach((p, i) => { if (i) len.push(len[i - 1] + Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1])); });
  const at = d => { let i = 1; while (i < len.length - 1 && d > len[i]) i++; const t = (d - len[i - 1]) / (len[i] - len[i - 1]); return [mix(prof[i - 1][0], prof[i][0], t), mix(prof[i - 1][1], prof[i][1], t)]; };
  const build = (R, fn) => {
    const P = [], U = [], I = [];
    for (let i = 0; i <= R; i++) for (let j = 0; j <= seg; j++) { const v = fn(i / R, j / seg); P.push(v[0], v[1], v[2]); U.push(v[3], v[4]); if (i < R && j < seg) { const k = i * (seg + 1) + j; I.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i <= R; i++) { const a = i * (seg + 1), b = a + seg, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return g;
  };
  const side = build(rows, (t, j) => {
    const [r, y] = at(t * len[len.length - 1]), a = j * Math.PI * 2, q = noise(j * 9, y * 3.2, 9, 64, 11) * 0.6 + noise(j * 21, y * 8, 21, 64, 12) * 0.4;
    const k = r * (1 - 0.034 * step(0.42, 0.9, q) * step(0, 0.12, t) * step(1, 0.93, t)); // only ever pushes inward, so it stays inside the glass
    return [Math.sin(a) * k, y, Math.cos(a) * k, j * 3, t * len[len.length - 1] / 2];
  });
  const top = build(mobile ? 34 : 64, (t, j) => {
    const r = 1 - t, a = j * Math.PI * 2, w = ((j - r * 1.9) % 1 + 1) % 1, ridge = w < 0.74 ? sm(w / 0.74) : 1 - sm((w - 0.74) / 0.26);
    const y = 1.95 + 0.27 * Math.pow(1 - r, 1.7) + (ridge * 0.125 - 0.045) * Math.pow(Math.sin(Math.PI * Math.min(1, r * 0.98 + 0.01)), 0.6) + (noise(j * 14, r * 7, 14, 64, 13) - 0.5) * 0.035 * Math.min(1, 6 * r * (1 - r));
    return [Math.sin(a) * r * 0.86, y, Math.cos(a) * r * 0.86, j * 2 - r * 0.9, r * 0.62];
  });
  return [side, top];
}

// The peanut butter splash: a twisting funnel with a torn crown, strands wound round it,
// ribbons thrown clear and droplets. Built as one distance field, then meshed with
// surface nets, so every part melts into the next the way thick liquid does.
import * as THREE from './vendor/three.module.min.js';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const CELL = 0.031, LO = [-2.7, 1.78, -2.2], N = [174, 150, 142], [NX, NY, NZ] = N;

// s: 0 calm surface, 1 full height. drift: slow motion once it is up.
export function splashGeometry(s, drift = 0) {
  const F = new Float32Array(NX * NY * NZ).fill(9), id = (x, y, z) => x + NX * (y + NY * z), r = rnd(2718);
  const blend = (i, d, k) => { const a = F[i], h = clamp(0.5 + 0.5 * (a - d) / k); F[i] = a * (1 - h) + d * h - k * h * (1 - h); };
  const box = (lo, hi, fn) => { const a = lo.map((v, n) => Math.max(0, Math.floor((v - LO[n]) / CELL))), b = hi.map((v, n) => Math.min(N[n] - 1, Math.ceil((v - LO[n]) / CELL))); for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) fn(id(x, y, z), LO[0] + x * CELL, LO[1] + y * CELL, LO[2] + z * CELL); };
  const G = new Float32Array(NX * NY * NZ).fill(9), hit = [];
  const strand = (pts, k = 0.1) => { // tapered chain of [x, y, z, radius], joined smoothly before it melts into the rest
    hit.length = 0;
    for (let n = 1; n < pts.length; n++) { const A = pts[n - 1], B = pts[n], m = Math.max(A[3], B[3]) + k + 0.03, dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = dx * dx + dy * dy + dz * dz || 1e-9;
      box([0, 1, 2].map(c => Math.min(A[c], B[c]) - m), [0, 1, 2].map(c => Math.max(A[c], B[c]) + m), (i, x, y, z) => { const t = clamp(((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / L), d = Math.hypot(x - A[0] - dx * t, y - A[1] - dy * t, z - A[2] - dz * t) - mix(A[3], B[3], t); if (G[i] === 9) hit.push(i); if (d < G[i]) G[i] = d; }); }
    for (const i of hit) { blend(i, G[i], k); G[i] = 9; }
  };
  const H = 2.45 * s, twist = 2.1 + drift * 0.5, wall = (a, h) => { const u = h / 2.45; return (0.56 - 0.16 * step(0, 0.3, u) + 1.12 * Math.pow(Math.max(0, u - 0.16), 1.5)) + (0.07 + 0.15 * u) * Math.sin(3 * a + twist * h * 1.7) + 0.06 * u * Math.sin(5 * a - 3.4 * h + 1 + drift) + 0.03 * u * Math.sin(11 * a + 4 * h); };
  // rim: tall torn peaks between low scallops
  const peaks = Array.from({ length: 8 }, (_, n) => ({ a: (n + (r() - 0.5) * 0.8) / 8 * TAU, h: 0.3 + r() * 0.7, w: 0.2 + r() * 0.2 }));
  const rim = a => { let v = 0.62 + 0.05 * Math.sin(2 * a + 1) + 0.04 * Math.sin(5 * a); for (const q of peaks) { let d = Math.abs(a - q.a); d = Math.min(d, TAU - d); v += 0.42 * q.h * Math.pow(Math.max(0, 1 - d / (q.w * 2.1)), 1.7); } return H * v; };
  // the mound it erupts from
  box([-0.95, 1.78, -0.95], [0.95, 2.45, 0.95], (i, x, y, z) => { const q = Math.hypot(x, z), a = Math.atan2(z, x); F[i] = (y - (1.97 + (0.12 + 0.22 * s) * Math.exp(-q * q * 5) + 0.035 * Math.sin(3 * a + q * 9))) * 0.8; F[i] = Math.max(F[i], (q - 0.84)); });
  if (s > 0.03) {
    const top = H * 1.02 + 2;
    box([-1.9, 1.9, -1.9], [1.9, 2 + H * 1.05 + 0.1, 1.9], (i, x, y, z) => { const h = y - 2, a = (Math.atan2(z, x) + TAU) % TAU, q = Math.hypot(x, z), lim = rim(a), th = mix(0.2, 0.05, clamp(h / Math.max(0.2, lim))) + 0.026 * Math.sin(5 * a + twist * h * 3); let d = Math.abs(q - wall(a, Math.max(0, h))) * 0.8 - th; const e = (h - lim) * 0.6, k = 0.07, m = clamp(0.5 + 0.5 * (d - e) / k); d = mix(e, d, m) + k * m * (1 - m); blend(i, d, 0.13); });
    for (let n = 0; n < 5; n++) { const a0 = n / 5 * TAU + 0.4, P = []; for (let t = 0; t <= 1.001; t += 0.05) { const h = t * H * (0.72 + 0.08 * (n % 3)), a = a0 - twist * h * 0.62, q = wall((a + TAU * 3) % TAU, h) + 0.045; P.push([Math.cos(a) * q, 2 + h, Math.sin(a) * q, mix(0.15, 0.055, t)]); } strand(P, 0.14); }
    peaks.forEach((q, n) => { // peaks tear into short fingers; beads break off and fly on
      const h0 = rim(q.a) - 0.1, R = wall(q.a, h0), out = (0.1 + 0.34 * q.h * q.h) * s, bend = 0.25 * Math.sin(n * 2.4), P = [];
      const at = t => { const o = R + out * t * 0.8, h = h0 + out * (1.35 * t - 0.42 * t * t), a = q.a + bend * t; return [Math.cos(a) * o, 2 + h, Math.sin(a) * o]; };
      for (let t = 0; t <= 1.001; t += 0.1) P.push([...at(t), mix(0.075, 0.014, Math.pow(t, 0.75))]);
      P.push([...at(1.05), 0.02 + 0.026 * q.h]); strand(P, 0.13);
      for (let b = 0; b < 3; b++) { const t = 1.28 + b * (0.26 + 0.12 * Math.sin(n + b)), R2 = (0.052 - 0.012 * b) * (0.6 + 0.7 * q.h), A = at(t), B = at(t + 0.05); strand([[...A, R2], [...B, R2 * 0.75]], 0.03); }
    });
    [[0.5, 1.25, 1.0], [2.5, 1.05, 0.72], [4.5, 1.35, 0.9]].forEach(([a0, turns, reach], n) => { // strands whirl round the funnel and fly off the end
      const P = [], at = t => { const a = a0 - turns * TAU * 0.55 * t - drift * 0.15, h = H * (0.1 + (0.62 + 0.1 * n) * t), o = wall(((a % TAU) + TAU) % TAU, Math.min(h, H * 0.8)) * (1 - 0.35 * step(0.55, 1, t)) + 0.04 + reach * s * Math.pow(step(0.35, 1.05, t), 1.3); return [Math.cos(a) * o, 2 + h, Math.sin(a) * o]; };
      for (let t = 0; t <= 1.001; t += 0.03) P.push([...at(t), mix(0.13, 0.022, Math.pow(t, 0.9)) * (1 + 0.25 * Math.sin(t * 17 + n * 2) * step(0.5, 1, t))]); P.push([...at(1.015), 0.055]); strand(P, 0.11);
      [[1.08, 0.05], [1.17, 0.036], [1.25, 0.024]].forEach(([t, R]) => strand([[...at(t), R], [...at(t + 0.02), R * 0.8]], 0.03));
    });
    for (let n = 0; n < 60; n++) { const a = r() * TAU, v = 0.75 + r() * 1.45, up = 0.7 + r() * 2.1, big = r(), R = 0.022 + big * big * big * 0.085, q = 0.35 + v * s, y = 2.1 + H * 0.35 + s * up * 0.95 - (1 - s) * 0.4 - drift * 0.06, x = Math.cos(a) * q, z = Math.sin(a) * q; strand([[x, y, z, R], [x + Math.cos(a) * R * 0.9, y + R * (0.5 + r()), z + Math.sin(a) * R * 0.9, R * 0.7]], 0.03); }
  }
  // surface nets
  const V = [], NO = [], UV = [], I = [], at = new Int32Array(NX * NY * NZ).fill(-1), off = [0, 1, NX, NX + 1, NX * NY, NX * NY + 1, NX * NY + NX, NX * NY + NX + 1];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], sx = NX, sxy = NX * NY;
  for (let z = 1; z < NZ - 2; z++) for (let y = 1; y < NY - 2; y++) for (let x = 1; x < NX - 2; x++) {
    const o = id(x, y, z); let mask = 0; for (let c = 0; c < 8; c++) if (F[o + off[c]] < 0) mask |= 1 << c; if (!mask || mask === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0; for (const [a, b] of E) { if (((mask >> a) ^ (mask >> b)) & 1) { const A = F[o + off[a]], B = F[o + off[b]], t = A / (A - B); px += mix(a & 1, b & 1, t); py += mix(a >> 1 & 1, b >> 1 & 1, t); pz += mix(a >> 2, b >> 2, t); n++; } }
    px /= n; py /= n; pz /= n; at[o] = V.length / 3; const X = LO[0] + (x + px) * CELL, Y = LO[1] + (y + py) * CELL, Z = LO[2] + (z + pz) * CELL; V.push(X, Y, Z);
    let gx = 0, gy = 0, gz = 0; for (let c = 0; c < 8; c++) { const w = (c & 1 ? px : 1 - px) * (c >> 1 & 1 ? py : 1 - py) * (c >> 2 ? pz : 1 - pz), q = o + off[c]; gx += w * (F[q + 1] - F[q - 1]); gy += w * (F[q + sx] - F[q - sx]); gz += w * (F[q + sxy] - F[q - sxy]); } const l = Math.hypot(gx, gy, gz) || 1; NO.push(gx / l, gy / l, gz / l);
    UV.push(X * 0.5 + Z * 0.31, Y * 0.5 + Z * 0.22);
  }
  for (let z = 1; z < NZ - 2; z++) for (let y = 1; y < NY - 2; y++) for (let x = 1; x < NX - 2; x++) { const o = id(x, y, z), a = F[o] < 0; const quad = (b, c, d, flip) => { const A = at[o], B = at[b], Cc = at[c], D = at[d]; if (A < 0 || B < 0 || Cc < 0 || D < 0) return; flip ? I.push(A, Cc, B, B, Cc, D) : I.push(A, B, Cc, B, D, Cc); };
    if (a !== F[o + 1] < 0) quad(o - sx, o - sxy, o - sx - sxy, !a); if (a !== F[o + sx] < 0) quad(o - sxy, o - 1, o - 1 - sxy, !a); if (a !== F[o + sxy] < 0) quad(o - 1, o - sx, o - 1 - sx, !a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NO, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); return g;
}

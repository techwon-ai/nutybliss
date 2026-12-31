// NUTYBLISS homepage film: one real-time 3D set, one camera, driven by scroll.
// Shots: hero > label close-up > exploded jar > five flavours > gym > kids.
// Everything is built in code from the measured jar profile; the only downloads
// are the five label textures and the brand font.
import * as THREE from './vendor/three.module.min.js';
import { FontLoader } from './vendor/FontLoader.js';
import { TextGeometry } from './vendor/TextGeometry.js';

const V3 = THREE.Vector3, C = THREE.Color;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242);

// ── packaging colours, sampled from the jars ────────────────────────────────
export const FLAVOURS = [
  { key: 'classic',   word: 'CLASSIC',   base: '#4d1590', accent: '#ff6a1f', butter: '#b98247', letter: '#ffb21a' },
  { key: 'crunchy',   word: 'CRUNCHY',   base: '#1f929e', accent: '#ff8a24', butter: '#bd7a38', letter: '#fff0d2' },
  { key: 'honey',     word: 'HONEY',     base: '#e0a200', accent: '#8a351c', butter: '#cc8438', letter: '#fff0d2' },
  { key: 'choco',     word: 'CHOCO',     base: '#cf3a22', accent: '#3b1d10', butter: '#5a321d', letter: '#ffc21a' },
  { key: 'chocoChip', word: 'CHOC CHIP', base: '#74100c', accent: '#e8352a', butter: '#d3853e', letter: '#ff8a24' }
];

// ── scroll timeline (units are screens of scroll) ───────────────────────────
const T = { hero: 0, close: 0.85, open: 1.75, hold: 2.35, fl: 3.25, step: 0.72, gym: 7.15, kids: 8.1, end: 8.45 };
export const TIMELINE = T;
const X = { car: 30, gym: 60, kids: 90 };

export async function createScene({ canvas, callouts = [], onReady, reduced = false }) {
  const mobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 80);

  // ── studio reflections: a dark room with a few softboxes ──────────────────
  {
    const room = new THREE.Scene();
    room.background = new C(0x0c0412);
    const box = (col, power, w, h, p) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new C(col).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(...p); m.lookAt(0, 0, 0); room.add(m);
    };
    box('#fff1da', 9, 2.2, 7, [-6, 3, 4]);
    box('#ff7a2a', 7, 1.6, 7, [6.5, 2, -2]);
    box('#a45cff', 5, 5, 2, [0, 7, -3]);
    box('#ffffff', 5, 0.7, 6, [4.5, 2, 6]);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, 0.03).texture;
    scene.environmentIntensity = 0.55;
    pm.dispose();
  }

  // ── backdrop: the wave shapes from the label, as a painted studio wall ────
  const bgU = { c0: { value: new C(FLAVOURS[0].base) }, c1: { value: new C(FLAVOURS[0].accent) }, asp: { value: 1 }, t: { value: 0 }, s: { value: 0 }, glow: { value: new THREE.Vector2(0.5, 0.52) } };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bgU, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 u; uniform vec3 c0,c1; uniform float asp,t,s; uniform vec2 glow;
      float b(vec2 p, vec2 c, float r){ return r*r*mix(.34,1.,smoothstep(.45,1.3,asp))/max(dot(p-c,p-c),1e-4); }
      void main(){
        vec2 p=(u-.5)*vec2(asp,1.); float k=max(asp,.62);
        float a=t*.12+s*.9;
        float f=b(p,vec2(-.52*k+.05*sin(a),.46+.05*cos(a*1.3)),.30)
               +b(p,vec2(-.18*k,.66+.06*sin(a*.8)),.20)
               +b(p,vec2(.50*k+.06*cos(a),-.40+.05*sin(a*1.1)),.34)
               +b(p,vec2(.18*k,-.72),.24)
               +b(p,vec2(.56*k,.62+.04*sin(a*1.7)),.17);
        float m=smoothstep(.97,1.03,f);
        vec3 c=mix(c0,c1,m*.92);
        float d=length((u-glow)*vec2(min(asp,1.5),1.12));
        float L=mix(1.16,.24,smoothstep(.04,.88,d));
        gl_FragColor=vec4(pow(c,vec3(1.+max(0.,1.-L)*.75))*L,1.);
      }`
  }));
  bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);

  // ── floor catches shadows only, so jars sit in the colour ─────────────────
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ opacity: 0.55, color: 0x12021f }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.material.depthWrite = false; scene.add(floor);

  // ── low-key rig: one warm key, two coloured rims, almost no fill ──────────
  const rig = new THREE.Group(); scene.add(rig);
  const spot = (col, power, p, ang, pen, shadow) => {
    const l = new THREE.SpotLight(col, power, 40, ang, pen, 1.6);
    l.position.set(...p); l.target.position.set(0, 1.3, 0); rig.add(l, l.target);
    if (shadow) { l.castShadow = true; l.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 7; l.shadow.camera.near = 3; l.shadow.camera.far = 24; }
    return l;
  };
  const key = spot('#ffe9c9', 210, [-4.6, 7.2, 6.4], 0.62, 0.9, true);
  const rimA = spot('#ff7a2a', 260, [5.4, 4.2, -5.2], 0.8, 0.8);
  const rimB = spot('#c47bff', 150, [-5.8, 3.4, -4.6], 0.8, 0.8);
  const fill = new THREE.HemisphereLight('#ffe8d0', '#3b0f5e', 0.34); scene.add(fill);

  // ── load label art + brand font ───────────────────────────────────────────
  const tl = new THREE.TextureLoader();
  const tex = u => new Promise((ok, no) => tl.load(u, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));
  const [labels, mascotT, font] = await Promise.all([
    Promise.all(FLAVOURS.map(f => tex(`/3d/label-${f.key}.webp`))),
    tex('/images/mascot.webp'),
    new Promise((ok, no) => new FontLoader().load('/3d/bagel.json', ok, undefined, no))
  ]);

  // ── the jar (1 unit = jar radius; profile measured from the product photo) ─
  const pts = a => a.map(([r, y]) => new THREE.Vector2(r, y));
  const SEG = mobile ? 64 : 96;
  const glassGeo = new THREE.LatheGeometry(pts([[0, 0.05], [0.7, 0.05], [0.8, 0], [0.89, 0.035], [0.955, 0.13], [0.988, 0.27], [1, 0.42], [1, 1.76], [0.985, 1.85], [0.945, 1.93], [0.9, 1.98], [0.895, 2.08], [0.91, 2.1], [0.91, 2.14], [0.88, 2.16]]), SEG);
  const coreGeo = new THREE.LatheGeometry(pts([[0, 0.07], [0.74, 0.07], [0.86, 0.1], [0.92, 0.18], [0.955, 0.32], [0.965, 0.45], [0.965, 1.75], [0.945, 1.84], [0.9, 1.92], [0.86, 1.95]]), SEG);
  const swirlGeo = (() => { // spooned swirl on top of the butter
    const g = new THREE.CylinderGeometry(0.86, 0.86, 0.001, SEG, 1), R = 22, P = [], N = [], I = [];
    g.dispose();
    for (let i = 0; i <= R; i++) for (let j = 0; j <= SEG; j++) {
      const r = i / R, a = j / SEG * Math.PI * 2, w = Math.sin(a - r * 11);
      const y = 1.95 + 0.2 * Math.pow(1 - r, 1.6) + 0.055 * w * r * (1 - r) * 3.4 - 0.05 * Math.sin(r * Math.PI);
      P.push(Math.cos(a) * r * 0.86, y, Math.sin(a) * r * 0.86); N.push(0, 1, 0);
      if (i < R && j < SEG) { const k = i * (SEG + 1) + j; I.push(k, k + 1, k + SEG + 1, k + 1, k + SEG + 2, k + SEG + 1); }
    }
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    b.setIndex(I); b.computeVertexNormals(); return b;
  })();
  const labelGeo = new THREE.CylinderGeometry(1.008, 1.008, 1.25, SEG, 1, true, Math.PI); // seam at the back
  const lidGeo = (() => {
    const s = new THREE.Shape(), n = 92;
    for (let i = 0; i < n; i++) for (const [o, r] of [[0, 0.945], [0.28, 0.975], [0.62, 0.975], [0.9, 0.945]]) {
      const a = (i + o) / n * Math.PI * 2; s[i + o ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.02, bevelSegments: 3, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, 2.135, 0); return g;
  })();
  const lidTop = new THREE.TorusGeometry(0.84, 0.018, 8, SEG); lidTop.rotateX(Math.PI / 2); lidTop.translate(0, 2.592, 0);

  const speck = (() => { // roasted-skin flecks in the butter
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(${70 + rand() * 60 | 0},${30 + rand() * 30 | 0},10,${0.12 + rand() * 0.5})`; x.beginPath(); x.ellipse(rand() * 512, rand() * 512, 0.6 + rand() * 1.8, 0.6 + rand() * 1.2, rand() * 3, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#fff4e4', transparent: true, opacity: 0.13, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.4 });
  const lidMat = new THREE.MeshPhysicalMaterial({ color: '#17141a', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 1.5 });
  const coreMats = FLAVOURS.map(f => new THREE.MeshPhysicalMaterial({ color: f.butter, map: speck, roughness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.8 }));
  const labelMats = labels.map(t => new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.46, clearcoat: 0.45, clearcoatRoughness: 0.22, envMapIntensity: 0.9, side: THREE.DoubleSide }));

  function makeJar(i) {
    const j = new THREE.Group(), add = (parent, g, m, cast) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = cast; parent.add(o); return o; };
    const p = { glass: new THREE.Group(), label: new THREE.Group(), core: new THREE.Group(), lid: new THREE.Group() };
    add(p.core, coreGeo, coreMats[i], true); add(p.core, swirlGeo, coreMats[i], true);
    const gl = add(p.glass, glassGeo, glassMat, false); gl.renderOrder = 2;
    const lb = add(p.label, labelGeo, labelMats[i], true); lb.position.y = 1.11;
    add(p.lid, lidGeo, lidMat, true); add(p.lid, lidTop, lidMat, false);
    j.add(p.core, p.label, p.lid, p.glass); j.userData = p; return j;
  }

  // ── chunky brand lettering that stands in the set ─────────────────────────
  function makeWord(str, size, face, side) {
    const g = new TextGeometry(str, { font, size, depth: size * 0.26, curveSegments: mobile ? 5 : 9, bevelEnabled: true, bevelThickness: size * 0.05, bevelSize: size * 0.028, bevelSegments: mobile ? 2 : 4 });
    g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, 0);
    const m = new THREE.Mesh(g, [
      new THREE.MeshPhysicalMaterial({ color: face, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, envMapIntensity: 0.7 }),
      new THREE.MeshStandardMaterial({ color: side, roughness: 0.55, envMapIntensity: 0.6 })
    ]);
    m.castShadow = m.receiveShadow = true;
    m.userData.w = b.max.x - b.min.x; m.userData.h = b.max.y - b.min.y;
    return m;
  }

  // ── peanuts: whole shells and roasted kernels ─────────────────────────────
  const shellGeo = (() => {
    const g = new THREE.SphereGeometry(1, mobile ? 36 : 56, mobile ? 28 : 44), p = g.attributes.position, v = new V3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const t = v.y, rho = Math.hypot(v.x, v.z) || 1e-5, a = Math.atan2(v.z, v.x);
      let r = Math.pow(Math.max(0, 1 - t * t), 0.42) * (0.43 + 0.1 * Math.sin(Math.min(1, Math.abs(t) * 1.55) * Math.PI / 2) + (t < 0 ? 0.045 : 0));
      const rib = Math.pow(Math.abs(Math.sin(a * 5 + t * 0.5)), 0.45), ring = Math.pow(Math.abs(Math.sin(t * 8.5 + Math.sin(a * 5) * 0.35)), 0.45);
      r *= 1.04 - 0.15 * Math.max(1 - rib, 1 - ring); p.setXYZ(i, v.x / rho * r + 0.07 * Math.cos(t * 1.8), t * 1.02, v.z / rho * r);
    }
    g.computeVertexNormals(); return g;
  })();
  const kernelGeo = (() => {
    const g = new THREE.SphereGeometry(1, 26, 20), p = g.attributes.position, v = new V3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.62 - 0.1 * v.y - 0.05 * Math.exp(-Math.pow(v.x * 7, 2)); p.setXYZ(i, v.x * k, v.y * 0.92, v.z * k); }
    g.computeVertexNormals(); return g;
  })();
  const shellMat = new THREE.MeshStandardMaterial({ color: '#e0a85e', roughness: 0.78, envMapIntensity: 0.5 });
  const kernelMat = new THREE.MeshPhysicalMaterial({ color: '#d98f45', roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.4, envMapIntensity: 0.7 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new V3(), P0 = new V3();
  function swarm(geo, mat, list) {
    const m = new THREE.InstancedMesh(geo, mat, list.length); m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.userData.list = list; return m;
  }
  function pose(m, time, burst) {
    m.userData.list.forEach((n, i) => {
      const b = n.b ? clamp(burst * 1.25 - n.d * 0.25) : 1, e = 1 - Math.pow(1 - b, 3);
      P0.set(lerp(n.o ? n.o[0] : n.p[0], n.p[0], e), lerp(n.o ? n.o[1] : n.p[1], n.p[1], e) + Math.sin(time * 0.6 + n.d * 9) * 0.07, lerp(n.o ? n.o[2] : n.p[2], n.p[2], e));
      E.set(n.r[0] + time * n.s, n.r[1] + time * n.s * 0.7, n.r[2]); S.setScalar(n.k * (n.b ? e : 1) + 1e-5);
      m.setMatrixAt(i, M.compose(P0, Q.setFromEuler(E), S));
    });
    m.instanceMatrix.needsUpdate = true;
  }
  const nut = (p, k, extra) => ({ p, k, r: [rand() * 6, rand() * 6, rand() * 6], s: (rand() - 0.5) * 0.5, d: rand(), ...extra });

  // ── SET 1: hero jar, letters, peanuts ─────────────────────────────────────
  const set1 = new THREE.Group(), pivot = new THREE.Group(), slide = new THREE.Group(), hero = makeJar(0);
  slide.add(hero); pivot.add(slide); set1.add(pivot); scene.add(set1);
  const wGO = makeWord('GO', 1.75, '#ff7a1c', '#a81f3c'), wNUTS = makeWord('NUTS', 1.75, '#ff7a1c', '#a81f3c');
  set1.add(wGO, wNUTS);
  const heroShells = swarm(shellGeo, shellMat, [
    nut([-3.5, 3.55, -2.4], 0.44), nut([3.2, 3.75, -3.2], 0.4), nut([1.55, 0.33, 1.7], 0.36, { s: 0, r: [0, 0.4, 1.45] }), nut([2.75, 0.3, 1.1], 0.33, { s: 0, r: [0.2, 2.3, 1.5] }),
    nut([-2.5, 0.5, 4.6], 0.44), nut([2.7, 2.85, 4.3], 0.36), nut([5.6, 1.2, -5], 0.6), nut([-6.2, 1.6, -5.5], 0.6)
  ]);
  const ring = [];
  for (let i = 0; i < (mobile ? 26 : 46); i++) {
    const a = rand() * Math.PI * 2, r = 2.0 + rand() * 2.8, h = (rand() - 0.5) * 6.4;
    ring.push(nut([Math.cos(a) * r, 2.9 + h * 0.75, Math.sin(a) * r * 0.9 - 0.4], 0.13 + rand() * 0.12, { b: true, o: [0, 2.4, 0], s: (rand() - 0.5) * 1.6 }));
  }
  const heroKernels = swarm(kernelGeo, kernelMat, ring);
  heroKernels.castShadow = false; set1.add(heroShells, heroKernels);
  const anchors = ['lid', 'core', 'label', 'glass'].map(k => { const o = new THREE.Object3D(); hero.userData[k].add(o); return o; });

  // ── SET 2: flavour carousel ───────────────────────────────────────────────
  const set2 = new THREE.Group(), wheel = new THREE.Group(), WR = 3.5; set2.position.x = X.car; wheel.position.z = -WR; set2.add(wheel); scene.add(set2);
  const flJars = FLAVOURS.map((f, i) => { const j = makeJar(i), a = i / 5 * Math.PI * 2; j.position.set(Math.sin(a) * WR, 0, Math.cos(a) * WR); wheel.add(j); return j; });
  const flWords = FLAVOURS.map(f => { const w = makeWord(f.word, 1.5, f.letter, f.key === 'classic' ? '#a81f3c' : '#4a1030'); w.position.set(0, 2.3, -1.12); set2.add(w); return w; });
  const flNuts = swarm(shellGeo, shellMat, [nut([-3.1, 0.6, 3.4], 0.42), nut([3.0, 3.1, 2.9], 0.34), nut([-4.6, 3.6, -3], 0.42), nut([1.7, 0.3, 1.2], 0.32, { s: 0, r: [0.1, 1, 1.5] }), nut([-1.7, 0.3, 1.0], 0.3, { s: 0, r: [0.2, 2.6, 1.5] })]);
  set2.add(flNuts);

  // ── SET 3: gym. The plates on this bar are jars. ──────────────────────────
  const set3 = new THREE.Group(), bell = new THREE.Group(); set3.position.x = X.gym; set3.add(bell); scene.add(set3);
  {
    const steel = new THREE.MeshStandardMaterial({ color: '#d7d2dc', metalness: 1, roughness: 0.28, envMapIntensity: 1.8 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 8.2, 24), steel); bar.rotation.z = Math.PI / 2; bar.castShadow = true; bell.add(bar);
    const collar = new THREE.CylinderGeometry(0.26, 0.26, 0.16, 28);
    for (const s of [-1, 1]) {
      const a = makeJar(1); a.rotation.set(0, 0, -s * Math.PI / 2); a.position.set(s * 1.15, 0, 0); bell.add(a);
      a.children.forEach(c => { c.rotation.y = s > 0 ? -Math.PI / 2 * 0 : 0; });
      const c1 = new THREE.Mesh(collar, steel); c1.rotation.z = Math.PI / 2; c1.position.x = s * 1.03; bell.add(c1);
      const c2 = c1.clone(); c2.position.x = s * 3.86; bell.add(c2);
    }
  }
  const wLIFT = makeWord('LIFT', 2.1, '#ffb21a', '#a81f3c'); set3.add(wLIFT);
  const gymNuts = swarm(kernelGeo, kernelMat, Array.from({ length: mobile ? 12 : 22 }, () => nut([(rand() - 0.5) * 9, 0.6 + rand() * 4, (rand() - 0.35) * 6], 0.13 + rand() * 0.13, { s: (rand() - 0.5) * 1.4 }))); set3.add(gymNuts);

  // ── SET 4: kids. Toast with a peanut-butter grin, and the mascot. ─────────
  const set4 = new THREE.Group(), toast = new THREE.Group(); set4.position.x = X.kids; scene.add(set4);
  {
    const slice = k => { const s = new THREE.Shape(); s.moveTo(-0.95 * k, -1.05 * k); s.quadraticCurveTo(-1.12 * k, -1.05 * k, -1.1 * k, -0.85 * k); s.lineTo(-1.06 * k, 0.32 * k); s.bezierCurveTo(-1.55 * k, 0.5 * k, -1.45 * k, 1.22 * k, -0.75 * k, 1.2 * k); s.lineTo(0.75 * k, 1.2 * k); s.bezierCurveTo(1.45 * k, 1.22 * k, 1.55 * k, 0.5 * k, 1.06 * k, 0.32 * k); s.lineTo(1.1 * k, -0.85 * k); s.quadraticCurveTo(1.12 * k, -1.05 * k, 0.95 * k, -1.05 * k); return s; };
    const ex = (k, d, b, col, rough, z, cc = 0) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(slice(k), { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 20 }), new THREE.MeshPhysicalMaterial({ color: col, roughness: rough, clearcoat: cc, clearcoatRoughness: 0.3 })); m.position.z = z; m.castShadow = m.receiveShadow = true; toast.add(m); return m; };
    ex(1, 0.24, 0.07, '#a85f24', 0.85, 0); ex(0.93, 0.05, 0.03, '#f3cd92', 0.9, 0.3); ex(0.76, 0.05, 0.075, '#c5853f', 0.4, 0.38, 0.7);
    const dark = new THREE.MeshPhysicalMaterial({ color: '#2c140a', roughness: 0.25, clearcoat: 1 });
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 18), dark); e.scale.set(1, 1.25, 0.6); e.position.set(s * 0.36, 0.34, 0.53); toast.add(e); const g = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff' })); g.position.set(s * 0.36 + 0.05, 0.42, 0.62); toast.add(g); }
    const sm = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.062, 14, 40, Math.PI * 0.8), dark); sm.rotation.z = Math.PI * 1.1; sm.position.set(0, 0.06, 0.52); toast.add(sm);
  }
  toast.position.set(0.1, 1.2, 0.25); toast.rotation.set(-0.12, -0.12, 0.05); set4.add(toast);
  const kidJar = makeJar(4); kidJar.position.set(2.35, 0, -0.5); kidJar.rotation.y = -0.18; set4.add(kidJar);
  const mascot = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7), new THREE.MeshBasicMaterial({ map: mascotT, transparent: true, alphaTest: 0.35, color: '#f3e6dd' }));
  mascot.position.set(-2.55, 1.7, -0.45); mascot.castShadow = true;
  mascot.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mascotT, alphaTest: 0.5 }); set4.add(mascot);
  const wYUM = makeWord('YUM!', 1.9, '#e23a22', '#6d1036'); set4.add(wYUM);

  // ── camera shots, landscape and portrait ──────────────────────────────────
  // t, camera, look-at, focus point, aperture, backdrop colours
  const f = FLAVOURS, mix = (base, accent) => [new C(base), new C(accent)];
  let shots = [], wide = true;
  // phrase fills ~92% of the frame; heroX is the middle of the phrase relative to the jar
  const heroK = () => clamp((camera.aspect * 5.45 * 0.95 - 1.5) / (wGO.userData.w + wNUTS.userData.w), 0.5, 1.15);
  const heroX = () => (wNUTS.userData.w - wGO.userData.w) * heroK() / 2;
  function buildShots() {
    const L = wide; shots = [];
    const add = (t, cam, look, foc, ap, col) => shots.push({ t, cam: new V3(...cam), look: new V3(...look), foc: new V3(...foc), ap, col });
    const purple = mix('#4d1590', '#ff6a1f'), orange = mix('#f2600f', '#5a1899');
    if (L) {
      add(T.hero, [heroX() * 0.75, 1.55, 10.4], [heroX(), 1.34, 0], [0, 1.3, 1], 0.9, purple);
      add(T.close, [-1.9, 0.95, 4.5], [0.25, 1.25, 0], [-0.2, 1.2, 1], 1.7, purple);
      add(T.open, [0.6, 3.1, 12.6], [0, 2.95, 0], [0, 2.9, 0.9], 0.8, orange);
      add(T.hold, [-1.2, 3.6, 12.0], [0, 2.95, 0], [0, 2.9, 0.9], 0.9, orange);
    } else {
      add(T.hero, [0, 2.2, 14.4], [0, 1.88, 0], [0, 1.3, 1], 0.9, purple);
      add(T.close, [-1.3, 1.0, 6.4], [0.1, 1.05, 0], [-0.1, 1.2, 1], 1.5, purple);
      add(T.open, [0.6, 3.0, 22], [0, 2.0, 0], [0, 2.9, 0.9], 0.7, orange);
      add(T.hold, [-1.2, 3.4, 21], [0, 2.0, 0], [0, 2.9, 0.9], 0.8, orange);
    }
    f.forEach((v, i) => add(T.fl + i * T.step, [X.car + (i % 2 ? 0.35 : -0.35) - (L ? 0.8 : 0), L ? 1.95 : 2.3, L ? 10.2 : 14.6], [X.car - (L ? 0.95 : 0), L ? 1.78 : 1.45, 0], [X.car, 1.4, 0.75], 0.95, mix(v.base, v.accent)));
    add(T.gym, [X.gym - (L ? 3.2 : 1.0), L ? 1.2 : 1.7, L ? 11.4 : 19], [X.gym - (L ? 1.25 : 0), L ? 1.75 : 1.5, 0], [X.gym, 1.5, 0.5], 0.85, mix('#17103f', '#ff6a1f'));
    add(T.kids, [X.kids - (L ? 0.9 : -0.3), 2.0, L ? 11.6 : 18.6], [X.kids - (L ? 1.5 : 0), L ? 1.8 : 1.35, 0], [X.kids, 1.4, 0.3], 0.8, mix('#f0b400', '#ff6a1f'));
    add(T.end, [X.kids - (L ? 1.9 : 0.3), 2.2, L ? 11 : 17.8], [X.kids - (L ? 1.5 : 0), L ? 1.75 : 1.3, 0], [X.kids, 1.4, 0.3], 0.8, mix('#f0b400', '#ff6a1f'));
  }
  function layout() {
    const fit = (w, max) => Math.min(1, max / w.userData.w);
    if (wide) {
      const k = heroK();
      wGO.scale.setScalar(k); wNUTS.scale.setScalar(k);
      wGO.position.set(-0.72 - wGO.userData.w * k / 2, 0.55, -0.55); wNUTS.position.set(0.78 + wNUTS.userData.w * k / 2, 0.55, -0.55);
      wGO.rotation.set(0, 0.16, 0.05); wNUTS.rotation.set(0, -0.14, -0.035);
      flWords.forEach(w => { w.scale.setScalar(fit(w, 7.6)); w.position.y = 2.2; });
      wLIFT.position.set(0, 2.2, -1.3); wLIFT.scale.setScalar(1); bell.position.set(0, 1.42, 0); bell.rotation.set(0.12, 0.3, 0.09); bell.scale.setScalar(0.86);
      wYUM.position.set(0.1, 2.25, -1.4); wYUM.scale.setScalar(1);
      toast.scale.setScalar(1); mascot.position.x = -2.55; kidJar.position.set(2.35, 0, -0.5);
    } else {
      wGO.scale.setScalar(0.74); wNUTS.scale.setScalar(fit(wNUTS, 3.4));
      wGO.position.set(-0.28, 3.98, -0.7); wNUTS.position.set(0.02, 2.62, -0.7); wGO.rotation.set(0, 0.12, 0.07); wNUTS.rotation.set(0, -0.08, -0.03);
      flWords.forEach(w => { w.scale.setScalar(fit(w, 3.75)); w.position.y = 2.95; });
      wLIFT.position.set(0, 3.0, -1.6); wLIFT.scale.setScalar(fit(wLIFT, 4.2)); bell.position.set(0, 1.35, 0); bell.rotation.set(0.12, 0.42, 0.2); bell.scale.setScalar(0.58);
      wYUM.position.set(0, 3.2, -1.6); wYUM.scale.setScalar(fit(wYUM, 4.0));
      toast.scale.setScalar(0.8); mascot.position.x = -1.3; kidJar.position.set(1.28, 0, -1.0);
    }
    toast.position.set(wide ? 0.1 : 0.45, wide ? 1.2 : 0.99, wide ? 0.25 : 0.7);
  }

  // ── lens: depth of field, tone curve, vignette and grain in one pass ──────
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: mobile ? 2 : 4 });
  rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const lensU = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, near: { value: camera.near }, far: { value: camera.far }, focus: { value: 10 }, ap: { value: 1 }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 } };
  const rt2 = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: lensU, depthTest: false, depthWrite: false, defines: { N: mobile ? 22 : 44 },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tC,tD; uniform float near,far,focus,ap,time; uniform vec2 res;
      float zz(vec2 p){ float d=texture2D(tD,p).r*2.-1.; return 2.*near*far/(far+near-d*(far-near)); }
      float coc(float z){ return clamp((abs(z-focus)-.8)/z*2.1*ap,0.,1.); }
      float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){
        float z0=zz(u), c0=coc(z0), R=res.y*.021, a0=h(gl_FragCoord.xy)*6.2832;
        vec3 mid=texture2D(tC,u).rgb, acc=mid; float W=1., fg=0.;
        for(int i=0;i<N;i++){
          float r=sqrt((float(i)+.5)/float(N)), a=float(i)*2.39996+a0;
          vec2 q=u+vec2(cos(a),sin(a))*r*R/res; float z=zz(q), c=coc(z);
          if(z>z0) c=min(c,c0*1.15);
          float w=smoothstep(r-.12,r+.12,c); vec3 s=min(texture2D(tC,q).rgb,vec3(3.5));
          if(z<z0-.6) fg+=w; w*=1.+.25*smoothstep(.8,3.,max(s.r,s.g)); acc+=s*w; W+=w;
        }
        float k=max(smoothstep(.015,.075,c0),smoothstep(.01,.12,fg/float(N)));
        gl_FragColor=vec4(mix(mid,acc/W,k),k);
      }`
  }));
  lens.frustumCulled = false;
  const grade = new THREE.Mesh(lens.geometry, new THREE.ShaderMaterial({
    uniforms: { tC: { value: rt2.texture }, res: lensU.res, time: lensU.time }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tC; uniform vec2 res; uniform float time;
      vec3 tone(vec3 c){ float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); const float s=.76; if(p<s) return c; float d=1.-s; float n=1.-d*d/(p+d-s); c*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(c,vec3(n),g); }
      float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){
        vec4 m=texture2D(tC,u); vec3 a=m.rgb; float W=1.;
        for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ if(x==0&&y==0) continue; vec4 s=texture2D(tC,u+vec2(x,y)*1.1/res); float w=s.a*m.a; a+=s.rgb*w; W+=w; }
        vec3 col=a/W; vec2 v=(u-.5)*vec2(1.,.9); col*=1.-.5*smoothstep(.14,.66,dot(v,v)*1.7);
        col=tone(col*1.08); col=mix(col*12.92,1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,col));
        col+=(h(gl_FragCoord.xy+fract(time)*91.)-.5)*.018;
        gl_FragColor=vec4(col,1.);
      }`
  }));
  grade.frustumCulled = false;
  const lensScene = new THREE.Scene(), lensCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); lensScene.add(lens); const gradeScene = new THREE.Scene(); gradeScene.add(grade);

  let q = 1;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.6) * q;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    rt.setSize(Math.round(w * dpr), Math.round(h * dpr)); rt2.setSize(Math.round(w * dpr), Math.round(h * dpr)); lensU.res.value.set(w * dpr, h * dpr);
    camera.aspect = w / h; camera.updateProjectionMatrix(); bgU.asp.value = camera.aspect;
    wide = camera.aspect > 1; buildShots(); layout();
  }

  // ── one frame at timeline position p ──────────────────────────────────────
  const cam = new V3(), look = new V3(), foc = new V3(), dir = new V3(), v = new V3(), mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; } }, { passive: true });

  function render(p, time) {
    let i = 0; while (i < shots.length - 2 && p > shots[i + 1].t) i++;
    const A = shots[i], B = shots[i + 1], k = ease(clamp((p - A.t) / (B.t - A.t)));
    const far = Math.abs(A.cam.x - B.cam.x) > 10; // moving between sets
    cam.lerpVectors(A.cam, B.cam, k); look.lerpVectors(A.look, B.look, k); foc.lerpVectors(A.foc, B.foc, k);
    let whip = 0;
    if (far) { // cut on motion: leave one set, arrive in the next
      const out = k < 0.5, s = out ? A : B, d = B.cam.x > A.cam.x ? 1 : -1; whip = out ? k * 2 : (1 - k) * 2; const e = whip * whip * whip;
      cam.copy(s.cam); look.copy(s.look); foc.copy(s.foc); cam.x += d * (out ? 1 : -1) * e * 13; look.x += d * (out ? 1 : -1) * e * 15;
    }
    bgU.c0.value.lerpColors(A.col[0], B.col[0], k); bgU.c1.value.lerpColors(A.col[1], B.col[1], k);
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    if (!reduced) { cam.x += mouse.x * 0.9; cam.y -= mouse.y * 0.45; }
    cam.y = Math.max(0.35, cam.y);
    camera.position.copy(cam); camera.lookAt(look); camera.updateMatrixWorld();
    dir.subVectors(look, cam).normalize(); lensU.focus.value = v.subVectors(foc, cam).dot(dir); lensU.ap.value = lerp(A.ap, B.ap, k) + whip * 1.6;
    bgU.t.value = time; bgU.s.value = p; lensU.time.value = time;

    // only the set in shot is drawn
    const setX = cam.x < 15 ? 0 : cam.x < 45 ? X.car : cam.x < 75 ? X.gym : X.kids;
    set1.visible = setX === 0; set2.visible = setX === X.car; set3.visible = setX === X.gym; set4.visible = setX === X.kids;
    rig.position.x = floor.position.x = setX;
    rimA.color.copy(bgU.c1.value).lerp(new C('#ff7a2a'), 0.35);

    if (set1.visible) {
      const ex = ease(clamp((p - T.close - 0.12) / (T.open - T.close - 0.12))), q = 1 - Math.pow(1 - ex, 2), u = hero.userData;
      const off = [0, 2.1, 4.3, 4.85]; [u.glass, u.label, u.core, u.lid].forEach((g, n) => { g.position.y = off[n] * q; g.rotation.y = q * ([0.4, 0.12, 0.2, 2.4][n] + (reduced ? 0 : Math.sin(time * 0.55 + n) * [0.2, 0.2, 0.25, 0.5][n])); });
      slide.position.y = -3.72 * q; pivot.position.set(wide ? 0 : -0.95 * q, lerp(0, wide ? 2.95 : 2.75, q), 0);
      pivot.rotation.z = lerp(0, wide ? -1.12 : -0.2, q); pivot.rotation.x = lerp(0, wide ? 0.16 : 0.5, q);
      pivot.rotation.y = lerp(Math.sin(time * 0.5) * 0.07 * (reduced ? 0 : 1) + clamp(p / T.close) * -0.3, wide ? -0.5 : -0.15, q);
      pivot.scale.setScalar(lerp(1, wide ? 0.92 : 0.86, q));
      const out = ease(clamp((p - T.close * 0.9) / 0.5)); wGO.position.x = (wide ? -0.72 - wGO.userData.w * wGO.scale.x / 2 : -0.28) - out * 9; wNUTS.position.x = (wide ? 0.78 + wNUTS.userData.w * wNUTS.scale.x / 2 : 0.02) + out * 9;
      wGO.visible = wNUTS.visible = out < 1; floor.visible = ex < 0.5;
      pose(heroShells, reduced ? 0 : time, 1); pose(heroKernels, reduced ? 0 : time, ex); heroKernels.visible = ex > 0.01;
      anchors[0].position.set(0.62, 2.4, 0.72); anchors[1].position.set(0, 1.6, 0.96); anchors[2].position.set(0, 0.62, 1.02); anchors[3].position.set(0, 0.3, 1);
      scene.updateMatrixWorld();
      const on = clamp((ex - 0.82) / 0.18) * (1 - clamp((p - T.hold - 0.12) / 0.2)), w = canvas.clientWidth, h = canvas.clientHeight;
      callouts.forEach((el, n) => { anchors[n].getWorldPosition(v).project(camera); el.style.opacity = on; el.style.transform = `translate(${((v.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * h).toFixed(1)}px)`; });
    } else { floor.visible = true; callouts.forEach(el => { el.style.opacity = 0; }); }

    if (set2.visible) {
      const s = clamp((p - T.fl) / T.step, 0, 4), b = Math.floor(s), r = b + ease(clamp((s - b - 0.18) / 0.64));
      wheel.rotation.y = -r / 5 * Math.PI * 2;
      flJars.forEach((j, n) => { const d = Math.abs(n - r); j.rotation.y = r / 5 * Math.PI * 2 + (n - r) * 1.5 + (reduced ? 0 : Math.sin(time * 0.6 + n) * 0.09); j.position.y = 0; j.visible = d < 4.6; });
      flWords.forEach((w, n) => { const z = clamp(1 - Math.abs(n - r) * 2.1), e = z * z * (3 - 2 * z); w.visible = z > 0.02; const kx = Math.min(1, (wide ? 7.6 : 3.75) / w.userData.w); w.scale.set(kx, kx * Math.max(0.02, e), kx); w.rotation.x = (1 - e) * -0.9; });
      pose(flNuts, reduced ? 0 : time, 1);
    }
    if (set3.visible) { const g = reduced ? 0 : time; bell.position.y = (wide ? 1.42 : 1.35) + Math.sin(g * 1.5) * 0.12; bell.rotation.x = 0.12 + Math.sin(g * 0.7) * 0.1; pose(gymNuts, g, 1); }
    if (set4.visible) { const g = reduced ? 0 : time; toast.rotation.z = 0.05 + Math.sin(g * 1.7) * 0.045; mascot.position.y = 1.7 + Math.abs(Math.sin(g * 2.2)) * 0.13; mascot.rotation.z = Math.sin(g * 2.2) * 0.03; }

    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    renderer.setRenderTarget(rt2); renderer.render(lensScene, lensCam);
    renderer.setRenderTarget(null); renderer.render(gradeScene, lensCam);
  }

  resize(); addEventListener('resize', resize);
  renderer.compile(scene, camera);
  onReady && onReady();
  return { render, resize, quality: v => { q = v; resize(); } };
}

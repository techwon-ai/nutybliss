// Vercel build: copy the static site to dist/, bundle the Blob upload client,
// and provide the high-quality transparent images.
// Images live in Vercel Blob under site/v1/. If any are missing (first build),
// they are generated here with tools/hq.py (Real-ESRGAN x4 upscale + BiRefNet
// background removal) from the original photos, then stored in Blob for next time.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { list, put } from '@vercel/blob';

const sh = cmd => execSync(cmd, { stdio: 'inherit', shell: '/bin/bash' });
const PREFIX = 'site/v1/';
const SRC = 'https://sscctv.net/assets';
const ORIGINALS = fs.readFileSync('tools/originals.txt', 'utf8').split('\n').map(s => s.trim()).filter(Boolean);
const outName = f => f.replace(/-\d+x\d+\.jpg$/, '.webp');
const IMAGES = [...ORIGINALS.map(outName), 'icatch-logo.webp', 'icatch-logo-white.webp'];

fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist/img', { recursive: true });
for (const f of fs.readdirSync('.')) if (f.endsWith('.html')) fs.copyFileSync(f, `dist/${f}`);
fs.cpSync('css', 'dist/css', { recursive: true });
fs.cpSync('js', 'dist/js', { recursive: true });

await build({
  stdin: { contents: "export { upload } from '@vercel/blob/client';", resolveDir: process.cwd() },
  bundle: true, format: 'esm', platform: 'browser', target: 'es2020', minify: true,
  outfile: 'dist/js/blob-client.js'
});

const have = {};
if (process.env.BLOB_READ_WRITE_TOKEN) {
  const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
  for (const b of blobs) have[b.pathname.slice(PREFIX.length)] = b.url;
} else console.warn('BLOB_READ_WRITE_TOKEN missing: images will be generated but not cached.');

const missing = IMAGES.filter(n => !have[n]);
if (missing.length) {
  console.log(`Generating ${missing.length} image(s): ${missing.join(', ')}`);
  sh('python3 -m pip install -q --target .pydeps onnxruntime==1.29.0 pillow numpy');
  fs.mkdirSync('.models', { recursive: true });
  sh('curl -fsSL -o .models/esrgan.onnx https://huggingface.co/imgdesignart/realesrgan-x4-onnx/resolve/main/onnx/model.onnx');
  sh('curl -fsSL -o .models/birefnet_lite.onnx https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/main/onnx/model.onnx');
  fs.mkdirSync('.orig', { recursive: true });
  const env = `PYTHONPATH=.pydeps MODELS=.models`;
  for (const f of ORIGINALS) {
    const n = outName(f);
    if (!missing.includes(n)) continue;
    sh(`curl -fsSL -o .orig/${f} "${SRC}/products/${f}"`);
    sh(`${env} python3 tools/hq.py product .orig/${f} dist/img/${n}`);
  }
  if (missing.some(n => n.startsWith('icatch-logo'))) {
    sh(`curl -fsSL -o .orig/brand-icatch.png "${SRC}/brands/icatch.png"`);
    sh(`${env} python3 tools/hq.py logo .orig/brand-icatch.png dist/img/icatch-logo.webp`);
  }
  for (const n of missing) {
    if (!process.env.BLOB_READ_WRITE_TOKEN) break;
    try {
      await put(PREFIX + n, fs.readFileSync(`dist/img/${n}`), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'image/webp' });
      console.log('cached', n);
    } catch (e) { console.warn('could not cache', n, e.message); }
  }
}
for (const n of IMAGES) {
  if (fs.existsSync(`dist/img/${n}`)) continue;
  const r = await fetch(have[n]);
  if (!r.ok) throw new Error(`download failed ${n}: ${r.status}`);
  fs.writeFileSync(`dist/img/${n}`, Buffer.from(await r.arrayBuffer()));
}
console.log('images ready:', fs.readdirSync('dist/img').length);

// Packages the site for Vercel (Build Output API): everything in public/ goes straight to
// the CDN, and only /api and unknown addresses reach the Node server.
// Usage: node site/tools/vercel-build.js <folder that should receive .vercel/output>
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const SITE = path.join(__dirname, '..'), OUT = path.resolve(process.argv[2] || process.cwd(), '.vercel/output'), FN = path.join(OUT, 'functions/server.func');
const copy = (a, b) => fs.cpSync(path.join(SITE, a), b, { recursive: true });

execSync('npm install --omit=dev --no-audit --no-fund', { cwd: SITE, stdio: 'inherit' });
fs.mkdirSync(FN, { recursive: true });
copy('public', path.join(OUT, 'static'));
for (const d of ['server.js', 'package.json', 'lib', 'routes', 'data', 'node_modules']) copy(d, path.join(FN, d));
copy('public/index.html', path.join(FN, 'public/index.html')); // served for unknown addresses
fs.writeFileSync(path.join(FN, '.vc-config.json'), JSON.stringify({ runtime: 'nodejs24.x', handler: 'server.js', launcherType: 'Nodejs', shouldAddHelpers: false }));
fs.writeFileSync(path.join(OUT, 'config.json'), JSON.stringify({ version: 3, routes: [
  { src: '^/(film|fonts)/.*$', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true },
  { src: '^/images/.*$', headers: { 'cache-control': 'public, max-age=86400' }, continue: true },
  { handle: 'filesystem' },
  { src: '^/.*$', dest: '/server' }
] }));
console.log('packaged', fs.readdirSync(path.join(OUT, 'static')).length, 'static entries');

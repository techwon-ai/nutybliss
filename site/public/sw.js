// Pages and code come from the network first, so a new release shows up straight away.
// The cache is only a fallback for when the visitor is offline.
const CACHE='nutybliss-v3';
const CORE=['/','/shop.html','/bundles.html','/css/style.css','/css/film.css','/js/main.js','/images/logo-small.webp','/images/mascot.webp','/manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).catch(()=>{}));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('nutybliss-v')&&k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/admin'))return;
  if(/^\/(film|fonts)\//.test(u.pathname))return; // the browser already keeps these for a year
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(k=>k.put(e.request,c)).catch(()=>{});}return r;})
    .catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('/'):Response.error()))));
});

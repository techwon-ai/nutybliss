// NUTYBLISS Admin service worker — keeps the app installable; never caches API/admin data.
const CACHE='nb-admin-v1';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;        // only same-origin GET
  if(u.pathname.startsWith('/api/'))return;                               // never cache live data
  if(e.request.mode==='navigate'){ e.respondWith(fetch(e.request).catch(()=>caches.match('/admin.html'))); return; }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{const c=resp.clone();caches.open(CACHE).then(x=>x.put(e.request,c)).catch(()=>{});return resp;}).catch(()=>r)));
});

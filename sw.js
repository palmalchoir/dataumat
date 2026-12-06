/* Service worker: aplikasi bisa dipasang di layar utama. Data umat TIDAK disimpan di cache. */
const V='umat-v5',SHELL=['./','index.html','config.js','css/app.css','js/app.js','js/riwayat.js','js/data-tools.js','js/jadwal-impor.js','js/boot.js','assets/logo.webp','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});

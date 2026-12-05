/* Dijalankan terakhir: pasang service worker (PWA) lalu pulihkan sesi login. */
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
pulihkan();

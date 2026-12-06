/* Dijalankan terakhir: pasang service worker (PWA) lalu pulihkan sesi login. */
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
if(/ISI-PROJECT-ID|ISI-ANON/.test(SUPABASE_URL+SUPABASE_ANON_KEY))$('l_err').textContent='config.js belum diisi dengan URL dan kunci Supabase Anda.';
pulihkan();

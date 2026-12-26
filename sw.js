// Chạy khi mất mạng: có mạng thì lấy bản mới, mất mạng thì dùng bản đã lưu
const V = 'lo-rubik-1', FILES = ['./', 'index.html', 'style.css', 'core.js', 'algs.js', 'lessons.js', 'sfx.js', 'coach.js', 'stage.js', 'scan.js', 'app.js', 'worker.js', 'vendor/three.min.js', 'vendor/cube.js', 'vendor/solve.js', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('lo-rubik-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(k => k.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});

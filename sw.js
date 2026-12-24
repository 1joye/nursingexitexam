const C = 'neh-v47';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'config.js', 'extras.js', 'questions.js', 'dept.js', 'manifest.webmanifest', 'icon.svg','hero-bg.jpg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  const isPdf = u.pathname.includes('/materials/');
  e.respondWith(caches.match(r).then((hit) => {
    const net = fetch(r).then((res) => {
      if (res && res.status === 200) { const copy = res.clone(); caches.open(C).then((c) => c.put(r, copy)); }
      return res;
    }).catch(() => hit || (r.mode === 'navigate' ? caches.match('index.html') : undefined));
    return hit && !isPdf ? (net.catch(() => {}), hit) : hit || net;
  }));
});

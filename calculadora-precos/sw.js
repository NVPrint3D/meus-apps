/* Service worker: abre offline e atualiza sozinho ao sair/entrar.
   Rede primeiro p/ codigo (versao nova chega na hora), cache de reserva. */
const CACHE = 'nvprint3d-calculadora-v1';
const ARQUIVOS = ['./', './index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(ARQUIVOS.map(a => c.add(a).catch(() => {}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return;
  const codigo = /\.(html|js|css|json)$/.test(url.pathname) || url.pathname.endsWith('/');
  e.respondWith(fetch(e.request, codigo ? { cache: 'no-cache' } : undefined).then(r => {
    if (r && r.ok) {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {});
    }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});

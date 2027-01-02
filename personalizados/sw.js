/* Service worker do NVPrint3d Personalizados (app separado, sem login):
   abre offline e atualiza sozinho. Cache próprio, nunca mistura com
   Gestão nem Comercial. */
const CACHE = 'nvprint3d-personalizados-v19';
const ARQUIVOS = ['./', './index.html', './styles.css', './fontes.css', './kit-escolar.js', './mockup.js', './chaveiro-nome.js', './chaveiro-imagem.js', './caneca.js', './letreiro-led.js', './placa-qr.js', './manifest.json', './icon.svg', './sobre.html', './privacidade.html', './manual.html'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE && k.indexOf('nvprint3d-personalizados-') === 0).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return;
  // rede primeiro (código novo chega na hora); cache só como reserva offline.
  const codigo = /\.(html|js|css)$/.test(url.pathname);
  e.respondWith(fetch(e.request, codigo ? { cache: 'no-cache' } : undefined).then(r => {
    if (r && r.ok && ARQUIVOS.some(a => url.pathname.endsWith(a.replace('./', '/')) || url.pathname.endsWith('/'))) {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {});
    }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});

/* App instalável: guarda os arquivos do jogo no aparelho para abrir rápido e sem internet.
   Com internet pega sempre a versão nova (e guarda); sem internet usa o que está guardado. A sala pela internet (peerjs) nunca passa por aqui. */
const CAIXA = 'wfm-v2'; // v2: 3D carregado depois do menu (js/carregador.js) e tela cheia (js/tela-cheia.js)
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAIXA).then(c => c.addAll(['./', './index.html', './manifest.webmanifest', './img/app-192.png']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CAIXA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  const guarda = res => { if (res && res.ok) { const c = res.clone(); caches.open(CAIXA).then(x => x.put(r, c)); } return res; };
  if (r.mode === 'navigate') return e.respondWith(fetch(r).then(guarda).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || caches.match('./index.html'))));
  e.respondWith(fetch(r).then(guarda).catch(() => caches.match(r)));
});

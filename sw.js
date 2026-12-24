// Service worker: l'app (una sola pagina) si apre dalla cache del telefono, anche senza rete.
// I dati (catalogo, giacenze, movimenti, gestione) non passano di qui: li gestisce la pagina con la sua coda locale.
const V = 'magazzino-v2-16';
const SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icona.svg', 'icona-180.png', 'icona-192.png', 'icona-512.png', 'lib/zxing-reader.js', 'lib/zxing_reader.wasm'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.endsWith('etichette.html')) return;
  // cache subito, aggiornamento in sottofondo (stale-while-revalidate)
  if (e.request.mode === 'navigate') {   // la pagina: prima la rete (così si vede subito la versione nuova), la cache solo senza rete
    e.respondWith(caches.open(V).then(c => fetch(e.request).then(r => { if (r.ok) c.put('./', r.clone()); return r; }).catch(() => c.match('./', {ignoreSearch: true}))));
    return;
  }
  e.respondWith(caches.open(V).then(async c => {
    const chiave = u.pathname.endsWith('/') ? './' : e.request;
    const vecchia = await c.match(chiave, {ignoreSearch: true});
    const nuova = fetch(e.request).then(r => { if (r.ok) c.put(chiave, r.clone()); return r; }).catch(() => vecchia);
    return vecchia || nuova;
  }));
});

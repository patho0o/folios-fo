// NODO · service worker: guarda la app en el teléfono para que abra al instante y sin señal.
// Al publicar una versión nueva, cambia el número de CACHE (igual que APP_VERSION en index.html).
const CACHE = 'folios-fo-v0.53.1';
const MAPAS = 'folios-fo-mapas';          // pedazos de mapa ya vistos, para verlos sin señal
const COMPARTIDO = 'nodo-compartido';     // archivo que llega desde "Compartir" (ej. un KMZ de WhatsApp)
const MARCA = 'nodo-marca';               // logotipo de la empresa que llega del servidor (Drive)
const MAX_MAPAS = 3000;                    // ~30-50 MB como máximo
const ARCHIVOS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
const COCO = [   // si falta alguna imagen de Coco la app se instala igual
  './coco/saludo.webp', './coco/tablet.webp', './coco/pulgar.webp', './coco/duda.webp', './coco/sinsenal.webp', './coco/cargando.webp', './coco/lupa.webp',
  './coco/durmiendo.webp', './coco/fibra.webp', './coco/senalando.webp', './coco/cara_feliz.webp', './coco/cara_sorprendido.webp', './coco/cara_preocupado.webp', './fondos/fondo_movil.webp', './fondos/fondo_escritorio.webp'];

// 0.53.0: primera carga más ligera: Coco y los fondos ya no se bajan al instalar; se guardan la primera vez que se ven
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== MAPAS && k !== COMPARTIDO && k !== MARCA).map(k => caches.delete(k)))));
  self.clients.claim();
});

let nuevos = 0;
async function recortarMapas(){
  if (++nuevos % 50) return;
  const c = await caches.open(MAPAS), ks = await c.keys();
  for (let i = 0; i < ks.length - MAX_MAPAS; i++) await c.delete(ks[i]);
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/compartir')) {
    e.respondWith((async () => {                            // Android "Compartir → NODO": se guarda el archivo y se abre la app
      try {
        // 0.53.0: uno o varios archivos, y el texto o enlace (folio, lista de clientes, ubicación de Maps…)
        const fd = await e.request.formData(), fs = fd.getAll('archivo').filter(x => x && x.name && x.size).slice(0, 10), c = await caches.open(COMPARTIDO);
        for (const k of await c.keys()) await c.delete(k);
        for (let i = 0; i < fs.length; i++) await c.put('./compartido/' + i, new Response(fs[i], {headers: {'x-nombre': encodeURIComponent(fs[i].name), 'content-type': fs[i].type || 'application/octet-stream'}}));
        const txt = {titulo: String(fd.get('titulo') || ''), texto: String(fd.get('texto') || ''), url: String(fd.get('url') || '')};
        if (txt.titulo || txt.texto || txt.url) await c.put('./compartido-texto', new Response(JSON.stringify(txt), {headers: {'content-type': 'application/json'}}));
      } catch (err) {}
      return Response.redirect('./#compartido', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  if (url.hostname === 'tile.openstreetmap.org' || url.hostname === 'server.arcgisonline.com') {          // mapas (calles o satélite): lo guardado primero; si no, internet
    e.respondWith(caches.open(MAPAS).then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res.ok) { c.put(e.request, res.clone()); recortarMapas(); }
      return res;
    }).catch(() => new Response('', {status: 504, statusText: 'Sin señal'})))));   // sin señal y sin copia: queda el hueco, sin error
    return;
  }
  if (url.origin !== location.origin) return;               // el servidor (Apps Script) nunca se guarda
  if (url.searchParams.has('t')) {                          // "Buscar versión nueva": va directo a internet y renueva la copia guardada
    e.respondWith(fetch(e.request, {cache: 'no-store'}).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => { c.put('./index.html', copia.clone()); c.put('./', copia); }); }
      return res;
    }));
    return;
  }
  // App: abre al instante con la copia guardada y actualiza en segundo plano para la próxima vez.
  // (Antes esperaba a internet primero: con señal débil la app tardaba en abrir.)
  e.respondWith(caches.open(CACHE).then(async c => {
    const guardada = await c.match(e.request, {ignoreSearch: true});
    const red = fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }).catch(() => null);
    if (guardada) { e.waitUntil(red); return guardada; }
    // No estaba guardada: se pide a internet; sin señal, se abre la app guardada
    return (await red) || (e.request.mode === 'navigate' && await c.match('./index.html')) || new Response('Sin conexión', {status: 503});
  }));
});

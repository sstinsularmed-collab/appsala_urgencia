const CACHE_NAME = 'insularmed-enfermeria-v2';
const CORE_ASSETS = [
  './',
  './enfermeria.html',
  './manifest.json',
  './logo_insularmed.png'
];

// Instalación segura: cachea cada archivo individualmente para que un 404 no rompa el SW
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const url of CORE_ASSETS) {
        try {
          const res = await fetch(url, { cache: 'no-cache' });
          if (res.ok) await cache.put(url, res.clone());
        } catch (err) {
          // Si un recurso (ej. logo) aún no existe, continúa sin bloquear la instalación
        }
      }
    })
  );
  self.skipWaiting();
});

// Activación: limpia cachés antiguas y toma control inmediato
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Estrategia Network-First con respaldo en caché (requerido para PWA instalable)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const reqUrl = new URL(e.request.url);
  // No interceptar llamadas a Google Apps Script u otros dominios externos
  if (reqUrl.origin !== self.location.origin) return;

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((cached) => cached || caches.match('./enfermeria.html')))
  );
});
// Guarda la app en el teléfono para que abra rápido y sin conexión.
// Los datos NO pasan por acá: se piden siempre al backend.
var VERSION = 'unitur-1.7.0';
var ARCHIVOS = ['./', 'index.html', 'app.css', 'config.js', 'core.js', 'cajas.js', 'cobranzas.js', 'gastos.js', 'carga.js', 'admin.js', 'ventas.js', 'ventas-vista.js', 'gastos-informes.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'vendor/xlsx.full.min.js', 'vendor/exceljs.min.js', 'vendor/d3.min.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var propio = url.origin === location.origin;
  var cdn = /fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(url.host);
  if (!propio && !cdn) return;
  // Primero la red (para tener siempre la última versión), si no hay conexión, lo guardado.
  e.respondWith(fetch(req).then(function (res) {
    if (res && (res.ok || res.type === 'opaque')) { var copia = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copia); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: propio }).then(function (r) { return r || (req.mode === 'navigate' ? caches.match('index.html') : undefined); });
  }));
});

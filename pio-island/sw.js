/* Pio Island — service worker (v3.2.6)
   Archivo real que debe subirse a GitHub Pages JUNTO a index.html
   (en la misma carpeta pio-island/), porque un service worker solo
   puede controlar su propia carpeta y las de debajo: si estuviera
   en assets/, no podría cubrir la página del juego.

   Al publicar hay que subir los archivos reales, con su estructura:
   index.html, sw.js, README.md y toda la carpeta assets/ (css/, js/,
   manifiesto e iconos). Nada de incrustarlos como data: dentro del
   HTML, o Chrome/Edge no ofrecerán instalar la app.

   Estrategia, pensada para no servir nunca una versión vieja:
   - La página (navegación) y el código (css/js de assets/): red
     primero; la copia guardada solo se usa si no hay conexión.
     Así las actualizaciones y la pantalla de mantenimiento se ven
     en cuanto se publican, y la app instalada sigue abriendo sin
     conexión con la última versión que cargó.
   - Manifiesto e iconos: copia guardada y refresco en segundo
     plano.
   - Todo lo demás (fuentes, MQTT, Phaser…): directo a la red. */
"use strict";

var CACHE = "pio-island-v3.2.6";
var PRECACHE = [
  "./assets/manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* De uno en uno: si un icono fallara, el resto se guarda
         igual y la instalación no se bloquea. */
      return Promise.all(PRECACHE.map(function (url) {
        return cache.add(url).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        return name === CACHE ? null : caches.delete(name);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Red primero, copia guardada si no hay conexión. La copia se
   guarda con la URL completa (incluido el ?v= de la versión), así
   una versión nueva nunca se mezcla con código de la anterior. */
function networkFirst(request, cacheKey) {
  return fetch(request).then(function (response) {
    if (response && response.ok) {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) {
        cache.put(cacheKey || request, copy);
      });
    }
    return response;
  }).catch(function () {
    return caches.match(cacheKey || request).then(function (cached) {
      return cached || (cacheKey ? caches.match(request) : undefined);
    });
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    /* Red primero: nunca una versión vieja del juego. */
    event.respondWith(networkFirst(request, "./index.html").then(
      function (response) {
        return response || caches.match("./");
      }));
    return;
  }

  if (/\/assets\/(css|js)\//.test(url.pathname)) {
    /* Código del juego: red primero, como la página. */
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.pathname.indexOf("/assets/") !== -1) {
    /* Iconos y manifiesto: guardado primero, refresco detrás. */
    event.respondWith(
      caches.match(request).then(function (cached) {
        var refresh = fetch(request).then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE).then(function (cache) {
              cache.put(request, copy);
            });
          }
          return response;
        }).catch(function () { return cached; });
        return cached || refresh;
      })
    );
  }
  /* El resto: sin tocar, directo a la red. */
});

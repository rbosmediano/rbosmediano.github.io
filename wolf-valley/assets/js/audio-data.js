/* Wolf Valley — clips de narración codificados, uno por archivo.
   Cada clip vive en assets/audio/narration-data/<id>.js como texto
   base64 y solo se descarga cuando el anfitrión lo necesita
   (precarga en el lobby o al sonar): los invitados nunca bajan el
   audio. Al cargarse se decodifica a un Blob MP3 en memoria y la
   voz lo reproduce como si fuera el archivo .mp3 de
   assets/audio/narration/, que queda como respaldo si un archivo
   de datos fallara. Así la página publicada funciona igual en
   cualquier alojamiento estático, sin servicios externos. */
(function (global) {
  "use strict";

  var BASE_PATH = "assets/audio/narration-data/";
  var LOAD_TIMEOUT_MS = 10000;

  var encoded = {};   /* id -> base64 ya descargado */
  var blobUrls = {};  /* id -> URL de Blob lista para reproducir */
  var pending = {};   /* id -> Promise en curso */

  function register(id, base64) {
    encoded[id] = base64;
  }

  function decode(id) {
    if (blobUrls[id]) return blobUrls[id];
    var base64 = encoded[id];
    if (!base64 || typeof global.atob !== "function" ||
        typeof global.Blob !== "function" ||
        !global.URL || !global.URL.createObjectURL)
      return null;
    try {
      var binary = global.atob(base64);
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++)
        bytes[i] = binary.charCodeAt(i);
      blobUrls[id] = global.URL.createObjectURL(
        new global.Blob([bytes], { type: "audio/mpeg" }));
      delete encoded[id]; /* el texto ya no hace falta en memoria */
      return blobUrls[id];
    } catch (e) {
      return null;
    }
  }

  /* URL reproducible del clip, o null si no se pudo cargar/decodificar
     (la voz cae entonces al .mp3 y, si también falla, a la voz del
     dispositivo). Nunca rechaza. */
  function urlFor(id) {
    var ready = decode(id);
    if (ready) return Promise.resolve(ready);
    if (pending[id]) return pending[id];
    if (typeof document === "undefined") return Promise.resolve(null);
    pending[id] = new Promise(function (resolve) {
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        delete pending[id];
        resolve(decode(id));
      }
      var script = document.createElement("script");
      script.src = BASE_PATH + id + ".js";
      script.async = true;
      script.onload = finish;
      script.onerror = finish;
      setTimeout(finish, LOAD_TIMEOUT_MS);
      (document.head || document.documentElement).appendChild(script);
    });
    return pending[id];
  }

  global.Lobo = global.Lobo || {};
  global.Lobo.audioData = { register: register, urlFor: urlFor };
  if (typeof module !== "undefined" && module.exports)
    module.exports = global.Lobo.audioData;
})(typeof window !== "undefined" ? window : globalThis);

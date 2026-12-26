"use strict";
/* Pio Island · ayudantes, guardado en el dispositivo y bateria/calor
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ============================================================
   Pio Island — mundo social 2D estilo Club Penguin:
   en una isla nevada: salas de frente, contornos gruesos y colores vivos.
   Multijugador por relevo MQTT público (wss) con payload
   cifrado AES-GCM. Sin conexión directa entre dispositivos.
   ============================================================ */

var $ = function (s) { return document.querySelector(s); };
/* Cada ventana se abre con su scroll arriba, como Novedades */
function resetModalScroll(sel) {
  var body = document.querySelector(sel + " .modal-body, " + sel + " #shopBody");
  if (body) body.scrollTop = 0;
}
var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
var rand = function (a, b) { return a + Math.random() * (b - a); };
var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

/* ---------- Persistencia en el dispositivo ---------- */
var store = {
  get: function (k, d) { try { var v = localStorage.getItem(PIO_STORAGE_PREFIX + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(PIO_STORAGE_PREFIX + k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- Batería y calor (v3.2.0) ----------
   Sin cambiar el aspecto: en el móvil se limitan fotogramas
   y partículas, con una ventana abierta la sala de detrás
   se actualiza despacio y sin animaciones CSS, y al ocultar
   la pestaña todo se pausa (Phaser duerme y la música no
   programa notas). Lo que se ve jugando es lo de siempre. */
var perfMobileCache = null;
function perfMobile() {
  if (perfMobileCache === null) {
    try {
      perfMobileCache =
        window.matchMedia("(pointer: coarse)").matches ||
        window.innerWidth <= 820;
    } catch (e) { perfMobileCache = window.innerWidth <= 820; }
  }
  return perfMobileCache;
}
window.addEventListener("resize", function () {
  perfMobileCache = null;
}, { passive: true });
function perfParticleScale() { return perfMobile() ? 0.55 : 1; }
var perfWindowOpen = false, perfWindowCheckAt = 0;
function perfRefreshWindowState(force) {
  var now = performance.now();
  if (!force && now - perfWindowCheckAt < 240) return perfWindowOpen;
  perfWindowCheckAt = now;
  /* El editor de escenas no cuenta: editando, la sala se ve */
  var open = !!document.querySelector(
    ".modal-wrap.show,#help.show,#shop.show,#topMenu.show," +
    "#maintenanceScreen.show");
  if (open !== perfWindowOpen) {
    perfWindowOpen = open;
    document.body.classList.toggle("perf-pause-room", open);
  }
  return open;
}


"use strict";
/* Pio Island · interruptor de mantenimiento para todos
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
  /* ✨ INTERRUPTOR DE MANTENIMIENTO PARA TODOS
     (este archivo: assets/js/core/mantenimiento.js):
     true  = al subir la página, todos ven «En mantenimiento»
             (así está ahora, hasta «fin de mantenimiento»).
     false = juego normal para todos.
     Mensaje opcional para el cartel, ej.: "Volvemos a las 18:00". */
  window.PIO_MAINTENANCE = true;
  window.PIO_MAINTENANCE_MSG = "";
  (function () {
    if (window.PIO_MAINTENANCE !== true) return;
    var el = document.getElementById("maintenanceScreen");
    if (el) { el.hidden = false; el.classList.add("show"); }
    document.body.classList.add("maintenance-on");
    var msg = document.getElementById("maintenanceMsg");
    if (msg && window.PIO_MAINTENANCE_MSG) {
      msg.textContent = window.PIO_MAINTENANCE_MSG;
      msg.hidden = false;
    }
  })();

"use strict";
/* Pio Island · instalar Pio Island como app y service worker
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
  /* Instalar como app (v3.2.2): guardamos el aviso de instalación
     de Chrome/Edge en cuanto el navegador lo ofrece, para abrirlo
     luego desde el botón «Instalar» de Ajustes.

     IMPORTANTE al publicar en GitHub Pages: hay que subir los
     archivos reales, tal cual, con su estructura (index.html,
     sw.js, README.md y toda la carpeta assets/ con css/, js/,
     el manifiesto y los iconos), SIN incrustarlos como data:
     dentro del HTML, porque Chrome/Edge no aceptan un
     manifiesto data: y la instalación no se ofrece. La lista
     completa y el orden de carga estan en README.md. */
  window.__pioInstallPrompt = null;
  window.__pioInstalled = false;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    window.__pioInstallPrompt = e;
    if (window.__pioRenderInstall) window.__pioRenderInstall();
  });
  window.addEventListener("appinstalled", function () {
    window.__pioInstalled = true;
    window.__pioInstallPrompt = null;
    if (window.__pioRenderInstall) window.__pioRenderInstall();
  });
  /* Service worker (sw.js, junto a index.html): Chrome/Edge lo
     piden para ofrecer la instalación. Solo se registra en la
     página real a pantalla completa (GitHub Pages), no dentro
     de la vista previa incrustada, donde sw.js no se sirve.
     Si falta el archivo, el juego sigue funcionando igual. */
  if ("serviceWorker" in navigator && window.top === window.self &&
      (location.protocol === "https:" ||
       location.hostname === "localhost" ||
       location.hostname === "127.0.0.1")) {
    /* Cuanto antes, sin esperar a load: Chrome/Edge comprueban
       el service worker al decidir si ofrecen instalar. */
    navigator.serviceWorker.register("sw.js", { scope: "./" })
      .catch(function () { /* sin service worker: se juega igual */ });
  }

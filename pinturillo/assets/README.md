# Pinturillo — estructura

- `index.html` — estructura de las pantallas (inicio, sala de espera, partida, ayuda).
- `assets/css/main.css` — estilos: papel cuadriculado en claro, pizarra en oscuro.
- `assets/js/network.js` — salas privadas por relevo MQTT público con mensajes
  cifrados (AES-GCM); cada invitado acuerda una clave propia con el anfitrión
  (ECDH), así la palabra solo llega a quien dibuja.
- `assets/js/words.js` — palabras en español y recetas de trazos que los bots
  saben dibujar.
- `assets/js/drawing.js` — lienzo 1000×750: pincel, relleno, goma y repetición
  de acciones para sincronizar el dibujo entre dispositivos.
- `assets/js/app.js` — motor de partida (el anfitrión manda), bots que
  adivinan, interfaz y sonidos.

Sin módulos ES: scripts clásicos cargados en orden bajo el espacio de nombres
`window.Pinturillo`, porque el alojamiento no sirve módulos locales.

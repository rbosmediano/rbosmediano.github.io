# Drawtonary! — estructura

- `index.html` — estructura de las pantallas (inicio, sala de espera, partida, ayuda).
- `assets/css/main.css` — estilos: escenario azul con garabatos, título blanco
  enorme, amarillo manuscrito y tablero blanco, al estilo de las apps de
  fiesta televisivas. El lienzo de dibujo es blanco siempre.
- `assets/js/network.js` — salas privadas por relevo MQTT público con mensajes
  cifrados (AES-GCM); cada invitado acuerda una clave propia con el anfitrión
  (ECDH), así la palabra solo llega a quien dibuja.
- `assets/js/words.js` — palabras en español con su dificultad (fácil,
  media, difícil) y recetas de trazos que los bots saben dibujar.
- `assets/js/drawing.js` — lienzo cuadrado 1000×1000: pincel, relleno, goma y repetición
  de acciones para sincronizar el dibujo entre dispositivos.
- `assets/js/app.js` — motor de partida (el anfitrión manda): se adivina
  en voz alta y solo quien dibuja marca «¡Acertó!» y elige el nombre;
  sin panel de mensajes: los bots aciertan sin mostrar intentos.
  Al acabar la partida pasan todos los dibujos con su palabra y quién
  los dibujó, antes de la clasificación. Avatar con caras locas en
  SVG. Interfaz y sonidos.

Sin módulos ES: scripts clásicos cargados en orden bajo el espacio de nombres
`window.Drawtonary`, porque el alojamiento no sirve módulos locales.

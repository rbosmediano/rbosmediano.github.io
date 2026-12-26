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
  Al acabar la partida pasan solos todos los dibujos con marco
  dorado, la palabra en azul y el nombre de quien los dibujó en
  negro, sin poder adelantarlos ni retrocederlos, antes de la
  clasificación. En el acierto se ve el desglose de puntos (palabra
  + tiempo) y arriba no se enseña la dificultad ni los puntos.
  Avatar elegible en SVG («Elige tu avatar»). Interfaz y sonidos sintetizados
  para cada acción: empezar ronda, acertar, sumar puntos, botones,
  herramientas y pase final, con confeti y números que cuentan.
  Música de fondo sintetizada que cambia según el momento (menú,
  partida, tensión en los últimos segundos, pase final y
  clasificación) y se agacha bajo las fanfarrias; el audio se
  desbloquea en cada gesto y usa sesión de reproducción para que
  suene en iPhone aunque esté el interruptor de silencio.

Sin módulos ES: scripts clásicos cargados en orden bajo el espacio de nombres
`window.Drawtonary`, porque el alojamiento no sirve módulos locales.

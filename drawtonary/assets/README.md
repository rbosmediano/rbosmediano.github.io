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
- `assets/js/drawing.js` — lienzo cuadrado 1000×1000: pincel, relleno, goma, figuras
  ya hechas y repetición de acciones para sincronizar el dibujo entre dispositivos.
  El bote cierra huecos pequeños del contorno antes de inundar y crece hasta el
  borde del trazo, sin halo claro ni escaparse por rendijas (v4.12.0, todos los modos).
- `assets/js/app.js` — motor de partida (el anfitrión manda): se adivina
  en voz alta y solo quien dibuja marca «¡Acertó!» y elige el nombre
  (v4.13.1: si dibuja un invitado, el selector de nombres se mantiene
  abierto hasta que el anfitrión confirma la pausa y se reabre solo si
  la confirmación llega con él cerrado; antes se cerraba al instante,
  el botón quedaba deshabilitado y el turno entraba en bucle);
  sin panel de mensajes: los bots muestran intentos en burbujas pequeñas y aciertan según la tinta y la edad de la palabra, no solo por reloj.
  Al acabar la partida pasan todos los dibujos con marco
  dorado, la palabra en azul y el nombre de quien los dibujó en
  negro, a ritmo según cuántos haya y con controles para
  adelantar, retroceder o saltar a la clasificación. En el acierto se ve el desglose de puntos (palabra
  + tiempo) y arriba no se enseña la dificultad ni los puntos.
  Avatar elegible en SVG («Elige tu avatar»). Interfaz y sonidos sintetizados
  para cada acción: empezar ronda, acertar, sumar puntos, botones,
  herramientas y pase final, con confeti y números que cuentan.
  Música de fondo sintetizada: un tema original de 64 compases
  en 8 secciones (tema, respuesta, estribillo, variación, puente
  tranquilo, vuelta, subida y cierre), unos 2 minutos y 12
  segundos antes de repetirse, cuyo arreglo cambia según el
  momento (menú, partida, tensión en los últimos segundos sin
  acelerar el tema, pase final y clasificación) conservando la
  posición en la melodía, y se agacha bajo las fanfarrias; el audio se
  desbloquea en cada gesto y usa sesión de reproducción para que
  suene en iPhone aunque esté el interruptor de silencio.

Sin módulos ES: scripts clásicos cargados en orden bajo el espacio de nombres
`window.Drawtonary`, porque el alojamiento no sirve módulos locales.

## Modos (v4.10.0)

- **Clásico**: el de siempre, cada uno dibuja por turnos.
- **Por equipos**: de 2 a 4 equipos (Rojo, Azul, Verde y Amarillo)
  con tanta gente como quepa en la sala (13). Uno dibuja y su equipo
  adivina en voz alta contra el reloj: «¡ACERTAMOS!» suma como en el
  clásico (10/20/30 según dificultad, el doble desde la segunda
  ronda, más bonus de 1 a 9 por lo rápido que salga esa palabra) y
  sale otra palabra al instante; «Pasar palabra» sin penalización
  tras darle unos segundos, para que pescar fáciles no compense.
  Al acabarse el tiempo se ven los puntos y las palabras del turno
  y pasa el siguiente equipo; al final, resultados por equipo.
- **60 segundos** (oculto desde v4.10.2, a petición de Robert: no
  sale en el selector ni en la ayuda y no se puede entrar desde la
  interfaz, pero el modo sigue entero en el código; para
  reactivarlo basta quitar el `hidden` de su botón en el selector
  y de su bloque de ayuda en `index.html`): parejas (hasta 6, con
  Morado y Naranja) que
  avanzan tirando un dado por un tablero 3D en serpiente, más
  largo cuantas más parejas jueguen: 6 columnas y una fila más
  por pareja, 29 casillas hasta la meta con 2 parejas y 6 más
  por pareja extra, hasta 53 con 6 (`boardLength()` en app.js).
  La mesa se inclina en perspectiva con cantos con grosor, cada
  casilla está levantada con su cara frontal y el color e inicial
  de su categoría, y el peón de cada pareja —de pie, con sombra y
  anillo sobre su casilla— salta casilla a casilla (fase
  «moving», con sonido por casilla) antes de presentar la prueba.
  Las categorías son las cinco de las tarjetas del juego:
  Imitación (morada), Dibujo (roja), Mímica (amarilla con
  estrella), Modulación (azul) y Sonido/Rima (verde), cada una
  con su lista de palabras en words.js. La prueba dura 60
  segundos fijos, sin ajuste de tiempo posible en este modo; si
  aciertan siguen tirando y si no, pasa la siguiente pareja.
  Gana quien llega a la meta y acierta su prueba final. Si una
  pareja va muy por detrás (9+ casillas), suma +1 de remontada
  al dado. Modulación se marca «Mo» para no confundirla con la
  Mímica («M» con estrella).
- **Teléfono roto** (v4.9.0, acercado al modo normal de
  referencia en v4.11.0): todos a la vez. Cada persona escribe
  una frase inicial (o le toca una del banco), el siguiente la
  dibuja, el siguiente escribe qué cree que es el dibujo,
  alternando escribir y dibujar en cadenas de tantos pasos
  como gente, con tope de 9 por álbum (v4.11.1) para que no
  se alargue aunque la sala sea grande. Cada quien solo recibe su paso, cifrado a
  su dispositivo; el dibujo no sale de su pantalla hasta que
  lo entrega con «¡Listo!». Tiempo generoso por paso (de
  salida 100 s para dibujar y 60 para escribir; el ajuste de
  la sala manda en el dibujo) y el paso avanza en cuanto todo
  el mundo ha entregado; quien no llega entrega lo que tenga
  entre manos o deja un paso automático gracioso. Los bots
  escriben frases del banco, dibujan lo que saben trazar de la
  frase que les toca y describen los dibujos deformándolos.
  Sin reacciones en este modo, ni en los pasos ni en la
  presentación (v4.13.0): el lienzo ocupa casi toda la
  pantalla, la frase va en una línea compacta, la barra y el
  botón de listo son pequeños y durante los pasos no se ven
  los nombres, solo cuántos van listos. Al final el anfitrión
  presenta cada álbum paso a paso —frase, dibujo, frase,
  dibujo— sin reloj, a su ritmo y con quién hizo cada paso;
  puede volver atrás, saltar un álbum o ir al
  final. Un álbum presentado entero se puede guardar como
  imagen PNG en el propio dispositivo (compartir o descargar,
  sin cuentas ni nube); saltarlo o ir al final no lo destripa.
  Sin puntos ni ganador. Al dibujar hay figuras ya hechas
  (v4.12.0, solo en este modo): círculo, cuadrado, triángulo,
  línea, flecha, estrella, corazón y rombo, arrastrando para darles
  tamaño o con un toque a tamaño medio, en contorno o rellenas
  con el color y grosor elegidos; viajan como una acción más
  del dibujo y se deshacen como cualquier trazo.
- Sin scroll en ninguna parte: cada pantalla cabe entera en el
  alto del dispositivo y el contenido se aprieta según el alto.
  Solo desplazan por dentro las zonas que lo necesitan: la
  tarjeta de la sala con sus opciones y la ayuda.
- El anfitrión elige modo y número de equipos en la sala, mueve a
  cada persona de equipo tocando los colores junto a su nombre (o
  equilibra de golpe) y puede poner el tiempo a su gusto (15–300 s)
  además de las opciones de 45/70/100, menos en 60 segundos, donde
  el ajuste ni se muestra y cada prueba dura 60 s fijos
  (`effectiveDuration()` en app.js; el tiempo elegido se conserva
  para los otros modos).
- `assets/js/voice.js` + `assets/audio/presenter/` — presentador
  grabado como en Wolf Valley, pero de fiesta: 51 clips MP3 con
  la voz que Robert eligió escuchando muestras («la 10»):
  masculina de España, tono medio-alto y cercano, grabada a
  velocidad 110 con frases de anunciador de juego de fiesta
  (turnos de los 6
  equipos, dado, categorías, fin de tiempo, aciertos, meta y
  ganador), sin nombres ni puntos, que se leen en pantalla. Las
  categorías se anuncian solo con su nombre («¡Mímica!»), sin
  explicar lo que toca hacer. Nada de voz del dispositivo: si un
  clip fallara, ese anuncio se salta en silencio. Solo habla el
  dispositivo del anfitrión, que precarga solo los clips del modo
  elegido; la música se agacha durante todo el anuncio. Los
  invitados no bajan audio. Tiene su propio botón «Voz», que al
  activarla reproduce una muestra grabada.

## Robustez y ritmo (v4.10.0)

- Nadie bloquea la partida por no pulsar: elegir quién acertó
  tiene 15 s, empezar un turno por equipos o una prueba 25 s y
  tirar el dado 20 s; después el juego sigue solo. Si un bot
  acierta y nadie lo marca en 10 s, el acierto vale igual.
- Salir pide confirmación; si sale el anfitrión, avisa de que se
  cierra la sala para todos.
- La reconexión automática dentro de la misma pestaña conserva
  el sitio con su token secreto. Nombre y avatar son públicos y
  nunca se usan como autenticación para reclamar un sitio.
- Los bots dibujan 133 palabras con receta y adivinan mirando la
  tinta del lienzo y la edad de cada palabra.

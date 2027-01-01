/* Drawtonary — partida para hasta 13 personas, como el Pictionary de
   toda la vida: no hay chat, entre personas se adivina en voz
   alta y los que adivinan no tienen botón. Cuando alguien
   acierta, quien dibuja
   pulsa «¡Acertó!» y elige su nombre; quien acierta gana los
   puntos de la palabra según su dificultad (fácil 10, media 20,
   difícil 30; el doble desde la segunda ronda) más un bonus de
   tiempo de 1 a 9 según lo que quedaba, y quien dibuja gana solo
   los puntos de la palabra. Así quien adivina siempre suma más
   que quien dibuja en ese turno y el empate es casi imposible;
   si aun así igualan, desempata quien más palabras haya
   adivinado y más rápido. El turno termina al acertar. El
   anfitrión manda y reparte los puntos; los invitados se conectan
   con un código por el relevo cifrado de network.js y la palabra
   solo viaja al dispositivo de quien dibuja. No hay panel de
   mensajes: los bots dibujan trazos preparados y, en el clásico,
   se les ve intentar adivinar con burbujas pequeñas por el borde
   (su nombre y la palabra que han dicho), a un ritmo seguible;
   si un bot acierta cuando dibuja una persona, quien dibuja
   recibe un aviso para marcarlo, y si dibuja un bot, las
   personas que adivinan tienen el botón «¡Lo he adivinado!» y
   compiten en la misma carrera que los bots, con la misma
   puntuación: así en solitario también se juegan los turnos que
   dibujan los bots. Entre personas nada de esto aparece. Al
   acabar la partida pasan todos los dibujos con marco dorado,
   la palabra en azul y el nombre de quien los dibujó en negro,
   con controles para adelantar o saltar a la clasificación. Cada
   acción suena: empezar la ronda, acertar, sumar puntos, botones,
   herramientas y el pase final, con sonidos sintetizados, y hay
   música de fondo: un tema original de 64 compases (unos dos
   minutos antes de repetirse) cuyo arreglo cambia según el
   momento: menú, partida, tensión en los últimos segundos,
   pase final y clasificación.
   Arriba no se enseña la dificultad ni los puntos de la palabra,
   ni hay pistas de letras: quien adivina solo ve el dibujo y
   quién está dibujando.
   Además del clásico hay dos modos más. Por equipos (Rojo, Azul,
   Verde y Amarillo, de 2 a 4 equipos con tanta gente como quepa):
   uno dibuja, su equipo adivina en voz alta y al tocar
   «¡ACERTAMOS!» sale otra palabra al instante, con la misma
   puntuación y bonus por lo rápido que salga cada palabra; quien
   dibuja también puede tocar «Pasar palabra» tras darle unos
   segundos, cuantas veces quiera y sin penalización, y entonces
   se ven los puntos del turno antes de pasar al siguiente
   equipo. Y «60 segundos»: parejas que avanzan por un tablero
   tirando un dado; la casilla manda la prueba (imitación,
   dibujo, mímica, modulación o sonido/rima, las categorías de
   las tarjetas) y si aciertan siguen tirando, hasta llegar
   a la meta y acertar la prueba final; el tablero es una mesa 3D
   en serpiente, más larga cuantas más parejas jueguen (29
   casillas con 2 parejas, hasta 53 con 6), y el peón de cada
   casilla tras tirar el dado. Y «Teléfono roto»: todos a la
   vez, cada uno escribe una frase, el siguiente la dibuja, el
   siguiente escribe qué cree que es, alternando hasta completar
   la cadena; cada quien solo ve el paso que le toca (viaja
   cifrado a su dispositivo, como la palabra) y al final se
   revela cada álbum paso a paso, con quién hizo cada paso, sin
   puntos ni ganador. Quien no entrega a tiempo deja un paso
   automático gracioso y la cadena sigue; los bots escriben y
   dibujan a su manera. Nada tiene
   scroll salvo la tarjeta de la sala con sus opciones y la
   ayuda. El anfitrión reparte a la gente
   entre equipos desde la sala y puede poner el tiempo a su
   gusto además de las tres opciones, menos en 60 segundos,
   donde cada prueba dura 60 segundos fijos, ni uno más ni uno
   menos. Un presentador grabado anuncia los turnos, el fin del
   tiempo, el dado y el ganador, solo desde el dispositivo del
   anfitrión como en Wolf Valley, pero con voz masculina,
   realista y muy animada, de presentador de juego de fiesta
   (voice.js y assets/audio/presenter/). */
(function () {
  "use strict";

  var net = window.Drawtonary.net;
  var words = window.Drawtonary.words;
  var voice = window.Drawtonary.voice;
  var MAX_PLAYERS = 13;
  var CHOOSE_SECONDS = 15;
  var REVEAL_SECONDS = 5;
  var READY_SECONDS = 25;   /* nadie bloquea el arranque del turno */
  var ROLL_SECONDS = 20;    /* ni la tirada del dado */
  var PENDING_SECONDS = 15; /* ni la elección de quién acertó */
  var BOT_SHOUT_GRACE_MS = 10000;
  var TEAM_PASS_LOCK_MS = 2500;
  var GALLERY_SECONDS = 3.5; /* cada dibujo del pase final */

  /* Avatares: se elige avatar, no color. Cada una lleva
     su fondo y se dibuja en SVG, igual en todos los dispositivos. */
  var FACES = [
    { bg: "#ff5a5f", skin: "#ffdf6b", eyes: "wink", mouth: "tongue", extra: "blush" },
    { bg: "#3fa9f5", skin: "#c7e8ff", eyes: "spiral", mouth: "zigzag", extra: "sweat" },
    { bg: "#a55eea", skin: "#ffdf6b", eyes: "star", mouth: "grin", extra: "hat" },
    { bg: "#fd79a8", skin: "#fff0f3", eyes: "heart", mouth: "smile", extra: "blush" },
    { bg: "#00b8b8", skin: "#b8f1cc", eyes: "x", mouth: "wavy" },
    { bg: "#ffa502", skin: "#ffe3b3", eyes: "bigsmall", mouth: "o" },
    { bg: "#2ed573", skin: "#ffdf6b", eyes: "side", mouth: "smirk" },
    { bg: "#ff7f50", skin: "#fff3b0", eyes: "happy", mouth: "teeth" },
    { bg: "#70a1ff", skin: "#ffdf6b", eyes: "cross", mouth: "tongueSide" },
    { bg: "#8854d0", skin: "#dcd6ff", eyes: "sleepy", mouth: "yawn" },
    { bg: "#e77f67", skin: "#ffc7b3", eyes: "angry", mouth: "gritted" },
    { bg: "#20bf6b", skin: "#ffffff", eyes: "clown", mouth: "bigSmile", extra: "nose" },
    { bg: "#6366f1", skin: "#ffe3b3", eyes: "monocle", mouth: "mustache" }
  ];
  function validFace(i) {
    return typeof i === "number" && Math.floor(i) === i &&
      i >= 0 && i < FACES.length;
  }
  function starPoints(cx, cy, r) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 ? r * 0.45 : r;
      var a = -Math.PI / 2 + i * Math.PI / 5;
      pts.push((cx + rad * Math.cos(a)).toFixed(1) + "," +
               (cy + rad * Math.sin(a)).toFixed(1));
    }
    return pts.join(" ");
  }
  function faceSvg(index) {
    var f = FACES[validFace(index) ? index : 0];
    var ink = "#22223a";
    var line = ' fill="none" stroke="' + ink +
      '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
    var dot = function (x, y, r) {
      return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 2.4) +
        '" fill="' + ink + '"/>';
    };
    var whiteEye = function (x, px) {
      return '<circle cx="' + x + '" cy="21" r="4.2" fill="#fff" stroke="' +
        ink + '" stroke-width="1.7"/>' + dot(px, 21.6, 2);
    };
    var eyes = "";
    if (f.eyes === "wink")
      eyes = '<path d="M12.5 21 q4.5-4 9 0"' + line + '/>' + dot(31, 21);
    else if (f.eyes === "spiral")
      eyes = [17, 31].map(function (x) {
        return '<path d="M' + x + ' 21 m-3.4 0 a3.4 3.4 0 1 1 6.8 0 ' +
          'a2.1 2.1 0 1 1 -4.2 0 a1 1 0 1 1 2 0"' + line + '/>';
      }).join("");
    else if (f.eyes === "star")
      eyes = [17, 31].map(function (x) {
        return '<polygon points="' + starPoints(x, 21, 5) +
          '" fill="#f7b731"/>';
      }).join("");
    else if (f.eyes === "heart")
      eyes = [17, 31].map(function (x) {
        return '<path transform="translate(' + x + ' 22) scale(0.9)" ' +
          'd="M0 3.4 C-4.4 0 -7-2.8 -4.8-5.6 C-3-7.8 0-6.6 0-4.4 ' +
          'C0-6.6 3-7.8 4.8-5.6 C7-2.8 4.4 0 0 3.4Z" fill="#ff4757"/>';
      }).join("");
    else if (f.eyes === "x")
      eyes = '<path d="M13.5 17.5 l7 7 M20.5 17.5 l-7 7 ' +
        'M27.5 17.5 l7 7 M34.5 17.5 l-7 7"' + line + '/>';
    else if (f.eyes === "bigsmall")
      eyes = '<circle cx="16" cy="21" r="5.6" fill="#fff" stroke="' + ink +
        '" stroke-width="1.8"/>' + dot(17.6, 22.2, 2.3) + dot(31.5, 21, 2.2);
    else if (f.eyes === "side")
      eyes = whiteEye(17, 18.9) + whiteEye(31, 32.9);
    else if (f.eyes === "happy")
      eyes = '<path d="M12.5 22 q4.5-5 9 0 M26.5 22 q4.5-5 9 0"' + line + '/>';
    else if (f.eyes === "cross")
      eyes = whiteEye(17, 19.1) + whiteEye(31, 28.9);
    else if (f.eyes === "sleepy")
      eyes = '<path d="M12.5 20 q4.5 4 9 0 M26.5 20 q4.5 4 9 0 ' +
        'M14 23.5 l-1.6 2 M34 23.5 l1.6 2"' + line + '/>';
    else if (f.eyes === "angry")
      eyes = '<path d="M12 15.5 l9 3.6 M36 15.5 l-9 3.6"' + line + '/>' +
        dot(17, 22.4) + dot(31, 22.4);
    else if (f.eyes === "clown")
      eyes = '<path d="M12.5 15 q4.5-3.6 9 0 M26.5 15 q4.5-3.6 9 0"' +
        line + '/>' + dot(17, 20.5) + dot(31, 20.5);
    else if (f.eyes === "monocle")
      eyes = dot(17, 21) +
        '<circle cx="31" cy="21" r="6.2" fill="rgba(255,255,255,0.3)" ' +
        'stroke="#f7b731" stroke-width="2.2"/>' + dot(31, 21.4, 2) +
        '<path d="M35.5 26 q3.2 6 1.2 12.5" fill="none" stroke="#f7b731" ' +
        'stroke-width="1.8" stroke-dasharray="2.4 2.2" stroke-linecap="round"/>';

    var mouth = "";
    if (f.mouth === "tongue")
      mouth = '<path d="M15 29 q9 8 18 0"' + line + '/>' +
        '<path d="M20.5 33.2 h7 v4.2 a3.5 3.5 0 0 1 -7 0Z" fill="#ff7b9c" ' +
        'stroke="' + ink + '" stroke-width="1.4"/>' +
        '<path d="M24 34.2 v4" stroke="' + ink +
        '" stroke-width="1.3" stroke-linecap="round"/>';
    else if (f.mouth === "zigzag")
      mouth = '<polyline points="15,33 18,29.5 21,33 24,29.5 27,33 ' +
        '30,29.5 33,33"' + line + '/>';
    else if (f.mouth === "grin")
      mouth = '<path d="M14.5 28.5 a9.5 8 0 0 0 19 0Z" fill="' + ink + '"/>' +
        '<rect x="20.5" y="28.5" width="7" height="4.4" fill="#fff"/>' +
        '<ellipse cx="24" cy="34" rx="5" ry="2.2" fill="#ff7b9c"/>';
    else if (f.mouth === "smile")
      mouth = '<path d="M16 29.5 q8 7 16 0"' + line + '/>';
    else if (f.mouth === "wavy")
      mouth = '<path d="M14.5 32 q3.2-3.4 6.4 0 t6.4 0 t6.4 0"' + line + '/>';
    else if (f.mouth === "o")
      mouth = '<ellipse cx="24" cy="32.5" rx="4.2" ry="5.2" fill="' + ink +
        '"/><ellipse cx="24" cy="35.6" rx="2.6" ry="1.8" fill="#ff7b9c"/>';
    else if (f.mouth === "smirk")
      mouth = '<path d="M16.5 32.5 q9 2.5 14.5-3"' + line + '/>';
    else if (f.mouth === "teeth" || f.mouth === "gritted")
      mouth = '<rect x="14.5" y="28" width="19" height="8.5" rx="3.5" ' +
        'fill="#fff" stroke="' + ink + '" stroke-width="1.8"/>' +
        '<path d="M19.3 28.4 v7.7 M24 28.4 v7.7 M28.7 28.4 v7.7' +
        (f.mouth === "gritted" ? ' M15 32.3 h18' : '') +
        '" stroke="' + ink + '" stroke-width="1.2"/>';
    else if (f.mouth === "tongueSide")
      mouth = '<path d="M15 29 q9 8 18 0"' + line + '/>' +
        '<path transform="rotate(18 32 34)" d="M28.8 32.4 h6.6 v3.8 ' +
        'a3.3 3.3 0 0 1 -6.6 0Z" fill="#ff7b9c" stroke="' + ink +
        '" stroke-width="1.4"/>';
    else if (f.mouth === "yawn")
      mouth = '<ellipse cx="24" cy="32.2" rx="5.6" ry="6.6" fill="' + ink +
        '"/><ellipse cx="24" cy="35.4" rx="3.4" ry="2.4" fill="#ff7b9c"/>';
    else if (f.mouth === "bigSmile")
      mouth = '<path d="M13.5 28 q10.5 10.5 21 0"' + line + '/>';
    else if (f.mouth === "mustache")
      mouth = '<path d="M24 30.6 c-3-3.2-9.4-3.2-10.6 1 c3.4 2.2 7.6 1.2 ' +
        '10.6-1 c3 2.2 7.2 3.2 10.6 1 c-1.2-4.2-7.6-4.2-10.6-1Z" fill="' +
        ink + '"/><path d="M19.5 35.8 q4.5 3.2 9 0"' + line + '/>';

    var extra = "";
    if (f.extra === "blush")
      extra = '<circle cx="12.5" cy="28" r="2.8" fill="#ff8fa3" opacity="0.65"/>' +
        '<circle cx="35.5" cy="28" r="2.8" fill="#ff8fa3" opacity="0.65"/>';
    else if (f.extra === "sweat")
      extra = '<path d="M8.5 10 c2.6 3.4 3.8 5.4 3.8 7.2 a3.8 3.8 0 1 1 ' +
        '-7.6 0 c0-1.8 1.2-3.8 3.8-7.2Z" fill="#54c8ff"/>';
    else if (f.extra === "hat")
      extra = '<polygon points="24,1.5 16.5,13.5 31.5,13.5" fill="#ff4757"/>' +
        '<circle cx="21.5" cy="9.5" r="1.7" fill="#ffd23f"/>' +
        '<circle cx="26.5" cy="11" r="1.4" fill="#fff"/>' +
        '<circle cx="24" cy="2.8" r="2.7" fill="#ffd23f"/>' +
        '<rect x="15.5" y="12.4" width="17" height="3.2" rx="1.6" fill="#ffd23f"/>';
    else if (f.extra === "nose")
      extra = '<circle cx="24" cy="26.5" r="3.6" fill="#ff4757"/>' +
        '<circle cx="22.8" cy="25.3" r="1.1" fill="#fff" opacity="0.85"/>';

    return '<svg viewBox="0 0 48 48" aria-hidden="true">' +
      '<circle cx="24" cy="25" r="18.5" fill="' + f.skin + '"/>' +
      extra + eyes + mouth + "</svg>";
  }
  var PALETTE = ["#22223a", "#ffffff", "#9aa3b2", "#d63a4e", "#f97316",
    "#f4a259", "#f7d154", "#84cc16", "#2e8b57", "#17a2a2", "#3a86c8",
    "#6366f1", "#8e7cc3", "#e56b9f", "#8a5a33", "#f2c9a0"];
  var BOT_NAMES = ["Garabato", "Pincelín", "Trazas", "Mancha", "Boceto",
    "Rotu", "Lápiz", "Acuarela", "Tinta", "Grafito", "Carboncillo",
    "Paleta", "Borrón"];
  /* Al elegir palabra: una fácil, una media y una difícil, de menos a
     más puntos: 10, 20 y 30. Desde la segunda ronda valen el doble
     (20, 40 y 60) y ahí se quedan. Quien acierta suma además un
     bonus de tiempo de 1 a 9 según lo que quedaba, y quien dibuja
     gana solo los puntos de la palabra: con dos personas ya no
     suman lo mismo en cada turno, que era lo que empataba siempre.
     La rapidez exacta se guarda aparte para desempatar. */
  var DIFFICULTIES = [
    { label: "Fácil", points: 10 },
    { label: "Media", points: 20 },
    { label: "Difícil", points: 30 }
  ];
  var TIME_BONUS_MAX = 9;
  function timeBonusForFrac(frac) {
    var f = Math.max(0, Math.min(1, frac || 0));
    return 1 + Math.round((TIME_BONUS_MAX - 1) * f);
  }
  function roundMultiplier(round) {
    return Math.min(Math.max(round || 1, 1), 2);
  }

  /* ---------- Modos, equipos y categorías ----------
     «60 segundos» está oculto desde v4.10.2 (su botón y su ayuda
     llevan hidden en index.html), pero su código se queda entero
     por si Robert lo pide de vuelta. */
  var MODES = {
    classic: { label: "Clásico", duration: 70 },
    teams: { label: "Por equipos", duration: 60 },
    sixty: { label: "60 segundos", duration: 60 },
    telefono: { label: "Teléfono roto", duration: 100 }
  };
  /* Rojo, Azul, Verde y Amarillo son los cuatro equipos; Morado y
     Naranja solo entran en «60 segundos», donde las parejas pueden
     ser hasta seis. */
  var TEAMS = [
    { name: "Rojo", color: "#e63946", dark: "#8f1d2c", soft: "#ffe3e6" },
    { name: "Azul", color: "#2470d8", dark: "#123f7d", soft: "#dbeafe" },
    { name: "Verde", color: "#1fa855", dark: "#0d5c2e", soft: "#d8f7e3" },
    { name: "Amarillo", color: "#f2b705", dark: "#7a5b00", soft: "#fff3c4" },
    { name: "Morado", color: "#8b5cf6", dark: "#4c2a8f", soft: "#ece4ff" },
    { name: "Naranja", color: "#f97316", dark: "#8a3d05", soft: "#ffe8d6" }
  ];
  /* Tablero de 60 segundos: más largo que antes y según cuántas
     parejas jueguen. Seis columnas en serpiente y una fila más
     por pareja: 29 casillas hasta la meta con 2 parejas, 35 con
     3, 41 con 4, 47 con 5 y 53 con 6. La última es la meta. */
  var BOARD_COLS = 6;
  function boardRows() {
    var teams = (state && state.teamCount) ||
      (host && host.settings && host.settings.teamCount) || 4;
    return Math.max(2, Math.min(6, teams)) + 3;
  }
  function boardLength() { return BOARD_COLS * boardRows() - 1; }
  /* Las cinco categorías de las tarjetas del juego, con su color
     y su inicial en círculo como en la foto: Imitación morada,
     Dibujo rojo/naranja, Mímica amarilla con estrella, Modulación
     azul y Sonido/Rima verde. */
  function catIcon(letter, color, star) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      (star
        ? '<path d="M12 1.8 L14.6 8.6 L21.8 9.1 L16.2 13.6 L18 20.6 ' +
          'L12 16.7 L6 20.6 L7.8 13.6 L2.2 9.1 L9.4 8.6 Z" fill="' +
          color + '" stroke="rgba(255,255,255,0.95)" stroke-width="1.4" ' +
          'stroke-linejoin="round"/>'
        : '<circle cx="12" cy="12" r="10" fill="' + color + '"' +
          ' stroke="rgba(255,255,255,0.95)" stroke-width="1.6"/>') +
      '<text x="12" y="' + (star ? "15.6" : "16.2") +
      '" text-anchor="middle" fill="#ffffff" ' +
      'font-family="\'Baloo 2\',sans-serif" font-weight="800" ' +
      'font-size="' + (letter.length > 1 ? "7.6" : "11.5") + '">' +
      letter + "</text></svg>";
  }
  var CATEGORIES = {
    imitacion: { label: "Imitación", color: "#9333ea",
      text: "Imita a la persona, personaje o animal: voz, gestos y muletillas. Sin decir su nombre.",
      voice: "categoria-imitacion", icon: catIcon("I", "#9333ea") },
    dibujo: { label: "Dibujo", color: "#e83e1f",
      text: "A dibujar en el lienzo, sin letras ni números.",
      voice: "categoria-dibujo", icon: catIcon("D", "#e83e1f") },
    mimica: { label: "Mímica", color: "#f2b705",
      text: "Actúa sin hablar ni hacer sonidos. Solo gestos.",
      voice: "categoria-mimica", icon: catIcon("M", "#f2b705", true) },
    modulacion: { label: "Modulación", color: "#2470d8",
      text: "Pronuncia la palabra modulando la voz: grave, aguda, cantando, como un robot o susurrando. Tu pareja tiene que reconocerla.",
      voice: "categoria-modulacion", icon: catIcon("Mo", "#2470d8") },
    "sonido-rima": { label: "Sonido/Rima", color: "#1fa855",
      text: "Haz el sonido de la palabra con la boca o di una palabra que rima con ella. Sin decir la palabra.",
      voice: "categoria-sonido-rima", icon: catIcon("S/R", "#1fa855") }
  };
  var CATEGORY_ORDER = ["imitacion", "dibujo", "mimica",
                        "modulacion", "sonido-rima"];
  /* Reacciones de quien espera su turno: iconos dibujados en SVG,
     pequeños, sin chat. Se ven un momento y se van. */
  var REACTIONS = [
    { kind: "aplauso", label: "Aplaudir", svg:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M7.5 11.5c-1.8-2.6-2-5.6-.6-7.2 1.2-1.4 3.4-.4 4.2 1.6l.7 1.8c.5-1.3 1.9-1.7 2.8-.8.8.8.6 2.2-.3 3.4l-3.2 4.4c-1.2 1.6-3.4 1.2-4.4-.4-.7-1.1-.5-2 .8-2.8Z" fill="#f2c9a0" stroke="#8a5a33" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M16.8 20.6c2-1 3.4-3 3.7-5.4.2-1.6-1.5-2.6-2.9-1.7l-1.2.8c.3-1.3-.5-2.4-1.7-2.3-1 .1-1.7 1.3-1.6 2.7l.5 4.9c.2 1.8 2 2.7 3.2 1Z" fill="#f7d7b5" stroke="#8a5a33" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M4.5 4.5 3 3M20 6.5l1.8-1M12 2.8V1" stroke="#e8a812" stroke-width="1.7" stroke-linecap="round"/></svg>' },
    { kind: "risa", label: "Reír", svg:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9.5" fill="#ffd23f" stroke="#c98f04" stroke-width="1.4"/>' +
      '<path d="M6.2 10.2q1.9-2.1 3.8 0M14 10.2q1.9-2.1 3.8 0" fill="none" stroke="#22223a" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M6.8 13.6a5.6 4.6 0 0 0 10.4 0Z" fill="#22223a"/>' +
      '<path d="M9.4 17.3a3.4 2 0 0 0 5.2 0Z" fill="#ff7b9c"/></svg>' },
    { kind: "sorpresa", label: "Sorpresa", svg:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9.5" fill="#ffe58a" stroke="#c98f04" stroke-width="1.4"/>' +
      '<path d="M5.8 7.2q2-1.3 4-.3M14.2 6.9q2-1 4 .3" fill="none" stroke="#22223a" stroke-width="1.5" stroke-linecap="round"/>' +
      '<circle cx="8.2" cy="10.4" r="1.35" fill="#22223a"/><circle cx="15.8" cy="10.4" r="1.35" fill="#22223a"/>' +
      '<ellipse cx="12" cy="16" rx="2.3" ry="2.9" fill="#22223a"/>' +
      '<ellipse cx="12" cy="17.6" rx="1.3" ry="1" fill="#ff7b9c"/></svg>' },
    { kind: "corazon", label: "Me encanta", svg:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M12 20.4C5.8 15.8 3 12.4 3 8.9 3 5.9 5.3 3.8 8 3.8c1.7 0 3.2.9 4 2.3.8-1.4 2.3-2.3 4-2.3 2.7 0 5 2.1 5 5.1 0 3.5-2.8 6.9-9 11.5Z" fill="#ff4757" stroke="#b81f33" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<ellipse cx="8" cy="8" rx="1.7" ry="1.1" fill="#fff" opacity="0.75" transform="rotate(-24 8 8)"/></svg>' },
    { kind: "bien", label: "¡Bien!", svg:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M7 21v-9.5H4.2A1.2 1.2 0 0 1 3 10.3V10c0-.7.5-1.2 1.2-1.2h2.3c.6 0 1.1.3 1.4.8L9.4 12V6.6c0-2 1.2-3.9 3-4.8.9-.5 2 .1 2.2 1.1.2 1.2-.2 2.7-.9 4h5.1c1.2 0 2 1.1 1.7 2.3l-1.4 6.4A3 3 0 0 1 16.2 18H9.8c-1 0-1.8.8-1.8 1.8V21Z" fill="#f2c9a0" stroke="#8a5a33" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<rect x="2.6" y="10.6" width="4.4" height="10" rx="1.2" fill="#2470d8" stroke="#123f7d" stroke-width="1.2"/></svg>' },
    { kind: "genial", label: "¡Genial!", svg:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M12 2.4l2.7 5.8 6.3.8-4.6 4.4 1.2 6.2-5.6-3-5.6 3 1.2-6.2L3 9l6.3-.8Z" fill="#f7b731" stroke="#b97e06" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<circle cx="9.6" cy="11.4" r="1.1" fill="#22223a"/><circle cx="14.4" cy="11.4" r="1.1" fill="#22223a"/>' +
      '<path d="M9.4 14.2q2.6 2.2 5.2 0" fill="none" stroke="#22223a" stroke-width="1.5" stroke-linecap="round"/></svg>' }
  ];
  function reactionByKind(kind) {
    return REACTIONS.filter(function (r) { return r.kind === kind; })[0] || null;
  }
  function categoryForSquare(pos) {
    if (pos >= boardLength()) return "dibujo"; /* la meta se dibuja */
    return CATEGORY_ORDER[(pos - 1) % CATEGORY_ORDER.length];
  }
  function teamInfo(i) { return TEAMS[Math.max(0, Math.min(TEAMS.length - 1, i || 0))]; }
  function teamSlug(i) { return teamInfo(i).name.toLowerCase(); }
  /* En 60 segundos el tiempo no se toca: 60 segundos por prueba,
     por algo se llama así. El tiempo a tu gusto solo vale en el
     clásico y por equipos. */
  function effectiveDuration() {
    return host.settings.mode === "sixty" ? 60 : host.settings.duration;
  }
  function freshTeams(count) {
    var out = [];
    for (var i = 0; i < count; i++)
      out.push({ id: i, score: 0, hits: 0, passed: 0, position: 0,
                 turnPoints: 0, turnHits: 0, turnPassed: 0,
                 drawerIdx: 0, speed: 0 });
    return out;
  }
  function isTeamMode() {
    return state && (state.mode === "teams" || state.mode === "sixty");
  }

  function $(id) { return document.getElementById(id); }
  function rand(min, max) { return min + Math.random() * (max - min); }
  function shuffle(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* Puntos con punto de miles: 4.837. */
  function fmtPoints(n) {
    return String(Math.round(n || 0))
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  /* Clasificación: puntos, y si igualan, quien más palabras haya
     adivinado y más rápido lo haya hecho (más bonus acumulado). */
  function comparePlayers(a, b) {
    return b.score - a.score ||
      (b.hits || 0) - (a.hits || 0) ||
      (b.speed || 0) - (a.speed || 0) ||
      a.name.localeCompare(b.name);
  }
  /* ---------- Estado ---------- */
  var me = { id: "p-" + net.randomId(10), token: net.randomId(16),
             name: "", face: 0, color: FACES[0].bg };
  var role = null; /* host | guest */
  var transport = null;
  var roomCode = "";
  var state = null;       /* estado público (el que se pinta) */
  var myPrivate = {};     /* palabra / opciones si dibujo yo */
  var deadline = 0;       /* fin de fase en reloj local */
  var correctAttention = false; /* un bot lo ha dicho: toca pulsar ¡Acertó! */
  var passUnlockAt = 0; /* equipos: cuándo se puede pasar la palabra */
  var passSoundAt = 0; /* yo pulsé pasar: su sonido ya sonó al tocar */
  var correctListSig = "";
  /* Selector de quién acertó en este dispositivo: pedido al
     pulsar «¡Acertó!» (aunque el anfitrión aún no haya
     confirmado la pausa), descartado en este turno al elegir o
     cancelar, y nombre en cola si se elige antes de que llegue
     la confirmación. Sin esto, a quien dibuja como invitado el
     selector se le cerraba al instante y el botón quedaba
     deshabilitado esperando una elección imposible. */
  var correctPickerRequested = false;
  var correctPickerDismissedTurn = -1;
  var correctPickQueued = null;
  var sfxOn = true;    /* efectos de sonido */
  var musicOn = true;  /* música de fondo, independiente */
  var voiceOn = true;  /* presentador por voz, independiente */
  var audioCtx = null;
  var audioMaster = null;
  var audioSfx = null;       /* bus de efectos */
  var audioMusicGain = null; /* bus de la música */
  var audioEcho = null;      /* eco suave para la melodía */
  var noiseBuffer = null;
  var audioUnlocked = false; /* el contexto ya suena de verdad */
  var lastGestureAt = 0;
  var silentLoop = null;     /* bucle mudo: sesión de reproducción en iOS */
  var musicMode = null;      /* modo que está sonando */
  var musicWanted = "menu";  /* modo que toca según la pantalla */
  var musicStep = 0;
  var musicNextAt = 0;
  var musicTimer = null;
  var lastStrokeSoundId = null;
  var lastTickKey = "";
  /* Último estado ya sonado, para que cada cambio de fase suene
     una sola vez en cada dispositivo sin mandar mensajes extra. */
  var soundPhase = null;
  var soundTurnId = null;
  var soundRound = null;
  var soundAwaiting = false;
  var soundConnectedHumans = null;
  var soundActiveTeam = null;
  var soundWordSeq = null;
  var soundChainKey = "";
  var lastFlashSeq = -1;
  var guestTimers = [];
  var lastReactionSentAt = 0; /* freno para no inundar de reacciones */
  var pendingDraws = []; /* trazos de la palabra siguiente, en espera */

  /* Pase final: un dibujo por turno, guardado en cada dispositivo
     al revelarse la palabra. */
  var gallery = [];
  var galleryCapturedTurn = -1;
  var galleryCaptureTimer = null;
  var galleryOpen = false;
  var galleryIndex = 0;
  var galleryTimer = null;
  var galleryAutoIntro = false;
  var galleryShownAtPodium = false;
  var prevPhase = null;

  /* Teléfono roto, en este dispositivo: paso ya entregado, tarea
     recibida y dibujo de la revelación ya pintado. La cadena
     entera solo la conoce el anfitrión hasta la revelación. */
  var chainDoneStep = -1;
  var chainAutoSentStep = -1;
  var chainInputStep = -1;
  var chainTaskReqAt = 0;
  var chainRevealDrawKey = "";
  var pendingChainTask = null; /* paso que llegó antes que su estado */
  var pendingChainRevealDraw = null;
  /* Pasos de la revelación ya vistos en este dispositivo, por
     álbum: con ellos se guarda el álbum como imagen sin pedir
     nada a nadie. Nunca guarda un paso que aún no se haya
     presentado. */
  var chainSeenAlbums = {};
  var chainSavePendingAlbum = -1; /* álbum pedido al anfitrión */
  function resetChainLocal() {
    chainDoneStep = -1;
    chainAutoSentStep = -1;
    chainInputStep = -1;
    chainTaskReqAt = 0;
    chainRevealDrawKey = "";
    pendingChainTask = null;
    pendingChainRevealDraw = null;
    chainSeenAlbums = {};
    chainSavePendingAlbum = -1;
    var input = $("chain-input");
    if (input) input.value = "";
  }

  /* Solo anfitrión */
  var host = null;
  function freshHost() {
    return {
      settings: { mode: "classic", rounds: 2, duration: 70,
                  durationTouched: false, teamCount: 4, customWords: [] },
      tokens: {}, lastSeen: {},
      order: [], turnIdx: -1, turnId: 0,
      word: "", choices: [], choiceTiers: [], usedWords: {},
      decks: {}, lastWordKey: "", choiceDeckKey: null,
      phaseEndsAt: 0, chooseAt: 0, drawerGoneSince: 0,
      pending: null,      /* acierto pulsado: puntos y tiempo en pausa */
      correctShout: null, /* un bot lo ha dicho y espera que lo marquen */
      botGuess: {}, botDrawTimer: null, botSeq: 0,
      lastBotAttemptAt: 0, /* ritmo de las burbujas de intento */
      wordSeq: 0, lastWordAt: 0, turnWords: [], teamOrder: [],
      inkPoints: 0, inkStrokes: 0, lastInkAt: 0, inkStrokeIds: {},
      diceValue: 0, challengeSuccess: null, botResolveAt: 0,
      readyAt: 0, reactionAt: {},
      heartbeatTimer: null, tickTimer: null, lastStateSent: 0,
      chain: null /* Teléfono roto: álbumes y pasos, solo anfitrión */
    };
  }

  var board = window.Drawtonary.drawing.create($("canvas"), {
    canDraw: function () {
      if (!state) return false;
      if (state.mode === "telefono")
        return state.phase === "chainDraw" && myPrivate.chain &&
          myPrivate.chain.step === state.chainStep &&
          chainDoneStep !== state.chainStep;
      return state.phase === "drawing" && state.drawerId === me.id &&
        !state.awaitingWinner &&
        (state.mode !== "sixty" || state.category === "dibujo");
    },
    onAction: function (action) { sendDrawAction(action); }
  });

  /* ---------- Sonidos y música ----------
     Todo sintetizado con WebAudio, sin archivos: cada acción tiene
     su efecto y de fondo suena música que cambia con el momento.
     En iPhone el contexto solo despierta dentro de un toque, así
     que se crea y se reanuda en cada gesto hasta que suena de
     verdad; un bucle silencioso pone la sesión de audio en modo
     reproducción para que se oiga aunque el interruptor de
     silencio esté puesto, y si el sistema interrumpe el audio
     (una llamada, cambiar de app) se reintenta al volver. Un
     compresor evita que las fanfarrias saturen. */
  function ensureAudio() {
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { audioCtx = new AC({ latencyHint: "interactive" }); }
        catch (e) { audioCtx = new AC(); }
        audioMaster = audioCtx.createGain();
        audioMaster.gain.value = 1;
        if (audioCtx.createDynamicsCompressor) {
          var comp = audioCtx.createDynamicsCompressor();
          comp.threshold.value = -16;
          comp.knee.value = 24;
          comp.ratio.value = 6;
          comp.attack.value = 0.003;
          comp.release.value = 0.18;
          audioMaster.connect(comp);
          comp.connect(audioCtx.destination);
        } else {
          audioMaster.connect(audioCtx.destination);
        }
        audioSfx = audioCtx.createGain();
        audioSfx.gain.value = 1.05;
        audioSfx.connect(audioMaster);
        audioMusicGain = audioCtx.createGain();
        audioMusicGain.gain.value = 0.0001;
        audioMusicGain.connect(audioMaster);
        /* Eco corto para que la melodía respire como en un juego. */
        var delay = audioCtx.createDelay(1);
        delay.delayTime.value = 0.27;
        var feedback = audioCtx.createGain();
        feedback.gain.value = 0.24;
        var wet = audioCtx.createGain();
        wet.gain.value = 0.16;
        delay.connect(feedback); feedback.connect(delay);
        delay.connect(wet); wet.connect(audioMusicGain);
        audioEcho = delay;
        audioCtx.onstatechange = function () {
          if (audioCtx.state === "running") {
            audioUnlocked = true;
            if (musicOn) startMusic();
          } else if (!document.hidden && (sfxOn || musicOn) &&
                     audioUnlocked) {
            /* Interrumpido por el sistema: se reintenta enseguida y,
               si no puede, el siguiente toque lo despierta. */
            setTimeout(function () {
              if (audioCtx && audioCtx.state !== "running" &&
                  !document.hidden)
                audioCtx.resume().catch(function () {});
            }, 350);
          }
        };
      }
      return audioCtx;
    } catch (e) { return null; }
  }
  /* WAV mudo generado al vuelo para el bucle de sesión. */
  function silentWavUrl() {
    var rate = 8000, samples = rate / 2;
    var buffer = new ArrayBuffer(44 + samples * 2);
    var view = new DataView(buffer);
    function text(off, s) {
      for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    }
    text(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true);
    text(8, "WAVEfmt "); view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    text(36, "data"); view.setUint32(40, samples * 2, true);
    for (var i = 0; i < samples; i++)
      view.setInt16(44 + i * 2, i % 2 ? 1 : -1, true); /* inaudible */
    return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
  }
  /* Se llama en cada gesto: hasta que el contexto no está en
     marcha, cada toque es un nuevo intento de despertarlo. */
  function unlockAudio() {
    lastGestureAt = Date.now();
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch (e) {}
    try {
      if (!silentLoop) {
        silentLoop = new Audio(silentWavUrl());
        silentLoop.loop = true;
      }
      if ((sfxOn || musicOn) && silentLoop.paused) {
        var played = silentLoop.play();
        if (played && played.catch) played.catch(function () {});
      }
    } catch (e) {}
    if (ctx.state === "running") {
      audioUnlocked = true;
      if (musicOn) startMusic();
      return;
    }
    /* El empujón clásico de iOS: un buffer mudo dentro del gesto. */
    try {
      var buf = ctx.createBuffer(1, 1, 22050);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch (e) {}
    var resumed = ctx.resume();
    if (resumed && resumed.then)
      resumed.then(function () {
        if (ctx.state === "running") {
          audioUnlocked = true;
          if (musicOn) startMusic();
        }
      }, function () {});
  }
  /* Contexto listo para sonar, o null si hay que callar: si está
     dormido y el último toque fue hace rato, el sonido se descarta
     en vez de quedarse en cola y estallar todo junto al despertar. */
  function audioReady() {
    var ctx = ensureAudio();
    if (!ctx) return null;
    if (ctx.state !== "running") {
      if (Date.now() - lastGestureAt < 2500) {
        var resumed = ctx.resume();
        if (resumed && resumed.catch) resumed.catch(function () {});
      } else return null;
    }
    return ctx;
  }
  function tone(freq, delay, dur, type, vol, glideTo) {
    if (!sfxOn) return;
    var ctx = audioReady();
    if (!ctx) return;
    try {
      var t0 = ctx.currentTime + (delay || 0) + 0.01;
      var osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      if (glideTo)
        osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); gain.connect(audioSfx);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
    } catch (e) {}
  }
  function noise(delay, dur, vol, filterFreq, filterType, sweepTo) {
    if (!sfxOn) return;
    var ctx = audioReady();
    if (!ctx) return;
    try {
      if (!noiseBuffer) {
        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        var data = noiseBuffer.getChannelData(0);
        for (var i = 0; i < data.length; i++)
          data[i] = Math.random() * 2 - 1;
      }
      var t0 = ctx.currentTime + (delay || 0) + 0.01;
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = filterType || "bandpass";
      filter.frequency.setValueAtTime(filterFreq || 1200, t0);
      if (sweepTo)
        filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
      filter.Q.value = 0.9;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.09, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter); filter.connect(gain); gain.connect(audioSfx);
      src.start(t0); src.stop(t0 + dur + 0.05);
    } catch (e) {}
  }

  /* ---------- Música ----------
     Tema original de fiesta compuesto entero, no un bucle corto:
     64 compases en 8 secciones de 8 (tema, respuesta, estribillo,
     tema con variación, puente tranquilo, vuelta, subida y cierre)
     que a 116 ppm tardan unos 2 minutos y 12 segundos en repetirse.
     El secuenciador va con adelanto y un poco de swing. La posición
     en el tema se conserva al cambiar de momento (menú, partida,
     tensión, pase final, clasificación): solo cambia el arreglo,
     con capas de bajo, rasgueo, colchón, arpegio, percusión y
     armonía que entran y salen por sección y rellenos al final de
     cada una. La tensión no acelera el tema: dobla la percusión y
     pulsa el bajo, sin salto de tempo en mitad del compás. */
  function midiFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var CHORDS = {
    G:  { root: 43, tones: [59, 62, 67] },
    Em: { root: 40, tones: [55, 59, 64] },
    C:  { root: 48, tones: [60, 64, 67] },
    D:  { root: 50, tones: [57, 62, 66] },
    Am: { root: 45, tones: [57, 60, 64] },
    Bm: { root: 47, tones: [59, 62, 66] },
    E7: { root: 40, tones: [56, 59, 62] },
    B7: { root: 47, tones: [59, 63, 66] }
  };
  /* Un acorde por compás, en sol mayor con dominantes secundarias. */
  var PROGRESSION = [
    "G", "Em", "C", "D", "G", "Em", "Am", "D",      /* tema */
    "G", "Em", "C", "D", "Bm", "Em", "Am", "D",     /* respuesta */
    "C", "D", "G", "Em", "Am", "D", "G", "D",       /* estribillo */
    "G", "Em", "C", "D", "G", "Em", "Am", "D",      /* tema, variación */
    "Em", "C", "G", "D", "Em", "C", "Am", "B7",     /* puente */
    "Em", "C", "G", "D", "C", "D", "G", "E7",       /* vuelta */
    "Am", "D", "G", "Em", "C", "D", "G", "D",       /* subida */
    "G", "Em", "C", "D", "Am", "D", "G", "D"        /* cierre */
  ];
  /* Melodía compás a compás: nota:corcheas, «-» es silencio y cada
     compás suma 8 corcheas. */
  var MELODY_BARS = [
    "B4:1 D5:1 G5:2 F#5:1 E5:1 D5:2", "E5:3 D5:1 B4:2 -:2",
    "C5:1 E5:1 G5:2 E5:1 D5:1 C5:2", "D5:2 F#5:1 A5:2 G5:1 F#5:2",
    "G5:2 F#5:1 E5:1 D5:2 B4:2", "E5:1 G5:1 B5:2 A5:1 G5:1 E5:2",
    "A4:1 C5:1 E5:2 D5:1 C5:1 B4:2", "A4:2 D5:2 F#5:3 -:1",
    "-:1 B4:1 D5:1 G5:3 F#5:2", "E5:2 G5:1 F#5:1 E5:2 D5:2",
    "E5:1 G5:1 A5:2 G5:1 E5:1 D5:2", "F#5:2 A5:1 G5:1 F#5:2 E5:2",
    "D5:1 F#5:1 B5:2 A5:1 F#5:1 D5:2", "E5:3 G5:1 A5:2 G5:2",
    "C5:2 E5:1 D5:1 C5:2 B4:2", "D5:1 F#5:1 A5:3 G5:1 F#5:2",
    "E5:2 G5:2 A5:1 G5:1 E5:2", "F#5:2 A5:2 G5:1 F#5:1 E5:2",
    "G5:3 B5:1 A5:2 G5:2", "B5:2 A5:1 G5:1 E5:4",
    "A5:2 G5:1 E5:1 C5:2 D5:2", "F#5:2 A5:1 G5:1 F#5:4",
    "B4:1 D5:1 G5:2 B5:2 A5:2", "A5:3 G5:1 F#5:2 -:2",
    "B5:1 A5:1 G5:2 F#5:1 E5:1 D5:2", "E5:2 G5:1 B5:3 A5:2",
    "G5:1 A5:1 B5:2 A5:1 G5:1 E5:2", "A5:2 G5:1 F#5:1 E5:2 F#5:2",
    "G5:2 B5:1 A5:1 G5:2 F#5:2", "E5:1 G5:1 B5:2 A5:1 G5:1 F#5:2",
    "E5:2 D5:1 C5:1 B4:2 C5:2", "D5:2 F#5:2 A5:2 G5:1 F#5:1",
    "E5:3 -:1 B4:2 G4:2", "C5:3 -:1 E5:2 G4:2",
    "B4:4 D5:2 B4:2", "A4:3 -:1 F#4:2 A4:2",
    "G4:2 B4:2 E5:4", "E5:3 D5:1 C5:2 A4:2",
    "A4:4 C5:2 B4:2", "D#5:3 F#5:1 A5:2 F#5:2",
    "E5:1 G5:1 B5:2 A5:1 G5:1 E5:2", "G5:2 E5:1 D5:1 C5:2 E5:2",
    "D5:1 B4:1 G4:2 B4:2 D5:2", "F#5:3 A5:1 G5:2 F#5:2",
    "E5:1 G5:1 A5:2 G5:1 E5:1 D5:2", "F#5:2 A5:2 B5:1 A5:1 G5:2",
    "B5:3 A5:1 G5:2 F#5:2", "G#5:2 B5:2 A5:1 G#5:1 E5:2",
    "A4:1 C5:1 E5:2 A5:2 G5:2", "F#5:2 A5:1 G5:1 F#5:2 E5:2",
    "G5:3 F#5:1 E5:2 D5:2", "B4:2 E5:2 G5:3 F#5:1",
    "E5:2 G5:1 A5:1 G5:2 E5:2", "A5:2 G5:1 F#5:1 E5:2 D5:2",
    "B4:1 D5:1 G5:2 A5:1 B5:1 A5:2", "A5:4 G5:1 F#5:3",
    "B4:1 D5:1 G5:2 F#5:1 E5:1 D5:2", "E5:3 D5:1 B4:2 G4:2",
    "C5:1 E5:1 G5:2 A5:1 G5:1 E5:2", "F#5:2 A5:2 G5:1 F#5:1 E5:2",
    "A5:2 G5:1 E5:1 C5:2 D5:2", "F#5:2 A5:2 G5:2 F#5:2",
    "G5:4 B5:2 A5:2", "A5:2 G5:1 F#5:1 E5:1 D5:1 B4:2"
  ];
  var MUSIC_STEPS = 64 * 8;
  var SECTION_ENERGY = [0.65, 0.85, 1, 1, 0.35, 0.8, 0.95, 1];
  var NOTE_BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function parseNoteName(name) {
    var m = /^([A-G])(#|b)?(\d)$/.exec(name);
    if (!m) return 0;
    return 12 * (parseInt(m[3], 10) + 1) + NOTE_BASE[m[1]] +
      (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  }
  var MELODY = {};
  MELODY_BARS.forEach(function (barText, bar) {
    var step = 0;
    barText.split(" ").forEach(function (token) {
      var parts = token.split(":");
      var len = parseInt(parts[1], 10) || 1;
      if (parts[0] !== "-")
        MELODY[bar * 8 + step] = { note: parseNoteName(parts[0]), len: len };
      step += len;
    });
  });
  /* Tercera diatónica por debajo, para la armonía de las secciones
     fuertes; 0 si la nota es cromática y no tiene tercera en la escala. */
  var G_MAJOR = [0, 2, 4, 6, 7, 9, 11];
  function thirdBelow(note) {
    var idx = G_MAJOR.indexOf(note % 12);
    if (idx < 0) return 0;
    var octave = Math.floor(note / 12), target = idx - 2;
    if (target < 0) { target += 7; octave--; }
    return octave * 12 + G_MAJOR[target];
  }
  /* Arreglo por momento: mismo tema y mismo tempo (salvo el pase
     final, más lento), distinta densidad. «floor» es la energía
     mínima: en partida el puente no se queda vacío. */
  var MUSIC = {
    menu:    { bpm: 116, gain: 0.5,  drums: 0.35, lead: 1,    floor: 0 },
    game:    { bpm: 116, gain: 0.42, drums: 1,    lead: 0.85, floor: 0.55 },
    tense:   { bpm: 116, gain: 0.48, drums: 1.4,  lead: 0.7,  floor: 1,
               tense: true },
    gallery: { bpm: 96,  gain: 0.5,  drums: 0,    lead: 0.9,  floor: 0,
               cap: 0.4, soft: true },
    podium:  { bpm: 116, gain: 0.55, drums: 1.15, lead: 1.05, floor: 0.9 }
  };
  function musicTone(freq, t, dur, type, vol, glideTo, echo) {
    var ctx = audioCtx;
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (glideTo)
      osc.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    /* Ataque rápido, caída a un sostenido y suelta al final: las
       notas largas cantan en vez de apagarse como un pitido. */
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(vol * 0.55,
      t + Math.min(0.18, dur * 0.4));
    gain.gain.setValueAtTime(vol * 0.55, t + dur * 0.75);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(audioMusicGain);
    if (echo && audioEcho) gain.connect(audioEcho);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  /* Melodía tipo marimba (fundamental y armónicos cortos) o, en el
     puente y el pase final, una flauta suave de senos. */
  function musicLead(note, t, dur, vol, soft) {
    var freq = midiFreq(note);
    if (soft) {
      musicTone(freq, t, dur, "sine", vol, null, true);
      musicTone(freq * 2, t, dur * 0.7, "sine", vol * 0.18, null, true);
    } else {
      musicTone(freq, t, dur, "sine", vol, null, true);
      musicTone(freq, t, dur * 0.6, "triangle", vol * 0.45, null, true);
      musicTone(freq * 2, t, dur * 0.5, "sine", vol * 0.3, null, true);
      musicTone(freq * 4, t, dur * 0.2, "sine", vol * 0.08, null, true);
    }
  }
  function musicNoise(t, dur, vol, freq, type) {
    var ctx = audioCtx;
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer; src.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter); filter.connect(gain); gain.connect(audioMusicGain);
    src.start(t); src.stop(t + dur + 0.05);
  }
  function scheduleMusicStep(mode, step, t) {
    var cfg = MUSIC[mode];
    var stepDur = 60 / cfg.bpm / 2; /* corcheas */
    var bar = Math.floor(step / 8) % 64, s = step % 8;
    var section = Math.floor(bar / 8);
    var chord = CHORDS[PROGRESSION[bar]];
    var nextChord = CHORDS[PROGRESSION[(bar + 1) % 64]];
    var energy = Math.max(SECTION_ENERGY[section], cfg.floor || 0);
    if (cfg.cap) energy = Math.min(energy, cfg.cap);
    if (s % 2 === 1) t += stepDur * 0.11; /* swing */
    /* Colchón de acordes en las secciones llenas y en el pase final. */
    if (s === 0 && (energy >= 0.85 || cfg.soft)) {
      chord.tones.forEach(function (m) {
        [-5, 5].forEach(function (cents) {
          var osc = audioCtx.createOscillator();
          var gain = audioCtx.createGain();
          var filter = audioCtx.createBiquadFilter();
          osc.type = "triangle";
          osc.frequency.value = midiFreq(m);
          osc.detune.value = cents;
          filter.type = "lowpass"; filter.frequency.value = 1100;
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.exponentialRampToValueAtTime(0.026, t + stepDur * 1.6);
          gain.gain.setValueAtTime(0.026, t + stepDur * 6.4);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 8.2);
          osc.connect(filter); filter.connect(gain);
          gain.connect(audioMusicGain);
          osc.start(t); osc.stop(t + stepDur * 8.3);
        });
      });
    }
    /* Bajo: pulso en tensión, notas largas en el puente y un patrón
       con quinta, octava y nota de paso cromática en el resto. */
    if (cfg.tense) {
      musicTone(midiFreq(chord.root + (s % 2 ? 12 : 0)), t,
        stepDur * 0.95, "triangle", 0.16);
    } else if (energy < 0.5) {
      if (s === 0) {
        musicTone(midiFreq(chord.root), t, stepDur * 3.6, "triangle", 0.15);
        musicTone(midiFreq(chord.root + 12), t, stepDur * 2.4, "sine", 0.05);
      }
      if (s === 4)
        musicTone(midiFreq(chord.root + 7), t, stepDur * 3, "triangle", 0.11);
    } else {
      if (s === 0) {
        musicTone(midiFreq(chord.root), t, stepDur * 1.8, "triangle", 0.17);
        musicTone(midiFreq(chord.root + 12), t, stepDur * 1.2, "sine", 0.05);
      }
      if (s === 3 && energy > 0.7)
        musicTone(midiFreq(chord.root + 12), t, stepDur * 0.9, "triangle", 0.09);
      if (s === 4)
        musicTone(midiFreq(chord.root + 7), t, stepDur * 1.6, "triangle", 0.14);
      if (s === 6)
        musicTone(midiFreq(chord.root + (bar % 2 ? 19 : 12)), t,
          stepDur * 0.9, "triangle", 0.1);
      if (s === 7 && bar % 2 === 1 && energy >= 0.85)
        musicTone(midiFreq(nextChord.root + 11), t, stepDur * 0.8,
          "triangle", 0.08);
    }
    /* Rasgueo de ukelele o arpegio, según la energía. */
    if (cfg.soft || energy < 0.5) {
      if (cfg.soft || s % 2 === 0) {
        var arpIdx = [0, 1, 2, 1, 0, 1, 2, 1][s];
        musicTone(midiFreq(chord.tones[arpIdx] + 12), t, stepDur * 2.2,
          "sine", cfg.soft ? 0.055 : 0.04, null, true);
      }
    } else {
      var strum = energy >= 0.9 ? (s === 2 || s === 6 || s === 7)
                                : (s === 4 || s === 6);
      if (strum) {
        var strumVol = s === 7 ? 0.02 : 0.034;
        chord.tones.forEach(function (m, i) {
          musicTone(midiFreq(m), t + i * 0.012, stepDur * 0.85,
            "triangle", strumVol);
        });
      }
    }
    /* Melodía, con armonía a tercera en las secciones fuertes. */
    var ev = MELODY[step];
    if (ev) {
      var leadDur = stepDur * ev.len * 0.92 + 0.08;
      var leadVol = 0.11 * cfg.lead * (0.75 + 0.25 * energy);
      var soft = cfg.soft || energy < 0.5;
      musicLead(ev.note, t, leadDur, leadVol, soft);
      if (!soft && !cfg.tense && energy >= 0.95) {
        var harmony = thirdBelow(ev.note);
        if (harmony) musicLead(harmony, t, leadDur, leadVol * 0.35, false);
      }
    }
    /* Percusión: bombo, palmas y shaker según el momento, con
       relleno de toms al cerrar cada sección. */
    var drumLevel = cfg.drums * energy;
    if (drumLevel > 0.05) {
      var drumVol = Math.min(1, drumLevel);
      var kick = cfg.tense ? s % 2 === 0
        : s === 0 || s === 4 || (s === 7 && energy >= 0.95 && bar % 2 === 1);
      if (kick) musicTone(140, t, 0.13, "sine", 0.45 * drumVol, 48);
      if ((s === 2 || s === 6) && drumLevel > 0.45) {
        musicNoise(t, 0.11, 0.11 * drumVol, 1700, "bandpass");
        musicTone(195, t, 0.07, "triangle", 0.06 * drumVol);
      }
      if (s % 2 === 1)
        musicNoise(t, 0.04, 0.04 * drumVol, 7500, "highpass");
      else if (energy >= 0.9)
        musicNoise(t, 0.03, 0.018 * drumVol, 7500, "highpass");
      if (cfg.tense)
        musicNoise(t + stepDur / 2, 0.03, 0.05, 8000, "highpass");
      if (bar === 63 && s >= 4) {
        var tom = [196, 220, 262, 330][s - 4];
        musicTone(tom, t, 0.16, "triangle", 0.13 * drumVol, tom * 0.7);
      } else if (bar % 8 === 7 && s >= 6 && drumLevel > 0.5) {
        var fill = s === 6 ? 220 : 294;
        musicTone(fill, t, 0.14, "triangle", 0.11 * drumVol, fill * 0.7);
        if (s === 7) musicNoise(t, 0.09, 0.09 * drumVol, 1700, "bandpass");
      }
    }
  }
  function musicTick() {
    if (!musicOn || !audioCtx || audioCtx.state !== "running" || !musicMode)
      return;
    if (musicNextAt < audioCtx.currentTime - 0.25)
      musicNextAt = audioCtx.currentTime + 0.05; /* vuelta de pestaña */
    while (musicNextAt < audioCtx.currentTime + 0.16) {
      scheduleMusicStep(musicMode, musicStep, musicNextAt);
      musicNextAt += 60 / MUSIC[musicMode].bpm / 2;
      musicStep = (musicStep + 1) % MUSIC_STEPS;
    }
  }
  function startMusicTimer() {
    if (musicTimer) return;
    musicTimer = setInterval(musicTick, 40);
    musicTick();
  }
  function setMusicMode(mode) {
    musicWanted = mode;
    if (!musicOn || !audioCtx || audioCtx.state !== "running") return;
    if (musicMode === mode && musicTimer) return;
    var now = audioCtx.currentTime;
    var gain = audioMusicGain.gain;
    /* El eco sigue al tempo: corchea con puntillo. */
    if (audioEcho)
      audioEcho.delayTime.setTargetAtTime(45 / MUSIC[mode].bpm, now, 0.1);
    if (musicMode && musicMode !== mode &&
        MUSIC[musicMode].bpm !== MUSIC[mode].bpm) {
      /* Solo el pase final cambia de tempo: fundido corto, sin
         perder el sitio en el tema. Al mismo tempo el arreglo
         cambia en la siguiente corchea, sin corte ni fundido. */
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(0.0001, now, 0.07);
      gain.setTargetAtTime(MUSIC[mode].gain, now + 0.24, 0.3);
      musicNextAt = Math.max(musicNextAt, now + 0.24);
    } else {
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(MUSIC[mode].gain, now, 0.45);
      if (!musicTimer) musicNextAt = now + 0.06;
    }
    musicMode = mode;
    startMusicTimer();
  }
  function startMusic() { setMusicMode(musicWanted); }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    musicMode = null;
    musicStep = 0; /* al reactivarla, el tema empieza desde el principio */
    if (audioCtx && audioMusicGain) {
      var now = audioCtx.currentTime;
      audioMusicGain.gain.cancelScheduledValues(now);
      audioMusicGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
  }
  /* La música se agacha bajo fanfarrias y, sobre todo, durante
     todo el anuncio del presentador: antes volvía a subir al
     segundo y tapaba la mayor parte de cada frase. */
  function duckMusic(holdSeconds) {
    if (!audioCtx || !musicMode || !audioMusicGain) return;
    var now = audioCtx.currentTime;
    var gain = audioMusicGain.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(MUSIC[musicMode].gain * 0.24, now, 0.05);
    gain.setTargetAtTime(MUSIC[musicMode].gain,
      now + Math.max(0.95, holdSeconds || 0), 0.45);
  }
  function preloadVoiceForMode() {
    if (!voiceOn || !voice || role !== "host") return;
    var mode = host ? host.settings.mode : "classic";
    var ids = ["voz-activada"];
    if (mode === "teams") {
      ["rojo", "azul", "verde", "amarillo"].forEach(function (slug) {
        ids.push("turno-equipo-" + slug);
      });
      ids.push("tiempo-equipos", "tiempo-equipos-grande");
    } else if (mode === "sixty") {
      ["rojo", "azul", "verde", "amarillo", "morado", "naranja"]
        .forEach(function (slug) {
          ids.push("dado-turno-" + slug, "correcto-" + slug,
            "otra-vez-" + slug, "meta-" + slug, "ganador-" + slug);
        });
      ids.push("casilla-meta", "fallo-pasar", "fallo-tiempo",
        "dado-1", "dado-2", "dado-3", "dado-4", "dado-5", "dado-6",
        "categoria-imitacion", "categoria-dibujo", "categoria-mimica",
        "categoria-modulacion", "categoria-sonido-rima");
    }
    voice.preload(ids);
  }
  /* Qué música toca según la pantalla y la fase. */
  function desiredMusicMode() {
    if (!$("screen-home").hidden || !state) return "menu";
    if (state.phase === "lobby") return "menu";
    if (state.phase === "podium") return galleryOpen ? "gallery" : "podium";
    if (state.phase === "chainReveal") return "gallery";
    if ((state.phase === "drawing" || state.phase === "choosing" ||
         state.phase === "chainWrite" || state.phase === "chainDraw") &&
        !state.awaitingWinner) {
      var left = Math.max(0, (deadline - Date.now()) / 1000);
      if (left <= 10.5 && left > 0) return "tense";
    }
    return "game";
  }
  function refreshMusic() { setMusicMode(desiredMusicMode()); }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    } else if ((sfxOn || musicOn) && audioUnlocked) {
      unlockAudio();
      refreshMusic();
    }
  });
  function notes(list, delay, step, dur, type, vol) {
    list.forEach(function (freq, i) {
      tone(freq, (delay || 0) + i * step, dur, type, vol);
    });
  }
  function playSound(kind, opts) {
    if (!sfxOn) return;
    opts = opts || {};
    var d = opts.delay || 0;
    var step = opts.step || 0;
    if (kind === "tap") {
      tone(620, d, 0.07, "triangle", 0.1, 880);
    } else if (kind === "pop" || kind === "select" || kind === "color") {
      var base = 520 * Math.pow(1.059, Math.min(step, 12));
      tone(base, d, 0.09, "sine", 0.14, base * 1.5);
      tone(base * 2, d + 0.03, 0.07, "triangle", 0.05);
    } else if (kind === "back" || kind === "leave") {
      tone(660, d, 0.1, "triangle", 0.1, 440);
      tone(440, d + 0.07, 0.12, "triangle", 0.08, 330);
    } else if (kind === "error") {
      tone(196, d, 0.16, "sawtooth", 0.07, 185);
      tone(147, d + 0.13, 0.22, "sawtooth", 0.07, 139);
    } else if (kind === "create") {
      notes([523, 659, 784, 1047], d, 0.09, 0.22, "triangle", 0.13);
      noise(d, 0.25, 0.03, 5000, "highpass");
    } else if (kind === "joinRoom") {
      noise(d, 0.35, 0.06, 500, "bandpass", 2400);
      notes([659, 880], d + 0.16, 0.11, 0.2, "triangle", 0.12);
    } else if (kind === "join") {
      notes([784, 1047], d, 0.1, 0.18, "sine", 0.13);
      tone(1568, d + 0.1, 0.16, "sine", 0.05);
    } else if (kind === "copy") {
      notes([988, 1319], d, 0.09, 0.16, "sine", 0.12);
    } else if (kind === "start") {
      /* Empieza la partida: redoble y fanfarria de concurso. */
      noise(d, 0.3, 0.07, 1800, "bandpass", 3200);
      notes([392, 523, 659, 784], d + 0.08, 0.11, 0.3, "triangle", 0.15);
      [523, 659, 784, 1047].forEach(function (f) {
        tone(f, d + 0.52, 0.55, "triangle", 0.1);
      });
      noise(d + 0.52, 0.4, 0.04, 6000, "highpass");
    } else if (kind === "roundStart") {
      notes([523, 659, 784, 1047, 1319], d, 0.09, 0.28, "triangle", 0.14);
      noise(d, 0.35, 0.04, 5000, "highpass");
    } else if (kind === "turn") {
      notes([659, 880, 1175], d, 0.09, 0.22, "triangle", 0.14);
      tone(1760, d + 0.27, 0.25, "sine", 0.06);
    } else if (kind === "nextTurn") {
      notes([523, 659], d, 0.1, 0.18, "triangle", 0.1);
    } else if (kind === "drawStart") {
      noise(d, 0.22, 0.05, 2600, "bandpass", 1400);
      notes([587, 880], d + 0.05, 0.1, 0.2, "triangle", 0.12);
    } else if (kind === "pencil") {
      noise(d, 0.14, 0.025, 3200, "bandpass", 2100);
    } else if (kind === "fill") {
      noise(d, 0.3, 0.07, 700, "lowpass", 240);
      tone(392, d, 0.22, "sine", 0.1, 196);
      tone(784, d + 0.12, 0.14, "sine", 0.06, 1047);
    } else if (kind === "undo") {
      noise(d, 0.18, 0.05, 2400, "bandpass", 700);
      tone(740, d, 0.14, "triangle", 0.08, 494);
    } else if (kind === "clear") {
      noise(d, 0.4, 0.09, 900, "bandpass", 3800);
      tone(880, d + 0.18, 0.18, "triangle", 0.08, 1320);
    } else if (kind === "botShout") {
      notes([1047, 1047, 1319], d, 0.11, 0.16, "square", 0.045);
      tone(1568, d + 0.33, 0.25, "sine", 0.1);
    } else if (kind === "correctPress") {
      tone(1319, d, 0.3, "sine", 0.15);
      tone(1976, d, 0.22, "sine", 0.06);
      noise(d, 0.2, 0.03, 6000, "highpass");
    } else if (kind === "suspense") {
      tone(880, d, 0.18, "triangle", 0.1, 1175);
      tone(1175, d + 0.16, 0.22, "triangle", 0.09, 1568);
    } else if (kind === "correct") {
      /* ¡Acertó!: fanfarria grande para toda la sala. */
      notes([523, 659, 784, 1047], d, 0.1, 0.34, "triangle", 0.16);
      [659, 784, 1047, 1319].forEach(function (f) {
        tone(f, d + 0.42, 0.6, "triangle", 0.11);
      });
      noise(d + 0.42, 0.5, 0.05, 6500, "highpass");
      notes([1568, 2093], d + 0.55, 0.12, 0.3, "sine", 0.07);
    } else if (kind === "points") {
      /* Sumar puntos: cascada de moneditas. */
      notes([1319, 1568, 1760, 2093, 2349, 2637], d, 0.07, 0.18,
        "sine", 0.11);
      tone(3136, d + 0.46, 0.3, "sine", 0.07);
    } else if (kind === "timeout" || kind === "reveal") {
      notes([392, 370, 349, 311], d, 0.17, 0.3, "triangle", 0.11);
      noise(d, 0.3, 0.03, 900, "lowpass", 300);
    } else if (kind === "tick") {
      tone(880 + step * 110, d, 0.07, "square", 0.035);
    } else if (kind === "podium") {
      notes([523, 659, 784, 1047, 784, 1047, 1319], d, 0.12, 0.34,
        "triangle", 0.15);
      [523, 659, 784, 1047].forEach(function (f) {
        tone(f, d + 0.88, 0.8, "triangle", 0.1);
      });
      noise(d + 0.88, 0.6, 0.05, 6500, "highpass");
    } else if (kind === "gallery") {
      noise(d, 0.28, 0.045, 700, "bandpass", 2600);
      tone(784, d + 0.1, 0.16, "sine", 0.09, 1047);
      tone(1568, d + 0.2, 0.14, "sine", 0.04);
    } else if (kind === "teamCorrect") {
      /* ¡ACERTAMOS! en ráfaga: corto y alegre, sin tapar la voz. */
      notes([784, 1047, 1319], d, 0.07, 0.2, "triangle", 0.15);
      tone(1568, d + 0.22, 0.22, "sine", 0.07);
      noise(d + 0.1, 0.22, 0.035, 6500, "highpass");
    } else if (kind === "pass") {
      noise(d, 0.32, 0.07, 700, "bandpass", 2600);
      tone(880, d + 0.05, 0.16, "triangle", 0.07, 1175);
    } else if (kind === "dice") {
      /* El dado rodando: golpecitos que se espacian. */
      [0, 0.09, 0.19, 0.31, 0.45, 0.62].forEach(function (t, i) {
        noise(d + t, 0.05, 0.1 - i * 0.01, 1500 + i * 250, "bandpass");
        tone(320 + i * 40, d + t, 0.05, "triangle", 0.05);
      });
    } else if (kind === "hop") {
      /* La ficha salta de casilla en casilla, cada vez más aguda. */
      tone(520 + step * 70, d, 0.12, "triangle", 0.11, 780 + step * 90);
      noise(d, 0.05, 0.03, 2400, "bandpass");
    } else if (kind === "diceLand") {
      tone(523, d, 0.16, "triangle", 0.13);
      tone(784, d + 0.09, 0.24, "triangle", 0.13);
      noise(d, 0.12, 0.05, 2200, "bandpass");
    } else if (kind === "teamTurn") {
      notes([659, 784, 1047], d, 0.09, 0.24, "triangle", 0.14);
      noise(d, 0.25, 0.03, 5000, "highpass");
    } else if (kind === "timeUp") {
      /* Bocina de concurso: ¡se acabó el tiempo! */
      tone(466, d, 0.34, "sawtooth", 0.06);
      tone(466, d + 0.4, 0.5, "sawtooth", 0.06);
      noise(d, 0.3, 0.03, 900, "lowpass", 300);
    } else if (kind === "classification") {
      notes([784, 1047, 1319], d, 0.11, 0.32, "triangle", 0.13);
      noise(d, 0.4, 0.04, 6000, "highpass");
    }
  }
  function resetSoundBaseline() {
    soundPhase = null;
    soundTurnId = null;
    soundRound = null;
    soundAwaiting = false;
    soundConnectedHumans = null;
    soundActiveTeam = null;
    soundWordSeq = null;
    soundChainKey = "";
    lastTickKey = "";
  }
  /* El presentador grabado solo habla en el dispositivo del
     anfitrión, como en Wolf Valley, para que no se oigan varias
     voces a la vez en la misma habitación. Se le pasan ids de
     clips (voice.js), nunca texto libre. */
  function announce(clip, opts) {
    if (role !== "host" || !voiceOn || !voice) return;
    voice.announce(clip, opts);
  }
  if (voice) voice.onDuck(duckMusic);
  /* Suena según el cambio de estado que acaba de llegar, igual en
     el anfitrión y en cada invitado: empezar ronda, dibujar,
     acertar, sumar puntos, fin de partida y entradas/salidas. */
  function chainSoundKey() {
    if (!state || state.mode !== "telefono") return "";
    if (state.phase === "chainReveal" && state.chainReveal)
      return "reveal:" + state.chainReveal.album + ":" +
        state.chainReveal.step + ":" + (state.chainFinished ? 1 : 0);
    return state.phase + ":" + state.chainStep;
  }
  function noteStateSounds() {
    if (!state) return;
    var connectedHumans = state.players.filter(function (p) {
      return !p.isBot && p.connected;
    }).length;
    if (soundPhase === null) {
      soundPhase = state.phase;
      soundTurnId = state.turnId;
      soundRound = state.round;
      soundAwaiting = !!state.awaitingWinner;
      soundConnectedHumans = connectedHumans;
      soundActiveTeam = state.activeTeam;
      soundWordSeq = state.wordSeq;
      soundChainKey = chainSoundKey();
      return;
    }
    if (soundConnectedHumans !== null &&
        connectedHumans > soundConnectedHumans &&
        state.phase !== "podium")
      playSound("join");
    else if (soundConnectedHumans !== null &&
             connectedHumans < soundConnectedHumans)
      playSound("leave");
    /* Palabra nueva en modo equipos: el acierto suena en todos
       los dispositivos al cambiar la secuencia. */
    if (state.mode === "teams" && state.phase === "drawing" &&
        soundWordSeq !== null && state.wordSeq !== soundWordSeq &&
        state.lastResult) {
      if (state.lastResult.status === "hit") {
        playSound("teamCorrect");
        playSound("points", { delay: 0.28 });
        if (state.lastResult.team === myTeam()) confettiBurst(45);
      } else if (state.lastResult.status === "pass" &&
                 Date.now() - passSoundAt > 1500) {
        playSound("pass");
      }
    }
    if (state.mode === "telefono" &&
        chainSoundKey() !== soundChainKey && soundChainKey) {
      if (state.phase === "chainWrite" || state.phase === "chainDraw") {
        if (soundPhase === "lobby" || soundPhase === "chainReveal") {
          duckMusic();
          playSound("start");
        } else playSound(state.phase === "chainDraw" ? "drawStart" : "nextTurn");
      } else if (state.phase === "chainReveal") {
        if (state.chainFinished) {
          duckMusic();
          playSound("podium");
          confettiBurst(150);
        } else if (soundPhase !== "chainReveal") {
          duckMusic();
          playSound("correct");
          confettiBurst(80);
        } else {
          playSound("gallery");
          if (state.chainReveal && state.chainReveal.step === 0)
            confettiBurst(35);
        }
      }
    }
    if (state.phase !== soundPhase) {
      if (state.phase === "ready" || state.phase === "roll") {
        playSound("teamTurn");
        announceTeamTurn();
      } else if (state.phase === "rolling") {
        playSound("dice");
      } else if (state.phase === "moving") {
        playSound("diceLand");
      } else if (state.phase === "choosing") {
        if (soundPhase === "lobby" || soundPhase === "podium") {
          duckMusic();
          playSound("start");
          if (state.drawerId === me.id)
            playSound("turn", { delay: 0.85 });
        } else if (state.round > soundRound) {
          playSound("roundStart");
          if (state.drawerId === me.id)
            playSound("turn", { delay: 0.55 });
        } else {
          playSound(state.drawerId === me.id ? "turn" : "nextTurn");
        }
      } else if (state.phase === "drawing") {
        playSound("drawStart");
      } else if (state.phase === "reveal") {
        if (state.mode === "teams") {
          duckMusic();
          playSound("timeUp");
          playSound("points", { delay: 0.95 });
          var tt = state.teams && state.teams[state.activeTeam];
          announce(tt && tt.turnHits >= 3
            ? "tiempo-equipos-grande" : "tiempo-equipos",
            { urgent: true });
          if (tt && tt.turnHits >= 3) confettiBurst(80);
        } else if (state.mode === "sixty") {
          if (state.challengeSuccess) {
            duckMusic();
            playSound("correct");
            confettiBurst(70);
            announce((state.teams && state.teams[state.activeTeam] &&
              state.teams[state.activeTeam].position >= boardLength()
              ? "meta-" : "correcto-") + teamSlug(state.activeTeam),
              { urgent: true });
          } else {
            playSound("timeUp");
            announce(state.failReason === "time"
              ? "fallo-tiempo" : "fallo-pasar", { urgent: true });
          }
        } else if (state.winnerId) {
          duckMusic();
          playSound("correct");
          playSound("points", { delay: 0.62 });
          confettiBurst(90);
        } else {
          playSound("timeout");
        }
      } else if (state.phase === "podium") {
        duckMusic();
        playSound("podium");
        confettiBurst(160);
        if (isTeamMode() && state.teams && state.teams.length) {
          var ranked = rankedTeams();
          if (ranked.length)
            announce("ganador-" + teamSlug(ranked[0].id),
              { urgent: true });
        }
      }
    } else if (state.phase === "choosing" &&
               state.turnId !== soundTurnId) {
      playSound(state.drawerId === me.id ? "turn" : "nextTurn");
    }
    if (!soundAwaiting && state.awaitingWinner &&
        state.drawerId !== me.id)
      playSound("suspense");
    if (soundAwaiting && !state.awaitingWinner &&
        state.phase === "drawing" && state.drawerId !== me.id)
      playSound("back");
    soundPhase = state.phase;
    soundTurnId = state.turnId;
    soundRound = state.round;
    soundAwaiting = !!state.awaitingWinner;
    soundConnectedHumans = connectedHumans;
    soundActiveTeam = state.activeTeam;
    soundWordSeq = state.wordSeq;
    soundChainKey = chainSoundKey();
  }
  function myTeam() {
    var mePlayer = state && playerById(me.id);
    return mePlayer && typeof mePlayer.team === "number"
      ? mePlayer.team : -1;
  }
  function rankedTeams() {
    if (!state || !state.teams) return [];
    return state.teams.slice().sort(function (a, b) {
      if (state.mode === "sixty")
        return b.position - a.position || b.hits - a.hits ||
          (b.speed || 0) - (a.speed || 0) || a.id - b.id;
      return b.score - a.score || b.hits - a.hits ||
        (b.speed || 0) - (a.speed || 0) || a.id - b.id;
    });
  }
  /* Anuncio de turno: equipo, quién actúa y, en 60 segundos, la
     categoría de la casilla. Solo suena en el anfitrión. */
  function announceTeamTurn() {
    if (!isTeamMode()) return;
    var slug = teamSlug(state.activeTeam);
    if (state.mode === "sixty" && state.phase === "roll") {
      announce(state.chain ? "otra-vez-" + slug : "dado-turno-" + slug);
    } else if (state.mode === "sixty" && state.phase === "ready") {
      var cat = CATEGORIES[state.category] || CATEGORIES.dibujo;
      announce(cat.voice);
    } else if (state.mode === "teams") {
      announce("turno-equipo-" + slug);
    }
  }

  /* ---------- Avisos ---------- */
  var toastTimer = null;
  function toast(text) {
    var el = $("toast");
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3600);
  }

  /* ---------- Confeti y números que cuentan ---------- */
  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var confettiParts = [], confettiRaf = null, confettiLast = 0;
  function confettiBurst(count) {
    if (reducedMotion) return;
    var canvas = $("confetti");
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    var colors = ["#ffd23f", "#ff4757", "#2ed573", "#3fa9f5",
                  "#fd79a8", "#ffffff", "#a55eea"];
    for (var i = 0; i < count; i++) {
      confettiParts.push({
        x: rand(0.08, 0.92) * canvas.width,
        y: -30 - rand(0, canvas.height * 0.35),
        vx: rand(-55, 55) * dpr,
        vy: rand(70, 230) * dpr,
        w: rand(6, 11) * dpr, h: rand(8, 16) * dpr,
        rot: rand(0, Math.PI * 2), vr: rand(-7, 7),
        sway: rand(0, Math.PI * 2),
        color: colors[i % colors.length],
        circle: Math.random() < 0.3
      });
    }
    if (!confettiRaf) {
      confettiLast = performance.now();
      confettiRaf = requestAnimationFrame(confettiLoop);
    }
  }
  function confettiLoop(now) {
    var canvas = $("confetti");
    var ctx = canvas.getContext("2d");
    var dt = Math.min(0.05, (now - confettiLast) / 1000);
    confettiLast = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    confettiParts = confettiParts.filter(function (p) {
      p.vy = Math.min(p.vy + 340 * dt, 330 * (window.devicePixelRatio || 1));
      p.sway += dt * 3.2;
      p.x += (p.vx + Math.sin(p.sway) * 46) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.y > canvas.height + 40) return false;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.circle) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.sway)),
                     p.w, p.h * Math.abs(Math.cos(p.sway)) + 1);
      }
      ctx.restore();
      return true;
    });
    if (confettiParts.length) {
      confettiRaf = requestAnimationFrame(confettiLoop);
    } else {
      confettiRaf = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  /* Los puntos suben contando, como en los concursos. */
  function countUp(el) {
    var target = Number(el.getAttribute("data-count")) || 0;
    var prefix = el.getAttribute("data-prefix") || "";
    if (reducedMotion || !target) {
      el.textContent = prefix + fmtPoints(target);
      return;
    }
    var start = performance.now(), dur = 700;
    function frame(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + fmtPoints(target * eased);
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Estado público ---------- */
  function publicState() {
    return {
      phase: state.phase,
      mode: host.settings.mode,
      teamCount: host.settings.teamCount,
      teams: state.teams,
      activeTeam: state.activeTeam,
      category: state.category,
      dice: state.dice,
      moveFrom: state.moveFrom || 0,
      moveTo: state.moveTo || 0,
      wordSeq: host.wordSeq,
      lastResult: state.lastResult,
      turnWords: state.phase === "reveal" ? host.turnWords : [],
      challengeSuccess: state.challengeSuccess,
      failReason: state.failReason || null,
      chain: !!state.chain,
      players: state.players.map(function (p) {
        return { id: p.id, name: p.name, color: p.color, face: p.face,
                 score: p.score, hits: p.hits || 0, speed: p.speed || 0,
                 delta: p.delta, isBot: !!p.isBot, connected: p.connected,
                 guessed: !!p.guessed, done: !!p.done,
                 team: typeof p.team === "number" ? p.team : -1 };
      }),
      drawerId: state.drawerId,
      round: state.round,
      rounds: host.settings.rounds,
      duration: effectiveDuration(),
      pattern: [],
      wordLength: 0,
      difficulty: state.difficulty,
      basePoints: state.basePoints,
      winnerId: state.winnerId,
      awaitingWinner: !!host.pending,
      pendingPoints: host.pending ? host.pending.points : 0,
      pendingDrawerPoints: host.pending ? host.pending.drawerPoints : 0,
      pendingBase: host.pending ? host.pending.base : 0,
      pendingTimeBonus: host.pending ? host.pending.timeBonus : 0,
      pendingRemainingMs: host.pending ? host.pending.remainingMs : 0,
      revealWord: state.phase === "reveal" || state.phase === "podium"
        ? state.revealWord : "",
      revealBase: state.phase === "reveal" ? state.revealBase || 0 : 0,
      revealTimeBonus: state.phase === "reveal"
        ? state.revealTimeBonus || 0 : 0,
      turnId: host.turnId,
      chainStep: state.chainStep || 0,
      chainSteps: state.chainSteps || 0,
      chainOrder: state.chainOrder || [],
      chainReveal: state.chainReveal || null,
      chainFinished: !!state.chainFinished,
      chainCompleted: state.chainCompleted || [],
      diceBoost: !!state.diceBoost,
      turnInRound: state.turnInRound || 0,
      turnsInRound: state.turnsInRound || 0,
      nextDrawerId: state.nextDrawerId || null,
      passLockMs: host.settings.mode === "teams" &&
          state.phase === "drawing"
        ? Math.max(0, TEAM_PASS_LOCK_MS - (Date.now() - host.lastWordAt)) : 0,
      pendingPickLeftMs: host.pending
        ? Math.max(0, PENDING_SECONDS * 1000 -
            (Date.now() - host.pending.since)) : 0,
      timeLeft: host.pending
        ? Math.max(0, PENDING_SECONDS -
            (Date.now() - host.pending.since) / 1000)
        : Math.max(0, (host.phaseEndsAt - Date.now()) / 1000),
      phaseDuration: state.phaseDuration
    };
  }
  function broadcastState() {
    if (role !== "host") return;
    state.turnId = host.turnId;
    state.mode = host.settings.mode;
    state.teamCount = host.settings.teamCount;
    state.wordSeq = host.wordSeq;
    state.turnWords = state.phase === "reveal" ? host.turnWords : [];
    state.rounds = host.settings.rounds;
    state.duration = effectiveDuration();
    state.awaitingWinner = !!host.pending;
    state.pendingPoints = host.pending ? host.pending.points : 0;
    state.pendingDrawerPoints = host.pending ? host.pending.drawerPoints : 0;
    state.pendingBase = host.pending ? host.pending.base : 0;
    state.pendingTimeBonus = host.pending ? host.pending.timeBonus : 0;
    state.pendingRemainingMs = host.pending ? host.pending.remainingMs : 0;
    state.passLockMs = host.settings.mode === "teams" &&
        state.phase === "drawing"
      ? Math.max(0, TEAM_PASS_LOCK_MS - (Date.now() - host.lastWordAt)) : 0;
    state.pendingPickLeftMs = host.pending
      ? Math.max(0, PENDING_SECONDS * 1000 -
          (Date.now() - host.pending.since)) : 0;
    passUnlockAt = Date.now() + state.passLockMs;
    deadline = host.pending
      ? host.pending.since + PENDING_SECONDS * 1000
      : host.phaseEndsAt;
    render();
    if (transport) {
      host.lastStateSent = Date.now();
      transport.publishPublic({ t: "state", state: publicState() });
    }
  }
  function playerById(id) {
    return state.players.filter(function (p) { return p.id === id; })[0] || null;
  }
  function drawer() { return playerById(state.drawerId); }
  function resetInk() {
    if (!host) return;
    host.inkPoints = 0; host.inkStrokes = 0;
    host.lastInkAt = 0; host.inkStrokeIds = {};
  }
  function noteInk(action) {
    if (role !== "host" || !host || !action) return;
    if (action.k === "clear") { resetInk(); return; }
    if (action.k === "f") {
      host.inkPoints += 90; host.inkStrokes++;
      host.lastInkAt = Date.now(); return;
    }
    if (action.k === "g") {
      host.inkPoints += 60; host.inkStrokes++;
      host.lastInkAt = Date.now(); return;
    }
    if (action.k !== "s") return;
    host.inkPoints += (action.pts || []).length;
    if (action.id && !host.inkStrokeIds[action.id]) {
      host.inkStrokeIds[action.id] = true;
      host.inkStrokes++;
    }
    host.lastInkAt = Date.now();
  }

  function blankState() {
    return { phase: "lobby", mode: "classic", teamCount: 4,
             teams: freshTeams(4), activeTeam: 0, category: null,
             dice: 0, moveFrom: 0, moveTo: 0,
             wordSeq: 0, lastResult: null, turnWords: [],
             challengeSuccess: null,
             players: [], drawerId: null, round: 1, rounds: 2,
             duration: 70, pattern: [], wordLength: 0,
             difficulty: null, basePoints: 0, winnerId: null,
             awaitingWinner: false, pendingPoints: 0,
             pendingDrawerPoints: 0, pendingBase: 0,
             pendingTimeBonus: 0, pendingRemainingMs: 0,
             revealWord: "", revealBase: 0, revealTimeBonus: 0,
             chainStep: 0, chainSteps: 0, chainOrder: [],
             chainReveal: null, chainFinished: false,
             chainCompleted: [],
             diceBoost: false,
             turnInRound: 0, turnsInRound: 0, nextDrawerId: null,
             passLockMs: 0, pendingPickLeftMs: 0,
             phaseDuration: 0, turnId: 0 };
  }

  /* ---------- Equipos: reparto y equilibrio ---------- */
  function teamMembers(teamId) {
    return state.players.filter(function (p) { return p.team === teamId; });
  }
  function playableMembers(teamId) {
    return teamMembers(teamId).filter(function (p) {
      return p.connected || p.isBot;
    });
  }
  /* El equipo activo con menos gente, para repartir al entrar. */
  function smallestTeam() {
    var best = 0, bestCount = Infinity;
    for (var i = 0; i < host.settings.teamCount; i++) {
      var n = teamMembers(i).length;
      if (n < bestCount) { bestCount = n; best = i; }
    }
    return best;
  }
  function ensureTeams() {
    if (!state.teams || state.teams.length !== host.settings.teamCount)
      state.teams = freshTeams(host.settings.teamCount);
    state.players.forEach(function (p) {
      if (typeof p.team !== "number" || p.team < 0 ||
          p.team >= host.settings.teamCount)
        p.team = smallestTeam();
    });
  }
  /* Reparte a todo el mundo por turnos para equilibrar números. */
  function balanceTeams() {
    ensureTeams();
    var order = shuffle(state.players.slice());
    order.forEach(function (p, i) {
      p.team = i % host.settings.teamCount;
    });
  }
  function movePlayerToTeam(playerId, teamId) {
    if (role !== "host" || state.phase !== "lobby") return;
    var p = playerById(playerId);
    if (!p || teamId < 0 || teamId >= host.settings.teamCount) return;
    p.team = teamId;
    playSound("select", { step: teamId });
    broadcastState();
  }
  /* ¿Se puede empezar? Devuelve "" o el motivo en cristiano. */
  function startProblem() {
    var mode = host.settings.mode;
    if (mode === "telefono")
      return state.players.filter(function (p) {
          return p.connected || p.isBot;
        }).length < 2
        ? "Añade bots o espera a alguien más" : "";
    if (mode === "classic")
      return state.players.length < 2
        ? "Añade bots o espera a alguien más" : "";
    ensureTeams();
    for (var i = 0; i < host.settings.teamCount; i++) {
      var n = playableMembers(i).length;
      if (n < 2)
        return "Al equipo " + teamInfo(i).name + " le falta gente (mínimo 2)";
    }
    return "";
  }

  /* ============================================================
     ANFITRIÓN: motor de partida
     ============================================================ */
  function createRoom(withBots) {
    role = "host";
    host = freshHost();
    preloadVoiceForMode();
    roomCode = net.makeCode();
    state = blankState();
    state.players = [{ id: me.id, name: me.name,
              color: me.color, face: me.face, score: 0, delta: 0,
              hits: 0, speed: 0, isBot: false, team: 0,
              connected: true, guessed: false }];
    myPrivate = {};
    resetGallery();
    resetChainLocal();
    resetSoundBaseline();
    soundPhase = "lobby";
    soundTurnId = 0;
    soundRound = 1;
    soundConnectedHumans = 1;
    prevPhase = null;
    board.reset();
    transport = net.createTransport({
      code: roomCode, isHost: true, playerId: me.id,
      onMessage: onGuestMessage,
      onStatus: onTransportStatus
    });
    host.heartbeatTimer = setInterval(hostHeartbeat, 2500);
    host.tickTimer = setInterval(hostTick, 250);
    hostHeartbeat();
    if (withBots) {
      for (var i = 0; i < 6; i++) addBot();
      startGame(me.id);
      toast("Sala " + net.formatCode(roomCode) + ": comparte el código");
    } else {
      showScreen("lobby");
      broadcastState();
    }
  }

  function hostHeartbeat() {
    if (!transport || role !== "host") return;
    transport.publicKey().then(function (pub) {
      if (transport && role === "host")
        transport.publishPublic({ t: "hostHello", pub: pub });
    });
    /* Resincronización periódica por si algún mensaje se perdió. */
    if (Date.now() - host.lastStateSent > 4000) broadcastState();
    /* Reenvía la información privada a quien dibuja. */
    var d = drawer();
    if (d && !d.isBot && d.id !== me.id && transport) {
      if (state.phase === "choosing")
        transport.sendTo(d.id, { t: "choices", choices: host.choices,
          tiers: host.choiceTiers, turnId: host.turnId });
      else if (state.phase === "drawing")
        transport.sendTo(d.id, { t: "yourWord", word: host.word, turnId: host.turnId });
    }
  }

  function addBot() {
    if (state.players.length >= MAX_PLAYERS) return false;
    var used = state.players.map(function (p) { return p.name; });
    var name = BOT_NAMES.filter(function (n) { return used.indexOf(n) < 0; })[0]
      || ("Bot " + (state.players.length + 1));
    /* Cada bot con su avatar, sin repetir si quedan libres. */
    var usedFaces = state.players.map(function (p) { return p.face; });
    var face = 0;
    while (face < FACES.length && usedFaces.indexOf(face) >= 0) face++;
    if (face >= FACES.length) face = state.players.length % FACES.length;
    var bot = { id: "bot-" + net.randomId(8), name: name,
      color: FACES[face].bg, face: face,
      score: 0, delta: 0, hits: 0, speed: 0, isBot: true, team: 0,
      connected: true, guessed: false,
      skill: rand(0.35, 0.85) };
    bot.team = smallestTeam();
    state.players.push(bot);
    return true;
  }
  function removeBot() {
    for (var i = state.players.length - 1; i >= 0; i--) {
      if (state.players[i].isBot) { state.players.splice(i, 1); return true; }
    }
    return false;
  }
  function botCount() {
    return state.players.filter(function (p) { return p.isBot; }).length;
  }

  /* Mazo barajado sin reposición: cada bolsa de palabras (general,
     de bots y cada categoría de 60 segundos) se baraja al empezar
     la partida y se va gastando carta a carta. Una palabra usada
     no vuelve a salir en ningún modo ni categoría hasta que su
     mazo se agota entero; solo entonces se rebaraja, evitando que
     la primera del nuevo mazo sea la última del anterior. La clave
     ignora el artículo, para que «un gato» y «gato» cuenten como
     la misma carta. */
  function wordKey(word) {
    return words.normalize(word).replace(/^(un|una|el|la|los|las) /, "");
  }
  function markUsed(word) { host.usedWords[wordKey(word)] = true; }
  function deckFor(key, pool) {
    if (!host.decks[key]) {
      var seen = {}, uniq = [];
      pool.forEach(function (w) {
        var k = wordKey(w);
        if (k && !seen[k]) { seen[k] = true; uniq.push(w); }
      });
      host.decks[key] = shuffle(uniq);
    }
    return host.decks[key];
  }
  function drawFromDeck(key, pool, tier, exclude) {
    var deck = deckFor(key, pool);
    function take(matchTier) {
      for (var i = 0; i < deck.length; i++) {
        var word = deck[i], k = wordKey(word);
        if (host.usedWords[k] || (exclude && exclude[k])) continue;
        if (matchTier && words.difficulty(word) !== tier) continue;
        deck.splice(i, 1);
        markUsed(word);
        host.lastWordKey = k;
        return word;
      }
      return null;
    }
    var wantTier = tier !== null && tier !== undefined;
    var word = take(wantTier) || (wantTier ? take(false) : null);
    if (word) return word;
    /* Mazo agotado: nuevo ciclo barajado, sin repetir la última. */
    delete host.decks[key];
    pool.forEach(function (w) { delete host.usedWords[wordKey(w)]; });
    if (host.lastWordKey) host.usedWords[host.lastWordKey] = true;
    deck = deckFor(key, pool);
    word = take(wantTier) || take(false);
    if (!word && deck.length) {
      word = deck.splice(0, 1)[0];
      markUsed(word);
      host.lastWordKey = wordKey(word);
    }
    return word;
  }
  /* Las opciones de un bot que no elige vuelven al fondo del mazo:
     nadie las ha visto. Las de una persona se gastan las tres,
     porque quien dibuja sí las ha visto. */
  function returnToDeck(key, word) {
    if (!key || !host.decks[key]) return;
    delete host.usedWords[wordKey(word)];
    host.decks[key].push(word);
  }

  /* Una palabra de cada dificultad, ordenadas de menos a más puntos. */
  function pickChoices(forBot) {
    var pool = forBot ? words.drawable
      : words.list.concat(host.settings.customWords);
    var key = forBot ? "general:bot" : "general:human";
    host.choiceDeckKey = key;
    var chosen = [], exclude = {};
    [0, 1, 2].forEach(function (tier) {
      var word = drawFromDeck(key, pool, tier, exclude);
      chosen.push(word);
      exclude[wordKey(word)] = true;
    });
    var pairs = chosen.map(function (w) {
      return { word: w, tier: words.difficulty(w) };
    }).sort(function (a, b) { return a.tier - b.tier; });
    return {
      words: pairs.map(function (x) { return x.word; }),
      tiers: pairs.map(function (x) { return x.tier; })
    };
  }

  function startGame(firstDrawerId) {
    var problem = startProblem();
    if (problem) {
      playSound("error");
      toast(host.settings.mode === "classic"
        ? "Hace falta al menos otra persona o un bot para empezar"
        : problem);
      return;
    }
    state.players.forEach(function (p) {
      p.score = 0; p.delta = 0; p.hits = 0; p.speed = 0; p.guessed = false;
      p.done = false;
    });
    resetGallery();
    host.usedWords = {};
    host.decks = {};
    host.lastWordKey = "";
    host.choiceDeckKey = null;
    host.turnWords = [];
    host.pending = null;
    host.correctShout = null;
    state.round = 1;
    state.winnerId = null;
    state.lastResult = null;
    state.challengeSuccess = null;
    state.category = null;
    state.dice = 0;
    ensureTeams();
    state.teams = freshTeams(host.settings.teamCount);
    showScreen("game");
    if (host.settings.mode === "classic") {
      host.order = shuffle(state.players.map(function (p) { return p.id; }));
      if (firstDrawerId) {
        host.order = [firstDrawerId].concat(
          host.order.filter(function (id) { return id !== firstDrawerId; }));
      }
      host.turnIdx = -1;
      nextTurn();
    } else if (host.settings.mode === "telefono") {
      startChainGame();
    } else {
      /* Los equipos juegan en orden de colores, ronda a ronda en
         el modo equipos y sin fin en 60 segundos hasta la meta. */
      host.teamOrder = state.teams.map(function (t) { return t.id; });
      host.turnIdx = -1;
      if (host.settings.mode === "teams") nextTeamTurn();
      else nextSixtyTurn();
    }
  }

  /* Una palabra suelta para los modos nuevos: dificultad al azar
     (más fáciles que difíciles) y sin repetir en la partida. */
  function pickSingleWord(forBot, category) {
    var pool, key;
    if (category && words.categories && words.categories[category]) {
      pool = (forBot && category === "dibujo")
        ? words.drawable
        : words.categories[category].concat(
            category === "dibujo" || category === "modulacion" ||
              category === "sonido-rima"
              ? host.settings.customWords : []);
      key = category + (forBot && category === "dibujo" ? ":bot" : ":human");
    } else {
      pool = forBot ? words.drawable
        : words.list.concat(host.settings.customWords);
      key = forBot ? "general:bot" : "general:human";
    }
    var r = Math.random();
    var tier = r < 0.45 ? 0 : r < 0.8 ? 1 : 2;
    var word = drawFromDeck(key, pool, tier);
    return { word: word, tier: words.difficulty(word) };
  }
  function sendWordToDrawer() {
    var d = drawer();
    myPrivate = d && d.id === me.id ? { word: host.word } : {};
    if (d && !d.isBot && d.id !== me.id && transport)
      transport.sendTo(d.id, { t: "yourWord", word: host.word,
        turnId: host.turnId, wordSeq: host.wordSeq });
  }
  function setupBotGuessers() {
    host.botGuess = {};
    state.players.forEach(function (p) {
      if (!p.isBot || p.id === state.drawerId) return;
      if (isTeamMode() && p.team !== state.activeTeam) return;
      host.botGuess[p.id] = {
        nextAt: Date.now() + (host.settings.mode === "teams"
          ? rand(4200, 9000)
          : rand(6000, 12000)) - (p.skill || 0.5) * 2200
      };
    });
  }
  /* ¿Puede esta persona empezar el turno o tirar el dado por el
     equipo en juego? Cualquiera de su equipo. */
  function canActForTeam(playerId) {
    if (!isTeamMode()) return false;
    var p = playerById(playerId);
    return !!p && !p.isBot && p.team === state.activeTeam &&
      (p.connected || p.id === me.id);
  }
  /* «¡ACERTAMOS!» y pasar lo toca quien
     dibuja o actúa en ese turno, no sus compañeros. Único respaldo: si
     quien actúa es un bot, un compañero humano del equipo en
     juego puede pulsar para que el turno no se atasque. */
  function canPressTeamButtons(playerId) {
    if (!canActForTeam(playerId)) return false;
    var d = drawer();
    return !!d && (d.isBot || d.id === playerId);
  }

  function nextTurn() {
    stopBotDrawing();
    host.turnIdx++;
    while (host.turnIdx < host.order.length) {
      var p = playerById(host.order[host.turnIdx]);
      if (p && (p.connected || p.isBot)) break;
      host.turnIdx++;
    }
    if (host.turnIdx >= host.order.length) {
      state.round++;
      if (state.round > host.settings.rounds) { showPodium(); return; }
      host.order = shuffle(state.players
        .filter(function (p) { return p.connected || p.isBot; })
        .map(function (p) { return p.id; }));
      host.turnIdx = -1;
      nextTurn();
      return;
    }
    var d = playerById(host.order[host.turnIdx]);
    state.turnInRound = host.turnIdx + 1;
    state.turnsInRound = host.order.length;
    state.nextDrawerId = null;
    for (var ni = host.turnIdx + 1; ni < host.order.length; ni++) {
      var np = playerById(host.order[ni]);
      if (np && (np.connected || np.isBot)) { state.nextDrawerId = np.id; break; }
    }
    resetInk();
    host.turnId++;
    state.drawerId = d.id;
    state.phase = "choosing";
    state.phaseDuration = CHOOSE_SECONDS;
    state.pattern = [];
    state.wordLength = 0;
    state.difficulty = null;
    state.basePoints = 0;
    state.winnerId = null;
    state.revealWord = "";
    state.revealBase = 0;
    state.revealTimeBonus = 0;
    host.word = "";
    host.pending = null;
    host.correctShout = null;
    var picked = pickChoices(d.isBot);
    host.choices = picked.words;
    host.choiceTiers = picked.tiers;
    host.phaseEndsAt = Date.now() + CHOOSE_SECONDS * 1000;
    host.chooseAt = d.isBot ? Date.now() + 1600 : 0;
    host.drawerGoneSince = 0;
    state.players.forEach(function (p) { p.guessed = false; p.delta = 0; });
    board.reset();
    correctAttention = false;
    myPrivate = d.id === me.id
      ? { choices: host.choices.slice(), tiers: host.choiceTiers.slice() } : {};
    if (!d.isBot && d.id !== me.id && transport)
      transport.sendTo(d.id, { t: "choices", choices: host.choices,
          tiers: host.choiceTiers, turnId: host.turnId });
    broadcastState();
  }

  function chooseWord(playerId, index) {
    if (host.settings.mode !== "classic") return;
    if (state.phase !== "choosing" || state.drawerId !== playerId) return;
    var word = host.choices[index] || host.choices[0];
    if (!word) return;
    var tier = host.choiceTiers[index] !== undefined
      ? host.choiceTiers[index] : words.difficulty(word);
    host.word = word;
    state.difficulty = tier;
    state.basePoints = DIFFICULTIES[tier].points *
      roundMultiplier(state.round);
    state.winnerId = null;
    host.pending = null;
    host.correctShout = null;
    markUsed(word);
    state.phase = "drawing";
    state.phaseDuration = effectiveDuration();
    host.phaseEndsAt = Date.now() + effectiveDuration() * 1000;
    host.lastWordAt = Date.now();
    resetInk();
    /* Sin pistas de letras: ni huecos ni letras que se revelen.
       Quien adivina solo ve el dibujo. */
    state.wordLength = 0;
    state.pattern = [];
    var d = drawer();
    if (d && d.isBot)
      host.choices.forEach(function (w) {
        if (w !== word) returnToDeck(host.choiceDeckKey, w);
      });
    myPrivate = d.id === me.id ? { word: word } : {};
    if (!d.isBot && d.id !== me.id && transport)
      transport.sendTo(d.id, { t: "yourWord", word: word, turnId: host.turnId });
    /* Los bots se preparan para adivinar. */
    host.botGuess = {};
    state.players.forEach(function (p) {
      if (p.isBot && p.id !== state.drawerId) {
        host.botGuess[p.id] = {
          nextAt: Date.now() + rand(6000, 13000) - (p.skill || 0.5) * 3000
        };
      }
    });
    if (d.isBot) startBotDrawing(word);
    broadcastState();
  }

  /* ============================================================
     MODO POR EQUIPOS
     Un equipo dibuja contra el reloj: palabra tras palabra con
     «¡ACERTAMOS!» o «Pasar palabra» (sin penalización tras darle
     unos segundos a cada palabra). Misma puntuación
     que el clásico (10/20/30, el doble desde la segunda ronda,
     más bonus de 1 a 9 por lo rápido que salga esa palabra). Al
     acabarse el tiempo, resumen del turno y siguiente equipo.
     ============================================================ */
  function nextTeamTurn() {
    stopBotDrawing();
    var guard = 0;
    do {
      host.turnIdx++;
      if (host.turnIdx >= host.teamOrder.length) {
        state.round++;
        if (state.round > host.settings.rounds) { showPodium(); return; }
        host.turnIdx = 0;
      }
      guard++;
    } while (playableMembers(host.teamOrder[host.turnIdx]).length < 1 &&
             guard <= host.teamOrder.length * (host.settings.rounds + 1));
    if (playableMembers(host.teamOrder[host.turnIdx]).length < 1) {
      showPodium();
      return;
    }
    state.activeTeam = host.teamOrder[host.turnIdx];
    var team = state.teams[state.activeTeam];
    var members = playableMembers(state.activeTeam);
    var d = members[team.drawerIdx % members.length];
    team.drawerIdx++;
    team.turnPoints = 0;
    team.turnHits = 0;
    team.turnPassed = 0;
    host.turnWords = [];
    host.turnId++;
    state.drawerId = d.id;
    state.phase = "ready";
    state.phaseDuration = READY_SECONDS;
    host.phaseEndsAt = Date.now() + READY_SECONDS * 1000;
    host.readyAt = Date.now();
    host.word = "";
    host.pending = null;
    host.correctShout = null;
    state.winnerId = null;
    state.revealWord = "";
    state.lastResult = null;
    state.challengeSuccess = null;
    state.players.forEach(function (p) { p.guessed = false; p.delta = 0; });
    board.reset();
    correctAttention = false;
    myPrivate = {};
    broadcastState();
  }

  function startTeamDrawing(playerId) {
    if (state.phase !== "ready" || host.settings.mode !== "teams") return;
    if (playerId && !canActForTeam(playerId)) return;
    state.phase = "drawing";
    state.phaseDuration = effectiveDuration();
    host.phaseEndsAt = Date.now() + effectiveDuration() * 1000;
    assignTeamWord();
    broadcastState();
  }

  function assignTeamWord() {
    stopBotDrawing();
    var d = drawer();
    var picked = pickSingleWord(d && d.isBot, null);
    host.word = picked.word;
    state.difficulty = picked.tier;
    state.basePoints = DIFFICULTIES[picked.tier].points *
      roundMultiplier(state.round);
    markUsed(picked.word);
    host.wordSeq++;
    host.lastWordAt = Date.now();
    host.correctShout = null;
    correctAttention = false;
    resetInk();
    board.reset();
    sendWordToDrawer();
    setupBotGuessers();
    if (d && d.isBot) startBotDrawing(picked.word);
  }

  /* Acierto o pasada: guarda el dibujo para el pase final y sale
     la siguiente palabra sin parar el reloj. Pasar no resta ni
     tiene límite mientras quede tiempo; solo quien dibuja puede
     hacerlo (o un compañero humano si dibuja un bot). */
  function teamWordDone(status, playerId, seq) {
    if (state.phase !== "drawing" || host.settings.mode !== "teams")
      return false;
    if (status !== "hit" && status !== "pass") return false;
    if (playerId && !canPressTeamButtons(playerId)) return false;
    if (typeof seq === "number" && seq !== host.wordSeq) return false;
    /* Candado anti doble toque y anti-pesca: acertar vale casi
       al instante, pero pasar exige darle unos segundos a la
       palabra. Sin esto, saltar las difíciles hasta que salga
       una fácil salía rentable. Pasar sigue sin restar puntos. */
    if (Date.now() - host.lastWordAt < 450) return false;
    if (status === "pass" &&
        Date.now() - host.lastWordAt < TEAM_PASS_LOCK_MS) return false;
    var team = state.teams[state.activeTeam];
    var points = 0;
    if (status === "hit") {
      var score = scoreTeamNow();
      points = score.guesserPoints;
      team.score += points;
      team.hits++;
      team.turnHits++;
      team.turnPoints += points;
      team.speed = (team.speed || 0) + score.speed;
      var d = drawer();
      if (d) { d.hits = (d.hits || 0) + 1; }
    } else {
      team.passed = (team.passed || 0) + 1;
      team.turnPassed = (team.turnPassed || 0) + 1;
    }
    host.turnWords.push({ word: host.word, status: status, points: points });
    state.lastResult = { seq: host.wordSeq, word: host.word,
      status: status, points: points, team: state.activeTeam,
      drawerId: state.drawerId };
    captureWordDrawing(host.word, drawer(),
      status === "hit" ? "Equipo " + teamInfo(state.activeTeam).name : "");
    if (transport)
      transport.publishPublic({ t: "wordDone",
        result: state.lastResult,
        drawerName: drawer() ? drawer().name : "—",
        drawerFace: drawer() ? drawer().face : 0,
        actions: compactActions(board.getActions(), 14) });
    if (Date.now() >= host.phaseEndsAt) { endTeamTurn(); return true; }
    assignTeamWord();
    broadcastState();
    return true;
  }

  function endTeamTurn() {
    if (state.phase !== "drawing") return;
    stopBotDrawing();
    /* La palabra que quedó a medias también cuenta en el resumen. */
    var already = host.turnWords.some(function (w) {
      return w.word === host.word;
    });
    if (host.word && !already) {
      host.turnWords.push({ word: host.word, status: "time", points: 0 });
      captureWordDrawing(host.word, drawer(),
        "Equipo " + teamInfo(state.activeTeam).name);
      if (transport)
        transport.publishPublic({ t: "wordDone",
          result: { seq: host.wordSeq, word: host.word, status: "time",
                    points: 0, team: state.activeTeam,
                    drawerId: state.drawerId },
          drawerName: drawer() ? drawer().name : "—",
          drawerFace: drawer() ? drawer().face : 0,
          actions: compactActions(board.getActions(), 14) });
    }
    host.pending = null;
    host.correctShout = null;
    state.phase = "reveal";
    state.phaseDuration = 6;
    state.revealWord = "";
    host.phaseEndsAt = Date.now() + 6000;
    broadcastState();
  }

  /* ============================================================
     MODO 60 SEGUNDOS
     Parejas por un tablero: dado, casilla con categoría (dibujo,
     mímica, modulación, sonido/rima) y prueba contra el reloj. Si
     aciertan, siguen tirando; si no, pasa la siguiente pareja.
     Gana quien llega a la meta y acierta su prueba final.
     ============================================================ */
  function nextPerformer(teamId) {
    var members = playableMembers(teamId);
    if (!members.length) return null;
    var team = state.teams[teamId];
    return members[team.drawerIdx % members.length];
  }
  function setupRollPhase(chain) {
    var team = state.teams[state.activeTeam];
    var performer = nextPerformer(state.activeTeam);
    if (!performer) { nextSixtyTurn(); return; }
    host.turnId++;
    state.drawerId = performer.id;
    state.phase = "roll";
    state.phaseDuration = ROLL_SECONDS;
    host.phaseEndsAt = Date.now() + ROLL_SECONDS * 1000;
    state.diceBoost = false;
    host.readyAt = Date.now();
    state.dice = 0;
    state.category = null;
    state.challengeSuccess = null;
    state.chain = !!chain;
    state.moveFrom = team.position;
    state.moveTo = team.position;
    state.revealWord = "";
    host.word = "";
    host.pending = null;
    host.correctShout = null;
    board.reset();
    correctAttention = false;
    myPrivate = {};
    broadcastState();
  }
  function nextSixtyTurn() {
    stopBotDrawing();
    var guard = 0;
    do {
      host.turnIdx++;
      if (host.turnIdx >= host.teamOrder.length) {
        host.turnIdx = 0;
        /* Todas las parejas han jugado: empieza otra vuelta. La
           primera llamada de la partida viene con turnIdx -1 y
           no cuenta como vuelta nueva. */
        if (state.phase !== "lobby") state.round = (state.round || 1) + 1;
      }
      guard++;
    } while (playableMembers(host.teamOrder[host.turnIdx]).length < 1 &&
             guard <= host.teamOrder.length);
    if (playableMembers(host.teamOrder[host.turnIdx]).length < 1) {
      showPodium();
      return;
    }
    state.activeTeam = host.teamOrder[host.turnIdx];
    setupRollPhase(false);
  }
  function rollDice(playerId) {
    if (state.phase !== "roll" || host.settings.mode !== "sixty") return;
    if (playerId && !canActForTeam(playerId)) return;
    var rolled = 1 + Math.floor(Math.random() * 6);
    var leader = Math.max.apply(null, state.teams.map(function (t) {
      return t.position || 0;
    }));
    /* Remontada: quien va muy por detrás suma 1 al dado. Solo
       cuando la distancia ya supera una tirada buena, para que
       la partida no se decida en la primera cadena de aciertos. */
    state.diceBoost = leader - state.teams[state.activeTeam].position >= 9 &&
      rolled < 6;
    state.dice = rolled + (state.diceBoost ? 1 : 0);
    state.phase = "rolling";
    state.phaseDuration = 0.95;
    host.phaseEndsAt = Date.now() + 950;
    broadcastState();
  }
  /* El dado cae y la ficha se ve avanzar casilla a casilla
     (fase «moving», unos 0,43 s por casilla) antes de presentar
     la prueba. La posición oficial ya es la destino; cada
     dispositivo anima el recorrido desde moveFrom. */
  var MOVE_STEP_MS = 430;
  function landDice() {
    var team = state.teams[state.activeTeam];
    var from = team.position;
    var to = Math.min(boardLength(), from + state.dice);
    team.position = to;
    state.moveFrom = from;
    state.moveTo = to;
    state.category = categoryForSquare(to);
    host.turnId++;
    state.phase = "moving";
    var steps = Math.max(1, to - from);
    state.phaseDuration = (steps * MOVE_STEP_MS + 450) / 1000;
    host.phaseEndsAt = Date.now() + steps * MOVE_STEP_MS + 450;
    announce(to >= boardLength()
      ? ["dado-" + state.dice, "casilla-meta"]
      : "dado-" + state.dice);
    broadcastState();
  }
  function finishMove() {
    state.phase = "ready";
    state.phaseDuration = READY_SECONDS;
    host.phaseEndsAt = Date.now() + READY_SECONDS * 1000;
    host.readyAt = Date.now();
    broadcastState();
  }
  function startSixtyChallenge(playerId) {
    if (state.phase !== "ready" || host.settings.mode !== "sixty") return;
    if (playerId && !canActForTeam(playerId)) return;
    var d = drawer();
    var picked = pickSingleWord(d && d.isBot, state.category);
    host.word = picked.word;
    state.difficulty = picked.tier;
    state.basePoints = DIFFICULTIES[picked.tier].points;
    markUsed(picked.word);
    host.wordSeq++;
    host.lastWordAt = Date.now();
    host.correctShout = null;
    correctAttention = false;
    resetInk();
    state.phase = "drawing";
    state.phaseDuration = effectiveDuration();
    host.phaseEndsAt = Date.now() + effectiveDuration() * 1000;
    board.reset();
    sendWordToDrawer();
    setupBotGuessers();
    host.botResolveAt = 0;
    if (d && d.isBot) {
      if (state.category === "dibujo") startBotDrawing(picked.word);
      else {
        /* Un bot actuando: se resuelve solo según su maña. */
        var catSpan = { imitacion: [12, 42], mimica: [10, 38],
          modulacion: [8, 30], "sonido-rima": [9, 34] }[state.category] ||
          [9, 34];
        host.botResolveAt = Date.now() +
          rand(catSpan[0] * 1000, catSpan[1] * 1000);
      }
    }
    broadcastState();
  }
  function sixtyDone(success, playerId, seq, reason) {
    if (state.phase !== "drawing" || host.settings.mode !== "sixty")
      return false;
    if (playerId && !canPressTeamButtons(playerId)) return false;
    if (typeof seq === "number" && seq !== host.wordSeq) return false;
    if (Date.now() - host.lastWordAt < 450) return false;
    stopBotDrawing();
    var team = state.teams[state.activeTeam];
    state.challengeSuccess = !!success;
    state.failReason = success ? null : (reason || "pass");
    if (success) {
      team.hits++;
      var frac = Math.max(0, Math.min(1,
        (host.phaseEndsAt - Date.now()) / 1000 / effectiveDuration()));
      team.speed = (team.speed || 0) + frac;
    } else {
      team.passed++;
    }
    team.drawerIdx++; /* la próxima prueba actúa el otro de la pareja */
    host.pending = null;
    host.correctShout = null;
    host.botResolveAt = 0;
    state.phase = "reveal";
    state.phaseDuration = 4.5;
    state.revealWord = host.word;
    host.phaseEndsAt = Date.now() + 4500;
    broadcastState();
    return true;
  }
  function afterSixtyReveal() {
    var team = state.teams[state.activeTeam];
    if (state.challengeSuccess && team.position >= boardLength()) {
      showPodium();
    } else if (state.challengeSuccess) {
      setupRollPhase(true); /* siguen tirando */
    } else {
      nextSixtyTurn();
    }
  }

  /* ============================================================
     MODO TELÉFONO ROTO
     Todos a la vez: cada persona tiene un álbum y en cada paso
     trabaja en el de otra. Paso par: escribir (el primero, una
     frase inventada; los demás, qué creen que es el dibujo que
     les ha tocado). Paso impar: dibujar la frase que les ha
     tocado. Tantos pasos como gente, con tope de 9 por álbum
     para que no se alargue aunque la sala sea grande.
     Cada quien solo recibe su paso, cifrado a su dispositivo;
     la cadena entera solo la conoce el anfitrión hasta la
     revelación, donde presenta cada álbum paso a paso, a su
     ritmo y sin reloj, con quién hizo cada uno. Sin puntos ni
     ganador. Quien no entrega a tiempo deja lo que tenga entre
     manos (o un paso automático gracioso) y la cadena sigue;
     los bots escriben, dibujan y reaccionan a su manera.
     ============================================================ */
  var CHAIN_PHRASES = [
    "Un pingüino con sombrero de copa en la playa",
    "Una abuela haciendo surf con su gato",
    "Un robot enamorado de una tostadora",
    "Un elefante intentando esconderse tras un árbol",
    "Una tortuga ganando una carrera de coches",
    "Un pirata buscando tesoro en la bañera",
    "Una gallina conduciendo un autobús",
    "Un astronauta plantando flores en la luna",
    "Un dragón soplando las velas de su cumpleaños",
    "Una sirena tocando la guitarra bajo el mar",
    "Un mono comiendo espaguetis con palillos",
    "Un fantasma asustado de su propia sombra",
    "Una vaca volando con una capa de superhéroe",
    "Un pulpo tocando la batería con ocho baquetas",
    "Una bruja repartiendo pizzas en su escoba",
    "Un cocodrilo cepillándose los dientes",
    "Un canguro con la bolsa llena de helados",
    "Una jirafa jugando al escondite",
    "Un oso pescando con una red de mariposas",
    "Una rana cantando ópera bajo la lluvia",
    "Un caballero luchando contra un molino de viento",
    "Una princesa reparando un cohete",
    "Un vampiro desayunando zumo de naranja",
    "Un zombi haciendo yoga al amanecer",
    "Una araña tejiendo una bufanda gigante",
    "Un tiburón con gafas de sol en la piscina",
    "Una mariposa llevando una maleta enorme",
    "Un caracol llegando tarde a su boda",
    "Una hormiga cargando una sandía entera",
    "Un búho leyendo el periódico al revés",
    "Un zorro vendiendo paraguas en el desierto",
    "Una ballena cantando en la ducha",
    "Un conejo sacando un mago de la chistera",
    "Una oveja contando personas para dormirse",
    "Un pato con botas de agua saltando en charcos",
    "Un león peinándose la melena en el espejo",
    "Una cebra pintándose las rayas de colores",
    "Un hipopótamo bailando ballet",
    "Una ardilla guardando bellotas en un banco",
    "Un murciélago durmiendo en una hamaca",
    "Un flamenco a una pata esperando el autobús",
    "Una medusa con paraguas en una tormenta",
    "Un koala abrazado a un semáforo",
    "Un panda comiendo bambú con cuchillo y tenedor",
    "Una cabra escalando una montaña de libros",
    "Un cerdo bañándose en chocolate",
    "Una serpiente atándose los cordones",
    "Un gorila jugando al ajedrez contra un ratón"
  ];
  var CHAIN_AUTO_GUESSES = [
    "No tengo ni idea, pero seguro que es arte",
    "Algo con patas, creo",
    "Claramente, un misterio con sombrero",
    "Un animal muy contento, sea lo que sea",
    "Esto es un retrato de mi primo, fijo",
    "Una cosa redonda con intenciones",
    "El artista estaba cansado, se nota",
    "Un monstruo simpático buscando un abrazo",
    "Algo que se mueve rápido, eso seguro",
    "Una obra maestra, no pienso discutirlo"
  ];
  var CHAIN_BOT_MODIFIERS = [
    "con sombrero", "en apuros", "muy contento", "perdido en la playa",
    "con mucha prisa", "buscando un tesoro", "bajo la lluvia",
    "de vacaciones", "con gafas de sol", "haciendo ejercicio",
    "en una fiesta", "muy dormido"
  ];
  function chainKindForStep(step) { return step % 2 ? "draw" : "write"; }
  /* Tiempo generoso por paso: de salida 100 s para dibujar y
     60 para escribir. El paso avanza en cuanto todo el mundo
     entrega, así que el reloj solo corta a quien se atasca. */
  function chainWriteSeconds() {
    return Math.max(30, Math.min(60,
      Math.round(effectiveDuration() * 0.6)));
  }
  function chainAlbumFor(playerId, step) {
    var order = host.chain.order, n = order.length;
    var idx = order.indexOf(playerId);
    if (idx < 0) return -1;
    return ((idx - step) % n + n) % n;
  }
  function chainAuthorFor(album, step) {
    var order = host.chain.order;
    return order[(album + step) % order.length];
  }
  function pickChainPhrase() {
    var pool = shuffle(CHAIN_PHRASES);
    for (var i = 0; i < pool.length; i++) {
      var key = words.normalize(pool[i]);
      if (!host.chain.usedPhrases[key]) {
        host.chain.usedPhrases[key] = true;
        return pool[i];
      }
    }
    return pool[0];
  }
  function pickChainPhraseLocal() {
    var current = $("chain-input") ? $("chain-input").value.trim() : "";
    var pool = shuffle(CHAIN_PHRASES);
    for (var i = 0; i < pool.length; i++)
      if (pool[i] !== current) return pool[i];
    return pool[0];
  }
  /* Dibujo compacto que quepa en un mensaje del relevo. */
  function compactFit(actions, limit) {
    var steps = [4, 8, 14, 22, 34, 52, 80, 120];
    var out = [];
    for (var i = 0; i < steps.length; i++) {
      out = compactActions(actions || [], steps[i]);
      if (JSON.stringify(out).length <= limit) return out;
    }
    return out;
  }
  function chainStroke(color, width, pts) {
    return { k: "s", c: color, w: width, pts: pts };
  }
  function circlePts(cx, cy, r, from, to) {
    var pts = [], steps = 28;
    for (var i = 0; i <= steps; i++) {
      var a = from + (to - from) * i / steps;
      pts.push([Math.round(cx + r * Math.cos(a)),
                Math.round(cy + r * Math.sin(a))]);
    }
    return pts;
  }
  /* Garabato automático: lo que deja quien no llega a tiempo. */
  function chainScribble() {
    var colors = shuffle(PALETTE.slice(3));
    var actions = [];
    var spiral = [];
    for (var i = 0; i <= 60; i++) {
      var a = i / 60 * Math.PI * 5, r = 20 + i * 3.4;
      spiral.push([Math.round(500 + r * Math.cos(a)),
                   Math.round(470 + r * Math.sin(a))]);
    }
    actions.push(chainStroke(colors[0], 13, spiral));
    var sun = circlePts(820, 180, 62, 0, Math.PI * 2);
    actions.push(chainStroke("#f4a259", 12, sun));
    for (var j = 0; j < 8; j++) {
      var ang = j * Math.PI / 4;
      actions.push(chainStroke("#f4a259", 10, [
        [Math.round(820 + 82 * Math.cos(ang)),
         Math.round(180 + 82 * Math.sin(ang))],
        [Math.round(820 + 122 * Math.cos(ang)),
         Math.round(180 + 122 * Math.sin(ang))]]));
    }
    var zig = [];
    for (var k = 0; k <= 10; k++)
      zig.push([120 + k * 76, k % 2 ? 820 : 740]);
    actions.push(chainStroke(colors[1], 12, zig));
    actions.push(chainStroke(colors[2], 11,
      circlePts(210, 240, 78, 0, Math.PI * 2)));
    actions.push(chainStroke("#22223a", 12, [[182, 218], [184, 220]]));
    actions.push(chainStroke("#22223a", 12, [[238, 218], [240, 220]]));
    actions.push(chainStroke("#22223a", 10,
      circlePts(210, 252, 42, Math.PI * 0.15, Math.PI * 0.85)));
    return actions;
  }
  function chainDoodle() {
    var kind = Math.floor(Math.random() * 3);
    if (kind === 0)
      return [chainStroke("#e56b9f", 11, [
        [862, 872], [812, 812], [806, 762], [842, 736], [862, 764],
        [882, 736], [918, 762], [912, 812], [862, 872]])];
    if (kind === 1) {
      var pts = [];
      for (var i = 0; i <= 10; i++) {
        var r = i % 2 ? 30 : 68, a = -Math.PI / 2 + i * Math.PI / 5;
        pts.push([Math.round(858 + r * Math.cos(a)),
                  Math.round(828 + r * Math.sin(a))]);
      }
      return [chainStroke("#f7d154", 11, pts)];
    }
    return [chainStroke("#3a86c8", 11,
      circlePts(858, 828, 58, 0, Math.PI * 2)),
      chainStroke("#3a86c8", 10, [[858, 770], [858, 716]]),
      chainStroke("#3a86c8", 10, [[812, 752], [782, 712]]),
      chainStroke("#3a86c8", 10, [[904, 752], [934, 712]])];
  }
  function autoChainEntry(step) {
    if (chainKindForStep(step) === "write")
      return { kind: "text", auto: true,
               text: step === 0 ? pickChainPhrase()
                 : CHAIN_AUTO_GUESSES[
                     Math.floor(Math.random() * CHAIN_AUTO_GUESSES.length)] };
    return { kind: "draw", auto: true, actions: chainScribble() };
  }
  /* Qué dibuja un bot ante una frase: busca en ella algo que
     sepa trazar; si no lo hay, dibuja otra cosa con convicción. */
  function botChainDrawing(phrase) {
    var norm = " " + words.normalize(phrase || "") + " ";
    var drawable = words.drawable.slice().sort(function (a, b) {
      return b.length - a.length;
    });
    var found = null;
    for (var i = 0; i < drawable.length; i++) {
      if (norm.indexOf(" " + words.normalize(drawable[i]) + " ") >= 0 ||
          norm.indexOf(" " + words.normalize(drawable[i]) + "s ") >= 0) {
        found = drawable[i];
        break;
      }
    }
    var word = found || drawable[Math.floor(Math.random() * drawable.length)];
    var recipe = words.recipe(word) || [];
    var actions = recipe.map(function (s) {
      return chainStroke(s[0], s[1], s[2].map(function (pt) {
        return [pt[0], pt[1] + 125];
      }));
    });
    return compactFit(actions.concat(chainDoodle()), 120000);
  }
  /* Qué escribe un bot ante un dibujo: a veces se acerca a la
     frase que lo provocó y a veces se va por las ramas. */
  function botChainGuess(phrase) {
    var norm = " " + words.normalize(phrase || "") + " ";
    var drawable = words.drawable;
    var found = null;
    var sorted = drawable.slice().sort(function (a, b) {
      return b.length - a.length;
    });
    for (var i = 0; i < sorted.length; i++) {
      if (norm.indexOf(" " + words.normalize(sorted[i]) + " ") >= 0) {
        found = sorted[i];
        break;
      }
    }
    var modifier = CHAIN_BOT_MODIFIERS[
      Math.floor(Math.random() * CHAIN_BOT_MODIFIERS.length)];
    var r = Math.random();
    var text;
    if (found && r < 0.45)
      text = "Un " + found + " " + modifier;
    else if (r < 0.8)
      text = "Claramente, un " +
        drawable[Math.floor(Math.random() * drawable.length)] +
        " " + modifier;
    else
      text = CHAIN_AUTO_GUESSES[
        Math.floor(Math.random() * CHAIN_AUTO_GUESSES.length)];
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
  function startChainGame() {
    var order = shuffle(state.players
      .filter(function (p) { return p.connected || p.isBot; })
      .map(function (p) { return p.id; }));
    host.chain = {
      order: order,
      steps: Math.min(9, order.length), /* tope: 9 pasos por álbum */
      step: 0,
      albums: order.map(function (id) {
        return { ownerId: id, steps: [] };
      }),
      submissions: {},
      usedPhrases: {},
      botTimers: [],
      revealAlbum: 0,
      revealStep: 0,
      completedAlbums: {},
      presentedSteps: {},
      finished: false,
      stepStartedAt: 0
    };
    state.chainOrder = order.slice();
    state.chainSteps = host.chain.steps;
    state.chainReveal = null;
    state.chainFinished = false;
    state.chainCompleted = [];
    resetChainLocal();
    setupChainStep();
  }
  function clearChainBotTimers() {
    if (!host || !host.chain) return;
    host.chain.botTimers.forEach(clearTimeout);
    host.chain.botTimers = [];
  }
  function chainTaskFor(playerId) {
    var chain = host.chain, step = chain.step;
    var album = chainAlbumFor(playerId, step);
    if (album < 0) return null;
    var kind = chainKindForStep(step);
    var task = { step: step, kind: kind };
    if (step > 0) {
      var prev = chain.albums[album].steps[step - 1];
      if (kind === "draw") task.promptText = prev ? prev.text || "" : "";
      else task.promptActions = prev ? prev.actions || [] : [];
    }
    return task;
  }
  function sendChainTaskTo(playerId) {
    if (!host || !host.chain || state.mode !== "telefono") return;
    if (state.phase !== "chainWrite" && state.phase !== "chainDraw")
      return;
    var task = chainTaskFor(playerId);
    if (!task) return;
    if (playerId === me.id) applyChainTask(task);
    else if (transport) transport.sendTo(playerId,
      { t: "chainTask", task: task });
  }
  function setupChainStep() {
    var chain = host.chain, step = chain.step;
    clearChainBotTimers();
    chain.submissions = {};
    chain.stepStartedAt = Date.now();
    state.players.forEach(function (p) { p.done = false; });
    state.drawerId = null;
    state.winnerId = null;
    state.revealWord = "";
    state.chainStep = step;
    state.chainSteps = chain.steps;
    state.chainOrder = chain.order.slice();
    state.chainReveal = null;
    state.chainFinished = false;
    state.chainCompleted = [];
    state.phase = chainKindForStep(step) === "write"
      ? "chainWrite" : "chainDraw";
    state.phaseDuration = chainKindForStep(step) === "write"
      ? chainWriteSeconds() : effectiveDuration();
    host.phaseEndsAt = Date.now() + state.phaseDuration * 1000;
    host.turnId++;
    host.pending = null;
    host.correctShout = null;
    correctAttention = false;
    myPrivate = {};
    board.reset();
    broadcastState();
    /* Primero el estado y luego cada paso a su dispositivo:
       así nadie pinta el lienzo del paso anterior. */
    chain.order.forEach(function (id) {
      var p = playerById(id);
      if (p && !p.isBot) sendChainTaskTo(id);
    });
    scheduleChainBots();
  }
  function scheduleChainBots() {
    var chain = host.chain, step = chain.step;
    var kind = chainKindForStep(step);
    chain.order.forEach(function (id) {
      var p = playerById(id);
      if (!p || !p.isBot) return;
      var span = state.phaseDuration * 1000;
      var delay = kind === "write"
        ? Math.min(rand(3500, 9000), span * 0.6)
        : Math.min(rand(7000, 16000), span * 0.6);
      var timer = setTimeout(function () {
        if (!host || host.chain !== chain || chain.step !== step) return;
        if (state.phase !== "chainWrite" && state.phase !== "chainDraw")
          return;
        if (chain.submissions[id]) return;
        var album = chainAlbumFor(id, step);
        var entry;
        if (kind === "write") {
          if (step === 0)
            entry = { kind: "text", auto: false, text: pickChainPhrase() };
          else {
            var before = chain.albums[album].steps[step - 2];
            entry = { kind: "text", auto: false,
                      text: botChainGuess(before ? before.text : "") };
          }
        } else {
          var prev = chain.albums[album].steps[step - 1];
          entry = { kind: "draw", auto: false,
                    actions: botChainDrawing(prev ? prev.text : "") };
        }
        chainAcceptEntry(id, entry);
      }, delay);
      chain.botTimers.push(timer);
    });
  }
  function chainAcceptEntry(playerId, entry) {
    var chain = host.chain;
    if (!chain || chain.submissions[playerId]) return false;
    entry.authorId = playerId;
    chain.submissions[playerId] = entry;
    var p = playerById(playerId);
    if (p) p.done = true;
    broadcastState();
    if (chain.order.every(function (id) {
          return !!chain.submissions[id];
        }))
      advanceChainStep();
    return true;
  }
  /* Entrega de una persona: se valida como cualquier dato que
     llega de otro dispositivo. Sin texto o sin dibujo, paso
     automático gracioso. */
  function chainSubmit(playerId, payload) {
    if (!host || !host.chain || state.mode !== "telefono") return false;
    if (state.phase !== "chainWrite" && state.phase !== "chainDraw")
      return false;
    if (!payload || payload.step !== host.chain.step) return false;
    if (host.chain.order.indexOf(playerId) < 0) return false;
    var step = host.chain.step, entry;
    if (chainKindForStep(step) === "write") {
      var text = String(payload.text || "").replace(/\s+/g, " ")
        .trim().slice(0, 90);
      entry = text
        ? { kind: "text", auto: false, text: text }
        : autoChainEntry(step);
    } else {
      var clean = sanitizeGallery([{ actions: payload.actions }]);
      var actions = clean && clean.length
        ? compactFit(clean[0].actions, 120000) : [];
      entry = actions.length
        ? { kind: "draw", auto: false, actions: actions }
        : autoChainEntry(step);
    }
    return chainAcceptEntry(playerId, entry);
  }
  function advanceChainStep() {
    var chain = host.chain, step = chain.step;
    clearChainBotTimers();
    chain.albums.forEach(function (album, a) {
      var authorId = chainAuthorFor(a, step);
      var entry = chain.submissions[authorId] || autoChainEntry(step);
      entry.authorId = authorId;
      album.steps[step] = entry;
    });
    chain.step++;
    if (chain.step >= chain.steps) startChainReveal();
    else setupChainStep();
  }
  /* Nadie bloquea la cadena: al acabarse el tiempo (con un
     margen para que llegue lo que cada quien tenía entre
     manos) o si solo faltan desconectados, se avanza. */
  function maybeAdvanceChain(now) {
    var chain = host.chain;
    if (!chain) return;
    var missing = chain.order.filter(function (id) {
      return !chain.submissions[id];
    });
    if (!missing.length) { advanceChainStep(); return; }
    if (now >= host.phaseEndsAt + 2500) { advanceChainStep(); return; }
    if (now - chain.stepStartedAt > 8000 && missing.every(function (id) {
          var p = playerById(id);
          return p && !p.isBot && !p.connected &&
            now - (host.lastSeen[id] || 0) > 8000;
        }))
      advanceChainStep();
  }
  function startChainReveal() {
    var chain = host.chain;
    clearChainBotTimers();
    chain.revealAlbum = 0;
    chain.revealStep = 0;
    chain.finished = false;
    state.phase = "chainReveal";
    showChainRevealItem();
  }
  function showChainRevealItem() {
    var chain = host.chain;
    var album = chain.albums[chain.revealAlbum];
    var entry = album.steps[chain.revealStep];
    var owner = playerById(album.ownerId);
    var author = playerById(entry.authorId);
    state.chainStep = chain.steps;
    state.chainReveal = {
      album: chain.revealAlbum,
      step: chain.revealStep,
      totalAlbums: chain.albums.length,
      totalSteps: chain.steps,
      ownerId: album.ownerId,
      ownerName: owner ? owner.name : "—",
      ownerFace: owner ? owner.face : 0,
      authorId: entry.authorId,
      authorName: author ? author.name : "—",
      authorFace: author ? author.face : 0,
      kind: entry.kind,
      text: entry.kind === "text" ? entry.text : "",
      auto: !!entry.auto
    };
    state.chainFinished = !!chain.finished;
    /* Un álbum solo se puede guardar cuando se han presentado
       todos sus pasos: saltarlo o ir al final no lo destripa. */
    var presented = chain.presentedSteps[chain.revealAlbum] ||
      (chain.presentedSteps[chain.revealAlbum] = {});
    presented[chain.revealStep] = true;
    if (Object.keys(presented).length >= chain.steps)
      chain.completedAlbums[chain.revealAlbum] = true;
    state.chainCompleted = Object.keys(chain.completedAlbums)
      .map(Number).sort(function (a, b) { return a - b; });
    /* Presentación manual, sin reloj: el anfitrión avanza paso
       a paso cuando la sala ha reído lo suyo, vuelve atrás si
       alguien se lo perdió, salta un álbum o va al final. */
    state.phaseDuration = 0;
    host.phaseEndsAt = 0;
    host.turnId++;
    myPrivate = {};
    broadcastState();
    if (entry.kind === "draw") {
      board.setActions(entry.actions || []);
      chainRevealDrawKey = chain.revealAlbum + ":" + chain.revealStep;
      if (transport) transport.publishPublic({
        t: "chainRevealDraw",
        album: chain.revealAlbum,
        step: chain.revealStep,
        actions: entry.actions || []
      });
    } else {
      board.reset();
      chainRevealDrawKey = "";
    }
    render();
  }
  function prevChainReveal() {
    var chain = host && host.chain;
    if (!chain || state.phase !== "chainReveal") return;
    if (chain.finished) {
      /* Desde el final se vuelve a presentar el último paso. */
      chain.finished = false;
    } else if (chain.revealStep > 0) {
      chain.revealStep--;
    } else if (chain.revealAlbum > 0) {
      chain.revealAlbum--;
      chain.revealStep = chain.steps - 1;
    } else return;
    showChainRevealItem();
  }
  function finishChainReveal() {
    var chain = host && host.chain;
    if (!chain || state.phase !== "chainReveal" || chain.finished) return;
    chain.finished = true;
    chain.revealAlbum = chain.albums.length - 1;
    chain.revealStep = chain.steps - 1;
    showChainRevealItem();
  }
  function nextChainReveal(skipAlbum) {
    var chain = host && host.chain;
    if (!chain || state.phase !== "chainReveal" || chain.finished)
      return;
    if (skipAlbum || chain.revealStep >= chain.steps - 1) {
      chain.revealAlbum++;
      chain.revealStep = 0;
    } else chain.revealStep++;
    if (chain.revealAlbum >= chain.albums.length) {
      chain.finished = true;
      chain.revealAlbum = chain.albums.length - 1;
      chain.revealStep = chain.steps - 1;
    }
    showChainRevealItem();
  }
  function resendChainRevealTo(playerId) {
    var chain = host && host.chain;
    if (!chain || state.phase !== "chainReveal" || !transport) return;
    var entry = chain.albums[chain.revealAlbum].steps[chain.revealStep];
    if (entry.kind !== "draw") return;
    transport.sendTo(playerId, {
      t: "chainRevealDraw",
      album: chain.revealAlbum,
      step: chain.revealStep,
      actions: entry.actions || []
    });
  }
  /* Guardar un álbum ya presentado entero, como imagen en tu
     dispositivo: sin cuentas ni nube. Si este dispositivo vio
     todos los pasos, se monta con lo que ya tiene; si le falta
     alguno (entró tarde, recargó), se lo pide al anfitrión, que
     solo lo manda si ese álbum ya se presentó entero. */
  function chainAlbumPayload(albumIdx) {
    var chain = host && host.chain;
    if (!chain || !chain.completedAlbums[albumIdx]) return null;
    var album = chain.albums[albumIdx];
    if (!album) return null;
    var owner = playerById(album.ownerId);
    var limits = [60000, 35000, 20000, 12000];
    for (var li = 0; li < limits.length; li++) {
      var payload = {
        album: albumIdx,
        ownerName: owner ? owner.name : "—",
        steps: album.steps.map(function (entry) {
          var author = playerById(entry.authorId);
          return {
            kind: entry.kind,
            text: entry.kind === "text" ? entry.text : "",
            authorName: author ? author.name : "—",
            auto: !!entry.auto,
            actions: entry.kind === "draw"
              ? compactFit(entry.actions || [], limits[li]) : []
          };
        })
      };
      if (JSON.stringify(payload).length <= 190000 ||
          li === limits.length - 1)
        return payload;
    }
    return null;
  }
  function sendChainAlbumTo(playerId, albumIdx) {
    if (!host || !host.chain || state.phase !== "chainReveal" ||
        !transport) return;
    var payload = chainAlbumPayload(albumIdx | 0);
    if (payload)
      transport.sendTo(playerId, { t: "chainAlbum", album: payload });
  }
  function rememberChainRevealStep() {
    if (!state || state.phase !== "chainReveal" || !state.chainReveal)
      return;
    var r = state.chainReveal;
    var seen = chainSeenAlbums[r.album] ||
      (chainSeenAlbums[r.album] = { ownerName: r.ownerName, steps: {} });
    seen.ownerName = r.ownerName;
    if (seen.steps[r.step]) return;
    if (r.kind === "text") {
      seen.steps[r.step] = { kind: "text", text: r.text,
        authorName: r.authorName, auto: !!r.auto, actions: [] };
    } else if (chainRevealDrawKey === r.album + ":" + r.step) {
      seen.steps[r.step] = { kind: "draw", text: "",
        authorName: r.authorName, auto: !!r.auto,
        actions: JSON.parse(JSON.stringify(board.getActions())) };
    }
  }
  function seenChainAlbumPayload(albumIdx) {
    var seen = chainSeenAlbums[albumIdx];
    var total = state.chainReveal ? state.chainReveal.totalSteps
      : state.chainSteps;
    if (!seen || !total) return null;
    var steps = [];
    for (var i = 0; i < total; i++) {
      if (!seen.steps[i]) return null;
      steps.push(seen.steps[i]);
    }
    return { album: albumIdx, ownerName: seen.ownerName, steps: steps };
  }
  function pressChainSave() {
    if (!state || state.mode !== "telefono" ||
        state.phase !== "chainReveal" || !state.chainReveal) return;
    var albumIdx = state.chainFinished
      ? Number($("chain-save-album").value)
      : state.chainReveal.album;
    if (!isFinite(albumIdx) ||
        (state.chainCompleted || []).indexOf(albumIdx) < 0) return;
    playSound("pop");
    if (role === "host") {
      var own = chainAlbumPayload(albumIdx);
      if (own) exportChainAlbum(own);
      return;
    }
    var seen = seenChainAlbumPayload(albumIdx);
    if (seen) { exportChainAlbum(seen); return; }
    chainSavePendingAlbum = albumIdx;
    if (transport) transport.sendToHost(
      { t: "chainNeedAlbum", album: albumIdx });
    toast("Pidiendo el álbum al anfitrión…");
  }
  function wrapCanvasText(ctx, text, maxWidth) {
    var wordsIn = String(text || "").split(/\s+/).filter(Boolean);
    var lines = [], line = "";
    wordsIn.forEach(function (word) {
      var trial = line ? line + " " + word : word;
      if (ctx.measureText(trial).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = trial;
    });
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }
  function roundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  /* El álbum como una sola imagen vertical: frase, dibujo,
     frase, dibujo, con quién hizo cada paso. Se monta aquí y
     se comparte o descarga; nada sale a ningún servidor. */
  function exportChainAlbum(payload) {
    try {
      var steps = (payload.steps || []).slice(0, 13).map(function (st) {
        var clean = st.kind === "draw"
          ? sanitizeGallery([{ actions: st.actions }]) : null;
        return {
          kind: st.kind === "draw" ? "draw" : "text",
          text: String(st.text || "").slice(0, 120),
          authorName: String(st.authorName || "—").slice(0, 24),
          auto: !!st.auto,
          actions: clean && clean.length ? clean[0].actions : []
        };
      });
      if (!steps.length) throw new Error("album vacio");
      var W = 880, pad = 44, contentW = W - pad * 2;
      var measure = document.createElement("canvas").getContext("2d");
      measure.font = "800 37px 'Baloo 2', sans-serif";
      var blocks = steps.map(function (st) {
        var lines = st.kind === "text"
          ? wrapCanvasText(measure, st.text, contentW - 56) : [];
        return { step: st, lines: lines,
                 height: 46 + (st.kind === "text"
                   ? lines.length * 46 + 44 : contentW) + 26 };
      });
      var H = 168 + blocks.reduce(function (sum, b) {
        return sum + b.height;
      }, 0) + 30;
      var canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#0b3fa8";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffd23f";
      ctx.font = "400 54px 'Luckiest Guy', 'Baloo 2', sans-serif";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("Álbum de " + String(payload.ownerName || "—")
        .slice(0, 24), pad, 78, contentW);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "700 27px 'Baloo 2', sans-serif";
      ctx.fillText("Drawtonary! · Teléfono roto", pad, 122);
      var y = 168;
      blocks.forEach(function (block, i) {
        var st = block.step;
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 28px 'Baloo 2', sans-serif";
        ctx.fillText((i + 1) + " · " + st.authorName +
          (st.kind === "text" ? " escribió" : " dibujó") +
          (st.auto ? " (paso automático)" : ""), pad, y + 30, contentW);
        var cardY = y + 46;
        if (st.kind === "text") {
          var cardH = block.lines.length * 46 + 44;
          ctx.fillStyle = "#ffffff";
          roundedRectPath(ctx, pad, cardY, contentW, cardH, 22);
          ctx.fill();
          ctx.fillStyle = "#22223a";
          ctx.font = "800 37px 'Baloo 2', sans-serif";
          block.lines.forEach(function (line, li) {
            ctx.fillText(line, pad + 28, cardY + 58 + li * 46);
          });
        } else {
          var off = document.createElement("canvas");
          var mini = window.Drawtonary.drawing.create(off, {
            canDraw: function () { return false; },
            onAction: function () {}
          });
          mini.setActions(st.actions);
          ctx.save();
          roundedRectPath(ctx, pad, cardY, contentW, contentW, 22);
          ctx.clip();
          ctx.drawImage(off, pad, cardY, contentW, contentW);
          ctx.restore();
        }
        y += block.height;
      });
      var dataUrl = canvas.toDataURL("image/png");
      var base = "album-" + words.normalize(
        String(payload.ownerName || "telefono-roto"))
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      var filename = (base || "album-telefono-roto") + ".png";
      var download = function () {
        var a = document.createElement("a");
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast("Álbum guardado como imagen");
      };
      var bin = atob(dataUrl.split(",")[1] || "");
      var bytes = new Uint8Array(bin.length);
      for (var bi = 0; bi < bin.length; bi++) bytes[bi] = bin.charCodeAt(bi);
      var file = null;
      try {
        file = new File([bytes], filename, { type: "image/png" });
      } catch (e) { file = null; }
      var canShareFile = false;
      try {
        canShareFile = !!(file && navigator.share &&
          navigator.canShare && navigator.canShare({ files: [file] }));
      } catch (e) { canShareFile = false; }
      if (canShareFile) {
        navigator.share({ files: [file],
          title: "Álbum de " + String(payload.ownerName || "") })
          .then(function () { toast("Álbum compartido"); })
          .catch(function (err) {
            if (!err || err.name !== "AbortError") download();
          });
      } else download();
    } catch (e) {
      playSound("error");
      toast("No se ha podido guardar el álbum en este dispositivo");
    }
  }
  /* Tu paso, en tu dispositivo: la frase que dibujas o el
     dibujo que describes. Nada más de la cadena. */
  function applyChainTask(task) {
    if (!task || !state) return;
    if (state.mode !== "telefono" || task.step !== state.chainStep) {
      /* El relevo no garantiza orden: si el paso llega antes
         que su estado, se guarda y se aplica al llegar. */
      pendingChainTask = task;
      return;
    }
    myPrivate = { chain: task };
    if (task.kind === "write" && task.promptActions)
      board.setActions(task.promptActions);
    else board.reset();
    if (chainInputStep !== task.step) {
      chainInputStep = task.step;
      $("chain-input").value = "";
    }
    render();
  }
  function pressChainDone(auto) {
    if (!state || state.mode !== "telefono") return;
    if (state.phase !== "chainWrite" && state.phase !== "chainDraw")
      return;
    var step = state.chainStep;
    if (chainDoneStep === step) return;
    if ((state.chainOrder || []).indexOf(me.id) < 0) return;
    var task = myPrivate.chain;
    if (!task || task.step !== step) return;
    var payload = { step: step };
    if (task.kind === "write") {
      var text = $("chain-input").value.replace(/\s+/g, " ")
        .trim().slice(0, 90);
      if (!text && !auto) {
        /* Sin frase, te toca una del banco: la ves y la puedes
           retocar antes de entregarla. */
        $("chain-input").value = pickChainPhraseLocal();
        playSound("pop");
        toast("Te ha tocado una frase del banco: revísala y pulsa «¡Listo!»");
        return;
      }
      payload.text = text;
    } else {
      board.finishShape();
      payload.actions = compactFit(board.getActions(), 120000);
      if (!payload.actions.length && !auto) {
        playSound("error");
        toast("Dibuja algo primero, aunque sea un garabato");
        return;
      }
    }
    chainDoneStep = step;
    pressFeedback(task.kind === "write"
      ? $("btn-chain-done-write") : $("btn-chain-done"));
    playSound("teamCorrect");
    if (role === "host") chainSubmit(me.id, payload);
    else if (transport) transport.sendToHost(
      { t: "chainSubmit", step: payload.step,
        text: payload.text, actions: payload.actions });
    render();
  }

  function eligibleGuessers() {
    return state.players.filter(function (p) {
      return p.id !== state.drawerId && (p.connected || p.isBot);
    });
  }
  function checkNoGuessers() {
    if (host.settings.mode !== "classic") return;
    if (state.phase === "drawing" && !eligibleGuessers().length) endTurn();
  }

  /* Puntos del acierto: quien acierta gana los de la dificultad de
     la palabra más un bonus de tiempo de 1 a 9 según lo que
     quedaba; quien dibuja gana solo los de la palabra, así que
     quien adivina siempre suma más en ese turno. La fracción de
     tiempo exacta va en speed para desempatar si igualan. */
  function scoreForTimeLeft(timeLeft) {
    var base = state.basePoints || DIFFICULTIES[0].points;
    var frac = Math.max(0, Math.min(1, timeLeft / effectiveDuration()));
    var timeBonus = timeBonusForFrac(frac);
    return { base: base, timeBonus: timeBonus, speed: frac,
             guesserPoints: base + timeBonus, drawerPoints: base };
  }
  function scoreNow() {
    return scoreForTimeLeft(Math.max(0, (host.phaseEndsAt - Date.now()) / 1000));
  }
  /* En equipos el bonus mide esta palabra, no el turno entero:
     antes la primera palabra llevaba +9 casi siempre y la última
     +1 aunque se adivinara al instante. */
  function scoreTeamNow() {
    var base = state.basePoints || DIFFICULTIES[0].points;
    var windowSecs = Math.max(14, Math.min(30, effectiveDuration() * 0.45));
    var elapsed = Math.max(0, (Date.now() - host.lastWordAt) / 1000);
    var frac = Math.max(0, Math.min(1, 1 - elapsed / windowSecs));
    var timeBonus = timeBonusForFrac(frac);
    return { base: base, timeBonus: timeBonus, speed: frac,
             guesserPoints: base + timeBonus, drawerPoints: base };
  }

  function awardCorrect(guesserId, score) {
    if (host.settings.mode !== "classic") return false;
    if (state.phase !== "drawing") return false;
    var guesser = playerById(guesserId), d = drawer();
    if (!guesser || !d || guesser.id === d.id || guesser.guessed ||
        (!guesser.connected && !guesser.isBot)) return false;
    guesser.guessed = true;
    state.winnerId = guesser.id;
    state.revealBase = score.base;
    state.revealTimeBonus = score.timeBonus;
    guesser.score += score.guesserPoints;
    guesser.delta += score.guesserPoints;
    guesser.hits = (guesser.hits || 0) + 1;
    guesser.speed = (guesser.speed || 0) +
      (typeof score.speed === "number" ? score.speed : score.timeBonus);
    d.score += score.drawerPoints;
    d.delta += score.drawerPoints;
    host.pending = null;
    host.correctShout = null;
    endTurn();
    return true;
  }

  /* Quien dibuja pulsa «¡Acertó!»: el reloj se pausa con los puntos
     ya fijados mientras elige el nombre de quien lo ha dicho. */
  function pressCorrect(playerId) {
    if (host.settings.mode !== "classic") return false;
    if (state.phase !== "drawing" || state.drawerId !== playerId ||
        host.pending) return false;
    var d = drawer();
    if (!d || d.isBot) return false;
    var remainingMs = host.phaseEndsAt - Date.now();
    if (remainingMs <= 0) return false;
    var score = scoreForTimeLeft(remainingMs / 1000);
    host.pending = { points: score.guesserPoints,
                     drawerPoints: score.drawerPoints, base: score.base,
                     timeBonus: score.timeBonus, speed: score.speed,
                     remainingMs: remainingMs, since: Date.now() };
    broadcastState();
    return true;
  }
  function cancelCorrect(playerId) {
    if (state.drawerId !== playerId || !host.pending) return;
    host.phaseEndsAt = Date.now() + host.pending.remainingMs;
    host.pending = null;
    broadcastState();
  }
  function confirmCorrect(playerId, guesserId) {
    if (state.phase !== "drawing" || state.drawerId !== playerId ||
        !host.pending) return false;
    var score = { guesserPoints: host.pending.points,
                  drawerPoints: host.pending.drawerPoints,
                  base: host.pending.base,
                  timeBonus: host.pending.timeBonus,
                  speed: host.pending.speed };
    if (awardCorrect(guesserId, score)) return true;
    /* Esa persona ya no está: sigue en pausa para elegir otra. */
    broadcastState();
    if (playerId !== me.id && transport)
      transport.sendTo(playerId, { t: "correctRejected" });
    return false;
  }

  /* «¡Lo he adivinado!»: solo en el clásico y solo cuando dibuja
     un bot, porque un bot no puede marcar el acierto de nadie.
     La persona compite en la misma carrera que los bots: el
     anfitrión concede el turno a quien lo reclame primero, con
     los puntos y el bonus de tiempo de ese instante. Si dibuja
     una persona, esto no vale nunca: se adivina en voz alta y
     marca quien dibuja con «¡Acertó!». */
  function claimGuess(playerId) {
    if (host.settings.mode !== "classic") return false;
    if (state.phase !== "drawing" || host.pending) return false;
    var d = drawer(), p = playerById(playerId);
    if (!d || !d.isBot || !p || p.isBot || p.id === d.id ||
        p.guessed || !p.connected) return false;
    if (Date.now() >= host.phaseEndsAt) return false;
    return awardCorrect(p.id, scoreNow());
  }

  function endTurn() {
    if (host.settings.mode !== "classic") return;
    if (state.phase !== "drawing") return;
    stopBotDrawing();
    host.pending = null;
    host.correctShout = null;
    state.phase = "reveal";
    state.phaseDuration = REVEAL_SECONDS;
    state.revealWord = host.word;
    state.pattern = [];
    host.phaseEndsAt = Date.now() + REVEAL_SECONDS * 1000;
    broadcastState();
  }

  function showPodium() {
    stopBotDrawing();
    host.pending = null;
    host.correctShout = null;
    state.phase = "podium";
    state.phaseDuration = 0;
    state.drawerId = null;
    host.phaseEndsAt = 0;
    broadcastState();
    /* Cada dispositivo ya guardó los dibujos que vio; se manda la
       galería completa, compacta, por si alguien se unió tarde o
       perdió un turno. */
    var items = compactGallery();
    if (items && items.length && transport)
      transport.publishPublic({ t: "gallery", items: items });
  }

  function backToLobby() {
    stopBotDrawing();
    clearChainBotTimers();
    if (host) host.chain = null;
    state.chainStep = 0;
    state.chainSteps = 0;
    state.chainOrder = [];
    state.chainReveal = null;
    state.chainFinished = false;
    state.chainCompleted = [];
    resetChainLocal();
    myPrivate = {};
    board.reset();
    host.pending = null;
    host.correctShout = null;
    state.phase = "lobby";
    state.drawerId = null;
    state.winnerId = null;
    state.round = 1;
    state.activeTeam = 0;
    state.category = null;
    state.dice = 0;
    state.chain = false;
    state.lastResult = null;
    state.challengeSuccess = null;
    ensureTeams();
    state.teams = freshTeams(host.settings.teamCount);
    state.players.forEach(function (p) { p.delta = 0; p.guessed = false; });
    /* Fuera los que se desconectaron durante la partida. */
    state.players = state.players.filter(function (p) {
      return p.connected || p.isBot || p.id === me.id;
    });
    showScreen("lobby");
    broadcastState();
  }

  /* Un bot ha adivinado. Si dibuja una persona, recibe un aviso
     y lo marca con «¡Acertó!»; si dibuja un bot, el acierto vale
     al momento, igual que el «¡Lo he adivinado!» de una persona:
     gana quien lo diga primero. */
  function confirmBotShout() {
    var shout = host.correctShout;
    if (!shout) return;
    var bot = playerById(shout.botId);
    host.correctShout = null;
    correctAttention = false;
    if (!bot || state.phase !== "drawing") { broadcastState(); return; }
    if (host.settings.mode === "teams") teamWordDone("hit", null, null);
    else if (host.settings.mode === "sixty") sixtyDone(true, null, null);
    else awardCorrect(bot.id, scoreNow());
  }
  function botGuessed(bot) {
    var d = drawer();
    if (d && d.isBot) {
      if (host.settings.mode === "teams") teamWordDone("hit", null, null);
      else if (host.settings.mode === "sixty") sixtyDone(true, null, null);
      else awardCorrect(bot.id, scoreNow());
      return;
    }
    var since = host.correctShout && host.correctShout.botId === bot.id
      ? host.correctShout.since : Date.now();
    host.correctShout = { botId: bot.id, since: since,
                          nextRepeatAt: Date.now() + 4500 };
    var button = host.settings.mode === "classic"
      ? "«¡Acertó!»" : "«¡ACERTAMOS!»";
    /* El aviso llega solo a quien puede pulsar el botón: quien
       dibuja o actúa, también en los modos por equipos. */
    var targets = d ? [d] : [];
    targets.forEach(function (p) {
      if (p.id === me.id) {
        correctAttention = true;
        playSound("botShout");
        toast(bot.name + " lo ha adivinado: pulsa " + button);
        render();
      } else if (transport) {
        transport.sendTo(p.id, { t: "botSaid", name: bot.name });
      }
    });
  }

  /* ---------- Bots ---------- */

  /* Intento visible de un bot en el clásico: una burbuja pequeña
     por el borde, como las reacciones, con su nombre y la palabra
     que ha dicho. La palabra es un intento de verdad, o sea,
     equivocada: nunca la del turno ni una ya dicha, y de la
     misma dificultad para que suene a lo que se está dibujando.
     Sale como mucho una cada poco, para que el ritmo de los
     rivales se pueda seguir sin inundar la pantalla. */
  var BOT_ATTEMPT_GAP_MS = 2600;
  function pickBotAttemptWord() {
    var d = drawer();
    var pool = d && d.isBot ? words.drawable : words.list;
    var actual = wordKey(host.word);
    var tier = state.difficulty || 0;
    var candidates = pool.filter(function (w) {
      var n = wordKey(w);
      return n !== actual && !host.usedWords[n] &&
        words.difficulty(w) === tier &&
        (actual.length < 3 || n.indexOf(actual) < 0);
    });
    if (!candidates.length) return null;
    var word = candidates[Math.floor(Math.random() * candidates.length)];
    /* Lo que un bot dice en voz alta también queda gastado: no
       será la palabra de un turno posterior. */
    markUsed(word);
    return word;
  }
  function maybeBotAttempt(bot, now, elapsed) {
    if (host.settings.mode !== "classic") return;
    if (elapsed < 4) return; /* el dibujo apenas ha empezado */
    if (now - host.lastBotAttemptAt < BOT_ATTEMPT_GAP_MS) return;
    var word = pickBotAttemptWord();
    if (!word) return;
    host.lastBotAttemptAt = now;
    showBotAttempt(bot, word);
    if (transport)
      transport.publishPublic({ t: "botAttempt", from: bot.id, word: word });
  }

  function botGuessTick(now) {
    if (state.phase !== "drawing" || host.pending || host.correctShout) return;
    /* El bot mira lo que hay: edad de ESTA palabra y tinta en el
       lienzo. Con el lienzo vacío no adivina por reloj, y en
       equipos una palabra recién salida no hereda el tiempo del
       turno. En categorías sin dibujo manda el tiempo de prueba. */
    var wordElapsed = Math.max(0, (now - host.lastWordAt) / 1000);
    var turnElapsed = effectiveDuration() -
      Math.max(0, (host.phaseEndsAt - now) / 1000);
    var elapsed = host.settings.mode === "teams" ? wordElapsed : turnElapsed;
    var reference = host.settings.mode === "teams"
      ? Math.max(16, Math.min(32, effectiveDuration() * 0.5))
      : effectiveDuration();
    var frac = Math.max(0, Math.min(1, elapsed / reference));
    var draws = host.settings.mode !== "sixty" ||
      state.category === "dibujo";
    var inkFrac = Math.min(1,
      host.inkPoints / 240 + host.inkStrokes / 20);
    var inkFactor = !draws ? 1
      : host.inkPoints < 10 ? 0.04
      : 0.28 + 0.72 * inkFrac;
    var tierFactor = [1.3, 1, 0.65][state.difficulty || 0];
    state.players.forEach(function (bot) {
      if (!bot.isBot || bot.id === state.drawerId || bot.guessed) return;
      if (state.phase !== "drawing" || host.correctShout) return;
      var bg = host.botGuess[bot.id];
      if (!bg || now < bg.nextAt) return;
      bg.nextAt = now + (host.settings.mode === "teams"
        ? rand(4200, 9000) : rand(6000, 12000)) -
        (bot.skill || 0.5) * 2200;
      var p = (bot.skill || 0.5) *
        (0.05 + 0.62 * frac * frac) * tierFactor * inkFactor;
      if (elapsed < (host.settings.mode === "teams" ? 4 : 10)) p *= 0.18;
      if (Math.random() < p) botGuessed(bot);
      else if (!draws || host.inkPoints >= 28)
        maybeBotAttempt(bot, now, elapsed);
    });
  }

  function startBotDrawing(word) {
    stopBotDrawing();
    var recipe = words.recipe(word);
    if (!recipe) return;
    /* Longitud total para repartir el dibujo en ~62% del tiempo. */
    var strokes = recipe.map(function (s) {
      s = [s[0], s[1], s[2].map(function (pt) { return [pt[0], pt[1] + 125]; })];
      var len = 0;
      for (var i = 1; i < s[2].length; i++) {
        var dx = s[2][i][0] - s[2][i - 1][0], dy = s[2][i][1] - s[2][i - 1][1];
        len += Math.sqrt(dx * dx + dy * dy);
      }
      return { c: s[0], w: s[1], pts: s[2], len: Math.max(len, 1) };
    });
    var totalLen = strokes.reduce(function (a, s) { return a + s.len; }, 0);
    var targetMs = effectiveDuration() * 620;
    var speed = totalLen / targetMs; /* unidades por ms */
    var strokeIdx = 0, segIdx = 0, segDist = 0, pauseUntil = Date.now() + 700;
    var currentId = null, lastPoint = null, lastAt = Date.now();

    host.botDrawTimer = setInterval(function () {
      if (state.phase !== "drawing") { stopBotDrawing(); return; }
      var now = Date.now();
      var dt = now - lastAt;
      lastAt = now;
      if (now < pauseUntil || strokeIdx >= strokes.length) return;
      var stroke = strokes[strokeIdx];
      if (!currentId) {
        currentId = "bot-" + (++host.botSeq) + "-" + Date.now().toString(36);
        segIdx = 0; segDist = 0;
        lastPoint = stroke.pts[0];
        emitBotChunk(stroke, currentId, [lastPoint]);
      }
      var budget = speed * dt;
      var chunk = [];
      while (budget > 0 && segIdx < stroke.pts.length - 1) {
        var a = stroke.pts[segIdx], b = stroke.pts[segIdx + 1];
        var segLen = Math.sqrt(Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2)) || 1;
        var remaining = segLen - segDist;
        if (budget >= remaining) {
          budget -= remaining;
          segIdx++; segDist = 0;
          chunk.push(b);
          lastPoint = b;
        } else {
          segDist += budget;
          budget = 0;
          var t = segDist / segLen;
          lastPoint = [Math.round(a[0] + (b[0] - a[0]) * t),
                       Math.round(a[1] + (b[1] - a[1]) * t)];
          chunk.push(lastPoint);
        }
      }
      if (chunk.length) emitBotChunk(stroke, currentId, chunk);
      if (segIdx >= stroke.pts.length - 1) {
        strokeIdx++;
        currentId = null;
        pauseUntil = now + rand(250, 600);
        if (strokeIdx >= strokes.length) stopBotDrawing();
      }
    }, 90);
  }
  function emitBotChunk(stroke, id, pts) {
    var action = { k: "s", id: id, c: stroke.c, w: stroke.w, pts: pts };
    noteInk(action);
    board.addAction(action);
    if (transport)
      transport.publishPublic({ t: "draw", from: state.drawerId,
        action: action, seq: host.wordSeq });
  }
  function stopBotDrawing() {
    if (host && host.botDrawTimer) {
      clearInterval(host.botDrawTimer);
      host.botDrawTimer = null;
    }
  }

  /* ---------- Reloj del anfitrión ---------- */
  function hostTick() {
    if (role !== "host" || !state) return;
    var now = Date.now();

    /* Desconexiones */
    var changed = false;
    state.players.forEach(function (p) {
      if (p.isBot || p.id === me.id) return;
      var seen = host.lastSeen[p.id] || 0;
      if (p.connected && seen && now - seen > 12000) {
        p.connected = false;
        changed = true;
        if (state.phase === "lobby") {
          /* En la sala de espera, su sitio queda libre enseguida. */
          state.players = state.players.filter(function (x) { return x.id !== p.id; });
        }
      }
    });
    if (changed) {
      broadcastState();
      checkNoGuessers();
    }

    if (state.mode === "telefono" &&
        (state.phase === "chainWrite" || state.phase === "chainDraw")) {
      maybeAdvanceChain(now);
    } else if (state.phase === "ready") {
      /* Si actúa un bot, arranca solo tras la presentación. */
      var rd = drawer();
      if (rd && rd.isBot && now - host.readyAt > 2100) {
        if (host.settings.mode === "teams") startTeamDrawing(null);
        else if (host.settings.mode === "sixty") startSixtyChallenge(null);
      } else if (rd && !rd.isBot && rd.id !== me.id && !rd.connected) {
        if (!host.drawerGoneSince) host.drawerGoneSince = now;
        if (now - host.drawerGoneSince > 4000) {
          host.drawerGoneSince = 0;
          if (host.settings.mode === "teams") nextTeamTurn();
          else nextSixtyTurn();
        }
      } else {
        host.drawerGoneSince = 0;
        /* Conectado pero sin pulsar: el turno arranca solo. */
        if (now >= host.phaseEndsAt) {
          if (host.settings.mode === "teams") startTeamDrawing(null);
          else if (host.settings.mode === "sixty") startSixtyChallenge(null);
        }
      }
    } else if (state.phase === "roll") {
      var roller = drawer();
      if (roller && roller.isBot && now - host.readyAt > 1500)
        rollDice(null);
      else if (now >= host.phaseEndsAt) rollDice(null);
    } else if (state.phase === "rolling") {
      if (now >= host.phaseEndsAt) landDice();
    } else if (state.phase === "moving") {
      if (now >= host.phaseEndsAt) finishMove();
    } else if (state.phase === "choosing") {
      var d = drawer();
      if (d && d.isBot && host.chooseAt && now >= host.chooseAt) {
        host.chooseAt = 0;
        /* El bot suele ir a lo fácil o lo medio, a veces a lo difícil. */
        var r = Math.random();
        chooseWord(d.id, r < 0.45 ? 0 : r < 0.8 ? 1 : 2);
        return;
      }
      if (d && !d.isBot && d.id !== me.id && !d.connected) {
        if (!host.drawerGoneSince) host.drawerGoneSince = now;
        if (now - host.drawerGoneSince > 4000) { nextTurn(); return; }
      } else host.drawerGoneSince = 0;
      if (now >= host.phaseEndsAt) chooseWord(state.drawerId, 0);
    } else if (state.phase === "drawing") {
      var dr = drawer();
      if (dr && !dr.isBot && dr.id !== me.id && !dr.connected) {
        if (!host.drawerGoneSince) host.drawerGoneSince = now;
        if (now - host.drawerGoneSince > 4000) {
          host.drawerGoneSince = 0;
          if (host.settings.mode === "teams") endTeamTurn();
          else if (host.settings.mode === "sixty") sixtyDone(false, null, null);
          else endTurn();
          return;
        }
      } else host.drawerGoneSince = 0;
      if (host.pending) {
        /* Pausa con límite: si no eliges nombre, el reloj sigue
           desde donde estaba y el turno no queda congelado. */
        if (now - host.pending.since >= PENDING_SECONDS * 1000) {
          var pendingDrawerId = state.drawerId;
          cancelCorrect(pendingDrawerId);
          if (pendingDrawerId === me.id)
            toast("Se acabó el tiempo para elegir: el reloj sigue");
          else if (transport)
            transport.sendTo(pendingDrawerId, { t: "correctTimeout" });
        }
        return;
      }
      if (host.correctShout &&
          now - host.correctShout.since >= BOT_SHOUT_GRACE_MS) {
        /* El bot lo dijo y nadie lo marcó: vale igual. */
        confirmBotShout();
        return;
      }
      if (host.correctShout && now >= host.correctShout.nextRepeatAt) {
        var shouter = playerById(host.correctShout.botId);
        if (shouter && shouter.isBot) botGuessed(shouter);
        else host.correctShout = null;
      }
      /* Bot actuando en 60 segundos sin dibujar: se resuelve solo. */
      if (host.settings.mode === "sixty" && host.botResolveAt &&
          now >= host.botResolveAt) {
        host.botResolveAt = 0;
        var skill = dr && dr.skill ? dr.skill : 0.55;
        var catFactor = { imitacion: 0.82, mimica: 0.9,
          modulacion: 1.05, "sonido-rima": 0.96 }[state.category] || 1;
        sixtyDone(Math.random() <
          Math.min(0.88, (0.22 + skill * 0.55) * catFactor),
          null, null, "bot");
        return;
      }
      /* Lienzo en blanco demasiado tiempo: quien dibuja está
         ausente o bloqueado y el turno no debe quemar el reloj
         entero de todo el mundo. */
      var blankLimit = host.settings.mode === "teams" ? 18000
        : host.settings.mode === "sixty" ? 25000
        : Math.min(30000, effectiveDuration() * 400);
      var drawingCategory = host.settings.mode !== "sixty" ||
        state.category === "dibujo";
      if (drawingCategory && dr && !dr.isBot && host.inkPoints < 10 &&
          now - host.lastWordAt > blankLimit) {
        if (host.settings.mode === "teams")
          teamWordDone("pass", null, null);
        else if (host.settings.mode === "sixty")
          sixtyDone(false, null, null, "pass");
        else endTurn();
        return;
      }
      botGuessTick(now);
      if (state.phase === "drawing" && now >= host.phaseEndsAt) {
        if (host.settings.mode === "teams") endTeamTurn();
        else if (host.settings.mode === "sixty") sixtyDone(false, null, null, "time");
        else endTurn();
      }
    } else if (state.phase === "reveal") {
      if (now >= host.phaseEndsAt) {
        if (host.settings.mode === "teams") nextTeamTurn();
        else if (host.settings.mode === "sixty") afterSixtyReveal();
        else nextTurn();
      }
    }
  }

  /* ---------- Mensajes de invitados ---------- */
  function onGuestMessage(msg, fromId, meta) {
    if (role !== "host" || !msg) return;
    if (msg.t === "hello") { handleHello(msg, fromId, meta); return; }
    var player = playerById(fromId);
    if (!player || player.isBot) return;
    host.lastSeen[fromId] = Date.now();
    if (!player.connected) {
      player.connected = true;
      broadcastState();
    }
    if (msg.t === "ping") return;
    if (msg.t === "correctPressed") {
      if (!pressCorrect(fromId) && transport)
        transport.sendTo(fromId, { t: "correctRejected" });
    }
    else if (msg.t === "awardCorrect") {
      /* Sin pausa en curso la elección no vale: se avisa para
         que el selector no se quede esperando en balde. Si la
         pausa sigue y solo falló el nombre, confirmCorrect ya
         ha avisado de que elija otra persona. */
      if (!confirmCorrect(fromId, msg.playerId) && !host.pending &&
          transport)
        transport.sendTo(fromId, { t: "correctRejected" });
    }
    else if (msg.t === "iGuessed") claimGuess(fromId);
    else if (msg.t === "cancelCorrect") cancelCorrect(fromId);
    else if (msg.t === "choose") chooseWord(fromId, msg.index | 0);
    else if (msg.t === "teamCorrect")
      teamWordDone("hit", fromId,
        typeof msg.seq === "number" ? msg.seq : null);
    else if (msg.t === "passWord") {
      if (host.settings.mode === "teams")
        teamWordDone("pass", fromId,
          typeof msg.seq === "number" ? msg.seq : null);
      else if (host.settings.mode === "sixty")
        sixtyDone(false, fromId,
          typeof msg.seq === "number" ? msg.seq : null);
    }
    else if (msg.t === "sixtyCorrect")
      sixtyDone(true, fromId,
        typeof msg.seq === "number" ? msg.seq : null);
    else if (msg.t === "startTurn") {
      if (host.settings.mode === "teams") startTeamDrawing(fromId);
      else if (host.settings.mode === "sixty") startSixtyChallenge(fromId);
    }
    else if (msg.t === "rollDice") rollDice(fromId);
    else if (msg.t === "chainSubmit")
      chainSubmit(fromId, { step: msg.step, text: msg.text,
                            actions: msg.actions });
    else if (msg.t === "chainNeedTask") sendChainTaskTo(fromId);
    else if (msg.t === "chainNeedReveal") resendChainRevealTo(fromId);
    else if (msg.t === "chainNeedAlbum")
      sendChainAlbumTo(fromId, msg.album);
    else if (msg.t === "reaction") {
      /* Solo quien espera, y con freno: una cada poco, sin inundar. */
      var nowR = Date.now();
      if (reactionByKind(msg.kind) && playerCanReact(player) &&
          nowR - (host.reactionAt[fromId] || 0) >= 600) {
        host.reactionAt[fromId] = nowR;
        showReaction(player, msg.kind);
        if (transport) transport.publishPublic(
          { t: "reaction", from: fromId, kind: msg.kind });
      }
    }
    else if (msg.t === "draw") {
      if (state.phase === "drawing" && state.drawerId === fromId && !host.pending && msg.action &&
          (host.settings.mode !== "sixty" || state.category === "dibujo")) {
        noteInk(msg.action);
        board.addAction(msg.action);
        if (transport)
          transport.publishPublic({ t: "draw", from: fromId,
            action: msg.action, seq: host.wordSeq });
      }
    } else if (msg.t === "undo") {
      if (state.phase === "drawing" && state.drawerId === fromId && !host.pending) {
        host.inkStrokes = Math.max(0, host.inkStrokes - 1);
        board.popLast();
        if (transport) transport.publishPublic({ t: "undo", from: fromId,
          seq: host.wordSeq });
      }
    } else if (msg.t === "clear") {
      if (state.phase === "drawing" && state.drawerId === fromId && !host.pending) {
        var action = { k: "clear" };
        noteInk(action);
        board.addAction(action);
        if (transport)
          transport.publishPublic({ t: "draw", from: fromId,
            action: action, seq: host.wordSeq });
      }
    } else if (msg.t === "leave") {
      player.connected = false;
      if (state.phase === "lobby")
        state.players = state.players.filter(function (p) { return p.id !== fromId; });
      broadcastState();
      checkNoGuessers();
    }
  }

  function handleHello(msg, fromId, meta) {
    var name = String(msg.name || "Jugador").trim().slice(0, 16) || "Jugador";
    var face = validFace(msg.face) ? msg.face
      : state.players.length % FACES.length;
    var color = FACES[face].bg;
    var existingId = msg.token ? host.tokens[msg.token] : null;
    var player = existingId ? playerById(existingId) : null;
    if (player && player.id !== fromId) {
      /* Mismo jugador, dispositivo o pestaña nueva: hereda su sitio. */
      var oldId = player.id;
      player.id = fromId;
      host.order = host.order.map(function (id) { return id === oldId ? fromId : id; });
      if (state.drawerId === oldId) state.drawerId = fromId;
      if (state.nextDrawerId === oldId) state.nextDrawerId = fromId;
      if (state.winnerId === oldId) state.winnerId = fromId;
      if (host.chain) {
        host.chain.order = host.chain.order.map(function (id) {
          return id === oldId ? fromId : id;
        });
        state.chainOrder = host.chain.order.slice();
        host.chain.albums.forEach(function (album) {
          if (album.ownerId === oldId) album.ownerId = fromId;
          album.steps.forEach(function (entry) {
            if (entry && entry.authorId === oldId)
              entry.authorId = fromId;
          });
        });
        if (host.chain.submissions[oldId]) {
          host.chain.submissions[fromId] = host.chain.submissions[oldId];
          host.chain.submissions[fromId].authorId = fromId;
          delete host.chain.submissions[oldId];
        }
        if (state.chainReveal) {
          if (state.chainReveal.ownerId === oldId)
            state.chainReveal.ownerId = fromId;
          if (state.chainReveal.authorId === oldId)
            state.chainReveal.authorId = fromId;
        }
      }
      if (host.botGuess[oldId]) { host.botGuess[fromId] = host.botGuess[oldId]; delete host.botGuess[oldId]; }
    }
    if (!player) {
      if (state.players.length >= MAX_PLAYERS) {
        if (meta && meta.key && transport)
          transport.sendToWithKey(fromId, meta.key,
            { t: "reject", reason: "La sala ya está llena (13 personas)." });
        return;
      }
      player = { id: fromId, name: name, color: color, face: face,
                 score: 0, delta: 0, hits: 0, speed: 0, team: 0,
                 isBot: false, connected: true, guessed: false };
      player.team = smallestTeam();
      state.players.push(player);
    }
    player.name = name;
    player.color = color;
    player.face = face;
    player.connected = true;
    if (msg.token) host.tokens[msg.token] = fromId;
    host.lastSeen[fromId] = Date.now();
    if (meta && meta.key && transport) transport.registerPeer(fromId, meta.key);

    var actions = board.getActions();
    var actionsJson = JSON.stringify(actions);
    if (actionsJson.length > 90000) {
      /* Dibujo muy detallado: se manda una versión simplificada. */
      actions = actions.map(function (a) {
        if (a.k !== "s" || a.pts.length < 8) return a;
        return { k: "s", id: a.id, c: a.c, w: a.w, sm: a.sm ? 1 : 0,
                 pts: a.pts.filter(function (_, i) { return i % 2 === 0 || i === a.pts.length - 1; }) };
      });
    }
    if (transport) {
      transport.sendTo(fromId, {
        t: "welcome", code: roomCode, state: publicState(),
        /* En Teléfono roto el lienzo del anfitrión es su paso
           privado: nunca viaja en la bienvenida. */
        actions: state.phase === "lobby" ||
          state.mode === "telefono" ? [] : actions,
        gallery: state.phase === "podium" ? compactGallery() : null
      });
      if (state.drawerId === fromId && state.phase === "choosing")
        transport.sendTo(fromId, { t: "choices", choices: host.choices,
          tiers: host.choiceTiers, turnId: host.turnId });
      if (state.drawerId === fromId && state.phase === "drawing")
        transport.sendTo(fromId, { t: "yourWord", word: host.word, turnId: host.turnId });
      if (state.mode === "telefono") {
        sendChainTaskTo(fromId);
        resendChainRevealTo(fromId);
      }
    }
    broadcastState();
  }

  /* ============================================================
     INVITADO
     ============================================================ */
  function joinRoom(code) {
    role = "guest";
    roomCode = code;
    state = blankState();
    myPrivate = {};
    resetGallery();
    resetChainLocal();
    resetSoundBaseline();
    prevPhase = null;
    board.reset();
    showScreen("lobby");
    render();
    setConnStatus("Buscando la sala " + net.formatCode(code) + "…", "");
    transport = net.createTransport({
      code: code, isHost: false, playerId: me.id,
      onMessage: onHostMessage,
      onStatus: onTransportStatus
    });

    var welcomed = false;
    var helloTimer = setInterval(function () {
      if (welcomed || role !== "guest") { clearInterval(helloTimer); return; }
      if (transport && transport.hasHostKey()) {
        transport.sendToHost({ t: "hello", name: me.name, face: me.face,
                               color: me.color, token: me.token });
      }
    }, 1800);
    var pingTimer = setInterval(function () {
      if (role === "guest" && transport) transport.sendToHost({ t: "ping" });
    }, 5000);
    var hostSeenAt = Date.now();
    var watchdog = setInterval(function () {
      if (role !== "guest") { clearInterval(watchdog); return; }
      if (!welcomed && Date.now() - hostSeenAt > 30000) {
        clearInterval(watchdog);
        leaveToHome("No se ha encontrado esa sala. Revisa el código y que el anfitrión tenga la página abierta.");
      } else if (welcomed && Date.now() - hostSeenAt > 25000) {
        clearInterval(watchdog);
        leaveToHome("El anfitrión ha cerrado la sala.");
      }
    }, 3000);
    guestTimers = [helloTimer, pingTimer, watchdog];
    joinRoom.markWelcomed = function () { welcomed = true; hostSeenAt = Date.now(); };
    joinRoom.markHostSeen = function () { hostSeenAt = Date.now(); };
  }

  function onHostMessage(msg, fromId) {
    if (role !== "guest" || !msg) return;
    if (joinRoom.markHostSeen) joinRoom.markHostSeen();
    if (msg.t === "hostHello") return;
    if (msg.t === "hostConflict") {
      leaveToHome("Algo raro ha pasado con esa sala. Inténtalo de nuevo.");
      return;
    }
    if (msg.t === "reject") { leaveToHome(msg.reason || "No has podido entrar."); return; }
    if (msg.t === "welcome") {
      if (joinRoom.markWelcomed) joinRoom.markWelcomed();
      resetSoundBaseline();
      applyState(msg.state);
      var welcomeGallery = sanitizeGallery(msg.gallery);
      if (welcomeGallery && welcomeGallery.length >= gallery.length)
        gallery = welcomeGallery;
      board.setActions(msg.actions || []);
      setConnStatus("Dentro de la sala.", "ok");
      showScreen(state.phase === "lobby" ? "lobby" : "game");
      render();
      return;
    }
    if (msg.t === "state") { applyState(msg.state); render(); return; }
    if (msg.t === "gallery") {
      /* Solo vale para la partida que acaba de terminar. */
      var received = sanitizeGallery(msg.items);
      if (state && (state.phase === "podium" || state.phase === "reveal") &&
          received && received.length >= gallery.length) {
        gallery = received;
        if (state.phase === "podium" && !galleryShownAtPodium) openGallery();
        else render();
      }
      return;
    }
    if (msg.t === "draw") {
      if (msg.from === me.id) return;
      /* Trazos con secuencia: los de la palabra siguiente esperan
         a que llegue su estado; los de la anterior se descartan. */
      if (typeof msg.seq === "number" && state &&
          state.mode === "teams") {
        if (msg.seq < state.wordSeq) return;
        if (msg.seq > state.wordSeq) {
          pendingDraws.push(msg.action);
          if (pendingDraws.length > 300) pendingDraws.shift();
          return;
        }
      }
      board.addAction(msg.action);
      return;
    }
    if (msg.t === "undo") {
      if (typeof msg.seq === "number" && state &&
          state.mode === "teams" && msg.seq !== state.wordSeq) return;
      board.popLast();
      return;
    }
    if (msg.t === "choices") {
      myPrivate = { choices: msg.choices,
        tiers: msg.tiers || msg.choices.map(function (w) {
          return words.difficulty(w);
        }) };
      render();
      return;
    }
    if (msg.t === "botSaid") {
      correctAttention = true;
      playSound("botShout");
      toast(msg.name + " lo ha adivinado: pulsa " +
        (state && state.mode === "classic" ? "«¡Acertó!»" : "«¡ACERTAMOS!»"));
      render();
      return;
    }
    if (msg.t === "wordDone") {
      /* Dibujo terminado en modo equipos: al pase final. */
      var item = sanitizeGallery([{
        word: msg.result && msg.result.word,
        drawerName: msg.drawerName,
        drawerFace: msg.drawerFace,
        winnerName: msg.result && msg.result.status === "hit"
          ? "Equipo " + teamInfo(msg.result.team).name : "",
        round: state ? state.round : 1,
        actions: msg.actions || []
      }]);
      if (item && item.length && item[0].actions.length)
        gallery.push(item[0]);
      return;
    }
    if (msg.t === "correctTimeout") {
      correctPickerRequested = false;
      correctPickQueued = null;
      correctPickerDismissedTurn = state ? state.turnId : -1;
      $("correct-modal").hidden = true;
      toast("Se acabó el tiempo para elegir: el reloj sigue");
      return;
    }
    if (msg.t === "correctRejected") {
      if (state && state.phase === "drawing" && state.awaitingWinner) {
        toast("Esa persona ya no está: elige otra");
        correctPickerRequested = true;
        correctPickerDismissedTurn = -1;
        correctPickQueued = null;
        openCorrectPicker();
      } else {
        correctPickerRequested = false;
        correctPickQueued = null;
        correctPickerDismissedTurn = state ? state.turnId : -1;
        $("correct-modal").hidden = true;
        toast("El turno ya ha terminado");
      }
      return;
    }
    if (msg.t === "yourWord") { myPrivate = { word: msg.word }; render(); return; }
    if (msg.t === "chainTask") { applyChainTask(msg.task); return; }
    if (msg.t === "chainAlbum") {
      /* Solo se exporta el álbum que este dispositivo pidió. */
      if (msg.album && msg.album.album === chainSavePendingAlbum) {
        chainSavePendingAlbum = -1;
        exportChainAlbum(msg.album);
      }
      return;
    }
    if (msg.t === "chainRevealDraw") {
      var clean = sanitizeGallery([{ actions: msg.actions }]);
      var draw = { album: msg.album, step: msg.step,
                   actions: clean && clean.length ? clean[0].actions : [] };
      if (state && state.mode === "telefono" &&
          state.phase === "chainReveal" && state.chainReveal &&
          msg.album === state.chainReveal.album &&
          msg.step === state.chainReveal.step) {
        board.setActions(draw.actions);
        chainRevealDrawKey = msg.album + ":" + msg.step;
        render();
      } else pendingChainRevealDraw = draw;
      return;
    }
    if (msg.t === "reaction") {
      if (msg.from !== me.id) showReaction(playerById(msg.from), msg.kind);
      return;
    }
    if (msg.t === "botAttempt") {
      var attempter = playerById(msg.from);
      if (attempter && attempter.isBot && state &&
          state.mode === "classic" && state.phase === "drawing" &&
          typeof msg.word === "string")
        showBotAttempt(attempter, msg.word.slice(0, 40));
      return;
    }
    if (msg.t === "sound") { playSound(msg.kind); return; }
    if (msg.t === "hostBye") { leaveToHome("El anfitrión ha cerrado la sala."); }
  }

  var lastTurnId = -1;
  function applyState(next) {
    if (!next) return;
    var wasLobby = state && state.phase === "lobby";
    /* Partida nueva: la galería anterior ya no vale. */
    if (next.phase === "choosing" && state &&
        (state.phase === "podium" || state.phase === "lobby"))
      resetGallery();
    /* Partida nueva de Teléfono roto: fuera lo de la anterior. */
    if (next.mode === "telefono" && next.phase === "chainWrite" &&
        next.chainStep === 0 && state &&
        (state.phase === "lobby" || state.phase === "chainReveal" ||
         state.phase === "podium")) {
      resetGallery();
      resetChainLocal();
      myPrivate = {};
    }
    var prevWordSeq = state ? state.wordSeq : null;
    state = next;
    deadline = Date.now() + (next.timeLeft || 0) * 1000;
    passUnlockAt = Date.now() + (next.passLockMs || 0);
    if (next.turnId !== undefined && next.turnId !== lastTurnId) {
      if (lastTurnId !== -1 &&
          (next.phase === "choosing" || next.phase === "ready" ||
           next.phase === "roll" || next.phase === "moving" ||
           next.phase === "chainWrite" ||
           next.phase === "chainDraw")) board.reset();
      lastTurnId = next.turnId;
      correctAttention = false;
      if (state.drawerId !== me.id) myPrivate = {};
    }
    /* Palabra nueva en equipos: lienzo limpio para la siguiente. */
    if (next.mode === "teams" && next.phase === "drawing" &&
        prevWordSeq !== null && next.wordSeq !== prevWordSeq) {
      board.reset();
      correctAttention = false;
      if (state.drawerId !== me.id) myPrivate = {};
      pendingDraws.forEach(function (a) { board.addAction(a); });
      pendingDraws = [];
    }
    if (wasLobby && next.phase !== "lobby") showScreen("game");
    if (!wasLobby && next.phase === "lobby") showScreen("lobby");
    if (pendingChainTask && next.mode === "telefono" &&
        pendingChainTask.step === next.chainStep &&
        (next.phase === "chainWrite" || next.phase === "chainDraw")) {
      var task = pendingChainTask;
      pendingChainTask = null;
      applyChainTask(task);
    }
    if (pendingChainRevealDraw && next.mode === "telefono" &&
        next.phase === "chainReveal" && next.chainReveal &&
        pendingChainRevealDraw.album === next.chainReveal.album &&
        pendingChainRevealDraw.step === next.chainReveal.step) {
      board.setActions(pendingChainRevealDraw.actions);
      chainRevealDrawKey = pendingChainRevealDraw.album + ":" +
        pendingChainRevealDraw.step;
      pendingChainRevealDraw = null;
    }
  }

  function onTransportStatus(status) {
    if (role === "host") {
      if (status === "online")
        setConnStatus("Sala abierta. Comparte el código con tus amigos.", "ok");
      else if (status === "failed")
        setConnStatus("Sin conexión con el relevo: revisa tu internet. Los bots siguen funcionando.", "bad");
      else setConnStatus("Conectando la sala…", "");
    } else if (role === "guest") {
      if (status === "failed")
        setConnStatus("Sin conexión con el relevo: revisa tu internet.", "bad");
      else if (status === "online" && state && !state.players.length)
        setConnStatus("Buscando la sala " + net.formatCode(roomCode) + "…", "");
    }
  }
  function setConnStatus(text, cls) {
    var el = $("conn-status");
    el.textContent = text;
    el.className = "conn-status " + (cls || "");
  }

  /* ---------- Acciones del jugador local ---------- */
  function sendDrawAction(action) {
    if (action.k === "f") playSound("fill");
    else if (action.k === "g") playSound("pop");
    else if (action.k === "s" && action.id !== lastStrokeSoundId) {
      lastStrokeSoundId = action.id;
      playSound("pencil");
    }
    /* En Teléfono roto tu dibujo es privado hasta la revelación:
       no sale de tu dispositivo hasta que entregas el paso. */
    if (state && state.mode === "telefono") return;
    if (role === "host") {
      noteInk(action);
      if (transport)
        transport.publishPublic({ t: "draw", from: me.id, action: action,
          seq: host.wordSeq });
    } else if (role === "guest" && transport) {
      transport.sendToHost({ t: "draw", action: action,
        seq: state ? state.wordSeq : 0 });
    }
  }
  function requestUndo() {
    if (state && state.mode === "telefono") {
      if (state.phase === "chainDraw" && myPrivate.chain &&
          myPrivate.chain.step === state.chainStep &&
          chainDoneStep !== state.chainStep) {
        playSound("undo");
        board.popLast();
      }
      return;
    }
    if (!state || state.drawerId !== me.id || state.phase !== "drawing") return;
    playSound("undo");
    if (role === "host") {
      board.popLast();
      if (transport) transport.publishPublic({ t: "undo", from: me.id,
        seq: host.wordSeq });
    } else if (transport) transport.sendToHost({ t: "undo" });
  }
  function requestClear() {
    if (state && state.mode === "telefono") {
      if (state.phase === "chainDraw" && myPrivate.chain &&
          myPrivate.chain.step === state.chainStep &&
          chainDoneStep !== state.chainStep) {
        playSound("clear");
        board.clearAll();
      }
      return;
    }
    if (!state || state.drawerId !== me.id || state.phase !== "drawing") return;
    playSound("clear");
    if (role === "host") {
      var action = { k: "clear" };
      board.addAction(action);
      if (transport)
        transport.publishPublic({ t: "draw", from: me.id, action: action,
          seq: host.wordSeq });
    } else if (transport) {
      board.addAction({ k: "clear" });
      transport.sendToHost({ t: "clear" });
    }
  }
  /* «¡Acertó!»: abre el selector de nombres y pausa el reloj. */
  /* Feedback en el dedo: el botón responde al instante, sin
     esperar a que el anfitrión confirme el acierto o la pasada. */
  function pressFeedback(el) {
    if (el) {
      el.classList.remove("btn-pressed");
      void el.offsetWidth;
      el.classList.add("btn-pressed");
    }
    if (navigator.vibrate) {
      try { navigator.vibrate(12); } catch (e) { /* sin vibración */ }
    }
  }
  function pressCorrectButton() {
    if (!state || state.phase !== "drawing" || state.drawerId !== me.id) return;
    correctAttention = false;
    /* El selector queda pedido desde ya: si dibujo como
       invitado, la pausa del anfitrión tarda un viaje en
       confirmarse y el render no debe cerrarlo mientras tanto. */
    correctPickerRequested = true;
    correctPickerDismissedTurn = -1;
    correctPickQueued = null;
    openCorrectPicker();
    if (role === "host") {
      if (!pressCorrect(me.id)) correctPickerRequested = false;
    } else if (transport) transport.sendToHost({ t: "correctPressed" });
    render();
  }
  /* «¡Lo he adivinado!»: solo sale en el clásico cuando dibuja
     un bot. El anfitrión decide quién lo ha dicho primero. */
  function pressGuessedButton() {
    if (!state || state.mode !== "classic" ||
        state.phase !== "drawing" || state.drawerId === me.id) return;
    var d = drawer();
    if (!d || !d.isBot) return;
    pressFeedback($("btn-guessed"));
    if (role === "host") claimGuess(me.id);
    else if (transport) transport.sendToHost({ t: "iGuessed" });
    render();
  }
  function openCorrectPicker() {
    correctListSig = "";
    $("correct-modal").hidden = false;
    renderCorrectPicker();
    var first = $("correct-list").querySelector("button");
    if (first) first.focus();
  }
  function renderCorrectPicker() {
    if ($("correct-modal").hidden || !state) return;
    var points = state.pendingPoints;
    var drawerPoints = state.pendingDrawerPoints;
    var breakdown;
    if (points) {
      breakdown = fmtPoints(state.pendingBase) + " de la palabra + " +
        fmtPoints(state.pendingTimeBonus) + " por el tiempo que quedaba";
    } else {
      var left = Math.max(0, (deadline - Date.now()) / 1000);
      var frac = Math.max(0, Math.min(1, left / (state.duration || 70)));
      var base = state.basePoints || DIFFICULTIES[0].points;
      var bonus = timeBonusForFrac(frac);
      points = base + bonus;
      drawerPoints = base;
      breakdown = fmtPoints(base) + " de la palabra + " +
        fmtPoints(bonus) + " por el tiempo que quedaba";
    }
    $("correct-points").textContent = fmtPoints(points) +
      " puntos para quien lo ha adivinado (" + breakdown + ") y " +
      fmtPoints(drawerPoints) + " para ti por dibujarla. " +
      "El tiempo está en pausa mientras eliges.";
    var guessers = state.players.filter(function (p) {
      return p.id !== state.drawerId && (p.connected || p.isBot) && !p.guessed;
    });
    var sig = guessers.map(function (p) { return p.id; }).join(",");
    if (sig === correctListSig) return;
    correctListSig = sig;
    $("correct-list").innerHTML = guessers.length
      ? guessers.map(function (p) {
          return '<button type="button" data-player-id="' + escapeHtml(p.id) +
            '">' + avatarHtml(p) + '<span class="p-name">' +
            escapeHtml(p.name) + "</span>" +
            (p.isBot ? '<span class="tag">Bot</span>' : "") + "</button>";
        }).join("")
      : '<p class="correct-empty">No queda nadie que pueda haber acertado.</p>';
  }
  function pickWinner(playerId) {
    if (role === "host") {
      if (confirmCorrect(me.id, playerId)) {
        correctPickerRequested = false;
        correctPickerDismissedTurn = state ? state.turnId : -1;
        $("correct-modal").hidden = true;
      } else toast("Esa persona ya no está: elige otra");
    } else if (transport) {
      if (state && state.awaitingWinner) {
        correctPickerRequested = false;
        correctPickerDismissedTurn = state.turnId;
        $("correct-modal").hidden = true;
        transport.sendToHost({ t: "awardCorrect", playerId: playerId });
      } else {
        /* Elegido antes de que el anfitrión confirme la pausa:
           el nombre espera en cola y sale en cuanto llegue,
           para que no se pierda por llegar demasiado pronto. */
        correctPickQueued = playerId;
      }
    }
  }
  function cancelCorrectPicker() {
    if ($("correct-modal").hidden) return;
    correctPickerRequested = false;
    correctPickQueued = null;
    correctPickerDismissedTurn = state ? state.turnId : -1;
    $("correct-modal").hidden = true;
    if (role === "host") cancelCorrect(me.id);
    else if (role === "guest" && transport)
      transport.sendToHost({ t: "cancelCorrect" });
  }
  function pickWord(index) {
    if (role === "host") chooseWord(me.id, index);
    else if (transport) transport.sendToHost({ t: "choose", index: index });
  }
  /* Botones de los modos nuevos: ¡ACERTAMOS!, pasar, empezar
     el turno y tirar el dado. Viajan con
     la secuencia de la palabra para que un doble toque no
     acierte la siguiente. */
  function pressTeamCorrect() {
    if (!state || state.phase !== "drawing") return;
    correctAttention = false;
    pressFeedback($("btn-team-correct"));
    if (role === "host") {
      if (state.mode === "teams") teamWordDone("hit", me.id, state.wordSeq);
      else if (state.mode === "sixty") sixtyDone(true, me.id, state.wordSeq);
    } else if (transport) {
      transport.sendToHost({
        t: state.mode === "sixty" ? "sixtyCorrect" : "teamCorrect",
        seq: state.wordSeq });
    }
    render();
  }
  function pressPass() {
    if (!state || state.phase !== "drawing" ||
        (state.mode !== "teams" && state.mode !== "sixty"))
      return;
    if (state.mode === "teams" && Date.now() < passUnlockAt) {
      playSound("error");
      toast("Dale unos segundos a la palabra antes de pasarla");
      return;
    }
    correctAttention = false;
    pressFeedback($("btn-pass"));
    passSoundAt = Date.now();
    if (role === "host") {
      if (state.mode === "teams")
        teamWordDone("pass", me.id, state.wordSeq);
      else sixtyDone(false, me.id, state.wordSeq);
    } else if (transport) {
      transport.sendToHost({ t: "passWord", seq: state.wordSeq });
    }
    render();
  }
  function pressReady() {
    if (!state || state.phase !== "ready") return;
    if (role === "host") {
      if (state.mode === "teams") startTeamDrawing(me.id);
      else if (state.mode === "sixty") startSixtyChallenge(me.id);
    } else if (transport) transport.sendToHost({ t: "startTurn" });
  }
  /* Reacciones: las manda quien no está jugando porque no es su
     turno. En el clásico, quien adivina no tiene botón y puede
     reaccionar; en equipos y 60 segundos, los equipos/parejas que
     esperan. Al revelar y en el podio puede reaccionar todo el
     mundo. Nunca hay chat: solo estos iconos. */
  function playerCanReact(p) {
    if (!state || !p || p.isBot) return false;
    if (state.phase === "lobby") return false;
    /* Teléfono roto: sin reacciones en ningún paso ni en la
       revelación; el lienzo manda y nada flota sobre él. */
    if (state.mode === "telefono") return false;
    if (state.phase === "reveal" || state.phase === "podium") return true;
    if ((state.mode || "classic") === "classic")
      return p.id !== state.drawerId;
    return typeof p.team === "number" && p.team >= 0 &&
      p.team !== state.activeTeam;
  }
  function iCanReact() {
    return playerCanReact(playerById(me.id) ||
      { id: me.id, team: myTeam(), isBot: false });
  }
  function sendReaction(kind, btn) {
    if (!reactionByKind(kind) || !iCanReact() || galleryOpen) return;
    var now = Date.now();
    if (now - lastReactionSentAt < 650) return;
    lastReactionSentAt = now;
    pressFeedback(btn);
    playSound("pop");
    if (role === "host") {
      showReaction(playerById(me.id), kind);
      if (transport) transport.publishPublic(
        { t: "reaction", from: me.id, kind: kind });
    } else if (transport) {
      /* El anfitrión comprueba que de verdad te toca esperar y lo
         reparte; tu burbuja sale ya, sin esperar al viaje. */
      showReaction(playerById(me.id), kind);
      transport.sendToHost({ t: "reaction", kind: kind });
    }
  }
  /* Burbuja pequeña por el borde derecho: avatar, icono y nombre
     corto. Sube, se queda un instante y se va. Como mucho unas
     pocas a la vez para que nunca tapen el dibujo ni la palabra. */
  function showReaction(player, kind) {
    var reaction = reactionByKind(kind);
    if (!reaction || !player || galleryOpen) return;
    if (state && state.mode === "telefono") return;
    var layer = $("reaction-layer");
    if (!layer || $("screen-game").hidden) return;
    while (layer.children.length >= 5)
      layer.removeChild(layer.firstChild);
    var bubble = document.createElement("div");
    bubble.className = "reaction-bubble";
    bubble.style.setProperty("--drift",
      (Math.random() * 14 - 7).toFixed(0) + "px");
    bubble.innerHTML = avatarHtml(player, "reaction-avatar") +
      '<span class="reaction-icon">' + reaction.svg + "</span>" +
      '<span class="reaction-name">' +
      escapeHtml(String(player.name || "").slice(0, 10)) + "</span>";
    layer.appendChild(bubble);
    setTimeout(function () {
      if (bubble.parentNode) bubble.parentNode.removeChild(bubble);
    }, reducedMotion ? 1600 : 2700);
  }
  /* Burbuja de intento de un bot: avatar, nombre y la palabra que
     ha dicho, por el mismo borde que las reacciones. */
  function showBotAttempt(player, word) {
    if (!player || !word || galleryOpen) return;
    var layer = $("reaction-layer");
    if (!layer || $("screen-game").hidden) return;
    while (layer.children.length >= 5)
      layer.removeChild(layer.firstChild);
    var bubble = document.createElement("div");
    bubble.className = "reaction-bubble attempt-bubble";
    bubble.style.setProperty("--drift",
      (Math.random() * 14 - 7).toFixed(0) + "px");
    bubble.innerHTML = avatarHtml(player, "reaction-avatar") +
      '<span class="attempt-name">' +
      escapeHtml(String(player.name || "").slice(0, 10)) + "</span>" +
      '<span class="attempt-word">¿' + escapeHtml(word) + "?</span>";
    layer.appendChild(bubble);
    setTimeout(function () {
      if (bubble.parentNode) bubble.parentNode.removeChild(bubble);
    }, reducedMotion ? 1600 : 2700);
  }
  function pressRoll() {
    if (!state || state.phase !== "roll") return;
    if (role === "host") rollDice(me.id);
    else if (transport) transport.sendToHost({ t: "rollDice" });
  }

  function openLeaveConfirm() {
    if (!role) return;
    $("leave-title").textContent = role === "host"
      ? "¿Cerrar la sala?" : "¿Salir de la sala?";
    $("leave-text").textContent = role === "host"
      ? "Eres el anfitrión: si sales, la sala se cierra para todo el mundo."
      : "Saldrás de la partida y tu sitio quedará libre.";
    $("btn-leave-confirm").textContent = role === "host"
      ? "Cerrar la sala" : "Salir";
    $("leave-modal").hidden = false;
    $("btn-leave-cancel").focus();
  }
  function closeLeaveConfirm() { $("leave-modal").hidden = true; }
  function leaveToHome(message) {
    closeLeaveConfirm();
    if (role === "host" && transport)
      transport.publishPublic({ t: "hostBye" });
    if (role === "guest" && transport)
      transport.sendToHost({ t: "leave" });
    if (host) {
      clearInterval(host.heartbeatTimer);
      clearInterval(host.tickTimer);
      stopBotDrawing();
      clearChainBotTimers();
    }
    resetChainLocal();
    guestTimers.forEach(clearInterval);
    guestTimers = [];
    if (transport) transport.close();
    transport = null;
    role = null;
    host = null;
    state = null;
    myPrivate = {};
    correctAttention = false;
    $("reaction-layer").innerHTML = "";
    if (voice) voice.cancel(); /* corta la cola al salir */
    resetGallery();
    resetSoundBaseline();
    seatsSig = ""; knownSeatIds = {};
    playersSig = ""; choicesSig = ""; revealSig = ""; podiumSig = "";
    lastWordText = "";
    $("screen-game").classList.remove("gallery-mode");
    prevPhase = null;
    correctPickerRequested = false;
    correctPickerDismissedTurn = -1;
    correctPickQueued = null;
    $("correct-modal").hidden = true;
    lastTurnId = -1;
    showScreen("home");
    if (message) {
      playSound("error");
      var err = $("home-error");
      err.textContent = message;
      err.hidden = false;
    }
  }

  /* ============================================================
     PASE FINAL DE DIBUJOS
     ============================================================ */
  function resetGallery() {
    gallery = [];
    galleryCapturedTurn = -1;
    galleryOpen = false;
    galleryIndex = 0;
    galleryShownAtPodium = false;
    galleryAutoIntro = false;
    clearTimeout(galleryTimer); galleryTimer = null;
    clearTimeout(galleryCaptureTimer); galleryCaptureTimer = null;
    $("gallery-caption").hidden = true;
    $("screen-game").classList.remove("gallery-mode");
  }

  /* Al revelarse la palabra, cada dispositivo guarda el dibujo del
     turno con su palabra y quién lo dibujó. Se espera un poco por
     si algún trazo llega tarde por el relevo. */
  function scheduleGalleryCapture() {
    if (!state || state.phase !== "reveal" ||
        state.turnId === galleryCapturedTurn || galleryCaptureTimer)
      return;
    galleryCaptureTimer = setTimeout(function () {
      galleryCaptureTimer = null;
      captureDrawing();
    }, 700);
  }
  function captureWordDrawing(word, d, winnerName) {
    var actions = board.getActions();
    if (!actions.length) return; /* sin dibujar: no pasa al pase */
    gallery.push({
      word: word || "",
      drawerName: d ? d.name : "—",
      drawerColor: d ? d.color : FACES[0].bg,
      drawerFace: d && validFace(d.face) ? d.face : 0,
      winnerName: winnerName || "",
      round: state ? state.round : 1,
      actions: actions.map(function (a) {
        if (a.k === "s")
          return { k: "s", id: a.id, c: a.c, w: a.w, sm: a.sm ? 1 : 0,
                   pts: a.pts.map(function (p) { return p.slice(); }) };
        if (a.k === "f") return { k: "f", c: a.c, x: a.x, y: a.y };
        if (a.k === "g")
          return { k: "g", shape: a.shape, c: a.c, w: a.w,
                   x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1,
                   fill: a.fill ? 1 : 0 };
        return { k: "clear" };
      })
    });
  }
  function captureDrawing() {
    if (!state || state.phase !== "reveal" ||
        state.turnId === undefined ||
        state.turnId === galleryCapturedTurn)
      return;
    /* En equipos cada palabra ya se guardó al terminar; en 60
       segundos solo pasan las pruebas de dibujo. */
    if (state.mode === "teams") return;
    if (state.mode === "sixty" && state.category !== "dibujo") return;
    galleryCapturedTurn = state.turnId;
    var winner = playerById(state.winnerId);
    captureWordDrawing(state.revealWord || "", drawer(),
      state.mode === "sixty"
        ? (state.challengeSuccess
            ? "Equipo " + teamInfo(state.activeTeam).name : "")
        : winner ? winner.name : "");
  }

  /* Versión ligera para enviarla a la sala: fuera lo borrado y
     trazos con menos puntos, hasta que quepa en un mensaje. */
  function compactActions(actions, step) {
    var out = [];
    actions.forEach(function (a) {
      if (a.k === "clear") { out = []; return; }
      if (a.k === "f") { out.push({ k: "f", c: a.c, x: a.x, y: a.y }); return; }
      if (a.k === "g") {
        out.push({ k: "g", shape: a.shape, c: a.c, w: a.w,
                   x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1,
                   fill: a.fill ? 1 : 0 });
        return;
      }
      if (a.k !== "s" || !a.pts.length) return;
      var pts = [];
      a.pts.forEach(function (p, i) {
        if (i === 0 || i === a.pts.length - 1) { pts.push(p); return; }
        var last = pts[pts.length - 1];
        var dx = p[0] - last[0], dy = p[1] - last[1];
        if (dx * dx + dy * dy >= step * step) pts.push(p);
      });
      out.push({ k: "s", c: a.c, w: a.w, sm: a.sm ? 1 : 0, pts: pts });
    });
    return out;
  }
  function compactGallery() {
    if (!gallery.length) return null;
    var steps = [8, 16, 28, 45, 70];
    for (var i = 0; i < steps.length; i++) {
      var items = gallery.map(function (g) {
        return { word: g.word, drawerName: g.drawerName,
                 drawerColor: g.drawerColor, drawerFace: g.drawerFace,
                 winnerName: g.winnerName,
                 round: g.round, actions: compactActions(g.actions, steps[i]) };
      });
      if (JSON.stringify(items).length <= 150000) return items;
    }
    return null; /* demasiado grande: cada uno ve los que guardó */
  }

  /* La galería puede llegar del anfitrión por el relevo: se valida
     campo a campo antes de pintarla, como cualquier dato ajeno. */
  function sanitizeGallery(items) {
    if (!Array.isArray(items)) return null;
    var hex = /^#[0-9a-fA-F]{6}$/;
    var num = function (v, min, max) {
      v = Number(v);
      return isFinite(v) ? Math.max(min, Math.min(max, v)) : min;
    };
    var text = function (v, max) {
      return typeof v === "string" ? v.slice(0, max) : "";
    };
    return items.slice(0, 60).map(function (g) {
      if (!g || typeof g !== "object") return null;
      var face = validFace(g.drawerFace) ? g.drawerFace : 0;
      var actions = Array.isArray(g.actions)
        ? g.actions.slice(0, 4000).map(function (a) {
            if (!a || typeof a !== "object") return null;
            if (a.k === "clear") return { k: "clear" };
            if (a.k === "f")
              return { k: "f", c: hex.test(a.c) ? a.c : "#22223a",
                       x: num(a.x, 0, 1000), y: num(a.y, 0, 1000) };
            if (a.k === "g") {
              var shapes = ["circle", "rect", "tri", "line", "arrow",
                            "star", "heart", "diamond"];
              if (shapes.indexOf(a.shape) < 0) return null;
              return { k: "g", shape: a.shape,
                       c: hex.test(a.c) ? a.c : "#22223a",
                       w: num(a.w, 1, 60),
                       x0: num(a.x0, 0, 1000), y0: num(a.y0, 0, 1000),
                       x1: num(a.x1, 0, 1000), y1: num(a.y1, 0, 1000),
                       fill: a.fill ? 1 : 0 };
            }
            if (a.k !== "s" || !Array.isArray(a.pts)) return null;
            return { k: "s", c: hex.test(a.c) ? a.c : "#22223a",
                     w: num(a.w, 1, 80), sm: a.sm ? 1 : 0,
                     pts: a.pts.slice(0, 5000).map(function (p) {
                       var clean = [num(p && p[0], 0, 1000),
                                    num(p && p[1], 0, 1000)];
                       if (p && isFinite(p[2])) clean.push(num(p[2], 1, 90));
                       return clean;
                     }) };
          }).filter(Boolean)
        : [];
      return {
        word: text(g.word, 40),
        drawerName: text(g.drawerName, 16) || "—",
        drawerColor: FACES[face].bg,
        drawerFace: face,
        winnerName: text(g.winnerName, 16),
        round: Math.floor(num(g.round, 1, 99)),
        actions: actions
      };
    }).filter(Boolean);
  }

  /* El pase final pasa solo, pero a ritmo según cuántos dibujos
     haya y con controles en cada dispositivo: anterior,
     siguiente o saltar a la clasificación. Con sala llena ya no
     son tres minutos sin poder hacer nada. */
  function openGallery() {
    if (!gallery.length || !state || state.phase !== "podium") return;
    galleryOpen = true;
    galleryShownAtPodium = true;
    galleryIndex = 0;
    showGalleryItem();
    render();
  }
  function closeGallery() {
    if (!galleryOpen) return;
    galleryOpen = false;
    galleryAutoIntro = false;
    clearTimeout(galleryTimer); galleryTimer = null;
    duckMusic();
    playSound("classification");
    confettiBurst(130);
    if (state) render();
  }
  function showGalleryItem() {
    var item = gallery[galleryIndex];
    if (!item) return;
    board.setActions(item.actions);
    $("gallery-word").textContent = item.word;
    $("gallery-drawer").textContent = item.drawerName;
    $("gallery-count").textContent =
      (galleryIndex + 1) + " de " + gallery.length;
    $("btn-gallery-prev").disabled = galleryIndex === 0;
    $("btn-gallery-next").textContent =
      galleryIndex >= gallery.length - 1 ? "Clasificación" : "Siguiente";
    $("gallery-caption").hidden = false;
    /* Cada dibujo entra con su saltito y su sonido. */
    [$("canvas-wrap"), $("gallery-caption")].forEach(function (el) {
      el.classList.remove("gallery-swap");
      void el.offsetWidth;
      el.classList.add("gallery-swap");
    });
    playSound("gallery",
      galleryAutoIntro && galleryIndex === 0 ? { delay: 0.55 } : null);
    galleryAutoIntro = false;
    scheduleGalleryAdvance();
  }
  function scheduleGalleryAdvance() {
    clearTimeout(galleryTimer); galleryTimer = null;
    if (!galleryOpen) return;
    galleryTimer = setTimeout(function () {
      if (!galleryOpen) return;
      if (galleryIndex >= gallery.length - 1) closeGallery();
      else { galleryIndex++; showGalleryItem(); }
    }, gallerySeconds() * 1000);
  }
  function gallerySeconds() {
    if (gallery.length <= 12) return GALLERY_SECONDS;
    if (gallery.length <= 24) return 2.6;
    if (gallery.length <= 36) return 2.1;
    return 1.7;
  }
  function stepGallery(delta) {
    if (!galleryOpen) return;
    var next = galleryIndex + delta;
    if (next >= gallery.length) { closeGallery(); return; }
    galleryIndex = Math.max(0, next);
    showGalleryItem();
  }

  /* ============================================================
     PINTAR LA INTERFAZ
     ============================================================ */
  function showScreen(name) {
    $("screen-home").hidden = name !== "home";
    $("screen-lobby").hidden = name !== "lobby";
    $("screen-game").hidden = name !== "game";
    if (name === "game") requestAnimationFrame(fitCanvas);
    refreshMusic();
  }

  /* El avatar elegido, con su fondo. */
  function avatarHtml(player, cls) {
    var face = validFace(player.face) ? player.face : 0;
    return '<span class="avatar ' + (cls || "") + '" style="background:' +
      FACES[face].bg + '">' + faceSvg(face) + "</span>";
  }

  function render() {
    if (!state) return;
    noteStateSounds();
    if (state.phase !== prevPhase) {
      if (state.phase === "podium") galleryShownAtPodium = false;
      if (prevPhase === "podium" && state.phase !== "podium") {
        /* Otra partida o de vuelta a la sala: se cierra el pase. */
        galleryOpen = false;
        galleryAutoIntro = false;
        clearTimeout(galleryTimer); galleryTimer = null;
        $("gallery-caption").hidden = true;
        $("screen-game").classList.remove("gallery-mode");
      }
      prevPhase = state.phase;
    }
    $("room-code").textContent = net.formatCode(roomCode);
    $("game-room-code").textContent = net.formatCode(roomCode);
    renderLobby();
    renderGame();
    refreshMusic();
  }

  /* Firmas de lo ya pintado: repintar solo cuando algo cambia, para
     que las animaciones no se reinicien con cada latido de la sala. */
  var seatsSig = "", knownSeatIds = {};
  var playersSig = "", choicesSig = "", revealSig = "", podiumSig = "";
  var lastWordText = "";

  function renderLobby() {
    var players = state.players;
    var mode = state.mode || "classic";
    var teamMode = mode === "teams" || mode === "sixty";
    $("seats-count").textContent = "(" + players.length + "/" + MAX_PLAYERS + ")";
    $("seats").hidden = teamMode;
    $("team-board").hidden = !teamMode;
    if (!teamMode) {
      var sig = role + "|" + players.map(function (p) {
        return p.id + ":" + p.name + ":" + p.face + ":" + (p.isBot ? 1 : 0);
      }).join(",");
      if (sig !== seatsSig) {
        var firstPaint = seatsSig === "";
        seatsSig = sig;
        var html = players.map(function (p) {
          var tag = p.id === (role === "host" ? me.id : null) && role === "host"
            ? '<span class="tag" title="Anfitrión">♛</span>'
            : p.isBot ? '<span class="tag bot">Bot</span>'
            : p.id === me.id ? '<span class="tag">Tú</span>' : "";
          var isNew = !firstPaint && !knownSeatIds[p.id];
          return '<li class="seat' + (isNew ? " seat-new" : "") + '">' +
            avatarHtml(p) +
            '<span class="seat-name">' + escapeHtml(p.name) + "</span>" + tag + "</li>";
        }).join("");
        if (players.length < MAX_PLAYERS) {
          var free = MAX_PLAYERS - players.length;
          html += '<li class="seat empty">Quedan ' + free +
            (free === 1 ? " sitio libre" : " sitios libres") + "</li>";
        }
        $("seats").innerHTML = html;
        knownSeatIds = {};
        players.forEach(function (p) { knownSeatIds[p.id] = true; });
      }
    } else {
      /* Equipos agrupados por color. El anfitrión mueve a cada
         persona tocando el color del equipo al que va. */
      var tSig = role + "|" + mode + "|" + state.teamCount + "|" +
        players.map(function (p) {
          return [p.id, p.name, p.face, p.team, p.isBot ? 1 : 0,
                  p.connected ? 1 : 0].join(":");
        }).join(",");
      if (tSig !== seatsSig) {
        seatsSig = tSig;
        var board = "";
        for (var t = 0; t < state.teamCount; t++) {
          var info = teamInfo(t);
          var members = players.filter(function (p) { return p.team === t; });
          board += '<section class="team-card" style="--team:' + info.color +
            ';--team-dark:' + info.dark + ';--team-soft:' + info.soft + '">' +
            '<h4><span class="team-chip"></span>Equipo ' + info.name +
            ' <span class="team-count">(' + members.length + ")</span></h4>" +
            '<ul class="team-members">';
          if (!members.length)
            board += '<li class="team-empty">Sin gente todavía</li>';
          members.forEach(function (p) {
            var tag = role === "host" && p.id === me.id
              ? '<span class="tag" title="Anfitrión">♛</span>'
              : p.isBot ? '<span class="tag bot">Bot</span>'
              : p.id === me.id ? '<span class="tag">Tú</span>' : "";
            var move = "";
            if (role === "host") {
              move = '<span class="move-dots" role="group" aria-label="Mover a ' +
                escapeHtml(p.name) + ' de equipo">';
              for (var m = 0; m < state.teamCount; m++) {
                move += '<button type="button" class="move-dot' +
                  (m === t ? " current" : "") +
                  '" style="background:' + teamInfo(m).color +
                  '" data-move-player="' + escapeHtml(p.id) +
                  '" data-move-team="' + m +
                  '" aria-label="Mover a ' + escapeHtml(p.name) +
                  " al equipo " + teamInfo(m).name + '"' +
                  (m === t ? ' aria-current="true"' : "") + "></button>";
              }
              move += "</span>";
            }
            board += '<li class="team-member' +
              (!p.connected && !p.isBot ? " offline" : "") + '">' +
              avatarHtml(p) +
              '<span class="seat-name">' + escapeHtml(p.name) + "</span>" +
              tag + move + "</li>";
          });
          board += "</ul></section>";
        }
        $("team-board").innerHTML = board;
      }
    }

    var isHost = role === "host";
    $("host-settings").hidden = !isHost;
    $("guest-waiting").hidden = isHost;
    $("lobby-subtitle").textContent = isHost
      ? "Comparte el código para que entren tus amigos."
      : "Ya estás dentro. El anfitrión empezará cuando estéis todos.";
    if (isHost) {
      $("bots-count").textContent = botCount();
      Array.prototype.forEach.call(
        $("opt-mode").querySelectorAll("button"), function (btn) {
          btn.setAttribute("aria-checked",
            String(btn.getAttribute("data-value") === mode));
          btn.setAttribute("role", "radio");
        });
      $("setting-teams").hidden = !teamMode;
      $("setting-teams-label").textContent =
        mode === "sixty" ? "Parejas" : "Equipos";
      if (teamMode) {
        var maxTeams = mode === "sixty" ? 6 : 4;
        var optTeams = $("opt-teams");
        var wantSig = mode + ":" + maxTeams;
        if (optTeams.getAttribute("data-sig") !== wantSig) {
          optTeams.setAttribute("data-sig", wantSig);
          var btns = "";
          for (var n = 2; n <= maxTeams; n++)
            btns += '<button type="button" data-value="' + n + '">' + n + "</button>";
          optTeams.innerHTML = btns;
        }
        markSegmented(optTeams, host.settings.teamCount);
      }
      $("setting-rounds").hidden = mode === "sixty" || mode === "telefono";
      $("setting-words").hidden = mode === "telefono";
      /* En 60 segundos no hay ajuste de tiempo que valga. */
      $("setting-time").hidden = mode === "sixty";
      markSegmented($("opt-rounds"), host.settings.rounds);
      $("setting-time-label").textContent =
        mode === "teams" ? "Tiempo por equipo"
        : mode === "sixty" ? "Tiempo por prueba"
        : "Tiempo por dibujo";
      markSegmented($("opt-time"), host.settings.duration);
      var customTime = $("custom-time");
      if (document.activeElement !== customTime)
        customTime.value = host.settings.duration;
      customTime.classList.toggle("is-custom",
        [45, 70, 100].indexOf(host.settings.duration) < 0);
      $("btn-balance").hidden = !teamMode;
      $("settings-hint").textContent =
        mode === "telefono"
          ? "Todos a la vez: cada uno escribe una frase, el siguiente la dibuja y el siguiente escribe qué cree que es, en cadenas de 9 pasos como máximo por álbum. Al final presentas los álbumes paso a paso. Sin puntos. Añade bots si sois pocos: la cadena se deforma mejor con más gente. Mantén esta página abierta: tu dispositivo hace de anfitrión."
          : mode === "teams"
          ? "Cada equipo necesita al menos 2 personas. Mueve a la gente tocando los colores junto a su nombre, añade bots o equilibra de golpe. Tu dispositivo anuncia los turnos por voz: déjalo con volumen."
          : mode === "sixty"
          ? "Parejas de 2 (si sois impares, una pareja de 3 también vale). Mueve a la gente tocando los colores junto a su nombre. Con " + state.teamCount + " parejas el tablero tiene " + boardLength() + " casillas hasta la meta: cuantas más parejas, más largo. Cada prueba dura 60 segundos, ni uno más ni uno menos. Tu dispositivo anuncia el dado y las casillas por voz: déjalo con volumen."
          : "En cada ronda dibuja todo el mundo una vez. Con 13 personas, 1 ronda ya son 13 dibujos. Mantén esta página abierta mientras dure la partida: tu dispositivo hace de anfitrión.";
      var problem = startProblem();
      var startBtn = $("btn-start");
      startBtn.disabled = !!problem;
      startBtn.textContent = problem
        ? problem
        : "Empezar partida (" + players.length + " jugadores)";
    }
    var rounds = state.rounds || 2, duration = state.duration || 70;
    $("lobby-settings-summary").textContent =
      mode === "telefono"
        ? "Modo Teléfono roto · frase, dibujo, frase, dibujo… " +
          "9 pasos como máximo por álbum · " +
          duration + " segundos por dibujo y menos para escribir · " +
          "sin puntos: al final, los álbumes paso a paso."
        : mode === "teams"
        ? "Modo por equipos · " + state.teamCount + " equipos · " +
          rounds + (rounds === 1 ? " ronda" : " rondas") + " · " +
          duration + " segundos por equipo, a adivinar tantas palabras como podáis."
        : mode === "sixty"
        ? "Modo 60 segundos · " + state.teamCount + " parejas · " +
          duration + " segundos por prueba · tablero de " +
          boardLength() + " casillas hasta la meta."
        : rounds + (rounds === 1 ? " ronda" : " rondas") + " · " + duration +
          " segundos por dibujo · en cada ronda dibuja todo el mundo una vez.";
  }
  function markSegmented(container, value) {
    Array.prototype.forEach.call(container.querySelectorAll("button"), function (btn) {
      btn.setAttribute("aria-checked",
        String(Number(btn.getAttribute("data-value")) === value));
      btn.setAttribute("role", "radio");
    });
  }

  /* Dado 3D de verdad: un cubo con tres caras visibles (frente,
     arriba y derecha) y valores coherentes —las caras opuestas
     suman 7—. Las caras se construyen una sola vez y luego solo
     cambian los puntos, para que la animación de rodar no se
     reinicie en cada tirada. */
  var DICE_PIPS = {
    1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
  };
  var DICE_ORIENTATION = {
    1: [2, 3], 2: [1, 3], 3: [1, 2],
    4: [1, 5], 5: [1, 4], 6: [2, 4]
  }; /* frente -> [arriba, derecha] */
  function setDiceFaces(value) {
    var cube = document.querySelector("#dice .dice-cube");
    if (!cube) return;
    if (!cube.children.length) {
      ["front", "top", "right", "back", "bottom", "left"]
      .forEach(function (face) {
        var el = document.createElement("span");
        el.className = "dice-face face-" + face;
        for (var i = 0; i < 9; i++) {
          var pip = document.createElement("span");
          pip.className = "pip";
          el.appendChild(pip);
        }
        cube.appendChild(el);
      });
    }
    var front = Math.max(1, Math.min(6, value || 6));
    var top = DICE_ORIENTATION[front][0];
    var right = DICE_ORIENTATION[front][1];
    /* Las seis caras: al rodar se ven todas, y cada opuesta
       suma 7 con la suya. */
    var values = [front, top, right, 7 - front, 7 - top, 7 - right];
    Array.prototype.forEach.call(cube.children, function (face, f) {
      face.setAttribute("data-value", values[f]);
      var pips = DICE_PIPS[values[f]];
      Array.prototype.forEach.call(face.children, function (pip, i) {
        pip.classList.toggle("on", pips.indexOf(i) >= 0);
      });
    });
  }
  /* Tablero 3D de 60 segundos: camino en serpiente de 6 columnas
     y tantas filas como parejas haya más tres (salida arriba a la
     izquierda), cada casilla levantada con el color y el icono de
     su categoría y un peón por pareja que salta de casilla en
     casilla sobre la mesa. */
  function squareCenter(pos) {
    var row = Math.floor(pos / BOARD_COLS);
    var idx = pos % BOARD_COLS;
    var col = row % 2 ? BOARD_COLS - 1 - idx : idx;
    var rows = boardRows();
    var boardEl = $("board");
    var scene = boardEl && boardEl.parentElement;
    /* El centro real de la casilla, contando el marco de la
       mesa (trasero ancho para los peones de la salida) y los
       huecos entre casillas. Sin esto, la primera fila quedaba
       desplazada hacia fuera y los peones se salían por arriba.
       Los valores en cqw son los mismos que usa el CSS. */
    if (!boardEl || !scene || !boardEl.clientWidth ||
        !boardEl.clientHeight || !scene.clientWidth)
      return { x: (col + 0.5) / BOARD_COLS * 100,
               y: (row + 0.5) / rows * 100 };
    var cqw = scene.clientWidth / 100;
    var padX = 2.2 * cqw / boardEl.clientWidth * 100;
    var gapX = 1.4 * cqw / boardEl.clientWidth * 100;
    var cellW = (100 - padX * 2 - (BOARD_COLS - 1) * gapX) /
      BOARD_COLS;
    var padTop = 8.2 * cqw / boardEl.clientHeight * 100;
    var padBottom = 2.2 * cqw / boardEl.clientHeight * 100;
    var gapY = 1.4 * cqw / boardEl.clientHeight * 100;
    var cellH = (100 - padTop - padBottom - (rows - 1) * gapY) /
      rows;
    return {
      x: padX + col * (cellW + gapX) + cellW / 2,
      y: padTop + row * (cellH + gapY) + cellH / 2
    };
  }
  function boardHtml() {
    var html = '<div class="board-path" aria-hidden="true"></div>';
    for (var row = 0; row < boardRows(); row++) {
      for (var col = 0; col < BOARD_COLS; col++) {
        var idx = row % 2 ? BOARD_COLS - 1 - col : col;
        var pos = row * BOARD_COLS + idx;
        var isMeta = pos === boardLength();
        var catKey = pos === 0 ? null : categoryForSquare(pos);
        var cat = catKey ? CATEGORIES[catKey] : null;
        /* Un solo protagonista por casilla: el icono grande en
           el centro y el número pequeño en su esquina, sin
           flechas ni nombre de categoría (el nombre va en la
           leyenda bajo el tablero). Salida y meta llevan su
           palabra bajo el icono y nada más. */
        html += '<div class="board-square' + (isMeta ? " meta" : "") +
          (pos === 0 ? " start" : "") + '" data-pos="' + pos + '"' +
          (cat ? ' style="--cat:' + cat.color + '"' : "") + ">" +
          (pos === 0 || isMeta ? ""
            : '<span class="board-num">' + pos + "</span>") +
          '<span class="board-cat">' +
          (pos === 0
            ? '<svg viewBox="0 0 24 24"><path d="M5 21V4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M5 4h12l-3 4 3 4H5z" fill="currentColor"/></svg>'
            : isMeta
            ? '<svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4M12 14v3M8.5 20h7M10 17h4l.7 3H9.3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
            : cat.icon) + "</span>" +
          (pos === 0 ? '<span class="board-word">Salida</span>'
            : isMeta ? '<span class="board-word">Meta</span>' : "") +
          "</div>";
      }
    }
    html += '<div class="board-tokens-layer" aria-hidden="true"></div>';
    return html;
  }

  var boardAnim = { key: "", timer: null, display: null };
  /* Peón de juego de mesa en SVG: cabeza esférica con brillo,
     cuello, cuerpo cónico y peana, todo con el color del equipo
     en degradado para que se vea con volumen. */
  function pawnSvg(teamId) {
    var info = teamInfo(teamId);
    var body = "pawn-body-" + teamId, head = "pawn-head-" + teamId;
    return '<svg viewBox="0 0 48 64" aria-hidden="true">' +
      "<defs>" +
      '<linearGradient id="' + body + '" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" style="stop-color:color-mix(in srgb,' + info.color + ' 45%,#ffffff)"/>' +
      '<stop offset="0.45" stop-color="' + info.color + '"/>' +
      '<stop offset="1" style="stop-color:color-mix(in srgb,' + info.color + ' 55%,#14142b)"/>' +
      "</linearGradient>" +
      '<radialGradient id="' + head + '" cx="0.35" cy="0.28" r="0.95">' +
      '<stop offset="0" style="stop-color:color-mix(in srgb,' + info.color + ' 30%,#ffffff)"/>' +
      '<stop offset="0.55" stop-color="' + info.color + '"/>' +
      '<stop offset="1" style="stop-color:color-mix(in srgb,' + info.color + ' 60%,#14142b)"/>' +
      "</radialGradient></defs>" +
      '<ellipse cx="24" cy="58.5" rx="19" ry="5.2" fill="url(#' + body + ')"' +
      ' stroke="rgba(255,255,255,0.92)" stroke-width="2"/>' +
      '<path d="M13.5 57 C14.5 46 17.5 37.5 20 31.5 L28 31.5' +
      ' C30.5 37.5 33.5 46 34.5 57 Z" fill="url(#' + body + ')"' +
      ' stroke="rgba(255,255,255,0.92)" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M24 39.5 l2.1 4.3 4.7.7 -3.4 3.3.8 4.7 -4.2-2.2' +
      ' -4.2 2.2.8-4.7 -3.4-3.3 4.7-.7 Z" fill="rgba(255,255,255,0.92)"/>' +
      '<ellipse cx="24" cy="31" rx="9.5" ry="3.6" fill="url(#' + body + ')"' +
      ' stroke="rgba(255,255,255,0.92)" stroke-width="1.8"/>' +
      '<rect x="20" y="23" width="8" height="7" fill="url(#' + body + ')"/>' +
      '<circle cx="24" cy="14.5" r="11.5" fill="url(#' + head + ')"' +
      ' stroke="rgba(255,255,255,0.95)" stroke-width="2.2"/>' +
      '<ellipse cx="19.4" cy="9.6" rx="4.2" ry="2.7" fill="rgba(255,255,255,0.8)"' +
      ' transform="rotate(-22 19.4 9.6)"/>' +
      "</svg>";
  }
  function placeTokens(displayPos, hoppingTeamId) {
    var layer = document.querySelector("#board .board-tokens-layer");
    if (!layer) return;
    var teams = state.teams || [];
    if (layer.children.length !== teams.length) {
      layer.innerHTML = teams.map(function (team) {
        return '<span class="board-token" data-team="' + team.id +
          '" style="--team:' + teamInfo(team.id).color + '">' +
          pawnSvg(team.id) + "</span>";
      }).join("");
    }
    boardAnim.display = displayPos;
    /* Si varias fichas comparten casilla se reparten en
       diagonal por ella y encogen, para que ninguna tape a
       otra ni se salga del tablero: cada peón tiene su columna
       y alterna delante/detrás, así las cabezas nunca quedan
       justo detrás de otro peón. Los desplazamientos van en %
       del tablero (x sobre el ancho, y sobre el alto). */
    var groups = {};
    teams.forEach(function (team) {
      var pos = displayPos[team.id];
      if (pos === undefined) pos = team.position;
      (groups[pos] = groups[pos] || []).push(team.id);
    });
    var layouts = {
      1: [[0, 0]],
      2: [[-4.2, 1.6], [4.2, -1.6]],
      3: [[-5, 2.4], [0, -2.6], [5, 2.4]],
      4: [[-5.4, 2.8], [-1.8, -2.8], [1.8, 2.8], [5.4, -2.8]],
      5: [[-5.6, 2.8], [-2.8, -2.8], [0, 2.8],
          [2.8, -2.8], [5.6, 2.8]],
      6: [[-6, 2.8], [-3.6, -2.8], [-1.2, 2.8],
          [1.2, -2.8], [3.6, 2.8], [6, -2.8]]
    };
    var scales = [1, 1, 0.8, 0.7, 0.55, 0.48, 0.46];
    teams.forEach(function (team) {
      var pos = displayPos[team.id];
      if (pos === undefined) pos = team.position;
      var group = groups[pos];
      var layout = layouts[Math.min(6, group.length)];
      var off = layout[group.indexOf(team.id) % layout.length];
      var center = squareCenter(pos);
      var el = layer.querySelector('[data-team="' + team.id + '"]');
      if (!el) return;
      /* Nunca fuera de la mesa: ni en la salida ni en las
         columnas de los bordes. */
      var px = Math.max(4, Math.min(96, center.x + off[0]));
      var py = Math.max(8, Math.min(95, center.y + off[1]));
      el.style.left = px + "%";
      el.style.top = py + "%";
      el.style.zIndex = String(Math.round(py * 10));
      el.style.setProperty("--pawn-scale",
        scales[Math.min(6, group.length)]);
      el.classList.toggle("active", team.id === state.activeTeam);
      /* El peón que avanza salta en cada casilla; la profundidad
         3D ya ordena quién tapa a quién, sin z-index. */
      if (team.id === hoppingTeamId && !reducedMotion) {
        el.classList.remove("hop");
        void el.offsetWidth;
        el.classList.add("hop");
        clearTimeout(el._hopTimer);
        el._hopTimer = setTimeout(function () {
          el.classList.remove("hop");
        }, MOVE_STEP_MS);
      }
    });
  }
  function markBoardTrail(from, upto, color, landed) {
    document.querySelectorAll("#board .board-square").forEach(function (sq) {
      var pos = Number(sq.getAttribute("data-pos"));
      var onTrail = pos >= from && pos <= upto;
      sq.classList.toggle("trail", onTrail);
      if (onTrail) sq.style.setProperty("--trail", color);
      sq.classList.toggle("landed", !!landed && pos === upto);
    });
  }
  function clearBoardTrail() {
    document.querySelectorAll("#board .board-square.trail, " +
      "#board .board-square.landed").forEach(function (sq) {
      sq.classList.remove("trail", "landed");
    });
  }
  /* Pinta el tablero y, en fase «moving», anima el peón del
     equipo en juego casilla a casilla con su salto y su sonido.
     Con movimiento reducido, el peón aparece ya en destino. Si
     cambia el número de parejas, el tablero se reconstruye con
     su nueva longitud. */
  function syncBoard() {
    var boardEl = $("board");
    var length = boardLength();
    if (boardEl.getAttribute("data-length") !== String(length)) {
      boardEl.setAttribute("data-length", String(length));
      boardEl.style.setProperty("--cols", BOARD_COLS);
      boardEl.style.setProperty("--rows", boardRows());
      boardEl.innerHTML = boardHtml();
      boardAnim.key = "";
    }
    var teams = state.teams || [];
    if (state.phase === "moving" && !reducedMotion) {
      var key = state.turnId + "|" + state.moveFrom + "|" +
        state.moveTo + "|" + state.activeTeam;
      if (boardAnim.key !== key) {
        boardAnim.key = key;
        if (boardAnim.timer) clearInterval(boardAnim.timer);
        var display = {};
        teams.forEach(function (team) {
          display[team.id] = team.id === state.activeTeam
            ? state.moveFrom : team.position;
        });
        placeTokens(display);
        var color = teamInfo(state.activeTeam).color;
        markBoardTrail(state.moveFrom, state.moveFrom, color, false);
        var step = state.moveFrom, target = state.moveTo;
        var teamId = state.activeTeam, from = state.moveFrom;
        boardAnim.timer = setInterval(function () {
          if (!state || state.phase !== "moving") {
            clearInterval(boardAnim.timer);
            boardAnim.timer = null;
            return;
          }
          if (step < target) {
            step++;
            display[teamId] = step;
            placeTokens(display, teamId);
            markBoardTrail(from, step, color, step === target);
            playSound("hop", { step: step - from });
            $("dice-text").textContent = step === target
              ? "¡Casilla " + target + " de " + boardLength() + "!"
              : "Casilla " + step + " de " + boardLength() + "…";
          }
          if (step >= target) {
            clearInterval(boardAnim.timer);
            boardAnim.timer = null;
          }
        }, MOVE_STEP_MS);
      }
      return;
    }
    if (boardAnim.timer) {
      clearInterval(boardAnim.timer);
      boardAnim.timer = null;
    }
    boardAnim.key = "";
    var displayNow = {};
    teams.forEach(function (team) { displayNow[team.id] = team.position; });
    placeTokens(displayNow);
    if (state.phase === "roll") clearBoardTrail();
  }

  var flashTimer = null;
  function showWordFlash() {
    if (!state.lastResult || state.mode !== "teams") return;
    if (state.lastResult.seq === lastFlashSeq) return;
    lastFlashSeq = state.lastResult.seq;
    var el = $("word-flash");
    var r = state.lastResult;
    el.textContent = r.status === "hit"
      ? "¡Correcto! +" + fmtPoints(r.points)
      : r.status === "pass" ? "¡Pasada!" : "";
    if (!el.textContent) { el.hidden = true; return; }
    el.className = "word-flash " + r.status;
    el.hidden = false;
    el.classList.remove("flash-pop");
    void el.offsetWidth;
    el.classList.add("flash-pop");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { el.hidden = true; }, 1400);
  }


  /* Teléfono roto en pantalla: la frase que dibujas, la caja
     para escribir, la espera tras entregar y la barra de la
     revelación. Fuera de este modo, todo esto se esconde. */
  function renderChain() {
    var prompt = $("chain-prompt"), writeBar = $("chain-write-bar"),
        revealBar = $("chain-reveal-bar"), wait = $("chain-wait"),
        textOverlay = $("overlay-chain-text");
    if (!state || state.mode !== "telefono") {
      prompt.hidden = true;
      writeBar.hidden = true;
      revealBar.hidden = true;
      wait.hidden = true;
      textOverlay.hidden = true;
      return;
    }
    var phase = state.phase, step = state.chainStep || 0;
    var inChain = (state.chainOrder || []).indexOf(me.id) >= 0;
    var task = myPrivate.chain && myPrivate.chain.step === step
      ? myPrivate.chain : null;
    var mePlayer = playerById(me.id);
    var done = chainDoneStep === step ||
      !!(mePlayer && mePlayer.done && phase !== "chainReveal");
    prompt.hidden = !(phase === "chainDraw" && task && task.promptText);
    if (!prompt.hidden)
      $("chain-prompt-text").textContent = task.promptText;
    writeBar.hidden = !(phase === "chainWrite" && inChain && task);
    if (!writeBar.hidden) {
      $("chain-write-label").textContent = step === 0
        ? "Tu frase inicial" : "¿Qué es esto?";
      var input = $("chain-input");
      input.placeholder = step === 0
        ? "Una frase divertida y dibujable…"
        : "Escribe qué crees que es el dibujo…";
      input.disabled = done;
      $("btn-chain-random").hidden = step !== 0 || done;
      $("btn-chain-done-write").disabled = done;
      if (chainInputStep !== step) {
        chainInputStep = step;
        input.value = "";
      }
    }
    var showText = false;
    var script = textOverlay.querySelector(".overlay-script");
    if (phase === "chainWrite" && step === 0 && inChain && !done) {
      showText = true;
      script.textContent = "¡a inventar!";
      $("chain-text-phrase").textContent =
        "Inventa una frase divertida";
      $("chain-text-author").textContent =
        "Otra persona tendrá que dibujarla sin que nadie más la vea.";
    } else if (phase === "chainReveal" && state.chainReveal &&
               state.chainReveal.kind === "text") {
      showText = true;
      script.textContent = state.chainReveal.step === 0
        ? "todo empezó con…" : "y entonces…";
      $("chain-text-phrase").textContent = state.chainReveal.text;
      $("chain-text-author").textContent =
        "— " + state.chainReveal.authorName +
        (state.chainReveal.auto ? " (paso automático)" : "");
    }
    textOverlay.hidden = !showText;
    if (phase === "chainWrite" && step === 0)
      $("canvas").hidden = true;
    var waitText = "";
    if (phase === "chainWrite" || phase === "chainDraw") {
      if (!inChain)
        waitText = "La cadena ya empezó: miras esta partida";
      else if (!task)
        waitText = "Recibiendo tu paso…";
      else if (done)
        waitText = "¡Listo! Esperando a los demás…";
    }
    wait.hidden = !waitText;
    wait.textContent = waitText;
    revealBar.hidden = phase !== "chainReveal";
    if (!revealBar.hidden && state.chainReveal) {
      rememberChainRevealStep();
      var r = state.chainReveal;
      var completed = state.chainCompleted || [];
      var sig = r.album + ":" + r.step + ":" + r.authorId + ":" +
        r.ownerId + ":" + r.kind + ":" +
        (state.chainFinished ? 1 : 0) + ":" +
        completed.join(",") + ":" + role;
      if (renderChain.captionSig !== sig) {
        renderChain.captionSig = sig;
        var author = playerById(r.authorId) ||
          { name: r.authorName, face: r.authorFace };
        var main = state.chainFinished
          ? "Fin de los álbumes: ¡a reírse!"
          : r.kind === "text"
          ? r.authorName + " escribió"
          : "Dibujo de " + r.authorName;
        $("chain-reveal-caption").innerHTML = avatarHtml(author) +
          '<span class="chain-caption-main">' + escapeHtml(main) +
          '<span class="chain-caption-sub">Álbum de ' +
          escapeHtml(r.ownerName) + " (" + (r.album + 1) + " de " +
          r.totalAlbums + ") · paso " + (r.step + 1) +
          " de " + r.totalSteps +
          (r.auto ? " · paso automático" : "") + "</span></span>";
      }
      var isHost = role === "host";
      var lastStep = r.step >= r.totalSteps - 1;
      var lastAlbum = r.album >= r.totalAlbums - 1;
      $("btn-chain-prev").hidden = !isHost ||
        (r.album === 0 && r.step === 0 && !state.chainFinished);
      $("btn-chain-next").hidden = !isHost || state.chainFinished;
      $("btn-chain-next").textContent = !lastStep
        ? "Siguiente paso"
        : lastAlbum ? "Terminar" : "Siguiente álbum";
      $("btn-chain-skip").hidden = !isHost || state.chainFinished ||
        lastAlbum;
      $("btn-chain-finish").hidden = !isHost || state.chainFinished ||
        lastAlbum;
      /* Guardar solo lo ya presentado entero: este álbum al
         llegar a su último paso, y al final cualquiera de los
         álbumes completados, eligiéndolo en la lista. */
      var canSaveCurrent = completed.indexOf(r.album) >= 0;
      var saveSelect = $("chain-save-album");
      saveSelect.hidden = !state.chainFinished || !completed.length;
      if (!saveSelect.hidden) {
        var wantSig = completed.map(function (idx) {
          var owner = playerById((state.chainOrder || [])[idx]);
          return idx + ":" + (owner ? owner.name : "");
        }).join("|");
        if (saveSelect.getAttribute("data-sig") !== wantSig) {
          var previous = saveSelect.value;
          saveSelect.setAttribute("data-sig", wantSig);
          saveSelect.innerHTML = completed.map(function (idx) {
            var owner = playerById((state.chainOrder || [])[idx]);
            return '<option value="' + idx + '">Álbum de ' +
              escapeHtml(owner ? owner.name : "—") + "</option>";
          }).join("");
          if (completed.indexOf(Number(previous)) >= 0)
            saveSelect.value = previous;
        }
      }
      $("btn-chain-save").hidden = state.chainFinished
        ? !completed.length : !canSaveCurrent;
      $("btn-chain-again").hidden = !isHost || !state.chainFinished;
      $("btn-chain-lobby").hidden = !isHost || !state.chainFinished;
      var revealWait = $("chain-reveal-wait");
      revealWait.hidden = isHost;
      revealWait.textContent = state.chainFinished
        ? "El anfitrión decide si se juega otra."
        : "El anfitrión presenta los álbumes.";
    }
  }

  function renderGame() {
    if (state.phase === "lobby") return;
    $("screen-game").classList.toggle("chain-mode",
      state.mode === "telefono");
    var d = drawer();
    var iDraw = state.drawerId === me.id;
    var mode = state.mode || "classic";
    var teamMode = mode === "teams" || mode === "sixty";
    var activeInfo = teamInfo(state.activeTeam);
    var iAmActiveTeam = teamMode && myTeam() === state.activeTeam;

    /* Panel lateral: personas en el clásico, equipos en los demás. */
    var sorted = state.players.slice().sort(comparePlayers);
    if (mode === "telefono") {
      var orderIds = state.chainOrder || [];
      var ordered = orderIds.map(playerById).filter(Boolean).concat(
        state.players.filter(function (p) {
          return orderIds.indexOf(p.id) < 0;
        }));
      var authorId = state.phase === "chainReveal" && state.chainReveal
        ? state.chainReveal.authorId : null;
      var cSig2 = state.phase + "|" + state.chainStep + "|" + authorId +
        "|" + ordered.map(function (p) {
          return [p.id, p.name, p.face, p.done ? 1 : 0,
                  p.connected ? 1 : 0, p.isBot ? 1 : 0].join(":");
        }).join(",");
      if (cSig2 !== playersSig) {
        playersSig = cSig2;
        $("players").innerHTML = ordered.map(function (p, i) {
          var inChain = orderIds.indexOf(p.id) >= 0;
          var cls = "player";
          if (p.id === authorId) cls += " chain-author";
          else if (p.done && state.phase !== "chainReveal")
            cls += " chain-done";
          if (!p.connected && !p.isBot) cls += " offline";
          var badge = !inChain
            ? '<span class="p-badge bot">mira</span>'
            : p.id === authorId
            ? '<span class="p-badge draw" title="Este paso es suyo">✎</span>'
            : p.done && state.phase !== "chainReveal"
            ? '<span class="p-badge ok">✓</span>'
            : p.isBot ? '<span class="p-badge bot">Bot</span>' : "";
          return '<li class="' + cls + '" data-pid="' + escapeHtml(p.id) +
            '"><span class="rank">' + (i + 1) + "</span>" +
            avatarHtml(p) + '<span class="p-name">' + escapeHtml(p.name) +
            (p.id === me.id ? " (tú)" : "") + "</span>" + badge + "</li>";
        }).join("");
      }
    } else if (!teamMode) {
      var pSig = state.phase + "|" + state.drawerId + "|" + sorted.map(function (p) {
        return [p.id, p.name, p.face, p.score, p.delta, p.hits || 0,
                p.speed || 0, p.guessed ? 1 : 0,
                p.connected ? 1 : 0, p.isBot ? 1 : 0].join(":");
      }).join(",");
      if (pSig !== playersSig) {
        var list = $("players");
        var before = {};
        Array.prototype.forEach.call(list.children, function (li) {
          before[li.getAttribute("data-pid")] = li.getBoundingClientRect().top;
        });
        playersSig = pSig;
        list.innerHTML = sorted.map(function (p, i) {
          var cls = "player";
          if (p.id === state.drawerId) cls += " drawing";
          if (p.guessed) cls += " guessed";
          if (!p.connected && !p.isBot) cls += " offline";
          var badge = p.id === state.drawerId
            ? '<span class="p-badge draw" title="Está dibujando">✎</span>'
            : p.guessed ? '<span class="p-badge ok">✓</span>'
            : p.isBot ? '<span class="p-badge bot">Bot</span>' : "";
          var delta = state.phase === "reveal" && p.delta > 0
            ? '<span class="p-delta">+' + fmtPoints(p.delta) + "</span>" : "";
          return '<li class="' + cls + '" data-pid="' + escapeHtml(p.id) +
            '"><span class="rank">' + (i + 1) + "</span>" +
            avatarHtml(p) + '<span class="p-name">' + escapeHtml(p.name) +
            (p.id === me.id ? " (tú)" : "") + "</span>" + badge + delta +
            '<span class="p-score">' + fmtPoints(p.score) + "</span></li>";
        }).join("");
        if (!reducedMotion && !$("screen-game").hidden) {
          Array.prototype.forEach.call(list.children, function (li) {
            var prevTop = before[li.getAttribute("data-pid")];
            if (prevTop === undefined) return;
            var dy = prevTop - li.getBoundingClientRect().top;
            if (!dy) return;
            li.style.transition = "none";
            li.style.transform = "translateY(" + dy + "px)";
            requestAnimationFrame(function () {
              li.style.transition =
                "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)";
              li.style.transform = "";
            });
          });
        }
      }
    } else {
      var ranked = rankedTeams();
      var tSig2 = mode + "|" + state.phase + "|" + state.activeTeam + "|" +
        state.drawerId + "|" + ranked.map(function (team) {
          return [team.id, team.score, team.hits, team.position,
                  team.turnPoints].join(":");
        }).join(",") + "|" + state.players.map(function (p) {
          return p.id + ":" + p.team + ":" + p.name;
        }).join(",");
      if (tSig2 !== playersSig) {
        playersSig = tSig2;
        $("players").innerHTML = ranked.map(function (team, i) {
          var info = teamInfo(team.id);
          var members = state.players.filter(function (p) {
            return p.team === team.id;
          });
          var names = members.map(function (p) {
            return escapeHtml(p.name) + (p.id === state.drawerId ? " ✎" : "");
          }).join(" · ");
          var score = mode === "sixty"
            ? (team.position >= boardLength() ? "META" : "Casilla " + team.position)
            : fmtPoints(team.score);
          var delta = mode === "teams" && state.phase === "reveal" &&
              team.id === state.activeTeam && team.turnPoints > 0
            ? '<span class="p-delta">+' + fmtPoints(team.turnPoints) + "</span>"
            : "";
          return '<li class="player team-row' +
            (team.id === state.activeTeam &&
             state.phase !== "podium" ? " team-active" : "") +
            '" style="--team:' + info.color + '">' +
            '<span class="rank">' + (i + 1) + "</span>" +
            '<span class="team-chip"></span>' +
            '<span class="p-name"><strong>Equipo ' + info.name +
            (team.id === myTeam() ? " (tú)" : "") + "</strong>" +
            '<span class="team-names">' + names + "</span></span>" +
            delta +
            '<span class="p-score">' + score + "</span></li>";
        }).join("");
      }
    }
    document.querySelector(".panel-title").textContent =
      mode === "sixty" ? "Parejas" : teamMode ? "Equipos"
      : mode === "telefono" ? "Teléfono roto" : "Clasificación";

    /* Arriba: la palabra solo para quien dibuja o actúa. */
    var wordEl = $("word-display"), hintEl = $("word-hint");
    if (mode === "telefono") {
      var doneCount = (state.chainOrder || []).filter(function (id) {
        var p = playerById(id);
        return p && p.done;
      }).length;
      var chainTotal = (state.chainOrder || []).length;
      if (state.phase === "chainWrite") {
        wordEl.textContent = state.chainStep === 0
          ? "Inventa una frase" : "¿Qué es esto?";
        hintEl.textContent = doneCount + " de " + chainTotal + " listos";
      } else if (state.phase === "chainDraw") {
        wordEl.textContent = "¡A dibujar!";
        hintEl.textContent = doneCount + " de " + chainTotal + " listos";
      } else if (state.phase === "chainReveal" && state.chainReveal) {
        wordEl.textContent = state.chainFinished
          ? "¡Fin de los álbumes!"
          : "Álbum de " + state.chainReveal.ownerName;
        hintEl.textContent = "paso " + (state.chainReveal.step + 1) +
          " de " + state.chainReveal.totalSteps;
      } else {
        wordEl.textContent = "Teléfono roto";
        hintEl.textContent = "";
      }
      wordEl.className = "word-display";
    } else if (state.phase === "drawing" || state.phase === "choosing") {
      if (mode === "sixty" && state.phase === "drawing" &&
          state.category && state.category !== "dibujo") {
        /* Sin lienzo: arriba solo la categoría para todo el mundo.
           La palabra va en grande en la tarjeta de quien actúa y
           en ninguna otra pantalla. */
        var catTop = CATEGORIES[state.category] || CATEGORIES.dibujo;
        wordEl.textContent = catTop.label;
        wordEl.className = "word-display";
        hintEl.textContent = (d ? "Actúa " + d.name : "") +
          " · equipo " + activeInfo.name;
      } else if (iDraw && myPrivate.word) {
        wordEl.textContent = myPrivate.word;
        wordEl.className = "word-display is-word";
        hintEl.textContent = mode === "sixty" && state.category
          ? CATEGORIES[state.category].label + " · equipo " + activeInfo.name
          : teamMode ? "Equipo " + activeInfo.name : "";
      } else if (state.phase === "drawing") {
        if (mode === "teams") {
          wordEl.textContent = iAmActiveTeam
            ? "¡Adivinadla!" : "Equipo " + activeInfo.name;
          hintEl.textContent = d ? "Dibuja " + d.name : "";
        } else if (mode === "sixty") {
          var cat = CATEGORIES[state.category] || CATEGORIES.dibujo;
          wordEl.textContent = cat.label;
          hintEl.textContent = (d ? "Actúa " + d.name : "") +
            " · equipo " + activeInfo.name;
        } else {
          wordEl.textContent = iDraw ? "Tu turno"
            : d ? "Dibuja " + d.name : "¡Adivínalo!";
          hintEl.textContent = state.awaitingWinner
            ? (d ? d.name : "Quien dibuja") +
              " está marcando quién ha acertado…"
            : "";
        }
        wordEl.className = "word-display";
      } else {
        wordEl.textContent = iDraw ? "Tu turno" : "…";
        wordEl.className = "word-display";
        hintEl.textContent = d ? "Turno de " + d.name : "";
      }
    } else if (state.phase === "ready" || state.phase === "roll" ||
               state.phase === "rolling" || state.phase === "moving") {
      wordEl.textContent = "Equipo " + activeInfo.name;
      wordEl.className = "word-display";
      hintEl.textContent = state.phase === "rolling"
        ? "El dado está rodando…"
        : state.phase === "moving"
        ? "La ficha avanza casilla a casilla…"
        : state.phase === "roll"
        ? (d ? "Tira " + d.name : "")
        : mode === "sixty" && state.category
        ? CATEGORIES[state.category].label +
          (d ? " · actúa " + d.name : "")
        : d ? "Dibuja " + d.name : "";
    } else if (state.phase === "reveal") {
      if (mode === "teams") {
        var tt = state.teams[state.activeTeam];
        wordEl.textContent = "+" + fmtPoints(tt ? tt.turnPoints : 0) + " puntos";
        wordEl.className = "word-display is-word";
        hintEl.textContent = "Equipo " + activeInfo.name;
      } else {
        wordEl.textContent = state.revealWord || "";
        wordEl.className = "word-display is-word";
        hintEl.textContent = mode === "sixty"
          ? "Equipo " + activeInfo.name
          : d ? "Dibujaba " + d.name : "";
      }
    } else {
      wordEl.textContent = "Fin de la partida";
      wordEl.className = "word-display";
      hintEl.textContent = gallery.length ? "Los dibujos de la partida" : "";
    }
    if (mode === "classic" &&
        (state.phase === "drawing" || state.phase === "choosing") &&
        state.turnsInRound) {
      var nextDrawer = playerById(state.nextDrawerId);
      var progress = "Turno " + state.turnInRound + " de " +
        state.turnsInRound +
        (nextDrawer ? " · después dibuja " + nextDrawer.name : "");
      hintEl.textContent = hintEl.textContent &&
          hintEl.textContent.indexOf("Turno de ") !== 0
        ? hintEl.textContent + " · " + progress : progress;
    }
    /* La ronda, siempre visible bajo la palabra o el turno, en
       todos los modos y también en móvil: «Ronda 2 de 3» en
       clásico y por equipos, y la vuelta de parejas en 60
       segundos (sin total: se juega hasta la meta). Va primero
       para que nunca se pierda si la línea se corta. */
    var roundText = mode === "telefono"
      ? state.phase === "chainReveal" && state.chainReveal
        ? "Álbum " + (state.chainReveal.album + 1) + " de " +
          state.chainReveal.totalAlbums
        : "Paso " + Math.min((state.chainStep || 0) + 1,
            state.chainSteps || 1) + " de " + (state.chainSteps || 1)
      : mode === "sixty"
      ? "Vuelta " + (state.round || 1)
      : "Ronda " + Math.min(state.round, state.rounds) +
        " de " + state.rounds;
    hintEl.innerHTML = '<strong class="round-tag">' + roundText +
      "</strong>" + (hintEl.textContent
        ? " · " + escapeHtml(hintEl.textContent) : "");
    wordEl.classList.toggle("long", wordEl.textContent.length > 24);
    if (wordEl.textContent !== lastWordText) {
      lastWordText = wordEl.textContent;
      wordEl.classList.remove("word-pop");
      void wordEl.offsetWidth;
      wordEl.classList.add("word-pop");
    }

    /* Capas sobre el lienzo */
    var showChoose = state.phase === "choosing" && iDraw && myPrivate.choices;
    $("overlay-choose").hidden = !showChoose;
    if (showChoose) {
      var cSig = state.turnId + "|" + state.round + "|" +
        myPrivate.choices.join(",");
      if (cSig !== choicesSig) {
        choicesSig = cSig;
        $("word-choices").innerHTML = myPrivate.choices.map(function (w, i) {
          var tier = myPrivate.tiers && myPrivate.tiers[i] !== undefined
            ? myPrivate.tiers[i] : words.difficulty(w);
          var dInfo = DIFFICULTIES[tier];
          return '<button type="button" data-index="' + i +
            '" style="animation-delay:' + (i * 0.09) + 's">' +
            '<span class="choice-meta"><span>' + dInfo.label + "</span>" +
            '<span class="choice-points">' +
            fmtPoints(dInfo.points * roundMultiplier(state.round)) +
            " puntos</span></span>" +
            '<span class="choice-word">' + escapeHtml(w) + "</span></button>";
        }).join("");
      }
    } else choicesSig = "";
    var showWait = state.phase === "choosing" && !iDraw;
    $("overlay-wait").hidden = !showWait;
    if (showWait && d)
      $("wait-text").textContent = d.name + " está eligiendo palabra…";

    /* Presentación del turno (equipos y prueba de 60 segundos) */
    var showReady = state.phase === "ready";
    $("overlay-ready").hidden = !showReady;
    if (showReady) {
      var readyOverlay = $("overlay-ready");
      readyOverlay.style.setProperty("--team", activeInfo.color);
      readyOverlay.style.setProperty("--team-soft", activeInfo.soft);
      var canStart = iAmActiveTeam &&
        !(d && d.isBot && !iAmActiveTeam);
      if (mode === "sixty") {
        var cat2 = CATEGORIES[state.category] || CATEGORIES.dibujo;
        var teamPos = state.teams[state.activeTeam].position;
        $("ready-script").textContent = teamPos >= boardLength()
          ? "¡casilla de meta!" : "¡a por ello!";
        $("ready-title").textContent = cat2.label + " · equipo " + activeInfo.name;
        $("ready-text").textContent = (d ? "Actúa " + d.name + ". " : "") +
          cat2.text + " Tenéis " + state.duration + " segundos." +
          (teamPos >= boardLength()
            ? " Si acertáis, ganáis la partida." : "");
        $("btn-ready").textContent = "¡Empezar la prueba!";
      } else {
        $("ready-script").textContent = "¡a por ello!";
        $("ready-title").textContent = "Turno del equipo " + activeInfo.name;
        $("ready-text").textContent = (d ? "Dibuja " + d.name + ". " : "") +
          "Tenéis " + state.duration +
          " segundos para adivinar tantas palabras como podáis. " +
          "Si una se atasca, pasadla sin miedo.";
        $("btn-ready").textContent = "¡Empezar!";
      }
      $("btn-ready").hidden = !canStart;
      $("ready-wait").hidden = canStart;
      $("ready-wait").textContent = d && d.isBot
        ? d.name + " se está preparando…"
        : "Esperando a que el equipo " + activeInfo.name + " empiece…";
    }

    /* Tablero y dado de 60 segundos */
    var showRoll = state.phase === "roll" || state.phase === "rolling" ||
      state.phase === "moving";
    $("overlay-roll").hidden = !showRoll;
    if (showRoll) {
      $("overlay-roll").style.setProperty("--team", activeInfo.color);
      $("roll-title").textContent = "Turno del equipo " + activeInfo.name;
      syncBoard();
      var diceEl = $("dice");
      if (state.phase === "rolling") {
        diceEl.classList.add("rolling");
        diceEl.classList.remove("landed");
        if (!renderGame.diceTimer) {
          renderGame.diceTimer = setInterval(function () {
            setDiceFaces(1 + Math.floor(Math.random() * 6));
          }, 110);
        }
        $("dice-text").textContent = "Rodando…";
      } else {
        if (diceEl.classList.contains("rolling")) {
          /* Aterrizaje: el cubo se asienta con un pequeño bote. */
          diceEl.classList.add("landed");
          clearTimeout(renderGame.diceLandTimer);
          renderGame.diceLandTimer = setTimeout(function () {
            $("dice").classList.remove("landed");
          }, 600);
        }
        diceEl.classList.remove("rolling");
        if (renderGame.diceTimer) {
          clearInterval(renderGame.diceTimer);
          renderGame.diceTimer = null;
        }
        setDiceFaces(state.dice || 6);
        var myPos = state.teams[state.activeTeam].position;
        if (state.phase === "moving") {
          /* El texto lo va actualizando la animación de la ficha. */
          if (!boardAnim.timer)
            $("dice-text").textContent =
              "¡Un " + state.dice + "! Avanzando…";
        } else {
          $("dice-text").textContent = state.dice
            ? "Casilla " + myPos + " de " + boardLength() +
              (state.diceBoost ? " · +1 de remontada" : "")
            : "Casilla " + myPos + " de " + boardLength() +
              " · si acertáis, seguís tirando";
        }
      }
      var canRoll = iAmActiveTeam && state.phase === "roll";
      $("btn-roll").hidden = !canRoll;
      $("roll-wait").hidden = canRoll;
      $("roll-wait").textContent = state.phase === "rolling"
        ? ""
        : state.phase === "moving"
        ? "La ficha avanza casilla a casilla…"
        : d && d.isBot
        ? d.name + " va a tirar el dado…"
        : "Esperando a que tire el equipo " + activeInfo.name + "…";
    } else if (renderGame.diceTimer) {
      clearInterval(renderGame.diceTimer);
      renderGame.diceTimer = null;
    }

    /* Tarjeta de categoría cuando no se dibuja: el lienzo se
       convierte en cartel de la prueba. */
    var showCategory = mode === "sixty" && state.phase === "drawing" &&
      state.category && state.category !== "dibujo";
    $("category-card").hidden = !showCategory;
    /* En estas categorías no hay lienzo en ninguna pantalla. En
       dibujo, en cambio, todo el mundo ve el lienzo en directo,
       también quien espera: lo privado es solo la palabra. */
    $("canvas").hidden = showCategory;
    if (showCategory) {
      var cat3 = CATEGORIES[state.category];
      var card = $("category-card");
      card.style.setProperty("--cat", cat3.color);
      card.style.setProperty("--team", activeInfo.color);
      $("category-icon").innerHTML = cat3.icon;
      $("category-name").textContent = cat3.label;
      var wordBig = $("category-word");
      wordBig.hidden = !(iDraw && myPrivate.word);
      wordBig.textContent = iDraw && myPrivate.word ? myPrivate.word : "";
      wordBig.classList.toggle("long",
        wordBig.textContent.length > 18);
      $("category-text").textContent = iDraw
        ? cat3.text + " Solo tú ves la palabra: ¡que no la vean!"
        : iAmActiveTeam
        ? (d ? d.name + " está en ello. " : "") +
          "Adivínalo en voz alta."
        : (d ? "Actúa " + d.name +
            " (equipo " + activeInfo.name + "). " : "") + cat3.text;
    }

    showWordFlash();
    renderChain();

    var showReveal = state.phase === "reveal";
    $("overlay-reveal").hidden = !showReveal;
    if (showReveal) {
      scheduleGalleryCapture();
      var rSig = mode + "|" + state.turnId + "|" + state.winnerId + "|" +
        state.revealWord + "|" + state.activeTeam + "|" +
        (state.challengeSuccess ? 1 : 0) + "|" +
        state.players.map(function (p) { return p.id + ":" + p.delta; }).join(",") +
        "|" + (state.teams || []).map(function (team) {
          return team.score + ":" + team.position + ":" + team.turnPoints +
            ":" + (team.passed || 0);
        }).join(",") + "|" + (state.turnWords || []).length;
      if (rSig !== revealSig) {
        revealSig = rSig;
        if (mode === "teams") {
          var team = state.teams[state.activeTeam];
          $("reveal-kicker").textContent =
            "¡Se acabó el tiempo! El equipo " + activeInfo.name +
            " ha adivinado " + team.turnHits +
            (team.turnHits === 1 ? " palabra" : " palabras") +
            (team.turnPassed
              ? ", ha pasado " + team.turnPassed +
                (team.turnPassed === 1 ? " palabra" : " palabras")
              : "") +
            " y ha ganado";
          $("reveal-word").textContent =
            "+" + fmtPoints(team.turnPoints) + " puntos";
          $("reveal-scores").innerHTML = rankedTeams().map(function (tm, i) {
            var info = teamInfo(tm.id);
            return '<li style="animation-delay:' + (i * 0.12) + 's">' +
              '<span class="team-chip" style="background:' + info.color + '"></span>' +
              '<span class="score-main"><span class="p-name">Equipo ' +
              info.name + '</span><span class="score-breakdown">' +
              tm.hits + (tm.hits === 1 ? " acierto" : " aciertos") +
              (tm.passed ? " · " + tm.passed +
                (tm.passed === 1 ? " pasada" : " pasadas") : "") +
              " en total</span></span>" +
              '<span class="p-delta">' + fmtPoints(tm.score) + "</span></li>";
          }).join("");
          $("reveal-words").innerHTML = (state.turnWords || []).map(function (w) {
            return '<li class="word-chip ' + w.status + '">' +
              escapeHtml(w.word) +
              (w.status === "hit" ? " +" + fmtPoints(w.points)
                : w.status === "pass" ? " · pasada"
                : " · sin adivinar") +
              "</li>";
          }).join("");
        } else if (mode === "sixty") {
          $("reveal-kicker").textContent = state.challengeSuccess
            ? "¡Correcto! El equipo " + activeInfo.name +
              (state.teams[state.activeTeam].position >= boardLength()
                ? " ha llegado a la meta. La palabra era"
                : " sigue tirando. La palabra era")
            : state.failReason === "time"
            ? "¡Se acabó el tiempo! La palabra era"
            : "¡No ha salido! La palabra era";
          $("reveal-word").textContent = state.revealWord || "";
          $("reveal-scores").innerHTML = rankedTeams().map(function (tm, i) {
            var info = teamInfo(tm.id);
            return '<li style="animation-delay:' + (i * 0.12) + 's">' +
              '<span class="team-chip" style="background:' + info.color + '"></span>' +
              '<span class="score-main"><span class="p-name">Equipo ' +
              info.name + '</span><span class="score-breakdown">' +
              tm.hits + (tm.hits === 1 ? " prueba acertada" : " pruebas acertadas") +
              '</span></span><span class="p-delta">' +
              (tm.position >= boardLength() ? "META"
                : "Casilla " + tm.position) + "</span></li>";
          }).join("");
          $("reveal-words").innerHTML = "";
        } else {
          var winner = playerById(state.winnerId);
          $("reveal-kicker").textContent = winner
            ? winner.name + " lo ha adivinado. La palabra era"
            : "Nadie lo ha adivinado. La palabra era";
          $("reveal-word").textContent = state.revealWord || "";
          var scorers = state.players.filter(function (p) { return p.delta > 0; })
            .sort(function (a, b) { return b.delta - a.delta; });
          $("reveal-scores").innerHTML = scorers.length
            ? scorers.map(function (p, i) {
                var breakdown = p.id === state.winnerId
                  ? fmtPoints(state.revealBase) + " de la palabra + " +
                    fmtPoints(state.revealTimeBonus) + " de tiempo"
                  : fmtPoints(state.revealBase) +
                    " de la palabra por dibujarla";
                return '<li style="animation-delay:' + (i * 0.14) + 's">' +
                  avatarHtml(p) +
                  '<span class="score-main"><span class="p-name">' +
                  escapeHtml(p.name) +
                  '</span><span class="score-breakdown">' + breakdown +
                  '</span></span><span class="p-delta" data-count="' +
                  p.delta + '" data-prefix="+">+0</span></li>';
              }).join("")
            : '<li><span class="p-name">Nadie ha sumado en este turno</span></li>';
          $("reveal-words").innerHTML = "";
          Array.prototype.forEach.call(
            $("reveal-scores").querySelectorAll("[data-count]"), countUp);
        }
      }
    } else revealSig = "";

    var showPodium = state.phase === "podium";
    /* Al acabar, primero pasan los dibujos; la clasificación
       espera detrás y se puede volver a ver el pase desde ella,
       con controles en cada dispositivo. */
    if (showPodium && gallery.length && !galleryShownAtPodium && !galleryOpen) {
      galleryAutoIntro = true;
      openGallery();
    }
    var galleryActive = showPodium && galleryOpen;
    $("screen-game").classList.toggle("gallery-mode", galleryActive);
    $("overlay-podium").hidden = !showPodium || galleryOpen;
    $("gallery-caption").hidden = !galleryActive;
    if (showPodium) {
      $("btn-gallery-open").hidden = !gallery.length;
      var crown = '<svg class="crown" viewBox="0 0 100 70" aria-hidden="true">' +
        '<path d="M8 62 L14 22 L36 42 L50 12 L64 42 L86 22 L92 62 Z" ' +
        'fill="#f7b731" stroke="#b97e06" stroke-width="4" ' +
        'stroke-linejoin="round"/><circle cx="14" cy="17" r="7" ' +
        'fill="#ffd23f"/><circle cx="50" cy="8" r="7" fill="#ffd23f"/>' +
        '<circle cx="86" cy="17" r="7" fill="#ffd23f"/></svg>';
      if (teamMode) {
        var ranked2 = rankedTeams();
        var podSig2 = mode + "|" + ranked2.map(function (team) {
          return team.id + ":" + team.score + ":" + team.position + ":" +
            team.hits + ":" + (team.passed || 0);
        }).join(",");
        if (podSig2 !== podiumSig) {
          podiumSig = podSig2;
          $("podium-title").textContent = ranked2.length
            ? "¡Gana el equipo " + teamInfo(ranked2[0].id).name + "!"
            : "Clasificación final";
          $("podium").innerHTML = ranked2.map(function (team, i) {
            var info = teamInfo(team.id);
            var members = state.players.filter(function (p) {
              return p.team === team.id;
            }).map(function (p) { return escapeHtml(p.name); }).join(" · ");
            var medal = (i + 1) + "º";
            var cls = i === 0 ? "podium-gold" : i === 1 ? "podium-silver"
              : i === 2 ? "podium-bronze" : "";
            var detail = mode === "sixty"
              ? (team.position >= boardLength() ? "Meta" : "Casilla " + team.position) +
                " · " + team.hits + " aciertos"
              : team.hits + (team.hits === 1 ? " palabra" : " palabras") +
                (team.passed ? " · " + team.passed +
                  (team.passed === 1 ? " pasada" : " pasadas") : "");
            return '<li class="' + cls + '" style="animation-delay:' +
              (i * 0.1) + 's"><span class="rank">' + medal + "</span>" +
              '<span class="team-chip" style="background:' + info.color + '"></span>' +
              '<span class="score-main"><span class="p-name">Equipo ' +
              info.name + (team.id === myTeam() ? " (tú)" : "") + "</span>" +
              '<span class="score-breakdown">' + members + " · " + detail +
              "</span></span>" +
              (i === 0 ? crown : "") +
              '<span class="p-score">' +
              (mode === "sixty" ? team.position : fmtPoints(team.score)) +
              "</span></li>";
          }).join("");
        }
      } else {
        $("podium-title").textContent = "Clasificación final";
        var podSig = sorted.map(function (p) {
          return p.id + ":" + p.score + ":" + (p.hits || 0) + ":" +
            (p.speed || 0);
        }).join(",");
        if (podSig !== podiumSig) {
          podiumSig = podSig;
          $("podium").innerHTML = sorted.map(function (p, i) {
            var medal = i === 0 ? "1º" : i === 1 ? "2º" : i === 2 ? "3º" : (i + 1) + "º";
            var cls = i === 0 ? "podium-gold" : i === 1 ? "podium-silver"
              : i === 2 ? "podium-bronze" : "";
            return '<li class="' + cls + '" style="animation-delay:' +
              (i * 0.1) + 's"><span class="rank">' + medal + "</span>" +
              avatarHtml(p) +
              '<span class="p-name">' + escapeHtml(p.name) +
              (p.id === me.id ? " (tú)" : "") + "</span>" +
              (i === 0 ? crown : "") +
              '<span class="p-score" data-count="' + p.score + '">0</span></li>';
          }).join("");
          Array.prototype.forEach.call(
            $("podium").querySelectorAll("[data-count]"), countUp);
        }
      }
      $("podium-actions").hidden = role !== "host";
      $("podium-wait").hidden = role === "host";
    } else podiumSig = "";

    /* Herramientas y botones de acierto */
    var chainTaskNow = myPrivate.chain &&
      myPrivate.chain.step === state.chainStep ? myPrivate.chain : null;
    var chainDoneNow = chainDoneStep === state.chainStep ||
      !!(playerById(me.id) && playerById(me.id).done);
    var canDrawNow = mode === "telefono"
      ? state.phase === "chainDraw" && !!chainTaskNow && !chainDoneNow
      : state.phase === "drawing" && iDraw &&
        (mode !== "sixty" || state.category === "dibujo");
    $("toolbar").hidden = !canDrawNow;
    if (!canDrawNow) closeToolPanels();
    /* Figuras ya hechas: en Clásico, Por equipos y Teléfono
       roto, para quien dibuja. En 60 segundos (oculto) el botón
       no sale y la herramienta vuelve al pincel, para no dibujar
       con una herramienta invisible. */
    var shapesHere = mode === "classic" || mode === "teams" ||
      mode === "telefono";
    $("tool-shapes").hidden = !shapesHere;
    if (!shapesHere && board.getTool() === "shape") {
      board.setTool("brush");
      syncToolButtons();
    }
    $("canvas").classList.toggle("can-draw", canDrawNow && !state.awaitingWinner);
    var drawing = state.phase === "drawing";
    if (mode === "telefono") {
      var showChainDone = state.phase === "chainDraw" &&
        !!chainTaskNow && !chainDoneNow;
      $("action-bar").hidden = !showChainDone;
      $("btn-correct").hidden = true;
      $("btn-guessed").hidden = true;
      $("btn-team-correct").hidden = true;
      $("btn-pass").hidden = true;
      $("btn-chain-done").hidden = !showChainDone;
    } else if (!teamMode) {
      /* Sin barra inferior para los que adivinan entre personas:
         lo dicen en voz alta y ese espacio lo gana el cuadro.
         Solo quien dibuja tiene la barra, con su «¡Acertó!». La
         única excepción: si dibuja un bot, quien adivina tiene
         «¡Lo he adivinado!» y compite con los demás bots. */
      var iGuessVsBot = drawing && !iDraw && !!(d && d.isBot);
      $("action-bar").hidden = !(drawing && (iDraw || iGuessVsBot));
      var btnCorrect = $("btn-correct");
      btnCorrect.hidden = !(drawing && iDraw);
      btnCorrect.disabled = !!state.awaitingWinner;
      btnCorrect.classList.toggle("attention", correctAttention && drawing && iDraw);
      var btnGuessed = $("btn-guessed");
      btnGuessed.hidden = !iGuessVsBot;
      btnGuessed.disabled = !!state.awaitingWinner;
      $("btn-team-correct").hidden = true;
      $("btn-pass").hidden = true;
      $("btn-chain-done").hidden = true;
    } else {
      /* ¡ACERTAMOS! y pasar solo le salen a quien dibuja o actúa.
         Sus compañeros no los ven. Si quien actúa es un bot, le
         salen a su equipo humano para no atascarse. */
      var canPress = drawing &&
        (iDraw || (d && d.isBot && iAmActiveTeam));
      $("action-bar").hidden = !canPress;
      $("btn-correct").hidden = true;
      $("btn-guessed").hidden = true;
      var btnTeam = $("btn-team-correct");
      btnTeam.hidden = !canPress;
      btnTeam.classList.toggle("attention", correctAttention && canPress);
      var btnPass = $("btn-pass");
      btnPass.hidden = !canPress;
      btnPass.textContent = mode === "teams"
        ? "Pasar palabra" : "No sale… pasar";
      $("btn-chain-done").hidden = true;
    }
    /* Fila de reacciones: solo para quien espera (y para todo el
       mundo al revelar y en el podio, menos durante el pase de
       dibujos, que se mira sin nada encima). */
    $("reactions-bar").hidden = galleryOpen ||
      mode === "telefono" || !iCanReact();
    if (mode === "telefono" && $("reaction-layer").children.length)
      $("reaction-layer").innerHTML = "";
    /* Selector de quién acertó: abierto mientras la pausa esté
       pedida en este dispositivo o confirmada por el anfitrión.
       Si la confirmación llega con el selector cerrado, se
       reabre solo; antes quedaba cerrado con el botón
       deshabilitado y el turno en bucle hasta que la pausa
       caducaba. Al elegir o cancelar queda descartado en este
       turno para que un estado en vuelo no lo reabra. */
    if (!drawing || !iDraw || teamMode) {
      correctPickerRequested = false;
      correctPickQueued = null;
    }
    var pickerWanted = drawing && iDraw && !teamMode &&
      (correctPickerRequested ||
       (state.awaitingWinner &&
        correctPickerDismissedTurn !== state.turnId));
    if (pickerWanted && state.awaitingWinner && correctPickQueued &&
        role === "guest" && transport) {
      var queuedWinner = correctPickQueued;
      correctPickQueued = null;
      correctPickerRequested = false;
      correctPickerDismissedTurn = state.turnId;
      $("correct-modal").hidden = true;
      transport.sendToHost({ t: "awardCorrect", playerId: queuedWinner });
    } else if (pickerWanted) {
      if ($("correct-modal").hidden) openCorrectPicker();
      else renderCorrectPicker();
    } else if (!$("correct-modal").hidden) {
      $("correct-modal").hidden = true;
    }
    updateTimer();
    requestAnimationFrame(fitCanvas);
  }


  /* ---------- Temporizador visual ----------
     Se pinta en cada fotograma para que el anillo y la barra se
     muevan suaves, sin saltos de cuarto de segundo. */
  var lastTimerText = "", lastUrgent = null;
  function updateTimer() {
    if (!state || $("screen-game").hidden) return;
    var left = Math.max(0, (deadline - Date.now()) / 1000);
    var timerEl = $("timer");
    var secs = Math.ceil(left);
    var text = state.phase === "podium" ||
        state.phase === "chainReveal" ? "–"
      : Math.floor(secs / 60) + ":" + ("0" + (secs % 60)).slice(-2);
    if (text !== lastTimerText) {
      lastTimerText = text;
      timerEl.textContent = text;
    }
    var urgent = left <= 10 && left > 0 &&
      (state.phase === "drawing" || state.phase === "choosing" ||
       state.phase === "chainWrite" || state.phase === "chainDraw");
    var total = state.phaseDuration || state.duration || 1;
    var frac = state.phase === "podium" ||
        state.phase === "chainReveal" ? 1
      : Math.max(0, Math.min(1, left / total));
    timerEl.style.setProperty("--frac", frac.toFixed(4));
    if (urgent !== lastUrgent) {
      lastUrgent = urgent;
      timerEl.classList.toggle("urgent", urgent);
      refreshMusic(); /* entra o sale la música de tensión */
    }
    if (state.mode === "teams" && state.phase === "drawing") {
      var passBtn = $("btn-pass");
      var lockLeft = Math.ceil((passUnlockAt - Date.now()) / 1000);
      var passText = lockLeft > 0
        ? "Pasar en " + lockLeft + "…" : "Pasar palabra";
      if (passBtn.textContent !== passText)
        passBtn.textContent = passText;
      passBtn.disabled = lockLeft > 0;
    }
    /* Cuenta atrás sonora en los últimos cinco segundos. */
    if (!state.awaitingWinner && secs >= 1 && secs <= 5 &&
        (state.phase === "drawing" || state.phase === "choosing" ||
         state.phase === "chainWrite" || state.phase === "chainDraw")) {
      var tickKey = state.turnId + ":" + state.phase + ":" + secs;
      if (tickKey !== lastTickKey) {
        lastTickKey = tickKey;
        playSound("tick", { step: 5 - secs });
      }
    }
  }
  /* Teléfono roto: al acabarse el tiempo entregas lo que
     tengas entre manos, y si tu paso o el dibujo de la
     revelación no ha llegado, se pide otra vez. */
  function chainAutoCheck() {
    if (!state || state.mode !== "telefono") return;
    var now = Date.now();
    if (state.phase === "chainWrite" || state.phase === "chainDraw") {
      var task = myPrivate.chain &&
        myPrivate.chain.step === state.chainStep;
      if (task && chainDoneStep !== state.chainStep && deadline &&
          now >= deadline - 150 &&
          chainAutoSentStep !== state.chainStep) {
        chainAutoSentStep = state.chainStep;
        pressChainDone(true);
      }
      if (role === "guest" && !task && now - chainTaskReqAt > 3000) {
        chainTaskReqAt = now;
        if (transport) transport.sendToHost({ t: "chainNeedTask" });
      }
    } else if (state.phase === "chainReveal" && role === "guest" &&
               state.chainReveal &&
               state.chainReveal.kind === "draw") {
      var key = state.chainReveal.album + ":" + state.chainReveal.step;
      if (chainRevealDrawKey !== key && now - chainTaskReqAt > 3000) {
        chainTaskReqAt = now;
        if (transport) transport.sendToHost({ t: "chainNeedReveal" });
      }
    }
  }
  var lastTimerFrame = 0;
  (function timerLoop(now) {
    /* 30 fps bastan para el anillo y la cuenta atrás; el resto
       del fotograma queda para dibujar. */
    if (!lastTimerFrame || now - lastTimerFrame >= 33) {
      lastTimerFrame = now;
      updateTimer();
      chainAutoCheck();
    }
    requestAnimationFrame(timerLoop);
  })(0);

  /* ---------- Tamaño del lienzo ---------- */
  /* Cuadro cuadrado: crece hasta tocar el ancho o el alto que le
     deja el escenario, en móvil y en escritorio. */
  var fittedSide = 0;
  function fitCanvas() {
    var wrap = $("canvas-wrap"), canvas = $("canvas");
    if (!wrap || $("screen-game").hidden) return;
    var side = Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight));
    if (!side || side === fittedSide) return;
    fittedSide = side;
    canvas.style.width = side + "px";
    canvas.style.height = side + "px";
  }
  function refitBoard() {
    /* Al girar o redimensionar cambia la proporción de la
       escena y con ella el centro real de cada casilla. */
    if (!state || state.mode !== "sixty" || !boardAnim.display ||
        $("overlay-roll").hidden) return;
    placeTokens(boardAnim.display);
  }
  window.addEventListener("resize", function () {
    fitCanvas();
    refitBoard();
  });
  window.addEventListener("orientationchange", function () {
    setTimeout(function () { fitCanvas(); refitBoard(); }, 250);
  });

  /* ============================================================
     CONTROLES
     ============================================================ */
  function readName() {
    var name = $("name-input").value.trim().slice(0, 16);
    me.name = name || "Jugador";
    return me.name;
  }

  /* Nada se selecciona, se arrastra ni abre el menú de la
     pulsación larga por accidente. Solo dentro de los campos
     que se escriben (nombre, código, palabras propias) se
     permite seleccionar y pegar como siempre. */
  function isEditable(el) {
    return !!(el && (el.tagName === "INPUT" ||
      el.tagName === "TEXTAREA" || el.isContentEditable));
  }
  ["contextmenu", "dragstart", "selectstart"].forEach(function (evName) {
    document.addEventListener(evName, function (ev) {
      if (!isEditable(ev.target)) ev.preventDefault();
    });
  });

  /* Cada gesto despierta el audio (iOS) hasta que suena de verdad,
     y cada botón suena. Los que ya disparan su propio sonido de
     fase o de acción se saltan aquí para no sonar dos veces. */
  ["pointerdown", "touchend", "keydown"].forEach(function (evName) {
    document.addEventListener(evName, function () {
      if (sfxOn || musicOn) unlockAudio();
      if (voiceOn && voice) voice.prime();
    }, { passive: true });
  });
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest ? ev.target.closest("button") : null;
    if (!btn || btn.disabled) return;
    var id = btn.id;
    var silent = ["btn-bots", "btn-join", "btn-copy-code", "btn-start",
      "btn-again", "btn-gallery-open", "btn-music", "btn-music-home",
      "btn-sound", "btn-sound-home", "btn-voice", "btn-voice-home",
      "btn-ready", "btn-roll", "btn-team-correct",
      "btn-chain-done", "btn-chain-done-write", "btn-chain-again",
      "tool-undo", "tool-clear"];
    if (silent.indexOf(id) >= 0) return;
    if (btn.closest("#word-choices") || btn.closest("#correct-list"))
      return;
    if (id === "btn-create") playSound("create");
    else if (id === "btn-correct" || id === "btn-guessed")
      playSound("correctPress");
    else if (id === "btn-pass") playSound("pass");
    else if (btn.closest("#team-board")) playSound("select", {
      step: Number(btn.getAttribute("data-move-team") || 0) });
    else if (btn.closest("#opt-mode")) playSound("pop");
    else if (id === "btn-bot-plus") playSound("pop");
    else if (id === "btn-bot-minus" || id === "btn-leave-lobby" ||
             id === "btn-leave-game" || id === "btn-to-lobby" ||
             id === "btn-face-close" || id === "btn-help-close" ||
             id === "btn-correct-cancel")
      playSound("back");
    else if (btn.closest("#face-picker"))
      playSound("select", {
        step: Array.prototype.indexOf.call(btn.parentNode.children, btn)
      });
    else if (btn.closest("#palette"))
      playSound("color", {
        step: Array.prototype.indexOf.call(btn.parentNode.children, btn)
      });
    else if (btn.closest(".sizes") || btn.closest(".segmented") ||
             btn.closest("#shapes"))
      playSound("select", {
        step: Array.prototype.indexOf.call(btn.parentNode.children, btn)
      });
    else if (id === "tool-brush" || id === "tool-fill" ||
             id === "tool-eraser" || id === "tool-shapes" ||
             id === "avatar-btn")
      playSound("pop");
    else playSound("tap");
  });

  /* Elige tu avatar */
  var picker = $("face-picker");
  FACES.forEach(function (face, i) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.style.background = face.bg;
    btn.innerHTML = faceSvg(i);
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(i === me.face));
    btn.setAttribute("aria-label", "Avatar " + (i + 1));
    btn.addEventListener("click", function () {
      me.face = i;
      me.color = face.bg;
      Array.prototype.forEach.call(picker.children, function (b) {
        b.setAttribute("aria-checked", String(b === btn));
      });
      updateAvatarPreview();
      closeFacePicker();
    });
    picker.appendChild(btn);
  });
  /* Ventana emergente de caras: se abre tocando la cara junto al nombre. */
  function openFacePicker() {
    $("face-modal").hidden = false;
    var selected = picker.querySelector('[aria-checked="true"]');
    if (selected) selected.focus();
  }
  function closeFacePicker() {
    if ($("face-modal").hidden) return;
    $("face-modal").hidden = true;
    $("avatar-btn").focus();
  }
  $("avatar-btn").addEventListener("click", openFacePicker);
  $("btn-face-close").addEventListener("click", closeFacePicker);
  $("face-modal").addEventListener("click", function (ev) {
    if (ev.target === $("face-modal")) { playSound("back"); closeFacePicker(); }
  });
  function updateAvatarPreview() {
    var preview = $("avatar-preview");
    preview.style.background = me.color;
    preview.innerHTML = faceSvg(me.face);
  }
  updateAvatarPreview();

  $("btn-create").addEventListener("click", function () {
    readName();
    $("home-error").hidden = true;
    createRoom(false);
  });
  $("btn-bots").addEventListener("click", function () {
    readName();
    $("home-error").hidden = true;
    createRoom(true);
  });
  $("btn-join").addEventListener("click", function () {
    readName();
    var code = net.normalizeCode($("code-input").value);
    if (!net.isValidCode(code)) {
      playSound("error");
      var err = $("home-error");
      err.textContent = "Ese código no tiene el formato correcto: son 5 letras y números.";
      err.hidden = false;
      return;
    }
    playSound("joinRoom");
    $("home-error").hidden = true;
    joinRoom(code);
  });
  $("code-input").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") $("btn-join").click();
  });

  $("btn-copy-code").addEventListener("click", function () {
    var text = net.formatCode(roomCode);
    function done() { playSound("copy"); toast("Código copiado: " + text); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        fallbackCopy(text); done();
      });
    } else { fallbackCopy(text); done(); }
  });
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* Ajustes del anfitrión */
  function segmentedHandler(id, apply) {
    $(id).addEventListener("click", function (ev) {
      var btn = ev.target.closest("button");
      if (!btn || role !== "host") return;
      apply(Number(btn.getAttribute("data-value")));
      broadcastState();
    });
  }
  segmentedHandler("opt-rounds", function (v) { host.settings.rounds = v; });
  segmentedHandler("opt-time", function (v) {
    if (host.settings.mode === "sixty") return;
    host.settings.duration = v;
    host.settings.durationTouched = true;
  });
  segmentedHandler("opt-teams", function (v) {
    host.settings.teamCount = v;
    state.teams = freshTeams(v);
    balanceTeams();
  });
  /* Cambiar de modo: equipos equilibrados de salida y tiempo por
     defecto del modo si el anfitrión no ha puesto uno a su gusto. */
  $("opt-mode").addEventListener("click", function (ev) {
    var btn = ev.target.closest("button");
    /* Un modo oculto en el selector (hoy «60 segundos») no se
       puede elegir: quitar su hidden en index.html lo reactiva. */
    if (!btn || btn.hidden || role !== "host" ||
        state.phase !== "lobby") return;
    var mode = btn.getAttribute("data-value");
    if (!MODES[mode] || mode === host.settings.mode) return;
    host.settings.mode = mode;
    if (mode === "teams")
      host.settings.teamCount = Math.max(2, Math.min(4,
        Math.floor(state.players.length / 2) || 2));
    else if (mode === "sixty")
      host.settings.teamCount = Math.max(2, Math.min(6,
        Math.ceil(Math.max(state.players.length, 4) / 2)));
    state.teams = freshTeams(host.settings.teamCount);
    if (mode === "teams" || mode === "sixty") balanceTeams();
    if (!host.settings.durationTouched && mode !== "sixty")
      host.settings.duration = MODES[mode].duration;
    seatsSig = "";
    preloadVoiceForMode();
    broadcastState();
  });
  /* Tiempo personalizado, además de 45/70/100. */
  $("custom-time").addEventListener("change", function () {
    if (role !== "host" || host.settings.mode === "sixty") return;
    var v = Math.round(Number(this.value));
    if (!isFinite(v)) { this.value = host.settings.duration; return; }
    v = Math.max(15, Math.min(300, v));
    this.value = v;
    host.settings.duration = v;
    host.settings.durationTouched = true;
    playSound("select");
    broadcastState();
  });
  $("btn-balance").addEventListener("click", function () {
    if (role !== "host" || state.phase !== "lobby") return;
    balanceTeams();
    playSound("pop");
    toast("Equipos equilibrados");
    broadcastState();
  });
  /* Mover gente entre equipos tocando los colores. */
  $("team-board").addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-move-player]");
    if (!btn || role !== "host") return;
    movePlayerToTeam(btn.getAttribute("data-move-player"),
      Number(btn.getAttribute("data-move-team")));
  });
  $("btn-bot-plus").addEventListener("click", function () {
    if (role !== "host") return;
    if (!addBot()) toast("La sala ya está llena (13)");
    broadcastState();
  });
  $("btn-bot-minus").addEventListener("click", function () {
    if (role !== "host") return;
    removeBot();
    broadcastState();
  });
  $("btn-start").addEventListener("click", function () {
    if (role !== "host") return;
    host.settings.customWords = $("custom-words").value
      .split(/[,\n]/)
      .map(function (w) { return w.trim().toLowerCase(); })
      .filter(function (w) { return w.length >= 2 && w.length <= 30; })
      .slice(0, 40);
    startGame(null);
  });
  $("btn-gallery-open").addEventListener("click", openGallery);
  $("btn-gallery-prev").addEventListener("click", function () { stepGallery(-1); });
  $("btn-gallery-next").addEventListener("click", function () { stepGallery(1); });
  $("btn-gallery-skip").addEventListener("click", closeGallery);
  $("btn-again").addEventListener("click", function () {
    if (role === "host") startGame(null);
  });
  $("btn-to-lobby").addEventListener("click", function () {
    if (role === "host") backToLobby();
  });
  $("btn-leave-lobby").addEventListener("click", openLeaveConfirm);
  $("btn-leave-game").addEventListener("click", openLeaveConfirm);
  $("btn-leave-cancel").addEventListener("click", closeLeaveConfirm);
  $("btn-leave-confirm").addEventListener("click", function () {
    leaveToHome(null);
  });
  $("leave-modal").addEventListener("click", function (ev) {
    if (ev.target === $("leave-modal")) closeLeaveConfirm();
  });

  /* Elegir palabra */
  $("word-choices").addEventListener("click", function (ev) {
    var btn = ev.target.closest("button");
    if (btn) pickWord(Number(btn.getAttribute("data-index")));
  });

  /* Acierto en voz alta: solo quien dibuja tiene botón, salvo
     quien adivina cuando dibuja un bot */
  $("btn-correct").addEventListener("click", pressCorrectButton);
  $("btn-guessed").addEventListener("click", pressGuessedButton);
  $("btn-team-correct").addEventListener("click", pressTeamCorrect);
  $("btn-pass").addEventListener("click", pressPass);
  REACTIONS.forEach(function (reaction) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "reaction-btn";
    btn.setAttribute("aria-label", "Reacción: " + reaction.label);
    btn.title = reaction.label;
    btn.innerHTML = reaction.svg;
    btn.addEventListener("click", function () {
      sendReaction(reaction.kind, btn);
    });
    $("reactions-row").appendChild(btn);
  });
  $("btn-chain-done").addEventListener("click", function () {
    pressChainDone(false);
  });
  $("btn-chain-done-write").addEventListener("click", function () {
    pressChainDone(false);
  });
  $("btn-chain-random").addEventListener("click", function () {
    $("chain-input").value = pickChainPhraseLocal();
    $("chain-input").focus();
  });
  $("chain-input").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault();
      pressChainDone(false);
    }
  });
  $("btn-chain-next").addEventListener("click", function () {
    if (role === "host") nextChainReveal(false);
  });
  $("btn-chain-skip").addEventListener("click", function () {
    if (role === "host") nextChainReveal(true);
  });
  $("btn-chain-prev").addEventListener("click", function () {
    if (role === "host") prevChainReveal();
  });
  $("btn-chain-save").addEventListener("click", pressChainSave);
  $("btn-chain-finish").addEventListener("click", function () {
    if (role === "host") finishChainReveal();
  });
  $("btn-chain-again").addEventListener("click", function () {
    if (role === "host") startGame(null);
  });
  $("btn-chain-lobby").addEventListener("click", function () {
    if (role === "host") backToLobby();
  });
  $("btn-ready").addEventListener("click", function () {
    playSound("drawStart");
    pressReady();
  });
  $("btn-roll").addEventListener("click", pressRoll);
  $("correct-list").addEventListener("click", function (ev) {
    var btn = ev.target.closest("button");
    if (btn) pickWinner(btn.getAttribute("data-player-id"));
  });
  $("btn-correct-cancel").addEventListener("click", cancelCorrectPicker);
  $("correct-modal").addEventListener("click", function (ev) {
    if (ev.target === $("correct-modal")) {
      playSound("back");
      cancelCorrectPicker();
    }
  });

  /* Herramientas de dibujo. La barra es una sola fila para que
     el lienzo gane el alto: colores, grosores y figuras (solo
     Teléfono roto) se abren en un panel sobre el lienzo y se
     cierran al elegir, al tocar fuera o con Escape. */
  function closeToolPanels() {
    $("palette").hidden = true;
    $("sizes").hidden = true;
    $("shapes").hidden = true;
    $("tool-color").setAttribute("aria-expanded", "false");
    $("tool-size").setAttribute("aria-expanded", "false");
    $("tool-shapes").setAttribute("aria-expanded", "false");
  }
  function toggleToolPanel(panelId, btnId) {
    var panel = $(panelId), wasHidden = panel.hidden;
    closeToolPanels();
    if (wasHidden) {
      panel.hidden = false;
      $(btnId).setAttribute("aria-expanded", "true");
    }
  }
  $("tool-color").addEventListener("click", function () {
    toggleToolPanel("palette", "tool-color");
  });
  $("tool-size").addEventListener("click", function () {
    toggleToolPanel("sizes", "tool-size");
  });
  $("tool-shapes").addEventListener("click", function () {
    toggleToolPanel("shapes", "tool-shapes");
  });
  /* Elegir figura la deja como herramienta y cierra el panel; el
     botón de la fila pasa a enseñar esa figura. Contorno o
     rellena se puede cambiar sin cerrar, antes o después. */
  document.querySelectorAll(".shapes-grid button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      board.setShape(btn.getAttribute("data-shape"));
      document.querySelectorAll(".shapes-grid button").forEach(function (b) {
        b.setAttribute("aria-checked", String(b === btn));
      });
      var icon = btn.querySelector("svg");
      if (icon) $("shape-icon").innerHTML = icon.outerHTML;
      syncToolButtons();
      closeToolPanels();
    });
  });
  document.querySelectorAll(".shape-fill-row button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      board.setShapeFill(btn.getAttribute("data-shape-fill") === "1");
      document.querySelectorAll(".shape-fill-row button")
        .forEach(function (b) {
          b.setAttribute("aria-checked", String(b === btn));
        });
    });
  });
  document.addEventListener("pointerdown", function (ev) {
    if (!$("toolbar").contains(ev.target)) closeToolPanels();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeToolPanels();
  });
  var palette = $("palette");
  PALETTE.forEach(function (color, i) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.style.background = color;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(i === 0));
    btn.setAttribute("aria-label", "Color " + color);
    btn.addEventListener("click", function () {
      board.setColor(color);
      $("color-swatch").style.background = color;
      Array.prototype.forEach.call(palette.children, function (b) {
        b.setAttribute("aria-checked", String(b === btn));
      });
      syncToolButtons();
      closeToolPanels();
    });
    palette.appendChild(btn);
  });
  $("color-swatch").style.background = PALETTE[0];
  document.querySelectorAll(".sizes button").forEach(function (btn) {
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked",
      String(Number(btn.getAttribute("data-size")) === board.getSize()));
    btn.addEventListener("click", function () {
      board.setSize(Number(btn.getAttribute("data-size")));
      document.querySelectorAll(".sizes button").forEach(function (b) {
        b.setAttribute("aria-checked", String(b === btn));
      });
      $("size-dot").className =
        "dot " + btn.querySelector(".dot").className.replace("dot ", "");
      closeToolPanels();
    });
  });
  function syncToolButtons() {
    $("tool-brush").setAttribute("aria-pressed", String(board.getTool() === "brush"));
    $("tool-fill").setAttribute("aria-pressed", String(board.getTool() === "fill"));
    $("tool-eraser").setAttribute("aria-pressed", String(board.getTool() === "eraser"));
    $("tool-shapes").setAttribute("aria-pressed", String(board.getTool() === "shape"));
  }
  $("tool-brush").addEventListener("click", function () { board.setTool("brush"); syncToolButtons(); });
  $("tool-fill").addEventListener("click", function () { board.setTool("fill"); syncToolButtons(); });
  $("tool-eraser").addEventListener("click", function () { board.setTool("eraser"); syncToolButtons(); });
  $("tool-undo").addEventListener("click", requestUndo);
  $("tool-clear").addEventListener("click", requestClear);

  /* Música y efectos, cada uno con su botón, en el inicio y en
     la partida: se pueden silenciar por separado. */
  function syncAudioButtons() {
    [[[$("btn-music"), $("btn-music-home")], musicOn, "música"],
     [[$("btn-sound"), $("btn-sound-home")], sfxOn, "sonidos"],
     [[$("btn-voice"), $("btn-voice-home")], voiceOn, "la voz del presentador"]
    ].forEach(function (entry) {
      var on = entry[1], what = entry[2];
      entry[0].forEach(function (btn) {
        if (!btn) return;
        btn.setAttribute("aria-pressed", String(!on));
        btn.setAttribute("aria-label",
          (on ? "Silenciar " : "Activar ") + what);
        btn.classList.toggle("sound-off", !on);
      });
    });
    $("music-home-text").textContent = musicOn ? "Música" : "Sin música";
    $("sound-home-text").textContent = sfxOn ? "Sonidos" : "Sin sonidos";
    $("voice-home-text").textContent = voiceOn ? "Voz" : "Sin voz";
  }
  function pauseSilentLoopIfAllOff() {
    if (!sfxOn && !musicOn && silentLoop) silentLoop.pause();
  }
  function toggleMusic() {
    musicOn = !musicOn;
    syncAudioButtons();
    if (musicOn) {
      unlockAudio();
      refreshMusic();
    } else {
      stopMusic();
      pauseSilentLoopIfAllOff();
    }
  }
  function toggleSfx() {
    sfxOn = !sfxOn;
    syncAudioButtons();
    if (sfxOn) {
      unlockAudio();
      playSound("select");
    } else {
      pauseSilentLoopIfAllOff();
    }
  }
  function toggleVoice() {
    voiceOn = !voiceOn;
    syncAudioButtons();
    if (voice) voice.setEnabled(voiceOn);
    if (voiceOn) {
      unlockAudio();
      /* Muestra del presentador grabado, para oír cómo suena. */
      if (voice) voice.announce("voz-activada", { urgent: true });
    }
  }
  $("btn-voice").addEventListener("click", toggleVoice);
  $("btn-voice-home").addEventListener("click", toggleVoice);
  $("btn-music").addEventListener("click", toggleMusic);
  $("btn-music-home").addEventListener("click", toggleMusic);
  $("btn-sound").addEventListener("click", toggleSfx);
  $("btn-sound-home").addEventListener("click", toggleSfx);
  syncAudioButtons();
  function openHelp() { $("help-modal").hidden = false; }
  function closeHelp() { $("help-modal").hidden = true; }
  $("btn-help-home").addEventListener("click", openHelp);
  $("btn-help-game").addEventListener("click", openHelp);
  $("btn-help-close").addEventListener("click", closeHelp);
  $("help-modal").addEventListener("click", function (ev) {
    if (ev.target === $("help-modal")) { playSound("back"); closeHelp(); }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    closeFacePicker();
    closeHelp();
    closeLeaveConfirm();
    cancelCorrectPicker();
  });

  /* Como en las demás apps: nada de recargar tirando hacia abajo
     (overscroll en el CSS), nada de doble pulso ni de agrandar con
     pellizco. */
  document.addEventListener("gesturestart", function (ev) { ev.preventDefault(); });
  document.addEventListener("dblclick", function (ev) { ev.preventDefault(); });
  document.addEventListener("touchmove", function (ev) {
    if (ev.touches.length > 1) ev.preventDefault();
  }, { passive: false });

  /* Si el anfitrión cierra la pestaña, avisa a la sala. */
  window.addEventListener("pagehide", function () {
    if (role === "host" && transport)
      transport.publishPublic({ t: "hostBye" });
    if (role === "guest" && transport)
      transport.sendToHost({ t: "leave" });
  });
})();

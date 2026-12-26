/* Drawtonary — partida para hasta 13 personas, como el Pictionary de
   toda la vida: no hay chat, se adivina en voz alta y los que
   adivinan no tienen botón. Cuando alguien acierta, quien dibuja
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
   mensajes: los bots aciertan sin mostrar intentos (quien dibuja
   recibe un aviso para marcarlo) y dibujan trazos preparados, para
   jugar también en solitario: si dibuja un bot, acierta el primer
   bot que lo diga. Al acabar la partida pasan solos todos los
   dibujos con marco dorado, la palabra en azul y el nombre de
   quien los dibujó en negro, antes de la clasificación. Cada
   acción suena: empezar la ronda, acertar, sumar puntos, botones,
   herramientas y el pase final, con sonidos sintetizados, y hay
   música de fondo que cambia según el momento: menú, partida,
   tensión en los últimos segundos, pase final y clasificación.
   Arriba no se enseña la dificultad ni los puntos de la palabra,
   ni hay pistas de letras: quien adivina solo ve el dibujo y
   quién está dibujando. */
(function () {
  "use strict";

  var net = window.Drawtonary.net;
  var words = window.Drawtonary.words;
  var MAX_PLAYERS = 13;
  var CHOOSE_SECONDS = 15;
  var REVEAL_SECONDS = 5;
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
  var correctListSig = "";
  var sfxOn = true;    /* efectos de sonido */
  var musicOn = true;  /* música de fondo, independiente */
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
  var guestTimers = [];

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

  /* Solo anfitrión */
  var host = null;
  function freshHost() {
    return {
      settings: { rounds: 2, duration: 70, customWords: [] },
      tokens: {}, lastSeen: {},
      order: [], turnIdx: -1, turnId: 0,
      word: "", choices: [], choiceTiers: [], usedWords: {},
      phaseEndsAt: 0, chooseAt: 0, drawerGoneSince: 0,
      pending: null,      /* acierto pulsado: puntos y tiempo en pausa */
      correctShout: null, /* un bot lo ha dicho y espera que lo marquen */
      botGuess: {}, botDrawTimer: null, botSeq: 0,
      heartbeatTimer: null, tickTimer: null, lastStateSent: 0
    };
  }

  var board = window.Drawtonary.drawing.create($("canvas"), {
    canDraw: function () {
      return state && state.phase === "drawing" && state.drawerId === me.id &&
        !state.awaitingWinner;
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
     Secuenciador con adelanto sobre una progresión de fiesta
     (Do–La menor–Fa–Sol): bajo, colchón de acordes, melodía con
     eco y percusión ligera. Cada momento tiene su tempo y su
     arreglo, y al cambiar el volumen se funde sin cortes. */
  function midiFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var CHORDS = {
    C:  { root: 48, tones: [60, 64, 67] },
    Am: { root: 45, tones: [57, 60, 64] },
    F:  { root: 41, tones: [53, 57, 60] },
    G:  { root: 43, tones: [55, 59, 62] }
  };
  var MUSIC = {
    menu: { bpm: 112, gain: 0.5, drums: 0, pad: true, bass: [0, 3, 6],
      prog: [CHORDS.C, CHORDS.Am, CHORDS.F, CHORDS.G],
      melody: [72, 0, 76, 0, 79, 0, 76, 0,
               74, 0, 72, 0, 69, 0, 0, 0,
               72, 0, 76, 0, 81, 0, 79, 0,
               76, 0, 74, 0, 72, 0, 0, 0] },
    game: { bpm: 126, gain: 0.4, drums: 1, pad: true, bass: [0, 3, 6],
      prog: [CHORDS.C, CHORDS.Am, CHORDS.F, CHORDS.G],
      melody: [72, 0, 0, 76, 0, 0, 79, 0,
               0, 0, 76, 0, 74, 0, 0, 0,
               72, 0, 0, 69, 0, 0, 72, 0,
               74, 0, 76, 0, 0, 0, 0, 0] },
    tense: { bpm: 144, gain: 0.45, drums: 2, pad: false,
      bass: [0, 1, 2, 3, 4, 5, 6, 7],
      prog: [CHORDS.C, CHORDS.Am, CHORDS.F, CHORDS.G],
      melody: [76, 0, 76, 0, 79, 0, 76, 0,
               74, 0, 74, 0, 72, 0, 74, 0,
               76, 0, 76, 0, 81, 0, 79, 0,
               83, 0, 79, 0, 76, 0, 74, 0] },
    gallery: { bpm: 92, gain: 0.5, drums: 0, pad: true, arp: true,
      bass: [0, 4],
      prog: [CHORDS.C, CHORDS.G, CHORDS.Am, CHORDS.F],
      melody: null },
    podium: { bpm: 122, gain: 0.55, drums: 1, pad: true, bass: [0, 3, 6],
      prog: [CHORDS.C, CHORDS.F, CHORDS.G, CHORDS.C],
      melody: [72, 0, 76, 0, 79, 0, 84, 0,
               81, 0, 77, 0, 81, 0, 0, 0,
               79, 0, 83, 0, 86, 0, 83, 0,
               84, 0, 79, 0, 76, 0, 72, 0] }
  };
  function musicTone(freq, t, dur, type, vol, glideTo, echo) {
    var ctx = audioCtx;
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (glideTo)
      osc.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(audioMusicGain);
    if (echo && audioEcho) gain.connect(audioEcho);
    osc.start(t); osc.stop(t + dur + 0.05);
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
    var bar = Math.floor(step / 8) % 4, s = step % 8;
    var chord = cfg.prog[bar];
    if (s === 0 && cfg.pad) {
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
          gain.gain.exponentialRampToValueAtTime(0.03, t + stepDur * 1.6);
          gain.gain.setValueAtTime(0.03, t + stepDur * 6.4);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 8.2);
          osc.connect(filter); filter.connect(gain);
          gain.connect(audioMusicGain);
          osc.start(t); osc.stop(t + stepDur * 8.3);
        });
      });
    }
    if (cfg.bass.indexOf(s) >= 0) {
      musicTone(midiFreq(chord.root), t, stepDur * 1.7, "triangle", 0.17);
      musicTone(midiFreq(chord.root + 12), t, stepDur * 1.2, "sine", 0.05);
    }
    var note = cfg.melody ? cfg.melody[step % 32] : 0;
    if (note) {
      musicTone(midiFreq(note), t, stepDur * 1.9, "triangle", 0.1, null, true);
      musicTone(midiFreq(note), t, stepDur * 1.4, "square", 0.018, null, true);
    }
    if (cfg.arp && s % 2 === 0) {
      var idx = [0, 2, 1, 2][(s / 2) | 0];
      musicTone(midiFreq(chord.tones[idx] + 12), t, stepDur * 2.4,
        "sine", 0.075, null, true);
    }
    if (cfg.drums) {
      if (s === 0 || s === 4 || (cfg.drums === 2 && s === 7))
        musicTone(140, t, 0.13, "sine", 0.5, 48);
      if (s === 2 || s === 6) {
        musicNoise(t, 0.11, 0.13, 1900, "bandpass");
        musicTone(195, t, 0.07, "triangle", 0.07);
      }
      if (cfg.drums === 1 && (s === 2 || s === 6))
        musicNoise(t, 0.04, 0.05, 7500, "highpass");
      if (cfg.drums === 2 && s % 2 === 1)
        musicNoise(t, 0.035, 0.07, 7500, "highpass");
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
      musicStep = (musicStep + 1) % 32;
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
    if (musicMode && musicMode !== mode) {
      /* Fundido corto entre arreglos, sin perder el compás. */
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
    if (audioCtx && audioMusicGain) {
      var now = audioCtx.currentTime;
      audioMusicGain.gain.cancelScheduledValues(now);
      audioMusicGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
  }
  /* La música se agacha un momento bajo las fanfarrias. */
  function duckMusic() {
    if (!audioCtx || !musicMode || !audioMusicGain) return;
    var now = audioCtx.currentTime;
    var gain = audioMusicGain.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(MUSIC[musicMode].gain * 0.32, now, 0.05);
    gain.setTargetAtTime(MUSIC[musicMode].gain, now + 0.95, 0.45);
  }
  /* Qué música toca según la pantalla y la fase. */
  function desiredMusicMode() {
    if (!$("screen-home").hidden || !state) return "menu";
    if (state.phase === "lobby") return "menu";
    if (state.phase === "podium") return galleryOpen ? "gallery" : "podium";
    if ((state.phase === "drawing" || state.phase === "choosing") &&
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
    lastTickKey = "";
  }
  /* Suena según el cambio de estado que acaba de llegar, igual en
     el anfitrión y en cada invitado: empezar ronda, dibujar,
     acertar, sumar puntos, fin de partida y entradas/salidas. */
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
      return;
    }
    if (soundConnectedHumans !== null &&
        connectedHumans > soundConnectedHumans &&
        state.phase !== "podium")
      playSound("join");
    else if (soundConnectedHumans !== null &&
             connectedHumans < soundConnectedHumans)
      playSound("leave");
    if (state.phase !== soundPhase) {
      if (state.phase === "choosing") {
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
        if (state.winnerId) {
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
      players: state.players.map(function (p) {
        return { id: p.id, name: p.name, color: p.color, face: p.face,
                 score: p.score, hits: p.hits || 0, speed: p.speed || 0,
                 delta: p.delta, isBot: !!p.isBot, connected: p.connected,
                 guessed: !!p.guessed };
      }),
      drawerId: state.drawerId,
      round: state.round,
      rounds: host.settings.rounds,
      duration: host.settings.duration,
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
      timeLeft: host.pending ? host.pending.remainingMs / 1000
        : Math.max(0, (host.phaseEndsAt - Date.now()) / 1000),
      phaseDuration: state.phaseDuration
    };
  }
  function broadcastState() {
    if (role !== "host") return;
    state.turnId = host.turnId;
    state.rounds = host.settings.rounds;
    state.duration = host.settings.duration;
    state.awaitingWinner = !!host.pending;
    state.pendingPoints = host.pending ? host.pending.points : 0;
    state.pendingDrawerPoints = host.pending ? host.pending.drawerPoints : 0;
    state.pendingBase = host.pending ? host.pending.base : 0;
    state.pendingTimeBonus = host.pending ? host.pending.timeBonus : 0;
    state.pendingRemainingMs = host.pending ? host.pending.remainingMs : 0;
    deadline = host.pending ? Date.now() + host.pending.remainingMs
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

  /* ============================================================
     ANFITRIÓN: motor de partida
     ============================================================ */
  function createRoom(withBots) {
    role = "host";
    host = freshHost();
    roomCode = net.makeCode();
    state = { phase: "lobby", players: [{ id: me.id, name: me.name,
              color: me.color, face: me.face, score: 0, delta: 0,
              hits: 0, speed: 0, isBot: false,
              connected: true, guessed: false }],
              drawerId: null, round: 1, rounds: 2, duration: 70,
              pattern: [], wordLength: 0, difficulty: null, basePoints: 0,
              winnerId: null, awaitingWinner: false, pendingPoints: 0,
              pendingDrawerPoints: 0,
              pendingBase: 0, pendingTimeBonus: 0, pendingRemainingMs: 0,
              revealWord: "", revealBase: 0, revealTimeBonus: 0,
              phaseDuration: 0, turnId: 0 };
    myPrivate = {};
    resetGallery();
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
      score: 0, delta: 0, hits: 0, speed: 0, isBot: true,
      connected: true, guessed: false,
      skill: rand(0.35, 0.85) };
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

  /* Una palabra de cada dificultad, ordenadas de menos a más puntos. */
  function pickChoices(forBot) {
    var pool = forBot ? words.drawable.slice()
      : words.list.concat(host.settings.customWords);
    var fresh = pool.filter(function (w) {
      return !host.usedWords[words.normalize(w)];
    });
    var chosen = [], tiers = [];
    [0, 1, 2].forEach(function (tier) {
      var candidates = fresh.filter(function (w) {
        return words.difficulty(w) === tier && chosen.indexOf(w) < 0;
      });
      if (!candidates.length) candidates = pool.filter(function (w) {
        return words.difficulty(w) === tier && chosen.indexOf(w) < 0;
      });
      if (!candidates.length) candidates = fresh.concat(pool).filter(function (w) {
        return chosen.indexOf(w) < 0;
      });
      var word = candidates[Math.floor(Math.random() * candidates.length)];
      chosen.push(word);
      tiers.push(words.difficulty(word));
    });
    var pairs = chosen.map(function (w, i) { return { word: w, tier: tiers[i] }; })
      .sort(function (a, b) { return a.tier - b.tier; });
    return {
      words: pairs.map(function (x) { return x.word; }),
      tiers: pairs.map(function (x) { return x.tier; })
    };
  }

  function startGame(firstDrawerId) {
    if (state.players.length < 2) {
      playSound("error");
      toast("Hace falta al menos otra persona o un bot para empezar");
      return;
    }
    state.players.forEach(function (p) {
      p.score = 0; p.delta = 0; p.hits = 0; p.speed = 0; p.guessed = false;
    });
    resetGallery();
    host.usedWords = {};
    state.round = 1;
    host.order = shuffle(state.players.map(function (p) { return p.id; }));
    if (firstDrawerId) {
      host.order = [firstDrawerId].concat(
        host.order.filter(function (id) { return id !== firstDrawerId; }));
    }
    host.turnIdx = -1;
    showScreen("game");
    nextTurn();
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
    host.usedWords[words.normalize(word)] = true;
    state.phase = "drawing";
    state.phaseDuration = host.settings.duration;
    host.phaseEndsAt = Date.now() + host.settings.duration * 1000;
    /* Sin pistas de letras: ni huecos ni letras que se revelen.
       Quien adivina solo ve el dibujo. */
    state.wordLength = 0;
    state.pattern = [];
    var d = drawer();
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

  function eligibleGuessers() {
    return state.players.filter(function (p) {
      return p.id !== state.drawerId && (p.connected || p.isBot);
    });
  }
  function checkNoGuessers() {
    if (state.phase === "drawing" && !eligibleGuessers().length) endTurn();
  }

  /* Puntos del acierto: quien acierta gana los de la dificultad de
     la palabra más un bonus de tiempo de 1 a 9 según lo que
     quedaba; quien dibuja gana solo los de la palabra, así que
     quien adivina siempre suma más en ese turno. La fracción de
     tiempo exacta va en speed para desempatar si igualan. */
  function scoreForTimeLeft(timeLeft) {
    var base = state.basePoints || DIFFICULTIES[0].points;
    var frac = Math.max(0, Math.min(1, timeLeft / host.settings.duration));
    var timeBonus = timeBonusForFrac(frac);
    return { base: base, timeBonus: timeBonus, speed: frac,
             guesserPoints: base + timeBonus, drawerPoints: base };
  }
  function scoreNow() {
    return scoreForTimeLeft(Math.max(0, (host.phaseEndsAt - Date.now()) / 1000));
  }

  function awardCorrect(guesserId, score) {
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
                     remainingMs: remainingMs };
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

  function endTurn() {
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
    host.pending = null;
    host.correctShout = null;
    state.phase = "lobby";
    state.drawerId = null;
    state.winnerId = null;
    state.round = 1;
    state.players.forEach(function (p) { p.delta = 0; p.guessed = false; });
    /* Fuera los que se desconectaron durante la partida. */
    state.players = state.players.filter(function (p) {
      return p.connected || p.isBot || p.id === me.id;
    });
    showScreen("lobby");
    broadcastState();
  }

  /* Un bot ha adivinado: no se muestran intentos. Si dibuja una
     persona, recibe un aviso y lo marca con «¡Acertó!»; si dibuja
     un bot, el acierto vale al momento. */
  function botGuessed(bot) {
    var d = drawer();
    if (d && d.isBot) {
      awardCorrect(bot.id, scoreNow());
      return;
    }
    host.correctShout = { botId: bot.id, nextRepeatAt: Date.now() + 9000 };
    if (d && d.id === me.id) {
      correctAttention = true;
      playSound("botShout");
      toast(bot.name + " lo ha adivinado: pulsa «¡Acertó!»");
      render();
    } else if (d && transport) {
      transport.sendTo(d.id, { t: "botSaid", name: bot.name });
    }
  }

  /* ---------- Bots ---------- */
  function botGuessTick(now) {
    if (state.phase !== "drawing" || host.pending || host.correctShout) return;
    var elapsed = host.settings.duration - Math.max(0, (host.phaseEndsAt - now) / 1000);
    var frac = elapsed / host.settings.duration;
    var tierFactor = [1.3, 1, 0.65][state.difficulty || 0];
    state.players.forEach(function (bot) {
      if (!bot.isBot || bot.id === state.drawerId || bot.guessed) return;
      if (state.phase !== "drawing" || host.correctShout) return;
      var bg = host.botGuess[bot.id];
      if (!bg || now < bg.nextAt) return;
      bg.nextAt = now + rand(6000, 12000) - (bot.skill || 0.5) * 2500;
      var p = (bot.skill || 0.5) * (0.06 + 0.62 * frac * frac) * tierFactor;
      if (elapsed < 12) p *= 0.2;
      if (Math.random() < p) botGuessed(bot);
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
    var targetMs = host.settings.duration * 620;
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
    board.addAction(action);
    if (transport)
      transport.publishPublic({ t: "draw", from: state.drawerId, action: action });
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
      if (p.connected && seen && now - seen > 18000) {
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

    if (state.phase === "choosing") {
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
        if (now - host.drawerGoneSince > 6000) { nextTurn(); return; }
      } else host.drawerGoneSince = 0;
      if (now >= host.phaseEndsAt) chooseWord(state.drawerId, 0);
    } else if (state.phase === "drawing") {
      var dr = drawer();
      if (dr && !dr.isBot && dr.id !== me.id && !dr.connected) {
        if (!host.drawerGoneSince) host.drawerGoneSince = now;
        if (now - host.drawerGoneSince > 8000) {
          endTurn();
          return;
        }
      } else host.drawerGoneSince = 0;
      if (host.pending) return; /* reloj en pausa eligiendo el nombre */
      if (host.correctShout && now >= host.correctShout.nextRepeatAt) {
        var shouter = playerById(host.correctShout.botId);
        if (shouter && shouter.isBot) botGuessed(shouter);
        else host.correctShout = null;
      }
      botGuessTick(now);
      if (now >= host.phaseEndsAt) endTurn();
    } else if (state.phase === "reveal") {
      if (now >= host.phaseEndsAt) nextTurn();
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
    else if (msg.t === "awardCorrect") confirmCorrect(fromId, msg.playerId);
    else if (msg.t === "cancelCorrect") cancelCorrect(fromId);
    else if (msg.t === "choose") chooseWord(fromId, msg.index | 0);
    else if (msg.t === "draw") {
      if (state.phase === "drawing" && state.drawerId === fromId && !host.pending && msg.action) {
        board.addAction(msg.action);
        if (transport)
          transport.publishPublic({ t: "draw", from: fromId, action: msg.action });
      }
    } else if (msg.t === "undo") {
      if (state.phase === "drawing" && state.drawerId === fromId && !host.pending) {
        board.popLast();
        if (transport) transport.publishPublic({ t: "undo", from: fromId });
      }
    } else if (msg.t === "clear") {
      if (state.phase === "drawing" && state.drawerId === fromId && !host.pending) {
        var action = { k: "clear" };
        board.addAction(action);
        if (transport)
          transport.publishPublic({ t: "draw", from: fromId, action: action });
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
                 score: 0, delta: 0, hits: 0, speed: 0,
                 isBot: false, connected: true, guessed: false };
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
        return { k: "s", id: a.id, c: a.c, w: a.w,
                 pts: a.pts.filter(function (_, i) { return i % 2 === 0 || i === a.pts.length - 1; }) };
      });
    }
    if (transport) {
      transport.sendTo(fromId, {
        t: "welcome", code: roomCode, state: publicState(),
        actions: state.phase === "lobby" ? [] : actions,
        gallery: state.phase === "podium" ? compactGallery() : null
      });
      if (state.drawerId === fromId && state.phase === "choosing")
        transport.sendTo(fromId, { t: "choices", choices: host.choices,
          tiers: host.choiceTiers, turnId: host.turnId });
      if (state.drawerId === fromId && state.phase === "drawing")
        transport.sendTo(fromId, { t: "yourWord", word: host.word, turnId: host.turnId });
    }
    broadcastState();
  }

  /* ============================================================
     INVITADO
     ============================================================ */
  function joinRoom(code) {
    role = "guest";
    roomCode = code;
    state = { phase: "lobby", players: [], drawerId: null, round: 1,
              rounds: 2, duration: 70, pattern: [], wordLength: 0,
              difficulty: null, basePoints: 0, winnerId: null,
              awaitingWinner: false, pendingPoints: 0,
              pendingDrawerPoints: 0, pendingBase: 0,
              pendingTimeBonus: 0, pendingRemainingMs: 0,
              revealWord: "", revealBase: 0, revealTimeBonus: 0,
              phaseDuration: 0, turnId: 0 };
    myPrivate = {};
    resetGallery();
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
      if (msg.from !== me.id) board.addAction(msg.action);
      return;
    }
    if (msg.t === "undo") { board.popLast(); return; }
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
      toast(msg.name + " lo ha adivinado: pulsa «¡Acertó!»");
      render();
      return;
    }
    if (msg.t === "correctRejected") {
      if (state && state.phase === "drawing" && state.awaitingWinner) {
        toast("Esa persona ya no está: elige otra");
        openCorrectPicker();
      } else {
        $("correct-modal").hidden = true;
        toast("El turno ya ha terminado");
      }
      return;
    }
    if (msg.t === "yourWord") { myPrivate = { word: msg.word }; render(); return; }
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
    state = next;
    deadline = Date.now() + (next.timeLeft || 0) * 1000;
    if (next.turnId !== undefined && next.turnId !== lastTurnId) {
      if (lastTurnId !== -1 && next.phase === "choosing") board.reset();
      lastTurnId = next.turnId;
      correctAttention = false;
        if (state.drawerId !== me.id) myPrivate = {};
    }
    if (wasLobby && next.phase !== "lobby") showScreen("game");
    if (!wasLobby && next.phase === "lobby") showScreen("lobby");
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
    else if (action.k === "s" && action.id !== lastStrokeSoundId) {
      lastStrokeSoundId = action.id;
      playSound("pencil");
    }
    if (role === "host") {
      if (transport)
        transport.publishPublic({ t: "draw", from: me.id, action: action });
    } else if (role === "guest" && transport) {
      transport.sendToHost({ t: "draw", action: action });
    }
  }
  function requestUndo() {
    if (!state || state.drawerId !== me.id || state.phase !== "drawing") return;
    playSound("undo");
    if (role === "host") {
      board.popLast();
      if (transport) transport.publishPublic({ t: "undo", from: me.id });
    } else if (transport) transport.sendToHost({ t: "undo" });
  }
  function requestClear() {
    if (!state || state.drawerId !== me.id || state.phase !== "drawing") return;
    playSound("clear");
    if (role === "host") {
      var action = { k: "clear" };
      board.addAction(action);
      if (transport)
        transport.publishPublic({ t: "draw", from: me.id, action: action });
    } else if (transport) {
      board.addAction({ k: "clear" });
      transport.sendToHost({ t: "clear" });
    }
  }
  /* «¡Acertó!»: abre el selector de nombres y pausa el reloj. */
  function pressCorrectButton() {
    if (!state || state.phase !== "drawing" || state.drawerId !== me.id) return;
    correctAttention = false;
    openCorrectPicker();
    if (role === "host") pressCorrect(me.id);
    else if (transport) transport.sendToHost({ t: "correctPressed" });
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
      if (confirmCorrect(me.id, playerId)) $("correct-modal").hidden = true;
      else toast("Esa persona ya no está: elige otra");
    } else if (transport) {
      $("correct-modal").hidden = true;
      transport.sendToHost({ t: "awardCorrect", playerId: playerId });
    }
  }
  function cancelCorrectPicker() {
    if ($("correct-modal").hidden) return;
    $("correct-modal").hidden = true;
    if (role === "host") cancelCorrect(me.id);
    else if (role === "guest" && transport)
      transport.sendToHost({ t: "cancelCorrect" });
  }
  function pickWord(index) {
    if (role === "host") chooseWord(me.id, index);
    else if (transport) transport.sendToHost({ t: "choose", index: index });
  }

  function leaveToHome(message) {
    if (role === "host" && transport)
      transport.publishPublic({ t: "hostBye" });
    if (role === "guest" && transport)
      transport.sendToHost({ t: "leave" });
    if (host) {
      clearInterval(host.heartbeatTimer);
      clearInterval(host.tickTimer);
      stopBotDrawing();
    }
    guestTimers.forEach(clearInterval);
    guestTimers = [];
    if (transport) transport.close();
    transport = null;
    role = null;
    host = null;
    state = null;
    myPrivate = {};
    correctAttention = false;
    resetGallery();
    resetSoundBaseline();
    seatsSig = ""; knownSeatIds = {};
    playersSig = ""; choicesSig = ""; revealSig = ""; podiumSig = "";
    lastWordText = "";
    $("screen-game").classList.remove("gallery-mode");
    prevPhase = null;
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
  function captureDrawing() {
    if (!state || state.phase !== "reveal" ||
        state.turnId === undefined ||
        state.turnId === galleryCapturedTurn)
      return;
    galleryCapturedTurn = state.turnId;
    var actions = board.getActions();
    if (!actions.length) return; /* turno sin dibujar: no pasa */
    var d = drawer();
    var winner = playerById(state.winnerId);
    gallery.push({
      word: state.revealWord || "",
      drawerName: d ? d.name : "—",
      drawerColor: d ? d.color : FACES[0].bg,
      drawerFace: d && validFace(d.face) ? d.face : 0,
      winnerName: winner ? winner.name : "",
      round: state.round,
      actions: actions.map(function (a) {
        if (a.k === "s")
          return { k: "s", id: a.id, c: a.c, w: a.w,
                   pts: a.pts.map(function (p) { return [p[0], p[1]]; }) };
        if (a.k === "f") return { k: "f", c: a.c, x: a.x, y: a.y };
        return { k: "clear" };
      })
    });
  }

  /* Versión ligera para enviarla a la sala: fuera lo borrado y
     trazos con menos puntos, hasta que quepa en un mensaje. */
  function compactActions(actions, step) {
    var out = [];
    actions.forEach(function (a) {
      if (a.k === "clear") { out = []; return; }
      if (a.k === "f") { out.push({ k: "f", c: a.c, x: a.x, y: a.y }); return; }
      if (a.k !== "s" || !a.pts.length) return;
      var pts = [];
      a.pts.forEach(function (p, i) {
        if (i === 0 || i === a.pts.length - 1) { pts.push(p); return; }
        var last = pts[pts.length - 1];
        var dx = p[0] - last[0], dy = p[1] - last[1];
        if (dx * dx + dy * dy >= step * step) pts.push(p);
      });
      out.push({ k: "s", c: a.c, w: a.w, pts: pts });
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
            if (a.k !== "s" || !Array.isArray(a.pts)) return null;
            return { k: "s", c: hex.test(a.c) ? a.c : "#22223a",
                     w: num(a.w, 1, 80),
                     pts: a.pts.slice(0, 5000).map(function (p) {
                       return [num(p && p[0], 0, 1000),
                               num(p && p[1], 0, 1000)];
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

  /* El pase final pasa solo, dibujo a dibujo: no hay botones ni
     gestos para adelantar o retroceder. Al terminar, clasificación. */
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
    }, GALLERY_SECONDS * 1000);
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
    $("seats-count").textContent = "(" + players.length + "/" + MAX_PLAYERS + ")";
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
      for (var i = players.length; i < MAX_PLAYERS; i++)
        html += '<li class="seat empty">Sitio libre</li>';
      $("seats").innerHTML = html;
      knownSeatIds = {};
      players.forEach(function (p) { knownSeatIds[p.id] = true; });
    }

    var isHost = role === "host";
    $("host-settings").hidden = !isHost;
    $("guest-waiting").hidden = isHost;
    $("lobby-subtitle").textContent = isHost
      ? "Comparte el código para que entren tus amigos."
      : "Ya estás dentro. El anfitrión empezará cuando estéis todos.";
    if (isHost) {
      $("bots-count").textContent = botCount();
      markSegmented($("opt-rounds"), host.settings.rounds);
      markSegmented($("opt-time"), host.settings.duration);
      var startBtn = $("btn-start");
      startBtn.disabled = players.length < 2;
      startBtn.textContent = players.length < 2
        ? "Añade bots o espera a alguien más"
        : "Empezar partida (" + players.length + " jugadores)";
    }
    var rounds = state.rounds || 2, duration = state.duration || 70;
    $("lobby-settings-summary").textContent =
      rounds + (rounds === 1 ? " ronda" : " rondas") + " · " + duration +
      " segundos por dibujo · en cada ronda dibuja todo el mundo una vez.";
  }
  function markSegmented(container, value) {
    Array.prototype.forEach.call(container.querySelectorAll("button"), function (btn) {
      btn.setAttribute("aria-checked",
        String(Number(btn.getAttribute("data-value")) === value));
      btn.setAttribute("role", "radio");
    });
  }

  function renderGame() {
    if (state.phase === "lobby") return;
    var d = drawer();
    var iDraw = state.drawerId === me.id;
    $("round-label").textContent =
      "Ronda " + Math.min(state.round, state.rounds) + " de " + state.rounds;

    /* Jugadores ordenados por puntos; al cambiar el orden, cada
       fila se desliza a su nuevo sitio en vez de saltar. */
    var sorted = state.players.slice().sort(comparePlayers);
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

    /* Arriba no va la pista de dificultad ni puntos, ni pistas de
       letras: quien dibuja ve su palabra y quien adivina solo ve
       quién está dibujando. */
    var wordEl = $("word-display"), hintEl = $("word-hint");
    if (state.phase === "drawing" || state.phase === "choosing") {
      if (iDraw && myPrivate.word) {
        wordEl.textContent = myPrivate.word;
        wordEl.className = "word-display is-word";
        hintEl.textContent = "";
      } else if (state.phase === "drawing") {
        wordEl.textContent = iDraw ? "Tu turno"
          : d ? "Dibuja " + d.name : "¡Adivínalo!";
        wordEl.className = "word-display";
        hintEl.textContent = state.awaitingWinner
          ? (d ? d.name : "Quien dibuja") +
            " está marcando quién ha acertado…"
          : "";
      } else {
        wordEl.textContent = iDraw ? "Tu turno" : "…";
        wordEl.className = "word-display";
        hintEl.textContent = d ? "Turno de " + d.name : "";
      }
    } else if (state.phase === "reveal") {
      wordEl.textContent = state.revealWord || "";
      wordEl.className = "word-display is-word";
      hintEl.textContent = d ? "Dibujaba " + d.name : "";
    } else {
      wordEl.textContent = "Fin de la partida";
      wordEl.className = "word-display";
      hintEl.textContent = gallery.length ? "Los dibujos de la partida" : "";
    }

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

    var showReveal = state.phase === "reveal";
    $("overlay-reveal").hidden = !showReveal;
    if (showReveal) {
      scheduleGalleryCapture();
      var rSig = state.turnId + "|" + state.winnerId + "|" +
        state.revealWord + "|" + state.players.map(function (p) {
          return p.id + ":" + p.delta;
        }).join(",");
      if (rSig !== revealSig) {
        revealSig = rSig;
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
        Array.prototype.forEach.call(
          $("reveal-scores").querySelectorAll("[data-count]"), countUp);
      }
    } else revealSig = "";

    var showPodium = state.phase === "podium";
    /* Al acabar, primero pasan solos todos los dibujos; la
       clasificación espera detrás y se puede volver a ver el pase
       desde ella, también sin poder adelantarlo. */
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
      var podSig = sorted.map(function (p) {
        return p.id + ":" + p.score + ":" + (p.hits || 0) + ":" +
          (p.speed || 0);
      }).join(",");
      if (podSig !== podiumSig) {
        podiumSig = podSig;
        var crown = '<svg class="crown" viewBox="0 0 100 70" aria-hidden="true">' +
          '<path d="M8 62 L14 22 L36 42 L50 12 L64 42 L86 22 L92 62 Z" ' +
          'fill="#f7b731" stroke="#b97e06" stroke-width="4" ' +
          'stroke-linejoin="round"/><circle cx="14" cy="17" r="7" ' +
          'fill="#ffd23f"/><circle cx="50" cy="8" r="7" fill="#ffd23f"/>' +
          '<circle cx="86" cy="17" r="7" fill="#ffd23f"/></svg>';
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
      $("podium-actions").hidden = role !== "host";
      $("podium-wait").hidden = role === "host";
    } else podiumSig = "";

    /* Herramientas y botón de acierto */
    var canDrawNow = state.phase === "drawing" && iDraw;
    $("toolbar").hidden = !canDrawNow;
    $("canvas").classList.toggle("can-draw", canDrawNow && !state.awaitingWinner);
    var drawing = state.phase === "drawing";
    /* Sin barra inferior para los que adivinan: lo dicen en voz alta
       y ese espacio lo gana el cuadro. Solo quien dibuja tiene la
       barra, con su botón «¡Acertó!». */
    $("action-bar").hidden = !(drawing && iDraw);
    var btnCorrect = $("btn-correct");
    btnCorrect.hidden = !(drawing && iDraw);
    btnCorrect.disabled = !!state.awaitingWinner;
    btnCorrect.classList.toggle("attention", correctAttention && drawing && iDraw);
    if (!$("correct-modal").hidden) {
      if (!drawing || !iDraw) $("correct-modal").hidden = true;
      else renderCorrectPicker();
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
    var left = state.awaitingWinner
      ? (state.pendingRemainingMs || 0) / 1000
      : Math.max(0, (deadline - Date.now()) / 1000);
    var timerEl = $("timer");
    var secs = Math.ceil(left);
    var text = state.phase === "podium" ? "–"
      : Math.floor(secs / 60) + ":" + ("0" + (secs % 60)).slice(-2);
    if (text !== lastTimerText) {
      lastTimerText = text;
      timerEl.textContent = text;
    }
    var urgent = left <= 10 && left > 0 &&
      (state.phase === "drawing" || state.phase === "choosing");
    var total = state.phaseDuration || 1;
    var frac = state.phase === "podium" ? 1
      : Math.max(0, Math.min(1, left / total));
    timerEl.style.setProperty("--frac", frac.toFixed(4));
    $("time-fill").style.transform = "scaleX(" + frac.toFixed(4) + ")";
    if (urgent !== lastUrgent) {
      lastUrgent = urgent;
      timerEl.classList.toggle("urgent", urgent);
      $("time-fill").classList.toggle("urgent", urgent);
      refreshMusic(); /* entra o sale la música de tensión */
    }
    /* Cuenta atrás sonora en los últimos cinco segundos. */
    if (!state.awaitingWinner && secs >= 1 && secs <= 5 &&
        (state.phase === "drawing" || state.phase === "choosing")) {
      var tickKey = state.turnId + ":" + state.phase + ":" + secs;
      if (tickKey !== lastTickKey) {
        lastTickKey = tickKey;
        playSound("tick", { step: 5 - secs });
      }
    }
  }
  (function timerLoop() {
    updateTimer();
    requestAnimationFrame(timerLoop);
  })();

  /* ---------- Tamaño del lienzo ---------- */
  /* Cuadro cuadrado: crece hasta tocar el ancho o el alto que le
     deja el escenario, en móvil y en escritorio. */
  function fitCanvas() {
    var wrap = $("canvas-wrap"), canvas = $("canvas");
    if (!wrap || $("screen-game").hidden) return;
    var side = Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight));
    if (!side) return;
    canvas.style.width = side + "px";
    canvas.style.height = side + "px";
  }
  window.addEventListener("resize", fitCanvas);
  window.addEventListener("orientationchange", function () {
    setTimeout(fitCanvas, 250);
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
    }, { passive: true });
  });
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest ? ev.target.closest("button") : null;
    if (!btn || btn.disabled) return;
    var id = btn.id;
    var silent = ["btn-bots", "btn-join", "btn-copy-code", "btn-start",
      "btn-again", "btn-gallery-open", "btn-music", "btn-music-home",
      "btn-sound", "btn-sound-home",
      "tool-undo", "tool-clear"];
    if (silent.indexOf(id) >= 0) return;
    if (btn.closest("#word-choices") || btn.closest("#correct-list"))
      return;
    if (id === "btn-create") playSound("create");
    else if (id === "btn-correct") playSound("correctPress");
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
    else if (btn.closest(".sizes") || btn.closest(".segmented"))
      playSound("select", {
        step: Array.prototype.indexOf.call(btn.parentNode.children, btn)
      });
    else if (id === "tool-brush" || id === "tool-fill" ||
             id === "tool-eraser" || id === "avatar-btn")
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
  segmentedHandler("opt-time", function (v) { host.settings.duration = v; });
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
  $("btn-again").addEventListener("click", function () {
    if (role === "host") startGame(null);
  });
  $("btn-to-lobby").addEventListener("click", function () {
    if (role === "host") backToLobby();
  });
  $("btn-leave-lobby").addEventListener("click", function () { leaveToHome(null); });
  $("btn-leave-game").addEventListener("click", function () { leaveToHome(null); });

  /* Elegir palabra */
  $("word-choices").addEventListener("click", function (ev) {
    var btn = ev.target.closest("button");
    if (btn) pickWord(Number(btn.getAttribute("data-index")));
  });

  /* Acierto en voz alta: solo quien dibuja tiene botón */
  $("btn-correct").addEventListener("click", pressCorrectButton);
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

  /* Herramientas de dibujo */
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
      Array.prototype.forEach.call(palette.children, function (b) {
        b.setAttribute("aria-checked", String(b === btn));
      });
      syncToolButtons();
    });
    palette.appendChild(btn);
  });
  document.querySelectorAll(".sizes button").forEach(function (btn) {
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked",
      String(Number(btn.getAttribute("data-size")) === board.getSize()));
    btn.addEventListener("click", function () {
      board.setSize(Number(btn.getAttribute("data-size")));
      document.querySelectorAll(".sizes button").forEach(function (b) {
        b.setAttribute("aria-checked", String(b === btn));
      });
    });
  });
  function syncToolButtons() {
    $("tool-brush").setAttribute("aria-pressed", String(board.getTool() === "brush"));
    $("tool-fill").setAttribute("aria-pressed", String(board.getTool() === "fill"));
    $("tool-eraser").setAttribute("aria-pressed", String(board.getTool() === "eraser"));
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
     [[$("btn-sound"), $("btn-sound-home")], sfxOn, "sonidos"]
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

/* Drawtonary — voz del presentador, grabada.
   Como en Wolf Valley, los anuncios son clips MP3 pregrabados
   (assets/audio/presenter/), no la voz del dispositivo: así el
   presentador suena igual en todos los móviles. Es la voz que
   Robert eligió escuchando muestras: masculina de España, tono
   medio-alto y cercano, grabada a velocidad 110 con frases de
   anunciador de juego de fiesta.
   Solo habla el dispositivo del
   anfitrión y solo anuncios públicos (turnos de equipo, fin de
   tiempo, dado, categorías, ganador), para que no se oigan
   varias voces a la vez si todo el mundo está en la misma
   habitación. Los clips no dicen nombres ni puntos: eso se lee
   en pantalla. Si un clip fallara al cargar, ese anuncio se
   salta en silencio y la partida sigue: nunca cae a la voz
   robótica del sistema. */
(function (global) {
  "use strict";

  var BASE_PATH = "assets/audio/presenter/";
  var CLIP_DATA = global.DrawtonaryPresenterData || {};
  function clipUrl(id) {
    return CLIP_DATA[id]
      ? "data:audio/mpeg;base64," + CLIP_DATA[id]
      : BASE_PATH + id + ".mp3";
  }
  /* id -> duración conocida (para la red de seguridad de la cola)
     y texto exacto que dice el clip. */
  var CLIPS = {
    "casilla-meta": { duration: 3.21, text: "¡Casilla de meta! Si acertáis, ¡ganáis la partida!" },
    "categoria-imitacion": { duration: 3.50, text: "¡Casilla de imitación! ¡A imitar, sin decir el nombre!" },
    "categoria-dibujo": { duration: 3.72, text: "¡Casilla de dibujo! ¡A dibujar, sin letras ni números!" },
    "categoria-mimica": { duration: 3.29, text: "¡Casilla de mímica! Sin hablar, ¿eh? ¡Ni un sonidito!" },
    "categoria-modulacion": { duration: 4.41, text: "¡Casilla de modulación! ¡A jugar con la voz: grave, aguda, cantando!" },
    "categoria-sonido-rima": { duration: 4.41, text: "¡Casilla de sonido o rima! ¡Un ruido con la boca, o una palabra que rime!" },
    "correcto-amarillo": { duration: 3.65, text: "¡Correcto! ¡El equipo amarillo sigue tirando! ¡Esto no para!" },
    "correcto-azul": { duration: 3.76, text: "¡Correcto! ¡El equipo azul sigue tirando! ¡Esto no para!" },
    "correcto-morado": { duration: 3.94, text: "¡Correcto! ¡El equipo morado sigue tirando! ¡Esto no para!" },
    "correcto-naranja": { duration: 3.90, text: "¡Correcto! ¡El equipo naranja sigue tirando! ¡Esto no para!" },
    "correcto-rojo": { duration: 3.87, text: "¡Correcto! ¡El equipo rojo sigue tirando! ¡Esto no para!" },
    "correcto-verde": { duration: 3.69, text: "¡Correcto! ¡El equipo verde sigue tirando! ¡Esto no para!" },
    "dado-1": { duration: 2.30, text: "¡Un uno! Poco a poco." },
    "dado-2": { duration: 1.00, text: "¡Un dos!" },
    "dado-3": { duration: 1.32, text: "¡Un tres!" },
    "dado-4": { duration: 1.18, text: "¡Un cuatro!" },
    "dado-5": { duration: 2.01, text: "¡Un cinco! ¡Muy bien!" },
    "dado-6": { duration: 2.16, text: "¡Un seis! ¡Qué tirada!" },
    "dado-turno-amarillo": { duration: 2.74, text: "¡Turno del equipo amarillo! ¡Suerte con ese dado!" },
    "dado-turno-azul": { duration: 2.85, text: "¡Turno del equipo azul! ¡Que ruede ese dado!" },
    "dado-turno-morado": { duration: 2.52, text: "¡Turno del equipo morado! ¡A tirar el dado!" },
    "dado-turno-naranja": { duration: 2.78, text: "¡Turno del equipo naranja! ¡Que ruede ese dado!" },
    "dado-turno-rojo": { duration: 3.21, text: "¡Turno del equipo rojo! ¡A tirar el dado, con alegría!" },
    "dado-turno-verde": { duration: 2.70, text: "¡Turno del equipo verde! ¡A tirar el dado!" },
    "fallo-pasar": { duration: 3.76, text: "¡No ha salido! Turno para el siguiente equipo. ¡A por la siguiente!" },
    "fallo-tiempo": { duration: 4.20, text: "¡Se acabó el tiempo! Turno para el siguiente equipo. ¡Vamos, que hay partido!" },
    "ganador-amarillo": { duration: 4.60, text: "¡Y el equipo ganador es… el equipo amarillo! ¡Enhorabuena, campeones!" },
    "ganador-azul": { duration: 4.16, text: "¡Y el equipo ganador es… el equipo azul! ¡Enhorabuena, campeones!" },
    "ganador-morado": { duration: 4.52, text: "¡Y el equipo ganador es… el equipo morado! ¡Enhorabuena, campeones!" },
    "ganador-naranja": { duration: 4.60, text: "¡Y el equipo ganador es… el equipo naranja! ¡Enhorabuena, campeones!" },
    "ganador-rojo": { duration: 4.20, text: "¡Y el equipo ganador es… el equipo rojo! ¡Enhorabuena, campeones!" },
    "ganador-verde": { duration: 4.49, text: "¡Y el equipo ganador es… el equipo verde! ¡Enhorabuena, campeones!" },
    "meta-amarillo": { duration: 3.94, text: "¡Lo han conseguido! ¡El equipo amarillo llega a la meta! ¡Qué final!" },
    "meta-azul": { duration: 3.90, text: "¡Lo han conseguido! ¡El equipo azul llega a la meta! ¡Qué final!" },
    "meta-morado": { duration: 4.01, text: "¡Lo han conseguido! ¡El equipo morado llega a la meta! ¡Qué final!" },
    "meta-naranja": { duration: 4.01, text: "¡Lo han conseguido! ¡El equipo naranja llega a la meta! ¡Qué final!" },
    "meta-rojo": { duration: 3.90, text: "¡Lo han conseguido! ¡El equipo rojo llega a la meta! ¡Qué final!" },
    "meta-verde": { duration: 4.01, text: "¡Lo han conseguido! ¡El equipo verde llega a la meta! ¡Qué final!" },
    "otra-vez-amarillo": { duration: 3.00, text: "¡Equipo amarillo, otra vez! ¡Seguid tirando, campeones!" },
    "otra-vez-azul": { duration: 3.00, text: "¡Equipo azul, otra vez! ¡A tirar otra vez, sin miedo!" },
    "otra-vez-morado": { duration: 2.96, text: "¡Equipo morado, otra vez! ¡A tirar otra vez!" },
    "otra-vez-naranja": { duration: 2.74, text: "¡Equipo naranja, otra vez! ¡Otra tirada, venga!" },
    "otra-vez-rojo": { duration: 3.32, text: "¡Equipo rojo, otra vez! ¡Seguid tirando, que vais lanzados!" },
    "otra-vez-verde": { duration: 3.29, text: "¡Equipo verde, otra vez! ¡Otra tirada, que esto marcha!" },
    "tiempo-equipos": { duration: 3.18, text: "¡Se acabó el tiempo! ¡Manos arriba, que se acabó la fiesta!" },
    "tiempo-equipos-grande": { duration: 3.72, text: "¡Se acabó el tiempo! ¡Qué barbaridad de turno, por favor!" },
    "turno-equipo-amarillo": { duration: 2.85, text: "¡Turno del equipo amarillo! ¡Que empiece el espectáculo!" },
    "turno-equipo-azul": { duration: 3.18, text: "¡Turno del equipo azul! ¡Preparad esos rotuladores!" },
    "turno-equipo-rojo": { duration: 3.50, text: "¡Turno del equipo rojo! ¡A por todas, que esto empieza ya!" },
    "turno-equipo-verde": { duration: 3.80, text: "¡Turno del equipo verde! ¡A dibujar como si no hubiera mañana!" },
    "voz-activada": { duration: 3.72, text: "¡Voz activada! ¡Yo os anuncio los turnos, a todo volumen!" }
  };

  var enabled = true;
  var queue = [];        /* ids de clips esperando */
  var speaking = false;
  var current = null;    /* id en reproducción */
  var player = null;     /* único <audio> reutilizado */
  var watchdog = null;
  var gapTimer = null;
  var primeToken = 0;
  var preloaded = false;
  var preloadCache = {};
  var duckCallback = null;

  function supported() {
    return typeof global.Audio !== "undefined";
  }

  /* iOS: sin pedir la sesión de reproducción, el clip puede salir
     bajito o por el auricular. Pedirlo es inocuo donde no existe. */
  function requestPlaybackSession() {
    try {
      var session = global.navigator && global.navigator.audioSession;
      if (session && session.type !== "playback")
        session.type = "playback";
    } catch (e) {}
  }

  function ensurePlayer() {
    if (player) return player;
    if (!supported()) return null;
    player = new global.Audio();
    player.preload = "auto";
    player.volume = 1;
    return player;
  }

  /* Precarga de los 51 clips para que suenen al instante durante
     la partida. Solo la pide el anfitrión (desde announce, que ya
     solo corre en su dispositivo): los invitados no bajan audio. */
  function preload() {
    if (preloaded || !supported()) return;
    preloaded = true;
    Object.keys(CLIPS).forEach(function (id) {
      try {
        var audio = new global.Audio();
        audio.preload = "auto";
        audio.src = clipUrl(id);
        audio.load();
        preloadCache[id] = audio;
      } catch (e) {}
    });
  }

  function isBusy() {
    return speaking || queue.length > 0;
  }

  function finishCurrent() {
    if (watchdog) { clearTimeout(watchdog); watchdog = null; }
    current = null;
    /* Respiro corto entre anuncios, como un presentador. */
    gapTimer = setTimeout(function () {
      gapTimer = null;
      speaking = false;
      speakNext();
    }, 140);
  }

  function speakNext() {
    if (speaking || !queue.length) return;
    if (!enabled || !supported()) { queue = []; return; }
    var id = queue.shift();
    var clip = CLIPS[id];
    var audio = ensurePlayer();
    if (!clip || !audio) { speakNext(); return; }
    speaking = true;
    current = id;
    primeToken += 1;
    requestPlaybackSession();
    if (duckCallback) {
      try { duckCallback(); } catch (e) {}
    }
    var settled = false;
    function done() {
      if (settled || current !== id) return;
      settled = true;
      finishCurrent();
    }
    audio.onended = done;
    audio.onerror = done;
    /* Red de seguridad: si el navegador no avisa del final, la
       cola sigue tras la duración conocida del clip. */
    watchdog = setTimeout(done, (clip.duration + 4) * 1000);
    try {
      audio.muted = false;
      audio.volume = 1;
      audio.src = clipUrl(id);
      audio.load();
      var promise = audio.play();
      if (promise && typeof promise.catch === "function")
        promise.catch(done);
    } catch (e) {
      done();
    }
  }

  /* Encola uno o varios clips seguidos. Con urgent, corta lo que
     esté sonando: «¡Se acabó el tiempo!» no espera a otra frase. */
  function announce(ids, opts) {
    if (!enabled || !supported() || !ids) return;
    opts = opts || {};
    if (typeof ids === "string") ids = [ids];
    ids = ids.filter(function (id) { return !!CLIPS[id]; });
    if (!ids.length) return;
    preload();
    if (opts.urgent) cancelCurrent();
    ids.forEach(function (id) {
      /* Sin repetir el mismo anuncio dos veces seguidas. */
      if (queue.length && queue[queue.length - 1] === id) return;
      if (current === id && !queue.length) return;
      queue.push(id);
    });
    if (queue.length > 6) queue = queue.slice(queue.length - 6);
    speakNext();
  }

  function cancelCurrent() {
    queue = [];
    if (watchdog) { clearTimeout(watchdog); watchdog = null; }
    if (gapTimer) { clearTimeout(gapTimer); gapTimer = null; }
    current = null;
    speaking = false;
    if (player) {
      player.onended = null;
      player.onerror = null;
      try { player.pause(); } catch (e) {}
    }
  }

  function cancel() {
    primeToken += 1;
    cancelCurrent();
  }

  /* Silencio de 10 ms construido en memoria: reproducirlo dentro
     del gesto desbloquea el reproductor único en iPhone, para que
     el clip de verdad pueda sonar ya fuera del gesto. */
  var silentUrl = null;
  function silentWavUrl() {
    if (silentUrl) return silentUrl;
    try {
      var samples = 80, bytes = new Uint8Array(44 + samples * 2);
      var view = new DataView(bytes.buffer);
      function text(offset, value) {
        for (var i = 0; i < value.length; i++)
          bytes[offset + i] = value.charCodeAt(i);
      }
      text(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true);
      text(8, "WAVE"); text(12, "fmt ");
      view.setUint32(16, 16, true); view.setUint16(20, 1, true);
      view.setUint16(22, 1, true); view.setUint32(24, 8000, true);
      view.setUint32(28, 16000, true); view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      text(36, "data"); view.setUint32(40, samples * 2, true);
      silentUrl = global.URL.createObjectURL(
        new global.Blob([bytes], { type: "audio/wav" }));
    } catch (e) {
      silentUrl = null;
    }
    return silentUrl;
  }

  /* Desbloqueo dentro de un toque: en iPhone el audio solo
     arranca si la primera reproducción sale de un gesto. Nunca
     si algo ya suena o espera, para no pisar un anuncio. */
  function prime() {
    requestPlaybackSession();
    if (!supported() || isBusy()) return;
    var audio = ensurePlayer();
    var src = silentWavUrl();
    if (!audio || !src) return;
    try {
      var token = ++primeToken;
      audio.muted = true;
      audio.src = src;
      audio.load();
      var promise = audio.play();
      var settle = function () {
        if (token !== primeToken || current) return;
        try { audio.pause(); } catch (e) {}
        audio.muted = false;
        audio.volume = 1;
      };
      if (promise && typeof promise.then === "function")
        promise.then(settle, settle);
      else settle();
    } catch (e) {
      audio.muted = false;
    }
  }

  function setEnabled(on) {
    enabled = !!on;
    if (!enabled) cancel();
    else prime();
  }

  global.Drawtonary = global.Drawtonary || {};
  global.Drawtonary.voice = {
    supported: supported,
    cancel: cancel,
    prime: prime,
    preload: preload,
    announce: announce,
    setEnabled: setEnabled,
    isEnabled: function () { return enabled; },
    onDuck: function (fn) { duckCallback = fn; },
    clips: CLIPS
  };
})(window);

/* Wolf Valley — voz del narrador.
   Solo habla el dispositivo del anfitrión, y solo anuncios públicos
   (el motor nunca mete información privada en un anuncio).

   Dos narradores, a elegir en el lobby:
   - «Grabado» (por defecto): clips MP3 con una voz misteriosa
     (mapa en narration.js). Cada clip se descarga codificado desde
     assets/audio/narration-data/ y se decodifica en este navegador
     (audio-data.js), con el .mp3 de assets/audio/narration/ como
     respaldo. Los clips no dicen nombres; el detalle con nombres y
     roles revelados se lee en pantalla. Si un clip falla al cargar
     o reproducir, ese anuncio cae a la voz del dispositivo y la
     partida no se bloquea.
   - «Voz del dispositivo»: speechSynthesis con la mejor voz en
     español disponible (selector manual), presets de interpretación
     (Misteriosa por defecto) y anuncios por frases con pausas reales.

   Ambos comparten una sola cola sin solapes; mientras suena algo, el
   ambiente (ambient.js) baja de volumen. En iPhone se pide una
   sesión de audio de reproducción (navigator.audioSession) antes
   de clips y de la voz del sistema, para que las últimas palabras
   escritas salgan por el altavoz y no por el auricular. */
(function (global) {
  "use strict";

  var narration = (typeof module !== "undefined" && module.exports)
    ? require("./narration.js")
    : global.Lobo.narration;

  /* Fuente reproducible de un clip: primero su archivo de datos
     codificado (Blob en memoria) y, si fallara, el .mp3. */
  function resolveClipSrc(clip) {
    if (resolvedSrcCache[clip.id])
      return Promise.resolve(resolvedSrcCache[clip.id]);
    var audioData = global.Lobo && global.Lobo.audioData;
    if (!audioData || !audioData.urlFor) {
      resolvedSrcCache[clip.id] = clip.src;
      return Promise.resolve(clip.src);
    }
    return audioData.urlFor(clip.id).then(function (url) {
      resolvedSrcCache[clip.id] = url || clip.src;
      return resolvedSrcCache[clip.id];
    }).catch(function () {
      resolvedSrcCache[clip.id] = clip.src;
      return clip.src;
    });
  }
  /* Aviso de «ya suena»: se dispara una sola vez, cuando el clip o
     la frase empieza de verdad (no al encolarse). La interfaz lo
     usa para revelar la carta en el mismo instante que el audio. */
  function fireStart(item) {
    if (!item || item.startFired) return;
    item.startFired = true;
    if (item.onStart) {
      try { item.onStart(); } catch (e) {}
    }
  }

  var LS_MODE = "wolf-valley-narrator-mode";
  var LS_CHOICE = "wolf-valley-voice-choice";
  var LS_PRESET = "wolf-valley-voice-preset";

  var SAMPLE_TEXT =
    "La noche cae sobre Wolf Valley. El pueblo duerme… pero no todos.";
  var LAST_WORDS_SAMPLE =
    "Así sonarán las últimas palabras escritas.";
  /* Las palabras escritas no son la narración misteriosa: una
     sola frase, clara y a volumen máximo, para que se entienda
     por el altavoz del narrador. */
  var LAST_WORDS_SPEECH = { rate: 0.95, pitch: 1, volume: 1 };

  /* Presets de interpretación de la voz del dispositivo. Misteriosa
     es el defecto: ritmo lento y tono grave sin deformar. */
  var PRESETS = {
    misteriosa: { id: "misteriosa", label: "Misteriosa", rate: 0.86, pitch: 0.78, pause: 520 },
    clara:      { id: "clara",      label: "Clara",      rate: 0.95, pitch: 0.95, pause: 350 },
    grave:      { id: "grave",      label: "Grave",      rate: 0.82, pitch: 0.65, pause: 600 }
  };
  var PRESET_ORDER = ["misteriosa", "clara", "grave"];
  var CLIP_PAUSE = 350; /* silencio entre clips encadenados */

  function read(key) {
    try { return global.localStorage.getItem(key); } catch (e) { return null; }
  }
  function store(key, value) {
    try { global.localStorage.setItem(key, value); } catch (e) {}
  }

  var enabled = true;
  var unlocked = false;
  var mode = read(LS_MODE) === "device" ? "device" : "recorded";
  var queue = [];        /* {kind:"clip"|"speech"|"pause", ...} */
  var speaking = false;
  var current = null;    /* item en reproducción */
  var lastAnnouncement = null; /* {text, clips} para Repetir */
  var choice = read(LS_CHOICE) || "auto";       /* "auto" o voiceURI */
  var presetId = PRESETS[read(LS_PRESET)] ? read(LS_PRESET) : "misteriosa";
  var voicesChangedCallback = null;
  var pauseTimer = null;
  var player = null;     /* único <audio> reutilizado: se desbloquea una vez */
  var preloadCache = {}; /* id -> Audio de precarga */
  var resolvedSrcCache = {}; /* id -> src ya resuelto (Blob o mp3) */
  var preloaded = false;
  var primeToken = 0;    /* invalida el desbloqueo silencioso si algo suena */
  var paused = false;    /* pausa del anfitrión: congela cola y clip */
  var pauseEndsAt = 0;   /* fin previsto del silencio entre anuncios */
  var pauseRemaining = 0;

  /* iOS: sin pedir «playback», una página puede quedarse en una
     sesión ambiental y la voz del sistema puede oírse bajita o
     por el auricular. Pedirlo antes de cada reproducción es
     inocuo donde no existe y no cambia el volumen del sistema. */
  function requestPlaybackSession() {
    try {
      var session = global.navigator && global.navigator.audioSession;
      if (session && session.type !== "playback")
        session.type = "playback";
      return session ? session.type : null;
    } catch (e) {
      return null;
    }
  }

  function deviceSupported() {
    return typeof global.speechSynthesis !== "undefined" &&
      typeof global.SpeechSynthesisUtterance !== "undefined";
  }
  function recordedSupported() {
    return typeof global.Audio !== "undefined";
  }
  function supported() {
    return recordedSupported() || deviceSupported();
  }

  /* ---------- Voz del dispositivo: elección y presets ---------- */

  function normalize(s) {
    return String(s || "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  /* Voces conocidas de calidad según plataforma (Apple, Microsoft,
     Google, Samsung…). El nombre normalizado se busca como palabra. */
  var KNOWN_GOOD = [
    "monica", "jorge", "marta", "lucia", "marisol", "paulina",
    "francisca", "elena", "diego", "carlos", "alvaro", "elvira",
    "helena", "laura", "sofia", "camila", "valentina", "isabela",
    "google espanol", "microsoft"
  ];
  var QUALITY_WORDS = ["premium", "enhanced", "mejorada", "natural", "neural", "siri"];
  var BAD_WORDS = ["compact", "espeak", "festival", "pico", "eloquence"];

  /* Puntuación de una voz: español de España primero, calidad
     después; las voces básicas («compact») caen al final si hay
     alternativa. */
  function scoreVoice(v) {
    if (!v) return -Infinity;
    var lang = String(v.lang || "").replace("_", "-");
    var name = normalize(v.name);
    var uri = normalize(v.voiceURI);
    var haystack = name + " " + uri;
    var score = 0;
    if (/^es-es$/i.test(lang)) score += 100;
    else if (/^es(-|$)/i.test(lang)) score += 75;
    else if (haystack.indexOf("espanol") >= 0 || haystack.indexOf("spanish") >= 0)
      score += 40;
    var quality = 0;
    /* La calidad suma, pero no tanto como para que una voz mejorada
       de otro país desplace a una buena voz de España. */
    QUALITY_WORDS.forEach(function (w) {
      if (haystack.indexOf(w) >= 0) quality += 22;
    });
    score += Math.min(quality, 44);
    for (var i = 0; i < KNOWN_GOOD.length; i++) {
      if (haystack.indexOf(KNOWN_GOOD[i]) >= 0) { score += 25; break; }
    }
    BAD_WORDS.forEach(function (w) {
      if (haystack.indexOf(w) >= 0) score -= 70;
    });
    if (haystack.indexOf("basic") >= 0 || haystack.indexOf("basica") >= 0)
      score -= 30;
    if (v.default) score += 4;
    if (v.localService) score += 3;
    return score;
  }

  function isSpanish(v) {
    return /^es([-_]|$)/i.test(String((v && v.lang) || ""));
  }

  /* Mejor voz de una lista. Si hay elección manual y sigue existiendo
     en el dispositivo, manda ella; si desapareció, automática. */
  function pickBestVoice(voices, wantedChoice) {
    voices = voices || [];
    if (!voices.length) return null;
    if (wantedChoice && wantedChoice !== "auto") {
      for (var i = 0; i < voices.length; i++) {
        if (voices[i].voiceURI === wantedChoice) return voices[i];
      }
    }
    var best = null, bestScore = -Infinity;
    voices.forEach(function (v) {
      var s = scoreVoice(v);
      if (s > bestScore) { bestScore = s; best = v; }
    });
    return best;
  }

  function allVoices() {
    if (!deviceSupported()) return [];
    try { return global.speechSynthesis.getVoices() || []; }
    catch (e) { return []; }
  }

  function effectiveVoice() {
    return pickBestVoice(allVoices(), choice);
  }

  /* Voces en español para el selector, mejor primero, sin duplicados. */
  function listSpanishVoices() {
    var seen = {};
    return allVoices().filter(isSpanish).filter(function (v) {
      var key = v.voiceURI + "|" + v.lang;
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    }).sort(function (a, b) { return scoreVoice(b) - scoreVoice(a); })
      .map(function (v) {
        return { uri: v.voiceURI, name: v.name, lang: v.lang, score: scoreVoice(v) };
      });
  }

  function hasSpanish() {
    return allVoices().some(isSpanish);
  }

  if (deviceSupported() &&
      typeof global.speechSynthesis.addEventListener === "function") {
    global.speechSynthesis.addEventListener("voiceschanged", function () {
      if (voicesChangedCallback) voicesChangedCallback();
    });
  }

  /* Divide un anuncio en frases para encadenarlas con pausas reales.
     Los puntos suspensivos quedan al final de su frase: la voz baja
     y el silencio hace el resto. */
  function splitSentences(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    var parts = clean.match(/[^.!?…;]+(?:\.\.\.|…|[.!?;])["»”']?|[^.!?…;]+$/g) || [clean];
    return parts.map(function (p) { return p.trim(); })
      .filter(function (p) { return p.length > 0; });
  }

  /* Pausa tras una frase según cómo termina y el preset (350–600 ms). */
  function pauseAfter(sentence, preset) {
    var base = (preset || PRESETS[presetId]).pause;
    var pause = base;
    if (/(…|\.\.\.)["»”']?$/.test(sentence)) pause = Math.max(base, 600);
    else if (/[!?]["»”']?$/.test(sentence)) pause = Math.max(base, 500);
    else if (/;["»”']?$/.test(sentence)) pause = Math.min(base, 400);
    return Math.max(350, Math.min(600, pause));
  }

  /* ---------- Cola única: clips y voz del dispositivo ---------- */

  function ambient() {
    return (global.Lobo && global.Lobo.ambient) || null;
  }
  function duck(value) {
    var a = ambient();
    if (a) a.duck(value);
  }

  function isBusy() {
    return speaking || queue.length > 0;
  }

  function speechItems(text) {
    var preset = PRESETS[presetId];
    return splitSentences(text).map(function (sentence) {
      return { kind: "speech", text: sentence,
               rate: preset.rate, pitch: preset.pitch,
               pauseAfter: pauseAfter(sentence, preset) };
    });
  }

  /* Últimas palabras escritas: el texto entero (máx. 140
     caracteres) en una sola locución clara. Nada de partirlo en
     frases con el preset grave ni de encolarlo por trozos. */
  function writtenSpeechItems(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    return [{ kind: "speech", text: clean, written: true,
              rate: LAST_WORDS_SPEECH.rate,
              pitch: LAST_WORDS_SPEECH.pitch,
              pauseAfter: CLIP_PAUSE }];
  }

  function clipItem(id, fallbackText, onStart) {
    return { kind: "clip", id: id, fallbackText: fallbackText || "",
             pauseAfter: CLIP_PAUSE, onStart: onStart || null };
  }

  function enqueueItems(items, delayMs) {
    if (delayMs) queue.push({ kind: "pause", ms: delayMs, pauseAfter: 0 });
    items.forEach(function (item) { queue.push(item); });
    pump();
  }

  /* Termina el item actual y deja un silencio real antes del siguiente,
     para que ningún anuncio se solape con otro. */
  function scheduleNext(ms) {
    pauseEndsAt = Date.now() + ms;
    pauseTimer = setTimeout(function () {
      pauseTimer = null;
      speaking = false;
      if (!queue.length) duck(false);
      pump();
    }, ms);
  }

  function finishItem(item) {
    if (current !== item) return;
    fireStart(item); /* si nunca arrancó, la imagen no espera más */
    if (item.onEnd && !item.endFired) {
      item.endFired = true;
      try { item.onEnd(); } catch (e) {}
    }
    current = null;
    if (item.watchdog) { clearTimeout(item.watchdog); item.watchdog = null; }
    if (item.resumeTimer) { clearInterval(item.resumeTimer); item.resumeTimer = null; }
    scheduleNext(item.pauseAfter || 0);
  }

  /* Un clip que no carga o no suena no bloquea la partida: ese anuncio
     se dice con la voz del dispositivo, en su sitio de la cola. */
  function fallbackToDevice(item) {
    if (current !== item) return;
    current = null;
    if (item.watchdog) { clearTimeout(item.watchdog); item.watchdog = null; }
    var clip = narration.clip(item.id);
    var text = item.fallbackText || (clip && clip.text) || "";
    var items = deviceSupported() ? speechItems(text) : [];
    if (items.length && item.onStart && !item.startFired)
      items[0].onStart = item.onStart;
    else if (!items.length) fireStart(item);
    if (items.length && item.onEnd)
      items[items.length - 1].onEnd = item.onEnd;
    if (items.length) {
      /* La última frase hereda la pausa del clip. */
      items[items.length - 1].pauseAfter =
        Math.max(items[items.length - 1].pauseAfter, item.pauseAfter || 0);
      queue = items.concat(queue);
    }
    speaking = false;
    if (!queue.length) duck(false);
    pump();
  }

  function ensurePlayer() {
    if (player) return player;
    if (!recordedSupported()) return null;
    var el = null;
    if (typeof document !== "undefined")
      el = document.getElementById("narrationPlayer");
    player = el || new global.Audio();
    player.preload = "auto";
    player.volume = 1;
    return player;
  }

  function playClipItem(item) {
    requestPlaybackSession();
    primeToken += 1;
    var clip = narration.clip(item.id);
    var audio = ensurePlayer();
    if (!clip || !audio) { fallbackToDevice(item); return; }
    duck(true);
    item.settled = false;
    item.started = false;
    item.waitingResume = false;
    item.onEnded = function () {
      if (item.settled) return;
      item.settled = true;
      finishItem(item);
    };
    item.onError = function () {
      if (item.settled) return;
      item.settled = true;
      fallbackToDevice(item);
    };
    /* Si la fuente tardara demasiado en resolverse, la cola no se
       queda bloqueada: ese anuncio cae a la voz del dispositivo. */
    item.watchdog = setTimeout(item.onError, (clip.duration + 15) * 1000);
    resolveClipSrc(clip).then(function (src) {
      item.resolvedSrc = src;
      if (current !== item || item.settled) return;
      if (paused) { item.waitingResume = true; return; }
      startClipPlayback(item);
    });
  }

  /* Arranca el clip ya resuelto en el reproductor único. */
  function startClipPlayback(item) {
    var clip = narration.clip(item.id);
    var audio = ensurePlayer();
    if (!clip || !audio || current !== item || item.settled) return;
    item.started = true;
    item.waitingResume = false;
    audio.onended = item.onEnded;
    audio.onerror = item.onError;
    audio.onplaying = function () { fireStart(item); };
    /* Red de seguridad: si el navegador no avisa del final, la cola
       sigue tras la duración conocida del clip. */
    if (item.watchdog) clearTimeout(item.watchdog);
    item.watchdog = setTimeout(item.onEnded, (clip.duration + 4) * 1000);
    try {
      requestPlaybackSession();
      audio.muted = false;
      audio.volume = 1;
      audio.src = item.resolvedSrc || clip.src;
      audio.load();
      var promise = audio.play();
      if (promise && typeof promise.then === "function")
        promise.then(function () { fireStart(item); })
          .catch(item.onError);
    } catch (e) {
      item.onError();
    }
  }

  function speakItem(item) {
    if (!deviceSupported()) { finishItem(item); return; }
    requestPlaybackSession();
    duck(true);
    var preset = PRESETS[presetId];
    var rate = item.rate || preset.rate;
    var u = new global.SpeechSynthesisUtterance(item.text);
    var v = effectiveVoice();
    if (v) { u.voice = v; u.lang = v.lang; }
    else u.lang = "es-ES";
    u.rate = rate;
    u.pitch = item.pitch == null ? preset.pitch : item.pitch;
    u.volume = 1;

    var done = false;
    function finish() {
      if (done) return;
      done = true;
      finishItem(item);
    }
    u.onend = finish;
    u.onerror = finish;
    u.onstart = function () { fireStart(item); };
    /* Red de seguridad: si el navegador no avisa del final, no
       bloquear la cola. Y un resume periódico contra el corte de
       Chrome en locuciones largas. */
    item.watchdog = setTimeout(finish,
      Math.max(4000, item.text.length * 190 / rate));
    item.resumeTimer = setInterval(function () {
      try {
        if (global.speechSynthesis.paused) global.speechSynthesis.resume();
      } catch (e) {}
    }, 4000);
    try {
      global.speechSynthesis.speak(u);
    } catch (e) {
      finish();
    }
  }

  function pump() {
    if (paused || speaking || !queue.length) return;
    var item = queue.shift();
    speaking = true;
    current = item;
    if (item.kind === "pause") {
      item.pauseAfter = 0;
      item.endsAt = Date.now() + item.ms;
      item.watchdog = setTimeout(function () { finishItem(item); }, item.ms);
      return;
    }
    if (item.kind === "clip") playClipItem(item);
    else speakItem(item);
  }

  function stop() {
    primeToken += 1;
    paused = false;
    pauseRemaining = 0;
    queue = [];
    var item = current;
    current = null;
    speaking = false;
    if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = null; }
    if (item) {
      if (item.watchdog) clearTimeout(item.watchdog);
      if (item.resumeTimer) clearInterval(item.resumeTimer);
    }
    if (player) {
      player.onended = null;
      player.onerror = null;
      try { player.pause(); } catch (e) {}
    }
    duck(false);
    if (deviceSupported()) {
      try { global.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  /* Pausa del anfitrión: congela el clip o la frase en curso y la cola;
     al reanudar sigue donde iba, sin perder anuncios. */
  function pause() {
    if (paused) return;
    paused = true;
    if (pauseTimer) {
      clearTimeout(pauseTimer);
      pauseTimer = null;
      pauseRemaining = Math.max(0, pauseEndsAt - Date.now());
    }
    var item = current;
    if (!item) return;
    if (item.watchdog) { clearTimeout(item.watchdog); item.watchdog = null; }
    if (item.resumeTimer) { clearInterval(item.resumeTimer); item.resumeTimer = null; }
    if (item.kind === "pause")
      item.remainingMs = Math.max(0, (item.endsAt || Date.now()) - Date.now());
    else if (item.kind === "clip" && player) {
      try { player.pause(); } catch (e) {}
    } else if (item.kind === "speech" && deviceSupported()) {
      try { global.speechSynthesis.pause(); } catch (e) {}
    }
  }

  function resume() {
    if (!paused) return;
    paused = false;
    var item = current;
    if (!item) {
      if (speaking) scheduleNext(pauseRemaining);
      else pump();
      pauseRemaining = 0;
      return;
    }
    if (item.kind === "pause") {
      var ms = item.remainingMs || 0;
      item.endsAt = Date.now() + ms;
      item.watchdog = setTimeout(function () { finishItem(item); }, ms);
    } else if (item.kind === "clip") {
      if (item.waitingResume) {
        /* La pausa llegó mientras el clip se cargaba: arranca ahora. */
        startClipPlayback(item);
        return;
      }
      if (!item.started) {
        /* Aún resolviendo su fuente; al llegar sonará (ya no hay pausa). */
        var clipWait = narration.clip(item.id);
        item.watchdog = setTimeout(function () {
          if (item.onError) item.onError();
        }, ((clipWait ? clipWait.duration : 5) + 15) * 1000);
        return;
      }
      var clip = narration.clip(item.id);
      var left = clip ? clip.duration : 5;
      if (player && player.duration && isFinite(player.duration))
        left = Math.max(0, player.duration - (player.currentTime || 0));
      item.watchdog = setTimeout(function () {
        if (item.onEnded) item.onEnded();
      }, (left + 4) * 1000);
      if (player) {
        var promise = null;
        try { promise = player.play(); } catch (e) {}
        if (promise && typeof promise.catch === "function")
          promise.catch(function () { if (item.onError) item.onError(); });
      }
    } else if (item.kind === "speech") {
      var rate = item.rate || PRESETS[presetId].rate;
      item.watchdog = setTimeout(function () { finishItem(item); },
        Math.max(4000, item.text.length * 190 / rate));
      requestPlaybackSession();
      if (deviceSupported()) {
        try { global.speechSynthesis.resume(); } catch (e) {}
      }
    }
  }

  /* Precarga de los 100 clips para que durante la partida
     suenen al instante. Se pide desde el toque de «Activar y probar
     la voz» en el lobby del anfitrión; los invitados nunca precargan. */
  function preloadOne(clip) {
    if (!clip || preloadCache[clip.id]) return;
    preloadCache[clip.id] = true;
    resolveClipSrc(clip).then(function (src) {
      try {
        var audio = new global.Audio();
        audio.preload = "auto";
        audio.src = src;
        audio.load();
        preloadCache[clip.id] = audio;
      } catch (e) {}
    });
  }
  function preload() {
    if (!recordedSupported()) return 0;
    narration.CLIPS.forEach(preloadOne);
    preloaded = true;
    return Object.keys(preloadCache).length;
  }
  /* Precarga dirigida: los clips de la secuencia de muerte se
     resuelven antes de empezarla para que suenen al instante. */
  function preloadClips(ids) {
    if (!recordedSupported()) return 0;
    (ids || []).forEach(function (id) { preloadOne(narration.clip(id)); });
    return (ids || []).length;
  }

  /* ---------- Anuncios ---------- */

  /* Anuncia un evento público del motor. En modo grabado suenan sus
     clips (sin nombres); en modo dispositivo se lee el texto completo.
     Si un clip falla, el respaldo lee el texto del anuncio (con varios
     clips, el texto de ese clip, para no duplicar). */
  function announce(event, opts) {
    opts = opts || {};
    if (!event) return false;
    var text = typeof event === "string" ? event : (event.text || "");
    var clips = typeof event === "string" ? [] : narration.clipsForEvent(event);
    if (!text && !clips.length) return false;
    lastAnnouncement = { text: text, clips: clips.slice(),
      deviceSpeech: !!(event && typeof event === "object" &&
        event.deviceSpeech) };
    if (!enabled && !opts.force) return true;
    if (event && typeof event === "object" && event.deviceSpeech) {
      /* Texto que solo puede decir la voz del dispositivo: las
         últimas palabras escritas por quien cae. Suena en la misma cola, solo en el anfitrión,
         también con el narrador grabado. Si no hay voz del
         sistema, el texto se ve en grande en ese dispositivo. */
      if (!deviceSupported()) {
        if (opts.onStart) opts.onStart();
        return false;
      }
      requestPlaybackSession();
      var speech = writtenSpeechItems(text);
      if (speech.length && opts.onStart) speech[0].onStart = opts.onStart;
      if (speech.length && opts.onEnd)
        speech[speech.length - 1].onEnd = opts.onEnd;
      enqueueItems(speech, opts.delayMs || 0);
      return true;
    }
    if (mode === "recorded" && clips.length) {
      enqueueItems(clips.map(function (id, i) {
        var clip = narration.clip(id);
        var item = clipItem(id,
          clips.length === 1 ? text : (clip && clip.text),
          i === 0 ? opts.onStart : null);
        if (i === clips.length - 1 && opts.onEnd) item.onEnd = opts.onEnd;
        return item;
      }), opts.delayMs || 0);
    } else if (mode === "recorded") {
      /* Todos los anuncios públicos del motor tienen clip grabado;
         esta rama es solo red de seguridad ante un cue futuro sin
         clip: se leería en pantalla. En modo grabado la voz del
         dispositivo solo suena si un clip falla al cargar, nunca
         mezclada con la misteriosa. */
      return true;
    } else {
      var items = speechItems(text);
      if (items.length && opts.onStart) items[0].onStart = opts.onStart;
      if (items.length && opts.onEnd)
        items[items.length - 1].onEnd = opts.onEnd;
      enqueueItems(items, opts.delayMs || 0);
    }
    return true;
  }

  /* Reproduce un clip suelto (prueba de voz, aviso de fin de debate).
     Con onlyIfIdle no interrumpe ni se encola tras otra narración. */
  function playClip(id, opts) {
    opts = opts || {};
    var clip = narration.clip(id);
    if (!clip) return false;
    if (opts.onlyIfIdle && isBusy()) return false;
    if (!enabled && !opts.force) return false;
    if (mode === "recorded")
      enqueueItems([clipItem(id, clip.text)], opts.delayMs || 0);
    else
      enqueueItems(speechItems(clip.text), opts.delayMs || 0);
    return true;
  }

  /* Lectura directa con la voz del dispositivo (compatibilidad). */
  function speak(text, force, delayMs) {
    if (!text) return;
    lastAnnouncement = { text: text, clips: [] };
    if (!enabled && !force) return;
    enqueueItems(speechItems(text), delayMs || 0);
  }

  /* Repetir reinicia el anuncio desde el principio: corta lo que
     suene o esté en cola y vuelve a reproducirlo entero. */
  function repeatLast() {
    if (!lastAnnouncement) return false;
    var last = lastAnnouncement;
    stop();
    return announce({ text: last.text, clips: last.clips,
        deviceSpeech: !!last.deviceSpeech },
      { force: true });
  }

  /* Silencio de 10 ms construido en memoria: reproducirlo dentro
     del gesto desbloquea el reproductor único en iPhone, para que
     el clip (que se descarga y decodifica un instante después)
     pueda sonar ya fuera del gesto. */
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

  function unlockPlayer() {
    requestPlaybackSession();
    var audio = ensurePlayer();
    var src = silentWavUrl();
    if (!audio || !src || isBusy()) return;
    try {
      var token = ++primeToken;
      audio.muted = true;
      audio.src = src;
      audio.load();
      var promise = audio.play();
      var settle = function () {
        /* Si ya suena un clip de verdad, este desbloqueo tardío no
           debe pausarlo. */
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

  /* Debe llamarse desde un toque del anfitrión (iPhone bloquea el
     audio hasta que hay un gesto). Precarga los clips y reproduce la
     prueba del narrador elegido. */
  function unlockAndTest() {
    unlocked = true;
    requestPlaybackSession();
    stop();
    if (mode === "recorded") {
      unlockPlayer();
      preload();
      if (recordedSupported())
        return playClip("prueba-voz", { force: true });
      /* Sin reproductor de audio: respaldo con la voz del dispositivo. */
      if (!deviceSupported()) return false;
      enqueueItems(speechItems(narration.clip("prueba-voz").text), 0);
      return true;
    }
    if (!deviceSupported()) return false;
    enqueueItems(speechItems(SAMPLE_TEXT), 0);
    return true;
  }

  /* Prueba exacta de las últimas palabras escritas: mismo camino
     que en partida (voz del sistema, una frase clara, volumen 1,
     sesión de reproducción y la cola única), para comprobar en
     el lobby que suena por el altavoz del narrador. */
  function unlockAndTestLastWords() {
    unlocked = true;
    requestPlaybackSession();
    stop();
    if (!deviceSupported()) return false;
    unlockPlayer();
    lastAnnouncement = { text: LAST_WORDS_SAMPLE, clips: [],
      deviceSpeech: true };
    enqueueItems(writtenSpeechItems(LAST_WORDS_SAMPLE), 0);
    return true;
  }

  /* Desbloqueo silencioso dentro de un gesto (crear sala, empezar…).
     Se puede repetir en gestos posteriores para reafirmar la
     sesión de reproducción, pero nunca si algo ya suena o espera:
     la locución muda no debe colarse fuera de la cola única. */
  function prime() {
    requestPlaybackSession();
    var wasUnlocked = unlocked;
    unlocked = true;
    if (isBusy()) return;
    if (mode === "recorded") unlockPlayer();
    if (deviceSupported() &&
        !global.speechSynthesis.speaking &&
        !global.speechSynthesis.pending) {
      try {
        var u = new global.SpeechSynthesisUtterance("");
        var v = effectiveVoice();
        if (v) { u.voice = v; u.lang = v.lang; }
        else u.lang = "es-ES";
        u.rate = 1;
        u.pitch = 1;
        u.volume = 0;
        global.speechSynthesis.speak(u);
      } catch (e) {}
    }
    return wasUnlocked;
  }

  /* Tiempo estimado de narración pendiente; los bots esperan a que el
     narrador termine de llamar a su rol antes de actuar. */
  function estimatedRemainingMs() {
    var total = 0;
    function itemMs(item) {
      if (!item) return 0;
      if (item.kind === "pause") return item.ms || 0;
      if (item.kind === "clip") {
        var clip = narration.clip(item.id);
        var seconds = clip ? clip.duration : 0;
        if (item === current && player && player.duration &&
            isFinite(player.duration))
          seconds = Math.max(0, player.duration - (player.currentTime || 0));
        return seconds * 1000 + (item.pauseAfter || 0);
      }
      return item.text.length * 95 /
        (item.rate || PRESETS[presetId].rate) +
        (item.pauseAfter || 0);
    }
    total += itemMs(current);
    queue.forEach(function (item) { total += itemMs(item); });
    return Math.round(total);
  }

  function setEnabled(value) {
    enabled = !!value;
    if (!enabled) stop();
  }

  function setMode(value) {
    var next = value === "device" ? "device" : "recorded";
    if (next === mode) return;
    mode = next;
    store(LS_MODE, mode);
    stop();
    if (mode === "recorded") preload();
  }

  function setChoice(uri) {
    choice = uri || "auto";
    store(LS_CHOICE, choice);
  }

  function setPreset(id) {
    if (!PRESETS[id]) return;
    presetId = id;
    store(LS_PRESET, presetId);
  }

  var voice = {
    supported: supported,
    deviceSupported: deviceSupported,
    recordedSupported: recordedSupported,
    unlockAndTest: unlockAndTest,
    unlockAndTestLastWords: unlockAndTestLastWords,
    prime: prime,
    requestPlaybackSession: requestPlaybackSession,
    preload: preload,
    preloadClips: preloadClips,
    isPreloaded: function () { return preloaded; },
    announce: announce,
    playClip: playClip,
    speak: speak,
    stop: stop,
    pause: pause,
    resume: resume,
    isPaused: function () { return paused; },
    repeatLast: repeatLast,
    isBusy: isBusy,
    estimatedRemainingMs: estimatedRemainingMs,
    setEnabled: setEnabled,
    isEnabled: function () { return enabled; },
    mode: function () { return mode; },
    setMode: setMode,
    lastText: function () {
      return lastAnnouncement ? lastAnnouncement.text : "";
    },
    sampleText: SAMPLE_TEXT,
    lastWordsSample: LAST_WORDS_SAMPLE,
    presets: PRESET_ORDER.map(function (id) { return PRESETS[id]; }),
    preset: function () { return PRESETS[presetId]; },
    presetId: function () { return presetId; },
    setPreset: setPreset,
    choice: function () { return choice; },
    setChoice: setChoice,
    listSpanishVoices: listSpanishVoices,
    hasSpanish: hasSpanish,
    onVoicesChanged: function (cb) { voicesChangedCallback = cb; },
    voiceName: function () {
      var v = effectiveVoice();
      return v ? v.name + " (" + v.lang + ")" : null;
    },
    /* Para tests desde Node. */
    scoreVoice: scoreVoice,
    pickBestVoice: pickBestVoice,
    splitSentences: splitSentences,
    pauseAfter: pauseAfter,
    writtenSpeechItems: writtenSpeechItems,
    LAST_WORDS_SPEECH: LAST_WORDS_SPEECH,
    PRESETS: PRESETS,
    _queueLength: function () { return queue.length; },
    _current: function () { return current; },
    _player: function () { return player; }
  };

  global.Lobo = global.Lobo || {};
  global.Lobo.voice = voice;
  if (typeof module !== "undefined" && module.exports) module.exports = voice;
})(typeof window !== "undefined" ? window : globalThis);

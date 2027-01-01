/* Wolf Valley — controlador: anfitrión autoritativo, invitados,
   bots, temporizadores y sincronización. La interfaz vive en ui.js y
   las reglas en engine.js. Solo el anfitrión anuncia en voz alta, y
   solo los anuncios públicos que genera el motor. */
(function (global) {
  "use strict";
  var config = global.Lobo.config;
  var engine = global.Lobo.engine;
  var bots = global.Lobo.bots;
  var net = global.Lobo.net;
  var voice = global.Lobo.voice;
  var ambient = global.Lobo.ambient;

  var LS_ID = "wolf-valley-player-id";
  var LS_NAME = "wolf-valley-name";
  var LS_SESSION = "wolf-valley-session";
  var LS_VALLE = "wolf-valley-valle-vivo";
  var LS_CLUES = "wolf-valley-pistas";
  var LS_INTRO = "wolf-valley-explicacion";
  var LS_PACE = "wolf-valley-pace";
  var LS_DEBATE = "wolf-valley-debate-seconds";
  var LS_HOST = "wolf-valley-host-resume";
  /* La sala guardada del anfitrión caduca: pasado este tiempo
     ya no se ofrece reanudar y se borra del dispositivo. */
  var HOST_RESUME_MAX_MS = 6 * 60 * 60 * 1000;
  /* Sin acuse del anfitrión en este tiempo, la acción del
     invitado se marca como no llegada y se puede reintentar. */
  var ACK_TIMEOUT_MS = 8000;

  function store(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (e) {}
  }
  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  var A = {
    screen: "home",            /* home|lobby|game */
    role: null,                /* host|guest */
    playerId: read(LS_ID) || ("p-" + net.randomId(10).toLowerCase()),
    name: read(LS_NAME) || "",
    code: "",
    transport: null,
    connStatus: "connecting",
    hostLastSeen: 0,
    firstHostSeen: 0,
    hostConflict: false,
    welcomed: false,
    seatToken: null,
    lobby: null,               /* vista de lobby (común a todos) */
    view: null,                /* vista privada de partida */
    deadline: 0,
    narrationHold: false,      /* el reloj espera a que acabe el clip */
    pendingPhaseMs: 0,
    phaseTotalMs: 0,
    actionNote: null,          /* Enviando… / confirmado / no llegó */
    pendingAction: null,       /* última acción de invitado sin acuse */
    pendingActions: {},        /* seq -> acción esperando acuse */
    ackSeq: 0,
    guestBootId: net.randomId(8).toLowerCase(),
    hostBootSeen: null,        /* arranque del anfitrión conocido */
    hostResume: null,          /* sala guardada en este dispositivo */
    hostIdentity: null,        /* clave ECDH del anfitrión (local) */
    hostBootId: net.randomId(8).toLowerCase(),
    lastAckBySeat: {},         /* anfitrión: último acuse por asiento */
    paused: false,
    pausedRemainingMs: 0,
    toast: null,
    matchId: 0,
    resumeSession: null,
    /* Solo anfitrión: */
    seats: [],                 /* [{id,name,kind:host|guest|bot,connected}] */
    game: null,
    settings: { hostPlays: true, voice: true,
                ambient: ambient.isEnabled(),
                debateSeconds: Number(read(LS_DEBATE)) || config.TIMERS.debateDefault,
                valleVivo: read(LS_VALLE) !== "0",
                cluesEnabled: read(LS_CLUES) !== "0",
                introEnabled: read(LS_INTRO) !== "0",
                pace: config.PACES[read(LS_PACE)] ? read(LS_PACE) : "normal" },
    displayAnnouncement: "",
    overStage: null /* anuncio|roles en la pantalla final */
  };
  store(LS_ID, A.playerId);
  /* Entrada solo con código: se dicta en la mesa y cada uno lo
     teclea en su dispositivo. */
  try {
    var saved = JSON.parse(read(LS_SESSION) || "null");
    if (saved && saved.code && saved.role === "guest") A.resumeSession = saved;
  } catch (e) {}
  /* Sala del anfitrión guardada en este dispositivo: si la
     página se recargó sin querer, al volver se ofrece reanudar
     como anfitrión con el mismo código. Solo vive aquí, sin
     cuentas ni nube, y caduca a las 6 horas. */
  try {
    var savedHost = JSON.parse(read(LS_HOST) || "null");
    if (savedHost && savedHost.code && savedHost.seats &&
        Date.now() - (savedHost.savedAt || 0) < HOST_RESUME_MAX_MS)
      A.hostResume = savedHost;
    else if (savedHost) store(LS_HOST, null);
  } catch (e) { store(LS_HOST, null); }

  var timers = {
    phase: null, debateWarning: null, heartbeat: null, sync: null,
    presence: null, hello: null, ping: null, hostWatch: null,
    bots: {}, toast: null, gate: null, deferred: null, syncHold: null,
    overReveal: null, hostSave: null
  };
  /* Revelación retenida hasta que su clip empieza a sonar: la
     imagen espera al audio, nunca al revés. Mientras tanto no se
     difunde la fase nueva (ni la sincronización periódica). */
  var heldSync = null; /* {token, phase} */
  var heldSyncSeq = 0;
  var DEATH_CLIPS = ["votacion-eliminado", "no-ha-despertado-brutal",
    "ultimas-palabras-foco", "ultimas-maldice", "ultimas-bendice",
    "ultimas-acusa", "ultimas-calla", "carta-se-gira",
    "identidad-sellada", "identidad-revelada", "cazador-dispara",
    "cazador-resultado", "interrogatorio", "muere-de-pena",
    "cupido-elige", "enamorados-unidos", "ganan-enamorados"];
  function clearHeldSync() {
    heldSync = null;
    if (timers.syncHold) { clearTimeout(timers.syncHold); timers.syncHold = null; }
  }
  function releaseHeldSync(token) {
    if (!heldSync || (token && heldSync.token !== token)) return;
    clearHeldSync();
    broadcastGame();
    scheduleBots();
  }
  var deferredActions = [];    /* completarían la fase durante un clip */
  var gateCapAt = 0;
  var lastSeen = {};           /* anfitrión: playerId -> ts */
  var phaseKey = "";
  var debateWarned = false;    /* aviso de fin de debate ya sonado */

  function render() { if (global.Lobo.ui) global.Lobo.ui.render(); }

  /* Las voces del dispositivo pueden llegar tarde (iPhone/Chrome):
     al aparecer, el selector del lobby se repinta con ellas. */
  voice.onVoicesChanged(function () {
    if (A.role === "host" && A.screen === "lobby") render();
  });

  /* Ambiente según la fase, solo en el dispositivo del anfitrión: viento
     nocturno de noche, casi nada de día. */
  function ambientModeForPhase(phase, winner) {
    if (phase === "night" || phase === "reveal" || phase === "intro" ||
        phase === "cinematic" || phase === "lastwords") return "night";
    if (phase === "over") return winner === "lobos" ? "night" : "day";
    return "day";
  }
  function syncAmbient() {
    if (A.role !== "host") return;
    ambient.setAudible(A.settings.voice);
    if (!A.settings.voice || !A.settings.ambient) return;
    var mode = A.game
      ? ambientModeForPhase(A.game.phase, A.game.winner) : "lobby";
    if (ambient.isUnlocked()) ambient.start(mode);
    else ambient.setMode(mode);
  }

  function toast(text) {
    A.toast = { text: text, id: Date.now() };
    render();
    if (timers.toast) clearTimeout(timers.toast);
    timers.toast = setTimeout(function () { A.toast = null; render(); }, 4000);
  }

  function cleanName(name, fallback) {
    var n = String(name || "").replace(/\s+/g, " ").trim().slice(0, 16);
    return n || fallback || "Jugador";
  }

  function uniqueName(base) {
    var taken = {};
    A.seats.forEach(function (s) { taken[s.name.toLowerCase()] = true; });
    if (!taken[base.toLowerCase()]) return base;
    for (var i = 2; i < 30; i++) {
      var candidate = base + " " + i;
      if (!taken[candidate.toLowerCase()]) return candidate;
    }
    return base;
  }

  /* ---------- Reanudar como anfitrión tras una recarga ----------
     Estado local mínimo en este dispositivo: código, ajustes,
     asientos (con el token de cada invitado, para que recupere
     su sitio), la partida tal cual, la identidad ECDH (para
     que los invitados reconozcan al mismo narrador) y las
     acciones diferidas por la narración. Sin cuentas ni nube:
     si este dispositivo se pierde, la sala se pierde, como
     hasta ahora. Al reanudar, la partida vuelve en pausa y el
     reloj de la fase se rehace: la narración no se repite sola
     (el anfitrión puede tocar «Repetir anuncio» tras reanudar
     solo si el clip quedó en cola; si no, el texto sigue en
     pantalla). */
  function clearHostSave() {
    A.hostResume = null;
    store(LS_HOST, null);
  }
  function saveHostState(immediate) {
    if (A.role !== "host" || !A.code) return;
    if (!immediate) {
      if (timers.hostSave) return;
      timers.hostSave = setTimeout(function () {
        timers.hostSave = null;
        saveHostState(true);
      }, 750);
      return;
    }
    if (timers.hostSave) {
      clearTimeout(timers.hostSave);
      timers.hostSave = null;
    }
    var remaining = A.paused ? A.pausedRemainingMs
      : A.deadline ? Math.max(0, A.deadline - Date.now())
      : A.pendingPhaseMs;
    var payload = {
      v: 1, savedAt: Date.now(), code: A.code, name: A.name,
      settings: {
        hostPlays: A.settings.hostPlays, voice: A.settings.voice,
        ambient: A.settings.ambient,
        debateSeconds: A.settings.debateSeconds,
        valleVivo: A.settings.valleVivo,
        cluesEnabled: A.settings.cluesEnabled,
        introEnabled: A.settings.introEnabled,
        pace: A.settings.pace
      },
      seats: A.seats.map(function (s) {
        return { id: s.id, name: s.name, kind: s.kind,
                 token: s.token || null };
      }),
      game: A.game, matchId: A.matchId,
      displayAnnouncement: A.displayAnnouncement,
      overStage: A.overStage,
      pausedRemainingMs: remaining,
      deferredActions: deferredActions,
      lastAckBySeat: A.lastAckBySeat,
      identity: A.hostIdentity
    };
    try {
      store(LS_HOST, JSON.stringify(payload));
      A.hostResume = payload;
    } catch (e) {}
  }
  if (typeof global.addEventListener === "function") {
    global.addEventListener("beforeunload", function () {
      saveHostState(true);
    });
    global.addEventListener("pagehide", function () {
      saveHostState(true);
    });
  }

  /* ---------- Lobby (anfitrión) ---------- */

  function playingSeats() {
    return A.seats.filter(function (s) {
      return s.kind !== "host" || A.settings.hostPlays;
    });
  }

  function lobbyView() {
    var count = playingSeats().length;
    return {
      code: A.code,
      hostName: A.name,
      players: A.seats.map(function (s) {
        return {
          id: s.id, name: s.name, kind: s.kind,
          isBot: s.kind === "bot",
          isHost: s.kind === "host",
          plays: s.kind !== "host" || A.settings.hostPlays,
          connected: s.connected !== false
        };
      }),
      seatsCount: count,
      composition: engine.compositionList(
        Math.max(config.MIN_PLAYERS, Math.min(config.MAX_PLAYERS, count))),
      settings: {
        hostPlays: A.settings.hostPlays,
        debateSeconds: A.settings.debateSeconds,
        valleVivo: A.settings.valleVivo,
        cluesEnabled: A.settings.cluesEnabled,
        introEnabled: A.settings.introEnabled,
        pace: A.settings.pace
      },
      started: !!A.game
    };
  }

  function broadcastLobby() {
    saveHostState();
    A.lobby = lobbyView();
    if (A.transport) {
      A.seats.forEach(function (s) {
        if (s.kind === "guest")
          A.transport.sendTo(s.id, { t: "lobby", lobby: A.lobby });
      });
    }
    render();
  }

  /* ---------- Partida (anfitrión) ---------- */

  function syncConnected() {
    if (!A.game) return;
    A.game.players.forEach(function (p) {
      var seat = A.seats.filter(function (s) { return s.id === p.id; })[0];
      if (seat) p.connected = seat.connected !== false;
    });
  }

  function hostView() {
    syncConnected();
    var view = engine.viewFor(A.game,
      A.settings.hostPlays ? A.playerId : null,
      { narrator: !A.settings.hostPlays });
    view.deadline = A.deadline;
    view.narrationHold = A.narrationHold;
    view.phaseTotalMs = A.phaseTotalMs;
    view.paused = A.paused;
    view.pausedRemainingMs = A.pausedRemainingMs;
    view.announcement = A.displayAnnouncement || view.announcement;
    view.code = A.code;
    view.hostName = A.name;
    view.hostId = A.playerId;
    view.matchId = A.matchId;
    view.overStage = A.overStage;
    return view;
  }

  function broadcastGame() {
    if (!A.game || heldSync) return;
    saveHostState();
    syncConnected();
    A.view = hostView();
    if (A.transport) {
      A.seats.forEach(function (s) {
        if (s.kind !== "guest") return;
        var view = engine.viewFor(A.game, s.id, {});
        view.deadline = A.deadline;
        view.narrationHold = A.narrationHold;
        view.phaseTotalMs = A.phaseTotalMs;
        view.paused = A.paused;
        view.pausedRemainingMs = A.pausedRemainingMs;
        view.announcement = A.displayAnnouncement || view.announcement;
        view.code = A.code;
        view.hostName = A.name;
        view.hostId = A.playerId;
        view.matchId = A.matchId;
        view.overStage = A.overStage;
        A.transport.sendTo(s.id, { t: "view", view: view });
      });
    }
    render();
  }

  function currentPhaseKey() {
    if (!A.game) return "";
    return [A.game.phase, engine.currentStepRole(A.game) || "",
      A.game.nightNumber, A.game.hunterQueue[0] || "",
      A.game.night ? A.game.night.round || "" : "",
      A.game.night && A.game.night.gameCapReached ? "gameCap" : "",
      A.game.evidenceRound
        ? A.game.evidenceRound.currentId + ":" +
          A.game.evidenceRound.stage : "",
      A.game.deathCurrent
        ? A.game.deathCurrent.id + ":" + A.game.deathCurrent.cause : "",
      A.game.dawnStage || "",
      A.game.lastWordsVoice ? "lwvoice" + A.game.lastWordsVoice.seq : "",
      A.game.gate ? "gate" + A.game.gate.id : "",
      (A.game.runoffCandidates || []).join(",")].join("|");
  }

  function schedulePhaseTimer(ms) {
    if (timers.phase) clearTimeout(timers.phase);
    timers.phase = null;
    if (!ms || ms <= 0) return;
    timers.phase = setTimeout(function () {
      timers.phase = null;
      if (!A.game || A.paused) return;
      var res = engine.timeoutPhase(A.game, Math.random);
      afterTransition(res.events);
    }, ms);
  }

  /* La narración manda sobre el reloj: el temporizador de la fase
     no arranca hasta que el clip del narrador termina. Mientras
     tanto la instrucción se ve y el centro dice «Escucha al
     narrador…». Repetir el anuncio no toca el reloj. */
  function narrationBusy() {
    return A.settings.voice && voice.isBusy();
  }
  function stopGate() {
    if (timers.gate) { clearInterval(timers.gate); timers.gate = null; }
  }
  /* Aplica las acciones diferidas por la narración. Esto tiene que
     ocurrir SIEMPRE que la voz termina, también en fases sin
     temporizador (pruebas por turnos): antes, en esas fases nadie
     llamaba a openGate y la acción quedaba diferida para siempre,
     con la ronda muerta. */
  function flushDeferredActions() {
    if (!deferredActions.length || timers.deferred) return;
    timers.deferred = setTimeout(function () {
      timers.deferred = null;
      var pending = deferredActions;
      deferredActions = [];
      pending.forEach(function (item) {
        if (!A.game) return;
        if (A.paused) { deferredActions.push(item); return; }
        var res = engine.applyAction(A.game, item.playerId,
          item.action, Math.random);
        if (res.ok) afterTransition(res.events);
      });
      scheduleBots();
      if (deferredActions.length) watchDeferredActions();
    }, 1000);
  }
  var deferredWatch = null;
  var deferredCapAt = 0;
  function watchDeferredActions() {
    if (deferredWatch || !deferredActions.length) return;
    deferredCapAt = Date.now() +
      (A.settings.voice ? voice.estimatedRemainingMs() : 0) + 10000;
    deferredWatch = setInterval(function () {
      if (!A.game || !deferredActions.length) {
        clearInterval(deferredWatch); deferredWatch = null; return;
      }
      if (A.paused) return;
      if (!narrationBusy() || Date.now() > deferredCapAt) {
        clearInterval(deferredWatch); deferredWatch = null;
        flushDeferredActions();
      }
    }, 150);
  }
  function openGate() {
    stopGate();
    A.narrationHold = false;
    if (A.game && !A.paused && A.pendingPhaseMs > 0) {
      var ms = A.pendingPhaseMs;
      A.pendingPhaseMs = 0;
      A.deadline = Date.now() + ms;
      schedulePhaseTimer(ms);
      scheduleDebateWarning(ms);
    }
    broadcastGame();
    /* Quien completó la fase durante el clip avanza ahora, con un
       segundo de respiro tras la última palabra. */
    flushDeferredActions();
  }
  function startNarrationGate() {
    stopGate();
    if (!A.game || A.pendingPhaseMs <= 0) {
      A.narrationHold = false;
      return;
    }
    if (!narrationBusy()) { openGate(); return; }
    A.narrationHold = true;
    /* Red de seguridad: si un clip se atasca, el reloj arranca igual. */
    gateCapAt = Date.now() + voice.estimatedRemainingMs() + 10000;
    timers.gate = setInterval(function () {
      if (!A.game) { stopGate(); return; }
      if (A.paused) return;
      if (!narrationBusy() || Date.now() > gateCapAt) openGate();
    }, 150);
  }

  /* Aviso grabado a 30 s del fin del debate: el reloj se congela
     mientras suena y sigue después donde iba. */
  function scheduleDebateWarning(remainingMs) {
    if (timers.debateWarning) clearTimeout(timers.debateWarning);
    timers.debateWarning = null;
    if (!A.game || (A.game.phase !== "debate" &&
        A.game.phase !== "acusacion") || debateWarned) return;
    if (remainingMs <= 35000) return;
    timers.debateWarning = setTimeout(function () {
      timers.debateWarning = null;
      if (!A.game || (A.game.phase !== "debate" &&
          A.game.phase !== "acusacion") || A.paused ||
          !A.settings.voice) return;
      if (voice.playClip("debate-final", { onlyIfIdle: true })) {
        debateWarned = true;
        A.pendingPhaseMs = Math.max(0, A.deadline - Date.now());
        A.deadline = 0;
        if (timers.phase) clearTimeout(timers.phase);
        timers.phase = null;
        startNarrationGate();
        broadcastGame();
      }
    }, remainingMs - 30000);
  }

  /* Tras cada cambio del motor: anunciar en voz alta (solo aquí, en el
     dispositivo del anfitrión), reprogramar temporizador y bots, difundir
     la vista privada de cada jugador. */
  function afterTransition(events) {
    var key = currentPhaseKey();
    var phaseChanged = key !== phaseKey;
    /* Campana grave al amanecer, en el interrogatorio y al cerrar la
       votación; la voz espera un instante para no pisarla. */
    var bellNow = phaseChanged && A.game &&
      ((A.game.phase === "dawn" && A.game.dawnStage !== "wake") ||
       A.game.phase === "verdict" ||
       A.game.phase === "interrogation" ||
       (A.game.phase === "lastwords" && !A.game.lastWordsVoice) ||
       A.game.phase === "cinematic");
    /* Sincronía audio-imagen en la secuencia de muerte y en la
       defensa: la pantalla nueva (nombre, últimas palabras, carta
       girada) no se difunde hasta que su clip empieza a sonar.
       Los clips de la secuencia se precargan al empezarla. */
    var syncCues = {
      dawn: ["dawn"], cinematic: ["cinematic-vote", "cinematic-night",
        "hunter-result"], lastwords: ["lastwords"],
      revealcard: ["reveal-card", "sealed", "hunter"],
      interrogation: ["interrogation"],
      over: ["victory-pueblo", "victory-lobos"]
    };
    var syncIndex = -1;
    if (phaseChanged && A.settings.voice && A.game && events &&
        syncCues[A.game.phase] &&
        (A.game.phase !== "dawn" ||
          (A.game.dawnStage !== "tasks" && A.game.deathsLast.length))) {
      if (voice.preloadClips) voice.preloadClips(DEATH_CLIPS);
      events.forEach(function (e, i) {
        if (syncIndex < 0 && syncCues[A.game.phase].indexOf(e.cue) >= 0 &&
            !(e.cue === "cinematic-night" && !e.brutal) &&
            !(e.cue === "hunter-result" && e.cinematic))
          syncIndex = i;
      });
    }
    var holdToken = 0;
    if (syncIndex >= 0) {
      holdToken = ++heldSyncSeq;
      heldSync = { token: holdToken, phase: A.game.phase };
    }
    if (events && events.length) {
      A.displayAnnouncement = events.map(function (e) { return e.text; }).join(" ");
      if (bellNow && A.settings.voice && A.settings.ambient) ambient.bell();
      events.forEach(function (e, i) {
        voice.announce(e, {
          delayMs: bellNow && i === 0 ? 900 : 0,
          onStart: i === syncIndex
            ? function () { releaseHeldSync(holdToken); } : null
        });
      });
    }
    if (phaseChanged) {
      syncAmbient();
      phaseKey = key;
      debateWarned = false;
      A.actionNote = null;
      if (timers.phase) clearTimeout(timers.phase);
      timers.phase = null;
      if (timers.debateWarning) clearTimeout(timers.debateWarning);
      timers.debateWarning = null;
      var seconds = engine.phaseDuration(A.game);
      /* Leyendo las últimas palabras escritas: si la voz del
         sistema está sonando, tras ella solo un respiro; si no
         hay voz, la duración estimada es el tiempo de leerlas
         en grande en el dispositivo del narrador. */
      if (A.game.phase === "lastwords" && A.game.lastWordsVoice &&
          A.settings.voice && voice.deviceSupported())
        seconds = 2;
      /* Explicación al empezar: con voz, el reloj espera a que la
         narración termine y solo deja un respiro antes del
         reparto; sin voz, la duración del motor es el tiempo de
         leer el resumen en pantalla. */
      if (A.game.phase === "intro" && A.settings.voice)
        seconds = 2;
      A.phaseTotalMs = seconds * 1000;
      A.pendingPhaseMs = seconds * 1000;
      A.deadline = 0;
      if (A.game.gate) {
        /* Puerta «Listo» abierta (o resultado): sin reloj, se sigue
           cuando todos toquen «Listo» o el anfitrión fuerce. */
        A.pendingPhaseMs = 0;
        A.narrationHold = false;
        stopGate();
      } else if (seconds > 0) {
        /* El reloj espera a que el narrador termine de hablar. */
        startNarrationGate();
      } else { A.narrationHold = false; stopGate(); }
    }
    if (phaseChanged && A.game && A.game.phase === "over") {
      /* Primero el anuncio en grande; cuando el clip termina (o
         tras una pausa sin voz), roles y botones. */
      A.overStage = "anuncio";
      if (timers.overReveal) clearTimeout(timers.overReveal);
      var revealDelay = A.settings.voice
        ? voice.estimatedRemainingMs() + 700 : 2600;
      var revealRoles = function () {
        timers.overReveal = null;
        if (!A.game || A.game.phase !== "over") return;
        if (A.paused) {
          timers.overReveal = setTimeout(revealRoles, 1000);
          return;
        }
        A.overStage = "roles";
        broadcastGame();
      };
      timers.overReveal = setTimeout(revealRoles, revealDelay);
    } else if (phaseChanged && A.game && A.game.phase !== "over") {
      A.overStage = null;
    }
    if (heldSync && heldSync.token === holdToken) {
      /* Red de seguridad: si el audio no arrancara, la imagen sale
         igual tras la espera estimada; en pausa, se reprograma. */
      var safety = function () {
        timers.syncHold = null;
        if (!heldSync || heldSync.token !== holdToken) return;
        if (A.paused) {
          timers.syncHold = setTimeout(safety, 1000);
          return;
        }
        releaseHeldSync(holdToken);
      };
      timers.syncHold = setTimeout(safety,
        voice.estimatedRemainingMs() + 10000);
      saveHostState();
      return;
    }
    broadcastGame();
    scheduleBots();
  }

  /* Aplicar una acción en el anfitrión. Si completaría la fase
     mientras suena un clip, se difiere hasta que el clip termine
     (+1 s de respiro en openGate): nadie se pierde la narración ni
     la fase avanza a mitad de frase. Actuar durante el clip sí se
     puede; lo que espera es el avance. */
  function applyHostAction(playerId, action) {
    var beforeKey = currentPhaseKey();
    /* La ronda de pruebas nunca se difiere: mostrar, guardar y
       continuar avanzan siempre al siguiente turno, suene lo que
       suene. Esos anuncios no tienen clip y la ronda no tiene
       temporizador que la rescate si se queda esperando. */
    var evidenceKinds = ["evidenceShow", "evidenceKeep",
      "evidenceContinue"];
    var busyBefore = narrationBusy() &&
      evidenceKinds.indexOf(action.kind) < 0;
    var snapshot = busyBefore ? JSON.stringify(A.game) : null;
    var res = engine.applyAction(A.game, playerId, action, Math.random);
    if (!res.ok) return res;
    if (busyBefore && currentPhaseKey() !== beforeKey) {
      A.game = JSON.parse(snapshot);
      /* Una pulsación basta: la misma acción que cierra la fase no
         se encola dos veces aunque llegue repetida. */
      var closingKinds = ["lastWords", "hunter", "hunterPass",
        "evidenceShow", "evidenceKeep", "evidenceContinue",
        "interrogationDone"];
      var alreadyQueued = closingKinds.indexOf(action.kind) >= 0 &&
        deferredActions.some(function (item) {
          return item.playerId === playerId &&
            item.action.kind === action.kind;
        });
      if (!alreadyQueued)
        deferredActions.push({ playerId: playerId, action: action });
      /* Red de seguridad: aunque la fase no tenga temporizador,
         en cuanto la voz calle la acción se aplica. */
      watchDeferredActions();
      broadcastGame();
      return { ok: true, deferred: true, events: [] };
    }
    afterTransition(res.events);
    return res;
  }

  function clearBotTimers() {
    Object.keys(timers.bots).forEach(function (id) {
      clearTimeout(timers.bots[id]);
    });
    timers.bots = {};
  }

  /* Tiempo que tarda un bot en completar su minijuego y tocar
     «Tarea terminada»: variado y realista, como un humano (la caza
     y dormir, un poco antes que una tarea). Nunca espera al tope;
     si el tope ya llegó, pulsa enseguida. */
  function minigameBotDelay(p) {
    var night = A.game.night;
    if (night && night.gameCapReached)
      return 500 + Math.random() * 1000;
    var dest = night && night.destinations
      ? night.destinations[p.id] || "casa" : "casa";
    var delay;
    if (p.alive && p.role === "lobo" &&
        engine.huntTargetsFor(A.game, p).length)
      delay = 13000 + Math.random() * 8000;
    else if (dest === "casa")
      delay = 14000 + Math.random() * 8000;
    else
      delay = 15000 + Math.random() * 10000;
    /* Si se reprograma tarde (p. ej. tras una pausa), que pulse
       antes de que la gracia del tope avance sin él. */
    var remainingMs = A.narrationHold
      ? A.pendingPhaseMs +
        (A.settings.voice ? voice.estimatedRemainingMs() : 0)
      : A.deadline ? Math.max(0, A.deadline - Date.now())
      : A.pendingPhaseMs;
    if (remainingMs > 0)
      delay = Math.min(delay, Math.max(600,
        remainingMs + config.TIMERS.nightGameGrace * 500));
    return delay;
  }

  /* Cada bot conserva su temporizador entre difusiones: reprogramar
     a todos en cada cambio hacía las rondas eternas en solitario. */
  function scheduleBots() {
    if (!A.game || A.game.phase === "over" || A.paused) return;
    A.game.players.forEach(function (p) {
      if (!p.isBot || timers.bots[p.id]) return;
      var decision = bots.decision(A.game, p.id, Math.random);
      if (!decision) return;
      var quick = ["ready", "wolfConfirm", "voteConfirm", "debateReady",
        "interrogationDone", "seerDone", "nightConfirm", "investigate",
        "evidenceShow", "evidenceKeep", "evidenceContinue",
        "hunterPass", "gateReady", "accuse", "suspect",
        "whisper", "victimVote", "victimConfirm", "cupid"]
        .indexOf(decision.kind) >= 0;
      var delay = decision.kind === "minigame"
        ? minigameBotDelay(p)
        : quick ? 600 + Math.random() * 1500
        : A.game.phase === "reveal" ? 900 + Math.random() * 2200
        : A.game.phase === "vote" || A.game.phase === "runoff"
          ? 900 + Math.random() * 3800
          : A.game.phase === "debate" ? 1200 + Math.random() * 4500
          : 1400 + Math.random() * 3400;
      /* Los bots esperan a que el narrador termine de anunciar la fase
         (la bienvenida, quién despierta…) antes de actuar. En el
         minijuego no: juegan mientras suena, como los humanos. */
      if (decision.kind !== "minigame" &&
          A.settings.voice && voice.isBusy())
        delay += Math.min(25000, voice.estimatedRemainingMs());
      timers.bots[p.id] = setTimeout(function () {
        delete timers.bots[p.id];
        if (!A.game || A.paused) return;
        var fresh = bots.decision(A.game, p.id, Math.random);
        if (!fresh) return;
        applyHostAction(p.id, fresh);
      }, delay);
    });
  }

  function startMatch() {
    var seats = playingSeats();
    if (seats.length < config.MIN_PLAYERS) {
      toast("Hacen falta al menos " + config.MIN_PLAYERS + " jugadores con rol.");
      return false;
    }
    var created = engine.createMatch(seats.map(function (s) {
      return { id: s.id, name: s.name, isBot: s.kind === "bot",
               connected: s.connected !== false };
    }), { debateSeconds: A.settings.debateSeconds,
          valleVivo: A.settings.valleVivo,
          cluesEnabled: A.settings.cluesEnabled,
          introEnabled: A.settings.introEnabled,
          pace: A.settings.pace }, Math.random);
    if (!created) { toast("No se pudo repartir los roles."); return false; }
    /* Revancha: la narración de la partida anterior no se encadena con
       la bienvenida de la nueva. */
    voice.stop();
    if (A.settings.voice && A.settings.introEnabled &&
        voice.preloadClips)
      voice.preloadClips(config.introClipIds(
        A.settings.cluesEnabled, A.settings.valleVivo));
    clearHeldSync();
    A.overStage = null;
    if (timers.overReveal) { clearTimeout(timers.overReveal); timers.overReveal = null; }
    deferredActions = [];
    A.paused = false;
    A.pausedRemainingMs = 0;
    A.game = created.state;
    A.matchId += 1;
    A.screen = "game";
    phaseKey = "";
    afterTransition(created.events);
    return true;
  }

  /* ---------- Transporte común ---------- */

  function stopTimers() {
    ["phase", "debateWarning", "heartbeat", "sync", "presence",
     "hello", "ping", "hostWatch", "gate", "deferred"]
      .forEach(function (k) {
        if (timers[k]) { clearTimeout(timers[k]); clearInterval(timers[k]); timers[k] = null; }
      });
    clearBotTimers();
    deferredActions = [];
    A.narrationHold = false;
    A.pendingPhaseMs = 0;
  }

  function leaveRoom() {
    if (A.role === "host") clearHostSave();
    Object.keys(A.pendingActions).forEach(function (seq) {
      if (A.pendingActions[seq].timer)
        clearTimeout(A.pendingActions[seq].timer);
    });
    A.pendingActions = {};
    A.pendingAction = null;
    A.hostIdentity = null;
    clearHeldSync();
    A.overStage = null;
    if (timers.overReveal) { clearTimeout(timers.overReveal); timers.overReveal = null; }
    stopTimers();
    voice.stop();
    ambient.stop();
    if (A.transport) { A.transport.close(); A.transport = null; }
    A.role = null;
    A.paused = false;
    A.pausedRemainingMs = 0;
    A.code = "";
    A.game = null;
    A.view = null;
    A.lobby = null;
    A.seats = [];
    A.welcomed = false;
    A.firstHostSeen = 0;
    A.hostConflict = false;
    A.screen = "home";
    A.resumeSession = null;
    store(LS_SESSION, null);
    render();
  }

  function onStatus(status) {
    A.connStatus = status;
    render();
  }

  /* ---------- Anfitrión ---------- */

  /* Transporte y latidos del anfitrión, comunes a crear sala y
     a reanudarla. El latido lleva un identificador de arranque:
     si el anfitrión recargó y reanudó, los invitados lo notan
     y vuelven a presentarse para recuperar su asiento (la clave
     pública es la misma, así que saben que es el mismo). */
  function startHostTransport() {
    A.hostBootId = net.randomId(8).toLowerCase();
    A.transport = net.createTransport({
      code: A.code, isHost: true, playerId: A.playerId,
      onStatus: onStatus,
      onMessage: hostOnMessage,
      identity: A.hostIdentity,
      onIdentity: function (identity) {
        A.hostIdentity = identity;
        saveHostState(true);
      }
    });
    function heartbeat() {
      if (!A.transport) return;
      A.transport.publicKey().then(function (pub) {
        if (A.transport)
          A.transport.publishPublic({
            t: "hostHello", pub: pub, hostName: A.name,
            boot: A.hostBootId, ts: Date.now()
          });
      });
    }
    heartbeat();
    timers.heartbeat = setInterval(heartbeat, 2000);
    /* Sincronización periódica: recupera vistas perdidas y reconexiones. */
    timers.sync = setInterval(function () {
      if (A.game) broadcastGame(); else broadcastLobby();
    }, 6000);
    timers.presence = setInterval(function () {
      var changed = false;
      A.seats.forEach(function (s) {
        if (s.kind !== "guest") return;
        var connected = Date.now() - (lastSeen[s.id] || 0) < 14000;
        if (s.connected !== connected) { s.connected = connected; changed = true; }
      });
      if (changed) { if (A.game) broadcastGame(); else broadcastLobby(); }
    }, 4000);
  }

  function createRoom(name, quick) {
    clearHostSave();
    A.hostIdentity = null;
    A.lastAckBySeat = {};
    A.name = cleanName(name, "Narrador");
    store(LS_NAME, A.name);
    A.role = "host";
    A.code = net.makeCode();
    A.settings.hostPlays = true;
    A.settings.voice = voice.isEnabled();
    A.settings.ambient = ambient.isEnabled();
    A.seats = [{ id: A.playerId, name: A.name, kind: "host", connected: true }];
    A.game = null;
    A.view = null;
    A.welcomed = true;
    A.screen = "lobby";
    A.paused = false;
    A.pausedRemainingMs = 0;
    lastSeen = {};
    voice.prime();
    if (A.settings.voice && A.settings.ambient) ambient.unlock();
    startHostTransport();

    if (quick) {
      for (var i = 0; i < 6; i++) addBot(true);
      broadcastLobby();
      startMatch();
    } else {
      broadcastLobby();
    }
    render();
  }

  /* Reanudar la sala guardada en este dispositivo. La partida
     vuelve en pausa, con el reloj de la fase rehecho, y los
     invitados recuperan su asiento al presentarse de nuevo
     (su token sigue valiendo). Los bots esperan a Reanudar. */
  function resumeHost() {
    var data = A.hostResume;
    if (!data || !data.code || !data.seats) return;
    A.name = cleanName(data.name, "Narrador");
    store(LS_NAME, A.name);
    A.role = "host";
    A.code = data.code;
    if (data.settings) {
      Object.keys(A.settings).forEach(function (key) {
        if (data.settings[key] !== undefined)
          A.settings[key] = data.settings[key];
      });
    }
    voice.setEnabled(A.settings.voice);
    ambient.setEnabled(A.settings.ambient);
    A.seats = data.seats.map(function (s) {
      return { id: s.id, name: s.name, kind: s.kind,
               token: s.token || null,
               connected: s.kind !== "guest" };
    });
    /* El asiento del anfitrión es este dispositivo, siempre. */
    var hostSeat = A.seats.filter(function (s) {
      return s.kind === "host";
    })[0];
    if (hostSeat) hostSeat.id = A.playerId;
    A.game = data.game || null;
    A.view = null;
    A.matchId = data.matchId || 0;
    A.displayAnnouncement = data.displayAnnouncement || "";
    A.overStage = data.overStage || null;
    A.hostIdentity = data.identity || null;
    A.lastAckBySeat = data.lastAckBySeat || {};
    deferredActions = data.deferredActions || [];
    A.welcomed = true;
    A.screen = A.game ? "game" : "lobby";
    lastSeen = {};
    clearHeldSync();
    phaseKey = currentPhaseKey();
    A.narrationHold = false;
    A.pendingPhaseMs = 0;
    A.deadline = 0;
    if (A.game && A.game.phase !== "over") {
      var durationMs = engine.phaseDuration(A.game) * 1000;
      A.paused = true;
      A.pausedRemainingMs = (A.game.gate || !durationMs) ? 0
        : Math.min(data.pausedRemainingMs || durationMs, durationMs);
      A.phaseTotalMs = durationMs;
    } else {
      A.paused = false;
      A.pausedRemainingMs = 0;
      A.phaseTotalMs = 0;
    }
    voice.prime();
    if (A.settings.voice && A.settings.ambient) ambient.unlock();
    startHostTransport();
    if (A.game) broadcastGame(); else broadcastLobby();
    toast(A.game
      ? "Sala reanudada. La partida está en pausa: toca Reanudar " +
        "cuando estéis todos."
      : "Sala reanudada. Los invitados volverán a entrar solos.");
    render();
  }

  function hostOnMessage(msg, fromId, meta) {
    if (!msg || !fromId) return;
    meta = meta || {};
    if (msg.t === "hello") {
      /* El hello debe venir cifrado con la clave acordada a partir de
         la clave pública del invitado; con la clave común de sala
         cualquiera podría suplantar a otro jugador. */
      if (meta.crypto && !meta.authenticated) return;
      var existing = A.seats.filter(function (s) { return s.id === fromId; })[0];
      if (existing) {
        /* Reconexión: solo quien conoce el token secreto del asiento
           (guardado en su dispositivo) recupera el sitio y puede
           registrar una clave nueva. Sin token válido, silencio:
           responder en su tema podría echar al dueño verdadero. */
        if (existing.token && msg.token !== existing.token) return;
        A.transport.registerPeer(fromId, meta.key);
        lastSeen[fromId] = Date.now();
        existing.connected = true;
        if (!A.game && msg.name) existing.name = cleanName(msg.name, existing.name);
      } else if (A.game) {
        A.transport.sendToWithKey(fromId, meta.key, { t: "rejected",
          reason: "La partida ya ha empezado en esta sala." });
        return;
      } else if (playingSeats().length >= config.MAX_PLAYERS) {
        A.transport.sendToWithKey(fromId, meta.key, { t: "rejected",
          reason: "La sala está llena (" + config.MAX_PLAYERS + " jugadores)." });
        return;
      } else {
        if (meta.crypto && !msg.token) return;
        A.transport.registerPeer(fromId, meta.key);
        lastSeen[fromId] = Date.now();
        A.seats.push({
          id: fromId, kind: "guest", connected: true, token: msg.token || null,
          name: uniqueName(cleanName(msg.name, "Jugador"))
        });
        toast(A.seats[A.seats.length - 1].name + " se ha unido a la sala.");
      }
      /* Que el invitado reciba enseguida la clave pública del anfitrión. */
      A.transport.publicKey().then(function (pub) {
        if (A.transport)
          A.transport.publishPublic({
            t: "hostHello", pub: pub, hostName: A.name,
            boot: A.hostBootId, ts: Date.now()
          });
      });
      if (A.game) broadcastGame(); else broadcastLobby();
      return;
    }

    /* Acciones y latidos: solo cifrados con la clave del asiento. */
    if (meta.crypto && !meta.authenticated) return;
    var seat = A.seats.filter(function (s) { return s.id === fromId; })[0];
    if (!seat || seat.kind !== "guest") return;
    lastSeen[fromId] = Date.now();
    if (!seat.connected) {
      seat.connected = true;
      if (A.game) broadcastGame(); else broadcastLobby();
    }
    if (msg.t === "ping") return;
    if (!A.game) return;
    if (msg.t === "action") {
      /* Acuse siempre: el invitado solo ve «confirmado» cuando
         esto llega. Si reintenta la misma acción (mismo seq)
         porque el acuse se perdió, se reenvía el acuse sin
         aplicar la acción dos veces. */
      var seq = msg.seq || null;
      var lastAck = A.lastAckBySeat[fromId];
      if (seq && lastAck && lastAck.seq === seq) {
        A.transport.sendTo(fromId, { t: "ack", seq: seq,
          ok: lastAck.ok, error: lastAck.error });
        return;
      }
      var ack;
      if (A.paused) {
        ack = { ok: false, error: "La partida está en pausa." };
      } else {
        var res = applyHostAction(fromId, msg.action);
        ack = { ok: !!res.ok, error: res.ok ? null : res.error };
      }
      if (seq) A.lastAckBySeat[fromId] =
        { seq: seq, ok: ack.ok, error: ack.error };
      A.transport.sendTo(fromId,
        { t: "ack", seq: seq, ok: ack.ok, error: ack.error });
      saveHostState();
    }
  }

  function addBot(silent) {
    if (A.role !== "host" || A.game) return;
    if (playingSeats().length >= config.MAX_PLAYERS) {
      if (!silent) toast("La sala ya tiene " + config.MAX_PLAYERS + " jugadores.");
      return;
    }
    var used = {};
    A.seats.forEach(function (s) { used[s.name] = true; });
    var name = config.BOT_NAMES.filter(function (n) { return !used[n]; })[0] ||
      uniqueName("Bot");
    A.seats.push({ id: "bot-" + net.randomId(8).toLowerCase(),
                   name: name, kind: "bot", connected: true });
    if (!silent) broadcastLobby();
  }

  function removeBot(botId) {
    if (A.role !== "host" || A.game) return;
    for (var i = A.seats.length - 1; i >= 0; i--) {
      if (A.seats[i].kind === "bot" && (!botId || A.seats[i].id === botId)) {
        A.seats.splice(i, 1);
        break;
      }
    }
    broadcastLobby();
  }

  function kickGuest(playerId) {
    if (A.role !== "host" || A.game) return;
    A.seats = A.seats.filter(function (s) {
      return !(s.id === playerId && s.kind === "guest");
    });
    if (A.transport)
      A.transport.sendTo(playerId, { t: "rejected",
        reason: "El anfitrión te ha sacado de la sala." });
    broadcastLobby();
  }

  /* ---------- Invitado ---------- */

  function joinRoom(name, codeInput) {
    var code = net.normalizeCode(codeInput);
    if (!net.isValidCode(code)) {
      toast("El código de sala no es válido. Son 8 caracteres, tipo ABCD-EFGH.");
      return;
    }
    clearHostSave();
    A.name = cleanName(name, "Jugador");
    store(LS_NAME, A.name);
    A.role = "guest";
    A.hostBootSeen = null;
    A.code = code;
    A.welcomed = false;
    A.hostLastSeen = 0;
    A.firstHostSeen = 0;
    A.hostConflict = false;
    A.view = null;
    A.lobby = null;
    A.screen = "lobby";
    /* Token secreto del asiento en esta sala: prueba al reconectar
       que este dispositivo es el dueño del sitio. */
    var tokenKey = "wolf-valley-seat-" + code;
    A.seatToken = read(tokenKey) || net.randomId(16);
    store(tokenKey, A.seatToken);
    store(LS_SESSION, JSON.stringify({ code: code, role: "guest" }));
    A.resumeSession = { code: code, role: "guest" };

    A.transport = net.createTransport({
      code: code, isHost: false, playerId: A.playerId,
      onStatus: onStatus,
      onMessage: guestOnMessage
    });

    function hello() {
      if (!A.transport || A.hostConflict) return;
      /* No enviar la identidad (ni el token del asiento) hasta
         comprobar durante unos segundos que solo hay un narrador:
         el verdadero anuncia su clave cada 2 s y nadie puede tapar
         ese anuncio, así que un impostor quedaría al descubierto
         como segundo narrador antes de recibir nada. */
      if (!A.firstHostSeen || Date.now() - A.firstHostSeen < 3500) return;
      A.transport.sendToHost({
        t: "hello", name: A.name, token: A.seatToken
      });
    }
    hello();
    timers.hello = setInterval(function () {
      if (!A.welcomed) hello();
    }, 1200);
    timers.ping = setInterval(function () {
      if (A.transport && A.welcomed)
        A.transport.sendToHost({ t: "ping" });
    }, 5000);
    timers.hostWatch = setInterval(render, 3000);
    render();
  }

  function guestOnMessage(msg, fromId, meta) {
    if (!msg) return;
    meta = meta || {};
    /* Solo el latido público viaja con la clave común de sala; la
       vista privada, los avisos y los rechazos deben venir cifrados
       con la clave acordada con el anfitrión. */
    if (msg.t === "hostConflict") {
      if (!A.welcomed && !A.hostConflict) {
        A.hostConflict = true;
        toast("Se han detectado dos narradores con este código. " +
          "Por seguridad no se ha enviado tu identidad.");
        render();
      }
      return;
    }
    if (msg.t !== "hostHello" && meta.crypto && !meta.authenticated) return;
    if (msg.t === "hostHello") {
      if (!A.firstHostSeen) A.firstHostSeen = Date.now();
      A.hostLastSeen = Date.now();
      /* El anfitrión recargó y reanudó la sala: misma clave
         pública (si no, ya habría saltado hostConflict) pero
         arranque nuevo. Hay que presentarse otra vez para
         recuperar el asiento; el token guardado lo prueba. */
      if (msg.boot && A.hostBootSeen && msg.boot !== A.hostBootSeen &&
          A.welcomed) {
        A.welcomed = false;
        toast("El anfitrión ha vuelto. Reconectando con tu asiento…");
      }
      if (msg.boot) A.hostBootSeen = msg.boot;
      render();
    } else if (msg.t === "ack") {
      var pending = msg.seq ? A.pendingActions[msg.seq] : null;
      if (pending) {
        if (pending.timer) clearTimeout(pending.timer);
        if (msg.ok) {
          delete A.pendingActions[msg.seq];
          if (A.pendingAction && A.pendingAction.seq === msg.seq)
            A.pendingAction = null;
          A.actionNote = {
            text: ACTION_NOTES[pending.action.kind] || "Confirmado.",
            kind: "confirmed", at: Date.now()
          };
        } else {
          pending.status = "failed";
          pending.reason = "rejected";
          pending.error = msg.error || "El anfitrión no lo aceptó.";
          A.pendingAction = pending;
          A.actionNote = { text: pending.error, kind: "failed",
                           at: Date.now() };
          toast(pending.error);
        }
        render();
      }
    } else if (msg.t === "lobby") {
      A.welcomed = true;
      A.hostLastSeen = Date.now();
      A.lobby = msg.lobby;
      if (msg.lobby && !msg.lobby.started) { A.view = null; A.screen = "lobby"; }
      else if (!A.view) A.screen = "lobby";
      render();
    } else if (msg.t === "view") {
      A.welcomed = true;
      A.hostLastSeen = Date.now();
      var prevKey = A.view ? [A.view.phase, A.view.stepRole || "",
        A.view.nightNumber, A.view.nightRound || ""].join("|") : "";
      A.view = msg.view;
      var nextKey = [msg.view.phase, msg.view.stepRole || "",
        msg.view.nightNumber, msg.view.nightRound || ""].join("|");
      if (prevKey && prevKey !== nextKey) A.actionNote = null;
      A.deadline = msg.view.deadline || 0;
      A.narrationHold = !!msg.view.narrationHold;
      A.phaseTotalMs = msg.view.phaseTotalMs || 0;
      A.paused = !!msg.view.paused;
      A.pausedRemainingMs = msg.view.pausedRemainingMs || 0;
      A.screen = "game";
      render();
    } else if (msg.t === "toast") {
      toast(msg.text);
    } else if (msg.t === "rejected") {
      var reason = msg.reason || "No se pudo entrar en la sala.";
      leaveRoom();
      toast(reason);
    }
  }

  function hostGone() {
    return A.role === "guest" && A.welcomed &&
      Date.now() - A.hostLastSeen > 14000;
  }

  /* ---------- Acciones desde la interfaz ---------- */

  var ACTION_NOTES = {
    ready: "Entendido. Esperando al resto del valle…",
    protect: "Protección enviada.",
    wolfVote: "Presa marcada. Confirma el ataque cuando estéis de acuerdo.",
    wolfConfirm: "Ataque confirmado.",
    seer: "Mirando…",
    seerDone: "A dormir. Guarda tu secreto.",
    witch: "Pociones decididas.",
    vote: "Voto marcado. Confírmalo cuando lo tengas claro.",
    voteConfirm: "Voto confirmado.",
    suspect: "Tu marca se ha movido.",
    debateReady: "Listo. Cuando estén todos, a votar.",
    accuse: "Acusación hecha.",
    gateReady: "Listo. Esperando al resto…",
    whisper: "Susurro enviado. Nadie sabrá que fuiste tú.",
    interrogationDone: "Defensa terminada.",
    lastWords: "Últimas palabras dichas.",
    hunter: "Disparo hecho.",
    nightMove: "Movimiento confirmado.",
    minigame: "Tarea terminada. Esperando al valle…",
    nightConfirm: "Confirmado.",
    witchDecision: "Decisión confirmada.",
    investigate: "Investigación hecha. Tu resultado es privado.",
    evidenceShow: "Prueba mostrada a todo el pueblo.",
    evidenceKeep: "Para el pueblo: sin prueba.",
    victimVote: "Presa marcada para la manada.",
    victimConfirm: "Elección confirmada.",
    evidenceContinue: "Siguiente turno de pruebas.",
    hunterPass: "Guardas tu bala."
  };
  /* Enviar una acción de invitado y esperar el acuse del
     anfitrión. Hasta que llega, la etiqueta dice «Enviando…»,
     nunca «confirmado». Si no llega en unos segundos, se marca
     como no llegada y la interfaz ofrece reintentarla (misma
     acción, mismo seq: el anfitrión no la aplica dos veces). */
  function sendGuestAction(pending) {
    pending.status = "sending";
    pending.reason = null;
    pending.error = null;
    A.pendingActions[pending.seq] = pending;
    A.pendingAction = pending;
    A.actionNote = { text: "Enviando…", kind: "sending",
                     at: Date.now() };
    if (pending.timer) clearTimeout(pending.timer);
    pending.timer = setTimeout(function () {
      if (A.pendingActions[pending.seq] !== pending ||
          pending.status !== "sending") return;
      pending.status = "failed";
      pending.reason = "timeout";
      pending.error = "No ha llegado al anfitrión.";
      A.pendingAction = pending;
      A.actionNote = { text: pending.error, kind: "failed",
                       at: Date.now() };
      render();
    }, ACK_TIMEOUT_MS);
    A.transport.sendToHost({ t: "action", seq: pending.seq,
                             action: pending.action });
    render();
  }

  function act(action) {
    if (A.paused && A.role === "host") {
      toast("La partida está en pausa.");
      return;
    }
    if (A.role === "host") {
      if (!A.game || !A.settings.hostPlays) return;
      var res = applyHostAction(A.playerId, action);
      if (!res.ok) { A.actionNote = null; toast(res.error); }
      else {
        /* En el dispositivo del anfitrión la aplicación es el
           acuse: solo ahora se dice confirmado. */
        if (ACTION_NOTES[action.kind])
          A.actionNote = { text: ACTION_NOTES[action.kind],
                           kind: "confirmed", at: Date.now() };
        render();
      }
    } else if (A.role === "guest" && A.transport) {
      A.ackSeq += 1;
      sendGuestAction({
        seq: A.guestBootId + "-" + A.ackSeq,
        action: action, status: "sending", timer: null
      });
    }
  }

  global.Lobo = global.Lobo || {};
  global.Lobo.app = {
    state: A,
    toast: toast,
    hostGone: hostGone,
    createRoom: function (name) { createRoom(name, false); },
    quickBots: function (name) { createRoom(name, true); },
    joinRoom: joinRoom,
    resume: function () {
      if (A.resumeSession) joinRoom(A.name, A.resumeSession.code);
    },
    resumeHost: resumeHost,
    discardHostResume: function () {
      clearHostSave();
      render();
    },
    retryAction: function () {
      var pending = A.pendingAction;
      if (pending && pending.status === "failed" &&
          A.role === "guest" && A.transport)
        sendGuestAction(pending);
    },
    dismissPending: function () {
      var pending = A.pendingAction;
      if (pending) {
        if (pending.timer) clearTimeout(pending.timer);
        delete A.pendingActions[pending.seq];
        A.pendingAction = null;
        A.actionNote = null;
        render();
      }
    },
    leaveRoom: leaveRoom,
    addBot: function () { addBot(false); },
    removeBot: function (botId) { removeBot(botId); },
    kickGuest: kickGuest,
    setHostPlays: function (value) {
      if (A.role !== "host" || A.game) return;
      if (value && !A.settings.hostPlays &&
          playingSeats().length >= config.MAX_PLAYERS) {
        toast("Ya hay " + config.MAX_PLAYERS +
          " jugadores; quita a alguien para jugar también.");
        render();
        return;
      }
      A.settings.hostPlays = !!value;
      broadcastLobby();
    },
    setVoice: function (value) {
      A.settings.voice = !!value;
      voice.setEnabled(value);
      /* Interruptor general: apagado = silencio total, también el
         ambiente. Encendido: el ambiente vuelve si estaba activo. */
      ambient.setAudible(!!value);
      if (value) syncAmbient();
      /* Sin narración que esperar, el reloj arranca y los bots
         vuelven a su ritmo. */
      if (A.game) scheduleBots();
      render();
    },
    setNarratorMode: function (value) {
      voice.setMode(value);
      if (A.settings.voice) voice.unlockAndTest();
      if (A.game) scheduleBots();
      render();
    },
    setAmbient: function (value) {
      A.settings.ambient = !!value;
      ambient.setEnabled(value);
      if (value && A.settings.voice) {
        ambient.unlock();
        syncAmbient();
        if (!A.game) ambient.start("night");
      }
      render();
    },
    setVoiceChoice: function (uri) {
      voice.setChoice(uri);
      if (A.settings.voice) voice.unlockAndTest();
      render();
    },
    setVoicePreset: function (id) {
      voice.setPreset(id);
      if (A.settings.voice) voice.unlockAndTest();
      render();
    },
    setDebate: function (seconds) {
      if (A.role !== "host" || A.game) return;
      var allowed = [60, 90, 120, 180, 240];
      var value = Number(seconds);
      A.settings.debateSeconds = allowed.indexOf(value) >= 0
        ? value : config.TIMERS.debateDefault;
      store(LS_DEBATE, String(A.settings.debateSeconds));
      broadcastLobby();
    },
    setValleVivo: function (value) {
      if (A.role !== "host" || A.game) return;
      A.settings.valleVivo = !!value;
      store(LS_VALLE, value ? "1" : "0");
      broadcastLobby();
    },
    setCluesEnabled: function (value) {
      if (A.role !== "host" || A.game || !A.settings.valleVivo) return;
      A.settings.cluesEnabled = !!value;
      store(LS_CLUES, value ? "1" : "0");
      broadcastLobby();
    },
    setIntroEnabled: function (value) {
      if (A.role !== "host" || A.game) return;
      A.settings.introEnabled = !!value;
      store(LS_INTRO, value ? "1" : "0");
      broadcastLobby();
    },
    setPace: function (value) {
      if (A.role !== "host" || A.game) return;
      A.settings.pace = config.PACES[value] ? value : "normal";
      store(LS_PACE, A.settings.pace);
      broadcastLobby();
    },
    startGame: function () {
      if (A.role !== "host") return;
      voice.prime();
      if (A.settings.voice && A.settings.ambient) ambient.unlock();
      startMatch();
      syncAmbient();
    },
    rematch: function () {
      if (A.role !== "host") return;
      voice.prime();
      if (A.settings.voice && A.settings.ambient) ambient.unlock();
      startMatch();
      syncAmbient();
    },
    backToLobby: function () {
      if (A.role !== "host") return;
      clearHeldSync();
      A.overStage = null;
      if (timers.overReveal) { clearTimeout(timers.overReveal); timers.overReveal = null; }
      voice.stop();
      A.game = null;
      A.view = null;
      A.screen = "lobby";
      syncAmbient();
      if (timers.phase) clearTimeout(timers.phase);
      if (timers.debateWarning) clearTimeout(timers.debateWarning);
      stopGate();
      deferredActions = [];
      A.narrationHold = false;
      A.pendingPhaseMs = 0;
      A.paused = false;
      A.pausedRemainingMs = 0;
      A.deadline = 0;
      clearBotTimers();
      broadcastLobby();
      /* Avisar a los invitados de que volvemos al lobby. */
      A.seats.forEach(function (s) {
        if (s.kind === "guest" && A.transport)
          A.transport.sendTo(s.id, { t: "lobby", lobby: A.lobby });
      });
    },
    /* Saltar la explicación: solo el anfitrión, corta la voz
       misteriosa y pasa directo al reparto. */
    skipIntro: function () {
      if (A.role !== "host" || !A.game ||
          A.game.phase !== "intro") return;
      A.paused = false;
      A.pausedRemainingMs = 0;
      clearHeldSync();
      voice.stop();
      deferredActions = [];
      if (timers.deferred) { clearTimeout(timers.deferred); timers.deferred = null; }
      var res = engine.timeoutPhase(A.game, Math.random, { force: true });
      afterTransition(res.events);
      scheduleBots();
    },
    forceAdvance: function () {
      if (A.role !== "host" || !A.game) return;
      /* Saltar corta el audio en curso al instante (no se encola
         tras él) y avanza de fase. Si estaba en pausa, se sale de
         la pausa sin reanudar el clip viejo. */
      A.paused = false;
      A.pausedRemainingMs = 0;
      clearHeldSync();
      voice.stop();
      deferredActions = [];
      if (timers.deferred) { clearTimeout(timers.deferred); timers.deferred = null; }
      var res = engine.timeoutPhase(A.game, Math.random, { force: true });
      afterTransition(res.events);
      scheduleBots();
    },
    pauseGame: function () {
      if (A.role !== "host" || !A.game || A.paused ||
          A.game.phase === "over") return;
      A.paused = true;
      A.pausedRemainingMs = A.narrationHold ? A.pendingPhaseMs
        : A.deadline ? Math.max(0, A.deadline - Date.now()) : 0;
      A.deadline = 0;
      if (timers.phase) clearTimeout(timers.phase);
      timers.phase = null;
      if (timers.debateWarning) clearTimeout(timers.debateWarning);
      timers.debateWarning = null;
      clearBotTimers();
      voice.pause();
      broadcastGame();
    },
    resumeGame: function () {
      if (A.role !== "host" || !A.game || !A.paused) return;
      A.paused = false;
      var remaining = A.pausedRemainingMs;
      A.pausedRemainingMs = 0;
      voice.resume();
      if (A.narrationHold) {
        /* La puerta sigue esperando a que acabe el clip reanudado. */
        gateCapAt = Date.now() + voice.estimatedRemainingMs() + 10000;
        if (!timers.gate) startNarrationGate();
        else if (!narrationBusy()) openGate();
      } else {
        A.deadline = remaining ? Date.now() + remaining : 0;
        schedulePhaseTimer(remaining);
        scheduleDebateWarning(remaining);
      }
      broadcastGame();
      scheduleBots();
      /* Acciones diferidas que sobrevivieron a una recarga. */
      if (deferredActions.length) watchDeferredActions();
    },
    addTime: function () {
      if (A.role !== "host" || !A.game || A.game.phase === "over") return;
      if (A.game.gate) return; /* esperando Listo: no hay reloj */
      if (A.narrationHold) {
        A.pendingPhaseMs += 30000;
        A.phaseTotalMs += 30000;
        if (A.paused) A.pausedRemainingMs = A.pendingPhaseMs;
      } else if (A.paused) {
        A.pausedRemainingMs += 30000;
        A.phaseTotalMs += 30000;
      } else if (A.deadline) {
        A.deadline += 30000;
        A.phaseTotalMs += 30000;
        var remaining = Math.max(0, A.deadline - Date.now());
        schedulePhaseTimer(remaining);
        scheduleDebateWarning(remaining);
      } else {
        return;
      }
      broadcastGame();
    },
    act: act,
    testVoice: function () {
      A.settings.voice = true;
      voice.setEnabled(true);
      ambient.setAudible(true);
      /* El mismo toque desbloquea voz y ambiente: se oye la muestra
         sobre el viento nocturno, que baja mientras habla. */
      if (A.settings.ambient) {
        ambient.unlock();
        syncAmbient();
        if (!A.game) ambient.start("night");
      }
      if (!voice.unlockAndTest())
        toast("Este navegador no puede reproducir la narración; los anuncios se verán en texto.");
      render();
    },
    testLastWords: function () {
      A.settings.voice = true;
      voice.setEnabled(true);
      ambient.setAudible(true);
      if (A.settings.ambient) {
        ambient.unlock();
        syncAmbient();
        if (!A.game) ambient.start("night");
      }
      if (!voice.unlockAndTestLastWords())
        toast("Este navegador no tiene voz del sistema para leer las últimas palabras escritas.");
      render();
    },
    repeatAnnouncement: function () {
      if (!voice.repeatLast()) toast("Todavía no hay anuncio que repetir.");
    }
  };
})(window);

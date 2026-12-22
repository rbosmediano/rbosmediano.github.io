/* Wolf Valley — motor de reglas (autoritativo en el anfitrión).
   Funciones puras sobre el estado: sin DOM, sin red, sin voz.
   Cada transición devuelve eventos públicos
   {type:"announce", text, cue, ...datos públicos}; el anfitrión los
   anuncia en voz alta (narration.js traduce cue a clips grabados) y
   en texto. La información privada nunca entra en un anuncio: vive
   solo en viewFor() de cada jugador. Cargable desde Node para tests.

   Modo principal «No todos duermen» (settings.valleVivo): noche
   simultánea camuflada en dos pasos con la misma carcasa —mapa
   (dormir en casa o ir a un lugar y hacer tu movimiento privado:
   la Bruja decide ahí si salvaría y la manada vota el sabotaje) y
   minijuego para todos (dormir, una de las cuatro tareas del lugar
   o caza del lobo; al completar el objetivo aparece «Tarea
   terminada» y, cuando todos lo tocan, amanece sin pantalla de
   espera)—. Los muertos no eligen lugar: esperan con la misma
   carcasa y duermen con la luna. Caza solo a quien esté en tu lugar y
   con dificultad según la situación (presa sola fácil; testigos y
   estilo brutal la endurecen), carrera de tareas cada noche (casi
   todos los no-lobos vivos tienen que completar su tarea en un
   lugar esa noche; si llegan al objetivo, el sabotaje intentado
   esa misma noche fracasa, y cada noche empieza de cero),
   testigos, identidad sellada, investigación
   diurna con ronda de pruebas por turnos y muerte cinematográfica
   con últimas palabras con poder. Dormir en casa es seguro para el
   pueblo: ningún lobo caza en casas y ningún lobo duerme en casa.
   Nadie sabe dónde está quién: solo el lobo, al entrar en su lugar,
   sabe quién está allí. De día: pruebas por turnos y una sola fase
   de sospechar y acusar (una marca por persona; con dos
   acusaciones, defensa sin tiempo), y votación de 20 segundos.
   Acusar y votar avanzan solos al acabarse el tiempo; la puerta
   «Listo» (state.gate) queda para las fases de lectura y solo
   incluye a los vivos: los muertos nunca dan el listo a nada.
   Los fantasmas predicen en secreto cada día quién es lobo (se ve
   al final si acertaron) y susurran una vez al día.
   Modo clásico: noche secuencial por roles, como siempre. */
(function (global) {
  "use strict";
  var config = (typeof module !== "undefined" && module.exports)
    ? require("./config.js")
    : global.Lobo.config;
  var ROLES = config.ROLES;

  /* ---------- Reglas puras ---------- */

  function compositionFor(n) {
    var c = config.COMPOSITIONS[n];
    return c ? JSON.parse(JSON.stringify(c)) : null;
  }

  function compositionList(n) {
    var c = compositionFor(n) || {};
    return Object.keys(c).map(function (role) {
      return { role: role, name: ROLES[role].name, count: c[role] };
    });
  }

  function compositionText(n) {
    return compositionList(n).map(function (e) {
      return e.count + " " + e.name + (e.count > 1 ? "s" : "");
    }).join(", ");
  }

  /* Recuento de votos {votante: objetivo}. */
  function tallyVotes(votes) {
    var counts = {};
    Object.keys(votes || {}).forEach(function (voter) {
      var target = votes[voter];
      if (target) counts[target] = (counts[target] || 0) + 1;
    });
    var top = [], best = 0;
    Object.keys(counts).forEach(function (id) {
      if (counts[id] > best) { best = counts[id]; top = [id]; }
      else if (counts[id] === best) top.push(id);
    });
    return { counts: counts, top: top, best: best, tie: top.length > 1 };
  }

  /* Ganador por mayoría con desempate determinista según el orden de
     `order` (documentado en config y en tests): estilo de caza,
     sabotaje y destino mayoritario de la manada. */
  function majorityChoice(votes, order) {
    var counts = {};
    (votes || []).forEach(function (v) {
      if (v) counts[v] = (counts[v] || 0) + 1;
    });
    var best = null, bestCount = 0;
    order.forEach(function (id) {
      if ((counts[id] || 0) > bestCount) {
        bestCount = counts[id];
        best = id;
      }
    });
    return best;
  }

  /* Mayoría con desempate aleatorio entre los más votados: para el
     sabotaje de la manada. Si cada lobo elige una cosa distinta,
     sale una al azar entre las elegidas. */
  function randomMajorityChoice(votes, order, rng) {
    rng = rng || Math.random;
    var counts = {};
    (votes || []).forEach(function (v) {
      if (v) counts[v] = (counts[v] || 0) + 1;
    });
    var best = 0;
    order.forEach(function (id) {
      if ((counts[id] || 0) > best) best = counts[id];
    });
    if (!best) return null;
    var top = order.filter(function (id) { return counts[id] === best; });
    return top[Math.floor(rng() * top.length)];
  }

  /* Resolución de la noche clásica. */
  function resolveNightDeaths(night) {
    var deaths = [], seen = {};
    function add(id, cause) {
      if (id && !seen[id]) { seen[id] = true; deaths.push({ id: id, cause: cause }); }
    }
    if (night.wolfVictim &&
        night.wolfVictim !== night.protectTarget &&
        !night.witchSaved) {
      add(night.wolfVictim, "lobos");
    }
    if (night.witchPoison) add(night.witchPoison, "veneno");
    return deaths;
  }

  function checkWinnerCounts(wolvesAlive, othersAlive) {
    if (wolvesAlive <= 0) return "pueblo";
    if (wolvesAlive >= othersAlive) return "lobos";
    return null;
  }

  /* ---------- Estado de partida ---------- */

  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function announce(state, events, text, cue, extra) {
    state.announcement = text;
    state.announcementId += 1;
    state.log.push(text);
    if (state.log.length > 60) state.log.shift();
    var event = { type: "announce", id: state.announcementId,
                  text: text, cue: cue || null };
    if (extra) Object.keys(extra).forEach(function (key) {
      event[key] = extra[key];
    });
    events.push(event);
  }

  function playerById(state, id) {
    for (var i = 0; i < state.players.length; i++)
      if (state.players[i].id === id) return state.players[i];
    return null;
  }
  function alivePlayers(state) {
    return state.players.filter(function (p) { return p.alive; });
  }
  function aliveWolves(state) {
    return state.players.filter(function (p) { return p.alive && p.role === "lobo"; });
  }
  function aliveNonWolves(state) {
    return state.players.filter(function (p) {
      return p.alive && p.role !== "lobo";
    }).length;
  }
  function checkWinner(state) {
    var wolves = aliveWolves(state).length;
    var others = alivePlayers(state).length - wolves;
    return checkWinnerCounts(wolves, others);
  }
  function valle(state) { return state.settings.valleVivo; }
  function placeMeta(id) {
    return config.PLACES.filter(function (p) { return p.id === id; })[0] || null;
  }
  function placeName(id) {
    var p = placeMeta(id);
    return p ? p.name : id;
  }
  function zoneName(id) {
    var z = config.ZONES.filter(function (x) { return x.id === id; })[0];
    return z ? z.name : placeName(id);
  }
  function sabotageMeta(id) {
    return config.SABOTAGES.filter(function (s) { return s.id === id; })[0] || null;
  }

  /* Sospechar es solo señalar a quién crees lobo: cada vivo tiene
     UNA marca y en cada tarjeta se ve cuántas personas sospechan
     de ella. No hay fichas extra ni puntos ocultos. */
  function suspicionCounts(state) {
    var counts = {};
    Object.keys(state.suspicions).forEach(function (voter) {
      var target = state.suspicions[voter];
      if (target) counts[target] = (counts[target] || 0) + 1;
    });
    return counts;
  }
  function cursedToday(state, playerId) {
    return state.cursed[playerId] === state.nightNumber;
  }
  function blessedToday(state, playerId) {
    return state.blessed[playerId] === state.nightNumber;
  }

  function createMatch(seats, settings, rng) {
    rng = rng || Math.random;
    var comp = compositionFor(seats.length);
    if (!comp) return null;
    var rolePool = [];
    Object.keys(comp).forEach(function (role) {
      for (var i = 0; i < comp[role]; i++) rolePool.push(role);
    });
    rolePool = shuffle(rolePool, rng);
    /* Casas equilibradas: zona clásica y lugar público del mapa. */
    var zonePool = [], homePool = [];
    while (zonePool.length < seats.length)
      config.ZONES.forEach(function (z) { zonePool.push(z.id); });
    while (homePool.length < seats.length)
      config.PUBLIC_PLACES.forEach(function (p) { homePool.push(p.id); });
    zonePool = shuffle(zonePool.slice(0, seats.length), rng);
    homePool = shuffle(homePool.slice(0, seats.length), rng);
    var paceId = settings && config.PACES[settings.pace]
      ? settings.pace : "normal";
    var nonWolves = seats.length - (comp.lobo || 0);
    var state = {
      phase: "reveal",
      /* reveal|countdown|night|dawn|cinematic|lastwords|revealcard|
         investigate|resultado|pruebas|debate|acusacion|
         interrogation|vote|runoff|verdict|hunter|over */
      nightNumber: 1,
      players: seats.map(function (seat, i) {
        return {
          id: seat.id, name: seat.name, isBot: !!seat.isBot,
          connected: seat.connected !== false,
          role: rolePool[i], alive: true,
          zone: zonePool[i], home: homePool[i],
          sealed: false, silenced: false,
          potions: { life: true, death: true },
          protectorLast: null,
          protectorLastPerson: null, protectorLastPlace: null,
          protectorUses: 0,
          lastTaskKind: null,
          seerHistory: []
        };
      }),
      ready: {},
      steps: [], stepIndex: 0,
      night: null,
      votes: {}, voteConfirmed: {}, runoffCandidates: null,
      deathsLast: [], hunterQueue: [], afterHunter: null,
      deathQueue: [], deathCurrent: null, afterDeaths: null,
      winner: null,
      /* Secretos en el mapa */
      /* Carrera de tareas de cada noche: goal es el objetivo de
         esta noche (casi todos los no-lobos vivos) y progress las
         tareas completadas la última noche resuelta (0 antes de la
         primera y al caer cada noche: nunca se acumula).
         lastNight es la última noche ya contada;
         lastCompletedNight, la última en que se llegó al objetivo,
         y lastBlockedNight, la última en que eso hizo fracasar el
         sabotaje intentado. */
      tasks: { progress: 0, goal: config.taskGoalFor(nonWolves),
               lastNight: 0, lastCompletedNight: 0,
               lastBlockedNight: 0, blockedCount: 0 },
      /* today: sabotaje que se aplica hoy. blocked: sabotaje
         intentado anoche que fracasó por las tareas. */
      sabotage: { today: null, blocked: null },
      huntInfo: null,        /* caza de anoche, para investigar */
      evidence: {},          /* jugador -> cartas de prueba privadas */
      evidenceSeq: 0,
      presented: null,       /* última prueba presentada (pública) */
      presentedSeq: 0,
      presentedByDay: {},    /* jugador -> día en que mostró prueba */
      evidenceRound: null,   /* ronda de pruebas por turnos */
      cursed: {},            /* jugador -> día en que no puede acusar */
      blessed: {},           /* jugador -> día en que no puede ser acusado */
      finalAccusation: null, /* {targetId, byName, day} de últimas palabras */
      investigation: null,   /* {choices, confirmed, day} */
      autopsyCounts: {},     /* muerto sellado -> autopsias */
      suspicions: {},        /* jugador -> única persona de la que sospecha */
      debateReady: {},
      accusations: {},       /* jugador -> acusado formal o null */
      accusationConfirmed: {},
      gate: null,            /* puerta Listo: {phase, ready, required} */
      gateSeq: 0,
      interrogationId: null,
      whispersUsed: {},
      whisperInbox: {},
      predictions: {},      /* fantasma -> [{day, targetId}] en secreto */
      lastWordsId: null, lastWords: null,
      announcement: "", announcementId: 0, log: [],
      settings: {
        debateSeconds: (settings && settings.debateSeconds) || config.TIMERS.debateDefault,
        valleVivo: !settings || settings.valleVivo !== false,
        pace: paceId
      }
    };
    var events = [];
    /* Sin nombrar roles ni casas aquí: en el reparto cada carta
       está boca abajo y solo se abre mientras su dueño la
       mantiene. El reparto de roles ya se vio en el lobby. */
    announce(state, events,
      "La partida comienza en Wolf Valley. Sois " + seats.length +
      " jugadores. Mantened el dedo sobre vuestra carta para verla; " +
      "al soltar se tapa. Después, tocad «Entendido». Sin prisa.",
      "start");
    return { state: state, events: events };
  }

  function currentStepRole(state) {
    return state.phase === "night" && !valle(state)
      ? (state.steps[state.stepIndex] || null) : null;
  }

  function startCountdown(state, events) {
    state.phase = "countdown";
    announce(state, events,
      valle(state)
        ? "Todos listos. Que nadie hable… La noche cae en tres… dos… uno…"
        : "Todos listos. Cerrad los ojos… La noche cae en tres… dos… uno…",
      "countdown");
  }

  function startNight(state, events, prefix) {
    state.phase = "night";
    state.votes = {};
    state.voteConfirmed = {};
    state.runoffCandidates = null;
    state.suspicions = {};
    state.debateReady = {};
    state.accusations = {};
    state.accusationConfirmed = {};
    state.gate = null;
    state.interrogationId = null;
    state.whisperInbox = {};
    state.presented = null;
    state.evidenceRound = null;
    state.evidence = {};
    state.investigation = null;
    state.huntInfo = null;
    state.sabotage.today = null;
    state.sabotage.blocked = null;
    /* Carrera nueva: el progreso de anoche no se guarda y el
       objetivo se recalcula con los no-lobos vivos de esta noche. */
    state.tasks.progress = 0;
    state.tasks.goal = config.taskGoalFor(aliveNonWolves(state));
    state.night = {
      protectTarget: null, protectPlace: null,
      wolfVotes: {}, wolfConfirmed: {}, wolfVictim: null,
      huntStyle: null, fakeZone: null,
      seerTarget: null, seerType: null, seerResult: null,
      seerDone: false,
      witchSaved: false, witchPoison: null, acted: {}
    };
    if (valle(state)) {
      /* Noche simultánea y camuflada: todos eligen destino y hacen
         su movimiento a la vez en dos rondas, con la misma pantalla.
         Nadie despierta ni duerme por turnos, y ningún rol se
         anuncia. */
      state.steps = [];
      state.stepIndex = 0;
      state.night.round = 1; /* 1 mapa · 2 minijuego */
      state.night.destinations = {};
      state.night.choices = {};
      state.night.options = {};
      state.night.confirmed = {};
      state.night.minigames = {};   /* jugador -> resultado del minijuego */
      state.night.gameCapReached = false; /* tope de seguridad alcanzado */
      state.night.huntAttempts = []; /* intentos de caza de los lobos */
      state.night.confirmedGame = {};
      state.night.sabotageVotes = {};
      state.night.taskKinds = {}; /* jugador -> minijuego asignado */
      state.night.witchSaveDecision = false;
      /* Los muertos no eligen dónde ir ni dan el listo a nada:
         quedan confirmados desde el principio y la noche nunca
         les espera. Su pantalla es su predicción secreta. */
      state.players.forEach(function (p) {
        if (!p.alive) {
          state.night.destinations[p.id] = "casa";
          state.night.options[p.id] = "espera";
          state.night.confirmed[p.id] = true;
        }
      });
      announce(state, events,
        (prefix || "") + "La noche " + state.nightNumber +
        " cae sobre Wolf Valley. No todos duermen… " +
        "Elegid dónde iréis... " +
        "¿O... os quedaréis en casa... a salvo?",
        "night", { nightNumber: state.nightNumber, simultaneous: true });
      return;
    }
    state.steps = config.NIGHT_ORDER.filter(function (role) {
      return state.players.some(function (p) {
        if (!p.alive || p.role !== role) return false;
        if (role === "bruja" && !p.potions.life && !p.potions.death) return false;
        return true;
      });
    });
    state.stepIndex = 0;
    announce(state, events,
      (prefix || "") + "La noche " + state.nightNumber +
      " cae sobre Wolf Valley. El pueblo duerme… pero no todos.",
      "night", { nightNumber: state.nightNumber });
    if (state.steps.length) {
      announce(state, events, ROLES[state.steps[0]].wake,
        "wake", { role: state.steps[0] });
    }
  }

  /* Sin enfriamiento: la manada puede intentar sabotear cada
     noche. Lo que lo frena no es un reloj, es la carrera de
     tareas de esa misma noche (resolveSimultaneousNight). */
  function sabotageAvailable(state) {
    return valle(state) && aliveWolves(state).length > 0;
  }

  /* Quién está en un lugar esta noche (destinos ya cerrados). */
  function atPlace(state, place) {
    return state.players.filter(function (p) {
      return p.alive && (state.night.destinations[p.id] || "casa") === place;
    });
  }
  /* Presas posibles de un lobo: solo quien esté en su mismo lugar
     público. En casa no se caza: dormir es seguro. */
  function huntTargetsFor(state, wolf) {
    var dest = state.night.destinations[wolf.id] || "casa";
    if (dest === "casa") return [];
    return atPlace(state, dest).filter(function (p) {
      return p.role !== "lobo";
    });
  }
  /* Testigos de una caza: quien no es lobo, está en el lugar y no
     es la presa. Si la presa está sola con el lobo, cero. Es el
     dato que endurece la caza (config.huntDifficulty). */
  function huntWitnessesFor(state, wolf, targetId) {
    return huntTargetsFor(state, wolf).filter(function (p) {
      return p.id !== targetId;
    }).length;
  }
  /* Dificultad situacional de cazar a esa presa con ese estilo:
     misma cuenta para el minijuego humano, el bot y la frase
     privada del lobo. */
  function huntDifficultyFor(state, wolf, targetId, style) {
    return config.huntDifficulty(
      huntWitnessesFor(state, wolf, targetId), style);
  }

  /* Cuatro minijuegos por lugar. A cada persona se le asigna uno
     al cerrar destinos y, si vuelve al mismo lugar, nunca el que
     hizo la noche anterior cuando hay alternativa. */
  function taskKindFor(placeId, nightNumber, lastKind, rng) {
    var place = placeMeta(placeId);
    if (!place || !place.tasks || !place.tasks.length) return "dormir";
    if (place.tasks.length === 1) return place.tasks[0].id;
    var candidates = place.tasks.filter(function (task) {
      return task.id !== lastKind;
    });
    if (!candidates.length) candidates = place.tasks;
    if (rng) return candidates[Math.floor(rng() * candidates.length)].id;
    var idx = config.PUBLIC_PLACES.map(function (p) { return p.id; })
      .indexOf(placeId);
    return candidates[(nightNumber + Math.max(0, idx)) %
      candidates.length].id;
  }
  function taskNameFor(kind) {
    for (var i = 0; i < config.PLACES.length; i++) {
      var tasks = config.PLACES[i].tasks || [];
      for (var j = 0; j < tasks.length; j++)
        if (tasks[j].id === kind) return tasks[j].name;
    }
    return "Tarea";
  }

  var NIGHT_DEFAULTS = {
    lobo: "sigilosa", vidente: "identidad", protector: "persona",
    bruja: "guardar", fantasma: "espera"
  };
  function nightDefaultOption(player) {
    if (!player.alive) return NIGHT_DEFAULTS.fantasma;
    return NIGHT_DEFAULTS[player.role] || null;
  }

  /* Paso 2, el minijuego: destinos cerrados. Quien no eligió duerme
     en casa, salvo los lobos: un lobo que no eligió sale a un lugar
     del valle, porque los lobos no duermen en casa. Todos juegan a
     la vez: dormir, la tarea de su lugar o, si es lobo y hay presa
     en su lugar, la caza. Cada objetivo se completa en unos
     15-25 s; al completarlo aparece «Tarea terminada» y, cuando
     todos lo han tocado, la noche sigue al instante. El reloj solo
     es un tope de seguridad para que nadie bloquee la noche. */
  function startGameRound(state, events, rng) {
    rng = rng || Math.random;
    var night = state.night;
    night.round = 2;
    night.gameCapReached = false;
    state.players.forEach(function (p) {
      if (!p.alive) {
        night.destinations[p.id] = "casa";
        night.options[p.id] = "espera";
        /* Sin listo: su minijuego tranquilo es opcional y la
           noche no le espera. */
        night.confirmedGame[p.id] = true;
        night.minigames[p.id] = { kind: "dormir", place: "casa",
          success: false, score: 0, ghost: true };
      } else if (!night.destinations[p.id] ||
          (p.role === "lobo" && night.destinations[p.id] === "casa")) {
        night.destinations[p.id] = p.role === "lobo"
          ? config.PUBLIC_PLACES[
              Math.floor(rng() * config.PUBLIC_PLACES.length)].id
          : "casa";
      }
      if (!night.options[p.id]) {
        var def = nightDefaultOption(p);
        if (def) night.options[p.id] = def;
      }
      var dest = night.destinations[p.id] || "casa";
      night.taskKinds[p.id] = dest === "casa" ? "dormir"
        : taskKindFor(dest, state.nightNumber, p.lastTaskKind, rng);
      if (dest !== "casa") p.lastTaskKind = night.taskKinds[p.id];
    });
    announce(state, events,
      "Moveos en silencio. Nadie debe saber dónde vais. " +
      "Completad vuestra tarea y tocad «Tarea terminada».",
      "night-game");
  }

  /* Cierre del minijuego: se resuelve la caza (máximo una muerte
     de lobo por noche; los demás ataques dejan testigo) y amanece
     enseguida. No hay pantalla de espera entre la tarea y el alba. */
  function closeNightGames(state, events, rng) {
    var night = state.night;
    /* Quien no tocó «Tarea terminada» (tope + gracia agotados, o el
       anfitrión forzó el avance) queda como no completado: nadie
       bloquea la noche. Un lobo con presa marcada cuenta como caza
       fallida, igual que abajo. */
    state.players.forEach(function (p) {
      if (night.confirmedGame[p.id]) return;
      var dest = night.destinations[p.id] || "casa";
      var markedPrey = p.alive && p.role === "lobo" &&
        night.wolfVotes[p.id] &&
        huntTargetsFor(state, p).some(function (q) {
          return q.id === night.wolfVotes[p.id];
        });
      if (!night.minigames[p.id]) {
        night.minigames[p.id] = {
          kind: markedPrey ? "caza" : dest === "casa" ? "dormir" : "tarea",
          place: dest, success: false, score: 0, unfinished: true
        };
      }
      night.confirmedGame[p.id] = true;
    });
    /* Lobo que marcó presa pero no terminó su minijuego de caza:
       el ataque se queda a medias y deja pistas. */
    aliveWolves(state).forEach(function (w) {
      var targetId = night.wolfVotes[w.id];
      if (!targetId) return;
      var attempted = night.huntAttempts.some(function (a) {
        return a.wolfId === w.id;
      });
      if (attempted) return;
      var pool = huntTargetsFor(state, w);
      if (!pool.some(function (p) { return p.id === targetId; })) return;
      night.huntAttempts.push({
        wolfId: w.id, place: night.destinations[w.id],
        targetId: targetId,
        style: night.options[w.id] || "sigilosa",
        success: false, incomplete: true
      });
    });
    var successes = night.huntAttempts.filter(function (a) {
      return a.success;
    });
    var chosen = successes.length
      ? successes[Math.floor(rng() * successes.length)] : null;
    night.huntChosen = chosen;
    night.wolfVictim = chosen ? chosen.targetId : null;
    night.huntStyle = chosen ? chosen.style
      : (night.huntAttempts[0] ? night.huntAttempts[0].style : null);
    if (night.huntStyle === "enganosa") {
      /* Prueba falsa hacia el destino mayoritario de la manada
         (casa propia cuenta como la zona de ese lobo). */
      var wolves = aliveWolves(state);
      night.fakeZone = majorityChoice(
        wolves.map(function (w) {
          var d = night.destinations[w.id] || "casa";
          return d === "casa" ? w.home : d;
        }),
        config.PUBLIC_PLACES.map(function (p) { return p.id; }));
    }
    var seer = state.players.filter(function (p) {
      return p.alive && p.role === "vidente";
    })[0];
    if (seer && night.choices[seer.id]) {
      var target = playerById(state, night.choices[seer.id]);
      night.seerTarget = target.id;
      night.seerType = night.options[seer.id] === "rastro"
        ? "rastro" : "identidad";
      night.seerResult = night.seerType === "rastro"
        ? (night.destinations[target.id] || "casa")
        : target.role === "lobo";
      seer.seerHistory.push({
        night: state.nightNumber, targetId: target.id,
        targetName: target.name, type: night.seerType,
        isWolf: night.seerType === "identidad" ? night.seerResult : null,
        place: night.seerType === "rastro" ? night.seerResult : null
      });
    }
    resolveSimultaneousNight(state, events, rng);
  }

  function addEvidence(state, playerId, card) {
    state.evidenceSeq += 1;
    card.id = "ev" + state.evidenceSeq;
    card.day = state.nightNumber;
    card.presented = false;
    if (!state.evidence[playerId]) state.evidence[playerId] = [];
    state.evidence[playerId].push(card);
    return card;
  }

  /* Resolución de la noche del mapa: protección, caza con estilo,
     salvación, veneno, tareas, sabotaje y testigos. */
  function resolveSimultaneousNight(state, events, rng) {
    var night = state.night;
    state.players.forEach(function (p) {
      if (!night.destinations[p.id]) night.destinations[p.id] = "casa";
    });
    var protector = state.players.filter(function (p) {
      return p.alive && p.role === "protector";
    })[0];
    night.protectTarget = null;
    night.protectPlace = null; /* ya no se protegen lugares */
    if (protector) {
      /* Solo personas (él incluido) y máximo 3 en la partida.
         Guardarse una noche no gasta protección y rompe la
         racha de «misma persona dos noches seguidas». */
      var chosen = night.choices[protector.id] || null;
      if (chosen && protector.protectorUses < config.PROTECTOR_MAX_USES) {
        night.protectTarget = chosen;
        protector.protectorUses += 1;
      }
      protector.protectorLastPerson = night.protectTarget;
      protector.protectorLast = night.protectTarget;
      protector.protectorLastPlace = null;
    }
    /* Caza de la manada: si al menos un lobo caza bien, muere una
       presa (máximo una). Que otro falle no cancela la buena caza,
       y si la presa elegida estaba protegida pero otra caza
       acertó, cae la otra. */
    var successes = (night.huntAttempts || []).filter(function (a) {
      return a.success;
    });
    if (successes.length) {
      var unprotected = successes.filter(function (a) {
        return a.targetId !== night.protectTarget;
      });
      var pool = unprotected.length ? unprotected : successes;
      night.huntChosen = pool[Math.floor(rng() * pool.length)];
      night.wolfVictim = night.huntChosen.targetId;
      night.huntStyle = night.huntChosen.style;
      if (night.huntStyle === "enganosa") {
        night.fakeZone = majorityChoice(
          aliveWolves(state).map(function (w) {
            var d = night.destinations[w.id] || "casa";
            return d === "casa" ? w.home : d;
          }),
          config.PUBLIC_PLACES.map(function (x) { return x.id; }));
      }
    }
    var witch = state.players.filter(function (p) {
      return p.alive && p.role === "bruja";
    })[0];
    night.witchSaved = false;
    night.witchPoison = null;
    if (witch) {
      if (night.witchSaveDecision && witch.potions.life && night.wolfVictim) {
        witch.potions.life = false;
        night.witchSaved = true;
      }
      /* El veneno preparado en Medianoche se usa esta noche. */
      var prepared = night.options[witch.id] === "veneno"
        ? (night.choices[witch.id] || null) : null;
      if (prepared && witch.potions.death) {
        witch.potions.death = false;
        night.witchPoison = prepared;
      }
    }
    /* Carrera de esta noche. Primero se cuentan solo las tareas
       de esta noche: cada tarea completada en un lugar por un
       no-lobo vivo suma 1. Dormir en casa, dejarla a medias o
       fallarla suma 0; el lobo que finge tarea suma 0. Los muertos
       no salen ni suman. Quien muere esta noche cuenta como vivo,
       porque hizo su tarea antes de caer. Nada se acumula de noches
       anteriores: progress se sustituye, no se suma. */
    var tonightDone = 0;
    state.players.forEach(function (p) {
      if (p.role === "lobo") return;
      var dest = night.destinations[p.id];
      if (dest === "casa") return;
      var game = night.minigames[p.id];
      if (!game || game.kind !== "tarea" || !game.success) return;
      if (p.alive) tonightDone += 1;
    });
    state.tasks.progress = tonightDone;
    state.tasks.lastNight = state.nightNumber;
    var goalReached = tonightDone >= state.tasks.goal;
    if (goalReached)
      state.tasks.lastCompletedNight = state.nightNumber;
    /* Sabotaje de la manada, votado en Medianoche: si el pueblo
       llegó al objetivo esta noche, el sabotaje intentado fracasa
       y no se aplica su efecto; si no llegó, se aplica como
       siempre. Sin intento no hay nada que frenar. */
    state.sabotage.today = null;
    state.sabotage.blocked = null;
    if (sabotageAvailable(state)) {
      /* Cada lobo ve lo que eligen los demás; si no hay mayoría,
         sale uno al azar entre los elegidos. */
      var sabotage = randomMajorityChoice(
        aliveWolves(state).map(function (w) { return night.sabotageVotes[w.id]; }),
        config.SABOTAGES.map(function (s) { return s.id; }), rng);
      if (sabotage && goalReached) {
        state.sabotage.blocked = sabotage;
        state.tasks.lastBlockedNight = state.nightNumber;
        state.tasks.blockedCount += 1;
      } else if (sabotage) {
        state.sabotage.today = sabotage;
      }
    }
    resolveNight(state, events, rng);
  }

  function maybeAdvanceNight(state, events, rng) {
    var night = state.night;
    /* En cuanto todos confirman, se sigue al instante: del mapa al
       minijuego y del minijuego directo al amanecer. */
    var confirmed = night.round === 1 ? night.confirmed
      : night.confirmedGame;
    if (!state.players.every(function (p) { return confirmed[p.id]; }))
      return false;
    if (night.round === 1) startGameRound(state, events, rng);
    else closeNightGames(state, events, rng);
    return true;
  }

  function advanceStep(state, events, rng) {
    var role = currentStepRole(state);
    if (role) announce(state, events, ROLES[role].sleep,
      "sleep", { role: role });
    state.stepIndex += 1;
    if (state.stepIndex < state.steps.length) {
      announce(state, events, ROLES[state.steps[state.stepIndex]].wake,
        "wake", { role: state.steps[state.stepIndex] });
    } else {
      resolveNight(state, events, rng);
    }
  }

  function killPlayers(state, deaths) {
    state.deathsLast = deaths.map(function (d) {
      var p = playerById(state, d.id);
      p.alive = false;
      return { id: p.id, name: p.name, role: p.role, cause: d.cause,
               sealed: !!p.sealed };
    });
    state.hunterQueue = state.deathsLast
      .filter(function (d) { return d.role === "cazador"; })
      .map(function (d) { return d.id; });
  }

  /* Amanecer. En el mapa: identidad sellada, sabotaje, testigo y
     tareas del pueblo; luego la secuencia cinematográfica. */
  function resolveNight(state, events, rng) {
    var night = state.night;
    var deaths = [];
    if (!valle(state)) {
      deaths = resolveNightDeaths(night);
      killPlayers(state, deaths);
      state.phase = "dawn";
      state.afterHunter = "debate";
      var classicText = deaths.length
        ? "Amanece en el valle. Ha muerto " + state.deathsLast.map(function (d) {
            return d.name + ". Y era " + ROLES[d.role].name;
          }).join("; y también ha muerto ") + "."
        : "Amanece en el valle. Y esta vez… nadie ha muerto. El pueblo respira.";
      announce(state, events, classicText, "dawn",
        { deaths: state.deathsLast.length });
      /* Sin muertes no hay temporizador: solo «Listo». Con muerte,
         el nombre se anuncia en grande y sigue solo tras su barra. */
      if (!deaths.length) openGate(state, aliveIds(state), {});
      return;
    }

    /* La identidad sellada de noches anteriores se abre al amanecer
       siguiente. */
    var unsealed = [];
    state.players.forEach(function (p) {
      if (!p.alive && p.sealed) {
        p.sealed = false;
        unsealed.push(p);
      }
    });

    var victim = night.wolfVictim ? playerById(state, night.wolfVictim) : null;
    var victimPlace = victim ? (night.destinations[victim.id] || "casa") : null;
    var attackBlocked = !!victim && (night.witchSaved ||
      night.protectTarget === victim.id);
    var seen = {};
    function addDeath(id, cause) {
      if (id && !seen[id]) { seen[id] = true; deaths.push({ id: id, cause: cause }); }
    }
    if (victim && !attackBlocked) addDeath(victim.id, "lobos");
    if (night.witchPoison) addDeath(night.witchPoison, "veneno");

    var wolfKill = deaths.some(function (d) { return d.cause === "lobos"; });
    /* Solo hay «casi ataque» si nadie cayó por los lobos: si un
       lobo cazó bien y otro falló, muere la presa y no se anuncia
       ningún fallo. La segunda caza acertada tampoco se anuncia
       (solo cae una presa por noche), pero deja testigos. */
    var attempts = night.huntAttempts || [];
    var failedAttempts = attempts.filter(function (a) { return !a.success; });
    var almostAttack = !wolfKill &&
      (failedAttempts.length > 0 || attackBlocked);
    var mainAttempt = night.huntChosen || attempts[0] || null;
    var culprit = mainAttempt
      ? playerById(state, mainAttempt.wolfId) : null;
    /* Testigos: quien estaba en el lugar del ataque y sigue vivo.
       Si la presa sobrevive, ella también recibe su pista. */
    var witnessSet = {};
    attempts.forEach(function (a) {
      atPlace(state, a.place).forEach(function (p) {
        if (p.role === "lobo") return;
        if (deaths.some(function (d) { return d.id === p.id; })) return;
        witnessSet[p.id] = true;
      });
    });
    var witnesses = Object.keys(witnessSet);
    var huntPlace = mainAttempt ? mainAttempt.place
      : (night.witchPoison
          ? (night.destinations[night.witchPoison] || "casa") : null);
    state.huntInfo = (deaths.length || attempts.length) ? {
      day: state.nightNumber,
      victimId: wolfKill ? victim.id : null,
      preyId: mainAttempt ? mainAttempt.targetId : null,
      poisonVictimId: night.witchPoison || null,
      place: huntPlace,
      style: mainAttempt ? mainAttempt.style : null,
      fakeZone: night.fakeZone || null,
      wolfZone: culprit ? culprit.home : null,
      witnesses: witnesses,
      failed: failedAttempts.length > 0 && !wolfKill,
      almostAttack: almostAttack,
      blocked: attackBlocked
    } : null;

    deaths.forEach(function (d) {
      var p = playerById(state, d.id);
      p.sealed = true;
      if (d.cause === "lobos" && night.huntStyle === "brutal")
        p.silenced = true;
    });
    killPlayers(state, deaths);
    state.hunterQueue = [];

    /* Cartas privadas del amanecer: testigos y presa superviviente.
       La fuerza de la pista depende del estilo:
       brutal señala la zona, engañosa planta un rastro falso y
       sigilosa solo deja una sombra entre dos zonas. */
    if (state.huntInfo && attempts.length) {
      witnesses.forEach(function (witnessId) {
        var style = state.huntInfo.style;
        if (style === "brutal") {
          addEvidence(state, witnessId, {
            type: "testigo", icon: "huella", title: "Barro en las botas",
            text: "Barro fresco de " + placeName(state.huntInfo.place) +
              " en unas botas que huían hacia las casas de " +
              placeName(state.huntInfo.wolfZone) +
              ". El lobo vive junto a " +
              placeName(state.huntInfo.wolfZone) + ".",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "zonePlus", zone: state.huntInfo.wolfZone, points: 1 }
          });
        } else if (style === "enganosa" && state.huntInfo.fakeZone) {
          var others = config.PUBLIC_PLACES.map(function (p) { return p.id; })
            .filter(function (id) {
              return id !== state.huntInfo.wolfZone &&
                id !== state.huntInfo.fakeZone;
            });
          var decoy = others[Math.floor(rng() * others.length)];
          var candidates = shuffle([state.huntInfo.wolfZone, decoy], rng);
          addEvidence(state, witnessId, {
            type: "testigo", icon: "huella", title: "Rastro falso",
            text: "Viste plantar barro de " +
              placeName(state.huntInfo.fakeZone) +
              " para despistar. La huida real iba hacia " +
              placeName(candidates[0]) + " o " + placeName(candidates[1]) +
              ": el lobo vive junto a una de esas dos zonas.",
            effectText: "Si la muestras, todos sabrán que " +
              placeName(state.huntInfo.fakeZone) + " era el despiste.",
            effect: { kind: "zoneMinus", zone: state.huntInfo.fakeZone, points: 1 }
          });
        } else {
          var pool = config.PUBLIC_PLACES.map(function (p) { return p.id; })
            .filter(function (id) { return id !== state.huntInfo.wolfZone; });
          var shadow = pool[Math.floor(rng() * pool.length)];
          var pair = shuffle([state.huntInfo.wolfZone, shadow], rng);
          addEvidence(state, witnessId, {
            type: "testigo", icon: "eyeOff", title: "Una sombra",
            text: "Una sombra salió de " + placeName(state.huntInfo.place) +
              " hacia las casas de " + placeName(pair[0]) + " o de " +
              placeName(pair[1]) + ". El lobo vive junto a " +
              placeName(pair[0]) + " o junto a " + placeName(pair[1]) + ".",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "zonesPlus", zones: pair, points: 1 }
          });
        }
      });
    }
    /* Resultado de la carrera de anoche, ya resuelto en
       resolveSimultaneousNight: objetivo alcanzado y, si la
       manada lo intentó, sabotaje fracasado. El progreso y el
       objetivo se quedan como quedaron anoche para poder leerlos
       al amanecer y durante el día; al caer la próxima noche
       vuelven a cero con el objetivo recalculado (startNight).
       La identidad sellada no se abre por tareas: solo por
       autopsia o al amanecer siguiente. */
    var tasksDoneNow =
      state.tasks.lastCompletedNight === state.nightNumber;
    var sabotageBlockedNow =
      state.tasks.lastBlockedNight === state.nightNumber &&
      !!state.sabotage.blocked;

    state.phase = "dawn";
    /* Se investiga si hubo muerte o si una caza falló y dejó
       pistas en el lugar. */
    state.afterDeaths = (deaths.length ||
      (state.huntInfo && state.huntInfo.failed))
      ? "investigate" : "debate";
    state.deathQueue = deaths.map(function (d) {
      var p = playerById(state, d.id);
      return { id: d.id, cause: d.cause, sealed: p.sealed,
               silenced: !!p.silenced, hunterPending: false,
               shotDone: false };
    });
    var extra = { deaths: deaths.length };
    var text = "Amanece en el valle.";
    if (unsealed.length) {
      text += " La identidad sellada se abre: " + unsealed.map(function (p) {
        return p.name + " era " + ROLES[p.role].name;
      }).join("; ") + ".";
    }
    if (unsealed.length) extra.unsealed = true;
    if (!deaths.length) {
      text += almostAttack
        ? " Todos han despertado."
        : " Todos han despertado. Esta noche… el pueblo ha tenido suerte.";
    } else {
      text += " Alguien no ha despertado: " + state.deathsLast.map(function (d) {
        return d.name;
      }).join(" y ") +
        ". Identidad sellada: se sabrá con 2 autopsias o mañana al amanecer.";
      if (state.huntInfo && state.huntInfo.place !== "casa")
        text += " El cuerpo estaba en " + placeName(state.huntInfo.place) + ".";
    }
    if (almostAttack) {
      extra.almostAttack = true;
      /* Sin nombre ni lugar: nadie sabe quién fue atacado. Solo
         quedan pistas para investigar. */
      text += attackBlocked && !failedAttempts.length
        ? " Hubo un ataque, pero alguien lo impidió. El lobo… falló."
        : " Alguien casi fue atacado esta noche. El lobo… falló." +
          " Quedan pistas para investigar.";
    }
    if (state.sabotage.today) {
      extra.sabotage = state.sabotage.today;
      var sab = sabotageMeta(state.sabotage.today);
      text += " Sabotaje: " + sab.name + ". " + sab.desc;
    }
    if (witnesses.length) {
      extra.witness = true;
      text += " Alguien vio algo en la oscuridad.";
    }
    if (sabotageBlockedNow) {
      /* En grande en pantalla (ui.js) y con el clip de tareas
         completadas: el sabotaje de anoche no se aplica. */
      extra.sabotageBlocked = state.sabotage.blocked;
      text += " El pueblo completó sus tareas. El sabotaje fracasó.";
    } else if (tasksDoneNow) {
      text += " El pueblo completó sus tareas.";
    }
    text += " Tareas de anoche: " +
      state.tasks.progress + " de " + state.tasks.goal + "." +
      (state.sabotage.today
        ? " No bastaron para frenar el sabotaje." : "");
    if (tasksDoneNow) extra.tasksDone = true;
    announce(state, events, text, "dawn", extra);
    /* Todos despiertan: sin temporizador, solo «Listo» de los
       vivos cuando hayan leído (los muertos nunca dan el listo).
       Si alguien no ha despertado, su nombre se anuncia en grande
       y la secuencia sigue automáticamente, sin «Listo». */
    if (!deaths.length) openGate(state, aliveIds(state), {});
  }

  /* ---------- Muerte cinematográfica ---------- */

  function startDeathSequence(state, events) {
    if (!state.deathQueue.length) {
      finishDeaths(state, events);
      return;
    }
    state.deathCurrent = state.deathQueue[0];
    state.phase = "cinematic";
    var p = playerById(state, state.deathCurrent.id);
    if (state.deathCurrent.cause === "votacion") {
      announce(state, events,
        "El pueblo ha hablado. " + p.name + " cae…",
        "cinematic-vote");
    } else if (state.deathCurrent.cause === "cazador") {
      announce(state, events,
        "El disparo resuena en todo el valle. " + p.name + " cae…",
        "hunter-result", { cinematic: true });
    } else {
      announce(state, events,
        p.name + " no ha despertado…" +
        (state.deathCurrent.silenced
          ? " La caza fue brutal: no podrá decir nada." : ""),
        "cinematic-night", { brutal: !!state.deathCurrent.silenced });
    }
  }

  function hunterCanShoot(state, current) {
    var p = current ? playerById(state, current.id) : null;
    return !!(p && p.role === "cazador" && !current.shotDone &&
      alivePlayers(state).length > 0);
  }

  /* Tras el nombre en grande: últimas palabras, carta o fin.
     Si esta muerte ya termina la partida (el último lobo votado,
     la paridad de la manada…), no hay últimas palabras: directo
     al final. Solo el Cazador puede aún cambiarlo con su disparo,
     y en ese caso tampoco habla: va a su carta y decide. */
  function enterDeathCurrent(state, events) {
    var current = state.deathCurrent;
    if (!current) { finishDeaths(state, events); return; }
    var p = playerById(state, current.id);
    var winner = checkWinner(state);
    if (winner && !hunterCanShoot(state, current)) {
      finishDeaths(state, events);
      return;
    }
    if (current.silenced || winner) {
      showRevealCard(state, events);
      return;
    }
    state.phase = "lastwords";
    state.lastWordsId = p.id;
    announce(state, events,
      "Silencio. Escuchad las últimas palabras de " + p.name + ".",
      "lastwords");
  }

  /* Amanecer con muerte: el nombre ya se anunció en grande en la
     pantalla del amanecer; no se repite la tarjeta cinematográfica. */
  function beginDeathAfterDawn(state, events) {
    if (!state.deathQueue.length) {
      finishDeaths(state, events);
      return;
    }
    state.deathCurrent = state.deathQueue[0];
    enterDeathCurrent(state, events);
  }

  function advanceDeath(state, events) {
    var current = state.deathCurrent;
    if (!current) { finishDeaths(state, events); return; }
    if (state.phase === "cinematic") {
      enterDeathCurrent(state, events);
      return;
    }
    if (state.phase === "lastwords" || state.phase === "revealcard") {
      showRevealCard(state, events);
    }
  }

  /* Carta girada o identidad sellada. Si quien cae es el Cazador,
     aquí decide en privado si dispara (los demás solo ven su carta
     sellada o revelada); disparar desella su identidad. */
  function showRevealCard(state, events) {
    var current = state.deathCurrent;
    if (!current) { finishDeaths(state, events); return; }
    if (state.phase === "revealcard") {
      nextDeath(state, events);
      return;
    }
    var p = playerById(state, current.id);
    current.sealed = !!p.sealed;
    current.hunterPending = hunterCanShoot(state, current);
    /* Si la partida ya terminó y no hay disparo que la cambie,
       tampoco se gira la carta: directo al final. */
    if (checkWinner(state) && !current.hunterPending) {
      finishDeaths(state, events);
      return;
    }
    state.phase = "revealcard";
    state.lastWordsId = null;
    if (current.hunterPending && !p.sealed) {
      announce(state, events,
        p.name + " era el Cazador. Antes de caer… dispara una última vez.",
        "hunter");
    } else if (p.sealed) {
      announce(state, events,
        "Identidad sellada: la de " + p.name +
        " se sabrá con 2 autopsias o mañana al amanecer.",
        "sealed");
    } else {
      announce(state, events,
        p.name + " era " + ROLES[p.role].name + ".", "reveal-card");
    }
  }

  function nextDeath(state, events) {
    state.deathQueue.shift();
    state.deathCurrent = null;
    if (state.deathQueue.length) startDeathSequence(state, events);
    else finishDeaths(state, events);
  }

  function finishDeaths(state, events, prefix) {
    state.deathCurrent = null;
    state.deathQueue = [];
    state.lastWordsId = null;
    var winner = checkWinner(state);
    if (winner) { gameOver(state, events, winner, prefix); return; }
    if (state.afterDeaths === "investigate" && state.huntInfo) {
      startInvestigation(state, events, prefix);
    } else if (state.afterDeaths === "debate") {
      startDebate(state, events, prefix);
    } else {
      state.nightNumber += 1;
      startNight(state, events, prefix);
    }
  }

  /* ---------- Investigación diurna ---------- */

  function sealedPlayers(state) {
    return state.players.filter(function (p) { return !p.alive && p.sealed; });
  }

  function startInvestigation(state, events, prefix) {
    state.phase = "investigate";
    state.investigation = { choices: {}, confirmed: {},
                            day: state.nightNumber };
    var sealed = sealedPlayers(state);
    var text = (prefix || "") +
      "Investigad: elegid una pista que buscar.";
    if (sealed.length)
      text += " Identidad sellada: " + sealed.map(function (p) {
        return p.name + " (" + (state.autopsyCounts[p.id] || 0) + "/2 autopsias)";
      }).join(", ") +
        ". Se sabrá con 2 autopsias o mañana al amanecer.";
    if (state.sabotage.today === "faroles")
      text += " Los faroles están apagados: las investigaciones son más débiles.";
    if (state.sabotage.today === "mercado")
      text += " El mercado está cerrado: hoy no habrá ronda de pruebas.";
    announce(state, events, text, "investigate",
      { failedHunt: !!(state.huntInfo && state.huntInfo.failed) });
  }

  function otherZone(rng, exclude) {
    var pool = config.PUBLIC_PLACES.map(function (p) { return p.id; })
      .filter(function (id) { return exclude.indexOf(id) < 0; });
    return pool[Math.floor(rng() * pool.length)];
  }

  function resolveInvestigation(state, events, rng) {
    var inv = state.investigation || { choices: {} };
    var hunt = state.huntInfo || {};
    var faroles = state.sabotage.today === "faroles";
    var unsealedNow = [];
    alivePlayers(state).forEach(function (p) {
      var choice = inv.choices[p.id];
      if (!choice) return;
      if (choice.choice === "autopsia") {
        var body = playerById(state, choice.target) ||
          sealedPlayers(state)[0];
        if (!body) return;
        state.autopsyCounts[body.id] =
          (state.autopsyCounts[body.id] || 0) + 1;
        if (body.sealed && state.autopsyCounts[body.id] >= 2) {
          body.sealed = false;
          unsealedNow.push(body);
        }
        if (faroles) {
          addEvidence(state, p.id, {
            type: "autopsia", icon: "prueba",
            title: "Autopsia sin luz",
            text: "La linterna se apagó sobre " + body.name +
              ": no viste si era lobo o pueblo. La autopsia cuenta: van " +
              state.autopsyCounts[body.id] + " de 2.",
            effectText: "No se puede mostrar.",
            effect: { kind: "none" }, presentable: false
          });
        } else {
          var team = body.role === "lobo" ? "lobos" : "pueblo";
          addEvidence(state, p.id, {
            type: "autopsia", icon: "prueba",
            title: "Autopsia",
            text: team === "lobos"
              ? body.name + " era lobo. Ya no puede cazar: buscad a su manada."
              : body.name + " era del pueblo. No era el lobo que buscáis.",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "teamReveal", targetId: body.id, team: team }
          });
        }
        return;
      }
      if (choice.choice === "testigos") {
        var witnesses = hunt.witnesses || [];
        if (!witnesses.length) {
          addEvidence(state, p.id, {
            type: "testigos", icon: "vidente",
            title: "Sin testigos",
            text: "Nadie vio al lobo anoche. Esta pista no señala a nadie.",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "selfMinus", points: 1 }
          });
        } else if (witnesses.indexOf(p.id) >= 0) {
          addEvidence(state, p.id, {
            type: "testigos", icon: "vidente",
            title: "Tú estabas allí",
            text: "Estuviste en " + placeName(hunt.place) +
              " cuando atacó el lobo. Tu otra pista es la que cuenta.",
            effectText: "No se puede mostrar.",
            effect: { kind: "none" }, presentable: false
          });
        } else if (faroles) {
          addEvidence(state, p.id, {
            type: "testigos", icon: "vidente",
            title: "Alguien estaba allí",
            text: "Alguien estaba en " + placeName(hunt.place) +
              " cuando atacó el lobo, pero no viste quién. " +
              "Preguntad quién salió anoche.",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "selfMinus", points: 1 }
          });
        } else {
          var witness = playerById(state,
            witnesses[Math.floor(rng() * witnesses.length)]);
          addEvidence(state, p.id, {
            type: "testigos", icon: "vidente",
            title: "Un testigo",
            text: witness.name + " estaba en " + placeName(hunt.place) +
              " cuando atacó el lobo. Pregúntale qué vio; " +
              "estar allí no significa que sea el lobo.",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "playerPlus", targetId: witness.id, points: 1 }
          });
        }
        return;
      }
      if (choice.choice === "lugar") {
        if (!hunt.victimId && hunt.poisonVictimId) {
          var poisoned = playerById(state, hunt.poisonVictimId);
          addEvidence(state, p.id, {
            type: "lugar", icon: "bruja",
            title: "Hierbas amargas",
            text: "Olía a hierbas amargas junto a " + poisoned.name +
              ". No lo mató un lobo: fue veneno de la Bruja.",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "zoneMinus", zone: poisoned.home, points: 1 }
          });
        } else if (hunt.style === "sigilosa" && hunt.failed) {
          /* La caza fallida deja pistas aunque fuera sigilosa:
             garras en el suelo y barro de dos zonas posibles. */
          var secondZone = otherZone(rng, [hunt.wolfZone]);
          var pairZones = shuffle([hunt.wolfZone, secondZone], rng);
          addEvidence(state, p.id, {
            type: "lugar", icon: "huella",
            title: "Garras en el suelo",
            text: "Garras arañadas en " + placeName(hunt.place) +
              " y barro de " + placeName(pairZones[0]) + " o de " +
              placeName(pairZones[1]) + ". El lobo vive junto a " +
              placeName(pairZones[0]) + " o junto a " +
              placeName(pairZones[1]) + ".",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "zonesPlus", zones: pairZones, points: 1 }
          });
        } else if (hunt.style === "sigilosa" || !hunt.style) {
          addEvidence(state, p.id, {
            type: "lugar", icon: "eyeOff",
            title: "Ni una huella",
            text: "Ni una huella clara en " + placeName(hunt.place) +
              ". La caza sigilosa no dejó ninguna zona que seguir.",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "selfMinus", points: 1 }
          });
        } else {
          var zone = hunt.style === "brutal" ? hunt.wolfZone : hunt.fakeZone;
          if (faroles) {
            var second = otherZone(rng, [zone]);
            var pair = shuffle([zone, second], rng);
            addEvidence(state, p.id, {
              type: "lugar", icon: "huella",
              title: "Barro borroso",
              text: "Barro borroso de " + placeName(pair[0]) + " o de " +
                placeName(pair[1]) + " en " + placeName(hunt.place) +
                ". Una zona es la pista; la otra puede ser despiste.",
              effectText: "Si la muestras, todos verán esta pista.",
              effect: { kind: "zonesPlus", zones: pair, points: 1 }
            });
          } else {
            addEvidence(state, p.id, {
              type: "lugar", icon: "huella",
              title: "Barro fresco",
              text: "Barro fresco de " + placeName(hunt.place) +
                " y huellas hacia las casas de " + placeName(zone) +
                ". El lobo vive junto a " + placeName(zone) + ".",
              effectText: "Si la muestras, todos verán esta pista.",
              effect: { kind: "zonePlus", zone: zone, points: 1 }
            });
          }
        }
      }
    });
    state.investigation = null;
    if (unsealedNow.length) {
      announce(state, events,
        "La autopsia desella la identidad: " +
        unsealedNow.map(function (p) {
          return p.name + " era " + ROLES[p.role].name;
        }).join("; ") + ".", "unsealed");
    }
    /* Resultado de la investigación: cada uno lee su pista y toca
       «Listo». Sin reloj: se sigue cuando estén todos. */
    state.phase = "resultado";
    openGate(state, aliveIds(state), {});
    announce(state, events,
      state.sabotage.today === "mercado"
        ? "Leed vuestra pista. Hoy no se muestran pruebas."
        : "Leed vuestra pista.",
      "resultado");
  }

  function allPlayerIds(state) {
    return state.players.map(function (p) { return p.id; });
  }
  function aliveIds(state) {
    return alivePlayers(state).map(function (p) { return p.id; });
  }

  /* ---------- Puerta «Listo» ----------
     En las fases diurnas de lectura/decisión, al acabarse el tiempo
     las acciones se bloquean y no se pasa automáticamente: se abre
     la puerta y cada persona que debe toca «Listo». Cuando están
     todos, la fase avanza (advanceGatedPhase). El anfitrión puede
     forzar el avance desde su consola (timeoutPhase con force). */
  /* Acusar y votar ya no tienen puerta: al acabarse el tiempo se
     pasa solo a lo siguiente. La puerta queda para leer (amanecer
     sin muertes, investigación, resultado, veredicto) y para el
     debate clásico. Los muertos nunca están en la puerta. */
  var GATED_PHASES = ["dawn", "investigate", "debate", "verdict"];
  function isGatedPhase(phase) {
    return GATED_PHASES.indexOf(phase) >= 0;
  }
  function openGate(state, required, preReady) {
    state.gateSeq += 1;
    var ready = {};
    (required || []).forEach(function (id) {
      if (preReady && preReady[id]) ready[id] = true;
    });
    state.gate = { id: state.gateSeq, phase: state.phase,
                   required: (required || []).slice(), ready: ready };
    return state.gate;
  }
  function gateRequiredFor(state) {
    return aliveIds(state);
  }
  function gatePreReadyFor(state) {
    switch (state.phase) {
      case "debate": return state.debateReady;
      case "acusacion": return state.accusationConfirmed;
      case "vote": case "runoff": return state.voteConfirmed;
      case "investigate":
        return state.investigation ? state.investigation.confirmed : {};
      default: return {};
    }
  }
  /* Avance real de una fase con puerta, cuando todos están listos
     (o el anfitrión fuerza). Es el antiguo timeout de esas fases. */
  function advanceGatedPhase(state, events, rng) {
    state.gate = null;
    switch (state.phase) {
      case "dawn":
        if (valle(state)) {
          /* El nombre ya se anunció en grande al amanecer: no se
             repite la tarjeta cinematográfica del primer muerto. */
          if (state.deathQueue.length) beginDeathAfterDawn(state, events);
          else finishDeaths(state, events);
        } else {
          continueAfterDeaths(state, events);
        }
        break;
      case "investigate":
        resolveInvestigation(state, events, rng);
        break;
      case "resultado":
        /* Las pruebas se muestran por turnos ANTES de sospechar y
           del debate: informan la sospecha. El sabotaje del
           mercado cerrado se salta la ronda, y se dice claro. */
        if (state.sabotage.today === "mercado")
          startDebate(state, events,
            "El mercado está cerrado: hoy nadie muestra pruebas. ");
        else startEvidenceRound(state, events);
        break;
      case "debate":
        closeDebate(state, events);
        break;
      case "acusacion":
        resolveAccusation(state, events);
        break;
      case "vote": case "runoff":
        resolveVote(state, events, rng);
        break;
      case "verdict":
        if (valle(state)) finishDeaths(state, events);
        else continueAfterDeaths(state, events);
        break;
      default:
        break;
    }
  }

  /* ---------- Ronda de pruebas por turnos ----------
     Tras investigar y antes de sospechar: cada vivo, por orden,
     elige «Mostrar mi prueba» o «Guardármela». Si la muestra, se
     ve en grande en todos los móviles y quien la mostró toca
     «Continuar». Sin temporizador. Quien no tenga prueba también
     tiene su turno, para no delatar quién guarda algo. */
  function evidenceTurnText(state) {
    var round = state.evidenceRound;
    var current = round ? playerById(state, round.currentId) : null;
    return current
      ? "Turno de " + current.name +
        ": puede mostrar su prueba o guardársela."
      : "";
  }
  function startEvidenceRound(state, events) {
    var order = aliveIds(state);
    if (!order.length) { startDebate(state, events); return; }
    state.phase = "pruebas";
    state.gate = null;
    state.evidenceRound = {
      order: order, index: 0, currentId: order[0],
      stage: "choose", shown: null, decisions: {}
    };
    announce(state, events,
      "Pruebas por turnos. " + evidenceTurnText(state),
      "evidence-round");
  }
  function advanceEvidenceTurn(state, events) {
    var round = state.evidenceRound;
    if (!round) { startDebate(state, events); return; }
    round.index += 1;
    round.stage = "choose";
    round.shown = null;
    if (round.index >= round.order.length) {
      state.evidenceRound = null;
      startDebate(state, events);
      return;
    }
    round.currentId = round.order[round.index];
    announce(state, events, evidenceTurnText(state), null);
  }

  /* ---------- Debate, interrogatorio y votación ---------- */

  function startDebate(state, events, prefix) {
    if (valle(state)) {
      /* Sospechar y acusar, en una sola fase: se habla en persona,
         se marca de quién se sospecha y se acusa con el botón.
         Al acabarse el tiempo se pasa solo a lo siguiente. */
      startAccusation(state, events, prefix);
      return;
    }
    state.phase = "debate";
    state.gate = null;
    state.votes = {};
    state.voteConfirmed = {};
    state.suspicions = {};
    state.debateReady = {};
    state.accusations = {};
    state.accusationConfirmed = {};
    announce(state, events,
      (prefix || "") + "Debate. Hablad en persona: ¿quién miente?",
      "debate");
  }

  /* Cierre del debate: en el mapa se acusa (la sospecha ya se marcó
     durante el debate); en el clásico, directamente a votar. */
  function closeDebate(state, events) {
    if (valle(state)) { startAccusation(state, events); return; }
    startVote(state, events, null);
  }

  /* Acusar: llevar a una persona a defenderse y votarla. Solo se
     acusa a una persona a la vez; si acusas a otra distinta de tu
     sospechada, tu marca se mueve a la nueva. Si una persona junta
     2 o más acusaciones y va sola en cabeza, tendrá que hablar y
     defenderse antes de votar. Si no, se vota directamente. */
  function startAccusation(state, events, prefix) {
    state.phase = "acusacion";
    state.gate = null;
    state.votes = {};
    state.voteConfirmed = {};
    state.suspicions = {};
    state.debateReady = {};
    state.accusations = {};
    state.accusationConfirmed = {};
    var text = (prefix || "") +
      "Hablad en persona. Marcad de quién sospecháis y acusad: " +
      "con dos acusaciones, esa persona se defenderá." +
      (state.sabotage.today === "campana"
        ? " La campana falsa os deja solo 10 segundos." : "");
    var cursed = alivePlayers(state).filter(function (p) {
      return cursedToday(state, p.id);
    });
    var blessed = alivePlayers(state).filter(function (p) {
      return blessedToday(state, p.id);
    });
    if (cursed.length)
      text += " " + cursed.map(function (p) { return p.name; }).join(", ") +
        " no puede acusar hoy (maldición).";
    if (blessed.length)
      text += " " + blessed.map(function (p) { return p.name; }).join(", ") +
        " no puede ser acusado hoy (bendición).";
    announce(state, events, text, "debate");
  }

  function resolveAccusation(state, events) {
    var tally = tallyVotes(state.accusations);
    if (tally.top.length === 1 && tally.best >= 2) {
      var accused = playerById(state, tally.top[0]);
      if (accused && accused.alive) {
        state.phase = "interrogation";
        state.interrogationId = accused.id;
        announce(state, events,
          accused.name + " está acusado. Que se defienda.",
          "interrogation");
        return;
      }
    }
    startVote(state, events, null);
  }

  function startVote(state, events, candidates) {
    state.votes = {};
    state.voteConfirmed = {};
    state.interrogationId = null;
    if (candidates && candidates.length) {
      state.phase = "runoff";
      state.runoffCandidates = candidates.slice();
      var names = candidates.map(function (id) { return playerById(state, id).name; });
      announce(state, events,
        "Empate entre " + names.join(" y ") + ". Votad otra vez.",
        "runoff");
    } else {
      state.phase = "vote";
      state.runoffCandidates = null;
      announce(state, events,
        "¿A quién votáis?",
        "vote");
    }
  }

  function resolveVote(state, events, rng) {
    var tally = tallyVotes(state.votes);
    if (!tally.top.length || (tally.tie && state.phase === "runoff")) {
      state.phase = "verdict";
      state.deathsLast = [];
      state.hunterQueue = [];
      state.afterHunter = "night";
      state.afterDeaths = "night";
      announce(state, events,
        tally.top.length
          ? "Segundo empate. El pueblo no se pone de acuerdo… y hoy nadie es eliminado."
          : "Nadie ha votado. Hoy el pueblo no elimina a nadie.",
        "verdict-none");
      return;
    }
    if (tally.tie && state.phase === "vote") {
      startVote(state, events, tally.top);
      return;
    }
    var victim = playerById(state, tally.top[0]);
    killPlayers(state, [{ id: victim.id, cause: "votacion" }]);
    if (valle(state)) {
      state.hunterQueue = [];
      state.afterDeaths = "night";
      state.deathQueue = [{ id: victim.id, cause: "votacion",
        sealed: false, silenced: false, hunterPending: false,
        shotDone: false }];
      startDeathSequence(state, events);
    } else {
      state.afterHunter = "night";
      state.phase = "verdict";
      announce(state, events,
        "El pueblo ha decidido. " + victim.name + " queda eliminado. Y era " +
        ROLES[victim.role].name + ".",
        "verdict-eliminated");
    }
  }

  function gameOver(state, events, winner, prefix) {
    state.phase = "over";
    state.winner = winner;
    state.players.forEach(function (p) { p.sealed = false; });
    announce(state, events, (prefix || "") + (winner === "lobos"
      ? "Los lobos igualan en número al pueblo. La manada se queda con Wolf Valley. ¡Ganan los lobos!"
      : "Ya no queda ningún lobo con vida. El valle puede dormir tranquilo. ¡Gana el pueblo!"),
      winner === "lobos" ? "victory-lobos" : "victory-pueblo");
  }

  /* Modo clásico: tras muertes y posible disparo del cazador. */
  function continueAfterDeaths(state, events, prefix) {
    if (valle(state)) { finishDeaths(state, events, prefix); return; }
    if (state.hunterQueue.length) {
      state.phase = "hunter";
      var hunter = playerById(state, state.hunterQueue[0]);
      announce(state, events,
        (prefix || "") + hunter.name +
        " era el Cazador. Antes de caer… dispara a un jugador vivo.",
        "hunter");
      return;
    }
    var winner = checkWinner(state);
    if (winner) { gameOver(state, events, winner, prefix); return; }
    if (state.afterHunter === "debate") startDebate(state, events, prefix);
    else { state.nightNumber += 1; startNight(state, events, prefix); }
  }

  /* ---------- Acciones de los jugadores ---------- */

  function fail(error) { return { ok: false, error: error, events: [] }; }

  var NIGHT_OPTIONS = {
    lobo: ["sigilosa", "enganosa", "brutal"],
    vidente: ["identidad", "rastro"],
    protector: ["persona"],
    bruja: ["veneno", "guardar"],
    fantasma: ["espera"]
  };

  function applyAction(state, playerId, action, rng) {
    rng = rng || Math.random;
    var events = [];
    var me = playerById(state, playerId);
    if (!me || !action || !action.kind) return fail("Acción no válida.");
    var target = action.target ? playerById(state, action.target) : null;

    /* Puerta «Listo» abierta: el tiempo se acabó y ya no se puede
       hacer nada más que tocar «Listo». */
    if (state.gate && action.kind !== "gateReady")
      return fail("El tiempo se acabó: ya no puedes hacer nada más. Toca «Listo».");

    switch (action.kind) {
      case "gateReady": {
        if (!state.gate) return fail("Ahora no hay que esperar a nadie.");
        if (state.gate.required.indexOf(playerId) < 0)
          return fail("Tú no tienes que dar el listo ahora.");
        state.gate.ready[playerId] = true;
        if (state.gate.required.every(function (id) {
          return state.gate.ready[id];
        })) advanceGatedPhase(state, events, rng);
        return { ok: true, events: events };
      }
      case "ready": {
        if (state.phase !== "reveal") return fail("Ya no estamos en esa fase.");
        state.ready[playerId] = true;
        if (state.players.every(function (p) { return state.ready[p.id]; }))
          startCountdown(state, events);
        return { ok: true, events: events };
      }

      /* --- Noche clásica secuencial --- */
      case "protect": {
        if (currentStepRole(state) !== "protector" || me.role !== "protector" || !me.alive)
          return fail("No es tu turno de proteger.");
        if (action.target) {
          if (!target || !target.alive) return fail("Esa persona no está viva.");
          if (action.target === me.protectorLast)
            return fail("No puedes proteger a la misma persona dos noches seguidas.");
          if (me.protectorUses >= config.PROTECTOR_MAX_USES)
            return fail("Ya gastaste tus 3 protecciones.");
        }
        state.night.protectTarget = action.target || null;
        if (action.target) me.protectorUses += 1;
        me.protectorLast = action.target || null;
        me.protectorLastPerson = action.target || null;
        state.night.acted[playerId] = true;
        advanceStep(state, events, rng);
        return { ok: true, events: events };
      }
      case "wolfVote": {
        if (currentStepRole(state) !== "lobo" || me.role !== "lobo" || !me.alive)
          return fail("No es el turno de los lobos.");
        if (!target || !target.alive) return fail("Esa persona no está viva.");
        if (target.role === "lobo") return fail("Los lobos no pueden atacar a un lobo.");
        if (state.night.wolfVotes[playerId] !== action.target)
          delete state.night.wolfConfirmed[playerId];
        state.night.wolfVotes[playerId] = action.target;
        state.night.acted[playerId] = true;
        return { ok: true, events: events };
      }
      case "wolfConfirm": {
        if (currentStepRole(state) !== "lobo" || me.role !== "lobo" || !me.alive)
          return fail("No es el turno de los lobos.");
        if (!state.night.wolfVotes[playerId])
          return fail("Elige primero a vuestra presa.");
        state.night.wolfConfirmed[playerId] = true;
        if (aliveWolves(state).every(function (w) {
          return state.night.wolfConfirmed[w.id];
        })) finishWolfStep(state, events, rng);
        return { ok: true, events: events };
      }
      case "seer": {
        if (currentStepRole(state) !== "vidente" || me.role !== "vidente" || !me.alive)
          return fail("No es tu turno de mirar.");
        if (state.night.seerTarget) return fail("Ya has mirado esta noche.");
        if (!target || !target.alive) return fail("Esa persona no está viva.");
        if (target.id === me.id) return fail("No puedes mirarte a ti misma.");
        state.night.seerTarget = target.id;
        state.night.seerType = "identidad";
        state.night.seerResult = target.role === "lobo";
        state.night.acted[playerId] = true;
        me.seerHistory.push({
          night: state.nightNumber, targetId: target.id,
          targetName: target.name, type: "identidad",
          isWolf: state.night.seerResult, place: null
        });
        return { ok: true, events: events };
      }
      case "seerDone": {
        if (currentStepRole(state) !== "vidente" || me.role !== "vidente")
          return fail("No es tu turno.");
        state.night.seerDone = true;
        advanceStep(state, events, rng);
        return { ok: true, events: events };
      }
      case "witch": {
        if (currentStepRole(state) !== "bruja" || me.role !== "bruja" || !me.alive)
          return fail("No es tu turno, bruja.");
        var save = !!action.save, poison = action.poison || null;
        if (save) {
          if (!me.potions.life) return fail("Ya usaste la poción de vida.");
          if (!state.night.wolfVictim) return fail("Esta noche no hay nadie a quien salvar.");
        }
        if (poison) {
          if (!me.potions.death) return fail("Ya usaste la poción de muerte.");
          var pt = playerById(state, poison);
          if (!pt || !pt.alive) return fail("Esa persona no está viva.");
          if (poison === me.id) return fail("No puedes envenenarte a ti misma.");
        }
        if (save) { me.potions.life = false; state.night.witchSaved = true; }
        if (poison) { me.potions.death = false; state.night.witchPoison = poison; }
        state.night.acted[playerId] = true;
        advanceStep(state, events, rng);
        return { ok: true, events: events };
      }

      /* --- Noche del mapa: mapa y minijuego --- */
      case "nightChoice":
      case "nightMove": {
        if (!valle(state) || state.phase !== "night")
          return fail("Ahora no es de noche.");
        var night = state.night;
        if (night.round === 2) {
          if (night.gameCapReached)
            return fail("Se acabó el tiempo: toca «Tarea terminada».");
          /* Minijuego: el lobo marca presa y estilo en directo para
             coordinarse con la manada; el resto ya está jugando. */
          if (me.alive && me.role === "lobo") {
            if (action.option !== undefined && action.option !== null) {
              if (NIGHT_OPTIONS.lobo.indexOf(action.option) < 0)
                return fail("Ese estilo de caza no existe.");
              night.options[playerId] = action.option;
            }
            if (action.target !== undefined) {
              var preyId = action.target || null;
              if (preyId) {
                var pool = huntTargetsFor(state, me);
                if (!pool.some(function (p) { return p.id === preyId; }))
                  return fail("Solo puedes cazar a quien esté en tu lugar.");
                night.wolfVotes[playerId] = preyId;
                night.choices[playerId] = preyId;
              } else {
                delete night.wolfVotes[playerId];
                night.choices[playerId] = null;
              }
            }
            night.acted[playerId] = true;
            return { ok: true, events: events };
          }
          return fail("Estás en tu minijuego.");
        }
        /* Medianoche: destino en el mapa y movimiento privado, en
           directo. La presa del lobo aún no se elige: dependerá de
           quién vaya a su lugar. La manada vota aquí el sabotaje y
           la Bruja decide aquí si salvaría si atacan a alguien.
           Los muertos no eligen lugar, opción ni persona: solo
           confirman la espera camuflada. */
        if (!me.alive) {
          if (action.destination !== undefined &&
              action.destination !== "casa")
            return fail("Los muertos no eligen dónde ir.");
          if (action.option !== undefined && action.option !== null &&
              action.option !== "espera")
            return fail("Los muertos no eligen dónde ir.");
          if (action.target !== undefined && action.target !== null)
            return fail("Los muertos no eligen dónde ir.");
          if (action.sabotage !== undefined ||
              action.saveIfAttacked !== undefined)
            return fail("Los muertos solo esperan.");
          night.destinations[playerId] = "casa";
          night.options[playerId] = "espera";
          night.acted[playerId] = true;
          if (action.kind === "nightMove") {
            night.confirmed[playerId] = true;
            maybeAdvanceNight(state, events, rng);
          }
          return { ok: true, events: events };
        }
        if (action.sabotage !== undefined) {
          if (!me.alive || me.role !== "lobo")
            return fail("Solo la manada sabotea.");
          if (action.sabotage && !sabotageMeta(action.sabotage))
            return fail("Sabotaje no válido.");
          if (action.sabotage && !sabotageAvailable(state))
            return fail("Esta noche no podéis sabotear.");
          if (action.sabotage) night.sabotageVotes[playerId] = action.sabotage;
          else delete night.sabotageVotes[playerId];
        }
        if (action.saveIfAttacked !== undefined) {
          if (!me.alive || me.role !== "bruja")
            return fail("Solo la Bruja salva.");
          night.witchSaveDecision = !!action.saveIfAttacked &&
            me.potions.life;
        }
        if (action.destination !== undefined) {
          if (!placeMeta(action.destination))
            return fail("Ese lugar no existe.");
          if (me.alive && me.role === "lobo" &&
              action.destination === "casa")
            return fail("Los lobos no duermen en casa: elige un lugar del valle.");
          night.destinations[playerId] = action.destination;
        }
        if (action.option !== undefined && action.option !== null) {
          var allowed = NIGHT_OPTIONS[me.role] || [];
          if (allowed.indexOf(action.option) < 0)
            return fail("Esa opción no es para ti.");
          night.options[playerId] = action.option;
        }
        if (action.target !== undefined) {
          var targetId = action.target || null;
          var tgt = targetId ? playerById(state, targetId) : null;
          if (targetId && (!tgt || !tgt.alive))
            return fail("Esa persona no está viva.");
          if (targetId && me.alive &&
              (me.role === "aldeano" || me.role === "cazador")) {
            /* Sin vigilar: aldeano y Cazador no eligen a nadie. */
            targetId = null;
          }
          if (targetId) {
            if (me.role === "lobo") {
              return fail("La presa se elige en tu lugar, en el minijuego.");
            } else if (targetId === me.id && me.role !== "protector") {
              /* El Protector sí puede protegerse a sí mismo. */
              return fail("Elige a otra persona.");
            } else if (me.role === "protector" &&
                me.protectorUses >= config.PROTECTOR_MAX_USES) {
              return fail("Ya gastaste tus 3 protecciones.");
            } else if (me.role === "protector" &&
                targetId === me.protectorLastPerson) {
              return fail("No puedes proteger a la misma persona dos noches seguidas.");
            } else if (me.role === "bruja" && !me.potions.death) {
              return fail("Ya usaste la poción de muerte.");
            }
          }
          night.choices[playerId] = targetId;
        }
        night.acted[playerId] = true;
        if (action.kind === "nightMove") {
          var check = validateNightConfirm(state, me);
          if (check) return fail(check);
          night.confirmed[playerId] = true;
          maybeAdvanceNight(state, events, rng);
        }
        return { ok: true, events: events };
      }
      case "minigame": {
        /* Resultado del minijuego nocturno. El servidor de la mesa
           es el anfitrión: valida lugar, presa y estilo; el acierto
           lo declara el minijuego de cada móvil. */
        if (!valle(state) || state.phase !== "night" ||
            state.night.round !== 2)
          return fail("Ahora no hay minijuego.");
        var gameNight = state.night;
        if (gameNight.confirmedGame[playerId])
          return fail("Ya terminaste tu minijuego.");
        var dest = gameNight.destinations[playerId] || "casa";
        var success = !!action.success;
        var score = Math.max(0, Math.min(1, Number(action.score) || 0));
        if (action.hunt) {
          if (!me.alive || me.role !== "lobo")
            return fail("Solo un lobo caza.");
          var huntPool = huntTargetsFor(state, me);
          var huntTarget = action.target || gameNight.wolfVotes[playerId];
          if (!huntTarget ||
              !huntPool.some(function (p) { return p.id === huntTarget; }))
            return fail("Solo puedes cazar a quien esté en tu lugar.");
          var style = action.option || gameNight.options[playerId] ||
            "sigilosa";
          if (NIGHT_OPTIONS.lobo.indexOf(style) < 0)
            return fail("Ese estilo de caza no existe.");
          gameNight.options[playerId] = style;
          gameNight.wolfVotes[playerId] = huntTarget;
          gameNight.huntAttempts.push({
            wolfId: playerId, place: dest, targetId: huntTarget,
            style: style, success: success, incomplete: false
          });
          gameNight.minigames[playerId] = {
            kind: "caza", place: dest, success: success, score: score
          };
        } else {
          gameNight.minigames[playerId] = {
            kind: dest === "casa" ? "dormir" : "tarea",
            place: dest, success: success, score: score
          };
        }
        gameNight.confirmedGame[playerId] = true;
        gameNight.acted[playerId] = true;
        maybeAdvanceNight(state, events, rng);
        return { ok: true, events: events };
      }
      case "nightConfirm": {
        if (!valle(state) || state.phase !== "night")
          return fail("Ahora no es de noche.");
        if (state.night.round === 1) {
          var problem = validateNightConfirm(state, me);
          if (problem) return fail(problem);
          state.night.confirmed[playerId] = true;
        } else if (state.night.round === 2) {
          /* Confirmar sin jugar cuenta como minijuego fallado. */
          if (!state.night.minigames[playerId])
            state.night.minigames[playerId] = {
              kind: (state.night.destinations[playerId] || "casa") === "casa"
                ? "dormir" : "tarea",
              place: state.night.destinations[playerId] || "casa",
              success: false, score: 0
            };
          state.night.confirmedGame[playerId] = true;
        }
        state.night.acted[playerId] = true;
        maybeAdvanceNight(state, events, rng);
        return { ok: true, events: events };
      }
      case "witchDecision": {
        return fail("La Bruja decide en Medianoche, antes de la caza.");
      }

      /* --- Investigación y pruebas --- */
      case "investigate": {
        if (!valle(state) || state.phase !== "investigate")
          return fail("Ahora no se investiga.");
        if (!me.alive)
          return fail("Los muertos no investigan ni dan el listo.");
        if (me.alive) {
          var valid = config.INVESTIGATIONS.some(function (i) {
            return i.id === action.choice;
          });
          if (!valid) return fail("Elige una investigación.");
          var bodyTarget = null;
          if (action.choice === "autopsia") {
            var sealed = sealedPlayers(state);
            bodyTarget = action.target &&
              sealed.some(function (p) { return p.id === action.target; })
              ? action.target
              : (sealed[0] ? sealed[0].id : null);
            if (!bodyTarget)
              return fail("No hay identidad sellada que autopsiar.");
          }
          state.investigation.choices[playerId] =
            { choice: action.choice, target: bodyTarget };
        }
        state.investigation.confirmed[playerId] = true;
        if (alivePlayers(state).every(function (p) {
          return state.investigation.confirmed[p.id];
        })) resolveInvestigation(state, events, rng);
        return { ok: true, events: events };
      }
      case "evidenceShow": {
        if (!valle(state) || state.phase !== "pruebas" ||
            !state.evidenceRound)
          return fail("Ahora no se muestran pruebas.");
        if (state.evidenceRound.currentId !== playerId ||
            state.evidenceRound.stage !== "choose")
          return fail("No es tu turno de mostrar tu prueba.");
        if (!me.alive) return fail("Los muertos no muestran pruebas.");
        var hand = state.evidence[playerId] || [];
        var card = hand.filter(function (c) {
          return c.id === action.evidenceId;
        })[0];
        if (!card || card.presented || card.presentable === false)
          return fail("Esa prueba no se puede mostrar.");
        card.presented = true;
        state.presentedByDay[playerId] = state.nightNumber;
        state.presentedSeq += 1;
        state.presented = {
          seq: state.presentedSeq, byId: me.id, byName: me.name,
          icon: card.icon, title: card.title, text: card.text,
          effectText: card.effectText, day: state.nightNumber
        };
        state.evidenceRound.stage = "shown";
        state.evidenceRound.shown = state.presented;
        state.evidenceRound.decisions[playerId] = "shown";
        announce(state, events,
          me.name + " muestra su prueba: " + card.text + " " +
          card.effectText,
          "evidence-show", { presented: true });
        return { ok: true, events: events };
      }
      case "evidenceKeep": {
        if (!valle(state) || state.phase !== "pruebas" ||
            !state.evidenceRound)
          return fail("Ahora no se muestran pruebas.");
        if (state.evidenceRound.currentId !== playerId ||
            state.evidenceRound.stage !== "choose")
          return fail("No es tu turno.");
        /* Para el pueblo, guardársela y no tenerla se ven igual:
           «Sin prueba». Solo se distingue en privado. */
        var presentable = (state.evidence[playerId] || []).some(
          function (c) { return !c.presented && c.presentable !== false; });
        state.evidenceRound.decisions[playerId] =
          presentable ? "kept" : "none";
        advanceEvidenceTurn(state, events);
        return { ok: true, events: events };
      }
      case "evidenceContinue": {
        if (!valle(state) || state.phase !== "pruebas" ||
            !state.evidenceRound)
          return fail("Ahora no se muestran pruebas.");
        if (state.evidenceRound.currentId !== playerId ||
            state.evidenceRound.stage !== "shown")
          return fail("Solo quien mostró su prueba toca Continuar.");
        advanceEvidenceTurn(state, events);
        return { ok: true, events: events };
      }

      /* --- Día: sospecha, susurros, votación --- */
      case "suspect": {
        /* Sospechar durante el debate: una sola persona marcada.
           Tocar a otra mueve tu marca; tocar a la misma en el
           debate la quita. Al acusar, tu marca sigue a tu acusado:
           nunca tienes dos selecciones a la vez. */
        if (!valle(state) ||
            (state.phase !== "debate" && state.phase !== "acusacion"))
          return fail("Ahora no se sospecha.");
        if (!me.alive) return fail("Los muertos susurran, no señalan.");
        if (!target || !target.alive) return fail("Esa persona no está viva.");
        if (target.id === me.id) return fail("No puedes sospechar de ti mismo.");
        if (state.suspicions[playerId] === target.id &&
            state.accusations[playerId] !== target.id)
          delete state.suspicions[playerId];
        else state.suspicions[playerId] = target.id;
        return { ok: true, events: events };
      }
      case "accuse": {
        if (!valle(state) || state.phase !== "acusacion")
          return fail("Ahora no se acusa.");
        if (!me.alive) return fail("Los muertos no acusan.");
        var accusedId = action.target || null;
        /* Maldito: no puede acusar, pero sí confirmar «no acuso»
           para que la fase pueda seguir. */
        if (accusedId && cursedToday(state, playerId))
          return fail("Estás maldito: hoy no puedes acusar a nadie.");
        if (accusedId) {
          var accusedP = playerById(state, accusedId);
          if (!accusedP || !accusedP.alive)
            return fail("Esa persona no está viva.");
          if (accusedId === me.id)
            return fail("No puedes acusarte a ti mismo.");
          if (blessedToday(state, accusedId))
            return fail(accusedP.name +
              " está bendito: hoy no puede ser acusado.");
          /* Selección exclusiva: tu sospecha pasa a tu acusado. */
          state.suspicions[playerId] = accusedId;
        }
        state.accusations[playerId] = accusedId;
        state.accusationConfirmed[playerId] = true;
        if (alivePlayers(state).every(function (p) {
          return state.accusationConfirmed[p.id];
        })) resolveAccusation(state, events);
        return { ok: true, events: events };
      }
      case "debateReady": {
        if (state.phase !== "debate") return fail("Ahora no hay debate.");
        if (!me.alive) return fail("Los muertos no cierran el debate.");
        if (state.debateReady[playerId]) delete state.debateReady[playerId];
        else state.debateReady[playerId] = true;
        if (alivePlayers(state).every(function (p) {
          return state.debateReady[p.id];
        })) closeDebate(state, events);
        return { ok: true, events: events };
      }
      case "whisper": {
        if (!valle(state) ||
            (state.phase !== "debate" && state.phase !== "acusacion"))
          return fail("Los fantasmas susurran mientras el pueblo acusa.");
        if (me.alive) return fail("Solo los muertos susurran.");
        if (me.silenced)
          return fail("La caza brutal te dejó sin voz: no puedes susurrar.");
        if (state.whispersUsed[playerId] === state.nightNumber)
          return fail("Ya has susurrado hoy.");
        if (!target || !target.alive) return fail("Esa persona no está viva.");
        if (config.WHISPERS.indexOf(action.phrase) < 0)
          return fail("Elige un susurro de la lista.");
        state.whispersUsed[playerId] = state.nightNumber;
        var inbox = state.whisperInbox[target.id] || [];
        inbox.push({ phrase: action.phrase, day: state.nightNumber });
        state.whisperInbox[target.id] = inbox;
        return { ok: true, events: events };
      }
      case "predict": {
        /* Predicción secreta del fantasma: quién cree que es lobo.
           Una por día (puede cambiarla) y se revela al final. No
           bloquea ninguna fase: los muertos no dan el listo. */
        if (me.alive) return fail("Solo los muertos predicen en secreto.");
        if (["reveal", "countdown", "cinematic", "lastwords",
             "revealcard", "over"].indexOf(state.phase) >= 0)
          return fail("Ahora no se predice.");
        if (!target || !target.alive)
          return fail("Predice sobre una persona viva.");
        var picks = state.predictions[playerId] || [];
        var today = picks.filter(function (x) {
          return x.day === state.nightNumber;
        })[0];
        if (today) today.targetId = target.id;
        else picks.push({ day: state.nightNumber, targetId: target.id });
        state.predictions[playerId] = picks;
        return { ok: true, events: events };
      }
      case "interrogationDone": {
        if (state.phase !== "interrogation" ||
            state.interrogationId !== playerId)
          return fail("No es tu interrogatorio.");
        startVote(state, events, null);
        return { ok: true, events: events };
      }
      case "vote": {
        if (state.phase !== "vote" && state.phase !== "runoff")
          return fail("Ahora no se vota.");
        if (!me.alive) return fail("Los muertos no votan.");
        if (!target || !target.alive) return fail("Esa persona no está viva.");
        if (target.id === me.id) return fail("No puedes votarte a ti mismo.");
        if (state.phase === "runoff" &&
            state.runoffCandidates.indexOf(target.id) < 0)
          return fail("En la segunda votación solo se puede votar a los empatados.");
        if (state.votes[playerId] !== target.id)
          delete state.voteConfirmed[playerId];
        state.votes[playerId] = target.id;
        return { ok: true, events: events };
      }
      case "voteConfirm": {
        if (state.phase !== "vote" && state.phase !== "runoff")
          return fail("Ahora no se vota.");
        if (!me.alive) return fail("Los muertos no votan.");
        if (!state.votes[playerId])
          return fail("Señala primero a un sospechoso.");
        state.voteConfirmed[playerId] = true;
        if (alivePlayers(state).every(function (p) {
          return state.voteConfirmed[p.id];
        })) resolveVote(state, events, rng);
        return { ok: true, events: events };
      }

      /* --- Últimas palabras con poder y Cazador --- */
      case "lastWords": {
        /* Idempotente: una pulsación basta. Si la acción llega
           repetida (difusiones, acción diferida por la narración),
           no se vuelve a pedir ni se anuncia otra vez. */
        if (state.lastWords && state.lastWords.playerId === playerId)
          return { ok: true, events: events };
        if (state.phase !== "lastwords" || state.lastWordsId !== playerId)
          return fail("No son tus últimas palabras.");
        var power = action.power || "callar";
        var validPower = config.LAST_WORD_POWERS.some(function (p) {
          return p.id === power;
        });
        if (!validPower) return fail("Elige un poder de últimas palabras.");
        var chosen = null;
        if (power !== "callar") {
          chosen = action.target ? playerById(state, action.target) : null;
          if (!chosen || !chosen.alive)
            return fail("Elige a una persona viva.");
          if (chosen.id === me.id)
            return fail("No puedes elegirte a ti mismo.");
        }
        var duringDay = state.deathCurrent &&
          (state.deathCurrent.cause === "votacion" ||
           state.deathCurrent.cause === "cazador");
        /* Poderes claros, sin puntos: maldecir impide acusar,
           bendecir impide ser acusado y acusar señala en público.
           De noche valen hoy; de día, en la próxima acusación. */
        var effectDay = duringDay
          ? state.nightNumber + 1 : state.nightNumber;
        var whenText = duringDay ? "mañana" : "hoy";
        var resultText = "";
        if (power === "maldecir") {
          state.cursed[chosen.id] = effectDay;
          resultText = me.name + " maldice a " + chosen.name +
            ": no podrá acusar a nadie " + whenText + ".";
        } else if (power === "bendecir") {
          state.blessed[chosen.id] = effectDay;
          resultText = me.name + " bendice a " + chosen.name +
            ": no podrá ser acusado " + whenText + ".";
        } else if (power === "acusar") {
          state.finalAccusation = { targetId: chosen.id,
            byName: me.name, day: effectDay };
          resultText = me.name + " acusa a " + chosen.name +
            ": queda señalado ante todo el pueblo " + whenText + ".";
        } else {
          resultText = me.name + " calla. El silencio también habla.";
        }
        state.lastWords = {
          playerId: me.id, name: me.name, power: power,
          targetId: chosen ? chosen.id : null,
          targetName: chosen ? chosen.name : null,
          text: resultText, day: state.nightNumber
        };
        announce(state, events, resultText, "lastwords-result",
          { power: power });
        showRevealCard(state, events);
        return { ok: true, events: events };
      }
      case "hunter": {
        if (valle(state)) {
          if (state.phase !== "revealcard" || !state.deathCurrent ||
              state.deathCurrent.id !== playerId ||
              !state.deathCurrent.hunterPending)
            return fail("No es tu disparo.");
          if (!target || !target.alive) return fail("Esa persona no está viva.");
          if (target.id === me.id) return fail("No puedes dispararte a ti mismo.");
          state.deathCurrent.shotDone = true;
          state.deathCurrent.hunterPending = false;
          me.sealed = false; /* disparar desella al Cazador */
          killPlayers(state, [{ id: target.id, cause: "cazador" }]);
          state.hunterQueue = [];
          state.deathQueue.splice(1, 0, {
            id: target.id, cause: "cazador", sealed: false,
            silenced: false, hunterPending: false, shotDone: false
          });
          announce(state, events,
            "¡Bang! " + me.name + " era el Cazador y dispara a " +
            target.name + ".",
            "hunter-result");
          nextDeath(state, events);
          return { ok: true, events: events };
        }
        if (state.phase !== "hunter" || state.hunterQueue[0] !== playerId)
          return fail("No es tu disparo.");
        if (!target || !target.alive) return fail("Esa persona no está viva.");
        if (target.id === me.id) return fail("No puedes dispararte a ti mismo.");
        state.hunterQueue.shift();
        var prevQueue = state.hunterQueue;
        killPlayers(state, [{ id: target.id, cause: "cazador" }]);
        state.hunterQueue = prevQueue.concat(state.hunterQueue);
        announce(state, events,
          "¡Bang! El Cazador dispara a " + target.name +
          ". Y era " + ROLES[target.role].name + ".",
          "hunter-result");
        continueAfterDeaths(state, events);
        return { ok: true, events: events };
      }
      case "hunterPass": {
        if (!valle(state) || state.phase !== "revealcard" ||
            !state.deathCurrent || state.deathCurrent.id !== playerId ||
            !state.deathCurrent.hunterPending)
          return fail("No es tu momento.");
        state.deathCurrent.shotDone = true;
        state.deathCurrent.hunterPending = false;
        nextDeath(state, events);
        return { ok: true, events: events };
      }
      default:
        return fail("Acción desconocida.");
    }
  }

  function validateNightConfirm(state, me) {
    var night = state.night;
    if (!me.alive) {
      night.destinations[me.id] = "casa";
      night.options[me.id] = "espera";
      return null;
    }
    if (!night.destinations[me.id]) night.destinations[me.id] = "casa";
    if (me.role === "lobo" && night.destinations[me.id] === "casa")
      return "Los lobos no duermen en casa: elige un lugar del valle.";
    /* El lobo elige presa en el minijuego, entre quien esté en su
       lugar; en el mapa solo elige dónde ir. */
    if (me.role === "protector" && night.choices[me.id]) {
      if (me.protectorUses >= config.PROTECTOR_MAX_USES)
        return "Ya gastaste tus 3 protecciones.";
      if (night.choices[me.id] === me.protectorLastPerson)
        return "No puedes proteger a la misma persona dos noches seguidas.";
    }
    /* Sin elección, el Protector se guarda la protección. */
    if (me.role === "bruja" && night.options[me.id] === "veneno" &&
        !night.choices[me.id])
      return "Elige a quién envenenar o guarda el veneno.";
    return null;
  }

  function finishWolfStep(state, events, rng) {
    var tally = tallyVotes(state.night.wolfVotes);
    if (!tally.top.length) {
      state.night.wolfVictim = null;
    } else if (tally.top.length === 1) {
      state.night.wolfVictim = tally.top[0];
    } else {
      state.night.wolfVictim = tally.top[Math.floor(rng() * tally.top.length)];
    }
    advanceStep(state, events, rng);
  }

  /* El temporizador de la fase se agota. En las fases diurnas con
     puerta no se avanza: se bloquean las acciones y se espera el
     «Listo» de todos. Con opts.force (consola del anfitrión) se
     avanza sí o sí. En la noche, la cuenta atrás y las secuencias
     cinematográficas el pase sigue siendo automático. */
  function timeoutPhase(state, rng, opts) {
    rng = rng || Math.random;
    var events = [];
    var force = !!(opts && opts.force);
    if (state.gate) {
      if (force) advanceGatedPhase(state, events, rng);
      return { ok: true, events: events };
    }
    /* Amanecer con muerte: nombre en grande y avance automático,
       sin puerta «Listo». Sin muertes la puerta ya está abierta. */
    var dawnDeathAuto = state.phase === "dawn" &&
      state.deathsLast.length > 0;
    if (!force && isGatedPhase(state.phase) && !dawnDeathAuto) {
      openGate(state, gateRequiredFor(state), gatePreReadyFor(state));
      return { ok: true, events: events };
    }
    if (force && isGatedPhase(state.phase)) {
      advanceGatedPhase(state, events, rng);
      return { ok: true, events: events };
    }
    switch (state.phase) {
      case "reveal":
        startCountdown(state, events);
        break;
      case "countdown":
        startNight(state, events);
        break;
      case "night": {
        if (valle(state)) {
          if (state.night.round === 1) startGameRound(state, events, rng);
          else if (state.night.round === 2) {
            /* Tope de seguridad del minijuego: a quien no haya
               completado se le da la tarea por terminada y le
               aparece «Tarea terminada». Si tras la gracia sigue
               sin tocarlo, se avanza igual; el anfitrión también
               puede forzar el avance desde su consola. */
            if (force || state.night.gameCapReached)
              closeNightGames(state, events, rng);
            else {
              state.night.gameCapReached = true;
              maybeAdvanceNight(state, events, rng);
            }
          }
          else closeNightGames(state, events, rng);
        } else {
          var role = currentStepRole(state);
          if (role === "lobo") finishWolfStep(state, events, rng);
          else advanceStep(state, events, rng);
        }
        break;
      }
      case "dawn":
        /* Con muerte: nombre en grande y avance automático.
           Sin muertes la puerta «Listo» ya está abierta y este
           caso solo llega si el anfitrión fuerza. */
        if (valle(state)) {
          if (state.deathQueue.length) beginDeathAfterDawn(state, events);
          else finishDeaths(state, events);
        } else continueAfterDeaths(state, events);
        break;
      case "pruebas":
        /* Sin temporizador: solo el anfitrión puede saltar un turno
           si alguien se queda bloqueado. */
        if (force) advanceEvidenceTurn(state, events);
        break;
      case "acusacion":
        /* Se acabó el tiempo de acusar: directo a lo siguiente,
           sin esperar el «Listo» de nadie. */
        resolveAccusation(state, events);
        break;
      case "vote": case "runoff":
        resolveVote(state, events, rng);
        break;
      case "cinematic":
        advanceDeath(state, events);
        break;
      case "lastwords": {
        var falling = playerById(state, state.lastWordsId);
        state.lastWords = {
          playerId: falling ? falling.id : null,
          name: falling ? falling.name : "",
          power: "callar", targetId: null, targetName: null,
          text: (falling ? falling.name : "Alguien") + " calla.",
          day: state.nightNumber
        };
        /* Sin elección a tiempo también hay resultado público:
           calla, y suena como si hubiera elegido Callar. */
        announce(state, events, state.lastWords.text,
          "lastwords-result", { power: "callar" });
        showRevealCard(state, events);
        break;
      }
      case "revealcard":
        if (state.deathCurrent) {
          state.deathCurrent.hunterPending = false;
          state.deathCurrent.shotDone = true;
        }
        nextDeath(state, events);
        break;
      case "interrogation":
        /* Sin temporizador: solo el acusado cierra con su «Listo»
           (o el anfitrión fuerza desde su consola). */
        if (force) startVote(state, events, null);
        break;
      case "hunter": {
        var hunter = playerById(state, state.hunterQueue[0]);
        state.hunterQueue.shift();
        continueAfterDeaths(state, events,
          hunter.name + " cae sin disparar. Su última bala se pierde en la noche. ");
        break;
      }
      default:
        break;
    }
    return { ok: true, events: events };
  }

  /* Segundos de acción de la fase. El reloj arranca tras la
     narración (app.js); el ritmo multiplica la acción, nunca la voz.
     El reparto devuelve 0: sin temporizador. */
  function phaseDuration(state) {
    var T = config.TIMERS;
    var factor = config.PACES[state.settings.pace].factor;
    function scaled(seconds, min) {
      return Math.max(min || 5, Math.round(seconds * factor));
    }
    switch (state.phase) {
      case "reveal": return 0;
      case "countdown": return T.countdown;
      case "night":
        if (valle(state) && state.night && state.night.round === 2)
          /* Sin duración fija: solo el tope de seguridad y, tras
             él, la gracia para tocar «Tarea terminada». El ritmo
             no los recorta ni los estira. */
          return state.night.gameCapReached
            ? T.nightGameGrace : T.nightGameCap;
        return valle(state)
          ? scaled(T.nightRound1, 15)
          : scaled(T.nightStep, 15);
      case "dawn":
        /* Todos despiertan: sin temporizador, solo «Listo».
           Alguien no despierta: barra y avance automático. */
        return state.deathsLast.length ? scaled(T.dawnDeath, 4) : 0;
      case "cinematic": return scaled(T.cinematic, 3);
      case "revealcard":
        return state.deathCurrent && state.deathCurrent.hunterPending
          ? scaled(T.hunter, 12) : scaled(T.revealCard, 3);
      case "investigate": return scaled(T.investigate, 12);
      case "verdict": return scaled(T.verdict, 4);
      case "debate":
        return scaled(state.settings.debateSeconds, 20);
      case "acusacion":
        /* Fase unificada de sospechar y acusar: dura lo que el
           debate elegido, salvo campana falsa: 10 segundos. */
        if (state.sabotage.today === "campana") return 10;
        return scaled(state.settings.debateSeconds, 20);
      case "interrogation": return 0; /* sin tiempo: manda su Listo */
      case "resultado": return 0; /* leer la pista y tocar Listo */
      case "pruebas": return 0; /* por turnos, sin temporizador */
      case "vote": return T.vote;   /* 20 s y avanza solo */
      case "runoff": return T.runoff;
      case "lastwords": return scaled(T.lastWords, 10);
      case "hunter": return scaled(T.hunter, 12);
      default: return 0;
    }
  }

  /* ---------- Vista privada de cada jugador ---------- */

  function viewFor(state, viewerId, opts) {
    opts = opts || {};
    var me = viewerId ? playerById(state, viewerId) : null;
    var narrator = !!opts.narrator; /* anfitrión que solo narra: lo ve todo */
    var iAmDead = !!(me && !me.alive);
    var stepRole = currentStepRole(state);
    var voting = state.phase === "vote" || state.phase === "runoff" ||
      state.phase === "verdict" || state.phase === "cinematic" ||
      state.phase === "lastwords" || state.phase === "revealcard";
    var voteTally = tallyVotes(state.votes);
    var totals = suspicionCounts(state);

    function roleVisibleFor(p) {
      if (narrator || state.phase === "over") return true;
      if (p.id === viewerId) return true;
      if (me && me.role === "lobo" && p.role === "lobo") return true;
      if (!p.alive && !p.sealed) return true;
      /* El muerto NO ve los roles de los vivos: su predicción
         secreta de cada día tiene que ser una predicción. */
      return false;
    }

    var players = state.players.map(function (p) {
      return {
        id: p.id, name: p.name, isBot: p.isBot, alive: p.alive,
        connected: p.connected,
        role: roleVisibleFor(p) ? p.role : null,
        zone: valle(state) ? null : p.zone,
        home: valle(state) ? p.home : null,
        sealed: !!p.sealed,
        silenced: !!p.silenced,
        /* Cuántas personas sospechan de esta tarjeta, en claro. */
        suspicion: totals[p.id] || 0,
        cursed: cursedToday(state, p.id),
        blessed: blessedToday(state, p.id),
        finalAccusedBy: state.finalAccusation &&
          state.finalAccusation.day === state.nightNumber &&
          state.finalAccusation.targetId === p.id
          ? state.finalAccusation.byName : null,
        autopsyCount: p.sealed ? (state.autopsyCounts[p.id] || 0) : 0,
        ready: state.phase === "reveal" ? !!state.ready[p.id] : false,
        debateReady: state.phase === "debate"
          ? !!state.debateReady[p.id] : false,
        accuseConfirmed: state.phase === "acusacion"
          ? !!state.accusationConfirmed[p.id] : false,
        voteTarget: voting ? (state.votes[p.id] || null) : null,
        voteConfirmed: voting ? !!state.voteConfirmed[p.id] : false
      };
    });

    var priv = null;
    if (me) {
      var night = state.night;
      priv = {
        role: me.role,
        wolfMates: me.role === "lobo"
          ? state.players.filter(function (p) {
              return p.role === "lobo" && p.id !== me.id;
            }).map(function (p) {
              return { id: p.id, name: p.name, alive: p.alive };
            })
          : [],
        potions: me.role === "bruja"
          ? { life: me.potions.life, death: me.potions.death } : null,
        protectorLast: me.role === "protector" ? me.protectorLast : null,
        protectorLastPerson: me.role === "protector"
          ? me.protectorLastPerson : null,
        protectorLastPlace: me.role === "protector"
          ? me.protectorLastPlace : null,
        protectorUses: me.role === "protector" ? me.protectorUses : null,
        protectorLeft: me.role === "protector"
          ? Math.max(0, config.PROTECTOR_MAX_USES - me.protectorUses)
          : null,
        /* Mi predicción de fantasma de hoy (solo muertos). */
        myPrediction: !me.alive
          ? ((state.predictions[me.id] || []).filter(function (x) {
              return x.day === state.nightNumber;
            })[0] || null)
          : null,
        seerHistory: me.role === "vidente" ? me.seerHistory.slice() : [],
        seerResult: (me.role === "vidente" && night && night.seerTarget)
          ? { targetId: night.seerTarget, type: night.seerType,
              isWolf: night.seerType === "identidad" ? night.seerResult : null,
              place: night.seerType === "rastro" ? night.seerResult : null }
          : null,
        witchVictim: (me.role === "bruja" && night &&
          stepRole === "bruja")
          ? (night.wolfVictim
              ? { id: night.wolfVictim,
                  name: playerById(state, night.wolfVictim).name }
              : null)
          : undefined,
        myVote: state.votes[me.id] || null,
        myVoteConfirmed: !!state.voteConfirmed[me.id],
        myWolfVote: night ? (night.wolfVotes[me.id] || null) : null,
        myWolfConfirmed: night ? !!night.wolfConfirmed[me.id] : false,
        acted: night ? !!night.acted[me.id] : false,
        home: valle(state) ? me.home : null,
        zone: valle(state) ? null : me.zone,
        silenced: !!me.silenced,
        cursed: cursedToday(state, me.id),
        blessed: blessedToday(state, me.id),
        mySuspect: state.suspicions[me.id] || null,
        myDebateReady: !!state.debateReady[me.id],
        myAccusation: state.phase === "acusacion"
          ? (state.accusations[me.id] || null) : null,
        myAccuseConfirmed: !!state.accusationConfirmed[me.id],
        witchSaveDecision: me.role === "bruja" && night
          ? !!night.witchSaveDecision : false,
        myWhispers: (state.whisperInbox[me.id] || []).slice(),
        whisperUsedToday: state.whispersUsed[me.id] === state.nightNumber,
        /* Noche del mapa: mi destino, objetivo y opción. */
        nightRound: valle(state) && state.phase === "night" && night
          ? night.round : null,
        myDestination: night && night.destinations
          ? (night.destinations[me.id] || null) : null,
        myNightTarget: night && night.choices
          ? (night.choices[me.id] || null) : null,
        myNightOption: night && night.options
          ? (night.options[me.id] || null) : null,
        myNightConfirmed: night
          ? !!((night.round === 2 ? night.confirmedGame
              : night.confirmed) || {})[me.id] : false,
        myMinigame: night && night.minigames
          ? (night.minigames[me.id] || null) : null,
        /* Presas en mi lugar, solo para el lobo en el minijuego. */
        huntTargets: (me.alive && me.role === "lobo" && night &&
            state.phase === "night" && night.round === 2)
          ? huntTargetsFor(state, me).map(function (p) { return p.id; })
          : null,
        /* Quién está en mi lugar: SOLO el lobo, y solo al entrar
           (minijuego). Nadie más recibe ubicaciones ajenas. */
        placeOccupants: (me.alive && me.role === "lobo" && night &&
            state.phase === "night" && night.round === 2 &&
            (night.destinations[me.id] || "casa") !== "casa")
          ? atPlace(state, night.destinations[me.id]).map(function (p) {
              return { id: p.id, name: p.name, isWolf: p.role === "lobo" };
            })
          : null,
        /* Qué minijuego de tarea toca esta noche en mi lugar. */
        myTaskKind: (night && state.phase === "night")
          ? (night.taskKinds && night.taskKinds[me.id]) ||
            taskKindFor(night.destinations && night.destinations[me.id]
              ? night.destinations[me.id] : "casa", state.nightNumber,
              me.lastTaskKind)
          : null,
        mySabotageVote: night && night.sabotageVotes
          ? (night.sabotageVotes[me.id] || null) : null,
        sabotageAvailable: sabotageAvailable(state),
        witchPrepared: me.role === "bruja" && night && night.choices &&
            night.options && night.options[me.id] === "veneno"
          ? (night.choices[me.id] || null) : null,
        /* Pruebas privadas en mi mano y mi investigación. */
        evidence: (state.evidence[me.id] || []).map(function (card) {
          return { id: card.id, type: card.type, icon: card.icon,
            title: card.title, text: card.text,
            effectText: card.effectText, presented: card.presented,
            presentable: card.presentable !== false && !card.presented };
        }),
        presentedToday: state.presentedByDay[me.id] === state.nightNumber,
        myInvestigation: state.investigation
          ? (state.investigation.choices[me.id] || null) : null,
        investigationConfirmed: state.investigation
          ? !!state.investigation.confirmed[me.id] : false,
        /* Manada en directo: votos, destinos, estilos y sabotaje solo
           para lobos vivos. */
        pack: (me.alive && me.role === "lobo" && night &&
            state.phase === "night")
          ? aliveWolves(state).map(function (w) {
              return {
                id: w.id, name: w.name,
                vote: night.wolfVotes[w.id] || null,
                destination: night.destinations
                  ? (night.destinations[w.id] || null) : null,
                style: night.options ? (night.options[w.id] || null) : null,
                sabotage: night.sabotageVotes
                  ? (night.sabotageVotes[w.id] || null) : null,
                hunt: (night.huntAttempts || []).filter(function (a) {
                  return a.wolfId === w.id;
                }).map(function (a) {
                  return { targetId: a.targetId, success: a.success };
                })[0] || null,
                confirmed: !!((night.round === 2 ? night.confirmedGame
                  : night.confirmed) || {})[w.id]
              };
            })
          : null
      };
    }

    var wolfVotes = null, wolfConfirmed = null;
    if (state.phase === "night" &&
        ((me && me.alive && me.role === "lobo") || narrator)) {
      wolfVotes = state.night ? Object.assign({}, state.night.wolfVotes) : {};
      if (valle(state) && state.night) {
        wolfConfirmed = {};
        aliveWolves(state).forEach(function (w) {
          if (state.night.confirmed[w.id]) wolfConfirmed[w.id] = true;
        });
      } else {
        wolfConfirmed = state.night
          ? Object.assign({}, state.night.wolfConfirmed) : {};
      }
    }
    var finalAccusation = state.finalAccusation &&
      state.finalAccusation.day === state.nightNumber
      ? state.finalAccusation : null;

    var deathCurrent = null;
    if (state.deathCurrent &&
        ["cinematic", "lastwords", "revealcard"].indexOf(state.phase) >= 0) {
      var dc = state.deathCurrent;
      var dp = playerById(state, dc.id);
      deathCurrent = {
        id: dc.id, name: dp.name, cause: dc.cause,
        sealed: !!dp.sealed, silenced: !!dc.silenced,
        role: roleVisibleFor(dp) ? dp.role : null,
        /* El disparo pendiente solo lo sabe el Cazador (y el
           narrador que solo narra): si está sellado, nadie más. */
        hunterPending: (viewerId === dc.id || narrator)
          ? !!dc.hunterPending : false
      };
    }

    return {
      phase: state.phase,
      stepRole: stepRole,
      nightNumber: state.nightNumber,
      announcement: state.announcement,
      announcementId: state.announcementId,
      players: players,
      meId: viewerId || null,
      me: me ? { id: me.id, name: me.name, alive: me.alive, role: me.role } : null,
      private: priv,
      wolfVotes: wolfVotes,
      wolfConfirmed: wolfConfirmed,
      votes: voting ? Object.assign({}, state.votes) : {},
      voteCounts: voting ? voteTally.counts : {},
      anonymousVotes: false,
      runoffCandidates: state.runoffCandidates,
      deathsLast: state.deathsLast.map(function (d) {
        var p = playerById(state, d.id);
        return { id: d.id, name: d.name, cause: d.cause,
          sealed: !!p.sealed,
          role: roleVisibleFor(p) ? d.role : null };
      }),
      deathCurrent: deathCurrent,
      hunterId: state.phase === "hunter" ? state.hunterQueue[0] : null,
      winner: state.winner,
      valleVivo: valle(state),
      nightRound: valle(state) && state.phase === "night" && state.night
        ? state.night.round : null,
      nightGameCapReached: !!(valle(state) && state.phase === "night" &&
        state.night && state.night.round === 2 &&
        state.night.gameCapReached),
      nightConfirmedCount: valle(state) && state.phase === "night" && state.night
        ? Object.keys(state.night.round === 2
            ? state.night.confirmedGame
            : state.night.confirmed).length : 0,
      /* Carrera de tareas, solo datos públicos agregados: de
         noche, el objetivo de esta noche (el conteo en vivo no
         viaja: rompería el camuflaje); al amanecer y de día, el
         resultado de anoche. Nunca quién hizo qué. */
      tasks: valle(state) ? {
        progress: state.tasks.progress, goal: state.tasks.goal,
        lastNight: state.tasks.lastNight,
        justCompleted: state.phase === "dawn" &&
          state.tasks.lastCompletedNight === state.nightNumber,
        justBlocked: state.phase === "dawn" &&
          state.tasks.lastBlockedNight === state.nightNumber,
        blockedCount: state.tasks.blockedCount
      } : null,
      sabotageToday: valle(state) ? state.sabotage.today : null,
      /* El lugar de la caza no viaja: si el lobo falló, nadie debe
         saber quién fue atacado. */
      huntPlace: null,
      /* Predicciones de los fantasmas: solo al final se sabe si
         acertaron. */
      ghostPredictions: state.phase === "over"
        ? Object.keys(state.predictions).map(function (pid) {
            var ghost = playerById(state, pid);
            var picks = (state.predictions[pid] || []).map(function (x) {
              var t = playerById(state, x.targetId);
              return { day: x.day, targetId: x.targetId,
                       targetName: t ? t.name : "",
                       correct: !!(t && t.role === "lobo") };
            });
            return { playerId: pid, name: ghost ? ghost.name : "",
                     picks: picks,
                     correct: picks.filter(function (x) {
                       return x.correct;
                     }).length,
                     total: picks.length };
          }).filter(function (g) { return g.total > 0; })
        : null,
      presented: valle(state) && state.phase === "pruebas"
        ? state.presented : null,
      investigation: state.phase === "investigate" && state.investigation
        ? {
            confirmedCount: alivePlayers(state).filter(function (p) {
              return state.investigation.confirmed[p.id];
            }).length,
            total: alivePlayers(state).length,
            sealed: sealedPlayers(state).map(function (p) {
              return { id: p.id, name: p.name,
                autopsyCount: state.autopsyCounts[p.id] || 0 };
            })
          }
        : null,
      suspicionCounts: valle(state) ? totals : {},
      debateReadyCount: Object.keys(state.debateReady).length,
      accuseConfirmedCount: Object.keys(state.accusationConfirmed).length,
      evidenceRound: state.phase === "pruebas" && state.evidenceRound
        ? {
            order: state.evidenceRound.order.slice(),
            index: state.evidenceRound.index,
            total: state.evidenceRound.order.length,
            currentId: state.evidenceRound.currentId,
            stage: state.evidenceRound.stage,
            shown: state.evidenceRound.shown,
            decisions: Object.assign({}, state.evidenceRound.decisions)
          }
        : null,
      /* Puerta Listo: solo cuántos faltan y si yo ya estoy; nunca
         las elecciones de nadie. */
      gate: state.gate ? {
        id: state.gate.id,
        phase: state.gate.phase,
        readyCount: state.gate.required.filter(function (id) {
          return state.gate.ready[id];
        }).length,
        requiredCount: state.gate.required.length,
        myReady: viewerId ? !!state.gate.ready[viewerId] : false,
        iMustReady: viewerId
          ? state.gate.required.indexOf(viewerId) >= 0 : false
      } : null,
      interrogationId: state.phase === "interrogation"
        ? state.interrogationId : null,
      lastWordsId: state.phase === "lastwords" ? state.lastWordsId : null,
      lastWords: state.lastWords,
      finalAccusation: finalAccusation,
      composition: compositionList(state.players.length),
      settings: state.settings
    };
  }

  var engine = {
    compositionFor: compositionFor,
    compositionList: compositionList,
    compositionText: compositionText,
    tallyVotes: tallyVotes,
    majorityChoice: majorityChoice,
    randomMajorityChoice: randomMajorityChoice,
    resolveNightDeaths: resolveNightDeaths,
    checkWinnerCounts: checkWinnerCounts,
    createMatch: createMatch,
    applyAction: applyAction,
    timeoutPhase: timeoutPhase,
    phaseDuration: phaseDuration,
    viewFor: viewFor,
    alivePlayers: alivePlayers,
    aliveWolves: aliveWolves,
    aliveNonWolves: aliveNonWolves,
    suspicionCounts: suspicionCounts,
    sabotageAvailable: sabotageAvailable,
    huntTargetsFor: huntTargetsFor,
    huntWitnessesFor: huntWitnessesFor,
    huntDifficultyFor: huntDifficultyFor,
    taskKindFor: taskKindFor,
    taskNameFor: taskNameFor,
    isGatedPhase: isGatedPhase,
    playerById: playerById,
    currentStepRole: currentStepRole
  };

  global.Lobo = global.Lobo || {};
  global.Lobo.engine = engine;
  if (typeof module !== "undefined" && module.exports) module.exports = engine;
})(typeof window !== "undefined" ? window : globalThis);

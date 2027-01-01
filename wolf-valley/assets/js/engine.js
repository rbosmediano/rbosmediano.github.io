/* Wolf Valley — motor de reglas (autoritativo en el anfitrión).
   Funciones puras sobre el estado: sin DOM, sin red, sin voz.
   Cada transición devuelve eventos públicos
   {type:"announce", text, cue, ...datos públicos}; el anfitrión los
   anuncia en voz alta (narration.js traduce cue a clips grabados) y
   en texto. La información privada nunca entra en un anuncio: vive
   solo en viewFor() de cada jugador. Cargable desde Node para tests.

   Modo principal «No todos duermen» (settings.valleVivo): noche
   simultánea camuflada con la misma carcasa —mapa (dormir en casa
   o ir a un lugar y hacer tu movimiento privado: la Bruja decide
   ahí si salvaría y la manada vota el sabotaje), minijuego para
   los vivos (dormir, una de las cuatro tareas del lugar o caza del
   lobo) y, solo si dos o más lobos cazan bien a personas
   distintas, una votación privada de la manada para elegir qué
   presa cae—. Los fantasmas eligen un lugar en el mismo mapa y
   hacen una tarea como las de los vivos, pero mucho más difícil:
   si la completa un fantasma del pueblo suma 1 al progreso de
   esa noche; si la completa un fantasma lobo, resta 1.
   No saben quién es quién, no reciben pistas ni identidad sellada
   y nunca dan el listo ni bloquean una fase: la noche avanza
   cuando los vivos confirman, y si el fantasma no termina su
   tarea, simplemente no suma. De día susurran a una sola persona
   viva por ronda. Caza solo a quien esté en tu lugar y con dificultad
   según la situación (presa sola fácil; testigos y estilo brutal
   la endurecen), carrera de tareas cada noche (casi todos los
   no-lobos vivos tienen que completar su tarea en un lugar esa
   noche; si llegan al objetivo, el sabotaje intentado esa misma
   noche fracasa, y cada noche empieza de cero), identidad
   sellada, pistas personales según dónde estuvo cada vivo y qué
   pasó cerca (ambiguas: una zona o dos nombres, nunca «X es el
   lobo»; la caza engañosa planta una falsa con la misma pinta),
   autopsia clara si se ayuda en vez de recoger la pista, ronda
   de pruebas por turnos y muerte cinematográfica con últimas
   palabras con poder. Dormir en casa es seguro para el pueblo:
   ningún lobo caza en casas y ningún lobo duerme en casa. Nadie
   sabe dónde está quién: solo el lobo, al entrar en su lugar,
   sabe quién está allí. De día: pruebas por turnos y una sola
   fase de sospechar y acusar (una marca por persona; con dos
   acusaciones, defensa sin tiempo), y votación de 20 segundos.
   Acusar y votar avanzan solos al acabarse el tiempo; la puerta
   «Listo» (state.gate) queda para las fases de lectura y solo
   incluye a los vivos: los muertos nunca dan el listo a nada ni
   bloquean ninguna fase.
   Opción de sala «Pistas e investigación»
   (settings.cluesEnabled, activada por defecto): desactivada no
   hay pistas personales, ni investigación, ni autopsia, ni ronda
   de pruebas; del amanecer se pasa a sospechar y acusar y la
   identidad sellada se abre sola al amanecer siguiente. La
   Vidente solo aprende identidad y los sabotajes cambian de
   efecto (config.sabotageFor): faroles ciega las sospechas y
   mercado quita la defensa. Con y sin pistas, faroles también
   oculta los votos en vivo hasta el resultado final.
   Opción de sala «Explicación al empezar»
   (settings.introEnabled, activada por defecto): antes del
   reparto, fase «intro» con el resumen grabado
   en frases cortas, adaptado al modo elegido en la sala (en
   clásico, sin mapa, lugares, tareas ni sabotajes) y a si hay
   pistas o no; el anfitrión puede saltarla y, al terminar,
   se reparte como siempre. Desactivada, se empieza en el reparto.
   Modo clásico: noche secuencial por roles, como siempre; los
   fantasmas solo susurran de día (no hay tareas ni progreso). */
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
  /* Objetivo de tareas de esta noche: vivos no-lobos y fantasmas
     de cada bando, con la fórmula equilibrada de config. */
  function taskGoal(state) {
    var townGhosts = 0, wolfGhosts = 0;
    state.players.forEach(function (p) {
      if (p.alive) return;
      if (p.role === "lobo") wolfGhosts += 1;
      else townGhosts += 1;
    });
    return config.taskGoalFor(
      aliveNonWolves(state), townGhosts, wolfGhosts);
  }
  /* ---------- Cupido y los enamorados (mesas de 8+) ----------
     La primera noche Cupido une en secreto a dos enamorados
     (puede ser uno de ellos). Cada enamorado solo sabe quién es
     su pareja, sin su rol; nadie más lo sabe, ni los fantasmas.
     Si uno muere por cualquier causa, el otro muere de pena
     justo después. Si son de bandos contrarios, solo ganan si
     quedan ellos dos solos; si son del mismo bando, ganan con
     su bando. */
  function cupidPlayer(state) {
    return state.players.filter(function (p) {
      return p.role === "cupido";
    })[0] || null;
  }
  function loverOf(state, id) {
    if (!state.lovers) return null;
    if (state.lovers[0] === id) return state.lovers[1];
    if (state.lovers[1] === id) return state.lovers[0];
    return null;
  }
  function loversAlive(state) {
    if (!state.lovers) return false;
    return state.lovers.every(function (id) {
      var p = playerById(state, id);
      return p && p.alive;
    });
  }
  function loversMixed(state) {
    if (!state.lovers) return false;
    var a = playerById(state, state.lovers[0]);
    var b = playerById(state, state.lovers[1]);
    if (!a || !b) return false;
    return (a.role === "lobo") !== (b.role === "lobo");
  }
  /* Añade la muerte de pena a una lista de muertes: la pareja
     viva de quien cae muere justo después, una sola vez y sin
     bucles (si los dos ya están en la lista, no se añade nada). */
  function withLoversDeaths(state, deaths) {
    var out = deaths.slice();
    var seen = {};
    out.forEach(function (d) { seen[d.id] = true; });
    var added = true;
    while (added) {
      added = false;
      out.slice().forEach(function (d) {
        var partnerId = loverOf(state, d.id);
        if (!partnerId || seen[partnerId]) return;
        var partner = playerById(state, partnerId);
        if (!partner || !partner.alive) return;
        seen[partnerId] = true;
        out.push({ id: partnerId, cause: "pena" });
        added = true;
      });
    }
    return out;
  }
  /* Si Cupido no eligió a tiempo la primera noche, el valle
     elige por él: dos vivos al azar. Los enamorados siempre
     quedan unidos en mesas con Cupido. */
  function ensureLovers(state, rng) {
    if (state.lovers || state.nightNumber !== 1) return;
    if (!cupidPlayer(state)) return;
    var alive = shuffle(alivePlayers(state), rng || Math.random);
    if (alive.length >= 2)
      state.lovers = [alive[0].id, alive[1].id];
  }
  function setLovers(state, a, b) {
    state.lovers = [a, b];
  }

  function checkWinner(state) {
    var alive = alivePlayers(state);
    var wolves = aliveWolves(state).length;
    var others = alive.length - wolves;
    /* Enamorados de bandos contrarios solos en el valle: ganan
       ellos, aunque uno sea lobo y el otro del pueblo. */
    if (alive.length === 2 && loversAlive(state) && loversMixed(state))
      return "enamorados";
    var winner = checkWinnerCounts(wolves, others);
    /* Con la pareja mixta viva no se declara ganador de los
       lobos por paridad: la partida sigue hasta que queden
       ellos dos solos o uno de los dos caiga (y el otro, de
       pena). Sin lobos no puede haber pareja mixta viva. */
    if (winner === "lobos" && loversAlive(state) && loversMixed(state))
      return null;
    return winner;
  }
  function valle(state) { return state.settings.valleVivo; }
  /* «Pistas e investigación»: activada por defecto; solo se apaga
     si la sala lo eligió así al crear la partida. */
  function cluesOn(state) {
    return !state.settings || state.settings.cluesEnabled !== false;
  }
  /* «Explicación al empezar»: activada por defecto; suena antes
     del reparto en cualquier modo si la sala la deja activada. */
  function introOn(state) {
    return !state.settings || state.settings.introEnabled !== false;
  }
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
  /* El sabotaje tal como actúa en esta partida: mismos nombres,
     efecto según haya pistas o no. */
  function sabotageMetaFor(state, id) {
    return config.sabotageFor(id, cluesOn(state));
  }
  /* Faroles sin pistas: nadie ve las sospechas de los demás
     mientras se marca y se acusa. Al cerrarse la acusación
     (defensa o votación) el resultado ya se conoce. */
  function suspicionsHidden(state) {
    return valle(state) && !cluesOn(state) &&
      state.sabotage.today === "faroles" &&
      state.phase === "acusacion";
  }
  /* Faroles, con y sin pistas: mientras se vota (también en la
     segunda votación) nadie ve los votos de los demás en vivo,
     ni siquiera el solo narrador. Tu propio voto sí se ve en tu
     vista privada. Al resolverse, el resultado final se enseña. */
  function votesHidden(state) {
    return valle(state) &&
      state.sabotage.today === "faroles" &&
      (state.phase === "vote" || state.phase === "runoff");
  }
  /* Mercado sin pistas: hoy no hay defensa. Aunque una persona
     junte las acusaciones, no habla y se pasa directo a votar. */
  function noDefenseToday(state) {
    return valle(state) && !cluesOn(state) &&
      state.sabotage.today === "mercado";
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

  /* Reparto: sin nombrar roles ni casas aquí; cada carta está
     boca abajo y solo se abre mientras su dueño la mantiene. */
  function startReveal(state, events) {
    state.phase = "reveal";
    announce(state, events,
      "La partida comienza en Wolf Valley. Sois " +
      state.players.length +
      " jugadores. Mantened el dedo sobre vuestra carta para verla; " +
      "al soltar se tapa. Después, tocad «Entendido». Sin prisa.",
      "start");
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
      /* intro|reveal|countdown|night|dawn|cinematic|lastwords|revealcard|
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
      lovers: null, /* [id, id] desde la primera noche, si hay Cupido */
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
      tasks: { progress: 0, goal: config.taskGoalFor(nonWolves, 0, 0),
               lastNight: 0, lastCompletedNight: 0,
               lastBlockedNight: 0, blockedCount: 0 },
      /* attempted: sabotaje que la manada eligió anoche (se cierra
         al empezar el minijuego y la manada lo ve destacado).
         today: el que se aplica hoy. blocked: el intentado que
         fracasó por las tareas. */
      sabotage: { attempted: null, today: null, blocked: null },
      /* Amanecer en dos momentos (solo mapa): primero tareas y
         sabotaje, después quién no ha despertado. dawnInfo guarda
         los dos textos ya resueltos para no mezclarlos. */
      dawnStage: null,   /* tasks|wake|null */
      dawnInfo: null,
      huntInfo: null,        /* caza de anoche, para investigar */
      evidence: {},          /* jugador -> cartas de prueba privadas */
      evidenceSeq: 0,
      presented: null,       /* última prueba presentada (pública) */
      presentedSeq: 0,
      presentedByDay: {},    /* jugador -> día en que mostró prueba */
      evidenceRound: null,   /* ronda de pruebas por turnos */
      cursed: {},            /* jugador -> día en que no acusa ni vota */
      blessed: {},           /* jugador -> día en que no puede ser acusado */
      finalAccusation: null, /* {targetId, byName, day} de últimas palabras */
      investigation: null,   /* {choices: pista|autopsia, confirmed, day} */
      autopsyCounts: {},     /* muerto sellado -> autopsias */
      suspicions: {},        /* jugador -> única persona de la que sospecha */
      debateReady: {},
      accusations: {},       /* jugador -> acusado formal o null */
      accusationConfirmed: {},
      gate: null,            /* puerta Listo: {phase, ready, required} */
      gateSeq: 0,
      interrogationId: null,
      whispersUsed: {},     /* fantasma -> ronda en que ya susurró */
      whisperInbox: {},     /* vivo -> susurros recibidos hoy */
      lastWordsId: null, lastWords: null,
      /* Texto escrito que el narrador está leyendo en alto antes
         de revelar la carta y la acción: {playerId,name,text,seq}. */
      lastWordsVoice: null, lastWordsVoiceSeq: 0,
      announcement: "", announcementId: 0, log: [],
      settings: {
        debateSeconds: (settings && settings.debateSeconds) || config.TIMERS.debateDefault,
        valleVivo: !settings || settings.valleVivo !== false,
        cluesEnabled: !settings || settings.cluesEnabled !== false,
        introEnabled: !settings || settings.introEnabled !== false,
        pace: paceId
      }
    };
    var events = [];
    if (introOn(state)) {
      /* Explicación antes del reparto: nadie mira su carta
         mientras escucha y el resumen no revela nada. Al acabar
         (o al saltarla el anfitrión) se pasa al reparto. */
      state.phase = "intro";
      announce(state, events,
        config.introLines(cluesOn(state), valle(state)).join(" "),
        "intro", { cluesEnabled: cluesOn(state),
                   valleVivo: valle(state) });
    } else {
      startReveal(state, events);
    }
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
    state.sabotage.attempted = null;
    state.sabotage.today = null;
    state.sabotage.blocked = null;
    state.dawnStage = null;
    state.dawnInfo = null;
    state.lastWordsVoice = null;
    /* Carrera nueva: el progreso de anoche no se guarda y el
       objetivo se recalcula con los vivos y los fantasmas de
       esta noche, sin pedir más de lo que el neto puede dar. */
    state.tasks.progress = 0;
    state.tasks.goal = taskGoal(state);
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
      state.night.round = 1; /* 1 mapa · 2 minijuego · 3 elección de presa */
      state.night.destinations = {};
      state.night.choices = {};
      state.night.options = {};
      state.night.confirmed = {};
      state.night.minigames = {};   /* jugador -> resultado del minijuego */
      state.night.gameCapReached = false; /* tope de seguridad alcanzado */
      state.night.huntAttempts = []; /* intentos de caza de los lobos */
      state.night.confirmedGame = {};
      state.night.sabotageVotes = {};
      state.night.victimOptions = []; /* presas cazadas bien, si hay elección */
      state.night.victimVotes = {};   /* lobo vivo -> presa elegida */
      state.night.victimConfirmed = {};
      state.night.taskKinds = {}; /* jugador -> minijuego asignado */
      state.night.witchSaveDecision = false;
      /* Los fantasmas eligen lugar en el mismo mapa que los vivos
         para hacer su tarea difícil, pero no dan el listo a nada:
         la noche avanza cuando confirman los vivos, les esperen o
         no. Si no eligen, al cerrar el mapa se les asigna un
         lugar; su destino no les hace presa ni testigo de nada. */
      state.players.forEach(function (p) {
        if (!p.alive) state.night.options[p.id] = "espera";
      });
      /* El texto sigue a los clips: «Elegid dónde iréis…» solo la
         primera noche; las demás terminan en «…pero no todos». */
      var cupidFirst = state.nightNumber === 1 &&
        !!cupidPlayer(state) && !state.lovers;
      announce(state, events,
        (prefix || "") + "La noche " + state.nightNumber +
        " cae sobre Wolf Valley. El pueblo duerme… pero no todos." +
        (state.nightNumber === 1
          ? " Elegid dónde iréis... " +
            "¿O... os quedaréis en casa... a salvo?"
          : "") +
        (cupidFirst ? " Cupido… elige a dos enamorados." : ""),
        "night", { nightNumber: state.nightNumber, simultaneous: true,
                   cupid: cupidFirst });
      return;
    }
    state.steps = config.NIGHT_ORDER.filter(function (role) {
      /* Cupido solo despierta la primera noche; después juega
         como un aldeano y duerme con el pueblo. */
      if (role === "cupido" &&
          (state.nightNumber !== 1 || state.lovers)) return false;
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
     en casa, salvo los lobos y los fantasmas: un lobo que no
     eligió sale a un lugar del valle, porque los lobos no duermen
     en casa, y a un fantasma sin lugar se le asigna uno para su
     tarea difícil. Todos juegan a la vez: dormir, la tarea de su
     lugar (la del fantasma, con objetivo mucho mayor) o, si es
     lobo y hay presa en su lugar, la caza. Cada objetivo de vivo
     se completa en unos 15-25 s; al completarlo aparece «Tarea
     terminada» y, cuando todos los vivos lo han tocado, la noche
     sigue al instante, haya terminado el fantasma o no. El reloj
     solo es un tope de seguridad para que nadie bloquee la noche. */
  function startGameRound(state, events, rng) {
    rng = rng || Math.random;
    var night = state.night;
    night.round = 2;
    night.gameCapReached = false;
    state.players.forEach(function (p) {
      if (!p.alive) {
        night.options[p.id] = "espera";
        /* Tarea difícil en un lugar público: el que eligió en el
           mapa o, si no eligió (o marcó casa), uno al azar. No
           queda confirmado: juega como los demás, pero la noche
           nunca le espera. */
        if (!night.destinations[p.id] ||
            night.destinations[p.id] === "casa")
          night.destinations[p.id] = config.PUBLIC_PLACES[
            Math.floor(rng() * config.PUBLIC_PLACES.length)].id;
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
    /* El sabotaje de la manada se cierra aquí: mayoría de votos y,
       en empate, uno al azar entre los elegidos. La manada lo ve
       destacado durante el minijuego; si el pueblo completa sus
       tareas esta noche, fracasará al amanecer. «Sin sabotaje» es
       una elección explícita (null guardado), distinta de no haber
       elegido nada. */
    state.sabotage.attempted = sabotageAvailable(state)
      ? randomMajorityChoice(
          aliveWolves(state).map(function (w) {
            return night.sabotageVotes[w.id];
          }),
          config.SABOTAGES.map(function (s) { return s.id; }), rng)
      : null;
    /* Primera noche con Cupido: si no eligió en el mapa, el
       valle une a dos al azar. Se anuncia sin nombres: todo el
       pueblo sabe que dos corazones han quedado unidos, nadie
       sabe quiénes son. */
    var loversJustUnited = state.nightNumber === 1 &&
      !!cupidPlayer(state);
    if (loversJustUnited) ensureLovers(state, rng);
    announce(state, events,
      (loversJustUnited && state.lovers
        ? "Dos corazones han quedado unidos esta noche. " : "") +
      "Moveos en silencio. Nadie debe saber dónde vais. " +
      "Completad vuestra tarea y tocad «Tarea terminada».",
      "night-game", { lovers: !!(loversJustUnited && state.lovers) });
  }

  /* Cierre del minijuego: si dos o más lobos cazaron bien a
     personas distintas, la manada elige en privado qué presa cae
     (máximo una muerte de lobo por noche; las demás presas
     sobreviven sin que el pueblo sepa quién fue atacado). Con un
     solo acierto, esa es la presa. Después amanece enseguida. */
  function closeNightGames(state, events, rng) {
    var night = state.night;
    /* Quien no tocó «Tarea terminada» (tope + gracia agotados, los
       vivos terminaron antes que el fantasma, o el anfitrión forzó
       el avance) queda como no completado: nadie bloquea la noche
       y la tarea difícil sin terminar simplemente no suma. Un lobo
       con presa marcada cuenta como caza fallida, igual que abajo. */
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
    /* Cada intento guarda su zona verdadera y, si fue engañoso,
       una zona falsa distinta: la pista plantada tendrá la misma
       pinta que una verdadera. */
    night.huntAttempts.forEach(function (attempt) {
      var wolf = playerById(state, attempt.wolfId);
      attempt.wolfZone = wolf ? wolf.home : null;
      attempt.fakeZone = attempt.style === "enganosa"
        ? otherZone(rng, [attempt.wolfZone, attempt.place])
        : null;
    });
    var successes = night.huntAttempts.filter(function (a) {
      return a.success;
    });
    /* Una opción por presa distinta. Si dos lobos cazaron a la
       misma persona con estilos distintos, la tarjeta de esa presa
       enseña uno de esos intentos a la manada. */
    var byTarget = {};
    successes.forEach(function (attempt) {
      if (!byTarget[attempt.targetId]) byTarget[attempt.targetId] = [];
      byTarget[attempt.targetId].push(attempt);
    });
    var options = Object.keys(byTarget).map(function (targetId) {
      var attempts = byTarget[targetId];
      return attempts[Math.floor(rng() * attempts.length)];
    });
    night.victimOptions = options;
    if (options.length >= 2) {
      /* Elección privada de la manada. No se anuncia nada: para el
         resto es una espera más de la noche, con la misma carcasa. */
      night.round = 3;
      night.victimVotes = {};
      night.victimConfirmed = {};
      night.huntChosen = null;
      night.wolfVictim = null;
      return;
    }
    setChosenHunt(state, options[0] || null);
    computeSeerResult(state);
    resolveSimultaneousNight(state, events, rng);
  }

  function setChosenHunt(state, attempt) {
    var night = state.night;
    night.huntChosen = attempt || null;
    night.wolfVictim = attempt ? attempt.targetId : null;
    night.huntStyle = attempt ? attempt.style
      : (night.huntAttempts[0] ? night.huntAttempts[0].style : null);
    night.fakeZone = attempt ? attempt.fakeZone || null
      : (night.huntAttempts[0]
          ? night.huntAttempts[0].fakeZone || null : null);
  }

  function computeSeerResult(state) {
    var night = state.night;
    if (night.seerTarget) return;
    var seer = state.players.filter(function (p) {
      return p.alive && p.role === "vidente";
    })[0];
    if (!seer || !night.choices[seer.id]) return;
    var target = playerById(state, night.choices[seer.id]);
    /* La Vidente nunca se mira a sí misma ni a un muerto, aunque
       una elección vieja o manipulada lo intentara. */
    if (!target || !target.alive || target.id === seer.id) return;
    night.seerTarget = target.id;
    /* Sin pistas, la Vidente solo aprende identidad, nunca rastro. */
    night.seerType = cluesOn(state) &&
        night.options[seer.id] === "rastro"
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

  /* Votación privada entre lobos vivos: gana la presa más votada;
     empate o ningún voto, al azar entre las más votadas (o entre
     todas si nadie votó). Solo cae la elegida, salvo que la
     protección o la poción de vida la salven. */
  function finishVictimChoice(state, events, rng) {
    rng = rng || Math.random;
    var night = state.night;
    var options = night.victimOptions || [];
    if (!options.length) {
      setChosenHunt(state, null);
    } else {
      var tally = tallyVotes(night.victimVotes);
      var top = tally.top.filter(function (targetId) {
        return options.some(function (a) { return a.targetId === targetId; });
      });
      var chosenTarget = top.length
        ? top[Math.floor(rng() * top.length)]
        : options[Math.floor(rng() * options.length)].targetId;
      setChosenHunt(state, options.filter(function (a) {
        return a.targetId === chosenTarget;
      })[0]);
    }
    computeSeerResult(state);
    resolveSimultaneousNight(state, events, rng);
  }
  function maybeFinishVictimChoice(state, events, rng) {
    var night = state.night;
    if (!night || night.round !== 3) return false;
    var wolves = aliveWolves(state);
    if (!wolves.length ||
        !wolves.every(function (w) { return night.victimConfirmed[w.id]; }))
      return false;
    finishVictimChoice(state, events, rng);
    return true;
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
    /* La presa ya está elegida: un solo acierto era esa presa y,
       con varios aciertos distintos, la manada votó cuál cae. La
       protección y la poción de vida pueden salvar a la elegida;
       las demás presas sobreviven en silencio. */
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
       no-lobo vivo suma 1; cada fantasma del pueblo que completó
       su tarea difícil suma 1 y cada fantasma lobo que la
       completó resta 1. Dormir en casa, dejarla a medias o
       fallarla suma 0; el lobo vivo que finge tarea suma 0.
       Quien muere esta noche cuenta como vivo, porque hizo su
       tarea antes de caer. El neto nunca baja de 0 y el progreso
       contado y mostrado nunca pasa del objetivo (nada de
       «6 de 3»): solo se enseña el agregado, nunca quién sumó o
       restó. Nada se acumula de noches anteriores. */
    var tonightNet = 0;
    state.players.forEach(function (p) {
      if (p.alive && p.role === "lobo") return;
      var dest = night.destinations[p.id];
      if (!dest || dest === "casa") return;
      var game = night.minigames[p.id];
      if (!game || game.kind !== "tarea" || !game.success) return;
      tonightNet += !p.alive && p.role === "lobo" ? -1 : 1;
    });
    tonightNet = Math.max(0, tonightNet);
    state.tasks.progress = Math.min(tonightNet, state.tasks.goal);
    state.tasks.lastNight = state.nightNumber;
    var goalReached = tonightNet >= state.tasks.goal;
    if (goalReached)
      state.tasks.lastCompletedNight = state.nightNumber;
    /* Sabotaje de la manada, votado en Medianoche: si el pueblo
       llegó al objetivo esta noche, el sabotaje intentado fracasa
       y no se aplica su efecto; si no llegó, se aplica como
       siempre. Sin intento no hay nada que frenar. */
    state.sabotage.today = null;
    state.sabotage.blocked = null;
    /* El intento ya se cerró al empezar el minijuego
       (state.sabotage.attempted): aquí solo se decide si las
       tareas de esta noche lo frenan. */
    var sabotage = state.sabotage.attempted;
    if (sabotage && goalReached) {
      state.sabotage.blocked = sabotage;
      state.tasks.lastBlockedNight = state.nightNumber;
      state.tasks.blockedCount += 1;
    } else if (sabotage) {
      state.sabotage.today = sabotage;
    }
    resolveNight(state, events, rng);
  }

  function maybeAdvanceNight(state, events, rng) {
    var night = state.night;
    /* En cuanto confirman todos los vivos, se sigue al instante:
       del mapa al minijuego y del minijuego directo al amanecer.
       Los fantasmas juegan su tarea difícil a la vez, pero nunca
       bloquean: si no han confirmado, su elección vale igual en
       el mapa y su tarea sin terminar simplemente no suma. */
    var confirmed = night.round === 1 ? night.confirmed
      : night.confirmedGame;
    var alive = state.players.filter(function (p) { return p.alive; });
    if (!alive.length ||
        !alive.every(function (p) { return confirmed[p.id]; }))
      return false;
    if (night.round === 1) startGameRound(state, events, rng);
    else closeNightGames(state, events, rng);
    return true;
  }

  function advanceStep(state, events, rng) {
    var role = currentStepRole(state);
    /* Cupido se durmió sin elegir: el valle une a dos al azar
       antes de anunciar que los corazones han quedado unidos. */
    if (role === "cupido") ensureLovers(state, rng);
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
      /* Si cae un enamorado, su pareja muere de pena justo
         después, también de noche y también en clásico. */
      deaths = withLoversDeaths(state, resolveNightDeaths(night));
      killPlayers(state, deaths);
      state.phase = "dawn";
      state.afterHunter = "debate";
      var classicText = deaths.length
        ? "Amanece en el valle. Ha muerto " + state.deathsLast.map(function (d) {
            return d.name + ". Y era " + ROLES[d.role].name;
          }).join("; y también ha muerto ") + "."
        : "Amanece en el valle. Y esta vez… nadie ha muerto. El pueblo respira.";
      if (deaths.some(function (d) { return d.cause === "pena"; }))
        classicText += " El amor también mata. Alguien ha muerto de pena.";
      announce(state, events, classicText, "dawn",
        { deaths: state.deathsLast.length,
          pena: deaths.some(function (d) { return d.cause === "pena"; }) });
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
    /* Muerte de pena: la pareja de quien cae (caza o veneno)
       muere justo después, con su identidad sellada y sus
       últimas palabras como cualquier muerte de noche. */
    deaths = withLoversDeaths(state, deaths);

    var wolfKill = deaths.some(function (d) { return d.cause === "lobos"; });
    /* Solo hay «casi ataque» si nadie cayó por los lobos: si un
       lobo cazó bien y otro falló, muere la presa elegida y no se
       anuncia ningún fallo. Las demás presas cazadas tampoco se
       anuncian: sobreviven sin que el pueblo sepa quiénes fueron. */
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
      blocked: attackBlocked,
      /* Solo para generar pistas personales en el anfitrión: los
         intentos, destinos y presas supervivientes nunca viajan
         en la vista de ningún jugador. */
      attempts: attempts.map(function (a) {
        return {
          wolfId: a.wolfId, targetId: a.targetId, place: a.place,
          style: a.style, success: !!a.success,
          incomplete: !!a.incomplete,
          wolfZone: a.wolfZone || null, fakeZone: a.fakeZone || null
        };
      }),
      destinations: Object.assign({}, night.destinations),
      chosenTargetId: mainAttempt ? mainAttempt.targetId : null,
      successfulPreyIds: attempts.filter(function (a) {
        return a.success;
      }).map(function (a) { return a.targetId; })
    } : null;

    deaths.forEach(function (d) {
      var p = playerById(state, d.id);
      p.sealed = true;
      if (d.cause === "lobos" && night.huntStyle === "brutal")
        p.silenced = true;
    });
    killPlayers(state, deaths);
    state.hunterQueue = [];

    /* Sin tarjetas de testigo al amanecer: cada vivo recibirá una
       sola pista personal en la investigación, según dónde estuvo
       y qué pasó cerca. Así una presa superviviente no queda
       señalada ante el pueblo. */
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
       pistas en el lugar. Sin pistas no hay investigación ni
       autopsia: directo a sospechar y acusar, y la identidad
       sellada se abre sola al amanecer siguiente. */
    state.afterDeaths = cluesOn(state) &&
        (deaths.length ||
         (state.huntInfo && state.huntInfo.failed))
      ? "investigate" : "debate";
    state.deathQueue = deaths.map(function (d) {
      var p = playerById(state, d.id);
      return { id: d.id, cause: d.cause, sealed: p.sealed,
               silenced: !!p.silenced, hunterPending: false,
               shotDone: false };
    });
    /* Amanecer en dos momentos separados, en pantalla y en audio.
       Primero: tareas y sabotaje. Después: quién no ha despertado.
       Nada de mezclarlo en una tarjeta ni en un párrafo. Los dos
       momentos suenan con la voz misteriosa grabada: el primero
       con sus clips de tareas/sabotaje (narration.js) y el
       segundo con su clip de amanecer. */
    var sabToday = state.sabotage.today
      ? sabotageMetaFor(state, state.sabotage.today) : null;
    var sabBlocked = sabotageBlockedNow
      ? sabotageMetaFor(state, state.sabotage.blocked) : null;
    /* En pantalla: titular en grande, la explicación corta del
       efecto como subtítulo y el nombre del sabotaje en su chip
       (ui.js). El anuncio lleva nombre y efecto juntos para la
       voz del dispositivo si un clip fallara; la grabada dice lo
       mismo en tres clips (narration.js). */
    var tasksHeadline, tasksSubline, tasksAnnounce;
    if (sabBlocked) {
      tasksHeadline = "El pueblo completó sus tareas.";
      tasksSubline = "El sabotaje fracasó: " + sabBlocked.name + ".";
    } else if (sabToday) {
      tasksHeadline = "El pueblo no completó sus tareas.";
      tasksSubline = sabToday.effect;
      tasksAnnounce = tasksHeadline + " Sabotaje: " + sabToday.name +
        ". " + sabToday.effect;
    } else if (tasksDoneNow) {
      tasksHeadline = "El pueblo completó sus tareas.";
      tasksSubline = "No hubo sabotaje.";
    } else {
      tasksHeadline = "El pueblo no completó sus tareas.";
      tasksSubline = "No hubo sabotaje.";
    }
    if (!tasksAnnounce)
      tasksAnnounce = tasksHeadline + " " + tasksSubline;
    var wakeExtra = { deaths: deaths.length };
    var wakeText = "Amanece en el valle.";
    var wakeNote = "";
    if (unsealed.length) {
      wakeExtra.unsealed = true;
      wakeNote = "La identidad sellada se abre: " + unsealed.map(
        function (p) { return p.name + " era " + ROLES[p.role].name; }
      ).join("; ") + ".";
      wakeText += " " + wakeNote;
    }
    if (!deaths.length) {
      wakeText += " Todos han despertado.";
      if (almostAttack) {
        wakeExtra.almostAttack = true;
        /* Sin nombre ni lugar: nadie sabe quién fue atacado. */
        wakeNote = attackBlocked && !failedAttempts.length
          ? "Hubo un ataque, pero alguien lo impidió. El lobo falló."
          : "Alguien casi fue atacado. El lobo falló.";
        wakeText += " " + wakeNote;
      }
    } else {
      wakeText += " Alguien no ha despertado: " +
        state.deathsLast.map(function (d) { return d.name; }).join(" y ") + ".";
      if (deaths.some(function (d) { return d.cause === "pena"; })) {
        wakeExtra.pena = true;
        wakeText += " El amor también mata. Alguien ha muerto de pena.";
      }
      /* Sin nota de identidad sellada bajo el nombre: esa
         explicación va una sola vez, en la tarjeta sellada de
         la revelación, después de las últimas palabras. Aquí
         solo quién no ha despertado, en pantalla y en la voz. */
      wakeNote = "";
    }
    state.dawnStage = "tasks";
    state.dawnInfo = {
      tasksHeadline: tasksHeadline,
      tasksSubline: tasksSubline,
      tasksDone: tasksDoneNow,
      sabotage: state.sabotage.today,
      sabotageBlocked: sabotageBlockedNow ? state.sabotage.blocked : null,
      wakeText: wakeText,
      wakeExtra: wakeExtra,
      wakeNote: wakeNote,
      almostAttack: almostAttack,
      /* Solo para el anfitrión: qué identidades selladas se
         abren en el momento de despertar. La vista no lo envía
         en el momento de tareas (viewFor lo retiene). */
      unsealedIds: unsealed.map(function (p) { return p.id; })
    };
    announce(state, events,
      tasksAnnounce,
      "dawn-tasks", {
        tasksDone: tasksDoneNow,
        sabotage: state.sabotage.today,
        sabotageBlocked: sabotageBlockedNow ? state.sabotage.blocked : null,
        cluesEnabled: cluesOn(state)
      });
  }

  /* Segundo momento del amanecer: quién no ha despertado, en
     grande y con su clip. Sin muertes se abre la puerta «Listo»
     de los vivos; con muerte sigue solo tras el nombre. */
  function advanceDawnToWake(state, events) {
    if (state.phase !== "dawn" || state.dawnStage !== "tasks") return;
    state.dawnStage = "wake";
    var info = state.dawnInfo || {};
    announce(state, events,
      info.wakeText || "Amanece en el valle.",
      "dawn", info.wakeExtra || { deaths: state.deathsLast.length });
    if (!state.deathsLast.length) openGate(state, aliveIds(state), {});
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
    if (state.deathCurrent.cause === "pena") {
      announce(state, events,
        "El amor también mata. " + p.name + " ha muerto de pena.",
        "pena");
    } else if (state.deathCurrent.cause === "votacion") {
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
    state.lastWordsVoice = null;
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

  /* Tras leer en alto el texto escrito: se anuncia su acción y
     se revela su carta, en ese orden. */
  function finishLastWordsVoice(state, events) {
    if (!state.lastWordsVoice) return false;
    state.lastWordsVoice = null;
    if (state.lastWords)
      announce(state, events, state.lastWords.text,
        "lastwords-result", { power: state.lastWords.power });
    showRevealCard(state, events);
    return true;
  }

  function advanceDeath(state, events) {
    var current = state.deathCurrent;
    if (!current) { finishDeaths(state, events); return; }
    if (state.phase === "cinematic") {
      enterDeathCurrent(state, events);
      return;
    }
    if (state.phase === "lastwords") {
      if (!finishLastWordsVoice(state, events))
        showRevealCard(state, events);
    } else if (state.phase === "revealcard") {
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
        (cluesOn(state)
          ? " se sabrá con 2 autopsias o mañana al amanecer."
          : " se sabrá mañana al amanecer."),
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
    /* Cerrar mercado aplicado: ese día el pueblo no tiene pistas.
       No hay investigación, ni resultado, ni Ver pistas: directo
       a sospechar y acusar, dicho claro en pantalla y con el clip
       del mercado antes del de debate. La identidad sellada se
       abre al amanecer siguiente, como ya estaba previsto. Si las
       tareas frenaron el sabotaje, today es null y hay pistas
       como siempre. */
    if (valle(state) && !cluesOn(state) &&
        (state.afterDeaths === "investigate" ||
         state.afterDeaths === "debate")) {
      /* Sin pistas: nada de investigación, autopsia ni ronda de
         pruebas. Directo a sospechar y acusar; la identidad
         sellada se abre sola al amanecer siguiente. */
      state.investigation = null;
      state.evidenceRound = null;
      startDebate(state, events, prefix);
    } else if (valle(state) && state.sabotage.today === "mercado" &&
        (state.afterDeaths === "investigate" ||
         state.afterDeaths === "debate")) {
      state.investigation = null;
      state.evidenceRound = null;
      startDebate(state, events,
        (prefix || "") +
        "El mercado está cerrado: hoy el pueblo no tiene pistas. " +
        "Sin Ver pistas, directo a sospechar y acusar. " +
        (sealedPlayers(state).length
          ? "La identidad sellada se sabrá mañana al amanecer. "
          : ""),
        { mercadoClosed: true });
    } else if (state.afterDeaths === "investigate" && state.huntInfo) {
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
    if (!cluesOn(state)) {
      /* Sin pistas no hay investigación ni autopsia. */
      state.investigation = null;
      startDebate(state, events, prefix);
      return;
    }
    state.phase = "investigate";
    state.investigation = { choices: {}, confirmed: {},
                            day: state.nightNumber };
    var sealed = sealedPlayers(state);
    var text = (prefix || "") +
      "Cada uno recibirá una pista según dónde estuvo anoche.";
    if (sealed.length)
      text += " Si ayudas en la autopsia de " + sealed.map(function (p) {
        return p.name + " (" + (state.autopsyCounts[p.id] || 0) + "/2)";
      }).join(", ") +
        ", sabrás si era lobo o pueblo en vez de recoger tu pista." +
        " Con 2 autopsias, su identidad se abre.";
    if (state.sabotage.today === "faroles")
      text += " Los faroles están apagados: las pistas son más borrosas," +
        " pero la autopsia sigue clara.";
    announce(state, events, text, "investigate",
      { failedHunt: !!(state.huntInfo && state.huntInfo.failed) });
  }

  function otherZone(rng, exclude) {
    var pool = config.PUBLIC_PLACES.map(function (p) { return p.id; })
      .filter(function (id) { return exclude.indexOf(id) < 0; });
    return pool[Math.floor(rng() * pool.length)];
  }

  /* Pista personal ambigua: una zona, dos zonas o dos nombres.
     Nunca dice «X es el lobo» y nunca nombra a una presa que
     sobrevivió. La caza engañosa planta la misma clase de frase
     hacia una zona falsa (o una pareja falsa), con la misma pinta. */
  function cluePairZones(zone, rng) {
    return shuffle([zone, otherZone(rng, [zone])], rng);
  }
  function clueSuspectPair(state, investigator, attempt, fake, rng) {
    var hunt = state.huntInfo || {};
    var preyIds = {};
    (hunt.successfulPreyIds || []).forEach(function (id) {
      preyIds[id] = true;
    });
    if (hunt.chosenTargetId) preyIds[hunt.chosenTargetId] = true;
    if (hunt.poisonVictimId) preyIds[hunt.poisonVictimId] = true;
    var culprit = playerById(state, attempt.wolfId);
    var candidates = alivePlayers(state).filter(function (p) {
      return p.id !== investigator.id && !preyIds[p.id] &&
        (fake ? p.role !== "lobo" : p.id !== attempt.wolfId);
    });
    if (!candidates.length) return null;
    var preferred = candidates.filter(function (p) {
      return (hunt.destinations && hunt.destinations[p.id] === attempt.place) ||
        p.home === (fake ? attempt.fakeZone : attempt.wolfZone) ||
        (culprit && p.home === culprit.home);
    });
    var pool = preferred.length ? preferred : candidates;
    var decoy = pool[Math.floor(rng() * pool.length)];
    if (fake) {
      var rest = candidates.filter(function (p) { return p.id !== decoy.id; });
      if (!rest.length) return null;
      var second = rest[Math.floor(rng() * rest.length)];
      return shuffle([decoy, second], rng);
    }
    if (!culprit || !culprit.alive) return null;
    return shuffle([culprit, decoy], rng);
  }
  function personalClueFor(state, investigator, rng) {
    if (!cluesOn(state)) return null; /* sin pistas, no hay pista */
    rng = rng || Math.random;
    var hunt = state.huntInfo || {};
    var attempts = hunt.attempts || [];
    var destinations = hunt.destinations ||
      (state.night && state.night.destinations) || {};
    var dest = destinations[investigator.id] || "casa";
    var faroles = state.sabotage.today === "faroles";
    var effectText = "Si la muestras, todos verán esta pista.";
    if (!attempts.length) {
      if (hunt.poisonVictimId) {
        var poisonDest = destinations[hunt.poisonVictimId] || "casa";
        return {
          type: "pista", icon: "bruja", title: "Hierbas amargas",
          text: dest !== "casa" && dest === poisonDest
            ? "Olía a hierbas amargas cerca de " + placeName(dest) +
              ": esa muerte no fue una caza."
            : "No hubo huellas de lobo cerca de " +
              (dest === "casa" ? "tu casa" : placeName(dest)) +
              ": la muerte huele a veneno.",
          effectText: effectText, effect: { kind: "none" }
        };
      }
      var wolf = aliveWolves(state)[0];
      var fallback = wolf ? cluePairZones(wolf.home, rng)
        : cluePairZones("plaza", rng);
      return {
        type: "pista", icon: "huella", title: "Huellas borrosas",
        text: "Alguien que vive cerca de " + placeName(fallback[0]) +
          " o de " + placeName(fallback[1]) + " no durmió en casa.",
        effectText: effectText,
        effect: { kind: "zonesPlus", zones: fallback, points: 1 }
      };
    }
    var nearby = attempts.filter(function (a) { return a.place === dest; });
    var chosen = attempts.filter(function (a) {
      return a.targetId === hunt.chosenTargetId;
    })[0];
    var attempt = nearby.filter(function (a) {
      return a.targetId === hunt.chosenTargetId;
    })[0] || nearby[0] || chosen || attempts[0];
    var near = dest !== "casa" && attempt.place === dest;
    var fake = attempt.style === "enganosa";
    var signalZone = fake ? attempt.fakeZone : attempt.wolfZone;
    if (!signalZone) signalZone = attempt.place;
    var roll = rng();
    if (near && roll < 0.34) {
      var pair = clueSuspectPair(state, investigator, attempt, fake, rng);
      if (pair) {
        return {
          type: "pista", icon: "eyeOff", title: "Dos sombras",
          text: "Entre " + pair[0].name + " y " + pair[1].name +
            ", alguien salió huyendo de " + placeName(attempt.place) + ".",
          effectText: effectText,
          effect: {
            kind: "pairPlus",
            targetIds: pair.map(function (p) { return p.id; }),
            points: 1
          }
        };
      }
    }
    if (!near && dest !== "casa" && roll < 0.45 &&
        dest !== attempt.place) {
      var route = shuffle([dest, attempt.place], rng);
      return {
        type: "pista", icon: "huella", title: "Huellas entre lugares",
        text: "Huellas entre " + placeName(route[0]) + " y " +
          placeName(route[1]) + ": alguien pasó por ahí anoche.",
        effectText: effectText,
        effect: { kind: "zonesPlus", zones: route, points: 1 }
      };
    }
    var clearZone = near && attempt.style === "brutal" && !faroles;
    if (clearZone) {
      return {
        type: "pista", icon: "huella", title: "Barro en las botas",
        text: signalZone === attempt.place
          ? "Huellas alrededor de " + placeName(attempt.place) +
            ": el rastro se pierde entre sus casas."
          : "Huellas entre " + placeName(attempt.place) +
            " y las casas de " + placeName(signalZone) + ".",
        effectText: effectText,
        effect: { kind: "zonePlus", zone: signalZone, points: 1 }
      };
    }
    var pairZones = cluePairZones(signalZone, rng);
    var nearText = null;
    if (near) {
      var decoyZone = otherZone(rng, [signalZone, attempt.place]);
      pairZones = shuffle([signalZone, decoyZone], rng);
      nearText = signalZone === attempt.place
        ? "Una sombra se perdió entre las casas de " +
          placeName(attempt.place) + " o camino de " +
          placeName(decoyZone) + "."
        : "Una sombra cruzó de " + placeName(attempt.place) +
          " hacia " + placeName(pairZones[0]) + " o " +
          placeName(pairZones[1]) + ".";
    }
    return {
      type: "pista", icon: near ? "eyeOff" : "huella",
      title: near ? "Una sombra" : "No durmió en casa",
      text: near
        ? nearText
        : "Alguien que vive cerca de " + placeName(pairZones[0]) +
          " o de " + placeName(pairZones[1]) + " no durmió en casa.",
      effectText: effectText,
      effect: { kind: "zonesPlus", zones: pairZones, points: 1 }
    };
  }

  function resolveInvestigation(state, events, rng) {
    rng = rng || Math.random;
    var inv = state.investigation || { choices: {} };
    var unsealedNow = [];
    alivePlayers(state).forEach(function (p) {
      var choice = inv.choices[p.id];
      if (choice && choice.choice === "autopsia") {
        var body = playerById(state, choice.target) ||
          sealedPlayers(state)[0];
        if (body) {
          state.autopsyCounts[body.id] =
            (state.autopsyCounts[body.id] || 0) + 1;
          if (body.sealed && state.autopsyCounts[body.id] >= 2) {
            body.sealed = false;
            unsealedNow.push(body);
          }
          /* Clara siempre, también con los faroles apagados. */
          var team = body.role === "lobo" ? "lobos" : "pueblo";
          addEvidence(state, p.id, {
            type: "autopsia", icon: "prueba", title: "Autopsia",
            text: team === "lobos"
              ? body.name + " era lobo. Ya no puede cazar: buscad a su manada."
              : body.name + " era del pueblo. No era el lobo que buscáis.",
            effectText: "Si la muestras, todos verán esta pista.",
            effect: { kind: "teamReveal", targetId: body.id, team: team }
          });
          return;
        }
      }
      /* Sin elección, con elección de pista o si se acabó el
         tiempo: tu pista personal, según dónde estuviste. */
      addEvidence(state, p.id, personalClueFor(state, p, rng));
    });
    state.investigation = null;
    if (unsealedNow.length) {
      announce(state, events,
        "La autopsia desella la identidad: " +
        unsealedNow.map(function (p) {
          return p.name + " era " + ROLES[p.role].name;
        }).join("; ") + ".", "unsealed");
    }
    /* Resultado: cada vivo lee su pista y toca «Listo». Sin reloj:
       se sigue cuando estén todos los vivos. Los fantasmas no
       reciben pista y nunca dan el listo. */
    state.phase = "resultado";
    openGate(state, aliveIds(state), {});
    announce(state, events, "Leed vuestra pista.", "resultado");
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
        if (valle(state) && state.dawnStage === "tasks") {
          /* Forzar en el primer momento pasa al segundo, no se
             salta los dos de golpe. */
          advanceDawnToWake(state, events);
        } else if (valle(state)) {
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
           del debate: informan la sospecha. Con Cerrar mercado
           aplicado nunca se llega aquí: finishDeaths salta la
           investigación entera y va directo a sospechar. */
        startEvidenceRound(state, events);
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
     ve en grande en todos los dispositivos y quien la mostró toca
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

  function startDebate(state, events, prefix, extra) {
    if (valle(state)) {
      /* Sospechar y acusar, en una sola fase: se habla en persona,
         se marca de quién se sospecha y se acusa con el botón.
         Al acabarse el tiempo se pasa solo a lo siguiente. */
      startAccusation(state, events, prefix, extra);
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
  function startAccusation(state, events, prefix, extra) {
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
        ? " La campana falsa os deja solo 10 segundos."
        : state.sabotage.today === "faroles"
          ? cluesOn(state)
            ? " Los faroles están apagados: nadie verá los votos " +
              "de los demás hasta el resultado final."
            : " Los faroles están apagados: nadie ve las sospechas " +
              "de los demás ni verá los votos en vivo; solo el " +
              "resultado final."
          : !cluesOn(state) && state.sabotage.today === "mercado"
            ? " El mercado está cerrado: hoy no habrá defensa; " +
              "directo a votar."
            : "");
    var cursed = alivePlayers(state).filter(function (p) {
      return cursedToday(state, p.id);
    });
    var blessed = alivePlayers(state).filter(function (p) {
      return blessedToday(state, p.id);
    });
    if (cursed.length)
      text += " " + cursed.map(function (p) { return p.name; }).join(", ") +
        " no puede acusar ni votar hoy (maldición).";
    if (blessed.length)
      text += " " + blessed.map(function (p) { return p.name; }).join(", ") +
        " no puede ser acusado hoy (bendición).";
    announce(state, events, text, "debate", extra);
  }

  function resolveAccusation(state, events) {
    var tally = tallyVotes(state.accusations);
    if (tally.top.length === 1 && tally.best >= 2) {
      var accused = playerById(state, tally.top[0]);
      if (accused && accused.alive) {
        if (noDefenseToday(state)) {
          /* Cerrar mercado sin pistas: no hay defensa. El acusado
             no puede hablar y se pasa directo a votar. */
          startVote(state, events, null,
            accused.name + " está acusado, pero el mercado está " +
            "cerrado: hoy no hay defensa. Directo a votar. ");
          return;
        }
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

  function startVote(state, events, candidates, prefix) {
    state.votes = {};
    state.voteConfirmed = {};
    state.interrogationId = null;
    var farolesNote = valle(state) &&
        state.sabotage.today === "faroles"
      ? " Faroles apagados: nadie ve los votos de los demás " +
        "hasta el resultado final."
      : "";
    var cursedNames = alivePlayers(state).filter(function (p) {
      return cursedToday(state, p.id);
    }).map(function (p) { return p.name; });
    var cursedNote = cursedNames.length
      ? " " + cursedNames.join(", ") +
        " está maldito: hoy no puede votar."
      : "";
    if (candidates && candidates.length) {
      state.phase = "runoff";
      state.runoffCandidates = candidates.slice();
      var names = candidates.map(function (id) { return playerById(state, id).name; });
      announce(state, events,
        "Empate entre " + names.join(" y ") + ". Votad otra vez." +
        farolesNote + cursedNote,
        "runoff");
    } else {
      state.phase = "vote";
      state.runoffCandidates = null;
      announce(state, events,
        (prefix || "") + "¿A quién votáis?" + farolesNote + cursedNote,
        "vote");
    }
  }

  function resolveVote(state, events, rng) {
    /* Solo cuentan votos válidos: vivo que vota a otro vivo y
       sin maldición. Cualquier voto imposible se limpia antes de
       contar y de enseñar el resultado final. */
    Object.keys(state.votes).forEach(function (voterId) {
      var voter = playerById(state, voterId);
      var target = playerById(state, state.votes[voterId]);
      if (!voter || !voter.alive || cursedToday(state, voterId) ||
          !target || !target.alive || target.id === voterId)
        delete state.votes[voterId];
    });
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
    /* Si el pueblo elimina a un enamorado, su pareja muere de
       pena justo después, con últimas palabras en el mapa. */
    var voteDeaths = withLoversDeaths(state,
      [{ id: victim.id, cause: "votacion" }]);
    killPlayers(state, voteDeaths);
    if (valle(state)) {
      state.hunterQueue = [];
      state.afterDeaths = "night";
      state.deathQueue = voteDeaths.map(function (d) {
        return { id: d.id, cause: d.cause,
          sealed: false, silenced: false, hunterPending: false,
          shotDone: false };
      });
      startDeathSequence(state, events);
    } else {
      state.afterHunter = "night";
      state.phase = "verdict";
      var verdictText = "El pueblo ha decidido. " + victim.name +
        " queda eliminado. Y era " + ROLES[victim.role].name + ".";
      voteDeaths.filter(function (d) {
        return d.cause === "pena";
      }).forEach(function (d) {
        var partner = playerById(state, d.id);
        verdictText += " El amor también mata: " + partner.name +
          " ha muerto de pena. Y era " + ROLES[partner.role].name + ".";
      });
      announce(state, events, verdictText, "verdict-eliminated",
        { pena: voteDeaths.some(function (d) {
            return d.cause === "pena"; }) });
    }
  }

  function gameOver(state, events, winner, prefix) {
    state.phase = "over";
    state.winner = winner;
    state.players.forEach(function (p) { p.sealed = false; });
    var text, cue;
    if (winner === "enamorados") {
      var names = (state.lovers || []).map(function (id) {
        var p = playerById(state, id);
        return p ? p.name : "";
      }).filter(Boolean);
      text = (names.length === 2
        ? names[0] + " y " + names[1] +
          " quedan solos en el valle. "
        : "") + "¡Ganan los enamorados!";
      cue = "victory-enamorados";
    } else if (winner === "lobos") {
      text = "Los lobos igualan en número al pueblo. La manada se queda con Wolf Valley. ¡Ganan los lobos!";
      cue = "victory-lobos";
    } else {
      text = "Ya no queda ningún lobo con vida. El valle puede dormir tranquilo. ¡Gana el pueblo!";
      cue = "victory-pueblo";
    }
    announce(state, events, (prefix || "") + text, cue);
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
       hacer nada más que tocar «Listo». El susurro del fantasma no
       tapa el listo de nadie y sigue valiendo mientras el pueblo
       debate o acusa. */
    if (state.gate && ["gateReady", "whisper"]
        .indexOf(action.kind) < 0)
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

      /* --- Cupido: une a dos enamorados la primera noche --- */
      case "cupid": {
        if (me.role !== "cupido" || !me.alive)
          return fail("Solo Cupido une corazones.");
        if (state.nightNumber !== 1 || state.phase !== "night")
          return fail("Cupido solo actúa la primera noche.");
        var targets = Array.isArray(action.targets)
          ? action.targets : [];
        if (targets.length !== 2 || targets[0] === targets[1])
          return fail("Elige a dos personas distintas.");
        var loversOk = targets.every(function (id) {
          var p = playerById(state, id);
          return p && p.alive;
        });
        if (!loversOk) return fail("Los enamorados tienen que estar vivos.");
        if (valle(state)) {
          /* En su pantalla camuflada de Medianoche: puede
             cambiar de idea hasta confirmar su movimiento. */
          if (!state.night || state.night.round !== 1)
            return fail("Ya es tarde para unir corazones.");
          if (state.night.confirmed[playerId])
            return fail("Ya confirmaste tu movimiento.");
          setLovers(state, targets[0], targets[1]);
          state.night.acted[playerId] = true;
          return { ok: true, events: events };
        }
        /* En clásico, en su turno de noche, antes que nadie. */
        if (currentStepRole(state) !== "cupido")
          return fail("No es tu turno, Cupido.");
        setLovers(state, targets[0], targets[1]);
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
        if (night.round === 3)
          return fail("La noche sigue en silencio.");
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
           El fantasma elige un lugar público para su tarea difícil
           en el mismo mapa: sin persona, sin sabotaje y sin dormir
           en casa. Confirmar no bloquea a nadie: la ronda cierra
           cuando confirman los vivos. */
        if (!me.alive) {
          if (action.destination !== undefined &&
              action.destination !== null) {
            var ghostPlace = config.PUBLIC_PLACES.filter(function (pl) {
              return pl.id === action.destination;
            })[0];
            if (!ghostPlace)
              return fail("Elige un lugar del valle para ayudar.");
            night.destinations[playerId] = ghostPlace.id;
          }
          if (action.option !== undefined && action.option !== null &&
              action.option !== "espera")
            return fail("Los fantasmas solo hacen su tarea.");
          if (action.target !== undefined && action.target !== null)
            return fail("Los fantasmas no señalan a nadie de noche.");
          if (action.sabotage !== undefined ||
              action.saveIfAttacked !== undefined)
            return fail("Los fantasmas solo hacen su tarea.");
          night.options[playerId] = "espera";
          night.acted[playerId] = true;
          if (action.kind === "nightMove") {
            var ghostError = validateNightConfirm(state, me);
            if (ghostError) return fail(ghostError);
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
          /* null guardado = «Sin sabotaje» elegido a propósito;
             sin clave = aún no ha elegido. La manada distingue
             las dos cosas en su pantalla. */
          night.sabotageVotes[playerId] = action.sabotage || null;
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
          /* Sin pistas, la Vidente solo aprende identidad. */
          night.options[playerId] = !cluesOn(state) &&
              me.role === "vidente" && action.option === "rastro"
            ? "identidad" : action.option;
        }
        if (action.target !== undefined) {
          var targetId = action.target || null;
          var tgt = targetId ? playerById(state, targetId) : null;
          if (targetId && (!tgt || !tgt.alive))
            return fail("Esa persona no está viva.");
          if (targetId && me.alive &&
              (me.role === "aldeano" || me.role === "cazador" ||
               me.role === "cupido")) {
            /* Sin vigilar: aldeano y Cazador no eligen a nadie.
               Cupido elige a sus dos enamorados con su acción
               propia, no con este objetivo único. */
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
           lo declara el minijuego de cada dispositivo. */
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
        if (!valle(state) || state.phase !== "night" ||
            state.night.round === 3)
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
      case "victimVote": {
        if (!valle(state) || state.phase !== "night" ||
            !state.night || state.night.round !== 3)
          return fail("Ahora la manada no elige presa.");
        if (!me.alive || me.role !== "lobo")
          return fail("Solo los lobos vivos eligen la presa.");
        if (state.night.victimConfirmed[playerId])
          return fail("Ya confirmaste tu elección.");
        var optionOk = (state.night.victimOptions || []).some(function (a) {
          return a.targetId === action.target;
        });
        if (!optionOk) return fail("Esa presa no fue cazada esta noche.");
        state.night.victimVotes[playerId] = action.target;
        return { ok: true, events: events };
      }
      case "victimConfirm": {
        if (!valle(state) || state.phase !== "night" ||
            !state.night || state.night.round !== 3)
          return fail("Ahora la manada no elige presa.");
        if (!me.alive || me.role !== "lobo")
          return fail("Solo los lobos vivos eligen la presa.");
        if (!state.night.victimVotes[playerId])
          return fail("Elige primero qué presa cae.");
        state.night.victimConfirmed[playerId] = true;
        maybeFinishVictimChoice(state, events, rng);
        return { ok: true, events: events };
      }
      case "witchDecision": {
        return fail("La Bruja decide en Medianoche, antes de la caza.");
      }

      /* --- Investigación y pruebas --- */
      case "investigate": {
        if (!cluesOn(state))
          return fail("Sin pistas no hay investigación ni autopsia.");
        if (!valle(state) || state.phase !== "investigate")
          return fail("Ahora no se investiga.");
        if (!me.alive)
          return fail("Los muertos no investigan ni dan el listo.");
        if (me.alive) {
          var chosenInvestigation = action.choice || "pista";
          var valid = config.INVESTIGATIONS.some(function (i) {
            return i.id === chosenInvestigation;
          });
          if (!valid) return fail("Recoge tu pista o ayuda en la autopsia.");
          var bodyTarget = null;
          if (chosenInvestigation === "autopsia") {
            var sealed = sealedPlayers(state);
            bodyTarget = action.target &&
              sealed.some(function (p) { return p.id === action.target; })
              ? action.target
              : (sealed[0] ? sealed[0].id : null);
            if (!bodyTarget)
              return fail("No hay identidad sellada que autopsiar.");
          }
          state.investigation.choices[playerId] =
            { choice: chosenInvestigation, target: bodyTarget };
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
        if (cursedToday(state, playerId))
          return fail("Estás maldito: hoy no puedes acusar ni votar.");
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
        /* Maldito: no puede acusar ni votar, pero sí confirmar
           «no acuso» para que la fase pueda seguir. */
        if (accusedId && cursedToday(state, playerId))
          return fail("Estás maldito: hoy no puedes acusar ni votar.");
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
        } else if (cursedToday(state, playerId)) {
          delete state.suspicions[playerId];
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
        /* Un susurro por ronda, a cualquier persona viva, mientras
           el pueblo debate o acusa (también en el modo clásico). */
        if (state.phase !== "debate" && state.phase !== "acusacion")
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
        if (cursedToday(state, playerId))
          return fail("Estás maldito: hoy no puedes acusar ni votar.");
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
        if (cursedToday(state, playerId)) {
          /* Confirmar sin votar: reconoce la maldición para que
             la votación no se quede esperando a quien no puede
             votar. No es un voto y no cuenta en el recuento. */
          delete state.votes[playerId];
        } else if (!state.votes[playerId]) {
          return fail("Señala primero a un sospechoso.");
        }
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
        if (state.lastWordsVoice)
          return fail("Tus últimas palabras ya se están leyendo.");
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
        /* Poderes claros, sin puntos: maldecir impide acusar y
           votar, bendecir impide ser acusado y acusar señala.
           De noche valen hoy; de día, en la próxima acusación. */
        var effectDay = duringDay
          ? state.nightNumber + 1 : state.nightNumber;
        var whenText = duringDay ? "mañana" : "hoy";
        var resultText = "";
        if (power === "maldecir") {
          state.cursed[chosen.id] = effectDay;
          resultText = me.name + " maldice a " + chosen.name +
            ": no podrá acusar ni votar " + whenText + ".";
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
        /* Texto escrito opcional, además del poder: corto, en una
           línea. Si lo hay, el dispositivo del narrador lo lee en
           alto con la voz del sistema y solo después se revela su
           carta y su acción. Sin texto, el flujo es el de siempre. */
        var writtenText = String(action.text || "")
          .replace(/\s+/g, " ").trim()
          .slice(0, config.LAST_WORDS_TEXT_MAX);
        state.lastWords = {
          playerId: me.id, name: me.name, power: power,
          targetId: chosen ? chosen.id : null,
          targetName: chosen ? chosen.name : null,
          text: resultText, writtenText: writtenText || null,
          day: state.nightNumber
        };
        if (writtenText) {
          state.lastWordsVoiceSeq += 1;
          state.lastWordsVoice = {
            playerId: me.id, name: me.name, text: writtenText,
            seq: state.lastWordsVoiceSeq
          };
          announce(state, events, writtenText, "lastwords-written", {
            deviceSpeech: true, writtenText: writtenText,
            byName: me.name
          });
          return { ok: true, events: events };
        }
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
          /* Si la bala da a un enamorado, su pareja muere de
             pena justo después (y si es el Cazador, disparará
             a su vez: la cadena sigue sin bucles). */
          var shotDeaths = withLoversDeaths(state,
            [{ id: target.id, cause: "cazador" }]);
          killPlayers(state, shotDeaths);
          state.hunterQueue = [];
          shotDeaths.forEach(function (d, i) {
            state.deathQueue.splice(1 + i, 0, {
              id: d.id, cause: d.cause, sealed: false,
              silenced: false, hunterPending: false, shotDone: false
            });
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
        var classicShotDeaths = withLoversDeaths(state,
          [{ id: target.id, cause: "cazador" }]);
        killPlayers(state, classicShotDeaths);
        state.hunterQueue = prevQueue.concat(state.hunterQueue);
        var shotText = "¡Bang! El Cazador dispara a " + target.name +
          ". Y era " + ROLES[target.role].name + ".";
        classicShotDeaths.filter(function (d) {
          return d.cause === "pena";
        }).forEach(function (d) {
          var partner = playerById(state, d.id);
          shotText += " El amor también mata: " + partner.name +
            " ha muerto de pena. Y era " + ROLES[partner.role].name + ".";
        });
        announce(state, events, shotText, "hunter-result",
          { pena: classicShotDeaths.some(function (d) {
              return d.cause === "pena"; }) });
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
      /* Fantasma: tarea difícil en un lugar público. Sin lugar
         elegido (o casa), ayuda en el lugar de su casa. */
      if (!night.destinations[me.id] ||
          night.destinations[me.id] === "casa")
        night.destinations[me.id] = me.home;
      night.options[me.id] = "espera";
      delete night.choices[me.id];
      return null;
    }
    if (!night.destinations[me.id]) night.destinations[me.id] = "casa";
    if (me.role === "cupido" && state.nightNumber === 1 && !state.lovers)
      return "Elige a dos enamorados antes de confirmar: puedes ser uno de ellos.";
    if (me.role === "lobo" && night.destinations[me.id] === "casa")
      return "Los lobos no duermen en casa: elige un lugar del valle.";
    /* El lobo elige presa en el minijuego, entre quien esté en su
       lugar; en el mapa solo elige dónde ir. */
    var chosenPerson = night.choices[me.id]
      ? playerById(state, night.choices[me.id]) : null;
    if (me.role === "vidente" && chosenPerson &&
        (!chosenPerson.alive || chosenPerson.id === me.id))
      return "Elige a otra persona viva para mirar: nunca a ti misma.";
    if (me.role === "bruja" && night.options[me.id] === "veneno" &&
        chosenPerson &&
        (!chosenPerson.alive || chosenPerson.id === me.id))
      return "Elige a otra persona viva para envenenar o guarda el veneno.";
    if (me.role === "protector" && chosenPerson && !chosenPerson.alive)
      return "Elige a una persona viva para proteger.";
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
    /* Amanecer: el momento de tareas avanza solo al de despertar,
       y con muerte el nombre avanza solo, sin puerta «Listo».
       Sin muertes la puerta ya está abierta en el segundo momento. */
    var dawnDeathAuto = state.phase === "dawn" &&
      (state.dawnStage === "tasks" || state.deathsLast.length > 0);
    if (!force && isGatedPhase(state.phase) && !dawnDeathAuto) {
      openGate(state, gateRequiredFor(state), gatePreReadyFor(state));
      return { ok: true, events: events };
    }
    if (force && isGatedPhase(state.phase)) {
      advanceGatedPhase(state, events, rng);
      return { ok: true, events: events };
    }
    switch (state.phase) {
      case "intro":
        /* La explicación terminó (o el anfitrión la saltó): a
           repartir como siempre. */
        startReveal(state, events);
        break;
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
          else if (state.night.round === 3)
            finishVictimChoice(state, events, rng);
          else closeNightGames(state, events, rng);
        } else {
          var role = currentStepRole(state);
          if (role === "lobo") finishWolfStep(state, events, rng);
          else advanceStep(state, events, rng);
        }
        break;
      }
      case "dawn":
        /* Dos momentos: tareas y después quién despierta. Con
           muerte el nombre avanza solo; sin muertes manda la
           puerta «Listo» del segundo momento. */
        if (valle(state) && state.dawnStage === "tasks")
          advanceDawnToWake(state, events);
        else if (valle(state)) {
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
        /* Si el narrador estaba leyendo su texto, al acabar se
           anuncia su acción y se gira su carta. */
        if (finishLastWordsVoice(state, events)) break;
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
      case "intro":
        /* Tiempo de leer el resumen en pantalla si la voz está
           apagada; con voz, el anfitrión espera a la narración y
           solo deja un respiro (app.js). El anfitrión puede
           saltarla en cualquier momento. */
        return 30;
      case "reveal": return 0;
      case "countdown": return T.countdown;
      case "night":
        if (valle(state) && state.night && state.night.round === 3)
          return scaled(T.victimChoice, 10);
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
        /* Primer momento (tareas): unos segundos en grande.
           Segundo: con muerte avanza solo; sin muertes, «Listo». */
        if (state.dawnStage === "tasks") return scaled(T.dawnTasks, 4);
        return state.deathsLast.length ? scaled(T.dawnDeath, 4) : 0;
      case "cinematic": return scaled(T.cinematic, 3);
      case "revealcard":
        return state.deathCurrent && state.deathCurrent.hunterPending
          ? scaled(T.hunter, 12) : scaled(T.revealCard, 3);
      case "investigate": return scaled(T.investigate, 10);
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
      case "vote": return scaled(T.vote, 10);
      case "runoff": return scaled(T.runoff, 10);
      /* Votar también sigue el ritmo: 28 s tranquilo, 20 normal,
         13 rápido. Al acabarse se sigue solo. */
      case "lastwords":
        /* Leyendo su texto en alto: tiempo según lo largo que sea
           (el reloj además espera a que la voz termine). */
        if (state.lastWordsVoice)
          return Math.max(4, Math.min(16,
            Math.ceil(state.lastWordsVoice.text.length / 11) + 2));
        return scaled(T.lastWords, 10);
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
    /* Faroles sin pistas: mientras se sospecha y se acusa, los
       recuentos no viajan en ninguna vista (tampoco al narrador).
       Tu propia marca sí, en tu vista privada. */
    var hideSuspicions = suspicionsHidden(state);
    /* Faroles con y sin pistas: en votación y segunda votación
       los votos ajenos y su recuento no viajan en ninguna vista.
       Solo queda tu voto, en tu vista privada, y el agregado de
       cuántos ya confirmaron. El resultado final sí se enseña. */
    var hideVotes = votesHidden(state);
    var voteConfirmedCount = alivePlayers(state).filter(function (p) {
      return state.voteConfirmed[p.id];
    }).length;
    var totals = hideSuspicions ? {} : suspicionCounts(state);

    /* Amanecer sin filtración: en el primer momento (tareas y
       sabotaje) la vista de cada jugador sigue como al caer la
       noche. Quien ha muerto esta noche figura vivo, su muerte
       no viaja en deathsLast y la identidad sellada que se abre
       hoy sigue sellada. Todo eso llega en el segundo momento,
       al despertar, ni un segundo antes. El narrador que solo
       narra ya ve todos los roles por diseño y queda fuera de
       esta retención; el anfitrión que juega, no. */
    var dawnHeld = !narrator && state.phase === "dawn" &&
      state.dawnStage === "tasks";
    var heldDeathIds = {}, heldUnsealedIds = {};
    if (dawnHeld) {
      state.deathsLast.forEach(function (d) { heldDeathIds[d.id] = true; });
      ((state.dawnInfo && state.dawnInfo.unsealedIds) || [])
        .forEach(function (id) { heldUnsealedIds[id] = true; });
    }
    function shownAlive(p) {
      return dawnHeld && heldDeathIds[p.id] ? true : p.alive;
    }
    function shownSealed(p) {
      if (dawnHeld && heldUnsealedIds[p.id]) return true;
      if (dawnHeld && heldDeathIds[p.id]) return false;
      return !!p.sealed;
    }
    var meAlive = me ? shownAlive(me) : false;

    function roleVisibleFor(p) {
      if (narrator || state.phase === "over") return true;
      if (dawnHeld && (heldDeathIds[p.id] || heldUnsealedIds[p.id]) &&
          p.id !== viewerId)
        return false;
      if (p.id === viewerId) return true;
      /* La manada solo se reconoce entre lobos vivos: un fantasma
         no sabe quién es quién, aunque en vida fuera lobo. */
      if (me && me.alive && me.role === "lobo" && p.role === "lobo")
        return true;
      /* Identidad ya desellada: es pública para todos. La sellada
         no la ve nadie, tampoco los fantasmas. */
      if (!p.alive && !p.sealed) return true;
      return false;
    }

    var players = state.players.map(function (p) {
      return {
        id: p.id, name: p.name, isBot: p.isBot, alive: shownAlive(p),
        connected: p.connected,
        role: roleVisibleFor(p) ? p.role : null,
        /* La casa de cada uno es secreta: solo viaja la tuya, en
           tu propia tarjeta. Ni el tablero de día ni la rejilla
           de noche dicen dónde vive o estuvo nadie más, y el
           narrador que solo narra tampoco la recibe. */
        zone: !valle(state) && p.id === viewerId ? p.zone : null,
        home: valle(state) && p.id === viewerId ? p.home : null,
        sealed: shownSealed(p),
        silenced: dawnHeld && heldDeathIds[p.id] ? false : !!p.silenced,
        /* Cuántas personas sospechan de esta tarjeta, en claro. */
        suspicion: totals[p.id] || 0,
        cursed: cursedToday(state, p.id),
        blessed: blessedToday(state, p.id),
        finalAccusedBy: state.finalAccusation &&
          state.finalAccusation.day === state.nightNumber &&
          state.finalAccusation.targetId === p.id
          ? state.finalAccusation.byName : null,
        autopsyCount: shownSealed(p)
          ? (state.autopsyCounts[p.id] || 0) : 0,
        ready: state.phase === "reveal" ? !!state.ready[p.id] : false,
        debateReady: state.phase === "debate"
          ? !!state.debateReady[p.id] : false,
        accuseConfirmed: state.phase === "acusacion"
          ? !!state.accusationConfirmed[p.id] : false,
        voteTarget: voting && (!hideVotes || p.id === viewerId)
          ? (state.votes[p.id] || null) : null,
        voteConfirmed: voting && (!hideVotes || p.id === viewerId)
          ? !!state.voteConfirmed[p.id] : false
      };
    });

    var priv = null;
    if (me) {
      var night = state.night;
      priv = {
        role: me.role,
        wolfMates: meAlive && me.role === "lobo"
          ? state.players.filter(function (p) {
              return p.role === "lobo" && p.id !== me.id;
            }).map(function (p) {
              return { id: p.id, name: p.name, alive: shownAlive(p) };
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
        /* Fantasma: su tarea difícil de noche y su susurro de día.
           Nada de roles ajenos, pistas ni identidad sellada en su
           vista: no sabe quién es quién. */
        ghost: !meAlive,
        /* Mi pareja, si soy enamorado: solo su nombre, nunca su
           rol. Nadie más recibe esto, ni los fantasmas. */
        lover: (function () {
          var partnerId = loverOf(state, me.id);
          var partner = partnerId ? playerById(state, partnerId) : null;
          return partner ? { id: partner.id, name: partner.name } : null;
        })(),
        /* Cupido recuerda a quién unió; los demás, no. */
        cupidChoice: me.role === "cupido" && state.lovers
          ? state.lovers.map(function (id) {
              var p = playerById(state, id);
              return { id: id, name: p ? p.name : "" };
            })
          : null,
        seerHistory: meAlive && me.role === "vidente"
          ? me.seerHistory.slice() : [],
        seerResult: (meAlive && me.role === "vidente" && night &&
            night.seerTarget)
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
        /* Elección de presa: solo lobos vivos, solo en la ronda 3.
           Ni el pueblo ni los muertos ni el solo narrador reciben
           las opciones ni los votos de la manada. */
        victimChoice: (me.alive && me.role === "lobo" && night &&
            state.phase === "night" && night.round === 3)
          ? {
              options: (night.victimOptions || []).map(function (a) {
                var prey = playerById(state, a.targetId);
                var hunter = playerById(state, a.wolfId);
                return {
                  targetId: a.targetId,
                  targetName: prey ? prey.name : "",
                  place: a.place, style: a.style,
                  wolfId: a.wolfId, wolfName: hunter ? hunter.name : ""
                };
              }),
              votes: Object.assign({}, night.victimVotes),
              myVote: night.victimVotes[me.id] || null,
              myConfirmed: !!night.victimConfirmed[me.id],
              confirmedCount: aliveWolves(state).filter(function (w) {
                return night.victimConfirmed[w.id];
              }).length,
              total: aliveWolves(state).length
            }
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
        mySabotageChosen: !!(night && night.sabotageVotes &&
          Object.prototype.hasOwnProperty.call(
            night.sabotageVotes, me.id)),
        /* Sabotaje ya cerrado de la manada: solo lo ven los lobos
           vivos, destacado durante el minijuego. */
        sabotageFinal: (me.alive && me.role === "lobo" && night &&
            state.phase === "night" && night.round >= 2)
          ? state.sabotage.attempted : null,
        sabotageAvailable: sabotageAvailable(state),
        witchPrepared: me.role === "bruja" && night && night.choices &&
            night.options && night.options[me.id] === "veneno"
          ? (night.choices[me.id] || null) : null,
        /* Pruebas privadas en mi mano y mi investigación. Un
           fantasma nunca recibe pista, aunque quedara una en su
           mano de cuando vivía. */
        evidence: (meAlive ? (state.evidence[me.id] || []) : [])
          .map(function (card) {
          return { id: card.id, type: card.type, icon: card.icon,
            title: card.title, text: card.text,
            effectText: card.effectText, presented: card.presented,
            presentable: card.presentable !== false && !card.presented };
        }),
        presentedToday: state.presentedByDay[me.id] === state.nightNumber,
        myInvestigation: meAlive && state.investigation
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
                sabotageChosen: !!(night.sabotageVotes &&
                  Object.prototype.hasOwnProperty.call(
                    night.sabotageVotes, w.id)),
                hunt: (night.huntAttempts || []).filter(function (a) {
                  return a.wolfId === w.id;
                }).map(function (a) {
                  return { targetId: a.targetId, success: a.success };
                })[0] || null,
                victimVote: night.victimVotes
                  ? (night.victimVotes[w.id] || null) : null,
                victimConfirmed: night.victimConfirmed
                  ? !!night.victimConfirmed[w.id] : false,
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
      me: me ? { id: me.id, name: me.name, alive: meAlive, role: me.role } : null,
      private: priv,
      wolfVotes: wolfVotes,
      wolfConfirmed: wolfConfirmed,
      votes: voting && !hideVotes
        ? Object.assign({}, state.votes)
        : voting && viewerId && state.votes[viewerId]
          ? (function () {
              var own = {}; own[viewerId] = state.votes[viewerId];
              return own;
            })()
          : {},
      voteCounts: voting && !hideVotes ? voteTally.counts : {},
      anonymousVotes: hideVotes,
      voteConfirmedCount: voting ? voteConfirmedCount : 0,
      voteTotal: voting ? alivePlayers(state).length : 0,
      runoffCandidates: state.runoffCandidates,
      deathsLast: dawnHeld ? [] : state.deathsLast.map(function (d) {
        var p = playerById(state, d.id);
        return { id: d.id, name: d.name, cause: d.cause,
          sealed: !!p.sealed,
          role: roleVisibleFor(p) ? d.role : null };
      }),
      deathCurrent: deathCurrent,
      hunterId: state.phase === "hunter" ? state.hunterQueue[0] : null,
      winner: state.winner,
      /* Los enamorados solo se nombran al final (o al narrador
         que solo narra, que ya ve todos los roles). */
      lovers: (narrator || state.phase === "over") && state.lovers
        ? state.lovers.map(function (id) {
            var p = playerById(state, id);
            return { id: id, name: p ? p.name : "" };
          })
        : null,
      valleVivo: valle(state),
      cluesEnabled: cluesOn(state),
      introEnabled: introOn(state),
      suspicionsHidden: hideSuspicions,
      nightRound: valle(state) && state.phase === "night" && state.night
        ? state.night.round : null,
      nightGameCapReached: !!(valle(state) && state.phase === "night" &&
        state.night && state.night.round === 2 &&
        state.night.gameCapReached),
      /* Confirmados de la noche entre los vivos: son quienes
         cierran la ronda. El fantasma no cuenta ni bloquea. */
      nightConfirmedCount: valle(state) && state.phase === "night" && state.night
        ? alivePlayers(state).filter(function (p) {
            return (state.night.round === 2
              ? state.night.confirmedGame
              : state.night.confirmed)[p.id];
          }).length : 0,
      nightConfirmedTotal: valle(state) && state.phase === "night"
        ? alivePlayers(state).length : 0,
      /* Carrera de tareas, solo datos públicos agregados: de
         noche, el objetivo de esta noche (el conteo en vivo no
         viaja: rompería el camuflaje); al amanecer y de día, el
         resultado de anoche. Nunca quién hizo qué. */
      tasks: valle(state) ? {
        progress: Math.min(state.tasks.progress, state.tasks.goal),
        goal: state.tasks.goal,
        lastNight: state.tasks.lastNight,
        justCompleted: state.phase === "dawn" &&
          state.tasks.lastCompletedNight === state.nightNumber,
        justBlocked: state.phase === "dawn" &&
          state.tasks.lastBlockedNight === state.nightNumber,
        blockedCount: state.tasks.blockedCount
      } : null,
      sabotageToday: valle(state) ? state.sabotage.today : null,
      /* Amanecer en dos momentos: la etapa y los textos de cada
         uno, ya separados. En el momento de tareas la vista no
         dice quién ha muerto: eso llega en el segundo momento. */
      dawnStage: state.phase === "dawn" ? state.dawnStage : null,
      dawnInfo: state.phase === "dawn" && state.dawnInfo ? {
        tasksHeadline: state.dawnInfo.tasksHeadline,
        tasksSubline: state.dawnInfo.tasksSubline,
        tasksDone: state.dawnInfo.tasksDone,
        sabotage: state.dawnInfo.sabotage,
        sabotageBlocked: state.dawnInfo.sabotageBlocked,
        wakeNote: state.dawnStage === "wake"
          ? state.dawnInfo.wakeNote : "",
        almostAttack: state.dawnStage === "wake"
          ? state.dawnInfo.almostAttack : false
      } : null,
      /* El lugar de la caza no viaja: si el lobo falló, nadie debe
         saber quién fue atacado. */
      huntPlace: null,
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
      /* Puerta Listo: cuántos faltan, quiénes faltan (es de la
         mesa, como los rasguños del reparto) y si yo ya estoy;
         nunca las elecciones de nadie. */
      gate: state.gate ? {
        id: state.gate.id,
        phase: state.gate.phase,
        readyCount: state.gate.required.filter(function (id) {
          return state.gate.ready[id];
        }).length,
        requiredCount: state.gate.required.length,
        missingNames: state.gate.required.filter(function (id) {
          return !state.gate.ready[id];
        }).map(function (id) {
          var p = playerById(state, id);
          return p ? p.name : "";
        }).filter(Boolean),
        myReady: viewerId ? !!state.gate.ready[viewerId] : false,
        iMustReady: viewerId
          ? state.gate.required.indexOf(viewerId) >= 0 : false
      } : null,
      interrogationId: state.phase === "interrogation"
        ? state.interrogationId : null,
      lastWordsId: state.phase === "lastwords" ? state.lastWordsId : null,
      lastWords: state.lastWords,
      /* Texto que el narrador lee en alto: público una vez
         confirmado; la interfaz solo lo enseña en grande en el
         dispositivo del narrador. */
      lastWordsVoice: state.phase === "lastwords"
        ? state.lastWordsVoice : null,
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
    currentStepRole: currentStepRole,
    cluesOn: cluesOn,
    introOn: introOn,
    suspicionsHidden: suspicionsHidden,
    votesHidden: votesHidden,
    cursedToday: cursedToday,
    loverOf: loverOf,
    loversMixed: loversMixed,
    checkWinner: checkWinner,
    taskGoal: taskGoal,
    noDefenseToday: noDefenseToday,
    personalClueFor: personalClueFor
  };

  global.Lobo = global.Lobo || {};
  global.Lobo.engine = engine;
  if (typeof module !== "undefined" && module.exports) module.exports = engine;
})(typeof window !== "undefined" ? window : globalThis);

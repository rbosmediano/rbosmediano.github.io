/* Wolf Valley — interfaz presencial.
   Una sola cosa clara por pantalla: fase arriba, tablero del valle
   en rejilla de tarjetas grandes en el centro y la acción abajo.
   La partida no tiene scroll fuera de ventanas internas: nada se
   solapa ni salta al cambiar de fase. Sin reglas de juego. */
(function (global) {
  "use strict";
  var config = global.Lobo.config;
  var components = global.Lobo.uiComponents;
  var icon = components.icon;
  var esc = components.esc;
  var avatarColor = components.avatarColor;
  var compositionChips = components.compositionChips;
  var net = global.Lobo.net;
  var voice = global.Lobo.voice;
  var app = function () { return global.Lobo.app; };
  var A = function () { return global.Lobo.app.state; };

  var LS_ANIMATIONS = "wolf-valley-animations";
  function readAnimations() {
    try { return global.localStorage.getItem(LS_ANIMATIONS) !== "0"; }
    catch (e) { return true; }
  }

  var ui = {
    modal: null,            /* howto|news|end */
    selectedTarget: null,
    cupidSelection: [],   /* dos enamorados elegidos por Cupido */
    selectedDestination: null,
    selectedOption: null,
    selectedSabotage: undefined,
    investigationChoice: null,
    investigationTarget: null,
    lastWordsPower: null,
    lastWordsText: "",   /* texto escrito opcional, sin enviar aún */
    witchSave: false,
    confirm: null,          /* {kind:"witch"|"hunter", ...} */
    held: null,             /* "role"|"spectator" mientras se mantiene */
    heldBy: null,           /* "pointer:<id>"|"key" que mantiene held */
    whisperPhrase: null,    /* susurro elegido por un fantasma */
    whisperTarget: null,    /* destinatario elegido, sin enviar aún */
    nightStep: "mapa",      /* mapa|accion dentro de Medianoche */
    huntMode: null,         /* caza|tarea elegido por el lobo */
    moonFill: 0, moonTimer: null, moonDoneAt: 0,
    animations: readAnimations(),
    lastMatchId: 0,
    lastPhaseKey: "",
    vibratedKey: "",
    heartbeatSec: -1,
    whisperCount: 0, spotlightKey: "", presentedSeq: 0,
    sabotageInfo: false,   /* ventana del sabotaje de hoy abierta */
    lobbyTab: "jugadores", /* jugadores|opciones en la sala */
    narratorRoles: false,  /* solo narrador: roles ocultos por defecto */
    sentKeys: {},          /* cierre enviado: clave -> instante.
                              Absorbe el doble toque, pero caduca:
                              si la acción no se aplicó, se puede
                              volver a tocar y nunca queda muerto. */
    clawSeen: {},           /* rasguños ya animados en el reparto */
    pointerDown: false      /* dedo en pantalla (rol mantenido) */
  };

  function clearHeld() {
    ui.held = null;
    ui.heldBy = null;
  }

  /* Cierre ya enviado hace nada: absorbe el doble toque, pero
     caduca para poder reintentar si la acción no se aplicó. */
  function sentRecently(key, ms) {
    var at = ui.sentKeys[key];
    return !!at && (at === true || Date.now() - at < (ms || 4000));
  }

  function connLabel() {
    var a = A();
    if (a.connStatus === "online") return '<span class="dot dot-ok"></span>Conectado';
    if (a.connStatus === "failed") return '<span class="dot dot-bad"></span>Sin conexión';
    return '<span class="dot dot-wait"></span>Conectando…';
  }

  function playerName(view, id) {
    var p = view.players.filter(function (x) { return x.id === id; })[0];
    return p ? p.name : "";
  }

  /* «Pistas e investigación» de esta partida (o de la sala). */
  function cluesOn(view) {
    if (view && view.cluesEnabled !== undefined)
      return view.cluesEnabled !== false;
    if (view && view.settings)
      return view.settings.cluesEnabled !== false;
    var a = A();
    if (a.view && a.view.cluesEnabled !== undefined)
      return a.view.cluesEnabled !== false;
    if (a.lobby && a.lobby.settings)
      return a.lobby.settings.cluesEnabled !== false;
    return !a.settings || a.settings.cluesEnabled !== false;
  }
  /* Modo elegido en la sala: mapa («No todos duermen») o clásico.
     De la partida si la hay, si no de la sala y si no de los
     ajustes guardados del anfitrión. */
  function valleOn(view) {
    if (view && view.valleVivo !== undefined)
      return view.valleVivo !== false;
    if (view && view.settings)
      return view.settings.valleVivo !== false;
    var a = A();
    if (a.view && a.view.valleVivo !== undefined)
      return a.view.valleVivo !== false;
    if (a.lobby && a.lobby.settings)
      return a.lobby.settings.valleVivo !== false;
    return !a.settings || a.settings.valleVivo !== false;
  }
  function sabotageMeta(view, id) {
    return config.sabotageFor(id, cluesOn(view));
  }

  /* ---------- Fase e instrucción ---------- */

  /* Dormir/despertar solo en el modo clásico secuencial. En
     «Secretos en el mapa» la noche es simultánea: nadie duerme. */
  function isSleeping(view) {
    return !view.valleVivo && view.phase === "night" && view.me &&
      view.me.alive && view.stepRole !== view.me.role;
  }
  function isAwake(view) {
    return !view.valleVivo && view.phase === "night" && view.me &&
      view.me.alive && view.stepRole === view.me.role;
  }
  function isNightValle(view) {
    return view.valleVivo && view.phase === "night";
  }
  function isSpectator(view) {
    return !!(view.me && !view.me.alive && view.phase !== "over");
  }
  /* Una sola fuente de rol por pantalla y siempre tapada sin dedo.
     En el reparto solo se abre la carta inferior mientras se
     mantiene; la banda superior queda inerte para no duplicarla.
     Fuera del reparto, mantener la banda abre una tarjeta opaca.
     En la muerte y al final manda la carta pública de la secuencia
     o el tablero; si estás muerto, tu rol ya se ve en tu tarjeta
     del tablero (salvo de noche en el mapa, investigando o leyendo
     tu pista, donde no hay tablero). Dormido en el clásico tampoco
     se abre: la pantalla de dormir debe seguir casi apagada. */
  function roleHoldAllowed(view) {
    if (!view.me) return false;
    if (["intro", "reveal", "cinematic", "lastwords", "revealcard", "over"]
        .indexOf(view.phase) >= 0) return false;
    if (isSleeping(view)) return false;
    if (!view.me.alive && !isNightValle(view) &&
        view.phase !== "investigate" && view.phase !== "resultado" &&
        view.phase !== "pruebas")
      return false;
    return true;
  }

  function phaseMeta(view) {
    var me = view.me;
    var step = view.stepRole;
    switch (view.phase) {
      case "intro":
        return { icon: "moon", label: "Explicación",
          instruction: "Escuchad cómo se juega" };
      case "reveal":
        return { icon: "cards", label: "Reparto",
          instruction: me ? "Mantén tu carta para ver tu rol"
            : "Roles repartidos en secreto" };
      case "countdown":
        return { icon: "moon", label: "Todos listos",
          instruction: view.valleVivo ? "Que nadie hable…" : "Cerrad los ojos…" };
      case "night": {
        if (view.valleVivo) {
          /* Instrucción genérica e igual para todos: camuflaje. */
          return { icon: "moon",
            label: "Noche " + view.nightNumber + " · " +
              (view.nightRound === 1 ? "Medianoche" : "Minijuego"),
            instruction: view.nightRound === 3
              ? "Esperando al valle"
              : view.nightRound === 2
                ? (view.private && view.private.myNightConfirmed
                    ? "Esperando al valle"
                    : view.nightGameCapReached
                      ? "Toca «Tarea terminada»"
                      : "Completa tu tarea, en silencio")
                : "No todos duermen…" };
        }
        var roleName = step ? config.ROLES[step].name : "";
        var instruction = "El pueblo duerme…";
        if (isSleeping(view)) instruction = "Duerme… cierra los ojos";
        else if (isSpectator(view)) instruction = "Observa en silencio";
        else if (isAwake(view)) {
          instruction = step === "lobo" ? "Elige a vuestra presa"
            : step === "protector" ? "Elige a quién proteges"
            : step === "vidente" ? "Elige a quién mirar"
            : step === "cupido" ? "Elige a dos enamorados"
            : "Tus pociones te esperan";
        } else if (!me) instruction = "Despierta: " + roleName;
        return { icon: step || "moon",
          label: "Noche " + view.nightNumber +
            (roleName ? " · " + roleName + (step === "lobo" ? "s" : "") : ""),
          instruction: instruction };
      }
      case "dawn":
        return { icon: "dawn", label: "Amanecer · Día " + view.nightNumber,
          instruction: view.dawnStage === "tasks"
            ? "Tareas de anoche"
            : view.deathsLast.length
              ? "Alguien no ha despertado…" : "Todos han despertado" };
      case "cinematic": {
        var fallen = view.deathCurrent;
        return { icon: "campana", label: "Ha caído",
          instruction: fallen ? fallen.name + " cae…" : "Alguien cae…" };
      }
      case "revealcard": {
        var dc = view.deathCurrent;
        return { icon: dc && dc.sealed ? "candado" : "cards",
          label: dc && dc.sealed ? "Identidad sellada" : "Revelación",
          instruction: dc && dc.sealed
            ? (cluesOn(view)
                ? "Identidad sellada: se sabrá con 2 autopsias o mañana"
                : "Identidad sellada: se sabrá mañana al amanecer")
            : (dc ? dc.name + " era…" : "La carta se gira") };
      }
      case "investigate":
        return { icon: "interrogatorio",
          label: "Investigación · Día " + view.nightNumber,
          instruction: me && me.alive
            ? "Recoge tu pista" : "El pueblo investiga" };
      case "resultado":
        return { icon: "prueba", label: "Tu pista · Día " + view.nightNumber,
          instruction: me && me.alive
            ? "Lee tu pista y toca Listo" : "El pueblo lee sus pistas" };
      case "pruebas": {
        var round = view.evidenceRound;
        var currentName = round ? playerName(view, round.currentId) : "";
        return { icon: "prueba",
          label: "Pruebas · Día " + view.nightNumber,
          instruction: round && me && round.currentId === me.id
            ? (round.stage === "shown"
                ? "Tu prueba se ve en todos los dispositivos"
                : "Tu turno: ¿muestras tu prueba?")
            : currentName
              ? "Turno de " + currentName
              : "Por turnos, mostrad vuestras pruebas" };
      }
      case "debate":
        return { icon: "users", label: "Debate · Día " + view.nightNumber,
          instruction: "Hablad: ¿quién miente?" };
      case "acusacion":
        return { icon: "interrogatorio",
          label: "Sospechar y acusar · Día " + view.nightNumber,
          instruction: me && !me.alive
            ? "Susurra a una persona viva"
            : "¿De quién sospechas? Acusa cuando lo tengas claro" };
      case "interrogation": {
        var accusedName = playerName(view, view.interrogationId);
        return { icon: "interrogatorio", label: "Acusación",
          instruction: me && view.interrogationId === me.id
            ? "Defiéndete" : accusedName + " se defiende" };
      }
      case "lastwords": {
        var fallingName = playerName(view, view.lastWordsId);
        return { icon: "ultimas", label: "Últimas palabras",
          instruction: view.lastWordsVoice
            ? "Escuchad…"
            : me && view.lastWordsId === me.id
              ? "Tus últimas palabras tienen poder"
              : "Últimas palabras de " + fallingName };
      }
      case "vote":
        return { icon: "vote", label: "Votar",
          instruction: me && !me.alive
            ? "El pueblo vota" : "¿A quién votas?" };
      case "runoff":
        return { icon: "vote", label: "Segunda votación",
          instruction: me && !me.alive
            ? "El pueblo vota" : "¿A quién votas?" };
      case "verdict":
        return { icon: "vote", label: "Veredicto",
          instruction: view.deathsLast.length
            ? "El pueblo ha decidido" : "Hoy nadie cae" };
      case "hunter":
        return { icon: "cazador", label: "El Cazador",
          instruction: me && view.hunterId === me.id
            ? "Elige tu último disparo" : "El Cazador dispara…" };
      case "over":
        return { icon: view.winner === "lobos" ? "lobo"
            : view.winner === "enamorados" ? "cupido" : "trophy",
          label: "Fin de la partida",
          instruction: view.winner === "lobos"
            ? "¡Ganan los lobos!"
            : view.winner === "enamorados"
              ? "¡Ganan los enamorados!" : "¡Gana el pueblo!" };
      default:
        return { icon: "moon", label: "", instruction: "" };
    }
  }

  /* ---------- Tablero del valle (rejilla de tarjetas) ---------- */

  function selectableIds(view) {
    var me = view.me;
    if (!me || A().paused) return [];
    /* Con la puerta «Listo» abierta solo el fantasma puede seguir
       eligiendo a quién susurrar: no tapa el listo de nadie. */
    if (view.gate && !(!me.alive && ui.whisperPhrase &&
        (view.phase === "debate" || view.phase === "acusacion")))
      return [];
    if (view.phase === "night") {
      if (view.valleVivo) return [];
      if (!me.alive) return [];
      var alive = view.players.filter(function (p) { return p.alive; });
      if (view.stepRole === "cupido" && me.role === "cupido")
        return alive.map(function (p) { return p.id; });
      if (view.stepRole === "protector" && me.role === "protector") {
        if (view.private && view.private.protectorLeft <= 0) return [];
        return alive.filter(function (p) {
          return p.id !== (view.private && view.private.protectorLast);
        }).map(function (p) { return p.id; });
      }
      if (view.stepRole === "lobo" && me.role === "lobo")
        return alive.filter(function (p) { return p.role !== "lobo"; })
          .map(function (p) { return p.id; });
      if (view.stepRole === "vidente" && me.role === "vidente" &&
          !(view.private && view.private.seerResult))
        return alive.filter(function (p) { return p.id !== me.id; })
          .map(function (p) { return p.id; });
      if (view.stepRole === "bruja" && me.role === "bruja" &&
          view.private && view.private.potions && view.private.potions.death)
        return alive.filter(function (p) {
          return p.id !== me.id &&
            !(view.private.witchVictim && p.id === view.private.witchVictim.id);
        }).map(function (p) { return p.id; });
      return [];
    }
    if ((view.phase === "acusacion" || view.phase === "debate") &&
        !me.alive) {
      /* Fantasma: con un susurro elegido, toca a quién susurras.
         Vale cualquier persona viva, una por ronda. */
      if (ui.whisperPhrase &&
          !(view.private && view.private.whisperUsedToday) &&
          !(view.private && view.private.silenced))
        return view.players.filter(function (p) { return p.alive; })
          .map(function (p) { return p.id; });
      return [];
    }
    if (view.phase === "acusacion" && view.valleVivo) {
      if (view.private && view.private.cursed) return [];
      return view.players.filter(function (p) {
        return p.alive && p.id !== me.id && !p.blessed;
      }).map(function (p) { return p.id; });
    }
    if (view.phase === "vote" || view.phase === "runoff") {
      if (!me.alive) return [];
      if (view.private && view.private.cursed) return [];
      return view.players.filter(function (p) {
        return p.alive && p.id !== me.id &&
          (view.phase !== "runoff" ||
            (view.runoffCandidates || []).indexOf(p.id) >= 0);
      }).map(function (p) { return p.id; });
    }
    if (view.phase === "hunter" && view.hunterId === me.id)
      return view.players.filter(function (p) {
        return p.alive && p.id !== me.id;
      }).map(function (p) { return p.id; });
    return [];
  }

  function voteCounts(view) {
    return view.voteCounts || {};
  }
  function wolfVoteCounts(view) {
    var counts = {};
    if (!view.wolfVotes) return counts;
    Object.keys(view.wolfVotes).forEach(function (voter) {
      var target = view.wolfVotes[voter];
      if (target) counts[target] = (counts[target] || 0) + 1;
    });
    return counts;
  }

  function timerHtml() {
    var view = A().view;
    if (view && view.gate)
      return '<span class="timer-text timer-gate" id="timerText">' +
        icon("check", "icon-tiny") + " Listo</span>";
    if (view && (view.phase === "interrogation" ||
        view.phase === "resultado" || view.phase === "reveal" ||
        view.phase === "pruebas" ||
        (view.phase === "dawn" && view.dawnStage !== "tasks" &&
          !view.deathsLast.length) ||
        (view.phase === "night" && view.nightRound === 2 &&
          !view.nightGameCapReached)))
      return '<span class="timer-text timer-gate" id="timerText">Sin prisa</span>';
    var hold = A().narrationHold && !A().paused;
    return hold
      ? '<span class="timer-text timer-hold" id="timerText">' +
        icon("speaker", "icon-tiny") + " Escucha…</span>"
      : '<span class="timer-text" id="timerText">–:––</span>';
  }

  /* Franja superior del tablero: tareas de esta noche antes de
     jugar, sabotaje de hoy y contadores de la fase. El tiempo no
     vive aquí: es un número fijo en la banda superior. Las tareas
     de anoche se dicen una sola vez, en su tarjeta del amanecer;
     aquí no se repiten como chip. Tocar el sabotaje abre su
     ventana sobrepuesta, sin empujar la rejilla. */
  /* Sabotaje de hoy: franja entera integrada en el tablero, como
     una tarjeta más (icono, nombre y efecto de hoy), no una
     pastilla descolgada. Tocarla abre su explicación encima. */
  function sabotageBannerHtml(view) {
    if (!view.sabotageToday) return "";
    var sab = sabotageMeta(view, view.sabotageToday);
    if (!sab) return "";
    return '<button type="button" class="sabotage-banner" ' +
      'data-action="sabotage-info" aria-haspopup="dialog" ' +
      'aria-label="Sabotaje de hoy: ' + esc(sab.name) +
      '. Toca para ver qué hace">' +
      '<span class="sabotage-banner-icon">' + icon(sab.icon) + "</span>" +
      '<span class="sabotage-banner-main">' +
      "<small>Sabotaje de hoy</small>" +
      "<strong>" + esc(sab.name) + "</strong>" +
      '<span class="sabotage-banner-effect">' + esc(sab.effect) +
      "</span></span>" +
      '<span class="sabotage-banner-more">' + icon("question") +
      "<span>Qué hace</span></span></button>";
  }

  function boardHeadHtml(view) {
    var chips = "";
    if (view.valleVivo && view.tasks && !view.tasks.lastNight) {
      chips += '<span class="board-chip board-tasks">' +
        icon("plaza", "icon-tiny") + " Esta noche: " +
        view.tasks.goal + " tareas</span>";
    }
    if (view.phase === "reveal") {
      var ready = view.players.filter(function (p) { return p.ready; }).length;
      chips += '<span class="board-chip">' + ready + " de " +
        view.players.length + " listos</span>";
    }
    if (view.phase === "vote" || view.phase === "runoff") {
      /* Agregado siempre visible; con faroles no viaja quién
         confirmó ni a quién votó, solo cuántos van listos. */
      var confirmed = view.voteConfirmedCount != null
        ? view.voteConfirmedCount
        : view.players.filter(function (p) {
            return p.voteConfirmed;
          }).length;
      var alive = view.voteTotal ||
        view.players.filter(function (p) { return p.alive; }).length;
      chips += '<span class="board-chip">' + confirmed + " de " + alive +
        " listos</span>";
    }
    if (A().paused)
      chips += '<span class="board-chip board-paused">' +
        icon("pause", "icon-tiny") + " Pausa</span>";
    var banner = sabotageBannerHtml(view);
    if (chips) return banner + '<div class="board-head">' + chips + "</div>";
    return banner || '<div class="board-head"></div>';
  }

  /* «Listo» en el reparto: rasguños de lobo sobre la foto. La
     animación solo suena la primera vez que se ven en este reparto. */
  function clawHtml(p) {
    var fresh = !ui.clawSeen[p.id];
    ui.clawSeen[p.id] = true;
    return '<span class="claw-marks' + (fresh ? " claw-fresh" : "") +
      '" role="img" aria-label="' + esc(p.name) + ' está listo">' +
      '<svg viewBox="0 0 48 48" aria-hidden="true">' +
      '<path d="M14 6 C16 18 15 30 11 42"/>' +
      '<path d="M25 4 C27 17 26 31 22 44"/>' +
      '<path d="M36 6 C38 18 37 30 33 42"/>' +
      "</svg></span>";
  }

  function cardHtml(p, view, index, opts) {
    var isMe = view.me && p.id === view.me.id;
    /* Roles en la rejilla: muertos sin sellar y final, para todos.
       El solo narrador los tiene ocultos hasta tocar «Ver roles».
       El lobo ve una marca privada en sus compañeros vivos. */
    var showRole = p.role && (
      (!p.alive && !p.sealed) || view.phase === "over" ||
      (!view.me && ui.narratorRoles));
    var isPackMate = !!(view.me && view.me.role === "lobo" &&
      p.alive && p.role === "lobo" && p.id !== view.me.id);
    var meta = "";
    if (!p.alive && p.sealed) {
      meta = icon("candado", "icon-tiny") + (cluesOn(view)
        ? " Sellado " + p.autopsyCount + "/2"
        : " Identidad sellada");
    } else if (showRole) {
      meta = icon(p.role, "icon-tiny") + " " + esc(config.ROLES[p.role].name);
    } else if (isMe && view.phase === "reveal") {
      /* Tu casa se dice una sola vez: en tu carta de abajo. */
      meta = "";
    } else if (p.home) {
      var home = components.placeMeta(p.home);
      meta = icon(home ? home.icon : "casa", "icon-tiny") + " " +
        esc(home ? home.name : p.home);
    } else if (p.zone) {
      var zone = components.zoneMeta(p.zone);
      meta = icon(zone ? zone.icon : "casa", "icon-tiny") + " " +
        esc(zone ? zone.name : p.zone);
    }
    if (isMe) meta += (meta ? " · " : "") + "Tú";
    else if (p.id === view.hostId)
      meta += (meta ? " · " : "") + "Narrador";
    var badges = "";
    if (opts.counts[p.id])
      badges += '<span class="card-badge card-votes" aria-label="' +
        opts.counts[p.id] + ' votos">' + opts.counts[p.id] + "</span>";
    if (opts.wolfCounts[p.id])
      badges += '<span class="card-badge card-wolf" aria-label="' +
        opts.wolfCounts[p.id] + ' lobos">' + icon("lobo", "icon-tiny") +
        opts.wolfCounts[p.id] + "</span>";
    if (isPackMate)
      badges += '<span class="card-badge card-wolf" ' +
        'aria-label="Tu compañero lobo" title="Tu compañero lobo">' +
        icon("lobo", "icon-tiny") + "</span>";
    if ((view.phase === "debate" && p.debateReady) ||
        (view.phase === "acusacion" && p.accuseConfirmed) ||
        p.voteConfirmed ||
        (view.wolfConfirmed && view.wolfConfirmed[p.id]))
      badges += '<span class="card-badge card-ready">' +
        icon("check", "icon-tiny") + "</span>";
    if (!p.connected && p.alive)
      badges += '<span class="card-badge card-off" title="Sin conexión">' +
        icon("eyeOff", "icon-tiny") + "</span>";
    /* Sospecha en palabras, sin números sueltos: cuántas personas
       sospechan de esta tarjeta, y si es tu marca, cuál es. Una
       sola selección tuya en toda la rejilla. */
    var mySuspect = view.private ? view.private.mySuspect : null;
    var isMyMark = p.alive && mySuspect === p.id &&
      (view.phase === "debate" || view.phase === "acusacion");
    var suspectLine = "";
    /* Con faroles sin pistas, durante la acusación los recuentos
       ni siquiera viajan; al cerrarse (defensa o votación) el
       resultado ya se conoce y se enseña aquí. */
    var showSuspicions = view.phase === "debate" ||
      view.phase === "acusacion" ||
      (!cluesOn(view) && view.sabotageToday === "faroles" &&
        (view.phase === "interrogation" || view.phase === "vote" ||
         view.phase === "runoff"));
    if (p.alive && p.suspicion > 0 && showSuspicions)
      suspectLine = p.suspicion === 1 ? "1 sospecha"
        : p.suspicion + " sospechan";
    var markLine = "";
    if (isMyMark)
      markLine = view.phase === "acusacion" ? "Tu marca" : "Tu sospecha";
    else if (opts.selected &&
             (view.phase === "vote" || view.phase === "runoff"))
      markLine = "Tu voto";
    else if ((view.phase === "acusacion" || view.phase === "vote" ||
        view.phase === "runoff") && p.alive && p.cursed)
      markLine = "Maldito: hoy no acusa ni vota";
    else if (view.phase === "acusacion" && p.alive && p.blessed)
      markLine = "Bendito: hoy no acusado";
    var classes = ["player-card"];
    if (!p.alive) classes.push("card-dead");
    if (opts.selectable) classes.push("card-selectable");
    if (opts.selected) classes.push("card-selected");
    if (isMe) classes.push("card-me");
    if (view.phase === "runoff" && p.alive &&
        (view.runoffCandidates || []).indexOf(p.id) < 0)
      classes.push("card-dim");
    if (view.phase === "hunter" && view.hunterId === p.id)
      classes.push("card-hunter");
    if (view.phase === "interrogation" && view.interrogationId === p.id)
      classes.push("card-spotlight");
    if (isMyMark) classes.push("card-my-suspect");
    if (view.phase === "acusacion" && isMyMark)
      classes.push("card-accusing");
    var label = p.name + (isPackMate ? ", tu compañero lobo" : "") +
      (p.alive ? "" : ", muerto") +
      (p.sealed ? ", identidad sellada" : "") +
      (opts.counts[p.id] ? ", " + opts.counts[p.id] + " votos" : "") +
      (suspectLine ? ", " + suspectLine : "") +
      (markLine ? ", " + markLine : "");
    /* El botón «Acusar» va abajo, al lado de «No acuso a nadie»:
       la tarjeta solo lleva tu marca de sospecha. */
    return '<article class="' + classes.join(" ") + '">' +
      '<button type="button" class="card-main-button"' +
      (opts.selectable
        ? ' data-action="select-target" data-id="' + esc(p.id) + '"'
        : " disabled") +
      ' aria-label="' + esc(label) + '">' +
      '<span class="card-avatar" style="background:' +
        avatarColor(p.id, index) + '">' +
        esc(p.name.slice(0, 1).toUpperCase()) +
        (p.alive ? "" : '<span class="card-x">✕</span>') +
        (view.phase === "reveal" && p.ready ? clawHtml(p) : "") +
      "</span>" +
      '<span class="card-main"><span class="card-name">' + esc(p.name) +
      '</span><span class="card-meta">' + (meta || "&nbsp;") + "</span>" +
      (suspectLine
        ? '<span class="card-suspect-line">' +
          icon("sospecha", "icon-tiny") + " " + esc(suspectLine) + "</span>"
        : "") +
      (markLine
        ? '<span class="card-mark-line' +
          (isMyMark ? " card-mark-mine" : "") + '">' +
          esc(markLine) + "</span>"
        : "") +
      "</span></button>" +
      (badges ? '<span class="card-badges">' + badges + "</span>" : "") +
      "</article>";
  }

  /* Tablero: rejilla 3×4 con 12 jugadores; con menos, tarjetas más
     grandes. Con 13 se añade una columna (4 en móvil, 5 en
     escritorio ancho por CSS) y quedan las mismas filas que con
     12: nadie se corta ni hace scroll. Fase arriba, acción abajo,
     sin solapes. */
  function boardHtml(view) {
    var selectable = selectableIds(view);
    var counts = voteCounts(view);
    var wolfCounts = wolfVoteCounts(view);
    var n = view.players.length;
    var cols = n <= 4 ? 2 : n >= 13 ? 4 : 3;
    var dayClass = view.phase === "debate" ? " board-debate"
      : view.phase === "acusacion" ? " board-acusacion"
      : view.phase === "interrogation" ? " board-defensa"
      : view.phase === "vote" || view.phase === "runoff"
        ? " board-vote" : "";
    return '<section class="board-zone' + dayClass +
      '" aria-label="Tablero del valle">' +
      boardHeadHtml(view) +
      '<div class="board-grid' + (n > 8 ? " board-many" : "") +
      (n >= 13 ? " board-full" : "") +
      '" data-scroll="board" style="--cols:' + cols + '">' +
      view.players.map(function (p, i) {
        var selected =
          (ui.whisperTarget === p.id &&
            (view.phase === "acusacion" || view.phase === "debate")) ||
          ((view.phase === "acusacion" || view.phase === "debate") &&
            view.private && view.private.mySuspect === p.id) ||
          (ui.selectedTarget === p.id &&
            view.phase !== "acusacion" && view.phase !== "debate") ||
          (view.private && view.private.myVote === p.id &&
            (view.phase === "vote" || view.phase === "runoff")) ||
          (view.private && view.private.myWolfVote === p.id &&
            view.phase === "night" && view.stepRole === "lobo") ||
          (isCupidChoosing(view) && !view.valleVivo &&
            cupidSelection(view).indexOf(p.id) >= 0);
        return cardHtml(p, view, i, {
          selectable: selectable.indexOf(p.id) >= 0,
          selected: !!selected,
          counts: counts,
          wolfCounts: wolfCounts
        });
      }).join("") +
      "</div></section>";
  }

  /* Barajado estable por dispositivo: la posición del dedo no
     revela la elección a quien mire de reojo. */
  function shuffled(view, arr, salt) {
    var seedText = (view.meId || "narrador") + "|" + view.matchId + "|" +
      view.nightNumber + "|" + (view.nightRound || "") + "|" + salt;
    var seed = 0;
    for (var i = 0; i < seedText.length; i++)
      seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
    function rnd() {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    }
    var copy = arr.slice();
    for (var j = copy.length - 1; j > 0; j--) {
      var k = Math.floor(rnd() * (j + 1));
      var t = copy[j]; copy[j] = copy[k]; copy[k] = t;
    }
    return copy;
  }

  /* Luna de espera/confirmación: mantener el dedo, igual para
     todos, fiable en táctil; soltar no castiga. */
  function moonHtml(kind, label, sub, enabled) {
    return '<button type="button" class="moon-hold" data-moon="' + kind + '"' +
      (enabled === false ? " disabled" : "") +
      ' style="--moon-fill:' + (ui.moonFill || 0) + '"' +
      ' aria-label="' + esc(label) + '. Mantén pulsado para confirmar.">' +
      '<span class="moon-ring">' + icon("moon", "icon-moon") + "</span>" +
      "<span><strong>" + esc(label) + "</strong>" +
      (sub ? "<small>" + esc(sub) + "</small>" : "") +
      "</span></button>";
  }

  /* Espera sin acción falsa: luna quieta y texto. Nada de mantener
     el dedo sobre nada que no hace nada. */
  function waitingMoonHtml(label, sub) {
    return '<div class="waiting-static">' +
      icon("moon", "icon-waiting-moon") +
      "<strong>" + esc(label) + "</strong>" +
      (sub ? "<p>" + esc(sub) + "</p>" : "") + "</div>";
  }

  /* Explicación al empezar: el resumen en frases cortas, tal como
     lo dice la voz misteriosa en el dispositivo del narrador,
     antes del reparto, adaptado al modo elegido en la sala y a
     si hay pistas o no. Sin cartas ni roles a la vista. */
  function introHtml(view) {
    var lines = config.introLines(cluesOn(view), valleOn(view));
    return '<section class="board-zone intro-zone" ' +
      'aria-label="Explicación de cómo se juega">' +
      '<ol class="intro-lines">' +
      lines.map(function (line, i) {
        return '<li class="intro-line">' +
          '<span class="intro-num" aria-hidden="true">' +
          (i + 1) + "</span><span>" + esc(line) + "</span></li>";
      }).join("") + "</ol></section>";
  }

  function nightDefaults(view) {
    var me = view.me;
    if (!me) return null;
    if (!me.alive) return "espera";
    if (me.role === "lobo") return "sigilosa";
    if (me.role === "vidente") return "identidad";
    if (me.role === "protector") return "persona";
    if (me.role === "bruja") return "guardar";
    return null;
  }
  /* Enamorados que Cupido lleva elegidos en su pantalla: los
     que tocó, o los que ya unió si la vista se reconstruyó. */
  function cupidSelection(view) {
    if (ui.cupidSelection.length) return ui.cupidSelection;
    var priv = view.private || {};
    return priv.cupidChoice
      ? priv.cupidChoice.map(function (p) { return p.id; }) : [];
  }
  function toggleCupidSelection(view, id) {
    var sel = cupidSelection(view).slice();
    var at = sel.indexOf(id);
    if (at >= 0) sel.splice(at, 1);
    else {
      if (sel.length >= 2) sel.shift();
      sel.push(id);
    }
    ui.cupidSelection = sel;
    if (sel.length === 2)
      app().act({ kind: "cupid", targets: sel.slice() });
    render();
  }
  function isCupidChoosing(view) {
    return !!(view.me && view.me.alive && view.me.role === "cupido" &&
      view.phase === "night" && view.nightNumber === 1);
  }

  function nightOptionChoices(view) {
    var me = view.me;
    if (!me.alive) return []; /* fantasma: solo su tarea difícil */
    if (me.role === "lobo")
      return config.HUNT_STYLES.map(function (s) {
        return { id: s.id, label: s.name, desc: s.desc, icon: s.icon };
      });
    if (me.role === "vidente")
      return cluesOn(view)
        ? [
            { id: "identidad", label: "Identidad", desc: "¿Es lobo?" },
            { id: "rastro", label: "Rastro", desc: "¿Dónde estuvo?" }
          ]
        : [
            { id: "identidad", label: "Identidad",
              desc: "¿Es lobo o pueblo?" }
          ];
    if (me.role === "protector") return []; /* solo personas */
    if (me.role === "bruja")
      return [
        { id: "guardar", label: "Guardar veneno", desc: "Sin veneno esta noche" },
        { id: "veneno", label: "Preparar veneno", desc: "Se usará esta noche" }
      ];
    return [];
  }

  function nightDetail(view, destination, targetId, option) {
    var me = view.me;
    var priv = view.private || {};
    var targetName = targetId ? playerName(view, targetId) : "";
    var destName = destination
      ? (components.placeMeta(destination) || {}).name : "";
    if (!me.alive)
      return { icon: "fantasma", text: destination &&
          destination !== "casa"
        ? "Harás la tarea difícil de " + (destName || "un lugar") +
          (me.role === "lobo"
            ? ": si la completas, resta 1 tarea al pueblo. Si no, no pasa nada."
            : ": si la completas, suma 1 para el pueblo. Si no, no pasa nada.")
        : me.role === "lobo"
          ? "Elige un lugar: tu tarea difícil resta 1 tarea al pueblo."
          : "Elige un lugar: tu tarea difícil suma 1 para el pueblo." };
    if (me.role === "lobo") {
      var pack = priv.pack || [];
      var dests = pack.map(function (w) {
        var d = w.destination
          ? (components.placeMeta(w.destination) || {}).name : "…";
        return w.name + "→" + d;
      }).join(" · ");
      return { icon: "moon", text: destination === "casa"
        ? "Los lobos no duermen en casa: elige un lugar del valle."
        : "Compañeros: " + dests + "." };
    }
    if (me.role === "vidente")
      return { icon: "moon", text: targetName
        ? "Visión de " +
          (cluesOn(view) ? option : "identidad") +
          " sobre " + targetName + "."
        : cluesOn(view)
          ? "Elige visión y a quién mirar."
          : "Elige a quién mirar: sabrás si es lobo o pueblo." };
    if (me.role === "protector") {
      var left = priv.protectorLeft == null ? 3 : priv.protectorLeft;
      return { icon: "protector", text: left <= 0
        ? "Ya gastaste tus 3 protecciones."
        : targetName
          ? "Protegerás a " + targetName + ". Te quedan " + left +
            (left === 1 ? " protección." : " protecciones.")
          : "Toca a quién proteger (puedes ser tú) o guarda tu " +
            "protección. Te quedan " + left + "." };
    }
    if (me.role === "cupido" && view.nightNumber === 1) {
      var sel = cupidSelection(view);
      var names = sel.map(function (id) {
        return playerName(view, id);
      }).join(" y ");
      return { icon: "cupido", text: sel.length === 2
        ? "Enamorados: " + names + ". Si uno muere, el otro " +
          "muere de pena. Puedes cambiarlos hasta confirmar."
        : "Elige a dos enamorados (" + sel.length + "/2): " +
          "puedes ser uno de ellos. Nadie sabrá quiénes son." };
    }
    if (me.role === "bruja")
      return { icon: "moon", text:
        (priv.witchSaveDecision
          ? "Si atacan a alguien, lo salvarás. "
          : "Si atacan a alguien, no lo salvarás. ") +
        (!priv.potions.death
          ? "Tu veneno ya se usó."
          : option === "veneno"
            ? "Veneno preparado para " + (targetName || "quien toques") +
              ": se usará esta noche."
            : "Veneno guardado.") };
    return { icon: "moon", text: destination === "casa"
      ? "Dormir es seguro, pero no ayudas al pueblo contra el sabotaje de los lobos."
      : "Harás la tarea de " + (destName || "un lugar") +
        ". Nadie sabrá que estás allí." };
  }

  function nightCanConfirm(view, destination, targetId, option) {
    var me = view.me;
    var priv = view.private || {};
    if (!me.alive) return !!destination && destination !== "casa";
    if (!destination) return false;
    if (me.role === "lobo")
      return destination !== "casa"; /* presa en el minijuego */
    var target = targetId ? view.players.filter(function (p) {
      return p.id === targetId;
    })[0] : null;
    if (me.role === "vidente")
      return !targetId || (!!target && target.alive &&
        target.id !== me.id);
    if (me.role === "protector") {
      if (!targetId) return true; /* se guarda la protección */
      if (!target || !target.alive) return false;
      if (priv.protectorLeft != null && priv.protectorLeft <= 0)
        return false;
      return targetId !== priv.protectorLastPerson;
    }
    if (me.role === "bruja" && option === "veneno")
      return !!target && target.alive && target.id !== me.id;
    if (me.role === "cupido" && view.nightNumber === 1)
      return cupidSelection(view).length === 2;
    return true;
  }

  function nightHeadHtml(view, label) {
    var count = view.nightRound === 2
      ? view.nightConfirmedCount + " de " +
      (view.nightConfirmedTotal || view.players.length) + " listos"
      : view.nightConfirmedCount + "/" + view.players.length;
    return '<div class="night-head"><span class="night-round">' +
      icon("moon", "icon-tiny") + " " + esc(label) + "</span>" +
      '<span class="board-chip">' + count + "</span></div>";
  }

  /* Espera del minijuego: tranquila e igual para todos, solo
     cuántos están listos. Sin nombres y sin decir qué ha hecho
     cada uno (ni si ha completado, ni si ha cazado). */
  function nightReadyWaitingHtml(view) {
    return '<section class="night-zone night-waiting" aria-label="Esperando">' +
      nightHeadHtml(view, "Minijuego") +
      '<div class="waiting-moon ready-waiting">' +
      icon("moon", "icon-waiting-moon") +
      "<strong>Esperando al valle</strong>" +
      '<p class="ready-count">' + view.nightConfirmedCount + " de " +
      (view.nightConfirmedTotal || view.players.length) +
      " listos</p>" +
      "<p>En silencio…</p></div></section>";
  }

  /* Mapa ilustrado del valle: lugares como zonas con nombre centrado,
     sin rejilla de personas. Posiciones fijas para que se lea como un
     mapa; la confirmación final es la misma luna para todos. */
  function valleyMapHtml(view, destination) {
    var spots = {
      iglesia: "map-iglesia", molino: "map-molino", plaza: "map-plaza",
      pozo: "map-pozo", mercado: "map-mercado"
    };
    return '<div class="valley-map" role="group" aria-label="Mapa del valle">' +
      '<svg class="valley-map-bg" viewBox="0 0 400 300" ' +
      'preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="map-hill" d="M0 92 Q110 30 220 70 T400 62 V300 H0 Z"/>' +
      '<path class="map-hill2" d="M0 190 Q140 130 260 168 T400 158 V300 H0 Z"/>' +
      '<path class="map-river" d="M-10 262 C90 232 150 286 240 258 ' +
      'S360 224 410 244" fill="none"/>' +
      '<path class="map-path" d="M200 150 L84 84 M200 150 L322 78 ' +
      'M200 150 L92 228 M200 150 L316 224" fill="none"/>' +
      '<g class="map-trees"><path d="M36 150 l9-24 9 24z"/>' +
      '<path d="M356 140 l9-24 9 24z"/><path d="M196 52 l8-20 8 20z"/>' +
      '<path d="M150 252 l8-20 8 20z"/></g></svg>' +
      config.PUBLIC_PLACES.map(function (place) {
        return '<button type="button" class="map-place ' +
          spots[place.id] +
          (destination === place.id ? " place-selected" : "") +
          '" data-action="night-destination" data-id="' + place.id +
          '" aria-label="Ir a ' + esc(place.name) + ": " +
          esc(place.task) + '">' +
          icon(place.icon) + "<strong>" + esc(place.name) + "</strong>" +
          "<small>" + esc(place.task) + "</small></button>";
      }).join("") + "</div>";
  }

  /* Carrera de tareas: en el mapa, antes de salir, el objetivo de
     esta noche (sin conteo en vivo: rompería el camuflaje); al
     amanecer, el resultado de anoche. Sin decir quién hizo qué. */
  function tasksProgressHtml(view) {
    if (!view.valleVivo || !view.tasks) return "";
    if (view.phase === "night") {
      return '<p class="tasks-progress" role="status">' +
        "<strong>Esta noche: " + view.tasks.goal +
        " tareas para frenar el sabotaje.</strong> " +
        "Dormir es seguro, pero no ayudas al pueblo contra el " +
        "sabotaje de los lobos.</p>";
    }
    var shownProgress = Math.min(view.tasks.progress, view.tasks.goal);
    var pct = view.tasks.goal
      ? Math.min(100, Math.round(
          100 * shownProgress / view.tasks.goal)) : 0;
    var verdict = view.tasks.justBlocked
      ? "" /* ya lo dice el banner en grande de encima */
      : shownProgress >= view.tasks.goal
        ? "Objetivo cumplido."
        : "No llegaron al objetivo.";
    return '<p class="tasks-progress" role="status">' +
      "<strong>Tareas de anoche: " + shownProgress +
      " de " + view.tasks.goal + ".</strong>" +
      (verdict ? " " + verdict : "") +
      '<span class="task-bar" aria-hidden="true"><span style="width:' +
      pct + '%"></span></span></p>';
  }

  /* Elección privada de presa: solo la ve la manada. Para el resto
     es la espera normal de la noche. */
  function victimChoiceHtml(view) {
    var priv = view.private || {};
    var choice = priv.victimChoice;
    if (!choice) return nightReadyWaitingHtml(view);
    var packVotes = (priv.pack || []).map(function (w) {
      return w.name + ": " +
        (w.victimVote ? playerName(view, w.victimVote) : "sin elegir") +
        (w.victimConfirmed ? " ✓" : "");
    }).join(" · ");
    return '<section class="night-zone victim-choice" ' +
      'aria-label="La manada elige la presa">' +
      nightHeadHtml(view, "Minijuego") + sabotageFinalHtml(view) +
      '<p class="night-step">Habéis cazado bien a varias personas. ' +
      "¿Quién cae de verdad?</p>" +
      "<p>Solo morirá la elegida. Las demás presas sobreviven sin " +
      "que el pueblo sepa quién fue atacado. Empate: al azar entre " +
      "las más votadas.</p>" +
      '<div class="victim-options" role="group" ' +
      'aria-label="Presas cazadas">' +
      shuffled(view, choice.options, "presas-elegidas").map(function (option) {
        var votes = Object.keys(choice.votes).filter(function (wolfId) {
          return choice.votes[wolfId] === option.targetId;
        }).length;
        var style = config.HUNT_STYLES.filter(function (x) {
          return x.id === option.style;
        })[0];
        var place = components.placeMeta(option.place);
        return '<button type="button" class="place-card victim-card' +
          (choice.myVote === option.targetId ? " place-selected" : "") +
          '" data-action="victim-vote" data-id="' +
          esc(option.targetId) + '"' +
          (choice.myConfirmed ? " disabled" : "") + ">" +
          icon(style ? style.icon : "lobo", "icon-big") +
          "<strong>" + esc(option.targetName) + "</strong>" +
          "<small>" + esc(option.wolfName) + " · " +
          esc(style ? style.name : option.style) + " · " +
          esc(place ? place.name : option.place) + "</small>" +
          (votes ? '<span class="victim-votes">' + votes +
            (votes === 1 ? " voto" : " votos") + "</span>" : "") +
          "</button>";
      }).join("") + "</div>" +
      '<p class="option-desc">Manada: ' + esc(packVotes) + ".</p>" +
      '<button type="button" class="btn btn-danger btn-action" ' +
      'data-action="victim-confirm"' +
      (choice.myVote && !choice.myConfirmed ? "" : " disabled") + ">" +
      icon("lobo") + " " +
      (choice.myConfirmed
        ? "Elección confirmada · " + choice.confirmedCount + "/" +
          choice.total
        : choice.myVote
          ? "Confirmar: cae " + esc(playerName(view, choice.myVote))
          : "Elige una presa") +
      "</button></section>";
  }

  /* Medianoche, paso 1: el mapa. Dormir en casa o salir a un lugar. */
  function nightMapHtml(view) {
    var priv = view.private || {};
    var destination = ui.selectedDestination || priv.myDestination || null;
    var detail;
    if (!view.me.alive) {
      /* Fantasma: el mismo mapa que los vivos. Elige un lugar para
         su tarea difícil; no duerme en casa. */
      detail = destination && destination !== "casa"
        ? "Tarea difícil en " +
          (components.placeMeta(destination) || {}).name +
          ": objetivo mucho mayor que el de los vivos. Si la " +
          (view.me.role === "lobo"
            ? "completas, resta 1 tarea al pueblo; si no, no pasa nada."
            : "completas, suma 1 para el pueblo; si no, no pasa nada.")
        : view.me.role === "lobo"
          ? "Elige un lugar para tu tarea difícil: si la completas, " +
            "resta 1 tarea al pueblo. No sabes quién es quién."
          : "Elige un lugar para ayudar con una tarea difícil. " +
            "No sabes quién es quién.";
    } else if (view.me.role === "lobo") {
      var pack = (priv.pack || []).map(function (w) {
        var d = w.destination
          ? (components.placeMeta(w.destination) || {}).name : "…";
        return w.name + "→" + d;
      }).join(" · ");
      detail = destination === "casa"
        ? "Los lobos no duermen en casa: elige un lugar. Manada: " + pack
        : destination
          ? "Solo podrás cazar a quien vaya a " +
            (components.placeMeta(destination) || {}).name +
            ". Manada: " + pack
          : "Elige un lugar: solo cazarás a quien esté allí. Manada: " + pack;
    } else {
      detail = destination === "casa"
        ? "Dormir es seguro, pero no ayudas al pueblo contra el sabotaje de los lobos."
        : destination
          ? "Tarea en " + (components.placeMeta(destination) || {}).name +
            ": si la completas, suma 1 para frenar el sabotaje de esta noche. A medias, 0."
          : "Dormir es seguro, pero no ayudas al pueblo contra el sabotaje de los lobos. Salir suma tarea… y te expone.";
    }
    /* El lobo y el fantasma ven la misma tarjeta de dormir,
       bloqueada y con el motivo en su pantalla: la carcasa no
       cambia para los vecinos. */
    var wolfCantSleep = !view.me.alive ||
      (view.me.alive && view.me.role === "lobo");
    var cantSleepText = !view.me.alive
      ? "Los fantasmas no duermen: ayuda con una tarea difícil"
      : "Los lobos no duermen en casa";
    return '<section class="night-zone" aria-label="Mapa del valle">' +
      nightHeadHtml(view, "Medianoche · El mapa") +
      '<p class="night-step">¿Dormir o salir al valle?</p>' +
      tasksProgressHtml(view) +
      valleyMapHtml(view, destination) +
      '<button type="button" class="sleep-card' +
        (destination === "casa" && !wolfCantSleep ? " place-selected" : "") +
        (wolfCantSleep ? " sleep-card-blocked" : "") +
        '" data-action="night-destination" data-id="casa"' +
        (wolfCantSleep
          ? ' disabled aria-label="Dormir en casa: ' +
            esc(cantSleepText) + '"'
          : "") + ">" +
        icon("casa") +
        "<span><strong>Dormir en casa</strong>" +
        "<small>" + (wolfCantSleep
          ? cantSleepText
          : "Seguro, pero no ayudas contra el sabotaje") +
        "</small></span></button>" +
      '<p class="night-detail">' + icon("moon") + " " + esc(detail) + "</p>" +
      '<button type="button" class="btn btn-primary btn-action" ' +
      'data-action="night-to-action"' +
      (destination && !(wolfCantSleep && destination === "casa")
        ? "" : " disabled") +
      ">" + (destination && !(wolfCantSleep && destination === "casa")
        ? "Continuar: " +
          esc((components.placeMeta(destination) || {}).name || "")
        : wolfCantSleep ? "Toca un lugar del valle"
        : "Toca un lugar o tu casa") + "</button>" +
      "</section>";
  }

  /* Sabotaje de la manada, votado en Medianoche. Cada lobo ve en
     vivo qué elige cada compañero, con su nombre, y cada tarjeta
     dice quién la ha elegido. */
  function sabotageChoiceLabel(chosen, sabotageId) {
    if (!chosen) return "aún no ha elegido";
    if (!sabotageId) return "Sin sabotaje";
    var sab = config.SABOTAGES.filter(function (x) {
      return x.id === sabotageId;
    })[0];
    return sab ? sab.name : "Sin sabotaje";
  }
  function wolfSabotageHtml(view) {
    var priv = view.private || {};
    if (!priv.sabotageAvailable) {
      return '<div class="waiting-moon"><p>' + icon("lobo", "icon-big") +
        "</p><p>La presa se decide al entrar en tu lugar: solo quien " +
        "esté allí. Esta noche no hay sabotaje.</p></div>";
    }
    var options = [{ id: "", name: "Sin sabotaje", icon: "silencio",
      desc: "No sabotear esta noche." }]
      .concat(config.SABOTAGES.map(function (s) {
        return sabotageMeta(view, s.id);
      }));
    var selected = ui.selectedSabotage !== undefined
      ? ui.selectedSabotage
      : priv.mySabotageChosen ? (priv.mySabotageVote || "") : null;
    var pack = priv.pack || [];
    var rows = [{ name: "Tú", chosen: priv.mySabotageChosen,
        sabotage: priv.mySabotageVote || null, me: true }]
      .concat(pack.filter(function (w) {
        return w.id !== view.me.id;
      }).map(function (w) {
        return { name: w.name, chosen: w.sabotageChosen,
          sabotage: w.sabotage };
      }));
    var liveList = '<div class="pack-sabotage" aria-live="polite" ' +
      'aria-label="Lo que elige cada lobo">' +
      rows.map(function (row) {
        return '<p class="pack-sabotage-row' +
          (row.me ? " pack-sabotage-me" : "") + '">' +
          "<span>" + esc(row.name) + ":</span> <strong>" +
          esc(sabotageChoiceLabel(row.chosen, row.sabotage)) +
          "</strong></p>";
      }).join("") + "</div>";
    return '<p class="night-step">¿Qué sabotaje elegís?</p>' +
      liveList +
      '<div class="sabotage-grid">' +
      shuffled(view, options, "sabotaje").map(function (sab) {
        var voters = rows.filter(function (row) {
          return row.chosen && (row.sabotage || "") === sab.id;
        }).map(function (row) { return row.name; });
        return '<button type="button" class="place-card' +
          (selected === sab.id ? " place-selected" : "") +
          '" data-action="sabotage-select" data-id="' + sab.id + '">' +
          icon(sab.icon) + "<strong>" + esc(sab.name) + "</strong>" +
          "<small>" + esc(sab.desc) + "</small>" +
          (voters.length
            ? '<small class="sabotage-voters">' +
              esc(voters.join(", ")) + "</small>" : "") +
          "</button>";
      }).join("") + "</div>" +
      '<p class="option-desc">Sin mayoría, sale uno al azar entre ' +
      "los elegidos. Si el pueblo completa sus tareas, fracasa.</p>";
  }
  /* Sabotaje ya cerrado, destacado para la manada durante el
     minijuego. Al pueblo no le llega hasta el amanecer. */
  function sabotageFinalHtml(view) {
    var priv = view.private || {};
    if (!view.me || !view.me.alive || view.me.role !== "lobo" ||
        view.nightRound < 2) return "";
    var sab = config.SABOTAGES.filter(function (x) {
      return x.id === priv.sabotageFinal;
    })[0];
    return '<p class="sabotage-final" role="status">' +
      icon("sabotaje") + " Sabotaje elegido: <strong>" +
      esc(sab ? sab.name : "Sin sabotaje") + "</strong></p>";
  }

  /* Medianoche, paso 2: movimiento privado, misma carcasa. */
  function nightActionHtml(view) {
    var priv = view.private || {};
    var destination = ui.selectedDestination || priv.myDestination || "casa";
    var targetId = ui.selectedTarget || priv.myNightTarget || null;
    /* La Vidente no aparece entre sus opciones; si quedara una
       selección vieja sobre sí misma, se descarta en pantalla. */
    if (view.me.role === "vidente" && targetId === view.me.id)
      targetId = null;
    var option = ui.selectedOption || priv.myNightOption ||
      nightDefaults(view);
    var optionPlayers = view.players.filter(function (p) {
      if (!p.alive) return false;
      if ((view.me.role === "vidente" || view.me.role === "bruja") &&
          p.id === view.me.id) return false;
      return true;
    });
    var players = shuffled(view, optionPlayers, "jugadores");
    var detail = nightDetail(view, destination, targetId, option);
    var choices = nightOptionChoices(view);
    var canConfirm = nightCanConfirm(view, destination, targetId, option);
    /* Solo elige persona quien tiene a quién elegir: Vidente,
       Protector y Bruja (veneno), y solo en vida. */
    var cupidChoosing = isCupidChoosing(view);
    var showGrid = view.me.alive &&
      (["vidente", "protector", "bruja"].indexOf(view.me.role) >= 0 ||
       cupidChoosing);
    return '<section class="night-zone night-action-zone' +
      (view.me.role === "lobo" ? " night-action-sabotage"
        : showGrid ? " night-action-people" : "") +
      '" aria-label="Movimiento secreto">' +
      nightHeadHtml(view, "Medianoche · Tu movimiento") +
      '<p class="night-step">En ' +
        esc((components.placeMeta(destination) || {}).name || destination) +
        " · tu movimiento en secreto</p>" +
      (showGrid
        ? '<div class="night-grid' +
          (players.length >= 13 ? " night-full" : "") + '">' +
          players.map(function (p, i) {
            var home = p.home ? components.placeMeta(p.home) : null;
            var invalid = view.me.role === "protector" &&
              ((priv.protectorLeft != null && priv.protectorLeft <= 0) ||
               p.id === priv.protectorLastPerson);
            var seatSelected = cupidChoosing
              ? cupidSelection(view).indexOf(p.id) >= 0
              : targetId === p.id;
            return '<button type="button" class="night-seat' +
              (seatSelected ? " night-seat-selected" : "") +
              (view.me && p.id === view.me.id ? " night-seat-me" : "") +
              '" data-action="night-select" data-id="' + esc(p.id) + '"' +
              (invalid ? " disabled" : "") +
              ' aria-label="' + esc(p.name) + '">' +
              '<span class="night-avatar" style="background:' +
                avatarColor(p.id, i) + '">' +
                esc(p.name.slice(0, 1).toUpperCase()) +
              "</span>" +
              '<span class="night-name">' + esc(p.name) +
                (view.me && p.id === view.me.id ? " (tú)" : "") + "</span>" +
              '<span class="night-home">' +
                (home ? icon(home.icon, "icon-tiny") + " " +
                  esc(home.name) : "") +
              "</span></button>";
          }).join("") + "</div>"
        : view.me.alive && view.me.role === "lobo"
          ? wolfSabotageHtml(view)
          : '<div class="waiting-moon"><p>' +
            icon(destination === "casa" ? "casa"
              : (components.placeMeta(destination) || {}).icon || "moon",
              "icon-big") +
            "</p><p>" + (!view.me.alive
              ? (view.me.role === "lobo" ? "Harás en " : "Ayudarás en ") +
                esc((components.placeMeta(destination) || {}).name || "") +
                " una tarea mucho más difícil. Si la completas, " +
                (view.me.role === "lobo"
                  ? "resta 1 tarea al pueblo. "
                  : "suma 1 para el pueblo. ") +
                "La noche no te esperará."
              : destination === "casa"
                ? "Dormir es seguro, pero no ayudas al pueblo contra el sabotaje de los lobos."
                : "Irás a " +
                  esc((components.placeMeta(destination) || {}).name || "") +
                  " a hacer su tarea. Nadie sabrá que estás allí.") +
            "</p></div>") +
      '<p class="night-detail">' + icon(detail.icon) + " " +
        esc(detail.text) + "</p>" +
      (choices.length && view.me.role !== "lobo"
        ? '<div class="option-row" role="group" aria-label="Opciones">' +
          choices.map(function (choice) {
            return '<button type="button" class="option-chip' +
              (option === choice.id ? " option-active" : "") +
              '" data-action="night-option" data-id="' + choice.id +
              '" title="' + esc(choice.desc) + '">' +
              (choice.icon ? icon(choice.icon, "icon-tiny") + " " : "") +
              esc(choice.label) + "</button>";
          }).join("") + "</div>" +
          '<p class="option-desc">' + esc((choices.filter(function (c) {
            return c.id === option;
          })[0] || {}).desc || "") + "</p>"
        : "") +
      (view.me.alive && view.me.role === "bruja" && priv.potions &&
          priv.potions.life
        ? '<button type="button" class="btn witch-save-toggle' +
          (priv.witchSaveDecision ? " btn-primary" : "") +
          '" data-action="witch-save-toggle">' + icon("moon") + " " +
          (priv.witchSaveDecision
            ? "Si atacan a alguien, lo salvarás"
            : "Si atacan a alguien, ¿lo salvas?") + "</button>"
        : "") +
      '<div class="btn-row night-nav">' +
      '<button type="button" class="btn" data-action="night-back-map">' +
      "Volver al mapa</button></div>" +
      moonHtml("night-confirm",
        canConfirm ? "Mantén la luna para confirmar"
          : "Completa tu movimiento",
        view.nightConfirmedCount + "/" +
          (view.nightConfirmedTotal || view.players.length) +
          " del valle ya se mueve",
        canConfirm) +
      "</section>";
  }

  function nightRound1Html(view) {
    var priv = view.private || {};
    if (priv.myNightConfirmed) return nightWaitingHtml(view);
    return ui.nightStep === "accion"
      ? nightActionHtml(view) : nightMapHtml(view);
  }

  function nightWaitingHtml(view) {
    var label = view.nightRound === 2 ? "Minijuego" : "Medianoche";
    return '<section class="night-zone night-waiting" aria-label="Esperando">' +
      nightHeadHtml(view, label) +
      '<div class="waiting-moon">' +
      waitingMoonHtml("El valle se mueve en silencio",
        view.nightConfirmedCount + "/" +
          (view.nightConfirmedTotal || view.players.length) +
          " han confirmado. Nadie sabe dónde has ido.") +
      "</div></section>";
  }

  /* Dificultad situacional de la caza, solo en la pantalla
     privada del lobo: testigos = presas en su lugar menos la
     elegida (da igual cuál elija, el número no cambia) y estilo
     marcado. La frase se ve al elegir presa y estilo, y viaja
     al minijuego como zona y velocidad; a los demás no les llega
     nada de esto y la carcasa del minijuego no cambia. */
  function huntDifficulty(view) {
    var priv = view.private || {};
    var prey = priv.huntTargets || [];
    return config.huntDifficulty(Math.max(0, prey.length - 1),
      ui.selectedOption || "sigilosa");
  }

  /* Paso 2: el minijuego. Misma carcasa para dormir, tarea y caza. */
  function minigameKindFor(view) {
    var priv = view.private || {};
    var dest = priv.myDestination || "casa";
    if (view.me.alive && view.me.role === "lobo" &&
        ui.huntMode === "caza") return "caza";
    if (dest === "casa") return "dormir";
    /* Una de las cuatro tareas del lugar, sin repetir la de anoche. */
    return priv.myTaskKind || dest;
  }
  function taskNameForKind(kind) {
    for (var i = 0; i < config.PLACES.length; i++) {
      var tasks = config.PLACES[i].tasks || [];
      for (var j = 0; j < tasks.length; j++)
        if (tasks[j].id === kind) return tasks[j].name;
    }
    return "Tarea";
  }
  function minigameTitleFor(view, kind) {
    var priv = view.private || {};
    var dest = priv.myDestination || "casa";
    if (kind === "caza") return "La caza";
    if (kind === "dormir") return "Dormir en casa";
    var place = components.placeMeta(dest);
    return place ? place.name + " · " + taskNameForKind(kind) : "Tarea";
  }

  function nightGameHtml(view) {
    var me = view.me;
    var priv = view.private || {};
    if (priv.myNightConfirmed) return nightReadyWaitingHtml(view);
    /* El lobo primero decide: cazar a quien esté aquí o fingir tarea. */
    if (me.alive && me.role === "lobo" && !ui.huntMode) {
      var dest = priv.myDestination || "casa";
      var preyIds = priv.huntTargets || [];
      var prey = view.players.filter(function (p) {
        return preyIds.indexOf(p.id) >= 0;
      });
      var pack = (priv.pack || []).map(function (w) {
        var d = w.destination
          ? (components.placeMeta(w.destination) || {}).name : "…";
        var hunt = w.hunt
          ? (w.hunt.success ? " · cazó" : " · falló") : "";
        return w.name + "→" + d + hunt;
      }).join(" · ");
      var body;
      if (!prey.length) {
        body = '<div class="waiting-moon"><p>' +
          icon(components.placeMeta(dest).icon, "icon-big") +
          "</p><p>Nadie más ha venido a " +
          esc(components.placeMeta(dest).name) +
          ": no hay presa aquí. Finge la tarea.</p>" +
          '<button type="button" class="btn btn-primary btn-action" ' +
          'data-action="hunt-mode" data-id="tarea">Fingir la tarea</button></div>';
      } else {
        var targetId = ui.selectedTarget;
        var style = ui.selectedOption || "sigilosa";
        var occupants = priv.placeOccupants || [];
        body = '<p class="night-step">En ' +
          esc(components.placeMeta(dest).name) + " estáis " +
          occupants.length + ": " +
          esc(occupants.map(function (o) {
            return o.name + (o.isWolf && o.id !== me.id
              ? " (tu compañero lobo)" : "");
          }).join(", ")) +
          ". Elige presa y estilo</p>" +
          '<div class="night-grid hunt-grid' +
          (view.players.length >= 13 && prey.length >= 7
            ? " hunt-full" : "") + '">' +
          shuffled(view, prey, "presas").map(function (p, i) {
            return '<button type="button" class="night-seat' +
              (targetId === p.id ? " night-seat-selected" : "") +
              '" data-action="hunt-prey" data-id="' + esc(p.id) + '">' +
              '<span class="night-avatar" style="background:' +
                avatarColor(p.id, i) + '">' +
                esc(p.name.slice(0, 1).toUpperCase()) + "</span>" +
              '<span class="night-name">' + esc(p.name) + "</span>" +
              '<span class="night-home">está aquí</span></button>';
          }).join("") + "</div>" +
          '<div class="option-row" role="group" aria-label="Estilo de caza">' +
          config.HUNT_STYLES.map(function (s) {
            return '<button type="button" class="option-chip' +
              (style === s.id ? " option-active" : "") +
              '" data-action="hunt-style" data-id="' + s.id + '">' +
              icon(s.icon, "icon-tiny") + " " + esc(s.name) + "</button>";
          }).join("") + "</div>" +
          '<p class="option-desc" aria-live="polite">' +
          '<strong class="hunt-difficulty">' +
          esc(huntDifficulty(view).phrase) + "</strong> " +
          esc(config.huntStyleDescFor(
            config.HUNT_STYLES.filter(
              function (s) { return s.id === style; })[0],
            cluesOn(view))) +
          (cluesOn(view)
            ? " Si hay testigos y sobreviven, recibirán una pista."
            : " Los testigos endurecen la caza.") + "</p>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn" data-action="hunt-mode" ' +
          'data-id="tarea">Fingir tarea</button>' +
          '<button type="button" class="btn btn-danger btn-action" ' +
          'data-action="hunt-mode" data-id="caza"' +
          (targetId ? "" : " disabled") + ">" + icon("lobo") +
          (targetId ? " Cazar a " + esc(playerName(view, targetId))
                    : " Elige una presa") + "</button></div>";
      }
      return '<section class="night-zone hunt-zone" aria-label="La caza">' +
        nightHeadHtml(view, "Minijuego · La caza") +
        sabotageFinalHtml(view) + body +
        '<p class="night-detail">' + icon("moon") + " Compañeros: " +
        esc(pack) + ". Si cazáis bien a personas distintas, " +
        "la manada elegirá quién cae.</p>" +
        (view.nightGameCapReached
          ? '<p class="night-detail">' + icon("espera") +
            " Se acabó el tiempo.</p>" +
            '<button type="button" class="btn btn-primary btn-big ' +
            'mg-ready" data-action="night-game-ready">' +
            "Tarea terminada</button>"
          : "") +
        "</section>";
    }
    var kind = minigameKindFor(view);
    var title = minigameTitleFor(view, kind);
    var hard = !me.alive;
    var key = view.matchId + "|" + view.nightNumber + "|" + kind + "|" +
      (priv.myDestination || "casa") + "|" + (ui.huntMode || "") +
      (hard ? "|fantasma" : "") +
      (kind === "caza"
        ? "|" + huntDifficulty(view).level + "|" +
          (ui.selectedOption || "sigilosa")
        : "");
    return '<section class="night-zone" aria-label="Minijuego">' +
      nightHeadHtml(view, "Minijuego") + sabotageFinalHtml(view) +
      '<div class="minigame" data-minigame="' + kind +
      '" data-title="' + esc(title) + '" data-key="' + esc(key) +
      (hard ? '" data-hard="1' : "") +
      '"></div></section>';
  }

  function nightScreenHtml(view) {
    if (!view.me) {
      if (view.nightRound === 2 || view.nightRound === 3)
        return nightReadyWaitingHtml(view);
      return '<section class="night-zone night-waiting">' +
        nightHeadHtml(view, "Medianoche") +
        '<div class="waiting-moon">' +
        waitingMoonHtml("El valle se mueve en silencio",
          view.nightConfirmedCount + "/" +
            (view.nightConfirmedTotal || view.players.length) +
            " han confirmado.") +
        "<p>Tu dispositivo narra la noche.</p></div></section>";
    }
    if (view.nightRound === 3) {
      if (view.me.alive && view.me.role === "lobo")
        return victimChoiceHtml(view);
      return nightReadyWaitingHtml(view);
    }
    return view.nightRound === 2 ? nightGameHtml(view)
      : nightRound1Html(view);
  }

  /* ---------- Investigación diurna ---------- */

  function investigationHtml(view) {
    var priv = view.private || {};
    var info = view.investigation || { confirmedCount: 0, total: 0, sealed: [] };
    var head = sabotageBannerHtml(view) +
      '<div class="board-head">' +
      '<span class="board-chip">' + info.confirmedCount + "/" + info.total +
      " han recogido su pista</span>" +
      (A().paused
        ? '<span class="board-chip board-paused">' +
          icon("pause", "icon-tiny") + " Pausa</span>" : "") +
      "</div>";
    if (view.gate) {
      return '<section class="board-zone" aria-label="Investigación">' + head +
        '<div class="waiting-moon">' +
        waitingMoonHtml("Tiempo acabado",
          view.me && !view.me.alive
            ? "Eres un fantasma: no investigas ni das el listo."
            : "Tu pista ya está decidida. Toca «Listo» abajo.") +
        "</div></section>";
    }
    if (!view.me || !view.me.alive || priv.investigationConfirmed) {
      return '<section class="board-zone" aria-label="Investigación">' + head +
        '<div class="waiting-moon">' +
        waitingMoonHtml("El pueblo investiga",
          view.me && !view.me.alive
            ? "Eres un fantasma: no recibes pista ni das el listo. " +
              "Podrás susurrar al acusar."
            : "Tu pista es privada hasta la ronda de pruebas.") +
        "</div></section>";
    }
    var choice = ui.investigationChoice ||
      (priv.myInvestigation && priv.myInvestigation.choice) || "pista";
    var dest = priv.myDestination || "casa";
    var destMeta = components.placeMeta(dest);
    var clueDesc = dest === "casa"
      ? "Dormiste en casa: tu pista saldrá de lo que se oyó cerca."
      : "Estuviste en " + (destMeta ? destMeta.name : dest) +
        ": tu pista saldrá de lo que pasó cerca.";
    var sealedChips = "";
    if (choice === "autopsia" && info.sealed.length > 1) {
      var bodyTarget = ui.investigationTarget || info.sealed[0].id;
      sealedChips = '<div class="option-row" role="group" ' +
        'aria-label="Cuerpo sellado">' +
        info.sealed.map(function (body) {
          return '<button type="button" class="option-chip' +
            (bodyTarget === body.id ? " option-active" : "") +
            '" data-action="investigate-target" data-id="' + body.id + '">' +
            icon("candado", "icon-tiny") + " " + esc(body.name) +
            " (" + body.autopsyCount + "/2)</button>";
        }).join("") + "</div>";
    }
    var sealedLine = info.sealed.length
      ? '<p class="night-detail">' + icon("candado") +
        " Identidad sellada: " + info.sealed.map(function (body) {
          return esc(body.name) + " (" + body.autopsyCount + "/2 autopsias)";
        }).join(", ") +
        ". Se sabrá con 2 autopsias o mañana al amanecer.</p>"
      : "";
    var cards = [{
      id: "pista", name: "Recoger mi pista", icon: "huella",
      desc: clueDesc + " Señalará una zona o dos nombres, nunca " +
        "a un lobo seguro."
    }];
    if (info.sealed.length) {
      cards.push({
        id: "autopsia", name: "Ayudar en la autopsia", icon: "prueba",
        desc: "En vez de tu pista, sabrás si era lobo o pueblo. " +
          "Con 2 autopsias, su identidad se abre."
      });
    }
    return '<section class="board-zone investigation-zone" ' +
      'aria-label="Investigación">' + head +
      sealedLine +
      '<div class="investigation-grid investigation-grid-' +
      cards.length + '">' +
      cards.map(function (card) {
        return '<button type="button" class="place-card investigation-card' +
          (choice === card.id ? " place-selected" : "") +
          '" data-action="investigate-choice" data-id="' + card.id + '">' +
          icon(card.icon, "icon-big") + "<strong>" + esc(card.name) +
          "</strong><small>" + esc(card.desc) + "</small></button>";
      }).join("") + "</div>" + sealedChips +
      '<button type="button" class="btn btn-primary btn-action" ' +
      'data-action="investigate-confirm">' +
      (choice === "autopsia" ? "Hacer la autopsia" : "Recoger mi pista") +
      "</button></section>";
  }

  /* Resultado de la investigación: tu pista en grande y «Listo». */
  function resultadoHtml(view) {
    var priv = view.private || {};
    var hand = priv.evidence || [];
    var latest = hand.length ? hand[hand.length - 1] : null;
    var body;
    if (!view.me) {
      body = '<div class="waiting-moon"><p>' + icon("prueba", "icon-big") +
        "</p><p>Cada uno lee su pista. Después, pruebas por turnos.</p></div>";
    } else if (view.me && view.me.alive && latest) {
      body = '<div class="result-card">' + icon(latest.icon || "prueba", "icon-big") +
        "<strong>" + esc(latest.title) + "</strong>" +
        "<p>" + esc(latest.text) + "</p>" +
        "<small>" + esc(latest.effectText) + "</small></div>";
    } else if (view.me && !view.me.alive) {
      body = '<div class="waiting-moon"><p>' + icon("fantasma", "icon-big") +
        "</p><p>Eres un fantasma: sin pista y sin dar el listo. " +
        "Podrás susurrar al acusar.</p></div>";
    } else {
      body = '<div class="waiting-moon"><p>' + icon("silencio", "icon-big") +
        "</p><p><strong>Sin prueba.</strong> En la ronda de pruebas " +
        "los demás verán «Sin prueba».</p></div>";
    }
    return '<section class="board-zone resultado-zone" aria-label="Tu pista">' +
      '<div class="board-head"><span class="board-chip">' +
      icon("prueba", "icon-tiny") + " Tu pista</span></div>" +
      body +
      "</section>";
  }

  /* Ronda de pruebas por turnos, antes del debate y sin
     temporizador: en tu turno muestras una prueba o te la guardas;
     si la muestras se ve en grande en todos los dispositivos y tú tocas
     Continuar. Todos pasan, tengan prueba o no. */
  function pruebasHtml(view) {
    var round = view.evidenceRound;
    var priv = view.private || {};
    var me = view.me;
    if (!round) return boardHtml(view);
    var currentName = playerName(view, round.currentId);
    var myTurn = me && round.currentId === me.id;
    var head = '<div class="board-head">' +
      '<span class="board-chip">' + icon("prueba", "icon-tiny") +
      " Turno " + (round.index + 1) + " de " + round.total + "</span>" +
      '<span class="board-chip">' + esc(currentName) + "</span>" +
      (A().paused
        ? '<span class="board-chip board-paused">' +
          icon("pause", "icon-tiny") + " Pausa</span>" : "") +
      "</div>";
    var order = '<div class="evidence-order" aria-hidden="true">' +
      round.order.map(function (id, i) {
        var p = view.players.filter(function (x) { return x.id === id; })[0];
        var state = i < round.index ? "done"
          : i === round.index ? "current" : "next";
        return '<span class="evidence-order-dot evidence-order-' + state +
          '" title="' + esc(p ? p.name : "") + '">' +
          esc(p ? p.name.slice(0, 1).toUpperCase() : "?") + "</span>";
      }).join("") + "</div>";
    /* Lo que ve todo el pueblo de cada turno ya decidido: mostrar
       la prueba, o «Sin prueba» (no tenía o se la guardó). */
    var decisionsHtml = "";
    var decided = round.order.slice(0, round.index).map(function (id) {
      var p = view.players.filter(function (x) { return x.id === id; })[0];
      var d = (round.decisions || {})[id];
      return '<span class="evidence-decision">' +
        esc(p ? p.name : "") + ": " +
        (d === "shown" ? "mostró su prueba" : "<strong>Sin prueba</strong>") +
        "</span>";
    });
    if (decided.length)
      decisionsHtml = '<div class="evidence-decisions" ' +
        'aria-label="Pruebas de cada uno">' + decided.join("") + "</div>";
    var body;
    if (round.stage === "shown" && round.shown) {
      var shown = round.shown;
      body = '<div class="evidence-big" role="status">' +
        icon(shown.icon || "prueba", "icon-huge") +
        "<strong>" + esc(shown.title) + "</strong>" +
        '<p class="evidence-big-by">Prueba de ' + esc(shown.byName) + "</p>" +
        "<p>" + esc(shown.text) + "</p>" +
        "<small>" + esc(shown.effectText) + "</small></div>" +
        (myTurn
          ? '<button type="button" class="btn btn-primary btn-action btn-listo" ' +
            'data-action="evidence-continue">' + icon("check") +
            " Continuar</button>"
          : '<p class="night-detail">' + icon("espera") + " " +
            esc(currentName) + " tocará Continuar cuando la hayáis leído.</p>" +
            (A().role === "host"
              ? '<button type="button" class="btn" data-action="force">' +
                "Saltar este turno</button>" : ""));
    } else if (myTurn && sentRecently("pruebas|" + view.matchId + "|" +
        view.nightNumber + "|" + round.index + ":decide")) {
      body = '<div class="waiting-moon">' +
        waitingMoonHtml("Hecho", "Pasando al siguiente turno…") +
        "</div>";
    } else if (myTurn) {
      var hand = (priv.evidence || []).filter(function (card) {
        return card.presentable;
      });
      body = '<p class="night-step">Tu turno, ' + esc(me.name) +
        ": ¿muestras tu prueba?</p>" +
        (hand.length
          ? '<div class="evidence-hand evidence-hand-turn">' +
            hand.map(function (card) {
              return '<div class="evidence-card">' +
                icon(card.icon || "prueba") +
                "<span><strong>" + esc(card.title) + ".</strong> " +
                esc(card.text) + " <em>" + esc(card.effectText) +
                "</em></span>" +
                '<button type="button" class="btn btn-primary btn-small" ' +
                'data-action="evidence-show" data-id="' + card.id +
                '">Mostrar mi prueba</button></div>';
            }).join("") + "</div>"
          : '<div class="waiting-moon"><p>' + icon("silencio", "icon-big") +
            "</p><p><strong>Sin prueba</strong> que mostrar.</p></div>") +
        '<button type="button" class="btn btn-action" ' +
        'data-action="evidence-keep">' +
        (hand.length
          ? "Guardármela (los demás verán «Sin prueba»)"
          : "Sin prueba") + "</button>";
    } else {
      body = '<div class="waiting-moon">' +
        waitingMoonHtml("Turno de " + currentName,
          "Sin prisa: no hay temporizador en las pruebas.") +
        "<p>" + esc(currentName) +
        " decide si muestra su prueba o se la guarda. " +
        "Si se la guarda, verás «Sin prueba».</p>" +
        (A().role === "host"
          ? '<button type="button" class="btn" data-action="force">' +
            "Saltar este turno</button>" : "") +
        "</div>";
    }
    return '<section class="board-zone pruebas-zone" ' +
      'aria-label="Ronda de pruebas">' + head +
      order + decisionsHtml + body + "</section>";
  }

  /* Amanecer en dos momentos separados, en pantalla y en audio.
     Primero: tareas y sabotaje, en grande y nada más. Después:
     quién no ha despertado, en grande. Nada mezclado. */
  function dawnOverlayHtml(view) {
    if (view.phase !== "dawn") return "";
    var info = view.dawnInfo;
    if (view.dawnStage === "tasks" && info) {
      var t = view.tasks || { progress: 0, goal: 0 };
      /* Una luna por tarea que hacía falta: llena con su marca si
         se hizo, vacía y tachada si faltó. De un vistazo, sin barra. */
      var doneTasks = Math.min(t.progress, t.goal);
      var missedTasks = Math.max(0, t.goal - t.progress);
      var moons = "";
      for (var mi = 0; mi < t.goal; mi++) {
        moons += mi < doneTasks
          ? '<span class="dawn-task dawn-task-done">' +
            icon("check") + "</span>"
          : '<span class="dawn-task dawn-task-missed">' +
            icon("moon") + "</span>";
      }
      var tasksCaption = !t.goal ? ""
        : missedTasks === 0
          ? doneTasks + " de " + t.goal + " tareas · todas hechas"
          : doneTasks === 0
            ? "Ninguna de las " + t.goal + " tareas se completó"
            : doneTasks + " de " + t.goal + " tareas · " +
              (missedTasks === 1 ? "faltó 1" : "faltaron " + missedTasks);
      var sabMeta = info.sabotage
        ? sabotageMeta(view, info.sabotage) : null;
      var sabotageName = sabMeta ? sabMeta.name : "";
      return '<div class="death-overlay dawn-overlay dawn-tasks-overlay" ' +
        'data-overlay-key="' + esc([view.matchId, "dawn-tasks",
          view.nightNumber].join("|")) + '" role="alert" ' +
        'aria-label="' + esc(info.tasksHeadline +
          (sabotageName ? " Sabotaje: " + sabotageName + "." : "") +
          " " + info.tasksSubline) + '">' +
        '<div class="death-bell">' + icon("campana", "icon-big") +
        "</div>" +
        '<p class="cinematic-cause">Amanecer</p>' +
        '<h2 class="dawn-headline">' + esc(info.tasksHeadline) +
        "</h2>" +
        '<p class="dawn-subline">' + esc(info.tasksSubline) + "</p>" +
        (t.goal
          ? '<div class="dawn-tasks' +
            (t.goal >= 9 ? " dawn-tasks-many" : "") +
            '" role="img" aria-label="' +
            esc(tasksCaption) + '">' +
            '<span class="dawn-tasks-moons" aria-hidden="true">' +
            moons + "</span>" +
            '<span class="dawn-tasks-caption">' + esc(tasksCaption) +
            "</span></div>"
          : "") +
        (sabMeta
          ? '<p class="dawn-sabotage">' +
            '<span class="dawn-sabotage-icon">' +
            icon(sabMeta.icon) + "</span>" +
            '<span class="dawn-sabotage-main"><small>' +
            (info.sabotageBlocked
              ? "Sabotaje frenado" : "Sabotaje de hoy") +
            "</small><strong>" + esc(sabotageName) + "</strong></span>" +
            (info.sabotageBlocked
              ? '<span class="dawn-sabotage-failed">Fracasó</span>'
              : "") + "</p>"
          : "") +
        "</div>";
    }
    if (!view.deathsLast.length) return "";
    var first = view.deathsLast[0];
    var others = view.deathsLast.slice(1);
    var key = [view.matchId, "death", view.nightNumber,
      first.id, first.cause].join("|");
    var note = info && info.wakeNote
      ? '<p class="dawn-wake-note">' + esc(info.wakeNote) + "</p>"
      : (view.announcement && !view.dawnStage
        ? '<p class="dawn-wake-note">' + esc(view.announcement) + "</p>"
        : "");
    return '<div class="death-overlay dawn-overlay" data-overlay-key="' +
      esc(key) + '" role="alert" aria-label="' +
      esc(first.name) + ' no ha despertado">' +
      '<div class="death-bell">' + icon("campana", "icon-big") + "</div>" +
      '<p class="cinematic-cause">No ha despertado</p>' +
      '<h2 class="cinematic-name">' + esc(first.name) + "</h2>" +
      (others.length
        ? '<p class="cinematic-note">Tampoco despierta: ' +
          esc(others.map(function (d) { return d.name; }).join(", ")) +
          "</p>" : "") +
      note + seerVisionHtml(view) +
      "</div>";
  }

  /* ---------- Muerte cinematográfica ---------- */

  function deathOverlayHtml(view) {
    var dc = view.deathCurrent;
    if (!dc) return "";
    var me = view.me;
    var isMe = me && dc.id === me.id;
    var body = "";
    /* Pantallas de elegir dentro del overlay (últimas palabras y
       disparo del Cazador): clase propia para que CSS las haga
       caber enteras sin scroll, con la acción siempre visible. */
    var overlayClass = "";
    if (view.phase === "cinematic") {
      body = '<p class="cinematic-cause">' +
        (dc.cause === "votacion" ? "El pueblo ha hablado"
          : dc.cause === "cazador" ? "El disparo resuena"
          : dc.cause === "pena" ? "El amor también mata"
          : "No ha despertado") + "</p>" +
        '<h2 class="cinematic-name">' + esc(dc.name) + "</h2>" +
        (dc.silenced
          ? '<p class="cinematic-note">' + icon("silencio") +
            " La caza fue brutal: no podrá decir nada.</p>"
          : dc.cause === "pena"
            ? '<p class="cinematic-note">' + icon("cupido") +
              " Ha muerto de pena.</p>"
            : '<p class="cinematic-note">Silencio en la mesa…</p>');
    } else if (view.phase === "lastwords") {
      if (view.lastWordsVoice) {
        /* El narrador lee el texto en alto. En su dispositivo se
           ve en grande (también si no hay voz del sistema); en
           los demás, solo se escucha. Después: carta y acción. */
        var voiceText = view.lastWordsVoice.text;
        body = '<p class="cinematic-cause">Últimas palabras de ' +
          esc(dc.name) + "</p>" +
          (A().role === "host"
            ? '<blockquote class="lastwords-quote">«' +
              esc(voiceText) + "»</blockquote>"
            : '<h2 class="cinematic-name cinematic-name-small">' +
              esc(dc.name) + "</h2>" +
              '<p class="cinematic-note">Escuchad al narrador…</p>');
      } else if (isMe && sentRecently("lastwords|" + view.matchId +
          "|" + view.nightNumber + "|" + dc.id, 6000)) {
        body = '<p class="cinematic-cause">Tus últimas palabras</p>' +
          '<h2 class="cinematic-name cinematic-name-small">' +
          esc(dc.name) + "</h2>" +
          '<p class="cinematic-note">Dichas. Escuchad en silencio…</p>';
      } else if (isMe) {
        overlayClass = " death-overlay-choice death-overlay-lastwords";
        var power = ui.lastWordsPower;
        var targetId = ui.selectedTarget;
        var written = ui.lastWordsText || "";
        body = '<p class="cinematic-cause">Tus últimas palabras</p>' +
          '<h2 class="cinematic-name cinematic-name-small">' +
          esc(dc.name) + "</h2>" +
          '<div class="power-grid">' +
          config.LAST_WORD_POWERS.map(function (p) {
            return '<button type="button" class="place-card power-card' +
              (power === p.id ? " place-selected" : "") +
              '" data-action="lastwords-power" data-id="' + p.id + '">' +
              icon(p.icon) + "<strong>" + esc(p.name) + "</strong>" +
              "<small>" + esc(p.desc) + "</small></button>";
          }).join("") + "</div>";
        if (power && power !== "callar") {
          body += '<p class="night-step">¿Sobre quién?</p>' +
            '<div class="night-grid death-targets">' +
            view.players.filter(function (p) {
              return p.alive && p.id !== me.id;
            }).map(function (p, i) {
              return '<button type="button" class="night-seat' +
                (targetId === p.id ? " night-seat-selected" : "") +
                '" data-action="lastwords-target" data-id="' + esc(p.id) +
                '"><span class="night-avatar" style="background:' +
                avatarColor(p.id, i) + '">' +
                esc(p.name.slice(0, 1).toUpperCase()) + "</span>" +
                '<span class="night-name">' + esc(p.name) +
                "</span></button>";
            }).join("") + "</div>";
        }
        var canSpeak = power === "callar" || (power && targetId);
        body += '<label class="lastwords-write">' +
          "<span>Escríbelas (opcional)</span>" +
          '<textarea id="lastWordsTextInput" rows="2" maxlength="' +
          config.LAST_WORDS_TEXT_MAX + '" ' +
          'placeholder="Una o dos frases…">' + esc(written) +
          "</textarea>" +
          '<span class="lastwords-write-meta">' +
          "<small>Las leerá en alto el dispositivo del narrador.</small>" +
          '<small id="lastWordsCount">' + written.length + "/" +
          config.LAST_WORDS_TEXT_MAX + "</small></span></label>" +
          '<div class="btn-row lastwords-actions">' +
          '<button type="button" class="btn" ' +
          'data-action="lastwords-confirm" data-id="omit"' +
          (canSpeak ? "" : " disabled") + ">Sin texto</button>" +
          '<button type="button" class="btn btn-primary btn-action" ' +
          'data-action="lastwords-confirm" data-id="with"' +
          (canSpeak ? "" : " disabled") + ">" +
          (power ? "Confirmar" : "Elige tu poder") + "</button></div>";
      } else {
        body = '<p class="cinematic-cause">Últimas palabras</p>' +
          '<h2 class="cinematic-name">' + esc(dc.name) + "</h2>" +
          '<p class="cinematic-note">Silencio en la mesa…</p>';
      }
    } else if (view.phase === "revealcard") {
      var cardInner = dc.sealed
        ? icon("candado", "icon-huge") +
          "<strong>Identidad sellada</strong>" +
          "<span>" + (cluesOn(view)
            ? "Se sabrá con 2 autopsias o mañana al amanecer."
            : "Se sabrá mañana al amanecer.") + "</span>"
        : icon(dc.role || "cards", "icon-huge") +
          "<strong>Era " +
          esc(dc.role ? config.ROLES[dc.role].name : "") + "</strong>" +
          "<span>" + esc(dc.name) + "</span>";
      body = '<div class="death-card' +
        (dc.sealed ? " death-card-sealed" : " role-bg-" + dc.role) + '">' +
        cardInner + "</div>";
      if (view.lastWords && view.lastWords.playerId === dc.id) {
        if (view.lastWords.writtenText)
          body += '<blockquote class="lastwords-quote ' +
            'lastwords-quote-small">«' +
            esc(view.lastWords.writtenText) + "»</blockquote>";
        body += '<p class="cinematic-result">' +
          esc(view.lastWords.text) + "</p>";
      }
      if (isMe && dc.hunterPending) {
        overlayClass = " death-overlay-choice death-overlay-hunter";
        var shotId = ui.selectedTarget;
        /* Su rol ya lo dice la carta de arriba (o queda sellado):
           no se repite aquí. */
        body += '<p class="cinematic-note">' + icon("cazador") +
          (dc.sealed
            ? " Dispara o guarda tu bala y tu identidad seguirá sellada."
            : " Dispara o guarda tu bala.") + "</p>" +
          '<div class="night-grid death-targets">' +
          view.players.filter(function (p) {
            return p.alive && p.id !== me.id;
          }).map(function (p, i) {
            return '<button type="button" class="night-seat' +
              (shotId === p.id ? " night-seat-selected" : "") +
              '" data-action="hunter-target" data-id="' + esc(p.id) +
              '"><span class="night-avatar" style="background:' +
              avatarColor(p.id, i) + '">' +
              esc(p.name.slice(0, 1).toUpperCase()) + "</span>" +
              '<span class="night-name">' + esc(p.name) + "</span></button>";
          }).join("") + "</div>" +
          '<div class="btn-row hunter-actions">' +
          '<button type="button" class="btn" data-action="hunter-pass">' +
          "No disparar</button>" +
          '<button type="button" class="btn btn-danger btn-action" ' +
          'data-action="hunter-confirm"' + (shotId ? "" : " disabled") + ">" +
          icon("cazador") + " Disparar" +
          (shotId ? " a " + esc(playerName(view, shotId)) : "") +
          "</button></div>";
      }
    }
    /* Overlay a pantalla completa y estable: la clave es la muerte
       (partida + noche + jugador + causa), no la fase ni tu
       selección. render() conserva el mismo nodo entre difusiones
       y entre fases de esta muerte, y solo parchea su contenido
       cuando cambia de verdad: nada de parpadeos ni animaciones
       repetidas al elegir poder u objetivo. */
    var overlayKey = [view.matchId, "death", view.nightNumber,
      dc.id, dc.cause].join("|");
    return '<div class="death-overlay' + overlayClass +
      '" data-overlay-key="' +
      esc(overlayKey) + '" role="alert" aria-label="' +
      esc(dc.name) + ' ha caído">' +
      '<div class="death-bell">' + icon("campana", "icon-big") + "</div>" +
      body +
      "</div>";
  }

  function potionHtml(label, available, kind) {
    return '<span class="potion potion-' + kind +
      (available ? "" : " potion-empty") + '">' +
      '<span class="potion-flask"><span class="potion-fill"></span></span>' +
      "<span><strong>" + label + "</strong><small>" +
      (available ? "Disponible" : "Usada") + "</small></span></span>";
  }

  /* Visión de la Vidente de anoche, en privado al amanecer. */
  function seerVisionHtml(view) {
    var priv = view.private || {};
    if (!view.me || !view.me.alive || view.me.role !== "vidente" ||
        !priv.seerHistory || !priv.seerHistory.length) return "";
    var last = priv.seerHistory[priv.seerHistory.length - 1];
    if (last.night !== view.nightNumber) return "";
    var text = last.type === "rastro"
      ? last.targetName + " estuvo en " +
        ((components.placeMeta(last.place) || {}).name || last.place) + "."
      : last.targetName + (last.isWolf ? " es un lobo." : " no es un lobo.");
    return '<p class="seer-vision">' + icon("vidente") +
      " <strong>Tu visión:</strong> " + esc(text) + "</p>";
  }

  /* ---------- Zona de acción (altura reservada) ---------- */

  function waitingNames(view) {
    if (view.phase === "reveal")
      return view.players.filter(function (p) { return !p.ready; })
        .map(function (p) { return p.name; });
    if (view.phase === "vote" || view.phase === "runoff") {
      /* Con faroles no se nombra a quién falta: solo el agregado. */
      if (view.anonymousVotes) return [];
      return view.players.filter(function (p) {
        return p.alive && !p.voteConfirmed;
      }).map(function (p) { return p.name; });
    }
    if (view.phase === "night" && view.stepRole === "lobo" &&
        view.me && view.me.role === "lobo")
      return view.players.filter(function (p) {
        return p.alive && p.role === "lobo" &&
          !(view.wolfConfirmed || {})[p.id];
      }).map(function (p) { return p.name; });
    return [];
  }

  function confirmHtml(view) {
    var c = ui.confirm;
    var text = "", verb = "Confirmar";
    if (c.kind === "hunter") {
      text = "¿Disparar a " + playerName(view, c.target) +
        "? No se puede deshacer.";
      verb = "Disparar";
    } else if (c.kind === "witch") {
      var parts = [];
      if (c.save) parts.push("salvar a " +
        (view.private.witchVictim ? view.private.witchVictim.name : ""));
      if (c.poison) parts.push("envenenar a " + playerName(view, c.poison));
      text = "¿" + parts.join(" y ") + "? Las pociones no vuelven.";
      verb = "Usar pociones";
    }
    return '<div class="confirm-box" role="alertdialog" aria-label="Confirmación">' +
      "<p>" + esc(text) + "</p>" +
      '<div class="btn-row">' +
        '<button type="button" class="btn" data-action="confirm-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-danger" data-action="confirm-yes">' +
          verb + "</button>" +
      "</div></div>";
  }

  /* Zona de acción del fantasma de día: su susurro (frase, persona
     en la rejilla de arriba y envío) mientras el pueblo debate o
     acusa, y su estado el resto del día. Nunca un «Listo». */
  function whisperPanelHtml(view) {
    var priv = view.private || {};
    var whisper;
    if (priv.silenced) {
      whisper = "<p>" + icon("silencio") +
        " <strong>Sin voz:</strong> la caza brutal te dejó sin " +
        "susurro.</p>";
    } else if (priv.whisperUsedToday) {
      whisper = "<p>" + icon("fantasma") +
        " <strong>Susurro enviado.</strong> El próximo, la " +
        "siguiente ronda.</p>";
    } else if (view.phase !== "acusacion" && view.phase !== "debate") {
      whisper = "<p>" + icon("fantasma") +
        " Podrás susurrar a una persona viva cuando el pueblo " +
        "debata y acuse.</p>";
    } else {
      /* Flujo en tres pasos, sin enviar al primer toque: frase,
         persona en la rejilla de arriba (selección visible y
         cambiable) y botón de enviar aquí abajo. */
      var targetName = ui.whisperTarget
        ? playerName(view, ui.whisperTarget) : "";
      whisper = "<p><strong>Susurro anónimo</strong>" +
        (ui.whisperPhrase && targetName
          ? ": «" + esc(ui.whisperPhrase) + "» para " +
            esc(targetName) + "."
          : ui.whisperPhrase
            ? ": toca arriba a quién se lo susurras."
            : " · uno por ronda. Elige una frase.") + "</p>" +
        '<div class="whisper-row" role="group" aria-label="Susurros">' +
        config.WHISPERS.map(function (phrase) {
          return '<button type="button" class="btn whisper-btn' +
            (ui.whisperPhrase === phrase ? " whisper-active" : "") +
            '" data-action="whisper-phrase" data-id="' + esc(phrase) +
            '" aria-pressed="' +
            (ui.whisperPhrase === phrase ? "true" : "false") + '">' +
            esc(phrase) + "</button>";
        }).join("") + "</div>" +
        (ui.whisperPhrase
          ? '<div class="btn-row whisper-actions">' +
            '<button type="button" class="btn" ' +
            'data-action="whisper-cancel">Cancelar</button>' +
            '<button type="button" class="btn btn-primary btn-action" ' +
            'data-action="whisper-send"' +
            (ui.whisperTarget ? "" : " disabled") + ">" +
            (targetName
              ? "Susurrar a " + esc(targetName)
              : "Elige a quién") + "</button></div>"
          : "");
    }
    return '<div class="action-main ghost-action">' + whisper + "</div>";
  }

  /* ¿La rejilla de jugadores está en pantalla? Solo entonces
     tiene sentido «Ver roles»: en la noche del mapa, investigando,
     leyendo pistas, en pruebas o bajo una tarjeta en grande no
     hay rejilla y el botón no aparece. */
  function boardGridVisible(view) {
    if (!view || view.phase === "over") return false;
    if (isNightValle(view)) return false;
    if (view.phase === "investigate" || view.phase === "resultado" ||
        view.phase === "pruebas") return false;
    if (view.phase === "dawn" &&
        (view.dawnStage === "tasks" || view.deathsLast.length))
      return false;
    if (view.phase === "intro") return false;
    if (view.phase === "cinematic" || view.phase === "lastwords" ||
        view.phase === "revealcard") return false;
    return true;
  }

  /* Solo narrador: roles ocultos por defecto en la rejilla; este
     botón los revela u oculta debajo de los nombres. Sin rejilla
     en pantalla, no hay botón. */
  function narratorRolesBtnHtml(view) {
    if (!boardGridVisible(view)) return "";
    return '<button type="button" class="btn" ' +
      'data-action="narrator-roles" aria-expanded="' +
      (ui.narratorRoles ? "true" : "false") + '">' +
      icon(ui.narratorRoles ? "eyeOff" : "vidente") + " " +
      (ui.narratorRoles ? "Ocultar roles" : "Ver roles") + "</button>";
  }

  /* Puerta «Listo»: solo para vivos que leen; los muertos nunca.
     Listo para todos los que deben. Solo se dice cuántos faltan. */
  function gateHtml(view) {
    var gate = view.gate;
    var missing = gate.requiredCount - gate.readyCount;
    var me = view.me;
    /* Amanecer sin muertes: la puerta Listo es la pantalla, así que
       el sabotaje frenado (en grande) y el resultado viven aquí. */
    var dawnExtra = view.phase === "dawn"
      ? seerVisionHtml(view)
      : "";
    if (!me) {
      return '<div class="action-waiting gate-panel">' + dawnExtra +
        icon("espera", "icon-big") +
        "<p><strong>Esperando el «Listo» de los vivos.</strong> " +
        (missing > 0 ? "Faltan " + missing + "." : "Ya están todos.") +
        "</p>" + narratorRolesBtnHtml(view) +
        (missing > 0
          ? '<button type="button" class="btn" data-action="force">' +
            "Forzar avance</button>"
          : "") + "</div>";
    }
    if (!gate.iMustReady) {
      /* Muerto: la puerta no es suya. Su susurro, sí. */
      if (!me.alive) return whisperPanelHtml(view);
      return '<div class="action-waiting gate-panel">' + dawnExtra +
        icon("espera", "icon-big") +
        "<p>Esperando a que el resto toque «Listo». Faltan " +
        missing + ".</p></div>";
    }
    var intro = view.phase === "resultado"
      ? "Cuando hayas leído tu pista, toca Listo."
      : view.phase === "dawn"
        ? "Todos han despertado. Cuando lo hayáis leído, toca Listo."
        : "Tiempo acabado: ya no puedes hacer nada más.";
    return '<div class="action-main gate-panel">' + dawnExtra +
      "<p>" + intro + "</p>" +
      '<button type="button" class="btn btn-primary btn-action btn-listo" ' +
      'data-action="gate-ready"' + (gate.myReady ? " disabled" : "") + ">" +
      icon("check") + " " +
      (gate.myReady
        ? "Listo · faltan " + missing
        : "Listo" + (missing > 1 ? " · faltan " + missing : "")) +
      "</button></div>";
  }

  function actionHtml(view) {
    var me = view.me;
    var priv = view.private || {};
    var selectedName = ui.selectedTarget
      ? playerName(view, ui.selectedTarget) : "";
    var html = "";

    if (ui.confirm) return confirmHtml(view);

    if (A().paused) {
      return '<div class="action-waiting">' + icon("pause", "icon-big") +
        "<p><strong>Partida en pausa.</strong> " +
        (A().role === "host" ? "Toca Reanudar arriba cuando quieras."
          : "El anfitrión la reanudará.") + "</p></div>";
    }

    if (view.gate) return gateHtml(view);

    if (view.phase === "intro") {
      return A().role === "host"
        ? '<div class="action-main intro-action">' +
          "<p>La voz misteriosa lo explica antes del reparto.</p>" +
          '<button type="button" class="btn btn-primary btn-action" ' +
          'data-action="skip-intro">Saltar explicación</button></div>'
        : '<div class="action-waiting">' + icon("moon", "icon-big") +
          "<p>Escuchad al narrador. Después, el reparto.</p></div>";
    }

    if (!me) {
      var missingNarrator = view.phase === "reveal" ? waitingNames(view) : [];
      return '<div class="action-narrator">' + icon("mic", "icon-big") +
        "<p><strong>Tu dispositivo narra.</strong>" +
        (boardGridVisible(view)
          ? " " + (ui.narratorRoles
              ? "Roles a la vista, debajo de cada nombre."
              : "Los roles están ocultos en la rejilla.")
          : "") + "</p>" +
        narratorRolesBtnHtml(view) +
        (missingNarrator.length
          ? '<button type="button" class="btn" data-action="force">' +
            "Empezar sin esperar a " + esc(missingNarrator.join(", ")) +
            "</button>"
          : "") + "</div>";
    }

    /* Muertos: su susurro, salvo su disparo o sus últimas
       palabras. Nunca un «Listo» y nunca los roles. */
    var myHunter = view.phase === "hunter" && view.hunterId === me.id;
    var myLastWords = view.phase === "lastwords" && view.lastWordsId === me.id;
    if (isSpectator(view) && !myHunter && !myLastWords &&
        !isNightValle(view) &&
        view.phase !== "cinematic" && view.phase !== "revealcard" &&
        view.phase !== "night")
      return whisperPanelHtml(view);

    switch (view.phase) {
      case "reveal": {
        var iAmReady = view.players.some(function (p) {
          return p.id === me.id && p.ready;
        });
        var missing = waitingNames(view);
        /* La carta nace boca abajo: sin dedo no se renderiza ni el
           nombre ni el icono del rol. Solo mientras se mantiene se
           sustituye su contenido, una sola vez y sobre fondo opaco;
           al soltar vuelve el dorso. La banda superior queda
           tapada e inerte en esta fase para no duplicarla. */
        var roleRevealed = ui.held === "role" && !ui.modal;
        var card;
        if (roleRevealed) {
          var role = config.ROLES[me.role];
          var cardExtra = "";
          if (priv.home)
            cardExtra = "Tu casa está junto a " +
              ((components.placeMeta(priv.home) || {}).name || priv.home) + ".";
          else if (priv.zone)
            cardExtra = "Tu casa está en " +
              ((components.zoneMeta(priv.zone) || {}).name || priv.zone) + ".";
          if (priv.wolfMates && priv.wolfMates.length)
            cardExtra += (cardExtra ? " " : "") +
              "Tus compañeros lobos: " +
              priv.wolfMates.map(function (m) { return m.name; })
                .join(", ") + ".";
          if (priv.lover)
            cardExtra += (cardExtra ? " " : "") +
              "Tu pareja es " + priv.lover.name +
              ". Si uno cae, el otro muere de pena. Si sois de " +
              "bandos contrarios, solo ganáis quedando los dos solos.";
          if (priv.cupidChoice && priv.cupidChoice.length === 2)
            cardExtra += (cardExtra ? " " : "") +
              "Enamorados: " + priv.cupidChoice.map(function (m) {
                return m.name;
              }).join(" y ") + ".";
          card = '<button type="button" class="reveal-secret-card ' +
            'reveal-secret-open role-bg-' + me.role + '" data-hold="role" ' +
            'aria-pressed="true" aria-label="Tu rol está visible. ' +
            'Suelta para taparlo">' +
            '<span class="reveal-secret-title">' +
            icon(me.role, "icon-big") +
            "<strong>Eres " + esc(role.name) + "</strong></span>" +
            "<small>" + esc(role.goal) + "</small>" +
            "<small>" + esc(config.roleDescFor(me.role, cluesOn(view), valleOn(view))) +
            "</small>" +
            (cardExtra ? "<small>" + esc(cardExtra) + "</small>" : "") +
            "</button>";
        } else {
          card = '<button type="button" class="reveal-secret-card" ' +
            'data-hold="role" aria-pressed="false" ' +
            'aria-label="Mantén para ver tu rol">' +
            icon("eyeOff", "icon-big") +
            "<strong>Mantén para ver tu rol</strong>" +
            "<small>Al soltar se tapa otra vez.</small>" +
            "</button>";
        }
        /* «Entendido» va separado, debajo de la carta, y solo se
           puede tocar tras soltarla: no revela nada. */
        var right = iAmReady
          ? '<div class="action-waiting"><p><strong>Entendido.</strong> ' +
            (missing.length
              ? "Faltan " + esc(missing.join(", ")) + ". Sin prisa."
              : "Empezamos…") + "</p>" +
            (A().role === "host" && missing.length
              ? '<button type="button" class="btn" data-action="force"' +
                (roleRevealed ? " disabled" : "") +
                ">Empezar sin esperar</button>"
              : "") + "</div>"
          : '<button type="button" class="btn btn-primary btn-action" ' +
            'data-action="ready"' + (roleRevealed ? " disabled" : "") +
            ">" + icon("check") + " Entendido</button>";
        html = '<div class="action-main reveal-card">' + card + right + "</div>";
        break;
      }
      case "countdown":
        html = '<div class="action-waiting">' + icon("moon", "icon-big") +
          "<p>" + (view.valleVivo
            ? "<strong>Que nadie hable.</strong> Ojos abiertos, dispositivos en la mano: la noche cae sobre el valle…"
            : "<strong>Cerrad los ojos.</strong> La noche cae sobre el valle…") +
          "</p></div>";
        break;
      case "night": {
        if (view.valleVivo) {
          html = "";
        } else if (isSleeping(view)) {
          html = '<div class="action-waiting">' + icon("moon", "icon-big") +
            "<p>Duerme… escucha al narrador.</p></div>";
        } else if (view.stepRole === "cupido") {
          var cupidSel = cupidSelection(view);
          var cupidNames = cupidSel.map(function (id) {
            return playerName(view, id);
          }).join(" y ");
          html = '<div class="action-main"><p>' +
            (cupidSel.length === 2
              ? "Enamorados: <strong>" + esc(cupidNames) + "</strong>. " +
                "Si uno muere, el otro muere de pena."
              : "Toca a dos personas para unirlas (" + cupidSel.length +
                "/2). Puedes ser uno de ellos. Nadie sabrá quiénes son.") +
            '</p><button type="button" ' +
            'class="btn btn-primary btn-action" data-action="cupid-confirm"' +
            (cupidSel.length === 2 ? "" : " disabled") + ">" +
            (cupidSel.length === 2
              ? "Unir a " + esc(cupidNames) : "Elige a dos enamorados") +
            "</button></div>";
        } else if (view.stepRole === "protector") {
          html = '<div class="action-main"><p>' +
            (priv.protectorLeft <= 0
              ? "Ya gastaste tus 3 protecciones."
              : selectedName
                ? "Protegerás a <strong>" + esc(selectedName) +
                  "</strong>. Te quedan " + priv.protectorLeft + "."
                : "Toca a quién proteges esta noche, tú incluido. " +
                  "Te quedan " + priv.protectorLeft + " protecciones" +
                  (priv.protectorLast ? " (no repitas al de anoche)" : "") +
                  ".") +
            '</p><div class="btn-row">' +
            '<button type="button" class="btn" data-action="pass-target" ' +
              'data-kind="protect">No proteger</button>' +
            '<button type="button" class="btn btn-primary btn-action" ' +
              'data-action="confirm-target" data-kind="protect"' +
              (selectedName ? "" : " disabled") + ">Proteger" +
              (selectedName ? " a " + esc(selectedName) : "") + "</button>" +
            "</div></div>";
        } else if (view.stepRole === "lobo") {
          var missingWolves = waitingNames(view);
          html = '<div class="action-main action-wolf"><p>' + (priv.myWolfConfirmed
              ? "Ataque confirmado sobre <strong>" +
                esc(playerName(view, priv.myWolfVote)) + "</strong>." +
                (missingWolves.length
                  ? " Esperando a " + esc(missingWolves.join(", ")) + "."
                  : "")
              : priv.myWolfVote
                ? "Tu presa: <strong>" + esc(playerName(view, priv.myWolfVote)) +
                  "</strong>. Toca otra para cambiar o confirma el ataque."
                : "Toca a vuestra presa. Los votos se ven entre lobos.") +
            '</p><button type="button" class="btn btn-danger btn-action" ' +
            'data-action="wolf-confirm"' +
            (priv.myWolfVote && !priv.myWolfConfirmed ? "" : " disabled") + ">" +
            icon("lobo") + " " +
            (priv.myWolfConfirmed ? "Ataque confirmado"
              : priv.myWolfVote ? "Confirmar ataque a " +
                  esc(playerName(view, priv.myWolfVote))
                : "Elige una presa para confirmar") +
            "</button></div>";
        } else if (view.stepRole === "vidente") {
          if (priv.seerResult) {
            html = '<div class="action-main"><p class="seer-result">' +
              icon("vidente") + " <strong>" +
              esc(playerName(view, priv.seerResult.targetId)) +
              (priv.seerResult.isWolf ? " es un lobo." : " no es un lobo.") +
              '</strong></p><button type="button" ' +
              'class="btn btn-primary btn-action" data-action="seer-done">' +
              "He visto, a dormir</button></div>";
          } else {
            html = '<div class="action-main"><p>' +
              (selectedName
                ? "Mirarás a <strong>" + esc(selectedName) + "</strong>."
                : "Toca a quién quieres mirar. Solo tú verás la verdad.") +
              '</p><button type="button" class="btn btn-primary btn-action" ' +
              'data-action="confirm-target" data-kind="seer"' +
              (selectedName ? "" : " disabled") + ">" +
              (selectedName ? "Mirar a " + esc(selectedName)
                : "Elige a alguien para mirar") +
              "</button></div>";
          }
        } else if (view.stepRole === "bruja") {
          var victim = priv.witchVictim;
          html = '<div class="action-main action-witch">' +
            '<div class="potions">' +
              potionHtml("Vida", priv.potions.life, "life") +
              potionHtml("Muerte", priv.potions.death, "death") +
            "</div><p>" +
            (victim
              ? "Los lobos han atacado a <strong>" + esc(victim.name) + "</strong>."
              : "Esta noche los lobos no han atacado a nadie.") +
            (priv.potions.death
              ? (selectedName
                  ? " Envenenarás a <strong>" + esc(selectedName) + "</strong>."
                  : " Toca a alguien si quieres envenenarle.")
              : "") + "</p>" +
            '<div class="btn-row">' +
            (victim && priv.potions.life
              ? '<button type="button" class="btn' +
                (ui.witchSave ? " btn-primary" : "") +
                '" data-action="witch-save">' +
                (ui.witchSave ? "Salvarás a " + esc(victim.name)
                  : "Salvar a " + esc(victim.name)) + "</button>"
              : "") +
            '<button type="button" class="btn btn-primary btn-action" ' +
              'data-action="witch-confirm">' +
              (ui.witchSave || selectedName
                ? "Confirmar pociones" : "No usar pociones") +
            "</button></div></div>";
        }
        break;
      }
      case "dawn":
        /* Sin muertes manda la puerta «Listo» (gateHtml). Con
           muerte manda el overlay en grande y el avance automático. */
        html = (view.deathsLast.length || view.dawnStage === "tasks")
          ? ""
          : '<div class="action-waiting">' + icon("dawn", "icon-big") +
            "<p>El pueblo despierta. Leedlo y tocad «Listo».</p></div>";
        break;
      case "verdict":
        html =
          '<div class="action-waiting">' +
          icon("moon", "icon-big") +
          "<p>La noche se acerca sobre el valle.</p></div>";
        break;
      case "cinematic":
      case "lastwords":
      case "revealcard":
      case "investigate":
      case "pruebas":
        html = "";
        break;
      case "debate": {
        var aliveCount = view.players.filter(function (p) { return p.alive; }).length;
        var debateWhisper = (priv.myWhispers || []).length
          ? '<p class="whisper-received">' + icon("fantasma") +
            " Un fantasma susurra: <strong>«" +
            esc(priv.myWhispers[priv.myWhispers.length - 1].phrase) +
            "»</strong></p>"
          : "";
        html = '<div class="action-debate">' + debateWhisper +
          "<p>Hablad en persona. ¿Quién miente?</p>" +
          '<button type="button" class="btn' +
          (priv.myDebateReady ? " btn-primary" : "") +
          ' btn-action btn-listo" data-action="debate-ready">' +
          icon("check") + " Listo (" + view.debateReadyCount + "/" +
          aliveCount + ")</button></div>";
        break;
      }
      case "acusacion": {
        var aliveAcu2 = view.players.filter(function (p) { return p.alive; }).length;
        var chosen = priv.mySuspect || null;
        var already = priv.myAccuseConfirmed;
        var accuseText;
        var whisperLine = (priv.myWhispers || []).length
          ? '<p class="whisper-received">' + icon("fantasma") +
            " Un fantasma susurra: <strong>«" +
            esc(priv.myWhispers[priv.myWhispers.length - 1].phrase) +
            "»</strong></p>"
          : "";
        if (priv.cursed)
          accuseText = "Estás maldito: hoy no puedes acusar ni votar.";
        else if (already && priv.myAccusation)
          accuseText = "Acusaste a <strong>" +
            esc(playerName(view, priv.myAccusation)) +
            "</strong>. Toca otra tarjeta y acusa para cambiar.";
        else if (already)
          accuseText = "No acusaste a nadie. Toca una tarjeta si cambias de idea.";
        else if (chosen)
          accuseText = "Sospechas de <strong>" +
            esc(playerName(view, chosen)) + "</strong>.";
        else
          accuseText = "Toca una tarjeta. " +
            (!cluesOn(view) && view.sabotageToday === "mercado"
              ? "Con 2 acusaciones, directo a votar: hoy no hay defensa."
              : "Con 2 acusaciones, se defenderá.");
        if (view.sabotageToday === "faroles")
          accuseText += cluesOn(view)
            ? " Faroles apagados: nadie verá los votos de los " +
              "demás hasta el resultado final."
            : " Faroles apagados: marcas en la oscuridad, sin ver " +
              "las sospechas de los demás ni los votos en vivo.";
        if (priv.blessed)
          accuseText += " Estás bendito: hoy nadie puede acusarte.";
        var chosenBlessed = chosen && view.players.some(function (x) {
          return x.id === chosen && x.blessed;
        });
        var canAccuse = !!chosen && !priv.cursed && !chosenBlessed &&
          !(already && priv.myAccusation === chosen);
        html =
          '<div class="action-debate action-acusacion">' + whisperLine +
          "<p>" + accuseText + "</p>" +
          '<div class="btn-row accuse-row">' +
          '<button type="button" class="btn btn-danger btn-action" ' +
            'data-action="accuse-confirm"' +
            (canAccuse ? "" : " disabled") + ">" +
            (already && priv.myAccusation === chosen && chosen
              ? "Acusado ✓"
              : chosen ? "Acusar a " + esc(playerName(view, chosen))
              : "Acusar") + "</button>" +
          '<button type="button" class="btn btn-action" ' +
            'data-action="accuse-none"' +
            (already && !priv.myAccusation ? " disabled" : "") +
            ">No acuso a nadie</button></div>" +
          '<p class="action-count">' + view.accuseConfirmedCount + "/" +
          aliveAcu2 + " ya han acusado · al acabar el tiempo se sigue solo</p></div>";
        break;
      }
      case "interrogation": {
        if (view.interrogationId === me.id) {
          html = '<div class="action-main action-accused"><p>' +
            "Habla en voz alta. Sin prisa.</p>" +
            '<button type="button" class="btn btn-primary btn-action btn-listo" ' +
            'data-action="interrogation-done">' + icon("check") +
            " Listo, he terminado de hablar</button></div>";
        } else {
          html =
            '<div class="action-waiting">' + icon("interrogatorio", "icon-big") +
            "<p>Escuchad a <strong>" +
            esc(playerName(view, view.interrogationId)) + "</strong>.</p></div>";
        }
        break;
      }
      case "vote":
      case "runoff": {
        var missingVoters = waitingNames(view);
        var missingCount = Math.max(0,
          (view.voteTotal || 0) - (view.voteConfirmedCount || 0));
        var missingText = missingVoters.length
          ? " Faltan: " + esc(missingVoters.join(", ")) + "."
          : view.anonymousVotes && missingCount
            ? " Faltan " + missingCount + " por confirmar."
            : "";
        var farolesVoteText = view.anonymousVotes
          ? " Faroles apagados: nadie ve los votos de los demás " +
            "hasta el resultado final."
          : "";
        var voteText;
        if (priv.cursed) {
          voteText = priv.myVoteConfirmed
            ? "Estás maldito: hoy no acusas ni votas." + missingText
            : "Estás maldito: hoy no puedes acusar ni votar. " +
              "Toca «Entendido» para que la votación siga.";
        } else if (priv.myVoteConfirmed) {
          voteText = "Voto confirmado contra <strong>" +
            esc(playerName(view, priv.myVote)) + "</strong>." +
            farolesVoteText + missingText;
        } else if (priv.myVote) {
          voteText = "Votas a <strong>" +
            esc(playerName(view, priv.myVote)) + "</strong>." +
            farolesVoteText;
        } else {
          voteText = "Toca una tarjeta. Tienes 20 segundos." +
            farolesVoteText;
        }
        html = '<div class="action-main"><p>' + voteText +
          '</p><button type="button" class="btn btn-primary btn-action" ' +
          'data-action="vote-confirm"' +
          ((priv.cursed || priv.myVote) && !priv.myVoteConfirmed
            ? "" : " disabled") + ">" +
          icon("vote") + " " +
          (priv.cursed
            ? priv.myVoteConfirmed
              ? "Sin voto · esperando"
              : "Entendido: no voto hoy"
            : priv.myVoteConfirmed ? "Voto confirmado"
            : priv.myVote ? "Confirmar voto contra " +
                esc(playerName(view, priv.myVote))
              : "Elige a quién votar") +
          "</button></div>";
        break;
      }
      case "hunter":
        if (myHunter) {
          html = '<div class="action-main"><p>' +
            (selectedName
              ? "Dispararás a <strong>" + esc(selectedName) + "</strong>."
              : "Toca a quién te llevas contigo. El botón se activa al elegir.") +
            '</p><button type="button" class="btn btn-danger btn-action" ' +
            'data-action="hunter-confirm"' +
            (selectedName ? "" : " disabled") + ">" + icon("cazador") +
            " Disparar" + (selectedName ? " a " + esc(selectedName) : "") +
            "</button></div>";
        } else {
          html = '<div class="action-waiting">' + icon("cazador", "icon-big") +
            "<p><strong>" + esc(playerName(view, view.hunterId)) +
            "</strong> está eligiendo su último disparo…</p></div>";
        }
        break;
      case "over":
        if (A().role === "host") {
          html = '<div class="btn-row action-over">' +
            '<button type="button" class="btn btn-primary btn-action" ' +
              'data-action="rematch">Revancha</button>' +
            '<button type="button" class="btn btn-action" ' +
              'data-action="back-lobby">Volver al lobby</button></div>';
        } else {
          html = '<div class="action-waiting">' + icon("trophy", "icon-big") +
            "<p>El anfitrión puede lanzar la revancha en esta misma sala.</p></div>";
        }
        break;
      default:
        html = '<div class="action-waiting"><p>Esperando…</p></div>';
    }
    return html;
  }

  /* ---------- Banda superior: rol siempre presente ---------- */

  function roleBandHtml(view, meta) {
    var a = A();
    var me = view.me;
    var chip;
    if (me) {
      /* Banda siempre tapada: «Tu rol», sin nombre ni icono del
         rol, también mientras mantienes el dedo. En el reparto es
         inerte —la única carta que se abre es la inferior— y en
         las demás pantallas con revelación propia tampoco abre
         nada; solo nombra la fase. */
      var chipInner = icon("eyeOff", "icon-role") +
        "<span><strong>Tu rol</strong><small>" +
        (roleHoldAllowed(view) ? "Mantén para verlo" : esc(meta.label)) +
        "</small></span>";
      chip = roleHoldAllowed(view)
        ? '<button type="button" class="role-chip role-chip-covered" ' +
          'data-hold="role" aria-label="Mantén pulsado para ver tu rol">' +
          chipInner + "</button>"
        : '<span class="role-chip role-chip-covered role-chip-static" ' +
          'aria-label="Tu rol">' + chipInner + "</span>";
    } else {
      chip = '<span class="role-chip role-chip-narrator">' +
        icon("mic", "icon-role") +
        "<span><strong>Narrador</strong><small>" + esc(meta.label) +
        "</small></span></span>";
    }
    return '<header class="role-band">' + chip +
      '<div class="band-timer">' + timerHtml() +
      '<span class="conn">' + connLabel() + "</span></div>" +
      '<div class="head-btns">' +
      '<button type="button" class="btn btn-ghost btn-icon" ' +
        'data-action="howto" aria-label="Cómo jugar">' +
        icon("question") + "</button>" +
      (a.role === "host"
        ? '<button type="button" class="btn btn-ghost btn-icon' +
          (a.paused ? " btn-host-paused" : "") +
          '" data-action="host-sheet" aria-label="Consola del anfitrión">' +
          icon(a.paused ? "play" : "pause") + "</button>"
        : "") +
      '<button type="button" class="btn btn-ghost btn-icon" ' +
        'data-action="leave" aria-label="Salir">' +
        icon("close") + "</button>" +
      "</div></header>";
  }

  /* Tarjeta de rol al mantener pulsada la banda: una sola, opaca
     y centrada sobre un fondo sólido que tapa el resto de la
     pantalla (nada se lee a través). Objetivo, poder y casa una
     sola vez. Al soltar desaparece. */
  function roleDetailHtml(view) {
    var me = view.me;
    if (!me || ui.held !== "role" || ui.modal ||
        !roleHoldAllowed(view)) return "";
    var role = config.ROLES[me.role];
    var priv = view.private || {};
    var extra = "";
    if (priv.home) {
      var myHome = components.placeMeta(priv.home);
      extra = "Tu casa está junto a " + (myHome ? myHome.name : priv.home) + ". ";
    } else if (priv.zone) {
      var myZone = components.zoneMeta(priv.zone);
      extra = "Tu casa: " + (myZone ? myZone.name : priv.zone) + ". ";
    }
    if (priv.wolfMates && priv.wolfMates.length)
      extra += "Tus compañeros lobos: " + priv.wolfMates.map(function (m) {
        return m.name + (m.alive ? "" : " (muerto)");
      }).join(", ") + ".";
    else if (priv.protectorLeft != null)
      extra += "Te quedan " + priv.protectorLeft +
        " protecciones de 3.";
    else if (priv.potions)
      extra += "Vida: " + (priv.potions.life ? "lista" : "usada") +
        " · Muerte: " + (priv.potions.death ? "lista" : "usada") + ".";
    if (priv.lover)
      extra += (extra ? " " : "") + "Tu pareja es " + priv.lover.name +
        ". Si uno cae, el otro muere de pena. Si sois de bandos " +
        "contrarios, solo ganáis quedando los dos solos.";
    if (priv.cupidChoice && priv.cupidChoice.length === 2)
      extra += (extra ? " " : "") + "Enamorados: " +
        priv.cupidChoice.map(function (m) { return m.name; })
          .join(" y ") + ".";
    else if (priv.seerHistory && priv.seerHistory.length) {
      var last = priv.seerHistory[priv.seerHistory.length - 1];
      extra += "Última visión: " + last.targetName +
        (last.type === "rastro"
          ? " estuvo en " +
            ((components.placeMeta(last.place) || {}).name || last.place)
          : last.isWolf ? " es lobo" : " no es lobo") + ".";
    }
    return '<div class="role-detail-backdrop">' +
      '<div class="role-detail role-bg-' + me.role + '" role="status">' +
      icon(me.role, "icon-huge") +
      "<strong>Eres " + esc(role.name) +
      (me.alive ? "" : " · fantasma") + "</strong>" +
      "<p>" + esc(role.goal) + "</p>" +
      "<p>" + esc(config.roleDescFor(me.role, cluesOn(view), valleOn(view))) + "</p>" +
      (extra ? "<p>" + esc(extra) + "</p>" : "") +
      '<small class="role-detail-hint">Suelta para taparlo</small>' +
      "</div></div>";
  }

  /* ---------- Consola del anfitrión: hoja inferior ---------- */

  function hostSheetModal() {
    var a = A();
    var view = a.view;
    var over = view && view.phase === "over";
    var noClock = over || (view && view.gate) ||
      (!a.deadline && !a.pausedRemainingMs && !a.narrationHold);
    function btn(action, iconName, label, disabled, danger) {
      return '<button type="button" class="host-sheet-btn' +
        (danger ? " host-sheet-danger" : "") +
        '" data-action="' + action + '"' +
        (disabled ? " disabled" : "") + ">" +
        icon(iconName) + "<span>" + label + "</span></button>";
    }
    return '<div class="modal-backdrop" data-action="close-modal">' +
      '<div class="modal modal-small host-sheet" role="dialog" ' +
      'aria-label="Consola del anfitrión">' +
      "<h2>Consola del anfitrión</h2>" +
      '<p class="settings-note">Solo en tu dispositivo. Pausar congela el ' +
      "reloj y la narración; saltar corta el audio y avanza de fase.</p>" +
      '<div class="host-sheet-grid">' +
      (a.paused
        ? btn("host-resume", "play", "Reanudar", over)
        : btn("host-pause", "pause", "Pausa", over)) +
      btn("repeat", "repeat", "Repetir anuncio", false) +
      btn("add-time", "plus", "+30 segundos", noClock) +
      btn("voice-toggle", "speaker",
        "Voz " + (a.settings.voice ? "sí" : "no"), false) +
      btn("force", "skip",
        view && (view.gate ||
          (view.phase === "night" && view.nightRound === 2))
          ? "Forzar avance" : "Saltar fase", over) +
      btn("end", "stop", "Terminar partida", false, true) +
      "</div>" +
      '<button type="button" class="btn btn-primary btn-action" ' +
      'data-action="close-modal">Cerrar</button>' +
      "</div></div>";
  }

  function pausedBannerHtml() {
    var a = A();
    if (!a.paused) return "";
    return '<div class="paused-banner" role="status">' +
      icon("pause") + "<span><strong>Partida en pausa.</strong> " +
      (a.role === "host" ? "El reloj y la narración están congelados."
                         : "El anfitrión la reanudará.") + "</span>" +
      (a.role === "host"
        ? '<button type="button" class="btn btn-primary" ' +
          'data-action="host-resume">' + icon("play") +
          " Reanudar</button>"
        : "") + "</div>";
  }

  /* Pantalla de dormir / espectador nocturno: casi apagada. */
  function nightOverlayHtml(view) {
    if (isSleeping(view)) {
      return '<div class="night-overlay" aria-label="Duerme">' +
        icon("moon", "icon-sleep") +
        "<strong>Duerme… cierra los ojos</strong>" +
          "<span>Escucha al narrador. Tu pantalla se iluminará si despiertas.</span>" +
        '<span class="timer-text timer-dim" id="sleepTimer">–:––</span>' +
        "</div>";
    }
    if (view.phase === "night" && !view.valleVivo && isSpectator(view)) {
      return '<div class="night-overlay night-spectator" aria-label="Fantasma">' +
        icon("fantasma", "icon-sleep") +
        "<strong>Fantasma</strong>" +
          "<span>No ves los roles ni das el listo. De día podrás " +
          "susurrar a una persona viva.</span>" +
        "</div>";
    }
    return "";
  }

  /* Fin de partida: anuncio en grande a pantalla completa y,
     después, quién era quién y los botones. Nunca se vuelve al
     tablero de la partida. Nodo estable por partida y ganador. */
  function endOverlayHtml(view) {
    if (view.phase !== "over") return "";
    var wolves = view.winner === "lobos";
    var loversWin = view.winner === "enamorados";
    var stage = view.overStage || "roles";
    var key = [view.matchId, "over", view.winner].join("|");
    var head = '<div class="end-bell">' +
      icon(wolves ? "lobo" : loversWin ? "cupido" : "trophy",
        "icon-big") + "</div>" +
      '<p class="cinematic-cause">Fin de la partida</p>' +
      '<h2 class="end-winner">' +
      (wolves ? "¡Ganan los lobos!"
        : loversWin ? "¡Ganan los enamorados!"
        : "¡Gana el pueblo!") + "</h2>";
    var body;
    if (stage !== "roles") {
      body = '<p class="cinematic-note">' +
        (wolves ? "El valle es de los lobos."
          : loversWin && view.lovers && view.lovers.length === 2
            ? view.lovers[0].name + " y " + view.lovers[1].name +
              " quedan solos en el valle."
            : "Los lobos han caído.") +
        "</p>";
    } else {
      /* Lo importante es quién era quién: la rejilla de jugadores
         entera, sin scroll. Sin predicciones ni puntos. */
      body = '<div class="end-roles' +
        (view.players.length >= 13 ? " end-roles-full" : "") + '">' +
        view.players.map(function (p, i) {
          return '<div class="end-role' + (p.alive ? "" : " end-role-dead") +
            '"><span class="card-avatar" style="background:' +
            avatarColor(p.id, i) + '">' +
            esc(p.name.slice(0, 1).toUpperCase()) + "</span>" +
            '<span class="end-role-main"><strong>' + esc(p.name) +
            "</strong><small>" +
            (p.role ? icon(p.role, "icon-tiny") + " " +
              esc(config.ROLES[p.role].name) : "Sellado") +
            (p.alive ? "" : " · cayó") + "</small></span></div>";
        }).join("") + "</div>" +
        (A().role === "host"
          ? '<div class="end-actions">' +
            '<button type="button" class="btn btn-primary btn-big" ' +
              'data-action="rematch">Revancha</button>' +
            '<button type="button" class="btn btn-big" ' +
              'data-action="back-lobby">Volver al lobby</button></div>'
          : '<p class="cinematic-note">El anfitrión puede lanzar la ' +
            "revancha o volver al lobby.</p>");
    }
    return '<div class="death-overlay end-overlay" data-overlay-key="' +
      esc(key) + '" role="alert" aria-label="' +
      (wolves ? "Ganan los lobos"
        : loversWin ? "Ganan los enamorados" : "Gana el pueblo") + '">' +
      head + body + "</div>";
  }

  function gameScreen() {
    var a = A();
    var view = a.view;
    if (!view) return lobbyScreen();
    var meta = phaseMeta(view);
    var banners = "";
    if (app().hostGone())
      banners += '<div class="banner banner-bad">El anfitrión se ha desconectado. ' +
        "La partida está en pausa hasta que vuelva.</div>";
    if (a.connStatus === "failed" && a.role === "guest")
      banners += '<div class="banner banner-bad">Sin conexión. Reintentando…</div>';

    return '<div class="screen screen-game' +
      (isAwake(view) ? " screen-awake" : "") + '">' +
      roleBandHtml(view, meta) +
      pausedBannerHtml() +
      '<div class="instruction-zone">' +
        "<h2>" + esc(meta.instruction) + "</h2>" +
        (["intro", "debate", "acusacion", "interrogation", "vote",
          "runoff", "night", "dawn", "pruebas", "investigate",
          "resultado"]
            .indexOf(view.phase) >= 0
          ? ""
          : "<p>" + esc(view.announcement || "") + "</p>") +
      "</div>" +
      (view.phase === "over"
        ? '<div class="board-zone"></div>'
        : view.phase === "intro" ? introHtml(view)
        : isNightValle(view) ? nightScreenHtml(view)
        : view.phase === "investigate" ? investigationHtml(view)
        : view.phase === "resultado" ? resultadoHtml(view)
        : view.phase === "pruebas" ? pruebasHtml(view)
        : boardHtml(view)) +
      '<section class="action-zone"><div class="action-body">' +
        (view.phase === "over" ? "" : actionHtml(view)) + "</div>" +
        '<div class="action-note-line" aria-live="polite">' +
        (a.actionNote ? icon("check", "icon-tiny") + " " +
          esc(a.actionNote.text) : "&nbsp;") + "</div></section>" +
      roleDetailHtml(view) +
      nightOverlayHtml(view) +
      dawnOverlayHtml(view) +
      deathOverlayHtml(view) +
      endOverlayHtml(view) +
      (banners ? '<div class="banners">' + banners + "</div>" : "") +
      "</div>";
  }

  /* ---------- Inicio ---------- */

  function homeScreen() {
    var a = A();
    var codeValue = a.code ? net.formatCode(a.code) : "";
    return '<div class="screen screen-home"><div class="scroll-area" data-scroll="home">' +
      '<div class="home-card">' +
        '<p class="home-moon" aria-hidden="true">' + icon("moon", "icon-huge") + "</p>" +
        "<h1>Wolf Valley</h1>" +
        '<p class="home-subtitle">El juego del lobo</p>' +
        '<p class="home-sub">En la mesa, cada uno con su dispositivo.</p>' +
        '<label class="field home-name"><span>Tu nombre</span>' +
          '<input id="nameInput" type="text" maxlength="16" autocomplete="off" ' +
          'placeholder="¿Cómo te llamas?" value="' + esc(a.name) + '"></label>' +
        '<button type="button" class="btn btn-primary btn-big home-main-btn" data-action="create">' +
          icon("mic") + " Crear sala</button>" +
        '<div class="join-row">' +
          '<label class="field field-code"><span>Código de sala</span>' +
          '<input id="codeInput" type="text" maxlength="9" autocomplete="off" ' +
          'autocapitalize="characters" placeholder="ABCD-EFGH" value="' +
          esc(codeValue) + '"></label>' +
          '<button type="button" class="btn btn-action home-join-btn" data-action="join">Unirse</button>' +
        "</div>" +
        '<button type="button" class="btn btn-big home-howto-btn" data-action="howto">' +
          icon("question") + " Cómo jugar</button>" +
        (a.resumeSession
          ? '<button type="button" class="btn btn-ghost" data-action="resume-room">' +
            "Volver a tu sala " + esc(net.formatCode(a.resumeSession.code)) + "</button>"
          : "") +
        '<div class="home-secondary">' +
          '<button type="button" class="btn btn-ghost btn-small" data-action="quick-bots">' +
            icon("bot") + " Probar con bots</button>" +
          '<button type="button" class="btn btn-ghost btn-small" data-action="news">Novedades</button>' +
        "</div>" +
        '<p class="version">' + config.VERSION + "</p>" +
      "</div></div></div>";
  }

  /* ---------- Lobby ---------- */

  function settingRow(id, label, desc, checked, disabled) {
    return '<label class="switch-row' +
      (disabled ? " switch-row-disabled" : "") + '">' +
      '<span class="switch-copy"><strong>' + esc(label) + "</strong>" +
      (desc ? "<small>" + esc(desc) + "</small>" : "") + "</span>" +
      '<input type="checkbox" class="switch-input" id="' + id +
      '" aria-label="' + esc(label) + '"' +
      (checked ? " checked" : "") +
      (disabled ? " disabled" : "") + ">" +
      '<span class="switch-ui" aria-hidden="true"></span></label>';
  }
  function selectRow(id, label, optionsHtml) {
    return '<label class="switch-row setting-select-row">' +
      '<span class="switch-copy"><strong>' + esc(label) + "</strong></span>" +
      '<select class="setting-select" id="' + id +
      '" aria-label="' + esc(label) + '">' + optionsHtml +
      "</select></label>";
  }
  function infoRow(label, value) {
    return '<div class="switch-row setting-info-row">' +
      '<span class="switch-copy"><strong>' + esc(label) + "</strong></span>" +
      '<span class="setting-value">' + esc(value) + "</span></div>";
  }

  function lobbyScreen() {
    var a = A();
    var lobby = a.lobby;
    var isHost = a.role === "host";
    if (!lobby) {
      return '<div class="screen"><div class="panel center">' +
        "<h2>Entrando en la sala " + esc(net.formatCode(a.code)) + "…</h2>" +
        '<p class="conn">' + connLabel() + "</p>" +
        (a.hostConflict
          ? '<div class="banner banner-bad">Se han detectado dos narradores ' +
            "con este código. Por seguridad no se ha enviado tu identidad. " +
            "Sal y vuelve a entrar cuando el anfitrión tenga la sala abierta.</div>"
          : a.firstHostSeen
            ? "<p>Narrador localizado. Comprobando su identidad antes de entrar…</p>"
            : "<p>Buscando al anfitrión. Comprueba el código y que el narrador " +
              "tenga la página abierta.</p>") +
        '<button type="button" class="btn btn-action" data-action="leave">Cancelar</button>' +
        "</div></div>";
    }
    var count = lobby.seatsCount;
    var playersHtml = lobby.players.map(function (p, i) {
      var badges = "";
      if (p.isHost)
        badges += '<span class="badge badge-host">' +
          (p.plays ? "Anfitrión" : "Narrador") + "</span>";
      if (p.id === a.playerId)
        badges += '<span class="badge badge-you">Tú</span>';
      if (p.isBot)
        badges += '<span class="badge">' + icon("bot", "icon-tiny") +
          " Bot</span>";
      if (!p.connected)
        badges += '<span class="badge badge-off">Sin conexión</span>';
      var kick = isHost && !p.isHost
        ? '<button type="button" class="btn btn-tiny lobby-kick" ' +
          'data-action="' + (p.isBot ? "remove-one-bot" : "kick") +
          '" data-id="' + esc(p.id) + '" aria-label="Quitar a ' +
          esc(p.name) + '"><span class="lobby-kick-text">Quitar</span>' +
          '<span class="lobby-kick-x" aria-hidden="true">✕</span></button>'
        : "";
      return '<li class="lobby-player">' +
        '<span class="avatar" style="background:' +
          avatarColor(p.id, i) + '">' +
          esc(p.name.slice(0, 1).toUpperCase()) + "</span>" +
        '<span class="lobby-player-main">' +
          '<span class="lobby-name">' + esc(p.name) + "</span>" +
          (badges ? '<span class="lobby-badges">' + badges + "</span>" : "") +
        "</span>" + kick + "</li>";
    }).join("");

    var animationsToggle = settingRow("animationsToggle",
      "Animaciones", "Movimiento suave de la escena.", ui.animations);

    var hostSettings = "";
    var footer = "";
    if (isHost) {
      var spanishVoices = voice.listSpanishVoices();
      var voiceOptions = '<option value="auto"' +
        (voice.choice() === "auto" ? " selected" : "") +
        ">Automática (la mejor del dispositivo)</option>" +
        spanishVoices.map(function (v) {
          return '<option value="' + esc(v.uri) + '"' +
            (voice.choice() === v.uri ? " selected" : "") + ">" +
            esc(v.name) + " (" + esc(v.lang) + ")</option>";
        }).join("");
      var presetOptions = voice.presets.map(function (preset) {
        var hint = preset.id === "misteriosa" ? "lenta y grave, recomendada"
          : preset.id === "clara" ? "más natural y clara"
          : "la más grave y lenta";
        return '<option value="' + preset.id + '"' +
          (voice.presetId() === preset.id ? " selected" : "") + ">" +
          preset.label + " — " + hint + "</option>";
      }).join("");
      var narratorMode = voice.mode();
      var voiceNote = narratorMode === "recorded"
        ? "Narración grabada, solo en este dispositivo."
        : !voice.deviceSupported()
          ? "Sin voz en este navegador: anuncios en texto."
          : !voice.hasSpanish()
            ? "Sin voz en español en este dispositivo."
            : voice.voiceName()
              ? "Voz en uso: " + voice.voiceName() + "."
              : "Al cambiarla oirás una muestra.";
      var deviceControls = narratorMode === "device"
        ? selectRow("voiceSelect", "Voz del dispositivo", voiceOptions) +
          selectRow("voicePresetSelect", "Tono", presetOptions)
        : "";
      var paceOptions = Object.keys(config.PACES).map(function (id) {
        return '<option value="' + id + '"' +
          (a.settings.pace === id ? " selected" : "") + ">" +
          config.PACES[id].label + "</option>";
      }).join("");
      hostSettings =
        '<div class="settings"><h3>Ajustes</h3>' +
          settingRow("valleToggle", "No todos duermen",
            "Mapa secreto y minijuegos. Apagado: clásico.",
            a.settings.valleVivo) +
          settingRow("cluesToggle", "Pistas e investigación",
            a.settings.valleVivo
              ? "Activado: pistas, investigación, autopsia y pruebas. " +
                "Apagado: sin pistas ni autopsia; sabotajes distintos."
              : "No se aplica en modo clásico. Se conserva para el modo mapa.",
            a.settings.cluesEnabled, !a.settings.valleVivo) +
          settingRow("introToggle", "Explicación al empezar",
            "La voz misteriosa resume cómo se juega antes del " +
            "reparto. Puedes saltarla.",
            a.settings.introEnabled) +
          settingRow("hostPlaysToggle", "Jugar también",
            "Recibes un rol. Apagado: solo narras.",
            a.settings.hostPlays) +
          selectRow("paceSelect", "Ritmo", paceOptions) +
          selectRow("debateSelect", "Sospechar y acusar",
            [[60, "60 segundos"], [90, "90 segundos"], [120, "2 minutos"],
             [180, "3 minutos"], [240, "4 minutos"]]
              .map(function (pair) {
                return '<option value="' + pair[0] + '"' +
                  (a.settings.debateSeconds === pair[0] ? " selected" : "") +
                  ">" + pair[1] + "</option>";
              }).join("")) +
          settingRow("voiceToggle", "Voz del narrador",
            "Solo suena en este dispositivo.", a.settings.voice) +
          selectRow("narratorModeSelect", "Narrador",
            '<option value="recorded"' +
              (narratorMode === "recorded" ? " selected" : "") +
              ">Grabado</option>" +
            '<option value="device"' +
              (narratorMode === "device" ? " selected" : "") +
              ">Voz del dispositivo</option>") +
          deviceControls +
          '<button type="button" class="btn btn-action settings-test" ' +
            'data-action="test-voice">' + icon("speaker") +
            " Probar la voz</button>" +
          '<button type="button" class="btn btn-action settings-test" ' +
            'data-action="test-last-words">' + icon("speaker") +
            " Probar últimas palabras</button>" +
          '<p class="settings-note">' + esc(voiceNote) + "</p>" +
          settingRow("ambientToggle", "Ambiente",
            "Viento y campana, bajitos.", a.settings.ambient) +
          animationsToggle +
          '<div class="btn-row settings-bots">' +
            '<button type="button" class="btn" data-action="add-bot">' +
              icon("bot") + " Añadir bot</button>" +
            '<button type="button" class="btn" data-action="remove-bot">' +
              "Quitar bot</button>" +
          "</div>" +
        "</div>";
      footer =
        '<button type="button" class="btn btn-primary btn-big" data-action="start"' +
          (count >= config.MIN_PLAYERS ? "" : " disabled") + ">Empezar la partida</button>" +
        (count < config.MIN_PLAYERS
          ? '<p class="settings-note">Faltan ' +
            (config.MIN_PLAYERS - count) + " jugadores.</p>"
          : "");
    } else {
      hostSettings =
        '<div class="settings"><h3>En la mesa</h3>' +
        infoRow("Narrador", lobby.hostName +
          (lobby.settings.hostPlays ? " · también juega" : " · solo narra")) +
        infoRow("Modo", lobby.settings.valleVivo
          ? "No todos duermen" : "Clásico") +
        infoRow("Pistas e investigación",
          !lobby.settings.valleVivo
            ? "No se aplica en clásico"
            : lobby.settings.cluesEnabled === false
              ? "Desactivadas" : "Activadas") +
        infoRow("Explicación al empezar",
          lobby.settings.introEnabled === false
            ? "Desactivada" : "Activada") +
        infoRow("Ritmo", config.PACES[lobby.settings.pace].label) +
        infoRow("Sospechar y acusar",
          lobby.settings.debateSeconds + " segundos") +
        animationsToggle + "</div>";
      footer = '<p class="action-wait">Esperando a que el anfitrión empiece…</p>';
    }

    /* Sala con pestañas: Jugadores y Opciones respiran cada una
       en su zona con scroll propio; Empezar vive en el pie,
       siempre visible. En pantalla ancha se ven las dos a la vez. */
    var tab = ui.lobbyTab === "opciones" ? "opciones" : "jugadores";
    function tabBtn(id, label) {
      return '<button type="button" class="lobby-tab' +
        (tab === id ? " lobby-tab-active" : "") +
        '" role="tab" aria-selected="' + (tab === id ? "true" : "false") +
        '" data-action="lobby-tab" data-id="' + id + '">' +
        label + "</button>";
    }
    return '<div class="screen screen-lobby">' +
      '<div class="panel lobby-panel">' +
        '<div class="lobby-head">' +
          "<div><h2>Sala de " + esc(lobby.hostName) + "</h2>" +
          '<p class="conn">' + connLabel() + "</p></div>" +
          '<button type="button" class="btn btn-ghost" data-action="leave">Salir</button>' +
        "</div>" +
        '<div class="room-code">' +
          '<span class="room-code-label">Código</span>' +
          '<span class="room-code-value">' +
            esc(net.formatCode(lobby.code)) + "</span>" +
          '<button type="button" class="btn btn-primary room-code-copy" ' +
            'data-action="copy-code">' + icon("copy") + " Copiar</button>" +
        "</div>" +
        '<div class="lobby-tabs" role="tablist" aria-label="Sala">' +
          tabBtn("jugadores",
            "Jugadores · " + count + "/" + config.MAX_PLAYERS) +
          tabBtn("opciones", "Opciones") +
        "</div>" +
        '<div class="lobby-body">' +
          '<section class="lobby-tab-panel" role="tabpanel" ' +
            'aria-label="Jugadores" data-scroll="lobby-players"' +
            (tab === "jugadores" ? "" : " hidden") + ">" +
            '<ul class="lobby-players' +
              (count >= 13 ? " lobby-players-full" : "") + '">' +
              playersHtml + "</ul>" +
            "<h3>Reparto con " + Math.max(config.MIN_PLAYERS, count) +
              " jugadores</h3>" +
            compositionChips(lobby.composition) +
          "</section>" +
          '<section class="lobby-tab-panel" role="tabpanel" ' +
            'aria-label="Opciones" data-scroll="lobby-options"' +
            (tab === "opciones" ? "" : " hidden") + ">" +
            hostSettings +
            '<div class="btn-row btn-row-center">' +
              '<button type="button" class="btn btn-ghost" data-action="howto">Cómo jugar</button>' +
              '<button type="button" class="btn btn-ghost" data-action="news">Novedades</button>' +
            "</div>" +
            '<p class="version">' + config.VERSION + "</p>" +
          "</section>" +
        "</div>" +
        '<div class="lobby-footer">' + footer + "</div>" +
      "</div></div>";
  }

  /* ---------- Modales ---------- */

  function howtoModal() {
    var roles = Object.keys(config.ROLES).map(function (id) {
      var r = config.ROLES[id];
      return '<li class="howto-role">' + icon(id) +
        "<div><strong>" + esc(r.name) + "</strong><p>" +
        esc(config.roleDescFor(id, cluesOn(), valleOn())) +
        "</p></div></li>";
    }).join("");
    var table = "";
    for (var n = config.MIN_PLAYERS; n <= config.MAX_PLAYERS; n++) {
      var comp = config.COMPOSITIONS[n];
      table += "<tr><td>" + n + "</td><td>" + Object.keys(comp).map(function (role) {
        return comp[role] + " " + config.ROLES[role].name + (comp[role] > 1 ? "s" : "");
      }).join(", ") + "</td></tr>";
    }
    function step(iconName, title, text) {
      return '<div class="howto-step">' + icon(iconName, "icon-big") +
        "<div><strong>" + title + "</strong><p>" + text + "</p></div></div>";
    }
    /* El contenido sigue al modo elegido en la sala: en el mapa,
       lugares, tareas y sabotajes; en clásico, ojos cerrados y
       roles por turnos, sin mezclar reglas de un modo en el otro. */
    var valle = valleOn();
    var clues = cluesOn();
    var body;
    if (valle) {
      body =
        step("moon", "Explicación al empezar",
          "Si está activada en la sala, antes del reparto la voz misteriosa resume cómo se juega en el modo mapa y qué pasará en cada momento. El anfitrión puede saltarla.") +
        step("huella", "Pistas e investigación",
          clues
            ? "Está activado en esta sala: de día hay pistas, investigación, autopsia y pruebas por turnos."
            : "Está desactivado en esta sala: no hay pistas, ni investigación, ni autopsia, ni pruebas. Del amanecer se pasa a sospechar y acusar.") +
        step("moon", "De noche: el mapa",
          "Elige dormir en casa o ir a un lugar. Dormir es seguro, pero no ayudas al pueblo contra el sabotaje de los lobos. Los lobos no duermen en casa y ven quiénes son sus compañeros. Nadie más sabe dónde está quién.") +
        step("plaza", "Minijuegos",
          "Cada lugar tiene 4 tareas distintas, de unos 15-25 segundos. Al acertar o fallar se ve al momento en la propia tarea. Completa la tuya y toca «Tarea terminada».") +
        step("check", "Tareas del pueblo",
          "Cada noche, si el pueblo llega al objetivo de tareas, el sabotaje de esa noche fracasa. Dormir, fingir o dejarla a medias suma 0. El objetivo tiene en cuenta a los fantasmas y el progreso nunca pasa de ese objetivo. Cada noche empieza de cero.") +
        step("lobo", "La caza",
          "El lobo solo caza a quien esté en su lugar. Presa sola: caza fácil. Con testigos o estilo brutal: más difícil; sigilosa: más fácil. Si dos lobos cazan bien a personas distintas, la manada elige quién cae; las demás presas sobreviven en silencio. Si todos fallan, nadie sabe quién fue atacado" +
          (clues ? " y quedan pistas." : ".")) +
        step("fantasma", "Si mueres: fantasma",
          "Sigues jugando, pero sin saber quién es quién: no ves roles, ni pistas, ni la identidad sellada, y nunca das el listo. De noche eliges un lugar en el mismo mapa y haces una tarea mucho más difícil que las de los vivos. Si eres del pueblo y la completas, suma 1; si eres lobo y la completas, resta 1 tarea al pueblo. La noche no te espera. De día puedes susurrar a una persona viva por ronda, con frases cerradas.") +
        step("dawn", "Amanecer",
          "Primero se dice si el pueblo completó sus tareas y qué pasó con el sabotaje. Después, quién no ha despertado, en grande. " +
          (clues
            ? "Identidad sellada: se sabrá con 2 autopsias o mañana al amanecer."
            : "Identidad sellada: se sabrá mañana al amanecer.")) +
        step("ultimas", "Últimas palabras",
          "Quien cae elige un poder: maldecir (no podrá acusar ni votar), bendecir, acusar o callar. Además puede escribir unas palabras cortas y el dispositivo del narrador las leerá en alto por su altavoz antes de girar su carta.") +
        (clues
          ? step("interrogatorio", "De día: tu pista",
              "Recibes una pista según dónde estuviste anoche y qué pasó cerca: señala una zona o dos nombres, nunca a un lobo seguro. La caza engañosa puede plantar una pista falsa con la misma pinta. Si hay identidad sellada, puedes ayudar en la autopsia en vez de recoger tu pista: sabrás si era lobo o pueblo.") +
            step("prueba", "Pruebas por turnos",
              "Cada uno muestra su prueba o se la guarda. Si no tienes prueba o te la guardas, los demás ven «Sin prueba».")
          : step("sospecha", "De día: a sospechar",
              "No hay pista que recoger ni autopsia que hacer. La Vidente solo aprende si alguien es lobo o pueblo, nunca dónde estuvo.")) +
        step("sospecha", "Sospechar y acusar",
          "Una sola fase: hablad, toca una tarjeta para marcar tu sospecha y pulsa «Acusar» abajo, al lado de «No acuso a nadie». Con 2 acusaciones, esa persona se defiende" +
          (clues ? ". " : ", salvo si el sabotaje de hoy es Cerrar mercado: entonces no hay defensa y se vota directo. ") +
          "Al acabar el tiempo se sigue solo.") +
        step("vote", "¿A quién votas?",
          "Toca una tarjeta y confirma tu voto. Solo hay 20 segundos y después se sigue solo. Si hay empate, se vota otra vez. Con Apagar faroles, nadie ve los votos de los demás hasta el resultado final.") +
        '<div class="howto-note">' + icon("protector") +
          "<p><strong>El Protector</strong> protege personas, él incluido. " +
          "Máximo 3 protecciones en toda la partida. No protege lugares.</p></div>" +
        '<div class="howto-note">' + icon("farol") +
          "<p><strong>Sabotajes:</strong> los lobos ven qué elige cada compañero y cuál sale al final. De día, toca el sabotaje de hoy para ver qué hace. " +
          (clues
            ? "Apagar faroles hace las pistas más borrosas y oculta los votos en vivo; la autopsia sigue clara. Cerrar mercado deja al pueblo sin pistas ese día: no hay Ver pistas y se pasa directo a sospechar y acusar. "
            : "Apagar faroles: nadie ve las sospechas de los demás ni los votos en vivo. Cerrar mercado: no hay defensa, directo a votar. ") +
          "Campana falsa deja solo 10 segundos para sospechar y acusar.</p></div>" +
        '<div class="howto-note">' + icon("bruja") +
          "<p><strong>La Bruja</strong> decide antes de la caza si salvaría " +
          "si atacan a alguien. No sabrá a quién hasta el amanecer.</p></div>";
    } else {
      body =
        step("moon", "Explicación al empezar",
          "Si está activada en la sala, antes del reparto la voz misteriosa resume cómo se juega en el modo clásico y qué pasará en cada momento. El anfitrión puede saltarla.") +
        step("moon", "De noche: ojos cerrados",
          "Todos cerráis los ojos y el pueblo duerme. La voz despierta por turnos al Protector, los lobos, la Vidente y la Bruja: cada uno usa su poder en silencio y vuelve a dormir. Nadie debe saber tu rol.") +
        step("lobo", "La presa",
          "Los lobos eligen a su presa entre los vivos. El Protector puede guardarla y la Bruja puede salvarla con su poción de vida, o envenenar a otra persona con la de muerte. Cada poción, una sola vez.") +
        step("dawn", "Amanecer",
          "Se dice quién no ha despertado y qué rol tenía. Si nadie ha caído, el pueblo respira.") +
        step("sospecha", "Debatir y acusar",
          "Hablad en persona y señalad a quien creáis lobo. El acusado se defenderá antes de que el pueblo vote.") +
        step("vote", "¿A quién votas?",
          "Toca una tarjeta y confirma tu voto. Solo hay 20 segundos y después se sigue solo. Si hay empate, se vota otra vez.") +
        step("ultimas", "Últimas palabras",
          "Quien caiga tendrá últimas palabras antes de convertirse en fantasma.") +
        step("fantasma", "Si mueres: fantasma",
          "Sigues en la partida susurrando a los vivos: de día, mientras el pueblo debate, puedes susurrar a una persona viva por ronda, con frases cerradas. No votas y nunca das el listo.") +
        '<div class="howto-note">' + icon("protector") +
          "<p><strong>El Protector</strong> protege personas, él incluido. " +
          "Máximo 3 protecciones en toda la partida, y nunca a la misma " +
          "persona dos noches seguidas.</p></div>" +
        '<div class="howto-note">' + icon("bruja") +
          "<p><strong>La Bruja</strong> decide al despertar si salva a la " +
          "presa de los lobos y si usa su veneno. Cada poción, una sola " +
          "vez.</p></div>";
    }
    return '<div class="modal-backdrop" data-action="close-modal">' +
      '<div class="modal" role="dialog" aria-label="Cómo jugar">' +
        "<h2>Cómo jugar</h2>" +
        '<p class="howto-intro">' +
        (valle ? "Modo mapa («No todos duermen»). " : "Modo clásico. ") +
        "Podéis jugar de 4 a 13 personas con rol. El narrador puede " +
        "jugar también o solo narrar: si solo narra, caben 13 " +
        "jugadores además de él. Cada uno con su dispositivo. " +
        "Se habla en persona.</p>" +
        body +
        '<div class="howto-note">' + icon("eyeOff") +
          "<p><strong>Tu rol</strong> siempre está tapado. En el reparto, " +
          "mantén tu carta de abajo para verlo. Después, mantén «Tu rol» " +
          "arriba. Al soltar se tapa.</p></div>" +
        '<div class="howto-note">' + icon("cupido") +
          "<p><strong>Cupido</strong> solo entra en mesas de 8 o más, " +
          "sustituyendo a un Aldeano. La primera noche une en secreto " +
          "a dos enamorados (puede ser uno de ellos). Cada enamorado " +
          "ve en su carta quién es su pareja, sin su rol. Si uno " +
          "muere, el otro muere de pena. Si son de bandos contrarios, " +
          "solo ganan si quedan ellos dos solos; si son del mismo " +
          "bando, ganan con su bando.</p></div>" +
        "<p>El pueblo gana si mueren todos los lobos. Los lobos ganan si " +
        "igualan en número a los demás, salvo que una pareja de " +
        "enamorados de bandos contrarios siga viva: entonces la " +
        "partida sigue hasta que queden ellos dos solos o uno caiga.</p>" +
        "<h3>Roles</h3><ul class=\"howto-roles\">" + roles + "</ul>" +
        "<h3>Reparto según jugadores</h3>" +
        '<table class="howto-table">' + table + "</table>" +
        '<button type="button" class="btn btn-primary btn-action" data-action="close-modal">Entendido</button>' +
      "</div></div>";
  }

  function newsModal() {
    function version(title, items) {
      return "<h3>" + title + "</h3><ul class=\"news-list\">" +
        items.map(function (item) { return "<li>" + item + "</li>"; }).join("") +
        "</ul>";
    }
    return '<div class="modal-backdrop" data-action="close-modal">' +
      '<div class="modal" role="dialog" aria-label="Novedades">' +
        "<h2>Novedades</h2>" +
        version(config.VERSION + " — Minijuegos nuevos", [
          "Los 20 minijuegos de lugar se han rediseñado: diez formas distintas de jugar (parar la aguja, memoria, ordenar arrastrando, atrapar lo que se mueve, ritmo, encontrar el distinto, equilibrio, deslizar, seguir el camino y emparejar), cada una en dos lugares.",
          "Todos cuestan parecido: unos 15-25 segundos jugando normal. Ninguno regalado ni imposible comparado con los demás. Fallar cuesta tiempo, pero no bloquea.",
          "La tarea de fantasma es la misma mecánica con un objetivo mayor, igual de pareja entre lugares.",
          "Dormir sigue tranquilo y la caza sigue tensa. Sin puntos: al terminar, «Tarea terminada» y a esperar a los demás, como siempre.",
          "Nuevo rol: Cupido. En mesas de 8 o más sustituye a un Aldeano y la primera noche une en secreto a dos enamorados. Puedes ser uno de ellos.",
          "Cada enamorado ve en su carta quién es su pareja, sin su rol. Si uno muere, el otro muere de pena.",
          "Si los enamorados son de bandos contrarios, solo ganan si quedan ellos dos solos. Si son del mismo bando, ganan con su bando."
        ]) +
        version("v0.15.0 — Faroles apagados, votos ocultos", [
          "Las últimas palabras escritas suenan por el altavoz del narrador, con voz clara. Puedes probarlas en Opciones antes de empezar.",
          "Minijuegos más claros: se ve al momento si aciertas o fallas, y los objetivos duran unos 15-25 segundos. La tarea de fantasma sigue siendo difícil, sin hacerse eterna.",
          "Quien esté maldito no puede acusar ni votar.",
          "La Vidente ya no puede mirarse a sí misma.",
          "Apagar faroles también oculta los votos en vivo. Solo se ve el resultado final.",
          "Si un lobo muerto completa su tarea de fantasma, resta 1 tarea. Los fantasmas del pueblo siguen sumando 1.",
          "Las tareas ya no pasan del objetivo: nada de 6 de 3. El objetivo tiene en cuenta a los fantasmas."
        ]) +
        version("v0.14.0 — Ahora caben 13", [
          "Ya podéis jugar 13 personas con rol. Si el narrador solo narra, caben 13 jugadores además de él.",
          "Con 13 hay 3 Lobos, 1 Vidente, 1 Bruja, 1 Cazador, 1 Protector y 6 Aldeanos.",
          "Los bots también rellenan la sala hasta 13.",
          "En el mapa, con 13 el pueblo necesita 9 tareas para frenar el sabotaje.",
          "Las 13 tarjetas caben enteras en cada fase, sin scroll, también en pantallas bajas."
        ]) +
        version("v0.13.2 — En clásico, sin pistas", [
          "En modo clásico, la explicación al empezar ya no promete pistas aunque la opción siga activada para el mapa: al amanecer, a debatir con lo visto y acusar.",
          "«Pistas e investigación» queda bloqueada en clásico y conserva su valor al volver al modo mapa.",
          "«Cómo jugar» en clásico tampoco menciona pistas."
        ]) +
        version("v0.13.1 — La explicación sigue al modo", [
          "La explicación al empezar se adapta al modo elegido en la sala: en clásico ya no habla de mapa, lugares, tareas ni sabotajes, solo de lobos escondidos, poderes en silencio y susurros.",
          "«Cómo jugar» también distingue modo mapa y modo clásico, sin mezclar reglas.",
          "El texto en pantalla coincide frase a frase con la voz."
        ]) +
        version("v0.13.0 — Fantasmas que ayudan", [
          "Los fantasmas hacen de noche una tarea mucho más difícil que las de los vivos. Si la completan, suma 1 a las tareas del pueblo de esa noche.",
          "No saben quién es quién: sin roles, sin pistas y sin identidad sellada. Nunca dan el listo ni bloquean la noche.",
          "De día, cada fantasma puede susurrar a una persona viva por ronda.",
          "Nueva opción de sala: «Explicación al empezar». La voz misteriosa resume cómo se juega antes del reparto y el anfitrión puede saltarla.",
          "Sin pistas, el efecto de cada sabotaje también se dice con la voz misteriosa al amanecer."
        ]) +
        version("v0.12.0 — Pistas, sí o no", [
          "Nueva opción de sala: «Pistas e investigación». Activada, todo como hasta ahora.",
          "Desactivada, no hay pistas, ni investigación, ni autopsia, ni pruebas. Del amanecer se pasa a sospechar y acusar.",
          "Sin pistas, la identidad sellada se abre sola al amanecer siguiente y la Vidente solo aprende si alguien es lobo o pueblo.",
          "Sin pistas, Apagar faroles oculta las sospechas de los demás y Cerrar mercado quita la defensa: directo a votar. Campana falsa sigue dejando 10 segundos."
        ]) +
        version("v0.11.7 — La campana se carga", [
          "Los puntos de fantasma ya sirven: cada acierto carga entre todos la campana del más allá. Llena, si la mayoría la toca de día, el pueblo ve una pista verdadera; al sonar se vacía y puede volver a cargarse.",
          "Al morir de noche ya no sale «Identidad sellada» bajo el nombre: se dice una sola vez, en su tarjeta al revelar."
        ]) +
        version("v0.11.6 — Sabotaje y tareas, claros", [
          "El sabotaje de hoy ya no es una pastilla suelta: es una franja del tablero con su icono, su nombre y lo que hace hoy. Tócala para ver la explicación.",
          "Al amanecer, las tareas se ven como lunas: las hechas, marcadas; las que faltaron, vacías. Sin barra rara."
        ]) +
        version("v0.11.5 — El sabotaje se explica", [
          "Al amanecer, si el sabotaje se aplica, la voz dice también qué hace hoy: pistas más débiles, sin pistas o muy poco tiempo para acusar. En pantalla, la misma frase.",
          "«El pueblo no completó sus tareas», dicho tal cual."
        ]) +
        version("v0.11.4 — Solo la primera noche", [
          "«Elegid dónde iréis… ¿o os quedaréis en casa, a salvo?» solo suena la primera noche. Las demás terminan en «…pero no todos»."
        ]) +
        version("v0.11.3 — Últimas palabras enteras", [
          "La pantalla de últimas palabras cabe entera sin scroll: poderes, personas, texto y botones se ven a la vez en ordenador y en móvil.",
          "Lo mismo en las pantallas hermanas de elegir y confirmar, como el disparo del Cazador.",
          "Si el sabotaje es Cerrar mercado, ese día no hay pistas ni Ver pistas: directo a sospechar y acusar. La campana del más allá sí puede sonar.",
          "El susurro del fantasma ya deja elegir a quién: se marca en la rejilla, se puede cambiar y se envía con su botón.",
          "Al final de la partida se ven todos los jugadores y sus roles sin scroll; las predicciones quedan en una línea, con el detalle plegado."
        ]) +
        version("v0.11.2 — En ordenador, todo a la vista", [
          "En navegador de escritorio, aunque la ventana sea baja, el mapa se encoge y Dormir en casa y Listo se ven enteros.",
          "Al amanecer, las tareas y el sabotaje ya los dice la voz misteriosa."
        ]) +
        version("v0.11.1 — Todo en su sitio", [
          "Mostrar o guardar una prueba ya no se queda atascado.",
          "Al amanecer, primero las tareas y el sabotaje. Después, quién no ha despertado.",
          "Minijuegos más limpios: menos texto y todo centrado.",
          "Consejo de fantasmas nuevo: una pregunta y tarjetas claras.",
          "Los lobos ven qué sabotaje elige cada compañero, y cuál sale al final.",
          "Quien cae puede escribir sus últimas palabras. El narrador las lee en alto."
        ]) +
        version("v0.11.0 — Consejo de fantasmas", [
          "Los muertos ya no juegan a dormir: predicen quién morirá de noche y quién será votado de día.",
          "Acertar suma puntos con rachas. Al final se ve el fantasma que más sabía.",
          "Una vez por partida, los muertos pueden tocar entre todos la campana del más allá: el pueblo verá una pista verdadera.",
          "Ya no eliges tipo de investigación: recibes una pista según dónde estuviste anoche.",
          "Las pistas señalan una zona o dos nombres, nunca a un lobo seguro. La caza engañosa puede plantar una falsa.",
          "La autopsia sigue clara: si ayudas, sabrás si era lobo o pueblo.",
          "Si dos lobos cazan bien a personas distintas, la manada elige quién cae. Las demás presas sobreviven en silencio."
        ]) +
        version("v0.10.1 — Sala clara", [
          "La sala tiene pestañas: Jugadores y Opciones. Empezar siempre se ve.",
          "Todo dice «dispositivo».",
          "El sabotaje de hoy se abre en una ventana encima, sin mover la rejilla.",
          "Los nombres se ven igual de grandes en todas las rejillas.",
          "El tiempo es un número arriba, sin barra.",
          "Las tareas de anoche salen una sola vez al amanecer.",
          "Solo narrador: Ver roles solo sale con la rejilla en pantalla."
        ]) +
        version("v0.10.0 — Sin esperas raras", [
          "Los muertos nunca dan el listo: predicen en secreto quién es lobo y susurran.",
          "Sospechar y acusar van juntos. El botón Acusar está abajo, junto a No acuso a nadie.",
          "Al acabar el tiempo de acusar se sigue solo. Votar dura 20 segundos.",
          "El Protector solo protege personas, él incluido: máximo 3 en la partida.",
          "Si eres lobo, ves a tus compañeros. Si uno caza bien, muere una presa aunque otro falle.",
          "Toca el sabotaje de hoy para ver qué hace. La campana falsa deja 10 segundos para acusar.",
          "Investigar dice qué vas a obtener. Sin prueba se ve «Sin prueba», también si te la guardas.",
          "Fuera la barra de la muerte y fuera mantener el dedo sobre nada que no hace nada.",
          "Solo narrador: roles ocultos, con botón para verlos debajo de los nombres."
        ]) +
        version("v0.9.0 — Todo más sencillo", [
          "Sala de espera y opciones, limpias y alineadas.",
          "Fuera la guía y fuera el último movimiento.",
          "El día, en tres preguntas: ¿de quién sospechas?, ¿a quién acusas?, ¿a quién votas?",
          "Las pruebas solo se ven en su ronda.",
          "Pistas cortas: qué se ve y qué significa.",
          "Los muertos no eligen dónde ir de noche.",
          "4 minijuegos en cada lugar. No se repite el de anoche.",
          "La muerte y la revelación ya no parpadean, y la carta se gira cuando suena su clip.",
          "Al ganar, anuncio en grande y después Revancha o Volver al lobby."
        ]) +
        version("v0.8.5 — El sabotaje se frena esa noche", [
          "Si casi todo el pueblo completa su tarea esa noche, el sabotaje fracasa.",
          "Cada noche empieza de cero. El objetivo se ve en el mapa antes de salir.",
          "Sin puntos en los minijuegos: solo completar la tarea. Dormir o dejarla a medias suma 0.",
          "Los lobos pueden intentar sabotear cada noche."
        ]) +
        version("v0.8.3 — Que dependa de la situación", [
          "La caza depende de la situación: presa sola, fácil; con testigos o brutal, difícil."
        ]) +
        version("v0.8.2 — Elegid dónde iréis", [
          "Al caer la noche, el narrador pregunta: «Elegid dónde iréis... ¿O... os quedaréis en casa... a salvo?»"
        ]) +
        version("v0.8.1 — Tarea terminada", [
          "Los minijuegos ya no duran toda la noche: al completarlos aparece «Tarea terminada» y, cuando todos estén listos, el juego sigue."
        ]) +
        version("v0.8.0 — Sin tiempo muerto", [
          "Minijuegos nuevos. Sospechar, pruebas y amanecer, más claros.",
          "Sospechar es claro: marcas a una persona en el debate y se ve cuántos sospechan de cada tarjeta.",
          "Las pruebas se muestran por turnos, antes del debate y sin tiempo.",
          "Los lobos no duermen en casa.",
          "Amanecer sin reloj: solo «Listo». Si alguien no despierta, su nombre sale en grande.",
          "Si cae el último lobo, no hay últimas palabras: gana el pueblo.",
          "La tarjeta de muerte ya no parpadea ni se repite.",
          "Entrada solo con código, como siempre."
        ]) +
        version("v0.7.3 — La rejilla encaja", [
          "La rejilla de jugadores ya encaja entera en pantalla.",
          "Arrastrar hacia abajo ya no recarga la partida."
        ]) +
        version("v0.7.2 — Tu rol, tapado", [
          "En el reparto tu carta está boca abajo.",
          "Mantén el dedo sobre ella para ver tu rol.",
          "Al soltar se tapa otra vez.",
          "Después, mantén «Tu rol» arriba para verlo."
        ]) +
        version("v0.7.1 — Tu rol, una sola vez", [
          "Tu rol ya no se repite: una sola vez en cada pantalla.",
          "La banda de arriba queda tapada como «Tu rol»."
        ]) +
        version("v0.7.0 — Listo cuando tú digas", [
          "De día ya no se pasa solo: al acabarse el tiempo, todos tocáis «Listo».",
          "El acusado habla sin tiempo. Él toca Listo cuando termina.",
          "Tu rol está tapado: mantenlo pulsado para verlo.",
          "En el reparto, «listo» son rasguños de lobo sobre tu foto.",
          "Menú nuevo, simple y bonito.",
          "Ya no se repite la frase de la noche.",
          "Fuera vigilar. Cada lugar tiene minijuegos.",
          "Nadie sabe dónde está quién. Solo el lobo ve quién está en su lugar.",
          "Sospechar y acusar son pasos distintos y claros.",
          "Últimas palabras a pantalla completa, con barra de tiempo.",
          "La Bruja decide antes si salvaría."
        ]) +
        version("v0.6.1 — Voz completa", [
          "Todas las frases suenan con la voz misteriosa."
        ]) +
        version("v0.6.0 — No todos duermen", [
          "De noche eliges: dormir en casa o hacer una tarea en un lugar.",
          "El lobo solo caza a quien esté en su lugar.",
          "Si el lobo falla, quedan pistas y el narrador lo dice.",
          "Consola del anfitrión arreglada: pausa, reanudar y saltar funcionan."
        ]) +
        version("v0.5.0 — Secretos en el mapa", [
          "Mapa secreto, tareas y sabotaje.",
          "Investigar y presentar pruebas.",
          "La identidad de quien muere de noche queda sellada.",
          "Últimas palabras con poder."
        ]) +
        version("v0.4.0 — El valle vivo", [
          "Noche a la vez para todos, con los ojos abiertos.",
          "El reloj espera a que el narrador termine."
        ]) +
        version("v0.3.0 — Para la mesa", [
          "Sin chat: se habla en persona.",
          "Narración grabada con voz misteriosa."
        ]) +
        version("v0.2.0 — Narración grabada", [
          "Bienvenida, noches, amaneceres y finales grabados."
        ]) +
        version("v0.1.0 — Primer prototipo", [
          "Salas con código para 4 a 12 jugadores y bots para probar."
        ]) +
        '<button type="button" class="btn btn-primary btn-action" data-action="close-modal">Cerrar</button>' +
      "</div></div>";
  }

  /* Sabotaje de hoy: ventana sobrepuesta. Se cierra tocando
     fuera o con el botón; la rejilla de debajo no se mueve. */
  function sabotageModal(view) {
    var sab = sabotageMeta(view, view.sabotageToday);
    if (!sab) return "";
    return '<div class="modal-backdrop sabotage-backdrop" ' +
      'data-action="close-sabotage">' +
      '<div class="modal modal-small sabotage-modal" role="dialog" ' +
      'aria-modal="true" aria-label="Sabotaje de hoy: ' +
      esc(sab.name) + '">' +
      '<p class="sabotage-modal-icon">' + icon(sab.icon, "icon-huge") +
      "</p>" +
      '<p class="sabotage-modal-kicker">Sabotaje de hoy</p>' +
      "<h2>" + esc(sab.name) + "</h2>" +
      '<p class="sabotage-modal-desc">' + esc(sab.desc) + "</p>" +
      '<button type="button" class="btn btn-primary btn-action" ' +
      'data-action="close-sabotage">Entendido</button>' +
      "</div></div>";
  }

  function endModal() {
    return '<div class="modal-backdrop" data-action="close-modal">' +
      '<div class="modal modal-small" role="alertdialog" aria-label="Terminar partida">' +
        "<h2>¿Terminar la partida?</h2>" +
        "<p>Volveréis todos al lobby de esta sala. La partida actual se pierde.</p>" +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-action" data-action="close-modal">Seguir jugando</button>' +
          '<button type="button" class="btn btn-danger btn-action" data-action="end-confirm">Terminar</button>' +
        "</div></div></div>";
  }

  /* ---------- Render ---------- */

  var root = null;
  var lastHtml = "";

  /* Parcheo en sitio: conserva el nodo (y sus animaciones) y solo
     cambia texto, atributos e hijos que de verdad cambian. Sin
     esto, cada difusión recreaba la tarjeta de muerte y sus
     animaciones de entrada se repetían: parpadeo. */
  function morphAttrs(oldNode, newNode) {
    var oldAttrs = oldNode.attributes, newAttrs = newNode.attributes;
    for (var i = oldAttrs.length - 1; i >= 0; i--) {
      if (!newNode.hasAttribute(oldAttrs[i].name))
        oldNode.removeAttribute(oldAttrs[i].name);
    }
    for (var j = 0; j < newAttrs.length; j++) {
      if (oldNode.getAttribute(newAttrs[j].name) !== newAttrs[j].value)
        oldNode.setAttribute(newAttrs[j].name, newAttrs[j].value);
    }
    if ("disabled" in oldNode) oldNode.disabled = !!newNode.disabled;
    if (oldNode.tagName === "INPUT" && oldNode.type === "checkbox")
      oldNode.checked = !!newNode.checked;
    if (oldNode.tagName === "OPTION")
      oldNode.selected = !!newNode.selected;
  }
  function morphChildren(oldNode, newNode) {
    var oldKids = Array.prototype.slice.call(oldNode.childNodes);
    var newKids = Array.prototype.slice.call(newNode.childNodes);
    var shared = Math.min(oldKids.length, newKids.length);
    for (var k = 0; k < shared; k++) morphNode(oldKids[k], newKids[k]);
    for (var a = shared; a < newKids.length; a++)
      oldNode.appendChild(newKids[a]);
    for (var r = oldKids.length - 1; r >= shared; r--)
      oldNode.removeChild(oldKids[r]);
  }
  function morphNode(oldNode, newNode) {
    if (!oldNode || !newNode) return newNode;
    if (oldNode.nodeType !== newNode.nodeType ||
        oldNode.nodeName !== newNode.nodeName) {
      oldNode.replaceWith(newNode);
      return newNode;
    }
    if (newNode.nodeType === 3) {
      if (oldNode.nodeValue !== newNode.nodeValue)
        oldNode.nodeValue = newNode.nodeValue;
      return oldNode;
    }
    if (newNode.nodeType !== 1) return oldNode;
    morphAttrs(oldNode, newNode);
    /* El minijuego en curso no se toca: su DOM lo lleva
       minigames.js y un dedo apoyado no se pierde. */
    if (oldNode.dataset && oldNode.dataset.minigame &&
        newNode.dataset && newNode.dataset.minigame &&
        oldNode.dataset.key === newNode.dataset.key)
      return oldNode;
    /* Escribiendo tus últimas palabras: ni el texto ni el foco
       se pierden con una difusión. */
    if (oldNode.id === "lastWordsTextInput" &&
        newNode.id === "lastWordsTextInput")
      return oldNode;
    morphChildren(oldNode, newNode);
    return oldNode;
  }

  function themeFor() {
    var a = A();
    if (a.screen !== "game" || !a.view) return "night";
    switch (a.view.phase) {
      case "night": case "reveal": case "countdown": case "intro":
        return "night";
      case "over": return a.view.winner === "lobos" ? "night" : "day";
      default: return "day";
    }
  }

  /* ---------- Rejilla que encaja entera ---------- */

  /* Mide el alto real de la rejilla en esta fase y elige la
     densidad de tarjeta que cabe: foto, nombre, datos e insignias
     encogen juntos. Si una tarjeta aun así desborda (nombre largo,
     insignias), se baja un escalón más. Solo si ni la densidad
     mínima cabe, la rejilla pasa a scroll interno con aviso
     visible: nunca tarjetas cortadas ni bajo el botón inferior. */
  function gridCardsOverflow(grid) {
    var cards = grid.children;
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].scrollHeight > cards[i].clientHeight + 1 ||
          cards[i].scrollWidth > cards[i].clientWidth + 1)
        return true;
    }
    return false;
  }

  function fitGrid(grid) {
    var zone = grid.closest ? grid.closest(".board-zone") : null;
    grid.classList.remove("grid-scroll");
    if (zone) zone.classList.remove("board-can-scroll");
    var height = grid.clientHeight;
    if (!height || !grid.children.length) return;
    var cols = getComputedStyle(grid).gridTemplateColumns
      .split(" ").filter(Boolean).length || 3;
    var rows = Math.ceil(grid.children.length / cols);
    var gap = parseFloat(getComputedStyle(grid).rowGap) || 0;
    var rowHeight = (height - gap * (rows - 1)) / rows;
    var tiers = ["roomy", "compact", "tight", "mini"];
    var idx = rowHeight >= 124 ? 0
      : rowHeight >= 86 ? 1
      : rowHeight >= 62 ? 2 : 3;
    while (idx < tiers.length) {
      grid.dataset.fit = tiers[idx];
      if (!gridCardsOverflow(grid)) return;
      idx++;
    }
    /* No cabe entera ni en mínimo: scroll interno señalado, con
       filas de alto cómodo y la acción inferior intacta. */
    grid.dataset.fit = "compact";
    grid.classList.add("grid-scroll");
    if (zone) zone.classList.add("board-can-scroll");
  }

  function fitGrids() {
    if (!root) return;
    root.querySelectorAll(
      ".board-grid, .night-grid:not(.hunt-grid):not(.death-targets)"
    ).forEach(fitGrid);
  }

  var fitQueued = false;
  function queueFitGrids() {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(function () {
      fitQueued = false;
      fitGrids();
    });
  }

  function render() {
    if (!root) return;
    var a = A();
    document.body.dataset.theme = themeFor();
    document.body.dataset.screen = a.screen;
    document.body.dataset.phase =
      a.screen === "game" && a.view ? a.view.phase : a.screen;
    document.body.dataset.animations = ui.animations ? "on" : "off";

    if (a.view && a.view.matchId !== ui.lastMatchId) {
      ui.lastMatchId = a.view.matchId;
      ui.selectedTarget = null;
      ui.cupidSelection = [];
      ui.witchSave = false;
      ui.confirm = null;
      clearHeld();
      ui.vibratedKey = "";
      ui.clawSeen = {};
      ui.sentKeys = {};
      ui.narratorRoles = false;
      ui.sabotageInfo = false;
      ui.whisperPhrase = null;
      ui.whisperTarget = null;
    }
    var phaseKey = a.view
      ? [a.view.phase, a.view.stepRole || "", a.view.nightNumber,
         a.view.hunterId || "", a.view.interrogationId || "",
         a.view.lastWordsId || "", a.view.nightRound || "",
         a.view.deathCurrent ? a.view.deathCurrent.id : ""].join("|")
      : "";
    if (phaseKey !== ui.lastPhaseKey) {
      var firstKey = !ui.lastPhaseKey;
      ui.lastPhaseKey = phaseKey;
      ui.selectedTarget = null;
      ui.cupidSelection = [];
      ui.selectedDestination = null;
      ui.selectedOption = null;
      ui.selectedSabotage = undefined;
      ui.investigationChoice = null;
      ui.investigationTarget = null;
      ui.lastWordsPower = null;
      ui.lastWordsText = "";
      ui.moonFill = 0;
      ui.witchSave = false;
      ui.confirm = null;
      clearHeld();
      ui.whisperPhrase = null;
      ui.whisperTarget = null;
      ui.sabotageInfo = false;
      ui.nightStep = "mapa";
      ui.huntMode = null;
      ui.heartbeatSec = -1;
    }
    /* Vibración al recibir un susurro o ser el foco. */
    if (a.view && a.view.private) {
      var whispers = (a.view.private.myWhispers || []).length;
      if (whispers > ui.whisperCount) {
        try { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); }
        catch (e) {}
      }
      ui.whisperCount = whispers;
      var presentedSeq = a.view.presented ? a.view.presented.seq : 0;
      if (presentedSeq > ui.presentedSeq) {
        try { if (navigator.vibrate) navigator.vibrate([70, 40, 70]); }
        catch (e) {}
      }
      ui.presentedSeq = presentedSeq;
      var spotKey = a.view.phase === "interrogation" &&
          a.view.me && a.view.interrogationId === a.view.me.id
        ? "int|" + a.view.nightNumber
        : a.view.phase === "lastwords" && a.view.me &&
            a.view.lastWordsId === a.view.me.id
          ? "lw|" + a.view.nightNumber : "";
      if (spotKey && ui.spotlightKey !== spotKey) {
        ui.spotlightKey = spotKey;
        try { if (navigator.vibrate) navigator.vibrate([80, 50, 80]); }
        catch (e) {}
      }
    }

    /* Vibración suave al despertar tu rol (donde el dispositivo la
       soporte; en iPhone puede no vibrar). */
    if (a.view && isAwake(a.view)) {
      var wakeKey = a.view.matchId + "|" + a.view.nightNumber + "|" +
        a.view.stepRole;
      if (ui.vibratedKey !== wakeKey) {
        ui.vibratedKey = wakeKey;
        try {
          if (navigator.vibrate) navigator.vibrate([50, 40, 50]);
        } catch (e) {}
      }
    }

    /* Conservar scroll interno e inputs entre renders: la pantalla no
       debe moverse sola cuando llega una difusión. */
    var scrolls = {};
    root.querySelectorAll("[data-scroll]").forEach(function (el) {
      scrolls[el.dataset.scroll] = el.scrollTop;
    });
    var modalEl = root.querySelector(".modal");
    var modalScroll = modalEl ? modalEl.scrollTop : null;
    var nameInput = document.getElementById("nameInput");
    var nameValue = nameInput ? nameInput.value : null;
    var nameFocused = nameInput && document.activeElement === nameInput;
    var codeInput = document.getElementById("codeInput");
    var codeValue = codeInput ? codeInput.value : null;
    var codeFocused = codeInput && document.activeElement === codeInput;
    /* Conservar el foco de teclado entre renders (luna, minijuegos). */
    var focusSel = null;
    var ae = document.activeElement;
    if (ae && root.contains(ae) && ae !== nameInput && ae !== codeInput) {
      if (ae.id) focusSel = "#" + ae.id;
      else if (ae.dataset && ae.dataset.action)
        focusSel = '[data-action="' + ae.dataset.action + '"]' +
          (ae.dataset.target ? '[data-target="' + ae.dataset.target + '"]' : "") +
          (ae.dataset.place ? '[data-place="' + ae.dataset.place + '"]' : "");
      else if (ae.dataset && ae.dataset.mg)
        focusSel = '[data-mg="' + ae.dataset.mg + '"]' +
          (ae.dataset.i != null ? '[data-i="' + ae.dataset.i + '"]' : "");
      else if (ae.dataset && ae.dataset.hold)
        focusSel = '[data-hold="' + ae.dataset.hold + '"]';
    }

    if (ui.held && !ui.pointerDown) clearHeld();
    var html = a.screen === "home" ? homeScreen()
      : a.screen === "lobby" ? lobbyScreen()
      : gameScreen();
    if (ui.modal === "howto") html += howtoModal();
    if (ui.modal === "news") html += newsModal();
    if (ui.modal === "end") html += endModal();
    if (ui.modal === "host") html += hostSheetModal();
    if (ui.sabotageInfo && a.view && a.view.sabotageToday)
      html += sabotageModal(a.view);
    if (a.toast)
      html += '<div class="toast" role="status">' + esc(a.toast.text) + "</div>";
    /* Difusiones periódicas sin cambios no re-renderizan: nada de
       scrolls reseteados ni animaciones reiniciadas en pantalla. */
    if (html === lastHtml) { updateTimer(); return; }
    lastHtml = html;
    /* Parcheo en sitio de TODO el árbol, sin innerHTML sobre la
       raíz: ningún nodo se desmonta y se vuelve a montar. Esa era
       la causa del parpadeo en el dispositivo de Robert: al asignar
       root.innerHTML el overlay de muerte se desprendía del DOM y
       al reinsertar el mismo nodo Safari reiniciaba sus
       animaciones de entrada (y se veía la rejilla de debajo un
       instante). Ahora el overlay persistente se queda donde está
       y solo se parchea lo que cambia de verdad; las difusiones y
       los ticks del temporizador no lo recrean. */
    var staging = document.createElement("div");
    staging.innerHTML = html;
    morphChildren(root, staging);

    /* La rejilla se ajusta al alto de esta fase antes de restaurar
       scrolls: si pasa a scroll interno, su posición se conserva. */
    fitGrids();
    root.querySelectorAll("[data-scroll]").forEach(function (el) {
      if (scrolls[el.dataset.scroll] != null)
        el.scrollTop = scrolls[el.dataset.scroll];
    });
    var newModal = root.querySelector(".modal");
    if (newModal && modalScroll != null) newModal.scrollTop = modalScroll;
    var newName = document.getElementById("nameInput");
    if (newName && nameValue !== null) {
      newName.value = nameValue;
      if (nameFocused) {
        newName.focus();
        try { newName.setSelectionRange(nameValue.length, nameValue.length); }
        catch (e) {}
      }
    }
    var newCode = document.getElementById("codeInput");
    if (newCode && codeValue !== null) {
      newCode.value = codeValue;
      if (codeFocused) {
        newCode.focus();
        try { newCode.setSelectionRange(codeValue.length, codeValue.length); }
        catch (e) {}
      }
    }

    attachMinigame();
    if (focusSel) {
      var refocus = root.querySelector(focusSel);
      if (refocus) refocus.focus({ preventScroll: true });
    }
    updateTimer();
  }

  /* El minijuego vive en minigames.js y sobrevive a los
     re-renderizados con su mismo nodo. Al completar el objetivo
     aparece «Tarea terminada» y onReady manda el resultado; el
     tope de seguridad del anfitrión (nightGameCapReached) lo da
     por terminado tal como esté. */
  function attachMinigame() {
    var el = root ? root.querySelector("[data-minigame]") : null;
    if (!el || !global.Lobo.minigames) return;
    global.Lobo.minigames.attach(el, {
      key: el.dataset.key, kind: el.dataset.minigame,
      title: el.dataset.title, hard: el.dataset.hard === "1",
      difficulty: el.dataset.minigame === "caza" && A().view
        ? huntDifficulty(A().view) : null
    }, {
      isPaused: function () { return A().paused; },
      isCapReached: function () {
        var view = A().view;
        return !!(view && view.phase === "night" &&
          view.nightRound === 2 && view.nightGameCapReached);
      },
      onReady: function (success, score) {
        var view = A().view;
        if (!view || view.phase !== "night" || view.nightRound !== 2)
          return;
        if (view.private && view.private.myNightConfirmed) return;
        app().act({
          kind: "minigame",
          hunt: ui.huntMode === "caza",
          target: ui.huntMode === "caza" ? ui.selectedTarget : null,
          option: ui.huntMode === "caza"
            ? (ui.selectedOption || "sigilosa") : null,
          success: success, score: score
        });
      }
    });
  }

  /* El tiempo es un número en su sitio fijo de la banda superior
     (0:20), nunca una barra: cambiar de valor no mueve nada.
     Mientras suena el narrador el reloj espera: «Escucha…». */
  function updateTimer() {
    var a = A();
    var texts = document.querySelectorAll(".timer-text");
    if (!texts.length) return;
    if (!a.view) return;
    if (a.view.gate) {
      texts.forEach(function (el) {
        if (el.id !== "timerText") return;
        el.textContent = "Faltan " +
          (a.view.gate.requiredCount - a.view.gate.readyCount);
      });
      return;
    }
    if (a.view.phase === "night" && a.view.nightRound === 2 &&
        !a.view.nightGameCapReached) {
      /* Minijuego sin cuenta atrás: sin prisa, y cuántos están
         listos se dice en la franja de la noche. */
      texts.forEach(function (el) {
        if (el.id === "timerText") el.textContent = "Sin prisa";
      });
      return;
    }
    if (a.view.phase === "reveal" || a.view.phase === "interrogation" ||
        a.view.phase === "resultado" || a.view.phase === "pruebas" ||
        (a.view.phase === "dawn" && !a.view.deathsLast.length)) {
      texts.forEach(function (el) {
        if (el.id === "timerText") el.textContent = "Sin prisa";
      });
      return;
    }
    if (a.narrationHold && !a.paused) {
      var overlayPhase = a.view.phase === "lastwords" ||
        a.view.phase === "cinematic" || a.view.phase === "verdict";
      texts.forEach(function (el) {
        el.textContent = el.id === "sleepTimer"
          ? "Escucha al narrador…"
          : overlayPhase ? "···" : "Escucha…";
        el.classList.remove("timer-low");
      });
      return;
    }
    if (a.view.phase === "over" || (!a.deadline && !a.paused)) {
      texts.forEach(function (el) { el.textContent = "–:––"; });
      return;
    }
    var remaining = a.paused ? a.pausedRemainingMs
      : Math.max(0, a.deadline - Date.now());
    var secs = Math.ceil(remaining / 1000);
    var label = a.view.phase === "countdown"
      ? String(Math.max(1, secs))
      : Math.floor(secs / 60) + ":" + ("0" + (secs % 60)).slice(-2);
    texts.forEach(function (el) {
      el.textContent = label;
      el.classList.toggle("timer-low", secs <= 10 && secs > 0 && !a.paused);
    });
    /* Cuenta atrás final de la votación: latido suave en el anfitrión. */
    if (a.role === "host" && !a.paused &&
        (a.view.phase === "vote" || a.view.phase === "runoff") &&
        secs <= 5 && secs > 0 && ui.heartbeatSec !== secs) {
      ui.heartbeatSec = secs;
      try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
      var center = document.getElementById("timerText");
      if (center) {
        center.classList.remove("timer-pulse");
        void center.offsetWidth;
        center.classList.add("timer-pulse");
      }
    }
  }

  /* ---------- Eventos ---------- */

  function inputValue(id) {
    var el = document.getElementById(id);
    return el ? el.value : "";
  }

  function onClick(event) {
    var el = event.target.closest("[data-action]");
    if (!el) return;
    var action = el.dataset.action;
    var id = el.dataset.id;
    var a = A();
    switch (action) {
      case "create": app().createRoom(inputValue("nameInput")); break;
      case "quick-bots": app().quickBots(inputValue("nameInput")); break;
      case "join": app().joinRoom(inputValue("nameInput"), inputValue("codeInput")); break;
      case "resume-room": app().resume(); break;
      case "leave": app().leaveRoom(); break;
      case "howto": ui.modal = "howto"; render(); break;
      case "news": ui.modal = "news"; render(); break;
      case "end": ui.modal = "end"; render(); break;
      case "end-confirm":
        ui.modal = null;
        app().backToLobby();
        break;
      case "close-modal":
        if (event.target === el || el.tagName === "BUTTON") {
          ui.modal = null; render();
        }
        break;
      case "lobby-tab":
        ui.lobbyTab = id === "opciones" ? "opciones" : "jugadores";
        render();
        break;
      case "copy-code": {
        var code = net.formatCode(a.code);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function () {
            app().toast("Código copiado: " + code);
          }).catch(function () { app().toast("Código: " + code); });
        } else app().toast("Código: " + code);
        break;
      }
      case "test-voice": app().testVoice(); break;
      case "test-last-words": app().testLastWords(); break;
      case "add-bot": app().addBot(); break;
      case "remove-bot": app().removeBot(); break;
      case "remove-one-bot": app().removeBot(id); break;
      case "kick": app().kickGuest(id); break;
      case "start": app().startGame(); break;
      case "rematch": app().rematch(); break;
      case "back-lobby": app().backToLobby(); break;
      case "repeat": app().repeatAnnouncement(); break;
      case "voice-toggle":
        app().setVoice(!a.settings.voice);
        render();
        break;
      case "host-sheet": ui.modal = "host"; render(); break;
      case "host-pause": app().pauseGame(); render(); break;
      case "host-resume":
        ui.modal = null;
        app().resumeGame();
        render();
        break;
      case "add-time": app().addTime(); render(); break;
      case "force":
        ui.modal = null;
        app().forceAdvance();
        render();
        break;
      case "sabotage-info":
        ui.sabotageInfo = true;
        render();
        break;
      case "close-sabotage":
        if (event.target === el || el.tagName === "BUTTON") {
          ui.sabotageInfo = false;
          render();
        }
        break;
      case "narrator-roles":
        ui.narratorRoles = !ui.narratorRoles;
        render();
        break;
      case "skip-intro":
        app().skipIntro();
        render();
        break;
      case "victim-vote":
        app().act({ kind: "victimVote", target: id });
        break;
      case "victim-confirm":
        app().act({ kind: "victimConfirm" });
        break;
      case "ready": app().act({ kind: "ready" }); break;
      case "gate-ready": app().act({ kind: "gateReady" }); break;
      case "accuse-confirm": {
        var aview = a.view;
        var chosenAccuse = id || (aview && aview.private
          ? aview.private.mySuspect : null);
        if (chosenAccuse)
          app().act({ kind: "accuse", target: chosenAccuse });
        break;
      }
      case "accuse-none":
        app().act({ kind: "accuse", target: null });
        break;
      case "evidence-show":
      case "evidence-keep":
      case "evidence-continue": {
        var evView = a.view;
        var evRound = evView && evView.evidenceRound;
        var evKey = "pruebas|" + (evView && evView.matchId) + "|" +
          (evView && evView.nightNumber) + "|" +
          (evRound ? evRound.index + ":" + evRound.stage : "");
        if (sentRecently(evKey)) break;
        ui.sentKeys[evKey] = Date.now();
        setTimeout(render, 4100); /* si no se aplicó, reintentar */
        if (action === "evidence-show")
          app().act({ kind: "evidenceShow", evidenceId: id });
        else if (action === "evidence-keep")
          app().act({ kind: "evidenceKeep" });
        else
          app().act({ kind: "evidenceContinue" });
        render();
        break;
      }
      case "night-game-ready":
        /* El lobo seguía eligiendo cuando llegó el tope: si ya
           había marcado presa, la caza queda fallida y deja
           pistas; si no, simplemente no caza esta noche. */
        app().act({ kind: "minigame",
                    hunt: !!ui.selectedTarget,
                    target: ui.selectedTarget || null,
                    option: ui.selectedTarget
                      ? (ui.selectedOption || "sigilosa") : null,
                    success: false, score: 0 });
        break;
      case "witch-save-toggle": {
        var wview = a.view;
        var nowSave = !(wview && wview.private &&
          wview.private.witchSaveDecision);
        app().act({ kind: "nightChoice", saveIfAttacked: nowSave });
        break;
      }
      case "wolf-confirm": app().act({ kind: "wolfConfirm" }); break;
      case "vote-confirm": app().act({ kind: "voteConfirm" }); break;
      case "debate-ready": app().act({ kind: "debateReady" }); break;
      case "interrogation-done": {
        var intKey = "interrogation|" + (a.view && a.view.matchId) +
          "|" + (a.view && a.view.nightNumber);
        if (ui.sentKeys[intKey]) break;
        ui.sentKeys[intKey] = true;
        app().act({ kind: "interrogationDone" });
        break;
      }
      case "whisper-phrase":
        ui.whisperPhrase = ui.whisperPhrase === id ? null : id;
        if (!ui.whisperPhrase) ui.whisperTarget = null;
        render();
        break;
      case "whisper-target":
        /* Solo selecciona: se ve marcado, se puede cambiar
           tocando a otra persona y no se envía hasta confirmar
           abajo. Este caso faltaba: la tarjeta emitía la acción
           y nadie la recogía, así que no se podía seleccionar. */
        ui.whisperTarget = id;
        render();
        break;
      case "whisper-cancel":
        ui.whisperPhrase = null;
        ui.whisperTarget = null;
        render();
        break;
      case "whisper-send":
        if (ui.whisperPhrase && ui.whisperTarget) {
          app().act({ kind: "whisper", target: ui.whisperTarget,
                      phrase: ui.whisperPhrase });
          ui.whisperPhrase = null;
          ui.whisperTarget = null;
          render();
        }
        break;
      case "lastwords-power":
        ui.lastWordsPower = id;
        if (id === "callar") ui.selectedTarget = null;
        render();
        break;
      case "lastwords-target":
        ui.selectedTarget = ui.selectedTarget === id ? null : id;
        render();
        break;
      case "lastwords-confirm": {
        /* Una pulsación basta: aunque la narración difiera la
           acción o lleguen difusiones repetidas, el botón no
           vuelve a aparecer. */
        var lwView = a.view;
        var lwKey = "lastwords|" + (lwView && lwView.matchId) + "|" +
          (lwView && lwView.nightNumber) + "|" +
          (lwView && lwView.lastWordsId);
        if (sentRecently(lwKey, 6000)) break;
        ui.sentKeys[lwKey] = Date.now();
        setTimeout(render, 6100);
        app().act({ kind: "lastWords", power: ui.lastWordsPower || "callar",
                    target: ui.selectedTarget,
                    text: id === "omit" ? "" : ui.lastWordsText });
        render();
        break;
      }
      case "hunter-target":
        ui.selectedTarget = ui.selectedTarget === id ? null : id;
        render();
        break;
      case "hunter-pass": {
        var hpKey = "hunter|" + (a.view && a.view.matchId) + "|" +
          (a.view && a.view.nightNumber) + "|" +
          (a.view && a.view.deathCurrent && a.view.deathCurrent.id);
        if (ui.sentKeys[hpKey]) break;
        ui.sentKeys[hpKey] = true;
        app().act({ kind: "hunterPass" });
        render();
        break;
      }
      case "night-destination": {
        var nview = a.view;
        if (id === "casa" && nview && nview.me &&
            (!nview.me.alive || nview.me.role === "lobo"))
          break; /* lobos y fantasmas no duermen en casa */
        ui.selectedDestination = id;
        /* Destino en directo: la manada se coordina y, si se acaba
           el tiempo, ya estás donde tocaste. */
        app().act({ kind: "nightChoice", destination: id });
        render();
        break;
      }
      case "night-to-action":
        ui.nightStep = "accion";
        render();
        break;
      case "night-back-map":
        ui.nightStep = "mapa";
        render();
        break;
      case "night-select":
        if (isCupidChoosing(a.view) && a.view.valleVivo) {
          toggleCupidSelection(a.view, id);
          break;
        }
        ui.selectedTarget = ui.selectedTarget === id ? null : id;
        /* En directo: si se acaba el tiempo, tu elección ya está. */
        app().act({ kind: "nightChoice", target: ui.selectedTarget });
        render();
        break;
      case "night-option":
        ui.selectedOption = id;
        render();
        break;
      case "hunt-prey":
        ui.selectedTarget = id;
        app().act({ kind: "nightChoice", target: id,
                    option: ui.selectedOption || "sigilosa" });
        render();
        break;
      case "hunt-style":
        ui.selectedOption = id;
        if (ui.selectedTarget)
          app().act({ kind: "nightChoice", target: ui.selectedTarget,
                      option: id });
        render();
        break;
      case "hunt-mode":
        ui.huntMode = id;
        if (id === "tarea" && ui.selectedTarget) {
          /* Fingir la tarea cancela la presa marcada: no hay caza
             a medias escondida tras la tarea. */
          ui.selectedTarget = null;
          app().act({ kind: "nightChoice", target: null,
                      option: ui.selectedOption || "sigilosa" });
        }
        render();
        break;
      case "sabotage-select":
        ui.selectedSabotage = id;
        app().act({ kind: "nightChoice", sabotage: id || null });
        break;
      case "investigate-choice":
        ui.investigationChoice = id;
        render();
        break;
      case "investigate-target":
        ui.investigationTarget = id;
        render();
        break;
      case "investigate-confirm": {
        var iview = a.view;
        if (iview && iview.me && iview.me.alive) {
          app().act({ kind: "investigate",
                      choice: ui.investigationChoice || "pista",
                      target: ui.investigationTarget });
        } else {
          app().act({ kind: "investigate" });
        }
        break;
      }
      case "select-target": {
        var view = a.view;
        if (!view) break;
        if (view.phase === "vote" || view.phase === "runoff") {
          app().act({ kind: "vote", target: id });
        } else if (view.phase === "night" && view.stepRole === "cupido") {
          toggleCupidSelection(view, id);
        } else if (view.phase === "night" && view.stepRole === "lobo") {
          app().act({ kind: "wolfVote", target: id });
        } else if (view.phase === "acusacion" && view.me && view.me.alive) {
          /* Sospechar y acusar en la misma fase: tocar una tarjeta
             mueve tu marca; el botón Acusar va abajo. */
          app().act({ kind: "suspect", target: id });
        } else if ((view.phase === "acusacion" ||
            view.phase === "debate") && ui.whisperPhrase) {
          ui.whisperTarget = id;
          render();
        } else {
          ui.selectedTarget = ui.selectedTarget === id ? null : id;
          render();
        }
        break;
      }
      case "confirm-target": {
        if (!ui.selectedTarget) break;
        app().act({ kind: el.dataset.kind, target: ui.selectedTarget });
        ui.selectedTarget = null;
        break;
      }
      case "pass-target":
        app().act({ kind: el.dataset.kind, target: null });
        ui.selectedTarget = null;
        break;
      case "seer-done": app().act({ kind: "seerDone" }); break;
      case "cupid-confirm": {
        var cupidView = a.view;
        var cupidSel2 = cupidView ? cupidSelection(cupidView) : [];
        if (cupidSel2.length === 2)
          app().act({ kind: "cupid", targets: cupidSel2.slice() });
        break;
      }
      case "witch-save":
        ui.witchSave = !ui.witchSave;
        render();
        break;
      case "witch-confirm":
        if (ui.witchSave || ui.selectedTarget) {
          ui.confirm = { kind: "witch", save: ui.witchSave,
                         poison: ui.selectedTarget };
          render();
        } else {
          app().act({ kind: "witch", save: false, poison: null });
        }
        break;
      case "hunter-confirm":
        if (ui.selectedTarget) {
          if (a.view && a.view.valleVivo) {
            var hcKey = "hunter|" + a.view.matchId + "|" +
              a.view.nightNumber + "|" +
              (a.view.deathCurrent && a.view.deathCurrent.id);
            if (ui.sentKeys[hcKey]) break;
            ui.sentKeys[hcKey] = true;
            app().act({ kind: "hunter", target: ui.selectedTarget });
            render();
          } else {
            ui.confirm = { kind: "hunter", target: ui.selectedTarget };
            render();
          }
        }
        break;
      case "confirm-cancel":
        ui.confirm = null;
        render();
        break;
      case "confirm-yes": {
        var c = ui.confirm;
        ui.confirm = null;
        if (c && c.kind === "hunter") {
          app().act({ kind: "hunter", target: c.target });
          ui.selectedTarget = null;
        } else if (c && c.kind === "witch") {
          app().act({ kind: "witch", save: c.save, poison: c.poison });
          ui.witchSave = false;
          ui.selectedTarget = null;
        }
        break;
      }
    }
  }

  function onInput(event) {
    if (!event.target || event.target.id !== "lastWordsTextInput")
      return;
    ui.lastWordsText = event.target.value
      .slice(0, config.LAST_WORDS_TEXT_MAX);
    var count = document.getElementById("lastWordsCount");
    if (count)
      count.textContent = ui.lastWordsText.length + "/" +
        config.LAST_WORDS_TEXT_MAX;
  }
  function onChange(event) {
    var id = event.target.id;
    if (id === "hostPlaysToggle") app().setHostPlays(event.target.checked);
    else if (id === "voiceToggle") app().setVoice(event.target.checked);
    else if (id === "ambientToggle") app().setAmbient(event.target.checked);
    else if (id === "narratorModeSelect") app().setNarratorMode(event.target.value);
    else if (id === "voiceSelect") app().setVoiceChoice(event.target.value);
    else if (id === "voicePresetSelect") app().setVoicePreset(event.target.value);
    else if (id === "debateSelect") app().setDebate(event.target.value);
    else if (id === "valleToggle") app().setValleVivo(event.target.checked);
    else if (id === "cluesToggle") app().setCluesEnabled(event.target.checked);
    else if (id === "introToggle") app().setIntroEnabled(event.target.checked);
    else if (id === "paceSelect") app().setPace(event.target.value);
    else if (id === "animationsToggle") {
      ui.animations = !!event.target.checked;
      try {
        global.localStorage.setItem(LS_ANIMATIONS, ui.animations ? "1" : "0");
      } catch (e) {}
      render();
    }
  }

  function onKeydown(event) {
    if (event.key === "Escape" && ui.sabotageInfo) {
      ui.sabotageInfo = false;
      render();
      return;
    }
    if (event.key === "Enter" && event.target.id === "codeInput") {
      app().joinRoom(inputValue("nameInput"), inputValue("codeInput"));
      return;
    }
    var hold = event.target.closest ? event.target.closest("[data-hold]") : null;
    if (hold && (event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault();
      if (ui.held) return;
      ui.held = hold.dataset.hold;
      ui.heldBy = "key";
      ui.pointerDown = true;
      render();
    }
  }
  function onKeyup(event) {
    if ((event.key === " " || event.key === "Enter") &&
        ui.held && ui.heldBy === "key") {
      clearHeld();
      ui.pointerDown = false;
      render();
    }
  }

  /* Confirmación nocturna al completar la luna. */
  function sendNightConfirm() {
    var view = A().view;
    if (!view || !view.me) return;
    var priv = view.private || {};
    var dead = !view.me.alive;
    var target = dead ? null
      : ui.selectedTarget || priv.myNightTarget || null;
    if (view.me.role === "vidente" && target === view.me.id)
      target = null;
    app().act({
      kind: "nightMove",
      destination: ui.selectedDestination || priv.myDestination ||
        (dead ? priv.home : "casa"),
      target: target,
      option: dead ? "espera"
        : ui.selectedOption || priv.myNightOption ||
          nightDefaults(view),
      sabotage: dead ? undefined
        : ui.selectedSabotage !== undefined
          ? (ui.selectedSabotage || null) : undefined,
      saveIfAttacked: !dead && view.me.role === "bruja"
        ? !!priv.witchSaveDecision : undefined
    });
    ui.selectedTarget = null;
    ui.selectedDestination = null;
    ui.selectedOption = null;
    ui.selectedSabotage = undefined;
  }

  /* Luna de espera/confirmación: mantener el dedo sobre la luna que
     respira. El anillo se llena en ~0,9 s; soltar no castiga, solo
     reinicia el llenado. Igual para todos y fiable en táctil: el
     progreso vive en ui.moonFill y sobrevive a re-renderizados. */
  function stopMoon() {
    if (ui.moonTimer) { clearInterval(ui.moonTimer); ui.moonTimer = null; }
    ui.moonFill = 0;
    var el = document.querySelector("[data-moon]");
    if (el) el.style.setProperty("--moon-fill", 0);
  }
  function startMoon(kind) {
    stopMoon();
    var started = Date.now();
    ui.moonTimer = setInterval(function () {
      var fill = Math.min(1, (Date.now() - started) / 900);
      ui.moonFill = fill;
      var el = document.querySelector("[data-moon]");
      if (el) el.style.setProperty("--moon-fill", fill);
      if (fill >= 1) {
        var doneKind = kind;
        stopMoon();
        ui.moonDoneAt = Date.now();
        try { if (navigator.vibrate) navigator.vibrate(35); } catch (e) {}
        if (doneKind === "night-confirm") sendNightConfirm();
        else render();
      }
    }, 40);
  }

  /* Mantener pulsado para mirar: al soltar, se oculta. El render
     sustituye el botón, así que el soltar se escucha en la ventana
     y se sigue el dedo concreto que mantiene: otro toque no tapa
     ni destapa por error. Sin selección, menú de iPhone ni zoom:
     preventDefault aquí y touch-action/user-select en CSS. */
  function onPointerDown(event) {
    ui.pointerDown = true;
    var moon = event.target.closest ? event.target.closest("[data-moon]") : null;
    if (moon && !moon.disabled) {
      event.preventDefault();
      startMoon(moon.dataset.moon);
      return;
    }
    var hold = event.target.closest ? event.target.closest("[data-hold]") : null;
    if (!hold) return;
    event.preventDefault();
    if (ui.held) return;
    ui.held = hold.dataset.hold;
    ui.heldBy = "pointer:" + event.pointerId;
    render();
  }
  function onPointerUp(event) {
    if (ui.held && ui.heldBy !== "pointer:" + event.pointerId) return;
    ui.pointerDown = false;
    if (ui.moonTimer) stopMoon();
    if (!ui.held) return;
    clearHeld();
    render();
  }
  function onBlur() {
    ui.pointerDown = false;
    if (ui.moonTimer) stopMoon();
    if (!ui.held) return;
    clearHeld();
    render();
  }
  function onHoldGesture(event) {
    var hold = event.target.closest ? event.target.closest("[data-hold]") : null;
    if (hold) event.preventDefault();
  }
  /* Teclado: Enter/Espacio sobre la luna confirma sin mantener. El
     clic tras mantener el dedo no duplica la acción. */
  function onMoonClick(event) {
    var moon = event.target.closest ? event.target.closest("[data-moon]") : null;
    if (!moon || moon.disabled) return;
    if (Date.now() - ui.moonDoneAt < 600) return;
    if (event.detail === 0 && moon.dataset.moon === "night-confirm") {
      ui.moonDoneAt = Date.now();
      sendNightConfirm();
    }
  }

  /* Sin recarga al arrastrar: en iPhone, tirar hacia abajo desde
     una zona sin scroll (o desde el borde de una con scroll) puede
     disparar el pull-to-refresh del navegador/webview y recargar
     la partida. Aquí ese gesto se frena; el scroll interno de
     verdad (lobby, modal, pruebas, rejilla si no cabe) sigue
     funcionando, y los minijuegos usan pointer events. */
  var touchStartY = null;
  function scrollableAncestor(el) {
    while (el && el !== document.body) {
      var style = getComputedStyle(el);
      if ((style.overflowY === "auto" || style.overflowY === "scroll") &&
          el.scrollHeight > el.clientHeight + 1)
        return el;
      el = el.parentElement;
    }
    return null;
  }
  function onTouchStart(event) {
    touchStartY = event.touches.length === 1
      ? event.touches[0].clientY : null;
  }
  function onTouchMove(event) {
    if (event.touches.length !== 1) {
      event.preventDefault(); /* sin zoom con dos dedos */
      return;
    }
    if (touchStartY == null) return;
    var target = event.target;
    if (target.closest &&
        target.closest("input, textarea, select")) return;
    var dy = event.touches[0].clientY - touchStartY;
    var scroller = scrollableAncestor(target);
    if (!scroller) { event.preventDefault(); return; }
    var atTop = scroller.scrollTop <= 0;
    var atBottom = scroller.scrollTop + scroller.clientHeight >=
      scroller.scrollHeight - 1;
    if ((dy > 0 && atTop) || (dy < 0 && atBottom))
      event.preventDefault();
  }
  function onTouchEnd() { touchStartY = null; }
  function onGestureStart(event) { event.preventDefault(); }

  global.Lobo = global.Lobo || {};
  global.Lobo.ui = {
    init: function () {
      root = document.getElementById("app");
      document.addEventListener("click", onClick);
      document.addEventListener("click", onMoonClick);
      document.addEventListener("change", onChange);
      document.addEventListener("input", onInput);
      document.addEventListener("keydown", onKeydown);
      document.addEventListener("keyup", onKeyup);
      document.addEventListener("pointerdown", onPointerDown);
      global.addEventListener("pointerup", onPointerUp);
      global.addEventListener("pointercancel", onPointerUp);
      global.addEventListener("blur", onBlur);
      document.addEventListener("contextmenu", onHoldGesture);
      document.addEventListener("selectstart", onHoldGesture);
      document.addEventListener("dragstart", onHoldGesture);
      document.addEventListener("touchstart", onTouchStart,
        { passive: true });
      document.addEventListener("touchmove", onTouchMove,
        { passive: false });
      document.addEventListener("touchend", onTouchEnd);
      document.addEventListener("touchcancel", onTouchEnd);
      document.addEventListener("gesturestart", onGestureStart);
      global.addEventListener("resize", queueFitGrids);
      global.addEventListener("orientationchange", queueFitGrids);
      if (global.visualViewport)
        global.visualViewport.addEventListener("resize", queueFitGrids);
      if (document.fonts && document.fonts.ready)
        document.fonts.ready.then(queueFitGrids);
      setInterval(updateTimer, 250);
      render();
    },
    render: render,
    morphNode: morphNode
  };
})(window);

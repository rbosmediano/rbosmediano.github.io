/* Wolf Valley — minijuegos nocturnos estilo Among Us.
   Todos ocupados a la vez y con la misma carcasa visual (camuflaje):
   dormir en casa es siempre el mismo minijuego tranquilo (respirar
   con la luna); cada lugar público tiene dos tareas que se alternan
   por noche; el lobo caza con un minijuego cuya dificultad
   depende de la situación (presa sola: zona ancha y garra lenta;
   testigos o estilo brutal: zona estrecha y garra rápida), según
   el modelo compartido de config.huntDifficulty.

   v0.8.1: cada minijuego tiene un objetivo claro completable en
   unos 15-25 s (dormir incluido; la caza, al conseguirla o
   fallarla). Completar es completar: sin rondas extra obligatorias.
   Al llegar al objetivo el juego se congela y aparece enseguida el
   botón grande «Tarea terminada»; al tocarlo avisa con
   onReady(success, score 0..1) y la interfaz muestra la espera
   común. Sin puntos: solo la barra del objetivo y, al completarlo,
   «Tarea terminada». Completar una tarea en un lugar suma 1 al
   pueblo; a medias suma 0.
   Si llega el tope de seguridad del anfitrión (cb.isCapReached)
   sin completar, la tarea se da por terminada tal como está y el
   mismo botón aparece igual.

   El estado vive aquí y sobrevive a los re-renderizados de ui.js:
   si la clave es la misma y el nodo es el mismo, no se reconstruye
   nada (ni se pierde un dedo apoyado). La pausa del anfitrión
   congela también el minijuego. Sin reglas de partida. */
(function (global) {
  "use strict";

  var active = null; /* {key, kind, title, cb, container, els, state} */
  var ticker = null;
  var globalBound = false;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rnd(lo, hi) { return lo + Math.random() * (hi - lo); }

  var SYMBOLS = ["●", "▲", "■", "◆", "✦", "☾"];

  /* Objetivo de cada minijuego, pensado para completarse en unos
     15-25 s jugando normal: al llegar, la tarea/caza queda
     conseguida y aparece «Tarea terminada» al instante. */
  var GOALS = {
    dormir: 7, plaza: 18, plaza2: 4, pozo: 8, pozo2: 10,
    mercado: 3, mercado2: 8, iglesia: 4, iglesia2: 10,
    molino: 12, molino2: 18, caza: 8
  };
  var GOAL_LABEL = {
    dormir: "Respiraciones", plaza: "Faroles", plaza2: "Rondas",
    pozo: "Cubos", pozo2: "Tirones", mercado: "Rondas",
    mercado2: "Pesadas", iglesia: "Rondas", iglesia2: "Campanadas",
    molino: "Vueltas", molino2: "Sacos", caza: "Zarpazos"
  };
  var DONE_TEXT = {
    dormir: "Duermes en paz. Objetivo completado.",
    plaza: "Plaza iluminada. Objetivo completado.",
    plaza2: "Banderines colgados. Objetivo completado.",
    pozo: "Cubos llenos. Objetivo completado.",
    pozo2: "Cubo arriba. Objetivo completado.",
    mercado: "Monedas ordenadas. Objetivo completado.",
    mercado2: "Mercancía pesada. Objetivo completado.",
    iglesia: "Velas encendidas. Objetivo completado.",
    iglesia2: "Campanas al vuelo. Objetivo completado.",
    molino: "Grano molido. Objetivo completado.",
    molino2: "Sacos guardados. Objetivo completado.",
    caza: "La garra acierta: caza conseguida."
  };

  function isSequence(kind) {
    return kind === "mercado" || kind === "iglesia" || kind === "plaza2";
  }
  function isHold(kind) {
    return kind === "dormir" || kind === "pozo" || kind === "mercado2";
  }
  function isTiming(kind) {
    return kind === "caza" || kind === "pozo2" || kind === "iglesia2";
  }
  function isTap(kind) { return kind === "plaza" || kind === "molino2"; }

  function seqLength(kind, round) {
    var base = kind === "mercado" ? 4 : 3;
    return Math.min(9, base + round);
  }
  function makeSequence(kind, round) {
    var max = kind === "iglesia" ? 5 : SYMBOLS.length;
    var seq = [], len = seqLength(kind, round);
    for (var i = 0; i < len; i++)
      seq.push(Math.floor(Math.random() * max));
    return seq;
  }
  function holdZone(kind, done) {
    var width = kind === "dormir"
      ? Math.max(0.12, 0.22 - done * 0.014)
      : Math.max(0.11, 0.20 - done * 0.011);
    var start = rnd(0.48, 0.86 - width);
    return [start, start + width];
  }
  /* Dificultad de la caza que trae la interfaz (solo lobo):
     ancho de zona y velocidad base según testigos y estilo.
     Sin datos, nivel normal. La rampa dentro de la caza es suave:
     la zona se estrecha un poco y la garra acelera un poco con
     cada acierto, sin borrar la ventaja de cazar a una presa sola. */
  function huntParams(difficulty) {
    var d = difficulty || {};
    return {
      zoneWidth: clamp(Number(d.zoneWidth) || 0.22, 0.08, 0.4),
      speed: clamp(Number(d.speed) || 0.62, 0.3, 1.1),
      level: d.level == null ? null : d.level,
      label: d.label || "",
      phrase: d.phrase || ""
    };
  }
  function timingZone(kind, hits, difficulty) {
    var width;
    if (kind === "caza") {
      var base = huntParams(difficulty).zoneWidth;
      width = Math.max(base * 0.58, base - hits * 0.009);
    } else {
      width = Math.max(0.14, 0.25 - hits * 0.012);
    }
    var center = rnd(0.22, 0.78);
    return [clamp(center - width / 2, 0.02, 0.98 - width),
            clamp(center - width / 2, 0.02, 0.98 - width) + width];
  }
  function huntSpeed(hits, difficulty) {
    var base = huntParams(difficulty).speed;
    return Math.min(base + 0.3, base + hits * 0.045);
  }

  function newState(kind, difficulty) {
    var st = {
      t: 0, status: "",
      progress: 0, goalDone: false, finished: false, reported: false,
      holding: false, pointerId: null, result: null
    };
    if (kind === "dormir") {
      st.value = 0; st.zone = holdZone(kind, 0);
      st.status = "Mantén pulsada la luna y suelta en la zona verde. " +
        "Objetivo: " + GOALS.dormir + " respiraciones.";
    } else if (kind === "pozo" || kind === "mercado2") {
      st.value = 0; st.zone = holdZone(kind, 0);
      st.status = kind === "pozo"
        ? "Mantén para llenar el cubo y suelta en la zona verde. Objetivo: " +
          GOALS.pozo + " cubos."
        : "Mantén para cargar la báscula y suelta en la zona verde. Objetivo: " +
          GOALS.mercado2 + " pesadas.";
    } else if (isSequence(kind)) {
      st.round = 0; st.phase = "show"; st.phaseT = 0;
      st.showIdx = -1; st.inputIdx = 0;
      st.sequence = makeSequence(kind, 0);
      st.status = kind === "mercado"
        ? "Memoriza el orden de las monedas… Objetivo: " + GOALS.mercado + " rondas."
        : kind === "plaza2"
          ? "Memoriza el orden de los banderines… Objetivo: " + GOALS.plaza2 + " rondas."
          : "Mira qué velas se encienden… Objetivo: " + GOALS.iglesia + " rondas.";
    } else if (isTap(kind)) {
      st.lit = -1; st.litLeft = 0; st.spawnLeft = 0.25; st.misses = 0;
      st.status = kind === "plaza"
        ? "Toca el farol que se enciende. Objetivo: " + GOALS.plaza + "."
        : "Toca el saco que brilla. Objetivo: " + GOALS.molino2 + ".";
    } else if (kind === "molino") {
      st.angle = 0; st.total = 0; st.velocity = 0;
      st.lastPointerAngle = null; st.wheelMoved = 0;
      st.lastTurns = 0;
      st.status = "Arrastra en círculo para girar la rueda. Objetivo: " + GOALS.molino + " vueltas.";
    } else if (isTiming(kind)) {
      st.hits = 0; st.misses = 0; st.pos = 0; st.dir = 1;
      st.zone = timingZone(kind, 0, difficulty); st.pauseLeft = 0;
      st.status = kind === "caza"
        ? (huntParams(difficulty).phrase
            ? huntParams(difficulty).phrase + " " : "") +
          "Toca para dar el zarpazo en la zona roja: " + GOALS.caza +
          " aciertos antes de 4 fallos."
        : kind === "pozo2"
          ? "Toca para tirar de la polea en la zona verde. Objetivo: " +
            GOALS.pozo2 + "."
          : "Toca para hacer sonar la campana en la zona dorada. Objetivo: " +
            GOALS.iglesia2 + ".";
    }
    return st;
  }

  /* Termina el minijuego: el juego se congela y aparece el botón
     grande «Tarea terminada» en el pie (paintFoot). */
  function finishGame(status) {
    var st = active.state;
    if (st.finished) return;
    st.finished = true;
    st.holding = false;
    st.pointerId = null;
    st.lastPointerAngle = null;
    if (status) st.status = status;
    paint();
  }
  function bumpProgress() {
    var st = active.state, kind = active.kind;
    if (st.finished) return;
    st.progress += 1;
    if (!st.goalDone && st.progress >= GOALS[kind]) {
      st.goalDone = true;
      if (kind === "caza" && !st.result)
        st.result = { success: true, score: 1 };
      finishGame(DONE_TEXT[kind]);
    }
  }

  function progressText() {
    var st = active.state, kind = active.kind;
    var base = GOAL_LABEL[kind] + " " +
      Math.min(st.progress, GOALS[kind]) + "/" + GOALS[kind];
    if (kind === "caza" && st.result)
      base += st.result.success ? " · caza conseguida"
        : " · la presa escapó";
    else if (kind === "caza")
      base += " · fallos " + st.misses + "/4";
    else if (st.goalDone)
      base += " · objetivo hecho";
    return base;
  }

  /* Resultado al terminar: completar es completar. La nota solo
     refleja cuánto objetivo se hizo si llegó el tope; para el
     pueblo, una tarea a medias suma 0. */
  function finalResult() {
    var st = active.state, kind = active.kind;
    if (kind === "caza") {
      if (st.result) return st.result;
      return { success: false,
               score: clamp(st.hits / GOALS.caza * 0.7, 0, 0.7) };
    }
    var ratio = clamp(st.progress / GOALS[kind], 0, 1);
    return {
      success: st.goalDone,
      score: st.goalDone ? 1 : clamp(ratio, 0, 0.99)
    };
  }
  function resultText() {
    var st = active.state, kind = active.kind;
    var res = finalResult();
    if (kind === "caza")
      return res.success
        ? "Caza conseguida"
        : "La presa escapó y quedan pistas";
    if (kind === "dormir")
      return res.success ? "Duermes en paz" : "Sueño ligero";
    return res.success ? "Tarea hecha" : "Tarea a medias: no suma";
  }

  /* Tope de seguridad: la tarea se da por terminada tal como está
     y aparece el mismo botón «Tarea terminada». */
  function finishAtCap() {
    finishGame("Se acabó el tiempo. Tu tarea queda como está.");
  }

  /* ---------- Lógica por minijuego (dt en segundos) ---------- */

  function tickGame(dt) {
    var st = active.state, kind = active.kind;
    if (st.finished) return;
    st.t += dt;
    if (isHold(kind)) {
      if (st.holding) {
        var fillSeconds = kind === "dormir"
          ? Math.max(2.3, 3.4 - st.progress * 0.12)
          : kind === "pozo"
            ? Math.max(1.7, 2.9 - st.progress * 0.1)
            : Math.max(1.9, 3.1 - st.progress * 0.1);
        st.value = clamp(st.value + dt / fillSeconds, 0, 1);
        if (st.value >= 1) {
          st.holding = false; st.value = 0;
          st.status = kind === "dormir"
            ? "Demasiado aire. Suelta antes, en la zona verde."
            : kind === "pozo"
              ? "¡Se desborda! Suelta en la zona verde."
              : "¡Demasiado peso! Suelta en la zona verde.";
        }
      }
    } else if (isSequence(kind)) {
      st.phaseT += dt;
      if (st.phase === "between") {
        if (st.phaseT >= 0.75) startSequenceRound();
      } else if (st.phase === "show") {
        var step = Math.max(0.38, 0.62 - st.round * 0.04);
        var idx = Math.floor(st.phaseT / step);
        if (idx !== st.showIdx) {
          st.showIdx = idx;
          if (idx >= st.sequence.length) {
            st.phase = "input"; st.inputIdx = 0; st.phaseT = 0;
            st.status = kind === "mercado"
              ? "Ahora toca las monedas en ese orden."
              : kind === "plaza2"
                ? "Ahora cuelga los banderines en ese orden."
                : "Ahora enciende las velas en ese orden.";
          }
        }
      }
    } else if (isTap(kind)) {
      if (st.lit < 0) {
        /* Pequeña pausa entre faroles/sacos: ritmo, no espera. */
        st.spawnLeft -= dt;
        if (st.spawnLeft <= 0) {
          var next = Math.floor(Math.random() * 8);
          if (next === st.lastLit) next = (next + 1 + Math.floor(Math.random() * 7)) % 8;
          st.lit = next; st.lastLit = next;
          st.litLeft = Math.max(0.65, 1.35 - st.progress * 0.04);
        }
      } else {
        st.litLeft -= dt;
        if (st.litLeft <= 0) {
          st.lit = -1; st.spawnLeft = 0.4;
          st.misses += 1;
          st.status = kind === "plaza"
            ? "Ese farol se apagó. Sigue con el siguiente."
            : "Ese saco se cayó. Sigue con el siguiente.";
        }
      }
    } else if (kind === "molino") {
      if (st.lastPointerAngle == null && Math.abs(st.velocity) > 1) {
        var delta = st.velocity * dt;
        st.angle += delta; st.total += delta;
        st.velocity *= Math.pow(0.35, dt); /* fricción */
        wheelProgress();
      }
    } else if (isTiming(kind)) {
      if (st.pauseLeft > 0) {
        st.pauseLeft -= dt;
      } else {
        var speed = kind === "caza"
          ? huntSpeed(st.hits, active.difficulty)
          : kind === "pozo2"
            ? Math.min(0.95, 0.48 + st.hits * 0.05)
            : Math.min(1.05, 0.55 + st.hits * 0.06);
        st.pos += st.dir * speed * dt;
        if (st.pos > 1) { st.pos = 2 - st.pos; st.dir = -1; }
        if (st.pos < 0) { st.pos = -st.pos; st.dir = 1; }
      }
    }
    paint();
  }

  function startSequenceRound() {
    var st = active.state, kind = active.kind;
    if (st.repeatSequence) {
      st.sequence = st.repeatSequence;
      st.repeatSequence = null;
    } else {
      st.sequence = makeSequence(kind, st.round);
    }
    st.phase = "show"; st.phaseT = 0; st.showIdx = -1; st.inputIdx = 0;
    st.status = "Ronda " + (st.round + 1) + " de " + GOALS[kind] +
      ": memoriza…";
  }

  function releaseHold() {
    var st = active.state, kind = active.kind;
    if (!st.holding || st.finished) return;
    st.holding = false;
    if (!isHold(kind)) return;
    if (st.value >= st.zone[0] && st.value <= st.zone[1]) {
      var center = (st.zone[0] + st.zone[1]) / 2;
      var perfect = Math.abs(st.value - center) <= (st.zone[1] - st.zone[0]) / 4;
      bumpProgress();
      if (st.finished) { paint(); return; }
      st.status = perfect
        ? "¡En el centro! " + progressText() + "."
        : kind === "dormir" ? "Bien. Otra respiración con la luna."
          : kind === "pozo" ? "Cubo lleno. Otro más."
          : "Peso justo. Otra pesada.";
      st.zone = holdZone(kind, st.progress);
    } else {
      st.status = kind === "dormir"
        ? "Suelta dentro de la zona verde."
        : kind === "pozo" ? "Se derrama. Suelta en la zona verde."
        : "Peso mal. Suelta en la zona verde.";
    }
    st.value = 0;
    paint();
  }

  function tapSymbol(index) {
    var st = active.state, kind = active.kind;
    if (st.finished || st.phase !== "input") return;
    if (index === st.sequence[st.inputIdx]) {
      st.inputIdx += 1;
      if (st.inputIdx >= st.sequence.length) {
        st.round += 1;
        bumpProgress();
        if (st.finished) { paint(); return; }
        st.status = "¡Ronda completa! Mira la siguiente…";
        st.phase = "between"; st.phaseT = 0;
      } else {
        st.status = "Bien… sigue (" + st.inputIdx + "/" +
          st.sequence.length + ").";
      }
    } else {
      st.phase = "between"; st.phaseT = 0;
      st.status = "Ese no era. Te lo muestro otra vez…";
      /* Repetir la misma secuencia: entre medias, startSequenceRound
         genera otra; guardamos la actual para reenseñarla. */
      st.repeatSequence = st.sequence;
    }
    paint();
  }

  function tapLantern(index) {
    var st = active.state, kind = active.kind;
    if (st.finished || st.lit < 0) return;
    if (index === st.lit) {
      st.lit = -1; st.spawnLeft = 0.4;
      bumpProgress();
      if (!st.finished)
        st.status = (kind === "plaza" ? "Farol encendido: " : "Saco recogido: ") +
          progressText() + ".";
    } else {
      st.misses += 1;
      st.status = kind === "plaza"
        ? "Ese farol no brillaba. Toca el encendido."
        : "Ese saco no brilla. Toca el que brilla.";
    }
    paint();
  }

  function strike() {
    var st = active.state, kind = active.kind;
    if (st.finished || st.pauseLeft > 0) return;
    if (st.pos >= st.zone[0] && st.pos <= st.zone[1]) {
      st.hits += 1;
      if (kind === "caza" && st.hits < GOALS.caza) {
        st.progress = st.hits;
        st.status = "¡Acierta! La presa se revuelve… otra vez.";
      } else {
        bumpProgress();
        if (st.finished) { paint(); return; }
        st.status = "¡Bien! Otra vez en la zona.";
      }
    } else {
      st.misses += 1;
      if (kind === "caza" && st.misses >= 4) {
        /* Caza fallada: también termina aquí, con su botón. */
        st.result = { success: false,
                      score: clamp(st.hits / GOALS.caza * 0.7, 0, 0.7) };
        finishGame("La presa escapa y quedan pistas.");
        paint();
        return;
      }
      st.status = kind === "caza"
        ? "¡Falla! Te quedan " + (4 - st.misses) + " fallos."
        : "Fuera de la zona. Otra vez.";
    }
    st.zone = timingZone(kind, st.hits, active.difficulty);
    st.pauseLeft = 0.4;
    paint();
  }

  function wheelProgress() {
    var st = active.state;
    var turns = Math.floor(Math.abs(st.total) / 360);
    while (st.lastTurns < turns && !st.finished) {
      st.lastTurns += 1;
      bumpProgress();
    }
    if (!st.finished)
      st.status = "Girando… " + progressText() + ".";
  }

  /* ---------- DOM: misma carcasa para todos ---------- */

  function areaHtml() {
    var kind = active.kind;
    if (kind === "dormir") {
      return '<button type="button" class="mg-moon" data-mg="hold" ' +
        'aria-label="Mantén pulsada la luna y suelta en la zona verde">' +
        '<span class="mg-moon-ring"></span>' +
        '<span class="mg-moon-face">☾</span></button>';
    }
    if (kind === "pozo" || kind === "mercado2") {
      var isScale = kind === "mercado2";
      return '<button type="button" class="mg-bucket' +
        (isScale ? " mg-scale" : "") + '" data-mg="hold" ' +
        'aria-label="' + (isScale
          ? "Mantén para cargar la báscula y suelta en la zona verde"
          : "Mantén para llenar el cubo y suelta en la zona verde") + '">' +
        '<span class="mg-water' + (isScale ? " mg-load" : "") + '"></span>' +
        '<span class="mg-zone"></span>' +
        '<span class="mg-bucket-label">' +
        (isScale ? "Báscula" : "Cubo") + "</span></button>";
    }
    if (kind === "mercado" || kind === "plaza2") {
      return '<div class="mg-sequence" aria-hidden="true"></div>' +
        '<div class="mg-symbols' + (kind === "plaza2" ? " mg-flags" : "") +
        '">' + SYMBOLS.map(function (sym, i) {
          return '<button type="button" class="mg-symbol' +
            (kind === "plaza2" ? " mg-flag" : "") +
            '" data-mg="symbol" data-i="' + i + '" aria-label="' +
            (kind === "plaza2" ? "Banderín " : "Moneda ") + sym + '">' +
            sym + "</button>";
        }).join("") + "</div>";
    }
    if (kind === "iglesia") {
      return '<div class="mg-candles">' + [0, 1, 2, 3, 4].map(function (i) {
        return '<button type="button" class="mg-candle" data-mg="symbol" ' +
          'data-i="' + i + '" aria-label="Vela ' + (i + 1) + '">' +
          '<span class="mg-flame"></span><span class="mg-wax"></span></button>';
      }).join("") + "</div>";
    }
    if (isTap(kind)) {
      var sack = kind === "molino2";
      return '<div class="mg-lanterns' + (sack ? " mg-sacks" : "") + '">' +
        [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {
          return '<button type="button" class="mg-lantern' +
            (sack ? " mg-sack" : "") + '" data-mg="lantern" data-i="' + i +
            '" aria-label="' + (sack ? "Saco " : "Farol ") + (i + 1) + '">' +
            '<span class="mg-lantern-glass' +
            (sack ? " mg-sack-body" : "") + '"></span></button>';
        }).join("") + "</div>";
    }
    if (kind === "molino") {
      return '<div class="mg-wheel" data-mg="wheel" role="button" tabindex="0" ' +
        'aria-label="Arrastra en círculo para girar la rueda del molino">' +
        '<span class="mg-blades"><i></i><i></i><i></i><i></i></span>' +
        '<span class="mg-hub"></span></div>';
    }
    if (isTiming(kind)) {
      var label = kind === "caza" ? "¡Zarpazo!"
        : kind === "pozo2" ? "¡Tira de la polea!" : "¡Campanada!";
      var aria = kind === "caza"
        ? "Toca para dar el zarpazo en la zona roja"
        : kind === "pozo2" ? "Toca para tirar de la polea en la zona verde"
        : "Toca para hacer sonar la campana en la zona dorada";
      return '<button type="button" class="mg-hunt mg-timing-' + kind +
        '" data-mg="strike" aria-label="' + aria + '">' +
        '<span class="mg-hunt-track"><span class="mg-hunt-zone"></span>' +
        '<span class="mg-hunt-claw">✦</span></span>' +
        '<span class="mg-hunt-label">' + label + "</span></button>";
    }
    return "";
  }

  function buildDom(container) {
    container.innerHTML =
      '<div class="mg-head"><strong class="mg-title">' +
      esc(active.title) + "</strong>" +
      "</div>" +
      '<div class="mg-goal"><span class="mg-progress"></span></div>' +
      '<div class="mg-bar" aria-hidden="true"><i></i></div>' +
      '<div class="mg-area">' + areaHtml() + "</div>" +
      '<p class="mg-status" aria-live="polite"></p>' +
      '<div class="mg-foot"></div>' +
      '<div class="mg-paused" hidden>Partida en pausa</div>';
    active.container = container;
    active.els = {
      title: container.querySelector(".mg-title"),
      progress: container.querySelector(".mg-progress"),
      bar: container.querySelector(".mg-bar i"),
      status: container.querySelector(".mg-status"),
      foot: container.querySelector(".mg-foot"),
      paused: container.querySelector(".mg-paused"),
      area: container.querySelector(".mg-area")
    };
    bindPointer(container);
    paint();
  }

  function paintFoot() {
    var st = active.state, foot = active.els.foot;
    if (!foot) return;
    if (st.finished) {
      if (foot.dataset.mode !== "ready") {
        foot.dataset.mode = "ready";
        foot.innerHTML =
          '<p class="mg-result">' + esc(resultText()) + "</p>" +
          '<button type="button" class="btn btn-primary btn-big ' +
          'mg-ready" data-mg="ready">Tarea terminada</button>';
      }
    } else if (foot.dataset.mode !== "playing") {
      foot.dataset.mode = "playing";
      foot.innerHTML = '<p class="mg-hint">Completa el objetivo y ' +
        "aparecerá «Tarea terminada».</p>";
    }
  }

  function paint() {
    if (!active || !active.container || !active.container.isConnected)
      return;
    var st = active.state, kind = active.kind, els = active.els;
    if (els.title && els.title.textContent !== active.title)
      els.title.textContent = active.title;
    if (els.progress) els.progress.textContent = progressText();
    if (els.bar)
      els.bar.style.width =
        Math.round(clamp(st.progress / GOALS[kind], 0, 1) * 100) + "%";
    if (els.status) els.status.textContent = st.status;
    var paused = active.cb.isPaused && active.cb.isPaused();
    if (els.paused) els.paused.hidden = !paused;
    paintFoot();
    var q = function (sel) { return active.container.querySelector(sel); };
    var qa = function (sel) {
      return active.container.querySelectorAll(sel);
    };
    if (kind === "dormir") {
      var ring = q(".mg-moon-ring"), face = q(".mg-moon-face");
      if (ring) ring.style.background =
        "conic-gradient(var(--accent) 0deg " + (st.value * 360) + "deg, " +
        "transparent " + (st.value * 360) + "deg), " +
        "conic-gradient(var(--line) 0deg " + (st.zone[0] * 360) + "deg, " +
        "#8fd18f " + (st.zone[0] * 360) + "deg " + (st.zone[1] * 360) +
        "deg, var(--line) " + (st.zone[1] * 360) + "deg)";
      if (face) face.style.transform =
        "scale(" + (0.72 + st.value * 0.55).toFixed(3) + ")";
    } else if (kind === "pozo" || kind === "mercado2") {
      /* La báscula pinta igual que el cubo: carga y zona. */
      var water = q(".mg-water"), zone = q(".mg-zone");
      if (water) water.style.height = Math.round(st.value * 100) + "%";
      if (zone) {
        zone.style.bottom = Math.round(st.zone[0] * 100) + "%";
        zone.style.height =
          Math.round((st.zone[1] - st.zone[0]) * 100) + "%";
      }
    } else if (kind === "mercado" || kind === "plaza2") {
      var dotsBox = q(".mg-sequence");
      if (dotsBox && dotsBox.children.length !== st.sequence.length) {
        dotsBox.innerHTML = st.sequence.map(function () {
          return '<span class="mg-seq-dot">·</span>';
        }).join("");
      }
      qa(".mg-seq-dot").forEach(function (dot, i) {
        var shown = st.phase === "show" && i <= st.showIdx &&
          i < st.sequence.length;
        var doneInput = st.phase === "input" && i < st.inputIdx;
        dot.textContent = shown ? SYMBOLS[st.sequence[i]]
          : doneInput ? "✓" : "·";
        dot.classList.toggle("mg-seq-on",
          st.phase === "show" && i === st.showIdx);
      });
    } else if (kind === "iglesia") {
      /* Breve apagado entre pasos: si una vela se repite en la
         secuencia, se ve que son dos encendidos, no uno largo. */
      var stepSecs = Math.max(0.38, 0.62 - st.round * 0.04);
      var stepT = st.phaseT - st.showIdx * stepSecs;
      qa(".mg-candle").forEach(function (candle, i) {
        var lit = st.phase === "show" && st.showIdx >= 0 &&
          st.showIdx < st.sequence.length && stepT > 0.12 &&
          st.sequence[st.showIdx] === i;
        var doneInput = st.phase === "input" &&
          st.sequence.slice(0, st.inputIdx).indexOf(i) >= 0;
        candle.classList.toggle("mg-lit", lit || doneInput);
      });
    } else if (isTap(kind)) {
      qa(".mg-lantern").forEach(function (lantern, i) {
        lantern.classList.toggle("mg-lit", i === st.lit);
      });
    } else if (kind === "molino") {
      var blades = q(".mg-blades");
      if (blades) blades.style.transform =
        "rotate(" + st.angle.toFixed(1) + "deg)";
    } else if (isTiming(kind)) {
      var zoneEl = q(".mg-hunt-zone"), claw = q(".mg-hunt-claw");
      if (zoneEl) {
        zoneEl.style.left = (st.zone[0] * 100) + "%";
        zoneEl.style.width = ((st.zone[1] - st.zone[0]) * 100) + "%";
      }
      if (claw) claw.style.left = (st.pos * 100) + "%";
    }
  }

  function pointerAngle(event) {
    var wheel = active.container.querySelector(".mg-wheel");
    if (!wheel) return null;
    var rect = wheel.getBoundingClientRect();
    var x = event.clientX - (rect.left + rect.width / 2);
    var y = event.clientY - (rect.top + rect.height / 2);
    var radius = Math.sqrt(x * x + y * y);
    /* Cerca del centro el ángulo salta con cualquier temblor:
       ese trozo de arrastre no cuenta. */
    if (radius < rect.width * 0.16) return null;
    return Math.atan2(y, x) * 180 / Math.PI;
  }

  function endPointer(event) {
    if (!active) return;
    var st = active.state;
    if (st.pointerId != null && event && event.pointerId != null &&
        event.pointerId !== st.pointerId) return;
    var hadPointer = st.pointerId != null;
    st.pointerId = null;
    if (active.kind === "molino" &&
        (hadPointer || st.lastPointerAngle != null)) {
      /* Toque sin arrastre (también en el centro): un empujón de
         verdad, para quien no puede arrastrar en círculo. */
      if ((st.wheelMoved || 0) < 6 && !st.finished) {
        st.velocity = 520;
      }
      st.lastPointerAngle = null;
      paint();
      return;
    }
    releaseHold();
  }

  function bindPointer(container) {
    container.onpointerdown = function (event) {
      if (!active) return;
      var el = event.target.closest ? event.target.closest("[data-mg]") : null;
      if (!el) return;
      var action = el.dataset.mg;
      if (action === "ready") {
        event.preventDefault();
        reportReady();
        return;
      }
      if (active.state.finished) return;
      if (active.cb.isPaused && active.cb.isPaused()) return;
      if (active.state.pointerId != null) return; /* un dedo manda */
      event.preventDefault();
      active.state.pointerId = event.pointerId;
      try { el.setPointerCapture(event.pointerId); } catch (e) {}
      if (action === "hold") active.state.holding = true;
      else if (action === "symbol") tapSymbol(Number(el.dataset.i));
      else if (action === "lantern") tapLantern(Number(el.dataset.i));
      else if (action === "strike") strike();
      else if (action === "wheel") {
        active.state.lastPointerAngle = pointerAngle(event);
        active.state.wheelMoved = 0;
        active.state.velocity = 0;
        active.state.lastMoveAt = Date.now();
      }
      paint();
    };
    container.onpointermove = function (event) {
      if (!active || active.kind !== "molino" || active.state.finished)
        return;
      var st = active.state;
      if (st.pointerId != null && event.pointerId !== st.pointerId)
        return;
      if (st.lastPointerAngle == null) {
        st.lastPointerAngle = pointerAngle(event);
        return;
      }
      var angle = pointerAngle(event);
      if (angle == null) return;
      var delta = angle - st.lastPointerAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      st.lastPointerAngle = angle;
      st.angle += delta;
      st.total += delta;
      st.wheelMoved += Math.abs(delta);
      var now = Date.now();
      var dtMove = Math.max(16, now - (st.lastMoveAt || now)) / 1000;
      st.lastMoveAt = now;
      st.velocity = clamp(delta / dtMove, -720, 720);
      wheelProgress();
      paint();
    };
    container.onpointerup = endPointer;
    container.onpointercancel = endPointer;
    container.onkeydown = function (event) {
      if (!active) return;
      if (event.key !== " " && event.key !== "Enter") return;
      var el = event.target.closest ? event.target.closest("[data-mg]") : null;
      if (!el) return;
      event.preventDefault(); /* sin doble activación del botón */
      if (event.repeat) return;
      var action = el.dataset.mg;
      if (action === "ready") { reportReady(); return; }
      if (active.state.finished) return;
      if (active.cb.isPaused && active.cb.isPaused()) return;
      if (action === "hold") active.state.holding = true;
      else if (action === "symbol") tapSymbol(Number(el.dataset.i));
      else if (action === "lantern") tapLantern(Number(el.dataset.i));
      else if (action === "strike") strike();
      else if (action === "wheel") {
        active.state.velocity = 520;
      }
      paint();
    };
    container.onkeyup = function (event) {
      if (!active || event.key !== " ") return;
      var el = event.target.closest ? event.target.closest("[data-mg]") : null;
      if (!el) return;
      event.preventDefault();
      if (el.dataset.mg === "hold") releaseHold();
    };
    /* Soltar fuera del contenedor también suelta: si el dedo se
       sale de la luna o de la rueda, el juego no se queda pegado. */
    if (!globalBound && global.addEventListener) {
      globalBound = true;
      global.addEventListener("pointerup", endPointer, true);
      global.addEventListener("pointercancel", endPointer, true);
      global.addEventListener("blur", function () {
        if (!active) return;
        active.state.pointerId = null;
        active.state.lastPointerAngle = null;
        releaseHold();
      });
    }
  }

  function reportReady() {
    var st = active.state;
    if (!st.finished || st.reported) return;
    st.reported = true;
    var res = finalResult();
    if (active.cb.onReady) active.cb.onReady(res.success, res.score);
    paint();
  }

  function ensureTicker() {
    if (ticker) return;
    var last = Date.now();
    ticker = setInterval(function () {
      var now = Date.now();
      var dt = Math.min(0.12, (now - last) / 1000);
      last = now;
      if (!active) return;
      if (active.cb.isPaused && active.cb.isPaused()) { paint(); return; }
      if (!active.state.finished && active.cb.isCapReached &&
          active.cb.isCapReached()) finishAtCap();
      tickGame(dt);
    }, 50);
  }

  global.Lobo = global.Lobo || {};
  global.Lobo.minigames = {
    /* spec: {key, kind, title, difficulty?} (difficulty solo en la
       caza); cb: {onReady, isPaused, isCapReached}.
       Si la clave y el nodo son los mismos, el juego sigue donde
       iba sin reconstruir el DOM (un dedo apoyado no se pierde). */
    attach: function (container, spec, cb) {
      if (!container || !spec) return;
      if (!active || active.key !== spec.key) {
        active = {
          key: spec.key, kind: spec.kind, title: spec.title,
          difficulty: spec.difficulty || null,
          cb: cb || {}, state: newState(spec.kind, spec.difficulty),
          container: null, els: {}
        };
      } else {
        active.cb = cb || active.cb;
        active.title = spec.title;
        if (spec.difficulty) active.difficulty = spec.difficulty;
      }
      ensureTicker();
      if (active.container === container &&
          container.querySelector(".mg-head")) {
        if (active.cb.isCapReached && active.cb.isCapReached())
          finishAtCap();
        paint();
        return;
      }
      buildDom(container);
      if (active.cb.isCapReached && active.cb.isCapReached())
        finishAtCap();
    },
    detach: function () { active = null; },
    isActive: function () { return !!active; },
    /* Para la sonda de pruebas: estado y fin sin esperar. */
    debugState: function () {
      if (!active) return null;
      var st = active.state;
      return { kind: active.kind, progress: st.progress,
               goal: GOALS[active.kind], goalDone: st.goalDone,
               finished: st.finished,
               holding: st.holding, status: st.status,
               difficulty: active.kind === "caza"
                 ? huntParams(active.difficulty) : null,
               zoneWidth: st.zone ? st.zone[1] - st.zone[0] : null,
               speed: active.kind === "caza"
                 ? huntSpeed(st.hits || 0, active.difficulty) : null,
               hits: st.hits || 0, misses: st.misses || 0,
               result: finalResult() };
    },
    debugFinishAtCap: function () { if (active) finishAtCap(); }
  };
})(typeof window !== "undefined" ? window : globalThis);

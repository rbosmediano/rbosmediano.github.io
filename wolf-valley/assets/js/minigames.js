/* Wolf Valley — minijuegos nocturnos estilo Among Us.
   Todos ocupados a la vez y con la misma carcasa visual (camuflaje):
   dormir en casa es siempre el mismo minijuego tranquilo (respirar
   con la luna); cada lugar público tiene cuatro tareas y el motor
   evita repetir la de anoche a la misma persona; el lobo caza con
   un minijuego cuya dificultad
   depende de la situación (presa sola: zona ancha y garra lenta;
   testigos o estilo brutal: zona estrecha y garra rápida), según
   el modelo compartido de config.huntDifficulty.

   Cada minijuego tiene un objetivo claro completable en unos
   15-25 s (dormir incluido; la caza, al conseguirla o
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
    dormir: 7,
    plaza: 18, plaza2: 4, plaza3: 16, plaza4: 9,
    pozo: 8, pozo2: 10, pozo3: 16, pozo4: 4,
    mercado: 3, mercado2: 8, mercado3: 14, mercado4: 16,
    iglesia: 4, iglesia2: 10, iglesia3: 16, iglesia4: 7,
    molino: 12, molino2: 18, molino3: 14, molino4: 9,
    caza: 8
  };
  /* La misma tarea, pero del fantasma: objetivo claramente mayor
     (en torno a vez y media o más). Misma carcasa y mismo título
     que los vivos —camuflaje—, solo cambia cuánto hay que hacer.
     Sin dormir ni caza: el fantasma siempre ayuda en un lugar. */
  var GHOST_GOALS = {
    plaza: 30, plaza2: 6, plaza3: 26, plaza4: 15,
    pozo: 13, pozo2: 16, pozo3: 26, pozo4: 6,
    mercado: 5, mercado2: 13, mercado3: 22, mercado4: 26,
    iglesia: 6, iglesia2: 16, iglesia3: 26, iglesia4: 12,
    molino: 20, molino2: 30, molino3: 22, molino4: 15
  };
  function goalFor(kind, hard) {
    return hard && GHOST_GOALS[kind] ? GHOST_GOALS[kind] : GOALS[kind];
  }
  var GOAL_LABEL = {
    dormir: "Respiraciones",
    plaza: "Faroles", plaza2: "Rondas", plaza3: "Montones",
    plaza4: "Farolillos",
    pozo: "Cubos", pozo2: "Tirones", pozo3: "Gotas", pozo4: "Rondas",
    mercado: "Rondas", mercado2: "Pesadas", mercado3: "Podridas",
    mercado4: "Cajas",
    iglesia: "Rondas", iglesia2: "Campanadas", iglesia3: "Vidrieras",
    iglesia4: "Brasas",
    molino: "Vueltas", molino2: "Sacos", molino3: "Piedras",
    molino4: "Ajustes", caza: "Zarpazos"
  };
  var DONE_TEXT = {
    dormir: "Duermes en paz.",
    plaza: "Plaza iluminada.", plaza2: "Banderines colgados.",
    plaza3: "Plaza barrida.", plaza4: "Farolillos colgados.",
    pozo: "Cubos llenos.", pozo2: "Cubo arriba.",
    pozo3: "Gotas recogidas.", pozo4: "Cuerda atada.",
    mercado: "Monedas ordenadas.", mercado2: "Mercancía pesada.",
    mercado3: "Manzanas apartadas.", mercado4: "Cajas cargadas.",
    iglesia: "Velas encendidas.", iglesia2: "Campanas al vuelo.",
    iglesia3: "Vidrieras limpias.", iglesia4: "Incensario listo.",
    molino: "Grano molido.", molino2: "Sacos guardados.",
    molino3: "Grano limpio.", molino4: "Muela ajustada.",
    caza: "La garra acierta: caza conseguida."
  };
  /* Una instrucción corta por minijuego; el objetivo ya se ve en
     la barra de progreso. */
  var INSTRUCTION = {
    dormir: "Mantén la luna y suelta en la zona verde.",
    plaza: "Toca el farol que se enciende.",
    plaza2: "Memoriza el orden de los banderines.",
    plaza3: "Toca el montón de hojas que brilla.",
    plaza4: "Toca cuando el farolillo pase por la zona dorada.",
    pozo: "Mantén para llenar el cubo y suelta en la zona verde.",
    pozo2: "Toca para tirar de la polea en la zona verde.",
    pozo3: "Toca la gota que brilla.",
    pozo4: "Memoriza el orden de los nudos.",
    mercado: "Memoriza el orden de las monedas.",
    mercado2: "Mantén para cargar la báscula y suelta en la zona verde.",
    mercado3: "Toca la manzana podrida.",
    mercado4: "Toca la caja que brilla.",
    iglesia: "Mira qué velas se encienden.",
    iglesia2: "Toca para hacer sonar la campana en la zona dorada.",
    iglesia3: "Toca la vidriera que brilla.",
    iglesia4: "Mantén para avivar las brasas y suelta en la zona verde.",
    molino: "Arrastra en círculo para girar la rueda.",
    molino2: "Toca el saco que brilla.",
    molino3: "Toca la piedra entre el grano.",
    molino4: "Toca cuando la muela pase por la zona verde.",
    caza: "Toca para dar el zarpazo en la zona roja."
  };

  function isSequence(kind) {
    return ["mercado", "iglesia", "plaza2", "pozo4"].indexOf(kind) >= 0;
  }
  function isHold(kind) {
    return ["dormir", "pozo", "mercado2", "iglesia4"].indexOf(kind) >= 0;
  }
  function isTiming(kind) {
    return ["caza", "pozo2", "iglesia2", "plaza4", "molino4"]
      .indexOf(kind) >= 0;
  }
  function isTap(kind) {
    return ["plaza", "plaza3", "pozo3", "mercado4", "iglesia3", "molino2"]
      .indexOf(kind) >= 0;
  }
  function isChoice(kind) {
    return kind === "mercado3" || kind === "molino3";
  }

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
      t: 0, status: INSTRUCTION[kind] || "Completa tu tarea.",
      progress: 0, goalDone: false, finished: false, reported: false,
      holding: false, pointerId: null, result: null, misses: 0
    };
    if (kind === "caza" && huntParams(difficulty).phrase)
      st.status = huntParams(difficulty).phrase;
    if (isHold(kind)) {
      st.value = 0; st.zone = holdZone(kind, 0);
    } else if (isSequence(kind)) {
      st.round = 0; st.phase = "show"; st.phaseT = 0;
      st.showIdx = -1; st.inputIdx = 0;
      st.sequence = makeSequence(kind, 0);
    } else if (isTap(kind)) {
      st.lit = -1; st.lastLit = -1; st.litLeft = 0; st.spawnLeft = 0.25;
    } else if (isChoice(kind)) {
      st.choiceTarget = Math.floor(Math.random() * 6);
      st.choiceWait = 0;
    } else if (kind === "molino") {
      st.angle = 0; st.total = 0; st.velocity = 0;
      st.lastPointerAngle = null; st.wheelMoved = 0;
      st.lastTurns = 0;
    } else if (isTiming(kind)) {
      st.hits = 0; st.pos = 0; st.dir = 1;
      st.zone = timingZone(kind, 0, difficulty); st.pauseLeft = 0;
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
    if (!st.goalDone && st.progress >= goalFor(kind, active.hard)) {
      st.goalDone = true;
      if (kind === "caza" && !st.result)
        st.result = { success: true, score: 1 };
      finishGame(DONE_TEXT[kind]);
    }
  }

  function progressText() {
    var st = active.state, kind = active.kind;
    var base = GOAL_LABEL[kind] + " " +
      Math.min(st.progress, goalFor(kind, active.hard)) + "/" +
      goalFor(kind, active.hard);
    if (kind === "caza" && !st.result)
      base += " · fallos " + st.misses + "/4";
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
    var ratio = clamp(st.progress / goalFor(kind, active.hard), 0, 1);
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
    finishGame(resultText());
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
            : kind === "iglesia4"
              ? Math.max(1.8, 3.0 - st.progress * 0.1)
              : Math.max(1.9, 3.1 - st.progress * 0.1);
        st.value = clamp(st.value + dt / fillSeconds, 0, 1);
        if (st.value >= 1) {
          st.holding = false; st.value = 0;
          st.status = kind === "dormir"
            ? "Demasiado aire. Suelta antes, en la zona verde."
            : kind === "pozo"
              ? "¡Se desborda! Suelta en la zona verde."
              : kind === "iglesia4"
                ? "Demasiado humo. Suelta en la zona verde."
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
                : kind === "pozo4"
                  ? "Ahora ata los nudos en ese orden."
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
          st.status = "Se te escapó. Toca el siguiente que brille.";
        }
      }
    } else if (isChoice(kind)) {
      if (st.choiceWait > 0) {
        st.choiceWait -= dt;
        if (st.choiceWait <= 0) {
          var nextChoice = Math.floor(Math.random() * 6);
          if (nextChoice === st.lastChoice)
            nextChoice = (nextChoice + 1 + Math.floor(Math.random() * 5)) % 6;
          st.choiceTarget = nextChoice;
          st.status = INSTRUCTION[kind];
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
          : kind === "pozo2" || kind === "molino4"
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
    st.status = "Memoriza el orden.";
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
        ? "¡En el centro! Otra vez."
        : kind === "dormir" ? "Bien. Otra respiración con la luna."
          : kind === "pozo" ? "Cubo lleno. Otro más."
          : kind === "iglesia4" ? "Brasa justa. Otra más."
          : "Peso justo. Otra pesada.";
      st.zone = holdZone(kind, st.progress);
    } else {
      st.status = kind === "dormir"
        ? "Suelta dentro de la zona verde."
        : kind === "pozo" ? "Se derrama. Suelta en la zona verde."
        : kind === "iglesia4" ? "Humo flojo. Suelta en la zona verde."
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
        st.status = "Memoriza el orden.";
        st.phase = "between"; st.phaseT = 0;
      } else {
        st.status = "Bien… sigue.";
      }
    } else {
      st.phase = "between"; st.phaseT = 0;
      st.status = "Ese no era. Otra vez…";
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
      if (!st.finished) st.status = "Bien.";
    } else {
      st.misses += 1;
      st.status = "Toca el que brilla.";
    }
    paint();
  }

  function tapChoice(index) {
    var st = active.state, kind = active.kind;
    if (st.finished || st.choiceWait > 0 || st.choiceTarget < 0) return;
    if (index === st.choiceTarget) {
      st.lastChoice = st.choiceTarget;
      st.choiceTarget = -1;
      st.choiceWait = 0.65;
      bumpProgress();
      if (!st.finished)
        st.status = kind === "mercado3"
          ? "Podrida fuera. Busca la siguiente."
          : "Piedra fuera. Busca la siguiente.";
    } else {
      st.misses += 1;
      st.status = kind === "mercado3"
        ? "Esa manzana está buena. Busca la podrida."
        : "Eso es grano. Busca la piedra.";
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
      st.status = "Girando…";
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
    if (kind === "pozo" || kind === "mercado2" || kind === "iglesia4") {
      var skin = kind === "mercado2" ? " mg-scale"
        : kind === "iglesia4" ? " mg-incense" : "";
      var label = kind === "mercado2" ? "Báscula"
        : kind === "iglesia4" ? "Incensario" : "Cubo";
      return '<button type="button" class="mg-bucket' + skin +
        '" data-mg="hold" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg-water' +
        (kind === "mercado2" ? " mg-load" : "") + '"></span>' +
        '<span class="mg-zone"></span>' +
        '<span class="mg-bucket-label">' + label + "</span></button>";
    }
    if (kind === "mercado" || kind === "plaza2" || kind === "pozo4") {
      var seqSkin = kind === "plaza2" ? " mg-flags"
        : kind === "pozo4" ? " mg-knots" : "";
      var seqName = kind === "plaza2" ? "Banderín "
        : kind === "pozo4" ? "Nudo " : "Moneda ";
      return '<div class="mg-sequence" aria-hidden="true"></div>' +
        '<div class="mg-symbols' + seqSkin + '">' +
        SYMBOLS.map(function (sym, i) {
          return '<button type="button" class="mg-symbol' +
            (kind === "plaza2" ? " mg-flag" : "") +
            '" data-mg="symbol" data-i="' + i + '" aria-label="' +
            seqName + sym + '">' + sym + "</button>";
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
      var tapSkin = {
        plaza: ["", "Farol"], plaza3: [" mg-leaves", "Montón"],
        pozo3: [" mg-drops", "Gota"], mercado4: [" mg-crates", "Caja"],
        iglesia3: [" mg-panes", "Vidriera"], molino2: [" mg-sacks", "Saco"]
      }[kind];
      return '<div class="mg-lanterns' + tapSkin[0] + '">' +
        [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {
          return '<button type="button" class="mg-lantern" ' +
            'data-mg="lantern" data-i="' + i + '" aria-label="' +
            tapSkin[1] + " " + (i + 1) + '">' +
            '<span class="mg-lantern-glass"></span></button>';
        }).join("") + "</div>";
    }
    if (isChoice(kind)) {
      var choiceName = kind === "mercado3" ? "Manzana" : "Grano";
      return '<div class="mg-choices mg-choices-' + kind + '">' +
        [0, 1, 2, 3, 4, 5].map(function (i) {
          return '<button type="button" class="mg-choice" ' +
            'data-mg="choice" data-i="' + i + '" aria-label="' +
            choiceName + " " + (i + 1) + '"><span></span></button>';
        }).join("") + "</div>";
    }
    if (kind === "molino") {
      return '<div class="mg-wheel" data-mg="wheel" role="button" tabindex="0" ' +
        'aria-label="Arrastra en círculo para girar la rueda del molino">' +
        '<span class="mg-blades"><i></i><i></i><i></i><i></i></span>' +
        '<span class="mg-hub"></span></div>';
    }
    if (isTiming(kind)) {
      var label = {
        caza: "¡Zarpazo!", pozo2: "¡Tira de la polea!",
        iglesia2: "¡Campanada!", plaza4: "¡Cuelga el farolillo!",
        molino4: "¡Ajusta la muela!"
      }[kind];
      return '<button type="button" class="mg-hunt mg-timing-' + kind +
        '" data-mg="strike" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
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
          '<button type="button" class="btn btn-primary btn-big ' +
          'mg-ready" data-mg="ready">Tarea terminada</button>';
      }
    } else if (foot.dataset.mode !== "playing") {
      foot.dataset.mode = "playing";
      foot.innerHTML = ""; /* hueco reservado, sin texto */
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
        Math.round(clamp(st.progress / goalFor(kind, active.hard), 0, 1) * 100) + "%";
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
    } else if (kind === "pozo" || kind === "mercado2" ||
               kind === "iglesia4") {
      /* Cubo, báscula e incensario pintan igual: carga y zona. */
      var water = q(".mg-water"), zone = q(".mg-zone");
      if (water) water.style.height = Math.round(st.value * 100) + "%";
      if (zone) {
        zone.style.bottom = Math.round(st.zone[0] * 100) + "%";
        zone.style.height =
          Math.round((st.zone[1] - st.zone[0]) * 100) + "%";
      }
    } else if (kind === "mercado" || kind === "plaza2" ||
               kind === "pozo4") {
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
    } else if (isChoice(kind)) {
      qa(".mg-choice").forEach(function (choice, i) {
        var odd = i === st.choiceTarget;
        choice.classList.toggle("mg-choice-odd", odd);
        choice.classList.toggle("mg-choice-wait", st.choiceWait > 0);
        var glyph = choice.querySelector("span");
        if (glyph) glyph.textContent = kind === "mercado3"
          ? (odd ? "✕" : "●") : (odd ? "■" : "✦");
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
      else if (action === "choice") tapChoice(Number(el.dataset.i));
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
      else if (action === "choice") tapChoice(Number(el.dataset.i));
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
    /* spec: {key, kind, title, difficulty?, hard?} (difficulty solo
       en la caza; hard = tarea difícil del fantasma, mismo juego
       con objetivo mayor); cb: {onReady, isPaused, isCapReached}.
       Si la clave y el nodo son los mismos, el juego sigue donde
       iba sin reconstruir el DOM (un dedo apoyado no se pierde). */
    attach: function (container, spec, cb) {
      if (!container || !spec) return;
      if (!active || active.key !== spec.key) {
        active = {
          key: spec.key, kind: spec.kind, title: spec.title,
          hard: !!spec.hard,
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
               hard: !!active.hard,
               goal: goalFor(active.kind, active.hard),
               goalDone: st.goalDone,
               finished: st.finished,
               holding: st.holding, status: st.status,
               difficulty: active.kind === "caza"
                 ? huntParams(active.difficulty) : null,
               zoneWidth: st.zone ? st.zone[1] - st.zone[0] : null,
               speed: active.kind === "caza"
                 ? huntSpeed(st.hits || 0, active.difficulty) : null,
               hits: st.hits || 0, misses: st.misses || 0,
               lit: st.lit == null ? -1 : st.lit,
               choiceTarget: st.choiceTarget == null ? -1 : st.choiceTarget,
               choiceWait: st.choiceWait || 0,
               phase: st.phase || null,
               sequence: st.sequence ? st.sequence.slice() : null,
               inputIdx: st.inputIdx || 0,
               value: st.value == null ? null : st.value,
               zone: st.zone ? st.zone.slice() : null,
               pos: st.pos == null ? null : st.pos,
               pauseLeft: st.pauseLeft || 0,
               result: finalResult() };
    },
    debugFinishAtCap: function () { if (active) finishAtCap(); },
    /* Objetivos vivos/fantasma, para tests de equilibrio. */
    goals: GOALS, ghostGoals: GHOST_GOALS, goalFor: goalFor
  };
})(typeof window !== "undefined" ? window : globalThis);

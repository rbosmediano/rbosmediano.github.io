/* Wolf Valley — minijuegos nocturnos (rediseño v0.16.0).
   Todos ocupados a la vez y con la misma carcasa visual
   (camuflaje): título, objetivo, barra, escenario del mismo
   tamaño, frase corta y pie reservado para «Tarea terminada».
   Desde fuera, dormir, tarea, caza y fantasma se ven igual de
   ocupados.

   Diez mecánicas distintas, cada una usada exactamente dos
   veces entre los 20 minijuegos de lugar (4 por lugar, sin
   repetir mecánica dentro del mismo lugar):
     aguja     parar la aguja en la zona buena
     memoria   repetir una secuencia corta
     ordenar   arrastrar y ordenar de menor a mayor
     atrapar   acertar un objetivo en movimiento
     ritmo     tocar al ritmo de los pulsos
     distinto  encontrar el que no encaja
     equilibrio mantener el marcador en la zona central
     deslizar  deslizar en la dirección indicada
     camino    seguir el camino con el dedo
     pareja    elegir rápido la pareja correcta
   Dormir sigue calmado (respirar con la luna) y la caza sigue
   tensa (aguja rápida y estrecha según la situación, modelo
   compartido de config.huntDifficulty).

   Dificultad pareja: cada minijuego de vivo está calibrado
   para completarse en unos 15-25 s jugando normal (objetivo
   pensado para ~18-20 s sin fallos; cada fallo cuesta 0,5-2 s
   de pausa, repetición o espera, pero nunca bloquea ni quita
   progreso). La tarea del fantasma es la misma mecánica con
   el objetivo multiplicado por ~1,5. Los bots completan con
   la misma probabilidad sea cual sea el minijuego (bots.js).

   Al llegar al objetivo el juego se congela y aparece enseguida
   el botón grande «Tarea terminada»; al tocarlo avisa con
   onReady(success, score 0..1). Sin puntos. Si llega el tope
   de seguridad del anfitrión (cb.isCapReached) sin completar,
   la tarea se da por terminada tal como está y el mismo botón
   aparece igual.

   El estado vive aquí y sobrevive a los re-renderizados de
   ui.js: si la clave es la misma y el nodo es el mismo, no se
   reconstruye nada (ni se pierde un dedo apoyado). La pausa
   del anfitrión congela también el minijuego. Sin reglas de
   partida. */
(function (global) {
  "use strict";

  var active = null; /* {key, kind, mech, title, hard, cb, container, els, state} */
  var ticker = null;
  var globalBound = false;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rnd(lo, hi) { return lo + Math.random() * (hi - lo); }
  function irnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = irnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* Qué mecánica juega cada minijuego. Cada lugar mezcla cuatro
     mecánicas distintas y cada mecánica aparece dos veces. */
  var MECHANIC = {
    dormir: "dormir", caza: "caza",
    plaza: "atrapar", plaza2: "ordenar", plaza3: "deslizar",
    plaza4: "aguja",
    pozo: "equilibrio", pozo2: "ritmo", pozo3: "atrapar",
    pozo4: "camino",
    mercado: "memoria", mercado2: "pareja", mercado3: "distinto",
    mercado4: "deslizar",
    iglesia: "memoria", iglesia2: "ritmo", iglesia3: "pareja",
    iglesia4: "equilibrio",
    molino: "camino", molino2: "ordenar", molino3: "distinto",
    molino4: "aguja"
  };

  /* Objetivo de cada minijuego de vivo, calibrado por mecánica
     para ~18-20 s sin fallos jugando normal:
       aguja 12 aciertos (~1,5 s por pasada y toque)
       memoria 4 rondas de 4-6 (ver + repetir ≈ 4,5-5 s/ronda)
       ordenar 4 rondas de 5 piezas (~4,5 s por ronda)
       atrapar 14 toques (~1,3 s de apuntar y tocar)
       ritmo 12 pulsos a 1,5 s = 18 s clavados
       distinto 10 hallazgos en rejilla de 9 (~1,8 s de buscar)
       equilibrio 14 s dentro de la zona (~18 s con salidas)
       deslizar 14 gestos (~1,3 s de mirar y deslizar)
       camino 5 caminos de 7-8 puntos (~3,6 s por camino)
       pareja 11 elecciones (~1,6 s de comparar y tocar)
     Dormir: 6 respiraciones tranquilas (~16-18 s). */
  var GOALS = {
    dormir: 6, caza: 8,
    plaza: 14, plaza2: 4, plaza3: 14, plaza4: 12,
    pozo: 14, pozo2: 12, pozo3: 14, pozo4: 5,
    mercado: 4, mercado2: 11, mercado3: 10, mercado4: 14,
    iglesia: 4, iglesia2: 12, iglesia3: 11, iglesia4: 14,
    molino: 5, molino2: 4, molino3: 10, molino4: 12
  };
  /* La misma tarea, pero del fantasma: objetivo ~1,5 veces el
     de los vivos, igual de parejo entre lugares. Misma carcasa
     y mismo título —camuflaje—, solo cambia cuánto hay que
     hacer. Sin dormir ni caza: el fantasma juega en un lugar. */
  var GHOST_GOALS = {
    plaza: 21, plaza2: 6, plaza3: 21, plaza4: 18,
    pozo: 21, pozo2: 18, pozo3: 21, pozo4: 7,
    mercado: 5, mercado2: 16, mercado3: 15, mercado4: 21,
    iglesia: 5, iglesia2: 18, iglesia3: 16, iglesia4: 21,
    molino: 7, molino2: 6, molino3: 15, molino4: 18
  };
  function goalFor(kind, hard) {
    return hard && GHOST_GOALS[kind] ? GHOST_GOALS[kind] : GOALS[kind];
  }
  var GOAL_LABEL = {
    dormir: "Respiraciones", caza: "Zarpazos",
    plaza: "Luces", plaza2: "Rondas", plaza3: "Barridos",
    plaza4: "Farolillos",
    pozo: "Equilibrio", pozo2: "Tirones", pozo3: "Gotas",
    pozo4: "Caminos",
    mercado: "Rondas", mercado2: "Pesas", mercado3: "Podridas",
    mercado4: "Cajas",
    iglesia: "Rondas", iglesia2: "Campanadas", iglesia3: "Vidrieras",
    iglesia4: "Equilibrio",
    molino: "Caminos", molino2: "Rondas", molino3: "Piedras",
    molino4: "Ajustes"
  };
  var DONE_TEXT = {
    dormir: "Duermes en paz.", caza: "La garra acierta: caza conseguida.",
    plaza: "Plaza iluminada.", plaza2: "Banderines en orden.",
    plaza3: "Plaza barrida.", plaza4: "Farolillos colgados.",
    pozo: "Cubo en equilibrio.", pozo2: "Cubo arriba.",
    pozo3: "Gotas recogidas.", pozo4: "Cuerda atada.",
    mercado: "Monedas en orden.", mercado2: "Mercancía pesada.",
    mercado3: "Manzanas apartadas.", mercado4: "Cajas empujadas.",
    iglesia: "Velas encendidas.", iglesia2: "Campanas al vuelo.",
    iglesia3: "Vidrieras emparejadas.", iglesia4: "Incensario listo.",
    molino: "Rueda en marcha.", molino2: "Sacos en orden.",
    molino3: "Grano limpio.", molino4: "Muela ajustada."
  };
  /* Una instrucción corta por minijuego; el objetivo ya se ve
     en la barra de progreso. */
  var INSTRUCTION = {
    dormir: "Mantén la luna y suelta en la zona verde.",
    caza: "Toca para dar el zarpazo en la zona roja.",
    plaza: "Toca la luz que se mueve.",
    plaza2: "Ordena los banderines de menor a mayor.",
    plaza3: "Desliza hacia donde apunta la flecha.",
    plaza4: "Para la aguja en la zona dorada.",
    pozo: "Mantén el cubo en la zona verde.",
    pozo2: "Tira cuando el anillo toque el círculo.",
    pozo3: "Toca la gota que se mueve.",
    pozo4: "Sigue la cuerda con el dedo.",
    mercado: "Memoriza el orden de las monedas.",
    mercado2: "Toca la pesa igual a la de arriba.",
    mercado3: "Toca la manzana que no encaja.",
    mercado4: "Empuja la caja hacia donde apunta la flecha.",
    iglesia: "Mira qué velas se encienden.",
    iglesia2: "Toca la campana cuando el anillo se cierre.",
    iglesia3: "Toca la vidriera igual a la de arriba.",
    iglesia4: "Mantén el incensario en la zona verde.",
    molino: "Sigue la rueda con el dedo.",
    molino2: "Ordena los sacos de menor a mayor.",
    molino3: "Toca la piedra entre el grano.",
    molino4: "Para la aguja en la zona verde."
  };
  var SYMBOLS = ["●", "▲", "■", "◆", "✦", "☾"];
  var PANE_SHAPES = ["●", "▲", "■", "◆"];
  var PANE_COLORS = ["#e0655a", "#7aa8e8", "#8fd18f", "#eec25e", "#b79ced"];
  var WEIGHTS = [2, 3, 5, 8, 10, 12];
  var DIRS = ["up", "right", "down", "left"];
  var DIR_ARROW = { up: "↑", right: "→", down: "↓", left: "←" };

  /* Dificultad de la caza que trae la interfaz (solo lobo):
     ancho de zona y velocidad base según testigos y estilo.
     Sin datos, nivel normal. La rampa dentro de la caza es
     suave: la zona se estrecha un poco y la garra acelera un
     poco con cada acierto, sin borrar la ventaja de cazar a
     una presa sola. */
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

  function ratio() {
    var g = goalFor(active.kind, active.hard);
    return g ? clamp(active.state.progress / g, 0, 1) : 0;
  }
  function needleZone() {
    var kind = active.kind, width;
    if (kind === "caza") {
      var base = huntParams(active.difficulty).zoneWidth;
      width = Math.max(base * 0.58, base - active.state.progress * 0.009);
    } else {
      width = 0.25 - 0.07 * ratio();
    }
    var center = rnd(0.2, 0.8);
    var start = clamp(center - width / 2, 0.02, 0.98 - width);
    return [start, start + width];
  }
  function holdZone(done) {
    var width = Math.max(0.19, 0.27 - done * 0.012);
    var start = rnd(0.46, 0.86 - width);
    return [start, start + width];
  }
  function seqLength(round) {
    var lens = active.hard ? [5, 6, 6, 7, 7] : [4, 5, 5, 6];
    return lens[Math.min(round, lens.length - 1)];
  }
  function makeSequence(round) {
    var max = active.kind === "iglesia" ? 5 : SYMBOLS.length;
    var seq = [], len = seqLength(round);
    for (var i = 0; i < len; i++) seq.push(irnd(max));
    return seq;
  }
  function makeSortRound() {
    var order = shuffle([1, 2, 3, 4, 5]);
    if (order.join() === "1,2,3,4,5") order = [2, 1, 3, 5, 4];
    return order;
  }
  function makeOddRound() {
    return { odd: irnd(9), variant: irnd(3), seed: irnd(100000) };
  }
  function makePairRound() {
    var kind = active.kind, options, correct;
    if (kind === "mercado2") {
      var target = WEIGHTS[irnd(WEIGHTS.length)];
      var pool = shuffle(WEIGHTS.filter(function (w) { return w !== target; }));
      options = shuffle([target, pool[0], pool[1], pool[2]]);
      correct = options.indexOf(target);
      return { target: target, options: options, correct: correct };
    }
    var shape = irnd(PANE_SHAPES.length), color = irnd(PANE_COLORS.length);
    var otherShape = (shape + 1 + irnd(PANE_SHAPES.length - 1)) % PANE_SHAPES.length;
    var otherColor = (color + 1 + irnd(PANE_COLORS.length - 1)) % PANE_COLORS.length;
    var combos = [
      { shape: shape, color: color },
      { shape: shape, color: otherColor },
      { shape: otherShape, color: color },
      { shape: otherShape, color: otherColor }
    ];
    options = shuffle(combos);
    correct = options.findIndex(function (o) {
      return o.shape === shape && o.color === color;
    });
    return { target: { shape: shape, color: color },
             options: options, correct: correct };
  }
  function makePath() {
    var pts = [], i;
    if (active.kind === "molino") {
      /* Ocho puntos alrededor de la rueda, en el sentido de
         las agujas del reloj desde arriba. */
      for (i = 0; i < 8; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 4;
        pts.push({ x: 50 + 36 * Math.cos(a), y: 50 + 38 * Math.sin(a) });
      }
      return pts;
    }
    /* Cuerda del pozo: camino serpenteante de siete nudos. */
    var x = rnd(14, 30), y = rnd(16, 84);
    for (i = 0; i < 7; i++) {
      pts.push({ x: x, y: y });
      x += rnd(10, 14);
      y = clamp(y + rnd(-42, 42), 12, 88);
    }
    pts[6].x = Math.min(pts[6].x, 90);
    return pts;
  }
  function nextDir(prev) {
    var d;
    do { d = DIRS[irnd(4)]; } while (d === prev);
    return d;
  }

  function newState(kind, difficulty) {
    var mech = MECHANIC[kind] || "aguja";
    var st = {
      t: 0, status: INSTRUCTION[kind] || "Completa tu tarea.",
      progress: 0, goalDone: false, finished: false, reported: false,
      pointerId: null, result: null, misses: 0,
      feedback: null, feedbackIndex: null, feedbackUntil: 0,
      lockUntil: 0, pauseLeft: 0, sig: "", bursts: []
    };
    if (kind === "caza" && huntParams(difficulty).phrase)
      st.status = huntParams(difficulty).phrase;
    if (mech === "dormir") {
      st.value = 0; st.holding = false; st.zone = holdZone(0);
      st.releaseValue = null; st.releaseUntil = 0;
    } else if (mech === "aguja" || mech === "caza") {
      st.pos = 0; st.dir = 1; st.zone = null; /* se crea al adjuntar */
      st.pendingZone = null; st.strikePos = null;
    } else if (mech === "memoria") {
      st.round = 0; st.phase = "show"; st.phaseT = 0;
      st.showIdx = -1; st.inputIdx = 0; st.sequence = null;
    } else if (mech === "ordenar") {
      st.order = makeSortRound(); st.selected = -1;
      st.dragSlot = -1; st.dragDx = 0; st.dragMoved = false;
      st.phase = "play";
    } else if (mech === "atrapar") {
      st.tx = rnd(20, 80); st.ty = rnd(22, 78);
      var a = rnd(0, Math.PI * 2);
      st.tvx = Math.cos(a); st.tvy = Math.sin(a);
    } else if (mech === "ritmo") {
      st.beat = 1.5; st.nextBeatAt = 1.5; st.judgedBeat = 0;
    } else if (mech === "distinto") {
      st.oddRound = makeOddRound();
    } else if (mech === "equilibrio") {
      st.bpos = 0; st.bvel = 0; st.gust = 0; st.gustLeft = 0;
      st.input = 0; st.inZone = 0; st.wasIn = true;
    } else if (mech === "deslizar") {
      st.prompt = nextDir(null); st.flyDir = null;
      st.swipeStart = null; st.awaitRelease = false;
    } else if (mech === "camino") {
      st.points = makePath(); st.nextIdx = 0; st.tracing = false;
    } else if (mech === "pareja") {
      st.pair = makePairRound();
    }
    return st;
  }
  /* La zona de la aguja y la secuencia necesitan `active` ya
     creado (objetivo y dificultad): se siembran al adjuntar. */
  function seedState() {
    var st = active.state;
    if ((active.mech === "aguja" || active.mech === "caza") && !st.zone)
      st.zone = needleZone();
    if (active.mech === "memoria" && !st.sequence)
      st.sequence = makeSequence(0);
  }

  /* Termina el minijuego: el juego se congela y aparece el
     botón grande «Tarea terminada» en el pie (paintFoot). */
  function finishGame(status) {
    var st = active.state;
    if (st.finished) return;
    st.finished = true;
    st.holding = false;
    st.pointerId = null;
    st.tracing = false;
    if (status) st.status = status;
    paint();
  }
  /* Feedback inmediato en la pieza tocada y en la frase corta:
     verde si aciertas, rojo si fallas, dorado si es perfecto. */
  function setFeedback(kind, index, seconds) {
    var st = active.state;
    st.feedback = kind;
    st.feedbackIndex = index == null ? null : index;
    st.feedbackUntil = st.t + (seconds || 0.55);
  }
  function burst(x, y, cls) {
    if (!active.els.burstLayer) return;
    var layer = active.els.burstLayer;
    for (var i = 0; i < 7; i++) {
      var s = document.createElement("span");
      s.className = "mg2-spark " + (cls || "");
      var a = (i / 7) * Math.PI * 2 + rnd(-0.3, 0.3);
      var d = rnd(26, 48);
      s.style.left = x + "%"; s.style.top = y + "%";
      s.style.setProperty("--dx", (Math.cos(a) * d).toFixed(0) + "px");
      s.style.setProperty("--dy", (Math.sin(a) * d).toFixed(0) + "px");
      layer.appendChild(s);
      active.state.bursts.push({ el: s, until: active.state.t + 0.62 });
    }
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
     refleja cuánto objetivo se hizo si llegó el tope. */
  function finalResult() {
    var st = active.state, kind = active.kind;
    if (kind === "caza") {
      if (st.result) return st.result;
      return { success: false,
               score: clamp(st.progress / GOALS.caza * 0.7, 0, 0.7) };
    }
    var r = clamp(st.progress / goalFor(kind, active.hard), 0, 1);
    return { success: st.goalDone,
             score: st.goalDone ? 1 : clamp(r, 0, 0.99) };
  }
  function resultText() {
    var res = finalResult();
    if (active.kind === "caza")
      return res.success ? "Caza conseguida"
        : "La presa escapó y quedan pistas";
    if (active.kind === "dormir")
      return res.success ? "Duermes en paz" : "Sueño ligero";
    return res.success ? "Tarea hecha" : "Tarea a medias: no suma";
  }
  function finishAtCap() { finishGame(resultText()); }
  function locked() { return active.state.t < active.state.lockUntil; }

  /* ---------- Lógica por mecánica (dt en segundos) ---------- */

  function tickGame(dt) {
    var st = active.state, mech = active.mech;
    if (st.finished) return;
    st.t += dt;
    if (st.feedback && st.t > st.feedbackUntil) {
      st.feedback = null; st.feedbackIndex = null;
    }
    if (st.bursts.length) {
      st.bursts = st.bursts.filter(function (b) {
        if (st.t > b.until) { b.el.remove(); return false; }
        return true;
      });
    }
    if (mech === "dormir") {
      if (st.releaseValue != null && st.t > st.releaseUntil)
        st.releaseValue = null;
      if (st.holding) {
        st.value = clamp(st.value + dt / 3.8, 0, 1);
        if (st.value >= 1) {
          st.holding = false;
          st.releaseValue = 1; st.releaseUntil = st.t + 0.9;
          setFeedback("bad", null, 0.8);
          st.value = 0; st.misses += 1;
          st.status = "Demasiado aire. Suelta antes, en la zona verde.";
        }
      }
    } else if (mech === "aguja" || mech === "caza") {
      if (st.pauseLeft > 0) {
        st.pauseLeft -= dt;
        if (st.pauseLeft <= 0 && st.pendingZone) {
          st.zone = st.pendingZone;
          st.pendingZone = null; st.strikePos = null;
        }
      } else {
        var speed = mech === "caza"
          ? Math.min(huntParams(active.difficulty).speed + 0.3,
                     huntParams(active.difficulty).speed +
                       st.progress * 0.045)
          : 0.58 + 0.28 * ratio();
        st.pos += st.dir * speed * dt;
        if (st.pos > 1) { st.pos = 2 - st.pos; st.dir = -1; }
        if (st.pos < 0) { st.pos = -st.pos; st.dir = 1; }
      }
    } else if (mech === "memoria") {
      st.phaseT += dt;
      if (st.phase === "between") {
        if (st.phaseT >= 0.55) startSequenceRound();
      } else if (st.phase === "show") {
        var step = 0.5;
        var idx = Math.floor(st.phaseT / step);
        if (idx !== st.showIdx) {
          st.showIdx = idx;
          if (idx >= st.sequence.length) {
            st.phase = "input"; st.inputIdx = 0; st.phaseT = 0;
            st.status = active.kind === "mercado"
              ? "Ahora toca las monedas en ese orden."
              : "Ahora enciende las velas en ese orden.";
          }
        }
      }
    } else if (mech === "ordenar") {
      if (st.phase === "between") {
        st.pauseLeft -= dt;
        if (st.pauseLeft <= 0) {
          st.order = makeSortRound();
          st.selected = -1; st.phase = "play";
          st.status = INSTRUCTION[active.kind];
        }
      }
    } else if (mech === "atrapar") {
      var sp = 27 + 14 * ratio(); /* % del escenario por segundo */
      st.tx += st.tvx * sp * dt;
      st.ty += st.tvy * sp * dt * 1.25;
      if (st.tx < 9) { st.tx = 9; st.tvx = Math.abs(st.tvx); }
      if (st.tx > 91) { st.tx = 91; st.tvx = -Math.abs(st.tvx); }
      if (st.ty < 12) { st.ty = 12; st.tvy = Math.abs(st.tvy); }
      if (st.ty > 88) { st.ty = 88; st.tvy = -Math.abs(st.tvy); }
    } else if (mech === "ritmo") {
      /* Pulso cada 1,5 s: si pasa sin tocar, se escapa y el
         siguiente llega igual; fallar cuesta un pulso. */
      if (st.t > st.nextBeatAt + 0.3 && st.judgedBeat < st.nextBeatAt) {
        st.judgedBeat = st.nextBeatAt;
        st.misses += 1;
        setFeedback("bad", null, 0.55);
        st.status = "Se te escapó el pulso. Al siguiente.";
      }
      if (st.t > st.nextBeatAt + 0.3) st.nextBeatAt += st.beat;
    } else if (mech === "equilibrio") {
      st.gustLeft -= dt;
      if (st.gustLeft <= 0) {
        st.gustLeft = rnd(0.9, 1.5);
        st.gust = rnd(-1.15, 1.15);
      }
      var accel = st.gust + st.bpos * 0.55 + st.input * 2.9;
      st.bvel = clamp((st.bvel + accel * dt) * Math.pow(0.35, dt),
                      -1.5, 1.5);
      st.bpos += st.bvel * dt;
      if (st.bpos > 1) { st.bpos = 1; st.bvel *= -0.35; }
      if (st.bpos < -1) { st.bpos = -1; st.bvel *= -0.35; }
      var inside = Math.abs(st.bpos) <= 0.34;
      if (inside) {
        st.inZone += dt;
        var whole = Math.floor(st.inZone);
        while (st.progress < whole && !st.finished) bumpProgress();
        if (!st.wasIn) st.status = "Ahí, en la zona verde.";
      } else if (st.wasIn) {
        st.status = st.bpos > 0 ? "Se va a la derecha…" : "Se va a la izquierda…";
      }
      st.wasIn = inside;
    } else if (mech === "deslizar" || mech === "camino") {
      if (st.phase === "between") {
        st.pauseLeft -= dt;
        if (st.pauseLeft <= 0) {
          st.phase = "play"; st.flyDir = null;
          if (mech === "camino") {
            st.points = makePath(); st.nextIdx = 0;
          }
          st.status = INSTRUCTION[active.kind];
        }
      }
    }
    paint();
  }

  function startSequenceRound() {
    var st = active.state;
    if (st.repeatSequence) {
      st.sequence = st.repeatSequence;
      st.repeatSequence = null;
    } else {
      st.sequence = makeSequence(st.round);
    }
    st.phase = "show"; st.phaseT = 0; st.showIdx = -1; st.inputIdx = 0;
    st.status = "Memoriza el orden.";
  }

  /* --- Dormir --- */
  function releaseHold() {
    var st = active.state;
    if (!st.holding || st.finished || active.mech !== "dormir") return;
    st.holding = false;
    st.releaseValue = st.value;
    st.releaseUntil = st.t + 0.9;
    if (st.value >= st.zone[0] && st.value <= st.zone[1]) {
      var center = (st.zone[0] + st.zone[1]) / 2;
      var perfect = Math.abs(st.value - center) <= (st.zone[1] - st.zone[0]) / 4;
      setFeedback(perfect ? "perfect" : "good", null, 0.8);
      bumpProgress();
      if (st.finished) { paint(); return; }
      st.status = perfect ? "Respiración perfecta. Otra más."
        : "Bien. Otra respiración con la luna.";
      st.zone = holdZone(st.progress);
    } else {
      setFeedback("bad", null, 0.8);
      st.misses += 1;
      st.status = "Suelta dentro de la zona verde.";
    }
    st.value = 0;
    paint();
  }

  /* --- Aguja y caza --- */
  function strike() {
    var st = active.state, mech = active.mech;
    if (st.finished || st.pauseLeft > 0) return;
    st.strikePos = st.pos;
    if (st.pos >= st.zone[0] && st.pos <= st.zone[1]) {
      var center = (st.zone[0] + st.zone[1]) / 2;
      var perfect = Math.abs(st.pos - center) <= (st.zone[1] - st.zone[0]) / 4;
      setFeedback(perfect ? "perfect" : "good", null, 0.55);
      burst(st.pos * 100, 42, perfect ? "mg2-spark-perfect" : "");
      bumpProgress();
      if (st.finished) { paint(); return; }
      st.status = perfect ? "¡En el centro! Otra vez."
        : mech === "caza" ? "¡Acierta! La presa se revuelve… otra vez."
        : "¡Bien! Otra vez en la zona.";
      st.pendingZone = needleZone();
      st.pauseLeft = 0.32;
    } else {
      setFeedback("bad", null, 0.55);
      st.misses += 1;
      if (mech === "caza" && st.misses >= 4) {
        st.result = { success: false,
                      score: clamp(st.progress / GOALS.caza * 0.7, 0, 0.7) };
        finishGame("La presa escapa y quedan pistas.");
        paint();
        return;
      }
      st.status = mech === "caza"
        ? "¡Falla! Te quedan " + (4 - st.misses) + " fallos."
        : "Fuera de la zona. Otra vez.";
      st.pendingZone = needleZone();
      st.pauseLeft = 0.5;
    }
    paint();
  }

  /* --- Memoria --- */
  function tapSymbol(index) {
    var st = active.state;
    if (st.finished || st.phase !== "input") return;
    if (index === st.sequence[st.inputIdx]) {
      setFeedback("good", index, 0.45);
      st.inputIdx += 1;
      if (st.inputIdx >= st.sequence.length) {
        st.round += 1;
        burst(50, 45, "");
        bumpProgress();
        if (st.finished) { paint(); return; }
        st.status = "¡Ese era el orden! Memoriza el siguiente.";
        st.phase = "between"; st.phaseT = 0;
      } else {
        st.status = "Bien… sigue.";
      }
    } else {
      setFeedback("bad", index, 0.7);
      st.misses += 1;
      st.phase = "between"; st.phaseT = 0;
      st.status = "Ese no era. Te lo enseño otra vez…";
      st.repeatSequence = st.sequence;
    }
    paint();
  }

  /* --- Ordenar --- */
  function sortSwap(a, b) {
    var st = active.state;
    if (a === b || st.phase !== "play") return;
    var t = st.order[a]; st.order[a] = st.order[b]; st.order[b] = t;
    st.selected = -1;
    if (st.order.join() === "1,2,3,4,5") {
      setFeedback("good", null, 0.6);
      burst(50, 45, "");
      bumpProgress();
      if (st.finished) { paint(); return; }
      st.status = "¡En orden! Otra ronda.";
      st.phase = "between"; st.pauseLeft = 0.65;
    } else {
      st.status = "De menor a mayor, de izquierda a derecha.";
    }
    paint();
  }

  /* --- Atrapar --- */
  function tapTarget() {
    var st = active.state;
    if (st.finished || locked()) return;
    setFeedback("good", null, 0.45);
    burst(st.tx, st.ty, "");
    bumpProgress();
    if (st.finished) { paint(); return; }
    st.status = active.kind === "plaza" ? "¡Luz atrapada! Otra."
      : "¡Gota recogida! Otra.";
    var nx, ny, tries = 0;
    do {
      nx = rnd(14, 86); ny = rnd(16, 84); tries += 1;
    } while (tries < 8 && Math.abs(nx - st.tx) + Math.abs(ny - st.ty) < 45);
    st.tx = nx; st.ty = ny;
    var a = rnd(0, Math.PI * 2);
    st.tvx = Math.cos(a); st.tvy = Math.sin(a);
    paint();
  }
  function missTarget() {
    var st = active.state;
    if (st.finished || locked()) return;
    setFeedback("bad", null, 0.5);
    st.misses += 1;
    st.lockUntil = st.t + 0.45;
    st.status = "¡Por poco! Apunta bien.";
    paint();
  }

  /* --- Ritmo --- */
  function tapRhythm() {
    var st = active.state;
    if (st.finished || locked()) return;
    var candidates = [st.nextBeatAt, st.nextBeatAt - st.beat];
    var best = null, bestAbs = 99;
    candidates.forEach(function (b) {
      var d = Math.abs(st.t - b);
      if (d < bestAbs) { bestAbs = d; best = b; }
    });
    if (bestAbs <= 0.3 && st.judgedBeat >= best) {
      return; /* ese pulso ya se tocó: no es un fallo */
    }
    if (bestAbs <= 0.3 && st.judgedBeat < best) {
      st.judgedBeat = best;
      var perfect = bestAbs <= 0.13;
      setFeedback(perfect ? "perfect" : "good", null, 0.5);
      burst(50, 46, perfect ? "mg2-spark-perfect" : "");
      bumpProgress();
      if (st.finished) { paint(); return; }
      st.status = perfect ? "¡Al pulso exacto!" : "Bien, a ritmo.";
    } else {
      setFeedback("bad", null, 0.5);
      st.misses += 1;
      st.lockUntil = st.t + 0.35;
      st.status = "Fuera de ritmo. Espera a que el anillo se cierre.";
    }
    paint();
  }

  /* --- Distinto y pareja (elección en rejilla) --- */
  function tapChoice(index) {
    var st = active.state, mech = active.mech;
    if (st.finished || locked()) return;
    var correct = mech === "distinto"
      ? index === st.oddRound.odd : index === st.pair.correct;
    if (correct) {
      setFeedback("good", index, 0.5);
      burst(50, 45, "");
      bumpProgress();
      if (st.finished) { paint(); return; }
      st.lockUntil = st.t + 0.25;
      st.status = mech === "distinto"
        ? (active.kind === "mercado3" ? "Podrida fuera. Busca la siguiente."
                                      : "Piedra fuera. Busca la siguiente.")
        : "¡Esa es la pareja! Otra.";
      if (mech === "distinto") st.oddRound = makeOddRound();
      else st.pair = makePairRound();
    } else {
      setFeedback("bad", index, 0.55);
      st.misses += 1;
      st.lockUntil = st.t + 0.5;
      st.status = mech === "distinto"
        ? (active.kind === "mercado3" ? "Esa está buena. Busca la que no encaja."
                                      : "Eso es grano. Busca la piedra.")
        : "Esa no es. Compara bien.";
    }
    paint();
  }

  /* --- Deslizar --- */
  function judgeSwipe(dir) {
    var st = active.state;
    if (st.finished || locked() || st.phase === "between") return;
    if (dir === st.prompt) {
      setFeedback("good", null, 0.45);
      st.flyDir = dir;
      bumpProgress();
      if (st.finished) { paint(); return; }
      st.status = "¡Bien! Siguiente flecha.";
      st.prompt = nextDir(st.prompt);
      st.phase = "between"; st.pauseLeft = 0.3;
    } else {
      setFeedback("bad", null, 0.55);
      st.misses += 1;
      st.lockUntil = st.t + 0.5;
      st.status = "Hacia " + DIR_ARROW[st.prompt] + ", no hacia " +
        DIR_ARROW[dir] + ".";
    }
    paint();
  }

  /* --- Camino --- */
  function traceAt(clientX, clientY) {
    var st = active.state;
    if (st.finished || st.phase === "between") return;
    var stage = active.els.stage;
    if (!stage) return;
    var rect = stage.getBoundingClientRect();
    var x = (clientX - rect.left) / rect.width * 100;
    var y = (clientY - rect.top) / rect.height * 100;
    var p = st.points[st.nextIdx];
    if (!p) return;
    var dx = (x - p.x) / 100 * rect.width;
    var dy = (y - p.y) / 100 * rect.height;
    if (Math.sqrt(dx * dx + dy * dy) <= 48) {
      burst(p.x, p.y, "");
      st.nextIdx += 1;
      if (st.nextIdx >= st.points.length) {
        setFeedback("good", null, 0.6);
        bumpProgress();
        if (st.finished) { paint(); return; }
        st.status = "¡Camino completo! Otro.";
        st.phase = "between"; st.pauseLeft = 0.55;
      } else {
        st.status = "Sigue el camino…";
      }
      paint();
    }
  }

  /* ---------- DOM: misma carcasa para todos ---------- */

  function stageHtml() {
    var kind = active.kind, mech = active.mech;
    if (mech === "dormir") {
      return '<button type="button" class="mg-moon" data-mg="hold" ' +
        'aria-label="Mantén pulsada la luna y suelta en la zona verde">' +
        '<span class="mg-moon-ring"></span>' +
        '<span class="mg-release-marker" hidden></span>' +
        '<span class="mg-moon-face">☾</span></button>';
    }
    if (mech === "aguja" || mech === "caza") {
      var label = mech === "caza" ? "¡Zarpazo!"
        : kind === "plaza4" ? "¡Cuelga el farolillo!" : "¡Ajusta la muela!";
      return '<button type="button" class="mg2-needle mg2-needle-' + kind +
        '" data-mg="strike" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg2-track"><span class="mg2-zone"></span>' +
        '<span class="mg2-needle-pin">' +
        (mech === "caza" ? "✦" : "▼") + "</span></span>" +
        '<span class="mg2-needle-label">' + label + "</span></button>";
    }
    if (mech === "memoria" && kind === "iglesia") {
      return '<div class="mg-candles">' + [0, 1, 2, 3, 4].map(function (i) {
        return '<button type="button" class="mg-candle" data-mg="symbol" ' +
          'data-i="' + i + '" aria-label="Vela ' + (i + 1) + '">' +
          '<span class="mg-flame"></span><span class="mg-wax"></span></button>';
      }).join("") + "</div>";
    }
    if (mech === "memoria") {
      return '<div class="mg-sequence" aria-hidden="true"></div>' +
        '<div class="mg-symbols">' +
        SYMBOLS.map(function (sym, i) {
          return '<button type="button" class="mg-symbol" ' +
            'data-mg="symbol" data-i="' + i + '" aria-label="Moneda ' +
            sym + '">' + sym + "</button>";
        }).join("") + "</div>";
    }
    if (mech === "ordenar") {
      return '<div class="mg2-sort" role="group" aria-label="' +
        esc(INSTRUCTION[kind]) + '"></div>' +
        '<div class="mg2-sort-base" aria-hidden="true">' +
        "<i></i><i></i><i></i><i></i><i></i></div>";
    }
    if (mech === "atrapar") {
      return '<div class="mg2-arena" data-mg="arena">' +
        '<button type="button" class="mg2-target mg2-target-' + kind +
        '" data-mg="target" aria-label="' + esc(INSTRUCTION[kind]) +
        '"><span></span></button></div>';
    }
    if (mech === "ritmo") {
      return '<button type="button" class="mg2-rhythm mg2-rhythm-' + kind +
        '" data-mg="rhythm" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg2-ring"></span>' +
        '<span class="mg2-rhythm-core">' +
        (kind === "iglesia2"
          ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 1 6 6c0 4 1.2 5.6 2.4 7H3.6C4.8 14.6 6 13 6 9a6 6 0 0 1 6-6Z"/><circle cx="12" cy="19.4" r="1.9"/></svg>'
          : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14l-1.6 10.2a2 2 0 0 1-2 1.8H8.6a2 2 0 0 1-2-1.8L5 9Z"/><path d="M5 9a7 5.4 0 0 1 14 0" fill="none"/></svg>') +
        "</span></button>";
    }
    if (mech === "distinto") {
      return '<div class="mg2-grid9" role="group" aria-label="' +
        esc(INSTRUCTION[kind]) + '"></div>';
    }
    if (mech === "equilibrio") {
      return '<div class="mg2-balance">' +
        '<div class="mg2-balance-track"><span class="mg2-balance-zone">' +
        '</span><span class="mg2-balance-marker mg2-marker-' + kind +
        '"><span></span></span></div>' +
        '<div class="mg2-balance-btns">' +
        '<button type="button" data-mg="push" data-dir="-1" ' +
        'aria-label="Empujar a la izquierda">←</button>' +
        '<button type="button" data-mg="push" data-dir="1" ' +
        'aria-label="Empujar a la derecha">→</button>' +
        "</div></div>";
    }
    if (mech === "deslizar") {
      return '<div class="mg2-swipe mg2-swipe-' + kind +
        '" data-mg="swipe" role="button" tabindex="0" aria-label="' +
        esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg2-swipe-arrow"></span>' +
        '<span class="mg2-swipe-item"><span></span></span></div>';
    }
    if (mech === "camino") {
      return '<div class="mg2-path mg2-path-' + kind +
        '" data-mg="path" role="button" tabindex="0" aria-label="' +
        esc(INSTRUCTION[kind]) + '">' +
        '<svg class="mg2-path-svg" viewBox="0 0 100 100" ' +
        'preserveAspectRatio="none" aria-hidden="true">' +
        '<polyline class="mg2-path-line" fill="none" points=""/>' +
        '<polyline class="mg2-path-done" fill="none" points=""/></svg>' +
        '<div class="mg2-path-dots"></div></div>';
    }
    if (mech === "pareja") {
      return '<div class="mg2-pair">' +
        '<div class="mg2-pair-target" aria-hidden="true"></div>' +
        '<div class="mg2-pair-options" role="group" aria-label="' +
        esc(INSTRUCTION[kind]) + '"></div></div>';
    }
    return "";
  }

  function buildDom(container) {
    container.innerHTML =
      '<div class="mg-head"><strong class="mg-title">' +
      esc(active.title) + "</strong></div>" +
      '<div class="mg-goal"><span class="mg-progress"></span></div>' +
      '<div class="mg-bar" aria-hidden="true"><i></i></div>' +
      '<div class="mg-area"><div class="mg2-stage">' + stageHtml() +
      '<div class="mg2-bursts" aria-hidden="true"></div></div></div>' +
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
      stage: container.querySelector(".mg2-stage"),
      burstLayer: container.querySelector(".mg2-bursts")
    };
    active.state.sig = "";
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

  function paintFeedback(el, index) {
    if (!el) return;
    var st = active.state;
    var on = !!st.feedback &&
      (index == null || st.feedbackIndex === index);
    el.classList.toggle("mg-feedback-good", on && st.feedback === "good");
    el.classList.toggle("mg-feedback-bad", on && st.feedback === "bad");
    el.classList.toggle("mg-feedback-perfect",
      on && st.feedback === "perfect");
    el.classList.toggle("mg2-shake", on && st.feedback === "bad");
    el.classList.toggle("mg2-pop",
      on && (st.feedback === "good" || st.feedback === "perfect"));
  }

  function sortItemHtml(size, slot) {
    var kind = active.kind;
    var h = 34 + size * 13; /* 47..99 px */
    var inner = kind === "plaza2"
      ? '<span class="mg2-flag" style="height:' + h + 'px"></span>'
      : '<span class="mg2-sack" style="height:' + h + 'px;width:' +
        (30 + size * 7) + 'px"></span>';
    return '<button type="button" class="mg2-sort-item" data-mg="sort" ' +
      'data-i="' + slot + '" aria-label="Pieza de tamaño ' + size +
      '">' + inner + "</button>";
  }
  function oddCellHtml(i) {
    var kind = active.kind, st = active.state;
    var odd = i === st.oddRound.odd, v = st.oddRound.variant;
    var cls = "mg2-odd-cell" + (odd ? " mg2-odd-is mg2-odd-v" + v : "");
    var glyph = kind === "mercado3"
      ? '<span class="mg2-apple"><i></i></span>'
      : '<span class="mg2-grain"><i></i></span>';
    return '<button type="button" class="' + cls + '" data-mg="choice" ' +
      'data-i="' + i + '" aria-label="' +
      (kind === "mercado3" ? "Manzana " : "Grano ") + (i + 1) + '">' +
      glyph + "</button>";
  }
  function pairOptionHtml(opt, i) {
    if (active.kind === "mercado2") {
      return '<button type="button" class="mg2-pair-opt mg2-weight" ' +
        'data-mg="choice" data-i="' + i + '" aria-label="Pesa de ' +
        opt + ' kilos"><span>' + opt + "</span><small>kg</small></button>";
    }
    return '<button type="button" class="mg2-pair-opt mg2-pane" ' +
      'data-mg="choice" data-i="' + i + '" aria-label="Vidriera ' +
      (i + 1) + '"><span style="color:' + PANE_COLORS[opt.color] +
      '">' + PANE_SHAPES[opt.shape] + "</span></button>";
  }

  function paint() {
    if (!active || !active.container || !active.container.isConnected)
      return;
    var st = active.state, kind = active.kind, mech = active.mech;
    var els = active.els;
    if (els.title && els.title.textContent !== active.title)
      els.title.textContent = active.title;
    if (els.progress) els.progress.textContent = progressText();
    if (els.bar)
      els.bar.style.width =
        Math.round(clamp(st.progress / goalFor(kind, active.hard), 0, 1) * 100) + "%";
    if (els.status) {
      els.status.textContent = st.status;
      els.status.classList.toggle("mg-status-good", st.feedback === "good");
      els.status.classList.toggle("mg-status-bad", st.feedback === "bad");
      els.status.classList.toggle("mg-status-perfect",
        st.feedback === "perfect");
    }
    var paused = active.cb.isPaused && active.cb.isPaused();
    if (els.paused) els.paused.hidden = !paused;
    paintFoot();
    var q = function (sel) { return active.container.querySelector(sel); };
    var qa = function (sel) { return active.container.querySelectorAll(sel); };

    if (mech === "dormir") {
      var ring = q(".mg-moon-ring"), face = q(".mg-moon-face");
      if (ring) ring.style.background =
        "conic-gradient(var(--accent) 0deg " + (st.value * 360) + "deg, " +
        "transparent " + (st.value * 360) + "deg), " +
        "conic-gradient(var(--line) 0deg " + (st.zone[0] * 360) + "deg, " +
        "#8fd18f " + (st.zone[0] * 360) + "deg " + (st.zone[1] * 360) +
        "deg, var(--line) " + (st.zone[1] * 360) + "deg)";
      if (face) face.style.transform =
        "scale(" + (0.72 + st.value * 0.55).toFixed(3) + ")";
      paintFeedback(q(".mg-moon"), null);
      var marker = q(".mg-release-marker");
      if (marker) {
        marker.hidden = st.releaseValue == null;
        if (st.releaseValue != null)
          marker.style.setProperty("--release-angle",
            (st.releaseValue * 360) + "deg");
      }
    } else if (mech === "aguja" || mech === "caza") {
      var zoneEl = q(".mg2-zone"), pin = q(".mg2-needle-pin");
      if (zoneEl && st.zone) {
        zoneEl.style.left = (st.zone[0] * 100) + "%";
        zoneEl.style.width = ((st.zone[1] - st.zone[0]) * 100) + "%";
      }
      if (pin) {
        pin.style.left =
          ((st.strikePos == null ? st.pos : st.strikePos) * 100) + "%";
        paintFeedback(pin, null);
      }
      paintFeedback(q(".mg2-needle"), null);
    } else if (mech === "memoria" && kind === "iglesia") {
      var stepT = st.phaseT - st.showIdx * 0.5;
      qa(".mg-candle").forEach(function (candle, i) {
        var lit = st.phase === "show" && st.showIdx >= 0 &&
          st.showIdx < st.sequence.length && stepT > 0.09 &&
          st.sequence[st.showIdx] === i;
        var doneInput = st.phase === "input" &&
          st.sequence.slice(0, st.inputIdx).indexOf(i) >= 0;
        candle.classList.toggle("mg-lit", lit || doneInput);
        paintFeedback(candle, i);
      });
    } else if (mech === "memoria") {
      var dotsBox = q(".mg-sequence");
      if (dotsBox && dotsBox.children.length !== st.sequence.length) {
        dotsBox.innerHTML = st.sequence.map(function () {
          return '<span class="mg-seq-dot">·</span>';
        }).join("");
      }
      qa(".mg-seq-dot").forEach(function (dot, i) {
        var shown = st.phase === "show" && i <= st.showIdx &&
          i < st.sequence.length;
        var doneIn = st.phase === "input" && i < st.inputIdx;
        dot.textContent = shown ? SYMBOLS[st.sequence[i]]
          : doneIn ? "✓" : "·";
        dot.classList.toggle("mg-seq-on",
          st.phase === "show" && i === st.showIdx);
      });
      qa(".mg-symbol").forEach(function (symbol, i) {
        paintFeedback(symbol, i);
      });
    } else if (mech === "ordenar") {
      var sig = "sort" + st.order.join() + st.phase;
      var box = q(".mg2-sort");
      if (box && st.sig !== sig) {
        st.sig = sig;
        box.innerHTML = st.order.map(sortItemHtml).join("");
      }
      qa(".mg2-sort-item").forEach(function (item, i) {
        item.classList.toggle("mg2-selected", i === st.selected);
        item.classList.toggle("mg2-dragging", i === st.dragSlot);
        item.style.transform = i === st.dragSlot
          ? "translate(" + st.dragDx + "px,-8px) scale(1.06)" : "";
        item.style.zIndex = i === st.dragSlot ? "3" : "";
        if (st.phase === "between") paintFeedback(item, null);
      });
    } else if (mech === "atrapar") {
      var target = q(".mg2-target");
      if (target) {
        target.style.left = st.tx + "%";
        target.style.top = st.ty + "%";
        target.classList.toggle("mg2-dim", locked());
        paintFeedback(target, null);
      }
    } else if (mech === "ritmo") {
      var ringEl = q(".mg2-ring");
      if (ringEl) {
        var until = st.nextBeatAt - st.t;
        var p = clamp(1 - until / st.beat, 0, 1);
        var scale = 1.9 - 0.9 * p;
        ringEl.style.transform =
          "translate(-50%,-50%) scale(" + scale.toFixed(3) + ")";
        ringEl.classList.toggle("mg2-ring-close", Math.abs(until) <= 0.3);
      }
      paintFeedback(q(".mg2-rhythm"), null);
    } else if (mech === "distinto") {
      var sig2 = "odd" + st.oddRound.seed + "-" + st.oddRound.odd +
        "-" + st.oddRound.variant;
      var grid = q(".mg2-grid9");
      if (grid && st.sig !== sig2) {
        st.sig = sig2;
        grid.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(oddCellHtml).join("");
      }
      qa(".mg2-odd-cell").forEach(function (cell, i) {
        paintFeedback(cell, i);
      });
    } else if (mech === "equilibrio") {
      var bmarker = q(".mg2-balance-marker");
      if (bmarker) {
        bmarker.style.left = ((st.bpos + 1) / 2 * 100) + "%";
        bmarker.style.transform = "translate(-50%,-50%) rotate(" +
          clamp(st.bvel * 14, -22, 22).toFixed(1) + "deg)";
        bmarker.classList.toggle("mg2-in-zone", Math.abs(st.bpos) <= 0.34);
      }
      qa("[data-mg='push']").forEach(function (btn) {
        btn.classList.toggle("mg2-pushing",
          st.input === Number(btn.dataset.dir));
      });
    } else if (mech === "deslizar") {
      var arrow = q(".mg2-swipe-arrow"), item = q(".mg2-swipe-item");
      if (arrow) arrow.textContent = DIR_ARROW[st.prompt];
      if (item) {
        item.className = "mg2-swipe-item" +
          (st.flyDir ? " mg2-fly-" + st.flyDir : "");
        paintFeedback(item, null);
      }
      paintFeedback(q(".mg2-swipe"), null);
    } else if (mech === "camino") {
      var sig3 = "path" + st.points.map(function (p) {
        return p.x.toFixed(0) + "," + p.y.toFixed(0);
      }).join(";");
      var dots = q(".mg2-path-dots");
      if (dots && st.sig !== sig3) {
        st.sig = sig3;
        dots.innerHTML = st.points.map(function (p, i) {
          return '<span class="mg2-path-dot" style="left:' + p.x +
            "%;top:" + p.y + '%" data-i="' + i + '"></span>';
        }).join("");
        var line = q(".mg2-path-line");
        if (line) line.setAttribute("points", st.points.map(function (p) {
          return p.x + "," + p.y;
        }).join(" "));
      }
      var doneLine = q(".mg2-path-done");
      if (doneLine) doneLine.setAttribute("points",
        st.points.slice(0, Math.max(0, st.nextIdx)).map(function (p) {
          return p.x + "," + p.y;
        }).join(" "));
      qa(".mg2-path-dot").forEach(function (dot, i) {
        dot.classList.toggle("mg2-dot-done", i < st.nextIdx);
        dot.classList.toggle("mg2-dot-next", i === st.nextIdx &&
          st.phase !== "between");
      });
    } else if (mech === "pareja") {
      var sig4 = "pair" + JSON.stringify(st.pair);
      var opts = q(".mg2-pair-options"), tgt = q(".mg2-pair-target");
      if (opts && st.sig !== sig4) {
        st.sig = sig4;
        opts.innerHTML = st.pair.options.map(pairOptionHtml).join("");
        if (tgt) {
          tgt.innerHTML = kind === "mercado2"
            ? '<span class="mg2-weight-big">' + st.pair.target +
              "<small>kg</small></span>"
            : '<span class="mg2-pane-big" style="color:' +
              PANE_COLORS[st.pair.target.color] + '">' +
              PANE_SHAPES[st.pair.target.shape] + "</span>";
        }
      }
      qa(".mg2-pair-opt").forEach(function (opt, i) {
        paintFeedback(opt, i);
      });
    }
  }

  /* ---------- Entrada: un dedo manda ---------- */

  function endPointer(event) {
    if (!active) return;
    var st = active.state;
    if (st.pointerId != null && event && event.pointerId != null &&
        event.pointerId !== st.pointerId) return;
    st.pointerId = null;
    if (active.mech === "dormir") { releaseHold(); return; }
    if (active.mech === "equilibrio") { st.input = 0; paint(); return; }
    if (active.mech === "camino") { st.tracing = false; return; }
    if (active.mech === "deslizar") {
      st.swipeStart = null; st.awaitRelease = false; return;
    }
    if (active.mech === "ordenar" && st.dragSlot >= 0) {
      var slot = st.dragSlot, moved = st.dragMoved, dx = st.dragDx;
      st.dragSlot = -1; st.dragDx = 0; st.dragMoved = false;
      if (st.finished || st.phase !== "play") { paint(); return; }
      if (!moved) {
        /* Toque sin arrastrar: elegir pieza y tocar otra para
           intercambiar (también vale con teclado). */
        if (st.selected < 0) st.selected = slot;
        else if (st.selected === slot) st.selected = -1;
        else { sortSwap(st.selected, slot); return; }
        paint();
        return;
      }
      var box = active.container.querySelector(".mg2-sort");
      var slotW = box ? box.getBoundingClientRect().width / 5 : 60;
      var target = clamp(slot + Math.round(dx / slotW), 0, 4);
      if (target !== slot) sortSwap(slot, target);
      else paint();
    }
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
      var st = active.state;
      st.pointerId = event.pointerId;
      try { el.setPointerCapture(event.pointerId); } catch (e) {}
      if (action === "hold") st.holding = true;
      else if (action === "strike") strike();
      else if (action === "symbol") tapSymbol(Number(el.dataset.i));
      else if (action === "choice") tapChoice(Number(el.dataset.i));
      else if (action === "target") tapTarget();
      else if (action === "arena") missTarget();
      else if (action === "rhythm") tapRhythm();
      else if (action === "push") st.input = Number(el.dataset.dir);
      else if (action === "sort") {
        st.dragSlot = Number(el.dataset.i);
        st.dragStartX = event.clientX;
        st.dragDx = 0; st.dragMoved = false;
      } else if (action === "swipe") {
        st.swipeStart = { x: event.clientX, y: event.clientY };
        st.awaitRelease = false;
      } else if (action === "path") {
        st.tracing = true;
        traceAt(event.clientX, event.clientY);
      }
      paint();
    };
    container.onpointermove = function (event) {
      if (!active || active.state.finished) return;
      var st = active.state;
      if (st.pointerId == null || event.pointerId !== st.pointerId) return;
      if (active.mech === "ordenar" && st.dragSlot >= 0) {
        st.dragDx = event.clientX - st.dragStartX;
        if (Math.abs(st.dragDx) > 9) st.dragMoved = true;
        paint();
      } else if (active.mech === "deslizar" && st.swipeStart &&
                 !st.awaitRelease) {
        var dx = event.clientX - st.swipeStart.x;
        var dy = event.clientY - st.swipeStart.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) >= 42) {
          var dir = Math.abs(dx) > Math.abs(dy)
            ? (dx > 0 ? "right" : "left")
            : (dy > 0 ? "down" : "up");
          st.awaitRelease = true;
          judgeSwipe(dir);
        }
      } else if (active.mech === "camino" && st.tracing) {
        traceAt(event.clientX, event.clientY);
      }
    };
    container.onpointerup = endPointer;
    container.onpointercancel = endPointer;
    container.onkeydown = function (event) {
      if (!active) return;
      var st = active.state;
      var arrows = { ArrowUp: "up", ArrowRight: "right",
                     ArrowDown: "down", ArrowLeft: "left" };
      if (arrows[event.key] && !st.finished &&
          !(active.cb.isPaused && active.cb.isPaused())) {
        if (active.mech === "deslizar") {
          event.preventDefault();
          if (!event.repeat) judgeSwipe(arrows[event.key]);
          return;
        }
        if (active.mech === "equilibrio" &&
            (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault();
          st.input = event.key === "ArrowLeft" ? -1 : 1;
          paint();
          return;
        }
      }
      if (event.key !== " " && event.key !== "Enter") return;
      var el = event.target.closest ? event.target.closest("[data-mg]") : null;
      if (!el) return;
      event.preventDefault(); /* sin doble activación del botón */
      if (event.repeat) return;
      var action = el.dataset.mg;
      if (action === "ready") { reportReady(); return; }
      if (st.finished) return;
      if (active.cb.isPaused && active.cb.isPaused()) return;
      if (action === "hold") st.holding = true;
      else if (action === "strike") strike();
      else if (action === "symbol") tapSymbol(Number(el.dataset.i));
      else if (action === "choice") tapChoice(Number(el.dataset.i));
      else if (action === "target") tapTarget();
      else if (action === "rhythm") tapRhythm();
      else if (action === "sort") {
        var slot = Number(el.dataset.i);
        if (st.selected < 0) st.selected = slot;
        else if (st.selected === slot) st.selected = -1;
        else { sortSwap(st.selected, slot); return; }
      }
      paint();
    };
    container.onkeyup = function (event) {
      if (!active) return;
      var st = active.state;
      if (active.mech === "equilibrio" &&
          (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        st.input = 0; paint(); return;
      }
      if (event.key !== " ") return;
      var el = event.target.closest ? event.target.closest("[data-mg]") : null;
      if (!el) return;
      event.preventDefault();
      if (el.dataset.mg === "hold") releaseHold();
    };
    /* Soltar fuera del contenedor también suelta: si el dedo se
       sale, el juego no se queda pegado. */
    if (!globalBound && global.addEventListener) {
      globalBound = true;
      global.addEventListener("pointerup", endPointer, true);
      global.addEventListener("pointercancel", endPointer, true);
      global.addEventListener("blur", function () {
        if (!active) return;
        active.state.pointerId = null;
        active.state.input = 0;
        active.state.tracing = false;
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
    /* spec: {key, kind, title, difficulty?, hard?} (difficulty
       solo en la caza; hard = tarea difícil del fantasma, misma
       mecánica con objetivo mayor); cb: {onReady, isPaused,
       isCapReached}. Si la clave y el nodo son los mismos, el
       juego sigue donde iba sin reconstruir el DOM. */
    attach: function (container, spec, cb) {
      if (!container || !spec) return;
      if (!active || active.key !== spec.key) {
        active = {
          key: spec.key, kind: spec.kind,
          mech: MECHANIC[spec.kind] || "aguja",
          title: spec.title, hard: !!spec.hard,
          difficulty: spec.difficulty || null,
          cb: cb || {}, state: null,
          container: null, els: {}
        };
        /* El estado se crea con `active` ya puesto: varias
           mecánicas leen kind/hard al generarse. */
        active.state = newState(spec.kind, spec.difficulty);
        seedState();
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
    /* Para la sonda de pruebas: estado completo sin esperar. */
    debugState: function () {
      if (!active) return null;
      var st = active.state;
      return { kind: active.kind, mechanic: active.mech,
               progress: st.progress, hard: !!active.hard,
               goal: goalFor(active.kind, active.hard),
               goalDone: st.goalDone, finished: st.finished,
               holding: !!st.holding, status: st.status,
               misses: st.misses || 0, t: st.t,
               difficulty: active.kind === "caza"
                 ? huntParams(active.difficulty) : null,
               zone: st.zone ? st.zone.slice() : null,
               zoneWidth: st.zone ? st.zone[1] - st.zone[0] : null,
               value: st.value == null ? null : st.value,
               pos: st.pos == null ? null : st.pos,
               pauseLeft: st.pauseLeft || 0,
               strikePos: st.strikePos == null ? null : st.strikePos,
               phase: st.phase || null,
               sequence: st.sequence ? st.sequence.slice() : null,
               inputIdx: st.inputIdx || 0,
               order: st.order ? st.order.slice() : null,
               target: st.tx == null ? null : { x: st.tx, y: st.ty },
               nextBeatIn: st.nextBeatAt == null
                 ? null : st.nextBeatAt - st.t,
               oddIndex: st.oddRound ? st.oddRound.odd : null,
               balancePos: st.bpos == null ? null : st.bpos,
               balanceVel: st.bvel == null ? null : st.bvel,
               inZone: st.inZone == null ? null : st.inZone,
               prompt: st.prompt || null,
               points: st.points ? st.points.map(function (p) {
                 return { x: p.x, y: p.y };
               }) : null,
               nextIdx: st.nextIdx == null ? null : st.nextIdx,
               pair: st.pair ? JSON.parse(JSON.stringify(st.pair)) : null,
               feedback: st.feedback || null,
               feedbackIndex: st.feedbackIndex == null
                 ? null : st.feedbackIndex,
               locked: locked(),
               result: finalResult() };
    },
    debugFinishAtCap: function () { if (active) finishAtCap(); },
    /* Objetivos y mecánicas, para tests de equilibrio. */
    goals: GOALS, ghostGoals: GHOST_GOALS, goalFor: goalFor,
    mechanics: MECHANIC
  };
})(typeof window !== "undefined" ? window : globalThis);

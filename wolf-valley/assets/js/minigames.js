/* Wolf Valley — minijuegos nocturnos (v0.17.0: cada sitio, único).
   Todos ocupados a la vez y con la misma carcasa visual
   (camuflaje): título, objetivo, barra, escenario del mismo
   tamaño, frase corta y pie reservado para «Tarea terminada».
   Desde fuera, dormir, tarea, caza y fantasma se ven igual de
   ocupados.

   Los 20 minijuegos de lugar (4 por lugar) tienen mecánica,
   objetivo y aspecto propios de su ubicación: ninguna mecánica
   se repite en otro sitio con otra apariencia. Cada juego nace
   de lo que se hace en su sitio y se reconoce sin leer el título:

   Plaza (los cuatro estilos de la v0.16.0, solo aquí):
     plaza    atrapar la luz que se mueve por la plaza
     plaza2   ordenar los banderines de menor a mayor
     plaza3   barrer deslizando hacia donde apunta la flecha
     plaza4   parar la aguja para colgar farolillos
   Pozo:
     pozo     equilibrar el cubo en la zona verde
     pozo2    tapar las fugas manteniendo el dedo sobre cada chorro
     pozo3    bajar el cubo por el brocal esquivando piedras
     pozo4    seguir la cuerda con el dedo, nudo a nudo
   Mercado:
     mercado  memoria de monedas: repetir la secuencia
     mercado2 emparejar la pesa igual a la de arriba
     mercado3 encontrar la manzana que no encaja
     mercado4 servir el pedido arrastrando productos a la cesta
   Iglesia:
     iglesia  limpiar la vidriera frotando los cristales
     iglesia2 tocar la campana al ritmo del anillo
     iglesia3 afinar el órgano igualando las dos ondas
     iglesia4 proteger la llama de las velas del viento
   Molino:
     molino   girar la muela con el dedo en círculos
     molino2  tamizar la harina sacudiendo el tamiz
     molino3  cargar el carro atrapando los sacos que caen
     molino4  llenar el saco justo con paladas de 1, 3 y 5 kg
   Dormir sigue calmado (respirar con la luna) y la caza sigue
   tensa (aguja rápida y estrecha según la situación, modelo
   compartido de config.huntDifficulty).

   Dificultad pareja: cada minijuego de vivo está calibrado
   para completarse en unos 15-25 s jugando normal (objetivo
   pensado para ~17-20 s sin fallos; cada fallo cuesta 0,5-2 s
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

  /* Qué mecánica juega cada minijuego: 20 mecánicas, una por
     minijuego de lugar, ninguna repetida entre sitios. */
  var MECHANIC = {
    dormir: "dormir", caza: "caza",
    plaza: "atrapar", plaza2: "ordenar", plaza3: "deslizar",
    plaza4: "aguja",
    pozo: "equilibrio", pozo2: "fugas", pozo3: "descenso",
    pozo4: "camino",
    mercado: "memoria", mercado2: "pareja", mercado3: "distinto",
    mercado4: "pedido",
    iglesia: "vidriera", iglesia2: "ritmo", iglesia3: "organo",
    iglesia4: "llama",
    molino: "muela", molino2: "tamiz", molino3: "carro",
    molino4: "saco"
  };

  /* Objetivo de cada minijuego de vivo, calibrado por mecánica
     para ~17-20 s sin fallos jugando normal:
       plaza 14 luces · 4 rondas de banderines · 14 barridos ·
         12 farolillos a la aguja
       pozo 14 s de cubo en zona · 10 fugas selladas (~1,7 s
         entre buscarla y mantener) · 3 bajadas de 5,4 s ·
         5 cuerdas de 7 nudos
       mercado 4 secuencias de monedas · 11 pesas · 10 manzanas
         distintas · 15 productos servidos (~1,2 s por producto)
       iglesia 4 vidrieras frotadas (~4,5 s cada una) · 12
         campanadas a 1,5 s = 18 s · 4 notas afinadas y
         mantenidas · 10 ráfagas de viento (ciclo de 1,85 s)
       molino 7 vueltas de muela · 26 sacudidas del tamiz ·
         12 sacos atrapados (cae uno cada 1,25 s) · 4 sacos
         llenados justo con paladas
     Dormir: 6 respiraciones tranquilas (~16-18 s). */
  var GOALS = {
    dormir: 6, caza: 8,
    plaza: 14, plaza2: 4, plaza3: 14, plaza4: 12,
    pozo: 14, pozo2: 10, pozo3: 3, pozo4: 5,
    mercado: 4, mercado2: 11, mercado3: 10, mercado4: 15,
    iglesia: 4, iglesia2: 12, iglesia3: 4, iglesia4: 10,
    molino: 7, molino2: 26, molino3: 12, molino4: 4
  };
  /* La misma tarea, pero del fantasma: objetivo ~1,5 veces el
     de los vivos, igual de parejo entre lugares. Misma carcasa
     y mismo título —camuflaje—, solo cambia cuánto hay que
     hacer. Sin dormir ni caza: el fantasma juega en un lugar. */
  var GHOST_GOALS = {
    plaza: 21, plaza2: 6, plaza3: 21, plaza4: 18,
    pozo: 21, pozo2: 15, pozo3: 5, pozo4: 7,
    mercado: 5, mercado2: 16, mercado3: 15, mercado4: 23,
    iglesia: 6, iglesia2: 18, iglesia3: 6, iglesia4: 15,
    molino: 10, molino2: 39, molino3: 18, molino4: 6
  };
  function goalFor(kind, hard) {
    return hard && GHOST_GOALS[kind] ? GHOST_GOALS[kind] : GOALS[kind];
  }
  var GOAL_LABEL = {
    dormir: "Respiraciones", caza: "Zarpazos",
    plaza: "Luces", plaza2: "Rondas", plaza3: "Barridos",
    plaza4: "Farolillos",
    pozo: "Equilibrio", pozo2: "Fugas", pozo3: "Bajadas",
    pozo4: "Cuerdas",
    mercado: "Rondas", mercado2: "Pesas", mercado3: "Podridas",
    mercado4: "Productos",
    iglesia: "Vidrieras", iglesia2: "Campanadas", iglesia3: "Notas",
    iglesia4: "Ráfagas",
    molino: "Vueltas", molino2: "Sacudidas", molino3: "Sacos",
    molino4: "Sacos justos"
  };
  var DONE_TEXT = {
    dormir: "Duermes en paz.", caza: "La garra acierta: caza conseguida.",
    plaza: "Plaza iluminada.", plaza2: "Banderines en orden.",
    plaza3: "Plaza barrida.", plaza4: "Farolillos colgados.",
    pozo: "Cubo en equilibrio.", pozo2: "Pozo sin fugas.",
    pozo3: "Cubo lleno de agua.", pozo4: "Cuerda atada.",
    mercado: "Monedas en orden.", mercado2: "Mercancía pesada.",
    mercado3: "Manzanas apartadas.", mercado4: "Pedido servido.",
    iglesia: "Vidrieras brillantes.", iglesia2: "Campanas al vuelo.",
    iglesia3: "Órgano afinado.", iglesia4: "Llama a salvo.",
    molino: "Muela en marcha.", molino2: "Harina tamizada.",
    molino3: "Carro cargado.", molino4: "Sacos justos."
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
    pozo2: "Mantén el dedo sobre cada fuga hasta sellarla.",
    pozo3: "Arrastra el cubo esquivando las piedras.",
    pozo4: "Sigue la cuerda con el dedo.",
    mercado: "Memoriza el orden de las monedas.",
    mercado2: "Toca la pesa igual a la de arriba.",
    mercado3: "Toca la manzana que no encaja.",
    mercado4: "Arrastra a la cesta lo que pide el pedido.",
    iglesia: "Frota la vidriera hasta que brille.",
    iglesia2: "Toca la campana cuando el anillo se cierre.",
    iglesia3: "Iguala las dos ondas y mantén la nota.",
    iglesia4: "Protege la llama solo cuando sople el viento.",
    molino: "Gira la muela con el dedo, en círculos.",
    molino2: "Sacude el tamiz de lado a lado.",
    molino3: "Mueve el carro y atrapa los sacos.",
    molino4: "Llena el saco justo: paladas de 1, 3 y 5."
  };
  var SYMBOLS = ["●", "▲", "■", "◆", "✦", "☾"];
  var WEIGHTS = [2, 3, 5, 8, 10, 12];
  var DIRS = ["up", "right", "down", "left"];
  var DIR_ARROW = { up: "↑", right: "→", down: "↓", left: "←" };
  /* Productos del puesto (mercado4): forma y color propios,
     con su nombre, para reconocerlos en el pedido. */
  var PRODUCTS = [
    { id: "manzana", name: "Manzana", glyph: "●", color: "#e0655a" },
    { id: "pan",     name: "Pan",     glyph: "▬", color: "#e0a458" },
    { id: "queso",   name: "Queso",   glyph: "▲", color: "#eec25e" },
    { id: "uva",     name: "Uva",     glyph: "◆", color: "#b79ced" },
    { id: "huevo",   name: "Huevo",   glyph: "○", color: "#f2ead8" },
    { id: "miel",    name: "Miel",    glyph: "■", color: "#d98e2b" }
  ];
  var PANE_COLORS = ["#e0655a", "#7aa8e8", "#8fd18f", "#eec25e",
                     "#b79ced", "#5fc4b5"];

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
    var seq = [], len = seqLength(round);
    for (var i = 0; i < len; i++) seq.push(irnd(SYMBOLS.length));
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
    var target = WEIGHTS[irnd(WEIGHTS.length)];
    var pool = shuffle(WEIGHTS.filter(function (w) { return w !== target; }));
    var options = shuffle([target, pool[0], pool[1], pool[2]]);
    return { target: target, options: options,
             correct: options.indexOf(target) };
  }
  /* Cuerda del pozo: camino serpenteante de siete nudos. */
  function makePath() {
    var pts = [], x = rnd(14, 30), y = rnd(16, 84);
    for (var i = 0; i < 7; i++) {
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
  /* Una fuga nueva en la pared del pozo, lejos de la anterior. */
  function makeLeak(prev) {
    var leak, tries = 0;
    do {
      leak = { x: rnd(14, 86), y: rnd(16, 82) };
      tries += 1;
    } while (prev && tries < 8 &&
             Math.abs(leak.x - prev.x) + Math.abs(leak.y - prev.y) < 42);
    return leak;
  }
  /* Piedras del brocal: cinco, a profundidades fijas, con hueco
     de sobra para pasar esquivándolas de lado a lado. */
  function makeStones() {
    return [0.16, 0.34, 0.52, 0.70, 0.88].map(function (depth) {
      return { depth: depth, x: rnd(18, 82), passed: false };
    });
  }
  /* Pedido del mercado: cinco productos pedidos y un puesto con
     esos cinco más tres que nadie ha pedido. */
  var stallUid = 0;
  function makeOrder() {
    var order = [], counts = {};
    while (order.length < 5) {
      var p = irnd(PRODUCTS.length);
      if ((counts[p] || 0) >= 2) continue;
      counts[p] = (counts[p] || 0) + 1;
      order.push(p);
    }
    var stall = order.map(function (p) {
      return { uid: ++stallUid, product: p };
    });
    for (var i = 0; i < 3; i++)
      stall.push({ uid: ++stallUid, product: irnd(PRODUCTS.length) });
    return { order: order.slice(), remaining: order.slice(),
             stall: shuffle(stall) };
  }
  /* Nota del órgano: objetivo y punto de partida lejos de él,
     para que haya que buscar la onda gemela. */
  function makeNote() {
    var target = rnd(18, 82);
    var start = clamp(target + (Math.random() < 0.5 ? -1 : 1) *
                      rnd(26, 42), 2, 98);
    return { target: target, tune: start };
  }

  function newState(kind, difficulty) {
    var mech = MECHANIC[kind] || "aguja";
    var st = {
      t: 0, status: INSTRUCTION[kind] || "Completa tu tarea.",
      progress: 0, goalDone: false, finished: false, reported: false,
      pointerId: null, result: null, misses: 0,
      feedback: null, feedbackIndex: null, feedbackUntil: 0,
      lockUntil: 0, pauseLeft: 0, phase: "play", sig: "", bursts: []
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
    } else if (mech === "fugas") {
      st.leak = makeLeak(null); st.seal = 0; st.sealing = false;
    } else if (mech === "descenso") {
      st.depth = 0; st.bucketX = 50; st.bucketTargetX = 50;
      st.stones = makeStones(); st.steering = false;
    } else if (mech === "pedido") {
      var o = makeOrder();
      st.order = o.order; st.remaining = o.remaining; st.stall = o.stall;
      st.dragUid = null; st.dragDx = 0; st.dragDy = 0;
      st.dragMoved = false; st.selectedUid = null;
    } else if (mech === "vidriera") {
      st.dirt = []; st.cleanAt = [];
      for (var i = 0; i < 30; i++) { st.dirt.push(2); st.cleanAt.push(-9); }
      st.rubbing = false; st.clothIdx = 14;
    } else if (mech === "organo") {
      var note = makeNote();
      st.tuneTarget = note.target; st.tune = note.tune;
      st.tuneHold = 0; st.noteSeq = 0;
    } else if (mech === "llama") {
      st.flamePhase = "calm"; st.flameT = 0; st.shielding = false;
      st.smoke = 0; st.exposure = 0;
    } else if (mech === "muela") {
      st.angle = 0; st.cranking = false; st.keyCrank = false;
      st.lastCrankAngle = null; st.lastCrankAt = 0;
    } else if (mech === "tamiz") {
      st.sieve = 0; st.sieveDrag = null; st.sieveSign = 0;
      st.lastShakeAt = -9;
    } else if (mech === "carro") {
      st.cartX = 50; st.cartTargetX = 50; st.falling = [];
      st.spawnLeft = 0.55; st.spawnCount = 0; st.stuckLeft = 0;
      st.lastSackX = 50; st.cartDrag = false;
    } else if (mech === "saco") {
      st.sackTarget = 14 + irnd(11); st.sackCurrent = 0;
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
    st.sealing = false; st.shielding = false; st.keyCrank = false;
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
        var idx = Math.floor(st.phaseT / 0.5);
        if (idx !== st.showIdx) {
          st.showIdx = idx;
          if (idx >= st.sequence.length) {
            st.phase = "input"; st.inputIdx = 0; st.phaseT = 0;
            st.status = "Ahora toca las monedas en ese orden.";
          }
        }
      }
    } else if (mech === "ordenar" || mech === "deslizar" ||
               mech === "camino" || mech === "vidriera" ||
               mech === "descenso") {
      if (st.phase === "between") {
        st.pauseLeft -= dt;
        if (st.pauseLeft <= 0) {
          st.phase = "play";
          if (mech === "ordenar") {
            st.order = makeSortRound(); st.selected = -1;
          } else if (mech === "deslizar") {
            st.flyDir = null;
          } else if (mech === "camino") {
            st.points = makePath(); st.nextIdx = 0;
          } else if (mech === "vidriera") {
            for (var i = 0; i < 30; i++) {
              st.dirt[i] = 2; st.cleanAt[i] = -9;
            }
          } else if (mech === "descenso") {
            st.depth = 0; st.stones = makeStones();
            st.bucketX = 50; st.bucketTargetX = 50;
          }
          st.status = INSTRUCTION[active.kind];
        }
      } else if (mech === "descenso") {
        tickDescenso(dt);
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
    } else if (mech === "fugas") {
      if (st.sealing && !locked()) {
        st.seal += dt / 0.9;
        if (st.seal >= 1) {
          setFeedback("good", null, 0.5);
          burst(st.leak.x, st.leak.y, "");
          bumpProgress();
          if (st.finished) { paint(); return; }
          st.status = "Fuga sellada. Busca la siguiente.";
          st.leak = makeLeak(st.leak);
          st.seal = 0; st.sealing = false;
        }
      } else if (st.seal > 0) {
        st.seal = Math.max(0, st.seal - dt * 0.55);
      }
    } else if (mech === "organo") {
      if (Math.abs(st.tune - st.tuneTarget) <= 3.5) {
        st.tuneHold += dt;
        if (st.tuneHold >= 1.2) {
          setFeedback("perfect", null, 0.6);
          burst(50, 42, "mg2-spark-perfect");
          bumpProgress();
          if (st.finished) { paint(); return; }
          var note = makeNote();
          st.tuneTarget = note.target; st.tune = note.tune;
          st.tuneHold = 0; st.noteSeq += 1;
          st.status = "¡Nota afinada! Busca la siguiente.";
        } else {
          st.status = "Ahí suena bien… mantén la nota.";
        }
      } else {
        st.tuneHold = Math.max(0, st.tuneHold - dt * 1.6);
        if (st.feedback !== "perfect")
          st.status = INSTRUCTION.iglesia3;
      }
    } else if (mech === "llama") {
      tickLlama(dt);
    } else if (mech === "muela") {
      if (st.keyCrank) addCrank(dt * 150); /* 1 vuelta / 2,4 s */
    } else if (mech === "carro") {
      tickCarro(dt);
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

  /* Bajar el cubo: la cuerda lo baja a ritmo fijo (5,4 s por
     bajada); tú solo lo mueves de lado a lado. Chocar con una
     piedra lo frena casi un segundo: fallar cuesta tiempo. */
  function tickDescenso(dt) {
    var st = active.state;
    var dx = st.bucketTargetX - st.bucketX;
    var step = clamp(dx, -150 * dt, 150 * dt);
    st.bucketX = clamp(st.bucketX + step, 12, 88);
    if (st.pauseLeft > 0) { st.pauseLeft -= dt; return; }
    st.depth += dt / 5.4;
    for (var i = 0; i < st.stones.length; i++) {
      var stone = st.stones[i];
      if (!stone.passed && stone.depth <= st.depth) {
        stone.passed = true;
        if (Math.abs(st.bucketX - stone.x) < 15) {
          st.misses += 1;
          st.pauseLeft = 0.9;
          setFeedback("bad", null, 0.7);
          st.status = "¡Golpe contra la piedra! Sigue bajando.";
        } else {
          st.status = "Esquivada. Sigue bajando…";
        }
      }
    }
    if (st.depth >= 1) {
      setFeedback("good", null, 0.6);
      burst(st.bucketX, 78, "");
      bumpProgress();
      if (st.finished) return;
      st.status = "¡Al agua! Otra bajada.";
      st.phase = "between"; st.pauseLeft = 0.7;
    }
  }

  /* Proteger la llama: calma (suelta o la ahogas con humo),
     aviso (prepárate) y ráfaga (mantén el escudo). Si la llama
     se apaga, reencender cuesta 1,6 s y la ráfaga se repite. */
  function tickLlama(dt) {
    var st = active.state;
    st.flameT += dt;
    function flameOut(why) {
      st.misses += 1;
      setFeedback("bad", null, 0.8);
      st.status = why;
      st.flamePhase = "relight"; st.flameT = 0;
      st.smoke = 0; st.exposure = 0;
    }
    if (st.flamePhase === "calm") {
      if (st.shielding) {
        st.smoke += dt / 0.5;
        if (st.smoke >= 1) {
          flameOut("La has ahogado con humo. Reenciéndela…");
          return;
        }
        st.status = "Suelta: en calma la llama respira.";
      } else {
        st.smoke = Math.max(0, st.smoke - dt * 2.2);
        st.status = "Calma. Prepárate para el viento…";
      }
      if (st.flameT >= 0.65) {
        st.flamePhase = "warn"; st.flameT = 0;
        st.status = "Viene el viento… ¡protege la llama!";
      }
    } else if (st.flamePhase === "warn") {
      st.smoke = Math.max(0, st.smoke - dt * 2.2);
      if (st.flameT >= 0.4) {
        st.flamePhase = "gust"; st.flameT = 0; st.exposure = 0;
      }
    } else if (st.flamePhase === "gust") {
      if (st.shielding) {
        st.exposure = Math.max(0, st.exposure - dt);
        st.status = "¡Aguanta la ráfaga!";
      } else {
        st.exposure += dt;
        st.status = "¡El viento la apaga! Mantén el escudo.";
        if (st.exposure > 0.35) {
          flameOut("Se ha apagado. Reenciéndela…");
          return;
        }
      }
      if (st.flameT >= 0.8) {
        setFeedback("good", null, 0.5);
        burst(50, 38, "");
        bumpProgress();
        if (st.finished) return;
        st.status = "Llama a salvo. Suelta y respira.";
        st.flamePhase = "calm"; st.flameT = 0; st.smoke = 0;
      }
    } else if (st.flamePhase === "relight") {
      if (st.flameT >= 1.6) {
        st.flamePhase = "calm"; st.flameT = 0;
        st.status = "Encendida otra vez. Atento al viento.";
      }
    }
  }

  /* Cargar el carro: cae un saco cada 1,25 s desde la tolva;
     de vez en cuando también una piedra, que si cae en el carro
     lo atasca casi un segundo. */
  function tickCarro(dt) {
    var st = active.state;
    if (st.stuckLeft > 0) st.stuckLeft -= dt;
    else {
      var dx = st.cartTargetX - st.cartX;
      st.cartX = clamp(st.cartX + clamp(dx, -170 * dt, 170 * dt), 12, 88);
    }
    st.spawnLeft -= dt;
    if (st.spawnLeft <= 0) {
      st.spawnLeft = 1.25;
      st.spawnCount += 1;
      var x = clamp(st.lastSackX + rnd(-52, 52), 14, 86);
      st.lastSackX = x;
      st.falling.push({ x: x, y: -8, type: "sack" });
      if (st.spawnCount % 4 === 0) {
        var sx = clamp(x + (Math.random() < 0.5 ? -1 : 1) * rnd(26, 44),
                       12, 88);
        st.falling.push({ x: sx, y: -30, type: "stone" });
      }
    }
    var kept = [];
    for (var i = 0; i < st.falling.length; i++) {
      var f = st.falling[i];
      f.y += dt * 52;
      var caught = f.y >= 76 && f.y <= 92 &&
                   Math.abs(f.x - st.cartX) < 13;
      if (caught && f.type === "sack") {
        setFeedback("good", null, 0.45);
        burst(st.cartX, 80, "");
        bumpProgress();
        if (st.finished) return;
        st.status = "¡Saco en el carro! Otro.";
        continue;
      }
      if (caught && f.type === "stone") {
        st.misses += 1;
        st.stuckLeft = 0.9;
        setFeedback("bad", null, 0.7);
        st.status = "¡Una piedra! El carro se atasca…";
        continue;
      }
      if (f.y > 97) {
        if (f.type === "sack") {
          st.misses += 1;
          setFeedback("bad", null, 0.55);
          st.status = "Saco al suelo. Atrapa el siguiente.";
        }
        continue;
      }
      kept.push(f);
    }
    st.falling = kept;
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

  /* --- Aguja de farolillos y caza --- */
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

  /* --- Memoria de monedas --- */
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

  /* --- Ordenar banderines --- */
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

  /* --- Atrapar la luz de la plaza --- */
  function tapTarget() {
    var st = active.state;
    if (st.finished || locked()) return;
    setFeedback("good", null, 0.45);
    burst(st.tx, st.ty, "");
    bumpProgress();
    if (st.finished) { paint(); return; }
    st.status = "¡Luz atrapada! Otra.";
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

  /* --- Campana al ritmo --- */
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

  /* --- Manzana distinta y pesas (elección en rejilla) --- */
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
        ? "Podrida fuera. Busca la siguiente."
        : "¡Esa es la pesa! Otra.";
      if (mech === "distinto") st.oddRound = makeOddRound();
      else st.pair = makePairRound();
    } else {
      setFeedback("bad", index, 0.55);
      st.misses += 1;
      st.lockUntil = st.t + 0.5;
      st.status = mech === "distinto"
        ? "Esa está buena. Busca la que no encaja."
        : "Esa no es. Compara bien.";
    }
    paint();
  }

  /* --- Barrer la plaza deslizando --- */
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

  /* --- Seguir la cuerda del pozo --- */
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
        st.status = "¡Cuerda atada! Otra.";
        st.phase = "between"; st.pauseLeft = 0.55;
      } else {
        st.status = "Sigue la cuerda…";
      }
      paint();
    }
  }

  /* --- Servir el pedido --- */
  function deliverProduct(uid) {
    var st = active.state;
    if (st.finished || locked()) return;
    var item = null;
    st.stall.forEach(function (s) { if (s.uid === uid) item = s; });
    if (!item) return;
    var at = st.remaining.indexOf(item.product);
    if (at < 0) {
      setFeedback("bad", uid, 0.55);
      st.misses += 1;
      st.lockUntil = st.t + 0.5;
      st.status = "Eso no lo han pedido. Mira el pedido.";
      paint();
      return;
    }
    st.remaining.splice(at, 1);
    st.stall = st.stall.filter(function (s) { return s.uid !== uid; });
    st.selectedUid = null;
    setFeedback("good", null, 0.45);
    burst(50, 82, "");
    bumpProgress();
    if (st.finished) { paint(); return; }
    if (st.remaining.length === 0) {
      var o = makeOrder();
      st.order = o.order; st.remaining = o.remaining; st.stall = o.stall;
      st.status = "¡Pedido completo! Entra otro cliente.";
    } else {
      st.status = "A la cesta. Quedan " + st.remaining.length +
        " del pedido.";
    }
    paint();
  }

  /* --- Limpiar la vidriera frotando --- */
  function rubCell(index) {
    var st = active.state;
    if (st.finished || st.phase === "between") return;
    if (index < 0 || index > 29) return;
    st.clothIdx = index;
    if (st.dirt[index] > 0 && st.t - st.cleanAt[index] > 0.22) {
      st.dirt[index] -= 1;
      st.cleanAt[index] = st.t;
      var clean = st.dirt.filter(function (d) { return d === 0; }).length;
      if (clean >= 26) {
        setFeedback("perfect", null, 0.6);
        burst(50, 45, "mg2-spark-perfect");
        bumpProgress();
        if (st.finished) { paint(); return; }
        st.status = "¡La vidriera brilla! Otra más.";
        st.phase = "between"; st.pauseLeft = 0.7;
      } else {
        st.status = "Brillan " + clean + " de 26 cristales.";
      }
    }
    paint();
  }

  /* --- Girar la muela --- */
  function addCrank(degrees) {
    var st = active.state;
    if (st.finished || degrees <= 0) return;
    st.angle += degrees;
    var revs = Math.floor(st.angle / 360);
    while (st.progress < revs && !st.finished) {
      setFeedback("good", null, 0.45);
      bumpProgress();
      if (!st.finished) st.status = "¡Una vuelta! Sigue girando.";
    }
  }

  /* --- Tamizar la harina --- */
  function setSieve(value) {
    var st = active.state;
    if (st.finished) return;
    st.sieve = clamp(value, -1, 1);
    var sign = st.sieve > 0.55 ? 1 : st.sieve < -0.55 ? -1 : 0;
    if (sign !== 0 && st.sieveSign !== 0 && sign !== st.sieveSign &&
        st.t - st.lastShakeAt >= 0.32) {
      st.lastShakeAt = st.t;
      setFeedback("good", null, 0.35);
      bumpProgress();
      if (!st.finished)
        st.status = "La harina cae. Sigue sacudiendo.";
    }
    if (sign !== 0) st.sieveSign = sign;
    paint();
  }

  /* --- Llenar el saco justo --- */
  function addScoop(value) {
    var st = active.state;
    if (st.finished || locked()) return;
    st.sackCurrent += value;
    if (st.sackCurrent === st.sackTarget) {
      setFeedback("perfect", null, 0.6);
      burst(50, 45, "mg2-spark-perfect");
      bumpProgress();
      if (st.finished) { paint(); return; }
      st.sackTarget = 14 + irnd(11);
      st.sackCurrent = 0;
      st.status = "¡Justo! Otro saco.";
    } else if (st.sackCurrent > st.sackTarget) {
      st.misses += 1;
      setFeedback("bad", null, 0.7);
      st.sackCurrent = Math.floor(st.sackCurrent / 2);
      st.lockUntil = st.t + 0.5;
      st.status = "¡Se derrama! Quedan " + st.sackCurrent +
        " kg en el saco.";
    } else {
      setFeedback("good", null, 0.35);
      st.status = "Van " + st.sackCurrent + " de " + st.sackTarget +
        " kg.";
    }
    paint();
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
      var label = mech === "caza" ? "¡Zarpazo!" : "¡Cuelga el farolillo!";
      return '<button type="button" class="mg2-needle mg2-needle-' + kind +
        '" data-mg="strike" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg2-track"><span class="mg2-zone"></span>' +
        '<span class="mg2-needle-pin">' +
        (mech === "caza" ? "✦" : "▼") + "</span></span>" +
        '<span class="mg2-needle-label">' + label + "</span></button>";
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
        '<button type="button" class="mg2-target" ' +
        'data-mg="target" aria-label="' + esc(INSTRUCTION[kind]) +
        '"><span></span></button></div>';
    }
    if (mech === "ritmo") {
      return '<button type="button" class="mg2-rhythm" ' +
        'data-mg="rhythm" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg2-ring"></span>' +
        '<span class="mg2-rhythm-core">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 1 6 6c0 4 1.2 5.6 2.4 7H3.6C4.8 14.6 6 13 6 9a6 6 0 0 1 6-6Z"/><circle cx="12" cy="19.4" r="1.9"/></svg>' +
        "</span></button>";
    }
    if (mech === "distinto") {
      return '<div class="mg2-grid9" role="group" aria-label="' +
        esc(INSTRUCTION[kind]) + '"></div>';
    }
    if (mech === "equilibrio") {
      return '<div class="mg2-balance">' +
        '<div class="mg2-balance-track"><span class="mg2-balance-zone">' +
        '</span><span class="mg2-balance-marker"><span></span></span></div>' +
        '<div class="mg2-balance-btns">' +
        '<button type="button" data-mg="push" data-dir="-1" ' +
        'aria-label="Empujar a la izquierda">←</button>' +
        '<button type="button" data-mg="push" data-dir="1" ' +
        'aria-label="Empujar a la derecha">→</button>' +
        "</div></div>";
    }
    if (mech === "deslizar") {
      return '<div class="mg2-swipe" data-mg="swipe" role="button" ' +
        'tabindex="0" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg2-swipe-arrow"></span>' +
        '<span class="mg2-swipe-item"><span></span></span></div>';
    }
    if (mech === "camino") {
      return '<div class="mg2-path" data-mg="path" role="button" ' +
        'tabindex="0" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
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
    if (mech === "fugas") {
      return '<div class="mg3-wall" data-mg="wall" aria-label="' +
        esc(INSTRUCTION[kind]) + '">' +
        '<button type="button" class="mg3-leak" data-mg="leak" ' +
        'aria-label="Fuga: mantén pulsado para sellarla">' +
        '<span class="mg3-leak-jet"></span>' +
        '<span class="mg3-leak-ring"></span></button></div>';
    }
    if (mech === "descenso") {
      return '<div class="mg3-shaft" data-mg="shaft" role="button" ' +
        'tabindex="0" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg3-shaft-rope"></span>' +
        '<div class="mg3-stones"></div>' +
        '<span class="mg3-shaft-bucket"><i></i></span>' +
        '<span class="mg3-shaft-water"></span></div>';
    }
    if (mech === "pedido") {
      return '<div class="mg3-shop">' +
        '<div class="mg3-order" aria-label="Pedido"></div>' +
        '<div class="mg3-stall" role="group" aria-label="' +
        esc(INSTRUCTION[kind]) + '"></div>' +
        '<button type="button" class="mg3-basket" data-mg="basket" ' +
        'aria-label="Cesta"><span class="mg3-basket-body"></span>' +
        '<span class="mg3-basket-label">Cesta</span></button></div>';
    }
    if (mech === "vidriera") {
      return '<div class="mg3-window" data-mg="vidriera" tabindex="0" ' +
        'role="button" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<div class="mg3-panes"></div>' +
        '<span class="mg3-cloth" aria-hidden="true"></span></div>';
    }
    if (mech === "organo") {
      var pipes = "";
      [52, 74, 96, 74, 52].forEach(function (h) {
        pipes += '<i style="height:' + h + 'px"></i>';
      });
      return '<div class="mg3-organ">' +
        '<div class="mg3-pipes" aria-hidden="true">' + pipes + "</div>" +
        '<svg class="mg3-waves" viewBox="0 0 100 36" ' +
        'preserveAspectRatio="none" aria-hidden="true">' +
        '<polyline class="mg3-wave-target" fill="none" points=""/>' +
        '<polyline class="mg3-wave-tune" fill="none" points=""/></svg>' +
        '<div class="mg3-tune-meter" aria-hidden="true"><i></i></div>' +
        '<input type="range" class="mg3-tune" data-mg="tune" min="0" ' +
        'max="100" step="0.5" aria-label="' +
        esc(INSTRUCTION[kind]) + '"></div>';
    }
    if (mech === "llama") {
      return '<button type="button" class="mg3-candle" data-mg="llama" ' +
        'aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg3-wind" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<span class="mg3-shield" aria-hidden="true"></span>' +
        '<span class="mg3-flame" aria-hidden="true"></span>' +
        '<span class="mg3-smoke" aria-hidden="true"></span>' +
        '<span class="mg3-wax" aria-hidden="true"></span>' +
        '<span class="mg3-candle-label">Mantén para proteger</span>' +
        "</button>";
    }
    if (mech === "muela") {
      return '<div class="mg3-mill">' +
        '<button type="button" class="mg3-stone" data-mg="muela" ' +
        'aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg3-stone-face"><i class="mg3-stone-hole"></i>' +
        '<i class="mg3-stone-grain"></i><i class="mg3-stone-handle"></i>' +
        "</span></button>" +
        '<span class="mg3-mill-arrow" aria-hidden="true">↻</span></div>';
    }
    if (mech === "tamiz") {
      return '<div class="mg3-sieve-wrap" data-mg="tamiz" tabindex="0" ' +
        'role="button" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<div class="mg3-sieve"><span class="mg3-sieve-mesh"></span>' +
        '<span class="mg3-sieve-flour"></span></div>' +
        '<span class="mg3-flour-pile" aria-hidden="true"></span></div>';
    }
    if (mech === "carro") {
      return '<div class="mg3-yard" data-mg="carro" tabindex="0" ' +
        'role="button" aria-label="' + esc(INSTRUCTION[kind]) + '">' +
        '<span class="mg3-chute" aria-hidden="true"></span>' +
        '<div class="mg3-falling"></div>' +
        '<span class="mg3-cart"><i class="mg3-cart-body"></i>' +
        '<i class="mg3-cart-wheel mg3-wheel-a"></i>' +
        '<i class="mg3-cart-wheel mg3-wheel-b"></i></span></div>';
    }
    if (mech === "saco") {
      return '<div class="mg3-sack-game">' +
        '<div class="mg3-big-sack" aria-hidden="true">' +
        '<span class="mg3-big-sack-fill"></span>' +
        '<strong class="mg3-big-sack-kg"></strong></div>' +
        '<div class="mg3-scoops" role="group" aria-label="' +
        esc(INSTRUCTION[kind]) + '">' +
        [1, 3, 5].map(function (v) {
          return '<button type="button" class="mg3-scoop" ' +
            'data-mg="scoop" data-v="' + v + '" aria-label="Palada de ' +
            v + ' kilos">+' + v + "<small>kg</small></button>";
        }).join("") + "</div></div>";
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
    var h = 34 + size * 13; /* 47..99 px */
    return '<button type="button" class="mg2-sort-item" data-mg="sort" ' +
      'data-i="' + slot + '" aria-label="Banderín de tamaño ' + size +
      '"><span class="mg2-flag" style="height:' + h +
      'px"></span></button>';
  }
  function oddCellHtml(i) {
    var st = active.state;
    var odd = i === st.oddRound.odd, v = st.oddRound.variant;
    var cls = "mg2-odd-cell" + (odd ? " mg2-odd-is mg2-odd-v" + v : "");
    return '<button type="button" class="' + cls + '" data-mg="choice" ' +
      'data-i="' + i + '" aria-label="Manzana ' + (i + 1) + '">' +
      '<span class="mg2-apple"><i></i></span></button>';
  }
  function pairOptionHtml(opt, i) {
    return '<button type="button" class="mg2-pair-opt mg2-weight" ' +
      'data-mg="choice" data-i="' + i + '" aria-label="Pesa de ' +
      opt + ' kilos"><span>' + opt + "</span><small>kg</small></button>";
  }
  function productChip(product, done) {
    var p = PRODUCTS[product];
    return '<span class="mg3-chip' + (done ? " mg3-chip-done" : "") +
      '"><i style="color:' + p.color + '">' + p.glyph + "</i>" +
      p.name + "</span>";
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
      var sig3 = "path" + st.points.map(function (pt) {
        return pt.x.toFixed(0) + "," + pt.y.toFixed(0);
      }).join(";");
      var dots = q(".mg2-path-dots");
      if (dots && st.sig !== sig3) {
        st.sig = sig3;
        dots.innerHTML = st.points.map(function (pt, i) {
          return '<span class="mg2-path-dot" style="left:' + pt.x +
            "%;top:" + pt.y + '%" data-i="' + i + '"></span>';
        }).join("");
        var line = q(".mg2-path-line");
        if (line) line.setAttribute("points", st.points.map(function (pt) {
          return pt.x + "," + pt.y;
        }).join(" "));
      }
      var doneLine = q(".mg2-path-done");
      if (doneLine) doneLine.setAttribute("points",
        st.points.slice(0, Math.max(0, st.nextIdx)).map(function (pt) {
          return pt.x + "," + pt.y;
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
        if (tgt) tgt.innerHTML = '<span class="mg2-weight-big">' +
          st.pair.target + "<small>kg</small></span>";
      }
      qa(".mg2-pair-opt").forEach(function (opt, i) {
        paintFeedback(opt, i);
      });
    } else if (mech === "fugas") {
      var leak = q(".mg3-leak");
      if (leak) {
        leak.style.left = st.leak.x + "%";
        leak.style.top = st.leak.y + "%";
        leak.classList.toggle("mg3-sealing", st.sealing);
        var sealRing = q(".mg3-leak-ring");
        if (sealRing) sealRing.style.background =
          "conic-gradient(var(--ok) 0deg " + (st.seal * 360) +
          "deg, transparent " + (st.seal * 360) + "deg)";
        paintFeedback(leak, null);
      }
    } else if (mech === "descenso") {
      var bucket = q(".mg3-shaft-bucket");
      if (bucket) {
        bucket.style.left = st.bucketX + "%";
        paintFeedback(bucket, null);
      }
      var rope = q(".mg3-shaft-rope");
      if (rope) rope.style.left = st.bucketX + "%";
      var water = q(".mg3-shaft-water");
      if (water) water.style.top = (92 - st.depth * 56) + "%";
      var stonesBox = q(".mg3-stones");
      if (stonesBox) {
        var sig5 = "stones" + st.stones.map(function (s) {
          return s.x.toFixed(0);
        }).join(",");
        if (st.sig !== sig5) {
          st.sig = sig5;
          stonesBox.innerHTML = st.stones.map(function () {
            return '<span class="mg3-stone"></span>';
          }).join("");
        }
        qa(".mg3-stone").forEach(function (el, i) {
          var s = st.stones[i];
          var y = 30 + (s.depth - st.depth) * 165;
          el.style.left = s.x + "%";
          el.style.top = y + "%";
          el.style.opacity = y < -6 || y > 104 ? "0" : "1";
          el.classList.toggle("mg3-stone-passed", s.passed);
        });
      }
    } else if (mech === "pedido") {
      var sig6 = "shop" + st.order.join() + "|" +
        st.remaining.join() + "|" +
        st.stall.map(function (s) { return s.uid; }).join(",");
      if (st.sig !== sig6) {
        st.sig = sig6;
        var remainingCopy = st.remaining.slice();
        var orderBox = q(".mg3-order");
        if (orderBox) orderBox.innerHTML =
          '<span class="mg3-order-label">Pedido</span>' +
          st.order.map(function (product) {
            var at = remainingCopy.indexOf(product);
            if (at >= 0) { remainingCopy.splice(at, 1); return productChip(product, false); }
            return productChip(product, true);
          }).join("");
        var stallBox = q(".mg3-stall");
        if (stallBox) stallBox.innerHTML = st.stall.map(function (s) {
          var prod = PRODUCTS[s.product];
          return '<button type="button" class="mg3-product" ' +
            'data-mg="product" data-uid="' + s.uid + '" aria-label="' +
            prod.name + '"><i style="color:' + prod.color + '">' +
            prod.glyph + "</i><span>" + prod.name + "</span></button>";
        }).join("");
      }
      qa(".mg3-product").forEach(function (el) {
        var uid = Number(el.dataset.uid);
        var dragging = uid === st.dragUid;
        el.classList.toggle("mg3-dragging", dragging);
        el.classList.toggle("mg2-selected", uid === st.selectedUid);
        el.style.transform = dragging
          ? "translate(" + st.dragDx + "px," + st.dragDy +
            "px) scale(1.08)" : "";
        el.style.zIndex = dragging ? "4" : "";
        paintFeedback(el, uid);
      });
      paintFeedback(q(".mg3-basket"), null);
    } else if (mech === "vidriera") {
      var panes = q(".mg3-panes");
      if (panes && panes.children.length !== 30) {
        panes.innerHTML = st.dirt.map(function (d, i) {
          return '<span class="mg3-pane" data-cell="' + i +
            '" style="--pane:' + PANE_COLORS[(i * 7 + Math.floor(i / 6)) % 6] +
            '"><i></i></span>';
        }).join("");
      }
      qa(".mg3-pane").forEach(function (pane, i) {
        pane.className = "mg3-pane mg3-dirt-" + st.dirt[i] +
          (i === st.clothIdx ? " mg3-pane-cloth" : "");
      });
      paintFeedback(q(".mg3-window"), null);
    } else if (mech === "organo") {
      var slider = q(".mg3-tune");
      if (slider && document.activeElement !== slider &&
          Math.abs(Number(slider.value) - st.tune) > 0.01)
        slider.value = st.tune;
      var wave = function (value) {
        var pts = [], cycles = 2 + value / 12.5;
        for (var x = 0; x <= 100; x += 2) {
          var y = 18 + Math.sin(x / 100 * cycles * Math.PI * 2) * 11;
          pts.push(x + "," + y.toFixed(1));
        }
        return pts.join(" ");
      };
      var wt = q(".mg3-wave-target"), wu = q(".mg3-wave-tune");
      if (wt) wt.setAttribute("points", wave(st.tuneTarget));
      if (wu) {
        wu.setAttribute("points", wave(st.tune));
        wu.classList.toggle("mg3-wave-close",
          Math.abs(st.tune - st.tuneTarget) <= 3.5);
      }
      var meter = q(".mg3-tune-meter i");
      if (meter) meter.style.width =
        Math.round(clamp(st.tuneHold / 1.2, 0, 1) * 100) + "%";
      paintFeedback(q(".mg3-organ"), null);
    } else if (mech === "llama") {
      var candle = q(".mg3-candle");
      if (candle) {
        candle.className = "mg3-candle mg3-flame-" + st.flamePhase +
          (st.shielding ? " mg3-shielding" : "");
        var flame = q(".mg3-flame");
        if (flame) {
          var lean = st.flamePhase === "gust" && !st.shielding ? -26
            : st.flamePhase === "warn" ? -12 : 0;
          var size = st.flamePhase === "relight" ? 0.25
            : 1 - st.smoke * 0.45 - st.exposure * 0.8;
          flame.style.transform = "translateX(-50%) rotate(" + lean +
            "deg) scale(" + clamp(size, 0.2, 1.1).toFixed(2) + ")";
        }
        var smoke = q(".mg3-smoke");
        if (smoke) smoke.style.opacity = st.smoke.toFixed(2);
        paintFeedback(candle, null);
      }
    } else if (mech === "muela") {
      var face2 = q(".mg3-stone-face");
      if (face2) face2.style.transform =
        "rotate(" + (st.angle % 360).toFixed(1) + "deg)";
      paintFeedback(q(".mg3-stone"), null);
    } else if (mech === "tamiz") {
      var sieve = q(".mg3-sieve");
      if (sieve) sieve.style.transform = "translateX(" +
        (st.sieve * 64).toFixed(0) + "px) rotate(" +
        (st.sieve * 5).toFixed(1) + "deg)";
      var pile = q(".mg3-flour-pile");
      if (pile) pile.style.height =
        (8 + ratio() * 42).toFixed(0) + "px";
      paintFeedback(q(".mg3-sieve-wrap"), null);
    } else if (mech === "carro") {
      var cart = q(".mg3-cart");
      if (cart) {
        cart.style.left = st.cartX + "%";
        cart.classList.toggle("mg3-cart-stuck", st.stuckLeft > 0);
        paintFeedback(cart, null);
      }
      var fallingBox = q(".mg3-falling");
      if (fallingBox) {
        while (fallingBox.children.length < st.falling.length) {
          var span = document.createElement("span");
          fallingBox.appendChild(span);
        }
        while (fallingBox.children.length > st.falling.length)
          fallingBox.lastChild.remove();
        st.falling.forEach(function (f, i) {
          var el = fallingBox.children[i];
          el.className = f.type === "stone" ? "mg3-fall-stone"
            : "mg3-fall-sack";
          el.style.left = f.x + "%";
          el.style.top = f.y + "%";
        });
      }
    } else if (mech === "saco") {
      var fill = q(".mg3-big-sack-fill");
      if (fill) fill.style.height =
        Math.round(clamp(st.sackCurrent / st.sackTarget, 0, 1) * 100) + "%";
      var kg = q(".mg3-big-sack-kg");
      if (kg) kg.textContent = st.sackCurrent + " / " + st.sackTarget + " kg";
      paintFeedback(q(".mg3-big-sack"), null);
    }
  }

  /* ---------- Entrada: un dedo manda ---------- */

  function stagePoint(event) {
    var stage = active.els.stage;
    if (!stage) return null;
    var rect = stage.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * 100,
      y: (event.clientY - rect.top) / rect.height * 100,
      rect: rect
    };
  }

  function endPointer(event) {
    if (!active) return;
    var st = active.state;
    if (st.pointerId != null && event && event.pointerId != null &&
        event.pointerId !== st.pointerId) return;
    var hadPointer = st.pointerId != null;
    st.pointerId = null;
    if (!hadPointer && event && event.type !== "blur") {
      /* Segundo aviso del mismo soltar (contenedor y ventana):
         lo ya soltado no se repite. */
      if (active.mech !== "dormir" && active.mech !== "equilibrio")
        return;
    }
    if (active.mech === "dormir") { releaseHold(); return; }
    if (active.mech === "equilibrio") { st.input = 0; paint(); return; }
    if (active.mech === "camino") { st.tracing = false; return; }
    if (active.mech === "deslizar") {
      st.swipeStart = null; st.awaitRelease = false; return;
    }
    if (active.mech === "fugas") { st.sealing = false; paint(); return; }
    if (active.mech === "descenso") { st.steering = false; return; }
    if (active.mech === "vidriera") { st.rubbing = false; return; }
    if (active.mech === "llama") { st.shielding = false; paint(); return; }
    if (active.mech === "muela") {
      st.cranking = false; st.lastCrankAngle = null; return;
    }
    if (active.mech === "tamiz") { st.sieveDrag = null; return; }
    if (active.mech === "carro") { st.cartDrag = false; return; }
    if (active.mech === "pedido" && st.dragUid != null) {
      var uid = st.dragUid, moved = st.dragMoved;
      st.dragUid = null; st.dragDx = 0; st.dragDy = 0;
      st.dragMoved = false;
      if (st.finished) { paint(); return; }
      if (!moved) {
        /* Toque sin arrastrar: elegir producto y tocar la cesta
           (también vale con teclado). */
        st.selectedUid = st.selectedUid === uid ? null : uid;
        st.status = st.selectedUid == null
          ? INSTRUCTION.mercado4
          : "Ahora toca la cesta para servirlo.";
        paint();
        return;
      }
      var basket = active.container.querySelector(".mg3-basket");
      var br = basket ? basket.getBoundingClientRect() : null;
      if (br && event && event.clientX >= br.left - 14 &&
          event.clientX <= br.right + 14 &&
          event.clientY >= br.top - 22 &&
          event.clientY <= br.bottom + 14) {
        deliverProduct(uid);
      } else {
        st.status = "A la cesta, si es del pedido.";
        paint();
      }
      return;
    }
    if (active.mech === "ordenar" && st.dragSlot >= 0) {
      var slot = st.dragSlot, movedSort = st.dragMoved, dx = st.dragDx;
      st.dragSlot = -1; st.dragDx = 0; st.dragMoved = false;
      if (st.finished || st.phase !== "play") { paint(); return; }
      if (!movedSort) {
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
      if (action === "tune") return; /* deslizador nativo */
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
      } else if (action === "leak") {
        if (!locked()) st.sealing = true;
      } else if (action === "wall") {
        if (!locked()) {
          st.misses += 1;
          st.lockUntil = st.t + 0.4;
          setFeedback("bad", null, 0.5);
          st.status = "Ahí no hay fuga. Busca el chorro.";
        }
      } else if (action === "shaft") {
        st.steering = true;
        var pt = stagePoint(event);
        if (pt) st.bucketTargetX = clamp(pt.x, 12, 88);
      } else if (action === "product") {
        st.dragUid = Number(el.dataset.uid);
        st.dragStartX = event.clientX;
        st.dragStartY = event.clientY;
        st.dragDx = 0; st.dragDy = 0; st.dragMoved = false;
      } else if (action === "basket") {
        if (st.selectedUid != null) deliverProduct(st.selectedUid);
        else st.status = "Primero arrastra un producto del pedido.";
      } else if (action === "vidriera") {
        st.rubbing = true;
        rubAt(event);
      } else if (action === "llama") {
        st.shielding = true;
      } else if (action === "muela") {
        st.cranking = true;
        st.lastCrankAngle = crankAngle(event);
        st.lastCrankAt = performance.now();
      } else if (action === "tamiz") {
        st.sieveDrag = { x: event.clientX, value: st.sieve };
      } else if (action === "carro") {
        st.cartDrag = true;
        var pt2 = stagePoint(event);
        if (pt2) st.cartTargetX = clamp(pt2.x, 12, 88);
      } else if (action === "scoop") {
        addScoop(Number(el.dataset.v));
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
      } else if (active.mech === "descenso" && st.steering) {
        var pt = stagePoint(event);
        if (pt) st.bucketTargetX = clamp(pt.x, 12, 88);
      } else if (active.mech === "pedido" && st.dragUid != null) {
        st.dragDx = event.clientX - st.dragStartX;
        st.dragDy = event.clientY - st.dragStartY;
        if (Math.hypot(st.dragDx, st.dragDy) > 9) st.dragMoved = true;
        paint();
      } else if (active.mech === "vidriera" && st.rubbing) {
        rubAt(event);
      } else if (active.mech === "muela" && st.cranking) {
        crankMove(event);
      } else if (active.mech === "tamiz" && st.sieveDrag) {
        var stage = active.els.stage;
        var w = stage ? stage.getBoundingClientRect().width : 320;
        setSieve(st.sieveDrag.value +
                 (event.clientX - st.sieveDrag.x) / (w * 0.30));
      } else if (active.mech === "carro" && st.cartDrag) {
        var pt3 = stagePoint(event);
        if (pt3) st.cartTargetX = clamp(pt3.x, 12, 88);
      }
    };
    container.onpointerup = endPointer;
    container.onpointercancel = endPointer;
    container.oninput = function (event) {
      if (!active || active.mech !== "organo") return;
      if (event.target.dataset && event.target.dataset.mg === "tune") {
        active.state.tune = Number(event.target.value);
        paint();
      }
    };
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
        if (active.mech === "descenso" &&
            (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault();
          st.bucketTargetX = clamp(st.bucketTargetX +
            (event.key === "ArrowLeft" ? -11 : 11), 12, 88);
          return;
        }
        if (active.mech === "carro" &&
            (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault();
          st.cartTargetX = clamp(st.cartTargetX +
            (event.key === "ArrowLeft" ? -11 : 11), 12, 88);
          return;
        }
        if (active.mech === "tamiz" &&
            (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault();
          if (!event.repeat)
            setSieve(event.key === "ArrowLeft" ? -0.85 : 0.85);
          return;
        }
        if (active.mech === "vidriera") {
          event.preventDefault();
          var col = st.clothIdx % 6, row = Math.floor(st.clothIdx / 6);
          if (event.key === "ArrowLeft") col = Math.max(0, col - 1);
          if (event.key === "ArrowRight") col = Math.min(5, col + 1);
          if (event.key === "ArrowUp") row = Math.max(0, row - 1);
          if (event.key === "ArrowDown") row = Math.min(4, row + 1);
          rubCell(row * 6 + col);
          return;
        }
      }
      if (event.key !== " " && event.key !== "Enter") return;
      var el = event.target.closest ? event.target.closest("[data-mg]") : null;
      if (!el) return;
      if (el.dataset.mg === "tune") return; /* deslizador nativo */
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
      else if (action === "leak") { if (!locked()) st.sealing = true; }
      else if (action === "llama") st.shielding = true;
      else if (action === "muela") st.keyCrank = true;
      else if (action === "scoop") addScoop(Number(el.dataset.v));
      else if (action === "product") {
        var uid = Number(el.dataset.uid);
        st.selectedUid = st.selectedUid === uid ? null : uid;
        st.status = st.selectedUid == null
          ? INSTRUCTION.mercado4
          : "Ahora toca la cesta para servirlo.";
      } else if (action === "basket") {
        if (st.selectedUid != null) deliverProduct(st.selectedUid);
      } else if (action === "sort") {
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
      if (event.key !== " " && event.key !== "Enter") return;
      var el = event.target.closest ? event.target.closest("[data-mg]") : null;
      if (!el) return;
      event.preventDefault();
      if (el.dataset.mg === "hold") releaseHold();
      else if (el.dataset.mg === "leak") { st.sealing = false; paint(); }
      else if (el.dataset.mg === "llama") { st.shielding = false; paint(); }
      else if (el.dataset.mg === "muela") st.keyCrank = false;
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
        active.state.sealing = false;
        active.state.shielding = false;
        active.state.keyCrank = false;
        releaseHold();
      });
    }
  }

  function rubAt(event) {
    var win = active.container.querySelector(".mg3-window");
    if (!win) return;
    var rect = win.getBoundingClientRect();
    var col = clamp(Math.floor((event.clientX - rect.left) /
                               rect.width * 6), 0, 5);
    var row = clamp(Math.floor((event.clientY - rect.top) /
                               rect.height * 5), 0, 4);
    rubCell(row * 6 + col);
  }
  function crankAngle(event) {
    var stone = active.container.querySelector(".mg3-stone");
    if (!stone) return null;
    var rect = stone.getBoundingClientRect();
    var dx = event.clientX - (rect.left + rect.width / 2);
    var dy = event.clientY - (rect.top + rect.height / 2);
    if (Math.hypot(dx, dy) < 26) return null; /* cerca del eje no gira */
    return Math.atan2(dy, dx) * 180 / Math.PI;
  }
  function crankMove(event) {
    var st = active.state;
    var angle = crankAngle(event);
    var now = performance.now();
    if (angle == null || st.lastCrankAngle == null) {
      st.lastCrankAngle = angle;
      st.lastCrankAt = now;
      return;
    }
    var delta = angle - st.lastCrankAngle;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    st.lastCrankAngle = angle;
    var elapsed = Math.max(0, (now - st.lastCrankAt) / 1000);
    st.lastCrankAt = now;
    if (delta > 0) {
      /* Tope de velocidad: ni la muela más rápida pasa de una
         vuelta en 1,5 s, para que cueste parecido a los demás. */
      addCrank(Math.min(delta, elapsed * 240 + 2));
      paint();
    } else if (delta < -14) {
      st.status = "En el sentido de la flecha ↻.";
      paint();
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
               leak: st.leak ? { x: st.leak.x, y: st.leak.y } : null,
               seal: st.seal == null ? null : st.seal,
               depth: st.depth == null ? null : st.depth,
               bucketX: st.bucketX == null ? null : st.bucketX,
               stones: st.stones ? st.stones.map(function (s) {
                 return { depth: s.depth, x: s.x, passed: s.passed };
               }) : null,
               remaining: st.remaining ? st.remaining.slice() : null,
               stall: st.stall ? st.stall.map(function (s) {
                 return { uid: s.uid, product: s.product };
               }) : null,
               dirt: st.dirt ? st.dirt.slice() : null,
               cleanPanes: st.dirt
                 ? st.dirt.filter(function (d) { return d === 0; }).length
                 : null,
               tune: st.tune == null ? null : st.tune,
               tuneTarget: st.tuneTarget == null ? null : st.tuneTarget,
               tuneHold: st.tuneHold == null ? null : st.tuneHold,
               flamePhase: st.flamePhase || null,
               shielding: !!st.shielding,
               smoke: st.smoke == null ? null : st.smoke,
               angle: st.angle == null ? null : st.angle,
               sieve: st.sieve == null ? null : st.sieve,
               cartX: st.cartX == null ? null : st.cartX,
               falling: st.falling ? st.falling.map(function (f) {
                 return { x: f.x, y: f.y, type: f.type };
               }) : null,
               sackCurrent: st.sackCurrent == null ? null : st.sackCurrent,
               sackTarget: st.sackTarget == null ? null : st.sackTarget,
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

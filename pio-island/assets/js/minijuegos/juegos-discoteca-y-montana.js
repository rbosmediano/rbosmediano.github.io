"use strict";
/* Pio Island · Atrapa el maiz, Memoria, Concurso de baile y Desciende
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ----- 🌽 Atrapa el maíz -----
   Ya no se tocan los maíces: mueves a tu pollito de lado a lado
   para agarrarlos con su cesta. En pantalla táctil se arrastra
   con el dedo (o se mantienen los botones ← →) y con teclado se
   usan las flechas izquierda/derecha (o A/D). */
var CATCH_SECONDS = 20, CATCH_MAX_PRIZE = 40; /* 2 ₥ por punto; el dorado vale 2 puntos */
function cleanupCatch() {
  clearTimeout(catchGame.spawnTimer); catchGame.spawnTimer = null;
  if (catchGame.tickTimer) { clearInterval(catchGame.tickTimer); catchGame.tickTimer = null; }
  if (catchGame.raf) { cancelAnimationFrame(catchGame.raf); catchGame.raf = null; }
  catchGame.corns.forEach(function (corn) { corn.el.remove(); });
  catchGame.corns = [];
  catchGame.keys.left = false; catchGame.keys.right = false;
  catchGame.pointerId = null; catchGame.moving = false;
  ["#catchLeftBtn", "#catchRightBtn"].forEach(function (sel) {
    var b = $(sel); if (b) b.classList.remove("on");
  });
  var scene = $("#catchScene");
  if (scene) scene.querySelectorAll(".falling-corn,.catch-pop")
    .forEach(function (el) { el.remove(); });
  var chick = $("#catchChick");
  if (chick) chick.classList.remove("moving");
}
function catchSceneSize() {
  var scene = $("#catchScene");
  return { w: scene.clientWidth || 320, h: scene.clientHeight || 300 };
}
function renderCatchChick() {
  var size = catchSceneSize();
  var half = 46 / size.w;
  catchGame.chickX = clamp(catchGame.chickX, half, 1 - half);
  catchGame.targetX = clamp(catchGame.targetX, half, 1 - half);
  var chick = $("#catchChick");
  chick.style.transform = "translateX(" + (catchGame.chickX * size.w) +
    "px) translateX(-50%)";
  chick.classList.toggle("moving", !!catchGame.moving &&
    catchGame.state === "running");
  $("#catchChickArt").classList.toggle("face-left", catchGame.facing < 0);
}
function setupCatch() {
  cleanupCatch();
  catchGame.state = "idle"; catchGame.score = 0; catchGame.caught = 0;
  catchGame.rewarded = false;
  catchGame.chickX = 0.5; catchGame.targetX = 0.5; catchGame.facing = 1; catchGame.vel = 0;
  $("#catchChickArt").innerHTML = chickSVG(me.color, me.accs, false, 2);
  $("#catchTimerFill").style.width = "100%";
  $("#catchStatus").textContent = "🌽 Mueve a tu pollito con el dedo, los botones ← → o las flechas. Cada maíz, 2 ₥; el dorado, doble.";
  $("#catchBtn").textContent = "Empezar: ¡que llueva maíz!";
  renderCatchChick();
}
function startCatch() {
  if (catchGame.state === "running") return;
  if (catchGame.state === "finished" && performance.now() - catchGame.finishedAt < 1100) return;
  cleanupCatch();
  catchGame.state = "running"; catchGame.score = 0; catchGame.caught = 0;
  catchGame.rewarded = false;
  catchGame.chickX = 0.5; catchGame.targetX = 0.5; catchGame.facing = 1; catchGame.vel = 0;
  catchGame.endsAt = performance.now() + CATCH_SECONDS * 1000;
  catchGame.lastFrame = performance.now();
  catchGame.nextSpawnAt = catchGame.lastFrame + 320;
  $("#catchBtn").textContent = "← → ¡Muévete y atrapa! 🌽";
  sfx("go");
  renderCatchChick();
  catchTick();
  catchGame.raf = requestAnimationFrame(catchFrame);
  try { $("#catchScene").focus({ preventScroll: true }); } catch (e) {}
}
function catchTick() {
  if (catchGame.state !== "running") return;
  var left = Math.max(0, catchGame.endsAt - performance.now());
  $("#catchTimerFill").style.width = (left / (CATCH_SECONDS * 10)) + "%";
  $("#catchStatus").textContent = "⏱ " + Math.ceil(left / 1000) + "s · " +
    maizAmount(Math.min(CATCH_MAX_PRIZE, catchGame.score * 2)) + " · ← → muévete para agarrarlos";
  if (left <= 0) finishCatch();
}
/* El pollito persigue el dedo/ratón o corre con las flechas,
   siempre de lado a lado por el suelo de la escena */
function updateCatchChick(dt) {
  var before = catchGame.chickX;
  var dir = (catchGame.keys.right ? 1 : 0) - (catchGame.keys.left ? 1 : 0);
  /* Velocidad con inercia: arranca y frena deslizando, y al
     seguir el dedo llega sin pasarse ni temblar */
  if (catchGame.vel === undefined) catchGame.vel = 0;
  var wantVel;
  if (dir) {
    catchGame.targetX = catchGame.chickX;
    wantVel = dir * 0.92;
  } else {
    wantVel = clamp((catchGame.targetX - catchGame.chickX) * 7.5, -1.6, 1.6);
    if (Math.abs(catchGame.targetX - catchGame.chickX) < 0.002) wantVel = 0;
  }
  catchGame.vel += (wantVel - catchGame.vel) * (1 - Math.exp(-dt * 11));
  catchGame.chickX += catchGame.vel * dt;
  if (catchGame.vel > 0.05) catchGame.facing = 1;
  else if (catchGame.vel < -0.05) catchGame.facing = -1;
  var size = catchSceneSize(), half = 46 / size.w;
  catchGame.chickX = clamp(catchGame.chickX, half, 1 - half);
  catchGame.moving = Math.abs(catchGame.chickX - before) > 0.0004;
  renderCatchChick();
}
function renderCorn(corn) {
  var size = catchSceneSize();
  corn.el.style.transform = "translate(-50%,0) translate(" +
    (corn.x * size.w) + "px," + corn.y + "px) rotate(" + corn.rot + "deg)";
}
function spawnCorn() {
  if (catchGame.state !== "running" || mgOpen !== "catch") return;
  var scene = $("#catchScene");
  var rainbow = Math.random() < 0.045;
  var golden = !rainbow && Math.random() < 0.12;
  var el = document.createElement("span");
  el.className = "falling-corn" + (rainbow ? " rainbow" :
    golden ? " golden" : "");
  el.textContent = "🌽";
  el.setAttribute("aria-hidden", "true");
  scene.appendChild(el);
  var slow = (!animationsOn || reducedMotion()) ? 1.35 : 1;
  var corn = {
    el: el, x: rand(0.07, 0.93), y: -64,
    value: rainbow ? 3 : golden ? 2 : 1, golden: golden,
    rainbow: rainbow,
    duration: (rainbow ? rand(1800, 2300) :
      golden ? rand(2050, 2600) : rand(2350, 3300)) * slow,
    rot: rand(-14, 14), spin: rand(-38, 38)
  };
  catchGame.corns.push(corn);
  renderCorn(corn);
}
function catchPop(text, x, y) {
  var scene = $("#catchScene");
  var pop = document.createElement("span");
  pop.className = "catch-pop";
  pop.textContent = text;
  pop.style.left = x + "px";
  pop.style.top = y + "px";
  scene.appendChild(pop);
  pop.animate([
    { transform: "translate(-50%,-50%) scale(.8)", opacity: 1 },
    { transform: "translate(-50%,-150%) scale(1.15)", opacity: 0 }
  ], { duration: 650, easing: "ease-out" }).onfinish = function () { pop.remove(); };
  setTimeout(function () { pop.remove(); }, 900);
}
function updateCorns(dt) {
  var size = catchSceneSize();
  var chickPx = catchGame.chickX * size.w;
  for (var i = catchGame.corns.length - 1; i >= 0; i--) {
    var corn = catchGame.corns[i];
    corn.y += (size.h + 90) / (corn.duration / 1000) * dt;
    corn.rot += corn.spin * dt;
    renderCorn(corn);
    var cornPx = corn.x * size.w, centerY = corn.y + 29;
    /* Agarrado: el maíz llega a la cesta/cabeza del pollito */
    if (centerY >= size.h - 122 && centerY <= size.h - 28 &&
        Math.abs(cornPx - chickPx) <= 47) {
      catchGame.corns.splice(i, 1);
      corn.el.remove();
      catchGame.caught += 1;
      catchGame.score += corn.value;
      sfx(corn.rainbow || corn.golden ? "sparkle" : "pop");
      catchPop("+" + maizAmount(corn.value * 2), chickPx, size.h - 112);
      catchTick();
      if (catchGame.state !== "running") return;
    } else if (corn.y > size.h - 34) {
      /* Se escapó: cae al suelo y desaparece */
      catchGame.corns.splice(i, 1);
      corn.el.remove();
      catchPop("💨", cornPx, size.h - 24);
    }
  }
}
function catchFrame() {
  if (catchGame.state !== "running") { catchGame.raf = null; return; }
  /* Mismo reloj que el resto del juego: el sello de rAF y
     performance.now() no coinciden en algunos navegadores */
  var now = performance.now();
  var dt = Math.min(0.05, Math.max(0, (now - catchGame.lastFrame) / 1000));
  catchGame.lastFrame = now;
  updateCatchChick(dt);
  if (now >= catchGame.nextSpawnAt) {
    spawnCorn();
    /* Cada vez llueve un poco más rápido */
    var elapsed = CATCH_SECONDS * 1000 -
      Math.max(0, catchGame.endsAt - now);
    var gap = clamp(840 - elapsed / 55, 540, 840) * rand(0.8, 1.12);
    catchGame.nextSpawnAt = now + gap;
  }
  updateCorns(dt);
  if (catchGame.state !== "running") { catchGame.raf = null; return; }
  catchTick();
  if (catchGame.state === "running")
    catchGame.raf = requestAnimationFrame(catchFrame);
  else catchGame.raf = null;
}
function finishCatch() {
  if (catchGame.state !== "running" || catchGame.rewarded) return;
  catchGame.rewarded = true; /* una sola recompensa por lluvia */
  catchGame.state = "finished";
  catchGame.finishedAt = performance.now();
  cleanupCatch();
  $("#catchTimerFill").style.width = "0%";
  var prize = Math.min(CATCH_MAX_PRIZE, catchGame.score * 2);
  catchPlayed += 1;
  store.set("catchPlayed", catchPlayed);
  if (catchGame.score > catchBest) {
    catchBest = catchGame.score;
    store.set("catchBest", catchBest);
  }
  if (prize > 0) {
    awardMaiz(prize, true, $("#catchScene"));
    setTimeout(function () { sfx("coin"); }, 720);
  }
  sfx("fanfare");
  stampEvent("catch", { caught: catchGame.caught });
  $("#catchStatus").textContent = prize > 0
    ? "🎉 ¡Has atrapado " + catchGame.caught + " maíces! +" + maizAmount(prize) +
      (catchGame.score * 2 > CATCH_MAX_PRIZE ? " (el premio máximo es " + CATCH_MAX_PRIZE + ")" : "")
    : "🌧️ ¡Uy, se escaparon todos! Mueve a tu pollito bajo la lluvia y la próxima es tuya.";
  $("#catchBtn").textContent = "Otra lluvia de maíz";
  showBubble(me, "🌽 ¡He atrapado " + catchGame.caught + " maíces!", 3200);
  renderMgRecords();
}
/* Controles táctiles/de ratón: arrastrar mueve al pollito y los
   botones ← → se mantienen pulsados para correr a ese lado */
function catchTargetFromClientX(clientX) {
  var rect = $("#catchScene").getBoundingClientRect();
  if (!rect.width) return;
  var size = catchSceneSize(), half = 46 / size.w;
  catchGame.targetX = clamp((clientX - rect.left) / rect.width, half, 1 - half);
  if (catchGame.state !== "running") {
    catchGame.chickX = catchGame.targetX;
    renderCatchChick();
  }
}
$("#catchScene").addEventListener("pointerdown", function (e) {
  if (mgOpen !== "catch") return;
  if (e.target.closest && e.target.closest(".catch-move-btn")) return;
  e.preventDefault();
  catchGame.pointerId = e.pointerId;
  try { this.setPointerCapture(e.pointerId); } catch (err) {}
  catchTargetFromClientX(e.clientX);
});
$("#catchScene").addEventListener("pointermove", function (e) {
  if (mgOpen !== "catch" || catchGame.pointerId !== e.pointerId) return;
  e.preventDefault();
  catchTargetFromClientX(e.clientX);
});
["pointerup", "pointercancel"].forEach(function (type) {
  $("#catchScene").addEventListener(type, function (e) {
    if (catchGame.pointerId === e.pointerId) catchGame.pointerId = null;
  });
});
function bindCatchMoveBtn(sel, dir) {
  var btn = $(sel);
  function on(e) {
    e.preventDefault(); e.stopPropagation();
    catchGame.keys[dir] = true;
    btn.classList.add("on");
    try { btn.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function off(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    catchGame.keys[dir] = false;
    btn.classList.remove("on");
  }
  btn.addEventListener("pointerdown", on);
  btn.addEventListener("pointerup", off);
  btn.addEventListener("pointercancel", off);
  btn.addEventListener("lostpointercapture", function () { off(null); });
  btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
}
bindCatchMoveBtn("#catchLeftBtn", "left");
bindCatchMoveBtn("#catchRightBtn", "right");
window.addEventListener("resize", function () {
  if (mgOpen !== "catch") return;
  renderCatchChick();
  catchGame.corns.forEach(renderCorn);
});

/* ----- 🃏 Memoria de la isla ----- */
var MEMORY_PAIRS = [
  { icon: "fish", label: "pez" }, { icon: "corn", label: "maíz" },
  { icon: "snow", label: "copo de nieve" }, { icon: "heart", label: "corazón" },
  { icon: "star", label: "estrella" }, { icon: "coffee", label: "café" }
];
function cleanupMemory() {
  memory.timers.forEach(clearTimeout);
  memory.timers = [];
  if (memory.watchTimer) { clearInterval(memory.watchTimer); memory.watchTimer = null; }
}
function shuffledMemoryDeck() {
  var deck = MEMORY_PAIRS.concat(MEMORY_PAIRS).map(function (c) { return c.icon; });
  for (var i = deck.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
  }
  return deck;
}
function memoryPair(icon) {
  for (var i = 0; i < MEMORY_PAIRS.length; i++)
    if (MEMORY_PAIRS[i].icon === icon) return MEMORY_PAIRS[i];
  return MEMORY_PAIRS[0];
}
function buildMemoryBoard(deckIcons, enabled) {
  var grid = $("#memoryGrid");
  grid.innerHTML = "";
  grid.classList.remove("rival-turn");
  memory.cards = deckIcons.map(function (icon, idx) {
    var pair = memoryPair(icon);
    var b = document.createElement("button");
    b.type = "button";
    b.className = "mem-card";
    b.dataset.icon = pair.icon;
    b.dataset.label = pair.label;
    b.dataset.idx = String(idx);
    b.disabled = !enabled;
    b.setAttribute("aria-label", "Carta tapada");
    b.innerHTML = '<span class="mem-face" aria-hidden="true">🐣</span>';
    b.addEventListener("click", function () { flipMemoryCard(b); });
    grid.appendChild(b);
    return b;
  });
}
function setupMemoryLobby() {
  cleanupMemory();
  memory.state = "lobby"; memory.mode = "lobby"; memory.rewarded = false;
  memory.moves = 0; memory.matched = 0; memory.open = []; memory.lock = false;
  $("#memoryView").classList.add("lobby-open");
  buildMemoryBoard(shuffledMemoryDeck(), false);
  $("#memoryStatus").textContent =
    "🃏 Memoria 1 contra 1 en línea: por turnos, quien encuentre más parejas gana 30 " + MAIZ_SYMBOL + ".";
  startLobby("memory");
  syncMemoryLobbyButtons();
}
function syncMemoryLobbyButtons() {
  var btn = $("#memoryBtn"), alt = $("#memorySoloBtn");
  if (!btn || !alt) return;
  if (memory.mode === "lobby" && lobbyIsWaiting("memory")) {
    btn.style.display = "none";
    alt.style.display = "";
    alt.textContent = "🃏 Jugar en solitario";
  } else if (memory.mode === "online" && memory.state === "playing") {
    btn.style.display = "none";
    alt.style.display = "none";
  } else if (memory.state === "finished") {
    btn.style.display = "";
    btn.textContent = memory.mode === "online"
      ? "Otra partida en línea" : "Otra partida";
    alt.style.display = "";
    alt.textContent = memory.mode === "online"
      ? "🃏 Jugar en solitario" : "🌐 Buscar rival en línea";
  } else {
    btn.style.display = "";
    alt.style.display = "";
    alt.textContent = "🌐 Buscar rival en línea";
  }
}
function memoryMainButton() {
  if (memory.mode === "online" && memory.state === "finished")
    setupMemoryLobby();
  else if (memory.mode !== "lobby") dealMemory();
}
function dealMemory() {
  stopLobby(true);
  cleanupMemory();
  memory.state = "playing"; memory.mode = "solo";
  memory.moves = 0; memory.matched = 0;
  memory.open = []; memory.lock = false; memory.startedAt = 0;
  memory.rewarded = false;
  $("#memoryView").classList.remove("lobby-open");
  buildMemoryBoard(shuffledMemoryDeck(), true);
  $("#memoryStatus").textContent = "Encuentra las 6 parejas 🃏 Voltea dos cartas cada vez.";
  $("#memoryBtn").textContent = "Barajar de nuevo";
  syncMemoryLobbyButtons();
}
function beginOnlineMemory(players, extra) {
  cleanupMemory();
  var rivalId = players.filter(function (id) { return id !== myId; })[0];
  memory.mode = "online"; memory.state = "playing";
  memory.room = lobby ? lobby.room : null;
  memory.rivalId = rivalId;
  memory.rivalName = lobbyPlayerInfo(rivalId).name;
  memory.turn = extra && extra.first ? extra.first : players[0];
  memory.scores = {};
  memory.scores[myId] = 0;
  memory.scores[rivalId] = 0;
  memory.moves = 0; memory.matched = 0;
  memory.open = []; memory.lock = false; memory.rewarded = false;
  memory.startedAt = performance.now();
  memory.lastMoveAt = Date.now();
  $("#memoryView").classList.remove("lobby-open");
  buildMemoryBoard(extra && extra.deck ? extra.deck : shuffledMemoryDeck(), true);
  renderLobby();
  updateMemoryTurnUI();
  syncMemoryLobbyButtons();
  sfx("sparkle");
  /* Si el rival se va o no mueve en 45 s, ganas por abandono:
     nadie se queda bloqueado esperando */
  memory.watchTimer = setInterval(function () {
    if (memory.mode !== "online" || memory.state !== "playing") return;
    if (!actors[memory.rivalId])
      finishMemoryOnline(true, memory.rivalName + " se ha ido de la isla…");
    else if (memory.turn === memory.rivalId &&
             Date.now() - memory.lastMoveAt > 45000)
      finishMemoryOnline(true, memory.rivalName + " no mueve…");
  }, 1500);
}
function updateMemoryTurnUI() {
  if (memory.mode !== "online") return;
  var mine = memory.turn === myId;
  $("#memoryGrid").classList.toggle("rival-turn", !mine);
  $("#memoryStatus").textContent =
    (mine ? "🃏 Tu turno: busca una pareja. "
          : "🃏 Turno de " + memory.rivalName + "… ") +
    "Tú " + memory.scores[myId] + " · " + memory.rivalName + " " +
    memory.scores[memory.rivalId];
}
function flipMemoryCard(card) {
  if (memory.state !== "playing" || memory.lock) return;
  if (card.classList.contains("up") || card.classList.contains("done")) return;
  if (memory.mode === "online") {
    if (memory.turn !== myId) return;
    lobbySend({ k: "flip", room: memory.room, i: Number(card.dataset.idx) });
    applyMemoryFlip(card, true);
    return;
  }
  if (!memory.startedAt) memory.startedAt = performance.now();
  card.classList.add("up");
  card.innerHTML = icoSpan(card.dataset.icon);
  card.setAttribute("aria-label", "Carta: " + card.dataset.label);
  sfx("pop");
  memory.open.push(card);
  if (memory.open.length < 2) return;
  memory.moves += 1;
  var a = memory.open[0], b = memory.open[1];
  memory.open = [];
  if (a.dataset.icon === b.dataset.icon) {
    a.classList.add("done"); b.classList.add("done");
    a.disabled = true; b.disabled = true;
    memory.matched += 1;
    sfx("sparkle");
    if (memory.matched >= MEMORY_PAIRS.length) finishMemory();
    else $("#memoryStatus").textContent = "✨ ¡Pareja de " + a.dataset.label + "! " +
      memory.matched + " de " + MEMORY_PAIRS.length + " · " + memory.moves + " intentos";
  } else {
    memory.lock = true;
    $("#memoryStatus").textContent = "🃏 Esas no son pareja… " + memory.moves +
      (memory.moves === 1 ? " intento" : " intentos");
    memory.timers.push(setTimeout(function () {
      [a, b].forEach(function (c) {
        c.classList.remove("up");
        c.innerHTML = '<span class="mem-face" aria-hidden="true">🐣</span>';
        c.setAttribute("aria-label", "Carta tapada");
      });
      memory.lock = false;
    }, 820));
  }
}
/* Una carta volteada en la partida 1 contra 1, tuya o del rival:
   los dos tableros aplican la misma jugada y quedan iguales */
function applyMemoryFlip(card, byMe) {
  if (memory.state !== "playing" || memory.lock) return;
  if (card.classList.contains("up") || card.classList.contains("done")) return;
  memory.lastMoveAt = Date.now();
  card.classList.add("up");
  card.innerHTML = icoSpan(card.dataset.icon);
  card.setAttribute("aria-label", "Carta: " + card.dataset.label);
  sfx("pop");
  memory.open.push(card);
  if (memory.open.length < 2) return;
  var a = memory.open[0], b = memory.open[1];
  memory.open = [];
  var flipper = byMe ? myId : memory.rivalId;
  if (a.dataset.icon === b.dataset.icon) {
    a.classList.add("done", byMe ? "mine-done" : "rival-done");
    b.classList.add("done", byMe ? "mine-done" : "rival-done");
    a.disabled = true; b.disabled = true;
    memory.matched += 1;
    memory.scores[flipper] += 1;
    sfx("sparkle");
    if (memory.matched >= MEMORY_PAIRS.length) { finishMemoryOnline(false); return; }
    $("#memoryStatus").textContent = "✨ " +
      (byMe ? "¡Pareja tuya! Sigues tú. " : "Pareja de " + memory.rivalName + ". Sigue él. ") +
      "Tú " + memory.scores[myId] + " · " + memory.rivalName + " " +
      memory.scores[memory.rivalId];
  } else {
    memory.lock = true;
    memory.timers.push(setTimeout(function () {
      [a, b].forEach(function (c) {
        c.classList.remove("up");
        c.innerHTML = '<span class="mem-face" aria-hidden="true">🐣</span>';
        c.setAttribute("aria-label", "Carta tapada");
      });
      memory.lock = false;
      memory.turn = byMe ? memory.rivalId : myId;
      memory.lastMoveAt = Date.now();
      updateMemoryTurnUI();
    }, 900));
  }
}
function finishMemoryOnline(forfeit, reason) {
  if (memory.mode !== "online" || memory.state !== "playing" ||
      memory.rewarded) return;
  memory.rewarded = true;
  memory.state = "finished";
  memory.finishedAt = performance.now();
  cleanupMemory();
  var mine = memory.scores[myId], theirs = memory.scores[memory.rivalId];
  var win = forfeit || mine > theirs;
  var draw = !forfeit && mine === theirs;
  var prize = win ? 30 : draw ? 20 : 10;
  memoryDone += 1;
  store.set("memoryDone", memoryDone);
  awardMaiz(prize, true, $("#memoryGrid"));
  sfx("fanfare");
  setTimeout(function () { sfx("coin"); }, 720);
  stampEvent("memory", { moves: 99 });
  $("#memoryStatus").textContent = forfeit
    ? "🏆 " + (reason || "Tu rival se ha ido…") + " ¡Ganas tú! +" + maizAmount(prize)
    : win
      ? "🎉 ¡Has ganado " + mine + " a " + theirs + "! +" + maizAmount(prize)
      : draw
        ? "🤝 ¡Empate " + mine + " a " + theirs + "! +" + maizAmount(prize) + " para cada uno"
        : "🃏 " + memory.rivalName + " gana " + theirs + " a " + mine +
          ". +" + maizAmount(prize) + " por jugar. ¡La revancha es tuya!";
  showBubble(me, win ? "🃏 ¡He ganado a la Memoria!" : "🃏 ¡Qué memoria!", 3200);
  if (lobby && lobby.game === "memory") stopLobby(false);
  renderMgRecords();
  syncMemoryLobbyButtons();
}
function finishMemory() {
  if (memory.state !== "playing" || memory.rewarded) return;
  memory.rewarded = true; /* una sola recompensa por partida */
  memory.state = "finished";
  memory.finishedAt = performance.now();
  var moves = memory.moves;
  var prize = moves <= 9 ? 35 : moves <= 12 ? 30 : moves <= 16 ? 25 : 20;
  var seconds = Math.max(1, Math.round((performance.now() - memory.startedAt) / 1000));
  memoryDone += 1;
  store.set("memoryDone", memoryDone);
  if (!memoryBest || moves < memoryBest) {
    memoryBest = moves;
    store.set("memoryBest", memoryBest);
  }
  awardMaiz(prize, true, $("#memoryGrid"));
  sfx("fanfare");
  setTimeout(function () { sfx("coin"); }, 720);
  stampEvent("memory", { moves: moves });
  $("#memoryStatus").textContent = "🎉 ¡Todas las parejas en " + moves + " intentos y " +
    seconds + "s! +" + maizAmount(prize);
  showBubble(me, "🃏 ¡Memoria completada en " + moves + " intentos!", 3200);
  renderMgRecords();
  syncMemoryLobbyButtons();
}

/* ----- 🪩 Concurso de baile (Discoteca) -----
   Flechas de colores caen por cuatro carriles al ritmo de la
   música: pulsa ← ↑ ↓ → (botones táctiles o teclado) cuando
   cada flecha llegue a su casilla. Perfecto 100, bien 60 y
   bonus por combo. 1 contra 1 en línea con la misma canción
   para los dos (el anfitrión manda la secuencia) y marcador
   en directo; sin rival, bailas contra un bot. Ganar da 30 ₥. */
var dance = { state: "idle", mode: "lobby", room: null, rivalId: null,
  rivalName: "", score: 0, rivalScore: 0, combo: 0, bestCombo: 0,
  notes: [], judged: 0, rewarded: false, finishedAt: 0,
  myDone: false, rivalDone: false, timers: [], raf: null,
  watchTimer: null, lastRivalAt: 0, musicStopped: false,
  /* Un solo reloj para música, flechas y juicio: BPM fijo,
     cada nota cae durante 3 pulsos y llega en un pulso. */
  bpm: 112, beatMs: 60000 / 112, travelMs: 3 * 60000 / 112,
  intervalMs: 60000 / 112, perfStart: 0, musicTimer: null,
  nextBeat: 0, lastBeatShown: -1 };
var DANCE_ARROWS = ["←", "↑", "↓", "→"];
var DANCE_TILTS = ["tilt-left", "tilt-up", "tilt-down", "tilt-right"];
var DANCE_TOTAL = 28;
function danceChart() {
  var steps = "", last = -1, run = 0;
  for (var i = 0; i < DANCE_TOTAL; i++) {
    var d = Math.floor(Math.random() * 4);
    if (d === last && run >= 2) d = (d + 1 + Math.floor(Math.random() * 3)) % 4;
    run = d === last ? run + 1 : 1;
    last = d;
    steps += String(d);
  }
  return steps;
}
function cleanupDance() {
  dance.timers.forEach(clearTimeout);
  dance.timers = [];
  if (dance.musicTimer) { clearInterval(dance.musicTimer); dance.musicTimer = null; }
  var track = $("#danceTrack");
  if (track) track.style.removeProperty("--beat-scale");
  if (dance.raf) { cancelAnimationFrame(dance.raf); dance.raf = null; }
  if (dance.watchTimer) { clearInterval(dance.watchTimer); dance.watchTimer = null; }
  dance.notes.forEach(function (n) { if (n.el) n.el.remove(); });
  dance.notes = [];
  if (dance.state === "playing" || dance.state === "countdown")
    dance.state = "idle";
  var cd = $("#danceCountdown");
  if (cd) cd.className = "";
  if (dance.musicStopped) {
    dance.musicStopped = false;
    if (entered && musicOn) startMusic(me.zone);
  }
}
function danceSceneReset(rivalInfo) {
  $("#danceMyChick").innerHTML = chickSVG(me.color, me.accs, false, 2);
  $("#danceMyName").textContent = me.name + " (tú)";
  if (rivalInfo) {
    $("#danceRivalChick").innerHTML =
      chickSVG(rivalInfo.color, rivalInfo.accs, false, 2);
    $("#danceRivalName").textContent = rivalInfo.name;
  } else {
    $("#danceRivalChick").innerHTML = chickSVG("crema", emptyAccs(), false, 2);
    $("#danceRivalName").textContent = "¿Quién será?";
  }
  ["#danceMySide", "#danceRivalSide"].forEach(function (sel) {
    $(sel).classList.remove("bounce", "stumble",
      "tilt-left", "tilt-up", "tilt-down", "tilt-right");
  });
  document.querySelectorAll("#danceTrack .dance-note")
    .forEach(function (el) { el.remove(); });
  document.querySelectorAll("#danceTrack .dance-target")
    .forEach(function (el) { el.className = "dance-target"; });
  $("#danceCountdown").className = "";
  $("#danceProgressFill").style.width = "0%";
  updateDanceUI("");
}
function updateDanceUI(judgeText) {
  $("#danceMyScore").textContent = dance.score;
  $("#danceRivalScore").textContent = dance.rivalScore;
  $("#danceCombo").textContent = dance.combo >= 3
    ? "🔥 Combo ×" + dance.combo : "";
  if (judgeText !== undefined) {
    var j = $("#danceJudge");
    j.textContent = judgeText;
    if (judgeText && animationsOn && !reducedMotion()) {
      j.classList.remove("pop");
      void j.offsetWidth;
      j.classList.add("pop");
    }
  }
  $("#danceProgressFill").style.width =
    Math.round(dance.judged / DANCE_TOTAL * 100) + "%";
}
function setupDanceLobby() {
  cleanupDance();
  dance.state = "lobby"; dance.mode = "lobby"; dance.rewarded = false;
  dance.score = 0; dance.rivalScore = 0; dance.combo = 0;
  dance.bestCombo = 0; dance.judged = 0;
  dance.myDone = false; dance.rivalDone = false;
  danceSceneReset(null);
  $("#danceStatus").textContent =
    "🪩 Concurso de baile 1 contra 1: sigue las flechas al ritmo y suma más que tu rival. Ganar da 30 " + MAIZ_SYMBOL + ".";
  $("#danceBtn").style.display = "none";
  startLobby("dance");
  syncDanceLobbyButtons();
}
function syncDanceLobbyButtons() {
  var alt = $("#danceBotBtn"), pad = $("#dancePad");
  if (!alt || !pad) return;
  var playing = dance.state === "playing" || dance.state === "countdown";
  pad.style.display = playing ? "" : "none";
  if (dance.mode === "lobby" && lobbyIsWaiting("dance")) {
    alt.style.display = "";
    alt.textContent = "🤖 Bailar contra un bot";
  } else if (dance.state === "finished") {
    alt.style.display = "";
    alt.textContent = dance.mode === "online"
      ? "🤖 Bailar contra un bot" : "🌐 Buscar rival en línea";
  } else {
    alt.style.display = "none";
  }
}
function beginDance(mode, rivalInfo, rivalId, steps) {
  cleanupDance();
  dance.mode = mode;
  dance.state = "countdown";
  dance.room = lobby ? lobby.room : null;
  dance.rivalId = rivalId || null;
  dance.rivalName = rivalInfo.name;
  dance.score = 0; dance.rivalScore = 0; dance.combo = 0;
  dance.bestCombo = 0; dance.judged = 0; dance.rewarded = false;
  dance.myDone = false; dance.rivalDone = false;
  dance.lastRivalAt = Date.now();
  var chart = (typeof steps === "string" && /^[0-3]{16,40}$/.test(steps))
    ? steps : danceChart();
  dance.notes = chart.split("").map(function (ch, i) {
    return { lane: Number(ch), idx: i, hitAt: 0, judged: false, el: null };
  });
  danceSceneReset(rivalInfo);
  $("#danceBtn").style.display = "none";
  renderLobby();
  $("#danceStatus").textContent = "🎵 ¡Prepárate, " + me.name +
    "! Pulsa ← ↑ ↓ → cuando cada flecha llegue a su casilla.";
  syncDanceLobbyButtons();
  /* Cuenta atrás en el mismo compás que la canción:
     3, 2, 1… ¡a bailar!, un número por pulso. */
  var slowCount = (!animationsOn || reducedMotion());
  dance.bpm = slowCount ? 96 : 112;
  dance.beatMs = 60000 / dance.bpm;
  dance.intervalMs = dance.beatMs;
  dance.travelMs = dance.beatMs * 3;
  var cd = $("#danceCountdown");
  ["3", "2", "1", "¡A bailar! 🪩"].forEach(function (label, i) {
    dance.timers.push(setTimeout(function () {
      if (mgOpen !== "dance" || dance.state !== "countdown") return;
      cd.textContent = label;
      cd.className = "show";
      danceCountSound(i === 3);
      if (i === 3) {
        dance.timers.push(setTimeout(function () { cd.className = ""; },
          Math.round(dance.beatMs * 0.9)));
        startDanceChart();
      }
    }, Math.round(dance.beatMs * i)));
  });
  if (mode === "online") {
    dance.watchTimer = setInterval(function () {
      if (dance.mode !== "online" || dance.state === "finished" ||
          dance.state === "idle" || dance.state === "lobby") return;
      if (!actors[dance.rivalId])
        finishDance(true, dance.rivalName + " se ha ido de la isla…");
      else if (dance.myDone && !dance.rivalDone &&
               Date.now() - dance.lastRivalAt > 20000)
        finishDance(true, dance.rivalName + " no termina su baile…");
    }, 1500);
  }
}
function beginOnlineDance(players, extra) {
  var rivalId = players.filter(function (id) { return id !== myId; })[0];
  beginDance("online", lobbyPlayerInfo(rivalId), rivalId,
    extra && extra.steps);
  sfx("sparkle");
}
function beginBotDance() {
  stopLobby(true);
  var d = pick(BOT_DEFS);
  beginDance("bot", { name: d.name, color: d.color,
    accs: normalizeAccs(d.accs) }, null, null);
  $("#danceStatus").textContent = "🤖 " + d.name +
    " sale a la pista contigo. ¡Que gane el mejor baile!";
}
/* La canción del concurso, suave y al compás: bajo redondo en
   cada pulso, acorde cálido por compás, un brillo bajito a
   contratiempo y melodía de triángulo solo en algunos pulsos.
   Nada de ondas cuadradas ni pitidos: se puede bailar sin
   que canse el oído. Cada nota de la pista llega a su casilla
   exactamente en un pulso de esta canción. */
function danceCountSound(go) {
  if (!sfxReady()) return;
  tone(go ? 784 : 523, audioCtx.currentTime + 0.01, go ? 0.34 : 0.2,
    "triangle", 0.04, "sfx");
}
function danceScheduleBeat(k, at) {
  if (!audioCtx) return;
  var beatSec = dance.beatMs / 1000;
  var bar = Math.floor(k / 4) % 4;
  var roots = [45, 41, 43, 45];            /* La, Fa, Sol, La */
  var chords = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [57, 60, 64]];
  /* Bajo en cada pulso: es el pulso que marcan las flechas */
  tone(midiHz(roots[bar]), at, 0.34, "sine", 0.055, "sfx");
  if (k % 4 === 0 || k % 4 === 2)
    tone(92, at, 0.16, "sine", 0.045, "sfx", 54);
  /* Acorde cálido al empezar cada compás */
  if (k % 4 === 0) {
    chords[bar].forEach(function (m) {
      tone(midiHz(m), at, beatSec * 3.8, "triangle", 0.016, "sfx");
    });
  }
  /* Brillo muy bajito a contratiempo */
  noiseHit(at + beatSec / 2, 0.05, 0.007, "highpass", 7000, 9000, "sfx");
  /* Melodía suave solo cuando ya caen flechas, un pulso sí y otro no */
  if (k >= 3 && k % 2 === 1) {
    var scale = [69, 72, 76, 79, 76, 72, 74, 72];
    var mel = scale[Math.floor((k - 3) / 2) % scale.length];
    tone(midiHz(mel), at, 0.3, "triangle", 0.024, "sfx");
  }
}
function danceMusicScheduler() {
  if (dance.state !== "playing" || document.hidden) return;
  var now = performance.now();
  var lastBeat = dance.notes.length + 3;
  while (dance.nextBeat <= lastBeat) {
    var beatPerf = dance.perfStart + dance.nextBeat * dance.beatMs;
    if (beatPerf < now - 90) { dance.nextBeat++; continue; }
    if (beatPerf > now + 230) break;
    if (musicOn && ensureAudio() && audioCtx.state === "running") {
      /* El mismo instante, en el reloj del audio */
      var at = audioCtx.currentTime + Math.max(0, (beatPerf - now) / 1000);
      danceScheduleBeat(dance.nextBeat, at);
    }
    dance.nextBeat++;
  }
}
function danceHitSound(perfect) {
  if (!sfxReady()) return;
  var t = audioCtx.currentTime + 0.01;
  tone(perfect ? 880 : 740, t, 0.16, "triangle",
    perfect ? 0.035 : 0.028, "sfx");
  if (perfect) tone(1175, t + 0.05, 0.2, "sine", 0.02, "sfx");
}
function startDanceChart() {
  if (dance.state !== "countdown") return;
  dance.state = "playing";
  /* Origen único: el pulso 0 es ahora + un respiro; la primera
     flecha aparece en el pulso 0 y llega en el pulso 3, y cada
     flecha siguiente llega un pulso después. */
  dance.perfStart = performance.now() + 280;
  dance.nextBeat = 0;
  dance.lastBeatShown = -1;
  dance.notes.forEach(function (n, i) {
    n.hitAt = dance.perfStart + (i + 3) * dance.beatMs;
  });
  if (musicOn) { stopMusic(); dance.musicStopped = true; ensureAudio(); }
  $("#danceStatus").textContent =
    "🪩 ¡A bailar! Cada flecha llega con el pulso: perfecto 100, bien 60 y bonus de combo 🔥";
  syncDanceLobbyButtons();
  danceMusicScheduler();
  dance.musicTimer = setInterval(danceMusicScheduler, 25);
  /* Baile del rival y marcador del bot, nota a nota */
  dance.notes.forEach(function (n, i) {
    var delay = Math.max(0, n.hitAt - performance.now());
    dance.timers.push(setTimeout(function () {
      if (dance.state !== "playing") return;
      danceSideBounce("#danceRivalSide", false);
    }, delay));
    if (dance.mode === "bot") {
      dance.timers.push(setTimeout(function () {
        if (dance.state !== "playing" && !dance.myDone) return;
        if (dance.state === "finished") return;
        var roll = Math.random();
        if (roll < 0.34) dance.rivalScore += 100 + Math.floor(rand(0, 20));
        else if (roll < 0.76) dance.rivalScore += 60 + Math.floor(rand(0, 14));
        else danceSideBounce("#danceRivalSide", true);
        updateDanceUI();
        if (i === dance.notes.length - 1) {
          dance.rivalDone = true;
          if (dance.myDone) finishDance(false);
        }
      }, delay + rand(-70, 130)));
    }
  });
  dance.raf = requestAnimationFrame(danceFrame);
}
function danceSideBounce(sel, stumble) {
  if (!animationsOn || reducedMotion()) return;
  var el = $(sel);
  el.classList.remove("bounce", "stumble");
  void el.offsetWidth;
  el.classList.add(stumble ? "stumble" : "bounce");
}
function danceTargetEl(lane) {
  return document.querySelector(
    '#danceTrack .dance-lane[data-lane="' + lane + '"] .dance-target');
}
function danceFlashTarget(lane, cls) {
  var el = danceTargetEl(lane);
  if (!el) return;
  el.className = "dance-target " + cls;
  setTimeout(function () {
    if (el.className === "dance-target " + cls) el.className = "dance-target";
  }, 190);
}
function danceFrame() {
  if (dance.state !== "playing") { dance.raf = null; return; }
  var now = performance.now();
  var track = $("#danceTrack");
  var trackH = track.clientHeight || 200;
  /* Centro exacto de la casilla en cualquier tamaño: la flecha
     la tapa justo en su pulso, en móvil y en escritorio. */
  var targetEl = danceTargetEl(0);
  var targetY = targetEl
    ? targetEl.offsetTop + targetEl.offsetHeight / 2
    : trackH - 34;
  /* La pista respira con el pulso de la canción */
  if (dance.perfStart && animationsOn && !reducedMotion()) {
    var beatFloat = (now - dance.perfStart) / dance.beatMs;
    var phase = beatFloat - Math.floor(beatFloat);
    var pulse = beatFloat < 0 ? 1 : 1 + Math.max(0, 0.14 - phase * 0.35);
    track.style.setProperty("--beat-scale", pulse.toFixed(3));
  }
  dance.notes.forEach(function (n) {
    if (n.judged) return;
    var until = n.hitAt - now;
    if (until > dance.travelMs) return;
    if (!n.el) {
      var el = document.createElement("span");
      el.className = "dance-note lane-" + n.lane;
      el.textContent = DANCE_ARROWS[n.lane];
      el.setAttribute("aria-hidden", "true");
      el.style.left = ((n.lane + 0.5) * 25) + "%";
      track.appendChild(el);
      n.el = el;
    }
    var y = targetY - (until / dance.travelMs) * (targetY + 42);
    n.el.style.top = y + "px";
    if (until < -170) danceMiss(n);
  });
  if (dance.state === "playing")
    dance.raf = requestAnimationFrame(danceFrame);
  else dance.raf = null;
}
function danceJudgeNote(n, perfect) {
  n.judged = true;
  dance.judged += 1;
  if (n.el) {
    n.el.classList.add("judged");
    var el = n.el;
    setTimeout(function () { el.remove(); }, 170);
    n.el = null;
  }
}
function danceMiss(n) {
  if (n.judged || dance.state !== "playing") return;
  danceJudgeNote(n, false);
  dance.combo = 0;
  danceFlashTarget(n.lane, "miss");
  danceSideBounce("#danceMySide", true);
  updateDanceUI("💨 ¡Se escapó!");
  sendDanceScore(false);
  danceCheckDone();
}
function dancePress(dir) {
  if (mgOpen !== "dance" || dance.state !== "playing") return;
  var btn = document.querySelector(
    '.dance-pad-btn[data-dir="' + dir + '"]');
  if (btn) {
    btn.classList.add("press");
    setTimeout(function () { btn.classList.remove("press"); }, 150);
  }
  danceFlashTarget(dir, "press");
  var now = performance.now();
  var best = null, bestDt = 1e9;
  dance.notes.forEach(function (n) {
    if (n.judged || n.lane !== dir) return;
    var dt = Math.abs(now - n.hitAt);
    if (dt < bestDt) { bestDt = dt; best = n; }
  });
  var side = $("#danceMySide");
  side.classList.remove("tilt-left", "tilt-up", "tilt-down", "tilt-right");
  void side.offsetWidth;
  side.classList.add(DANCE_TILTS[dir]);
  setTimeout(function () { side.classList.remove(DANCE_TILTS[dir]); }, 210);
  if (!best || bestDt > 170) {
    /* Flecha sin nota: se rompe el combo, sin perder puntos */
    if (dance.combo >= 3) updateDanceUI("🫣 ¡Uy! Combo roto");
    dance.combo = 0;
    updateDanceUI();
    if (sfxReady()) tone(330, audioCtx.currentTime + 0.01, 0.13, "sine", 0.028, "sfx", 262);
    return;
  }
  var perfect = bestDt <= 80;
  danceJudgeNote(best, perfect);
  dance.combo += 1;
  if (dance.combo > dance.bestCombo) dance.bestCombo = dance.combo;
  dance.score += (perfect ? 100 : 60) + Math.min(dance.combo, 12) * 2;
  danceFlashTarget(dir, "hit");
  danceSideBounce("#danceMySide", false);
  danceHitSound(perfect);
  updateDanceUI(perfect ? "✨ ¡Perfecto!" : "🎵 ¡Bien!");
  sendDanceScore(false);
  danceCheckDone();
}
function danceCheckDone() {
  if (dance.judged < dance.notes.length || dance.myDone) return;
  dance.myDone = true;
  sendDanceScore(true);
  if (dance.rivalDone) { finishDance(false); return; }
  $("#danceStatus").textContent = "🎉 ¡Canción terminada! Esperando a que " +
    dance.rivalName + " acabe su baile…";
  /* Red de seguridad: nadie se queda esperando para siempre */
  dance.timers.push(setTimeout(function () {
    if (dance.state === "playing" && dance.myDone && !dance.rivalDone)
      finishDance(dance.mode === "online",
        dance.rivalName + " no termina su baile…");
  }, 12000));
}
function sendDanceScore(done) {
  if (dance.mode !== "online" || !dance.room) return;
  lobbySend({ k: "score", room: dance.room, s: dance.score,
    n: dance.judged, done: !!done });
}
function finishDance(forfeit, reason) {
  if (dance.state === "finished" || dance.rewarded) return;
  dance.rewarded = true;
  dance.state = "finished";
  dance.finishedAt = performance.now();
  cleanupDance();
  dance.state = "finished";
  var win = forfeit || dance.score > dance.rivalScore;
  var draw = !forfeit && dance.score === dance.rivalScore;
  var prize = win ? 30 : draw ? 20 : 10;
  dancePlayed += 1;
  store.set("dancePlayed", dancePlayed);
  if (win) { danceWins += 1; store.set("danceWins", danceWins); }
  awardMaiz(prize, true, $("#danceScene"));
  sfx("fanfare");
  setTimeout(function () { sfx("coin"); }, 720);
  stampEvent("danceGame", { win: win });
  updateDanceUI(win ? "🏆 ¡Rey de la pista!" : draw ? "🤝 ¡Empate!" : "🪩 ¡Buen baile!");
  $("#danceStatus").textContent = forfeit
    ? "🏆 " + (reason || "Tu rival se ha ido…") + " ¡Ganas tú " +
      dance.score + " a " + dance.rivalScore + "! +" + maizAmount(prize)
    : win
      ? "🎉 ¡Has ganado el concurso " + dance.score + " a " +
        dance.rivalScore + "! Mejor combo ×" + dance.bestCombo +
        ". +" + maizAmount(prize)
      : draw
        ? "🤝 ¡Empate a " + dance.score + " puntos! +" +
          maizAmount(prize) + " para cada uno."
        : "🪩 " + dance.rivalName + " gana " + dance.rivalScore + " a " +
          dance.score + ". +" + maizAmount(prize) +
          " por bailar. ¡La revancha es tuya!";
  showBubble(me, win ? "🪩 ¡He ganado el concurso de baile!" : "🪩 ¡Qué baile!", 3200);
  var btn = $("#danceBtn");
  btn.style.display = "";
  btn.textContent = dance.mode === "online"
    ? "Otra partida en línea" : "Otra partida contra el bot";
  if (lobby && lobby.game === "dance") stopLobby(false);
  renderMgRecords();
  syncDanceLobbyButtons();
}

/* ----- 🏔️ Desciende por la montaña (Montaña) -----
   Tu pollito arriba, en su trineo, y la ladera subiendo
   hacia él: pinos, rocas y muñecos vienen desde abajo. */
var sled = { state: "idle", x: 0.5, targetX: 0.5, keys: { left: false, right: false },
  items: [], raf: null, lastFrame: 0, spawnAt: 0, endsAt: 0, hearts: 3,
  maxHearts: 3, duration: 24000,
  corns: 0, invulnUntil: 0, rewarded: false, pointerId: null };
function sledRecordText() {
  return sledPlayed
    ? "Descensos: " + sledPlayed + " · récord de maíces: " + sledBest + " 🌽"
    : "Aún sin descender: ¡la Montaña te espera! 🏔️";
}
function sledChickArt() {
  return chickSVG(me.color, me.accs, false, 2) +
    '<svg class="sled-art" viewBox="0 0 120 34" aria-hidden="true">' +
    '<path d="M8 22 Q8 31 20 31 H104 Q114 31 116 20" fill="none" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M18 20 H102 M32 20 V29 M88 20 V29" stroke="#b07a42" stroke-width="5" stroke-linecap="round"/>' +
    '<rect x="14" y="12" width="92" height="10" rx="5" fill="#e63946" stroke="' + INK + '" stroke-width="3"/></svg>';
}
function sledHud() {
  $("#sledHearts").textContent =
    "❤️".repeat(Math.max(0, sled.hearts)) +
    "🤍".repeat(Math.max(0, (sled.maxHearts || 3) - sled.hearts));
  $("#sledCorns").textContent = "🌽 " + sled.corns;
}
function clearSledItems() {
  sled.items.forEach(function (it) { it.el.remove(); });
  sled.items = [];
}
function setupSled() {
  cleanupSled();
  sled.state = "idle"; sled.x = 0.5; sled.targetX = 0.5;
  sled.maxHearts = SLED_CFG.hearts;
  sled.hearts = sled.maxHearts; sled.corns = 0; sled.rewarded = false;
  $("#sledChick").innerHTML = sledChickArt();
  $("#sledChick").style.left = "50%";
  $("#sledProgressFill").style.width = "0%";
  sledHud();
  $("#sledStatus").textContent =
    "🏔️ Esquiva pinos, rocas y muñecos con el dedo, los botones o ← →. Agarra maíces: 20 ₥ o más.";
  var btn = $("#sledBtn");
  btn.style.display = ""; btn.disabled = false;
  btn.textContent = "¡A descender! 🏔️";
  renderMgRecords();
}
function cleanupSled() {
  if (sled.raf) cancelAnimationFrame(sled.raf);
  sled.raf = null;
  clearSledItems();
  sled.keys.left = false; sled.keys.right = false;
  sled.pointerId = null;
}
function startSled() {
  cleanupSled();
  sled.state = "running"; sled.x = 0.5; sled.targetX = 0.5;
  sled.maxHearts = SLED_CFG.hearts;
  sled.hearts = sled.maxHearts; sled.corns = 0; sled.rewarded = false;
  sled.invulnUntil = 0;
  sled.duration = animationsOn && !reducedMotion() ? 24000 : 28000;
  sled.endsAt = performance.now() + sled.duration;
  sled.spawnAt = performance.now() + 500;
  sled.lastFrame = performance.now();
  $("#sledChick").innerHTML = sledChickArt();
  sledHud();
  $("#sledStatus").textContent = "🏔️ ¡Allá vas! Esquiva pinos, rocas y muñecos… y agarra los maíces 🌽";
  var btn = $("#sledBtn");
  btn.disabled = true; btn.textContent = "Descendiendo… 🏔️💨";
  sfx("go");
  sled.raf = requestAnimationFrame(sledFrame);
}
/* Objetos de la ladera dibujados de verdad: pino con nieve,
   muñeco con bufanda y sombrero, roca con facetas y mazorca. */
function sledItemSVG(kind) {
  if (kind === "pine") return '<svg viewBox="0 0 100 120" aria-hidden="true">' +
    '<ellipse cx="50" cy="112" rx="34" ry="7" fill="rgba(23,63,95,.18)"/>' +
    '<rect x="44" y="92" width="12" height="20" rx="3" fill="#7a4a21" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M50 4 L78 48 Q50 38 22 48 Z" fill="#1f7a4d" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M50 26 L86 76 Q50 64 14 76 Z" fill="#2e9e63" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M50 50 L92 102 Q50 88 8 102 Z" fill="#1f7a4d" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M50 4 L64 26 Q50 20 36 26 Z M28 66 Q50 56 72 66 Q50 74 28 66 Z M20 92 Q50 80 80 92 Q50 102 20 92 Z" fill="#ffffff" opacity=".92"/>' +
    '<circle cx="38" cy="58" r="3.4" fill="#e63946"/><circle cx="62" cy="70" r="3.4" fill="#ffd93b"/><circle cx="46" cy="86" r="3.4" fill="#5db2f0"/></svg>';
  if (kind === "snowman") return '<svg viewBox="0 0 100 120" aria-hidden="true">' +
    '<ellipse cx="50" cy="112" rx="36" ry="7" fill="rgba(23,63,95,.18)"/>' +
    '<path d="M30 74 L8 58 M14 62 L6 50 M72 74 L94 56 M86 62 L94 48" stroke="#7a4a21" stroke-width="5" stroke-linecap="round" fill="none"/>' +
    '<circle cx="50" cy="92" r="24" fill="#ffffff" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="50" cy="58" r="18" fill="#ffffff" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="50" cy="32" r="14" fill="#ffffff" stroke="' + INK + '" stroke-width="3"/>' +
    '<rect x="36" y="6" width="28" height="16" rx="3" fill="#2b3a4a" stroke="' + INK + '" stroke-width="3"/>' +
    '<rect x="30" y="20" width="40" height="6" rx="3" fill="#2b3a4a" stroke="' + INK + '" stroke-width="3"/>' +
    '<rect x="36" y="14" width="28" height="6" fill="#e63946"/>' +
    '<circle cx="45" cy="30" r="2.2" fill="' + INK + '"/><circle cx="55" cy="30" r="2.2" fill="' + INK + '"/>' +
    '<path d="M50 34 L68 38 L50 40 Z" fill="#f28c28" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M43 42 Q50 47 57 42" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M34 48 Q50 56 66 48 L64 58 Q50 65 36 58 Z" fill="#e63946" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="56" y="56" width="10" height="20" rx="4" fill="#c92a3a" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="50" cy="82" r="3" fill="' + INK + '"/><circle cx="50" cy="95" r="3" fill="' + INK + '"/></svg>';
  if (kind === "rock") return '<svg viewBox="0 0 100 84" aria-hidden="true">' +
    '<ellipse cx="50" cy="76" rx="38" ry="6" fill="rgba(23,63,95,.18)"/>' +
    '<path d="M12 72 L20 34 L44 14 L74 20 L90 46 L86 72 Z" fill="#8fa5b5" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M20 34 L44 14 L52 44 L34 72 L12 72 Z" fill="#a9bfce"/>' +
    '<path d="M52 44 L74 20 L90 46 L86 72 L60 72 Z" fill="#74899b"/>' +
    '<path d="M30 26 Q46 12 66 18 Q52 28 38 32 Q30 32 30 26 Z" fill="#ffffff"/>' +
    '<path d="M40 52 l10 8 M64 40 l8 10" stroke="rgba(23,63,95,.4)" stroke-width="3" stroke-linecap="round"/></svg>';
  return '<svg viewBox="0 0 80 110" aria-hidden="true">' +
    '<path d="M40 104 Q10 84 14 44 Q28 66 38 78 Q34 50 40 30 Q46 50 42 78 Q52 66 66 44 Q70 84 40 104 Z" fill="#2e9e63" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<ellipse cx="40" cy="44" rx="17" ry="34" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M28 20 v48 M40 12 v64 M52 20 v48 M25 34 h30 M24 48 h32 M27 62 h26" stroke="#e8a90c" stroke-width="3" fill="none"/>' +
    '<ellipse cx="33" cy="30" rx="4" ry="12" fill="#fff3b0" opacity=".8"/></svg>';
}
function spawnSledItem(now) {
  var scene = $("#sledScene");
  var corn = Math.random() < SLED_CFG.corn;
  var kind = corn ? "corn" : pick(["pine", "rock", "snowman", "pine"]);
  var el = document.createElement("span");
  el.className = "sled-item sled-" + kind;
  el.innerHTML = sledItemSVG(kind);
  var x = rand(0.09, 0.91);
  el.style.left = (x * 100) + "%";
  el.style.top = "106%";
  scene.appendChild(el);
  sled.items.push({ el: el, x: x, y: 1.06, corn: corn, hit: false });
  sled.spawnAt = now + rand(SLED_CFG.spawn[0],
    SLED_CFG.spawn[1]);
}
function sledFrame() {
  if (sled.state !== "running") return;
  var now = performance.now(); /* mismo reloj que endsAt/spawnAt */
  var dt = Math.min(0.05, (now - sled.lastFrame) / 1000);
  sled.lastFrame = now;
  var total = sled.duration || 24000;
  var remain = sled.endsAt - now;
  var progress = clamp(1 - remain / total, 0, 1);
  $("#sledProgressFill").style.width = (progress * 100) + "%";
  var dir = (sled.keys.right ? 1 : 0) - (sled.keys.left ? 1 : 0);
  if (dir) { sled.x = clamp(sled.x + dir * dt * 1.5, 0.07, 0.93); sled.targetX = sled.x; }
  else sled.x += (sled.targetX - sled.x) * (1 - Math.exp(-dt * 11));
  sled.x = clamp(sled.x, 0.07, 0.93);
  var chick = $("#sledChick");
  chick.style.left = (sled.x * 100) + "%";
  chick.style.transform = "translateX(-50%) rotate(" +
    clamp((sled.targetX - sled.x) * 40, -12, 12) + "deg)";
  if (now >= sled.spawnAt) spawnSledItem(now);
  var speed = (0.34 + progress * 0.3) * SLED_CFG.speedMul;
  sled.items = sled.items.filter(function (it) {
    it.y -= speed * dt; /* la ladera sube hacia ti */
    it.el.style.top = (it.y * 100) + "%";
    var grow = 0.72 + clamp(1 - it.y, 0, 1) * 0.5;
    it.el.style.transform = "translate(-50%,-50%) scale(" + grow.toFixed(3) + ")";
    if (!it.hit && it.y > 0.08 && it.y < 0.26 && Math.abs(it.x - sled.x) < 0.085) {
      it.hit = true;
      it.el.remove();
      if (it.corn) {
        sled.corns += 1;
        sledHud();
        sfx("sparkle");
        $("#sledStatus").textContent = "🌽 ¡Maíz agarrado! Llevas " + sled.corns + ".";
      } else if (now > sled.invulnUntil) {
        sled.hearts -= 1;
        sled.invulnUntil = now + 1300;
        sledHud();
        sfx("splat");
        chick.classList.remove("crash");
        void chick.offsetWidth;
        chick.classList.add("crash");
        $("#sledStatus").textContent = sled.hearts > 0
          ? "💥 ¡Choque! Te quedan " + sled.hearts + " ❤️. ¡Sigue descendiendo!"
          : "💥 ¡Último choque! Te quedas en la nieve…";
        if (sled.hearts <= 0) { finishSled(false); return false; }
      }
      return false;
    }
    if (it.y < -0.1) { it.el.remove(); return false; }
    return true;
  });
  if (sled.state !== "running") return;
  if (remain <= 0) { finishSled(true); return; }
  sled.raf = requestAnimationFrame(sledFrame);
}
function finishSled(finished) {
  if (sled.state !== "running") return;
  sled.state = "finished";
  cleanupSled();
  var basePrize = finished ? Math.min(35, 20 + sled.corns) : 10;
  var prize = Math.round(basePrize * SLED_CFG.prizeMul);
  if (!sled.rewarded) {
    sled.rewarded = true;
    sledPlayed += 1;
    store.set("sledPlayed", sledPlayed);
    if (sled.corns > sledBest) {
      sledBest = sled.corns;
      store.set("sledBest", sledBest);
    }
    awardMaiz(prize, false, $("#sledScene"));
    stampEvent("sled", { finished: finished });
  }
  $("#sledStatus").textContent = finished
    ? "🏁 ¡Abajo! Descenso completo con " + sled.corns + " 🌽 y " +
      sled.hearts + " ❤️. +" + maizAmount(prize)
    : "☃️ Te quedaste en la nieve con " + sled.corns +
      " 🌽. +" + maizAmount(prize) + " por intentarlo. ¡Otro descenso!";
  showBubble(me, finished ? "🏔️ ¡He descendido la montaña!" : "🏔️ ¡Qué descenso!", 3000);
  if (finished) sfx("fanfare");
  var btn = $("#sledBtn");
  btn.disabled = false;
  btn.textContent = "Descender otra vez 🏔️";
  renderMgRecords();
}
function sledMainButton() {
  if (sled.state === "idle" || sled.state === "finished") startSled();
}



/* Tu pollito de verdad, también dentro de un canvas: el mismo
   SVG de la sala (color, ropa y accesorios) convertido en
   imagen y cacheado por aspecto. Lo usan Coches y Saltos para
   que el protagonista seas tú y no un pollito genérico. */
var chickSpriteCache = {};
function myChickSprite() {
  var accs = normalizeAccs(me.accs);
  var key = me.color + "|" + accs.head + "," + accs.eyes + "," +
    accs.neck + "," + accs.body + "," + accs.hands + "," + accs.back +
    "," + accs.feet;
  var hit = chickSpriteCache[key];
  if (hit) return hit;
  var img = new Image();
  var svg = chickSVG(me.color, accs, false, 2)
    .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="384" height="435" ');
  try {
    img.src = URL.createObjectURL(new Blob([svg],
      { type: "image/svg+xml;charset=utf-8" }));
  } catch (e) {
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  chickSpriteCache[key] = img;
  /* Solo se guarda el aspecto actual y alguno reciente */
  var keys = Object.keys(chickSpriteCache);
  if (keys.length > 4) delete chickSpriteCache[keys[0]];
  return img;
}
function chickSpriteReady(img) {
  return !!(img && img.complete && img.naturalWidth > 0);
}


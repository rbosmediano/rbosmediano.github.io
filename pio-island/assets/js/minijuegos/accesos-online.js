"use strict";
/* Pio Island · arranque de partidas online y accesos a minijuegos
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ----- Arranque y jugadas de las partidas online ----- */
function beginOnlineGame(game, players, extra) {
  if (game === "race") beginOnlineRace(players);
  else if (game === "memory") beginOnlineMemory(players, extra || {});
  else if (game === "dance") beginOnlineDance(players, extra || {});
  else if (game === "hide") beginOnlineHide(players, extra || {});
}
function danceMainButton() {
  if (dance.mode === "online") setupDanceLobby();
  else beginBotDance();
}
function handleOnlinePlay(a, msg) {
  if (msg.g === "race" && msg.k === "prog") {
    if (race.mode !== "online" || race.room !== msg.room) return;
    if (race.state !== "running" && race.state !== "countdown") return;
    var r = null;
    race.racers.forEach(function (x) { if (x.id === a.id) r = x; });
    if (!r || r.me) return;
    if (msg.p > r.progress) r.progress = Math.min(100, msg.p);
    if (msg.fin > 0 && !r.finishAt) {
      r.finishAt = performance.now();
      r.finishMs = msg.fin;
      r.progress = 100;
      if (!race.firstFinishAt) race.firstFinishAt = r.finishAt;
    }
    drawRace();
  } else if (msg.g === "memory" && msg.k === "flip") {
    if (memory.mode !== "online" || memory.room !== msg.room) return;
    if (a.id !== memory.rivalId || memory.turn !== memory.rivalId) return;
    var card = memory.cards && memory.cards[msg.i];
    if (card) applyMemoryFlip(card, false);
  } else if (msg.g === "dance" && msg.k === "score") {
    if (dance.mode !== "online" || dance.room !== msg.room) return;
    if (a.id !== dance.rivalId) return;
    if (dance.state !== "playing" && dance.state !== "countdown") return;
    if (msg.s > dance.rivalScore) dance.rivalScore = msg.s;
    dance.lastRivalAt = Date.now();
    if (msg.done) dance.rivalDone = true;
    updateDanceUI();
    if (dance.myDone && dance.rivalDone) finishDance(false);
  } else if (msg.g === "hide") {
    handleHideOnlinePlay(a, msg);
  }
}
function handleOnlineLeave(a, msg) {
  if (msg.g === "memory" && memory.mode === "online" &&
      memory.room === msg.room && a.id === memory.rivalId &&
      memory.state === "playing")
    finishMemoryOnline(true, memory.rivalName + " se ha ido…");
  else if (msg.g === "dance" && dance.mode === "online" &&
      dance.room === msg.room && a.id === dance.rivalId &&
      dance.state !== "finished" && dance.state !== "idle" &&
      dance.state !== "lobby")
    finishDance(true, dance.rivalName + " se ha ido…");
  else if (msg.g === "hide" && hide.mode === "online" &&
      hide.room === msg.room &&
      hide.state !== "finished" && hide.state !== "idle" &&
      hide.state !== "lobby") {
    var gone = hideParticipant(a.id);
    if (gone) hidePlayerGone(gone);
  }
  else if (msg.g === "race" && race.mode === "online" &&
      race.room === msg.room) {
    race.racers.forEach(function (r) {
      if (r.id === a.id && !r.finishAt) {
        r.dnf = true;
        r.finishAt = performance.now();
      }
    });
  }
}

/* ----- Accesos a los minijuegos ----- */
$("#gamesBtn").addEventListener("click", openGames);
$("#closeGames").addEventListener("click", closeGames);
$("#games").addEventListener("click", function (e) { if (e.target === this) closeGames(); });
$("#hubFishBtn").addEventListener("click", function () { goToMinigamePlace("fish"); });
$("#hubRaceBtn").addEventListener("click", function () { goToMinigamePlace("race"); });
$("#hubCatchBtn").addEventListener("click", function () { goToMinigamePlace("catch"); });
$("#hubMemoryBtn").addEventListener("click", function () { goToMinigamePlace("memory"); });
$("#hubDanceBtn").addEventListener("click", function () { goToMinigamePlace("dance"); });
$("#hubMuffinBtn").addEventListener("click", function () { goToMinigamePlace("muffin"); });
$("#hubPetRaceBtn").addEventListener("click", function () { goToMinigamePlace("petrace"); });
$("#muffinBtn").addEventListener("click", muffinMainButton);
$("#petRaceBtn").addEventListener("click", petRaceMainButton);
$("#cafeServeBtn").addEventListener("click", function () {
  closeCafeMenu();
  openMinigame("muffin");
});
$("#hubSledBtn").addEventListener("click", function () { goToMinigamePlace("sled"); });
$("#hubHideBtn").addEventListener("click", function () { goToMinigamePlace("hide"); });
$("#hubCarBtn").addEventListener("click", function () { goToMinigamePlace("car"); });
$("#hubSkyBtn").addEventListener("click", function () { goToMinigamePlace("sky"); });
$("#catchBtn").addEventListener("click", function () {
  if (catchGame.state === "idle" || catchGame.state === "finished") startCatch();
});
$("#memoryBtn").addEventListener("click", function () { memoryMainButton(); });
$("#memorySoloBtn").addEventListener("click", function () {
  if (memory.mode === "lobby" || memory.mode === "online") dealMemory();
  else setupMemoryLobby();
});
$("#raceBotBtn").addEventListener("click", function () {
  if (race.mode === "lobby" || race.mode === "online") startRace();
  else setupRaceLobby();
});
$("#danceBotBtn").addEventListener("click", function () {
  if (dance.mode === "lobby" || dance.mode === "online") beginBotDance();
  else setupDanceLobby();
});
$("#danceBtn").addEventListener("click", function () { danceMainButton(); });
/* Botones de baile: responden al tocar, sin esperar a soltar;
   con teclado (Enter/Espacio sobre el botón) llega el click */
document.querySelectorAll(".dance-pad-btn").forEach(function (b) {
  b.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    dancePress(Number(b.dataset.dir));
  });
  b.addEventListener("click", function (e) {
    if (e.detail === 0) dancePress(Number(b.dataset.dir));
  });
  b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
});
$("#pondSignBtn").addEventListener("click", function () { openMinigame("fish"); });
$("#petRaceSignBtn").addEventListener("click", function () { openMinigame("petrace"); });
$("#raceSignBtn").addEventListener("click", function () { openMinigame("race"); });
$("#catchSignBtn").addEventListener("click", function () { openMinigame("catch"); });
$("#memorySignBtn").addEventListener("click", function () { openMinigame("memory"); });
$("#danceSignBtn").addEventListener("click", function () { openMinigame("dance"); });
$("#sledSignBtn").addEventListener("click", function () { openMinigame("sled"); });
$("#hideSignBtn").addEventListener("click", function () { openMinigame("hide"); });
$("#carSignBtn").addEventListener("click", function () { openMinigame("car"); });
$("#skySignBtn").addEventListener("click", function () { openMinigame("sky"); });
$("#sledBtn").addEventListener("click", function () { sledMainButton(); });
$("#carBtn").addEventListener("click", function () { carMainButton(); });
$("#skyBtn").addEventListener("click", function () { skyMainButton(); });
/* Pedales y flechas que se mantienen pulsados */
function bindHold(btn, obj, prop) {
  function on(e) {
    e.preventDefault();
    obj[prop] = true;
    btn.classList.add("pressed");
    try { btn.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function off() {
    obj[prop] = false;
    btn.classList.remove("pressed");
  }
  btn.addEventListener("pointerdown", on);
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
    btn.addEventListener(ev, off);
  });
  btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
}
bindHold($("#carGasBtn"), carGame.keys, "gas");
(function () {
  var btn = $("#carJumpBtn");
  btn.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    btn.classList.add("pressed");
    carJump();
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
    btn.addEventListener(ev, function () { btn.classList.remove("pressed"); });
  });
  btn.addEventListener("click", function () { carJump(); });
  btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
})();
bindHold($("#carBrakeBtn"), carGame.keys, "brake");
bindHold($("#skyLeftBtn"), skyGame.keys, "left");
bindHold($("#skyRightBtn"), skyGame.keys, "right");
/* Coche: mantener pulsada la mitad derecha/izquierda de la escena */
(function () {
  var scene = $("#carScene"), held = null;
  scene.addEventListener("pointerdown", function (e) {
    if (e.target.closest("button")) return;
    var r = scene.getBoundingClientRect();
    held = (e.clientX - r.left) > r.width / 2 ? "gas" : "brake";
    carGame.keys[held] = true;
    try { scene.setPointerCapture(e.pointerId); } catch (err) {}
  });
  ["pointerup", "pointercancel"].forEach(function (ev) {
    scene.addEventListener(ev, function () {
      if (held) carGame.keys[held] = false;
      held = null;
    });
  });
})();
/* Saltos: arrastrar de lado a lado */
(function () {
  var scene = $("#skyScene");
  function skyPointerX(e) {
    var r = scene.getBoundingClientRect();
    skyGame.targetX = clamp((e.clientX - r.left) / r.width * 10, 0, 10);
  }
  scene.addEventListener("pointerdown", function (e) {
    if (e.target.closest("button")) return;
    skyGame.pointerId = e.pointerId;
    skyPointerX(e);
    try { scene.setPointerCapture(e.pointerId); } catch (err) {}
  });
  scene.addEventListener("pointermove", function (e) {
    if (skyGame.pointerId === e.pointerId) skyPointerX(e);
  });
  ["pointerup", "pointercancel"].forEach(function (ev) {
    scene.addEventListener(ev, function () {
      skyGame.pointerId = null;
      skyGame.targetX = null;
    });
  });
})();
$("#hideBtn").addEventListener("click", function () { hideMainButton(); });
$("#hideBotBtn").addEventListener("click", function () {
  if (hide.mode === "lobby" || hide.mode === "online") beginBotHide();
  else setupHideLobby();
});
/* Trineo: arrastrar en la escena y botones de flecha */
(function () {
  var scene = $("#sledScene");
  function sledPointerX(e) {
    var r = scene.getBoundingClientRect();
    sled.targetX = clamp((e.clientX - r.left) / r.width, 0.07, 0.93);
  }
  scene.addEventListener("pointerdown", function (e) {
    if (e.target.closest(".sled-move-btn")) return;
    sled.pointerId = e.pointerId;
    sledPointerX(e);
    try { scene.setPointerCapture(e.pointerId); } catch (err) {}
  });
  scene.addEventListener("pointermove", function (e) {
    if (sled.pointerId === e.pointerId) sledPointerX(e);
  });
  ["pointerup", "pointercancel"].forEach(function (ev) {
    scene.addEventListener(ev, function () { sled.pointerId = null; });
  });
  [["#sledLeftBtn", "left"], ["#sledRightBtn", "right"]].forEach(function (pair) {
    var b = $(pair[0]);
    b.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      sled.keys[pair[1]] = true;
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
      b.addEventListener(ev, function () { sled.keys[pair[1]] = false; });
    });
    b.addEventListener("click", function (e) {
      if (e.detail === 0) sled.targetX = clamp(sled.x + (pair[1] === "left" ? -0.18 : 0.18), 0.07, 0.93);
    });
  });
})();
$("#cafeBtn").addEventListener("click", function () {
  walkThroughDoor("cafe", 85.5, 67, 13, 68, 22, 76, null, "cafeBtn");
});
$("#discoBtn").addEventListener("click", function () {
  walkThroughDoor("disco", 84, 67, 16, 66, 25, 74, null, "discoBtn");
});
$("#bibliotecaBtn").addEventListener("click", function () {
  walkThroughDoor("biblioteca", 16, 67, 11, 66, 20, 74, null, "bibliotecaBtn");
});
$("#bibliotecaDoorBtn").addEventListener("click", function () {
  walkThroughDoor("plaza", 11, 66, 16, 70, 16, 80, null, "bibliotecaDoorBtn");
});
$("#closeMg").addEventListener("click", closeMinigame);
$("#minigame").addEventListener("click", function (e) { if (e.target === this) closeMinigame(); });
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  if ($("#minigame").classList.contains("show")) closeMinigame();
  else if ($("#games").classList.contains("show")) closeGames();
});
$("#fishScene").addEventListener("pointerdown", function () {
  if (fish.state === "waiting" || fish.state === "bite") fishTap();
  else if (fish.state === "idle" || fish.state === "result") fishCast();
});
$("#fishBtn").addEventListener("pointerdown", function () {
  if (fish.state === "waiting" || fish.state === "bite") {
    fish.ignoreClickUntil = performance.now() + 600;
    fishTap();
  }
});
$("#fishBtn").addEventListener("click", function () {
  if (performance.now() < fish.ignoreClickUntil) return;
  if (fish.state === "idle" || fish.state === "result") fishCast();
});
$("#runBtn").addEventListener("pointerdown", function () {
  if (race.state === "running") {
    race.ignoreClickUntil = performance.now() + 600;
    raceTap();
  }
});
$("#runBtn").addEventListener("click", function () {
  if (performance.now() < race.ignoreClickUntil) return;
  if (race.state === "running") raceTap();
  else raceMainButton();
});



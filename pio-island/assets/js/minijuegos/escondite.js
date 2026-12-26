"use strict";
/* Pio Island · Escondite en el Bosque nevado
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ----- 🌲 Escondite (Bosque nevado, hasta 4) -----
   Un pollito busca y los demás se esconden a la vez en el
   claro. Con bots sois 4 (tú y 3 bots); en línea, de 2 a 4
   jugadores. Si el rival tiene una versión antigua, la sala
   se queda en 1 contra 1 con el protocolo de siempre. */
var HIDE_SPOTS = [
  { emoji: "🌲", name: "Pino grande", x: 14, y: 30 },
  { emoji: "🪨", name: "Roca", x: 38, y: 22 },
  { emoji: "☃️", name: "Muñeco", x: 62, y: 26 },
  { emoji: "⛺", name: "Tienda", x: 86, y: 32 },
  { emoji: "🌿", name: "Arbusto", x: 24, y: 55 },
  { emoji: "🪵", name: "Tronco", x: 50, y: 50 },
  { emoji: "🍄", name: "Setas", x: 76, y: 56 },
  { emoji: "❄️", name: "Montón de nieve", x: 16, y: 82 },
  { emoji: "🏠", name: "Cabaña", x: 48, y: 80 },
  { emoji: "🏮", name: "Farola", x: 82, y: 82 }
];
var hide = { state: "idle", mode: "lobby", room: null, legacy: false,
  players: [], seekerIdx: 0, round: 1, checked: [], tries: 0,
  maxTries: 3, timers: [], watchTimer: null, rewarded: false };
function hideRecordText() {
  return hidePlayed
    ? "Victorias: " + hideWins + " de " + hidePlayed +
      (hidePlayed === 1 ? " partida" : " partidas")
    : "Aún sin jugar: el Bosque nevado te espera 🌲";
}
function hideTimer(fn, ms) {
  var t = setTimeout(fn, ms);
  hide.timers.push(t);
  return t;
}
function clearHideTimers() {
  hide.timers.forEach(clearTimeout);
  hide.timers = [];
  if (hide.watchTimer) { clearInterval(hide.watchTimer); hide.watchTimer = null; }
}
function cleanupHide() {
  clearHideTimers();
  if (hide.state !== "finished") hide.state = "idle";
}
function hideMe() {
  return hide.players.filter(function (p) { return p.id === myId; })[0] || null;
}
function hideSeeker() { return hide.players[hide.seekerIdx] || null; }
function hideHiders() {
  var seeker = hideSeeker();
  return hide.players.filter(function (p) { return p !== seeker; });
}
function hideActiveHiders() {
  return hideHiders().filter(function (p) { return !p.absent; });
}
function hideRemaining() {
  return hideActiveHiders().filter(function (p) { return !p.found; });
}
function hideParticipant(id) {
  return hide.players.filter(function (p) { return p.id === id; })[0] || null;
}
function hideMaxTries(activeHiders) {
  return activeHiders <= 1 ? 3 : activeHiders === 2 ? 5 : 7;
}
function renderHidePlayers() {
  var wrap = $("#hidePlayers");
  wrap.innerHTML = "";
  hide.players.forEach(function (p) {
    var chip = document.createElement("span");
    var seeker = p === hideSeeker() && hide.mode !== "lobby";
    chip.className = "hide-player" + (seeker ? " seeker" : "") +
      (p.found ? " found" : "");
    var chick = document.createElement("span");
    chick.className = "hp-chick";
    chick.setAttribute("aria-hidden", "true");
    chick.innerHTML = chickSVG(p.color, p.accs, false, 2);
    var name = document.createElement("span");
    name.className = "hp-name";
    name.textContent = p.name + (p.id === myId ? " (tú)" : "");
    var role = document.createElement("span");
    role.className = "hp-role";
    role.textContent = p.absent ? "💨" : p.found ? "✅" :
      seeker ? "🔎" : hide.mode === "lobby" ? "🐣" : "🙈";
    role.title = p.absent ? "Se ha ido" : p.found ? "Encontrado" :
      seeker ? "Busca" : hide.mode === "lobby" ? "En la sala" : "Escondido";
    var score = document.createElement("span");
    score.className = "hp-score";
    score.textContent = p.score;
    chip.appendChild(chick); chip.appendChild(name);
    chip.appendChild(role); chip.appendChild(score);
    wrap.appendChild(chip);
  });
}
function renderHideBoard() {
  var board = $("#hideBoard");
  board.innerHTML = "";
  var spots = hide.legacy ? HIDE_SPOTS.slice(0, 8) : HIDE_SPOTS;
  var revealAll = hide.state === "roundEnd" || hide.state === "finished";
  spots.forEach(function (spot, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "hide-spot";
    b.style.left = spot.x + "%";
    b.style.top = spot.y + "%";
    var checked = hide.checked.indexOf(i) >= 0;
    var here = hideHiders().filter(function (p) {
      return p.spot === i && !p.absent && (p.found || revealAll);
    });
    var meP = hideMe();
    if (checked && !here.length) b.classList.add("checked");
    if (here.length) b.classList.add("found");
    if (meP && meP.spot === i && !meP.found &&
        (hide.state === "waitGuess" || hide.state === "hidePick"))
      b.classList.add("mine");
    b.disabled = !(hide.state === "hidePick" || hide.state === "seek") || checked;
    b.setAttribute("aria-label", spot.name +
      (here.length ? " (aquí estaba " +
        here.map(function (p) { return p.name; }).join(" y ") + ")" :
        checked ? " (ya mirado, no hay nadie)" : ""));
    if (here.length) {
      var chicks = document.createElement("span");
      chicks.className = "hide-found-chicks";
      chicks.setAttribute("aria-hidden", "true");
      here.forEach(function (p) {
        var c = document.createElement("span");
        c.className = "hide-chick";
        c.innerHTML = chickSVG(p.color, p.accs, false, 2);
        chicks.appendChild(c);
      });
      var label = document.createElement("small");
      label.textContent = "¡" + here.map(function (p) {
        return p.id === myId ? "Tú" : p.name;
      }).join(" y ") + "!";
      b.appendChild(chicks); b.appendChild(label);
    } else {
      b.innerHTML = '<span class="hide-emoji" aria-hidden="true">' +
        spot.emoji + "</span>";
      var small = document.createElement("small");
      small.textContent = spot.name;
      b.appendChild(small);
    }
    b.addEventListener("click", function () { hidePickSpot(i); });
    board.appendChild(b);
  });
  renderHidePlayers();
}
function hideStatus(text) { $("#hideStatus").textContent = text; }
function syncHideLobbyButtons() {
  var btn = $("#hideBtn"), alt = $("#hideBotBtn");
  if (hide.state === "finished") {
    btn.style.display = "";
    btn.textContent = hide.mode === "online"
      ? "Otra partida en línea" : "Otra partida con bots";
    alt.style.display = "";
    alt.textContent = hide.mode === "online"
      ? "🤖 Jugar con 3 bots" : "🌐 Buscar jugadores en línea";
  } else if (hide.mode === "lobby") {
    if (lobby && lobby.state === "hosting" && lobby.players.length >= 2) {
      btn.style.display = "";
      btn.textContent = "¡A escondernos! (" + lobby.players.length + " pollitos)";
    } else btn.style.display = "none";
    alt.style.display = "";
    alt.textContent = "🤖 Jugar con 3 bots";
  } else {
    btn.style.display = "none";
    alt.style.display = "none";
  }
}
function hidePreviewPlayers() {
  hide.players = [{ id: myId, name: me.name, color: me.color,
    accs: me.accs, kind: "me", score: 0, spot: null, found: false, absent: false }];
  hide.seekerIdx = 0;
}
function setupHideLobby() {
  cleanupHide();
  hide.mode = "lobby"; hide.state = "lobby"; hide.room = null;
  hide.legacy = false; hide.round = 1; hide.checked = [];
  hide.tries = 0; hide.maxTries = 3; hide.rewarded = false;
  hidePreviewPlayers();
  renderHideBoard();
  hideStatus("🌲 Escondite hasta 4: en cada ronda uno busca y los demás se esconden en el claro. Ganar da 30 " + MAIZ_SYMBOL + ".");
  renderMgRecords();
  startLobby("hide");
  syncHideLobbyButtons();
}
function beginBotHide() {
  stopLobby(true);
  cleanupHide();
  var bots = BOT_DEFS.slice()
    .sort(function () { return Math.random() - 0.5; }).slice(0, 3);
  hide.mode = "bot"; hide.room = null; hide.legacy = false;
  hide.players = [{ id: myId, name: me.name, color: me.color,
    accs: me.accs, kind: "me", score: 0, spot: null, found: false, absent: false }]
    .concat(bots.map(function (d) {
      return { id: "bot:" + d.name, name: d.name, color: d.color,
        accs: normalizeAccs(d.accs), kind: "bot",
        score: 0, spot: null, found: false, absent: false };
    }));
  hide.seekerIdx = Math.floor(Math.random() * hide.players.length);
  hide.round = 1; hide.rewarded = false;
  syncHideLobbyButtons();
  hideRoundStart();
}
function beginOnlineHide(players, extra) {
  cleanupHide();
  hide.mode = "online";
  hide.room = lobby ? lobby.room : null;
  var others = players.filter(function (id) { return id !== myId; });
  hide.legacy = players.length === 2 && others.length === 1 &&
    !versionAtLeast((actors[others[0]] || {}).version, 2, 12);
  hide.players = players.map(function (id) {
    var info = lobbyPlayerInfo(id);
    return { id: id, name: info.name, color: info.color, accs: info.accs,
      kind: id === myId ? "me" : "remote",
      score: 0, spot: null, found: false, absent: false };
  });
  var firstId = extra && extra.first ? extra.first : players[0];
  if (hide.legacy) {
    /* En la versión antigua «first» es quien se esconde primero */
    hide.seekerIdx = Math.max(0, players.findIndex(function (id) {
      return id !== firstId;
    }));
  } else {
    hide.seekerIdx = Math.max(0, players.indexOf(firstId));
  }
  hide.round = 1; hide.rewarded = false;
  renderLobby();
  syncHideLobbyButtons();
  hideWatchOnline();
  hideRoundStart();
}
function hideWatchOnline() {
  if (hide.watchTimer) clearInterval(hide.watchTimer);
  hide.watchTimer = setInterval(function () {
    if (hide.mode !== "online" || hide.state === "finished" ||
        hide.state === "idle" || hide.state === "lobby") return;
    hide.players.forEach(function (p) {
      if (p.kind === "remote" && !actors[p.id] && !p.absent)
        hidePlayerGone(p);
    });
  }, 1500);
}
function hidePlayerGone(p) {
  if (hide.state === "finished" || p.absent) return;
  if (p === hideSeeker()) {
    finishHide(true, p.name + " se ha ido…");
    return;
  }
  p.absent = true;
  renderHideBoard();
  if (hideSeeker() && hideSeeker().id === myId) {
    if (hide.state === "waitHiders" &&
        hideActiveHiders().every(function (h) { return h.spot !== null; }))
      hideStartSeekingOnline();
    else if (hide.state === "seek" && !hideRemaining().length)
      hideRoundEnd();
    else hideStatus("💨 " + p.name + " se ha ido. Quedan " +
      hideRemaining().length + " por encontrar.");
  }
}
function hideRoundStart() {
  clearHideTimers();
  if (hide.mode === "online") hideWatchOnline();
  hide.checked = []; hide.tries = 0;
  hide.players.forEach(function (p) {
    p.spot = null; p.found = false; p.absent = false;
  });
  var seeker = hideSeeker(), meP = hideMe();
  var spotCount = hide.legacy ? 8 : HIDE_SPOTS.length;
  hide.maxTries = hideMaxTries(hideHiders().length);
  syncHideLobbyButtons();
  if (seeker.id === myId) {
    if (hide.mode === "bot") {
      hideHiders().forEach(function (p) {
        p.spot = Math.floor(Math.random() * spotCount);
      });
      hide.state = "seek";
      renderHideBoard();
      hideStatus("🔎 Ronda " + hide.round + " de 2: tú buscas. Hay " +
        hideHiders().length + " pollitos escondidos y tienes " +
        hide.maxTries + " intentos: toca un sitio para mirar.");
      hideSeekTimeout();
    } else {
      hide.state = "waitHiders";
      renderHideBoard();
      hideStatus("🤫 Ronda " + hide.round + " de 2: tú buscarás. " +
        hideHiders().map(function (p) { return p.name; }).join(", ") +
        " se están escondiendo…");
      hideTimer(function () {
        if (hide.state !== "waitHiders") return;
        if (hideActiveHiders().some(function (p) { return p.spot !== null; }))
          hideStartSeekingOnline();
        else finishHide(true, "Nadie se ha escondido…");
      }, 40000);
    }
  } else {
    hide.state = "hidePick";
    renderHideBoard();
    hideStatus("🙈 Ronda " + hide.round + " de 2: " + seeker.name +
      " busca. Escóndete tocando un sitio del claro; tendrá " +
      hide.maxTries + " intentos para encontraros.");
    hideTimer(function () {
      if (hide.state === "hidePick")
        hidePickSpot(Math.floor(Math.random() * spotCount));
    }, 30000);
  }
}
function hideSeekTimeout() {
  hideTimer(function () {
    if (hide.state !== "seek") return;
    if (hide.mode === "online" && !hide.legacy) hideBroadcastRoundEnd();
    hideRoundEnd();
  }, 60000);
}
function hideBroadcastRoundEnd() {
  hide.players.forEach(function (p) {
    if (p.id !== myId)
      lobbySend({ k: "roundEnd", room: hide.room, to: p.id, round: hide.round });
  });
}
function hideStartSeekingOnline() {
  if (hide.state !== "waitHiders") return;
  var absent = hideHiders().filter(function (p) {
    return p.absent || p.spot === null;
  });
  absent.forEach(function (p) { p.absent = true; });
  var active = hideActiveHiders();
  if (!active.length) { finishHide(true, "Nadie se ha escondido…"); return; }
  hide.maxTries = hideMaxTries(active.length);
  hide.state = "seek";
  hide.players.forEach(function (p) {
    if (p.id !== myId)
      lobbySend({ k: "seeking", room: hide.room, to: p.id,
        round: hide.round, tries: hide.maxTries,
        absent: absent.map(function (x) { return x.id; }) });
  });
  renderHideBoard();
  hideStatus("🔎 ¡A buscar! Hay " + active.length +
    (active.length === 1 ? " pollito escondido" : " pollitos escondidos") +
    " y tienes " + hide.maxTries + " intentos.");
  hideSeekTimeout();
}
function hidePickSpot(i) {
  if (hide.state === "hidePick") {
    var meP = hideMe(), seeker = hideSeeker();
    meP.spot = i;
    hide.state = "waitGuess";
    renderHideBoard();
    hideStatus("🤫 Escondido tras " + HIDE_SPOTS[i].name + ". " +
      seeker.name + " os busca con " + hide.maxTries + " intentos…");
    sfx("pop");
    if (hide.mode === "online") {
      lobbySend({ k: "hide", room: hide.room, to: seeker.id,
        spot: i, round: hide.round });
      hideTimer(function () {
        if (hide.state === "waitGuess")
          finishHide(true, seeker.name + " no os ha buscado…");
      }, 75000);
    } else {
      /* Los bots escondidos eligen sitio y el bot busca */
      hideHiders().forEach(function (p) {
        if (p.kind === "bot" && p.spot === null)
          p.spot = Math.floor(Math.random() * HIDE_SPOTS.length);
      });
      hideBotGuesses();
    }
  } else if (hide.state === "seek") {
    hideCheckSpot(i);
  }
}
function hideHintFor(spotIdx) {
  var remaining = hideRemaining();
  if (!remaining.length) return "";
  var spot = HIDE_SPOTS[spotIdx];
  var dist = Math.min.apply(null, remaining.map(function (p) {
    var s = HIDE_SPOTS[p.spot];
    return Math.abs(s.x - spot.x) + Math.abs(s.y - spot.y);
  }));
  return dist <= 28 ? "🔥 ¡Caliente, caliente!" :
    dist <= 55 ? "🌡️ Templado…" : "🧊 Frío, frío…";
}
function hideCheckSpot(i) {
  if (hide.checked.indexOf(i) >= 0 || hide.state !== "seek") return;
  hide.tries += 1;
  hide.checked.push(i);
  var foundHere = hideRemaining().filter(function (p) { return p.spot === i; });
  foundHere.forEach(function (p) { p.found = true; });
  if (hide.mode === "online" && hideSeeker().id === myId && !hide.legacy) {
    hide.players.forEach(function (p) {
      if (p.id !== myId)
        lobbySend({ k: "check", room: hide.room, to: p.id,
          round: hide.round, spot: i, tries: hide.tries,
          foundIds: foundHere.map(function (x) { return x.id; }) });
    });
  }
  renderHideBoard();
  var seeker = hideSeeker();
  var seekerName = seeker.id === myId ? "Tú miras" : seeker.name + " mira";
  if (foundHere.length) {
    sfx("fanfare");
    hideStatus("🎉 " + seekerName + " tras " + HIDE_SPOTS[i].name +
      "… ¡" + foundHere.map(function (p) {
        return p.id === myId ? "te encontró" : "encontró a " + p.name;
      }).join(" y ") + "! Quedan " + hideRemaining().length +
      " y " + (hide.maxTries - hide.tries) + " intentos.");
  } else {
    sfx("popSoft");
    hideStatus(hideHintFor(i) + " " + seekerName + " tras " +
      HIDE_SPOTS[i].name + "… no hay nadie. Quedan " +
      hideRemaining().length + " por encontrar y " +
      (hide.maxTries - hide.tries) + " intentos.");
  }
  if (!hideRemaining().length || hide.tries >= hide.maxTries) {
    hide.state = "roundEnding";
    renderHideBoard();
    hideTimer(function () { hideRoundEnd(); }, 1100);
  }
}
function hideBotGuesses() {
  var order = HIDE_SPOTS.map(function (_, i) { return i; })
    .sort(function () { return Math.random() - 0.5; });
  /* El bot busca con algo de puntería, pero no siempre acierta */
  if (Math.random() < 0.65) {
    var spots = hideHiders().map(function (p) { return p.spot; });
    var lucky = spots[Math.floor(Math.random() * spots.length)];
    order = order.filter(function (i) { return i !== lucky; });
    order.splice(Math.floor(Math.random() * 3), 0, lucky);
  }
  var step = 0;
  var guess = function () {
    if (hide.state !== "waitGuess" || hide.mode !== "bot") return;
    hide.state = "seek";
    hideCheckSpot(order[step]);
    step += 1;
    if (hide.state === "seek") {
      hide.state = "waitGuess";
      renderHideBoard();
      hideTimer(guess, 1150);
    }
  };
  hideTimer(guess, 1150);
}
function hideRoundEnd() {
  if (hide.state === "finished" || hide.state === "roundEnd") return;
  clearHideTimers();
  if (hide.mode === "online") hideWatchOnline();
  var seeker = hideSeeker();
  var active = hideActiveHiders();
  var found = active.filter(function (p) { return p.found; });
  var unfound = active.filter(function (p) { return !p.found; });
  var seekerPts, summary;
  if (hide.legacy) {
    var hider = active[0];
    var wasFound = !!(hider && hider.found);
    seekerPts = wasFound ? (4 - Math.max(1, hide.tries)) * 10 : 0;
    var hiderPts = wasFound ? (Math.max(1, hide.tries) - 1) * 5 : 30;
    seeker.score += seekerPts;
    if (hider) hider.score += hiderPts;
    summary = wasFound
      ? "🎉 ¡Encontrado en el intento " + hide.tries + "! " +
        seeker.name + " suma " + seekerPts + " puntos."
      : "🙈 ¡No apareció! " + (hider ? hider.name : "Quien se escondía") +
        " suma " + hiderPts + " puntos.";
    if (hide.mode === "online" && seeker.id === myId && hider) {
      lobbySend({ k: "seek", room: hide.room, to: hider.id,
        found: wasFound, tries: Math.max(1, hide.tries), round: hide.round });
    }
  } else {
    seekerPts = found.length * Math.round(30 / Math.max(1, active.length)) +
      (active.length && !unfound.length ? 10 : 0);
    seeker.score += seekerPts;
    found.forEach(function (p) { p.score += 10; });
    unfound.forEach(function (p) { p.score += 25; });
    summary = "🔎 " + seeker.name + " encontró a " + found.length +
      " de " + active.length + " y suma " + seekerPts + " puntos." +
      (unfound.length
        ? " Sin encontrar: " + unfound.map(function (p) {
            return p.id === myId ? "tú" : p.name;
          }).join(", ") + " (+25)."
        : " ¡Los encontró a todos! 🎉");
  }
  hide.state = "roundEnd";
  renderHideBoard();
  hideStatus(summary);
  hideTimer(function () {
    if (hide.round >= 2) { finishHide(false); return; }
    hide.round += 1;
    hide.seekerIdx = (hide.seekerIdx + 1) % hide.players.length;
    hideRoundStart();
  }, 3000);
}
function finishHide(forfeit, msg) {
  if (hide.state === "finished") return;
  clearHideTimers();
  hide.state = "finished";
  var meP = hideMe();
  var myScore = meP ? meP.score : 0;
  var top = Math.max.apply(null, hide.players.map(function (p) { return p.score; }));
  var leaders = hide.players.filter(function (p) { return p.score === top; });
  var win = forfeit || (meP && myScore === top && leaders.length === 1);
  var draw = !forfeit && meP && myScore === top && leaders.length > 1;
  var prize = win ? 30 : draw ? 20 : 10;
  renderHideBoard();
  if (!hide.rewarded) {
    hide.rewarded = true;
    hidePlayed += 1;
    store.set("hidePlayed", hidePlayed);
    if (win) { hideWins += 1; store.set("hideWins", hideWins); }
    awardMaiz(prize, false, $("#hideBoard"));
    stampEvent("hide", { win: win });
  }
  var ranking = hide.players.slice()
    .sort(function (a, b) { return b.score - a.score; })
    .map(function (p) {
      return (p.id === myId ? "Tú" : p.name) + " " + p.score;
    }).join(" · ");
  hideStatus((msg ? msg + " " : "") + (win
    ? "🌲 ¡Ganas el Escondite! "
    : draw ? "🤝 ¡Empate en cabeza! "
    : "🌲 " + leaders[0].name + " gana el Escondite. ") +
    ranking + ". +" + maizAmount(prize));
  showBubble(me, win ? "🌲 ¡He ganado al Escondite!" : "🌲 ¡Qué escondite!", 3200);
  if (lobby && lobby.game === "hide") stopLobby(false);
  renderMgRecords();
  syncHideLobbyButtons();
}
function hideMainButton() {
  if (hide.mode === "lobby") {
    if (lobby && lobby.state === "hosting" && lobby.players.length >= 2)
      hostStartGame();
    return;
  }
  if (hide.mode === "online") setupHideLobby();
  else beginBotHide();
}
function handleHideOnlinePlay(a, msg) {
  if (hide.mode !== "online" || hide.room !== msg.room) return;
  var sender = hideParticipant(a.id), seeker = hideSeeker();
  if (!sender || msg.round !== hide.round) return;
  if (msg.k === "hide") {
    if (seeker.id !== myId || sender === seeker ||
        hide.state !== "waitHiders") return;
    sender.spot = msg.spot;
    if (hideActiveHiders().every(function (p) { return p.spot !== null; }))
      hideStartSeekingOnline();
    else hideStatus("🤫 " + sender.name + " ya se ha escondido. Esperando a los demás…");
  } else if (msg.k === "seeking") {
    if (sender !== seeker || hide.state !== "waitGuess") return;
    hide.maxTries = msg.tries;
    (msg.absent || []).forEach(function (id) {
      var p = hideParticipant(id);
      if (p) p.absent = true;
    });
    renderHideBoard();
    hideStatus("🔎 " + seeker.name + " empieza a buscar con " +
      hide.maxTries + " intentos. ¡Silencio…!");
  } else if (msg.k === "check") {
    if (sender !== seeker || hide.state !== "waitGuess") return;
    if (hide.checked.indexOf(msg.spot) < 0) hide.checked.push(msg.spot);
    hide.tries = msg.tries;
    (msg.foundIds || []).forEach(function (id) {
      var p = hideParticipant(id);
      if (p && p !== seeker) { p.found = true; p.spot = msg.spot; }
    });
    renderHideBoard();
    var foundHere = (msg.foundIds || []).map(hideParticipant).filter(Boolean);
    hideStatus(foundHere.length
      ? "🎉 " + seeker.name + " mira tras " + HIDE_SPOTS[msg.spot].name +
        "… ¡" + foundHere.map(function (p) {
          return p.id === myId ? "te encontró" : "encontró a " + p.name;
        }).join(" y ") + "! Quedan " + hideRemaining().length + "."
      : "👀 " + seeker.name + " mira tras " + HIDE_SPOTS[msg.spot].name +
        "… no hay nadie. Quedan " + hideRemaining().length +
        " por encontrar y " + (hide.maxTries - hide.tries) + " intentos.");
    if (!hideRemaining().length || hide.tries >= hide.maxTries) {
      hide.state = "roundEnding";
      renderHideBoard();
      hideTimer(function () { hideRoundEnd(); }, 1100);
    }
  } else if (msg.k === "roundEnd") {
    if (sender !== seeker) return;
    if (hide.state === "waitGuess" || hide.state === "seek" ||
        hide.state === "roundEnding")
      hideRoundEnd();
  } else if (msg.k === "seek" && hide.legacy) {
    /* Respuesta de la versión antigua: encontró o no, y en cuántos intentos */
    if (sender !== seeker || hide.state !== "waitGuess") return;
    hide.tries = msg.tries;
    var meP = hideMe();
    if (meP) meP.found = msg.found === true;
    hideRoundEnd();
  }
}


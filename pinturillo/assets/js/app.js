/* Pinturillo — partida para hasta 13 personas.
   El anfitrión manda: guarda la palabra, comprueba las respuestas y
   reparte los puntos. Los invitados se conectan con un código por el
   relevo cifrado de network.js; la palabra solo viaja al dispositivo
   de quien dibuja. Los bots dibujan trazos preparados y adivinan a
   su ritmo, para poder jugar también en solitario. */
(function () {
  "use strict";

  var net = window.Pinturillo.net;
  var words = window.Pinturillo.words;
  var MAX_PLAYERS = 13;
  var CHOOSE_SECONDS = 15;
  var REVEAL_SECONDS = 6;

  var AVATAR_COLORS = ["#d63a4e", "#3a86c8", "#2e8b57", "#f4a259", "#8e7cc3",
    "#e56b9f", "#17a2a2", "#c9a227", "#7a4a21", "#5b6b82", "#84cc16",
    "#f97316", "#6366f1"];
  var PALETTE = ["#22223a", "#ffffff", "#9aa3b2", "#d63a4e", "#f97316",
    "#f4a259", "#f7d154", "#84cc16", "#2e8b57", "#17a2a2", "#3a86c8",
    "#6366f1", "#8e7cc3", "#e56b9f", "#8a5a33", "#f2c9a0"];
  var BOT_NAMES = ["Garabato", "Pincelín", "Trazas", "Mancha", "Boceto",
    "Rotu", "Lápiz", "Acuarela", "Tinta", "Grafito", "Carboncillo",
    "Paleta", "Borrón"];

  function $(id) { return document.getElementById(id); }
  function rand(min, max) { return min + Math.random() * (max - min); }
  function shuffle(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function levenshtein(a, b) {
    var m = a.length, n = b.length, i, j;
    if (Math.abs(m - n) > 2) return 99;
    var prev = [], cur = [];
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
                          prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      var t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }

  /* ---------- Estado ---------- */
  var me = { id: "p-" + net.randomId(10), token: net.randomId(16),
             name: "", color: AVATAR_COLORS[0] };
  var role = null; /* host | guest */
  var transport = null;
  var roomCode = "";
  var state = null;       /* estado público (el que se pinta) */
  var myPrivate = {};     /* palabra / opciones si dibujo yo */
  var deadline = 0;       /* fin de fase en reloj local */
  var chatLog = [];
  var soundOn = true;
  var audioCtx = null;
  var guestTimers = [];

  /* Solo anfitrión */
  var host = null;
  function freshHost() {
    return {
      settings: { rounds: 2, duration: 70, customWords: [] },
      tokens: {}, lastSeen: {}, lastChatAt: {},
      order: [], turnIdx: -1, turnId: 0,
      word: "", choices: [], usedWords: {},
      phaseEndsAt: 0, chooseAt: 0, drawerGoneSince: 0,
      hintPositions: [], hintsShown: 0,
      botGuess: {}, botDrawTimer: null, botSeq: 0,
      heartbeatTimer: null, tickTimer: null, lastStateSent: 0
    };
  }

  var board = window.Pinturillo.drawing.create($("canvas"), {
    canDraw: function () {
      return state && state.phase === "drawing" && state.drawerId === me.id;
    },
    onAction: function (action) { sendDrawAction(action); }
  });

  /* ---------- Sonidos ---------- */
  function beep(freq, at, dur) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + at + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + at);
      osc.stop(audioCtx.currentTime + at + dur);
    } catch (e) {}
  }
  function playSound(kind) {
    if (kind === "correct") { beep(660, 0, 0.14); beep(880, 0.12, 0.2); }
    else if (kind === "turn") { beep(523, 0, 0.14); beep(784, 0.13, 0.18); }
    else if (kind === "reveal") beep(440, 0, 0.22);
    else if (kind === "join") beep(587, 0, 0.1);
  }

  /* ---------- Avisos ---------- */
  var toastTimer = null;
  function toast(text) {
    var el = $("toast");
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3600);
  }

  /* ---------- Chat ---------- */
  function addChat(msg, broadcast) {
    chatLog.push(msg);
    if (chatLog.length > 80) chatLog.splice(0, chatLog.length - 80);
    renderChatMessage(msg);
    if (broadcast && role === "host" && transport)
      transport.publishPublic({ t: "chat", msg: msg });
  }
  function renderChatMessage(msg) {
    var box = $("chat");
    var div = document.createElement("div");
    div.className = "msg " + (msg.kind || "");
    if (msg.name) {
      var who = document.createElement("span");
      who.className = "who";
      who.style.color = msg.color || "";
      who.textContent = msg.name + ": ";
      div.appendChild(who);
    }
    div.appendChild(document.createTextNode(msg.text));
    box.appendChild(div);
    while (box.children.length > 120) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }
  function clearChat() {
    chatLog = [];
    $("chat").innerHTML = "";
  }
  function systemChat(text, broadcast) {
    addChat({ kind: "system", text: text }, broadcast);
  }

  /* ---------- Estado público ---------- */
  function publicState() {
    return {
      phase: state.phase,
      players: state.players.map(function (p) {
        return { id: p.id, name: p.name, color: p.color, score: p.score,
                 delta: p.delta, isBot: !!p.isBot, connected: p.connected,
                 guessed: !!p.guessed };
      }),
      drawerId: state.drawerId,
      round: state.round,
      rounds: host.settings.rounds,
      duration: host.settings.duration,
      pattern: state.pattern,
      wordLength: state.wordLength,
      revealWord: state.phase === "reveal" || state.phase === "podium"
        ? state.revealWord : "",
      turnId: host.turnId,
      timeLeft: Math.max(0, (host.phaseEndsAt - Date.now()) / 1000),
      phaseDuration: state.phaseDuration
    };
  }
  function broadcastState() {
    if (role !== "host") return;
    state.rounds = host.settings.rounds;
    state.duration = host.settings.duration;
    deadline = host.phaseEndsAt;
    render();
    if (transport) {
      host.lastStateSent = Date.now();
      transport.publishPublic({ t: "state", state: publicState() });
    }
  }
  function playerById(id) {
    return state.players.filter(function (p) { return p.id === id; })[0] || null;
  }
  function drawer() { return playerById(state.drawerId); }

  /* ============================================================
     ANFITRIÓN: motor de partida
     ============================================================ */
  function createRoom(withBots) {
    role = "host";
    host = freshHost();
    roomCode = net.makeCode();
    state = { phase: "lobby", players: [{ id: me.id, name: me.name,
              color: me.color, score: 0, delta: 0, isBot: false,
              connected: true, guessed: false }],
              drawerId: null, round: 1, rounds: 2, duration: 70,
              pattern: [], wordLength: 0, revealWord: "", phaseDuration: 0 };
    myPrivate = {};
    clearChat();
    board.reset();
    transport = net.createTransport({
      code: roomCode, isHost: true, playerId: me.id,
      onMessage: onGuestMessage,
      onStatus: onTransportStatus
    });
    host.heartbeatTimer = setInterval(hostHeartbeat, 2500);
    host.tickTimer = setInterval(hostTick, 250);
    hostHeartbeat();
    if (withBots) {
      for (var i = 0; i < 6; i++) addBot();
      startGame(me.id);
      toast("Sala " + net.formatCode(roomCode) + ": comparte el código");
    } else {
      showScreen("lobby");
      broadcastState();
    }
  }

  function hostHeartbeat() {
    if (!transport || role !== "host") return;
    transport.publicKey().then(function (pub) {
      if (transport && role === "host")
        transport.publishPublic({ t: "hostHello", pub: pub });
    });
    /* Resincronización periódica por si algún mensaje se perdió. */
    if (Date.now() - host.lastStateSent > 4000) broadcastState();
    /* Reenvía la información privada a quien dibuja. */
    var d = drawer();
    if (d && !d.isBot && d.id !== me.id && transport) {
      if (state.phase === "choosing")
        transport.sendTo(d.id, { t: "choices", choices: host.choices, turnId: host.turnId });
      else if (state.phase === "drawing")
        transport.sendTo(d.id, { t: "yourWord", word: host.word, turnId: host.turnId });
    }
  }

  function addBot() {
    if (state.players.length >= MAX_PLAYERS) return false;
    var used = state.players.map(function (p) { return p.name; });
    var name = BOT_NAMES.filter(function (n) { return used.indexOf(n) < 0; })[0]
      || ("Bot " + (state.players.length + 1));
    var bot = { id: "bot-" + net.randomId(8), name: name,
      color: AVATAR_COLORS[state.players.length % AVATAR_COLORS.length],
      score: 0, delta: 0, isBot: true, connected: true, guessed: false,
      skill: rand(0.35, 0.85) };
    state.players.push(bot);
    return true;
  }
  function removeBot() {
    for (var i = state.players.length - 1; i >= 0; i--) {
      if (state.players[i].isBot) { state.players.splice(i, 1); return true; }
    }
    return false;
  }
  function botCount() {
    return state.players.filter(function (p) { return p.isBot; }).length;
  }

  function wordPool(forBot) {
    if (forBot) return words.drawable.slice();
    var pool = words.list.concat(host.settings.customWords);
    var fresh = pool.filter(function (w) { return !host.usedWords[words.normalize(w)]; });
    return fresh.length >= 3 ? fresh : pool;
  }
  function pickChoices(forBot) {
    return shuffle(wordPool(forBot)).slice(0, 3);
  }

  function startGame(firstDrawerId) {
    if (state.players.length < 2) {
      toast("Hace falta al menos otra persona o un bot para empezar");
      return;
    }
    state.players.forEach(function (p) { p.score = 0; p.delta = 0; p.guessed = false; });
    host.usedWords = {};
    state.round = 1;
    clearChat();
    if (transport) transport.publishPublic({ t: "resetChat" });
    systemChat("¡Empieza la partida! " + state.players.length +
               " jugadores, " + host.settings.rounds +
               (host.settings.rounds === 1 ? " ronda." : " rondas."), true);
    host.order = shuffle(state.players.map(function (p) { return p.id; }));
    if (firstDrawerId) {
      host.order = [firstDrawerId].concat(
        host.order.filter(function (id) { return id !== firstDrawerId; }));
    }
    host.turnIdx = -1;
    showScreen("game");
    nextTurn();
  }

  function nextTurn() {
    stopBotDrawing();
    host.turnIdx++;
    while (host.turnIdx < host.order.length) {
      var p = playerById(host.order[host.turnIdx]);
      if (p && (p.connected || p.isBot)) break;
      host.turnIdx++;
    }
    if (host.turnIdx >= host.order.length) {
      state.round++;
      if (state.round > host.settings.rounds) { showPodium(); return; }
      host.order = shuffle(state.players
        .filter(function (p) { return p.connected || p.isBot; })
        .map(function (p) { return p.id; }));
      host.turnIdx = -1;
      systemChat("Ronda " + state.round + " de " + host.settings.rounds, true);
      nextTurn();
      return;
    }
    var d = playerById(host.order[host.turnIdx]);
    host.turnId++;
    state.drawerId = d.id;
    state.phase = "choosing";
    state.phaseDuration = CHOOSE_SECONDS;
    state.pattern = [];
    state.wordLength = 0;
    state.revealWord = "";
    host.word = "";
    host.choices = pickChoices(d.isBot);
    host.phaseEndsAt = Date.now() + CHOOSE_SECONDS * 1000;
    host.chooseAt = d.isBot ? Date.now() + 1600 : 0;
    host.drawerGoneSince = 0;
    state.players.forEach(function (p) { p.guessed = false; p.delta = 0; });
    board.reset();
    myPrivate = d.id === me.id ? { choices: host.choices.slice() } : {};
    if (!d.isBot && d.id !== me.id && transport)
      transport.sendTo(d.id, { t: "choices", choices: host.choices, turnId: host.turnId });
    if (d.id === me.id) playSound("turn");
    else if (!d.isBot && transport)
      transport.sendTo(d.id, { t: "sound", kind: "turn" });
    systemChat("Turno de " + d.name + (d.isBot ? " (bot)" : "") + ": está eligiendo palabra…", true);
    broadcastState();
  }

  function chooseWord(playerId, index) {
    if (state.phase !== "choosing" || state.drawerId !== playerId) return;
    var word = host.choices[index] || host.choices[0];
    if (!word) return;
    host.word = word;
    host.usedWords[words.normalize(word)] = true;
    state.phase = "drawing";
    state.phaseDuration = host.settings.duration;
    host.phaseEndsAt = Date.now() + host.settings.duration * 1000;
    state.wordLength = word.replace(/ /g, "").length;
    state.pattern = word.split("").map(function (c) { return c === " " ? " " : "_"; });
    /* Pistas: letras que se revelan con el tiempo. */
    var letterIdx = [];
    word.split("").forEach(function (c, i) { if (c !== " ") letterIdx.push(i); });
    var hintCount = letterIdx.length >= 9 ? 3 : letterIdx.length >= 5 ? 2 : 0;
    host.hintPositions = shuffle(letterIdx).slice(0, hintCount);
    host.hintsShown = 0;
    var d = drawer();
    myPrivate = d.id === me.id ? { word: word } : {};
    if (!d.isBot && d.id !== me.id && transport)
      transport.sendTo(d.id, { t: "yourWord", word: word, turnId: host.turnId });
    /* Los bots se preparan para adivinar. */
    host.botGuess = {};
    state.players.forEach(function (p) {
      if (p.isBot && p.id !== state.drawerId) {
        host.botGuess[p.id] = {
          nextAt: Date.now() + rand(6000, 13000) - (p.skill || 0.5) * 3000,
          tried: {}
        };
      }
    });
    if (d.isBot) startBotDrawing(word);
    broadcastState();
  }

  function eligibleGuessers() {
    return state.players.filter(function (p) {
      return p.id !== state.drawerId && (p.connected || p.isBot);
    });
  }
  function checkAllGuessed() {
    var eligible = eligibleGuessers();
    if (eligible.length && eligible.every(function (p) { return p.guessed; }))
      endTurn();
  }

  function endTurn() {
    if (state.phase !== "drawing") return;
    stopBotDrawing();
    var d = drawer();
    var eligible = eligibleGuessers();
    var guessedCount = eligible.filter(function (p) { return p.guessed; }).length;
    if (d) {
      var bonus = guessedCount * 30 +
        (guessedCount === eligible.length && guessedCount > 0 ? 80 : 0);
      d.score += bonus;
      d.delta += bonus;
    }
    state.phase = "reveal";
    state.phaseDuration = REVEAL_SECONDS;
    state.revealWord = host.word;
    state.pattern = host.word.split("");
    host.phaseEndsAt = Date.now() + REVEAL_SECONDS * 1000;
    systemChat(guessedCount === 0
      ? "Nadie lo ha adivinado. La palabra era «" + host.word + "»."
      : "La palabra era «" + host.word + "».", true);
    playSound("reveal");
    broadcastState();
  }

  function showPodium() {
    stopBotDrawing();
    state.phase = "podium";
    state.phaseDuration = 0;
    state.drawerId = null;
    host.phaseEndsAt = 0;
    var sorted = state.players.slice().sort(function (a, b) { return b.score - a.score; });
    if (sorted[0]) systemChat("¡Gana " + sorted[0].name + " con " + sorted[0].score + " puntos!", true);
    broadcastState();
  }

  function backToLobby() {
    stopBotDrawing();
    state.phase = "lobby";
    state.drawerId = null;
    state.round = 1;
    state.players.forEach(function (p) { p.delta = 0; p.guessed = false; });
    /* Fuera los que se desconectaron durante la partida. */
    state.players = state.players.filter(function (p) {
      return p.connected || p.isBot || p.id === me.id;
    });
    showScreen("lobby");
    broadcastState();
  }

  /* ---------- Respuestas y chat (anfitrión) ---------- */
  function handleChat(playerId, rawText) {
    var player = playerById(playerId);
    if (!player) return;
    var text = String(rawText || "").trim().slice(0, 60);
    if (!text) return;
    var now = Date.now();
    if (host.lastChatAt[playerId] && now - host.lastChatAt[playerId] < 600) return;
    host.lastChatAt[playerId] = now;

    var isDrawer = playerId === state.drawerId;
    if (state.phase === "drawing" && !isDrawer && !player.guessed) {
      var guess = words.normalize(text);
      var target = words.normalize(host.word);
      if (guess === target) {
        player.guessed = true;
        var timeLeft = Math.max(0, (host.phaseEndsAt - now) / 1000);
        var points = 100 + Math.round(300 * timeLeft / host.settings.duration);
        player.score += points;
        player.delta += points;
        addChat({ kind: "correct", color: player.color,
                  text: player.name + " lo ha adivinado (+" + points + ")" }, true);
        if (playerId === me.id) playSound("correct");
        else if (!player.isBot && transport)
          transport.sendTo(playerId, { t: "sound", kind: "correct" });
        broadcastState();
        checkAllGuessed();
        return;
      }
      var close = target.length >= 4 &&
        (levenshtein(guess, target) <= 1 ||
         (guess.length >= 3 && (target.indexOf(guess) === 0 || guess.indexOf(target) === 0) &&
          Math.abs(guess.length - target.length) <= 2));
      addChat({ kind: "guess", name: player.name, color: player.color, text: text }, true);
      if (close) {
        var msg = { kind: "close", text: "¡Casi! Estás muy cerca…" };
        if (playerId === me.id) addChat(msg, false);
        else if (!player.isBot && transport)
          transport.sendTo(playerId, { t: "chat", msg: msg });
      }
      return;
    }
    if (isDrawer && (state.phase === "drawing" || state.phase === "choosing")) return;
    if (state.phase === "drawing" && player.guessed) {
      /* Solo lo leen quienes ya acertaron y quien dibuja. */
      var secret = { kind: "secret", name: player.name, color: player.color, text: text };
      var mePlayer = playerById(me.id);
      if (playerId === me.id || state.drawerId === me.id ||
          (mePlayer && mePlayer.guessed))
        addChat(secret, false);
      if (transport) {
        state.players.forEach(function (p) {
          if (!p.isBot && p.id !== me.id &&
              (p.guessed || p.id === state.drawerId))
            transport.sendTo(p.id, { t: "chat", msg: secret });
        });
      }
      return;
    }
    addChat({ kind: "guess", name: player.name, color: player.color, text: text }, true);
  }

  /* ---------- Bots ---------- */
  function botGuessTick(now) {
    if (state.phase !== "drawing") return;
    var elapsed = host.settings.duration - Math.max(0, (host.phaseEndsAt - now) / 1000);
    var frac = elapsed / host.settings.duration;
    var eligible = eligibleGuessers();
    var guessedFrac = eligible.length
      ? eligible.filter(function (p) { return p.guessed; }).length / eligible.length : 0;
    state.players.forEach(function (bot) {
      if (!bot.isBot || bot.id === state.drawerId || bot.guessed) return;
      var bg = host.botGuess[bot.id];
      if (!bg || now < bg.nextAt) return;
      bg.nextAt = now + rand(5000, 11000) - (bot.skill || 0.5) * 2500;
      var p = (bot.skill || 0.5) * (0.10 + 0.75 * frac * frac);
      if (elapsed < 10) p *= 0.25;
      if (host.hintsShown > 0) p += 0.08 * host.hintsShown;
      if (guessedFrac >= 0.6) p *= 0.55;
      if (Math.random() < p) {
        handleChat(bot.id, host.word);
        return;
      }
      /* Respuesta equivocada plausible: palabra de longitud parecida. */
      var targetLen = host.word.replace(/ /g, "").length;
      var candidates = words.list.filter(function (w) {
        var len = w.replace(/ /g, "").length;
        return Math.abs(len - targetLen) <= 2 &&
               words.normalize(w) !== words.normalize(host.word) &&
               !bg.tried[words.normalize(w)];
      });
      if (!candidates.length) return;
      var wrong = candidates[Math.floor(Math.random() * candidates.length)];
      bg.tried[words.normalize(wrong)] = true;
      handleChat(bot.id, wrong);
    });
  }

  function startBotDrawing(word) {
    stopBotDrawing();
    var recipe = words.recipe(word);
    if (!recipe) return;
    /* Longitud total para repartir el dibujo en ~62% del tiempo. */
    var strokes = recipe.map(function (s) {
      var len = 0;
      for (var i = 1; i < s[2].length; i++) {
        var dx = s[2][i][0] - s[2][i - 1][0], dy = s[2][i][1] - s[2][i - 1][1];
        len += Math.sqrt(dx * dx + dy * dy);
      }
      return { c: s[0], w: s[1], pts: s[2], len: Math.max(len, 1) };
    });
    var totalLen = strokes.reduce(function (a, s) { return a + s.len; }, 0);
    var targetMs = host.settings.duration * 620;
    var speed = totalLen / targetMs; /* unidades por ms */
    var strokeIdx = 0, segIdx = 0, segDist = 0, pauseUntil = Date.now() + 700;
    var currentId = null, lastPoint = null, lastAt = Date.now();

    host.botDrawTimer = setInterval(function () {
      if (state.phase !== "drawing") { stopBotDrawing(); return; }
      var now = Date.now();
      var dt = now - lastAt;
      lastAt = now;
      if (now < pauseUntil || strokeIdx >= strokes.length) return;
      var stroke = strokes[strokeIdx];
      if (!currentId) {
        currentId = "bot-" + (++host.botSeq) + "-" + Date.now().toString(36);
        segIdx = 0; segDist = 0;
        lastPoint = stroke.pts[0];
        emitBotChunk(stroke, currentId, [lastPoint]);
      }
      var budget = speed * dt;
      var chunk = [];
      while (budget > 0 && segIdx < stroke.pts.length - 1) {
        var a = stroke.pts[segIdx], b = stroke.pts[segIdx + 1];
        var segLen = Math.sqrt(Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2)) || 1;
        var remaining = segLen - segDist;
        if (budget >= remaining) {
          budget -= remaining;
          segIdx++; segDist = 0;
          chunk.push(b);
          lastPoint = b;
        } else {
          segDist += budget;
          budget = 0;
          var t = segDist / segLen;
          lastPoint = [Math.round(a[0] + (b[0] - a[0]) * t),
                       Math.round(a[1] + (b[1] - a[1]) * t)];
          chunk.push(lastPoint);
        }
      }
      if (chunk.length) emitBotChunk(stroke, currentId, chunk);
      if (segIdx >= stroke.pts.length - 1) {
        strokeIdx++;
        currentId = null;
        pauseUntil = now + rand(250, 600);
        if (strokeIdx >= strokes.length) stopBotDrawing();
      }
    }, 90);
  }
  function emitBotChunk(stroke, id, pts) {
    var action = { k: "s", id: id, c: stroke.c, w: stroke.w, pts: pts };
    board.addAction(action);
    if (transport)
      transport.publishPublic({ t: "draw", from: state.drawerId, action: action });
  }
  function stopBotDrawing() {
    if (host && host.botDrawTimer) {
      clearInterval(host.botDrawTimer);
      host.botDrawTimer = null;
    }
  }

  /* ---------- Reloj del anfitrión ---------- */
  function hostTick() {
    if (role !== "host" || !state) return;
    var now = Date.now();

    /* Desconexiones */
    var changed = false;
    state.players.forEach(function (p) {
      if (p.isBot || p.id === me.id) return;
      var seen = host.lastSeen[p.id] || 0;
      if (p.connected && seen && now - seen > 18000) {
        p.connected = false;
        changed = true;
        systemChat(p.name + " se ha desconectado.", true);
        if (state.phase === "lobby") {
          /* En la sala de espera, su sitio queda libre enseguida. */
          state.players = state.players.filter(function (x) { return x.id !== p.id; });
        }
      }
    });
    if (changed) {
      broadcastState();
      if (state.phase === "drawing") checkAllGuessed();
    }

    if (state.phase === "choosing") {
      var d = drawer();
      if (d && d.isBot && host.chooseAt && now >= host.chooseAt) {
        host.chooseAt = 0;
        chooseWord(d.id, Math.floor(Math.random() * host.choices.length));
        return;
      }
      if (d && !d.isBot && d.id !== me.id && !d.connected) {
        if (!host.drawerGoneSince) host.drawerGoneSince = now;
        if (now - host.drawerGoneSince > 6000) { nextTurn(); return; }
      } else host.drawerGoneSince = 0;
      if (now >= host.phaseEndsAt) chooseWord(state.drawerId, 0);
    } else if (state.phase === "drawing") {
      var dr = drawer();
      if (dr && !dr.isBot && dr.id !== me.id && !dr.connected) {
        if (!host.drawerGoneSince) host.drawerGoneSince = now;
        if (now - host.drawerGoneSince > 8000) {
          systemChat(dr.name + " se ha ido en mitad del dibujo.", true);
          endTurn();
          return;
        }
      } else host.drawerGoneSince = 0;
      /* Pistas */
      var frac = 1 - Math.max(0, host.phaseEndsAt - now) / (host.settings.duration * 1000);
      var thresholds = [0.42, 0.65, 0.82];
      while (host.hintsShown < host.hintPositions.length &&
             frac >= thresholds[host.hintsShown]) {
        var pos = host.hintPositions[host.hintsShown];
        state.pattern[pos] = host.word[pos];
        host.hintsShown++;
        broadcastState();
      }
      botGuessTick(now);
      if (now >= host.phaseEndsAt) endTurn();
    } else if (state.phase === "reveal") {
      if (now >= host.phaseEndsAt) nextTurn();
    }
  }

  /* ---------- Mensajes de invitados ---------- */
  function onGuestMessage(msg, fromId, meta) {
    if (role !== "host" || !msg) return;
    if (msg.t === "hello") { handleHello(msg, fromId, meta); return; }
    var player = playerById(fromId);
    if (!player || player.isBot) return;
    host.lastSeen[fromId] = Date.now();
    if (!player.connected) {
      player.connected = true;
      broadcastState();
    }
    if (msg.t === "ping") return;
    if (msg.t === "chat") handleChat(fromId, msg.text);
    else if (msg.t === "choose") chooseWord(fromId, msg.index | 0);
    else if (msg.t === "draw") {
      if (state.phase === "drawing" && state.drawerId === fromId && msg.action) {
        board.addAction(msg.action);
        if (transport)
          transport.publishPublic({ t: "draw", from: fromId, action: msg.action });
      }
    } else if (msg.t === "undo") {
      if (state.phase === "drawing" && state.drawerId === fromId) {
        board.popLast();
        if (transport) transport.publishPublic({ t: "undo", from: fromId });
      }
    } else if (msg.t === "clear") {
      if (state.phase === "drawing" && state.drawerId === fromId) {
        var action = { k: "clear" };
        board.addAction(action);
        if (transport)
          transport.publishPublic({ t: "draw", from: fromId, action: action });
      }
    } else if (msg.t === "leave") {
      player.connected = false;
      systemChat(player.name + " ha salido de la sala.", true);
      if (state.phase === "lobby")
        state.players = state.players.filter(function (p) { return p.id !== fromId; });
      broadcastState();
      if (state.phase === "drawing") checkAllGuessed();
    }
  }

  function handleHello(msg, fromId, meta) {
    var name = String(msg.name || "Jugador").trim().slice(0, 16) || "Jugador";
    var color = AVATAR_COLORS.indexOf(msg.color) >= 0
      ? msg.color : AVATAR_COLORS[state.players.length % AVATAR_COLORS.length];
    var existingId = msg.token ? host.tokens[msg.token] : null;
    var player = existingId ? playerById(existingId) : null;

    if (player && player.id !== fromId) {
      /* Mismo jugador, dispositivo o pestaña nueva: hereda su sitio. */
      var oldId = player.id;
      player.id = fromId;
      host.order = host.order.map(function (id) { return id === oldId ? fromId : id; });
      if (state.drawerId === oldId) state.drawerId = fromId;
      if (host.botGuess[oldId]) { host.botGuess[fromId] = host.botGuess[oldId]; delete host.botGuess[oldId]; }
    }
    if (!player) {
      if (state.players.length >= MAX_PLAYERS) {
        if (meta && meta.key && transport)
          transport.sendToWithKey(fromId, meta.key,
            { t: "reject", reason: "La sala ya está llena (13 personas)." });
        return;
      }
      player = { id: fromId, name: name, color: color, score: 0, delta: 0,
                 isBot: false, connected: true, guessed: false };
      state.players.push(player);
      systemChat(name + " ha entrado en la sala.", true);
      playSound("join");
    }
    player.name = name;
    player.color = color;
    player.connected = true;
    if (msg.token) host.tokens[msg.token] = fromId;
    host.lastSeen[fromId] = Date.now();
    if (meta && meta.key && transport) transport.registerPeer(fromId, meta.key);

    var actions = board.getActions();
    var actionsJson = JSON.stringify(actions);
    if (actionsJson.length > 90000) {
      /* Dibujo muy detallado: se manda una versión simplificada. */
      actions = actions.map(function (a) {
        if (a.k !== "s" || a.pts.length < 8) return a;
        return { k: "s", id: a.id, c: a.c, w: a.w,
                 pts: a.pts.filter(function (_, i) { return i % 2 === 0 || i === a.pts.length - 1; }) };
      });
    }
    if (transport) {
      transport.sendTo(fromId, {
        t: "welcome", code: roomCode, state: publicState(),
        actions: state.phase === "lobby" ? [] : actions,
        chat: chatLog.slice(-40)
      });
      if (state.drawerId === fromId && state.phase === "choosing")
        transport.sendTo(fromId, { t: "choices", choices: host.choices, turnId: host.turnId });
      if (state.drawerId === fromId && state.phase === "drawing")
        transport.sendTo(fromId, { t: "yourWord", word: host.word, turnId: host.turnId });
    }
    broadcastState();
  }

  /* ============================================================
     INVITADO
     ============================================================ */
  function joinRoom(code) {
    role = "guest";
    roomCode = code;
    state = { phase: "lobby", players: [], drawerId: null, round: 1,
              rounds: 2, duration: 70, pattern: [], wordLength: 0,
              revealWord: "", phaseDuration: 0 };
    myPrivate = {};
    clearChat();
    board.reset();
    showScreen("lobby");
    render();
    setConnStatus("Buscando la sala " + net.formatCode(code) + "…", "");
    transport = net.createTransport({
      code: code, isHost: false, playerId: me.id,
      onMessage: onHostMessage,
      onStatus: onTransportStatus
    });

    var welcomed = false;
    var helloTimer = setInterval(function () {
      if (welcomed || role !== "guest") { clearInterval(helloTimer); return; }
      if (transport && transport.hasHostKey()) {
        transport.sendToHost({ t: "hello", name: me.name, color: me.color, token: me.token });
      }
    }, 1800);
    var pingTimer = setInterval(function () {
      if (role === "guest" && transport) transport.sendToHost({ t: "ping" });
    }, 5000);
    var hostSeenAt = Date.now();
    var watchdog = setInterval(function () {
      if (role !== "guest") { clearInterval(watchdog); return; }
      if (!welcomed && Date.now() - hostSeenAt > 30000) {
        clearInterval(watchdog);
        leaveToHome("No se ha encontrado esa sala. Revisa el código y que el anfitrión tenga la página abierta.");
      } else if (welcomed && Date.now() - hostSeenAt > 25000) {
        clearInterval(watchdog);
        leaveToHome("El anfitrión ha cerrado la sala.");
      }
    }, 3000);
    guestTimers = [helloTimer, pingTimer, watchdog];
    joinRoom.markWelcomed = function () { welcomed = true; hostSeenAt = Date.now(); };
    joinRoom.markHostSeen = function () { hostSeenAt = Date.now(); };
  }

  function onHostMessage(msg, fromId) {
    if (role !== "guest" || !msg) return;
    if (joinRoom.markHostSeen) joinRoom.markHostSeen();
    if (msg.t === "hostHello") return;
    if (msg.t === "hostConflict") {
      leaveToHome("Algo raro ha pasado con esa sala. Inténtalo de nuevo.");
      return;
    }
    if (msg.t === "reject") { leaveToHome(msg.reason || "No has podido entrar."); return; }
    if (msg.t === "welcome") {
      if (joinRoom.markWelcomed) joinRoom.markWelcomed();
      applyState(msg.state);
      board.setActions(msg.actions || []);
      clearChat();
      (msg.chat || []).forEach(function (m) { chatLog.push(m); renderChatMessage(m); });
      setConnStatus("Dentro de la sala.", "ok");
      showScreen(state.phase === "lobby" ? "lobby" : "game");
      render();
      return;
    }
    if (msg.t === "state") { applyState(msg.state); render(); return; }
    if (msg.t === "draw") {
      if (msg.from !== me.id) board.addAction(msg.action);
      return;
    }
    if (msg.t === "undo") { board.popLast(); return; }
    if (msg.t === "chat") { addChat(msg.msg, false); return; }
    if (msg.t === "resetChat") { clearChat(); return; }
    if (msg.t === "choices") { myPrivate = { choices: msg.choices }; render(); return; }
    if (msg.t === "yourWord") { myPrivate = { word: msg.word }; render(); return; }
    if (msg.t === "sound") { playSound(msg.kind); return; }
    if (msg.t === "hostBye") { leaveToHome("El anfitrión ha cerrado la sala."); }
  }

  var lastTurnId = -1;
  function applyState(next) {
    if (!next) return;
    var wasLobby = state && state.phase === "lobby";
    state = next;
    deadline = Date.now() + (next.timeLeft || 0) * 1000;
    if (next.turnId !== undefined && next.turnId !== lastTurnId) {
      if (lastTurnId !== -1 && next.phase === "choosing") board.reset();
      lastTurnId = next.turnId;
      if (state.drawerId !== me.id) myPrivate = {};
    }
    if (wasLobby && next.phase !== "lobby") showScreen("game");
    if (!wasLobby && next.phase === "lobby") showScreen("lobby");
  }

  function onTransportStatus(status) {
    if (role === "host") {
      if (status === "online")
        setConnStatus("Sala abierta. Comparte el código con tus amigos.", "ok");
      else if (status === "failed")
        setConnStatus("Sin conexión con el relevo: revisa tu internet. Los bots siguen funcionando.", "bad");
      else setConnStatus("Conectando la sala…", "");
    } else if (role === "guest") {
      if (status === "failed")
        setConnStatus("Sin conexión con el relevo: revisa tu internet.", "bad");
      else if (status === "online" && state && !state.players.length)
        setConnStatus("Buscando la sala " + net.formatCode(roomCode) + "…", "");
    }
  }
  function setConnStatus(text, cls) {
    var el = $("conn-status");
    el.textContent = text;
    el.className = "conn-status " + (cls || "");
  }

  /* ---------- Acciones del jugador local ---------- */
  function sendDrawAction(action) {
    if (role === "host") {
      if (transport)
        transport.publishPublic({ t: "draw", from: me.id, action: action });
    } else if (role === "guest" && transport) {
      transport.sendToHost({ t: "draw", action: action });
    }
  }
  function requestUndo() {
    if (!state || state.drawerId !== me.id || state.phase !== "drawing") return;
    if (role === "host") {
      board.popLast();
      if (transport) transport.publishPublic({ t: "undo", from: me.id });
    } else if (transport) transport.sendToHost({ t: "undo" });
  }
  function requestClear() {
    if (!state || state.drawerId !== me.id || state.phase !== "drawing") return;
    if (role === "host") {
      var action = { k: "clear" };
      board.addAction(action);
      if (transport)
        transport.publishPublic({ t: "draw", from: me.id, action: action });
    } else if (transport) {
      board.addAction({ k: "clear" });
      transport.sendToHost({ t: "clear" });
    }
  }
  function submitChat(text) {
    if (role === "host") handleChat(me.id, text);
    else if (role === "guest" && transport)
      transport.sendToHost({ t: "chat", text: text });
  }
  function pickWord(index) {
    if (role === "host") chooseWord(me.id, index);
    else if (transport) transport.sendToHost({ t: "choose", index: index });
  }

  function leaveToHome(message) {
    if (role === "host" && transport)
      transport.publishPublic({ t: "hostBye" });
    if (role === "guest" && transport)
      transport.sendToHost({ t: "leave" });
    if (host) {
      clearInterval(host.heartbeatTimer);
      clearInterval(host.tickTimer);
      stopBotDrawing();
    }
    guestTimers.forEach(clearInterval);
    guestTimers = [];
    if (transport) transport.close();
    transport = null;
    role = null;
    host = null;
    state = null;
    myPrivate = {};
    lastTurnId = -1;
    showScreen("home");
    if (message) {
      var err = $("home-error");
      err.textContent = message;
      err.hidden = false;
    }
  }

  /* ============================================================
     PINTAR LA INTERFAZ
     ============================================================ */
  function showScreen(name) {
    $("screen-home").hidden = name !== "home";
    $("screen-lobby").hidden = name !== "lobby";
    $("screen-game").hidden = name !== "game";
    if (name === "game") requestAnimationFrame(fitCanvas);
  }

  function avatarHtml(player, cls) {
    return '<span class="avatar ' + (cls || "") + '" style="background:' +
      escapeHtml(player.color) + '">' +
      escapeHtml((player.name || "?").charAt(0)) + "</span>";
  }

  function render() {
    if (!state) return;
    $("room-code").textContent = net.formatCode(roomCode);
    $("game-room-code").textContent = net.formatCode(roomCode);
    renderLobby();
    renderGame();
  }

  function renderLobby() {
    var players = state.players;
    $("seats-count").textContent = "(" + players.length + "/" + MAX_PLAYERS + ")";
    var html = players.map(function (p) {
      var tag = p.id === (role === "host" ? me.id : null) && role === "host"
        ? '<span class="tag" title="Anfitrión">♛</span>'
        : p.isBot ? '<span class="tag bot">Bot</span>'
        : p.id === me.id ? '<span class="tag">Tú</span>' : "";
      return '<li class="seat">' + avatarHtml(p) +
        '<span class="seat-name">' + escapeHtml(p.name) + "</span>" + tag + "</li>";
    }).join("");
    for (var i = players.length; i < MAX_PLAYERS; i++)
      html += '<li class="seat empty">Sitio libre</li>';
    $("seats").innerHTML = html;

    var isHost = role === "host";
    $("host-settings").hidden = !isHost;
    $("guest-waiting").hidden = isHost;
    $("lobby-subtitle").textContent = isHost
      ? "Comparte el código para que entren tus amigos."
      : "Ya estás dentro. El anfitrión empezará cuando estéis todos.";
    if (isHost) {
      $("bots-count").textContent = botCount();
      markSegmented($("opt-rounds"), host.settings.rounds);
      markSegmented($("opt-time"), host.settings.duration);
      var startBtn = $("btn-start");
      startBtn.disabled = players.length < 2;
      startBtn.textContent = players.length < 2
        ? "Añade bots o espera a alguien más"
        : "Empezar partida (" + players.length + " jugadores)";
    }
    var rounds = state.rounds || 2, duration = state.duration || 70;
    $("lobby-settings-summary").textContent =
      rounds + (rounds === 1 ? " ronda" : " rondas") + " · " + duration +
      " segundos por dibujo · en cada ronda dibuja todo el mundo una vez.";
  }
  function markSegmented(container, value) {
    Array.prototype.forEach.call(container.querySelectorAll("button"), function (btn) {
      btn.setAttribute("aria-checked",
        String(Number(btn.getAttribute("data-value")) === value));
      btn.setAttribute("role", "radio");
    });
  }

  function renderGame() {
    if (state.phase === "lobby") return;
    var d = drawer();
    var iDraw = state.drawerId === me.id;
    $("round-label").textContent =
      "Ronda " + Math.min(state.round, state.rounds) + "/" + state.rounds;

    /* Jugadores ordenados por puntos */
    var sorted = state.players.slice().sort(function (a, b) {
      return b.score - a.score || a.name.localeCompare(b.name);
    });
    $("players").innerHTML = sorted.map(function (p, i) {
      var cls = "player";
      if (p.id === state.drawerId) cls += " drawing";
      if (p.guessed) cls += " guessed";
      if (!p.connected && !p.isBot) cls += " offline";
      var badge = p.id === state.drawerId
        ? '<span class="p-badge draw" title="Está dibujando">✎</span>'
        : p.guessed ? '<span class="p-badge ok">✓</span>'
        : p.isBot ? '<span class="p-badge bot">Bot</span>' : "";
      var delta = state.phase === "reveal" && p.delta > 0
        ? '<span class="p-delta">+' + p.delta + "</span>" : "";
      return '<li class="' + cls + '"><span class="rank">' + (i + 1) + "</span>" +
        avatarHtml(p) + '<span class="p-name">' + escapeHtml(p.name) +
        (p.id === me.id ? " (tú)" : "") + "</span>" + badge + delta +
        '<span class="p-score">' + p.score + "</span></li>";
    }).join("");

    /* Palabra / huecos */
    var wordEl = $("word-display"), hintEl = $("word-hint");
    if (state.phase === "drawing" || state.phase === "choosing") {
      if (iDraw && myPrivate.word) {
        wordEl.textContent = myPrivate.word;
        wordEl.className = "word-display is-word";
        hintEl.textContent = "Sin escribir letras";
      } else if (state.phase === "drawing") {
        wordEl.textContent = (state.pattern || []).map(function (c) {
          return c === " " ? " " : c;
        }).join(" ");
        wordEl.className = "word-display";
        hintEl.textContent = (d ? "Dibuja " + d.name + " · " : "") +
          state.wordLength + " letras";
      } else {
        wordEl.textContent = iDraw ? "Tu turno" : "…";
        wordEl.className = "word-display";
        hintEl.textContent = d ? "Turno de " + d.name : "";
      }
    } else if (state.phase === "reveal") {
      wordEl.textContent = state.revealWord || "";
      wordEl.className = "word-display is-word";
      hintEl.textContent = d ? "Dibujaba " + d.name : "";
    } else {
      wordEl.textContent = "Fin de la partida";
      wordEl.className = "word-display";
      hintEl.textContent = "";
    }

    wordEl.classList.toggle("long", wordEl.textContent.length > 24);

    /* Capas sobre el lienzo */
    var showChoose = state.phase === "choosing" && iDraw && myPrivate.choices;
    $("overlay-choose").hidden = !showChoose;
    if (showChoose) {
      $("word-choices").innerHTML = myPrivate.choices.map(function (w, i) {
        return '<button type="button" data-index="' + i + '">' +
          escapeHtml(w) + "</button>";
      }).join("");
    }
    var showWait = state.phase === "choosing" && !iDraw;
    $("overlay-wait").hidden = !showWait;
    if (showWait && d)
      $("wait-text").textContent = d.name + " está eligiendo palabra…";

    var showReveal = state.phase === "reveal";
    $("overlay-reveal").hidden = !showReveal;
    if (showReveal) {
      $("reveal-word").textContent = state.revealWord || "";
      var scorers = state.players.filter(function (p) { return p.delta > 0; })
        .sort(function (a, b) { return b.delta - a.delta; });
      $("reveal-scores").innerHTML = scorers.length
        ? scorers.map(function (p) {
            return "<li>" + avatarHtml(p) + '<span class="p-name">' +
              escapeHtml(p.name) + '</span><span class="p-delta">+' +
              p.delta + "</span></li>";
          }).join("")
        : '<li><span class="p-name">Nadie ha sumado en este turno</span></li>';
    }

    var showPodium = state.phase === "podium";
    $("overlay-podium").hidden = !showPodium;
    if (showPodium) {
      $("podium").innerHTML = sorted.map(function (p, i) {
        var medal = i === 0 ? "1º" : i === 1 ? "2º" : i === 2 ? "3º" : (i + 1) + "º";
        return "<li><span class=\"rank\">" + medal + "</span>" + avatarHtml(p) +
          '<span class="p-name">' + escapeHtml(p.name) +
          (p.id === me.id ? " (tú)" : "") + '</span><span class="p-score">' +
          p.score + "</span></li>";
      }).join("");
      $("podium-actions").hidden = role !== "host";
      $("podium-wait").hidden = role === "host";
    }

    /* Herramientas y chat */
    var canDrawNow = state.phase === "drawing" && iDraw;
    $("toolbar").hidden = !canDrawNow;
    $("canvas").classList.toggle("can-draw", canDrawNow);
    var input = $("guess-input");
    var mePlayer = playerById(me.id);
    if (iDraw && (state.phase === "drawing" || state.phase === "choosing")) {
      input.disabled = true;
      input.placeholder = "Estás dibujando: no puedes chatear";
    } else if (state.phase === "drawing" && mePlayer && mePlayer.guessed) {
      input.disabled = false;
      input.placeholder = "¡Acertaste! Solo te leen los que ya acertaron";
    } else {
      input.disabled = false;
      input.placeholder = state.phase === "drawing"
        ? "Escribe tu respuesta…" : "Escribe un mensaje…";
    }
    updateTimer();
    requestAnimationFrame(fitCanvas);
  }

  /* ---------- Temporizador visual ---------- */
  function updateTimer() {
    if (!state || $("screen-game").hidden) return;
    var left = Math.max(0, (deadline - Date.now()) / 1000);
    var timerEl = $("timer");
    timerEl.textContent = state.phase === "podium" ? "–" : Math.ceil(left);
    var urgent = left <= 10 && (state.phase === "drawing" || state.phase === "choosing");
    timerEl.classList.toggle("urgent", urgent);
    var fill = $("time-fill");
    var total = state.phaseDuration || 1;
    fill.style.width = (state.phase === "podium" ? 100
      : Math.min(100, left / total * 100)) + "%";
    fill.classList.toggle("urgent", urgent);
  }
  setInterval(updateTimer, 200);

  /* ---------- Tamaño del lienzo ---------- */
  function fitCanvas() {
    var wrap = $("canvas-wrap"), canvas = $("canvas");
    if (!wrap || $("screen-game").hidden) return;
    var mobile = window.matchMedia("(max-width: 1023px)").matches;
    var availW = wrap.clientWidth;
    var availH;
    if (mobile) {
      var toolbarH = $("toolbar").hidden ? 0 : $("toolbar").offsetHeight + 8;
      availH = Math.max(180, window.innerHeight * 0.52 - toolbarH);
    } else {
      availH = wrap.clientHeight;
    }
    if (!availW || !availH) return;
    var w = Math.min(availW, availH * 4 / 3);
    canvas.style.width = Math.floor(w) + "px";
    canvas.style.height = Math.floor(w * 3 / 4) + "px";
  }
  window.addEventListener("resize", fitCanvas);
  window.addEventListener("orientationchange", function () {
    setTimeout(fitCanvas, 250);
  });

  /* ============================================================
     CONTROLES
     ============================================================ */
  function readName() {
    var name = $("name-input").value.trim().slice(0, 16);
    me.name = name || "Jugador";
    return me.name;
  }

  /* Color de avatar */
  var picker = $("color-picker");
  AVATAR_COLORS.forEach(function (color, i) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.style.background = color;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(i === 0));
    btn.setAttribute("aria-label", "Color " + (i + 1));
    btn.addEventListener("click", function () {
      me.color = color;
      Array.prototype.forEach.call(picker.children, function (b) {
        b.setAttribute("aria-checked", String(b === btn));
      });
      updateAvatarPreview();
    });
    picker.appendChild(btn);
  });
  function updateAvatarPreview() {
    var preview = $("avatar-preview");
    preview.style.background = me.color;
    preview.textContent = ($("name-input").value.trim() || "?").charAt(0);
  }
  $("name-input").addEventListener("input", updateAvatarPreview);
  updateAvatarPreview();

  $("btn-create").addEventListener("click", function () {
    readName();
    $("home-error").hidden = true;
    createRoom(false);
  });
  $("btn-bots").addEventListener("click", function () {
    readName();
    $("home-error").hidden = true;
    createRoom(true);
  });
  $("btn-join").addEventListener("click", function () {
    readName();
    var code = net.normalizeCode($("code-input").value);
    if (!net.isValidCode(code)) {
      var err = $("home-error");
      err.textContent = "Ese código no tiene el formato correcto (8 letras y números).";
      err.hidden = false;
      return;
    }
    $("home-error").hidden = true;
    joinRoom(code);
  });
  $("code-input").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") $("btn-join").click();
  });

  $("btn-copy-code").addEventListener("click", function () {
    var text = net.formatCode(roomCode);
    function done() { toast("Código copiado: " + text); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        fallbackCopy(text); done();
      });
    } else { fallbackCopy(text); done(); }
  });
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* Ajustes del anfitrión */
  function segmentedHandler(id, apply) {
    $(id).addEventListener("click", function (ev) {
      var btn = ev.target.closest("button");
      if (!btn || role !== "host") return;
      apply(Number(btn.getAttribute("data-value")));
      broadcastState();
    });
  }
  segmentedHandler("opt-rounds", function (v) { host.settings.rounds = v; });
  segmentedHandler("opt-time", function (v) { host.settings.duration = v; });
  $("btn-bot-plus").addEventListener("click", function () {
    if (role !== "host") return;
    if (!addBot()) toast("La sala ya está llena (13)");
    broadcastState();
  });
  $("btn-bot-minus").addEventListener("click", function () {
    if (role !== "host") return;
    removeBot();
    broadcastState();
  });
  $("btn-start").addEventListener("click", function () {
    if (role !== "host") return;
    host.settings.customWords = $("custom-words").value
      .split(/[,\n]/)
      .map(function (w) { return w.trim().toLowerCase(); })
      .filter(function (w) { return w.length >= 2 && w.length <= 30; })
      .slice(0, 40);
    startGame(null);
  });
  $("btn-again").addEventListener("click", function () {
    if (role === "host") startGame(null);
  });
  $("btn-to-lobby").addEventListener("click", function () {
    if (role === "host") backToLobby();
  });
  $("btn-leave-lobby").addEventListener("click", function () { leaveToHome(null); });
  $("btn-leave-game").addEventListener("click", function () { leaveToHome(null); });

  /* Elegir palabra */
  $("word-choices").addEventListener("click", function (ev) {
    var btn = ev.target.closest("button");
    if (btn) pickWord(Number(btn.getAttribute("data-index")));
  });

  /* Chat */
  $("guess-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var input = $("guess-input");
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    submitChat(text);
  });

  /* Herramientas de dibujo */
  var palette = $("palette");
  PALETTE.forEach(function (color, i) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.style.background = color;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(i === 0));
    btn.setAttribute("aria-label", "Color " + color);
    btn.addEventListener("click", function () {
      board.setColor(color);
      Array.prototype.forEach.call(palette.children, function (b) {
        b.setAttribute("aria-checked", String(b === btn));
      });
      syncToolButtons();
    });
    palette.appendChild(btn);
  });
  document.querySelectorAll(".sizes button").forEach(function (btn) {
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked",
      String(Number(btn.getAttribute("data-size")) === board.getSize()));
    btn.addEventListener("click", function () {
      board.setSize(Number(btn.getAttribute("data-size")));
      document.querySelectorAll(".sizes button").forEach(function (b) {
        b.setAttribute("aria-checked", String(b === btn));
      });
    });
  });
  function syncToolButtons() {
    $("tool-brush").setAttribute("aria-pressed", String(board.getTool() === "brush"));
    $("tool-fill").setAttribute("aria-pressed", String(board.getTool() === "fill"));
    $("tool-eraser").setAttribute("aria-pressed", String(board.getTool() === "eraser"));
  }
  $("tool-brush").addEventListener("click", function () { board.setTool("brush"); syncToolButtons(); });
  $("tool-fill").addEventListener("click", function () { board.setTool("fill"); syncToolButtons(); });
  $("tool-eraser").addEventListener("click", function () { board.setTool("eraser"); syncToolButtons(); });
  $("tool-undo").addEventListener("click", requestUndo);
  $("tool-clear").addEventListener("click", requestClear);

  /* Sonido y ayuda */
  $("btn-sound").addEventListener("click", function () {
    soundOn = !soundOn;
    $("btn-sound").setAttribute("aria-pressed", String(!soundOn));
    $("btn-sound").setAttribute("aria-label",
      soundOn ? "Silenciar sonidos" : "Activar sonidos");
  });
  function openHelp() { $("help-modal").hidden = false; }
  function closeHelp() { $("help-modal").hidden = true; }
  $("btn-help-home").addEventListener("click", openHelp);
  $("btn-help-game").addEventListener("click", openHelp);
  $("btn-help-close").addEventListener("click", closeHelp);
  $("help-modal").addEventListener("click", function (ev) {
    if (ev.target === $("help-modal")) closeHelp();
  });

  /* Si el anfitrión cierra la pestaña, avisa a la sala. */
  window.addEventListener("pagehide", function () {
    if (role === "host" && transport)
      transport.publishPublic({ t: "hostBye" });
    if (role === "guest" && transport)
      transport.sendToHost({ t: "leave" });
  });
})();

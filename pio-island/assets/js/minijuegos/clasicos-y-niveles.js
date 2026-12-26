"use strict";
/* Pio Island · minijuegos clasicos, niveles y Mi carrera
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Minijuegos: pesca, carrera, memoria y baile ---------- */
/* Las recompensas se suman una sola vez por partida terminada:
   cada partida lleva su marca "rewarded" y cerrar a mitad no paga. */
var mgOpen = null;        /* "fish" | "race" | "catch" | "memory" | null */
var mgReturnZone = null;  /* zona a la que volver al cerrar */
var mgReturnHost = null;  /* anfitrión si estabas de visita en un nido */
var fish = { state: "idle", waitTimer: null, biteTimer: null, rewarded: false, ignoreClickUntil: 0, endedAt: 0, streak: 0 };
var race = { state: "idle", racers: [], tick: null, countdowns: [], startedAt: 0, rewarded: false, ignoreClickUntil: 0, finishedAt: 0 };
var catchGame = { state: "idle", score: 0, caught: 0, spawnTimer: null, tickTimer: null,
  endsAt: 0, rewarded: false, finishedAt: 0, chickX: 0.5, targetX: 0.5, facing: 1,
  moving: false, keys: { left: false, right: false }, pointerId: null,
  corns: [], raf: null, lastFrame: 0, nextSpawnAt: 0 };
var memory = { state: "idle", moves: 0, matched: 0, open: [], lock: false, startedAt: 0, rewarded: false, finishedAt: 0, timers: [] };

/* Todos los saldos visibles muestran lo mismo */
function setAllBalances(v) {
  ["#maizCount", "#mgMaiz", "#gamesMaiz", "#shopMaiz", "#profileMaiz", "#stampsMaiz", "#petMaiz", "#petAccMaiz", "#petCareMaiz", "#nestMaiz", "#phoneMaiz", "#cafeMaiz"]
    .forEach(function (sel) {
      var el = $(sel);
      if (el) el.textContent = v;
    });
}
function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
/* El saldo al que vuelan los maíces: el del panel abierto, si lo hay */
function visibleBalanceEl() {
  if ($("#stamps").classList.contains("show")) return $("#stampsBalance");
  if ($("#minigame").classList.contains("show")) return $("#mgMaiz").parentNode;
  if ($("#petShop").classList.contains("show")) return $("#petMaiz").parentNode;
  if ($("#nestShop").classList.contains("show")) return $("#nestMaiz").parentNode;
  if ($("#shop").classList.contains("show")) return $("#shopBalance");
  if ($("#profile").classList.contains("show")) return $("#profileMaiz").parentNode;
  if ($("#games").classList.contains("show")) return $("#gamesMaiz").parentNode;
  if ($("#petCare").classList.contains("show")) return $("#petCareMaiz").parentNode;
  return $("#maizPill");
}
/* 🌽 que vuelan en arco hasta el saldo, sin bloquear nada:
   son solo adorno (pointer-events:none) y se retiran solos */
function flyCornToBalance(n, sourceEl) {
  var target = visibleBalanceEl();
  if (!target) return;
  var tr = target.getBoundingClientRect();
  var tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
  var sx = window.innerWidth / 2, sy = window.innerHeight * 0.62;
  if (sourceEl && sourceEl.getBoundingClientRect) {
    var sr = sourceEl.getBoundingClientRect();
    if (sr.width || sr.height) { sx = sr.left + sr.width / 2; sy = sr.top + sr.height / 2; }
  }
  var count = clamp(4 + n, 5, 9);
  for (var i = 0; i < count; i++) {
    (function (i) {
      var s = document.createElement("span");
      s.className = "fly-corn";
      s.textContent = "🌽";
      s.setAttribute("aria-hidden", "true");
      s.style.left = sx + "px";
      s.style.top = sy + "px";
      document.body.appendChild(s);
      var dx = tx - sx, dy = ty - sy;
      var midX = dx * 0.5 + rand(-34, 34);
      var midY = dy * 0.5 - rand(56, 118);
      var anim = s.animate([
        { transform: "translate(-50%,-50%) scale(.55) rotate(-14deg)", opacity: 0 },
        { transform: "translate(calc(-50% + " + (dx * 0.18) + "px), calc(-50% + " +
            (dy * 0.18 - 34) + "px)) scale(1.05) rotate(8deg)", opacity: 1, offset: 0.22 },
        { transform: "translate(calc(-50% + " + midX + "px), calc(-50% + " + midY +
            "px)) scale(1) rotate(-8deg)", opacity: 1, offset: 0.58 },
        { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + dy +
            "px)) scale(.8) rotate(10deg)", opacity: 0.95 }
      ], { duration: rand(760, 920), delay: i * 72, easing: "cubic-bezier(.25,.7,.3,1)" });
      anim.onfinish = function () { s.remove(); };
      setTimeout(function () { s.remove(); }, 1900);
    })(i);
  }
  /* El saldo da un saltito cuando llegan los maíces */
  setTimeout(function () {
    target.classList.remove("balance-pop");
    void target.offsetWidth;
    target.classList.add("balance-pop");
    setTimeout(function () { target.classList.remove("balance-pop"); }, 500);
  }, 760);
}
/* El saldo cuenta hacia arriba al llegar los maíces. El total real
   ya está sumado y guardado; esto es solo cómo se muestra. Si el
   saldo cambia a mitad (una compra), se muestra el real y ya. */
var balanceCountToken = 0;
function countUpBalances(from, to) {
  var token = ++balanceCountToken;
  var startedAt = performance.now();
  var delay = 380, dur = 640;
  setAllBalances(from);
  /* Temporizador y no requestAnimationFrame: si la página pasa a
     segundo plano a mitad, el saldo mostrado no se queda a medias */
  var timer = setInterval(function () {
    if (token !== balanceCountToken) { clearInterval(timer); return; }
    if (maizTotal !== to) {
      clearInterval(timer);
      setAllBalances(maizTotal);
      return;
    }
    var elapsed = performance.now() - startedAt - delay;
    if (elapsed < 0) return;
    var k = Math.min(1, elapsed / dur);
    var eased = 1 - Math.pow(1 - k, 3);
    setAllBalances(from + Math.round((to - from) * eased));
    if (k >= 1) {
      clearInterval(timer);
      setAllBalances(to);
    }
  }, 40);
  /* Red de seguridad: el saldo real siempre acaba en pantalla */
  setTimeout(function () {
    if (token === balanceCountToken) setAllBalances(maizTotal);
  }, delay + dur + 500);
}
/* Celebración de minijuego (v2.23.0): confeti y estrellitas
   desde el centro de la escena al cobrar maíces jugando. Solo
   adorno, sin bloquear toques y fuera con «sin animaciones». */
function mgCelebrate() {
  if (!animationsOn || reducedMotion()) return;
  if (mgPhaser.scene && phaserReady()) {
    pxConfetti(mgPhaser.scene, false);
    return;
  }
  var box = $("#minigame .modal-card");
  if (!box) return;
  var r = box.getBoundingClientRect();
  var cx = r.left + r.width / 2, cy = r.top + r.height * 0.38;
  var cols = ["#ff5d8f", "#ffd93b", "#5db2f0", "#7ed957", "#b388e6", "#ffb52e"];
  for (var i = 0; i < 26; i++) {
    (function (i) {
      var s = document.createElement("span");
      s.className = "mg-confetti";
      s.setAttribute("aria-hidden", "true");
      s.style.background = cols[i % cols.length];
      s.style.left = cx + "px";
      s.style.top = cy + "px";
      document.body.appendChild(s);
      var ang = (i / 26) * Math.PI * 2 + rand(-0.2, 0.2);
      var dist = rand(70, Math.max(110, r.width * 0.42));
      var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist * 0.72;
      var anim = s.animate([
        { transform: "translate(-50%,-50%) rotate(0deg) scale(1)", opacity: 1 },
        { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " +
            (dy - 46) + "px)) rotate(" + rand(160, 420) + "deg) scale(1)",
          opacity: 1, offset: 0.55 },
        { transform: "translate(calc(-50% + " + (dx * 1.12) + "px), calc(-50% + " +
            (dy + 130) + "px)) rotate(" + rand(420, 720) + "deg) scale(.8)",
          opacity: 0 }
      ], { duration: rand(950, 1350), delay: i * 14,
        easing: "cubic-bezier(.2,.7,.3,1)" });
      anim.onfinish = function () { s.remove(); };
      setTimeout(function () { s.remove(); }, 2200);
    })(i);
  }
  for (var j = 0; j < 7; j++) {
    (function (j) {
      var st = document.createElement("span");
      st.className = "mg-star-pop";
      st.setAttribute("aria-hidden", "true");
      st.textContent = j % 2 ? "✨" : "⭐";
      st.style.left = (cx + rand(-r.width * 0.3, r.width * 0.3)) + "px";
      st.style.top = (cy + rand(-30, 40)) + "px";
      document.body.appendChild(st);
      var anim2 = st.animate([
        { transform: "translate(-50%,-50%) scale(.4) rotate(-14deg)", opacity: 0 },
        { transform: "translate(-50%,-130%) scale(1.15) rotate(8deg)", opacity: 1, offset: 0.4 },
        { transform: "translate(-50%,-230%) scale(.9) rotate(18deg)", opacity: 0 }
      ], { duration: rand(900, 1250), delay: 90 + j * 85, easing: "ease-out" });
      anim2.onfinish = function () { st.remove(); };
      setTimeout(function () { st.remove(); }, 2400);
    })(j);
  }
}

/* ---------- Niveles de pollito y Mi carrera (v2.29.0) ----------
   Ganas experiencia jugando (cada premio de maíces da XP) y
   subes del nivel 1 al 50. Cada 2 niveles hay una recompensa
   exclusiva esperándote en Mi carrera, en tu perfil; al 50,
   el unicornio. Tu nivel viaja en presencia y se ve en tu
   tarjeta, igual de bonito que la insignia de admin. */
var CAREER_MAX_LEVEL = 50;
var CAREER_REWARDS = [
  { level: 2,  kind: "acc",  id: "gorro-explorador" },
  { level: 4,  kind: "acc",  id: "bufanda-estrella" },
  { level: 6,  kind: "acc",  id: "zapatillas-cometa" },
  { level: 8,  kind: "acc",  id: "gafas-corazon-oro" },
  { level: 10, kind: "acc",  id: "chaqueta-aventura" },
  { level: 12, kind: "acc",  id: "varita-estrella" },
  { level: 14, kind: "acc",  id: "diadema-luna" },
  { level: 16, kind: "acc",  id: "alas-arcoiris" },
  { level: 18, kind: "acc",  id: "pajarita-gala" },
  { level: 20, kind: "acc",  id: "botas-galaxia" },
  { level: 22, kind: "acc",  id: "flor-arcoiris" },
  { level: 24, kind: "nest", id: "arcoiris" },
  { level: 26, kind: "acc",  id: "traje-capitan" },
  { level: 28, kind: "acc",  id: "gafas-galaxia" },
  { level: 30, kind: "acc",  id: "cetro-sol" },
  { level: 32, kind: "acc",  id: "capa-aurora" },
  { level: 34, kind: "acc",  id: "sombrero-mago" },
  { level: 36, kind: "acc",  id: "bufanda-boreal" },
  { level: 38, kind: "acc",  id: "patines-arcoiris" },
  { level: 40, kind: "nest", id: "estrellas" },
  { level: 42, kind: "acc",  id: "armadura-estrella" },
  { level: 44, kind: "acc",  id: "corona-flores-oro" },
  { level: 46, kind: "acc",  id: "alas-unicornio" },
  { level: 48, kind: "acc",  id: "diadema-unicornio" },
  { level: 50, kind: "pet",  id: "unicornio" }
];
/* XP total necesaria para ser de cada nivel: subir cuesta un
   poco más cada vez, y el 50 es una meta lejana pero posible */
function careerXpForLevel(level) {
  var total = 0;
  for (var l = 1; l < level; l++) total += 40 + (l - 1) * 25;
  return total;
}
function careerLevelForXp(xp) {
  var level = 1;
  while (level < CAREER_MAX_LEVEL && xp >= careerXpForLevel(level + 1))
    level++;
  return level;
}
var careerState = (function () {
  var raw = store.get("career", null);
  if (raw && typeof raw === "object") {
    var xp = Number(raw.xp);
    if (!isFinite(xp) || xp < 0) xp = 0;
    var claimed = Array.isArray(raw.claimed)
      ? raw.claimed.filter(function (n, i) {
          return typeof n === "number" && n >= 2 && n <= CAREER_MAX_LEVEL &&
            n % 2 === 0 && raw.claimed.indexOf(n) === i;
        }) : [];
    return { xp: Math.floor(xp), claimed: claimed };
  }
  /* Quien ya jugaba no empieza de cero: su progreso de siempre
     (sellos, objetos y maíces) cuenta como experiencia */
  var stamps = 0;
  try { stamps = Object.keys(stampsState.earned || {}).length; } catch (e) {}
  var startXp = stamps * 30 + ownedItems.length * 15 +
    Math.floor(Math.min(maizTotal || 0, 2000) / 10);
  var fresh = { xp: startXp, claimed: [] };
  store.set("career", fresh);
  return fresh;
})();
function saveCareer() { store.set("career", careerState); }
function myLevel() { return careerLevelForXp(careerState.xp); }
function careerRewardDef(r) {
  if (r.kind === "acc") {
    var info = ACC_INFO[r.id] || {};
    return { name: info.name || r.id, emoji: info.emoji || "⭐",
      thumb: accThumbSVG(r.id) };
  }
  if (r.kind === "nest") {
    var st = nestStyle(r.id);
    return { name: st.name, emoji: st.emoji, thumb: "" };
  }
  var def = petDef(r.id);
  return { name: def ? def.label : r.id, emoji: "🦄",
    thumb: petSVG(r.id, 2, "") };
}
function careerRewardOwned(r) {
  if (r.kind === "acc") return ownedItems.indexOf(r.id) >= 0;
  if (r.kind === "nest") return nestState.stylesOwned.indexOf(r.id) >= 0;
  return !!petsState.owned[r.id];
}
var levelUpQueue = [];
/* Aviso flotante de experiencia: pequeñito, arriba en el
   centro, sin tapar el juego. Si ganas XP varias veces
   seguidas se suma en el mismo aviso. */
var xpToastTotal = 0, xpToastTimer = null;
function showXpToast(amount) {
  xpToastTotal += Math.floor(amount);
  var el = $("#xpToast");
  el.innerHTML = "";
  var star = document.createElement("span");
  star.className = "xp-star"; star.setAttribute("aria-hidden", "true");
  star.textContent = "⭐";
  var box = document.createElement("div");
  var t = document.createElement("div");
  t.className = "xp-text";
  t.textContent = "+" + xpToastTotal + " XP";
  var sub = document.createElement("div");
  sub.className = "xp-sub";
  var level = myLevel();
  sub.textContent = level >= CAREER_MAX_LEVEL
    ? "Nivel " + level + " · ¡máximo!"
    : "Nivel " + level + " · te faltan " +
      (careerXpForLevel(level + 1) - careerState.xp) +
      " XP ⭐ para el nivel " + (level + 1);
  box.appendChild(t); box.appendChild(sub);
  el.appendChild(star); el.appendChild(box);
  el.classList.add("show");
  clearTimeout(xpToastTimer);
  xpToastTimer = setTimeout(function () {
    el.classList.remove("show");
    xpToastTotal = 0;
  }, 2100);
}
function gainXp(amount, quiet, hideToast) {
  if (!amount || amount <= 0) return;
  var before = myLevel();
  careerState.xp += Math.floor(amount);
  saveCareer();
  if (!quiet && !hideToast) showXpToast(amount);
  var after = myLevel();
  refreshLevelPin();
  if (after > before) {
    me.level = after;
    if (entered) netSendPresence();
    if (!quiet) {
      for (var l = before + 1; l <= after; l++) levelUpQueue.push(l);
      maybeShowLevelUp();
    }
  }
}
function maybeShowLevelUp() {
  if (!levelUpQueue.length) return;
  if ($("#levelUp").classList.contains("show")) return;
  /* En mitad de un minijuego no se interrumpe: la ventana
     espera a que lo cierres */
  if (mgOpen && $("#minigame").classList.contains("show")) return;
  var level = levelUpQueue.shift();
  $("#levelUpTitle").textContent = "¡Nivel " + level + "! ⭐";
  var reward = null;
  CAREER_REWARDS.forEach(function (r) {
    if (r.level === level) reward = r;
  });
  $("#levelUpText").innerHTML = reward
    ? "Has subido al nivel <b>" + level + "</b> y hay una recompensa " +
      "exclusiva esperándote. Recógela en <b>Mi carrera</b>, en tu " +
      "perfil de pollito."
    : "Has subido al nivel <b>" + level + "</b>. Sigue jugando: " +
      "cada 2 niveles hay una recompensa en <b>Mi carrera</b>, en " +
      "tu perfil de pollito.";
  $("#levelUp").classList.add("show");
  sfx("sparkle");
  if (animationsOn && !reducedMotion()) {
    var card = $("#levelUp .levelup-card");
    card.animate([
      { transform: "scale(.8) rotate(-2deg)", opacity: 0 },
      { transform: "scale(1.04) rotate(1deg)", opacity: 1, offset: .6 },
      { transform: "scale(1) rotate(0)", opacity: 1 }
    ], { duration: 480, easing: "ease-out" });
  }
  $("#levelUpGoBtn").focus();
}
function closeLevelUp() {
  $("#levelUp").classList.remove("show");
  if (levelUpQueue.length) setTimeout(maybeShowLevelUp, 250);
}
$("#levelUpCloseBtn").addEventListener("click", closeLevelUp);
$("#levelUp").addEventListener("click", function (e) {
  if (e.target === this) closeLevelUp();
});
$("#levelUpGoBtn").addEventListener("click", function () {
  levelUpQueue = [];
  $("#levelUp").classList.remove("show");
  openCareer();
});
function refreshLevelPin() {
  var pin = $("#levelPinNum");
  if (pin) pin.textContent = "Nv. " + myLevel();
}
function renderCareer() {
  var level = myLevel();
  var xpNow = careerState.xp;
  var xpThis = careerXpForLevel(level);
  var xpNext = level >= CAREER_MAX_LEVEL ? xpThis
    : careerXpForLevel(level + 1);
  $("#careerLevelBig").textContent = "Nv. " + level;
  $("#careerLevelTitle").textContent =
    "Nivel " + level + " de " + CAREER_MAX_LEVEL;
  var xpInLevel = Math.max(0, xpNow - xpThis);
  var xpForNext = Math.max(1, xpNext - xpThis);
  var xpMissing = Math.max(0, xpNext - xpNow);
  $("#careerXpText").textContent = level >= CAREER_MAX_LEVEL
    ? "¡Nivel máximo! Eres una leyenda de la isla 🦄"
    : "Te faltan " + xpMissing + " XP ⭐ para subir al nivel " +
      (level + 1) + " · llevas " + xpInLevel + " de " + xpForNext +
      " XP en este nivel.";
  var pct = level >= CAREER_MAX_LEVEL ? 100
    : Math.round(clamp(xpInLevel / xpForNext, 0, 1) * 100);
  $("#careerBarFill").style.width = pct + "%";
  $("#careerBarStar").style.left = pct + "%";
  $("#careerBarFrom").textContent = "Nv. " + level;
  $("#careerBarXp").textContent = level >= CAREER_MAX_LEVEL
    ? "¡máximo! 🦄" : xpInLevel + " / " + xpForNext + " XP";
  $("#careerBarTo").textContent = level >= CAREER_MAX_LEVEL
    ? "🦄 Nv. " + CAREER_MAX_LEVEL : "Nv. " + (level + 1);
  var bar = $("#careerBar");
  bar.setAttribute("aria-valuenow", String(pct));
  bar.setAttribute("aria-valuetext", level >= CAREER_MAX_LEVEL
    ? "Nivel máximo, " + CAREER_MAX_LEVEL
    : xpInLevel + " de " + xpForNext + " XP; te faltan " +
      xpMissing + " XP para el nivel " + (level + 1));
  var box = $("#careerRewards");
  box.innerHTML = "";
  CAREER_REWARDS.forEach(function (r) {
    var def = careerRewardDef(r);
    var claimed = careerState.claimed.indexOf(r.level) >= 0 ||
      careerRewardOwned(r);
    var ready = !claimed && level >= r.level;
    var row = document.createElement("div");
    row.className = "career-reward" + (ready ? " ready" :
      claimed ? " claimed" : " locked");
    var ico = document.createElement("div");
    ico.className = "career-reward-ico";
    ico.setAttribute("aria-hidden", "true");
    if (def.thumb) ico.innerHTML = def.thumb;
    else ico.textContent = def.emoji;
    var txt = document.createElement("div");
    txt.className = "career-reward-txt";
    var b = document.createElement("b");
    b.textContent = def.emoji + " " + def.name;
    var tag = document.createElement("span");
    tag.className = "career-tag";
    tag.textContent = "⭐ Niveles · Nv. " + r.level;
    var small = document.createElement("small");
    small.style.display = "block";
    small.textContent = claimed ? "Ya es tuyo ✓"
      : ready ? "¡Listo para recoger! 🎁"
      : "Se desbloquea al llegar a ese nivel";
    txt.appendChild(b); txt.appendChild(tag); txt.appendChild(small);
    row.appendChild(ico); row.appendChild(txt);
    if (ready) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "career-claim-btn";
      btn.textContent = "🎁 Recoger";
      btn.setAttribute("aria-label",
        "Recoger " + def.name + " del nivel " + r.level);
      btn.addEventListener("click", function () { claimCareerReward(r); });
      row.appendChild(btn);
    } else if (claimed) {
      var done = document.createElement("span");
      done.className = "career-claimed";
      done.textContent = "✓ Tuyo";
      row.appendChild(done);
    } else {
      var lock = document.createElement("span");
      lock.className = "career-lock";
      lock.setAttribute("aria-hidden", "true");
      lock.textContent = "🔒";
      row.appendChild(lock);
    }
    box.appendChild(row);
  });
}
function claimCareerReward(r) {
  if (myLevel() < r.level || careerRewardOwned(r)) { renderCareer(); return; }
  if (careerState.claimed.indexOf(r.level) < 0)
    careerState.claimed.push(r.level);
  saveCareer();
  var def = careerRewardDef(r);
  if (r.kind === "acc") {
    ownedItems.push(r.id);
    store.set("owned", ownedItems);
    var item = shopItemFor("acc", r.id);
    if (item) equipItem(item);
  } else if (r.kind === "nest") {
    nestState.stylesOwned.push(r.id);
    nestState.style = r.id;
    saveNest();
    refreshNestRoom();
  } else {
    petsState.owned[r.id] = { name: petDef(r.id).defName, acc: "",
      care: defaultPetCare() };
    savePets();
    equipPet(r.id);
  }
  sfx("sparkle");
  queueToast("star", "🎁 " + def.name + " es tuyo",
    r.kind === "pet" ? "El unicornio ya vuela a tu lado 🦄"
    : r.kind === "nest" ? "Tu nido ya luce su nuevo estilo"
    : "Ya lo llevas puesto. ¡Te queda genial!", null);
  renderCareer();
  refreshLevelPin();
}
function openCareer() {
  $("#profile").classList.remove("show");
  renderCareer();
  $("#career").classList.add("show");
  resetModalScroll("#career");
  $("#closeCareer").focus();
}
function closeCareer() {
  $("#career").classList.remove("show");
  $("#menuBtn").focus();
}
function backToProfile() {
  $("#career").classList.remove("show");
  openProfile();
}
$("#careerBtn").addEventListener("click", openCareer);
$("#careerBackBtn").addEventListener("click", backToProfile);
function closeCareerHelp() {
  $("#careerHelp").classList.remove("show");
  $("#careerHelpBtn").focus();
}
$("#careerHelpBtn").addEventListener("click", function () {
  $("#careerHelp").classList.add("show");
  resetModalScroll("#careerHelp");
  $("#closeCareerHelp").focus();
});
$("#closeCareerHelp").addEventListener("click", closeCareerHelp);
$("#careerHelpOkBtn").addEventListener("click", closeCareerHelp);
$("#careerHelp").addEventListener("click", function (e) {
  if (e.target === this) closeCareerHelp();
});
$("#closeCareer").addEventListener("click", closeCareer);
$("#career").addEventListener("click", function (e) {
  if (e.target === this) closeCareer();
});
function awardMaiz(n, silent, sourceEl, noXp) {
  if (!n || n <= 0) return;
  /* Jugar da experiencia: cada premio suma XP para Mi carrera
     (los maíces de admin no cuentan) */
  if (!noXp) gainXp(Math.min(60, Math.max(4, Math.round(n / 2))));
  var from = maizTotal;
  maizTotal += n;
  saveMaiz();
  /* Con animaciones (y sin «menos movimiento») los 🌽 vuelan hasta
     el saldo con su tintineo y el número cuenta hacia arriba;
     sin ellas, el saldo nuevo aparece al momento */
  var animate = animationsOn && !reducedMotion();
  if (animate) {
    /* Si el premio viene de un minijuego abierto, a celebrarlo */
    if (mgOpen && $("#minigame").classList.contains("show")) mgCelebrate();
    flyCornToBalance(n, sourceEl);
    countUpBalances(from, maizTotal);
    if (!silent) setTimeout(function () { sfx("coin"); }, 430);
  } else {
    balanceCountToken++;
    setAllBalances(maizTotal);
    if (!silent) sfx("coin");
  }
}

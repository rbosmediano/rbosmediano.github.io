"use strict";
/* Pio Island · Servir muffins, Vuela mascota, Pesca y Carrera
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ----- 🧁 Servir muffins (Cafetería, contra reloj) -----
   Barra con cola de clientes: cada pollito pide uno o dos
   muffins y tiene su paciencia; si se le acaba, se va y pierdes
   la racha. Acertar seguido da combo con segundos extra, de vez
   en cuando llega un pedido dorado que regala tiempo, y fallar
   quita 1 segundo. Premio una sola vez al acabar el turno. */
var MUFFINS = [
  { id: "maiz", emo: "🌽", name: "de maíz" },
  { id: "fresa", emo: "🍓", name: "de fresa" },
  { id: "choco", emo: "🍫", name: "de chocolate" },
  { id: "nieve", emo: "❄️", name: "de nieve" }
];
var MUFFIN_CUSTOMERS = [
  { name: "Lola", face: "🐣" }, { name: "Teo", face: "🐥" },
  { name: "Nube", face: "🐤" }, { name: "Pompón", face: "🐣" },
  { name: "Brisa", face: "🐥" }, { name: "Copito", face: "🐤" },
  { name: "Tula", face: "🐣" }, { name: "Roco", face: "🐥" }
];
var muffinGame = { state: "idle", order: null, queue: [], served: 0,
  streak: 0, bestStreak: 0, endsAt: 0, timer: null, rewarded: false,
  left: 0 };
function muffinById(id) {
  for (var i = 0; i < MUFFINS.length; i++)
    if (MUFFINS[i].id === id) return MUFFINS[i];
  return MUFFINS[0];
}
function makeMuffinOrder() {
  var items = [pick(MUFFINS).id];
  /* A partir de 6 servidos, a veces piden dos muffins */
  if (muffinGame.served >= 6 && Math.random() < 0.45)
    items.push(pick(MUFFINS).id);
  var patience = Math.max(4500, 7500 - muffinGame.served * 140);
  return { customer: pick(MUFFIN_CUSTOMERS), items: items,
    remaining: items.slice(),
    done: items.map(function () { return false; }),
    golden: Math.random() < 0.12,
    patienceMs: patience, deadline: 0 };
}
function renderMuffinOrder(popText) {
  var box = $("#muffinOrder");
  var o = muffinGame.order;
  var left = muffinGame.state === "running"
    ? Math.max(0, (muffinGame.endsAt - performance.now()) / 1000) : 45;
  var hud = '<div class="muffin-hud">' +
    '<span class="muffin-chip">⏰ ' + Math.ceil(left) + ' s</span>' +
    '<span class="muffin-chip">🧁 Servidos: ' + muffinGame.served + '</span>' +
    '<span class="muffin-chip' + (muffinGame.streak >= 3 ? " combo-hot" : "") +
    '">🔥 Racha: ' + muffinGame.streak + '</span></div>' +
    '<div class="muffin-timebar' + (left <= 10 ? " low" : "") +
    '"><i style="width:' + clamp(left / 45 * 100, 0, 100) + '%"></i></div>';
  if (!o) {
    box.innerHTML = hud +
      '<div class="muffin-customer-row"><span class="muffin-face" aria-hidden="true">🧁</span>' +
      '<div class="muffin-bubble"><b>La barra de muffins</b>' +
      '<small>Pedidos dobles y combos con segundos extra.</small></div></div>';
    return;
  }
  var want = o.items.map(function (id, i) {
    var done = !!o.done[i];
    var m = muffinById(id);
    return '<span class="' + (done ? "done" : "") + '">' + m.emo +
      " muffin " + m.name + (done ? " ✓" : "") + "</span>";
  }).join("");
  var queue = muffinGame.queue.map(function (q) {
    return '<span class="q-face" title="' + q.customer.name + '">' +
      q.customer.face + "</span>";
  }).join("");
  box.innerHTML = hud +
    '<div class="muffin-customer-row"><span class="muffin-face" aria-hidden="true">' +
    o.customer.face + '</span><div class="muffin-bubble"><b>' +
    (o.golden ? "🌟 " : "") + o.customer.name + " pide:</b>" +
    '<div class="muffin-want">' + want + "</div>" +
    (o.golden ? "<small>Pedido dorado: acertar regala +3 s ✨</small>" : "") +
    "</div></div>" +
    '<div class="muffin-patience" aria-hidden="true"><i></i></div>' +
    (queue ? '<div class="muffin-queue">En la cola:' + queue + "</div>" : "") +
    (popText ? '<span class="muffin-pop" aria-hidden="true">' + popText + "</span>" : "");
  muffinPatienceBar();
}
function muffinPatienceBar() {
  var o = muffinGame.order;
  var bar = document.querySelector("#muffinOrder .muffin-patience");
  if (!bar || !o || muffinGame.state !== "running") return;
  var frac = clamp((o.deadline - performance.now()) / o.patienceMs, 0, 1);
  bar.classList.toggle("low", frac < 0.32);
  var fill = bar.querySelector("i");
  if (fill) fill.style.width = (frac * 100) + "%";
}
function setupMuffin() {
  cleanupMuffin();
  muffinGame.state = "idle";
  muffinGame.order = null;
  muffinGame.queue = [];
  muffinGame.served = 0; muffinGame.streak = 0;
  muffinGame.bestStreak = 0; muffinGame.rewarded = false;
  muffinGame.left = 0;
  var grid = $("#muffinGrid");
  grid.innerHTML = "";
  MUFFINS.forEach(function (m, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "muffin-btn";
    b.dataset.muffin = m.id;
    b.innerHTML = '<span class="muffin-emo" aria-hidden="true">' + m.emo +
      '🧁</span><span class="muffin-name">Muffin ' + m.name +
      "</span><small>tecla " + (i + 1) + "</small>";
    b.setAttribute("aria-label", "Servir muffin " + m.name);
    b.addEventListener("click", function () { serveMuffin(m, b); });
    grid.appendChild(b);
  });
  renderMuffinOrder();
  $("#muffinStatus").textContent =
    "45 segundos: racha de 3 = +2 s 🔥, pedido dorado = +3 s 🌟, fallar quita 1 s.";
  var btn = $("#muffinBtn");
  btn.disabled = false;
  btn.textContent = "¡A servir! 🧁";
  renderMgRecords();
}
function cleanupMuffin() {
  if (muffinGame.timer) { clearInterval(muffinGame.timer); muffinGame.timer = null; }
}
function nextMuffinOrder(popText) {
  while (muffinGame.queue.length < 2)
    muffinGame.queue.push(makeMuffinOrder());
  muffinGame.order = muffinGame.queue.shift();
  muffinGame.order.deadline = performance.now() + muffinGame.order.patienceMs;
  muffinGame.queue.push(makeMuffinOrder());
  renderMuffinOrder(popText);
}
function muffinHud() {
  /* El HUD vive dentro de la tarjeta del cliente */
  var chips = document.querySelectorAll("#muffinOrder .muffin-chip");
  if (chips.length >= 3 && muffinGame.state === "running") {
    var left = Math.max(0, (muffinGame.endsAt - performance.now()) / 1000);
    chips[0].textContent = "⏰ " + Math.ceil(left) + " s";
    chips[1].textContent = "🧁 Servidos: " + muffinGame.served;
    chips[2].textContent = "🔥 Racha: " + muffinGame.streak;
    chips[2].classList.toggle("combo-hot", muffinGame.streak >= 3);
    var tb = document.querySelector("#muffinOrder .muffin-timebar");
    if (tb) {
      tb.classList.toggle("low", left <= 10);
      var fill = tb.querySelector("i");
      if (fill) fill.style.width = clamp(left / 45 * 100, 0, 100) + "%";
    }
  }
  muffinPatienceBar();
}
function startMuffin() {
  cleanupMuffin();
  muffinGame.state = "running";
  muffinGame.served = 0; muffinGame.streak = 0;
  muffinGame.bestStreak = 0; muffinGame.rewarded = false;
  muffinGame.left = 0;
  muffinGame.queue = [];
  muffinGame.endsAt = performance.now() + 45000;
  nextMuffinOrder();
  $("#muffinStatus").textContent = "¡Marchando! Sirve a cada cliente lo suyo 🧁💨";
  var btn = $("#muffinBtn");
  btn.disabled = true;
  btn.textContent = "Sirviendo… 🧁💨";
  sfx("go");
  muffinGame.timer = setInterval(function () {
    if (muffinGame.state !== "running") return;
    var now = performance.now();
    if (now >= muffinGame.endsAt) { finishMuffin(); return; }
    if (muffinGame.order && now >= muffinGame.order.deadline) {
      /* Se le acabó la paciencia: se va y pierdes la racha */
      var gone = muffinGame.order.customer.name;
      muffinGame.left++;
      muffinGame.streak = 0;
      sfx("splat");
      var box = $("#muffinOrder");
      box.classList.remove("angry");
      void box.offsetWidth;
      box.classList.add("angry");
      $("#muffinStatus").textContent =
        "😢 " + gone + " se cansó de esperar y se fue. ¡A por el siguiente!";
      nextMuffinOrder("😢");
      return;
    }
    muffinHud();
  }, 120);
}
function serveMuffin(m, btn) {
  if (muffinGame.state !== "running" || !muffinGame.order) return;
  if (performance.now() >= muffinGame.endsAt) { finishMuffin(); return; }
  var o = muffinGame.order;
  var idx = o.remaining.indexOf(m.id);
  if (idx >= 0) {
    o.remaining.splice(idx, 1);
    for (var di = 0; di < o.items.length; di++)
      if (o.items[di] === m.id && !o.done[di]) { o.done[di] = true; break; }
    sfx("sparkle");
    if (btn && animationsOn && !reducedMotion()) {
      btn.classList.remove("served");
      void btn.offsetWidth;
      btn.classList.add("served");
    }
    if (o.remaining.length) {
      renderMuffinOrder("¡Uno! ✓");
      $("#muffinStatus").textContent =
        "✓ ¡Ese era! A " + o.customer.name + " le falta otro muffin.";
      return;
    }
    muffinGame.served++;
    muffinGame.streak++;
    muffinGame.bestStreak = Math.max(muffinGame.bestStreak, muffinGame.streak);
    var pop = "+1 🧁";
    var note = "😋 ¡" + o.customer.name + " se va contento!";
    if (o.golden) {
      muffinGame.endsAt += 3000;
      pop = "🌟 +3 s";
      note = "🌟 ¡Pedido dorado servido! +3 segundos.";
      sfx("fanfare");
    }
    if (muffinGame.streak % 3 === 0) {
      muffinGame.endsAt += 2000;
      pop = "🔥 Combo x" + muffinGame.streak + " +2 s";
      note = "🔥 ¡Combo de " + muffinGame.streak + "! +2 segundos.";
    }
    var box = $("#muffinOrder");
    box.classList.remove("happy");
    void box.offsetWidth;
    box.classList.add("happy");
    $("#muffinStatus").textContent = note;
    nextMuffinOrder(pop);
  } else {
    muffinGame.streak = 0;
    muffinGame.endsAt -= 1000;
    o.deadline -= 1200;
    sfx("splat");
    if (btn && animationsOn && !reducedMotion()) {
      btn.classList.remove("wrong");
      void btn.offsetWidth;
      btn.classList.add("wrong");
    }
    $("#muffinStatus").textContent =
      "🙈 ¡Ese no era! " + o.customer.name + " quería " +
      o.remaining.map(function (id) {
        var mm = muffinById(id);
        return mm.emo + " " + mm.name;
      }).join(" y ") + ". −1 s";
    muffinHud();
    if (performance.now() >= muffinGame.endsAt) finishMuffin();
  }
}
function finishMuffin() {
  if (muffinGame.state !== "running") return;
  muffinGame.state = "finished";
  cleanupMuffin();
  var prize = muffinGame.served === 0 ? 5
    : Math.min(45, 8 + muffinGame.served * 2 + muffinGame.bestStreak);
  if (!muffinGame.rewarded) {
    muffinGame.rewarded = true;
    muffinPlayed++;
    store.set("muffinPlayed", muffinPlayed);
    if (muffinGame.served > muffinBest) {
      muffinBest = muffinGame.served;
      store.set("muffinBest", muffinBest);
    }
    awardMaiz(prize, false, $("#muffinGrid"));
    stampEvent("muffin", { served: muffinGame.served });
  }
  muffinGame.order = null;
  renderMuffinOrder();
  $("#muffinStatus").textContent =
    "🧁 ¡Se acabó el turno! Has servido a " + muffinGame.served +
    " clientes" +
    (muffinGame.bestStreak >= 3
      ? " con una racha de " + muffinGame.bestStreak + " 🔥" : "") +
    (muffinGame.left ? " y se te escaparon " + muffinGame.left + " 😢" : "") +
    ". +" + maizAmount(prize);
  showBubble(me, "🧁 ¡Clientes servidos: " + muffinGame.served + "!", 3000);
  sfx("fanfare");
  var btn = $("#muffinBtn");
  btn.disabled = false;
  btn.textContent = "Servir otra vez 🧁";
  renderMgRecords();
}
function muffinMainButton() {
  if (muffinGame.state === "idle" || muffinGame.state === "finished")
    startMuffin();
}

/* ----- 🎪 ¡Vuela, mascota! (Parque) -----
   El cañón de feria del Parque: fija el ángulo, carga la
   potencia y lanza a tu mascota por los anillos de maíz
   hasta el pajar. Tres lanzamientos; premio según puntos,
   una sola vez por partida. Los contadores guardados de la
   antigua carrera se conservan como victorias/partidas. */
var petRace = { state: "idle", raf: null, timers: [], rewarded: false,
  shotsLeft: 3, score: 0, ringsGot: 0, angle: 45, power: 65,
  phase: 0, lastFrame: 0, pet: null, rings: [], stars: [], wind: 0, trailAt: 0 };
function petFlyScene() { return $("#petRaceTrack"); }
function petFlyCannonSVG() {
  return '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    '<g class="petfly-barrel" style="transform-origin:38px 62px">' +
    '<rect x="30" y="50" width="58" height="24" rx="11" fill="#3a4756" ' +
    'stroke="' + INK + '" stroke-width="3.6"/>' +
    '<rect x="76" y="46" width="14" height="32" rx="6" fill="#e63946" ' +
    'stroke="' + INK + '" stroke-width="3.4"/>' +
    '<circle cx="34" cy="62" r="13" fill="#5b6b7d" stroke="' + INK +
    '" stroke-width="3.4"/></g>' +
    '<polygon points="18,96 58,96 46,66 30,66" fill="#8a5a2b" stroke="' +
    INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<circle cx="30" cy="90" r="11" fill="#c98d4e" stroke="' + INK +
    '" stroke-width="3.4"/><circle cx="52" cy="90" r="11" fill="#c98d4e" ' +
    'stroke="' + INK + '" stroke-width="3.4"/>' +
    '<polygon points="' + starPoints(38, 78, 8, 3.6) +
    '" fill="#ffd93b" stroke="#a86e04" stroke-width="2"/></svg>';
}
function setupPetRace() {
  cleanupPetRace();
  petRace.state = "idle";
  petRace.rewarded = false;
  petRace.shotsLeft = 3;
  petRace.score = 0;
  petRace.ringsGot = 0;
  var scene = petFlyScene();
  scene.className = "petfly-sky";
  scene.setAttribute("aria-label",
    "Cañón de feria: tu mascota volará por los anillos de maíz hasta el pajar");
  scene.innerHTML =
    '<div class="petfly-cloud" style="left:16%;top:12%;width:74px;height:24px"></div>' +
    '<div class="petfly-cloud" style="left:56%;top:7%;width:92px;height:28px"></div>' +
    '<div class="petfly-cloud" style="left:80%;top:20%;width:60px;height:20px"></div>' +
    '<div class="petfly-ground"></div>' +
    '<div class="petfly-hay" style="left:86%"></div>' +
    '<div class="petfly-hud" aria-hidden="true"></div>' +
    '<div class="petfly-cannon">' + petFlyCannonSVG() + "</div>" +
    '<div class="petfly-pet" style="left:12%;top:66%"></div>';
  var meters = document.createElement("div");
  meters.className = "petfly-meters";
  meters.innerHTML =
    '<div class="petfly-meter angle"><b>🎯 Ángulo <span class="petfly-angle-num">45°</span></b>' +
    '<div class="petfly-meter-track"><div class="petfly-meter-fill"></div></div></div>' +
    '<div class="petfly-meter power"><b>💪 Potencia <span class="petfly-power-num">65</span></b>' +
    '<div class="petfly-meter-track"><div class="petfly-meter-fill"></div></div></div>';
  scene.after(meters);
  petRace.metersEl = meters;
  petRace.petEl = scene.querySelector(".petfly-pet");
  petRace.barrelEl = scene.querySelector(".petfly-barrel");
  petRace.pet = { x: 12, y: 66, vx: 0, vy: 0, rot: 0, bounced: false,
    maxX: 12 };
  petFlyDraw();
  var btn = $("#petRaceBtn");
  if (!me.pet) {
    $("#petRaceStatus").textContent =
      "🎪 Necesitas una mascota contigo para volar. Adopta una en la Tienda de mascotas y vuelve al Parque.";
    btn.disabled = false;
    btn.textContent = "Ir a por una mascota 🐾";
    renderMgRecords();
    return;
  }
  petRace.petEl.innerHTML = petSVG(me.pet.id, 2, me.pet.acc);
  petFlyNewShot(true);
  $("#petRaceStatus").textContent =
    "🎪 ¡El cañón de feria! " + me.pet.name + " quiere volar: sigue los puntos de la trayectoria, ten en cuenta el viento 🌬️ y busca el anillo dorado ✨ y la diana del pajar 🎯. Tres lanzamientos.";
  btn.disabled = false;
  btn.textContent = "¡Apuntar! 🎯";
  renderMgRecords();
}
function petFlyNewShot(first) {
  var scene = petFlyScene();
  scene.querySelectorAll(".petfly-ring,.petfly-star")
    .forEach(function (el) { el.remove(); });
  petRace.rings = [];
  petRace.stars = [];
  petRace.wind = Math.round(rand(-6, 6));
  var goldenAt = Math.random() < 0.5 ? Math.floor(Math.random() * 3) : -1;
  [[34, 34], [52, 22], [70, 36]].forEach(function (pt, ri) {
    var ring = { x: pt[0] + rand(-3, 3), y: pt[1] + rand(-4, 4), got: false,
      golden: ri === goldenAt };
    var el = document.createElement("div");
    el.className = "petfly-ring" + (ring.golden ? " golden" : "");
    el.setAttribute("aria-hidden", "true");
    el.style.left = ring.x + "%";
    el.style.top = ring.y + "%";
    scene.appendChild(el);
    ring.el = el;
    petRace.rings.push(ring);
  });
  [[43, 50], [61, 46], [79, 54]].forEach(function (pt) {
    var star = { x: pt[0] + rand(-3, 3), y: pt[1] + rand(-4, 4), got: false };
    var el = document.createElement("div");
    el.className = "petfly-star";
    el.setAttribute("aria-hidden", "true");
    el.textContent = "⭐";
    el.style.left = star.x + "%";
    el.style.top = star.y + "%";
    scene.appendChild(el);
    star.el = el;
    petRace.stars.push(star);
  });
  petRace.pet = { x: 12, y: 66, vx: 0, vy: 0, rot: 0, bounced: false,
    maxX: 12 };
  petRace.angle = 45;
  petRace.power = 65;
  petFlyDraw();
  petFlyHud();
  if (!first) {
    $("#petRaceStatus").textContent =
      "🎪 Lanzamiento " + (4 - petRace.shotsLeft) + " de 3 · Puntos: " +
      petRace.score + ". ¡A apuntar otra vez!";
    var btn = $("#petRaceBtn");
    btn.disabled = false;
    btn.textContent = "¡Apuntar! 🎯";
  }
}
function petFlyHud() {
  var hud = petFlyScene().querySelector(".petfly-hud");
  if (!hud) return;
  var shot = Math.min(3, 4 - petRace.shotsLeft);
  var wind = petRace.wind === 0 ? "🌬️ Sin viento"
    : "🌬️ Viento " + (petRace.wind > 0 ? "→" : "←") + " " +
      Math.abs(petRace.wind);
  hud.innerHTML = "<span>🎪 Tiro " + shot + " de 3</span><span>⭐ " +
    petRace.score + " puntos</span><span>" + wind + "</span>";
}
function petFlyPop(x, y, text) {
  var el = document.createElement("div");
  el.className = "petfly-pop";
  el.textContent = text;
  el.style.left = x + "%";
  el.style.top = y + "%";
  petFlyScene().appendChild(el);
  petRace.timers.push(setTimeout(function () { el.remove(); }, 950));
}
function petFlyPreview() {
  var scene = petFlyScene();
  scene.querySelectorAll(".petfly-dot").forEach(function (el) { el.remove(); });
  if (petRace.state !== "angle" && petRace.state !== "power") return;
  var rad = petRace.angle * Math.PI / 180, speed = petRace.power * 0.8;
  var x = 12, y = 66, vx = Math.cos(rad) * speed,
    vy = -Math.sin(rad) * speed * 1.12;
  for (var i = 0; i < 42; i++) {
    vx += petRace.wind * 0.09;
    vy += 55 * 0.09;
    x += vx * 0.09;
    y += vy * 0.09;
    if (y >= 76 || x >= 99) break;
    if (i % 3 === 1) {
      var dot = document.createElement("div");
      dot.className = "petfly-dot";
      dot.setAttribute("aria-hidden", "true");
      dot.style.left = x + "%";
      dot.style.top = y + "%";
      scene.appendChild(dot);
    }
  }
}
function petFlyDraw() {
  if (!petRace.petEl || !petRace.pet) return;
  petRace.petEl.style.left = petRace.pet.x + "%";
  petRace.petEl.style.top = petRace.pet.y + "%";
  petRace.petEl.style.transform = "translate(-50%,-50%) rotate(" +
    Math.round(petRace.pet.rot) + "deg)";
  if (petRace.barrelEl)
    petRace.barrelEl.style.transform =
      "rotate(" + (-petRace.angle) + "deg)";
  if (petRace.metersEl) {
    var aFill = petRace.metersEl.querySelector(".angle .petfly-meter-fill");
    var pFill = petRace.metersEl.querySelector(".power .petfly-meter-fill");
    if (aFill) aFill.style.width =
      Math.round((petRace.angle - 15) / 60 * 100) + "%";
    if (pFill) pFill.style.width =
      Math.round((petRace.power - 30) / 70 * 100) + "%";
    var aNum = petRace.metersEl.querySelector(".petfly-angle-num");
    var pNum = petRace.metersEl.querySelector(".petfly-power-num");
    if (aNum) aNum.textContent = Math.round(petRace.angle) + "°";
    if (pNum) pNum.textContent = Math.round(petRace.power);
  }
  petFlyPreview();
}
function cleanupPetRace() {
  if (petRace.raf) cancelAnimationFrame(petRace.raf);
  petRace.raf = null;
  (petRace.timers || []).forEach(clearTimeout);
  petRace.timers = [];
  if (petRace.metersEl) { petRace.metersEl.remove(); petRace.metersEl = null; }
}
function petFlyOscillate() {
  if (petRace.state !== "angle" && petRace.state !== "power") return;
  var now = performance.now();
  var dt = Math.min(0.05, (now - petRace.lastFrame) / 1000);
  petRace.lastFrame = now;
  var slow = (!animationsOn || reducedMotion()) ? 0.55 : 1;
  petRace.phase += dt * slow;
  if (petRace.state === "angle")
    petRace.angle = 45 + 30 * Math.sin(petRace.phase * 2.3);
  else
    petRace.power = 65 + 35 * Math.sin(petRace.phase * 3.2);
  petFlyDraw();
  petRace.raf = requestAnimationFrame(petFlyOscillate);
}
function petFlyFrame() {
  if (petRace.state !== "flying") return;
  var now = performance.now();
  var dt = Math.min(0.033, (now - petRace.lastFrame) / 1000);
  petRace.lastFrame = now;
  var p = petRace.pet;
  p.vx += petRace.wind * dt;
  p.vy += 55 * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.rot = clamp(p.vy * 1.1, -38, 55);
  if (p.x > p.maxX) p.maxX = p.x;
  petRace.rings.forEach(function (ring) {
    if (!ring.got && Math.hypot(p.x - ring.x, (p.y - ring.y) * 1.25) < 7.5) {
      ring.got = true;
      ring.el.classList.add("got");
      petRace.ringsGot++;
      var pts = ring.golden ? 25 : 10;
      petRace.score += pts;
      sfx("sparkle");
      petFlyPop(ring.x, ring.y - 6, "+" + pts);
      petFlyHud();
      $("#petRaceStatus").textContent = (ring.golden
        ? "✨ ¡Anillo dorado! +25"
        : "🌽 ¡Anillo de maíz! +10") + " · Puntos: " + petRace.score;
    }
  });
  petRace.stars.forEach(function (star) {
    if (!star.got && Math.hypot(p.x - star.x, (p.y - star.y) * 1.25) < 6.5) {
      star.got = true;
      star.el.classList.add("got");
      petRace.score += 5;
      sfx("pop");
      petFlyPop(star.x, star.y - 6, "+5");
      petFlyHud();
    }
  });
  petFlyDraw();
  if (animationsOn && !reducedMotion() && now - petRace.trailAt > 45) {
    petRace.trailAt = now;
    var trail = document.createElement("div");
    trail.className = "petfly-trail";
    trail.setAttribute("aria-hidden", "true");
    trail.style.left = p.x + "%";
    trail.style.top = p.y + "%";
    petFlyScene().appendChild(trail);
    petRace.timers.push(setTimeout(function () { trail.remove(); }, 600));
  }
  if (p.y >= 76 && p.vy > 0) {
    if (!p.bounced && p.vy > 16) {
      p.bounced = true;
      p.y = 76;
      p.vy *= -0.42;
      p.vx *= 0.72;
      sfx("popSoft");
      $("#petRaceStatus").textContent =
        "💨 ¡Un bote en la hierba! " + me.pet.name + " sigue volando…";
    } else {
      petFlyLand();
      return;
    }
  }
  if (p.x >= 99) { petFlyLand(); return; }
  petRace.raf = requestAnimationFrame(petFlyFrame);
}
function petFlyLand() {
  var p = petRace.pet;
  p.y = Math.min(p.y, 76);
  p.rot = 0;
  petFlyDraw();
  var distBonus = Math.floor(clamp(p.maxX, 0, 99) / 10);
  var hay = p.x >= 79 && p.x <= 94;
  var bullseye = p.x >= 83.5 && p.x <= 88.5;
  petRace.score += distBonus + (bullseye ? 25 : hay ? 15 : 0);
  if (bullseye) petFlyPop(p.x, 62, "🎯 +25");
  petFlyHud();
  petRace.shotsLeft--;
  sfx(hay ? "fanfare" : "pop");
  var msg = bullseye
    ? "🎯 ¡Diana en el centro del pajar! +25 y +" + distBonus + " por distancia."
    : hay
    ? "🌾 ¡Aterrizaje en el pajar! +15 y +" + distBonus + " por distancia."
    : "🐾 " + me.pet.name + " aterriza en la hierba. +" + distBonus +
      " por distancia.";
  if (petRace.shotsLeft > 0) {
    petRace.state = "landed";
    $("#petRaceStatus").textContent = msg + " Puntos: " + petRace.score +
      ". Quedan " + petRace.shotsLeft +
      (petRace.shotsLeft === 1 ? " lanzamiento." : " lanzamientos.");
    var btn = $("#petRaceBtn");
    btn.disabled = false;
    btn.textContent = "Siguiente lanzamiento 🎪";
  } else {
    finishPetRace(msg);
  }
}
function finishPetRace(lastMsg) {
  petRace.state = "finished";
  cleanupPetRace();
  var prize = clamp(Math.round(petRace.score / 2), 8, 40);
  var win = prize >= 32 || petRace.ringsGot >= 7;
  if (!petRace.rewarded) {
    petRace.rewarded = true;
    petRacePlayed++;
    if (win) petRaceWins++;
    if (petRace.score > petFlyBest) {
      petFlyBest = petRace.score;
      store.set("petFlyBest", petFlyBest);
    }
    store.set("petRacePlayed", petRacePlayed);
    store.set("petRaceWins", petRaceWins);
    awardMaiz(prize, false, $("#petRaceTrack"));
    stampEvent("petrace", { win: win });
  }
  $("#petRaceStatus").textContent = lastMsg + " 🎉 Total: " +
    petRace.score + " puntos y " + petRace.ringsGot +
    " anillos. +" + maizAmount(prize) +
    (win ? " ¡Vuelo de campeona! 🏆" : "");
  showBubble(me, "🎪 " + me.pet.name + " ha volado por " +
    petRace.ringsGot + " anillos 🌽", 3000);
  sfx(win ? "fanfare" : "sparkle");
  var btn = $("#petRaceBtn");
  btn.disabled = false;
  btn.textContent = "Volar otra vez 🎪";
  renderMgRecords();
}
function startPetRace() {
  if (!me.pet) {
    closeMinigame(false);
    goToTiendas("MASCOTAS");
    return;
  }
  setupPetRace();
  petRaceMainButton();
}
function petRaceMainButton() {
  var btn = $("#petRaceBtn");
  if (!me.pet) { startPetRace(); return; }
  if (petRace.state === "idle" || petRace.state === "finished") {
    if (petRace.state === "finished") setupPetRace();
    petRace.state = "angle";
    petRace.phase = 0;
    petRace.lastFrame = performance.now();
    $("#petRaceStatus").textContent =
      "🎯 El ángulo se mueve… ¡toca para fijarlo!";
    btn.textContent = "¡Fijar ángulo! 🎯";
    petRace.raf = requestAnimationFrame(petFlyOscillate);
  } else if (petRace.state === "angle") {
    petRace.state = "power";
    petRace.phase = 0;
    sfx("pop");
    $("#petRaceStatus").textContent =
      "💪 Ángulo " + Math.round(petRace.angle) +
      "°. Ahora la potencia… ¡toca para cargar!";
    btn.textContent = "¡Fuego! 🎉";
  } else if (petRace.state === "power") {
    petRace.state = "flying";
    if (petRace.raf) cancelAnimationFrame(petRace.raf);
    var rad = petRace.angle * Math.PI / 180;
    var speed = petRace.power * 0.8;
    petRace.pet.vx = Math.cos(rad) * speed;
    petRace.pet.vy = -Math.sin(rad) * speed * 1.12;
    petRace.lastFrame = performance.now();
    btn.disabled = true;
    btn.textContent = "¡A volar! 🐾💨";
    $("#petRaceStatus").textContent =
      "🎉 ¡PUM! " + me.pet.name + " sale volando…";
    sfx("go");
    petRace.raf = requestAnimationFrame(petFlyFrame);
  } else if (petRace.state === "landed") {
    petRace.state = "idle";
    petFlyNewShot(false);
    petRaceMainButton();
  }
}

/* ----- 🎣 Pesca ----- */
/* Qué pica: primero la rareza y
   luego una especie al azar de esa rareza. La bota vieja
   sigue picando de invitada especial. */
function rollCatch() {
  var weights = FISH_CFG.weights;
  var r = Math.random(), acc = 0, tier = "comun";
  var tiers = ["boot", "comun", "raro", "epico", "legendario"];
  for (var i = 0; i < tiers.length; i++) {
    acc += weights[tiers[i]] || 0;
    if (r < acc) { tier = tiers[i]; break; }
  }
  if (tier === "boot") return BOOT_DEF;
  var pool = FISH_DEFS.filter(function (d) { return d.rarity === tier; });
  return pool[Math.floor(Math.random() * pool.length)] || FISH_DEFS[0];
}
function setFishUI(status, btnText, bite) {
  $("#fishStatus").textContent = status;
  var b = $("#fishBtn");
  b.textContent = btnText;
  b.classList.toggle("bite", !!bite);
}
function resetFishing() {
  clearTimeout(fish.waitTimer); clearTimeout(fish.biteTimer);
  fish.state = "idle"; fish.rewarded = false;
  $("#fishChick").innerHTML = chickSVG(me.color, me.accs, false, 2);
  $("#bobber").className = "";
  $("#ripple").className = "ripple";
  $("#line").style.height = "0px";
  $("#fishJump").style.opacity = "0";
  setFishUI("El estanque está tranquilo… Lanza la caña y espera a que pique. 🐟", "Lanzar la caña", false);
}
function fishSplash(n) {
  if (!animationsOn) return;
  var scene = $("#fishScene");
  for (var i = 0; i < n; i++) {
    (function (i) {
      var s = document.createElement("span");
      s.className = "splash"; s.textContent = "💦";
      s.style.left = (214 + rand(-26, 26)) + "px";
      s.style.bottom = "104px";
      scene.appendChild(s);
      s.animate([
        { transform: "translate(-50%,0) scale(.7)", opacity: 1 },
        { transform: "translate(-50%,-56px) scale(1.2)", opacity: 0 }
      ], { duration: rand(550, 850), delay: i * 70, easing: "ease-out" }).onfinish = function () { s.remove(); };
    })(i);
  }
}
function fishCast() {
  if (fish.state === "waiting" || fish.state === "bite") return;
  /* Pausa breve tras cada lance: los toques de más no relanzan solos */
  if (fish.state === "result" && performance.now() - fish.endedAt < 900) return;
  clearTimeout(fish.waitTimer); clearTimeout(fish.biteTimer);
  fish.state = "waiting"; fish.rewarded = false;
  sfx("cast");
  $("#fishJump").style.opacity = "0";
  var bobber = $("#bobber");
  bobber.className = "";
  void bobber.offsetWidth;
  bobber.classList.add("in");
  $("#line").style.height = "68px";
  $("#ripple").className = "ripple go";
  fishSplash(2);
  setFishUI("Esperando… 👀 Cuando pique, toca enseguida. ¡No te adelantes!", "Esperando a que pique…", false);
  fish.waitTimer = setTimeout(function () {
    if (fish.state !== "waiting" || mgOpen !== "fish") return;
    fish.state = "bite";
    bobber.classList.add("biting");
    fishSplash(3);
    sfx("bite");
    setFishUI("¡PICA! ¡PICA! 🎣 ¡Toca ahora!", "¡Pica! ¡Toca!", true);
    fish.biteTimer = setTimeout(function () {
      if (fish.state !== "bite") return;
      sfx("escape");
      fishEnd("💨 ¡Se escapó! El pez era más rápido… Prueba otra vez.", "Lanzar otra vez");
    }, FISH_CFG.bite);
  }, rand(FISH_CFG.wait[0], FISH_CFG.wait[1]));
}
function fishEnd(status, btnText) {
  clearTimeout(fish.waitTimer); clearTimeout(fish.biteTimer);
  fish.state = "result";
  fish.endedAt = performance.now();
  /* Un toque tardío no relanza la caña sin querer */
  fish.ignoreClickUntil = Math.max(fish.ignoreClickUntil, performance.now() + 400);
  $("#bobber").className = "";
  $("#ripple").className = "ripple";
  $("#line").style.height = "0px";
  setFishUI(status, btnText, false);
}
function fishTap() {
  if (fish.state === "waiting") {
    fish.streak = 0;
    sfx("splash");
    sfx("escape");
    fishSplash(4);
    fishEnd("🫧 ¡Uy! Te has adelantado y has espantado al pez. Paciencia, pollito…", "Lanzar otra vez");
    return;
  }
  if (fish.state !== "bite" || fish.rewarded) return;
  fish.rewarded = true; /* una sola recompensa por lance */
  var caught = rollCatch();
  var jump = $("#fishJump");
  /* Cada especie salta con su dibujo y su nombre, para saber
     de un vistazo qué has pescado */
  jump.innerHTML = fishSVG(caught.kind) +
    '<span class="fish-name"></span>';
  jump.querySelector(".fish-name").textContent = caught.name;
  sfx("splash");
  if (caught.maiz <= 0) setTimeout(function () { sfx("boot"); }, 260);
  fishSplash(6);
  if (animationsOn) {
    jump.animate([
      { transform: "translate(0,0) rotate(-14deg) scale(.8)", opacity: 1 },
      { transform: "translate(-8vw,-128px) rotate(16deg) scale(1.08)", opacity: 1, offset: .55 },
      { transform: "translate(-15vw,-34px) rotate(-8deg) scale(1)", opacity: 1 }
    ], { duration: 850, easing: "ease-out" }).onfinish = function () { jump.style.opacity = "1"; };
    jump.style.opacity = "1";
  } else jump.style.opacity = "1";
  var prize = Math.round(caught.maiz * FISH_CFG.prizeMul);
  /* Racha: pescar seguido suma bonus; la bota la rompe */
  var streakBonus = 0;
  if (caught.maiz > 0) {
    fish.streak++;
    streakBonus = Math.min(fish.streak - 1, 5);
    prize += streakBonus;
  } else fish.streak = 0;
  var isNewSpecies = recordFishAlbum(caught.kind, prize);
  var rarityTag = caught.rarity && caught.rarity !== "comun" &&
      caught.rarity !== "boot"
    ? " (" + FISH_RARITIES[caught.rarity].label + ")" : "";
  var msg = caught.emoji + " ¡Has pescado " + caught.catchName + "!" +
    rarityTag +
    (prize > 0 ? " +" + prize + " ₥" : " 0 ₥, pero suma al bestiario 📖") +
    (isNewSpecies && caught.kind !== "boot"
      ? " ✨ ¡Especie nueva en tu Bestiario! (" + fishSpeciesCount() +
        " de " + FISH_DEFS.length + ")" : "") +
    (streakBonus > 0 ? " 🔥 Racha x" + fish.streak +
      " (+" + streakBonus + " de bonus)" : "");
  if (caught.maiz > 0) {
    fishCount += 1;
    store.set("fishCount", fishCount);
    if (!bestFish || prize > bestFish.maiz) {
      bestFish = { name: caught.catchName, maiz: prize, emoji: caught.emoji };
      store.set("bestFish", bestFish);
    }
    awardMaiz(prize, false, $("#fishJump"));
    stampEvent("fish", { kind: caught.kind });
    showBubble(me, "🎣 " + msg, 3200);
  }
  /* La bota suma al bestiario, pero no cuenta como pez en misiones */
  fishEnd(msg, "Lanzar otra vez");
  renderMgRecords();
}

/* ----- 🏁 Carrera -----
   En línea contra otros jugadores (hasta 4) con sala de espera;
   si no hay nadie, con bots como siempre. Cada corredor manda su
   progreso y su tiempo de meta por el relevo: el podio se ordena
   por el tiempo que tardó cada uno, así la red no decide. */
var RACE_PRIZES = [25, 15, 10, 5];
function buildRaceLanes() {
  var lanes = $("#lanes");
  lanes.innerHTML = "";
  race.racers.forEach(function (r) {
    var lane = document.createElement("div");
    lane.className = "lane" + (r.me ? " me-lane" : "");
    lane.innerHTML = '<div class="runner"><span class="runner-name"></span>' + chickSVG(r.color, r.accs, false, 2) + "</div>";
    lane.querySelector(".runner-name").textContent = r.me ? r.name + " (tú)" : r.name;
    r.el = lane.querySelector(".runner");
    lanes.appendChild(lane);
  });
  $("#podium").className = "";
  $("#podium").innerHTML = "";
  $("#countdown").className = "";
  drawRace();
}
function meRacer() {
  return { id: myId, name: me.name, color: me.color, accs: me.accs,
    me: true, progress: 0, speed: 0, finishAt: 0, finishMs: 0, dnf: false };
}
function setupRaceLobby() {
  race.countdowns.forEach(clearTimeout); race.countdowns = [];
  if (race.tick) { clearInterval(race.tick); race.tick = null; }
  race.state = "lobby"; race.mode = "lobby"; race.rewarded = false;
  race.racers = [meRacer()];
  buildRaceLanes();
  $("#raceStatus").textContent =
    "🏁 Carrera en línea. Premios: " +
    RACE_PRIZES.join("/") + " maíces según el puesto.";
  startLobby("race");
  syncRaceLobbyButtons();
}
function syncRaceLobbyButtons() {
  var run = $("#runBtn"), alt = $("#raceBotBtn");
  if (!run || !alt) return;
  if (race.mode === "lobby" && lobbyIsWaiting("race")) {
    alt.style.display = "";
    alt.textContent = "🤖 Jugar con bots";
    if (lobby.state === "hosting" && lobby.players.length >= 2) {
      run.disabled = false;
      run.textContent = "¡A correr! (" + lobby.players.length + " pollitos)";
    } else if (lobby.state === "guest") {
      run.disabled = true;
      run.textContent = "Esperando al anfitrión…";
    } else {
      run.disabled = true;
      run.textContent = "Esperando corredores…";
    }
  } else if (race.state === "finished") {
    run.disabled = false;
    alt.style.display = "";
    if (race.mode === "online") {
      run.textContent = "Otra carrera en línea";
      alt.textContent = "🤖 Jugar con bots";
    } else {
      run.textContent = "Otra carrera";
      alt.textContent = "🌐 Buscar corredores en línea";
    }
  } else {
    alt.style.display = "none";
    run.disabled = race.state === "countdown";
  }
}
function raceMainButton() {
  if (race.mode === "lobby") {
    if (lobby && lobby.state === "hosting" && lobby.players.length >= 2)
      hostStartGame();
    return;
  }
  if (race.state === "finished" && race.mode === "online") {
    setupRaceLobby();
    return;
  }
  if (race.state === "idle" || race.state === "finished") startRace();
}
function setupRace() {
  race.countdowns.forEach(clearTimeout); race.countdowns = [];
  if (race.tick) { clearInterval(race.tick); race.tick = null; }
  race.state = "idle"; race.mode = "bots"; race.rewarded = false;
  var rivals = BOT_DEFS.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3);
  race.racers = [meRacer()].concat(rivals.map(function (d) {
    return { id: null, name: d.name, color: d.color, accs: normalizeAccs(d.accs),
      me: false, progress: 0, speed: rand(8.2, 10.8), finishAt: 0, finishMs: 0, dnf: false };
  }));
  buildRaceLanes();
  $("#raceStatus").textContent = "Cuatro pollitos, una meta. Premios: " + RACE_PRIZES.join("/") + " maíces. Toca «¡Corre!» muy rápido cuando salgas.";
  $("#runBtn").textContent = "Empezar la carrera";
  syncRaceLobbyButtons();
}
function drawRace() {
  race.racers.forEach(function (r) {
    if (r.el) r.el.style.left = (clamp(r.progress, 0, 100) * 0.9) + "%";
  });
}
function raceCountdown() {
  race.state = "countdown";
  $("#runBtn").textContent = "Prepárate…";
  $("#raceBotBtn").style.display = "none";
  $("#raceStatus").textContent = "En sus marcas…";
  var cd = $("#countdown");
  ["3", "2", "1", "¡YA!"].forEach(function (label, i) {
    race.countdowns.push(setTimeout(function () {
      if (mgOpen !== "race" || race.state !== "countdown") return;
      cd.textContent = label;
      cd.className = "show";
      sfx(label === "¡YA!" ? "go" : "beep");
      if (label === "¡YA!") {
        race.state = "running";
        race.startedAt = performance.now();
        race.firstFinishAt = 0;
        race.lastProgSent = 0;
        $("#runBtn").textContent = "¡Corre! ¡Corre!";
        $("#raceStatus").textContent = "¡A correr! Toca el botón rapidísimo 💨";
        race.countdowns.push(setTimeout(function () { cd.className = ""; }, 450));
        race.tick = setInterval(raceTick, 50);
      }
    }, 650 * (i + 1)));
  });
}
function startRace() {
  if (race.state === "countdown" || race.state === "running") return;
  /* Pausa para ver el podio: los toques de la meta no arrancan otra */
  if (race.state === "finished" && performance.now() - race.finishedAt < 1400) return;
  stopLobby(true);
  setupRace();
  race.racers.forEach(function (r) { if (!r.me) r.speed = rand(8.2, 10.8); });
  raceCountdown();
}
function beginOnlineRace(players) {
  race.countdowns.forEach(clearTimeout); race.countdowns = [];
  if (race.tick) { clearInterval(race.tick); race.tick = null; }
  race.mode = "online"; race.rewarded = false;
  race.room = lobby ? lobby.room : null;
  var others = players.filter(function (id) { return id !== myId; });
  race.racers = [meRacer()].concat(others.map(function (id) {
    var info = lobbyPlayerInfo(id);
    return { id: id, name: info.name, color: info.color, accs: info.accs,
      me: false, progress: 0, speed: 0, finishAt: 0, finishMs: 0, dnf: false };
  }));
  buildRaceLanes();
  renderLobby();
  $("#raceStatus").textContent = "🏁 ¡" + race.racers.length +
    " pollitos en la salida! Que gane el más rápido.";
  raceCountdown();
}
function sendRaceProgress(force) {
  if (race.mode !== "online" || !race.room) return;
  var now = performance.now();
  if (!force && now - (race.lastProgSent || 0) < 250) return;
  race.lastProgSent = now;
  var meR = race.racers[0];
  lobbySend({ k: "prog", room: race.room,
    p: Math.round(clamp(meR.progress, 0, 100) * 10) / 10,
    fin: meR.finishMs ? Math.round(meR.finishMs) : 0 });
}
function raceTick() {
  if (race.state !== "running") return;
  var now = performance.now();
  var elapsed = (now - race.startedAt) / 1000;
  if (race.mode === "bots") {
    race.racers.forEach(function (r) {
      if (r.me || r.finishAt) return;
      /* Velocidad viva: acelera y flojea, para que no gane siempre el mismo */
      r.speed = clamp(r.speed * rand(0.94, 1.06) + rand(-0.25, 0.3), 6.4, 12.6);
      r.progress = Math.min(100, r.progress + r.speed * 0.05);
      if (r.progress >= 100) {
        r.finishAt = now;
        r.finishMs = now - race.startedAt;
      }
    });
    drawRace();
    var meR = race.racers[0];
    var botsDone = race.racers.slice(1).every(function (r) { return r.finishAt; });
    if (meR.finishAt || botsDone || elapsed > 16) finishRace(now);
    return;
  }
  /* En línea: tu progreso viaja al resto; quien se va, abandona */
  sendRaceProgress(false);
  race.racers.forEach(function (r) {
    if (r.me || r.finishAt || r.dnf) return;
    if (!actors[r.id]) { r.dnf = true; r.finishAt = now; }
  });
  drawRace();
  var allDone = race.racers.every(function (r) { return r.finishAt || r.dnf; });
  if (allDone || elapsed > 20 ||
      (race.firstFinishAt && now - race.firstFinishAt > 8000))
    finishRace(now);
}
function raceTap() {
  if (race.state !== "running") return;
  var meR = race.racers[0];
  if (meR.finishAt) return;
  meR.progress = Math.min(100, meR.progress + 2.6);
  if (animationsOn) {
    meR.el.classList.remove("tapping");
    void meR.el.offsetWidth;
    meR.el.classList.add("tapping");
  }
  drawRace();
  if (meR.progress >= 100) {
    meR.finishAt = performance.now();
    meR.finishMs = meR.finishAt - race.startedAt;
    if (!race.firstFinishAt) race.firstFinishAt = meR.finishAt;
    sendRaceProgress(true);
    if (race.mode === "bots") finishRace(meR.finishAt);
    else {
      $("#raceStatus").textContent =
        "🏁 ¡Meta! Esperando a que lleguen los demás…";
      $("#runBtn").textContent = "¡Ya llegaste! 🎉";
      if (race.racers.every(function (r) { return r.finishAt || r.dnf; }))
        finishRace(meR.finishAt);
    }
  } else {
    sendRaceProgress(false);
  }
}
function finishRace(now) {
  if (race.state !== "running" || race.rewarded) return;
  race.rewarded = true; /* una sola recompensa por carrera */
  race.state = "finished";
  race.finishedAt = performance.now();
  if (race.tick) { clearInterval(race.tick); race.tick = null; }
  sendRaceProgress(true);
  var order = race.racers.slice().sort(function (a, b) {
    var af = a.finishMs > 0, bf = b.finishMs > 0;
    if (af && bf) return a.finishMs - b.finishMs;
    if (af) return -1;
    if (bf) return 1;
    return b.progress - a.progress;
  });
  var place = order.indexOf(race.racers[0]) + 1;
  var prize = RACE_PRIZES[place - 1];
  racePlayed += 1;
  store.set("racePlayed", racePlayed);
  if (place === 1) { raceWins += 1; store.set("raceWins", raceWins); }
  awardMaiz(prize, true, $("#raceTrack"));
  sfx("fanfare");
  setTimeout(function () { sfx("coin"); }, 720);
  stampEvent("race", { place: place });
  var medals = ["🥇", "🥈", "🥉", "🐣"];
  var html = "<h3>" + (place === 1 ? "🎉 ¡Has ganado la carrera!" : "🏁 ¡Carrera terminada!") + "</h3><ol>";
  order.forEach(function (r, i) {
    html += '<li class="' + (r.me ? "me-row" : "") + '"><span class="medal">' + medals[i] + "</span>" +
      "<span>" + (i + 1) + "º " + escapeHtml(r.name) + (r.me ? " (tú)" : "") +
      (r.dnf ? " · se fue" : "") + "</span>" +
      '<span class="prize">+' + maizAmountHTML(RACE_PRIZES[i]) + "</span></li>";
  });
  html += "</ol>";
  var podium = $("#podium");
  podium.innerHTML = html;
  podium.className = "show";
  $("#raceStatus").textContent = place === 1
    ? "🥇 ¡Primero! El pollito más rápido junto a la pista. +" + maizAmount(prize)
    : "Has quedado " + place + "º. +" + maizAmount(prize) + " de premio. ¡La próxima es tuya!";
  showBubble(me, place === 1 ? "🏁 ¡He ganado la carrera! 🥇" : "🏁 ¡Qué carrera!", 3200);
  if (lobby && lobby.game === "race") stopLobby(false);
  renderMgRecords();
  syncRaceLobbyButtons();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}


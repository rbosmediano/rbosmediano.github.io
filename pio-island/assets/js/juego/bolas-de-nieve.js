"use strict";
/* Pio Island · guerra de bolas de nieve
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ============================================================
   Gran actualización de invierno (v2.0.0)
   Guerra de bolas de nieve, amigos y postales, trucos de
   mascota, novedades y eventos por hora. Todo lo nuevo se
   guarda en este dispositivo con claves nuevas («friends»,
   «postcards», «snowHits», «lastSeenVersion» y el cariño dentro
   de «pets»): no se toca saldo, compras ni claves anteriores.
   Por la red viajan mensajes «social» nuevos (bola y postal)
   firmados y con límites, como el confeti de siempre; las
   versiones antiguas los ignoran sin romperse.
   ============================================================ */
function isOutdoorZone(zoneId) {
  return zoneId === "plaza" || zoneId === "tiovivo" || zoneId === "tiendas" || zoneId === "parque" || zoneId === "pista" ||
    zoneId === "faro" || zoneId === "montana" || zoneId === "granja" || zoneId === "bosque" ||
    zoneId === "circuito" || zoneId === "playa" || zoneId === "muelle" ||
    zoneId === "jardin";
}

/* ---------- Guerra de bolas de nieve ☃️ ---------- */
var snowballMode = false;
var lastThrowAt = 0;
var snowHits = cleanCount(store.get("snowHits", 0));
var SNOW_HIT_PHRASES = ["¡Ay! ☃️", "¡Frío, frío! ❄️", "¡Me has dado! ☃️",
  "¡Ja, ja! ¡Ahora yo! ☃️", "¡Qué puntería! 🎯"];
function setSnowballMode(on, announce) {
  if (on && !isOutdoorZone(me.zone)) {
    showBubble(me, "Dentro no hay nieve… sal a una plaza, al Parque, a la pista o al Bosque ☃️", 3000);
    on = false;
  }
  snowballMode = !!on;
  if (snowballMode) stopMeForSnowball();
  document.body.classList.toggle("snow-mode", snowballMode);
  worldEl.setAttribute("aria-label", snowballMode
    ? "Mundo de los pollitos. Modo bolas de nieve: toca cualquier sitio para lanzar ahí; tu pollito no se mueve."
    : "Mundo de los pollitos. Toca el suelo para caminar.");
  [["#snowBtn"], ["#quickSnowBtn"]].forEach(function (sel) {
    var b = $(sel[0]);
    if (!b) return;
    b.classList.toggle("on", snowballMode);
    b.setAttribute("aria-pressed", String(snowballMode));
  });
  var sb = $("#snowBtn");
  if (sb) sb.innerHTML = icoSpan("snowball") + (snowballMode ? " ¡A lanzar!" : " Bolas");
  if (announce && entered) {
    if (snowballMode)
      showBubble(me, "☃️ Toca cualquier sitio para lanzar ahí. Te quedas quieto hasta desactivar «¡A lanzar!»", 3800);
    else showBubble(me, "☃️ Guerra de bolas terminada", 2000);
  }
}
function updateSnowBtn() {
  var b = $("#snowBtn");
  if (b) b.style.display = entered && isOutdoorZone(me.zone) ? "" : "none";
  if (!isOutdoorZone(me.zone) && snowballMode) setSnowballMode(false, false);
}
$("#snowBtn").addEventListener("click", function () {
  setSnowballMode(!snowballMode, true);
});
$("#quickSnowBtn").addEventListener("click", function () {
  setSnowballMode(!snowballMode, true);
  if (snowballMode) toggleQuickBar(false);
});
/* Plantarse: sin destino, sin velocidad y sin inercia, para que
   lanzar bolas nunca te desplace (también en la pista de hielo) */
function stopMeForSnowball() {
  me.tx = me.x; me.ty = me.y;
  me.vel = 0; me.vx = 0; me.vy = 0; me.walking = false;
  kbActive = false;
  hideDestMarker(true);
}
function actorChestPos(a) {
  var p = roomProject(a.x, a.y, a.zone);
  return { x: p.x, y: p.y - roomGeom.chickW * p.scale * 0.72 };
}
function snowSplash(px, py) {
  sfx("splat");
  if (!animationsOn || !particlesEl) return;
  for (var i = 0; i < 9; i++) {
    (function (i) {
      var d = document.createElement("span");
      d.className = "snow-splash";
      d.style.left = px + "px";
      d.style.top = py + "px";
      particlesEl.appendChild(d);
      var ang = i / 9 * Math.PI * 2 + rand(-0.3, 0.3);
      var dist = rand(26, 58);
      d.animate([
        { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * dist + "px), calc(-50% + " +
            (Math.sin(ang) * dist + 26) + "px)) scale(.35)", opacity: 0 }
      ], { duration: rand(420, 640), easing: "ease-out" }).onfinish = function () { d.remove(); };
      setTimeout(function () { d.remove(); }, 900);
    })(i);
  }
}
function snowHitReaction(target) {
  if (!target || !target.el) return;
  target.el.classList.remove("snow-hit");
  void target.el.offsetWidth;
  target.el.classList.add("snow-hit");
  setTimeout(function () { target.el.classList.remove("snow-hit"); }, 680);
  if (!isMutedActor(target))
    showBubble(target, target.kind === "me" ? "☃️ ¡Me han dado!" : pick(SNOW_HIT_PHRASES), 2200);
  spawnParticles(target, "❄️", 4);
}
/* La bola vuela en arco desde quien lanza hasta el objetivo y
   salpica al llegar. Sin animaciones, salpica al momento. */
function flySnowball(from, toActor, toPoint, onLand) {
  if (!roomGeom) { if (onLand) onLand(); return; }
  var start = actorChestPos(from);
  var end = toPoint || actorChestPos(toActor);
  sfx("throw");
  if (!animationsOn) {
    snowSplash(end.x, end.y);
    if (onLand) onLand();
    return;
  }
  var ball = document.createElement("span");
  ball.className = "snowball";
  ball.setAttribute("aria-hidden", "true");
  ball.style.left = start.x + "px";
  ball.style.top = start.y + "px";
  particlesEl.appendChild(ball);
  var dx = end.x - start.x, dy = end.y - start.y;
  var dist = Math.hypot(dx, dy);
  var dur = clamp(360 + dist * 0.55, 400, 780);
  var arc = clamp(dist * 0.28, 34, 110);
  var landed = false;
  var land = function () {
    if (landed) return;
    landed = true;
    ball.remove();
    snowSplash(end.x, end.y);
    if (onLand) onLand();
  };
  var anim = ball.animate([
    { transform: "translate(-50%,-50%) scale(.75) rotate(0deg)" },
    { transform: "translate(calc(-50% + " + dx * 0.5 + "px), calc(-50% + " +
        (dy * 0.5 - arc) + "px)) scale(1.1) rotate(200deg)", offset: 0.52 },
    { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + dy +
        "px)) scale(.95) rotate(380deg)" }
  ], { duration: dur, easing: "cubic-bezier(.3,.6,.6,1)" });
  anim.onfinish = land;
  setTimeout(land, dur + 250);
}
/* Preparar un lanzamiento hacia un punto de la sala: te plantas,
   te giras hacia ahí y agitas el ala. Devuelve false si aún
   estás recargando la bola (y tampoco te mueves). */
function beginSnowThrow(px, py) {
  if (!isOutdoorZone(me.zone)) {
    showBubble(me, "Dentro no hay nieve para bolas ☃️", 2400);
    return false;
  }
  var now = performance.now();
  stopMeForSnowball();
  if (now - lastThrowAt < 800) return false;
  lastThrowAt = now;
  me.sitting = false; me.seatLift = 0; me.seatKey = null; me.seatTarget = null; updateSitButton();
  var p = roomGeom ? roomProject(me.x, me.y) : { x: px, y: py, scale: 1 };
  me.facing = px >= p.x ? 1 : -1;
  me.dir = py >= p.y - (roomGeom ? roomGeom.chickW * p.scale * 0.55 : 0)
    ? "front" : "back";
  me.el.classList.remove("waving");
  void me.el.offsetWidth;
  me.el.classList.add("waving");
  setTimeout(function () { me.el.classList.remove("waving"); }, 900);
  return true;
}
function throwAtActor(target) {
  if (!target || target.kind === "me" || !actorVisible(target)) return;
  var chest = actorChestPos(target);
  if (!beginSnowThrow(chest.x, chest.y)) return;
  flySnowball(me, target, null, function () { snowHitReaction(target); });
  snowHits++;
  store.set("snowHits", snowHits);
  stampEvent("snowball", { hits: snowHits });
  if (target.kind === "remote" && canSendSocial())
    netSend({ t: "social", kind: "snowball", to: target.id });
  if (target.kind === "bot" && Math.random() < 0.6) {
    /* El barrio devuelve la bola, con cariño */
    var bot = target;
    setTimeout(function () {
      if (!entered || bot.zone !== me.zone || !isOutdoorZone(me.zone)) return;
      bot.sitting = false; bot.seatLift = 0; bot.seatKey = null; bot.seatTarget = null;
      bot.facing = me.x >= bot.x ? 1 : -1;
      bot.dir = me.y >= bot.y - 1 ? "front" : "back";
      flySnowball(bot, me, null, function () { snowHitReaction(me); });
    }, rand(1100, 1900));
  }
}
function incomingSnowball(from) {
  if (!actorVisible(from) || isMutedActor(from)) return;
  flySnowball(from, me, null, function () { snowHitReaction(me); });
}
/* Lanzar a cualquier sitio de la sala: suelo, cielo, edificios,
   letreros o tu propio sitio. Salpica donde tocas, sin contar
   como acierto (los sellos y la misión piden dar a un pollito). */
function throwAtPoint(px, py) {
  if (!beginSnowThrow(px, py)) return;
  flySnowball(me, null, { x: px, y: py }, null);
}


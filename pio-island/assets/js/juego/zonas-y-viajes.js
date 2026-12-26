"use strict";
/* Pio Island · caminar entre lugares, puertas, Tiovivo y zonas
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Barra móvil ordenada ----------
   En el móvil, saludar/bailar/sentarse/reír/corazón/confeti
   viven dentro del panel «💬 Social» y abajo queda solo Social,
   la caja de chat y «Decir» pegado a ella. En escritorio las
   acciones siguen a los lados del chat, como siempre. Mover los
   nodos conserva sus escuchadores y el estado de «Sentarse». */
var mobileDockMQ = window.matchMedia(
  "(max-width: 700px) and (orientation: portrait), " +
  "(orientation: landscape) and (max-height: 560px) and (pointer: coarse)");
function placeActionButtons() {
  var left = document.querySelector(".dock-left");
  var right = document.querySelector(".dock-right");
  var grid = $("#quickActionsGrid"), dock = $("#dock"), chat = $("#chatbar");
  if (!left || !right || !grid || !dock || !chat) return;
  var mobile = mobileDockMQ.matches;
  document.body.classList.toggle("mobile-dock", mobile);
  if (mobile) {
    if (left.parentNode !== grid) { grid.appendChild(left); grid.appendChild(right); }
  } else if (left.parentNode !== dock) {
    dock.insertBefore(left, chat);
    dock.appendChild(right);
  }
}
if (mobileDockMQ.addEventListener)
  mobileDockMQ.addEventListener("change", function () {
    placeActionButtons();
    if (entered) layoutRoom(me.zone);
  });
window.addEventListener("orientationchange", function () {
  setTimeout(placeActionButtons, 60);
});
placeActionButtons();

/* ---------- Caminar entre lugares, sin botones 🚶 ----------
   Toca el borde izquierdo o derecho de un lugar (o mantén la
   flecha hacia ese lado) y tu pollito camina hasta el límite
   y pasa directamente al lugar vecino, entrando por el borde
   contrario a la misma altura: hay continuidad entre lugares.
   Las puertas ENTRA/SALIR siguen funcionando como siempre. */
var edgeExit = null; /* {dir:-1|1, zone} destino al llegar al borde */
var edgePushSince = 0;
function walkNeighbor(dir) {
  if (decorateMode) return null;
  var z = ZONES[me.zone];
  return dir < 0 ? z.left : z.right;
}
function tryEdgeWalk(dir) {
  var next = walkNeighbor(dir);
  if (!next || me.seatTarget || me.drinkTarget) return false;
  var from = ZONES[me.zone], to = ZONES[next];
  var v = clamp((me.y - from.minY) / (94 - from.minY), 0, 1);
  var fromZone = me.zone;
  edgeExit = null;
  setZone(next, true);
  /* Entras por el borde contrario, a la misma altura, y sigues
     caminando un poco hacia dentro */
  me.x = dir < 0 ? 93.5 : 6.5;
  me.y = to.minY + v * (94 - to.minY);
  me.tx = dir < 0 ? 86 : 14;
  me.ty = me.y;
  var rov = typeof sceneRespawnFor === "function"
    ? sceneRespawnFor(fromZone, next) : null;
  if (rov) {
    me.x = rov.x; me.y = rov.y;
    me.tx = rov.x + (dir < 0 ? -7.5 : 7.5); me.ty = rov.y;
  }
  me.facing = dir;
  me.dir = "front";
  pushOutOfObstacles(me, me.zone);
  clampToZone(me);
  netSendPresence();
  return true;
}

/* ---------- Entrar caminando por la puerta 🚪 ----------
   Tocar una tienda, la Cafetería, la Discoteca y demás sitios
   ya no te mete dentro de golpe: tu pollito camina hasta la
   posición de la entrada y, al llegar, entra. Al salir pasa
   igual: apareces en la puerta de fuera y sigues caminando
   unos pasos, sin saltos bruscos. Tocar el suelo o moverte
   con el teclado cancela el paseo a la puerta. */
var doorWalk = null; /* {from,to,walkX,walkY,spawnX,spawnY,thenX,thenY,at,after} */
var pathExit = null; /* {kind:"bosque"|"parque"|"muelle"|"playa", zone} caminos por arriba/abajo */
function walkThroughDoor(toZone, walkX, walkY, spawnX, spawnY, thenX, thenY, after, bindBtn) {
  if (decorateMode || (typeof snowballMode !== "undefined" && snowballMode)) return;
  /* La puerta manda: si su edificio o su pieza se movió en el
     editor, se camina hasta su sitio nuevo; si se eliminó,
     no hay puerta por la que entrar. El punto de llegada de
     la otra sala no cambia: es de esa sala, no de esta. */
  var origWalkX = walkX, origWalkY = walkY;
  if (bindBtn && typeof sceneInteractPoint === "function") {
    var doorPt = sceneInteractPoint(bindBtn, walkX, walkY);
    if (doorPt.hidden) return;
    walkX = doorPt.x; walkY = doorPt.y;
  }
  var rov = typeof sceneRespawnFor === "function"
    ? sceneRespawnFor(me.zone, toZone) : null;
  if (rov) {
    thenX = rov.x + (thenX - spawnX);
    thenY = rov.y + (thenY - spawnY);
    spawnX = rov.x; spawnY = rov.y;
  }
  if (carouselRide.active) stopCarouselRide(false);
  standUp();
  me.drinkTarget = null;
  edgeExit = null;
  pathExit = null;
  doorWalk = { from: me.zone, to: toZone, walkX: walkX, walkY: walkY,
    origWalkX: origWalkX, origWalkY: origWalkY, bind: bindBtn || "",
    spawnX: spawnX, spawnY: spawnY, thenX: thenX, thenY: thenY,
    at: performance.now(), after: after || null };
  me.tx = walkX; me.ty = walkY;
  clampToZone(me);
  showDestMarker();
}
function arriveDoor() {
  var d = doorWalk;
  if (!d) return;
  doorWalk = null;
  setZone(d.to, true);
  me.x = d.spawnX; me.y = d.spawnY;
  me.tx = d.thenX; me.ty = d.thenY;
  clampToZone(me);
  me.dir = d.thenY < d.spawnY - 1 ? "back" : "front";
  if (d.thenX > d.spawnX + 1) me.facing = 1;
  else if (d.thenX < d.spawnX - 1) me.facing = -1;
  netSendPresence();
  if (d.after) d.after();
}

/* ---------- Tiovivo 🎠 ----------
   Toca el tiovivo o su cartel y tu pollito se sube a un
   caballito y da vueltas unos segundos, con los caballos
   botando. Tocar el suelo o caminar con el teclado te baja.
   La primera vuelta completa da el sello del tiovivo. */
var carouselRide = { active: false, until: 0, rewarded: false, lastPosAt: 0 };
var carouselAngle = Math.PI / 2; /* tu sitio en el corro */
var carouselSpeed = 0.5; /* rad/s, con rampa al subir y bajar */
var riderHorseEl = null;
/* Un solo corro para todos: centro y radios dentro de la
   plataforma (viewBox 320×300 del mueble). Los caballitos y
   tu pollito usan exactamente esta elipse, así nadie se sale
   ni queda descolgado. */
var CAROUSEL = { u: 0.4, v: 0.46, cx: 160, cy: 205, rx: 84, ry: 13 };
function riderHorseSVG() {
  return '<svg viewBox="0 0 140 190" aria-hidden="true">' +
    '<path d="M70 0 V140" stroke="#f5b921" stroke-width="7" stroke-linecap="round"/>' +
    '<ellipse cx="66" cy="128" rx="40" ry="23" fill="#ffffff" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M96 116 Q118 92 108 78 Q128 82 124 100 Q118 116 104 126 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M104 80 Q90 98 96 120 Q104 104 110 88 Z" fill="#e63946"/>' +
    '<circle cx="112" cy="94" r="3.6" fill="' + INK + '"/>' +
    '<path d="M28 118 Q8 132 18 154 Q28 138 36 128 Z" fill="#e63946"/>' +
    '<path d="M42 146 L30 166 M90 146 L104 164" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M42 146 L30 166 M90 146 L104 164" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>' +
    '<rect x="46" y="102" width="42" height="21" rx="9" fill="#e63946" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<rect x="52" y="107" width="30" height="11" rx="5.5" fill="#ffd93b"/></svg>';
}
function carouselBob(slot, now) {
  if (!animationsOn || reducedMotion()) return 0;
  /* El bote va al compás del giro (dos por vuelta), no de un
     reloj aparte: al acelerar el corro, el bote acelera con él */
  return Math.sin(carouselAngle * 2 + slot * 1.256) * 3.6;
}
function spinCarouselHorses(now) {
  var horses = document.querySelectorAll(".furniture.carousel-furn .carousel-horse");
  horses.forEach(function (h, i) {
    var cx = Number(h.dataset.cx), cy = Number(h.dataset.cy);
    var a = carouselAngle + (i + 1) * Math.PI * 2 / 5;
    var tx = CAROUSEL.cx + Math.cos(a) * CAROUSEL.rx;
    var ty = CAROUSEL.cy + Math.sin(a) * CAROUSEL.ry + carouselBob(i + 1, now);
    var sc = 0.98 + Math.sin(a) * 0.08;
    /* Volteo continuo: el caballito se pone de perfil en los
       lados del corro en vez de espejarse de golpe */
    var flip = clamp(-Math.sin(a) * 2.6, -1, 1);
    h.setAttribute("transform",
      "translate(" + (tx - cx).toFixed(1) + " " + (ty - cy).toFixed(1) + ") " +
      "translate(" + cx + " " + cy + ") scale(" + (flip * sc).toFixed(3) + " " +
      sc.toFixed(3) + ") translate(" + (-cx) + " " + (-cy) + ")");
  });
}
/* Tu sitio en el corro, en píxeles de la sala: el centro de tu
   caballito tal como se dibuja el mueble. */
function carouselSlot(now) {
  var wf = furnitureWidthFor("furnCarousel", CAROUSEL.v, 320, 300);
  var base = roomPoint(CAROUSEL.u, CAROUSEL.v);
  var left = base.x - wf / 2, top = base.y - wf * 300 / 320;
  var a = carouselAngle;
  var sx = CAROUSEL.cx + Math.cos(a) * CAROUSEL.rx;
  var sy = CAROUSEL.cy + Math.sin(a) * CAROUSEL.ry + carouselBob(0, now);
  var px = left + sx / 320 * wf, py = top + sy / 320 * wf;
  /* Si el tiovivo se movió en el editor, tu caballito y tú
     dais vueltas en su sitio nuevo, con su tamaño y su giro */
  var rot = 0, flip = 1;
  if (typeof sceneInteractEntry === "function") {
    var entry = sceneInteractEntry("carouselBtn", "tiovivo");
    var info = sceneInteractMatrix(entry);
    var q = sceneMatPoint(info.m, px, py);
    px = q.x; py = q.y; wf *= info.scale;
    var t = sceneTransformFor("tiovivo",
      sceneFurnitureKey(0, FURNITURE_TIOVIVO[0]));
    if (t) { rot = t.rot || 0; flip = t.flip ? -1 : 1; }
  }
  return { a: a, wf: wf, px: px, py: py, rot: rot, flip: flip,
    scale: 0.98 + Math.sin(a) * 0.08 };
}
function updateRiderHorse(now) {
  if (!riderHorseEl || !roomGeom) return;
  var slot = carouselSlot(now);
  /* Mismo tamaño que los caballitos dibujados del corro */
  var w = slot.wf * 0.372 * slot.scale / 0.98;
  var hgt = w * 190 / 140;
  riderHorseEl.style.width = w + "px";
  riderHorseEl.style.left = slot.px + "px";
  /* El centro del caballito (cy 128 de 190) en su sitio del corro */
  riderHorseEl.style.top = (slot.py - hgt * 128 / 190) + "px";
  var v = roomInverse(slot.px, slot.py).depth;
  riderHorseEl.style.zIndex = String(9 + Math.round(clamp(v, 0, 1) * 100));
  riderHorseEl.style.transform = "translate(-50%,0) rotate(" +
    (slot.rot || 0) + "deg) scaleX(" +
    (clamp(-Math.sin(slot.a) * 2.6, -1, 1) * (slot.flip || 1)).toFixed(3) + ")";
}
function startCarouselRide() {
  if (me.zone !== "tiovivo" || carouselRide.active) return;
  if (typeof sceneInteractHidden === "function" &&
      sceneInteractHidden("carouselBtn")) return;
  carouselRide.active = true;
  carouselRide.until = performance.now() + 14000;
  carouselRide.rewarded = false;
  me.sitting = true; me.seatLift = 0.52; me.seatTarget = null; me.seatKey = null;
  me.walking = false; me.vel = 0;
  hideDestMarker(true);
  var furn = document.querySelector(".furniture.carousel-furn");
  if (furn) furn.classList.add("riding");
  if (me.el) me.el.classList.add("carousel-riding");
  if (!riderHorseEl) {
    riderHorseEl = document.createElement("div");
    riderHorseEl.className = "rider-horse";
    riderHorseEl.setAttribute("aria-hidden", "true");
    riderHorseEl.style.position = "absolute";
    riderHorseEl.style.pointerEvents = "none";
    riderHorseEl.innerHTML = riderHorseSVG();
    actorsEl.appendChild(riderHorseEl);
  }
  riderHorseEl.style.display = "";
  carouselRideStep(performance.now(), 0);
  showBubble(me, "🎠 ¡A dar vueltas en mi caballito!", 3200);
  sfx("sparkle");
  updateSitButton();
  netSendPresence();
}
function stopCarouselRide(finished) {
  if (!carouselRide.active) return;
  carouselRide.active = false;
  var furn = document.querySelector(".furniture.carousel-furn");
  if (furn) furn.classList.remove("riding");
  if (me.el) me.el.classList.remove("carousel-riding");
  if (riderHorseEl) riderHorseEl.style.display = "none";
  if (me.zone === "tiovivo") {
    /* Bajas delante del tiovivo, junto a su cartel, donde
       esté el tiovivo tras el editor */
    var downPt = typeof sceneInteractPoint === "function"
      ? sceneInteractPoint("carouselBtn", 57, 88)
      : { x: 57, y: 88 };
    me.x = downPt.x; me.y = downPt.y;
    me.tx = downPt.x; me.ty = downPt.y;
    me.dir = "front";
  }
  me.sitting = false; me.seatLift = 0; me.seatKey = null; me.vel = 0;
  updateSitButton();
  if (finished && !carouselRide.rewarded) {
    carouselRide.rewarded = true;
    showBubble(me, "🎠 ¡Qué vuelta tan bonita!", 3000);
    sfx("fanfare");
    stampEvent("carousel");
  }
  netSendPresence();
}
function carouselRideStep(now, dt) {
  if (!carouselRide.active) return false;
  if (me.zone !== "tiovivo") { stopCarouselRide(false); return false; }
  if (now >= carouselRide.until) { stopCarouselRide(true); return false; }
  var slot = carouselSlot(now);
  var a = slot.a;
  /* Montado en tu caballito: la silla bajo tu pollito, mirando
     hacia donde gira; detrás se te ve de espaldas y más alto. */
  me.seatLift = 0.52;
  var liftPx = roomGeom.chickW * slot.scale * 136 / 120 * me.seatLift;
  var dest = roomInverse(slot.px, slot.py - slot.wf * 0.045 + liftPx);
  me.x = clamp(dest.x, 5, 95);
  me.y = clamp(dest.y, ZONES.tiovivo.minY, 94);
  me.tx = me.x; me.ty = me.y;
  me.walking = false; me.sitting = true;
  if (Math.abs(Math.sin(a)) > 0.22) me.facing = -Math.sin(a) >= 0 ? 1 : -1;
  me.dir = Math.sin(a) < -0.3 ? "back" : "front";
  updateRiderHorse(now);
  if (now - (carouselRide.lastPosAt || 0) > 160) {
    carouselRide.lastPosAt = now;
    netSendPos(now);
  }
  return true;
}
/* Los caballitos dan vueltas siempre, montes o no, dentro de
   su tiovivo. Al montar, el corro acelera contigo dentro. */
function updateCarousel(now, dt) {
  if (me.zone !== "tiovivo" || !roomGeom) return;
  if (animationsOn && !reducedMotion()) {
    /* Arranca y frena poco a poco, como un tiovivo de verdad */
    var targetSpeed = carouselRide.active ? 1.12 : 0.5;
    carouselSpeed += (targetSpeed - carouselSpeed) *
      (1 - Math.exp(-dt * 0.85));
    carouselAngle += dt * carouselSpeed;
  }
  spinCarouselHorses(now);
}

/* ---------- Zonas ---------- */
function setZone(zoneId, announce, hostId) {
  var prevZone = me.zone;
  /* En el nido puedes estar en el tuyo (hostId vacío) o de visita
     en el de otro jugador (hostId = su id) */
  /* El jardín es parte del nido: conserva a su anfitrión al
     salir y al volver dentro; solo el mapa puede soltarlo */
  var keepHost = nestHostId;
  nestHostId = (zoneId === "nido" || zoneId === "jardin")
    ? (hostId !== undefined ? hostId : keepHost) : null;
  if (zoneId !== "nido" || nestHostId) setDecorateMode(false);
  if (zoneId !== "jardin" || nestHostId) setGardenDecorate(false);
  me.zone = zoneId;
  me.x = 50; me.y = 86; me.tx = 50; me.ty = 86; me.sitting = false; me.seatLift = 0; me.seatTarget = null; me.seatKey = null; me.drinkTarget = null; me.vel = 0;
  var rovMap = typeof sceneRespawnFor === "function"
    ? sceneRespawnFor("mapa", zoneId) : null;
  if (rovMap) { me.x = rovMap.x; me.y = rovMap.y; me.tx = rovMap.x; me.ty = rovMap.y; }
  if (pendingCafeItem) cafeOrderAt = performance.now() - 9000; /* tu merienda te sigue */
  me.vx = 0; me.vy = 0; /* sin inercia heredada al cambiar de sala */
  hideDestMarker(true);
  me.dir = "front"; me.facing = 1;
  updateSitButton();
  worldEl.className = "room room-" + zoneId;
  layoutRoom(zoneId);
  $("#zoneSign").textContent = zoneId === "nido" && nestHostId
    ? "Nido de " + ((actors[nestHostId] || {}).name || "un pollito")
    : zoneId === "jardin"
      ? (nestHostId
          ? "Jardín de " + ((actors[nestHostId] || {}).name || "un pollito")
          : "Tu jardín")
      : ZONES[zoneId].name;
  /* Fundido de llegada y cartel que se posa con un muelle:
     cambiar de sala ya no es un corte seco */
  if (entered && animationsOn && !reducedMotion() && prevZone !== zoneId) {
    var fadeEl = $("#zoneFade");
    if (fadeEl && fadeEl.animate)
      fadeEl.animate([{ opacity: 0.75 }, { opacity: 0 }],
        { duration: 420, easing: "ease-out" });
    var signEl = $("#zoneSign");
    if (signEl && signEl.animate)
      signEl.animate([
        { transform: "translateX(-50%) translateY(-9px) scale(.92)", opacity: 0.4 },
        { transform: "translateX(-50%) translateY(0) scale(1)", opacity: 1 }
      ], { duration: 380, easing: "cubic-bezier(.2,1.4,.4,1)" });
  }
  $("#decorateBtn").style.display =
    zoneId === "nido" && !nestHostId && !decorateMode ? "" : "none";
  var gardenBtn = $("#gardenBtn");
  gardenBtn.style.display =
    zoneId === "nido" && !decorateMode ? "" : "none";
  gardenBtn.textContent = nestHostId ? "🌱 Su jardín" : "🌱 Mi jardín";
  $("#gardenBackBtn").style.display = zoneId === "jardin" ? "" : "none";
  $("#gardenDecorateBtn").style.display =
    zoneId === "jardin" && !nestHostId && !gardenDecorate ? "" : "none";
  $("#gardenDoorBtn").style.display = zoneId === "jardin" ? "" : "none";
  [0, 1, 2].forEach(function (i) {
    $("#plotBtn" + i).style.display = zoneId === "jardin" ? "" : "none";
  });
  $("#memoriesBtn").style.display =
    zoneId === "nido" && !nestHostId && !decorateMode ? "" : "none";
  document.querySelectorAll(".map-place").forEach(function (b) {
    var here = (b.dataset.zone === zoneId ||
      (zoneId === "faroInt" && b.dataset.zone === "faro") ||
      ((zoneId === "tienda" || zoneId === "mascotasInt") && b.dataset.zone === "tiendas") ||
      ((zoneId === "biblioteca" || zoneId === "disco") && b.dataset.zone === "plaza") ||
      (zoneId === "cafe" && b.dataset.zone === "tiendas") ||
      ((zoneId === "refugio" || zoneId === "agencia") && b.dataset.zone === "montana") ||
      (zoneId === "jardin" && b.dataset.zone === "nido")) &&
      !((zoneId === "nido" || zoneId === "jardin") && nestHostId);
    b.classList.toggle("active", here);
    if (here) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
  var z = ZONES[zoneId];
  /* Sin botones de viaje: se camina hasta el borde y se pasa
     al lugar vecino. Los letreritos de madera de las esquinas
     solo indican qué hay a cada lado, no se tocan. */
  $("#signLeft").style.display = "none";
  $("#signRight").style.display = "none";
  /* Sin botones marrones de guía: cada salida lleva su cartel
     en la sala. Los de arriba/abajo van dibujados en el
     escenario (roomDecorSVG) y los laterales aquí, plantados
     junto al borde para que nada los tape. */
  ["#edgeLeftLabel", "#edgeRightLabel", "#edgeTopLabel",
   "#edgeBottomLabel"].forEach(function (sel) {
    var lab = $(sel);
    if (lab) lab.style.display = "none";
  });
  var exitShortMap = { pista: "PISTA HIELO", circuito: "CARRERAS",
    tiendas: "TIENDAS" };
  var exitColMap = { pista: "#2b84d8", circuito: "#e63946",
    faro: "#b95d08", muelle: "#14707a", playa: "#d97b16",
    tiovivo: "#c2182f", plaza: "#e07b1f", tiendas: "#e6396b",
    parque: "#1f6e4a", bosque: "#1f6e4a", montana: "#5b7fa6",
    granja: "#b95d08" };
  function showExitSign(sel, side, to) {
    var el = $(sel);
    if (!el) return;
    if (!to || decorateMode) { el.style.display = "none"; return; }
    var label = exitShortMap[to] ||
      (ZONE_LABEL[to] || to).toUpperCase();
    el.textContent = side < 0 ? "← " + label : label + " →";
    el.style.background = exitColMap[to] || "#1f6e4a";
    el.style.display = "";
  }
  var leftPath = pathExitFor(zoneId, "left");
  var rightPath = pathExitFor(zoneId, "right");
  showExitSign("#exitSignLeft", -1, z.left || (leftPath && leftPath.to));
  showExitSign("#exitSignRight", 1, z.right || (rightPath && rightPath.to));
  if (typeof applySceneHtmlSignTexts === "function")
    applySceneHtmlSignTexts(zoneId);
  if (typeof applySceneHtmlSigns === "function")
    applySceneHtmlSigns(zoneId);
  edgeExit = null;
  doorWalk = null;
  pathExit = null;
  me._route = null;
  if (carouselRide.active && zoneId !== "tiovivo") stopCarouselRide(false);
  $("#stallBtn").style.display = zoneId === "tiendas" ? "" : "none";
  $("#petStallBtn").style.display = zoneId === "tiendas" ? "" : "none";
  $("#pondSignBtn").style.display = zoneId === "parque" ? "" : "none";
  $("#petRaceSignBtn").style.display = zoneId === "parque" ? "" : "none";
  $("#raceSignBtn").style.display = zoneId === "pista" ? "" : "none";
  $("#catchSignBtn").style.display = zoneId === "granja" ? "" : "none";
  $("#memorySignBtn").style.display = zoneId === "cafe" ? "" : "none";
  $("#cafeBtn").style.display = zoneId === "tiendas" ? "" : "none";
  $("#discoBtn").style.display = zoneId === "plaza" ? "" : "none";
  $("#bibliotecaBtn").style.display = zoneId === "plaza" ? "" : "none";
  $("#bibliotecaDoorBtn").style.display = zoneId === "biblioteca" ? "" : "none";
  $("#bookStandBtn").style.display = zoneId === "biblioteca" ? "" : "none";
  $("#danceSignBtn").style.display = zoneId === "disco" ? "" : "none";
  $("#sledSignBtn").style.display = zoneId === "montana" ? "" : "none";
  $("#hideSignBtn").style.display = zoneId === "bosque" ? "" : "none";
  $("#cafeMenuBtn").style.display = zoneId === "cafe" ? "" : "none";
  $("#cafeCounterBtn").style.display = zoneId === "cafe" ? "" : "none";
  $("#carSignBtn").style.display = zoneId === "circuito" ? "" : "none";
  $("#skySignBtn").style.display = zoneId === "faro" ? "" : "none";
  $("#shopCatalogBtn").style.display = zoneId === "tienda" ? "" : "none";
  $("#tiendaDoorBtn").style.display = zoneId === "tienda" ? "" : "none";
  $("#petCatalogBtn").style.display = zoneId === "mascotasInt" ? "" : "none";
  $("#petAccCatalogBtn").style.display = zoneId === "mascotasInt" ? "" : "none";
  $("#mascotasDoorBtn").style.display = zoneId === "mascotasInt" ? "" : "none";
  $("#discoDoorBtn").style.display = zoneId === "disco" ? "" : "none";
  $("#cafeDoorBtn").style.display = zoneId === "cafe" ? "" : "none";
  $("#boatBtn").style.display = zoneId === "muelle" && boatActive() ? "" : "none";
  $("#refugioBtn").style.display = zoneId === "montana" ? "" : "none";
  $("#refugioDoorBtn").style.display = zoneId === "refugio" ? "" : "none";
  $("#secretBtn").style.display = zoneId === "refugio" ? "" : "none";
  $("#agenciaDoorBtn").style.display = zoneId === "agencia" ? "" : "none";
  $("#missionTableBtn").style.display = zoneId === "agencia" ? "" : "none";
  $("#screensBtn").style.display = zoneId === "agencia" ? "" : "none";
  $("#vitrinaBtnA").style.display = zoneId === "agencia" ? "" : "none";
  $("#vitrinaBtnB").style.display = zoneId === "agencia" ? "" : "none";
  if (typeof updateClueMarker === "function") updateClueMarker();
  if (typeof updateCodeGlyphs === "function") updateCodeGlyphs();
  $("#nestDoorBtn").style.display = zoneId === "nido" ? "" : "none";
  if (zoneId !== "nido") {
    $("#luxuryBtnA").style.display = "none";
    $("#luxuryBtnB").style.display = "none";
  }
  $("#cottonBtn").style.display = zoneId === "tiovivo" ? "" : "none";
  $("#carouselBtn").style.display = zoneId === "tiovivo" ? "" : "none";
  $("#carouselSignBtn").style.display = zoneId === "tiovivo" ? "" : "none";
  var faroDoor = $("#faroDoorBtn");
  faroDoor.style.display =
    (zoneId === "faro" || zoneId === "faroInt") ? "" : "none";
  faroDoor.setAttribute("aria-label",
    zoneId === "faroInt" ? "Salir del Faro" : "Entrar en el Faro");
  faroDoor.title = zoneId === "faroInt" ? "Salir del Faro" : "Entrar en el Faro";
  if (announce) {
    netSendPresence();
    if (entered) { sfx("travel"); startMusic(zoneId); }
  }
  /* Sellos y misión: visitar una zona cuenta estés como estés
     (viajando, entrando a la isla o yendo a un minijuego) */
  if (entered) stampEvent("zone", { zone: zoneId });
  updateSnowBtn();
  updateNestPostBtn();
  /* Con los botones ya enseñados u ocultos por sala, los de
     objetos eliminados en el editor se quedan ocultos */
  if (typeof syncSceneInteractButtons === "function")
    syncSceneInteractButtons(zoneId);
  checkEvents();
}


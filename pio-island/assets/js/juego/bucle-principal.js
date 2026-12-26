"use strict";
/* Pio Island · bucle principal y sala de espera de juegos en linea
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Bucle principal ---------- */
var lastFrame = performance.now();
var kbActive = false, lastPuffAt = 0, puffSide = 1, lastStepAt = 0, lastWadeAt = 0;
var perfLastMainAt = 0;
function frame() {
  requestAnimationFrame(frame);
  /* Un solo reloj para todo: el sello de rAF y performance.now() no
     coinciden en algunos navegadores y los bocadillos caducaban al instante */
  var now = performance.now();
  if (document.hidden || !entered) { lastFrame = now; return; }
  /* Batería: con una ventana abierta la sala va a 10 fps (las
     animaciones CSS ya están en pausa) y en el móvil, quieto,
     a 30 fps; en cuanto caminas vuelve la fluidez completa. */
  var perfGap = perfRefreshWindowState() ? 100
    : perfMobile() && !me.walking && !kbActive &&
      !(typeof carouselRide !== "undefined" && carouselRide.active)
      ? 33 : 0;
  if (perfGap && now - perfLastMainAt < perfGap) return;
  perfLastMainAt = now;
  var dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  /* En modo bolas el pollito se queda quieto: ni teclado, ni
     destino anterior, ni inercia de la pista lo mueven */
  var snowLocked = typeof snowballMode !== "undefined" && snowballMode;
  if (snowLocked) stopMeForSnowball();
  /* Editando con el editor admin, tu pollito no se mueve ni por
     accidente: sin destino, sin inercia y sin salidas. */
  var editLocked = typeof sceneEditorOpen !== "undefined" &&
    sceneEditorOpen;
  if (editLocked) stopMeForSceneEditor();
  /* Teclado: destino lejos mientras se mantiene la tecla (para
     acelerar del todo) y frenada suave al soltarla */
  var kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  var ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  if (!snowLocked && (kx || ky)) {
    if (carouselRide.active) stopCarouselRide(false);
    kbActive = true;
    doorWalk = null;
    me._route = null;
    me.sitting = false; me.seatLift = 0; me.seatTarget = null; me.seatKey = null; me.drinkTarget = null;
    if (pendingCafeItem) cafeOrderAt = Math.min(cafeOrderAt, now - 9000);
    updateSitButton();
    me.tx = me.x + 34 * kx;
    me.ty = me.y + zoneSpan(me.zone) * 0.45 * ky;
    pushOutOfObstacles(me, me.zone); clampToZone(me);
    hideDestMarker(true);
  } else if (!snowLocked && kbActive) {
    kbActive = false;
    if (me.zone === "pista") { me.tx = me.x; me.ty = me.y; }
    var stopUV = (me.vel || 0) * (me.vel || 0) / (2 * 30 * 0.014 * 3.1 * 0.82);
    me.tx = me.x + (me._du || 0) * stopUV * 90;
    me.ty = me.y + (me._dv || 0) * stopUV * zoneSpan(me.zone);
    pushOutOfObstacles(me, me.zone); clampToZone(me);
  }
  var wasWalking = me.walking, prevX = me.x, prevY = me.y;
  updateCarousel(now, dt);
  /* En el tiovivo mandas tú menos: das vueltas hasta bajar */
  var riding = !snowLocked && carouselRideStep(now, dt);
  if (riding) { /* la posición la pone el tiovivo */ }
  else if (!snowLocked && !me.sitting && me.zone === "pista") skateStep(dt);
  else if (!snowLocked && !me.sitting)
    /* En el agua baja se camina un pelín más despacio */
    stepToward(me, dt * (1 - 0.3 * wadeAmount(me)), 30);
  else { me.walking = false; me.vel = 0; me.vx = 0; me.vy = 0; }
  /* Relieve del palacio: la barandilla y el frente de la
     segunda planta no se atraviesan; se desliza por el borde
     y a la segunda planta se sube por la escalera. Las
     los peldaños suben poco a poco,
     así que no cuentan como choque. */
  if (!riding && !snowLocked && !me.sitting && me.zone === "nido" &&
      nestLuxuryId()) {
    var ePrev = nestElevationAt(prevX, prevY);
    var eNow = nestElevationAt(me.x, me.y);
    var movedUV = Math.hypot((me.x - prevX) / 90,
      (me.y - prevY) / zoneSpan("nido"));
    if (Math.abs(eNow - ePrev) > 0.08 + movedUV * 7) {
      var slideX = Math.abs(nestElevationAt(me.x, prevY) - ePrev) <=
        0.08 + Math.abs(me.x - prevX) / 90 * 7;
      var slideY = Math.abs(nestElevationAt(prevX, me.y) - ePrev) <=
        0.08 + Math.abs(me.y - prevY) / zoneSpan("nido") * 7;
      if (slideY && !slideX) { me.x = prevX; me._mvx = 0; }
      else if (slideX && !slideY) { me.y = prevY; me._mvy = 0; }
      else if (slideX && slideY) {
        if (Math.abs(me.x - prevX) > Math.abs(me.y - prevY)) {
          me.y = prevY; me._mvy = 0;
        } else { me.x = prevX; me._mvx = 0; }
      } else {
        me.x = prevX; me.y = prevY;
        me._mvx = 0; me._mvy = 0; me.vel = 0; me.walking = false;
        if (!kbActive && !me._route) { me.tx = me.x; me.ty = me.y; }
      }
      me.vel = Math.hypot(me._mvx || 0, me._mvy || 0);
    }
  }
  /* Ruta por la escalera: al llegar a cada punto intermedio,
     al siguiente, hasta el destino de verdad */
  if (me._route && me._route.length && !snowLocked) {
    var wp = me._route[0];
    var wpDist = Math.hypot((wp.x - me.x) / 90,
      (wp.y - me.y) / zoneSpan(me.zone));
    if (wpDist < 0.035 || (!me.walking && wpDist < 0.09)) {
      me._route.shift();
      if (me._route.length) {
        me.tx = me._route[0].x; me.ty = me._route[0].y;
        if (me.seatTarget) me.seatTarget.at = now;
      } else me._route = null;
    }
  }
  /* Al llegar al borde con intención de salir, al lugar vecino */
  if (!riding && !snowLocked && !me.sitting && !me.seatTarget) {
    if (edgeExit && edgeExit.zone === me.zone &&
        ((edgeExit.dir < 0 && me.x <= 6.6) ||
         (edgeExit.dir > 0 && me.x >= 93.4))) {
      tryEdgeWalk(edgeExit.dir);
    } else if (kx !== 0 && walkNeighbor(kx) &&
        ((kx < 0 && me.x <= 6.6) || (kx > 0 && me.x >= 93.4))) {
      /* Con el teclado hay que empujar un instante contra el
         borde, para no salir sin querer al rozarlo */
      if (!edgePushSince) edgePushSince = now;
      else if (now - edgePushSince > 200) {
        edgePushSince = 0;
        tryEdgeWalk(kx);
      }
    } else if (pathExit && pathExit.zone === me.zone &&
        ((pathExit.exit.dir === "up" &&
          me.y <= ZONES[me.zone].minY + 1.8) ||
         (pathExit.exit.dir === "down" && me.y >= 92.4) ||
         (pathExit.exit.dir === "left" && me.x <= 6.6) ||
         (pathExit.exit.dir === "right" && me.x >= 93.4))) {
      var exitTaken = pathExit.exit;
      pathExit = null;
      takePathExit(exitTaken);
      edgePushSince = 0;
    } else if (kx !== 0 && pathExitFor(me.zone, kx < 0 ? "left" : "right") &&
        Math.abs(me.y - pathExitFor(me.zone, kx < 0 ? "left" : "right").gate) <= 14 &&
        ((kx < 0 && me.x <= 6.6) || (kx > 0 && me.x >= 93.4))) {
      /* Puerta lateral con el teclado: empuja un instante
         contra ella, como en los caminillos de arriba/abajo */
      if (!edgePushSince) edgePushSince = now;
      else if (now - edgePushSince > 200) {
        edgePushSince = 0;
        var kbSide = pathExitFor(me.zone, kx < 0 ? "left" : "right");
        pathExit = { exit: kbSide, zone: me.zone };
        me.tx = kx < 0 ? 5 : 95;
        me.ty = kbSide.gate;
      }
    } else if (ky !== 0 && pathExitFor(me.zone, ky < 0 ? "up" : "down") &&
        Math.abs(me.x - pathExitFor(me.zone, ky < 0 ? "up" : "down").gate) <= 14 &&
        ((ky < 0 && me.y <= ZONES[me.zone].minY + 1.8) ||
         (ky > 0 && me.y >= 92.4))) {
      /* Con el teclado hay que empujar un instante contra el
         caminito, para no salir sin querer al rozarlo */
      if (!edgePushSince) edgePushSince = now;
      else if (now - edgePushSince > 200) {
        edgePushSince = 0;
        var kbExit = pathExitFor(me.zone, ky < 0 ? "up" : "down");
        pathExit = { exit: kbExit, zone: me.zone };
        me.tx = me.x;
        me.ty = kbExit.dir === "up" ? ZONES[me.zone].minY : 94;
      }
    } else edgePushSince = 0;
  }
  /* Ondita de destino y nubecitas de nieve al caminar */
  if (destMarker && roomGeom) {
    var destFinal = me._route && me._route.length
      ? me._route[me._route.length - 1] : me;
    var mp = roomProject(destFinal.x, destFinal.y);
    destMarker.style.left = mp.x + "px";
    destMarker.style.top = (mp.y - (me.zone === "nido"
      ? nestElevPx(nestElevationAt(destFinal.x, destFinal.y), mp.v)
      : 0)) + "px";
    destMarker.style.zIndex = String(8 + Math.round(mp.depth * 90));
    if ((!me.walking && now - destMarkerAt > 380) || now - destMarkerAt > 5000)
      hideDestMarker(false);
  }
  if (me.walking && (me.vel || 0) > 0.06 && now - lastStepAt > 340) {
    lastStepAt = now;
    sfxStep();
  }
  if (me.walking && animationsOn && roomGeom &&
      now - lastPuffAt > (me.zone === "pista" ? 150 : 300)) {
    lastPuffAt = now; puffSide = -puffSide;
    var pp = roomProject(me.x, me.y);
    if (wadeAmount(me) > 0.04) {
      /* En el agua baja: onditas que se expanden en cada paso */
      var rip = document.createElement("span");
      rip.className = "wade-ripple";
      var ripW = roomGeom.chickW * pp.scale * (0.55 + wadeAmount(me) * 0.4);
      rip.style.width = ripW + "px";
      rip.style.height = (ripW * 0.34) + "px";
      rip.style.left = (pp.x + puffSide * roomGeom.chickW * pp.scale * 0.15) + "px";
      rip.style.top = (pp.y + 1) + "px";
      rip.style.zIndex = String(7 + Math.round(pp.depth * 90));
      stageEl.appendChild(rip);
      rip.animate([
        { transform: "translate(-50%,-50%) scale(.45)", opacity: .95 },
        { transform: "translate(-50%,-50%) scale(1.6)", opacity: 0 }
      ], { duration: 780, easing: "ease-out" }).onfinish = function () { rip.remove(); };
    } else {
    var puff = document.createElement("span");
    puff.className = me.zone === "pista" ? "ice-trail" : "foot-puff";
    puff.style.left = (pp.x + puffSide * roomGeom.chickW * pp.scale * 0.16) + "px";
    puff.style.top = (pp.y - 2) + "px";
    puff.style.zIndex = String(7 + Math.round(pp.depth * 90));
    stageEl.appendChild(puff);
    puff.animate([
      { transform: "translate(-50%,-50%) scale(.55)", opacity: .95 },
      { transform: "translate(-50%,-90%) scale(1.5)", opacity: 0 }
    ], { duration: 520, easing: "ease-out" }).onfinish = function () { puff.remove(); };
    /* Huella que se queda un ratito en la nieve (fuera, sin hielo) */
    if (me.zone !== "pista" && isOutdoorZone(me.zone) &&
        stageEl.getElementsByClassName("footprint").length <
          (perfMobile() ? 26 : 46)) {
      var print = document.createElement("span");
      print.className = "footprint";
      print.style.left = (pp.x + puffSide * roomGeom.chickW * pp.scale * 0.17) + "px";
      print.style.top = (pp.y + 1) + "px";
      print.style.zIndex = String(6 + Math.round(pp.depth * 90));
      stageEl.appendChild(print);
      print.animate([{ opacity: 0.9 }, { opacity: 0.9, offset: 0.55 },
        { opacity: 0 }], { duration: 6500, easing: "ease-out" })
        .onfinish = function () { print.remove(); };
    }
    }
  }
  /* Quieto en el agua, el mar sigue haciendo onditas a tu alrededor */
  if (!me.walking && animationsOn && roomGeom && wadeAmount(me) > 0.04 &&
      now - lastWadeAt > 950) {
    lastWadeAt = now;
    var wp2 = roomProject(me.x, me.y);
    var rip2 = document.createElement("span");
    rip2.className = "wade-ripple";
    var ripW2 = roomGeom.chickW * wp2.scale * (0.7 + wadeAmount(me) * 0.45);
    rip2.style.width = ripW2 + "px";
    rip2.style.height = (ripW2 * 0.34) + "px";
    rip2.style.left = wp2.x + "px";
    rip2.style.top = (wp2.y + 1) + "px";
    rip2.style.zIndex = String(7 + Math.round(wp2.depth * 90));
    stageEl.appendChild(rip2);
    rip2.animate([
      { transform: "translate(-50%,-50%) scale(.5)", opacity: .9 },
      { transform: "translate(-50%,-50%) scale(1.7)", opacity: 0 }
    ], { duration: 1100, easing: "ease-out" }).onfinish = function () { rip2.remove(); };
  }
  if (me.walking || wasWalking || Math.abs(me.x - prevX) > 0.01) netSendPos(now);
  /* Llegada a la silla/sofá: a sentarse encima */
  if (me.seatTarget && me.zone === me.seatTarget.zone) {
    var sdu = (me.seatTarget.x - me.x) / 90;
    var sdv = (me.seatTarget.y - me.y) / zoneSpan(me.zone);
    var sdist = Math.hypot(sdu, sdv);
    if (!me.walking && sdist < 0.035) arriveSeat();
    else if (now - me.seatTarget.at > 8000) {
      /* Sin teletransportes a través de la barandilla del palacio */
      if (sdist < 0.09 && !me._route) arriveSeat();
      else {
        me.seatTarget = null;
        if (pendingCafeItem) startCafeDrink(pendingCafeItem);
      }
    }
  }
  /* Llegada a la puerta: a entrar (o salir) sin brusquedad */
  if (doorWalk && doorWalk.from === me.zone && !snowLocked) {
    var ddu = (doorWalk.walkX - me.x) / 90;
    var ddv = (doorWalk.walkY - me.y) / zoneSpan(me.zone);
    var ddist2 = Math.hypot(ddu, ddv);
    if ((!me.walking && ddist2 < 0.05) || ddist2 < 0.028 ||
        now - doorWalk.at > 9000)
      arriveDoor();
  }
  if (me.drinkTarget && me.zone === "cafe") {
    var ddist = Math.hypot((me.drinkTarget.x - me.x) / 90,
      (me.drinkTarget.y - me.y) / zoneSpan(me.zone));
    if ((!me.walking && ddist < 0.04) || now - me.drinkTarget.at > 8000)
      startCafeDrink(me.drinkTarget.item);
  }
  /* Tu merienda llega sí o sí, aunque te hayas movido */
  if (pendingCafeItem && now - cafeOrderAt > 12000)
    startCafeDrink(pendingCafeItem);

  /* Bots y jugadores remotos (una sola lista por fotograma) */
  var actorIds = Object.keys(actors);
  actorIds.forEach(function (id) {
    var a = actors[id];
    if (a.kind === "bot") {
      if (now >= a.nextThink) botThink(a, now);
      if (!a.sitting) stepToward(a, dt, a.zone === "pista" ? 21 : 13);
      else a.walking = false;
      /* Llegada del bot a su banco o sofá: a sentarse encima,
         de frente y con las patitas, como tú */
      if (a.seatTarget && a.zone === a.seatTarget.zone) {
        var bdu = (a.seatTarget.x - a.x) / 90;
        var bdv = (a.seatTarget.y - a.y) / zoneSpan(a.zone);
        var bdist = Math.hypot(bdu, bdv);
        if ((!a.walking && bdist < 0.035) ||
            (now - a.seatTarget.at > 9000 && bdist < 0.09)) {
          a.x = a.seatTarget.x; a.y = a.seatTarget.y;
          a.tx = a.x; a.ty = a.y;
          a.vel = 0; a.walking = false;
          a.sitting = true;
          a.seatLift = a.seatTarget.lift;
          a.seatKey = a.seatTarget.key || null;
          a.seatTarget = null;
          a.dir = "front";
          a.nextThink = now + rand(6000, 12000);
        } else if (now - a.seatTarget.at > 12000) {
          a.seatTarget = null;
          a.tx = a.x; a.ty = a.y;
        }
      } else if (a.seatTarget) a.seatTarget = null;
    } else if (a.kind === "remote") {
      a.tx = clamp(a.tx, 5, 95);
      a.ty = clamp(a.ty, ZONES[a.zone].minY, 94);
      a.x = clamp(a.x, 5, 95);
      a.y = clamp(a.y, ZONES[a.zone].minY, 94);
      /* Persigue la posición PREDICHA (la última recibida más
         su velocidad por el tiempo que lleva sin llegar otra),
         con amortiguación independiente de los fps: se mueve
         continuo entre mensajes, sin goma elástica. Si deja de
         llegar información, la velocidad estimada se apaga. */
      var ageR = (now - (a._rAt || now)) / 1000;
      if (ageR > 0.4 || a.sitting) {
        var decayR = Math.exp(-dt * 5);
        a._rvx = (a._rvx || 0) * decayR;
        a._rvy = (a._rvy || 0) * decayR;
      }
      var leadR = a.sitting ? 0 : Math.min(ageR, 0.17);
      var predX = clamp(a.tx + (a._rvx || 0) * leadR, 5, 95);
      var predY = clamp(a.ty + (a._rvy || 0) * leadR,
        ZONES[a.zone].minY, 94);
      var dx = predX - a.x, dy = predY - a.y;
      var dist = Math.hypot(dx, dy * 1.6);
      var spdR = Math.hypot(a._rvx || 0, (a._rvy || 0) * 1.6);
      a.walking = !a.sitting && (dist > 0.9 || spdR > 3.2);
      a.vel = spdR / 90;
      if (dist > 30) { a.x = predX; a.y = predY; }
      else {
        var k = 1 - Math.exp(-dt * 11);
        a.x += dx * k; a.y += dy * k;
      }
    }
  });

  /* Pintar actores de la zona actual, ordenados por profundidad */
  if (!roomGeom) return;
  actorIds.forEach(function (id) {
    var a = actors[id];
    var visible = actorVisible(a);
    if (a._vis !== visible) {
      a._vis = visible;
      a.el.style.display = visible ? "" : "none";
    }
    if (!visible) { a._lx = a.x; a._ly = a.y; a._flip = a.facing; return; }
    /* Dirección según el desplazamiento: bajar = de frente, subir
       = de espaldas, y el espejo da izquierda/derecha. Umbral
       con histéresis para no parpadear en diagonal. */
    if (a.walking && !a.sitting && a._lx !== undefined) {
      var mdx = a.x - a._lx, mdy = a.y - a._ly;
      if (mdy > 0.011) a.dir = "front";
      else if (mdy < -0.011) a.dir = "back";
      if (mdx > 0.006) a.facing = 1;
      else if (mdx < -0.006) a.facing = -1;
    }
    /* Sentado en el suelo o en un mueble, de frente siempre:
       si estaba de espaldas, se gira al sentarse. Solo el
       caballito del tiovivo enseña la espalda al girar. */
    if (a.sitting && a.dir === "back" &&
        !(a.kind === "me" && carouselRide.active) &&
        !(a.kind === "remote" && a.zone === "tiovivo" &&
          Math.abs((a.seatLift || 0) - 0.52) < 0.03))
      a.dir = "front";
    /* Las patitas las anima CSS: el SVG ya no se redibuja dos
       veces por paso (eso era trabajo y tirones en el móvil) */
    updateActorLook(a, 2);
    var p = roomProject(a.x, a.y, a.zone);
    /* Relieve del palacio: el pollito sube y baja de verdad
       por la escalera y la segunda planta, un
       pelín más pequeño y con la sombra recogida en alto.
       La altura se suaviza para que nadie dé saltos. */
    var elevTarget = a.zone === "nido" ? nestElevationAt(a.x, a.y) : 0;
    if (a._elev === undefined) a._elev = elevTarget;
    a._elev += (elevTarget - a._elev) * (1 - Math.exp(-dt * 16));
    if (Math.abs(elevTarget - a._elev) < 0.004) a._elev = elevTarget;
    var elevPx = nestElevPx(a._elev, p.v);
    var elevStr = a._elev.toFixed(2);
    if (a._elevStr !== elevStr) {
      a._elevStr = elevStr;
      a.el.style.setProperty("--elev", elevStr);
    }
    /* En el agua baja de la Playa, las patitas se hunden */
    var wade = wadeAmount(a);
    if (a._wading !== (wade > 0.04)) {
      a._wading = wade > 0.04;
      a.el.classList.toggle("wading", a._wading);
    }
    var sinkPx = wade * roomGeom.chickW * 136 / 120 * p.scale * 0.17;
    var wPx = Math.round(roomGeom.chickW * p.scale *
      (1 - 0.045 * a._elev) * 2) / 2;
    if (a._wPx !== wPx) { a._wPx = wPx; a.el.style.width = wPx + "px"; }
    var zPx = a.kind === "me" && carouselRide.active ? 72
      : 10 + Math.round(p.depth * 100) + (a.sitting && a.seatLift > 0.02 ? 3 : 0);
    if (a._zPx !== zPx) { a._zPx = zPx; a.el.style.zIndex = String(zPx); }
    /* Sala quieta, pollito quieto: sin escribir el mismo
       transform 60 veces por segundo (batería) */
    var tfStr = "translate(" + p.x.toFixed(2) + "px," +
      (p.y - elevPx + sinkPx).toFixed(2) + "px) translate(-50%,-96%)";
    if (a._tfStr !== tfStr) {
      a._tfStr = tfStr;
      a.el.style.transform = tfStr;
    }
    var lean = 0;
    if (a.zone === "pista" && a.walking) {
      lean = a.kind === "me"
        ? clamp((a.vx || 0) * 17, -11, 11)
        : clamp((a.x - (a._lx === undefined ? a.x : a._lx)) * 13, -11, 11);
    }
    /* Giro un poco 3D: al caminar de lado el cuerpo se estrecha
       un pelín y se inclina hacia donde va, como si girara el
       torso; al parar vuelve de frente con la misma suavidad.
       Y la luz cambia con la profundidad: al fondo, un pelín
       más frío y oscuro; delante, más claro. */
    var mvx = a._lx === undefined ? 0 : a.x - a._lx;
    var turnTarget = (a.walking && animationsOn)
      ? clamp(mvx * 30, -1, 1) : 0;
    if (a._turn === undefined) a._turn = 0;
    a._turn += (turnTarget - a._turn) * (1 - Math.exp(-dt * 9));
    a._lx = a.x; a._ly = a.y;
    /* Giro suave: la escala X se desliza de un lado al otro
       pasando por el perfil, en vez de espejar de golpe */
    if (a._flip === undefined) a._flip = a.facing;
    a._flip = animationsOn
      ? a._flip + (a.facing - a._flip) * (1 - Math.exp(-dt * 13))
      : a.facing;
    var turnSquash = 1 - Math.abs(a._turn) * 0.075;
    var flipStr = "scaleX(" + (a._flip * turnSquash).toFixed(3) +
      ") skewY(" + (a._turn * -2.4).toFixed(2) + "deg) rotate(" +
      (lean * a.facing).toFixed(1) + "deg)";
    if (a._flipStr !== flipStr) {
      a._flipStr = flipStr;
      a.flipEl.style.transform = flipStr;
    }
    var bright = Math.round((0.93 + 0.09 * clamp(p.v, 0, 1)) * 200) / 200;
    if (a._bright !== bright) {
      a._bright = bright;
      a.flipEl.style.filter = "brightness(" + bright + ")";
    }
    if (a._act !== a.activity) {
      a._act = a.activity;
      a.activityEl.innerHTML = a.activity === "fish" ? icoSpan("fish")
        : a.activity === "race" ? icoSpan("flag")
        : a.activity === "catch" ? icoSpan("corn")
        : a.activity === "memory" ? icoSpan("star")
        : a.activity === "dance" ? icoSpan("note")
        : a.activity === "sled" ? icoSpan("sled")
        : a.activity === "hide" ? icoSpan("hide")
        : a.activity === "car" ? icoSpan("car")
        : a.activity === "sky" ? icoSpan("galaxy")
        : a.activity === "muffin" ? icoSpan("coffee")
        : a.activity === "petrace" ? icoSpan("paw") : "";
    }
    if (a._actShown !== !!a.activity) {
      a._actShown = !!a.activity;
      a.activityEl.style.display = a.activity ? "block" : "none";
    }
    var clsSig = (!!a.walking && animationsOn && a.zone !== "pista" ? "w" : "") +
      (!!a.walking && animationsOn && a.zone === "pista" ? "k" : "") +
      (a.sitting ? "s" : "");
    if (a._clsSig !== clsSig) {
      a._clsSig = clsSig;
      a.el.classList.toggle("walking", clsSig.indexOf("w") >= 0);
      a.el.classList.toggle("skating", clsSig.indexOf("k") >= 0);
      a.el.classList.toggle("sitting", clsSig.indexOf("s") >= 0);
    }
    /* Al levantarse, el muelle manda medio segundo: sin esto la
       respiración en reposo cortaba la transición de golpe */
    if (a._wasSitting !== undefined && a._wasSitting !== !!a.sitting &&
        !a.sitting && animationsOn) {
      a.el.classList.add("rising");
      clearTimeout(a._riseT);
      a._riseT = setTimeout(function () {
        if (a.el) a.el.classList.remove("rising");
      }, 560);
    }
    a._wasSitting = !!a.sitting;
    var liftPx = (a.sitting && a.seatLift)
      ? roomGeom.chickW * p.scale * 136 / 120 * a.seatLift : 0;
    var liftStr = liftPx.toFixed(1) + "px";
    if (a._liftStr !== liftStr) {
      a._liftStr = liftStr;
      a.el.style.setProperty("--seat-lift", liftStr);
    }
    if (a._seatedFurn !== (liftPx > 2)) {
      a._seatedFurn = liftPx > 2;
      a.el.classList.toggle("seated-furniture", a._seatedFurn);
    }
    if (a.drinkUntil && now > a.drinkUntil) {
      a.drinkUntil = 0;
      a.el.classList.remove("drinking");
    }
    if (a.actionUntil && now > a.actionUntil) {
      a.el.classList.remove("waving", "dancing", "laughing");
      a.actionUntil = 0;
    }
    if (a.bubbleUntil && now > a.bubbleUntil) {
      a.bubbleEl.classList.remove("show");
      a.bubbleUntil = 0;
    }
    /* Bocadillo siempre dentro de la sala, también en los bordes */
    var edgeSig = (a.x < 24 ? "l" : "") + (a.x > 76 ? "r" : "");
    if (a._edgeSig !== edgeSig) {
      a._edgeSig = edgeSig;
      a.bubbleEl.classList.toggle("edge-l", edgeSig === "l");
      a.bubbleEl.classList.toggle("edge-r", edgeSig === "r");
    }
  });
  /* Mascotas siguiendo a su pollito y mascotas en casa en el nido */
  actorIds.forEach(function (id) { updatePet(actors[id], now, dt); });
  updateHomePets(now, dt);
}
requestAnimationFrame(frame);


/* ---------- Juegos en línea: sala de espera ----------
   Carrera (hasta 4), Memoria 1 contra 1 y Baile 1 contra 1 se
   juegan contra jugadores reales por el mismo relevo MQTT
   cifrado y firmado de siempre (mensajes «game», que las
   versiones antiguas ignoran). Quien lleva más tiempo esperando
   hace de anfitrión: crea la sala, invita y da la salida. Si no
   hay nadie, la sala de espera lo dice claro y siempre queda la
   opción de jugar con bots o en solitario, o seguir esperando:
   en cuanto entre otro pollito al mismo juego, se une solo. */
var ONLINE_MAX = { race: 4, memory: 2, dance: 2, hide: 4 };
var lobby = null; /* {game,state,room,hostId,players,since,timers} */
function lobbyIsWaiting(game) {
  return !!lobby && lobby.game === game &&
    (lobby.state === "seeking" || lobby.state === "hosting" ||
     lobby.state === "guest");
}
function lobbySend(obj) {
  obj.t = "game";
  obj.g = lobby ? lobby.game : obj.g;
  netSend(obj);
}
function startLobby(game) {
  stopLobby(false);
  lobby = { game: game, state: "seeking", room: null, hostId: null,
    players: [myId], since: Date.now(), seekTimer: null, waitTimer: null,
    startTimer: null };
  sendSeek();
  lobby.seekTimer = setInterval(sendSeek, 2000);
  renderLobby();
}
function sendSeek() {
  if (!lobby || !lobbyIsWaiting(lobby.game)) return;
  if (lobby.state === "guest") return; /* ya tienes sala */
  var now = Date.now();
  if (lobby.state === "hosting" && lobby.players.length === 1 &&
      now - (lobby.hostSince || now) > 12000) {
    /* Anfitrión solo demasiado tiempo (quizá hay otra sala
       abierta): vuelve a buscar y únete a la otra si existe */
    lobby.state = "seeking";
    lobby.room = null;
    lobby.hostId = null;
    lobby.since = now;
    renderLobby();
  }
  if (lobby.state === "seeking" && now - lobby.since > 10000) {
    /* Relojes distintos podrían hacer que dos pollitos esperen
       a que el otro invite: renovar la espera lo resuelve */
    lobby.since = now;
  }
  var obj = { k: "seek", since: lobby.since };
  if (lobby.state === "hosting") {
    obj.room = lobby.room;
    obj.n = lobby.players.length;
  }
  lobbySend(obj);
}
function stopLobby(announce) {
  if (!lobby) { renderLobby(); return; }
  if (announce && lobby.room && lobby.state !== "done") {
    try { lobbySend({ k: "leave", room: lobby.room }); } catch (e) {}
  }
  clearInterval(lobby.seekTimer);
  clearTimeout(lobby.waitTimer);
  clearTimeout(lobby.startTimer);
  lobby = null;
  /* Sin esto, la caja «Buscando rival en línea…» se quedaba
     visible al lado de la partida contra bots */
  renderLobby();
}
/* Capacidad real de la sala: si en el Escondite hay un pollito
   con versión antigua, la sala se queda en 1 contra 1 para no
   romper su juego; con todos actualizados caben 4. */
function lobbyCapacity(game) {
  if (game !== "hide" || !lobby) return ONLINE_MAX[game];
  var legacy = lobby.players.some(function (id) {
    return id !== myId && actors[id] &&
      !versionAtLeast(actors[id].version, 2, 12);
  });
  return legacy ? 2 : ONLINE_MAX.hide;
}
function becomeHost() {
  lobby.state = "hosting";
  lobby.hostSince = Date.now();
  lobby.hostId = myId;
  lobby.room = myId + "-" + Math.random().toString(36).slice(2, 8);
  lobby.players = [myId];
}
function becomeGuest(room, hostId) {
  lobby.state = "guest";
  lobby.room = room;
  lobby.hostId = hostId;
  lobby.players = [hostId, myId];
  lobbySend({ k: "accept", room: room, to: hostId });
  armGuestWait();
  renderLobby();
}
function armGuestWait() {
  clearTimeout(lobby.waitTimer);
  lobby.waitTimer = setTimeout(function () {
    /* El anfitrión no responde (se fue o entró en otra partida):
       a buscar de nuevo, sin quedarse bloqueado */
    if (!lobby || lobby.state !== "guest") return;
    lobby.state = "seeking";
    lobby.room = null;
    lobby.hostId = null;
    lobby.players = [myId];
    sendSeek();
    renderLobby();
  }, 7000);
}
function hostBroadcastLobby() {
  lobby.players.forEach(function (id) {
    if (id !== myId)
      lobbySend({ k: "lobby", room: lobby.room, to: id,
        players: lobby.players.slice() });
  });
  renderLobby();
}
function hostMaybeAutoStart() {
  if (!lobby || lobby.state !== "hosting") return;
  if (lobby.players.length < lobbyCapacity(lobby.game)) return;
  /* Sala llena: 1 contra 1 empieza solo tras enseñar al rival;
     la carrera de 4 también sale sola */
  clearTimeout(lobby.startTimer);
  lobby.startTimer = setTimeout(function () {
    if (lobby && lobby.state === "hosting" &&
        lobby.players.length >= lobbyCapacity(lobby.game))
      hostStartGame();
  }, 1100);
}
function hostStartGame() {
  if (!lobby || lobby.state !== "hosting" || lobby.players.length < 2)
    return;
  var game = lobby.game, players = lobby.players.slice();
  var extra = {};
  if (game === "memory") extra.deck = shuffledMemoryDeck();
  if (game === "memory") extra.first = pick(players);
  if (game === "dance") extra.steps = danceChart();
  /* Escondite: «first» es el primer buscador (versión nueva).
     Si el rival es antiguo y la sala es 1 contra 1, su versión
     lo lee como el primer escondido: ambos coinciden en quién
     se esconde y quién busca en cada ronda. */
  if (game === "hide") extra.first = pick(players);
  lobby.state = "playing";
  clearInterval(lobby.seekTimer);
  clearTimeout(lobby.startTimer);
  players.forEach(function (id) {
    if (id === myId) return;
    var obj = { k: "start", room: lobby.room, to: id, players: players };
    if (extra.deck) obj.deck = extra.deck;
    if (extra.first) obj.first = extra.first;
    if (extra.steps) obj.steps = extra.steps;
    lobbySend(obj);
  });
  beginOnlineGame(game, players, extra);
}
function handleGameMessage(a, msg) {
  if (msg.to && msg.to !== myId) return;
  /* Jugadas de una partida en curso. Ojo: el «seek» de buscar
     rival NO es jugada (es sala de espera, más abajo); solo el
     «seek» del Escondite, con su «found», va a la partida. */
  if (msg.k === "prog" || msg.k === "flip" || msg.k === "score" ||
      msg.k === "hide" || msg.k === "seeking" || msg.k === "check" ||
      msg.k === "roundEnd" ||
      (msg.k === "seek" && msg.g === "hide" &&
       typeof msg.found === "boolean")) {
    handleOnlinePlay(a, msg);
    return;
  }
  if (msg.k === "leave") {
    if (lobby && lobby.room && msg.room === lobby.room) {
      if (lobby.state === "hosting" &&
          lobby.players.indexOf(a.id) > 0) {
        lobby.players = lobby.players.filter(function (id) {
          return id !== a.id;
        });
        hostBroadcastLobby();
      } else if (lobby.state === "guest" && lobby.hostId === a.id) {
        lobby.state = "seeking";
        lobby.room = null;
        lobby.hostId = null;
        lobby.players = [myId];
        clearTimeout(lobby.waitTimer);
        sendSeek();
        renderLobby();
      } else if (lobby.state === "playing") {
        handleOnlineLeave(a, msg);
      }
    }
    return;
  }
  if (!lobby || lobby.game !== msg.g || !lobbyIsWaiting(msg.g)) return;
  if (msg.k === "seek") {
    if (msg.room) {
      /* Una sala ya creada con sitio: únete directamente */
      if (lobby.state === "seeking" &&
          (msg.n || 1) < ONLINE_MAX[msg.g] &&
          !(msg.g === "hide" && (msg.n || 1) >= 2 &&
            !versionAtLeast(a.version, 2, 12)))
        becomeGuest(msg.room, a.id);
      return;
    }
    if (lobby.state !== "seeking") return;
    var theirSince = typeof msg.since === "number" ? msg.since : 0;
    var iHost = lobby.since < theirSince ||
      (lobby.since === theirSince && myId < a.id);
    if (iHost) {
      becomeHost();
      lobbySend({ k: "invite", room: lobby.room, to: a.id });
      renderLobby();
    }
    /* Si le toca ser anfitrión, su invitación llegará enseguida:
       los «seek» se repiten cada 2 segundos */
  } else if (msg.k === "invite") {
    if (lobby.state === "seeking") becomeGuest(msg.room, a.id);
  } else if (msg.k === "accept") {
    if (lobby.state !== "hosting" || msg.room !== lobby.room) return;
    if (lobby.players.indexOf(a.id) >= 0) { hostBroadcastLobby(); return; }
    if (lobby.players.length >= lobbyCapacity(lobby.game) ||
        (lobby.game === "hide" && lobby.players.length >= 2 &&
         !versionAtLeast(a.version, 2, 12))) {
      lobbySend({ k: "leave", room: lobby.room, to: a.id });
      return;
    }
    lobby.players.push(a.id);
    sfx("sparkle");
    hostBroadcastLobby();
    hostMaybeAutoStart();
  } else if (msg.k === "lobby") {
    if (lobby.state !== "guest" || msg.room !== lobby.room ||
        lobby.hostId !== a.id) return;
    if (msg.players.indexOf(myId) < 0) return;
    lobby.players = msg.players.slice();
    armGuestWait();
    renderLobby();
  } else if (msg.k === "start") {
    if (lobby.state !== "guest" || msg.room !== lobby.room ||
        lobby.hostId !== a.id) return;
    if (msg.players.indexOf(myId) < 0) return;
    lobby.state = "playing";
    lobby.players = msg.players.slice();
    clearInterval(lobby.seekTimer);
    clearTimeout(lobby.waitTimer);
    beginOnlineGame(msg.g, msg.players.slice(),
      { deck: msg.deck, first: msg.first, steps: msg.steps });
  }
}
function lobbyPlayerInfo(id) {
  if (id === myId)
    return { id: id, name: me.name, color: me.color, accs: me.accs, me: true };
  var a = actors[id];
  if (a) return { id: id, name: a.name, color: a.color, accs: a.accs, me: false };
  return { id: id, name: "Pollito", color: "amarillo", accs: emptyAccs(), me: false };
}
function renderLobby() {
  ["race", "memory", "dance", "hide"].forEach(function (game) {
    var box = $("#" + game + "Lobby");
    if (!box) return;
    var active = lobbyIsWaiting(game);
    box.style.display = active ? "" : "none";
    if (!active) return;
    var dot = $("#" + game + "OnlineDot");
    if (dot) dot.className = "online-dot" + (netOnline ? "" : " off");
    var title = $("#" + game + "LobbyTitle");
    var note = $("#" + game + "LobbyNote");
    var wrap = $("#" + game + "LobbyPlayers");
    var max = lobbyCapacity(game);
    if (!netOnline) {
      title.textContent = "Sin conexión con la isla";
      note.textContent = game === "race"
        ? "Ahora mismo no hay conexión: puedes correr con bots y volver a buscar corredores cuando vuelva la red."
        : game === "memory"
          ? "Ahora mismo no hay conexión: puedes jugar en solitario y buscar rival cuando vuelva la red."
          : game === "hide"
            ? "Ahora mismo no hay conexión: puedes jugar con 3 bots y buscar jugadores cuando vuelva la red."
            : "Ahora mismo no hay conexión: puedes bailar contra un bot y buscar rival cuando vuelva la red.";
    } else if (lobby.state === "hosting") {
      title.textContent = game === "race"
        ? "Tu sala de carrera está abierta"
        : game === "hide"
          ? "Tu sala de escondite está abierta"
          : "Tu rival está llegando…";
      note.textContent = game === "race"
        ? "Eres el anfitrión: pulsa «¡A correr!» cuando estéis todos (máximo 4), o espera a que se una alguien más. También puedes jugar con bots."
        : game === "hide"
          ? "Eres el anfitrión: pulsa «¡A escondernos!» cuando estéis todos (máximo 4; uno busca y los demás se esconden), o espera a que se una alguien más. También puedes jugar con 3 bots."
          : "En un momento empieza la partida. ¡Prepárate!";
    } else if (lobby.state === "guest") {
      title.textContent = game === "race"
        ? "Ya estás en la sala de carrera"
        : game === "hide"
          ? "Ya estás en la sala de escondite"
          : "¡Rival encontrado!";
      note.textContent = game === "race"
        ? "El anfitrión dará la salida en cuanto estéis todos. Si tarda, puedes salirte a jugar con bots."
        : game === "hide"
          ? "El anfitrión empezará en cuanto estéis todos (máximo 4). Si tarda, puedes salirte a jugar con 3 bots."
          : "En un momento empieza la partida. ¡Prepárate!";
    } else {
      title.textContent = game === "race"
        ? "Buscando corredores en línea…"
        : game === "hide"
          ? "Buscando pollitos para el escondite…"
          : "Buscando rival en línea…";
      note.textContent = game === "race"
        ? "En cuanto otro pollito abra la Carrera, se unirá aquí. Puedes seguir esperando o jugar con bots: tú eliges."
        : game === "memory"
          ? "En cuanto otro pollito abra la Memoria, jugaréis 1 contra 1. Si no hay nadie, puedes jugar en solitario o seguir esperando."
          : game === "hide"
            ? "En cuanto otros pollitos abran el Escondite, os uniréis aquí (hasta 4: uno busca y los demás se esconden). Si no hay nadie, puedes jugar con 3 bots o seguir esperando."
            : "En cuanto otro pollito abra el Concurso de baile, bailaréis 1 contra 1. Si no hay nadie, puedes bailar contra un bot o seguir esperando.";
    }
    wrap.innerHTML = "";
    lobby.players.forEach(function (id) {
      var info = lobbyPlayerInfo(id);
      var chip = document.createElement("span");
      chip.className = "lobby-chip" + (info.me ? " me" : "");
      chip.innerHTML = '<span class="chip-chick" aria-hidden="true">' +
        chickSVG(info.color, info.accs, false, 2) + "</span>";
      var label = document.createElement("span");
      label.textContent = info.name + (info.me ? " (tú)" : "");
      chip.appendChild(label);
      wrap.appendChild(chip);
    });
    for (var i = lobby.players.length; i < max; i++) {
      var wait = document.createElement("span");
      wait.className = "lobby-chip waiting";
      wait.textContent = (game === "race" || game === "hide")
        ? "🐣 hueco libre" : "🐣 esperando rival…";
      wrap.appendChild(wait);
    }
  });
  if (typeof syncRaceLobbyButtons === "function") syncRaceLobbyButtons();
  if (typeof syncMemoryLobbyButtons === "function") syncMemoryLobbyButtons();
  if (typeof syncDanceLobbyButtons === "function") syncDanceLobbyButtons();
  if (typeof syncHideLobbyButtons === "function" && hide.mode === "lobby")
    syncHideLobbyButtons();
}
/* Si la conexión va o viene mientras esperas, la sala lo cuenta */
setInterval(function () {
  if (lobby && lobbyIsWaiting(lobby.game)) renderLobby();
}, 3000);


"use strict";
/* Pio Island · movimiento, acciones, sentarse, frases y tarjeta de jugador
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Movimiento ---------- */
/* La orilla de la Playa baja en diagonal, igual que en el
   dibujo: arriba deja más arena que abajo. A la derecha de
   esta línea hay agua baja y se camina por ella hasta el
   límite del mapa, con onditas en las patitas. */
function playaShoreX(y) {
  var v = clamp((y - ZONES.playa.minY) / (94 - ZONES.playa.minY), 0, 1);
  return 80 - 8 * v;
}
/* Cuánto te has metido en el agua: 0 en la arena, 1 al fondo
   de la orilla caminable */
function wadeAmount(a) {
  if (a.zone !== "playa") return 0;
  return clamp((a.x - playaShoreX(a.y)) / 13, 0, 1);
}
function clampToZone(a) {
  var z = ZONES[a.zone];
  a.x = clamp(a.x, 5, 95);
  a.y = clamp(a.y, z.minY, 94);
  a.tx = clamp(a.tx, 5, 95);
  a.ty = clamp(a.ty, z.minY, 94);
}
function pushOutOfObstacles(a, zoneId) {
  /* Con el editor, cada obstáculo está donde está su objeto */
  var obstacles = typeof sceneObstaclesFor === "function"
    ? sceneObstaclesFor(zoneId) : ZONES[zoneId].obstacles;
  obstacles.forEach(function (o) {
    var dx = (a.tx - o.x) / o.rx, dy = (a.ty - o.y) / o.ry;
    var d = dx * dx + dy * dy;
    if (d < 1) {
      if (d < 0.0001) { a.ty = o.y + o.ry + 2; return; }
      var sc = 1.05 / Math.sqrt(d);
      a.tx = o.x + (a.tx - o.x) * sc;
      a.ty = o.y + (a.ty - o.y) * sc;
    }
  });
}
/* Rumbo que rodea los obstáculos (farolas, árboles, fuente,
   mesas…): si uno está delante, el rumbo se curva por el lado
   que lleva al destino antes de chocar, en todas las salas.
   El obstáculo que contiene el destino (un asiento, una
   puerta) no estorba: ahí es donde quieres llegar. */
function avoidDir(a, ux, uy) {
  var span = zoneSpan(a.zone), ax = ux, ay = uy, infl = 0;
  var obstacles = typeof sceneObstaclesFor === "function"
    ? sceneObstaclesFor(a.zone) : ZONES[a.zone].obstacles;
  obstacles.forEach(function (o) {
    var tdx = (a.tx - o.x) / (o.rx * 1.18),
        tdy = (a.ty - o.y) / (o.ry * 1.18);
    if (tdx * tdx + tdy * tdy < 1) return;
    var cx = (o.x - a.x) / 90, cy = (o.y - a.y) / span;
    var ru = o.rx / 90, rv = o.ry / span;
    var nd = Math.hypot(cx / ru, cy / rv);
    if (nd > 2.15 || nd < 0.001) return;
    var ahead = cx * ux + cy * uy;
    if (ahead < -0.015) return;
    var k = clamp((2.15 - nd) / 1.15, 0, 1);
    k = k * k * (3 - 2 * k);
    if (k > infl) infl = k;
    var cl = Math.hypot(cx, cy) || 1, rxu = cx / cl, ryu = cy / cl;
    var txv = -ryu, tyv = rxu;
    var tDot = txv * ux + tyv * uy;
    if (tDot < -0.35) { txv = -txv; tyv = -tyv; }
    else if (Math.abs(tDot) <= 0.35) {
      if (!a._avoidSide) a._avoidSide = 1;
      if ((ux * tyv - uy * txv) * a._avoidSide < 0) {
        txv = -txv; tyv = -tyv;
      }
    }
    ax += txv * k * 1.25 - rxu * k * (nd < 1.3 ? 0.5 : 0.18);
    ay += tyv * k * 1.25 - ryu * k * (nd < 1.3 ? 0.5 : 0.18);
  });
  var al = Math.hypot(ax, ay);
  if (al < 0.001) return [ux, uy, infl];
  return [ax / al, ay / al, infl];
}
function stepToward(a, dt, speed) {
  var dx = a.tx - a.x, dy = a.ty - a.y;
  /* Se camina en coordenadas normalizadas (u,v) para que la
     velocidad se vea igual en todas direcciones. La velocidad
     es un VECTOR que persigue a la deseada con aceleración
     limitada: arranca suave, frena sin brusquedad al llegar y,
     si cambias de destino a mitad de camino, el pollito curva
     hacia el nuevo rumbo en vez de girar de golpe a toda
     velocidad. */
  var span = zoneSpan(a.zone);
  var du = dx / 90, dv = dy / span;
  var distUV = Math.hypot(du, dv);
  if (a._mvx === undefined) { a._mvx = 0; a._mvy = 0; }
  /* Si algo externo lo paró en seco (sentarse, puerta, cambio
     de sala pone vel a 0), la velocidad guardada no resucita */
  if (!a.vel && (a._mvx || a._mvy)) { a._mvx = 0; a._mvy = 0; }
  if (distUV < 0.012) {
    a.x = a.tx; a.y = a.ty; a.vel = 0; a._mvx = 0; a._mvy = 0;
    a.walking = false;
    return;
  }
  a.walking = true;
  var maxV = speed * 0.014, accel = maxV * 3.1;
  /* Velocidad deseada: a tope lejos, frenando según la curva
     de parada al acercarse al destino */
  var desired = Math.min(maxV, Math.sqrt(2 * accel * 0.82 * distUV));
  /* Rodear lo que haya delante en vez de empujar contra ello.
     Y si aun así se queda trabado un instante (una esquina,
     dos objetos juntos), da un rodeo corto de lado y sigue:
     nunca se queda pegado a una farola o un árbol. */
  var ux = du / distUV, uy = dv / distUV;
  var av = avoidDir(a, ux, uy);
  ux = av[0]; uy = av[1];
  if (av[2] > 0.3 && distUV > 0.045)
    desired = Math.max(desired, maxV * 0.52);
  var nowMs = performance.now();
  if (a._lastTx === undefined ||
      Math.hypot((a.tx - a._lastTx) / 90, (a.ty - a._lastTy) / span) > 0.07) {
    a._stuckT = nowMs; a._stuckX = a.x; a._stuckY = a.y;
  }
  a._lastTx = a.tx; a._lastTy = a.ty;
  if (distUV > 0.06 && !(a.seatTarget && distUV < 0.14)) {
    if (!a._stuckT) { a._stuckT = nowMs; a._stuckX = a.x; a._stuckY = a.y; }
    else if (nowMs - a._stuckT > 750) {
      var movedUV = Math.hypot((a.x - a._stuckX) / 90,
        (a.y - a._stuckY) / span);
      if (movedUV < 0.02) {
        a._avoidSign = a._avoidSide || 1;
        a._avoidUntil = nowMs + 850;
      }
      a._stuckT = nowMs; a._stuckX = a.x; a._stuckY = a.y;
    }
  } else { a._stuckT = nowMs; a._stuckX = a.x; a._stuckY = a.y; }
  if (a._avoidUntil && nowMs < a._avoidUntil && distUV > 0.05) {
    var sg = a._avoidSign || 1;
    var px2 = -uy * sg, py2 = ux * sg;
    var pl = Math.hypot(px2 + ux * 0.3, py2 + uy * 0.3) || 1;
    ux = (px2 + ux * 0.3) / pl; uy = (py2 + uy * 0.3) / pl;
    desired = Math.max(desired, maxV * 0.62);
  }
  var desX = ux * desired, desY = uy * desired;
  var dvx = desX - a._mvx, dvy = desY - a._mvy;
  var dvLen = Math.hypot(dvx, dvy), dvMax = accel * dt;
  if (dvLen > dvMax) { dvx = dvx / dvLen * dvMax; dvy = dvy / dvLen * dvMax; }
  a._mvx += dvx; a._mvy += dvy;
  a.vel = Math.hypot(a._mvx, a._mvy);
  if (a.vel > 0.001) { a._du = a._mvx / a.vel; a._dv = a._mvy / a.vel; }
  /* Mirando hacia donde se mueve de verdad: subir = de
     espaldas, bajar = de frente, con un poco de histéresis
     para no parpadear entre frente y espalda en diagonal */
  if (a._mvy < -0.028) a.dir = "back";
  else if (a._mvy > 0.028) a.dir = "front";
  if (a._mvx > 0.03) a.facing = 1;
  else if (a._mvx < -0.03) a.facing = -1;
  a.x += a._mvx * 90 * dt;
  a.y += a._mvy * span * dt;
  /* Rodear obstáculos (fuente, barra, mesas, estanque) en vez de
     atravesarlos, donde estén tras el editor. Yendo a sentarte
     en un mueble, su obstáculo no te empuja: el asiento está
     justo dentro de él. */
  (typeof sceneObstaclesFor === "function"
    ? sceneObstaclesFor(a.zone) : ZONES[a.zone].obstacles)
    .forEach(function (o) {
    /* El obstáculo del destino (asiento o puerta) no empuja */
    var tdx2 = (a.tx - o.x) / (o.rx * 1.18),
        tdy2 = (a.ty - o.y) / (o.ry * 1.18);
    if (tdx2 * tdx2 + tdy2 * tdy2 < 1) return;
    var ox = (a.x - o.x) / o.rx, oy = (a.y - o.y) / o.ry;
    var d = ox * ox + oy * oy;
    if (d < 1 && d > 0.0001) {
      var sc = 1.02 / Math.sqrt(d);
      a.x = o.x + (a.x - o.x) * sc;
      a.y = o.y + (a.y - o.y) * sc;
      /* Deslizarse por el borde en vez de quedarse empujando
         de frente contra la fuente: fuera la velocidad que
         entra en el obstáculo y un empujón tangencial para
         rodearlo por el lado que lleva a tu destino (de
         frente del todo, por delante, que se ve mejor). */
      var ru = o.rx / 90, rv = o.ry / span;
      var nx = ((a.x - o.x) / 90) / (ru * ru);
      var ny = ((a.y - o.y) / span) / (rv * rv);
      var nl = Math.hypot(nx, ny) || 1;
      nx /= nl; ny /= nl;
      var vn = a._mvx * nx + a._mvy * ny;
      if (vn < 0) { a._mvx -= vn * nx; a._mvy -= vn * ny; }
      var txv = -ny, tyv = nx;
      var tDot = txv * (du / distUV) + tyv * (dv / distUV);
      if (tDot < -0.35) { txv = -txv; tyv = -tyv; }
      else if (Math.abs(tDot) <= 0.35) {
        if (!a._avoidSide) a._avoidSide = 1;
        if (((du / distUV) * tyv - (dv / distUV) * txv) *
            a._avoidSide < 0) { txv = -txv; tyv = -tyv; }
      }
      var vt = a._mvx * txv + a._mvy * tyv;
      var wantVt = maxV * 0.42;
      if (vt < wantVt) {
        var push = (wantVt - vt) * Math.min(1, dt * 9);
        a._mvx += txv * push; a._mvy += tyv * push;
      }
      a.vel = Math.hypot(a._mvx, a._mvy);
    }
  });
  clampToZone(a);
}

/* ---------- Acciones / emociones ---------- */
var ACTION_MS = { wave: 1700, dance: 3200, laugh: 1800, heart: 1200, confetti: 1200,
  drink: 3600,
  petspin: 900, petjump: 850, petpaw: 950, petroll: 1050 };
/* Menú de la Cafetería: precios pequeños, como en la pizarra */
var CAFE_MENU = [
  { id: "cafe", name: "Café con leche", desc: "Calentito, con espumita", price: 3, emo: "☕", phrase: "☕ ¡Qué rico este café!" },
  { id: "chocolate", name: "Chocolate", desc: "Con nata y una pizca de canela", price: 4, emo: "🍫", phrase: "🍫 ¡Chocolate calentito!" },
  { id: "muffin", name: "Muffin de maíz", desc: "Recién horneado, de la casa", price: 5, emo: "🧁", phrase: "🧁 ¡Mmm, muffin de maíz!" },
  { id: "tarta", name: "Tarta de nieve", desc: "Blanquita y dulce como la isla", price: 6, emo: "🍰", phrase: "🍰 ¡Tarta de nieve, mi favorita!" }
];
function cafeItemById(id) {
  for (var i = 0; i < CAFE_MENU.length; i++) if (CAFE_MENU[i].id === id) return CAFE_MENU[i];
  return null;
}
function doAction(a, action, broadcast, data) {
  var now = performance.now();
  data = data || {};
  if (broadcast && a.kind === "me") {
    if (action === "wave") sfx("hello");
    else if (action === "dance") sfx("dance");
    else if (action === "laugh") sfx("laugh");
    else if (action === "heart") sfx("heart");
    else if (action === "confetti" || action === "corn") sfx("confetti");
    else if (action === "sit") sfx("sit");
    else if (action === "drink") sfx("sparkle");
  }
  if (action === "sit") {
    a.sitting = !a.sitting;
    a.seatTarget = null; a.seatKey = null;
    /* Al sentarse en el suelo se gira y se ve de frente,
       siempre, aunque estuviera de espaldas */
    if (a.sitting) { a.tx = a.x; a.ty = a.y; a.vel = 0; a.seatLift = 0; a._route = null; a.dir = "front"; }
    else a.seatLift = 0;
    if (a.kind === "me") updateSitButton();
  } else if (action === "drink") {
    /* Tomarse algo no te levanta: si estás sentado en una silla
       o un sofá, lo disfrutas ahí mismo. */
    var item = cafeItemById(data.drink) || CAFE_MENU[0];
    a.drinkItem = item.id;
    a.drinkUntil = now + ACTION_MS.drink;
    if (a.drinkEl) a.drinkEl.textContent = item.emo;
    if (a.el) a.el.classList.add("drinking");
    showBubble(a, item.phrase, 3000);
    spawnParticles(a, "💛", 4);
    a.actionUntil = now + ACTION_MS.drink;
  } else if (isMutedActor(a)) {
    a.sitting = false; a.seatLift = 0; a.seatTarget = null; a.seatKey = null;
  } else {
    a.sitting = false; a.seatLift = 0; a.seatTarget = null; a.seatKey = null;
    if (a.kind === "me") updateSitButton();
    a.el.classList.remove("waving", "dancing", "laughing");
    void a.el.offsetWidth;
    if (action === "wave") { a.el.classList.add("waving"); showBubble(a, "👋 ¡Hola!", 1800); }
    if (action === "dance") { a.el.classList.add("dancing"); showBubble(a, "🎵 ¡A bailar!", 2200); }
    if (action === "laugh") { a.el.classList.add("laughing"); showBubble(a, "😂 ¡Ja, ja, ja!", 2000); }
    if (action === "heart") { spawnParticles(a, "💛", 6); }
    if (action.indexOf("pet") === 0) {
      /* Truco de mascota: lo hace su perrito o gato, no el pollito */
      animatePetTrick(a, action.slice(3));
      if (a.petState) spawnParticles(a.petState, "💛", 5);
    }
    if (action === "confetti" || action === "corn") {
      /* Confeti gratis: no gasta maíces 🌽. "corn" es la acción
         antigua de lanzar maíz, de clientes sin actualizar. */
      spawnParticles(a, "🎉", 5);
      spawnParticles(a, "✨", 4);
    }
    a.actionUntil = now + (ACTION_MS[action] || 1500);
  }
  if (broadcast && a.kind === "me" && canSendAction()) {
    netSend({ t: "action", action: action, sitting: a.sitting, dir: a.dir,
      seatLift: a.sitting ? Math.round((a.seatLift || 0) * 100) / 100 : 0,
      seatKey: a.sitting ? (a.seatKey || "") : "",
      drink: action === "drink" ? a.drinkItem : undefined });
    /* Sellos y misión: solo cuentan tus acciones, no las de los bots.
       Los trucos de mascota cuentan en «Mi mascota», no aquí. */
    if (action === "sit") {
      if (a.sitting) stampEvent("sit", { zone: me.zone });
    } else if (action !== "drink" && action.indexOf("pet") !== 0) {
      stampEvent(action === "corn" ? "confetti" : action, { zone: me.zone });
    }
    if (action === "drink") botReact("phrase", "¡Qué rico! ☕");
    else if (action !== "sit" && action.indexOf("pet") !== 0) botReact(action);
  }
}
function updateSitButton() {
  var btn = document.querySelector('[data-action="sit"]');
  btn.classList.toggle("on", me.sitting);
  btn.childNodes[1].textContent = me.sitting ? "Levantarse" : "Sentarse";
}
/* ---------- Sentarse en sillas, sofás y bancos ----------
   Tocar un mueble con asiento te lleva caminando hasta un sitio
   libre y te sienta encima, a la altura del mueble. Tocar el
   suelo te levanta y caminas hasta ahí, como siempre. */
/* Sitios de un mueble con asiento, ya transformados como se
   dibuja: place trae el ancla en pantalla (base central) y el
   retoque del editor (desplazamiento en píxeles, tamaño, giro
   y volteo). El sitio para tocar, el punto al que camina el
   pollito y la altura a la que se sienta salen del mueble
   movido, no del de fábrica: si el banco se va a otra esquina
   o crece, sentarse reacciona allí y a esa altura. */
function seatSpotsOf(u, v, html, furn, item, place) {
  var size = furnitureSize(furn, v, html, item);
  if (!size.spec.seat) return [];
  place = place || {};
  var base = roomPoint(u, v);
  var elevPx = 0;
  if (me.zone === "nido" && nestLuxuryId()) {
    elevPx = nestElevPx(nestElevationUV(u, v), v);
    base.y -= elevPx;
  }
  var anchorX = typeof place.anchorX === "number" ? place.anchorX : base.x;
  var anchorY = typeof place.anchorY === "number" ? place.anchorY : base.y;
  var movedX = anchorX + (place.dxPx || 0);
  var movedY = anchorY + (place.dyPx || 0);
  var scale = place.s || 1;
  var flip = place.flip ? -1 : 1;
  var rad = (place.rot || 0) * Math.PI / 180;
  var cos = Math.cos(rad), sin = Math.sin(rad);
  function xform(lx, ly) {
    var tx = lx * flip * scale, ty = ly * scale;
    return { x: movedX + tx * cos - ty * sin,
      y: movedY + tx * sin + ty * cos };
  }
  /* Caja tocable: el rectángulo del mueble ya movido, girado
     y escalado (su envolvente), no el de su sitio original. */
  var corners = [[-size.width / 2, -size.height],
    [size.width / 2, -size.height], [size.width / 2, 0],
    [-size.width / 2, 0]].map(function (c) { return xform(c[0], c[1]); });
  var rx0 = Math.min.apply(null, corners.map(function (c) { return c.x; }));
  var rx1 = Math.max.apply(null, corners.map(function (c) { return c.x; }));
  var ry0 = Math.min.apply(null, corners.map(function (c) { return c.y; }));
  var ry1 = Math.max.apply(null, corners.map(function (c) { return c.y; }));
  var z = ZONES[me.zone];
  return size.spec.seat.spots.map(function (sp, i) {
    var sv = clamp(v + (sp.dy || 0), 0, 1);
    var localY = roomPoint(u, sv).y - elevPx - base.y;
    var pt = xform(sp.dx * roomGeom.chickW * size.depth, localY);
    /* Del píxel del asiento a coordenadas del pollito con la
       misma proyección del suelo; en el palacio se deshace la
       altura de la planta, que el dibujo ya suma al pintar. */
    var inv = roomInverse(pt.x, pt.y + elevPx);
    var x = clamp(inv.x, 5, 95);
    var y = clamp(inv.y, z.minY, 94);
    /* La altura del asiento crece con el mueble; si además se
       movió hacia el fondo o hacia delante, se compensa el
       tamaño que tendrá el pollito en su nueva fila para que
       las patitas apoyen justo sobre el asiento dibujado. */
    var actorScale = 0.72 + 0.46 *
      clamp((y - z.minY) / (94 - z.minY), 0, 1);
    return {
      key: place.key ? place.key + ":" + i : "",
      zone: me.zone, x: x, y: y,
      lift: clamp(sp.lift * scale * size.depth / actorScale, 0, 1.25),
      px: pt.x, py: pt.y, rx0: rx0, rx1: rx1, ry0: ry0, ry1: ry1
    };
  });
}
/* Retoque del editor como lo aplica el dibujo de un mueble:
   desplazamiento en fracción de sala, tamaño, giro y volteo
   alrededor de su base. */
function seatPlaceOf(key, anchor) {
  var t = typeof sceneTransformFor === "function"
    ? sceneTransformFor(me.zone, key) : null;
  return {
    key: key, anchorX: anchor.x, anchorY: anchor.y,
    dxPx: t ? t.dx * roomGeom.w : 0,
    dyPx: t ? t.dy * roomGeom.h : 0,
    s: t ? t.s : 1, rot: t ? t.rot : 0,
    flip: !!(t && t.flip)
  };
}
function allSeatSpots() {
  var out = [];
  if (!roomGeom) return out;
  /* Los muebles añadidos con el editor también se sientan */
  if (typeof sceneEditorSeatSpots === "function")
    out = out.concat(sceneEditorSeatSpots());
  if (me.zone === "nido") {
    currentNestData().placed.forEach(function (pl, idx) {
      var item = nestItem(pl.id);
      if (!item || item.wall || item.flat) return;
      var key = "nest:" + idx + ":" + item.id;
      if (typeof sceneHidden === "function" &&
          sceneHidden("nido", key)) return;
      if (!item._seatHtml) item._seatHtml = item.svg();
      var p = nestItemPoint(item, pl);
      var w = furnitureSize(null, pl.v, item._seatHtml, item).width;
      p.x = clampFloorX(p.x, pl.v, w);
      out = out.concat(seatSpotsOf(pl.u, pl.v, item._seatHtml,
        null, item, seatPlaceOf(key, p)));
    });
  } else {
    (FURNITURE_BY_ZONE[me.zone] || []).forEach(function (f, idx) {
      var key = sceneFurnitureKey(idx, f);
      if (typeof sceneHidden === "function" &&
          sceneHidden(me.zone, key)) return;
      if (!f._html) f._html = f.svg();
      var p = roomPoint(f.u, f.v);
      var w = furnitureSize(f, f.v, f._html).width;
      p.x = clampFloorX(p.x, f.v, w);
      out = out.concat(seatSpotsOf(f.u, f.v, f._html, f, null,
        seatPlaceOf(key, p)));
    });
  }
  return out;
}
function seatSpotByKey(key) {
  if (!key) return null;
  var found = null;
  allSeatSpots().forEach(function (spot) {
    if (spot.key === key) found = spot;
  });
  return found;
}
function seatOccupied(spot, except) {
  var who = except || me;
  return Object.keys(actors).some(function (id) {
    var a = actors[id];
    if (a === who || a.zone !== me.zone) return false;
    if (me.zone === "nido" && a.kind !== "bot" &&
        (a.nestHost || a.id) !== (nestHostId || myId)) return false;
    /* Sentado encima o ya caminando hacia ese sitio: ocupado */
    if (spot.key && a.seatTarget && a.seatTarget.key === spot.key)
      return true;
    if (spot.key && a.sitting && a.seatKey === spot.key) return true;
    return a.sitting &&
      Math.abs(a.x - spot.x) < 3.4 && Math.abs(a.y - spot.y) < 2.4;
  });
}
function findSeatAt(tapX, tapY) {
  var best = null, bestScore = 1e9;
  allSeatSpots().forEach(function (spot) {
    var pad = 10;
    if (tapX < spot.rx0 - pad || tapX > spot.rx1 + pad ||
        tapY < spot.ry0 - pad || tapY > spot.ry1 + pad) return;
    var score = Math.hypot(tapX - spot.px, tapY - spot.py) +
      (seatOccupied(spot) ? 10000 : 0);
    if (score < bestScore) { bestScore = score; best = spot; }
  });
  return best;
}
/* Si el mueble se mueve con alguien sentado (o de camino),
   el pollito va con su asiento: tú, los bots y los demás.
   Si el asiento desaparece (eliminado), tú y los bots os
   levantáis y el de otro pollito se sienta en el suelo. */
function syncSeatedActorsToSeats() {
  if (!roomGeom || typeof actors === "undefined") return;
  var spots = {};
  allSeatSpots().forEach(function (spot) {
    if (spot.key) spots[spot.key] = spot;
  });
  Object.keys(actors).forEach(function (id) {
    var a = actors[id];
    if (a.zone !== me.zone) return;
    if (a.seatTarget && a.seatTarget.key &&
        a.seatTarget.zone === me.zone) {
      var target = spots[a.seatTarget.key];
      if (target) {
        a.seatTarget.x = target.x;
        a.seatTarget.y = target.y;
        a.seatTarget.lift = target.lift;
        a.tx = target.x; a.ty = target.y;
      } else if (a.kind !== "remote") {
        a.seatTarget = null;
        a.tx = a.x; a.ty = a.y;
      }
    }
    if (!a.sitting || !a.seatKey) return;
    var spot = spots[a.seatKey];
    if (spot) {
      a.x = spot.x; a.y = spot.y; a.tx = spot.x; a.ty = spot.y;
      a.seatLift = spot.lift;
      a.dir = "front";
      a.walking = false; a.vel = 0;
    } else if (a.kind === "remote") {
      a.seatLift = 0;
    } else {
      a.sitting = false; a.seatLift = 0; a.seatKey = null;
      if (a.kind === "me") updateSitButton();
    }
  });
}
function goSit(spot, thenDrink) {
  me.sitting = false; me.seatLift = 0; me.seatKey = null;
  me.drinkTarget = null;
  doorWalk = null;
  pathExit = null;
  /* Aunque toques el asiento estando de espaldas, al llegar
     te giras y te sientas de frente, siempre */
  me.seatTarget = { x: spot.x, y: spot.y, lift: spot.lift,
    key: spot.key || "", zone: me.zone, at: performance.now(),
    thenDrink: thenDrink || null, dir: "front", facing: me.facing };
  me.tx = spot.x; me.ty = spot.y;
  clampToZone(me);
  if (me.zone === "nido") setMeTarget(me.tx, me.ty);
  updateSitButton();
  showDestMarker();
}
function arriveSeat() {
  var t = me.seatTarget;
  if (!t) return;
  me.seatTarget = null;
  me.x = t.x; me.y = t.y; me.tx = t.x; me.ty = t.y;
  me.vel = 0; me.walking = false;
  me.sitting = true; me.seatLift = t.lift;
  me.seatKey = t.key || null;
  me.dir = "front"; /* en muebles también, siempre de frente */
  if (t.facing) me.facing = t.facing;
  updateSitButton();
  sfx("sit");
  stampEvent("sit", { zone: me.zone });
  if (canSendAction()) netSend({ t: "action", action: "sit", sitting: true, dir: me.dir,
    seatLift: Math.round(t.lift * 100) / 100, seatKey: me.seatKey || "" });
  lastPosSent = 0; netSendPos(performance.now());
  if (t.thenDrink) startCafeDrink(t.thenDrink);
}
function standUp() {
  me.sitting = false; me.seatLift = 0;
  me.seatTarget = null; me.seatKey = null;
  updateSitButton();
}

/* ---------- Cafetería: pedir y tomarse algo del menú ---------- */
var cafeOrdering = false, pendingCafeItem = null, cafeOrderAt = 0;
function renderCafeMenu() {
  $("#cafeMaiz").textContent = maizTotal;
  var grid = $("#cafeMenuGrid");
  grid.innerHTML = "";
  CAFE_MENU.forEach(function (item) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cafe-item";
    btn.disabled = cafeOrdering || maizTotal < item.price;
    btn.setAttribute("aria-label", "Pedir " + item.name + " por " + item.price + " maíces");
    btn.innerHTML = '<span class="cafe-emo" aria-hidden="true">' + item.emo + "</span>" +
      "<b>" + item.name + "</b><small>" + item.desc + "</small>" +
      '<span class="cafe-price">' + item.price + " " + MAIZ_SYMBOL + "</span>";
    btn.addEventListener("click", function () { orderCafeItem(item.id); });
    grid.appendChild(btn);
  });
  $("#cafeMenuMsg").textContent = cafeOrdering
    ? "Tu pedido ya viene de camino… ☕"
    : maizTotal < CAFE_MENU[0].price
      ? "Te faltan maíces: gana unos jugando y vuelve 🌽"
      : "";
}
function openCafeMenu() {
  if (me.zone !== "cafe") return;
  renderCafeMenu();
  $("#cafeMenu").classList.add("show");
  var first = $("#cafeMenuGrid .cafe-item:not(:disabled)") || $("#closeCafeMenu");
  first.focus();
}
function closeCafeMenu() {
  $("#cafeMenu").classList.remove("show");
}
function orderCafeItem(id) {
  /* Una sola vez: ni doble toque ni dos pedidos a la vez pueden
     descontar dos veces ni dejar el saldo en negativo. */
  if (cafeOrdering || me.zone !== "cafe") return;
  var item = cafeItemById(id);
  if (!item) return;
  if (maizTotal < item.price) {
    $("#cafeMenuMsg").textContent = "No te llegan los maíces para eso 🌽";
    sfx("pop");
    return;
  }
  cafeOrdering = true;
  cafeOrderAt = performance.now();
  maizTotal -= item.price;
  saveMaiz();
  updateCounters();
  closeCafeMenu();
  pendingCafeItem = item;
  sfx("buy");
  showBubble(me, item.emo + " ¡Marchando!", 2200);
  if (me.sitting && (me.seatLift || 0) > 0.02) {
    startCafeDrink(item);
    return;
  }
  /* A la silla o sofá libre más cercano, a tomárselo sentado */
  var spots = allSeatSpots().filter(function (sp) { return !seatOccupied(sp); })
    .sort(function (a, b) {
      return Math.hypot(a.x - me.x, (a.y - me.y) * 2) -
        Math.hypot(b.x - me.x, (b.y - me.y) * 2);
    });
  if (spots.length) { goSit(spots[0], item); return; }
  /* Todo ocupado: te lo tomas de pie junto al mostrador,
     donde esté el mostrador tras el editor */
  var counterPt = typeof sceneInteractPoint === "function"
    ? sceneInteractPoint("cafeCounterBtn", 73.4, 75)
    : { x: 73.4, y: 75 };
  me.sitting = false; me.seatLift = 0; me.seatTarget = null;
  me.drinkTarget = { x: counterPt.x, y: counterPt.y, item: item,
    at: performance.now() };
  me.tx = counterPt.x; me.ty = counterPt.y;
  clampToZone(me);
  updateSitButton();
  showDestMarker();
}
function startCafeDrink(item) {
  pendingCafeItem = null;
  cafeOrdering = false;
  me.drinkTarget = null;
  doAction(me, "drink", true, { drink: item.id });
  stampEvent("cafeDrink", { zone: me.zone });
}
$("#cafeMenuBtn").addEventListener("click", openCafeMenu);
$("#cafeCounterBtn").addEventListener("click", openCafeMenu);
$("#closeCafeMenu").addEventListener("click", closeCafeMenu);
$("#cafeMenu").addEventListener("click", function (e) {
  if (e.target === this) closeCafeMenu();
});

function actorScreenPos(a) {
  var r = stageEl.getBoundingClientRect();
  if (roomGeom) {
    var p = roomProject(a.x, a.y);
    return { px: p.x, py: p.y, w: r.width, h: r.height };
  }
  return { px: a.x / 100 * r.width, py: a.y / 100 * r.height, w: r.width, h: r.height };
}
function spawnParticles(a, emoji, n) {
  if (isMutedActor(a)) return;
  if (!animationsOn) { showBubble(a, emoji, 1600); return; }
  /* En el móvil, menos partículas y techo más bajo */
  if (particlesEl.children.length > (perfMobile() ? 80 : 140)) return;
  n = Math.max(1, Math.round(n * perfParticleScale()));
  var p = actorScreenPos(a);
  for (var i = 0; i < n; i++) {
    (function (i) {
      var s = document.createElement("span");
      s.className = "particle"; s.textContent = emoji;
      s.style.left = (p.px + rand(-26, 26)) + "px";
      s.style.top = (p.py - (roomGeom ? roomGeom.chickW * 0.95 : 70)) + "px";
      particlesEl.appendChild(s);
      s.animate([
        { transform: "translate(-50%,-50%) scale(.6)", opacity: 1 },
        { transform: "translate(-50%,-260%) scale(1.25) rotate(" + rand(-24, 24) + "deg)", opacity: 0 }
      ], { duration: rand(1100, 1700), delay: i * 110, easing: "ease-out" }).onfinish = function () { s.remove(); };
    })(i);
  }
}
/* ---------- Bots reactivos: el barrio responde ---------- */
var lastBotReactAt = 0;
function botReact(kind, replyText, forceBot) {
  if (!entered || (forceBot && isMutedActor(forceBot))) return;
  var now = performance.now();
  if (!forceBot && now - lastBotReactAt < 6000) return;
  var bot = forceBot || null;
  if (!bot) {
    var cands = Object.keys(actors).map(function (id) { return actors[id]; })
      .filter(function (a) {
        return a.kind === "bot" && !a.muse && !isMutedActor(a) && a.zone === me.zone && now > (a.reactUntil || 0) &&
          Math.hypot((a.x - me.x) / 90, (a.y - me.y) / zoneSpan(me.zone)) < 0.52;
      })
      .sort(function (a, b) {
        return Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y);
      });
    bot = cands[0] || null;
  }
  if (!bot || bot.zone !== me.zone) return;
  if (!forceBot && Math.random() > 0.82) { lastBotReactAt = now - 2500; return; }
  lastBotReactAt = now;
  bot.reactUntil = now + 14000;
  setTimeout(function () {
    if (!entered || bot.zone !== me.zone) return;
    bot.sitting = false; bot.seatLift = 0; bot.seatKey = null; bot.seatTarget = null;
    bot.facing = me.x >= bot.x ? 1 : -1;
    bot.dir = me.y >= bot.y - 1 ? "front" : "back";
    bot.nextThink = performance.now() + 8000;
    var r = Math.random();
    if (kind === "heart" || kind === "confetti") {
      doAction(bot, kind, false);
      showBubble(bot, replyText || (kind === "heart" ? "💛" : "🎉 ¡Gracias!"), 2000);
    } else if (kind === "dance" || r < 0.18) {
      doAction(bot, "dance", false);
      if (replyText) showBubble(bot, replyText, 2400);
    } else if (r < 0.45) {
      /* Se acerca un poco a saludar */
      var ang = rand(0, Math.PI * 2);
      bot.tx = clamp(me.x + Math.cos(ang) * 12, 5, 95);
      bot.ty = clamp(me.y + Math.sin(ang) * zoneSpan(me.zone) * 0.17, ZONES[me.zone].minY, 94);
      pushOutOfObstacles(bot, bot.zone); clampToZone(bot);
      setTimeout(function () {
        if (!entered || bot.zone !== me.zone) return;
        bot.facing = me.x >= bot.x ? 1 : -1;
        bot.dir = me.y >= bot.y - 1 ? "front" : "back";
        doAction(bot, "wave", false);
        if (replyText) showBubble(bot, replyText, 2600);
      }, 1500);
    } else {
      doAction(bot, "wave", false);
      if (replyText) showBubble(bot, replyText, 2600);
    }
  }, rand(450, 1050));
}

/* Objetos que reaccionan al tocarlos: la campana suena, el
   muneco saluda, los pinos y el arbol sueltan nieve */
function spawnParticlesAt(x, y, emoji, n) {
  if (!animationsOn ||
      particlesEl.children.length > (perfMobile() ? 80 : 140)) return;
  n = Math.max(1, Math.round(n * perfParticleScale()));
  for (var i = 0; i < n; i++) {
    (function (i) {
      var sp = document.createElement("span");
      sp.className = "particle"; sp.textContent = emoji;
      sp.style.left = (x + rand(-30, 30)) + "px";
      sp.style.top = (y + rand(-8, 14)) + "px";
      particlesEl.appendChild(sp);
      sp.animate([
        { transform: "translate(-50%,-50%) scale(.6)", opacity: 1 },
        { transform: "translate(-50%,160%) scale(1.1) rotate(" + rand(-20, 20) + "deg)", opacity: 0 }
      ], { duration: rand(900, 1400), delay: i * 90, easing: "ease-in" })
        .onfinish = function () { sp.remove(); };
    })(i);
  }
}
var lastReactAt = 0;
function reactiveAt(tapX, tapY) {
  if (!roomGeom || decorateMode) return false;
  var kinds = { furnBell: "bell", furnSnowman: "snowman",
    furnPine: "tree", furnBigXmasTree: "tree", furnLamp: "lamp",
    furnSandcastle: "castle" };
  /* Los añadidos con el editor reaccionan como los de la sala */
  var addedKinds = { muneco: "snowman", pino: "tree",
    farola: "lamp", castillo: "castle", navidad: "tree" };
  var stage = document.getElementById("stage");
  var sr = stage ? stage.getBoundingClientRect() : { left: 0, top: 0 };
  var els = document.querySelectorAll(
    "#actors .furniture[data-furn], #actors .scene-obj");
  for (var i = els.length - 1; i >= 0; i--) {
    var el = els[i], kind = kinds[el.dataset.furn];
    if (!kind && el.classList.contains("scene-obj") &&
        typeof sceneZoneData === "function") {
      var zoneData = sceneZoneData(me.zone);
      var added = zoneData && zoneData.objects.filter(function (o) {
        return o.id === el.dataset.sceneObj;
      })[0];
      if (added) kind = addedKinds[added.kind];
    }
    if (!kind) continue;
    /* Su caja tal como se dibuja tras el editor: movido,
       girado o escalado, se toca donde se ve */
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    var rx0 = r.left - sr.left, ry0 = r.top - sr.top;
    if (tapX < rx0 || tapX > rx0 + r.width ||
        tapY < ry0 || tapY > ry0 + r.height + 6) continue;
    var cx = rx0 + r.width / 2;
    var now = performance.now();
    if (now - lastReactAt < 700) return true;
    lastReactAt = now;
    el.classList.remove("react-shake", "react-wave", "react-ring");
    void el.offsetWidth;
    if (kind === "bell") {
      el.classList.add("react-ring");
      sfx("chime");
      spawnParticlesAt(cx, ry0 + r.height * 0.28, "🎵", 4);
      showBubble(me, "🔔 ¡Din, don!", 1800);
    } else if (kind === "snowman") {
      el.classList.add("react-wave");
      sfx("hello");
      spawnParticlesAt(cx, ry0 + r.height * 0.2, "👋", 2);
      showBubble(me, "☃️ ¡Hola, muñeco!", 2000);
      doAction(me, "wave", true);
    } else if (kind === "castle") {
      el.classList.add("react-wave");
      sfx("sparkle");
      spawnParticlesAt(cx, ry0 + r.height * 0.2, "🐚", 4);
      showBubble(me, "🏖️ ¡Qué castillo tan bonito!", 2000);
    } else if (kind === "tree") {
      el.classList.add("react-shake");
      sfx("popSoft");
      spawnParticlesAt(cx, ry0 + r.height * 0.45, "❄️", 7);
    } else {
      el.classList.add("react-shake");
      sfx("sparkle");
      spawnParticlesAt(cx, ry0 + r.height * 0.1, "✨", 4);
    }
    setTimeout(function () {
      el.classList.remove("react-shake", "react-wave", "react-ring");
    }, 1000);
    return true;
  }
  return false;
}

/* ---------- Frases rápidas y emoticonos ---------- */
/* Viajan como chat normal: las versiones anteriores las ven igual. */
var QUICK_PHRASES = [
  "¡Hola! 👋", "¡Vamos a pescar! 🎣", "¡A la cafetería! ☕", "¡Al parque! 🌳",
  "¡A la plaza! ⛲", "¡A patinar! ❄️", "¡A la discoteca! 🪩", "☃️ ¡Guerra de bolas!", "¡Qué bonito! 💛",
  "❤️", "😂", "👋", "🎉", "🐣", "🌽",
  "📸 ¡Foto de grupo!", "🌱 A regar el jardín", "🌌 ¡Qué aurora!",
  "🔔 ¡Din, don!", "☃️ ¡Hola, muñeco!", "📸", "🌱", "🔔", "🖼️"
];
var QUICK_REPLIES = {
  "¡Hola! 👋": "¡Hola, hola! 👋", "¡Vamos a pescar! 🎣": "¡Vamos! 🎣",
  "¡A la cafetería! ☕": "¡Un muffin, porfa! 🧁", "¡Al parque! 🌳": "¡Al parque! 🌳",
  "¡A la plaza! ⛲": "¡Nos vemos en la plaza! ⛲",
  "¡A la discoteca! 🪩": "🪩 ¡A bailar!",
  "¡A patinar! ❄️": "¡A la pista de hielo! ❄️",
  "☃️ ¡Guerra de bolas!": "☃️ ¡Prepárate!",
  "¡Qué bonito! 💛": "💛",
  "❤️": "❤️", "😂": "😂", "👋": "👋", "🎉": "🎉", "🐣": "🐣 ¡Pío!", "🌽": "🌽 ¡Maíz!",
  "📸 ¡Foto de grupo!": "📸 ¡Sonríe!", "🌱 A regar el jardín": "🌱 ¡A regar!",
  "🌌 ¡Qué aurora!": "🌌 ¡Preciosa!", "🔔 ¡Din, don!": "🔔 ¡Din, don!",
  "☃️ ¡Hola, muñeco!": "☃️ ¡Hola!", "📸": "📸", "🌱": "🌱", "🔔": "🔔", "🖼️": "🖼️ ¡Qué bonito!"
};
function sayQuick(text) {
  if (!canSendChat()) {
    toggleQuickBar(false);
    showBubble(me, "Espera un poquito… 🐣", 1800);
    return;
  }
  sfx("pop");
  stampEvent("quick");
  showBubble(me, text, text.length <= 3 ? 2400 : 3600);
  netSend({ t: "chat", text: text, quick: true });
  botReact("phrase", QUICK_REPLIES[text] || null);
  toggleQuickBar(false);
}
function toggleQuickBar(force) {
  var bar = $("#quickBar");
  var show = typeof force === "boolean" ? force : !bar.classList.contains("show");
  bar.classList.toggle("show", show);
  $("#quickBackdrop").classList.toggle("show", show);
  $("#quickBtn").setAttribute("aria-expanded", String(show));
  if (show) $("#quickChips").scrollTop = 0;
}
QUICK_PHRASES.forEach(function (text) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = "quick-chip" + (text.length <= 3 ? " emo" : "");
  /* El saludo se dibuja con la mano abierta de la interfaz; el
     texto que viaja por el chat sigue siendo el de siempre */
  if (text === "👋") b.innerHTML = icoSpan("hand");
  else b.textContent = text;
  b.setAttribute("aria-label", "Decir: " + (text === "👋" ? "¡Hola! (saludo)" : text));
  b.addEventListener("click", function () { sayQuick(text); });
  $("#quickChips").appendChild(b);
});
$("#quickBtn").addEventListener("click", function () { toggleQuickBar(); });
$("#quickClose").addEventListener("click", function () { toggleQuickBar(false); $("#quickBtn").focus(); });
/* Tocar fuera del panel (en la sala que se ve a la izquierda) lo cierra */
$("#quickBackdrop").addEventListener("pointerdown", function () { toggleQuickBar(false); });

/* Alto estable del juego. En móvil, visualViewport se encoge
   al abrir el teclado (y en iOS además se desplaza): antes eso
   encogía toda la escena. Ahora --vvh conserva el alto sin
   teclado, la sala no se recalcula y la barra de chat se
   traslada justo encima del teclado con --keyboard-shift.
   v2.12.1: el desplazamiento era inset + offsetTop y además
   todo el juego se movía con --vv-top; en iOS eso peleaba con
   el desplazamiento que hace Safari para enseñar la caja, la
   caja salía de la zona visible y el teclado se cerraba solo
   al escribir. Ahora el juego no se mueve, la barra sube
   exactamente lo que tapa el teclado (inset) y el alto
   estable no se toca mientras la caja tiene el foco, para que
   los valores intermedios de la animación del teclado no lo
   dejen encogido. El teclado solo se cierra al enviar o al
   tocar fuera de la barra. */
var chatFocused = false;
function updateViewportHeight(forceStable) {
  var vv = window.visualViewport;
  var visualH = vv ? vv.height : window.innerHeight;
  var offsetTop = vv ? vv.offsetTop : 0;
  var layoutH = window.innerHeight;
  var width = window.innerWidth;
  var coarse = window.matchMedia &&
    window.matchMedia("(pointer: coarse)").matches;
  if (forceStable || Math.abs(width - stableViewportW) > 2) {
    stableViewportH = layoutH;
    stableViewportW = width;
  }
  var inset = 0;
  if (coarse && vv) {
    inset = Math.max(0, stableViewportH - (visualH + offsetTop));
    if (inset <= 80 && !chatFocused && !keyboardOpen) {
      /* Barra del navegador que aparece/desaparece, no teclado:
         el alto útil manda y la escena se adapta como siempre.
         Con la caja enfocada no se toca: son los pasos
         intermedios de la animación del teclado. */
      stableViewportH = Math.round(visualH + offsetTop);
      inset = 0;
    }
  } else {
    stableViewportH = layoutH;
    stableViewportW = width;
  }
  keyboardInset = Math.round(inset);
  keyboardOpen = keyboardInset > 80;
  keyboardShift = keyboardOpen ? keyboardInset : 0;
  var rootStyle = document.documentElement.style;
  rootStyle.setProperty("--vvh", Math.round(stableViewportH) + "px");
  rootStyle.setProperty("--vv-top", "0px");
  rootStyle.setProperty("--keyboard-inset", keyboardInset + "px");
  rootStyle.setProperty("--keyboard-shift", keyboardShift + "px");
  document.body.classList.toggle("keyboard-open", keyboardOpen);
  return keyboardOpen;
}
updateViewportHeight(true);
if (window.visualViewport) {
  var vvScrollQueued = false;
  window.visualViewport.addEventListener("scroll", function () {
    if (vvScrollQueued) return;
    vvScrollQueued = true;
    requestAnimationFrame(function () {
      vvScrollQueued = false;
      updateViewportHeight();
    });
  });
}
/* Sin recargar al deslizar hacia abajo en la pantalla del
   juego: el gesto de arrastre solo se permite dentro de una
   zona con scroll interno de verdad (PioMóvil, ventanas,
   panel Social, entrada). Fuera de ahí se corta, para que
   ni el pull-to-refresh ni el rebote de iOS muevan la isla. */
document.addEventListener("touchmove", function (e) {
  var el = e.target;
  while (el && el !== document.body) {
    if (el.scrollHeight > el.clientHeight + 1) {
      var oy = window.getComputedStyle(el).overflowY;
      if (oy === "auto" || oy === "scroll") return;
    }
    el = el.parentElement;
  }
  if (e.cancelable) e.preventDefault();
}, { passive: false });
$("#chatInput").addEventListener("focus", function () {
  chatFocused = true;
  toggleQuickBar(false);
  setTimeout(updateViewportHeight, 60);
  setTimeout(updateViewportHeight, 350);
});
$("#chatInput").addEventListener("blur", function () {
  chatFocused = false;
  setTimeout(updateViewportHeight, 60);
  setTimeout(updateViewportHeight, 350);
});
/* Tocar «Decir» o «Social» no debe robar el foco a la caja:
   sin esto, iOS cierra el teclado en cuanto tocas el botón.
   El clic sigue llegando igual (enviar / abrir Social). */
["#sendBtn", "#quickBtn"].forEach(function (sel) {
  var btn = $(sel);
  if (!btn) return;
  btn.addEventListener("pointerdown", function (e) {
    if (chatFocused) e.preventDefault();
  });
});

/* ---------- Tarjeta de jugador ---------- */
var cardTargetId = null;
function renderPlayerCard() {
  var a = actors[cardTargetId];
  if (!a) { closePlayerCard(); return; }
  $("#cardPreview").innerHTML = chickSVG(a.color, a.accs, false, 2);
  $("#cardName").textContent = a.name;
  /* Insignia ADMIN: solo si su presencia la anuncia (los bots
     y las versiones antiguas nunca la llevan) */
  $("#cardAdminBadge").hidden = a.adminBadge !== true;
  /* Rango de la Agencia Pío, si es agente */
  var cardLevel = a.kind === "me" ? myLevel() : (a.level || 0);
  $("#cardLevelBadge").hidden = !cardLevel;
  if (cardLevel) $("#cardLevelNum").textContent = "Nv. " + cardLevel;
  var cardRank = a.kind === "me" ? agentRank() : (a.agentRank || 0);
  $("#cardAgentBadge").hidden = !cardRank;
  if (cardRank) $("#cardAgentRank").textContent = agentRankName(cardRank);
  $("#cardKind").textContent = (a.kind === "bot" ? "🐣 Pollito del barrio" : "🟢 Jugador en línea") +
    " · " + (a.zone === "nido"
      ? (a.nestHost === a.id ? "en su nido" : "de visita en un nido")
      : a.zone === "jardin"
        ? (a.nestHost === a.id ? "en su jardín" : "de visita en un jardín")
        : a.zone === "faroInt" ? "dentro del Faro" : ZONES[a.zone].name);
  var wearing = accsNames(normalizeAccs(a.accs));
  $("#cardWearing").textContent = "Plumas " + colorOf(a.color).id +
    (wearing.length ? " · con " + wearing.join(" + ") : " · sin accesorios");
  var petDefCard = a.pet ? petDef(a.pet.id) : null;
  var homeNames = (a.homePets || []).map(function (p) { return p.name; });
  var petAccCard = a.pet && petAccDef(a.pet.acc);
  $("#cardPet").textContent = (petDefCard
    ? petEmoji(petDefCard) + " " + a.pet.name + " le sigue a todas partes" +
      (petAccCard ? " con " + petAccCard.name.toLowerCase() : "")
    : "") + (homeNames.length
    ? (petDefCard ? " · " : "🏠 ") + "En su nido: " + homeNames.join(", ")
    : "");
  /* Visitar su nido: solo jugadores reales, y solo si su versión
     manda la decoración (si no, no hay nido que ver) */
  var canVisit = canVisitNest(a);
  var visitBtn = $("#cardVisitBtn");
  visitBtn.style.display = a.kind === "remote" &&
    (a.nest || a.nestPrivate) ? "" : "none";
  visitBtn.disabled = !canVisit;
  visitBtn.textContent = canVisit
    ? "🏠 Visitar su nido" : "🔒 Nido solo para amigos";
  var muted = isMutedActor(a);
  $("#cardMuteNote").textContent = muted
    ? "🔇 Silenciado: no ves su chat ni sus emociones en esta sesión."
    : "";
  var muteBtn = $("#cardMuteBtn");
  muteBtn.textContent = muted ? "🔊 Quitar silencio" : "🔇 Silenciar";
  muteBtn.classList.toggle("on", muted);
  muteBtn.setAttribute("aria-pressed", String(muted));
  muteBtn.setAttribute("aria-label",
    (muted ? "Quitar el silencio a " : "Silenciar a ") + a.name);
  muteBtn.style.gridColumn = "";
  $("#cardSocial").innerHTML = socialHTML(a.social);
  var friendBtn = $("#cardFriendBtn");
  /* Los pollitos del barrio no se añaden como amigos ni reciben postales */
  friendBtn.style.display = a.kind === "bot" ? "none" : "";
  $("#cardPostBtn").style.display = a.kind === "bot" ? "none" : "";
  var friend = isFriend(a.name);
  var inReq = a.kind === "remote" ? pendingIn(a.name) : null;
  var outReq = a.kind === "remote" ? pendingOut(a.name) : null;
  var cooldown = a.kind === "remote" ? friendCooldownUntil(a.name) : 0;
  var friendNote = $("#cardFriendNote");
  friendBtn.disabled = false;
  if (friend) {
    friendBtn.textContent = "⭐ Amigo ✓ · Quitar";
    friendNote.textContent = "Sois amigos: estáis en la lista de los dos.";
  } else if (inReq) {
    friendBtn.textContent = "⭐ Aceptar amistad";
    friendNote.textContent = a.name + " te ha enviado una petición. Si aceptas, estaréis en la lista de los dos; también puedes rechazarla en la app Amigos.";
  } else if (outReq && outReq.accepted) {
    friendBtn.textContent = "⭐ Añadir ahora";
    friendNote.textContent = a.name + " aceptó tu petición. Haz sitio en tu lista si hace falta y añádele.";
  } else if (outReq) {
    friendBtn.textContent = "⏳ Petición enviada · Cancelar";
    friendNote.textContent = "Petición pendiente: seréis amigos cuando " + a.name + " la acepte.";
  } else if (cooldown) {
    friendBtn.textContent = "⭐ Espera para pedir amistad";
    friendBtn.disabled = true;
    friendNote.textContent = a.name + " rechazó tu petición hace poco; podrás volver a pedírsela dentro de un rato.";
  } else if (a.kind === "remote" && !versionAtLeast(a.version, 2, 12)) {
    friendBtn.textContent = "⭐ Añadir amigo";
    friendNote.textContent = a.name + " tiene una versión antigua que aún no entiende las peticiones de amistad.";
  } else {
    friendBtn.textContent = "⭐ Enviar petición de amistad";
    friendNote.textContent = a.kind === "bot" ? "" :
      "Solo seréis amigos si " + a.name + " acepta tu petición.";
  }
  friendBtn.setAttribute("aria-pressed", String(friend));
  friendBtn.setAttribute("aria-label",
    friend ? "Quitar a " + a.name + " de tu lista de amigos"
      : inReq ? "Aceptar la petición de amistad de " + a.name
      : outReq && !outReq.accepted ? "Cancelar tu petición de amistad a " + a.name
      : "Enviar una petición de amistad a " + a.name);
}
function openPlayerCard(a) {
  cardTargetId = a.id;
  renderPlayerCard();
  $("#playerCard").classList.add("show");
  resetModalScroll("#playerCard");
  $("#closeCard").focus();
}
function closePlayerCard() {
  cardTargetId = null;
  $("#playerCard").classList.remove("show");
}
function cardTarget() {
  var a = actors[cardTargetId];
  return a && actorVisible(a) ? a : null;
}
$("#closeCard").addEventListener("click", closePlayerCard);
$("#playerCard").addEventListener("click", function (e) { if (e.target === this) closePlayerCard(); });
$("#cardWaveBtn").addEventListener("click", function () {
  var a = cardTarget(); if (!a) { closePlayerCard(); return; }
  closePlayerCard();
  me.facing = a.x >= me.x ? 1 : -1;
  me.dir = a.y >= me.y - 1 ? "front" : "back";
  doAction(me, "wave", true);
  showBubble(me, "¡Hola, " + a.name + "! 👋", 2800);
  if (a.kind === "bot") botReact("wave", "¡Hola, " + me.name + "! 👋", a);
  else if (canSendChat())
    netSend({ t: "chat", text: "¡Hola, " + a.name + "! 👋", quick: true });
});
$("#cardMuteBtn").addEventListener("click", function () {
  var a = actors[cardTargetId];
  if (!a) { closePlayerCard(); return; }
  if (mutedIds[a.id]) {
    delete mutedIds[a.id];
    renderPlayerCard();
    queueToast("chat", "🔊 Ya escuchas a " + a.name,
      "Volverás a ver su chat y sus emociones.", null);
  } else {
    mutedIds[a.id] = true;
    if (a.bubbleEl) a.bubbleEl.classList.remove("show");
    a.bubbleUntil = 0;
    renderPlayerCard();
    queueToast("chat", "🔇 " + a.name + " silenciado",
      "No verás su chat ni sus emociones en esta sesión. Puedes quitar el silencio en su tarjeta.", null);
  }
});
$("#cardVisitBtn").addEventListener("click", function () {
  var a = actors[cardTargetId];
  if (!a || !canVisitNest(a)) { closePlayerCard(); return; }
  closePlayerCard();
  visitRemoteNest(a);
});
$("#cardFriendBtn").addEventListener("click", function () {
  var a = actors[cardTargetId];
  if (!a) { closePlayerCard(); return; }
  var outReq = pendingOut(a.name);
  if (outReq && !outReq.accepted && !isFriend(a.name)) {
    cancelFriendRequest(a.name);
    return;
  }
  if (outReq && outReq.accepted && !isFriend(a.name)) {
    if (addFriendRecord(a.name, a.color, a.accs)) {
      friendReqOut = friendReqOut.filter(function (r) { return r !== outReq; });
      saveFriendRequests();
      queueToast("star", "⭐ ¡" + a.name + " y tú sois amigos!",
        "Ya estáis en la lista de amigos de los dos.", "sparkle");
    } else {
      queueToast("star", "⭐ Tu lista está llena",
        "Quita a algún amigo para añadir a " + a.name + ".", null);
    }
    refreshFriendUI();
    return;
  }
  toggleFriend(a);
});
$("#cardPostBtn").addEventListener("click", function () {
  var a = actors[cardTargetId];
  if (!a) { closePlayerCard(); return; }
  closePlayerCard();
  openPostcardComposer(a, false);
});
$("#cardConfettiBtn").addEventListener("click", function () {
  var a = cardTarget(); if (!a) { closePlayerCard(); return; }
  closePlayerCard();
  me.facing = a.x >= me.x ? 1 : -1;
  me.dir = a.y >= me.y - 1 ? "front" : "back";
  doAction(me, "confetti", true);
  spawnParticles(a, "🎉", 6);
  spawnParticles(a, "✨", 4);
  showBubble(me, "🎉", 1700);
  if (a.kind === "bot") botReact("confetti", "🎉 ¡Gracias, " + me.name + "!", a);
  else if (canSendSocial()) netSend({ t: "social", kind: "confetti", to: a.id });
});


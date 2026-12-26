"use strict";
/* Pio Island · interacciones que siguen al editor, carteles y respawns
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Interacciones que siguen al editor (v3.2.4) ----------
   Regla general: si un objeto con el que se puede interactuar
   se mueve, se escala, se gira, se voltea o se elimina desde
   el editor, su interacción completa va con él: la zona
   tocable, el destino al caminar, el efecto y su obstáculo.
   Cada botón invisible se ata al elemento dibujado que lo
   representa (edificio, mueble, pieza del fondo o bancal) y
   hereda exactamente su retoque, compuesto con el de sus
   piezas padre. Los carteles ENTRA/SALIR y demás piezas de la
   misma interacción llevan su propio botón gemelo: tocar el
   cartel en su sitio nuevo funciona igual, y si el objeto se
   elimina, no queda ninguna zona fantasma. Los asientos ya
   seguían a su mueble desde la v3.2.3. */
var SCENE_INTERACT = [
  { btn: "stallBtn", zone: "tiendas", key: "building:tienda",
    rect: [0.14, 0.375], front: 0,
    extra: [{ sign: "sign:entra-tienda" }, { sign: "sign:nombre-tienda" }] },
  { btn: "petStallBtn", zone: "tiendas", key: "building:mascotas",
    rect: [0.3825, 0.6175], front: 1,
    extra: [{ sign: "sign:entra-mascotas" }, { sign: "sign:nombre-mascotas" }] },
  { btn: "cafeBtn", zone: "tiendas", key: "building:cafeteria",
    extra: [{ sign: "sign:entra-cafeteria" }, { sign: "sign:nombre-cafeteria" }] },
  { btn: "bibliotecaBtn", zone: "plaza", key: "building:biblioteca",
    rect: [0.13, 0.375], front: 0,
    extra: [{ sign: "sign:entra-biblioteca" }, { sign: "sign:nombre-biblioteca" }] },
  { btn: "discoBtn", zone: "plaza", key: "building:discoteca",
    rect: [0.61, 0.855], front: 2,
    extra: [{ sign: "sign:entra-discoteca" }, { sign: "sign:nombre-discoteca" }] },
  { btn: "bibliotecaDoorBtn", zone: "biblioteca", piece: "Puerta de salida",
    extra: [{ sign: "sign:salir" }] },
  { btn: "bookStandBtn", zone: "biblioteca", furn: 2 },
  { btn: "raceSignBtn", zone: "pista", furn: 6 },
  { btn: "memorySignBtn", zone: "cafe", furn: 4 },
  { btn: "cafeMenuBtn", zone: "cafe", piece: "Pizarra de menú" },
  { btn: "cafeCounterBtn", zone: "cafe", furn: 0 },
  { btn: "cafeDoorBtn", zone: "cafe", piece: "Puerta de salida",
    extra: [{ sign: "sign:salir" }] },
  { btn: "carouselBtn", zone: "tiovivo", furn: 0 },
  { btn: "carouselSignBtn", zone: "tiovivo", furn: 3 },
  { btn: "cottonBtn", zone: "tiovivo", piece: "Puesto de algodón" },
  { btn: "pondSignBtn", zone: "parque", furn: 10 },
  { btn: "petRaceSignBtn", zone: "parque", furn: 11 },
  { btn: "catchSignBtn", zone: "granja", furn: 0 },
  { btn: "danceSignBtn", zone: "disco", furn: 0 },
  { btn: "discoDoorBtn", zone: "disco", piece: "Puerta de salida",
    extra: [{ sign: "sign:salir" }] },
  { btn: "shopCatalogBtn", zone: "tienda", furn: 0 },
  { btn: "tiendaDoorBtn", zone: "tienda", piece: "Puerta de salida",
    extra: [{ sign: "sign:salir" }] },
  { btn: "petCatalogBtn", zone: "mascotasInt", furn: 0 },
  { btn: "petAccCatalogBtn", zone: "mascotasInt", furn: 1 },
  { btn: "mascotasDoorBtn", zone: "mascotasInt", piece: "Puerta de salida",
    extra: [{ sign: "sign:salir" }] },
  { btn: "sledSignBtn", zone: "montana", furn: 0 },
  { btn: "refugioBtn", zone: "montana", key: "building:refugio",
    extra: [{ sign: "sign:entra-refugio" }, { sign: "sign:nombre-refugio" }] },
  { btn: "refugioDoorBtn", zone: "refugio", piece: "Puerta de salida",
    extra: [{ sign: "sign:salir" }] },
  { btn: "secretBtn", zone: "refugio", piece: "Estantería" },
  { btn: "gardenDoorBtn", zone: "jardin", piece: "Ventana y puerta",
    extra: [{ sign: "sign:entra-nido" }] },
  { btn: "plotBtn0", zone: "jardin", key: "garden-plot:0" },
  { btn: "plotBtn1", zone: "jardin", key: "garden-plot:1" },
  { btn: "plotBtn2", zone: "jardin", key: "garden-plot:2" },
  { btn: "agenciaDoorBtn", zone: "agencia", piece: "Puerta de salida",
    extra: [{ sign: "sign:salir" }] },
  { btn: "missionTableBtn", zone: "agencia", furn: 2 },
  { btn: "screensBtn", zone: "agencia", piece: "Mapa grande",
    extra: [{ piece: "Pantalla lateral", nth: 0 },
      { piece: "Pantalla lateral", nth: 1 }] },
  { btn: "vitrinaBtnA", zone: "agencia", furn: 0 },
  { btn: "vitrinaBtnB", zone: "agencia", furn: 1 },
  { btn: "hideSignBtn", zone: "bosque", furn: 0 },
  { btn: "nestDoorBtn", zone: "nido", piece: "Puerta del nido",
    extra: [{ sign: "sign:salir-plaza" }] },
  { btn: "boatBtn", zone: "muelle", piece: "Barco",
    extra: [{ sign: "sign:ofertas" }, { piece: "Pasarela del barco" }] },
  { btn: "carSignBtn", zone: "circuito", furn: 0 },
  { btn: "skySignBtn", zone: "faro", furn: 5 },
  { btn: "faroDoorBtn", zone: "faro", piece: "Galería y linterna del faro",
    extra: [{ sign: "sign:entra-faro" }] },
  { btn: "faroDoorBtn", zone: "faroInt", piece: "Puerta de salida",
    extra: [{ sign: "sign:salir" }] }
];
function sceneInteractEntry(btnId, zoneId) {
  for (var i = 0; i < SCENE_INTERACT.length; i++)
    if (SCENE_INTERACT[i].btn === btnId &&
        SCENE_INTERACT[i].zone === (zoneId || me.zone))
      return SCENE_INTERACT[i];
  return null;
}
/* El elemento dibujado de una interacción, tal como está en
   la sala ahora mismo (null si se eliminó o no está) */
function sceneInteractEl(entry) {
  if (!entry) return null;
  var zoneId = entry.zone;
  if (typeof entry.furn === "number" ||
      (entry.key && entry.key.indexOf("garden-plot:") === 0)) {
    var key = entry.key;
    if (typeof entry.furn === "number") {
      var list = FURNITURE_BY_ZONE[zoneId] || [];
      if (!list[entry.furn]) return null;
      key = sceneFurnitureKey(entry.furn, list[entry.furn]);
    }
    if (sceneHidden(zoneId, key)) return null;
    return document.querySelector(
      '#actors [data-scene-furn="' + key + '"]');
  }
  var host = document.getElementById("scenery");
  if (!host) return null;
  if (entry.key)
    return host.querySelector(
      '[data-scene-building="' + entry.key + '"]');
  if (entry.sign)
    return host.querySelector(
      '[data-scene-sign="' + entry.sign + '"]');
  if (entry.piece) {
    var els = host.querySelectorAll(
      '[data-scene-piece-name="' + entry.piece + '"]');
    return els[entry.nth || 0] || null;
  }
  return null;
}
/* Matrices 2D [a,b,c,d,e,f]: x' = a·x + c·y + e,
   y' = b·x + d·y + f, como las de SVG y CSS */
function sceneMatMul(m, n) {
  return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5]];
}
function sceneMatPoint(m, x, y) {
  return { x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5] };
}
function sceneMatInverse(m) {
  var det = m[0] * m[3] - m[1] * m[2];
  if (!det) return [1, 0, 0, 1, 0, 0];
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det,
    (m[2] * m[5] - m[3] * m[4]) / det,
    (m[1] * m[4] - m[0] * m[5]) / det];
}
/* El retoque de un elemento como matriz: desplazar, girar,
   escalar y voltear alrededor de su centro, igual que lo
   dibuja sceneSvgTransformValue / applySceneFurnitureEl */
function sceneTransformMatrix(t, cx, cy) {
  if (!t || !roomGeom) return [1, 0, 0, 1, 0, 0];
  var rad = (t.rot || 0) * Math.PI / 180;
  var cos = Math.cos(rad), sin = Math.sin(rad);
  var sx = (t.flip ? -1 : 1) * t.s, sy = t.s;
  var a = cos * sx, b = sin * sx, c = -sin * sy, d = cos * sy;
  return [a, b, c, d,
    t.dx * roomGeom.w + cx - (a * cx + c * cy),
    t.dy * roomGeom.h + cy - (b * cx + d * cy)];
}
/* Matriz completa de un elemento de la sala: su retoque
   compuesto con el de cada pieza padre (la puerta dentro de
   su alfombrilla, el cartel dentro de su edificio…).
   hidden: el elemento o alguna pieza padre está eliminado. */
function sceneElMatrix(el, zoneId) {
  var out = { m: [1, 0, 0, 1, 0, 0], hidden: !el, scale: 1 };
  if (!el || !roomGeom) return out;
  var layers = [], node = el;
  while (node && node.id !== "scenery" && node !== document.body) {
    var key = "", cx = 0, cy = 0;
    if (node.dataset && node.dataset.sceneFurn) {
      key = node.dataset.sceneFurn;
      cx = Number(node.dataset.sceneBaseX) || 0;
      cy = Number(node.dataset.sceneBaseY) || 0;
    } else if (node.getAttribute) {
      key = node.getAttribute("data-scene-piece") ||
        node.getAttribute("data-scene-building") ||
        node.getAttribute("data-scene-sign") || "";
      if (!key && node.getAttribute("data-scene-layer"))
        key = "layer:" + node.getAttribute("data-scene-layer");
      cx = Number(node.dataset && node.dataset.cx) || roomGeom.w / 2;
      cy = Number(node.dataset && node.dataset.cy) || roomGeom.h / 2;
      if (key.indexOf("layer:") === 0) {
        var lc = sceneLayerCenter(key);
        cx = lc.x; cy = lc.y;
      }
    }
    if (key) layers.unshift({ key: key, cx: cx, cy: cy });
    if (node.style && node.style.display === "none")
      out.hidden = true;
    node = node.parentElement;
  }
  layers.forEach(function (layer) {
    if (sceneHidden(zoneId, layer.key)) out.hidden = true;
    out.m = sceneMatMul(out.m, sceneTransformMatrix(
      sceneTransformFor(zoneId, layer.key), layer.cx, layer.cy));
  });
  out.scale = Math.sqrt(Math.abs(out.m[0] * out.m[3] -
    out.m[1] * out.m[2])) || 1;
  return out;
}
function sceneInteractMatrix(entry) {
  return sceneElMatrix(sceneInteractEl(entry), entry.zone);
}
function sceneInteractHidden(btnId) {
  var entry = sceneInteractEntry(btnId);
  if (!entry) return false;
  return sceneInteractMatrix(entry).hidden;
}
/* Un destino al caminar (coordenadas del pollito) llevado al
   sitio nuevo de su objeto: píxel original, matriz del
   objeto y vuelta a coordenadas del pollito */
function sceneInteractPoint(btnId, x, y) {
  var entry = sceneInteractEntry(btnId);
  if (!entry || !roomGeom) return { x: x, y: y, hidden: false };
  var info = sceneInteractMatrix(entry);
  if (info.hidden) return { x: x, y: y, hidden: true };
  var p = roomProject(x, y, entry.zone);
  var q = sceneMatPoint(info.m, p.x, p.y);
  var inv = roomInverse(q.x, q.y);
  var z = ZONES[entry.zone];
  return { x: clamp(inv.x, 5, 95),
    y: clamp(inv.y, z.minY, 94), hidden: false };
}
/* Aplica la matriz del objeto a su botón invisible: la zona
   tocable se mueve, gira y escala con el dibujo. Si el objeto
   está eliminado, el botón desaparece con él. */
function sceneApplyBtnMatrix(btn, info) {
  if (!btn) return;
  if (info.hidden) {
    btn.style.display = "none";
    btn.dataset.sceneInteractHidden = "1";
    btn.style.transform = "";
    return;
  }
  if (btn.dataset.sceneInteractHidden) {
    delete btn.dataset.sceneInteractHidden;
    btn.style.display = "";
  }
  var left = parseFloat(btn.style.left) || 0;
  var top = parseFloat(btn.style.top) || 0;
  var m = info.m;
  var e = m[0] * left + m[2] * top + m[4] - left;
  var f = m[1] * left + m[3] * top + m[5] - top;
  btn.style.transformOrigin = "0 0";
  btn.style.transform = "matrix(" + m[0] + "," + m[1] + "," +
    m[2] + "," + m[3] + "," + e + "," + f + ")";
}
/* Fachadas con mordisco: tocar el macetero, el arbusto o el
   muñeco de delante no entra en el edificio. El mordisco se
   recalcula donde esté ese objeto ahora, aunque el edificio
   o el objeto se hayan movido por separado. */
function sceneBuildingClip(entry, info) {
  var btn = document.getElementById(entry.btn);
  if (!btn || !entry.rect || !roomGeom) return;
  var g = roomGeom, W = g.w, H = g.h;
  var x0 = W * entry.rect[0], x1 = W * entry.rect[1];
  var y0 = (g.dh || H) * 0.195, y1 = g.floorTop + 10;
  var pts = [[x0, y0], [x1, y0], [x1, y1]];
  var frontEl = sceneInteractEl(
    { zone: entry.zone, furn: entry.front });
  if (frontEl) {
    var stage = document.getElementById("stage");
    var sr = stage.getBoundingClientRect();
    var r = frontEl.getBoundingClientRect();
    var inv = sceneMatInverse(info.m);
    var corners = [[r.left - sr.left, r.top - sr.top],
      [r.right - sr.left, r.top - sr.top],
      [r.right - sr.left, r.bottom - sr.top],
      [r.left - sr.left, r.bottom - sr.top]].map(function (pt) {
        return sceneMatPoint(inv, pt[0], pt[1]);
      });
    var bx0 = Math.max(x0, Math.min.apply(null,
      corners.map(function (p) { return p.x; })));
    var bx1 = Math.min(x1, Math.max.apply(null,
      corners.map(function (p) { return p.x; })));
    var by0 = Math.max(y0, Math.min.apply(null,
      corners.map(function (p) { return p.y; })));
    if (bx1 - bx0 > 8 && by0 < y1 - 4)
      pts = [[x0, y0], [x1, y0], [x1, y1], [bx1, y1], [bx1, by0],
        [bx0, by0], [bx0, y1]];
  }
  pts.push([x0, y1]);
  btn.style.clipPath = "polygon(" + pts.map(function (pt) {
    return (pt[0] / W * 100).toFixed(2) + "% " +
      (pt[1] / H * 100).toFixed(2) + "%";
  }).join(",") + ")";
}
/* Botones gemelos sobre el cartel o la pieza compañera de
   una interacción: tocar el ENTRA movido entra igual */
function sceneExtraButtons(entry, mainInfo) {
  var mainBtn = document.getElementById(entry.btn);
  if (!mainBtn || !mainBtn.parentNode) return;
  (entry.extra || []).forEach(function (extra, i) {
    var id = "sceneExtra-" + entry.btn + "-" + i;
    var btn = document.getElementById(id);
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = id;
      btn.className = "scene-interact-extra";
      btn.tabIndex = -1;
      btn.setAttribute("aria-hidden", "true");
      btn.addEventListener("click", function () {
        var target = document.getElementById(entry.btn);
        if (target && target.style.display !== "none")
          target.click();
      });
      mainBtn.parentNode.appendChild(btn);
    }
    var el = sceneInteractEl({ zone: entry.zone,
      sign: extra.sign, piece: extra.piece, nth: extra.nth });
    var info = sceneElMatrix(el, entry.zone);
    if (mainInfo.hidden) info.hidden = true;
    /* Geometría original de la pieza compañera */
    var bb = null;
    try { bb = el && el.getBBox ? el.getBBox() : null; }
    catch (err) { bb = null; }
    if (bb && (bb.width || bb.height)) {
      btn.style.left = (bb.x - 4) + "px";
      btn.style.top = (bb.y - 4) + "px";
      btn.style.width = (bb.width + 8) + "px";
      btn.style.height = (bb.height + 8) + "px";
    }
    sceneApplyBtnMatrix(btn, info);
    if (!info.hidden)
      btn.style.display =
        mainBtn.style.display === "none" ? "none" : "";
  });
}
/* Pone cada zona tocable sobre su objeto tal como se dibuja
   ahora, y recoloca los paseos que ya van de camino a una
   puerta, al puesto de algodón o al mostrador. Se llama al
   componer la sala, al cambiar de sala y en vivo mientras
   arrastras en el editor. */
function syncSceneInteractButtons(zoneId) {
  if (!roomGeom || zoneId !== me.zone) return;
  sceneObstacleCache = null;
  SCENE_INTERACT.forEach(function (entry) {
    if (entry.zone !== zoneId) return;
    var btn = document.getElementById(entry.btn);
    if (!btn) return;
    var info = sceneInteractMatrix(entry);
    sceneApplyBtnMatrix(btn, info);
    if (entry.rect && !info.hidden) sceneBuildingClip(entry, info);
    sceneExtraButtons(entry, info);
  });
  /* De camino a una puerta: el destino va con la puerta;
     si la puerta se elimina, el paseo se cancela ahí mismo */
  if (typeof doorWalk !== "undefined" && doorWalk &&
      doorWalk.bind && doorWalk.from === me.zone) {
    var dp = sceneInteractPoint(doorWalk.bind,
      doorWalk.origWalkX, doorWalk.origWalkY);
    if (dp.hidden) {
      doorWalk = null;
      me.tx = me.x; me.ty = me.y;
      hideDestMarker(true);
    } else {
      doorWalk.walkX = dp.x; doorWalk.walkY = dp.y;
      me.tx = dp.x; me.ty = dp.y;
      clampToZone(me);
    }
  }
  if (typeof cottonWalk !== "undefined" && cottonWalk &&
      me.zone === "tiovivo") {
    var cp = sceneInteractPoint("cottonBtn", 77.5, 67);
    if (cp.hidden) {
      cottonWalk = null;
      me.tx = me.x; me.ty = me.y;
      hideDestMarker(true);
    } else {
      cottonWalk.x = cp.x; cottonWalk.y = cp.y;
      me.tx = cp.x; me.ty = cp.y;
      clampToZone(me);
    }
  }
  if (me.drinkTarget && me.zone === "cafe") {
    var kp = sceneInteractPoint("cafeCounterBtn", 73.4, 75);
    if (!kp.hidden) {
      me.drinkTarget.x = kp.x; me.drinkTarget.y = kp.y;
      me.tx = kp.x; me.ty = kp.y;
      clampToZone(me);
    }
  }
  /* Montado en el tiovivo y lo eliminan: te bajas con calma */
  if (typeof carouselRide !== "undefined" && carouselRide.active &&
      sceneInteractHidden("carouselBtn"))
    stopCarouselRide(false);
  /* El Capitán Brisa espera en la pasarela de su barco,
     donde esté el barco tras el editor */
  if (zoneId === "muelle" && typeof actors !== "undefined" &&
      actors.visitor) {
    var capPt = sceneInteractPoint("boatBtn", 69, 71);
    actors.visitor.x = capPt.x; actors.visitor.y = capPt.y;
    actors.visitor.tx = capPt.x; actors.visitor.ty = capPt.y;
  }
}
/* Obstáculos de la sala con el retoque de su objeto: el
   banco movido bloquea en su sitio nuevo y deja libre el
   viejo; el eliminado no bloquea nada. Cada obstáculo se ata
   al mueble que representa (el de su misma posición) o, si
   es escenografía, a su pieza del fondo. */
var SCENE_OBSTACLE_PIECES = {
  parque: { 0: ["Estanque helado", 0] },
  biblioteca: { 5: ["Chimenea", 0], 6: ["Estantería", 0],
    7: ["Estantería", 1] },
  refugio: { 5: ["Chimenea", 0], 6: ["Estantería", 0] },
  muelle: { 3: ["Barril", 0] }
};
var sceneObstacleCache = null;
function sceneObstaclesFor(zoneId) {
  var z = ZONES[zoneId];
  if (!z || !z.obstacles || !z.obstacles.length) return [];
  if (zoneId !== me.zone || !roomGeom ||
      typeof sceneZoneData !== "function")
    return z.obstacles;
  if (sceneObstacleCache && sceneObstacleCache.zone === zoneId &&
      sceneObstacleCache.geom === roomGeom)
    return sceneObstacleCache.list;
  var d = sceneZoneData(zoneId);
  var edited = d && ((d.transforms &&
    Object.keys(d.transforms).length) ||
    (d.hidden && Object.keys(d.hidden).length));
  if (!edited) {
    sceneObstacleCache = { zone: zoneId, geom: roomGeom,
      list: z.obstacles };
    return z.obstacles;
  }
  var list = FURNITURE_BY_ZONE[zoneId] || [];
  var out = [];
  z.obstacles.forEach(function (o, oi) {
    var entry = null;
    if (zoneId === "jardin") {
      entry = { zone: zoneId, key: "garden-plot:" + oi };
    } else if (SCENE_OBSTACLE_PIECES[zoneId] &&
        SCENE_OBSTACLE_PIECES[zoneId][oi]) {
      var pc = SCENE_OBSTACLE_PIECES[zoneId][oi];
      entry = { zone: zoneId, piece: pc[0], nth: pc[1] };
    } else {
      var best = -1, bestDist = 1e9;
      list.forEach(function (f, idx) {
        var fx = 5 + 90 * f.u;
        var fy = z.minY + (94 - z.minY) * f.v;
        var dist = Math.hypot(fx - o.x, (fy - o.y) * 2);
        if (dist < bestDist) { bestDist = dist; best = idx; }
      });
      if (best >= 0 && bestDist < 7)
        entry = { zone: zoneId, furn: best };
    }
    if (!entry) { out.push(o); return; }
    var info = sceneInteractMatrix(entry);
    if (info.hidden) return;
    var p = roomProject(o.x, o.y, zoneId);
    var q = sceneMatPoint(info.m, p.x, p.y);
    var inv = roomInverse(q.x, q.y);
    out.push({ x: inv.x, y: inv.y,
      rx: o.rx * info.scale, ry: o.ry * info.scale });
  });
  sceneObstacleCache = { zone: zoneId, geom: roomGeom, list: out };
  return out;
}

/* Fondo decorativo del editor, dibujado sobre la sala en su
   misma capa de fondo (bajo muebles y pollitos) */
function sceneEditorBgSVG(zoneId) {
  var d = sceneZoneData(zoneId);
  if (!d || !d.bg || !roomGeom) return "";
  var g = roomGeom, W = g.w, DH = g.dh || g.h, FT = g.floorTop;
  var out = "", i, x, y;
  if (d.bg === "banderines") {
    out += bunting(W * 0.05, W * 0.95, DH * 0.035, DH * 0.045,
      clamp(g.chickW * 0.36, 14, 30)) +
      bunting(W * 0.12, W * 0.88, DH * 0.16, DH * 0.04,
        clamp(g.chickW * 0.3, 12, 25));
  } else if (d.bg === "luces") {
    [0.05, 0.17].forEach(function (fy, row) {
      var y0 = DH * fy, sag = DH * 0.075;
      out += scenePiece("Cuerda de luces", '<path d="M' + n1(W * 0.04) + ' ' + n1(y0) + ' Q' +
        n1(W * 0.5) + ' ' + n1(y0 + sag * 2) + ' ' + n1(W * 0.96) + ' ' +
        n1(y0) + '" fill="none" stroke="rgba(23,63,95,.65)" stroke-width="2.6"/>');
      var cols = ["#ffd93b", "#ff8fab", "#7ed957", "#5db2f0", "#ffb52e"];
      for (i = 0; i < 11; i++) {
        var t = (i + 0.5) / 11;
        x = W * (0.04 + 0.92 * t);
        y = y0 + sag * 2 * 2 * t * (1 - t);
        out += scenePiece("Bombilla", '<circle cx="' + n1(x) + '" cy="' + n1(y + 9) + '" r="11" fill="' +
          cols[(i + row * 2) % cols.length] + '" opacity=".3"/>' +
          '<circle class="twinkle" style="animation-delay:' +
          (i * 0.19 + row * 0.4).toFixed(2) + 's" cx="' + n1(x) + '" cy="' +
          n1(y + 9) + '" r="5.6" fill="' + cols[(i + row * 2) % cols.length] +
          '" stroke="' + INK + '" stroke-width="2.2"/>');
      }
    });
  } else if (d.bg === "globos") {
    [[0.1, 0.3], [0.9, 0.26], [0.2, 0.14], [0.8, 0.12]].forEach(function (pt, gi) {
      var bx = W * pt[0], by = DH * pt[1];
      var cols = ["#ff5d8f", "#5db2f0", "#ffd93b", "#7ed957"];
      out += '<g class="scene-bunting" style="animation-delay:' +
        (gi * 0.7) + 's">';
      [[0, 0], [-26, 22], [26, 20]].forEach(function (off, bi) {
        var cx = bx + off[0] * (W / 700), cy = by + off[1] * (DH / 500);
        var r = clamp(g.chickW * 0.34, 15, 30);
        out += scenePiece("Globo", '<path d="M' + n1(cx) + ' ' + n1(cy + r * 1.25) + ' Q' +
          n1(cx + 7) + ' ' + n1(cy + r * 2.1) + ' ' + n1(bx) + ' ' +
          n1(by + r * 3.1) + '" fill="none" stroke="rgba(23,63,95,.6)" stroke-width="2.2"/>' +
          '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(r * 0.82) +
          '" ry="' + n1(r) + '" fill="' + cols[(gi + bi) % cols.length] +
          '" stroke="' + INK + '" stroke-width="3"/>' +
          '<ellipse cx="' + n1(cx - r * 0.3) + '" cy="' + n1(cy - r * 0.36) +
          '" rx="' + n1(r * 0.24) + '" ry="' + n1(r * 0.38) +
          '" fill="#ffffff" opacity=".55"/>');
      });
      out += "</g>";
    });
  } else if (d.bg === "estrellas") {
    for (i = 0; i < 9; i++) {
      x = W * (0.09 + i * 0.1025);
      y = DH * (0.1 + ((i * 37) % 3) * 0.07);
      out += scenePiece("Estrella colgante", '<path d="M' + n1(x) + ' 0 V' + n1(y - 14) +
        '" stroke="rgba(23,63,95,.45)" stroke-width="2.2" stroke-dasharray="4 4"/>' +
        '<polygon class="twinkle" style="animation-delay:' + (i * 0.23).toFixed(2) +
        's" points="' + starPoints(x, y, clamp(g.chickW * 0.3, 13, 26),
          clamp(g.chickW * 0.14, 6, 12)) +
        '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.6" stroke-linejoin="round"/>');
    }
  } else if (d.bg === "flores") {
    var cols2 = ["#ff8fab", "#ffd93b", "#b388e6", "#ff5d8f", "#ffffff"];
    out += scenePiece("Guirnalda de flores", '<path d="M' + n1(W * 0.04) + ' ' + n1(DH * 0.05) + ' Q' +
      n1(W * 0.5) + ' ' + n1(DH * 0.24) + ' ' + n1(W * 0.96) + ' ' +
      n1(DH * 0.05) + '" fill="none" stroke="#2e8b57" stroke-width="4" stroke-linecap="round"/>');
    for (i = 0; i < 13; i++) {
      var t2 = (i + 0.5) / 13;
      x = W * (0.04 + 0.92 * t2);
      y = DH * 0.05 + DH * 0.19 * 2 * t2 * (1 - t2) * 0.5 + DH * 0.045 * Math.sin(t2 * Math.PI);
      var fr = clamp(g.chickW * 0.17, 8, 15), fc = cols2[i % cols2.length];
      for (var pet = 0; pet < 5; pet++) {
        var ang = pet / 5 * Math.PI * 2;
        out += scenePiece("Pétalo", '<circle cx="' + n1(x + Math.cos(ang) * fr * 0.72) + '" cy="' +
          n1(y + Math.sin(ang) * fr * 0.72) + '" r="' + n1(fr * 0.58) +
          '" fill="' + fc + '" stroke="' + INK + '" stroke-width="2"/>');
      }
      out += scenePiece("Centro de la flor", '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' +
        n1(fr * 0.42) + '" fill="#ffd93b" stroke="' + INK + '" stroke-width="2"/>');
    }
  } else if (d.bg === "copos") {
    for (i = 0; i < 12; i++) {
      x = W * (0.07 + ((i * 29) % 87) / 100);
      y = DH * (0.07 + ((i * 41) % 34) / 100);
      var fr2 = clamp(g.chickW * (0.2 + (i % 3) * 0.07), 10, 24);
      out += '<g class="twinkle" style="animation-delay:' + (i * 0.31).toFixed(2) +
        's" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity=".92">';
      for (var arm = 0; arm < 3; arm++) {
        var a2 = arm * Math.PI / 3 + 0.4;
        out += scenePiece("Brazo del copo", '<path d="M' + n1(x - Math.cos(a2) * fr2) + ' ' +
          n1(y - Math.sin(a2) * fr2) + ' L' + n1(x + Math.cos(a2) * fr2) +
          ' ' + n1(y + Math.sin(a2) * fr2) + '"/>');
      }
      out += '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="3.4" fill="#bdeffd" stroke="none"/></g>';
    }
  } else if (d.bg === "arcoiris") {
    var cx2 = W * 0.5, cy2 = FT + DH * 0.02;
    var bands = ["#e63946", "#f28c28", "#ffd93b", "#4caf2e", "#2b84d8", "#9b72cf"];
    bands.forEach(function (col, bi) {
      var r3 = W * (0.42 - bi * 0.032);
      out += scenePiece("Arcoíris", '<path d="M' + n1(cx2 - r3) + ' ' + n1(cy2) + ' A' + n1(r3) + ' ' +
        n1(r3 * 0.72) + ' 0 0 1 ' + n1(cx2 + r3) + ' ' + n1(cy2) +
        '" fill="none" stroke="' + col + '" stroke-width="' +
        n1(W * 0.03) + '" opacity=".75"/>');
    });
    out += cloudAt(cx2 - W * 0.42, cy2 - DH * 0.03, Math.min(0.8, W / 620)) +
      cloudAt(cx2 + W * 0.42, cy2 - DH * 0.03, Math.min(0.8, W / 620));
  }
  return out;
}
/* Objetos colocados: mismo suelo en cono y profundidad que los
   muebles, para que el pollito pase por delante y por detrás.
   El ancla (base central) la comparten el dibujo y el asiento:
   si el objeto se mueve o crece, su sitio para sentarse va
   exactamente con él. */
function sceneObjPoint(obj, w) {
  var p = roomPoint(clamp(obj.u, 0, 1), clamp(obj.v, 0, 1));
  p.x += (obj.u - clamp(obj.u, 0, 1)) * roomGeom.w;
  p.y += (obj.v - clamp(obj.v, 0, 1)) * roomGeom.h;
  p.x = clamp(p.x, -w * 0.3, roomGeom.w + w * 0.3);
  return p;
}
function positionSceneObj(el, obj) {
  var def = sceneObjDef(obj.kind);
  if (!def || !roomGeom) return;
  var html = el.innerHTML;
  var w = furnitureSize({ svg: def.fn }, obj.v, html).width * obj.s;
  var p = sceneObjPoint(obj, w);
  el.style.width = w + "px";
  el.style.zIndex = def.flat ? "6" :
    String(9 + Math.round(isoDepth(obj.u, obj.v) * 100));
  el.style.transform = "translate(" + p.x + "px," + p.y +
    "px) translate(-50%,-100%) rotate(" + (obj.rot || 0) +
    "deg) scaleX(" + (obj.flip ? -1 : 1) + ")";
}
function buildSceneObjects(zoneId) {
  var host = document.getElementById("actors");
  if (!host) return;
  host.querySelectorAll(".scene-obj").forEach(function (el) { el.remove(); });
  var d = sceneZoneData(zoneId);
  if (!d || !roomGeom) return;
  d.objects.forEach(function (obj) {
    var def = sceneObjDef(obj.kind);
    if (!def) return;
    var el = document.createElement("div");
    el.className = "scene-obj" + (def.flat ? " flat-obj" : "") +
      (sceneSelectionIs("added:" + obj.id, zoneId) ? " selected" : "");
    el.dataset.sceneObj = obj.id;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = volumeSVG(def.fn(), 0.95);
    host.appendChild(el);
    positionSceneObj(el, obj);
  });
}
/* Asientos de los objetos añadidos en la sala actual (los de
   la escena fija y los de tus retoques admin): posición,
   tamaño, giro y volteo del objeto mandan también al sentarse. */
function sceneEditorSeatSpots() {
  var out = [], d = sceneZoneData(me.zone);
  if (!d || !roomGeom) return out;
  d.objects.forEach(function (obj) {
    var def = sceneObjDef(obj.kind);
    if (!def) return;
    var spec = FURN_FIT[def.fn.name];
    if (!spec || !spec.seat) return;
    if (!def._seatHtml) def._seatHtml = def.fn();
    var w = furnitureSize({ svg: def.fn }, obj.v,
      def._seatHtml).width * obj.s;
    var p = sceneObjPoint(obj, w);
    out = out.concat(seatSpotsOf(obj.u, obj.v, def._seatHtml,
      { svg: def.fn }, null, {
        key: "added:" + obj.id, anchorX: p.x, anchorY: p.y,
        s: obj.s, rot: obj.rot || 0, flip: obj.flip === true
      }));
  });
  return out;
}

/* ---------- Carteles y respawns editables (v3.2.0) ----------
   Carteles de lugares: ENTRA/SALIR de puertas, destinos de
   caminos y laterales, nombre de la sala, nombre de cada
   edificio y carteles de juegos (estos últimos ya eran muebles
   movibles; ahora se listan con su nombre en «Carteles»).
   Respawns: dónde apareces al llegar a cada sala por cada
   puerta, camino, borde lateral o viaje general (mapa). Se
   guardan con la escena de la sala de llegada y solo mandan
   con el modo admin activo, como el resto del editor. */
var SCENE_DOOR_RESPAWNS = [
  ["tiendas", "tienda", 11, 66], ["tiendas", "mascotasInt", 11, 66],
  ["tienda", "tiendas", 14.5, 70], ["mascotasInt", "tiendas", 50, 70],
  ["cafe", "tiendas", 85.5, 70], ["tiendas", "cafe", 13, 68],
  ["plaza", "disco", 16, 66], ["disco", "plaza", 84, 70],
  ["plaza", "biblioteca", 11, 66], ["biblioteca", "plaza", 16, 70],
  ["montana", "refugio", 14, 68], ["refugio", "montana", 22, 70],
  ["refugio", "agencia", 14, 68], ["agencia", "refugio", 74, 68],
  ["faro", "faroInt", 16, 72], ["faroInt", "faro", 17.5, 70],
  ["nido", "plaza", 50, 86], ["nido", "jardin", 58, 72],
  ["jardin", "nido", 58, 68]
];
function sceneRespawnFor(from, to) {
  var d = sceneZoneData(to);
  if (!d || !d.respawns) return null;
  return d.respawns[from + ">" + to] || null;
}
function sceneRespawnList(zoneId) {
  var out = [], seen = {};
  function push(from, kind, x, y) {
    var key = from + ">" + zoneId;
    if (seen[key]) return;
    seen[key] = 1;
    out.push({ key: key, from: from, kind: kind, x: x, y: y,
      name: "📍 Llegada desde " +
        (from === "mapa" ? "el mapa (viaje general)"
          : (ZONE_LABEL[from] || from)) + " · " + kind });
  }
  SCENE_DOOR_RESPAWNS.forEach(function (r) {
    if (r[1] === zoneId) push(r[0], "puerta", r[2], r[3]);
  });
  if (typeof PATH_EXITS !== "undefined")
    Object.keys(PATH_EXITS).forEach(function (from) {
      PATH_EXITS[from].forEach(function (ex) {
        if (ex.to !== zoneId) return;
        var minY = ZONES[zoneId].minY;
        push(from, "camino", ex.spawn.x,
          ex.spawn.y === null ? minY + 2 : ex.spawn.y);
      });
    });
  if (typeof ZONES !== "undefined")
    Object.keys(ZONES).forEach(function (from) {
      var z = ZONES[from];
      if (z.left === zoneId)
        push(from, "borde izquierdo", 93.5,
          ZONES[zoneId].minY + (94 - ZONES[zoneId].minY) / 2);
      if (z.right === zoneId)
        push(from, "borde derecho", 6.5,
          ZONES[zoneId].minY + (94 - ZONES[zoneId].minY) / 2);
    });
  push("mapa", "general", 50, 86);
  return out;
}
function sceneRespawnPoint(zoneId, key) {
  var found = null;
  sceneRespawnList(zoneId).forEach(function (r) {
    if (r.key === key) found = r;
  });
  if (!found) return null;
  var ov = sceneRespawnFor(found.from, zoneId);
  return { key: key, from: found.from, kind: found.kind,
    name: found.name, x: ov ? ov.x : found.x, y: ov ? ov.y : found.y,
    defX: found.x, defY: found.y, edited: !!ov };
}
function sceneSignList(zoneId) {
  var out = [{ key: "sign:zone", html: "#zoneSign",
    name: "🪧 Cartel del lugar (nombre de la sala)",
    text: (typeof ZONES !== "undefined" && ZONES[zoneId])
      ? ZONES[zoneId].name : zoneId }];
  (SCENE_BUILDINGS[zoneId] || []).forEach(function (b) {
    var slug = b.key.slice("building:".length);
    var label = b.name.replace(/^🏠 Edificio /, "");
    out.push({ key: "sign:nombre-" + slug,
      name: "🪧 Cartel " + label.toUpperCase(),
      text: label.toUpperCase() });
    out.push({ key: "sign:entra-" + slug,
      name: "🪧 ENTRA · " + label, text: "ENTRA ↓" });
  });
  var interior = { cafe: 1, disco: 1, biblioteca: 1, tienda: 1,
    mascotasInt: 1, faroInt: 1, refugio: 1, agencia: 1 };
  if (interior[zoneId])
    out.push({ key: "sign:salir", name: "🪧 SALIR (puerta)",
      text: "← SALIR" });
  if (zoneId === "faro")
    out.push({ key: "sign:entra-faro", name: "🪧 ENTRA · Faro",
      text: "ENTRA ↓" });
  if (zoneId === "jardin")
    out.push({ key: "sign:entra-nido", name: "🪧 DENTRO · Nido",
      text: "DENTRO ↓" });
  if (zoneId === "nido")
    out.push({ key: "sign:salir-plaza", name: "🪧 SALIR → Plaza",
      text: "SALIR → Plaza" });
  if (zoneId === "muelle") {
    out.push({ key: "sign:ofertas", name: "🪧 OFERTAS · Barco",
      text: "OFERTAS ↓" });
    out.push({ key: "sign:nombre-muelle", name: "🪧 Cartel EL MUELLE",
      text: "EL MUELLE" });
  }
  if (zoneId === "playa")
    out.push({ key: "sign:nombre-playa", name: "🪧 Cartel LA PLAYA",
      text: "LA PLAYA" });
  if (typeof PATH_EXITS !== "undefined")
    (PATH_EXITS[zoneId] || []).forEach(function (ex) {
      if (ex.dir !== "up" && ex.dir !== "down") return;
      var short = { pista: "PISTA HIELO", circuito: "CARRERAS",
        tiendas: "TIENDAS" }[ex.to] ||
        (ZONE_LABEL[ex.to] || ex.to).toUpperCase();
      out.push({ key: "sign:destino-" + ex.to + "-" + ex.dir,
        name: "🪧 Destino " + short,
        text: zoneId === "bosque" && ex.dir === "down"
          ? "↓ " + short
          : ex.dir === "up" ? "↑ " + short : short + " ↓" });
    });
  if (typeof ZONES !== "undefined" && ZONES[zoneId]) {
    var z = ZONES[zoneId];
    var lp = typeof pathExitFor === "function"
      ? pathExitFor(zoneId, "left") : null;
    var rp = typeof pathExitFor === "function"
      ? pathExitFor(zoneId, "right") : null;
    var leftTo = z.left || (lp && lp.to);
    var rightTo = z.right || (rp && rp.to);
    function sideShort(to) {
      return { pista: "PISTA HIELO", circuito: "CARRERAS",
        tiendas: "TIENDAS" }[to] ||
        (ZONE_LABEL[to] || to).toUpperCase();
    }
    if (leftTo)
      out.push({ key: "sign:lado-izquierda", html: "#exitSignLeft",
        name: "🪧 Destino izquierda · " + sideShort(leftTo),
        text: "← " + sideShort(leftTo) });
    if (rightTo)
      out.push({ key: "sign:lado-derecha", html: "#exitSignRight",
        name: "🪧 Destino derecha · " + sideShort(rightTo),
        text: sideShort(rightTo) + " →" });
  }
  return out;
}
function sceneSignDef(zoneId, key) {
  var found = null;
  sceneSignList(zoneId).forEach(function (sg) {
    if (sg.key === key) found = sg;
  });
  return found;
}
/* Carteles HTML (nombre de la sala y destinos laterales):
   mismo retoque que los dibujados, con transform CSS */
function applySceneHtmlSigns(zoneId) {
  if (!roomGeom) return;
  [["#zoneSign", "sign:zone", "translateX(-50%)"],
   ["#exitSignLeft", "sign:lado-izquierda", ""],
   ["#exitSignRight", "sign:lado-derecha", ""]].forEach(function (cfg) {
    var el = document.querySelector(cfg[0]);
    if (!el) return;
    var t = sceneTransformFor(zoneId, cfg[1]);
    if (sceneHidden(zoneId, cfg[1])) {
      el.style.display = "none";
      el.dataset.sceneHiddenByEditor = "1";
    } else if (el.dataset.sceneHiddenByEditor) {
      el.style.display = "";
      delete el.dataset.sceneHiddenByEditor;
    }
    el.style.transformOrigin = "50% 50%";
    el.style.transform = cfg[2] + (t
      ? " translate(" + t.dx * roomGeom.w + "px," +
        t.dy * roomGeom.h + "px) rotate(" + t.rot + "deg) scale(" +
        ((t.flip ? -1 : 1) * t.s) + "," + t.s + ")"
      : "");
  });
}
function applySceneHtmlSignTexts(zoneId) {
  [["#zoneSign", "sign:zone"],
   ["#exitSignLeft", "sign:lado-izquierda"],
   ["#exitSignRight", "sign:lado-derecha"]].forEach(function (cfg) {
    var el = document.querySelector(cfg[0]);
    if (!el) return;
    if (el.dataset.sceneDefZone !== zoneId) {
      el.dataset.sceneDef = el.textContent;
      el.dataset.sceneDefZone = zoneId;
    }
    var d = sceneZoneData(zoneId);
    var txt = d && d.signTexts ? d.signTexts[cfg[1]] : "";
    el.textContent = txt || el.dataset.sceneDef || el.textContent;
  });
}
/* Marcadores de respawn en el suelo, solo editando esta sala */
function buildSceneRespawnMarkers() {
  var stage = document.getElementById("stage");
  if (!stage) return;
  stage.querySelectorAll(".scene-respawn-marker")
    .forEach(function (el) { el.remove(); });
  if (typeof sceneEditorOpen === "undefined" || !sceneEditorOpen ||
      !sceneEditorActive() || sceneEditorZone !== me.zone || !roomGeom)
    return;
  sceneRespawnList(me.zone).forEach(function (r) {
    var pt = sceneRespawnPoint(me.zone, r.key);
    var el = document.createElement("div");
    el.className = "scene-respawn-marker" +
      (sceneEditorSel === "respawn:" + r.key ? " selected" : "");
    el.dataset.respawn = r.key;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = "<b>📍 " + escapeHtml(r.from === "mapa"
      ? "Mapa" : (ZONE_LABEL[r.from] || r.from)) + "</b><i></i>";
    stage.appendChild(el);
    positionSceneRespawnMarker(el, pt);
  });
}
function positionSceneRespawnMarker(el, pt) {
  if (!el || !pt || !roomGeom) return;
  var p = roomProject(pt.x, pt.y, me.zone);
  el.style.left = p.x + "px";
  el.style.top = p.y + "px";
  el.style.zIndex = String(88 + Math.round(clamp(pt.y, 0, 100) / 10));
}


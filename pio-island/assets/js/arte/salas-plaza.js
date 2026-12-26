"use strict";
/* Pio Island · arte de salas: suelo en cono, Plaza, Biblioteca y Cafeteria
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Salas en tercera persona: suelo en cono ----------
   El fondo sigue arriba (paredes, edificios, bosque) y el suelo
   es un trapecio en perspectiva que aprovecha casi todo el
   escenario: estrecho al fondo, junto a la pared, y ancho
   delante, de borde a borde, como en Club Penguin. Nada de
   diagonal isométrica: los laterales convergen simétricos
   hacia el fondo y las filas se juntan al alejarse. Las
   coordenadas lógicas NO cambian (x 5..95, y minY..94): u/v
   las normalizan y la proyección en cono las lleva a pantalla,
   con los pollitos más pequeños al fondo y más grandes
   delante. Multijugador, obstáculos, asientos y guardados
   quedan igual; tocar el suelo invierte la misma proyección. */
var roomGeom = null;
var currentSceneryZone = "plaza";
function zoneSpan(zoneId) { return 94 - ZONES[zoneId || me.zone].minY; }
function roomUV(x, y, zoneId) {
  var z = ZONES[zoneId || me.zone];
  return { u: (x - 5) / 90, v: (y - z.minY) / (94 - z.minY) };
}
/* El cono del suelo en píxeles de la sala: fondo estrecho
   pegado a la pared y frente a todo el ancho útil */
function isoAxes(w, floorTop, floorBottom) {
  var FH = floorBottom - floorTop;
  return { cx: w * 0.5, backW: w * 0.76, frontW: w * 0.99,
    backY: floorTop + FH * 0.012, frontY: floorBottom,
    ox: w * 0.12, oy: floorTop + FH * 0.012,
    ex: w * 0.76, ey: 0, sx: -w * 0.115, sy: FH * 0.988 };
}
function isoOf(g) {
  return g.iso || isoAxes(g.w, g.floorTop, g.floorBottom);
}
/* Tramo trasero jugable: la pared del fondo y todo lo apoyado
   en ella (puertas, estanterías, edificios) vive entre estos
   dos bordes, que son las esquinas traseras del suelo en cono.
   Nada del fondo puede salirse de aquí: fuera queda la pared
   lateral (interiores) o el horizonte (exteriores). */
function backSpan(g) {
  g = g || roomGeom;
  var t = isoOf(g);
  return { l: t.cx - t.backW / 2, r: t.cx + t.backW / 2,
    w: t.backW, cx: t.cx, y: t.backY };
}
function floorWidthAt(v, g) {
  var t = isoOf(g || roomGeom);
  return t.backW + (t.frontW - t.backW) * clamp(v, 0, 1);
}
/* Filas del suelo: juntas al fondo, separadas delante */
function floorF(v) { return Math.pow(clamp(v, 0, 1), 1.18); }
/* Profundidad para ordenar quién va delante: la v del cono */
function isoDepth(u, v) { return clamp(v, 0, 1); }
function roomPoint(u, v) {
  var g = roomGeom, t = isoOf(g), vv = clamp(v, 0, 1);
  return { x: g.ox + t.cx + (u - 0.5) * floorWidthAt(vv, g),
           y: g.oy + t.backY + (t.frontY - t.backY) * floorF(vv),
           scale: 0.72 + 0.46 * vv, u: u, v: v,
           depth: isoDepth(u, v) };
}
function roomProject(x, y, zoneId) { var p = roomUV(x, y, zoneId); return roomPoint(p.u, p.v); }
function roomInverse(px, py) {
  var g = roomGeom, z = ZONES[me.zone], t = isoOf(g);
  var fy = (py - g.oy - t.backY) / (t.frontY - t.backY);
  var v = fy <= 0 ? fy : Math.pow(fy, 1 / 1.18);
  var u = 0.5 + (px - g.ox - t.cx) / floorWidthAt(v, g);
  return { x: 5 + 90 * u, y: z.minY + (94 - z.minY) * v, u: u, v: v,
           depth: isoDepth(u, v) };
}
function n1(v) { return Math.round(v * 10) / 10; }

/* ---------- Relieve jugable de los nidos DE LUJO 👑 ----------
   La segunda planta y las escaleras no son un
   dibujo en la pared: son suelo de verdad, con altura. Una
   sola función dice cuánto sube el suelo en cada punto
   (u,v) del nido —0 en la planta baja, 1 en la segunda
   planta— y la usan el dibujo del palacio, los pollitos,
   las mascotas, los muebles y los asientos, así todo apoya
   donde se ve. Es cálculo local de cada pantalla: quien
   visita tu palacio ve el mismo relieve sin tocar el
   protocolo. Disposición, pensada para caminarla:
   - segunda planta al fondo a la izquierda, con barandilla
     delante y a la derecha (salvo la llegada de la escalera);
   - escalera ancha a su derecha, bajando hacia delante,
     con descansillo arriba y pasamanos a los dos lados;
   - delante, suelo llano y libre;
   - pasillo libre a la derecha hasta la puerta. */
var NEST_LUX = {
  deckU1: 0.54, deckV1: 0.36,           /* segunda planta */
  stairU0: 0.54, stairU1: 0.70,         /* escalera */
  stairV0: 0.03, landingV: 0.15, stairV1: 0.64, steps: 7
};
/* ¿Estamos pintando un nido DE LUJO? (propio o de visita) */
function luxuryNestZone(zoneId) {
  return zoneId === "nido" &&
    nestStyle(currentNestData().style).tier === "luxury";
}
function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function nestLuxuryId() {
  if (me.zone !== "nido") return null;
  var st = nestStyle(currentNestData().style);
  return st.tier === "luxury" ? st.id : null;
}
/* Altura del suelo en (u,v): 0 planta baja · 1 segunda planta */
function nestElevationUV(u, v) {
  var L = NEST_LUX;
  if (u <= L.deckU1 && v <= L.deckV1) return 1;
  if (u > L.stairU0 && u <= L.stairU1 && v >= L.stairV0 && v <= L.stairV1) {
    if (v <= L.landingV) return 1;
    /* Cada peldaño es llano y se sube al llegar a su borde,
       como unas escaleras de verdad */
    var t = (v - L.landingV) / (L.stairV1 - L.landingV) * L.steps;
    var i = Math.min(L.steps - 1, Math.floor(t));
    return 1 - (i + smooth01((t - i - 0.45) / 0.55)) / L.steps;
  }
  /* Delante, suelo llano: sin tarima ni altar */
  return 0;
}
function nestElevationAt(x, y) {
  if (!nestLuxuryId()) return 0;
  var p = roomUV(x, y, "nido");
  return nestElevationUV(p.u, p.v);
}
/* La altura en píxeles de pantalla a esa profundidad: la
   segunda planta queda por encima de tu cabeza vista desde
   la planta baja, y las escaleras suben peldaño a peldaño */
function nestElevPx(elev, v) {
  return elev * roomGeom.chickW * 136 / 120 *
    (0.72 + 0.46 * clamp(v, 0, 1)) * 1.14;
}
/* En qué nivel estás o a cuál quieres ir, para rodear por
   la escalera en vez de atravesar la barandilla */
function nestLevelAt(x, y) {
  var p = roomUV(x, y, "nido"), L = NEST_LUX;
  if (p.u <= L.deckU1 && p.v <= L.deckV1) return "deck";
  if (p.u > L.stairU0 && p.u <= L.stairU1 &&
      p.v >= L.stairV0 && p.v <= L.stairV1)
    return p.v <= L.landingV ? "deck" : "stairs";
  return "floor";
}
/* Camino con puntos intermedios cuando el destino está en
   otro nivel: pie de la escalera, descansillo y entrada a
   la segunda planta, en el orden que toque */
function nestRouteTo(tx, ty) {
  if (!nestLuxuryId()) return null;
  var from = nestLevelAt(me.x, me.y), to = nestLevelAt(tx, ty);
  if (from === to) return null;
  var z = ZONES.nido;
  function pt(u, v) { return { x: 5 + 90 * u, y: z.minY + (94 - z.minY) * v }; }
  var bottom = pt(0.62, 0.72), top = pt(0.62, 0.09), deckIn = pt(0.45, 0.09);
  var pts = [];
  if (from === "floor" && to !== "floor") pts.push(bottom);
  if (from === "deck" && to !== "deck") pts.push(deckIn, top);
  if (to === "deck" && from !== "deck") pts.push(top, deckIn);
  if (to === "floor" && from !== "floor") pts.push(bottom);
  pts.push({ x: tx, y: ty });
  return pts;
}
function setMeTarget(tx, ty) {
  var route = nestRouteTo(tx, ty);
  me._route = route;
  if (route && route.length) { me.tx = route[0].x; me.ty = route[0].y; }
  else { me.tx = tx; me.ty = ty; }
}

/* Piezas comunes del fondo */
/* Cada elemento de una escena, independiente: los dibujos de
   las salas marcan cada pieza (torre, ventana, pino, cartel,
   alfombra…) con scenePiece y el editor admin la convierte en
   un elemento propio, seleccionable, movible y eliminable sin
   tocar a las demás. Fuera del editor son solo comentarios en
   el SVG: el dibujo no cambia ni un píxel. */
function scenePiece(name, svg) {
  return "<!--piece:" + String(name || "Elemento").replace(/--/g, "-") +
    "-->" + svg + "<!--/piece-->";
}
function skyAndSnow(id) {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop;
  return '<!--scene-sky-start--><g class="scene-sky-art">' +
    scenePiece("Fondo del cielo", '<defs>' +
    '<linearGradient id="sky' + id + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#4db2ef"/><stop offset=".7" stop-color="#8fd8f2"/><stop offset="1" stop-color="#cdeffd"/></linearGradient>' +
    '<linearGradient id="snow' + id + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9edfb"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#sky' + id + ')"/>') +
    /* Sol sonriente y nubes redondas */
    scenePiece("Sol", '<g transform="translate(' + n1(W * 0.755) + ' ' + n1(DH * 0.13) + ') scale(' + n1(Math.min(1.05, Math.min(W, DH) / 400)) + ')">' +
    '<g class="sun-rays" stroke="#f5b921" stroke-width="7" stroke-linecap="round"><path d="M0 -52 V-38 M0 38 V52 M-52 0 H-38 M38 0 H52 M-37 -37 L-27 -27 M27 27 L37 37 M37 -37 L27 -27 M-27 27 L-37 37"/></g>' +
    '<circle r="34" fill="#ffd93b" stroke="' + INK + '" stroke-width="4"/>' +
    '<circle cx="-11" cy="-4" r="4" fill="' + INK + '"/><circle cx="11" cy="-4" r="4" fill="' + INK + '"/>' +
    '<path d="M-13 9 Q0 20 13 9" fill="none" stroke="' + INK + '" stroke-width="4.5" stroke-linecap="round"/></g>') +
    cloudAt(W * 0.245, DH * 0.12, Math.min(1.0, Math.min(W, DH) / 360)) +
    cloudAt(W * 0.54, DH * 0.09, Math.min(0.8, Math.min(W, DH) / 430)) +
    cloudAt(W * 0.7, DH * 0.22, Math.min(0.62, Math.min(W, DH) / 540)) +
    /* Montañas nevadas al fondo */
    scenePiece("Montaña", '<polygon points="' + W * 0.12 + ',' + FT + ' ' + W * 0.25 + ',' + DH * 0.16 + ' ' + W * 0.4 + ',' + FT + '" fill="#a8cdea"/>') +
    scenePiece("Montaña", '<polygon points="' + W * 0.32 + ',' + FT + ' ' + W * 0.52 + ',' + DH * 0.2 + ' ' + W * 0.7 + ',' + FT + '" fill="#93bde0"/>') +
    scenePiece("Montaña", '<polygon points="' + W * 0.6 + ',' + FT + ' ' + W * 0.76 + ',' + DH * 0.14 + ' ' + W * 0.88 + ',' + FT + '" fill="#a8cdea"/>') +
    scenePiece("Nieve de la montaña", '<polygon points="' + W * 0.21 + ',' + DH * 0.245 + ' ' + W * 0.25 + ',' + DH * 0.16 + ' ' + W * 0.29 + ',' + DH * 0.245 + ' ' + W * 0.268 + ',' + DH * 0.225 + ' ' + W * 0.25 + ',' + DH * 0.25 + ' ' + W * 0.232 + ',' + DH * 0.225 + '" fill="#ffffff"/>') +
    scenePiece("Nieve de la montaña", '<polygon points="' + W * 0.72 + ',' + DH * 0.225 + ' ' + W * 0.76 + ',' + DH * 0.14 + ' ' + W * 0.8 + ',' + DH * 0.225 + ' ' + W * 0.778 + ',' + DH * 0.205 + ' ' + W * 0.76 + ',' + DH * 0.23 + ' ' + W * 0.742 + ',' + DH * 0.205 + '" fill="#ffffff"/>') +
    '</g><!--scene-sky-end-->';
}
function cloudAt(x, y, k) {
  return scenePiece("Nube", '<g class="scene-cloud"><g transform="translate(' + n1(x) + ' ' + n1(y) + ') scale(' + n1(k) + ')" fill="#ffffff" stroke="' + INK + '" stroke-width="3.4">' +
    '<path d="M-46 20 a24 24 0 0 1 -3 -47 a32 32 0 0 1 58 -8 a25 25 0 0 1 8 55 Z"/>' +
    '<path d="M-30 8 Q-12 -2 8 6" fill="none" stroke="#bdeffd" stroke-width="4" stroke-linecap="round" opacity=".8"/></g></g>');
}
function snowSparkles(seed, count) {
  var g = roomGeom, out = "", i;
  for (i = 0; i < count; i++) {
    var fx = ((seed * (i + 3) * 37) % 97) / 97, fy = ((seed * (i + 5) * 53) % 89) / 89;
    var vv = 0.08 + 0.86 * fy;
    out += '<circle class="twinkle" style="animation-delay:' + (i * 0.23).toFixed(2) + 's" cx="' +
      n1(g.w * 0.5 + (fx - 0.5) * floorWidthAt(vv, g) * 0.94) +
      '" cy="' + n1(g.floorTop + vv * (g.h - g.floorTop)) + '" r="' + (2 + (i % 3)) + '" fill="#bfe0ff"/>';
  }
  return scenePiece("Destellos de nieve", out);
}
function pineAt(x, baseY, hgt, dark) {
  var w = hgt * 0.62, c1 = dark ? "#1f6e4a" : "#2e8b57", c2 = dark ? "#27855a" : "#35a065";
  return scenePiece("Pino", '<g><ellipse cx="' + n1(x + w * 0.08) + '" cy="' + n1(baseY + 2) + '" rx="' +
    n1(w * 0.42) + '" ry="' + n1(Math.max(4, hgt * 0.045)) + '" fill="rgba(23,63,95,.18)"/>' +
    '<rect x="' + n1(x - w * 0.05) + '" y="' + n1(baseY - hgt * 0.1) + '" width="' + n1(w * 0.1) + '" height="' + n1(hgt * 0.11) + '" rx="3" fill="#8a5a2b"/>' +
    '<polygon points="' + n1(x) + ',' + n1(baseY - hgt) + ' ' + n1(x + w * 0.36) + ',' + n1(baseY - hgt * 0.55) + ' ' + n1(x - w * 0.36) + ',' + n1(baseY - hgt * 0.55) + '" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<polygon points="' + n1(x) + ',' + n1(baseY - hgt * 0.78) + ' ' + n1(x + w * 0.5) + ',' + n1(baseY - hgt * 0.08) + ' ' + n1(x - w * 0.5) + ',' + n1(baseY - hgt * 0.08) + '" fill="' + c2 + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + n1(x - w * 0.2) + ' ' + n1(baseY - hgt * 0.82) + ' Q' + n1(x) + ' ' + n1(baseY - hgt * 0.92) + ' ' + n1(x + w * 0.2) + ' ' + n1(baseY - hgt * 0.82) +
    ' L' + n1(x + w * 0.1) + ' ' + n1(baseY - hgt * 0.86) + ' Q' + n1(x) + ' ' + n1(baseY - hgt * 0.8) + ' ' + n1(x - w * 0.1) + ' ' + n1(baseY - hgt * 0.86) + ' Z" fill="#ffffff"/>' +
    '<path d="M' + n1(x - w * 0.34) + ' ' + n1(baseY - hgt * 0.3) + ' Q' + n1(x) + ' ' + n1(baseY - hgt * 0.2) + ' ' + n1(x + w * 0.34) + ' ' + n1(baseY - hgt * 0.3) +
    '" fill="none" stroke="#ffffff" stroke-width="' + n1(hgt * 0.045) + '" stroke-linecap="round" opacity=".9"/>' +
    '<polygon points="' + n1(x) + ',' + n1(baseY - hgt * 0.98) + ' ' + n1(x + w * 0.47) + ',' +
    n1(baseY - hgt * 0.1) + ' ' + n1(x + w * 0.12) + ',' + n1(baseY - hgt * 0.1) +
    '" fill="rgba(10,50,35,.16)"/></g>');
}
function bunting(x0, x1, y, sag, size) {
  var cols = ["#e63946", "#ffd93b", "#2b84d8", "#4caf2e", "#ff5d8f"], out =
    '<g class="scene-bunting"><path d="M' + n1(x0) + ' ' + n1(y) + ' Q' + n1((x0 + x1) / 2) + ' ' + n1(y + sag * 2) + ' ' + n1(x1) + ' ' + n1(y) +
    '" fill="none" stroke="' + INK + '" stroke-width="2.6"/>';
  for (var i = 0; i < 9; i++) {
    var t = (i + 0.5) / 9, bx = x0 + (x1 - x0) * t, by = y + sag * 2 * 2 * t * (1 - t);
    out += '<polygon points="' + n1(bx - size * 0.42) + ',' + n1(by) + ' ' + n1(bx + size * 0.42) + ',' + n1(by) + ' ' +
      n1(bx) + ',' + n1(by + size) + '" fill="' + cols[i % cols.length] + '" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>';
  }
  return scenePiece("Banderines", out + "</g>");
}

/* Reloj con la hora real de tu dispositivo: las agujas se dibujan
   con la hora del momento y un temporizador las mantiene al día
   mientras estás en la sala (torre de la Plaza y pared de la
   Cafetería comparten las mismas clases). */
function clockHands(cx, cy, r) {
  var now = new Date();
  var sec = now.getSeconds(), min = now.getMinutes() + sec / 60;
  var hour = (now.getHours() % 12) + min / 60;
  function hand(kind, angle, len, width, color) {
    return '<line class="clock-hand" data-kind="' + kind + '" data-cx="' + n1(cx) + '" data-cy="' + n1(cy) +
      '" x1="' + n1(cx) + '" y1="' + n1(cy) + '" x2="' + n1(cx) + '" y2="' + n1(cy - len) +
      '" stroke="' + color + '" stroke-width="' + n1(width) + '" stroke-linecap="round" transform="rotate(' +
      n1(angle) + ' ' + n1(cx) + ' ' + n1(cy) + ')"/>';
  }
  var ticks = "";
  for (var i = 0; i < 12; i++) {
    var a = i * Math.PI / 6, big = i % 3 === 0;
    ticks += '<circle cx="' + n1(cx + Math.sin(a) * r * 0.8) + '" cy="' + n1(cy - Math.cos(a) * r * 0.8) +
      '" r="' + n1(r * (big ? 0.075 : 0.045)) + '" fill="' + INK + '"/>';
  }
  return ticks +
    hand("h", hour * 30, r * 0.52, Math.max(3, r * 0.11), INK) +
    hand("m", min * 6, r * 0.76, Math.max(2.4, r * 0.08), INK) +
    hand("s", sec * 6, r * 0.84, Math.max(1.6, r * 0.045), "#e63946") +
    '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r * 0.1) + '" fill="#ffd93b" stroke="' + INK + '" stroke-width="2"/>';
}
function updateClockHands() {
  /* Sin mirar la sala (pestaña oculta o ventana abierta) el
     reloj no se redibuja: al volver se pone al día solo */
  if (!entered || document.hidden || perfRefreshWindowState()) return;
  var now = new Date();
  var sec = now.getSeconds(), min = now.getMinutes() + sec / 60;
  var hour = (now.getHours() % 12) + min / 60;
  var angles = { h: hour * 30, m: min * 6, s: sec * 6 };
  document.querySelectorAll(".clock-hand").forEach(function (el) {
    el.setAttribute("transform", "rotate(" + angles[el.dataset.kind].toFixed(1) +
      " " + el.dataset.cx + " " + el.dataset.cy + ")");
  });
}
setInterval(updateClockHands, 1000);

/* Letrero luminoso de puerta: «ENTRA ↓» en los edificios a los
   que se puede entrar y «← SALIR» en las puertas de salida de
   los interiores. Mismo estilo en toda la isla, con un brillo
   suave que pulsa (se apaga con «sin animaciones»). */
/* Carteles de lugares editables en el editor admin: cada uno
   lleva su clave estable (sign:...) y su retoque —mover, girar,
   escalar y texto— se guarda con el resto de la escena de la
   sala, solo en este dispositivo y solo activo con admin. */
function sceneSignText(key, label) {
  if (!key || typeof sceneZoneData !== "function") return label;
  var d = sceneZoneData(currentSceneryZone);
  var t = d && d.signTexts ? d.signTexts[key] : "";
  return t ? String(t) : label;
}
function sceneSignTransformAttr(key, cx, cy) {
  if (!key || typeof sceneTransformFor !== "function") return "";
  var t = sceneTransformFor(currentSceneryZone, key);
  return (t ? ' transform="' + sceneSvgTransformValue(t, cx, cy) + '"'
    : "") + (typeof sceneHidden === "function"
      ? sceneHiddenAttr(currentSceneryZone, key) : "");
}
function entraSign(cx, cy, label, bg, key) {
  var g = roomGeom, fs = clamp(g.chickW * 0.31, 12, 21);
  label = sceneSignText(key, label);
  var w = fs * (label.length * 0.62 + 1.5), h = fs * 1.5;
  var bs = backSpan(g);
  cx = clamp(cx, bs.l + w / 2 + 2, bs.r - w / 2 - 2);
  return '<g class="entra-sign"' + (key
    ? ' data-scene-sign="' + key + '" data-cx="' + n1(cx) +
      '" data-cy="' + n1(cy) + '"' + sceneSignTransformAttr(key, cx, cy)
    : "") + '>' + '<rect x="' + n1(cx - w / 2 + 2) + '" y="' +
    n1(cy - h / 2 + 4) + '" width="' + n1(w) + '" height="' + n1(h) +
    '" rx="' + n1(h / 2) + '" fill="rgba(23,45,66,.34)"/>' +
    '<rect class="entra-pill" x="' + n1(cx - w / 2) + '" y="' + n1(cy - h / 2) +
    '" width="' + n1(w) + '" height="' + n1(h) + '" rx="' + n1(h / 2) + '" fill="' + bg +
    '" stroke="#ffffff" stroke-width="3"/>' +
    '<rect x="' + n1(cx - w / 2 + 4) + '" y="' + n1(cy - h / 2 + 3) +
    '" width="' + n1(w - 8) + '" height="' + n1(h * 0.42) + '" rx="' + n1(h * 0.21) +
    '" fill="rgba(255,255,255,.22)"/>' +
    '<text x="' + n1(cx) + '" y="' + n1(cy + fs * 0.36) + '" text-anchor="middle" ' +
    'font-family="Fredoka,sans-serif" font-weight="700" letter-spacing=".8" font-size="' + n1(fs) +
    '" fill="#ffffff">' + escapeHtml(label) + '</text></g>';
}
/* Dónde va la puerta de salida de un interior: dentro del
   tramo trasero, apoyada en el borde del suelo, con sitio
   para su marco y su umbral sin salirse del límite. */
function exitDoorGeom() {
  var g = roomGeom, bs = backSpan(g);
  return { x: bs.l + 10, w: Math.max(g.w * 0.105, 54), base: g.floorTop + 8 };
}
/* Puerta de salida de un interior: arco con ventanita, pomo y
   letrero «← SALIR» encima. x/w/base en píxeles de la sala. */
function exitDoorSVG(x, w, base, color) {
  var g = roomGeom, h = g.chickW * 136 / 120 * 2.25, top = base - h;
  var jamb = Math.max(7, w * 0.13);
  /* Volumen como el pollito: jamba lateral en sombra a la
     derecha, luz en el arco izquierdo, panel sombreado y
     umbral posado en el plano isométrico */
  return scenePiece("Puerta de salida", '<g><ellipse cx="' + n1(x + w / 2 + jamb * 0.4) + '" cy="' +
    n1(base + 5) + '" rx="' + n1(w * 0.62) + '" ry="' + n1(Math.max(5, w * 0.09)) +
    '" fill="rgba(23,63,95,.26)"/>' +
    '<path d="M' + n1(x + w) + ' ' + n1(base) + ' V' + n1(top + w / 2) +
    ' L' + n1(x + w + jamb) + ' ' + n1(top + w / 2 + jamb * 0.7) +
    ' V' + n1(base + jamb * 0.7) + ' Z" fill="' + shadeHex(color, 0.62) +
    '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M' + n1(x) + ' ' + n1(base) + ' V' + n1(top + w / 2) +
    ' A' + n1(w / 2) + ' ' + n1(w / 2) + ' 0 0 1 ' + n1(x + w) + ' ' + n1(top + w / 2) +
    ' V' + n1(base) + ' Z" fill="' + color + '" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M' + n1(x + w * 0.72) + ' ' + n1(top + h * 0.12) +
    ' Q' + n1(x + w * 0.97) + ' ' + n1(top + h * 0.3) + ' ' + n1(x + w * 0.97) +
    ' ' + n1(base) + ' H' + n1(x + w * 0.72) + ' Q' + n1(x + w * 0.84) + ' ' +
    n1(top + h * 0.55) + ' ' + n1(x + w * 0.72) + ' ' + n1(top + h * 0.12) +
    ' Z" fill="rgba(23,63,95,.20)"/>' +
    '<path d="M' + n1(x + 5) + ' ' + n1(base - 4) + ' V' + n1(top + w / 2) +
    ' A' + n1(w / 2 - 5) + ' ' + n1(w / 2 - 5) + ' 0 0 1 ' + n1(x + w * 0.62) +
    ' ' + n1(top + w * 0.16) + '" fill="none" stroke="rgba(255,255,255,.5)"' +
    ' stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M' + n1(x - 8) + ' ' + n1(base + 9) + ' H' + n1(x + w + jamb + 6) +
    ' L' + n1(x + w + jamb - 2) + ' ' + n1(base) + ' H' + n1(x - 2) +
    ' Z" fill="' + shadeHex(color, 0.8) + '" stroke="' + INK +
    '" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle class="win-glass" cx="' + n1(x + w / 2) + '" cy="' + n1(top + h * 0.3) + '" r="' + n1(w * 0.17) +
    '" fill="#bdeffd" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M' + n1(x + w / 2) + ' ' + n1(top + h * 0.3 - w * 0.17) + ' V' + n1(top + h * 0.3 + w * 0.17) +
    ' M' + n1(x + w / 2 - w * 0.17) + ' ' + n1(top + h * 0.3) + ' H' + n1(x + w / 2 + w * 0.17) +
    '" stroke="' + INK + '" stroke-width="2.4"/>' +
    '<circle cx="' + n1(x + w * 0.8) + '" cy="' + n1(top + h * 0.58) + '" r="4.2" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>' +
    '<circle cx="' + n1(x + w * 0.8 - 1.4) + '" cy="' + n1(top + h * 0.58 - 1.4) + '" r="1.5" fill="#fff3b0"/></g>' +
    entraSign(x + w / 2, top - clamp(g.chickW * 0.26, 10.5, 18) * 0.95, "← SALIR", "#155aab", "sign:salir"));
}

/* Edificios de la isla (v2.26.0): 3D pulido y suave, de
   acabado profesional — volumen extruido con luz de arriba a
   la izquierda, degradados, cornisa, pilastras, zócalo de
   piedra, teja con filas, cristal con reflejo y puerta
   rehundida con escalón y faroles. La geometría (x, ancho,
   techo y base) no cambia: entradas, letreros y botones
   invisibles siguen exactamente donde estaban. */
function building(x, w, top, base, wall, roof, sign, signBg, door, enterable) {
  var g = roomGeom, cw = g.chickW, ch = cw * 136 / 120;
  var H = base - top;
  var fs = clamp(cw * 0.31, 12, 27);
  var uid = "bld" + sign.replace(/[^A-Za-z]/g, "");
  var inkSoft = shadeHex(roof, 0.52);
  var winW = Math.min(w * 0.23, cw * 0.78), winH = Math.min(H * 0.4, ch * 1.0);
  var winY = Math.min(top + H * 0.36, base - winH - ch * 0.2);
  function win(wx) {
    var fr = Math.max(3.5, winW * 0.09);
    return '<g>' +
      /* Marco rehundido con sombra interior */
      '<path d="M' + n1(wx - fr) + ' ' + n1(winY + winH + fr * 0.4) + ' V' +
        n1(winY + winW / 2) + ' A' + n1(winW / 2 + fr) + ' ' + n1(winW / 2 + fr) +
        ' 0 0 1 ' + n1(wx + winW + fr) + ' ' + n1(winY + winW / 2) + ' V' +
        n1(winY + winH + fr * 0.4) + ' Z" fill="#f4efe4" stroke="' + inkSoft +
        '" stroke-width="2.4"/>' +
      '<path class="win-glass" d="M' + n1(wx) + ' ' + n1(winY + winH) + ' V' +
        n1(winY + winW / 2) + ' A' + n1(winW / 2) + ' ' + n1(winW / 2) +
        ' 0 0 1 ' + n1(wx + winW) + ' ' + n1(winY + winW / 2) + ' V' +
        n1(winY + winH) + ' Z" fill="url(#' + uid + 'Glass)" stroke="' +
        shadeHex(signBg, 0.72) + '" stroke-width="2.6"/>' +
      '<path d="M' + n1(wx + winW * 0.14) + ' ' + n1(winY + winH * 0.9) + ' L' +
        n1(wx + winW * 0.5) + ' ' + n1(winY + winH * 0.14) + ' L' +
        n1(wx + winW * 0.68) + ' ' + n1(winY + winH * 0.14) + ' L' +
        n1(wx + winW * 0.34) + ' ' + n1(winY + winH * 0.9) +
        ' Z" fill="rgba(255,255,255,.42)"/>' +
      '<ellipse cx="' + n1(wx + winW / 2) + '" cy="' + n1(winY + winH * 0.74) +
        '" rx="' + n1(winW * 0.3) + '" ry="' + n1(winH * 0.18) +
        '" fill="rgba(255,205,110,.34)"/>' +
      '<path d="M' + n1(wx + winW / 2) + ' ' + n1(winY + 3) + ' V' + n1(winY + winH) +
        ' M' + n1(wx + 2) + ' ' + n1(winY + winH * 0.56) + ' H' + n1(wx + winW - 2) +
        '" stroke="rgba(38,64,86,.72)" stroke-width="2.2"/>' +
      /* Alféizar con su sombra y jardinera discreta */
      '<rect x="' + n1(wx - fr - 2) + '" y="' + n1(winY + winH + fr * 0.4) +
        '" width="' + n1(winW + fr * 2 + 4) + '" height="' + n1(Math.max(5, winH * 0.07)) +
        '" rx="2.6" fill="#e9e1cf" stroke="' + inkSoft + '" stroke-width="2.2"/>' +
      '<rect x="' + n1(wx + winW * 0.08) + '" y="' + n1(winY + winH + fr * 0.4 + Math.max(5, winH * 0.07)) +
        '" width="' + n1(winW * 0.84) + '" height="' + n1(Math.max(6, winH * 0.1)) +
        '" rx="3" fill="' + shadeHex(signBg, 0.86) + '"/>' +
      '<circle cx="' + n1(wx + winW * 0.28) + '" cy="' + n1(winY + winH + fr * 0.4 + Math.max(5, winH * 0.07)) +
        '" r="' + n1(winW * 0.11) + '" fill="#4d9e63"/>' +
      '<circle cx="' + n1(wx + winW * 0.52) + '" cy="' + n1(winY + winH + fr * 0.4 + Math.max(4, winH * 0.05)) +
        '" r="' + n1(winW * 0.13) + '" fill="#5cb377"/>' +
      '<circle cx="' + n1(wx + winW * 0.74) + '" cy="' + n1(winY + winH + fr * 0.4 + Math.max(5, winH * 0.07)) +
        '" r="' + n1(winW * 0.11) + '" fill="#4d9e63"/></g>';
  }
  var doorW = Math.min(w * 0.3, cw * 0.82);
  var doorH = Math.min(H - fs * 1.8, ch * 1.52);
  var doorX = x + w / 2 - doorW / 2, doorTop = base - doorH;
  var fx = Math.max(w * 0.07, ch * 0.17), fy = ch * 0.2;
  var roofH = Math.min(H * 0.24, ch * 0.62);
  var roofTop = top - roofH;
  var signW = Math.min(w * 0.9, fs * (sign.length * 0.74 + 2.4));
  var signX = x + w / 2 - signW / 2, signY = top + H * 0.05, signH = fs * 1.65;
  /* Filas de teja sobre la pendiente del tejado */
  var shingles = "";
  for (var r = 1; r <= 3; r++) {
    var ry = roofTop + roofH * r / 4;
    var inset = w * 0.14 * (1 - r / 4) - w * 0.025 * (r / 4);
    shingles += '<path d="M' + n1(x + inset) + ' ' + n1(ry) + ' Q' + n1(x + w / 2) +
      ' ' + n1(ry + roofH * 0.07) + ' ' + n1(x + w - inset) + ' ' + n1(ry) +
      '" fill="none" stroke="rgba(255,255,255,.24)" stroke-width="2.4"/>' +
      '<path d="M' + n1(x + inset) + ' ' + n1(ry + 2.6) + ' Q' + n1(x + w / 2) +
      ' ' + n1(ry + roofH * 0.07 + 2.6) + ' ' + n1(x + w - inset) + ' ' + n1(ry + 2.6) +
      '" fill="none" stroke="rgba(23,45,66,.2)" stroke-width="2.2"/>';
  }
  /* Lamas suaves de la fachada */
  var siding = "";
  for (var sl = 1; sl <= 5; sl++) {
    var sy = top + H * sl / 6;
    siding += '<path d="M' + n1(x + 7) + ' ' + n1(sy) + ' H' + n1(x + w - 7) +
      '" stroke="rgba(38,64,86,.07)" stroke-width="3"/>';
  }
  return '<g data-scene-building="' + sceneBuildingKey(sign) +
    '" data-scene-name="' + sign + '" data-cx="' + n1(x + w / 2) +
    '" data-cy="' + n1((roofTop + base) / 2) + '"' +
    sceneBuildingTransformAttr(sign, x + w / 2, (roofTop + base) / 2) + '>' +
    '<defs>' +
      '<linearGradient id="' + uid + 'Wall" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="' + shadeHex(wall, 1.13) + '"/>' +
        '<stop offset=".55" stop-color="' + wall + '"/>' +
        '<stop offset="1" stop-color="' + shadeHex(wall, 0.88) + '"/></linearGradient>' +
      '<linearGradient id="' + uid + 'Side" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="' + shadeHex(wall, 0.82) + '"/>' +
        '<stop offset="1" stop-color="' + shadeHex(wall, 0.66) + '"/></linearGradient>' +
      '<linearGradient id="' + uid + 'Roof" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + shadeHex(roof, 1.16) + '"/>' +
        '<stop offset="1" stop-color="' + shadeHex(roof, 0.8) + '"/></linearGradient>' +
      '<linearGradient id="' + uid + 'Glass" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#d9f2fc"/><stop offset=".55" stop-color="#9fd4ee"/>' +
        '<stop offset="1" stop-color="#6fb3d9"/></linearGradient>' +
      '<linearGradient id="' + uid + 'Sign" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + shadeHex(signBg, 1.18) + '"/>' +
        '<stop offset="1" stop-color="' + shadeHex(signBg, 0.86) + '"/></linearGradient>' +
      '<linearGradient id="' + uid + 'Door" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="' + shadeHex(door, 1.14) + '"/>' +
        '<stop offset=".6" stop-color="' + door + '"/>' +
        '<stop offset="1" stop-color="' + shadeHex(door, 0.78) + '"/></linearGradient>' +
    '</defs>' +
    /* Sombra suave posada en el suelo */
    '<ellipse cx="' + n1(x + w / 2 + fx * 0.4) + '" cy="' + n1(base + fy * 0.55) +
      '" rx="' + n1(w * 0.58) + '" ry="' + n1(Math.max(7, H * 0.055)) +
      '" fill="rgba(35,63,86,.2)"/>' +
    /* Lateral extruido, en sombra, con su ventana */
    '<polygon points="' + n1(x + w) + ',' + n1(top + 4) + ' ' +
      n1(x + w + fx) + ',' + n1(top + 4 + fy) + ' ' + n1(x + w + fx) + ',' +
      n1(base + fy) + ' ' + n1(x + w) + ',' + n1(base) + '" fill="url(#' + uid +
      'Side)" stroke="' + inkSoft + '" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<polygon points="' + n1(x + w + fx * 0.3) + ',' + n1(top + H * 0.38) + ' ' +
      n1(x + w + fx * 0.76) + ',' + n1(top + H * 0.38 + fy * 0.46) + ' ' +
      n1(x + w + fx * 0.76) + ',' + n1(top + H * 0.38 + fy * 0.46 + winH * 0.5) + ' ' +
      n1(x + w + fx * 0.3) + ',' + n1(top + H * 0.38 + winH * 0.5) +
      '" fill="url(#' + uid + 'Glass)" stroke="' + inkSoft +
      '" stroke-width="2.2" stroke-linejoin="round"/>' +
    /* Cara superior del tejado */
    '<polygon points="' + n1(x + w * 0.14) + ',' + n1(roofTop) + ' ' +
      n1(x + w * 0.86) + ',' + n1(roofTop) + ' ' + n1(x + w * 0.86 + fx) + ',' +
      n1(roofTop + fy) + ' ' + n1(x + w * 0.14 + fx) + ',' + n1(roofTop + fy) +
      '" fill="' + shadeHex(roof, 1.22) + '" stroke="' + inkSoft +
      '" stroke-width="2.6" stroke-linejoin="round"/>' +
    /* Fachada */
    '<rect x="' + n1(x) + '" y="' + n1(top) + '" width="' + n1(w) + '" height="' +
      n1(H) + '" rx="9" fill="url(#' + uid + 'Wall)" stroke="' + inkSoft +
      '" stroke-width="2.8"/>' + siding +
    '<rect x="' + n1(x + w * 0.84) + '" y="' + n1(top + 5) + '" width="' +
      n1(w * 0.16 - 5) + '" height="' + n1(H - 10) + '" rx="7" fill="rgba(38,64,86,.1)"/>' +
    '<rect x="' + n1(x + 5) + '" y="' + n1(top + 5) + '" width="' + n1(w * 0.1) +
      '" height="' + n1(H - 10) + '" rx="7" fill="rgba(255,255,255,.3)"/>' +
    /* Pilastras de las esquinas con capitel y base */
    [x + w * 0.035, x + w * 0.925].map(function (px) {
      return '<rect x="' + n1(px) + '" y="' + n1(top + H * 0.04) + '" width="' +
        n1(w * 0.04) + '" height="' + n1(H * 0.88) + '" rx="3" fill="rgba(255,255,255,.42)"/>' +
        '<rect x="' + n1(px - 2) + '" y="' + n1(top + H * 0.04) + '" width="' +
        n1(w * 0.04 + 4) + '" height="' + n1(Math.max(5, H * 0.035)) +
        '" rx="2.6" fill="rgba(255,255,255,.65)"/>';
    }).join("") +
    /* Zócalo de piedra */
    '<path d="M' + n1(x + 2) + ' ' + n1(base) + ' V' + n1(base - H * 0.09) + ' H' +
      n1(x + w - 2) + ' V' + n1(base) + ' Z" fill="#cfd6d2"/>' +
    '<path d="M' + n1(x + 2) + ' ' + n1(base - H * 0.09) + ' H' + n1(x + w - 2) +
      '" stroke="rgba(255,255,255,.75)" stroke-width="2.6"/>' +
    [0.22, 0.42, 0.62, 0.82].map(function (f) {
      return '<path d="M' + n1(x + w * f) + ' ' + n1(base - H * 0.09) + ' V' +
        n1(base) + '" stroke="rgba(70,92,104,.35)" stroke-width="2.2"/>';
    }).join("") +
    /* Cornisa bajo el tejado, con su sombra */
    '<rect x="' + n1(x - w * 0.018) + '" y="' + n1(top + 2) + '" width="' +
      n1(w * 1.036) + '" height="' + n1(Math.max(7, H * 0.045)) +
      '" rx="3.4" fill="#f4efe4" stroke="' + inkSoft + '" stroke-width="2.4"/>' +
    '<rect x="' + n1(x + 3) + '" y="' + n1(top + 2 + Math.max(7, H * 0.045)) +
      '" width="' + n1(w - 6) + '" height="' + n1(Math.max(4, H * 0.028)) +
      '" fill="rgba(38,64,86,.14)"/>' +
    /* Tejado: pendiente con teja, cumbrera y nieve fina */
    '<polygon points="' + n1(x - w * 0.025) + ',' + n1(top + 6) + ' ' +
      n1(x + w * 0.14) + ',' + n1(roofTop) + ' ' + n1(x + w * 0.86) + ',' +
      n1(roofTop) + ' ' + n1(x + w * 1.025) + ',' + n1(top + 6) +
      '" fill="url(#' + uid + 'Roof)" stroke="' + inkSoft +
      '" stroke-width="2.8" stroke-linejoin="round"/>' + shingles +
    '<rect x="' + n1(x + w * 0.13) + '" y="' + n1(roofTop - Math.max(4, roofH * 0.09)) +
      '" width="' + n1(w * 0.74) + '" height="' + n1(Math.max(6, roofH * 0.15)) +
      '" rx="' + n1(Math.max(3, roofH * 0.07)) + '" fill="' + shadeHex(roof, 0.72) + '"/>' +
    '<path d="M' + n1(x + w * 0.16) + ' ' + n1(roofTop + roofH * 0.1) + ' Q' +
      n1(x + w / 2) + ' ' + n1(roofTop - roofH * 0.05) + ' ' + n1(x + w * 0.84) + ' ' +
      n1(roofTop + roofH * 0.1) + ' Q' + n1(x + w / 2) + ' ' + n1(roofTop + roofH * 0.3) +
      ' ' + n1(x + w * 0.16) + ' ' + n1(roofTop + roofH * 0.1) +
      ' Z" fill="rgba(255,255,255,.92)"/>' +
    win(x + w * 0.1) + win(x + w * 0.7) +
    /* Puerta rehundida: marco de piedra, hojas con paneles,
       cristal en el arco, tiradores de latón y escalón 3D */
    '<path d="M' + n1(doorX - doorW * 0.13) + ' ' + n1(base) + ' V' +
      n1(doorTop + doorW * 0.5) + ' A' + n1(doorW * 0.63) + ' ' + n1(doorW * 0.63) +
      ' 0 0 1 ' + n1(doorX + doorW * 1.13) + ' ' + n1(doorTop + doorW * 0.5) + ' V' +
      n1(base) + ' Z" fill="#efe8d8" stroke="' + inkSoft + '" stroke-width="2.6"/>' +
    '<path d="M' + n1(doorX) + ' ' + n1(base) + ' V' + n1(doorTop + doorW / 2) +
      ' A' + n1(doorW / 2) + ' ' + n1(doorW / 2) + ' 0 0 1 ' + n1(doorX + doorW) +
      ' ' + n1(doorTop + doorW / 2) + ' V' + n1(base) + ' Z" fill="url(#' + uid +
      'Door)" stroke="' + shadeHex(door, 0.62) + '" stroke-width="2.8"/>' +
    '<path class="win-glass" d="M' + n1(doorX + doorW * 0.16) + ' ' +
      n1(doorTop + doorH * 0.34) + ' V' + n1(doorTop + doorW * 0.5) + ' A' +
      n1(doorW * 0.34) + ' ' + n1(doorW * 0.34) + ' 0 0 1 ' +
      n1(doorX + doorW * 0.84) + ' ' + n1(doorTop + doorW * 0.5) + ' V' +
      n1(doorTop + doorH * 0.34) + ' Z" fill="url(#' + uid + 'Glass)" stroke="' +
      shadeHex(door, 0.62) + '" stroke-width="2.4"/>' +
    '<path d="M' + n1(doorX + doorW / 2) + ' ' + n1(doorTop + doorH * 0.34) + ' V' +
      n1(base) + ' M' + n1(doorX + doorW * 0.12) + ' ' + n1(doorTop + doorH * 0.52) +
      ' H' + n1(doorX + doorW * 0.4) + ' V' + n1(doorTop + doorH * 0.86) + ' H' +
      n1(doorX + doorW * 0.12) + ' Z M' + n1(doorX + doorW * 0.6) + ' ' +
      n1(doorTop + doorH * 0.52) + ' H' + n1(doorX + doorW * 0.88) + ' V' +
      n1(doorTop + doorH * 0.86) + ' H' + n1(doorX + doorW * 0.6) +
      ' Z" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="2.4"/>' +
    '<circle cx="' + n1(doorX + doorW * 0.42) + '" cy="' + n1(base - doorH * 0.42) +
      '" r="3.6" fill="#e8c15a" stroke="#9a7414" stroke-width="1.8"/>' +
    '<circle cx="' + n1(doorX + doorW * 0.58) + '" cy="' + n1(base - doorH * 0.42) +
      '" r="3.6" fill="#e8c15a" stroke="#9a7414" stroke-width="1.8"/>' +
    '<polygon points="' + n1(doorX - doorW * 0.3) + ',' + n1(base + fy * 0.42) + ' ' +
      n1(doorX - doorW * 0.16) + ',' + n1(base) + ' ' + n1(doorX + doorW * 1.16) + ',' +
      n1(base) + ' ' + n1(doorX + doorW * 1.3) + ',' + n1(base + fy * 0.42) +
      '" fill="#e6ddca" stroke="' + inkSoft + '" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="' + n1(doorX - doorW * 0.3) + '" y="' + n1(base + fy * 0.42) +
      '" width="' + n1(doorW * 1.6) + '" height="' + n1(Math.max(4, fy * 0.22)) +
      '" fill="#c9bda2"/>' +
    /* Marquesina lisa con volumen sobre la puerta */
    '<polygon points="' + n1(doorX - doorW * 0.34) + ',' + n1(doorTop - H * 0.015) + ' ' +
      n1(doorX + doorW * 1.34) + ',' + n1(doorTop - H * 0.015) + ' ' +
      n1(doorX + doorW * 1.22) + ',' + n1(doorTop + H * 0.055) + ' ' +
      n1(doorX - doorW * 0.22) + ',' + n1(doorTop + H * 0.055) +
      '" fill="' + shadeHex(roof, 0.92) + '" stroke="' + inkSoft +
      '" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M' + n1(doorX - doorW * 0.22) + ' ' + n1(doorTop + H * 0.055) + ' H' +
      n1(doorX + doorW * 1.22) + '" stroke="rgba(255,255,255,.65)" stroke-width="2.6"/>' +
    /* Faroles a los lados de la puerta */
    [doorX - doorW * 0.42, doorX + doorW * 1.42].map(function (lx) {
      var ly = doorTop + doorH * 0.3;
      return '<circle cx="' + n1(lx) + '" cy="' + n1(ly) + '" r="' + n1(cw * 0.14) +
        '" fill="rgba(255,224,150,.4)"/>' +
        '<rect x="' + n1(lx - cw * 0.055) + '" y="' + n1(ly - cw * 0.09) +
        '" width="' + n1(cw * 0.11) + '" height="' + n1(cw * 0.18) + '" rx="3" ' +
        'fill="#ffe9a8" stroke="#5b4a2a" stroke-width="2.2"/>' +
        '<polygon points="' + n1(lx - cw * 0.085) + ',' + n1(ly - cw * 0.09) + ' ' +
        n1(lx) + ',' + n1(ly - cw * 0.17) + ' ' + n1(lx + cw * 0.085) + ',' +
        n1(ly - cw * 0.09) + '" fill="#5b4a2a"/>';
    }).join("") +
    /* Letrero: placa con degradado, filete interior y tornillos.
       Grupo editable en el editor admin (mover y texto). */
    '<g data-scene-sign="sign:nombre-' +
      sceneBuildingKey(sign).slice("building:".length) +
      '" data-cx="' + n1(x + w / 2) + '" data-cy="' +
      n1(signY + signH / 2) + '"' +
      sceneSignTransformAttr("sign:nombre-" +
        sceneBuildingKey(sign).slice("building:".length),
        x + w / 2, signY + signH / 2) + '>' +
    '<rect x="' + n1(signX + 3) + '" y="' + n1(signY + 4) + '" width="' + n1(signW) +
      '" height="' + n1(signH) + '" rx="' + n1(fs * 0.34) +
      '" fill="rgba(35,63,86,.3)"/>' +
    '<rect x="' + n1(signX) + '" y="' + n1(signY) + '" width="' + n1(signW) +
      '" height="' + n1(signH) + '" rx="' + n1(fs * 0.34) + '" fill="url(#' + uid +
      'Sign)" stroke="' + shadeHex(signBg, 0.62) + '" stroke-width="2.6"/>' +
    '<rect x="' + n1(signX + 4) + '" y="' + n1(signY + 4) + '" width="' +
      n1(signW - 8) + '" height="' + n1(signH - 8) + '" rx="' + n1(fs * 0.26) +
      '" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.8"/>' +
    [signX + 10, signX + signW - 10].map(function (sx) {
      return '<circle cx="' + n1(sx) + '" cy="' + n1(signY + signH / 2) +
        '" r="2.6" fill="rgba(255,255,255,.75)"/>';
    }).join("") +
    '<text x="' + n1(x + w / 2) + '" y="' + n1(signY + fs * 1.2) +
      '" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" ' +
      'letter-spacing="1.2" font-size="' + n1(fs * 0.94) + '" fill="rgba(23,45,66,.45)">' +
      escapeHtml(sceneSignText("sign:nombre-" +
        sceneBuildingKey(sign).slice("building:".length), sign)) + '</text>' +
    '<text x="' + n1(x + w / 2) + '" y="' + n1(signY + fs * 1.14) +
      '" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" ' +
      'letter-spacing="1.2" font-size="' + n1(fs * 0.94) + '" fill="#ffffff">' +
      escapeHtml(sceneSignText("sign:nombre-" +
        sceneBuildingKey(sign).slice("building:".length), sign)) + '</text></g>' +
    (enterable ? entraSign(x + w / 2, base - doorH * 0.66, "ENTRA ↓", signBg, "sign:entra-" + sceneBuildingKey(sign).slice("building:".length)) : "") + '</g>';
}
function sceneryPlaza() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("P");
  /* Torre del reloj en el centro, como el Town */
  var tw = clamp(g.chickW * 1.55, 54, 132), tx = W * 0.5 - tw / 2, tTop = DH * 0.17, tBase = FT + 6;
  s += scenePiece("Torre del reloj", '<defs><linearGradient id="clockWall" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#fff0d4"/><stop offset=".55" stop-color="#ffe3ba"/>' +
      '<stop offset="1" stop-color="#eecfa0"/></linearGradient>' +
      '<linearGradient id="clockRoof" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#4a9ade"/><stop offset="1" stop-color="#1f6cb8"/></linearGradient></defs>' +
    '<ellipse cx="' + n1(tx + tw / 2 + tw * 0.08) + '" cy="' + n1(tBase + DH * 0.03) +
      '" rx="' + n1(tw * 0.62) + '" ry="' + n1(Math.max(6, DH * 0.018)) +
      '" fill="rgba(35,63,86,.2)"/>' +
    '<polygon points="' + n1(tx + tw) + ',' + n1(tTop) + ' ' +
      n1(tx + tw * 1.16) + ',' + n1(tTop + DH * 0.045) + ' ' +
      n1(tx + tw * 1.16) + ',' + n1(tBase + DH * 0.045) + ' ' +
      n1(tx + tw) + ',' + n1(tBase) + '" fill="#dcb985" stroke="#8a6a3c" ' +
      'stroke-width="2.6" stroke-linejoin="round"/>' +
    '<polygon points="' + n1(tx + tw / 2) + ',' + n1(tTop - DH * 0.11) + ' ' +
      n1(tx + tw * 1.12) + ',' + n1(tTop + 4) + ' ' +
      n1(tx + tw * 1.28) + ',' + n1(tTop + 4 + DH * 0.045) + ' ' +
      n1(tx + tw / 2 + tw * 0.16) + ',' + n1(tTop - DH * 0.11 + DH * 0.045) +
      '" fill="#155aab" stroke="#0f4a8a" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<rect x="' + n1(tx) + '" y="' + n1(tTop) + '" width="' + n1(tw) + '" height="' + n1(tBase - tTop) + '" rx="8" fill="url(#clockWall)" stroke="#8a6a3c" stroke-width="2.8"/>' +
    [0.34, 0.52, 0.7].map(function (f) {
      return '<path d="M' + n1(tx + 6) + ' ' + n1(tTop + (tBase - tTop) * f) + ' H' +
        n1(tx + tw - 6) + '" stroke="rgba(138,106,60,.14)" stroke-width="3"/>';
    }).join("") +
    '<rect x="' + n1(tx - tw * 0.04) + '" y="' + n1(tTop + 2) + '" width="' + n1(tw * 1.08) +
      '" height="' + n1(Math.max(6, DH * 0.016)) + '" rx="3.2" fill="#f4efe4" stroke="#8a6a3c" stroke-width="2.2"/>' +
    '<path d="M' + n1(tx + 2) + ' ' + n1(tBase) + ' V' + n1(tBase - (tBase - tTop) * 0.09) +
      ' H' + n1(tx + tw - 2) + ' V' + n1(tBase) + ' Z" fill="#cfd6d2"/>' +
    '<polygon points="' + n1(tx - tw * 0.12) + ',' + n1(tTop + 4) + ' ' + n1(tx + tw / 2) + ',' + n1(tTop - DH * 0.11) + ' ' + n1(tx + tw * 1.12) + ',' + n1(tTop + 4) +
    '" fill="url(#clockRoof)" stroke="#0f4a8a" stroke-width="2.8" stroke-linejoin="round"/>' +
    [0.38, 0.68].map(function (f) {
      var ry = tTop - DH * 0.11 * (1 - f);
      return '<path d="M' + n1(tx + tw * (0.5 - 0.62 * f)) + ' ' + n1(ry) + ' Q' +
        n1(tx + tw / 2) + ' ' + n1(ry + DH * 0.012) + ' ' + n1(tx + tw * (0.5 + 0.62 * f)) +
        ' ' + n1(ry) + '" fill="none" stroke="rgba(255,255,255,.26)" stroke-width="2.4"/>';
    }).join("") +
    '<path d="M' + n1(tx + tw * 0.28) + ' ' + n1(tTop - DH * 0.062) + ' Q' + n1(tx + tw / 2) + ' ' + n1(tTop - DH * 0.1) + ' ' + n1(tx + tw * 0.72) + ' ' + n1(tTop - DH * 0.062) +
    ' L' + n1(tx + tw * 0.6) + ' ' + n1(tTop - DH * 0.045) + ' Q' + n1(tx + tw / 2) + ' ' + n1(tTop - DH * 0.07) + ' ' + n1(tx + tw * 0.4) + ' ' + n1(tTop - DH * 0.045) + ' Z" fill="#ffffff"/>' +
    '<path d="M' + n1(tx + tw / 2) + ' ' + n1(tTop - DH * 0.11) + ' V' + n1(tTop - DH * 0.155) + '" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
    '<polygon points="' + n1(tx + tw / 2) + ',' + n1(tTop - DH * 0.155) + ' ' + n1(tx + tw / 2 + Math.min(W, DH) * 0.045) + ',' + n1(tTop - DH * 0.14) + ' ' +
    n1(tx + tw / 2) + ',' + n1(tTop - DH * 0.122) + '" fill="#e63946" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<circle cx="' + n1(tx + tw / 2) + '" cy="' + n1(tTop + (tBase - tTop) * 0.24) + '" r="' + n1(Math.min(tw * 0.37, DH * 0.085)) + '" fill="#e8c15a" stroke="#9a7414" stroke-width="2.6"/>' +
    '<circle cx="' + n1(tx + tw / 2) + '" cy="' + n1(tTop + (tBase - tTop) * 0.24) + '" r="' + n1(Math.min(tw * 0.34, DH * 0.078)) + '" fill="#fdfbf4" stroke="#8a6a3c" stroke-width="2.4"/>' +
    clockHands(tx + tw / 2, tTop + (tBase - tTop) * 0.24, Math.min(tw * 0.34, DH * 0.078)) +
    '<path d="M' + n1(tx + tw * 0.2) + ' ' + n1(tBase) + ' V' + n1(tBase - (tBase - tTop) * 0.3) + ' A' + n1(tw * 0.3) + ' ' + n1(tw * 0.3) +
    ' 0 0 1 ' + n1(tx + tw * 0.8) + ' ' + n1(tBase - (tBase - tTop) * 0.3) + ' V' + n1(tBase) + ' Z" fill="#efe8d8" stroke="#8a6a3c" stroke-width="2.4"/>' +
    '<path d="M' + n1(tx + tw * 0.26) + ' ' + n1(tBase) + ' V' + n1(tBase - (tBase - tTop) * 0.28) + ' A' + n1(tw * 0.24) + ' ' + n1(tw * 0.24) +
    ' 0 0 1 ' + n1(tx + tw * 0.74) + ' ' + n1(tBase - (tBase - tTop) * 0.28) + ' V' + n1(tBase) + ' Z" fill="#7a4d24" stroke="#54370f" stroke-width="2.6"/>' +
    '<path d="M' + n1(tx + tw / 2) + ' ' + n1(tBase - (tBase - tTop) * 0.16) + ' V' + n1(tBase) +
    '" stroke="rgba(255,255,255,.3)" stroke-width="2.4"/>' +
    '<circle cx="' + n1(tx + tw * 0.44) + '" cy="' + n1(tBase - (tBase - tTop) * 0.14) + '" r="3.2" fill="#e8c15a"/>' +
    '<circle cx="' + n1(tx + tw * 0.56) + '" cy="' + n1(tBase - (tBase - tTop) * 0.14) + '" r="3.2" fill="#e8c15a"/>');
  s += building(W * 0.13, W * 0.245, DH * 0.27, FT + 6, "#dbeafe", "#2b84d8", "BIBLIOTECA", "#155aab", "#6e4a22", true);
  s += building(W * 0.61, W * 0.245, DH * 0.27, FT + 6, "#e6d9fb", "#7d54b8", "DISCOTECA", "#5b2ea6", "#341763", true);
  /* Bombillitas de colores bajo el letrero de la discoteca */
  for (var bulb = 0; bulb < 7; bulb++) {
    var bulbCols = ["#ff5d8f", "#ffd93b", "#5db2f0", "#7ed957", "#ff8fab", "#b388e6", "#ffb52e"];
    s += scenePiece("Bombilla de la discoteca", '<circle class="twinkle" style="animation-delay:' + (bulb * 0.21) + 's" cx="' +
      n1(W * (0.645 + bulb * 0.03)) + '" cy="' + n1(DH * 0.415) + '" r="' + n1(Math.min(W, DH) * 0.011 + 2) +
      '" fill="' + bulbCols[bulb] + '" stroke="' + INK + '" stroke-width="2"/>');
  }
  s += scenePiece("Bola de discoteca", '<text x="' + n1(W * 0.79) + '" y="' + n1(DH * 0.245) + '" text-anchor="middle" font-size="' +
    n1(clamp(Math.min(W, DH) * 0.055, 18, 38)) + '">🪩</text>');
  s += bunting(W * 0.375, W * 0.445, DH * 0.3, DH * 0.035, Math.min(W, DH) * 0.035);
  s += bunting(W * 0.555, W * 0.61, DH * 0.3, DH * 0.035, Math.min(W, DH) * 0.035);
  /* Suelo nevado con plaza de adoquines */
  s += '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#snowP)"/><!--iso-->' +
    '<path d="M0 ' + n1(FT) + ' Q' + n1(W * 0.25) + ' ' + n1(FT - FH * 0.05) + ' ' + n1(W * 0.5) + ' ' + n1(FT) +
    ' Q' + n1(W * 0.75) + ' ' + n1(FT + 6) + ' ' + W + ' ' + n1(FT) + ' V' + n1(FT + FH * 0.09) +
    ' Q' + n1(W * 0.5) + ' ' + n1(FT + FH * 0.15) + ' 0 ' + n1(FT + FH * 0.09) + ' Z" fill="#ffffff"/>' +
    '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.6) + '" rx="' + n1(W * 0.415) + '" ry="' + n1(DFH * 0.36) + '" fill="#c9d9e8" stroke="#9fc6e8" stroke-width="4"/>' +
    '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.6) + '" rx="' + n1(W * 0.335) + '" ry="' + n1(DFH * 0.27) + '" fill="none" stroke="#a9c6de" stroke-width="3.4"/>' +
    '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.6) + '" rx="' + n1(W * 0.225) + '" ry="' + n1(DFH * 0.17) + '" fill="none" stroke="#a9c6de" stroke-width="3.4"/>';
  for (var i = 0; i < 14; i++) {
    var a = i / 14 * Math.PI * 2;
    s += scenePiece("Raya de los adoquines", '<path d="M' + n1(W * 0.5 + Math.cos(a) * W * 0.3) + ' ' + n1(FT + FH * 0.6 + Math.sin(a) * DFH * 0.22) +
      ' L' + n1(W * 0.5 + Math.cos(a) * W * 0.39) + ' ' + n1(FT + FH * 0.6 + Math.sin(a) * DFH * 0.33) + '" stroke="#a9c6de" stroke-width="3"/>');
  }
  s += snowSparkles(7, 16);
  return s + "</svg>";
}

/* ---------- Plaza de tiendas: tienda y mascotas ---------- */
function sceneryTiendas() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("T");
  /* Tres edificios con lógica: la tienda a la izquierda, las
     mascotas en el centro y la cafetería al lado, a la derecha.
     Cada uno se toca para abrir su catálogo o entrar. */
  s += building(W * 0.14, W * 0.235, DH * 0.27, FT + 6, "#ffd9e4", "#e6396b", "TIENDA", "#b01e4b", "#8a5a2b", true);
  s += building(W * 0.3825, W * 0.235, DH * 0.27, FT + 6, "#d9f6f8", "#1f9aaa", "MASCOTAS", "#14707a", "#6e4a22", true);
  s += building(W * 0.625, W * 0.235, DH * 0.27, FT + 6, "#d9f2e2", "#2e8b57", "CAFETERÍA", "#1f6e4a", "#6e4a22", true);
  s += bunting(W * 0.355, W * 0.405, DH * 0.245, DH * 0.03, Math.min(W, DH) * 0.035);
  s += bunting(W * 0.595, W * 0.645, DH * 0.245, DH * 0.03, Math.min(W, DH) * 0.035);
  /* Suelo nevado con calle de adoquines y huellitas hacia mascotas */
  s += '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#snowT)"/><!--iso-->' +
    '<path d="M0 ' + n1(FT) + ' Q' + n1(W * 0.25) + ' ' + n1(FT - FH * 0.05) + ' ' + n1(W * 0.5) + ' ' + n1(FT) +
    ' Q' + n1(W * 0.75) + ' ' + n1(FT + 6) + ' ' + W + ' ' + n1(FT) + ' V' + n1(FT + FH * 0.09) +
    ' Q' + n1(W * 0.5) + ' ' + n1(FT + FH * 0.15) + ' 0 ' + n1(FT + FH * 0.09) + ' Z" fill="#ffffff"/>' +
    '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.62) + '" rx="' + n1(W * 0.415) + '" ry="' + n1(DFH * 0.37) + '" fill="#e8d9e8" stroke="#c9a8d8" stroke-width="4"/>' +
    '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.62) + '" rx="' + n1(W * 0.335) + '" ry="' + n1(DFH * 0.28) + '" fill="none" stroke="#cdb2dd" stroke-width="3.4"/>' +
    '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.62) + '" rx="' + n1(W * 0.225) + '" ry="' + n1(DFH * 0.18) + '" fill="none" stroke="#cdb2dd" stroke-width="3.4"/>';
  for (var i = 0; i < 5; i++) {
    var px = W * (0.42 + i * 0.04), py = FT + FH * (0.88 - i * 0.09);
    s += scenePiece("Huellita en la nieve", '<g fill="#9fd8e8" opacity=".85"><ellipse cx="' + n1(px) + '" cy="' + n1(py) + '" rx="' + n1(W * 0.011) + '" ry="' + n1(DFH * 0.02) + '"/>' +
      '<circle cx="' + n1(px - W * 0.012) + '" cy="' + n1(py - FH * 0.028) + '" r="' + n1(W * 0.005) + '"/>' +
      '<circle cx="' + n1(px) + '" cy="' + n1(py - FH * 0.034) + '" r="' + n1(W * 0.005) + '"/>' +
      '<circle cx="' + n1(px + W * 0.012) + '" cy="' + n1(py - FH * 0.028) + '" r="' + n1(W * 0.005) + '"/></g>');
  }
  s += snowSparkles(11, 16);
  return s + "</svg>";
}


/* ---------- Biblioteca: interior acogedor de cuentos ---------- */
function sceneryBiblioteca() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Pared del fondo", '<defs><linearGradient id="wallB" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#f7e8cb"/><stop offset="1" stop-color="#ecd3a8"/></linearGradient>' +
    '<linearGradient id="floorB" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#b07a42"/><stop offset="1" stop-color="#8a5a2b"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + n1(FT + 2) + '" fill="url(#wallB)"/>');
  /* Papel pintado de estrellitas suaves */
  for (var r = 0; r < 5; r++) for (var c = 0; c < 14; c++) {
    s += scenePiece("Estrellita del papel pintado", '<circle cx="' + n1(W * (0.035 + c * 0.07 + (r % 2) * 0.032)) + '" cy="' + n1(FT * (0.09 + r * 0.17)) +
      '" r="' + n1(Math.min(W, DH) * 0.005 + 1.4) + '" fill="#d9b96a" opacity=".5"/>');
  }
  /* Zócalo de madera oscura */
  s += scenePiece("Friso de madera", '<rect x="0" y="' + n1(FT - DH * 0.11) + '" width="' + W + '" height="' + n1(DH * 0.11 + 2) + '" fill="#7a4d24"/>' +
    '<rect x="0" y="' + n1(FT - DH * 0.11) + '" width="' + W + '" height="7" fill="#5d3c17"/>');
  for (var pp = 1; pp < 14; pp++) {
    s += scenePiece("Panel del friso", '<path d="M' + n1(W * pp / 14) + ' ' + n1(FT - DH * 0.1) + ' V' + n1(FT) + '" stroke="#65401d" stroke-width="3"/>');
  }
  /* Puerta de salida a la Plaza, a la izquierda */
  var dx = backSpan(g).l + 10, dw = Math.max(W * 0.105, 54), dBase = FT + 8, dTop = dBase - g.chickW * 136 / 120 * 2.25;
  s += scenePiece("Puerta de salida", '<g><path d="M' + n1(dx) + ' ' + n1(dBase) + ' V' + n1(dTop + dw / 2) + ' A' + n1(dw / 2) + ' ' + n1(dw / 2) +
    ' 0 0 1 ' + n1(dx + dw) + ' ' + n1(dTop + dw / 2) + ' V' + n1(dBase) + ' Z" fill="#6e4a22" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M' + n1(dx + dw * 0.16) + ' ' + n1(dBase) + ' V' + n1(dTop + dw * 0.62) + ' A' + n1(dw * 0.34) + ' ' + n1(dw * 0.34) +
    ' 0 0 1 ' + n1(dx + dw * 0.84) + ' ' + n1(dTop + dw * 0.62) + ' V' + n1(dBase) + '" fill="none" stroke="#54370f" stroke-width="3.4"/>' +
    '<circle cx="' + n1(dx + dw / 2) + '" cy="' + n1(dTop + dw * 0.72) + '" r="' + n1(dw * 0.21) + '" fill="#bdeffd" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M' + n1(dx + dw / 2) + ' ' + n1(dTop + dw * 0.51) + ' V' + n1(dTop + dw * 0.93) + ' M' + n1(dx + dw * 0.29) + ' ' + n1(dTop + dw * 0.72) +
    ' H' + n1(dx + dw * 0.71) + '" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="' + n1(dx + dw * 0.82) + '" cy="' + n1(dBase - (dBase - dTop) * 0.38) + '" r="4.4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>' +
    '</g>' + entraSign(dx + dw / 2, dTop - clamp(g.chickW * 0.26, 10.5, 18) * 0.95, "← SALIR", "#155aab", "sign:salir"));
  /* Estanterías llenas de libros de colores */
  var bookCols = ["#e63946", "#2b84d8", "#4caf2e", "#ffd93b", "#ff5d8f", "#9b72cf", "#2a9d8f", "#f28c28"];
  function shelfUnit(x, w, seed) {
    var base = FT + 10, top = base - g.chickW * 136 / 120 * 2.65, out = "";
    /* Volumen: lateral en sombra y cara superior con luz */
    out += scenePiece("Estantería (volumen)", '<ellipse cx="' + n1(x + w / 2 + 6) + '" cy="' + n1(base + 5) +
      '" rx="' + n1(w * 0.56) + '" ry="7" fill="rgba(23,63,95,.24)"/>' +
      '<polygon points="' + n1(x + w) + "," + n1(top + 6) + " " +
      n1(x + w + 13) + "," + n1(top + 15) + " " + n1(x + w + 13) + "," +
      n1(base + 6) + " " + n1(x + w) + "," + n1(base) +
      '" fill="#6e4a22" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<polygon points="' + n1(x + 4) + "," + n1(top) + " " + n1(x + w) + "," +
      n1(top) + " " + n1(x + w + 13) + "," + n1(top + 15) + " " +
      n1(x + 17) + "," + n1(top + 15) +
      '" fill="#c98d54" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>');
    out += scenePiece("Estantería (cuerpo)", '<rect x="' + n1(x) + '" y="' + n1(top) + '" width="' + n1(w) + '" height="' + n1(base - top) +
      '" rx="9" fill="#8a5a2b" stroke="' + INK + '" stroke-width="4"/>' +
      '<rect x="' + n1(x + 7) + '" y="' + n1(top + 7) + '" width="' + n1(w - 14) + '" height="' + n1(base - top - 14) + '" fill="#5d3c17"/>');
    var rows = 4, rowH = (base - top - 14) / rows;
    for (var row = 0; row < rows; row++) {
      var shelfY = top + 7 + rowH * (row + 1);
      var bx = x + 13;
      var i = 0;
      while (bx < x + w - 24) {
        var bw = 9 + ((seed + row * 13 + i * 37) % 8);
        var bh = rowH * (0.62 + ((seed + row * 7 + i * 29) % 20) / 100);
        if ((seed + row * 3 + i) % 11 === 5) { bx += bw + 7; i++; continue; } /* hueco con aire */
        var lean = (seed + row + i) % 13 === 7;
        out += scenePiece("Libro", '<rect x="' + n1(bx) + '" y="' + n1(shelfY - 6 - bh) + '" width="' + n1(bw) + '" height="' + n1(bh) +
          '" rx="2.4" transform="rotate(' + (lean ? -9 : 0) + ' ' + n1(bx + bw / 2) + ' ' + n1(shelfY - 6) + ')" fill="' +
          bookCols[(seed + row * 3 + i) % bookCols.length] + '" stroke="' + INK + '" stroke-width="2"/>' +
          '<rect x="' + n1(bx + bw - 3.4) + '" y="' + n1(shelfY - 6 - bh + 2) +
          '" width="3.4" height="' + n1(bh - 3) + '" fill="rgba(23,63,95,.22)"/>' +
          '<path d="M' + n1(bx + 2.4) + ' ' + n1(shelfY - 6 - bh + 6) + ' H' + n1(bx + bw - 2.4) + '" stroke="#ffffff" stroke-width="2.2" opacity=".75"/>');
        bx += bw + 2.6; i++;
      }
      out += scenePiece("Balda", '<rect x="' + n1(x + 9) + '" y="' + n1(shelfY - 7) + '" width="' + n1(w - 18) + '" height="8" rx="3.5" fill="#b07a42" stroke="' + INK + '" stroke-width="2.4"/>');
    }
    /* Remate con nieve de mentira y una plantita */
    out += scenePiece("Remate de la estantería", '<path d="M' + n1(x + 4) + ' ' + n1(top + 3) + ' Q' + n1(x + w / 2) + ' ' + n1(top - DH * 0.022) + ' ' + n1(x + w - 4) + ' ' + n1(top + 3) +
      ' L' + n1(x + w - 12) + ' ' + n1(top + 9) + ' Q' + n1(x + w / 2) + ' ' + n1(top + 1) + ' ' + n1(x + 12) + ' ' + n1(top + 9) + ' Z" fill="#ffffff"/>');
    return scenePiece("Estantería", out);
  }
  var shelfW = clamp(W * 0.145, 62, 156);
  s += shelfUnit(W * 0.398 - shelfW / 2, shelfW, 3) + shelfUnit(W * 0.577 - shelfW / 2, shelfW, 17);
  /* Ventanal con nieve entre las estanterías y la chimenea */
  var ww = clamp(W * 0.105, 50, 118), wx = W * 0.65 - ww / 2, wy = DH * 0.05, wh = Math.min(FT * 0.44, g.chickW * 136 / 120 * 1.9);
  s += scenePiece("Ventanal", '<g><path d="M' + n1(wx) + ' ' + n1(wy + wh) + ' V' + n1(wy + ww / 2) + ' A' + n1(ww / 2) + ' ' + n1(ww / 2) +
    ' 0 0 1 ' + n1(wx + ww) + ' ' + n1(wy + ww / 2) + ' V' + n1(wy + wh) + ' Z" fill="#bdeffd" stroke="' + INK + '" stroke-width="4"/>' +
    pineAt(wx + ww * 0.3, wy + wh * 0.98, wh * 0.56, true) + pineAt(wx + ww * 0.72, wy + wh * 0.98, wh * 0.42, false) +
    '<ellipse cx="' + n1(wx + ww / 2) + '" cy="' + n1(wy + wh) + '" rx="' + n1(ww * 0.52) + '" ry="' + n1(wh * 0.09) + '" fill="#ffffff"/>' +
    '<path d="M' + n1(wx + ww / 2) + ' ' + n1(wy + 5) + ' V' + n1(wy + wh) + ' M' + n1(wx + 4) + ' ' + n1(wy + wh * 0.55) + ' H' + n1(wx + ww - 4) +
    '" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M' + n1(wx - ww * 0.07) + ' ' + n1(wy - 5) + ' Q' + n1(wx + ww * 0.15) + ' ' + n1(wy + wh * 0.42) + ' ' + n1(wx + ww * 0.01) + ' ' + n1(wy + wh * 0.74) +
    ' L' + n1(wx + ww * 0.2) + ' ' + n1(wy + wh * 0.74) + ' Q' + n1(wx + ww * 0.23) + ' ' + n1(wy + wh * 0.3) + ' ' + n1(wx + ww * 0.13) + ' ' + n1(wy - 5) + ' Z" fill="#1f6e4a" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + n1(wx + ww * 1.07) + ' ' + n1(wy - 5) + ' Q' + n1(wx + ww * 0.85) + ' ' + n1(wy + wh * 0.42) + ' ' + n1(wx + ww * 0.99) + ' ' + n1(wy + wh * 0.74) +
    ' L' + n1(wx + ww * 0.8) + ' ' + n1(wy + wh * 0.74) + ' Q' + n1(wx + ww * 0.77) + ' ' + n1(wy + wh * 0.3) + ' ' + n1(wx + ww * 0.87) + ' ' + n1(wy - 5) + ' Z" fill="#1f6e4a" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="' + n1(wx - 6) + '" y="' + n1(wy + wh) + '" width="' + n1(ww + 12) + '" height="9" rx="4.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.8"/></g>');
  /* Chimenea a la derecha, con fuego vivo y reloj encima */
  var fw = clamp(W * 0.125, 68, 140), fx = backSpan(g).r - 16 - fw, fBase = FT + FH * 0.09, fTop = Math.max(FT * 0.36, fBase - g.chickW * 136 / 120 * 2.9);
  s += scenePiece("Reloj de la chimenea", '<circle cx="' + n1(fx + fw / 2) + '" cy="' + n1(DH * 0.09) + '" r="' + n1(Math.min(W, DH) * 0.034) + '" fill="#ffffff" stroke="' + INK + '" stroke-width="3.6"/>' +
    clockHands(fx + fw / 2, DH * 0.09, Math.min(W, DH) * 0.034));
  s += '<g data-scene-name="Chimenea"><ellipse cx="' + n1(fx + fw / 2 + 6) + '" cy="' + n1(fBase + 6) +
    '" rx="' + n1(fw * 0.56) + '" ry="8" fill="rgba(23,63,95,.24)"/>' +
    '<polygon points="' + n1(fx + fw) + "," + n1(fTop + 8) + " " +
    n1(fx + fw + 14) + "," + n1(fTop + 18) + " " + n1(fx + fw + 14) + "," +
    n1(fBase + 7) + " " + n1(fx + fw) + "," + n1(fBase) +
    '" fill="#a8542f" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<rect x="' + n1(fx) + '" y="' + n1(fTop) + '" width="' + n1(fw) + '" height="' + n1(fBase - fTop) + '" rx="10" fill="#c96f4a" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="' + n1(fx + fw * 0.82) + '" y="' + n1(fTop + 5) + '" width="' +
    n1(fw * 0.18 - 5) + '" height="' + n1(fBase - fTop - 10) +
    '" rx="7" fill="rgba(120,52,24,.20)"/>' +
    '<rect x="' + n1(fx + 5) + '" y="' + n1(fTop + 5) + '" width="' +
    n1(fw * 0.13) + '" height="' + n1(fBase - fTop - 10) +
    '" rx="7" fill="rgba(255,255,255,.20)"/>';
  for (var br = 0; br < 5; br++) {
    s += scenePiece("Ladrillos de la chimenea", '<path d="M' + n1(fx + 4) + ' ' + n1(fTop + (fBase - fTop) * (0.15 + br * 0.18)) + ' H' + n1(fx + fw - 4) + '" stroke="#a8542f" stroke-width="3"/>');
  }
  s += '<rect x="' + n1(fx - fw * 0.05) + '" y="' + n1(fTop - 9) + '" width="' + n1(fw * 1.1) + '" height="14" rx="7" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M' + n1(fx) + ' ' + n1(fTop + 9) + ' Q' + n1(fx + fw / 2) + ' ' + n1(fTop + 32) + ' ' + n1(fx + fw) + ' ' + n1(fTop + 9) +
    '" fill="none" stroke="#2e8b57" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="' + n1(fx + fw * 0.25) + '" cy="' + n1(fTop + 18) + '" r="4.5" fill="#e63946"/><circle cx="' + n1(fx + fw * 0.5) + '" cy="' + n1(fTop + 22) +
    '" r="4.5" fill="#ffd93b"/><circle cx="' + n1(fx + fw * 0.75) + '" cy="' + n1(fTop + 18) + '" r="4.5" fill="#2b84d8"/>' +
    '<path d="M' + n1(fx + fw * 0.17) + ' ' + n1(fBase) + ' V' + n1(fBase - (fBase - fTop) * 0.44) + ' A' + n1(fw * 0.33) + ' ' + n1(fw * 0.33) +
    ' 0 0 1 ' + n1(fx + fw * 0.83) + ' ' + n1(fBase - (fBase - fTop) * 0.44) + ' V' + n1(fBase) + ' Z" fill="#4a2c14" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<ellipse class="fire-glow" cx="' + n1(fx + fw / 2) + '" cy="' + n1(fBase - (fBase - fTop) * 0.2) + '" rx="' + n1(fw * 0.42) + '" ry="' + n1((fBase - fTop) * 0.3) + '" fill="#ffb52e"/>' +
     '<path class="flame" d="M' + n1(fx + fw * 0.33) + ' ' + n1(fBase - 10) + ' Q' + n1(fx + fw * 0.36) + ' ' + n1(fBase - (fBase - fTop) * 0.36) + ' ' +
    n1(fx + fw * 0.5) + ' ' + n1(fBase - (fBase - fTop) * 0.54) + ' Q' + n1(fx + fw * 0.64) + ' ' + n1(fBase - (fBase - fTop) * 0.36) + ' ' +
    n1(fx + fw * 0.67) + ' ' + n1(fBase - 10) + ' Q' + n1(fx + fw / 2) + ' ' + n1(fBase - 2) + ' ' + n1(fx + fw * 0.33) + ' ' + n1(fBase - 10) + ' Z" fill="#f28c28"/>' +
    '<path class="flame" style="animation-delay:.18s" d="M' + n1(fx + fw * 0.42) + ' ' + n1(fBase - 9) + ' Q' + n1(fx + fw * 0.44) + ' ' + n1(fBase - (fBase - fTop) * 0.29) + ' ' +
    n1(fx + fw * 0.52) + ' ' + n1(fBase - (fBase - fTop) * 0.42) + ' Q' + n1(fx + fw * 0.62) + ' ' + n1(fBase - (fBase - fTop) * 0.27) + ' ' +
    n1(fx + fw * 0.6) + ' ' + n1(fBase - 9) + ' Q' + n1(fx + fw / 2) + ' ' + n1(fBase - 3) + ' ' + n1(fx + fw * 0.42) + ' ' + n1(fBase - 9) + ' Z" fill="#ffd93b"/>' +
    '<path d="M' + n1(fx + fw * 0.3) + ' ' + n1(fBase - 7) + ' L' + n1(fx + fw * 0.68) + ' ' + n1(fBase - 13) + ' M' + n1(fx + fw * 0.34) + ' ' + n1(fBase - 14) +
    ' L' + n1(fx + fw * 0.66) + ' ' + n1(fBase - 6) + '" stroke="#6e4a22" stroke-width="7" stroke-linecap="round"/></g>';
  /* Lámparas cálidas y guirnalda */
  [0.398, 0.577].forEach(function (lx) {
    var lw = Math.min(W, DH) * 0.07;
    s += scenePiece("Lámpara colgante", '<path d="M' + n1(W * lx) + ' 0 V' + n1(DH * 0.045) + '" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<circle cx="' + n1(W * lx) + '" cy="' + n1(DH * 0.045 + lw * 0.72) + '" r="' + n1(lw * 0.95) + '" fill="#ffe9a8" opacity=".45"/>' +
      '<path d="M' + n1(W * lx - lw) + ' ' + n1(DH * 0.045 + lw * 0.85) + ' L' + n1(W * lx - lw * 0.4) + ' ' + n1(DH * 0.045) +
      ' H' + n1(W * lx + lw * 0.4) + ' L' + n1(W * lx + lw) + ' ' + n1(DH * 0.045 + lw * 0.85) + ' Q' + n1(W * lx) + ' ' + n1(DH * 0.045 + lw * 1.1) + ' ' +
      n1(W * lx - lw) + ' ' + n1(DH * 0.045 + lw * 0.85) + ' Z" fill="#1f6e4a" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<circle cx="' + n1(W * lx) + '" cy="' + n1(DH * 0.045 + lw * 0.92) + '" r="' + n1(lw * 0.3) + '" fill="#fff3b0" stroke="' + INK + '" stroke-width="2.6"/>');
  });
  /* Suelo de madera con alfombra burdeos de lectura */
  s += scenePiece("Base del suelo", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#floorB)"/>');
  for (var pl = -6; pl <= 6; pl++) {
    s += scenePiece("Tabla del suelo", '<path d="M' + n1(W * (0.5 + pl * 0.045)) + ' ' + n1(FT) + ' L' + n1(W * (0.5 + pl * 0.13)) + ' ' + H + '" stroke="#7a4d24" stroke-width="3"/>');
  }
  [0.2, 0.45, 0.72].forEach(function (fy) {
    s += scenePiece("Junta del suelo", '<path d="M0 ' + n1(FT + FH * fy) + ' H' + W + '" stroke="#7a4d24" stroke-width="3" opacity=".7"/>');
  });
  s += "<!--iso-->";
  s += scenePiece("Alfombra de lectura", isoRug(W * 0.47, FT + FH * 0.62, W * 0.34, DFH * 0.33, "#8e2f45",
      'stroke="#6e2236" stroke-width="4"') +
    isoRugRing(W * 0.47, FT + FH * 0.62, W * 0.28, DFH * 0.26, "#e8b4c0", true) +
    isoRug(W * 0.47, FT + FH * 0.62, W * 0.13, DFH * 0.12, "#e8b4c0", 'opacity=".75"'));
  return s + "</svg>";
}

/* Puerta de la Cafetería: a la izquierda, donde antes estaba
   la chimenea. La comparten el dibujo y su botón tocable. */
function cafeDoorGeom() {
  var g = roomGeom;
  var dw = clamp(g.chickW * 1.35, 64, 120);
  return { x: backSpan(g).l + 10, w: dw, base: g.floorTop + 8 };
}
/* ---------- Cafetería: interior acogedor con su puerta ---------- */
function sceneryCafe() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Pared del fondo", '<defs><linearGradient id="wallC" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#ffe9c9"/><stop offset="1" stop-color="#ffd9a8"/></linearGradient>' +
    '<linearGradient id="floorC" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#c98d54"/><stop offset="1" stop-color="#a06a35"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + n1(FT + 2) + '" fill="url(#wallC)"/>');
  /* Papel pintado de puntitos */
  for (var r = 0; r < 6; r++) for (var c = 0; c < 16; c++) {
    s += scenePiece("Puntito del papel pintado", '<circle cx="' + n1(W * (0.03 + c * 0.062 + (r % 2) * 0.03)) + '" cy="' + n1(FT * (0.08 + r * 0.15)) +
      '" r="' + n1(Math.min(W, DH) * 0.006 + 1.6) + '" fill="#f2c184" opacity=".55"/>');
  }
  /* Zócalo de madera */
  s += scenePiece("Friso de madera", '<rect x="0" y="' + n1(FT - DH * 0.13) + '" width="' + W + '" height="' + n1(DH * 0.13 + 2) + '" fill="#b07a42"/>' +
    '<rect x="0" y="' + n1(FT - DH * 0.13) + '" width="' + W + '" height="7" fill="#8a5a2b"/>');
  for (var p = 1; p < 12; p++) {
    s += scenePiece("Panel del friso", '<path d="M' + n1(W * p / 12) + ' ' + n1(FT - DH * 0.12) + ' V' + n1(FT) + '" stroke="#96683a" stroke-width="3"/>');
  }
  /* Ventanas con nieve fuera y cortinas */
  function cafeWindow(x, w) {
    var y = DH * 0.1, h = FT * 0.52;
    return scenePiece("Ventana", '<g><path d="M' + n1(x) + ' ' + n1(y + h) + ' V' + n1(y + w / 2) + ' A' + n1(w / 2) + ' ' + n1(w / 2) +
      ' 0 0 1 ' + n1(x + w) + ' ' + n1(y + w / 2) + ' V' + n1(y + h) + ' Z" fill="#bdeffd" stroke="' + INK + '" stroke-width="4"/>' +
      pineAt(x + w * 0.3, y + h * 0.97, h * 0.55, true) + pineAt(x + w * 0.72, y + h * 0.97, h * 0.42, false) +
      '<ellipse cx="' + n1(x + w / 2) + '" cy="' + n1(y + h) + '" rx="' + n1(w * 0.52) + '" ry="' + n1(h * 0.09) + '" fill="#ffffff"/>' +
      '<path d="M' + n1(x + w / 2) + ' ' + n1(y + 5) + ' V' + n1(y + h) + ' M' + n1(x + 4) + ' ' + n1(y + h * 0.55) + ' H' + n1(x + w - 4) +
      '" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M' + n1(x - w * 0.06) + ' ' + n1(y - 6) + ' Q' + n1(x + w * 0.16) + ' ' + n1(y + h * 0.4) + ' ' + n1(x + w * 0.02) + ' ' + n1(y + h * 0.72) +
      ' L' + n1(x + w * 0.2) + ' ' + n1(y + h * 0.72) + ' Q' + n1(x + w * 0.24) + ' ' + n1(y + h * 0.3) + ' ' + n1(x + w * 0.14) + ' ' + n1(y - 6) + ' Z" fill="#e6396b" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M' + n1(x + w * 1.06) + ' ' + n1(y - 6) + ' Q' + n1(x + w * 0.84) + ' ' + n1(y + h * 0.4) + ' ' + n1(x + w * 0.98) + ' ' + n1(y + h * 0.72) +
      ' L' + n1(x + w * 0.8) + ' ' + n1(y + h * 0.72) + ' Q' + n1(x + w * 0.76) + ' ' + n1(y + h * 0.3) + ' ' + n1(x + w * 0.86) + ' ' + n1(y - 6) + ' Z" fill="#e6396b" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="' + n1(x - 6) + '" y="' + n1(y + h) + '" width="' + n1(w + 12) + '" height="9" rx="4.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.8"/></g>');
  }
  /* Una sola ventana, corrida hacia el lado para que la puerta
     respire a la izquierda */
  var winW2 = clamp(g.chickW * 1.7, 64, 150);
  s += cafeWindow(W * 0.43 - winW2 / 2, winW2);
  /* Puerta a la Plaza de tiendas, donde estaba la chimenea:
     es la única entrada y salida de la Cafetería */
  var cafeDoor = cafeDoorGeom();
  s += scenePiece("Alfombrilla de la puerta", '<ellipse cx="' + n1(cafeDoor.x + cafeDoor.w / 2) + '" cy="' +
    n1(cafeDoor.base + FH * 0.035) + '" rx="' + n1(cafeDoor.w * 0.72) +
    '" ry="' + n1(DFH * 0.045) + '" fill="#2e8b57" stroke="#1f6e4a" stroke-width="3.4"/>' +
    exitDoorSVG(cafeDoor.x, cafeDoor.w, cafeDoor.base, "#1f6e4a"));
  /* Pizarra de menú y estanterías sobre la barra */
  var mw = clamp(W * 0.34, 124, 300), mh = clamp(g.chickW * 136 / 120 * 1.42, 70, 132);
  var mx = backSpan(g).r - 8 - mw, my = DH * 0.115;
  var mfs = clamp(g.chickW * 0.27, 11, 22);
  s += scenePiece("Pizarra de menú", '<rect x="' + n1(mx + 7) + '" y="' + n1(my + 9) + '" width="' + n1(mw) +
    '" height="' + n1(mh) + '" rx="14" fill="rgba(96,58,24,.34)"/>' +
    '<rect x="' + n1(mx) + '" y="' + n1(my) + '" width="' + n1(mw) + '" height="' + n1(mh) + '" rx="14" fill="#2f4f4a" stroke="#8a5a2b" stroke-width="7"/>' +
    '<path d="M' + n1(mx + 8) + " " + n1(my + mh - 8) + " V" + n1(my + 10) +
    " Q" + n1(mx + 8) + " " + n1(my + 8) + " " + n1(mx + mw * 0.5) + " " +
    n1(my + 8) + '" fill="none" stroke="rgba(255,255,255,.34)" stroke-width="4" stroke-linecap="round"/>' +
    '<polygon points="' + n1(mx + mw * 0.58) + "," + n1(my + 6) + " " +
    n1(mx + mw * 0.8) + "," + n1(my + 6) + " " + n1(mx + mw * 0.66) + "," +
    n1(my + mh - 6) + " " + n1(mx + mw * 0.46) + "," + n1(my + mh - 6) +
    '" fill="rgba(255,255,255,.06)"/>' +
    '<text x="' + n1(mx + mw / 2) + '" y="' + n1(my + mfs * 1.28) + '" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' +
    n1(mfs * 1.25) + '" fill="#ffd93b">MENÚ</text>');
  [["Café con leche", "3 ₥"], ["Chocolate", "4 ₥"], ["Muffin de maíz", "5 ₥"], ["Tarta de nieve", "6 ₥"]].forEach(function (item, i) {
    var iy = my + mh * (0.42 + i * 0.145);
    s += scenePiece("Línea del menú", '<text x="' + n1(mx + mw * 0.08) + '" y="' + n1(iy) + '" font-family="Nunito, sans-serif" font-weight="800" font-size="' +
      n1(mfs * 0.82) + '" fill="#ffffff">' + item[0] + '</text>' +
      '<text x="' + n1(mx + mw * 0.92) + '" y="' + n1(iy) + '" text-anchor="end" font-family="Nunito, sans-serif" font-weight="900" font-size="' +
      n1(mfs * 0.82) + '" fill="#ffd93b">' + item[1] + '</text>');
  });
  /* Reloj y lámparas colgantes */
  s += scenePiece("Reloj de pared", '<circle cx="' + n1(W * 0.345) + '" cy="' + n1(DH * 0.075) + '" r="' + n1(Math.min(W, DH) * 0.038) + '" fill="#ffffff" stroke="' + INK + '" stroke-width="3.6"/>' +
    clockHands(W * 0.345, DH * 0.075, Math.min(W, DH) * 0.038));
  [0.235, 0.51].forEach(function (lx) {
    var lw = Math.min(W, DH) * 0.075;
    s += scenePiece("Lámpara colgante", '<path d="M' + n1(W * lx) + ' 0 V' + n1(DH * 0.09) + '" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<circle cx="' + n1(W * lx) + '" cy="' + n1(DH * 0.09 + lw * 0.72) + '" r="' + n1(lw * 0.95) + '" fill="#ffe9a8" opacity=".45"/>' +
      '<path d="M' + n1(W * lx - lw) + ' ' + n1(DH * 0.09 + lw * 0.85) + ' L' + n1(W * lx - lw * 0.4) + ' ' + n1(DH * 0.09) +
      ' H' + n1(W * lx + lw * 0.4) + ' L' + n1(W * lx + lw) + ' ' + n1(DH * 0.09 + lw * 0.85) + ' Q' + n1(W * lx) + ' ' + n1(DH * 0.09 + lw * 1.1) + ' ' +
      n1(W * lx - lw) + ' ' + n1(DH * 0.09 + lw * 0.85) + ' Z" fill="#e6396b" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<circle cx="' + n1(W * lx) + '" cy="' + n1(DH * 0.09 + lw * 0.92) + '" r="' + n1(lw * 0.3) + '" fill="#fff3b0" stroke="' + INK + '" stroke-width="2.6"/>');
  });
  s += bunting(W * 0.14, W * 0.86, DH * 0.025, DH * 0.03, Math.min(W, DH) * 0.032);
  /* Suelo de madera con alfombra */
  s += scenePiece("Base del suelo", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#floorC)"/>');
  for (var pl = -6; pl <= 6; pl++) {
    s += scenePiece("Tabla del suelo", '<path d="M' + n1(W * (0.5 + pl * 0.045)) + ' ' + n1(FT) + ' L' + n1(W * (0.5 + pl * 0.13)) + ' ' + H + '" stroke="#96683a" stroke-width="3"/>');
  }
  [0.18, 0.42, 0.7].forEach(function (fy) {
    s += scenePiece("Junta del suelo", '<path d="M0 ' + n1(FT + FH * fy) + ' H' + W + '" stroke="#96683a" stroke-width="3" opacity=".7"/>');
  });
  s += "<!--iso-->";
  s += scenePiece("Alfombra", isoRug(W * 0.54, FT + FH * 0.62, W * 0.33, DFH * 0.32, "#e6396b",
      'stroke="#b01e4b" stroke-width="4"') +
    isoRugRing(W * 0.54, FT + FH * 0.62, W * 0.27, DFH * 0.25, "#ffd9e4", true) +
    isoRug(W * 0.54, FT + FH * 0.62, W * 0.13, DFH * 0.12, "#ffd9e4", 'opacity=".8"'));
  return s + "</svg>";
}



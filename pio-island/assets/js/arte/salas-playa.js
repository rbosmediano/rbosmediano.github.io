"use strict";
/* Pio Island · arte de la Playa, el Muelle y el barco visitante
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Playa y barco visitante ---------- */
var BOAT_HOURS = [10, 13, 17, 20];
/* Llamada del modo admin: el barco atraca al momento y se
   queda 50 minutos, como en una visita de horario. Solo dura
   esta sesión; sin admin activo ni se ve el botón. */
var adminBoatUntil = 0;
function boatActive(d) {
  if (!d && Date.now() < adminBoatUntil) return true;
  d = d || new Date();
  return BOAT_HOURS.indexOf(d.getHours()) >= 0 && d.getMinutes() < 50;
}
function nextBoatText(d) {
  d = d || new Date();
  if (boatActive(d)) return "⛵ ¡El barco visitante está en el Muelle con ofertas!";
  var h = d.getHours() + d.getMinutes() / 60;
  for (var i = 0; i < BOAT_HOURS.length; i++)
    if (BOAT_HOURS[i] > h)
      return "⛵ El barco visitante llega hoy a las " + BOAT_HOURS[i] + ":00 al Muelle";
  return "⛵ El barco visitante llega mañana a las " + BOAT_HOURS[0] + ":00 al Muelle";
}
/* Barco vintage navegante (v2.25.0): velero de madera de los
   de antes, con casco de tablones, proa y popa curvadas,
   cabina con ojos de buey de latón, mástil con vela recogida
   y jarcia, chimenea con humo, faroles, salvavidas, cajas y
   barriles en cubierta, ancla y su nombre en la popa. */
function boatSVG(cx, base, w) {
  var h = w * 0.62, deck = base - h * 0.34, s = "";
  /* Sombra y espuma en el agua */
  s += '<ellipse cx="' + n1(cx + 6) + '" cy="' + n1(base + 9) + '" rx="' +
    n1(w * 0.54) + '" ry="' + n1(h * 0.1) + '" fill="rgba(23,63,95,.28)"/>' +
    '<path d="M' + n1(cx - w * 0.52) + ' ' + n1(base + 4) + ' q' + n1(w * 0.09) +
    ' -7 ' + n1(w * 0.18) + ' 0 q' + n1(w * 0.09) + ' -7 ' + n1(w * 0.18) +
    ' 0 q' + n1(w * 0.09) + ' -7 ' + n1(w * 0.18) + ' 0 q' + n1(w * 0.09) +
    ' -7 ' + n1(w * 0.18) + ' 0" fill="none" stroke="#ffffff" stroke-width="3.6" ' +
    'stroke-linecap="round" opacity=".85"/>';
  /* Jarcia y mástil, detrás de la vela */
  var mastX = cx - w * 0.06, mastTop = base - h * 1.34;
  s += '<path d="M' + n1(mastX) + ' ' + n1(mastTop + 6) + ' L' +
    n1(cx - w * 0.5) + ' ' + n1(deck - h * 0.06) + ' M' + n1(mastX) + ' ' +
    n1(mastTop + 6) + ' L' + n1(cx + w * 0.5) + ' ' + n1(deck - h * 0.1) +
    ' M' + n1(mastX) + ' ' + n1(base - h * 0.95) + ' L' + n1(cx - w * 0.42) +
    ' ' + n1(deck) + ' M' + n1(mastX) + ' ' + n1(base - h * 0.95) + ' L' +
    n1(cx + w * 0.4) + ' ' + n1(deck) + '" stroke="rgba(84,55,15,.75)" ' +
    'stroke-width="2.6"/>';
  /* Vela mayor recogida en la botavara y foque enrollado */
  s += '<path d="M' + n1(mastX + 4) + ' ' + n1(base - h * 1.22) + ' L' +
    n1(cx + w * 0.38) + ' ' + n1(deck - h * 0.16) + ' L' + n1(mastX + 4) +
    ' ' + n1(deck - h * 0.16) + ' Z" fill="#fff6df" stroke="' + INK +
    '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M' + n1(mastX + w * 0.08) + ' ' + n1(base - h * 1.02) + ' L' +
    n1(cx + w * 0.3) + ' ' + n1(deck - h * 0.16) + ' M' +
    n1(mastX + w * 0.05) + ' ' + n1(base - h * 0.78) + ' L' +
    n1(cx + w * 0.22) + ' ' + n1(deck - h * 0.16) +
    '" stroke="#e8d5ae" stroke-width="3.4"/>' +
    '<path d="M' + n1(mastX - 4) + ' ' + n1(base - h * 1.08) + ' L' +
    n1(cx - w * 0.36) + ' ' + n1(deck - h * 0.14) + ' L' + n1(mastX - 4) +
    ' ' + n1(deck - h * 0.14) + ' Z" fill="#f7ead0" stroke="' + INK +
    '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M' + n1(mastX) + ' ' + n1(deck) + ' V' + n1(mastTop) +
    '" stroke="#6e4a22" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M' + n1(mastX - w * 0.13) + ' ' + n1(base - h * 0.92) + ' H' +
    n1(mastX + w * 0.13) + '" stroke="#6e4a22" stroke-width="5.4" ' +
    'stroke-linecap="round"/>' +
    '<polygon points="' + n1(mastX) + ',' + n1(mastTop - h * 0.1) + ' ' +
    n1(mastX + w * 0.17) + ',' + n1(mastTop - h * 0.035) + ' ' + n1(mastX) +
    ',' + n1(mastTop + h * 0.03) + '" fill="#e63946" stroke="' + INK +
    '" stroke-width="2.6" stroke-linejoin="round"/>';
  /* Cabina de madera con tejadito y ojos de buey */
  var cabX = cx + w * 0.14, cabW = w * 0.3, cabTop = deck - h * 0.34;
  s += '<rect x="' + n1(cabX) + '" y="' + n1(cabTop) + '" width="' + n1(cabW) +
    '" height="' + n1(deck - cabTop) + '" rx="7" fill="#a06a35" stroke="' +
    INK + '" stroke-width="3.8"/>' +
    '<path d="M' + n1(cabX + cabW * 0.25) + ' ' + n1(cabTop) + ' V' + n1(deck) +
    ' M' + n1(cabX + cabW * 0.55) + ' ' + n1(cabTop) + ' V' + n1(deck) +
    ' M' + n1(cabX + cabW * 0.82) + ' ' + n1(cabTop) + ' V' + n1(deck) +
    '" stroke="rgba(84,55,15,.55)" stroke-width="3"/>' +
    '<polygon points="' + n1(cabX - w * 0.025) + ',' + n1(cabTop + 3) + ' ' +
    n1(cabX + cabW * 0.18) + ',' + n1(cabTop - h * 0.13) + ' ' +
    n1(cabX + cabW * 0.86) + ',' + n1(cabTop - h * 0.13) + ' ' +
    n1(cabX + cabW + w * 0.025) + ',' + n1(cabTop + 3) +
    '" fill="#7a4d24" stroke="' + INK + '" stroke-width="3.6" ' +
    'stroke-linejoin="round"/>';
  [0.22, 0.52, 0.8].forEach(function (f) {
    s += '<circle cx="' + n1(cabX + cabW * f) + '" cy="' +
      n1(cabTop + (deck - cabTop) * 0.42) + '" r="' + n1(w * 0.032) +
      '" fill="#bdeffd" stroke="#f5b921" stroke-width="3.6"/>' +
      '<circle cx="' + n1(cabX + cabW * f - w * 0.01) + '" cy="' +
      n1(cabTop + (deck - cabTop) * 0.34) + '" r="' + n1(w * 0.011) +
      '" fill="#ffffff"/>';
  });
  /* Chimenea con humo */
  var chimX = cabX + cabW * 0.68;
  s += '<path d="M' + n1(chimX) + ' ' + n1(cabTop - h * 0.1) + ' V' +
    n1(cabTop - h * 0.34) + '" stroke="#3a4756" stroke-width="' +
    n1(w * 0.045) + '" stroke-linecap="round"/>' +
    '<path d="M' + n1(chimX) + ' ' + n1(cabTop - h * 0.3) + ' H' +
    n1(chimX + w * 0.001) + '" stroke="#e63946" stroke-width="' +
    n1(w * 0.048) + '" stroke-linecap="round"/>' +
    '<circle class="twinkle" cx="' + n1(chimX + w * 0.03) + '" cy="' +
    n1(cabTop - h * 0.46) + '" r="' + n1(w * 0.035) + '" fill="#ffffff" opacity=".9"/>' +
    '<circle class="twinkle" style="animation-delay:-.8s" cx="' +
    n1(chimX + w * 0.085) + '" cy="' + n1(cabTop - h * 0.58) + '" r="' +
    n1(w * 0.05) + '" fill="#ffffff" opacity=".75"/>' +
    '<circle class="twinkle" style="animation-delay:-1.6s" cx="' +
    n1(chimX + w * 0.16) + '" cy="' + n1(cabTop - h * 0.72) + '" r="' +
    n1(w * 0.065) + '" fill="#ffffff" opacity=".55"/>';
  /* Cajas y barril en cubierta, a proa */
  s += '<rect x="' + n1(cx - w * 0.44) + '" y="' + n1(deck - h * 0.2) +
    '" width="' + n1(w * 0.13) + '" height="' + n1(h * 0.2) + '" rx="5" ' +
    'fill="#c98d4e" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M' + n1(cx - w * 0.44) + ' ' + n1(deck - h * 0.1) + ' H' +
    n1(cx - w * 0.31) + ' M' + n1(cx - w * 0.375) + ' ' + n1(deck - h * 0.2) +
    ' V' + n1(deck) + '" stroke="rgba(84,55,15,.55)" stroke-width="2.8"/>' +
    '<path d="M' + n1(cx - w * 0.28) + ' ' + n1(deck) + ' Q' +
    n1(cx - w * 0.31) + ' ' + n1(deck - h * 0.14) + ' ' + n1(cx - w * 0.27) +
    ' ' + n1(deck - h * 0.24) + ' H' + n1(cx - w * 0.17) + ' Q' +
    n1(cx - w * 0.13) + ' ' + n1(deck - h * 0.14) + ' ' + n1(cx - w * 0.16) +
    ' ' + n1(deck) + ' Z" fill="#b07a42" stroke="' + INK +
    '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<path d="M' + n1(cx - w * 0.295) + ' ' + n1(deck - h * 0.17) + ' Q' +
    n1(cx - w * 0.22) + ' ' + n1(deck - h * 0.12) + ' ' + n1(cx - w * 0.145) +
    ' ' + n1(deck - h * 0.17) + '" fill="none" stroke="#6e4a22" stroke-width="3.2"/>';
  /* Casco de tablones con proa y popa curvadas */
  s += '<path d="M' + n1(cx - w * 0.52) + ' ' + n1(deck - h * 0.1) + ' Q' +
    n1(cx - w * 0.56) + ' ' + n1(base - h * 0.12) + ' ' + n1(cx - w * 0.34) +
    ' ' + n1(base) + ' H' + n1(cx + w * 0.34) + ' Q' + n1(cx + w * 0.54) + ' ' +
    n1(base - h * 0.14) + ' ' + n1(cx + w * 0.52) + ' ' + n1(deck - h * 0.14) +
    ' Q' + n1(cx) + ' ' + n1(deck + h * 0.02) + ' ' + n1(cx - w * 0.52) +
    ' ' + n1(deck - h * 0.1) + ' Z" fill="#8a5a2b" stroke="' + INK +
    '" stroke-width="4.2" stroke-linejoin="round"/>';
  [0.1, 0.2, 0.29].forEach(function (f) {
    s += '<path d="M' + n1(cx - w * (0.5 - f * 0.35)) + ' ' +
      n1(deck + h * f) + ' Q' + n1(cx) + ' ' + n1(deck + h * (f + 0.07)) +
      ' ' + n1(cx + w * (0.5 - f * 0.35)) + ' ' + n1(deck + h * f) +
      '" fill="none" stroke="rgba(84,55,15,.6)" stroke-width="3.2"/>';
  });
  /* Banda pintada, barandilla y nombre en la popa */
  s += '<path d="M' + n1(cx - w * 0.52) + ' ' + n1(deck - h * 0.1) + ' Q' +
    n1(cx) + ' ' + n1(deck + h * 0.02) + ' ' + n1(cx + w * 0.52) + ' ' +
    n1(deck - h * 0.14) + ' L' + n1(cx + w * 0.5) + ' ' + n1(deck + h * 0.03) +
    ' Q' + n1(cx) + ' ' + n1(deck + h * 0.14) + ' ' + n1(cx - w * 0.5) + ' ' +
    n1(deck + h * 0.01) + ' Z" fill="#14707a"/>' +
    '<path d="M' + n1(cx - w * 0.5) + ' ' + n1(deck - h * 0.16) + ' Q' +
    n1(cx) + ' ' + n1(deck - h * 0.05) + ' ' + n1(cx + w * 0.5) + ' ' +
    n1(deck - h * 0.2) + '" fill="none" stroke="#6e4a22" stroke-width="5" ' +
    'stroke-linecap="round"/>';
  for (var rp = 0; rp <= 8; rp++) {
    var rfx = cx - w * 0.48 + w * 0.96 * rp / 8;
    var rfy = deck - h * 0.15 + Math.sin(rp / 8 * Math.PI) * h * 0.055;
    s += '<path d="M' + n1(rfx) + ' ' + n1(rfy) + ' V' + n1(rfy + h * 0.13) +
      '" stroke="#6e4a22" stroke-width="3.6" stroke-linecap="round"/>';
  }
  [-0.3, -0.08, 0.16, 0.36].forEach(function (f) {
    s += '<circle cx="' + n1(cx + w * f) + '" cy="' + n1(base - h * 0.15) +
      '" r="' + n1(w * 0.04) + '" fill="#ffd93b" stroke="' + INK +
      '" stroke-width="3"/>' +
      '<circle cx="' + n1(cx + w * f) + '" cy="' + n1(base - h * 0.15) +
      '" r="' + n1(w * 0.02) + '" fill="#14707a"/>';
  });
  s += '<rect x="' + n1(cx - w * 0.13) + '" y="' + n1(deck + h * 0.1) +
    '" width="' + n1(w * 0.26) + '" height="' + n1(h * 0.13) + '" rx="6" ' +
    'fill="#fff6df" stroke="' + INK + '" stroke-width="3"/>' +
    '<text x="' + n1(cx) + '" y="' + n1(deck + h * 0.195) +
    '" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="800" ' +
    'font-size="' + n1(clamp(w * 0.055, 11, 19)) + '" fill="#6e4a22">BRISA</text>';
  /* Salvavidas, farol de popa y ancla */
  var ringX = cx - w * 0.42, ringY = deck - h * 0.02, ringR = w * 0.055;
  s += '<circle cx="' + n1(ringX) + '" cy="' + n1(ringY) + '" r="' + n1(ringR) +
    '" fill="#ffffff" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<circle cx="' + n1(ringX) + '" cy="' + n1(ringY) + '" r="' +
    n1(ringR * 0.58) + '" fill="none" stroke="#e63946" stroke-width="' +
    n1(ringR * 0.52) + '" stroke-dasharray="' + n1(ringR * 0.92) + ' ' +
    n1(ringR * 0.92) + '"/>' +
    '<path d="M' + n1(cx + w * 0.5) + ' ' + n1(deck - h * 0.14) + ' V' +
    n1(deck - h * 0.34) + '" stroke="#6e4a22" stroke-width="4.4" ' +
    'stroke-linecap="round"/>' +
    '<circle cx="' + n1(cx + w * 0.5) + '" cy="' + n1(deck - h * 0.4) +
    '" r="' + n1(w * 0.04) + '" fill="#ffe9a8" stroke="' + INK +
    '" stroke-width="3.2"/>' +
    '<path d="M' + n1(cx - w * 0.5) + ' ' + n1(deck + h * 0.06) + ' q' +
    n1(-w * 0.035) + ' ' + n1(h * 0.16) + ' ' + n1(w * 0.01) + ' ' +
    n1(h * 0.24) + ' M' + n1(cx - w * 0.53) + ' ' + n1(base - h * 0.08) +
    ' q' + n1(w * 0.045) + ' ' + n1(h * 0.09) + ' ' + n1(w * 0.09) + ' ' +
    n1(-h * 0.02) + '" fill="none" stroke="#3a4756" stroke-width="4.4" ' +
    'stroke-linecap="round"/>';
  return scenePiece("Barco", '<g>' + s + '</g>');
}
/* Mar y cielo compartidos por la Playa y el Muelle: el horizonte
   llega a los bordes, pero islote, velero y olas viven dentro del
   tramo trasero del suelo en cono */
function seaBackdrop(id) {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop;
  var s = skyAndSnow(id);
  s += '<defs>' +
    '<linearGradient id="sea' + id + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#7fd4f2"/><stop offset=".35" stop-color="#2b9fd8"/>' +
    '<stop offset="1" stop-color="#14707a"/></linearGradient></defs>';
  var seaY = DH * 0.255;
  s += scenePiece("Mar e islita", '<rect x="0" y="' + n1(seaY) + '" width="' + W + '" height="' +
    n1(FT - seaY + 4) + '" fill="url(#sea' + id + ')"/>' +
    '<rect x="0" y="' + n1(seaY) + '" width="' + W + '" height="' + n1(DH * 0.018) +
    '" fill="rgba(255,255,255,.75)"/>' +
    '<path d="M' + n1(W * 0.16) + ' ' + n1(seaY + DH * 0.012) + ' Q' + n1(W * 0.23) + ' ' +
    n1(seaY - DH * 0.045) + ' ' + n1(W * 0.31) + ' ' + n1(seaY + DH * 0.012) +
    ' Z" fill="#5b8a72" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + n1(W * 0.19) + ' ' + n1(seaY - DH * 0.02) + ' Q' + n1(W * 0.23) + ' ' +
    n1(seaY - DH * 0.05) + ' ' + n1(W * 0.27) + ' ' + n1(seaY - DH * 0.02) +
    '" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-linecap="round"/>' +
    '<g opacity=".9"><path d="M' + n1(W * 0.66) + ' ' + n1(seaY + DH * 0.035) + ' h' +
    n1(W * 0.055) + ' l' + n1(-W * 0.012) + ' ' + n1(DH * 0.016) + ' h' + n1(-W * 0.032) +
    ' Z" fill="#8a5a2b"/><path d="M' + n1(W * 0.687) + ' ' + n1(seaY + DH * 0.032) + ' V' +
    n1(seaY - DH * 0.03) + ' L' + n1(W * 0.715) + ' ' + n1(seaY + DH * 0.03) + ' Z" fill="#ffffff"/></g>');
  for (var wv = 0; wv < 9; wv++) {
    var wx = W * (0.15 + (wv % 5) * 0.155), wy = DH * (0.36 + Math.floor(wv / 5) * 0.075);
    s += scenePiece("Brillo en el mar", '<path class="reflect-shimmer" style="animation-delay:' + (wv * 0.37) +
      's" d="M' + n1(wx) + ' ' + n1(wy) + ' q' + n1(W * 0.02) + ' -6 ' + n1(W * 0.04) +
      ' 0 q' + n1(W * 0.02) + ' -6 ' + n1(W * 0.04) +
      ' 0" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity=".75"/>');
  }
  [[0.34, 0.16], [0.46, 0.11], [0.58, 0.18]].forEach(function (gp) {
    var gx = W * gp[0], gy = DH * gp[1], gw = clamp(W * 0.028, 9, 20);
    s += scenePiece("Gaviota", '<path d="M' + n1(gx - gw) + ' ' + n1(gy) + ' Q' + n1(gx - gw * 0.4) + ' ' +
      n1(gy - gw * 0.55) + ' ' + n1(gx) + ' ' + n1(gy) + ' Q' + n1(gx + gw * 0.4) + ' ' +
      n1(gy - gw * 0.55) + ' ' + n1(gx + gw) + ' ' + n1(gy) +
      '" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round"/>');
  });
  return s;
}
function woodSign(cx, baseY, label, fs, key) {
  label = key ? sceneSignText(key, label) : label;
  var w = fs * (label.length * 0.68 + 1.6), h = fs * 1.7;
  var cy = baseY - fs * 2.6 - h / 2;
  return (key ? '<g data-scene-sign="' + key + '" data-cx="' + n1(cx) +
      '" data-cy="' + n1(cy) + '"' +
      sceneSignTransformAttr(key, cx, cy) + '>' : "") +
    '<rect x="' + n1(cx - 4) + '" y="' + n1(baseY - fs * 2.6) + '" width="8" height="' +
    n1(fs * 2.6) + '" rx="4" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<rect x="' + n1(cx - w / 2) + '" y="' + n1(baseY - fs * 2.6 - h) + '" width="' + n1(w) +
    '" height="' + n1(h) + '" rx="' + n1(h * 0.32) + '" fill="#a06a35" stroke="' + INK +
    '" stroke-width="3.4"/>' +
    '<path d="M' + n1(cx - w / 2 + 5) + ' ' + n1(baseY - fs * 2.6 - h / 2) + ' H' +
    n1(cx + w / 2 - 5) + '" stroke="rgba(84,55,15,.5)" stroke-width="2.6"/>' +
    '<text x="' + n1(cx) + '" y="' + n1(baseY - fs * 2.6 - h / 2 + fs * 0.36) +
    '" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="800" font-size="' +
    n1(fs) + '" fill="#fff8e6">' + escapeHtml(label) + '</text>' +
    (key ? '</g>' : "");
}
function sceneryPlaya() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT;
  var span = backSpan(g);
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += seaBackdrop("PL");
  /* Chiringuito de helados dentro del tramo trasero, con lateral 3D */
  var kx0 = W * 0.16, kx1 = W * 0.4, kBase = FT + 8, kTop = FT - DH * 0.2, kSide = W * 0.03;
  s += scenePiece("Chiringuito", '<ellipse cx="' + n1((kx0 + kx1) / 2 + 4) + '" cy="' + n1(kBase + 5) + '" rx="' +
    n1((kx1 - kx0) * 0.54) + '" ry="' + n1(DH * 0.022) + '" fill="rgba(23,63,95,.2)"/>' +
    '<polygon points="' + n1(kx1) + ',' + n1(kTop) + ' ' + n1(kx1 + kSide) + ',' +
    n1(kTop - DH * 0.025) + ' ' + n1(kx1 + kSide) + ',' + n1(kBase - DH * 0.025) + ' ' +
    n1(kx1) + ',' + n1(kBase) + '" fill="#d9b98a" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<rect x="' + n1(kx0) + '" y="' + n1(kTop) + '" width="' + n1(kx1 - kx0) + '" height="' +
    n1(kBase - kTop) + '" rx="9" fill="#fff3d9" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<rect x="' + n1(kx0 + (kx1 - kx0) * 0.1) + '" y="' + n1(kTop + DH * 0.055) + '" width="' +
    n1((kx1 - kx0) * 0.8) + '" height="' + n1(DH * 0.075) + '" rx="8" fill="#bdeffd" stroke="' +
    INK + '" stroke-width="3.2"/>' +
    '<path d="M' + n1(kx0 + (kx1 - kx0) * 0.18) + ' ' + n1(kTop + DH * 0.12) + ' L' +
    n1(kx0 + (kx1 - kx0) * 0.42) + ' ' + n1(kTop + DH * 0.062) + '" stroke="rgba(255,255,255,.8)" stroke-width="5" stroke-linecap="round"/>');
  for (var aw = 0; aw < 6; aw++) {
    var ax0 = kx0 - W * 0.006 + (kx1 - kx0 + W * 0.012) * aw / 6;
    var ax1 = kx0 - W * 0.006 + (kx1 - kx0 + W * 0.012) * (aw + 1) / 6;
    s += scenePiece("Toldo del chiringuito", '<polygon points="' + n1(ax0) + ',' + n1(kTop - DH * 0.045) + ' ' + n1(ax1) + ',' +
      n1(kTop - DH * 0.045) + ' ' + n1(ax1 - W * 0.008) + ',' + n1(kTop + DH * 0.008) + ' ' +
      n1(ax0 - W * 0.008) + ',' + n1(kTop + DH * 0.008) + '" fill="' +
      (aw % 2 ? "#ffffff" : "#ff7aa2") + '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>');
  }
  var kfs = clamp(g.chickW * 0.3, 12, 21);
  s += scenePiece("Mostrador del chiringuito", '<rect x="' + n1(kx0 + (kx1 - kx0) * 0.06) + '" y="' + n1(kBase - DH * 0.052) +
    '" width="' + n1((kx1 - kx0) * 0.88) + '" height="' + n1(DH * 0.052) + '" rx="7" fill="#a06a35" stroke="' +
    INK + '" stroke-width="3.2"/>' +
    '<text x="' + n1((kx0 + kx1) / 2) + '" y="' + n1(kTop - DH * 0.078) +
    '" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="800" font-size="' +
    n1(kfs) + '" fill="#b01e4b" stroke="#ffffff" stroke-width="3.5" paint-order="stroke">HELADOS 🍦</text>');
  s += woodSign(W * 0.67, FT + 8, "LA PLAYA", clamp(g.chickW * 0.3, 12, 20), "sign:nombre-playa");
  s += "<!--iso-->";
  /* El mar a la derecha, como en una playa de verdad, y sin
     cortarse: sigue hasta el borde del escenario y hasta
     abajo, unido con el mar del fondo. La orilla baja en
     diagonal; la banda clara junto a la arena es agua baja
     y se puede caminar por ella hasta el límite del mapa,
     con onditas en las patitas (ver wadeAmount). */
  function shoreU(v) { return 0.833 - 0.089 * v; }
  function shorePt(v, du) {
    var p = roomPoint(shoreU(v) + (du || 0), v);
    return p;
  }
  var seaTop = shorePt(0), seaBot = shorePt(1);
  s += scenePiece("Orilla del mar", '<defs><linearGradient id="seaPL2" x1="0" y1="0" x2="1" y2="0">' +
    '<stop offset="0" stop-color="#8fe3f7"/><stop offset=".6" stop-color="#3db6e6"/>' +
    '<stop offset=".85" stop-color="#1b8ac2"/><stop offset="1" stop-color="#14707a"/>' +
    '</linearGradient></defs>');
  /* Arena mojada junto a la orilla */
  var wet = "M" + n1(shorePt(0, -0.05).x) + " " + n1(FT - 4);
  for (var wv2 = 0; wv2 <= 10; wv2++) {
    var wp = shorePt(wv2 / 10, -0.05);
    wet += " L" + n1(wp.x) + " " + n1(wp.y);
  }
  wet += " L" + n1(seaBot.x) + " " + n1(H) + " L" + n1(seaTop.x) + " " +
    n1(FT - 4) + " Z";
  s += scenePiece("Arena mojada", '<path d="' + wet + '" fill="rgba(190,150,90,.38)"/>');
  /* El mar entero, hasta el borde y hasta abajo */
  var sea = "M" + n1(seaTop.x) + " " + n1(FT - 4) + " L" + W + " " +
    n1(FT - 4) + " L" + W + " " + H + " L" + n1(seaBot.x) + " " + H;
  for (var sv = 10; sv >= 0; sv--) {
    var sp2 = shorePt(sv / 10);
    sea += " L" + n1(sp2.x) + " " + n1(sp2.y);
  }
  sea += " Z";
  s += scenePiece("Mar de la orilla", '<path d="' + sea + '" fill="url(#seaPL2)"/>');
  /* Agua baja caminable, más clara junto a la arena */
  var shallow = "M" + n1(seaTop.x) + " " + n1(FT - 4);
  for (var hv = 0; hv <= 10; hv++) {
    var hp = shorePt(hv / 10, 0.14);
    shallow += " L" + n1(hp.x) + " " + n1(hp.y);
  }
  shallow += " L" + n1(seaBot.x) + " " + H;
  for (var hv2 = 10; hv2 >= 0; hv2--) {
    var hp2 = shorePt(hv2 / 10);
    shallow += " L" + n1(hp2.x) + " " + n1(hp2.y);
  }
  shallow += " Z";
  s += scenePiece("Agua baja", '<path d="' + shallow + '" fill="rgba(190,240,255,.4)"/>');
  /* Espuma que va y viene en la orilla, y su segunda línea */
  [0, 0.045].forEach(function (du, li) {
    var foam = "";
    for (var fv = 0; fv <= 12; fv++) {
      var fp2 = shorePt(fv / 12, du - Math.sin(fv / 12 * Math.PI) * 0.012);
      foam += (fv ? " L" : "M") + n1(fp2.x) + " " + n1(fp2.y);
    }
    s += scenePiece("Espuma de la orilla", '<path class="shore-foam" style="animation-delay:' + (li * 1.7) +
      's" d="' + foam + '" fill="none" stroke="#ffffff" stroke-width="' +
      (li ? 3.4 : 5.5) + '" stroke-linecap="round" opacity="' +
      (li ? ".55" : ".95") + '"/>');
  });
  /* Olitas brillando mar adentro */
  [[0.9, 0.14], [0.95, 0.34], [0.88, 0.52], [0.94, 0.7], [0.86, 0.86],
   [0.97, 0.92]].forEach(function (pt, i) {
    var c = roomPoint(pt[0], pt[1]), r = clamp(W * 0.026, 9, 24) * (0.7 + pt[1] * 0.6);
    s += scenePiece("Brillo en el agua", '<path class="reflect-shimmer" style="animation-delay:' + (i * 0.53) +
      's" d="M' + n1(c.x - r) + " " + n1(c.y) + " q" + n1(r * 0.5) + " " +
      n1(-r * 0.36) + " " + n1(r) + " 0 q" + n1(r * 0.5) + " " +
      n1(-r * 0.36) + " " + n1(r) + ' 0" fill="none" stroke="#dff6ff" ' +
      'stroke-width="3.4" stroke-linecap="round"/>');
  });
  /* Caminito de tablas por abajo, hacia el Muelle */
  var bwA = roomPoint(0.37, 0.82), bwB = roomPoint(0.69, 0.82);
  var bwC = roomPoint(0.71, 1), bwD = roomPoint(0.35, 1);
  s += scenePiece("Pasarela de madera", '<polygon points="' + n1(bwA.x) + ',' + n1(bwA.y) + ' ' + n1(bwB.x) +
    ',' + n1(bwB.y) + ' ' + n1(bwC.x) + ',' + n1(bwC.y) + ' ' + n1(bwD.x) +
    ',' + n1(bwD.y) + '" fill="#c98d4e" stroke="' + INK +
    '" stroke-width="3.4" stroke-linejoin="round"/>');
  for (var bp2 = 1; bp2 < 5; bp2++) {
    var bf = bp2 / 5;
    s += scenePiece("Tabla de la pasarela", '<path d="M' + n1(bwA.x + (bwD.x - bwA.x) * bf) + ' ' +
      n1(bwA.y + (bwD.y - bwA.y) * bf) + ' L' +
      n1(bwB.x + (bwC.x - bwB.x) * bf) + ' ' +
      n1(bwB.y + (bwC.y - bwB.y) * bf) +
      '" stroke="rgba(84,55,15,.55)" stroke-width="3"/>');
  }
  s += woodSign(W * 0.29, H - 6, "MUELLE ↓", clamp(g.chickW * 0.28, 11.5, 19), "sign:destino-muelle-down");
  /* Toallas de colores y pelota sobre la arena */
  [[0.55, 0.6, "#ff7aa2", -14], [0.14, 0.88, "#2b9fd8", 10]].forEach(function (tw) {
    var c = roomPoint(tw[0], tw[1]), twW = clamp(W * 0.13, 44, 92), twH = twW * 0.52;
    s += scenePiece("Toalla de playa", '<g transform="translate(' + n1(c.x) + ' ' + n1(c.y) + ') rotate(' + tw[3] + ')">' +
      '<rect x="' + n1(-twW / 2 + 3) + '" y="' + n1(-twH / 2 + 4) + '" width="' + n1(twW) +
      '" height="' + n1(twH) + '" rx="7" fill="rgba(23,63,95,.18)"/>' +
      '<rect x="' + n1(-twW / 2) + '" y="' + n1(-twH / 2) + '" width="' + n1(twW) +
      '" height="' + n1(twH) + '" rx="7" fill="' + tw[2] + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M' + n1(-twW / 2) + ' ' + n1(-twH * 0.18) + ' H' + n1(twW / 2) +
      ' M' + n1(-twW / 2) + ' ' + n1(twH * 0.18) + ' H' + n1(twW / 2) +
      '" stroke="#ffffff" stroke-width="' + n1(twH * 0.16) + '"/></g>');
  });
  var ball = roomPoint(0.72, 0.84), ballR = clamp(g.chickW * 0.3, 12, 22);
  s += scenePiece("Pelota de playa", '<ellipse cx="' + n1(ball.x + 3) + '" cy="' + n1(ball.y + ballR * 0.85) + '" rx="' +
    n1(ballR * 0.95) + '" ry="' + n1(ballR * 0.28) + '" fill="rgba(23,63,95,.2)"/>' +
    '<circle cx="' + n1(ball.x) + '" cy="' + n1(ball.y) + '" r="' + n1(ballR) +
    '" fill="#ffffff" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M' + n1(ball.x - ballR) + ' ' + n1(ball.y) + ' A' + n1(ballR) + ' ' + n1(ballR) +
    ' 0 0 1 ' + n1(ball.x + ballR) + ' ' + n1(ball.y) + ' L' + n1(ball.x) + ' ' + n1(ball.y) +
    ' Z" fill="#e63946"/>' +
    '<path d="M' + n1(ball.x) + ' ' + n1(ball.y - ballR) + ' A' + n1(ballR) + ' ' + n1(ballR) +
    ' 0 0 1 ' + n1(ball.x) + ' ' + n1(ball.y + ballR) + ' L' + n1(ball.x) + ' ' + n1(ball.y) +
    ' Z" fill="#ffd93b" opacity=".9"/>');
  [[0.07, 0.52], [0.4, 0.5], [0.71, 0.46], [0.07, 0.94]].forEach(function (pt, i) {
    var c = roomPoint(pt[0], pt[1]), r = clamp(g.chickW * 0.16, 6, 12);
    if (i % 2) {
      s += scenePiece("Sombrilla dibujada", '<path d="M' + n1(c.x - r) + ' ' + n1(c.y) + ' A' + n1(r) + ' ' + n1(r * 0.85) +
        ' 0 0 1 ' + n1(c.x + r) + ' ' + n1(c.y) + ' Z" fill="#ffb3c1" stroke="' + INK +
        '" stroke-width="2.6"/><path d="M' + n1(c.x) + ' ' + n1(c.y - r * 0.8) + ' V' + n1(c.y) +
        ' M' + n1(c.x - r * 0.55) + ' ' + n1(c.y - r * 0.62) + ' L' + n1(c.x - r * 0.3) + ' ' +
        n1(c.y) + ' M' + n1(c.x + r * 0.55) + ' ' + n1(c.y - r * 0.62) + ' L' + n1(c.x + r * 0.3) +
        ' ' + n1(c.y) + '" stroke="#e6396b" stroke-width="2.2" stroke-linecap="round"/>');
    } else {
      var star = "";
      for (var sp = 0; sp < 10; sp++) {
        var ang = -Math.PI / 2 + sp * Math.PI / 5, rad = sp % 2 ? r * 0.48 : r * 1.05;
        star += (sp ? "L" : "M") + n1(c.x + Math.cos(ang) * rad) + " " + n1(c.y + Math.sin(ang) * rad * 0.8) + " ";
      }
      s += scenePiece("Estrella de mar", '<path d="' + star + 'Z" fill="#ff9f43" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<circle cx="' + n1(c.x) + '" cy="' + n1(c.y) + '" r="2.2" fill="#fff3d9"/>');
    }
  });
  return s + "</svg>";
}
/* El muelle: escenario propio debajo de la Playa, tarima de
   madera sobre el mar donde atraca el barco visitante */
function sceneryMuelle() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT;
  var span = backSpan(g);
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += seaBackdrop("MU");
  s += woodSign(W * 0.23, FT + 8, "EL MUELLE", clamp(g.chickW * 0.28, 11.5, 19), "sign:nombre-muelle");
  if (boatActive()) {
    var boatCx = W * 0.51, boatBase = FT + 6;
    s += boatSVG(boatCx, boatBase, clamp(W * 0.37, 132, 345));
    /* Pasarela del barco a la tarima */
    s += scenePiece("Pasarela del barco", '<polygon points="' + n1(boatCx + W * 0.1) + ',' + n1(boatBase - DH * 0.03) + ' ' +
      n1(boatCx + W * 0.2) + ',' + n1(FT + FH * 0.14) + ' ' +
      n1(boatCx + W * 0.2) + ',' + n1(FT + FH * 0.14 + DH * 0.02) + ' ' +
      n1(boatCx + W * 0.1) + ',' + n1(boatBase - DH * 0.008) +
      '" fill="#c98d4e" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M' + n1(boatCx + W * 0.11) + ' ' + n1(boatBase - DH * 0.05) + ' Q' +
      n1(boatCx + W * 0.17) + ' ' + n1(FT + FH * 0.05) + ' ' + n1(boatCx + W * 0.2) + ' ' +
      n1(FT + FH * 0.12) + '" fill="none" stroke="#fff3d9" stroke-width="3.4" stroke-linecap="round"/>');
    s += entraSign(boatCx, DH * 0.16, "OFERTAS ↓", "#b95d08", "sign:ofertas");
  } else {
    var fs2 = clamp(g.chickW * 0.24, 10.5, 16);
    s += scenePiece("Poste del muelle", '<rect x="' + n1(W * 0.5 - 4) + '" y="' + n1(FT - DH * 0.13) + '" width="8" height="' +
      n1(DH * 0.13 + 8) + '" rx="4" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<rect x="' + n1(W * 0.5 - fs2 * 7.6) + '" y="' + n1(FT - DH * 0.13 - fs2 * 2.7) +
      '" width="' + n1(fs2 * 15.2) + '" height="' + n1(fs2 * 2.7) + '" rx="12" fill="#fff8e6" stroke="' +
      INK + '" stroke-width="3.4"/>' +
      '<text x="' + n1(W * 0.5) + '" y="' + n1(FT - DH * 0.13 - fs2 * 1.62) +
      '" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="800" font-size="' +
      n1(fs2) + '" fill="#173f5f">⛵ Barco visitante</text>' +
      '<text x="' + n1(W * 0.5) + '" y="' + n1(FT - DH * 0.13 - fs2 * 0.55) +
      '" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="800" font-size="' +
      n1(fs2 * 0.92) + '" fill="#b95d08">10:00 · 13:00 · 17:00 · 20:00</text>');
  }
  s += "<!--iso-->";
  /* Postes con cuerda siguiendo el borde derecho de la tarima;
     a la izquierda va la valla cerrada */
  function railPost(u, v) {
    var p = roomPoint(u, v), ph = DH * (0.055 + v * 0.045);
    return { x: p.x, y: p.y, top: p.y - ph, h: ph };
  }
  var posts = [railPost(0.955, 0.04), railPost(0.955, 0.36),
    railPost(0.955, 0.68), railPost(0.955, 0.98)];
  for (var rp = 0; rp < posts.length - 1; rp++) {
    var ra = posts[rp], rb = posts[rp + 1];
    s += scenePiece("Cuerda de la barandilla", '<path d="M' + n1(ra.x) + ' ' + n1(ra.top + 4) + ' Q' + n1((ra.x + rb.x) / 2) +
      ' ' + n1((ra.top + rb.top) / 2 + DH * 0.022) + ' ' + n1(rb.x) + ' ' +
      n1(rb.top + 4) + '" fill="none" stroke="#fff3d9" stroke-width="3.6" stroke-linecap="round"/>');
  }
  posts.forEach(function (p) {
    s += scenePiece("Poste de la barandilla", '<rect x="' + n1(p.x - 3.4) + '" y="' + n1(p.top) + '" width="6.8" height="' +
      n1(p.h) + '" rx="3.4" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<circle cx="' + n1(p.x) + '" cy="' + n1(p.top) + '" r="4.6" fill="#ffd93b" stroke="' +
      INK + '" stroke-width="2.2"/>');
  });
  /* Salvavidas colgado del poste trasero derecho */
  var ringP = posts[1], ringR = clamp(W * 0.03, 11, 22);
  s += scenePiece("Salvavidas", '<circle cx="' + n1(ringP.x - ringR * 0.4) + '" cy="' + n1(ringP.top + ringR * 1.15) +
    '" r="' + n1(ringR) + '" fill="#ffffff" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<circle cx="' + n1(ringP.x - ringR * 0.4) + '" cy="' + n1(ringP.top + ringR * 1.15) +
    '" r="' + n1(ringR * 0.52) + '" fill="none" stroke="#e63946" stroke-width="' +
    n1(ringR * 0.5) + '" stroke-dasharray="' + n1(ringR * 0.82) + ' ' + n1(ringR * 0.82) + '"/>' +
    '<circle cx="' + n1(ringP.x - ringR * 0.4) + '" cy="' + n1(ringP.top + ringR * 1.15) +
    '" r="' + n1(ringR * 0.52) + '" fill="none" stroke="' + INK + '" stroke-width="2.6"/>');
  /* Valla a la izquierda con su puerta abierta donde señalan
     las flechas: por ahí se va a la Playa y por ahí se llega
     desde ella, sin dar la vuelta por el mar. */
  (function () {
    var chickH = g.chickW * 136 / 120;
    function fp(v, e) {
      var p = roomPoint(0.012, v);
      return { x: p.x, y: p.y - chickH * p.scale * e, scale: p.scale };
    }
    /* Travesaños de la valla, de arriba a abajo */
    [[0.03, 0.5], [0.72, 0.99]].forEach(function (seg) {
      [0.34, 0.18].forEach(function (e) {
        var d = "";
        for (var k = 0; k <= 6; k++) {
          var p = fp(seg[0] + (seg[1] - seg[0]) * k / 6, e);
          d += (k ? " L" : "M") + n1(p.x) + " " + n1(p.y);
        }
        s += scenePiece("Travesaño de la valla", '<path d="' + d + '" fill="none" stroke="#a06a35" ' +
          'stroke-width="5" stroke-linecap="round"/>');
      });
    });
    /* Postes, con los de la puerta más grandes y con bola */
    [0.03, 0.155, 0.28, 0.405, 0.5, 0.72, 0.825, 0.99].forEach(function (vv) {
      var gate = vv === 0.5 || vv === 0.72;
      var base = fp(vv, 0), top = fp(vv, gate ? 0.5 : 0.42);
      var pw = Math.max(5, g.chickW * (gate ? 0.18 : 0.14) * base.scale);
      s += scenePiece("Poste de la valla", '<ellipse cx="' + n1(base.x + 2) + '" cy="' + n1(base.y + 2) +
        '" rx="' + n1(pw * 1.15) + '" ry="' + n1(pw * 0.34) +
        '" fill="rgba(23,63,95,.22)"/>' +
        '<rect x="' + n1(top.x - pw / 2) + '" y="' + n1(top.y) +
        '" width="' + n1(pw) + '" height="' + n1(base.y - top.y) +
        '" rx="' + n1(pw * 0.32) + '" fill="#8a5a2b" stroke="' + INK +
        '" stroke-width="2.6"/>');
      if (gate)
        s += scenePiece("Bombilla del poste", '<circle cx="' + n1(top.x) + '" cy="' + n1(top.y - 3) +
          '" r="' + n1(pw * 0.52) + '" fill="#ffd93b" stroke="' + INK +
          '" stroke-width="2.4"/>');
      else
        s += scenePiece("Nieve del poste", '<ellipse cx="' + n1(top.x) + '" cy="' + n1(top.y) + '" rx="' +
          n1(pw * 0.72) + '" ry="' + n1(pw * 0.3) + '" fill="#ffffff"/>');
    });
  })();
  /* Farol al fondo izquierdo y barril junto a las cajas */
  var lamp = roomPoint(0.085, 0.34);
  s += scenePiece("Farola del muelle", '<rect x="' + n1(lamp.x - 3.4) + '" y="' + n1(lamp.y - DH * 0.15) + '" width="6.8" height="' +
    n1(DH * 0.15) + '" rx="3.4" fill="#274b63" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="' + n1(lamp.x) + '" cy="' + n1(lamp.y - DH * 0.165) + '" r="' +
    n1(clamp(W * 0.03, 11, 22)) + '" fill="rgba(255,230,160,.4)"/>' +
    '<circle cx="' + n1(lamp.x) + '" cy="' + n1(lamp.y - DH * 0.165) + '" r="' +
    n1(clamp(W * 0.017, 6.5, 12)) + '" fill="#ffe9a8" stroke="' + INK + '" stroke-width="3"/>');
  var barrel = roomPoint(0.42, 0.9), bw2 = clamp(W * 0.075, 28, 54);
  s += scenePiece("Barril", '<ellipse cx="' + n1(barrel.x + 3) + '" cy="' + n1(barrel.y + 3) + '" rx="' +
    n1(bw2 * 0.52) + '" ry="' + n1(bw2 * 0.14) + '" fill="rgba(23,63,95,.22)"/>' +
    '<path d="M' + n1(barrel.x - bw2 * 0.42) + ' ' + n1(barrel.y - bw2 * 0.95) +
    ' Q' + n1(barrel.x - bw2 * 0.56) + ' ' + n1(barrel.y - bw2 * 0.45) + ' ' +
    n1(barrel.x - bw2 * 0.42) + ' ' + n1(barrel.y) + ' H' + n1(barrel.x + bw2 * 0.42) +
    ' Q' + n1(barrel.x + bw2 * 0.56) + ' ' + n1(barrel.y - bw2 * 0.45) + ' ' +
    n1(barrel.x + bw2 * 0.42) + ' ' + n1(barrel.y - bw2 * 0.95) +
    ' Q' + n1(barrel.x) + ' ' + n1(barrel.y - bw2 * 1.1) + ' ' +
    n1(barrel.x - bw2 * 0.42) + ' ' + n1(barrel.y - bw2 * 0.95) +
    ' Z" fill="#b07a42" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<path d="M' + n1(barrel.x - bw2 * 0.5) + ' ' + n1(barrel.y - bw2 * 0.72) +
    ' Q' + n1(barrel.x) + ' ' + n1(barrel.y - bw2 * 0.6) + ' ' + n1(barrel.x + bw2 * 0.5) +
    ' ' + n1(barrel.y - bw2 * 0.72) + ' M' + n1(barrel.x - bw2 * 0.5) + ' ' +
    n1(barrel.y - bw2 * 0.26) + ' Q' + n1(barrel.x) + ' ' + n1(barrel.y - bw2 * 0.14) +
    ' ' + n1(barrel.x + bw2 * 0.5) + ' ' + n1(barrel.y - bw2 * 0.26) +
    '" fill="none" stroke="#6e4a22" stroke-width="3.4"/>');
  return s + "</svg>";
}


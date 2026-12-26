"use strict";
/* Pio Island · arte de salas: Discoteca, Tiovivo, Parque, Faro y Montana
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Discoteca: pista de baile y neones ---------- */
function sceneryDisco() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Pared del fondo", '<defs><linearGradient id="wallD" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#3b1d6e"/><stop offset="1" stop-color="#24104a"/></linearGradient>' +
    '<linearGradient id="floorD" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#2c1656"/><stop offset="1" stop-color="#1a0b38"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + n1(FT + 2) + '" fill="url(#wallD)"/>');
  /* Estrellitas en la pared */
  for (var st = 0; st < 26; st++) {
    var sx = W * (0.14 + (st * 37 % 72) / 100), sy = FT * (0.06 + (st * 53 % 80) / 100);
    s += scenePiece("Estrellita de la pared", '<circle class="twinkle" style="animation-delay:' + (st * 0.17) + 's" cx="' + n1(sx) +
      '" cy="' + n1(sy) + '" r="' + (1.6 + st % 3) + '" fill="#ffe9a8"/>');
  }
  /* Neón «¡A BAILAR!» a la izquierda y notas a la derecha */
  var nfs = clamp(Math.min(W, DH) * 0.044, 15, 30);
  var neonX = backSpan(g).l + 8;
  s += scenePiece("Neón «¡A BAILAR!»", '<g class="neon-sign"><rect x="' + n1(neonX + 6) + '" y="' + n1(DH * 0.09 + 8) +
    '" width="' + n1(nfs * 6.4) + '" height="' + n1(nfs * 1.9) + '" rx="' +
    n1(nfs * 0.55) + '" fill="rgba(255,93,143,.22)"/>' +
    '<rect x="' + n1(neonX) + '" y="' + n1(DH * 0.09) + '" width="' + n1(nfs * 6.4) +
    '" height="' + n1(nfs * 1.9) + '" rx="' + n1(nfs * 0.55) + '" fill="rgba(20,8,48,.72)" stroke="#ff5d8f" stroke-width="4"/>' +
    '<text x="' + n1(neonX + nfs * 3.2) + '" y="' + n1(DH * 0.09 + nfs * 1.32) + '" text-anchor="middle" ' +
    'font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' + n1(nfs) + '" fill="#ffd9e4">¡A BAILAR!</text></g>');
  s += scenePiece("Notas musicales", '<text x="' + n1(W * 0.825) + '" y="' + n1(DH * 0.17) + '" text-anchor="middle" font-size="' +
    n1(nfs * 1.25) + '">🎵</text>' +
    '<text x="' + n1(W * 0.765) + '" y="' + n1(DH * 0.27) + '" text-anchor="middle" font-size="' +
    n1(nfs) + '">🎶</text>');
  /* Altavoces grandes a los lados */
  [0.345, 0.8].forEach(function (fx) {
    var sw = clamp(g.chickW * 0.95, 38, 82), sh = clamp(g.chickW * 136 / 120 * 1.85, 84, 176), sy2 = FT - sh + FH * 0.04;
    s += scenePiece("Altavoz", '<g><ellipse cx="' + n1(W * fx + 5) + '" cy="' + n1(sy2 + sh + 6) +
      '" rx="' + n1(sw * 0.6) + '" ry="7" fill="rgba(10,4,32,.5)"/>' +
      '<polygon points="' + n1(W * fx + sw / 2) + "," + n1(sy2 + 8) + " " +
      n1(W * fx + sw / 2 + 12) + "," + n1(sy2 + 17) + " " +
      n1(W * fx + sw / 2 + 12) + "," + n1(sy2 + sh + 6) + " " +
      n1(W * fx + sw / 2) + "," + n1(sy2 + sh) +
      '" fill="#140830" stroke="#7d54b8" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<rect x="' + n1(W * fx - sw / 2) + '" y="' + n1(sy2) + '" width="' + n1(sw) + '" height="' + n1(sh) +
      '" rx="12" fill="#1d1038" stroke="#7d54b8" stroke-width="4"/>' +
      '<circle cx="' + n1(W * fx) + '" cy="' + n1(sy2 + sh * 0.3) + '" r="' + n1(sw * 0.3) + '" fill="#341763" stroke="#b388e6" stroke-width="3.4"/>' +
      '<circle cx="' + n1(W * fx) + '" cy="' + n1(sy2 + sh * 0.3) + '" r="' + n1(sw * 0.14) + '" fill="#ff5d8f"/>' +
      '<circle cx="' + n1(W * fx) + '" cy="' + n1(sy2 + sh * 0.72) + '" r="' + n1(sw * 0.36) + '" fill="#341763" stroke="#b388e6" stroke-width="3.4"/>' +
      '<circle cx="' + n1(W * fx) + '" cy="' + n1(sy2 + sh * 0.72) + '" r="' + n1(sw * 0.17) + '" fill="#5db2f0"/>' +
      '<ellipse cx="' + n1(W * fx - sw * 0.14) + '" cy="' + n1(sy2 + sh * 0.2) +
      '" rx="' + n1(sw * 0.1) + '" ry="' + n1(sh * 0.05) +
      '" fill="rgba(255,255,255,.4)"/></g>');
  });
  /* Haces de luz desde la bola de espejos */
  var bx = W * 0.5, by = DH * 0.155, br = Math.min(W, DH) * 0.075;
  s += scenePiece("Haz de luz", '<polygon class="disco-beam" points="' + n1(bx) + ',' + n1(by) + ' ' + n1(W * 0.17) + ',' + n1(FT + FH * 0.3) +
    ' ' + n1(W * 0.34) + ',' + n1(FT + FH * 0.34) + '" fill="#ff5d8f"/>' +
    '<polygon class="disco-beam" style="animation-delay:.7s" points="' + n1(bx) + ',' + n1(by) + ' ' +
    n1(W * 0.66) + ',' + n1(FT + FH * 0.34) + ' ' + n1(W * 0.83) + ',' + n1(FT + FH * 0.3) + '" fill="#5db2f0"/>' +
    '<polygon class="disco-beam" style="animation-delay:1.3s" points="' + n1(bx) + ',' + n1(by) + ' ' +
    n1(W * 0.4) + ',' + n1(FT + FH * 0.42) + ' ' + n1(W * 0.6) + ',' + n1(FT + FH * 0.42) + '" fill="#ffd93b"/>');
  /* Bola de espejos colgando del techo */
  s += '<g class="disco-ball"><path d="M' + n1(bx) + ' 0 V' + n1(by - br) + '" stroke="#b388e6" stroke-width="4"/>' +
    '<circle cx="' + n1(bx) + '" cy="' + n1(by) + '" r="' + n1(br) + '" fill="#cfd8ff" stroke="' + INK + '" stroke-width="3.6"/>';
  for (var row = -2; row <= 2; row++) {
    var ry = by + row * br * 0.36, rw = Math.sqrt(Math.max(0, br * br - Math.pow(row * br * 0.36, 2)));
    s += scenePiece("Fila de espejitos", '<path d="M' + n1(bx - rw) + ' ' + n1(ry) + ' H' + n1(bx + rw) + '" stroke="#8fa8e8" stroke-width="2.6"/>');
  }
  [-0.55, 0, 0.55].forEach(function (k) {
    s += scenePiece("Columna de espejitos", '<path d="M' + n1(bx + k * br) + ' ' + n1(by - br * 0.92) + ' Q' + n1(bx + k * br * 1.25) + ' ' + n1(by) +
      ' ' + n1(bx + k * br) + ' ' + n1(by + br * 0.92) + '" fill="none" stroke="#8fa8e8" stroke-width="2.6"/>');
  });
  s += '<circle cx="' + n1(bx - br * 0.34) + '" cy="' + n1(by - br * 0.36) + '" r="' + n1(br * 0.17) + '" fill="#ffffff"/>' +
    '<circle class="twinkle" cx="' + n1(bx + br * 0.42) + '" cy="' + n1(by + br * 0.2) + '" r="3.4" fill="#ffd93b"/></g>';
  /* Guirnalda de bombillas de colores */
  s += bunting(W * 0.14, W * 0.86, DH * 0.03, DH * 0.028, Math.min(W, DH) * 0.03);
  /* Pista de baile de cuadros de colores */
  s += scenePiece("Base del suelo", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#floorD)"/>');
  var tileCols = ["#ff5d8f", "#5db2f0", "#ffd93b", "#7ed957", "#b388e6", "#ffb52e"];
  for (var tr = 0; tr < 4; tr++) {
    var ty0 = FT + FH * (0.1 + tr * 0.22), th = FH * 0.2;
    for (var tc = 0; tc < 8; tc++) {
      if ((tr + tc) % 2) continue;
      var tx0 = W * (0.06 + tc * 0.11) - tr * W * 0.012;
      s += scenePiece("Cuadro de la pista", '<rect x="' + n1(tx0) + '" y="' + n1(ty0) + '" width="' + n1(W * 0.1 + tr * W * 0.008) +
        '" height="' + n1(th) + '" rx="8" fill="' + tileCols[(tr * 3 + tc) % tileCols.length] +
        '" opacity="' + (0.24 + tr * 0.09) + '"/>');
    }
  }
  s += scenePiece("Luz de la pista", '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.58) + '" rx="' + n1(W * 0.4) + '" ry="' +
    n1(FH * 0.4) + '" fill="none" stroke="#b388e6" stroke-width="3.4" opacity=".55"/>');
  /* Puerta de salida a la Plaza central, como en las demás salas */
  s += "<!--iso-->";
  var dd = exitDoorGeom();
  s += exitDoorSVG(dd.x, dd.w, dd.base, "#7d54b8");
  return s + "</svg>";
}

/* ---------- Tiovivo: la feria de la isla 🎠 ---------- */
function sceneryTiovivo() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("V");
  /* Pinos y puestos de feria al fondo */
  s += pineAt(W * 0.175, FT + 4, DH * 0.26, true) +
    pineAt(W * 0.825, FT + 4, DH * 0.26, false);
  function stall(x, w, wall, roof, label) {
    var top = DH * 0.3, base = FT + 6, fs = clamp(g.chickW * 0.24, 10, 19);
    var out = '<rect x="' + n1(x) + '" y="' + n1(top) + '" width="' + n1(w) +
      '" height="' + n1(base - top) + '" rx="9" fill="' + wall + '" stroke="' + INK + '" stroke-width="3.6"/>' +
      '<path d="M' + n1(x - w * 0.07) + ' ' + n1(top + 4) + ' L' + n1(x + w * 0.16) + ' ' + n1(top - DH * 0.075) +
      ' H' + n1(x + w * 0.84) + ' L' + n1(x + w * 1.07) + ' ' + n1(top + 4) +
      ' Q' + n1(x + w * 0.75) + ' ' + n1(top + DH * 0.035) + ' ' + n1(x + w * 0.5) + ' ' + n1(top + 4) +
      ' Q' + n1(x + w * 0.25) + ' ' + n1(top + DH * 0.035) + ' ' + n1(x - w * 0.07) + ' ' + n1(top + 4) +
      ' Z" fill="' + roof + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<rect x="' + n1(x + w * 0.12) + '" y="' + n1(top + (base - top) * 0.34) + '" width="' + n1(w * 0.76) +
      '" height="' + n1((base - top) * 0.4) + '" rx="8" fill="#fff8e6" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<text x="' + n1(x + w / 2) + '" y="' + n1(top + (base - top) * 0.34 + fs * 1.5) +
      '" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' +
      n1(fs) + '" fill="' + roof + '">' + label + '</text>';
    for (var i = 0; i < 4; i++) {
      out += scenePiece("Globito del puesto", '<circle cx="' + n1(x + w * (0.24 + i * 0.18)) + '" cy="' +
        n1(top + (base - top) * 0.68) + '" r="' + n1(Math.min(W, DH) * 0.014 + 2.5) +
        '" fill="' + ["#e63946", "#ffd93b", "#ff5d8f", "#5db2f0"][i] + '" stroke="' + INK + '" stroke-width="2.2"/>');
    }
    return scenePiece("Puesto de " + String(label || "").toLowerCase(), out);
  }

  /* Puesto de algodón de azúcar donde estaba la caseta roja:
     máquina girando, conos rosas y azules y letrero con precio */
  function cottonStall(x, w) {
    var top = DH * 0.3, base = FT + 6, fs = clamp(g.chickW * 0.2, 9, 16);
    var out = '<rect x="' + n1(x) + '" y="' + n1(top) + '" width="' + n1(w) +
      '" height="' + n1(base - top) + '" rx="9" fill="#ffe3f0" stroke="' + INK + '" stroke-width="3.6"/>' +
      '<path d="M' + n1(x - w * 0.07) + ' ' + n1(top + 4) + ' L' + n1(x + w * 0.16) + ' ' + n1(top - DH * 0.075) +
      ' H' + n1(x + w * 0.84) + ' L' + n1(x + w * 1.07) + ' ' + n1(top + 4) +
      ' Q' + n1(x + w * 0.75) + ' ' + n1(top + DH * 0.035) + ' ' + n1(x + w * 0.5) + ' ' + n1(top + 4) +
      ' Q' + n1(x + w * 0.25) + ' ' + n1(top + DH * 0.035) + ' ' + n1(x - w * 0.07) + ' ' + n1(top + 4) +
      ' Z" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>';
    /* Rayas del toldo */
    for (var ri = 0; ri < 4; ri++) {
      out += scenePiece("Raya del toldo", '<path d="M' + n1(x + w * (0.08 + ri * 0.24)) + ' ' + n1(top - DH * 0.055) +
        ' L' + n1(x + w * (0.02 + ri * 0.24)) + ' ' + n1(top + 4) +
        ' H' + n1(x + w * (0.14 + ri * 0.24)) + ' L' + n1(x + w * (0.2 + ri * 0.24)) + ' ' +
        n1(top - DH * 0.055) + ' Z" fill="#ffffff" opacity=".85"/>');
    }
    out += scenePiece("Letrero del algodón", '<rect x="' + n1(x + w * 0.07) + '" y="' + n1(top + (base - top) * 0.08) + '" width="' + n1(w * 0.86) +
      '" height="' + n1((base - top) * 0.3) + '" rx="8" fill="#fff8e6" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<text x="' + n1(x + w / 2) + '" y="' + n1(top + (base - top) * 0.08 + fs * 1.35) +
      '" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' +
      n1(fs) + '" fill="#e6396b">ALGODÓN</text>' +
      '<text x="' + n1(x + w / 2) + '" y="' + n1(top + (base - top) * 0.08 + fs * 2.55) +
      '" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="800" font-size="' +
      n1(fs * 0.82) + '" fill="#173f5f">de azúcar · 15 ₥</text>');
    /* Máquina con la nube rosa girando */
    var mx = x + w * 0.3, my = top + (base - top) * 0.71, mr = w * 0.17;
    out += scenePiece("Máquina de algodón", '<rect x="' + n1(mx - mr * 0.8) + '" y="' + n1(my + mr * 0.55) + '" width="' + n1(mr * 1.6) +
      '" height="' + n1((base - top) * 0.3) + '" rx="7" fill="#5db2f0" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="' + n1(mx) + '" cy="' + n1(my + mr * 0.55) + '" rx="' + n1(mr * 1.05) + '" ry="' + n1(mr * 0.42) +
      '" fill="#bdeffd" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="' + n1(mx - mr * 0.45) + '" cy="' + n1(my - mr * 0.25) + '" r="' + n1(mr * 0.62) + '" fill="#ffb7d5" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<circle cx="' + n1(mx + mr * 0.42) + '" cy="' + n1(my - mr * 0.4) + '" r="' + n1(mr * 0.7) + '" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<circle cx="' + n1(mx) + '" cy="' + n1(my - mr * 0.85) + '" r="' + n1(mr * 0.66) + '" fill="#ffc2d6" stroke="' + INK + '" stroke-width="2.8"/>');
    /* Conos listos para comer */
    [[0.62, "#ff8fab"], [0.78, "#8fd8f2"], [0.93, "#ffb7d5"]].forEach(function (cn) {
      var cx2 = x + w * cn[0], cy2 = top + (base - top) * 0.67, cr = w * 0.075;
      out += scenePiece("Cono de algodón", '<polygon points="' + n1(cx2 - cr * 0.55) + ',' + n1(cy2 + cr) + ' ' +
        n1(cx2 + cr * 0.55) + ',' + n1(cy2 + cr) + ' ' + n1(cx2) + ',' + n1(cy2 + cr * 3.1) +
        '" fill="#f2d492" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<circle cx="' + n1(cx2 - cr * 0.55) + '" cy="' + n1(cy2) + '" r="' + n1(cr * 0.85) + '" fill="' + cn[1] + '" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<circle cx="' + n1(cx2 + cr * 0.55) + '" cy="' + n1(cy2 - cr * 0.2) + '" r="' + n1(cr * 0.9) + '" fill="' + cn[1] + '" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<circle cx="' + n1(cx2) + '" cy="' + n1(cy2 - cr * 0.85) + '" r="' + n1(cr * 0.85) + '" fill="' + cn[1] + '" stroke="' + INK + '" stroke-width="2.6"/>');
    });
    /* Mostrador */
    out += scenePiece("Mostrador del algodón", '<rect x="' + n1(x + w * 0.04) + '" y="' + n1(base - (base - top) * 0.14) + '" width="' + n1(w * 0.92) +
      '" height="' + n1((base - top) * 0.14) + '" rx="6" fill="#e6396b" stroke="' + INK + '" stroke-width="3"/>');
    return scenePiece("Puesto de algodón", out);
  }
  s += stall(W * 0.14, W * 0.145, "#d9f2e2", "#1f7a4d", "GLOBOS");
  /* Al lado del tiovivo, a su derecha y bien visible */
  s += cottonStall(W * 0.645, W * 0.215);
  /* Guirnaldas de bombillas de puesto a puesto */
  [0.16, 0.24].forEach(function (fy, row) {
    s += scenePiece("Cuerda de lucecitas", '<path d="M' + n1(W * 0.14) + ' ' + n1(DH * fy) + ' Q' + n1(W * 0.5) + ' ' +
      n1(DH * (fy + 0.13)) + ' ' + n1(W * 0.86) + ' ' + n1(DH * fy) +
      '" fill="none" stroke="' + INK + '" stroke-width="2.6"/>');
    for (var i = 0; i <= 12; i++) {
      var t = i / 12, bx = W * (0.14 + 0.72 * t);
      var by = DH * fy + DH * 0.13 * 2 * t * (1 - t) + 7;
      var cols = ["#ffd93b", "#ff5d8f", "#5db2f0", "#7ed957", "#ffb52e"];
      s += scenePiece("Bombilla de feria", '<circle class="twinkle" style="animation-delay:' + ((i + row * 5) * 0.17).toFixed(2) +
        's" cx="' + n1(bx) + '" cy="' + n1(by) + '" r="' + n1(Math.min(W, DH) * 0.011 + 2.4) +
        '" fill="' + cols[(i + row) % cols.length] + '" stroke="' + INK + '" stroke-width="2"/>');
    }
  });
  /* Suelo nevado con plaza de feria */
  s += '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#snowV)"/>' +
    '<path d="M0 ' + n1(FT) + ' Q' + n1(W * 0.5) + ' ' + n1(FT - FH * 0.05) + ' ' + W + ' ' + n1(FT) +
    ' V' + n1(FT + FH * 0.09) + ' Q' + n1(W * 0.5) + ' ' + n1(FT + FH * 0.15) + ' 0 ' + n1(FT + FH * 0.09) + ' Z" fill="#ffffff"/>' +
    '<!--iso--><ellipse cx="' + n1(W * 0.44) + '" cy="' + n1(FT + FH * 0.58) + '" rx="' + n1(W * 0.38) +
    '" ry="' + n1(DFH * 0.36) + '" fill="#f3d9c8" stroke="#d9a97e" stroke-width="4"/>' +
    '<ellipse cx="' + n1(W * 0.44) + '" cy="' + n1(FT + FH * 0.58) + '" rx="' + n1(W * 0.3) +
    '" ry="' + n1(DFH * 0.27) + '" fill="none" stroke="#e0b98f" stroke-width="3.4"/>';
  s += snowSparkles(23, 14);
  return s + "</svg>";
}

/* ---------- Parque: estanque helado y pinos nevados ---------- */
function sceneryParque() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("Q");
  /* Bosque de pinos al fondo */
  var forest = [[0.19, 0.24], [0.25, 0.33], [0.32, 0.25], [0.39, 0.32], [0.46, 0.23], [0.53, 0.3],
    [0.6, 0.24], [0.67, 0.32], [0.74, 0.25], [0.8, 0.31], [0.845, 0.22]];
  forest.forEach(function (t, i) { s += pineAt(W * t[0], FT + 4, DH * t[1], i % 2 === 0); });
  /* Suelo nevado, camino y valla */
  s += scenePiece("Base del suelo nevado", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#snowQ)"/>' +
    '<path d="M0 ' + n1(FT) + ' Q' + n1(W * 0.3) + ' ' + n1(FT - FH * 0.06) + ' ' + n1(W * 0.55) + ' ' + n1(FT) +
    ' Q' + n1(W * 0.8) + ' ' + n1(FT + 6) + ' ' + W + ' ' + n1(FT) + ' V' + n1(FT + FH * 0.1) +
    ' Q' + n1(W * 0.5) + ' ' + n1(FT + FH * 0.16) + ' 0 ' + n1(FT + FH * 0.1) + ' Z" fill="#ffffff"/>');
  /* Camino de piedras que sube por el hueco de la valla hacia
     el Bosque: síguelo hacia arriba y llegas allí */
  s += scenePiece("Camino de piedras", '<path d="M' + n1(W * 0.465) + ' ' + n1(FT + FH * 0.02) + ' Q' + n1(W * 0.47) + ' ' + n1(FT + FH * 0.45) + ' ' + n1(W * 0.42) + ' ' + H +
    ' L' + n1(W * 0.68) + ' ' + H + ' Q' + n1(W * 0.6) + ' ' + n1(FT + FH * 0.42) + ' ' + n1(W * 0.575) + ' ' + n1(FT + FH * 0.02) + ' Z" fill="#e3d5b8" stroke="#c9b58c" stroke-width="3.4"/>');
  for (var st = 0; st < 7; st++) {
    var sy = FT + FH * (0.12 + st * 0.13), sx = W * (0.5 + st * 0.008 + (st % 2) * 0.032);
    s += scenePiece("Piedra del camino", '<ellipse cx="' + n1(sx) + '" cy="' + n1(sy) + '" rx="' + n1(W * (0.028 + st * 0.006)) + '" ry="' + n1(DFH * 0.032) +
      '" fill="#d5c29c" stroke="#bfa87e" stroke-width="2.6"/>');
  }
  /* Valla de madera con hueco en el camino */
  [0.035, 0.085].forEach(function (fy) {
    s += scenePiece("Travesaño de la valla", '<path d="M' + n1(W * 0.12) + ' ' + n1(FT + FH * fy) + ' H' + n1(W * 0.45) + ' M' + n1(W * 0.6) + ' ' + n1(FT + FH * fy) + ' H' + n1(W * 0.88) +
      '" stroke="#a06a35" stroke-width="5" stroke-linecap="round"/>');
  });
  for (var fp = 0; fp <= 20; fp++) {
    if (fp >= 9 && fp <= 11) continue;
    var fx2 = W * (0.12 + 0.76 * fp / 20);
    s += scenePiece("Poste de la valla", '<rect x="' + n1(fx2 - 4) + '" y="' + n1(FT - FH * 0.015) + '" width="8" height="' + n1(FH * 0.13) + '" rx="3.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<ellipse cx="' + n1(fx2) + '" cy="' + n1(FT - FH * 0.015) + '" rx="7" ry="4" fill="#ffffff"/>');
  }
  s += "<!--iso-->";
  s += entraSign(W * 0.52, FT - DH * 0.052, "↑ BOSQUE", "#1f6e4a", "sign:destino-bosque-up");
  /* Estanque helado para pescar, con agujero en el hielo */
  var pc = roomPoint(0.26, 0.7), prx = W * 0.215, pry = DFH * 0.3;
  /* Igual que la meta de la Plaza: restar el desplazamiento de la
     sala, que el SVG ya lleva, para que el estanque se dibuje
     justo donde está su zona tocable también en pantallas anchas */
  pc.x -= g.ox; pc.y -= g.oy;
  s += scenePiece("Estanque helado", '<ellipse cx="' + n1(pc.x) + '" cy="' + n1(pc.y) + '" rx="' + n1(prx * 1.06) + '" ry="' + n1(pry * 1.12) + '" fill="#ffffff"/>' +
    '<ellipse cx="' + n1(pc.x) + '" cy="' + n1(pc.y) + '" rx="' + n1(prx) + '" ry="' + n1(pry) + '" fill="#9fd8f2" stroke="#5db2f0" stroke-width="4"/>' +
    '<ellipse cx="' + n1(pc.x) + '" cy="' + n1(pc.y) + '" rx="' + n1(prx * 0.78) + '" ry="' + n1(pry * 0.74) + '" fill="#bdeffd"/>' +
    '<path d="M' + n1(pc.x - prx * 0.7) + ' ' + n1(pc.y - pry * 0.2) + ' L' + n1(pc.x - prx * 0.35) + ' ' + n1(pc.y + pry * 0.05) +
    ' L' + n1(pc.x - prx * 0.5) + ' ' + n1(pc.y + pry * 0.4) + ' M' + n1(pc.x + prx * 0.25) + ' ' + n1(pc.y - pry * 0.55) +
    ' L' + n1(pc.x + prx * 0.45) + ' ' + n1(pc.y - pry * 0.15) + ' L' + n1(pc.x + prx * 0.75) + ' ' + n1(pc.y - pry * 0.3) +
    '" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<ellipse cx="' + n1(pc.x + prx * 0.18) + '" cy="' + n1(pc.y + pry * 0.08) + '" rx="' + n1(prx * 0.2) + '" ry="' + n1(pry * 0.24) +
    '" fill="#1b6ac9" stroke="#ffffff" stroke-width="4"/>' +
    '<ellipse cx="' + n1(pc.x + prx * 0.18) + '" cy="' + n1(pc.y + pry * 0.08) + '" rx="' + n1(prx * 0.11) + '" ry="' + n1(pry * 0.13) + '" fill="#0f4d8a"/>' +
    /* Onditas que se expanden desde el agujero del hielo */
    '<ellipse class="pond-ripple" cx="' + n1(pc.x + prx * 0.18) + '" cy="' + n1(pc.y + pry * 0.08) + '" rx="' + n1(prx * 0.24) + '" ry="' + n1(pry * 0.28) + '" fill="none" stroke="#ffffff" stroke-width="3.4"/>' +
    '<ellipse class="pond-ripple" style="animation-delay:1.6s" cx="' + n1(pc.x + prx * 0.18) + '" cy="' + n1(pc.y + pry * 0.08) + '" rx="' + n1(prx * 0.24) + '" ry="' + n1(pry * 0.28) + '" fill="none" stroke="#dff3ff" stroke-width="3"/>' +
    '<ellipse class="pond-ripple" style="animation-delay:.8s" cx="' + n1(pc.x - prx * 0.45) + '" cy="' + n1(pc.y + pry * 0.42) + '" rx="' + n1(prx * 0.13) + '" ry="' + n1(pry * 0.15) + '" fill="none" stroke="#ffffff" stroke-width="2.8"/>' +
    /* Patito sobre el hielo */
    '<g transform="translate(' + n1(pc.x - prx * 0.52) + ' ' + n1(pc.y - pry * 0.42) + ') scale(' + n1(Math.min(W, DH) / 620) + ')">' +
    '<ellipse cx="0" cy="0" rx="26" ry="17" fill="#ffffff" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M-24 -4 Q-34 -14 -28 -20 Q-18 -14 -16 -6 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="20" cy="-16" r="13" fill="#ffffff" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M31 -18 Q44 -15 31 -9 Q27 -13 31 -18 Z" fill="#f28c28" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<circle cx="23" cy="-19" r="2.8" fill="' + INK + '"/>' +
    '<path d="M-12 2 Q2 -6 14 3 Q2 10 -12 2 Z" fill="#eaf5ff" stroke="' + INK + '" stroke-width="2.8"/></g>');
  s += snowSparkles(11, 18);
  /* Valla a la izquierda del lago, pegada al límite del
     mapa: por ahí no se sale, y se nota. Sigue el borde del
     suelo en perspectiva, con travesaños y nieve encima. */
  (function () {
    var chickH = g.chickW * 136 / 120;
    function fp(v, e) {
      var p = roomPoint(0.012, v);
      return { x: p.x, y: p.y - chickH * p.scale * e, scale: p.scale };
    }
    [0.34, 0.18].forEach(function (e) {
      var d = "";
      for (var k = 0; k <= 8; k++) {
        var p = fp(0.32 + k * 0.085, e);
        d += (k ? " L" : "M") + n1(p.x) + " " + n1(p.y);
      }
      s += scenePiece("Travesaño de la valla lateral", '<path d="' + d + '" fill="none" stroke="#a06a35" ' +
        'stroke-width="5" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="rgba(255,255,255,.5)" ' +
        'stroke-width="2" stroke-linecap="round" transform="translate(0 -2)"/>');
    });
    for (var k2 = 0; k2 <= 8; k2++) {
      var vv = 0.32 + k2 * 0.085, base = fp(vv, 0), top = fp(vv, 0.42);
      var pw = Math.max(5, g.chickW * 0.14 * base.scale);
      s += scenePiece("Poste de la valla lateral", '<ellipse cx="' + n1(base.x + 2) + '" cy="' + n1(base.y + 2) +
        '" rx="' + n1(pw * 1.15) + '" ry="' + n1(pw * 0.34) +
        '" fill="rgba(23,63,95,.2)"/>' +
        '<rect x="' + n1(top.x - pw / 2) + '" y="' + n1(top.y) +
        '" width="' + n1(pw) + '" height="' + n1(base.y - top.y) +
        '" rx="' + n1(pw * 0.32) + '" fill="#8a5a2b" stroke="' + INK +
        '" stroke-width="2.6"/>' +
        '<ellipse cx="' + n1(top.x) + '" cy="' + n1(top.y) + '" rx="' +
        n1(pw * 0.72) + '" ry="' + n1(pw * 0.3) + '" fill="#ffffff"/>');
    }
  })();
  return s + "</svg>";
}


/* ---------- Pista de hielo: a patinar con inercia ❄️ ---------- */
function sceneryPista() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("I");
  /* Bosque nevado al fondo */
  var forest = [[0.19, 0.26], [0.26, 0.34], [0.33, 0.26], [0.4, 0.33], [0.47, 0.24],
    [0.56, 0.24], [0.63, 0.33], [0.7, 0.26], [0.77, 0.33], [0.84, 0.24]];
  forest.forEach(function (t, i) { s += pineAt(W * t[0], FT + 6, DH * t[1], i % 2 === 0); });
  /* Guirnalda de luces sobre la pista */
  s += bunting(W * 0.14, W * 0.86, DH * 0.06, DH * 0.045, Math.min(W, DH) * 0.034);
  [0.16, 0.3, 0.44, 0.56, 0.7, 0.84].forEach(function (fx, i) {
    var ly = DH * 0.06 + DH * 0.045 * 2 * 2 * fx * (1 - fx) + Math.min(W, DH) * 0.04;
    s += scenePiece("Luces de colores", '<circle class="twinkle" style="animation-delay:' + (i * 0.27).toFixed(2) +
      's" cx="' + n1(W * fx) + '" cy="' + n1(ly) + '" r="' + n1(Math.min(W, DH) * 0.014 + 2) +
      '" fill="' + ["#ffd93b", "#ff8fab", "#8fd8f2"][i % 3] + '"/>');
  });
  /* Letrero de la pista */
  var fs = clamp(Math.min(W, DH) * 0.042, 13, 30);
  var signW = fs * 9.6;
  s += scenePiece("Cartel de la pista", '<rect x="' + n1(W * 0.5 - signW / 2) + '" y="' + n1(DH * 0.13) + '" width="' + n1(signW) +
    '" height="' + n1(fs * 1.7) + '" rx="' + n1(fs * 0.55) + '" fill="#1b6ac9" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M' + n1(W * 0.5 - signW / 2 + 8) + ' ' + n1(DH * 0.13 + 5) + ' Q' + n1(W * 0.5) + ' ' +
    n1(DH * 0.13 - 4) + ' ' + n1(W * 0.5 + signW / 2 - 8) + ' ' + n1(DH * 0.13 + 5) +
    ' L' + n1(W * 0.5 + signW / 2 - 16) + ' ' + n1(DH * 0.13 + 12) + ' Q' + n1(W * 0.5) + ' ' +
    n1(DH * 0.13 + 4) + ' ' + n1(W * 0.5 - signW / 2 + 16) + ' ' + n1(DH * 0.13 + 12) + ' Z" fill="#ffffff"/>' +
    '<text x="' + n1(W * 0.5) + '" y="' + n1(DH * 0.13 + fs * 1.22) + '" text-anchor="middle" ' +
    'font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' + n1(fs) +
    '" fill="#ffffff">❄ PISTA DE HIELO ❄</text>');
  /* Nieve alrededor y la pista ovalada de hielo */
  s += scenePiece("Base del suelo nevado", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#snowI)"/>' +
    '<path d="M0 ' + n1(FT) + ' Q' + n1(W * 0.3) + ' ' + n1(FT - FH * 0.05) + ' ' + n1(W * 0.55) + ' ' + n1(FT) +
    ' Q' + n1(W * 0.8) + ' ' + n1(FT + 6) + ' ' + W + ' ' + n1(FT) + ' V' + n1(FT + FH * 0.09) +
    ' Q' + n1(W * 0.5) + ' ' + n1(FT + FH * 0.15) + ' 0 ' + n1(FT + FH * 0.09) + ' Z" fill="#ffffff"/>');
  var icy = FT + FH * 0.55, irx = W * 0.42, iry = DFH * 0.42;
  s += scenePiece("Pista de hielo", '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(icy) + '" rx="' + n1(irx * 1.03) + '" ry="' + n1(iry * 1.06) +
    '" fill="#ffffff"/>' +
    '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(icy) + '" rx="' + n1(irx) + '" ry="' + n1(iry) +
    '" fill="#bdeffd" stroke="#5db2f0" stroke-width="4.5"/>' +
    '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(icy) + '" rx="' + n1(irx * 0.86) + '" ry="' + n1(iry * 0.84) +
    '" fill="#d6f2ff"/>' +
    /* Círculo central y líneas de la pista */
    '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(icy) + '" rx="' + n1(irx * 0.2) + '" ry="' + n1(iry * 0.34) +
    '" fill="none" stroke="#5db2f0" stroke-width="4"/>' +
    '<circle cx="' + n1(W * 0.5) + '" cy="' + n1(icy) + '" r="5" fill="#2b84d8"/>' +
    '<path d="M' + n1(W * 0.5) + ' ' + n1(icy - iry * 0.84) + ' V' + n1(icy + iry * 0.84) +
    '" stroke="#ff8fab" stroke-width="4" opacity=".75"/>' +
    '<ellipse cx="' + n1(W * 0.24) + '" cy="' + n1(icy) + '" rx="' + n1(irx * 0.13) + '" ry="' + n1(iry * 0.26) +
    '" fill="none" stroke="#8fd0a8" stroke-width="3.6"/>' +
    '<ellipse cx="' + n1(W * 0.76) + '" cy="' + n1(icy) + '" rx="' + n1(irx * 0.13) + '" ry="' + n1(iry * 0.26) +
    '" fill="none" stroke="#8fd0a8" stroke-width="3.6"/>');
  /* Marcas de patines: arcos blancos sobre el hielo */
  for (var i = 0; i < 9; i++) {
    var mx = W * (0.17 + (i % 3) * 0.26 + Math.floor(i / 3) * 0.05);
    var my = icy + iry * (-0.5 + Math.floor(i / 3) * 0.45);
    s += scenePiece("Marca del hielo", '<path d="M' + n1(mx) + ' ' + n1(my) + ' Q' + n1(mx + W * 0.07) + ' ' + n1(my - iry * 0.16) +
      ' ' + n1(mx + W * 0.12) + ' ' + n1(my + iry * 0.04) +
      '" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>');
  }
  /* Valla trasera de la pista (tablas blancas con franja azul) */
  var bh = FH * 0.13, by = FT - bh + 6;
  s += scenePiece("Banda de la pista", '<rect x="' + n1(W * 0.12) + '" y="' + n1(by) + '" width="' + n1(W * 0.76) + '" height="' + n1(bh) +
    '" rx="9" fill="#ffffff" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<rect x="' + n1(W * 0.12) + '" y="' + n1(by + bh * 0.62) + '" width="' + n1(W * 0.76) + '" height="' +
    n1(bh * 0.3) + '" fill="#2b84d8"/>');
  for (var p = 1; p < 10; p++) {
    s += scenePiece("Panel de la banda", '<path d="M' + n1(W * (0.12 + p * 0.076)) + ' ' + n1(by + 3) + ' V' + n1(by + bh - 3) +
      '" stroke="#bcd9f2" stroke-width="3.4"/>');
  }
  /* Línea de salida de la carrera, a un lado de la pista */
  var scx = W * 0.245, scy = FT + FH * 0.8, scw = W * 0.13, sch = FH * 0.13;
  s += '<g data-scene-name="Cartel a cuadros" transform="rotate(-12 ' + n1(scx) + ' ' + n1(scy) + ')">' +
    '<rect x="' + n1(scx - scw / 2) + '" y="' + n1(scy - sch / 2) + '" width="' + n1(scw) + '" height="' +
    n1(sch) + '" rx="6" fill="#ffffff" stroke="' + INK + '" stroke-width="3.4"/>';
  for (var sqx = 0; sqx < 6; sqx++) for (var sqy = 0; sqy < 2; sqy++) {
    if ((sqx + sqy) % 2) continue;
    s += scenePiece("Cuadro del cartel", '<rect x="' + n1(scx - scw / 2 + scw * sqx / 6) + '" y="' + n1(scy - sch / 2 + sch * sqy / 2) +
      '" width="' + n1(scw / 6) + '" height="' + n1(sch / 2) + '" fill="#274b63"/>');
  }
  s += '</g>';
  s += "<!--iso-->";
  s += snowSparkles(17, 14);
  return s + "</svg>";
}


/* ---------- Faro: mirador sobre el mar ---------- */
function sceneryFaro() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("F");
  /* Mar al fondo con olitas */
  s += scenePiece("Mar del fondo", '<rect x="0" y="' + n1(FT * 0.58) + '" width="' + W + '" height="' + n1(FT * 0.42 + 2) + '" fill="#2b84d8"/>' +
    '<rect x="0" y="' + n1(FT * 0.58) + '" width="' + W + '" height="' + n1(FT * 0.1) + '" fill="#5db2f0"/>');
  for (var wv = 0; wv < 7; wv++) {
    var wx = W * (0.34 + (wv % 4) * 0.13), wy = FT * (0.68 + Math.floor(wv / 4) * 0.16);
    s += scenePiece("Olita del mar", '<path d="M' + n1(wx) + ' ' + n1(wy) + ' q' + n1(W * 0.02) + ' -7 ' + n1(W * 0.04) + ' 0 q' +
      n1(W * 0.02) + ' -7 ' + n1(W * 0.04) + ' 0" fill="none" stroke="#dff3ff" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>');
  }
  /* Torre del faro a la izquierda, con su haz de luz */
  var lw = clamp(g.chickW * 1.85, 74, 158), lx = backSpan(g).l + lw / 2 + 4, lTop = DH * 0.16, lBase = FT + 8;
  s += scenePiece("Haz del faro", '<polygon class="lighthouse-beam" points="' + n1(lx + lw * 0.32) + ',' + n1(lTop + DH * 0.015) + ' ' +
    n1(W * 0.875) + ',' + n1(DH * 0.02) + ' ' + n1(W * 0.875) + ',' + n1(DH * 0.3) + '" fill="#fff3b0"/>');
  s += scenePiece("Torre del faro", '<defs><linearGradient id="faroBody" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#e8eef2"/><stop offset=".32" stop-color="#ffffff"/>' +
      '<stop offset=".72" stop-color="#eef3f6"/><stop offset="1" stop-color="#c3d2dc"/></linearGradient>' +
      '<linearGradient id="faroRed" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#c22e3e"/><stop offset=".34" stop-color="#e84a5c"/>' +
      '<stop offset="1" stop-color="#a82434"/></linearGradient>' +
      '<linearGradient id="faroGlass" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#fff6cf"/><stop offset="1" stop-color="#f2c14e"/></linearGradient></defs>' +
    '<ellipse cx="' + n1(lx + lw * 0.06) + '" cy="' + n1(lBase + 5) + '" rx="' + n1(lw * 0.58) +
      '" ry="' + n1(Math.max(6, DH * 0.02)) + '" fill="rgba(35,63,86,.24)"/>' +
    '<polygon points="' + n1(lx - lw / 2) + ',' + n1(lBase) + ' ' + n1(lx - lw * 0.34) + ',' + n1(lTop + DH * 0.07) +
    ' ' + n1(lx + lw * 0.34) + ',' + n1(lTop + DH * 0.07) + ' ' + n1(lx + lw / 2) + ',' + n1(lBase) +
    '" fill="url(#faroBody)" stroke="#7d99ad" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M' + n1(lx - lw * 0.2) + ' ' + n1(lTop + DH * 0.09) + ' L' + n1(lx - lw * 0.3) + ' ' + n1(lBase) +
    '" stroke="rgba(255,255,255,.75)" stroke-width="' + n1(lw * 0.09) + '" stroke-linecap="round"/>');
  [0.3, 0.58].forEach(function (f) {
    var y0 = lTop + DH * 0.07 + (lBase - lTop - DH * 0.07) * f, hh = (lBase - lTop) * 0.17;
    var hw0 = lw * (0.34 + 0.16 * f), hw1 = lw * (0.34 + 0.16 * (f + 0.17));
    s += scenePiece("Franja de la torre", '<polygon points="' + n1(lx - hw0) + ',' + n1(y0) + ' ' + n1(lx + hw0) + ',' + n1(y0) + ' ' +
      n1(lx + hw1) + ',' + n1(y0 + hh) + ' ' + n1(lx - hw1) + ',' + n1(y0 + hh) + '" fill="url(#faroRed)"/>' +
      '<path d="M' + n1(lx - hw0) + ' ' + n1(y0 + 2) + ' H' + n1(lx + hw0) +
      '" stroke="rgba(255,255,255,.5)" stroke-width="2.6"/>');
  });
  /* Galería con barandilla y linterna acristalada */
  s += scenePiece("Galería y linterna del faro", '<rect x="' + n1(lx - lw * 0.46) + '" y="' + n1(lTop + DH * 0.068) + '" width="' + n1(lw * 0.92) +
      '" height="' + n1(Math.max(6, DH * 0.018)) + '" rx="3.4" fill="#5b7d94" stroke="#3d5a6e" stroke-width="2.4"/>' +
    [-0.4, -0.24, -0.08, 0.08, 0.24, 0.4].map(function (f) {
      return '<path d="M' + n1(lx + lw * f) + ' ' + n1(lTop + DH * 0.068) + ' V' +
        n1(lTop + DH * 0.028) + '" stroke="#3d5a6e" stroke-width="3"/>';
    }).join("") +
    '<path d="M' + n1(lx - lw * 0.44) + ' ' + n1(lTop + DH * 0.028) + ' H' + n1(lx + lw * 0.44) +
      '" stroke="#3d5a6e" stroke-width="3.4" stroke-linecap="round"/>' +
    '<rect x="' + n1(lx - lw * 0.34) + '" y="' + n1(lTop) + '" width="' + n1(lw * 0.68) + '" height="' +
    n1(DH * 0.07) + '" rx="6" fill="url(#faroGlass)" stroke="#8a6a1c" stroke-width="2.8"/>' +
    [-0.17, 0, 0.17].map(function (f) {
      return '<path d="M' + n1(lx + lw * f) + ' ' + n1(lTop + 3) + ' V' + n1(lTop + DH * 0.07 - 3) +
        '" stroke="rgba(138,106,28,.65)" stroke-width="2.4"/>';
    }).join("") +
    '<circle cx="' + n1(lx) + '" cy="' + n1(lTop + DH * 0.035) + '" r="' + n1(Math.min(W, DH) * 0.026) + '" fill="#fff8d6" stroke="#d98e04" stroke-width="3"/>' +
    '<path d="M' + n1(lx - lw * 0.52) + ' ' + n1(lTop + 2) + ' Q' + n1(lx) + ' ' + n1(lTop - DH * 0.1) + ' ' +
    n1(lx + lw * 0.52) + ' ' + n1(lTop + 2) + ' Z" fill="url(#faroRed)" stroke="#8e1f2d" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<circle cx="' + n1(lx) + '" cy="' + n1(lTop - DH * 0.082) + '" r="' + n1(Math.max(3.4, lw * 0.035)) + '" fill="#e8c15a" stroke="#9a7414" stroke-width="2"/>' +
    '<path d="M' + n1(lx - lw * 0.3) + ' ' + n1(lTop - DH * 0.045) + ' Q' + n1(lx) + ' ' + n1(lTop - DH * 0.075) +
    ' ' + n1(lx + lw * 0.3) + ' ' + n1(lTop - DH * 0.045) + ' L' + n1(lx + lw * 0.2) + ' ' + n1(lTop - DH * 0.02) +
    ' Q' + n1(lx) + ' ' + n1(lTop - DH * 0.04) + ' ' + n1(lx - lw * 0.2) + ' ' + n1(lTop - DH * 0.02) + ' Z" fill="#ffffff"/>' +
    '<path d="M' + n1(lx - lw * 0.2) + ' ' + n1(lBase) + ' V' + n1(lBase - DH * 0.11) + ' A' + n1(lw * 0.2) + ' ' +
    n1(lw * 0.2) + ' 0 0 1 ' + n1(lx + lw * 0.2) + ' ' + n1(lBase - DH * 0.11) + ' V' + n1(lBase) +
    ' Z" fill="#efe8d8" stroke="#7d99ad" stroke-width="2.4"/>' +
    '<path d="M' + n1(lx - lw * 0.15) + ' ' + n1(lBase) + ' V' + n1(lBase - DH * 0.105) + ' A' + n1(lw * 0.15) + ' ' +
    n1(lw * 0.15) + ' 0 0 1 ' + n1(lx + lw * 0.15) + ' ' + n1(lBase - DH * 0.105) + ' V' + n1(lBase) +
    ' Z" fill="#6e4a22" stroke="#4a2c14" stroke-width="2.6"/>' +
    '<circle cx="' + n1(lx + lw * 0.08) + '" cy="' + n1(lBase - DH * 0.055) + '" r="3.4" fill="#e8c15a"/>' +
    /* Ventanitas de la escalera, con su marco */
    [0.42, 0.68].map(function (f) {
      var wy = lTop + DH * 0.07 + (lBase - lTop - DH * 0.07) * f;
      return '<rect x="' + n1(lx - lw * 0.075) + '" y="' + n1(wy) + '" width="' + n1(lw * 0.15) +
        '" height="' + n1(DH * 0.045) + '" rx="' + n1(lw * 0.07) +
        '" fill="#bdeffd" stroke="#5b7d94" stroke-width="2.4"/>';
    }).join(""));
  /* Terraza-mirador de piedra con barandilla */
  s += scenePiece("Base del suelo de piedra", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + FH + '" fill="#c9d9e8"/>');
  for (var tl = 1; tl < 8; tl++)
    s += scenePiece("Junta del suelo", '<path d="M' + n1(W * tl / 8) + ' ' + n1(FT) + ' L' + n1(W * (tl / 8 + (tl - 4) * 0.02)) + ' ' + H + '" stroke="#a9c6de" stroke-width="3.4"/>');
  [0.3, 0.58, 0.84].forEach(function (fy) {
    s += scenePiece("Junta del suelo", '<path d="M0 ' + n1(FT + FH * fy) + ' H' + W + '" stroke="#a9c6de" stroke-width="3.4"/>');
  });
  s += "<!--iso-->";
  s += scenePiece("Terraza mirador", '<ellipse cx="' + n1(W * 0.54) + '" cy="' + n1(FT + FH * 0.6) + '" rx="' + n1(W * 0.315) + '" ry="' +
    n1(FH * 0.3) + '" fill="#dcecf8" stroke="#9fc6e8" stroke-width="3.6"/>');
  /* Barandilla del mirador */
  s += scenePiece("Barandilla del mirador", '<path d="M' + n1(W * 0.32) + ' ' + n1(FT + FH * 0.02) + ' H' + n1(W * 0.875) + '" stroke="#6e4a22" stroke-width="6" stroke-linecap="round"/>');
  for (var rp = 0; rp <= 10; rp++) {
    var rx = W * (0.335 + rp * 0.052);
    s += scenePiece("Barrote de la barandilla", '<path d="M' + n1(rx) + ' ' + n1(FT + FH * 0.02) + ' V' + n1(FT + FH * 0.14) + '" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/>');
  }
  /* Camino de piedra por la izquierda hacia el Muelle: sale
     por el borde izquierdo de la terraza, nunca por el mar */
  s += scenePiece("Camino de la terraza", '<path d="M0 ' + n1(FT + FH * 0.5) + ' L' + n1(W * 0.3) + ' ' + n1(FT + FH * 0.5) +
    ' Q' + n1(W * 0.37) + ' ' + n1(FT + FH * 0.61) + ' ' + n1(W * 0.3) + ' ' + n1(FT + FH * 0.72) +
    ' L0 ' + n1(FT + FH * 0.72) + ' Z" fill="#dcb87c" stroke="#b98d4f" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M' + n1(W * 0.02) + ' ' + n1(FT + FH * 0.61) + ' H' + n1(W * 0.3) +
    '" stroke="#fff8e6" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1 12"/>');
  [0.5, 0.72].forEach(function (fv) {
    var fp3 = roomPoint(0.015, fv), pw3 = Math.max(6, g.chickW * 0.17 * fp3.scale);
    var ph3 = g.chickW * 136 / 120 * fp3.scale * 0.52;
    s += scenePiece("Poste de la valla", '<rect x="' + n1(fp3.x - pw3 / 2) + '" y="' + n1(fp3.y - ph3) + '" width="' + n1(pw3) +
      '" height="' + n1(ph3) + '" rx="' + n1(pw3 * 0.32) + '" fill="#8a5a2b" stroke="' + INK +
      '" stroke-width="2.6"/><circle cx="' + n1(fp3.x) + '" cy="' + n1(fp3.y - ph3 - 3) +
      '" r="' + n1(pw3 * 0.52) + '" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>');
  });
  /* Cartelito en la puerta: dentro también hay faro */
  s += entraSign(lx, lBase - DH * 0.155, "ENTRA ↓", "#e63946", "sign:entra-faro");
  var fs2 = clamp(Math.min(W, DH) * 0.034, 11, 24);
  s += scenePiece("Cartel del faro", '<rect x="' + n1(W * 0.62 - fs2 * 3.4) + '" y="' + n1(FT - fs2 * 1.9) + '" width="' + n1(fs2 * 6.8) +
    '" height="' + n1(fs2 * 1.55) + '" rx="' + n1(fs2 * 0.5) + '" fill="#155aab" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<text x="' + n1(W * 0.62) + '" y="' + n1(FT - fs2 * 0.82) + '" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' +
    n1(fs2) + '" fill="#ffffff">MIRADOR</text>');
  s += snowSparkles(23, 12);
  return s + "</svg>";
}

/* ---------- Interior del Faro: mirador y lente ---------- */
function sceneryFaroInterior() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Pared del fondo", '<defs>' +
    '<linearGradient id="faroIntWall" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#fff3d9"/><stop offset="1" stop-color="#f2d5a7"/></linearGradient>' +
    '<linearGradient id="faroIntSky" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#8fd8f2"/><stop offset=".62" stop-color="#dff3ff"/>' +
    '<stop offset=".63" stop-color="#2b84d8"/><stop offset="1" stop-color="#155aab"/></linearGradient>' +
    '<linearGradient id="faroIntFloor" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#c98d54"/><stop offset="1" stop-color="#8a5a2b"/></linearGradient>' +
    '</defs>');
  /* Pared curva de la torre, con franjas del faro */
  s += scenePiece("Pared curva de la torre", '<rect x="0" y="0" width="' + W + '" height="' + n1(FT) + '" fill="url(#faroIntWall)"/>');
  [0.16, 0.42].forEach(function (f) {
    s += scenePiece("Franja de la pared", '<path d="M0 ' + n1(FT * f) + ' Q' + n1(W * 0.5) + ' ' + n1(FT * (f + 0.07)) +
      ' ' + W + ' ' + n1(FT * f) + ' L' + W + ' ' + n1(FT * (f + 0.13)) +
      ' Q' + n1(W * 0.5) + ' ' + n1(FT * (f + 0.2)) + ' 0 ' + n1(FT * (f + 0.13)) +
      ' Z" fill="#e63946" opacity=".82"/>');
  });
  s += scenePiece("Techo curvo", '<path d="M0 0 H' + W + ' V' + n1(DH * 0.045) + ' Q' + n1(W * 0.5) + ' ' +
    n1(DH * 0.1) + ' 0 ' + n1(DH * 0.045) + ' Z" fill="#8a5a2b"/>');
  /* Gran ventana-mirador: mar, isla, montaña y plaza a lo lejos */
  var wx0 = W * 0.36, wx1 = W * 0.78, wy1 = FT - DH * 0.035, wy0 = Math.max(DH * 0.09, wy1 - W * 0.44);
  s += scenePiece("Ventanal mirador", '<path d="M' + n1(wx0) + ' ' + n1(wy1) + ' V' + n1(wy0 + DH * 0.12) +
    ' Q' + n1(wx0) + ' ' + n1(wy0) + ' ' + n1((wx0 + wx1) / 2) + ' ' + n1(wy0) +
    ' Q' + n1(wx1) + ' ' + n1(wy0) + ' ' + n1(wx1) + ' ' + n1(wy0 + DH * 0.12) +
    ' V' + n1(wy1) + ' Z" fill="url(#faroIntSky)" stroke="' + INK + '" stroke-width="5"/>');
  s += scenePiece("Sol por la ventana", '<circle cx="' + n1(W * 0.71) + '" cy="' + n1(DH * 0.19) + '" r="' +
    n1(Math.min(W, DH) * 0.035) + '" fill="#ffd93b" stroke="#d98e04" stroke-width="3.5"/>');
  s += scenePiece("Islita por la ventana", '<polygon points="' + n1(W * 0.44) + ',' + n1(FT - DH * 0.16) + ' ' +
    n1(W * 0.56) + ',' + n1(DH * 0.24) + ' ' + n1(W * 0.68) + ',' +
    n1(FT - DH * 0.16) + '" fill="#bcd9f2" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<polygon points="' + n1(W * 0.56) + ',' + n1(DH * 0.24) + ' ' +
    n1(W * 0.592) + ',' + n1(DH * 0.315) + ' ' + n1(W * 0.56) + ',' +
    n1(DH * 0.345) + ' ' + n1(W * 0.53) + ',' + n1(DH * 0.31) + '" fill="#ffffff"/>');
  s += scenePiece("Mar por la ventana", '<path d="M' + n1(wx0 + 8) + ' ' + n1(FT - DH * 0.13) + ' Q' + n1(W * 0.55) + ' ' +
    n1(FT - DH * 0.22) + ' ' + n1(wx1 - 8) + ' ' + n1(FT - DH * 0.13) +
    ' L' + n1(wx1 - 8) + ' ' + n1(wy1 - 4) + ' L' + n1(wx0 + 8) + ' ' +
    n1(wy1 - 4) + ' Z" fill="#ffffff" opacity=".92"/>');
  [[0.47, 0.16], [0.66, 0.13], [0.74, 0.17]].forEach(function (pt) {
    var px = W * pt[0], py = FT - DH * pt[1], ps = Math.min(W, DH) * 0.045;
    s += scenePiece("Pino por la ventana", '<polygon points="' + n1(px) + ',' + n1(py - ps) + ' ' + n1(px + ps * 0.55) +
      ',' + n1(py) + ' ' + n1(px - ps * 0.55) + ',' + n1(py) +
      '" fill="#2e8b57" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>');
  });
  for (var wv = 0; wv < 5; wv++) {
    var wvx = W * (0.4 + wv * 0.075), wvy = FT - DH * (0.075 + (wv % 2) * 0.025);
    s += scenePiece("Olita por la ventana", '<path d="M' + n1(wvx) + ' ' + n1(wvy) + ' q' + n1(W * 0.016) + ' -6 ' +
      n1(W * 0.032) + ' 0 q' + n1(W * 0.016) + ' -6 ' + n1(W * 0.032) +
      ' 0" fill="none" stroke="#dff3ff" stroke-width="3" stroke-linecap="round" opacity=".9"/>');
  }
  /* Marcos de la ventana */
  s += scenePiece("Marcos de la ventana", '<path d="M' + n1((wx0 + wx1) / 2) + ' ' + n1(wy0 + 4) + ' V' + n1(wy1) +
    ' M' + n1(wx0 + 4) + ' ' + n1((wy0 + wy1) / 2) + ' H' + n1(wx1 - 4) +
    '" stroke="#6e4a22" stroke-width="6" stroke-linecap="round"/>');
  /* Lente del faro brillando a la izquierda de la ventana */
  var lensX = W * 0.27, lensY = DH * 0.2, lensR = Math.min(W, DH) * 0.062;
  s += scenePiece("Lente del faro", '<circle cx="' + n1(lensX) + '" cy="' + n1(lensY) + '" r="' + n1(lensR * 1.45) +
    '" fill="#fff3b0" opacity=".55"/>' +
    '<circle cx="' + n1(lensX) + '" cy="' + n1(lensY) + '" r="' + n1(lensR) +
    '" fill="#ffd93b" stroke="' + INK + '" stroke-width="4.5"/>' +
    '<circle cx="' + n1(lensX) + '" cy="' + n1(lensY) + '" r="' + n1(lensR * 0.62) +
    '" fill="#fff8d6" stroke="#d98e04" stroke-width="3.5"/>' +
    '<circle cx="' + n1(lensX) + '" cy="' + n1(lensY) + '" r="' + n1(lensR * 0.3) +
    '" fill="#ffffff"/>' +
    '<path d="M' + n1(lensX) + ' ' + n1(lensY + lensR) + ' V' + n1(FT - DH * 0.02) +
    '" stroke="#6e4a22" stroke-width="7" stroke-linecap="round"/>');
  /* Escalera de caracol decorativa a la derecha */
  for (var st = 0; st < 6; st++) {
    var sx = W * (0.835 - st * 0.012), sy = FT - DH * (0.04 + st * 0.075);
    s += scenePiece("Cuadro del farero", '<rect x="' + n1(sx - W * 0.045 + 4) + '" y="' + n1(sy + 6) +
      '" width="' + n1(W * 0.09) + '" height="' + n1(Math.max(7, DH * 0.018)) +
      '" rx="5" fill="rgba(70,60,40,.32)"/>' +
      '<rect x="' + n1(sx - W * 0.045) + '" y="' + n1(sy) + '" width="' +
      n1(W * 0.09) + '" height="' + n1(Math.max(7, DH * 0.018)) +
      '" rx="5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M' + n1(sx - W * 0.04) + ' ' + n1(sy + 2.5) + ' H' +
      n1(sx + W * 0.04) + '" stroke="rgba(255,255,255,.5)" stroke-width="2.6" stroke-linecap="round"/>');
  }
  s += scenePiece("Escalera de mano", '<path d="M' + n1(W * 0.862) + ' ' + n1(FT) + ' V' + n1(DH * 0.14) +
    '" stroke="#6e4a22" stroke-width="6" stroke-linecap="round"/>');
  /* Puerta de salida a la izquierda */
  var dx0 = backSpan(g).l + 10, dx1 = dx0 + Math.max(W * 0.105, 54), dy1 = FT + 8, dy0 = Math.max(DH * 0.24, dy1 - g.chickW * 136 / 120 * 2.5);
  s += scenePiece("Puerta de salida", '<path d="M' + n1(dx0) + ' ' + n1(dy1) + ' V' + n1(dy0 + DH * 0.08) +
    ' Q' + n1(dx0) + ' ' + n1(dy0) + ' ' + n1((dx0 + dx1) / 2) + ' ' + n1(dy0) +
    ' Q' + n1(dx1) + ' ' + n1(dy0) + ' ' + n1(dx1) + ' ' + n1(dy0 + DH * 0.08) +
    ' V' + n1(dy1) + ' Z" fill="#6e4a22" stroke="' + INK + '" stroke-width="4.5"/>' +
    '<path d="M' + n1((dx0 + dx1) / 2) + ' ' + n1(dy0 + 8) + ' V' + n1(dy1 - 6) +
    '" stroke="#4a2c14" stroke-width="3.4"/>' +
    '<circle cx="' + n1(dx1 - W * 0.018) + '" cy="' + n1((dy0 + dy1) / 2) +
    '" r="' + n1(Math.min(W, DH) * 0.014) + '" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/>');
  s += entraSign((dx0 + dx1) / 2, dy0 - clamp(g.chickW * 0.26, 10.5, 18) * 0.95, "← SALIR", "#155aab", "sign:salir");
  /* Mapa del farero y lucecitas */
  s += scenePiece("Mapa del farero", '<rect x="' + n1(W * 0.225 + 6) + '" y="' + n1(DH * 0.43 + 8) +
    '" width="' + n1(W * 0.105) + '" height="' + n1(DH * 0.16) +
    '" rx="8" fill="rgba(70,60,40,.3)"/>' +
    '<rect x="' + n1(W * 0.225) + '" y="' + n1(DH * 0.43) + '" width="' + n1(W * 0.105) +
    '" height="' + n1(DH * 0.16) + '" rx="8" fill="#eaf5ff" stroke="#6e4a22" stroke-width="4"/>' +
    '<path d="M' + n1(W * 0.24) + ' ' + n1(DH * 0.55) + ' Q' + n1(W * 0.278) + ' ' +
    n1(DH * 0.47) + ' ' + n1(W * 0.315) + ' ' + n1(DH * 0.55) +
    '" fill="none" stroke="#2b84d8" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="2 7"/>' +
    '<circle cx="' + n1(W * 0.255) + '" cy="' + n1(DH * 0.5) + '" r="5" fill="#e63946"/>');
  s += scenePiece("Cuerda de lucecitas", '<path d="M' + n1(W * 0.2) + ' ' + n1(DH * 0.1) + ' Q' + n1(W * 0.53) + ' ' +
    n1(DH * 0.18) + ' ' + n1(W * 0.855) + ' ' + n1(DH * 0.09) +
    '" fill="none" stroke="#6e4a22" stroke-width="3"/>');
  for (var li = 0; li < 9; li++) {
    var lx2 = W * (0.235 + li * 0.074);
    var ly2 = DH * (0.125 + Math.sin(li / 8 * Math.PI) * 0.035);
    s += scenePiece("Bombilla", '<circle cx="' + n1(lx2) + '" cy="' + n1(ly2) + '" r="' +
      n1(Math.min(W, DH) * 0.011) + '" fill="' +
      ["#ffd93b", "#ff8fab", "#8fd8f2"][li % 3] + '" stroke="#6e4a22" stroke-width="2"/>');
  }
  /* Suelo de madera y alfombra redonda */
  s += scenePiece("Base del suelo", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + FH + '" fill="url(#faroIntFloor)"/>');
  for (var pl = 1; pl < 9; pl++)
    s += scenePiece("Tabla del suelo", '<path d="M' + n1(W * pl / 9) + ' ' + n1(FT) + ' L' +
      n1(W * (pl / 9 + (pl - 4.5) * 0.018)) + ' ' + H + '" stroke="#6e4a22" stroke-width="3.2" opacity=".65"/>');
  [0.32, 0.62, 0.86].forEach(function (fy) {
    s += scenePiece("Junta del suelo", '<path d="M0 ' + n1(FT + FH * fy) + ' H' + W + '" stroke="#6e4a22" stroke-width="3.2" opacity=".55"/>');
  });
  s += "<!--iso-->";
  s += scenePiece("Alfombra redonda", isoRug(W * 0.52, FT + FH * 0.58, W * 0.3, DFH * 0.3, "#e6396b", 'opacity=".88"') +
    isoRug(W * 0.52, FT + FH * 0.58, W * 0.24, DFH * 0.22, "#ff8fab") +
    isoRug(W * 0.52, FT + FH * 0.58, W * 0.16, DFH * 0.14, "#ffd9e4"));
  return s + "</svg>";
}


/* ---------- Pista de carreras: circuito nevado ---------- */
function sceneryCircuito() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("C");
  /* Colinas y grada pequeña al fondo */
  var gw = clamp(g.chickW * 3.4, 140, 290), gx = W * 0.5 - gw / 2, gy = FT - clamp(g.chickW * 1.35, 56, 112);
  s += '<g data-scene-name="Gradas"><rect x="' + n1(gx) + '" y="' + n1(gy) + '" width="' + n1(gw) + '" height="' + n1(FT - gy + FH * 0.03) +
    '" rx="12" fill="#ffe3ba" stroke="' + INK + '" stroke-width="4"/>' +
    '<polygon points="' + n1(gx - gw * 0.05) + ',' + n1(gy + 4) + ' ' + n1(gx + gw * 0.5) + ',' + n1(gy - g.chickW * 0.55) +
    ' ' + n1(gx + gw * 1.05) + ',' + n1(gy + 4) + '" fill="#e63946" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M' + n1(gx + gw * 0.12) + ' ' + n1(gy - g.chickW * 0.34) + ' Q' + n1(gx + gw * 0.5) + ' ' + n1(gy - g.chickW * 0.58) +
    ' ' + n1(gx + gw * 0.88) + ' ' + n1(gy - g.chickW * 0.34) + ' L' + n1(gx + gw * 0.8) + ' ' + n1(gy - g.chickW * 0.2) +
    ' Q' + n1(gx + gw * 0.5) + ' ' + n1(gy - g.chickW * 0.4) + ' ' + n1(gx + gw * 0.2) + ' ' + n1(gy - g.chickW * 0.2) + ' Z" fill="#ffffff"/>';
  for (var row = 0; row < 3; row++) {
    for (var seat = 0; seat < 9; seat++) {
      var cols = ["#ff5d8f", "#ffd93b", "#5db2f0", "#7ed957", "#b388e6"];
      s += scenePiece("Asiento de las gradas", '<circle cx="' + n1(gx + gw * (0.1 + seat * 0.1)) + '" cy="' + n1(gy + (FT - gy) * (0.3 + row * 0.24)) +
        '" r="' + n1(clamp(g.chickW * 0.11, 4.5, 9)) + '" fill="' + cols[(row + seat) % cols.length] +
        '" stroke="' + INK + '" stroke-width="2.2"/>');
    }
  }
  s += '</g>' + bunting(W * 0.14, W * 0.34, DH * 0.24, DH * 0.035, clamp(g.chickW * 0.34, 14, 28)) +
    bunting(W * 0.66, W * 0.86, DH * 0.24, DH * 0.035, clamp(g.chickW * 0.34, 14, 28));
  /* Suelo nevado y óvalo de asfalto con bordillos */
  s += scenePiece("Base del suelo nevado", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + FH + '" fill="url(#snowC)"/>' +
    '<path d="M0 ' + n1(FT) + ' Q' + n1(W * 0.3) + ' ' + n1(FT - FH * 0.05) + ' ' + n1(W * 0.55) + ' ' + n1(FT) +
    ' Q' + n1(W * 0.8) + ' ' + n1(FT + 6) + ' ' + W + ' ' + n1(FT) + ' V' + n1(FT + FH * 0.09) +
    ' Q' + n1(W * 0.5) + ' ' + n1(FT + FH * 0.15) + ' 0 ' + n1(FT + FH * 0.09) + ' Z" fill="#ffffff"/>');
  s += "<!--iso-->";
  var cx = W * 0.5, cy = FT + FH * 0.56, rx = W * 0.42, ry = DFH * 0.4;
  s += scenePiece("Óvalo de asfalto", '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx) + '" ry="' + n1(ry) +
    '" fill="#3a4756" stroke="#ffffff" stroke-width="' + n1(clamp(g.chickW * 0.16, 7, 13)) + '"/>' +
    '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx) + '" ry="' + n1(ry) +
    '" fill="none" stroke="#e63946" stroke-width="' + n1(clamp(g.chickW * 0.07, 3.5, 6)) + '" stroke-dasharray="18 14"/>' +
    '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx * 0.68) + '" ry="' + n1(ry * 0.62) +
    '" fill="#ffffff" stroke="#9fd0f5" stroke-width="4"/>' +
    '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx * 0.84) + '" ry="' + n1(ry * 0.81) +
    '" fill="none" stroke="#ffd93b" stroke-width="3.6" stroke-dasharray="14 12"/>');
  /* Línea de salida a cuadros abajo, en el óvalo */
  var sx = cx, sy = cy + ry * 0.81, sw2 = clamp(g.chickW * 1.5, 62, 126), sh2 = clamp(g.chickW * 0.42, 18, 36);
  s += '<g data-scene-name="Cartel a cuadros" transform="rotate(-4 ' + n1(sx) + ' ' + n1(sy) + ')"><rect x="' + n1(sx - sw2 / 2) + '" y="' + n1(sy - sh2 / 2) +
    '" width="' + n1(sw2) + '" height="' + n1(sh2) + '" fill="#ffffff" stroke="' + INK + '" stroke-width="3.2"/>';
  for (var qx = 0; qx < 8; qx++) for (var qy = 0; qy < 2; qy++) {
    if ((qx + qy) % 2) continue;
    s += scenePiece("Cuadro del cartel", '<rect x="' + n1(sx - sw2 / 2 + sw2 * qx / 8) + '" y="' + n1(sy - sh2 / 2 + sh2 * qy / 2) +
      '" width="' + n1(sw2 / 8) + '" height="' + n1(sh2 / 2) + '" fill="#274b63"/>');
  }
  s += '</g>';
  /* Camino al Tiovivo por la derecha de las gradas, sin
     pasar por encima de ellas: sube entre la grada y el pino
     y se junta con el borde de la pista */
  s += scenePiece("Camino al Tiovivo", '<path d="M' + n1(W * 0.732) + ' ' + n1(FT - 2) +
    ' Q' + n1(W * 0.75) + ' ' + n1(FT + FH * 0.3) + ' ' + n1(W * 0.775) + ' ' + n1(FT + FH * 0.52) +
    ' L' + n1(W * 0.885) + ' ' + n1(FT + FH * 0.52) +
    ' Q' + n1(W * 0.865) + ' ' + n1(FT + FH * 0.28) + ' ' + n1(W * 0.848) + ' ' + n1(FT - 2) +
    ' Z" fill="#e3d5b8" stroke="#c9b58c" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M' + n1(W * 0.79) + ' ' + n1(FT + FH * 0.03) +
    ' Q' + n1(W * 0.805) + ' ' + n1(FT + FH * 0.26) + ' ' + n1(W * 0.828) + ' ' + n1(FT + FH * 0.48) +
    '" fill="none" stroke="#fff8e6" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1 12"/>');
  for (var cst = 0; cst < 4; cst++) {
    var csy = FT + FH * (0.12 + cst * 0.12), csx = W * (0.788 + cst * 0.012 + (cst % 2) * 0.02);
    s += scenePiece("Piedra del camino", '<ellipse cx="' + n1(csx) + '" cy="' + n1(csy) + '" rx="' + n1(W * 0.024) +
      '" ry="' + n1(DFH * 0.028) + '" fill="#c9a45e" stroke="#a87f3d" stroke-width="2.6"/>');
  }
  var fsC = clamp(g.chickW * 0.29, 12.5, 24);
  s += scenePiece("Letrero de carreras", '<rect x="' + n1(W * 0.42 - fsC * 5.2) + '" y="' + n1(FT - fsC * 2.15) + '" width="' + n1(fsC * 10.4) +
    '" height="' + n1(fsC * 1.55) + '" rx="' + n1(fsC * 0.5) + '" fill="#e63946" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<text x="' + n1(W * 0.42) + '" y="' + n1(FT - fsC * 1.05) + '" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' +
    n1(fsC) + '" fill="#ffffff">PISTA DE CARRERAS</text>');
  s += snowSparkles(29, 12);
  return s + "</svg>";
}

/* ---------- Montaña: pico, refugio y pista de trineo ---------- */
function sceneryMontana() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("M");
  /* Picos nevados al fondo */
  s += scenePiece("Picos nevados", '<polygon points="' + n1(W * 0.3) + ',' + n1(FT + 6) + ' ' + n1(W * 0.56) + ',' + n1(DH * 0.05) +
    ' ' + n1(W * 0.84) + ',' + n1(FT + 6) + '" fill="#bcd9f2" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<polygon points="' + n1(W * 0.56) + ',' + n1(DH * 0.05) + ' ' + n1(W * 0.64) + ',' + n1(DH * 0.2) + ' ' +
    n1(W * 0.56) + ',' + n1(DH * 0.26) + ' ' + n1(W * 0.48) + ',' + n1(DH * 0.19) + '" fill="#ffffff"/>' +
    '<polygon points="' + n1(W * 0.68) + ',' + n1(FT + 6) + ' ' + n1(W * 0.84) + ',' + n1(DH * 0.18) +
    ' ' + n1(W * 0.875) + ',' + n1(FT + 6) + '" fill="#a9cdec" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<polygon points="' + n1(W * 0.84) + ',' + n1(DH * 0.18) + ' ' + n1(W * 0.865) + ',' + n1(DH * 0.27) + ' ' +
    n1(W * 0.84) + ',' + n1(DH * 0.31) + ' ' + n1(W * 0.812) + ',' + n1(DH * 0.26) + '" fill="#ffffff"/>' +
    '<path d="M' + n1(W * 0.56) + ' ' + n1(DH * 0.05) + ' V' + n1(DH * 0.005) + '" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
    '<polygon points="' + n1(W * 0.56) + ',' + n1(DH * 0.005) + ' ' + n1(W * 0.56 + Math.min(W, DH) * 0.045) + ',' +
    n1(DH * 0.025) + ' ' + n1(W * 0.56) + ',' + n1(DH * 0.045) + '" fill="#e63946" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>');
  /* Refugio de montaña a la izquierda */
  s += building(W * 0.135, W * 0.24, DH * 0.32, FT + 6, "#ffe3ba", "#8a5a2b", "REFUGIO", "#6e4a22", "#4a2c14", true);
  s += bunting(W * 0.385, W * 0.48, DH * 0.3, DH * 0.03, Math.min(W, DH) * 0.032);
  /* Suelo nevado con la pista de trineo serpenteando */
  s += '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + FH + '" fill="url(#snowM)"/>' +
    '<path d="M0 ' + n1(FT) + ' Q' + n1(W * 0.3) + ' ' + n1(FT - FH * 0.05) + ' ' + n1(W * 0.55) + ' ' + n1(FT) +
    ' Q' + n1(W * 0.8) + ' ' + n1(FT + 6) + ' ' + W + ' ' + n1(FT) + ' V' + n1(FT + FH * 0.09) +
    ' Q' + n1(W * 0.5) + ' ' + n1(FT + FH * 0.15) + ' 0 ' + n1(FT + FH * 0.09) + ' Z" fill="#ffffff"/>' +
    '<!--iso--><path d="M' + n1(W * 0.58) + ' ' + n1(FT + FH * 0.02) + ' Q' + n1(W * 0.4) + ' ' + n1(FT + FH * 0.3) + ' ' +
    n1(W * 0.55) + ' ' + n1(FT + FH * 0.52) + ' Q' + n1(W * 0.72) + ' ' + n1(FT + FH * 0.74) + ' ' +
    n1(W * 0.6) + ' ' + H + ' L' + n1(W * 0.88) + ' ' + H + ' Q' + n1(W * 0.92) + ' ' + n1(FT + FH * 0.68) +
    ' ' + n1(W * 0.74) + ' ' + n1(FT + FH * 0.46) + ' Q' + n1(W * 0.6) + ' ' + n1(FT + FH * 0.24) + ' ' +
    n1(W * 0.76) + ' ' + n1(FT + FH * 0.02) + ' Z" fill="#dff2ff" stroke="#9fd0f5" stroke-width="4"/>';
  /* Banderitas de la pista */
  [[0.52, 0.16], [0.46, 0.42], [0.66, 0.62], [0.6, 0.86]].forEach(function (pt, i) {
    var fx = W * pt[0], fy = FT + FH * pt[1], fh = Math.min(W, DH) * 0.07;
    s += scenePiece("Poste de la valla", '<path d="M' + n1(fx) + ' ' + n1(fy) + ' V' + n1(fy - fh) + '" stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '<polygon points="' + n1(fx) + ',' + n1(fy - fh) + ' ' + n1(fx + fh * 0.85) + ',' + n1(fy - fh * 0.78) +
      ' ' + n1(fx) + ',' + n1(fy - fh * 0.55) + '" fill="' + (i % 2 ? "#2b84d8" : "#e63946") +
      '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>');
  });
  s += snowSparkles(31, 16);
  return s + "</svg>";
}

/* ---------- Refugio: cabaña acogedora en la Montaña ----------
   Pared de troncos, chimenea con fuego, ventanal a los picos,
   sofá y mesa para merendar… y una estantería con un libro
   dorado que brilla un pelín. Quien lo toca descubre algo. */
function refugioBookGeom() {
  var g = roomGeom, bs = backSpan(g);
  var bw = clamp(g.w * 0.15, 72, 170);
  var base = g.floorTop + 10;
  var top = base - g.chickW * 136 / 120 * 2.7;
  return { x: bs.r - bw - 8, w: bw, top: top, base: base };
}
function sceneryRefugio() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT;
  var bs = backSpan(g), chickH = g.chickW * 136 / 120;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Pared de troncos", '<defs><linearGradient id="wallR" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#a8743c"/><stop offset="1" stop-color="#8a5a2b"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + n1(FT + 2) + '" fill="url(#wallR)"/>');
  /* Troncos horizontales con su luz y su sombra */
  var logH = Math.max(16, FT / 9);
  for (var ly = logH; ly < FT; ly += logH) {
    s += scenePiece("Tronco de la pared", '<path d="M0 ' + n1(ly) + ' H' + W + '" stroke="#6e4a22" stroke-width="3.4"/>' +
      '<path d="M0 ' + n1(ly + 3.4) + ' H' + W + '" stroke="rgba(255,227,186,.35)" stroke-width="2.6"/>');
  }
  /* Postes de esquina dentro del límite de la sala */
  [bs.l - 7, bs.r - 7].forEach(function (px) {
    s += scenePiece("Viga de la pared", '<rect x="' + n1(px) + '" y="0" width="14" height="' + n1(FT + 2) +
      '" fill="#6e4a22" stroke="' + INK + '" stroke-width="3"/>');
  });
  /* Viga del techo con guirnalda de luces */
  s += scenePiece("Viga del techo", '<rect x="0" y="0" width="' + W + '" height="' + n1(Math.max(14, DH * 0.035)) +
    '" fill="#54370f"/>');
  s += bunting(W * 0.3, W * 0.72, DH * 0.045, DH * 0.028, Math.min(W, DH) * 0.03);
  /* Puerta de salida a la Montaña, a la izquierda */
  var dg = exitDoorGeom();
  s += exitDoorSVG(dg.x, dg.w, dg.base, "#6e4a22");
  /* Sin letrero de madera: la pastilla de zona ya dice
     EL REFUGIO y lo tapaba (captura de Robert). */
  var signFs = clamp(g.chickW * 0.3, 12, 22);
  var signY = DH * 0.055;
  /* Ventanal con los picos nevados y cortinas de cuadros */
  var ww = clamp(W * 0.105, 50, 124), wx = W * 0.385 - ww / 2;
  var wy = signY + signFs * 0.6, wh = Math.min(FT * 0.52, chickH * 2.1);
  s += scenePiece("Ventana", '<g><path d="M' + n1(wx) + ' ' + n1(wy + wh) + ' V' + n1(wy + ww / 2) +
    ' A' + n1(ww / 2) + ' ' + n1(ww / 2) + ' 0 0 1 ' + n1(wx + ww) + ' ' + n1(wy + ww / 2) +
    ' V' + n1(wy + wh) + ' Z" fill="#bdeffd" stroke="' + INK + '" stroke-width="4"/>' +
    '<polygon points="' + n1(wx + ww * 0.08) + ',' + n1(wy + wh * 0.96) + ' ' +
    n1(wx + ww * 0.42) + ',' + n1(wy + wh * 0.3) + ' ' + n1(wx + ww * 0.78) + ',' +
    n1(wy + wh * 0.96) + '" fill="#bcd9f2" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<polygon points="' + n1(wx + ww * 0.42) + ',' + n1(wy + wh * 0.3) + ' ' +
    n1(wx + ww * 0.52) + ',' + n1(wy + wh * 0.48) + ' ' + n1(wx + ww * 0.42) + ',' +
    n1(wy + wh * 0.56) + ' ' + n1(wx + ww * 0.32) + ',' + n1(wy + wh * 0.47) +
    '" fill="#ffffff"/>' +
    pineAt(wx + ww * 0.82, wy + wh * 0.98, wh * 0.5, true) +
    '<ellipse cx="' + n1(wx + ww / 2) + '" cy="' + n1(wy + wh) + '" rx="' + n1(ww * 0.52) +
    '" ry="' + n1(wh * 0.09) + '" fill="#ffffff"/>' +
    '<path d="M' + n1(wx + ww / 2) + ' ' + n1(wy + 5) + ' V' + n1(wy + wh) +
    ' M' + n1(wx + 4) + ' ' + n1(wy + wh * 0.55) + ' H' + n1(wx + ww - 4) +
    '" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M' + n1(wx - ww * 0.08) + ' ' + n1(wy - 4) + ' Q' + n1(wx + ww * 0.14) + ' ' +
    n1(wy + wh * 0.42) + ' ' + n1(wx + ww * 0.01) + ' ' + n1(wy + wh * 0.72) +
    ' L' + n1(wx + ww * 0.2) + ' ' + n1(wy + wh * 0.72) + ' Q' + n1(wx + ww * 0.23) + ' ' +
    n1(wy + wh * 0.3) + ' ' + n1(wx + ww * 0.13) + ' ' + n1(wy - 4) +
    ' Z" fill="#e63946" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + n1(wx + ww * 1.08) + ' ' + n1(wy - 4) + ' Q' + n1(wx + ww * 0.86) + ' ' +
    n1(wy + wh * 0.42) + ' ' + n1(wx + ww * 0.99) + ' ' + n1(wy + wh * 0.72) +
    ' L' + n1(wx + ww * 0.8) + ' ' + n1(wy + wh * 0.72) + ' Q' + n1(wx + ww * 0.77) + ' ' +
    n1(wy + wh * 0.3) + ' ' + n1(wx + ww * 0.87) + ' ' + n1(wy - 4) +
    ' Z" fill="#e63946" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="' + n1(wx - 6) + '" y="' + n1(wy + wh) + '" width="' + n1(ww + 12) +
    '" height="9" rx="4.5" fill="#6e4a22" stroke="' + INK + '" stroke-width="2.8"/></g>');
  /* Chimenea de piedra con fuego vivo, en el centro */
  var fw = clamp(W * 0.16, 66, 156), fx = W * 0.53 - fw / 2;
  var fBase = FT + FH * 0.015, fTop = Math.max(FT * 0.34, fBase - chickH * 2.85);
  s += '<g data-scene-name="Chimenea"><ellipse cx="' + n1(fx + fw / 2 + 6) + '" cy="' + n1(fBase + 6) +
    '" rx="' + n1(fw * 0.56) + '" ry="8" fill="rgba(23,63,95,.24)"/>' +
    '<polygon points="' + n1(fx + fw) + ',' + n1(fTop + 8) + ' ' + n1(fx + fw + 14) + ',' +
    n1(fTop + 18) + ' ' + n1(fx + fw + 14) + ',' + n1(fBase + 7) + ' ' + n1(fx + fw) + ',' +
    n1(fBase) + '" fill="#8d7d6b" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<rect x="' + n1(fx) + '" y="' + n1(fTop) + '" width="' + n1(fw) + '" height="' +
    n1(fBase - fTop) + '" rx="10" fill="#a99a86" stroke="' + INK + '" stroke-width="4"/>';
  for (var br = 0; br < 5; br++) {
    s += scenePiece("Ladrillos de la chimenea", '<path d="M' + n1(fx + 4) + ' ' + n1(fTop + (fBase - fTop) * (0.15 + br * 0.18)) +
      ' H' + n1(fx + fw - 4) + '" stroke="#8d7d6b" stroke-width="3"/>');
  }
  var fireW = fw * 0.52, fireX = fx + fw / 2 - fireW / 2;
  var fireTop = fBase - chickH * 1.05;
  s += '<rect x="' + n1(fx - fw * 0.05) + '" y="' + n1(fTop - 9) + '" width="' + n1(fw * 1.1) +
    '" height="14" rx="7" fill="#6e4a22" stroke="' + INK + '" stroke-width="3.4"/>' +
    /* tazas y una vela en la repisa */
    '<rect x="' + n1(fx + fw * 0.14) + '" y="' + n1(fTop - 24) + '" width="13" height="15" rx="4" fill="#e63946" stroke="' + INK + '" stroke-width="2.4"/>' +
    '<rect x="' + n1(fx + fw * 0.74) + '" y="' + n1(fTop - 24) + '" width="13" height="15" rx="4" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.4"/>' +
    '<path d="M' + n1(fireX) + ' ' + n1(fBase) + ' V' + n1(fireTop + fireW / 2) +
    ' A' + n1(fireW / 2) + ' ' + n1(fireW / 2) + ' 0 0 1 ' + n1(fireX + fireW) + ' ' +
    n1(fireTop + fireW / 2) + ' V' + n1(fBase) + ' Z" fill="#3a2410" stroke="' + INK +
    '" stroke-width="3.6"/>' +
    '<ellipse class="fire-glow" cx="' + n1(fx + fw / 2) + '" cy="' + n1(fBase - chickH * 0.42) +
    '" rx="' + n1(fireW * 0.62) + '" ry="' + n1(chickH * 0.5) + '" fill="rgba(255,170,60,.35)"/>' +
    '<path d="M' + n1(fx + fw * 0.34) + ' ' + n1(fBase - 8) + ' L' + n1(fx + fw * 0.62) + ' ' +
    n1(fBase - 16) + ' M' + n1(fx + fw * 0.66) + ' ' + n1(fBase - 8) + ' L' + n1(fx + fw * 0.38) +
    ' ' + n1(fBase - 16) + '" stroke="#6e4a22" stroke-width="8" stroke-linecap="round"/>' +
    '<path class="flame" d="M' + n1(fx + fw / 2) + ' ' + n1(fBase - chickH * 0.78) +
    ' Q' + n1(fx + fw * 0.68) + ' ' + n1(fBase - chickH * 0.42) + ' ' + n1(fx + fw * 0.6) +
    ' ' + n1(fBase - 12) + ' Q' + n1(fx + fw / 2) + ' ' + n1(fBase - 6) + ' ' +
    n1(fx + fw * 0.4) + ' ' + n1(fBase - 12) + ' Q' + n1(fx + fw * 0.32) + ' ' +
    n1(fBase - chickH * 0.42) + ' ' + n1(fx + fw / 2) + ' ' + n1(fBase - chickH * 0.78) +
    ' Z" fill="#f28c28" stroke="#c96a12" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path class="flame" d="M' + n1(fx + fw / 2) + ' ' + n1(fBase - chickH * 0.52) +
    ' Q' + n1(fx + fw * 0.6) + ' ' + n1(fBase - chickH * 0.3) + ' ' + n1(fx + fw * 0.55) +
    ' ' + n1(fBase - 11) + ' Q' + n1(fx + fw / 2) + ' ' + n1(fBase - 7) + ' ' +
    n1(fx + fw * 0.45) + ' ' + n1(fBase - 11) + ' Q' + n1(fx + fw * 0.4) + ' ' +
    n1(fBase - chickH * 0.3) + ' ' + n1(fx + fw / 2) + ' ' + n1(fBase - chickH * 0.52) +
    ' Z" fill="#ffd93b"/></g>';
  /* Estantería a la derecha: libros, una plantita y UN libro
     dorado que brilla. Es la entrada secreta a la Agencia. */
  var bk = refugioBookGeom();
  var bookCols = ["#e63946", "#2b84d8", "#4caf2e", "#ff5d8f", "#9b72cf", "#2a9d8f", "#f28c28"];
  s += '<g data-scene-name="Estantería"><ellipse cx="' + n1(bk.x + bk.w / 2 + 6) + '" cy="' + n1(bk.base + 5) +
    '" rx="' + n1(bk.w * 0.56) + '" ry="7" fill="rgba(23,63,95,.24)"/>' +
    '<polygon points="' + n1(bk.x + bk.w) + ',' + n1(bk.top + 6) + ' ' +
    n1(bk.x + bk.w + 13) + ',' + n1(bk.top + 15) + ' ' + n1(bk.x + bk.w + 13) + ',' +
    n1(bk.base + 6) + ' ' + n1(bk.x + bk.w) + ',' + n1(bk.base) +
    '" fill="#54370f" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<rect x="' + n1(bk.x) + '" y="' + n1(bk.top) + '" width="' + n1(bk.w) + '" height="' +
    n1(bk.base - bk.top) + '" rx="9" fill="#6e4a22" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="' + n1(bk.x + 7) + '" y="' + n1(bk.top + 7) + '" width="' + n1(bk.w - 14) +
    '" height="' + n1(bk.base - bk.top - 14) + '" fill="#3f2a10"/>';
  var rows = 4, rowH = (bk.base - bk.top - 14) / rows;
  for (var row = 0; row < rows; row++) {
    var shelfY = bk.top + 7 + rowH * (row + 1);
    var bx2 = bk.x + 12, bi = 0;
    while (bx2 < bk.x + bk.w - 22) {
      var bw2 = 9 + ((row * 13 + bi * 37) % 8);
      var bh2 = rowH * (0.62 + ((row * 7 + bi * 29) % 20) / 100);
      /* El libro dorado: fila de en medio, bien a la vista */
      var golden = row === 1 && bx2 > bk.x + bk.w * 0.52 && bx2 < bk.x + bk.w * 0.52 + 20;
      if (golden) bw2 = 15;
      s += scenePiece("Libro", '<rect' + (golden ? ' class="secret-book"' : '') + ' x="' + n1(bx2) +
        '" y="' + n1(shelfY - 6 - bh2) + '" width="' + n1(bw2) + '" height="' + n1(bh2) +
        '" rx="2.4" fill="' + (golden ? "#ffd93b" : bookCols[(row * 3 + bi) % bookCols.length]) +
        '" stroke="' + (golden ? "#a86e04" : INK) + '" stroke-width="' + (golden ? 3 : 2) + '"/>' +
        '<path d="M' + n1(bx2 + 2.4) + ' ' + n1(shelfY - 6 - bh2 + 6) + ' H' + n1(bx2 + bw2 - 2.4) +
        '" stroke="' + (golden ? "#a86e04" : "#ffffff") + '" stroke-width="2.2" opacity=".8"/>');
      if (golden)
        s += scenePiece("Estrella del libro secreto", '<polygon class="secret-book" points="' +
          starPoints(bx2 + bw2 / 2, shelfY - 6 - bh2 / 2, 6.4, 2.9) +
          '" fill="#fff3b0" stroke="#a86e04" stroke-width="1.8" stroke-linejoin="round"/>');
      bx2 += bw2 + 2.6; bi++;
    }
    s += scenePiece("Balda", '<rect x="' + n1(bk.x + 9) + '" y="' + n1(shelfY - 7) + '" width="' + n1(bk.w - 18) +
      '" height="8" rx="3.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.4"/>');
  }
  s += '</g>';
  /* Esquís y raquetas apoyados junto a la puerta */
  var skiX = dg.x + dg.w + 12;
  s += scenePiece("Esquís", '<g stroke-linecap="round">' +
    '<path d="M' + n1(skiX) + ' ' + n1(FT + 8) + ' L' + n1(skiX + 16) + ' ' + n1(FT - chickH * 1.22) +
    '" stroke="#e63946" stroke-width="6"/>' +
    '<path d="M' + n1(skiX + 14) + ' ' + n1(FT + 8) + ' L' + n1(skiX + 30) + ' ' + n1(FT - chickH * 1.22) +
    '" stroke="#2b84d8" stroke-width="6"/>' +
    '<path d="M' + n1(skiX + 16) + ' ' + n1(FT - chickH * 1.22) + ' q10 -8 16 -2 M' +
    n1(skiX + 30) + ' ' + n1(FT - chickH * 1.22) + ' q10 -8 16 -2" fill="none" stroke="' + INK +
    '" stroke-width="3.4"/></g>');
  return s + "</svg>";
}

/* ---------- Agencia Pío: la base secreta tras la estantería ----------
   No sale en el mapa. Mapa de la isla en pantalla grande,
   pantallas de vigilancia, mesa de misiones con holograma y
   el emblema dorado de la agencia. */
function agenciaMapGeom() {
  var g = roomGeom, DH = g.dh || g.h;
  var mw = clamp(g.w * 0.34, 150, 430);
  var mh = g.chickW * 136 / 120 * 1.85;
  return { x: g.w * 0.52 - mw / 2, y: DH * 0.1, w: mw, h: mh };
}
function sceneryAgencia() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT;
  var bs = backSpan(g), chickH = g.chickW * 136 / 120;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Pared del fondo", '<defs><linearGradient id="wallA" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#22355c"/><stop offset="1" stop-color="#16233f"/></linearGradient>' +
    '<linearGradient id="screenA" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#0e2a3f"/><stop offset="1" stop-color="#0a1f33"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + n1(FT + 2) + '" fill="url(#wallA)"/>');
  /* Paneles de la base con remaches y tiras de luz */
  for (var px = 1; px < 8; px++)
    s += scenePiece("Panel de la pared", '<path d="M' + n1(W * px / 8) + ' 0 V' + n1(FT) + '" stroke="rgba(127,212,242,.16)" stroke-width="3"/>');
  s += scenePiece("Línea de luz de la pared", '<rect x="0" y="' + n1(DH * 0.035) + '" width="' + W + '" height="5" fill="#7fd4f2" opacity=".75"/>' +
    '<rect x="0" y="' + n1(FT - 7) + '" width="' + W + '" height="5" fill="#ffd93b" opacity=".8"/>');
  /* Emblema y letrero de la agencia */
  var emCx = W * 0.52, emCy = DH * 0.062, emR = clamp(g.chickW * 0.3, 15, 27);
  s += scenePiece("Emblema de la agencia", '<g><path d="M' + n1(emCx - emR * 3.4) + ' ' + n1(emCy) + ' H' + n1(emCx - emR * 1.5) +
    ' M' + n1(emCx + emR * 1.5) + ' ' + n1(emCy) + ' H' + n1(emCx + emR * 3.4) +
    '" stroke="#ffd93b" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M' + n1(emCx) + ' ' + n1(emCy - emR) + ' l' + n1(emR * 0.92) + ' ' + n1(emR * 0.34) +
    ' v' + n1(emR * 0.72) + ' q0 ' + n1(emR * 0.86) + ' ' + n1(-emR * 0.92) + ' ' + n1(emR * 1.24) +
    ' q' + n1(-emR * 0.92) + ' ' + n1(-emR * 0.38) + ' ' + n1(-emR * 0.92) + ' ' + n1(-emR * 1.24) +
    ' v' + n1(-emR * 0.72) + ' Z" fill="#ffd93b" stroke="#a86e04" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<polygon points="' + starPoints(emCx, emCy + emR * 0.12, emR * 0.52, emR * 0.24) +
    '" fill="#fff3b0" stroke="#a86e04" stroke-width="2.2" stroke-linejoin="round"/></g>');
  /* Puerta de salida (de vuelta tras la estantería) */
  var dg = exitDoorGeom();
  s += exitDoorSVG(dg.x, dg.w, dg.base, "#274b63");
  /* Pantalla grande: el mapa de la isla con sus lugares */
  var mp = agenciaMapGeom();
  s += '<g data-scene-name="Mapa grande"><rect x="' + n1(mp.x - 7) + '" y="' + n1(mp.y - 7) + '" width="' + n1(mp.w + 14) +
    '" height="' + n1(mp.h + 14) + '" rx="16" fill="#0d1526" stroke="#7fd4f2" stroke-width="4"/>' +
    '<rect x="' + n1(mp.x) + '" y="' + n1(mp.y) + '" width="' + n1(mp.w) + '" height="' + n1(mp.h) +
    '" rx="11" fill="url(#screenA)"/>' +
    '<path d="M' + n1(mp.x + mp.w * 0.14) + ' ' + n1(mp.y + mp.h * 0.62) +
    ' Q' + n1(mp.x + mp.w * 0.1) + ' ' + n1(mp.y + mp.h * 0.3) + ' ' + n1(mp.x + mp.w * 0.34) + ' ' + n1(mp.y + mp.h * 0.2) +
    ' Q' + n1(mp.x + mp.w * 0.58) + ' ' + n1(mp.y + mp.h * 0.1) + ' ' + n1(mp.x + mp.w * 0.78) + ' ' + n1(mp.y + mp.h * 0.26) +
    ' Q' + n1(mp.x + mp.w * 0.94) + ' ' + n1(mp.y + mp.h * 0.48) + ' ' + n1(mp.x + mp.w * 0.82) + ' ' + n1(mp.y + mp.h * 0.74) +
    ' Q' + n1(mp.x + mp.w * 0.6) + ' ' + n1(mp.y + mp.h * 0.94) + ' ' + n1(mp.x + mp.w * 0.36) + ' ' + n1(mp.y + mp.h * 0.88) +
    ' Q' + n1(mp.x + mp.w * 0.16) + ' ' + n1(mp.y + mp.h * 0.84) + ' ' + n1(mp.x + mp.w * 0.14) + ' ' + n1(mp.y + mp.h * 0.62) +
    ' Z" fill="rgba(127,212,242,.22)" stroke="#7fd4f2" stroke-width="3.4" stroke-linejoin="round"/>';
  /* Chinchetas de los lugares y radar */
  [[0.3, 0.3], [0.52, 0.48], [0.72, 0.36], [0.42, 0.68], [0.8, 0.66], [0.24, 0.58]].forEach(function (pt, i) {
    var cx2 = mp.x + mp.w * pt[0], cy2 = mp.y + mp.h * pt[1];
    s += scenePiece("Punto del mapa", '<circle cx="' + n1(cx2) + '" cy="' + n1(cy2) + '" r="' + n1(Math.max(4, mp.w * 0.016)) +
      '" fill="' + (i === 1 ? "#ffd93b" : "#ff8fab") + '" stroke="#0d1526" stroke-width="2"/>');
  });
  s += '<circle cx="' + n1(mp.x + mp.w * 0.52) + '" cy="' + n1(mp.y + mp.h * 0.48) +
    '" r="' + n1(mp.w * 0.13) + '" fill="none" stroke="rgba(255,217,59,.65)" stroke-width="2.6" stroke-dasharray="6 6"/>' +
    '<path d="M' + n1(mp.x + mp.w * 0.52) + ' ' + n1(mp.y + mp.h * 0.48) + ' L' +
    n1(mp.x + mp.w * 0.63) + ' ' + n1(mp.y + mp.h * 0.38) + '" stroke="#ffd93b" stroke-width="3" stroke-linecap="round"/>' +
    '<text x="' + n1(mp.x + mp.w / 2) + '" y="' + n1(mp.y + mp.h + 2) +
    '" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' +
    n1(clamp(g.chickW * 0.24, 10, 17)) + '" fill="#7fd4f2">PÍO ISLAND</text></g>';
  /* Pantallas laterales: cámaras y datos */
  function sideScreen(cx, kind) {
    var sw = clamp(W * 0.125, 54, 150), sh = chickH * 1.28;
    var x = cx - sw / 2, y = DH * 0.12, out = "";
    out += scenePiece("Pantalla lateral", '<rect x="' + n1(x - 5) + '" y="' + n1(y - 5) + '" width="' + n1(sw + 10) +
      '" height="' + n1(sh + 10) + '" rx="12" fill="#0d1526" stroke="#35507e" stroke-width="3.6"/>' +
      '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(sw) + '" height="' + n1(sh) +
      '" rx="8" fill="url(#screenA)"/>');
    if (kind === "cam") {
      /* cámara: un pollito de mentira paseando */
      out += scenePiece("Círculo de la pantalla", '<circle cx="' + n1(cx) + '" cy="' + n1(y + sh * 0.42) + '" r="' + n1(sw * 0.17) +
        '" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<circle cx="' + n1(cx - sw * 0.06) + '" cy="' + n1(y + sh * 0.4) + '" r="2.6" fill="' + INK + '"/>' +
        '<circle cx="' + n1(cx + sw * 0.06) + '" cy="' + n1(y + sh * 0.4) + '" r="2.6" fill="' + INK + '"/>' +
        '<path d="M' + n1(cx - sw * 0.05) + ' ' + n1(y + sh * 0.5) + ' Q' + n1(cx) + ' ' +
        n1(y + sh * 0.56) + ' ' + n1(cx + sw * 0.05) + ' ' + n1(y + sh * 0.5) +
        '" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="' + n1(x + 11) + '" cy="' + n1(y + 11) + '" r="4.4" fill="#e63946"/>' +
        '<text x="' + n1(x + 20) + '" y="' + n1(y + 15) + '" font-family="Fredoka,sans-serif" font-weight="800" font-size="11" fill="#ff8fab">REC</text>' +
        '<path d="M' + n1(x + 8) + ' ' + n1(y + sh - 10) + ' H' + n1(x + sw - 8) +
        '" stroke="rgba(127,212,242,.5)" stroke-width="3" stroke-linecap="round"/>');
    } else {
      /* datos: barras y una línea que sube */
      [0.3, 0.52, 0.4, 0.68, 0.58].forEach(function (f, i) {
        var bw3 = sw * 0.11, bx3 = x + sw * 0.12 + i * sw * 0.17;
        out += scenePiece("Barra de datos", '<rect x="' + n1(bx3) + '" y="' + n1(y + sh * (0.86 - f * 0.62)) +
          '" width="' + n1(bw3) + '" height="' + n1(sh * f * 0.62) + '" rx="3" fill="' +
          ["#7fd4f2", "#ffd93b", "#7ed957", "#ff8fab", "#b388e6"][i] + '"/>');
      });
      out += scenePiece("Gráfica de la pantalla", '<path d="M' + n1(x + sw * 0.1) + ' ' + n1(y + sh * 0.34) + ' L' + n1(x + sw * 0.38) +
        ' ' + n1(y + sh * 0.22) + ' L' + n1(x + sw * 0.62) + ' ' + n1(y + sh * 0.28) + ' L' +
        n1(x + sw * 0.9) + ' ' + n1(y + sh * 0.12) + '" fill="none" stroke="#ffd93b" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>');
    }
    return out;
  }
  s += sideScreen(Math.max(bs.l + clamp(W * 0.125, 54, 150) / 2 + 6, mp.x - clamp(W * 0.125, 54, 150) / 2 - 18), "cam");
  s += sideScreen(Math.min(bs.r - clamp(W * 0.125, 54, 150) / 2 - 6, mp.x + mp.w + clamp(W * 0.125, 54, 150) / 2 + 18), "data");
  return s + "</svg>";
}

/* Mesa de misiones con holograma de la isla (mueble) */
function furnMissionTable() {
  return '<svg viewBox="0 0 320 200" aria-hidden="true">' +
    '<ellipse cx="160" cy="188" rx="138" ry="12" fill="rgba(13,21,38,.4)"/>' +
    '<polygon points="52,128 268,128 292,168 28,168" fill="#274b63" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
    '<polygon points="66,118 254,118 268,128 52,128" fill="#35507e" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<ellipse cx="160" cy="123" rx="86" ry="13" fill="rgba(127,212,242,.35)"/>' +
    '<path d="M104 118 Q96 84 128 72 Q160 58 196 72 Q228 84 218 118 Q190 104 160 106 Q128 104 104 118 Z" fill="rgba(127,212,242,.4)" stroke="#7fd4f2" stroke-width="4" stroke-linejoin="round"/>' +
    '<circle cx="138" cy="88" r="6" fill="#ffd93b" stroke="#0d1526" stroke-width="2.4"/>' +
    '<circle cx="182" cy="80" r="6" fill="#ff8fab" stroke="#0d1526" stroke-width="2.4"/>' +
    '<circle cx="162" cy="98" r="6" fill="#7ed957" stroke="#0d1526" stroke-width="2.4"/>' +
    '<path d="M160 58 v-16 M138 66 l-8-12 M184 64 l8-12" stroke="#7fd4f2" stroke-width="4" stroke-linecap="round"/>' +
    '<polygon points="' + starPoints(160, 34, 13, 6) + '" fill="#ffd93b" stroke="#a86e04" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="70" y="140" width="180" height="12" rx="6" fill="#7fd4f2" opacity=".8"/>' +
    '<circle cx="92" cy="146" r="4.6" fill="#e63946"/><circle cx="160" cy="146" r="4.6" fill="#ffd93b"/><circle cx="228" cy="146" r="4.6" fill="#7ed957"/>' +
    '<path d="M60 168 v16 M260 168 v16" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/></svg>';
}
/* Repartidos por la sala, sin solaparse: lámpara en la esquina
   de la puerta, sofá a la izquierda, puff frente a la chimenea,
   mesa a la derecha, planta en su esquina y alfombra delante,
   libre en el centro. */
var FURNITURE_REFUGIO = [
  { u: 0.06, v: 0.7, w: 0.075, svg: furnLampTable },
  { u: 0.25, v: 0.86, w: 0.27, svg: furnSofa },
  { u: 0.5, v: 0.78, w: 0.14, svg: furnPuff },
  { u: 0.73, v: 0.88, w: 0.17, svg: furnTable },
  { u: 0.93, v: 0.96, w: 0.08, svg: furnPlant },
  { u: 0.5, v: 0.99, w: 0.3, svg: furnRug, flat: true }
];
/* Vitrinas de premios de la Agencia: dos muebles de cristal
   a los lados de la mesa con los 9 premios de los casos
   (1-5 y 6-9, más el trofeo final). El premio conseguido se
   ve a todo color sobre pedestal dorado con su ✓; el que
   falta, en gris tras el cristal con su candado, y el próximo
   caso brilla con su ★. Son dinámicas: se redibujan al
   resolver un caso. */
function furnVitrinaCase(firstIdx, count, trophy) {
  var st = (typeof agentState !== "undefined" && agentState) ? agentState : null;
  var doneIds = st && Array.isArray(st.done) ? st.done : [];
  var missions = (typeof AGENT_MISSIONS !== "undefined" && AGENT_MISSIONS) || [];
  var nextIdx = -1;
  missions.forEach(function (mis, i) {
    if (nextIdx < 0 && doneIds.indexOf(mis.id) < 0 &&
        missions.slice(0, i).every(function (prev) {
          return doneIds.indexOf(prev.id) >= 0;
        })) nextIdx = i;
  });
  var s = '<svg viewBox="0 0 170 330" aria-hidden="true">' +
    '<defs><linearGradient id="vitGold' + firstIdx + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#ffe98a"/><stop offset="1" stop-color="#ffb52e"/></linearGradient>' +
    '<linearGradient id="vitGlass' + firstIdx + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="rgba(189,239,255,.34)"/>' +
    '<stop offset=".55" stop-color="rgba(127,212,242,.10)"/>' +
    '<stop offset="1" stop-color="rgba(127,212,242,.22)"/></linearGradient></defs>' +
    '<ellipse cx="88" cy="320" rx="72" ry="9" fill="rgba(5,10,24,.45)"/>' +
    /* Costado en sombra: la vitrina tiene fondo, no es un cartel */
    '<polygon points="148,26 160,16 160,298 148,310" fill="#101a30" stroke="' + INK +
    '" stroke-width="4" stroke-linejoin="round"/>' +
    '<polygon points="22,26 34,16 160,16 148,26" fill="#35507e" stroke="' + INK +
    '" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="20" y="24" width="130" height="288" rx="14" fill="#1d2b4a" stroke="' +
    INK + '" stroke-width="5"/>' +
    '<rect x="29" y="56" width="112" height="228" rx="9" fill="#141f38" stroke="#35507e" stroke-width="3"/>';
  /* Fondo con tiras de luz de la base */
  [52, 85, 118].forEach(function (x) {
    s += '<path d="M' + x + ' 58 V282" stroke="rgba(127,212,242,.14)" stroke-width="7"/>';
  });
  /* Letrero dorado */
  s += '<rect x="34" y="31" width="102" height="21" rx="10.5" fill="url(#vitGold' +
    firstIdx + ')" stroke="#a86e04" stroke-width="3"/>' +
    '<polygon points="' + starPoints(47, 41.5, 6.5, 3) + '" fill="#fff3b0" stroke="#a86e04" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<polygon points="' + starPoints(123, 41.5, 6.5, 3) + '" fill="#fff3b0" stroke="#a86e04" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<text x="85" y="47" text-anchor="middle" font-family="Fredoka,sans-serif" ' +
    'font-weight="800" font-size="14.5" letter-spacing="1.5" fill="#6b4a08">PREMIOS</text>';
  var shelves = count + (trophy ? 1 : 0);
  for (var i = 0; i < shelves; i++) {
    var cy = 79 + i * 46, shelfY = cy + 21;
    var isTrophy = trophy && i === shelves - 1;
    var idx = firstIdx + i, mis = isTrophy ? null : missions[idx];
    var done = isTrophy
      ? missions.length > 0 && doneIds.length >= missions.length
      : !!mis && doneIds.indexOf(mis.id) >= 0;
    var isNext = !isTrophy && idx === nextIdx;
    /* Pedestal y balda */
    s += '<ellipse cx="85" cy="' + (shelfY - 2) + '" rx="30" ry="6" fill="' +
      (done ? "#ffd93b" : isNext ? "#7fd4f2" : "#35507e") + '" stroke="' + INK +
      '" stroke-width="2.4"/>' +
      '<rect x="31" y="' + shelfY + '" width="108" height="6" rx="3" fill="#274b63" stroke="' +
      INK + '" stroke-width="2.4"/>';
    /* Halo claro tras el premio, para que se lea tras el cristal */
    s += '<circle cx="85" cy="' + cy + '" r="24" fill="' +
      (done ? "rgba(255,217,59,.30)" : isNext ? "rgba(127,212,242,.28)"
        : "rgba(189,239,255,.17)") + '"/>';
    if (isTrophy) {
      s += '<text x="85" y="' + (cy + 13) + '" text-anchor="middle" font-size="34"' +
        (done ? "" : ' opacity=".68" style="filter:grayscale(.85)"') + ">🏆</text>" +
        '<text x="85" y="' + (cy + 20) + '" text-anchor="middle" font-family="Fredoka,sans-serif" ' +
        'font-weight="800" font-size="10.5" letter-spacing="1" fill="#ffe98a">9 CASOS</text>';
    } else {
      /* El premio en sí, dibujado como en el catálogo */
      var thumb = "";
      if (mis && typeof accThumbSVG === "function" &&
          typeof me !== "undefined" && me && me.color)
        thumb = accThumbSVG(mis.reward);
      if (thumb) {
        thumb = thumb.replace("<svg ", '<svg x="37" y="' + (cy - 27) +
          '" width="96" height="46" ');
        s += done || isNext ? thumb
          : '<g opacity=".68" style="filter:grayscale(.85)">' + thumb + "</g>";
      } else {
        s += '<text x="85" y="' + (cy + 11) + '" text-anchor="middle" font-size="30">🎁</text>';
      }
    }
    if (isNext)
      s += '<ellipse cx="85" cy="' + cy + '" rx="42" ry="25" fill="none" ' +
        'stroke="#ffd93b" stroke-width="3" stroke-dasharray="7 6" opacity=".9"/>';
    /* Número del caso y estado */
    s += '<circle cx="42" cy="' + (cy - 16) + '" r="9" fill="#0d1526" stroke="#7fd4f2" stroke-width="2.2"/>' +
      '<text x="42" y="' + (cy - 12) + '" text-anchor="middle" font-family="Fredoka,sans-serif" ' +
      'font-weight="800" font-size="11" fill="#bdeffd">' +
      (isTrophy ? "★" : idx + 1) + "</text>" +
      '<circle cx="128" cy="' + (cy - 16) + '" r="10" fill="' +
      (done ? "#57b86e" : isNext ? "#ffd93b" : "#0d1526") + '" stroke="' +
      (done ? "#2c5a1e" : isNext ? "#a86e04" : "#7fd4f2") + '" stroke-width="2.2"/>' +
      '<text x="128" y="' + (cy - 11) + '" text-anchor="middle" font-size="' +
      (done || isNext ? "13" : "10") + '" font-weight="900" fill="' +
      (done ? "#ffffff" : isNext ? "#6b4a08" : "#bdeffd") + '">' +
      (done ? "✓" : isNext ? "★" : "🔒") + "</text>";
  }
  /* Cristal con su brillo diagonal y zócalo */
  s += '<rect x="29" y="56" width="112" height="228" rx="9" fill="url(#vitGlass' +
    firstIdx + ')" stroke="#7fd4f2" stroke-width="3"/>' +
    '<polygon points="48,56 74,56 44,284 31,284 31,220" fill="rgba(255,255,255,.13)"/>' +
    '<polygon points="92,56 104,56 70,284 60,284" fill="rgba(255,255,255,.08)"/>' +
    '<rect x="26" y="290" width="118" height="16" rx="7" fill="#274b63" stroke="' +
    INK + '" stroke-width="3.4"/>' +
    '<circle cx="46" cy="298" r="3.4" fill="#ffd93b"/><circle cx="85" cy="298" r="3.4" fill="#7fd4f2"/>' +
    '<circle cx="124" cy="298" r="3.4" fill="#ffd93b"/></svg>';
  return s;
}
function furnVitrinaA() { return furnVitrinaCase(0, 5, false); }
function furnVitrinaB() { return furnVitrinaCase(5, 4, true); }
var FURNITURE_AGENCIA = [
  { u: 0.135, v: 0.84, svg: furnVitrinaA, cls: "vitrina-case", dynamic: true },
  { u: 0.865, v: 0.84, svg: furnVitrinaB, cls: "vitrina-case", dynamic: true },
  { u: 0.5, v: 0.82, w: 0.3, svg: furnMissionTable, cls: "game-sign" },
  { u: 0.29, v: 0.96, w: 0.15, svg: furnPuff },
  { u: 0.71, v: 0.96, w: 0.15, svg: furnPuff }
];


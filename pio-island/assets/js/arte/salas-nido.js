"use strict";
/* Pio Island · arte de salas: jardin, Granja, Bosque, nido y tiendas
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Jardín del nido: una sala de verdad ----------
   Sales por detrás de tu nido y caminas por tu jardín: la
   casa medio circular vestida con tu estilo, valla, camino
   de piedras, tus tres bancales y tus objetos de jardín
   colocados donde quieras. Las visitas lo ven como parte
   del nido y también pueden salir a pasear. */
function jardinDoorGeom() {
  var g = roomGeom, chickH = g.chickW * 136 / 120;
  var r = Math.min(g.w * 0.24, chickH * 2.6);
  var base = g.floorTop + (g.h - g.floorTop) * 0.06;
  var dw = chickH * 0.95, dh = chickH * 1.72;
  var cx = g.w * 0.5 + r * 0.42;
  return { x: cx - dw / 2, w: dw, top: base - dh, base: base, cx: cx, r: r };
}
function sceneryJardin() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT;
  var chickH = g.chickW * 136 / 120;
  var data = currentNestData();
  var st = nestStyle(data.style);
  var wall = st.id === "clasico" ? nestWall(data.wall).wall : st.wall;
  var trim = st.id === "clasico" ? nestWall(data.wall).trim : st.trim;
  var night = st.id === "aurora" || st.id === "galaxia";
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Cielo del jardín", '<defs><linearGradient id="skyJ" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="' + (night ? "#1d2a5e" : "#6ec3f5") + '"/>' +
    '<stop offset="1" stop-color="' + (night ? "#3b2a6e" : "#dff6ff") + '"/>' +
    '</linearGradient></defs>' +
    '<rect width="' + W + '" height="' + n1(FT + 2) + '" fill="url(#skyJ)"/>');
  if (night) {
    [[0.08, 0.1], [0.2, 0.22], [0.82, 0.12], [0.92, 0.26], [0.68, 0.08]].forEach(function (p) {
      s += scenePiece("Estrella", '<circle cx="' + n1(W * p[0]) + '" cy="' + n1(DH * p[1]) + '" r="3" fill="#ffffff"/>');
    });
    s += scenePiece("Aurora y luna", '<path d="M' + n1(W * 0.04) + ' ' + n1(DH * 0.24) + ' Q' + n1(W * 0.3) + ' ' +
      n1(DH * 0.08) + ' ' + n1(W * 0.55) + ' ' + n1(DH * 0.2) + ' T' + n1(W * 0.97) + ' ' +
      n1(DH * 0.16) + '" fill="none" stroke="' +
      (st.id === "galaxia" ? "#ff8fab" : "#57f2c8") +
      '" stroke-width="13" stroke-linecap="round" opacity=".4"/>' +
      '<circle cx="' + n1(W * 0.9) + '" cy="' + n1(DH * 0.11) + '" r="' + n1(chickH * 0.24) +
      '" fill="#fff3b0" stroke="' + INK + '" stroke-width="3"/>');
  } else {
    s += scenePiece("Sol y nubes", '<circle cx="' + n1(W * 0.9) + '" cy="' + n1(DH * 0.12) + '" r="' + n1(chickH * 0.34) +
      '" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<ellipse cx="' + n1(W * 0.14) + '" cy="' + n1(DH * 0.13) + '" rx="' + n1(W * 0.07) +
      '" ry="' + n1(DH * 0.035) + '" fill="#ffffff" opacity=".95"/>' +
      '<ellipse cx="' + n1(W * 0.19) + '" cy="' + n1(DH * 0.1) + '" rx="' + n1(W * 0.05) +
      '" ry="' + n1(DH * 0.03) + '" fill="#ffffff"/>');
  }
  /* Colinas y pinos a los lados */
  s += scenePiece("Colinas", '<path d="M0 ' + n1(FT + 2) + ' Q' + n1(W * 0.16) + ' ' + n1(FT - DH * 0.16) + ' ' +
    n1(W * 0.34) + ' ' + n1(FT + 2) + ' Z" fill="' + (night ? "#24406e" : "#a8dcb0") + '"/>' +
    '<path d="M' + n1(W * 0.66) + ' ' + n1(FT + 2) + ' Q' + n1(W * 0.84) + ' ' +
    n1(FT - DH * 0.16) + ' ' + W + ' ' + n1(FT + 2) + ' Z" fill="' +
    (night ? "#24406e" : "#a8dcb0") + '"/>' +
    pineAt(W * 0.07, FT + 4, chickH * 1.9, true) +
    pineAt(W * 0.93, FT + 4, chickH * 1.9, false) +
    pineAt(W * 0.16, FT + 4, chickH * 1.35, false) +
    pineAt(W * 0.84, FT + 4, chickH * 1.35, true));
  /* La casa por detrás: medio círculo, nunca cuadrado */
  var dg = jardinDoorGeom(), cx = W * 0.5, base = dg.base, r = dg.r;
  s += scenePiece("Casa del nido", '<ellipse cx="' + n1(cx + 6) + '" cy="' + n1(base + 8) + '" rx="' + n1(r * 1.04) +
    '" ry="' + n1(Math.max(7, FH * 0.05)) + '" fill="rgba(23,63,95,.22)"/>' +
    '<path d="M' + n1(cx - r) + ' ' + n1(base) + ' A' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' +
    n1(cx + r) + ' ' + n1(base) + ' Z" fill="' + wall + '" stroke="' + INK +
    '" stroke-width="4.4" stroke-linejoin="round"/>' +
    '<path d="M' + n1(cx - r) + ' ' + n1(base) + ' A' + n1(r) + ' ' + n1(r) + ' 0 0 1 ' +
    n1(cx + r) + ' ' + n1(base) + ' L' + n1(cx + r - r * 0.16) + ' ' + n1(base) +
    ' A' + n1(r * 0.84) + ' ' + n1(r * 0.84) + ' 0 0 0 ' + n1(cx - r + r * 0.16) + ' ' +
    n1(base) + ' Z" fill="' + trim + '" opacity=".85"/>' +
    '<path d="M' + n1(cx - r + 10) + ' ' + n1(base - r * 0.24) + ' A' + n1(r - 10) + ' ' +
    n1(r - 10) + ' 0 0 1 ' + n1(cx - r * 0.22) + ' ' + n1(base - r + 26) +
    '" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="9" stroke-linecap="round"/>');
  if (st.id === "prado" || st.id === "bosque") {
    [[-0.7, -0.4], [-0.48, -0.72], [0.56, -0.66], [0.76, -0.34], [-0.22, -0.9], [0.3, -0.88]]
      .forEach(function (p, i) {
        s += scenePiece("Flor de la casa", '<circle cx="' + n1(cx + r * p[0]) + '" cy="' + n1(base + r * p[1]) +
          '" r="7" fill="' + (i % 2 ? "#ff8fab" : "#ffd93b") + '" stroke="' + INK +
          '" stroke-width="2.4"/><circle cx="' + n1(cx + r * p[0]) + '" cy="' +
          n1(base + r * p[1]) + '" r="2.6" fill="#ffffff"/>');
      });
  } else if (st.id === "hielo") {
    for (var ic = 0; ic < 7; ic++) {
      var ix = cx - r * 0.72 + ic * r * 0.24;
      var iy = base - Math.sqrt(Math.max(0, r * r - Math.pow(ix - cx, 2))) + 16;
      s += scenePiece("Carámbano", '<polygon points="' + n1(ix - 8) + ',' + n1(iy) + ' ' + n1(ix + 8) + ',' +
        n1(iy) + ' ' + n1(ix) + ',' + n1(iy + 30) + '" fill="#bdeffd" stroke="#6ec3f5" ' +
        'stroke-width="2.6" stroke-linejoin="round"/>');
    }
  } else if (st.id === "dorado") {
    [-0.8, 0.8].forEach(function (dx) {
      s += scenePiece("Columna dorada", '<rect x="' + n1(cx + r * dx - 10) + '" y="' + n1(base - r * 0.74) +
        '" width="20" height="' + n1(r * 0.74) + '" rx="7" fill="#f7c948" stroke="' +
        INK + '" stroke-width="3.2"/>' +
        '<rect x="' + n1(cx + r * dx - 15) + '" y="' + n1(base - r * 0.82) +
        '" width="30" height="14" rx="5" fill="#f5b921" stroke="' + INK + '" stroke-width="3"/>');
    });
    s += scenePiece("Estrella de la casa", motifSVG("star", cx, base - r * 0.92, 17, "#f5b921", "#ffd93b"));
  } else if (night) {
    [[-0.64, -0.52], [-0.34, -0.82], [0.44, -0.78], [0.7, -0.44], [0.06, -0.94]]
      .forEach(function (p) {
        s += scenePiece("Estrella de la casa", motifSVG("star", cx + r * p[0], base + r * p[1], 9, "#ffffff", "#ffd93b"));
      });
  }
  /* Ventana redonda trasera y puerta de arco para volver dentro */
  var winCx = cx - r * 0.44, winCy = base - r * 0.58, winR = Math.min(30, r * 0.2);
  s += scenePiece("Ventana y puerta", '<circle cx="' + n1(winCx) + '" cy="' + n1(winCy) + '" r="' + n1(winR) +
    '" fill="#bdeffd" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M' + n1(winCx) + ' ' + n1(winCy - winR) + ' V' + n1(winCy + winR) +
    ' M' + n1(winCx - winR) + ' ' + n1(winCy) + ' H' + n1(winCx + winR) +
    '" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M' + n1(dg.x) + ' ' + n1(base) + ' V' + n1(dg.top + dg.w / 2) +
    ' A' + n1(dg.w / 2) + ' ' + n1(dg.w / 2) + ' 0 0 1 ' + n1(dg.x + dg.w) + ' ' +
    n1(dg.top + dg.w / 2) + ' V' + n1(base) + ' Z" fill="#8a5a2b" stroke="' + INK +
    '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M' + n1(dg.cx - dg.w * 0.18) + ' ' + n1(dg.top + dg.w * 0.3) + ' V' + n1(base) +
    ' M' + n1(dg.cx + dg.w * 0.18) + ' ' + n1(dg.top + dg.w * 0.3) + ' V' + n1(base) +
    '" stroke="rgba(84,55,15,.6)" stroke-width="3.2"/>' +
    '<circle cx="' + n1(dg.x + dg.w * 0.8) + '" cy="' + n1(base - chickH * 0.72) +
    '" r="5.5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<rect x="' + n1(dg.x - 8) + '" y="' + n1(base) + '" width="' + n1(dg.w + 16) +
    '" height="10" rx="5" fill="#c9b58c" stroke="' + INK + '" stroke-width="2.8"/>' +
    entraSign(dg.cx, dg.top - clamp(g.chickW * 0.26, 10.5, 18) * 0.95,
      "DENTRO ↓", "#2c7a1e", "sign:entra-nido"));
  /* Césped continuo; el suelo isométrico va en su capa */
  s += '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + FH +
    '" fill="#57b86e"/><!--iso-->';
  /* Valla bajita en los límites laterales, siguiendo el suelo */
  [0.012, 0.988].forEach(function (u) {
    var pts = [];
    for (var vi = 0; vi <= 6; vi++) {
      var v = 0.06 + vi * 0.155, p = roomPoint(u, v);
      var ph = chickH * (0.42 + 0.4 * v);
      pts.push([p.x, p.y, ph]);
      s += scenePiece("Poste de la valla", '<rect x="' + n1(p.x - 4.5) + '" y="' + n1(p.y - ph) + '" width="9" height="' +
        n1(ph) + '" rx="4.5" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6"/>');
    }
    [0.72, 0.38].forEach(function (f) {
      s += scenePiece("Travesaño de la valla", '<path d="' + pts.map(function (q, i) {
        return (i ? "L" : "M") + n1(q[0]) + " " + n1(q[1] - q[2] * f);
      }).join(" ") + '" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>');
    });
  });
  /* Camino de piedras de la puerta a los bancales */
  [[0.56, 0.3], [0.53, 0.46], [0.57, 0.62]].forEach(function (pt) {
    var p = roomPoint(pt[0], pt[1]);
    s += scenePiece("Piedra del camino", '<ellipse cx="' + n1(p.x) + '" cy="' + n1(p.y) + '" rx="' +
      n1(chickH * (0.2 + 0.16 * pt[1])) + '" ry="' + n1(chickH * 0.07) +
      '" fill="#e8dcc0" stroke="#c9b58c" stroke-width="2.6"/>');
  });
  /* Flores sueltas en el césped */
  [[0.12, 0.55, "#ff8fab"], [0.88, 0.5, "#ffd93b"], [0.2, 0.9, "#ffffff"],
   [0.82, 0.92, "#ff5d8f"], [0.38, 0.24, "#ffd93b"], [0.66, 0.2, "#ffffff"]]
    .forEach(function (f) {
      var p = roomPoint(f[0], f[1]);
      s += scenePiece("Flor del césped", '<circle cx="' + n1(p.x) + '" cy="' + n1(p.y) + '" r="5" fill="' + f[2] +
        '" stroke="' + INK + '" stroke-width="2.2"/>');
    });
  return s + "</svg>";
}
/* Bancal tocable de la sala del jardín, según su etapa.
   El distintivo que flota encima dice qué pasa con un clic:
   semilla = plantar, gota = regar, mazorca = cosechar. */
function furnGardenPlot(stage, needsWater) {
  var s = '<svg viewBox="0 0 140 96" aria-hidden="true">' +
    '<ellipse cx="70" cy="88" rx="62" ry="8" fill="rgba(23,63,95,.2)"/>' +
    '<polygon points="8,84 24,58 116,58 132,84" fill="#7a4d24" stroke="' + INK +
    '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M20 68 H120 M26 77 H114" stroke="rgba(255,240,210,.5)" stroke-width="3.4" stroke-linecap="round"/>';
  if (stage === 1)
    s += '<ellipse cx="70" cy="54" rx="9" ry="6.5" fill="#ffd93b" stroke="' + INK +
      '" stroke-width="3"/>';
  if (stage >= 2)
    s += '<path d="M70 58 Q66 30 70 14" fill="none" stroke="#2e8b57" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M70 40 Q44 28 38 46 Q56 54 70 40 Z" fill="#57b86e" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M70 30 Q96 18 102 36 Q84 44 70 30 Z" fill="#3cb371" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>';
  if (stage === 3)
    s += '<ellipse cx="88" cy="26" rx="11" ry="18" transform="rotate(18 88 26)" fill="#ffd93b" stroke="' +
      INK + '" stroke-width="3.4"/>' +
      '<path d="M81 13 L95 39 M95 13 L81 39" stroke="#d98e04" stroke-width="2.8"/>';
  var badge = stage === 0 ? "🌱" : needsWater ? "💧" : stage === 3 ? "🌽" : "";
  if (badge)
    s += '<g class="plot-badge"><circle cx="112" cy="30" r="17" fill="#ffffff" stroke="' +
      (needsWater ? "#2b84d8" : "#2c5a1e") + '" stroke-width="3.4"/>' +
      '<text x="112" y="38" text-anchor="middle" font-size="19">' + badge + "</text></g>";
  return s + "</svg>";
}
var GARDEN_PLOT_UV = [{ u: 0.28, v: 0.82 }, { u: 0.5, v: 0.86 }, { u: 0.72, v: 0.82 }];
var GARDEN_ITEM_DEFAULT_POS = {
  "fuente-jardin": { u: 0.15, v: 0.7 }, "banco-jardin": { u: 0.85, v: 0.72 },
  "farol-jardin": { u: 0.3, v: 0.6 }, "macetero-jardin": { u: 0.72, v: 0.62 },
  "casita-pajaro": { u: 0.9, v: 0.52 }, "sombrilla-jardin": { u: 0.1, v: 0.55 },
  "espantapajaros-jardin": { u: 0.5, v: 0.52 }, "mesa-picnic": { u: 0.78, v: 0.86 },
  "columpio-jardin": { u: 0.2, v: 0.86 }, "arbolito-jardin": { u: 0.08, v: 0.42 },
  "carretilla-jardin": { u: 0.62, v: 0.6 }, "hamaca-jardin": { u: 0.88, v: 0.42 }
};

/* ---------- Granja: granero, silo y maizal ---------- */
function sceneryGranja() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("G");
  /* Silo tras el granero */
  var sx = W * 0.465, sw = W * 0.08, sTop = DH * 0.2, sBase = FT + 4;
  s += scenePiece("Silo", '<defs><linearGradient id="siloBody" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#b9cfdf"/><stop offset=".34" stop-color="#eef5fa"/>' +
      '<stop offset="1" stop-color="#9fb9cc"/></linearGradient>' +
      '<linearGradient id="barnWall" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#e84a5c"/><stop offset=".55" stop-color="#d93a4a"/>' +
      '<stop offset="1" stop-color="#b82e3e"/></linearGradient>' +
      '<linearGradient id="barnRoof" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#a06a35"/><stop offset="1" stop-color="#6e4a22"/></linearGradient></defs>' +
    '<rect x="' + n1(sx) + '" y="' + n1(sTop) + '" width="' + n1(sw) + '" height="' + n1(sBase - sTop) +
    '" fill="url(#siloBody)" stroke="#7d99ad" stroke-width="2.6"/>' +
    '<path d="M' + n1(sx - 3) + ' ' + n1(sTop) + ' A' + n1(sw / 2 + 3) + ' ' + n1(sw * 0.42) + ' 0 0 1 ' +
    n1(sx + sw + 3) + ' ' + n1(sTop) + ' Z" fill="#c22e3e" stroke="#8e1f2d" stroke-width="2.6" stroke-linejoin="round"/>');
  [0.3, 0.55, 0.8].forEach(function (f) {
    s += scenePiece("Franja del silo", '<path d="M' + n1(sx) + ' ' + n1(sTop + (sBase - sTop) * f) + ' H' + n1(sx + sw) + '" stroke="#a9c6de" stroke-width="3.4"/>');
  });
  /* Granero rojo */
  var bx = W * 0.135, bw = W * 0.315, bTop = DH * 0.34, bBase = FT + 4;
  s += scenePiece("Granero", '<ellipse cx="' + n1(bx + bw / 2 + bw * 0.05) + '" cy="' + n1(bBase + 5) + '" rx="' + n1(bw * 0.58) +
      '" ry="' + n1(Math.max(6, DH * 0.02)) + '" fill="rgba(35,63,86,.2)"/>' +
    /* Lateral del granero, en sombra */
    '<polygon points="' + n1(bx + bw) + ',' + n1(bTop + 4) + ' ' + n1(bx + bw * 1.09) + ',' + n1(bTop + DH * 0.035) +
      ' ' + n1(bx + bw * 1.09) + ',' + n1(bBase + DH * 0.035) + ' ' + n1(bx + bw) + ',' + n1(bBase) +
      '" fill="#a82434" stroke="#7d1a28" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<rect x="' + n1(bx) + '" y="' + n1(bTop) + '" width="' + n1(bw) + '" height="' + n1(bBase - bTop) +
    '" rx="8" fill="url(#barnWall)" stroke="#8e1f2d" stroke-width="2.8"/>' +
    [0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map(function (f) {
      return '<path d="M' + n1(bx + bw * f) + ' ' + n1(bTop + 6) + ' V' + n1(bBase - 4) +
        '" stroke="rgba(255,255,255,.16)" stroke-width="3"/>';
    }).join("") +
    '<path d="M' + n1(bx + 2) + ' ' + n1(bBase) + ' V' + n1(bBase - (bBase - bTop) * 0.09) +
      ' H' + n1(bx + bw - 2) + ' V' + n1(bBase) + ' Z" fill="#cfd6d2"/>' +
    '<polygon points="' + n1(bx - bw * 0.06) + ',' + n1(bTop + 4) + ' ' + n1(bx + bw * 0.18) + ',' + n1(bTop - DH * 0.13) +
    ' ' + n1(bx + bw * 0.82) + ',' + n1(bTop - DH * 0.13) + ' ' + n1(bx + bw * 1.06) + ',' + n1(bTop + 4) +
    '" fill="url(#barnRoof)" stroke="#54370f" stroke-width="2.8" stroke-linejoin="round"/>' +
    [0.34, 0.64].map(function (f) {
      var ry = bTop + 4 - DH * 0.13 * f;
      var inset = bw * (0.18 * (1 - f) - 0.06 * f);
      return '<path d="M' + n1(bx + inset) + ' ' + n1(ry) + ' Q' + n1(bx + bw / 2) + ' ' +
        n1(ry + DH * 0.014) + ' ' + n1(bx + bw - inset) + ' ' + n1(ry) +
        '" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2.4"/>';
    }).join("") +
    '<rect x="' + n1(bx + bw * 0.17) + '" y="' + n1(bTop - DH * 0.138) + '" width="' + n1(bw * 0.66) +
      '" height="' + n1(Math.max(5, DH * 0.016)) + '" rx="3" fill="#54370f"/>' +
    '<path d="M' + n1(bx + bw * 0.2) + ' ' + n1(bTop - DH * 0.115) + ' Q' + n1(bx + bw / 2) + ' ' + n1(bTop - DH * 0.15) +
    ' ' + n1(bx + bw * 0.8) + ' ' + n1(bTop - DH * 0.115) + ' L' + n1(bx + bw * 0.74) + ' ' + n1(bTop - DH * 0.07) +
    ' Q' + n1(bx + bw / 2) + ' ' + n1(bTop - DH * 0.1) + ' ' + n1(bx + bw * 0.26) + ' ' + n1(bTop - DH * 0.07) + ' Z" fill="#ffffff"/>' +
    '<rect x="' + n1(bx + bw * 0.335) + '" y="' + n1(bTop + (bBase - bTop) * 0.315) + '" width="' + n1(bw * 0.33) +
    '" height="' + n1((bBase - bTop) * 0.685) + '" fill="#efe8d8" stroke="#8e1f2d" stroke-width="2.6"/>' +
    '<rect x="' + n1(bx + bw * 0.36) + '" y="' + n1(bTop + (bBase - bTop) * 0.34) + '" width="' + n1(bw * 0.28) +
    '" height="' + n1((bBase - bTop) * 0.66) + '" fill="#fdfbf4" stroke="#b82e3e" stroke-width="2.8"/>' +
    '<path d="M' + n1(bx + bw * 0.36) + ' ' + n1(bTop + (bBase - bTop) * 0.34) + ' L' + n1(bx + bw * 0.64) + ' ' + n1(bBase) +
    ' M' + n1(bx + bw * 0.64) + ' ' + n1(bTop + (bBase - bTop) * 0.34) + ' L' + n1(bx + bw * 0.36) + ' ' + n1(bBase) +
    '" stroke="#e63946" stroke-width="4"/>' +
    '<rect x="' + n1(bx + bw * 0.405) + '" y="' + n1(bTop + (bBase - bTop) * 0.055) + '" width="' + n1(bw * 0.19) +
    '" height="' + n1((bBase - bTop) * 0.21) + '" rx="5" fill="#efe8d8" stroke="#8e1f2d" stroke-width="2.4"/>' +
    '<rect x="' + n1(bx + bw * 0.42) + '" y="' + n1(bTop + (bBase - bTop) * 0.07) + '" width="' + n1(bw * 0.16) +
    '" height="' + n1((bBase - bTop) * 0.18) + '" rx="4" fill="#ffe9a8" stroke="#b82e3e" stroke-width="2.4"/>' +
    '<path d="M' + n1(bx + bw / 2) + ' ' + n1(bTop + (bBase - bTop) * 0.07) + ' V' +
    n1(bTop + (bBase - bTop) * 0.25) + ' M' + n1(bx + bw * 0.42) + ' ' +
    n1(bTop + (bBase - bTop) * 0.16) + ' H' + n1(bx + bw * 0.58) +
    '" stroke="rgba(138,31,45,.6)" stroke-width="2.2"/>');
  var fs3 = clamp(Math.min(W, DH) * 0.036, 12, 26);
  s += scenePiece("Letrero del granero", '<rect x="' + n1(bx + bw / 2 - fs3 * 3.1) + '" y="' + n1(bTop - DH * 0.055) + '" width="' + n1(fs3 * 6.2) +
    '" height="' + n1(fs3 * 1.6) + '" rx="' + n1(fs3 * 0.5) + '" fill="#6e4a22" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<text x="' + n1(bx + bw / 2) + '" y="' + n1(bTop - DH * 0.055 + fs3 * 1.18) + '" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' +
    n1(fs3) + '" fill="#ffffff">GRANJA</text>');
  /* Valla y suelo con surcos del maizal a la derecha */
  s += '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + FH + '" fill="url(#snowG)"/>' +
    '<path d="M0 ' + n1(FT) + ' Q' + n1(W * 0.3) + ' ' + n1(FT - FH * 0.05) + ' ' + n1(W * 0.55) + ' ' + n1(FT) +
    ' Q' + n1(W * 0.8) + ' ' + n1(FT + 6) + ' ' + W + ' ' + n1(FT) + ' V' + n1(FT + FH * 0.09) +
    ' Q' + n1(W * 0.5) + ' ' + n1(FT + FH * 0.15) + ' 0 ' + n1(FT + FH * 0.09) + ' Z" fill="#ffffff"/>' +
    '<!--iso--><ellipse cx="' + n1(W * 0.7) + '" cy="' + n1(FT + FH * 0.62) + '" rx="' + n1(W * 0.245) + '" ry="' +
    n1(FH * 0.32) + '" fill="#a06a35" stroke="#6e4a22" stroke-width="4"/>' +
    '<ellipse cx="' + n1(W * 0.7) + '" cy="' + n1(FT + FH * 0.62) + '" rx="' + n1(W * 0.195) + '" ry="' +
    n1(FH * 0.25) + '" fill="#b07a42"/>';
  for (var row = 0; row < 4; row++) {
    s += scenePiece("Surco del maizal", '<path d="M' + n1(W * (0.5 + row * 0.02)) + ' ' + n1(FT + FH * (0.4 + row * 0.15)) +
      ' Q' + n1(W * 0.7) + ' ' + n1(FT + FH * (0.34 + row * 0.15)) + ' ' + n1(W * (0.9 - row * 0.02)) +
      ' ' + n1(FT + FH * (0.4 + row * 0.15)) + '" fill="none" stroke="#6e4a22" stroke-width="3.6" stroke-linecap="round"/>');
  }
  [0.03, 0.09].forEach(function (fy) {
    s += scenePiece("Travesaño de la valla", '<path d="M' + n1(W * 0.52) + ' ' + n1(FT + FH * fy) + ' H' + n1(W * 0.875) + '" stroke="#a06a35" stroke-width="5" stroke-linecap="round"/>');
  });
  for (var fp = 0; fp <= 8; fp++) {
    var fx3 = W * (0.54 + fp * 0.04);
    s += scenePiece("Poste de la valla", '<rect x="' + n1(fx3 - 4) + '" y="' + n1(FT - FH * 0.01) + '" width="8" height="' + n1(FH * 0.13) +
      '" rx="3.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<ellipse cx="' + n1(fx3) + '" cy="' + n1(FT - FH * 0.01) + '" rx="7" ry="4" fill="#ffffff"/>');
  }
  s += snowSparkles(41, 14);
  return s + "</svg>";
}

/* ---------- Bosque nevado: pinos y fogata ---------- */
function sceneryBosque() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += skyAndSnow("B");
  /* Hueco claro entre los pinos, en el centro: por ahí sube
     el camino a la Montaña y se ve que va hacia el bosque */
  var forest = [[0.2, 0.34], [0.26, 0.45], [0.325, 0.36], [0.39, 0.44], [0.455, 0.35],
    [0.685, 0.43], [0.74, 0.36], [0.79, 0.42], [0.835, 0.34]];
  /* Sendero que se pierde entre los pinos, tras el claro */
  s += scenePiece("Claro entre los pinos", '<path d="M' + n1(W * 0.53) + ' ' + n1(FT + 10) + ' L' + n1(W * 0.552) + ' ' +
    n1(FT - DH * 0.105) + ' Q' + n1(W * 0.57) + ' ' + n1(FT - DH * 0.145) + ' ' +
    n1(W * 0.588) + ' ' + n1(FT - DH * 0.105) + ' L' + n1(W * 0.61) + ' ' + n1(FT + 10) +
    ' Z" fill="#e3d5b8" stroke="#c9b58c" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + n1(W * 0.57) + ' ' + n1(FT - DH * 0.085) + ' L' + n1(W * 0.57) + ' ' +
    n1(FT + 6) + '" stroke="#fff8e6" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11"/>');
  forest.forEach(function (t, i) { s += pineAt(W * t[0], FT + 6, DH * t[1], i % 2 === 0); });
  /* Pinos que enmarcan la boca del camino */
  s += pineAt(W * 0.495, FT + 8, DH * 0.3, true) + pineAt(W * 0.65, FT + 8, DH * 0.3, false) +
    pineAt(W * 0.524, FT + 8, DH * 0.2, false) + pineAt(W * 0.616, FT + 8, DH * 0.2, true);
  s += '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + FH + '" fill="url(#snowB)"/>' +
    '<path d="M0 ' + n1(FT) + ' Q' + n1(W * 0.3) + ' ' + n1(FT - FH * 0.05) + ' ' + n1(W * 0.55) + ' ' + n1(FT) +
    ' Q' + n1(W * 0.8) + ' ' + n1(FT + 6) + ' ' + W + ' ' + n1(FT) + ' V' + n1(FT + FH * 0.09) +
    ' Q' + n1(W * 0.5) + ' ' + n1(FT + FH * 0.15) + ' 0 ' + n1(FT + FH * 0.09) + ' Z" fill="#ffffff"/>' +
    '<!--iso--><ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.62) + '" rx="' + n1(W * 0.37) + '" ry="' +
    n1(FH * 0.34) + '" fill="#eef7ff" stroke="#c9e2f5" stroke-width="3.6"/>';
  /* Camino entero y continuo: entra por el hueco de los pinos
     (arriba, a la Montaña), cruza el claro rodeando la fogata
     y baja hasta el borde inferior (al Parque), con sus
     bordes de nieve y piedras de paso en el centro */
  s += scenePiece("Camino del bosque", '<path d="M' + n1(W * 0.53) + ' ' + n1(FT - 2) +
    ' Q' + n1(W * 0.53) + ' ' + n1(FT + FH * 0.34) + ' ' + n1(W * 0.565) + ' ' + n1(FT + FH * 0.62) +
    ' Q' + n1(W * 0.575) + ' ' + n1(FT + FH * 0.82) + ' ' + n1(W * 0.56) + ' ' + H +
    ' L' + n1(W * 0.72) + ' ' + H +
    ' Q' + n1(W * 0.7) + ' ' + n1(FT + FH * 0.8) + ' ' + n1(W * 0.685) + ' ' + n1(FT + FH * 0.6) +
    ' Q' + n1(W * 0.66) + ' ' + n1(FT + FH * 0.32) + ' ' + n1(W * 0.61) + ' ' + n1(FT - 2) +
    ' Z" fill="#e3d5b8" stroke="#c9b58c" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M' + n1(W * 0.57) + ' ' + n1(FT + FH * 0.04) +
    ' Q' + n1(W * 0.6) + ' ' + n1(FT + FH * 0.4) + ' ' + n1(W * 0.63) + ' ' + n1(FT + FH * 0.72) +
    ' Q' + n1(W * 0.645) + ' ' + n1(FT + FH * 0.88) + ' ' + n1(W * 0.64) + ' ' + H +
    '" fill="none" stroke="#fff8e6" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1 13"/>');
  for (var bst = 0; bst < 7; bst++) {
    var bsy = FT + FH * (0.14 + bst * 0.13), bsx = W * (0.565 + bst * 0.011 + (bst % 2) * 0.026);
    s += scenePiece("Piedra del camino", '<ellipse cx="' + n1(bsx) + '" cy="' + n1(bsy) + '" rx="' + n1(W * (0.026 + bst * 0.005)) + '" ry="' + n1(DFH * 0.03) +
      '" fill="#d5c29c" stroke="#bfa87e" stroke-width="2.6"/>');
  }
  s += entraSign(W * 0.64, FT + FH * 0.9, "↓ PARQUE", "#1f6e4a", "sign:destino-parque-down");
  /* Luciérnagas / destellos entre los pinos */
  for (var ff = 0; ff < 12; ff++) {
    var fx4 = W * (0.06 + ((ff * 37) % 88) / 100), fy4 = FT * (0.35 + ((ff * 53) % 55) / 100);
    s += scenePiece("Luciérnaga", '<circle class="twinkle" style="animation-delay:' + (ff * 0.31).toFixed(2) + 's" cx="' + n1(fx4) +
      '" cy="' + n1(fy4) + '" r="' + (2.4 + ff % 3) + '" fill="#ffe9a8"/>');
  }
  s += snowSparkles(53, 16);
  return s + "</svg>";
}

/* ---------- Mi nido: nido acogedor decorable ---------- */
/* Decoración de pared y suelo de los estilos de lujo */
function nestStyleWallDecor(id, W, H, FT) {
  var s = "", i;
  if (id === "hielo") {
    /* Carámbanos colgando del techo */
    for (i = 0; i < 14; i++) {
      var ix = W * (0.03 + i * 0.072), il = FT * (0.1 + (i % 4) * 0.045), iw = W * 0.016;
      s += scenePiece("Banderín de la pared", '<polygon points="' + n1(ix - iw) + ',0 ' + n1(ix + iw) + ',0 ' + n1(ix) + ',' + n1(il) +
        '" fill="#ffffff" stroke="#8fd0f2" stroke-width="2.6" stroke-linejoin="round" opacity=".95"/>');
    }
    /* Columnas de cristal a los lados */
    [0.15, 0.85].forEach(function (fx) {
      var cx = W * fx, cw = W * 0.032;
      s += scenePiece("Cortina", '<polygon points="' + n1(cx - cw) + ',' + n1(FT) + ' ' + n1(cx - cw * 0.55) + ',' + n1(FT * 0.14) +
        ' ' + n1(cx) + ',' + n1(FT * 0.05) + ' ' + n1(cx + cw * 0.55) + ',' + n1(FT * 0.14) +
        ' ' + n1(cx + cw) + ',' + n1(FT) + '" fill="#bdeffd" stroke="#6ec3f5" stroke-width="3" opacity=".8"/>' +
        '<path d="M' + n1(cx) + ' ' + n1(FT * 0.1) + ' V' + n1(FT * 0.96) +
        '" stroke="#ffffff" stroke-width="3.4" opacity=".85"/>');
    });
    /* Destellos de escarcha */
    [[0.16,0.3],[0.3,0.62],[0.7,0.3],[0.84,0.6],[0.62,0.72],[0.12,0.78]].forEach(function (pt) {
      var sx = W * pt[0], sy = FT * pt[1], sr = Math.min(W, H) * 0.016;
      s += scenePiece("Estrella de la pared", '<path d="M' + n1(sx) + ' ' + n1(sy - sr) + ' V' + n1(sy + sr) + ' M' + n1(sx - sr) + ' ' + n1(sy) +
        ' H' + n1(sx + sr) + '" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".9"/>');
    });
  } else if (id === "prado") {
    /* Papel de margaritas: textura suave, sin cosas únicas */
    for (i = 0; i < 26; i++) {
      var fx5 = W * (0.04 + ((i * 37) % 92) / 100), fy5 = FT * (0.1 + ((i * 53) % 80) / 100);
      var fr = Math.min(W, H) * 0.014;
      s += scenePiece("Flor de la pared", '<g opacity=".8"><circle cx="' + n1(fx5 - fr) + '" cy="' + n1(fy5) + '" r="' + n1(fr * 0.72) + '" fill="#ffffff"/>' +
        '<circle cx="' + n1(fx5 + fr) + '" cy="' + n1(fy5) + '" r="' + n1(fr * 0.72) + '" fill="#ffffff"/>' +
        '<circle cx="' + n1(fx5) + '" cy="' + n1(fy5 - fr) + '" r="' + n1(fr * 0.72) + '" fill="#ffffff"/>' +
        '<circle cx="' + n1(fx5) + '" cy="' + n1(fy5 + fr) + '" r="' + n1(fr * 0.72) + '" fill="#ffffff"/>' +
        '<circle cx="' + n1(fx5) + '" cy="' + n1(fy5) + '" r="' + n1(fr * 0.8) + '" fill="#ffd93b"/></g>');
    }
  } else if (id === "bosque") {
    /* Siluetas de pinos en la pared: solo textura */
    for (i = 0; i < 9; i++) {
      var tx5 = W * (0.05 + i * 0.11), th5 = FT * (0.34 + (i % 3) * 0.09), tw5 = W * 0.045;
      s += scenePiece("Pino de la pared", '<polygon points="' + n1(tx5) + ',' + n1(FT - th5) + ' ' + n1(tx5 + tw5) + ',' + n1(FT) +
        ' ' + n1(tx5 - tw5) + ',' + n1(FT) + '" fill="#4a7a3f" opacity=".34"/>' +
        '<polygon points="' + n1(tx5) + ',' + n1(FT - th5 * 1.22) + ' ' + n1(tx5 + tw5 * 0.68) + ',' +
        n1(FT - th5 * 0.42) + ' ' + n1(tx5 - tw5 * 0.68) + ',' + n1(FT - th5 * 0.42) +
        '" fill="#3c6633" opacity=".34"/>');
    }
  } else if (id === "dorado") {
    /* DE LUJO: columnas doradas, araña de cristal y medallón */
    [0.15, 0.26, 0.68, 0.855].forEach(function (fx) {
      var cx6 = W * fx, cw6 = W * 0.026;
      s += scenePiece("Ventana de la pared", '<rect x="' + n1(cx6 - cw6) + '" y="' + n1(FT * 0.08) + '" width="' + n1(cw6 * 2) +
        '" height="' + n1(FT * 0.92) + '" fill="#f7c948" stroke="#b97a08" stroke-width="3"/>' +
        '<path d="M' + n1(cx6 - cw6 * 0.45) + ' ' + n1(FT * 0.12) + ' V' + n1(FT * 0.96) +
        ' M' + n1(cx6 + cw6 * 0.45) + ' ' + n1(FT * 0.12) + ' V' + n1(FT * 0.96) +
        '" stroke="#d98e04" stroke-width="3"/>' +
        '<rect x="' + n1(cx6 - cw6 * 1.35) + '" y="' + n1(FT * 0.04) + '" width="' + n1(cw6 * 2.7) +
        '" height="' + n1(FT * 0.055) + '" rx="5" fill="#ffd93b" stroke="#b97a08" stroke-width="3"/>' +
        '<rect x="' + n1(cx6 - cw6 * 1.35) + '" y="' + n1(FT * 0.945) + '" width="' + n1(cw6 * 2.7) +
        '" height="' + n1(FT * 0.055) + '" rx="5" fill="#ffd93b" stroke="#b97a08" stroke-width="3"/>');
    });
    var chx = W * 0.5, chy = FT * 0.16, chr = Math.min(W, H) * 0.055;
    s += scenePiece("Lámpara de araña", '<path d="M' + n1(chx) + ' 0 V' + n1(chy) + '" stroke="#b97a08" stroke-width="4"/>' +
      '<ellipse cx="' + n1(chx) + '" cy="' + n1(chy + chr * 0.7) + '" rx="' + n1(chr * 1.7) + '" ry="' + n1(chr * 0.42) +
      '" fill="none" stroke="#f5b921" stroke-width="5"/>');
    for (i = -3; i <= 3; i++) {
      var bx6 = chx + i * chr * 0.52, by6 = chy + chr * (0.72 + Math.abs(i) * 0.1);
      s += scenePiece("Bombilla de la lámpara", '<circle cx="' + n1(bx6) + '" cy="' + n1(by6 - chr * 0.42) + '" r="' + n1(chr * 0.2) +
        '" fill="#fff3b0" stroke="#f5b921" stroke-width="2.4"/>' +
        '<polygon points="' + n1(bx6) + ',' + n1(by6 + chr * 0.62) + ' ' + n1(bx6 - chr * 0.17) + ',' +
        n1(by6 + chr * 0.16) + ' ' + n1(bx6 + chr * 0.17) + ',' + n1(by6 + chr * 0.16) +
        '" fill="#bdeffd" stroke="#8fd0f2" stroke-width="2"/>');
    }
    /* Medallón del sol a la derecha, sobre el pasillo */
    var mdx = W * 0.72, mdy = FT * 0.34, mdr = Math.min(W, H) * 0.045;
    s += scenePiece("Medallón del sol", '<circle cx="' + n1(mdx) + '" cy="' + n1(mdy) + '" r="' + n1(mdr) +
      '" fill="#ffd93b" stroke="#b97a08" stroke-width="4"/>');
    for (i = 0; i < 8; i++) {
      var aa = i / 8 * Math.PI * 2;
      s += scenePiece("Rayo del medallón", '<path d="M' + n1(mdx + Math.cos(aa) * mdr * 1.18) + ' ' + n1(mdy + Math.sin(aa) * mdr * 1.18) +
        ' L' + n1(mdx + Math.cos(aa) * mdr * 1.55) + ' ' + n1(mdy + Math.sin(aa) * mdr * 1.55) +
        '" stroke="#f5b921" stroke-width="5" stroke-linecap="round"/>');
    }
  } else if (id === "galaxia") {
    /* DE LUJO: nebulosas, planetas con anillos y estrellas */
    s += scenePiece("Nube de la pared", '<ellipse cx="' + n1(W * 0.24) + '" cy="' + n1(FT * 0.3) + '" rx="' + n1(W * 0.2) + '" ry="' + n1(FT * 0.24) +
      '" fill="#7c4dbd" opacity=".4"/><ellipse cx="' + n1(W * 0.76) + '" cy="' + n1(FT * 0.52) +
      '" rx="' + n1(W * 0.22) + '" ry="' + n1(FT * 0.26) + '" fill="#2b84d8" opacity=".34"/>' +
      '<ellipse cx="' + n1(W * 0.55) + '" cy="' + n1(FT * 0.18) + '" rx="' + n1(W * 0.16) + '" ry="' + n1(FT * 0.16) +
      '" fill="#ff8fab" opacity=".26"/>');
    for (i = 0; i < 42; i++) {
      var sx6 = W * (0.03 + ((i * 41) % 94) / 100), sy6 = FT * (0.06 + ((i * 59) % 86) / 100);
      s += scenePiece("Estrella", '<circle cx="' + n1(sx6) + '" cy="' + n1(sy6) + '" r="' + (i % 5 === 0 ? 3.2 : 2) +
        '" fill="#ffffff" opacity=".92"/>');
    }
  } else if (id === "arcoiris") {
    /* Arcoíris grande sobre la pared y nubecitas */
    var rcx = W * 0.5, rcy = FT * 0.98;
    ["#ff5d8f", "#f28c28", "#ffd93b", "#7ed957", "#5db2f0", "#9b72cf"]
      .forEach(function (col, ri) {
        var rr = W * (0.34 - ri * 0.028);
        s += scenePiece("Arcoíris de la pared", '<path d="M' + n1(rcx - rr) + ' ' + n1(rcy) +
          ' A' + n1(rr) + ' ' + n1(rr * 0.82) + ' 0 0 1 ' +
          n1(rcx + rr) + ' ' + n1(rcy) + '" fill="none" stroke="' + col +
          '" stroke-width="' + n1(W * 0.026) + '" opacity=".75"/>');
      });
    [[0.14, 0.3], [0.86, 0.26], [0.24, 0.62], [0.78, 0.6]].forEach(function (pt) {
      s += scenePiece("Nube", '<ellipse cx="' + n1(W * pt[0]) + '" cy="' + n1(FT * pt[1]) +
        '" rx="' + n1(W * 0.055) + '" ry="' + n1(FT * 0.045) +
        '" fill="#ffffff" opacity=".9"/>');
    });
  } else if (id === "estrellas") {
    /* Estrellas doradas y luna sobre el cielo de noche */
    [[0.12,0.2],[0.24,0.44],[0.36,0.16],[0.5,0.34],[0.64,0.14],[0.76,0.4],
     [0.88,0.2],[0.18,0.68],[0.84,0.66],[0.44,0.6],[0.6,0.72]].forEach(function (pt, j) {
      var sx2 = W * pt[0], sy2 = FT * pt[1], sr3 = Math.min(W, H) * (j % 3 ? 0.016 : 0.024);
      s += scenePiece("Estrella dorada", '<polygon points="' + starPoints(sx2, sy2, sr3, sr3 * 0.45) +
        '" fill="#ffd93b" opacity=".92"/>');
    });
    s += scenePiece("Luna", '<circle cx="' + n1(W * 0.85) + '" cy="' + n1(FT * 0.3) +
      '" r="' + n1(Math.min(W, H) * 0.045) + '" fill="#ffe98a"/>' +
      '<circle cx="' + n1(W * 0.865) + '" cy="' + n1(FT * 0.27) +
      '" r="' + n1(Math.min(W, H) * 0.04) + '" fill="#2a3566"/>');
  } else if (id === "aurora") {
    /* Estrellas */
    [[0.15,0.18],[0.2,0.42],[0.28,0.14],[0.38,0.34],[0.62,0.16],[0.72,0.4],[0.8,0.2],[0.85,0.44],[0.16,0.68],[0.84,0.7],[0.3,0.78],[0.68,0.8]].forEach(function (pt, j) {
      s += scenePiece("Estrella", '<circle cx="' + n1(W * pt[0]) + '" cy="' + n1(FT * pt[1]) + '" r="' + (j % 3 === 0 ? 3.4 : 2.3) +
        '" fill="#fff8d6" opacity=".92"/>');
    });
    /* Cintas de aurora cruzando el cielo de la pared */
    s += scenePiece("Aurora de la pared", '<path d="M' + n1(-W * 0.05) + ' ' + n1(FT * 0.3) + ' Q' + n1(W * 0.3) + ' ' + n1(FT * 0.02) +
      ' ' + n1(W * 0.58) + ' ' + n1(FT * 0.2) + ' T' + n1(W * 1.05) + ' ' + n1(FT * 0.08) +
      '" fill="none" stroke="#5ee8a0" stroke-width="' + n1(FT * 0.1) + '" stroke-linecap="round" opacity=".42"/>' +
      '<path d="M' + n1(-W * 0.05) + ' ' + n1(FT * 0.42) + ' Q' + n1(W * 0.34) + ' ' + n1(FT * 0.14) +
      ' ' + n1(W * 0.62) + ' ' + n1(FT * 0.32) + ' T' + n1(W * 1.05) + ' ' + n1(FT * 0.2) +
      '" fill="none" stroke="#ff8fab" stroke-width="' + n1(FT * 0.07) + '" stroke-linecap="round" opacity=".36"/>' +
      '<path d="M' + n1(-W * 0.05) + ' ' + n1(FT * 0.2) + ' Q' + n1(W * 0.3) + ' ' + n1(-FT * 0.04) +
      ' ' + n1(W * 0.58) + ' ' + n1(FT * 0.12) + ' T' + n1(W * 1.05) + ' ' + n1(FT * 0.02) +
      '" fill="none" stroke="#8fd8f2" stroke-width="' + n1(FT * 0.055) + '" stroke-linecap="round" opacity=".45"/>');
    /* Lucecitas cálidas colgando */
    for (i = 0; i <= 10; i++) {
      var lx = W * (0.05 + i * 0.09);
      var ly = H * 0.055 + Math.sin(i / 10 * Math.PI) * H * 0.035;
      s += scenePiece("Luciérnaga", '<circle cx="' + n1(lx) + '" cy="' + n1(ly) + '" r="' + n1(Math.min(W, H) * 0.011) +
        '" fill="#ffd93b" stroke="#f5b921" stroke-width="2.2"/>');
    }
    s += scenePiece("Cuerda de luces", '<path d="M' + n1(W * 0.05) + ' ' + n1(H * 0.04) + ' Q' + n1(W * 0.5) + ' ' + n1(H * 0.13) +
      ' ' + n1(W * 0.95) + ' ' + n1(H * 0.04) + '" fill="none" stroke="#ffd98a" stroke-width="2.4" opacity=".7"/>');
  }
  return s;
}
function nestStyleFloorDecor(id, W, H, FT) {
  var FH = H - FT, DFH = (roomGeom.dh || H) - FT, s = "";
  if (id === "hielo") {
    /* Grietas y brillos en el hielo */
    [[0.2,0.3,0.34,0.55],[0.66,0.24,0.8,0.5],[0.42,0.62,0.58,0.86]].forEach(function (ln) {
      s += scenePiece("Rayo del suelo", '<path d="M' + n1(W * ln[0]) + ' ' + n1(FT + FH * ln[1]) + ' L' + n1(W * ((ln[0] + ln[2]) / 2)) +
        ' ' + n1(FT + FH * ((ln[1] + ln[3]) / 2)) + ' L' + n1(W * ln[2]) + ' ' + n1(FT + FH * ln[3]) +
        '" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".8"/>');
    });
    s += scenePiece("Alfombra del nido", '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.55) + '" rx="' + n1(W * 0.3) +
      '" ry="' + n1(DFH * 0.2) + '" fill="#ffffff" opacity=".28"/>');
  } else if (id === "prado") {
    for (var gi = 0; gi < 22; gi++) {
      var gx = W * (0.04 + ((gi * 43) % 92) / 100), gy = FT + FH * (0.14 + ((gi * 37) % 78) / 100);
      s += scenePiece("Hierba del suelo", '<path d="M' + n1(gx) + ' ' + n1(gy) + ' q-4 -12 -9 -15 M' + n1(gx) + ' ' + n1(gy) +
        ' q0 -14 3 -19 M' + n1(gx) + ' ' + n1(gy) + ' q5 -11 10 -13" fill="none" stroke="#4a8a3a" stroke-width="3" stroke-linecap="round" opacity=".75"/>');
    }
  } else if (id === "bosque") {
    [[0.24, 0.42], [0.58, 0.68], [0.82, 0.36]].forEach(function (pt) {
      var rx7 = W * pt[0], ry7 = FT + FH * pt[1];
      s += scenePiece("Piedra del suelo", '<ellipse cx="' + n1(rx7) + '" cy="' + n1(ry7) + '" rx="' + n1(W * 0.07) + '" ry="' + n1(DFH * 0.09) +
        '" fill="none" stroke="#6e4a22" stroke-width="3.4" opacity=".65"/>' +
        '<ellipse cx="' + n1(rx7) + '" cy="' + n1(ry7) + '" rx="' + n1(W * 0.04) + '" ry="' + n1(DFH * 0.05) +
        '" fill="none" stroke="#6e4a22" stroke-width="3" opacity=".65"/>');
    });
  } else if (id === "dorado") {
    /* Alfombra roja de gala con ribete dorado */
    s += scenePiece("Alfombra roja de gala", '<path d="M' + n1(W * 0.685) + ' ' + n1(FT + 8) + ' H' + n1(W * 0.885) +
      ' L' + n1(W * 0.935) + ' ' + n1(H) + ' H' + n1(W * 0.595) +
      ' Z" fill="rgba(130,86,16,.34)"/>' +
      '<path d="M' + n1(W * 0.67) + ' ' + n1(FT + 4) + ' H' + n1(W * 0.87) +
      ' L' + n1(W * 0.92) + ' ' + n1(H) + ' H' + n1(W * 0.58) + ' Z" fill="#d7263d" stroke="#ffd93b" stroke-width="6"/>' +
      '<path d="M' + n1(W * 0.71) + ' ' + n1(FT + 6) + ' L' + n1(W * 0.66) +
      ' ' + n1(H) + ' H' + n1(W * 0.76) + ' L' + n1(W * 0.79) + ' ' +
      n1(FT + 6) + ' Z" fill="rgba(255,255,255,.13)"/>' +
      '<path d="M' + n1(W * 0.72) + ' ' + n1(FT + FH * 0.1) + ' H' + n1(W * 0.82) +
      ' L' + n1(W * 0.86) + ' ' + n1(H) + ' H' + n1(W * 0.65) + ' Z" fill="none" stroke="#ffd93b" stroke-width="3.4" opacity=".8"/>');
  } else if (id === "galaxia") {
    /* Galaxia en espiral brillando en el suelo */
    var gcx = W * 0.78, gcy = FT + FH * 0.62;
    s += scenePiece("Alfombra galaxia", isoRug(gcx, gcy, W * 0.19, DFH * 0.24, "#7c4dbd", 'opacity=".4"') +
      isoRug(gcx, gcy, W * 0.12, DFH * 0.15, "#5db2f0", 'opacity=".38"') +
      isoRug(gcx, gcy, W * 0.09, DFH * 0.09, "#fff3b0", 'opacity=".85"'));
    for (var si = 0; si < 30; si++) {
      var sa = si * 2.4, sr2 = 0.03 + (si % 10) * 0.028;
      s += scenePiece("Estrella del suelo", '<circle cx="' + n1(gcx + Math.cos(sa) * W * sr2) + '" cy="' +
        n1(gcy + Math.sin(sa) * DFH * sr2 * 1.6) + '" r="' + (si % 4 === 0 ? 3.2 : 2) +
        '" fill="#ffffff" opacity=".95"/>');
    }
  } else if (id === "aurora") {
    /* Resplandor cálido en el centro, como luz de chimenea */
    s += scenePiece("Alfombra del sol", isoRug(W * 0.5, FT + FH * 0.52, W * 0.34, DFH * 0.26, "#ffb52e", 'opacity=".22"') +
      isoRug(W * 0.5, FT + FH * 0.52, W * 0.22, DFH * 0.16, "#ffd93b", 'opacity=".18"'));
  }
  return s;
}

/* Puerta del nido: TODOS los tipos de casa tienen la suya, a la
   derecha, con su letrero SALIR a la Plaza. Cada estilo la viste
   a su manera (madera, cristal, oro, portal galáctico…). */
function nestDoorSVG(style, W, FT, DH) {
  var dw = Math.max(52, W * 0.105),
      cx = backSpan(roomGeom).r - dw / 2 - 14,
      dh2 = Math.min(FT * 0.74, (roomGeom ? roomGeom.chickW : 56) * 136 / 120 * 2.45);
  var x0 = cx - dw / 2, y0 = FT - dh2;
  var cols = {
    clasico: ["#b07a42", "#8a5a2b", "#ffd93b"],
    prado: ["#7fae72", "#4a7a3f", "#ffffff"],
    bosque: ["#6e4a22", "#4a3018", "#ffd93b"],
    aurora: ["#3b2a6e", "#274b8f", "#5ee8a0"],
    hielo: ["#bdeffd", "#6ec3f5", "#ffffff"],
    dorado: ["#f7c948", "#b97a08", "#d7263d"],
    galaxia: ["#3b2a6e", "#5db2f0", "#ff8fab"]
  }[style.id] || ["#b07a42", "#8a5a2b", "#ffd93b"];
  var fs = clamp(dw * 0.21, 10.5, 15);
  var s = scenePiece("Puerta del nido", '<ellipse cx="' + n1(cx + dw * 0.08) + '" cy="' + n1(FT + 10) +
    '" rx="' + n1(dw * 0.66) + '" ry="' + n1(Math.max(5, dw * 0.1)) +
    '" fill="rgba(23,63,95,.26)"/>' +
    '<path d="M' + n1(x0 - 7) + ' ' + n1(FT) + ' V' + n1(y0 + dw * 0.5) +
    ' A' + n1(dw / 2 + 7) + ' ' + n1(dw / 2 + 7) + ' 0 0 1 ' + n1(x0 + dw + 7) + ' ' + n1(y0 + dw * 0.5) +
    ' V' + n1(FT) + ' Z" fill="' + cols[1] + '" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M' + n1(x0) + ' ' + n1(FT) + ' V' + n1(y0 + dw * 0.5) +
    ' A' + n1(dw / 2) + ' ' + n1(dw / 2) + ' 0 0 1 ' + n1(x0 + dw) + ' ' + n1(y0 + dw * 0.5) +
    ' V' + n1(FT) + ' Z" fill="' + cols[0] + '" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<path d="M' + n1(cx + dw * 0.2) + ' ' + n1(y0 + dh2 * 0.1) +
    ' Q' + n1(x0 + dw - 3) + ' ' + n1(y0 + dh2 * 0.34) + ' ' + n1(x0 + dw - 3) +
    ' ' + n1(FT) + ' H' + n1(cx + dw * 0.2) + ' Q' + n1(cx + dw * 0.34) + ' ' +
    n1(y0 + dh2 * 0.55) + ' ' + n1(cx + dw * 0.2) + ' ' + n1(y0 + dh2 * 0.1) +
    ' Z" fill="rgba(23,63,95,.18)"/>' +
    '<path d="M' + n1(x0 + 5) + ' ' + n1(FT - 4) + ' V' + n1(y0 + dw * 0.5) +
    ' A' + n1(dw / 2 - 5) + ' ' + n1(dw / 2 - 5) + ' 0 0 1 ' + n1(cx + dw * 0.14) +
    ' ' + n1(y0 + dw * 0.16) + '" fill="none" stroke="rgba(255,255,255,.5)"' +
    ' stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M' + n1(cx) + ' ' + n1(y0 + 4) + ' V' + n1(FT) + '" stroke="' + cols[1] + '" stroke-width="3.4"/>' +
    '<rect x="' + n1(x0 + dw * 0.14) + '" y="' + n1(y0 + dh2 * 0.34) + '" width="' + n1(dw * 0.28) +
    '" height="' + n1(dh2 * 0.24) + '" rx="7" fill="none" stroke="' + cols[1] + '" stroke-width="3"/>' +
    '<rect x="' + n1(x0 + dw * 0.58) + '" y="' + n1(y0 + dh2 * 0.34) + '" width="' + n1(dw * 0.28) +
    '" height="' + n1(dh2 * 0.24) + '" rx="7" fill="none" stroke="' + cols[1] + '" stroke-width="3"/>' +
    '<circle cx="' + n1(cx - dw * 0.09) + '" cy="' + n1(y0 + dh2 * 0.66) + '" r="' + n1(Math.max(4, dw * 0.055)) +
    '" fill="' + cols[2] + '" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="' + n1(cx + dw * 0.09) + '" cy="' + n1(y0 + dh2 * 0.66) + '" r="' + n1(Math.max(4, dw * 0.055)) +
    '" fill="' + cols[2] + '" stroke="' + INK + '" stroke-width="2.6"/>');
  if (style.tier === "luxury") {
    s += scenePiece("Medallón de la puerta", '<circle cx="' + n1(cx) + '" cy="' + n1(y0 + dh2 * 0.2) + '" r="' + n1(dw * 0.13) +
      '" fill="' + cols[2] + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M' + n1(cx - dw * 0.07) + ' ' + n1(y0 + dh2 * 0.2) + ' h' + n1(dw * 0.14) +
      '" stroke="' + INK + '" stroke-width="2.6"/>');
  }
  /* Bisagras y umbral: la puerta apoya en el suelo, sin flotar */
  s += scenePiece("Bisagras y umbral", '<rect x="' + n1(x0 + 3) + '" y="' + n1(y0 + dh2 * 0.3) + '" width="7" height="' +
    n1(dh2 * 0.09) + '" rx="3" fill="' + cols[1] + '" stroke="' + INK + '" stroke-width="2.2"/>' +
    '<rect x="' + n1(x0 + 3) + '" y="' + n1(y0 + dh2 * 0.78) + '" width="7" height="' +
    n1(dh2 * 0.09) + '" rx="3" fill="' + cols[1] + '" stroke="' + INK + '" stroke-width="2.2"/>' +
    '<path d="M' + n1(x0 - 12) + ' ' + n1(FT + 9) + ' H' + n1(x0 + dw + 12) +
    ' L' + n1(x0 + dw + 5) + ' ' + n1(FT) + ' H' + n1(x0 - 5) + ' Z" fill="' + cols[1] +
    '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>');
  var signW = Math.max(dw * 1.24, fs * 7.8),
      signCx = clamp(cx, backSpan(roomGeom).l + signW / 2 + 3,
        backSpan(roomGeom).r - signW / 2 - 3);
  s += '<g class="exit-guide" data-scene-sign="sign:salir-plaza" data-cx="' +
    n1(signCx) + '" data-cy="' + n1(y0 - fs * 1.3) + '"' +
    sceneSignTransformAttr("sign:salir-plaza", signCx, y0 - fs * 1.3) +
    '><rect x="' + n1(signCx - signW / 2 + 4) + '" y="' + n1(y0 - fs * 2.15 + 5) +
    '" width="' + n1(signW) + '" height="' + n1(fs * 1.7) + '" rx="' +
    n1(fs * 0.55) + '" fill="rgba(23,63,95,.3)"/>' +
    '<rect x="' + n1(signCx - signW / 2) + '" y="' + n1(y0 - fs * 2.15) + '" width="' + n1(signW) +
    '" height="' + n1(fs * 1.7) + '" rx="' + n1(fs * 0.55) + '" fill="#fff8e6" stroke="' + INK + '" stroke-width="3"/>' +
    '<text x="' + n1(signCx) + '" y="' + n1(y0 - fs * 0.92) + '" text-anchor="middle" font-family="Fredoka,sans-serif" ' +
    'font-weight="800" font-size="' + n1(fs) + '" fill="#173f5f">' +
    escapeHtml(sceneSignText("sign:salir-plaza", "SALIR → Plaza")) +
    '</text></g>';
  return s;
}
/* ---------- Nidos DE LUJO con relieve jugable 👑 ----------
   Rediseño v2.25.0: la segunda planta y las escaleras
   son suelo de verdad (ver nestElevationUV), no un
   dibujo pegado a la pared. Este dibujo sigue exactamente
   la misma planta que la lógica: segunda planta al fondo a
   la izquierda con su barandilla, escalera ancha a su
   derecha bajando hacia delante con descansillo y
   pasamanos, planta baja con arco bajo la segunda planta
   y suelo llano delante. Cada estilo lo viste
   con su material: cristal de hielo, oro y alfombra roja,
   o metal galáctico con luz de estrellas. Nada se toca ni
   bloquea el paso: se camina por encima. */
function nestLuxuryDecor(id, W, H, FT, FH) {
  var mat = {
    hielo:   { plat: "#cdeffb", edge: "#6ec3f5", dark: "#3a8fc2",
               deep: "#1b6ac9", accent: "#ffffff", glow: "#8fd8f2",
               carpet: "#eaf9ff", runner: "#7fd4f2", motif: "snow" },
    dorado:  { plat: "#f7c948", edge: "#b97a08", dark: "#8a5a08",
               deep: "#6b4a08", accent: "#d7263d", glow: "#ffd93b",
               carpet: "#d7263d", runner: "#d7263d", motif: "star" },
    galaxia: { plat: "#5a48a8", edge: "#5db2f0", dark: "#34256e",
               deep: "#1d1440", accent: "#ff8fab", glow: "#7c4dbd",
               carpet: "#43307e", runner: "#ff8fab", motif: "star" }
  }[id];
  if (!mat) return "";
  var L = NEST_LUX, s = "", i;
  /* Punto de la planta (u,v) subido a su altura real */
  function P(u, v, e) {
    var p = roomPoint(u, v);
    return { x: p.x, y: p.y - nestElevPx(e || 0, v), scale: p.scale };
  }
  function poly(pts, fill, stroke, sw) {
    return '<polygon points="' + pts.map(function (p) {
      return n1(p.x) + "," + n1(p.y);
    }).join(" ") + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 3.4) +
        '" stroke-linejoin="round"' : "") + "/>";
  }
  function line(a, b, color, sw, op) {
    return '<path d="M' + n1(a.x) + " " + n1(a.y) + " L" + n1(b.x) + " " +
      n1(b.y) + '" fill="none" stroke="' + color + '" stroke-width="' + sw +
      '" stroke-linecap="round"' + (op ? ' opacity="' + op + '"' : "") + "/>";
  }
  function railPost(u, v, e, hElev, ball) {
    var base = P(u, v, e), top = P(u, v, e + hElev);
    var out = line(base, top, mat.edge, 4.4);
    if (ball) out += scenePiece("Bola de la barandilla", '<circle cx="' + n1(top.x) + '" cy="' + n1(top.y) +
      '" r="4.4" fill="' + mat.accent + '" stroke="' + INK +
      '" stroke-width="2.2"/>');
    return out;
  }
  var RAIL = 0.36; /* altura de barandilla, en unidades de planta */

  /* Sombras posadas de la segunda planta y la escalera */
  s += scenePiece("Sombra de la segunda planta", poly([P(0.03, 0.06, 0), P(0.72, 0.06, 0), P(0.72, 0.68, 0),
    P(0.03, 0.42, 0)], "rgba(23,63,95,.15)"));

  /* ---------- Planta baja bajo la segunda planta ---------- */
  /* Lateral derecho, que luego tapa la escalera por abajo */
  s += scenePiece("Lateral de la segunda planta", poly([P(L.deckU1, 0.02, 1), P(L.deckU1, L.deckV1, 1),
    P(L.deckU1, L.deckV1, 0), P(L.deckU1, 0.02, 0)], mat.dark, INK, 3.4));
  [0.11, 0.2, 0.29].forEach(function (vv) {
    s += scenePiece("Panel del lateral", line(P(L.deckU1, vv, 0.96), P(L.deckU1, vv, 0.05),
      "rgba(23,63,95,.35)", 3));
  });
  /* Frente con paneles, arco iluminado y columnas */
  s += scenePiece("Frente de la segunda planta", poly([P(0.015, L.deckV1, 1), P(L.deckU1, L.deckV1, 1),
    P(L.deckU1, L.deckV1, 0), P(0.015, L.deckV1, 0)], mat.dark, INK, 3.6));
  s += scenePiece("Panel del frente", poly([P(0.015, L.deckV1, 1), P(0.16, L.deckV1, 1),
    P(0.16, L.deckV1, 0), P(0.015, L.deckV1, 0)], "rgba(255,255,255,.16)"));
  s += scenePiece("Panel del frente", poly([P(0.44, L.deckV1, 1), P(L.deckU1, L.deckV1, 1),
    P(L.deckU1, L.deckV1, 0), P(0.44, L.deckV1, 0)], "rgba(23,63,95,.2)"));
  [0.1, 0.42].forEach(function (uu) {
    s += scenePiece("Panel del frente", line(P(uu, L.deckV1, 0.94), P(uu, L.deckV1, 0.06),
      "rgba(23,63,95,.35)", 3));
  });
  var archL = P(0.185, L.deckV1, 0), archR = P(0.355, L.deckV1, 0);
  var archCx = (archL.x + archR.x) / 2, archRx = (archR.x - archL.x) / 2;
  var archSpring = P(0.27, L.deckV1, 0.52).y, archTop = P(0.27, L.deckV1, 0.86).y;
  s += scenePiece("Arco de la segunda planta", '<path d="M' + n1(archL.x) + " " + n1(archL.y) + " V" + n1(archSpring) +
    " A" + n1(archRx) + " " + n1(archSpring - archTop) + " 0 0 1 " +
    n1(archR.x) + " " + n1(archSpring) + " V" + n1(archR.y) + ' Z" fill="' +
    mat.deep + '" stroke="' + mat.edge + '" stroke-width="4"/>' +
    '<ellipse cx="' + n1(archCx) + '" cy="' + n1(archL.y - 4) + '" rx="' +
    n1(archRx * 0.78) + '" ry="' + n1(archRx * 0.2) + '" fill="' + mat.glow +
    '" opacity=".55"/>' +
    '<circle cx="' + n1(archCx) + '" cy="' +
    n1(archSpring - (archSpring - archTop) * 0.42) + '" r="' +
    n1(archRx * 0.34) + '" fill="#fff3b0" stroke="' + mat.edge +
    '" stroke-width="3.4"/>' +
    '<path d="M' + n1(archCx) + " " +
    n1(archSpring - (archSpring - archTop) * 0.76) + " V" +
    n1(archSpring - (archSpring - archTop) * 0.08) + " M" +
    n1(archCx - archRx * 0.34) + " " +
    n1(archSpring - (archSpring - archTop) * 0.42) + " H" +
    n1(archCx + archRx * 0.34) + '" stroke="' + mat.edge +
    '" stroke-width="2.8"/>');
  s += scenePiece("Motivo del arco", motifSVG(mat.motif, archCx,
    archL.y - archRx * 0.42, Math.min(W, H) * 0.024, mat.accent,
    mat.glow));
  /* Columnas de las esquinas, fuera del paso */
  [0.045, 0.512].forEach(function (uu) {
    var top = P(uu, L.deckV1, 1), bot = P(uu, L.deckV1, 0);
    var cw = Math.max(9, W * 0.02);
    s += scenePiece("Columna del arco", '<rect x="' + n1(top.x - cw / 2) + '" y="' + n1(top.y) +
      '" width="' + n1(cw) + '" height="' + n1(bot.y - top.y) + '" fill="' +
      mat.plat + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="' + n1(top.x - cw * 0.85) + '" y="' + n1(top.y) +
      '" width="' + n1(cw * 1.7) + '" height="' + n1(FT * 0.035) +
      '" rx="4" fill="' + mat.edge + '" stroke="' + INK +
      '" stroke-width="2.8"/>' +
      '<rect x="' + n1(bot.x - cw * 0.85) + '" y="' + n1(bot.y - FT * 0.035) +
      '" width="' + n1(cw * 1.7) + '" height="' + n1(FT * 0.035) +
      '" rx="4" fill="' + mat.edge + '" stroke="' + INK +
      '" stroke-width="2.8"/>');
  });
  /* Moldura bajo la segunda planta, con motivos */
  s += scenePiece("Moldura de la segunda planta", line(P(0.015, L.deckV1, 0.97), P(L.deckU1, L.deckV1, 0.97),
    mat.edge, 6));
  s += scenePiece("Moldura baja", line(P(0.015, L.deckV1, 0.05), P(L.deckU1, L.deckV1, 0.05),
    "rgba(23,63,95,.4)", 4));
  for (i = 0; i < 4; i++) {
    var mp = P(0.1 + i * 0.115, L.deckV1, 0.84);
    s += scenePiece("Motivo de la moldura", motifSVG(mat.motif, mp.x,
      mp.y, Math.min(W, H) * 0.013,
      mat.accent, mat.glow));
  }

  /* ---------- Escalera ancha con descansillo ---------- */
  var tread = (L.stairV1 - L.landingV) / L.steps;
  function slopePts(u) {
    var pts = [P(u, L.stairV0, 1), P(u, L.landingV, 1)];
    for (var k = 0; k < L.steps; k++)
      pts.push(P(u, L.landingV + tread * (k + 1), 1 - (k + 1) / L.steps));
    pts.push(P(u, L.stairV0, 0));
    return pts;
  }
  s += scenePiece("Lateral de la escalera", poly(slopePts(L.stairU0), mat.dark, INK, 3.4));
  s += scenePiece("Lateral de la escalera", poly(slopePts(L.stairU1), mat.deep, INK, 3.4));
  /* Descansillo de arriba, a la altura de la segunda planta */
  s += scenePiece("Descansillo", poly([P(L.stairU0, L.stairV0, 1), P(L.stairU1, L.stairV0, 1),
    P(L.stairU1, L.landingV, 1), P(L.stairU0, L.landingV, 1)],
    mat.plat, INK, 3.4));
  s += scenePiece("Alfombra del descansillo", poly([P(0.578, L.stairV0, 1), P(0.662, L.stairV0, 1),
    P(0.662, L.landingV, 1), P(0.578, L.landingV, 1)], mat.runner));
  /* Peldaños: huella llana, contrahuella y alfombra central */
  for (i = 0; i < L.steps; i++) {
    var v0 = L.landingV + tread * i, v1 = v0 + tread;
    var hT = 1 - i / L.steps, hB = 1 - (i + 1) / L.steps;
    s += scenePiece("Contrahuella", poly([P(L.stairU0, v1, hT), P(L.stairU1, v1, hT),
      P(L.stairU1, v1, hB), P(L.stairU0, v1, hB)], mat.dark, INK, 3));
    s += scenePiece("Alfombra del escalón", poly([P(0.578, v1, hT), P(0.662, v1, hT),
      P(0.662, v1, hB), P(0.578, v1, hB)], mat.runner));
    s += scenePiece("Peldaño", poly([P(L.stairU0, v0, hT), P(L.stairU1, v0, hT),
      P(L.stairU1, v1, hT), P(L.stairU0, v1, hT)],
      i % 2 ? mat.plat : mat.glow, INK, 3.2));
    s += scenePiece("Alfombra del peldaño", poly([P(0.578, v0, hT), P(0.662, v0, hT),
      P(0.662, v1, hT), P(0.578, v1, hT)], mat.runner));
    s += scenePiece("Filo del peldaño", line(P(L.stairU0, v1, hT), P(L.stairU1, v1, hT),
      "rgba(255,255,255,.7)", 2.8));
  }

  /* ---------- Suelo de la segunda planta ---------- */
  s += scenePiece("Suelo de la segunda planta", poly([P(0.015, 0, 1), P(L.deckU1, 0, 1),
    P(L.deckU1, L.deckV1, 1), P(0.015, L.deckV1, 1)], mat.plat, INK, 3.6));
  [0.09, 0.18, 0.27].forEach(function (vv) {
    s += scenePiece("Junta del suelo", line(P(0.02, vv, 1), P(L.deckU1 - 0.005, vv, 1),
      "rgba(23,63,95,.28)", 2.8));
  });
  [0.12, 0.24, 0.36, 0.46].forEach(function (uu) {
    s += scenePiece("Junta del suelo", line(P(uu, 0.005, 1), P(uu, L.deckV1 - 0.005, 1),
      "rgba(23,63,95,.22)", 2.8));
  });
  /* Alfombra de la segunda planta, sin tapar la llegada */
  s += scenePiece("Alfombra de la segunda planta", poly([P(0.06, 0.05, 1), P(0.4, 0.05, 1), P(0.4, 0.31, 1),
    P(0.06, 0.31, 1)], mat.carpet, mat.glow, 3));
  s += scenePiece("Borde de la alfombra", poly([P(0.09, 0.085, 1), P(0.37, 0.085, 1), P(0.37, 0.275, 1),
    P(0.09, 0.275, 1)], "none", "rgba(255,255,255,.55)", 2.6));
  var deckC = P(0.23, 0.18, 1);
  s += scenePiece("Óvalo de la alfombra", '<ellipse cx="' + n1(deckC.x) + '" cy="' + n1(deckC.y) + '" rx="' +
    n1(W * 0.13) + '" ry="' + n1(FH * 0.07) + '" fill="#ffffff" opacity=".22"/>');
  s += scenePiece("Motivo de la alfombra", motifSVG(mat.motif, deckC.x,
    deckC.y, Math.min(W, H) * 0.028,
    mat.accent, mat.glow));
  /* Rinconcito al fondo: cojines y lamparita, fuera del paso */
  [[0.1, 0.07, mat.accent], [0.175, 0.06, mat.glow]].forEach(function (c) {
    var cp = P(c[0], c[1], 1);
    s += scenePiece("Maceta de la segunda planta", '<ellipse cx="' + n1(cp.x + 3) + '" cy="' + n1(cp.y + 4) + '" rx="' +
      n1(W * 0.045) + '" ry="' + n1(FH * 0.028) +
      '" fill="rgba(23,63,95,.22)"/>' +
      '<ellipse cx="' + n1(cp.x) + '" cy="' + n1(cp.y) + '" rx="' +
      n1(W * 0.045) + '" ry="' + n1(FH * 0.04) + '" fill="' + c[2] +
      '" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M' + n1(cp.x - W * 0.03) + " " + n1(cp.y - FH * 0.012) +
      " Q" + n1(cp.x) + " " + n1(cp.y - FH * 0.045) + " " +
      n1(cp.x + W * 0.03) + " " + n1(cp.y - FH * 0.012) +
      '" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="3" ' +
      'stroke-linecap="round"/>');
  });
  var lampBase = P(0.5, 0.045, 1), lampTop = P(0.5, 0.045, 1.52);
  s += scenePiece("Lámpara de la segunda planta", line(lampBase, lampTop, mat.dark, 4.4) +
    '<circle cx="' + n1(lampTop.x) + '" cy="' + n1(lampTop.y) + '" r="' +
    n1(Math.min(W, H) * 0.032) + '" fill="rgba(255,243,176,.4)"/>' +
    '<circle cx="' + n1(lampTop.x) + '" cy="' + n1(lampTop.y) + '" r="' +
    n1(Math.min(W, H) * 0.019) + '" fill="#fff3b0" stroke="' + mat.edge +
    '" stroke-width="3"/>');

  /* ---------- Barandillas y pasamanos ---------- */
  /* Frente de la segunda planta */
  for (i = 0; i <= 8; i++)
    s += railPost(0.03 + i * 0.06, L.deckV1 - 0.008, 1, RAIL, i % 2 === 0);
  s += scenePiece("Barandilla", line(P(0.025, L.deckV1 - 0.008, 1 + RAIL * 0.52),
    P(0.535, L.deckV1 - 0.008, 1 + RAIL * 0.52), mat.edge, 3.4));
  s += scenePiece("Pasamanos", line(P(0.025, L.deckV1 - 0.008, 1 + RAIL),
    P(0.535, L.deckV1 - 0.008, 1 + RAIL), mat.edge, 6.5));
  s += scenePiece("Brillo del pasamanos", line(P(0.025, L.deckV1 - 0.008, 1 + RAIL),
    P(0.535, L.deckV1 - 0.008, 1 + RAIL), "rgba(255,255,255,.55)", 2.4));
  /* Lateral de la segunda planta, sobre la escalera */
  [0.19, 0.26, 0.33].forEach(function (vv) {
    s += railPost(L.deckU1 - 0.008, vv, 1, RAIL, false);
  });
  s += scenePiece("Pasamanos lateral", line(P(L.deckU1 - 0.008, L.landingV, 1 + RAIL),
    P(L.deckU1 - 0.008, L.deckV1 - 0.008, 1 + RAIL), mat.edge, 6));
  s += scenePiece("Barandilla lateral", line(P(L.deckU1 - 0.008, L.landingV, 1 + RAIL * 0.52),
    P(L.deckU1 - 0.008, L.deckV1 - 0.008, 1 + RAIL * 0.52), mat.edge, 3.2));
  /* Pasamanos de la escalera, a los dos lados */
  [L.stairU0 + 0.014, L.stairU1 - 0.014].forEach(function (uu) {
    [0.2, 0.34, 0.48, 0.6].forEach(function (vv) {
      s += railPost(uu, vv, nestElevationUV(0.62, vv), RAIL * 0.94, false);
    });
    var railPts = [0.13, 0.2, 0.34, 0.48, 0.6, 0.655].map(function (vv) {
      return P(uu, vv, nestElevationUV(0.62, vv) + RAIL * 0.94);
    });
    for (var k = 0; k < railPts.length - 1; k++)
      s += scenePiece("Pasamanos de la escalera", line(railPts[k], railPts[k + 1], mat.edge, 5.5));
    /* Poste de arranque con bola, al pie de la escalera */
    s += railPost(uu, 0.655, 0, RAIL * 1.18, true);
  });
  return s;
}
function sceneryNido() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var data = currentNestData();
  var style = nestStyle(data.style);
  /* El clásico usa tus colores; los de lujo, los suyos */
  var wall = style.id === "clasico" ? nestWall(data.wall) : style;
  var floor = style.id === "clasico" ? nestFloor(data.floor)
    : { id: style.id, floor: style.floor, line: style.line };
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Pared del fondo", '<defs><linearGradient id="wallN" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="' + wall.wall + '"/><stop offset="1" stop-color="' + wall.trim + '"/></linearGradient>' +
    '<linearGradient id="floorN" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="' + floor.floor + '"/><stop offset="1" stop-color="' + floor.line + '"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + n1(FT + 2) + '" fill="url(#wallN)"/>');
  /* Bloques de hielo del nido: filas de arcos suaves */
  var arcStroke = (style.id === "aurora" || style.id === "galaxia") ? "#8fd8f2" : "#ffffff";
  var arcOpacity = (style.id === "aurora" || style.id === "galaxia") ? ".18"
    : style.id === "hielo" ? ".8" : style.tier === "luxury" ? ".3" : ".55";
  for (var r = 0; r < 4; r++) {
    var by = FT * (0.16 + r * 0.22);
    s += scenePiece("Arco de la pared", '<path d="M0 ' + n1(by) + ' Q' + n1(W * 0.25) + ' ' + n1(by - FT * 0.07) + ' ' + n1(W * 0.5) + ' ' + n1(by) +
      ' Q' + n1(W * 0.75) + ' ' + n1(by + FT * 0.05) + ' ' + W + ' ' + n1(by) +
      '" fill="none" stroke="' + arcStroke + '" stroke-width="4" opacity="' + arcOpacity + '"/>');
    for (var c = 0; c < 6; c++) {
      var bx = W * ((c + (r % 2) * 0.5) / 6);
      s += scenePiece("Junta de la pared", '<path d="M' + n1(bx) + ' ' + n1(by - FT * 0.1) + ' V' + n1(by + FT * 0.1) +
        '" stroke="' + arcStroke + '" stroke-width="3.4" opacity="' + arcOpacity + '"/>');
    }
  }
  s += nestStyleWallDecor(style.id, W, DH, FT);
  /* Ventana redonda con nieve y un pino fuera */
  var wx = W * 0.5, wy = FT * 0.4, wr = Math.min(W, DH) * 0.115;
  s += scenePiece("Ventana redonda", '<circle cx="' + n1(wx + 6) + '" cy="' + n1(wy + 8) + '" r="' +
    n1(wr * 1.14) + '" fill="rgba(23,63,95,.26)"/>' +
    '<circle cx="' + n1(wx) + '" cy="' + n1(wy) + '" r="' + n1(wr * 1.14) + '" fill="#8a5a2b" stroke="' + INK + '" stroke-width="4"/>' +
    '<circle cx="' + n1(wx) + '" cy="' + n1(wy) + '" r="' + n1(wr) + '" fill="#bdeffd"/>' +
    pineAt(wx - wr * 0.38, wy + wr * 0.92, wr * 1.25, true) +
    pineAt(wx + wr * 0.42, wy + wr * 0.92, wr * 0.95, false) +
    '<ellipse cx="' + n1(wx) + '" cy="' + n1(wy + wr * 0.95) + '" rx="' + n1(wr * 0.95) + '" ry="' + n1(wr * 0.3) + '" fill="#ffffff"/>' +
    /* Sol de día; en el Nido aurora, luna creciente */
    ((style.id === "aurora" || style.id === "galaxia")
      ? '<circle cx="' + n1(wx + wr * 0.45) + '" cy="' + n1(wy - wr * 0.45) + '" r="' + n1(wr * 0.2) + '" fill="#fff3b0"/>' +
        '<circle cx="' + n1(wx + wr * 0.56) + '" cy="' + n1(wy - wr * 0.52) + '" r="' + n1(wr * 0.17) + '" fill="#bdeffd"/>'
      : '<circle cx="' + n1(wx + wr * 0.45) + '" cy="' + n1(wy - wr * 0.45) + '" r="' + n1(wr * 0.2) + '" fill="#ffd93b" stroke="#f5b921" stroke-width="3"/>') +
    '<path d="M' + n1(wx) + ' ' + n1(wy - wr) + ' V' + n1(wy + wr) + ' M' + n1(wx - wr) + ' ' + n1(wy) + ' H' + n1(wx + wr) +
    '" stroke="#8a5a2b" stroke-width="4.4"/>' +
    '<circle cx="' + n1(wx) + '" cy="' + n1(wy) + '" r="' + n1(wr) + '" fill="none" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<path d="M' + n1(wx - wr * 1.05) + ' ' + n1(wy - wr * 0.85) + ' Q' + n1(wx) + ' ' + n1(wy - wr * 1.35) + ' ' +
    n1(wx + wr * 1.05) + ' ' + n1(wy - wr * 0.85) + ' L' + n1(wx + wr * 0.9) + ' ' + n1(wy - wr * 0.68) +
    ' Q' + n1(wx) + ' ' + n1(wy - wr * 1.05) + ' ' + n1(wx - wr * 0.9) + ' ' + n1(wy - wr * 0.68) + ' Z" fill="#ffffff"/>');
  /* Guirnaldas de bienvenida (sin letrero: ya está el superior);
     en el Nido aurora ya están sus lucecitas */
  if (style.id !== "aurora" && style.tier !== "luxury") {
    s += bunting(W * 0.14, W * 0.4, DH * 0.045, DH * 0.03, Math.min(W, DH) * 0.032);
    s += bunting(W * 0.6, W * 0.79, DH * 0.045, DH * 0.03, Math.min(W, DH) * 0.032);
  }
  /* Zócalo y suelo pintable. En los palacios, sin la línea
     blanca de arriba: cruzaba bajo la segunda planta y
     molestaba a la vista. */
  s += scenePiece("Friso de la pared", '<rect x="0" y="' + n1(FT - DH * 0.055) + '" width="' + W + '" height="' + n1(DH * 0.055 + 2) + '" fill="' + wall.trim + '"/>' +
    (style.tier === "luxury" ? "" :
      '<rect x="0" y="' + n1(FT - DH * 0.055) + '" width="' + W + '" height="6" fill="#ffffff" opacity=".8"/>') +
    '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#floorN)"/>');
  if (floor.id === "hielo") {
    [0.22, 0.48, 0.76].forEach(function (fy) {
      s += scenePiece("Junta del suelo", '<path d="M0 ' + n1(FT + FH * fy) + ' H' + W + '" stroke="' + floor.line + '" stroke-width="3" opacity=".45"/>');
    });
  } else if (floor.id === "baldosas") {
    for (var tx = 1; tx < 10; tx++) {
      s += scenePiece("Tabla del suelo", '<path d="M' + n1(W * tx / 10) + ' ' + n1(FT) + ' L' + n1(W * (0.5 + (tx / 10 - 0.5) * 1.5)) + ' ' + H +
        '" stroke="' + floor.line + '" stroke-width="3" opacity=".65"/>');
    }
    [0.22, 0.48, 0.76].forEach(function (fy) {
      s += scenePiece("Junta del suelo", '<path d="M0 ' + n1(FT + FH * fy) + ' H' + W + '" stroke="' + floor.line + '" stroke-width="3" opacity=".65"/>');
    });
  } else {
    for (var pl = -6; pl <= 6; pl++) {
      s += scenePiece("Tabla del suelo", '<path d="M' + n1(W * (0.5 + pl * 0.045)) + ' ' + n1(FT) + ' L' + n1(W * (0.5 + pl * 0.13)) + ' ' + H +
        '" stroke="' + floor.line + '" stroke-width="3"/>');
    }
    [0.2, 0.45, 0.72].forEach(function (fy) {
      s += scenePiece("Junta del suelo", '<path d="M0 ' + n1(FT + FH * fy) + ' H' + W + '" stroke="' + floor.line + '" stroke-width="3" opacity=".7"/>');
    });
  }
  s += "<!--iso-->";
  s += nestStyleFloorDecor(style.id, W, H, FT);
  if (style.tier === "luxury") s += nestLuxuryDecor(style.id, W, H, FT, FH);
  /* La puerta, encima de todo y bien ajustada a la pared */
  s += nestDoorSVG(style, W, FT, DH);
  return s + "</svg>";
}

/* ---------- Tienda: interior con estanterías y catálogo ---------- */
function sceneryTienda() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Pared del fondo", '<defs><linearGradient id="wallT" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#ffe3ee"/><stop offset="1" stop-color="#ffc9da"/></linearGradient>' +
    '<linearGradient id="floorT" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#e8b07d"/><stop offset="1" stop-color="#c98d54"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + n1(FT + 2) + '" fill="url(#wallT)"/>');
  s += bunting(W * 0.14, W * 0.86, DH * 0.04, DH * 0.03, Math.min(W, DH) * 0.032);
  /* Estanterías con gorros, jerséis y cajas de colores */
  var cols = ["#e63946", "#ffd93b", "#2b84d8", "#4caf2e", "#ff5d8f", "#b388e6", "#f28c28", "#1f9aaa"];
  [0.46, 0.69, 0.92].forEach(function (fy, row) {
    var sy = FT * fy, x0 = W * 0.315, x1 = W * 0.855;
    s += scenePiece("Estantería de la tienda", '<rect x="' + n1(x0 + 5) + '" y="' + n1(sy + 10) + '" width="' +
      n1(x1 - x0) + '" height="8" rx="4" fill="rgba(120,44,80,.24)"/>' +
      '<polygon points="' + n1(x0) + "," + n1(sy) + " " + n1(x0 + 10) + "," +
      n1(sy - 7) + " " + n1(x1 + 10) + "," + n1(sy - 7) + " " + n1(x1) + "," +
      n1(sy) + '" fill="#c98d54" stroke="' + INK +
      '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<rect x="' + n1(x0) + '" y="' + n1(sy) + '" width="' + n1(x1 - x0) + '" height="9" rx="4.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3"/>');
    for (var i = 0; i < 6; i++) {
      var ix = x0 + (x1 - x0) * (0.08 + i * 0.165), c = cols[(row * 3 + i) % cols.length];
      var ih = clamp(g.chickW * 0.62, 26, 54), iw = ih * 0.82;
      s += scenePiece("Prenda de la estantería", '<ellipse cx="' + n1(ix + 3) + '" cy="' + n1(sy - 2) + '" rx="' +
        n1(iw * 0.52) + '" ry="4.5" fill="rgba(120,44,80,.26)"/>');
      if ((row + i) % 3 === 0)
        s += scenePiece("Sombrero", '<path d="M' + n1(ix - iw / 2) + ' ' + n1(sy) + ' A' + n1(iw / 2) + ' ' + n1(ih * 0.72) + ' 0 0 1 ' + n1(ix + iw / 2) + ' ' + n1(sy) + ' Z" fill="' + c + '" stroke="' + INK + '" stroke-width="3"/>' +
          '<circle cx="' + n1(ix) + '" cy="' + n1(sy - ih * 0.72) + '" r="5" fill="#ffffff" stroke="' + INK + '" stroke-width="2.4"/>');
      else if ((row + i) % 3 === 1)
        s += scenePiece("Prenda", '<rect x="' + n1(ix - iw / 2) + '" y="' + n1(sy - ih) + '" width="' + n1(iw) + '" height="' + n1(ih) + '" rx="7" fill="' + c + '" stroke="' + INK + '" stroke-width="3"/>' +
          '<path d="M' + n1(ix - iw / 2) + ' ' + n1(sy - ih * 0.62) + ' H' + n1(ix + iw / 2) + '" stroke="#ffffff" stroke-width="5"/>');
      else
        s += scenePiece("Accesorio", '<circle cx="' + n1(ix) + '" cy="' + n1(sy - ih * 0.42) + '" r="' + n1(ih * 0.42) + '" fill="' + c + '" stroke="' + INK + '" stroke-width="3"/>' +
          '<polygon points="' + starPoints(ix, sy - ih * 0.42, ih * 0.2, ih * 0.09) + '" fill="#ffffff"/>');
    }
  });
  /* Ventana redonda con nieve a la izquierda de las estanterías,
     sin pisar la puerta de salida */
  var wx = W * 0.225, wy = DH * 0.155, wr = Math.min(W, DH) * 0.072;
  s += scenePiece("Ventana redonda", '<circle cx="' + n1(wx) + '" cy="' + n1(wy) + '" r="' + n1(wr * 1.14) + '" fill="#8a5a2b" stroke="' + INK + '" stroke-width="4"/>' +
    '<circle cx="' + n1(wx) + '" cy="' + n1(wy) + '" r="' + n1(wr) + '" fill="#bdeffd"/>' +
    pineAt(wx - wr * 0.3, wy + wr * 0.9, wr * 1.2, true) +
    '<ellipse cx="' + n1(wx) + '" cy="' + n1(wy + wr * 0.92) + '" rx="' + n1(wr * 0.95) + '" ry="' + n1(wr * 0.3) + '" fill="#ffffff"/>' +
    '<path d="M' + n1(wx) + ' ' + n1(wy - wr) + ' V' + n1(wy + wr) + ' M' + n1(wx - wr) + ' ' + n1(wy) + ' H' + n1(wx + wr) + '" stroke="#8a5a2b" stroke-width="4"/>');
  /* Suelo de madera y alfombra */
  s += scenePiece("Base del suelo", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#floorT)"/>');
  for (var pl = 1; pl < 9; pl++)
    s += scenePiece("Tabla del suelo", '<path d="M' + n1(W * pl / 9) + ' ' + n1(FT) + ' L' + n1(W * (pl / 9 + (pl - 4.5) * 0.018)) + ' ' + H + '" stroke="#a06a35" stroke-width="3.2" opacity=".65"/>');
  s += "<!--iso-->";
  s += scenePiece("Alfombra", isoRug(W * 0.5, FT + FH * 0.62, W * 0.32, DFH * 0.3, "#e6396b", 'opacity=".85"') +
    isoRug(W * 0.5, FT + FH * 0.62, W * 0.25, DFH * 0.22, "#ff8fab"));
  var td = exitDoorGeom();
  s += exitDoorSVG(td.x, td.w, td.base, "#8a5a2b");
  return s + "</svg>";
}
/* ---------- Tienda de mascotas: interior con casitas y huellas ---------- */
function sceneryMascotasInt() {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
  s += scenePiece("Pared del fondo", '<defs><linearGradient id="wallM" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#d9f6f8"/><stop offset="1" stop-color="#a8e6ea"/></linearGradient>' +
    '<linearGradient id="floorM" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#e8d9b8"/><stop offset="1" stop-color="#cbb27f"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + n1(FT + 2) + '" fill="url(#wallM)"/>');
  s += bunting(W * 0.14, W * 0.86, DH * 0.04, DH * 0.03, Math.min(W, DH) * 0.032);
  /* Huellas en la pared */
  [[0.34, 0.16], [0.47, 0.26], [0.62, 0.15], [0.76, 0.27], [0.845, 0.16]].forEach(function (pt) {
    var px = W * pt[0], py = DH * pt[1] + FT * 0.18, pr = Math.min(W, DH) * 0.02;
    s += scenePiece("Huellita de la pared", '<g fill="#1f9aaa" opacity=".55"><ellipse cx="' + n1(px) + '" cy="' + n1(py) + '" rx="' + n1(pr * 1.15) + '" ry="' + n1(pr * 0.9) + '"/>' +
      '<circle cx="' + n1(px - pr * 1.25) + '" cy="' + n1(py - pr * 1.1) + '" r="' + n1(pr * 0.5) + '"/>' +
      '<circle cx="' + n1(px) + '" cy="' + n1(py - pr * 1.45) + '" r="' + n1(pr * 0.5) + '"/>' +
      '<circle cx="' + n1(px + pr * 1.25) + '" cy="' + n1(py - pr * 1.1) + '" r="' + n1(pr * 0.5) + '"/></g>');
  });
  /* Ventana redonda a la izquierda, sin pisar la puerta */
  var wx = W * 0.225, wy = DH * 0.155, wr = Math.min(W, DH) * 0.072;
  s += scenePiece("Ventana redonda", '<circle cx="' + n1(wx) + '" cy="' + n1(wy) + '" r="' + n1(wr * 1.14) + '" fill="#14707a" stroke="' + INK + '" stroke-width="4"/>' +
    '<circle cx="' + n1(wx) + '" cy="' + n1(wy) + '" r="' + n1(wr) + '" fill="#bdeffd"/>' +
    pineAt(wx - wr * 0.3, wy + wr * 0.9, wr * 1.2, true) +
    '<ellipse cx="' + n1(wx) + '" cy="' + n1(wy + wr * 0.92) + '" rx="' + n1(wr * 0.95) + '" ry="' + n1(wr * 0.3) + '" fill="#ffffff"/>' +
    '<path d="M' + n1(wx) + ' ' + n1(wy - wr) + ' V' + n1(wy + wr) + ' M' + n1(wx - wr) + ' ' + n1(wy) + ' H' + n1(wx + wr) + '" stroke="#14707a" stroke-width="4"/>');
  /* Suelo y alfombra con huella */
  s += scenePiece("Base del suelo", '<rect x="0" y="' + n1(FT) + '" width="' + W + '" height="' + n1(FH) + '" fill="url(#floorM)"/>');
  for (var pl = 1; pl < 9; pl++)
    s += scenePiece("Tabla del suelo", '<path d="M' + n1(W * pl / 9) + ' ' + n1(FT) + ' L' + n1(W * (pl / 9 + (pl - 4.5) * 0.018)) + ' ' + H + '" stroke="#a68a54" stroke-width="3.2" opacity=".6"/>');
  s += "<!--iso-->";
  s += scenePiece("Alfombra con huella", isoRug(W * 0.53, FT + FH * 0.62, W * 0.34, DFH * 0.3, "#1f9aaa", 'opacity=".8"') +
    isoRug(W * 0.53, FT + FH * 0.62, W * 0.27, DFH * 0.22, "#7fd4dc"));
  /* Casitas sobre su repisa, pegadas a la pared del fondo:
     la repisa marca su sitio y no quedan sueltas en el suelo */
  s += scenePiece("Casetas de mascotas", '<rect x="' + n1(W * 0.3 + 5) + '" y="' + n1(FT + 12) +
    '" width="' + n1(W * 0.55) + '" height="9" rx="4.5" fill="rgba(20,90,102,.28)"/>' +
    '<polygon points="' + n1(W * 0.3) + ',' + n1(FT + 2) + ' ' +
    n1(W * 0.3 + 11) + ',' + n1(FT - 6) + ' ' + n1(W * 0.85 + 11) + ',' +
    n1(FT - 6) + ' ' + n1(W * 0.85) + ',' + n1(FT + 2) +
    '" fill="#e8c99a" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<rect x="' + n1(W * 0.3) + '" y="' + n1(FT + 2) + '" width="' +
    n1(W * 0.55) + '" height="10" rx="5" fill="#b07a42" stroke="' + INK +
    '" stroke-width="3"/>');
  [0.37, 0.57, 0.78].forEach(function (fx2) {
    s += scenePiece("Banderín de las casetas", '<path d="M' + n1(W * fx2) + ' ' + n1(FT + 12) + ' l10 14 h-20 Z" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>');
  });
  var cols = ["#e63946", "#2b84d8", "#f28c28", "#4caf2e"];
  for (var i = 0; i < 4; i++) {
    var hx = W * (0.375 + i * 0.145), hw = clamp(g.chickW * 1.0, 42, 84), hh = hw * 0.92, hb = FT + 2;
    s += scenePiece("Casita de mascota", '<ellipse cx="' + n1(hx + 6) + '" cy="' + n1(hb + 6) + '" rx="' +
      n1(hw * 0.62) + '" ry="7" fill="rgba(20,90,102,.28)"/>' +
      '<polygon points="' + n1(hx + hw / 2) + "," + n1(hb - hh * 0.62) + " " +
      n1(hx + hw / 2 + 13) + "," + n1(hb - hh * 0.62 + 9) + " " +
      n1(hx + hw / 2 + 13) + "," + n1(hb + 6) + " " + n1(hx + hw / 2) + "," +
      n1(hb) + '" fill="#e0c9a0" stroke="' + INK +
      '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<polygon points="' + n1(hx) + "," + n1(hb - hh) + " " +
      n1(hx + hw * 0.58) + "," + n1(hb - hh * 0.62) + " " +
      n1(hx + hw * 0.58 + 13) + "," + n1(hb - hh * 0.62 + 9) + " " +
      n1(hx + 13) + "," + n1(hb - hh + 9) + '" fill="' + shadeHex(cols[i], 0.72) +
      '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<polygon points="' + n1(hx - hw * 0.58) + ',' + n1(hb - hh * 0.62) + ' ' + n1(hx) + ',' + n1(hb - hh) + ' ' + n1(hx + hw * 0.58) + ',' + n1(hb - hh * 0.62) + '" fill="' + cols[i] + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M' + n1(hx - hw * 0.4) + " " + n1(hb - hh * 0.66) + " L" +
      n1(hx - hw * 0.06) + " " + n1(hb - hh * 0.94) +
      '" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="' + n1(hx - hw / 2) + '" y="' + n1(hb - hh * 0.62) + '" width="' + n1(hw) + '" height="' + n1(hh * 0.62) + '" rx="7" fill="#fff3d9" stroke="' + INK + '" stroke-width="3.6"/>' +
      '<path d="M' + n1(hx - hw * 0.2) + ' ' + n1(hb) + ' V' + n1(hb - hh * 0.34) + ' A' + n1(hw * 0.2) + ' ' + n1(hw * 0.2) + ' 0 0 1 ' + n1(hx + hw * 0.2) + ' ' + n1(hb - hh * 0.34) + ' V' + n1(hb) + ' Z" fill="#6e4a22" stroke="' + INK + '" stroke-width="3.2"/>');
  }
  var md = exitDoorGeom();
  s += exitDoorSVG(md.x, md.w, md.base, "#14707a");
  return s + "</svg>";
}


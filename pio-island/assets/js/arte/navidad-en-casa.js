"use strict";
/* Pio Island · arte de Navidad en casa
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Navidad en casa (v2.18.0) ----------
   Muebles propios del catálogo de diciembre, dibujados uno a
   uno: alfombra roja y dorada, árbol, mesa para 6, belén y
   calcetín de pared. También el árbol grande de la Plaza y
   el tiovivo de la feria. */
function xmasOrnaments(pts, r) {
  var cols = ["#e63946", "#ffd93b", "#ff5d8f", "#5db2f0", "#ffb52e"], out = "";
  pts.forEach(function (pt, i) {
    out += '<circle class="twinkle" style="animation-delay:' + (i * 0.27).toFixed(2) +
      's" cx="' + pt[0] + '" cy="' + pt[1] + '" r="' + r + '" fill="' + cols[i % cols.length] +
      '" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<circle cx="' + (pt[0] - r * 0.35) + '" cy="' + (pt[1] - r * 0.35) + '" r="' +
      (r * 0.32).toFixed(1) + '" fill="#ffffff" opacity=".85"/>';
  });
  return out;
}
function furnXmasRug() {
  var stars = "";
  [[52, 40], [110, 30], [168, 40], [80, 58], [140, 58]].forEach(function (pt) {
    stars += '<polygon points="' + starPoints(pt[0], pt[1], 9, 4) +
      '" fill="#ffd93b" stroke="#b97a08" stroke-width="1.8" stroke-linejoin="round"/>';
  });
  return '<svg viewBox="0 0 220 84" aria-hidden="true">' +
    '<ellipse cx="110" cy="44" rx="104" ry="36" fill="#c2182f" stroke="#8f0f22" stroke-width="4"/>' +
    '<ellipse cx="110" cy="44" rx="92" ry="30" fill="none" stroke="#ffd93b" stroke-width="4"/>' +
    '<ellipse cx="110" cy="44" rx="78" ry="24" fill="none" stroke="#f5b921" stroke-width="2.6" stroke-dasharray="8 6"/>' +
    '<ellipse cx="110" cy="44" rx="40" ry="13" fill="#a31f30"/>' + stars +
    '<polygon points="' + starPoints(110, 44, 13, 5.8) +
    '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.2" stroke-linejoin="round"/></svg>';
}
function furnXmasTree() {
  var s = '<svg viewBox="0 0 190 260" aria-hidden="true">' + groundShadow(95, 252, 78);
  /* Maceta y tronco */
  s += '<path d="M68 252 L76 218 H114 L122 252 Z" fill="#c2182f" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<rect x="64" y="210" width="62" height="13" rx="6" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<rect x="88" y="192" width="14" height="24" rx="4" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3"/>';
  /* Tres pisos de ramas con nieve */
  s += '<polygon points="95,26 148,118 42,118" fill="#1f7a4d" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<polygon points="95,72 164,172 26,172" fill="#27855a" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<polygon points="95,118 178,220 12,220" fill="#2e9e63" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<path d="M62 92 Q95 74 128 92 L118 104 Q95 90 72 104 Z M44 146 Q95 124 146 146 L134 158 Q95 140 56 158 Z M30 196 Q95 172 160 196 L146 208 Q95 188 44 208 Z" fill="#ffffff" opacity=".92"/>';
  /* Guirnaldas doradas */
  s += '<path d="M58 104 Q95 124 132 104 M40 156 Q95 182 150 156 M24 206 Q95 236 166 206" fill="none" stroke="#ffd93b" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M58 104 Q95 124 132 104 M40 156 Q95 182 150 156" fill="none" stroke="#e63946" stroke-width="2.4" stroke-dasharray="7 9" stroke-linecap="round"/>';
  s += xmasOrnaments([[78, 84], [112, 92], [95, 66], [58, 138], [95, 148], [132, 136],
    [42, 190], [80, 200], [118, 196], [150, 186]], 7);
  /* Estrella y regalos */
  s += '<polygon points="' + starPoints(95, 20, 17, 7.6) +
    '" fill="#ffd93b" stroke="#b97a08" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="18" y="228" width="34" height="26" rx="4" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M35 228 V254 M18 241 H52" stroke="#ffd93b" stroke-width="4.4"/>' +
    '<rect x="138" y="232" width="30" height="22" rx="4" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M153 232 V254 M138 243 H168" stroke="#ffffff" stroke-width="4"/>';
  return s + "</svg>";
}
function furnBigXmasTree() {
  /* El de la Plaza: el mismo árbol, más grande y con valla y
     farolillos alrededor de la base */
  var s = '<svg viewBox="0 0 240 320" aria-hidden="true">' + groundShadow(120, 310, 104);
  s += '<ellipse cx="120" cy="304" rx="108" ry="15" fill="#ffffff" stroke="#bcd9f2" stroke-width="3.4"/>' +
    '<path d="M92 306 L100 268 H140 L148 306 Z" fill="#c2182f" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="86" y="258" width="68" height="15" rx="7" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<rect x="112" y="236" width="16" height="28" rx="4" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<polygon points="120,30 182,140 58,140" fill="#1f7a4d" stroke="' + INK + '" stroke-width="4.2" stroke-linejoin="round"/>' +
    '<polygon points="120,84 202,204 38,204" fill="#27855a" stroke="' + INK + '" stroke-width="4.2" stroke-linejoin="round"/>' +
    '<polygon points="120,140 222,268 18,268" fill="#2e9e63" stroke="' + INK + '" stroke-width="4.2" stroke-linejoin="round"/>' +
    '<path d="M80 108 Q120 88 160 108 L148 122 Q120 106 92 122 Z M58 176 Q120 150 182 176 L168 190 Q120 168 72 190 Z M38 240 Q120 212 202 240 L186 254 Q120 230 54 254 Z" fill="#ffffff" opacity=".92"/>' +
    '<path d="M72 124 Q120 148 168 124 M50 188 Q120 218 190 188 M30 252 Q120 286 210 252" fill="none" stroke="#ffd93b" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M72 124 Q120 148 168 124 M50 188 Q120 218 190 188" fill="none" stroke="#e63946" stroke-width="2.8" stroke-dasharray="8 10" stroke-linecap="round"/>';
  s += xmasOrnaments([[98, 100], [142, 108], [120, 76], [70, 164], [120, 176], [170, 162],
    [50, 228], [96, 240], [144, 236], [190, 222], [120, 214]], 8.5);
  s += '<polygon points="' + starPoints(120, 24, 21, 9.4) +
    '" fill="#ffd93b" stroke="#b97a08" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<rect x="24" y="280" width="38" height="28" rx="4" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M43 280 V308 M24 294 H62" stroke="#ffd93b" stroke-width="5"/>' +
    '<rect x="178" y="284" width="34" height="24" rx="4" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M195 284 V308 M178 296 H212" stroke="#ffffff" stroke-width="4.4"/>' +
    '<rect x="152" y="292" width="26" height="18" rx="4" fill="#7ed957" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M165 292 V310" stroke="#e63946" stroke-width="4.4"/>';
  return s + "</svg>";
}
function furnXmasTable() {
  var s = '<svg viewBox="0 0 320 190" aria-hidden="true">' + groundShadow(160, 182, 146);
  /* Sillas del fondo: tres, las de los lados separadas del
     mantel para que se vea al pollito sentado en su silla */
  [4, 136, 268].forEach(function (x, i) {
    var cols = ["#c2182f", "#1f7a4d", "#c2182f"];
    s += '<rect x="' + x + '" y="30" width="48" height="58" rx="14" fill="' + cols[i] +
      '" stroke="' + INK + '" stroke-width="3.6"/>' +
      '<rect x="' + (x + 8) + '" y="40" width="32" height="38" rx="10" fill="#ffffff" opacity=".28"/>' +
      '<polygon points="' + starPoints(x + 24, 24, 10, 4.5) +
      '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.2" stroke-linejoin="round"/>';
  });
  /* Patas y mantel */
  s += '<path d="M70 116 L62 176 M250 116 L258 176" stroke="#6e4a22" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M52 96 Q160 78 268 96 L260 134 Q160 150 60 134 Z" fill="#c2182f" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M60 128 Q160 144 260 128 L258 136 Q160 152 62 136 Z" fill="#ffd93b"/>' +
    '<ellipse cx="160" cy="94" rx="108" ry="23" fill="#fff8e6" stroke="' + INK + '" stroke-width="4"/>' +
    '<ellipse cx="160" cy="92" rx="96" ry="18" fill="#ffffff"/>';
  /* Seis servicios: tres al fondo y tres delante */
  [[66, 84], [160, 80], [254, 84], [66, 106], [160, 110], [254, 106]].forEach(function (pt) {
    s += '<ellipse cx="' + pt[0] + '" cy="' + pt[1] + '" rx="21" ry="8" fill="#bcd9f2" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<ellipse cx="' + pt[0] + '" cy="' + pt[1] + '" rx="13" ry="5" fill="#ffffff"/>' +
      '<circle cx="' + pt[0] + '" cy="' + (pt[1] - 1) + '" r="3.4" fill="#e63946"/>';
  });
  /* Centro: velas, acebo y pavo de mentira */
  s += '<path d="M118 96 Q160 82 202 96 Q160 106 118 96 Z" fill="#2e8b57"/>' +
    '<circle cx="132" cy="92" r="4.6" fill="#e63946"/><circle cx="188" cy="92" r="4.6" fill="#e63946"/>' +
    '<circle cx="160" cy="88" r="4.6" fill="#e63946"/>' +
    '<ellipse cx="160" cy="86" rx="30" ry="13" fill="#d98e4a" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<ellipse cx="160" cy="81" rx="20" ry="9" fill="#e8a65c"/>' +
    '<path d="M138 78 Q128 66 134 60 M182 78 Q192 66 186 60" fill="none" stroke="#fff3d6" stroke-width="7" stroke-linecap="round"/>' +
    '<rect x="104" y="66" width="9" height="24" rx="3" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<rect x="207" y="66" width="9" height="24" rx="3" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<path class="flame" d="M108.5 52 Q114 60 108.5 66 Q103 60 108.5 52 Z" fill="#ffb52e"/>' +
    '<path class="flame" style="animation-delay:.25s" d="M211.5 52 Q217 60 211.5 66 Q206 60 211.5 52 Z" fill="#ffb52e"/>';
  /* Sillas de delante: tres respaldos, separados del mantel */
  [4, 136, 268].forEach(function (x, i) {
    var cols = ["#1f7a4d", "#c2182f", "#1f7a4d"];
    s += '<rect x="' + x + '" y="146" width="48" height="42" rx="14" fill="' + cols[i] +
      '" stroke="' + INK + '" stroke-width="3.6"/>' +
      '<rect x="' + (x + 8) + '" y="155" width="32" height="24" rx="9" fill="#ffffff" opacity=".28"/>';
  });
  return s + "</svg>";
}
function furnBelen() {
  var s = '<svg viewBox="0 0 240 190" aria-hidden="true">' + groundShadow(120, 182, 104);
  /* Portal con tejado de paja y estrella */
  s += '<rect x="34" y="66" width="172" height="112" rx="8" fill="#8a5a2b" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="48" y="80" width="144" height="98" fill="#5d3c17"/>' +
    '<polygon points="18,74 120,16 222,74 204,88 120,36 36,88" fill="#d9a441" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M52 66 L120 28 L188 66 M70 58 L120 32 L170 58" fill="none" stroke="#b97a08" stroke-width="3.4"/>' +
    '<polygon points="' + starPoints(120, 14, 15, 6.6) +
    '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M120 30 V52" stroke="#ffd93b" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="120" cy="96" r="34" fill="#ffe9a8" opacity=".55"/>';
  /* Figuritas: dos pollitos mayores y el pequeño en el pesebre */
  function figure(cx, body, head) {
    return '<ellipse cx="' + cx + '" cy="140" rx="17" ry="24" fill="' + body +
      '" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<circle cx="' + cx + '" cy="108" r="13" fill="' + head + '" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<circle cx="' + (cx - 4.5) + '" cy="106" r="2.2" fill="' + INK + '"/>' +
      '<circle cx="' + (cx + 4.5) + '" cy="106" r="2.2" fill="' + INK + '"/>' +
      '<path d="M' + (cx - 4) + ' 112 Q' + cx + ' 110 ' + (cx + 4) + ' 112 Q' + cx + ' 117 ' + (cx - 4) + ' 112 Z" fill="#f59e0b"/>';
  }
  s += figure(82, "#2b84d8", "#ffd93b") + figure(158, "#ff8fab", "#fff1c9") +
    '<path d="M82 96 Q82 82 96 84 L94 96 Q88 90 82 96 Z" fill="#ffffff"/>' +
    /* Pesebre con paja y pollito pequeño */
    '<path d="M98 158 H142 L134 176 H106 Z" fill="#b07a42" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M100 156 Q120 144 140 156 L136 162 Q120 152 104 162 Z" fill="#ffd93b"/>' +
    '<ellipse cx="120" cy="146" rx="13" ry="11" fill="#fff1c9" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="115.5" cy="143" r="2" fill="' + INK + '"/><circle cx="124.5" cy="143" r="2" fill="' + INK + '"/>' +
    '<path d="M116 148 Q120 146.4 124 148 Q122.6 151.6 120 152 Q117.4 151.6 116 148 Z" fill="#f59e0b"/>' +
    '<path d="M112 134 Q116 126 120 132 Q124 126 128 134" fill="none" stroke="#f2d492" stroke-width="3.6" stroke-linecap="round"/>' +
    /* Ovejita y farolillo */
    '<ellipse cx="196" cy="162" rx="20" ry="14" fill="#ffffff" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<circle cx="182" cy="152" r="9" fill="#ffffff" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="179" cy="151" r="1.9" fill="' + INK + '"/>' +
    '<path d="M188 174 V182 M206 174 V182" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
    '<rect x="38" y="146" width="16" height="22" rx="4" fill="#274b63" stroke="' + INK + '" stroke-width="3"/>' +
    '<rect x="42" y="151" width="8" height="12" rx="2" fill="#ffd93b"/>' +
    '<path d="M46 146 Q46 138 52 138" fill="none" stroke="' + INK + '" stroke-width="3"/>';
  return s + "</svg>";
}
function furnStocking() {
  return '<svg viewBox="0 0 130 180" aria-hidden="true">' +
    '<path d="M65 6 V22" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="65" cy="8" r="6" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M38 34 H92 V104 Q92 118 104 126 Q122 138 114 156 Q106 174 82 168 L52 160 Q36 155 36 138 V118 Q36 108 38 100 Z" fill="#c2182f" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="32" y="24" width="66" height="26" rx="12" fill="#ffffff" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<path d="M40 84 Q65 74 90 84 L90 98 Q65 88 40 98 Z" fill="#1f7a4d"/>' +
    '<polygon points="' + starPoints(65, 118, 13, 5.8) +
    '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<circle cx="52" cy="140" r="4" fill="#ffffff"/><circle cx="84" cy="146" r="4" fill="#ffffff"/>' +
    /* Regalos asomando por arriba */
    '<rect x="44" y="8" width="20" height="20" rx="3" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M54 8 V28" stroke="#ffd93b" stroke-width="3.6"/>' +
    '<circle cx="82" cy="16" r="9" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M76 11 Q82 6 88 11" fill="none" stroke="#ffffff" stroke-width="3"/></svg>';
}
function furnCarousel() {
  var s = '<svg viewBox="0 0 320 300" aria-hidden="true">' + groundShadow(160, 290, 146);
  /* Plataforma */
  s += '<ellipse cx="160" cy="278" rx="148" ry="20" fill="#c2182f" stroke="' + INK + '" stroke-width="4"/>' +
    '<ellipse cx="160" cy="272" rx="148" ry="20" fill="#e63946" stroke="' + INK + '" stroke-width="4"/>' +
    '<ellipse cx="160" cy="270" rx="118" ry="14" fill="#ffd93b"/>';
  /* Poste central con espejos */
  s += '<rect x="146" y="92" width="28" height="182" rx="10" fill="#7d54b8" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="153" y="104" width="14" height="52" rx="7" fill="#bdeffd" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<rect x="153" y="166" width="14" height="52" rx="7" fill="#ffd9e4" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<circle cx="160" cy="236" r="10" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>';
  /* Caballitos en sus barras (botan con CSS) */
  function horse(cx, cy, body, mane, delay) {
    return '<g class="carousel-horse" data-cx="' + cx + '" data-cy="' + cy +
      '" style="animation-delay:' + delay + 's">' +
      '<path d="M' + cx + ' 96 V' + (cy + 34) + '" stroke="#f5b921" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="' + cx + '" cy="' + cy + '" rx="34" ry="20" fill="' + body + '" stroke="' + INK + '" stroke-width="3.6"/>' +
      '<path d="M' + (cx + 24) + ' ' + (cy - 10) + ' Q' + (cx + 44) + ' ' + (cy - 34) + ' ' + (cx + 34) + ' ' + (cy - 44) +
      ' Q' + (cx + 52) + ' ' + (cy - 40) + ' ' + (cx + 50) + ' ' + (cy - 26) +
      ' Q' + (cx + 40) + ' ' + (cy - 16) + ' ' + (cx + 30) + ' ' + (cy - 2) + ' Z" fill="' + body + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M' + (cx + 28) + ' ' + (cy - 42) + ' Q' + (cx + 16) + ' ' + (cy - 24) + ' ' + (cx + 22) + ' ' + (cy - 6) +
      ' Q' + (cx + 30) + ' ' + (cy - 20) + ' ' + (cx + 34) + ' ' + (cy - 34) + ' Z" fill="' + mane + '"/>' +
      '<circle cx="' + (cx + 40) + '" cy="' + (cy - 32) + '" r="3" fill="' + INK + '"/>' +
      '<path d="M' + (cx - 32) + ' ' + (cy - 8) + ' Q' + (cx - 50) + ' ' + (cy + 6) + ' ' + (cx - 42) + ' ' + (cy + 24) +
      ' Q' + (cx - 32) + ' ' + (cy + 10) + ' ' + (cx - 26) + ' ' + (cy + 2) + ' Z" fill="' + mane + '"/>' +
      '<path d="M' + (cx - 20) + ' ' + (cy + 16) + ' L' + (cx - 30) + ' ' + (cy + 40) +
      ' M' + (cx + 18) + ' ' + (cy + 16) + ' L' + (cx + 30) + ' ' + (cy + 38) +
      '" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M' + (cx - 20) + ' ' + (cy + 16) + ' L' + (cx - 30) + ' ' + (cy + 40) +
      ' M' + (cx + 18) + ' ' + (cy + 16) + ' L' + (cx + 30) + ' ' + (cy + 38) +
      '" stroke="' + body + '" stroke-width="4.6" stroke-linecap="round"/>' +
      '<rect x="' + (cx - 16) + '" y="' + (cy - 24) + '" width="34" height="18" rx="8" fill="' + mane +
      '" stroke="' + INK + '" stroke-width="3.2"/></g>';
  }
  /* Cuatro caballitos en un corro cerrado (centro 160,205,
     radios 78×13): ni con la cabeza ni con la cola se salen
     de la plataforma ni del techo. Giran siempre (JS). */
  s += horse(82, 205, "#ffffff", "#e63946", 0) +
    horse(238, 205, "#ffe3ba", "#2b84d8", 0.45) +
    horse(160, 192, "#ffd9e4", "#7d54b8", 0.9) +
    horse(160, 218, "#d9f2e2", "#f28c28", 1.35);
  /* Techo a rayas con cenefa de bombillas */
  s += '<path d="M160 18 L306 104 Q160 132 14 104 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="4.4" stroke-linejoin="round"/>';
  [0, 1, 2, 3, 4, 5].forEach(function (i) {
    var x0 = 30 + i * 43;
    s += '<path d="M160 22 L' + (x0 + 21) + ' ' + (104 - Math.abs(i - 2.5) * 4) +
      ' L' + (x0 + 43) + ' ' + (100 - Math.abs(i - 2.5) * 5) + ' Q160 40 160 22 Z" fill="#e63946" opacity=".92"/>';
  });
  s += '<path d="M14 104 Q160 132 306 104 L300 122 Q160 150 20 122 Z" fill="#c2182f" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>';
  for (var b = 0; b < 11; b++) {
    var bx = 34 + b * 25.2, by = 116 + Math.sin(b / 10 * Math.PI) * 12;
    var cols = ["#ffd93b", "#ff5d8f", "#5db2f0", "#7ed957"];
    s += '<circle class="twinkle" style="animation-delay:' + (b * 0.19).toFixed(2) +
      's" cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="6" fill="' + cols[b % 4] +
      '" stroke="' + INK + '" stroke-width="2.4"/>';
  }
  s += '<path d="M160 18 V4" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
    '<polygon points="160,2 186,9 160,17" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<circle cx="160" cy="20" r="9" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.2"/>';
  return s + "</svg>";
}
function furnBell() {
  var s = '<svg viewBox="0 0 120 170" aria-hidden="true">' + groundShadow(60, 162, 42);
  s += '<rect x="14" y="150" width="92" height="12" rx="6" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<rect x="22" y="34" width="11" height="120" rx="5" fill="#a06a35" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<rect x="87" y="34" width="11" height="120" rx="5" fill="#a06a35" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<polygon points="6,38 60,6 114,38" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<path d="M24 26 Q60 10 96 26 L88 34 Q60 20 32 34 Z" fill="#ffffff"/>' +
    '<rect x="28" y="38" width="64" height="10" rx="5" fill="#6e4a22" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M60 48 v10" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M60 58 q20 4 22 30 l4 22 q1 8 -8 8 H42 q-9 0 -8 -8 l4 -22 q2 -26 22 -30 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<path d="M46 68 q-6 18 -4 38" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M76 70 q8 16 8 40 l-10 2 q2 -24 -4 -40 Z" fill="rgba(180,120,10,.35)"/>' +
    '<rect x="36" y="112" width="48" height="9" rx="4.5" fill="#f5b921" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="60" cy="128" r="8" fill="#b97a08" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="57" cy="125" r="2.6" fill="#ffe9a8"/></svg>';
  return s;
}

var CUSTOM_FURN_SVG = {
  furnXmasRug: furnXmasRug, furnXmasTree: furnXmasTree,
  furnXmasTable: furnXmasTable, furnBelen: furnBelen,
  furnStocking: furnStocking
};

var FURNITURE = [
  { u: 0.19, v: 0.36, w: 0.14, svg: furnBush },
  { u: 0.5, v: 0.53, w: 0.3, svg: furnBigXmasTree }, /* un poco más abajo: no tapa el reloj de la torre */
  { u: 0.81, v: 0.34, w: 0.115, svg: furnSnowman },
  { u: 0.28, v: 0.68, w: 0.19, svg: furnBench },
  { u: 0.69, v: 0.7, w: 0.19, svg: furnBench },
  { u: 0.065, v: 0.54, w: 0.06, svg: furnLamp },
  { u: 0.935, v: 0.54, w: 0.06, svg: furnLamp },
  { u: 0.315, v: 0.14, w: 0.115, h: 2.0, svg: furnPine },
  { u: 0.685, v: 0.14, w: 0.115, h: 2.0, svg: furnPine },
  { u: 0.605, v: 0.22, w: 0.085, svg: furnBell }
];
var FURNITURE_CAFE = [
  { u: 0.76, v: 0.2, w: 0.44, svg: furnCounter },
  { u: 0.4, v: 0.48, w: 0.21, svg: furnTable },
  { u: 0.66, v: 0.68, w: 0.22, svg: furnTable },
  { u: 0.88, v: 0.54, w: 0.205, svg: furnTable },
  { u: 0.78, v: 0.8, w: 0.14, svg: furnMemorySign, cls: "game-sign" },
  { u: 0.22, v: 0.66, w: 0.29, svg: furnSofa },
  { u: 0.245, v: 0.36, w: 0.085, svg: furnPlant },
  { u: 0.955, v: 0.36, w: 0.085, svg: furnPlant }
];
var FURNITURE_PARQUE = [
  { u: 0.08, v: 0.18, w: 0.13, svg: furnPine },
  { u: 0.34, v: 0.14, w: 0.115, svg: furnPine },
  { u: 0.95, v: 0.16, w: 0.13, svg: furnPine },
  { u: 0.8, v: 0.3, w: 0.32, svg: furnSwing },
  { u: 0.63, v: 0.32, w: 0.12, svg: furnSnowman },
  { u: 0.7, v: 0.62, w: 0.2, svg: furnBench },
  { u: 0.88, v: 0.74, w: 0.2, svg: furnBench },
  { u: 0.38, v: 0.42, w: 0.06, svg: furnLamp },
  { u: 0.45, v: 0.6, w: 0.085, svg: furnReeds },
  { u: 0.07, v: 0.56, w: 0.085, svg: furnReeds },
  { u: 0.43, v: 0.63, w: 0.115, svg: furnSignpost("PESCA", "#1b6ac9", true, "🎣"), cls: "game-sign" },
  { u: 0.7, v: 0.88, w: 0.125, svg: furnSignpost("VUELA", "#c2187a", true, "🎪"), cls: "game-sign" },
  { u: 0.55, v: 0.92, w: 0.13, svg: furnBush },
  { u: 0.95, v: 0.92, w: 0.13, svg: furnBush }
];
var FURNITURE_PISTA = [
  { u: 0.055, v: 0.3, w: 0.06, svg: furnLamp },
  { u: 0.945, v: 0.3, w: 0.06, svg: furnLamp },
  { u: 0.13, v: 0.16, w: 0.1, svg: furnPine },
  { u: 0.87, v: 0.16, w: 0.1, svg: furnPine },
  { u: 0.9, v: 0.8, w: 0.1, svg: furnSnowman },
  { u: 0.9, v: 0.45, w: 0.085, svg: furnSignpost("PATINA", "#1b6ac9", false, "⛸️") },
  { u: 0.14, v: 0.36, w: 0.12, svg: furnSignpost("CARRERA", "#e07b1f", true, "🏁"), cls: "game-sign" }
];
var FURNITURE_TIENDAS = [
  { u: 0.215, v: 0.42, w: 0.17, svg: furnFlowerBox },
  { u: 0.5, v: 0.44, w: 0.17, svg: furnFlowerBox },
  { u: 0.785, v: 0.46, w: 0.17, svg: furnFlowerBox },
  { u: 0.32, v: 0.76, w: 0.18, svg: furnBench },
  { u: 0.68, v: 0.76, w: 0.18, svg: furnBench },
  { u: 0.045, v: 0.58, w: 0.055, svg: furnLamp },
  { u: 0.955, v: 0.58, w: 0.055, svg: furnLamp },
  { u: 0.293, v: 0.14, w: 0.1, h: 2.0, svg: furnPine },
  { u: 0.707, v: 0.14, w: 0.1, h: 2.0, svg: furnPine }
];
var FURNITURE_DISCO = [
  { u: 0.5, v: 0.27, w: 0.165, svg: furnDanceSign, cls: "game-sign" },
  { u: 0.15, v: 0.64, w: 0.24, svg: furnSofa },
  { u: 0.85, v: 0.64, w: 0.24, svg: furnSofa },
  { u: 0.045, v: 0.4, w: 0.07, svg: furnLampTable },
  { u: 0.955, v: 0.4, w: 0.07, svg: furnLampTable },
  { u: 0.07, v: 0.88, w: 0.09, svg: furnPlant },
  { u: 0.93, v: 0.88, w: 0.09, svg: furnPlant }
];
var FURNITURE_FARO = [
  { u: 0.72, v: 0.6, w: 0.16, svg: furnTelescope },
  { u: 0.46, v: 0.84, w: 0.19, svg: furnBench },
  { u: 0.92, v: 0.5, w: 0.055, svg: furnLamp },
  { u: 0.16, v: 0.95, w: 0.13, svg: furnCrate },
  { u: 0.3, v: 0.55, w: 0.11, svg: furnRock },
  { u: 0.86, v: 0.8, w: 0.12, svg: furnSignpost("SALTOS", "#6d4fa1", true, "🚀"), cls: "game-sign" },
  { u: 0.95, v: 0.94, w: 0.11, svg: furnBush }
];
var FURNITURE_MONTANA = [
  { u: 0.84, v: 0.82, w: 0.13, svg: furnSignpost("DESCENDE", "#2b84d8", true, "🏔️"), cls: "game-sign" },
  { u: 0.13, v: 0.68, w: 0.11, svg: furnSnowman },
  { u: 0.32, v: 0.88, w: 0.18, svg: furnLogSeat },
  { u: 0.95, v: 0.42, w: 0.055, svg: furnLamp },
  { u: 0.42, v: 0.34, w: 0.1, svg: furnPine },
  { u: 0.08, v: 0.92, w: 0.13, svg: furnRock }
];
var FURNITURE_GRANJA = [
  { u: 0.74, v: 0.94, w: 0.215, svg: furnCornPatch, cls: "game-sign" },
  { u: 0.55, v: 0.48, w: 0.13, svg: furnScarecrow },
  { u: 0.16, v: 0.74, w: 0.15, svg: furnHayBale },
  { u: 0.34, v: 0.88, w: 0.14, svg: furnCrate },
  { u: 0.94, v: 0.5, w: 0.055, svg: furnLamp },
  { u: 0.05, v: 0.5, w: 0.055, svg: furnLamp }
];
var FURNITURE_BOSQUE = [
  { u: 0.15, v: 0.84, w: 0.145, svg: furnSignpost("ESCONDITE", "#1f6e4a", true, "🌲"), cls: "game-sign" },
  { u: 0.5, v: 0.72, w: 0.22, svg: furnCampfire },
  { u: 0.84, v: 0.54, w: 0.26, svg: furnTent },
  { u: 0.82, v: 0.92, w: 0.18, svg: furnLogSeat },
  { u: 0.3, v: 0.5, w: 0.13, svg: furnBush },
  { u: 0.06, v: 0.44, w: 0.055, svg: furnLamp }
];
var FURNITURE_FARO_INT = [
  { u: 0.68, v: 0.62, w: 0.16, svg: furnTelescope },
  { u: 0.45, v: 0.86, w: 0.2, svg: furnBench },
  { u: 0.93, v: 0.55, w: 0.085, svg: furnPlant },
  { u: 0.25, v: 0.9, w: 0.13, svg: furnCrate },
  { u: 0.88, v: 0.35, w: 0.17, svg: furnShelf }
];
var FURNITURE_BIBLIOTECA = [
  { u: 0.33, v: 0.8, w: 0.25, svg: furnSofa },
  { u: 0.56, v: 0.9, w: 0.15, svg: furnPuff },
  { u: 0.68, v: 0.76, w: 0.145, svg: furnBookStand, cls: "game-sign" },
  { u: 0.135, v: 0.74, w: 0.07, svg: furnLampTable },
  { u: 0.065, v: 0.92, w: 0.075, svg: furnPlant },
  { u: 0.93, v: 0.94, w: 0.08, svg: furnPlant }
];
/* La entrada ↑ TIOVIVO (arriba a la derecha, sobre el camino)
   queda despejada: el pino derecho baja a la esquina delantera,
   la farola derecha se pega al borde junto al camino sin llegar
   al cartel y la caja se va a la esquina izquierda. El cartel
   COCHE baja un poco para no tapar el letrero de la pista. */
var FURNITURE_CIRCUITO = [
  { u: 0.5, v: 0.46, w: 0.125, svg: furnSignpost("COCHE", "#e63946", true, "🏎️"), cls: "game-sign" },
  { u: 0.79, v: 0.88, w: 0.16, svg: furnTyres },
  { u: 0.3, v: 0.64, w: 0.08, svg: furnCone },
  { u: 0.7, v: 0.64, w: 0.08, svg: furnCone },
  { u: 0.06, v: 0.46, w: 0.055, svg: furnLamp },
  { u: 0.97, v: 0.46, w: 0.055, h: 1.9, svg: furnLamp },
  { u: 0.08, v: 0.18, w: 0.11, svg: furnPine },
  { u: 0.96, v: 0.94, w: 0.068, h: 2.1, svg: furnPine },
  { u: 0.07, v: 0.86, w: 0.12, svg: furnCrate }
];
var FURNITURE_TIENDA = [
  { u: 0.5, v: 0.74, w: 0.16, svg: furnCatalogStand("CATÁLOGO", "#b01e4b", "🛍️"), cls: "game-sign" },
  { u: 0.9, v: 0.5, w: 0.085, svg: furnPlant },
  { u: 0.82, v: 0.88, w: 0.22, svg: furnClothesRack },
  { u: 0.16, v: 0.9, w: 0.13, svg: furnPuff }
];
var FURNITURE_MASCOTAS_INT = [
  { u: 0.38, v: 0.74, w: 0.16, svg: furnCatalogStand("MASCOTAS", "#14707a", "🐾"), cls: "game-sign" },
  { u: 0.68, v: 0.74, w: 0.16, svg: furnCatalogStand("ACCESORIOS", "#7d54b8", "🎀"), cls: "game-sign" },
  { u: 0.92, v: 0.55, w: 0.085, svg: furnPlant },
  { u: 0.14, v: 0.9, w: 0.13, svg: furnPuff }
];
var FURNITURE_TIOVIVO = [
  { u: 0.4, v: 0.46, w: 0.52, svg: furnCarousel, cls: "carousel-furn" },
  { u: 0.13, v: 0.84, w: 0.18, svg: furnBench },
  { u: 0.05, v: 0.52, w: 0.055, svg: furnLamp },
  { u: 0.4, v: 0.93, w: 0.12, svg: furnSignpost("TIOVIVO", "#c2182f", true, "🎠"), cls: "game-sign" }
];
/* Tronco caído para sentarse junto a la fogata o en la
   Montaña: un banco de parque ahí no pegaba nada */
function furnLogSeat() {
  var s = '<svg viewBox="0 0 190 96" aria-hidden="true">' + groundShadow(95, 88, 78);
  s += '<path d="M22 82 L30 44 Q95 30 160 44 L168 82 Q95 94 22 82 Z" fill="#8a5a2b" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<ellipse cx="95" cy="42" rx="66" ry="13" fill="#c99a5b" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<ellipse cx="95" cy="42" rx="42" ry="7.5" fill="none" stroke="#a06a35" stroke-width="3"/>' +
    '<ellipse cx="95" cy="42" rx="18" ry="3.6" fill="none" stroke="#a06a35" stroke-width="2.6"/>' +
    '<path d="M38 62 Q95 74 152 62 M46 76 Q95 85 144 76" fill="none" stroke="rgba(84,55,15,.55)" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M52 34 Q70 24 92 28 Q74 38 56 40 Z M104 27 Q128 23 142 33 Q124 40 108 36 Z" fill="#ffffff" opacity=".92"/>' +
    '<circle cx="160" cy="34" r="6" fill="#57b86e" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="30" cy="38" r="5" fill="#3cb371" stroke="' + INK + '" stroke-width="2.4"/></svg>';
  return s;
}
/* Tumbona de playa: en la arena se toma el sol, no se pone
   un banco de parque */
function furnDeckchair() {
  var s = '<svg viewBox="0 0 190 140" aria-hidden="true">' + groundShadow(95, 132, 80);
  s += '<path d="M34 128 L74 58 M156 128 L104 72 M48 104 H150 M62 84 L138 96" fill="none" stroke="#8a5a2b" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M52 96 L96 26 Q102 16 114 20 L128 26 Q136 30 132 42 L104 100 Q100 110 88 108 L60 104 Q48 102 52 96 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M70 82 L106 28 M88 94 L120 40" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity=".9"/>' +
    '<path d="M52 96 Q96 112 146 100 L152 114 Q100 128 58 110 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<circle cx="162" cy="116" r="15" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M150 106 Q162 116 174 106 M150 126 Q162 116 174 126" fill="none" stroke="#ffffff" stroke-width="3.4"/></svg>';
  return s;
}
function furnUmbrella() {
  var s = '<svg viewBox="0 0 170 170" aria-hidden="true">' + groundShadow(85, 162, 62);
  s += '<path d="M85 162 L92 66" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M8 74 A78 58 0 0 1 162 74 Q140 60 118 74 Q96 60 74 74 Q52 60 30 74 Q18 64 8 74 Z" fill="#ff5d8f" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M48 40 A78 58 0 0 1 85 18 L85 74 Q70 62 52 72 Q44 54 48 40 Z" fill="#ffffff" opacity=".85"/>' +
    '<path d="M122 40 A78 58 0 0 0 85 18 L85 74 Q100 62 118 72 Q126 54 122 40 Z" fill="#ffffff" opacity=".85"/>' +
    '<circle cx="85" cy="14" r="7" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/></svg>';
  return s;
}
function furnSandcastle() {
  var s = '<svg viewBox="0 0 180 150" aria-hidden="true">' + groundShadow(90, 142, 74);
  s += '<path d="M28 142 L40 84 H140 L152 142 Z" fill="#f0d29a" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="66" y="38" width="48" height="58" rx="7" fill="#f4e3bc" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="62" y="28" width="14" height="16" rx="4" fill="#f4e3bc" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<rect x="104" y="28" width="14" height="16" rx="4" fill="#f4e3bc" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M78 142 V112 A12 12 0 0 1 102 112 V142 Z" fill="#b07a42" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<path d="M90 38 V14" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
    '<polygon points="90,12 116,19 90,27" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<text x="48" y="126" font-size="22">🐚</text><text x="118" y="130" font-size="20">⭐</text></svg>';
  return s;
}
function furnPalm() {
  var s = '<svg viewBox="0 0 170 210" aria-hidden="true">' + groundShadow(85, 202, 52);
  s += '<path d="M78 202 Q84 130 96 74" fill="none" stroke="#a06a35" stroke-width="15" stroke-linecap="round"/>' +
    '<path d="M80 170 Q88 168 94 172 M84 132 Q92 130 98 134 M90 98 Q97 96 102 100" fill="none" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/>' +
    '<g fill="#2e9e57" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round">' +
    '<path d="M96 74 Q52 34 12 52 Q48 74 92 84 Z"/><path d="M96 74 Q84 26 46 12 Q66 54 92 80 Z"/>' +
    '<path d="M96 74 Q104 24 140 8 Q132 52 102 80 Z"/><path d="M96 74 Q142 40 166 62 Q128 82 100 84 Z"/>' +
    '<path d="M96 74 Q128 62 152 86 Q118 92 98 84 Z"/></g>' +
    '<circle cx="88" cy="82" r="10" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<circle cx="106" cy="84" r="9" fill="#a06a35" stroke="' + INK + '" stroke-width="3.2"/></svg>';
  return s;
}
/* Playa repartida: palmera junto al chiringuito, sombrilla y
   tumbona a la izquierda, castillo cerca de la orilla y el
   caminito al Muelle libre. Sin farola: en la arena no pinta
   nada. */
var FURNITURE_PLAYA = [
  { u: 0.27, v: 0.7, w: 0.2, svg: furnUmbrella },
  { u: 0.64, v: 0.7, w: 0.17, svg: furnSandcastle },
  { u: 0.48, v: 0.42, w: 0.13, svg: furnPalm },
  { u: 0.11, v: 0.74, w: 0.18, svg: furnDeckchair }
];
var FURNITURE_MUELLE = [
  { u: 0.18, v: 0.92, w: 0.14, svg: furnCrate },
  { u: 0.84, v: 0.92, w: 0.18, svg: furnBench },
  { u: 0.88, v: 0.66, w: 0.055, svg: furnLamp }
];

var FURNITURE_BY_ZONE = { plaza: FURNITURE, tiendas: FURNITURE_TIENDAS, cafe: FURNITURE_CAFE, parque: FURNITURE_PARQUE, pista: FURNITURE_PISTA, disco: FURNITURE_DISCO, faro: FURNITURE_FARO, faroInt: FURNITURE_FARO_INT, montana: FURNITURE_MONTANA, granja: FURNITURE_GRANJA, bosque: FURNITURE_BOSQUE, biblioteca: FURNITURE_BIBLIOTECA, circuito: FURNITURE_CIRCUITO, tienda: FURNITURE_TIENDA, mascotasInt: FURNITURE_MASCOTAS_INT, tiovivo: FURNITURE_TIOVIVO, playa: FURNITURE_PLAYA, muelle: FURNITURE_MUELLE, refugio: FURNITURE_REFUGIO, agencia: FURNITURE_AGENCIA, jardin: [], nido: [] };
var ROOM_SCENERY = { tiovivo: sceneryTiovivo, plaza: sceneryPlaza, tiendas: sceneryTiendas, cafe: sceneryCafe, parque: sceneryParque, pista: sceneryPista, disco: sceneryDisco, faro: sceneryFaro, faroInt: sceneryFaroInterior, montana: sceneryMontana, granja: sceneryGranja, bosque: sceneryBosque, biblioteca: sceneryBiblioteca, circuito: sceneryCircuito, tienda: sceneryTienda, mascotasInt: sceneryMascotasInt, playa: sceneryPlaya, muelle: sceneryMuelle, refugio: sceneryRefugio, agencia: sceneryAgencia, jardin: sceneryJardin, nido: sceneryNido };


/* Escala de muebles en alturas de pollito (v2.15.0): cada
   mueble mide lo mismo respecto a tu pollito en navegador y
   en móvil, y crece con la profundidad igual que los
   pollitos (0,72 al fondo → 1,18 delante). Antes el ancho era
   una fracción de la sala y un sofá era gigante en escritorio
   y normal en móvil. seat: sitios para sentarse encima
   (dx en anchos de pollito, lift en alturas de pollito). */
var FURN_FIT = {
  furnStall: { h: 2.2 }, furnPetHouse: { h: 1.85 }, furnFountain: { h: 1.95 },
  furnSnowman: { h: 1.4 }, furnLamp: { h: 2.35 }, furnPine: { h: 2.9 }, furnBell: { h: 1.9 }, furnUmbrella: { h: 1.85 }, furnSandcastle: { h: 1.15 }, furnPalm: { h: 2.6 },
  furnCounter: { h: 2.0 }, furnPlant: { h: 1.22 }, furnSwing: { h: 2.1,
    seat: { spots: [{ dx: -0.55, dy: 0, lift: 0.48 }, { dx: 0.55, dy: 0, lift: 0.48 }] } },
  furnSignpost: { h: 1.42 }, furnCornPatch: { h: 1.9 }, furnMemorySign: { h: 1.45 },
  furnDanceSign: { h: 1.3 }, furnReeds: { h: 1.05 }, furnBush: { h: 0.8 },
  furnRug: { w: 3.6 }, furnBowl: { h: 0.42 }, furnLampTable: { h: 1.65 },
  furnPoster: { w: 2.1 }, furnShelf: { h: 2.05 }, furnFireplace: { h: 2.1 },
  furnCampfire: { h: 1.2 }, furnTent: { h: 1.95 }, furnHayBale: { h: 1.1 },
  furnScarecrow: { h: 2.0 }, furnTelescope: { h: 1.65 }, furnRock: { h: 1.0 },
  furnCrate: { h: 1.1 }, furnBookStand: { h: 1.55 }, furnCatalogStand: { h: 1.55 }, furnClothesRack: { h: 1.6 }, furnFlowerBox: { h: 0.72 }, furnTyres: { h: 0.95 },
  furnCone: { h: 0.78 },
  furnXmasRug: { w: 3.8 }, furnXmasTree: { h: 2.5 },
  furnBigXmasTree: { h: 3.3 }, furnCarousel: { h: 3.45 },
  furnBelen: { h: 1.75 }, furnStocking: { w: 1.15 },
  furnXmasTable: { h: 1.7, seat: { spots: [
    { dx: -1.18, dy: -0.035, lift: 0.42 }, { dx: 0, dy: -0.04, lift: 0.42 },
    { dx: 1.18, dy: -0.035, lift: 0.42 }, { dx: -1.18, dy: 0.045, lift: 0.4 },
    { dx: 0, dy: 0.05, lift: 0.4 }, { dx: 1.18, dy: 0.045, lift: 0.4 }] } },
  furnBench: { h: 0.95, seat: { spots: [{ dx: -0.42, dy: -0.012, lift: 0.34 }, { dx: 0.42, dy: -0.012, lift: 0.34 }] } },
  furnLogSeat: { h: 0.62, seat: { spots: [{ dx: -0.42, dy: -0.012, lift: 0.3 }, { dx: 0.42, dy: -0.012, lift: 0.3 }] } },
  furnDeckchair: { h: 0.95, seat: { spots: [{ dx: -0.08, dy: -0.01, lift: 0.32 }] } },
  furnSofa: { h: 1.34, seat: { spots: [{ dx: -0.5, dy: -0.012, lift: 0.42 }, { dx: 0.5, dy: -0.012, lift: 0.42 }] } },
  furnTable: { h: 1.62, seat: { spots: [
    { dx: -0.8, dy: -0.03, lift: 0.4 }, { dx: 0.8, dy: -0.03, lift: 0.4 },
    { dx: 0, dy: 0.042, lift: 0.36 }] } },
  furnPuff: { h: 0.74, seat: { spots: [{ dx: 0, dy: -0.008, lift: 0.4 }] } },
  furnVitrinaA: { h: 3.3 }, furnVitrinaB: { h: 3.3 },
  furnScenePathStone: { w: 3.6 }, furnScenePathWood: { w: 3.6 },
  furnScenePathSnow: { w: 3.6 }, furnSceneCarpet: { w: 3.5 },
  furnScenePathFlowers: { w: 3.6 }, furnSceneBridge: { w: 3.4 },
  furnSceneHouse: { h: 2.65 }, furnSceneShop: { h: 2.65 },
  furnSceneBarn: { h: 2.65 }, furnSceneTower: { h: 3.0 },
  furnSceneGreenhouse: { h: 2.5 }, furnSceneCastle: { h: 2.9 },
  furnSceneArch: { h: 2.3 }, furnSceneFence: { w: 3.2 },
  furnSceneHedge: { w: 2.8 }, furnSceneStatue: { h: 2.0 },
  furnSceneBarrel: { h: 1.05 }, furnSceneWheelbarrow: { w: 2.5 },
  furnSceneBuntingPoles: { w: 3.4 }, furnScenePlanter: { h: 1.25 },
  furnBed: { h: 1.22, seat: { spots: [{ dx: -0.45, dy: -0.01, lift: 0.44 }, { dx: 0.45, dy: -0.01, lift: 0.44 }] } }
};
function furnSpecName(f, item) {
  if (f && f.svg && f.svg.name) return f.svg.name;
  var src = item && item.svg ? String(item.svg) : "";
  var m = /furn[A-Za-z]+/.exec(src);
  return m ? m[0] : "";
}
function furnitureSize(f, v, html, item) {
  var name = furnSpecName(f, item);
  var spec = FURN_FIT[name] || {};
  if (f && f.h) spec = { h: f.h, seat: spec.seat };
  var m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(html || "");
  var vw = m ? Number(m[1]) : 100, vh = m ? Number(m[2]) : 100;
  var depth = 0.72 + 0.46 * clamp(v, 0, 1);
  var chickH = roomGeom.chickW * 136 / 120;
  var width;
  if (spec.h) width = chickH * spec.h * (vw / vh) * depth;
  else if (spec.w) width = roomGeom.chickW * spec.w * depth;
  else width = ((f && f.w) || (item && item.w) || 0.15) * roomGeom.base;
  return { name: name, spec: spec, width: width, height: width * vh / vw,
    vw: vw, vh: vh, depth: depth };
}
function furnitureWidthFor(name, v, vw, vh) {
  return furnitureSize({ svg: { name: name } }, v,
    '<svg viewBox="0 0 ' + vw + ' ' + vh + '">').width;
}
function clearFurniture() {
  document.querySelectorAll("#actors .furniture").forEach(function (el) { el.remove(); });
}
/* Centro X de un mueble limitado al borde del suelo a su
   profundidad: ni farolas ni plantas de los extremos quedan
   sobre el exterior del límite jugable. */
function clampFloorX(x, v, width) {
  var g = roomGeom, t = isoOf(g);
  var half = Math.min(width * 0.46, floorWidthAt(v, g) / 2 - 2);
  return clamp(x, t.cx - floorWidthAt(v, g) / 2 + half,
    t.cx + floorWidthAt(v, g) / 2 - half);
}
function buildFurniture(zoneId) {
  clearFurniture();
  if (zoneId === "nido") {
    /* Tu decoración, o la del anfitrión si estás de visita. Los
       muebles no bloquean el paso: se camina entre ellos sin
       frustración, y en modo decorar se tocan para moverlos. */
    currentNestData().placed.forEach(function (pl, idx) {
      var item = nestItem(pl.id);
      if (!item) return;
      if (sceneHidden(zoneId, "nest:" + idx + ":" + item.id)) return;
      var el = document.createElement("div");
      el.className = "furniture nest-item" + (item.wall ? " wall-item" : item.flat ? " flat-item" : "") + (decorateMode && idx === decorateSel && !nestHostId ? " selected" : "");
      el.dataset.idx = String(idx);
      el.dataset.item = item.id;
      el.dataset.sceneFurn = "nest:" + idx + ":" + item.id;
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = volumeSVG(item.svg(), 1.25);
      if (item.tint) el.style.filter = item.tint;
      var p = nestItemPoint(item, pl);
      var nw = furnitureSize(null, pl.v, el.innerHTML, item).width;
      if (!item.wall) p.x = clampFloorX(p.x, pl.v, nw);
      el.style.width = nw + "px";
      el.style.zIndex = item.wall ? "7" : item.flat ? "6" : String(9 + Math.round(isoDepth(pl.u, pl.v) * 100));
      el.dataset.sceneBaseX = p.x;
      el.dataset.sceneBaseY = p.y;
      el.dataset.sceneAnchor = item.wall ? "center" : "bottom";
      if (sceneSelectionIs("transform:" + el.dataset.sceneFurn, zoneId))
        el.classList.add("scene-selected");
      applySceneFurnitureEl(el, zoneId);
      actorsEl.appendChild(el);
    });
    return;
  }
  if (zoneId === "jardin") {
    var gdata = currentGardenData();
    var nowG = Date.now();
    GARDEN_PLOT_UV.forEach(function (uv, i) {
      if (sceneHidden(zoneId, "garden-plot:" + i)) return;
      var el = document.createElement("div");
      el.className = "furniture garden-plot-el";
      el.setAttribute("aria-hidden", "true");
      var plStage = gardenStage(gdata.plots[i], nowG);
      var needsWater = !!(gdata.plots[i] && !gdata.plots[i].wateredAt);
      el.innerHTML = volumeSVG(furnGardenPlot(plStage, needsWater), 0.85);
      var plotBtn = $("#plotBtn" + i);
      if (plotBtn) plotBtn.setAttribute("aria-label", "Bancal " + (i + 1) + ": " +
        (nestHostId ? "mirar" : plStage === 0 ? "plantar maíz con un clic"
          : needsWater ? "regar con un clic"
          : plStage === 3 ? "cosechar la mazorca con un clic" : "creciendo"));
      var p = roomPoint(uv.u, uv.v);
      var pw = roomGeom.chickW * 2.1 * (0.72 + 0.46 * uv.v);
      p.x = clampFloorX(p.x, uv.v, pw);
      el.style.width = pw + "px";
      el.style.zIndex = String(9 + Math.round(isoDepth(uv.u, uv.v) * 100));
      el.dataset.sceneFurn = "garden-plot:" + i;
      el.dataset.sceneBaseX = p.x;
      el.dataset.sceneBaseY = p.y;
      el.dataset.sceneAnchor = "bottom";
      if (sceneSelectionIs("transform:" + el.dataset.sceneFurn, zoneId))
        el.classList.add("scene-selected");
      applySceneFurnitureEl(el, zoneId);
      actorsEl.appendChild(el);
    });
    gdata.placed.forEach(function (id) {
      if (!gardenItem(id)) return;
      if (sceneHidden(zoneId, "garden:" + id)) return;
      var pos = gardenPosOf(id, gdata);
      var el2 = document.createElement("div");
      el2.className = "furniture garden-item-el" +
        (gardenDecorate && gardenSel === id && !nestHostId ? " selected" : "");
      el2.dataset.gardenItem = id;
      el2.setAttribute("aria-hidden", "true");
      el2.innerHTML = volumeSVG('<svg viewBox="0 0 120 96" aria-hidden="true">' +
        gardenItemSVG(id, 60, 88, 62) + "</svg>", 0.85);
      var p2 = roomPoint(pos.u, pos.v);
      var iw = roomGeom.chickW * 1.55 * (0.72 + 0.46 * pos.v);
      p2.x = clampFloorX(p2.x, pos.v, iw);
      el2.style.width = iw + "px";
      el2.style.zIndex = String(9 + Math.round(isoDepth(pos.u, pos.v) * 100));
      el2.dataset.sceneFurn = "garden:" + id;
      el2.dataset.sceneBaseX = p2.x;
      el2.dataset.sceneBaseY = p2.y;
      el2.dataset.sceneAnchor = "bottom";
      if (sceneSelectionIs("transform:" + el2.dataset.sceneFurn, zoneId))
        el2.classList.add("scene-selected");
      applySceneFurnitureEl(el2, zoneId);
      actorsEl.appendChild(el2);
    });
    return;
  }
  var indoorVol = { cafe: 1, disco: 1, biblioteca: 1, tienda: 1,
    mascotasInt: 1, faroInt: 1, refugio: 1, agencia: 1 }[zoneId] ? 1.25 : 0.85;
  (FURNITURE_BY_ZONE[zoneId] || FURNITURE).forEach(function (f, idx) {
    if (sceneHidden(zoneId, sceneFurnitureKey(idx, f))) return;
    if (!f._html || f.dynamic) f._html = volumeSVG(f.svg(), indoorVol);
    var el = document.createElement("div");
    el.className = "furniture" + (f.cls ? " " + f.cls : "") +
      (f.flat ? " flat-item" : "");
    el.dataset.furn = (f.svg && f.svg.name) || "";
    el.dataset.u = f.u; el.dataset.v = f.v;
    el.dataset.sceneFurn = sceneFurnitureKey(idx, f);
    el.innerHTML = f._html;
    var p = roomPoint(f.u, f.v);
    var fw2 = furnitureSize(f, f.v, f._html).width;
    p.x = clampFloorX(p.x, f.v, fw2);
    el.style.width = fw2 + "px";
    /* Las alfombras van planas en el suelo, bajo el pollito */
    el.style.zIndex = f.flat ? "6" :
      String(9 + Math.round(isoDepth(f.u, f.v) * 100));
    el.dataset.sceneBaseX = p.x;
    el.dataset.sceneBaseY = p.y;
    el.dataset.sceneAnchor = "bottom";
    if (sceneSelectionIs("transform:" + el.dataset.sceneFurn, zoneId))
      el.classList.add("scene-selected");
    applySceneFurnitureEl(el, zoneId);
    actorsEl.appendChild(el);
  });
}
function positionRoomButtons(zoneId) {
  /* Botón invisible justo sobre la tablilla de un cartel-mueble:
     u/v es su base, w su ancho en fracción de la sala y board la
     tablilla dentro de su viewBox. A los minijuegos solo se entra
     tocando su cartel: tocar el escenario solo hace caminar. */
  function placeBoard(btn, u, v, fitName, viewW, viewH, bx, by, bw, bh) {
    var signW = furnitureWidthFor(fitName, v, viewW, viewH), signH = signW * viewH / viewW;
    var sp = roomPoint(u, v);
    sp.x = clampFloorX(sp.x, v, signW);
    btn.style.clipPath = "none";
    btn.style.left = (sp.x - signW / 2 + signW * bx / viewW) + "px";
    btn.style.top = (sp.y - signH + signH * by / viewH) + "px";
    btn.style.width = (signW * bw / viewW) + "px";
    btn.style.height = (signH * bh / viewH) + "px";
  }
  /* Botón invisible solo sobre la fachada del edificio (tejado,
     letrero, ventanas y puerta), con un mordisco donde un objeto
     delantero (puesto, casita, mesa, muñeco) lo tapa: tocar ese
     objeto no abre nada, solo hace caminar al pollito. */
  function placeBuilding(btn, x0f, x1f, front) {
    var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT, DFH = DH - FT;
    var x0 = W * x0f, x1 = W * x1f, y0 = (g.dh || H) * 0.195, y1 = FT + 10;
    var pts = [[x0, y0], [x1, y0], [x1, y1]];
    if (front) {
      var fw = furnitureWidthFor(front.fit, front.v, front.vw, front.vh), fh = fw * front.vh / front.vw;
      var fp = roomPoint(front.u, front.v);
      var bx0 = Math.max(x0, fp.x - fw / 2), bx1 = Math.min(x1, fp.x + fw / 2);
      var by0 = Math.max(y0, fp.y - fh);
      if (bx1 - bx0 > 8 && by0 < y1 - 4)
        pts = [[x0, y0], [x1, y0], [x1, y1], [bx1, y1], [bx1, by0],
               [bx0, by0], [bx0, y1]];
    }
    pts.push([x0, y1]);
    btn.style.left = "0"; btn.style.top = "0";
    btn.style.width = "100%"; btn.style.height = "100%";
    btn.style.clipPath = "polygon(" + pts.map(function (pt) {
      return (pt[0] / W * 100).toFixed(2) + "% " +
        (pt[1] / H * 100).toFixed(2) + "%";
    }).join(",") + ")";
  }
  /* Botón invisible sobre una puerta de salida dibujada con
     exitDoorSVG en x píxeles (incluye su letrero SALIR). */
  function placeDoor(btn, xPx, wPx) {
    var g = roomGeom, base = g.floorTop + 8;
    var top = base - g.chickW * 136 / 120 * 2.25 - clamp(g.chickW * 0.26, 10.5, 18) * 1.8;
    btn.style.clipPath = "none";
    btn.style.left = (xPx - 6) + "px";
    btn.style.top = top + "px";
    btn.style.width = ((wPx || Math.max(g.w * 0.105, 54)) + 14) + "px";
    btn.style.height = (base - top) + "px";
  }
  /* Botón invisible solo sobre la puerta de un edificio de la
     plaza (con su letrero ENTRA), no sobre toda la fachada */
  function placeBuildingDoor(btn, centerFrac) {
    var g = roomGeom, W = g.w, H = g.h, FT = g.floorTop, FH = H - FT;
    var doorW = Math.min(W * 0.3 * 0.3, g.chickW * 0.82);
    var base = FT + 6;
    var doorH = Math.min(base - (g.dh || H) * 0.27 - clamp(g.chickW * 0.31, 13, 27) * 1.8, g.chickW * 136 / 120 * 1.52);
    var top = base - doorH - clamp(g.chickW * 0.26, 10.5, 18) * 1.6;
    btn.style.clipPath = "none";
    btn.style.left = (W * centerFrac - doorW / 2 - 14) + "px";
    btn.style.top = top + "px";
    btn.style.width = (doorW + 28) + "px";
    btn.style.height = (base - top + 12) + "px";
  }
  if (zoneId === "tiendas") {
    /* Cada edificio se entra tocándolo a él, no el macetero
       de flores que tiene delante */
    placeBuilding($("#stallBtn"), 0.14, 0.375,
      { u: 0.215, v: 0.42, fit: "furnFlowerBox", vw: 150, vh: 90 });
    placeBuilding($("#petStallBtn"), 0.3825, 0.6175,
      { u: 0.5, v: 0.44, fit: "furnFlowerBox", vw: 150, vh: 90 });
    /* A la Cafetería solo se entra por su puerta: tocar el
       resto del edificio solo hace caminar */
    placeBuildingDoor($("#cafeBtn"), 0.7425);
  } else if (zoneId === "plaza") {
    /* Los edificios de la Biblioteca (izquierda) y la
       Discoteca (derecha) se entran tocándolos */
    placeBuilding($("#bibliotecaBtn"), 0.13, 0.375,
      { u: 0.19, v: 0.36, fit: "furnBush", vw: 135, vh: 85 });
    placeBuilding($("#discoBtn"), 0.61, 0.855,
      { u: 0.81, v: 0.34, fit: "furnSnowman", vw: 120, vh: 160 });
  } else if (zoneId === "biblioteca") {
    /* La puerta de la izquierda sale a la Plaza y el atril
       de cuentos abre el libro de historietas */
    var g3 = roomGeom;
    var door = $("#bibliotecaDoorBtn");
    var bd = exitDoorGeom();
    door.style.clipPath = "none";
    door.style.left = (bd.x - 6) + "px";
    door.style.top = ((g3.dh || g3.h) * 0.13) + "px";
    door.style.width = (bd.w + 14) + "px";
    door.style.height = (g3.floorTop + 10 - (g3.dh || g3.h) * 0.13) + "px";
    placeBoard($("#bookStandBtn"), 0.68, 0.76, "furnBookStand", 170, 150, 22, 2, 126, 104);
  } else if (zoneId === "pista") {
    /* El cartel CARRERA junto a la pista de hielo */
    placeBoard($("#raceSignBtn"), 0.14, 0.36, "furnSignpost", 120, 92, 4, 2, 112, 44);
  } else if (zoneId === "cafe") {
    /* El caballete MEMORIA junto a las mesas abre la memoria */
    placeBoard($("#memorySignBtn"), 0.78, 0.8, "furnMemorySign", 150, 126, 6, 2, 138, 78);
    /* La pizarra del menú y el mostrador abren el menú para pedir */
    var gc = roomGeom;
    var mw2 = clamp(gc.w * 0.34, 124, 300), mh2 = clamp(gc.chickW * 136 / 120 * 1.42, 70, 132);
    var mx2 = backSpan(gc).r - 8 - mw2;
    var cp = roomPoint(0.76, 0.2);
    var cw2 = furnitureWidthFor("furnCounter", 0.2, 320, 200);
    var ch2 = cw2 * 200 / 320;
    /* Dos botones justos: la pizarra y el mostrador. Nada más:
       tocar el suelo, las mesas o el sofá sigue siendo caminar
       o sentarse, nunca abrir el menú sin querer. */
    var menuBtn = $("#cafeMenuBtn");
    menuBtn.style.clipPath = "none";
    menuBtn.style.left = mx2 + "px";
    menuBtn.style.top = ((gc.dh || gc.h) * 0.115) + "px";
    menuBtn.style.width = mw2 + "px";
    menuBtn.style.height = mh2 + "px";
    var counterBtn = $("#cafeCounterBtn");
    counterBtn.style.clipPath = "none";
    counterBtn.style.left = (cp.x - cw2 / 2) + "px";
    counterBtn.style.top = (cp.y - ch2) + "px";
    counterBtn.style.width = cw2 + "px";
    counterBtn.style.height = ch2 + "px";
    /* La puerta de la izquierda, donde estaba la chimenea */
    var cdg = cafeDoorGeom();
    placeDoor($("#cafeDoorBtn"), cdg.x, cdg.w);
  } else if (zoneId === "tiovivo") {
    /* Tocar el tiovivo (o su cartel) te sube a dar una vuelta */
    placeBoard($("#carouselSignBtn"), 0.4, 0.93, "furnSignpost", 120, 92, 4, 2, 112, 44);
    var cotBtn = $("#cottonBtn"), cg = roomGeom;
    /* Exactamente el puesto de la derecha: del borde del toldo
       al mostrador, sin zona muerta debajo */
    var cotX = cg.w * 0.645, cotW = cg.w * 0.215;
    var cotTop = (cg.dh || cg.h) * 0.225;
    var cotBase = cg.floorTop + 6;
    cotBtn.style.clipPath = "none";
    cotBtn.style.left = (cotX - cotW * 0.07) + "px";
    cotBtn.style.top = cotTop + "px";
    cotBtn.style.width = (cotW * 1.14) + "px";
    cotBtn.style.height = (cotBase - cotTop) + "px";
    var carW = furnitureWidthFor("furnCarousel", 0.46, 320, 300);
    var carH = carW * 300 / 320, carP = roomPoint(0.4, 0.46);
    var carBtn = $("#carouselBtn");
    carBtn.style.clipPath = "none";
    carBtn.style.left = (carP.x - carW / 2) + "px";
    carBtn.style.top = (carP.y - carH) + "px";
    carBtn.style.width = carW + "px";
    carBtn.style.height = carH + "px";
  } else if (zoneId === "parque") {
    /* Solo los carteles abren sus juegos: PESCA junto al
       estanque y MASCOTAS junto al camino, bien visible */
    placeBoard($("#pondSignBtn"), 0.43, 0.63, "furnSignpost", 120, 92, 4, 2, 112, 44);
    placeBoard($("#petRaceSignBtn"), 0.7, 0.88, "furnSignpost", 120, 92, 4, 2, 112, 44);
  } else if (zoneId === "granja") {
    /* Solo la tablilla MAÍZ del maizal abre Atrapa el maíz */
    placeBoard($("#catchSignBtn"), 0.74, 0.94, "furnCornPatch", 240, 180, 72, 6, 96, 44);
  } else if (zoneId === "disco") {
    /* El neón BAILE de la pared abre el Concurso de baile */
    placeBoard($("#danceSignBtn"), 0.5, 0.27, "furnDanceSign", 170, 96, 2, 4, 166, 88);
    var dgd = exitDoorGeom();
    placeDoor($("#discoDoorBtn"), dgd.x, dgd.w);
  } else if (zoneId === "tienda") {
    /* El catálogo se hojea tocando su atril dentro de la sala */
    placeBoard($("#shopCatalogBtn"), 0.5, 0.74, "furnCatalogStand", 170, 150, 10, 2, 150, 106);
    var dgt = exitDoorGeom();
    placeDoor($("#tiendaDoorBtn"), dgt.x, dgt.w);
  } else if (zoneId === "mascotasInt") {
    placeBoard($("#petCatalogBtn"), 0.38, 0.74, "furnCatalogStand", 170, 150, 10, 2, 150, 106);
    placeBoard($("#petAccCatalogBtn"), 0.68, 0.74, "furnCatalogStand", 170, 150, 10, 2, 150, 106);
    var dgm = exitDoorGeom();
    placeDoor($("#mascotasDoorBtn"), dgm.x, dgm.w);
  } else if (zoneId === "montana") {
    /* El cartel TRINEO junto a la pista de bajada y la
       puerta del Refugio, a la izquierda */
    placeBoard($("#sledSignBtn"), 0.84, 0.82, "furnSignpost", 120, 92, 4, 2, 112, 44);
    placeBuildingDoor($("#refugioBtn"), 0.255);
  } else if (zoneId === "refugio") {
    var dgr = exitDoorGeom();
    placeDoor($("#refugioDoorBtn"), dgr.x, dgr.w);
    /* Exactamente la estantería (y su libro dorado) */
    var bk2 = refugioBookGeom(), secBtn = $("#secretBtn");
    secBtn.style.clipPath = "none";
    secBtn.style.left = (bk2.x - 6) + "px";
    secBtn.style.top = bk2.top + "px";
    secBtn.style.width = (bk2.w + 19) + "px";
    secBtn.style.height = (bk2.base - bk2.top + 6) + "px";
  } else if (zoneId === "jardin") {
    var jdg = jardinDoorGeom(), jBtn = $("#gardenDoorBtn");
    jBtn.style.clipPath = "none";
    jBtn.style.left = (jdg.x - 10) + "px";
    jBtn.style.top = (jdg.top - clamp(roomGeom.chickW * 0.26, 10.5, 18) * 1.9) + "px";
    jBtn.style.width = (jdg.w + 20) + "px";
    jBtn.style.height = (jdg.base + 10 - (jdg.top - clamp(roomGeom.chickW * 0.26, 10.5, 18) * 1.9)) + "px";
    GARDEN_PLOT_UV.forEach(function (uv, i) {
      var btn = $("#plotBtn" + i);
      var pp = roomPoint(uv.u, uv.v);
      var pw2 = roomGeom.chickW * 2.1 * (0.72 + 0.46 * uv.v);
      pp.x = clampFloorX(pp.x, uv.v, pw2);
      btn.style.clipPath = "none";
      btn.style.left = (pp.x - pw2 / 2) + "px";
      btn.style.top = (pp.y - pw2 * 96 / 140) + "px";
      btn.style.width = pw2 + "px";
      btn.style.height = (pw2 * 96 / 140) + "px";
    });
  } else if (zoneId === "agencia") {
    var dga = exitDoorGeom();
    placeDoor($("#agenciaDoorBtn"), dga.x, dga.w);
    /* La mesa de misiones y las pantallas del fondo */
    var ga = roomGeom;
    var tw = furnitureWidthFor("furnMissionTable", 0.82, 320, 200);
    var th = tw * 200 / 320, tp = roomPoint(0.5, 0.82);
    var mtBtn = $("#missionTableBtn");
    mtBtn.style.clipPath = "none";
    mtBtn.style.left = (tp.x - tw / 2) + "px";
    mtBtn.style.top = (tp.y - th) + "px";
    mtBtn.style.width = tw + "px";
    mtBtn.style.height = th + "px";
    var mp2 = agenciaMapGeom(), scrBtn = $("#screensBtn");
    scrBtn.style.clipPath = "none";
    scrBtn.style.left = (mp2.x - 10) + "px";
    scrBtn.style.top = (mp2.y - 10) + "px";
    scrBtn.style.width = (mp2.w + 20) + "px";
    scrBtn.style.height = (mp2.h + 20) + "px";
    /* Y sobre cada vitrina de premios, tal como se dibuja */
    [[$("#vitrinaBtnA"), "furnVitrinaA", 0.135],
     [$("#vitrinaBtnB"), "furnVitrinaB", 0.865]].forEach(function (cfg) {
      var vw2 = furnitureWidthFor(cfg[1], 0.84, 170, 330);
      var vh2 = vw2 * 330 / 170, vp = roomPoint(cfg[2], 0.84);
      vp.x = clampFloorX(vp.x, 0.84, vw2);
      cfg[0].style.clipPath = "none";
      cfg[0].style.left = (vp.x - vw2 / 2) + "px";
      cfg[0].style.top = (vp.y - vh2) + "px";
      cfg[0].style.width = vw2 + "px";
      cfg[0].style.height = vh2 + "px";
    });
  } else if (zoneId === "bosque") {
    /* El cartel ESCONDITE junto a la fogata */
    placeBoard($("#hideSignBtn"), 0.15, 0.84, "furnSignpost", 120, 92, 4, 2, 112, 44);
  } else if (zoneId === "nido") {
    /* Exactamente la puerta y su letrero SALIR, como se dibujan */
    var gn = roomGeom, ndw = Math.max(52, gn.w * 0.105);
    var ncx = backSpan(gn).r - ndw / 2 - 14, nfs = clamp(ndw * 0.21, 10.5, 15);
    var nSignW = Math.max(ndw * 1.24, nfs * 7.8);
    var nSignCx = clamp(ncx, backSpan(gn).l + nSignW / 2 + 3,
      backSpan(gn).r - nSignW / 2 - 3);
    var nLeft = Math.min(ncx - ndw / 2 - 12, nSignCx - nSignW / 2);
    var nRight = Math.max(ncx + ndw / 2 + 12, nSignCx + nSignW / 2);
    var nTop = gn.floorTop - Math.min(gn.floorTop * 0.74, gn.chickW * 136 / 120 * 2.45) - nfs * 2.15;
    var ndb = $("#nestDoorBtn");
    ndb.style.clipPath = "none";
    ndb.style.left = nLeft + "px";
    ndb.style.top = nTop + "px";
    ndb.style.width = (nRight - nLeft) + "px";
    ndb.style.height = (gn.floorTop + 9 - nTop) + "px";
    positionLuxuryButtons();
  } else if (zoneId === "muelle") {
    var gb = roomGeom, boatBtn = $("#boatBtn");
    boatBtn.style.clipPath = "none";
    boatBtn.style.left = (gb.w * 0.3) + "px";
    boatBtn.style.top = ((gb.dh || gb.h) * 0.14) + "px";
    boatBtn.style.width = (gb.w * 0.42) + "px";
    boatBtn.style.height = (gb.floorTop + 10 - (gb.dh || gb.h) * 0.14) + "px";
  } else if (zoneId === "circuito") {
    placeBoard($("#carSignBtn"), 0.5, 0.46, "furnSignpost", 120, 92, 4, 2, 112, 44);
  } else if (zoneId === "faro" || zoneId === "faroInt") {
    if (zoneId === "faro")
      placeBoard($("#skySignBtn"), 0.86, 0.8, "furnSignpost", 120, 92, 4, 2, 112, 44);
    /* Solo la puerta de la torre entra/sale: tocar la terraza,
       el telescopio o el mirador solo hace caminar */
    var g2 = roomGeom, W2 = g2.w, H2 = g2.h, FT2 = g2.floorTop, FH2 = H2 - FT2;
    var btn = $("#faroDoorBtn"), bx, by, bw, bh;
    if (zoneId === "faro") {
      var lw = clamp(g2.chickW * 1.85, 74, 158);
      var lx = backSpan(g2).l + lw / 2 + 4;
      var lBase = FT2 + 8;
      bw = Math.max(56, lw * 0.42); bh = Math.max(68, (g2.dh || H2) * 0.16);
      bx = lx - bw / 2; by = lBase - bh;
    } else {
      var fd = exitDoorGeom();
      bx = fd.x - 6; by = Math.max((g2.dh || H2) * 0.2, FT2 + 8 - g2.chickW * 136 / 120 * 2.5);
      bw = fd.w + 14; bh = FT2 + 8 - by;
    }
    btn.style.clipPath = "none";
    btn.style.left = bx + "px"; btn.style.top = by + "px";
    btn.style.width = bw + "px"; btn.style.height = bh + "px";
  }
  /* Y cada zona tocable, sobre su objeto tal como se dibuja
     tras el editor: movido, girado, escalado o eliminado */
  if (typeof syncSceneInteractButtons === "function")
    syncSceneInteractButtons(zoneId);
}

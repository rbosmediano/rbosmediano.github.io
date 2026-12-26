"use strict";
/* Pio Island · arte SVG de muebles con profundidad
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Muebles cartoon (profundidad con los pollitos) ---------- */
/* Alfombra posada en el plano isométrico: sesgada en la
   diagonal del suelo, con sombra de contacto debajo y filo
   de luz en el borde trasero, como el resto de la sala */
function isoRug(cx, cy, rx, ry, fill, extra) {
  var tr = ' transform="translate(' + n1(cx) + " " + n1(cy) +
    ') skewX(-4) translate(' + n1(-cx) + " " + n1(-cy) + ')"';
  return '<ellipse cx="' + n1(cx + rx * 0.03) + '" cy="' + n1(cy + ry * 0.16) +
    '" rx="' + n1(rx) + '" ry="' + n1(ry) + '"' + tr +
    ' fill="rgba(23,63,95,.22)"/>' +
    '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx) +
    '" ry="' + n1(ry) + '"' + tr + ' fill="' + fill + '"' +
    (extra ? " " + extra : "") + "/>" +
    '<ellipse cx="' + n1(cx - rx * 0.18) + '" cy="' + n1(cy - ry * 0.34) +
    '" rx="' + n1(rx * 0.62) + '" ry="' + n1(ry * 0.5) + '"' + tr +
    ' fill="rgba(255,255,255,.13)"/>';
}
function isoRugRing(cx, cy, rx, ry, stroke, dash) {
  return '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx) +
    '" ry="' + n1(ry) + '" transform="translate(' + n1(cx) + " " + n1(cy) +
    ') skewX(-4) translate(' + n1(-cx) + " " + n1(-cy) +
    ')" fill="none" stroke="' + stroke + '" stroke-width="3.4"' +
    (dash ? ' stroke-dasharray="10 8"' : "") + "/>";
}
function groundShadow(cx, cy, rx) {
  return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + Math.round(rx * 0.16) + '" fill="rgba(23,63,95,.2)"/>';
}
function furnStall() {
  var s = '<svg viewBox="0 0 210 185" aria-hidden="true">' + groundShadow(105, 178, 88);
  s += '<rect x="24" y="98" width="162" height="76" rx="10" fill="#b07a42" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M24 122 H186 M24 148 H186 M66 98 V174 M105 98 V174 M144 98 V174" stroke="#96683a" stroke-width="3.4"/>' +
    '<rect x="14" y="88" width="182" height="16" rx="8" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.6"/>' +
    /* Mercancía: gorra, lazo y bufanda sobre el mostrador */
    '<path d="M38 88 A17 13 0 0 1 72 88 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.2"/><ellipse cx="55" cy="89" rx="20" ry="5" fill="#155aab" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<ellipse cx="96" cy="80" rx="13" ry="8" transform="rotate(-22 96 80)" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3"/>' +
    '<ellipse cx="122" cy="80" rx="13" ry="8" transform="rotate(22 122 80)" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="109" cy="81" r="5.5" fill="#e6396b" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<rect x="140" y="74" width="42" height="13" rx="6.5" fill="#e63946" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M150 74 v13 M161 74 v13 M172 74 v13" stroke="#ffd93b" stroke-width="3.6"/>' +
    /* Postes y toldo a rayas con nieve */
    '<rect x="28" y="34" width="10" height="62" rx="4" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3"/>' +
    '<rect x="172" y="34" width="10" height="62" rx="4" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M8 44 L34 10 H176 L202 44 Q188 56 174 44 Q160 56 146 44 Q132 56 118 44 Q104 56 90 44 Q76 56 62 44 Q48 56 34 44 Q20 56 8 44 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>';
  [0, 1, 2, 3].forEach(function (i) {
    var x0 = 34 + i * 35.5;
    s += '<path d="M' + n1(x0) + ' 10 H' + n1(x0 + 17.75) + ' L' + n1(x0 + 24) + ' 48 Q' + n1(x0 + 14) + ' 56 ' + n1(x0 + 4) + ' 48 Z" fill="#e6396b"/>';
  });
  s += '<path d="M30 14 Q105 2 180 14 L172 24 Q105 13 38 24 Z" fill="#ffffff"/>' +
    /* Letrero colgante */
    '<path d="M78 52 V64 M132 52 V64" stroke="' + INK + '" stroke-width="3"/>' +
    '<rect x="58" y="64" width="94" height="30" rx="15" fill="#e6396b" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<text x="105" y="86" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="19" fill="#ffffff">TIENDA</text>';
  return s + "</svg>";
}
function furnPetHouse() {
  var s = '<svg viewBox="0 0 190 170" aria-hidden="true">' + groundShadow(95, 162, 78);
  s += '<rect x="30" y="66" width="130" height="92" rx="10" fill="#4fc3cf" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M30 96 H160 M30 126 H160" stroke="#1f9aaa" stroke-width="3.4"/>' +
    '<polygon points="16,72 95,14 174,72" fill="#14707a" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M44 44 Q95 22 146 44 L138 56 Q95 38 52 56 Z" fill="#ffffff"/>' +
    '<path d="M66 158 V104 A29 29 0 0 1 124 104 V158 Z" fill="#0f4d57" stroke="' + INK + '" stroke-width="3.6"/>' +
    /* Huella sobre la puerta */
    '<g fill="#ffffff"><ellipse cx="95" cy="88" rx="10" ry="8"/><circle cx="80" cy="76" r="5"/><circle cx="90" cy="71" r="5.4"/><circle cx="101" cy="71" r="5.4"/><circle cx="111" cy="76" r="5"/></g>' +
    /* Cuenco delante */
    '<path d="M128 150 h44 l-6 14 h-32 Z" fill="#e6396b" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<ellipse cx="150" cy="150" rx="22" ry="5" fill="#ffd9e4"/>';
  return s + "</svg>";
}

function furnFountain() {
  var s = '<svg viewBox="0 0 210 165" aria-hidden="true">' + groundShadow(105, 158, 92);
  s += '<path class="fountain-jet" d="M105 18 Q88 44 66 58 M105 14 Q105 42 105 58 M105 18 Q122 44 144 58" fill="none" stroke="#5db2f0" stroke-width="6" stroke-linecap="round"/>' +
    '<path class="fountain-jet" style="animation-delay:.28s" d="M105 20 Q76 40 46 78 M105 20 Q134 40 164 78" fill="none" stroke="#8fd8f2" stroke-width="5" stroke-linecap="round"/>' +
    '<circle class="fountain-drop" cx="64" cy="60" r="5" fill="#8fd8f2"/><circle class="fountain-drop" style="animation-delay:.4s" cx="146" cy="60" r="5" fill="#8fd8f2"/><circle class="fountain-drop" style="animation-delay:.75s" cx="105" cy="62" r="5" fill="#8fd8f2"/>' +
    '<circle class="fountain-drop" style="animation-delay:.2s" cx="45" cy="82" r="4.4" fill="#bdeffd"/><circle class="fountain-drop" style="animation-delay:.6s" cx="165" cy="82" r="4.4" fill="#bdeffd"/>' +
    '<rect x="94" y="34" width="22" height="52" rx="8" fill="#9fc6e8" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<ellipse cx="105" cy="36" rx="34" ry="11" fill="#bcd9f2" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<ellipse cx="105" cy="34" rx="27" ry="8" fill="#5fb6e6"/>' +
    '<circle cx="105" cy="16" r="10" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M22 96 Q105 78 188 96 L176 138 Q105 154 34 138 Z" fill="#bcd9f2" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<ellipse cx="105" cy="95" rx="84" ry="17" fill="#8fd8f2" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<ellipse cx="105" cy="93" rx="68" ry="12" fill="#5fb6e6"/>' +
    '<ellipse class="basin-ripple" cx="105" cy="93" rx="46" ry="8" fill="none" stroke="#dff3ff" stroke-width="3"/>' +
    '<ellipse class="basin-ripple" style="animation-delay:1.3s" cx="105" cy="93" rx="46" ry="8" fill="none" stroke="#ffffff" stroke-width="2.6"/>' +
    '<path d="M52 92 Q66 86 80 92 M128 90 Q142 84 156 90" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>' +
    '<path d="M30 116 Q105 132 180 116" fill="none" stroke="#9fc6e8" stroke-width="5"/>' +
    '<ellipse cx="105" cy="152" rx="58" ry="9" fill="#9fc6e8" stroke="' + INK + '" stroke-width="3.4"/>';
  return s + "</svg>";
}
function furnSnowman() {
  var s = '<svg viewBox="0 0 120 160" aria-hidden="true">' + groundShadow(60, 152, 46);
  s += '<path d="M34 96 L8 72 M86 96 L112 66" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M14 76 L6 64 M106 72 L114 60" stroke="#8a5a2b" stroke-width="4.4" stroke-linecap="round"/>' +
    '<ellipse cx="60" cy="122" rx="42" ry="34" fill="#ffffff" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<circle cx="60" cy="72" r="30" fill="#ffffff" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<circle cx="60" cy="34" r="23" fill="#ffffff" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<circle cx="52" cy="30" r="3.2" fill="' + INK + '"/><circle cx="68" cy="30" r="3.2" fill="' + INK + '"/>' +
    '<polygon points="60,34 84,39 60,43" fill="#f28c28" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M50 46 Q60 52 70 46" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="60" cy="66" r="3.6" fill="' + INK + '"/><circle cx="60" cy="80" r="3.6" fill="' + INK + '"/><circle cx="60" cy="94" r="3.6" fill="' + INK + '"/>' +
    '<rect x="34" y="50" width="52" height="13" rx="6.5" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<rect x="70" y="60" width="14" height="26" rx="6" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M34 56 h52 M70 72 h14" stroke="#ffd93b" stroke-width="3.6"/>' +
    '<rect x="40" y="2" width="40" height="16" rx="6" fill="#274b63" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<ellipse cx="60" cy="19" rx="30" ry="6" fill="#274b63" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<rect x="40" y="12" width="40" height="6" fill="#e63946"/>';
  return s + "</svg>";
}

function furnClothesRack() {
  var s = '<svg viewBox="0 0 220 180" aria-hidden="true">' + groundShadow(110, 172, 96);
  /* Espejo ovalado de probador, a la izquierda */
  s += '<ellipse cx="34" cy="78" rx="26" ry="58" fill="#bdeffd" stroke="#8a5a2b" stroke-width="6"/>' +
    '<path d="M22 44 Q34 34 46 44 M20 78 Q34 68 48 78" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity=".85"/>' +
    '<path d="M34 136 V168 M18 170 H50" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/>';
  /* Perchero: barra, patas y prendas colgadas */
  s += '<path d="M74 168 V34 M204 168 V34 M66 34 H212" stroke="#8a5a2b" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M58 170 H90 M188 170 H216" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/>' +
    '<circle cx="66" cy="34" r="7" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="212" cy="34" r="7" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>';
  function garment(cx, color, kind) {
    var out = '<path d="M' + cx + ' 34 q0 10 -9 12 M' + cx + ' 34 q0 10 9 12" fill="none" stroke="' + INK + '" stroke-width="3.4"/>';
    if (kind === "dress")
      out += '<path d="M' + (cx - 13) + ' 48 L' + (cx + 13) + ' 48 L' + (cx + 7) + ' 78 L' +
        (cx + 20) + ' 126 Q' + cx + ' 136 ' + (cx - 20) + ' 126 L' + (cx - 7) + ' 78 Z" fill="' +
        color + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
        '<path d="M' + (cx - 8) + ' 80 H' + (cx + 8) + '" stroke="#ffd93b" stroke-width="6"/>';
    else if (kind === "coat")
      out += '<path d="M' + (cx - 16) + ' 48 H' + (cx + 16) + ' L' + (cx + 19) + ' 128 H' +
        (cx - 19) + ' Z" fill="' + color + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
        '<path d="M' + cx + ' 50 V126" stroke="' + INK + '" stroke-width="3.2"/>' +
        '<circle cx="' + (cx - 7) + '" cy="76" r="3.4" fill="#ffd93b"/><circle cx="' + (cx - 7) + '" cy="96" r="3.4" fill="#ffd93b"/>';
    else
      out += '<path d="M' + (cx - 14) + ' 48 L' + (cx - 26) + ' 70 L' + (cx - 13) + ' 78 V118 H' +
        (cx + 13) + ' V78 L' + (cx + 26) + ' 70 L' + (cx + 14) + ' 48 Q' + cx + ' 58 ' +
        (cx - 14) + ' 48 Z" fill="' + color + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
        '<path d="M' + (cx - 13) + ' 92 H' + (cx + 13) + '" stroke="#ffffff" stroke-width="7"/>';
    return out;
  }
  s += garment(98, "#e6396b", "dress") + garment(140, "#2b84d8", "shirt") +
    garment(182, "#4caf2e", "coat");
  /* Cajas de zapatos bajo el perchero */
  s += '<rect x="86" y="146" width="42" height="20" rx="5" fill="#ff8fab" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<rect x="132" y="146" width="42" height="20" rx="5" fill="#5db2f0" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M86 156 H128 M132 156 H174" stroke="#ffffff" stroke-width="4"/>';
  return s + "</svg>";
}
function furnBench() {
  var s = '<svg viewBox="0 0 180 95" aria-hidden="true">' + groundShadow(90, 89, 78);
  s += '<rect x="16" y="14" width="148" height="13" rx="6.5" fill="#b07a42" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<rect x="16" y="33" width="148" height="13" rx="6.5" fill="#c98d54" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<path d="M20 16 Q90 6 160 16 L158 22 Q90 13 22 22 Z" fill="#ffffff"/>' +
    '<rect x="10" y="52" width="160" height="14" rx="7" fill="#b07a42" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<path d="M14 54 Q90 45 166 54 L164 60 Q90 52 16 60 Z" fill="#ffffff" opacity=".92"/>' +
    '<path d="M28 66 L22 88 M152 66 L158 88" stroke="#274b63" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M28 46 V52 M152 46 V52" stroke="#274b63" stroke-width="7"/>';
  return s + "</svg>";
}
function furnLamp() {
  var s = '<svg viewBox="0 0 70 185" aria-hidden="true">' + groundShadow(35, 179, 26);
  s += '<circle cx="35" cy="34" r="30" fill="#ffe9a8" opacity=".5"/>' +
    '<rect x="30" y="52" width="10" height="118" rx="5" fill="#274b63" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M18 178 Q35 166 52 178 L48 184 H22 Z" fill="#274b63" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="35" cy="36" r="19" fill="#fff3b0" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<path d="M14 30 A23 23 0 0 1 56 30 L50 18 A17 17 0 0 0 20 18 Z" fill="#274b63" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<path d="M20 16 Q35 6 50 16 L46 21 Q35 13 24 21 Z" fill="#ffffff"/>' +
    '<circle cx="35" cy="8" r="5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M24 128 Q35 122 46 128" fill="none" stroke="#ffd93b" stroke-width="5" stroke-linecap="round"/>';
  return s + "</svg>";
}
function furnPine() {
  return '<svg viewBox="0 0 130 200" aria-hidden="true">' + groundShadow(65, 193, 48) +
    pineAt(65, 192, 188, false) +
    '<circle cx="44" cy="118" r="6" fill="#e63946" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="86" cy="140" r="6" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="62" cy="158" r="6" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<polygon points="' + starPoints(65, 14, 13, 6) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.6" stroke-linejoin="round"/></svg>';
}
function furnCounter() {
  var s = '<svg viewBox="0 0 320 200" aria-hidden="true">' + groundShadow(160, 193, 142);
  s += '<rect x="18" y="86" width="284" height="104" rx="12" fill="#b07a42" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M18 118 H302 M18 152 H302" stroke="#96683a" stroke-width="3.6"/>' +
    '<rect x="8" y="72" width="304" height="20" rx="10" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.8"/>' +
    /* Vitrina de pasteles */
    '<path d="M34 72 V34 Q34 22 48 22 H128 Q142 22 142 34 V72 Z" fill="rgba(189,239,253,.55)" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<rect x="34" y="50" width="108" height="6" fill="#9fc6e8"/>' +
    '<path d="M48 50 a11 10 0 0 1 22 0 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.8"/><circle cx="59" cy="38" r="4" fill="#e63946"/>' +
    '<path d="M84 50 a11 10 0 0 1 22 0 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/><circle cx="95" cy="38" r="4" fill="#e63946"/>' +
    '<rect x="48" y="60" width="24" height="12" rx="4" fill="#c98d54" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M48 64 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#fff" stroke-width="3.6"/>' +
    '<rect x="92" y="60" width="24" height="12" rx="4" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M92 64 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#ff8fab" stroke-width="3.6"/>' +
    /* Cafetera y tazas */
    '<rect x="196" y="26" width="66" height="46" rx="10" fill="#5db2f0" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<rect x="208" y="14" width="42" height="14" rx="7" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<rect x="216" y="42" width="26" height="18" rx="5" fill="#173f5f"/>' +
    '<circle cx="250" cy="36" r="5" fill="#e63946" stroke="' + INK + '" stroke-width="2.4"/>' +
    '<path d="M160 72 v-14 h22 v14 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="3"/><path d="M182 62 h5 a5 5 0 0 1 0 10 h-5" fill="none" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path class="steam" d="M166 52 q3 -5 0 -9 M175 52 q3 -5 0 -9" fill="none" stroke="#9fd0f5" stroke-width="3" stroke-linecap="round"/>' +
    /* Letrero en el frontal */
    '<rect x="96" y="126" width="128" height="40" rx="20" fill="#fff8e6" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<text x="160" y="153" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="21" fill="#8a5a08">MAÍZ FELIZ</text>';
  return s + "</svg>";
}
function furnTable() {
  var s = '<svg viewBox="0 0 180 140" aria-hidden="true">' + groundShadow(90, 133, 82);
  /* Sillas del fondo, separadas del tablero: se ven enteras y
     el pollito sentado queda sobre su silla, no sobre la mesa */
  [[3, "#ff7aa2"], [141, "#5db2f0"]].forEach(function (ch) {
    s += '<path d="M' + (ch[0] + 7) + ' 82 v34 M' + (ch[0] + 29) + ' 82 v34" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>' +
      '<rect x="' + ch[0] + '" y="30" width="36" height="42" rx="13" fill="' + ch[1] +
      '" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<rect x="' + (ch[0] + 7) + '" y="38" width="22" height="26" rx="9" fill="#ffffff" opacity=".35"/>' +
      '<rect x="' + (ch[0] - 3) + '" y="70" width="42" height="13" rx="6.5" fill="' + ch[1] +
      '" stroke="' + INK + '" stroke-width="3.2"/>';
  });
  /* Tablero más recogido, con su pie y su base */
  s += '<rect x="84" y="74" width="12" height="40" rx="5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<ellipse cx="90" cy="119" rx="27" ry="7.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<ellipse cx="90" cy="63" rx="52" ry="21" fill="#ffffff" stroke="' + INK + '" stroke-width="4"/>' +
    '<ellipse cx="90" cy="59" rx="43" ry="16" fill="#fff3d6"/>' +
    /* Café y pastel sobre la mesa */
    '<path d="M56 60 v-12 h19 v12 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="3"/><path d="M75 52 h5 a5 5 0 0 1 0 10 h-5" fill="none" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<ellipse cx="65" cy="50" rx="9" ry="2.8" fill="#8a5a2b"/>' +
    '<path class="steam" d="M61 42 q3 -5 0 -9 M70 42 q3 -5 0 -9" fill="none" stroke="#9fd0f5" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M102 60 a14 12 0 0 1 28 0 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="3.2"/><circle cx="116" cy="46" r="5" fill="#e63946" stroke="' + INK + '" stroke-width="2.4"/>' +
    '<ellipse cx="116" cy="62" rx="19" ry="4.6" fill="#bcd9f2" stroke="' + INK + '" stroke-width="2.8"/>' +
    /* Silla del frente, bien separada del tablero */
    '<rect x="66" y="103" width="48" height="34" rx="13" fill="#7ed957" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<rect x="75" y="110" width="30" height="20" rx="9" fill="#ffffff" opacity=".35"/>';
  return s + "</svg>";
}
function furnSofa() {
  var s = '<svg viewBox="0 0 220 135" aria-hidden="true">' + groundShadow(110, 128, 96);
  s += '<rect x="26" y="26" width="168" height="66" rx="24" fill="#2a9d8f" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="40" y="38" width="64" height="44" rx="16" fill="#35b5a5"/>' +
    '<rect x="116" y="38" width="64" height="44" rx="16" fill="#35b5a5"/>' +
    '<rect x="8" y="56" width="40" height="58" rx="18" fill="#21867a" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="172" y="56" width="40" height="58" rx="18" fill="#21867a" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="42" y="78" width="136" height="34" rx="16" fill="#2a9d8f" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<rect x="56" y="58" width="34" height="34" rx="10" transform="rotate(-8 73 75)" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<rect x="128" y="58" width="34" height="34" rx="10" transform="rotate(8 145 75)" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M36 114 v12 M184 114 v12" stroke="#6e4a22" stroke-width="8" stroke-linecap="round"/>';
  return s + "</svg>";
}
function furnPlant() {
  var s = '<svg viewBox="0 0 95 145" aria-hidden="true">' + groundShadow(47, 138, 36);
  s += '<path d="M47 92 Q30 60 14 52 M47 92 Q44 54 30 34 M47 92 Q52 50 66 30 M47 92 Q66 64 82 56 M47 92 Q47 58 47 26" fill="none" stroke="#2e8b57" stroke-width="6" stroke-linecap="round"/>' +
    '<ellipse cx="13" cy="50" rx="15" ry="9" transform="rotate(-32 13 50)" fill="#4caf2e" stroke="' + INK + '" stroke-width="3"/>' +
    '<ellipse cx="29" cy="31" rx="16" ry="9.5" transform="rotate(-48 29 31)" fill="#6fce7e" stroke="' + INK + '" stroke-width="3"/>' +
    '<ellipse cx="67" cy="27" rx="16" ry="9.5" transform="rotate(42 67 27)" fill="#4caf2e" stroke="' + INK + '" stroke-width="3"/>' +
    '<ellipse cx="83" cy="54" rx="15" ry="9" transform="rotate(28 83 54)" fill="#6fce7e" stroke="' + INK + '" stroke-width="3"/>' +
    '<ellipse cx="47" cy="22" rx="10" ry="17" fill="#35a065" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="30" cy="52" r="5" fill="#ff5d8f"/><circle cx="64" cy="48" r="5" fill="#ffd93b"/>' +
    '<path d="M24 92 h47 l-6 44 a7 7 0 0 1 -7 6 H37 a7 7 0 0 1 -7 -6 Z" fill="#c96f4a" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<rect x="19" y="84" width="57" height="15" rx="7" fill="#b35a38" stroke="' + INK + '" stroke-width="3.4"/>';
  return s + "</svg>";
}
function furnSwing() {
  var s = '<svg viewBox="0 0 250 190" aria-hidden="true">' + groundShadow(125, 182, 108);
  s += '<path d="M38 34 L14 178 M38 34 L64 178 M212 34 L186 178 M212 34 L236 178" stroke="#2b84d8" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M30 30 H220" stroke="#1b6ac9" stroke-width="12" stroke-linecap="round"/>' +
    '<path d="M30 24 Q125 12 220 24 L216 33 Q125 22 34 33 Z" fill="#ffffff"/>' +
    '<circle cx="38" cy="30" r="10" fill="#e63946" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<circle cx="212" cy="30" r="10" fill="#e63946" stroke="' + INK + '" stroke-width="3.4"/>';
  [[92, "#f28c28", -4], [160, "#ff5d8f", 5]].forEach(function (sw) {
    var cx = sw[0], tilt = sw[2];
    s += '<path d="M' + (cx - 20) + ' 34 L' + (cx - 20 + tilt) + ' 128 M' + (cx + 20) + ' 34 L' + (cx + 20 + tilt) + ' 128" stroke="#5b7d94" stroke-width="4"/>' +
      '<rect x="' + (cx - 30 + tilt) + '" y="128" width="60" height="13" rx="6.5" fill="' + sw[1] + '" stroke="' + INK + '" stroke-width="3.6"/>' +
      '<path d="M' + (cx - 26 + tilt) + ' 130 Q' + (cx + tilt) + ' 123 ' + (cx + 26 + tilt) + ' 130 L' + (cx + 24 + tilt) + ' 135 Q' + (cx + tilt) + ' 129 ' + (cx - 24 + tilt) + ' 135 Z" fill="#ffffff" opacity=".9"/>';
  });
  return s + "</svg>";
}
/* Letrero de juego pequeño e integrado en el escenario: tablilla
   bajita con su dibujo y la insignia de «a jugar», sin tapar la
   sala ni a los pollitos. La zona tocable es más generosa que el
   dibujo (ver positionRoomButtons). */
function furnSignpost(text, color, game, glyph) {
  var signFn = function () {
    var bw = Math.round(Math.min(104, Math.max(78, 56 + text.length * 5.4)));
    var bx = Math.round(60 - bw / 2);
    var fs = text.length <= 5 ? 16.5 : text.length <= 7 ? 13 : 12;
    var s = '<svg viewBox="0 0 120 92" aria-hidden="true">' + groundShadow(60, 86, 26);
    s += '<rect x="56.5" y="40" width="7" height="42" rx="3.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="84" rx="20" ry="6" fill="#ffffff" stroke="#bcd9f2" stroke-width="2.2"/>' +
      '<rect x="' + bx + '" y="13" width="' + bw + '" height="30" rx="11" fill="#ffffff" stroke="' + color + '" stroke-width="3.6"/>' +
      '<path d="M' + (bx + 4) + ' 16.5 Q60 9 ' + (bx + bw - 4) + ' 16.5 L' + (bx + bw - 7) +
      ' 22 Q60 15 ' + (bx + 7) + ' 22 Z" fill="#eaf5ff"/>';
    if (glyph) {
      s += '<text x="' + (bx + 15) + '" y="35" text-anchor="middle" font-size="14.5">' + glyph + '</text>' +
        '<text x="' + Math.round(bx + 27 + (bw - 32) / 2) + '" y="34.5" text-anchor="middle" textLength="' +
        (bw - 36) + '" lengthAdjust="spacingAndGlyphs" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' +
        fs + '" fill="' + color + '">' + text + '</text>';
    } else {
      s += '<text x="60" y="34.5" text-anchor="middle" textLength="' + (bw - 14) +
        '" lengthAdjust="spacingAndGlyphs" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="' +
        fs + '" fill="' + color + '">' + text + '</text>';
    }
    if (game) {
      /* Insignia de «a jugar» sobre la esquina del cartel */
      s += '<circle cx="' + (bx + bw - 2) + '" cy="14" r="9.5" fill="#ffd93b" stroke="#a86e04" stroke-width="2.6"/>' +
        '<polygon points="' + (bx + bw - 5) + ',9.5 ' + (bx + bw - 5) + ',18.5 ' +
        (bx + bw + 3) + ',14" fill="#6b4a08"/>';
    }
    return s + "</svg>";
  };
  signFn.signText = text;
  return signFn;
}
/* Huerto de maíz del Parque: aquí se juega a Atrapa el maíz */
function furnCornPatch() {
  var s = '<svg viewBox="0 0 240 180" aria-hidden="true">' + groundShadow(120, 170, 104);
  s += '<ellipse cx="120" cy="158" rx="112" ry="24" fill="#8a5a2b" stroke="#6e4a22" stroke-width="4"/>' +
    '<ellipse cx="120" cy="152" rx="98" ry="19" fill="#a06a35"/>' +
    '<path d="M34 156 Q120 140 206 156 M48 166 Q120 154 192 166" fill="none" stroke="#6e4a22" stroke-width="3.4" stroke-linecap="round"/>';
  [38, 72, 168, 202].forEach(function (x, i) {
    var top = i % 2 ? 58 : 46;
    s += '<path d="M' + x + ' 158 Q' + (x - 4) + ' 108 ' + x + ' ' + top + '" fill="none" stroke="#2e8b57" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M' + x + ' 128 Q' + (x - 30) + ' 112 ' + (x - 38) + ' 88 Q' + (x - 12) + ' 98 ' + x + ' 116 Z" fill="#4caf2e" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M' + x + ' 112 Q' + (x + 30) + ' 98 ' + (x + 38) + ' 74 Q' + (x + 12) + ' 84 ' + x + ' 100 Z" fill="#6fce7e" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="' + (x + (i % 2 ? -13 : 13)) + '" cy="' + (top + 34) + '" rx="13" ry="24" transform="rotate(' + (i % 2 ? -18 : 18) + ' ' +
        (x + (i % 2 ? -13 : 13)) + ' ' + (top + 34) + ')" fill="#ffd93b" stroke="#b97a08" stroke-width="3.4"/>' +
      '<path d="M' + (x + (i % 2 ? -13 : 13)) + ' ' + (top + 14) + ' V' + (top + 54) + '" stroke="#f5b921" stroke-width="3"/>';
  });
  s += '<rect x="114" y="42" width="12" height="110" rx="5.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<rect x="76" y="10" width="88" height="36" rx="13" fill="#fff8e6" stroke="#d98e04" stroke-width="4.4"/>' +
    '<path d="M80 14 Q120 5 160 14 L157 21 Q120 13 83 21 Z" fill="#ffffff"/>' +
    '<text x="120" y="37" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="21" fill="#b97a08">🌽 MAÍZ</text>' +
    '<circle cx="162" cy="11" r="11.5" fill="#ffd93b" stroke="#a86e04" stroke-width="3"/>' +
    '<polygon points="158.5,5.5 158.5,16.5 168.5,11" fill="#6b4a08"/>';
  return s + "</svg>";
}
/* Caballete de Memoria en la Cafetería, junto a las mesas */
function furnMemorySign() {
  var s = '<svg viewBox="0 0 150 126" aria-hidden="true">' + groundShadow(75, 119, 56);
  s += '<path d="M38 54 L26 116 M112 54 L124 116" stroke="#8a5a2b" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M32 96 H118" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/>' +
    '<rect x="12" y="8" width="126" height="60" rx="15" fill="#ffffff" stroke="#9b72cf" stroke-width="4.6"/>' +
    '<rect x="24" y="19" width="27" height="38" rx="7" transform="rotate(-8 37 38)" fill="#5db2f0" stroke="' + INK + '" stroke-width="3"/>' +
    '<polygon points="' + starPoints(37, 38, 10, 4.5) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="2" stroke-linejoin="round"/>' +
    '<rect x="56" y="19" width="27" height="38" rx="7" transform="rotate(7 69 38)" fill="#ff8fab" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M69 49 C58 41 60 30 66 31.5 C68 32 69 34.5 69 35.5 C69 34.5 70 32 72 31.5 C78 30 80 41 69 49 Z" fill="#ffffff"/>' +
    '<text x="109" y="36" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="15.5" fill="#6d4fa1">ME-</text>' +
    '<text x="109" y="55" text-anchor="middle" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="15.5" fill="#6d4fa1">MORIA</text>' +
    '<circle cx="134" cy="9" r="11.5" fill="#ffd93b" stroke="#a86e04" stroke-width="3"/>' +
    '<polygon points="130.5,3.5 130.5,14.5 140.5,9" fill="#6b4a08"/>';
  return s + "</svg>";
}
/* Neón del Concurso de baile en la pared de la Discoteca */
function furnDanceSign() {
  var s = '<svg viewBox="0 0 170 96" aria-hidden="true">';
  s += '<rect x="7" y="9" width="156" height="78" rx="19" fill="rgba(20,8,48,.88)" stroke="#ff5d8f" stroke-width="4.6"/>' +
    '<rect x="15" y="17" width="140" height="62" rx="14" fill="none" stroke="#ffd93b" stroke-width="2.4" stroke-dasharray="7 6"/>' +
    '<text x="85" y="50" text-anchor="middle" textLength="104" lengthAdjust="spacingAndGlyphs" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="27" fill="#ffd9e4">BAILE</text>' +
    '<text x="52" y="76" text-anchor="middle" font-size="19" font-weight="900" fill="#ff8fab">←</text>' +
    '<text x="74" y="76" text-anchor="middle" font-size="19" font-weight="900" fill="#7db9e8">↑</text>' +
    '<text x="96" y="76" text-anchor="middle" font-size="19" font-weight="900" fill="#a5d98a">↓</text>' +
    '<text x="118" y="76" text-anchor="middle" font-size="19" font-weight="900" fill="#ffb52e">→</text>' +
    '<circle cx="158" cy="10" r="11.5" fill="#ffd93b" stroke="#a86e04" stroke-width="3"/>' +
    '<polygon points="154.5,4.5 154.5,15.5 164.5,10" fill="#6b4a08"/>';
  return s + "</svg>";
}
function furnReeds() {
  var s = '<svg viewBox="0 0 95 115" aria-hidden="true">' + groundShadow(47, 108, 38);
  s += '<path d="M18 108 Q14 62 22 30 M38 108 Q36 52 32 20 M58 108 Q60 56 66 26 M78 108 Q82 70 76 40" fill="none" stroke="#2e8b57" stroke-width="6.5" stroke-linecap="round"/>' +
    '<rect x="26" y="8" width="11" height="26" rx="5.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3"/>' +
    '<rect x="61" y="14" width="11" height="24" rx="5.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M8 108 Q47 96 87 108" fill="none" stroke="#5db2f0" stroke-width="6" stroke-linecap="round"/>';
  return s + "</svg>";
}
function furnBush() {
  var s = '<svg viewBox="0 0 135 85" aria-hidden="true">' + groundShadow(67, 78, 56);
  s += '<circle cx="36" cy="52" r="26" fill="#2e8b57" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<circle cx="67" cy="38" r="31" fill="#35a065" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<circle cx="99" cy="52" r="26" fill="#2e8b57" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<path d="M18 42 Q36 26 54 40 Q46 30 36 32 Q26 30 18 42 Z" fill="#ffffff"/>' +
    '<path d="M44 24 Q67 6 90 24 Q80 13 67 15 Q54 13 44 24 Z" fill="#ffffff"/>' +
    '<path d="M82 42 Q99 28 116 42 Q108 32 99 34 Q90 32 82 42 Z" fill="#ffffff"/>' +
    '<circle cx="42" cy="56" r="5.5" fill="#ff5d8f"/><circle cx="72" cy="46" r="5.5" fill="#ffd93b"/><circle cx="98" cy="60" r="5.5" fill="#ff5d8f"/>';
  return s + "</svg>";
}

/* Muebles del nido (catálogo decorable) */
function furnRug() {
  return '<svg viewBox="0 0 220 84" aria-hidden="true">' +
    '<ellipse cx="110" cy="44" rx="104" ry="36" fill="#e6396b" stroke="#b01e4b" stroke-width="4"/>' +
    '<ellipse cx="110" cy="44" rx="84" ry="27" fill="none" stroke="#ffd9e4" stroke-width="3.6" stroke-dasharray="11 8"/>' +
    '<ellipse cx="110" cy="44" rx="46" ry="15" fill="#ffd9e4" opacity=".85"/>' +
    '<path d="M110 34 l5 7 8 1 -6 5 2 8 -9 -5 -9 5 2 -8 -6 -5 8 -1 Z" fill="#ffb52e"/></svg>';
}
function furnBowl() {
  return '<svg viewBox="0 0 110 66" aria-hidden="true">' + groundShadow(55, 60, 42) +
    '<path d="M12 26 h86 l-9 26 a10 10 0 0 1 -9 7 H30 a10 10 0 0 1 -9 -7 Z" fill="#1f9aaa" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<ellipse cx="55" cy="26" rx="43" ry="9" fill="#14707a" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<ellipse cx="55" cy="25" rx="34" ry="6.4" fill="#8a5a2b"/>' +
    '<circle cx="40" cy="23" r="4.4" fill="#a06a35"/><circle cx="55" cy="21" r="4.8" fill="#c98d54"/><circle cx="70" cy="23" r="4.4" fill="#a06a35"/>' +
    '<ellipse cx="55" cy="43" rx="9" ry="7" fill="#fff"/><circle cx="44" cy="37" r="3.6" fill="#fff"/><circle cx="52" cy="34.5" r="3.8" fill="#fff"/><circle cx="61" cy="34.5" r="3.8" fill="#fff"/><circle cx="67" cy="37" r="3.6" fill="#fff"/></svg>';
}
function furnLampTable() {
  var s = '<svg viewBox="0 0 90 170" aria-hidden="true">' + groundShadow(45, 163, 30);
  s += '<circle cx="45" cy="46" r="38" fill="#ffe9a8" opacity=".5"/>' +
    '<rect x="41" y="74" width="8" height="76" rx="4" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3"/>' +
    '<ellipse cx="45" cy="156" rx="24" ry="8" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M18 72 L30 24 h30 L72 72 Q45 82 18 72 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<path d="M26 52 Q45 60 64 52" fill="none" stroke="#e6396b" stroke-width="4.4"/>' +
    '<circle cx="45" cy="70" r="8" fill="#fff3b0" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<circle cx="45" cy="18" r="5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/>';
  return s + "</svg>";
}
function furnPoster() {
  return '<svg viewBox="0 0 150 120" aria-hidden="true">' +
    '<rect x="8" y="8" width="134" height="104" rx="10" fill="#8a5a2b" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="18" y="18" width="114" height="84" rx="6" fill="#bdeffd"/>' +
    '<circle cx="112" cy="36" r="11" fill="#ffd93b" stroke="#f5b921" stroke-width="3"/>' +
    '<polygon points="34,102 52,44 70,102" fill="#2e8b57" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<polygon points="58,102 78,54 98,102" fill="#35a065" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<ellipse cx="75" cy="100" rx="56" ry="10" fill="#ffffff"/>' +
    '<ellipse cx="88" cy="92" rx="34" ry="9" fill="#9fd8f2" stroke="#5db2f0" stroke-width="3"/>' +
    '<ellipse cx="88" cy="92" rx="12" ry="3.6" fill="#1b6ac9"/></svg>';
}
function furnPuff() {
  return '<svg viewBox="0 0 130 100" aria-hidden="true">' + groundShadow(65, 92, 52) +
    '<path d="M18 88 C10 52 30 26 65 26 C100 26 120 52 112 88 Q65 100 18 88 Z" fill="#9b72cf" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M34 40 Q65 28 96 40" fill="none" stroke="#c3a6e8" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="65" cy="52" r="6" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M30 76 Q65 88 100 76" fill="none" stroke="#7c4dbd" stroke-width="4"/></svg>';
}
function furnShelf() {
  var s = '<svg viewBox="0 0 150 200" aria-hidden="true">' + groundShadow(75, 193, 62);
  s += '<rect x="14" y="10" width="122" height="182" rx="10" fill="#b07a42" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="24" y="20" width="102" height="162" fill="#8a5a2b"/>';
  [62, 112, 162].forEach(function (y) {
    s += '<rect x="20" y="' + y + '" width="110" height="9" rx="4" fill="#c98d54" stroke="' + INK + '" stroke-width="2.8"/>';
  });
  var books = [["#e63946", 30, 30], ["#2b84d8", 44, 36], ["#4caf2e", 58, 28], ["#ffd93b", 72, 34],
    ["#ff5d8f", 34, 80], ["#9b72cf", 48, 86], ["#2a9d8f", 62, 78],
    ["#f28c28", 32, 130], ["#5db2f0", 46, 136], ["#e6396b", 60, 128]];
  books.forEach(function (b) {
    s += '<rect x="' + b[1] + '" y="' + b[2] + '" width="12" height="' + (62 - (b[2] % 50) + 8) +
      '" rx="3" fill="' + b[0] + '" stroke="' + INK + '" stroke-width="2.4"/>';
  });
  s += '<circle cx="102" cy="44" r="13" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M102 36 v8 l6 4" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M92 108 q10 -16 20 0 l-3 14 h-14 Z" fill="#1f9aaa" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="88" y="140" width="34" height="22" rx="6" fill="#fff8e6" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M96 151 q9 -7 18 0" fill="none" stroke="#e6396b" stroke-width="3.4" stroke-linecap="round"/>';
  return s + "</svg>";
}
function furnBed() {
  var s = '<svg viewBox="0 0 220 130" aria-hidden="true">' + groundShadow(110, 122, 94);
  s += '<path d="M16 104 C8 62 44 34 110 34 C176 34 212 62 204 104 Q110 124 16 104 Z" fill="#f2d492" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M30 96 C38 66 70 50 110 50 C150 50 182 66 190 96 Q110 112 30 96 Z" fill="#fff3d6" stroke="#d9b96a" stroke-width="3.4"/>' +
    '<ellipse cx="110" cy="86" rx="62" ry="20" fill="#ffd9e4" stroke="#f2a7c0" stroke-width="3.4"/>' +
    '<rect x="52" y="58" width="52" height="30" rx="14" transform="rotate(-7 78 73)" fill="#ffffff" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M118 66 q26 -10 44 4 l-4 22 q-22 8 -40 -2 Z" fill="#5db2f0" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M40 44 q8 -12 20 -14 M160 30 q12 2 20 14" fill="none" stroke="#d9b96a" stroke-width="5" stroke-linecap="round"/>';
  return s + "</svg>";
}
function furnFireplace() {
  var s = '<svg viewBox="0 0 190 210" aria-hidden="true">' + groundShadow(95, 203, 82);
  s += '<rect x="22" y="34" width="146" height="166" rx="12" fill="#c96f4a" stroke="' + INK + '" stroke-width="4"/>';
  for (var br = 0; br < 5; br++) {
    s += '<path d="M26 ' + (62 + br * 30) + ' H164" stroke="#a8542f" stroke-width="3.4"/>';
  }
  s += '<rect x="12" y="20" width="166" height="20" rx="9" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<path d="M24 52 Q95 74 166 52" fill="none" stroke="#2e8b57" stroke-width="7" stroke-linecap="round"/>' +
    '<circle cx="58" cy="61" r="5.4" fill="#e63946"/><circle cx="95" cy="65" r="5.4" fill="#ffd93b"/><circle cx="132" cy="61" r="5.4" fill="#2b84d8"/>' +
    '<path d="M48 200 V128 A47 47 0 0 1 142 128 V200 Z" fill="#4a2c14" stroke="' + INK + '" stroke-width="4"/>' +
    '<ellipse class="fire-glow" cx="95" cy="162" rx="42" ry="34" fill="#ffb52e"/>' +
    '<path class="flame" d="M62 192 Q68 146 95 122 Q122 146 128 192 Q95 204 62 192 Z" fill="#f28c28"/>' +
    '<path class="flame" style="animation-delay:.18s" d="M80 192 Q84 158 97 140 Q110 158 110 192 Q95 200 80 192 Z" fill="#ffd93b"/>' +
    '<path d="M66 194 L122 182 M72 182 L118 195" stroke="#6e4a22" stroke-width="9" stroke-linecap="round"/>' +
    '<circle class="smoke-puff" cx="86" cy="112" r="9" fill="#cfd8e0"/>' +
    '<circle class="smoke-puff" style="animation-delay:1.4s" cx="102" cy="104" r="11" fill="#dde6ee"/>';
  return s + "</svg>";
}

function furnCampfire() {
  var s = '<svg viewBox="0 0 180 150" aria-hidden="true">' + groundShadow(90, 140, 72);
  s += '<ellipse cx="90" cy="128" rx="62" ry="16" fill="#8a8f98" stroke="' + INK + '" stroke-width="3.6"/>';
  [28, 58, 90, 122, 152].forEach(function (x) {
    s += '<circle cx="' + x + '" cy="126" r="13" fill="#aab3bd" stroke="' + INK + '" stroke-width="3.2"/>';
  });
  s += '<ellipse class="fire-glow" cx="90" cy="98" rx="46" ry="40" fill="#ffb52e"/>' +
    '<path class="flame" d="M58 126 Q62 78 90 48 Q118 78 122 126 Q90 138 58 126 Z" fill="#f28c28"/>' +
    '<path class="flame" style="animation-delay:.18s" d="M74 126 Q78 94 92 74 Q106 94 106 126 Q90 133 74 126 Z" fill="#ffd93b"/>' +
    '<path d="M56 130 L122 118 M62 118 L118 132" stroke="#6e4a22" stroke-width="10" stroke-linecap="round"/>' +
    '<circle class="smoke-puff" cx="82" cy="42" r="9" fill="#cfd8e0"/>' +
    '<circle class="smoke-puff" style="animation-delay:1.3s" cx="98" cy="34" r="11" fill="#dde6ee"/>' +
    '<circle class="twinkle" cx="66" cy="70" r="3" fill="#ffd93b"/>' +
    '<circle class="twinkle" style="animation-delay:.6s" cx="114" cy="62" r="2.6" fill="#ffb52e"/>';
  return s + "</svg>";
}
function furnTent() {
  var s = '<svg viewBox="0 0 220 160" aria-hidden="true">' + groundShadow(110, 150, 94);
  s += '<polygon points="110,14 206,148 14,148" fill="#2a9d8f" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<polygon points="110,14 150,148 70,148" fill="#21867a"/>' +
    '<polygon points="110,62 146,148 74,148" fill="#173f3a" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<polygon points="110,62 128,148 110,148" fill="#ffd93b" opacity=".85"/>' +
    '<path d="M52 74 Q110 46 168 74 L160 88 Q110 64 60 88 Z" fill="#ffffff"/>' +
    '<path d="M110 14 V2 M110 2 l20 6 -20 6" fill="#e63946" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<circle cx="186" cy="128" r="12" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M186 116 v-8 M174 128 h-8 M198 128 h8" stroke="#f5b921" stroke-width="3.6" stroke-linecap="round"/>';
  return s + "</svg>";
}
function furnHayBale() {
  var s = '<svg viewBox="0 0 140 110" aria-hidden="true">' + groundShadow(70, 102, 56);
  s += '<circle cx="70" cy="58" r="44" fill="#f2d492" stroke="' + INK + '" stroke-width="4"/>' +
    '<circle cx="70" cy="58" r="32" fill="none" stroke="#d9b96a" stroke-width="4"/>' +
    '<circle cx="70" cy="58" r="20" fill="none" stroke="#d9b96a" stroke-width="4"/>' +
    '<circle cx="70" cy="58" r="9" fill="#e8c87a" stroke="#d9b96a" stroke-width="3"/>' +
    '<path d="M34 34 Q70 16 106 34 L98 46 Q70 32 42 46 Z" fill="#ffffff"/>';
  return s + "</svg>";
}
function furnScarecrow() {
  var s = '<svg viewBox="0 0 160 200" aria-hidden="true">' + groundShadow(80, 192, 52);
  s += '<rect x="75" y="70" width="10" height="120" rx="5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<rect x="18" y="86" width="124" height="9" rx="4.5" transform="rotate(-4 80 90)" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M52 150 L62 84 Q80 74 98 84 L108 150 L92 142 L88 158 L72 158 L68 142 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M62 92 L28 82 L34 104 L60 108 M98 92 L132 80 L128 104 L100 108" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M28 82 l-10 8 M30 90 l-12 2 M132 80 l10 6 M130 90 l12 0" stroke="#f2d492" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="80" cy="54" r="27" fill="#f7e3ae" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<circle cx="70" cy="50" r="3.4" fill="' + INK + '"/><circle cx="90" cy="50" r="3.4" fill="' + INK + '"/>' +
    '<path d="M68 64 Q80 72 92 64" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
    '<ellipse cx="80" cy="34" rx="40" ry="9" fill="#f2d492" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M56 33 A25 20 0 0 1 104 33 Z" fill="#f7e3ae" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M57 29 Q80 37 103 29 L103 22 Q80 30 57 22 Z" fill="#e63946"/>';
  return s + "</svg>";
}
function furnTelescope() {
  var s = '<svg viewBox="0 0 170 170" aria-hidden="true">' + groundShadow(85, 160, 58);
  s += '<path d="M78 92 L48 158 M92 92 L122 158 M85 96 V158" stroke="#6e4a22" stroke-width="9" stroke-linecap="round"/>' +
    '<g transform="rotate(-24 85 70)"><rect x="28" y="52" width="104" height="34" rx="16" fill="#2b84d8" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="118" y="46" width="26" height="46" rx="12" fill="#ffd93b" stroke="' + INK + '" stroke-width="4"/>' +
    '<rect x="14" y="60" width="22" height="18" rx="8" fill="#155aab" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M52 52 v34 M84 52 v34" stroke="#155aab" stroke-width="5"/></g>' +
    '<circle class="twinkle" cx="146" cy="26" r="4" fill="#ffd93b"/>' +
    '<path d="M146 14 v24 M134 26 h24" stroke="#ffd93b" stroke-width="3.4" stroke-linecap="round"/>';
  return s + "</svg>";
}
function furnRock() {
  var s = '<svg viewBox="0 0 150 110" aria-hidden="true">' + groundShadow(75, 100, 60);
  s += '<path d="M18 96 L34 44 L74 24 L118 40 L134 96 Z" fill="#aab3bd" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M34 44 L74 24 L92 58 L58 78 L30 70 Z" fill="#c3ccd6"/>' +
    '<path d="M40 42 Q74 22 112 40 L100 52 Q74 38 52 54 Z" fill="#ffffff"/>';
  return s + "</svg>";
}
function furnCrate() {
  var s = '<svg viewBox="0 0 140 130" aria-hidden="true">' + groundShadow(70, 122, 56);
  s += '<rect x="18" y="42" width="104" height="78" rx="9" fill="#b07a42" stroke="' + INK + '" stroke-width="4"/>' +
    '<path d="M18 68 H122 M18 94 H122 M18 42 L122 120 M122 42 L18 120" stroke="#96683a" stroke-width="3.6"/>' +
    '<ellipse cx="46" cy="36" rx="13" ry="20" transform="rotate(-16 46 36)" fill="#ffd93b" stroke="#b97a08" stroke-width="3.2"/>' +
    '<ellipse cx="78" cy="30" rx="13" ry="21" transform="rotate(8 78 30)" fill="#ffd93b" stroke="#b97a08" stroke-width="3.2"/>' +
    '<ellipse cx="106" cy="38" rx="12" ry="18" transform="rotate(20 106 38)" fill="#ffd93b" stroke="#b97a08" stroke-width="3.2"/>';
  return s + "</svg>";
}
/* Atril de cuentos de la Biblioteca: tócalo y se abre el libro */
function furnBookStand() {
  var s = '<svg viewBox="0 0 170 150" aria-hidden="true">' + groundShadow(85, 142, 62);
  s += '<path d="M62 92 L48 140 M108 92 L122 140 M85 96 V140" stroke="#6e4a22" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M54 122 H116" stroke="#6e4a22" stroke-width="7" stroke-linecap="round"/>' +
    /* Libro abierto enorme sobre el atril */
    '<path d="M85 44 C70 32 48 30 34 38 V92 C48 84 70 86 85 98 C100 86 122 84 136 92 V38 C122 30 100 32 85 44 Z" fill="#fff8e6" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M85 44 V98" stroke="#d9b96a" stroke-width="3.6"/>' +
    '<path d="M44 48 Q62 42 77 50 M44 60 Q62 54 77 62 M44 72 Q62 66 77 74 M93 50 Q108 42 126 48 M93 62 Q108 54 126 60 M93 74 Q108 66 126 72" fill="none" stroke="#c9b58c" stroke-width="3.4" stroke-linecap="round"/>' +
    '<polygon points="' + starPoints(60, 52, 7, 3.1) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M34 92 Q48 84 70 86 L85 98 L100 86 Q122 84 136 92 L132 100 Q108 92 85 106 Q62 92 38 100 Z" fill="#1f6e4a" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M118 40 v20 l-5 -4.4 L108 60 V42" fill="#e63946" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
    /* Letrero CUENTOS, como los carteles de los minijuegos */
     '<rect x="21" y="4" width="128" height="30" rx="12" fill="#fff8e6" stroke="#8a5a2b" stroke-width="4.2"/>' +
    '<text x="85" y="27" text-anchor="middle" textLength="108" lengthAdjust="spacingAndGlyphs" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="18" fill="#6e4a22">📚 CUENTOS</text>' +
    '<circle cx="138" cy="6" r="11" fill="#ffd93b" stroke="#a86e04" stroke-width="3"/>' +
    '<polygon points="134.5,0.5 134.5,11.5 144.5,6" fill="#6b4a08"/>';
  return s + "</svg>";
}
function furnTyres() {
  var s = '<svg viewBox="0 0 150 120" aria-hidden="true">' + groundShadow(75, 112, 62);
  [[42, 88], [108, 88], [75, 52]].forEach(function (pt, i) {
    s += '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="30" fill="#3a4756" stroke="' + INK + '" stroke-width="4"/>' +
      '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="15" fill="#dbe7f3" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<path d="M' + (pt[0] - 24) + ' ' + (pt[1] - 16) + ' Q' + pt[0] + ' ' + (pt[1] - 30) + ' ' + (pt[0] + 24) + ' ' + (pt[1] - 16) +
      '" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="5" fill="' + (i === 2 ? "#e63946" : "#ffd93b") + '"/>';
  });
  return s + "</svg>";
}
function furnCone() {
  var s = '<svg viewBox="0 0 90 110" aria-hidden="true">' + groundShadow(45, 102, 34);
  s += '<polygon points="45,8 72,92 18,92" fill="#f28c28" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M33 52 H57 L62 68 H28 Z" fill="#ffffff"/>' +
    '<rect x="10" y="90" width="70" height="13" rx="6" fill="#e07b1f" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<path d="M34 24 Q45 16 56 24 L52 34 Q45 28 38 34 Z" fill="#ffffff"/>';
  return s + "</svg>";
}
/* Atril con el catálogo abierto: se toca dentro de la sala
   para hojearlo (Tienda, Mascotas y accesorios de mascota). */
function furnCatalogStand(label, color, glyph) {
  return function furnCatalogStand() {
    var s = '<svg viewBox="0 0 170 150" aria-hidden="true">' + groundShadow(85, 140, 62);
    s += '<path d="M52 138 L72 92 M118 138 L98 92" stroke="#6e4a22" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M40 140 H66 M104 140 H130" stroke="#6e4a22" stroke-width="8" stroke-linecap="round"/>' +
      /* Revista abierta */
      '<path d="M22 44 Q52 32 85 44 L85 104 Q52 92 22 104 Z" fill="#fff8e6" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M148 44 Q118 32 85 44 L85 104 Q118 92 148 104 Z" fill="#fff3d9" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M85 44 V104" stroke="#c9b58c" stroke-width="3.4"/>' +
      '<circle cx="52" cy="66" r="13" fill="' + color + '" opacity=".85"/>' +
      '<rect x="104" y="54" width="28" height="22" rx="6" fill="' + color + '" opacity=".65"/>' +
      '<path d="M34 90 Q52 84 74 88 M96 90 Q118 84 136 88" fill="none" stroke="#c9b58c" stroke-width="3.4" stroke-linecap="round"/>' +
      /* Letrero del catálogo */
      '<rect x="14" y="4" width="142" height="32" rx="13" fill="' + color + '" stroke="' + INK + '" stroke-width="4.2"/>' +
      '<text x="85" y="28" text-anchor="middle" textLength="126" lengthAdjust="spacingAndGlyphs" font-family="Luckiest Guy,sans-serif" font-weight="800" font-size="18" fill="#ffffff">' + glyph + ' ' + label + '</text>' +
      '<circle cx="150" cy="6" r="11" fill="#ffd93b" stroke="#a86e04" stroke-width="3"/>' +
      '<polygon points="146.5,0.5 146.5,11.5 156.5,6" fill="#6b4a08"/>';
    return s + "</svg>";
  };
}
/* Macetero de flores con nieve: adorna el frente de las tiendas
   sin tapar las fachadas ni las puertas ENTRA. */
function furnFlowerBox() {
  var s = '<svg viewBox="0 0 150 90" aria-hidden="true">' + groundShadow(75, 82, 58);
  s += '<path d="M18 52 H132 L124 80 H26 Z" fill="#8a5a2b" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="12" y="42" width="126" height="14" rx="7" fill="#a06a35" stroke="' + INK + '" stroke-width="3.6"/>';
  [[34,"#ff5d8f"],[58,"#ffd93b"],[82,"#b388e6"],[106,"#ff8fab"],[46,"#5db2f0"],[94,"#e63946"]].forEach(function (f) {
    s += '<path d="M' + f[0] + ' 44 V30" stroke="#2e8b57" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="' + (f[0] - 7) + '" cy="24" r="7" fill="' + f[1] + '"/>' +
      '<circle cx="' + (f[0] + 7) + '" cy="24" r="7" fill="' + f[1] + '"/>' +
      '<circle cx="' + f[0] + '" cy="16" r="7.5" fill="' + f[1] + '"/>' +
      '<circle cx="' + f[0] + '" cy="23" r="4" fill="#fff3b0"/>';
  });
  s += '<path d="M20 46 Q45 38 70 44 Q100 38 130 45 L128 52 Q75 44 22 52 Z" fill="#ffffff" opacity=".9"/>';
  return s + "</svg>";
}


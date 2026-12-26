"use strict";
/* Pio Island · arte SVG del pollito: cuerpo, ropa, manos, espalda y zapatos
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Pollito cartoon estilo Club Penguin ---------- */
/* Pollito redondito y regordete, de frente como los pingüinos de
   Club Penguin, en pollito: cuerpo ovalado, ojos grandes, pico
   y patitas naranjas, alitas y mechón. Contornos gruesos y suaves,
   colores planos. Es el mismo pollito en salas, menú, tienda,
   perfil y minijuegos; de espaldas se ve la colita, la ropa y
   lo que lleve en la espalda (mochila, alas o capa).
   frame: 0 y 1 son los pasos al caminar, 2 es quieto. */
var INK = "#173f5f";
function shadeHex(hex, f) {
  var n = parseInt(hex.slice(1), 16);
  var r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  var g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  var b = clamp(Math.round((n & 255) * f), 0, 255);
  return "rgb(" + r + "," + g + "," + b + ")";
}
/* Volumen «un poco 3D» común (v2.23.0): la misma luz que la
   del pollito (entra por arriba a la izquierda, sombra abajo
   a la derecha) aplicada a cualquier dibujo: ropa, objetos,
   muebles y mascotas. Se pinta un degradado suave recortado
   por la silueta del propio dibujo (máscara), así cada forma
   gana luz y sombra sin redibujarla ni salirse de su borde. */
var volUid = 0;
function volGroup(content, x, y, w, h, strength) {
  if (!content) return content || "";
  var id = "vol" + (++volUid), a = strength || 1;
  var maskContent = content.replace(/ id="[^"]*"/g, "");
  return '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#ffffff" stop-opacity="' + (0.32 * a).toFixed(3) + '"/>' +
    '<stop offset=".38" stop-color="#ffffff" stop-opacity="' + (0.04 * a).toFixed(3) + '"/>' +
    '<stop offset=".72" stop-color="#173f5f" stop-opacity="' + (0.05 * a).toFixed(3) + '"/>' +
    '<stop offset="1" stop-color="#173f5f" stop-opacity="' + (0.30 * a).toFixed(3) + '"/></linearGradient>' +
    '<filter id="' + id + 'f" x="-5%" y="-5%" width="110%" height="110%">' +
    '<feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>' +
    '<mask id="' + id + 'm" maskUnits="userSpaceOnUse" x="' + x + '" y="' + y +
    '" width="' + w + '" height="' + h + '"><g filter="url(#' + id + 'f)">' +
    maskContent + '</g></mask></defs>' + content +
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
    '" fill="url(#' + id + 'g)" mask="url(#' + id + 'm)" pointer-events="none"/>';
}
/* El mismo volumen para un SVG entero (muebles y objetos del
   nido). El tiovivo queda fuera: sus caballitos los mueve el
   bucle y duplicarlos en la máscara rompería su giro. */
function volumeSVG(html, strength) {
  if (!html || html.indexOf("carousel-horse") >= 0 ||
      html.indexOf("clock-hand") >= 0) return html;
  var m = /^<svg viewBox="0 0 ([\d.]+) ([\d.]+)"[^>]*>([\s\S]*)<\/svg>$/.exec(html);
  if (!m) return html;
  return html.slice(0, html.indexOf(">") + 1) +
    volGroup(m[3], 0, 0, Number(m[1]), Number(m[2]), strength || 0.9) + "</svg>";
}
function starPoints(cx, cy, rOut, rIn) {
  var pts = [];
  for (var i = 0; i < 10; i++) {
    var r = i % 2 ? rIn : rOut, a = -Math.PI / 2 + i * Math.PI / 5;
    pts.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
  }
  return pts.join(" ");
}

/* ---------- Ropa del cuerpo (ranura «body») ----------
   Rehecha en la v2.23.0 a medida de El aletitas (cuerpo de
   y=25 a y=125, barriga ovalada centrada en y=97): la prenda
   abraza los hombros y el pecho siguiendo la curva redonda,
   pero el dobladillo se curva hacia arriba en el centro y
   deja la barriga a la vista, como la ropa de un pingüino de
   verdad. Ya no es un bloque que tapa el cuerpo entero: se
   ven la barriga, las aletas enteras (mangas cortitas solo
   sobre el hombro) y las patitas. De espaldas baja un poco
   más, sin tapar la colita. Quieto, caminando, bailando o
   sentado, la prenda va pegada al cuerpo y con su volumen. */
function garmentPath(back) {
  return back
    ? "M33 64 Q60 72 87 64 C94 76 96 94 92 108 Q76 114.5 60 115 Q44 114.5 28 108 C24 94 26 76 33 64 Z"
    : "M34 66 Q60 79 86 66 C93 76 95.5 90 92 103 Q77 95.5 60 96.5 Q43 95.5 28 103 C24.5 90 27 76 34 66 Z";
}
function garmentHem(fill, back) {
  return back
    ? '<path d="M28.5 101 Q44 108 60 108.5 Q76 108 91.5 101 L92 108 Q76 114.5 60 115 Q44 114.5 28 108 Z" fill="' + fill + '"/>'
    : '<path d="M28.5 96.5 Q43 89.5 60 90.5 Q77 89.5 91.5 96.5 L92 103 Q77 95.5 60 96.5 Q43 95.5 28 103 Z" fill="' + fill + '"/>';
}
function garmentOutline(back) {
  return '<path d="' + garmentPath(back) + '" fill="none" stroke="' + INK +
    '" stroke-width="3.4" stroke-linejoin="round"/>';
}
function bodyClothesSVG(id, back) {
  if (!id) return "";
  function base(fill) {
    return '<path d="' + garmentPath(back) + '" fill="' + fill + '" stroke="' + INK +
      '" stroke-width="3.4" stroke-linejoin="round"/>';
  }
  function collar(fill) {
    return back
      ? '<path d="M42 67.5 Q60 73 78 67.5 L77 73.5 Q60 78.5 43 73.5 Z" fill="' + fill +
        '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>'
      : '<path d="M42 71.5 Q60 80 78 71.5 L76.5 77.5 Q60 85.5 43.5 77.5 Z" fill="' + fill +
        '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>';
  }
  var s = "";
  var season = SEASONAL_ACC[id];
  if (season && season.shape === "xmasdress") {
    /* Vestido de Navidad: falda amplia, borde y cuello de
       nieve, cinturón dorado y copitos bordados */
    var xskirt = "M36 70 Q60 79 84 70 L93 96 Q97 104 93 108 Q76 113 60 113.5 Q44 113 27 108 Q23 104 27 96 Z";
    s += '<path d="M38 73 L40 62.5 L46.5 64 L45.5 74.5 Z M82 73 L80 62.5 L73.5 64 L74.5 74.5 Z" fill="' +
      shadeHex(season.c1, 0.82) + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="' + xskirt + '" fill="' + season.c1 + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M30.5 86 Q60 79.5 89.5 86 L91.5 93 Q60 86.5 28.5 93 Z" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<rect x="53" y="83.5" width="14" height="9" rx="2.5" fill="none" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<circle cx="40" cy="100" r="3" fill="#ffffff"/><circle cx="60" cy="104" r="3" fill="#ffffff"/>' +
      '<circle cx="80" cy="100" r="3" fill="#ffffff"/><circle cx="50" cy="97" r="2.2" fill="#ffe9a8"/>' +
      '<circle cx="70" cy="97" r="2.2" fill="#ffe9a8"/>' +
      '<path d="M27.5 104.5 Q34 109.5 41 105.5 Q48 110.5 55 107 Q60 110 65 107 Q72 110.5 79 105.5 Q86 109.5 92.5 104.5 L93 108 Q76 113 60 113.5 Q44 113 27 108 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>';
    if (!back) {
      s += '<path d="M43 74.5 Q60 82.5 77 74.5 Q72 82 66.5 79.5 Q60 84 53.5 79.5 Q48 82 43 74.5 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
    } else {
      s += '<ellipse cx="47" cy="89.5" rx="11" ry="6.6" transform="rotate(-22 47 89.5)" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<ellipse cx="73" cy="89.5" rx="11" ry="6.6" transform="rotate(22 73 89.5)" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<circle cx="60" cy="90.5" r="4.8" fill="' + season.c1 + '" stroke="' + INK + '" stroke-width="2.4"/>';
    }
    s += '<path d="' + xskirt + '" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>';
  } else if (season && season.shape === "xmassuit") {
    /* Traje de Navidad: solapas, camisa, pajarita y pañuelo */
    s += base(season.c1) + garmentHem(shadeHex(season.c1, 0.75), back);
    if (back) {
      s += '<path d="M60 71 V106" stroke="' + shadeHex(season.c1, 0.7) + '" stroke-width="3.4"/>' +
        '<path d="M37 80 Q60 74 83 80" fill="none" stroke="' + shadeHex(season.c1, 1.35) + '" stroke-width="3"/>';
    } else {
      s += '<path d="M45.5 69.5 Q60 78 74.5 69.5 L65.5 99.5 Q60 102 54.5 99.5 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M47 70 L38 82 L50 88 L55 75 Z M73 70 L82 82 L70 88 L65 75 Z" fill="' +
        shadeHex(season.c1, 0.72) + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<polygon points="60,77.5 49.5,72.5 49.5,82.5" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<polygon points="60,77.5 70.5,72.5 70.5,82.5" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<circle cx="60" cy="77.5" r="3.2" fill="#a31f30" stroke="' + INK + '" stroke-width="2.2"/>' +
        '<path d="M77 88 l8 -3.2 v7 h-8 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>';
    }
    s += garmentOutline(back);
  } else if (season && season.shape === "seasonbody") {
    /* Prenda única de cada mes: abrigo con capucha, vestido de
       corazones, peto, chubasquero, camisa de margaritas,
       camiseta de sol, chaleco, pijama, poncho, disfraz de
       calabaza, jersey de chocolate o jersey del árbol. */
    var mot = season.motif;
    if (mot === "snow" || mot === "mug") {
      s += '<path d="M35 76 C31 62 44 54 60 54 C76 54 89 62 85 76 C81 68 71 64 60 64 C49 64 39 68 35 76 Z" fill="' +
        shadeHex(season.c1, 0.8) + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>';
    }
    if (mot === "heart" || mot === "daisy") {
      var skirtS = "M36 70 Q60 79 84 70 L93 96 Q97 104 93 108 Q76 113 60 113.5 Q44 113 27 108 Q23 104 27 96 Z";
      s += '<path d="M38 73 L40 62.5 L46.5 64 L45.5 74.5 Z M82 73 L80 62.5 L73.5 64 L74.5 74.5 Z" fill="' +
        shadeHex(season.c1, 0.82) + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="' + skirtS + '" fill="' + season.c1 + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<path d="M30.5 86 Q60 79.5 89.5 86 L91.5 93 Q60 86.5 28.5 93 Z" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        motifSVG(mot, 42, 100, 7, "#ffffff", season.c2) + motifSVG(mot, 60, 103, 8, "#ffffff", season.c2) +
        motifSVG(mot, 78, 100, 7, "#ffffff", season.c2) +
        '<path d="' + skirtS + '" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>';
    } else if (mot === "leaf") {
      s += base(season.c1) +
        '<path d="M60 68 L94 98 Q77 105 60 101 Q43 105 26 98 Z" fill="' + shadeHex(season.c1, 0.85) +
        '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M34 101 v6 M47 104 v6 M60 102.5 v6 M73 104 v6 M86 101 v6" stroke="' + season.c2 +
        '" stroke-width="3.4" stroke-linecap="round"/>' +
        motifSVG(mot, 44, 90, 8, season.c2, "#8a5a2b") + motifSVG(mot, 76, 90, 8, "#ffd93b", "#8a5a2b") +
        motifSVG(mot, 60, 82, 9, "#ffffff", season.c2) + garmentOutline(back);
    } else if (mot === "pumpkin") {
      s += base(season.c1) +
        '<path d="M43 72 Q36 88 42 101 M77 72 Q84 88 78 101 M60 76 V97" fill="none" stroke="#c96a12" stroke-width="3.4"/>' +
        (back ? motifSVG(mot, 60, 92, 13, "#ffd93b", season.c2)
              : '<polygon points="45,84 54,84 49.5,92" fill="#7a3c00"/><polygon points="66,84 75,84 70.5,92" fill="#7a3c00"/>' +
                '<path d="M44 97 Q51 92 57 97 Q63 92 69 97 Q73 93 76 98 Q60 105 44 98 Z" fill="#7a3c00"/>') +
        '<path d="M52 71 Q56 61 66 63 Q62 70 64 74 Q57 76 52 71 Z" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        garmentOutline(back);
    } else {
      s += base(season.c1) + garmentHem(season.c2, back);
      if (mot === "sprout") {
        s += '<path d="M40 68 L47 68 L47 84 M80 68 L73 68 L73 84" fill="none" stroke="' + season.c2 + '" stroke-width="6.5"/>' +
          '<rect x="47" y="84" width="26" height="17" rx="5" fill="' + shadeHex(season.c1, 0.85) + '" stroke="' + INK + '" stroke-width="2.8"/>' +
          motifSVG(mot, 60, 92.5, 8, "#ffffff", season.c2) +
          '<circle cx="43.5" cy="83" r="3.4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>' +
          '<circle cx="76.5" cy="83" r="3.4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>';
      } else if (mot === "drop") {
        s += '<path d="M60 76 V97" stroke="' + shadeHex(season.c1, 0.72) + '" stroke-width="4"/>' +
          '<circle cx="52.5" cy="84" r="2.9" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="2"/>' +
          '<circle cx="52.5" cy="93" r="2.9" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="2"/>' +
          motifSVG(mot, 75, 87, 8, "#ffffff", season.c1) + motifSVG(mot, 43, 88, 6.5, "#bdeffd", season.c1);
      } else if (mot === "firework") {
        s += '<path d="M45.5 69.5 Q60 78 74.5 69.5 L65.5 99.5 Q60 102 54.5 99.5 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
          motifSVG(mot, 40, 90, 9, season.c2, "#ff5d8f") + motifSVG(mot, 80, 90, 9, "#ff5d8f", season.c2) +
          motifSVG(mot, 60, 87, 7.5, season.c1, season.c2);
      } else if (mot === "star") {
        s += '<path d="M60 76 V97" stroke="' + season.c2 + '" stroke-width="3.4" stroke-dasharray="1 7" stroke-linecap="round"/>' +
          motifSVG(mot, 43, 86, 7.5, season.c2, "#ffffff") + motifSVG(mot, 77, 86, 7.5, "#ffffff", season.c2) +
          motifSVG(mot, 60, 94, 8.5, season.c2, season.c1) +
          '<path d="M81 97 a6.5 6.5 0 1 1 -5.5 -9.5 a5.2 5.2 0 1 0 5.5 9.5 Z" fill="#fff3b0"/>';
      } else {
        /* snow, sun, mug, tree: emblema grande y patrón del mes */
        s += motifSVG(mot, 60, 91, 11.5, "#ffffff", season.c2) +
          motifSVG(mot, 39, 84, 6.5, season.c2, "#ffffff") +
          motifSVG(mot, 81, 84, 6.5, season.c2, "#ffffff");
        if (mot === "tree")
          s += '<path d="M32 80 Q46 89 60 82 Q74 89 88 80" fill="none" stroke="#ffd93b" stroke-width="3" stroke-linecap="round"/>' +
            '<circle cx="43" cy="84.5" r="2.6" fill="#e63946"/><circle cx="60" cy="83.5" r="2.6" fill="#5db2f0"/><circle cx="77" cy="84.5" r="2.6" fill="#ff8fab"/>';
        if (mot === "sun")
          s += '<path d="M26 88 Q60 95 94 88 L95 93.5 Q60 100.5 25 93.5 Z" fill="' + season.c2 + '"/>';
      }
      s += '<path d="M41 ' + (back ? "67" : "70") + ' Q60 ' + (back ? "73.5" : "78.5") + ' 79 ' + (back ? "67" : "70") +
        ' L78 76 Q60 82.5 42 76 Z" fill="' + season.c2 + '" stroke="' + INK +
        '" stroke-width="2.8" stroke-linejoin="round"/>' + garmentOutline(back);
    }
  } else if (id === "camiseta-rayas") {
    s += base("#2a9d8f") +
      '<path d="M26 84 Q60 91 94 84 L95 90 Q60 97 25 90 Z" fill="#ffffff"/>' +
      '<path d="M28 96.5 Q43 89.5 60 90.5 Q77 89.5 92 96.5 L92 103 Q77 95.5 60 96.5 Q43 95.5 28 103 Z" fill="#ffd93b"/>' +
      collar("#21867a") + garmentOutline(back);
  } else if (id === "jersey-lana") {
    s += base("#e63946") + garmentHem("#c92a3a", back) +
      '<path d="M40 ' + (back ? "105" : "93") + ' Q60 ' + (back ? "110" : "97") + ' 80 ' + (back ? "105" : "93") +
      '" fill="none" stroke="#a31f30" stroke-width="2.6" stroke-linecap="round"/>';
    [43, 60, 77].forEach(function (cx, i) {
      s += '<polygon points="' + cx + ',80 ' + (cx + 6.5) + ',88.5 ' + cx + ',97 ' + (cx - 6.5) +
        ',88.5" fill="' + (i === 1 ? "#ffd93b" : "#fff3b0") + '" stroke="#a31f30" stroke-width="2.2" stroke-linejoin="round"/>';
    });
    /* Cuello alto de lana, pegado bajo el pico */
    s += '<path d="M41 ' + (back ? "67" : "70") + ' Q60 ' + (back ? "73.5" : "78.5") + ' 79 ' + (back ? "67" : "70") +
      ' L78 76 Q60 82.5 42 76 Z" fill="#c92a3a" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<path d="M50 72.5 V77.5 M60 74.5 V79.5 M70 72.5 V77.5" stroke="#a31f30" stroke-width="2.6" stroke-linecap="round"/>' +
      garmentOutline(back);
  } else if (id === "sudadera") {
    if (!back) {
      /* Capucha caída tras el cuello, sin tapar la cara */
      s += '<path d="M38 75 C35 63 46 57 60 57 C74 57 85 63 82 75 C78 68 70 64.5 60 64.5 C50 64.5 42 68 38 75 Z" fill="#7c4dbd" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M41 66 Q60 59 79 66" fill="none" stroke="#9b72cf" stroke-width="3.4" stroke-linecap="round"/>';
    }
    s += base("#9b72cf") + garmentHem("#7c4dbd", back);
    if (back) {
      /* La capucha, recogida sobre la espalda */
      s += '<path d="M40 70 Q60 62 80 70 Q78 89 60 91 Q42 89 40 70 Z" fill="#7c4dbd" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M47 73 Q60 68 73 73 Q71 83 60 84 Q49 83 47 73 Z" fill="#6d3fb0"/>';
    } else {
      s += '<path d="M52 78 L49 88 M68 78 L71 88" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round"/>' +
        '<circle cx="49" cy="90" r="2.8" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>' +
        '<circle cx="71" cy="90" r="2.8" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>' +
        '<path d="M45 89 H75 L71.5 99.5 Q60 102 48.5 99.5 Z" fill="#7c4dbd" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M45 89 L51 94.5 M75 89 L69 94.5" stroke="#5e3496" stroke-width="2.6" stroke-linecap="round"/>';
    }
    s += garmentOutline(back);
  } else if (id === "vestido-fiesta" || id === "vestido-azul") {
    var dMain = id === "vestido-azul" ? "#3a86d8" : "#ff5d8f";
    var dDark = id === "vestido-azul" ? "#2563a8" : "#e6396b";
    var skirt = "M36 70 Q60 79 84 70 L93 96 Q97 104 93 108 Q76 113 60 113.5 Q44 113 27 108 Q23 104 27 96 Z";
    /* Tirantes sobre los hombros */
    s += '<path d="M38 73 L40 62.5 L46.5 64 L45.5 74.5 Z M82 73 L80 62.5 L73.5 64 L74.5 74.5 Z" fill="' + dDark + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="' + skirt + '" fill="' + dMain + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M30.5 86 Q60 79.5 89.5 86 L91.5 93 Q60 86.5 28.5 93 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<circle cx="40" cy="100" r="3.2" fill="#ffffff" opacity=".92"/><circle cx="60" cy="104" r="3.2" fill="#ffffff" opacity=".92"/>' +
      '<circle cx="80" cy="100" r="3.2" fill="#ffffff" opacity=".92"/><circle cx="50" cy="97" r="2.6" fill="#ffe3ec"/>' +
      '<circle cx="70" cy="97" r="2.6" fill="#ffe3ec"/>' +
      '<path d="M28 104.5 Q35 109.5 42 105.5 Q49 110.5 56 107 Q60 110 64 107 Q71 110.5 78 105.5 Q85 109.5 92 104.5" fill="none" stroke="' + dDark + '" stroke-width="3.4" stroke-linecap="round"/>';
    if (back) {
      /* Lazo grande en la cintura, por detrás */
      s += '<ellipse cx="47" cy="89.5" rx="11" ry="6.6" transform="rotate(-22 47 89.5)" fill="' + dDark + '" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<ellipse cx="73" cy="89.5" rx="11" ry="6.6" transform="rotate(22 73 89.5)" fill="' + dDark + '" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<circle cx="60" cy="90.5" r="4.8" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>';
    } else {
      /* Cuello de encaje blanco siguiendo el escote */
      s += '<path d="M43 74.5 Q60 82.5 77 74.5 Q72 82 66.5 79.5 Q60 84 53.5 79.5 Q48 82 43 74.5 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
    }
    s += '<path d="' + skirt + '" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>';
  } else if (id === "chaqueta-vaquera") {
    s += base("#2b84d8") + garmentHem("#1b6ac9", back);
    if (back) {
      s += '<path d="M30 84 Q60 77 90 84" fill="none" stroke="#ffd93b" stroke-width="2.8" stroke-dasharray="5 4" stroke-linecap="round"/>' +
        '<path d="M60 72 V108" stroke="#1b6ac9" stroke-width="3.4"/>' +
        '<path d="M53 73 V106 M67 73 V106" stroke="#ffd93b" stroke-width="2.4" stroke-dasharray="5 4"/>';
    } else {
      s += '<path d="M45 69.5 Q60 78.5 75 69.5 L66.5 100 Q60 102.5 53.5 100 Z" fill="#fff3b0" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M46 70 L37 81 L48.5 86.5 L53.5 75 Z M74 70 L83 81 L71.5 86.5 L66.5 75 Z" fill="#1b6ac9" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M46 70 Q60 78 74 70 L72.5 75 Q60 82 47.5 75 Z" fill="#155aab"/>' +
        '<path d="M33.5 89 h12 v9.5 q-6 1.8 -12 0 Z M74.5 89 h12 v9.5 q-6 1.8 -12 0 Z" fill="#1b6ac9" stroke="#ffd93b" stroke-width="2.4" stroke-dasharray="4 3"/>' +
        '<circle cx="51" cy="94.5" r="2.6" fill="#ffd93b" stroke="' + INK + '" stroke-width="2"/>' +
        '<circle cx="69" cy="94.5" r="2.6" fill="#ffd93b" stroke="' + INK + '" stroke-width="2"/>';
    }
    s += garmentOutline(back);
  } else if (id === "chaqueta-agente") {
    s += base("#22303c") + garmentHem("#14181f", back);
    if (back) {
      s += '<path d="M60 71 V106" stroke="#14181f" stroke-width="3.4"/>' +
        '<polygon points="' + starPoints(60, 90, 12, 5.5) + '" fill="#ffd93b" stroke="#a86e04" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M37 80 Q60 74 83 80" fill="none" stroke="#3d4c5c" stroke-width="3"/>';
    } else {
      s += '<path d="M45.5 69.5 Q60 78 74.5 69.5 L65.5 99.5 Q60 102 54.5 99.5 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M47 70 L38 82 L50 88 L55 75 Z M73 70 L82 82 L70 88 L65 75 Z" fill="#14181f" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<polygon points="60,76 55.5,79.5 57.5,97 60,100.5 62.5,97 64.5,79.5" fill="#274b63" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M60 76 l5.4 2 v4.4 q0 4.8-5.4 7 q-5.4-2.2-5.4-7 V78 Z" fill="#ffd93b" stroke="#a86e04" stroke-width="2.2" stroke-linejoin="round" transform="translate(17 8)"/>' +
        '<path d="M33.5 92 h11 v8.5 q-5.5 1.6-11 0 Z" fill="#14181f" stroke="#3d4c5c" stroke-width="2.2"/>';
    }
    s += garmentOutline(back);
  } else if (id === "traje-elegante" || id === "traje-noche") {
    var sMain = id === "traje-noche" ? "#1d3557" : "#334155";
    var sDark = id === "traje-noche" ? "#12233c" : "#1e293b";
    var sBow = id === "traje-noche" ? "#ffd93b" : "#e63946";
    s += base(sMain) + garmentHem(sDark, back);
    if (back) {
      s += '<path d="M60 71 V104" stroke="' + sDark + '" stroke-width="3.4"/>' +
        '<path d="M52 104 L60 112 L68 104" fill="none" stroke="' + sDark + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M37 80 Q60 74 83 80" fill="none" stroke="' + shadeHex(sMain, 1.4) + '" stroke-width="3"/>';
    } else {
      s += '<path d="M45.5 69.5 Q60 78 74.5 69.5 L65.5 99.5 Q60 102 54.5 99.5 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M47 70 L38 82 L50 88 L55 75 Z M73 70 L82 82 L70 88 L65 75 Z" fill="' + sDark + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<polygon points="60,77.5 49.5,72.5 49.5,82.5" fill="' + sBow + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<polygon points="60,77.5 70.5,72.5 70.5,82.5" fill="' + sBow + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<circle cx="60" cy="77.5" r="3.2" fill="' + shadeHex(sBow, 0.8) + '" stroke="' + INK + '" stroke-width="2.2"/>' +
        '<path d="M77 88 l8 -3.2 v7 h-8 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>';
    }
    s += garmentOutline(back);
  }
  /* Volumen de la prenda (v2.23.0): la misma luz del cuerpo
     (arriba a la izquierda, sombra a la derecha), pliegues
     suaves y la sombrita que el dobladillo echa sobre la
     barriga, para que la ropa se lea puesta y ceñida */
  if (s) {
    s = volGroup(s, 20, 52, 80, 68, 0.85);
    if (!back)
      s += '<path d="M34 104.5 Q47 98 60 98.5 Q73 98 86 104.5 Q74 109 60 109.5 Q46 109 34 104.5 Z" fill="rgba(23,63,95,.13)"/>';
  }
  return s;
}
/* Mangas cortas sobre el arranque de las aletas: la prenda
   «abraza» la aleta y la punta queda fuera, bien visible.
   El vestido lleva tirantes en vez de mangas. */
function bodySleevesSVG(id) {
  var cols = {
    "camiseta-rayas": ["#2a9d8f", "#ffffff"],
    "jersey-lana": ["#e63946", "#c92a3a"],
    sudadera: ["#9b72cf", "#7c4dbd"],
    "chaqueta-vaquera": ["#2b84d8", "#1b6ac9"],
    "traje-elegante": ["#334155", "#1e293b"],
    "traje-noche": ["#1d3557", "#12233c"],
    "chaqueta-agente": ["#22303c", "#14181f"]
  }[id];
  if (!cols) {
    var season = SEASONAL_ACC[id];
    if (season && (season.shape === "seasonbody" || season.shape === "xmassuit"))
      cols = [season.c1, shadeHex(season.c1, 0.75)];
  }
  if (!cols) return "";
  /* Manguita corta solo sobre el hombro de la aleta: la aleta
     sale entera por debajo y por fuera, bien visible de frente
     y de espaldas, y la manga lleva su luz y su sombra */
  return volGroup(
    '<path d="M36.5 56 C30 54.5 23.5 59.5 22.5 67.5 C26.5 72.5 33 72 35.8 67 C38 62.8 38.3 58.2 36.5 56 Z" fill="' + cols[0] +
    '" stroke="' + INK + '" stroke-width="3.1" stroke-linejoin="round"/>' +
    '<path d="M83.5 56 C90 54.5 96.5 59.5 97.5 67.5 C93.5 72.5 87 72 84.2 67 C82 62.8 81.7 58.2 83.5 56 Z" fill="' + cols[0] +
    '" stroke="' + INK + '" stroke-width="3.1" stroke-linejoin="round"/>' +
    '<path d="M23.5 66 Q29.5 71 35 68 L35.8 72.5 Q29 76 24.5 71 Z" fill="' + cols[1] + '"/>' +
    '<path d="M96.5 66 Q90.5 71 85 68 L84.2 72.5 Q91 76 95.5 71 Z" fill="' + cols[1] + '"/>',
    16, 52, 88, 30, 0.9);
}

/* ---------- Manos (ranura «hands», v2.14.0) ----------
   Cosas graciosas llevadas en la aleta derecha: el objeto va
   dentro del grupo del brazo (.wing-arm-r) y gira con la
   aleta al saludar, bailar, caminar o sentarse, agarrado en
   (104,97) por la manita visible de handGripSVG. De frente y
   de espaldas se ve igual, asomando por el costado. */
function handItemSVG(id) {
  if (!id) return "";
  var s = "";
  var season = SEASONAL_ACC[id];
  if (season && season.shape === "seasonhand") {
    /* Objeto único de cada mes en la aleta */
    var hm = season.motif;
    if (hm === "drop") {
      s += '<path d="M102 104 V76 Q102 68 109 70" fill="none" stroke="' + INK + '" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="M74 78 A30 24 0 0 1 130 78 Q120 71 111 78 Q102 71 93 78 Q84 71 74 78 Z" fill="' + season.c1 + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<path d="M93 78 A20 24 0 0 1 102 56 A20 24 0 0 1 111 78 Q102 71 93 78 Z" fill="' + season.c2 + '"/>' +
        motifSVG("drop", 86, 68, 6, "#ffffff", season.c1) + motifSVG("drop", 118, 68, 6, "#ffffff", season.c1);
    } else if (hm === "sprout") {
      s += '<path d="M88 92 H116 L112 116 Q102 120 92 116 Z" fill="#c96f4a" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<rect x="85" y="84" width="34" height="10" rx="4" fill="#e08a5a" stroke="' + INK + '" stroke-width="3"/>' +
        motifSVG("sprout", 102, 66, 17, "#7ed957", "#ff8fab");
    } else if (hm === "daisy") {
      s += '<path d="M102 108 L90 76 M102 108 L102 70 M102 108 L114 76" stroke="#2e8b57" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M92 100 Q102 94 112 100 L108 112 Q102 115 96 112 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
        motifSVG("daisy", 88, 68, 12, "#ffd93b", "#f28c28") + motifSVG("daisy", 102, 58, 13, "#ffd93b", "#f28c28") +
        motifSVG("daisy", 116, 68, 12, "#ffd93b", "#f28c28");
    } else if (hm === "sun") {
      s += '<polygon points="92,96 112,96 102,120" fill="#e0a458" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M95 102 L109 102 M97 109 L107 109" stroke="#b97a3a" stroke-width="2.4"/>' +
        '<circle cx="93" cy="88" r="10" fill="#ff8fab" stroke="' + INK + '" stroke-width="3"/>' +
        '<circle cx="111" cy="88" r="10" fill="#bdeffd" stroke="' + INK + '" stroke-width="3"/>' +
        '<circle cx="102" cy="78" r="10.5" fill="#fff3d6" stroke="' + INK + '" stroke-width="3"/>' +
        motifSVG("sun", 102, 78, 7.5, season.c1, season.c2);
    } else if (hm === "firework") {
      s += '<path d="M96 116 L108 78" stroke="#8a5a2b" stroke-width="5.5" stroke-linecap="round"/>' +
        motifSVG("firework", 112, 62, 19, "#ff5d8f", "#ffd93b") +
        '<circle cx="92" cy="48" r="3" fill="#5db2f0"/><circle cx="122" cy="88" r="3" fill="#7ed957"/>';
    } else if (hm === "star") {
      s += '<path d="M84 104 Q96 84 106 70" fill="none" stroke="#5db2f0" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M92 110 Q101 92 109 78" fill="none" stroke="#ff8fab" stroke-width="4" stroke-linecap="round"/>' +
        motifSVG("star", 112, 60, 17, season.c2, season.c1);
    } else if (hm === "mug") {
      s += motifSVG("mug", 102, 88, 24, season.c1, season.c2);
    } else if (hm === "tree") {
      s += '<path d="M98 118 V66 a11 11 0 0 1 22 0 v6" fill="none" stroke="#ffffff" stroke-width="13" stroke-linecap="round"/>' +
        '<path d="M98 118 V66 a11 11 0 0 1 22 0 v6" fill="none" stroke="#e63946" stroke-width="13" stroke-dasharray="9 10" stroke-linecap="round"/>' +
        '<path d="M98 118 V66 a11 11 0 0 1 22 0 v6" fill="none" stroke="' + INK + '" stroke-width="2" opacity=".35"/>';
    } else if (hm === "pumpkin") {
      s += '<path d="M102 66 Q102 54 112 52" fill="none" stroke="#8a5a2b" stroke-width="4.4" stroke-linecap="round"/>' +
        motifSVG("pumpkin", 102, 90, 24, season.c1, season.c2) +
        '<ellipse cx="102" cy="90" rx="26" ry="22" fill="none" stroke="#ffd93b" stroke-width="3" stroke-dasharray="4 7" opacity=".8"/>';
    } else {
      s += '<path d="M95.5 115 L108 84" stroke="#8a5a2b" stroke-width="6.5" stroke-linecap="round"/>' +
        motifSVG(hm, 110, 66, 19, season.c1, season.c2);
    }
  } else if (id === "globo-rojo") {
    s += '<path d="M102 104 C96 90 109 78 103 59" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<ellipse cx="103" cy="40" rx="15" ry="18" fill="#e63946" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<ellipse cx="97.5" cy="32" rx="4.6" ry="7.5" transform="rotate(-18 97.5 32)" fill="#ffb3c1"/>' +
      '<polygon points="103,57 98.5,63 107.5,63" fill="#c92a3a" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
  } else if (id === "espada-pirata") {
    s += '<polygon points="100,102 108.5,97.5 118,58 111.5,55 102.5,94" fill="#dbe7f3" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M106 95 L114.5 61" stroke="#9fc6e8" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M93.5 97.5 L110.5 108.5" stroke="#f5b921" stroke-width="6.5" stroke-linecap="round"/>' +
      '<path d="M102 104 L95 114" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="93.5" cy="115.5" r="4.2" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>';
  } else if (id === "helado-maiz") {
    s += '<polygon points="93,101 111,101 102,123" fill="#e0a458" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M96.5 106 L107.5 106 M98.5 112 L105.5 112 M97 102 L104 118 M107 102 L100 118" stroke="#b97a3a" stroke-width="2.2"/>' +
      '<circle cx="94" cy="94" r="9.5" fill="#ff8fab" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="110" cy="94" r="9.5" fill="#fff3d6" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="102" cy="85" r="9" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M97 82 l3 3 M106 80 l-3 3 M92 92 l3.4 1.4 M110 90 l-3.4 1.4" stroke="#e6396b" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="102" cy="73.5" r="4.4" fill="#e63946" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<path d="M102 70 Q106 64 110 63" fill="none" stroke="#2e8b57" stroke-width="2.8" stroke-linecap="round"/>';
  } else if (id === "libro-cuentos") {
    s += '<g transform="rotate(-13 102 104)">' +
      '<rect x="87" y="76" width="31" height="40" rx="4.5" fill="#1f6e4a" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<rect x="92" y="80.5" width="22.5" height="31" rx="2.5" fill="#fff8e6"/>' +
      '<path d="M96 88 h15 M96 94.5 h15 M96 101 h10" stroke="#c9b58c" stroke-width="2.6" stroke-linecap="round"/>' +
      '<polygon points="' + starPoints(103, 84.5, 5.4, 2.4) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M110 76 v13 l-3.4 -3 -3.4 3 V76 Z" fill="#e63946" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/></g>';
  } else if (id === "cazamariposas") {
    s += '<path d="M102 104 L92.5 119" stroke="#8a5a2b" stroke-width="6.5" stroke-linecap="round"/>' +
      '<ellipse cx="104" cy="75" rx="14.5" ry="21" transform="rotate(16 104 75)" fill="rgba(189,239,255,.55)" stroke="#9b72cf" stroke-width="4"/>' +
      '<path d="M96 60 Q104 75 112 90 M112 60 Q104 75 96 90 M91 75 H117" fill="none" stroke="#c3a6e8" stroke-width="2.2"/>' +
      '<ellipse cx="98" cy="68" rx="6" ry="4.4" transform="rotate(-30 98 68)" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<ellipse cx="110" cy="68" rx="6" ry="4.4" transform="rotate(30 110 68)" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<ellipse cx="104" cy="71" rx="2.6" ry="5.4" fill="#6d4fa1"/>';
  } else if (id === "escudo-pollito") {
    s += '<path d="M87.5 73 Q102 66.5 116.5 73 L116.5 91 Q116.5 108 102 116.5 Q87.5 108 87.5 91 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M92.5 77.5 Q102 73 111.5 77.5 L111.5 90.5 Q111.5 103 102 109.5 Q92.5 103 92.5 90.5 Z" fill="#fff3d6" stroke="#f5b921" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="97" cy="89" r="2.7" fill="' + INK + '"/><circle cx="107" cy="89" r="2.7" fill="' + INK + '"/>' +
      '<path d="M97.5 94.5 Q102 92.5 106.5 94.5 Q105 99 102 99.4 Q99 99 97.5 94.5 Z" fill="#f59e0b" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M98 80 Q100 74 104 79" fill="none" stroke="#f5b921" stroke-width="3" stroke-linecap="round"/>';
  } else if (id === "varita-magica") {
    s += '<path d="M95.5 115 L109.5 77" stroke="#8a5a2b" stroke-width="6.5" stroke-linecap="round"/>' +
      '<path d="M99 103 L104 90" stroke="#ffd93b" stroke-width="3" stroke-linecap="round"/>' +
      '<polygon points="' + starPoints(112, 65, 13.5, 6) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="112" cy="65" r="3.2" fill="#ff8fab"/>' +
      '<path d="M94 58 v9 M89.5 62.5 h9 M118 84 v8 M114 88 h8" stroke="#ff8fab" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="99" cy="44" r="2.8" fill="#5db2f0"/><circle cx="118" cy="47" r="2.4" fill="#7ed957"/>';
  }
  return s ? '<g class="hand-item"><g transform="translate(2 -7)">' +
    volGroup(s, 70, 34, 66, 94, 0.8) + "</g></g>" : "";
}

/* La manita: punta de aleta con deditos de pluma cerrados
   sobre el mango, en el color del ala y con sombra de
   contacto, para que el objeto se vea agarrado y no flotando */
function handGripSVG(c, dark) {
  return '<ellipse cx="104" cy="99" rx="11" ry="8.6" transform="rotate(-18 104 99)"' +
    ' fill="rgba(23,63,95,.25)"/>' +
    '<ellipse cx="95.5" cy="91.5" rx="5.2" ry="7.4" transform="rotate(-32 95.5 91.5)"' +
    ' fill="' + c.wing + '" stroke="' + INK + '" stroke-width="3"/>' +
    '<ellipse cx="104" cy="97" rx="10.5" ry="8.2" transform="rotate(-18 104 97)"' +
    ' fill="' + c.wing + '" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<path d="M97 92.5 Q103 89.5 109.5 92 M96.5 97.5 Q103 94.8 110 97.2' +
    ' M98 102 Q103.5 99.8 108.5 101.6" fill="none" stroke="' + dark +
    '" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>' +
    '<path d="M98 90.8 Q103 88.4 108 90.2" fill="none" stroke="#ffffff"' +
    ' stroke-width="2.6" stroke-linecap="round" opacity=".5"/>';
}

/* ---------- Objetos de espalda (ranura «back») ----------
   Dos capas: la de detrás del cuerpo (asoma por los lados de
   frente; alas y capa se ven siempre) y la de encima (correas y
   broche de frente; mochila, cohete o capa enteros de espaldas,
   sobre la ropa pero bajo las alitas). */
/* ¿Es un objeto de alas? De espaldas se despliega entero
   SOBRE la espalda; de frente asoma por los lados. Las capas
   y el flotador no son alas: van como siempre. */
function isWingBack(id) {
  if (id === "alas-mariposa" || id === "alas-angel") return true;
  var season = SEASONAL_ACC[id];
  return !!(season && season.shape === "seasonback" &&
    ["heart", "pumpkin", "snow", "sprout", "daisy", "star", "tree"]
      .indexOf(season.motif) >= 0);
}
function backBehindSVG(id, back) {
  var s = "";
  var season = SEASONAL_ACC[id];
  if (season && season.shape === "seasonback") {
    /* Espalda única de cada mes, siempre completa */
    var bm = season.motif;
    if (bm === "heart") {
      s += '<path d="M58 86 C30 62 12 46 14 34 C16 22 34 20 44 30 C50 36 56 44 58 52 Z" fill="' + season.c1 + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<path d="M62 86 C90 62 108 46 106 34 C104 22 86 20 76 30 C70 36 64 44 62 52 Z" fill="' + season.c1 + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<path d="M56 104 C36 88 24 78 26 68 C28 59 42 58 49 65 C53 69 55 74 56 78 Z" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M64 104 C84 88 96 78 94 68 C92 59 78 58 71 65 C67 69 65 74 64 78 Z" fill="' + season.c2 + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>';
    } else if (bm === "pumpkin") {
      s += '<path d="M58 72 C42 44 18 32 4 40 C12 48 10 56 4 62 C14 64 16 72 12 80 C24 78 30 86 30 94 C42 90 54 84 58 72 Z" fill="#3a2a4a" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<path d="M62 72 C78 44 102 32 116 40 C108 48 110 56 116 62 C106 64 104 72 108 80 C96 78 90 86 90 94 C78 90 66 84 62 72 Z" fill="#3a2a4a" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<path d="M54 70 C40 54 24 46 10 46 M66 70 C80 54 96 46 110 46" fill="none" stroke="#6d4fa1" stroke-width="3.2" stroke-linecap="round"/>';
    } else if (bm === "snow") {
      s += '<path d="M58 80 L34 34 L44 58 L18 44 L34 68 L8 66 L32 86 L14 100 L44 98 L58 90 Z" fill="#bdeffd" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M62 80 L86 34 L76 58 L102 44 L86 68 L112 66 L88 86 L106 100 L76 98 L62 90 Z" fill="#bdeffd" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M52 74 L34 48 M68 74 L86 48" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round"/>';
    } else if (bm === "sprout" || bm === "daisy") {
      [-1, 1].forEach(function (dir) {
        for (var i = 0; i < 3; i++) {
          var px3 = 60 + dir * (24 + i * 13), py3 = 52 + i * 17;
          s += '<ellipse cx="' + px3 + '" cy="' + py3 + '" rx="19" ry="10.5" transform="rotate(' +
            (dir * (-32 + i * 26)) + ' ' + px3 + ' ' + py3 + ')" fill="' +
            (i % 2 ? season.c2 : season.c1) + '" stroke="' + INK + '" stroke-width="3.2"/>';
        }
      });
    } else if (bm === "sun") {
      s += '<ellipse cx="60" cy="102" rx="52" ry="20" fill="#ff8fab" stroke="' + INK + '" stroke-width="3.6"/>' +
        '<path d="M14 94 Q30 106 44 98 L40 116 Q24 116 14 106 Z M106 94 Q90 106 76 98 L80 116 Q96 116 106 106 Z" fill="#ffffff"/>' +
        '<ellipse cx="60" cy="102" rx="52" ry="20" fill="none" stroke="' + INK + '" stroke-width="3.6"/>';
    } else if (bm === "drop" || bm === "leaf" || bm === "firework" || bm === "mug") {
      if (!back) {
        s += '<path d="M37 68 C12 84 2 108 6 130 Q24 122 42 130 L45 79 Z" fill="' + season.c1 + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
          '<path d="M83 68 C108 84 118 108 114 130 Q96 122 78 130 L75 79 Z" fill="' + season.c1 + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>';
      }
    } else {
      /* star y tree: alas de plumas completas con su motivo */
      s += featherWingsSVG(season.c1, shadeHex(season.c1, 1.25), season.c2) +
        motifSVG(bm, 24, 52, 9, season.c2, "#ffffff") + motifSVG(bm, 96, 52, 9, season.c2, "#ffffff");
    }
  } else if (id === "backpack" && !back) {
    s += '<rect x="12" y="56" width="96" height="62" rx="24" fill="#2a9d8f" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<rect x="12" y="56" width="96" height="20" rx="10" fill="#21867a"/>';
  } else if (id === "mochila-maiz" && !back) {
    s += '<ellipse cx="13" cy="47" rx="10" ry="19" transform="rotate(-30 13 47)" fill="#4caf2e" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="107" cy="47" rx="10" ry="19" transform="rotate(30 107 47)" fill="#6fce7e" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="7" y="56" width="106" height="62" rx="25" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<path d="M15 68 v38 M105 68 v38" stroke="#f5b921" stroke-width="4" stroke-linecap="round"/>';
  } else if (id === "mochila-cohete" && !back) {
    s += '<rect x="7" y="50" width="23" height="60" rx="11.5" fill="#dbe7f3" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<rect x="90" y="50" width="23" height="60" rx="11.5" fill="#dbe7f3" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<path d="M7 62 a11.5 11.5 0 0 1 23 0 Z M90 62 a11.5 11.5 0 0 1 23 0 Z" fill="#e63946"/>' +
      '<polygon points="10,104 2,122 16,116" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<polygon points="110,104 118,122 104,116" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>';
  } else if (id === "mochila-agente" && !back) {
    s += '<rect x="12" y="56" width="96" height="62" rx="24" fill="#22303c" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<rect x="12" y="56" width="96" height="20" rx="10" fill="#14181f"/>' +
      '<path d="M96 58 V34" stroke="#14181f" stroke-width="4.4" stroke-linecap="round"/>' +
      '<circle cx="96" cy="31" r="5.4" fill="#e63946" stroke="' + INK + '" stroke-width="2.6"/>';
  } else if (id === "alas-mariposa") {
    s += '<path d="M58 74 C38 34 8 26 5 46 C2 66 32 82 57 85 Z" fill="#b388e6" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M62 74 C82 34 112 26 115 46 C118 66 88 82 63 85 Z" fill="#b388e6" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M57 90 C30 84 8 92 11 108 C14 124 42 120 58 102 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M63 90 C90 84 112 92 109 108 C106 124 78 120 62 102 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M54 72 C40 52 24 42 12 44 M66 72 C80 52 96 42 108 44 M54 96 C40 94 26 98 18 106 M66 96 C80 94 94 98 102 106" fill="none" stroke="#7c4dbd" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="22" cy="54" r="7" fill="#ffd93b"/><circle cx="98" cy="54" r="7" fill="#ffd93b"/>' +
      '<circle cx="30" cy="106" r="5.5" fill="#ffffff"/><circle cx="90" cy="106" r="5.5" fill="#ffffff"/>';
  } else if (id === "alas-angel") {
    s += featherWingsSVG("#ffffff", "#eef6ff", "#bcd9f2");
  } else if (id === "capa-heroe" && !back) {
    s += '<path d="M37 68 C10 84 -2 110 4 132 Q24 123 42 131 L45 79 Z" fill="#e63946" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M83 68 C110 84 122 110 116 132 Q96 123 78 131 L75 79 Z" fill="#e63946" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M18 87 C10 103 9 117 13 127 M102 87 C110 103 111 117 107 127" fill="none" stroke="#c92a3a" stroke-width="3.4" stroke-linecap="round"/>';
  }
  return volGroup(s, 0, 18, 120, 118, 0.75);
}
function backOverSVG(id, back) {
  var s = "";
  if (!back) {
    /* Correas o broche sobre el pecho, encima de la ropa */
    if (id === "backpack" || id === "mochila-maiz" || id === "mochila-cohete" || id === "mochila-agente") {
      var strap = id === "backpack" ? "#21867a" : id === "mochila-maiz" ? "#4caf2e" : id === "mochila-agente" ? "#14181f" : "#e63946";
      s += '<path d="M35 62 Q31 92 38 116" fill="none" stroke="' + strap + '" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M85 62 Q89 92 82 116" fill="none" stroke="' + strap + '" stroke-width="8" stroke-linecap="round"/>';
      if (id === "mochila-cohete")
        s += '<rect x="51" y="94" width="18" height="11" rx="4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/>';
      if (id === "mochila-agente")
        s += '<polygon points="' + starPoints(60, 99.5, 7, 3.2) + '" fill="#ffd93b" stroke="#a86e04" stroke-width="2.2" stroke-linejoin="round"/>';
    } else if (SEASONAL_ACC[id] && SEASONAL_ACC[id].shape === "seasonback") {
      var harnessS = SEASONAL_ACC[id].c2;
      s += '<path d="M36 66 Q33 92 39 112 M84 66 Q87 92 81 112" fill="none" stroke="' + harnessS + '" stroke-width="5.5" stroke-linecap="round"/>' +
        motifSVG(SEASONAL_ACC[id].motif, 60, 96, 8, harnessS, "#ffffff");
    } else if (id === "alas-mariposa" || id === "alas-angel") {
      var harness = id === "alas-mariposa" ? "#9b72cf" : "#f2c14e";
      s += '<path d="M36 66 Q33 92 39 112 M84 66 Q87 92 81 112" fill="none" stroke="' + harness + '" stroke-width="5.5" stroke-linecap="round"/>';
    } else if (id === "capa-heroe") {
      s += '<path d="M37 83 Q60 96 83 83" fill="none" stroke="#f5b921" stroke-width="4.4" stroke-linecap="round"/>' +
        '<circle cx="37" cy="83" r="5.4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<circle cx="83" cy="83" r="5.4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/>';
    }
    return volGroup(s, 26, 56, 68, 64, 0.8);
  }
  /* De espaldas: el objeto entero, sobre la ropa */
  if (id === "backpack") {
    s += '<rect x="31" y="54" width="58" height="60" rx="17" fill="#2a9d8f" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<path d="M31 74 Q60 88 89 74 L89 62 Q89 54 81 54 L39 54 Q31 54 31 62 Z" fill="#21867a" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="45" y="88" width="30" height="19" rx="8" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="60" cy="80" r="4.5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/>';
  } else if (id === "mochila-agente") {
    s += '<path d="M82 56 V30" stroke="#14181f" stroke-width="4.4" stroke-linecap="round"/>' +
      '<circle cx="82" cy="27" r="5.6" fill="#e63946" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<rect x="31" y="54" width="58" height="60" rx="17" fill="#22303c" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<path d="M31 74 Q60 88 89 74 L89 62 Q89 54 81 54 L39 54 Q31 54 31 62 Z" fill="#14181f" stroke="' + INK + '" stroke-width="3"/>' +
      '<polygon points="' + starPoints(60, 83, 11, 5) + '" fill="#ffd93b" stroke="#a86e04" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<rect x="45" y="96" width="30" height="14" rx="6" fill="#274b63" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<circle cx="53" cy="103" r="3" fill="#7ed957"/><circle cx="63" cy="103" r="3" fill="#ffd93b"/><circle cx="73" cy="103" r="3" fill="#e63946"/>';
  } else if (id === "mochila-maiz") {
    s += '<ellipse cx="42" cy="48" rx="8" ry="15" transform="rotate(-24 42 48)" fill="#4caf2e" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="78" cy="48" rx="8" ry="15" transform="rotate(24 78 48)" fill="#6fce7e" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="31" y="54" width="58" height="60" rx="19" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<path d="M45 58 V110 M60 56 V112 M75 58 V110 M34 72 H86 M33 88 H87 M36 102 H84" stroke="#f5b921" stroke-width="3.4" stroke-linecap="round"/>' +
      '<rect x="45" y="90" width="30" height="17" rx="8" fill="#4caf2e" stroke="' + INK + '" stroke-width="3"/>';
  } else if (id === "mochila-cohete") {
    s += '<rect x="31" y="50" width="21" height="60" rx="10.5" fill="#dbe7f3" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<rect x="68" y="50" width="21" height="60" rx="10.5" fill="#dbe7f3" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<path d="M31 63 a10.5 10.5 0 0 1 21 0 Z M68 63 a10.5 10.5 0 0 1 21 0 Z" fill="#e63946"/>' +
      '<rect x="47" y="58" width="26" height="48" rx="11" fill="#e63946" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<circle cx="60" cy="76" r="8" fill="#bdeffd" stroke="' + INK + '" stroke-width="3"/>' +
      '<polygon points="34,102 24,121 40,114" fill="#f28c28" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<polygon points="86,102 96,121 80,114" fill="#f28c28" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<path d="M38 110 h7 M75 110 h7" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>';
  } else if (id === "alas-mariposa") {
    s += '<ellipse cx="60" cy="90" rx="7.5" ry="17" fill="#6d4fa1" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="60" cy="72" r="5.5" fill="#9b72cf" stroke="' + INK + '" stroke-width="2.6"/>';
  } else if (SEASONAL_ACC[id] && SEASONAL_ACC[id].shape === "seasonback") {
    var seasonB = SEASONAL_ACC[id];
    if (seasonB.motif === "drop" || seasonB.motif === "leaf" ||
        seasonB.motif === "firework" || seasonB.motif === "mug") {
      s += '<path d="M34 72 Q60 62 86 72 C94 94 92 114 84 126 Q72 118 60 126 Q48 118 36 126 C28 114 26 94 34 72 Z" fill="' +
        seasonB.c1 + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
        '<path d="M44 76 C40 94 41 110 45 120 M76 76 C80 94 79 110 75 120" fill="none" stroke="' +
        shadeHex(seasonB.c1, 0.78) + '" stroke-width="3.6" stroke-linecap="round"/>' +
        motifSVG(seasonB.motif, 60, 97, 15, "#ffffff", seasonB.c2);
    } else if (seasonB.motif === "sun") {
      s += '<path d="M10 102 Q60 124 110 102 Q104 120 60 122 Q16 120 10 102 Z" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        motifSVG("sun", 60, 110, 9, seasonB.c1, seasonB.c2);
    } else {
      s += '<path d="M60 66 C51 82 51 100 60 114 C69 100 69 82 60 66 Z" fill="' + seasonB.c2 +
        '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        motifSVG(seasonB.motif, 60, 90, 10, "#ffffff", seasonB.c1);
    }
  } else if (id === "alas-angel") {
    s += '<path d="M60 70 C52 84 52 100 60 112 C68 100 68 84 60 70 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M60 78 V104" stroke="#bcd9f2" stroke-width="3" stroke-linecap="round"/>';
  } else if (id === "capa-heroe") {
    s += '<path d="M34 72 Q60 62 86 72 C94 94 92 114 84 126 Q72 118 60 126 Q48 118 36 126 C28 114 26 94 34 72 Z" fill="#e63946" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M44 76 C40 94 41 110 45 120 M76 76 C80 94 79 110 75 120" fill="none" stroke="#c92a3a" stroke-width="3.6" stroke-linecap="round"/>' +
      '<polygon points="' + starPoints(60, 96, 14, 6.2) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.8" stroke-linejoin="round"/>';
  }
  return volGroup(s, 20, 42, 80, 88, 0.85);
}

/* ---------- Zapatos (ranura «feet», v2.24.0) ----------
   Cada patita lleva su zapato dentro del mismo grupo .foot,
   así camina, se balancea sentado y se estira en el suelo
   con él puesto sin código extra. De frente se ve la puntera
   con sus cordones/lazo/hebilla; de espaldas, el talón con su
   costura. Mismo volumen «un poco 3D»: luz arriba a la
   izquierda, sombra a la derecha y suela con grosor. */
var SHOE_ART = {
  "zapatillas-rojas":   { main: "#e63946", dark: "#b01e4b", sole: "#ffffff", toe: "#ffffff", kind: "sneaker" },
  "botas-nieve":        { main: "#2b84d8", dark: "#155aab", sole: "#274b63", toe: "#5db2f0", kind: "snowboot" },
  "botas-maiz":         { main: "#f5b921", dark: "#d98e04", sole: "#8a5a2b", toe: "#ffd93b", kind: "cornboot" },
  "zapatos-fiesta":     { main: "#ff5d8f", dark: "#c2185b", sole: "#7d1f4d", toe: "#ff8fab", kind: "party" },
  "botas-pirata":       { main: "#8a5a2b", dark: "#5d3a17", sole: "#3d2712", toe: "#a06a35", kind: "pirate" },
  "patines-ruedas":     { main: "#1f9aaa", dark: "#14707a", sole: "#ffffff", toe: "#ffffff", kind: "skate" },
  "zapatillas-doradas": { main: "#f7b731", dark: "#d98e04", sole: "#ffffff", toe: "#fff3b0", kind: "gold" },
  "zapatillas-cometa":  { main: "#5db2f0", dark: "#2b84d8", sole: "#ffffff", toe: "#ffd93b", kind: "sneaker" },
  "botas-galaxia":      { main: "#3a4a8a", dark: "#232a52", sole: "#9b72cf", toe: "#ffd93b", kind: "gold" },
  "patines-arcoiris":   { main: "#ff5d8f", dark: "#c2187a", sole: "#ffffff", toe: "#5db2f0", kind: "skate" },
  "zapatillas-agente":  { main: "#22303c", dark: "#14181f", sole: "#ffd93b", toe: "#ffffff", kind: "sneaker" }
};
function shoeFootSVG(id, cx, cy, back) {
  var a = SHOE_ART[id];
  if (!a) return "";
  var s = "", top = cy - 11, half = back ? 15 : 16.5;
  if (a.kind === "skate") cy -= 2; /* sitio para las ruedas */
  /* Caña de las botas, detrás de la puntera */
  if (a.kind === "snowboot" || a.kind === "cornboot" || a.kind === "pirate") {
    s += '<rect x="' + (cx - 13) + '" y="' + (cy - 20) + '" width="26" height="15" rx="6" fill="' +
      a.main + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="' + (cx - 13) + '" y="' + (cy - 20) + '" width="9" height="15" rx="4.5" fill="#ffffff" opacity=".28"/>' +
      '<rect x="' + (cx + 6) + '" y="' + (cy - 20) + '" width="7" height="15" rx="3.5" fill="' +
      a.dark + '" opacity=".55"/>';
    if (a.kind === "snowboot") {
      s += '<rect x="' + (cx - 15.5) + '" y="' + (cy - 24) + '" width="31" height="9" rx="4.5" fill="#ffffff" stroke="' +
        INK + '" stroke-width="2.8"/>' +
        '<circle cx="' + (cx - 8) + '" cy="' + (cy - 11) + '" r="2" fill="#bdeffd"/>' +
        '<circle cx="' + cx + '" cy="' + (cy - 8.5) + '" r="2" fill="#bdeffd"/>' +
        '<circle cx="' + (cx + 8) + '" cy="' + (cy - 11) + '" r="2" fill="#bdeffd"/>';
    } else if (a.kind === "cornboot") {
      s += '<path d="M' + (cx - 12) + ' ' + (cy - 19) + ' C' + (cx - 17) + ' ' + (cy - 27) + ' ' +
        (cx - 9) + ' ' + (cy - 29) + ' ' + (cx - 5) + ' ' + (cy - 21) + ' Z" fill="#4caf2e" stroke="' +
        INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M' + (cx + 12) + ' ' + (cy - 19) + ' C' + (cx + 17) + ' ' + (cy - 27) + ' ' +
        (cx + 9) + ' ' + (cy - 29) + ' ' + (cx + 5) + ' ' + (cy - 21) + ' Z" fill="#2e8b57" stroke="' +
        INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<g fill="#fff3b0" opacity=".85"><circle cx="' + (cx - 7) + '" cy="' + (cy - 15) + '" r="2.1"/>' +
        '<circle cx="' + cx + '" cy="' + (cy - 16.5) + '" r="2.1"/>' +
        '<circle cx="' + (cx + 7) + '" cy="' + (cy - 15) + '" r="2.1"/>' +
        '<circle cx="' + (cx - 3.5) + '" cy="' + (cy - 11) + '" r="2.1"/>' +
        '<circle cx="' + (cx + 3.5) + '" cy="' + (cy - 11) + '" r="2.1"/></g>';
    } else {
      s += '<path d="M' + (cx - 15) + ' ' + (cy - 24) + ' H' + (cx + 15) + ' V' + (cy - 16) +
        ' L' + (cx + 8) + ' ' + (cy - 19.5) + ' H' + (cx - 8) + ' L' + (cx - 15) + ' ' +
        (cy - 16) + ' Z" fill="' + a.toe + '" stroke="' + INK +
        '" stroke-width="2.8" stroke-linejoin="round"/>';
    }
    top = cy - 8;
  }
  if (a.kind === "party") top = cy - 8.5;
  /* Pala del zapato */
  s += '<path d="M' + (cx - half) + ' ' + (cy + 3) + ' C' + (cx - half - 0.5) + ' ' +
    (top + 4) + ' ' + (cx - 9) + ' ' + top + ' ' + cx + ' ' + top + ' C' + (cx + 9) +
    ' ' + top + ' ' + (cx + half + 0.5) + ' ' + (top + 4) + ' ' + (cx + half) + ' ' +
    (cy + 3) + ' Z" fill="' + a.main + '" stroke="' + INK +
    '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + (cx + half - 6) + ' ' + (top + 2) + ' C' + (cx + half) + ' ' + (top + 5) +
    ' ' + (cx + half) + ' ' + (cy + 1) + ' ' + (cx + half - 3) + ' ' + (cy + 3) +
    ' L' + (cx + half - 9) + ' ' + (cy + 3) + ' C' + (cx + half - 6) + ' ' + (cy - 2) +
    ' ' + (cx + half - 7) + ' ' + (top + 4) + ' ' + (cx + half - 6) + ' ' + (top + 2) +
    ' Z" fill="' + a.dark + '" opacity=".5"/>' +
    '<ellipse cx="' + (cx - 7.5) + '" cy="' + (top + 3.4) + '" rx="6" ry="2.5" transform="rotate(-18 ' +
    (cx - 7.5) + ' ' + (top + 3.4) + ')" fill="#ffffff" opacity=".5"/>';
  if (!back) {
    /* Puntera */
    s += '<path d="M' + (cx - half) + ' ' + (cy + 3) + ' Q' + cx + ' ' + (cy - 4) + ' ' +
      (cx + half) + ' ' + (cy + 3) + ' Q' + cx + ' ' + (cy + 6) + ' ' + (cx - half) + ' ' +
      (cy + 3) + ' Z" fill="' + a.toe + '" stroke="' + INK + '" stroke-width="2.4"/>';
    if (a.kind === "sneaker" || a.kind === "gold" || a.kind === "skate") {
      s += '<path d="M' + (cx - 5.5) + ' ' + (top + 3) + ' H' + (cx + 5.5) + ' M' +
        (cx - 6.5) + ' ' + (top + 6.2) + ' H' + (cx + 6.5) + '" stroke="#ffffff" ' +
        'stroke-width="2.6" stroke-linecap="round"/>';
      if (a.kind === "gold")
        s += '<polygon points="' + starPoints(cx + 10.5, cy - 3.5, 4.8, 2.1) +
          '" fill="#fff3b0" stroke="#b97a08" stroke-width="1.8" stroke-linejoin="round"/>';
    } else if (a.kind === "party") {
      s += '<path d="M' + (cx - 13) + ' ' + (top + 4.5) + ' Q' + cx + ' ' + (top + 1) + ' ' +
        (cx + 13) + ' ' + (top + 4.5) + '" fill="none" stroke="' + a.dark +
        '" stroke-width="3.4" stroke-linecap="round"/>' +
        '<ellipse cx="' + (cx - 5) + '" cy="' + (top - 1.5) + '" rx="5.4" ry="3.4" transform="rotate(-24 ' +
        (cx - 5) + ' ' + (top - 1.5) + ')" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.2"/>' +
        '<ellipse cx="' + (cx + 5) + '" cy="' + (top - 1.5) + '" rx="5.4" ry="3.4" transform="rotate(24 ' +
        (cx + 5) + ' ' + (top - 1.5) + ')" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.2"/>' +
        '<circle cx="' + cx + '" cy="' + (top - 1) + '" r="3" fill="#ffd93b" stroke="#b97a08" stroke-width="2"/>';
    } else if (a.kind === "pirate") {
      s += '<rect x="' + (cx - 6) + '" y="' + (cy - 7.5) + '" width="12" height="8" rx="2.5" fill="none" stroke="#ffd93b" stroke-width="3.2"/>' +
        '<path d="M' + cx + ' ' + (cy - 7.5) + ' V' + (cy + 0.5) + '" stroke="#ffd93b" stroke-width="2.6"/>';
    }
  } else {
    /* Talón de espaldas: costura central y tirador */
    s += '<path d="M' + cx + ' ' + (top + 1.5) + ' V' + (cy + 2.5) + '" stroke="' + a.dark +
      '" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M' + (cx - half + 2) + ' ' + (cy + 3) + ' Q' + cx + ' ' + (cy - 2.5) + ' ' +
      (cx + half - 2) + ' ' + (cy + 3) + '" fill="none" stroke="' + a.dark +
      '" stroke-width="2.4" opacity=".7"/>';
    if (a.kind === "sneaker" || a.kind === "gold" || a.kind === "skate")
      s += '<rect x="' + (cx - 3) + '" y="' + (top - 4.5) + '" width="6" height="6" rx="3" fill="' +
        a.dark + '" stroke="' + INK + '" stroke-width="2.2"/>';
  }
  /* Suela con grosor (y ruedas en los patines) */
  s += '<rect x="' + (cx - half - 1.5) + '" y="' + (cy + 2.2) + '" width="' + (half * 2 + 3) +
    '" height="6.4" rx="3.2" fill="' + a.sole + '" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M' + (cx - half + 1) + ' ' + (cy + 5.4) + ' H' + (cx + half - 1) +
    '" stroke="rgba(23,63,95,.28)" stroke-width="2" stroke-linecap="round"/>';
  if (a.kind === "skate") {
    [-11, 0, 11].forEach(function (dx) {
      s += '<circle cx="' + (cx + dx) + '" cy="' + (cy + 10.6) + '" r="3.1" fill="#ff5d8f" stroke="' +
        INK + '" stroke-width="2.2"/><circle cx="' + (cx + dx) + '" cy="' + (cy + 10.6) +
        '" r="1.1" fill="#ffffff"/>';
    });
  }
  return s;
}
function chickFootSVG(cls, cx, cy, shoeId, back) {
  var inner = shoeId && SHOE_ART[shoeId] ? shoeFootSVG(shoeId, cx, cy, back)
    : '<ellipse cx="' + cx + '" cy="' + cy + '" rx="16" ry="6.5" fill="#f28c28" stroke="' +
      INK + '" stroke-width="3"/>' +
      '<path d="M' + (cx - 7) + ' ' + (cy - 2) + ' v4 M' + cx + ' ' + (cy - 2.5) +
      ' v4.5" stroke="#c96a12" stroke-width="2.3" stroke-linecap="round"/>' +
      '<ellipse cx="' + (cx - 7) + '" cy="' + (cy - 2.4) +
      '" rx="7.5" ry="2.6" fill="#ffc98a" opacity=".85"/>';
  return '<g class="foot ' + cls + '">' + inner + "</g>";
}

/* Planta del pie al sentarse (v3.2.0, como en Pío World): lisa y
   redondeada, sin dedos ni líneas, con su piernita saliendo de
   detrás. Con zapatos, la suela también es lisa y de su color.
   Solo se ve de frente y sentado (CSS .sitting la enseña). */
function chickSoleSVG(cls, cx, cy, shoeId) {
  var shoe = shoeId && SHOE_ART[shoeId] ? SHOE_ART[shoeId] : null;
  var main = shoe ? shoe.main : "#f28c28";
  var pad = shoe ? shoe.sole : "#ffb35c";
  var hi = shoe ? shoe.toe : "#ffc98a";
  return '<g class="sit-sole ' + cls + '">' +
    '<rect x="' + (cx - 6.5) + '" y="' + (cy - 30) + '" width="13" height="19" rx="6.5" fill="' +
      (shoe ? shoe.dark : "#e07f1a") + '" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<ellipse cx="' + cx + '" cy="' + cy + '" rx="16.5" ry="16.5" fill="' + main +
      '" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="9.6" ry="10.6" fill="' + pad + '"/>' +
    '<ellipse cx="' + cx + '" cy="' + (cy + 11.5) + '" rx="6.4" ry="4.2" fill="' + hi + '" opacity=".9"/>' +
    '<ellipse cx="' + (cx - 6) + '" cy="' + (cy - 7) + '" rx="5" ry="7" transform="rotate(-24 ' +
      (cx - 6) + ' ' + (cy - 7) + ')" fill="#ffffff" opacity=".38"/></g>';
}
function chickSVG(colorId, accsInput, back, frame, onlyItem) {
  var c = colorOf(colorId), accs = normalizeAccs(accsInput);
  var dark = shadeHex(c.wing, 0.82), s = "";
  /* Volumen «un poco 3D» (v2.23.0): luz arriba a la izquierda,
     sombra en el lado contrario y bajo la barriga, brillo en
     coronilla, aletas, pico y patitas. Son capas translúcidas
     sobre El aletitas de siempre: misma silueta, ambas aletas
     visibles y la ropa igual de ajustada, de frente y espaldas. */
  var bodyDark = shadeHex(c.body, 0.78), bodyLight = shadeHex(c.body, 1.16);
  var footL = frame === 0 ? 121 : 127, footR = frame === 1 ? 121 : 127;
  s += '<svg viewBox="0 0 120 136" aria-hidden="true"' +
    (!back && !onlyItem ? ' class="has-soles"' : "") + '>';
  /* Espalda, capa trasera: mochilas y cohete asoman por los
     lados y la capa fluye por detrás. Las ALAS de espaldas no
     van aquí: se dibujan luego enteras sobre la espalda, que
     detrás del cuerpo solo asomaban las puntitas. */
  if (!(back && isWingBack(accs.back))) s += backBehindSVG(accs.back, back);
  /* Dos plumas cruzadas en la coronilla: marca de la casa */
  if (!onlyItem) s += '<g class="crown-feathers"><path d="M55 27 C46 19 43 9 47 2 C55 7 58 17 57.5 27 Z" fill="' + c.wing + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M65 27 C74 19 77 9 73 2 C65 7 62 17 62.5 27 Z" fill="' + dark + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M51 22 C47 16 46 10 48 6" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".45"/></g>';
  /* Cuerpo redondo y legible: cabeza y torso en una pieza */
  if (!onlyItem) {
  s += '<path d="M60 25 C86 25 99 48 98.5 78 C98 107 84 125 60 125 C36 125 22 107 21.5 78 C21 48 34 25 60 25 Z" ' +
    'fill="' + c.body + '" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>';
  /* Volumen: sombra en el lado derecho, luz arriba a la
     izquierda y oclusión suave bajo la barriga */
  s += '<path d="M79 33 C92 45 98.5 61 98.5 78 C98 103 88 119 73 124 C85 112 90 95 89.5 75 C89 56 85.5 43 79 33 Z" fill="' + bodyDark + '" opacity=".5"/>' +
    '<path d="M41 27 C30 34 22.5 50 21.8 72 C21.4 92 27 108 38 118 C29 104 26.5 88 27.5 68 C28.4 50 33 36 41 27 Z" fill="' + bodyLight + '" opacity=".55"/>' +
    '<ellipse cx="40" cy="48" rx="14" ry="23" transform="rotate(-17 40 48)" fill="#ffffff" opacity=".2"/>' +
    '<ellipse cx="60" cy="119" rx="27" ry="7" fill="' + bodyDark + '" opacity=".35"/>';
  if (!back) {
    /* Barriga ovalada amplia: ahí la ropa se lee clarísima */
    s += '<ellipse cx="60" cy="97" rx="25" ry="25" fill="' + c.belly + '"/>' +
      '<ellipse cx="51" cy="84" rx="13" ry="10" transform="rotate(-18 51 84)" fill="#ffffff" opacity=".5"/>' +
      '<path d="M78 82 C84 92 84 106 76 115 C82 104 82 92 78 82 Z" fill="' + dark + '" opacity=".16"/>' +
      '<ellipse cx="60" cy="116" rx="18" ry="7.5" fill="' + dark + '" opacity=".14"/>' +
      /* Plumitas de la barriga: escamas suaves, sin tapar la ropa */
      '<path d="M42 92 Q47 98 52 92 Q57 98 62 92 Q67 98 72 92 Q77 98 82 92 ' +
      'M45 104 Q50 110 55 104 Q60 110 65 104 Q70 110 75 104" fill="none" stroke="' +
      dark + '" stroke-width="2.4" stroke-linecap="round" opacity=".16"/>';
  } else {
    /* Espalda limpia con filas de plumitas */
    s += '<path d="M36 54 Q44 62 52 54 Q60 62 68 54 Q76 62 84 54 ' +
      'M33 71 Q42 79 51 71 Q60 79 69 71 Q78 79 87 71 ' +
      'M36 88 Q44 96 52 88 Q60 96 68 88 Q76 96 84 88" fill="none" stroke="' + dark +
      '" stroke-width="3" stroke-linecap="round" opacity=".5"/>';
  }
  }
  /* Ropa del cuerpo sobre el torso (bajo alitas, bufanda y
     cara) y, de espaldas, el objeto de espalda entero sobre
     la ropa: mochila, cohete, capa o el centro de las alas */
  /* Colita corta de tres puntas de espaldas, sobre el bajo
     del cuerpo y bajo la prenda: se ve siempre, con ropa o sin */
  if (back && !onlyItem) {
    s += '<path d="M48 112 L41 129 L54 120 Z" fill="' + c.wing + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M72 112 L79 129 L66 120 Z" fill="' + c.wing + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M60 115 L53.5 131.5 L66.5 131.5 Z" fill="' + dark + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
  }
  s += bodyClothesSVG(accs.body, back);
  /* Alas completas y desplegadas sobre la espalda, como alas
     de verdad: se ven enteras, no solo las puntas */
  if (back && isWingBack(accs.back)) s += backBehindSVG(accs.back, back);
  /* El objeto de espalda entero se dibuja más abajo, tras las
     alitas, lo de las manos y la bufanda: de espaldas queda
     SOBRE la espalda y nada le cruza por encima como si
     estuviera en el pecho. */
  /* LAS DOS aletas largas de «El aletitas», fuera de la
     silueta como manitas y bien visibles siempre: de frente
     y de espaldas, quieto, caminando, saludando (una saluda
     y la otra se ve), bailando, sentado, riendo y con
     cualquier accesorio. Giran desde el hombro (ver .wing). */
  if (!onlyItem) {
  s += '<path class="wing wing-l" d="M31 58 C16 64 7 84 10.5 106 C12 115.5 20.5 116 25.5 107 C33 93 35.5 72 34.5 61 C34.2 58.4 32.6 57.3 31 58 Z" fill="' + c.wing + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>';
  /* Relieve de la aleta izquierda: sombra interior, luz en el
     borde y la línea de plumas, girando con ella */
  s += '<path class="wing wing-l" d="M28 65 C19 73 15 89 17.5 102 C18.5 107.5 22.5 107.5 25.5 101 C30 90 31.5 76 30.5 65 Z" fill="' + dark + '" opacity=".38"/>' +
    '<path class="wing wing-l" d="M30 61 C19 67 12.5 82 14 99" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity=".5"/>' +
    '<path class="wing wing-l" d="M17 82 Q22 90 27 88" fill="none" stroke="' + dark + '" stroke-width="2.8" stroke-linecap="round" opacity=".8"/>' +
    '<path class="wing wing-l" d="M19 94 Q23.5 101 28 99.5" fill="none" stroke="' + dark + '" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>';
  /* Brazo derecho entero en un grupo: aleta, su relieve, el
     objeto de Manos y la manita que lo agarra giran juntos
     desde el hombro en todas las poses */
  s += '<g class="wing-arm-r">' +
    '<path d="M89 58 C104 64 113 84 109.5 106 C108 115.5 99.5 116 94.5 107 C87 93 84.5 72 85.5 61 C85.8 58.4 87.4 57.3 89 58 Z" fill="' + c.wing + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M92 65 C101 73 105 89 102.5 102 C101.5 107.5 97.5 107.5 94.5 101 C90 90 88.5 76 89.5 65 Z" fill="' + dark + '" opacity=".5"/>' +
    '<path d="M90 61 C101 67 107.5 82 106 99" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity=".28"/>' +
    '<path d="M103 82 Q98 90 93 88" fill="none" stroke="' + dark + '" stroke-width="2.8" stroke-linecap="round" opacity=".8"/>' +
    '<path d="M101 94 Q96.5 101 92 99.5" fill="none" stroke="' + dark + '" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>' +
    handItemSVG(accs.hands) +
    (accs.hands ? handGripSVG(c, dark) : "") +
    '</g>';
  }
  /* Mangas cortas sobre el hombro de cada aleta */
  s += bodySleevesSVG(accs.body);
  /* Sentarse de verdad (v2.23.0): sombra de contacto bajo la
     barriga y piernitas que salen hacia delante solo al
     sentarse (CSS las enseña con .sitting). Las patitas van
     DELANTE del cuerpo: de pie pisan el suelo y sentado quedan
     estiradas hacia ti o colgando del asiento, nunca como de
     pie. Cada patita es un grupo: planta, deditos y brillo
     se mueven juntos al caminar y al balancearse sentado. */
  if (onlyItem) {
    /* Objeto solo: las patitas solo salen si el objeto ES de
       pies. En Cuello se ve solo la bufanda/collar y en el
       resto tampoco asoman unos pies sin pollito. */
    if (accs.feet)
      s += chickFootSVG("foot-l", 40, footL, accs.feet, back) +
        chickFootSVG("foot-r", 80, footR, accs.feet, back);
  } else s += '<ellipse class="sit-contact" cx="60" cy="125" rx="35" ry="8" fill="rgba(23,63,95,.30)"/>' +
    '<path class="sit-leg sit-leg-l" d="M47 110 Q41 120 37 127" fill="none" stroke="#f28c28" stroke-width="9.5" stroke-linecap="round"/>' +
    '<path class="sit-leg sit-leg-r" d="M73 110 Q79 120 83 127" fill="none" stroke="#f28c28" stroke-width="9.5" stroke-linecap="round"/>' +
    '<path class="sit-leg sit-leg-l" d="M47 110 Q41 120 37 127" fill="none" stroke="' + INK + '" stroke-width="9.5" stroke-linecap="round" opacity=".18"/>' +
    chickFootSVG("foot-l", 40, footL, accs.feet, back) +
    chickFootSVG("foot-r", 80, footR, accs.feet, back) +
    /* Plantas hacia delante al sentarse de frente (v3.2.0):
       el cuerpo no se aplasta, solo se asienta unos píxeles */
    (back ? "" : chickSoleSVG("sit-sole-l", 35, 121, accs.feet) +
      chickSoleSVG("sit-sole-r", 85, 121, accs.feet));
  /* En la miniatura del catálogo el objeto va solo y sin
     equipar; lo de Manos va agarrado por la manita, como
     cuando lo llevas puesto, y sin pies debajo */
  if (onlyItem && accs.hands)
    s += handItemSVG(accs.hands) + handGripSVG(c, dark);
  if (!back) {
    /* Correas, arnés o broche de la capa sobre el pecho */
    s += backOverSVG(accs.back, false);
  }
  if (!back && !onlyItem) {
    /* Ojos grandes y juntitos, mofletes y pico pequeñito */
    s += '<ellipse cx="32" cy="68" rx="8" ry="5" fill="#ff9db8" opacity=".6"/>' +
      '<ellipse cx="88" cy="68" rx="8" ry="5" fill="#ff9db8" opacity=".6"/>' +
      '<ellipse class="eye-l" cx="46" cy="51" rx="11" ry="14" fill="#fff" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse class="eye-r" cx="74" cy="51" rx="11" ry="14" fill="#fff" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle class="pupil-l" cx="47.5" cy="54.5" r="5.6" fill="' + INK + '"/><circle class="pupil-r" cx="75.5" cy="54.5" r="5.6" fill="' + INK + '"/>' +
      '<circle cx="49.5" cy="51.8" r="2.1" fill="#fff"/><circle cx="77.5" cy="51.8" r="2.1" fill="#fff"/>' +
      '<circle cx="44.2" cy="58.6" r="1.15" fill="#fff" opacity=".85"/><circle cx="72.2" cy="58.6" r="1.15" fill="#fff" opacity=".85"/>' +
      '<path d="M50 66 Q60 61.5 70 66 Q68 76 60 78 Q52 76 50 66 Z" fill="#f59e0b" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M53.5 70.5 Q60 73.5 66.5 70.5" fill="none" stroke="#c96a12" stroke-width="2.4" stroke-linecap="round"/>' +
      '<ellipse cx="54.5" cy="67.5" rx="4.2" ry="2" transform="rotate(-14 54.5 67.5)" fill="#ffe1a8" opacity=".9"/>' +
      '<circle cx="55.5" cy="67" r="1.3" fill="#c96a12" opacity=".75"/>' +
      '<circle cx="64.5" cy="67" r="1.3" fill="#c96a12" opacity=".75"/>';
  }
  /* Ranura ojos, subida a los ojos grandes del aletitas */
  s += '<g transform="translate(0 -6)">';
  var eyesMark = s.length;
  if (accs.eyes === "glasses" && !back) {
    s += '<path d="M33 52 L21 46 M87 52 L99 46" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="31" y="46" width="27" height="23" rx="10" fill="#22303c" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<rect x="62" y="46" width="27" height="23" rx="10" fill="#22303c" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<path d="M58 54 Q60 51 62 54" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M37 64 L47 50 M68 64 L78 50" stroke="#9fd0f5" stroke-width="4" stroke-linecap="round" opacity=".8"/>';
  } else if (accs.eyes === "glasses" && back) {
    s += '<path d="M24 52 Q60 44 96 52" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>';
  } else if (accs.eyes === "starshades" && !back) {
    s += '<path d="M34 54 L21 48 M86 54 L99 48 M56 55 Q60 52 64 55" fill="none" stroke="#b97a08" stroke-width="4" stroke-linecap="round"/>' +
      '<polygon points="' + starPoints(45, 57, 17, 8) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="3" stroke-linejoin="round"/>' +
      '<polygon points="' + starPoints(75, 57, 17, 8) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="45" cy="57" r="3.4" fill="' + INK + '"/><circle cx="75" cy="57" r="3.4" fill="' + INK + '"/>';
  } else if (accs.eyes === "starshades" && back) {
    s += '<path d="M24 54 Q60 46 96 54" fill="none" stroke="#b97a08" stroke-width="5" stroke-linecap="round"/>';
  } else if (accs.eyes === "gafas-redondas") {
    if (back) {
      s += '<path d="M24 54 Q60 46 96 54" fill="none" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/>';
    } else {
      s += '<path d="M31 54 L20 48 M89 54 L100 48 M58 54 Q60 51 62 54" fill="none" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="45" cy="58" r="15" fill="rgba(189,239,255,.45)" stroke="#8a5a2b" stroke-width="4"/>' +
        '<circle cx="75" cy="58" r="15" fill="rgba(189,239,255,.45)" stroke="#8a5a2b" stroke-width="4"/>' +
        '<path d="M37 66 L49 50 M67 66 L79 50" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>';
    }
  } else if (accs.eyes === "monoculo") {
    if (!back) {
      s += '<circle cx="75" cy="58" r="16" fill="rgba(189,239,255,.4)" stroke="#b97a08" stroke-width="4.4"/>' +
        '<path d="M82 72 Q88 92 78 104" fill="none" stroke="#b97a08" stroke-width="3" stroke-dasharray="4 3.4" stroke-linecap="round"/>' +
        '<path d="M67 66 L79 50" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>';
    }
  } else if (accs.eyes === "gafas-nieve") {
    s += '<path d="M20 54 Q60 44 100 54 L100 62 Q60 52 20 62 Z" fill="#274b63"/>';
    if (!back) {
      s += '<path d="M24 46 Q60 38 96 46 L94 68 Q78 74 64 66 Q60 64 56 66 Q42 74 26 68 Z" fill="#5db2f0" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<path d="M32 64 L52 46 M62 64 L82 46" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" opacity=".75"/>' +
        '<path d="M24 46 Q60 38 96 46" fill="none" stroke="#e63946" stroke-width="5" stroke-linecap="round"/>';
    }
  } else if (accs.eyes === "gafas-agente") {
    if (back) {
      s += '<path d="M24 52 Q60 44 96 52" fill="none" stroke="#14181f" stroke-width="5.5" stroke-linecap="round"/>';
    } else {
      s += '<path d="M32 50 L20 44 M88 50 L100 44" stroke="#14181f" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="M29 45 h30 q2 0 1.6 2.4 l-2.2 13 q-.8 5.6-7 5.6 h-11 q-6.2 0-7-5.6 l-2.2-13 Q27 45 29 45 Z" fill="#14181f" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M61 45 h30 q2 0 1.8 2.4 l-2.2 13 q-.8 5.6-7 5.6 h-11 q-6.2 0-7-5.6 l-2.2-13 Q59 45 61 45 Z" fill="#14181f" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M59 50 Q60 47.5 61 50" fill="none" stroke="#14181f" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="M36 62 L46 48 M68 62 L78 48" stroke="#bdeffd" stroke-width="4" stroke-linecap="round" opacity=".85"/>' +
        '<polygon points="' + starPoints(84.5, 50.5, 4.6, 2.1) + '" fill="#ffd93b" stroke="#a86e04" stroke-width="1.6" stroke-linejoin="round"/>';
    }
  } else if (SEASONAL_ACC[accs.eyes]) {
    s += seasonalAccSVG(accs.eyes, back);
  }
  s = s.slice(0, eyesMark) + volGroup(s.slice(eyesMark), 14, 38, 92, 42, 0.6) + "</g>";
  /* Ranura cuello: bufanda, cadena, collar o pajarita de
     temporada, subida bajo el pico pequeñito */
  s += '<g transform="translate(0 -5)">';
  var neckMark = s.length;
  if (SEASONAL_ACC[accs.neck]) {
    s += seasonalAccSVG(accs.neck, back);
  } else if (accs.neck === "cadena-dorada" || accs.neck === "collar-perlas" ||
             accs.neck === "collar-corazon") {
    if (back) {
      s += '<path d="M32 88 Q60 80 88 88" fill="none" stroke="' +
        (accs.neck === "collar-perlas" ? "#e8e2d4" : "#f5b921") +
        '" stroke-width="5" stroke-linecap="round"/>';
    } else if (accs.neck === "cadena-dorada") {
      s += '<path d="M34 84 Q60 108 86 84" fill="none" stroke="#b97a08" stroke-width="6.5" stroke-linecap="round"/>' +
        '<path d="M34 84 Q60 108 86 84" fill="none" stroke="#ffd93b" stroke-width="3.4" stroke-dasharray="5 4" stroke-linecap="round"/>' +
        '<polygon points="' + starPoints(60, 104, 10, 4.6) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.6" stroke-linejoin="round"/>';
    } else if (accs.neck === "collar-perlas") {
      for (var pi = 0; pi <= 10; pi++) {
        var pt = pi / 10, px = 34 + 52 * pt;
        var py = 84 + Math.sin(pt * Math.PI) * 19;
        s += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) +
          '" r="4.4" fill="#fffaf0" stroke="' + INK + '" stroke-width="2.2"/>';
      }
      s += '<circle cx="60" cy="108" r="6" fill="#ffe9a8" stroke="#b97a08" stroke-width="2.6"/>';
    } else {
      s += '<path d="M34 84 Q60 106 86 84" fill="none" stroke="#c0c8d4" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M60 116 C44 104 48 90 56 91 C59 91.4 60 94 60 95.5 C60 94 61 91.4 64 91 C72 90 76 104 60 116 Z" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<ellipse cx="53" cy="97" rx="3.4" ry="2.2" transform="rotate(-24 53 97)" fill="#ffc2d6"/>';
    }
  } else if (accs.neck === "pajarita-azul") {
    if (back) {
      s += '<path d="M30 90 Q60 82 90 90" fill="none" stroke="#155aab" stroke-width="7" stroke-linecap="round"/>';
    } else {
      s += '<path d="M32 86 Q60 95 88 86" fill="none" stroke="#155aab" stroke-width="6" stroke-linecap="round"/>' +
        '<polygon points="60,92 38,81 38,103" fill="#2b84d8" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<polygon points="60,92 82,81 82,103" fill="#2b84d8" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<rect x="54" y="85" width="12" height="14" rx="4" fill="#155aab" stroke="' + INK + '" stroke-width="2.8"/>';
    }
  } else if (accs.neck === "placa-agente") {
    if (back) {
      s += '<path d="M32 88 Q60 80 88 88" fill="none" stroke="#274b63" stroke-width="5.5" stroke-linecap="round"/>';
    } else {
      s += '<path d="M36 84 Q60 104 84 84" fill="none" stroke="#274b63" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M60 92 l13 4.6 v10 q0 11-13 16 q-13-5-13-16 v-10 Z" fill="#ffd93b" stroke="#a86e04" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M60 96.5 l8.6 3 v7.4 q0 7.6-8.6 11.4 q-8.6-3.8-8.6-11.4 v-7.4 Z" fill="#ffb52e"/>' +
        '<polygon points="' + starPoints(60, 106.5, 7.6, 3.5) + '" fill="#fff3b0" stroke="#a86e04" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<ellipse cx="53" cy="100" rx="3.2" ry="5" transform="rotate(-18 53 100)" fill="#ffffff" opacity=".55"/>';
    }
  } else if (accs.neck === "scarf" || accs.neck === "rainbow" || accs.neck === "bufanda-rayas") {
    var bands = accs.neck === "rainbow"
      ? ["#e63946", "#f28c28", "#ffd93b", "#4caf2e", "#2b84d8"]
      : accs.neck === "bufanda-rayas" ? ["#2b84d8", "#ffffff", "#2b84d8", "#ffffff"]
      : ["#e63946", "#c92a3a", "#e63946"];
    var bh = 16 / bands.length, i;
    for (i = 0; i < bands.length; i++) {
      s += '<rect x="31" y="' + (86 + i * bh).toFixed(1) + '" width="58" height="' + (bh + 0.6).toFixed(1) +
        '" fill="' + bands[i] + '"/>';
    }
    s += '<rect x="31" y="86" width="58" height="16" rx="8" fill="none" stroke="' + INK + '" stroke-width="3.2"/>';
    var tx = back ? 52 : 68, tw = 16, tlen = back ? 26 : 21;
    for (i = 0; i < bands.length; i++) {
      s += '<rect x="' + tx + '" y="' + (100 + i * (tlen / bands.length)).toFixed(1) + '" width="' + tw +
        '" height="' + (tlen / bands.length + 0.6).toFixed(1) + '" fill="' + bands[bands.length - 1 - i] + '"/>';
    }
    s += '<rect x="' + tx + '" y="100" width="' + tw + '" height="' + tlen + '" rx="7" fill="none" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<path d="M' + (tx + 4) + ' ' + (100 + tlen) + ' v6 M' + (tx + 8.5) + ' ' + (100 + tlen) + ' v6 M' + (tx + 13) + ' ' + (100 + tlen) +
      ' v6" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>';
  }
  s = s.slice(0, neckMark) + volGroup(s.slice(neckMark), 24, 78, 72, 60, 0.65) + "</g>";
  /* Espalda de espaldas: mochila, cohete, capa o el centro de
     las alas, enteros y sobre la ropa, la bufanda y las manos.
     De frente aquí no va nada: solo asoman los lados (capa
     trasera) y las correas del pecho ya se dibujaron antes. */
  if (back) s += backOverSVG(accs.back, true);
  /* Ranura cabeza, subida a la coronilla redonda (los
     auriculares quedan en la cabeza, copas junto a los ojos) */
  s += '<g transform="translate(0 -6)">';
  var headMark = s.length;
  if (accs.head === "cap") {
    s += '<path d="M29 40 A33 27 0 0 1 91 40 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M60 14 V39 M42 21 Q47 30 47 39 M78 21 Q73 30 73 39" fill="none" stroke="#1b6ac9" stroke-width="3"/>' +
      '<circle cx="60" cy="13" r="5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/>' +
      (back
        ? '<rect x="44" y="36" width="32" height="9" rx="4.5" fill="#155aab" stroke="' + INK + '" stroke-width="3"/>'
        : '<ellipse cx="60" cy="41" rx="40" ry="8" fill="#155aab" stroke="' + INK + '" stroke-width="3.2"/>');
  } else if (accs.head === "bow") {
    s += '<ellipse cx="74" cy="24" rx="15" ry="9.5" transform="rotate(-24 74 24)" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<ellipse cx="98" cy="24" rx="15" ry="9.5" transform="rotate(24 98 24)" fill="#ff5d8f" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<path d="M80 30 L76 44 L86 40 L90 46 L90 31" fill="#e6396b" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<circle cx="86" cy="25" r="6.5" fill="#e6396b" stroke="' + INK + '" stroke-width="3"/>';
  } else if (accs.head === "straw") {
    s += '<ellipse cx="60" cy="37" rx="48" ry="11" fill="#f2d492" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<path d="M36 36 A25 21 0 0 1 84 36 Z" fill="#f7e3ae" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<path d="M36 34 Q60 41 84 34 L84 27 Q60 34 36 27 Z" fill="#2a9d8f"/>' +
      '<ellipse cx="60" cy="37" rx="48" ry="11" fill="none" stroke="#d9b96a" stroke-width="2.4"/>';
  } else if (accs.head === "party") {
    s += '<polygon points="60,12 39,48 81,48" fill="#9b72cf" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M49 32 L71 32 M44 41 L76 41" stroke="#ffd93b" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="60" cy="10" r="8" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="60" cy="48" rx="23" ry="5.5" fill="#7c4dbd" stroke="' + INK + '" stroke-width="3"/>';
  } else if (accs.head === "crown") {
    s += '<polygon points="33,46 33,17 47,31 60,12 73,31 87,17 87,46" fill="#ffd93b" stroke="' + INK +
      '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<rect x="33" y="40" width="54" height="9" rx="4" fill="#f5b921" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="45" cy="35" r="4.4" fill="#e63946" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<circle cx="60" cy="30" r="5" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<circle cx="75" cy="35" r="4.4" fill="#2a9d8f" stroke="' + INK + '" stroke-width="2.4"/>';
  } else if (accs.head === "auriculares") {
    /* Auriculares EN LA CABEZA: diadema sobre el mechón y
       copas grandes a los lados, de frente y de espaldas */
    s += '<path d="M23 56 C21 20 40 8 60 8 C80 8 99 20 97 56" fill="none" stroke="#274b63" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M23 56 C21 20 40 8 60 8 C80 8 99 20 97 56" fill="none" stroke="#3d6a8a" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="11" y="44" width="23" height="38" rx="11" fill="#e63946" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<rect x="86" y="44" width="23" height="38" rx="11" fill="#e63946" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<rect x="17" y="52" width="11" height="22" rx="5.5" fill="#a31f30"/>' +
      '<rect x="92" y="52" width="11" height="22" rx="5.5" fill="#a31f30"/>' +
      '<ellipse cx="19" cy="52" rx="3.4" ry="6" fill="#ffb3c1"/><ellipse cx="94" cy="52" rx="3.4" ry="6" fill="#ffb3c1"/>' +
      (back ? "" : '<path d="M97 78 Q96 92 82 94" fill="none" stroke="#274b63" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="79" cy="94" r="5" fill="#274b63" stroke="' + INK + '" stroke-width="2.4"/>');
  } else if (accs.head === "boina") {
    s += '<ellipse cx="62" cy="34" rx="37" ry="14" transform="rotate(-7 62 34)" fill="#9b72cf" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<ellipse cx="62" cy="29" rx="30" ry="11" transform="rotate(-7 62 29)" fill="#b388e6"/>' +
      '<path d="M62 20 q2 -7 8 -8" fill="none" stroke="#6d4fa1" stroke-width="4.4" stroke-linecap="round"/>' +
      '<circle cx="86" cy="38" r="4.6" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>';
  } else if (accs.head === "gorro-pompon") {
    s += '<path d="M28 42 A34 31 0 0 1 92 42 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M36 30 Q60 20 84 30 M33 38 Q60 29 87 38" fill="none" stroke="#bdeffd" stroke-width="4" opacity=".85"/>' +
      '<circle cx="60" cy="10" r="10" fill="#ffffff" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="23" y="37" width="74" height="14" rx="7" fill="#155aab" stroke="' + INK + '" stroke-width="3.4"/>' +
      motifSVG("snow", 60, 44, 6.4, "#ffffff", "#bdeffd");
  } else if (accs.head === "gorra-agente") {
    s += '<path d="M29 40 A33 27 0 0 1 91 40 Z" fill="#22303c" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M60 14 V39 M42 21 Q47 30 47 39 M78 21 Q73 30 73 39" fill="none" stroke="#14181f" stroke-width="3"/>' +
      '<path d="M38 24 Q48 17 58 16" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="60" cy="13" r="5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/>' +
      (back
        ? '<rect x="44" y="36" width="32" height="9" rx="4.5" fill="#14181f" stroke="' + INK + '" stroke-width="3"/>' +
          '<polygon points="' + starPoints(60, 40.5, 4.4, 2) + '" fill="#ffd93b"/>'
        : '<ellipse cx="60" cy="41" rx="40" ry="8" fill="#14181f" stroke="' + INK + '" stroke-width="3.2"/>' +
          '<path d="M60 21 l7.6 2.7 v6 q0 6.6-7.6 9.6 q-7.6-3-7.6-9.6 v-6 Z" fill="#ffd93b" stroke="#a86e04" stroke-width="2.6" stroke-linejoin="round"/>' +
          '<polygon points="' + starPoints(60, 29.6, 4.8, 2.2) + '" fill="#fff3b0" stroke="#a86e04" stroke-width="1.8" stroke-linejoin="round"/>');
  } else if (SEASONAL_ACC[accs.head]) {
    s += seasonalAccSVG(accs.head, back);
  }
  s = s.slice(0, headMark) + volGroup(s.slice(headMark), 6, -2, 108, 72, 0.7) + "</g>";
  /* Luz final sobre todo el conjunto, ropa incluida: un velo
     de sombra en el borde derecho y un brillo en la coronilla,
     para que el pollito se lea redondo y con cuerpo */
  if (!onlyItem) s += '<path d="M85 35 C94.5 47 98.5 62 98.5 78 C98 101 89 117 76 123 C87 110 90.5 94 90 74 C89.6 58 88 45 85 35 Z" fill="rgba(23,63,95,.13)"/>' +
    '<ellipse cx="33" cy="40" rx="7.5" ry="14" transform="rotate(-18 33 40)" fill="#ffffff" opacity=".26"/>' +
    '<ellipse cx="30.5" cy="33" rx="3.6" ry="6" transform="rotate(-18 30.5 33)" fill="#ffffff" opacity=".5"/>';
  return s + "</svg>";
}


/* Miniatura de catálogo: SOLO el objeto, sin pollito que lo
   lleve puesto, recortada a su zona para que se vea grande y
   claro ocupando menos espacio en la tarjeta. */
var ITEM_CROP = {
  head: "6 -2 108 84", eyes: "12 28 96 48", neck: "22 72 76 64",
  body: "8 60 104 72", hands: "54 8 68 116", back: "0 0 120 136",
  feet: "14 104 92 34"
};
function accThumbSVG(accId) {
  var info = ACC_INFO[accId];
  if (!info) return "";
  var a = { head: "", eyes: "", neck: "", body: "", hands: "", back: "", feet: "" };
  a[info.slot] = accId;
  return chickSVG(me.color, a, info.slot === "back", 2, true)
    .replace('viewBox="0 0 120 136"', 'viewBox="' + (ITEM_CROP[info.slot] || "0 0 120 136") + '"');
}
function colorSwatchSVG(colorId) {
  var c = colorOf(colorId);
  return '<svg viewBox="0 0 120 100" aria-hidden="true">' +
    '<path d="M60 8 C86 8 102 32 101 58 C100 82 84 94 60 94 C36 94 20 82 19 58 C18 32 34 8 60 8 Z" fill="' +
      c.body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<ellipse cx="60" cy="70" rx="24" ry="20" fill="' + c.belly + '"/>' +
    '<path d="M30 34 C24 48 25 66 32 78 C26 64 26 46 30 34 Z" fill="' + c.wing + '" opacity=".8"/>' +
    '<path d="M90 34 C96 48 95 66 88 78 C94 64 94 46 90 34 Z" fill="' + c.wing + '" opacity=".8"/>' +
    '<ellipse cx="42" cy="30" rx="9" ry="15" transform="rotate(-16 42 30)" fill="#ffffff" opacity=".35"/>' +
    "</svg>";
}
function itemThumbSVG(item) {
  return item.kind === "acc" ? accThumbSVG(item.value) : colorSwatchSVG(item.value);
}
function petAccThumbSVG(accId, kind) {
  if (!accId)
    return '<svg viewBox="0 0 100 92" aria-hidden="true">' +
      '<circle cx="50" cy="46" r="30" fill="none" stroke="#8aa5b8" stroke-width="6"/>' +
      '<path d="M29 67 L71 25" stroke="#8aa5b8" stroke-width="6" stroke-linecap="round"/></svg>';
  var crop = (accId === "alas-mascota" || accId === "mochila-mascota")
    ? "0 4 100 88" : "14 -2 72 78";
  return '<svg viewBox="' + crop + '" aria-hidden="true">' +
    petAccBehindSVG(accId, kind) + petAccFrontSVG(accId, kind) + "</svg>";
}


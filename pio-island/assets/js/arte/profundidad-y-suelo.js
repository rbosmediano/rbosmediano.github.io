"use strict";
/* Pio Island · profundidad, luz, suelo isometrico e interiores
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- v2.23.0: profundidad y luz en todas las salas ----------
   Una capa común sobre cada fondo (detrás de pollitos, muebles
   y carteles, que viven en otra capa): luz que entra por arriba,
   sombra junto a la pared y los rincones, brillo en el suelo con
   su fuga hacia el fondo, primer plano suave abajo y destellos
   vivos. Cada sala con su tinte: cálido en interiores, sol en
   exteriores y focos en la discoteca. No mueve ni tapa nada:
   los fondos se siguen dibujando con su altura de diseño, sin
   estirarse en el móvil. */
function roomDepthOverlay(zoneId) {
  var g = roomGeom, W = g.w, H = g.h, FT = g.floorTop, FH = H - FT;
  var indoor = { cafe: 1, disco: 1, biblioteca: 1, tienda: 1,
    mascotasInt: 1, faroInt: 1, refugio: 1, agencia: 1, nido: 1 }[zoneId];
  var warm = zoneId === "disco" ? "255,150,210"
    : indoor ? "255,196,110" : "255,242,190";
  var shade = zoneId === "disco" ? "24,8,54" : "23,63,95";
  var id = "rd" + zoneId;
  var out = '<defs>' +
    '<linearGradient id="' + id + 'T" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="rgba(' + warm + ',.20)"/>' +
    '<stop offset=".45" stop-color="rgba(' + warm + ',0)"/></linearGradient>' +
    '<linearGradient id="' + id + 'H" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="rgba(' + shade + ',0)"/>' +
    '<stop offset=".55" stop-color="rgba(' + shade + ',.16)"/>' +
    '<stop offset="1" stop-color="rgba(' + shade + ',0)"/></linearGradient>' +
    '<linearGradient id="' + id + 'L" x1="0" y1="0" x2="1" y2="0">' +
    '<stop offset="0" stop-color="rgba(' + shade + ',.17)"/>' +
    '<stop offset="1" stop-color="rgba(' + shade + ',0)"/></linearGradient>' +
    '<linearGradient id="' + id + 'R" x1="1" y1="0" x2="0" y2="0">' +
    '<stop offset="0" stop-color="rgba(' + shade + ',.17)"/>' +
    '<stop offset="1" stop-color="rgba(' + shade + ',0)"/></linearGradient>' +
    '<radialGradient id="' + id + 'P" cx=".5" cy=".5" r=".5">' +
    '<stop offset="0" stop-color="rgba(255,255,255,.17)"/>' +
    '<stop offset=".7" stop-color="rgba(255,255,255,.05)"/>' +
    '<stop offset="1" stop-color="rgba(255,255,255,0)"/></radialGradient>' +
    '<radialGradient id="' + id + 'S" cx=".5" cy=".5" r=".5">' +
    '<stop offset="0" stop-color="rgba(' + warm + ',.34)"/>' +
    '<stop offset="1" stop-color="rgba(' + warm + ',0)"/></radialGradient>' +
    /* La misma luz diagonal del pollito, para toda la sala:
       luz arriba a la izquierda, sombra abajo a la derecha */
    '<linearGradient id="' + id + 'D" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="rgba(255,255,255,.13)"/>' +
    '<stop offset=".42" stop-color="rgba(255,255,255,0)"/>' +
    '<stop offset=".72" stop-color="rgba(' + shade + ',0)"/>' +
    '<stop offset="1" stop-color="rgba(' + shade + ',.15)"/></linearGradient></defs>';
  /* Foco de luz: sol fuera, lámpara cálida dentro, bola en la disco */
  var sunX = zoneId === "disco" ? W * 0.5 : indoor ? W * 0.5 : W * 0.86;
  var sunY = indoor ? H * 0.02 : (g.dh || H) * 0.1;
  out += '<ellipse cx="' + n1(sunX) + '" cy="' + n1(sunY) + '" rx="' +
    n1(W * 0.42) + '" ry="' + n1(H * 0.34) + '" fill="url(#' + id + 'S)"/>';
  if (zoneId === "disco") {
    out += '<polygon class="depth-beam" points="' + n1(W * 0.5) + ',0 ' +
      n1(W * 0.08) + ',' + n1(FT + FH * 0.5) + ' ' + n1(W * 0.3) + ',' +
      n1(FT + FH * 0.55) + '" fill="rgba(255,93,143,.13)"/>' +
      '<polygon class="depth-beam" style="animation-delay:-1.8s" points="' +
      n1(W * 0.5) + ',0 ' + n1(W * 0.7) + ',' + n1(FT + FH * 0.55) + ' ' +
      n1(W * 0.92) + ',' + n1(FT + FH * 0.5) + '" fill="rgba(93,178,240,.13)"/>';
  } else if (!indoor) {
    /* Rayos suaves del sol, en diagonal */
    out += '<polygon class="depth-beam" points="' + n1(W * 0.98) + ',0 ' +
      n1(W * 0.62) + ',' + n1(FT + FH * 0.42) + ' ' + n1(W * 0.8) + ',' +
      n1(FT + FH * 0.46) + ' ' + n1(W * 1.02) + ',' + n1(H * 0.16) +
      '" fill="rgba(255,242,190,.10)"/>';
  }
  /* Velo de luz arriba y sombra de contacto junto a la pared
     (en los palacios sin la banda: cruzaba la segunda planta) */
  out += '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 'D)"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 'T)"/>' +
    (luxuryNestZone(zoneId) ? "" :
      '<rect x="0" y="' + n1(FT - FH * 0.07) + '" width="' + W + '" height="' +
      n1(FH * 0.17) + '" fill="url(#' + id + 'H)"/>');
  /* Brillo suave sobre la plataforma isométrica */
  out += '<ellipse cx="' + n1(W * 0.5) + '" cy="' + n1(FT + FH * 0.58) +
    '" rx="' + n1(W * 0.46) + '" ry="' + n1(FH * 0.4) + '" fill="url(#' + id + 'P)"/>';
  /* Rincones un pelín más oscuros: la sala se recoge */
  out += '<rect width="' + n1(W * 0.1) + '" height="' + H + '" fill="url(#' + id + 'L)"/>' +
    '<rect x="' + n1(W * 0.9) + '" width="' + n1(W * 0.1) + '" height="' + H +
    '" fill="url(#' + id + 'R)"/>';
  /* Primer plano: sombra suave al pie de la plataforma */
  out += '<rect x="0" y="' + n1(H - FH * 0.06) + '" width="' + W +
    '" height="' + n1(FH * 0.06) + '" fill="rgba(' + shade + ',.14)"/>';
  /* Destellos vivos: nieve que brilla fuera, polvo dorado dentro */
  for (var m = 0; m < 9; m++) {
    var mx = W * (0.07 + ((m * 37) % 89) / 100);
    var my = FT + FH * (0.14 + ((m * 53) % 76) / 100);
    out += '<circle class="depth-mote" style="animation-delay:' +
      (m * 0.57).toFixed(2) + 's" cx="' + n1(mx) + '" cy="' + n1(my) +
      '" r="' + (1.8 + (m % 3)) + '" fill="rgba(' +
      (indoor ? "255,214,150" : "210,238,255") + ',.8)"/>';
  }
  return out;
}
/* ---------- Suelo isométrico de cada sala (v2.24.0) ----------
   Plataforma con grosor en la proyección de roomPoint: cara
   superior con baldosas en rombo (o tablas en diagonal en los
   interiores), cara frontal y lateral en sombra, y el suelo
   continuo hasta los laterales, las esquinas y el pie del
   escenario: las baldosas siguen en la misma perspectiva
   fuera del cono, un pelín más hondas, para que no queden
   triángulos muertos y la sala siga bien delimitada por su
   bordillo. Misma luz que el pollito. Se inserta
   en el marcador <!--iso--> de cada fondo, en la capa justa:
   bajo alfombras, estanque, óvalo de carreras, objetos de lujo
   del nido y puertas, que se siguen viendo encima. El Parque y
   la Pista redibujan aquí su camino/valla y su hielo en el
   plano isométrico. */
var ISO_FLOOR = {
  snow:  { top1: "#ffffff", top2: "#d7eaf8", side: "#a9c6de", front: "#8fb8d8",
           sur1: "#e6f2fb", sur2: "#bfdaf0", line: "rgba(95,150,200,.38)", kind: "snow" },
  ice:   { top1: "#f2fbff", top2: "#cdeffd", side: "#93c8e8", front: "#74aed6",
           sur1: "#dcf3fd", sur2: "#a9d9f4", line: "rgba(70,140,200,.42)", kind: "snow" },
  stone: { top1: "#eef4fa", top2: "#c9d9e8", side: "#93a9bf", front: "#7790a8",
           sur1: "#d8e4ef", sur2: "#a5bccd", line: "rgba(90,120,150,.5)", kind: "stone" },
  woodD: { top1: "#d9a05f", top2: "#a8743c", side: "#7a4d24", front: "#5d3c17",
           sur1: "#bd9059", sur2: "#8a5f30", line: "rgba(90,55,25,.5)", kind: "wood" },
  wood:  { top1: "#d9a868", top2: "#b07a42", side: "#7a4d24", front: "#5d3c17",
           sur1: "#c79a5e", sur2: "#96683a", line: "rgba(90,55,25,.5)", kind: "wood" },
  woodL: { top1: "#f0c491", top2: "#d99a5b", side: "#a8743c", front: "#8a5a2b",
           sur1: "#e2b47d", sur2: "#ba874c", line: "rgba(110,70,35,.45)", kind: "wood" },
  sand:  { top1: "#f4e3bc", top2: "#dec08e", side: "#b89a5e", front: "#97793f",
           sur1: "#e7d2a2", sur2: "#c3a46c", line: "rgba(130,100,55,.45)", kind: "wood" },
  disco: { top1: "#46257e", top2: "#2a1454", side: "#1d0f3d", front: "#140830",
           sur1: "#2c1660", sur2: "#180b3c", line: "rgba(180,140,255,.4)", kind: "disco" },
  spy:   { top1: "#2c4468", top2: "#1d2f4d", side: "#14233c", front: "#0d1830",
           sur1: "#22355c", sur2: "#16233f", line: "rgba(127,212,242,.45)", kind: "wood" },
  grass: { top1: "#7ed957", top2: "#57b86e", side: "#3f9e57", front: "#2e8b57",
           sur1: "#6fce7f", sur2: "#4caf6d", line: "rgba(46,139,87,.5)", kind: "wood" },
  rosa:  { top1: "#ffd9e6", top2: "#f7a8c4", side: "#d97ba3", front: "#c2185b",
           sur1: "#ffe3ec", sur2: "#f2b8d0", line: "rgba(194,24,91,.4)", kind: "stone" },
  menta: { top1: "#d8f6ec", top2: "#9fe3c8", side: "#5cb894", front: "#2e8b6e",
           sur1: "#e6faf1", sur2: "#b8ecd6", line: "rgba(46,139,110,.42)", kind: "stone" },
  lavanda: { top1: "#e6defa", top2: "#bda8ec", side: "#8f76c9", front: "#6d4fa1",
           sur1: "#efe9fc", sur2: "#cdbcf2", line: "rgba(109,79,161,.42)", kind: "stone" }
};
var ISO_ZONE_FLOOR = { plaza: "snow", tiendas: "snow", parque: "snow",
  tiovivo: "snow", montana: "snow", bosque: "snow", granja: "snow",
  circuito: "snow", playa: "sand", muelle: "wood", pista: "ice", faro: "stone", cafe: "woodD",
  biblioteca: "woodD", faroInt: "wood", tienda: "woodL",
  mascotasInt: "sand", disco: "disco", refugio: "woodD", agencia: "spy", jardin: "grass" };
function isoFloorSVG(zoneId) {
  var g = roomGeom, W = g.w, H = g.h, FT = g.floorTop, FH = H - FT;
  var iso = isoOf(g);
  var pal = ISO_FLOOR[ISO_ZONE_FLOOR[zoneId] || "snow"];
  var indoor = { cafe: 1, disco: 1, biblioteca: 1, tienda: 1,
    mascotasInt: 1, faroInt: 1, refugio: 1, agencia: 1, nido: 1 }[zoneId];
  var sceneFloor = typeof sceneEditorFloor === "function"
    ? sceneEditorFloor(zoneId) : "";
  if (sceneFloor && ISO_FLOOR[sceneFloor]) pal = ISO_FLOOR[sceneFloor];
  else if (zoneId === "nido") {
    var data = currentNestData(), style = nestStyle(data.style);
    var fl = style.id === "clasico" ? nestFloor(data.floor)
      : { floor: style.floor, line: style.line };
    pal = { top1: fl.floor, top2: fl.line, side: shadeHex(fl.line, 0.82),
      front: shadeHex(fl.line, 0.66), sur1: shadeHex(fl.line, 0.98),
      sur2: shadeHex(fl.line, 0.8), line: "rgba(60,40,20,.35)", kind: "wood" };
  }
  function pt(u, v) {
    var q = roomPoint(u, v);
    return [q.x, q.y];
  }
  /* Punto del suelo continuo: como pt, pero la rejilla sigue
     más allá del frente (v > 1) hasta el pie del escenario */
  function ept(u, v) {
    if (v <= 1) return pt(u, v);
    var t = isoOf(g);
    return [t.cx + (u - 0.5) * (t.frontW + (t.frontW - t.backW) * (v - 1)),
      t.frontY + (v - 1) * FH * 1.06];
  }
  function poly(pts, fill, extra) {
    return '<polygon points="' + pts.map(function (p) {
      return n1(p[0]) + "," + n1(p[1]);
    }).join(" ") + '" fill="' + fill + '"' + (extra ? " " + extra : "") + "/>";
  }
  function line(a, b, stroke, w, extra) {
    return '<path d="M' + n1(a[0]) + " " + n1(a[1]) + " L" + n1(b[0]) + " " +
      n1(b[1]) + '" stroke="' + stroke + '" stroke-width="' + w +
      '" stroke-linecap="round"' + (extra ? " " + extra : "") + "/>";
  }
  function isoEllipse(cu, cv, ru, rv, fill, extra) {
    var c = pt(cu, cv), t = isoOf(g);
    var dxdv = (cu - 0.5) * (t.frontW - t.backW);
    var dydv = (t.frontY - t.backY) * 1.18 *
      Math.pow(Math.max(cv, 0.02), 0.18);
    return '<ellipse cx="0" cy="0" rx="' + ru + '" ry="' + rv +
      '" transform="matrix(' + n1(floorWidthAt(cv, g)) + " 0 " +
      n1(dxdv) + " " + n1(dydv) + " " + n1(c[0]) + " " + n1(c[1]) +
      ')" fill="' + fill + '" vector-effect="non-scaling-stroke"' +
      (extra ? " " + extra : "") + "/>";
  }
  var A = pt(0, 0), B = pt(1, 0), C = pt(1, 1), D = pt(0, 1);
  var discoCols = ["#ff5d8f", "#5db2f0", "#ffd93b",
    "#7ed957", "#b388e6", "#ffb52e"];
  var thick = clamp(FH * 0.055, 10, 20), id = "iso" + zoneId;
  var out = "<defs>" +
    '<linearGradient id="' + id + 'T" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="' + pal.top1 + '"/>' +
    '<stop offset="1" stop-color="' + pal.top2 + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'S" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="' + pal.sur1 + '"/>' +
    '<stop offset="1" stop-color="' + pal.sur2 + '"/></linearGradient>' +
    '<clipPath id="' + id + 'C">' + poly([A, B, C, D], "#000") +
    "</clipPath>" +
    '<clipPath id="' + id + 'O">' +
    poly([[0, A[1]], [W, B[1]], [W, H], [0, H]], "#000") +
    "</clipPath></defs>";
  /* Suelo continuo hasta los bordes: la misma rejilla en cono
     sigue fuera de la plataforma, hasta los laterales, las
     esquinas y el pie del escenario. Un pelín más hondo que
     la sala para que el bordillo la siga delimitando, pero
     sin triángulos vacíos ni fondo muerto. */
  out += poly([[0, A[1]], [W, B[1]], [W, H], [0, H]], "url(#" + id + "S)");
  out += '<g clip-path="url(#' + id + 'O)">';
  var aCols = 8, aRows = 6;
  for (var ar = 0; ar <= aRows; ar++) {
    var av0 = ar / aRows, av1 = (ar + 1) / aRows;
    if (pal.kind === "wood") {
      out += poly([ept(-0.4, av0), ept(1.4, av0), ept(1.4, av1),
        ept(-0.4, av1)],
        ar % 2 ? "rgba(90,55,25,.12)" : "rgba(255,240,210,.09)");
    } else {
      for (var ac = -3; ac < aCols + 3; ac++) {
        var aCell = [ept(ac / aCols, av0), ept((ac + 1) / aCols, av0),
          ept((ac + 1) / aCols, av1), ept(ac / aCols, av1)];
        if (pal.kind === "disco")
          out += poly(aCell, discoCols[(ar * 3 + ac + 30) % discoCols.length],
            'opacity="' + ((ar + ac) % 2 ? 0.34 : 0.15) + '"');
        else if ((ar + ac) % 2)
          out += poly(aCell, "rgba(110,160,210,.10)");
        else
          out += poly(aCell, "rgba(255,255,255,.13)");
      }
    }
  }
  for (var ag = -3; ag <= aCols + 3; ag++)
    out += line(ept(ag / aCols, 0), ept(ag / aCols, 1.18), pal.line, 2);
  for (var ah = indoor ? 1 : 0; ah <= aRows + 1; ah++)
    out += line(ept(-0.4, ah / aRows), ept(1.4, ah / aRows), pal.line, 2);
  /* Luz diagonal también fuera del cono, como la del pollito */
  out += poly([[0, A[1]], [W * 0.42, A[1]], [W * 0.16, H], [0, H]],
      "rgba(255,255,255,.08)") +
    poly([[W * 0.78, B[1]], [W, B[1]], [W, H], [W * 0.88, H]],
      "rgba(23,63,95,.07)");
  out += "</g>";
  /* Sin banda de zócalo junto a la pared: su borde superior
     era una línea horizontal más en los interiores. */
  /* Sombra de la plataforma y sus caras con grosor */
  out += poly([[D[0] + 8, D[1] + thick + 5], [C[0] + 8, C[1] + thick + 5],
      [C[0] + 18, C[1] + thick + 14], [D[0] + 18, D[1] + thick + 14]],
      "rgba(23,63,95,.22)") +
    poly([A, D, [D[0], D[1] + thick], [A[0], A[1] + thick]], pal.side,
      'stroke="rgba(23,63,95,.35)" stroke-width="2.5" stroke-linejoin="round"') +
    poly([B, C, [C[0], C[1] + thick], [B[0], B[1] + thick]], pal.side,
      'stroke="rgba(23,63,95,.35)" stroke-width="2.5" stroke-linejoin="round"') +
    poly([D, C, [C[0], C[1] + thick], [D[0], D[1] + thick]], pal.front,
      'stroke="rgba(23,63,95,.35)" stroke-width="2.5" stroke-linejoin="round"');
  for (var fi = 1; fi < 12; fi++) {
    var fp = pt(fi / 12, 1);
    out += line(fp, [fp[0], fp[1] + thick], "rgba(255,255,255,.14)", 3);
  }
  if (pal.kind === "snow") {
    /* Nieve colgando del borde frontal de la plataforma */
    for (var si = 0; si <= 16; si++) {
      var sp = pt(si / 16, 1);
      out += '<circle cx="' + n1(sp[0]) + '" cy="' + n1(sp[1] + 2) + '" r="' +
        n1(thick * 0.34) + '" fill="#ffffff" opacity=".85"/>';
    }
  }
  /* Cara superior con baldosas en rombo / tablas en diagonal.
     En interiores sin borde trasero: la pared se posa en el
     suelo sin línea entre medias (solo quedan los bordes
     laterales y el frontal de la plataforma). */
  if (indoor) {
    out += poly([A, B, C, D], "url(#" + id + "T)") +
      line(A, D, "rgba(23,63,95,.4)", 3) +
      line(D, C, "rgba(23,63,95,.4)", 3) +
      line(C, B, "rgba(23,63,95,.4)", 3);
  } else {
    out += poly([A, B, C, D], "url(#" + id + "T)",
      'stroke="rgba(23,63,95,.4)" stroke-width="3" stroke-linejoin="round"');
  }
  out += '<g clip-path="url(#' + id + 'C)">';
  var cols = 8, rows = 6;
  for (var r = 0; r < rows; r++) {
    if (pal.kind === "wood") {
      out += poly([pt(0, r / rows), pt(1, r / rows), pt(1, (r + 1) / rows),
        pt(0, (r + 1) / rows)],
        r % 2 ? "rgba(90,55,25,.13)" : "rgba(255,240,210,.10)");
    } else {
      for (var c = 0; c < cols; c++) {
        var cell = [pt(c / cols, r / rows), pt((c + 1) / cols, r / rows),
          pt((c + 1) / cols, (r + 1) / rows), pt(c / cols, (r + 1) / rows)];
        if (pal.kind === "disco")
          out += poly(cell, discoCols[(r * 3 + c) % discoCols.length],
            'opacity="' + ((r + c) % 2 ? 0.5 : 0.22) + '"');
        else if ((r + c) % 2)
          out += poly(cell, "rgba(120,170,220,.10)");
        else
          out += poly(cell, "rgba(255,255,255,.12)");
      }
    }
  }
  for (var gi = 0; gi <= cols; gi++)
    out += line(pt(gi / cols, 0), pt(gi / cols, 1), pal.line, 2);
  for (var gj = indoor ? 1 : 0; gj <= rows; gj++)
    out += line(pt(0, gj / rows), pt(1, gj / rows), pal.line, 2);
  /* Luz diagonal, como la del pollito: arriba a la izquierda */
  out += poly([A, pt(0.55, 0), pt(0.25, 1), D], "rgba(255,255,255,.10)") +
    poly([pt(0.75, 0), B, C, pt(0.85, 1)], "rgba(23,63,95,.07)");
  out += "</g>";
  if (zoneId === "parque") {
    /* Camino de piedras en el plano, hacia el hueco de la valla */
    out += poly([pt(0.435, 0), pt(0.585, 0), pt(0.585, 1), pt(0.435, 1)],
      "#e3d5b8", 'stroke="#c9b58c" stroke-width="3" stroke-linejoin="round"');
    for (var st = 0; st < 7; st++) {
      var sc = pt(0.51 + (st % 2 ? 0.028 : -0.028), 0.08 + st * 0.14);
      out += '<ellipse cx="' + n1(sc[0]) + '" cy="' + n1(sc[1]) + '" rx="' +
        n1(W * 0.027) + '" ry="' + n1(FH * 0.027) + '" transform="rotate(4 ' +
        n1(sc[0]) + " " + n1(sc[1]) + ')" fill="#d5c29c" stroke="#bfa87e" stroke-width="2.6"/>';
    }
    /* Valla de lado a lado del escenario, con su hueco para el
       camino: los postes coinciden con los del fondo y la
       valla cierra también las esquinas del suelo continuo */
    [0.035, 0.085].forEach(function (fy) {
      out += line([A[0], FT + FH * fy], [W * 0.45, FT + FH * fy], "#a06a35", 5) +
        line([W * 0.6, FT + FH * fy], [B[0], FT + FH * fy], "#a06a35", 5);
    });
    for (var fp2 = 0; fp2 <= 20; fp2++) {
      if (fp2 >= 9 && fp2 <= 11) continue;
      var fx3 = A[0] + (B[0] - A[0]) * fp2 / 20;
      out += '<rect x="' + n1(fx3 - 4) + '" y="' + n1(FT - FH * 0.015) +
        '" width="8" height="' + n1(FH * 0.145) + '" rx="3.5" fill="#8a5a2b" stroke="' +
        INK + '" stroke-width="2.2"/>' +
        '<ellipse cx="' + n1(fx3) + '" cy="' + n1(FT - FH * 0.015) +
        '" rx="7" ry="4" fill="#ffffff"/>';
    }
  } else if (zoneId === "pista") {
    /* Tablas traseras siguiendo el borde isométrico */
    var bh = FH * 0.13;
    out += poly([[A[0], A[1] - bh], [B[0], B[1] - bh], B, A],
        "#ffffff", 'stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"') +
      poly([[A[0], A[1] - bh * 0.42], [B[0], B[1] - bh * 0.42],
        [B[0], B[1] - bh * 0.12], [A[0], A[1] - bh * 0.12]], "#2b84d8") +
      /* Tablas laterales siguiendo los bordes del cono */
      poly([A, D, [D[0], D[1] - bh * 0.8], [A[0], A[1] - bh]],
        "#eaf6ff", 'stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"') +
      poly([B, C, [C[0], C[1] - bh * 0.8], [B[0], B[1] - bh]],
        "#d9eefc", 'stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"');
    for (var bp = 1; bp < 10; bp++) {
      var bpt = pt(bp / 10, 0);
      out += line([bpt[0], bpt[1] - bh + 3], [bpt[0], bpt[1] - 3],
        "#bcd9f2", 3.4);
    }
    /* Hielo ovalado en el plano, con sus líneas */
    out += isoEllipse(0.5, 0.52, 0.435, 0.45, "#ffffff") +
      isoEllipse(0.5, 0.52, 0.42, 0.435, "#bdeffd",
        'stroke="#5db2f0" stroke-width="4.5"') +
      isoEllipse(0.5, 0.52, 0.36, 0.37, "#d6f2ff") +
      isoEllipse(0.5, 0.52, 0.1, 0.11, "none",
        'stroke="#5db2f0" stroke-width="4"') +
      line(pt(0.5, 0.09), pt(0.5, 0.95), "#ff8fab", 4, 'opacity=".75"') +
      isoEllipse(0.24, 0.52, 0.065, 0.075, "none",
        'stroke="#8fd0a8" stroke-width="3.6"') +
      isoEllipse(0.76, 0.52, 0.065, 0.075, "none",
        'stroke="#8fd0a8" stroke-width="3.6"');
    for (var mk = 0; mk < 6; mk++) {
      var mp = pt(0.2 + (mk % 3) * 0.28, 0.3 + Math.floor(mk / 3) * 0.42);
      out += '<path d="M' + n1(mp[0]) + " " + n1(mp[1]) + " Q" +
        n1(mp[0] + W * 0.05) + " " + n1(mp[1] - FH * 0.05) + " " +
        n1(mp[0] + W * 0.1) + " " + n1(mp[1] + FH * 0.01) +
        '" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>';
    }
    /* Salida a cuadros, en rombo */
    for (var qx = 0; qx < 6; qx++) for (var qy = 0; qy < 2; qy++) {
      var qu = 0.17 + qx * 0.023, qv = 0.8 + qy * 0.055;
      out += poly([pt(qu, qv), pt(qu + 0.023, qv), pt(qu + 0.023, qv + 0.055),
        pt(qu, qv + 0.055)], (qx + qy) % 2 ? "#274b63" : "#ffffff",
        'stroke="rgba(23,63,95,.4)" stroke-width="1.6"');
    }
  } else if (zoneId === "disco") {
    out += isoEllipse(0.3, 0.45, 0.2, 0.22, "rgba(255,93,143,.16)") +
      isoEllipse(0.72, 0.62, 0.2, 0.22, "rgba(93,178,240,.16)");
  }
  /* Salidas clarísimas: camino señalizado con flechas en el
     borde por el que se pasa al lugar vecino (el letrero con
     el destino va en la esquina, encima del camino). Tocar el
     camino lleva a tu pollito hasta el borde y pasa, como
     siempre; las puertas de los interiores llevan su SALIR. */
  var zone = (typeof ZONES !== "undefined" && ZONES[zoneId]) || {};
  function exitPath(side) {
    var uEdge = side < 0 ? 0 : 1, outerX = side < 0 ? 0 : W;
    /* El camino sigue por el suelo continuo hasta el mismo
       borde del escenario: se ve que por ahí se pasa */
        /* Solo la franja de AFUERA, pegada al borde del escenario:
       dentro de la sala no hay franja ni linea que estorbe */
    var o = poly([pt(uEdge, 0.16), [outerX, pt(uEdge, 0.16)[1]],
      [outerX, H], pt(uEdge, 1)], "rgba(255,217,59,.34)");
    o += line([outerX - side * 2, pt(uEdge, 0.16)[1]],
      [outerX - side * 2, H], "rgba(255,255,255,.8)", 3.5);
    [0.3, 0.52, 0.74].forEach(function (v) {
      var edge = pt(uEdge, v);
      var cx2 = (edge[0] + outerX) / 2;
      var k2 = Math.min(clamp(W * 0.02, 9, 20),
        Math.abs(edge[0] - outerX) * 0.3);
      if (k2 < 4) return;
      o += '<path d="M' + n1(cx2 - side * k2 * 0.55) + " " + n1(edge[1] - k2) +
        " L" + n1(cx2 + side * k2 * 0.75) + " " + n1(edge[1]) +
        " L" + n1(cx2 - side * k2 * 0.55) + " " + n1(edge[1] + k2) +
        '" fill="none" stroke="#ffffff" stroke-width="' + n1(k2 * 0.42) +
        '" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>' +
        '<path d="M' + n1(cx2 - side * k2 * 0.55) + " " + n1(edge[1] - k2) +
        " L" + n1(cx2 + side * k2 * 0.75) + " " + n1(edge[1]) +
        " L" + n1(cx2 - side * k2 * 0.55) + " " + n1(edge[1] + k2) +
        '" fill="none" stroke="#d98e04" stroke-width="' + n1(k2 * 0.2) +
        '" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    return '<g class="exit-guide">' + o + "</g>";
  }
  /* Lateral sin salida: cerrado y decorado, sin camino ni
     flechas. En los interiores con puerta (Cafetería, Tienda,
     Mascotas, Discoteca, Biblioteca, Faro y nidos) los dos
     laterales van así: solo se sale por la puerta SALIR. */
  function closedSide(side) {
    /* En interiores el lateral cerrado es la pared lateral:
       ni tachuelas ni maceteros fuera del límite */
    if (indoor) return "";
    var uEdge = side < 0 ? 0 : 1, outerX = side < 0 ? 0 : W, o = "";
    var trim = pal.kind === "disco" ? ["#ff5d8f", "#5db2f0"]
      : pal.kind === "wood" || pal.kind === "sand" ? ["#f2c184", "#e8a75c"]
      : ["#ffffff", "#cfe6f7"];
    [0.26, 0.4, 0.54, 0.68, 0.82].forEach(function (v, i) {
      var edge = pt(uEdge, v);
      var cx2 = edge[0];
      var aw = Math.abs(edge[0] - outerX);
      if (pal.kind === "snow" || pal.kind === "ice" || pal.kind === "stone") {
        /* Montoncito de nieve posado en el borde cerrado */
        o += '<ellipse cx="' + n1(cx2) + '" cy="' + n1(edge[1]) +
          '" rx="' + n1(Math.max(6, aw * 0.4)) + '" ry="' +
          n1(clamp(FH * 0.028, 4, 11)) + '" fill="#ffffff" opacity=".85"/>' +
          '<ellipse cx="' + n1(cx2 - aw * 0.12) + '" cy="' +
          n1(edge[1] - clamp(FH * 0.016, 2, 6)) + '" rx="' +
          n1(Math.max(4, aw * 0.22)) + '" ry="' +
          n1(clamp(FH * 0.02, 3, 8)) + '" fill="#ffffff" opacity=".9"/>';
      } else {
        /* Tachuelas del zócalo / neón siguiendo el bordillo */
        o += '<circle cx="' + n1(cx2) + '" cy="' + n1(edge[1]) + '" r="' +
          n1(clamp(Math.min(W, FH) * 0.014, 3.5, 7)) + '" fill="' +
          trim[i % 2] + '" stroke="rgba(23,63,95,.35)" stroke-width="1.8" opacity=".92"/>';
      }
    });
    /* Esquina delantera vestida: macetero dentro, nieve fuera,
       neón en la disco. Detrás de los pollitos, sin tapar nada */
    var px2 = side < 0 ? D[0] + W * 0.04 : C[0] - W * 0.04, py2 = H - FH * 0.03;
    if (indoor && pal.kind !== "disco") {
      o += '<ellipse cx="' + n1(px2) + '" cy="' + n1(py2) + '" rx="' +
          n1(W * 0.042) + '" ry="' + n1(FH * 0.042) +
          '" fill="#3f9e57" stroke="rgba(23,63,95,.35)" stroke-width="2.4"/>' +
        '<ellipse cx="' + n1(px2 - W * 0.016) + '" cy="' + n1(py2 - FH * 0.03) +
          '" rx="' + n1(W * 0.026) + '" ry="' + n1(FH * 0.03) +
          '" fill="#57b86e"/>' +
        '<circle cx="' + n1(px2 - W * 0.018) + '" cy="' + n1(py2 - FH * 0.045) +
          '" r="' + n1(clamp(W * 0.008, 3, 6)) + '" fill="#ff8fab"/>' +
        '<circle cx="' + n1(px2 + W * 0.014) + '" cy="' + n1(py2 - FH * 0.02) +
          '" r="' + n1(clamp(W * 0.008, 3, 6)) + '" fill="#ffd93b"/>';
    } else {
      o += '<ellipse cx="' + n1(px2) + '" cy="' + n1(py2) + '" rx="' +
          n1(W * 0.05) + '" ry="' + n1(FH * 0.04) + '" fill="' +
          (pal.kind === "disco" ? "rgba(255,93,143,.35)" : "#ffffff") +
          '" opacity=".9"/>' +
        '<ellipse cx="' + n1(px2 - side * W * 0.018) + '" cy="' +
          n1(py2 - FH * 0.032) + '" rx="' + n1(W * 0.03) + '" ry="' +
          n1(FH * 0.028) + '" fill="' +
          (pal.kind === "disco" ? "rgba(93,178,240,.35)" : "#ffffff") +
          '" opacity=".9"/>';
    }
    return o;
  }
  if (zone.left) out += exitPath(-1);
  else if (zoneId !== "muelle" && zoneId !== "faro") out += closedSide(-1);
  if (zone.right) out += exitPath(1); else out += closedSide(1);
  if (zoneId === "playa") {
    /* Camino de abajo de la Playa al Muelle, con flechas */
    out += '<g class="exit-guide">' +
      poly([pt(0.37, 0.8), pt(0.69, 0.8), pt(0.69, 1), pt(0.37, 1)],
        "rgba(255,217,59,.26)");
    [0.88, 0.96].forEach(function (dv) {
      var c = pt(0.53, dv);
      var k = clamp(W * 0.018, 8, 17);
      out += '<path d="M' + n1(c[0] - k) + " " + n1(c[1] - k * 0.55) +
        " L" + n1(c[0]) + " " + n1(c[1] + k * 0.75) +
        " L" + n1(c[0] + k) + " " + n1(c[1] - k * 0.55) +
        '" fill="none" stroke="#ffffff" stroke-width="' + n1(k * 0.42) +
        '" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>';
    });
    out += "</g>";
  }
  if (zoneId === "muelle") {
    /* Vuelta a la Playa por la puerta de la valla, a la
       izquierda: franja y flechas hacia la puerta, nada
       señalando abajo, que por ahí no se sale */
    out += '<g class="exit-guide">' +
      poly([pt(0, 0.53), pt(0.31, 0.53), pt(0.31, 0.69), pt(0, 0.69)],
        "rgba(255,217,59,.3)");
    /* A la derecha de la caja y la puerta, sobre las tablas
       libres: si van encima de la puerta no se ven */
    [0.27, 0.2].forEach(function (du) {
      var c = pt(du, 0.61);
      var k = clamp(W * 0.016, 7, 15);
      out += '<path d="M' + n1(c[0] + k * 0.55) + " " + n1(c[1] - k) +
        " L" + n1(c[0] - k * 0.75) + " " + n1(c[1]) +
        " L" + n1(c[0] + k * 0.55) + " " + n1(c[1] + k) +
        '" fill="none" stroke="#ffffff" stroke-width="' + n1(k * 0.42) +
        '" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>' +
        '<path d="M' + n1(c[0] + k * 0.55) + " " + n1(c[1] - k) +
        " L" + n1(c[0] - k * 0.75) + " " + n1(c[1]) +
        " L" + n1(c[0] + k * 0.55) + " " + n1(c[1] + k) +
        '" fill="none" stroke="#d98e04" stroke-width="' + n1(k * 0.2) +
        '" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    out += "</g>";
  }
  if (zoneId === "faro") {
    /* Salida al Muelle por la puerta de la izquierda */
    out += '<g class="exit-guide">' +
      poly([pt(0, 0.52), pt(0.3, 0.52), pt(0.3, 0.7), pt(0, 0.7)],
        "rgba(255,217,59,.28)");
    [0.24, 0.17].forEach(function (du) {
      var c = pt(du, 0.61);
      var k = clamp(W * 0.016, 7, 15);
      out += '<path d="M' + n1(c[0] + k * 0.55) + " " + n1(c[1] - k) +
        " L" + n1(c[0] - k * 0.75) + " " + n1(c[1]) +
        " L" + n1(c[0] + k * 0.55) + " " + n1(c[1] + k) +
        '" fill="none" stroke="#ffffff" stroke-width="' + n1(k * 0.42) +
        '" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>' +
        '<path d="M' + n1(c[0] + k * 0.55) + " " + n1(c[1] - k) +
        " L" + n1(c[0] - k * 0.75) + " " + n1(c[1]) +
        " L" + n1(c[0] + k * 0.55) + " " + n1(c[1] + k) +
        '" fill="none" stroke="#d98e04" stroke-width="' + n1(k * 0.2) +
        '" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    out += "</g>";
  }
  if (zoneId === "parque") {
    /* Camino entre el Parque y el Bosque, con flechas (en el
       Bosque el camino ya va dibujado entero en su escenario) */
    var up = true;
    var v0 = up ? 0 : 0.78, v1 = up ? 0.22 : 1;
    out += poly([pt(0.435, v0), pt(0.585, v0), pt(0.585, v1), pt(0.435, v1)],
      "rgba(255,217,59,.26)");
    [0.06, 0.15].forEach(function (dv) {
      var c = pt(0.51, up ? dv : 1 - dv);
      var k = clamp(W * 0.018, 8, 17);
      var dir = up ? -1 : 1;
      out += '<path d="M' + n1(c[0] - k) + " " + n1(c[1] - dir * k * 0.55) +
        " L" + n1(c[0]) + " " + n1(c[1] + dir * k * 0.75) +
        " L" + n1(c[0] + k) + " " + n1(c[1] - dir * k * 0.55) +
        '" fill="none" stroke="#ffffff" stroke-width="' + n1(k * 0.42) +
        '" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>';
    });
  }
  /* Bordillo que delimita la sala sobre el suelo continuo:
     sombra del canto y filo de luz, como el pollito */
  out += line(A, D, pal.side, 7, 'opacity=".55"') +
    line(B, C, pal.side, 7, 'opacity=".55"') +
    line(D, C, pal.front, 7, 'opacity=".5"') +
    line(A, B, "rgba(255,255,255,.85)", 3.5) +
    line(A, D, "rgba(255,255,255,.6)", 3.5) +
    line(B, C, "rgba(255,255,255,.4)", 3.5) +
    line(D, C, "rgba(255,255,255,.45)", 3);
  return out;
}

/* ---------- Interiores con el 3D del pollito ----------
   La misma luz de El aletitas (entra por arriba a la izquierda,
   sombra suave abajo a la derecha, brillo en el borde) aplicada
   a la caja de cada interior: paredes laterales que giran en
   perspectiva hacia ti, techo con cornisa y su sombra, velo
   diagonal sobre la pared del fondo, sombra de contacto donde
   la pared se posa en la plataforma isométrica, charco de luz
   sesgado en el suelo y rincones recogidos. Cada sala con su
   tinte (cálido en Cafetería y Biblioteca, rosa en la Tienda,
   turquesa en Mascotas, neón en la Discoteca, luz de ventana
   en el Faro y el color de cada estilo de nido, clásico,
   especiales y de lujo). Es solo pintura translúcida sobre el
   fondo, detrás de pollitos, muebles y botones: no tapa
   carteles ni puertas y no mueve ninguna interacción. */
var INTERIOR_TINT = {
  cafe:       { warm: "255,196,110", shade: "96,58,24",  pool: "255,214,150" },
  biblioteca: { warm: "255,205,130", shade: "92,60,28",  pool: "255,220,165" },
  tienda:     { warm: "255,190,215", shade: "120,44,80", pool: "255,205,225" },
  mascotasInt:{ warm: "175,240,245", shade: "20,90,102", pool: "190,245,248" },
  disco:      { warm: "255,150,210", shade: "24,8,54",   pool: "200,150,255" },
  faroInt:    { warm: "255,226,170", shade: "70,60,40",  pool: "210,238,255" },
  refugio:    { warm: "255,190,110", shade: "92,52,20",  pool: "255,214,150" },
  agencia:    { warm: "140,210,255", shade: "10,18,40",  pool: "150,220,255" },
};
var NEST_TINT = {
  clasico: { warm: "255,205,140", shade: "96,62,28",  pool: "255,220,170" },
  prado:   { warm: "215,250,190", shade: "52,96,44",  pool: "225,252,200" },
  bosque:  { warm: "205,240,190", shade: "48,80,40",  pool: "215,245,200" },
  aurora:  { warm: "150,240,205", shade: "18,34,72",  pool: "170,245,220" },
  hielo:   { warm: "205,245,255", shade: "52,110,150",pool: "220,250,255" },
  dorado:  { warm: "255,225,150", shade: "130,86,16", pool: "255,232,170" },
  galaxia: { warm: "195,170,255", shade: "20,18,66",  pool: "205,185,255" },
  arcoiris:{ warm: "255,205,230", shade: "150,80,130",pool: "255,225,240" },
  estrellas:{ warm: "255,230,160", shade: "24,28,80", pool: "255,240,190" }
};
/* Paredes laterales opacas de los interiores (v2.24.0): dos
   caras en perspectiva desde las esquinas traseras del suelo
   en cono hasta los bordes delanteros del escenario. Tapan
   las franjas exteriores del fondo y del suelo continuo, así
   la sala queda alineada con su límite jugable: la pared del
   fondo, la puerta y los muebles viven dentro del cuadrado y
   los laterales giran hacia ti como en una caja de verdad.
   Luz del pollito: izquierda luminosa, derecha en sombra,
   zócalo siguiendo el borde del suelo y un aplique y un
   cuadrito en perspectiva en cada lateral. */
var SIDE_WALL = {
  cafe:       ["#f6d7ab", "#e3b57e"],
  biblioteca: ["#ecd6ae", "#d2ae7c"],
  tienda:     ["#ffd6e6", "#efabc6"],
  mascotasInt:["#c4f0ee", "#93d6d2"],
  disco:      ["#3d2c63", "#2a1e47"],
  faroInt:    ["#d7e7f2", "#aec9dc"],
  refugio:    ["#9a6a38", "#7c5326"],
  agencia:    ["#24365c", "#182847"]
};
var NEST_SIDE_WALL = {
  clasico: ["#ffe0ba", "#efc184"], prado: ["#d5f3c4", "#a9dc90"],
  bosque: ["#c9ecbc", "#9bd184"], aurora: ["#263a66", "#18264a"],
  hielo: ["#d4f2ff", "#a5d8f0"], dorado: ["#ffe6a6", "#efc86a"],
  galaxia: ["#2e2660", "#1f1946"], arcoiris: ["#ffe3f0", "#ffc2d6"],
  estrellas: ["#2a3566", "#1d2547"]
};
function sideWallsSVG(zoneId) {
  var cols = SIDE_WALL[zoneId];
  if (zoneId === "nido")
    cols = NEST_SIDE_WALL[nestStyle(currentNestData().style).id] ||
      NEST_SIDE_WALL.clasico;
  if (!cols) return "";
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H;
  var iso = isoOf(g), bs = backSpan(g);
  var A = [bs.l, iso.backY], B = [bs.r, iso.backY];
  var D = [iso.cx - iso.frontW / 2, iso.frontY];
  var C = [iso.cx + iso.frontW / 2, iso.frontY];
  function pts(list) {
    return list.map(function (q) { return n1(q[0]) + "," + n1(q[1]); }).join(" ");
  }
  function lerp(p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
  var out = "";
  [[0, A, D, cols[0], 1], [W, B, C, cols[1], -1]].forEach(function (side) {
    var edgeX = side[0], back = side[1], front = side[2], col = side[3], dir = side[4];
    /* Cara lateral completa: del borde del escenario a la
       esquina trasera y bajando por el lateral del suelo */
    out += scenePiece("Pared lateral", '<polygon points="' + pts([[edgeX, 0], [back[0], 0], back, front,
        [edgeX, H]]) + '" fill="' + col + '"/>');
    /* Velo de luz: claro junto a la esquina trasera en el
       lado luminoso, sombra creciente en el contrario */
    out += scenePiece("Luz de la pared lateral", '<polygon points="' + pts([[edgeX, 0], [back[0], 0], back, front,
        [edgeX, H]]) + '" fill="rgba(' +
      (dir > 0 ? "255,255,255,.16" : "23,63,95,.20") + ')"/>');
    /* Paneles verticales en perspectiva, cada vez más anchos
       al acercarse, como las juntas de una pared de verdad */
    [0.34, 0.62].forEach(function (t) {
      var top = [edgeX + (back[0] - edgeX) * (1 - t), 0];
      var bot = lerp(back, front, t);
      out += scenePiece("Panel de la pared lateral", '<path d="M' + n1(top[0]) + ' 0 L' + n1(bot[0]) + ' ' + n1(bot[1]) +
        '" stroke="rgba(23,63,95,.14)" stroke-width="3"/>');
    });
    /* Friso alto siguiendo la perspectiva del techo */
    var fr2 = [back[0], DH * 0.1];
    out += scenePiece("Friso de la pared lateral", '<polygon points="' + pts([[edgeX, DH * 0.1], fr2,
        [back[0], DH * 0.145], [edgeX, DH * 0.145]]) +
      '" fill="rgba(255,255,255,.20)"/>');
    /* Zócalo con grosor pegado al borde del suelo */
    var sk = Math.max(9, DH * 0.026);
    out += scenePiece("Zócalo de la pared lateral", '<polygon points="' + pts([back, front,
        [front[0], front[1] - sk * 1.7], [back[0], back[1] - sk]]) +
      '" fill="rgba(23,63,95,.24)"/>' +
      '<path d="M' + n1(back[0]) + ' ' + n1(back[1] - sk) + ' L' +
      n1(front[0]) + ' ' + n1(front[1] - sk * 1.7) +
      '" stroke="rgba(255,255,255,.5)" stroke-width="2.8" stroke-linecap="round"/>' +
      /* Arista de la esquina trasera y borde del suelo */
      '<path d="M' + n1(back[0]) + ' 0 V' + n1(back[1]) +
      '" stroke="rgba(23,63,95,.38)" stroke-width="3.4"/>' +
      '<path d="M' + n1(back[0]) + ' ' + n1(back[1]) + ' L' +
      n1(front[0]) + ' ' + n1(front[1]) +
      '" stroke="rgba(23,63,95,.45)" stroke-width="3.6" stroke-linecap="round"/>');
    /* Aplique de luz en el lateral luminoso y cuadrito en el
       de sombra, escorzados con la pared */
    var lx = edgeX + (back[0] - edgeX) * 0.52, ly = DH * 0.36;
    var r = clamp(W * 0.017, 7, 17);
    if (dir > 0) {
      out += scenePiece("Aplique de luz", '<ellipse cx="' + n1(lx) + '" cy="' + n1(ly) + '" rx="' + n1(r * 2.1) +
        '" ry="' + n1(r * 1.7) + '" fill="rgba(255,220,150,.4)"/>' +
        '<path d="M' + n1(lx - r * 0.8) + ' ' + n1(ly + r * 0.5) + ' Q' + n1(lx) +
        ' ' + n1(ly - r * 1.15) + ' ' + n1(lx + r * 0.8) + ' ' + n1(ly + r * 0.5) +
        ' Q' + n1(lx) + ' ' + n1(ly + r * 0.95) + ' ' + n1(lx - r * 0.8) + ' ' +
        n1(ly + r * 0.5) + ' Z" fill="#fff3d6" stroke="' + INK +
        '" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<circle cx="' + n1(lx) + '" cy="' + n1(ly + r * 0.1) + '" r="' + n1(r * 0.34) +
        '" fill="#ffd93b"/>');
    } else {
      var qw = r * 1.7, qh = r * 2.2, skew = r * 0.55;
      out += scenePiece("Cuadrito de la pared lateral", '<polygon points="' + pts([[lx - qw / 2, ly - qh / 2 + skew],
          [lx + qw / 2, ly - qh / 2], [lx + qw / 2, ly + qh / 2],
          [lx - qw / 2, ly + qh / 2 + skew]]) +
        '" fill="#fff8e6" stroke="#8a5a2b" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<polygon points="' + pts([[lx - qw / 2 + 5, ly - qh / 2 + skew + 4],
            [lx + qw / 2 - 5, ly - qh / 2 + 4], [lx + qw / 2 - 5, ly + qh / 2 - 4],
            [lx - qw / 2 + 5, ly + qh / 2 + skew - 4]]) +
        '" fill="#bdeffd"/>' +
        '<text x="' + n1(lx) + '" y="' + n1(ly + r * 0.55) +
        '" text-anchor="middle" font-size="' + n1(r * 1.25) + '">🐣</text>');
    }
  });
  return out;
}
function interiorVolumeSVG(zoneId) {
  var tint = INTERIOR_TINT[zoneId];
  if (zoneId === "nido")
    tint = NEST_TINT[nestStyle(currentNestData().style).id] || NEST_TINT.clasico;
  if (!tint) return "";
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT;
  var iso = isoOf(g), id = "iv" + zoneId;
  var A = [iso.cx - iso.backW / 2, iso.backY];
  var B = [iso.cx + iso.backW / 2, iso.backY];
  var D = [iso.cx - iso.frontW / 2, iso.frontY];
  var C = [iso.cx + iso.frontW / 2, iso.frontY];
  function pts(list) {
    return list.map(function (q) { return n1(q[0]) + "," + n1(q[1]); }).join(" ");
  }
  var out = "<defs>" +
    /* Velo diagonal: la luz del pollito sobre la pared */
    '<linearGradient id="' + id + 'D" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="rgba(255,255,255,.20)"/>' +
    '<stop offset=".4" stop-color="rgba(255,255,255,.03)"/>' +
    '<stop offset=".74" stop-color="rgba(' + tint.shade + ',.04)"/>' +
    '<stop offset="1" stop-color="rgba(' + tint.shade + ',.24)"/></linearGradient>' +
    /* Pared lateral izquierda: recibe la luz, se apaga hacia el fondo */
    '<linearGradient id="' + id + 'L" x1="0" y1="0" x2="1" y2="0">' +
    '<stop offset="0" stop-color="rgba(' + tint.shade + ',.30)"/>' +
    '<stop offset=".55" stop-color="rgba(255,255,255,.10)"/>' +
    '<stop offset="1" stop-color="rgba(255,255,255,0)"/></linearGradient>' +
    /* Pared lateral derecha: el lado en sombra, como el pollito */
    '<linearGradient id="' + id + 'R" x1="1" y1="0" x2="0" y2="0">' +
    '<stop offset="0" stop-color="rgba(' + tint.shade + ',.42)"/>' +
    '<stop offset=".6" stop-color="rgba(' + tint.shade + ',.16)"/>' +
    '<stop offset="1" stop-color="rgba(' + tint.shade + ',0)"/></linearGradient>' +
    /* Techo: cara inferior en sombra con filo de luz en la cornisa */
    '<linearGradient id="' + id + 'C" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="rgba(' + tint.shade + ',.34)"/>' +
    '<stop offset=".78" stop-color="rgba(' + tint.shade + ',.13)"/>' +
    '<stop offset="1" stop-color="rgba(' + tint.shade + ',0)"/></linearGradient>' +
    /* Sombra de contacto al pie de la pared del fondo */
    '<linearGradient id="' + id + 'B" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="rgba(' + tint.shade + ',.34)"/>' +
    '<stop offset="1" stop-color="rgba(' + tint.shade + ',0)"/></linearGradient>' +
    /* Charco de luz en el suelo, con el tinte de la sala */
    '<radialGradient id="' + id + 'P" cx=".5" cy=".5" r=".5">' +
    '<stop offset="0" stop-color="rgba(' + tint.pool + ',.30)"/>' +
    '<stop offset=".68" stop-color="rgba(' + tint.pool + ',.10)"/>' +
    '<stop offset="1" stop-color="rgba(' + tint.pool + ',0)"/></radialGradient>' +
    '<radialGradient id="' + id + 'V" cx=".5" cy=".5" r=".5">' +
    '<stop offset="0" stop-color="rgba(' + tint.shade + ',.26)"/>' +
    '<stop offset="1" stop-color="rgba(' + tint.shade + ',0)"/></radialGradient></defs>';
  /* Pared del fondo modelada con la luz diagonal */
  out += '<rect x="' + n1(A[0]) + '" y="0" width="' + n1(B[0] - A[0]) +
    '" height="' + n1(FT + FH * 0.03) + '" fill="url(#' + id + 'D)"/>';
  /* Brillo especular arriba a la izquierda, como en la coronilla.
     En el Refugio no: sus líneas diagonales parecían cristal
     roto sobre la pared de troncos (captura de Robert). */
  if (zoneId !== "refugio")
    out += '<polygon points="' + pts([[A[0], 0], [W * 0.42, 0], [W * 0.24, FT * 0.72],
        [A[0], FT * 0.9]]) + '" fill="rgba(255,255,255,.07)"/>';
  /* Las paredes laterales opacas las pinta sideWallsSVG,
     alineadas con el límite; aquí solo va la luz. */
  var ceil = DH * 0.045;
  /* Techo con cornisa: banda superior, filo luminoso y la
     sombra que la cornisa echa sobre la pared */
  out += '<rect x="0" y="0" width="' + W + '" height="' + n1(ceil * 1.9) +
      '" fill="url(#' + id + 'C)"/>' +
    '<path d="M0 ' + n1(ceil) + " H" + W +
      '" stroke="rgba(255,255,255,.45)" stroke-width="3"/>' +
    '<path d="M0 ' + n1(ceil + 4) + " H" + W +
      '" stroke="rgba(' + tint.shade + ',.28)" stroke-width="5"/>';
  /* Zócalo con cara superior: filo de luz sobre el borde
     trasero de la plataforma y sombra de contacto debajo.
     En los palacios no: la línea y la sombra cruzaban por
     encima de la segunda planta y las escaleras. */
  if (!luxuryNestZone(zoneId)) {
    out += '<polygon points="' + pts([A, B,
        [B[0], B[1] + FH * 0.13], [A[0], A[1] + FH * 0.13]]) +
        '" fill="url(#' + id + 'B)"/>';
    /* Sin filo de luz: era una de las dos líneas que se veían
       entre la pared y el suelo en los interiores. */
  }
  /* Charco de luz sesgado en el plano del suelo y reflejo
     suave de la pared sobre la plataforma */
  var pcx = W * 0.47, pcy = FT + FH * 0.56;
  out += '<ellipse cx="' + n1(pcx) + '" cy="' + n1(pcy) + '" rx="' +
      n1(W * 0.4) + '" ry="' + n1(FH * 0.38) +
      '" transform="translate(' + n1(pcx) + " " + n1(pcy) +
      ') skewX(-4) translate(' + n1(-pcx) + " " + n1(-pcy) +
      ')" fill="url(#' + id + 'P)"/>' +
    '<polygon points="' + pts([A, B,
      [B[0] + (C[0] - B[0]) * 0.2, B[1] + (C[1] - B[1]) * 0.2],
      [A[0] + (D[0] - A[0]) * 0.2, A[1] + (D[1] - A[1]) * 0.2]]) +
      '" fill="rgba(' + tint.warm + ',.10)"/>';
  /* Rincones delanteros recogidos en sombra */
  out += '<ellipse cx="0" cy="' + H + '" rx="' + n1(W * 0.3) + '" ry="' +
      n1(FH * 0.42) + '" fill="url(#' + id + 'V)"/>' +
    '<ellipse cx="' + W + '" cy="' + H + '" rx="' + n1(W * 0.34) + '" ry="' +
      n1(FH * 0.46) + '" fill="url(#' + id + 'V)"/>';
  if (zoneId === "disco") {
    /* Baño de neón: rosa a la izquierda, azul a la derecha */
    out += '<polygon points="' + pts([[A[0], FT * 0.2], [W * 0.34, FT * 0.34],
        [W * 0.26, FT + FH * 0.3], [D[0] + W * 0.02, FT + FH * 0.42]]) +
        '" fill="rgba(255,93,143,.10)"/>' +
      '<polygon points="' + pts([[B[0], FT * 0.2], [W * 0.66, FT * 0.34],
        [W * 0.74, FT + FH * 0.3], [C[0] - W * 0.02, FT + FH * 0.42]]) +
        '" fill="rgba(93,178,240,.10)"/>';
  } else if (zoneId === "faroInt") {
    /* Haz de luz que entra por el ventanal-mirador */
    out += '<polygon points="' + pts([[W * 0.58, DH * 0.12], [W * 0.84, DH * 0.12],
        [W * 0.7, FT + FH * 0.52], [W * 0.4, FT + FH * 0.52]]) +
        '" fill="rgba(210,238,255,.13)"/>';
  }
  return out;
}
/* Decoracion extra, bien puesta en su sitio: lo de la pared se
   ancla al pie de la pared y a la altura de diseno, lo del suelo
   a la proyeccion de la sala. Sin estirar en ningun dispositivo
   y sin petar: dos o tres detalles por lugar, con la luz del
   pollito (brillo arriba a la izquierda, sombra al contrario). */
function roomDecorSVG(zoneId) {
  var g = roomGeom, W = g.w, H = g.h, DH = g.dh || H, FT = g.floorTop, FH = H - FT;
  var indoor = { cafe: 1, disco: 1, biblioteca: 1, tienda: 1,
    mascotasInt: 1, faroInt: 1, refugio: 1, agencia: 1, nido: 1 }[zoneId];
  var out = "";
  function mound(x, base, w) {
    return scenePiece("Montículo de nieve", '<ellipse cx="' + n1(x + 3) + '" cy="' + n1(base + 3) + '" rx="' + n1(w) +
      '" ry="' + n1(w * 0.24) + '" fill="rgba(23,63,95,.16)"/>' +
      '<ellipse cx="' + n1(x) + '" cy="' + n1(base) + '" rx="' + n1(w) + '" ry="' +
      n1(w * 0.26) + '" fill="#ffffff"/>' +
      '<ellipse cx="' + n1(x - w * 0.3) + '" cy="' + n1(base - w * 0.1) + '" rx="' +
      n1(w * 0.45) + '" ry="' + n1(w * 0.16) + '" fill="#ffffff"/>' +
      '<path d="M' + n1(x - w * 0.55) + ' ' + n1(base - w * 0.08) + ' Q' + n1(x) + ' ' +
      n1(base - w * 0.3) + ' ' + n1(x + w * 0.5) + ' ' + n1(base - w * 0.1) +
      '" fill="none" stroke="#cfe6f7" stroke-width="3" stroke-linecap="round"/>');
  }
  function lampHang(x, len) {
    var y = len, r = clamp(g.chickW * 0.3, 13, 26);
    return scenePiece("Lámpara colgante", '<path d="M' + n1(x) + ' 0 V' + n1(y) + '" stroke="#6e4a22" stroke-width="3.4"/>' +
      '<ellipse cx="' + n1(x) + '" cy="' + n1(y + r * 1.15) + '" rx="' + n1(r * 1.9) +
      '" ry="' + n1(r * 1.25) + '" fill="rgba(255,214,130,.28)"/>' +
      '<path d="M' + n1(x - r) + ' ' + n1(y + r * 0.85) + ' A' + n1(r) + ' ' + n1(r * 0.9) +
      ' 0 0 1 ' + n1(x + r) + ' ' + n1(y + r * 0.85) + ' Z" fill="#e6396b" stroke="' + INK +
      '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<circle cx="' + n1(x) + '" cy="' + n1(y + r * 0.95) + '" r="' + n1(r * 0.34) +
      '" fill="#fff3b0" stroke="#d98e04" stroke-width="2.6"/>');
  }
  function frame(x, y, w, col, glyph) {
    var h = w * 0.78;
    return scenePiece("Cuadro", '<rect x="' + n1(x + 4) + '" y="' + n1(y + 5) + '" width="' + n1(w) +
      '" height="' + n1(h) + '" rx="7" fill="rgba(23,63,95,.26)"/>' +
      '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) +
      '" rx="7" fill="#fff8e6" stroke="#8a5a2b" stroke-width="4"/>' +
      '<rect x="' + n1(x + 6) + '" y="' + n1(y + 6) + '" width="' + n1(w - 12) +
      '" height="' + n1(h - 12) + '" rx="5" fill="' + col + '"/>' +
      '<text x="' + n1(x + w / 2) + '" y="' + n1(y + h * 0.68) + '" text-anchor="middle" font-size="' +
      n1(w * 0.42) + '">' + glyph + '</text>');
  }
  function shimmer(u, v, rx, ry) {
    var c = roomPoint(u, v);
    return scenePiece("Brillo en el suelo", '<ellipse class="reflect-shimmer" cx="' + n1(c.x) + '" cy="' + n1(c.y) +
      '" rx="' + n1(rx) + '" ry="' + n1(ry) + '" fill="rgba(255,255,255,.5)"/>' +
      '<ellipse class="reflect-shimmer" style="animation-delay:-1.6s" cx="' +
      n1(c.x + rx * 0.7) + '" cy="' + n1(c.y + ry * 1.6) + '" rx="' + n1(rx * 0.55) +
      '" ry="' + n1(ry * 0.7) + '" fill="rgba(255,255,255,.4)"/>');
  }
  /* Sin zócalo de dos líneas al pie de la pared: en los
     interiores se veían dos rayas horizontales entre la pared
     y el suelo (captura de la Biblioteca). La sombra suave de
     contacto de interiorVolumeSVG ya posa la pared. */
  if (!indoor && zoneId !== "playa" && zoneId !== "muelle") {
    out += mound(W * 0.145, FT + 8, clamp(W * 0.04, 15, 44)) +
      mound(W * 0.855, FT + 8, clamp(W * 0.04, 15, 44));
  }
  /* ---------- Más decoración en los lugares ABIERTOS ----------
     Solo exteriores (salas y nidos no se tocan) y sin retocar
     el fondo ajustado: es una capa de adornos en los huecos
     vacíos de los lados y las esquinas, detrás de los muebles
     y sin tapar puertas, carteles ni salidas. */
  function decorCrate(x, base, s, col) {
    return scenePiece("Caja", '<g><ellipse cx="' + n1(x + 3) + '" cy="' + n1(base + 3) + '" rx="' +
      n1(s * 0.55) + '" ry="' + n1(s * 0.13) + '" fill="rgba(23,63,95,.2)"/>' +
      '<rect x="' + n1(x - s / 2) + '" y="' + n1(base - s) + '" width="' + n1(s) +
      '" height="' + n1(s) + '" rx="6" fill="' + col + '" stroke="' + INK +
      '" stroke-width="3.2"/>' +
      '<path d="M' + n1(x - s / 2) + ' ' + n1(base - s * 0.5) + ' H' + n1(x + s / 2) +
      ' M' + n1(x) + ' ' + n1(base - s) + ' V' + n1(base) +
      '" stroke="rgba(84,55,15,.55)" stroke-width="3"/>' +
      '<path d="M' + n1(x - s * 0.42) + ' ' + n1(base - s) + ' Q' + n1(x) + ' ' +
      n1(base - s * 1.16) + ' ' + n1(x + s * 0.42) + ' ' + n1(base - s) +
      ' L' + n1(x + s * 0.3) + ' ' + n1(base - s * 0.9) + ' Q' + n1(x) + ' ' +
      n1(base - s * 1.02) + ' ' + n1(x - s * 0.3) + ' ' + n1(base - s * 0.9) +
      ' Z" fill="#ffffff"/></g>');
  }
  function decorBush(x, base, s) {
    return scenePiece("Arbusto", '<g><ellipse cx="' + n1(x + 3) + '" cy="' + n1(base + 3) + '" rx="' +
      n1(s * 0.62) + '" ry="' + n1(s * 0.16) + '" fill="rgba(23,63,95,.18)"/>' +
      '<circle cx="' + n1(x - s * 0.34) + '" cy="' + n1(base - s * 0.3) + '" r="' +
      n1(s * 0.36) + '" fill="#2e8b57" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<circle cx="' + n1(x + s * 0.34) + '" cy="' + n1(base - s * 0.3) + '" r="' +
      n1(s * 0.36) + '" fill="#35a065" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<circle cx="' + n1(x) + '" cy="' + n1(base - s * 0.52) + '" r="' +
      n1(s * 0.42) + '" fill="#3cb371" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<path d="M' + n1(x - s * 0.4) + ' ' + n1(base - s * 0.72) + ' Q' + n1(x) + ' ' +
      n1(base - s * 0.98) + ' ' + n1(x + s * 0.4) + ' ' + n1(base - s * 0.72) +
      ' Q' + n1(x) + ' ' + n1(base - s * 0.8) + ' ' + n1(x - s * 0.4) + ' ' +
      n1(base - s * 0.72) + ' Z" fill="#ffffff"/>' +
      '<circle cx="' + n1(x - s * 0.28) + '" cy="' + n1(base - s * 0.42) + '" r="3.4" fill="#ff5d8f"/>' +
      '<circle cx="' + n1(x + s * 0.3) + '" cy="' + n1(base - s * 0.36) + '" r="3.4" fill="#ffd93b"/></g>');
  }
  function decorRock(x, base, s) {
    return scenePiece("Roca", '<g><ellipse cx="' + n1(x + 3) + '" cy="' + n1(base + 3) + '" rx="' +
      n1(s * 0.6) + '" ry="' + n1(s * 0.15) + '" fill="rgba(23,63,95,.2)"/>' +
      '<path d="M' + n1(x - s * 0.55) + ' ' + n1(base) + ' L' + n1(x - s * 0.34) + ' ' +
      n1(base - s * 0.62) + ' L' + n1(x + s * 0.05) + ' ' + n1(base - s * 0.85) +
      ' L' + n1(x + s * 0.5) + ' ' + n1(base - s * 0.4) + ' L' + n1(x + s * 0.58) +
      ' ' + n1(base) + ' Z" fill="#9fb3c4" stroke="' + INK +
      '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M' + n1(x - s * 0.3) + ' ' + n1(base - s * 0.58) + ' Q' + n1(x) + ' ' +
      n1(base - s * 0.92) + ' ' + n1(x + s * 0.3) + ' ' + n1(base - s * 0.52) +
      ' Q' + n1(x) + ' ' + n1(base - s * 0.66) + ' ' + n1(x - s * 0.3) + ' ' +
      n1(base - s * 0.58) + ' Z" fill="#ffffff"/></g>');
  }
  function decorLantern(x, base, hgt) {
    var r = clamp(hgt * 0.16, 7, 15);
    return scenePiece("Farolillo", '<g><ellipse cx="' + n1(x + 2) + '" cy="' + n1(base + 3) + '" rx="' +
      n1(r * 1.5) + '" ry="' + n1(r * 0.36) + '" fill="rgba(23,63,95,.2)"/>' +
      '<rect x="' + n1(x - 3.4) + '" y="' + n1(base - hgt) + '" width="6.8" height="' +
      n1(hgt) + '" rx="3.4" fill="#274b63" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<circle cx="' + n1(x) + '" cy="' + n1(base - hgt - r * 0.4) + '" r="' +
      n1(r * 1.75) + '" fill="rgba(255,230,160,.35)"/>' +
      '<circle cx="' + n1(x) + '" cy="' + n1(base - hgt - r * 0.4) + '" r="' + n1(r) +
      '" fill="#ffe9a8" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M' + n1(x - r * 1.15) + ' ' + n1(base - hgt - r * 1.05) + ' Q' + n1(x) +
      ' ' + n1(base - hgt - r * 1.75) + ' ' + n1(x + r * 1.15) + ' ' +
      n1(base - hgt - r * 1.05) + ' Q' + n1(x) + ' ' + n1(base - hgt - r * 1.25) +
      ' ' + n1(x - r * 1.15) + ' ' + n1(base - hgt - r * 1.05) + ' Z" fill="#ffffff"/></g>');
  }
  function decorGift(x, base, s, col) {
    return scenePiece("Regalo", '<g><ellipse cx="' + n1(x + 2) + '" cy="' + n1(base + 3) + '" rx="' +
      n1(s * 0.55) + '" ry="' + n1(s * 0.14) + '" fill="rgba(23,63,95,.2)"/>' +
      '<rect x="' + n1(x - s / 2) + '" y="' + n1(base - s * 0.82) + '" width="' + n1(s) +
      '" height="' + n1(s * 0.82) + '" rx="5" fill="' + col + '" stroke="' + INK +
      '" stroke-width="3.2"/>' +
      '<path d="M' + n1(x) + ' ' + n1(base - s * 0.82) + ' V' + n1(base) +
      ' M' + n1(x - s / 2) + ' ' + n1(base - s * 0.55) + ' H' + n1(x + s / 2) +
      '" stroke="#ffd93b" stroke-width="' + n1(s * 0.14) + '"/>' +
      '<ellipse cx="' + n1(x - s * 0.18) + '" cy="' + n1(base - s * 0.92) + '" rx="' +
      n1(s * 0.2) + '" ry="' + n1(s * 0.12) + '" transform="rotate(-24 ' +
      n1(x - s * 0.18) + ' ' + n1(base - s * 0.92) + ')" fill="#ffd93b" stroke="' +
      INK + '" stroke-width="2.6"/>' +
      '<ellipse cx="' + n1(x + s * 0.18) + '" cy="' + n1(base - s * 0.92) + '" rx="' +
      n1(s * 0.2) + '" ry="' + n1(s * 0.12) + '" transform="rotate(24 ' +
      n1(x + s * 0.18) + ' ' + n1(base - s * 0.92) + ')" fill="#ffd93b" stroke="' +
      INK + '" stroke-width="2.6"/></g>');
  }
  if (!indoor && zoneId !== "playa" && zoneId !== "muelle") {
    /* Pinos en las esquinas vacías del fondo, a los dos lados */
    out += pineAt(W * 0.048, FT + 7, DH * 0.3, true) +
      pineAt(W * 0.952, FT + 7, DH * 0.3, false) +
      pineAt(W * 0.105, FT + 7, DH * 0.19, false) +
      pineAt(W * 0.895, FT + 7, DH * 0.19, true);
    var cs = clamp(W * 0.052, 26, 52);
    if (zoneId === "montana") {
      /* La captura: cielo vacío a izquierda y derecha */
      out += bunting(W * 0.06, W * 0.3, DH * 0.1, DH * 0.03, Math.min(W, DH) * 0.032) +
        bunting(W * 0.7, W * 0.94, DH * 0.1, DH * 0.03, Math.min(W, DH) * 0.032) +
        decorRock(W * 0.17, FT + FH * 0.3, cs * 1.15) +
        decorCrate(W * 0.86, FT + FH * 0.34, cs, "#b07a42") +
        decorLantern(W * 0.24, FT + FH * 0.52, DH * 0.17) +
        mound(W * 0.68, FT + FH * 0.62, clamp(W * 0.045, 16, 48)) +
        mound(W * 0.14, FT + FH * 0.78, clamp(W * 0.05, 18, 54));
    } else if (zoneId === "parque") {
      out += decorBush(W * 0.2, FT + FH * 0.2, cs) +
        decorBush(W * 0.72, FT + FH * 0.16, cs * 0.9) +
        decorLantern(W * 0.56, FT + FH * 0.3, DH * 0.16) +
        decorGift(W * 0.9, FT + FH * 0.62, cs * 0.8, "#ff7aa2") +
        mound(W * 0.3, FT + FH * 0.86, clamp(W * 0.045, 16, 48));
    } else if (zoneId === "pista") {
      out += bunting(W * 0.07, W * 0.34, DH * 0.12, DH * 0.032, Math.min(W, DH) * 0.034) +
        bunting(W * 0.66, W * 0.93, DH * 0.12, DH * 0.032, Math.min(W, DH) * 0.034) +
        decorBush(W * 0.24, FT + FH * 0.18, cs * 0.9) +
        decorBush(W * 0.76, FT + FH * 0.18, cs * 0.9) +
        decorCrate(W * 0.12, FT + FH * 0.72, cs, "#5db2f0") +
        decorGift(W * 0.64, FT + FH * 0.88, cs * 0.75, "#7c4dbd");
    } else if (zoneId === "faro") {
      out += decorRock(W * 0.2, FT + FH * 0.24, cs * 1.1) +
        decorRock(W * 0.62, FT + FH * 0.18, cs * 0.85) +
        decorCrate(W * 0.9, FT + FH * 0.3, cs, "#b07a42") +
        decorLantern(W * 0.36, FT + FH * 0.42, DH * 0.16) +
        decorBush(W * 0.9, FT + FH * 0.9, cs * 0.85);
    } else if (zoneId === "granja") {
      out += decorCrate(W * 0.2, FT + FH * 0.22, cs, "#d9a868") +
        decorCrate(W * 0.82, FT + FH * 0.2, cs * 0.9, "#b07a42") +
        decorBush(W * 0.66, FT + FH * 0.34, cs) +
        decorLantern(W * 0.3, FT + FH * 0.5, DH * 0.16) +
        mound(W * 0.88, FT + FH * 0.66, clamp(W * 0.045, 16, 48));
    } else if (zoneId === "bosque") {
      out += decorRock(W * 0.24, FT + FH * 0.2, cs) +
        decorBush(W * 0.68, FT + FH * 0.16, cs) +
        decorLantern(W * 0.9, FT + FH * 0.44, DH * 0.16) +
        decorCrate(W * 0.12, FT + FH * 0.5, cs * 0.9, "#8a5a2b") +
        mound(W * 0.4, FT + FH * 0.9, clamp(W * 0.045, 16, 48));
    } else if (zoneId === "circuito") {
      out += bunting(W * 0.08, W * 0.32, DH * 0.11, DH * 0.03, Math.min(W, DH) * 0.032) +
        bunting(W * 0.68, W * 0.92, DH * 0.11, DH * 0.03, Math.min(W, DH) * 0.032) +
        decorCrate(W * 0.22, FT + FH * 0.24, cs, "#e63946") +
        decorBush(W * 0.66, FT + FH * 0.12, cs * 0.8) +
        decorLantern(W * 0.62, FT + FH * 0.52, DH * 0.15);
    } else if (zoneId === "plaza" || zoneId === "tiendas" || zoneId === "tiovivo") {
      out += decorGift(W * 0.09, FT + FH * 0.6, cs * 0.85, "#2b84d8") +
        decorGift(W * 0.91, FT + FH * 0.6, cs * 0.85, "#e6396b") +
        decorBush(W * 0.16, FT + FH * 0.78, cs * 0.95) +
        decorBush(W * 0.84, FT + FH * 0.78, cs * 0.95) +
        mound(W * 0.5, FT + FH * 0.94, clamp(W * 0.04, 14, 44));
    }
  }
  if (zoneId === "plaza" || zoneId === "tiendas" || zoneId === "tiovivo") {
    /* Guirnalda de lucecitas sobre la plaza */
    out += '<path d="M' + n1(W * 0.14) + ' ' + n1(DH * 0.13) + ' Q' + n1(W * 0.5) + ' ' +
      n1(DH * 0.24) + ' ' + n1(W * 0.86) + ' ' + n1(DH * 0.13) +
      '" fill="none" stroke="#6e4a22" stroke-width="2.8"/>';
    var bulbCols = ["#ff5d8f", "#ffd93b", "#5db2f0", "#7ed957", "#ffb52e"];
    for (var bi = 0; bi < 11; bi++) {
      var bt = bi / 10, bx = W * (0.14 + 0.72 * bt);
      var by = DH * (0.13 + 0.11 * 2 * bt * (1 - bt)) + 7;
      out += '<circle class="twinkle" style="animation-delay:' + (bi * 0.24) + 's" cx="' +
        n1(bx) + '" cy="' + n1(by) + '" r="' + n1(clamp(W * 0.009, 3.4, 6.5)) +
        '" fill="' + bulbCols[bi % 5] + '" stroke="' + INK + '" stroke-width="1.8"/>';
    }
  } else if (zoneId === "parque") {
    out += shimmer(0.24, 0.66, W * 0.07, FH * 0.028) + shimmer(0.36, 0.8, W * 0.05, FH * 0.022);
  } else if (zoneId === "pista") {
    out += shimmer(0.38, 0.42, W * 0.09, FH * 0.03) + shimmer(0.66, 0.68, W * 0.07, FH * 0.026);
  } else if (zoneId === "tienda") {
    out += lampHang(W * 0.34, DH * 0.1) + lampHang(W * 0.68, DH * 0.1);
  } else if (zoneId === "disco") {
    for (var di = 0; di < 7; di++)
      out += '<text x="' + n1(W * (0.17 + di * 0.11)) + '" y="' + n1(DH * (0.16 + (di % 2) * 0.07)) +
        '" text-anchor="middle" font-size="' + n1(clamp(g.chickW * 0.42, 15, 30)) +
        '" opacity=".85">' + (di % 2 ? "✨" : "⭐") + '</text>';
  } else if (zoneId === "mascotasInt") {
    /* Huellitas en el suelo, camino a las casetas */
    [[0.3, 0.34], [0.42, 0.46], [0.56, 0.4], [0.68, 0.52]].forEach(function (pt) {
      var c = roomPoint(pt[0], pt[1]), r = clamp(g.chickW * 0.13, 5, 10);
      out += '<g fill="rgba(20,112,122,.4)"><ellipse cx="' + n1(c.x) + '" cy="' + n1(c.y) +
        '" rx="' + n1(r * 1.15) + '" ry="' + n1(r * 0.8) + '"/>' +
        '<circle cx="' + n1(c.x - r * 1.2) + '" cy="' + n1(c.y - r) + '" r="' + n1(r * 0.45) + '"/>' +
        '<circle cx="' + n1(c.x) + '" cy="' + n1(c.y - r * 1.3) + '" r="' + n1(r * 0.45) + '"/>' +
        '<circle cx="' + n1(c.x + r * 1.2) + '" cy="' + n1(c.y - r) + '" r="' + n1(r * 0.45) + '"/></g>';
    });
  } else if (zoneId === "nido") {
    /* Un solo recuerdo colgado en la pared del nido: el que
       elegiste en Recuerdos (o la foto más reciente si nunca
       elegiste). Las visitas ven el del anfitrión. */
    var hungMem = !nestHostId
      ? (typeof hungMemoryItem === "function" ? hungMemoryItem() : null)
      : (currentNestData().hung || null);
    var zoneCols = { playa: "#f7e3b0", muelle: "#c9a876",
      faro: "#8fb8d8", faroInt: "#8fb8d8", disco: "#7d54b8",
      bosque: "#cdeeda", montana: "#cdeeda", granja: "#cdeeda",
      parque: "#cdeeda", jardin: "#cdeeda", cafe: "#f7ead9",
      biblioteca: "#f7ead9", refugio: "#f7ead9", nido: "#ffd9e4",
      agencia: "#8fb8d8", pista: "#bdeffd", circuito: "#9fb3c4",
      tiendas: "#ffd9e4", tienda: "#ffd9e4", mascotasInt: "#ffd9e4" };
    var hfx = W * 0.14, hfy = FT * 0.38,
      hfw = clamp(g.chickW * 1.55, 68, 128), hfh = hfw * 0.78;
    if (hungMem) {
      out += frame(hfx, hfy, hfw,
        zoneCols[hungMem.zone] || "#bdeffd", "");
      if (hungMem.kind === "photo" && hungMem.chicks &&
          hungMem.chicks.length) {
        var hChicks = hungMem.chicks.slice(0, 4);
        var hSlot = (hfw - 16) / hChicks.length;
        var hChickH = Math.min(hSlot * 136 / 120, hfh - 16);
        var hChickW = hChickH * 120 / 136;
        var photoSvg = '<defs><clipPath id="hungMemClip">' +
          '<rect x="' + n1(hfx + 6) + '" y="' + n1(hfy + 6) +
          '" width="' + n1(hfw - 12) + '" height="' + n1(hfh - 12) +
          '" rx="5"/></clipPath></defs>' +
          '<g clip-path="url(#hungMemClip)">';
        hChicks.forEach(function (c, ci) {
          photoSvg += chickSVG(c.color, c.accs, false, 2).replace(
            /^<svg[^>]*>/,
            '<svg x="' +
            n1(hfx + 8 + ci * hSlot + (hSlot - hChickW) / 2) +
            '" y="' + n1(hfy + hfh - 8 - hChickH) +
            '" width="' + n1(hChickW) + '" height="' + n1(hChickH) +
            '" viewBox="0 0 120 136" aria-hidden="true">');
        });
        out += scenePiece("Foto del recuerdo", photoSvg + "</g>");
      }
      var hLabel = hungMem.place;
      if (hLabel)
        out += scenePiece("Cartel del recuerdo",
          '<text x="' + n1(hfx + hfw / 2) + '" y="' +
          n1(hfy + hfh + 15) + '" text-anchor="middle" ' +
          'font-family="Fredoka,sans-serif" font-weight="800" ' +
          'font-size="' + n1(clamp(hfw * 0.11, 9, 13)) +
          '" fill="#6b4a08">📍 ' +
          escapeHtml(String(hLabel).slice(0, 24)) + '</text>');
    } else {
      out += frame(hfx, hfy, hfw, "#bdeffd", "🐣");
    }
  } else if (zoneId === "faroInt") {
    out += frame(W * 0.018, DH * 0.34, clamp(g.chickW * 0.8, 32, 60), "#dff3ff", "🗼");
  }
  /* Cartel en cada salida, dibujado en la sala: laterales,
     caminillos de arriba/abajo y puertas de la izquierda.
     Con su cartel puesto no hace falta ningún botón marrón
     de guía duplicado. Parque (↑ Bosque), Bosque (↓ Parque)
     y Playa (MUELLE ↓) ya traen el suyo en su escenario. */
  function exitShort(to) {
    return { pista: "PISTA HIELO", circuito: "CARRERAS",
      tiendas: "TIENDAS" }[to] ||
      (ZONE_LABEL[to] || to).toUpperCase();
  }
  function exitCol(to) {
    return { pista: "#2b84d8", circuito: "#e63946", faro: "#b95d08",
      muelle: "#14707a", playa: "#d97b16", tiovivo: "#c2182f",
      plaza: "#e07b1f", tiendas: "#e6396b", parque: "#1f6e4a",
      bosque: "#1f6e4a", montana: "#5b7fa6", granja: "#b95d08" }[to] ||
      "#1f6e4a";
  }
  (PATH_EXITS[zoneId] || []).forEach(function (ex) {
    if ((zoneId === "parque" && ex.dir === "up") ||
        (zoneId === "bosque" && ex.dir === "down") ||
        (zoneId === "playa" && ex.dir === "down")) return;
    var short = exitShort(ex.to), col = exitCol(ex.to);
    if (ex.dir === "left" || ex.dir === "right") return; /* cartel lateral en capa visible */
    var sx = W * ex.gate / 100;
    var sy = ex.dir === "up" ? FT - DH * 0.052 : FT + FH * 0.9;
    /* Sobre el camino, un poco a la izquierda y arriba: entero
       y sin que el pino ni la farola de la derecha lo tapen */
    if (zoneId === "circuito" && ex.dir === "up") { sx = W * 0.745; sy = FT - DH * 0.115; }
    if (zoneId === "tiovivo" && ex.dir === "down") sx = W * 0.79;
    out += ex.dir === "up"
      ? entraSign(sx, sy, "↑ " + short, col, "sign:destino-" + ex.to + "-up")
      : entraSign(sx, sy, short + " ↓", col, "sign:destino-" + ex.to + "-down");
  });
  return out;
}


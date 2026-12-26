"use strict";
/* Pio Island · editor de escenas admin: elementos independientes
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Editor de escenas (v3.2.0) ----------
   Retoca suelo, cielo, fondo y objetos de cada sala en este
   dispositivo (localStorage «pio-island-sceneEditor», entra en tu
   copia de seguridad). Los retoques locales solo se ven con
   admin; la escena exportada y dejada fija en el código
   (DEFAULT_SCENE_ZONES) se ve para todo el mundo, sin admin.
   No viaja por el multijugador ni cambia guardados. Los
   objetos reutilizan los muebles de la isla y los que tienen
   asiento (banco, sofá, puff, tronco, tumbona, columpio) se
   sientan donde estén de verdad, también movidos o añadidos. */
var SCENE_ZONES = ["plaza", "tiendas", "parque", "tiovivo", "pista",
  "circuito", "disco", "cafe", "biblioteca", "tienda", "mascotasInt",
  "faro", "faroInt", "montana", "granja", "bosque", "playa", "muelle",
  "refugio", "agencia", "nido", "jardin"];
var SCENE_FLOORS = [
  { id: "", name: "Original" }, { id: "snow", name: "Nieve" },
  { id: "ice", name: "Hielo" }, { id: "stone", name: "Piedra" },
  { id: "wood", name: "Madera" }, { id: "woodD", name: "Madera oscura" },
  { id: "woodL", name: "Madera clara" }, { id: "sand", name: "Arena" },
  { id: "grass", name: "Hierba" }, { id: "rosa", name: "Rosa" },
  { id: "menta", name: "Menta" }, { id: "lavanda", name: "Lavanda" },
  { id: "disco", name: "Disco" }, { id: "spy", name: "Agente" }
];
var SCENE_SKIES = [
  { id: "", name: "Original", sw: "linear-gradient(#4db2ef,#cdeffd)" },
  { id: "amanecer", name: "Amanecer", sw: "linear-gradient(#ffb59d,#ffe3b3 60%,#cdeffd)" },
  { id: "atardecer", name: "Atardecer", sw: "linear-gradient(#ff8a5c,#e65c8a 58%,#5c4a9e)" },
  { id: "noche", name: "Noche estrellada", sw: "linear-gradient(#10184a,#24346e 62%,#3a4a8a)" },
  { id: "aurora", name: "Aurora", sw: "linear-gradient(#0e2a5e,#1d7a6e 55%,#64ffc8)" },
  { id: "tormenta", name: "Tormenta suave", sw: "linear-gradient(#54667e,#8aa2ba 62%,#c3d3e2)" }
];
var SCENE_BGS = [
  { id: "", name: "Ninguno", emo: "🚫" },
  { id: "banderines", name: "Banderines", emo: "🎏" },
  { id: "luces", name: "Guirnalda de luces", emo: "💡" },
  { id: "globos", name: "Globos", emo: "🎈" },
  { id: "estrellas", name: "Estrellas colgantes", emo: "⭐" },
  { id: "flores", name: "Guirnalda de flores", emo: "🌸" },
  { id: "copos", name: "Copos grandes", emo: "❄️" },
  { id: "arcoiris", name: "Arcoíris", emo: "🌈" }
];
var SCENE_CATEGORIES = [
  { id: "todo", name: "Todo" }, { id: "objetos", name: "🪑 Objetos" },
  { id: "caminos", name: "🛤️ Caminos" },
  { id: "edificios", name: "🏠 Edificios" },
  { id: "decoracion", name: "🌸 Decoración" }
];
var SCENE_BUILDINGS = {
  plaza: [
    { key: "building:biblioteca", name: "🏠 Edificio Biblioteca" },
    { key: "building:discoteca", name: "🏠 Edificio Discoteca" }
  ],
  tiendas: [
    { key: "building:tienda", name: "🏠 Edificio Tienda" },
    { key: "building:mascotas", name: "🏠 Edificio Mascotas" },
    { key: "building:cafeteria", name: "🏠 Edificio Cafetería" }
  ],
  montana: [
    { key: "building:refugio", name: "🏠 Edificio Refugio" }
  ]
};
var SCENE_FURN_LABELS = {
  furnStall: "Puesto", furnPetHouse: "Casita de mascotas",
  furnFountain: "Fuente", furnSnowman: "Muñeco de nieve",
  furnLamp: "Farola", furnPine: "Pino", furnBell: "Campana",
  furnUmbrella: "Sombrilla", furnSandcastle: "Castillo de arena",
  furnPalm: "Palmera", furnCounter: "Mostrador", furnPlant: "Planta",
  furnSwing: "Columpio", furnCornPatch: "Maizal",
  furnMemorySign: "Cartel Memoria", furnDanceSign: "Cartel Baile",
  furnReeds: "Juncos", furnBush: "Arbusto", furnRug: "Alfombra",
  furnBowl: "Cuenco", furnLampTable: "Lámpara", furnPoster: "Póster",
  furnShelf: "Estantería", furnFireplace: "Chimenea",
  furnCampfire: "Fogata", furnTent: "Tienda de campaña",
  furnHayBale: "Bala de heno", furnScarecrow: "Espantapájaros",
  furnTelescope: "Telescopio", furnRock: "Roca", furnCrate: "Caja",
  furnBookStand: "Atril de cuentos", furnCatalogStand: "Atril",
  furnClothesRack: "Perchero", furnFlowerBox: "Macetero de flores",
  furnTyres: "Neumáticos", furnCone: "Cono", furnXmasRug: "Alfombra navideña",
  furnXmasTree: "Árbol de Navidad", furnBigXmasTree: "Árbol grande",
  furnCarousel: "Tiovivo", furnBelen: "Belén", furnStocking: "Calcetín",
  furnXmasTable: "Mesa navideña", furnBench: "Banco",
  furnLogSeat: "Tronco", furnDeckchair: "Tumbona", furnSofa: "Sofá",
  furnTable: "Mesa", furnPuff: "Puff", furnVitrinaA: "Vitrina de premios",
  furnVitrinaB: "Vitrina de premios", furnBed: "Cama",
  furnMissionTable: "Mesa de misiones", furnGardenPlot: "Bancal"
};
/* Piezas nuevas del editor admin: caminos planos, edificios
   colocables y decoración. Son dibujos locales, como el resto
   de objetos añadidos: no crean entradas ni cambian reglas. */
function furnScenePathStone() {
  var s = '<svg viewBox="0 0 240 90" aria-hidden="true">' +
    '<polygon points="58,8 182,8 228,82 12,82" fill="#e3d5b8" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>';
  [[120,22,34,10],[92,42,42,13],[150,45,44,13],[112,68,54,15],[174,70,42,13]].forEach(function (st) {
    s += '<ellipse cx="' + st[0] + '" cy="' + st[1] + '" rx="' + st[2] + '" ry="' + st[3] +
      '" fill="#cfd6d2" stroke="#8a9aa8" stroke-width="3"/>' +
      '<ellipse cx="' + (st[0] - st[2] * 0.25) + '" cy="' + (st[1] - st[3] * 0.3) +
      '" rx="' + st[2] * 0.42 + '" ry="' + st[3] * 0.38 + '" fill="#ffffff" opacity=".65"/>';
  });
  return s + '</svg>';
}
function furnScenePathWood() {
  var s = '<svg viewBox="0 0 240 90" aria-hidden="true">' +
    '<polygon points="62,6 178,6 232,84 8,84" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>';
  for (var i = 0; i < 5; i++) {
    var y0 = 10 + i * 15, inset = 48 - i * 9;
    s += '<polygon points="' + inset + ',' + y0 + ' ' + (240 - inset) + ',' + y0 + ' ' +
      (240 - inset + 8) + ',' + (y0 + 11) + ' ' + (inset - 8) + ',' + (y0 + 11) +
      '" fill="' + (i % 2 ? "#c98d54" : "#d9a868") + '" stroke="#7a4d24" stroke-width="2.6" stroke-linejoin="round"/>';
  }
  return s + '</svg>';
}
function furnScenePathSnow() {
  var s = '<svg viewBox="0 0 240 90" aria-hidden="true">' +
    '<polygon points="64,6 176,6 230,84 10,84" fill="#ffffff" stroke="#bcd9f2" stroke-width="3.4" stroke-linejoin="round"/>';
  [[104,24],[140,34],[96,52],[146,64],[112,78]].forEach(function (pt) {
    s += '<g fill="#bdeffd"><ellipse cx="' + pt[0] + '" cy="' + pt[1] + '" rx="11" ry="6"/>' +
      '<circle cx="' + (pt[0] - 10) + '" cy="' + (pt[1] - 7) + '" r="3.6"/>' +
      '<circle cx="' + pt[0] + '" cy="' + (pt[1] - 10) + '" r="4"/>' +
      '<circle cx="' + (pt[0] + 10) + '" cy="' + (pt[1] - 7) + '" r="3.6"/></g>';
  });
  return s + '</svg>';
}
function furnSceneCarpet() {
  return '<svg viewBox="0 0 240 90" aria-hidden="true">' +
    '<polygon points="66,6 174,6 232,84 8,84" fill="#c2182f" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<polygon points="78,14 162,14 208,76 32,76" fill="none" stroke="#ffd93b" stroke-width="4" stroke-linejoin="round"/>' +
    '<polygon points="120,28 136,45 120,62 104,45" fill="#ffd93b" opacity=".9"/></svg>';
}
function furnScenePathFlowers() {
  var s = '<svg viewBox="0 0 240 90" aria-hidden="true">' +
    '<polygon points="62,6 178,6 232,84 8,84" fill="#7ed957" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<polygon points="92,8 148,8 178,82 62,82" fill="#f4e3bc"/>';
  [[48,28,"#ff5d8f"],[190,30,"#ffd93b"],[34,62,"#b388e6"],[206,66,"#ff8fab"],[72,76,"#ffffff"]].forEach(function (f) {
    for (var pet = 0; pet < 5; pet++) {
      var a = pet / 5 * Math.PI * 2;
      s += '<circle cx="' + n1(f[0] + Math.cos(a) * 8) + '" cy="' + n1(f[1] + Math.sin(a) * 8) +
        '" r="6.5" fill="' + f[2] + '" stroke="' + INK + '" stroke-width="2"/>';
    }
    s += '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2"/>';
  });
  return s + '</svg>';
}
function furnSceneBridge() {
  var s = '<svg viewBox="0 0 240 110" aria-hidden="true">' +
    '<path d="M12 92 Q120 34 228 92 L228 104 Q120 52 12 104 Z" fill="#8a5a2b" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>';
  for (var i = 0; i < 7; i++) {
    var x = 28 + i * 31, y = 88 - Math.sin(i / 6 * Math.PI) * 34;
    s += '<rect x="' + x + '" y="' + n1(y) + '" width="24" height="12" rx="4" transform="rotate(' +
      n1((i - 3) * -7) + ' ' + (x + 12) + ' ' + n1(y + 6) + ')" fill="#d9a868" stroke="#7a4d24" stroke-width="2.6"/>' +
      '<path d="M' + (x + 12) + ' ' + n1(y) + ' V' + n1(y - 34) + '" stroke="#6e4a22" stroke-width="6" stroke-linecap="round"/>';
  }
  s += '<path d="M24 58 Q120 8 216 58" fill="none" stroke="#a06a35" stroke-width="7" stroke-linecap="round"/></svg>';
  return s;
}
function makeSceneBuilding(sign, wall, roof, signBg, door) {
  var oldGeom = roomGeom;
  roomGeom = { w: 240, h: 220, dh: 220, floorTop: 202, floorBottom: 216,
    chickW: 54, ox: 0, oy: 0, iso: isoAxes(240, 202, 216) };
  try {
    return '<svg viewBox="0 0 240 220" aria-hidden="true">' +
      building(18, 188, 58, 206, wall, roof, sign, signBg, door, false) + '</svg>';
  } finally {
    roomGeom = oldGeom;
  }
}
function furnSceneHouse() { return makeSceneBuilding("CASITA", "#ffe3ba", "#e63946", "#b01e4b", "#6e4a22"); }
function furnSceneShop() { return makeSceneBuilding("PUESTO", "#ffd9e4", "#2b84d8", "#155aab", "#8a5a2b"); }
function furnSceneBarn() { return makeSceneBuilding("GRANERO", "#f6c6c6", "#b03a2e", "#8e1f2d", "#6e4a22"); }
function furnSceneTower() { return makeSceneBuilding("TORRE", "#dbeafe", "#7d54b8", "#5b2ea6", "#341763"); }
function furnSceneGreenhouse() { return makeSceneBuilding("INVERNADERO", "#d9f6f8", "#2e8b57", "#1f6e4a", "#14707a"); }
function furnSceneCastle() { return makeSceneBuilding("CASTILLO", "#e6d9fb", "#5b7fa6", "#274b63", "#54370f"); }
function furnSceneArch() {
  var s = '<svg viewBox="0 0 180 190" aria-hidden="true">' + groundShadow(90, 180, 72) +
    '<path d="M28 180 V82 Q28 24 90 24 Q152 24 152 82 V180" fill="none" stroke="#2e8b57" stroke-width="13" stroke-linecap="round"/>' +
    '<path d="M28 180 V82 Q28 24 90 24 Q152 24 152 82 V180" fill="none" stroke="#57b86e" stroke-width="6" stroke-linecap="round" stroke-dasharray="3 13"/>';
  [[28,150],[30,96],[52,48],[90,28],[128,48],[150,96],[152,150]].forEach(function (pt, i) {
    var cols = ["#ff5d8f", "#ffd93b", "#b388e6", "#ffffff"];
    for (var pet = 0; pet < 5; pet++) {
      var a = pet / 5 * Math.PI * 2;
      s += '<circle cx="' + n1(pt[0] + Math.cos(a) * 9) + '" cy="' + n1(pt[1] + Math.sin(a) * 9) +
        '" r="7.5" fill="' + cols[i % cols.length] + '" stroke="' + INK + '" stroke-width="2.2"/>';
    }
    s += '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="5.5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>';
  });
  return s + '</svg>';
}
function furnSceneFence() {
  var s = '<svg viewBox="0 0 220 100" aria-hidden="true">' + groundShadow(110, 92, 96) +
    '<path d="M8 42 H212 M8 68 H212" stroke="#a06a35" stroke-width="9" stroke-linecap="round"/>';
  for (var i = 0; i < 7; i++) {
    var x = 18 + i * 31;
    s += '<path d="M' + x + ' 92 V30 L' + (x + 9) + ' 18 L' + (x + 18) + ' 30 V92 Z" fill="#c98d54" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="' + (x + 9) + '" cy="24" rx="10" ry="5" fill="#ffffff"/>';
  }
  return s + '</svg>';
}
function furnSceneHedge() {
  var s = '<svg viewBox="0 0 200 100" aria-hidden="true">' + groundShadow(100, 92, 88);
  [[42,66,34],[82,52,42],[124,52,42],[162,66,34]].forEach(function (c, i) {
    s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' +
      (i % 2 ? "#35a065" : "#2e8b57") + '" stroke="' + INK + '" stroke-width="3.4"/>';
  });
  s += '<path d="M28 42 Q100 8 174 42 Q100 30 28 42 Z" fill="#ffffff"/>';
  [[58,58,"#ff5d8f"],[104,42,"#ffd93b"],[148,60,"#ff8fab"]].forEach(function (f) {
    s += '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="7" fill="' + f[2] + '" stroke="' + INK + '" stroke-width="2.4"/>';
  });
  return s + '</svg>';
}
function furnSceneStatue() {
  return '<svg viewBox="0 0 140 180" aria-hidden="true">' + groundShadow(70, 170, 54) +
    '<rect x="28" y="132" width="84" height="36" rx="8" fill="#9fb3c4" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<rect x="38" y="118" width="64" height="18" rx="6" fill="#c9d9e8" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<ellipse cx="70" cy="78" rx="38" ry="44" fill="#d7eaf8" stroke="' + INK + '" stroke-width="3.8"/>' +
    '<ellipse cx="70" cy="92" rx="23" ry="27" fill="#ffffff"/>' +
    '<path d="M54 38 Q62 18 72 34 Q80 16 90 36 Q76 30 70 42 Q62 30 54 38 Z" fill="#9fc6e8" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="57" cy="66" r="4.5" fill="' + INK + '"/><circle cx="83" cy="66" r="4.5" fill="' + INK + '"/>' +
    '<path d="M60 78 Q70 72 80 78 Q70 88 60 78 Z" fill="#f28c28" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<ellipse cx="52" cy="122" rx="15" ry="7" fill="#f28c28" stroke="' + INK + '" stroke-width="3"/>' +
    '<ellipse cx="88" cy="122" rx="15" ry="7" fill="#f28c28" stroke="' + INK + '" stroke-width="3"/></svg>';
}
function furnSceneBarrel() {
  return '<svg viewBox="0 0 120 140" aria-hidden="true">' + groundShadow(60, 130, 44) +
    '<path d="M28 24 Q14 70 28 126 H92 Q106 70 92 24 Q60 12 28 24 Z" fill="#b07a42" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<ellipse cx="60" cy="24" rx="32" ry="10" fill="#d9a868" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M20 52 Q60 64 100 52 M20 98 Q60 110 100 98" fill="none" stroke="#5d3c17" stroke-width="7"/>' +
    '<path d="M42 28 Q36 74 42 122 M78 28 Q84 74 78 122" fill="none" stroke="rgba(84,55,15,.5)" stroke-width="3.4"/>' +
    '<path d="M30 22 Q60 8 90 22 Q60 16 30 22 Z" fill="#ffffff"/></svg>';
}
function furnSceneWheelbarrow() {
  var s = '<svg viewBox="0 0 200 130" aria-hidden="true">' + groundShadow(100, 118, 82) +
    '<path d="M34 58 H166 L146 98 H58 Z" fill="#2e8b57" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<path d="M48 98 L34 116 M142 98 L162 114" stroke="#6e4a22" stroke-width="8" stroke-linecap="round"/>' +
    '<circle cx="66" cy="108" r="15" fill="#274b63" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<circle cx="66" cy="108" r="5" fill="#ffd93b"/>';
  [[76,48],[104,40],[132,48]].forEach(function (pt) {
    s += '<ellipse cx="' + pt[0] + '" cy="' + pt[1] + '" rx="13" ry="22" transform="rotate(24 ' + pt[0] + ' ' + pt[1] + ')" fill="#ffd93b" stroke="#d98e04" stroke-width="3"/>' +
      '<path d="M' + (pt[0] - 8) + ' ' + (pt[1] + 16) + ' Q' + pt[0] + ' ' + (pt[1] + 2) + ' ' + (pt[0] + 8) + ' ' + (pt[1] + 16) + '" fill="#4caf2e"/>';
  });
  return s + '</svg>';
}
function furnSceneBuntingPoles() {
  return '<svg viewBox="0 0 220 180" aria-hidden="true">' + groundShadow(110, 170, 96) +
    '<path d="M28 170 V34 M192 170 V34" stroke="#8a5a2b" stroke-width="9" stroke-linecap="round"/>' +
    '<circle cx="28" cy="28" r="9" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="192" cy="28" r="9" fill="#ffd93b" stroke="' + INK + '" stroke-width="3"/>' +
    bunting(28, 192, 42, 28, 24) + bunting(28, 192, 86, 22, 19) + '</svg>';
}
function furnScenePlanter() {
  var s = '<svg viewBox="0 0 160 140" aria-hidden="true">' + groundShadow(80, 130, 58) +
    '<path d="M34 72 H126 L114 128 H46 Z" fill="#c96f4a" stroke="' + INK + '" stroke-width="3.8" stroke-linejoin="round"/>' +
    '<rect x="26" y="58" width="108" height="20" rx="8" fill="#a8542f" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<circle cx="54" cy="44" r="24" fill="#35a065" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<circle cx="104" cy="42" r="26" fill="#2e8b57" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<circle cx="80" cy="28" r="24" fill="#57b86e" stroke="' + INK + '" stroke-width="3.4"/>';
  [[54,40,"#ff5d8f"],[82,24,"#ffd93b"],[108,44,"#ff8fab"]].forEach(function (f) {
    s += '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="8" fill="' + f[2] + '" stroke="' + INK + '" stroke-width="2.6"/>';
  });
  return s + '</svg>';
}
var SCENE_OBJECTS = [
  { id: "banco", name: "Banco", fn: furnBench, cat: "objetos" },
  { id: "sofa", name: "Sofá", fn: furnSofa, cat: "objetos" },
  { id: "puff", name: "Puff", fn: furnPuff, cat: "objetos" },
  { id: "tronco", name: "Tronco", fn: furnLogSeat, cat: "objetos" },
  { id: "tumbona", name: "Tumbona", fn: furnDeckchair, cat: "objetos" },
  { id: "columpio", name: "Columpio", fn: furnSwing, cat: "objetos" },
  { id: "muneco", name: "Muñeco de nieve", fn: furnSnowman, cat: "objetos" },
  { id: "fogata", name: "Fogata", fn: furnCampfire, cat: "objetos" },
  { id: "tienda", name: "Tienda de campaña", fn: furnTent, cat: "objetos" },
  { id: "heno", name: "Bala de heno", fn: furnHayBale, cat: "objetos" },
  { id: "espantapajaros", name: "Espantapájaros", fn: furnScarecrow, cat: "objetos" },
  { id: "maiz", name: "Maizal", fn: furnCornPatch, cat: "objetos" },
  { id: "telescopio", name: "Telescopio", fn: furnTelescope, cat: "objetos" },
  { id: "caja", name: "Caja", fn: furnCrate, cat: "objetos" },
  { id: "neumaticos", name: "Neumáticos", fn: furnTyres, cat: "objetos" },
  { id: "cono", name: "Cono", fn: furnCone, cat: "objetos" },
  { id: "sombrilla", name: "Sombrilla", fn: furnUmbrella, cat: "objetos" },
  { id: "castillo", name: "Castillo de arena", fn: furnSandcastle, cat: "objetos" },
  { id: "camino-piedras", name: "Camino de piedras", fn: furnScenePathStone, cat: "caminos", flat: true },
  { id: "camino-madera", name: "Camino de madera", fn: furnScenePathWood, cat: "caminos", flat: true },
  { id: "camino-nieve", name: "Camino de huellas", fn: furnScenePathSnow, cat: "caminos", flat: true },
  { id: "alfombra-roja", name: "Alfombra roja", fn: furnSceneCarpet, cat: "caminos", flat: true },
  { id: "camino-flores", name: "Sendero de flores", fn: furnScenePathFlowers, cat: "caminos", flat: true },
  { id: "puente", name: "Puente", fn: furnSceneBridge, cat: "caminos", flat: true },
  { id: "casita", name: "Casita", fn: furnSceneHouse, cat: "edificios" },
  { id: "puesto", name: "Puesto", fn: furnSceneShop, cat: "edificios" },
  { id: "granero", name: "Granero", fn: furnSceneBarn, cat: "edificios" },
  { id: "torre", name: "Torre", fn: furnSceneTower, cat: "edificios" },
  { id: "invernadero", name: "Invernadero", fn: furnSceneGreenhouse, cat: "edificios" },
  { id: "castillo-edificio", name: "Castillo", fn: furnSceneCastle, cat: "edificios" },
  { id: "pino", name: "Pino", fn: furnPine, cat: "decoracion" },
  { id: "farola", name: "Farola", fn: furnLamp, cat: "decoracion" },
  { id: "planta", name: "Planta", fn: furnPlant, cat: "decoracion" },
  { id: "arbusto", name: "Arbusto", fn: furnBush, cat: "decoracion" },
  { id: "flores", name: "Macetero de flores", fn: furnFlowerBox, cat: "decoracion" },
  { id: "roca", name: "Roca", fn: furnRock, cat: "decoracion" },
  { id: "palmera", name: "Palmera", fn: furnPalm, cat: "decoracion" },
  { id: "navidad", name: "Árbol de Navidad", fn: furnXmasTree, cat: "decoracion" },
  { id: "arco-flores", name: "Arco de flores", fn: furnSceneArch, cat: "decoracion" },
  { id: "valla", name: "Valla", fn: furnSceneFence, cat: "decoracion" },
  { id: "seto", name: "Seto con flores", fn: furnSceneHedge, cat: "decoracion" },
  { id: "estatua", name: "Estatua de pollito", fn: furnSceneStatue, cat: "decoracion" },
  { id: "barril", name: "Barril", fn: furnSceneBarrel, cat: "decoracion" },
  { id: "carretilla", name: "Carretilla de maíces", fn: furnSceneWheelbarrow, cat: "decoracion" },
  { id: "banderines-postes", name: "Postes con banderines", fn: furnSceneBuntingPoles, cat: "decoracion" },
  { id: "maceta-grande", name: "Maceta grande", fn: furnScenePlanter, cat: "decoracion" }
];
var SCENE_OBJ_MAX = 40;
function sceneObjDef(id) {
  for (var i = 0; i < SCENE_OBJECTS.length; i++)
    if (SCENE_OBJECTS[i].id === id) return SCENE_OBJECTS[i];
  return null;
}
function sceneIdOk(list, id) {
  return list.some(function (o) { return o.id === id; });
}
function cleanSceneTransform(raw) {
  if (!raw || typeof raw !== "object") return null;
  var t = {
    dx: clamp(Number(raw.dx) || 0, -0.45, 0.45),
    dy: clamp(Number(raw.dy) || 0, -0.45, 0.45),
    s: clamp(Number(raw.s) || 1, 0.45, 2.2),
    rot: clamp(Number(raw.rot) || 0, -60, 60),
    flip: raw.flip === true
  };
  return sceneTransformIsDefault(t) ? null : t;
}
function sceneTransformIsDefault(t) {
  return !t || (Math.abs(t.dx) < 0.0005 && Math.abs(t.dy) < 0.0005 &&
    Math.abs(t.s - 1) < 0.0005 && Math.abs(t.rot) < 0.05 && !t.flip);
}
function cleanSceneZone(raw) {
  var out = { floor: "", sky: "", bg: "", objects: [], transforms: {},
    signTexts: {}, respawns: {}, hidden: {} };
  if (!raw || typeof raw !== "object") return out;
  if (sceneIdOk(SCENE_FLOORS, raw.floor)) out.floor = raw.floor;
  if (sceneIdOk(SCENE_SKIES, raw.sky)) out.sky = raw.sky;
  if (sceneIdOk(SCENE_BGS, raw.bg)) out.bg = raw.bg;
  if (Array.isArray(raw.objects)) {
    raw.objects.slice(0, SCENE_OBJ_MAX).forEach(function (o, i) {
      if (!o || !sceneObjDef(o.kind)) return;
      out.objects.push({
        id: String(o.id || ("o" + i)).slice(0, 24),
        kind: o.kind,
        u: clamp(Number(o.u) || 0.5, -0.08, 1.08),
        v: clamp(Number(o.v) || 0.55, -0.04, 1.04),
        s: clamp(Number(o.s) || 1, 0.35, 2.4),
        rot: clamp(Number(o.rot) || 0, -60, 60),
        flip: o.flip === true
      });
    });
  }
  if (raw.transforms && typeof raw.transforms === "object") {
    Object.keys(raw.transforms).slice(0, 280).forEach(function (key) {
      if (!/^[a-z0-9:_-]{1,90}$/i.test(key)) return;
      var t = cleanSceneTransform(raw.transforms[key]);
      if (t) out.transforms[key] = t;
    });
  }
  /* Texto de los carteles de lugares (sign:...) */
  if (raw.signTexts && typeof raw.signTexts === "object") {
    Object.keys(raw.signTexts).slice(0, 80).forEach(function (key) {
      if (!/^sign:[a-z0-9:_-]{1,60}$/i.test(key)) return;
      var txt = String(raw.signTexts[key] || "").trim().slice(0, 28);
      if (txt) out.signTexts[key] = txt;
    });
  }
  /* Respawns de entradas/salidas: "desde>hasta" -> {x,y} en
     coordenadas de la sala de llegada (5..95, minY..94) */
  if (raw.respawns && typeof raw.respawns === "object") {
    Object.keys(raw.respawns).slice(0, 80).forEach(function (key) {
      if (!/^[a-z]+>[a-z]+$/i.test(key)) return;
      var r = raw.respawns[key];
      if (!r || typeof r !== "object") return;
      out.respawns[key] = {
        x: clamp(Number(r.x) || 50, 5, 95),
        y: clamp(Number(r.y) || 80, 50, 94)
      };
    });
  }
  /* Elementos originales eliminados en el editor (ocultos,
     restaurables): clave de elemento -> true */
  if (raw.hidden && typeof raw.hidden === "object") {
    Object.keys(raw.hidden).slice(0, 260).forEach(function (key) {
      if (!/^[a-z0-9:_-]{1,90}$/i.test(key)) return;
      if (raw.hidden[key]) out.hidden[key] = true;
    });
  }
  return out;
}
/* Escena fija para todo el mundo (v3.2.3): la Plaza tal como
   la dejó Robert en el editor y la exportó el 26-12-2026
   (pio-island-escena-2026-12-26-1419.json). Se aplica sin
   admin, con sus respawns; el editor admin parte de ella. */
var DEFAULT_SCENE_ID = "plaza-2026-12-26";
var DEFAULT_SCENE_ZONES = {
  plaza: {
    floor: "", sky: "", bg: "", objects: [],
    transforms: {
      "sign:lado-derecha": { dx: 0.006837676393340456, dy: 0.04338119969223485, s: 1, rot: 0, flip: false },
      "furn:6:furnLamp:94-54": { dx: -0.012155791859567899, dy: -0.12759170653907495, s: 1, rot: 0, flip: false },
      "piece:decor:7:regalo": { dx: 0.013675236860458215, dy: 0.022966546114932217, s: 1, rot: 0, flip: false },
      "furn:2:furnSnowman:81-34": { dx: 0.0357074791889245, dy: -0.006379585326953748, s: 1, rot: 0, flip: false },
      "furn:5:furnLamp:7-54": { dx: 0.027350444739360755, dy: -0.12886765280788975, s: 1, rot: 0, flip: false },
      "furn:0:furnBush:19-36": { dx: 0.06153844994583927, dy: 0.0038277414616975677, s: 1, rot: 0, flip: false },
      "furn:3:furnBench:28-68": { dx: -0.08964861718564518, dy: -0.02551829263544159, s: 1, rot: 0, flip: false },
      "furn:4:furnBench:69-70": { dx: 0.12231706146501069, dy: -0.03444996518951854, s: 1, rot: 0, flip: false },
      "piece:post:1:ovalo": { dx: 0.0053181734293387935, dy: -0.039553409558163874, s: 1, rot: 0, flip: false },
      "piece:decor:8:arbusto": { dx: 0.015194681861348529, dy: 0.017862858384419856, s: 1, rot: 0, flip: false },
      "furn:1:furnBigXmasTree:50-53": { dx: -0.012155733896456553, dy: 0.08931419457735247, s: 1, rot: 0, flip: false },
      "piece:back:0:torre-del-reloj": { dx: -0.01291545639690171, dy: 0.0012758975964413876, s: 1, rot: 0, flip: false },
      "furn:9:furnBell:61-22": { dx: 0.0030389479648919755, dy: 0.05486442407732755, s: 1, rot: 0, flip: false },
      "sign:entra-discoteca": { dx: 0.003038947964891972, dy: 0.010207302452464595, s: 1, rot: 0, flip: false },
      "building:discoteca": { dx: 0.0007597225004451567, dy: -0.002551795192882775, s: 1, rot: 0, flip: false },
      "piece:back:8:bola-de-discoteca": { dx: 0, dy: 0.036000000000000004, s: 1, rot: 0, flip: false }
    },
    signTexts: {},
    respawns: {
      "tiendas>plaza": { x: 95, y: 75.57371067651805 },
      "disco>plaza": { x: 76.85841371396228, y: 62.34709143115077 },
      "biblioteca>plaza": { x: 21.237885984289125, y: 62.501900169746975 },
      "tiovivo>plaza": { x: 5, y: 71.87334581645386 },
      "pista>plaza": { x: 49.860368111548624, y: 94 },
      "mapa>plaza": { x: 49.33528167326757, y: 86.3876082221434 },
      "nido>plaza": { x: 49.19649089344307, y: 85.51499924378062 }
    },
    hidden: {}
  }
};
function cloneSceneZone(d) {
  return cleanSceneZone(d ? JSON.parse(JSON.stringify(d)) : null);
}
function defaultSceneZone(zoneId) {
  var d = DEFAULT_SCENE_ZONES[zoneId];
  return d ? cloneSceneZone(d) : null;
}
/* La escena fija debajo y los retoques locales encima: un
   retoque local manda clave a clave y una pieza añadida local
   sustituye a la fija con su mismo id, sin duplicarla. */
function mergeSceneZone(base, over) {
  var out = cloneSceneZone(base), top = cloneSceneZone(over);
  if (top.floor) out.floor = top.floor;
  if (top.sky) out.sky = top.sky;
  if (top.bg) out.bg = top.bg;
  var topIds = {};
  top.objects.forEach(function (o) { topIds[o.id] = 1; });
  out.objects = out.objects.filter(function (o) {
    return !topIds[o.id];
  }).concat(top.objects).slice(0, SCENE_OBJ_MAX);
  ["transforms", "signTexts", "respawns", "hidden"].forEach(function (k) {
    Object.keys(top[k]).forEach(function (key) {
      out[k][key] = top[k][key];
    });
  });
  return out;
}
var sceneEditorState = (function () {
  var raw = store.get("sceneEditor", null), zones = {};
  if (raw && typeof raw === "object" && raw.zones &&
      typeof raw.zones === "object") {
    SCENE_ZONES.forEach(function (z) {
      if (raw.zones[z]) zones[z] = cleanSceneZone(raw.zones[z]);
    });
  }
  return { zones: zones,
    defaultScene: raw && typeof raw.defaultScene === "string"
      ? raw.defaultScene : "" };
})();
/* Al abrir el editor, la escena fija se copia a tus retoques
   locales (una vez por escena fija): desde ahí editas, quitas
   y restableces sobre ella, y exportar la incluye entera.
   Sin admin se sigue viendo la fija tal cual viene. */
function materializeDefaultScene() {
  if (sceneEditorState.defaultScene === DEFAULT_SCENE_ID) return;
  Object.keys(DEFAULT_SCENE_ZONES).forEach(function (z) {
    sceneEditorState.zones[z] = mergeSceneZone(
      DEFAULT_SCENE_ZONES[z], sceneEditorState.zones[z]);
  });
  sceneEditorState.defaultScene = DEFAULT_SCENE_ID;
  saveSceneEditor();
}
/* El editor y sus retoques locales solo están activos con
   modo admin. Sin admin no se ve la app Editor y se aplica
   la escena fija; con admin, tus retoques sobre ella. */
function sceneEditorActive() {
  return typeof adminMode !== "undefined" && adminMode === true;
}
function saveSceneEditor() {
  /* Fuera las salas sin retoques: el guardado queda limpio */
  Object.keys(sceneEditorState.zones).forEach(function (z) {
    var d = sceneEditorState.zones[z];
    Object.keys(d.transforms || {}).forEach(function (key) {
      if (sceneTransformIsDefault(d.transforms[key]))
        delete d.transforms[key];
    });
    if (!d.floor && !d.sky && !d.bg && !d.objects.length &&
        !Object.keys(d.transforms || {}).length &&
        !Object.keys(d.signTexts || {}).length &&
        !Object.keys(d.respawns || {}).length &&
        !Object.keys(d.hidden || {}).length)
      delete sceneEditorState.zones[z];
  });
  store.set("sceneEditor", sceneEditorState);
  if (typeof scenePieceRegistryCache !== "undefined")
    scenePieceRegistryCache = {};
}
function sceneZoneData(zoneId) {
  if (typeof sceneEditorState === "undefined") return null;
  if (!sceneEditorActive()) return defaultSceneZone(zoneId);
  var local = sceneEditorState.zones[zoneId] || null;
  /* Con la escena fija ya copiada a tus retoques, lo local
     manda entero (también restablecer una sala); antes de
     copiarla, la fija se ve debajo de tus retoques. */
  if (sceneEditorState.defaultScene === DEFAULT_SCENE_ID)
    return local;
  var def = defaultSceneZone(zoneId);
  return def ? mergeSceneZone(def, local) : local;
}
function ensureSceneZone(zoneId) {
  if (!sceneEditorState.zones[zoneId])
    sceneEditorState.zones[zoneId] =
      sceneEditorState.defaultScene === DEFAULT_SCENE_ID
        ? cleanSceneZone(null)
        : mergeSceneZone(DEFAULT_SCENE_ZONES[zoneId], null);
  if (!sceneEditorState.zones[zoneId].transforms)
    sceneEditorState.zones[zoneId].transforms = {};
  if (!sceneEditorState.zones[zoneId].signTexts)
    sceneEditorState.zones[zoneId].signTexts = {};
  if (!sceneEditorState.zones[zoneId].respawns)
    sceneEditorState.zones[zoneId].respawns = {};
  if (!sceneEditorState.zones[zoneId].hidden)
    sceneEditorState.zones[zoneId].hidden = {};
  return sceneEditorState.zones[zoneId];
}
function sceneTransformFor(zoneId, key) {
  var d = sceneZoneData(zoneId);
  return d && d.transforms ? d.transforms[key] || null : null;
}
function sceneHidden(zoneId, key) {
  var d = sceneZoneData(zoneId);
  return !!(d && d.hidden && d.hidden[key]);
}
function sceneHiddenAttr(zoneId, key) {
  return sceneHidden(zoneId, key) ? ' style="display:none"' : "";
}
function setSceneHidden(zoneId, key, hide) {
  var d = ensureSceneZone(zoneId);
  if (hide) d.hidden[key] = true;
  else delete d.hidden[key];
  saveSceneEditor();
}
function ensureSceneTransform(zoneId, key) {
  var d = ensureSceneZone(zoneId);
  if (!d.transforms[key]) {
    /* Si el elemento ya venía movido en la escena fija, el
       retoque local nace ahí: arrastrar no da ningún salto. */
    var eff = sceneTransformFor(zoneId, key);
    d.transforms[key] = eff
      ? { dx: eff.dx, dy: eff.dy, s: eff.s, rot: eff.rot,
          flip: eff.flip }
      : { dx: 0, dy: 0, s: 1, rot: 0, flip: false };
  }
  return d.transforms[key];
}
function sceneBuildingKey(sign) {
  return "building:" + String(sign || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function sceneFurnitureKey(idx, f) {
  return "furn:" + idx + ":" + ((f.svg && f.svg.name) || "cartel") +
    ":" + Math.round(f.u * 100) + "-" + Math.round(f.v * 100);
}
function sceneSelectionIs(sel, zoneId) {
  return typeof sceneEditorOpen !== "undefined" && sceneEditorOpen &&
    sceneEditorActive() && sceneEditorZone === zoneId &&
    sceneEditorSel === sel;
}
function sceneSvgTransformValue(t, cx, cy) {
  if (!t || !roomGeom) return "";
  return "translate(" + n1(t.dx * roomGeom.w) + " " +
    n1(t.dy * roomGeom.h) + ") translate(" + n1(cx) + " " + n1(cy) +
    ") rotate(" + n1(t.rot) + ") scale(" +
    n1((t.flip ? -1 : 1) * t.s) + " " + n1(t.s) +
    ") translate(" + n1(-cx) + " " + n1(-cy) + ")";
}
function sceneLayerCenter(key) {
  var g = roomGeom, DH = g.dh || g.h;
  if (key === "layer:sky") return { x: g.w / 2, y: DH * 0.22 };
  if (key === "layer:backdrop") return { x: g.w / 2, y: g.floorTop * 0.55 };
  if (key === "layer:floor")
    return { x: g.w / 2, y: g.floorTop + (g.h - g.floorTop) / 2 };
  return { x: g.w / 2, y: g.h / 2 };
}
function sceneLayerTransformAttr(zoneId, key) {
  var t = sceneTransformFor(zoneId, key);
  if (!t) return "";
  var c = sceneLayerCenter(key);
  return ' transform="' + sceneSvgTransformValue(t, c.x, c.y) + '"';
}
function sceneBuildingTransformAttr(sign, cx, cy) {
  var key = sceneBuildingKey(sign);
  var t = sceneTransformFor(currentSceneryZone, key);
  return (t ? ' transform="' + sceneSvgTransformValue(t, cx, cy) + '"'
    : "") + sceneHiddenAttr(currentSceneryZone, key);
}
function applySceneFurnitureEl(el, zoneId) {
  if (!el || !roomGeom) return;
  var key = el.dataset.sceneFurn;
  var t = key ? sceneTransformFor(zoneId, key) : null;
  var baseX = Number(el.dataset.sceneBaseX) || 0;
  var baseY = Number(el.dataset.sceneBaseY) || 0;
  var anchor = el.dataset.sceneAnchor === "center" ? "-50%" : "-100%";
  el.style.transformOrigin = anchor === "-50%" ? "50% 50%" : "50% 100%";
  el.style.transform = "translate(" +
    (baseX + (t ? t.dx * roomGeom.w : 0)) + "px," +
    (baseY + (t ? t.dy * roomGeom.h : 0)) + "px) translate(-50%," +
    anchor + ")" + (t ? " rotate(" + t.rot + "deg) scale(" +
      ((t.flip ? -1 : 1) * t.s) + "," + t.s + ")" : "");
  /* La capa sigue al mueble movido: si el editor lo sube
     hacia el fondo, su profundidad baja con él, y si lo
     baja hacia delante, sube. Sin esto, un banco movido
     hacia el fondo conservaba la capa de su sitio viejo y
     quedaba por delante del pollito sentado encima, tapado
     por el respaldo; y al caminar se pasaba por el lado
     equivocado. La capa de partida se guarda la primera vez
     (de ella sale la fila original) para no ir derivando al
     arrastrar. Alfombras y piezas de pared conservan su capa
     plana, como siempre. */
  if (anchor !== "-50%" &&
      !el.classList.contains("flat-item")) {
    if (!el.dataset.sceneBaseZ)
      el.dataset.sceneBaseZ = el.style.zIndex || "";
    var baseZ = Number(el.dataset.sceneBaseZ);
    if (baseZ >= 9) {
      var v0 = clamp((baseZ - 9) / 100, 0, 1);
      var movedY = roomPoint(0.5, v0).y +
        (t ? t.dy * roomGeom.h : 0);
      var v1 = roomInverse(0, movedY).v;
      el.style.zIndex =
        String(9 + Math.round(clamp(v1, 0, 1) * 100));
    }
  }
}
function sceneEditorFloor(zoneId) {
  var d = sceneZoneData(zoneId);
  return d ? d.floor : "";
}
function applySceneSky(zoneId) {
  var fx = document.getElementById("sceneSkyFx");
  if (!fx) return;
  var d = sceneZoneData(zoneId), sky = d ? d.sky : "";
  fx.dataset.sky = sky;
  fx.classList.toggle("on", !!sky);
  fx.style.transform = "";
}
/* ---------- Cada elemento de la escena, independiente ----------
   El dibujo de cada sala marca sus piezas con comentarios
   <!--piece:Nombre-->...<!--/piece--> (scenePiece). Al componer,
   cada pieza se envuelve en su propio grupo seleccionable,
   movible y eliminable; lo no marcado del nivel superior se
   separa elemento a elemento. Fuera del editor el dibujo es el
   mismo: solo cambia el envoltorio. El suelo isométrico sigue
   siendo una superficie (con recortes) y el sombreado de
   volumen no es un objeto. */
var scenePieceRegistryCache = {};
var SCENE_VOID_TAGS = { rect: 1, circle: 1, ellipse: 1, path: 1,
  polygon: 1, polyline: 1, line: 1, image: 1, use: 1, stop: 1,
  feGaussianBlur: 1, feColorMatrix: 1, feOffset: 1, feFlood: 1,
  feComposite: 1, feMergeNode: 1, animate: 1, animateTransform: 1 };
function sceneReadTag(html, at) {
  var m = /^<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/
    .exec(html.slice(at, at + 4000));
  if (!m) return null;
  return { closing: m[1] === "/", name: m[2], attrs: m[3] || "",
    selfClose: m[4] === "/" || !!SCENE_VOID_TAGS[m[2]],
    raw: m[0], end: at + m[0].length };
}
function sceneTagAttr(tag, name) {
  var m = new RegExp("\\b" + name + '="([^"]*)"').exec(tag.attrs);
  return m ? m[1] : "";
}
function sceneReadElement(html, at, tag) {
  if (tag.selfClose) return { raw: tag.raw, end: tag.end };
  var depth = 1, i = tag.end;
  while (i < html.length) {
    var lt = html.indexOf("<", i);
    if (lt < 0) break;
    if (html.slice(lt, lt + 4) === "<!--") {
      var ce = html.indexOf("-->", lt);
      i = ce < 0 ? html.length : ce + 3;
      continue;
    }
    var t = sceneReadTag(html, lt);
    if (!t) { i = lt + 1; continue; }
    if (t.closing) {
      depth--;
      if (depth === 0)
        return { raw: html.slice(at, t.end), end: t.end,
          innerEnd: lt };
    } else if (!t.selfClose) depth++;
    i = t.end;
  }
  return { raw: html.slice(at), end: html.length,
    innerEnd: html.length };
}
function scenePieceEnd(html, from) {
  var depth = 1, i = from;
  while (i < html.length) {
    var open = html.indexOf("<!--piece:", i);
    var close = html.indexOf("<!--/piece-->", i);
    if (close < 0) return { contentEnd: html.length, after: html.length };
    if (open >= 0 && open < close) {
      depth++;
      var oe = html.indexOf("-->", open);
      i = oe < 0 ? html.length : oe + 3;
    } else {
      depth--;
      if (depth === 0)
        return { contentEnd: close, after: close + 13 };
      i = close + 13;
    }
  }
  return { contentEnd: html.length, after: html.length };
}
function sceneSlugName(name) {
  return String(name || "elemento").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 34) || "elemento";
}
/* Equilibra el contenido de una pieza: los cierres que sobran
   (cerraban un grupo abierto fuera) salen tras el envoltorio y
   las aperturas sin cerrar se cierran dentro. */
function sceneBalancePiece(content) {
  var out = "", stack = [], tail = "", i = 0;
  while (i < content.length) {
    var lt = content.indexOf("<", i);
    if (lt < 0) { out += content.slice(i); break; }
    out += content.slice(i, lt);
    if (content.slice(lt, lt + 4) === "<!--") {
      var ce = content.indexOf("-->", lt);
      var cend = ce < 0 ? content.length : ce + 3;
      out += content.slice(lt, cend);
      i = cend;
      continue;
    }
    var t = sceneReadTag(content, lt);
    if (!t) { out += "<"; i = lt + 1; continue; }
    if (t.closing) {
      var at = stack.lastIndexOf(t.name);
      if (at < 0) {
        tail += t.raw;
      } else {
        for (var k = stack.length - 1; k > at; k--)
          out += "</" + stack[k] + ">";
        out += t.raw;
        stack.length = at;
      }
    } else {
      out += t.raw;
      if (!t.selfClose) stack.push(t.name);
    }
    i = t.end;
  }
  for (var j = stack.length - 1; j >= 0; j--)
    out += "</" + stack[j] + ">";
  return { inner: out, tail: tail };
}
function sceneAutoPieceName(tag, raw) {
  var named = sceneTagAttr(tag, "data-scene-name");
  if (named) return named;
  var cls = sceneTagAttr(tag, "class");
  var byClass = { "disco-ball": "Bola de espejos",
    "neon-sign": "Cartel de neón", twinkle: "Destello",
    "reflect-shimmer": "Brillo en el agua", wave: "Ola",
    cloud: "Nube", bunting: "Banderines",
    "scene-sky-art": "Cielo", "lamp-glow": "Brillo de lámpara",
    "window-glow": "Brillo de ventana", "fire-glow": "Brillo del fuego",
    "star-twinkle": "Estrella", "snow-flake": "Copo de nieve",
    "petal-fall": "Pétalo", "leaf-fall": "Hoja", "bubble-up": "Burbuja",
    "rain-drop": "Gota de lluvia", "firefly-dot": "Luciérnaga" };
  var parts = cls.split(/\s+/);
  for (var i = 0; i < parts.length; i++)
    if (byClass[parts[i]]) return byClass[parts[i]];
  if (tag.name === "text") {
    var txt = raw.replace(/<[^>]*>/g, "").trim();
    return txt ? "Texto «" + txt.slice(0, 18) + "»" : "Texto";
  }
  return { rect: "Rectángulo", circle: "Círculo", ellipse: "Óvalo",
    path: "Trazo", polygon: "Polígono", polyline: "Línea",
    line: "Línea", image: "Imagen", use: "Figura", g: "Grupo",
    svg: "Dibujo" }[tag.name] || "Elemento";
}
function sceneEmitPiece(name, content, ctx) {
  var inner = wrapScenePieces(content, ctx, false);
  if (!inner.replace(/<!--[\s\S]*?-->/g, "").trim()) return inner;
  var defs = "";
  inner = inner.replace(/<defs>[\s\S]*?<\/defs>/g, function (d) {
    defs += d;
    return "";
  });
  var bal = sceneBalancePiece(inner);
  var key = "piece:" + ctx.segment + ":" + ctx.index + ":" +
    sceneSlugName(name);
  ctx.index++;
  ctx.collect.push({ key: key, name: name, group: ctx.group,
    segment: ctx.segment });
  return defs + '<g class="scene-piece" data-scene-piece="' + key +
    '" data-scene-piece-name="' +
    escapeHtml(String(name).slice(0, 40)) + '"' +
    sceneHiddenAttr(ctx.zoneId, key) + ">" + bal.inner + "</g>" +
    bal.tail;
}
function wrapScenePieces(html, ctx, auto) {
  var out = "", i = 0;
  while (i < html.length) {
    var pm = html.indexOf("<!--piece:", i);
    if (!auto) {
      if (pm < 0) { out += html.slice(i); break; }
      out += html.slice(i, pm);
      var nameEnd = html.indexOf("-->", pm);
      if (nameEnd < 0) { out += html.slice(pm); break; }
      var pname = html.slice(pm + 10, nameEnd);
      var pend = scenePieceEnd(html, nameEnd + 3);
      out += sceneEmitPiece(pname,
        html.slice(nameEnd + 3, pend.contentEnd), ctx);
      i = pend.after;
      continue;
    }
    var lt = html.indexOf("<", i);
    if (lt < 0) { out += html.slice(i); break; }
    out += html.slice(i, lt);
    if (pm === lt) {
      var nEnd = html.indexOf("-->", pm);
      if (nEnd < 0) { out += html.slice(pm); break; }
      var nm = html.slice(pm + 10, nEnd);
      var pe = scenePieceEnd(html, nEnd + 3);
      out += sceneEmitPiece(nm, html.slice(nEnd + 3, pe.contentEnd),
        ctx);
      i = pe.after;
      continue;
    }
    if (html.slice(lt, lt + 4) === "<!--") {
      var cEnd = html.indexOf("-->", lt);
      var cAfter = cEnd < 0 ? html.length : cEnd + 3;
      out += html.slice(lt, cAfter);
      i = cAfter;
      continue;
    }
    var tag = sceneReadTag(html, lt);
    if (!tag) { out += "<"; i = lt + 1; continue; }
    if (tag.closing) { out += tag.raw; i = tag.end; continue; }
    var el = sceneReadElement(html, lt, tag);
    i = el.end;
    if (tag.name === "defs") { out += el.raw; continue; }
    var cls = sceneTagAttr(tag, "class");
    if (sceneTagAttr(tag, "data-scene-building") ||
        sceneTagAttr(tag, "data-scene-sign")) {
      /* Edificio o cartel: ya es elemento propio; solo se
         separan las piezas marcadas que lleve dentro. */
      if (el.raw.indexOf("<!--piece:") >= 0 && !tag.selfClose) {
        out += tag.raw + wrapScenePieces(
          html.slice(tag.end, el.innerEnd), ctx, false) +
          "</" + tag.name + ">";
      } else out += el.raw;
      continue;
    }
    if (/(^|\s)scene-sky-art(\s|$)/.test(cls) && !tag.selfClose) {
      out += wrapScenePieces(html.slice(tag.end, el.innerEnd), ctx,
        true);
      continue;
    }
    out += sceneEmitPiece(sceneAutoPieceName(tag, el.raw), el.raw,
      ctx);
  }
  return out;
}
function scenePieceCtx(zoneId, segment, group, collect) {
  return { zoneId: zoneId, segment: segment, group: group,
    collect: collect, index: 0 };
}
/* Compone la sala separando cada elemento sin cambiar el orden
   ni el dibujo: cielo, fondo, suelo, detalles, paredes,
   decoración y fondo decorativo. La interacción de cada
   objeto sigue a su elemento (ver SCENE_INTERACT): moverlo o
   eliminarlo mueve o elimina también su zona tocable, su
   destino al caminar, su efecto y su obstáculo. */
function composeSceneRoomSVG(zoneId, roomSVG, isoSVG, collectOnly) {
  var m = /^(<svg[^>]*>)([\s\S]*)<\/svg>$/.exec(roomSVG);
  if (!m) return collectOnly ? [] : roomSVG;
  var inner = m[2], pre = inner, post = "";
  var isoAt = inner.indexOf("<!--iso-->");
  if (isoAt >= 0) {
    pre = inner.slice(0, isoAt);
    post = inner.slice(isoAt + "<!--iso-->".length);
  }
  var sky = "";
  var skyStart = pre.indexOf("<!--scene-sky-start-->");
  var skyEnd = pre.indexOf("<!--scene-sky-end-->");
  if (skyStart >= 0 && skyEnd > skyStart) {
    sky = pre.slice(skyStart + "<!--scene-sky-start-->".length, skyEnd);
    pre = pre.slice(0, skyStart) +
      pre.slice(skyEnd + "<!--scene-sky-end-->".length);
  }
  var collect = [];
  var d = sceneZoneData(zoneId);
  var bgSeg = "bg-" + ((d && d.bg) || "sin");
  var skyHtml = sky ? wrapScenePieces(sky,
    scenePieceCtx(zoneId, "sky", "🌤️ Cielo · elementos", collect),
    true) : "";
  var backHtml = wrapScenePieces(pre,
    scenePieceCtx(zoneId, "back", "🖼️ Fondo · elementos", collect),
    true);
  var postHtml = wrapScenePieces(post,
    scenePieceCtx(zoneId, "post", "🧱 Suelo · detalles", collect),
    true);
  var wallsHtml = wrapScenePieces(sideWallsSVG(zoneId),
    scenePieceCtx(zoneId, "walls", "🧱 Paredes laterales", collect),
    true);
  var decorHtml = wrapScenePieces(roomDecorSVG(zoneId),
    scenePieceCtx(zoneId, "decor", "🌸 Decoración · elementos",
      collect), true);
  var bgHtml = wrapScenePieces(sceneEditorBgSVG(zoneId),
    scenePieceCtx(zoneId, bgSeg, "🎏 Fondo decorativo", collect),
    true);
  scenePieceRegistryCache[zoneId] = collect;
  if (collectOnly) return collect;
  var floorT = sceneTransformFor(zoneId, "layer:floor");
  var floorC = sceneLayerCenter("layer:floor");
  return m[1] + skyHtml + backHtml +
    '<g class="scene-layer" data-scene-layer="floor"' +
    (floorT ? ' transform="' +
      sceneSvgTransformValue(floorT, floorC.x, floorC.y) + '"' : "") +
    sceneHiddenAttr(zoneId, "layer:floor") + ">" + isoSVG + "</g>" +
    postHtml + wallsHtml + decorHtml + bgHtml +
    '<g style="pointer-events:none">' + interiorVolumeSVG(zoneId) +
    roomDepthOverlay(zoneId) + "</g></svg>";
}
/* Registro de piezas de una sala (para la lista del editor,
   también si editas una sala en la que no estás). */
function getScenePieceRegistry(zoneId) {
  if (scenePieceRegistryCache[zoneId])
    return scenePieceRegistryCache[zoneId];
  if (!roomGeom || !ROOM_SCENERY[zoneId]) return [];
  var prevZone = currentSceneryZone;
  try {
    currentSceneryZone = zoneId;
    return composeSceneRoomSVG(zoneId, ROOM_SCENERY[zoneId](), "",
      true);
  } catch (err) {
    return [];
  } finally {
    currentSceneryZone = prevZone;
  }
}
/* Tras insertar el SVG: centro de cada pieza y su retoque. */
function applyScenePieces(zoneId) {
  var host = document.getElementById("scenery");
  if (!host) return;
  host.querySelectorAll("[data-scene-piece]").forEach(function (el) {
    var key = el.getAttribute("data-scene-piece");
    var cx = roomGeom ? roomGeom.w / 2 : 0;
    var cy = roomGeom ? roomGeom.h / 2 : 0;
    try {
      var bb = el.getBBox();
      if (bb && (bb.width || bb.height)) {
        cx = bb.x + bb.width / 2;
        cy = bb.y + bb.height / 2;
      }
    } catch (err) { /* oculta o sin caja: centro de la sala */ }
    el.dataset.cx = String(Math.round(cx * 10) / 10);
    el.dataset.cy = String(Math.round(cy * 10) / 10);
    var t = sceneTransformFor(zoneId, key);
    if (t) el.setAttribute("transform",
      sceneSvgTransformValue(t, cx, cy));
    else el.removeAttribute("transform");
  });
}

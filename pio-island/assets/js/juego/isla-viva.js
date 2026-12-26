"use strict";
/* Pio Island · jardin, recuerdos, foto y barco visitante
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Pack Isla viva: jardin, recuerdos y foto ---------- */
var enteredAtMs = 0;
/* Foto guardada: además del texto, quién estaba (nombre,
   color y ropa) para dibujar la miniatura de verdad en la
   pared de recuerdos y en los marcos del nido */
function cleanPhotoChicks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter(function (c) {
    return c && typeof c === "object" && typeof c.name === "string" && c.name.trim();
  }).slice(0, 8).map(function (c) {
    return { name: cleanDisplayName(c.name, "Pollito", 16),
      color: colorOf(c.color).id, accs: normalizeAccs(c.accs) };
  });
}
var memoriesState = (function () {
  var raw = store.get("memories", []);
  if (!Array.isArray(raw)) return [];
  return raw.filter(function (m) {
    return m && typeof m === "object" && typeof m.text === "string" && m.text.trim();
  }).slice(0, 24).map(function (m) {
    return { text: filterText(m.text).trim().slice(0, 160),
      at: typeof m.at === "number" && isFinite(m.at) ? m.at : 0,
      chicks: cleanPhotoChicks(m.chicks),
      place: typeof m.place === "string"
        ? filterText(m.place).trim().slice(0, 40) : "",
      zone: typeof m.zone === "string" && /^[a-zA-Z]+$/.test(m.zone)
        ? m.zone : "" };
  });
})();
function saveMemories() { store.set("memories", memoriesState); }
/* Solo UN recuerdo del álbum puede estar colgado en la pared
   del nido a la vez. Se elige en Recuerdos con su botón;
   elegir otro lo sustituye. Sin elección guardada se cuelga
   la foto más reciente, como antes; descolgarlo deja la
   pared vacía hasta que elijas otro. */
var hungMemoryState = (function () {
  var raw = store.get("hungMemory", undefined);
  if (raw === undefined) return undefined; /* nunca elegido: automático */
  if (!raw || typeof raw !== "object") return null; /* descolgado a propósito */
  if (raw.kind === "postcard") return undefined; /* antes se podía colgar una postal: ya no */
  if (raw.kind !== "photo" ||
      typeof raw.at !== "number" || typeof raw.text !== "string")
    return null;
  return { kind: raw.kind, at: raw.at, text: raw.text };
})();
function hungMemoryItem() {
  if (hungMemoryState === null) return null;
  var photos = memoriesState.map(function (m) {
    return { kind: "photo", ref: m, at: m.at, text: m.text,
      place: m.place || "", zone: m.zone || "plaza",
      chicks: m.chicks && m.chicks.length ? m.chicks
        : [{ name: me.name, color: me.color,
            accs: normalizeAccs(me.accs || me.acc) }], from: "" };
  });
  if (hungMemoryState) {
    var all = photos;
    for (var i = 0; i < all.length; i++)
      if (all[i].kind === hungMemoryState.kind &&
          all[i].at === hungMemoryState.at &&
          all[i].text === hungMemoryState.text)
        return all[i];
    return null; /* el recuerdo colgado ya no existe */
  }
  var pool = photos;
  if (!pool.length) return null;
  return pool.slice().sort(function (a, b) { return b.at - a.at; })[0];
}
function setHungMemory(item) {
  hungMemoryState = item
    ? { kind: item.kind, at: item.at, text: item.text } : null;
  store.set("hungMemory", hungMemoryState);
  if (me.zone === "nido") fitScenery();
  if (entered) netSendPresence();
}
/* ---------- Jardín trasero del nido 🌻 ----------
   Detrás del nido, que por fuera se ve medio circular (no
   cuadrado), con el material del estilo que tengas equipado.
   Los bancales se tocan en la escena. Los objetos de jardín
   son EXCLUSIVOS de aquí fuera: viven en su propia lista y en
   el guardado del jardín, nunca en NEST_ITEMS, así que no
   aparecen en el catálogo ni en el inventario del interior y
   no se pueden poner dentro del hogar. */
function gardenItemSVG(id, cx, base, s) {
  var u = s / 50;
  function X(v) { return n1(cx + v * u); }
  function Y(v) { return n1(base + v * u); }
  var sh = '<ellipse cx="' + X(2) + '" cy="' + Y(3) + '" rx="' + n1(26 * u) +
    '" ry="' + n1(5 * u) + '" fill="rgba(23,63,95,.2)"/>';
  if (id === "fuente-jardin") return sh +
    '<path d="M' + X(-24) + ' ' + Y(0) + ' Q' + X(-26) + ' ' + Y(-14) + ' ' +
    X(-16) + ' ' + Y(-16) + ' H' + X(16) + ' Q' + X(26) + ' ' + Y(-14) + ' ' +
    X(24) + ' ' + Y(0) + ' Z" fill="#9fb3c4" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<ellipse cx="' + X(0) + '" cy="' + Y(-15) + '" rx="' + n1(19 * u) + '" ry="' +
    n1(4.5 * u) + '" fill="#5db2f0" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<rect x="' + X(-3.4) + '" y="' + Y(-34) + '" width="' + n1(6.8 * u) +
    '" height="' + n1(20 * u) + '" rx="3" fill="#8496a8" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<ellipse cx="' + X(0) + '" cy="' + Y(-35) + '" rx="' + n1(12 * u) + '" ry="' +
    n1(3.6 * u) + '" fill="#bdeffd" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M' + X(0) + ' ' + Y(-36) + ' Q' + X(-9) + ' ' + Y(-46) + ' ' + X(-13) +
    ' ' + Y(-20) + ' M' + X(0) + ' ' + Y(-36) + ' Q' + X(9) + ' ' + Y(-46) + ' ' +
    X(13) + ' ' + Y(-20) + ' M' + X(0) + ' ' + Y(-37) + ' V' + Y(-48) +
    '" fill="none" stroke="#8fd8f2" stroke-width="3.2" stroke-linecap="round"/>' +
    '<circle cx="' + X(0) + '" cy="' + Y(-50) + '" r="' + n1(3.4 * u) + '" fill="#bdeffd"/>';
  if (id === "banco-jardin") return sh +
    '<rect x="' + X(-25) + '" y="' + Y(-30) + '" width="' + n1(50 * u) +
    '" height="' + n1(6 * u) + '" rx="3" fill="#3f9e57" stroke="' + INK + '" stroke-width="3"/>' +
    '<rect x="' + X(-25) + '" y="' + Y(-20) + '" width="' + n1(50 * u) +
    '" height="' + n1(6 * u) + '" rx="3" fill="#57b86e" stroke="' + INK + '" stroke-width="3"/>' +
    '<rect x="' + X(-27) + '" y="' + Y(-11) + '" width="' + n1(54 * u) +
    '" height="' + n1(6.5 * u) + '" rx="3" fill="#2e8b57" stroke="' + INK + '" stroke-width="3"/>' +
    '<path d="M' + X(-21) + ' ' + Y(-5) + ' V' + Y(0) + ' M' + X(21) + ' ' + Y(-5) +
    ' V' + Y(0) + ' M' + X(-21) + ' ' + Y(-30) + ' V' + Y(-11) + ' M' + X(21) +
    ' ' + Y(-30) + ' V' + Y(-11) + '" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>';
  if (id === "farol-jardin") return sh +
    '<path d="M' + X(0) + ' ' + Y(0) + ' V' + Y(-38) + '" stroke="#274b63" ' +
    'stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="' + X(0) + '" cy="' + Y(-44) + '" r="' + n1(15 * u) +
    '" fill="rgba(255,230,160,.4)"/>' +
    '<rect x="' + X(-9) + '" y="' + Y(-54) + '" width="' + n1(18 * u) +
    '" height="' + n1(20 * u) + '" rx="5" fill="#ffe9a8" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<polygon points="' + X(-13) + ',' + Y(-54) + ' ' + X(0) + ',' + Y(-66) +
    ' ' + X(13) + ',' + Y(-54) + '" fill="#2e8b57" stroke="' + INK +
    '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + X(0) + ' ' + Y(-54) + ' V' + Y(-34) + '" stroke="#d98e04" stroke-width="2.8"/>';
  if (id === "macetero-jardin") return sh +
    '<path d="M' + X(-17) + ' ' + Y(-18) + ' H' + X(17) + ' L' + X(12) + ' ' +
    Y(0) + ' H' + X(-12) + ' Z" fill="#d96f32" stroke="' + INK +
    '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<rect x="' + X(-19) + '" y="' + Y(-24) + '" width="' + n1(38 * u) +
    '" height="' + n1(7 * u) + '" rx="3.5" fill="#b95d08" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="' + X(-11) + '" cy="' + Y(-32) + '" r="' + n1(9 * u) +
    '" fill="#3cb371" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="' + X(11) + '" cy="' + Y(-32) + '" r="' + n1(9 * u) +
    '" fill="#35a065" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="' + X(0) + '" cy="' + Y(-40) + '" r="' + n1(10 * u) +
    '" fill="#57b86e" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="' + X(-11) + '" cy="' + Y(-34) + '" r="' + n1(3.6 * u) + '" fill="#ff5d8f"/>' +
    '<circle cx="' + X(10) + '" cy="' + Y(-36) + '" r="' + n1(3.6 * u) + '" fill="#ffd93b"/>' +
    '<circle cx="' + X(0) + '" cy="' + Y(-43) + '" r="' + n1(3.6 * u) + '" fill="#ff8fab"/>';
  if (id === "casita-pajaro") return sh +
    '<path d="M' + X(0) + ' ' + Y(0) + ' V' + Y(-34) + '" stroke="#8a5a2b" ' +
    'stroke-width="6" stroke-linecap="round"/>' +
    '<rect x="' + X(-16) + '" y="' + Y(-64) + '" width="' + n1(32 * u) +
    '" height="' + n1(31 * u) + '" rx="6" fill="#5db2f0" stroke="' + INK + '" stroke-width="3.2"/>' +
    '<polygon points="' + X(-21) + ',' + Y(-63) + ' ' + X(0) + ',' + Y(-80) +
    ' ' + X(21) + ',' + Y(-63) + '" fill="#e63946" stroke="' + INK +
    '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<circle cx="' + X(0) + '" cy="' + Y(-52) + '" r="' + n1(7.5 * u) +
    '" fill="#173f5f" stroke="#ffffff" stroke-width="3"/>' +
    '<path d="M' + X(-7) + ' ' + Y(-40) + ' H' + X(7) + '" stroke="#6e4a22" ' +
    'stroke-width="4.4" stroke-linecap="round"/>';
  if (id === "sombrilla-jardin") return sh +
    '<path d="M' + X(0) + ' ' + Y(0) + ' L' + X(5) + ' ' + Y(-44) +
    '" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M' + X(-30) + ' ' + Y(-42) + ' A' + n1(31 * u) + ' ' + n1(24 * u) +
    ' 0 0 1 ' + X(32) + ' ' + Y(-42) + ' Q' + X(21) + ' ' + Y(-50) + ' ' + X(11) +
    ' ' + Y(-42) + ' Q' + X(0) + ' ' + Y(-50) + ' ' + X(-10) + ' ' + Y(-42) +
    ' Q' + X(-20) + ' ' + Y(-50) + ' ' + X(-30) + ' ' + Y(-42) +
    ' Z" fill="#ff7aa2" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<path d="M' + X(1) + ' ' + Y(-66) + ' L' + X(11) + ' ' + Y(-42) + ' M' + X(1) +
    ' ' + Y(-66) + ' L' + X(-10) + ' ' + Y(-42) +
    '" stroke="#ffffff" stroke-width="3.4"/>' +
    '<circle cx="' + X(1) + '" cy="' + Y(-68) + '" r="' + n1(3.6 * u) + '" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>';
  if (id === "espantapajaros-jardin") return sh +
    '<path d="M' + X(0) + ' ' + Y(0) + ' V' + Y(-58) + ' M' + X(-24) + ' ' + Y(-46) +
    ' H' + X(24) + '" stroke="#8a5a2b" stroke-width="5.5" stroke-linecap="round"/>' +
    '<path d="M' + X(-24) + ' ' + Y(-46) + ' l-6 8 M' + X(24) + ' ' + Y(-46) +
    ' l6 8 M' + X(-8) + ' ' + Y(-24) + ' l-4 12 M' + X(8) + ' ' + Y(-24) +
    ' l4 12" stroke="#f2c14e" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M' + X(-13) + ' ' + Y(-52) + ' H' + X(13) + ' L' + X(10) + ' ' + Y(-22) +
    ' H' + X(-10) + ' Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + X(-12) + ' ' + Y(-42) + ' H' + X(12) + ' M' + X(-11) + ' ' + Y(-32) +
    ' H' + X(11) + '" stroke="#ffffff" stroke-width="3.4"/>' +
    '<circle cx="' + X(0) + '" cy="' + Y(-62) + '" r="' + n1(10 * u) +
    '" fill="#ffe3b3" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="' + X(-3.4) + '" cy="' + Y(-63) + '" r="' + n1(1.5 * u) + '" fill="' + INK + '"/>' +
    '<circle cx="' + X(3.4) + '" cy="' + Y(-63) + '" r="' + n1(1.5 * u) + '" fill="' + INK + '"/>' +
    '<path d="M' + X(-4) + ' ' + Y(-57) + ' Q' + X(0) + ' ' + Y(-54) + ' ' + X(4) + ' ' + Y(-57) +
    '" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>' +
    '<ellipse cx="' + X(0) + '" cy="' + Y(-70) + '" rx="' + n1(16 * u) + '" ry="' + n1(4.4 * u) +
    '" fill="#f2c14e" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M' + X(-9) + ' ' + Y(-70) + ' Q' + X(0) + ' ' + Y(-82) + ' ' + X(9) + ' ' + Y(-70) +
    ' Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>';
  if (id === "mesa-picnic") return sh +
    '<path d="M' + X(-20) + ' ' + Y(0) + ' L' + X(-12) + ' ' + Y(-24) + ' M' + X(20) + ' ' +
    Y(0) + ' L' + X(12) + ' ' + Y(-24) + ' M' + X(-26) + ' ' + Y(-12) + ' H' + X(26) +
    '" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/>' +
    '<rect x="' + X(-30) + '" y="' + Y(-16) + '" width="' + n1(60 * u) + '" height="' +
    n1(5.5 * u) + '" rx="2.6" fill="#a06a35" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<polygon points="' + X(-32) + ',' + Y(-24) + ' ' + X(-26) + ',' + Y(-34) + ' ' +
    X(26) + ',' + Y(-34) + ' ' + X(32) + ',' + Y(-24) + '" fill="#e63946" stroke="' + INK +
    '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + X(-18) + ' ' + Y(-33) + ' L' + X(-14) + ' ' + Y(-25) + ' M' + X(0) + ' ' +
    Y(-34) + ' V' + Y(-24) + ' M' + X(18) + ' ' + Y(-33) + ' L' + X(14) + ' ' + Y(-25) +
    '" stroke="#ffffff" stroke-width="4"/>' +
    '<circle cx="' + X(-10) + '" cy="' + Y(-38) + '" r="' + n1(4.6 * u) +
    '" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>' +
    '<rect x="' + X(4) + '" y="' + Y(-43) + '" width="' + n1(9 * u) + '" height="' +
    n1(9 * u) + '" rx="2" fill="#5db2f0" stroke="' + INK + '" stroke-width="2.4"/>';
  if (id === "columpio-jardin") return sh +
    '<path d="M' + X(-26) + ' ' + Y(0) + ' L' + X(-14) + ' ' + Y(-62) + ' M' + X(26) + ' ' +
    Y(0) + ' L' + X(14) + ' ' + Y(-62) + ' M' + X(-20) + ' ' + Y(-62) + ' H' + X(20) +
    '" stroke="#2e8b57" stroke-width="5.5" stroke-linecap="round"/>' +
    '<path d="M' + X(-11) + ' ' + Y(-62) + ' L' + X(-13) + ' ' + Y(-24) + ' M' + X(11) + ' ' +
    Y(-62) + ' L' + X(13) + ' ' + Y(-24) + '" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<rect x="' + X(-17) + '" y="' + Y(-26) + '" width="' + n1(34 * u) + '" height="' +
    n1(6 * u) + '" rx="3" fill="#f2c14e" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="' + X(-20) + '" cy="' + Y(-64) + '" r="' + n1(4 * u) + '" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.2"/>' +
    '<circle cx="' + X(20) + '" cy="' + Y(-64) + '" r="' + n1(4 * u) + '" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.2"/>';
  if (id === "arbolito-jardin") return sh +
    '<path d="M' + X(-4) + ' ' + Y(0) + ' Q' + X(-2) + ' ' + Y(-24) + ' ' + X(-10) + ' ' + Y(-36) +
    ' M' + X(4) + ' ' + Y(0) + ' Q' + X(3) + ' ' + Y(-24) + ' ' + X(11) + ' ' + Y(-38) +
    ' M' + X(0) + ' ' + Y(0) + ' V' + Y(-34) + '" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round" fill="none"/>' +
    '<circle cx="' + X(-16) + '" cy="' + Y(-46) + '" r="' + n1(16 * u) + '" fill="#35a065" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="' + X(16) + '" cy="' + Y(-48) + '" r="' + n1(16 * u) + '" fill="#3cb371" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="' + X(0) + '" cy="' + Y(-62) + '" r="' + n1(18 * u) + '" fill="#57b86e" stroke="' + INK + '" stroke-width="3"/>' +
    [[-14,-50],[8,-66],[18,-42],[-4,-44],[2,-56]].map(function (q) {
      return '<circle cx="' + X(q[0]) + '" cy="' + Y(q[1]) + '" r="' + n1(3.8 * u) +
        '" fill="#e63946" stroke="' + INK + '" stroke-width="2.2"/>';
    }).join("");
  if (id === "carretilla-jardin") return sh +
    '<circle cx="' + X(-16) + '" cy="' + Y(-6) + '" r="' + n1(7 * u) +
    '" fill="#274b63" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="' + X(-16) + '" cy="' + Y(-6) + '" r="' + n1(2.6 * u) + '" fill="#ffd93b"/>' +
    '<path d="M' + X(14) + ' ' + Y(-14) + ' L' + X(28) + ' ' + Y(0) + ' M' + X(20) + ' ' +
    Y(-20) + ' L' + X(34) + ' ' + Y(-26) + '" stroke="#8a5a2b" stroke-width="4.6" stroke-linecap="round"/>' +
    '<path d="M' + X(-28) + ' ' + Y(-30) + ' H' + X(24) + ' L' + X(15) + ' ' + Y(-12) +
    ' H' + X(-18) + ' Z" fill="#57b86e" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<circle cx="' + X(-16) + '" cy="' + Y(-36) + '" r="' + n1(8 * u) + '" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="' + X(0) + '" cy="' + Y(-41) + '" r="' + n1(9 * u) + '" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="' + X(15) + '" cy="' + Y(-35) + '" r="' + n1(7.5 * u) + '" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.6"/>';
  if (id === "hamaca-jardin") return sh +
    '<path d="M' + X(-28) + ' ' + Y(0) + ' V' + Y(-52) + ' M' + X(28) + ' ' + Y(0) +
    ' V' + Y(-52) + '" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="' + X(-28) + '" cy="' + Y(-56) + '" r="' + n1(10 * u) + '" fill="#35a065" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<circle cx="' + X(28) + '" cy="' + Y(-56) + '" r="' + n1(10 * u) + '" fill="#57b86e" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M' + X(-28) + ' ' + Y(-44) + ' Q' + X(0) + ' ' + Y(-14) + ' ' + X(28) + ' ' + Y(-44) +
    ' L' + X(24) + ' ' + Y(-36) + ' Q' + X(0) + ' ' + Y(-10) + ' ' + X(-24) + ' ' + Y(-36) +
    ' Z" fill="#ff7aa2" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<path d="M' + X(-16) + ' ' + Y(-34) + ' Q' + X(0) + ' ' + Y(-18) + ' ' + X(16) + ' ' + Y(-34) +
    '" fill="none" stroke="#ffffff" stroke-width="4"/>' +
    '<rect x="' + X(-18) + '" y="' + Y(-42) + '" width="' + n1(13 * u) + '" height="' +
    n1(8 * u) + '" rx="3.4" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6" transform="rotate(-14 ' +
    X(-11) + ' ' + Y(-38) + ')"/>';
  return sh;
}
var GARDEN_ITEMS = [
  { id: "fuente-jardin", price: 160, name: "Fuente de jardín",
    blurb: "Agua que canta detrás del nido", x: 92, y: 322, s: 56 },
  { id: "banco-jardin", price: 70, name: "Banco de jardín",
    blurb: "Para sentarse al sol", x: 548, y: 326, s: 58 },
  { id: "farol-jardin", price: 55, name: "Farol de jardín",
    blurb: "Lucecita para las noches", x: 172, y: 306, s: 52 },
  { id: "macetero-jardin", price: 45, name: "Macetero de flores",
    blurb: "Flores de colores todo el año", x: 472, y: 310, s: 52 },
  { id: "casita-pajaro", price: 85, name: "Casita de pájaro",
    blurb: "Vecinos con alas, bienvenidos", x: 566, y: 262, s: 54 },
  { id: "sombrilla-jardin", price: 95, name: "Sombrilla de jardín",
    blurb: "Sombra fresquita junto a los bancales", x: 78, y: 268, s: 56 },
  { id: "espantapajaros-jardin", price: 65, name: "Espantapájaros",
    blurb: "Cuida tus bancales con una sonrisa", x: 320, y: 300, s: 54 },
  { id: "mesa-picnic", price: 90, name: "Mesa de picnic",
    blurb: "Merienda al aire libre, mantel de cuadros", x: 500, y: 330, s: 56 },
  { id: "columpio-jardin", price: 110, name: "Columpio",
    blurb: "A mecerse mirando las flores", x: 130, y: 330, s: 56 },
  { id: "arbolito-jardin", price: 120, name: "Arbolito de manzanas",
    blurb: "Manzanitas rojas todo el año", x: 60, y: 290, s: 56 },
  { id: "carretilla-jardin", price: 50, name: "Carretilla de flores",
    blurb: "Flores recién cogidas, listas para lucir", x: 400, y: 312, s: 54 },
  { id: "hamaca-jardin", price: 105, name: "Hamaca",
    blurb: "Siesta entre dos arbolitos", x: 565, y: 292, s: 56 }
];
function gardenItem(id) {
  for (var i = 0; i < GARDEN_ITEMS.length; i++)
    if (GARDEN_ITEMS[i].id === id) return GARDEN_ITEMS[i];
  return null;
}
var gardenState = (function () {
  var raw = store.get("garden", null);
  var plots = [null, null, null];
  if (raw && Array.isArray(raw.plots)) {
    raw.plots.slice(0, 3).forEach(function (pl, i) {
      if (pl && typeof pl.plantedAt === "number" && isFinite(pl.plantedAt))
        plots[i] = { plantedAt: pl.plantedAt,
          wateredAt: typeof pl.wateredAt === "number" && isFinite(pl.wateredAt)
            ? pl.wateredAt : 0 };
    });
  }
  function cleanIds(list) {
    var out = [];
    if (Array.isArray(list)) list.forEach(function (id) {
      if (gardenItem(id) && out.indexOf(id) < 0) out.push(id);
    });
    return out;
  }
  var owned = cleanIds(raw && raw.owned);
  var placed = cleanIds(raw && raw.placed).filter(function (id) {
    return owned.indexOf(id) >= 0;
  });
  /* Posición libre de cada objeto en la sala del jardín;
     las partidas de antes usan su sitio de siempre */
  var pos = {};
  if (raw && raw.pos && typeof raw.pos === "object")
    Object.keys(raw.pos).forEach(function (id) {
      var q = raw.pos[id];
      if (gardenItem(id) && q && typeof q.u === "number" && isFinite(q.u) &&
          typeof q.v === "number" && isFinite(q.v))
        pos[id] = { u: clamp(q.u, 0.06, 0.94), v: clamp(q.v, 0.34, 0.96) };
    });
  return { plots: plots, owned: owned, placed: placed, pos: pos };
})();
function gardenPosOf(id, data) {
  var pos = data && data.pos ? data.pos[id] : null;
  if (pos) return pos;
  return GARDEN_ITEM_DEFAULT_POS[id] || { u: 0.5, v: 0.7 };
}
/* El jardín que se pinta: el tuyo o el del anfitrión de visita */
function currentGardenData() {
  if (!nestHostId)
    return { placed: gardenState.placed, pos: gardenState.pos,
      plots: gardenState.plots };
  var data = hostNestData(actors[nestHostId]);
  return (data && data.garden) || { placed: [], pos: {}, plots: [null, null, null] };
}

function saveGarden() {
  store.set("garden", gardenState);
  /* Quien esté de visita en tu nido o tu jardín lo ve al momento */
  if (typeof entered !== "undefined" && entered &&
      typeof netSendPresence === "function") netSendPresence();
}
/* Etapas: 0 vacio, 1 semilla, 2 brote, 3 mazorca lista.
   Sin regar no crece; regado, brote al minuto y mazorca a los 3. */
function gardenStage(pl, now) {
  if (!pl) return 0;
  if (!pl.wateredAt) return 1;
  var age = now - pl.wateredAt;
  if (age >= 180000) return 3;
  if (age >= 60000) return 2;
  return 1;
}
/* Catálogo del jardín, como el de dentro: revista con portada
   y páginas, solo para comprar objetos exclusivos de jardín.
   Lo tuyo se coloca y se guarda desde tu inventario de jardín. */
function gardenMessage(text, warn) {
  var m = $("#gardenMsg");
  m.textContent = text;
  m.className = "panel-msg mag-msg show" + (warn ? " warn" : "");
}
function gardenInventoryMessage(text, warn) {
  var m = $("#gardenInventoryMsg");
  m.textContent = text;
  m.className = "panel-msg show" + (warn ? " warn" : "");
}
function gardenCard(item, mode, targetGrid) {
  var owned = gardenState.owned.indexOf(item.id) >= 0;
  var placed = gardenState.placed.indexOf(item.id) >= 0;
  var afford = maizTotal >= item.price;
  var card = document.createElement("div");
  card.className = "shop-item" + (placed ? " equipped" : "");
  var label, labelHTML = null, cls;
  if (mode === "inventory") {
    if (placed) { label = "Colocado ✓ · Guardar"; cls = "buy-btn equipped"; }
    else { label = "Colocar en mi jardín"; cls = "buy-btn owned"; }
  } else if (afford) {
    label = "Comprar · " + item.price + " maíces";
    labelHTML = "Comprar · " + maizAmountHTML(item.price); cls = "buy-btn";
  } else {
    label = "Te faltan " + (item.price - maizTotal) + " maíces";
    labelHTML = "Te faltan " + maizAmountHTML(item.price - maizTotal);
    cls = "buy-btn cant";
  }
  card.innerHTML =
    '<div class="thumb garden-thumb" aria-hidden="true">' +
      volumeSVG('<svg viewBox="0 0 120 96" aria-hidden="true">' +
        gardenItemSVG(item.id, 60, 88, 62) + "</svg>", 0.85) + "</div>" +
    '<div class="iname"></div><div class="iblurb"></div>' +
    '<div class="iprice">' + (mode === "inventory" ? "Tuyo ✓" : maizAmountHTML(item.price)) + "</div>" +
    '<span class="garden-tag">🌻 Solo jardín</span>' +
    '<button type="button" class="' + cls + '"></button>';
  card.querySelector(".iname").textContent = item.name;
  card.querySelector(".iblurb").textContent = item.blurb;
  var btn = card.querySelector(".buy-btn");
  btn.innerHTML = labelHTML || label;
  btn.setAttribute("aria-label", label + ": " + item.name);
  btn.addEventListener("click", function () { gardenItemAction(item, card, mode); });
  targetGrid.appendChild(card);
}
function renderGardenCatalog() {
  $("#gardenMaiz").textContent = maizTotal;
  $("#gardenCoverArt").innerHTML =
    '<span class="mag-sticker">¡A decorar!</span>' +
    '<div class="mag-garden small"><svg viewBox="0 0 120 96" aria-hidden="true">' +
      gardenItemSVG("macetero-jardin", 60, 88, 62) + "</svg></div>" +
    '<div class="mag-garden"><svg viewBox="0 0 120 96" aria-hidden="true">' +
      gardenItemSVG("fuente-jardin", 60, 88, 62) + "</svg></div>" +
    '<div class="mag-garden small"><svg viewBox="0 0 120 96" aria-hidden="true">' +
      gardenItemSVG("columpio-jardin", 60, 88, 62) + "</svg></div>";
  var grid = $("#gardenGrid");
  grid.innerHTML = "";
  var buy = GARDEN_ITEMS.filter(function (i) {
    return gardenState.owned.indexOf(i.id) < 0;
  });
  var head = document.createElement("div");
  head.className = "shop-section";
  head.innerHTML = buy.length
    ? "🌻 Objetos solo de jardín<small>Para decorar aquí fuera. Dentro del nido no se pueden poner.</small>"
    : "🌻 Catálogo del jardín<small>Ya tienes todos los objetos de jardín.</small>";
  grid.appendChild(head);
  if (buy.length) buy.forEach(function (item) { gardenCard(item, "buy", grid); });
  else {
    var filler = document.createElement("div");
    filler.className = "mag-filler";
    filler.innerHTML = '<span class="mag-filler-emo" aria-hidden="true">🎉</span>' +
      "¡Colección completa!" +
      "<small>Coloca y guarda tus objetos desde tu 📦 Inventario, con su botón al decorar.</small>";
    grid.appendChild(filler);
  }
  buildMagazine("garden", "gardenGrid", "gardenCover", "🌻", "Tu jardín, a tu manera");
}
function gardenItemAction(item, card, mode) {
  if (mode === "inventory") {
    if (gardenState.placed.indexOf(item.id) >= 0) {
      gardenState.placed = gardenState.placed.filter(function (id) {
        return id !== item.id;
      });
      if (gardenSel === item.id) gardenSel = "";
      saveGarden();
      if (me.zone === "jardin" && roomGeom) buildFurniture("jardin");
      renderGardenInventory();
      updateGardenDecorateBar();
      gardenInventoryMessage("📦 " + item.name + " guardado en tu inventario de jardín. Puedes volver a colocarlo cuando quieras.");
      sfx("pop");
      return;
    }
    gardenState.placed.push(item.id);
    if (!gardenState.pos[item.id])
      gardenState.pos[item.id] = gardenPosOf(item.id, gardenState);
    saveGarden();
    if (me.zone === "jardin" && roomGeom) buildFurniture("jardin");
    renderGardenInventory();
    gardenInventoryMessage("🌻 " + item.name + " colocado. Cierra el inventario y arrástralo donde quieras.");
    sfx("sparkle");
    stampEvent("nest");
    return;
  }
  /* Catálogo: solo comprar. Lo comprado queda en tu inventario. */
  if (gardenState.owned.indexOf(item.id) >= 0) {
    gardenMessage("📦 " + item.name + " ya es tuyo: colócalo desde tu 📦 Inventario, con su botón al decorar.");
    return;
  }
  if (maizTotal < item.price) {
    gardenMessage("Te faltan " + maizAmount(item.price - maizTotal) +
      " para " + item.name + ". Gana maíces pescando 🎣, en la carrera 🏁 o cosechando 🌽.", true);
    if (card && animationsOn) {
      card.classList.remove("denied");
      void card.offsetWidth;
      card.classList.add("denied");
    }
    sfx("denied");
    return;
  }
  maizTotal -= item.price;
  gardenState.owned.push(item.id);
  saveMaiz(); updateCounters(); saveGarden();
  renderGardenCatalog();
  gardenMessage("🎉 ¡" + item.name + " es tuyo! Queda guardado en tu 📦 Inventario de jardín: cierra el catálogo y ábrelo con su botón al decorar para colocarlo.");
  sfx("buy");
  stampEvent("nest");
}
function openGardenCatalog() {
  magState.garden = 0;
  renderGardenCatalog();
  $("#gardenMsg").className = "panel-msg mag-msg";
  $("#garden").classList.add("show");
  resetModalScroll("#garden");
  $("#closeGarden").focus();
}
function closeGardenCatalog() {
  $("#garden").classList.remove("show");
  if (gardenDecorate) $("#gardenCatalogBtn2").focus();
  else if (me.zone === "jardin") $("#gardenDecorateBtn").focus();
  else $("#gardenBtn").focus();
}
/* 📦 Inventario de jardín: sección aparte del catálogo, como
   dentro. Aquí se colocan y se guardan tus objetos de fuera. */
function renderGardenInventory() {
  var grid = $("#gardenInventoryGrid");
  grid.innerHTML = "";
  var ownedItems = GARDEN_ITEMS.filter(function (i) {
    return gardenState.owned.indexOf(i.id) >= 0;
  });
  if (!ownedItems.length) {
    var empty = document.createElement("div");
    empty.className = "mag-filler";
    empty.innerHTML = '<span class="mag-filler-emo" aria-hidden="true">📦</span>' +
      "Aún no tienes objetos de jardín" +
      "<small>Compra el primero en el 🌻 Catálogo al decorar y aparecerá aquí, listo para colocar.</small>";
    grid.appendChild(empty);
    return;
  }
  ownedItems.forEach(function (item) { gardenCard(item, "inventory", grid); });
}
function openGardenInventory() {
  renderGardenInventory();
  $("#gardenInventoryMsg").className = "panel-msg";
  $("#gardenInventory").classList.add("show");
  resetModalScroll("#gardenInventory");
  $("#closeGardenInventory").focus();
}
function closeGardenInventory() {
  $("#gardenInventory").classList.remove("show");
  if (gardenDecorate) $("#gardenInventoryBtn").focus();
  else if (me.zone === "jardin") $("#gardenDecorateBtn").focus();
}
/* Regar se ve: una regadera aparece sobre el bancal, se
   inclina y el agua cae con salpicaduras sobre la tierra,
   que se oscurece mojada. Sin animaciones, no sale. */
function wateringFX(i) {
  if (!roomGeom || me.zone !== "jardin" || !animationsOn || reducedMotion()) return;
  var uv = GARDEN_PLOT_UV[i];
  var p = roomPoint(uv.u, uv.v);
  var pw = roomGeom.chickW * 2.1 * (0.72 + 0.46 * uv.v);
  p.x = clampFloorX(p.x, uv.v, pw);
  /* La regadera riega donde esté el bancal tras el editor */
  var plotRot = 0;
  if (typeof sceneInteractEntry === "function") {
    var plotInfo = sceneInteractMatrix(
      sceneInteractEntry("plotBtn" + i, "jardin"));
    if (plotInfo.hidden) return;
    var qp = sceneMatPoint(plotInfo.m, p.x, p.y);
    p.x = qp.x; p.y = qp.y; pw *= plotInfo.scale;
    var plotT = sceneTransformFor("jardin", "garden-plot:" + i);
    if (plotT) plotRot = plotT.rot || 0;
  }
  var drops = "";
  for (var d = 0; d < 16; d++) {
    var dx = 58 + (d % 4) * 13 + rand(-4, 4);
    drops += '<circle class="water-drop" cx="' + dx + '" cy="' + (86 + Math.floor(d / 4) * 7) +
      '" r="' + (3.4 + (d % 3)) + '" fill="#5db2f0" stroke="#2b84d8" stroke-width="1.6"/>';
  }
  var fx = document.createElement("div");
  fx.className = "water-fx";
  fx.setAttribute("aria-hidden", "true");
  fx.style.width = (pw * 1.25) + "px";
  fx.style.left = p.x + "px";
  fx.style.top = (p.y + 4) + "px";
  fx.style.transform = "translate(-50%,-100%) rotate(" +
    plotRot + "deg)";
  fx.style.zIndex = String(30 + Math.round(isoDepth(uv.u, uv.v) * 100));
  fx.innerHTML = '<svg viewBox="0 0 220 190" aria-hidden="true">' +
    '<ellipse class="water-soil" cx="92" cy="176" rx="66" ry="11" fill="rgba(62,38,14,.55)"/>' +
    drops +
    '<ellipse class="water-splash" cx="70" cy="172" rx="17" ry="4.6" fill="none" stroke="#8fd8f2" stroke-width="3.4"/>' +
    '<ellipse class="water-splash" cx="108" cy="178" rx="21" ry="5.2" fill="none" stroke="#bdeffd" stroke-width="3.4"/>' +
    '<g class="water-can">' +
      '<path d="M150 34 Q188 18 196 52 Q200 78 176 88" fill="none" stroke="#2e8b57" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M118 62 L66 92 L76 106 L124 84 Z" fill="#3cb371" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<ellipse cx="68" cy="100" rx="13" ry="8" transform="rotate(32 68 100)" fill="#57b86e" stroke="' + INK + '" stroke-width="3.6"/>' +
      '<path d="M112 38 Q112 24 130 24 H158 Q176 24 176 42 V86 Q176 104 158 104 H130 Q112 104 112 86 Z" fill="#57b86e" stroke="' + INK + '" stroke-width="4.4" stroke-linejoin="round"/>' +
      '<path d="M112 58 H176 M112 80 H176" stroke="#2e8b57" stroke-width="5"/>' +
      '<ellipse cx="144" cy="24" rx="17" ry="6" fill="#2e8b57" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<circle cx="144" cy="68" r="11" fill="#ffffff" opacity=".9"/>' +
      '<text x="144" y="75" text-anchor="middle" font-size="15">🌱</text>' +
    "</g></svg>";
  particlesEl.appendChild(fx);
  var can = fx.querySelector(".water-can");
  if (can && can.animate)
    can.animate([
      { transform: "rotate(14deg) translate(16px,-14px)", opacity: 0 },
      { transform: "rotate(2deg) translate(0,0)", opacity: 1, offset: 0.22 },
      { transform: "rotate(-19deg) translate(-7px,7px)", opacity: 1, offset: 0.45 },
      { transform: "rotate(-23deg) translate(-9px,9px)", opacity: 1, offset: 0.78 },
      { transform: "rotate(8deg) translate(12px,-12px)", opacity: 0 }
    ], { duration: 1750, easing: "ease-in-out" });
  fx.querySelectorAll(".water-drop").forEach(function (drop, di) {
    if (!drop.animate) return;
    drop.animate([
      { transform: "translate(0,0) scale(.55)", opacity: 0 },
      { transform: "translate(-6px,26px) scale(1)", opacity: 1, offset: 0.35 },
      { transform: "translate(-11px,66px) scale(.8)", opacity: 0.95, offset: 0.82 },
      { transform: "translate(-12px,78px) scale(.4)", opacity: 0 }
    ], { duration: 620, delay: 430 + di * 52, easing: "ease-in" });
  });
  fx.querySelectorAll(".water-splash").forEach(function (sp, si) {
    if (!sp.animate) return;
    sp.animate([
      { transform: "scale(.45)", opacity: 0 },
      { transform: "scale(1)", opacity: 0.95, offset: 0.45 },
      { transform: "scale(1.55)", opacity: 0 }
    ], { duration: 760, delay: 820 + si * 260, easing: "ease-out" });
  });
  var soil = fx.querySelector(".water-soil");
  if (soil && soil.animate)
    soil.animate([{ opacity: 0 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }],
      { duration: 1750, easing: "ease-in-out" });
  setTimeout(function () { fx.remove(); }, 1850);
}
/* Cultivar a un clic, sin paseos ni paneles: tocas el bancal
   y pasa lo que toca — plantar, regar (con su animación) o
   cosechar. El distintivo del bancal anuncia cada paso. */
function gardenTap(i) {
  if (gardenDecorate) return; /* decorando, los bancales no se tocan */
  /* Bancal eliminado en el editor: no se planta ni se riega */
  if (typeof sceneInteractHidden === "function" &&
      sceneInteractHidden("plotBtn" + i)) return;
  if (nestHostId) {
    var host = actors[nestHostId];
    queueToast("home", "🌱 Jardín de " + ((host && host.name) || "un pollito"),
      "Los bancales son suyos: tú pasea y mira qué bonito lo tiene.", null);
    return;
  }
  var pl = gardenState.plots[i], now = Date.now();
  var stage = gardenStage(pl, now);
  if (stage === 0) {
    gardenState.plots[i] = { plantedAt: now, wateredAt: 0 };
    saveGarden(); sfx("pop");
    if (me.zone === "jardin" && roomGeom) {
      buildFurniture("jardin");
      var uv0 = GARDEN_PLOT_UV[i], pp0 = roomPoint(uv0.u, uv0.v);
      /* Las hojitas brotan donde esté el bancal tras el editor */
      if (typeof sceneInteractEntry === "function") {
        var plantInfo = sceneInteractMatrix(
          sceneInteractEntry("plotBtn" + i, "jardin"));
        var pq = sceneMatPoint(plantInfo.m, pp0.x,
          pp0.y - roomGeom.chickW * 0.35);
        pp0.x = pq.x; pp0.y = pq.y + roomGeom.chickW * 0.35;
      }
      spawnParticlesAt(pp0.x, pp0.y - roomGeom.chickW * 0.35, "🌱", 4);
    }
    showBubble(me, "🌱 ¡Plantado! Tócalo otra vez para regar 💧", 2600);
  } else if (stage === 1 && !pl.wateredAt) {
    pl.wateredAt = now; saveGarden(); sfx("splash");
    if (me.zone === "jardin" && roomGeom) buildFurniture("jardin");
    wateringFX(i);
    showBubble(me, "💧 ¡A regar! En unos minutos, tu mazorca 🌽", 2600);
  } else if (stage === 3) {
    gardenState.plots[i] = null; saveGarden();
    if (me.zone === "jardin" && roomGeom) buildFurniture("jardin");
    awardMaiz(12, false, $("#plotBtn" + i));
    sfx("coin");
    showBubble(me, "🌽 ¡Cosecha hecha! +12 maíces", 2600);
    spawnParticles(me, "🌽", 4);
  } else {
    var leftMs = (stage === 1 ? 60000 : 180000) - (now - pl.wateredAt);
    showBubble(me, stage === 1
      ? "🌿 Brotará en " + Math.max(1, Math.ceil(leftMs / 1000)) + " s"
      : "🌿 Creciendo… mazorca en " + Math.max(1, Math.ceil(leftMs / 60000)) + " min", 2200);
  }
}
/* Decorar el jardín como dentro: barra con catálogo,
   inventario, guardar y listo; tocar un objeto lo elige y
   arrastrarlo lo mueve, tocar el césped lo pone ahí. */
function updateGardenDecorateBar() {
  var hint = $("#gardenDecorateHint");
  if (!hint) return;
  var item = gardenSel ? gardenItem(gardenSel) : null;
  hint.textContent = item
    ? "🌻 " + item.name + ": arrástralo o toca el césped donde quieres ponerlo"
    : "Toca un objeto para moverlo, o abre el catálogo o tu inventario";
  $("#gardenStoreBtn").disabled = !item;
}
function setGardenDecorate(on) {
  gardenDecorate = !!on && me.zone === "jardin" && !nestHostId;
  document.body.classList.toggle("garden-decorating", gardenDecorate);
  $("#gardenDecorateBar").classList.toggle("show", gardenDecorate);
  $("#gardenDecorateBtn").style.display =
    me.zone === "jardin" && !nestHostId && !gardenDecorate ? "" : "none";
  $("#gardenBackBtn").style.display =
    me.zone === "jardin" && !gardenDecorate ? "" : "none";
  if (!gardenDecorate) { gardenSel = ""; gardenDrag = null; }
  updateGardenDecorateBar();
  if (me.zone === "jardin" && roomGeom) buildFurniture("jardin");
}
function moveGardenItem(id, u, v) {
  gardenState.pos[id] = { u: clamp(u, 0.06, 0.94), v: clamp(v, 0.34, 0.96) };
  saveGarden();
  if (me.zone === "jardin" && roomGeom) buildFurniture("jardin");
  updateGardenDecorateBar();
}
/* Salir al jardín es inmediato: botón y ya estás fuera, sin
   caminar hasta ninguna puerta. Volver dentro, igual. */
function enterGardenNow() {
  if (me.zone === "jardin") return;
  if (decorateMode || (typeof snowballMode !== "undefined" && snowballMode)) return;
  if (carouselRide.active) stopCarouselRide(false);
  standUp();
  me.drinkTarget = null;
  edgeExit = null; pathExit = null; doorWalk = null;
  setZone("jardin", true);
  me.x = 58; me.y = 72; me.tx = 58; me.ty = 82;
  var rovJ = typeof sceneRespawnFor === "function"
    ? sceneRespawnFor("nido", "jardin") : null;
  if (rovJ) { me.x = rovJ.x; me.y = rovJ.y; me.tx = rovJ.x; me.ty = rovJ.y + 10; }
  me.dir = "front"; me.facing = 1;
  clampToZone(me);
  sfx("pop");
  netSendPresence();
}
function backInsideNest() {
  setGardenDecorate(false);
  edgeExit = null; pathExit = null; doorWalk = null;
  setZone("nido", true);
  me.x = 58; me.y = 68; me.tx = 50; me.ty = 82;
  var rovN = typeof sceneRespawnFor === "function"
    ? sceneRespawnFor("jardin", "nido") : null;
  if (rovN) { me.tx = rovN.x + (me.tx - me.x); me.ty = rovN.y + (me.ty - me.y); me.x = rovN.x; me.y = rovN.y; }
  me.dir = "front"; me.facing = -1;
  clampToZone(me);
  sfx("pop");
  netSendPresence();
}
$("#gardenBtn").addEventListener("click", enterGardenNow);
$("#gardenBackBtn").addEventListener("click", backInsideNest);
$("#gardenDoorBtn").addEventListener("click", backInsideNest);
$("#gardenDecorateBtn").addEventListener("click", function () {
  setGardenDecorate(true);
});
$("#gardenDoneBtn").addEventListener("click", function () {
  setGardenDecorate(false);
  $("#gardenDecorateBtn").focus();
});
$("#gardenCatalogBtn2").addEventListener("click", openGardenCatalog);
$("#gardenInventoryBtn").addEventListener("click", openGardenInventory);
$("#gardenStoreBtn").addEventListener("click", function () {
  if (!gardenSel) return;
  var item = gardenItem(gardenSel);
  gardenState.placed = gardenState.placed.filter(function (id) {
    return id !== gardenSel;
  });
  gardenSel = "";
  saveGarden();
  if (me.zone === "jardin" && roomGeom) buildFurniture("jardin");
  updateGardenDecorateBar();
  sfx("pop");
  if (item) showBubble(me, "📦 " + item.name + " guardado en tu inventario de jardín", 2200);
});
[0, 1, 2].forEach(function (i) {
  $("#plotBtn" + i).addEventListener("click", function () { gardenTap(i); });
});
$("#closeGarden").addEventListener("click", closeGardenCatalog);
$("#garden").addEventListener("click", function (e) { if (e.target === this) closeGardenCatalog(); });
$("#closeGardenInventory").addEventListener("click", closeGardenInventory);
$("#gardenInventory").addEventListener("click", function (e) { if (e.target === this) closeGardenInventory(); });
setInterval(function () {
  /* Los bancales crecen también en la sala (sin interrumpir
     un arrastre ni la animación de regar, que vive aparte) */
  if (entered && me.zone === "jardin" && roomGeom && !gardenDrag)
    buildFurniture("jardin");
}, 5000);


function renderMemories() {
  var list = $("#memoriesList");
  list.innerHTML = "";
  /* Solo el propietario del nido puede eliminar recuerdos:
     en un nido de visita ni se enseña el botón */
  var isOwner = me.zone === "nido" && !nestHostId;
  var items = [];
  memoriesState.forEach(function (m) {
    items.push({ icon: m.place ? "📸 Foto en " + m.place : "📸 Foto de grupo",
      text: m.text, at: m.at, kind: "photo", ref: m,
      place: m.place || "", zone: m.zone || "plaza",
      chicks: m.chicks && m.chicks.length ? m.chicks
        : [{ name: me.name, color: me.color, accs: normalizeAccs(me.accs || me.acc) }] });
  });
  items.sort(function (a, b) { return b.at - a.at; });
  if (!items.length) {
    var empty = document.createElement("div");
    empty.className = "memory-item";
    empty.innerHTML = "<b>🖼️ Tu pared está esperando</b>" +
      "<span>Haz una foto donde estés (Social → 📸) y quedará colgada aquí, con el lugar indicado.</span>";
    list.appendChild(empty);
    return;
  }
  items.forEach(function (it) {
    var card = document.createElement("div");
    card.className = "memory-item";
    if (it.chicks && it.chicks.length) {
      /* La foto de verdad: la Plaza nevada y los pollitos
         que estaban, dibujados con su color y su ropa */
      var photo = document.createElement("div");
      photo.className = "memory-photo";
      photo.dataset.zone = it.zone || "plaza";
      photo.setAttribute("aria-hidden", "true");
      if (it.place) {
        var placeTag = document.createElement("span");
        placeTag.className = "memory-place";
        placeTag.textContent = "📍 " + it.place;
        photo.appendChild(placeTag);
      }
      var row = document.createElement("div");
      row.className = "memory-photo-row";
      it.chicks.forEach(function (c) {
        var cell = document.createElement("span");
        cell.className = "memory-chick";
        cell.innerHTML = chickSVG(c.color, c.accs, false, 2);
        var nm = document.createElement("small");
        nm.textContent = c.name;
        cell.appendChild(nm);
        row.appendChild(cell);
      });
      photo.appendChild(row);
      card.appendChild(photo);
    }
    var b = document.createElement("b"); b.textContent = it.icon;
    var t = document.createElement("span"); t.textContent = it.text;
    var d = document.createElement("small");
    d.textContent = it.at ? new Date(it.at).toLocaleDateString("es-ES",
      { day: "numeric", month: "long", year: "numeric" }) : "";
    card.appendChild(b); card.appendChild(t); card.appendChild(d);
    if (isOwner) {
      var hungNow = hungMemoryItem();
      var isHung = !!(hungNow && hungNow.kind === it.kind &&
        hungNow.ref === it.ref);
      if (isHung) card.classList.add("memory-card-hung");
      var hangRow = document.createElement("div");
      hangRow.className = "memory-hang-row";
      var hangBtn = document.createElement("button");
      hangBtn.type = "button";
      hangBtn.className = "memory-hang" + (isHung ? " hung" : "");
      hangBtn.textContent = isHung
        ? "✓ Colgado en la pared · Descolgar"
        : "🖼️ Colgar en la pared";
      hangBtn.setAttribute("aria-label", isHung
        ? "Descolgar este recuerdo de la pared del nido"
        : "Colgar este recuerdo en la pared del nido (solo puede haber uno)");
      hangBtn.addEventListener("click", function () {
        setHungMemory(isHung ? null : it);
        sfx("pop");
        renderMemories();
        queueToast("heart", isHung
          ? "🖼️ Recuerdo descolgado"
          : "🖼️ ¡Colgado en tu pared!",
          isHung ? "La pared de tu nido queda libre."
            : "Es el único recuerdo en la pared de tu nido.",
          "sparkle");
      });
      hangRow.appendChild(hangBtn);
      card.appendChild(hangRow);
    }
    if (isOwner) {
      var row = document.createElement("div");
      row.className = "memory-del-row";
      var del = document.createElement("button");
      del.type = "button"; del.className = "memory-del";
      del.textContent = "🗑️ Eliminar";
      del.setAttribute("aria-label", "Eliminar este recuerdo: " + it.icon);
      del.addEventListener("click", function () {
        /* Confirmación en la misma tarjeta, para no borrar
           sin querer con un toque */
        row.innerHTML = "";
        var q = document.createElement("span");
        q.className = "memory-del-q";
        q.textContent = "¿Eliminar este recuerdo para siempre?";
        var yes = document.createElement("button");
        yes.type = "button"; yes.className = "memory-del yes";
        yes.textContent = "Sí, eliminar";
        var no = document.createElement("button");
        no.type = "button"; no.className = "memory-del no";
        no.textContent = "Cancelar";
        no.addEventListener("click", function () { renderMemories(); });
        yes.addEventListener("click", function () {
          if (me.zone !== "nido" || nestHostId) { renderMemories(); return; }
          var hungDel = hungMemoryItem();
          if (hungDel && hungDel.kind === it.kind &&
              hungDel.ref === it.ref)
            setHungMemory(null);
          var i = memoriesState.indexOf(it.ref);
          if (i >= 0) memoriesState.splice(i, 1);
          saveMemories();
          sfx("pop");
          renderMemories();
          if (me.zone === "nido") fitScenery();
          queueToast("heart", "🗑️ Recuerdo eliminado",
            "Ya no está en tu pared de recuerdos.", "sparkle");
        });
        row.appendChild(q); row.appendChild(yes); row.appendChild(no);
        yes.focus();
      });
      row.appendChild(del);
      card.appendChild(row);
    }
    list.appendChild(card);
  });
}
function openMemories() {
  renderMemories();
  $("#memories").classList.add("show");
  $("#closeMemories").focus();
}
function closeMemories() {
  $("#memories").classList.remove("show");
  $("#memoriesBtn").focus();
}
$("#memoriesBtn").addEventListener("click", openMemories);
$("#closeMemories").addEventListener("click", closeMemories);
$("#memories").addEventListener("click", function (e) { if (e.target === this) closeMemories(); });

/* Foto en cualquier lugar: cuenta atrás, todos los que
   estén en la sala saludan, fogonazo y foto guardada en la
   pared de recuerdos con los pollitos dibujados y el lugar
   indicado (fondo y etiqueta según la sala). */
var groupPhotoBusy = false;
function photoPlaceName() {
  if (me.zone === "nido")
    return nestHostId
      ? "Nido de " + ((actors[nestHostId] || {}).name || "un pollito")
      : "Mi nido";
  if (me.zone === "jardin")
    return nestHostId
      ? "Jardín de " + ((actors[nestHostId] || {}).name || "un pollito")
      : "Tu jardín";
  return (ZONES[me.zone] && ZONES[me.zone].name) ||
    ZONE_LABEL[me.zone] || "la isla";
}
function groupPhoto() {
  toggleQuickBar(false);
  if (groupPhotoBusy) return;
  groupPhotoBusy = true;
  var zone = me.zone;
  var place = photoPlaceName();
  var count = $("#photoCount");
  var names = [me.name];
  var museHere = false;
  var photoChicks = [{ name: me.name, color: me.color,
    accs: normalizeAccs(me.accs || me.acc) }];
  Object.keys(actors).forEach(function (id) {
    var a = actors[id];
    if (a !== me && a.zone === zone) {
      if (a.muse) museHere = true;
      else names.push(a.name);
      if (photoChicks.length < 8)
        photoChicks.push({ name: a.name, color: a.color,
          accs: normalizeAccs(a.accs || a.acc) });
    }
    if (a.zone === zone) {
      a.facing = me.x >= a.x ? 1 : -1; a.dir = "front";
      if (a.kind === "bot") { a.tx = a.x; a.ty = a.y; a.nextThink = performance.now() + 6000; }
      doAction(a, Math.random() < 0.5 ? "wave" : "heart", false);
    }
  });
  doAction(me, "wave", true);
  var n = 3;
  count.style.display = "block";
  count.textContent = "📸 " + n;
  sfx("beep");
  var timer = setInterval(function () {
    n--;
    if (n > 0) { count.textContent = "📸 " + n; sfx("beep"); return; }
    clearInterval(timer);
    count.style.display = "none";
    var flash = $("#photoFlash");
    if (flash.animate && animationsOn)
      flash.animate([{ opacity: 0.95 }, { opacity: 0 }],
        { duration: 650, easing: "ease-out" });
    sfx("confetti");
    spawnParticles(me, "📸", 3);
    var who = names.length > 1
      ? "con " + names.slice(1, 7).join(", ") +
        (names.length > 7 ? " y más pollitos" : "")
      : museHere ? "con Muse" : "";
    var text = "Foto en " + place + (who ? " " + who : "") + " 🐣";
    memoriesState.unshift({ text: text, at: Date.now(),
      chicks: photoChicks, place: place, zone: zone });
    memoriesState = memoriesState.slice(0, 24);
    saveMemories();
    queueToast("heart", "📸 ¡Foto en " + place + "!",
      "Guardada en tu pared de recuerdos del nido, con todos los que salís y el lugar indicado.", "sparkle");
    groupPhotoBusy = false;
  }, 800);
}
$("#groupPhotoBtn").addEventListener("click", groupPhoto);
$("#photoModeBtn").addEventListener("click", function () {
  toggleQuickBar(false);
  document.body.classList.add("photo-mode");
  fitScenery();
  showBubble(me, "🖼️ Modo foto: toca ✕ para salir", 2600);
});

/* ---------- Playa y barco visitante ---------- */
function boatOffers() {
  var d = new Date();
  var seed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate() * 7 + d.getHours();
  var pool = SHOP_ITEMS_ALL.filter(function (it) { return it.price >= 60; });
  var out = [];
  for (var i = 0; i < 3 && pool.length; i++) {
    var idx = Math.abs(seed * (i + 3) * 37 + i * 101) % pool.length;
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}
function itemSlotLabel(item) {
  if (item.kind !== "acc") return "🪶 Plumas";
  var labels = { head: "🎩 Cabeza", eyes: "👀 Ojos", neck: "🧣 Cuello",
    body: "👕 Cuerpo", hands: "🖐️ Manos", back: "🎒 Espalda",
    feet: "👟 Pies" };
  return labels[itemSlot(item)] || "✨ Accesorio";
}
function renderBoat() {
  var list = $("#boatList");
  list.innerHTML = "";
  $("#boatHint").textContent = boatActive()
    ? "⛵ El Capitán Brisa vende tres cosas en su barco vintage, con un 30% de descuento. ¡Solo mientras está atracado en el Muelle!"
    : nextBoatText() + ". Vuelve entonces para ver sus ofertas.";
  boatOffers().forEach(function (item) {
    var price = Math.max(10, Math.round(item.price * 0.7));
    var owned = isOwned(item);
    var card = document.createElement("div");
    card.className = "boat-offer";
    /* El dibujo del objeto, grande y solo, para ver qué se
       vende de un vistazo (sin pies, con su manita si es de
       Manos, como en los catálogos) */
    var thumb = document.createElement("div");
    thumb.className = "offer-thumb"; thumb.setAttribute("aria-hidden", "true");
    thumb.innerHTML = itemThumbSVG(item);
    var main = document.createElement("div"); main.className = "offer-main";
    var b = document.createElement("b"); b.textContent = item.name;
    var slot = document.createElement("span"); slot.className = "offer-slot";
    slot.textContent = itemSlotLabel(item) +
      (item.seasonal !== undefined ? " · de otro mes 📅" : "");
    var sp = document.createElement("span"); sp.className = "offer-price";
    var was = document.createElement("s"); was.textContent = item.price + " maíces";
    sp.appendChild(was);
    sp.appendChild(document.createTextNode(" → " + price + " maíces · −30%"));
    main.appendChild(b); main.appendChild(slot); main.appendChild(sp);
    var btn = document.createElement("button"); btn.type = "button";
    btn.textContent = owned ? "Ya es tuyo ✓" : "Comprar · " + price;
    btn.disabled = owned;
    btn.addEventListener("click", function () {
      if (isOwned(item)) return;
      if (maizTotal < price) {
        $("#boatMsg").textContent = "Te faltan " + (price - maizTotal) +
          " maíces. Gana unos cuantos y vuelve antes de que zarpe ⛵";
        return;
      }
      maizTotal -= price;
      ownedItems.push(item.id);
      saveMaiz(); store.set("owned", ownedItems); updateCounters();
      equipItem(item);
      stampEvent("buy");
      sfx("coin");
      $("#boatMsg").textContent = "🎉 ¡" + item.name + " es tuyo y ya lo llevas puesto!";
      showBubble(me, "⛵ ¡Estreno " + item.name + "!", 3200);
      renderBoat();
    });
    card.appendChild(thumb); card.appendChild(main); card.appendChild(btn);
    list.appendChild(card);
  });
}
function openBoat() {
  if (me.zone === "muelle" &&
      typeof sceneInteractHidden === "function" &&
      sceneInteractHidden("boatBtn")) return;
  renderBoat();
  $("#boatOffers").classList.add("show");
  $("#closeBoat").focus();
}
$("#boatBtn").addEventListener("click", openBoat);
$("#closeBoat").addEventListener("click", function () {
  $("#boatOffers").classList.remove("show");
});
$("#boatOffers").addEventListener("click", function (e) {
  if (e.target === this) $("#boatOffers").classList.remove("show");
});
$("#photoExitBtn").addEventListener("click", function () {
  document.body.classList.remove("photo-mode");
  fitScenery();
});

/* Accesibilidad: texto grande y vibración al tocar */
var textLargeOn = store.get("textLarge", false) === true;
var vibrateOn = store.get("vibrate", false) === true;
function currentNestData() {
  if (me.zone === "nido" && nestHostId) {
    var data = hostNestData(actors[nestHostId]);
    return data || normalizeNestData(null);
  }
  return nestState;
}
var decorateMode = false;
var gardenDecorate = false, gardenSel = "", gardenDrag = null;
var decorateSel = -1; /* índice en nestState.placed del mueble elegido */

var animationsOn = (function () {
  var v = store.get("anim", null);
  return typeof v === "boolean" ? v
    : !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
})();
var entered = false;
var actors = {};        /* id -> actor (me, bots, remotos) */


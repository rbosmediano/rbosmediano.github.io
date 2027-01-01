"use strict";
/* Pio Island · estado del jugador, mascotas y nido decorable
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Estado ---------- */
var myId = "p" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
var me = {
  id: myId, kind: "me", name: "Pollito", color: store.get("color", "amarillo"),
  zone: "plaza",
  x: 50, y: 84, tx: 50, ty: 84, facing: 1, walking: false, sitting: false, vel: 0, dir: "front",
  bubbleUntil: 0, actionUntil: 0, activity: ""
};
/* Migración: el accesorio único antiguo pasa a su ranura, y el saldo
   anterior se convierte 1:1 en maíces 🌽. Nadie pierde nada. */
me.color = colorOf(me.color).id;
me.accs = normalizeAccs(store.get("accs", null) || store.get("acc", "none"));
me.acc = primaryAcc(me.accs);
store.set("accs", me.accs);
store.set("acc", me.acc);
var maizTotal = store.get("maiz", null);
if (typeof maizTotal !== "number" || !isFinite(maizTotal)) maizTotal = store.get("coins", 0);
if (typeof maizTotal !== "number" || !isFinite(maizTotal) || maizTotal < 0) maizTotal = 0;
maizTotal = clamp(Math.floor(maizTotal), 0, 999999);
function saveMaiz() {
  maizTotal = clamp(Math.floor(Number(maizTotal) || 0), 0, 999999);
  store.set("maiz", maizTotal);
  store.set("coins", maizTotal); /* espejo para la versión anterior */
}
saveMaiz();
/* Récords de los minijuegos, guardados en el dispositivo.
   Se sanean al cargar: contadores enteros no negativos y mejor
   captura con nombre y valor posibles. Lo legítimo no cambia. */
function cleanCount(v, max) {
  v = Math.floor(Number(v));
  return isFinite(v) ? clamp(v, 0, max || 1000000) : 0;
}
var fishCount = cleanCount(store.get("fishCount", 0));
var bestFish = (function () {
  var raw = store.get("bestFish", null);
  if (!raw || typeof raw !== "object") return null;
  var maiz = Number(typeof raw.maiz === "number" ? raw.maiz : raw.coins);
  var name = cleanDisplayName(raw.name, "", 40);
  if (!name || !isFinite(maiz)) return null;
  return { name: name, maiz: clamp(Math.floor(maiz), 0, 40),
    emoji: typeof raw.emoji === "string" ? raw.emoji.slice(0, 8) : "" };
})();
var raceWins = cleanCount(store.get("raceWins", 0));
var racePlayed = cleanCount(store.get("racePlayed", 0));
if (racePlayed < raceWins) racePlayed = raceWins;
store.set("fishCount", fishCount);
store.set("bestFish", bestFish);
store.set("raceWins", raceWins);
store.set("racePlayed", racePlayed);
var catchBest = cleanCount(store.get("catchBest", 0), 999);
var catchPlayed = cleanCount(store.get("catchPlayed", 0));
var memoryBest = cleanCount(store.get("memoryBest", 0), 999); /* 0 = aún sin completar */
var memoryDone = cleanCount(store.get("memoryDone", 0));
var sledBest = cleanCount(store.get("sledBest", 0), 999);
var sledPlayed = cleanCount(store.get("sledPlayed", 0));
var carBest = cleanCount(store.get("carBest", 0), 999999);
var carPlayed = cleanCount(store.get("carPlayed", 0));
var skyBest = cleanCount(store.get("skyBest", 0), 999999);
var skyPlayed = cleanCount(store.get("skyPlayed", 0));
var hideWins = cleanCount(store.get("hideWins", 0));
var hidePlayed = cleanCount(store.get("hidePlayed", 0));
var danceWins = cleanCount(store.get("danceWins", 0));
var dancePlayed = cleanCount(store.get("dancePlayed", 0));
var muffinBest = cleanCount(store.get("muffinBest", 0), 999);
var muffinPlayed = cleanCount(store.get("muffinPlayed", 0));
var petRaceWins = cleanCount(store.get("petRaceWins", 0));
var petRacePlayed = cleanCount(store.get("petRacePlayed", 0));
var petFlyBest = cleanCount(store.get("petFlyBest", 0), 999);
if (petRacePlayed < petRaceWins) petRacePlayed = petRaceWins;
if (dancePlayed < danceWins) dancePlayed = danceWins;
store.set("catchBest", catchBest);
store.set("catchPlayed", catchPlayed);
store.set("memoryBest", memoryBest);
store.set("memoryDone", memoryDone);
store.set("danceWins", danceWins);
store.set("dancePlayed", dancePlayed);
store.set("muffinBest", muffinBest);
store.set("muffinPlayed", muffinPlayed);
store.set("petRaceWins", petRaceWins);
store.set("petRacePlayed", petRacePlayed);
store.set("sledBest", sledBest);
store.set("sledPlayed", sledPlayed);
store.set("carBest", carBest);
store.set("carPlayed", carPlayed);
store.set("skyBest", skyBest);
store.set("skyPlayed", skyPlayed);
store.set("hideWins", hideWins);
store.set("hidePlayed", hidePlayed);
var ownedItems = store.get("owned", []);
if (!Array.isArray(ownedItems)) ownedItems = [];
ownedItems = ownedItems.filter(function (id, idx) {
  return ownedItems.indexOf(id) === idx &&
    SHOP_ITEMS_ALL.some(function (i) { return i.id === id; });
});
store.set("owned", ownedItems);
/* Color gratuito al que volver si te quitas un color especial */
var baseColor = colorOf(store.get("baseColor",
  colorOf(me.color).shop ? "amarillo" : me.color)).id;
if (colorOf(baseColor).shop) baseColor = "amarillo";
store.set("baseColor", baseColor);
store.set("color", me.color);
/* Si el aspecto guardado ya trae un artículo de tienda, es tuyo */
SHOP_ITEMS_ALL.forEach(function (item) {
  var equipped = item.kind === "acc"
    ? me.accs[ACC_INFO[item.value].slot] === item.value
    : me.color === item.value;
  if (equipped && ownedItems.indexOf(item.id) < 0) ownedItems.push(item.id);
});
/* v3.2.0: gorra, lazo, bufanda y gafas de sol dejan de ser
   gratis al crear y pasan a la tienda. Quien ya tenía partida
   (nombre guardado) los conserva como suyos, los llevara
   puestos o no; la marca hace que una partida nueva no los
   reciba gratis al volver a entrar. */
if (!store.get("basicsInShop", false)) {
  if (cleanDisplayName(store.get("name", ""), "", 16)) {
    ["cap", "bow", "scarf", "glasses"].forEach(function (id) {
      if (ownedItems.indexOf(id) < 0) ownedItems.push(id);
    });
  }
  store.set("basicsInShop", true);
}
store.set("owned", ownedItems);

/* ---------- Mascotas: perritos, gatos, pingüinos y búhos 🐾 ----------
   Se adoptan con maíces en la tienda de mascotas y solo UNA te
   sigue a la vez. Se guardan en este dispositivo con clave nueva
   («pets»): no se toca saldo, compras ni claves anteriores. En
   presencia viaja {id, nombre}: las versiones antiguas lo ignoran
   sin romperse. */
var PET_DEFS = [
  { id: "toby",  kind: "dog", price: 105, defName: "Toby",  label: "Perrito marrón",
    blurb: "Fiel, alegre y siempre con la cola contenta",
    body: "#c98d54", dark: "#8a5a2b", belly: "#f3e0c2", pattern: "spot" },
  { id: "luna",  kind: "dog", price: 125, defName: "Luna",  label: "Perrita crema",
    blurb: "Dulce como un muffin de la cafetería",
    body: "#f2d492", dark: "#d9a84e", belly: "#fff6e0", pattern: "plain" },
  { id: "rocky", kind: "dog", price: 150, defName: "Rocky", label: "Perrito gris",
    blurb: "Valiente explorador de la isla nevada",
    body: "#9fb3c4", dark: "#5b7d94", belly: "#e6eef5", pattern: "spot" },
  { id: "miel",  kind: "dog", price: 170, defName: "Miel",  label: "Perrita dorada",
    blurb: "Brilla casi tanto como tus plumas doradas",
    body: "#f5b921", dark: "#c47f06", belly: "#ffe9a8", pattern: "plain" },
  { id: "michi", kind: "cat", price: 105, defName: "Michi", label: "Gato naranja",
    blurb: "Ronronea en cuanto le acaricias",
    body: "#f59e4c", dark: "#c96a12", belly: "#ffe3ba", pattern: "stripes" },
  { id: "nieve", kind: "cat", price: 125, defName: "Nieve", label: "Gata blanca",
    blurb: "Blanca como la nieve de la plaza",
    body: "#ffffff", dark: "#c9d9e8", belly: "#ffffff", pattern: "plain" },
  { id: "sombra", kind: "cat", price: 150, defName: "Sombra", label: "Gato negro",
    blurb: "Elegante y un poquito misterioso",
    body: "#3a4756", dark: "#1d2733", belly: "#5b6b7d", pattern: "plain" },
  { id: "tigre", kind: "cat", price: 170, defName: "Tigre", label: "Gato atigrado",
    blurb: "Un tigre en miniatura, pero muy cariñoso",
    body: "#d9a05b", dark: "#8a5a2b", belly: "#f7e8cf", pattern: "stripes" },
  { id: "pingu", kind: "penguin", price: 105, defName: "Pingu", label: "Pingüino clásico",
    blurb: "Se desliza de barriga por la nieve",
    body: "#3a4756", dark: "#1d2733", belly: "#ffffff", scarf: "#2b84d8", pattern: "plain" },
  { id: "copo", kind: "penguin", price: 125, defName: "Copo", label: "Pingüina celeste",
    blurb: "En la pista de hielo es imparable",
    body: "#5db2f0", dark: "#2b84d8", belly: "#eaf7ff", scarf: "#ff5d8f", pattern: "plain" },
  { id: "capitan", kind: "penguin", price: 150, defName: "Capitán", label: "Pingüino capitán",
    blurb: "Capitán de los mares helados de la isla",
    body: "#274b8f", dark: "#16295e", belly: "#ffffff", scarf: "#e63946", pattern: "spot" },
  { id: "glaciar", kind: "penguin", price: 170, defName: "Glaciar", label: "Pingüino aurora",
    blurb: "Brilla con los colores de la aurora boreal",
    body: "#6d4fa1", dark: "#3b2a6e", belly: "#f1eafd", scarf: "#40c8aa", pattern: "spot" },
  { id: "buho", kind: "owl", price: 105, defName: "Ulu", label: "Búho marrón",
    blurb: "Vuela a tu lado y ulula de alegría",
    body: "#a9713f", dark: "#6e4a22", belly: "#f7e8cf", pattern: "plain" },
  { id: "lechuza", kind: "owl", price: 125, defName: "Lechuza", label: "Lechuza blanca",
    blurb: "Silenciosa y elegante como la nieve",
    body: "#f2ede4", dark: "#c9b896", belly: "#ffffff", pattern: "plain" },
  { id: "nocturno", kind: "owl", price: 150, defName: "Nocturno", label: "Búho nocturno",
    blurb: "Le encanta la aurora de las 22:00",
    body: "#3b2a6e", dark: "#241743", belly: "#d9ccf5", pattern: "plain" },
  { id: "sol", kind: "owl", price: 170, defName: "Sol", label: "Búho dorado",
    blurb: "Dorado como el sol de la plaza",
    body: "#f5b921", dark: "#c47f06", belly: "#ffe9a8", pattern: "plain" },
  /* Mi carrera: solo se gana al llegar al nivel 50 */
  { id: "unicornio", kind: "unicorn", price: 0, career: true,
    defName: "Arcoíris", label: "Unicornio",
    blurb: "La mascota exclusiva del nivel 50 en Mi carrera. Vuela a tu lado dejando estrellitas",
    body: "#ffffff", dark: "#ffb7d5", belly: "#ffe3f0", pattern: "plain" }
];
function petDef(id) {
  for (var i = 0; i < PET_DEFS.length; i++) if (PET_DEFS[i].id === id) return PET_DEFS[i];
  return null;
}
/* Cuidados por mascota: comida, limpieza, felicidad
   y energía. Bajan muy despacio, nunca por debajo de 12 y sin
   castigos: la mascota solo pide mimos. Los guardados antiguos
   entran con valores sanos y la hora de ahora. */
function cleanPetNeed(v, fallback) {
  v = Number(v);
  return isFinite(v) ? clamp(Math.round(v), 12, 100) : fallback;
}
function defaultPetCare() {
  return { hearts: 0, fed: 0, tricks: {},
    needs: { hunger: 82, clean: 80, happy: 85, energy: 84 },
    sleeping: false, updatedAt: Date.now(),
    showers: 0, plays: 0, sleeps: 0 };
}
function cleanPetCare(rawCare) {
  rawCare = rawCare && typeof rawCare === "object" ? rawCare : {};
  var rawNeeds = rawCare.needs && typeof rawCare.needs === "object"
    ? rawCare.needs : {};
  var tricks = {};
  ["spin", "jump", "paw", "roll"].forEach(function (t) {
    if (rawCare.tricks && rawCare.tricks[t] === true) tricks[t] = true;
  });
  var updatedAt = Number(rawCare.updatedAt);
  if (!isFinite(updatedAt) || updatedAt <= 0 ||
      updatedAt > Date.now() + 5 * 60 * 1000)
    updatedAt = Date.now();
  return { hearts: cleanCount(rawCare.hearts),
    fed: cleanCount(rawCare.fed), tricks: tricks,
    needs: {
      hunger: cleanPetNeed(rawNeeds.hunger,
        cleanCount(rawCare.fed) > 0 ? 85 : 78),
      clean: cleanPetNeed(rawNeeds.clean, 76),
      happy: cleanPetNeed(rawNeeds.happy, 82),
      energy: cleanPetNeed(rawNeeds.energy, 80)
    },
    sleeping: rawCare.sleeping === true,
    updatedAt: updatedAt,
    showers: cleanCount(rawCare.showers),
    plays: cleanCount(rawCare.plays),
    sleeps: cleanCount(rawCare.sleeps) };
}
var petsState = (function () {
  var raw = store.get("pets", null);
  var st = { owned: {}, active: null, accOwned: [] };
  if (raw && typeof raw === "object") {
    if (raw.owned && typeof raw.owned === "object") {
      Object.keys(raw.owned).forEach(function (id) {
        var def = petDef(id);
        if (!def) return;
        st.owned[id] = { name: cleanDisplayName(
            raw.owned[id] && raw.owned[id].name, def.defName, 12),
          acc: cleanPetAcc(raw.owned[id] && raw.owned[id].acc),
          care: cleanPetCare(raw.owned[id] && raw.owned[id].care) };
      });
    }
    if (typeof raw.active === "string" && st.owned[raw.active]) st.active = raw.active;
    if (Array.isArray(raw.accOwned))
      raw.accOwned.forEach(function (id) {
        if (petAccDef(id) && st.accOwned.indexOf(id) < 0)
          st.accOwned.push(id);
      });
    /* Si una mascota ya lleva un accesorio, es tuyo aunque la
       lista de comprados viniera dañada: nadie pierde lo suyo */
    Object.keys(st.owned).forEach(function (id) {
      var acc = st.owned[id].acc;
      if (acc && st.accOwned.indexOf(acc) < 0) st.accOwned.push(acc);
    });
  }
  return st;
})();
function savePets() {
  store.set("pets", petsState);
  /* Las mascotas en casa también forman parte de lo que ve
     una visita a tu nido privado. */
  if (typeof pushNestToVisitors === "function") pushNestToVisitors();
}
savePets(); /* partida saneada */
/* La mascota que te sigue ahora mismo (solo una) o null */
function activePet() {
  if (!petsState.active || !petsState.owned[petsState.active]) return null;
  return { id: petsState.active, name: petsState.owned[petsState.active].name,
    acc: cleanPetAcc(petsState.owned[petsState.active].acc) };
}
/* Mascota que viene de otro jugador: solo id conocido y nombre corto */
function normalizePet(raw) {
  if (!raw || typeof raw !== "object" || !petDef(raw.id)) return null;
  return { id: raw.id,
    name: cleanDisplayName(raw.name, petDef(raw.id).defName, 12),
    acc: cleanPetAcc(raw.acc) };
}
me.pet = activePet();

/* ---------- Mi nido decorable 🏠 ----------
   Sala propia estilo nido. Muebles comprables con maíces, pared y
   suelo pintables gratis. Todo con clave nueva («nest»). La
   decoración viaja en presencia para que otros puedan visitar tu
   nido y verla; las versiones antiguas ignoran el campo. */
var NEST_WALLS = [
  { id: "crema",   name: "Crema",   wall: "#ffe9c9", trim: "#f2c184" },
  { id: "rosa",    name: "Rosa",    wall: "#ffd9e4", trim: "#f2a7c0" },
  { id: "celeste", name: "Celeste", wall: "#d6efff", trim: "#9fd0f5" },
  { id: "menta",   name: "Menta",   wall: "#d9f2e2", trim: "#8fd0a8" },
  { id: "lila",    name: "Lila",    wall: "#eadcff", trim: "#c3a6e8" }
];
var NEST_FLOORS = [
  { id: "madera",  name: "Madera clara",  floor: "#c98d54", line: "#96683a" },
  { id: "oscura",  name: "Madera oscura", floor: "#8a5a2b", line: "#5d3c17" },
  { id: "baldosas", name: "Baldosas azules", floor: "#9fd0f5", line: "#5db2f0" }
];
function nestWall(id) {
  for (var i = 0; i < NEST_WALLS.length; i++) if (NEST_WALLS[i].id === id) return NEST_WALLS[i];
  return NEST_WALLS[0];
}
function nestFloor(id) {
  for (var i = 0; i < NEST_FLOORS.length; i++) if (NEST_FLOORS[i].id === id) return NEST_FLOORS[i];
  return NEST_FLOORS[0];
}
/* Estilos completos del nido:
   - CLÁSICO: gratis y el único que cambia color de pared y suelo.
   - ESPECIALES: cambian sobre todo las texturas (papel, madera,
     cielo nocturno…) y cuestan menos.
   - DE LUJO: mucho más increíbles, con segunda planta,
     escaleras, planta baja y relieve, y precios de lujo.
   Se compran una vez y son tuyos para siempre; quien ya tenía
   el Palacio de hielo o el Nido aurora no paga nada otra vez. */
var NEST_STYLES = [
  { id: "clasico", tier: "classic", price: 0, emoji: "🏠", name: "Nido clásico",
    blurb: "El de siempre, con tus colores gratis: solo este cambia pared y suelo",
    preview: "linear-gradient(#ffe9c9 55%,#c98d54 56%)" },
  { id: "prado", tier: "special", price: 420, emoji: "🌼", name: "Nido prado",
    blurb: "Papel de margaritas y suelo de hierba suave",
    preview: "linear-gradient(#e6f6df 55%,#8fd07a 56%)",
    wall: "#e6f6df", trim: "#a8dba8", floor: "#9fd07e", line: "#6aa84f" },
  { id: "bosque", tier: "special", price: 520, emoji: "🌲", name: "Nido bosque",
    blurb: "Pared de pinos y suelo de troncos con anillos",
    preview: "linear-gradient(#cfe6c4 55%,#8a5a2b 56%)",
    wall: "#cfe6c4", trim: "#7fae72", floor: "#a06a38", line: "#6e4a22" },
  { id: "aurora", tier: "special", price: 620, emoji: "🌌", name: "Nido aurora",
    blurb: "Noche estrellada, auroras y lucecitas cálidas",
    preview: "linear-gradient(160deg,#274b8f,#3b2a6e 58%,#6b4a2f 59%)",
    wall: "#274b8f", trim: "#3b2a6e", floor: "#7a5636", line: "#4a3018" },
  { id: "hielo", tier: "luxury", price: 1100, emoji: "❄️", name: "Palacio de hielo",
    blurb: "Segunda planta de cristal con escaleras: sube y pasea por arriba",
    preview: "linear-gradient(#e8f8ff 55%,#9fd8f2 56%)",
    wall: "#e8f8ff", trim: "#8fd0f2", floor: "#cdeffb", line: "#6ec3f5" },
  { id: "dorado", tier: "luxury", price: 1600, emoji: "👑", name: "Palacio dorado",
    blurb: "Segunda planta dorada y escaleras de alfombra roja",
    preview: "linear-gradient(#fff3d6 55%,#d7263d 56%)",
    wall: "#fff3d6", trim: "#f5b921", floor: "#ffe9a8", line: "#d98e04" },
  { id: "galaxia", tier: "luxury", price: 2100, emoji: "🪐", name: "Observatorio galaxia",
    blurb: "Segunda planta galáctica con escaleras luminosas",
    preview: "linear-gradient(160deg,#1d2a5e,#3b2a6e 58%,#2a3566 59%)",
    wall: "#1d2a5e", trim: "#3b2a6e", floor: "#2a3566", line: "#5db2f0" },
  /* Mi carrera: no se compran, se ganan subiendo de nivel */
  { id: "arcoiris", tier: "special", price: 0, career: true, careerLevel: 24,
    emoji: "🌈", name: "Nido arcoíris",
    blurb: "Pared con arcoíris y suelo de nubes de colores. Nivel 24 en Mi carrera",
    preview: "linear-gradient(160deg,#ffe3f0,#bdeffd 58%,#ffc2d6 59%)",
    wall: "#fdf3ff", trim: "#ffb7d5", floor: "#ffe3f0", line: "#ff8fab" },
  { id: "estrellas", tier: "special", price: 0, career: true, careerLevel: 40,
    emoji: "⭐", name: "Nido estrellas",
    blurb: "Cielo de noche con estrellas doradas. Nivel 40 en Mi carrera",
    preview: "linear-gradient(160deg,#274b8f,#7b2d8b 58%,#3b2a6e 59%)",
    wall: "#2a3566", trim: "#7b2d8b", floor: "#3b2a6e", line: "#ffd93b" }
];
function nestTierLabel(st) {
  if (st.career) return "⭐ NIVELES · NV. " + st.careerLevel;
  return st.tier === "luxury" ? "👑 DE LUJO"
    : st.tier === "special" ? "✨ ESPECIAL" : "🏠 CLÁSICO";
}
function nestStyleOwned(st) {
  return (st.price === 0 && !st.career) ||
    nestState.stylesOwned.indexOf(st.id) >= 0;
}
function nestStyle(id) {
  for (var i = 0; i < NEST_STYLES.length; i++) if (NEST_STYLES[i].id === id) return NEST_STYLES[i];
  return NEST_STYLES[0];
}
var NEST_ITEMS = [
  { id: "alfombra",   price: 40,  name: "Alfombra redonda", blurb: "Suavecita para las patitas", w: 0.36, u: 0.5,  v: 0.78, flat: true, svg: function () { return furnRug(); } },
  { id: "cuenco",     price: 25,  name: "Cuenco de mascota", blurb: "Para tu mascota, sea la que sea", w: 0.11, u: 0.72, v: 0.86, svg: function () { return furnBowl(); } },
  { id: "planta",     price: 35,  name: "Planta alegre",     blurb: "Un poco de verde en el nido", w: 0.095, u: 0.1, v: 0.55, svg: function () { return furnPlant(); } },
  { id: "lampara",    price: 55,  name: "Lámpara cálida",    blurb: "Luz acogedora para leer", w: 0.09, u: 0.88, v: 0.6, svg: function () { return furnLampTable(); } },
  { id: "poster",     price: 50,  name: "Cuadro del estanque", blurb: "El Parque, colgado en tu pared", w: 0.17, u: 0.28, v: 0.45, flat: true, wall: true, svg: function () { return furnPoster(); } },
  { id: "puff",       price: 65,  name: "Puff mullido",      blurb: "Para sentarse a descansar", w: 0.16, u: 0.68, v: 0.72, svg: function () { return furnPuff(); } },
  { id: "mesa",       price: 70, name: "Mesa de café",      blurb: "Como las de la cafetería", w: 0.23, u: 0.36, v: 0.66, svg: function () { return furnTable(); } },
  { id: "estanteria", price: 80, name: "Estantería",        blurb: "Libros y tesoros bien guardados", w: 0.2, u: 0.86, v: 0.42, back: true, svg: function () { return furnShelf(); } },
  { id: "cama",       price: 95, name: "Cama nido",         blurb: "Un nido dentro de tu nido", w: 0.27, u: 0.2, v: 0.82, svg: function () { return furnBed(); } },
  { id: "sofa",       price: 110, name: "Sofá turquesa",     blurb: "Para ti y para tu mascota", w: 0.31, u: 0.58, v: 0.58, svg: function () { return furnSofa(); } },
  { id: "chimenea",   price: 135, name: "Chimenea",          blurb: "Fuego vivo y calor de hogar", w: 0.25, u: 0.14, v: 0.48, back: true, svg: function () { return furnFireplace(); } }
];
/* Muebles de temporada: mismo mueble base con el tinte del mes.
   nestItem los reconoce todo el año para que lo comprado en su mes
   se siga viendo y colocando los demás meses. */
var NEST_ITEMS_ALL = NEST_ITEMS.slice();
SEASONAL.forEach(function (def, m) {
  seasonalFurns(def, m).forEach(function (furn) {
    var base = null;
    NEST_ITEMS.forEach(function (it) { if (it.id === furn.base) base = it; });
    var customSvg = furn.custom ? CUSTOM_FURN_SVG[furn.custom] : null;
    NEST_ITEMS_ALL.push({ id: furn.id, price: furn.price, name: furn.name,
      blurb: furn.blurb, w: furn.w || (base ? base.w : 0.2),
      u: typeof furn.u === "number" ? furn.u : base.u,
      v: typeof furn.v === "number" ? furn.v : base.v,
      flat: furn.flat !== undefined ? furn.flat : (base ? base.flat : false),
      wall: furn.wall !== undefined ? furn.wall : (base ? base.wall : false),
      back: furn.back !== undefined ? furn.back : (base ? base.back : false),
      svg: customSvg || base.svg, tint: furn.tint, seasonal: m });
  });
});
function nestItem(id) {
  for (var i = 0; i < NEST_ITEMS_ALL.length; i++) if (NEST_ITEMS_ALL[i].id === id) return NEST_ITEMS_ALL[i];
  return null;
}
/* Posición en pantalla de un mueble del nido. Los de suelo usan
   la proyección del suelo (v = profundidad); los de pared (el
   cuadro) usan la pared: v recorre la pared de arriba (0) a la
   base (1) y el cuadro se ancla por su centro, colgado. Antes
   todo se calculaba sobre el suelo y el cuadro nunca podía
   subir a la pared. */
function nestItemPoint(item, pl) {
  var g = roomGeom;
  if (item.wall) return { x: g.w * (0.15 + 0.7 * pl.u),
    y: g.floorTop * (0.16 + 0.68 * pl.v), wall: true };
  var p = roomPoint(pl.u, pl.v);
  /* En un palacio, el mueble apoya donde se ve: segunda
     planta o peldaño, a su altura de verdad */
  if (nestLuxuryId()) p.y -= nestElevPx(nestElevationUV(pl.u, pl.v), pl.v);
  return p;
}
function clampNestPos(item, u, v) {
  if (item && item.wall)
    return { u: clamp(u, 0.07, 0.93), v: clamp(v, 0.04, 0.96) };
  /* Los objetos de suelo viven en el suelo: no se pueden
     pegar a la pared del fondo ni salirse por las laterales.
     Las alfombras (planas y anchas) necesitan más suelo
     libre; la estantería y la chimenea, como armarios,
     sí pueden ir pegadas al fondo, en su zona. */
  if (item && item.flat)
    return { u: clamp(u, 0.17, 0.83), v: clamp(v, 0.34, 0.97) };
  if (item && item.back)
    return { u: clamp(u, 0.08, 0.92), v: clamp(v, 0.06, 0.9) };
  return { u: clamp(u, 0.06, 0.94), v: clamp(v, 0.16, 0.98) };
}
/* Techo de muebles colocados que viaja en la presencia. El
   catálogo completo (base + temporadas) ronda sesenta piezas;
   128 deja margen de sobra para crecer sin que un nido muy
   decorado deje de caber en el mensaje y su pollito se vuelva
   invisible para los demás. Lo usa también la validación del
   relevo (red-mqtt.js). */
var MAX_NEST_PLACED = 128;
/* Decoración válida (la tuya guardada o la que llega de un visita-
   do): solo muebles del catálogo, uno de cada, posiciones acotadas */
function normalizeNestData(raw) {
  var out = { wall: "crema", floor: "madera", style: "clasico", placed: [],
    hung: null,
    garden: { placed: [], pos: {}, plots: [null, null, null] } };
  if (!raw || typeof raw !== "object") return out;
  out.wall = nestWall(raw.wall).id;
  out.floor = nestFloor(raw.floor).id;
  out.style = nestStyle(raw.style).id;
  if (Array.isArray(raw.placed)) {
    var seen = {};
    raw.placed.slice(0, MAX_NEST_PLACED).forEach(function (pl) {
      if (!pl || !nestItem(pl.id) || seen[pl.id]) return;
      seen[pl.id] = true;
      var pos = clampNestPos(nestItem(pl.id),
        typeof pl.u === "number" && isFinite(pl.u) ? pl.u : 0.5,
        typeof pl.v === "number" && isFinite(pl.v) ? pl.v : 0.7);
      out.placed.push({ id: pl.id, u: pos.u, v: pos.v });
    });
  }
  /* El único recuerdo colgado en la pared, si lo hay */
  if (raw.hung && typeof raw.hung === "object" &&
      raw.hung.kind === "photo") {
    out.hung = { kind: raw.hung.kind,
      place: typeof raw.hung.place === "string"
        ? filterText(raw.hung.place).trim().slice(0, 40) : "",
      zone: typeof raw.hung.zone === "string" &&
        /^[a-zA-Z]+$/.test(raw.hung.zone) ? raw.hung.zone : "",
      chicks: cleanPhotoChicks(raw.hung.chicks), from: "" };
  }
  /* Jardín del anfitrión: objetos con su sitio y bancales,
     todo acotado; las versiones antiguas no lo mandan */
  if (raw.garden && typeof raw.garden === "object" &&
      typeof GARDEN_ITEMS !== "undefined" && GARDEN_ITEMS) {
    var gSeen = {};
    if (Array.isArray(raw.garden.placed))
      raw.garden.placed.slice(0, 12).forEach(function (pl) {
        if (!pl || !gardenItem(pl.id) || gSeen[pl.id]) return;
        gSeen[pl.id] = true;
        out.garden.placed.push(pl.id);
        out.garden.pos[pl.id] = {
          u: clamp(typeof pl.u === "number" && isFinite(pl.u) ? pl.u : 0.5, 0.06, 0.94),
          v: clamp(typeof pl.v === "number" && isFinite(pl.v) ? pl.v : 0.7, 0.34, 0.96)
        };
      });
    if (Array.isArray(raw.garden.plots))
      raw.garden.plots.slice(0, 3).forEach(function (pl, i) {
        if (pl && typeof pl.plantedAt === "number" && isFinite(pl.plantedAt))
          out.garden.plots[i] = { plantedAt: pl.plantedAt,
            wateredAt: typeof pl.wateredAt === "number" && isFinite(pl.wateredAt)
              ? pl.wateredAt : 0 };
      });
  }
  return out;
}
var nestState = (function () {
  var raw = store.get("nest", null);
  if (!raw || typeof raw !== "object") {
    /* Nido nuevo: alfombra y planta de bienvenida, ya colocadas */
    return { owned: ["alfombra", "planta"], wall: "crema", floor: "madera",
      style: "clasico", stylesOwned: [],
      placed: [{ id: "alfombra", u: 0.5, v: 0.78 }, { id: "planta", u: 0.1, v: 0.55 }] };
  }
  var data = normalizeNestData(raw);
  var owned = Array.isArray(raw.owned)
    ? raw.owned.filter(function (id, idx) {
        return raw.owned.indexOf(id) === idx && !!nestItem(id);
      }) : [];
  data.placed.forEach(function (pl) {
    if (owned.indexOf(pl.id) < 0) owned.push(pl.id);
  });
  var stylesOwned = Array.isArray(raw.stylesOwned)
    ? raw.stylesOwned.filter(function (id, idx) {
        return raw.stylesOwned.indexOf(id) === idx &&
          nestStyle(id).id === id && id !== "clasico";
      }) : [];
  /* Un estilo de lujo puesto sin tenerlo comprado no vale */
  var style = data.style === "clasico" || stylesOwned.indexOf(data.style) >= 0
    ? data.style : "clasico";
  return { owned: owned, wall: data.wall, floor: data.floor,
    style: style, stylesOwned: stylesOwned, placed: data.placed };
})();
function saveNest() {
  store.set("nest", nestState);
  /* Si tu nido es privado y un amigo está de visita, su copia
     no viaja en la presencia general: se la mandas dirigida
     para que vea la redecoración al momento. */
  if (typeof pushNestToVisitors === "function") pushNestToVisitors();
}
saveNest(); /* partida saneada */
/* Lo que otros ven de tu nido en presencia */
function nestPresenceData() {
  var data = { wall: nestState.wall, floor: nestState.floor, style: nestState.style,
    placed: nestState.placed.slice(0, MAX_NEST_PLACED).map(function (pl) {
      return { id: pl.id, u: +pl.u.toFixed(3), v: +pl.v.toFixed(3) };
    }) };
  /* El recuerdo colgado viaja con tu nido: las visitas lo
     ven en tu pared. Las versiones antiguas lo ignoran. */
  if (typeof hungMemoryItem === "function") {
    var hung = hungMemoryItem();
    data.hung = hung ? { kind: hung.kind, place: hung.place,
      zone: hung.zone, chicks: hung.chicks, from: "" } : null;
  }
  /* Tu jardín viaja con tu nido: las visitas lo ven y pasean */
  if (typeof gardenState !== "undefined" && gardenState)
    data.garden = {
      placed: gardenState.placed.map(function (id) {
        var pos = gardenPosOf(id, gardenState);
        return { id: id, u: +pos.u.toFixed(3), v: +pos.v.toFixed(3) };
      }),
      plots: gardenState.plots.map(function (pl) {
        return pl ? { plantedAt: pl.plantedAt, wateredAt: pl.wateredAt || 0 } : null;
      })
    };
  return data;
}
/* De quién es el nido en el que estás: null = el tuyo */
var nestHostId = null;
/* Nido privado: solo tus amigos pueden entrar. Viaja en la
   presencia como campo nuevo; las versiones antiguas lo ignoran
   y siguen viendo el nido como público, porque sin servidor no
   hay forma de cerrarlo en clientes que no conocen el ajuste. */
var nestPrivate = store.get("nestPrivate", false) === true;
function canVisitNest(a) {
  if (!a || a.kind !== "remote") return false;
  if (!a.nestPrivate) return !!a.nest;
  /* Privado: la decoración no viaja en la presencia general.
     Solo un amigo puede pedirla y el dueño se la manda a él. */
  return isFriend(a.name);
}
/* Lo que se pinta del nido de otro pollito. OJO, aquí estaba el
   fallo: la decoración concedida de un nido privado se guardaba
   en el mismo campo que la pública (a.nest), y la presencia que
   llega cada 2,2 s trae nest:null a propósito (para no filtrarla
   a todo el mundo), así que borraba la copia concedida y el nido
   se repintaba clásico y vacío a los pocos segundos de entrar.
   Ahora la copia concedida vive aparte (grantedNest) y la
   presencia general nunca la toca. */
function hostNestData(a) {
  if (!a) return null;
  return a.nestPrivate ? (a.grantedNest || null) : (a.nest || null);
}
function hostHomePets(a) {
  if (!a) return [];
  return (a.nestPrivate ? a.grantedHomePets : a.homePets) || [];
}
function clearGrantedNest(a) {
  if (!a) return;
  a.grantedNest = null;
  a.grantedHomePets = [];
}
var pendingNestVisit = null;
/* Salir de un nido ajeno porque ya no puedes estar ahí (se hizo
   privado sin ser amigos, os quitasteis de la lista, el dueño
   se desconectó…): a la Plaza con aviso claro, nunca quedarte
   mirando un nido clásico vacío. */
function exitVisitedNest(title, sub) {
  if (me.zone !== "nido" || !nestHostId) return;
  setZone("plaza", true);
  if (title) queueToast("home", title, sub, null);
}
/* Pedir la llave de un nido privado. refresh=true es para quien
   ya está dentro: actualiza decoración y mascotas sin salir ni
   reiniciar la posición, y revalida que seguís siendo amigos. */
function requestNestData(a, refresh) {
  if (!a || a.kind !== "remote") return;
  if (pendingNestVisit && pendingNestVisit.id === a.id) return;
  var pending = { id: a.id, name: a.name, at: Date.now(),
    refresh: !!refresh };
  pendingNestVisit = pending;
  netSend({ t: "social", kind: "nestRequest", to: a.id });
  if (refresh) {
    /* Sin respuesta no pasa nada: sigues viendo la copia que
       ya te concedieron y se reintenta en el siguiente ciclo. */
    setTimeout(function () {
      if (pendingNestVisit === pending) pendingNestVisit = null;
    }, 8000);
    return;
  }
  /* El relevo es QoS 0: un paquete se puede perder. Un reintento
     a mitad de camino antes de darlo por imposible. */
  setTimeout(function () {
    if (pendingNestVisit === pending && actors[a.id])
      netSend({ t: "social", kind: "nestRequest", to: a.id });
  }, 4000);
  setTimeout(function () {
    if (pendingNestVisit === pending) {
      pendingNestVisit = null;
      queueToast("home", "🔒 No se pudo entrar en el nido de " + a.name,
        "No ha respondido. Puede que ya no estéis en la lista de amigos de los dos o que se haya desconectado.",
        null);
    }
  }, 10000);
}
function visitRemoteNest(a) {
  if (!a || a.kind !== "remote") return;
  if (a.nestPrivate) {
    if (!isFriend(a.name)) {
      queueToast("home", "🔒 El nido de " + a.name + " es solo para amigos",
        "No puedes entrar: primero tenéis que ser amigos en la lista de los dos.",
        null);
      return;
    }
    if (typeof netOnline !== "undefined" && !netOnline) {
      queueToast("home", "🔒 Sin conexión con la isla",
        "Para pedir la llave del nido privado de " + a.name +
        " hace falta estar conectado.", null);
      return;
    }
    /* Siempre llave fresca al entrar, aunque ya te la hubieran
       dado otra vez: así el dueño confirma que seguís siendo
       amigos y ves su decoración de ahora, no una copia vieja. */
    requestNestData(a, false);
    queueToast("home", "🔒 Nido privado de " + a.name,
      "Como sois amigos, le estamos pidiendo la llave: entrarás en cuanto responda.",
      null);
    return;
  }
  if (a.nest) {
    setZone("nido", true, a.id);
    queueToast("home", "🏠 Nido de " + a.name,
      "Estás de visita: mira su decoración, califícalo con las estrellitas o déjale una postal.",
      null);
    return;
  }
  queueToast("home", "🏠 Todavía no se ve el nido de " + a.name,
    "Su versión aún no manda la decoración de su nido, así que no hay nido que visitar.",
    null);
}
/* Dueño de un nido privado: manda la decoración dirigida solo
   a los amigos que están de visita ahora mismo (se sabe por su
   presencia: zona nido y anfitrión tú). Con un pequeño respiro
   para juntar cambios seguidos (arrastrar muebles, cuidar a la
   mascota) en un solo envío. */
var nestPushTimer = null, nestPushAt = 0;
function nestVisitors() {
  return Object.keys(actors).map(function (id) { return actors[id]; })
    .filter(function (a) {
      return a.kind === "remote" && a.zone === "nido" &&
        a.nestHost === myId && isFriend(a.name);
    });
}
function pushNestToVisitors() {
  if (typeof entered === "undefined" || !entered ||
      typeof nestPrivate === "undefined" || !nestPrivate ||
      typeof actors === "undefined" || !actors) return;
  if (nestPushTimer || !nestVisitors().length) return;
  var wait = Math.max(700, nestPushAt + 3000 - Date.now());
  nestPushTimer = setTimeout(function () {
    nestPushTimer = null;
    if (!entered || !nestPrivate) return;
    nestPushAt = Date.now();
    nestVisitors().forEach(function (a) {
      netSend({ t: "social", kind: "nestData", to: a.id,
        nest: nestPresenceData(), homePets: ownHomePets() });
    });
  }, wait);
}

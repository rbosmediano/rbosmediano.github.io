"use strict";
/* Pio Island · sellos, mision del dia y Bestiario de peces
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Sellos y misión del día 🏅🎯 ----------
   Álbum de sellos estilo Club Penguin y una misión diaria que rota
   por fecha: el reto de cada día es determinista (sale de la fecha),
   así que es el mismo para todos ese día. Todo se guarda en este
   dispositivo con una clave nueva («stamps»): no se toca ninguna
   clave anterior, ni el saldo ni las compras. La recompensa de la
   misión se marca como reclamada ANTES de sumar los maíces, para
   que recargar o tocar dos veces nunca la duplique. */
var STAMP_REWARD = 50; /* cada sello nuevo paga 50 ₥, una sola vez */
var STAMP_DEFS = [
  { id: "primer-pez", icon: "fish", color: "#2b84d8", bg: "#e3f1fd",
    name: "Primer pez", hint: "Pesca tu primer pez en el estanque del Parque." },
  { id: "pez-dorado", icon: "crown", color: "#d98e04", bg: "#fff3d6",
    name: "Pez dorado", hint: "Pesca el pez dorado: vale 25 maíces." },
  { id: "campeon", icon: "flag", color: "#e63946", bg: "#ffe3e6",
    name: "¡Campeón!", hint: "Gana una carrera de pollitos junto a la pista de hielo." },
  { id: "podio", icon: "star", color: "#f5a623", bg: "#fff3d6",
    name: "Al podio", hint: "Queda entre los 3 primeros en una carrera." },
  { id: "explorador", icon: "tree", color: "#2c7a1e", bg: "#e6f6df",
    name: "Explorador", hint: "Visita 8 zonas de la isla: hay plazas, Parque, pista, Discoteca, Biblioteca, Faro, Montaña, Granja, Bosque y la Pista de carreras." },
  { id: "saludo", icon: "hand", color: "#f28c28", bg: "#ffedd9",
    name: "¡Hola, pollito!", hint: "Saluda a los pollitos: pulsa Saludar o toca a uno y salúdalo." },
  { id: "baile", icon: "note", color: "#9b72cf", bg: "#f1eafd",
    name: "A bailar", hint: "Baila en cualquier zona de la isla." },
  { id: "corazon", icon: "heart", color: "#e6396b", bg: "#ffe3ec",
    name: "Corazón", hint: "Manda un corazón a los pollitos." },
  { id: "confeti", icon: "confetti", color: "#9b72cf", bg: "#f1eafd",
    name: "¡Confeti!", hint: "Lanza confeti para celebrar con el barrio." },
  { id: "frase", icon: "chat", color: "#2a9d8f", bg: "#ddf3f0",
    name: "Frase rápida", hint: "Di algo con 💬 Social, sin tener que escribir." },
  { id: "cafe", icon: "coffee", color: "#8a5a2b", bg: "#f3e7d7",
    name: "Descanso en la Cafetería", hint: "Siéntate un rato en la Cafetería." },
  { id: "compra", icon: "bag", color: "#e6396b", bg: "#ffe3ec",
    name: "De compras", hint: "Compra un accesorio o un color en la tienda." },
  { id: "look", icon: "glasses", color: "#2b84d8", bg: "#e3f1fd",
    name: "Look completo", hint: "Lleva algo en las 7 ranuras a la vez: cabeza, ojos, cuello, cuerpo, manos, espalda y pies." },
  { id: "mision", icon: "medal", color: "#6d4fa1", bg: "#f1eafd",
    name: "Misión cumplida", hint: "Completa y reclama la misión del día." },
  { id: "mascota", icon: "paw", color: "#14707a", bg: "#ddf3f5",
    name: "Primera mascota", hint: "Adopta una mascota en la tienda de mascotas." },
  { id: "nido", icon: "home", color: "#6d4fa1", bg: "#f1eafd",
    name: "Nido decorado", hint: "Compra o coloca un mueble en tu nido." },
  { id: "patinaje", icon: "snow", color: "#2b84d8", bg: "#e3f1fd",
    name: "Patinador", hint: "Patina rápido en la pista de hielo, tras el Parque." },
  { id: "bola-nieve", icon: "snowball", color: "#5db2f0", bg: "#eaf7ff",
    name: "Primera bola", hint: "Acierta una bola de nieve a un pollito o a un bot." },
  { id: "guerra-nieve", icon: "snowball", color: "#1b6ac9", bg: "#dcefff",
    name: "Guerra de nieve", hint: "Acierta 15 bolas de nieve en total." },
  { id: "amigo", icon: "star", color: "#d98e04", bg: "#fff3d6",
    name: "Primer amigo", hint: "Envía una petición de amistad a un jugador real y que la acepte." },
  { id: "postal", icon: "mail", color: "#e6396b", bg: "#ffe3ec",
    name: "Postal con cariño", hint: "Envía o recibe una postal en la isla." },
  { id: "temporada", icon: "calendar", color: "#b01e4b", bg: "#ffe3ec",
    name: "De temporada", hint: "Compra algo del catálogo mensual, en la tienda o en tu nido." },
  { id: "cuidador", icon: "cookie", color: "#b95d08", bg: "#ffedd9",
    name: "Cuidador", hint: "Alimenta a tu mascota en «Mi mascota»." },
  { id: "trucos", icon: "paw", color: "#14707a", bg: "#ddf3f5",
    name: "Trucos aprendidos", hint: "Enseña 3 trucos distintos a tu mascota." },
  { id: "aurora", icon: "aurora", color: "#2c7a5e", bg: "#ddf5e8",
    name: "Aurora boreal", hint: "Mira el cielo de noche, desde las 22:00, en una zona exterior." },
  { id: "fuegos", icon: "fireworks", color: "#9b72cf", bg: "#f1eafd",
    name: "Fuegos artificiales", hint: "Mira los fuegos de las 21:00 en una zona exterior." },
  { id: "lluvia-maiz", icon: "corn", color: "#b97a08", bg: "#fff3d6",
    name: "Lluvia de maíz", hint: "Atrapa 12 maíces en una partida de Atrapa el maíz." },
  { id: "memoria", icon: "star", color: "#1b6ac9", bg: "#e3f1fd",
    name: "¡Qué memoria!", hint: "Completa la Memoria de la isla en la Cafetería." },
  { id: "memoria-perfecta", icon: "medal", color: "#6d4fa1", bg: "#f1eafd",
    name: "Memoria perfecta", hint: "Completa la Memoria de la isla en 9 intentos o menos." },
  { id: "disco-baile", icon: "note", color: "#7d54b8", bg: "#f1eafd",
    name: "¡A bailar en la disco!", hint: "Baila en la Discoteca, entrando desde la Plaza central." },
  { id: "duelista", icon: "medal", color: "#b01e4b", bg: "#ffe3ec",
    name: "¡Rey de la pista!", hint: "Gana un Concurso de baile en la Discoteca siguiendo las flechas al ritmo." },
  { id: "amigo-hielo", icon: "snow", color: "#2b84d8", bg: "#e3f1fd",
    name: "Amigo del hielo", hint: "Adopta un pingüino en la tienda de mascotas." },
  { id: "amigo-nocturno", icon: "aurora", color: "#3b2a6e", bg: "#e6def7",
    name: "Amigo nocturno", hint: "Adopta un búho en la tienda de mascotas." },
  { id: "faro", icon: "lighthouse", color: "#e63946", bg: "#ffe3e6",
    name: "Guardián del faro", hint: "Sube al mirador del Faro: de noche, la aurora y los fuegos se ven de lujo." },
  { id: "trineo", icon: "sled", color: "#2b84d8", bg: "#e3f1fd",
    name: "¡A toda velocidad!", hint: "Llega abajo en Desciende por la montaña, en la Montaña." },
  { id: "escondite", icon: "hide", color: "#1f6e4a", bg: "#dcf2e4",
    name: "¡Te encontré!", hint: "Gana una partida al Escondite en el Bosque nevado." },
  { id: "lector", icon: "book", color: "#8a5a2b", bg: "#f7ead2",
    name: "¡A leer!", hint: "Lee un cuento en el atril de la Biblioteca, en la Plaza central." },
  { id: "merienda", icon: "coffee", color: "#b95d08", bg: "#ffedd9",
    name: "¡A merendar!", hint: "Pide algo del menú de la Cafetería tocando la pizarra o el mostrador." },
  { id: "piloto", icon: "car", color: "#e63946", bg: "#ffe3e6",
    name: "Piloto de montaña", hint: "Llega a 400 metros en Coches de montaña, en la Pista de carreras." },
  { id: "galaxia", icon: "galaxy", color: "#6d4fa1", bg: "#efe7fb",
    name: "¡Hasta la galaxia!", hint: "Salta de plataforma en plataforma en el Faro y llega a la galaxia." },
  { id: "burbujas", icon: "cloud", color: "#2b84d8", bg: "#e3f1fd",
    name: "¡A la ducha!", hint: "Ducha a tu mascota en «Mi mascota»." },
  { id: "mimada", icon: "heart", color: "#e6396b", bg: "#ffe3ec",
    name: "Mascota mimada", hint: "Ten comida, limpieza, felicidad y energía de tu mascota en 75 o más a la vez." },
  { id: "muffins", icon: "coffee", color: "#b95d08", bg: "#ffedd9",
    name: "Camarero estrella", hint: "Sirve 12 muffins en una partida de Servir muffins, en la Cafetería." },
  { id: "carrera-mascotas", icon: "paw", color: "#14707a", bg: "#ddf3f5",
    name: "¡A volar!", hint: "Gana una partida de ¡Vuela, mascota! en el Parque." },
  { id: "peces-10", icon: "fish", color: "#14707a", bg: "#ddf3f5",
    name: "Pescador curioso", hint: "Pesca 10 especies distintas: míralas en la app Bestiario de tu PioMóvil." },
  { id: "peces-25", icon: "fish", color: "#2c7a5e", bg: "#ddf5e8",
    name: "Coleccionista de peces", hint: "Pesca 25 especies distintas de las 50 del Bestiario." },
  { id: "album-peces", icon: "fish", color: "#1b6ac9", bg: "#e3f1fd",
    name: "Bestiario completo", hint: "Pesca las 50 especies del Bestiario, hasta las legendarias." },
  { id: "mision-semanal", icon: "medal", color: "#7d54b8", bg: "#f1eafd",
    name: "Semana cumplida", hint: "Completa y reclama una misión semanal." },
  { id: "tiovivo", icon: "star", color: "#c2182f", bg: "#ffe3e6",
    name: "¡A dar vueltas!", hint: "Sube al tiovivo entre el Parque y la Plaza y completa una vuelta." },
  { id: "agente", icon: "star", color: "#274b63", bg: "#e3edf7",
    name: "Agente Pío", hint: "Busca los 4 dibujos del código, abre la entrada secreta del Refugio y supera la prueba de Muse." },
  { id: "caso-maiz", icon: "corn", color: "#b95d08", bg: "#ffedd9",
    name: "Detective del maizal", hint: "Resuelve el caso 1 de la Agencia Pío: El maíz desaparecido." },
  { id: "caso-faro", icon: "lighthouse", color: "#274b63", bg: "#e3edf7",
    name: "Señal del faro", hint: "Resuelve el caso 2 de la Agencia Pío: Luces en el Faro." },
  { id: "caso-tesoro", icon: "star", color: "#14707a", bg: "#ddf3f5",
    name: "Tesoro compartido", hint: "Resuelve el caso 3 de la Agencia Pío: El tesoro del Muelle." },
  { id: "caso-algodon", icon: "cloud", color: "#c2187a", bg: "#ffe3f1",
    name: "Nubes a salvo", hint: "Resuelve el caso 4 de la Agencia Pío: El algodón perdido." },
  { id: "caso-bola", icon: "note", color: "#7d54b8", bg: "#f1eafd",
    name: "Bola de espejos", hint: "Resuelve el caso 5 de la Agencia Pío: La bola de espejos." },
  { id: "caso-huellas", icon: "snow", color: "#2b84d8", bg: "#e3f1fd",
    name: "Huellas gigantes", hint: "Resuelve el caso 6 de la Agencia Pío: Huellas en la Montaña." },
  { id: "caso-biblioteca", icon: "book", color: "#8a5a2b", bg: "#f7ead2",
    name: "El libro que susurra", hint: "Resuelve el caso 7 de la Agencia Pío: El libro que susurra." },
  { id: "caso-reloj", icon: "medal", color: "#a86e04", bg: "#fff3d6",
    name: "Campana de la Plaza", hint: "Resuelve el caso 8 de la Agencia Pío: El reloj sin campana." },
  { id: "caso-caja", icon: "crown", color: "#6d4fa1", bg: "#efe7fb",
    name: "La gran caja fuerte", hint: "Resuelve el caso 9 de la Agencia Pío: La gran caja fuerte, la prueba final." },
  { id: "agente-legendario", icon: "medal", color: "#a86e04", bg: "#fff3d6",
    name: "Agente legendario", hint: "Resuelve los nueve casos de la Agencia Pío." }
];
var MISSION_DEFS = [
  { event: "fish", icon: "fish", goal: 3, reward: 25,
    text: "Pesca 3 peces en el estanque del Parque 🎣", unit: "peces pescados hoy" },
  { event: "race", icon: "flag", goal: 2, reward: 25,
    text: "Corre 2 carreras junto a la pista de hielo 🏁", unit: "carreras corridas hoy" },
  { event: "zones", icon: "tree", goal: 3, reward: 25,
    text: "Visita 3 zonas distintas de la isla 🗺️", unit: "zonas visitadas hoy" },
  { event: "dancePlaza", icon: "note", goal: 2, reward: 25,
    text: "Baila 2 veces en la Plaza 🎵", unit: "bailes en la Plaza hoy" },
  { event: "confetti", icon: "confetti", goal: 2, reward: 25,
    text: "Lanza confeti 2 veces 🎉", unit: "confetis lanzados hoy" },
  { event: "quick", icon: "chat", goal: 2, reward: 25,
    text: "Di 2 frases rápidas con 💬 Social", unit: "frases rápidas hoy" },
  { event: "wave", icon: "hand", goal: 2, reward: 25,
    text: "Saluda 2 veces a los pollitos 👋", unit: "saludos hoy" },
  { event: "skate", icon: "snow", goal: 1, reward: 25,
    text: "Patina en la pista de hielo, tras el Parque ❄️", unit: "patinajes hoy" },
  { event: "snowball", icon: "snowball", goal: 5, reward: 25,
    text: "Acierta 5 bolas de nieve a pollitos o bots ☃️", unit: "bolas acertadas hoy" },
  { event: "petcare", icon: "paw", goal: 3, reward: 25,
    text: "Cuida a tu mascota 3 veces: comer, caricias o trucos 🐾", unit: "cuidados hoy" },
  { event: "postcard", icon: "mail", goal: 1, reward: 25,
    text: "Envía una postal a un pollito 💌", unit: "postales enviadas hoy" },
  { event: "catch", icon: "corn", goal: 15, reward: 25,
    text: "Atrapa 15 maíces en Atrapa el maíz 🌽", unit: "maíces atrapados hoy" },
  { event: "memory", icon: "star", goal: 1, reward: 25,
    text: "Completa la Memoria de la isla en la Cafetería 🃏", unit: "memorias completadas hoy" },
  { event: "danceGame", icon: "note", goal: 1, reward: 25,
    text: "Baila en el Concurso de baile de la Discoteca 🪩", unit: "concursos bailados hoy" },
  { event: "sled", icon: "sled", goal: 2, reward: 25,
    text: "Desciende 2 veces por la montaña 🏔️", unit: "descensos hoy" },
  { event: "hide", icon: "hide", goal: 1, reward: 25,
    text: "Juega al Escondite en el Bosque nevado 🌲", unit: "escondites hoy" },
  { event: "car", icon: "car", goal: 1, reward: 25,
    text: "Conduce en Coches de montaña, en la Pista de carreras 🏎️", unit: "viajes en coche hoy" },
  { event: "sky", icon: "galaxy", goal: 1, reward: 25,
    text: "Salta hacia la galaxia desde el Faro 🚀", unit: "saltos al cielo hoy" },
  { event: "cafeDrink", icon: "coffee", goal: 1, reward: 25,
    text: "Tómate algo del menú de la Cafetería ☕", unit: "meriendas hoy" }
];
var WEEKLY_DEFS = [
  { event: "fish", icon: "fish", goal: 12, reward: 100,
    text: "Pesca 12 peces en el Parque 🎣", unit: "peces esta semana" },
  { event: "petcare", icon: "paw", goal: 10, reward: 100,
    text: "Cuida a tu mascota 10 veces: comer, ducha, juegos, caricias o trucos 🐾", unit: "cuidados esta semana" },
  { event: "zones", icon: "tree", goal: 8, reward: 100,
    text: "Visita 8 zonas distintas de la isla 🗺️", unit: "zonas esta semana" },
  { event: "danceGame", icon: "note", goal: 3, reward: 100,
    text: "Baila 3 veces en el Concurso de baile 🪩", unit: "concursos esta semana" },
  { event: "muffin", icon: "coffee", goal: 3, reward: 100,
    text: "Juega 3 partidas a Servir muffins en la Cafetería 🧁", unit: "partidas esta semana" },
  { event: "petrace", icon: "paw", goal: 3, reward: 100,
    text: "Corre 3 Carreras de mascotas en el Parque 🐾", unit: "carreras esta semana" },
  { event: "sky", icon: "galaxy", goal: 4, reward: 100,
    text: "Salta hacia la galaxia 4 veces desde el Faro 🚀", unit: "saltos esta semana" },
  { event: "car", icon: "car", goal: 4, reward: 100,
    text: "Conduce 4 veces en Coches de montaña 🏎️", unit: "viajes esta semana" },
  { event: "sled", icon: "sled", goal: 4, reward: 100,
    text: "Desciende 4 veces por la montaña 🏔️", unit: "descensos esta semana" },
  { event: "snowball", icon: "snowball", goal: 20, reward: 100,
    text: "Acierta 20 bolas de nieve ☃️", unit: "bolas esta semana" }
];
function stampDef(id) {
  for (var i = 0; i < STAMP_DEFS.length; i++) if (STAMP_DEFS[i].id === id) return STAMP_DEFS[i];
  return null;
}
function todayKeyOf(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}
function todayKey() { return todayKeyOf(new Date()); }
function dateFromKey(key) {
  var p = String(key || "").split("-");
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}
function fmtStampDate(key) {
  try {
    return dateFromKey(key).toLocaleDateString("es-ES",
      { day: "numeric", month: "short", year: "numeric" });
  } catch (e) { return key; }
}
function fmtMissionDate(key) {
  try {
    var s = dateFromKey(key).toLocaleDateString("es-ES",
      { weekday: "long", day: "numeric", month: "long" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  } catch (e) { return key; }
}
/* La misión rota por fecha de forma determinista: mismo día, mismo reto */
function todayMission() {
  var p = todayKey().split("-");
  var dayNum = Math.floor(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])) / 86400000);
  var idx = ((dayNum % MISSION_DEFS.length) + MISSION_DEFS.length) % MISSION_DEFS.length;
  return MISSION_DEFS[idx];
}
var stampsState = (function () {
  var raw = store.get("stamps", null);
  var st = { earned: {}, visited: [], mission: null };
  if (raw && typeof raw === "object") {
    var validDate = function (key) {
      if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
      var d = dateFromKey(key);
      return !isNaN(d.getTime()) && todayKeyOf(d) === key;
    };
    var cleanZones = function (list) {
      if (!Array.isArray(list)) return [];
      return list.filter(function (z, idx) {
        return list.indexOf(z) === idx &&
          (z === "plaza" || z === "tiendas" || z === "cafe" || z === "parque" || z === "pista" || z === "disco" ||
          z === "faro" || z === "montana" || z === "granja" || z === "bosque" || z === "biblioteca" || z === "circuito" || z === "playa" || z === "muelle");
      });
    };
    if (raw.earned && typeof raw.earned === "object" && !Array.isArray(raw.earned)) {
      Object.keys(raw.earned).forEach(function (id) {
        if (stampDef(id))
          st.earned[id] = validDate(raw.earned[id]) ? raw.earned[id] : "";
      });
    }
    st.visited = cleanZones(raw.visited);
    if (raw.mission && typeof raw.mission === "object" && validDate(raw.mission.date)) {
      st.mission = {
        date: raw.mission.date,
        progress: clamp(Math.floor(Number(raw.mission.progress) || 0), 0, 99),
        zones: cleanZones(raw.mission.zones),
        claimed: raw.mission.claimed === true
      };
    }
  }
  return st;
})();
function saveStamps() { store.set("stamps", stampsState); }
/* Si cambió el día, la misión empieza de cero (progreso y reclamo) */
function ensureMissionToday() {
  var key = todayKey();
  if (stampsState.mission && stampsState.mission.date === key) return;
  stampsState.mission = { date: key, progress: 0, zones: [], claimed: false };
  /* Si ya estás dentro y el reto es visitar zonas, la tuya cuenta */
  if (entered && todayMission().event === "zones" &&
      (me.zone === "plaza" || me.zone === "tiendas" || me.zone === "cafe" || me.zone === "parque" || me.zone === "pista" || me.zone === "disco" || me.zone === "faro" || me.zone === "faroInt" || me.zone === "montana" || me.zone === "granja" || me.zone === "bosque" || me.zone === "biblioteca" || me.zone === "circuito" || me.zone === "playa" || me.zone === "muelle"))
    stampsState.mission.zones.push(me.zone === "faroInt" ? "faro" : me.zone);
  saveStamps();
}
function missionProgressValue() {
  var def = todayMission();
  var v = def.event === "zones"
    ? stampsState.mission.zones.length
    : stampsState.mission.progress;
  return Math.min(def.goal, Math.max(0, v));
}
function missionClaimable() {
  ensureMissionToday();
  var def = todayMission();
  return !stampsState.mission.claimed && missionProgressValue() >= def.goal;
}

/* Misión semanal y álbum de peces: claves nuevas, sin tocar
   la misión del día ni los sellos guardados. */
function weekKeyOf(d) {
  var date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  var day = (date.getDay() + 6) % 7; /* lunes = 0 */
  date.setDate(date.getDate() - day);
  return todayKeyOf(date);
}
function todayWeeklyDef() {
  var p = weekKeyOf(new Date()).split("-");
  var weeks = Math.floor(Date.UTC(Number(p[0]), Number(p[1]) - 1,
    Number(p[2])) / (7 * 86400000));
  var idx = ((weeks % WEEKLY_DEFS.length) + WEEKLY_DEFS.length) %
    WEEKLY_DEFS.length;
  return WEEKLY_DEFS[idx];
}
var weeklyState = (function () {
  var raw = store.get("weeklyMission", null);
  if (raw && typeof raw === "object" &&
      typeof raw.week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.week))
    return { week: raw.week,
      progress: clamp(Math.floor(Number(raw.progress) || 0), 0, 999),
      zones: Array.isArray(raw.zones)
        ? raw.zones.filter(function (z) { return typeof z === "string"; }).slice(0, 20)
        : [],
      claimed: raw.claimed === true };
  return { week: "", progress: 0, zones: [], claimed: false };
})();
function saveWeekly() { store.set("weeklyMission", weeklyState); }
function ensureWeekly() {
  var key = weekKeyOf(new Date());
  if (weeklyState.week === key) return;
  weeklyState = { week: key, progress: 0, zones: [], claimed: false };
  saveWeekly();
}
function weeklyProgressValue() {
  ensureWeekly();
  var def = todayWeeklyDef();
  var v = def.event === "zones" ? weeklyState.zones.length
    : weeklyState.progress;
  return Math.min(def.goal, Math.max(0, v));
}
function weeklyClaimable() {
  ensureWeekly();
  return !weeklyState.claimed &&
    weeklyProgressValue() >= todayWeeklyDef().goal;
}
function weeklyProgressEvent(type, zoneId, amount) {
  ensureWeekly();
  var def = todayWeeklyDef();
  if (def.event !== type || weeklyState.claimed) return;
  var before = weeklyProgressValue();
  if (type === "zones") {
    if (zoneId && weeklyState.zones.indexOf(zoneId) < 0)
      weeklyState.zones.push(zoneId);
    weeklyState.progress = weeklyState.zones.length;
  } else {
    weeklyState.progress = Math.min(def.goal,
      weeklyState.progress + Math.max(1, Math.floor(amount) || 1));
  }
  var after = weeklyProgressValue();
  saveWeekly();
  if (before < def.goal && after >= def.goal) {
    queueToast("medal", "🗓️ ¡Misión semanal completada!",
      "Reclama tus " + maizAmount(def.reward) +
      " en la app Misiones de tu 📱 PioMóvil.", "stamp");
  }
  if ($("#missionsApp").classList.contains("show")) renderMissions();
}
/* ---------- Bestiario de peces: 50 especies 🐠 ----------
   Comunes, raras, épicas y legendarias, pescables en el
   estanque del Parque. El álbum se guarda en la misma clave
   de siempre («fishAlbum»): quien ya había pescado el
   pececito, el de colores, el dorado o la bota los conserva.
   La bota vieja sigue picando de invitada especial, fuera
   de las 50 especies. */
var FISH_RARITIES = {
  comun:      { label: "Común",      plural: "Comunes" },
  raro:       { label: "Raro",       plural: "Raros" },
  epico:      { label: "Épico",      plural: "Épicos" },
  legendario: { label: "Legendario", plural: "Legendarios" }
};
var FISH_DEFS = [
  /* Comunes (20) */
  { kind: "small", name: "Pececito", catchName: "un pececito", emoji: "🐟", maiz: 5, rarity: "comun", body: "#5db2f0", accent: "#2b84d8", pattern: "stripe" },
  { kind: "sardina", name: "Sardina plateada", catchName: "una sardina plateada", emoji: "🐟", maiz: 4, rarity: "comun", body: "#b8c9d9", accent: "#7d99ad", pattern: "stripe", shape: "long" },
  { kind: "boqueron", name: "Boquerón", catchName: "un boquerón", emoji: "🐟", maiz: 4, rarity: "comun", body: "#9fd0f5", accent: "#2b84d8", pattern: "plain", shape: "long" },
  { kind: "arenque", name: "Arenque", catchName: "un arenque", emoji: "🐟", maiz: 5, rarity: "comun", body: "#8fb8d8", accent: "#155aab", pattern: "bands", shape: "long" },
  { kind: "caballa", name: "Caballa", catchName: "una caballa", emoji: "🐟", maiz: 6, rarity: "comun", body: "#4fae9b", accent: "#1f6e5a", pattern: "bands" },
  { kind: "jurel", name: "Jurel", catchName: "un jurel", emoji: "🐟", maiz: 5, rarity: "comun", body: "#7cc7a8", accent: "#2c7a5e", pattern: "stripe" },
  { kind: "lisa", name: "Lisa", catchName: "una lisa", emoji: "🐟", maiz: 5, rarity: "comun", body: "#a8c8b8", accent: "#5b8a72", pattern: "plain" },
  { kind: "pez-limon", name: "Pez limón", catchName: "un pez limón", emoji: "🐠", maiz: 6, rarity: "comun", body: "#ffe066", accent: "#f5a623", pattern: "stripe" },
  { kind: "salmonete", name: "Salmonete", catchName: "un salmonete", emoji: "🐟", maiz: 7, rarity: "comun", body: "#ff9e7a", accent: "#e63946", pattern: "spots" },
  { kind: "lenguado", name: "Lenguado", catchName: "un lenguado", emoji: "🐟", maiz: 6, rarity: "comun", body: "#c9a876", accent: "#8a5a2b", pattern: "spots", shape: "flat" },
  { kind: "platija", name: "Platija", catchName: "una platija", emoji: "🐟", maiz: 5, rarity: "comun", body: "#b08968", accent: "#6e4a22", pattern: "spots", shape: "flat" },
  { kind: "merluza", name: "Merluza", catchName: "una merluza", emoji: "🐟", maiz: 7, rarity: "comun", body: "#aebfd0", accent: "#5b7d94", pattern: "plain", shape: "long" },
  { kind: "bacalao", name: "Bacalao", catchName: "un bacalao", emoji: "🐟", maiz: 7, rarity: "comun", body: "#8a9a7b", accent: "#4a5d3a", pattern: "spots" },
  { kind: "trucha", name: "Trucha arcoíris", catchName: "una trucha arcoíris", emoji: "🐟", maiz: 7, rarity: "comun", body: "#7ac7b8", accent: "#e6396b", pattern: "spots" },
  { kind: "carpa", name: "Carpa", catchName: "una carpa", emoji: "🐟", maiz: 6, rarity: "comun", body: "#d9a95c", accent: "#a86e04", pattern: "bands", shape: "round" },
  { kind: "perca", name: "Perca", catchName: "una perca", emoji: "🐟", maiz: 6, rarity: "comun", body: "#9bc53d", accent: "#4a7a1e", pattern: "bands" },
  { kind: "lucio", name: "Lucio", catchName: "un lucio", emoji: "🐟", maiz: 7, rarity: "comun", body: "#6a994e", accent: "#386641", pattern: "spots", shape: "long" },
  { kind: "anguila", name: "Anguila", catchName: "una anguila", emoji: "🐟", maiz: 7, rarity: "comun", body: "#5a7d5a", accent: "#2c4a2c", pattern: "plain", shape: "long" },
  { kind: "mero", name: "Mero", catchName: "un mero", emoji: "🐟", maiz: 7, rarity: "comun", body: "#a26769", accent: "#6d3b47", pattern: "spots", shape: "round" },
  { kind: "bonito", name: "Bonito", catchName: "un bonito", emoji: "🐟", maiz: 6, rarity: "comun", body: "#4a7ab5", accent: "#274b8f", pattern: "bands" },
  /* Raros (15) */
  { kind: "color", name: "Pez de colores", catchName: "un pez de colores", emoji: "🐠", maiz: 10, rarity: "raro", body: "#ff8fab", accent: "#2b84d8", pattern: "bands" },
  { kind: "payaso", name: "Pez payaso", catchName: "un pez payaso", emoji: "🐠", maiz: 12, rarity: "raro", body: "#ff8c42", accent: "#ffffff", pattern: "bands", shape: "round" },
  { kind: "cirujano", name: "Pez cirujano", catchName: "un pez cirujano", emoji: "🐠", maiz: 13, rarity: "raro", body: "#2b6fd8", accent: "#ffd93b", pattern: "stripe" },
  { kind: "angel", name: "Pez ángel", catchName: "un pez ángel", emoji: "🐠", maiz: 12, rarity: "raro", body: "#f2f2f2", accent: "#2b2b2b", pattern: "bands", shape: "round" },
  { kind: "mariposa", name: "Pez mariposa", catchName: "un pez mariposa", emoji: "🐠", maiz: 11, rarity: "raro", body: "#ffd93b", accent: "#2b2b2b", pattern: "bands", shape: "round" },
  { kind: "globo", name: "Pez globo", catchName: "un pez globo", emoji: "🐡", maiz: 12, rarity: "raro", body: "#f2c94c", accent: "#b97a08", pattern: "spots", shape: "round" },
  { kind: "mandarin", name: "Pez mandarín", catchName: "un pez mandarín", emoji: "🐠", maiz: 14, rarity: "raro", body: "#ff7b54", accent: "#2b84d8", pattern: "spots" },
  { kind: "leon", name: "Pez león", catchName: "un pez león", emoji: "🐠", maiz: 15, rarity: "raro", body: "#c65d3b", accent: "#7a2e1a", pattern: "bands" },
  { kind: "betta", name: "Pez betta", catchName: "un pez betta", emoji: "🐠", maiz: 15, rarity: "raro", body: "#7d54b8", accent: "#e6396b", pattern: "stripe" },
  { kind: "disco-pez", name: "Pez disco", catchName: "un pez disco", emoji: "🐠", maiz: 13, rarity: "raro", body: "#4fc3cf", accent: "#14707a", pattern: "spots", shape: "round" },
  { kind: "koi", name: "Koi", catchName: "un koi", emoji: "🐠", maiz: 14, rarity: "raro", body: "#ffffff", accent: "#e63946", pattern: "spots" },
  { kind: "guppy", name: "Guppy", catchName: "un guppy", emoji: "🐠", maiz: 9, rarity: "raro", body: "#ff6b9d", accent: "#c2185b", pattern: "stripe" },
  { kind: "tetra", name: "Tetra neón", catchName: "un tetra neón", emoji: "🐠", maiz: 9, rarity: "raro", body: "#35b6f0", accent: "#e63946", pattern: "stripe", shape: "long" },
  { kind: "loro", name: "Pez loro", catchName: "un pez loro", emoji: "🐠", maiz: 13, rarity: "raro", body: "#2ec4b6", accent: "#ff8fab", pattern: "bands" },
  { kind: "escorpion", name: "Pez escorpión", catchName: "un pez escorpión", emoji: "🐠", maiz: 12, rarity: "raro", body: "#8a5a44", accent: "#4a2e1e", pattern: "spots" },
  /* Épicos (10) */
  { kind: "atun-rojo", name: "Atún rojo", catchName: "un atún rojo", emoji: "🐟", maiz: 24, rarity: "epico", body: "#3a6ea5", accent: "#274b63", pattern: "bands" },
  { kind: "pez-espada", name: "Pez espada", catchName: "un pez espada", emoji: "🐟", maiz: 26, rarity: "epico", body: "#5b7d94", accent: "#274b63", pattern: "stripe", shape: "long" },
  { kind: "pez-vela", name: "Pez vela", catchName: "un pez vela", emoji: "🐟", maiz: 28, rarity: "epico", body: "#274b8f", accent: "#35b6f0", pattern: "bands", shape: "long" },
  { kind: "salmon-real", name: "Salmón real", catchName: "un salmón real", emoji: "🐟", maiz: 22, rarity: "epico", body: "#ff9e8a", accent: "#c65d4b", pattern: "spots" },
  { kind: "pez-luna", name: "Pez luna", catchName: "un pez luna", emoji: "🐠", maiz: 30, rarity: "epico", body: "#b8c9d9", accent: "#7d99ad", pattern: "spots", shape: "round" },
  { kind: "raya", name: "Raya moteada", catchName: "una raya moteada", emoji: "🐠", maiz: 24, rarity: "epico", body: "#8a7a9e", accent: "#ffffff", pattern: "spots", shape: "flat" },
  { kind: "martillo", name: "Tiburón martillo", catchName: "un tiburón martillo", emoji: "🦈", maiz: 32, rarity: "epico", body: "#7d99ad", accent: "#40566a", pattern: "plain" },
  { kind: "pez-remo", name: "Pez remo", catchName: "un pez remo", emoji: "🐟", maiz: 28, rarity: "epico", body: "#c0c8d0", accent: "#e63946", pattern: "stripe", shape: "long" },
  { kind: "esturion", name: "Esturión", catchName: "un esturión", emoji: "🐟", maiz: 26, rarity: "epico", body: "#6a7a6e", accent: "#38443c", pattern: "spots", shape: "long" },
  { kind: "morena", name: "Morena", catchName: "una morena", emoji: "🐟", maiz: 20, rarity: "epico", body: "#6a994e", accent: "#f2c94c", pattern: "spots", shape: "long" },
  /* Legendarios (5) */
  { kind: "golden", name: "Pez dorado", catchName: "¡el pez dorado!", emoji: "🌟🐠", maiz: 25, rarity: "legendario", body: "#ffd93b", accent: "#f5b921", pattern: "star" },
  { kind: "arcoiris", name: "Pez arcoíris", catchName: "un pez arcoíris", emoji: "🌈🐠", maiz: 60, rarity: "legendario", body: "#2ec4b6", accent: "#ff6b9d", pattern: "bands" },
  { kind: "koi-dorado", name: "Koi dorado", catchName: "un koi dorado", emoji: "🌟🐠", maiz: 65, rarity: "legendario", body: "#ffb52e", accent: "#ffffff", pattern: "spots" },
  { kind: "dragon-mar", name: "Dragón de mar", catchName: "un dragón de mar", emoji: "🐉🐠", maiz: 75, rarity: "legendario", body: "#7ed957", accent: "#2c7a1e", pattern: "spots", shape: "long" },
  { kind: "pez-unicornio", name: "Pez unicornio", catchName: "un pez unicornio", emoji: "🦄🐠", maiz: 90, rarity: "legendario", body: "#f2b8e6", accent: "#b388e6", pattern: "star" }
];
var BOOT_DEF = { kind: "boot", name: "Bota vieja", catchName: "una bota vieja",
  emoji: "🥾", maiz: 0, rarity: "boot" };
function fishDef(kind) {
  for (var i = 0; i < FISH_DEFS.length; i++)
    if (FISH_DEFS[i].kind === kind) return FISH_DEFS[i];
  return kind === "boot" ? BOOT_DEF : null;
}
var fishAlbum = (function () {
  var raw = store.get("fishAlbum", null), out = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    FISH_DEFS.concat([BOOT_DEF]).forEach(function (d) {
      var e = raw[d.kind];
      if (e && typeof e === "object")
        out[d.kind] = { count: cleanCount(e.count),
          best: cleanCount(e.best, 9999),
          first: typeof e.first === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(e.first) ? e.first : "" };
    });
  }
  return out;
})();
function fishSpeciesCount() {
  return FISH_DEFS.filter(function (d) {
    return fishAlbum[d.kind] && fishAlbum[d.kind].count > 0;
  }).length;
}
/* Apunta la captura en el bestiario y dice si es especie
   nueva. Los sellos de colección saltan a las 10, 25 y 50. */
function recordFishAlbum(kind, prize) {
  if (!fishDef(kind)) return false;
  var e = fishAlbum[kind] ||
    (fishAlbum[kind] = { count: 0, best: 0, first: todayKey() });
  var isNew = e.count === 0;
  e.count += 1;
  if (prize > e.best) e.best = prize;
  if (!e.first) e.first = todayKey();
  store.set("fishAlbum", fishAlbum);
  if (isNew && kind !== "boot") {
    var species = fishSpeciesCount();
    if (species >= 10) grantStamp("peces-10");
    if (species >= 25) grantStamp("peces-25");
    if (species >= FISH_DEFS.length) grantStamp("album-peces");
  }
  updateMissionIndicator();
  if ($("#bestiaryApp").classList.contains("show")) renderBestiary();
  return isNew;
}
/* App Misiones: la del día y la semanal, con su reclamo */
function renderMissions() {
  ensureMissionToday();
  ensureWeekly();
  $("#missionsMaiz").textContent = maizTotal;
  var def = todayMission();
  var progress = missionProgressValue();
  var claimed = stampsState.mission.claimed;
  var complete = progress >= def.goal;
  $("#missionIcon").innerHTML = iconSVG(def.icon);
  $("#missionDate").textContent = fmtMissionDate(stampsState.mission.date);
  $("#missionReward").innerHTML = "+" + maizAmountHTML(def.reward);
  $("#missionText").textContent = def.text;
  $("#missionFill").style.width = (def.goal ? progress / def.goal * 100 : 0) + "%";
  var bar = $("#missionProgress");
  bar.setAttribute("aria-valuemax", String(def.goal));
  bar.setAttribute("aria-valuenow", String(progress));
  $("#missionProgressLabel").textContent = claimed
    ? "Completada y recompensa reclamada ✓ Mañana habrá un reto nuevo."
    : complete
      ? "¡Completada! 🎉 Reclama tu recompensa cuando quieras."
      : progress + " de " + def.goal + " · " + def.unit;
  var claimBtn = $("#claimMissionBtn");
  claimBtn.disabled = claimed || !complete;
  claimBtn.classList.toggle("claimed", claimed);
  claimBtn.innerHTML = claimed
    ? "Recompensa reclamada ✓ ¡Vuelve mañana!"
    : complete
      ? "Reclamar +" + maizAmountHTML(def.reward)
      : "Completa la misión para reclamar +" + maizAmountHTML(def.reward);
  var wdef = todayWeeklyDef();
  var wprogress = weeklyProgressValue();
  var wclaimed = weeklyState.claimed;
  var wcomplete = wprogress >= wdef.goal;
  $("#weeklyIcon").innerHTML = iconSVG(wdef.icon);
  var monday = dateFromKey(weeklyState.week);
  var sunday = new Date(monday.getFullYear(), monday.getMonth(),
    monday.getDate() + 6);
  $("#weeklyDate").textContent = "Del " +
    monday.toLocaleDateString("es-ES", { day: "numeric", month: "long" }) +
    " al " + sunday.toLocaleDateString("es-ES",
      { day: "numeric", month: "long" });
  $("#weeklyReward").innerHTML = "+" + maizAmountHTML(wdef.reward);
  $("#weeklyText").textContent = wdef.text;
  $("#weeklyFill").style.width =
    (wdef.goal ? wprogress / wdef.goal * 100 : 0) + "%";
  var wbar = $("#weeklyProgress");
  wbar.setAttribute("aria-valuemax", String(wdef.goal));
  wbar.setAttribute("aria-valuenow", String(wprogress));
  $("#weeklyProgressLabel").textContent = wclaimed
    ? "Completada y recompensa reclamada ✓ La semana que viene habrá otra."
    : wcomplete
      ? "¡Completada! 🎉 Reclama tu recompensa cuando quieras."
      : wprogress + " de " + wdef.goal + " · " + wdef.unit;
  var wclaimBtn = $("#claimWeeklyBtn");
  wclaimBtn.disabled = wclaimed || !wcomplete;
  wclaimBtn.classList.toggle("claimed", wclaimed);
  wclaimBtn.innerHTML = wclaimed
    ? "Recompensa reclamada ✓"
    : wcomplete
      ? "Reclamar +" + maizAmountHTML(wdef.reward)
      : "Completa la misión semanal para reclamar +" +
        maizAmountHTML(wdef.reward);
}
function openMissions() {
  renderMissions();
  updateMissionIndicator();
  $("#missionsApp").classList.add("show");
  showInPhone("missionsApp", "missionsBtn");
  resetModalScroll("#missionsApp");
  $("#closeMissions").focus();
}
function closeMissions(keepPhone) {
  $("#missionsApp").classList.remove("show");
  hideFromPhone("missionsApp", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
/* App Bestiario: las 50 especies, con filtro por rareza.
   Las que faltan se ven en silueta, sin nombre. */
var bestiaryFilter = "todos";
function renderBestiary() {
  var got = fishSpeciesCount();
  $("#bestiaryCount").textContent = got + " de " + FISH_DEFS.length;
  $("#bestiaryFill").style.width = (got / FISH_DEFS.length * 100) + "%";
  var bar = $("#bestiaryProgress");
  bar.setAttribute("aria-valuemax", String(FISH_DEFS.length));
  bar.setAttribute("aria-valuenow", String(got));
  $("#bestiaryNote").textContent = got === FISH_DEFS.length
    ? "¡Bestiario completo! 🎣 Eres un pescador de leyenda."
    : fishCount > 0 && got === 0
      ? "Ya llevas " + fishCount + " peces pescados de antes: el bestiario empieza a contar desde ahora, sin inventar especies."
      : "Pesca en el estanque del Parque: comunes, raros, épicos y legendarios. Las siluetas son las especies que te faltan.";
  var filters = $("#bestiaryFilters");
  filters.innerHTML = "";
  [["todos", "Todos"], ["comun", "Comunes"], ["raro", "Raros"],
   ["epico", "Épicos"], ["legendario", "Legendarios"]].forEach(function (f) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bestiary-filter" + (bestiaryFilter === f[0] ? " active" : "");
    b.textContent = f[1];
    b.setAttribute("aria-pressed", bestiaryFilter === f[0] ? "true" : "false");
    b.addEventListener("click", function () {
      bestiaryFilter = f[0];
      renderBestiary();
      sfx("pop");
    });
    filters.appendChild(b);
  });
  var grid = $("#fishAlbumGrid");
  grid.innerHTML = "";
  var defs = FISH_DEFS.filter(function (d) {
    return bestiaryFilter === "todos" || d.rarity === bestiaryFilter;
  });
  if (bestiaryFilter === "todos") defs = defs.concat([BOOT_DEF]);
  defs.forEach(function (d) {
    var e = fishAlbum[d.kind];
    var has = !!(e && e.count > 0);
    var card = document.createElement("div");
    card.className = "fish-card rarity-" + d.rarity + (has ? "" : " locked");
    var art = document.createElement("div");
    art.className = "fish-art"; art.setAttribute("aria-hidden", "true");
    art.innerHTML = fishSVG(d.kind);
    var name = document.createElement("b");
    name.textContent = has ? d.name : "¿Qué será?";
    var tag = document.createElement("span");
    tag.className = "fish-rarity " +
      (d.rarity === "boot" ? "boot-tag" : d.rarity);
    tag.textContent = d.rarity === "boot" ? "Invitada especial"
      : FISH_RARITIES[d.rarity].label;
    var small = document.createElement("small");
    small.textContent = has
      ? "×" + e.count + (e.best ? " · mejor +" + e.best + " " + MAIZ_SYMBOL : "") +
        (e.first ? " · desde el " + fmtStampDate(e.first) : "")
      : d.rarity === "boot" ? "También pica, a veces…"
      : "Aún sin pescar · " + d.maiz + " " + MAIZ_SYMBOL;
    card.appendChild(art); card.appendChild(name);
    card.appendChild(tag); card.appendChild(small);
    grid.appendChild(card);
  });
}
function openBestiary() {
  renderBestiary();
  $("#bestiaryApp").classList.add("show");
  showInPhone("bestiaryApp", "bestiaryBtn");
  resetModalScroll("#bestiaryApp");
  $("#closeBestiary").focus();
}
function closeBestiary(keepPhone) {
  $("#bestiaryApp").classList.remove("show");
  hideFromPhone("bestiaryApp", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
/* Indicador discreto: 🌽 en el botón Menú y aviso en la opción */
function updateMissionIndicator() {
  var ready = missionClaimable() || weeklyClaimable();
  var badge = $("#menuBadge");
  if (badge) badge.classList.toggle("show", ready);
  var hint = $("#missionsMenuHint");
  if (hint) {
    hint.textContent = ready ? "¡Reclamar! " + MAIZ_SYMBOL
      : stampsState.mission.claimed ? "hecha hoy ✓ · semanal en curso"
      : "diaria y semanal";
    hint.classList.toggle("claimable", ready);
  }
  var missionsApp = $("#missionsBtn");
  if (missionsApp) missionsApp.classList.toggle("claimable", ready);
  var stampsHint = $("#stampsMenuHint");
  if (stampsHint) {
    var earned = STAMP_DEFS.filter(function (d) {
      return Object.prototype.hasOwnProperty.call(stampsState.earned, d.id);
    }).length;
    stampsHint.textContent = earned + " de " + STAMP_DEFS.length + " sellos";
  }
  var bestiaryHint = $("#bestiaryMenuHint");
  if (bestiaryHint)
    bestiaryHint.textContent = fishSpeciesCount() + " de " +
      FISH_DEFS.length + " peces";
  $("#menuBtn").title = ready
    ? "Abrir tu PioMóvil · ¡La recompensa de tu misión te espera en la app Misiones!"
    : "Abrir tu PioMóvil";
}
/* Aviso festivo en cola: uno tras otro, sin bloquear el juego */
var toastQueue = [], toastShowing = false;
function queueToast(icon, title, sub, sound) {
  toastQueue.push({ icon: icon, title: title, sub: sub, sound: sound });
  pumpToast();
}
function pumpToast() {
  if (toastShowing || !toastQueue.length) return;
  toastShowing = true;
  var item = toastQueue.shift();
  var el = $("#stampToast");
  el.innerHTML = "";
  var medal = document.createElement("span");
  medal.className = "toast-medal";
  medal.setAttribute("aria-hidden", "true");
  medal.innerHTML = icoSpan(item.icon);
  var box = document.createElement("div");
  var t = document.createElement("div");
  t.className = "toast-title"; t.textContent = item.title;
  var s = document.createElement("div");
  s.className = "toast-sub"; s.textContent = item.sub;
  box.appendChild(t); box.appendChild(s);
  el.appendChild(medal); el.appendChild(box);
  el.classList.add("show");
  if (item.sound) sfx(item.sound);
  setTimeout(function () {
    el.classList.remove("show");
    setTimeout(function () { toastShowing = false; pumpToast(); }, 340);
  }, 3400);
}
function grantStamp(id, retro) {
  if (Object.prototype.hasOwnProperty.call(stampsState.earned, id)) return false;
  var def = stampDef(id);
  if (!def) return false;
  /* Los conseguidos antes de existir el álbum no llevan fecha inventada */
  stampsState.earned[id] = retro ? "" : todayKey();
  saveStamps();
  if (!retro) {
    /* El premio se suma una sola vez: el sello ya quedó guardado
       arriba, así que recargar nunca lo vuelve a pagar. Los
       sellos retroactivos (de antes del álbum) no pagan. */
    awardMaiz(STAMP_REWARD);
    queueToast(def.icon, "🏅 ¡Sello conseguido! +" + maizAmount(STAMP_REWARD),
      "«" + def.name + "» ya está en tu álbum de sellos.", "stamp");
  }
  if ($("#stamps").classList.contains("show")) renderStamps();
  return true;
}
function missionProgressEvent(type, zoneId, amount) {
  ensureMissionToday();
  weeklyProgressEvent(type, zoneId, amount);
  var def = todayMission();
  if (def.event !== type || stampsState.mission.claimed) return;
  var before = missionProgressValue();
  if (type === "zones") {
    if (zoneId && stampsState.mission.zones.indexOf(zoneId) < 0)
      stampsState.mission.zones.push(zoneId);
    stampsState.mission.progress = stampsState.mission.zones.length;
  } else {
    stampsState.mission.progress = Math.min(def.goal,
      stampsState.mission.progress + Math.max(1, Math.floor(amount) || 1));
  }
  var after = missionProgressValue();
  saveStamps();
  updateMissionIndicator();
  if ($("#missionsApp").classList.contains("show")) renderMissions();
  if (before < def.goal && after >= def.goal) {
    queueToast("medal", "🎯 ¡Misión del día completada!",
      "Reclama tus " + maizAmount(def.reward) + " en la app Misiones de tu 📱 PioMóvil.", "stamp");
  }
}
/* Todo lo que puede dar un sello o avanzar la misión pasa por aquí */
function stampEvent(type, data) {
  data = data || {};
  ensureMissionToday();
  if (type === "fish") {
    grantStamp("primer-pez");
    if (data.kind === "golden") grantStamp("pez-dorado");
    missionProgressEvent("fish");
  } else if (type === "race") {
    if (data.place === 1) grantStamp("campeon");
    if (data.place >= 1 && data.place <= 3) grantStamp("podio");
    missionProgressEvent("race");
  } else if (type === "catch") {
    if ((data.caught || 0) >= 12) grantStamp("lluvia-maiz");
    missionProgressEvent("catch", null, data.caught || 0);
  } else if (type === "memory") {
    grantStamp("memoria");
    if ((data.moves || 99) <= 9) grantStamp("memoria-perfecta");
    missionProgressEvent("memory");
  } else if (type === "zone") {
    /* El interior cuenta como Faro, no como zona extra */
    if (data.zone === "faroInt") data.zone = "faro";
    if (data.zone === "tienda" || data.zone === "mascotasInt") data.zone = "tiendas";
    /* Cuentan las zonas de la isla; tu nido es tu casa */
    if (data.zone === "plaza" || data.zone === "tiovivo" || data.zone === "tiendas" || data.zone === "cafe" ||
        data.zone === "parque" || data.zone === "pista" || data.zone === "disco" ||
        data.zone === "faro" || data.zone === "montana" || data.zone === "granja" ||
        data.zone === "bosque" || data.zone === "biblioteca" ||
        data.zone === "circuito" || data.zone === "playa" || data.zone === "muelle" ||
        data.zone === "refugio") {
      if (data.zone === "faro") grantStamp("faro");
      if (stampsState.visited.indexOf(data.zone) < 0) {
        stampsState.visited.push(data.zone);
        saveStamps();
      }
      if (stampsState.visited.length >= 8) grantStamp("explorador");
      missionProgressEvent("zones", data.zone);
    }
  } else if (type === "wave") {
    grantStamp("saludo");
    missionProgressEvent("wave");
  } else if (type === "dance") {
    grantStamp("baile");
    if (data.zone === "disco") grantStamp("disco-baile");
    if (data.zone === "plaza") missionProgressEvent("dancePlaza");
  } else if (type === "carousel") {
    grantStamp("tiovivo");
  } else if (type === "sled") {
    if (data.finished) grantStamp("trineo");
    missionProgressEvent("sled");
  } else if (type === "hide") {
    if (data.win) grantStamp("escondite");
    missionProgressEvent("hide");
  } else if (type === "danceGame") {
    if (data.win) grantStamp("duelista");
    missionProgressEvent("danceGame");
  } else if (type === "heart") {
    grantStamp("corazon");
  } else if (type === "confetti") {
    grantStamp("confeti");
    missionProgressEvent("confetti");
  } else if (type === "quick") {
    grantStamp("frase");
    missionProgressEvent("quick");
  } else if (type === "sit") {
    if (data.zone === "cafe") grantStamp("cafe");
  } else if (type === "buy") {
    grantStamp("compra");
  } else if (type === "book") {
    grantStamp("lector");
  } else if (type === "slots") {
    if (data.count >= 7) grantStamp("look");
  } else if (type === "missionClaim") {
    grantStamp("mision");
  } else if (type === "pet") {
    grantStamp("mascota");
    if (data.kind === "penguin") grantStamp("amigo-hielo");
    if (data.kind === "owl") grantStamp("amigo-nocturno");
  } else if (type === "nest") {
    grantStamp("nido");
  } else if (type === "skate") {
    grantStamp("patinaje");
    missionProgressEvent("skate");
  } else if (type === "snowball") {
    grantStamp("bola-nieve");
    if ((data.hits || 0) >= 15) grantStamp("guerra-nieve");
    missionProgressEvent("snowball");
  } else if (type === "friend") {
    grantStamp("amigo");
  } else if (type === "postcard") {
    grantStamp("postal");
    if (data.sent) missionProgressEvent("postcard");
  } else if (type === "seasonal") {
    grantStamp("temporada");
  } else if (type === "petcare") {
    if (data.fed) grantStamp("cuidador");
    if (data.shower) grantStamp("burbujas");
    if (data.mimada) grantStamp("mimada");
    missionProgressEvent("petcare");
  } else if (type === "pettrick") {
    if ((data.distinct || 0) >= 3) grantStamp("trucos");
    missionProgressEvent("petcare");
  } else if (type === "cafeDrink") {
    grantStamp("merienda");
    missionProgressEvent("cafeDrink");
  } else if (type === "car") {
    if ((data.distance || 0) >= 400) grantStamp("piloto");
    missionProgressEvent("car");
  } else if (type === "sky") {
    if (data.reached) grantStamp("galaxia");
    missionProgressEvent("sky");
  } else if (type === "muffin") {
    if ((data.served || 0) >= 12) grantStamp("muffins");
    missionProgressEvent("muffin");
  } else if (type === "petrace") {
    if (data.win) grantStamp("carrera-mascotas");
    missionProgressEvent("petrace");
  } else if (type === "weeklyClaim") {
    grantStamp("mision-semanal");
  } else if (type === "aurora") {
    grantStamp("aurora");
  } else if (type === "fireworks") {
    grantStamp("fuegos");
  }
  saveStamps();
  updateMissionIndicator();
  if ($("#stamps").classList.contains("show")) renderStamps();
  if ($("#missionsApp").classList.contains("show")) renderMissions();
}
function renderStamps() {
  $("#stampsMaiz").textContent = maizTotal;
  var earnedCount = STAMP_DEFS.filter(function (d) {
    return Object.prototype.hasOwnProperty.call(stampsState.earned, d.id);
  }).length;
  $("#albumCount").textContent = earnedCount + " de " + STAMP_DEFS.length + " sellos";
  $("#albumFill").style.width = (earnedCount / STAMP_DEFS.length * 100) + "%";
  var albumBar = $("#albumProgress");
  albumBar.setAttribute("aria-valuemax", String(STAMP_DEFS.length));
  albumBar.setAttribute("aria-valuenow", String(earnedCount));
  var grid = $("#stampGrid");
  grid.innerHTML = "";
  STAMP_DEFS.forEach(function (d) {
    var earned = Object.prototype.hasOwnProperty.call(stampsState.earned, d.id);
    var date = earned ? stampsState.earned[d.id] : "";
    var card = document.createElement("div");
    card.className = "stamp-card " + (earned ? "earned" : "locked");
    var medal = document.createElement("div");
    medal.className = "stamp-medal";
    medal.style.setProperty("--stamp", d.color);
    if (earned) medal.style.background = d.bg;
    medal.setAttribute("aria-hidden", "true");
    medal.innerHTML = icoSpan(d.icon) +
      (earned ? '<span class="stamp-check">✓</span>' : "");
    var name = document.createElement("div");
    name.className = "stamp-name"; name.textContent = d.name;
    var hint = document.createElement("p");
    hint.className = "stamp-hint"; hint.textContent = d.hint;
    var status = document.createElement("span");
    status.className = "stamp-status";
    status.textContent = earned
      ? (date ? "✓ " + fmtStampDate(date) : "✓ Conseguido")
      : "Pendiente";
    card.appendChild(medal);
    card.appendChild(name);
    card.appendChild(hint);
    card.appendChild(status);
    grid.appendChild(card);
  });
}
function openStamps() {
  renderStamps();
  updateMissionIndicator();
  $("#stamps").classList.add("show");
  showInPhone("stamps", "stampsBtn");
  resetModalScroll("#stamps");
  $("#closeStamps").focus();
}
function closeStamps(keepPhone) {
  $("#stamps").classList.remove("show");
  hideFromPhone("stamps", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
function claimMission() {
  ensureMissionToday();
  var def = todayMission();
  /* Una sola vez: si ya está reclamada o no está completa, no paga */
  if (stampsState.mission.claimed || missionProgressValue() < def.goal) {
    renderMissions();
    updateMissionIndicator();
    return;
  }
  /* Se marca reclamada y se guarda ANTES de sumar: ni recargar ni
     tocar dos veces puede duplicar la recompensa */
  stampsState.mission.claimed = true;
  saveStamps();
  updateMissionIndicator();
  awardMaiz(def.reward, false, $("#claimMissionBtn"));
  stampEvent("missionClaim");
  renderMissions();
  updateMissionIndicator();
}
$("#stampsBtn").addEventListener("click", openStamps);
$("#closeStamps").addEventListener("click", closeStamps);
$("#stamps").addEventListener("click", function (e) { if (e.target === this) closeStamps(); });
$("#claimMissionBtn").addEventListener("click", claimMission);
function claimWeekly() {
  ensureWeekly();
  var def = todayWeeklyDef();
  if (weeklyState.claimed || weeklyProgressValue() < def.goal) {
    renderMissions(); updateMissionIndicator(); return;
  }
  /* Marcada y guardada antes de sumar: una sola vez */
  weeklyState.claimed = true;
  saveWeekly();
  awardMaiz(def.reward, true, $("#claimWeeklyBtn"));
  stampEvent("weeklyClaim");
  sfx("fanfare");
  setTimeout(function () { sfx("coin"); }, 650);
  renderMissions();
  updateMissionIndicator();
}
$("#claimWeeklyBtn").addEventListener("click", claimWeekly);
$("#missionsBtn").addEventListener("click", openMissions);
$("#closeMissions").addEventListener("click", closeMissions);
$("#missionsApp").addEventListener("click", function (e) { if (e.target === this) closeMissions(); });
$("#bestiaryBtn").addEventListener("click", openBestiary);
$("#closeBestiary").addEventListener("click", closeBestiary);
$("#bestiaryApp").addEventListener("click", function (e) { if (e.target === this) closeBestiary(); });
/* Lo ya conseguido antes de que existiera el álbum entra sin aviso
   y sin fecha inventada: nadie pierde lo que ya había hecho */
if (fishCount > 0) grantStamp("primer-pez", true);
if (bestFish && bestFish.maiz >= 25) grantStamp("pez-dorado", true); /* dorado = 25; el de colores (10) no cuenta */
if (raceWins > 0) { grantStamp("campeon", true); grantStamp("podio", true); }
if (ownedItems.length > 0) grantStamp("compra", true);
if (accsNames(me.accs).length >= 6) grantStamp("look", true);
if (Object.keys(petsState.owned).length > 0) grantStamp("mascota", true);
Object.keys(petsState.owned).forEach(function (id) {
  var kd = petDef(id) && petDef(id).kind;
  if (kd === "penguin") grantStamp("amigo-hielo", true);
  if (kd === "owl") grantStamp("amigo-nocturno", true);
});
if (nestState.owned.length > 2) grantStamp("nido", true);
ensureMissionToday();
updateMissionIndicator();
var keys = {};

var worldEl = $("#world"), stageEl = $("#stage"), actorsEl = $("#actors"), particlesEl = $("#particles");
/* Teclado móvil: se recuerda el alto completo sin teclado.
   Al abrirlo, la escena conserva ese tamaño y solo la barra
   de chat sube por encima del teclado (ver updateViewportHeight). */
var stableViewportH = window.innerHeight;
var stableViewportW = window.innerWidth;
var keyboardOpen = false, keyboardInset = 0, keyboardShift = 0;
var fitQueued = false;
function fitScenery() {
  if (updateViewportHeight()) return; /* teclado: no recalcular la sala */
  if (fitQueued) return;
  fitQueued = true;
  requestAnimationFrame(function () {
    fitQueued = false;
    if (keyboardOpen) return;
    var r = worldEl.getBoundingClientRect();
    if (!r.width || !r.height) return;
    layoutRoom(me.zone);
  });
}
window.addEventListener("resize", fitScenery);
window.addEventListener("orientationchange", function () {
  setTimeout(function () { updateViewportHeight(true); fitScenery(); }, 80);
  setTimeout(function () { updateViewportHeight(true); fitScenery(); }, 350);
});
if (window.visualViewport)
  window.visualViewport.addEventListener("resize", fitScenery);


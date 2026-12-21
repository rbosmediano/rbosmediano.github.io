/* Wolf Valley — configuración: roles, reparto y textos.
   Script clásico (sin módulos ES) por compatibilidad con la vista previa.
   También se puede cargar desde Node para los tests de reglas. */
(function (global) {
  "use strict";

  var VERSION = "v0.7.3";
  /* Página pública del juego: el QR y el enlace de unión del lobby
     apuntan aquí con ?sala=CODIGO, se abra desde donde se abra. */
  var JOIN_BASE_URL = "https://rbosmediano.github.io/wolf-valley/";
  var MIN_PLAYERS = 4;
  var MAX_PLAYERS = 12;

  var ROLES = {
    lobo: {
      id: "lobo", name: "Lobo", team: "lobos",
      goal: "Objetivo: igualar en número al pueblo sin que os descubran.",
      desc: "De noche vais a un lugar y solo podéis cazar a quien esté allí. Al entrar sabréis quién está. También elegís el sabotaje.",
      wake: "Lobos… despertad. Elegid a vuestra presa en silencio.",
      sleep: "Lobos, volved a dormir. Que nadie os haya visto."
    },
    vidente: {
      id: "vidente", name: "Vidente", team: "pueblo",
      goal: "Objetivo: descubrir a los lobos y guiar al pueblo sin delatarte.",
      desc: "Cada noche eliges a una persona: sabrás si es lobo o dónde estuvo.",
      wake: "Vidente… despierta. Mira a quien quieras conocer.",
      sleep: "Vidente, vuelve a dormir. Guarda bien tu secreto."
    },
    bruja: {
      id: "bruja", name: "Bruja", team: "pueblo",
      goal: "Objetivo: usar tus dos pociones en el momento justo.",
      desc: "Decides antes de la caza: si atacan a alguien, ¿lo salvas? Y si preparas tu veneno, se usará. Cada poción, una sola vez.",
      wake: "Bruja… despierta. Tus pociones te esperan.",
      sleep: "Bruja, vuelve a dormir."
    },
    cazador: {
      id: "cazador", name: "Cazador", team: "pueblo",
      goal: "Objetivo: si caes, llevarte a un lobo contigo.",
      desc: "De noche duermes o haces una tarea. Si mueres, puedes disparar a un jugador vivo.",
      wake: "", sleep: ""
    },
    protector: {
      id: "protector", name: "Protector", team: "pueblo",
      goal: "Objetivo: guardar cada noche a quien los lobos quieren cazar.",
      desc: "Cada noche guardas a una persona o el lugar al que vas. No repitas dos noches seguidas.",
      wake: "Protector… despierta. Elige a quién vas a proteger esta noche.",
      sleep: "Protector, vuelve a dormir."
    },
    aldeano: {
      id: "aldeano", name: "Aldeano", team: "pueblo",
      goal: "Objetivo: debatir, sospechar y votar bien.",
      desc: "De noche duermes en casa o haces una tarea en un lugar. De día investigas, sospechas y votas.",
      wake: "", sleep: ""
    }
  };

  /* Reparto exacto según número de jugadores con rol (4 a 12). */
  var COMPOSITIONS = {
    4:  { lobo: 1, vidente: 1, aldeano: 2 },
    5:  { lobo: 1, vidente: 1, bruja: 1, aldeano: 2 },
    6:  { lobo: 1, vidente: 1, bruja: 1, cazador: 1, aldeano: 2 },
    7:  { lobo: 2, vidente: 1, bruja: 1, cazador: 1, aldeano: 2 },
    8:  { lobo: 2, vidente: 1, bruja: 1, cazador: 1, protector: 1, aldeano: 2 },
    9:  { lobo: 2, vidente: 1, bruja: 1, cazador: 1, protector: 1, aldeano: 3 },
    10: { lobo: 3, vidente: 1, bruja: 1, cazador: 1, protector: 1, aldeano: 3 },
    11: { lobo: 3, vidente: 1, bruja: 1, cazador: 1, protector: 1, aldeano: 4 },
    12: { lobo: 3, vidente: 1, bruja: 1, cazador: 1, protector: 1, aldeano: 5 }
  };

  /* Orden de actuación nocturna. */
  var NIGHT_ORDER = ["protector", "lobo", "vidente", "bruja"];

  /* Tiempos de acción en segundos. El reloj de cada fase arranca
     cuando el narrador termina de hablar (app.js), así que estos
     valores son tiempo para actuar, no para escuchar. El reparto no
     tiene temporizador: se espera a que todos toquen «Entendido». */
  var TIMERS = {
    reveal: 0,       /* sin reloj: cada uno mira su carta sin prisa */
    countdown: 3,    /* cuenta atrás dramática antes de la noche */
    nightStep: 45,   /* noche clásica secuencial, por rol */
    nightRound1: 45, /* Medianoche: mapa (dormir o lugar) + movimiento privado */
    nightGame: 40,   /* Minijuego: tarea, dormir o caza, todos ocupados */
    nightRound2: 10, /* Último movimiento: solo esperar, nadie actúa */
    dawn: 7,         /* leer el amanecer tras la narración */
    cinematic: 4,    /* pausa con el nombre de quien ha caído */
    revealCard: 5,   /* carta girada o identidad sellada */
    investigate: 35, /* investigación diurna antes del debate */
    verdict: 6,      /* leer el veredicto */
    debateDefault: 90,
    sospecha: 30,    /* marcar en silencio a quién crees lobo */
    acusacion: 30,   /* señalar a una persona para que hable */
    interrogation: 0, /* el acusado habla sin tiempo; su botón Listo cierra */
    vote: 45,
    runoff: 30,
    hunter: 30,
    lastWords: 25
  };

  /* Ritmo de la partida: multiplica los tiempos de acción, debate y
     votación. Nunca recorta la narración. */
  var PACES = {
    tranquilo: { id: "tranquilo", label: "Tranquilo", factor: 1.4 },
    normal:    { id: "normal",    label: "Normal",    factor: 1 },
    rapido:    { id: "rapido",    label: "Rápido",    factor: 0.65 }
  };

  /* Zonas de casa del modo clásico (huellas). En «Secretos en el
     mapa» la casa de cada jugador está junto a un lugar público. */
  var ZONES = [
    { id: "rio",    name: "Río",    icon: "rio" },
    { id: "bosque", name: "Bosque", icon: "bosque" },
    { id: "molino", name: "Molino", icon: "molino" },
    { id: "colina", name: "Colina", icon: "colina" }
  ];

  /* Lugares del valle de noche. Casa propia es privada y segura;
     los lugares públicos dan tarea, testigos y pruebas. La casa de
     cada jugador está junto a uno de los cinco lugares públicos:
     esa es su zona cuando una prueba apunta a una zona. */
  /* Cada lugar tiene dos minijuegos de tarea que se alternan por
     noche: nunca toca el mismo dos noches seguidas en ese lugar.
     Dormir en casa es siempre el mismo. */
  var PLACES = [
    { id: "casa",    name: "Casa propia", icon: "casa",
      task: "Dormir · respira con la luna",
      tasks: [{ id: "dormir", name: "Respira con la luna" }] },
    { id: "plaza",   name: "Plaza",       icon: "plaza",
      task: "Faroles o banderines",
      tasks: [{ id: "plaza", name: "Encender faroles" },
              { id: "plaza2", name: "Ordenar banderines" }] },
    { id: "pozo",    name: "Pozo",        icon: "pozo",
      task: "Cubos o polea",
      tasks: [{ id: "pozo", name: "Llenar cubos" },
              { id: "pozo2", name: "Subir la polea" }] },
    { id: "mercado", name: "Mercado",     icon: "mercado",
      task: "Monedas o báscula",
      tasks: [{ id: "mercado", name: "Memoria de monedas" },
              { id: "mercado2", name: "Pesar la mercancía" }] },
    { id: "iglesia", name: "Iglesia",     icon: "iglesia",
      task: "Velas o campana",
      tasks: [{ id: "iglesia", name: "Encender velas" },
              { id: "iglesia2", name: "Tocar la campana" }] },
    { id: "molino",  name: "Molino",      icon: "molino",
      task: "Rueda o sacos",
      tasks: [{ id: "molino", name: "Girar la rueda" },
              { id: "molino2", name: "Recoger sacos" }] }
  ];
  var PUBLIC_PLACES = PLACES.filter(function (p) { return p.id !== "casa"; });

  /* Estilos de caza de la manada: cada uno paga un precio. En empate
     de votos de estilo gana, en este orden: sigilosa, engañosa,
     brutal (el orden de esta lista). */
  var HUNT_STYLES = [
    { id: "sigilosa", name: "Sigilosa", icon: "eyeOff",
      desc: "Pista débil: quien sobreviva en el lugar solo verá una sombra entre dos zonas." },
    { id: "enganosa", name: "Engañosa", icon: "huella",
      desc: "Prueba falsa hacia vuestro destino mayoritario. Un testigo recibe una pista verdadera parcial." },
    { id: "brutal", name: "Brutal", icon: "lobo",
      desc: "La víctima no susurra ni usa últimas palabras. Pero deja prueba clara y los testigos saben la zona de un lobo." }
  ];

  /* Sabotajes de la manada (votados en Medianoche, no dos
     noches seguidas). Se anuncian al amanecer. */
  var SABOTAGES = [
    { id: "faroles", name: "Apagar faroles", icon: "farol",
      desc: "Hoy las investigaciones son más débiles." },
    { id: "mercado", name: "Cerrar mercado", icon: "mercado",
      desc: "Hoy guardar silencio no da ficha extra de sospecha." },
    { id: "campana", name: "Campana falsa", icon: "campana",
      desc: "Hoy el debate dura 30 segundos menos." }
  ];

  /* Investigación diurna tras una muerte nocturna. */
  var INVESTIGATIONS = [
    { id: "lugar", name: "Examinar el lugar", icon: "interrogatorio",
      desc: "Pista según el estilo de caza." },
    { id: "testigos", name: "Preguntar a testigos", icon: "vidente",
      desc: "Si alguien vio algo, sabrás quién fue." },
    { id: "autopsia", name: "Autopsia", icon: "prueba",
      desc: "2 autopsias desellan la identidad. Sabrás su bando." },
    { id: "silencio", name: "Guardar silencio", icon: "silencio",
      desc: "+1 ficha de sospecha hoy." }
  ];

  /* Susurros de los fantasmas: frases cerradas, sin filtrar roles. */
  var WHISPERS = ["Cuidado", "No confíes", "Confía", "Mira a tu lado"];

  /* Poderes de últimas palabras: quien cae elige uno. */
  var LAST_WORD_POWERS = [
    { id: "maldecir", name: "Maldecir", icon: "maldicion",
      desc: "Alguien recibe +2 sospecha hoy." },
    { id: "bendecir", name: "Bendecir", icon: "protector",
      desc: "Alguien gana un escudo que cancela 2 sospecha hoy." },
    { id: "acusar", name: "Acusar", icon: "sospecha",
      desc: "Marca final: +2 sospecha mañana." },
    { id: "callar", name: "Callar", icon: "silencio",
      desc: "Sin poder. El silencio también habla." }
  ];

  var AVATAR_COLORS = [
    "#c8553d", "#588157", "#3d5a80", "#bc6c25", "#7f5539", "#606c38",
    "#9d4edd", "#0077b6", "#ef476f", "#06d6a0", "#e07a5f", "#577590"
  ];

  var BOT_NAMES = ["Luna", "Bruno", "Carmen", "Diego", "Elena", "Fabio",
    "Gala", "Hugo", "Irene", "Jorge", "Kira", "Mateo"];

  var config = {
    VERSION: VERSION,
    JOIN_BASE_URL: JOIN_BASE_URL,
    MIN_PLAYERS: MIN_PLAYERS,
    MAX_PLAYERS: MAX_PLAYERS,
    ROLES: ROLES,
    COMPOSITIONS: COMPOSITIONS,
    NIGHT_ORDER: NIGHT_ORDER,
    TIMERS: TIMERS,
    PACES: PACES,
    ZONES: ZONES,
    PLACES: PLACES,
    PUBLIC_PLACES: PUBLIC_PLACES,
    HUNT_STYLES: HUNT_STYLES,
    SABOTAGES: SABOTAGES,
    INVESTIGATIONS: INVESTIGATIONS,
    WHISPERS: WHISPERS,
    LAST_WORD_POWERS: LAST_WORD_POWERS,
    AVATAR_COLORS: AVATAR_COLORS,
    BOT_NAMES: BOT_NAMES
  };

  global.Lobo = global.Lobo || {};
  global.Lobo.config = config;
  if (typeof module !== "undefined" && module.exports) module.exports = config;
})(typeof window !== "undefined" ? window : globalThis);

/* Wolf Valley — configuración: roles, reparto y textos.
   Script clásico (sin módulos ES) por compatibilidad con la vista previa.
   También se puede cargar desde Node para los tests de reglas. */
(function (global) {
  "use strict";

  var VERSION = "v0.8.6";
  var MIN_PLAYERS = 4;
  var MAX_PLAYERS = 12;

  var ROLES = {
    lobo: {
      id: "lobo", name: "Lobo", team: "lobos",
      goal: "Objetivo: igualar en número al pueblo sin que os descubran.",
      desc: "De noche no podéis dormir en casa: salís a un lugar y solo podéis cazar a quien esté allí. Al entrar sabréis quién está. También elegís el sabotaje.",
      tip: "Consejo: sal a un lugar y finge tu tarea. Solo cazas a quien esté allí.",
      wake: "Lobos… despertad. Elegid a vuestra presa en silencio.",
      sleep: "Lobos, volved a dormir. Que nadie os haya visto."
    },
    vidente: {
      id: "vidente", name: "Vidente", team: "pueblo",
      goal: "Objetivo: descubrir a los lobos y guiar al pueblo sin delatarte.",
      desc: "Cada noche eliges a una persona: sabrás si es lobo o dónde estuvo.",
      tip: "Consejo: mira a alguien cada noche y guarda lo que sepas.",
      wake: "Vidente… despierta. Mira a quien quieras conocer.",
      sleep: "Vidente, vuelve a dormir. Guarda bien tu secreto."
    },
    bruja: {
      id: "bruja", name: "Bruja", team: "pueblo",
      goal: "Objetivo: usar tus dos pociones en el momento justo.",
      desc: "Decides antes de la caza: si atacan a alguien, ¿lo salvas? Y si preparas tu veneno, se usará. Cada poción, una sola vez.",
      tip: "Consejo: decide antes de la caza si salvarías a quien ataquen.",
      wake: "Bruja… despierta. Tus pociones te esperan.",
      sleep: "Bruja, vuelve a dormir."
    },
    cazador: {
      id: "cazador", name: "Cazador", team: "pueblo",
      goal: "Objetivo: si caes, llevarte a un lobo contigo.",
      desc: "De noche duermes en casa o haces una tarea. Si mueres, puedes disparar a un jugador vivo.",
      tip: "Consejo: si caes, tu disparo puede llevarse a un lobo.",
      wake: "", sleep: ""
    },
    protector: {
      id: "protector", name: "Protector", team: "pueblo",
      goal: "Objetivo: guardar cada noche a quien los lobos quieren cazar.",
      desc: "Cada noche guardas a una persona o el lugar al que vas. No repitas dos noches seguidas.",
      tip: "Consejo: guarda a una persona o tu lugar, sin repetir.",
      wake: "Protector… despierta. Elige a quién vas a proteger esta noche.",
      sleep: "Protector, vuelve a dormir."
    },
    aldeano: {
      id: "aldeano", name: "Aldeano", team: "pueblo",
      goal: "Objetivo: debatir, sospechar y votar bien.",
      desc: "De noche duermes en casa o haces una tarea en un lugar. De día investigas, sospechas y votas.",
      tip: "Consejo: sal a hacer tareas y de día pregunta y sospecha.",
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
    nightGameCap: 45,   /* Tope de seguridad del minijuego: no es su duración */
    nightGameGrace: 8,  /* Tras el tope, tiempo para tocar «Tarea terminada» */
    nightRound2: 10, /* Último movimiento: solo esperar, nadie actúa */
    dawn: 0,         /* sin muertes: solo botón Listo, sin temporizador */
    dawnDeath: 6,    /* muerte al amanecer: nombre en grande y avance automático */
    cinematic: 4,    /* pausa con el nombre de quien ha caído */
    revealCard: 5,   /* carta girada o identidad sellada */
    investigate: 35, /* investigación diurna antes del debate */
    verdict: 6,      /* leer el veredicto */
    debateDefault: 90,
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
      desc: "Pista débil: una sombra entre dos zonas." },
    { id: "enganosa", name: "Engañosa", icon: "huella",
      desc: "Prueba falsa; un testigo recibe una pista parcial." },
    { id: "brutal", name: "Brutal", icon: "lobo",
      desc: "Sin últimas palabras; prueba clara y zona conocida." }
  ];

  /* Dificultad de la caza según la situación (v0.8.3): la presa
     sola con el lobo es fácil y casi segura; cada testigo en el
     lugar la endurece (tope: 3 testigos cuentan) y el estilo
     mueve el riesgo —sigilosa ayuda, engañosa es intermedia y
     brutal cuesta a cambio de silenciar las últimas palabras—.
     Un solo modelo para todos: el humano lo juega como zona de
     acierto y velocidad de la garra (minigames.js), el bot como
     probabilidad equivalente (bots.js) y la pantalla privada del
     lobo lo resume en una frase (ui.js). Objetivo: acierto global
     en torno al 80 %, para que fallar sea raro y dé historia. */
  var HUNT_LEVELS = [
    { label: "muy fácil",       zoneWidth: 0.29, speed: 0.46 },
    { label: "fácil",           zoneWidth: 0.25, speed: 0.54 },
    { label: "normal",          zoneWidth: 0.22, speed: 0.62 },
    { label: "difícil",         zoneWidth: 0.19, speed: 0.70 },
    { label: "muy difícil",     zoneWidth: 0.16, speed: 0.78 },
    { label: "extrema",         zoneWidth: 0.14, speed: 0.85 },
    { label: "casi imposible",  zoneWidth: 0.12, speed: 0.92 }
  ];
  function huntDifficulty(witnesses, style) {
    var wit = Math.max(0, Math.floor(witnesses || 0));
    var capped = Math.min(wit, 3); /* tope: el 4.º testigo no suma */
    var styleId = style === "sigilosa" || style === "brutal"
      ? style : "enganosa";
    /* Nivel: presa sola engañosa = fácil; sigilosa baja un
       escalón, brutal sube dos y cada testigo sube uno. */
    var level = 1 + capped +
      (styleId === "sigilosa" ? -1 : styleId === "brutal" ? 2 : 0);
    level = Math.max(0, Math.min(HUNT_LEVELS.length - 1, level));
    /* Probabilidad bot equivalente: sola engañosa 88 %, cada
       testigo −11, sigilosa +3 y brutal −16 (suelo 38 %). */
    var botChance = 0.88 - 0.11 * capped +
      (styleId === "sigilosa" ? 0.03 : styleId === "brutal" ? -0.16 : 0);
    botChance = Math.max(0.38, Math.min(0.95, botChance));
    var meta = HUNT_LEVELS[level];
    var reason = wit === 0 ? "Está sola."
      : wit === 1 ? "Hay un testigo."
      : wit === 2 ? "Hay testigos."
      : "Hay muchos testigos.";
    var verdict = styleId === "brutal"
      ? "La brutal la hace " + meta.label + "."
      : styleId === "sigilosa" && wit > 0
        ? "La sigilosa ayuda: caza " + meta.label + "."
        : "Caza " + meta.label + ".";
    return {
      witnesses: wit, style: styleId, level: level,
      label: meta.label, zoneWidth: meta.zoneWidth,
      speed: meta.speed, botChance: botChance,
      phrase: reason + " " + verdict
    };
  }

  /* Carrera de cada noche (v0.8.5): casi todos los no-lobos vivos
     tienen que completar su tarea en un lugar esa misma noche
     para que el sabotaje intentado esa noche fracase. Dormir en
     casa, fingir (lobos) o dejarla a medias suma 0; el fantasma
     del pueblo que ya existía suma 1 si completa la suya. El
     progreso no se acumula: cada noche empieza en 0 y el objetivo
     se recalcula con los no-lobos vivos al caer la noche. Solo
     puede fallar (o quedarse en casa) uno. */
  function taskGoalFor(aliveNonWolves) {
    var n = Math.max(0, Math.floor(aliveNonWolves || 0));
    return Math.max(2, n - 1);
  }

  /* Sabotajes de la manada (votados en Medianoche). Sin
     enfriamiento: pueden intentarlo cada noche, y cada noche el
     pueblo puede frenarlo completando sus tareas. Se anuncian al
     amanecer, también cuando fracasan. */
  var SABOTAGES = [
    { id: "faroles", name: "Apagar faroles", icon: "farol",
      desc: "Hoy las investigaciones son más débiles." },
    { id: "mercado", name: "Cerrar mercado", icon: "mercado",
      desc: "Hoy no hay ronda de pruebas: nadie muestra su pista." },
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
      desc: "2 autopsias desellan la identidad. Sabrás su bando." }
  ];

  /* Susurros de los fantasmas: frases cerradas, sin filtrar roles. */
  var WHISPERS = ["Cuidado", "No confíes", "Confía", "Mira a tu lado"];

  /* Poderes de últimas palabras: quien cae elige uno. */
  var LAST_WORD_POWERS = [
    { id: "maldecir", name: "Maldecir", icon: "maldicion",
      desc: "Alguien no podrá acusar en la próxima acusación." },
    { id: "bendecir", name: "Bendecir", icon: "protector",
      desc: "Alguien no podrá ser acusado en la próxima acusación." },
    { id: "acusar", name: "Acusar", icon: "sospecha",
      desc: "Alguien quedará señalado ante todo el pueblo." },
    { id: "callar", name: "Callar", icon: "silencio",
      desc: "Sin poder. El silencio también habla." }
  ];

  var AVATAR_COLORS = [
    "#c8553d", "#588157", "#3d5a80", "#bc6c25", "#7f5539", "#606c38",
    "#9d4edd", "#0077b6", "#ef476f", "#06d6a0", "#e07a5f", "#577590"
  ];

  var BOT_NAMES = ["Luna", "Bruno", "Carmen", "Diego", "Elena", "Fabio",
    "Gala", "Hugo", "Irene", "Jorge", "Kira", "Mateo"];

  /* Primera partida guiada (v0.8.6): opción del anfitrión al crear
     la sala. Si está activada, solo en el reparto, la primera noche
     y el primer día cada fase trae UNA frase cortísima que enseña
     jugando; desde la segunda noche desaparece sola. La frase es
     pública y la misma para todos (también para el narrador y los
     muertos): no depende del rol ni de nada privado, así que no
     rompe el camuflaje nocturno. Los consejos de rol viven en
     ROLES[].tip y solo se ven dentro de la tarjeta que se mantiene
     pulsada. Apagada, no hay frase ninguna: la partida es la de
     siempre. Sin temporizadores nuevos: la guía solo se lee. */
  function guideText(view) {
    if (!view || !view.settings || !view.settings.guided) return "";
    if (view.nightNumber !== 1) return "";
    switch (view.phase) {
      case "reveal":
        return "Mantén para ver tu rol. Que nadie lo vea.";
      case "countdown":
        return view.valleVivo
          ? "Ojos abiertos y en silencio: empieza la noche."
          : "Cerrad los ojos: empieza la noche.";
      case "night":
        if (!view.valleVivo)
          return "Escucha al narrador: solo despierta quien él llame.";
        if (view.nightRound === 2)
          return "Completa tu tarea y toca «Tarea terminada».";
        if (view.nightRound === 3)
          return "Ya está hecho: solo espera en silencio.";
        return "En casa estás a salvo, pero no ayudas. " +
          "Fuera haces tu tarea y puedes cruzarte con el lobo.";
      case "dawn":
        return "Amanece: leed qué ha pasado esta noche.";
      case "cinematic":
        return "Alguien ha caído. Escuchad en silencio.";
      case "lastwords":
        return "Quien cae habla y deja un poder.";
      case "revealcard":
        return "Su carta dice quién era… o queda sellada.";
      case "investigate":
        return "Elige cómo buscar pistas.";
      case "resultado":
        return "Lee tu pista. Solo tú la ves.";
      case "pruebas":
        return "Muestra tu prueba o guárdatela.";
      case "debate":
        return view.valleVivo
          ? "Hablad y sospechad: sospechar solo marca."
          : "Hablad en persona: ¿quién miente?";
      case "acusacion":
        return "Acusar hace que hable y se vote.";
      case "interrogation":
        return "Escuchad al acusado. Después votaréis.";
      case "vote":
        return "Vota a quien creas lobo.";
      case "runoff":
        return "Empate: votad otra vez entre ellos.";
      case "verdict":
        return "El pueblo ha decidido. Cae la noche.";
      case "hunter":
        return "El Cazador elige su último disparo.";
      default:
        return "";
    }
  }

  var config = {
    VERSION: VERSION,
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
    HUNT_LEVELS: HUNT_LEVELS,
    huntDifficulty: huntDifficulty,
    taskGoalFor: taskGoalFor,
    guideText: guideText,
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

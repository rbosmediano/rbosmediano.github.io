/* Wolf Valley — configuración: roles, reparto y textos.
   Script clásico (sin módulos ES) por compatibilidad con la vista previa.
   También se puede cargar desde Node para los tests de reglas. */
(function (global) {
  "use strict";

  var VERSION = "v0.19.0";
  var MIN_PLAYERS = 4;
  var PROTECTOR_MAX_USES = 3;
  /* Jugadores con rol. El narrador que solo narra va aparte:
     caben 13 con rol además de él. */
  var MAX_PLAYERS = 13;

  var ROLES = {
    lobo: {
      id: "lobo", name: "Lobo", team: "lobos",
      goal: "Objetivo: igualar en número al pueblo sin que os descubran.",
      desc: "De noche no podéis dormir en casa: salís a un lugar y solo podéis cazar a quien esté allí. Si cazáis bien a personas distintas, la manada elige quién cae. También elegís el sabotaje.",
      wake: "Lobos… despertad. Elegid a vuestra presa en silencio.",
      sleep: "Lobos, volved a dormir. Que nadie os haya visto."
    },
    vidente: {
      id: "vidente", name: "Vidente", team: "pueblo",
      goal: "Objetivo: descubrir a los lobos y guiar al pueblo sin delatarte.",
      desc: "Cada noche eliges a otra persona: sabrás si es lobo o dónde estuvo. Nunca puedes mirarte a ti misma.",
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
      desc: "De noche duermes en casa o haces una tarea. Si mueres, puedes disparar a un jugador vivo.",
      wake: "", sleep: ""
    },
    protector: {
      id: "protector", name: "Protector", team: "pueblo",
      goal: "Objetivo: guardar a quien los lobos quieren cazar. Solo tienes 3 protecciones.",
      desc: "Proteges a una persona, tú incluido. Máximo 3 protecciones en toda la partida y nunca a la misma dos noches seguidas.",
      wake: "Protector… despierta. Elige a quién vas a proteger esta noche.",
      sleep: "Protector, vuelve a dormir."
    },
    aldeano: {
      id: "aldeano", name: "Aldeano", team: "pueblo",
      goal: "Objetivo: debatir, sospechar y votar bien.",
      desc: "De noche duermes en casa o haces una tarea en un lugar. De día lees tu pista, sospechas y votas.",
      wake: "", sleep: ""
    },
    cupido: {
      id: "cupido", name: "Cupido", team: "pueblo",
      goal: "Objetivo: que gane tu bando… y que tus enamorados vivan.",
      desc: "La primera noche eliges en secreto a dos enamorados: puedes ser uno de ellos. Si uno muere, el otro muere de pena. Después juegas como un aldeano.",
      wake: "Cupido… despierta. Elige a dos enamorados.",
      sleep: "Dos corazones han quedado unidos esta noche."
    }
  };

  /* Descripción del rol según el modo elegido en la sala y la
     opción «Pistas e investigación». En clásico no hay mapa,
     lugares, tareas ni sabotajes: cada rol despierta por turnos
     y la Vidente solo aprende identidad. En el mapa, sin pistas,
     la Vidente también solo aprende identidad y el Aldeano no
     lee ninguna pista de día. */
  function roleDescFor(roleId, cluesEnabled, valleVivo) {
    var role = ROLES[roleId];
    if (!role) return "";
    if (valleVivo === false) {
      if (roleId === "lobo")
        return "De noche despertáis en silencio y elegís una presa. De día, fingid ser del pueblo.";
      if (roleId === "vidente")
        return "Cada noche eliges a otra persona: sabrás si es lobo o pueblo. Nunca puedes mirarte a ti misma.";
      if (roleId === "bruja")
        return "Cuando despiertas, decides si salvas a la presa de los lobos y si usas tu veneno. Cada poción, una sola vez.";
      if (roleId === "cazador")
        return "De noche duermes. Si mueres, puedes disparar a un jugador vivo.";
      if (roleId === "aldeano")
        return "De noche duermes. De día debates, sospechas y votas.";
      if (roleId === "cupido")
        return "La primera noche despiertas y eliges en secreto a dos enamorados: puedes ser uno de ellos. Si uno muere, el otro muere de pena. Después juegas como un aldeano.";
      return role.desc;
    }
    if (cluesEnabled === false && roleId === "vidente")
      return "Cada noche eliges a otra persona: sabrás si es lobo o pueblo. Nunca puedes mirarte a ti misma.";
    if (cluesEnabled === false && roleId === "aldeano")
      return "De noche duermes en casa o haces una tarea en un lugar. De día sospechas y votas.";
    if (cluesEnabled === false && roleId === "cupido")
      return "La primera noche eliges en secreto a dos enamorados: puedes ser uno de ellos. Si uno muere, el otro muere de pena. Después juegas como un aldeano: de día sospechas y votas.";
    return role.desc;
  }

  /* Reparto exacto según número de jugadores con rol (4 a 13).
     Cupido entra en mesas de 8 o más, sustituyendo a un Aldeano;
     en mesas menores no aparece.
     DECISIÓN PENDIENTE DE ROBERT (equilibrio, v0.19.0): la
     simulación solo-bots da diente de sierra —el pueblo gana
     mucho a 6 (1 lobo) y poco a 10-13 (3 lobos)—. No se toca
     esta tabla sin su decisión. Opciones sobre la mesa:
     a) dejarla como está (los humanos no juegan como bots);
     b) 2 lobos hasta 10 y 3 desde 11;
     c) 3 lobos desde 10 pero un Aldeano más se vuelve
        Protector o Cazador extra en mesas grandes;
     d) tocar otra palanca (tareas, caza, pociones) en vez
        del reparto. Ver assets/README.md. */
  var COMPOSITIONS = {
    4:  { lobo: 1, vidente: 1, aldeano: 2 },
    5:  { lobo: 1, vidente: 1, bruja: 1, aldeano: 2 },
    6:  { lobo: 1, vidente: 1, bruja: 1, cazador: 1, aldeano: 2 },
    7:  { lobo: 2, vidente: 1, bruja: 1, cazador: 1, aldeano: 2 },
    8:  { lobo: 2, vidente: 1, bruja: 1, cazador: 1, protector: 1, cupido: 1, aldeano: 1 },
    9:  { lobo: 2, vidente: 1, bruja: 1, cazador: 1, protector: 1, cupido: 1, aldeano: 2 },
    10: { lobo: 3, vidente: 1, bruja: 1, cazador: 1, protector: 1, cupido: 1, aldeano: 2 },
    11: { lobo: 3, vidente: 1, bruja: 1, cazador: 1, protector: 1, cupido: 1, aldeano: 3 },
    12: { lobo: 3, vidente: 1, bruja: 1, cazador: 1, protector: 1, cupido: 1, aldeano: 4 },
    13: { lobo: 3, vidente: 1, bruja: 1, cazador: 1, protector: 1, cupido: 1, aldeano: 5 }
  };

  /* Orden de actuación nocturna clásica. Cupido solo actúa la
     primera noche, antes que nadie: une a los enamorados y
     después juega como un aldeano. */
  var NIGHT_ORDER = ["cupido", "protector", "lobo", "vidente", "bruja"];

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
    dawn: 0,         /* sin muertes: solo botón Listo, sin temporizador */
    dawnTasks: 5,    /* primer momento: tareas y sabotaje, en grande */
    dawnDeath: 6,    /* segundo momento: quién no ha despertado, en grande */
    cinematic: 4,    /* pausa con el nombre de quien ha caído */
    revealCard: 5,   /* carta girada o identidad sellada */
    investigate: 20, /* recoger la pista o ayudar en la autopsia */
    victimChoice: 20, /* la manada elige entre presas cazadas */
    verdict: 6,      /* leer el veredicto */
    debateDefault: 90,
    acusacion: 30,   /* no manda: la fase unificada usa debateSeconds */
    interrogation: 0, /* el acusado habla sin tiempo; su botón Listo cierra */
    vote: 20,        /* votar: 20 segundos y avanza solo */
    runoff: 20,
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
  /* Cada lugar tiene cuatro minijuegos. El motor asigna uno a cada
     persona al entrar en el lugar y evita repetirle el de la noche
     anterior si vuelve al mismo sitio. Dormir es siempre el mismo. */
  var PLACES = [
    { id: "casa",    name: "Casa propia", icon: "casa",
      task: "Dormir · respira con la luna",
      tasks: [{ id: "dormir", name: "Respira con la luna" }] },
    { id: "plaza",   name: "Plaza",       icon: "plaza",
      task: "Una tarea de la Plaza",
      tasks: [{ id: "plaza", name: "Atrapar la luz" },
              { id: "plaza2", name: "Ordenar banderines" },
              { id: "plaza3", name: "Barrer la plaza" },
              { id: "plaza4", name: "Colgar farolillos" }] },
    { id: "pozo",    name: "Pozo",        icon: "pozo",
      task: "Una tarea del Pozo",
      tasks: [{ id: "pozo", name: "Equilibrar el cubo" },
              { id: "pozo2", name: "Tapar las fugas" },
              { id: "pozo3", name: "Bajar el cubo" },
              { id: "pozo4", name: "Seguir la cuerda" }] },
    { id: "mercado", name: "Mercado",     icon: "mercado",
      task: "Una tarea del Mercado",
      tasks: [{ id: "mercado", name: "Memoria de monedas" },
              { id: "mercado2", name: "Emparejar pesas" },
              { id: "mercado3", name: "La manzana distinta" },
              { id: "mercado4", name: "Servir el pedido" }] },
    { id: "iglesia", name: "Iglesia",     icon: "iglesia",
      task: "Una tarea de la Iglesia",
      tasks: [{ id: "iglesia", name: "Limpiar la vidriera" },
              { id: "iglesia2", name: "Tocar la campana" },
              { id: "iglesia3", name: "Afinar el órgano" },
              { id: "iglesia4", name: "Proteger la llama" }] },
    { id: "molino",  name: "Molino",      icon: "molino",
      task: "Una tarea del Molino",
      tasks: [{ id: "molino", name: "Girar la muela" },
              { id: "molino2", name: "Tamizar la harina" },
              { id: "molino3", name: "Cargar el carro" },
              { id: "molino4", name: "Llenar el saco justo" }] }
  ];
  var PUBLIC_PLACES = PLACES.filter(function (p) { return p.id !== "casa"; });

  /* Estilos de caza de la manada: cada uno paga un precio. En empate
     de votos de estilo gana, en este orden: sigilosa, engañosa,
     brutal (el orden de esta lista). */
  var HUNT_STYLES = [
    { id: "sigilosa", name: "Sigilosa", icon: "eyeOff",
      desc: "Pista borrosa: dos zonas o dos nombres posibles.",
      descNoClues: "La caza más fácil." },
    { id: "enganosa", name: "Engañosa", icon: "huella",
      desc: "Planta una pista falsa con la misma pinta que una verdadera.",
      descNoClues: "Dificultad normal." },
    { id: "brutal", name: "Brutal", icon: "lobo",
      desc: "Sin últimas palabras; deja una pista más clara.",
      descNoClues: "Sin últimas palabras, pero la caza es más difícil." }
  ];
  function huntStyleDescFor(style, cluesEnabled) {
    if (!style) return "";
    return cluesEnabled === false && style.descNoClues
      ? style.descNoClues : style.desc;
  }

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

  /* Carrera de cada noche (v0.8.5, equilibrio con fantasmas en
     v0.15.0): casi todos los no-lobos vivos tienen que completar
     su tarea en un lugar esa misma noche para que el sabotaje
     intentado esa noche fracase. Dormir en casa, fingir (lobos
     vivos) o dejarla a medias suma 0. Un fantasma del pueblo que
     completa su tarea difícil suma 1; un fantasma lobo que la
     completa resta 1, sin bajar el total de 0. El progreso no se
     acumula y nunca se cuenta ni se muestra por encima del
     objetivo: nada de «6 de 3 tareas».
     El objetivo parte de los no-lobos vivos menos 1 y crece
     despacio con los fantasmas del pueblo (el primero no lo
     sube; después, +1 por cada tres), para que muchos fantasmas
     ayuden sin volverlo trivial. Además nunca pide más que el
     neto máximo posible esa noche (vivos no-lobos + fantasmas
     del pueblo − fantasmas lobos), así sigue siendo alcanzable. */
  function taskGoalFor(aliveNonWolves, townGhosts, wolfGhosts) {
    var alive = Math.max(0, Math.floor(aliveNonWolves || 0));
    var town = Math.max(0, Math.floor(townGhosts || 0));
    var wolves = Math.max(0, Math.floor(wolfGhosts || 0));
    var goal = Math.max(2, alive - 1) + Math.floor((town + 1) / 3);
    var reachable = alive + town - wolves;
    if (reachable >= 2) goal = Math.min(goal, reachable);
    else goal = 1;
    return Math.max(1, goal);
  }

  /* Sabotajes de la manada (votados en Medianoche). Sin
     enfriamiento: pueden intentarlo cada noche, y cada noche el
     pueblo puede frenarlo completando sus tareas. Se anuncian al
     amanecer, también cuando fracasan. */
  /* desc: explicación completa (ventana del sabotaje de hoy y
     elección de la manada). effect: frase corta que el amanecer
     muestra en pantalla y dice la voz misteriosa tras nombrar el
     sabotaje aplicado (clips sabotaje-<id>-efecto).
     Apagar faroles, con y sin pistas, también oculta los votos
     en vivo: nadie ve los de los demás hasta el resultado final.
     Sin pistas, además, ciega las sospechas; mercado quita la
     defensa y campana sigue dejando 10 segundos. */
  var SABOTAGES = [
    { id: "faroles", name: "Apagar faroles", icon: "farol",
      desc: "Hoy las pistas son más borrosas y nadie ve los votos de los demás hasta el resultado final. La autopsia sigue clara.",
      effect: "Las pistas serán más débiles y los votos no se verán hasta el resultado.",
      descNoClues: "Hoy nadie ve las sospechas de los demás ni los votos en vivo. Cada uno marca y vota en la oscuridad; solo se conoce el resultado final.",
      effectNoClues: "Hoy nadie verá las sospechas ni los votos de los demás." },
    { id: "mercado", name: "Cerrar mercado", icon: "mercado",
      desc: "Hoy no hay pistas ni Ver pistas: directo a sospechar y acusar.",
      effect: "Hoy no habrá pistas.",
      descNoClues: "Hoy no hay defensa. El acusado no puede hablar y se pasa directo a votar.",
      effectNoClues: "Hoy el acusado no podrá defenderse." },
    { id: "campana", name: "Campana falsa", icon: "campana",
      desc: "Hoy solo hay 10 segundos para sospechar y acusar.",
      effect: "Tendréis muy poco tiempo para acusar.",
      descNoClues: "Hoy solo hay 10 segundos para sospechar y acusar.",
      effectNoClues: "Tendréis muy poco tiempo para acusar." }
  ];
  function sabotageFor(id, cluesEnabled) {
    var sab = SABOTAGES.filter(function (s) { return s.id === id; })[0];
    if (!sab) return null;
    if (cluesEnabled !== false) return sab;
    return {
      id: sab.id, name: sab.name, icon: sab.icon,
      desc: sab.descNoClues || sab.desc,
      effect: sab.effectNoClues || sab.effect
    };
  }

  /* Investigación diurna: ya no se elige tipo de pista. Cada vivo
     recibe una pista según dónde estuvo y qué pasó cerca; solo
     puede cambiarla por ayudar en una autopsia si hay identidad
     sellada. La autopsia es clara a propósito. */
  var INVESTIGATIONS = [
    { id: "pista", name: "Recoger mi pista", icon: "huella",
      desc: "Saldrá de dónde estuviste anoche y de lo que pasó cerca. Señala una zona o dos nombres, nunca a un lobo seguro." },
    { id: "autopsia", name: "Ayudar en la autopsia", icon: "prueba",
      desc: "En vez de tu pista, sabrás si era lobo o pueblo. Con 2 autopsias, su identidad se abre." }
  ];

  /* Fantasmas (v0.13.0): de noche hacen una tarea como las de
     los vivos, pero con un objetivo claramente mayor (los
     objetivos duros viven en minigames.js, GHOST_GOALS). Si la
     completa un fantasma del pueblo, suma 1 al progreso de esa
     noche; si la completa un fantasma lobo, resta 1 (nunca por
     debajo de 0). No saben quién es quién, no reciben pistas y
     nunca dan el listo ni bloquean una fase: si no la terminan,
     simplemente no cuenta. De día susurran a una sola persona
     viva por ronda. */

  /* Explicación al empezar: frases cortas que la voz misteriosa
     dice antes del reparto (clips intro-* en narration.js, con el
     mismo texto, frase a frase) y que se leen en pantalla. Se
     adapta al modo elegido en la sala: en el mapa habla de
     lugares, tareas y sabotaje; en clásico, nada de eso, solo
     lobos escondidos, poderes en silencio y susurros. La frase
     del amanecer solo promete pistas en el modo mapa con la
     opción activada: en clásico no hay fase de pistas, así que
     siempre usa la frase sin pistas aunque el ajuste conservado
     para el mapa siga activado. */
  function introLines(cluesEnabled, valleVivo) {
    var dawn = cluesEnabled === false
      ? "Al amanecer, debatid con lo que habéis visto... y acusad."
      : "Al amanecer habrá pistas. Mostradlas por turnos, " +
        "debatid... y acusad.";
    if (valleVivo === false) {
      /* Clásico de verdad: no hay acusación, ni defensa, ni
         últimas palabras. Del debate se pasa directo a votar.
         Las frases son clips ya grabados (debate-inicio y
         votacion-inicio), palabra por palabra. */
      return [
        "Bienvenidos a Wolf Valley. Jugáis al modo clásico: entre " +
          "vosotros se esconden los lobos, y nadie debe saber tu rol.",
        "Cada noche, en silencio, los lobos elegirán a su presa y " +
          "los roles especiales usarán su poder.",
        "Pueblo, abrid los ojos. Debatid... y buscad al lobo " +
          "entre vosotros.",
        "Es hora de votar. Señalad a quien creáis que es un lobo.",
        "Los fantasmas seguirán susurrando a los vivos. Si caen " +
          "todos los lobos, gana el pueblo. Si los lobos igualan " +
          "al pueblo... ganan ellos."
      ];
    }
    return [
      "Bienvenidos a Wolf Valley. Entre vosotros se esconden los " +
        "lobos. Nadie debe saber tu rol.",
      "Cada noche elegiréis dónde ir... o dormir en casa, a " +
        "salvo. Los lobos solo pueden cazar donde estén.",
      "Completad las tareas del valle. Si el pueblo cumple, el " +
        "sabotaje de los lobos fracasará.",
      dawn,
      "El acusado se defenderá y el pueblo votará. Quien caiga " +
        "tendrá últimas palabras.",
      "Los fantasmas seguirán ayudando con tareas difíciles y " +
        "susurros. Si caen todos los lobos, gana el pueblo. Si " +
        "los lobos igualan al pueblo... ganan ellos."
    ];
  }

  /* Clips de la explicación, en el mismo orden que introLines:
     una frase por clip. narration.js traduce el anuncio del
     motor a esta misma secuencia y app.js la precarga. */
  function introClipIds(cluesEnabled, valleVivo) {
    var dawn = cluesEnabled === false
      ? "intro-sin-pistas" : "intro-pistas";
    if (valleVivo === false)
      return ["intro-clasico-1", "intro-clasico-2", "debate-inicio",
              "votacion-inicio", "intro-clasico-3"];
    return ["intro-1", "intro-2", "intro-3", dawn,
            "intro-4", "intro-5"];
  }

  /* Susurros de los fantasmas: frases cerradas, sin filtrar roles. */
  var WHISPERS = ["Cuidado", "No confíes", "Confía", "Mira a tu lado"];

  /* Últimas palabras escritas: texto corto y opcional. Lo lee en
     alto el dispositivo del narrador con la voz del sistema. */
  var LAST_WORDS_TEXT_MAX = 140;

  /* Poderes de últimas palabras: quien cae elige uno. */
  var LAST_WORD_POWERS = [
    { id: "maldecir", name: "Maldecir", icon: "maldicion",
      desc: "Alguien no podrá acusar ni votar en la próxima acusación y votación." },
    { id: "bendecir", name: "Bendecir", icon: "protector",
      desc: "Alguien no podrá ser acusado en la próxima acusación." },
    { id: "acusar", name: "Acusar", icon: "sospecha",
      desc: "Alguien quedará señalado ante todo el pueblo." },
    { id: "callar", name: "Callar", icon: "silencio",
      desc: "Sin poder. El silencio también habla." }
  ];

  /* Trece colores y trece nombres: con el narrador solo narrando,
     los 13 asientos pueden ser bots y ninguno repite. */
  var AVATAR_COLORS = [
    "#c8553d", "#588157", "#3d5a80", "#bc6c25", "#7f5539", "#606c38",
    "#9d4edd", "#0077b6", "#ef476f", "#06d6a0", "#e07a5f", "#577590",
    "#f77f00"
  ];

  var BOT_NAMES = ["Luna", "Bruno", "Carmen", "Diego", "Elena", "Fabio",
    "Gala", "Hugo", "Irene", "Jorge", "Kira", "Mateo", "Nora"];

  var config = {
    VERSION: VERSION,
    PROTECTOR_MAX_USES: PROTECTOR_MAX_USES,
    MIN_PLAYERS: MIN_PLAYERS,
    MAX_PLAYERS: MAX_PLAYERS,
    ROLES: ROLES,
    roleDescFor: roleDescFor,
    COMPOSITIONS: COMPOSITIONS,
    NIGHT_ORDER: NIGHT_ORDER,
    TIMERS: TIMERS,
    PACES: PACES,
    ZONES: ZONES,
    PLACES: PLACES,
    PUBLIC_PLACES: PUBLIC_PLACES,
    HUNT_STYLES: HUNT_STYLES,
    huntStyleDescFor: huntStyleDescFor,
    HUNT_LEVELS: HUNT_LEVELS,
    huntDifficulty: huntDifficulty,
    taskGoalFor: taskGoalFor,
    SABOTAGES: SABOTAGES,
    sabotageFor: sabotageFor,
    INVESTIGATIONS: INVESTIGATIONS,
    introLines: introLines,
    introClipIds: introClipIds,
    WHISPERS: WHISPERS,
    LAST_WORDS_TEXT_MAX: LAST_WORDS_TEXT_MAX,
    LAST_WORD_POWERS: LAST_WORD_POWERS,
    AVATAR_COLORS: AVATAR_COLORS,
    BOT_NAMES: BOT_NAMES
  };

  global.Lobo = global.Lobo || {};
  global.Lobo.config = config;
  if (typeof module !== "undefined" && module.exports) module.exports = config;
})(typeof window !== "undefined" ? window : globalThis);

"use strict";
/* Pio Island · Agencia Pio: agentes, rangos, casos y su ventana
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Agencia Pío: agentes, rangos y casos ----------
   La base secreta tras la estantería del Refugio. Muse hace
   una prueba cortita de observación; al pasarla eres agente
   con placa y gafas. La mesa de misiones da casos point &
   click tipo escape room (v3.0.0): cada caso es una escena
   tocable con mochila de pistas y acertijos, y su progreso
   no se guarda si sales. Cada caso da un cosmético solo de
   agentes, una insignia y maíces, y sube tu rango, que se
   ve en tu tarjeta de jugador. Lo guardado (clave «agent»)
   es solo qué casos ya resolviste, tu rango y el código. */
var AGENT_RANKS = ["", "Agente en prácticas", "Agente Pío",
  "Agente especial", "Agente legendario"];
var AGENT_TEST = [
  { q: "Primera pregunta, pollito: ¿dónde atraca el barco visitante?",
    opts: ["En la Playa", "En el Muelle", "En el Parque"], ok: 1,
    hint: "Piénsalo: el Capitán Brisa amarra su velero donde hay pasarela y ofertas…" },
  { q: "Segunda: ¿qué se pesca en el estanque del Parque?",
    opts: ["Estrellas", "Maíces gigantes", "Peces (y una bota vieja)"], ok: 2,
    hint: "Con caña y paciencia… y a veces sale una bota." },
  { q: "Última, de observación: ¿de qué color es el libro especial del Refugio?",
    opts: ["Dorado", "Verde", "Negro"], ok: 0,
    hint: "El que brilla un pelín en la estantería. Ese mismo que tocaste para llegar aquí." }
];
/* ---------- Casos de la Agencia Pío (v3.0.0) ----------
   Cada caso es una escena point & click tipo escape room:
   tocas objetos, guardas pistas y herramientas en tu mochila,
   las usas donde encajan y resuelves acertijos cada vez más
   difíciles. El progreso de un caso vive SOLO en memoria
   (caseRun): si sales, se pierde y hay que empezarlo de cero;
   la recompensa se gana únicamente al completarlo. Lo que sí
   se guarda, como siempre, es qué casos ya resolviste. */
var AGENT_MISSIONS = [
  { id: "maiz", emo: "🌽", title: "El maíz desaparecido", stars: 1,
    brief: "Falta una mazorca en la Granja y hay huellitas en la nieve.",
    reward: "gorra-agente", maiz: 40, stamp: "caso-maiz",
    intro: "La Granja, al anochecer. Falta una mazorca del maizal y la Granjera Pita te espera junto a la valla. Toca lo que quieras examinar, agente.",
    solve: "¡Caso resuelto! Era Nube, que tenía hambre: ha devuelto dos mazorcas y pide perdón con una sonrisa.",
    scene: { theme: "farm", deco: [["🌙", 88, 13, 42], ["⭐", 68, 10, 22],
      ["🌾", 38, 88, 44], ["🌾", 92, 86, 40], ["🪵", 8, 86, 40]] },
    items: {
      pluma: { emo: "🪶", name: "Pluma azul",
        desc: "Una pluma azul encontrada entre las cañas del maizal. ¿De quién será?" }
    },
    hotspots: [
      { id: "pita", emo: "🐣", label: "Granjera Pita", x: 15, y: 58, size: 58,
        flag: "talked",
        text: "«¡Agente! Anoche oí un correteo junto al maizal y esta mañana faltaba una mazorca. Busca entre las cañas, a la derecha… y fíjate bien en el suelo.»",
        doneText: "«¿Has mirado entre las cañas del maizal? Ahí seguro que hay algo.»" },
      { id: "maizal", emo: "🌽", label: "Maizal", x: 52, y: 52, size: 66,
        needFlag: "talked", lockedText: "El maizal está tranquilo. Primero habla con la Granjera Pita, que es quien te ha llamado.",
        gives: "pluma", flag: "pluma",
        text: "Entre las cañas brilla algo azul… ¡una pluma! Y en la nieve hay huellitas pequeñitas que van y vuelven. Nadie ha forzado nada.",
        doneText: "Entre las cañas ya no queda nada más que mazorcas dormidas." },
      { id: "espanta", emo: "🎃", label: "Espantapájaros", x: 82, y: 44, size: 58,
        text: "El espantapájaros sonríe con su cabeza de calabaza. No tiene plumas azules… ni patitas para dejar huellas." },
      { id: "huellas", emo: "🐾", label: "Huellitas", x: 70, y: 80, size: 48,
        needFlag: "pluma", lockedText: "Hay huellitas en la nieve, pero sin una pista más no sabes de quién son. Examina el maizal primero.",
        puzzle: "deduccion",
        doneText: "Las huellitas ya te han contado su historia." }
    ],
    objectives: [
      { flag: "talked", text: "Habla con la Granjera Pita",
        hint: "Toca a la Granjera Pita, a la izquierda de la escena." },
      { flag: "pluma", text: "Busca una pista en el maizal",
        hint: "Toca el maizal del centro y mira entre las cañas." },
      { flag: "deducido", text: "Sigue las huellitas y deduce qué pasó",
        hint: "Toca las huellitas de la nieve. La pluma azul es la clave." }
    ],
    puzzles: {
      deduccion: { type: "choice", flag: "deducido",
        title: "🐾 ¿Qué pasó de verdad?",
        q: "Pluma azul, huellitas pequeñitas y ninguna valla forzada… ¿quién se llevó la mazorca?",
        opts: ["El espantapájaros cobró vida y se comió el maíz",
               "Un pollito azul pasó corriendo y se llevó una mazorca para merendar",
               "El barco visitante se llevó el maíz volando"],
        ok: 1,
        hint: "El espantapájaros no tiene plumas azules… y el barco no vuela. ¿Quién deja plumas y huellitas?",
        success: "¡Eso es! Las huellitas llevan hasta Nube, un pollito azul con mucha hambre." }
    } },
  { id: "faro", emo: "🗼", title: "Luces en el Faro", stars: 2,
    brief: "La lente del Faro parpadea sola por las noches.",
    reward: "chaqueta-agente", maiz: 60, stamp: "caso-faro",
    intro: "Interior del Faro, de madrugada. La lente parpadea sola: luna, estrella, luna… El Vigía Lumen te espera junto a la escalera.",
    solve: "¡La lente responde! Era un búho mensajero practicando señales. Ahora parpadea «hola» cada noche.",
    scene: { theme: "lighthouse", deco: [["🪟", 86, 22, 52], ["⭐", 78, 12, 20],
      ["🕯️", 8, 84, 36], ["📚", 94, 84, 38]] },
    items: {
      papel: { emo: "📜", name: "Papelito de señales", clue: true,
        desc: "En el papelito hay dibujado el orden del parpadeo: 🌙 ⭐ 🌙" },
      llave: { emo: "🔑", name: "Llave pequeña",
        desc: "Una llave pequeña y fría. Seguro que abre algún cajón de por aquí." },
      pila: { emo: "🔋", name: "Pila de la lente",
        desc: "La pila de repuesto de la lente del Faro. ¡Está cargada!" }
    },
    hotspots: [
      { id: "lumen", emo: "🐣", label: "Vigía Lumen", x: 14, y: 60, size: 58,
        flag: "talked",
        text: "«Agente, la lente parpadea de madrugada: luna, estrella, luna… siempre igual. Junto al telescopio seguro que queda alguna pista. Y la lente necesita su pila de repuesto, que está guardada bajo llave.»",
        doneText: "«Recuerda: papelito junto al telescopio y pila para la lente.»" },
      { id: "telescopio", emo: "🔭", label: "Telescopio", x: 42, y: 46, size: 62,
        gives: "papel", flag: "papel",
        text: "Junto al telescopio hay un papelito con dibujos: 🌙 ⭐ 🌙. Es el orden del parpadeo. Lo guardas en tu mochila de pistas.",
        doneText: "Por el telescopio se ve la luna, enorme y tranquila." },
      { id: "alfombra", emo: "🧶", label: "Alfombra", x: 30, y: 84, size: 52,
        gives: "llave", flag: "llave",
        text: "Levantas la esquina de la alfombra… ¡y ahí estaba la llave pequeña! Clásico escondite de vigía.",
        doneText: "Bajo la alfombra solo queda un pelín de polvo de estrellas." },
      { id: "cajon", emo: "🗄️", label: "Cajón cerrado", x: 64, y: 62, size: 58,
        useItem: "llave", useFlag: "cajon", consume: true, useGives: "pila",
        lockedText: "El cajón está cerrado con llave. Dentro debe de estar la pila de la lente. ¿Dónde guardaría Lumen la llave?",
        text: "El cajón está cerrado con llave.",
        useText: "¡Clic! La llave gira y dentro, sobre un pañito, está la pila de repuesto de la lente. A tu mochila.",
        doneText: "El cajón ya está vacío: la pila es tuya." },
      { id: "lente", emo: "💡", label: "La lente", x: 84, y: 48, size: 64,
        useItem: "pila", useFlag: "lenteOn", consume: true, puzzle: "senal",
        lockedText: "La lente está apagada: le falta su pila. Sin pila no puedes responder a la señal.",
        text: "La lente parpadea débilmente… necesita su pila de repuesto.",
        useText: "Encajas la pila y la lente se enciende con un zumbido feliz. Ahora responde a la señal tocando los símbolos en orden.",
        doneText: "La lente brilla tranquila, esperando señales." }
    ],
    objectives: [
      { flag: "talked", text: "Habla con el Vigía Lumen",
        hint: "Toca al Vigía Lumen, a la izquierda." },
      { flag: "papel", text: "Busca la pista junto al telescopio",
        hint: "Toca el telescopio: ahí hay un papelito con el orden de la señal." },
      { flag: "llave", text: "Encuentra la llave del cajón",
        hint: "Mira bajo la alfombra. Los vigías siempre esconden ahí las llaves." },
      { flag: "cajon", text: "Abre el cajón y coge la pila",
        hint: "Selecciona la llave en tu mochila y toca el cajón cerrado." },
      { flag: "senal", text: "Pon la pila en la lente y responde a la señal",
        hint: "Selecciona la pila, toca la lente y luego repite el orden del papelito: 🌙 ⭐ 🌙" }
    ],
    puzzles: {
      senal: { type: "sequence", flag: "senal",
        title: "💡 Responde a la señal",
        q: "Toca los símbolos en el orden del papelito.",
        syms: ["🌙", "⭐", "☀️"], seq: ["🌙", "⭐", "🌙"],
        hint: "El orden del papelito: luna, estrella, luna. Míralo en tu mochila de pistas.",
        success: "Luna… estrella… luna. ¡La lente responde con un destello enorme!" }
    } },
  { id: "tesoro", emo: "⚓", title: "El tesoro del Muelle", stars: 2,
    brief: "Un mapa mojado apareció clavado en un poste del Muelle.",
    reward: "mochila-agente", maiz: 80, stamp: "caso-tesoro",
    intro: "La orilla de la Playa, con la marea baja. La Marinera Bruma trae un mapa mojado y una sonrisa de quien sabe algo.",
    solve: "¡Tesoro encontrado! Una caja de maíces y confeti para todo el barrio. La Marinera Bruma aplaude desde el Muelle.",
    scene: { theme: "beach", deco: [["☀️", 88, 13, 44], ["⛵", 72, 30, 46],
      ["🐚", 8, 88, 34], ["🦀", 92, 88, 36], ["🌊", 50, 92, 40]] },
    items: {
      mapa: { emo: "🗺️", name: "Mapa mojado", clue: true,
        desc: "El mapa dice: «Donde la orilla te moja las patitas, brilla lo que buscas». Hay una X dibujada en la arena mojada." },
      pala: { emo: "⛏️", name: "Pala de playa",
        desc: "Una pala de playa firme y brillante. Perfecta para cavar en la arena mojada." },
      botella: { emo: "🍾", name: "Botella con mensaje", clue: true,
        desc: "El mensaje dice: «El tesoro no se guarda: se comparte. ¿Qué hace un buen agente con un tesoro?»" }
    },
    hotspots: [
      { id: "bruma", emo: "🐣", label: "Marinera Bruma", x: 15, y: 58, size: 58,
        flag: "talked", gives: "mapa",
        text: "«¡Agente! Este mapa apareció clavado en un poste del Muelle. Dice que donde la orilla te moja las patitas, brilla lo que buscas. Te lo dejo en la mochila: la X está en la arena mojada.»",
        doneText: "«La X del mapa está en la arena mojada, agente. ¡A cavar!»" },
      { id: "cubo", emo: "🪣", label: "Cubo de playa", x: 38, y: 80, size: 52,
        gives: "pala", flag: "pala",
        text: "En el cubo de playa hay una pala olvidada. Con permiso de la Agencia… ¡a tu mochila!",
        doneText: "El cubo ya solo tiene arena y una concha bonita." },
      { id: "gaviota", emo: "🕊️", label: "Gaviota", x: 84, y: 34, size: 50,
        text: "La gaviota te mira de reojo. Ella ya sabe dónde está el tesoro, pero no piensa decirlo. Las gaviotas son así." },
      { id: "arena", emo: "🏖️", label: "La X en la arena", x: 64, y: 76, size: 60,
        useItem: "pala", useFlag: "cavado", useGives: "botella",
        lockedText: "Aquí la orilla te moja las patitas y hay una X marcada en la arena mojada. Con las aletas no vas a cavar mucho: necesitas una herramienta.",
        text: "Una X marcada en la arena mojada, justo donde dice el mapa.",
        useText: "¡A cavar! Pala, arena, pala, arena… y algo de cristal brilla entre la arena: ¡una botella con un mensaje dentro!",
        doneText: "El hoyo ya está hecho. La botella es lo importante ahora." },
      { id: "botella", emo: "🍾", label: "La botella", x: 64, y: 52, size: 52,
        showWhen: "cavado", puzzle: "mensaje",
        doneText: "La botella ya ha contado su secreto." }
    ],
    objectives: [
      { flag: "talked", text: "Habla con la Marinera Bruma y coge el mapa",
        hint: "Toca a la Marinera Bruma, a la izquierda." },
      { flag: "pala", text: "Busca algo para cavar",
        hint: "En el cubo de playa suele haber una pala olvidada." },
      { flag: "cavado", text: "Cava en la X de la arena mojada",
        hint: "Selecciona la pala en tu mochila y toca la X de la arena." },
      { flag: "deducido", text: "Lee el mensaje de la botella y responde",
        hint: "Toca la botella que has desenterrado. Piensa como un buen agente." }
    ],
    puzzles: {
      mensaje: { type: "choice", flag: "deducido",
        title: "🍾 El mensaje de la botella",
        q: "«El tesoro no se guarda: se comparte.» ¿Qué hace un buen agente con un tesoro?",
        opts: ["Esconderlo para siempre bajo la nieve",
               "Compartirlo con todo el barrio",
               "Cambiarlo por una bota vieja"],
        ok: 1,
        hint: "La Agencia Pío cuida de la isla y de sus pollitos. Compartir suena bien, ¿verdad?",
        success: "En cuanto lo dices en voz alta, la arena junto a la X se hunde un pelín… ¡y aparece una caja!" }
    } },
  { id: "algodon", emo: "🍭", title: "El algodón perdido", stars: 3,
    brief: "El puesto de algodón del Tiovivo amanece sin nubes rosas.",
    reward: "bufanda-agente", maiz: 90, stamp: "caso-algodon",
    intro: "El Tiovivo al amanecer. El puesto de algodón de Feria Lina ha amanecido sin nubes rosas… otra vez. Y la máquina está atascada.",
    solve: "¡Caso resuelto! Era un patito goloso. Ahora Feria Lina le deja una nubecita cada noche y el puesto amanece completo.",
    scene: { theme: "fair", deco: [["🎡", 88, 20, 56], ["🎈", 8, 16, 40],
      ["⭐", 30, 10, 20], ["🌿", 94, 90, 38]] },
    items: {
      hilito: { emo: "🧵", name: "Hilitos rosas", clue: true,
        desc: "Hilitos rosas de algodón pegados al suelo, camino del estanque. Y huellitas de patitas muy pequeñas." },
      pajita: { emo: "🥤", name: "Pajita de algodón",
        desc: "Una pajita de algodón de azúcar, mordisqueada por una punta. Alguien merienda con ella cada noche." }
    },
    hotspots: [
      { id: "lina", emo: "🐣", label: "Feria Lina", x: 14, y: 58, size: 58,
        flag: "talked",
        text: "«¡Agente! Cada mañana faltan nubes de algodón y quedan hilitos rosas en el suelo. Y encima la máquina se ha atascado con algo. Examina el puesto, por favor.»",
        doneText: "«Hilitos en el puesto, máquina atascada… tú puedes, agente.»" },
      { id: "puesto", emo: "🍭", label: "Puesto de algodón", x: 40, y: 48, size: 62,
        needFlag: "talked", lockedText: "El puesto huele a azúcar rosa. Primero habla con Feria Lina.",
        gives: "hilito", flag: "hilito",
        text: "En el suelo del puesto hay hilitos rosas pegados… y huellitas de patitas muy pequeñas que van hacia el estanque. Guardas la pista en tu mochila.",
        doneText: "El puesto ya no guarda más pistas, solo azúcar." },
      { id: "caballo", emo: "🎠", label: "Caballo del tiovivo", x: 66, y: 44, size: 62,
        gives: "pajita", flag: "pajita",
        text: "Tras la oreja del caballo del tiovivo hay escondida una pajita de algodón mordisqueada. ¡A tu mochila!",
        doneText: "El caballo guiña un ojo. Él no ha sido: es de madera." },
      { id: "maquina", emo: "🍬", label: "Máquina de algodón", x: 52, y: 76, size: 58,
        useItem: "pajita", useFlag: "maquinaAbierta", puzzle: "nubes",
        lockedText: "La máquina está atascada y las nubes han salido desordenadas. Algo fino y largo podría desatascarla… como una pajita.",
        text: "La máquina zumba enfadada: está atascada y las nubes salen en desorden.",
        useText: "Metes la pajita con cuidado, giras un pelín… ¡clac! La máquina se desatasca. Ahora ordena las nubes de menor a mayor para que vuelva a funcionar.",
        doneText: "La máquina ronronea contenta, haciendo nubes perfectas." },
      { id: "estanque", emo: "🦆", label: "Estanque", x: 86, y: 78, size: 56,
        needFlag: "maquina", lockedText: "En el estanque hay patitas pequeñas y un olor dulce… pero primero arregla la máquina de Lina, agente.",
        puzzle: "deduccion",
        doneText: "El patito duerme la siesta con la barriga llena." }
    ],
    objectives: [
      { flag: "talked", text: "Habla con Feria Lina",
        hint: "Toca a Feria Lina, a la izquierda." },
      { flag: "hilito", text: "Examina el puesto de algodón",
        hint: "Toca el puesto y mira los hilitos del suelo." },
      { flag: "pajita", text: "Busca algo fino para desatascar la máquina",
        hint: "Mira tras la oreja del caballo del tiovivo." },
      { flag: "maquina", text: "Desatasca la máquina y ordena las nubes",
        hint: "Selecciona la pajita, toca la máquina y ordena las nubes de menor a mayor." },
      { flag: "deducido", text: "Ve al estanque y deduce quién merienda algodón",
        hint: "Hilitos rosas, una pajita y patitas pequeñas junto al agua…" }
    ],
    puzzles: {
      nubes: { type: "order", flag: "maquina",
        title: "🍬 Ordena las nubes",
        q: "Toca las nubes de algodón de menor a mayor.",
        items: [
          { id: "grande", emo: "☁️", label: "Nube grande", size: 54 },
          { id: "pequena", emo: "☁️", label: "Nube pequeña", size: 30 },
          { id: "mediana", emo: "☁️", label: "Nube mediana", size: 42 }
        ],
        order: ["pequena", "mediana", "grande"],
        hint: "Primero la más pequeñita, luego la mediana y al final la grande.",
        success: "Pequeña, mediana, grande… ¡la máquina vuelve a hacer nubes perfectas!" },
      deduccion: { type: "choice", flag: "deducido",
        title: "🦆 ¿Quién merienda algodón?",
        q: "Hilitos rosas, una pajita mordisqueada y patitas pequeñas junto al estanque… ¿quién se lleva el algodón?",
        opts: ["El tiovivo se lo come girando",
               "Un patito del estanque merienda algodón cada noche",
               "El viento lo sube a la Montaña"],
        ok: 1,
        hint: "Las patitas pequeñas y el estanque dan la clave. ¿Quién vive ahí y merienda dulce?",
        success: "¡Exacto! Un patito goloso asoma la cabeza entre los juncos, con azúcar rosa en el pico." }
    } },
  { id: "bola", emo: "🪩", title: "La bola de espejos", stars: 3,
    brief: "La bola de la Discoteca guiña un código de luces.",
    reward: "linterna-agente", maiz: 100, stamp: "caso-bola",
    intro: "La Discoteca, antes de abrir. Está casi a oscuras y la bola de espejos parpadea sola: sol, copo, sol, luna… DJ Brillo está junto a la barra.",
    solve: "¡La bola responde con una lluvia de brillos! Era el modo fiesta secreto. DJ Brillo lo deja puesto para el fin de semana.",
    scene: { theme: "disco", deco: [["✨", 12, 14, 26], ["✨", 88, 12, 26],
      ["🎵", 30, 12, 30], ["🎶", 70, 16, 30]] },
    items: {
      servilleta: { emo: "🧻", name: "Servilleta con dibujos", clue: true,
        desc: "En la servilleta hay dibujado el orden del parpadeo de la bola: ☀️ ❄️ ☀️ 🌙" },
      pilas: { emo: "🔋", name: "Pilas",
        desc: "Dos pilas con energía de sobra. Ideales para una linterna apagada." },
      linterna: { emo: "🔦", name: "Linterna encendida",
        desc: "Tu linterna de agente, encendida y lista para alumbrar la bola de espejos." }
    },
    hotspots: [
      { id: "dj", emo: "🐣", label: "DJ Brillo", x: 14, y: 60, size: 58,
        flag: "talked",
        text: "«Agente, la bola parpadea sola: sol, copo, sol, luna… siempre igual. Alguien dejó una servilleta con dibujos en la barra. Y ojo: sin luz no se ve el código, así que busca una linterna.»",
        doneText: "«Servilleta en la barra, linterna en el suelo… ¡y a responder a la bola!»" },
      { id: "barra", emo: "🍹", label: "La barra", x: 40, y: 70, size: 56,
        gives: "servilleta", flag: "servilleta",
        text: "Junto a la barra hay una servilleta con dibujos: ☀️ ❄️ ☀️ 🌙. Es el orden del parpadeo de la bola. A tu mochila de pistas.",
        doneText: "En la barra ya solo quedan vasos brillantes." },
      { id: "altavoz", emo: "🔊", label: "Altavoz", x: 86, y: 66, size: 58,
        gives: "pilas", flag: "pilas",
        text: "Detrás del altavoz hay dos pilas olvidadas. ¡A tu mochila! Alguien las va a necesitar.",
        doneText: "El altavoz zumba bajito, esperando la fiesta." },
      { id: "linternaSuelo", emo: "🔦", label: "Linterna apagada", x: 62, y: 84, size: 50,
        useItem: "pilas", useFlag: "linternaOn", consume: true,
        useGives: "linterna", hideWhen: "linternaOn",
        lockedText: "Una linterna apagada en el suelo. Sin pilas no alumbra nada de nada.",
        text: "Una linterna apagada. Le faltan las pilas.",
        useText: "Encajas las pilas, aprietas el botón… ¡y la linterna se enciende! Ahora es tuya, agente.",
        doneText: "La linterna ya está en tu mochila." },
      { id: "bola", emo: "🪩", label: "Bola de espejos", x: 64, y: 34, size: 68,
        useItem: "linterna", useFlag: "bolaLuz", puzzle: "senal",
        lockedText: "La bola parpadea en la oscuridad, pero sin luz no distingues bien sus símbolos. Necesitas alumbrarla.",
        text: "La bola guiña en la penumbra: sol, copo, sol, luna…",
        useText: "Alumbras la bola con tu linterna y los espejos devuelven el código clarísimo. Responde tocando los símbolos en orden.",
        doneText: "La bola brilla tranquila, en modo fiesta." }
    ],
    objectives: [
      { flag: "talked", text: "Habla con DJ Brillo",
        hint: "Toca a DJ Brillo, a la izquierda." },
      { flag: "servilleta", text: "Busca la servilleta con el código",
        hint: "Está en la barra, con dibujos de sol, copo y luna." },
      { flag: "pilas", text: "Encuentra unas pilas",
        hint: "Mira detrás del altavoz de la derecha." },
      { flag: "linternaOn", text: "Enciende la linterna del suelo",
        hint: "Selecciona las pilas en tu mochila y toca la linterna apagada." },
      { flag: "senal", text: "Alumbra la bola y responde a su código",
        hint: "Selecciona la linterna, toca la bola y repite el orden de la servilleta: ☀️ ❄️ ☀️ 🌙" }
    ],
    puzzles: {
      senal: { type: "sequence", flag: "senal",
        title: "🪩 Responde a la bola",
        q: "Toca los símbolos en el orden de la servilleta.",
        syms: ["☀️", "❄️", "🌙", "⭐"], seq: ["☀️", "❄️", "☀️", "🌙"],
        hint: "El orden de la servilleta: sol, copo, sol, luna.",
        success: "Sol, copo, sol, luna… ¡la bola responde con una lluvia de brillos!" }
    } },
  { id: "huellas", emo: "🐾", title: "Huellas en la Montaña", stars: 4,
    brief: "Unas huellas enormes cruzan la nieve de la Montaña.",
    reward: "zapatillas-agente", maiz: 110, stamp: "caso-huellas",
    intro: "La Montaña nevada, con el Bosque al fondo. Unas huellas enormes cruzan la nieve y la Guía Rocío las mira con las aletas en la cintura.",
    solve: "¡Caso resuelto! Era Pico con unas botas de nieve gigantes. Ahora las usa para hacer huellas de broma… con permiso de la Agencia.",
    scene: { theme: "mountain", deco: [["🌙", 88, 12, 40], ["🌲", 8, 40, 54],
      ["🌲", 94, 44, 48], ["⭐", 60, 10, 20]] },
    items: {
      huella: { emo: "🐾", name: "Huella enorme", clue: true,
        desc: "La huella es enorme y tiene forma de suela de bota, con rayitas. Ningún pollito tiene las patitas así." },
      bota: { emo: "🥾", name: "Bota de nieve", clue: true,
        desc: "Una bota gigante hecha de nieve, con la suela marcada igual que las huellas enormes." },
      nota: { emo: "📝", name: "Nota del árbol", clue: true,
        desc: "La nota dice: «La clave de mi mochila es: las patitas de un pollito, su pico y los dibujos de la entrada de la Agencia»." },
      botas: { emo: "🥾", name: "Botas gigantes de mentira", clue: true,
        desc: "Unas botas de nieve gigantes de mentira, huecas por dentro. ¡Alguien se las calzó para gastar una broma!" }
    },
    hotspots: [
      { id: "rocio", emo: "🐣", label: "Guía Rocío", x: 14, y: 60, size: 58,
        flag: "talked",
        text: "«¡Agente! Hay huellas enormes en la nieve y bajan hacia el Bosque por el caminito. Examina las huellas y sigue el rastro hasta la hoguera.»",
        doneText: "«Huellas, hoguera, y lo que encuentres por el camino, agente.»" },
      { id: "huellas", emo: "🐾", label: "Huellas enormes", x: 40, y: 78, size: 56,
        gives: "huella", flag: "huella",
        text: "Las huellas son ENORMES y tienen forma de suela de bota, con rayitas. Apuntas la pista en tu mochila: ningún monstruo tiene suela con rayitas.",
        doneText: "Las huellas siguen ahí, enormes y con rayitas." },
      { id: "hoguera", emo: "🔥", label: "Hoguera del Bosque", x: 64, y: 62, size: 58,
        needFlag: "huella", lockedText: "La hoguera calienta de maravilla, pero primero examina las huellas enormes.",
        gives: "bota", flag: "bota",
        text: "Junto a la hoguera, derritiéndose despacito, hay una bota gigante hecha de nieve. Su suela tiene exactamente la forma de las huellas…",
        doneText: "La hoguera crepita. La bota de nieve ya es casi un charquito." },
      { id: "arbol", emo: "🌲", label: "Pino con nota", x: 86, y: 52, size: 60,
        gives: "nota", flag: "nota",
        text: "Clavada en el pino hay una nota: «La clave de mi mochila es: las patitas de un pollito, su pico y los dibujos de la entrada de la Agencia». A tu mochila de pistas.",
        doneText: "El pino ya no guarda notas, solo nieve en las ramas." },
      { id: "mochila", emo: "🎒", label: "Mochila con clave", x: 50, y: 46, size: 54,
        needFlag: "nota", lockedText: "Una mochila con candado de 3 números. Sin la clave no se abre ni a picotazos. Busca alguna nota por aquí.",
        puzzle: "clave",
        doneText: "La mochila ya está abierta y vacía." },
      { id: "cueva", emo: "🕳️", label: "Entrada del Bosque", x: 24, y: 38, size: 54,
        needFlag: "mochila", lockedText: "El rastro entra en el Bosque, pero aún te faltan pruebas. Sigue investigando, agente.",
        puzzle: "deduccion",
        doneText: "El Bosque ya no esconde ningún monstruo. Solo a Pico riéndose." }
    ],
    objectives: [
      { flag: "talked", text: "Habla con la Guía Rocío",
        hint: "Toca a la Guía Rocío, a la izquierda." },
      { flag: "huella", text: "Examina las huellas enormes",
        hint: "Toca las huellas de la nieve y fíjate en su forma." },
      { flag: "bota", text: "Sigue el rastro hasta la hoguera",
        hint: "Junto a la hoguera hay algo derritiéndose que encaja con las huellas." },
      { flag: "nota", text: "Busca una nota en el pino",
        hint: "El pino de la derecha tiene algo clavado en el tronco." },
      { flag: "mochila", text: "Abre la mochila con la clave de la nota",
        hint: "Patitas de un pollito: 2. Su pico: 1. Dibujos de la entrada de la Agencia: 4." },
      { flag: "deducido", text: "Ve a la entrada del Bosque y deduce la verdad",
        hint: "Botas gigantes de mentira, huellas con suela… ¿monstruo o broma?" }
    ],
    puzzles: {
      clave: { type: "code", flag: "mochila", code: "214", gives: "botas",
        title: "🎒 Candado de la mochila",
        q: "Pon los 3 números de la clave de la nota.",
        hint: "Patitas de un pollito (2), su pico (1) y los dibujos de la entrada de la Agencia (4).",
        success: "2… 1… 4… ¡clic! Dentro de la mochila hay unas botas de nieve gigantes de mentira, huecas por dentro." },
      deduccion: { type: "choice", flag: "deducido",
        title: "🐾 ¿De quién son las huellas?",
        q: "Huellas enormes con suela de bota y unas botas gigantes de mentira en la mochila… ¿qué ha pasado?",
        opts: ["Un monstruo de la Montaña ha bajado al Bosque",
               "Alguien caminó con botas de nieve gigantes de mentira para gastar una broma",
               "El barco visitante salió a pasear por la nieve"],
        ok: 1,
        hint: "La bota de nieve y las botas de mentira son la clave: alguien se las calzó para asustar.",
        success: "¡Exacto! Entre los pinos se oye una risita: es Pico, con las botas gigantes puestas." }
    } },
  { id: "biblioteca", emo: "📚", title: "El libro que susurra", stars: 4,
    brief: "Un libro de la Biblioteca susurra de noche y le faltan páginas.",
    reward: "gafas-lupa-agente", maiz: 130, stamp: "caso-biblioteca",
    intro: "La Biblioteca, con olor a papel y a silencio. La Bibliotecaria Tinta te espera junto al atril: anoche, un libro susurró su nombre.",
    solve: "Dentro del cofre estaba el final del cuento… y unas gafas lupa de agente. El libro ya duerme tranquilo, con todas sus páginas.",
    scene: { theme: "library", deco: [["🕯️", 8, 80, 38], ["🪟", 90, 20, 48],
      ["🌙", 90, 12, 30], ["📖", 14, 18, 40]] },
    items: {
      marcapaginas: { emo: "🔖", name: "Marcapáginas arcoíris", clue: true,
        desc: "El marcapáginas tiene los colores del arcoíris en orden: 🔴 🟡 🟢 🔵 🟣 y una flecha que apunta al atril." },
      pagina: { emo: "📄", name: "Página suelta", clue: true,
        desc: "La página suelta dice con letras borrosas: «Al revés del arcoíris se abre el cofre». Necesitas leerla bien con una lupa." },
      lupa: { emo: "🔍", name: "Lupa de biblioteca",
        desc: "Una lupa grande y brillante. Con ella se lee hasta la letra más borrosa." }
    },
    hotspots: [
      { id: "tinta", emo: "🐣", label: "Bibliotecaria", x: 16, y: 60, size: 58,
        flag: "talked",
        text: "«Agente, el libro de cuentos del atril susurra de noche y le faltan páginas. La estantería de colores está desordenada: si la ordenas como el arcoíris, quizá el libro se calme.»",
        doneText: "«Estantería como el arcoíris, página en el atril y lupa en el cajón, agente.»" },
      { id: "estanteria", emo: "📚", label: "Estantería de colores", x: 42, y: 44, size: 64,
        needFlag: "talked", lockedText: "Los libros de colores están en desorden. Primero habla con la Bibliotecaria Tinta.",
        puzzle: "libros",
        doneText: "Los libros duermen en orden de arcoíris, tan tranquilos." },
      { id: "atril", emo: "📖", label: "Atril", x: 66, y: 66, size: 56,
        needFlag: "libros", lockedText: "El libro del atril está cerrado y gruñón. Ordena primero la estantería de colores.",
        gives: "pagina", flag: "pagina",
        text: "Al acercarte, el libro se abre solo por una página suelta con letras borrosas. La guardas con cuidado en tu mochila de pistas.",
        doneText: "El libro del atril respira despacito, como dormido." },
      { id: "cajon", emo: "🗄️", label: "Cajón escritorio", x: 82, y: 80, size: 58,
        gives: "lupa", flag: "lupa",
        text: "En el cajón del escritorio hay una lupa grande y brillante. ¡A tu mochila, agente!",
        doneText: "El cajón ya solo guarda clips y un lápiz mordido." },
      { id: "libro", emo: "📕", label: "El libro que susurra", x: 66, y: 36, size: 56,
        needFlag: "pagina", lockedText: "El libro susurra bajito. Necesitas su página suelta y algo para leerla bien.",
        useItem: "lupa", useFlag: "leido",
        text: "El libro susurra… pero las letras de su página están demasiado borrosas para leerlas a simple vista.",
        useText: "Con la lupa, la página se lee clarísima: «Al revés del arcoíris se abre el cofre». ¡Esa es la clave del cofre de la esquina!",
        doneText: "El libro ya no susurra: espera su final, tranquilo." },
      { id: "cofre", emo: "🧰", label: "Cofre de colores", x: 30, y: 82, size: 56,
        needFlag: "leido", lockedText: "Un cofre con 5 botones de colores. Sin leer la página suelta no sabrás el orden.",
        puzzle: "cofre",
        doneText: "El cofre ya está abierto y vacío. El cuento tiene su final." }
    ],
    objectives: [
      { flag: "talked", text: "Habla con la Bibliotecaria Tinta",
        hint: "Toca a la Bibliotecaria Tinta, a la izquierda." },
      { flag: "libros", text: "Ordena la estantería como el arcoíris",
        hint: "Toca la estantería y ordena los libros: rojo, amarillo, verde, azul, morado." },
      { flag: "pagina", text: "Coge la página suelta del atril",
        hint: "Con la estantería ordenada, el libro del atril se abrirá solo." },
      { flag: "lupa", text: "Busca una lupa para leer la página",
        hint: "Mira en el cajón del escritorio, a la derecha." },
      { flag: "leido", text: "Lee la página con la lupa sobre el libro",
        hint: "Selecciona la lupa en tu mochila y toca el libro que susurra." },
      { flag: "cofre", text: "Abre el cofre de colores",
        hint: "La página lo dice: al revés del arcoíris. Morado, azul, verde, amarillo, rojo." }
    ],
    puzzles: {
      libros: { type: "order", flag: "libros", gives: "marcapaginas",
        title: "📚 Ordena la estantería",
        q: "Toca los libros en orden de arcoíris: rojo, amarillo, verde, azul, morado.",
        items: [
          { id: "azul", emo: "🔵", label: "Libro azul", size: 40 },
          { id: "rojo", emo: "🔴", label: "Libro rojo", size: 40 },
          { id: "morado", emo: "🟣", label: "Libro morado", size: 40 },
          { id: "amarillo", emo: "🟡", label: "Libro amarillo", size: 40 },
          { id: "verde", emo: "🟢", label: "Libro verde", size: 40 }
        ],
        order: ["rojo", "amarillo", "verde", "azul", "morado"],
        hint: "El arcoíris empieza en el rojo y termina en el morado.",
        success: "Rojo, amarillo, verde, azul, morado… ¡y entre los libros aparece un marcapáginas arcoíris!" },
      cofre: { type: "sequence", flag: "cofre",
        title: "🧰 El cofre de colores",
        q: "Toca los colores al revés del arcoíris, como dice la página.",
        syms: ["🔴", "🟡", "🟢", "🔵", "🟣"],
        seq: ["🟣", "🔵", "🟢", "🟡", "🔴"],
        hint: "Al revés del arcoíris: morado, azul, verde, amarillo, rojo.",
        success: "Morado, azul, verde, amarillo, rojo… ¡clac! El cofre se abre con un suspiro de papel." }
    } },
  { id: "reloj", emo: "🕰️", title: "El reloj sin campana", stars: 5,
    brief: "El reloj de la Plaza se ha parado y la campana no suena.",
    reward: "capa-agente", maiz: 160, stamp: "caso-reloj",
    intro: "La Plaza central, en silencio. El reloj de la torre está parado, la campana no suena y el Relojero Tic se rasca la coronilla.",
    solve: "¡DONG, DONG, DONG! La campana vuelve a sonar en la Plaza y el Relojero Tic te regala su capa de agente por el trabajo bien hecho.",
    scene: { theme: "plaza", deco: [["☀️", 90, 12, 42], ["🌳", 8, 42, 54],
      ["🏠", 92, 52, 48], ["☁️", 24, 12, 40]] },
    items: {
      engrP: { emo: "⚙️", name: "Engranaje pequeño",
        desc: "Un engranaje pequeño y brillante, con los dientes perfectos." },
      engrM: { emo: "⚙️", name: "Engranaje mediano",
        desc: "Un engranaje mediano, mojado de la fuente. Todavía gotea." },
      engrG: { emo: "⚙️", name: "Engranaje grande",
        desc: "Un engranaje grande y pesado. Este es el corazón del reloj." },
      iman: { emo: "🧲", name: "Imán",
        desc: "Un imán rojo y blanco. Atrae todo lo que sea de metal… incluso bajo el agua." },
      postal: { emo: "📮", name: "Postal antigua", clue: true,
        desc: "La postal muestra la Plaza con el reloj marcando las 5:00 y la campana sonando. «A las cinco en punto, como siempre»." }
    },
    hotspots: [
      { id: "tic", emo: "🐣", label: "Relojero Tic", x: 13, y: 62, size: 58,
        flag: "talked",
        text: "«Agente, al reloj le faltan sus tres engranajes: el pequeño, el mediano y el grande. Se me cayeron por la Plaza al limpiarlos. Y sin engranajes, la campana no suena ni a la hora en punto.»",
        doneText: "«Tres engranajes, agente: pequeño, mediano y grande. Y la hora de la campana está en alguna postal…»" },
      { id: "maceta", emo: "🪴", label: "Maceta", x: 32, y: 82, size: 56,
        gives: "engrP", flag: "engrP",
        text: "Entre las flores de la maceta brilla algo redondo… ¡el engranaje pequeño! A tu mochila.",
        doneText: "La maceta ya solo tiene flores y una mariquita." },
      { id: "banco", emo: "🪑", label: "Banco", x: 50, y: 84, size: 58,
        gives: "iman", flag: "iman",
        text: "Bajo el banco hay un imán olvidado. Esto puede pescar cosas de metal… ¡a tu mochila!",
        doneText: "Bajo el banco solo queda sombra fresquita." },
      { id: "fuente", emo: "⛲", label: "Fuente", x: 70, y: 72, size: 74,
        useItem: "iman", useFlag: "engrM", useGives: "engrM",
        lockedText: "En el fondo de la fuente brilla algo redondo y de metal, pero el agua está fría y honda para tus aletas.",
        text: "En el fondo de la fuente brilla algo de metal…",
        useText: "Bajas el imán con cuidado… ¡clanc! Pesca el engranaje mediano del fondo de la fuente. A tu mochila, goteando.",
        doneText: "La fuente ya solo tiene agua y monedas de los deseos." },
      { id: "escalera", emo: "🪜", label: "Escalera", x: 84, y: 58, size: 52,
        flag: "escalera",
        text: "Apoyas la escalera contra la torre del reloj. Ahora ya puedes llegar al nido de arriba.",
        doneText: "La escalera ya está apoyada contra la torre." },
      { id: "nido", emo: "🪺", label: "Nido de la torre", x: 84, y: 30, size: 50,
        needFlag: "escalera", lockedText: "El nido está muy alto. Necesitas apoyar la escalera contra la torre primero.",
        gives: "engrG", flag: "engrG",
        text: "En el nido de la torre, entre ramitas, está el engranaje grande: un pajarito lo había adoptado como espejo. Te lo deja con una reverencia.",
        doneText: "El pajarito del nido te saluda con el ala." },
      { id: "buzon", emo: "📮", label: "Buzón", x: 24, y: 44, size: 50,
        gives: "postal", flag: "postal",
        text: "En el buzón hay una postal antigua: la Plaza, el reloj marcando las 5:00 y la campana sonando. «A las cinco en punto, como siempre». A tu mochila de pistas.",
        doneText: "El buzón ya está vacío, esperando cartas nuevas." },
      { id: "reloj", emo: "🕰️", label: "El reloj", x: 52, y: 38, size: 72,
        needItems: ["engrP", "engrM", "engrG"],
        lockedText: "Al reloj le faltan sus tres engranajes: pequeño, mediano y grande. Sin los tres no se puede montar.",
        puzzle: "engranajes",
        doneText: "El reloj hace tic, tac, tic, tac… como debe ser." },
      { id: "campana", emo: "🔔", label: "La campana", x: 64, y: 15, size: 50,
        needFlag: "engranajes", lockedText: "La campana está muda: primero monta los engranajes del reloj.",
        puzzle: "hora",
        doneText: "La campana suena a las cinco en punto, como siempre." }
    ],
    objectives: [
      { flag: "talked", text: "Habla con el Relojero Tic",
        hint: "Toca al Relojero Tic, a la izquierda." },
      { flag: "engrP", text: "Encuentra el engranaje pequeño",
        hint: "Mira entre las flores de la maceta." },
      { flag: "engrM", text: "Pesca el engranaje mediano de la fuente",
        hint: "Bajo el banco hay un imán. Selecciónalo y toca la fuente." },
      { flag: "engrG", text: "Coge el engranaje grande del nido",
        hint: "Apoya primero la escalera contra la torre y luego toca el nido." },
      { flag: "postal", text: "Busca la hora de la campana en el buzón",
        hint: "En el buzón hay una postal antigua de la Plaza." },
      { flag: "engranajes", text: "Monta los engranajes en el reloj, de menor a mayor",
        hint: "Con los tres engranajes en la mochila, toca el reloj y colócalos de menor a mayor." },
      { flag: "hora", text: "Pon el reloj a la hora de la campana",
        hint: "La postal lo dice: a las cinco en punto. Hora 5, minutos 00." }
    ],
    puzzles: {
      engranajes: { type: "order", flag: "engranajes",
        title: "⚙️ Monta los engranajes",
        q: "Coloca los engranajes de menor a mayor.",
        items: [
          { id: "mediano", emo: "⚙️", label: "Engranaje mediano", size: 44 },
          { id: "grande", emo: "⚙️", label: "Engranaje grande", size: 58 },
          { id: "pequeno", emo: "⚙️", label: "Engranaje pequeño", size: 32 }
        ],
        order: ["pequeno", "mediano", "grande"],
        hint: "Primero el pequeño, luego el mediano y al final el grande.",
        success: "Pequeño, mediano, grande… ¡tic, tac! El reloj vuelve a andar." },
      hora: { type: "dials", flag: "hora",
        title: "🔔 La hora de la campana",
        q: "Pon el reloj a la hora que dice la postal y pulsa «Probar».",
        dials: [
          { label: "Hora", min: 1, max: 12, step: 1, start: 3, target: 5 },
          { label: "Minutos", min: 0, max: 45, step: 15, start: 30, target: 0, pad: true }
        ],
        hint: "La postal muestra el reloj a las 5:00, con la campana sonando.",
        success: "Las cinco en punto… ¡DONG, DONG, DONG! La campana suena en toda la Plaza." }
    } },
  { id: "caja", emo: "🔐", title: "La gran caja fuerte", stars: 5,
    brief: "La prueba final: la caja fuerte de la Agencia guarda un tesoro.",
    reward: "corona-agente", maiz: 220, stamp: "caso-caja",
    intro: "La base de la Agencia, a media luz. Muse te espera junto a la gran caja fuerte: dentro hay un tesoro para quien supere la prueba final. Láseres, claves y símbolos… todo lo que has aprendido.",
    solve: "La caja fuerte se abre y dentro, sobre un cojín de terciopelo, brilla la Corona de agente legendario. Muse te la pone con una reverencia: «La isla está en buenas aletas».",
    scene: { theme: "vault", deco: [["⭐", 50, 10, 34], ["✨", 12, 14, 24],
      ["✨", 88, 14, 24]] },
    items: {
      nota: { emo: "📝", name: "Nota de las pantallas", clue: true,
        desc: "La nota dice: «La clave del escritorio es: los casos de la Agencia, los dibujos de la entrada y las patitas de un pollito»." },
      tarjeta: { emo: "💳", name: "Tarjeta de agente",
        desc: "Una tarjeta dorada de agente. Seguro que apaga algún láser de por aquí." },
      patron: { emo: "📋", name: "Patrón de luces", clue: true,
        desc: "Las luces de las vitrinas brillan así: encendida, apagada, encendida, encendida." },
      llaveOro: { emo: "🗝️", name: "Llave dorada",
        desc: "La llave dorada de la gran caja fuerte. Pesa como un tesoro." }
    },
    hotspots: [
      { id: "muse", emo: "🐣", label: "Muse", x: 14, y: 60, size: 58,
        flag: "talked",
        text: "«Agente, esta es la prueba final. La gran caja fuerte guarda un tesoro, pero está protegida por láseres, un panel de luces y un código de símbolos. Las pantallas te darán la primera pista. Si te atascas, sal y vuelve: el caso empezará de cero, como siempre.»",
        doneText: "«Pantallas, escritorio, láseres, vitrinas, panel y caja fuerte. Tú puedes, agente.»" },
      { id: "pantallas", emo: "🖥️", label: "Pantallas", x: 38, y: 36, size: 66,
        gives: "nota", flag: "nota",
        text: "En las pantallas parpadea una nota: «La clave del escritorio es: los casos de la Agencia, los dibujos de la entrada y las patitas de un pollito». A tu mochila de pistas.",
        doneText: "Las pantallas muestran la isla tranquila, de momento." },
      { id: "escritorio", emo: "🗄️", label: "Escritorio con clave", x: 38, y: 76, size: 64,
        needFlag: "nota", lockedText: "El escritorio tiene un candado de 3 números. Busca la pista en las pantallas primero.",
        puzzle: "clave",
        doneText: "El escritorio ya está abierto y vacío." },
      { id: "laser", emo: "🚨", label: "Panel láser", x: 62, y: 56, size: 54,
        useItem: "tarjeta", useFlag: "laserOff", consume: true,
        lockedText: "Unos láseres rojos protegen el panel de luces. Necesitas una tarjeta de agente para apagarlos.",
        text: "Láseres rojos cruzan la sala. Hay un lector de tarjetas junto al panel.",
        useText: "Pasas la tarjeta dorada por el lector… ¡bip! Los láseres se apagan uno a uno. Camino libre, agente.",
        doneText: "Los láseres duermen. El panel de luces está a tu alcance." },
      { id: "vitrinas", emo: "🏆", label: "Vitrinas de premios", x: 86, y: 62, size: 58,
        gives: "patron", flag: "patron",
        text: "Las luces de las vitrinas brillan con un patrón: encendida, apagada, encendida, encendida. Lo apuntas en tu mochila de pistas.",
        doneText: "Tus premios brillan tras el cristal. ¡Qué bonitos!" },
      { id: "panel", emo: "🎛️", label: "Panel de luces", x: 62, y: 82, size: 62,
        needFlag: "laserOff", lockedText: "El panel de luces está tras los láseres. Apágalos primero con una tarjeta.",
        puzzle: "luces",
        doneText: "El panel brilla con el patrón correcto." },
      { id: "caja", emo: "🔐", label: "Gran caja fuerte", x: 84, y: 34, size: 68,
        useItem: "llaveOro", useFlag: "cajaAbierta", consume: true, puzzle: "simbolos",
        lockedText: "La gran caja fuerte tiene una cerradura dorada y un teclado de símbolos. Necesitas su llave dorada.",
        text: "La gran caja fuerte. Cerradura dorada y teclado de símbolos de tus casos anteriores.",
        useText: "La llave dorada gira con un clanc solemne… pero queda el último código: los símbolos de tus casos, en orden.",
        doneText: "La caja fuerte está abierta. El tesoro es tuyo, agente." }
    ],
    objectives: [
      { flag: "talked", text: "Habla con Muse",
        hint: "Toca a Muse, a la izquierda de la base." },
      { flag: "nota", text: "Lee la nota de las pantallas",
        hint: "Toca las pantallas del fondo: ahí está la pista de la clave." },
      { flag: "cajon", text: "Abre el escritorio con la clave",
        hint: "Casos de la Agencia: 9. Dibujos de la entrada: 4. Patitas de un pollito: 2." },
      { flag: "laserOff", text: "Apaga los láseres con la tarjeta",
        hint: "Selecciona la tarjeta dorada y toca el panel láser." },
      { flag: "patron", text: "Mira el patrón de luces de las vitrinas",
        hint: "Toca las vitrinas de premios y fíjate en qué luces brillan." },
      { flag: "panel", text: "Repite el patrón en el panel de luces",
        hint: "Encendida, apagada, encendida, encendida. Luego pulsa «Probar»." },
      { flag: "final", text: "Abre la caja fuerte y pon el código de símbolos",
        hint: "Llave dorada en la caja y luego los símbolos de tus casos: 🌽 🌙 ⚓ ☀️ ❄️" }
    ],
    puzzles: {
      clave: { type: "code", flag: "cajon", code: "942", gives: "tarjeta",
        title: "🗄️ Candado del escritorio",
        q: "Pon los 3 números de la nota de las pantallas.",
        hint: "Casos de la Agencia (9), dibujos de la entrada (4) y patitas de un pollito (2).",
        success: "9… 4… 2… ¡clic! Dentro del escritorio hay una tarjeta dorada de agente." },
      luces: { type: "switches", flag: "panel", gives: "llaveOro",
        title: "🎛️ Panel de luces",
        q: "Deja las luces como las de las vitrinas y pulsa «Probar».",
        labels: ["Luz 1", "Luz 2", "Luz 3", "Luz 4"],
        target: [1, 0, 1, 1],
        hint: "El patrón de las vitrinas: encendida, apagada, encendida, encendida.",
        success: "Encendida, apagada, encendida, encendida… ¡un compartimento secreto se abre y dentro está la llave dorada!" },
      simbolos: { type: "sequence", flag: "final",
        title: "🔐 El código de los casos",
        q: "Toca los símbolos de tus primeros casos, en orden.",
        syms: ["🌽", "🌙", "⚓", "☀️", "❄️", "⭐"],
        seq: ["🌽", "🌙", "⚓", "☀️", "❄️"],
        hint: "Maíz de la Granja, luna del Faro, ancla del Muelle, sol de la Discoteca y copo de la Montaña.",
        success: "Maíz, luna, ancla, sol, copo… ¡CLANC! La gran caja fuerte se abre." }
    } }
];
/* El código de la primera entrada (v2.27.0): 4 dibujos en
   plaquitas escondidas por la isla, en orden. Muse da las
   pistas en la Plaza; el código se pone tocando la estantería
   del Refugio (se entra por la Montaña). Una vez abierto, la
   estantería ya no lo pide nunca más. */
var CODE_GLYPHS = [
  { id: "maiz", sym: "🌽", name: "maíz", zone: "granja", u: 0.58, v: 0.92,
    where: "la Granja, junto al maizal" },
  { id: "nieve", sym: "❄️", name: "copo de nieve", zone: "bosque", u: 0.34, v: 0.92,
    where: "el Bosque nevado, junto a la fogata" },
  { id: "estrella", sym: "⭐", name: "estrella", zone: "faro", u: 0.63, v: 0.92,
    where: "el Faro, a la derecha del banco" },
  { id: "ancla", sym: "⚓", name: "ancla", zone: "muelle", u: 0.38, v: 0.92,
    where: "el Muelle, sobre la tarima de madera" }
];
var CODE_PAD = [
  { sym: "🌽", name: "maíz" }, { sym: "❄️", name: "copo de nieve" },
  { sym: "⭐", name: "estrella" }, { sym: "⚓", name: "ancla" },
  { sym: "🌙", name: "luna" }, { sym: "🐚", name: "concha" },
  { sym: "🍄", name: "seta" }, { sym: "🔔", name: "campana" }
];
function loadAgentState() {
  var raw = store.get("agent", null);
  /* active/stage quedan en el guardado por compatibilidad,
     pero ya no se usan: el progreso de un caso no se guarda */
  var st = { agent: false, points: 0, done: [], active: "", stage: "",
    codeDone: false, codeFound: [], codeStarted: false };
  if (raw && typeof raw === "object") {
    st.agent = raw.agent === true;
    st.points = clamp(Math.floor(Number(raw.points) || 0), 0, 10);
    if (Array.isArray(raw.done))
      st.done = raw.done.filter(function (id, i) {
        return raw.done.indexOf(id) === i &&
          AGENT_MISSIONS.some(function (m) { return m.id === id; });
      });
    if (!st.agent) st.points = 0;
    if (Array.isArray(raw.codeFound))
      st.codeFound = CODE_GLYPHS.filter(function (g) {
        return raw.codeFound.indexOf(g.id) >= 0;
      }).map(function (g) { return g.id; });
    /* Quien ya era agente entró en la base antes del código:
       no se le vuelve a pedir */
    st.codeDone = raw.codeDone === true || st.agent;
    st.codeStarted = raw.codeStarted === true ||
      st.codeFound.length > 0 || st.codeDone;
  }
  return st;
}
var agentState = loadAgentState();
me.agentRank = agentRank();
function saveAgentState() { store.set("agent", agentState); }
function agentRank() {
  return agentState.agent ? clamp(agentState.points, 1, 4) : 0;
}
function agentRankName(rank) { return AGENT_RANKS[clamp(rank || 0, 0, 4)] || ""; }
/* Cosmetico de agente ganado: queda tuyo para siempre y te
   lo pones al momento, como al comprar en la tienda */
function grantAgentItem(id) {
  var item = shopItemFor("acc", id);
  if (item && ownedItems.indexOf(item.id) < 0) {
    ownedItems.push(item.id);
    store.set("owned", ownedItems);
  }
  equipAccById(id);
}
function refreshAgentPin() {
  var pin = $("#agentPin");
  if (!pin) return;
  var rank = agentRank();
  pin.hidden = !rank;
  if (rank) $("#agentPinRank").textContent = agentRankName(rank);
}
/* Insignias de casos resueltos antes de que existieran
   (v3.0.0): se conceden sin aviso ni premio, una sola vez */
agentState.done.forEach(function (id) {
  var mis = AGENT_MISSIONS.filter(function (m) { return m.id === id; })[0];
  if (mis && mis.stamp) grantStamp(mis.stamp, true);
});
function becomeAgent() {
  agentState.agent = true;
  agentState.codeDone = true;
  agentState.points = Math.max(agentState.points, 1);
  saveAgentState();
  grantAgentItem("gafas-agente");
  grantAgentItem("placa-agente");
  me.agentRank = agentRank();
  refreshAgentPin();
  netSendPresence();
  grantStamp("agente");
  sfx("buy");
  spawnParticles(me, "⭐", 8);
  queueToast("star", "🕵️ ¡Ya eres agente de la Agencia Pío!",
    "Placa y gafas puestas. Tu rango: " + agentRankName(agentRank()) +
    ". La mesa de misiones te espera.", "sparkle");
}
/* Las plaquitas solo brillan si la búsqueda ha empezado (al
   tocar la estantería o al pedir pista a Muse), si aún no has
   abierto la Agencia y si esa aún no la has encontrado */
function updateCodeGlyphs() {
  if (typeof agentState === "undefined" || !agentState) return;
  CODE_GLYPHS.forEach(function (g, i) {
    var btn = $("#codeGlyph" + i);
    if (!btn) return;
    var show = agentState.codeStarted && !agentState.codeDone &&
      agentState.codeFound.indexOf(g.id) < 0 &&
      me.zone === g.zone && roomGeom && entered;
    btn.style.display = show ? "flex" : "none";
    if (!show) return;
    var pt = roomPoint(g.u, g.v);
    btn.style.left = pt.x + "px";
    btn.style.top = pt.y + "px";
  });
}
function codeGlyphTap(i) {
  var g = CODE_GLYPHS[i];
  if (!g || agentState.codeDone || me.zone !== g.zone ||
      agentState.codeFound.indexOf(g.id) >= 0) return;
  agentState.codeStarted = true;
  agentState.codeFound.push(g.id);
  saveAgentState();
  updateCodeGlyphs();
  sfx("sparkle");
  spawnParticles(me, g.sym, 7);
  showBubble(me, g.sym + " ¡Dibujo " + (i + 1) + " de 4!", 3200);
  var left = CODE_GLYPHS.length - agentState.codeFound.length;
  queueToast("star", "🎨 ¡Dibujo " + (i + 1) + " de 4! " + g.sym,
    left > 0
      ? "Apúntalo en tu libretita: va en el sitio " + (i + 1) +
        " del código. Muse, en la Plaza, te da la pista del siguiente."
      : "¡Ya tienes los 4! Ve al Refugio entrando por la Montaña, " +
        "toca la estantería y pon los dibujos en orden: 1, 2, 3 y 4.",
    "sparkle");
}
/* La pista de Muse: el primer dibujo que te falta y dónde se
   pone el código cuando los tengas todos */
function museCodeHint() {
  var next = null, nextIdx = -1;
  CODE_GLYPHS.forEach(function (g, i) {
    if (!next && agentState.codeFound.indexOf(g.id) < 0) {
      next = g; nextIdx = i;
    }
  });
  if (!next)
    return "🕵️ ¡Ya tienes los 4 dibujos! Ve a la Montaña, entra en " +
      "el Refugio, toca la estantería del libro dorado y ponlos " +
      "en orden: 1, 2, 3 y 4. ¡La Agencia te espera!";
  return "🕵️ Psst… el dibujo " + (nextIdx + 1) + " está escondido en " +
    next.where + ". Toca la plaquita que brilla ✨ Y cuando tengas " +
    "los 4, ponlos en la estantería del Refugio, entrando por la Montaña 🏔️";
}
/* ---------- Ventana de la Agencia ---------- */
var agencyMode = "missions", agencyTestStep = 0;
var codeEntry = [], codeSolved = false, codeChecking = false;
function agencyHeroHTML(title, text) {
  return '<div class="agency-hero"><div class="agency-face" aria-hidden="true">' +
    chickSVG("perla", normalizeAccs({ head: "crown", eyes: "gafas-agente",
      neck: "placa-agente", body: "traje-noche", back: "alas-angel" }), false, 2) +
    '</div><div><b>' + title + '</b><span>' + text + '</span></div></div>';
}
function agencyRankHTML() {
  var rank = agentRank();
  var stars = "";
  for (var i = 1; i <= 4; i++) stars += i <= rank ? "⭐" : "☆";
  var next = rank >= 4 ? "Rango máximo. ¡Leyenda de la isla!"
    : "Siguiente rango: " + agentRankName(rank + 1) +
      " (completa " + (rank === 1 ? "tu primera misión" : "otra misión") + ")";
  return '<div class="agency-rank"><span class="agency-stars" aria-hidden="true">' +
    stars + '</span><div><b>' + agentRankName(rank) + '</b><span>' +
    next + '</span></div></div>';
}
function renderAgency() {
  var body = $("#agencyBody");
  if (agencyMode !== "case") destroyCasePhaser();
  $("#agency").classList.toggle("case-mode", agencyMode === "case");
  $("#agencyTitle").textContent = agencyMode === "rewards"
    ? "🏆 Vitrina de premios"
    : agencyMode === "case" && caseRun && missionById(caseRun.id)
      ? "🕵️ Caso " + (missionIndex(caseRun.id) + 1) + ": " +
        missionById(caseRun.id).title
      : "🕵️ Agencia Pío";
  if (agencyMode === "rewards") { renderAgencyRewards(body); return; }
  if (agencyMode === "code") { renderAgencyCode(body); return; }
  if (agencyMode === "test") { renderAgencyTest(body); return; }
  if (agencyMode === "case") { renderAgencyCase(body); return; }
  /* Mesa de misiones */
  var html = "";
  if (!agentState.agent) {
    html += agencyHeroHTML("Soy Muse, jefe de la Agencia Pío 🕵️",
      "Has encontrado la base secreta. Para ser agente hay que pasar una prueba cortita de observación. ¿Te atreves?") +
      '<button class="big-btn" id="agencyTestBtn" type="button">⭐ Hacer la prueba de agente</button>' +
      '<button class="agency-rewards-btn" id="agencyRewardsBtn" type="button">' +
      "🏆 Ver las vitrinas de premios</button>";
    body.innerHTML = html;
    $("#agencyTestBtn").addEventListener("click", function () {
      agencyMode = "test"; agencyTestStep = 0; renderAgency();
    });
    $("#agencyRewardsBtn").addEventListener("click", function () {
      agencyMode = "rewards"; renderAgency();
    });
    return;
  }
  var next = nextMission();
  html += agencyHeroHTML("Mesa de misiones 📁",
    next
      ? "Tu próximo caso: <b>" + next.title + "</b>. Cada caso es una " +
        "escena point &amp; click: examina, recoge pistas, usa tu mochila " +
        "y resuelve el acertijo. Si sales, el progreso no se guarda."
      : "Los 9 casos están resueltos. Puedes repetir el que quieras " +
        "por diversión, agente legendario.") +
    agencyRankHTML() +
    '<button class="agency-rewards-btn" id="agencyRewardsBtn" type="button">' +
    "🏆 Vitrina de premios · " + agentState.done.length + " de " +
    AGENT_MISSIONS.length + " conseguidos</button>";
  AGENT_MISSIONS.forEach(function (mis, idx) {
    var st = missionState(idx);
    var rewardName = (ACC_INFO[mis.reward] || {}).name || mis.reward;
    var stamp = stampDef(mis.stamp);
    html += '<div class="agency-mission' +
      (st.done ? " done" : st.next ? " active" : "") + '">' +
      '<span class="agency-emo" aria-hidden="true">' + mis.emo + "</span>" +
      '<div class="agency-main"><b>Caso ' + (idx + 1) + ": " + mis.title +
      (st.done ? " ✓" : "") + "</b>" +
      "<span>" + mis.brief + "</span>" +
      '<span class="agency-reward">' + caseStars(mis) + " · 🎁 " +
      rewardName + " · +" + mis.maiz + " maíces" +
      (stamp ? " · 🏅 " + stamp.name : "") + "</span></div>";
    if (st.done)
      html += '<button type="button" data-case="' + mis.id +
        '">Repetir caso ↺</button>';
    else if (st.locked)
      html += '<button type="button" disabled>🔒 Antes el caso ' +
        idx + "</button>";
    else
      html += '<button type="button" data-case="' + mis.id +
        '">Entrar en el caso ▶</button>';
    html += "</div>";
  });
  if (agentState.done.length === AGENT_MISSIONS.length)
    html += '<p class="agency-msg">🏆 Todos los casos resueltos. La isla duerme tranquila gracias a ti, ' +
      agentRankName(agentRank()) + ".</p>";
  body.innerHTML = html;
  $("#agencyRewardsBtn").addEventListener("click", function () {
    agencyMode = "rewards"; renderAgency(); resetModalScroll("#agency");
  });
  body.querySelectorAll("[data-case]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      startCase(btn.dataset.case);
    });
  });
}
/* La vitrina por dentro: el premio de cada caso, conseguido
   o por conseguir, con su caso y sus maíces. El conseguido se
   puede poner desde aquí mismo; el siguiente te lleva a su
   caso en la mesa de misiones. */
function refreshVitrinas() {
  if (typeof me !== "undefined" && me && me.zone === "agencia" && roomGeom)
    buildFurniture("agencia");
}
function renderAgencyRewards(body) {
  var total = AGENT_MISSIONS.length, got = agentState.done.length;
  var next = nextMission();
  var intro = !agentState.agent
    ? "Estos son los premios de los 9 casos de la Agencia Pío. Hazte agente y resuelve cada caso para ganar el suyo: solo los tienen los agentes ⭐"
    : got === total
      ? "¡Vitrina completa, " + agentRankName(agentRank()) +
        "! Los " + total + " premios son tuyos 🏆"
      : "Tienes <b>" + got + " de " + total + "</b> premios. " +
        (next ? "Tu próximo caso es «" + next.title + "»."
              : "Elige tu próximo caso en la mesa de misiones.");
  var html = agencyHeroHTML("🏆 Premios de los casos", intro) +
    '<div class="reward-grid">';
  AGENT_MISSIONS.forEach(function (mis, idx) {
    var st = missionState(idx);
    var info = ACC_INFO[mis.reward] || {};
    var stamp = stampDef(mis.stamp);
    var worn = st.done && info.slot && me.accs[info.slot] === mis.reward;
    var badge = st.done ? "✓ Conseguido"
      : st.next && agentState.agent ? "⭐ Tu próximo caso"
      : "🔒 Por conseguir";
    html += '<div class="reward-card' +
      (st.done ? " done" : st.next && agentState.agent ? " active" : "") + '">' +
      '<span class="reward-badge">' + badge + "</span>" +
      '<div class="reward-thumb' + (st.done ? "" : " locked") +
      '" aria-hidden="true">' + accThumbSVG(mis.reward) +
      (st.done ? "" : '<span class="reward-lock">🔒</span>') + "</div>" +
      "<b>" + (info.name || mis.reward) + "</b>" +
      '<span class="reward-mission">' + mis.emo + " Caso " + (idx + 1) +
      ": " + mis.title + " · " + caseStars(mis) + "</span>" +
      '<span class="reward-maiz">+ ' + mis.maiz + " maíces al resolverlo" +
      (stamp ? "<br>🏅 Insignia «" + stamp.name + "»" : "") + "</span>";
    if (st.done)
      html += worn
        ? '<button type="button" disabled>Puesto ✓</button>'
        : '<button type="button" data-equip="' + mis.reward +
          '">Ponérmelo</button>';
    else if (!agentState.agent)
      html += '<button type="button" data-gotest="1">⭐ Hazte agente</button>';
    else if (st.locked)
      html += '<button type="button" disabled>Antes el caso ' + idx +
        "</button>";
    else
      html += '<button type="button" data-case="' + mis.id +
        '">Entrar en el caso ▶</button>';
    html += "</div>";
  });
  html += "</div>" +
    '<button class="agency-rewards-btn" id="agencyBackBtn" type="button">' +
    (agentState.agent ? "📁 Volver a la mesa de misiones"
                      : "🕵️ Volver con Muse") + "</button>";
  body.innerHTML = html;
  body.querySelectorAll("[data-equip]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      equipAccById(btn.dataset.equip);
      sfx("sparkle");
      spawnParticles(me, "⭐", 6);
      renderAgencyRewards(body);
    });
  });
  body.querySelectorAll("[data-case]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      startCase(btn.dataset.case);
    });
  });
  body.querySelectorAll("[data-gotest]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      agencyMode = "test"; agencyTestStep = 0; renderAgency();
      resetModalScroll("#agency");
    });
  });
  $("#agencyBackBtn").addEventListener("click", function () {
    agencyMode = "missions"; renderAgency(); resetModalScroll("#agency");
  });
}
/* La estantería cerrada: tu libretita con los dibujos que ya
   has encontrado y el teclado para poner el código en orden.
   Solo se pide la primera vez; al acertar, queda abierto. */
function renderAgencyCode(body) {
  var found = agentState.codeFound.length;
  var html = agencyHeroHTML("🔒 La estantería está cerrada",
    "Para entrar por primera vez en la Agencia Pío hay que poner " +
    "un código de <strong>4 dibujos</strong> escondidos por la isla. " +
    "<strong>Muse</strong>, en la Plaza central, te da pistas de dónde " +
    "están. Cuando los encuentres, vuelve aquí y ponlos en orden.") +
    '<div class="code-note" aria-label="Tu libretita: ' + found +
    ' de 4 dibujos encontrados">' +
    CODE_GLYPHS.map(function (g, i) {
      var has = agentState.codeFound.indexOf(g.id) >= 0;
      return '<div class="code-note-slot' + (has ? " found" : "") + '">' +
        '<span class="code-note-sym" aria-hidden="true">' +
        (has ? g.sym : "❓") + '</span><span class="code-note-num">' +
        (i + 1) + (has ? " · " + g.name : " · por buscar") +
        "</span></div>";
    }).join("") + "</div>" +
    '<div class="code-slots" id="codeSlots" aria-label="Código que estás poniendo">' +
    [0, 1, 2, 3].map(function (i) {
      return '<div class="code-slot" data-slot="' + i + '">·</div>';
    }).join("") + "</div>" +
    '<div class="code-pad" role="group" aria-label="Teclado de dibujos">' +
    CODE_PAD.map(function (d) {
      return '<button type="button" data-sym="' + d.sym +
        '" aria-label="Dibujo: ' + d.name + '">' + d.sym + "</button>";
    }).join("") + "</div>" +
    '<div class="code-actions">' +
    '<button type="button" id="codeDeleteBtn" disabled>⌫ Borrar el último</button>' +
    "</div>" +
    '<p class="agency-msg" id="agencyMsg" role="status" aria-live="polite">' +
    (found >= 4
      ? "🎨 Ya tienes los 4 dibujos: ponlos en orden, del 1 al 4."
      : "🎨 Tienes " + found + " de 4 dibujos. Pregunta a Muse en la Plaza.") +
    "</p>" +
    '<button class="big-btn" id="codeEnterBtn" type="button" hidden>' +
    "🕵️ Entrar en la Agencia Pío</button>";
  body.innerHTML = html;
  function paintEntry() {
    body.querySelectorAll(".code-slot").forEach(function (slot, i) {
      slot.textContent = codeEntry[i] || "·";
      slot.classList.toggle("filled", !!codeEntry[i]);
    });
    $("#codeDeleteBtn").disabled = !codeEntry.length || codeSolved;
  }
  paintEntry();
  body.querySelectorAll(".code-pad button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (codeSolved || codeChecking || codeEntry.length >= 4) return;
      codeEntry.push(btn.dataset.sym);
      sfx("popSoft");
      paintEntry();
      if (codeEntry.length < 4) return;
      codeChecking = true;
      var ok = CODE_GLYPHS.every(function (g, i) {
        return codeEntry[i] === g.sym;
      });
      if (ok) {
        codeSolved = true;
        codeChecking = false;
        agentState.codeDone = true;
        agentState.codeStarted = true;
        saveAgentState();
        updateCodeGlyphs();
        sfx("buy");
        spawnParticles(me, "⭐", 9);
        $("#agencyMsg").textContent =
          "🎉 ¡Código correcto! La estantería se mueve… " +
          "Ya no te lo pedirá nunca más.";
        var enterBtn = $("#codeEnterBtn");
        enterBtn.hidden = false;
        paintEntry();
        enterBtn.focus();
      } else {
        sfx("popSoft");
        $("#codeSlots").classList.add("wrong");
        $("#agencyMsg").textContent =
          "🔒 Ese no es el código. Mira tu libretita… " +
          "y si te falta algún dibujo, Muse en la Plaza te da pistas.";
        setTimeout(function () {
          codeEntry = [];
          codeChecking = false;
          var slots = $("#codeSlots");
          if (slots) slots.classList.remove("wrong");
          if (agencyMode === "code") paintEntry();
        }, 950);
      }
    });
  });
  $("#codeDeleteBtn").addEventListener("click", function () {
    if (codeSolved || codeChecking) return;
    codeEntry.pop();
    paintEntry();
  });
  $("#codeEnterBtn").addEventListener("click", function () {
    closeAgency();
    enterAgencia();
  });
}
function renderAgencyTest(body) {
  var q = AGENT_TEST[agencyTestStep];
  var html = agencyHeroHTML("Prueba de agente · " + (agencyTestStep + 1) + " de " +
      AGENT_TEST.length,
      "Sin prisa, agente en prácticas: observa, piensa y responde.") +
    '<p class="agency-q">' + q.q + '</p><div class="agency-opts">';
  q.opts.forEach(function (opt, i) {
    html += '<button type="button" data-opt="' + i + '">' + opt + "</button>";
  });
  html += '</div><p class="agency-msg" id="agencyMsg" role="status" aria-live="polite"></p>';
  body.innerHTML = html;
  body.querySelectorAll("[data-opt]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var i = Number(btn.dataset.opt);
      if (i !== q.ok) {
        btn.classList.add("wrong");
        $("#agencyMsg").textContent = "💡 " + q.hint;
        sfx("popSoft");
        return;
      }
      btn.classList.add("right");
      sfx("sparkle");
      agencyTestStep++;
      setTimeout(function () {
        if (agencyTestStep >= AGENT_TEST.length) {
          agencyMode = "missions";
          becomeAgent();
          renderAgency();
        } else renderAgency();
      }, 650);
    });
  });
}

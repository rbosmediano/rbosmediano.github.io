/* Drawtonary — palabras en español y dibujos que los bots saben trazar.
   Las recetas de bot son trazos simples (líneas, círculos, arcos) en una
   banda de 1000×750 que se centra en el lienzo cuadrado; el bot los
   dibuja poco a poco durante su turno. */
(function (global) {
  "use strict";

  var WORDS = [
    /* Animales */
    "gato", "perro", "elefante", "jirafa", "pingüino", "búho", "mariposa",
    "tortuga", "caracol", "serpiente", "caballo", "vaca", "cerdo", "oveja",
    "conejo", "ratón", "oso", "león", "tigre", "mono", "pato", "gallina",
    "pez", "tiburón", "ballena", "pulpo", "cangrejo", "araña", "abeja",
    "hormiga", "murciélago", "zorro", "lobo", "ciervo", "rana", "cocodrilo",
    "hipopótamo", "canguro", "panda", "koala", "flamenco", "águila",
    /* Comida */
    "pizza", "hamburguesa", "helado", "tarta", "manzana", "plátano",
    "naranja", "fresa", "sandía", "piña", "uva", "limón", "zanahoria",
    "tomate", "huevo frito", "pan", "queso", "chocolate", "galleta",
    "caramelo", "palomitas", "espaguetis", "sushi", "taco", "bocadillo",
    "croissant", "magdalena", "piruleta", "churros", "paella",
    /* Objetos de casa */
    "silla", "mesa", "cama", "lámpara", "reloj", "llave", "candado",
    "gafas", "sombrero", "zapato", "paraguas", "mochila", "libro",
    "lápiz", "tijeras", "teléfono", "cámara", "televisión", "ordenador",
    "teclado", "ratón de ordenador", "bombilla", "vela", "espejo",
    "cepillo de dientes", "toalla", "cuchara", "tenedor", "cuchillo",
    "taza", "botella", "caja", "globo", "cometa", "pelota", "bicicleta",
    "patinete", "guitarra", "piano", "tambor", "trompeta", "violín",
    /* Lugares y transporte */
    "casa", "castillo", "faro", "puente", "iglesia", "escuela", "hospital",
    "tienda de campaña", "coche", "autobús", "tren", "avión", "barco",
    "cohete", "helicóptero", "moto", "camión", "tractor", "submarino",
    "globo aerostático", "isla", "montaña", "volcán", "playa", "bosque",
    "desierto", "cascada", "río", "lago", "cueva", "pirámide",
    /* Naturaleza y cielo */
    "sol", "luna", "estrella", "nube", "rayo", "arcoíris", "árbol", "flor",
    "hoja", "seta", "cactus", "muñeco de nieve", "copos de nieve",
    "calabaza", "bellota", "girasol", "tulipán",
    /* Personajes y fantasía */
    "robot", "fantasma", "dragón", "unicornio", "sirena", "pirata",
    "bruja", "mago", "superhéroe", "princesa", "caballero", "vampiro",
    "zombi", "alienígena", "payaso", "bombero", "astronauta", "cocinero",
    /* Otros */
    "corazón", "corona", "tesoro", "mapa", "brújula", "ancla", "timón",
    "espada", "escudo", "varita mágica", "poción", "diamante", "moneda",
    "billete", "regalo", "cumpleaños", "navidad", "halloween", "fútbol",
    "baloncesto", "tenis", "natación", "esquí", "surf", "boxeo",
    "semáforo", "señal de stop", "buzón", "farola", "banco", "columpio",
    "tobogán", "noria", "circo", "cine", "teatro", "museo", "biblioteca",
    "sueño", "pesadilla", "abrazo", "beso", "sonrisa", "lágrima",
    "música", "baile", "fiesta", "viaje", "vacaciones", "trabajo",
    "escuela de magia", "laboratorio", "experimento", "telescopio",
    "microscopio", "imán", "batería", "enchufe", "ascensor", "escalera",
    "puerta", "ventana", "tejado", "chimenea", "jardín", "huerto"
  ];

  /* Banco ampliado: cientos de palabras más, ya clasificadas por
     dificultad (fácil 10, media 20, difícil 30), para que el mazo
     de una partida no llegue a repetirse. Dibujables, de fiesta
     familiar y sin duplicados ni casi-duplicados con las de arriba. */
  var MORE_EASY = [
    "pájaro", "gallo", "burro", "cabra", "pavo", "cisne", "foca", "delfín", "ardilla", "erizo", "topo",
    "nutria", "castor", "mapache", "cebra", "camello", "toro", "gorila", "medusa", "estrella de mar",
    "ostra", "almeja", "gusano", "mosca", "mosquito", "mariquita", "escarabajo", "lagarto", "iguana",
    "pera", "melón", "cereza", "coco", "patata", "cebolla", "ajo", "pimiento", "pepino", "lechuga",
    "maíz", "champiñón", "yogur", "miel", "zumo", "sopa", "tortilla", "empanada", "burrito", "nachos",
    "donut", "plato", "vaso", "jarra", "sartén", "olla", "escoba", "cubo", "pala", "martillo",
    "sierra", "clavo", "cuerda", "linterna", "cable", "altavoz", "micrófono", "radio", "dado", "naipe",
    "yoyó", "peonza", "canica", "patines", "monopatín", "maleta", "bufanda", "guante", "calcetín",
    "camiseta", "pantalón", "vestido", "falda", "chaqueta", "abrigo", "pijama", "bañador", "gorra",
    "collar", "anillo", "pulsera", "ojo", "nariz", "boca", "oreja", "mano", "pie", "dedo", "brazo",
    "pierna", "pelo", "diente", "lengua", "hueso", "piedra", "ola", "gota", "charco", "hielo", "fuego",
    "humo", "lluvia", "hierba", "rama", "tronco", "rosa", "margarita", "amapola", "trébol", "palmera",
    "pino", "bambú", "granja", "parque", "piscina", "puerto", "mercado", "zoo", "cabaña", "iglú",
    "torre", "túnel", "ambulancia", "taxi", "tranvía", "metro", "canoa", "balsa", "balón", "raqueta",
    "bate", "portería", "canasta", "medalla", "trofeo", "diana", "flecha", "arco", "hacha", "lanza",
    "flauta", "arpa", "maracas", "pandereta", "cuaderno", "bolígrafo", "regla", "pizarra", "clip",
    "sobre", "sello", "paquete", "papel", "sofá", "alfombra", "cortina", "armario", "nevera", "horno",
    "plancha", "peine", "jabón", "bañera", "ducha", "grifo", "rey", "reina", "bebé", "abuela",
    "abuelo", "mimo", "hada", "duende", "gigante", "momia", "esqueleto", "calavera", "policía",
    "médico", "enfermera", "profesor", "granjero", "pescador", "panadero", "cartero", "peluquero",
    "pintor", "cantante", "caldero", "disfraz", "máscara", "picnic", "acampada", "boda"
  ];
  var MORE_MEDIUM = [
    "rinoceronte", "avestruz", "pelícano", "tucán", "loro", "cuervo", "paloma", "gaviota", "halcón",
    "armadillo", "perezoso", "lémur", "suricato", "hiena", "leopardo", "guepardo", "alce", "reno",
    "búfalo", "llama", "jabalí", "tejón", "hurón", "cobaya", "hámster", "pavo real", "cigüeña",
    "golondrina", "canario", "salamandra", "camaleón", "salmón", "trucha", "atún", "sardina",
    "pez globo", "pez espada", "mantarraya", "anguila", "piraña", "caballito de mar", "erizo de mar",
    "coral", "grillo", "cigarra", "mantis", "escorpión", "ciempiés", "libélula", "saltamontes",
    "chimpancé", "orangután", "aguacate", "berenjena", "calabacín", "coliflor", "brócoli", "espárrago",
    "ensalada", "gazpacho", "croqueta", "albóndiga", "filete", "chuleta", "salchicha", "jamón",
    "chorizo", "flan", "buñuelo", "mango", "papaya", "kiwi", "granada", "albaricoque", "frambuesa",
    "mora", "arándano", "nuez", "almendra", "avellana", "cacahuete", "castaña", "pistacho", "limonada",
    "batido", "granizado", "horchata", "calamar", "langosta", "gamba", "mejillón", "destornillador",
    "alicates", "taladro", "carretilla", "regadera", "manguera", "maceta", "semilla", "batidora",
    "tostadora", "cafetera", "hervidor", "microondas", "exprimidor", "rallador", "colador", "embudo",
    "delantal", "corbata", "pajarita", "cinturón", "tirantes", "chaleco", "jersey", "camisa", "traje",
    "kimono", "casco", "botas", "sandalias", "zapatillas", "tacones", "chanclas", "triciclo",
    "auriculares", "webcam", "impresora", "escáner", "pendrive", "cargador", "dron", "satélite",
    "antena", "grúa", "excavadora", "caravana", "remolque", "trineo", "carroza", "dirigible",
    "planeador", "hidroavión", "paracaídas", "ala delta", "platillo volante", "aeropuerto", "estación",
    "acuario", "invernadero", "molino", "presa", "palacio", "catedral", "mezquita", "templo", "pagoda",
    "rascacielos", "supermercado", "librería", "papelería", "joyería", "floristería", "peluquería",
    "lavandería", "taller", "gasolinera", "cárcel", "comisaría", "detective", "ladrón", "juez",
    "camarero", "pastelero", "carnicero", "bibliotecario", "científico", "explorador", "veterinario",
    "dentista", "marinero", "piloto", "taxista", "repartidor", "jardinero", "fontanero",
    "electricista", "carpintero", "albañil", "basurero", "socorrista", "árbitro", "entrenador",
    "centauro", "cíclope", "fénix", "trol", "elfo", "pegaso", "tritón", "hombre lobo", "golf", "rugby",
    "béisbol", "voleibol", "balonmano", "hockey", "patinaje", "gimnasia", "escalada", "remo", "buceo",
    "pesca", "esgrima", "judo", "kárate", "maratón", "saxofón", "acordeón", "xilófono", "tocadiscos",
    "vinilo", "estantería", "cajón", "lavadora", "aspiradora", "secador", "champú", "inodoro",
    "lavabo", "radiador", "ventilador", "cepillo del pelo", "papel higiénico", "glaciar", "iceberg",
    "géiser", "oasis", "duna", "acantilado", "arrecife", "eclipse", "meteorito", "planeta", "tormenta",
    "granizo", "huracán", "tornado", "incendio", "inundación", "terremoto", "tsunami", "avalancha",
    "barbacoa", "fogata", "concierto", "festival", "desfile", "examen", "mudanza", "atasco", "siesta",
    "desayuno", "merienda", "colada", "dinosaurio", "mamut", "orca", "morsa", "narval", "luciérnaga",
    "polilla", "cavernícola", "gladiador", "faraón", "vikingo", "samurái", "ninja", "vaquero",
    "mosquetero", "bufón", "hucha", "calendario", "cronómetro", "despertador", "tarjeta de crédito",
    "panel solar", "globo terráqueo", "reloj de arena", "caña de pescar", "guante de boxeo",
    "paso de cebra", "coche de policía", "camión de bomberos", "mando de consola", "goma de borrar",
    "cinta adhesiva", "cinta métrica", "máquina de coser"
  ];
  var MORE_HARD = [
    "ornitorrinco", "ajolote", "pangolín", "capibara", "oso hormiguero", "tapir", "manatí",
    "león marino", "frailecillo", "albatros", "cóndor", "martín pescador", "abubilla", "tiranosaurio",
    "triceratops", "pterodáctilo", "fósil", "alcachofa", "remolacha", "rábano", "apio", "puerro",
    "boniato", "jengibre", "canela", "vainilla", "trufa", "amistad", "amor", "suerte", "miedo",
    "alegría", "tristeza", "enfado", "sorpresa", "vergüenza", "orgullo", "nostalgia", "aburrimiento",
    "cansancio", "hambre", "sed", "resfriado", "alergia", "insomnio", "secreto", "mentira", "verdad",
    "justicia", "libertad", "paz", "guerra", "victoria", "derrota", "empate", "récord", "campeonato",
    "olimpiadas", "naufragio", "isla desierta", "casa del árbol", "castillo de arena",
    "batalla de bolas de nieve", "guerra de almohadas", "fiesta sorpresa", "caza del tesoro",
    "escondite", "rayuela", "tres en raya", "hundir la flota", "ajedrez", "parchís", "bingo",
    "laberinto", "montaña rusa", "casa encantada", "parque de atracciones", "refugio de montaña",
    "estación espacial", "ciudad perdida", "pueblo fantasma", "observatorio", "planetario",
    "ayuntamiento", "oficina de correos", "cajero automático", "aparcamiento", "puente colgante",
    "máquina de escribir", "cabina telefónica", "contenedor de reciclaje", "aerogenerador",
    "mariposas en el estómago", "cabeza en las nubes", "llover a cántaros", "romper el hielo",
    "tener memoria de pez", "dormir como un tronco", "estar en la luna", "ponerse rojo como un tomate",
    "más lento que una tortuga", "dar en el clavo", "costar un ojo de la cara", "abogado", "cirujano",
    "farmacéutico", "arqueólogo", "paleontólogo", "inventor", "apicultor", "herrero", "minero",
    "leñador", "pastor de ovejas", "escultor", "periodista", "átomo", "molécula", "célula", "bacteria",
    "virus", "gravedad", "electricidad", "energía solar", "reciclaje", "contaminación",
    "calentamiento global", "aurora boreal", "galaxia", "constelación", "vía láctea", "amanecer",
    "atardecer", "medianoche", "sequía", "ola de calor", "niebla", "rocío", "escarcha",
    "erupción volcánica", "orquesta", "coro", "karaoke", "discoteca", "tango", "ballet", "contraseña",
    "correo electrónico", "mensaje de texto", "red social", "videojuego", "realidad virtual",
    "oficina", "reunión", "entrevista de trabajo", "currículum", "factura", "contrato", "cheque",
    "diccionario", "deberes", "recreo", "cerebro", "pulmón", "estómago", "músculo", "barba", "bigote",
    "ceja", "pestaña", "uña", "colmillo", "cuerno", "ala", "pico", "garra", "pezuña", "trompa",
    "melena", "caparazón", "tentáculo", "aguijón", "esfinge", "minotauro", "hidra", "kraken", "druida",
    "bola de cristal", "alfombra voladora", "lámpara mágica", "escoba voladora", "cofre del tesoro",
    "árbol de navidad", "huevo de pascua", "fuegos artificiales", "confeti", "serpentinas",
    "graduación", "luna de miel", "primer día de colegio", "perdido en el desierto",
    "rescate en la montaña", "silencio", "eco", "sombra", "reflejo", "espejismo", "ilusión óptica"
  ];
  WORDS = WORDS.concat(MORE_EASY, MORE_MEDIUM, MORE_HARD);

  /* ---------- Ayudas para trazar ---------- */
  function pts(list) { return list; }
  function line(x1, y1, x2, y2) { return [[x1, y1], [x2, y2]]; }
  function circle(cx, cy, r, ry) {
    var out = [], i, a;
    for (i = 0; i <= 36; i++) {
      a = (i / 36) * Math.PI * 2;
      out.push([Math.round(cx + Math.cos(a) * r),
                Math.round(cy + Math.sin(a) * (ry || r))]);
    }
    return out;
  }
  function arc(cx, cy, r, from, to, ry) {
    var out = [], i, a;
    for (i = 0; i <= 28; i++) {
      a = from + (to - from) * (i / 28);
      out.push([Math.round(cx + Math.cos(a) * r),
                Math.round(cy + Math.sin(a) * (ry || r))]);
    }
    return out;
  }
  function rect(x, y, w, h) {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
  }
  function wave(x, y, w, amp, n) {
    var out = [], i;
    for (i = 0; i <= 40; i++)
      out.push([Math.round(x + (w * i) / 40),
                Math.round(y + Math.sin((i / 40) * Math.PI * 2 * n) * amp)]);
    return out;
  }
  /* Cada trazo: [color, grosor, puntos] */
  function S(color, points, width) { return [color, width || 14, points]; }
  var K = "#22223a"; /* tinta */

  var RECIPES = {
    "sol": function () {
      var out = [S("#f4a259", circle(500, 360, 150))], i, a;
      for (i = 0; i < 8; i++) {
        a = (i / 8) * Math.PI * 2;
        out.push(S("#f4a259", line(500 + Math.cos(a) * 190, 360 + Math.sin(a) * 190,
                                   500 + Math.cos(a) * 270, 360 + Math.sin(a) * 270), 18));
      }
      out.push(S(K, circle(450, 330, 14)), S(K, circle(550, 330, 14)),
               S(K, arc(500, 370, 70, 0.25, Math.PI - 0.25)));
      return out;
    },
    "casa": function () {
      return [
        S(K, rect(300, 360, 400, 300)),
        S("#c0392b", pts([[260, 370], [500, 170], [740, 370]]), 20),
        S("#8a5a33", rect(450, 500, 100, 160)),
        S(K, circle(530, 585, 9)),
        S("#3a86c8", rect(340, 420, 80, 80)), S("#3a86c8", rect(580, 420, 80, 80)),
        S(K, line(380, 420, 380, 500)), S(K, line(620, 420, 620, 500)),
        S("#8a5a33", rect(610, 210, 55, 110))
      ];
    },
    "gato": function () {
      return [
        S(K, circle(500, 400, 190, 170)),
        S(K, pts([[370, 300], [350, 160], [470, 240]])),
        S(K, pts([[630, 300], [650, 160], [530, 240]])),
        S("#2e8b57", circle(430, 380, 22)), S("#2e8b57", circle(570, 380, 22)),
        S("#e56b9f", pts([[478, 450], [522, 450], [500, 478], [478, 450]])),
        S(K, arc(500, 470, 55, 0.3, Math.PI - 0.3)),
        S(K, line(300, 440, 180, 420), 8), S(K, line(305, 475, 190, 490), 8),
        S(K, line(700, 440, 820, 420), 8), S(K, line(695, 475, 810, 490), 8)
      ];
    },
    "perro": function () {
      return [
        S("#8a5a33", circle(500, 390, 185, 165)),
        S("#8a5a33", pts([[340, 300], [270, 480], [360, 520], [395, 360]])),
        S("#8a5a33", pts([[660, 300], [730, 480], [640, 520], [605, 360]])),
        S(K, circle(435, 370, 20)), S(K, circle(565, 370, 20)),
        S(K, circle(500, 465, 42, 30)),
        S("#e56b9f", pts([[470, 510], [470, 585], [530, 585], [530, 510]])),
        S(K, line(500, 540, 500, 580), 8)
      ];
    },
    "pez": function () {
      return [
        S("#3a86c8", pts([[220, 380], [420, 240], [680, 240], [800, 380],
                          [680, 520], [420, 520], [220, 380]]), 16),
        S("#3a86c8", pts([[230, 380], [110, 260], [130, 380], [110, 500], [230, 380]]), 16),
        S(K, circle(690, 340, 20)),
        S("#f4a259", arc(600, 380, 90, -1.1, 1.1)),
        S("#f4a259", pts([[450, 300], [520, 210], [560, 305]])),
        S("#7fc4e8", circle(850, 250, 26)), S("#7fc4e8", circle(895, 180, 18)),
        S("#7fc4e8", circle(830, 140, 13))
      ];
    },
    "árbol": function () {
      return [
        S("#8a5a33", pts([[465, 660], [475, 440], [525, 440], [535, 660]]), 16),
        S("#2e8b57", circle(500, 300, 185)),
        S("#2e8b57", circle(360, 380, 110)), S("#2e8b57", circle(640, 380, 110)),
        S("#c0392b", circle(430, 270, 20)), S("#c0392b", circle(560, 340, 20)),
        S("#c0392b", circle(500, 200, 20)), S("#c0392b", circle(620, 260, 20)),
        S(K, line(300, 665, 700, 665), 10)
      ];
    },
    "coche": function () {
      return [
        S("#c0392b", pts([[180, 520], [190, 430], [320, 420], [400, 300],
                          [620, 300], [710, 420], [820, 440], [825, 520]]), 16),
        S(K, line(180, 520, 825, 520), 16),
        S("#7fc4e8", pts([[420, 330], [500, 330], [500, 415], [355, 415]])),
        S("#7fc4e8", pts([[525, 330], [605, 330], [675, 415], [525, 415]])),
        S(K, circle(320, 530, 62)), S(K, circle(680, 530, 62)),
        S("#9aa3b2", circle(320, 530, 26)), S("#9aa3b2", circle(680, 530, 26)),
        S("#f7d154", circle(800, 470, 20))
      ];
    },
    "barco": function () {
      return [
        S("#8a5a33", pts([[250, 520], [750, 520], [680, 640], [330, 640], [250, 520]]), 16),
        S(K, line(500, 520, 500, 180), 14),
        S("#e56b9f", pts([[515, 200], [515, 500], [700, 500], [515, 200]])),
        S("#3a86c8", pts([[485, 240], [485, 500], [330, 500], [485, 240]])),
        S("#c0392b", pts([[500, 180], [590, 205], [500, 235]])),
        S("#3a86c8", wave(150, 690, 700, 22, 4), 12)
      ];
    },
    "flor": function () {
      var out = [S("#2e8b57", pts([[500, 700], [495, 520], [505, 400]]), 16),
                 S("#2e8b57", pts([[500, 580], [400, 540], [380, 620], [500, 620]])),
                 S("#2e8b57", pts([[502, 640], [600, 600], [620, 675], [502, 675]]))];
      var i, a;
      for (i = 0; i < 6; i++) {
        a = (i / 6) * Math.PI * 2;
        out.push(S("#e56b9f", circle(500 + Math.cos(a) * 105, 280 + Math.sin(a) * 105, 72)));
      }
      out.push(S("#f7d154", circle(500, 280, 62)));
      out.push(S(K, circle(480, 265, 9)), S(K, circle(522, 265, 9)),
               S(K, arc(500, 285, 32, 0.3, Math.PI - 0.3), 10));
      return out;
    },
    "estrella": function () {
      var out = [], i, a, r;
      for (i = 0; i <= 10; i++) {
        a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        r = i % 2 === 0 ? 240 : 100;
        out.push([Math.round(500 + Math.cos(a) * r), Math.round(380 + Math.sin(a) * r)]);
      }
      return [S("#f4a259", out, 18),
              S(K, circle(465, 360, 13)), S(K, circle(535, 360, 13)),
              S(K, arc(500, 385, 45, 0.3, Math.PI - 0.3))];
    },
    "corazón": function () {
      var out = [], i, t, x, y;
      for (i = 0; i <= 60; i++) {
        t = (i / 60) * Math.PI * 2;
        x = 16 * Math.pow(Math.sin(t), 3);
        y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        out.push([Math.round(500 + x * 16), Math.round(390 - y * 16)]);
      }
      return [S("#d63a4e", out, 18),
              S("#f2a7b3", arc(415, 300, 55, 2.6, 4.4), 14)];
    },
    "luna": function () {
      return [
        S("#f7d154", arc(520, 380, 230, Math.PI * 0.32, Math.PI * 1.68), 20),
        S("#f7d154", arc(640, 380, 195, Math.PI * 1.62, Math.PI * 0.38), 20),
        S("#f4a259", circle(760, 180, 16)), S("#f4a259", circle(830, 320, 12)),
        S("#f4a259", circle(720, 520, 13)), S("#f4a259", circle(845, 470, 10))
      ];
    },
    "manzana": function () {
      return [
        S("#c0392b", pts([[500, 300], [420, 240], [320, 280], [290, 430],
                          [360, 600], [460, 645], [500, 620], [540, 645],
                          [640, 600], [710, 430], [680, 280], [580, 240], [500, 300]]), 16),
        S("#8a5a33", pts([[500, 300], [510, 210], [545, 165]]), 16),
        S("#2e8b57", pts([[545, 165], [650, 130], [665, 215], [570, 235], [545, 165]])),
        S("#f2a7b3", arc(390, 420, 70, 2.4, 4.2), 14)
      ];
    },
    "pizza": function () {
      return [
        S("#f4a259", circle(500, 380, 255)),
        S("#f7d154", circle(500, 380, 215)),
        S("#c0392b", circle(420, 300, 42)), S("#c0392b", circle(590, 340, 42)),
        S("#c0392b", circle(480, 470, 42)), S("#c0392b", circle(620, 500, 36)),
        S("#2e8b57", pts([[520, 240], [560, 270], [520, 295], [490, 265], [520, 240]]), 10),
        S("#2e8b57", pts([[360, 480], [400, 510], [360, 535], [330, 505], [360, 480]]), 10)
      ];
    },
    "helado": function () {
      return [
        S("#d9a05b", pts([[400, 400], [600, 400], [500, 680], [400, 400]]), 16),
        S("#b57e3e", line(435, 470, 545, 470), 9), S("#b57e3e", line(465, 545, 525, 545), 9),
        S("#e56b9f", circle(500, 300, 130)),
        S("#e56b9f", pts([[385, 380], [430, 450], [470, 390], [520, 460], [560, 390], [615, 380]])),
        S("#c0392b", circle(500, 150, 34)),
        S("#2e8b57", pts([[500, 120], [530, 80], [565, 70]]), 10)
      ];
    },
    "tarta": function () {
      return [
        S("#e56b9f", rect(280, 420, 440, 200)),
        S("#f2a7b3", pts([[280, 470], [340, 520], [400, 470], [460, 525],
                          [520, 470], [580, 520], [640, 470], [720, 470]])),
        S(K, line(280, 550, 720, 550), 10),
        S("#f7d154", line(400, 420, 400, 300), 20), S("#f7d154", line(500, 420, 500, 290), 20),
        S("#f7d154", line(600, 420, 600, 300), 20),
        S("#f4a259", circle(400, 270, 20, 30)), S("#f4a259", circle(500, 258, 20, 30)),
        S("#f4a259", circle(600, 270, 20, 30)),
        S(K, line(220, 650, 780, 650), 12)
      ];
    },
    "paraguas": function () {
      return [
        S("#c0392b", arc(500, 430, 300, Math.PI, Math.PI * 2), 18),
        S("#c0392b", pts([[200, 430], [275, 385], [350, 430], [425, 385], [500, 430],
                          [575, 385], [650, 430], [725, 385], [800, 430]])),
        S("#e56b9f", arc(500, 430, 190, Math.PI, Math.PI * 2), 12),
        S(K, line(500, 130, 500, 90), 12),
        S(K, pts([[500, 430], [500, 620]]), 14),
        S(K, arc(545, 620, 45, Math.PI, Math.PI * 2.4), 14),
        S("#3a86c8", line(240, 560, 225, 610), 10), S("#3a86c8", line(770, 540, 755, 590), 10)
      ];
    },
    "bicicleta": function () {
      return [
        S(K, circle(300, 540, 115)), S(K, circle(700, 540, 115)),
        S("#c0392b", pts([[300, 540], [460, 540], [400, 360], [300, 540]])),
        S("#c0392b", pts([[460, 540], [620, 350], [700, 540]])),
        S("#c0392b", line(400, 360, 620, 350)),
        S(K, line(370, 345, 445, 345), 16),
        S(K, pts([[620, 350], [640, 300], [700, 295]])),
        S(K, circle(460, 540, 26))
      ];
    },
    "avión": function () {
      return [
        S("#3a86c8", pts([[160, 430], [420, 380], [760, 330], [860, 360],
                          [845, 420], [560, 470], [300, 500], [170, 480], [160, 430]]), 16),
        S("#3a86c8", pts([[460, 395], [560, 240], [650, 235], [600, 385]])),
        S("#3a86c8", pts([[500, 465], [600, 590], [680, 590], [620, 450]])),
        S("#c0392b", pts([[190, 440], [215, 320], [300, 320], [320, 405]])),
        S("#7fc4e8", circle(740, 375, 17)), S("#7fc4e8", circle(660, 390, 17)),
        S("#7fc4e8", circle(580, 402, 17)), S("#7fc4e8", circle(500, 415, 17))
      ];
    },
    "castillo": function () {
      return [
        S("#9aa3b2", rect(360, 340, 280, 320)),
        S("#9aa3b2", rect(240, 430, 110, 230)), S("#9aa3b2", rect(650, 430, 110, 230)),
        S(K, pts([[360, 340], [360, 285], [420, 285], [420, 340], [470, 340],
                  [470, 285], [530, 285], [530, 340], [580, 340], [580, 285],
                  [640, 285], [640, 340]])),
        S("#c0392b", pts([[225, 435], [295, 330], [365, 435]])),
        S("#c0392b", pts([[635, 435], [705, 330], [775, 435]])),
        S("#8a5a33", pts([[450, 660], [450, 540], [500, 495], [550, 540], [550, 660]])),
        S("#f7d154", rect(475, 385, 50, 70)),
        S(K, line(500, 285, 500, 190), 10),
        S("#c0392b", pts([[500, 190], [580, 212], [500, 238]]))
      ];
    },
    "robot": function () {
      return [
        S("#9aa3b2", rect(350, 210, 300, 240)),
        S(K, line(500, 210, 500, 130), 12), S("#c0392b", circle(500, 108, 26)),
        S("#3a86c8", circle(435, 320, 30)), S("#3a86c8", circle(565, 320, 30)),
        S(K, rect(440, 390, 120, 34)),
        S(K, line(480, 390, 480, 424), 8), S(K, line(520, 390, 520, 424), 8),
        S("#9aa3b2", rect(320, 300, 30, 90)), S("#9aa3b2", rect(650, 300, 30, 90)),
        S("#7fc4e8", rect(390, 470, 220, 170)),
        S("#c0392b", circle(455, 530, 20)), S("#f7d154", circle(545, 530, 20)),
        S("#2e8b57", rect(440, 580, 120, 34)),
        S(K, pts([[350, 520], [260, 600]]), 16), S(K, pts([[650, 520], [740, 440]]), 16),
        S(K, circle(748, 432, 24)), S(K, circle(252, 608, 24))
      ];
    },
    "fantasma": function () {
      return [
        S("#8e7cc3", pts([[330, 660], [330, 360], [380, 240], [500, 195],
                          [620, 240], [670, 360], [670, 660], [600, 600],
                          [540, 660], [470, 600], [400, 660], [330, 660]]), 16),
        S(K, circle(445, 380, 24, 34)), S(K, circle(560, 380, 24, 34)),
        S(K, circle(502, 475, 30, 42)),
        S("#f2a7b3", circle(390, 460, 26, 16)), S("#f2a7b3", circle(615, 460, 26, 16))
      ];
    },
    "calabaza": function () {
      return [
        S("#e07b2a", circle(500, 430, 240, 195)),
        S("#c65f14", arc(500, 430, 130, -Math.PI / 2, Math.PI / 2, 195), 11),
        S("#c65f14", arc(500, 430, 130, Math.PI / 2, Math.PI * 1.5, 195), 11),
        S("#2e8b57", pts([[480, 245], [495, 165], [545, 150], [535, 240]]), 16),
        S(K, pts([[390, 390], [450, 390], [420, 445], [390, 390]])),
        S(K, pts([[550, 390], [610, 390], [580, 445], [550, 390]])),
        S(K, pts([[380, 520], [440, 565], [480, 520], [530, 570], [575, 520],
                  [625, 555], [600, 600], [410, 600], [380, 520]]))
      ];
    },
    "muñeco de nieve": function () {
      return [
        S("#7fc4e8", circle(500, 545, 155)),
        S("#7fc4e8", circle(500, 330, 105)),
        S(K, rect(425, 150, 150, 95)), S(K, line(390, 248, 610, 248), 20),
        S(K, circle(462, 315, 13)), S(K, circle(538, 315, 13)),
        S("#e07b2a", pts([[500, 340], [610, 362], [500, 378], [500, 340]])),
        S("#c0392b", pts([[415, 415], [585, 415], [585, 455], [415, 455], [415, 415]])),
        S("#c0392b", pts([[545, 455], [600, 455], [600, 560], [545, 560], [545, 455]])),
        S(K, circle(500, 520, 14)), S(K, circle(500, 585, 14)),
        S("#8a5a33", pts([[370, 500], [240, 420]]), 13),
        S("#8a5a33", pts([[630, 500], [760, 420]]), 13)
      ];
    },
    "pingüino": function () {
      return [
        S(K, circle(500, 400, 175, 235)),
        S("#ffffff", circle(500, 460, 115, 165)),
        S(K, circle(448, 300, 17)), S(K, circle(552, 300, 17)),
        S("#e07b2a", pts([[468, 345], [532, 345], [500, 385], [468, 345]])),
        S(K, pts([[335, 380], [255, 540], [340, 560]])),
        S(K, pts([[665, 380], [745, 540], [660, 560]])),
        S("#e07b2a", pts([[400, 655], [480, 655], [440, 690], [400, 655]])),
        S("#e07b2a", pts([[520, 655], [600, 655], [560, 690], [520, 655]]))
      ];
    },
    "búho": function () {
      return [
        S("#8a5a33", circle(500, 410, 190, 225)),
        S("#8a5a33", pts([[360, 260], [340, 150], [450, 215]])),
        S("#8a5a33", pts([[640, 260], [660, 150], [550, 215]])),
        S("#ffffff", circle(435, 340, 62)), S("#ffffff", circle(565, 340, 62)),
        S(K, circle(435, 345, 26)), S(K, circle(565, 345, 26)),
        S("#e07b2a", pts([[472, 420], [528, 420], [500, 465], [472, 420]])),
        S("#d9a05b", arc(500, 540, 105, 0.15, Math.PI - 0.15)),
        S("#d9a05b", arc(500, 585, 80, 0.15, Math.PI - 0.15)),
        S("#8a5a33", line(330, 665, 670, 665), 18)
      ];
    },
    "mariposa": function () {
      return [
        S("#8e7cc3", circle(355, 300, 125, 95)),
        S("#8e7cc3", circle(645, 300, 125, 95)),
        S("#e56b9f", circle(375, 500, 105, 85)),
        S("#e56b9f", circle(625, 500, 105, 85)),
        S(K, pts([[500, 240], [500, 600]]), 26),
        S(K, circle(500, 215, 34)),
        S(K, pts([[485, 190], [420, 110]]), 10), S(K, pts([[515, 190], [580, 110]]), 10),
        S(K, circle(415, 105, 15)), S(K, circle(585, 105, 15)),
        S("#f7d154", circle(355, 300, 30)), S("#f7d154", circle(645, 300, 30)),
        S("#ffffff", circle(375, 500, 22)), S("#ffffff", circle(625, 500, 22))
      ];
    },
    "tortuga": function () {
      return [
        S("#2e8b57", arc(470, 500, 245, Math.PI, Math.PI * 2), 16),
        S("#2e8b57", line(225, 500, 715, 500), 16),
        S("#57b87e", circle(470, 400, 85, 70)),
        S("#57b87e", circle(340, 450, 52, 42)), S("#57b87e", circle(600, 450, 52, 42)),
        S("#57b87e", circle(470, 300, 55, 38)),
        S("#2e8b57", circle(790, 450, 58)),
        S(K, circle(805, 435, 11)),
        S(K, arc(795, 460, 28, 0.3, Math.PI - 0.6), 9),
        S("#2e8b57", pts([[330, 500], [320, 580], [390, 580], [400, 500]])),
        S("#2e8b57", pts([[560, 500], [555, 580], [625, 580], [630, 500]]))
      ];
    },
    "caracol": function () {
      return [
        S("#e07b2a", circle(420, 420, 185)),
        S("#c65f14", circle(420, 420, 125)),
        S("#e07b2a", circle(420, 420, 68)),
        S("#c65f14", circle(420, 420, 26)),
        S("#a8d08d", pts([[300, 600], [640, 600], [720, 560], [745, 430]]), 18),
        S("#a8d08d", circle(745, 405, 48)),
        S(K, pts([[730, 365], [700, 275]]), 10), S(K, pts([[765, 365], [775, 270]]), 10),
        S(K, circle(697, 262, 17)), S(K, circle(778, 257, 17)),
        S(K, circle(758, 400, 10)),
        S(K, arc(752, 420, 24, 0.3, Math.PI - 0.6), 9)
      ];
    },
    "serpiente": function () {
      return [
        S("#2e8b57", wave(200, 560, 520, 85, 2), 30),
        S("#2e8b57", pts([[720, 560], [760, 430], [745, 330]]), 30),
        S("#2e8b57", circle(745, 300, 58, 46)),
        S(K, circle(762, 288, 11)),
        S("#d63a4e", pts([[800, 315], [875, 315]]), 10),
        S("#d63a4e", pts([[875, 315], [905, 292]]), 9),
        S("#d63a4e", pts([[875, 315], [905, 340]]), 9),
        S("#f7d154", circle(420, 505, 17)), S("#f7d154", circle(560, 615, 17)),
        S("#f7d154", circle(300, 615, 15))
      ];
    },
    "huevo frito": function () {
      return [
        S("#9aa3b2", pts([[250, 480], [750, 480], [700, 600], [300, 600], [250, 480]]), 15),
        S(K, pts([[750, 520], [900, 500]]), 22),
        S("#d8dde6", pts([[330, 440], [420, 380], [560, 395], [660, 370],
                          [700, 450], [620, 500], [450, 505], [350, 490], [330, 440]]), 13),
        S("#f4a259", circle(505, 445, 58)),
        S("#f7c98b", circle(485, 425, 18))
      ];
    },
    "guitarra": function () {
      return [
        S("#d9a05b", circle(400, 500, 165, 150)),
        S("#d9a05b", circle(520, 390, 115, 105)),
        S(K, circle(455, 450, 58)),
        S("#8a5a33", pts([[575, 330], [800, 130], [845, 175], [630, 390]]), 15),
        S("#8a5a33", pts([[800, 130], [875, 95], [905, 140], [845, 175]]), 15),
        S(K, line(430, 520, 830, 140), 5), S(K, line(455, 535, 850, 160), 5),
        S(K, rect(360, 545, 130, 26))
      ];
    },
    "llave": function () {
      return [
        S("#c9a227", circle(330, 380, 130)),
        S("#c9a227", circle(330, 380, 72)),
        S("#c9a227", line(445, 445, 790, 445), 34),
        S("#c9a227", line(690, 445, 690, 545), 30),
        S("#c9a227", line(790, 445, 790, 585), 30)
      ];
    },
    "gafas": function () {
      return [
        S(K, circle(345, 400, 135, 115)),
        S(K, circle(655, 400, 135, 115)),
        S(K, arc(500, 380, 42, Math.PI, Math.PI * 2), 14),
        S(K, pts([[215, 360], [120, 300]]), 14),
        S(K, pts([[785, 360], [880, 300]]), 14),
        S("#7fc4e8", line(290, 450, 390, 330), 12),
        S("#7fc4e8", line(600, 450, 700, 330), 12)
      ];
    },
    "sombrero": function () {
      return [
        S("#3a3a5e", pts([[360, 470], [385, 210], [615, 210], [640, 470]]), 16),
        S("#3a3a5e", line(210, 480, 790, 480), 26),
        S("#c0392b", rect(372, 395, 256, 62)),
        S("#f7d154", rect(472, 405, 56, 44))
      ];
    },
    "zapato": function () {
      return [
        S("#c0392b", pts([[230, 520], [230, 330], [360, 330], [430, 440],
                          [620, 480], [790, 500], [800, 560], [230, 560], [230, 520]]), 16),
        S("#ffffff", line(230, 560, 800, 560), 24),
        S("#ffffff", line(360, 365, 430, 400), 11),
        S("#ffffff", line(385, 400, 460, 432), 11),
        S("#ffffff", line(415, 435, 495, 462), 11)
      ];
    },
    "reloj": function () {
      var out = [S(K, circle(500, 390, 235)), S("#7fc4e8", circle(500, 390, 205))], i, a;
      for (i = 0; i < 12; i++) {
        a = (i / 12) * Math.PI * 2;
        out.push(S(K, line(500 + Math.cos(a) * 175, 390 + Math.sin(a) * 175,
                           500 + Math.cos(a) * 200, 390 + Math.sin(a) * 200), 10));
      }
      out.push(S(K, line(500, 390, 500, 255), 16),
               S(K, line(500, 390, 615, 450), 16),
               S("#c0392b", circle(500, 390, 18)));
      return out;
    },
    "bombilla": function () {
      return [
        S("#f7d154", circle(500, 330, 185)),
        S("#f4a259", pts([[440, 420], [470, 330], [500, 395], [530, 330], [560, 420]]), 11),
        S("#9aa3b2", rect(435, 500, 130, 42)),
        S("#9aa3b2", rect(445, 552, 110, 38)),
        S(K, pts([[470, 600], [530, 600], [515, 645], [485, 645], [470, 600]])),
        S("#f4a259", line(255, 200, 195, 150), 13),
        S("#f4a259", line(745, 200, 805, 150), 13),
        S("#f4a259", line(500, 105, 500, 55), 13)
      ];
    },
    "cohete": function () {
      return [
        S("#d8dde6", pts([[500, 90], [600, 250], [600, 520], [400, 520], [400, 250], [500, 90]]), 16),
        S("#c0392b", pts([[415, 230], [500, 90], [585, 230]])),
        S("#3a86c8", circle(500, 340, 58)),
        S("#7fc4e8", circle(500, 340, 40)),
        S("#c0392b", pts([[400, 420], [300, 580], [400, 580]])),
        S("#c0392b", pts([[600, 420], [700, 580], [600, 580]])),
        S("#f4a259", pts([[450, 560], [500, 700], [550, 560]]), 15),
        S("#f7d154", pts([[475, 560], [500, 645], [525, 560]]), 13),
        S("#f4a259", circle(240, 220, 13)), S("#f4a259", circle(770, 300, 15)),
        S("#f4a259", circle(720, 140, 11))
      ];
    },
    "globo": function () {
      return [
        S("#d63a4e", circle(500, 300, 175, 205)),
        S("#f2a7b3", arc(425, 260, 95, 2.5, 4.3), 15),
        S("#d63a4e", pts([[472, 505], [528, 505], [500, 548], [472, 505]])),
        S(K, pts([[500, 548], [465, 610], [535, 655], [500, 720]]), 9)
      ];
    },
    "cometa": function () {
      return [
        S("#3a86c8", pts([[500, 110], [700, 320], [500, 560], [300, 320], [500, 110]]), 16),
        S("#e56b9f", pts([[500, 110], [700, 320], [500, 320], [500, 110]])),
        S("#f7d154", pts([[300, 320], [500, 320], [500, 560], [300, 320]])),
        S(K, pts([[500, 560], [450, 630], [540, 675], [500, 735]]), 9),
        S("#c0392b", pts([[452, 625], [410, 600], [415, 650], [452, 625]]), 10),
        S("#2e8b57", pts([[538, 670], [585, 645], [590, 695], [538, 670]]), 10)
      ];
    },
    "tienda de campaña": function () {
      return [
        S("#2e8b57", pts([[500, 190], [830, 620], [170, 620], [500, 190]]), 17),
        S("#1f6b43", pts([[500, 190], [830, 620], [640, 620], [500, 330]]), 13),
        S("#f7d154", pts([[500, 380], [610, 620], [390, 620], [500, 380]])),
        S(K, line(500, 380, 500, 620), 10),
        S("#f4a259", circle(820, 170, 45)),
        S(K, line(120, 625, 880, 625), 10)
      ];
    },
    "faro": function () {
      return [
        S("#ffffff", pts([[440, 660], [465, 300], [535, 300], [560, 660], [440, 660]]), 15),
        S("#c0392b", pts([[455, 470], [545, 470], [552, 565], [448, 565]]), 15),
        S("#c0392b", pts([[465, 320], [535, 320], [540, 395], [460, 395]]), 15),
        S(K, rect(445, 225, 110, 75)),
        S("#f7d154", circle(500, 262, 28)),
        S("#c0392b", pts([[430, 228], [500, 165], [570, 228]])),
        S("#f7d154", pts([[445, 250], [240, 185]]), 12),
        S("#f7d154", pts([[555, 250], [760, 185]]), 12),
        S("#3a86c8", wave(180, 695, 640, 20, 4), 12)
      ];
    },
    "montaña": function () {
      return [
        S("#5b6b82", pts([[140, 640], [430, 210], [720, 640]]), 17),
        S("#7d8ea8", pts([[480, 640], [700, 330], [890, 640]]), 15),
        S("#ffffff", pts([[430, 210], [365, 310], [415, 285], [450, 330], [495, 300], [430, 210]]), 13),
        S("#f4a259", circle(815, 165, 52)),
        S("#2e8b57", pts([[250, 640], [285, 555], [320, 640]]), 13),
        S("#2e8b57", pts([[620, 640], [655, 555], [690, 640]]), 13)
      ];
    },
    "nube": function () {
      return [
        S("#7fc4e8", pts([[280, 500], [250, 420], [320, 360], [380, 390],
                          [420, 300], [540, 285], [610, 360], [690, 350],
                          [755, 425], [725, 500], [280, 500]]), 16),
        S(K, circle(450, 425, 13)), S(K, circle(560, 425, 13)),
        S(K, arc(505, 445, 42, 0.3, Math.PI - 0.3)),
        S("#f2a7b3", circle(400, 465, 24, 14)), S("#f2a7b3", circle(612, 465, 24, 14)),
        S("#3a86c8", line(360, 565, 340, 625), 11),
        S("#3a86c8", line(500, 575, 480, 635), 11),
        S("#3a86c8", line(640, 565, 620, 625), 11)
      ];
    },
    "arcoíris": function () {
      return [
        S("#d63a4e", arc(500, 600, 320, Math.PI, Math.PI * 2), 34),
        S("#f4a259", arc(500, 600, 282, Math.PI, Math.PI * 2), 34),
        S("#f7d154", arc(500, 600, 244, Math.PI, Math.PI * 2), 34),
        S("#2e8b57", arc(500, 600, 206, Math.PI, Math.PI * 2), 34),
        S("#3a86c8", arc(500, 600, 168, Math.PI, Math.PI * 2), 34),
        S("#7fc4e8", circle(185, 605, 78, 52)),
        S("#7fc4e8", circle(815, 605, 78, 52))
      ];
    },
    "silla": function () {
      return [
        S("#8a5a33", rect(340, 150, 34, 330)),
        S("#8a5a33", rect(340, 190, 300, 42)),
        S("#8a5a33", rect(340, 300, 300, 42)),
        S("#8a5a33", rect(606, 190, 34, 290)),
        S("#b57e3e", rect(320, 470, 360, 44)),
        S("#8a5a33", rect(345, 514, 36, 170)),
        S("#8a5a33", rect(620, 514, 36, 170))
      ];
    },
    "libro": function () {
      return [
        S("#3a86c8", pts([[500, 240], [380, 195], [255, 215], [255, 600],
                          [380, 575], [500, 620], [620, 575], [745, 600],
                          [745, 215], [620, 195], [500, 240]]), 16),
        S(K, line(500, 240, 500, 620), 12),
        S("#9aa3b2", line(310, 300, 445, 275), 10),
        S("#9aa3b2", line(310, 370, 445, 345), 10),
        S("#9aa3b2", line(310, 440, 445, 415), 10),
        S("#9aa3b2", line(555, 275, 690, 300), 10),
        S("#9aa3b2", line(555, 345, 690, 370), 10),
        S("#9aa3b2", line(555, 415, 690, 440), 10)
      ];
    },
    "lápiz": function () {
      return [
        S("#f7d154", pts([[300, 600], [360, 430], [640, 150], [760, 270],
                          [480, 550], [300, 600]]), 16),
        S("#f2d5b8", pts([[300, 600], [360, 430], [480, 550], [300, 600]])),
        S(K, pts([[300, 600], [345, 520], [385, 565], [300, 600]])),
        S("#e56b9f", pts([[640, 150], [700, 95], [815, 210], [760, 270], [640, 150]])),
        S("#9aa3b2", line(640, 150, 760, 270), 14),
        S("#d9a05b", line(420, 470, 700, 190), 9)
      ];
    },
    "teléfono": function () {
      return [
        S(K, rect(385, 110, 230, 500)),
        S("#7fc4e8", rect(410, 175, 180, 360)),
        S(K, line(470, 140, 530, 140), 12),
        S(K, circle(500, 575, 20)),
        S("#ffffff", circle(500, 330, 62)),
        S("#2e8b57", pts([[455, 330], [490, 368], [555, 292]]), 16)
      ];
    },
    "cámara": function () {
      return [
        S(K, rect(240, 280, 520, 320)),
        S(K, pts([[400, 280], [445, 215], [560, 215], [605, 280]])),
        S("#3a86c8", circle(500, 445, 105)),
        S("#7fc4e8", circle(500, 445, 68)),
        S("#ffffff", circle(472, 415, 22)),
        S("#f7d154", rect(650, 320, 70, 44)),
        S("#c0392b", circle(305, 330, 17))
      ];
    },
    "corona": function () {
      return [
        S("#c9a227", pts([[250, 560], [230, 300], [390, 440], [500, 250],
                          [610, 440], [770, 300], [750, 560], [250, 560]]), 17),
        S("#c9a227", rect(250, 560, 500, 62)),
        S("#d63a4e", circle(375, 515, 28)),
        S("#3a86c8", circle(500, 515, 32)),
        S("#2e8b57", circle(625, 515, 28)),
        S("#c9a227", circle(230, 285, 24)), S("#c9a227", circle(500, 232, 27)),
        S("#c9a227", circle(770, 285, 24))
      ];
    },
    "regalo": function () {
      return [
        S("#3a86c8", rect(290, 360, 420, 300)),
        S("#2c6aa8", rect(255, 285, 490, 80)),
        S("#e56b9f", rect(465, 285, 70, 375)),
        S("#e56b9f", circle(430, 225, 62, 42)),
        S("#e56b9f", circle(575, 225, 62, 42)),
        S("#e56b9f", circle(502, 245, 26))
      ];
    },
    "semáforo": function () {
      return [
        S(K, rect(405, 120, 190, 470)),
        S("#d63a4e", circle(500, 225, 58)),
        S("#f7d154", circle(500, 365, 58)),
        S("#2e8b57", circle(500, 505, 58)),
        S(K, line(500, 590, 500, 700), 22)
      ];
    },
    "taza": function () {
      return [
        S("#e56b9f", pts([[320, 300], [660, 300], [635, 580], [345, 580], [320, 300]]), 16),
        S("#e56b9f", arc(685, 440, 85, -1.25, 1.25), 16),
        S("#8a5a33", line(335, 360, 645, 360), 20),
        S("#9aa3b2", pts([[430, 235], [405, 185], [435, 140]]), 11),
        S("#9aa3b2", pts([[545, 235], [520, 185], [550, 140]]), 11),
        S(K, line(290, 645, 700, 645), 12)
      ];
    },
    "plátano": function () {
      return [
        S("#f7d154", pts([[300, 200], [330, 420], [520, 590], [760, 610]]), 34),
        S("#e8b93c", pts([[330, 230], [400, 440], [570, 560], [745, 565]]), 22),
        S("#8a5a33", pts([[300, 200], [285, 140]]), 20)
      ];
    },
    "sandía": function () {
      return [
        S("#2e8b57", arc(500, 300, 300, 0.12, Math.PI - 0.12, 300), 22),
        S("#a8d08d", arc(500, 300, 262, 0.12, Math.PI - 0.12, 262), 18),
        S("#e56b7f", arc(500, 300, 228, 0.12, Math.PI - 0.12, 228), 18),
        S("#e56b7f", line(278, 328, 722, 328), 16),
        S(K, circle(400, 430, 12, 18)), S(K, circle(520, 480, 12, 18)),
        S(K, circle(615, 415, 12, 18)), S(K, circle(460, 545, 12, 18))
      ];
    },
    "araña": function () {
      var out = [S(K, circle(500, 430, 120, 105)), S(K, circle(500, 300, 72))], i;
      for (i = 0; i < 4; i++) {
        out.push(S(K, pts([[405, 390 + i * 45], [270, 330 + i * 70], [190, 430 + i * 60]]), 13));
        out.push(S(K, pts([[595, 390 + i * 45], [730, 330 + i * 70], [810, 430 + i * 60]]), 13));
      }
      out.push(S("#ffffff", circle(475, 290, 15)), S("#ffffff", circle(525, 290, 15)));
      out.push(S(K, line(500, 228, 500, 90), 8));
      return out;
    },
    "abeja": function () {
      return [
        S("#f7d154", circle(500, 430, 185, 150)),
        S(K, arc(445, 430, 60, -1.35, 1.35, 145), 30),
        S(K, arc(565, 430, 60, -1.35, 1.35, 145), 30),
        S("#7fc4e8", circle(420, 255, 95, 55)),
        S("#7fc4e8", circle(590, 255, 95, 55)),
        S(K, circle(365, 415, 17)),
        S(K, arc(350, 450, 34, 0.3, Math.PI - 0.9), 10),
        S(K, pts([[680, 430], [770, 455], [680, 480]]), 13)
      ];
    },
    "tren": function () {
      return [
        S("#c0392b", rect(250, 300, 420, 240)),
        S("#3a86c8", rect(290, 345, 95, 85)), S("#3a86c8", rect(415, 345, 95, 85)),
        S("#3a86c8", rect(540, 345, 95, 85)),
        S(K, rect(330, 190, 90, 110)),
        S("#9aa3b2", circle(360, 140, 38)), S("#9aa3b2", circle(300, 95, 28)),
        S("#f7d154", pts([[670, 420], [790, 540], [670, 540], [670, 420]])),
        S(K, circle(360, 575, 48)), S(K, circle(560, 575, 48)),
        S(K, line(170, 640, 840, 640), 13),
        S(K, line(260, 640, 260, 675), 11), S(K, line(420, 640, 420, 675), 11),
        S(K, line(580, 640, 580, 675), 11), S(K, line(740, 640, 740, 675), 11)
      ];
    },
    "ojo": function () {
      return [
        S(K, pts([[190, 380], [330, 235], [500, 205], [670, 235], [810, 380],
                  [670, 525], [500, 555], [330, 525], [190, 380]]), 16),
        S("#3a86c8", circle(500, 380, 118)),
        S(K, circle(500, 380, 52)),
        S("#ffffff", circle(472, 348, 20)),
        S(K, line(330, 255, 300, 195), 12), S(K, line(500, 222, 500, 155), 12),
        S(K, line(670, 255, 700, 195), 12)
      ];
    },
    "diente": function () {
      return [
        S("#9aa3b2", pts([[330, 190], [430, 150], [500, 185], [570, 150],
                          [670, 190], [665, 330], [625, 560], [565, 640],
                          [520, 470], [480, 470], [435, 640], [375, 560],
                          [335, 330], [330, 190]]), 16),
        S("#7fc4e8", arc(420, 320, 70, 2.5, 4.2), 13),
        S(K, circle(455, 300, 13)), S(K, circle(548, 300, 13)),
        S(K, arc(500, 330, 42, 0.3, Math.PI - 0.3), 11)
      ];
    },
    "hueso": function () {
      return [
        S("#d8dde6", pts([[330, 520], [620, 300]]), 74),
        S("#9aa3b2", circle(285, 480, 72)), S("#9aa3b2", circle(360, 565, 72)),
        S("#9aa3b2", circle(650, 215, 72)), S("#9aa3b2", circle(720, 300, 72)),
        S("#ffffff", line(390, 500, 590, 330), 16)
      ];
    },
    "pájaro": function () {
      return [
        S("#3a86c8", circle(480, 410, 185, 155)),
        S("#3a86c8", circle(625, 285, 105)),
        S("#f4a259", pts([[715, 285], [825, 320], [715, 360], [715, 285]])),
        S(K, circle(650, 265, 17)),
        S("#2c6aa8", pts([[380, 360], [540, 330], [560, 470], [420, 520], [380, 360]])),
        S("#2c6aa8", pts([[320, 470], [185, 560], [330, 585]])),
        S("#f4a259", line(450, 560, 450, 645), 12),
        S("#f4a259", line(540, 560, 540, 645), 12),
        S(K, line(300, 650, 700, 650), 11)
      ];
    },
    "delfín": function () {
      return [
        S("#3a86c8", pts([[210, 430], [360, 300], [590, 275], [760, 350],
                          [845, 410], [760, 445], [600, 500], [390, 515],
                          [265, 490], [210, 430]]), 17),
        S("#2c6aa8", pts([[500, 285], [565, 185], [625, 290]])),
        S("#2c6aa8", pts([[235, 445], [130, 370], [150, 470], [120, 555], [250, 500]])),
        S("#7fc4e8", pts([[330, 480], [520, 455], [700, 430]]), 13),
        S(K, circle(720, 375, 15)),
        S("#7fc4e8", wave(170, 620, 660, 24, 4), 13)
      ];
    },
    "medusa": function () {
      return [
        S("#e56b9f", arc(500, 400, 215, Math.PI, Math.PI * 2), 18),
        S("#e56b9f", pts([[285, 400], [360, 450], [435, 400], [510, 450],
                          [585, 400], [660, 450], [715, 400]])),
        S("#f2a7b3", circle(420, 300, 34)), S("#f2a7b3", circle(560, 265, 26)),
        S(K, circle(450, 365, 14)), S(K, circle(550, 365, 14)),
        S(K, arc(500, 385, 38, 0.3, Math.PI - 0.3), 11),
        S("#8e7cc3", pts([[350, 445], [320, 540], [365, 620], [335, 700]]), 14),
        S("#8e7cc3", pts([[460, 450], [440, 550], [485, 635], [460, 705]]), 14),
        S("#8e7cc3", pts([[570, 450], [590, 550], [545, 635], [575, 705]]), 14),
        S("#8e7cc3", pts([[670, 440], [700, 535], [655, 615], [685, 690]]), 14)
      ];
    },
    "donut": function () {
      return [
        S("#d9a05b", circle(500, 390, 245)),
        S("#e56b9f", pts([[275, 350], [330, 225], [500, 160], [675, 230],
                          [725, 355], [650, 330], [590, 405], [510, 345],
                          [430, 415], [355, 345], [275, 350]]), 15),
        S("#d9a05b", circle(500, 390, 78)),
        S("#3a86c8", line(390, 260, 430, 285), 13),
        S("#f7d154", line(560, 240, 595, 270), 13),
        S("#2e8b57", line(640, 330, 675, 310), 13),
        S("#ffffff", line(345, 360, 380, 340), 13),
        S("#d63a4e", line(470, 205, 505, 230), 13)
      ];
    },
    "cereza": function () {
      return [
        S("#2e8b57", pts([[400, 430], [470, 260], [620, 180]]), 13),
        S("#2e8b57", pts([[625, 470], [620, 300], [620, 180]]), 13),
        S("#2e8b57", pts([[620, 180], [745, 120], [770, 220], [665, 250], [620, 180]])),
        S("#d63a4e", circle(390, 545, 125)),
        S("#d63a4e", circle(635, 575, 125)),
        S("#f2a7b3", arc(350, 510, 55, 2.5, 4.2), 13),
        S("#f2a7b3", arc(595, 540, 55, 2.5, 4.2), 13)
      ];
    },
    "dado": function () {
      return [
        S(K, rect(300, 190, 400, 400)),
        S("#d63a4e", circle(410, 300, 42)), S(K, circle(590, 300, 42)),
        S(K, circle(500, 390, 42)),
        S(K, circle(410, 480, 42)), S("#d63a4e", circle(590, 480, 42))
      ];
    },
    "gorra": function () {
      return [
        S("#c0392b", arc(470, 430, 235, Math.PI, Math.PI * 2), 18),
        S("#c0392b", pts([[235, 430], [705, 430], [860, 490], [845, 535],
                          [235, 500], [235, 430]])),
        S("#ffffff", pts([[470, 200], [470, 430]]), 12),
        S("#ffffff", pts([[350, 255], [390, 430]]), 12),
        S("#ffffff", pts([[590, 255], [550, 430]]), 12),
        S("#f7d154", circle(470, 192, 26))
      ];
    },
    "maleta": function () {
      return [
        S("#3a86c8", rect(260, 260, 480, 360)),
        S(K, pts([[410, 260], [410, 185], [590, 185], [590, 260]]), 18),
        S("#f7d154", rect(360, 260, 52, 360)), S("#f7d154", rect(590, 260, 52, 360)),
        S(K, rect(455, 395, 90, 70)),
        S(K, circle(350, 655, 30)), S(K, circle(650, 655, 30)),
        S("#e56b9f", circle(300, 330, 30)), S("#2e8b57", rect(655, 505, 60, 42))
      ];
    },
    "trofeo": function () {
      return [
        S("#c9a227", pts([[340, 170], [660, 170], [640, 360], [555, 455],
                          [445, 455], [360, 360], [340, 170]]), 17),
        S("#c9a227", arc(320, 280, 82, Math.PI * 0.55, Math.PI * 1.55), 16),
        S("#c9a227", arc(680, 280, 82, Math.PI * -0.55, Math.PI * 0.45), 16),
        S("#c9a227", rect(465, 455, 70, 95)),
        S("#8a5a33", rect(375, 550, 250, 62)),
        S("#ffffff", pts([[500, 235], [522, 292], [582, 295], [535, 332],
                          [550, 390], [500, 355], [450, 390], [465, 332],
                          [418, 295], [478, 292], [500, 235]]), 11)
      ];
    },
    "granja": function () {
      return [
        S("#c0392b", rect(320, 350, 360, 300)),
        S("#8a5a33", pts([[285, 360], [500, 205], [715, 360]]), 20),
        S("#ffffff", rect(440, 470, 120, 180)),
        S("#c0392b", line(440, 470, 560, 650), 12),
        S("#c0392b", line(560, 470, 440, 650), 12),
        S("#ffffff", rect(455, 330, 90, 80)),
        S("#9aa3b2", rect(720, 300, 95, 350)),
        S("#9aa3b2", arc(767, 300, 48, Math.PI, Math.PI * 2), 15),
        S("#f4a259", circle(180, 185, 58)),
        S("#2e8b57", line(140, 655, 880, 655), 13)
      ];
    },
    "ambulancia": function () {
      return [
        S(K, pts([[170, 540], [170, 300], [560, 300], [560, 540]]), 16),
        S(K, pts([[560, 540], [560, 380], [680, 380], [790, 470], [800, 540]]), 16),
        S("#7fc4e8", pts([[600, 410], [665, 410], [735, 465], [600, 465]])),
        S("#d63a4e", rect(320, 350, 52, 140)), S("#d63a4e", rect(276, 394, 140, 52)),
        S("#3a86c8", line(170, 500, 800, 500), 18),
        S("#d63a4e", circle(365, 272, 30)),
        S(K, circle(300, 555, 58)), S(K, circle(670, 555, 58)),
        S("#9aa3b2", circle(300, 555, 24)), S("#9aa3b2", circle(670, 555, 24))
      ];
    },
    "momia": function () {
      return [
        S("#d8dde6", circle(500, 255, 115, 130)),
        S("#d8dde6", pts([[405, 370], [595, 370], [625, 665], [375, 665], [405, 370]]), 16),
        S("#9aa3b2", line(400, 300, 605, 245), 13),
        S("#9aa3b2", line(395, 220, 600, 300), 13),
        S("#9aa3b2", line(395, 450, 615, 400), 13),
        S("#9aa3b2", line(385, 545, 620, 495), 13),
        S("#9aa3b2", line(380, 635, 625, 590), 13),
        S(K, circle(462, 262, 17)), S(K, circle(540, 262, 17)),
        S("#d8dde6", pts([[405, 430], [285, 540]]), 34),
        S("#d8dde6", pts([[595, 430], [715, 350]]), 34)
      ];
    },
    "esqueleto": function () {
      return [
        S(K, circle(500, 235, 118, 132)),
        S(K, circle(455, 235, 34, 42)), S(K, circle(545, 235, 34, 42)),
        S(K, pts([[500, 285], [478, 330], [522, 330], [500, 285]])),
        S(K, line(445, 365, 555, 365), 12),
        S(K, line(470, 365, 470, 395), 9), S(K, line(500, 365, 500, 395), 9),
        S(K, line(530, 365, 530, 395), 9),
        S(K, line(500, 405, 500, 585), 15),
        S(K, arc(500, 455, 105, 0.25, Math.PI - 0.25), 13),
        S(K, arc(500, 505, 92, 0.25, Math.PI - 0.25), 13),
        S(K, arc(500, 550, 78, 0.25, Math.PI - 0.25), 13),
        S(K, pts([[430, 440], [300, 545]]), 17), S(K, pts([[570, 440], [700, 545]]), 17),
        S(K, pts([[500, 585], [410, 700]]), 18), S(K, pts([[500, 585], [590, 700]]), 18)
      ];
    },
    "raqueta": function () {
      var out = [S("#c0392b", circle(500, 320, 205, 245), 18),
                 S("#8a5a33", pts([[465, 545], [535, 545], [520, 705], [480, 705], [465, 545]]), 15)];
      var i;
      for (i = -2; i <= 2; i++) {
        out.push(S("#9aa3b2", line(500 + i * 72, 105, 500 + i * 72, 535), 7));
        out.push(S("#9aa3b2", line(320, 320 + i * 82, 680, 320 + i * 82), 7));
      }
      out.push(S("#c8e64a", circle(790, 585, 52)),
               S("#ffffff", arc(790, 585, 52, 2.4, 4.0), 9));
      return out;
    },
    "dinosaurio": function () {
      return [
        S("#2e8b57", pts([[235, 545], [330, 400], [560, 355], [700, 300],
                          [790, 320], [760, 405], [640, 430], [620, 545],
                          [545, 545], [530, 470], [445, 475], [430, 545],
                          [350, 545], [335, 480], [235, 545]]), 17),
        S("#57b87e", pts([[360, 385], [405, 300], [455, 375]])),
        S("#57b87e", pts([[480, 365], [525, 280], [575, 360]])),
        S("#57b87e", pts([[600, 355], [650, 275], [690, 350]])),
        S(K, circle(725, 350, 15)),
        S(K, pts([[735, 395], [790, 385]]), 10),
        S("#2e8b57", pts([[610, 440], [680, 500]]), 22),
        S(K, line(220, 610, 800, 610), 11)
      ];
    },
    "excavadora": function () {
      return [
        S("#f4a259", rect(300, 430, 330, 130)),
        S("#f4a259", rect(345, 300, 170, 135)),
        S("#7fc4e8", rect(375, 325, 110, 85)),
        S("#e07b2a", pts([[610, 450], [760, 300]]), 42),
        S("#e07b2a", pts([[760, 300], [845, 455]]), 36),
        S(K, pts([[845, 455], [905, 545], [800, 575], [790, 490]]), 15),
        S(K, rect(255, 560, 430, 78)),
        S("#9aa3b2", circle(340, 600, 30)), S("#9aa3b2", circle(470, 600, 30)),
        S("#9aa3b2", circle(600, 600, 30)),
        S("#8a5a33", pts([[770, 640], [900, 640], [845, 575]]), 14)
      ];
    },
    "platillo volante": function () {
      return [
        S("#9aa3b2", circle(500, 430, 330, 105)),
        S("#7fc4e8", arc(500, 400, 165, Math.PI, Math.PI * 2), 16),
        S("#2e8b57", circle(500, 320, 52)),
        S(K, circle(482, 308, 11)), S(K, circle(520, 308, 11)),
        S("#f7d154", circle(300, 455, 30)), S("#d63a4e", circle(430, 490, 30)),
        S("#3a86c8", circle(565, 490, 30)), S("#f7d154", circle(700, 455, 30)),
        S("#f4a259", pts([[430, 530], [500, 650], [570, 530]]), 13),
        S(K, circle(205, 205, 13)), S(K, circle(805, 175, 15)),
        S(K, circle(735, 275, 11))
      ];
    },
    "molino": function () {
      return [
        S("#d8dde6", pts([[420, 665], [455, 320], [545, 320], [580, 665], [420, 665]]), 16),
        S("#c0392b", pts([[440, 325], [500, 240], [560, 325]])),
        S("#8a5a33", rect(465, 530, 70, 135)),
        S("#7fc4e8", rect(470, 400, 60, 70)),
        S(K, line(500, 275, 500, 95), 15), S(K, line(500, 275, 500, 455), 15),
        S(K, line(500, 275, 320, 275), 15), S(K, line(500, 275, 680, 275), 15),
        S("#f7d154", rect(462, 95, 76, 120)), S("#f7d154", rect(462, 335, 76, 120)),
        S("#f7d154", rect(320, 237, 120, 76)), S("#f7d154", rect(560, 237, 120, 76)),
        S(K, circle(500, 275, 24)),
        S("#2e8b57", line(230, 670, 770, 670), 13)
      ];
    },
    "detective": function () {
      return [
        S("#f2c9a0", circle(470, 320, 125)),
        S("#5b6b82", pts([[330, 300], [360, 175], [580, 175], [610, 300]]), 16),
        S("#5b6b82", line(285, 305, 655, 305), 24),
        S(K, circle(425, 330, 15)), S(K, circle(520, 330, 15)),
        S(K, arc(472, 375, 42, 0.35, Math.PI - 0.7), 11),
        S("#3a3a5e", pts([[350, 665], [375, 460], [565, 460], [590, 665]]), 16),
        S("#ffffff", pts([[435, 460], [470, 545], [505, 460]]), 12),
        S("#c0392b", pts([[470, 490], [450, 590], [470, 625], [490, 590], [470, 490]])),
        S(K, circle(705, 520, 105)),
        S("#7fc4e8", circle(705, 520, 82)),
        S("#8a5a33", line(780, 600, 875, 695), 30)
      ];
    },
    "saxofón": function () {
      return [
        S("#c9a227", pts([[430, 165], [520, 300], [520, 545], [610, 620],
                          [720, 585], [745, 460], [640, 420], [590, 500]]), 30),
        S("#c9a227", circle(700, 445, 88, 68)),
        S(K, pts([[430, 165], [360, 120]]), 24),
        S("#ffffff", circle(520, 340, 22)), S("#ffffff", circle(520, 415, 22)),
        S("#ffffff", circle(520, 490, 22)),
        S("#8a5a33", pts([[360, 120], [310, 145]]), 18),
        S("#f7d154", arc(700, 445, 58, 0, Math.PI * 2), 12)
      ];
    },
    "iceberg": function () {
      return [
        S("#7fc4e8", pts([[300, 430], [400, 235], [500, 330], [575, 190],
                          [700, 430]]), 17),
        S("#ffffff", pts([[400, 235], [455, 330], [500, 330]]), 12),
        S("#ffffff", pts([[575, 190], [620, 330], [660, 430]]), 12),
        S("#3a86c8", pts([[300, 430], [390, 620], [500, 690], [625, 600],
                          [700, 430]]), 15),
        S("#2c6aa8", line(455, 455, 500, 625), 11),
        S("#2c6aa8", line(590, 455, 545, 610), 11),
        S("#3a86c8", wave(150, 445, 700, 20, 5), 12)
      ];
    },
    "tornado": function () {
      return [
        S("#5b6b82", pts([[235, 185], [765, 185], [640, 330], [565, 480],
                          [520, 665], [480, 665], [450, 480], [375, 330],
                          [235, 185]]), 16),
        S("#9aa3b2", arc(500, 255, 205, 0.15, Math.PI - 0.15, 55), 14),
        S("#9aa3b2", arc(505, 360, 140, 0.15, Math.PI - 0.15, 48), 14),
        S("#9aa3b2", arc(500, 470, 82, 0.15, Math.PI - 0.15, 40), 13),
        S("#8a5a33", pts([[250, 600], [330, 565]]), 13),
        S("#8a5a33", pts([[690, 585], [775, 545]]), 13),
        S("#2e8b57", pts([[300, 690], [345, 640], [390, 690]]), 12),
        S(K, line(190, 700, 820, 700), 11)
      ];
    },
    "mamut": function () {
      return [
        S("#8a5a33", circle(500, 400, 225, 180)),
        S("#8a5a33", circle(705, 360, 125, 140)),
        S("#8a5a33", pts([[790, 420], [815, 575], [760, 640]]), 42),
        S("#ffffff", arc(735, 480, 105, 0.4, 2.2), 20),
        S(K, circle(720, 330, 16)),
        S("#6e4525", pts([[300, 330], [250, 520], [330, 545]]), 15),
        S("#8a5a33", rect(350, 540, 72, 140)), S("#8a5a33", rect(555, 540, 72, 140)),
        S("#6e4525", line(330, 300, 300, 560), 11),
        S("#6e4525", line(450, 260, 435, 555), 11),
        S("#6e4525", line(575, 275, 575, 545), 11)
      ];
    },
    "ninja": function () {
      return [
        S("#22223a", circle(500, 285, 135)),
        S("#f2c9a0", rect(390, 255, 220, 62)),
        S(K, circle(455, 286, 15)), S(K, circle(545, 286, 15)),
        S(K, line(415, 262, 495, 278), 11), S(K, line(585, 262, 505, 278), 11),
        S("#22223a", pts([[390, 410], [610, 410], [645, 665], [355, 665], [390, 410]]), 16),
        S("#d63a4e", line(385, 520, 620, 520), 26),
        S("#22223a", pts([[400, 460], [275, 560]]), 36),
        S("#22223a", pts([[600, 460], [725, 375]]), 36),
        S("#9aa3b2", pts([[725, 375], [845, 275]]), 15),
        S("#8a5a33", line(700, 405, 750, 350), 20),
        S("#d63a4e", pts([[610, 250], [715, 215]]), 16),
        S("#d63a4e", pts([[615, 285], [720, 300]]), 16)
      ];
    },
    "reloj de arena": function () {
      return [
        S("#8a5a33", rect(330, 140, 340, 42)), S("#8a5a33", rect(330, 598, 340, 42)),
        S("#7fc4e8", pts([[365, 182], [635, 182], [525, 390], [635, 598],
                          [365, 598], [475, 390], [365, 182]]), 15),
        S("#f4a259", pts([[410, 225], [590, 225], [520, 365], [480, 365], [410, 225]])),
        S("#f4a259", line(500, 390, 500, 545), 9),
        S("#f4a259", pts([[420, 598], [500, 505], [580, 598], [420, 598]])),
        S("#8a5a33", line(355, 182, 355, 598), 15),
        S("#8a5a33", line(645, 182, 645, 598), 15)
      ];
    },
    "laberinto": function () {
      return [
        S(K, rect(235, 155, 530, 470)),
        S(K, pts([[235, 245], [675, 245], [675, 535], [330, 535], [330, 335],
                  [580, 335], [580, 450], [425, 450]]), 17),
        S("#d63a4e", circle(500, 390, 30)),
        S("#2e8b57", pts([[500, 105], [500, 155]]), 15),
        S("#2e8b57", pts([[500, 625], [500, 680]]), 15),
        S("#f7d154", circle(500, 92, 24))
      ];
    },
    "montaña rusa": function () {
      return [
        S("#c0392b", pts([[130, 560], [260, 300], [390, 560], [500, 380],
                          [610, 560], [730, 260], [870, 560]]), 17),
        S(K, line(260, 330, 260, 625), 12), S(K, line(390, 560, 390, 625), 12),
        S(K, line(610, 560, 610, 625), 12), S(K, line(730, 300, 730, 625), 12),
        S(K, line(130, 625, 880, 625), 12),
        S("#3a86c8", rect(205, 245, 115, 58)),
        S(K, circle(240, 320, 24)), S(K, circle(295, 320, 24)),
        S("#f2c9a0", circle(240, 218, 27)), S("#f2c9a0", circle(295, 218, 27)),
        S(K, pts([[240, 245], [205, 185]]), 12), S(K, pts([[295, 245], [335, 190]]), 12),
        S("#f4a259", circle(855, 165, 52))
      ];
    },
    "castillo de arena": function () {
      return [
        S("#d9a05b", rect(360, 360, 280, 290)),
        S("#d9a05b", rect(250, 440, 110, 210)), S("#d9a05b", rect(640, 440, 110, 210)),
        S("#b57e3e", pts([[360, 360], [360, 300], [420, 300], [420, 360], [470, 360],
                          [470, 300], [530, 300], [530, 360], [580, 360], [580, 300],
                          [640, 300], [640, 360]]), 14),
        S("#b57e3e", pts([[250, 440], [250, 390], [305, 390], [305, 440]]), 13),
        S("#b57e3e", pts([[640, 440], [640, 390], [695, 390], [695, 440]]), 13),
        S("#8a5a33", pts([[450, 650], [450, 525], [500, 480], [550, 525], [550, 650]])),
        S("#7fc4e8", rect(470, 395, 60, 65)),
        S(K, line(500, 300, 500, 200), 10),
        S("#d63a4e", pts([[500, 200], [585, 225], [500, 255]])),
        S("#3a86c8", pts([[770, 560], [855, 560], [840, 650], [785, 650], [770, 560]])),
        S("#e56b9f", pts([[180, 650], [250, 560]]), 18)
      ];
    },
    "aerogenerador": function () {
      return [
        S("#9aa3b2", pts([[485, 675], [500, 360], [515, 675]]), 16),
        S("#d8dde6", pts([[500, 350], [470, 130], [530, 130], [500, 350]]), 14),
        S("#d8dde6", pts([[500, 350], [305, 465], [335, 520], [500, 350]]), 14),
        S("#d8dde6", pts([[500, 350], [695, 465], [665, 520], [500, 350]]), 14),
        S(K, circle(500, 350, 34)),
        S("#2e8b57", pts([[180, 680], [360, 600], [560, 665], [720, 595], [860, 680]]), 15),
        S("#f4a259", circle(820, 175, 55)),
        S("#7fc4e8", pts([[150, 230], [260, 230]]), 12),
        S("#7fc4e8", pts([[185, 285], [300, 285]]), 12)
      ];
    },
    "estación espacial": function () {
      return [
        S("#d8dde6", rect(390, 330, 220, 130)),
        S("#9aa3b2", rect(455, 285, 90, 45)), S("#9aa3b2", rect(455, 460, 90, 45)),
        S("#3a86c8", rect(150, 300, 190, 85)), S("#3a86c8", rect(150, 405, 190, 85)),
        S("#3a86c8", rect(660, 300, 190, 85)), S("#3a86c8", rect(660, 405, 190, 85)),
        S(K, line(340, 395, 390, 395), 16), S(K, line(610, 395, 660, 395), 16),
        S("#7fc4e8", line(215, 300, 215, 490), 9), S("#7fc4e8", line(280, 300, 280, 490), 9),
        S("#7fc4e8", line(725, 300, 725, 490), 9), S("#7fc4e8", line(790, 300, 790, 490), 9),
        S("#f7d154", circle(500, 395, 38)),
        S(K, line(500, 285, 500, 195), 11), S("#d63a4e", circle(500, 178, 19)),
        S("#3a86c8", arc(500, 760, 430, Math.PI * 1.15, Math.PI * 1.85), 22),
        S("#2e8b57", arc(420, 720, 150, Math.PI * 1.2, Math.PI * 1.7), 18),
        S(K, circle(180, 160, 12)), S(K, circle(830, 140, 14)), S(K, circle(740, 220, 10))
      ];
    },

    /* Repertorio ampliado: pictogramas simples para que el bot
       no repita siempre los mismos 94 dibujos en solitario. */
    "conejo": function () { return [
      S(K, circle(500, 430, 165, 150)),
      S(K, circle(430, 210, 48, 130)), S(K, circle(570, 210, 48, 130)),
      S("#e56b9f", circle(430, 225, 20, 82)), S("#e56b9f", circle(570, 225, 20, 82)),
      S(K, circle(445, 410, 16)), S(K, circle(555, 410, 16)),
      S("#e56b9f", circle(500, 470, 20, 14)),
      S(K, rect(478, 505, 44, 48)), S(K, line(500, 505, 500, 553), 8)]; },
    "vaca": function () { return [
      S(K, circle(500, 410, 190, 165)),
      S(K, pts([[340, 300], [255, 210], [300, 330]])),
      S(K, pts([[660, 300], [745, 210], [700, 330]])),
      S("#e56b9f", circle(500, 500, 105, 72)),
      S(K, circle(455, 500, 15, 22)), S(K, circle(545, 500, 15, 22)),
      S(K, circle(430, 375, 18)), S(K, circle(570, 375, 18)),
      S(K, circle(620, 300, 42, 28))]; },
    "cerdo": function () { return [
      S("#e56b9f", circle(500, 400, 190, 170)),
      S("#e56b9f", pts([[365, 285], [340, 175], [465, 235]])),
      S("#e56b9f", pts([[635, 285], [660, 175], [535, 235]])),
      S("#f2a7bb", circle(500, 465, 78, 58)),
      S(K, circle(472, 465, 13, 22)), S(K, circle(528, 465, 13, 22)),
      S(K, circle(430, 365, 17)), S(K, circle(570, 365, 17))]; },
    "oveja": function () { return [
      S(K, circle(370, 330, 105)), S(K, circle(500, 280, 115)),
      S(K, circle(630, 330, 105)), S(K, circle(430, 430, 110)),
      S(K, circle(575, 430, 110)), S("#3a3a5e", circle(500, 455, 82, 95)),
      S("#ffffff", circle(468, 435, 15)), S("#ffffff", circle(532, 435, 15)),
      S("#ffffff", arc(500, 475, 34, 0.3, Math.PI - 0.3))]; },
    "elefante": function () { return [
      S("#9aa3b2", circle(455, 390, 190, 165)),
      S("#9aa3b2", circle(650, 360, 105, 135)),
      S("#9aa3b2", pts([[720, 420], [790, 520], [735, 625], [675, 540]])),
      S(K, circle(625, 340, 16)),
      S("#ffffff", pts([[690, 470], [770, 500], [700, 535]])),
      S("#9aa3b2", line(370, 540, 370, 660), 34),
      S("#9aa3b2", line(545, 540, 545, 660), 34)]; },
    "jirafa": function () { return [
      S("#f4a259", pts([[430, 660], [500, 300], [590, 300], [560, 660]])),
      S("#f4a259", circle(590, 245, 105, 78)),
      S(K, line(545, 180, 520, 105), 14), S(K, line(625, 180, 650, 105), 14),
      S("#8a5a33", circle(520, 100, 22)), S("#8a5a33", circle(650, 100, 22)),
      S(K, circle(615, 235, 15)), S("#8a5a33", circle(505, 420, 34)),
      S("#8a5a33", circle(535, 555, 42)), S("#8a5a33", circle(465, 610, 28))]; },
    "mono": function () { return [
      S("#8a5a33", circle(500, 400, 175, 165)),
      S("#8a5a33", circle(325, 400, 58)), S("#8a5a33", circle(675, 400, 58)),
      S("#f2c9a0", circle(500, 440, 125, 105)),
      S(K, circle(450, 385, 17)), S(K, circle(550, 385, 17)),
      S(K, circle(500, 455, 18, 12)), S(K, arc(500, 475, 58, 0.3, Math.PI - 0.3))]; },
    "rana": function () { return [
      S("#2e8b57", circle(500, 450, 205, 145)),
      S("#2e8b57", circle(390, 300, 58)), S("#2e8b57", circle(610, 300, 58)),
      S("#ffffff", circle(390, 300, 38)), S("#ffffff", circle(610, 300, 38)),
      S(K, circle(390, 300, 16)), S(K, circle(610, 300, 16)),
      S(K, arc(500, 455, 115, 0.25, Math.PI - 0.25)),
      S("#e56b9f", circle(355, 480, 28, 18)), S("#e56b9f", circle(645, 480, 28, 18))]; },
    "cangrejo": function () { return [
      S("#d63a4e", circle(500, 430, 175, 120)),
      S("#d63a4e", circle(255, 285, 78)), S("#d63a4e", circle(745, 285, 78)),
      S(K, line(330, 360, 255, 300), 16), S(K, line(670, 360, 745, 300), 16),
      S(K, line(455, 330, 440, 250), 12), S(K, line(545, 330, 560, 250), 12),
      S(K, circle(440, 240, 20)), S(K, circle(560, 240, 20)),
      S("#d63a4e", pts([[350, 510], [235, 585], [320, 625]])),
      S("#d63a4e", pts([[650, 510], [765, 585], [680, 625]]))]; },
    "pulpo": function () { return [
      S("#8e7cc3", arc(500, 430, 185, Math.PI, Math.PI * 2, 210)),
      S("#8e7cc3", line(315, 430, 685, 430), 16),
      S("#8e7cc3", wave(330, 520, 340, 55, 4)),
      S("#8e7cc3", wave(350, 610, 300, 45, 3)),
      S(K, circle(435, 385, 20)), S(K, circle(565, 385, 20)),
      S(K, arc(500, 425, 48, 0.3, Math.PI - 0.3))]; },
    "zanahoria": function () { return [
      S("#f97316", pts([[385, 300], [615, 300], [500, 680], [385, 300]])),
      S("#2e8b57", pts([[500, 300], [430, 140], [500, 215], [570, 140], [500, 300]])),
      S(K, line(445, 410, 545, 410), 10), S(K, line(470, 505, 535, 505), 10)]; },
    "fresa": function () { return [
      S("#d63a4e", pts([[500, 680], [330, 480], [350, 320], [500, 260],
                        [650, 320], [670, 480], [500, 680]])),
      S("#2e8b57", pts([[350, 300], [455, 205], [500, 285], [545, 205], [650, 300],
                        [500, 345], [350, 300]])),
      S("#ffffff", circle(445, 430, 11)), S("#ffffff", circle(555, 430, 11)),
      S("#ffffff", circle(500, 525, 11)), S("#ffffff", circle(430, 545, 10)),
      S("#ffffff", circle(570, 545, 10))]; },
    "limón": function () { return [
      S("#f7d154", circle(500, 400, 215, 145)),
      S("#f7d154", circle(285, 400, 34)), S("#f7d154", circle(715, 400, 34)),
      S("#2e8b57", pts([[555, 275], [660, 185], [690, 300], [555, 275]])),
      S(K, arc(500, 400, 130, 0.4, Math.PI - 0.4))]; },
    "queso": function () { return [
      S("#f7d154", pts([[235, 540], [765, 540], [765, 300], [235, 540]])),
      S("#f7d154", line(765, 300, 765, 540), 16),
      S("#d9a441", circle(520, 470, 38)), S("#d9a441", circle(660, 500, 27)),
      S("#d9a441", circle(390, 515, 22)), S("#d9a441", circle(610, 405, 20))]; },
    "pan": function () { return [
      S("#d99a4e", arc(500, 455, 255, Math.PI, Math.PI * 2, 165)),
      S("#d99a4e", line(245, 455, 755, 455), 16),
      S("#d99a4e", pts([[245, 455], [285, 590], [715, 590], [755, 455]])),
      S("#8a5a33", line(390, 365, 455, 300), 12),
      S("#8a5a33", line(510, 355, 575, 290), 12),
      S("#8a5a33", line(625, 380, 680, 320), 12)]; },
    "mesa": function () { return [
      S("#8a5a33", rect(215, 300, 570, 42)),
      S("#8a5a33", line(285, 342, 285, 650), 24),
      S("#8a5a33", line(715, 342, 715, 650), 24),
      S("#3a86c8", circle(500, 245, 72, 28)),
      S("#d63a4e", circle(500, 205, 30))]; },
    "cama": function () { return [
      S("#8a5a33", rect(210, 250, 55, 360)), S("#8a5a33", rect(735, 390, 55, 220)),
      S("#3a86c8", rect(265, 445, 470, 105)),
      S("#ffffff", rect(285, 380, 175, 78)),
      S("#f7d154", pts([[460, 445], [735, 445], [735, 550], [460, 550], [460, 445]]))]; },
    "pelota": function () { return [
      S(K, circle(500, 400, 215)),
      S(K, pts([[500, 300], [590, 365], [555, 470], [445, 470], [410, 365], [500, 300]])),
      S(K, line(500, 300, 500, 185)), S(K, line(590, 365, 705, 330)),
      S(K, line(555, 470, 625, 565)), S(K, line(445, 470, 375, 565)),
      S(K, line(410, 365, 295, 330))]; },
    "piano": function () { return [
      S(K, pts([[250, 610], [250, 300], [560, 300], [760, 430], [760, 610], [250, 610]])),
      S("#ffffff", rect(285, 475, 440, 90)),
      S(K, line(340, 475, 340, 565), 8), S(K, line(395, 475, 395, 565), 8),
      S(K, line(450, 475, 450, 565), 8), S(K, line(505, 475, 505, 565), 8),
      S(K, line(560, 475, 560, 565), 8), S(K, line(615, 475, 615, 565), 8),
      S(K, line(670, 475, 670, 565), 8),
      S(K, rect(322, 475, 28, 52)), S(K, rect(432, 475, 28, 52)),
      S(K, rect(542, 475, 28, 52)), S(K, rect(652, 475, 28, 52))]; },
    "tambor": function () { return [
      S("#d63a4e", rect(300, 300, 400, 285)),
      S("#ffffff", circle(500, 300, 200, 52)),
      S("#f7d154", pts([[300, 360], [400, 520], [500, 360], [600, 520], [700, 360]])),
      S("#8a5a33", line(330, 255, 465, 350), 16),
      S("#8a5a33", line(670, 255, 535, 350), 16),
      S("#8a5a33", circle(325, 250, 24)), S("#8a5a33", circle(675, 250, 24))]; },
    "trompeta": function () { return [
      S("#f2b705", pts([[250, 360], [620, 360], [790, 255], [790, 545], [620, 440], [250, 440]])),
      S("#f2b705", rect(355, 300, 42, 105)), S("#f2b705", rect(445, 300, 42, 105)),
      S("#f2b705", rect(535, 300, 42, 105)),
      S("#f2b705", circle(376, 285, 30, 16)), S("#f2b705", circle(466, 285, 30, 16)),
      S("#f2b705", circle(556, 285, 30, 16)),
      S("#f2b705", arc(430, 440, 130, 0, Math.PI, 80))]; },
    "moto": function () { return [
      S(K, circle(300, 540, 92)), S(K, circle(715, 540, 92)),
      S("#d63a4e", pts([[300, 540], [430, 390], [590, 390], [715, 540]])),
      S("#d63a4e", pts([[430, 390], [500, 300], [625, 300]])),
      S(K, line(625, 300, 715, 540), 16), S(K, line(560, 285, 670, 285), 16),
      S("#3a3a5e", rect(355, 345, 175, 38))]; },
    "helicóptero": function () { return [
      S("#3a86c8", circle(445, 420, 175, 125)),
      S("#3a86c8", pts([[590, 400], [805, 330], [820, 390], [600, 460]])),
      S("#3a86c8", line(805, 285, 805, 435), 16),
      S(K, line(445, 295, 445, 215), 16), S(K, line(225, 215, 665, 215), 16),
      S("#7fc4e8", circle(390, 400, 72, 82)),
      S(K, line(330, 575, 590, 575), 14),
      S(K, line(380, 535, 355, 575), 12), S(K, line(545, 535, 570, 575), 12)]; },
    "submarino": function () { return [
      S("#f2b705", circle(500, 445, 270, 125)),
      S("#f2b705", rect(430, 245, 145, 95)),
      S("#f2b705", line(500, 245, 500, 175), 16),
      S("#f2b705", line(500, 175, 575, 175), 16),
      S("#7fc4e8", circle(350, 445, 42)), S("#7fc4e8", circle(500, 445, 42)),
      S("#7fc4e8", circle(650, 445, 42)),
      S("#f2b705", pts([[230, 445], [130, 345], [130, 545], [230, 445]]))]; },
    "isla": function () { return [
      S("#f4a259", arc(500, 560, 285, Math.PI, Math.PI * 2, 105)),
      S("#3a86c8", wave(180, 590, 640, 28, 4)),
      S("#8a5a33", pts([[500, 520], [475, 330], [525, 330], [540, 520]])),
      S("#2e8b57", arc(500, 330, 155, Math.PI * 1.05, Math.PI * 1.75, 80)),
      S("#2e8b57", arc(500, 330, 155, Math.PI * 1.25, Math.PI * 1.95, 80)),
      S("#8a5a33", circle(468, 345, 24)), S("#8a5a33", circle(532, 345, 24))]; },
    "volcán": function () { return [
      S("#8a5a33", pts([[235, 650], [430, 285], [570, 285], [765, 650], [235, 650]])),
      S("#d63a4e", pts([[430, 285], [570, 285], [535, 390], [500, 340], [465, 405], [430, 285]])),
      S("#9aa3b2", circle(500, 205, 62, 42)), S("#9aa3b2", circle(425, 165, 45, 32)),
      S("#9aa3b2", circle(580, 160, 50, 35)),
      S("#f97316", line(500, 285, 500, 150), 18)]; },
    "cactus": function () { return [
      S("#2e8b57", rect(445, 190, 110, 450)),
      S("#2e8b57", arc(500, 190, 55, Math.PI, Math.PI * 2)),
      S("#2e8b57", pts([[445, 390], [345, 390], [345, 285]])),
      S("#2e8b57", pts([[555, 455], [660, 455], [660, 340]])),
      S("#e56b9f", circle(500, 155, 34)),
      S("#8a5a33", pts([[390, 640], [610, 640], [565, 705], [435, 705], [390, 640]]))]; },
    "seta": function () { return [
      S("#d63a4e", arc(500, 390, 255, Math.PI, Math.PI * 2, 185)),
      S("#d63a4e", line(245, 390, 755, 390), 16),
      S("#ffffff", circle(390, 315, 38)), S("#ffffff", circle(565, 270, 46)),
      S("#ffffff", circle(650, 355, 30)),
      S("#f2c9a0", pts([[425, 390], [575, 390], [610, 650], [390, 650], [425, 390]]))]; },
    "rayo": function () { return [
      S("#f2b705", pts([[565, 105], [300, 445], [470, 445], [395, 705],
                        [725, 330], [540, 330], [565, 105]]))]; },
    "dragón": function () { return [
      S("#2e8b57", circle(470, 470, 185, 145)),
      S("#2e8b57", circle(665, 330, 105, 88)),
      S("#2e8b57", pts([[430, 390], [300, 190], [555, 300]])),
      S("#f97316", pts([[760, 360], [875, 410], [755, 455]])),
      S(K, circle(690, 315, 16)), S("#ffffff", pts([[700, 390], [725, 390], [712, 430]])),
      S("#2e8b57", pts([[300, 520], [150, 600], [285, 640]])),
      S("#f7d154", circle(470, 520, 95, 72))]; },
    "unicornio": function () { return [
      S("#ffffff", circle(500, 430, 180, 165)),
      S("#f7d154", pts([[500, 270], [455, 95], [560, 245]])),
      S("#e56b9f", pts([[350, 300], [285, 520], [390, 585], [405, 350]])),
      S("#8e7cc3", pts([[650, 300], [715, 520], [610, 585], [595, 350]])),
      S(K, circle(440, 420, 17)), S(K, circle(560, 420, 17)),
      S("#e56b9f", circle(500, 520, 62, 42)),
      S(K, circle(478, 520, 10)), S(K, circle(522, 520, 10))]; },
    "pirata": function () { return [
      S("#f2c9a0", circle(500, 430, 165, 175)),
      S(K, pts([[300, 330], [355, 205], [645, 205], [700, 330], [500, 390], [300, 330]])),
      S("#ffffff", circle(500, 285, 34)),
      S(K, circle(500, 285, 10)),
      S(K, circle(445, 435, 17)), S(K, circle(565, 435, 17)),
      S(K, circle(565, 435, 42)), S(K, line(600, 405, 675, 350), 10),
      S("#8a5a33", arc(500, 520, 95, 0.15, Math.PI - 0.15, 105))]; },
    "astronauta": function () { return [
      S("#ffffff", circle(500, 330, 155)),
      S("#7fc4e8", circle(500, 330, 112, 98)),
      S("#f2c9a0", circle(500, 345, 62, 68)),
      S(K, circle(475, 335, 11)), S(K, circle(525, 335, 11)),
      S("#ffffff", rect(385, 485, 230, 165)),
      S("#d63a4e", circle(455, 545, 20)), S("#3a86c8", circle(545, 545, 20)),
      S("#ffffff", line(385, 525, 285, 625), 34),
      S("#ffffff", line(615, 525, 715, 625), 34)]; },
    "espada": function () { return [
      S("#d8dde6", pts([[500, 95], [565, 210], [540, 505], [460, 505], [435, 210], [500, 95]])),
      S("#9aa3b2", line(500, 150, 500, 505), 10),
      S("#f2b705", rect(360, 505, 280, 38)),
      S("#8a5a33", rect(472, 543, 56, 105)),
      S("#f2b705", circle(500, 675, 34))]; },
    "escudo": function () { return [
      S("#3a86c8", pts([[500, 130], [720, 215], [700, 470], [500, 675],
                        [300, 470], [280, 215], [500, 130]])),
      S("#d63a4e", pts([[500, 205], [640, 260], [625, 450], [500, 585],
                        [375, 450], [360, 260], [500, 205]])),
      S("#f7d154", circle(500, 395, 62))]; },
    "diamante": function () { return [
      S("#7fc4e8", pts([[330, 245], [670, 245], [790, 390], [500, 680],
                        [210, 390], [330, 245]])),
      S("#3a86c8", line(210, 390, 790, 390), 12),
      S("#3a86c8", line(330, 245, 410, 390), 10),
      S("#3a86c8", line(670, 245, 590, 390), 10),
      S("#3a86c8", line(410, 390, 500, 680), 10),
      S("#3a86c8", line(590, 390, 500, 680), 10),
      S("#ffffff", pts([[745, 150], [765, 205], [820, 225], [765, 245],
                        [745, 300], [725, 245], [670, 225], [725, 205], [745, 150]]))]; },
    "columpio": function () { return [
      S(K, line(285, 650, 430, 190), 18), S(K, line(715, 650, 570, 190), 18),
      S(K, line(390, 190, 610, 190), 18),
      S(K, line(455, 190, 455, 500), 10), S(K, line(545, 190, 545, 500), 10),
      S("#d63a4e", rect(415, 500, 170, 34)),
      S(K, line(285, 650, 715, 650), 10)]; },
    "tobogán": function () { return [
      S("#3a86c8", pts([[300, 250], [700, 560], [700, 640], [300, 330], [300, 250]])),
      S(K, line(300, 250, 300, 650), 18),
      S(K, line(300, 350, 215, 350), 14), S(K, line(300, 455, 215, 455), 14),
      S(K, line(300, 560, 215, 560), 14), S(K, line(215, 250, 215, 650), 16),
      S(K, line(700, 640, 790, 640), 14)]; },
    "noria": function () { return [
      S(K, circle(500, 360, 235)),
      S(K, line(500, 360, 500, 125)), S(K, line(500, 360, 735, 360)),
      S(K, line(500, 360, 500, 595)), S(K, line(500, 360, 265, 360)),
      S(K, line(500, 360, 665, 195)), S(K, line(500, 360, 335, 525)),
      S(K, line(500, 360, 335, 195)), S(K, line(500, 360, 665, 525)),
      S("#d63a4e", rect(455, 80, 90, 62)), S("#3a86c8", rect(690, 330, 90, 62)),
      S("#2e8b57", rect(455, 565, 90, 62)), S("#f2b705", rect(220, 330, 90, 62)),
      S(K, line(500, 360, 360, 675), 18), S(K, line(500, 360, 640, 675), 18)]; },
    "máquina de escribir": function () {
      var out = [
        S("#ffffff", rect(375, 105, 250, 235)),
        S("#9aa3b2", line(420, 175, 580, 175), 10),
        S("#9aa3b2", line(420, 225, 580, 225), 10),
        S("#9aa3b2", line(420, 275, 530, 275), 10),
        S(K, rect(285, 320, 430, 52)),
        S("#3a3a5e", pts([[250, 560], [300, 372], [700, 372], [750, 560], [250, 560]]), 16),
        S("#d8dde6", rect(390, 520, 220, 34))
      ];
      var r, c;
      for (r = 0; r < 3; r++)
        for (c = 0; c < 7; c++)
          out.push(S("#ffffff", circle(345 + c * 52 + (r % 2) * 18, 415 + r * 42, 17)));
      return out;
    }
  };

  /* Dificultad de cada palabra: 0 fácil, 1 media, 2 difícil.
     Las claves van sin acentos, como las deja normalize(). Lo que no
     está en ninguna lista se clasifica por longitud y nº de palabras,
     que es lo que pasa con las palabras propias del anfitrión. */
  var EASY = {};
  ("sol luna estrella nube casa gato perro pez flor arbol manzana pizza " +
   "helado tarta coche barco tren avion globo llave taza silla mesa cama " +
   "libro lapiz zapato sombrero gafas reloj corona regalo corazon pan " +
   "queso uva fresa limon vaca cerdo oveja conejo oso leon tigre mono pato " +
   "rana abeja araña buho isla playa rio lago cueva puerta ventana caja " +
   "pelota cometa vela espejo toalla cuchara tenedor cuchillo botella faro " +
   "puente iglesia escuela moto ojo pie mano").split(" ").forEach(function (w) {
    EASY[w] = true;
  });
  var HARD = {};
  ["hipopotamo","murcielago","cocodrilo","hamburguesa","espaguetis",
   "croissant","bocadillo","palomitas","raton de ordenador",
   "cepillo de dientes","tienda de campaña","globo aerostatico",
   "helicoptero","submarino","muñeco de nieve","copos de nieve",
   "superheroe","alienigena","astronauta","cumpleaños","halloween",
   "baloncesto","natacion","señal de stop","escuela de magia",
   "laboratorio","experimento","telescopio","microscopio","bateria",
   "ascensor","sueño","pesadilla","abrazo","beso","sonrisa","lagrima",
   "musica","baile","fiesta","viaje","vacaciones","trabajo",
   "varita magica","pocion","chimenea","tobogan","biblioteca","unicornio",
   "bicicleta","castillo","guitarra","mariposa","pinguino","serpiente",
   "tortuga","paraguas","huevo frito"].forEach(function (w) {
    HARD[w] = true;
  });

  var MEDIUM = {};
  MORE_EASY.forEach(function (w) { EASY[normalize(w)] = true; });
  MORE_MEDIUM.forEach(function (w) { MEDIUM[normalize(w)] = true; });
  MORE_HARD.forEach(function (w) { HARD[normalize(w)] = true; });

  function difficulty(word) {
    var w = normalize(word);
    if (EASY[w]) return 0;
    if (MEDIUM[w]) return 1;
    if (HARD[w]) return 2;
    /* Palabras propias del anfitrión: por longitud. Una frase
       corta no es difícil solo por llevar espacios. */
    var letters = w.replace(/ /g, "").length;
    if (letters >= 12) return 2;
    if (letters <= 4) return 0;
    return 1;
  }

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/ñ/g, "\uE000")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\uE000/g, "ñ")
      .replace(/[^a-zñ0-9 ]/g, " ")
      .replace(/\s+/g, " ").trim();
  }

  /* Categorías del modo «60 segundos», las de las tarjetas:
     imitación va de personajes, profesiones y animales que se
     pueden imitar con voz y gestos; dibujo y modulación usan la
     lista general (dibujar o pronunciar modulando la voz);
     mímica va de acciones que se actúan sin hablar; sonido/rima,
     de cosas cuyo ruido se imita con la boca y palabras que
     riman fácil. */
  /* Cada categoría va también por dificultad, para que sus
     pruebas valgan 10, 20 o 30 como las de dibujo. */
  var IMITACION_EASY = [
    "un payaso", "un pirata", "una bruja", "un robot", "un zombi", "un superhéroe", "un torero",
    "un policía", "un bombero", "un gallo", "un gato", "un perro", "una vaca", "un mono", "un león",
    "una rana", "un búho", "una serpiente", "un elefante", "un pato", "un burro", "un lobo aullando",
    "un mosquito", "una abeja", "una gallina", "un caballo", "una oveja", "un cerdo", "una cabra",
    "un pavo", "una paloma", "un cuervo", "un grillo", "una cigarra", "un delfín", "una foca",
    "un pingüino", "un canguro", "un gorila", "un tigre", "un oso", "un cocodrilo", "un loro",
    "un médico", "un panadero", "un cartero", "un cantante de rock", "un cantante de flamenco",
    "un DJ", "un vaquero", "un vikingo", "un caballero", "una princesa", "un rey dando órdenes",
    "una reina", "un bufón", "un fantasma", "un alienígena", "un astronauta", "un marinero",
    "un pescador", "un granjero", "un jardinero", "un boxeador", "un mimo", "un malabarista",
    "un bebé riendo", "una madre llamando a cenar", "un padre roncando en el sofá", "un niño con hipo",
    "una persona estornudando", "una persona con la boca llena", "un flamenco a una pata",
    "un koala dormido", "un panda comiendo bambú", "una ardilla guardando nueces", "un erizo asustado"
  ];
  var IMITACION_MEDIUM = [
    "un presentador de televisión", "un comentarista de fútbol", "un locutor de radio",
    "una abuela contando un cuento", "un bebé llorando", "un niño haciendo un berrinche",
    "un profesor enfadado", "un anciano con bastón", "una modelo en la pasarela",
    "un cantante de ópera", "un rapero", "un vampiro", "un villano de película", "un árbitro",
    "un entrenador dando órdenes", "un vendedor ambulante", "un camarero apurado", "un dentista",
    "un cocinero famoso", "un peluquero", "un fotógrafo de bodas", "un director de orquesta",
    "un chimpancé", "un hipopótamo bostezando", "una jirafa comiendo hojas", "una tortuga corriendo",
    "un caracol llegando tarde", "una hormiga cargando una miga", "un cangrejo andando de lado",
    "un pez fuera del agua", "un tiburón acechando", "una ballena cantando",
    "un murciélago durmiendo boca abajo", "un avestruz escondiendo la cabeza", "un pelícano pescando",
    "un perezoso despertándose", "un suricato vigilando", "un castor construyendo",
    "un mapache lavando comida", "un pulpo tocando la batería", "una araña tejiendo",
    "un zorro sigiloso", "un ninja sigiloso", "un samurái", "un mago haciendo trucos",
    "un detective interrogando", "un ladrón sigiloso", "un espía", "un piloto anunciando turbulencias",
    "una azafata dando instrucciones", "un conductor de autobús", "un taxista", "un capitán de barco",
    "un pastor llamando a las ovejas", "un fontanero", "un electricista", "un carpintero",
    "un albañil", "un basurero", "un socorrista", "un veterinario", "un científico loco",
    "un inventor", "un explorador perdido", "un juez dictando sentencia", "un abogado defendiendo",
    "un guía turístico", "un recepcionista de hotel", "un mayordomo", "una niñera",
    "una abuela regañando", "un niño pidiendo un juguete", "un adolescente con el móvil",
    "un influencer grabando un vídeo", "un gamer enfadado", "un estudiante en un examen",
    "un profesor de yoga", "un entrenador personal", "un profesor de baile", "un violinista",
    "un pianista", "un guitarrista", "un batería tocando", "un trompetista",
    "un cantante de karaoke desafinando", "un trapecista", "un domador de leones", "un equilibrista",
    "un vendedor de helados", "un músico callejero", "un narrador de cuentos",
    "un luchador de lucha libre", "una persona probando comida picante",
    "una persona entrando en agua fría", "una persona con agujetas",
    "una persona que se queda dormida de pie", "una persona buscando las llaves",
    "una persona que llega tarde", "una persona hablando por teléfono en el tren",
    "una persona perdida con un mapa", "una persona dando el parte del tiempo",
    "una persona anunciando ofertas en un mercado", "una persona subastando un cuadro",
    "una persona leyendo las noticias", "una persona narrando un documental de naturaleza",
    "un abuelo contando batallas", "un niño con mucho sueño", "una persona con la barriga rugiendo"
  ];
  var IMITACION_HARD = [
    "un político dando un discurso", "un alcalde inaugurando algo",
    "una persona en una entrevista de trabajo", "una persona vendiendo algo por teléfono",
    "una persona narrando un partido de tenis", "una persona comentando una carrera de caballos",
    "una persona haciendo un anuncio de colonia", "una persona doblando una película de acción",
    "un adivino", "una pitonisa", "un hipnotizador", "un arqueólogo descubriendo una tumba",
    "un guardián de zoo alimentando leones", "un apicultor entre abejas",
    "un director de cine gritando acción", "un comentarista de ajedrez",
    "un vendedor de coches de segunda mano", "una persona explicando las reglas de un juego de mesa",
    "una persona dando una clase de cocina por televisión",
    "un presentador de un concurso de preguntas", "un locutor de un partido de golf",
    "una persona imitando a un GPS recalculando la ruta",
    "un despertador humano un lunes por la mañana",
    "una persona que intenta no reírse en un sitio serio",
    "un profesor explicando algo que ni él entiende",
    "una persona negociando el precio en un mercadillo", "un guía de museo contando un secreto",
    "una persona presentando a su mascota en un concurso",
    "un entrenador motivando al equipo en el descanso", "una persona haciendo de estatua en una plaza",
    "una persona contando un chiste que nadie entiende", "un narrador de audiolibro de terror",
    "un presentador del tiempo en plena tormenta",
    "una persona enseñando a bailar a un grupo de abuelos",
    "una persona haciendo malabares con palabras en una subasta benéfica"
  ];
  var IMITACION = IMITACION_EASY.concat(IMITACION_MEDIUM, IMITACION_HARD);
  var MIMICA_EASY = [
    "cepillarse los dientes", "comer espaguetis", "pescar", "nadar", "esquiar", "montar en bicicleta",
    "tocar la guitarra", "tocar el piano", "jugar al fútbol", "jugar al tenis", "levantar pesas",
    "bailar flamenco", "hacer yoga", "dormir", "roncar", "estornudar", "bostezar",
    "reírse a carcajadas", "llorar", "tener frío", "tener mucho calor", "estar mareado",
    "caminar sobre hielo", "pisar un charco", "cargar una maleta pesada",
    "abrir un paraguas con viento", "comer un limón", "oler algo asqueroso", "bombero", "cocinero",
    "médico", "peluquero", "fotógrafo", "payaso", "pirata", "robot", "zombi", "fantasma", "mono",
    "canguro", "pingüino", "gallina", "serpiente", "elefante", "cangrejo", "rana", "caballo",
    "mariposa", "araña", "superhéroe", "astronauta en la luna", "bebé gateando", "abuelo con bastón",
    "modelo en una pasarela", "ladrón sigiloso", "hacer una tarta", "pintar una pared",
    "regar las plantas", "pasear un perro", "volar una cometa", "jugar a los bolos",
    "saltar a la comba", "hacer malabares", "tirar una caña de pescar", "lavarse las manos",
    "lavarse la cara", "peinarse", "afeitarse", "maquillarse", "pintarse las uñas",
    "ponerse los zapatos", "atarse los cordones", "ponerse una chaqueta", "ponerse un sombrero",
    "ponerse las gafas", "mirar por unos prismáticos", "hablar por teléfono", "escribir un mensaje",
    "jugar a un videojuego", "leer un libro", "dibujar", "pintar un cuadro", "tocar la batería",
    "tocar la flauta", "tocar el violín", "tocar la trompeta", "bailar ballet", "bailar tango",
    "hacer una voltereta", "hacer el pino", "jugar a la rayuela", "jugar a las canicas",
    "jugar a los dardos", "jugar al ping-pong", "jugar al golf", "lanzar una pelota",
    "atrapar una pelota", "chutar un balón", "meter un gol", "encestar", "bucear", "remar",
    "montar a caballo", "montar en moto", "conducir un coche", "pilotar un avión", "patinar",
    "surfear", "escalar una montaña", "hacer flexiones", "hacer abdominales", "boxear", "hacer kárate",
    "meditar", "despertarse", "toser", "tener hipo", "enfadarse", "sorprenderse", "tener miedo",
    "tener hambre", "tener sed", "comer una hamburguesa", "comer pizza", "comer helado",
    "beber con pajita", "soplar una vela", "cortar una tarta", "cocinar", "freír un huevo",
    "remover una olla", "lavar los platos", "barrer el suelo", "fregar el suelo",
    "pasar la aspiradora", "planchar ropa", "tender la ropa", "hacer la cama", "cortar el césped",
    "plantar una semilla", "cavar un hoyo", "martillar un clavo", "serrar madera",
    "taladrar una pared", "inflar un globo", "caminar por la cuerda floja", "resbalarse", "tropezarse",
    "subir escaleras", "bajar escaleras", "cruzar la calle", "esperar el autobús", "hacer la maleta",
    "buscar las llaves", "encender una hoguera", "pato", "cisne", "flamenco", "loro", "cuervo",
    "paloma", "gaviota", "ardilla", "erizo", "castor", "nutria", "mapache", "zorro", "lobo", "oso",
    "tigre", "león", "cebra", "jirafa", "rinoceronte", "camello", "burro", "cabra", "oveja", "cerdo",
    "vaca", "toro", "gallo", "pavo real", "foca", "delfín", "ballena", "tiburón", "pulpo", "medusa",
    "caracol", "tortuga", "lagarto", "camaleón", "cocodrilo", "hipopótamo", "koala", "panda",
    "perezoso", "suricato", "murciélago", "abeja", "hormiga", "mosca", "mosquito", "libélula",
    "saltamontes", "mariquita", "escarabajo", "gusano", "oruga", "ninja", "samurái", "vaquero",
    "vikingo", "gladiador", "faraón", "momia", "esqueleto", "vampiro", "bruja", "mago", "hada",
    "duende", "gigante", "sirena", "dragón", "unicornio", "alienígena", "buzo", "árbitro",
    "entrenador", "cantante", "camarero", "panadero", "cartero", "jardinero", "fontanero",
    "electricista", "carpintero", "albañil", "detective", "policía", "dentista", "profesor", "mimo",
    "malabarista", "trapecista"
  ];
  var MIMICA_MEDIUM = [
    "director de orquesta", "tocar el saxofón", "tocar el arpa", "tocar las maracas",
    "dirigir una orquesta", "bailar salsa", "bailar breakdance", "jugar al billar",
    "jugar al bádminton", "jugar al béisbol", "parar un penalti", "driblar un balón",
    "cazar mariposas", "conducir un autobús", "hacer snowboard", "subir una cuerda",
    "bajar en tirolina", "saltar en paracaídas", "correr una maratón", "saltar vallas",
    "lanzar una jabalina", "tirar con arco", "hacer esgrima", "hacer judo", "estar enamorado",
    "tener vergüenza", "estar aburrido", "amasar pan", "hornear un pastel", "limpiar las ventanas",
    "doblar ropa", "podar un árbol", "enroscar una bombilla", "cambiar una rueda", "inflar una rueda",
    "hacer equilibrio", "caerse y levantarse", "esperar el ascensor", "perder el tren",
    "abrir una puerta atascada", "empujar un coche averiado", "tirar de una cuerda",
    "caminar contra el viento", "protegerse de la lluvia", "sacudirse la nieve", "abanicarse",
    "buscar sombra", "apagar un fuego", "grabar un vídeo", "teclear en un ordenador",
    "escribir en una pizarra", "borrar la pizarra", "abrocharse la camisa", "ponerse los guantes",
    "ponerse la bufanda", "mirarse en un espejo", "cepillar a un perro", "dar de comer a las palomas",
    "montar una tienda de campaña", "hacer una fogata", "asar malvaviscos",
    "construir un castillo de arena", "hacer un muñeco de nieve", "tirar bolas de nieve",
    "patinar sobre hielo", "bajar en trineo", "saltar en un charco", "chapotear en la bañera",
    "ducharse cantando", "cortarse el pelo", "hacerse una trenza", "ponerse lentillas",
    "limpiarse los oídos", "sonarse la nariz", "aguantarse la risa", "contener un estornudo",
    "quedarse dormido en clase", "llegar tarde al trabajo", "correr para coger el autobús",
    "esperar en una cola enorme", "buscar aparcamiento", "aparcar en un hueco imposible",
    "cargar la compra del supermercado", "empujar un carrito con una rueda mala",
    "abrir un bote atascado", "desenredar unos auriculares", "buscar el móvil en el bolso",
    "quedarse sin batería", "hacer una videollamada", "posar para una foto de grupo",
    "soplar burbujas de jabón", "atrapar una mosca", "espantar una abeja", "rascarse la espalda",
    "estirarse al despertar", "hacer sentadillas", "saltar a la pata coja", "caminar de puntillas",
    "andar hacia atrás", "gatear como un bebé", "rodar por una colina", "columpiarse",
    "bajar por un tobogán", "subirse a una noria", "montar en montaña rusa", "marearse en un barco",
    "marearse en un coche", "tener agujetas", "caminar con zapatos nuevos que aprietan",
    "caminar descalzo sobre piedras", "pisar una pieza de construcción", "sentarse en una silla rota",
    "escultor", "domador de leones", "portero de fútbol", "alumno en un examen", "abuela tejiendo",
    "abuelo pescando", "niño jugando a esconderse", "estrella de mar", "topo cavando", "avestruz",
    "pelícano"
  ];
  var MIMICA_HARD = [
    "hacer de estatua sin moverse", "caminar contra una tormenta de arena",
    "subir una escalera mecánica averiada", "bajar una cuesta con una maleta con ruedas",
    "llevar una bandeja llena sin derramar", "equilibrar libros en la cabeza",
    "caminar con tacones por primera vez", "intentar no dormirse en una reunión",
    "fingir que entiendes otro idioma", "buscar una aguja en un pajar",
    "desenredar las luces de navidad", "montar un mueble sin instrucciones",
    "inflar un colchón a pulmón", "abrir un paraguas dentro de casa",
    "perseguir un papel que se lleva el viento", "atrapar un pollo escapado", "bañar a un gato",
    "pasear a cinco perros a la vez", "enseñar a un niño a montar en bicicleta",
    "cambiar un pañal a un bebé que se mueve", "hacer la compra con un carrito que se va de lado",
    "intentar meter una maleta enorme en un maletero pequeño",
    "dormir en un tren sin caerse del asiento", "comer sopa en un barco con oleaje",
    "escribir con la mano no dominante", "dibujar con los ojos cerrados",
    "tocar el piano con guantes de boxeo", "jugar al tenis con una sartén",
    "hacer yoga en un ascensor lleno", "bailar con una escoba", "cantar en la ducha como una estrella",
    "dar un discurso sin notas", "explicar un chiste sin poder hablar",
    "pedir comida en un país extranjero", "negociar con un gato para que salga de una caja",
    "intentar ponerse unos vaqueros recién lavados",
    "salir de un coche aparcado en un hueco estrechísimo", "caminar llevando una tarta de tres pisos",
    "equilibrar una pila de platos en un restaurante lleno", "perseguir el último autobús de la noche",
    "hacer una mudanza bajando un sofá por la escalera",
    "intentar dormir con un mosquito en la habitación", "buscar las gafas teniéndolas en la cabeza",
    "abrir una puerta con las manos llenas de bolsas",
    "intentar no mancharse comiendo espaguetis con camisa blanca",
    "llevar una pecera llena sin derramar el agua", "intentar meter un elefante en un ascensor"
  ];
  var MIMICA = MIMICA_EASY.concat(MIMICA_MEDIUM, MIMICA_HARD);
  var SONIDO_RIMA_EASY = [
    "gato", "perro", "vaca", "cerdo", "gallina", "pato", "león", "elefante", "mono", "rana", "búho",
    "abeja", "caballo", "oveja", "serpiente", "pájaro carpintero", "despertador", "timbre", "teléfono",
    "ambulancia", "coche de policía", "tren", "avión", "moto", "campana", "tambor", "trompeta",
    "guitarra", "piano", "taladro", "aspiradora", "secador de pelo", "microondas",
    "palomitas explotando", "lluvia", "trueno", "fuegos artificiales", "bebé llorando", "ronquido",
    "estornudo", "bostezo", "silbato", "bocina", "grifo goteando", "puerta que chirría",
    "hervidor de agua", "corazón", "canción", "ratón", "balón", "camión", "estrella", "botella",
    "silla", "tortilla", "zapato", "plato", "queso", "beso", "casa", "taza", "mesa", "fresa", "sol",
    "flor", "mar", "luna", "cuna", "zapato de tacón", "melón", "limón", "gallo", "burro", "cabra",
    "ganso", "paloma", "cuervo", "gaviota", "loro", "grillo", "cigarra", "mosca", "mosquito", "lobo",
    "oso", "tigre", "delfín", "foca", "gorila", "canario", "pavo", "reloj de cuco", "campanilla",
    "móvil vibrando", "teclado", "impresora", "lavadora", "tostadora", "cafetera", "batidora",
    "cortacésped", "motosierra", "coche arrancando", "autobús", "helicóptero", "barco", "tractor",
    "ascensor", "ducha", "cremallera", "velcro", "tijeras", "globo explotando", "burbujas",
    "patatas fritas crujiendo", "galleta crujiendo", "hielo crujiendo", "hojas secas", "granizo",
    "viento", "olas del mar", "cascada", "fuego crepitando", "petardo", "cohete despegando", "violín",
    "flauta", "saxofón", "acordeón", "arpa", "maracas", "pandereta", "xilófono", "megáfono", "radio",
    "máquina de escribir", "monedas cayendo", "cerradura", "candado", "cadena", "platos chocando",
    "lata abriéndose", "corcho de champán", "pajita sorbiendo", "risa", "llanto", "hipo", "tos",
    "silbido", "aplausos", "pasos", "tacones", "barriga rugiendo", "dientes castañeteando", "jamón",
    "turrón", "colchón", "sillón", "balcón", "rincón", "pantalón", "cinturón", "botón", "cordón",
    "jabón", "cartón", "pastel", "mantel", "pincel", "carrusel", "hotel", "túnel", "árbol", "cárcel",
    "ángel", "fútbol", "baúl", "azul", "luz", "cruz", "pez", "nuez", "amor", "color", "ventilador",
    "ordenador", "espejo", "conejo", "cangrejo", "sombrero", "cartero", "bombero", "cocinero",
    "granjero", "marinero", "peluquero", "zapatero", "relojero", "joyero", "princesa", "hamburguesa",
    "mayonesa", "sorpresa", "cereza", "cabeza", "pieza", "plaza", "terraza", "calabaza", "mostaza",
    "retrato", "garabato", "hueso", "peso", "travieso", "paella", "huella", "camello", "cabello",
    "destello", "castillo", "cuchillo", "bolsillo", "ladrillo", "cepillo", "tornillo", "anillo",
    "amarillo", "ventana", "manzana", "banana", "semana", "mañana", "lana", "araña", "cabaña",
    "montaña", "castaña", "pestaña", "uña", "aceituna", "vacuna", "laguna", "duna", "ojo", "rojo",
    "viejo", "oreja", "bandeja", "lenteja", "teja", "reja", "pareja"
  ];
  var SONIDO_RIMA_MEDIUM = [
    "secadora", "lavavajillas", "horno", "exprimidor", "sierra", "excavadora", "grúa", "monopatín",
    "cisterna", "maquinilla de afeitar", "papel arrugándose", "bolsa de plástico",
    "zanahoria al morder", "nieve crujiendo bajo los pies", "rama rompiéndose", "río", "fogata",
    "consola de videojuegos", "caja registradora", "hucha", "llave girando", "cubiertos",
    "vaso rompiéndose", "botella abriéndose", "sopa sorbiendo", "sirena de barco", "cabina telefónica",
    "máquina de coser", "gramófono", "tocadiscos", "carrito de supermercado", "maleta con ruedas",
    "escalera mecánica", "paso a nivel", "barrera de aparcamiento", "máquina expendedora",
    "cajero automático", "dron volando", "soplador de hojas", "hidrolimpiadora", "compresor de aire",
    "lijadora", "radial", "pistola de clavos", "cocina de gas encendiéndose", "olla a presión",
    "picadora de carne", "amasadora", "sandwichera", "gofrera", "heladera", "nevera haciendo hielo",
    "aire acondicionado", "calefacción crujiendo", "tubería goteando", "radiador silbando",
    "persiana subiendo", "toldo con viento", "sombrilla en la playa", "cometa en el viento",
    "bandera ondeando", "remos en el agua", "ancla cayendo", "red de pescar",
    "caña de pescar lanzando", "carrete de pesca", "esquís en la nieve", "tabla de snowboard",
    "patines sobre hielo", "raqueta golpeando", "bate de béisbol", "palo de golf",
    "canasta de baloncesto", "portería metálica", "trofeo cayendo", "medallas chocando",
    "confeti cayendo", "serpentinas", "globos rozándose", "tarta con velas", "cumpleaños cantando",
    "villancico", "campanadas de fin de año", "uvas de la suerte"
  ];
  var SONIDO_RIMA_HARD = [
    "murciélago", "ballena", "ciervo", "jabalí", "erizo", "castor", "águila", "halcón", "cocodrilo",
    "hipopótamo", "rinoceronte", "llama", "alpaca", "canguro", "koala", "panda", "perezoso",
    "suricato", "mapache", "nutria", "topo", "hormiga", "escarabajo", "libélula", "saltamontes",
    "mariposa", "oruga", "caracol", "tortuga", "pulpo", "medusa", "langosta", "gamba", "mejillón",
    "ostra", "almeja", "calamar", "tiburón", "pingüino", "zorro", "lince", "tejón", "hurón", "cobaya",
    "hámster", "ardilla", "flamenco", "avestruz", "pelícano", "tucán", "cisne", "cigüeña",
    "golondrina", "petirrojo", "ruiseñor", "abubilla", "martín pescador", "frailecillo", "albatros",
    "cóndor", "ornitorrinco", "ajolote", "pangolín", "capibara", "tapir", "manatí", "narval", "orca",
    "morsa", "beluga", "jaguar", "leopardo", "guepardo", "pantera", "hiena", "chacal", "coyote",
    "alce", "reno", "búfalo", "yak", "cebra", "jirafa", "chimpancé", "orangután", "lémur", "mandril",
    "babuino"
  ];
  var SONIDO_RIMA = SONIDO_RIMA_EASY.concat(SONIDO_RIMA_MEDIUM,
                                            SONIDO_RIMA_HARD);

  /* Primero se fija la dificultad de todo el banco general; la de
     las categorías se registra después sin pisarla cuando la
     palabra está en los dos sitios. */
  WORDS.forEach(function (w) {
    var n = normalize(w);
    if (!EASY[n] && !MEDIUM[n] && !HARD[n])
      [EASY, MEDIUM, HARD][difficulty(w)][n] = true;
  });
  [[IMITACION_EASY, EASY], [IMITACION_MEDIUM, MEDIUM], [IMITACION_HARD, HARD],
   [MIMICA_EASY, EASY], [MIMICA_MEDIUM, MEDIUM], [MIMICA_HARD, HARD],
   [SONIDO_RIMA_EASY, EASY], [SONIDO_RIMA_MEDIUM, MEDIUM],
   [SONIDO_RIMA_HARD, HARD]].forEach(function (pair) {
    pair[0].forEach(function (w) {
      var n = normalize(w);
      if (!EASY[n] && !MEDIUM[n] && !HARD[n]) pair[1][n] = true;
    });
  });

  global.Drawtonary = global.Drawtonary || {};
  global.Drawtonary.words = {
    list: WORDS,
    drawable: Object.keys(RECIPES),
    categories: {
      imitacion: IMITACION,
      dibujo: WORDS,
      mimica: MIMICA,
      modulacion: WORDS,
      "sonido-rima": SONIDO_RIMA
    },
    recipe: function (word) {
      var fn = RECIPES[word];
      return fn ? fn() : null;
    },
    normalize: normalize,
    difficulty: difficulty
  };
})(window);

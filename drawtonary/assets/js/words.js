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
   "rana abeja arana buho isla playa rio lago cueva puerta ventana caja " +
   "pelota cometa vela espejo toalla cuchara tenedor cuchillo botella faro " +
   "puente iglesia escuela moto ojo pie mano").split(" ").forEach(function (w) {
    EASY[w] = true;
  });
  var HARD = {};
  ["hipopotamo","murcielago","cocodrilo","hamburguesa","espaguetis",
   "croissant","bocadillo","palomitas","raton de ordenador",
   "cepillo de dientes","tienda de campana","globo aerostatico",
   "helicoptero","submarino","muneco de nieve","copos de nieve",
   "superheroe","alienigena","astronauta","cumpleanos","halloween",
   "baloncesto","natacion","senal de stop","escuela de magia",
   "laboratorio","experimento","telescopio","microscopio","bateria",
   "ascensor","sueno","pesadilla","abrazo","beso","sonrisa","lagrima",
   "musica","baile","fiesta","viaje","vacaciones","trabajo",
   "varita magica","pocion","chimenea","tobogan","biblioteca","unicornio",
   "bicicleta","castillo","guitarra","mariposa","pinguino","serpiente",
   "tortuga","paraguas","huevo frito"].forEach(function (w) {
    HARD[w] = true;
  });

  function difficulty(word) {
    var w = normalize(word);
    if (EASY[w]) return 0;
    if (HARD[w]) return 2;
    var letters = w.replace(/ /g, "").length;
    if (w.indexOf(" ") >= 0 || letters >= 11) return 2;
    if (letters <= 4) return 0;
    return 1;
  }

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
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
  var IMITACION = [
    "un presentador de televisión", "un comentarista de fútbol",
    "un locutor de radio", "una abuela contando un cuento",
    "un bebé llorando", "un niño haciendo un berrinche",
    "un profesor enfadado", "un anciano con bastón",
    "una modelo en la pasarela", "un cantante de ópera",
    "un rapero", "un payaso", "un pirata", "un vampiro",
    "una bruja", "un robot", "un zombi", "un superhéroe",
    "un villano de película", "un torero", "un árbitro",
    "un entrenador dando órdenes", "un vendedor ambulante",
    "un camarero apurado", "un dentista", "un policía",
    "un bombero", "un cocinero famoso", "un peluquero",
    "un fotógrafo de bodas", "un director de orquesta",
    "un gallo", "un gato", "un perro", "una vaca", "un mono",
    "un león", "una rana", "un búho", "una serpiente",
    "un elefante", "un pato", "un burro", "un lobo aullando",
    "un mosquito", "una abeja", "una gallina", "un caballo"
  ];
  var MIMICA = [
    "cepillarse los dientes", "comer espaguetis", "pescar", "nadar",
    "esquiar", "montar en bicicleta", "tocar la guitarra",
    "tocar el piano", "jugar al fútbol", "jugar al tenis",
    "levantar pesas", "bailar flamenco", "hacer yoga", "dormir",
    "roncar", "estornudar", "bostezar", "reírse a carcajadas",
    "llorar", "tener frío", "tener mucho calor", "estar mareado",
    "caminar sobre hielo", "pisar un charco", "cargar una maleta pesada",
    "abrir un paraguas con viento", "comer un limón", "oler algo asqueroso",
    "bombero", "cocinero", "médico", "peluquero", "fotógrafo",
    "director de orquesta", "payaso", "pirata", "robot", "zombi",
    "fantasma", "mono", "canguro", "pingüino", "gallina", "serpiente",
    "elefante", "cangrejo", "rana", "caballo", "mariposa", "araña",
    "superhéroe", "astronauta en la luna", "bebé gateando",
    "abuelo con bastón", "modelo en una pasarela", "ladrón sigiloso",
    "hacer una tarta", "pintar una pared", "regar las plantas",
    "pasear un perro", "volar una cometa", "jugar a los bolos",
    "saltar a la comba", "hacer malabares", "tirar una caña de pescar"
  ];
  var SONIDO_RIMA = [
    "gato", "perro", "vaca", "cerdo", "gallina", "pato", "león",
    "elefante", "mono", "rana", "búho", "abeja", "caballo", "oveja",
    "serpiente", "pájaro carpintero", "despertador", "timbre",
    "teléfono", "ambulancia", "coche de policía", "tren", "avión",
    "moto", "campana", "tambor", "trompeta", "guitarra", "piano",
    "taladro", "aspiradora", "secador de pelo", "microondas",
    "palomitas explotando", "lluvia", "trueno", "fuegos artificiales",
    "bebé llorando", "ronquido", "estornudo", "bostezo", "silbato",
    "bocina", "grifo goteando", "puerta que chirría", "hervidor de agua",
    "corazón", "canción", "ratón", "balón", "camión", "estrella",
    "botella", "silla", "tortilla", "zapato", "plato", "queso",
    "beso", "casa", "taza", "mesa", "fresa", "sol", "flor",
    "mar", "luna", "cuna", "zapato de tacón", "melón", "limón"
  ];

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

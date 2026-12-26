"use strict";
/* Pio Island · datos: aspecto, catalogo de tienda, temporada y ranuras
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Aspecto ---------- */
var COLORS = [
  { id: "amarillo", body: "#ffd93b", wing: "#f5b921", belly: "#fff3b0" },
  { id: "crema",    body: "#fff1c9", wing: "#f2d492", belly: "#fffaf0" },
  { id: "naranja",  body: "#ffb347", wing: "#f28c28", belly: "#ffe3ba" },
  { id: "rosa",     body: "#ffb7d5", wing: "#f78fb8", belly: "#ffe6f2" },
  { id: "menta",    body: "#a8e6b0", wing: "#6fce7e", belly: "#e4f9e6" },
  { id: "celeste",  body: "#a5dcf9", wing: "#62b6e8", belly: "#e3f5ff" },
  /* Colores especiales de la tienda (no salen gratis en la entrada) */
  { id: "lila",     body: "#c9a7eb", wing: "#9b72cf", belly: "#f0e6ff", shop: true },
  { id: "dorado",   body: "#f7b731", wing: "#d98e04", belly: "#ffe9a8", shop: true },
  { id: "turquesa", body: "#4fd8c8", wing: "#1f9aaa", belly: "#d9fbf4", shop: true },
  { id: "coral",    body: "#ff9e7d", wing: "#f27059", belly: "#ffe8dc", shop: true },
  { id: "esmeralda", body: "#3ecf8e", wing: "#1f9d63", belly: "#dcf7e8", shop: true },
  { id: "frambuesa", body: "#f06292", wing: "#c2185b", belly: "#fde3ee", shop: true },
  { id: "medianoche", body: "#4a5aa8", wing: "#2e3a75", belly: "#c9d4f5", shop: true },
  { id: "perla",    body: "#f2ece4", wing: "#cfc4b4", belly: "#ffffff", shop: true }
];
function colorOf(id) { for (var i = 0; i < COLORS.length; i++) if (COLORS[i].id === id) return COLORS[i]; return COLORS[0]; }

/* ---------- Catálogo de la tienda ---------- */
/* La gorra, el lazo, la bufanda y las gafas de sol ya no son
   gratis al crear tu pollito (v3.2.0): solo se consiguen
   comprando en la tienda, siempre están en stock («basic») y
   son lo más barato de su tipo. Quien ya tenía partida los
   conserva (ver la migración al cargar «owned»). La moneda
   oficial es el maíz 🌽 y solo se gana jugando (pesca, carrera
   y misión del día). */
var SHOP_ITEMS = [
  { id: "bow",        kind: "acc",   value: "bow",        price: 15, basic: true, name: "Lazo",          blurb: "Rosa y bien puesto, para empezar tu colección" },
  { id: "cap",        kind: "acc",   value: "cap",        price: 20, basic: true, name: "Gorra",         blurb: "La clásica azul, para empezar tu colección" },
  { id: "glasses",    kind: "acc",   value: "glasses",    price: 25, basic: true, name: "Gafas de sol",  blurb: "Las de siempre, con mucho estilo" },
  { id: "scarf",      kind: "acc",   value: "scarf",      price: 30, basic: true, name: "Bufanda",       blurb: "La calentita de siempre, a rayas de colores" },
  { id: "straw",      kind: "acc",   value: "straw",      price: 35,  name: "Sombrero de paja",   blurb: "Para pasear al sol sin despeinarse más" },
  { id: "starshades", kind: "acc",   value: "starshades", price: 55,  name: "Gafas de estrella",  blurb: "Brilla como una estrella de la plaza" },
  { id: "rainbow",    kind: "acc",   value: "rainbow",    price: 80, name: "Bufanda arcoíris",   blurb: "Todos los colores a la vez" },
  { id: "backpack",   kind: "acc",   value: "backpack",   price: 105, name: "Mochila aventurera", blurb: "Para guardar tus maíces y tus tesoros" },
  { id: "party",      kind: "acc",   value: "party",      price: 125, name: "Gorro de fiesta",    blurb: "¡Que empiece la fiesta!" },
  { id: "boina",      kind: "acc",   value: "boina",      price: 85,  name: "Boina de artista",   blurb: "Morada y ladeada, para pintar en la Biblioteca" },
  { id: "gorro-pompon", kind: "acc", value: "gorro-pompon", price: 95, name: "Gorro pompón",      blurb: "Azul con pompón blanco, calentito todo el año" },
  { id: "gafas-redondas", kind: "acc", value: "gafas-redondas", price: 65, name: "Gafas redondas", blurb: "Redonditas y de intelectual del gallinero" },
  { id: "monoculo",   kind: "acc",   value: "monoculo",   price: 110, name: "Monóculo dorado",    blurb: "Un solo ojo, pero con muchísima clase" },
  { id: "gafas-nieve", kind: "acc",  value: "gafas-nieve", price: 95, name: "Gafas de nieve",     blurb: "Para bajar la montaña sin que te dé el viento" },
  { id: "pajarita-azul", kind: "acc", value: "pajarita-azul", price: 75, name: "Pajarita azul",    blurb: "Azul cielo, bien puesta y sin temporada" },
  { id: "bufanda-rayas", kind: "acc", value: "bufanda-rayas", price: 70, name: "Bufanda de rayas", blurb: "Azul y blanca, como el mar de Santander" },
  /* Ropa para el cuerpo 👕 (ranura nueva «body») */
  { id: "camiseta-rayas", kind: "acc", value: "camiseta-rayas", price: 65,  name: "Camiseta de rayas",   blurb: "Verde y blanca, fresquita para pasear" },
  { id: "jersey-lana",    kind: "acc", value: "jersey-lana",    price: 95,  name: "Jersey de lana",      blurb: "Rojo y calentito, tejido por la abuela pollita" },
  { id: "sudadera",       kind: "acc", value: "sudadera",       price: 125, name: "Sudadera con capucha", blurb: "Morada, con bolsillo para guardar maíces" },
  { id: "vestido-fiesta", kind: "acc", value: "vestido-fiesta", price: 155, name: "Vestido de fiesta",   blurb: "Rosa con lazo, listo para la Discoteca" },
  { id: "chaqueta-vaquera", kind: "acc", value: "chaqueta-vaquera", price: 175, name: "Chaqueta vaquera", blurb: "Azul tejano con pespuntes de verdad" },
  { id: "traje-elegante", kind: "acc", value: "traje-elegante", price: 230, name: "Traje elegante",      blurb: "Con pajarita roja: el más guapo de la isla" },
  { id: "vestido-azul",   kind: "acc", value: "vestido-azul",   price: 175, name: "Vestido azul",        blurb: "Azul cielo con cinturón dorado, para bailar" },
  { id: "traje-noche",    kind: "acc", value: "traje-noche",    price: 245, name: "Traje de noche",      blurb: "Azul oscuro y elegante, de gala en la isla" },
  /* Para el cuello 📿: cadenas, collares y auriculares */
  { id: "cadena-dorada",  kind: "acc", value: "cadena-dorada",  price: 95,  name: "Cadena dorada",       blurb: "Brilla con un colgante de estrella" },
  { id: "collar-perlas",  kind: "acc", value: "collar-perlas",  price: 115, name: "Collar de perlas",    blurb: "Perlas blanquitas, muy de gala" },
  { id: "collar-corazon", kind: "acc", value: "collar-corazon", price: 125, name: "Collar corazón",      blurb: "Un corazón rosa colgando del cuello" },
  { id: "auriculares",    kind: "acc", value: "auriculares",    price: 145, name: "Auriculares",         blurb: "Rojos y en la cabeza, listos para la Discoteca" },
  /* Para las manos 🖐️ (ranura nueva «hands»): cosas graciosas
     para llevar en la aleta, combinables con todo lo demás */
  { id: "helado-maiz",    kind: "acc", value: "helado-maiz",    price: 60,  name: "Helado de maíz",    blurb: "De maíz dulce, con su cucurucho. ¡No se derrite ni en la nieve!" },
  { id: "globo-rojo",     kind: "acc", value: "globo-rojo",     price: 70,  name: "Globo rojo",        blurb: "Flota a tu lado y se balancea cuando caminas" },
  { id: "libro-cuentos",  kind: "acc", value: "libro-cuentos",  price: 85,  name: "Libro de cuentos",  blurb: "Para leer en la Biblioteca… o donde te pille" },
  { id: "espada-pirata",  kind: "acc", value: "espada-pirata",  price: 95,  name: "Espada pirata",     blurb: "De juguete, para conquistar la isla a base de cosquillas" },
  { id: "cazamariposas",  kind: "acc", value: "cazamariposas",  price: 105, name: "Cazamariposas",     blurb: "En invierno caza copos de nieve, que también vale" },
  { id: "escudo-pollito", kind: "acc", value: "escudo-pollito", price: 120, name: "Escudo de pollito", blurb: "Con tu cara pintada: imposible no tomarte en serio" },
  { id: "varita-magica",  kind: "acc", value: "varita-magica",  price: 140, name: "Varita mágica",     blurb: "Abracadabra… ¡maíz! (casi siempre funciona)" },
  /* Más objetos de espalda 🎒 */
  { id: "mochila-maiz",   kind: "acc", value: "mochila-maiz",   price: 120, name: "Mochila de maíz",     blurb: "Amarilla como un maíz recién cogido de la Granja" },
  { id: "mochila-cohete", kind: "acc", value: "mochila-cohete", price: 165, name: "Mochila cohete",      blurb: "Para despegar… de mentira, que no vuela" },
  { id: "alas-mariposa",  kind: "acc", value: "alas-mariposa",  price: 190, name: "Alas de mariposa",    blurb: "Moradas y rosas, con lunares" },
  { id: "capa-heroe",     kind: "acc", value: "capa-heroe",     price: 210, name: "Capa de héroe",       blurb: "Roja con estrella dorada: a rescatar maíces" },
  { id: "alas-angel",     kind: "acc", value: "alas-angel",     price: 260, name: "Alas de ángel",       blurb: "Blancas y suaves como la nieve recién caída" },
  /* Para los pies 👟 (ranura nueva «feet», v2.24.0): zapatos
     combinables con todo, visibles de frente, de espaldas,
     caminando y sentado */
  { id: "zapatillas-rojas",   kind: "acc", value: "zapatillas-rojas",   price: 65,  name: "Zapatillas rojas",   blurb: "Rojas con cordones blancos: listas para correr por la Plaza" },
  { id: "botas-nieve",        kind: "acc", value: "botas-nieve",        price: 95,  name: "Botas de nieve",     blurb: "Azules con pelito blanco, calentitas para la Montaña" },
  { id: "botas-maiz",         kind: "acc", value: "botas-maiz",         price: 110, name: "Botas de maíz",      blurb: "Amarillas con hojas verdes, cosecha de la Granja" },
  { id: "zapatos-fiesta",     kind: "acc", value: "zapatos-fiesta",     price: 120, name: "Zapatos de fiesta",  blurb: "Rosas con lazo y hebilla dorada, para la Discoteca" },
  { id: "botas-pirata",       kind: "acc", value: "botas-pirata",       price: 140, name: "Botas pirata",       blurb: "Marrones con vuelta y hebilla: a por el tesoro" },
  { id: "patines-ruedas",     kind: "acc", value: "patines-ruedas",     price: 150, name: "Patines de ruedas",  blurb: "Turquesa con ruedas rosas. ¡A rodar por la isla!" },
  /* Agencia Pío (v2.26.0): no se venden en ninguna tienda;
     solo los ganan los agentes en la base secreta */
  { id: "gafas-agente", kind: "acc", value: "gafas-agente", price: 0, agent: true, name: "Gafas de agente", blurb: "Solo para agentes de la Agencia Pío" },
  { id: "placa-agente", kind: "acc", value: "placa-agente", price: 0, agent: true, name: "Placa de agente", blurb: "Tu placa dorada de la Agencia Pío" },
  { id: "gorra-agente", kind: "acc", value: "gorra-agente", price: 0, agent: true, name: "Gorra de agente", blurb: "Premio de la primera misión secreta" },
  { id: "chaqueta-agente", kind: "acc", value: "chaqueta-agente", price: 0, agent: true, name: "Chaqueta de agente", blurb: "Premio de la segunda misión secreta" },
  { id: "mochila-agente", kind: "acc", value: "mochila-agente", price: 0, agent: true, name: "Mochila de agente", blurb: "Premio de la tercera misión secreta" },
  { id: "zapatillas-doradas", kind: "acc", value: "zapatillas-doradas", price: 190, name: "Zapatillas doradas", blurb: "Doradas con estrella: brillan a cada paso" },
  { id: "lila",       kind: "color", value: "lila",       price: 140, name: "Plumas lila",        blurb: "Un color de ensueño" },
  { id: "dorado",     kind: "color", value: "dorado",     price: 240, name: "Plumas doradas",     blurb: "Brillan como el sol de mediodía" },
  { id: "turquesa",   kind: "color", value: "turquesa",   price: 150, name: "Plumas turquesa",    blurb: "Como el agua clarita del estanque" },
  { id: "coral",      kind: "color", value: "coral",      price: 150, name: "Plumas coral",       blurb: "Calentitas como un atardecer" },
  { id: "esmeralda",  kind: "color", value: "esmeralda",  price: 170, name: "Plumas esmeralda",   blurb: "Verdes como los pinos del Bosque" },
  { id: "frambuesa",  kind: "color", value: "frambuesa",  price: 170, name: "Plumas frambuesa",   blurb: "Dulces y atrevidas" },
  { id: "medianoche", kind: "color", value: "medianoche", price: 190, name: "Plumas medianoche",  blurb: "Azules como el cielo de la aurora" },
  { id: "perla",      kind: "color", value: "perla",      price: 210, name: "Plumas perla",       blurb: "Suaves y brillantes, de gala" },
  { id: "crown",      kind: "acc",   value: "crown",      price: 340, name: "Corona real",        blurb: "La realeza del gallinero" }
];
/* ---------- Catálogo mensual 📅 ----------
   Cada mes rota la temporada: seis accesorios en la tienda
   (cabeza, ojos, cuello y, desde la v2.16.0, también cuerpo,
   manos y espalda) y tres muebles en el catálogo del nido,
   solo a la venta ese mes. Lo
   comprado es tuyo para siempre y se sigue pudiendo poner y
   colocar los demás meses. Los accesorios de temporada se dibujan
   con formas genéricas (gorro, flor, hoja…) en sus colores. */
var MONTH_NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
var SEASONAL = [
  { theme: "Hielo y auroras", emoji: "❄️",
    acc: { id: "gorro-hielo", slot: "head", shape: "beanie", icon: "cap", price: 110,
      name: "Gorro de hielo", blurb: "Azul hielo con pompón de nieve", c1: "#5db2f0", c2: "#ffffff" },
    furn: { id: "alfombra-aurora", base: "alfombra", price: 130, tint: "hue-rotate(150deg)",
      name: "Alfombra aurora", blurb: "Verde y azul como el cielo de noche" } },
  { theme: "Corazones", emoji: "💗",
    acc: { id: "corazon-pelo", slot: "head", shape: "heartpin", icon: "heart", price: 110,
      name: "Corazón en el pelo", blurb: "Para pollitos enamorados del invierno", c1: "#ff5d8f", c2: "#e6396b" },
    furn: { id: "puff-corazon", base: "puff", price: 145, tint: "hue-rotate(55deg) saturate(1.3)",
      name: "Puff corazón", blurb: "Rosa y mullido para dos" } },
  { theme: "Primavera", emoji: "🌸",
    acc: { id: "flor-primavera", slot: "head", shape: "flower", icon: "bow", price: 105,
      name: "Flor de primavera", blurb: "La primera flor de la isla", c1: "#ff8fab", c2: "#ffd93b" },
    furn: { id: "planta-flor", base: "planta", price: 105, tint: "hue-rotate(45deg) saturate(1.25)",
      name: "Planta en flor", blurb: "Flores rosas en tu nido" } },
  { theme: "Lluvia y charcos", emoji: "🌧️",
    acc: { id: "paraguas", slot: "head", shape: "umbrella", icon: "rainbow", price: 130,
      name: "Paraguas arcoíris", blurb: "Que llueva, que llueva…", c1: "#e63946", c2: "#ffd93b" },
    furn: { id: "lampara-charco", base: "lampara", price: 130, tint: "hue-rotate(175deg)",
      name: "Lámpara charco", blurb: "Azul como un charco con sol" } },
  { theme: "Flores de mayo", emoji: "🌼",
    acc: { id: "corona-flores", slot: "head", shape: "flowercrown", icon: "bow", price: 130,
      name: "Corona de flores", blurb: "Realeza del prado nevado", c1: "#ff8fab", c2: "#ffd93b" },
    furn: { id: "alfombra-prado", base: "alfombra", price: 130, tint: "hue-rotate(95deg)",
      name: "Alfombra prado", blurb: "Verde hierba para las patitas" } },
  { theme: "Verano", emoji: "☀️",
    acc: { id: "gafas-corazon", slot: "eyes", shape: "heartshades", icon: "heart", price: 130,
      name: "Gafas de corazón", blurb: "Sol, nieve y mucho estilo", c1: "#ff5d8f", c2: "#e6396b" },
    furn: { id: "poster-playa", base: "poster", price: 125, tint: "hue-rotate(35deg) saturate(1.2)",
      name: "Cuadro de playa", blurb: "El estanque en verano, en tu pared" } },
  { theme: "Fuegos artificiales", emoji: "🎆",
    acc: { id: "gorro-estrella", slot: "head", shape: "starhat", icon: "star", price: 130,
      name: "Gorro de estrella", blurb: "Brilla como los fuegos de las 21:00", c1: "#3a4a8a", c2: "#ffd93b" },
    furn: { id: "lampara-fuegos", base: "lampara", price: 145, tint: "hue-rotate(255deg)",
      name: "Lámpara fuegos", blurb: "Morada y festiva" } },
  { theme: "Estrellas", emoji: "🌌",
    acc: { id: "diadema-estrella", slot: "head", shape: "starband", icon: "star", price: 125,
      name: "Diadema de estrella", blurb: "Una estrella para tu mechón", c1: "#ffd93b", c2: "#9b72cf" },
    furn: { id: "puff-galaxia", base: "puff", price: 145, tint: "hue-rotate(45deg)",
      name: "Puff galaxia", blurb: "Azul noche para soñar" } },
  { theme: "Otoño", emoji: "🍂",
    acc: { id: "hoja-otono", slot: "head", shape: "leaf", icon: "tree", price: 105,
      name: "Hoja de otoño", blurb: "Naranja como las tardes de septiembre", c1: "#f28c28", c2: "#c96a12" },
    furn: { id: "alfombra-hojas", base: "alfombra", price: 130, tint: "hue-rotate(38deg)",
      name: "Alfombra de hojas", blurb: "Crujiente y calentita" } },
  { theme: "Calabazas", emoji: "🎃",
    acc: { id: "gorro-calabaza", slot: "head", shape: "pumpkin", icon: "confetti", price: 130,
      name: "Gorro calabaza", blurb: "¡Truco o maíz!", c1: "#f28c28", c2: "#2e8b57" },
    furn: { id: "lampara-calabaza", base: "lampara", price: 145, tint: "hue-rotate(32deg) saturate(1.3)",
      name: "Lámpara calabaza", blurb: "Luz naranja de octubre" } },
  { theme: "Acogedor", emoji: "🧣",
    acc: { id: "bufanda-calida", slot: "neck", shape: "scarf2", icon: "scarf", price: 125,
      name: "Bufanda cálida", blurb: "A rayas, como el chocolate caliente", c1: "#c96f4a", c2: "#ffd93b" },
    furn: { id: "sofa-acogedor", base: "sofa", price: 195, tint: "hue-rotate(120deg) saturate(1.1)",
      name: "Sofá acogedor", blurb: "Para mantita, libro y mascota" } },
  { theme: "Navidad", emoji: "🎄",
    acc: { id: "gorro-noel", slot: "head", shape: "santa", icon: "cap", price: 130,
      name: "Gorro de Papá Noel", blurb: "Ho, ho, ho… ¡y a repartir maíces!", c1: "#e63946", c2: "#ffffff" },
    furn: { id: "alfombra-navidad", base: "alfombra", price: 145, tint: "hue-rotate(128deg)",
      name: "Alfombra de Navidad", blurb: "Verde pino con estrella dorada" } }
];
/* Dos objetos más por catálogo de temporada (v2.3.0): cada mes
   trae tres accesorios y tres muebles, y la página de temporada
   de cada revista queda completa. Mismas reglas: solo se venden
   en su mes y lo comprado es tuyo para siempre. */
var SEASONAL_EXTRA = [
  { accs: [
      { id: "bufanda-aurora", slot: "neck", shape: "scarf2", icon: "scarf", price: 125,
        name: "Bufanda aurora", blurb: "Verde y azul como el cielo de noche", c1: "#2e8b57", c2: "#5db2f0" },
      { id: "gafas-hielo", slot: "eyes", shape: "heartshades", icon: "glasses", price: 130,
        name: "Gafas de copo", blurb: "Copos azules para días de nieve", c1: "#5db2f0", c2: "#155aab" } ],
    furns: [
      { id: "lampara-aurora", base: "lampara", price: 130, tint: "hue-rotate(150deg)", u: 0.88, v: 0.6,
        name: "Lámpara aurora", blurb: "Luz verde de noche boreal" },
      { id: "puff-nieve", base: "puff", price: 125, tint: "hue-rotate(170deg) saturate(.7)", u: 0.68, v: 0.74,
        name: "Puff de nieve", blurb: "Blanco y mullido como una bola de nieve" } ] },
  { accs: [
      { id: "bufanda-enamorada", slot: "neck", shape: "scarf2", icon: "scarf", price: 125,
        name: "Bufanda enamorada", blurb: "Rosa y roja, bien calentita", c1: "#ff5d8f", c2: "#e63946" },
      { id: "flor-corazon", slot: "head", shape: "flower", icon: "heart", price: 110,
        name: "Flor corazón", blurb: "Una flor rosa para tu mechón", c1: "#e6396b", c2: "#ffd9e4" } ],
    furns: [
      { id: "alfombra-corazones", base: "alfombra", price: 130, tint: "hue-rotate(55deg) saturate(1.3)", u: 0.5, v: 0.8,
        name: "Alfombra corazones", blurb: "Rosa para las patitas enamoradas" },
      { id: "poster-corazon", base: "poster", price: 125, tint: "hue-rotate(55deg) saturate(1.25)", u: 0.72, v: 0.42,
        name: "Cuadro corazón", blurb: "El estanque en rosa, en tu pared" } ] },
  { accs: [
      { id: "bufanda-primavera", slot: "neck", shape: "scarf2", icon: "scarf", price: 110,
        name: "Bufanda primavera", blurb: "Rosa y verde brote", c1: "#ff8fab", c2: "#7ed957" },
      { id: "diadema-brote", slot: "head", shape: "starband", icon: "bow", price: 110,
        name: "Diadema brote", blurb: "Un brote verde en la cabeza", c1: "#7ed957", c2: "#ff8fab" } ],
    furns: [
      { id: "alfombra-flores", base: "alfombra", price: 125, tint: "hue-rotate(45deg) saturate(1.25)", u: 0.5, v: 0.8,
        name: "Alfombra de flores", blurb: "Primavera bajo las patitas" },
      { id: "puff-primavera", base: "puff", price: 125, tint: "hue-rotate(45deg)", u: 0.68, v: 0.74,
        name: "Puff primavera", blurb: "Rosa como los primeros brotes" } ] },
  { accs: [
      { id: "bufanda-charco", slot: "neck", shape: "scarf2", icon: "scarf", price: 125,
        name: "Bufanda charco", blurb: "Azul lluvia con rayas de sol", c1: "#2b84d8", c2: "#ffd93b" },
      { id: "gorro-lluvia", slot: "head", shape: "beanie", icon: "cap", price: 110,
        name: "Gorro de lluvia", blurb: "Amarillo para saltar charcos", c1: "#ffd93b", c2: "#2b84d8" } ],
    furns: [
      { id: "alfombra-charco", base: "alfombra", price: 125, tint: "hue-rotate(175deg)", u: 0.5, v: 0.8,
        name: "Alfombra charco", blurb: "Azul como un charco con sol" },
      { id: "cuenco-lluvia", base: "cuenco", price: 100, tint: "hue-rotate(175deg)", u: 0.74, v: 0.88,
        name: "Cuenco lluvia", blurb: "Azul para tu mascota" } ] },
  { accs: [
      { id: "bufanda-prado", slot: "neck", shape: "scarf2", icon: "scarf", price: 125,
        name: "Bufanda prado", blurb: "Verde hierba y amarillo flor", c1: "#4caf2e", c2: "#ffd93b" },
      { id: "flor-amarilla", slot: "head", shape: "flower", icon: "bow", price: 105,
        name: "Flor amarilla", blurb: "La flor más alegre de mayo", c1: "#ffd93b", c2: "#f28c28" } ],
    furns: [
      { id: "planta-mayo", base: "planta", price: 105, tint: "hue-rotate(95deg)", u: 0.12, v: 0.56,
        name: "Planta de mayo", blurb: "Verde prado en tu nido" },
      { id: "mesa-prado", base: "mesa", price: 130, tint: "hue-rotate(95deg)", u: 0.36, v: 0.68,
        name: "Mesa prado", blurb: "Para merendar entre flores" } ] },
  { accs: [
      { id: "bufanda-sol", slot: "neck", shape: "scarf2", icon: "scarf", price: 125,
        name: "Bufanda de sol", blurb: "Amarilla y naranja de verano", c1: "#ffd93b", c2: "#f28c28" },
      { id: "diadema-sol", slot: "head", shape: "starband", icon: "star", price: 125,
        name: "Diadema de sol", blurb: "Un sol pequeñito para tu mechón", c1: "#ffd93b", c2: "#f28c28" } ],
    furns: [
      { id: "alfombra-sol", base: "alfombra", price: 130, tint: "hue-rotate(35deg) saturate(1.2)", u: 0.5, v: 0.8,
        name: "Alfombra de sol", blurb: "Calentita como la arena" },
      { id: "puff-playa", base: "puff", price: 130, tint: "hue-rotate(35deg)", u: 0.68, v: 0.74,
        name: "Puff playa", blurb: "Para tumbarse al sol de mentira" } ] },
  { accs: [
      { id: "bufanda-fuegos", slot: "neck", shape: "scarf2", icon: "scarf", price: 130,
        name: "Bufanda fuegos", blurb: "Morada y dorada de fiesta", c1: "#9b72cf", c2: "#ffd93b" },
      { id: "diadema-fuegos", slot: "head", shape: "starband", icon: "fireworks", price: 130,
        name: "Diadema fuegos", blurb: "Brilla como los de las 21:00", c1: "#ff5d8f", c2: "#3a4a8a" } ],
    furns: [
      { id: "alfombra-fuegos", base: "alfombra", price: 145, tint: "hue-rotate(255deg)", u: 0.5, v: 0.8,
        name: "Alfombra fuegos", blurb: "Morada y festiva" },
      { id: "poster-fuegos", base: "poster", price: 130, tint: "hue-rotate(255deg)", u: 0.72, v: 0.42,
        name: "Cuadro fuegos", blurb: "Fuegos artificiales en tu pared" } ] },
  { accs: [
      { id: "bufanda-galaxia", slot: "neck", shape: "scarf2", icon: "scarf", price: 130,
        name: "Bufanda galaxia", blurb: "Azul noche con rayas de estrella", c1: "#3a4a8a", c2: "#ffd93b" },
      { id: "gorro-galaxia", slot: "head", shape: "starhat", icon: "star", price: 130,
        name: "Gorro galaxia", blurb: "Morado con estrella dorada", c1: "#6d4fa1", c2: "#ffd93b" } ],
    furns: [
      { id: "alfombra-galaxia", base: "alfombra", price: 145, tint: "hue-rotate(45deg)", u: 0.5, v: 0.8,
        name: "Alfombra galaxia", blurb: "Azul noche para soñar" },
      { id: "lampara-estrella", base: "lampara", price: 130, tint: "hue-rotate(45deg)", u: 0.88, v: 0.6,
        name: "Lámpara estrella", blurb: "Luz suave de agosto" } ] },
  { accs: [
      { id: "bufanda-otono", slot: "neck", shape: "scarf2", icon: "scarf", price: 125,
        name: "Bufanda otoño", blurb: "Naranja y marrón de hojas", c1: "#f28c28", c2: "#8a5a2b" },
      { id: "flor-otono", slot: "head", shape: "flower", icon: "tree", price: 105,
        name: "Flor de otoño", blurb: "Naranja como las tardes de septiembre", c1: "#f28c28", c2: "#ffd93b" } ],
    furns: [
      { id: "puff-hojas", base: "puff", price: 125, tint: "hue-rotate(38deg)", u: 0.68, v: 0.74,
        name: "Puff de hojas", blurb: "Crujiente y mullido" },
      { id: "planta-otono", base: "planta", price: 105, tint: "hue-rotate(38deg) saturate(1.2)", u: 0.12, v: 0.56,
        name: "Planta de otoño", blurb: "Hojas naranjas en tu nido" } ] },
  { accs: [
      { id: "bufanda-calabaza", slot: "neck", shape: "scarf2", icon: "scarf", price: 125,
        name: "Bufanda calabaza", blurb: "Naranja y verde de octubre", c1: "#f28c28", c2: "#2e8b57" },
      { id: "diadema-calabaza", slot: "head", shape: "starband", icon: "confetti", price: 125,
        name: "Diadema calabaza", blurb: "Una calabacita de Halloween en tu mechón", c1: "#f28c28", c2: "#3a2a4a" } ],
    furns: [
      { id: "alfombra-calabaza", base: "alfombra", price: 130, tint: "hue-rotate(32deg) saturate(1.3)", u: 0.5, v: 0.8,
        name: "Alfombra calabaza", blurb: "Naranja de octubre" },
      { id: "poster-calabaza", base: "poster", price: 125, tint: "hue-rotate(32deg) saturate(1.3)", u: 0.72, v: 0.42,
        name: "Cuadro calabaza", blurb: "¡Truco o maíz, en tu pared!" } ] },
  { accs: [
      { id: "gorro-acogedor", slot: "head", shape: "beanie", icon: "cap", price: 125,
        name: "Gorro acogedor", blurb: "Marrón chocolate con pompón crema", c1: "#c96f4a", c2: "#fff1c9" },
      { id: "gafas-chocolate", slot: "eyes", shape: "heartshades", icon: "coffee", price: 130,
        name: "Gafas de taza", blurb: "Tazas de chocolate para ver el mundo calentito", c1: "#8a5a2b", c2: "#5d3c17" } ],
    furns: [
      { id: "alfombra-acogedora", base: "alfombra", price: 130, tint: "hue-rotate(120deg) saturate(1.1)", u: 0.5, v: 0.8,
        name: "Alfombra acogedora", blurb: "Para mantita y libro" },
      { id: "chimenea-acogedora", base: "chimenea", price: 240, tint: "hue-rotate(120deg)", u: 0.16, v: 0.5,
        name: "Chimenea acogedora", blurb: "Fuego vivo de noviembre" } ] },
  { accs: [
      { id: "bufanda-navidad", slot: "neck", shape: "scarf2", icon: "scarf", price: 130,
        name: "Bufanda Navidad", blurb: "Roja y verde pino", c1: "#e63946", c2: "#2e8b57" },
      { id: "diadema-navidad", slot: "head", shape: "starband", icon: "star", price: 130,
        name: "Diadema del árbol", blurb: "Un arbolito de Navidad en tu cabeza", c1: "#ffd93b", c2: "#2e8b57" },
      /* Navidad 2026: diademas, vestidos, traje y pajaritas */
      { id: "diadema-reno", slot: "head", shape: "reindeer", icon: "antlers", price: 140,
        name: "Diadema de reno", blurb: "Cuernos, orejitas y nariz roja de reno", c1: "#b07a42", c2: "#e63946" },
      { id: "diadema-muerdago", slot: "head", shape: "mistletoe", icon: "mistletoe", price: 135,
        name: "Diadema de muérdago", blurb: "Hojitas verdes, bayas blancas y lazo rojo", c1: "#2e8b57", c2: "#e63946" },
      { id: "vestido-navidad-rojo", slot: "body", shape: "xmasdress", icon: "dress", price: 240,
        name: "Vestido de Navidad rojo", blurb: "Rojo con borde de nieve y cinturón dorado", c1: "#d7263d", c2: "#ffd93b" },
      { id: "vestido-navidad-verde", slot: "body", shape: "xmasdress", icon: "dress", price: 240,
        name: "Vestido de Navidad verde", blurb: "Verde pino con borde de nieve y lazo dorado", c1: "#1f7a4d", c2: "#ffd93b" },
      { id: "traje-navidad", slot: "body", shape: "xmassuit", icon: "suit", price: 280,
        name: "Traje de Navidad", blurb: "Verde oscuro, camisa blanca y pajarita roja", c1: "#14532d", c2: "#e63946" },
      { id: "pajarita-roja", slot: "neck", shape: "bowtie", icon: "bowtie", price: 110,
        name: "Pajarita roja", blurb: "La clásica de Navidad, bien puesta", c1: "#e63946", c2: "#a31f30" },
      { id: "pajarita-dorada", slot: "neck", shape: "bowtie", icon: "bowtie", price: 125,
        name: "Pajarita dorada", blurb: "Dorada y brillante, para la cena de gala", c1: "#f5b921", c2: "#b97a08" } ],
    furns: [
      { id: "puff-navidad", base: "puff", price: 145, tint: "hue-rotate(128deg)", u: 0.68, v: 0.74,
        name: "Puff Navidad", blurb: "Verde pino y mullido" },
      { id: "poster-navidad", base: "poster", price: 130, tint: "hue-rotate(128deg)", u: 0.72, v: 0.42,
        name: "Cuadro Navidad", blurb: "El estanque nevado de diciembre" },
      /* Navidad en casa: muebles propios, no tintes */
      { id: "alfombra-roja-navidad", custom: "furnXmasRug", price: 165, u: 0.5, v: 0.8, flat: true,
        name: "Alfombra roja y dorada", blurb: "Roja con estrellas y ribete dorado" },
      { id: "arbol-navidad", custom: "furnXmasTree", price: 265, u: 0.84, v: 0.52,
        name: "Árbol de Navidad", blurb: "Con bolas, guirnaldas, estrella y regalos" },
      { id: "mesa-navidad", custom: "furnXmasTable", price: 325, u: 0.5, v: 0.7,
        name: "Mesa de Navidad para 6", blurb: "Decorada para seis, con velas y platos" },
      { id: "belen-navidad", custom: "furnBelen", price: 245, u: 0.16, v: 0.6,
        name: "Belén de Navidad", blurb: "Portal, estrella y figuritas en tu nido" },
      { id: "calcetin-navidad", custom: "furnStocking", price: 125, u: 0.72, v: 0.4, wall: true,
        name: "Calcetín de Navidad", blurb: "Para colgar en la pared y esperar regalos" } ] }
];
/* Tres objetos de temporada para las partes nuevas del pollito
   (v2.16.0): un jersey para el cuerpo, una estrella brillante
   para las manos y unas alas para la espalda, cada mes con su
   nombre y los colores del tema. Precios de temporada, algo
   por encima de los de cabeza por ser piezas grandes. */
/* Cada mes tiene su motivo propio y sus piezas son únicas de
   verdad (v2.19.0): no es la misma prenda con otro color, sino
   un abrigo de nieve, un vestido de corazones, un peto de
   brotes, un chubasquero, una camisa de margaritas… y en la
   espalda alas de hielo, de corazón, de pétalo, de murciélago,
   una capa de hojas, un flotador… */
var SEASONAL_MOTIFS = ["snow", "heart", "sprout", "drop", "daisy", "sun",
  "firework", "star", "leaf", "pumpkin", "mug", "tree"];
var SEASONAL_NEW_PARTS = [
  { body: "Abrigo aurora", hands: "Copo de hielo", back: "Alas de hielo" },
  { body: "Vestido de corazones", hands: "Corazón de cristal", back: "Alas de corazón" },
  { body: "Peto de brotes", hands: "Brote en maceta", back: "Alas de pétalo" },
  { body: "Chubasquero de charcos", hands: "Paraguas mini", back: "Capa de lluvia" },
  { body: "Camisa de margaritas", hands: "Ramo de margaritas", back: "Alas de margarita" },
  { body: "Camiseta de sol", hands: "Helado de verano", back: "Flotador de verano" },
  { body: "Chaleco de fuegos", hands: "Bengala de fiesta", back: "Capa de fuegos" },
  { body: "Pijama galaxia", hands: "Estrella fugaz", back: "Alas galaxia" },
  { body: "Poncho de hojas", hands: "Hoja dorada", back: "Capa de hojas" },
  { body: "Disfraz de calabaza", hands: "Calabaza linterna", back: "Alas de murciélago" },
  { body: "Jersey de chocolate", hands: "Taza de chocolate", back: "Manta acogedora" },
  { body: "Jersey del árbol", hands: "Bastón de caramelo", back: "Alas de Navidad" }
];
SEASONAL.forEach(function (def, m) {
  var names = SEASONAL_NEW_PARTS[m];
  var c1 = def.acc.c1, c2 = def.acc.c2;
  SEASONAL_EXTRA[m].accs.push(
    { id: "temporada-cuerpo-" + m, slot: "body", shape: "seasonbody",
      icon: "sweater", price: 165, name: names.body,
      blurb: "Pieza única de " + MONTH_NAMES[m] + ", para el cuerpo",
      c1: c1, c2: c2, motif: SEASONAL_MOTIFS[m] },
    { id: "temporada-manos-" + m, slot: "hands", shape: "seasonhand",
      icon: "wand", price: 145, name: names.hands,
      blurb: "Solo en " + MONTH_NAMES[m] + ", para llevar en la aleta",
      c1: c1, c2: c2, motif: SEASONAL_MOTIFS[m] },
    { id: "temporada-espalda-" + m, slot: "back", shape: "seasonback",
      icon: "wings", price: 215, name: names.back,
      blurb: "Pieza única de " + MONTH_NAMES[m] + ", para la espalda",
      c1: c1, c2: c2, motif: SEASONAL_MOTIFS[m] });
});
function seasonalAccs(def, m) {
  return [def.acc].concat((SEASONAL_EXTRA[m] || {}).accs || []);
}
function seasonalFurns(def, m) {
  return [def.furn].concat((SEASONAL_EXTRA[m] || {}).furns || []);
}
function currentSeason() {
  var m = new Date().getMonth();
  var def = SEASONAL[m];
  return { month: m, monthName: MONTH_NAMES[m], theme: def.theme, emoji: def.emoji, def: def };
}
var SEASONAL_ACC = {};
SEASONAL.forEach(function (def, m) {
  seasonalAccs(def, m).forEach(function (acc) {
    acc.month = m;
    if (!acc.motif) acc.motif = SEASONAL_MOTIFS[m];
    SEASONAL_ACC[acc.id] = acc;
  });
});

/* ---------- Recompensas exclusivas (v2.29.0) ----------
   Mi carrera (niveles) y los casos nuevos de la Agencia dan
   accesorios que no se venden en ninguna tienda. Se dibujan
   con las formas de temporada en colores propios, así se ven
   bien de frente, de espaldas y en miniatura. */
var CAREER_ITEM_DEFS = [
  { id: "gorro-explorador", slot: "head", shape: "beanie", icon: "cap", emoji: "🧢",
    name: "Gorro explorador", level: 2, blurb: "Recompensa de nivel 2 en Mi carrera",
    c1: "#2e9e5b", c2: "#ffd93b", motif: "sprout" },
  { id: "bufanda-estrella", slot: "neck", shape: "scarf2", icon: "scarf", emoji: "🧣",
    name: "Bufanda estrella", level: 4, blurb: "Recompensa de nivel 4 en Mi carrera",
    c1: "#3a4a8a", c2: "#ffd93b", motif: "star" },
  { id: "zapatillas-cometa", slot: "feet", shape: "shoes", icon: "shoe", emoji: "👟",
    name: "Zapatillas cometa", level: 6, blurb: "Recompensa de nivel 6 en Mi carrera",
    c1: "#5db2f0", c2: "#ffffff", motif: "star" },
  { id: "gafas-corazon-oro", slot: "eyes", shape: "heartshades", icon: "glasses", emoji: "💛",
    name: "Gafas corazón de oro", level: 8, blurb: "Recompensa de nivel 8 en Mi carrera",
    c1: "#f5b921", c2: "#d98e04", motif: "heart" },
  { id: "chaqueta-aventura", slot: "body", shape: "seasonbody", icon: "jacket", emoji: "🧥",
    name: "Chaqueta de aventura", level: 10, blurb: "Recompensa de nivel 10 en Mi carrera",
    c1: "#e07b39", c2: "#8a5a2b", motif: "leaf" },
  { id: "varita-estrella", slot: "hands", shape: "seasonhand", icon: "wand", emoji: "🪄",
    name: "Varita estrella", level: 12, blurb: "Recompensa de nivel 12 en Mi carrera",
    c1: "#ffd93b", c2: "#c2187a", motif: "star" },
  { id: "diadema-luna", slot: "head", shape: "starband", icon: "star", emoji: "🌙",
    name: "Diadema luna", level: 14, blurb: "Recompensa de nivel 14 en Mi carrera",
    c1: "#9b72cf", c2: "#ffe98a", motif: "star" },
  { id: "alas-arcoiris", slot: "back", shape: "seasonback", icon: "wings", emoji: "🌈",
    name: "Alas arcoíris", level: 16, blurb: "Recompensa de nivel 16 en Mi carrera",
    c1: "#ff8fab", c2: "#5db2f0", motif: "sun" },
  { id: "pajarita-gala", slot: "neck", shape: "bowtie", icon: "bow", emoji: "🎀",
    name: "Pajarita de gala", level: 18, blurb: "Recompensa de nivel 18 en Mi carrera",
    c1: "#c2187a", c2: "#ffd93b", motif: "heart" },
  { id: "botas-galaxia", slot: "feet", shape: "shoes", icon: "shoe", emoji: "🥾",
    name: "Botas galaxia", level: 20, blurb: "Recompensa de nivel 20 en Mi carrera",
    c1: "#3a4a8a", c2: "#9b72cf", motif: "star" },
  { id: "flor-arcoiris", slot: "head", shape: "flower", icon: "bow", emoji: "🌸",
    name: "Flor arcoíris", level: 22, blurb: "Recompensa de nivel 22 en Mi carrera",
    c1: "#ff8fab", c2: "#ffd93b", motif: "daisy" },
  { id: "traje-capitan", slot: "body", shape: "seasonbody", icon: "jacket", emoji: "⚓",
    name: "Traje de capitán", level: 26, blurb: "Recompensa de nivel 26 en Mi carrera",
    c1: "#155aab", c2: "#ffd93b", motif: "drop" },
  { id: "gafas-galaxia", slot: "eyes", shape: "heartshades", icon: "glasses", emoji: "🌌",
    name: "Gafas galaxia", level: 28, blurb: "Recompensa de nivel 28 en Mi carrera",
    c1: "#7b2d8b", c2: "#5db2f0", motif: "star" },
  { id: "cetro-sol", slot: "hands", shape: "seasonhand", icon: "wand", emoji: "☀️",
    name: "Cetro del sol", level: 30, blurb: "Recompensa de nivel 30 en Mi carrera",
    c1: "#ffd93b", c2: "#f28c28", motif: "sun" },
  { id: "capa-aurora", slot: "back", shape: "seasonback", icon: "wings", emoji: "🌌",
    name: "Capa aurora", level: 32, blurb: "Recompensa de nivel 32 en Mi carrera",
    c1: "#2e8b57", c2: "#5db2f0", motif: "snow" },
  { id: "sombrero-mago", slot: "head", shape: "starhat", icon: "hat", emoji: "🎩",
    name: "Sombrero de mago", level: 34, blurb: "Recompensa de nivel 34 en Mi carrera",
    c1: "#3a4a8a", c2: "#ffd93b", motif: "star" },
  { id: "bufanda-boreal", slot: "neck", shape: "scarf2", icon: "scarf", emoji: "🧣",
    name: "Bufanda boreal", level: 36, blurb: "Recompensa de nivel 36 en Mi carrera",
    c1: "#1f9aaa", c2: "#7ed957", motif: "snow" },
  { id: "patines-arcoiris", slot: "feet", shape: "shoes", icon: "shoe", emoji: "🛼",
    name: "Patines arcoíris", level: 38, blurb: "Recompensa de nivel 38 en Mi carrera",
    c1: "#ff5d8f", c2: "#5db2f0", motif: "sun" },
  { id: "armadura-estrella", slot: "body", shape: "seasonbody", icon: "jacket", emoji: "⭐",
    name: "Armadura estrella", level: 42, blurb: "Recompensa de nivel 42 en Mi carrera",
    c1: "#f5b921", c2: "#fff3b0", motif: "star" },
  { id: "corona-flores-oro", slot: "head", shape: "flowercrown", icon: "bow", emoji: "👑",
    name: "Corona de flores de oro", level: 44, blurb: "Recompensa de nivel 44 en Mi carrera",
    c1: "#ffd93b", c2: "#ff8fab", motif: "daisy" },
  { id: "alas-unicornio", slot: "back", shape: "seasonback", icon: "wings", emoji: "🦄",
    name: "Alas de unicornio", level: 46, blurb: "Recompensa de nivel 46 en Mi carrera",
    c1: "#ffc2d6", c2: "#bdeffd", motif: "heart" },
  { id: "diadema-unicornio", slot: "head", shape: "starband", icon: "star", emoji: "🦄",
    name: "Diadema unicornio", level: 48, blurb: "Recompensa de nivel 48 en Mi carrera",
    c1: "#ff8fab", c2: "#ffd93b", motif: "heart" }
];
var AGENT_NEW_ITEM_DEFS = [
  { id: "bufanda-agente", slot: "neck", shape: "scarf2", icon: "scarf", emoji: "🧣",
    name: "Bufanda de agente", blurb: "Premio de un caso de la Agencia Pío",
    c1: "#22303c", c2: "#ffd93b", motif: "star" },
  { id: "linterna-agente", slot: "hands", shape: "seasonhand", icon: "wand", emoji: "🔦",
    name: "Linterna de agente", blurb: "Premio de un caso de la Agencia Pío",
    c1: "#ffd93b", c2: "#22303c", motif: "star" },
  { id: "zapatillas-agente", slot: "feet", shape: "shoes", icon: "shoe", emoji: "👟",
    name: "Zapatillas de agente", blurb: "Premio de un caso de la Agencia Pío",
    c1: "#22303c", c2: "#ffd93b", motif: "star" },
  { id: "gafas-lupa-agente", slot: "eyes", shape: "heartshades", icon: "glasses", emoji: "🔍",
    name: "Gafas lupa de agente", blurb: "Premio de un caso de la Agencia Pío",
    c1: "#22303c", c2: "#ffd93b", motif: "star" },
  { id: "capa-agente", slot: "back", shape: "seasonback", icon: "wings", emoji: "🌙",
    name: "Capa de agente", blurb: "Premio de un caso de la Agencia Pío",
    c1: "#1d2b4a", c2: "#ffd93b", motif: "star" },
  { id: "corona-agente", slot: "head", shape: "flowercrown", icon: "bow", emoji: "👑",
    name: "Corona de agente legendario", blurb: "Premio de la prueba final de la Agencia Pío",
    c1: "#ffd93b", c2: "#7fd4f2", motif: "star" }
];
CAREER_ITEM_DEFS.concat(AGENT_NEW_ITEM_DEFS).forEach(function (acc) {
  SEASONAL_ACC[acc.id] = acc;
});
var SHOP_ITEMS_ALL = SHOP_ITEMS.slice();
CAREER_ITEM_DEFS.forEach(function (acc) {
  SHOP_ITEMS_ALL.push({ id: acc.id, kind: "acc", value: acc.id, price: 0,
    name: acc.name, blurb: acc.blurb, career: true,
    careerLevel: acc.level });
});
AGENT_NEW_ITEM_DEFS.forEach(function (acc) {
  SHOP_ITEMS_ALL.push({ id: acc.id, kind: "acc", value: acc.id, price: 0,
    name: acc.name, blurb: acc.blurb, agent: true });
});
SEASONAL.forEach(function (def, m) {
  seasonalAccs(def, m).forEach(function (acc) {
    SHOP_ITEMS_ALL.push({ id: acc.id, kind: "acc", value: acc.id, price: acc.price,
      name: acc.name, blurb: acc.blurb, seasonal: m });
  });
});
var ACC_NAMES = {
  none: "sin accesorio", cap: "gorra", bow: "lazo", scarf: "bufanda", glasses: "gafas de sol",
  straw: "sombrero de paja", starshades: "gafas de estrella", rainbow: "bufanda arcoíris",
  backpack: "mochila aventurera", party: "gorro de fiesta", crown: "corona real",
  "camiseta-rayas": "camiseta de rayas", "jersey-lana": "jersey de lana",
  sudadera: "sudadera con capucha", "vestido-fiesta": "vestido de fiesta",
  "chaqueta-vaquera": "chaqueta vaquera", "traje-elegante": "traje elegante",
  "vestido-azul": "vestido azul", "traje-noche": "traje de noche",
  "cadena-dorada": "cadena dorada", "collar-perlas": "collar de perlas",
  "collar-corazon": "collar corazón",   auriculares: "auriculares", boina: "boina de artista",
  "gorro-pompon": "gorro pompón", "gafas-redondas": "gafas redondas",
  monoculo: "monóculo dorado", "gafas-nieve": "gafas de nieve",
  "pajarita-azul": "pajarita azul", "bufanda-rayas": "bufanda de rayas",
  "mochila-maiz": "mochila de maíz", "mochila-cohete": "mochila cohete",
  "alas-mariposa": "alas de mariposa", "capa-heroe": "capa de héroe",
  "alas-angel": "alas de ángel",
  "helado-maiz": "helado de maíz", "globo-rojo": "globo rojo",
  "libro-cuentos": "libro de cuentos", "espada-pirata": "espada pirata",
  cazamariposas: "cazamariposas", "escudo-pollito": "escudo de pollito",
  "varita-magica": "varita mágica",
  "zapatillas-rojas": "zapatillas rojas", "botas-nieve": "botas de nieve",
  "botas-maiz": "botas de maíz", "zapatos-fiesta": "zapatos de fiesta",
  "botas-pirata": "botas pirata", "patines-ruedas": "patines de ruedas",
  "zapatillas-doradas": "zapatillas doradas",
  "gafas-agente": "gafas de agente", "placa-agente": "placa de agente",
  "gorra-agente": "gorra de agente", "chaqueta-agente": "chaqueta de agente",
  "mochila-agente": "mochila de agente"
};

/* ---------- Stock semanal por partes 🔄 ----------
   El catálogo solo enseña lo que hay en stock esa semana:
   varios objetos de CADA parte del pollito (cabeza, ojos,
   cuello, cuerpo, manos, espalda y pies) y también plumas. El stock
   rota cada semana (de lunes a domingo) de forma determinista,
   igual en todos los dispositivos sin guardar nada nuevo.
   Lo de temporada está en stock durante su mes; fuera de su
   mes no se ve en catálogo ni vestuario, salvo lo ya comprado,
   que se ve siempre. Lo comprado nunca se pierde. */
function bodyWeekNumber(d) {
  d = d || new Date();
  var date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  var day = (date.getDay() + 6) % 7; /* lunes = 0 */
  date.setDate(date.getDate() - day);
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(),
    date.getDate()) / 604800000);
}
var STOCK_PER_SLOT = { head: 4, eyes: 3, neck: 4, body: 5, hands: 4, back: 4, feet: 4, color: 3 };
function permanentPool(slot) {
  return SHOP_ITEMS.filter(function (i) {
    if (i.agent || i.basic) return false; /* agente no se vende; los básicos están siempre */
    if (slot === "color") return i.kind === "color";
    return i.kind === "acc" && ACC_INFO[i.value] && ACC_INFO[i.value].slot === slot;
  }).map(function (i) { return i.value; });
}
function slotStockIds(slot, d) {
  var pool = permanentPool(slot), n = pool.length;
  var want = Math.min(STOCK_PER_SLOT[slot] || 3, n);
  if (!n) return [];
  var seed = 0;
  for (var i = 0; i < slot.length; i++) seed = seed * 7 + slot.charCodeAt(i);
  var start = (((bodyWeekNumber(d) * 3 + seed) % n) + n) % n, out = [];
  for (var j = 0; j < want; j++) out.push(pool[(start + j) % n]);
  return out;
}
function itemSlot(item) {
  if (!item) return "";
  if (item.kind === "color") return "color";
  if (item.seasonal !== undefined && SEASONAL_ACC[item.value])
    return SEASONAL_ACC[item.value].slot;
  return ACC_INFO[item.value] ? ACC_INFO[item.value].slot : "";
}
function isOwnedItem(item) {
  return !!item && ownedItems.indexOf(item.value) >= 0;
}
/* ¿Se ve en el catálogo? Los básicos siempre; el resto, en
   stock esta semana, de temporada en su mes, o ya tuyo (lo
   tuyo se ve siempre). */
function adminSeesAll() {
  return typeof adminMode !== "undefined" && adminMode === true;
}
function itemVisibleInShop(item) {
  if (!item) return false;
  if (item.basic) return true;
  if (adminSeesAll()) return true;
  if (isOwnedItem(item)) return true;
  if (item.agent || item.career) return false; /* solo se ve si ya es tuyo */
  if (item.seasonal !== undefined)
    return item.seasonal === new Date().getMonth();
  return slotStockIds(itemSlot(item)).indexOf(item.value) >= 0;
}
function itemInStock(item) {
  if (!item) return false;
  if (item.basic) return true; /* básicos: siempre a la venta */
  if (item.agent || item.career) return false; /* nunca está a la venta */
  if (adminSeesAll()) return true;
  if (item.seasonal !== undefined)
    return item.seasonal === new Date().getMonth();
  return slotStockIds(itemSlot(item)).indexOf(item.value) >= 0;
}

/* ---------- Ranuras de accesorios (uno por tipo) ---------- */
/* Se pueden llevar varios a la vez de tipos distintos (sombrero +
   gafas + bufanda + ropa + mochila o alas), pero nunca dos del
   mismo tipo: equipar otro de la misma ranura sustituye al
   anterior. La ranura «body» (ropa del cuerpo) llegó en la
   v2.13.0, la «hands» (manos) en la v2.14.0 y la «feet»
   (pies, zapatos) en la v2.24.0: las partidas
   guardadas de antes simplemente no las traen y se completan
   vacías, y las versiones antiguas ignoran los huecos y los
   objetos nuevos sin romperse. */
var SLOT_DEFS = [
  { id: "head", label: "Cabeza",  emoji: "🎩", note: "Gorras, lazos, sombreros y coronas: solo uno en la cabeza." },
  { id: "eyes", label: "Ojos",    emoji: "🕶️", note: "Unas gafas cada vez, que con dos no se ve nada." },
  { id: "neck", label: "Cuello",  emoji: "🧣", note: "Una bufanda basta para ir calentito." },
  { id: "body", label: "Cuerpo",  emoji: "👕", note: "Camisetas, jerseys, vestidos y trajes: una prenda cada vez, combinable con todo lo demás." },
  { id: "hands", label: "Manos",  emoji: "🖐️", note: "Cosas graciosas para llevar en la aleta: una cada vez, y se mueve contigo al saludar y bailar." },
  { id: "back", label: "Espalda", emoji: "🎒", note: "Mochilas, alas y capa van detrás, asomando por los lados." },
  { id: "feet", label: "Pies",    emoji: "👟", note: "Zapatos para las patitas: un par cada vez, combinable con todo lo demás." }
];
var ACC_INFO = {
  cap:        { slot: "head", name: "Gorra",              emoji: "🧢", shop: true },
  bow:        { slot: "head", name: "Lazo",               emoji: "🎀", shop: true },
  straw:      { slot: "head", name: "Sombrero de paja",   emoji: "👒", shop: true },
  party:      { slot: "head", name: "Gorro de fiesta",    emoji: "🎉", shop: true },
  crown:      { slot: "head", name: "Corona real",        emoji: "👑", shop: true },
  glasses:    { slot: "eyes", name: "Gafas de sol",       emoji: "🕶️", shop: true },
  starshades: { slot: "eyes", name: "Gafas de estrella",  emoji: "⭐", shop: true },
  scarf:      { slot: "neck", name: "Bufanda",            emoji: "🧣", shop: true },
  rainbow:    { slot: "neck", name: "Bufanda arcoíris",   emoji: "🌈", shop: true },
  backpack:   { slot: "back", name: "Mochila aventurera", emoji: "🎒", shop: true },
  "camiseta-rayas":   { slot: "body", name: "Camiseta de rayas",    emoji: "👕", shop: true },
  "jersey-lana":      { slot: "body", name: "Jersey de lana",       emoji: "🧶", shop: true },
  sudadera:           { slot: "body", name: "Sudadera con capucha", emoji: "👕", shop: true },
  "vestido-fiesta":   { slot: "body", name: "Vestido de fiesta",    emoji: "👗", shop: true },
  "chaqueta-vaquera": { slot: "body", name: "Chaqueta vaquera",     emoji: "🧥", shop: true },
  "traje-elegante":   { slot: "body", name: "Traje elegante",       emoji: "🤵", shop: true },
  "vestido-azul":     { slot: "body", name: "Vestido azul",         emoji: "👗", shop: true },
  "traje-noche":      { slot: "body", name: "Traje de noche",       emoji: "🤵", shop: true },
  "cadena-dorada":    { slot: "neck", name: "Cadena dorada",        emoji: "📿", shop: true },
  "collar-perlas":    { slot: "neck", name: "Collar de perlas",     emoji: "📿", shop: true },
  "collar-corazon":   { slot: "neck", name: "Collar corazón",       emoji: "💗", shop: true },
  auriculares:        { slot: "head", name: "Auriculares",          emoji: "🎧", shop: true },
  boina:              { slot: "head", name: "Boina de artista",     emoji: "🎨", shop: true },
  "gorro-pompon":     { slot: "head", name: "Gorro pompón",         emoji: "🧶", shop: true },
  "gafas-redondas":   { slot: "eyes", name: "Gafas redondas",       emoji: "👓", shop: true },
  monoculo:           { slot: "eyes", name: "Monóculo dorado",      emoji: "🧐", shop: true },
  "gafas-nieve":      { slot: "eyes", name: "Gafas de nieve",       emoji: "🥽", shop: true },
  "pajarita-azul":    { slot: "neck", name: "Pajarita azul",        emoji: "🎀", shop: true },
  "bufanda-rayas":    { slot: "neck", name: "Bufanda de rayas",     emoji: "🧣", shop: true },
  "mochila-maiz":     { slot: "back", name: "Mochila de maíz",      emoji: "🌽", shop: true },
  "mochila-cohete":   { slot: "back", name: "Mochila cohete",       emoji: "🚀", shop: true },
  "alas-mariposa":    { slot: "back", name: "Alas de mariposa",     emoji: "🦋", shop: true },
  "capa-heroe":       { slot: "back", name: "Capa de héroe",        emoji: "🦸", shop: true },
  "alas-angel":       { slot: "back", name: "Alas de ángel",        emoji: "🪽", shop: true },
  "helado-maiz":      { slot: "hands", name: "Helado de maíz",      emoji: "🍦", shop: true },
  "globo-rojo":       { slot: "hands", name: "Globo rojo",          emoji: "🎈", shop: true },
  "libro-cuentos":    { slot: "hands", name: "Libro de cuentos",    emoji: "📖", shop: true },
  "espada-pirata":    { slot: "hands", name: "Espada pirata",       emoji: "⚔️", shop: true },
  cazamariposas:      { slot: "hands", name: "Cazamariposas",       emoji: "🦋", shop: true },
  "escudo-pollito":   { slot: "hands", name: "Escudo de pollito",   emoji: "🛡️", shop: true },
  "varita-magica":    { slot: "hands", name: "Varita mágica",       emoji: "🪄", shop: true },
  "zapatillas-rojas":   { slot: "feet", name: "Zapatillas rojas",   emoji: "👟", shop: true },
  "botas-nieve":        { slot: "feet", name: "Botas de nieve",     emoji: "🥾", shop: true },
  "botas-maiz":         { slot: "feet", name: "Botas de maíz",      emoji: "🌽", shop: true },
  "zapatos-fiesta":     { slot: "feet", name: "Zapatos de fiesta",  emoji: "👠", shop: true },
  "botas-pirata":       { slot: "feet", name: "Botas pirata",       emoji: "🏴‍☠️", shop: true },
  "patines-ruedas":     { slot: "feet", name: "Patines de ruedas",  emoji: "🛼", shop: true },
  "zapatillas-doradas": { slot: "feet", name: "Zapatillas doradas", emoji: "✨", shop: true },
  /* Agencia Pío: se ganan siendo agente, no se compran */
  "gafas-agente":    { slot: "eyes", name: "Gafas de agente",    emoji: "🕶️", agent: true },
  "placa-agente":    { slot: "neck", name: "Placa de agente",    emoji: "⭐", agent: true },
  "gorra-agente":    { slot: "head", name: "Gorra de agente",    emoji: "🧢", agent: true },
  "chaqueta-agente": { slot: "body", name: "Chaqueta de agente", emoji: "🧥", agent: true },
  "mochila-agente":  { slot: "back", name: "Mochila de agente",  emoji: "🎒", agent: true }
};
/* Los accesorios de temporada entran en su ranura como los demás:
   se pueden combinar y los ven también los demás jugadores. */
SEASONAL.forEach(function (def, m) {
  seasonalAccs(def, m).forEach(function (acc) {
    ACC_INFO[acc.id] = { slot: acc.slot, name: acc.name,
      emoji: def.emoji, shop: true, seasonal: m };
    ACC_NAMES[acc.id] = acc.name.toLowerCase();
  });
});
CAREER_ITEM_DEFS.forEach(function (acc) {
  ACC_INFO[acc.id] = { slot: acc.slot, name: acc.name,
    emoji: acc.emoji, career: true, careerLevel: acc.level };
  ACC_NAMES[acc.id] = acc.name.toLowerCase();
});
AGENT_NEW_ITEM_DEFS.forEach(function (acc) {
  ACC_INFO[acc.id] = { slot: acc.slot, name: acc.name,
    emoji: acc.emoji, agent: true };
  ACC_NAMES[acc.id] = acc.name.toLowerCase();
});
function emptyAccs() { return { head: "", eyes: "", neck: "", body: "", hands: "", back: "", feet: "" }; }
/* Acepta el formato antiguo (un solo accesorio, texto) y el nuevo
   (objeto por ranuras). Valores desconocidos o de otra ranura se
   descartan: un remoto raro se dibuja sin romperse. */
function normalizeAccs(input) {
  var out = emptyAccs();
  if (typeof input === "string") {
    if (ACC_INFO[input]) out[ACC_INFO[input].slot] = input;
  } else if (input && typeof input === "object") {
    SLOT_DEFS.forEach(function (slot) {
      var v = input[slot.id];
      if (typeof v === "string" && ACC_INFO[v] && ACC_INFO[v].slot === slot.id) out[slot.id] = v;
    });
    /* v2.19.0: los auriculares eran de cuello y ahora son de
       cabeza; quien los llevara puestos no los pierde. */
    if (input.neck === "auriculares" && !out.head) out.head = "auriculares";
  }
  return out;
}
/* Accesorio principal para clientes antiguos (un solo accesorio):
   el de cabeza si lo hay, y si no el primero que lleves. */
function primaryAcc(accs) {
  accs = normalizeAccs(accs);
  /* Los pies no cuentan aquí: una versión antigua no conoce los
     zapatos y vería un accesorio raro; mejor que vea el resto. */
  return accs.head || accs.eyes || accs.neck || accs.body || accs.hands || accs.back || "none";
}
function accsNames(accs) {
  accs = normalizeAccs(accs);
  return SLOT_DEFS.map(function (slot) { return accs[slot.id]; })
    .filter(Boolean)
    .map(function (id) { return ACC_NAMES[id] || id; });
}
function shopItemFor(kind, value) {
  for (var i = 0; i < SHOP_ITEMS_ALL.length; i++)
    if (SHOP_ITEMS_ALL[i].kind === kind && SHOP_ITEMS_ALL[i].value === value) return SHOP_ITEMS_ALL[i];
  return null;
}

/* Accesorios de temporada: formas genéricas en los colores del mes,
   sobre el mismo pollito (cabeza, ojos o cuello según su ranura). */

/* Motivo propio de cada mes, dibujado de verdad: copo, corazón,
   brote, gota, margarita, sol, fuego artificial, estrella, hoja,
   calabaza, taza y arbolito. Se usa en la ropa, las manos, la
   espalda, bufandas y diademas de temporada para que cada mes
   sea inconfundible y no un recolor del anterior. */
function motifSVG(motif, cx, cy, r, c1, c2) {
  var t = ' transform="translate(' + cx + ' ' + cy + ') scale(' + (r / 10) + ')"';
  var g = '<g' + t + '>';
  if (motif === "snow") {
    g += '<g stroke="' + c1 + '" stroke-width="2.6" stroke-linecap="round">' +
      '<path d="M0 -10 V10 M-8.7 -5 L8.7 5 M8.7 -5 L-8.7 5"/>' +
      '<path d="M0 -10 l-3 3.4 M0 -10 l3 3.4 M0 10 l-3 -3.4 M0 10 l3 -3.4"/></g>' +
      '<circle r="2.6" fill="' + c2 + '" stroke="' + INK + '" stroke-width="1.6"/>';
  } else if (motif === "heart") {
    g += '<path d="M0 8.5 C-11 0 -7 -9.5 0 -4.2 C7 -9.5 11 0 0 8.5 Z" fill="' + c1 +
      '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<ellipse cx="-3.6" cy="-3.4" rx="2.4" ry="1.5" transform="rotate(-24 -3.6 -3.4)" fill="#ffffff" opacity=".85"/>';
  } else if (motif === "sprout") {
    g += '<path d="M0 10 V0" stroke="#2e8b57" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M0 1 C-7 -1 -9.5 -6 -9 -10 C-4.5 -9.6 -1 -6 0 1 Z" fill="' + c1 + '" stroke="' + INK + '" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<path d="M0 -2 C6.5 -4 8.6 -8.4 8 -12 C3.8 -11.4 .6 -8 0 -2 Z" fill="' + c2 + '" stroke="' + INK + '" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<path d="M-7 10 Q0 7.4 7 10" fill="none" stroke="#8a5a2b" stroke-width="2.8" stroke-linecap="round"/>';
  } else if (motif === "drop") {
    g += '<path d="M0 -11 C5 -4 8.6 .6 8.6 4.6 A8.6 8.6 0 1 1 -8.6 4.6 C-8.6 .6 -5 -4 0 -11 Z" fill="' + c1 +
      '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<ellipse cx="-3.2" cy="3.6" rx="2.2" ry="3.6" transform="rotate(-16 -3.2 3.6)" fill="#ffffff" opacity=".8"/>';
  } else if (motif === "daisy") {
    for (var i = 0; i < 8; i++) {
      g += '<ellipse cx="0" cy="-6.4" rx="3.1" ry="5" transform="rotate(' + (i * 45) +
        ')" fill="#ffffff" stroke="' + INK + '" stroke-width="1.7"/>';
    }
    g += '<circle r="4.4" fill="' + c2 + '" stroke="' + INK + '" stroke-width="1.9"/>' +
      '<circle cx="-1.4" cy="-1.2" r=".9" fill="' + c1 + '"/><circle cx="1.6" cy="1.4" r=".9" fill="' + c1 + '"/>';
  } else if (motif === "sun") {
    g += '<g stroke="' + c2 + '" stroke-width="3" stroke-linecap="round">' +
      '<path d="M0 -12 V-8.6 M0 8.6 V12 M-12 0 H-8.6 M8.6 0 H12 M-8.5 -8.5 L-6 -6 M8.5 8.5 L6 6 M8.5 -8.5 L6 -6 M-8.5 8.5 L-6 6"/></g>' +
      '<circle r="7" fill="' + c1 + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="-2.4" cy="-1" r="1.1" fill="' + INK + '"/><circle cx="2.4" cy="-1" r="1.1" fill="' + INK + '"/>' +
      '<path d="M-2.8 2.2 Q0 4.4 2.8 2.2" fill="none" stroke="' + INK + '" stroke-width="1.7" stroke-linecap="round"/>';
  } else if (motif === "firework") {
    g += '<g stroke-linecap="round" stroke-width="2.6">' +
      '<path d="M0 0 V-11 M0 0 L7.8 -7.8 M0 0 H11 M0 0 L7.8 7.8 M0 0 V11 M0 0 L-7.8 7.8 M0 0 H-11 M0 0 L-7.8 -7.8" stroke="' + c1 + '"/>' +
      '<path d="M0 0 L4 -10 M0 0 L10 -4 M0 0 L10 4 M0 0 L-4 10 M0 0 L-10 4 M0 0 L-10 -4" stroke="' + c2 + '"/></g>' +
      '<circle r="2.8" fill="#ffffff" stroke="' + INK + '" stroke-width="1.6"/>';
  } else if (motif === "star") {
    g += '<polygon points="' + starPoints(0, 0, 11, 4.9) + '" fill="' + c1 +
      '" stroke="#b97a08" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle r="2.6" fill="' + c2 + '"/>';
  } else if (motif === "leaf") {
    g += '<path d="M7 8 Q-8 7 -9 -9 Q7 -8 9 3 Q9 8 7 8 Z" fill="' + c1 +
      '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M7 8 Q0 0 -7 -7" fill="none" stroke="' + c2 + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M7 8 Q10 11 8 13" fill="none" stroke="#8a5a2b" stroke-width="2.6" stroke-linecap="round"/>';
  } else if (motif === "pumpkin") {
    g += '<ellipse rx="10" ry="8.6" fill="' + c1 + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M-4.6 -7.6 Q-7 0 -4.6 7.6 M4.6 -7.6 Q7 0 4.6 7.6" fill="none" stroke="#c96a12" stroke-width="1.9"/>' +
      '<path d="M-1.6 -8.4 Q0 -12.4 3.6 -12 Q2 -8.8 3 -7.4 Q.4 -6.4 -1.6 -8.4 Z" fill="' + c2 + '" stroke="' + INK + '" stroke-width="1.7" stroke-linejoin="round"/>' +
      '<polygon points="-5.6,-1.6 -1.8,-1.6 -3.7,1.6" fill="#7a3c00"/><polygon points="1.8,-1.6 5.6,-1.6 3.7,1.6" fill="#7a3c00"/>' +
      '<path d="M-5 4.6 Q-2.4 2.8 0 4.6 Q2.4 2.8 5 4.6 Q2.6 7.4 0 7.4 Q-2.6 7.4 -5 4.6 Z" fill="#7a3c00"/>';
  } else if (motif === "mug") {
    g += '<path d="M-3.4 -11 q2.2 2.6 0 5.2 M2.6 -11 q2.2 2.6 0 5.2" fill="none" stroke="#9fd0f5" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M-8 -5 H7 V3.4 A7.4 7.4 0 0 1 -.4 10.8 H-1 A7 7 0 0 1 -8 3.8 Z" fill="' + c1 + '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M7 -2.4 h1.8 a4.2 4.2 0 0 1 0 8.4 H7" fill="none" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<ellipse cx="-.5" cy="-4.6" rx="7" ry="1.9" fill="#8a5a2b"/>' +
      '<path d="M-.5 7.6 C-5 4.4 -3.8 .8 -.5 2.8 C2.8 .8 4 4.4 -.5 7.6 Z" fill="' + c2 + '"/>';
  } else if (motif === "tree") {
    g += '<polygon points="0,-12 6.4,-2.4 -6.4,-2.4" fill="' + c1 + '" stroke="' + INK + '" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<polygon points="0,-6.4 8.6,5.6 -8.6,5.6" fill="' + c1 + '" stroke="' + INK + '" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<rect x="-2" y="5.6" width="4" height="4.6" fill="#8a5a2b" stroke="' + INK + '" stroke-width="1.6"/>' +
      '<polygon points="' + starPoints(0, -12.6, 3.6, 1.6) + '" fill="' + c2 + '" stroke="#b97a08" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<circle cx="-3.4" cy="1.4" r="1.5" fill="#e63946"/><circle cx="3.6" cy="3" r="1.5" fill="' + c2 + '"/><circle cx="0" cy="-4.4" r="1.4" fill="#5db2f0"/>';
  }
  return g + "</g>";
}
/* Alas completas y desplegadas, dentro del dibujo (2..118):
   tres filas de plumas por ala con su centro en la espalda,
   para que de espaldas se vean alas de verdad y no se corten. */
function featherWingsSVG(c1, c2, edge) {
  var s = "";
  [-1, 1].forEach(function (dir) {
    var cx = 60 + dir * 30;
    /* Plumas largas de abajo */
    for (var i = 0; i < 4; i++) {
      var fx = 60 + dir * (16 + i * 11), fy = 88 + i * 3;
      s += '<ellipse cx="' + fx + '" cy="' + fy + '" rx="17" ry="7.5" transform="rotate(' +
        (dir * (38 - i * 9)) + ' ' + fx + ' ' + fy + ')" fill="' + c1 +
        '" stroke="' + INK + '" stroke-width="3"/>';
    }
    /* Plumas del medio */
    for (var j = 0; j < 4; j++) {
      var mx = 60 + dir * (15 + j * 10.5), my = 72 - j * 4;
      s += '<ellipse cx="' + mx + '" cy="' + my + '" rx="15.5" ry="7" transform="rotate(' +
        (dir * (18 - j * 10)) + ' ' + mx + ' ' + my + ')" fill="' + c1 +
        '" stroke="' + INK + '" stroke-width="3"/>';
    }
    /* Cobertoras de arriba, con el borde del ala */
    s += '<path d="M' + (60 + dir * 4) + ' 78 C' + (60 + dir * 18) + ' 44 ' +
      (60 + dir * 44) + ' 30 ' + (60 + dir * 56) + ' 38 C' + (60 + dir * 50) + ' 52 ' +
      (60 + dir * 34) + ' 62 ' + (60 + dir * 18) + ' 68 C' + (60 + dir * 10) + ' 71 ' +
      (60 + dir * 5) + ' 74 ' + (60 + dir * 4) + ' 78 Z" fill="' + c2 +
      '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M' + (60 + dir * 12) + ' 66 C' + (60 + dir * 26) + ' 50 ' +
      (60 + dir * 40) + ' 42 ' + (60 + dir * 50) + ' 42" fill="none" stroke="' + edge +
      '" stroke-width="3" stroke-linecap="round"/>';
    void cx;
  });
  return s;
}

function seasonalAccSVG(accId, back) {
  var d = SEASONAL_ACC[accId];
  if (!d) return "";
  var c1 = d.c1, c2 = d.c2, s = "";
  if (d.shape === "beanie" || d.shape === "santa") {
    s += '<path d="M28 42 A34 31 0 0 1 92 42 Z" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>';
    if (d.shape === "beanie") {
      s += '<path d="M36 30 Q60 20 84 30 M33 38 Q60 29 87 38" fill="none" stroke="#ffffff" stroke-width="4" opacity=".75"/>' +
        '<circle cx="60" cy="10" r="9.5" fill="' + c2 + '" stroke="' + INK + '" stroke-width="3"/>';
    } else {
      /* Punta caída de Papá Noel con pompón al lado */
      s += '<path d="M78 20 Q98 14 96 34 Q94 44 86 42 Q90 30 74 28 Z" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<circle cx="93" cy="42" r="8.5" fill="' + c2 + '" stroke="' + INK + '" stroke-width="3"/>';
    }
    s += '<rect x="23" y="37" width="74" height="14" rx="7" fill="' + c2 + '" stroke="' + INK + '" stroke-width="3.4"/>';
    if (d.shape === "beanie") s += motifSVG(d.motif, 60, 44, 6.4, c1, "#ffffff");
  } else if (d.shape === "pumpkin") {
    s += '<ellipse cx="60" cy="33" rx="35" ry="25" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3.6"/>' +
      '<path d="M42 13 Q34 33 42 53 M60 9 V57 M78 13 Q86 33 78 53" fill="none" stroke="#c96a12" stroke-width="3.2"/>' +
      '<path d="M55 10 Q58 0 68 2 Q64 9 66 13 Q60 15 55 10 Z" fill="' + c2 + '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      (back ? "" : '<polygon points="42,30 50,30 46,38" fill="#7a3c00"/><polygon points="70,30 78,30 74,38" fill="#7a3c00"/>' +
        '<path d="M44 46 Q52 41 58 46 Q64 41 70 46 Q76 42 78 47 Q60 56 42 47 Z" fill="#7a3c00"/>');
  } else if (d.shape === "flower") {
    var petals = d.motif === "daisy" ? 9 : d.motif === "leaf" ? 6 : 5;
    for (var i = 0; i < petals; i++) {
      var a = i / petals * Math.PI * 2 - Math.PI / 2;
      var px2 = 86 + Math.cos(a) * 11, py2 = 25 + Math.sin(a) * 11;
      s += '<ellipse cx="' + px2.toFixed(1) + '" cy="' + py2.toFixed(1) +
        '" rx="' + (d.motif === "daisy" ? 5.4 : 9) + '" ry="' + (d.motif === "leaf" ? 6 : 9) +
        '" transform="rotate(' + (a * 180 / Math.PI + 90).toFixed(0) + ' ' + px2.toFixed(1) + ' ' + py2.toFixed(1) +
        ')" fill="' + c1 + '" stroke="' + INK + '" stroke-width="2.8"/>';
    }
    s += '<ellipse cx="70" cy="38" rx="10" ry="5.5" transform="rotate(28 70 38)" fill="#4caf2e" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<circle cx="86" cy="25" r="7.6" fill="' + c2 + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      motifSVG(d.motif, 86, 25, 5.6, c1, "#ffffff");
  } else if (d.shape === "flowercrown") {
    s += '<path d="M27 40 Q60 14 93 40" fill="none" stroke="#2e8b57" stroke-width="6" stroke-linecap="round"/>';
    [[34, 33], [47, 25], [60, 22], [73, 25], [86, 33]].forEach(function (p, i) {
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="8" fill="' + (i % 2 ? c2 : c1) +
        '" stroke="' + INK + '" stroke-width="2.6"/><circle cx="' + p[0] + '" cy="' + p[1] +
        '" r="3" fill="#ffffff"/>';
    });
  } else if (d.shape === "heartpin") {
    s += '<path d="M86 42 C66 28 72 10 82 12 C86 13 86 17 86 19 C86 17 86 13 90 12 C100 10 106 28 86 42 Z" fill="' +
      c1 + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<ellipse cx="78" cy="19" rx="4" ry="2.6" transform="rotate(-24 78 19)" fill="#ffd9e4"/>';
  } else if (d.shape === "umbrella") {
    s += '<path d="M60 36 V14" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M12 38 A48 34 0 0 1 108 38 Q96 30 84 38 Q72 30 60 38 Q48 30 36 38 Q24 30 12 38 Z" fill="' +
      c1 + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M36 38 A30 34 0 0 1 60 8 A30 34 0 0 1 84 38 Q72 30 60 38 Q48 30 36 38 Z" fill="' + c2 + '"/>' +
      '<path d="M60 8 V4" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>';
  } else if (d.shape === "leaf") {
    s += '<path d="M84 44 Q62 40 58 14 Q84 16 92 34 Q92 44 84 44 Z" fill="' + c1 +
      '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M86 42 Q74 30 62 17" fill="none" stroke="' + c2 + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M86 42 Q92 50 88 56" fill="none" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/>';
  } else if (d.shape === "starhat") {
    s += '<polygon points="60,8 38,48 82,48" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<polygon points="' + starPoints(60, 32, 10, 4.6) + '" fill="' + c2 + '" stroke="#b97a08" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="49" cy="42" r="3" fill="#ffffff"/><circle cx="71" cy="42" r="3" fill="#ffffff"/>' +
      '<circle cx="60" cy="7" r="7.5" fill="' + c2 + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<ellipse cx="60" cy="48" rx="24" ry="5.5" fill="#2b3a6e" stroke="' + INK + '" stroke-width="3"/>';
  } else if (d.shape === "starband") {
    s += '<path d="M28 42 Q60 16 92 42" fill="none" stroke="' + c2 + '" stroke-width="7" stroke-linecap="round"/>' +
      motifSVG(d.motif, 60, 16, 14, c1, c2);
  } else if (d.shape === "heartshades" && !back) {
    s += '<path d="M32 52 L20 46 M88 52 L100 46 M58 54 Q60 51 62 54" fill="none" stroke="' + c2 + '" stroke-width="4" stroke-linecap="round"/>';
    if (d.motif === "heart") {
      s += '<path d="M45 72 C28 60 33 44 42 45 C45 45.6 45 49 45 50 C45 49 45 45.6 48 45 C57 44 62 60 45 72 Z" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M75 72 C58 60 63 44 72 45 C75 45.6 75 49 75 50 C75 49 75 45.6 78 45 C87 44 92 60 75 72 Z" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
    } else {
      s += '<circle cx="45" cy="58" r="15" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3.2"/>' +
        '<circle cx="75" cy="58" r="15" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3.2"/>' +
        motifSVG(d.motif, 45, 58, 9.5, "#ffffff", c2) + motifSVG(d.motif, 75, 58, 9.5, "#ffffff", c2);
    }
  } else if (d.shape === "heartshades" && back) {
    s += '<path d="M24 54 Q60 46 96 54" fill="none" stroke="' + c2 + '" stroke-width="5" stroke-linecap="round"/>';
  } else if (d.shape === "reindeer") {
    /* Diadema de reno: banda, cuernos ramificados y orejitas */
    s += '<path d="M28 44 Q60 18 92 44" fill="none" stroke="#8a5a2b" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M38 34 C30 22 26 12 27 2 M33 24 C26 20 21 20 17 23 M35 16 C29 12 28 7 29 3" fill="none" stroke="' + c1 + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M82 34 C90 22 94 12 93 2 M87 24 C94 20 99 20 103 23 M85 16 C91 12 92 7 91 3" fill="none" stroke="' + c1 + '" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="30" cy="42" rx="11" ry="6.5" transform="rotate(-32 30 42)" fill="#c98d54" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<ellipse cx="90" cy="42" rx="11" ry="6.5" transform="rotate(32 90 42)" fill="#c98d54" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<ellipse cx="31" cy="42" rx="5.5" ry="3" transform="rotate(-32 31 42)" fill="#ffd9e4"/>' +
      '<ellipse cx="89" cy="42" rx="5.5" ry="3" transform="rotate(32 89 42)" fill="#ffd9e4"/>' +
      '<circle cx="60" cy="27" r="7" fill="' + c2 + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<circle cx="57.5" cy="24.5" r="2.2" fill="#ffb3c1"/>';
  } else if (d.shape === "mistletoe") {
    /* Diadema de muérdago: banda verde, hojas, bayas y lazo */
    s += '<path d="M28 44 Q60 18 92 44" fill="none" stroke="' + c1 + '" stroke-width="8" stroke-linecap="round"/>';
    [[42, 28, -38], [54, 21, -14], [67, 21, 14], [79, 28, 38]].forEach(function (lf) {
      s += '<ellipse cx="' + lf[0] + '" cy="' + lf[1] + '" rx="12" ry="5.5" transform="rotate(' +
        lf[2] + ' ' + lf[0] + ' ' + lf[1] + ')" fill="' + c1 + '" stroke="' + INK + '" stroke-width="2.6"/>';
    });
    s += '<circle cx="52" cy="30" r="4.6" fill="#ffffff" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<circle cx="61" cy="26" r="4.6" fill="#ffffff" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<circle cx="69" cy="31" r="4.6" fill="#ffffff" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<ellipse cx="49" cy="38" rx="9" ry="5.5" transform="rotate(-24 49 38)" fill="' + c2 + '" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<ellipse cx="72" cy="38" rx="9" ry="5.5" transform="rotate(24 72 38)" fill="' + c2 + '" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<circle cx="60.5" cy="38" r="4.4" fill="#a31f30" stroke="' + INK + '" stroke-width="2.4"/>';
  } else if (d.shape === "bowtie") {
    /* Pajarita al cuello; de espaldas solo la cinta */
    if (back) {
      s += '<path d="M30 90 Q60 82 90 90" fill="none" stroke="' + c2 + '" stroke-width="7" stroke-linecap="round"/>';
    } else {
      s += '<path d="M32 86 Q60 95 88 86" fill="none" stroke="' + c2 + '" stroke-width="6" stroke-linecap="round"/>' +
        '<polygon points="60,92 38,81 38,103" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<polygon points="60,92 82,81 82,103" fill="' + c1 + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M45 86 L53 92 L45 98 M75 86 L67 92 L75 98" fill="none" stroke="' + c2 + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '<rect x="54" y="85" width="12" height="14" rx="4" fill="' + c2 + '" stroke="' + INK + '" stroke-width="2.8"/>';
    }
  } else if (d.shape === "scarf2") {
    var bands = [c1, c2, c1, c2], bh = 16 / bands.length, j;
    for (j = 0; j < bands.length; j++) {
      s += '<rect x="31" y="' + (86 + j * bh).toFixed(1) + '" width="58" height="' + (bh + 0.6).toFixed(1) +
        '" fill="' + bands[j] + '"/>';
    }
    s += '<rect x="31" y="86" width="58" height="16" rx="8" fill="none" stroke="' + INK + '" stroke-width="3.2"/>';
    var tx = back ? 52 : 68;
    for (j = 0; j < bands.length; j++) {
      s += '<rect x="' + tx + '" y="' + (100 + j * 7.5).toFixed(1) + '" width="17" height="8.1" fill="' +
        bands[bands.length - 1 - j] + '"/>';
    }
    s += motifSVG(d.motif, 44, 94, 6.2, "#ffffff", c2) + motifSVG(d.motif, 60, 94, 6.2, "#ffffff", c1) +
      motifSVG(d.motif, 76, 94, 6.2, "#ffffff", c2);
    s += '<rect x="' + tx + '" y="100" width="17" height="30" rx="7" fill="none" stroke="' + INK + '" stroke-width="3.2"/>' +
      motifSVG(d.motif, tx + 8.5, 115, 6.4, "#ffffff", c1) +
      '<path d="M' + (tx + 4) + ' 130 v6 M' + (tx + 8.5) + ' 130 v6 M' + (tx + 13) + ' 130 v6" stroke="' +
      INK + '" stroke-width="2.6" stroke-linecap="round"/>';
  }
  /* Volumen con la misma luz del pollito, en su ranura */
  if (d.shape === "bowtie" || d.shape === "scarf2")
    return volGroup(s, 24, 78, 72, 60, 0.8);
  if (d.shape === "heartshades")
    return volGroup(s, 14, 38, 92, 40, 0.75);
  return volGroup(s, 8, 0, 104, 60, 0.8);
}


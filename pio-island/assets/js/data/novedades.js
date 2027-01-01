"use strict";
/* Pio Island · datos: version del juego y registro de novedades
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Versión y novedades ----------
   En Novedades solo van cosas jugables y para los jugadores:
   lo que se puede jugar, ver o usar en la isla. Nada técnico
   ni de código interno, y nada del editor ni del modo admin:
   si un cambio no se nota jugando, no se anuncia aquí. */
var VERSION = "3.2.8";
var VERSION_NAME = "¡A caminar con WASD!";
function parseVersion(v) {
  var m = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(v || ""));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3] || 0)] : null;
}
function versionAtLeast(v, major, minor) {
  var p = parseVersion(v);
  if (!p) return false;
  return p[0] > major || (p[0] === major && p[1] >= minor);
}
/* Igual, pero contando el tercer número: el aviso de «te he
   quitado de mi lista» nació en la 2.12.1 y la 2.12.0 lo
   ignora, así que no basta con mirar 2.12. */
function versionAtLeastPatch(v, major, minor, patch) {
  var p = parseVersion(v);
  if (!p) return false;
  return p[0] > major || (p[0] === major && (p[1] > minor ||
    (p[1] === minor && p[2] >= patch)));
}
/* Solo las diez versiones recientes viajan con el juego; el
   historial completo queda en el repositorio. */
var CHANGELOG = [
  { version: "3.2.8", date: "1 de enero de 2027", name: VERSION_NAME, items: [
    ["⌨️ Camina con WASD", "En PC tu pollito camina con WASD y con las flechas, también tras escribir en el chat o cerrar el PioMóvil. Y si cambias de ventana, se para en vez de seguir andando solo."],
    ["🐣 Primera vez en la isla", "Al entrar por primera vez se abre «Cómo jugar» con tu objetivo: explorar, ganar maíces en los minijuegos, subir de nivel y decorar tu nido."],
    ["🏠 Nidos muy decorados", "Un nido con muchos muebles ya se ve entero en las visitas, sin quedarse clásico por grande."]
  ] },
  { version: "3.2.7", date: "26 de diciembre de 2026", name: "¡La portada es la isla!", items: [
    ["La portada es la isla", "Al abrir el juego ya no hay tarjeta ni marco: el logo, la bandada de pollitos en la nieve y el botón de entrar ocupan toda la pantalla. Cómo jugar, Juegos y Sellos se leen ahora en filas y como álbum, sin tarjetas repetidas, y el PioMóvil usa los dibujos de la isla en todas sus apps."]
  ] },
  { version: "3.2.6", date: "26 de diciembre de 2026", name: "¡Sentado a la vista!", items: [
    ["🪑 Sentado, a la vista", "Al sentarte en un banco de la Plaza ya no quedas tapado por el respaldo: te sientas encima y se te ve entero, con las patitas hacia delante. Y al caminar pasas por delante o por detrás de cada mueble según donde esté de verdad."]
  ] },
  { version: "3.2.5", date: "26 de diciembre de 2026", name: "¡Solo Pio Island!", items: [
    ["🐣 Solo Pio Island", "La isla se llama Pio Island y nada más. Tu pollito, tus cosas y tu partida siguen igual que siempre."]
  ] },
  { version: "3.2.4", date: "26 de diciembre de 2026", name: "¡Todo en su sitio!", items: [
    ["🧲 Todo en su sitio", "Cada cosa de la isla funciona donde se ve: las puertas y los edificios se tocan y se entra por donde están, y lo mismo con los carteles de juegos, los catálogos, el atril de cuentos, el mostrador y la pizarra de la cafetería, el puesto de algodón, el tiovivo, el barco con su capitán, los bancales del jardín, la mesa de misiones, las vitrinas y la estantería secreta. Nada se toca en un sitio invisible."]
  ] },
  { version: "3.2.3", date: "26 de diciembre de 2026", name: "¡La Plaza estrena disposición!", items: [
    ["🪑 Bancos que saben sentar", "La Plaza estrena disposición: árbol, bancos y farolas en su nuevo sitio, igual para todo el mundo. Toca un banco, sofá, puff, tronco o tumbona y tu pollito camina hasta él y se sienta encima, con las patitas hacia delante. Los bots también buscan asiento libre, y a los demás pollitos se les ve sentados en el mismo sitio."]
  ] },
  { version: "3.2.2", date: "26 de diciembre de 2026", name: "¡Recuerdo en su marco!", items: [
    ["🖼️ Recuerdo en su marco", "La foto que cuelgas en la pared de tu nido se ve pequeña dentro de su marco, como debe ser, en vez de tapar la sala."],
    ["💻 Instalar en tu PC", "El botón «Instalar» de Ajustes abre el instalador de Chrome o Edge en PC para tener Pio Island como app, con su icono de pollito y ventana propia. En iPhone, esa misma opción te explica cómo añadirlo a la pantalla de inicio."]
  ] },
  { version: "3.2.1", date: "26 de diciembre de 2026", name: "¡Ahora sí: instala Pio Island en tu PC!", items: [
    ["💻 Instalar, arreglado", "El botón «Instalar» de Ajustes ahora sí funciona en Chrome y Edge en PC: Pio Island se instala como app, con su icono de pollito y ventana propia. En iPhone, esa misma opción te explica cómo añadirlo a la pantalla de inicio."]
  ] },
  { version: "3.2.0", date: "25 de diciembre de 2026", name: "¡Patitas al sentarse e isla más viva!", items: [
    ["🪑 Sentarse con patitas", "Al sentarte se ven las plantas de las patitas hacia delante, lisas y balanceándose, con el cuerpo erguido y sin aplastar: en el suelo y en sillas, sofás, bancos y puffs."],
    ["✨ Isla más viva", "Pollitos con más detalle de plumas y el mechón y las aletas con vida en reposo; las nubes derivan, el sol gira despacito y los banderines se mecen en cada sala."],
    ["🐣 Tu pollito, permanente", "Al volver entras con tu pollito tal cual lo dejaste, sin volver a elegir color ni accesorios: la creación es solo la primera vez. La gorra, el lazo, la bufanda y las gafas de sol ya no son gratis al crear: están siempre en la tienda, más baratos que el resto de su tipo, y si ya tenías partida los conservas."],
    ["✨ En mantenimiento", "Cuando estemos actualizando la isla, al entrar verás a Muse, el pollito de la Plaza, sujetando su cartel de «En mantenimiento». Tu pollito y tu partida quedan a salvo: en cuanto terminemos, el juego vuelve como siempre."],
    ["💻 Instala Pio Island en tu PC", "En Ajustes tienes el botón «Instalar»: con Chrome o Edge en PC, el juego se instala como app, con su icono de pollito y ventana propia. En iPhone, esa misma opción te explica cómo añadirlo a la pantalla de inicio."]
  ] },
  { version: "3.1.0", date: "23 de diciembre de 2026", name: "¡Minijuegos y casos más vivos!", items: [
    ["🎮 Minijuegos más vivos", "Los once minijuegos se ven y se mueven como nunca, con estrellitas, focos, estelas, confeti y textos flotantes. Reglas, premios y récords, igual que siempre."],
    ["🕵️ Casos de cine", "Cada caso es una escena grande y viva —la granja al anochecer, el faro, la feria, la caja fuerte con láseres…— y tu agente camina hasta lo que tocas. Objetivo, libreta, mochila y acertijo caben en la misma pantalla, sin scroll, en móvil y escritorio."],
    ["✨ Estrellitas y confeti", "Explosiones de estrellitas al acertar, sacudida al chocar, combo en llamas al bailar y confeti al ganar."],
    ["📐 Encajados y nítidos", "Cada minijuego cabe entero en su ventana sin scroll y sin que nada se mueva al jugar o ganar: el podio y la sala de espera salen como una hoja sobre la escena. Y todo se ve nítido, sin borrosidad en el móvil."],
    ["🐠 Cada pez, su dibujo", "Las 50 especies se distinguen de un vistazo al pescarlas y en el Bestiario: el pez payaso con sus franjas, la raya, el martillo, la anguila, el pez luna, el unicornio con su cuerno… y su nombre al saltar del agua."],
    ["🔒 Tu nombre, fijo", "El nombre se elige al crear tu partida y ya no se puede cambiar en «Mi pollito». Y en Ajustes, el botón ahora dice «Salir al menú»."]
  ] }
];
var CHANGELOG_OLD = [
  "Tu nido decorable con muebles, pared y suelo pintables, y visitas al nido de otros jugadores.",
  "Mascotas que te siguen (perritos, gatos, pingüinos y búhos), con las demás viviendo en tu nido.",
  "Barra social con el chat centrado y botón «💬 Social» para frases y emoticonos.",
  "Sellos y misión del día, pesca en el estanque, carrera en la Plaza, tienda con ranuras de accesorios y música por zona."
];


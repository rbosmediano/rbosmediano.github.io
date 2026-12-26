"use strict";
/* Pio Island · datos: version del juego y registro de novedades
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Versión y novedades ----------
   El número de versión se ve en la entrada y en el menú, y el
   registro de cambios cuenta qué trae cada versión: así siempre
   sabes si tu navegador cargó la última o una guardada en caché. */
var VERSION = "3.2.5";
var VERSION_NAME = "¡Cada cosa en su sitio!";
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
var CHANGELOG = [
  { version: "3.2.5", date: "26 de diciembre de 2026", name: VERSION_NAME, items: [
    ["🧹 Orden por dentro", "La isla se ha ordenado por dentro: cada cosa vive ahora en su archivo y su carpeta (estilos, datos, arte de las salas, editor, minijuegos, red…), para que el juego se entienda y se cuide mejor. Por fuera, todo se juega igual que siempre."],
    ["🐣 Solo Pio Island", "La isla se llama Pio Island y nada más. Tu partida guardada se pasa sola a las claves nuevas sin perder nada, y seguirás viendo a los pollitos que aún jueguen con la versión anterior."]
  ] },
  { version: "3.2.4", date: "26 de diciembre de 2026", name: "¡Todo se mueve junto!", items: [
    ["🧲 Todo se mueve junto", "Si en el editor mueves, giras o cambias de tamaño un objeto con el que se puede interactuar, su interacción entera va con él: las puertas y edificios se tocan y se entra por su sitio nuevo, y lo mismo con los carteles de juegos, los catálogos, el atril de cuentos, el mostrador y la pizarra de la cafetería, el puesto de algodón, el tiovivo con su caballito, el barco con su capitán, los bancales del jardín, la mesa de misiones, las vitrinas y la estantería secreta. Y si eliminas el objeto, su interacción desaparece con él: nada de zonas invisibles en el sitio viejo. Los bancos ya sabían sentar en su sitio nuevo; ahora todo lo demás también sabe estar donde lo dejas."]
  ] },
  { version: "3.2.3", date: "26 de diciembre de 2026", name: "¡La Plaza, como la dejaste!", items: [
    ["🪑 Bancos que saben sentar", "La Plaza queda como la dejaste en el editor, para todo el mundo: árbol, bancos, farolas y llegadas en su nuevo sitio. Y sentarse reacciona donde esté el banco de verdad: si un banco, sofá, puff, tronco o tumbona se mueve o cambia de tamaño en el editor —o se añade uno nuevo—, tocarlo te lleva a su asiento nuevo y te sienta encima con las patitas hacia delante. Los bots también buscan asiento libre y caminan hasta él, y los demás pollitos se ven sentados en el mismo sitio."]
  ] },
  { version: "3.2.2", date: "26 de diciembre de 2026", name: "¡Cada elemento de la escena, a tu manera!", items: [
    ["🎨 Editor: cada elemento, independiente", "En el editor admin ya no hay bloques pegados: cada elemento de cada escena se toca, se arrastra, se gira y se escala por separado —una ventana, un pino, una nube, una alfombra, un cartel, un edificio…—. Y ahora también puedes eliminar cualquier elemento original con «🗑️ Eliminar elemento» y restaurarlo cuando quieras desde sus controles o desde el grupo «🗑️ Eliminados». Al quitar una pieza añadida por ti, puedes deshacerlo."],
    ["🖼️ Recuerdo en su marco", "La foto que cuelgas en la pared de tu nido se ve pequeña dentro de su marco, como debe ser, en vez de tapar la sala."],
    ["💻 Instalar en tu PC", "El botón «Instalar» de Ajustes abre el instalador de Chrome o Edge en PC para tener Pio Island como app, con su icono de pollito y ventana propia. En iPhone, esa misma opción te explica cómo añadirlo a la pantalla de inicio."]
  ] },
  { version: "3.2.1", date: "26 de diciembre de 2026", name: "¡Ahora sí: instala Pio Island en tu PC!", items: [
    ["💻 Instalar, arreglado", "El botón «Instalar» de Ajustes ahora sí funciona en Chrome y Edge en PC: Pio Island se instala como app, con su icono de pollito y ventana propia. En iPhone, esa misma opción te explica cómo añadirlo a la pantalla de inicio."]
  ] },
  { version: "3.2.0", date: "25 de diciembre de 2026", name: "¡Editor de escenas y patitas al sentarse!", items: [
    ["🎨 Editor de escenas", "Solo con el modo admin activo, en tu PioMóvil aparece la app Editor: toca y arrastra cualquier cosa de la sala —objetos, textura del suelo, edificios, fondo, cielo y decoración—, cambia su tamaño y su giro, y añade objetos, caminos, edificios y decoración nuevos. Se guarda en tu dispositivo y puedes restablecer un elemento, una sala o todo cuando quieras."],
    ["📤 Exportar e importar escena", "En el editor admin, «Exportar escena» crea un archivo JSON con todos tus cambios de todas las salas —objetos, suelo, cielo, fondo, carteles y respawns— para compartirlo o descargarlo y pasarlo por chat, y así dejarlo fijo en el juego al publicar. «Importar escena» elige ese archivo, te enseña qué trae y, si confirmas, lo aplica sustituyendo los cambios actuales del editor."],
    ["🪑 Sentarse con patitas", "Al sentarte se ven las plantas de las patitas hacia delante, lisas y balanceándose, con el cuerpo erguido y sin aplastar: en el suelo y en sillas, sofás y bancos. Los bancos, sofás y puffs que pongas con el editor también sirven para sentarse."],
    ["🪧 Carteles y respawns editables", "En el editor admin también puedes mover, girar, escalar y cambiar el texto de los carteles de lugares tocándolos y arrastrándolos: ENTRA, SALIR, los destinos laterales e inferiores (← TIOVIVO, TIENDAS →, PISTA HIELO ↓ y los de cada sala), el nombre de la sala y los carteles de juegos. También mover los puntos de respawn de entradas y salidas de cada sala: aparecen marcados en el suelo mientras editas y tu pollito llegará allí al entrar o salir. Mientras editas, tu pollito se queda quieto: los toques solo editan. Y fuera las dos líneas que se veían entre la pared y el suelo en las salas interiores."],
    ["✨ Isla más viva", "Pollitos con más detalle de plumas y el mechón y las aletas con vida en reposo; las nubes derivan, el sol gira despacito y los banderines se mecen en cada sala."],
    ["🐣 Tu pollito, permanente", "Al volver entras con tu pollito tal cual lo dejaste, sin volver a elegir color ni accesorios: la creación es solo la primera vez. La gorra, el lazo, la bufanda y las gafas de sol ya no son gratis al crear: están siempre en la tienda, más baratos que el resto de su tipo, y si ya tenías partida los conservas."],
    ["✨ En mantenimiento", "Cuando estemos actualizando la isla, al entrar verás a Muse, el pollito de la Plaza, sujetando su cartel de «En mantenimiento». Tu pollito y tu partida quedan a salvo: en cuanto terminemos, el juego vuelve como siempre."],
    ["🔋 Menos batería y menos calor", "La isla se ve igual, pero gasta menos: con una ventana abierta la sala de detrás se pausa, al ocultar la pestaña todo duerme, y en el móvil los efectos y los minijuegos van a un ritmo más ligero sin perder fluidez al moverte."],
    ["💻 Instala Pio Island en tu PC", "En Ajustes tienes el botón «Instalar»: con Chrome o Edge en PC, el juego se instala como app, con su icono de pollito y ventana propia. En iPhone, esa misma opción te explica cómo añadirlo a la pantalla de inicio."]
  ] },
  { version: "3.1.0", date: "23 de diciembre de 2026", name: "¡Phaser en los minijuegos y los casos!", items: [
    ["🎮 Minijuegos con Phaser", "Los once minijuegos se ven y se mueven como nunca: pesca, carrera, atrapa el maíz y desciende se dibujan con Phaser, y el resto gana partículas, focos, estelas, confeti y textos flotantes. Reglas, premios y récords, igual que siempre."],
    ["🕵️ Casos de cine", "Cada caso es una escena grande y viva —la granja al anochecer, el faro, la feria, la caja fuerte con láseres…— y tu agente camina hasta lo que tocas. Objetivo, libreta, mochila y acertijo caben en la misma pantalla, sin scroll, en móvil y escritorio."],
    ["✨ Feedback en todo", "Explosiones de estrellitas al acertar, sacudida al chocar, combo en llamas al bailar y confeti al ganar. Si un día Phaser no carga, el juego te avisa y sigues jugando como siempre."],
    ["📐 Encajados y nítidos", "Cada minijuego cabe entero en su ventana sin scroll y sin que nada se mueva al jugar o ganar: el podio y la sala de espera salen como una hoja sobre la escena. Casos y minijuegos se dibujan a resolución retina, sin borrosidad en el iPhone."],
    ["🐠 Cada pez, su dibujo", "Las 50 especies se distinguen de un vistazo al pescarlas y en el Bestiario: el pez payaso con sus franjas, la raya, el martillo, la anguila, el pez luna, el unicornio con su cuerno… y su nombre al saltar del agua."],
    ["🔒 Tu nombre, fijo", "El nombre se elige al crear tu partida y ya no se puede cambiar en «Mi pollito». Y en Ajustes, el botón ahora dice «Salir al menú»."]
  ] },
  { version: "3.0.0", date: "23 de diciembre de 2026", name: "Casos escape room en la Agencia Pío", items: [
    ["🕵️ Casos point & click", "Los casos de la Agencia Pío son ahora un juego totalmente distinto: escenas tocables tipo escape room. Examina objetos, guarda pistas y herramientas en tu mochila, úsalas donde encajen y resuelve acertijos cada vez más difíciles: códigos, secuencias, órdenes, ruedas y paneles de luces."],
    ["🚪 Salir sin guardar", "Cada caso tiene su botón Salir: si te vas, el progreso del caso no se guarda y al volver empiezas de cero. La recompensa solo se gana al completar el caso entero."],
    ["📚 Tres casos nuevos", "El libro que susurra, El reloj sin campana y La gran caja fuerte, la prueba final de la Agencia. Ya son 9 casos, cada uno con su premio de agente y su insignia en tu álbum de sellos."],
    ["🏆 Vitrinas completas", "Las vitrinas de la base y la de la mesa de misiones enseñan ahora los 9 premios: los conseguidos a todo color y los que te faltan tras el cristal."],
    ["🧹 Orden por dentro", "Limpieza y refactor interno: fuera código que ya no se usaba y cada cosa en su sitio, sin tocar tus objetos, tu partida guardada ni el multijugador."]
  ] },
  { version: "2.29.0", date: "23 de diciembre de 2026", name: "Niveles, Bestiario y ¡a volar!", items: [
    ["⭐ Mi carrera y niveles", "Gana experiencia jugando y sube hasta el nivel 50: la barra de Mi carrera te enseña tu progreso hasta el próximo nivel y cuánta XP te falta, y al ganar experiencia verás flotando cuánta has ganado. Cada 2 niveles hay una recompensa exclusiva con su etiqueta ⭐ Niveles, también en tu vestuario y en los catálogos. ¡Al 50, el unicornio!"],
    ["🐠 Bestiario de 50 peces", "En el estanque pican 50 especies: comunes, raras, épicas y legendarias. Tu álbum vive en la app Bestiario, con la silueta de los que te faltan. La bota vieja sigue de invitada especial."],
    ["🎪 ¡Vuela, mascota!", "Nuevo juego en el Parque: apunta el cañón siguiendo los puntos de la trayectoria, ojo al viento, y lanza a tu mascota por los anillos de maíz. Hay anillo dorado que vale 25, diana en el centro del pajar, estela de estrellitas y récord de puntos."],
    ["🎮 Juegos sin dificultades", "Pesca y Desciende ya no tienen fácil, normal y difícil: se juegan de una sola forma, bien equilibrada. Y los carteles de los minijuegos en todas las salas son más pequeños y discretos, sin tapar el escenario."],
    ["🗺️ Mapa, caminos y playa", "Mapa pulido y profesional, cada salida con su cartel en la sala y sin botones marrones. Tu pollito rodea farolas, árboles y objetos sin atascarse, la Playa está ordenada y sin farola en la arena, y tu nido está más apartado en el mapa, junto al conjunto de nidos de los jugadores conectados."],
    ["🕵️ Agencia Pío", "Tres casos nuevos con premios de agente y vitrinas donde ver el premio de cada caso: los conseguidos y los que te faltan."],
    ["📱 PioMóvil en dos páginas", "Desliza y aparece la segunda página de apps, bien alineada. Nuevas apps Misiones, Bestiario y Postales; Sellos se queda solo con los sellos, Amigos solo con tus amigos y Salir vive dentro de Ajustes."],
    ["📸 Fotos y recuerdos", "Haz fotos en cualquier lugar, con los pollitos que haya, para tu pared de recuerdos. Solo un recuerdo del álbum puede estar colgado a la vez, y al decorar los objetos de suelo ya no se pegan a la pared."]
  ] },
  { version: "2.28.0", date: "23 de diciembre de 2026", name: "Mejoras visuales", items: [
    ["✨ Mejoras visuales", "Mejoras visuales en escenarios, mapa y nidos."]
  ] },
  { version: "2.27.0", date: "23 de diciembre de 2026", name: "El código de la Agencia Pío", items: [
    ["🕵️ El código de los 4 dibujos", "Para entrar por primera vez en la Agencia Pío hay que buscar 4 dibujos escondidos por la isla y ponerlos en la estantería del Refugio. Muse, en la Plaza, te da pistas."],
    ["🏔️ Refugio escondido", "Ya no sale en el mapa: se entra por la Montaña."]
  ] },
  { version: "2.26.0", date: "23 de diciembre de 2026", name: "El Refugio, la Agencia Pío y tu jardín", items: [
    ["🏔️ El Refugio", "Cabaña acogedora en la Montaña. También está en el mapa."],
    ["🕵️ Un secreto en el Refugio", "Busca la entrada escondida… si te atreves."],
    ["⭐ Hazte agente", "Supera la prueba de Muse y gana tu placa y tus gafas."],
    ["📁 Misiones con historia", "Testigos, pistas y puzles. Premios solo de agentes."],
    ["🎖️ Rangos de agente", "Sube de rango y luce tu insignia en tu tarjeta."],
    ["🌱 Tu jardín de verdad", "Botón Jardín y sales al momento. Catálogo e inventario solo de jardín, objetos que se mueven como dentro y cultivo a un clic: plantar, regar con su regadera y cosechar."]
  ] },
  { version: "2.25.0", date: "23 de diciembre de 2026", name: "Palacios con relieve y playa de verdad", items: [
    ["👑 Palacios con segunda planta", "Sube las escaleras y pasea por la segunda planta."],
    ["🏖️ Playa y muelle", "Camina por la orilla con onditas. Al muelle, por la izquierda."],
    ["⛵ Barco vintage", "Velero con Capitán Brisa y tienda de tres objetos."],
    ["🌱 Jardín trasero", "Planta y decora detrás de tu nido."],
    ["✨ Mejoras visuales", "Objetos, lugares y vallas más claros y bonitos."]
  ] },
  { version: "2.24.0", date: "23 de diciembre de 2026", name: "Salas en tercera persona y Playa con muelle", items: [
    ["📱 Bien adaptado en tu móvil", "Los fondos ya no se estiran en vertical: cada sala conserva su proporción y todo queda a escala de tu pollito. PioMóvil, Social, el jardín y los catálogos no se cortan ni se solapan, en los catálogos cada objeto se ve solo y claro, y deslizar hacia abajo ya no recarga el juego."],
    ["🧊 Salas en tercera persona", "Suelo en cono ocupando todo el escenario y fondo, paredes, puertas, muebles y decoración alineados con ese límite en todas las salas: nada fuera ni desplazado, en móvil y escritorio. Las salidas se ven claras: franja y flechas solo en el borde de fuera, y en las salas con puerta se sale solo por su SALIR."],
    ["✨ Muse pasea por la Plaza", "Ya no espera quieto: camina por la Plaza central, saluda y al tocarlo se para a darte un consejo distinto cada vez."],
    ["🌅 Día y noche de verdad", "Amanecer, atardecer y noche con sombras según la hora, farolas y ventanas encendidas y aurora azulada desde las 22:00."],
    ["🐾 Huellas y resbalones", "Dejas huellas en la nieve, en el hielo resbalas un pelín si giras en seco y el estanque y la pista brillan con reflejos."],
    ["🔔 La isla reacciona", "Toca la campana de la Plaza, el muñeco de nieve, un pino o una farola y mira qué pasa."],
    ["📸 Foto de grupo y modo foto", "En Social: foto de grupo en la Plaza que se guarda dibujada en tu pared de recuerdos, con todos los que salís, y modo foto sin interfaz para tus capturas."],
    ["🌱 Jardín y recuerdos", "En tu nido: planta maíz, riégalo y cosecha +12 maíces por mazorca. Y tu pared de recuerdos con tus fotos."],
    ["⭐ Amigos que llegan", "Aviso suave cuando un amigo entra en la isla, saludos al encontrarse y frases nuevas en Social."],
    ["🏖️ Playa rediseñada y Muelle nuevo", "La Playa, a la derecha de las tiendas, tiene chiringuito de helados, toallas y pelota. Pegado a ella, caminando por el borde derecho, está el Muelle, un escenario propio con tarima de madera, farol y salvavidas. Mapa rediseñado con sus pines."],
    ["⛵ Barco visitante", "Atraca en el Muelle a las 10:00, 13:00, 17:00 y 20:00. El Capitán Brisa trae tres ofertas con un 30% de descuento."],
    ["🔔 El reloj da las horas", "La torre de la Plaza suena con campanadas suaves a cada hora en punto."],
    ["👟 ¡Zapatos!", "Hueco «Pies» con siete pares en la Tienda. En «Mi pollito», «Mascota» sube encima del personaje y «Pies» ocupa su sitio anterior."],
    ["🖐️ Manos bien agarradas", "Lo que llevas en la aleta se sujeta con la manita visible y se mueve contigo de frente, de espaldas, caminando, bailando y sentado."],
    ["🪶 Plumas con pollito entero", "En «Mi pollito» → «Plumas», cada tarjeta enseña tu pollito entero con ese color y tu ropa puesta."],
    ["🗑️ Recuerdos a tu gusto", "En tu nido puedes eliminar fotos de tu pared de recuerdos, con confirmación. Los visitantes no pueden borrar nada."]
  ] },
  { version: "2.23.0", date: "23 de diciembre de 2026", name: "Volumen en toda la isla, mascotas nuevas y Muse en la Plaza", items: [
    ["✨ Muse en la Plaza", "Un pollito especial con placa dorada: tócalo y te da un consejo distinto cada vez."],
    ["🪑 Sentarse de verdad", "Cuerpo apoyado, patitas colgando y balanceándose, y levantarse con muelle."],
    ["🐣 Volumen en toda la isla", "El mismo «un poco 3D» del pollito en ropa, objetos, muebles, mascotas y escenarios."],
    ["👕 Ropa a tu medida", "Cada prenda sigue tu silueta sin tapar barriga ni aletas."],
    ["🐾 Mascotas rediseñadas", "Perro, gato, pingüino y búho con volumen y accesorios mejor ajustados."],
    ["🎮 Minijuegos renovados", "Los once, más bonitos y suaves. Reglas y premios igual."]
  ] },
  { version: "2.22.1", date: "22 de diciembre de 2026", name: "El aletitas: nuevo pollito y todo más suave", items: [
    ["✨ Todo más suave", "La isla se mueve con mantequilla: tu pollito, los bots, los demás jugadores y las mascotas arrancan, giran y frenan sin tirones; caminar, bailar, saludar y sentarse tienen rebote elástico; en reposo los pollitos respiran y parpadean; el tiovivo arranca y frena poco a poco con los caballitos de perfil en los lados; nieva en todo el exterior con viento a rachas; cambiar de sala entra con un fundido y las ventanas se abren con un muelle suave. Y rinde mejor en el móvil: ya no se redibuja el pollito a cada paso."],
    ["🐣 Nuevo pollito: El aletitas", "Tu pollito estrena diseño en toda la isla: redondo y de silueta clara, ojos grandes, barriga amplia, dos plumas cruzadas en la coronilla y aletas largas como manitas que se ven siempre, de frente y de espaldas. Tu ropa, tus colores y tu partida siguen igual: todo se ajusta al cuerpo nuevo."],
    ["🐣 Tarjeta de jugador", "Todos los botones van juntos en un mismo bloque, bien ajustados: Saludar, Confeti y Silenciar arriba, y Amigo, Enviar postal y Visitar su nido justo debajo. La tarjeta cabe entera sin que se corte nada por abajo, en móvil y en escritorio."],
    ["🏠 Nido de un amigo", "Al visitar el nido de otro pollito se ve su nido de verdad: su estilo (también los de lujo y especiales), sus muebles, sus colores y sus mascotas en casa. Si su nido es privado y sois amigos, entras con su llave y se sigue viendo entero; si no sois amigos, te avisa y no entras."]
  ] },
  { version: "2.22.0", date: "22 de diciembre de 2026", name: "Insignia ADMIN y Volver en Ajustes", items: [
    ["🛡️ Insignia ADMIN", "Con el modo admin activo, tu insignia se ve bonita y bien puesta en «Mi pollito» y también en tu tarjeta de jugador cuando otro pollito la mira. Al desactivar el modo admin, la insignia desaparece también para los demás."],
    ["⚙️ Ajustes con Volver", "La app Ajustes lleva su botón ← Volver como las demás apps del PioMóvil, sin perder su ✕."]
  ] },
  { version: "2.21.0", date: "22 de diciembre de 2026", name: "Eventos en tu PioMóvil y tiovivo en su corro", items: [
    ["🎆 App Eventos", "Los eventos de la isla tienen su app en el PioMóvil: nieve fuerte, fuegos a las 21:00, aurora desde las 22:00 y la temporada del mes, con lo que está pasando ahora. Ya no tapan la sala."],
    ["🐾 Tu mascota, tocándola", "«Mi mascota» ya no es una app del PioMóvil: se abre tocando a tu mascota cuando te sigue, sin botón Volver."],
    ["🎠 Tiovivo en su corro", "Los caballitos giran siempre dentro del tiovivo, sin salirse, y al subir vas montado en el tuyo, bien puesto. El tiovivo se corre un poco a la izquierda."],
    ["🍭 Algodón en su puesto", "El puesto va al lado del tiovivo y tu pollito camina hasta delante del mostrador para comérselo ahí, no junto al banco."],
    ["🐣 Tarjeta de jugador", "Saludar, Confeti y Silenciar, tres botones iguales y bien puestos, y la tarjeta cabe entera sin scroll."],
    ["🛍️ Tienda de ropa", "Fuera el banco: ahora hay un perchero con prendas y su espejo. Y el catálogo, más claro: un solo botón rosa de «Ropa de temporada», lo de siempre en azul por partes y un índice que cabe sin cortarse."],
    ["🏠 Nidos de lujo", "Al tocar el piano, la fuente, el acuario, el telescopio o el planeta, tu pollito camina hasta delante de ese objeto y ahí interactúa."]
  ] },
  { version: "2.20.0", date: "22 de diciembre de 2026", name: "Tarjeta compacta, catálogo ordenado y nidos DE LUJO vivos", items: [
    ["🐣 Tarjeta de jugador", "Más compacta y bonita: Saludar, Confeti y Silenciar van junto al pollito, sin bajar hasta el final."],
    ["🛍️ Catálogo ordenado", "Lo de temporada y lo de siempre, separados y por partes, con un índice tras la portada para saltar a cada sección."],
    ["🪶 Plumas nuevas", "Turquesa, coral, esmeralda, frambuesa, medianoche y perla en la Tienda."],
    ["🍭 Algodón de azúcar", "El puesto se muda a la derecha del Tiovivo y se toca justo en el puesto."],
    ["👑 Nidos DE LUJO vivos", "Acuario y tobogán de hielo, piano y fuente dorada, telescopio y planeta en órbita: tócalos y pasan cosas."],
    ["🪽 Alas completas", "De espaldas, las alas se despliegan enteras sobre tu espalda, como alas de verdad."],
    ["🎠 Tiovivo de verdad", "Todos los caballitos giran contigo en el mismo corro, botando al compás."],
    ["🐾 Mi mascota", "Tocando a tu mascota se abre sin botón Volver, solo su ✕; desde el PioMóvil lleva su ← Volver como las demás apps."],
    ["✨ Mejoras de interfaz", "Puerta del nido bien ajustada y Ajustes más limpios."]
  ] },
  { version: "2.19.0", date: "22 de diciembre de 2026", name: "Catálogo semanal, nidos nuevos y perfiles sociales", items: [
    ["🛍️ Catálogo semanal", "Solo lo que hay en stock esta semana, varios objetos de cada parte de tu pollito y ordenado por partes. El lunes cambia."],
    ["🎧 Auriculares en la cabeza", "Ya no van al cuello: se ponen en la cabeza, bien ajustados. Si ya los tenías, siguen siendo tuyos."],
    ["🪽 Alas de verdad", "De espaldas, las alas se ven completas y desplegadas."],
    ["📅 Temporada única", "Cada mes trae objetos propios, no los mismos con otro color. Fuera de su mes no se ven, salvo lo que ya es tuyo."],
    ["🏠 Nidos nuevos", "Dos nidos DE LUJO espectaculares y dos ESPECIALES con texturas nuevas. Todos los nidos tienen puerta a la Plaza."],
    ["🐾 Tu mascota", "Acariciarla funciona, la pelota es una pelota de verdad y tocar a tu mascota abre su app."],
    ["🎠 Tiovivo y algodón de azúcar", "Montas en tu caballito de verdad y el puesto nuevo vende algodón de azúcar para comer."],
    ["🎵 Música suave", "Música más bajita y variada, con interruptores separados para Música y Sonidos en Ajustes."],
    ["🐣 Perfiles sociales", "Tu pollito y los demás enseñan su fecha, amigos, sellos, mascota y nido. Toca una parte para ver su ropa y tócala otra vez para cerrarla."]
  ] },
  { version: "2.18.0", date: "22 de diciembre de 2026", name: "Navidad en la isla, tiovivo y a caminar", items: [
    ["🎄 Navidad en casa", "Alfombra roja y dorada, árbol, mesa para 6, belén y calcetín en el catálogo del hogar. Solo en diciembre."],
    ["👗 Ropa de Navidad", "Diademas de reno y muérdago, vestidos, traje y pajaritas en la Tienda. Solo en diciembre."],
    ["📿 Cuello nuevo", "Cadenas, collares y auriculares para combinar con todo."],
    ["🔄 Rotación semanal", "La ropa permanente del cuerpo cambia de stock cada semana. Lo tuyo sigue siendo tuyo."],
    ["📖 Catálogos claros", "Lo de temporada y lo de siempre se distinguen de un vistazo, también en el móvil."],
    ["🎠 Tiovivo", "Lugar nuevo entre el Parque y la Plaza: toca el tiovivo y da una vuelta en tu caballito."],
    ["🎄 Árbol de la Plaza", "Un árbol de Navidad grande y bonito preside la Plaza central."],
    ["🚶 A caminar", "Sin botones de viaje: camina hasta el borde izquierdo o derecho y pasas al lugar vecino. El camino del Parque sube al Bosque y el caminito del Bosque baja al Parque."],
    ["🚪 Entrar por la puerta", "Toca una tienda, la Cafetería o la Discoteca y tu pollito caminará hasta la entrada para entrar, sin saltos. Al salir, igual de suave."],
    ["☕ Cafetería nueva", "La puerta está donde estaba la chimenea, con una sola ventana y todo corrido hacia el lado. Solo se entra por la puerta."],
    ["🏔️ Desciende por la montaña", "Tu pollito arriba y la montaña subiendo hacia ti, con las líneas de la ladera en vertical: esquiva pinos y muñecos de nieve de verdad y agarra maíces."],
    ["🧁 Servir muffins", "Cola de clientes con paciencia, pedidos dobles, combos con segundos extra y pedidos dorados."],
    ["⚙️ App Ajustes", "Fuera «Animaciones»: una sola opción de animaciones, accesibilidad y copia de seguridad viven en Ajustes. «Mi pollito» es solo tu vestuario."],
    ["🐾 Tu mascota, con tus manos", "Báñala con la esponja, dale su galletita, acaríciala y juega con la pelota pasándole el dedo por encima."],
    ["🏁 Carrera de mascotas", "Pista de verdad: salida, calles, avance y meta con tu mascota corriendo. En el Parque la encontrarás en el cartel MASCOTAS, junto al camino."],
    ["✨ Mejoras de interfaz", "Botones de catálogo grandes y sin cortes en el móvil."]
  ] },
  { version: "2.17.0", date: "22 de diciembre de 2026", name: "Baile al compás, mascotas mimadas y mucho más", items: [
    ["🪩 Baile al compás", "Las flechas llegan justo con la música. Canción más suave."],
    ["🚀 Saltos con reto", "Plataformas más difíciles al subir. Saltas con tu pollito y tu ropa."],
    ["🏎️ Coches", "Conduces con tu pollito. Sin gasolina, el coche se para y termina."],
    ["🎒 Mochilas", "De espaldas, la mochila se ve en la espalda."],
    ["🐾 Novedades para tu mascota", "Comer, bañarse, jugar, dormir y medidores de cuidados."],
    ["🎯 Vida en la isla", "Misión semanal, álbum de peces, eventos con hora en Novedades y cuentos nuevos."],
    ["🧁 Minijuegos nuevos", "Servir muffins contra reloj y carrera de mascotas."],
    ["🎣 Dificultad", "Pesca y Trineo con nivel fácil, normal y difícil."],
    ["🏠 Tu nido", "Libro de visitas y nido público o solo para amigos."],
    ["💾 Tu partida", "Copia de seguridad para exportar e importar en «Mi pollito»."],
    ["♿ Accesibilidad", "Texto grande, menos animaciones y vibración al tocar."],
    ["✨ Mejoras de interfaz", "Botones y ventanas más claros."],
    ["🎮 Mejoras de jugabilidad", "Premios y récords una sola vez por partida."]
  ] },
  { version: "2.16.0", date: "17 de diciembre de 2026", name: "Puertas ENTRA, tiendas por dentro y saltos en coche", items: [
    ["📱 Salas sin estirar en el móvil", "los fondos de Cafetería, Faro y demás salas conservan en el móvil las proporciones del navegador: ventanas, chimeneas y puertas ya no se estiran en vertical y el suelo se aprovecha para caminar sin deformar el escenario."],
    ["🚪 Puertas que se entienden", "todas las salas a las que se entra (Tienda, Mascotas, Cafetería, Biblioteca, Discoteca y Faro) llevan un letrerito brillante ENTRA en la puerta, y dentro la salida dice SALIR. La Discoteca ya tiene su puerta visible para volver a la Plaza central."],
    ["🛍️ Tienda y Mascotas por dentro", "salas nuevas: entra tocando el edificio en la Plaza de tiendas y dentro toca el catálogo para hojearlo. Delante de las tiendas ya no hay puestos tapando las fachadas, sino maceteros de flores y farolas. En el Mapa ya no hay chinchetas de Tienda, Mascotas, Biblioteca ni Discoteca: se llega desde su plaza."],
    ["🐾 Accesorios para tu mascota", "en la Tienda de mascotas hay un segundo catálogo con lazos, gorras, gafas, bufandas, coronas y más. Cada mascota lleva un solo accesorio, se ve siguiéndote y en tu nido, y los demás jugadores también lo ven."],
    ["📅 Temporada para cuerpo, manos y espalda", "el catálogo mensual trae ahora seis objetos: los tres de siempre y tres nuevos para las partes nuevas del pollito, un jersey, una estrella brillante para la aleta y unas alas, con los colores de cada mes."],
    ["🏎️ Coches con salto y obstáculos", "Coches de montaña se ve más ancho y llena su ventana: salta con ↑, W, Espacio o el botón Salto para agarrar las monedas altas y pasar rocas, conos y cajas. Las montañas son más suaves y uniformes."],
    ["🚀 Saltos a pantalla completa", "Saltos a la galaxia llena su ventana como la Carrera de la pista de hielo, sin huecos en móvil ni en escritorio."],
    ["⛸️ Pista de hielo despejada", "fuera el banco de la pista y el cartel CARRERA se ha ido más atrás, junto a los pinos."],
    ["🌐 Compatible con versiones antiguas", "quien aún no haya actualizado no se rompe: no verá las salas nuevas ni los accesorios de mascota hasta actualizar, y tu partida guardada se queda como está."]
  ] },
  { version: "2.15.0", date: "17 de diciembre de 2026", name: "Café con calma, asientos, coches y saltos al cielo", items: [
    ["📚 Cuentos todos iguales", "la ventana de los cuentos de la Biblioteca ya no cambia de tamaño según el cuento: estantería, página y botones ocupan siempre el mismo sitio en móvil, escritorio y ventana baja, sin huecos ni cortes."],
    ["🪑 Muebles a tu altura", "los sprites de los escenarios se han ajustado para no estirarse entre navegador y móvil, y sillas, sofás, mesas, estanterías y mostradores guardan la misma escala respecto a tu pollito, también al fondo y en primer plano. La ropa del cuerpo se ha vuelto a ceñir al torso, con mangas cortas en el arranque de las aletas, de frente, de espaldas y sentado."],
    ["☕ Pide en la Cafetería", "toca la pizarra del menú o el mostrador, elige café con leche, chocolate, muffin de maíz o tarta de nieve por unos pocos maíces y tu pollito se lo tomará con su animación. Toca una silla, un sofá, un banco o un puff para sentarte encima; toca el suelo para levantarte."],
    ["🏎️ Pista de carreras y Coches de montaña", "sitio nuevo tras la Granja, con su chincheta en el Mapa: conduce en solitario subiendo y bajando montañas, recoge monedas y bidones y vigila la gasolina. Acelera y frena con los pedales o con ← →; llegar lejos da 20 ₥ o más y tu récord de distancia se guarda."],
    ["🚀 Saltos a la galaxia", "junto al Faro, rebota de plataforma en plataforma hasta llegar a la galaxia: muévete de lado a lado con el dedo, los botones o ← →, y si te caes pierdes. Llegar arriba da 35 ₥ y tu récord de altura se guarda."],
    ["🗺️ Mapa con pines pequeños", "las chinchetas del Mapa son más pequeñas, las etiquetas se leen sin solaparse y la nueva Pista de carreras tiene su sitio en el dibujo, en vertical y en apaisado."],
    ["🌐 Compatible con versiones antiguas", "quien aún no haya actualizado no se rompe: simplemente no verá la Pista de carreras ni los juegos nuevos hasta actualizar, y tu partida guardada se queda como está."]
  ] },
  { version: "2.14.0", date: "17 de diciembre de 2026", name: "Ropa a medida, manos graciosas y la Biblioteca", items: [
    ["👕 Ropa rediseñada a medida", "cada prenda del cuerpo se ha vuelto a dibujar siguiendo la curva del pollito: escote bajo el pico, mangas en el arranque de las aletas, dobladillo pegado a la barriga y detalles de frente y de espaldas. Ya no flota ni tapa las aletas, quieto, caminando, bailando o sentado."],
    ["🖐️ Sección Manos", "hueco nuevo para llevar cosas graciosas en la aleta: helado de maíz, globo rojo, libro de cuentos, espada pirata, cazamariposas, escudo de pollito y varita mágica. Están en su sección de la tienda y en «Mi pollito», se combinan con todo lo demás, se mueven contigo al saludar y bailar, y los demás jugadores los ven. El sello «Look completo» ahora pide las 6 ranuras."],
    ["⭐ Votos pequeños arriba", "al visitar el nido de otro jugador, su puntuación y su número de votos se ven en una cajita pequeña en la esquina superior derecha, sin textos de más. Las estrellitas para votar una sola vez quedan discretas justo debajo."],
    ["📚 La Biblioteca, entrable", "toca el edificio de la Biblioteca en la Plaza central y entra: estanterías llenas de libros, chimenea, sillones, ventanal nevado, música tranquila y pollitos leyendo. Toca el atril de cuentos para abrir historietas cortas de la isla, y busca su chincheta nueva en el Mapa. Leer tu primer cuento da el sello «¡A leer!»."],
    ["🌐 Compatible con versiones antiguas", "quien aún no haya actualizado no se rompe: verá tu pollito con el accesorio principal de siempre y simplemente no verá lo de las manos ni podrá entrar en la Biblioteca hasta actualizar."]
  ] },
  { version: "2.13.0", date: "17 de diciembre de 2026", name: "Ropa para el cuerpo, más espalda y modo admin", items: [
    ["👕 Ropa para el cuerpo", "sección nueva en la tienda y en «Mi pollito»: camiseta de rayas, jersey de lana, sudadera con capucha, vestido de fiesta, chaqueta vaquera y traje elegante. La ropa se ve puesta en todas las salas, en tu tarjeta de jugador y la ven los demás jugadores; se combina con gorra, gafas, bufanda y lo de la espalda sin quitarte nada."],
    ["🎒 Más objetos de espalda", "además de la mochila aventurera de siempre: mochila de maíz, mochila cohete, alas de mariposa, capa de héroe y alas de ángel, cada una en su página de la sección de espalda del catálogo. De frente asoman por los lados y de espaldas se ven enteras."],
    ["🐣 Vestidor con cuerpo", "al tocar tu pollito hay un botón nuevo, «Cuerpo», junto a cabeza, ojos, cuello, espalda, plumas y mascota. Comprar equipa la prenda en su hueco al momento, como el resto, y el sello «Look completo» ahora pide llevar algo en las 5 ranuras a la vez."],
    ["🌐 Compatible con versiones antiguas", "quien aún no haya actualizado no se rompe: verá tu pollito con el accesorio principal de siempre y simplemente no verá la ropa ni los objetos nuevos de espalda hasta actualizar."]
  ] },
  { version: "2.12.1", date: "17 de diciembre de 2026", name: "Trineo y memoria encajados, música en el móvil y amistad mutua", items: [
    ["🛷 Trineo y Memoria bien encajados", "la Bajada en trineo y la Memoria de la isla ya llenan bien su ventana en escritorio y en móvil, sin huecos, sin cortes y sin scroll: la escena del trineo ocupa todo su sitio y el tablero de la Memoria conserva su forma sin deformar las cartas, también con la sala de espera abierta."],
    ["🔇 Silenciar en su hueco", "en la tarjeta de jugador, el botón «Silenciar» ya no queda abajo del todo: ocupa el hueco libre junto a «Enviar postal» y la tarjeta queda compacta y bien puesta."],
    ["🎵 Música en el móvil", "en iPhone la música por zona arranca de verdad al entrar: el sonido se desbloquea con el primer toque, se reanuda al volver a la pestaña y suena aunque tengas el interruptor de silencio puesto, como en cualquier juego."],
    ["⌨️ Teclado que no se cierra", "al escribir en el chat en móvil, el teclado ya no desaparece solo: se queda abierto mientras escribes, con la caja visible encima y la escena sin encoger, y solo se cierra al enviar o al tocar fuera."],
    ["⭐ Quitar amigos, mutuo", "si quitas a un amigo de tu lista, se le avisa por el relevo y también desapareces de la suya, igual que la amistad es mutua al aceptarse. Si no está en la isla, el aviso queda guardado y se entrega en cuanto coincidan los dos en línea; hasta ese momento seguirás en su lista, porque el relevo no guarda avisos para quien está fuera. Con versiones antiguas el aviso no llega hasta que actualicen."],
    ["🗺️ Mapa esparcido", "los lugares del Mapa están más separados y repartidos por toda la isla, aprovechando mejor el dibujo: chinchetas y etiquetas sin pegarse ni solaparse en móvil ni en escritorio, con tu «Estás aquí» bien claro."],
    ["🏠 Estrellitas con recuento", "al votar un nido se ve su media y su número de votos, en la lista de nidos y al visitarlo, y no se puede volver a votar: tu voto queda marcado y bloqueado también tras recargar. Los votos se comparten por el relevo entre quienes coinciden en la isla, así que el recuento es el que ha llegado a tu dispositivo: si el dueño o algún votante no ha coincidido contigo, puede faltar algún voto hasta que os encontréis. Tus notas de antes cuentan como tu voto."]
  ] },
  { version: "2.12.0", date: "17 de diciembre de 2026", name: "Escritorio a lo grande, escondite para 4 y faro entrable", items: [
    ["🪟 Escritorio a lo grande", "en navegador, las ventanas de los minijuegos y los catálogos aprovechan bien la pantalla: el juego llena su ventana sin grandes huecos vacíos arriba y abajo. Y al jugar contra bots o en solitario, la búsqueda de partida en línea desaparece de verdad y solo se ve tu partida."],
    ["🌲 Escondite para 4", "el Escondite se rediseña como un claro del bosque nevado con pinos, roca, tienda, cabaña y farola. Juegan hasta 4 pollitos entre jugadores y bots: en cada ronda solo uno busca y tiene que encontrar a todos los demás. Sin jugadores, te acompañan 3 bots."],
    ["⭐ Amistad con permiso", "añadir a un amigo ya no es de un solo lado: le llega una petición clara para aceptar o rechazar. Si la acepta, aparecéis en la lista de los dos; si la rechaza, no. Tu petición queda como pendiente hasta que responda, sin duplicados ni spam. Los pollitos del barrio siguen sin poder ser amigos, y tu lista guardada de antes se queda como está."],
    ["🏠 Nidos de la isla", "en la app Amigos hay una lista pequeña con los nidos de todos los jugadores conectados: entra a visitarlos y ponles estrellitas. Tu calificación es tu nota personal y se guarda solo en este dispositivo, no se publica en la isla. El botón de dejar una postal en un nido visitado baja a una esquina, discreto, sin tapar la sala."],
    ["🗼 Dentro del Faro", "ya se puede entrar al Faro tocando la puerta de la torre: dentro hay mirador panorámico al mar y a la isla, la lente brillante, escalera de caracol y el rincón del farero."],
    ["🗺️ Mapa con aire", "las chinchetas del Mapa ya no están pegadas: etiquetas cortas, «Estás aquí» como insignia sin empujar a los vecinos y cada dibujo en su sitio."],
    ["⌨️ Teclado sin encoger", "en móvil, al escribir en el chat la escena mantiene su tamaño: solo la caja de chat sube por encima del teclado, sin hacer pequeño ni deformar el juego."],
    ["🏰 Colores de lujo", "con el Palacio de hielo o el Nido aurora puestos, los colores gratis de pared y suelo del catálogo aparecen desactivados, porque los nidos de lujo ya tienen sus colores especiales. Al volver al Nido clásico se pueden escoger otra vez, con tus colores conservados."]
  ] },
  { version: "2.11.2", date: "17 de diciembre de 2026", name: "Depuración: minijuegos en línea arreglados", items: [
    ["🌐 Minijuegos en línea, por fin", "había un error escondido: al abrir la Carrera, la Memoria, el Concurso de baile o el Escondite, tu «busco rival» se descartaba por el camino y nunca se emparejaba nadie, aunque hubiera otro pollito esperando en la misma sala. Ya está arreglado: si otro jugador abre el mismo juego, os encontráis en la sala de espera y la partida empieza."],
    ["🧹 Depuración general", "repaso completo de la isla: los mensajes raros que lleguen por el relevo ya no dan errores, el saldo de «Mi mascota» se actualiza al momento, la misión de visitar zonas cuenta también el Faro, la Montaña, la Granja y el Bosque, los títulos de las apps del PioMóvil ya no se cortan («Minijue…») y en la pizarra de la Cafetería se lee el menú entero. Tu partida guardada no cambia."]
  ] },
  { version: "2.11.1", date: "17 de diciembre de 2026", name: "App Juegos en una sola columna", items: [
    ["🎮 Juegos bien puestos", "la app Juegos del PioMóvil ya no aprieta los 7 juegos en dos columnas con los títulos cortados: van en una sola columna, con el nombre completo, la descripción y tu récord en cada tarjeta, y la ventana hace scroll con una barra fina si no caben. Los minijuegos y sus salas de espera siguen cabiendo sin scroll, como hasta ahora."]
  ] },
  { version: "2.11.0", date: "17 de diciembre de 2026", name: "Cuatro sitios nuevos: Faro, Montaña, Granja y Bosque", items: [
    ["🗼 El Faro", "sitio nuevo al oeste de la isla, con su chincheta en el Mapa: una terraza-mirador con telescopio para ver el mar, la aurora de noche y los fuegos de las 21:00 como en ningún sitio. Tiene sello propio, música tranquila y a Marina paseando por allí. Se llega desde la Montaña o tocando su chincheta."],
    ["🏔️ La Montaña y el trineo", "pico nevado con refugio y pista de bajada, entre el Faro y la pista de hielo. Juego nuevo, Bajada en trineo: baja esquivando pinos, rocas y muñecos con el dedo, los botones o ← →, agarra maíces y llega a la meta para ganar 20 ₥ o más. Se entra solo por su cartel TRINEO y tiene sello y misión."],
    ["🌽 La Granja", "granero rojo, silo, espantapájaros y maizal, tras la Cafetería (de ahí salen los muffins). Atrapa el maíz se muda aquí, a su maizal de verdad: se entra por la tablilla MAÍZ. Tula pasea por la granja con su mascota."],
    ["🌲 Bosque nevado y Escondite", "bosque de pinos con fogata y tienda de campaña, entre la pista de hielo y el Parque. Juego nuevo, Escondite 1 contra 1 en línea con sala de espera: una ronda te escondes y otra buscas con 3 intentos y pistas de frío o caliente. Ganar da 30 ₥; sin rival, juegas contra un bot. Se entra solo por su cartel ESCONDITE."],
    ["🏁 Carrera junto a la pista", "la Carrera se muda de la Plaza a un lado de la pista de hielo, con su línea de salida a cuadros y su cartel CARRERA. La Plaza queda para la fuente, la Biblioteca y la Discoteca."],
    ["👆 Solo edificios y carteles", "para abrir la Tienda, las Mascotas o entrar a la Cafetería hay que tocar el edificio mismo: el puesto, la casita y la mesa de delante ya no disparan nada, solo hacen caminar a tu pollito. Y a cada minijuego se entra solo por su cartel: tocar el estanque, la pista o el maizal solo camina."],
    ["✕ Sin botón Volver", "los minijuegos ya no llevan botón «← Volver», que no volvía a ningún sitio: se cierran con su ✕. El Volver de las apps del PioMóvil se queda como estaba."],
    ["🪟 Todo sin scroll", "las salas de espera, los juegos y la app Juegos (ahora con 7 juegos) caben enteros en móvil, escritorio y ventana baja, con botones y récords siempre a la vista."]
  ] },
  { version: "2.10.0", date: "17 de diciembre de 2026", name: "Concurso de baile y ventanas sin scroll", items: [
    ["🪩 Concurso de baile", "el juego de la Discoteca cambia: adiós al piedra, papel o tijera. Ahora caen flechas de colores al ritmo de la música y tienes que pulsar ← ↑ ↓ → (con el dedo o el teclado) cuando lleguen a su casilla. Perfecto 100, bien 60 y bonus por combo, 1 contra 1 en línea con marcador en directo o contra un bot si no hay rival. Ganar da 30 ₥."],
    ["🪟 Todo a la vista, sin scroll", "las salas de espera y las pantallas de juego caben enteras en cualquier dispositivo: el tablero de la Memoria, los carriles de la Carrera y la pista de baile se adaptan al alto de tu ventana, y estado, botones y récord quedan siempre visibles. En ventana ancha y baja, el juego va a la izquierda y los botones a la derecha."],
    ["📖 Portada de la tienda entera", "la portada del catálogo ya no se corta ni pide scroll: tu pollito, el texto y la navegación caben de un vistazo, también en ventana baja."]
  ] },
  { version: "2.9.0", date: "17 de diciembre de 2026", name: "Discoteca, online y mascotas nuevas", items: [
    ["🪩 Discoteca nueva", "la Cafetería ya no está en la Plaza central: en su sitio hay una Discoteca con bola de espejos, neones y pista de baile. Entra tocando su edificio o desde el Mapa, y a bailar."],
    ["☕ Cafetería en su sitio", "en la Plaza de tiendas ahora todo tiene lógica: TIENDA a la izquierda, MASCOTAS en el centro y la CAFETERÍA al lado, a la derecha. Toca cada edificio para entrar o abrir su catálogo."],
    ["🏁 Carrera en línea", "la Carrera ya es contra otros jugadores de verdad (hasta 4 pollitos), con sala de espera para ver quién se apunta. Si no hay nadie en línea, puedes esperar o correr contra bots, como antes."],
    ["🃏 Memoria 1 contra 1", "la Memoria de la Cafetería se juega por turnos contra otro jugador: quien encuentre más parejas gana 30 ₥. Si no aparece rival, queda el modo en solitario contra el reloj."],
    ["✊ Duelo de pollitos", "juego nuevo en la Discoteca, 1 contra 1 en línea: piedra, papel o tijera al mejor de 5 rondas. Ganar da 30 ₥ y hay sello nuevo; sin rival, te reta un bot."],
    ["🪧 Letreros integrados", "los carteles de los minijuegos son ahora más pequeños y bonitos, cada uno con su dibujo, y ya no tapan el escenario ni a los pollitos. Se siguen tocando igual de fácil."],
    ["💬 Barra móvil ordenada", "en el móvil, saludar, bailar, sentarse, reír, corazón y confeti viven dentro del botón «💬 Social». Abajo queda solo Social, la caja de chat y «Decir» pegado a ella, y la sala se ve más grande."],
    ["🐧🦉 Pingüinos y búhos", "la tienda de mascotas tiene dos especies nuevas, cuatro de cada una: el pingüino se desliza de barriga por la nieve y rapidísimo en la pista de hielo y el búho vuela a tu lado ululando al tocarlo. Como siempre, solo una mascota te sigue y las demás viven en tu nido, con cuidados, trucos y sellos nuevos."],
    ["📦 Inventario del nido", "el catálogo del nido queda solo para comprar, con su portada arreglada y una página solo para los estilos (el Nido clásico gratis, el Palacio de hielo y el Nido aurora). Tus muebles se colocan y se guardan desde tu 📦 Inventario, una sección aparte con su botón al decorar."],
    ["📅 Temporada clara", "si un artículo de temporada no está disponible este mes, su botón queda desactivado y te dice en qué mes se vende, sin enviarte a la tienda sin motivo."]
  ] },
  { version: "2.8.0", date: "17 de diciembre de 2026", name: "PioMóvil grande y nidos de lujo", items: [
    ["📱 PioMóvil a lo grande", "el teléfono ahora mide siempre lo mismo que las ventanas de sus apps, también en la pantalla de inicio: ya no crece ni encoge al abrir una app."],
    ["🎮 Juegos en su sitio", "en la app Juegos, tocar un juego ya no lo abre directamente: tu pollito va hasta la sala donde está (Parque, Plaza o Cafetería) y allí tocas su cartel brillante para jugar."],
    ["🖼️ Cuadro sin estorbos", "al decorar tu nido, Catálogo, Guardar mueble y Listo viven ahora abajo del todo, sin caja que tape la pared: el cuadro se arrastra por toda la pared sin pelear con la barra."],
    ["🏠 Dos estilos de nido de lujo", "en el catálogo del nido: el Palacio de hielo por 750 ₥ y el Nido aurora por 950 ₥, cada uno con su pared, su suelo y su decoración. Se compran una vez y son tuyos para siempre; el nido clásico sigue gratis y tus colores quedan guardados para él."]
  ] },
  { version: "2.7.0", date: "17 de diciembre de 2026", name: "Economía equilibrada", items: [
    ["🛍️ Precios más altos", "todo cuesta más: tienda, mascotas y nido, unas tres veces más (mascotas desde 105 ₥, corona real 340 ₥), y los objetos de temporada son los más exclusivos, desde 100 ₥: el gorro de Papá Noel, 130 ₥. Tu saldo y lo ya comprado no se tocan."],
    ["🏅 Sellos con premio", "cada sello nuevo que consigas te da +50 ₥ al momento, además de quedarse en tu álbum. Los que ya tenías no se pagan dos veces."],
    ["🎯 Misión del día", "completar y reclamar la misión diaria ahora da +25 ₥, sea cual sea el reto del día."],
    ["🎮 Minijuegos que pagan", "ganar da mínimo 20 ₥: carrera 25/15/10/5 según el puesto, Memoria de 20 a 35 según los intentos, Atrapa el maíz 2 ₥ por maíz (el dorado, doble) hasta 40, y en la pesca pececito 5, de colores 10 y ¡el pez dorado 25!"]
  ] },
  { version: "2.6.0", date: "17 de diciembre de 2026", name: "Precios, símbolo maíz, bolas y minijuegos", items: [
    ["🛍️ Precios más altos", "todo lo que se puede comprar cuesta otro 50 % más, redondeando hacia arriba: gorro de Papá Noel 27 ₥, mascotas desde 35 ₥ y corona real 113 ₥. Tu saldo y lo ya comprado no se tocan."],
    ["₥ Símbolo del maíz", "la moneda ya tiene símbolo propio: una M con doble trazo, como el €. Lo verás tras tu saldo, en las etiquetas de precio y en los premios de los minijuegos."],
    ["☃️ Bolas a cualquier sitio", "con «☃️ Bolas» activado, toca cualquier sitio de la sala y la bola vuela hasta ahí, no solo a pollitos y bots. Mientras tanto tu pollito se queda quieto: no camina ni patina hasta que desactivas el modo."],
    ["🎮 Minijuegos señalizados", "cada minijuego tiene su cartel grande y brillante en su sala: CARRERA junto a la meta de la Plaza, PESCA y el huerto de MAÍZ en el Parque y MEMORIA en la Cafetería. Toca el cartel y a jugar."],
    ["🌽 Atrapa el maíz moviéndote", "ya no se tocan los maíces: mueve a tu pollito de lado a lado para agarrarlos con su cesta, arrastrando con el dedo o el ratón, con los botones ← → o con las flechas del teclado."]
  ] },
  { version: "2.5.0", date: "17 de diciembre de 2026", name: "Apps dentro del PioMóvil", items: [
    ["📱 Apps dentro del móvil", "al tocar una app del PioMóvil, su contenido se abre dentro de la pantalla del teléfono, con su marco, su hora y su barrita de inicio. «← Volver» regresa a las apps y la ✕ cierra del todo."],
    ["🛍️ Catálogos en su tienda", "la tienda y las mascotas ya no están en el PioMóvil: sus catálogos solo se abren tocando sus edificios, TIENDA y MASCOTAS, en la Plaza de tiendas."],
    ["🐣 Mi pollito, tocándote", "«Mi pollito» tampoco es ya una app: toca a tu pollito en la sala y se abre tu vestidor por partes, como siempre."],
    ["🧹 Barra móvil limpia", "en el móvil ya no aparece la lista de botones de viajes debajo de la burbuja de chat: se viaja con el Mapa del PioMóvil y los letreros de cada sala."],
    ["🗺️ Mapa más bonito", "la isla del mapa tiene playa, sendero entre sitios, montañas, faro y brújula, y cada sitio lleva su chincheta de color. El sitio donde estás late en dorado."]
  ] },
  { version: "2.4.0", date: "17 de diciembre de 2026", name: "PioMóvil y dos juegos nuevos", items: [
    ["📱 Tu PioMóvil", "adiós al menú: ahora tienes un teléfono móvil con tus apps. Mapa, Mi pollito, Tienda, Mascotas, Juegos, Sellos, Amigos, Mi mascota, Novedades y Cómo jugar, cada uno en su app, con tu saldo de maíces en la pantalla de inicio."],
    ["↩️ Botón de volver", "cada app del PioMóvil lleva su botón «← Volver» en la cabecera: regresas a la pantalla de apps sin salir a la sala. La ✕ sigue cerrando del todo, y en los minijuegos «Volver» te lleva a la lista de Juegos."],
    ["🌽 Atrapa el maíz", "minijuego nuevo en el Parque: llueven maíces durante 20 segundos y mueves a tu pollito de lado a lado para agarrarlos. El dorado vale 2 y puedes ganar hasta 15 maíces."],
    ["🃏 Memoria de la isla", "minijuego nuevo en la Cafetería: encuentra las 6 parejas volteando cartas. Cuantos menos intentos, más maíces: hasta 14. El tablero se adapta a tu pantalla y cabe entero, sin hacer scroll."],
    ["🏅 Sellos y misiones", "tres sellos nuevos (Lluvia de maíz, ¡Qué memoria! y Memoria perfecta) y misiones del día de los juegos nuevos."],
    ["🛍️ Precios ajustados", "los objetos cuestan un poco más de maíces que antes, para que cada compra se saboree y apetezca seguir jugando a los minijuegos. Lo ya comprado sigue siendo tuyo."]
  ] },
  { version: "2.3.0", date: "17 de diciembre de 2026", name: "Portada, mapa y catálogos sin scroll", items: [
    ["🐣 Portada nueva", "al abrir el juego solo se ve la portada, con varios pollitos paseando por la nieve. Al pulsar «Entrar a Pio Island» pones tu nombre, eliges color de plumas y accesorios, y a jugar."],
    ["🗺️ Mapa de Pio Island", "en vez del menú de viajar, el mapa de la isla: toca la pista, el parque, la plaza, la plaza de tiendas, la cafetería o tu propio nido y vas hasta allí. El mapa marca dónde estás."],
    ["📖 Catálogos sin scroll", "las ventanas de las tiendas se adaptan a tu pantalla y cada página de la revista cabe entera, sin hacer scroll. En la portada ya no hay botón duplicado: se hojea con «Siguiente», y al final pone «Fin»."],
    ["📅 Temporada completa", "dos objetos más en cada catálogo de temporada: ahora cada mes trae tres accesorios y tres muebles, y la página de temporada queda completa."],
    ["🎨 Cómo jugar con dibujos", "la ayuda es mucho más simple: dibujos grandes y frases cortitas en vez de tanto texto."]
  ] },
  { version: "2.2.0", date: "17 de diciembre de 2026", name: "Plaza de tiendas y catálogos revista", items: [
    ["🛍️ Plaza de tiendas", "sala nueva entre la Plaza y la Cafetería, con la tienda normal y la tienda de mascotas en sus edificios: tócalos para abrir cada catálogo. En la plaza principal solo quedan edificios normales: la biblioteca y la cafetería."],
    ["📖 Catálogos revista", "la tienda, las mascotas y el nido se hojean como revistas de Club Penguin: portada, páginas que se pasan con flechas, artículo destacado grande y etiquetas de precio."],
    ["🪟 Ventanas pulidas", "todas las ventanas se ven como Novedades: cabecera fija, scroll fino solo dentro del cuerpo y bien posicionado, y en móvil hoja casi a pantalla completa."],
    ["↔️ Barras a todo lo ancho", "la barra superior y la de herramientas se expanden por toda la pantalla en horizontal; la sala sigue enmarcada en el centro."],
    ["💌 Postales de verdad", "las postales ya solo se envían a jugadores reales: los pollitos del barrio no reciben postales, igual que no se añaden como amigos."],
    ["🖼️ Cuadro en la pared", "el cuadro del nido ya se cuelga en la pared de verdad: arrástralo por la pared o toca la pared para colgarlo ahí. Y fuera el letrero de la pared, que ya está el de arriba."]
  ] },
  { version: "2.1.0", date: "17 de diciembre de 2026", name: "Sala nueva y vestidor por partes", items: [
    ["🏝️ Sala enmarcada", "la isla se ve como Club Penguin en navegador: escenario con marco azul, barra de herramientas debajo y pollitos un poco más pequeños, para ver más sala de un vistazo."],
    ["📱 Móvil sin estirar", "en el móvil la sala conserva su proporción y debajo tienes el chat, las acciones y los viajes en un panel ordenado: las texturas ya no se alargan."],
    ["🎩 Vestidor por partes", "toca tu pollito y elige cabeza, ojos, cuello, espalda, plumas o mascota: solo salen los accesorios de esa parte, como en la tarjeta de jugador de Club Penguin."],
    ["📰 Novedades nuevas", "este periódico se lee mucho mejor, con la versión destacada y cada cambio en su propia tarjeta."],
    ["⭐ Amigos de verdad", "los pollitos del barrio ya no se pueden añadir como amigos: la lista es solo para jugadores reales. A los bots puedes saludarlos, mandarles postales y jugar a bolas de nieve."]
  ] },
  { version: "2.0.0", date: "17 de diciembre de 2026", name: "Gran actualización de invierno", items: [
    ["❄️ Pista de hielo", "sala nueva tras el Parque: patina con inercia, deslízate y gira, con música propia, dos pollitos patinadores y un sello nuevo."],
    ["☃️ Guerra de bolas de nieve", "activa «☃️ Bolas» (o en 💬 Social) y toca a otro pollito o a un bot para lanzarle una bola con salpicadura… y ojo, que te la pueden devolver."],
    ["📰 Versión y novedades", "número de versión visible en la entrada y en el menú, con este registro de cambios."],
    ["💌 Amigos y postales", "lista de amigos guardada en tu dispositivo y postales con frases bonitas para enviar a quien esté en la isla o dejar en el nido de otro pollito."],
    ["📅 Catálogo mensual", "cada mes, un accesorio y un mueble de temporada en la tienda y en el catálogo del nido. Solo se venden ese mes; lo comprado es tuyo para siempre."],
    ["🐾 Trucos de mascota", "en «Mi mascota» puedes alimentar, acariciar y enseñar trucos a tu perrito o gato: girar, saltar, dar la pata y rodar, con corazones y sellos nuevos."],
    ["🌌 Eventos por hora", "auroras boreales de noche (desde las 22:00), fuegos artificiales cada día a las 21:00 y nieve más fuerte en invierno."],
    ["🛡️ Seguridad reforzada", "nadie puede hacerse pasar por tu pollito ni echarte de la plaza, hay límites anti-spam, botón «Silenciar», filtro de palabras y datos personales, y la ayuda dice la verdad: es una plaza pública."]
  ] }
];
var CHANGELOG_OLD = [
  "Tu nido decorable con muebles, pared y suelo pintables, y visitas al nido de otros jugadores.",
  "Mascotas que te siguen (perritos, gatos, pingüinos y búhos), con las demás viviendo en tu nido.",
  "Barra social con el chat centrado y botón «💬 Social» para frases y emoticonos.",
  "Sellos y misión del día, pesca en el estanque, carrera en la Plaza, tienda con ranuras de accesorios y música por zona."
];


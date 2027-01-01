# Abyssal Void

Roguelite de supervivencia en arena (estilo Vampire Survivors) en el navegador.

> «El Vacío no es un lugar. Es un hambre.»

Eres un Errante, portador de la Última Luz. Desciendes por **4 mundos hundidos**
(Costa de Ceniza, Jardín Ahogado, Ciudad de Cristal y Corazón del Vacío), cada
uno custodiado por **4 Guardianes** secuenciales. Cada Guardián es un
**Descenso**: 65–80 s de oleadas crecientes —la barra superior es una
línea de tiempo con **MINI-JEFE** marcado al 52% y **JEFE** al final,
cada uno con icono, etiqueta y cuenta atrás dentro de la propia barra;
al salir el mini-jefe la barra principal pasa a su vida
(**MINI-JEFE · nombre**) y debajo queda la línea fina hasta el jefe, y
al llegar el jefe muestra **JEFE · nombre** con sus fases. Si el
Guardián nunca ha caído, antes de aparecer solo pone JEFE, sin nombre.
El mini-jefe (Bruto de Ceniza, Raíz Hambrienta, Duelista Menor o Heraldo
Menor según el mundo) es grande, con embestida y ráfaga radial
telegrafiadas y botín de esquirlas, gemas y curación/escudo, sin ◆; si
sigue vivo al llegar el Guardián, desaparece con la oleada— y el jefe
aparece **al lado del personaje**, INMUNE 2 s, vaciando la arena salvo
los enemigos que él invoque.
El duelo es largo y frenético, en **3 fases** (100–66%, 66–33%, 33–0%):
al cruzar cada marca se ilumina, anuncia FASE II/III, queda INMUNE un
instante (los impactos muestran **INMUNE**), cambia de aspecto y de
patrones, y su barra muestra las marcas 66/33. Cada uno de los 16
Guardianes tiene un **ataque firma** propio (rayo de faro, ancla,
succión, esporas, raíces, pétalos, rayos refractados, clon espejo,
pilares, campanas, sol/luna, jaulas, agujero negro…) además de patrones
básicos. Solo se dispara a enemigos **visibles en el viewport real**
(móvil o navegador); la primera oleada entra visible por los bordes. Al derrotar al **Soberano** de un mundo recuperas su **Reliquia**
(mejora permanente) y se abre el siguiente mundo, más duro y con su propio
peligro ambiental.

## Sensación de juego v0.12.0

- **Esquiva que se siente**: impulso de 0,27 s con aceleración clara
  (500 → 960 → 500 px/s, unos 224 px), estelas del Errante, líneas de
  velocidad, inclinación, anillo de invulnerabilidad, ligero pulso de
  cámara y botón que se rellena con la recarga. Nyx e Impulso fugaz la
  mejoran como antes; con movimiento reducido se quitan zoom, vibración
  y líneas.
- **Más enemigos**: techo de 104, primera oleada de 11 y apariciones
  regulares más frecuentes, compensadas con XP ×0,93 por criatura y
  esquirlas por bajas /19 para no inflar la economía. En simulación
  móvil del primer descenso: unos 46 enemigos medios en total y 12
  visibles, frente a 34 y 9,5 antes.
- **Formaciones telegrafiadas**: rodeo que cierra el círculo, cuña que
  avanza tras su líder, escolta que protege a un Coloso (−45% de daño
  mientras queden 3+ guardias) y pequeños que se fusionan en uno mayor
  si tardas 7 s. Aparecen con aviso previo y más a menudo en mundos y
  dificultades altos.
- **Jefes peligrosos**: daño de Guardián +20%. Su anillo rojo de peligro
  quita **1/4 de tu vida actual** por contacto, con enfriamiento y
  empujón; el mini-jefe, 1/10 con anillo ámbar. Contra jefe/mini-jefe el
  escudo absorbe como máximo la mitad del golpe: protege más que no
  tenerlo, pero no te hace inmune. En la entrada invulnerable y al
  cambiar de fase no hay daño de contacto.
- **Cartas por grado**: Normal 70% (×1), Rara 20% (×1,5), Épica 8% (×2)
  y Dorada 2% (×3), con borde, color y etiqueta; la carta muestra el
  efecto ya multiplicado y la Dorada suma +1 a su efecto discreto. Una
  fusión puede salir con grado y bonus propio. El grado se ve en pausa
  Build, en el resumen y en el código de build (AV2; AV1 sigue válido).
- **Maestría por Errante**: marcas por Guardianes, mini-jefes, fusiones,
  runs completadas y dificultades; niveles Bronce/Plata/Oro/Vacío con
  recompensa única en ✧/◆ y título al final, sin poder. **Mejoras** se
  organiza por Errante con pestañas **Árbol / Maestría / Aura** y el
  personaje visible con su aspecto de rama; Segunda Luz sigue solo en
  el menú principal.
- **Fluidez**: cámara suave con adelanto, separación enemiga con rejilla
  espacial, hitstop ligero en críticos y al caer mini-jefe/jefe (la
  esquiva pulsada ahí no se pierde), números de daño que se suman y
  topes de partículas/números para no tapar la acción en iPhone.
- **v0.17.0, pasada gamedev (preview)**: buffer de esquiva de 150 ms
  (pulsar justo antes de que vuelva la carga, o al final de la
  esquiva anterior con dos cargas, ya no pierde la pulsación; sale
  en la dirección de ese momento y caduca en pausa/cartas) y
  calidad adaptativa en tres niveles (alta/media/baja): si la
  fluidez cae de forma sostenida se recorta resolución del canvas
  (DPR 1,9 → 1,35 → 1) y partículas (×1 → ×0,62 → ×0,35, con la
  decoración del suelo a la mitad en baja), nunca enemigos, daño ni
  avisos; lo visible en CSS no cambia y el RNG visual va separado
  para que recortar partículas no altere la partida. Sube de nivel
  solo tras fluidez sostenida, sin oscilar. Tests: quieto cae en el
  primer descenso y un bot activo lo supera con el Kael inicial.
- **v0.18.0, entrada del primer descenso (preview)**: una sola
  palanca, techo de oleada de **60 criaturas vivas** solo en el
  primer descenso en Normal (`firstDescentEnemyCap`); ritmo, daño,
  presión anti-quieto, telegrafías y el resto de descensos y
  dificultades no cambian, y al matar el hueco se rellena enseguida.
  Simulación (bot kiteando, cartas al azar, Kael sin Mejoras, 5
  semillas): antes máximo 100/104/104/104/44 enemigos, media de
  80–89 en el tramo 45–65 s y 24–27 s por encima de 60 en 4 de 5;
  después máximo 60/60/60/60/44, media final 59,5–59,9 (presión
  sostenida en el techo), 0 s por encima de 60, llegada al Vigía
  5/5 en ambos casos con más vida al llegar, y quieto muere en los
  mismos 13,0–15,1 s. **Pendiente de decisión con datos, sin tocar
  en esta fase**: la vida del Vigía (3.195–5.824 HP según build en
  la simulación; el duelo dura ~95–125 s) y el exponente elástico
  0,78 de `bossHpPowerScale`. Unslop ligero: iconos de cartas y
  árbol dibujados con un solo trazo (sin emoji del sistema), botón
  de esquiva cian del jugador en vez de magenta de peligro, Cómo
  jugar agrupado con lo esencial primero y HUD un punto más legible.

## Economía y personajes

- **Esquirlas ✧** (v0.11.0): base por Guardián con rendimiento con topes,
  sin multiplicar el nivel acumulado en cada tramo. Una run buena típica
  de 8 Guardianes da unas **533 ✧** en Normal y una completa unas
  **1312 ✧** (Difícil 1815, Pesadilla 2162 con mini-jefes). Pagan el
  **árbol de Mejoras** de cada Errante: tronco común encadenado
  (**580 ✧**) y dos ramas excluyentes de 4 nodos (**1800 ✧** cada una;
  camino completo **2380 ✧**, unas 4,5 runs buenas: Kael Luz/Vacío, Lyra
  Tormenta/Marea, Bram Muralla/Ceniza, Nyx Sombra/Hambre, Orin
  Alquimia/Gravedad, Sela Raíz/Veneno, Iona Eclipse/Alba). Comprar el
  primer nodo de una rama bloquea la otra; **Reiniciar árbol** devuelve
  todo lo realmente pagado en ese Errante, también si se compró con
  precios antiguos. También pagan la **Segunda Luz** (450 ✧, máximo 1
  guardada; tocarla abre explicación y confirmación, nunca cobra al
  primer toque): revive una vez con mitad de vida e invulnerabilidad breve;
  en el Desafío semanal no funciona y no se consume. Monedas y reliquias
  se comparten.
- **Fragmentos del Vacío ◆**: los dan los Guardianes **siempre** en run.
  La **primera victoria en cada dificultad** paga completo y las
  **repetidas, un tercio**: run entera primera/repetida Normal
  **494/164 ◆**, Difícil **869/290 ◆**, Pesadilla **1115/375 ◆**. Infinito
  y el Desafío semanal dan solo esquirlas, para no farmear un solo jefe.
  Con ellos despiertas a los **7 Errantes** (Kael inicial; Lyra 60, Bram
  120, Nyx 220, Orin 340, Sela 480 e Iona 650 ◆; total 1870) y compras
  una **aura cosmética** por Errante (140–200 ◆, total 1190), sin poder,
  combinable con el aspecto de rama y visible en partida/Mejoras; en
  Errantes siempre default sin cosméticos. **Sela, Tejedora de Espinas**
  invoca brotes que disparan, envenenan y azotan; **Iona, Arquera del
  Eclipse** dispara flechas largas que perforan y marcan, y lo marcado
  recibe más daño.
- **Run completa**: desde el menú, **Descender** lleva a Mundos hundidos;
  allí **Empezar Run** abre el selector
  Normal / Difícil / Pesadilla y recorre los **16 Guardianes en orden**
  desde la Costa de Ceniza. Difícil se abre solo al completar la run
  Normal entera y Pesadilla al completar Difícil; las bloqueadas muestran
  el requisito. Ya no se repite un Guardián suelto: la única repetición
  es **Infinito**, solo en Guardianes ya derrotados (esquirlas y récord,
  sin ◆ y sin desbloquear dificultades). En Difícil/Pesadilla cada
  Guardián da ◆ escalados (primera completa, repetida un tercio) y
  esquirlas ×1,5 / ×1,85.
  Morir o huir termina la run.
- **Desafío semanal** (menú propio desde el menú principal, separado de
  Mundos / Descender; Volver va al lado de Empezar desafío): misma semilla y 3
  modificadores toda la semana (enemigos rápidos, piel dura, élites,
  curación escasa, cartas del Vacío, botín generoso, Guardianes furiosos
  o gemas hambrientas), récord local de Guardianes/tiempo e hitos en
  esquirlas la primera vez que se alcanzan esa semana (4/8/12/16 →
  30/60/110/200 ✧ (400 en total)). Es un modo aparte: no da ◆ ni reliquias y completar
  el semanal no desbloquea dificultades. Su checkpoint solo vale dentro
  de la misma semana.
- **Progresar y rejugar**: cada Errante tiene 2 **sinergias** con fusiones
  concretas (efecto extra real, marcadas ◆ en cartas, pausa Build y
  Habilidades, con aviso al conseguirlas) y **habilidades recomendadas**
  ★ según su estilo y rama (solo guía). Al elegir rama, el Errante cambia
  de **aspecto** en partida, en Mejoras y en el fondo del menú. Al
  morir, huir o completar la run hay **resumen** con Errante/rama,
  Guardianes x/16, build en cuadrados, fusiones, enemigos, mini-jefes,
  daño hecho, tiempo, récord local por dificultad/Errante y **código de
  build** corto para copiar; en Habilidades puedes pegar un código para
  ver esa build en solo lectura, sin conceder nada.
- **Diario del Vacío**: entradas de lore que se desbloquean al derrotar
  Guardianes y despertar Errantes.
- **Bestiario del Vacío** (sin spoilers, 33 en total): la variante de cada
  criatura en un mundo solo se ve al derrotar a ese tipo en ese mundo
  (antes, silueta misteriosa con «???» y el nombre del mundo), y un Guardián
  muestra su verdadera forma solo cuando cae. En partida cada criatura
  lleva además el emblema del Guardián de ese descenso: su corte.
- Cada Guardián se dibuja según su nombre (el faro-ojo del Vigía de Sal, el
  sombrero y ancla del Capitán, la serpiente del Leviatán, la boca del
  Devorador, el sombrero de seta del Pastor…) en partida, en la lista de
  Guardianes y en el Bestiario. Al derrotarlo se le ve morir en pantalla
  (se agrieta, colapsa y suelta su luz; tocar tras 1 s salta la animación)
  antes de la pantalla de victoria; en infinito la muerte es breve entre
  ciclos. Los mapas tienen capa lejana con parallax, hitos de cada mundo,
  partículas ambientales y borde temático, y la O de VOID es un agujero
  negro contenido: disco fino y suave, brillo mínimo y tres partículas
  lentas, sin competir con el título.
- **Cómo jugar**: pantalla sencilla con dibujos.

El progreso (mundos, reliquias, Errantes, diario, bestiario, runs
completadas por dificultad, récords de run/semanal/infinito,
árbol de Mejoras por Errante, maestrías, auras, Segunda Luz y estadísticas) se
guarda en el dispositivo (guardado v11; al migrar se siembran solo las
marcas de maestría ya conocidas, sin inventar mini-jefes ni fusiones). Quien ya tenía un Errante lo
conserva sin pagar la diferencia de precio.
Al derrotar un Guardián puedes seguir descendiendo o pulsar **Guardar
progreso**: **Continuar run** en el menú reanuda la misma run y
dificultad con la misma vida, Nvl y build, también tras cerrar el juego;
huir en pausa o morir borra ese punto. Un checkpoint antiguo se conserva;
solo desbloquea la siguiente dificultad si demuestra que empezó en el
primer Guardián. Los «fragmentos» del
guardado antiguo se convierten en Esquirlas sin perder nada; lo gastado en
las Mejoras antiguas (base y propias) se devuelve en esquirlas al migrar al
árbol, sin duplicar el solape Kael/elegido de la migración anterior, y la
clave de guardado heredada se migra a `abyssal-void-save-v1`. Sin sonidos:
no hay botón que los controle.

## Controles

- **Ordenador:** WASD o flechas para moverte, `Espacio` para esquivar, `P`/`Esc` pausa.
- **Móvil:** joystick virtual dinámico (toca y arrastra) y botón de esquiva.
- El ataque es automático; al subir de nivel eliges 1 de 3 mejoras que se apilan.
- El **Nivel del Errante** es permanente y propio de cada personaje: 1 de
  base + 1 por cada nodo comprado en su árbol. Solo sube con Mejoras:
  derrotar Guardianes y obtener reliquias no da niveles (las reliquias
  conservan su efecto compartido y el desbloqueo de mundo). Al reiniciar
  el árbol baja a 1 hasta volver a gastar; morir o huir no lo toca. En partida el HUD muestra
  tu **Nvl** (empieza en 1 y sube con cada carta 1 de 3 elegida con gemas):
  es temporal, se mantiene al seguir descendiendo y se reinicia al morir,
  huir o empezar otra run.
- Las **20 habilidades** de la run tienen **máximo variable 2, 3 o 4**
  según la habilidad (4: Filo, Cadencia, Corazón, Cuchillas, Llama y
  Veneno; 2: Proyectil extra e Impulso; 3: el resto), con hitos a mitad
  y al máximo. Hay **10 fusiones** que cubren las
  20 (las 6 de siempre más Escarcha profunda + Gravedad menor = Horizonte
  helado, Llama hambrienta + Veneno de esporas = Fiebre del Vacío, Escudo
  de marea + Drenaje del Vacío = Coraza voraz y Eco espectral + Furia del
  Hambre = Eco hambriento). Con ambas en su máximo propio, la siguiente
  elección ofrece garantizada la carta de FUSIÓN, que sustituye a ambas
  conservando sus efectos, liberando espacio y cambiando su aspecto por
  una identidad visual única (esquirlas violeta, núcleos incandescentes,
  hojas negro-doradas, cintas de marea, aura dorada, espiral de gemas,
  anillo de hielo/gravedad, llamas de plaga, escudo con fauces o doble
  espectral). Hay **incompatibilidades**:
  pares opuestos que no pueden convivir (Llama↔Escarcha, Veneno↔Rayo,
  Drenaje↔Regeneración, Eco↔Proyectil extra, Gravedad↔Impulso,
  Furia↔Escudo de marea); si llevas una, la opuesta no sale en cartas, la
  carta avisa «Incompatible con X» y la fusión hereda los bloqueos. La
  sección **Habilidades** del menú explica las 20 y las 10 fusiones en
  simple, desde los mismos datos que usa el juego. Las cartas muestran
  pips con el máximo propio, efecto exacto del siguiente nivel y pista de
  fusión, y favorecen lo poseído y la pareja avanzada, con afinidad para
  parejas largas (Monte Carlo enfocado, 600 runs: Tormenta 2+3 en ~53%
  con 10 elecciones y ~81% con 20; Fiebre 4+4 en ~41% y ~80%).
- El HUD de partida es limpio: vida, Nvl, pausa, kills y la barra del
  Guardián; al conseguir una habilidad o fusión sale un aviso breve. Tus
  disparos son cápsulas cian con núcleo dorado; los enemigos, púas
  magenta/rojas con núcleo oscuro y anillo de aviso, y las telegrafías van
  en rojo/naranja. La **pausa** tiene pestañas **Build** (cuadrados con
  símbolo y nivel; al tocar uno se abre su ficha) y **Estadísticas**
  (vida, velocidad, daño, cadencia, crítico, esquiva, regeneración,
  escudo, imán, Nvl y dificultad/Guardián), con seguir/huir siempre
  visibles. La pantalla de **Mejoras** va por Errante: selector arriba,
  personaje con su aspecto de rama y pestañas **Árbol / Maestría / Aura**,
  cada una solo con lo suyo, sin scroll lateral y con Volver en flujo
  bajo el panel, sin tapar nodos ni texto. En el menú principal, la pastilla superior dice
  «Errante Actual: Orin · Rama: Alquimia · Nvl 11» y las pastillas de
  monedas/nivel se explican en una frase corta.
- Al **morir** pierdes el botín del descenso donde caíste (esquirlas de ese
  tramo y, si el Guardián cayó sin asegurar su recompensa, sus ◆ y su
  reliquia); conservas Nivel del Errante, Mejoras, reliquias y recompensas
  ya aseguradas. **Huir en pausa** asegura las esquirlas acumuladas, borra
  la run guardada y muestra el resumen, igual que morir o completar la run.
- **Dificultad de oleadas v0.12.0**: enemigos con bastante más vida (base
  mayor, ×1,35 y escala por poder) para que se vean y aguanten varios
  impactos incluso con build avanzada, ahora con más densidad y
  formaciones; XP y esquirlas compensadas. Guardianes con +20% de daño
  y contacto de 1/4 de la vida actual manteniendo telegrafías.

## Estructura

- `index.html` — solo estructura y orden de carga.
- `assets/css/` — `variables`, `base`, `layout`, `components`, `responsive`.
- `assets/js/config.js` — constantes de equilibrio, enemigos, Mejoras.
- `assets/js/game/data.js` — datos: mundos, jefes/patrones, Errantes, reliquias, lore.
- `assets/js/core/` — `utils` (fórmulas), `progress` (desbloqueos, recompensas,
  bestiario, dificultades, infinito, compra de personajes), `meta`
  (aspectos por rama, sinergias, recomendadas, código de build, Desafío
  semanal, récords y maestrías) y `save` (localStorage + migración v1→v11 y de clave
  heredada).
- `assets/js/game/` — `upgrades` (cartas) y `engine` (run completa por
  dificultad, modo infinito por ciclos, muerte del Guardián en
  pantalla, oleadas, combate, patrones de jefe, peligros ambientales; sin DOM).
- `assets/js/render/renderer.js` — dibujo en canvas: Errantes con capa y arma
  propia, Guardianes dibujados según su nombre, criaturas con variante de
  mundo y emblema del Guardián, fondos con parallax por mundo.
- `assets/js/ui/` — `input` (teclado/joystick) y `ui` (pantallas/HUD).
- `assets/js/main.js` — arranque y máquina de estados.

La plataforma de vista previa rechaza módulos ES locales, así que son scripts
clásicos que registran en el namespace global `window.AbyssalVoid` en orden de
dependencias. La clave de guardado es `abyssal-void-save-v1`; si solo existe
la heredada anterior al renombrado, se migra copiando el progreso. Los
módulos puros también exportan con `module.exports` para Node.

## Pruebas

```sh
node assets/tests/run-tests.js
```

85 pruebas: datos (4×4 jefes, precios, lore), curva de experiencia, escalado
por tiempo y por mundo, esquirlas, migración v1→v11, desbloqueo secuencial,
recompensas ◆ primera completa y repetidas a un tercio en las tres dificultades, compra y selección de Errantes, pasivas,
reliquias, Mejoras, cartas, simulación de descenso, victoria con desbloqueo,
muerte sin ◆, patrones (escudo/teletransporte/charcos/gravedad/gemelos),
esquiva con dos cargas, conquista de los 4 mundos, run continua (seguir
conservando vida/nivel/build, salto de mundo con reliquia, huir y morir
conservando el botín), modo infinito (solo con Guardián derrotado, escala y
recompensa por ciclo, sin ◆, récord), bestiario sin spoilers (variante por
tipo+mundo, Guardián oculto hasta derrotarlo, contador real, migración),
Nivel del Errante (cálculo, no se reinicia al morir) y botín (muerte pierde
el descenso fallido conservando lo asegurado, huida asegura esquirlas), run completa (16 Guardianes en orden, Difícil/Pesadilla solo al completar
la anterior, ◆ repetidos a un tercio, escalado Difícil/Pesadilla), muerte del
jefe en pantalla (animación, seguridad, salto, recompensa única; breve en
infinito), variantes de criatura por mundo/Guardián, habilidades (máximo variable 2–4,
hitos a mitad y al máximo, 10 fusiones que cubren las 20, oferta garantizada, conservación y
liberación de espacio, cartas ponderadas, equilibrio Monte Carlo de fusión
en uno y dos descensos y escudo absorbiendo en partida), continuar run
(guardar progreso tras la victoria/reanudar sin duplicar/borrar al huir en
pausa o morir; Guardar progreso también en Difícil/Pesadilla; sin guardar en Infinito
ni tras el último Guardián), árbol de Mejoras
(ramas excluyentes, reinicio con devolución exacta, migración sin duplicar),
incompatibilidades (la opuesta nunca se ofrece, la fusión hereda bloqueos),
guía de Habilidades sincronizada, efectos nuevos en partida, migración de
clave de guardado, agresividad/escalado (quieto con dos fusiones cae,
activo gana, tabla por Guardián 1–16) y v0.9.0 (llegada junto al jugador
invulnerable 2 s sin contacto, arena limpia salvo invocados con tope,
fases 66/33 con cartel/transición, firma ejecutable en los 16
Guardianes, ningún daño dirigido fuera del viewport móvil/escritorio
con DoT ya aplicado continuando, checkpoint antiguo ajustado a máximos
2–4, visuales de fusión, HUD sin iconos bajo la salud con barra de
progreso, Monte Carlo enfocado 2+3 y 4+4, oleadas 65/70/75/80 más
densas con enemigos ×1,18 de vida, sin Repetir/Desafío por jefe,
botones de Mundos/Guardianes, Errante Actual, pausa Build/Estadísticas
con ficha, disparos cian/dorados frente a púas magenta y checkpoint
antiguo conservado sin desbloquear por sí solo) y v0.10.0 (mini-jefe
marcado al 52% con aparición/recompensa sin ◆/desaparición, vida enemiga
escalada al inicio y con build avanzada, daño de Guardián +12%,
sinergias solo con su Errante con efecto real una vez, aspecto por rama
y default en Errantes, código de build ida y vuelta sin conceder nada,
semanal con semilla estable/hitos una vez/récord/sin desbloqueos,
recomendadas por Errante y rama, Mejoras reorganizado y pastillas
breves, resumen con build/daño/récord/código) y v0.11.0 (Sela con
brotes/veneno/azote e Iona con flechas/marca/perforación, ramas,
aspectos, sinergias, recomendadas y códigos; economía simulada por
dificultad con árbol en 3–5 runs buenas; aura cosmética sin poder;
Segunda Luz de un uso y excluida del semanal; migración v9→v11
conservando Errantes y lo pagado; interfaz de 7 Errantes) y v0.12.0
(esquiva larga con estelas/invulnerabilidad/enfriamiento, densidad y
compensación, contacto de jefe 1/4 y mini-jefe 1/10 con escudo parcial,
cartas por grado con probabilidades/efecto/fusión dorada, maestría por
Errante con recompensa una vez y pestañas de Mejoras, formaciones
rodeo/cuña/escolta/fusión con telegrafía, hitstop/cámara/efectos con
tope y separación eficiente con 104 enemigos) y v0.12.1 (pulido
responsive: ajuste automático a móvil pequeño, iPhone, móvil grande,
tablet, escritorio y horizontal; Volver en flujo bajo el panel en vez de
flotante, HUD superior compacto con línea de tiempo fina y etiquetas sin
duplicar —MINI-JEFE ✓ y JEFE EN m:ss—, botones con altura automática que
no recortan texto y app anclada al viewport visible sin dvh, verificada
con medidas y capturas en 320×568, 390×844, 430×932, 768×1024, 1280×800
y 844×390 en todas las pantallas), v0.12.2 (pantalla fija sin scroll ni
pull-to-refresh, con rejillas compactas) y v0.12.3 (se deshace el
rediseño compacto: tarjetas completas como en v0.12.1, app fija sin
scroll fuera de las ventanas y scroll solo dentro de cada ventana, con
cabecera y Volver siempre visibles) y v0.12.4 (solo Mejoras: cabecera
con monedas en una fila, tarjeta compacta con «Sin maestría» a secas,
selección en una fila de 7 retratos circulares, tronco entero en dos
filas numeradas visible al entrar y detalle del nodo fijo abajo).

# Wolf Valley — El juego del lobo · v0.11.1

Jugar: https://rbosmediano.github.io/wolf-valley/

Juego social tipo Hombres Lobo para 4–12 jugadores, pensado para
jugar en persona alrededor de una mesa: cada uno con su móvil y el
del anfitrión en el centro narrando (también vale online hablando por
Discord). Sin chat: el debate es en persona y los lobos se coordinan
solo con sus votos en directo, visibles entre ellos.

Quien crea la sala es el narrador, pero narra la aplicación: los
anuncios públicos suenan solo en el móvil del anfitrión, con
narración grabada de una voz misteriosa (o, si se elige en el lobby,
con la voz sintetizada del dispositivo). Los clips no dicen nombres:
el detalle con nombres y roles revelados se lee en pantalla. La
información privada (roles, destinos, Vidente, caza, pociones,
pruebas sin mostrar, identidad sellada) nunca se anuncia en voz
alta ni viaja a clientes no autorizados.

El reloj de cada fase arranca cuando el narrador termina de hablar
y el reparto no tiene temporizador: cada uno mira su carta de abajo
(la única que dice su rol en esa pantalla), toca «Entendido» y,
cuando están todos, suena la
cuenta atrás grabada antes de que caiga la noche. El anfitrión elige
ritmo Tranquilo / Normal / Rápido. Todos los anuncios públicos
tienen clip grabado (81 en total, incluida la pregunta de dónde
ir al caer la noche en modo mapa).

## «No todos duermen» (modo principal) y botón Listo

Apagado en el lobby = clásico secuencial con pantalla de dormir.
Activado, la noche es simultánea y camuflada: nadie cierra los ojos
ni apaga su pantalla. Todos hacen lo suyo a la vez en dos pasos
(mapa y minijuego) con la misma carcasa visual; al terminar el
minijuego se pasa directo a la resolución del amanecer. El rol se ve una sola vez por pantalla:
en el reparto manda la carta inferior («Eres X», objetivo, poder y
casa) y la banda superior queda tapada como «Tu rol», sin abrir
nada al mantenerla; el «listo» de cada jugador son rasguños de lobo
sobre su foto. Fuera del reparto la banda sigue tapada y, al
mantener el dedo, muestra una sola tarjeta de rol opaca y centrada
que desaparece al soltar; no se abre donde otra tarjeta ya dice el
rol (muerte, fin de partida o tu rol ya visible en el tablero).

**Todo más sencillo (v0.9.0):** sala de espera con filas alineadas
(avatar, nombre, insignia Anfitrión/Narrador y «Quitar» a la
derecha; la lista hace scroll interno y «Empezar» siempre se ve) y
ajustes como filas uniformes con interruptor propio del juego, en
su zona con scroll interno. Sin guía y sin pantalla de espera al
final de la noche. Cada fase del día hace una sola pregunta:
«¿De quién sospechas?», «¿A quién acusas?» (botón «Acusar» en la
tarjeta marcada) y «¿A quién votas?». Las pruebas solo se ven en
su ronda por turnos, nunca sobre acusar, la defensa o votar. Cada
pista dice en una frase qué se ve y qué se deduce de ella.

**Botón Listo.** De día (investigación y su resultado, debate,
acusación, votación y veredicto), cuando termina la narración o el
tiempo de acción, las acciones se bloquean («ya no puedes hacer nada
más») y no se pasa automáticamente: aparece el botón «Listo» para
todos los que deben, con cuántos faltan, y se sigue cuando están
todos. El amanecer sin muertes no tiene temporizador: solo «Listo».
La ronda de pruebas tampoco tiene reloj. El anfitrión puede forzar
el avance desde su consola. El pase automático queda solo donde
hace falta: fin de la noche, tope de seguridad del minijuego,
cuenta atrás, amanecer con muerte
(nombre enorme a pantalla completa y avance tras su barra) y
secuencias cinematográficas (últimas palabras con su barra, carta
revelada una sola vez a pantalla completa y sin parpadeo; si la
muerte termina la partida no hay últimas palabras).
El acusado habla **sin temporizador**: solo él tiene botón «Listo»
para terminar; los demás ven que está hablando.

- **Medianoche, el mapa (~45 s):** mapa ilustrado sin rejilla de
  personas. Cada uno elige **dormir en casa** (seguro: ningún lobo
  caza en casas; no suma tarea) o ir a un lugar —Plaza, Pozo,
  Mercado, Iglesia, Molino—. **Los lobos no duermen en casa:** ven la
  misma tarjeta bloqueada, con el motivo solo en su pantalla.
  Después, movimiento privado: Vidente
  (Identidad/Rastro), Protector (Persona/Lugar), Bruja (preparar
  veneno y decidir si salvaría si atacan a alguien), manada (vota el
  sabotaje: cada lobo ve en vivo qué elige cada compañero con su
  nombre —o «aún no ha elegido» / «Sin sabotaje»— y, al cerrarse,
  el sabotaje elegido queda destacado en su pantalla durante el
  minijuego; al pueblo no le llega hasta el amanecer). Aldeano y
  Cazador ya no vigilan a nadie. **Los
  muertos no eligen dónde ir:** ven la misma carcasa nocturna, sin
  mapa, lugar ni minijuego de dormir. Forman el consejo de
  fantasmas: predicen en secreto quién morirá esa noche y quién
  será votado de día (puntos y rachas; al final, el fantasma que
  más sabía), susurran una vez al día y, una vez por partida, si
  la mayoría toca la campana del más allá durante el día, el
  pueblo ve una pista verdadera. Nunca dan el listo ni bloquean
  fases. Su pantalla es una pregunta («¿Quién morirá esta
  noche?» / «¿Quién será votado hoy?») con tarjetas de personas,
  puntos discretos y la campana como botón claro. Confirmación
  manteniendo el dedo sobre la luna.
- **Minijuego (sin duración fija):** misma carcasa para todos y un
  objetivo claro completable en unos **15-25 s** (dormir incluido).
  Dormir es siempre respirar con la luna. Cada lugar tiene
  **cuatro minijuegos** (Plaza: faroles, banderines, barrer,
  farolillos; Pozo: cubos, polea, gotas, nudos; Mercado: monedas,
  báscula, manzanas podridas, cajas; Iglesia: velas, campana,
  vidrieras, incensario; Molino: rueda, sacos, piedras, muela) y
  la rotación evita repetir el de anoche a la misma persona.
  Completar es completar, sin rondas extra: al llegar al objetivo
  aparece enseguida el botón grande **«Tarea terminada»**; al
  tocarlo, espera tranquila e igual para todos con «X de Y listos»
  (sin nombres) y, cuando todos estén listos, el juego sigue al
  instante, sin esperar a ningún reloj. Sin puntos: solo la barra
  del objetivo. Tope de seguridad: a los 45 s la tarea de quien no haya
  completado se da por terminada tal como está y le aparece el
  mismo botón; si tras 8 s de gracia no lo toca, se avanza igual
  (queda como no completado) y el anfitrión puede forzar el avance
  desde su consola. Los bots completan y pulsan en tiempos
  variados realistas. La caza termina al conseguirla (8 zarpazos) o
  fallarla (4 fallos), con el mismo botón.
- **Carrera de tareas (v0.8.5):** cada noche, casi todos los
  no-lobos vivos tienen que completar su tarea en un lugar **esa
  misma noche** para que el sabotaje intentado esa noche fracase.
  Cada tarea completada suma **1**; dormir en casa, dejarla a
  medias o el lobo fingiendo suma **0**; los muertos tampoco
  suman. El progreso
  **no se acumula**: cada noche empieza en 0 y el objetivo se
  recalcula con los no-lobos vivos al caer la noche
  (`config.taskGoalFor`: no-lobos vivos menos 1, mínimo 2; 2 con 3
  no-lobos, 4 con 5, 8 con 9). En el mapa, antes de salir, se ve
  «Esta noche: X tareas para frenar el sabotaje» (sin conteo en
  vivo, por camuflaje); el resultado se lee al amanecer, sin decir
  quién hizo qué. El amanecer va en **dos momentos separados**:
  primero, en grande, el resultado de tareas y sabotaje («El
  pueblo completó sus tareas. El sabotaje fracasó: X» o lo que
  toque, dicho tal cual con la voz del dispositivo, sin el clip
  que dice «el valle respira»); después, en grande, quién no ha
  despertado con su clip. Nada mezclado en la misma tarjeta. **Sin
  enfriamiento:** la manada puede intentar sabotear cada noche.
  Simulación v0.8.5 (bots sin coordinar: salen el 72 %, completan
  el 82 %; 400 partidas completas por tamaño, 4–12): la manada lo
  intentó el 70–91 % de las noches, quedó bloqueado el 42–63 % de
  los intentos (35–47 % de las noches) y se aplicó el 27–53 % de
  las noches. La primera noche es la más dura en mesas grandes
  (bloqueado el 7 % de los intentos a 12 jugadores, 67 % a 4):
  con personas coordinadas en la mesa, saliendo casi todos, se
  frena mucho más.
- **Privacidad de ubicación:** nadie sabe dónde está quién. Solo el
  lobo, al entrar en su lugar, sabe cuántas personas hay allí y
  quiénes son (solo de ese lugar). Ningún otro cliente recibe
  ubicaciones ajenas en su vista (`viewFor`).
- **La caza:** el lobo solo puede cazar a quien esté en su mismo
  lugar, con estilo (sigilosa/brutal/engañosa). La dificultad
  depende de la situación (`config.huntDifficulty`, un solo
  modelo para humano, bots y frase privada): presa sola con el
  lobo, zona ancha y garra lenta (casi segura); cada testigo en
  el lugar la endurece (tope de 3 testigos), la sigilosa ayuda,
  la engañosa es intermedia y la brutal cuesta a cambio de
  silenciar las últimas palabras. Al elegir presa y estilo, el
  lobo ve en su pantalla una frase («Está sola. Caza fácil.» /
  «Hay testigos. Caza difícil.»); a los demás no les llega nada
  y la carcasa del minijuego no cambia. Los bots usan la
  probabilidad equivalente de la misma cuenta. Si dos o más lobos
  cazan bien a personas distintas, la manada vota en privado qué
  presa cae (empate: al azar entre las más votadas); las demás
  sobreviven sin que el pueblo sepa quién fue atacado. Con un solo
  acierto, esa es la presa. Máximo una muerte de lobo por noche;
  la protección o la poción de vida pueden salvar a la elegida.
  Si todos fallan: no hay muerte, quedan pistas y al amanecer
  suena «Alguien casi fue atacado… El lobo falló».
- **Directo al amanecer:** al terminar todos su minijuego (o al
  llegar el tope), la noche se resuelve sin pantalla intermedia y
  el amanecer se anuncia en sus dos momentos. La visión de la
  Vidente se lee en privado en el segundo momento.
- **Narración sin repeticiones:** la noche suena una sola vez (el
  clip ya dice «pero no todos»; no se añade «no todos duermen») y en
  modo mapa le sigue en la misma cola «Elegís dónde iréis...
  ¿O... os quedaréis en casa... a salvo?»; el temporizador de
  elección no arranca hasta que acaban ambos clips y en clásico esa
  pregunta no suena. El amanecer no se repite en la carta que cae y
  el disparo del Cazador no suena dos veces.
- **Investigación y resultado:** ya no se elige tipo de pista.
  Cada vivo recibe una pista personal según dónde estuvo anoche y
  qué pasó cerca: una zona o dos nombres, nunca «X es el lobo».
  La caza engañosa planta una pista falsa con la misma pinta y
  apagar faroles las hace más borrosas. Si hay identidad sellada,
  puedes ayudar en la autopsia en vez de recoger tu pista: es
  clara siempre (lobo o pueblo) y con 2 autopsias se desella.
  Después lees tu resultado y tocas «Listo».
- **Pruebas por turnos:** antes del debate y sin temporizador, por
  orden de jugadores: en tu turno eliges «Mostrar mi prueba» (se ve
  en grande en todos los móviles y tú tocas Continuar) o
  «Guardármela». Todos pasan, tengan prueba o no. Es el único
  momento en que las pruebas se ven: nunca sobre acusar, la
  defensa del acusado o votar (la vista privada ni siquiera lleva
  la prueba presentada fuera de esta ronda). Mostrar, guardar y
  continuar avanzan siempre al siguiente turno, suene lo que
  suene; si un dispositivo se queda bloqueado, el anfitrión puede
  saltar ese turno. El sabotaje de mercado lo impide ese día:
  «Hoy no hay ronda de pruebas».
- **Sospechar ≠ acusar ≠ votar:** tres pantallas, una pregunta en
  cada una. «¿De quién sospechas?»: tocar una tarjeta marca a esa
  persona (una sola marca por jugador; tocar otra la mueve) y en
  la tarjeta se lee «1 sospecha» / «2 sospechan». «¿A quién
  acusas?»: la tarjeta marcada lleva su botón «Acusar»; con 2 o
  más acusaciones y sola en cabeza, esa persona se defiende sin
  tiempo. «¿A quién votas?»: tarjetas grandes y confirmar. La
  rejilla de 12 cabe entera en un iPhone normal, sin aviso de
  deslizar.
- **Muerte cinematográfica e identidad sellada:** campana, nombre
  en grande, últimas palabras a pantalla completa con poder
  claro (Maldecir: hoy/mañana no podrá acusar; Bendecir: no
  podrá ser acusado; Acusar: queda señalado ante el pueblo;
  Callar) y, además, un **texto corto opcional** (140 caracteres)
  que el dispositivo del narrador lee en alto con la voz del
  sistema antes de anunciar su acción y girar su carta; sin
  texto, el flujo es el de siempre. Carta girada una sola vez o
  sellada hasta
  2 autopsias o el amanecer siguiente. Una sola tarjeta montada una
  vez por muerte: las difusiones repetidas no la reinician. Si la
  muerte termina la partida (p. ej. cae el último lobo) no hay
  últimas palabras: directo a la victoria.
- **Muerte sin parpadeo y en sincronía:** la tarjeta de muerte
  (amanecer, nombre, últimas palabras, carta girada) es un solo
  nodo estable por muerte que se parchea en sitio con cada
  difusión; las animaciones no se repiten. La pantalla de cada
  paso no se difunde hasta que su clip empieza a sonar (los clips
  de la secuencia se precargan al empezarla): la carta se gira
  cuando suena «Y su carta… se gira», no antes. Igual en la
  defensa del acusado.
- **Fin de partida:** anuncio en grande a pantalla completa
  («¡Gana el pueblo!» / «¡Ganan los lobos!») con su clip; después,
  quién era quién y los botones «Revancha» y «Volver al lobby»
  (solo anfitrión). No se vuelve al tablero de la partida.
- **Menú, Novedades y Cómo jugar:** menú simple (Crear sala /
  Unirse / Cómo jugar), novedades en frases cortas y cómo jugar en
  tarjetas suaves paso a paso.
- **Consola del anfitrión:** hoja inferior con Pausa/Reanudar,
  Repetir anuncio, +30 s, Voz sí/no, Saltar fase / Forzar avance
  (si se espera el «Listo») y Terminar con confirmación.

## Árbol de archivos

```
index.html                  Estructura y escena del valle; sin estilos
                            ni scripts inline.
assets/
  css/
    theme.css               Tema día/noche y escena del valle: luna/sol
                            que avanza con la fase, estrellas, niebla,
                            montañas en capas y casas con ventanas.
    base.css                Shell fijo 100dvh con safe-areas, sin scroll
                            fuera de ventanas ni pull-to-refresh.
    components.css          Botones grandes, campos, pasos visuales,
                            chips, insignias, modales y toast.
    screens.css             Portada y lobby: filas de jugadores
                            alineadas, ajustes uniformes con
                            interruptor propio y «Empezar» fijo.
    game.css                Partida: banda de rol siempre arriba,
                            tablero en rejilla, mapa ilustrado del
                            valle, minijuegos, investigación, pruebas,
                            muerte cinematográfica y hoja del
                            anfitrión. Sin scroll fuera de ventanas.
  audio/
    narration/              81 clips MP3 mono de la narración grabada:
                            bienvenida, roles, cuenta atrás, noches
                            1–12 y genérica, mapa nocturno,
                            despertar/dormir de cada rol (solo modo
                            clásico), amaneceres, quien no ha
                            despertado (y variante brutal),
                            investigación, pruebas, últimas palabras
                            y su resultado por poder, giro de carta,
                            identidad sellada y revelada, sabotaje
                            (genérico y por tipo), tareas completadas,
                            no todos duermen, elegís dónde iréis,
                            casi-ataque, caza
                            fallida, testigo, interrogatorio, debate,
                            votación, Cazador, finales y prueba de voz.
                            Sin nombres de jugadores.
    narration-data/         Los mismos 81 clips, uno por archivo
                            .js codificado en base64: es lo que el
                            navegador del anfitrión descarga y
                            decodifica para reproducir (los
                            invitados nunca bajan el audio). El
                            .mp3 queda como respaldo.
  js/
    config.js               Roles, objetivos, reparto, lugares del
                            valle con sus 4 tareas, estilos de caza,
                            sabotajes,
                            investigaciones, poderes de últimas
                            palabras, temporizadores y nombres de bots.
    audio-data.js           Carga y decodifica los clips de
                            narration-data/ a Blob MP3 en memoria,
                            solo en el dispositivo del anfitrión.
    narration.js            Mapa de la narración grabada: clip, texto
                            exacto y duración de cada MP3, y traducción
                            de cada anuncio público del motor a sus
                            clips. Solo datos; sin reproducción.
    engine.js               Reglas puras y autoritativas: fases, noche
                            con destinos/tareas/sabotaje/estilos,
                            testigos, identidad sellada, investigación
                            y pruebas, muerte cinematográfica,
                            votaciones, victoria y vista privada por
                            jugador. Sin DOM ni red; se prueba desde
                            Node.
    bots.js                 Decisiones de los bots usando las reglas del
                            motor y solo su información privada;
                            devuelve acciones como un humano.
    ambient.js              Ambiente WebAudio sin archivos (viento
                            nocturno, búho, campana), solo anfitrión,
                            con ducking bajo la voz.
    voice.js                Reproducción y cola única sin solapes, con
                            pausa/reanudación. Narrador «Grabado» por
                            defecto (clips de narration.js, precargados
                            al probar la voz en el lobby; si un clip
                            falla, ese anuncio cae a la voz del
                            dispositivo) o «Voz del dispositivo»
                            (speechSynthesis: mejor voz en español,
                            selector manual, presets
                            Misteriosa/Clara/Grave, frases con pausas
                            de 350–600 ms). Solo en el anfitrión;
                            narrador, elección, preset y ambiente se
                            guardan en su dispositivo (claves
                            wolf-valley-*).
    network.js              Cliente MQTT 3.1.1 propio sobre WebSocket
                            seguro (EMQX/HiveMQ/Mosquitto a la vez) y
                            transporte de sala cifrado AES-GCM.
    ui-components.js        Iconos dibujados, escape de texto, avatares
                            y chips de composición.
    minigames.js            Minijuegos nocturnos con la misma carcasa
                            y objetivo de 15-25 s: dormir (respirar
                            con la luna), cuatro tareas por lugar y caza
                            del lobo. Al completar aparece «Tarea
                            terminada»; el tope de seguridad lo da
                            por terminado tal como esté. Estado propio
                            y nodo DOM conservado entre difusiones;
                            la pausa del anfitrión los congela.
    ui.js                   Pantallas presenciales (portada, lobby,
                            tablero, noche camuflada, investigación,
                            muerte cinematográfica, dormir/despertar
                            del clásico, consola del anfitrión,
                            modales) y eventos; sin reglas de juego.
    app.js                  Controlador: anfitrión autoritativo,
                            invitados, temporizadores que esperan a la
                            narración, pausa/+30 s, presencia,
                            reconexión y sincronización.
    main.js                 Arranque.
  README.md                 Este archivo.
```

Scripts clásicos cargados en orden de dependencia (no módulos ES),
por compatibilidad con la vista previa; la separación en archivos es
real igualmente. Reglas y constantes viven en un solo sitio
(`config.js` + `engine.js`) y las reutilizan interfaz, bots y tests.

## Notas de diseño y seguridad

- Salas privadas con código de 8 caracteres (`ABCD-EFGH`); no hay
  lista pública de salas. Entrada solo con código: en el lobby se
  ve enorme con «Copiar código» y se dicta en la mesa; cada uno lo
  teclea en su móvil.
- El anfitrión valida cada acción y envía a cada jugador solo su
  vista privada, cifrada con una clave propia acordada con ese
  dispositivo (ECDH + AES-GCM). Destinos, votos y estilo de la
  manada, sabotaje sin anunciar, pruebas sin mostrar e identidad
  sellada solo viajan en la vista de quien debe verlos; ni los
  muertos espectadores reciben una identidad sellada ajena.
- Cada asiento queda atado a un token secreto guardado en el
  dispositivo del jugador: reconectar con el ID de otro sin su token
  no recupera su sitio ni su rol. Antes de enviar su identidad, quien
  entra comprueba unos segundos que solo hay un narrador anunciándose
  con ese código; si aparece un segundo con otra clave, no se envía
  nada y se avisa en pantalla.
- El anfitrión puede jugar con rol secreto (cuenta dentro de los 12)
  o solo narrar (entonces caben 12 jugadores además de él). Su consola
  en partida permite pausar/reanudar, repetir el anuncio, dar +30 s,
  encender/apagar la voz, saltar la fase y terminar la partida.
- La pantalla de partida no hace scroll fuera de ventanas internas
  (acción, modales): el tablero en rejilla no se
  mueve al cambiar de fase ni al votar. La rejilla de jugadores se
  adapta al alto de cada fase (densidades en game.css, medición en
  ui.js) para encajar entera de 4 a 12 en un iPhone normal.
  Arrastrar hacia abajo no
  recarga: shell fijo, overscroll bloqueado y gesto táctil frenado
  fuera de los scrolls internos reales. Solo hacen scroll la lista
  de jugadores, los ajustes, la portada y los modales, conservando
  su posición al re-renderizar.
- ID de jugador persistente en el dispositivo: si un invitado recarga,
  recupera su asiento y su rol. El anfitrión debe mantener la página
  abierta; si se desconecta, los demás ven la partida en pausa.
- Bots en el lobby y «Prueba rápida con bots» para jugar en solitario.
  Debate de 60 s a 4 minutos (las opciones largas son para Discord).
- Equilibrio en simulación con bots: el pueblo gana más en mesas
  pequeñas y los lobos en mesas grandes (los bots no debaten como
  personas; afinar con partidas reales). Caza v0.8.3, 3.600
  partidas completadas de 4 a 12 jugadores (11.614 intentos):
  acierto global 80,6 %; presa sola 85,4 %, con testigos 71,2 %,
  sigilosa 87,2 %, engañosa 83,3 % y brutal 66,2 %.

/* Wolf Valley — mapa de la narración grabada.
   Solo contiene datos: qué clip suena para cada anuncio público y el
   texto exacto grabado en cada MP3. La reproducción y la cola viven en
   voice.js; el ambiente, en ambient.js. Los clips no contienen nombres
   de jugadores: el detalle con nombres y roles revelados se lee en
   pantalla. Cargable desde Node para tests. */
(function (global) {
  "use strict";
  var config = (typeof module !== "undefined" && module.exports)
    ? require("./config.js")
    : global.Lobo.config;

  var BASE_PATH = "assets/audio/narration/";

  var CLIPS = [
    { id: "inicio-bienvenida", file: "inicio-bienvenida.mp3", duration: 6.08, text: "Bienvenidos a Wolf Valley. Cuando caiga la noche... nadie estará a salvo." },
    { id: "inicio-roles", file: "inicio-roles.mp3", duration: 6.49, text: "Los roles están repartidos. Mirad vuestra carta... y guardad bien vuestro secreto." },
    { id: "noche-1", file: "noche-1.mp3", duration: 6.53, text: "La primera noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-2", file: "noche-2.mp3", duration: 7.12, text: "La segunda noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-3", file: "noche-3.mp3", duration: 6.62, text: "La tercera noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-4", file: "noche-4.mp3", duration: 6.62, text: "La cuarta noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-5", file: "noche-5.mp3", duration: 6.35, text: "La quinta noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-6", file: "noche-6.mp3", duration: 6.58, text: "La sexta noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-7", file: "noche-7.mp3", duration: 6.67, text: "La séptima noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-8", file: "noche-8.mp3", duration: 6.94, text: "La octava noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-9", file: "noche-9.mp3", duration: 6.49, text: "La novena noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-10", file: "noche-10.mp3", duration: 6.53, text: "La décima noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-11", file: "noche-11.mp3", duration: 7.08, text: "La undécima noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-12", file: "noche-12.mp3", duration: 6.89, text: "La duodécima noche cae sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "noche-generica", file: "noche-generica.mp3", duration: 6.89, text: "La noche cae de nuevo sobre Wolf Valley. El pueblo duerme... pero no todos." },
    { id: "protector-despierta", file: "protector-despierta.mp3", duration: 5.44, text: "Protector... despierta. Elige a quién guardarás esta noche." },
    { id: "protector-duerme", file: "protector-duerme.mp3", duration: 3.3, text: "Protector... vuelve a dormir." },
    { id: "lobos-despiertan", file: "lobos-despiertan.mp3", duration: 4.49, text: "Lobos... despertad. Elegid a vuestra presa." },
    { id: "lobos-duermen", file: "lobos-duermen.mp3", duration: 3.17, text: "Lobos... volved a las sombras." },
    { id: "vidente-despierta", file: "vidente-despierta.mp3", duration: 5.39, text: "Vidente... despierta. Mira a alguien... y descubre su verdad." },
    { id: "vidente-duerme", file: "vidente-duerme.mp3", duration: 3.03, text: "Vidente... vuelve a dormir." },
    { id: "bruja-despierta", file: "bruja-despierta.mp3", duration: 3.8, text: "Bruja... despierta. Tus pociones esperan." },
    { id: "bruja-duerme", file: "bruja-duerme.mp3", duration: 2.85, text: "Bruja... vuelve a dormir." },
    { id: "amanecer-nadie", file: "amanecer-nadie.mp3", duration: 7.21, text: "Amanece en el valle. Todos han despertado. Esta noche... el pueblo ha tenido suerte." },
    { id: "amanecer-una", file: "amanecer-una.mp3", duration: 8.49, text: "Amanece en el valle. Y alguien... no ha despertado. Su nombre, y su secreto, están ante vosotros." },
    { id: "amanecer-dos", file: "amanecer-dos.mp3", duration: 8.58, text: "Amanece en el valle. Dos sillas han quedado vacías. Sus nombres, y sus secretos, están ante vosotros." },
    { id: "amanecer-varias", file: "amanecer-varias.mp3", duration: 9.17, text: "Amanece en el valle. La noche se ha cobrado varias vidas. Sus nombres, y sus secretos, están ante vosotros." },
    { id: "debate-inicio", file: "debate-inicio.mp3", duration: 5.67, text: "Pueblo, abrid los ojos. Debatid... y buscad al lobo entre vosotros." },
    { id: "debate-final", file: "debate-final.mp3", duration: 4.67, text: "El sol empieza a caer sobre el valle. Decidid pronto." },
    { id: "votacion-inicio", file: "votacion-inicio.mp3", duration: 4.89, text: "Es hora de votar. Señalad a quien creáis que es un lobo." },
    { id: "votacion-empate", file: "votacion-empate.mp3", duration: 5.71, text: "Hay empate. El pueblo duda... Votad de nuevo, solo entre los señalados." },
    { id: "votacion-sin-eliminado", file: "votacion-sin-eliminado.mp3", duration: 4.99, text: "El pueblo no se pone de acuerdo. Hoy... nadie caerá." },
    { id: "votacion-eliminado", file: "votacion-eliminado.mp3", duration: 4.76, text: "El pueblo ha hablado. La sentencia... está escrita." },
    { id: "cazador-dispara", file: "cazador-dispara.mp3", duration: 4.67, text: "Pero el Cazador, al caer... dispara una última vez." },
    { id: "cazador-resultado", file: "cazador-resultado.mp3", duration: 5.76, text: "El disparo resuena en todo el valle. Otra vida... se apaga." },
    { id: "victoria-pueblo", file: "victoria-pueblo.mp3", duration: 6.76, text: "El último lobo ha caído. Wolf Valley vuelve a dormir en paz. Gana el pueblo." },
    { id: "victoria-lobos", file: "victoria-lobos.mp3", duration: 6.39, text: "La luna se alza sobre un valle sin pastores. Los lobos... han ganado." },
    { id: "prueba-voz", file: "prueba-voz.mp3", duration: 5.12, text: "Soy la voz de Wolf Valley. Cuando hable... escuchad bien." },
    { id: "huellas-rio", file: "huellas-rio.mp3", duration: 5.03, text: "Pero el lobo ha dejado huellas. Se pierden... hacia el río." },
    { id: "huellas-bosque", file: "huellas-bosque.mp3", duration: 5.03, text: "Pero el lobo ha dejado huellas. Se pierden... hacia el bosque." },
    { id: "huellas-molino", file: "huellas-molino.mp3", duration: 4.94, text: "Pero el lobo ha dejado huellas. Se pierden... hacia el molino." },
    { id: "huellas-colina", file: "huellas-colina.mp3", duration: 5.21, text: "Pero el lobo ha dejado huellas. Se pierden... hacia la colina." },
    { id: "evento-niebla", file: "evento-niebla.mp3", duration: 5.53, text: "La niebla cubre Wolf Valley. Hoy, los votos serán anónimos." },
    { id: "evento-luna-llena", file: "evento-luna-llena.mp3", duration: 5.49, text: "Esta noche habrá luna llena. Ni la Vidente podrá ver con claridad." },
    { id: "evento-mercado", file: "evento-mercado.mp3", duration: 5.49, text: "Hoy hay mercado en la plaza. Las sospechas... vuelan de mano en mano." },
    { id: "evento-campana", file: "evento-campana.mp3", duration: 5.67, text: "La campana del pueblo suena. Hoy tendréis más tiempo para debatir." },
    { id: "evento-tormenta", file: "evento-tormenta.mp3", duration: 6.03, text: "Se acerca una tormenta. Debatid rápido... antes de que caiga la noche." },
    { id: "evento-calma", file: "evento-calma.mp3", duration: 5.26, text: "Un día de calma en el valle. Aprovechadlo... puede que no dure." },
    { id: "interrogatorio", file: "interrogatorio.mp3", duration: 4.76, text: "El pueblo señala a alguien. Que hable... y se defienda." },
    { id: "ultimas-palabras", file: "ultimas-palabras.mp3", duration: 3.89, text: "Antes de caer... que diga sus últimas palabras." },
    { id: "noche-movimiento", file: "noche-movimiento.mp3", duration: 4.89, text: "Que nadie hable. Cada uno... haga su movimiento en secreto." },
    { id: "investigacion", file: "investigacion.mp3", duration: 3.94, text: "El pueblo investiga. Buscad... la verdad." },
    { id: "pruebas", file: "pruebas.mp3", duration: 2.08, text: "Que hablen las pruebas." },
    { id: "ultimas-palabras-foco", file: "ultimas-palabras-foco.mp3", duration: 3.94, text: "Silencio. Escuchad sus últimas palabras." },
    { id: "identidad-sellada", file: "identidad-sellada.mp3", duration: 3.39, text: "Su identidad... sigue sellada." },
    { id: "sabotaje", file: "sabotaje.mp3", duration: 3.49, text: "Algo ha sido saboteado en el valle." },
    { id: "tareas-valle", file: "tareas-valle.mp3", duration: 3.71, text: "El valle respira. El pueblo ha cumplido." },
    { id: "testigo", file: "testigo.mp3", duration: 3.67, text: "Alguien vio algo... en la oscuridad." },
    { id: "mapa-noche", file: "mapa-noche.mp3", duration: 4.80, text: "Moveos en silencio. Nadie debe saber dónde vais." },
    { id: "no-todos-duermen", file: "no-todos-duermen.mp3", duration: 3.49, text: "No todos duermen... en Wolf Valley." },
    { id: "casi-ataque", file: "casi-ataque.mp3", duration: 5.03, text: "Alguien casi fue atacado esta noche. El lobo... falló." },
    { id: "sabotaje-faroles", file: "sabotaje-faroles.mp3", duration: 2.99, text: "Los faroles del valle se han apagado." },
    { id: "sabotaje-mercado", file: "sabotaje-mercado.mp3", duration: 2.99, text: "El mercado amanece cerrado." },
    { id: "sabotaje-campana", file: "sabotaje-campana.mp3", duration: 3.39, text: "Una campana falsa ha sonado en la noche." },
    { id: "tareas-completadas", file: "tareas-completadas.mp3", duration: 5.35, text: "El pueblo ha cumplido sus tareas. El valle... respira." },
    { id: "identidad-revelada", file: "identidad-revelada.mp3", duration: 3.49, text: "La identidad sellada... por fin se revela." },
    { id: "caza-fallida", file: "caza-fallida.mp3", duration: 2.80, text: "Quedan pistas de una caza fallida." },
    { id: "cuenta-atras", file: "cuenta-atras.mp3", duration: 6.39, text: "Todos listos. Que nadie hable. La noche cae... en tres... dos... uno..." },
    { id: "no-ha-despertado", file: "no-ha-despertado.mp3", duration: 3.39, text: "Alguien no ha despertado esta mañana." },
    { id: "no-ha-despertado-brutal", file: "no-ha-despertado-brutal.mp3", duration: 5.26, text: "Alguien no ha despertado. Y lo que queda... no es bonito." },
    { id: "carta-se-gira", file: "carta-se-gira.mp3", duration: 3.08, text: "Y su carta... se gira." },
    { id: "ultimas-maldice", file: "ultimas-maldice.mp3", duration: 4.94, text: "Con su último aliento... maldice a uno de vosotros." },
    { id: "ultimas-bendice", file: "ultimas-bendice.mp3", duration: 4.89, text: "Con su último aliento... bendice a uno de vosotros." },
    { id: "ultimas-acusa", file: "ultimas-acusa.mp3", duration: 4.26, text: "Con su último aliento... acusa a uno de vosotros." },
    { id: "ultimas-calla", file: "ultimas-calla.mp3", duration: 2.53, text: "Se marcha... en silencio." },
    { id: "sospechar", file: "sospechar.mp3", duration: 3.84, text: "Sospechad en silencio. Marcad a quién creéis lobo." },
    { id: "acusar", file: "acusar.mp3", duration: 3.96, text: "Hora de acusar. Señalad a una persona... para que hable." },
    { id: "resultado-pista", file: "resultado-pista.mp3", duration: 3.96, text: "Esto es lo que habéis encontrado. Leed vuestra pista." },
    { id: "revelar-pruebas", file: "revelar-pruebas.mp3", duration: 3.49, text: "Por turnos... mostrad vuestras pruebas." },
    { id: "debate-empieza", file: "debate-empieza.mp3", duration: 2.99, text: "Ahora... que hable el pueblo." },
    { id: "elegid-donde", file: "elegid-donde.mp3", duration: 6.08, text: "Elegid dónde iréis... ¿O... os quedaréis en casa... a salvo?" },
    { id: "pueblo-completo-tareas", file: "pueblo-completo-tareas.mp3", duration: 3.10, text: "El pueblo completó sus tareas." },
    { id: "sabotaje-fracaso", file: "sabotaje-fracaso.mp3", duration: 2.74, text: "El sabotaje... fracasó." },
    { id: "no-completo-tareas", file: "no-completo-tareas.mp3", duration: 3.33, text: "El pueblo no completó sus tareas." },
    { id: "sabotaje-faroles-efecto", file: "sabotaje-faroles-efecto.mp3", duration: 3.83, text: "Las pistas de hoy serán más débiles." },
    { id: "sabotaje-mercado-efecto", file: "sabotaje-mercado-efecto.mp3", duration: 2.37, text: "Hoy no habrá pistas." },
    { id: "sabotaje-campana-efecto", file: "sabotaje-campana-efecto.mp3", duration: 3.10, text: "Tendréis muy poco tiempo para acusar." },
    { id: "sabotaje-faroles-sin-pistas", file: "sabotaje-faroles-sin-pistas.mp3", duration: 3.87, text: "Hoy nadie verá las sospechas de los demás." },
    { id: "sabotaje-faroles-votos", file: "sabotaje-faroles-votos.mp3", duration: 2.47, text: "Hoy, los votos serán anónimos." },
    { id: "sabotaje-mercado-sin-pistas", file: "sabotaje-mercado-sin-pistas.mp3", duration: 3.33, text: "Hoy el acusado no podrá defenderse." },
    { id: "intro-1", file: "intro-1.mp3", duration: 7.64, text: "Bienvenidos a Wolf Valley. Entre vosotros se esconden los lobos. Nadie debe saber tu rol." },
    { id: "intro-2", file: "intro-2.mp3", duration: 8.10, text: "Cada noche elegiréis dónde ir... o dormir en casa, a salvo. Los lobos solo pueden cazar donde estén." },
    { id: "intro-3", file: "intro-3.mp3", duration: 6.78, text: "Completad las tareas del valle. Si el pueblo cumple, el sabotaje de los lobos fracasará." },
    { id: "intro-pistas", file: "intro-pistas.mp3", duration: 6.14, text: "Al amanecer habrá pistas. Mostradlas por turnos, debatid... y acusad." },
    { id: "intro-sin-pistas", file: "intro-sin-pistas.mp3", duration: 4.83, text: "Al amanecer, debatid con lo que habéis visto... y acusad." },
    { id: "intro-4", file: "intro-4.mp3", duration: 6.87, text: "El acusado se defenderá y el pueblo votará. Quien caiga tendrá últimas palabras." },
    { id: "intro-5", file: "intro-5.mp3", duration: 12.69, text: "Los fantasmas seguirán ayudando con tareas difíciles y susurros. Si caen todos los lobos, gana el pueblo. Si los lobos igualan al pueblo... ganan ellos." },
    { id: "intro-clasico-1", file: "intro-clasico-1.mp3", duration: 9.05, text: "Bienvenidos a Wolf Valley. Jugáis al modo clásico: entre vosotros se esconden los lobos, y nadie debe saber tu rol." },
    { id: "intro-clasico-2", file: "intro-clasico-2.mp3", duration: 8.24, text: "Cada noche, en silencio, los lobos elegirán a su presa y los roles especiales usarán su poder." },
    { id: "intro-clasico-3", file: "intro-clasico-3.mp3", duration: 10.60, text: "Los fantasmas seguirán susurrando a los vivos. Si caen todos los lobos, gana el pueblo. Si los lobos igualan al pueblo... ganan ellos." },
    { id: "cupido-elige", file: "cupido-elige.mp3", duration: 3.60, text: "Cupido... elige a dos enamorados." },
    { id: "enamorados-unidos", file: "enamorados-unidos.mp3", duration: 3.64, text: "Dos corazones han quedado unidos esta noche." },
    { id: "muere-de-pena", file: "muere-de-pena.mp3", duration: 4.42, text: "El amor también mata. Alguien ha muerto de pena." },
    { id: "ganan-enamorados", file: "ganan-enamorados.mp3", duration: 2.28, text: "¡Ganan los enamorados!" }
  ];

  var byId = {};
  CLIPS.forEach(function (clip) {
    clip.src = BASE_PATH + clip.file;
    byId[clip.id] = clip;
  });

  function clip(id) {
    return byId[id] || null;
  }

  function nightClip(nightNumber) {
    var n = Number(nightNumber) || 1;
    return n >= 1 && n <= 12 ? "noche-" + n : "noche-generica";
  }

  function dawnClip(deaths) {
    var n = Number(deaths) || 0;
    if (n <= 0) return "amanecer-nadie";
    if (n === 1) return "amanecer-una";
    if (n === 2) return "amanecer-dos";
    return "amanecer-varias";
  }

  function roleClip(role, waking) {
    if (role === "lobo") return waking ? "lobos-despiertan" : "lobos-duermen";
    /* Cupido despierta eligiendo y se duerme con los corazones
       ya unidos: sin nombres, como todo clip. */
    if (role === "cupido")
      return waking ? "cupido-elige" : "enamorados-unidos";
    if (role === "protector" || role === "vidente" || role === "bruja")
      return role + (waking ? "-despierta" : "-duerme");
    return null;
  }

  /* Resultado de las últimas palabras según el poder elegido; el
     nombre de quien cae y de quien recibe el poder se lee en pantalla. */
  function lastWordsClip(power) {
    if (power === "maldecir") return "ultimas-maldice";
    if (power === "bendecir") return "ultimas-bendice";
    if (power === "acusar") return "ultimas-acusa";
    return "ultimas-calla";
  }

  /* Traduce el evento público del motor (cue + datos públicos) a los
     clips que deben sonar, en orden. Un anuncio puede llevar varios
     clips (bienvenida + roles) y voice.js los encadena sin solapar. */
  function clipsForEvent(event) {
    if (!event || typeof event !== "object") return [];
    var ids = [];
    if (Array.isArray(event.clips)) ids = event.clips.slice();
    else if (event.clip) ids = [event.clip];
    else switch (event.cue) {
      case "start": ids = ["inicio-bienvenida", "inicio-roles"]; break;
      case "intro":
        /* Explicación al empezar, antes del reparto: frases
           cortas con la voz misteriosa, adaptadas al modo elegido
           en la sala (mapa o clásico) y, en ambos, la del
           amanecer según haya pistas o no. La secuencia y los
           textos en pantalla salen de config (introClipIds /
           introLines), frase a frase. El anfitrión puede saltarla. */
        ids = config.introClipIds(event.cluesEnabled,
                                  event.valleVivo);
        break;
      case "countdown": ids = ["cuenta-atras"]; break;
      case "night":
        /* El clip de la noche ya dice «el pueblo duerme… pero no
           todos» (no se añade «no todos duermen», que repetía la
           idea). Solo la primera noche en modo mapa suena justo
           después, en la misma cola, la pregunta de dónde ir;
           las noches posteriores terminan en «…pero no todos» y
           en clásico nunca suena, porque allí cada rol despierta
           por turnos. La puerta de narración de app.js espera a
           que acabe el audio que toque antes de arrancar el
           temporizador de elección. */
        ids = [nightClip(event.nightNumber)];
        if (event.simultaneous && Number(event.nightNumber) === 1)
          ids.push("elegid-donde");
        /* Primera noche con Cupido (mesas de 8+): la voz le
           llama en su pantalla camuflada, sin decir quién es. */
        if (event.cupid) ids.push("cupido-elige");
        break;
      case "night-game":
        /* Si Cupido unió dos corazones en Medianoche, se anuncia
           sin nombres antes de moveros en silencio. */
        ids = event.lovers
          ? ["enamorados-unidos", "mapa-noche"] : ["mapa-noche"];
        break;
      case "wake": ids = [roleClip(event.role, true)]; break;
      case "sleep": ids = [roleClip(event.role, false)]; break;
      case "dawn":
        /* Segundo momento del amanecer: quién no ha despertado.
           Tareas y sabotaje ya sonaron antes, en su momento. */
        ids = [dawnClip(event.deaths)];
        if (event.pena) ids.push("muere-de-pena");
        if (event.unsealed) ids.push("identidad-revelada");
        if (event.almostAttack) ids.push("casi-ataque");
        break;
      case "dawn-tasks":
        /* Primer momento, con la voz misteriosa como todo el
           amanecer: tareas completadas (y el sabotaje fracasó, si
           la manada lo intentó) o el pueblo no las completó y el
           sabotaje se aplica: primero eso, después el clip del
           sabotaje concreto y después el de su efecto, explicando
           lo que hace hoy. La pantalla muestra la misma frase
           corta. La puerta de narración espera a que acaben los
           clips antes de pasar al segundo momento. */
        if (event.sabotageBlocked)
          ids = ["pueblo-completo-tareas", "sabotaje-fracaso"];
        else if (event.sabotage && event.cluesEnabled === false &&
            event.sabotage !== "campana") {
          /* Sin pistas, faroles y mercado explican su efecto con
             su clip propio (sospechas ocultas / sin defensa), igual
             que con pistas: nombre y efecto, todo grabado. Con
             faroles se añade el clip de votos anónimos, porque
             también oculta los votos en vivo. */
          ids = ["no-completo-tareas",
                 "sabotaje-" + event.sabotage,
                 "sabotaje-" + event.sabotage + "-sin-pistas"];
          if (event.sabotage === "faroles")
            ids.push("sabotaje-faroles-votos");
        } else if (event.sabotage) {
          ids = ["no-completo-tareas",
                 "sabotaje-" + event.sabotage,
                 "sabotaje-" + event.sabotage + "-efecto"];
          if (event.sabotage === "faroles")
            ids.push("sabotaje-faroles-votos");
        }
        else if (event.tasksDone)
          ids = ["pueblo-completo-tareas"];
        else
          ids = ["no-completo-tareas"];
        break;
      case "lastwords-written":
        /* Texto escrito por quien cae: voz del dispositivo. */
        ids = [];
        break;
      case "investigate":
        ids = ["investigacion"];
        if (event.failedHunt) ids.push("caza-fallida");
        break;
      case "unsealed": ids = ["identidad-revelada"]; break;
      case "evidence-round": ids = ["revelar-pruebas"]; break;
      case "evidence-show": ids = []; break;
      case "sealed": ids = ["identidad-sellada"]; break;
      case "interrogation": ids = ["interrogatorio"]; break;
      case "sospecha": ids = ["sospechar"]; break;
      case "acusacion": ids = ["acusar"]; break;
      case "resultado": ids = ["resultado-pista"]; break;
      case "lastwords": ids = ["ultimas-palabras-foco"]; break;
      case "lastwords-result": ids = [lastWordsClip(event.power)]; break;
      case "cinematic-vote": ids = ["votacion-eliminado"]; break;
      case "cinematic-night":
        /* El amanecer ya anunció que alguien no ha despertado; aquí
           solo suena la variante brutal, que aporta algo nuevo. */
        ids = event.brutal ? ["no-ha-despertado-brutal"] : [];
        break;
      case "reveal-card": ids = ["carta-se-gira"]; break;
      case "debate":
        /* Con Cerrar mercado se salta Ver pistas: suena el clip
           del mercado cerrado y después el de sospechar. */
        ids = event.mercadoClosed
          ? ["sabotaje-mercado", "debate-empieza"]
          : ["debate-empieza"];
        break;
      case "debate-final": ids = ["debate-final"]; break;
      case "vote": ids = ["votacion-inicio"]; break;
      case "runoff": ids = ["votacion-empate"]; break;
      case "verdict-none": ids = ["votacion-sin-eliminado"]; break;
      case "verdict-eliminated":
        ids = ["votacion-eliminado"];
        if (event.pena) ids.push("muere-de-pena");
        break;
      case "pena": ids = ["muere-de-pena"]; break;
      case "hunter": ids = ["cazador-dispara"]; break;
      case "hunter-result":
        /* El disparo ya sonó al anunciarse; la carta que cae después
           no lo repite. Si la bala mató de pena a la pareja, eso
           sí suena. */
        ids = event.cinematic ? [] : ["cazador-resultado"];
        if (event.pena) ids.push("muere-de-pena");
        break;
      case "victory-pueblo": ids = ["victoria-pueblo"]; break;
      case "victory-lobos": ids = ["victoria-lobos"]; break;
      case "victory-enamorados": ids = ["ganan-enamorados"]; break;
      case "test": ids = ["prueba-voz"]; break;
      default: ids = []; break;
    }
    return ids.filter(function (id) { return !!byId[id]; });
  }

  function durationFor(ids) {
    return (ids || []).reduce(function (total, id) {
      var found = byId[id];
      return total + (found ? found.duration : 0);
    }, 0);
  }

  var narration = {
    BASE_PATH: BASE_PATH,
    CLIPS: CLIPS,
    clip: clip,
    nightClip: nightClip,
    dawnClip: dawnClip,
    roleClip: roleClip,
    lastWordsClip: lastWordsClip,
    clipsForEvent: clipsForEvent,
    durationFor: durationFor
  };

  global.Lobo = global.Lobo || {};
  global.Lobo.narration = narration;
  if (typeof module !== "undefined" && module.exports) module.exports = narration;
})(typeof window !== "undefined" ? window : globalThis);


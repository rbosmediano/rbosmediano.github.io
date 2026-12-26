"use strict";
/* Pio Island · exportar e importar la escena del editor en JSON
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Exportar / importar escena ----------
   Un JSON con TODOS los cambios del editor (todas las salas:
   suelo, cielo, fondo, objetos añadidos, transformaciones,
   textos de carteles y respawns), listo para compartir desde
   el iPhone por chat y dejarlo fijo en el código al publicar.
   Importar valida y limpia igual que al cargar el guardado
   (cleanSceneZone) y solo aplica tras confirmar. */
function sceneZoneIsEmpty(d) {
  return !d || (!d.floor && !d.sky && !d.bg &&
    !(d.objects || []).length &&
    !Object.keys(d.transforms || {}).length &&
    !Object.keys(d.signTexts || {}).length &&
    !Object.keys(d.respawns || {}).length &&
    !Object.keys(d.hidden || {}).length);
}
function cleanSceneZones(rawZones) {
  var zones = {};
  if (!rawZones || typeof rawZones !== "object" ||
      Array.isArray(rawZones)) return zones;
  SCENE_ZONES.forEach(function (z) {
    if (!rawZones[z]) return;
    var d = cleanSceneZone(rawZones[z]);
    if (!sceneZoneIsEmpty(d)) zones[z] = d;
  });
  return zones;
}
function sceneEditorSummary(zones) {
  var names = Object.keys(zones), objects = 0, moves = 0,
    signs = 0, respawns = 0, layers = 0;
  names.forEach(function (z) {
    var d = zones[z];
    objects += (d.objects || []).length;
    moves += Object.keys(d.transforms || {}).length;
    signs += Object.keys(d.signTexts || {}).length;
    respawns += Object.keys(d.respawns || {}).length;
    layers += (d.floor ? 1 : 0) + (d.sky ? 1 : 0) + (d.bg ? 1 : 0);
  });
  if (!names.length) return "sin cambios (la isla tal cual viene)";
  var parts = [names.length + (names.length === 1 ? " sala" : " salas") +
    " (" + names.map(function (z) {
      return ZONE_LABEL[z] || z;
    }).join(", ") + ")"];
  if (objects) parts.push(objects + (objects === 1
    ? " pieza añadida" : " piezas añadidas"));
  if (moves) parts.push(moves + (moves === 1
    ? " elemento movido" : " elementos movidos"));
  if (signs) parts.push(signs + (signs === 1
    ? " texto de cartel" : " textos de cartel"));
  if (respawns) parts.push(respawns + (respawns === 1
    ? " respawn" : " respawns"));
  if (layers) parts.push(layers + (layers === 1
    ? " cambio de suelo/cielo/fondo" : " cambios de suelo/cielo/fondo"));
  return parts.join(" · ");
}
function sceneExportPayload() {
  saveSceneEditor(); /* poda lo que volvió a su sitio */
  return {
    app: "Pio Island",
    kind: "pio-island-scene-editor",
    format: 1,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    scene: { zones: cleanSceneZones(sceneEditorState.zones) }
  };
}
function downloadSceneFile(blob, filename) {
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}
document.getElementById("sceneExportBtn").addEventListener("click",
  function () {
    if (!sceneEditorActive()) { syncSceneEditorAccess(); return; }
    try {
      var payload = sceneExportPayload();
      var text = JSON.stringify(payload, null, 2);
      var stamp = payload.exportedAt.slice(0, 10) + "-" +
        payload.exportedAt.slice(11, 16).replace(":", "");
      var filename = "pio-island-escena-" + stamp + ".json";
      var summary = sceneEditorSummary(payload.scene.zones);
      var blob = new Blob([text], { type: "application/json" });
      var file = null;
      try {
        file = new File([blob], filename,
          { type: "application/json" });
      } catch (e) { file = null; }
      /* En el iPhone, la hoja de compartir deja pasarlo por
         chat al momento; donde no se pueda, se descarga. */
      if (file && navigator.share && navigator.canShare &&
          navigator.canShare({ files: [file] })) {
        navigator.share({
          files: [file],
          title: "Escena de Pio Island",
          text: "Cambios del editor admin de Pio Island: " + summary
        }).then(function () {
          sceneEditorMsg("📤 Escena compartida: " + summary + ".");
          sfx("sparkle");
        }).catch(function (err) {
          if (err && err.name === "AbortError") {
            sceneEditorMsg("Compartir cancelado: tu escena sigue guardada en este dispositivo.");
          } else {
            downloadSceneFile(blob, filename);
            sceneEditorMsg("💾 Escena descargada (" + filename + "): " +
              summary + ". Pásala por chat para dejarla fija en el juego.");
            sfx("sparkle");
          }
        });
      } else {
        downloadSceneFile(blob, filename);
        sceneEditorMsg("💾 Escena descargada (" + filename + "): " +
          summary + ". Pásala por chat para dejarla fija en el juego.");
        sfx("sparkle");
      }
    } catch (e) {
      sceneEditorMsg("No se pudo exportar la escena en este navegador.");
    }
  });
var pendingSceneImport = null;
function hideSceneImportConfirm() {
  pendingSceneImport = null;
  var box = document.getElementById("sceneImportConfirm");
  if (box) box.hidden = true;
}
document.getElementById("sceneImportBtn").addEventListener("click",
  function () {
    if (!sceneEditorActive()) { syncSceneEditorAccess(); return; }
    document.getElementById("sceneImportFile").click();
  });
document.getElementById("sceneImportFile").addEventListener("change",
  function () {
    var file = this.files && this.files[0];
    this.value = "";
    hideSceneImportConfirm();
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      sceneEditorMsg("Ese archivo es demasiado grande para ser una escena de Pio Island.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""));
        if (!parsed || typeof parsed !== "object" ||
            Array.isArray(parsed)) throw new Error("formato");
        if (parsed.kind && parsed.kind !== "pio-island-scene-editor")
          throw new Error("tipo");
        var rawZones = null;
        if (parsed.scene && parsed.scene.zones)
          rawZones = parsed.scene.zones;
        else if (parsed.zones) rawZones = parsed.zones;
        else if (parsed.data &&
            (typeof parsed.data[PIO_STORAGE_PREFIX + "sceneEditor"] === "string" ||
             typeof parsed.data[PIO_LEGACY_STORAGE_PREFIX + "sceneEditor"] === "string"))
          /* Copia de seguridad nueva o de la version anterior */
          rawZones = (JSON.parse(
            parsed.data[PIO_STORAGE_PREFIX + "sceneEditor"] ||
            parsed.data[PIO_LEGACY_STORAGE_PREFIX + "sceneEditor"]) || {}).zones;
        if (!rawZones || typeof rawZones !== "object" ||
            Array.isArray(rawZones)) throw new Error("escena");
        pendingSceneImport = cleanSceneZones(rawZones);
        document.getElementById("sceneImportSummary").textContent =
          "📂 Escena válida" +
          (parsed.version ? " (versión " + parsed.version + ")" : "") +
          ": " + sceneEditorSummary(pendingSceneImport) +
          ". Si la aplicas, sustituirá todos los cambios actuales del editor en este dispositivo.";
        document.getElementById("sceneImportConfirm").hidden = false;
        sceneEditorMsg("");
        sfx("pop");
      } catch (e) {
        hideSceneImportConfirm();
        sceneEditorMsg("Ese archivo no es una escena válida de Pio Island.");
      }
    };
    reader.onerror = function () {
      hideSceneImportConfirm();
      sceneEditorMsg("No se pudo leer ese archivo.");
    };
    reader.readAsText(file);
  });
document.getElementById("sceneImportCancelBtn").addEventListener("click",
  function () {
    hideSceneImportConfirm();
    sceneEditorMsg("Importación cancelada: tu escena sigue como estaba.");
    sfx("pop");
  });
document.getElementById("sceneImportApplyBtn").addEventListener("click",
  function () {
    if (!sceneEditorActive()) { syncSceneEditorAccess(); return; }
    if (!pendingSceneImport) { hideSceneImportConfirm(); return; }
    var zones = pendingSceneImport;
    hideSceneImportConfirm();
    sceneEditorState.zones = zones;
    sceneEditorState.defaultScene = DEFAULT_SCENE_ID;
    sceneEditorSel = "";
    saveSceneEditor();
    if (roomGeom) layoutRoom(me.zone);
    refreshSceneRoom();
    renderSceneEditor("top");
    sceneEditorMsg("✅ Escena aplicada: " +
      sceneEditorSummary(zones) + ".");
    sfx("sparkle");
  });

document.getElementById("menuBtn").addEventListener("click", function () {
  if (sceneEditorOpen) closeSceneEditor();
});
function layoutRoom(zoneId) {
  currentSceneryZone = zoneId;
  var gameEl = $("#game"), stage = $("#stage");
  var gr = gameEl.getBoundingClientRect(), wr = worldEl.getBoundingClientRect();
  if (!gr.width || !gr.height || !stage) return;
  var floorFrac = { tiovivo: 0.5, plaza: 0.52, tiendas: 0.52, cafe: 0.56, parque: 0.5, pista: 0.5, disco: 0.54, faro: 0.52, faroInt: 0.56, montana: 0.5, granja: 0.52, bosque: 0.5, biblioteca: 0.56, circuito: 0.5, playa: 0.5, muelle: 0.5, nido: 0.54, tienda: 0.56, mascotasInt: 0.56, refugio: 0.56, agencia: 0.56, jardin: 0.5 }[zoneId] || 0.52;
  /* Encuadre tipo Club Penguin en navegador: la sala es un
     escenario enmarcado con proporción controlada (entre 0,80
     y 1,68), centrado sobre el azul de la página y con la
     barra de herramientas debajo, fuera de la sala. Así el
     juego ya no se ve tan cerca ni las texturas se estiran en
     el móvil vertical: allí el escenario conserva su proporción
     y el resto es el panel de controles. */
  var topH = ($("#topbar") || {}).offsetHeight || 52;
  var dockEl = $("#dock");
  /* En móvil vertical la barra de abajo es solo Social + chat +
     Decir (las acciones viven en Social), así que el escenario
     aprovecha casi todo el alto */
  var dockReserve = (dockEl ? dockEl.offsetHeight : 68) + 18;
  var availW = Math.max(280, gr.width - (gr.width <= 700 ? 12 : 28));
  var availH = Math.max(220, gr.height - topH - dockReserve - 16);
  var aspect = availW / availH, w, h;
  /* Proporción controlada también en móvil vertical: nunca
     más estrecho que 0,74 (0,80 en ventana alta de
     escritorio). Antes bajaba a 0,66 y el escenario se
     estiraba a todo el alto: paredes altísimas y fondos
     deformados. Ahora ocupa lo máximo sin deformar —la
     pared va atada al ancho, ver dh— y el resto es el azul
     de la página, como en navegador. */
  var portraitPhone = gr.width <= 700 && gr.height > gr.width;
  var minAspect = portraitPhone ? 0.74 : 0.8;
  if (aspect > 1.68) { h = availH; w = h * 1.68; }
  else if (aspect < minAspect) { w = availW; h = Math.min(availH, w / minAspect); }
  else { w = availW; h = availH; }
  w = Math.round(w); h = Math.round(h);
  var rootStyle = document.documentElement.style;
  rootStyle.setProperty("--stage-w", w + "px");
  rootStyle.setProperty("--stage-h", h + "px");
  stage.style.width = w + "px";
  stage.style.height = h + "px";
  stage.style.left = Math.max(0, Math.round((wr.width - w) / 2)) + "px";
  stage.style.top = Math.max(0, Math.round((wr.height - h) / 2)) + "px";
  /* La barra ya tiene su alto definitivo: el panel Social y los
     avisos se abren justo encima de ella */
  var dockClear = (dockEl ? dockEl.offsetHeight : 68) + 18;
  rootStyle.setProperty("--dock-clear", dockClear + "px");
  /* Altura de diseño atada al ANCHO, no al alto disponible:
     dh nunca pasa de w (proporción de diseño 1:1). Los fondos
     mezclan anchos según W y altos según DH/FT; si DH crecía
     con el alto del móvil, paredes, ventanas y puertas se
     estiraban en vertical y el pollito quedaba diminuto en
     comparación. Con dh = min(h, w) cada sala se dibuja con
     las mismas proporciones en cualquier dispositivo y el
     alto que sobra va al suelo, para caminar. */
  var dh = Math.min(h, w);
  var floorTop = dh * floorFrac;
  var floorBottom = h - clamp(h * 0.05, 20, 36);
  var chickW = clamp(Math.min(w * 0.108, h * 0.148), 40, 82);
  roomGeom = { w: w, h: h, dh: dh, vw: w, vh: h,
    ox: 0, oy: 0, iso: isoAxes(w, floorTop, floorBottom),
    floorTop: floorTop, floorBottom: floorBottom,
    base: clamp(chickW * 13.5, Math.min(w * 0.94, 420), 1250),
    chickW: chickW };
  rootStyle.setProperty("--chick-w", chickW + "px");
  rootStyle.setProperty("--tag-fs",
    clamp(roomGeom.chickW * 0.24, 10.5, 13.5).toFixed(1) + "px");
  rootStyle.setProperty("--bubble-fs",
    clamp(roomGeom.chickW * 0.3, 12.5, 15).toFixed(1) + "px");
  var sc = $("#scenery");
  /* La sala se compone con cada elemento independiente (cielo,
     fondo, edificios, suelo, decoración) sin cambiar el orden
     del dibujo; solo el admin puede moverlos o eliminarlos. */
  sc.innerHTML = composeSceneRoomSVG(zoneId, ROOM_SCENERY[zoneId](),
    isoFloorSVG(zoneId));
  if (typeof applyScenePieces === "function") applyScenePieces(zoneId);
  var svg = sc.querySelector("svg");
  if (svg) {
    svg.style.width = w + "px"; svg.style.height = h + "px";
    svg.style.transform = "none";
  }
  buildFurniture(zoneId);
  if (typeof buildSceneObjects === "function") buildSceneObjects(zoneId);
  /* Quien esté sentado va con su asiento tal como se dibuja
     en esta sala: banco movido, pollito movido con él. */
  if (zoneId === me.zone &&
      typeof syncSeatedActorsToSeats === "function")
    syncSeatedActorsToSeats();
  if (typeof applySceneHtmlSigns === "function")
    applySceneHtmlSigns(zoneId);
  if (typeof buildSceneRespawnMarkers === "function")
    buildSceneRespawnMarkers();
  if (typeof applySceneSky === "function") applySceneSky(zoneId);
  if (typeof sceneEditorRoomChanged === "function") sceneEditorRoomChanged(zoneId);
  if (typeof updateSceneSelectionBox === "function")
    requestAnimationFrame(updateSceneSelectionBox);
  positionRoomButtons(zoneId);
  if (typeof updateClueMarker === "function") updateClueMarker();
  if (typeof updateCodeGlyphs === "function") updateCodeGlyphs();
  if (typeof resizeSnow === "function") resizeSnow();
  if (typeof resizeFx === "function") resizeFx();
  /* Letreros de viaje en las esquinas del escenario */
  $("#signLeft").style.left = "8px";
  $("#signRight").style.right = "8px";
}

/* Obstáculos en coordenadas lógicas de cada sala de frente
   (x = 5 + 90·u, y = minY + (94-minY)·v del mueble que representan) */
var ZONES = {
  parque: { name: "El parque", minY: 56,
    /* estanque helado, columpios, pinos, bancos, muñeco y cartel */
    obstacles: [{ x: 28.4, y: 82.6, rx: 18, ry: 7 }, { x: 77, y: 67.4, rx: 12, ry: 3.4 },
      { x: 12.2, y: 62.8, rx: 5.5, ry: 2.4 }, { x: 35.6, y: 61.3, rx: 5.5, ry: 2.4 },
      { x: 90.5, y: 62.1, rx: 5.5, ry: 2.4 }, { x: 61.7, y: 68.2, rx: 5.5, ry: 2.6 },
      { x: 68, y: 79.6, rx: 8, ry: 2.8 }, { x: 84.2, y: 84.1, rx: 8, ry: 2.8 },
      { x: 43.7, y: 79.9, rx: 5, ry: 1.8 }, { x: 68, y: 89.4, rx: 6, ry: 2 }],
    /* Al Bosque se va por el camino de arriba, no por un lado */
    left: null, right: "tiovivo" },
  pista: { name: "Pista de hielo", minY: 56,
    /* solo los bordes: farolas, pinos, muñeco y carteles.
       El centro queda libre para patinar con inercia. */
    obstacles: [{ x: 9.95, y: 67.4, rx: 3.4, ry: 2 }, { x: 90.05, y: 67.4, rx: 3.4, ry: 2 },
      { x: 16.7, y: 62.1, rx: 5, ry: 2.2 }, { x: 83.3, y: 62.1, rx: 5, ry: 2.2 },
      { x: 86, y: 86.4, rx: 5.5, ry: 2.6 },
      { x: 86, y: 73.1, rx: 4, ry: 1.8 }, { x: 17.6, y: 69.7, rx: 5, ry: 1.8 }],
    left: "circuito", right: null },
  plaza: { name: "Plaza central", minY: 58,
    /* fuente, arbusto, muñeco de nieve y bancos */
    obstacles: [{ x: 50, y: 77.1, rx: 13, ry: 5 }, { x: 19, y: 71, rx: 6, ry: 2.6 },
      { x: 81.1, y: 70.2, rx: 6, ry: 3 }, { x: 30.2, y: 82.5, rx: 8, ry: 2.8 },
      { x: 67.1, y: 83.2, rx: 8, ry: 2.8 }, { x: 59.5, y: 66, rx: 3.4, ry: 1.8 }],
    left: "tiovivo", right: "tiendas" },
  tiovivo: { name: "El Tiovivo", minY: 56,
    /* tiovivo a la izquierda, banco, farola y cartel; delante
       del puesto de algodón (x≈79) se camina sin obstáculos */
    obstacles: [{ x: 41, y: 73.5, rx: 15, ry: 4.6 },
      { x: 16.7, y: 87.9, rx: 8, ry: 2.8 },
      { x: 9.5, y: 75.8, rx: 3.2, ry: 2 },
      { x: 41, y: 91.3, rx: 6, ry: 2 }],
    left: "parque", right: "plaza" },
  tiendas: { name: "Plaza de tiendas", minY: 58,
    /* maceteros de flores delante de cada tienda, bancos y farolas */
    obstacles: [{ x: 17.6, y: 73.1, rx: 7, ry: 2.6 }, { x: 50, y: 73.8, rx: 7, ry: 2.6 },
      { x: 82, y: 74.6, rx: 7, ry: 2.6 },
      { x: 33.8, y: 85.4, rx: 8, ry: 2.8 }, { x: 66.2, y: 85.4, rx: 8, ry: 2.8 },
      { x: 9, y: 78.9, rx: 3.2, ry: 2 }, { x: 91, y: 78.9, rx: 3.2, ry: 2 }],
    /* La Cafetería se entra por su puerta; a la derecha, la Playa */
    left: "plaza", right: "playa" },
  disco: { name: "Discoteca", minY: 60,
    /* sofás de los lados; el centro es la pista de baile */
    obstacles: [{ x: 18.5, y: 81.8, rx: 10, ry: 3.4 }, { x: 81.5, y: 81.8, rx: 10, ry: 3.4 }],
    /* Interior con puerta: solo se sale por su SALIR */
    left: null, right: null },
  cafe: { name: "Cafetería Maíz Feliz", minY: 64,
    /* barra, tres mesas y sofá; la puerta de la izquierda
       queda libre para entrar y salir caminando */
    obstacles: [{ x: 73.4, y: 70, rx: 16, ry: 3.2 },
      { x: 41, y: 78.4, rx: 8, ry: 2.8 }, { x: 64.4, y: 84.4, rx: 8, ry: 2.8 },
      { x: 84.2, y: 80.2, rx: 8, ry: 2.8 }, { x: 24.8, y: 83.8, rx: 10, ry: 3 },
      { x: 75.2, y: 88, rx: 7, ry: 2.2 }],
    /* A la Cafetería solo se entra por su puerta: sin salidas
       por los bordes */
    left: null, right: null },
  faro: { name: "El Faro", minY: 58,
    /* telescopio, banco, farola, caja y roca */
    obstacles: [{ x: 69.8, y: 79.6, rx: 6, ry: 2.6 }, { x: 46.4, y: 88.2, rx: 8, ry: 2.8 },
      { x: 87.8, y: 76, rx: 3.2, ry: 2 }, { x: 19.4, y: 92.2, rx: 6, ry: 2.6 },
      { x: 32, y: 77.8, rx: 5.5, ry: 2.4 }],
    left: null, right: null },
  montana: { name: "La Montaña", minY: 56,
    /* cartel trineo, muñeco, tronco, farola, pino y roca */
    obstacles: [{ x: 80.6, y: 87.2, rx: 6, ry: 2 }, { x: 16.7, y: 81.8, rx: 5.5, ry: 2.6 },
      { x: 33.8, y: 89.4, rx: 8, ry: 2.8 }, { x: 90.5, y: 72, rx: 3.2, ry: 2 },
      { x: 42.8, y: 68.9, rx: 5, ry: 2.2 }, { x: 12.2, y: 91, rx: 6, ry: 2.4 }],
    left: null, right: "granja" },
  granja: { name: "La Granja", minY: 58,
    /* maizal, espantapájaros, bala de heno, caja y farolas */
    obstacles: [{ x: 71.6, y: 91.8, rx: 11, ry: 2.6 }, { x: 54.5, y: 75.3, rx: 5, ry: 2.4 },
      { x: 19.4, y: 84.6, rx: 7, ry: 2.8 }, { x: 35.6, y: 89.7, rx: 6.5, ry: 2.6 },
      { x: 89.6, y: 76, rx: 3.2, ry: 2 }, { x: 9.5, y: 76, rx: 3.2, ry: 2 }],
    left: "montana", right: null },
  circuito: { name: "Pista de carreras", minY: 56,
    /* cartel COCHE, neumáticos, conos, farolas y caja; el
       camino de arriba a la derecha queda libre para el Tiovivo */
    obstacles: [{ x: 50, y: 73.5, rx: 6, ry: 2 },
      { x: 76.1, y: 89.4, rx: 7, ry: 2.8 }, { x: 32, y: 80.3, rx: 3.4, ry: 1.8 },
      { x: 68, y: 80.3, rx: 3.4, ry: 1.8 }, { x: 10.4, y: 73.5, rx: 3.2, ry: 2 },
      { x: 92.3, y: 73.5, rx: 3.2, ry: 2 }, { x: 11.3, y: 88.7, rx: 6, ry: 2.6 }],
    left: null, right: "pista" },
  bosque: { name: "Bosque nevado", minY: 56,
    /* cartel escondite, fogata, tienda, tronco, arbusto y farola */
    obstacles: [{ x: 18.5, y: 87.9, rx: 7, ry: 2 }, { x: 50, y: 83.4, rx: 9, ry: 3 },
      { x: 80.6, y: 76.5, rx: 10, ry: 3.2 }, { x: 78.8, y: 91, rx: 8, ry: 2.8 },
      { x: 32, y: 75, rx: 6, ry: 2.4 }, { x: 10.4, y: 72.7, rx: 3.2, ry: 2 }],
    /* Al Parque se vuelve por el caminito de abajo */
    left: null, right: null },
  faroInt: { name: "Interior del Faro", minY: 60,
    /* telescopio, banco, planta, caja y estantería */
    obstacles: [{ x: 66.2, y: 81.1, rx: 6, ry: 2.6 }, { x: 45.5, y: 89.2, rx: 8, ry: 2.8 },
      { x: 88.7, y: 78.7, rx: 4, ry: 2.2 }, { x: 27.5, y: 90.6, rx: 6, ry: 2.6 },
      { x: 84.2, y: 71.9, rx: 7, ry: 2.6 }],
    /* Interior con puerta: solo se sale por su SALIR */
    left: null, right: null },
  biblioteca: { name: "La Biblioteca", minY: 60,
    /* sofá, puff, atril de cuentos, lámpara, planta,
       chimenea y estanterías */
    obstacles: [{ x: 34.7, y: 87.2, rx: 11, ry: 3 }, { x: 55.4, y: 90.6, rx: 7, ry: 2.6 },
      { x: 66.2, y: 85.8, rx: 7, ry: 2.4 }, { x: 17.2, y: 85.2, rx: 3.4, ry: 2 },
      { x: 10.9, y: 91.3, rx: 4, ry: 2.2 }, { x: 82, y: 66, rx: 11, ry: 3 },
      { x: 24, y: 63, rx: 10, ry: 2.4 }, { x: 44, y: 63, rx: 10, ry: 2.4 }],
    /* Interior con puerta: solo se sale por su SALIR */
    left: null, right: null },
  tienda: { name: "La Tienda", minY: 60,
    /* atril del catálogo, planta, perchero con espejo y puff */
    obstacles: [{ x: 50, y: 85.2, rx: 7, ry: 2.4 }, { x: 86, y: 77, rx: 4, ry: 2 },
      { x: 78.8, y: 89.9, rx: 9, ry: 2.8 }, { x: 19.4, y: 90.6, rx: 6, ry: 2.4 }],
    /* Interior con puerta: solo se sale por su SALIR */
    left: null, right: null },
  mascotasInt: { name: "Tienda de mascotas", minY: 60,
    /* dos atriles de catálogo, planta y puff */
    obstacles: [{ x: 39.2, y: 85.2, rx: 7, ry: 2.4 }, { x: 66.2, y: 85.2, rx: 7, ry: 2.4 },
      { x: 87.8, y: 78.7, rx: 4, ry: 2.2 }, { x: 17.6, y: 90.6, rx: 6, ry: 2.4 }],
    /* Interior con puerta: solo se sale por su SALIR */
    left: null, right: null },
  playa: { name: "La Playa", minY: 58,
    /* sombrilla, castillo, palmera y tumbona, en la arena */
    obstacles: [{ x: 29.3, y: 83.2, rx: 7, ry: 2.6 }, { x: 62.6, y: 83.2, rx: 6, ry: 2.4 },
      { x: 48.2, y: 73.1, rx: 4, ry: 2 }, { x: 14.9, y: 84.6, rx: 8, ry: 2.8 }],
    /* El mar queda a la derecha, como en una playa de verdad:
       por ahí no se sale, pero sí se camina por el agua baja
       hasta el límite. Al Muelle se va por el caminito de abajo. */
    left: "tiendas", right: null },
  muelle: { name: "El muelle", minY: 58,
    /* caja, banco, farola y barril sobre la tarima */
    obstacles: [{ x: 21.2, y: 91.1, rx: 6, ry: 2.6 }, { x: 84, y: 92, rx: 8, ry: 2.8 },
      { x: 88, y: 66, rx: 3.2, ry: 2 }, { x: 42.8, y: 90.4, rx: 4.5, ry: 2.2 }],
    /* Solo se llega y se vuelve por la puerta de la valla
       de la izquierda, con continuidad desde la Playa */
    left: null, right: null },
  refugio: { name: "El Refugio", minY: 60,
    /* sofá, mesa, lámpara, planta, puff, chimenea y estantería;
       la puerta de la izquierda queda libre */
    obstacles: [{ x: 27.5, y: 89.2, rx: 11, ry: 3 }, { x: 70.7, y: 89.9, rx: 7, ry: 2.6 },
      { x: 10.4, y: 83.8, rx: 3, ry: 2 }, { x: 88.7, y: 92.6, rx: 4, ry: 2.2 },
      { x: 50, y: 86.5, rx: 6, ry: 2.4 }, { x: 52.7, y: 64, rx: 9, ry: 2.6 },
      { x: 84, y: 64, rx: 10, ry: 2.6 }],
    /* Interior con puerta: solo se sale por su SALIR
       (y la estantería guarda un secreto) */
    left: null, right: null },
  agencia: { name: "Agencia Pío", minY: 60,
    /* vitrinas de premios, mesa de misiones y puffs; la puerta libre */
    obstacles: [{ x: 50, y: 87.9, rx: 14, ry: 3.2 },
      { x: 17.2, y: 88.6, rx: 7.5, ry: 2.8 }, { x: 82.8, y: 88.6, rx: 7.5, ry: 2.8 },
      { x: 31.1, y: 92.6, rx: 6.5, ry: 2.6 }, { x: 68.9, y: 92.6, rx: 6.5, ry: 2.6 }],
    /* Base secreta: no sale en el mapa y solo se sale por su puerta */
    left: null, right: null },
  jardin: { name: "Jardín del nido", minY: 58,
    /* los tres bancales; tus objetos decoran sin bloquear */
    obstacles: [{ x: 30.2, y: 87.5, rx: 9, ry: 2.6 },
      { x: 50, y: 89, rx: 9, ry: 2.6 }, { x: 69.8, y: 87.5, rx: 9, ry: 2.6 }],
    /* Parte del nido: solo se vuelve dentro por su puerta */
    left: null, right: null },
  nido: { name: "Mi nido", minY: 58,
    /* sin obstáculos: tus muebles decoran, no bloquean.
       Sin salida por el borde ni señal «← plaza»: se sale
       por la puerta del nido. */
    obstacles: [],
    left: null, right: null }
};

/* Caminillos entre lugares vecinos, como se ve en el mapa:
   Montaña↔Bosque↔Parque, Tiovivo↔Carreras, Plaza↔Pista de
   hielo, Playa↔Muelle↔Faro. gate = x de la puerta del camino;
   spawn = dónde apareces al llegar (y null = pegado al fondo). */
var PATH_EXITS = {
  montana: [{ dir: "down", to: "bosque", gate: 57,
    spawn: { x: 57, y: null, tx: 57, ty: null, dir: "front" } }],
  bosque: [
    { dir: "up", to: "montana", gate: 57,
      spawn: { x: 57, y: 91, tx: 57, ty: 84, dir: "back" } },
    { dir: "down", to: "parque", gate: 63,
      spawn: { x: 52, y: null, tx: 52, ty: null, dir: "front" } }],
  parque: [{ dir: "up", to: "bosque", gate: 52,
    spawn: { x: 63, y: 91, tx: 63, ty: 85, dir: "back" } }],
  /* Al Tiovivo se sube por el camino de la derecha de las
     gradas, y se baja por el mismo lado */
  tiovivo: [{ dir: "down", to: "circuito", gate: 80,
    spawn: { x: 80, y: null, tx: 80, ty: null, dir: "front" } }],
  circuito: [{ dir: "up", to: "tiovivo", gate: 80,
    spawn: { x: 80, y: 91, tx: 80, ty: 84, dir: "back" } }],
  plaza: [{ dir: "down", to: "pista", gate: 50,
    spawn: { x: 50, y: null, tx: 50, ty: null, dir: "front" } }],
  pista: [{ dir: "up", to: "plaza", gate: 50,
    spawn: { x: 50, y: 91, tx: 50, ty: 84, dir: "back" } }],
  /* Playa↔Muelle por la puerta izquierda del Muelle, donde
     señalan las flechas; Muelle↔Faro igual, por la izquierda
     del Faro. gate de un lateral = y de la puerta. */
  playa: [{ dir: "down", to: "muelle", gate: 53,
    spawn: { x: 15, y: 80, tx: 34, ty: 80, dir: "front", facing: 1 } }],
  muelle: [
    { dir: "left", to: "playa", gate: 80,
      spawn: { x: 53, y: 91, tx: 50, ty: 82, dir: "back" } },
    { dir: "down", to: "faro", gate: 58,
      spawn: { x: 15, y: 80, tx: 34, ty: 80, dir: "front", facing: 1 } }],
  faro: [{ dir: "left", to: "muelle", gate: 80,
    spawn: { x: 58, y: 91, tx: 56, ty: 84, dir: "back" } }]
};
function pathExitFor(zoneId, dir) {
  var list = PATH_EXITS[zoneId] || [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].dir !== dir) continue;
    var exit = list[i];
    /* Si el cartel de destino se movió en el editor, la
       puerta del camino va con él (el cartel es la señal de
       por dónde se sale); eliminarlo no cierra el camino */
    if ((dir === "up" || dir === "down") &&
        typeof sceneTransformFor === "function") {
      var t = sceneTransformFor(zoneId,
        "sign:destino-" + exit.to + "-" + dir);
      if (t && t.dx) {
        var copy = {};
        Object.keys(exit).forEach(function (k) { copy[k] = exit[k]; });
        copy.gate = clamp(exit.gate + t.dx * 90, 8, 92);
        return copy;
      }
    }
    return exit;
  }
  return null;
}
function takePathExit(exit) {
  var fromZone = me.zone;
  setZone(exit.to, true);
  var sp = exit.spawn, minY = ZONES[exit.to].minY;
  me.x = sp.x; me.y = sp.y === null ? minY + 2 : sp.y;
  me.tx = sp.tx; me.ty = sp.ty === null ? minY + 12 : sp.ty;
  var rov = typeof sceneRespawnFor === "function"
    ? sceneRespawnFor(fromZone, exit.to) : null;
  if (rov) {
    me.tx = rov.x + (me.tx - me.x);
    me.ty = rov.y + (me.ty - me.y);
    me.x = rov.x; me.y = rov.y;
  }
  me.dir = sp.dir;
  if (sp.facing) me.facing = sp.facing;
  clampToZone(me);
  netSendPresence();
}
var ZONE_LABEL = { parque: "Parque", tiovivo: "Tiovivo", plaza: "Plaza", tiendas: "Plaza de tiendas", cafe: "Cafetería", pista: "Pista de hielo", disco: "Discoteca", faro: "Faro", faroInt: "Interior del Faro", montana: "Montaña", granja: "Granja", bosque: "Bosque", biblioteca: "Biblioteca", circuito: "Carreras", tienda: "Tienda", mascotasInt: "Mascotas", playa: "Playa", muelle: "Muelle", refugio: "Refugio", agencia: "Agencia Pío", jardin: "Jardín", nido: "Mi nido" };


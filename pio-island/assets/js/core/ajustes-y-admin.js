"use strict";
/* Pio Island · ajustes, copia de seguridad, instalar, admin y mantenimiento
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Ajustes y copia de seguridad ---------- */
function renderSettings() {
  var privacyBtn = $("#nestPrivacyBtn");
  if (!privacyBtn) return;
  privacyBtn.textContent = nestPrivate ? "🔒 Privado" : "🌍 Público";
  privacyBtn.setAttribute("aria-pressed", String(nestPrivate));
  $("#nestPrivacyNote").textContent = nestPrivate
    ? "Privado: solo tus amigos pueden entrar en tu nido."
    : "Público: cualquier pollito conectado puede entrar.";
  var largeBtn = $("#textLargeBtn");
  largeBtn.textContent = textLargeOn ? "Sí ✓" : "No";
  largeBtn.setAttribute("aria-pressed", String(textLargeOn));
  var vibBtn = $("#vibrateBtn");
  var canVibrate = typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function";
  vibBtn.textContent = vibrateOn ? "Sí ✓" : "No";
  vibBtn.setAttribute("aria-pressed", String(vibrateOn));
  vibBtn.disabled = !canVibrate;
  applySoundSetting();
  var animBtn2 = $("#animToggleBtn");
  if (animBtn2) {
    animBtn2.textContent = animationsOn ? "Sí ✓" : "No";
    animBtn2.setAttribute("aria-pressed", String(animationsOn));
  }
  $("#vibrateNote").textContent = canVibrate
    ? "Un toquecito al pulsar botones."
    : "Este dispositivo no permite vibrar desde la página.";
  renderInstallApp();
}
/* ---------- Instalar Pio Island como app (v3.2.2) ----------
   En PC con Chrome o Edge se instala desde este botón con el
   aviso guardado de beforeinstallprompt (prompt() directo desde
   el clic). Sin APIs experimentales: cancelaban sin instalar.
   Donde el navegador no deja instalar desde la página (Safari,
   iPhone…), la fila lo explica en corto en vez de fallar. */
function installAppPlatform() {
  var ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
  var isIOS = /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isSafari = /Safari/.test(ua) &&
    !/Chrome|Chromium|Edg|OPR|CriOS|FxiOS|Android/.test(ua);
  var isChromium = !isIOS && /Chrome|Chromium|Edg/.test(ua);
  var standalone = window.__pioInstalled === true ||
    (window.matchMedia &&
      window.matchMedia("(display-mode: standalone)").matches) ||
    navigator.standalone === true;
  return { isIOS: isIOS, isSafari: isSafari,
    isChromium: isChromium, standalone: standalone };
}
function installAppMessage(text, warn) {
  var m = $("#installAppMsg");
  if (!m) return;
  m.textContent = text || "";
  m.className = "backup-msg" + (warn ? " warn" : "");
}
function renderInstallApp() {
  var btn = $("#installAppBtn"), note = $("#installAppNote");
  if (!btn || !note) return;
  var p = installAppPlatform();
  btn.disabled = false;
  if (p.standalone) {
    note.textContent = "Ya estás jugando en la app instalada. 🎉";
    btn.textContent = "Instalada ✓";
    btn.disabled = true;
  } else if (window.__pioInstallPrompt) {
    note.textContent = "Tu navegador puede instalarla ahora: icono " +
      "de pollito en tu PC y ventana propia, sin barras del navegador.";
    btn.textContent = "⬇️ Instalar";
  } else if (p.isIOS) {
    note.textContent = "En iPhone y iPad no hay botón de instalar: " +
      "toca Compartir ⬆️ y luego «Añadir a pantalla de inicio».";
    btn.textContent = "Ver cómo";
  } else if (p.isSafari) {
    note.textContent = "Safari no deja instalar desde la página. " +
      "En Mac: menú Archivo → «Añadir al Dock». En PC, usa Chrome o Edge.";
    btn.textContent = "Ver cómo";
  } else if (p.isChromium) {
    note.textContent = "En PC con Chrome o Edge se instala como app. " +
      "Si el botón no abre el instalador, usa el menú ⋮ → «Instalar Pio Island».";
    btn.textContent = "⬇️ Instalar";
  } else {
    note.textContent = "Este navegador no permite instalar desde la " +
      "página. Abre Pio Island en Chrome o Edge en tu PC para instalarla.";
    btn.textContent = "Ver cómo";
  }
}
window.__pioRenderInstall = renderInstallApp;
function installAppPrompt() {
  var promptEvent = window.__pioInstallPrompt;
  if (!promptEvent) return false;
  window.__pioInstallPrompt = null;
  try {
    promptEvent.prompt();
  } catch (e) {
    renderInstallApp();
    return false;
  }
  promptEvent.userChoice.then(function (choice) {
    if (choice && choice.outcome === "accepted") {
      window.__pioInstalled = true;
      installAppMessage("🎉 ¡Instalando Pio Island! Busca su icono de pollito en tu PC.");
    } else {
      installAppMessage("Instalación cancelada. Puedes intentarlo cuando quieras, o desde el menú ⋮ del navegador.");
    }
    renderInstallApp();
  }).catch(function () { renderInstallApp(); });
  return true;
}
$("#installAppBtn").addEventListener("click", function () {
  var p = installAppPlatform();
  if (p.standalone) return;
  /* El instalador de Chrome/Edge, directo desde el clic */
  if (installAppPrompt()) return;
  /* Sin instalación desde la página: explicación breve y clara */
  if (p.isIOS) {
    installAppMessage("📱 En iPhone/iPad: toca el botón Compartir ⬆️ de Safari y elige «Añadir a pantalla de inicio». Quedará con su icono, como una app.");
  } else if (p.isSafari) {
    installAppMessage("🧭 Safari no permite instalar desde la página. En Mac usa Archivo → «Añadir al Dock»; en PC, abre Pio Island en Chrome o Edge y pulsa «Instalar» aquí.");
  } else if (p.isChromium) {
    installAppMessage("💻 Tu navegador aún no ha ofrecido el instalador. Prueba con el menú ⋮ de Chrome → «Instalar Pio Island» (en Edge: ⋯ → Aplicaciones → «Instalar este sitio como aplicación»). Si no aparece, recarga la página y vuelve a intentarlo.");
  } else {
    installAppMessage("💻 Este navegador no permite instalar desde la página. Abre Pio Island en Chrome o Edge en tu PC y pulsa «Instalar» en Ajustes.");
  }
  sfx("pop");
});
function applyAccessibility() {
  document.body.classList.toggle("text-large", textLargeOn);
  renderSettings();
}
function backupMessage(text, warn) {
  var m = $("#backupMsg");
  m.textContent = text;
  m.className = "backup-msg" + (warn ? " warn" : "");
}
$("#nestPrivacyBtn").addEventListener("click", function () {
  nestPrivate = !nestPrivate;
  store.set("nestPrivate", nestPrivate);
  renderSettings();
  netSendPresence();
  /* Quien ya esté de visita y sea tu amigo recibe la copia
     dirigida; quien no lo sea, su cliente le saca al ver la
     presencia privada. */
  if (nestPrivate) pushNestToVisitors();
  sfx("pop");
});
$("#textLargeBtn").addEventListener("click", function () {
  textLargeOn = !textLargeOn;
  store.set("textLarge", textLargeOn);
  applyAccessibility();
  sfx("pop");
});
$("#vibrateBtn").addEventListener("click", function () {
  vibrateOn = !vibrateOn;
  store.set("vibrate", vibrateOn);
  renderSettings();
  if (vibrateOn && navigator.vibrate) navigator.vibrate(25);
  sfx("pop");
});
$("#musicToggleBtn").addEventListener("click", function () {
  setMusicOn(!musicOn);
});
$("#sfxToggleBtn").addEventListener("click", function () {
  setSfxOn(!sfxOn);
});
$("#animToggleBtn").addEventListener("click", function () {
  animationsOn = !animationsOn;
  store.set("anim", animationsOn);
  applyAnimSetting();
  renderSettings();
  sfx("pop");
});
function openSettings() {
  /* Sí/Cancelar solo existen tras elegir una copia válida */
  pendingImport = null;
  $("#importConfirmRow").hidden = true;
  renderSettings();
  /* El modo admin vive al final de Ajustes y siempre entra
     plegado: solo se despliega si tocas su botón discreto. */
  $("#adminPanel").hidden = true;
  $("#adminToggleBtn").setAttribute("aria-expanded", "false");
  $("#adminCode").value = "";
  renderAdminBox("");
  $("#settingsApp").classList.add("show");
  showInPhone("settingsApp", "settingsBtn");
  resetModalScroll("#settingsApp");
  $("#closeSettings").focus();
}
function closeSettings(keepPhone) {
  pendingImport = null;
  $("#importConfirmRow").hidden = true;
  $("#settingsApp").classList.remove("show");
  hideFromPhone("settingsApp", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
$("#settingsBtn").addEventListener("click", openSettings);
$("#closeSettings").addEventListener("click", closeSettings);
$("#settingsApp").addEventListener("click", function (e) {
  if (e.target === this) closeSettings();
});
var lastVibrateAt = 0;
document.addEventListener("click", function (e) {
  if (!vibrateOn || !navigator.vibrate) return;
  if (!e.target.closest || !e.target.closest("button")) return;
  var now = performance.now();
  if (now - lastVibrateAt < 90) return;
  lastVibrateAt = now;
  navigator.vibrate(12);
}, true);
/* Copia de seguridad: un archivo JSON con tu partida de este
   dispositivo. Nunca incluye el modo admin ni claves ajenas. */
function isBackupKey(key) {
  /* Claves nuevas y, para copias de la version anterior, heredadas */
  return (key.indexOf(PIO_STORAGE_PREFIX) === 0 ||
          key.indexOf(PIO_LEGACY_STORAGE_PREFIX) === 0) &&
    key.toLowerCase().indexOf("admin") < 0;
}
$("#exportSaveBtn").addEventListener("click", function () {
  try {
    var data = {};
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (key && isBackupKey(key)) {
        /* La copia siempre sale con las claves nuevas; si hubiera
           una heredada sin migrar, la nueva manda */
        var name = pioStorageKeyName(key);
        if (!(name in data) || key.indexOf(PIO_STORAGE_PREFIX) === 0)
          data[name] = localStorage.getItem(key);
      }
    }
    var payload = { app: "Pio Island", version: VERSION,
      exportedAt: new Date().toISOString(), data: data };
    var blob = new Blob([JSON.stringify(payload, null, 2)],
      { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "pio-island-partida-" +
      new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    backupMessage("💾 Copia descargada. Guárdala bien: lleva tu progreso, amigos, postales y ajustes.");
    sfx("sparkle");
  } catch (e) {
    backupMessage("No se pudo crear la copia en este navegador.", true);
  }
});
var pendingImport = null;
$("#importSaveBtn").addEventListener("click", function () {
  $("#importSaveFile").click();
});
$("#importSaveFile").addEventListener("change", function () {
  var file = this.files && this.files[0];
  this.value = "";
  pendingImport = null;
  $("#importConfirmRow").hidden = true;
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) {
    backupMessage("Ese archivo es demasiado grande para ser una copia de Pio Island.", true);
    return;
  }
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var parsed = JSON.parse(String(reader.result || ""));
      if (!parsed || parsed.app !== "Pio Island" ||
          !parsed.data || typeof parsed.data !== "object" ||
          Array.isArray(parsed.data))
        throw new Error("formato");
      var keys = Object.keys(parsed.data).filter(isBackupKey);
      if (!keys.length || keys.length > 300) throw new Error("claves");
      var clean = {};
      /* Heredadas primero: si la copia trae las dos, manda la nueva */
      keys.sort(function (a, b) {
        return (a.indexOf(PIO_STORAGE_PREFIX) === 0 ? 1 : 0) -
               (b.indexOf(PIO_STORAGE_PREFIX) === 0 ? 1 : 0);
      });
      keys.forEach(function (key) {
        var value = parsed.data[key];
        if (typeof value !== "string" || value.length > 500000)
          throw new Error("valor");
        JSON.parse(value); /* cada valor debe ser JSON válido */
        clean[pioStorageKeyName(key)] = value;
      });
      pendingImport = clean;
      $("#importConfirmRow").hidden = false;
      backupMessage("📂 Copia válida" +
        (parsed.version ? " (versión " + parsed.version + ")" : "") +
        ". Si confirmas, sustituirá tu partida de este dispositivo y la página se recargará.");
    } catch (e) {
      pendingImport = null;
      backupMessage("Ese archivo no es una copia válida de Pio Island.", true);
    }
  };
  reader.onerror = function () {
    backupMessage("No se pudo leer ese archivo.", true);
  };
  reader.readAsText(file);
});
$("#importCancelBtn").addEventListener("click", function () {
  pendingImport = null;
  $("#importConfirmRow").hidden = true;
  backupMessage("Importación cancelada: tu partida sigue como estaba.");
});
$("#importConfirmBtn").addEventListener("click", function () {
  if (!pendingImport) return;
  try {
    var remove = [];
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (key && isBackupKey(key)) remove.push(key);
    }
    remove.forEach(function (key) { localStorage.removeItem(key); });
    Object.keys(pendingImport).forEach(function (key) {
      localStorage.setItem(key, pendingImport[key]);
    });
    backupMessage("✅ Partida importada. Recargando la isla…");
    setTimeout(function () { location.reload(); }, 500);
  } catch (e) {
    backupMessage("No se pudo importar la copia en este navegador.", true);
  }
});
/* Algodón de azúcar del Tiovivo: caminas al puesto, pagas 15 ₥
   y te lo comes a bocados, con la nube encogiendo en tu aleta */
var cottonBusy = false;
function cottonCandySVG(scale) {
  return '<svg viewBox="0 0 80 110" aria-hidden="true" style="transform:scale(' + scale + ')">' +
    '<polygon points="31,58 49,58 40,104" fill="#f2d492" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M34 72 h12 M36 86 h8" stroke="#d9b96a" stroke-width="3"/>' +
    '<circle cx="24" cy="42" r="17" fill="#ffb7d5" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<circle cx="56" cy="40" r="18" fill="#ff8fab" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<circle cx="40" cy="24" r="19" fill="#ffc2d6" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<ellipse cx="32" cy="18" rx="7" ry="4" transform="rotate(-24 32 18)" fill="#ffffff" opacity=".85"/></svg>';
}
function eatCottonCandy() {
  if (cottonBusy || me.zone !== "tiovivo") return;
  if (maizTotal < 15) {
    showBubble(me, "Me faltan maíces para el algodón… 🌽", 2800);
    sfx("popSoft");
    return;
  }
  cottonBusy = true;
  maizTotal -= 15;
  saveMaiz(); updateCounters();
  sfx("buy");
  showBubble(me, "¡Algodón de azúcar! 🍭", 2400);
  var el = document.createElement("div");
  el.className = "cotton-candy-el";
  el.setAttribute("aria-hidden", "true");
  actorsEl.appendChild(el);
  var bites = 0;
  function place() {
    if (!roomGeom) return;
    var p = roomProject(me.x, me.y, me.zone);
    var w = roomGeom.chickW * p.scale;
    el.style.width = (w * 0.72) + "px";
    el.style.left = (p.x + me.facing * w * 0.42) + "px";
    el.style.top = (p.y - w * 0.72) + "px";
    el.style.zIndex = String(12 + Math.round(p.depth * 100));
  }
  function bite() {
    bites++;
    var scale = Math.max(0.12, 1 - bites * 0.24);
    el.innerHTML = cottonCandySVG(scale);
    place();
    spawnParticles(me, bites >= 4 ? "💛" : "✨", 3);
    sfx("pop");
    if (bites === 2) showBubble(me, "¡Ñam, qué dulce! 😋", 1800);
    if (bites >= 4) {
      setTimeout(function () {
        el.remove();
        cottonBusy = false;
        showBubble(me, "¡Qué rico estaba! 🍭💛", 2600);
        stampEvent("cotton");
      }, 650);
      return;
    }
    setTimeout(bite, 720);
  }
  el.innerHTML = cottonCandySVG(1);
  place();
  var follow = setInterval(function () {
    if (!el.isConnected) { clearInterval(follow); return; }
    place();
  }, 90);
  setTimeout(bite, 650);
}
var cottonWalk = null;
$("#cottonBtn").addEventListener("click", function () {
  if (me.zone !== "tiovivo" || cottonBusy || carouselRide.active) return;
  standUp();
  doorWalk = null; edgeExit = null; pathExit = null;
  /* Delante del mostrador del puesto (x≈79, pegado a él), no
     abajo junto al banco: ahí es donde se compra y se come.
     Si el puesto se movió en el editor, vas a su sitio nuevo;
     si se eliminó, no hay algodón que comprar. */
  var cottonPt = typeof sceneInteractPoint === "function"
    ? sceneInteractPoint("cottonBtn", 77.5, 67)
    : { x: 77.5, y: 67, hidden: false };
  if (cottonPt.hidden) return;
  var target = { x: cottonPt.x, y: cottonPt.y };
  cottonWalk = target;
  me.tx = target.x; me.ty = target.y;
  clampToZone(me);
  showDestMarker();
  var waited = 0;
  var iv = setInterval(function () {
    waited += 100;
    if (me.zone !== "tiovivo" || waited > 9000 || cottonWalk !== target) {
      clearInterval(iv); return;
    }
    /* Si tocas el suelo y cambias de destino, se cancela */
    if (Math.abs(me.tx - target.x) > 0.6 || Math.abs(me.ty - target.y) > 0.6) {
      cottonWalk = null; clearInterval(iv); return;
    }
    if (Math.hypot(me.x - target.x, (me.y - target.y) * 1.6) < 2.6) {
      clearInterval(iv);
      cottonWalk = null;
      me.x = target.x; me.y = target.y; me.tx = target.x; me.ty = target.y;
      me.facing = 1; me.dir = "front"; me.walking = false; me.vel = 0;
      hideDestMarker(true);
      eatCottonCandy();
    }
  }, 100);
});

/* Los nidos de lujo no tienen cosas que se toquen ni botones
   invisibles: su segunda planta y escaleras se juegan
   caminando, con relieve de verdad (ver nestElevationUV). */
var LUXURY_SPOTS = {};
function positionLuxuryButtons() {
  var a = $("#luxuryBtnA"), b = $("#luxuryBtnB");
  if (!a || !b || !roomGeom) return;
  var style = nestStyle(currentNestData().style);
  var spots = me.zone === "nido" && !decorateMode
    ? LUXURY_SPOTS[style.id] : null;
  [a, b].forEach(function (btn, i) {
    var spot = spots && spots[i];
    if (!spot) { btn.style.display = "none"; return; }
    var g = roomGeom, FT = g.floorTop, FH = g.h - FT;
    btn.style.display = "";
    btn.setAttribute("aria-label", spot.label);
    btn.title = spot.title;
    btn.style.left = (g.w * spot.x0) + "px";
    btn.style.width = (g.w * (spot.x1 - spot.x0)) + "px";
    btn.style.top = (FT * spot.y0) + "px";
    btn.style.height = (FT * (Math.min(spot.y1, 1) - spot.y0) +
      FH * Math.max(0, spot.y1 - 1)) + "px";
  });
}
var luxuryBusy = false;
function luxuryWalkTo(spot, done) {
  standUp();
  me.tx = spot.walk[0]; me.ty = spot.walk[1];
  clampToZone(me);
  showDestMarker();
  var waited = 0;
  var iv = setInterval(function () {
    waited += 120;
    if (me.zone !== "nido" || waited > 9000) {
      clearInterval(iv); luxuryBusy = false; return;
    }
    /* Si tocas el suelo y cambias de destino, se cancela */
    if (Math.abs(me.tx - spot.walk[0]) > 0.6 || Math.abs(me.ty - spot.walk[1]) > 0.6) {
      clearInterval(iv); luxuryBusy = false; return;
    }
    if (Math.hypot(me.x - spot.walk[0], (me.y - spot.walk[1]) * 1.6) < 2.6) {
      clearInterval(iv);
      me.x = spot.walk[0]; me.y = spot.walk[1];
      me.tx = spot.walk[0]; me.ty = spot.walk[1];
      me.walking = false; me.vel = 0;
      hideDestMarker(true);
      me.facing = spot.face; me.dir = "back"; /* mirando al objeto */
      done();
      luxuryBusy = false;
    }
  }, 120);
}
function luxurySlide() {
  /* Sube a la plataforma y baja resbalando hasta la nieve */
  standUp();
  me.tx = 59; me.ty = 66;
  clampToZone(me);
  showDestMarker();
  var waited = 0;
  var iv = setInterval(function () {
    waited += 120;
    if (me.zone !== "nido" || waited > 7000) {
      clearInterval(iv); luxuryBusy = false; return;
    }
    if (Math.hypot(me.x - 59, (me.y - 66) * 1.6) < 3.4) {
      clearInterval(iv);
      me.sitting = true; me.facing = 1; me.dir = "front";
      sfx("splash");
      var t0 = performance.now();
      var slide = setInterval(function () {
        var k = Math.min(1, (performance.now() - t0) / 950);
        var e = k * k * (3 - 2 * k);
        me.x = 59 + (79 - 59) * e;
        me.y = 66 + (76 - 66) * e;
        me.tx = me.x; me.ty = me.y;
        me.seatLift = 0.62 * (1 - e);
        if (k >= 1 || me.zone !== "nido") {
          clearInterval(slide);
          me.sitting = false; me.seatLift = 0;
          luxuryBusy = false;
          if (me.zone === "nido") {
            spawnParticles(me, "❄️", 6);
            showBubble(me, "¡Yujuuu! 🛝❄️", 2400);
            sfx("laugh");
          }
        }
      }, 30);
    }
  }, 120);
}
function luxuryTap(which) {
  if (me.zone !== "nido" || decorateMode || luxuryBusy) return;
  var style = nestStyle(currentNestData().style);
  var spot = (LUXURY_SPOTS[style.id] || [])[which];
  if (!spot) return;
  luxuryBusy = true;
  if (style.id === "hielo" && which === 1) { luxurySlide(); return; }
  luxuryWalkTo(spot, function () {
    if (style.id === "hielo") {
      sfx("chime");
      spawnParticles(me, "🫧", 5);
      showBubble(me, "¡Los peces me saludan! 🐠", 2600);
    } else if (style.id === "dorado" && which === 0) {
      sfx("piano");
      spawnParticles(me, "🎵", 6);
      showBubble(me, "🎹 ¡Qué bonito suena mi piano!", 3000);
    } else if (style.id === "dorado") {
      sfx("splash");
      spawnParticles(me, "✨", 6);
      showBubble(me, "¡Salpica oro y agua! ⛲", 2600);
    } else if (style.id === "galaxia" && which === 0) {
      sfx("chime");
      spawnParticles(me, "⭐", 6);
      var skies = ["¡Una estrella fugaz! 🌠", "Veo la constelación del Pollito 🐣⭐",
        "¡La aurora baila esta noche! 🌌", "Un planeta me ha guiñado un ojo 🪐"];
      showBubble(me, skies[Math.floor(Math.random() * skies.length)], 3000);
    } else if (style.id === "galaxia") {
      sfx("sparkle");
      spawnParticles(me, "🪐", 5);
      showBubble(me, "¡Su luna no para de girar! 🌙", 2600);
    }
  });
}
$("#luxuryBtnA").addEventListener("click", function () { luxuryTap(0); });
$("#luxuryBtnB").addEventListener("click", function () { luxuryTap(1); });
$("#nestDoorBtn").addEventListener("click", function () {
  if (me.zone !== "nido" || decorateMode) return;
  walkThroughDoor("plaza", 88.5, 72, 50, 86, 50, 80, null, "nestDoorBtn");
});
/* ---------- Modo admin (código en este dispositivo) ----------
   Se activa con un código de 4 caracteres desde el final de
   la app «Ajustes» del PioMóvil y queda guardado en este
   dispositivo hasta desactivarlo ahí mismo. Con el modo
   activo llevas la insignia ADMIN: se ve en «Mi pollito» y
   tu presencia anuncia solo que la llevas, para que aparezca
   en tu tarjeta cuando otro jugador la mira; el código no
   viaja nunca. Al desactivarlo, la insignia desaparece
   también para los demás. Con el modo activo, el comando de
   chat /admin-coins +cantidad añade maíces sin enviarse a los
   demás; sin el modo, ese comando no hace nada. El código no
   se escribe en ningún texto visible del juego. Es una puerta
   discreta para las monedas locales de este dispositivo, no
   una credencial de ninguna cuenta ni de ningún servidor: el
   saldo ya vive solo en el navegador de cada jugador. En la
   página no viaja el código, solo su huella PBKDF2 con sal:
   comprobarlo cuesta lo suyo y leer el código fuente no lo
   revela. */
var ADMIN_COIN_CAP = 100000;
var adminMode = store.get("adminMode", false) === true;
var ADMIN_VERIFIER = {
  salt: "hcmaCROunsXNXaYRh5zFZg==",
  hash: "69QiVt7z4g8Z1P04DLic2St1gtjQLFBPn4tUaHWYfx8=",
  iterations: 600000
};
function adminB64Bytes(b64) {
  var bin = atob(b64), out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function adminCodeOk(value) {
  var code = String(value || "").trim().toUpperCase();
  if (!window.crypto || !crypto.subtle || !window.TextEncoder)
    return Promise.resolve(null); /* sin WebCrypto no se puede comprobar */
  return crypto.subtle.importKey("raw",
      new TextEncoder().encode(code), "PBKDF2", false, ["deriveBits"])
    .then(function (key) {
      return crypto.subtle.deriveBits({
        name: "PBKDF2", hash: "SHA-256",
        salt: adminB64Bytes(ADMIN_VERIFIER.salt),
        iterations: ADMIN_VERIFIER.iterations
      }, key, 256);
    })
    .then(function (bits) {
      var got = new Uint8Array(bits),
          want = adminB64Bytes(ADMIN_VERIFIER.hash), diff = 0;
      for (var i = 0; i < want.length; i++) diff |= got[i] ^ want[i];
      return diff === 0;
    })
    .catch(function () { return null; });
}
function renderAdminBox(message, warn) {
  if (typeof syncSceneEditorAccess === "function") syncSceneEditorAccess();
  var status = $("#adminStatus"), form = $("#adminForm"),
      offBtn = $("#adminOffBtn"), boatBtn = $("#adminBoatBtn"),
      levelBtn = $("#adminLevelBtn"),
      msg = $("#adminMsg");
  if (!status || !form || !offBtn || !msg) return;
  status.textContent = adminMode
    ? "🛡️ Modo admin activo: tu insignia se ve en tu tarjeta."
    : "Modo admin desactivado.";
  status.className = adminMode ? "on" : "";
  form.hidden = adminMode;
  offBtn.hidden = !adminMode;
  if (boatBtn) {
    boatBtn.hidden = !adminMode;
    var docked = boatActive();
    boatBtn.disabled = docked;
    boatBtn.textContent = docked
      ? "⛵ El barco ya está en el Muelle"
      : "⛵ Llamar al barco al Muelle";
  }
  if (levelBtn) {
    levelBtn.hidden = !adminMode;
    levelBtn.textContent = myLevel() >= CAREER_MAX_LEVEL
      ? "⭐ Nivel máximo (50)"
      : "⭐ Subir de nivel +1 (ahora Nv. " + myLevel() + ")";
  }
  var maintBtn = $("#adminMaintenanceBtn"),
      maintNote = $("#adminMaintenanceNote");
  if (maintBtn) maintBtn.hidden = !adminMode;
  if (maintNote) maintNote.hidden = !adminMode;
  msg.textContent = message || "";
  msg.className = warn ? "warn" : "";
}
function setAdminMode(on, message) {
  adminMode = !!on;
  store.set("adminMode", adminMode);
  /* La insignia aparece o desaparece para los demás al
     momento, sin esperar al latido de presencia */
  if (entered) netSendPresence();
  /* Solo la línea de estado: nada de repetirlo debajo */
  renderAdminBox(message || "");
  /* Sin admin, el editor desaparece y la escena vuelve a la
     original; con admin, reaparecen los retoques guardados. */
  if (typeof syncSceneEditorAccess === "function") syncSceneEditorAccess();
  if (entered && typeof roomGeom !== "undefined" && roomGeom)
    layoutRoom(me.zone);
  var pin = $("#adminPin");
  if (pin) pin.hidden = !adminMode;
  /* La barra admin de «En mantenimiento» sigue a tu modo */
  if (typeof syncMaintenance === "function") syncMaintenance();
  if ($("#shop").classList.contains("show")) renderShop();
  if ($("#profile").classList.contains("show")) renderProfile(false);
}
$("#adminToggleBtn").addEventListener("click", function () {
  var panel = $("#adminPanel");
  var show = panel.hidden;
  panel.hidden = !show;
  this.setAttribute("aria-expanded", String(show));
  if (show) {
    renderAdminBox("");
    if (!adminMode) $("#adminCode").focus();
  }
});
$("#adminForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var input = $("#adminCode"), btn = $("#adminActivateBtn");
  var value = input.value;
  input.value = "";
  btn.disabled = true;
  renderAdminBox("Comprobando el código…");
  adminCodeOk(value).then(function (ok) {
    btn.disabled = false;
    if (ok === true) {
      setAdminMode(true);
      sfx("sparkle");
    } else if (ok === false) {
      renderAdminBox("Código no válido.", true);
      input.focus();
    } else {
      renderAdminBox("Este navegador no puede comprobar el código.", true);
    }
  });
});
$("#adminOffBtn").addEventListener("click", function () {
  setAdminMode(false);
});
$("#adminLevelBtn").addEventListener("click", function () {
  if (!adminMode) return;
  var level = myLevel();
  if (level >= CAREER_MAX_LEVEL) {
    renderAdminBox("⭐ Ya estás en el nivel máximo, el 50.");
    return;
  }
  /* Cada toque, un nivel: XP justo hasta el umbral siguiente */
  /* En silencio: ni ventana de subida ni aviso de XP */
  gainXp(careerXpForLevel(level + 1) - careerState.xp, true, true);
  renderAdminBox("⭐ Nivel " + myLevel() +
    ": recoge tu recompensa en Mi carrera, en tu perfil.");
});
$("#adminBoatBtn").addEventListener("click", function () {
  if (!adminMode || boatActive()) return;
  adminBoatUntil = Date.now() + 50 * 60 * 1000;
  sfx("sparkle");
  /* Si estás en el Muelle, el barco, su pasarela, el cartel
     OFERTAS y el Capitán Brisa aparecen sin salir y volver */
  if (entered && roomGeom) layoutRoom(me.zone);
  $("#boatBtn").style.display =
    entered && me.zone === "muelle" && boatActive() ? "" : "none";
  if (typeof syncSceneInteractButtons === "function")
    syncSceneInteractButtons(me.zone);
  if ($("#boatOffers").classList.contains("show")) renderBoat();
  renderAdminBox("⛵ Barco llamado: ya está atracado en el Muelle durante 50 minutos.");
});
/* ---------- Pantalla «En mantenimiento» (v3.2.0) ----------
   Para todos manda el interruptor del código, arriba del
   todo en la página (PIO_MAINTENANCE): activado y publicado,
   todos ven a Muse con su cartel; desactivado y
   publicado, juego normal. Aquí solo vive la vista previa
   del modo admin (en este dispositivo, sin tocar guardados
   ni la entrada) y el «entrar igualmente» del admin cuando
   está activado para todos. */
var maintenancePreview = false;
var maintenanceBypass = false; /* solo esta visita, solo admin */
function maintenancePublished() {
  return window.PIO_MAINTENANCE === true;
}
function syncMaintenance() {
  var el = $("#maintenanceScreen");
  if (!el) return;
  var show = maintenancePreview ||
    (maintenancePublished() && !maintenanceBypass);
  el.hidden = !show;
  el.classList.toggle("show", show);
  document.body.classList.toggle("maintenance-on", show);
  $("#maintenancePreviewBar").hidden = !maintenancePreview;
  $("#maintenanceAdminBar").hidden = !(show && !maintenancePreview &&
    maintenancePublished() && adminMode);
  $("#maintenanceCloseBtn").hidden = !maintenancePreview;
  $("#maintenanceEnterBtn").hidden = !(show && !maintenancePreview &&
    maintenancePublished() && adminMode);
  $("#maintenanceRetryBtn").hidden = maintenancePreview;
  var msg = $("#maintenanceMsg");
  if (msg && window.PIO_MAINTENANCE_MSG) {
    msg.textContent = window.PIO_MAINTENANCE_MSG;
    msg.hidden = false;
  }
  perfRefreshWindowState(true);
}
function showMaintenancePreview() {
  if (!adminMode) return;
  maintenancePreview = true;
  syncMaintenance();
  sfx("pop");
  try { $("#maintenanceCloseBtn").focus({ preventScroll: true }); }
  catch (e) {}
}
function hideMaintenancePreview() {
  if (!maintenancePreview) return;
  maintenancePreview = false;
  syncMaintenance();
  sfx("pop");
  var btn = $("#adminMaintenanceBtn");
  if (btn && !btn.hidden) {
    try { btn.focus({ preventScroll: true }); } catch (e) {}
  }
}
$("#adminMaintenanceBtn").addEventListener("click", showMaintenancePreview);
$("#maintenanceCloseBtn").addEventListener("click", hideMaintenancePreview);
$("#maintenanceRetryBtn").addEventListener("click", function () {
  window.location.reload();
});
$("#maintenanceEnterBtn").addEventListener("click", function () {
  if (!adminMode) return;
  maintenanceBypass = true;
  syncMaintenance();
  sfx("welcome");
});
document.addEventListener("keydown", function (e) {
  var el = $("#maintenanceScreen");
  if (!el || el.hidden) return;
  if (e.key === "Escape" && maintenancePreview) {
    e.preventDefault();
    hideMaintenancePreview();
    return;
  }
  /* Con el cartel delante, el tabulador no se escapa detrás */
  if (e.key === "Tab") {
    var btns = Array.prototype.slice.call(
      el.querySelectorAll("button:not([hidden])"));
    if (!btns.length) return;
    var first = btns[0], last = btns[btns.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  }
});
window.PioMaintenance = {
  preview: showMaintenancePreview,
  closePreview: hideMaintenancePreview,
  isPublished: maintenancePublished
};
syncMaintenance();
renderAdminBox("");
/* Devuelve true si el texto era el comando admin (se consume
   siempre y nunca viaja como chat). Sin modo admin no hace
   nada: ni monedas ni aviso. */
function handleAdminChatCommand(rawText) {
  var text = String(rawText || "").trim();
  if (!/^\/admin-coins(?:\s|$)/i.test(text)) return false;
  if (!adminMode) return true;
  var m = /^\/admin-coins\s+\+(\d+)$/i.exec(text);
  var amount = m ? parseInt(m[1], 10) : 0;
  if (!m || !(amount >= 1) || amount > ADMIN_COIN_CAP) {
    queueToast("corn", "Comando admin no válido",
      "Escribe /admin-coins +cantidad, con un número entero entre 1 y " +
      ADMIN_COIN_CAP + ".", null);
    return true;
  }
  var before = maizTotal;
  awardMaiz(amount, false, null, true);
  var added = maizTotal - before;
  queueToast("corn", "🌽 +" + added + (added === 1 ? " maíz" : " maíces") + " (admin)",
    "Saldo actualizado: " + maizAmount(maizTotal) + ".", null);
  return true;
}
function fishRecordText() {
  var t = "Peces pescados: " + fishCount;
  if (bestFish) t += " · Mejor captura: " + bestFish.name + " (" + bestFish.maiz + " maíces)";
  return t;
}
function raceRecordText() {
  return "Victorias: " + raceWins + " de " + racePlayed + (racePlayed === 1 ? " carrera" : " carreras");
}
function catchRecordText() {
  return catchPlayed
    ? "Mejor lluvia: " + catchBest + " maíces · Partidas: " + catchPlayed
    : "Aún sin jugar: ¡a por la primera lluvia!";
}
function memoryRecordText() {
  return memoryDone
    ? "Récord: " + memoryBest + " intentos · Completadas: " + memoryDone
    : "Aún sin completar: encuentra las 6 parejas";
}
function danceRecordText() {
  return dancePlayed
    ? "Victorias: " + danceWins + " de " + dancePlayed + (dancePlayed === 1 ? " concurso" : " concursos")
    : "Aún sin bailar: ¡sal a la pista de la Discoteca!";
}
/* Pesca y Desciende se juegan de una sola forma, bien
   equilibrada: ni fácil ni difícil, el mismo reto y el mismo
   premio para todos. */
var FISH_CFG = { wait: [1600, 4300], bite: 1750,
  weights: { boot: 0.10, comun: 0.55, raro: 0.21, epico: 0.105,
    legendario: 0.035 },
  prizeMul: 1.1 };
var SLED_CFG = { hearts: 3, spawn: [520, 820], corn: 0.42,
  speedMul: 0.97, prizeMul: 1.1 };
function muffinRecordText() {
  return muffinPlayed
    ? "Récord: " + muffinBest + " muffins servidos · Partidas: " + muffinPlayed
    : "Aún sin servir: ¡la Cafetería necesita ayuda! 🧁";
}
function petRaceRecordText() {
  return petRacePlayed
    ? "Victorias: " + petRaceWins + " de " + petRacePlayed +
      (petRacePlayed === 1 ? " partida" : " partidas") +
      (petFlyBest ? " · Récord: " + petFlyBest + " puntos" : "")
    : "Aún sin volar: el cañón te espera en el Parque 🎪";
}
function renderMgRecords() {
  $("#hubFishRecord").textContent = fishRecordText();
  $("#hubRaceRecord").textContent = raceRecordText();
  $("#hubCatchRecord").textContent = catchRecordText();
  $("#hubMemoryRecord").textContent = memoryRecordText();
  $("#hubDanceRecord").textContent = danceRecordText();
  $("#hubSledRecord").textContent = sledRecordText();
  $("#hubHideRecord").textContent = hideRecordText();
  $("#hubCarRecord").textContent = carRecordText();
  $("#hubSkyRecord").textContent = skyRecordText();
  $("#hubMuffinRecord").textContent = muffinRecordText();
  $("#hubPetRaceRecord").textContent = petRaceRecordText();
  $("#fishRecord").textContent = fishRecordText();
  $("#raceRecord").textContent = raceRecordText();
  $("#catchRecord").textContent = catchRecordText();
  $("#memoryRecord").textContent = memoryRecordText();
  $("#danceRecord").textContent = danceRecordText();
  $("#sledRecord").textContent = sledRecordText();
  $("#hideRecord").textContent = hideRecordText();
  $("#carRecord").textContent = carRecordText();
  $("#skyRecord").textContent = skyRecordText();
  $("#muffinRecord").textContent = muffinRecordText();
  $("#petRaceRecord").textContent = petRaceRecordText();
  $("#mgMaiz").textContent = maizTotal;
  $("#gamesMaiz").textContent = maizTotal;
}


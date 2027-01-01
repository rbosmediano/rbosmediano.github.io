"use strict";
/* Pio Island · portada, entrada, PioMovil y nieve cayendo
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Inicio con pollitos ----------
   Al abrir el juego solo se ve el inicio: el logo y varios
   pollitos paseando por la nieve. Al pulsar «Entrar a Pio
   Island», la primera vez creas tu pollito (nombre y color de
   plumas) y las demás te espera tu pollito permanente, tal
   cual lo dejaste, listo para jugar. */
function buildCoverChicks() {
  var host = $("#coverChicks");
  if (!host || host.children.length) return;
  var flock = [
    { color: "celeste", accs: { eyes: "glasses" }, left: 10, bottom: 92, w: 19, say: "" },
    { color: "rosa", accs: { head: "bow", body: "vestido-fiesta" }, left: 25, bottom: 10, w: 25, say: "¡Hola!" },
    { color: "amarillo", accs: { head: "cap", neck: "scarf" }, left: 47, bottom: 28, w: 30, say: "¡Pío!" },
    { color: "menta", accs: { head: "straw" }, left: 65, bottom: 8, w: 24, say: "" },
    { color: "naranja", accs: { head: "party" }, left: 80, bottom: 84, w: 19, say: "¡Fiesta!" },
    { color: "crema", accs: { neck: "rainbow", back: "alas-mariposa" }, left: 90, bottom: 14, w: 22, say: "" },
    { color: "lila", accs: { head: "crown", body: "traje-elegante", back: "capa-heroe" }, left: 34, bottom: 126, w: 16, say: "" }
  ];
  flock.forEach(function (c, i) {
    var el = document.createElement("div");
    el.className = "cover-chick";
    el.style.left = c.left + "%";
    el.style.bottom = c.bottom + "px";
    el.style.width = c.w + "%";
    el.style.maxWidth = "215px";
    el.style.minWidth = "52px";
    el.style.zIndex = String(10 + Math.round(c.w));
    el.style.animationDelay = (i * 0.37) + "s";
    el.innerHTML = (c.say ? '<span class="cover-say">' + c.say + "</span>" : "") +
      chickSVG(c.color, c.accs, false, 2);
    host.appendChild(el);
  });
  var pet = document.createElement("div");
  pet.className = "cover-pet";
  pet.style.left = "55%";
  pet.style.bottom = "4px";
  pet.style.width = "13%";
  pet.style.maxWidth = "110px";
  pet.style.minWidth = "46px";
  pet.style.zIndex = "30";
  pet.innerHTML = petSVG("toby", 2);
  host.appendChild(pet);
}
function showEntryStep(step) {
  var cover = step !== "setup";
  $("#coverStep").hidden = !cover;
  $("#setupStep").hidden = cover;
  $("#entry").scrollTop = 0;
  if (cover) {
    try { $("#coverEnterBtn").focus({ preventScroll: true }); } catch (e) {}
  } else {
    refreshEntryCharacter();
    refreshPreview();
    try { $("#setupTitle").focus({ preventScroll: true }); } catch (e) {}
  }
}
$("#coverEnterBtn").addEventListener("click", function () {
  sfx("pop");
  showEntryStep("setup");
});
$("#backToCoverBtn").addEventListener("click", function () {
  sfx("pop");
  showEntryStep("cover");
});

/* ---------- Entrada ---------- */
function refreshPreview() {
  $("#preview").innerHTML = '<div class="chick-idle">' + chickSVG(me.color, me.accs, false, 2) + "</div>";
  document.querySelectorAll(".swatch").forEach(function (s) {
    s.classList.toggle("sel", s.dataset.color === me.color);
  });
}
COLORS.filter(function (c) { return !c.shop; }).forEach(function (c) {
  var b = document.createElement("button");
  b.type = "button"; b.className = "swatch"; b.dataset.color = c.id;
  b.style.background = c.body;
  b.setAttribute("aria-label", "Plumas color " + c.id);
  b.addEventListener("click", function () { equipColorById(c.id); });
  $("#swatches").appendChild(b);
});
/* Personaje permanente: si ya hay partida, tu pollito se queda
   tal cual siempre (nombre, color y accesorios guardados) y
   en la entrada no se re-elige nada. Solo una partida nueva
   (sin nombre guardado) crea su pollito aquí, la primera vez.
   Se revisa cada vez que se enseña la entrada, para que tras
   crearla y salir al menú en la misma visita ya sea permanente. */
function refreshEntryCharacter() {
  var saved = cleanDisplayName(store.get("name", ""), "", 16);
  var input = $("#nameInput");
  if (!saved) return;
  input.value = saved;
  input.readOnly = true;
  input.setAttribute("aria-label", "Tu nombre (no se puede cambiar)");
  $("#setupStep").classList.add("returning");
  $("#setupTitle").textContent = "¡Hola de nuevo, " + saved + "!";
}
refreshEntryCharacter();
paintIcons();
buildCoverChicks();
refreshPreview();
updateCounters();
applyAnimSetting();
applyAccessibility();

function applyAnimSetting() {
  document.body.classList.toggle("no-anim", !animationsOn);
}
/* Si el sistema activa «reducir movimiento» con el juego
   abierto, se respeta al momento; volver a encender las
   animaciones queda en manos del interruptor de Ajustes. */
if (window.matchMedia) {
  var reducedMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var onReducedMotion = function (e) {
    if (e.matches && animationsOn) {
      animationsOn = false;
      applyAnimSetting();
      if (typeof renderSettings === "function") renderSettings();
    }
  };
  if (reducedMotionMQ.addEventListener)
    reducedMotionMQ.addEventListener("change", onReducedMotion);
  else if (reducedMotionMQ.addListener)
    reducedMotionMQ.addListener(onReducedMotion);
}

/* ---------- PioMóvil: apps dentro del teléfono ----------
   El botón «📱 PioMóvil» abre el teléfono con sus apps. Al
   tocar una app, su ventana se muda dentro de la pantalla del
   teléfono (marco, notch, hora y barrita de inicio visibles):
   «← Volver» regresa a las apps y la ✕ cierra del todo, de
   vuelta a la sala. Los catálogos de tienda y mascotas no son
   apps: solo se abren desde sus edificios de la Plaza de
   tiendas, y «Mi pollito» se abre tocando a tu pollito. */
function topMenuOpen() { return $("#topMenu").classList.contains("show"); }
var phoneAppPanelId = null; /* ventana que vive ahora en el teléfono */
var phoneAppBtnId = null;   /* app de la que viene, para el foco */
var phonePanelHomes = {};   /* sitio original de cada ventana */
var PHONE_APP_BTNS = ["mapBtn", "gamesBtn", "missionsBtn", "stampsBtn",
  "friendsBtn", "postcardsBtn", "eventsBtn", "helpBtn", "settingsBtn",
  "bestiaryBtn", "newsBtn"];
function refreshPhoneHome() {
  var now = new Date();
  $("#phoneClock").textContent = String(now.getHours()).padStart(2, "0") + ":" +
    String(now.getMinutes()).padStart(2, "0");
  try {
    var fecha = now.toLocaleDateString("es-ES",
      { weekday: "long", day: "numeric", month: "long" });
    $("#phoneDate").textContent = fecha.charAt(0).toUpperCase() + fecha.slice(1);
  } catch (e) { $("#phoneDate").textContent = ""; }
  $("#phoneHello").textContent = "¡Hola, " + (me.name || "pollito") + "!";
  $("#phoneMaiz").textContent = maizTotal;
  if (typeof updateEventsHint === "function") updateEventsHint();
}
function openTopMenu() {
  refreshPhoneHome();
  setPhonePage(0);
  $("#topMenu").classList.add("show");
  $("#menuBtn").setAttribute("aria-expanded", "true");
  sfx("menuOpen");
  var first = $("#topMenu").querySelector(".app-btn");
  if (first) first.focus();
}
/* Dos páginas de apps: se pasa deslizando hacia la
   izquierda (o con los puntitos y las flechas). En la
   segunda viven las apps que no caben en la primera. */
var phonePage = 0;
function setPhonePage(n) {
  phonePage = clamp(n, 0, 1);
  var track = $("#appPagesTrack");
  if (track) track.style.transform =
    "translateX(" + (-phonePage * 100) + "%)";
  [0, 1].forEach(function (i) {
    var page = document.getElementById("appPage" + (i + 1));
    if (page) {
      page.inert = i !== phonePage;
      page.setAttribute("aria-hidden", i !== phonePage ? "true" : "false");
    }
    var dot = document.getElementById("appDot" + (i + 1));
    if (dot) {
      dot.classList.toggle("active", i === phonePage);
      dot.setAttribute("aria-current", i === phonePage ? "true" : "false");
    }
  });
}
function phonePageOfBtn(btnId) {
  var btn = btnId && document.getElementById(btnId);
  var page = btn && btn.closest ? btn.closest(".app-page") : null;
  if (!page) return -1;
  return page.id === "appPage2" ? 1 : 0;
}
function focusFirstAppOfPage() {
  var page = document.getElementById("appPage" + (phonePage + 1));
  var first = page && page.querySelector(".app-btn");
  if (first) first.focus();
}
$("#appDot1").addEventListener("click", function () {
  setPhonePage(0); sfx("pop");
});
$("#appDot2").addEventListener("click", function () {
  setPhonePage(1); sfx("pop");
});
(function () {
  var pages = $("#appPages"), track = $("#appPagesTrack");
  var startX = 0, startY = 0, dx = 0, dragging = false, pointerId = null;
  var suppressClickUntil = 0;
  pages.addEventListener("pointerdown", function (e) {
    if (phoneAppPanelId || !e.isPrimary) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    startX = e.clientX; startY = e.clientY; dx = 0;
    dragging = false; pointerId = e.pointerId;
  });
  pages.addEventListener("pointermove", function (e) {
    if (pointerId !== e.pointerId || phoneAppPanelId) return;
    var mx = e.clientX - startX, my = e.clientY - startY;
    if (!dragging) {
      if (Math.abs(mx) < 12 || Math.abs(mx) < Math.abs(my) * 1.2) return;
      dragging = true;
      track.classList.add("dragging");
      try { pages.setPointerCapture(e.pointerId); } catch (err) {}
    }
    dx = mx;
    var w = pages.clientWidth || 1;
    var offset = -phonePage * w + dx;
    /* En los bordes, el arrastre se frena como en un móvil */
    if (offset > 0) offset = offset * 0.35;
    if (offset < -w) offset = -w + (offset + w) * 0.35;
    track.style.transform = "translateX(" + offset + "px)";
  });
  function endDrag(e) {
    if (pointerId !== e.pointerId) return;
    pointerId = null;
    if (!dragging) return;
    dragging = false;
    track.classList.remove("dragging");
    suppressClickUntil = performance.now() + 350;
    if (dx < -48) setPhonePage(phonePage + 1);
    else if (dx > 48) setPhonePage(phonePage - 1);
    else setPhonePage(phonePage);
    if (Math.abs(dx) > 48) sfx("pop");
    dx = 0;
  }
  pages.addEventListener("pointerup", endDrag);
  pages.addEventListener("pointercancel", endDrag);
  /* Tras deslizar, el toque no abre la app que quedó debajo */
  pages.addEventListener("click", function (e) {
    if (performance.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
})();
function restorePhonePanel(el) {
  var home = phonePanelHomes[el.id];
  if (!home || !home.parent) return;
  if (home.next && home.next.parentNode === home.parent)
    home.parent.insertBefore(el, home.next);
  else home.parent.appendChild(el);
}
/* Muda una ventana dentro de la pantalla del teléfono. Solo si
   el teléfono está abierto: desde la sala o la portada, cada
   ventana se abre como siempre, fuera del teléfono. */
function showInPhone(panelId, appBtnId) {
  var el = document.getElementById(panelId);
  if (!el || !topMenuOpen()) return false;
  if (!phonePanelHomes[panelId])
    phonePanelHomes[panelId] = { parent: el.parentNode, next: el.nextSibling };
  if (phoneAppPanelId && phoneAppPanelId !== panelId) {
    var prev = document.getElementById(phoneAppPanelId);
    if (prev) {
      prev.classList.remove("show", "in-phone");
      restorePhonePanel(prev);
    }
  }
  $("#phoneAppSlot").appendChild(el);
  el.classList.add("in-phone");
  phoneAppPanelId = panelId;
  phoneAppBtnId = appBtnId || phoneAppBtnId;
  $(".phone").classList.add("app-open");
  $("#topMenu").classList.add("app-open");
  return true;
}
/* Saca una ventana del teléfono y la devuelve a su sitio.
   keepPhone=true: se regresa a la pantalla de apps.
   Si no, cerrar la app cierra también el teléfono. */
function hideFromPhone(panelId, keepPhone) {
  var el = document.getElementById(panelId);
  var wasInPhone = !!(el && el.classList.contains("in-phone"));
  if (el) {
    el.classList.remove("in-phone");
    if (wasInPhone) restorePhonePanel(el);
  }
  if (phoneAppPanelId === panelId) phoneAppPanelId = null;
  if (!wasInPhone) return false;
  $(".phone").classList.remove("app-open");
  $("#topMenu").classList.remove("app-open");
  if (keepPhone === true) refreshPhoneHome();
  else closeTopMenu(false);
  return true;
}
function closePhoneApp(keepPhone) {
  if (!phoneAppPanelId) return;
  var closers = {
    islandMap: closeMap, games: closeGames, stamps: closeStamps,
    friends: closeFriends, postcardsApp: closePostcards,
    missionsApp: closeMissions, bestiaryApp: closeBestiary,
    nestsApp: closeNests, eventsApp: closeEvents, news: closeNews,
    settingsApp: closeSettings,
    help: closeHelpPanel, minigame: closeMinigame, postcard: closePostcard
  };
  var fn = closers[phoneAppPanelId];
  if (fn) fn(keepPhone === true);
  else hideFromPhone(phoneAppPanelId, keepPhone);
}
function closeTopMenu(returnFocus) {
  if (!topMenuOpen()) return;
  /* Cerrar el teléfono con una app abierta la cierra también */
  if (phoneAppPanelId) closePhoneApp(true);
  $("#topMenu").classList.remove("show");
  $("#menuBtn").setAttribute("aria-expanded", "false");
  if (returnFocus) $("#menuBtn").focus();
}
/* Los catálogos solo se abren desde sus edificios: los atajos
   de antes te llevan a la Plaza de tiendas y te señalan cuál */
function goToTiendas(buildingLabel) {
  if (me.zone !== "tiendas" || nestHostId) setZone("tiendas", true);
  queueToast("bag", "🛍️ Plaza de tiendas",
    "Entra por la puerta ENTRA de " + buildingLabel + " y toca el catálogo de dentro.", "sparkle");
  try { $("#world").focus({ preventScroll: true }); } catch (e) {}
}
$("#menuBtn").addEventListener("click", function () {
  if (topMenuOpen()) { closeTopMenu(false); sfx("menuClose"); }
  else openTopMenu();
});
/* Tocar una app la abre dentro del teléfono, sin cerrarlo.
   Animaciones es un interruptor y se queda en la pantalla de
   inicio; Salir vive dentro de Ajustes, como un botón. La
   barrita de inicio regresa a las apps, como en un móvil. */
$("#topMenu").addEventListener("click", function (e) {
  var btn = e.target.closest ? e.target.closest("button") : null;
  if (!btn) return;
  if (PHONE_APP_BTNS.indexOf(btn.id) >= 0 ||
      btn.id === "appDot1" || btn.id === "appDot2") return;
  if (btn.id === "phoneHomeBtn") {
    if (phoneAppPanelId) {
      var backBtn = phoneAppBtnId;
      closePhoneApp(true);
      sfx("menuClose");
      var pg = phonePageOfBtn(backBtn);
      if (pg >= 0) setPhonePage(pg);
      var app = backBtn && document.getElementById(backBtn);
      if (app) app.focus();
    } else {
      closeTopMenu(false);
      setTimeout(function () { $("#menuBtn").focus(); }, 0);
    }
    return;
  }
  if (!btn.closest("#phoneAppSlot")) closeTopMenu(false);
}, true);
/* Tocar fuera cierra */
document.addEventListener("pointerdown", function (e) {
  if (!topMenuOpen()) return;
  if (e.target === $("#topMenu") ||
      !e.target.closest || !e.target.closest("#menuWrap")) closeTopMenu(false);
});
/* Escape cierra y devuelve el foco; flechas para recorrer las
   apps (con una app abierta, el teclado es de la app) */
document.addEventListener("keydown", function (e) {
  if (!topMenuOpen()) return;
  if (e.key === "Escape") {
    if (phoneAppPanelId) return; /* la app se cierra con su Escape */
    closeTopMenu(true); sfx("menuClose"); return;
  }
  if (phoneAppPanelId) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    setPhonePage(phonePage + (e.key === "ArrowRight" ? 1 : -1));
    focusFirstAppOfPage();
    return;
  }
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
  var items = Array.prototype.slice.call(
    document.getElementById("appPage" + (phonePage + 1))
      .querySelectorAll(".app-btn"));
  items.push($("#phoneHomeBtn"));
  if (!items.length) return;
  e.preventDefault();
  var idx = items.indexOf(document.activeElement);
  if (e.key === "Home") idx = 0;
  else if (e.key === "End") idx = items.length - 1;
  else if (e.key === "ArrowDown") idx = idx < 0 ? 0 : (idx + 1) % items.length;
  else idx = idx < 0 ? items.length - 1 : (idx - 1 + items.length) % items.length;
  items[idx].focus();
});

/* ---------- Nieve cayendo (Plaza y Parque) ----------
   Copos en un lienzo sobre el fondo y detrás de los pollitos.
   Pocos y ligeros para el móvil; se apaga en la Cafetería, con
   las animaciones desactivadas o si prefieres menos movimiento
   (ese ajuste ya apaga las animaciones por defecto). */
var snowCanvas = $("#snowCanvas"), snowCtx = snowCanvas.getContext("2d");
var snowFlakes = [], snowW = 0, snowH = 0, snowLast = performance.now();
function resizeSnow() {
  var r = stageEl.getBoundingClientRect();
  if (!r.width || !r.height) return;
  var dpr = Math.min(perfMobile() ? 1.25 : 1.5,
    window.devicePixelRatio || 1);
  snowW = r.width; snowH = r.height;
  snowCanvas.width = Math.round(r.width * dpr);
  snowCanvas.height = Math.round(r.height * dpr);
  snowCanvas.style.width = r.width + "px";
  snowCanvas.style.height = r.height + "px";
  snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var count = Math.round(clamp(r.width / 9, 36, 110) *
    (typeof snowIntensity === "function" ? snowIntensity() : 1) *
    (perfMobile() ? 0.6 : 1));
  while (snowFlakes.length < count) {
    var fr = rand(1.2, 4.1);
    snowFlakes.push({
      x: Math.random() * snowW, y: Math.random() * snowH,
      /* Profundidad coherente: el copo grande cae más rápido,
         se ve más y se balancea más que el lejano */
      r: fr, speed: 13 + fr * 9.5, sway: rand(0.4, 1.2),
      phase: rand(0, Math.PI * 2), alpha: 0.42 + fr * 0.14
    });
  }
  snowFlakes.length = count;
}
var perfLastSnowAt = 0;
function snowFrame() {
  var now = performance.now();
  var active = snowCtx && snowW && entered && animationsOn &&
    !document.hidden && !perfRefreshWindowState() &&
    isOutdoorZone(me.zone);
  if (!active) {
    /* Dormida: ni un fotograma hasta que vuelva a verse */
    if (snowCanvas.dataset.dirty) {
      snowCtx.clearRect(0, 0, snowW, snowH);
      delete snowCanvas.dataset.dirty;
    }
    snowLast = now;
    setTimeout(function () { requestAnimationFrame(snowFrame); }, 350);
    return;
  }
  requestAnimationFrame(snowFrame);
  /* En el móvil la nieve va a 30 fps: se ve igual de suave */
  if (perfMobile() && now - perfLastSnowAt < 33) return;
  perfLastSnowAt = now;
  var dt = Math.min(0.05, (now - snowLast) / 1000);
  snowLast = now;
  snowCanvas.dataset.dirty = "1";
  snowCtx.clearRect(0, 0, snowW, snowH);
  var t = now / 1000;
  var winterBoost = typeof snowIntensity === "function" ? snowIntensity() : 1;
  /* Viento suave a rachas: toda la nevada respira a la vez */
  var wind = Math.sin(t * 0.16) * 11 + Math.sin(t * 0.047 + 1.7) * 8;
  snowFlakes.forEach(function (f) {
    f.y += f.speed * winterBoost * dt;
    f.x += (Math.sin(t * f.sway + f.phase) * 13 + wind * (0.35 + f.r * 0.22)) * dt;
    if (f.y > snowH + 5) { f.y = -5; f.x = Math.random() * snowW; }
    if (f.x > snowW + 5) f.x = -5;
    if (f.x < -5) f.x = snowW + 5;
    var rr = f.r * (winterBoost > 1 ? 1.3 : 1);
    if (f.r > 3) { /* halo suave en los copos cercanos */
      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, rr * 2.1, 0, Math.PI * 2);
      snowCtx.fillStyle = "rgba(255,255,255," + (f.alpha * 0.16) + ")";
      snowCtx.fill();
    }
    snowCtx.beginPath();
    snowCtx.arc(f.x, f.y, rr, 0, Math.PI * 2);
    snowCtx.fillStyle = "rgba(255,255,255," + f.alpha + ")";
    snowCtx.fill();
    if (f.r > 2.2) {
      snowCtx.strokeStyle = "rgba(140,190,230,.55)";
      snowCtx.lineWidth = 0.8;
      snowCtx.stroke();
    }
  });
}
requestAnimationFrame(snowFrame);

$("#enterBtn").addEventListener("click", function () {
  me.name = cleanDisplayName($("#nameInput").value, "Pío", 16);
  store.set("name", me.name);
  if (!actors[myId]) { actors[myId] = me; createActorEl(me); }
  refreshActorLook(me);
  if (!Object.keys(actors).some(function (id) { return actors[id].kind === "bot"; })) spawnBots();
  $("#entry").style.display = "none";
  var gameEl = $("#game");
  gameEl.removeAttribute("inert");
  if ("inert" in gameEl) gameEl.inert = false;
  gameEl.setAttribute("aria-hidden", "false");
  entered = true;
  enteredAtMs = performance.now();
  byeSent = false;
  seedMyVotesInTally();
  try { $("#world").focus({ preventScroll: true }); } catch (e) {}
  brokerIdx = 0;
  setZone("plaza", false);
  ensureAudio();
  sfx("welcome");
  startMusic(me.zone);
  updateStatus();
  updateFriendsHint();
  renderFriendRequestToast();
  connectNet();
  setTimeout(function () { showBubble(me, "¡Hola a todos! 🐣", 3000); }, 500);
  /* Primera sesión: la guía de siempre se abre sola una vez,
     para que el objetivo quede claro sin sistemas nuevos.
     Quien ya jugaba y nunca la abrió la ve también una vez. */
  if (!store.get("helpSeen", false)) {
    store.set("helpSeen", true);
    setTimeout(function () {
      if (entered && typeof openHelpPanel === "function" &&
          !topMenuOpen()) openHelpPanel();
    }, 900);
  }
  /* Saludo de un bot cercano */
  setTimeout(function () {
    var near = Object.keys(actors).map(function (id) { return actors[id]; })
      .filter(function (a) { return a.kind === "bot" && a.zone === me.zone; })[0];
    if (near) showBubble(near, "¡Hola, " + me.name + "! 👋", 3600);
  }, 1400);
});
$("#nameInput").addEventListener("keydown", function (e) {
  if (e.key === "Enter") $("#enterBtn").click();
});
$("#exitBtn").addEventListener("click", function () {
  closeSettings();
  entered = false;
  setSnowballMode(false, false);
  stopMusic();
  stopSilentAudio();
  setDecorateMode(false);
  closeTopMenu(false);
  closePlayerCard();
  toggleQuickBar(false);
  hideDestMarker(true);
  disconnectNet();
  $("#entry").style.display = "";
  var gameEl = $("#game");
  gameEl.setAttribute("inert", "");
  if ("inert" in gameEl) gameEl.inert = true;
  gameEl.setAttribute("aria-hidden", "true");
  refreshPreview();
  updateSnowBtn();
  updateNestPostBtn();
  checkEvents();
  showEntryStep("cover");
});



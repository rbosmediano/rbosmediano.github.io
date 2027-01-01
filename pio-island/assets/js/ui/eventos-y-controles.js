"use strict";
/* Pio Island · Novedades, eventos por hora y controles del mundo
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Versión y novedades 📰 ---------- */
function newsSeen() { return store.get("lastSeenVersion", "") === VERSION; }
function updateNewsHint() {
  var hint = $("#newsMenuHint");
  if (hint) hint.textContent = newsSeen() ? "v" + VERSION : "¡Nuevo! v" + VERSION;
  var btn = $("#versionBtn");
  if (btn) btn.classList.toggle("has-new", !newsSeen());
  var num = $("#versionNum");
  if (num) num.textContent = VERSION;
}
function renderNews() {
  var body = $("#newsBody");
  body.innerHTML = "";
  CHANGELOG.forEach(function (rel, relIdx) {
    var section = document.createElement("section");
    if (relIdx === 0) {
      /* Portada del periódico: versión, nombre y tu pollito */
      var hero = document.createElement("div");
      hero.className = "news-hero";
      var chick = document.createElement("div");
      chick.className = "news-chick";
      chick.setAttribute("aria-hidden", "true");
      chick.innerHTML = chickSVG(me.color, me.accs, false, 2);
      var heroText = document.createElement("div");
      var badge = document.createElement("span");
      badge.className = "v-badge";
      badge.textContent = "v" + rel.version + " ¡Nuevo!";
      var name = document.createElement("div");
      name.className = "news-name";
      name.textContent = rel.name;
      var date = document.createElement("div");
      date.className = "news-date";
      date.textContent = rel.date;
      heroText.appendChild(badge); heroText.appendChild(name);
      heroText.appendChild(date);
      hero.appendChild(chick); hero.appendChild(heroText);
      section.appendChild(hero);
    } else {
      section.className = "news-release";
      var head = document.createElement("div");
      head.className = "news-release-head";
      var badge2 = document.createElement("span");
      badge2.className = "v-badge";
      badge2.textContent = "v" + rel.version;
      var name2 = document.createElement("span");
      name2.className = "news-name";
      name2.textContent = rel.name;
      var date2 = document.createElement("span");
      date2.className = "news-date";
      date2.textContent = rel.date;
      head.appendChild(badge2); head.appendChild(name2);
      head.appendChild(date2);
      section.appendChild(head);
    }
    var ul = document.createElement("ul");
    ul.className = "news-list";
    rel.items.forEach(function (item) {
      var li = document.createElement("li");
      var sp = item[0].indexOf(" ");
      var ico = document.createElement("span");
      ico.className = "news-ico";
      ico.setAttribute("aria-hidden", "true");
      ico.textContent = sp > 0 ? item[0].slice(0, sp) : "🐣";
      var textWrap = document.createElement("div");
      var title = document.createElement("div");
      title.className = "news-item-title";
      title.textContent = sp > 0 ? item[0].slice(sp + 1) : item[0];
      var text = document.createElement("p");
      text.className = "news-item-text";
      text.textContent = item[1].charAt(0).toUpperCase() + item[1].slice(1);
      textWrap.appendChild(title); textWrap.appendChild(text);
      li.appendChild(ico); li.appendChild(textWrap);
      ul.appendChild(li);
    });
    section.appendChild(ul);
    body.appendChild(section);
  });
  var old = document.createElement("div");
  old.className = "news-old";
  var h = document.createElement("h3");
  h.textContent = "En versiones anteriores";
  old.appendChild(h);
  var oldUl = document.createElement("ul");
  CHANGELOG_OLD.forEach(function (line) {
    var li = document.createElement("li");
    li.textContent = line;
    oldUl.appendChild(li);
  });
  old.appendChild(oldUl);
  body.appendChild(old);
  var foot = document.createElement("p");
  foot.className = "news-foot";
  foot.textContent = "Estás jugando a la versión " + VERSION + " de Pio Island. " +
    "Si alguna vez ves una versión anterior, recarga la página: tu partida se guarda en este dispositivo.";
  body.appendChild(foot);
}
function openNews() {
  renderNews();
  $("#news").classList.add("show");
  showInPhone("news", "newsBtn");
  resetModalScroll("#news");
  store.set("lastSeenVersion", VERSION);
  updateNewsHint();
  $("#closeNews").focus();
}
function closeNews(keepPhone) {
  $("#news").classList.remove("show");
  hideFromPhone("news", keepPhone);
  if (keepPhone === true) return;
  if (entered) $("#menuBtn").focus();
  else $("#versionBtn").focus();
}
$("#newsBtn").addEventListener("click", openNews);
$("#versionBtn").addEventListener("click", openNews);
$("#closeNews").addEventListener("click", closeNews);
$("#news").addEventListener("click", function (e) { if (e.target === this) closeNews(); });

/* ---------- Eventos por hora 🌌 ----------
   Aurora boreal de noche (22:00–06:00), fuegos artificiales cada
   día a las 21:00 durante unos minutos y nieve más fuerte en
   invierno (diciembre, enero y febrero). Todo según la hora de
   tu dispositivo, como el reloj de la torre. */
function isNightTime(d) {
  var h = (d || new Date()).getHours();
  return h >= 22 || h < 6;
}
function fireworksActive(d) {
  d = d || new Date();
  return d.getHours() === 21 && d.getMinutes() < 3;
}
function isWinterMonth(d) {
  var m = (d || new Date()).getMonth();
  return m === 11 || m === 0 || m === 1;
}
function snowIntensity() { return isWinterMonth() ? 1.9 : 1; }
var lastFireworksToastDay = "";
function eventsNowLines(now) {
  var lines = [];
  if (fireworksActive(now)) lines.push("🎆 ¡Fuegos artificiales ahora mismo!");
  if (isNightTime(now)) lines.push("🌌 La aurora está en el cielo");
  var ph = dayPhase(now);
  if (ph === "dawn") lines.push("Está amaneciendo en la isla");
  if (ph === "dusk") lines.push("Atardecer: las farolas se encienden");
  if (ph === "evening") lines.push("Anochece: ventanas y farolas encendidas");
  lines.push(nextBoatText(now).replace(/^⛵ /, ""));
  lines.push("El reloj de la Plaza da las horas con campanadas suaves");
  if (isWinterMonth(now)) lines.push("Nieva fuerte en toda la isla");
  return lines;
}
function updateEventsHint() {
  var hint = $("#eventsMenuHint");
  if (!hint) return;
  var now = new Date();
  hint.textContent = fireworksActive(now) ? "¡ahora mismo!"
    : isNightTime(now) ? "aurora ahora"
    : isWinterMonth(now) ? "nieve · 21:00 · 22:00"
    : "21:00 · 22:00";
}
function renderEvents() {
  var now = new Date();
  var season = currentSeason();
  var rows = [
    { ico: "snow", title: "Nieve fuerte", when: "Invierno", sub: "dic · ene · feb",
      text: "En invierno nieva más fuerte en toda la isla.",
      live: isWinterMonth(now),
      liveText: "Está nevando fuerte ahora mismo." },
    { ico: "fireworks", title: "Fuegos artificiales", when: "21:00", sub: "cada día",
      text: "Unos minutos de cohetes sobre las zonas exteriores. Verlos da sello.",
      live: fireworksActive(now),
      liveText: "¡Están explotando ahora mismo! Sal fuera y mira al cielo." },
    { ico: "aurora", title: "Aurora boreal", when: "22:00", sub: "hasta las 06:00",
      text: "El cielo se llena de colores de noche en las zonas exteriores. Verla da sello.",
      live: isNightTime(now),
      liveText: "Está en el cielo ahora mismo, en cualquier zona exterior." },
    { ico: "calendar", title: "Temporada de " + season.monthName,
      when: season.monthName, sub: "todo el mes",
      text: "«" + season.theme + "»: objetos únicos de temporada en la Tienda y en el catálogo del nido. Fuera de su mes no se ven, salvo lo que ya es tuyo.",
      live: true, liveText: "" },
    { ico: "bag", title: "Stock de la semana", when: "Lunes", sub: "cada semana",
      text: "Cada lunes cambia la selección del catálogo: solo aparece lo que hay en stock esa semana, con varios objetos de cada parte de tu pollito.",
      live: false, liveText: "" },
    { ico: "boat", title: "Barco visitante", when: "10:00 · 13:00",
      sub: "17:00 · 20:00",
      text: "Atraca en el Muelle con tres ofertas del Capitán Brisa. " +
        nextBoatText(now).replace(/^⛵ /, "") + ".",
      live: boatActive(),
      liveText: "¡Está atracado en el Muelle con sus ofertas!" },
    { ico: "target", title: "Misión del día", when: "Hoy", sub: "+25 maíces",
      text: todayMission().text + " Reclámala en la app Misiones.",
      live: false, liveText: "" },
    { ico: "star", title: "Misión semanal", when: "Semana", sub: "+100 maíces",
      text: todayWeeklyDef().text + " Reclámala en la app Misiones.",
      live: false, liveText: "" }
  ];
  var body = $("#eventsBody");
  body.innerHTML = "";
  var liveLines = eventsNowLines(now);
  var nowCard = document.createElement("div");
  nowCard.className = "events-now";
  nowCard.textContent = liveLines.length
    ? "Ahora mismo en la isla: " + liveLines.join(" · ")
    : "Ahora mismo la isla está tranquila. El próximo espectáculo: fuegos a las 21:00 y aurora desde las 22:00.";
  body.appendChild(nowCard);
  var list = document.createElement("div");
  list.className = "events-list";
  rows.forEach(function (r) {
    var row = document.createElement("div");
    row.className = "event-row" + (r.live ? " live" : "");
    var ico = document.createElement("span");
    ico.className = "ev-ico"; ico.setAttribute("aria-hidden", "true");
    ico.innerHTML = icoSpan(r.ico);
    var main = document.createElement("div");
    main.className = "ev-main";
    var b = document.createElement("b");
    b.textContent = r.title + (r.live && r.liveText ? " · ¡ahora!" : "");
    var span = document.createElement("span");
    span.textContent = r.live && r.liveText ? r.liveText : r.text;
    main.appendChild(b); main.appendChild(span);
    var when = document.createElement("div");
    when.className = "ev-when";
    when.textContent = r.when;
    var sub = document.createElement("small");
    sub.textContent = r.sub;
    when.appendChild(sub);
    row.appendChild(ico); row.appendChild(main); row.appendChild(when);
    list.appendChild(row);
  });
  body.appendChild(list);
  var note = document.createElement("p");
  note.className = "events-note2";
  note.textContent = "Según la hora de tu dispositivo, como el reloj de la isla.";
  body.appendChild(note);
}
function openEvents() {
  renderEvents();
  $("#eventsApp").classList.add("show");
  showInPhone("eventsApp", "eventsBtn");
  resetModalScroll("#eventsApp");
  $("#closeEvents").focus();
}
function closeEvents(keepPhone) {
  $("#eventsApp").classList.remove("show");
  hideFromPhone("eventsApp", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
$("#eventsBtn").addEventListener("click", openEvents);
$("#closeEvents").addEventListener("click", closeEvents);
$("#eventsApp").addEventListener("click", function (e) { if (e.target === this) closeEvents(); });
function dayPhase(d) {
  var h = (d || new Date()).getHours() + (d || new Date()).getMinutes() / 60;
  if (h >= 22 || h < 6) return "night";
  if (h < 8) return "dawn";
  if (h < 18) return "day";
  if (h < 20) return "dusk";
  return "evening";
}
function checkEvents() {
  var night = isNightTime();
  var outdoor = isOutdoorZone(me.zone);
  var phase = dayPhase();
  document.body.classList.remove("phase-dawn", "phase-day", "phase-dusk",
    "phase-evening", "phase-night");
  document.body.classList.add("phase-" + phase);
  var tint = $("#nightTint");
  tint.classList.toggle("show",
    entered && outdoor && phase !== "day");
  tint.style.opacity = phase === "night" ? "1"
    : phase === "evening" ? "0.85" : phase === "dusk" ? "0.8" : "0.7";
  $("#aurora").classList.toggle("show", entered && outdoor && night);
  /* Sombras segun la hora: largas y giradas al amanecer y al
     atardecer, cortas al mediodia, suaves y azuladas de noche */
  var hourNow = new Date().getHours() + new Date().getMinutes() / 60;
  var skew = phase === "night" ? -4
    : clamp((12.5 - hourNow) * 2.4, -15, 15);
  document.documentElement.style.setProperty("--shadow-skew", skew.toFixed(1) + "deg");
  document.documentElement.style.setProperty("--shadow-x",
    (phase === "night" ? -46 : -44 - skew * 0.55).toFixed(1) + "%");
  updateEventsHint();
  if (!entered || !outdoor) return;
  if (night) stampEvent("aurora");
  if (fireworksActive()) {
    stampEvent("fireworks");
    var day = todayKey();
    if (lastFireworksToastDay !== day) {
      lastFireworksToastDay = day;
      queueToast("fireworks", "🎆 ¡Fuegos artificiales!",
        "El espectáculo de las 21:00 sobre la isla. ¡Mira al cielo!", "firework");
    }
  }
}
var lastChimeKey = "";
function clockChime() {
  if (!entered) return;
  var d = new Date();
  if (d.getMinutes() !== 0) return;
  var key = d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate() + "-" + d.getHours();
  if (key === lastChimeKey) return;
  lastChimeKey = key;
  var hour12 = d.getHours() % 12 || 12;
  var rings = Math.min(3, hour12);
  for (var i = 0; i < rings; i++)
    (function (i) { setTimeout(function () { sfx("chime"); }, i * 900); })(i);
  if (me.zone === "plaza") {
    var bell = document.querySelector('.furniture[data-furn="furnBell"]');
    if (bell) {
      bell.classList.add("react-ring");
      setTimeout(function () { bell.classList.remove("react-ring"); }, 1000);
    }
    showBubble(me, "🔔 Las " + hour12 + " en punto", 3200);
  }
}
setInterval(function () { checkEvents(); clockChime(); }, 15000);
/* Fuegos artificiales: cohetes y chispas en un lienzo sobre la sala */
var fxCanvas = $("#fxCanvas"), fxCtx = fxCanvas.getContext("2d");
var fxParts = [], fxLast = performance.now(), fxNextLaunch = 0;
function resizeFx() {
  var r = stageEl.getBoundingClientRect();
  if (!r.width || !r.height) return;
  var dpr = Math.min(perfMobile() ? 1.25 : 1.5,
    window.devicePixelRatio || 1);
  fxCanvas.width = Math.round(r.width * dpr);
  fxCanvas.height = Math.round(r.height * dpr);
  fxCanvas.style.width = r.width + "px";
  fxCanvas.style.height = r.height + "px";
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
var perfLastFxAt = 0;
function fxFrame() {
  var now = performance.now();
  var active = fxCtx && fxCanvas.width && entered && animationsOn &&
    !document.hidden && !perfRefreshWindowState() &&
    fireworksActive() && isOutdoorZone(me.zone);
  if (!active) {
    if (fxParts.length) {
      fxParts = [];
      fxCtx.clearRect(0, 0, fxCanvas.clientWidth, fxCanvas.clientHeight);
    }
    fxLast = now;
    setTimeout(function () { requestAnimationFrame(fxFrame); }, 500);
    return;
  }
  requestAnimationFrame(fxFrame);
  if (perfMobile() && now - perfLastFxAt < 33) return;
  perfLastFxAt = now;
  var dt = Math.min(0.05, (now - fxLast) / 1000);
  fxLast = now;
  var r = { width: fxCanvas.clientWidth, height: fxCanvas.clientHeight };
  if (now >= fxNextLaunch) {
    fxNextLaunch = now + rand(550, 1100) * (perfMobile() ? 1.7 : 1);
    fxParts.push({ rocket: true, x: rand(r.width * 0.12, r.width * 0.88),
      y: r.height * 0.92, vy: -rand(r.height * 0.75, r.height * 1.05),
      targetY: rand(r.height * 0.14, r.height * 0.4),
      color: pick(["#ffd93b", "#ff8fab", "#8fd8f2", "#a8e6b0", "#c9a7eb", "#ffb347"]) });
  }
  fxCtx.clearRect(0, 0, r.width, r.height);
  fxParts = fxParts.filter(function (p) { return p.life === undefined || p.life > 0; });
  var born = [];
  fxParts.forEach(function (p) {
    if (p.rocket) {
      p.y += p.vy * dt;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      fxCtx.fillStyle = "#fff3b0";
      fxCtx.fill();
      if (p.y <= p.targetY) {
        p.life = 0;
        if (Math.random() < 0.6) sfx("firework");
        var sparkN = perfMobile() ? 20 : 34;
        for (var i = 0; i < sparkN; i++) {
          var ang = i / sparkN * Math.PI * 2 + rand(-0.08, 0.08);
          var sp = rand(60, 190);
          born.push({ x: p.x, y: p.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
            life: rand(0.8, 1.5), maxLife: 1.5, color: p.color });
        }
      }
    } else {
      p.life -= dt;
      p.vy += 130 * dt;
      p.vx *= (1 - 0.7 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      fxCtx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
      fxCtx.fillStyle = p.color;
      fxCtx.fill();
      fxCtx.globalAlpha = 1;
    }
  });
  fxParts = fxParts.concat(born).slice(0, perfMobile() ? 240 : 420);
}
requestAnimationFrame(fxFrame);

updateFriendsHint();
updatePetCareHint();
updateNewsHint();
/* Lo ya conseguido entra sin aviso: amigos, bolas y trucos previos */
if (friendsState.length) grantStamp("amigo", true);
if (snowHits > 0) grantStamp("bola-nieve", true);
if (snowHits >= 15) grantStamp("guerra-nieve", true);
if (postcardsState.length) grantStamp("postal", true);
Object.keys(petsState.owned).forEach(function (id) {
  var care = petCareState(id);
  if (care && care.fed > 0) grantStamp("cuidador", true);
  if (care && Object.keys(care.tricks).length >= 3) grantStamp("trucos", true);
});

/* ---------- Controles del mundo ---------- */
var destMarker = null, destMarkerAt = 0;
function showDestMarker() {
  hideDestMarker(true);
  destMarker = document.createElement("span");
  destMarker.className = "dest-marker";
  destMarker.innerHTML = "<i></i><i></i><b></b>";
  destMarkerAt = performance.now();
  stageEl.appendChild(destMarker);
  if (roomGeom) {
    var mp = roomProject(me.tx, me.ty);
    destMarker.style.left = mp.x + "px";
    destMarker.style.top = mp.y + "px";
    destMarker.style.zIndex = String(8 + Math.round(mp.depth * 90));
  }
}
function hideDestMarker(instant) {
  if (!destMarker) return;
  var m = destMarker;
  destMarker = null;
  if (instant || !animationsOn) { m.remove(); return; }
  m.classList.add("done");
  setTimeout(function () { m.remove(); }, 330);
}
/* ¿Qué pollito hay bajo el dedo o el ratón? El de más delante manda */
function actorAtPoint(tapX, tapY) {
  if (!roomGeom) return null;
  var list = Object.keys(actors).map(function (id) { return actors[id]; })
    .filter(function (a) { return actorVisible(a); })
    .sort(function (a, b) { return b.y - a.y; });
  for (var i = 0; i < list.length; i++) {
    var a = list[i], p = roomProject(a.x, a.y);
    var w = roomGeom.chickW * p.scale, h = w * 136 / 120;
    if (Math.abs(tapX - p.x) < Math.max(w * 0.58, 27) && tapY > p.y - h - 20 && tapY < p.y + 12)
      return a;
  }
  return null;
}
document.addEventListener("pointermove", function (e) {
  if (!gardenDrag || !gardenDecorate || me.zone !== "jardin") return;
  var rect = stageEl.getBoundingClientRect();
  var uv = roomInverse(e.clientX - rect.left, e.clientY - rect.top);
  var pos = { u: clamp(uv.u + (gardenDrag.du || 0), 0.06, 0.94),
    v: clamp(uv.v + (gardenDrag.dv || 0), 0.34, 0.96) };
  gardenState.pos[gardenDrag.id] = pos;
  gardenDrag.moved = true;
  var el = actorsEl.querySelector(
    '.garden-item-el[data-garden-item="' + gardenDrag.id + '"]');
  if (el && roomGeom) {
    var pt = roomPoint(pos.u, pos.v);
    var iw = roomGeom.chickW * 1.55 * (0.72 + 0.46 * pos.v);
    pt.x = clampFloorX(pt.x, pos.v, iw);
    el.style.width = iw + "px";
    el.style.zIndex = String(9 + Math.round(isoDepth(pos.u, pos.v) * 100));
    el.style.transform = "translate(" + pt.x + "px," + pt.y + "px) translate(-50%,-100%)";
  }
  e.preventDefault();
}, { passive: false });
document.addEventListener("pointerup", function () {
  if (!gardenDrag) return;
  var moved = gardenDrag.moved;
  gardenDrag = null;
  if (moved && gardenDecorate) {
    saveGarden();
    buildFurniture("jardin");
    updateGardenDecorateBar();
    sfx("pop");
  }
});
/* Botones del escenario (carteles, puertas, vitrinas…):
   tocarlos manda sobre caminar, acariciar o abrir tarjetas */
var STAGE_BTN_SEL = "#stallBtn,#petStallBtn,#pondSignBtn,#petRaceSignBtn," +
  "#raceSignBtn,#catchSignBtn,#memorySignBtn,#cafeBtn,#discoBtn,#danceSignBtn," +
  "#boatBtn,#sledSignBtn,#hideSignBtn,#faroDoorBtn,#bibliotecaBtn," +
  "#bibliotecaDoorBtn,#bookStandBtn,#cafeMenuBtn,#cafeCounterBtn,#carSignBtn," +
  "#skySignBtn,#shopCatalogBtn,#petCatalogBtn,#petAccCatalogBtn,#tiendaDoorBtn," +
  "#mascotasDoorBtn,#discoDoorBtn,#cafeDoorBtn,#carouselBtn,#carouselSignBtn," +
  "#refugioBtn,#refugioDoorBtn,#secretBtn,#agenciaDoorBtn,#missionTableBtn," +
  "#screensBtn,#vitrinaBtnA,#vitrinaBtnB,.code-glyph,#gardenDoorBtn," +
  "#plotBtn0,#plotBtn1,#plotBtn2,.scene-interact-extra";
worldEl.addEventListener("pointerdown", function (e) {
  if (!entered) return;
  var rect = stageEl.getBoundingClientRect();
  var tapX = e.clientX - rect.left, tapY = e.clientY - rect.top;
  /* Editor admin: tocar la sala selecciona y arrastra antes
     que caminar, lanzar bolas o entrar en un edificio. Y
     editando, ningún toque mueve a tu pollito: si el toque no
     es de edición (fuera de la sala, clic derecho…), se traga. */
  if (typeof sceneEditorOpen !== "undefined" && sceneEditorOpen &&
      typeof sceneEditorActive === "function" && sceneEditorActive()) {
    if ((!e.button || e.button === 0) &&
        typeof sceneEditorTap === "function")
      sceneEditorTap(e, tapX, tapY);
    e.preventDefault();
    return;
  }
  /* Modo bolas: cualquier sitio de la sala es destino (suelo,
     cielo, edificios, letreros, mascotas o tu propio sitio) y
     tocar nunca te hace caminar ni abre tiendas o viajes. Solo
     «☃️ ¡A lanzar!» sigue siendo un botón. */
  if (snowballMode) {
    if (e.target.closest("#snowBtn")) return;
    if (tapX < 0 || tapY < 0 || tapX > rect.width || tapY > rect.height) return;
    e.preventDefault();
    var snowBtnHit = e.target.closest ? e.target.closest("button") : null;
    if (snowBtnHit) { /* que el clic no abra también la tienda o el viaje */
      var snowSuppress = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
      snowBtnHit.addEventListener("click", snowSuppress, { capture: true, once: true });
      setTimeout(function () {
        snowBtnHit.removeEventListener("click", snowSuppress, true);
      }, 600);
    }
    stopMeForSnowball();
    if (petAtPoint(tapX, tapY)) { throwAtPoint(tapX, tapY); return; }
    var snowHit = actorAtPoint(tapX, tapY);
    if (snowHit && snowHit.kind !== "me") throwAtActor(snowHit);
    else throwAtPoint(tapX, tapY);
    return;
  }
  if (e.target.closest(".sign,#edgeLeftLabel,#edgeRightLabel,#edgeTopLabel,#edgeBottomLabel")) return;
  /* Cartel de minijuego o fachada de edificio: manda el botón,
     aunque un pollito o una mascota esté justo delante */
  if (e.target.closest(STAGE_BTN_SEL)) return;
  if (e.target.closest("#decorateBtn,#decorateBar,#snowBtn,#nestPostBtn,#nestRateBox,#gardenBtn,#gardenBackBtn,#gardenDecorateBtn,#gardenDecorateBar,#memoriesBtn,#photoExitBtn,#nestDoorBtn,#cottonBtn,#luxuryBtnA,#luxuryBtnB")) return;
  if (tapX < 0 || tapY < 0 || tapX > rect.width || tapY > rect.height) return;
  /* Modo decorar en tu jardín: igual que en el nido, con sus
     objetos exclusivos de jardín */
  if (gardenDecorate && me.zone === "jardin" && !nestHostId) {
    if (e.target.closest("#gardenDecorateBar,#gardenDoorBtn,#plotBtn0,#plotBtn1,#plotBtn2")) return;
    var gEl = e.target.closest ? e.target.closest(".garden-item-el") : null;
    if (gEl) {
      gardenSel = gEl.dataset.gardenItem;
      var gPos = gardenPosOf(gardenSel, gardenState);
      var gUv0 = roomInverse(tapX, tapY);
      gardenDrag = { id: gardenSel, moved: false,
        du: gPos.u - gUv0.u, dv: gPos.v - gUv0.v };
      buildFurniture("jardin");
      updateGardenDecorateBar();
      return;
    }
    if (gardenSel) {
      var guv = roomInverse(tapX, tapY);
      moveGardenItem(gardenSel, guv.u, guv.v);
      sfx("pop");
      return;
    }
    return;
  }
  /* Modo decorar en tu nido: tocar un mueble lo elige y empieza el
     arrastre; tocar el suelo con uno elegido lo coloca ahí */
  if (decorateMode && me.zone === "nido" && !nestHostId) {
    var itemEl = e.target.closest ? e.target.closest(".nest-item") : null;
    if (itemEl) {
      var idx = Number(itemEl.dataset.idx);
      selectNestItem(idx);
      var pl0 = nestState.placed[idx];
      var uv0 = nestUVFromEvent(e, pl0 ? nestItem(pl0.id) : null);
      nestDrag = { idx: idx, moved: false,
        du: pl0 ? pl0.u - uv0.u : 0, dv: pl0 ? pl0.v - uv0.v : 0 };
      return;
    }
    if (decorateSel >= 0) {
      var selPl = nestState.placed[decorateSel];
      var uv = nestUVFromEvent(e, selPl ? nestItem(selPl.id) : null);
      moveSelectedNestItem(uv.u, uv.v);
      return;
    }
  }
  /* Tocar una mascota en casa, en el nido: si es tuya se equipa
     y se viene contigo (en modo decorar manda el mueble) */
  var homePet = decorateMode ? null : homePetAtPoint(tapX, tapY);
  /* Tocar una mascota: acariciarla (antes que al pollito, que
     suele estar justo al lado) */
  var petOwner = petAtPoint(tapX, tapY);
  if (homePet && (!petOwner || !petOwner.petState || homePet.y >= petOwner.petState.y)) {
    interactHomePet(homePet);
    return;
  }
  if (petOwner) {
    var pbtn = e.target.closest(STAGE_BTN_SEL);
    if (pbtn) {
      var psuppress = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
      pbtn.addEventListener("click", psuppress, { capture: true, once: true });
      setTimeout(function () { pbtn.removeEventListener("click", psuppress, true); }, 600);
    }
    interactPet(petOwner);
    return;
  }
  /* Tocar un pollito: el tuyo abre «Mi pollito» y otro abre su
     tarjeta de jugador, sin caminar hasta ahí */
  var hit = actorAtPoint(tapX, tapY);
  if (hit) {
    var btn = e.target.closest(STAGE_BTN_SEL);
    if (btn) { /* que el clic no abra también la tienda o el juego */
      var suppress = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
      btn.addEventListener("click", suppress, { capture: true, once: true });
      setTimeout(function () { btn.removeEventListener("click", suppress, true); }, 600);
    }
    if (hit.kind === "me") openProfile();
    else if (hit.muse) museAdvice(hit);
    else if (hit.visitor) openBoat();
    else if (snowballMode) throwAtActor(hit);
    else openPlayerCard(hit);
    return;
  }
  if (e.target.closest(STAGE_BTN_SEL)) return;
  /* Tocar la campana, el muñeco, un pino o una farola: reaccionan */
  if (!decorateMode && reactiveAt(tapX, tapY)) return;
  /* Tocar una silla, un sofá o un banco: a sentarse encima */
  if (!decorateMode) {
    var seat = findSeatAt(tapX, tapY);
    if (seat) {
      if (seatOccupied(seat)) showBubble(me, "Ese sitio está ocupado 🐣", 1800);
      else goSit(seat);
      return;
    }
  }
  if (carouselRide.active) stopCarouselRide(false);
  standUp();
  doorWalk = null;
  pathExit = null;
  me._route = null;
  me.drinkTarget = null;
  if (pendingCafeItem) cafeOrderAt = Math.min(cafeOrderAt, performance.now() - 9000);
  if (roomGeom) {
    /* Tocar el suelo de la sala: se invierte la proyección de
       frente y el pollito camina hasta ahí. Tocar pegado al
       borde izquierdo o derecho es salir caminando al lugar
       vecino: camina hasta el límite y pasa directamente. */
    var dest = roomInverse(tapX, tapY);
    /* En tu palacio, tocar la segunda planta es
       tocar ese suelo de arriba, no el de delante */
    if (me.zone === "nido" && nestLuxuryId()) {
      for (var dk = 0; dk < 2; dk++)
        dest = roomInverse(tapX, tapY +
          nestElevPx(nestElevationUV(dest.u, dest.v), dest.v));
    }
    me.tx = dest.x; me.ty = dest.y;
    edgeExit = null;
    /* Los caminillos de arriba y abajo: tocar su fondo o su
       frente te lleva caminando al lugar vecino del mapa */
    if (!decorateMode) {
      var upTap = pathExitFor(me.zone, "up"),
          downTap = pathExitFor(me.zone, "down");
      if (upTap && dest.y <= ZONES[me.zone].minY + 2 &&
          Math.abs(dest.x - upTap.gate) <= 14) {
        pathExit = { exit: upTap, zone: me.zone };
        me.tx = clamp(dest.x, upTap.gate - 7, upTap.gate + 7);
        me.ty = ZONES[me.zone].minY;
      } else if (downTap && dest.y >= 92 &&
          Math.abs(dest.x - downTap.gate) <= 17) {
        pathExit = { exit: downTap, zone: me.zone };
        me.tx = clamp(dest.x, downTap.gate - 9, downTap.gate + 9);
        me.ty = 94;
      }
      /* Puertas laterales (Muelle→Playa, Faro→Muelle): tocar
         la puerta de la izquierda te lleva caminando por ella */
      var leftTap = pathExitFor(me.zone, "left"),
          rightTap = pathExitFor(me.zone, "right");
      if (!pathExit && leftTap && dest.x <= 14 &&
          Math.abs(dest.y - leftTap.gate) <= 17) {
        pathExit = { exit: leftTap, zone: me.zone };
        me.tx = 5;
        me.ty = clamp(dest.y, leftTap.gate - 8, leftTap.gate + 8);
      } else if (!pathExit && rightTap && dest.x >= 86 &&
          Math.abs(dest.y - rightTap.gate) <= 17) {
        pathExit = { exit: rightTap, zone: me.zone };
        me.tx = 95;
        me.ty = clamp(dest.y, rightTap.gate - 8, rightTap.gate + 8);
      }
    }
    if (!decorateMode && dest.x <= 8 && ZONES[me.zone].left) {
      edgeExit = { dir: -1, zone: me.zone };
      me.tx = 5;
      me.ty = clamp(dest.y, ZONES[me.zone].minY, 94);
    } else if (!decorateMode && dest.x >= 92 && ZONES[me.zone].right) {
      edgeExit = { dir: 1, zone: me.zone };
      me.tx = 95;
      me.ty = clamp(dest.y, ZONES[me.zone].minY, 94);
    }
  } else {
    me.tx = tapX / rect.width * 100;
    me.ty = tapY / rect.height * 100;
    edgeExit = null;
  }
  clampToZone(me);
  if (!pathExit) pushOutOfObstacles(me, me.zone);
  clampToZone(me);
  if (edgeExit) me.tx = edgeExit.dir < 0 ? 5 : 95;
  /* En tu palacio, tocar la segunda planta te lleva por la
     escalera; tocar abajo, bajando por ella */
  if (me.zone === "nido" && !decorateMode) setMeTarget(me.tx, me.ty);
  /* Ondita en la nieve marcando el destino */
  showDestMarker();
});
/* Mapa de Pio Island: tocar un sitio te lleva hasta allí,
   incluido tu propio nido aunque estés de visita en otro */
function openMap() {
  document.querySelectorAll(".map-place").forEach(function (b) {
    var here = (b.dataset.zone === me.zone ||
      (me.zone === "faroInt" && b.dataset.zone === "faro") ||
      ((me.zone === "refugio" || me.zone === "agencia") &&
        b.dataset.zone === "montana")) &&
      !(me.zone === "nido" && nestHostId);
    b.classList.toggle("active", here);
  });
  $("#islandMap").classList.add("show");
  showInPhone("islandMap", "mapBtn");
  var hereBtn = $("#islandMap .map-place.active") || $("#closeMap");
  hereBtn.focus();
}
function closeMap(keepPhone) {
  $("#islandMap").classList.remove("show");
  hideFromPhone("islandMap", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
$("#mapBtn").addEventListener("click", openMap);
$("#closeMap").addEventListener("click", closeMap);
$("#islandMap").addEventListener("click", function (e) { if (e.target === this) closeMap(); });
document.querySelectorAll(".map-place").forEach(function (b) {
  b.addEventListener("click", function () {
    var zone = b.dataset.zone;
    if (zone === "nidos") { openNests(); return; }
    closeMap();
    if (zone === "cafe" && me.zone !== "cafe") {
      /* A la Cafetería solo se entra por su puerta: el Mapa te
         deja en la Plaza de tiendas, frente a ella */
      setZone("tiendas", true);
      me.x = 85.5; me.y = 80; me.tx = 85.5; me.ty = 80;
      netSendPresence();
      queueToast("coffee", "☕ La Cafetería está aquí",
        "Toca su puerta ENTRA y tu pollito entrará caminando.", "sparkle");
    } else if (zone !== me.zone || (zone === "nido" && nestHostId))
      setZone(zone, true, zone === "nido" ? null : undefined);
    try { $("#world").focus({ preventScroll: true }); } catch (e) {}
  });
});
$("#refugioBtn").addEventListener("click", function () {
  walkThroughDoor("refugio", 22, 66, 14, 68, 24, 76, function () {
    if (!agentState.codeDone)
      queueToast("home", "🏔️ El Refugio",
        "Chimenea, sofá y libros… La estantería pide un código de " +
        "4 dibujos. Muse, en la Plaza, te da pistas ⭐", null);
    else if (!agentState.agent)
      queueToast("home", "🏔️ El Refugio",
        "Chimenea, sofá y libros… Dicen que uno de los libros esconde un secreto ⭐", null);
  }, "refugioBtn");
});
$("#refugioDoorBtn").addEventListener("click", function () {
  walkThroughDoor("montana", 14, 66, 22, 70, 22, 80, null, "refugioDoorBtn");
});
function enterAgencia() {
  /* El libro dorado abre la estantería: entrada secreta */
  walkThroughDoor("agencia", 78, 66, 14, 68, 24, 76, function () {
    sfx("sparkle");
    if (!agentState.agent)
      queueToast("star", "🕵️ ¡La Agencia Pío!",
        "La base secreta tras la estantería. Toca la mesa de misiones y habla con Muse.", "sparkle");
    else {
      var next = nextMission();
      queueToast("star", "🕵️ Agencia Pío",
        next ? "Tu próximo caso: " + next.title +
          ". Toca la mesa de misiones para entrar."
          : "Los 9 casos están resueltos, " + agentRankName(agentRank()) + ".",
        null);
    }
  }, "secretBtn");
}
$("#secretBtn").addEventListener("click", function () {
  /* La primera vez, la estantería pide el código de dibujos;
     después ya no lo pide nunca más */
  if (agentState.codeDone) enterAgencia();
  else openAgency("code");
});
CODE_GLYPHS.forEach(function (g, i) {
  $("#codeGlyph" + i).addEventListener("click", function () {
    codeGlyphTap(i);
  });
});
$("#agenciaDoorBtn").addEventListener("click", function () {
  walkThroughDoor("refugio", 14, 66, 74, 68, 66, 78, null, "agenciaDoorBtn");
});
$("#missionTableBtn").addEventListener("click", function () { openAgency("missions"); });
$("#vitrinaBtnA").addEventListener("click", function () { openAgency("rewards"); });
$("#vitrinaBtnB").addEventListener("click", function () { openAgency("rewards"); });
$("#screensBtn").addEventListener("click", function () {
  var next = agentState.agent ? nextMission() : null;
  queueToast("star", "🖥️ Pantallas de la Agencia",
    next ? "Próximo caso: " + next.title + ". " +
        agentState.done.length + " de " + AGENT_MISSIONS.length +
        " casos resueltos."
      : agentState.agent
        ? "Todo tranquilo en Pio Island… de momento. Los 9 casos están resueltos."
        : "El mapa de la isla, cámaras y datos. Muse te espera en la mesa de misiones.",
    "sparkle");
});
$("#closeAgency").addEventListener("click", closeAgency);
$("#agency").addEventListener("click", function (e) { if (e.target === this) closeAgency(); });
$("#faroDoorBtn").addEventListener("click", function () {
  if (me.zone === "faro") {
    walkThroughDoor("faroInt", 17.5, 67, 16, 72, 28, 80, function () {
      queueToast("lighthouse", "🗼 Dentro del Faro",
        "Mirador panorámico, lente brillante y escalera de caracol. Sal por la puerta.", null);
    }, "faroDoorBtn");
  } else if (me.zone === "faroInt") {
    walkThroughDoor("faro", 16, 70, 17.5, 70, 24, 78, null, "faroDoorBtn");
  }
});
/* Sin botones de viaje: se camina hasta el borde (ver
   tryEdgeWalk). La puerta de la Cafetería y el tiovivo: */
$("#cafeDoorBtn").addEventListener("click", function () {
  walkThroughDoor("tiendas", 13, 68, 85.5, 70, 85.5, 80, null, "cafeDoorBtn");
});
$("#carouselBtn").addEventListener("click", startCarouselRide);
$("#carouselSignBtn").addEventListener("click", startCarouselRide);

document.querySelectorAll(".action-btn").forEach(function (b) {
  b.addEventListener("click", function () {
    doAction(me, b.dataset.action, true);
    /* En móvil las acciones viven en Social: al saludar, bailar…
       el panel se cierra para ver a tu pollito hacerlo.
       Sentarse se queda abierto para poder levantarse. */
    if (document.body.classList.contains("mobile-dock") &&
        b.dataset.action !== "sit")
      toggleQuickBar(false);
  });
});

$("#chatbar").addEventListener("submit", function (e) {
  e.preventDefault();
  var input = $("#chatInput");
  /* Comando admin: se consume aquí y nunca se envía como chat */
  if (handleAdminChatCommand(input.value)) {
    input.value = "";
    input.blur();
    return;
  }
  var text = filterText(input.value).trim().slice(0, 80);
  if (!text) return;
  if (!canSendChat()) {
    input.value = text;
    showBubble(me, "Espera un poquito antes de decir más 🐣", 2200);
    return;
  }
  input.value = "";
  sfx("pop");
  showBubble(me, text, text.length <= 3 ? 2400 : 4200);
  netSend({ t: "chat", text: text });
  if (/hola|buenas|pío|pio/i.test(text)) botReact("phrase", "¡Hola! 👋");
  input.blur();
});

/* Teclado para caminar: WASD y flechas. Se lee e.code (la tecla
   física) antes que e.key, así que mayúsculas, acentos o la
   distribución del teclado no cambian qué tecla mueve. */
var KEYMAP = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
  KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down",
  a: "left", d: "right", w: "up", s: "down"
};
function keyDir(e) {
  if (!e) return null;
  if (e.code && KEYMAP[e.code]) return KEYMAP[e.code];
  var k = typeof e.key === "string" ? e.key.toLowerCase() : "";
  return KEYMAP[e.key] || KEYMAP[k] || null;
}
function clearWalkKeys() {
  keys.left = keys.right = keys.up = keys.down = false;
}
/* Al perder el foco o esconder la pestaña no llega el keyup:
   sin este reset el pollito se quedaba andando solo. Tambien
   suelta las teclas de los minijuegos. */
function resetAllKeys() {
  clearWalkKeys();
  if (typeof catchGame !== "undefined" && catchGame.keys)
    catchGame.keys.left = catchGame.keys.right = false;
  if (typeof sled !== "undefined" && sled.keys)
    sled.keys.left = sled.keys.right = false;
  if (typeof skyGame !== "undefined" && skyGame.keys)
    skyGame.keys.left = skyGame.keys.right = false;
  if (typeof carGame !== "undefined" && carGame.keys)
    carGame.keys.gas = carGame.keys.brake = carGame.keys.jump = false;
  ["#carJumpBtn", "#carGasBtn", "#carBrakeBtn",
   "#skyLeftBtn", "#skyRightBtn"].forEach(function (sel) {
    var b = $(sel);
    if (b) b.classList.remove("pressed");
  });
}
window.addEventListener("blur", resetAllKeys);
window.addEventListener("pagehide", resetAllKeys);
document.addEventListener("visibilitychange", function () {
  if (document.hidden) resetAllKeys();
});
/* Ventanas que, abiertas de verdad, se quedan el teclado. La
   lista es de ids y se comprueba que la ventana se ve: un .show
   olvidado dentro del teléfono cerrado o en un contenedor
   oculto no debe bloquear el caminar para siempre. */
var KEYBOARD_PANELS = ["#games", "#shop", "#profile", "#help", "#stamps",
  "#petShop", "#petAccShop", "#nestShop", "#friends", "#postcardsApp",
  "#nestsApp", "#missionsApp", "#bestiaryApp", "#eventsApp",
  "#settingsApp", "#topMenu", "#career", "#postcard", "#petCare",
  "#news", "#cafeMenu", "#libraryBook", "#islandMap", "#playerCard",
  "#agency", "#garden", "#gardenInventory", "#nestInventory",
  "#memories", "#boatOffers", "#careerHelp", "#levelUp"];
function keyboardPanelOpen() {
  for (var i = 0; i < KEYBOARD_PANELS.length; i++) {
    var el = $(KEYBOARD_PANELS[i]);
    if (el && el.classList.contains("show") &&
        el.getClientRects && el.getClientRects().length > 0)
      return true;
  }
  return false;
}
/* Escribiendo en un campo visible, el teclado es para el campo.
   Si el foco quedó en un campo ya oculto (el nombre tras entrar,
   el chat tras enviar), se suelta el foco y se camina: ese foco
   fantasma bloqueaba WASD sin que se viera por qué. */
function typingInVisibleField() {
  var el = document.activeElement;
  if (!el) return false;
  var tag = el.tagName;
  var editable = tag === "INPUT" || tag === "TEXTAREA" ||
    tag === "SELECT" || el.isContentEditable === true;
  if (!editable) return false;
  if (el.getClientRects && el.getClientRects().length > 0) return true;
  if (el.blur) el.blur();
  return false;
}
document.addEventListener("keydown", function (e) {
  if (!entered) return;
  if (typingInVisibleField()) return;
  /* Atajos del navegador (Ctrl/Cmd/Alt + tecla) no caminan */
  if (e.ctrlKey || e.metaKey || e.altKey) { clearWalkKeys(); return; }
  var dir = keyDir(e);
  /* Editando, flechas y WASD no mueven a tu pollito */
  if (typeof sceneEditorOpen !== "undefined" && sceneEditorOpen && dir) {
    clearWalkKeys();
    e.preventDefault();
    return;
  }
  /* Con un minijuego abierto, el teclado es para el minijuego */
  if (mgOpen) {
    clearWalkKeys();
    if ((mgOpen === "catch" || mgOpen === "sled") &&
        (dir === "left" || dir === "right")) {
      var mgKeys = mgOpen === "sled" ? sled.keys : catchGame.keys;
      mgKeys[dir] = true;
      e.preventDefault();
      return;
    }
    if (mgOpen === "car" && dir) {
      if (dir === "up") {
        carGame.keys.jump = true;
        $("#carJumpBtn").classList.add("pressed");
        if (!e.repeat) carJump();
      } else if (dir === "right") {
        carGame.keys.gas = true;
        $("#carGasBtn").classList.add("pressed");
      } else {
        carGame.keys.brake = true;
        $("#carBrakeBtn").classList.add("pressed");
      }
      e.preventDefault();
      return;
    }
    if (mgOpen === "sky" && (dir === "left" || dir === "right")) {
      skyGame.keys[dir] = true;
      $(dir === "left" ? "#skyLeftBtn" : "#skyRightBtn")
        .classList.add("pressed");
      e.preventDefault();
      return;
    }
    if (mgOpen === "dance" && dir) {
      var danceDir = { left: 0, up: 1, down: 2, right: 3 }[dir];
      e.preventDefault();
      if (!e.repeat) dancePress(danceDir);
      return;
    }
    if (mgOpen === "muffin" && ["1", "2", "3", "4"].indexOf(e.key) >= 0) {
      e.preventDefault();
      if (!e.repeat) {
        var mi = Number(e.key) - 1;
        serveMuffin(MUFFINS[mi],
          document.querySelectorAll("#muffinGrid .muffin-btn")[mi]);
      }
      return;
    }
    if (e.code === "Space" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) mgSpace();
    }
    return;
  }
  if (keyboardPanelOpen()) { clearWalkKeys(); return; }
  if (dir) {
    if (!snowballMode) keys[dir] = true;
    e.preventDefault();
  }
});
document.addEventListener("keyup", function (e) {
  var dir = keyDir(e);
  if (dir) keys[dir] = false;
  if (dir === "left") {
    catchGame.keys.left = false; sled.keys.left = false;
    carGame.keys.brake = false;
    $("#carBrakeBtn").classList.remove("pressed");
    skyGame.keys.left = false;
    $("#skyLeftBtn").classList.remove("pressed");
  }
  if (dir === "down") {
    carGame.keys.brake = false;
    $("#carBrakeBtn").classList.remove("pressed");
  }
  if (dir === "up") {
    carGame.keys.jump = false;
    $("#carJumpBtn").classList.remove("pressed");
  }
  if (dir === "right") {
    catchGame.keys.right = false; sled.keys.right = false;
    carGame.keys.gas = false;
    $("#carGasBtn").classList.remove("pressed");
    skyGame.keys.right = false;
    $("#skyRightBtn").classList.remove("pressed");
  }
});

document.addEventListener("keydown", function (e) {
  if (e.key !== "Tab") return;
  var dialogs = document.querySelectorAll("#help.show, #shop.show, .modal-wrap.show");
  if (!dialogs.length) return;
  var dlg = dialogs[dialogs.length - 1];
  var focusables = Array.prototype.slice.call(
    dlg.querySelectorAll('button, input, [tabindex="0"]')
  ).filter(function (el) {
    return !el.disabled && el.getClientRects().length > 0;
  });
  if (!focusables.length) { e.preventDefault(); return; }
  var first = focusables[0], last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault(); last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault(); first.focus();
  } else if (!dlg.contains(document.activeElement)) {
    e.preventDefault(); first.focus();
  }
});
function openHelpPanel() {
  $("#help").classList.add("show");
  showInPhone("help", "helpBtn");
  resetModalScroll("#help");
  try { $("#closeHelp").focus({ preventScroll: true }); }
  catch (e) { $("#closeHelp").focus(); }
}
function closeHelpPanel(keepPhone) {
  $("#help").classList.remove("show");
  hideFromPhone("help", keepPhone);
  if (keepPhone !== true && entered) $("#menuBtn").focus();
}
$("#helpBtn").addEventListener("click", openHelpPanel);
$("#closeHelp").addEventListener("click", function () { closeHelpPanel(); });
$("#closeHelpX").addEventListener("click", function () { closeHelpPanel(); });
$("#help").addEventListener("click", function (e) { if (e.target === this) closeHelpPanel(); });

/* ---------- Botón «← Volver» en las apps del PioMóvil ----------
   Cada app lleva su botón de volver atrás en la cabecera, a la
   izquierda del título: regresa a la pantalla de apps dentro
   del mismo teléfono, con el foco en la app de la que vienes.
   La ✕ sigue cerrando del todo, de vuelta a la sala. En el
   minijuego, «Volver» regresa a su sala (se juega desde su
   cartel, no desde la app), y en la postal enviada desde
   Amigos, a la lista de amigos. */
function backToPhone(closeFn, appBtnId) {
  /* Novedades también se abre desde la portada, sin haber
     entrado: ahí volver atrás es simplemente cerrar. */
  closeFn(true);
  if (!entered || !topMenuOpen()) return;
  var pg = phonePageOfBtn(appBtnId);
  if (pg >= 0) setPhonePage(pg);
  var app = document.getElementById(appBtnId);
  if (app) app.focus();
}
function addBackButton(panelSel, label, onBack) {
  var head = document.querySelector(panelSel + " .modal-head, " + panelSel + " #shopHead");
  if (!head || head.querySelector(".modal-back")) return;
  var b = document.createElement("button");
  b.type = "button";
  b.className = "modal-back";
  b.setAttribute("aria-label", label);
  b.title = label;
  b.innerHTML = '<span aria-hidden="true">←</span>' +
    '<span class="back-label" aria-hidden="true">Volver</span>';
  b.addEventListener("click", onBack);
  head.insertBefore(b, head.firstChild);
}
addBackButton("#islandMap", "Volver al PioMóvil", function () { backToPhone(closeMap, "mapBtn"); });
addBackButton("#games", "Volver al PioMóvil", function () { backToPhone(closeGames, "gamesBtn"); });
addBackButton("#stamps", "Volver al PioMóvil", function () { backToPhone(closeStamps, "stampsBtn"); });
addBackButton("#missionsApp", "Volver al PioMóvil", function () { backToPhone(closeMissions, "missionsBtn"); });
addBackButton("#bestiaryApp", "Volver al PioMóvil", function () { backToPhone(closeBestiary, "bestiaryBtn"); });
addBackButton("#friends", "Volver al PioMóvil", function () { backToPhone(closeFriends, "friendsBtn"); });
addBackButton("#postcardsApp", "Volver al PioMóvil", function () { backToPhone(closePostcards, "postcardsBtn"); });
addBackButton("#nestsApp", "Volver al mapa", function () { closeNests(true); openMap(); });
addBackButton("#career", "Volver a Mi pollito", function () { backToProfile(); });
addBackButton("#eventsApp", "Volver al PioMóvil", function () { backToPhone(closeEvents, "eventsBtn"); });
addBackButton("#settingsApp", "Volver al PioMóvil", function () { backToPhone(closeSettings, "settingsBtn"); });
addBackButton("#news", "Volver al PioMóvil", function () { backToPhone(closeNews, "newsBtn"); });
addBackButton("#help", "Volver al PioMóvil", function () { backToPhone(closeHelpPanel, "helpBtn"); });
/* Los minijuegos no llevan «Volver»: no vuelven a ningún sitio,
   se cierran con su ✕. El Volver de las apps se queda. */
addBackButton("#postcard", "Volver a Amigos", function () {
  closePostcard(true);
  openFriends();
});

window.addEventListener("pagehide", sendBye);
window.addEventListener("beforeunload", sendBye);
document.addEventListener("visibilitychange", function () {
  if (document.hidden) {
    if (audioCtx && audioCtx.state === "running") {
      var suspended = audioCtx.suspend();
      if (suspended && suspended.catch) suspended.catch(function () {});
    }
    /* Phaser duerme del todo sin mirar: ni GPU ni calor */
    [typeof mgPhaser !== "undefined" ? mgPhaser : null,
     typeof casePhaser !== "undefined" ? casePhaser : null]
      .forEach(function (holder) {
        if (holder && holder.game && holder.game.loop) {
          try { holder.game.loop.sleep(); } catch (e) {}
        }
      });
  } else {
    [typeof mgPhaser !== "undefined" ? mgPhaser : null,
     typeof casePhaser !== "undefined" ? casePhaser : null]
      .forEach(function (holder) {
        if (holder && holder.game && holder.game.loop) {
          try { holder.game.loop.wake(); } catch (e) {}
        }
      });
    /* Al volver, ningún bucle da un salto de tiempo */
    lastFrame = performance.now();
    perfRefreshWindowState(true);
    if (entered && netOnline) netSendPresence();
    /* Al volver, iOS puede no dejar reanudar sin un toque:
       se intenta ya y, si no, el primer toque lo retoma
       (unlockAudioFromGesture). */
    if (entered && musicOn && ensureAudio()) startMusic(me.zone);
  }
});

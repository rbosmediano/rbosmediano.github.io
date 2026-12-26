"use strict";
/* Pio Island · maices, catalogos, comprar y equipar, y cuentos
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Maíces 🌽 (moneda oficial) ---------- */
/* Solo se ganan jugando: minijuegos y misión del día. */
function updateCounters() {
  setAllBalances(maizTotal);
}


/* ---------- Catálogos como revistas 📖 ----------
   Portada + páginas que se pasan con flechas, como los
   catálogos de Club Penguin. Cada render reparte las tarjetas
   en páginas (la primera de cada página es el artículo
   destacado, grande) y conserva la página en la que estabas
   tras comprar. Al abrir un catálogo siempre se empieza por
   la portada. */
var magState = { shop: 0, pet: 0, nest: 0, garden: 0 };
var magPages = { shop: [], pet: [], nest: [], garden: [] };
var magNavIds = { shop: "shopMagNav", pet: "petMagNav", nest: "nestMagNav", garden: "gardenMagNav" };
function magPerPage() { return 3; } /* destacado + dos: la página cabe de un vistazo */
function buildMagazine(key, gridId, coverId, fillerEmo, fillerText) {
  var grid = $("#" + gridId), cover = $("#" + coverId), nav = $("#" + magNavIds[key]);
  if (!grid || !cover || !nav) return;
  var children = Array.prototype.slice.call(grid.children);
  var pages = [], cur = null, curCount = 0;
  function newPage(head) {
    cur = document.createElement("section");
    cur.className = "mag-page" + (head ? " has-head" : "");
    cur.setAttribute("aria-label", "Página del catálogo");
    if (head) cur.appendChild(head);
    pages.push(cur);
    curCount = 0;
  }
  children.forEach(function (node) {
    if (node.classList.contains("shop-section")) { newPage(node); return; }
    if (!cur || curCount >= magPerPage()) newPage(null);
    if (curCount === 0) node.classList.add("featured");
    cur.appendChild(node);
    curCount++;
  });
  if (!pages.length) newPage(null);
  pages.forEach(function (pg, pgIdx) {
    var items = pg.querySelectorAll(".shop-item").length;
    if (items > 0 && items < 3) {
      var filler = document.createElement("div");
      filler.className = "mag-filler";
      if (pgIdx === pages.length - 1) {
        /* Última página: Fin, que ya no hay más */
        filler.innerHTML = '<span class="mag-filler-emo" aria-hidden="true">🏁</span>' +
          '<span class="mag-fin">Fin</span>' +
          "<small>Ya has visto todo el catálogo.</small>";
      } else {
        filler.innerHTML = '<span class="mag-filler-emo" aria-hidden="true">' + fillerEmo + "</span>" +
          fillerText + "<small>Pasa la página con las flechas de abajo ↓</small>";
      }
      pg.appendChild(filler);
    }
    grid.appendChild(pg);
  });
  var indexPage = null;
  if (key === "shop") {
    /* Índice tras la portada: salta directo a cada sección,
       temporada y de siempre por separado */
    indexPage = document.createElement("section");
    indexPage.className = "mag-index";
    indexPage.setAttribute("aria-label", "Índice del catálogo");
    var seasonNow = currentSeason();
    var html = "<h3>📖 Índice</h3><p>Toca una sección y vas directo a ella.</p>";
    [["season", "📅 Temporada" + (adminSeesAll()
        ? " · todos los meses" : " de " + seasonNow.monthName) + " (rosa)"],
     ["perm", "♾️ De siempre, por partes (azul)"]].forEach(function (grp) {
      var entries = [];
      pages.forEach(function (pg, pgIdx) {
        var head = pg.querySelector(".shop-section");
        if (head && head.dataset.group === grp[0])
          entries.push({ head: head, page: pgIdx });
      });
      if (!entries.length) return;
      html += '<div class="mag-index-group ' + grp[0] + '">' + grp[1] +
        '</div><div class="mag-index-grid">';
      entries.forEach(function (en) {
        html += '<button type="button" class="mag-index-btn ' + grp[0] +
          '" data-page="' + en.page + '">' + en.head.dataset.label +
          "<small>" + en.head.dataset.count + "</small></button>";
      });
      html += "</div>";
    });
    indexPage.innerHTML = html;
    indexPage.querySelectorAll(".mag-index-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        showMagPage(key, Number(b.dataset.page) + 2, true);
        sfx("pop");
      });
    });
    grid.insertBefore(indexPage, grid.firstChild);
  }
  magPages[key] = indexPage ? [cover, indexPage].concat(pages)
    : [cover].concat(pages);
  nav.innerHTML = "";
  var prev = document.createElement("button");
  prev.type = "button"; prev.className = "mag-arrow"; prev.textContent = "← Anterior";
  prev.setAttribute("aria-label", "Página anterior del catálogo");
  prev.addEventListener("click", function () { showMagPage(key, magState[key] - 1, true); sfx("pop"); });
  var label = document.createElement("div");
  label.className = "mag-page-label";
  label.innerHTML = '<span class="mag-page-text"></span><span class="mag-dots" aria-hidden="true"></span>';
  var next = document.createElement("button");
  next.type = "button"; next.className = "mag-arrow"; next.textContent = "Siguiente →";
  next.setAttribute("aria-label", "Página siguiente del catálogo");
  next.addEventListener("click", function () { showMagPage(key, magState[key] + 1, true); sfx("pop"); });
  nav.appendChild(prev); nav.appendChild(label); nav.appendChild(next);
  showMagPage(key, magState[key] || 0, false);
}
function showMagPage(key, idx, scroll) {
  var pages = magPages[key] || [];
  if (!pages.length) return;
  idx = clamp(idx, 0, pages.length - 1);
  magState[key] = idx;
  pages.forEach(function (pg, i) { pg.classList.toggle("active", i === idx); });
  var nav = $("#" + magNavIds[key]);
  if (nav) {
    var arrows = nav.querySelectorAll(".mag-arrow");
    if (arrows[0]) arrows[0].disabled = idx === 0;
    if (arrows[1]) arrows[1].disabled = idx === pages.length - 1;
    var txt = nav.querySelector(".mag-page-text");
    var offset = pages[1] && pages[1].classList.contains("mag-index") ? 1 : 0;
    if (txt) txt.textContent = idx === 0 ? "Portada"
      : offset && idx === 1 ? "Índice"
      : (idx === pages.length - 1 ? "🏁 Fin · " : "") +
        "Página " + (idx - offset) + " de " + (pages.length - 1 - offset);
    var dots = nav.querySelector(".mag-dots");
    if (dots) {
      dots.innerHTML = "";
      pages.forEach(function (_, i) {
        var d = document.createElement("i");
        if (i === idx) d.className = "on";
        dots.appendChild(d);
      });
    }
  }
  if (scroll) {
    var el = pages[idx];
    while (el && el !== document.body) {
      var oy = window.getComputedStyle(el).overflowY;
      if (el.scrollHeight > el.clientHeight && (oy === "auto" || oy === "scroll")) {
        el.scrollTo({ top: 0, behavior: animationsOn ? "smooth" : "auto" });
        break;
      }
      el = el.parentElement;
    }
  }
}
/* ---------- Tienda: comprar y equipar ---------- */
function isOwned(item) { return ownedItems.indexOf(item.id) >= 0; }
function isEquipped(item) {
  return item.kind === "acc"
    ? me.accs[ACC_INFO[item.value].slot] === item.value
    : me.color === item.value;
}
function shopMessage(text, warn) {
  var m = $("#shopMsg");
  m.textContent = text;
  m.className = "show" + (warn ? " warn" : "");
}
function renderShop() {
  $("#shopMaiz").textContent = maizTotal;
  $("#shopPreview").innerHTML = chickSVG(me.color, me.accs, false, 2);
  $("#shopWho").textContent = me.name || "Tu pollito";
  var wearing = accsNames(me.accs);
  $("#shopWearing").textContent = "Plumas " + colorOf(me.color).id + " · " +
    (wearing.length ? "con " + wearing.join(" + ") : "sin accesorios");
  $("#removeAccBtn").disabled = wearing.length === 0;
  $("#removeColorBtn").style.display = colorOf(me.color).shop ? "" : "none";
  var grid = $("#shopGrid");
  grid.innerHTML = "";
  /* Catálogo en dos mundos bien distintos: primero la ROPA DE
     TEMPORADA, toda junta en una sola sección rosa, y después
     lo DE SIEMPRE en azul, dividido por partes del pollito. Si
     aparece en el catálogo, se puede comprar. Lo ya tuyo se ve
     siempre; con el modo admin se ve y se compra todo. */
  var season = currentSeason();
  $("#shopMagMonth").textContent = "📅 " + season.monthName + " · " + season.emoji + " " + season.theme +
    (adminSeesAll() ? " · 🛡️ todo el catálogo" : " · temporada y de siempre");
  var SLOT_ORDER = ["head", "eyes", "neck", "body", "hands", "back", "feet", "color"];
  var shopList = SHOP_ITEMS_ALL.filter(itemVisibleInShop).sort(function (a, b) {
    var ga = a.seasonal !== undefined ? 0 : 1, gb = b.seasonal !== undefined ? 0 : 1;
    if (ga !== gb) return ga - gb;
    var sa = SLOT_ORDER.indexOf(itemSlot(a)), sb = SLOT_ORDER.indexOf(itemSlot(b));
    if (sa !== sb) return sa - sb;
    var ma = a.seasonal !== undefined ? a.seasonal : 0;
    var mb = b.seasonal !== undefined ? b.seasonal : 0;
    if (ma !== mb) return ma - mb;
    return a.price - b.price;
  });
  var shopSection = "";
  shopList.forEach(function (item) {
    var slot = itemSlot(item) || "head";
    var group = item.seasonal !== undefined ? "season" : "perm";
    /* Temporada: una sola sección, sin partirla por partes */
    var section = group === "season" ? "season" : "perm:" + slot;
    if (section !== shopSection) {
      shopSection = section;
      var head = document.createElement("div");
      head.className = "shop-section section-" + slot +
        (group === "season" ? " is-season-head" : "");
      var slotDef = SLOT_DEFS.filter(function (x) { return x.id === slot; })[0];
      var slotLabel = group === "season" ? "📅 Ropa de temporada"
        : slot === "color" ? "🪶 Plumas"
        : slotDef.emoji + " " + slotDef.label;
      var inSection = shopList.filter(function (i) {
        return group === "season"
          ? i.seasonal !== undefined
          : itemSlot(i) === slot && i.seasonal === undefined;
      }).length;
      head.dataset.group = group;
      head.dataset.slot = slot;
      head.dataset.label = slotLabel;
      head.dataset.count = String(inSection);
      head.innerHTML = (group === "season"
          ? slotLabel
          : "♾️ De siempre · " + slotLabel) +
        "<small>" + (group === "season"
          ? (adminSeesAll() ? "todos los meses" : "solo en " + season.monthName)
          : "el lunes cambia la selección") +
        " · " + inSection + (inSection === 1 ? " objeto" : " objetos") + "</small>";
      grid.appendChild(head);
    }
    var owned = isOwned(item), equipped = isEquipped(item);
    var afford = maizTotal >= item.price;
    var card = document.createElement("div");
    card.className = "shop-item" + (equipped ? " equipped" : "") +
      (item.career ? " is-career"
        : item.seasonal !== undefined ? " is-season" : " is-permanent");
    card.dataset.item = item.id;
    var thumb = itemThumbSVG(item);
    var label, labelHTML = null, cls, unavailable = false;
    if (equipped) { label = "Puesto ✓ · Quitármelo"; cls = "buy-btn equipped"; }
    else if (owned) { label = "Ponérmelo"; cls = "buy-btn owned"; }
    else if (item.career) { label = "⭐ Nivel " + item.careerLevel + " en Mi carrera"; cls = "buy-btn cant"; }
    else if (afford) { label = "Comprar · " + item.price + " maíces"; labelHTML = "Comprar · " + maizAmountHTML(item.price); cls = "buy-btn"; }
    else { label = "Te faltan " + (item.price - maizTotal) + " maíces"; labelHTML = "Te faltan " + maizAmountHTML(item.price - maizTotal); cls = "buy-btn cant"; }
    card.innerHTML =
      '<div class="thumb" aria-hidden="true">' + thumb + "</div>" +
      '<div class="iname"></div><div class="iblurb"></div>' +
      '<div class="iprice">' + (owned ? "Tuyo ✓" : item.career ? "⭐ Niveles" : maizAmountHTML(item.price)) + "</div>" +
      (item.seasonal !== undefined
        ? '<span class="season-tag">📅 Temporada · ' + MONTH_NAMES[item.seasonal] +
          (owned ? " · ya es tuyo ✓" : "") + "</span>"
        : item.career
          ? '<span class="perm-tag career">⭐ Niveles · Nv. ' +
            item.careerLevel + (owned ? " · tuyo ✓" : "") + "</span>"
        : item.agent
          ? '<span class="perm-tag">🕵️ Agencia Pío' +
            (owned ? " · ya es tuyo ✓" : "") + "</span>"
          : '<span class="perm-tag">♾️ De siempre' +
            (owned ? " · ya es tuyo ✓" : "") + "</span>") +
      '<button type="button" class="' + cls + '"></button>';
    card.querySelector(".iname").innerHTML = icoSpan(item.kind === "acc" ? ACC_ICON[item.value] : "chick") + " " + item.name;
    card.querySelector(".iblurb").textContent = item.blurb;
    var btn = card.querySelector(".buy-btn");
    btn.innerHTML = labelHTML || label;
    btn.disabled = unavailable;
    btn.setAttribute("aria-label", label + ": " + item.name);
    btn.addEventListener("click", function () {
      if (unavailable) return;
      if (isEquipped(item)) unequipItem(item);
      else buyOrEquip(item, card);
    });
    grid.appendChild(card);
  });
  buildMagazine("shop", "shopGrid", "shopCover", "🛍️", "¡Y mucho más en la siguiente página!");
}
function applyLook() {
  me.accs = normalizeAccs(me.accs);
  me.acc = primaryAcc(me.accs);
  store.set("accs", me.accs);
  store.set("acc", me.acc); /* espejo para la versión anterior */
  store.set("color", me.color);
  stampEvent("slots", { count: accsNames(me.accs).length });
  if (actors[myId]) refreshActorLook(me);
  if (typeof refreshPreview === "function") refreshPreview();
  netSendPresence();
}
/* Equipa en su ranura sin tocar las demás. Devuelve el nombre de lo
   sustituido en esa ranura, si había algo distinto. */
function equipAccById(id) {
  var info = ACC_INFO[id];
  if (!info) return "";
  var replaced = me.accs[info.slot];
  me.accs[info.slot] = id;
  applyLook();
  return replaced && replaced !== id ? (ACC_NAMES[replaced] || replaced) : "";
}
function unequipSlot(slotId) {
  if (!me.accs[slotId]) return;
  me.accs[slotId] = "";
  applyLook();
}
function equipColorById(id) {
  me.color = colorOf(id).id;
  if (!colorOf(me.color).shop) {
    baseColor = me.color;
    store.set("baseColor", baseColor);
  }
  applyLook();
}
function equipItem(item) {
  if (item.kind === "acc") return equipAccById(item.value);
  equipColorById(item.value);
  return "";
}
function unequipItem(item) {
  if (item.kind === "acc") {
    unequipSlot(ACC_INFO[item.value].slot);
    shopMessage("Te has quitado: " + (ACC_NAMES[item.value] || item.name) + ". Puedes volver a ponértelo tocando a tu pollito en la sala.");
  } else {
    equipColorById(baseColor);
    shopMessage("De vuelta a tus plumas " + baseColor + " de siempre.");
  }
  renderShop();
}
function shopCelebrate(bought) {
  var prev = $("#shopPreview");
  prev.classList.remove("pop");
  void prev.offsetWidth;
  prev.classList.add("pop");
  sfx(bought ? "buy" : "sparkle");
  if (!animationsOn) return;
  ["🌽", "🎉", "💛", "✨", "🐣"].forEach(function (emoji, i) {
    var s = document.createElement("span");
    s.className = "shop-burst"; s.textContent = emoji;
    s.style.left = (22 + i * 14) + "%";
    prev.appendChild(s);
    s.animate([
      { transform: "translate(-50%,0) scale(.6)", opacity: 1 },
      { transform: "translate(-50%,-64px) scale(1.25) rotate(" + rand(-24, 24) + "deg)", opacity: 0 }
    ], { duration: rand(900, 1300), delay: i * 90, easing: "ease-out" }).onfinish = function () { s.remove(); };
  });
}
function buyOrEquip(item, card) {
  if (isEquipped(item)) return;
  if (item.agent && !isOwned(item)) {
    shopMessage("🕵️ " + item.name + " no se vende: solo lo ganan los agentes de la Agencia Pío.", true);
    return;
  }
  if (item.career && !isOwned(item)) {
    shopMessage("⭐ " + item.name + " no se vende: se gana subiendo de nivel en Mi carrera, en tu perfil.", true);
    return;
  }
  if (!adminSeesAll() && item.seasonal !== undefined && item.seasonal !== currentSeason().month && !isOwned(item)) {
    shopMessage("📅 " + item.name + " era del catálogo de " + MONTH_NAMES[item.seasonal] +
      " y ya no se vende. Mira lo de este mes, ¡seguro que te gusta!", true);
    return;
  }
  if (!itemInStock(item) && !isOwned(item)) {
    shopMessage("🔄 " + item.name + " esta semana no está en el " +
      "catálogo: cambia cada lunes. Mira lo de esta semana.", true);
    return;
  }
  if (isOwned(item)) {
    var replacedOwned = equipItem(item);
    renderShop();
    shopMessage("¡Te queda genial! " + item.name + " puesto ✨" +
      (replacedOwned ? " (sustituye a " + replacedOwned + " en su ranura)" : ""));
    shopCelebrate();
    return;
  }
  if (maizTotal < item.price) {
    /* Sin saldo no se gasta nada: solo se avisa */
    var falta = item.price - maizTotal;
    shopMessage("Te faltan " + maizAmount(falta) +
      " para " + item.name + ". Gana maíces pescando 🎣 o en la carrera 🏁 y vuelve pronto.", true);
    if (card && animationsOn) {
      card.classList.remove("denied");
      void card.offsetWidth;
      card.classList.add("denied");
    }
    return;
  }
  /* Compra: se descuenta una sola vez y queda tuyo para siempre */
  maizTotal -= item.price;
  ownedItems.push(item.id);
  saveMaiz();
  store.set("owned", ownedItems);
  updateCounters();
  var replacedBought = equipItem(item);
  renderShop();
  shopMessage("🎉 ¡" + item.name + " es tuyo! Te lo has puesto al momento." +
    (replacedBought ? " (sustituye a " + replacedBought + " en su ranura)" : ""));
  shopCelebrate(true);
  stampEvent("buy");
  if (item.seasonal !== undefined) stampEvent("seasonal");
  showBubble(me, "🛍️ ¡Estreno " + item.name + "!", 3200);
}
function openShop() {
  magState.shop = 0;
  renderShop();
  $("#shopMsg").className = "";
  $("#shop").classList.add("show");
  resetModalScroll("#shop");
  $("#closeShop").focus();
}
function closeShop() {
  $("#shop").classList.remove("show");
  $("#menuBtn").focus();
}
/* Se entra tocando el edificio; el catálogo se abre dentro */
$("#stallBtn").addEventListener("click", function () {
  walkThroughDoor("tienda", 14.5, 67, 11, 66, 20, 74, null, "stallBtn");
});
$("#petStallBtn").addEventListener("click", function () {
  walkThroughDoor("mascotasInt", 50, 67, 11, 66, 20, 74, null, "petStallBtn");
});
$("#shopCatalogBtn").addEventListener("click", openShop);
$("#petCatalogBtn").addEventListener("click", function () { openPetShop(); });
$("#petAccCatalogBtn").addEventListener("click", function () { openPetAccShop(); });
$("#tiendaDoorBtn").addEventListener("click", function () {
  walkThroughDoor("tiendas", 11, 66, 14.5, 70, 14.5, 80, null, "tiendaDoorBtn");
});
$("#mascotasDoorBtn").addEventListener("click", function () {
  walkThroughDoor("tiendas", 11, 66, 50, 70, 50, 80, null, "mascotasDoorBtn");
});
$("#discoDoorBtn").addEventListener("click", function () {
  walkThroughDoor("plaza", 16, 66, 84, 70, 84, 80, null, "discoDoorBtn");
});
$("#closeShop").addEventListener("click", closeShop);
$("#shop").addEventListener("click", function (e) { if (e.target === this) closeShop(); });
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  if ($("#libraryBook").classList.contains("show")) closeLibraryBook();
  else if ($("#postcard").classList.contains("show")) closePostcard();
  else if ($("#friends").classList.contains("show")) closeFriends();
  else if ($("#postcardsApp").classList.contains("show")) closePostcards();
  else if ($("#nestsApp").classList.contains("show")) closeNests();
  else if ($("#career").classList.contains("show")) backToProfile();
  else if ($("#petCare").classList.contains("show")) closePetCare();
  else if ($("#islandMap").classList.contains("show")) closeMap();
  else if ($("#eventsApp").classList.contains("show")) closeEvents();
  else if ($("#news").classList.contains("show")) closeNews();
  else if ($("#agency").classList.contains("show")) closeAgency();
  else if ($("#playerCard").classList.contains("show")) closePlayerCard();
  else if ($("#petAccShop").classList.contains("show")) closePetAccShop();
  else if ($("#petShop").classList.contains("show")) closePetShop();
  else if ($("#nestShop").classList.contains("show")) closeNestShop();
  else if ($("#gardenInventory").classList.contains("show")) closeGardenInventory();
  else if ($("#garden").classList.contains("show")) closeGardenCatalog();
  else if ($("#stamps").classList.contains("show")) closeStamps();
  else if ($("#profile").classList.contains("show")) closeProfile();
  else if ($("#shop").classList.contains("show")) closeShop();
  else if ($("#games").classList.contains("show")) closeGames();
  else if ($("#help").classList.contains("show")) closeHelpPanel();
  else if ($("#quickBar").classList.contains("show")) toggleQuickBar(false);
});
$("#removeAccBtn").addEventListener("click", function () {
  if (!accsNames(me.accs).length) return;
  me.accs = emptyAccs();
  applyLook();
  renderShop();
  shopMessage("Todo guardado. Tocando a tu pollito en la sala te lo vuelves a poner cuando quieras.");
});
$("#removeColorBtn").addEventListener("click", function () {
  equipColorById(baseColor);
  renderShop();
  shopMessage("De vuelta a tus plumas " + baseColor + " de siempre.");
});

/* ---------- Biblioteca: cuentos de la isla 📚 ----------
   Historietas cortitas escritas por los pollitos del barrio.
   Se abren tocando el atril de la Biblioteca; leer la primera
   da el sello «¡A leer!». */
var LIBRARY_STORIES = [
  { title: "El maíz que quería volar", author: "por Tula, de la Granja", color: "#d98e04",
    pages: [
      "En la Granja vivía un maíz llamado Maicito que cada mañana miraba a los búhos volar sobre el maizal. «Yo también quiero ver la isla desde arriba», suspiraba, moviendo sus hojitas verdes.",
      "Un día de viento, el espantapájaros le prestó su sombrero de paja. Maicito se agarró fuerte, el viento sopló… ¡y salió volando como un globito amarillo! Vio la pista de hielo, el Faro y hasta su propia casa, pequeñita como un juguete.",
      "Al caer sobre la nieve de la Plaza, todos los pollitos aplaudieron. Desde entonces, Maicito vive en la Biblioteca, contando su viaje a quien quiera escuchar. Y dicen que, si sopla el viento, todavía se le mueven las hojitas de alegría."] },
  { title: "La aurora y el faro", author: "por Marina, guardiana del Faro", color: "#2c7a5e",
    pages: [
      "Cada noche, el Faro encendía su luz y barría el mar con un rayo dorado. «Sin mí, los barcos se perderían», decía muy orgulloso. La aurora, que bailaba en el cielo verde y morada, le guiñaba un ojo sin decir nada.",
      "Una noche de tormenta de nieve, la luz del Faro se apagó de golpe. ¡Pluf! Todo quedó oscuro… hasta que la aurora bajó bailando y pintó el cielo entero de colores, guiando a los barcos mejor que nunca.",
      "Cuando volvió la luz, el Faro dio las gracias con tres destellos. Desde entonces son amigos: él cuida el mar y ella cuida el cielo. Si vas al mirador después de las 22:00, los verás trabajar juntos."] },
  { title: "La bola de nieve gigante", author: "por Copito, campeón de la pista", color: "#2b84d8",
    pages: [
      "Copito hizo una bola de nieve en lo alto de la Montaña. Era pequeña, redondita y perfecta para una guerra de bolas. Pero se le escapó de las aletas… y empezó a rodar cuesta abajo.",
      "Rodando, rodando, la bola creció y creció: pasó junto al refugio, esquivó tres pinos, saludó a un muñeco de nieve y llegó a la pista de hielo tan grande como una casa. Todos los pollitos patinaron a su alrededor, riendo.",
      "¿Y sabéis qué hicieron? Le pusieron ojos de carbón, una zanahoria por pico y una bufanda arcoíris. Todavía sigue allí, en la pista, esperando a que vayas a patinar con ella."] },
  { title: "El mapa de las huellitas", author: "por Luna, la bibliotecaria", color: "#6d4fa1",
    pages: [
      "Una mañana, Pío encontró unas huellitas en la nieve de la Plaza. Eran pequeñitas, de tres dedos, y llevaban… ¿a dónde? Pío se puso su gorra de explorador y las siguió.",
      "Las huellitas cruzaron el Parque, rodearon el estanque helado, pasaron por la Plaza de tiendas y subieron hasta la puerta de la Biblioteca. Dentro, junto a la chimenea, dormía una mascota con las patitas mojadas y un libro abierto del revés.",
      "Pío le dio la vuelta al libro y se sentó a leerle un cuento. Desde aquel día, en la Biblioteca siempre hay un sillón libre junto al fuego, por si llegan huellitas nuevas."] },
  { title: "El muffin que no quería esperar", author: "por Teo, de la Cafetería", color: "#b95d08",
    pages: [
      "En la Cafetería Maíz Feliz, un muffin de maíz recién horneado miraba la puerta. «Quiero que me sirvan el primero», decía, hinchando su copete dorado.",
      "Pero cada pollito pedía una cosa distinta: café con leche, chocolate, tarta de nieve… El muffin rodó por el mostrador, saludó a las tazas y aprendió todos los pedidos de memoria.",
      "Al final, una pollita lo eligió con una sonrisa. «Ha merecido la pena esperar», suspiró el muffin. Y Teo puso un cartelito: aquí, cada pedido llega a su pollito."] },
  { title: "La carrera de las mascotas", author: "por Baloo, con ayuda de su pollito", color: "#14707a",
    pages: [
      "Un sábado en el Parque, las mascotas decidieron correr hasta el estanque. El perrito movía la cola, la gata se estiraba, el pingüino resbalaba de barriga y el búho volaba bajito.",
      "¡Piiip! Salieron todos a la vez. El pingüino iba primero en la nieve, la gata saltó una rama, el perrito se paró a saludar a una mariposa y el búho… se distrajo mirando las nubes.",
      "Llegaron juntos, riendo y con las patitas llenas de nieve. «La próxima semana, otra vez», ladró el perrito. Y desde entonces, en el Parque siempre hay una meta esperando."] },
  { title: "El libro de visitas del nido", author: "por Mayesita", color: "#9b72cf",
    pages: [
      "En un nido muy bonito había un libro junto a la puerta. No era de cuentos: era para que cada visita dejara un mensajito antes de irse.",
      "«Tu sofá es el más cómodo de la isla», escribió un pollito. «He dormido una siesta de campeona», puso una gata. Hasta el búho dejó una pluma entre las páginas.",
      "Cuando el dueño del nido se sentía solo, abría el libro y leía. Y el nido, de repente, estaba lleno de amigos otra vez."] }
];
var libraryStoryIdx = 0;
function renderLibraryBook() {
  var shelf = $("#bookShelf");
  shelf.innerHTML = "";
  LIBRARY_STORIES.forEach(function (story, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "book-spine" + (i === libraryStoryIdx ? " sel" : "");
    b.style.background = "linear-gradient(" + story.color + "," + story.color + "dd)";
    b.textContent = story.title;
    b.setAttribute("aria-pressed", String(i === libraryStoryIdx));
    b.setAttribute("aria-label", "Leer el cuento «" + story.title + "»");
    b.addEventListener("click", function () {
      libraryStoryIdx = i;
      renderLibraryBook();
      sfx("click");
    });
    shelf.appendChild(b);
  });
  var story = LIBRARY_STORIES[libraryStoryIdx];
  var page = $("#bookPage");
  page.innerHTML = "";
  var h = document.createElement("h3");
  h.textContent = story.title;
  var author = document.createElement("p");
  author.className = "book-author";
  author.textContent = story.author + " · cuento " + (libraryStoryIdx + 1) +
    " de " + LIBRARY_STORIES.length;
  page.appendChild(h);
  page.appendChild(author);
  story.pages.forEach(function (text) {
    var p = document.createElement("p");
    p.textContent = text;
    page.appendChild(p);
  });
  $("#bookPrevBtn").disabled = libraryStoryIdx === 0;
  $("#bookNextBtn").disabled = libraryStoryIdx === LIBRARY_STORIES.length - 1;
}
function openLibraryBook() {
  renderLibraryBook();
  $("#libraryBook").classList.add("show");
  resetModalScroll("#libraryBook");
  $("#closeLibraryBook").focus();
  sfx("sparkle");
  stampEvent("book");
}
function closeLibraryBook() {
  $("#libraryBook").classList.remove("show");
  $("#menuBtn").focus();
}
$("#bookStandBtn").addEventListener("click", openLibraryBook);
$("#closeLibraryBook").addEventListener("click", closeLibraryBook);
$("#libraryBook").addEventListener("click", function (e) {
  if (e.target === this) closeLibraryBook();
});
$("#bookPrevBtn").addEventListener("click", function () {
  if (libraryStoryIdx > 0) { libraryStoryIdx--; renderLibraryBook(); sfx("click"); }
});
$("#bookNextBtn").addEventListener("click", function () {
  if (libraryStoryIdx < LIBRARY_STORIES.length - 1) {
    libraryStoryIdx++; renderLibraryBook(); sfx("click");
  }
});


"use strict";
/* Pio Island · Mi pollito, tienda de mascotas y modo decorar el nido
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Perfil del pollito 🐣 ---------- */
function profileMessage(text) {
  var m = $("#profileMsg");
  m.textContent = text;
  m.className = "show";
}
function profileCelebrate() {
  var prev = $("#profilePreview");
  prev.classList.remove("pop");
  void prev.offsetWidth;
  prev.classList.add("pop");
  sfx("sparkle");
}
function isAccOwned(id) {
  var item = shopItemFor("acc", id);
  return !item || ownedItems.indexOf(item.id) >= 0;
}
function isColorOwned(id) {
  var item = shopItemFor("color", id);
  return !item || ownedItems.indexOf(item.id) >= 0;
}
/* Con el modo admin, el vestuario enseña todo y se puede
   comprar ahí mismo, sea de temporada o de siempre. */
function buyFromProfile(item) {
  if (!item || isOwned(item)) return;
  if (item.agent || item.career) {
    profileMessage(item.career
      ? "⭐ " + item.name + " se gana subiendo de nivel en Mi carrera."
      : "🕵️ " + item.name + " solo lo ganan los agentes de la Agencia Pío.");
    sfx("popSoft");
    return;
  }
  if (maizTotal < item.price) {
    profileMessage("Te faltan " + maizAmount(item.price - maizTotal) +
      " para " + item.name + ".");
    sfx("popSoft");
    return;
  }
  maizTotal -= item.price;
  ownedItems.push(item.id);
  saveMaiz();
  store.set("owned", ownedItems);
  updateCounters();
  var replaced = equipItem(item);
  renderProfile(false);
  profileMessage("🎉 ¡" + item.name + " es tuyo! Te lo has puesto al momento." +
    (replaced ? " Sustituye a " + replaced + "." : ""));
  profileCelebrate();
  stampEvent("buy");
  if (item.seasonal !== undefined) stampEvent("seasonal");
}
var profileTab = null; /* sin parte elegida: inventario cerrado */
function renderProfile(fromOpen) {
  $("#profilePreview").innerHTML = chickSVG(me.color, me.accs, false, 2);
  /* El nombre se elige al crear la partida: aquí solo se enseña */
  $("#profileName").textContent = me.name || "";
  $("#profileMaiz").textContent = maizTotal;
  refreshAgentPin();
  refreshLevelPin();
  renderSettings();
  $("#adminPin").hidden = !adminMode;
  $("#profileSocial").innerHTML = socialHTML(ownSocialProfile());
  /* Botones de cada parte alrededor del pollito, como la
     tarjeta de jugador de Club Penguin: al elegir una parte,
     debajo solo salen los accesorios de esa parte. */
  var nav = $("#profileSlotNav");
  nav.innerHTML = "";
  var cats = SLOT_DEFS.map(function (slot) {
    var wornId = me.accs[slot.id];
    return { id: slot.id, label: slot.label, icon: SLOT_ICON[slot.id],
      worn: wornId ? ACC_INFO[wornId].name : "vacío", has: !!wornId };
  }).concat([
    { id: "plumas", label: "Plumas", icon: "chick",
      worn: me.color.charAt(0).toUpperCase() + me.color.slice(1), has: true },
    { id: "mascota", label: "Mascota", icon: "paw",
      worn: me.pet ? me.pet.name : "ninguna", has: !!me.pet }
  ]);
  cats.forEach(function (cat) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "slot-btn slot-pos-" + cat.id + (profileTab === cat.id ? " sel" : "");
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(profileTab === cat.id));
    b.setAttribute("aria-label", cat.label + ": " + cat.worn +
      ". Ver solo lo de " + cat.label.toLowerCase());
    b.innerHTML = icoSpan(cat.icon) + '<span class="cat-label"></span><small></small>' +
      (cat.has ? '<span class="slot-check" aria-hidden="true">✓</span>' : "");
    b.querySelector(".cat-label").textContent = cat.label;
    b.querySelector("small").textContent = cat.worn;
    b.addEventListener("click", function () {
      /* Tocar una parte abre su ropa; tocarla otra vez la cierra */
      profileTab = profileTab === cat.id ? null : cat.id;
      renderProfile(false);
      if (profileTab && window.innerWidth <= 640) {
        var slotsEl = $("#profileSlots");
        if (slotsEl) slotsEl.scrollIntoView({
          block: "start", behavior: animationsOn ? "smooth" : "auto" });
      }
    });
    nav.appendChild(b);
  });

  var wrap = $("#profileSlots");
  wrap.innerHTML = "";
  if (!profileTab) {
    var hint = document.createElement("p");
    hint.className = "slot-note";
    hint.textContent = "Toca una parte de tu pollito para ver su ropa; tócala otra vez para cerrar el inventario.";
    wrap.appendChild(hint);
  }
  SLOT_DEFS.filter(function (slot) { return slot.id === profileTab; })
  .forEach(function (slot) {
    var title = document.createElement("h3");
    title.className = "slot-title profile-cat-head";
    title.innerHTML = icoSpan(SLOT_ICON[slot.id]) + " " + slot.label;
    wrap.appendChild(title);
    var note = document.createElement("p");
    note.className = "slot-note";
    note.textContent = slot.note;
    wrap.appendChild(note);
    var grid = document.createElement("div");
    grid.className = "profile-grid";
    Object.keys(ACC_INFO).filter(function (id) {
        if (ACC_INFO[id].slot !== slot.id) return false;
        /* Temporada fuera de su mes y stock semanal: solo se ve
           lo tuyo (y lo gratis); lo demás ni aparece. */
        var it = shopItemFor("acc", id);
        return !it || itemVisibleInShop(it);
      })
      .forEach(function (id) {
        var info = ACC_INFO[id];
        var item = shopItemFor("acc", id);
        var owned = isAccOwned(id);
        var equipped = me.accs[slot.id] === id;
        var card = document.createElement("div");
        card.className = "shop-item" + (equipped ? " equipped" : "") +
          (info.career ? " is-career"
            : info.seasonal !== undefined ? " is-season" : " is-permanent");
        var label, labelHTML = null, cls, unavailable = false;
        if (equipped) { label = "Puesto ✓ · Quitármelo"; cls = "buy-btn equipped"; }
        else if (owned) { label = "Ponérmelo"; cls = "buy-btn owned"; }
        else if (adminSeesAll()) { label = "Comprar · " + item.price + " maíces"; labelHTML = "Comprar · " + maizAmountHTML(item.price); cls = "buy-btn"; }
        else if (info.career) { label = "⭐ Nivel " + info.careerLevel + " en Mi carrera"; cls = "buy-btn cant"; unavailable = true; }
        else { label = "En la tienda · " + item.price + " maíces"; labelHTML = "En la tienda · " + maizAmountHTML(item.price); cls = "buy-btn cant"; }
        card.innerHTML =
          '<div class="thumb" aria-hidden="true">' + accThumbSVG(id) + "</div>" +
          '<div class="iname"></div>' +
          '<span class="item-tag' + (info.career ? " career" : info.shop ? " shop" : "") + '">' +
            (info.career
              ? "⭐ Niveles · Nv. " + info.careerLevel + (owned ? " · tuyo ✓" : "")
              : info.seasonal !== undefined
              ? "📅 Temporada · " + MONTH_NAMES[info.seasonal] + (owned ? " · tuyo ✓" : "")
              : info.agent ? "🕵️ Agencia Pío · tuyo ✓"
              : info.shop ? (owned ? "De la tienda · tuyo ✓" : "De la tienda") : "Gratis") + "</span>" +
          '<button type="button" class="' + cls + '" style="margin-top:8px"></button>';
        card.querySelector(".iname").innerHTML = icoSpan(ACC_ICON[id]) + " " + info.name;
        var btn = card.querySelector(".buy-btn");
        btn.innerHTML = labelHTML || label;
        btn.disabled = unavailable;
        btn.setAttribute("aria-label", label + ": " + info.name);
        btn.addEventListener("click", function () {
          if (unavailable) return;
          if (equipped) {
            unequipSlot(slot.id);
            renderProfile(false);
            profileMessage("Te has quitado: " + info.name + ". La ranura de " + slot.label.toLowerCase() + " queda vacía.");
          } else if (owned) {
            var replaced = equipAccById(id);
            renderProfile(false);
            profileMessage("¡" + info.name + " puesto! ✨" +
              (replaced ? " Sustituye a " + replaced + ": nunca dos de " + slot.label.toLowerCase() + "." : ""));
            profileCelebrate();
          } else if (adminSeesAll()) {
            buyFromProfile(item);
          } else {
            closeProfile();
            goToTiendas("la TIENDA");
          }
        });
        grid.appendChild(card);
      });
    wrap.appendChild(grid);
  });

  /* Color de plumas: solo cuando eliges «Plumas» */
  if (profileTab === "plumas") {
  var cTitle = document.createElement("h3");
  cTitle.className = "slot-title profile-cat-head";
  cTitle.innerHTML = icoSpan("chick") + " Color de plumas";
  wrap.appendChild(cTitle);
  var cNote = document.createElement("p");
  cNote.className = "slot-note";
  cNote.textContent = "Cada tarjeta enseña tu pollito entero con ese color y tu ropa puesta. Un solo color cada vez; los especiales se compran en la tienda.";
  wrap.appendChild(cNote);
  var cGrid = document.createElement("div");
  cGrid.className = "profile-grid";
  COLORS.forEach(function (c) {
    var item = shopItemFor("color", c.id);
    var owned = isColorOwned(c.id);
    var equipped = me.color === c.id;
    var COLOR_LABEL = { amarillo: "amarillas", crema: "crema", naranja: "naranjas",
      rosa: "rosas", menta: "menta", celeste: "celestes", lila: "lila", dorado: "doradas",
      turquesa: "turquesa", coral: "coral", esmeralda: "esmeralda",
      frambuesa: "frambuesa", medianoche: "medianoche", perla: "perla" };
    var name = "Plumas " + (COLOR_LABEL[c.id] || c.id);
    var card = document.createElement("div");
    card.className = "shop-item" + (equipped ? " equipped" : "");
    var label, labelHTML = null, cls;
    if (equipped && c.shop) { label = "Puesto ✓ · Quitármelo"; cls = "buy-btn equipped"; }
    else if (equipped) { label = "Puesto ✓"; cls = "buy-btn equipped"; }
    else if (owned) { label = "Ponérmelo"; cls = "buy-btn owned"; }
    else if (adminSeesAll()) { label = "Comprar · " + item.price + " maíces"; labelHTML = "Comprar · " + maizAmountHTML(item.price); cls = "buy-btn"; }
    else { label = "En la tienda · " + item.price + " maíces"; labelHTML = "En la tienda · " + maizAmountHTML(item.price); cls = "buy-btn cant"; }
    card.innerHTML =
      '<div class="thumb chick-thumb" aria-hidden="true">' +
      chickSVG(c.id, me.accs, false, 2) + "</div>" +
      '<div class="iname"></div>' +
      '<span class="item-tag' + (c.shop ? " shop" : "") + '">' +
        (c.shop ? (owned ? "De la tienda · tuyo ✓" : "De la tienda") : "Gratis") + "</span>" +
      '<button type="button" class="' + cls + '" style="margin-top:8px"></button>';
    card.querySelector(".iname").innerHTML = icoSpan("chick") + " " +
      name.charAt(0).toUpperCase() + name.slice(1);
    var btn = card.querySelector(".buy-btn");
    btn.innerHTML = labelHTML || label;
    btn.setAttribute("aria-label", label + ": " + name);
    if (equipped && !c.shop) btn.disabled = true;
    btn.addEventListener("click", function () {
      if (equipped && c.shop) {
        equipColorById(baseColor);
        renderProfile(false);
        profileMessage("De vuelta a tus plumas " + baseColor + " de siempre.");
      } else if (owned && !equipped) {
        equipColorById(c.id);
        renderProfile(false);
        profileMessage("¡" + name + " puestas! ✨");
        profileCelebrate();
      } else if (!owned && adminSeesAll()) {
        buyFromProfile(item);
      } else if (!owned) {
        closeProfile();
        goToTiendas("la TIENDA");
      }
    });
    cGrid.appendChild(card);
  });
  wrap.appendChild(cGrid);
  }

  /* Mi mascota: solo cuando eliges «Mascota». Solo una te sigue;
     aquí cambias o te quedas sin ninguna */
  if (profileTab === "mascota") {
  var pTitle = document.createElement("h3");
  pTitle.className = "slot-title profile-cat-head";
  pTitle.innerHTML = icoSpan("paw") + " Mi mascota";
  wrap.appendChild(pTitle);
  var pNote = document.createElement("p");
  pNote.className = "slot-note";
  pNote.textContent = "Solo una mascota te sigue a la vez; las demás se quedan viviendo en tu nido, donde puedes tocarlas para que se vengan contigo. Adopta perritos, gatos, pingüinos y búhos entrando en la Tienda de mascotas de la Plaza de tiendas y tocando su catálogo; allí también está el de accesorios.";
  wrap.appendChild(pNote);
  var ownedPetIds = Object.keys(petsState.owned);
  if (!ownedPetIds.length) {
    var pEmpty = document.createElement("p");
    pEmpty.className = "slot-note";
    pEmpty.textContent = "Todavía no tienes mascota. ¿Perrito, gato, pingüino o búho? 🐶🐱🐧🦉";
    wrap.appendChild(pEmpty);
  } else {
    var pGrid = document.createElement("div");
    pGrid.className = "profile-grid";
    ownedPetIds.forEach(function (id) {
      var def = petDef(id);
      var active = petsState.active === id;
      var card = document.createElement("div");
      card.className = "shop-item" + (active ? " equipped" : "");
      var label = active ? "Contigo ✓ · Dejar de seguirme" : "Que me siga";
      card.innerHTML =
        '<div class="thumb pet-thumb" aria-hidden="true">' + petSVG(id, 2, petsState.owned[id].acc) + "</div>" +
        '<div class="iname"></div>' +
        '<span class="item-tag">' + (petEmoji(def) + " " + petKindLabel(def)) + "</span>" +
        '<button type="button" class="buy-btn ' + (active ? "equipped" : "owned") +
        '" style="margin-top:8px"></button>';
      card.querySelector(".iname").textContent = petsState.owned[id].name;
      var btn = card.querySelector(".buy-btn");
      btn.textContent = label;
      btn.setAttribute("aria-label", label + ": " + petsState.owned[id].name);
      btn.addEventListener("click", function () {
        if (active) {
          equipPet(null);
          renderProfile(false);
          profileMessage(petsState.owned[id].name + " se queda descansando en tu nido. 🏠");
        } else {
          equipPet(id);
          renderProfile(false);
          profileMessage("¡" + petsState.owned[id].name + " viene contigo! 💛");
          profileCelebrate();
          sfx(petSound(def));
        }
      });
      pGrid.appendChild(card);
    });
    wrap.appendChild(pGrid);
  }
  }
}
function openProfile() {
  profileTab = null;
  renderProfile(true);
  $("#profileMsg").className = "";
  $("#profile").classList.add("show");
  resetModalScroll("#profile");
  $("#closeProfile").focus();
}
function closeProfile() {
  $("#profile").classList.remove("show");
  $("#menuBtn").focus();
}
$("#closeProfile").addEventListener("click", closeProfile);
$("#profile").addEventListener("click", function (e) { if (e.target === this) closeProfile(); });
/* Sin cambiar el nombre en la partida: se fija al crear tu
   pollito en la entrada y en «Mi pollito» solo se muestra. */


/* ---------- Tienda de mascotas 🐾 ----------
   Adoptar cuesta maíces una sola vez y la mascota es tuya para
   siempre. Solo UNA te sigue: adoptar o elegir otra sustituye a
   la que te acompaña, que se queda descansando en casa. */
function petShopMessage(text, warn) {
  var m = $("#petShopMsg");
  m.textContent = text;
  m.className = "panel-msg show" + (warn ? " warn" : "");
}
function cleanPetName(raw, def) {
  return cleanDisplayName(raw, def.defName, 12);
}
function equipPet(id) {
  petsState.active = id && petsState.owned[id] ? id : null;
  savePets();
  me.pet = activePet();
  netSendPresence();
  if (typeof updatePetCareHint === "function") updatePetCareHint();
}
/* Tras adoptar o cambiar de mascota, la confirmación está
   arriba del panel: sube el desplazamiento interno para verla */
function scrollPetShopTop() {
  /* El aviso es pegajoso arriba de la revista: ya se ve sin saltar */
}
function renderPetShop() {
  $("#petMaiz").textContent = maizTotal;
  $("#petCoverArt").innerHTML =
    '<span class="mag-sticker">¡Adóptame!</span>' +
    '<div class="mag-chick">' + chickSVG(me.color, me.accs, false, 2) + "</div>" +
    (me.pet
      ? '<div class="mag-pet">' + petSVG(me.pet.id, 2, me.pet.acc) + "</div>"
      : '<div class="mag-pet">' + petSVG("pingu", 2) + "</div>" +
        '<div class="mag-pet">' + petSVG("buho", 2) + "</div>");
  var top = $("#petShopTop");
  top.innerHTML = "";
  if (me.pet) {
    var def = petDef(me.pet.id);
    var row = document.createElement("div");
    row.className = "panel-msg show pet-current";
    var txt = document.createElement("span");
    txt.textContent = (petEmoji(def) + " ") + me.pet.name +
      " te sigue a todas partes 💛";
    var noneBtn = document.createElement("button");
    noneBtn.type = "button";
    noneBtn.className = "wardrobe-btn";
    noneBtn.textContent = "Quedarme sin mascota";
    noneBtn.setAttribute("aria-label", "Quedarme sin mascota por ahora");
    noneBtn.addEventListener("click", function () {
      var name = me.pet.name;
      equipPet(null);
      renderPetShop();
      petShopMessage(name + " se queda descansando en tu nido. Puedes llamarle cuando quieras. 🏠");
      scrollPetShopTop();
      sfx("pop");
    });
    row.appendChild(noneBtn);
    top.appendChild(row);
  }
  var grid = $("#petGrid");
  grid.innerHTML = "";
  PET_DEFS.forEach(function (def) {
    var owned = !!petsState.owned[def.id];
    var active = petsState.active === def.id;
    var afford = maizTotal >= def.price;
    var card = document.createElement("div");
    card.className = "shop-item" + (active ? " equipped" : "") +
      (def.career ? " is-career" : "");
    var label, labelHTML = null, cls;
    if (active) { label = "Contigo ✓ · Guardar nombre"; cls = "buy-btn equipped"; }
    else if (owned) { label = "Que me siga"; cls = "buy-btn owned"; }
    else if (def.career) { label = "⭐ Nivel 50 en Mi carrera"; cls = "buy-btn cant"; }
    else if (afford) { label = "Adoptar · " + def.price + " maíces"; labelHTML = "Adoptar · " + maizAmountHTML(def.price); cls = "buy-btn"; }
    else { label = "Te faltan " + (def.price - maizTotal) + " maíces"; labelHTML = "Te faltan " + maizAmountHTML(def.price - maizTotal); cls = "buy-btn cant"; }
    card.innerHTML =
      '<div class="thumb pet-thumb" aria-hidden="true">' + petSVG(def.id, 2, owned ? petsState.owned[def.id].acc : "") + "</div>" +
      '<div class="iname"></div><div class="iblurb"></div>' +
      '<div class="iprice">' + (owned ? "Adoptado ✓" : def.career ? "⭐ Niveles · Nv. 50" : maizAmountHTML(def.price)) + "</div>" +
      '<div class="pet-name-wrap"><label class="pet-name-label" for="pet-name-' + def.id + '">Su nombre</label>' +
      '<div class="pet-name-row"><input class="pet-name-input" id="pet-name-' + def.id +
      '" type="text" maxlength="12" autocomplete="off" enterkeyhint="done"></div></div>' +
      '<button type="button" class="' + cls + '"></button>';
    card.querySelector(".iname").textContent =
      (petEmoji(def) + " ") + def.label;
    card.querySelector(".iblurb").textContent = def.blurb;
    var input = card.querySelector(".pet-name-input");
    input.value = owned ? petsState.owned[def.id].name : def.defName;
    input.setAttribute("aria-label", "Nombre para " + def.label);
    var btn = card.querySelector(".buy-btn");
    btn.innerHTML = labelHTML || label;
    btn.setAttribute("aria-label", label + ": " + def.label);
    btn.addEventListener("click", function () { adoptOrEquipPet(def, card, input); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") btn.click();
    });
    /* Al abrir el teclado en el móvil, deja el campo a la vista */
    input.addEventListener("focus", function () {
      setTimeout(function () {
        input.scrollIntoView({ block: "center", behavior: animationsOn ? "smooth" : "auto" });
      }, 320);
    });
    grid.appendChild(card);
  });
  buildMagazine("pet", "petGrid", "petCover", "🐾", "¡Más amigos en la siguiente página!");
}
function adoptOrEquipPet(def, card, input) {
  if (def.career && !petsState.owned[def.id]) {
    petShopMessage("🦄 El unicornio solo se gana al llegar al nivel 50 en Mi carrera, en tu perfil de pollito.", true);
    sfx("popSoft");
    return;
  }
  var name = cleanPetName(input.value, def);
  if (petsState.owned[def.id]) {
    var wasActive = petsState.active === def.id;
    petsState.owned[def.id].name = name;
    equipPet(def.id);
    renderPetShop();
    petShopMessage(wasActive
      ? "¡" + name + " se queda contigo! 💛"
      : "¡" + name + " viene contigo! La mascota anterior descansa en casa. " +
        petEmoji(def));
    scrollPetShopTop();
    sfx(petSound(def));
    showBubble(me, (petEmoji(def) + " ") + name + " 💛", 2600);
    return;
  }
  if (maizTotal < def.price) {
    var falta = def.price - maizTotal;
    petShopMessage("Te faltan " + maizAmount(falta) +
      " para adoptar a " + name + ". Gana maíces pescando 🎣 o en la carrera 🏁 y vuelve pronto.", true);
    if (card && animationsOn) {
      card.classList.remove("denied");
      void card.offsetWidth;
      card.classList.add("denied");
    }
    scrollPetShopTop();
    return;
  }
  /* Adopción: se descuenta una sola vez y te sigue al momento */
  maizTotal -= def.price;
  petsState.owned[def.id] = { name: name, acc: "",
    care: defaultPetCare() };
  saveMaiz();
  updateCounters();
  equipPet(def.id);
  renderPetShop();
  petShopMessage("🎉 ¡Has adoptado a " + name + "! Te sigue a todas partes. " +
    "Solo una mascota te acompaña a la vez.");
  scrollPetShopTop();
  sfx("buy");
  setTimeout(function () { sfx(petSound(def)); }, 350);
  showBubble(me, "🎉 ¡" + name + " es de la familia!", 3400);
  stampEvent("pet", { kind: def.kind });
}
function openPetShop() {
  magState.pet = 0;
  renderPetShop();
  $("#petShopMsg").className = "panel-msg";
  $("#petShop").classList.add("show");
  resetModalScroll("#petShop");
  $("#closePetShop").focus();
}
function closePetShop() {
  $("#petShop").classList.remove("show");
  $("#menuBtn").focus();
}
$("#closePetShop").addEventListener("click", closePetShop);
$("#petShop").addEventListener("click", function (e) { if (e.target === this) closePetShop(); });
/* ---------- Catálogo de accesorios para mascotas 🐾 ----------
   Vive dentro de la Tienda de mascotas: eliges a qué mascota
   se lo pones (una sola pieza por mascota; poner otra guarda
   la anterior) y lo comprado es tuyo para siempre. */
var petAccTargetId = null;
function petAccShopMessage(text, warn) {
  var m = $("#petAccMsg");
  m.textContent = text;
  m.className = "panel-msg show" + (warn ? " warn" : "");
}
function renderPetAccShop() {
  $("#petAccMaiz").textContent = maizTotal;
  var ownedIds = Object.keys(petsState.owned);
  if (!petAccTargetId || !petsState.owned[petAccTargetId])
    petAccTargetId = petsState.active && petsState.owned[petsState.active]
      ? petsState.active : (ownedIds[0] || null);
  var picker = $("#petAccPicker");
  picker.innerHTML = "";
  if (!ownedIds.length) {
    var note = document.createElement("span");
    note.className = "pet-acc-intro";
    note.textContent = "Todavía no tienes mascota: adopta una en el catálogo de mascotas de esta misma sala y vuelve a por su accesorio 🐾";
    picker.appendChild(note);
  } else {
    ownedIds.forEach(function (id) {
      var def = petDef(id);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pet-acc-pick" + (id === petAccTargetId ? " sel" : "");
      b.textContent = petEmoji(def) + " " + petsState.owned[id].name +
        (id === petsState.active ? " · contigo" : " · en casa");
      b.setAttribute("aria-pressed", String(id === petAccTargetId));
      b.addEventListener("click", function () {
        petAccTargetId = id;
        renderPetAccShop();
        sfx("click");
      });
      picker.appendChild(b);
    });
  }
  var targetId = petAccTargetId;
  var target = targetId ? petsState.owned[targetId] : null;
  var previewId = targetId || "toby";
  var grid = $("#petAccGrid");
  grid.innerHTML = "";
  function accCard(def) {
    var owned = def ? petsState.accOwned.indexOf(def.id) >= 0 : true;
    var equipped = target
      ? (def ? target.acc === def.id : !target.acc)
      : false;
    var afford = def ? maizTotal >= def.price : true;
    var card = document.createElement("div");
    card.className = "shop-item" + (equipped ? " equipped" : "");
    var label, labelHTML = null, cls;
    if (!target) { label = "Adopta una mascota primero"; cls = "buy-btn cant"; }
    else if (equipped && def) { label = "Puesto ✓ · Quitárselo"; cls = "buy-btn equipped"; }
    else if (equipped) { label = "Sin accesorio ✓"; cls = "buy-btn equipped"; }
    else if (!def) { label = "Quitárselo"; cls = "buy-btn owned"; }
    else if (owned) { label = "Ponérselo a " + target.name; cls = "buy-btn owned"; }
    else if (afford) {
      label = "Comprar y ponérselo · " + def.price + " maíces";
      labelHTML = "Comprar y ponérselo · " + maizAmountHTML(def.price);
      cls = "buy-btn";
    } else {
      label = "Te faltan " + (def.price - maizTotal) + " maíces";
      labelHTML = "Te faltan " + maizAmountHTML(def.price - maizTotal);
      cls = "buy-btn cant";
    }
    card.innerHTML =
      '<div class="thumb pet-thumb" aria-hidden="true">' +
        petAccThumbSVG(def ? def.id : "", (petDef(previewId) || PET_DEFS[0]).kind) + "</div>" +
      '<div class="iname"></div><div class="iblurb"></div>' +
      '<div class="iprice">' +
        (!def ? "Gratis" : owned ? "Tuyo ✓" : maizAmountHTML(def.price)) +
      '</div><button type="button" class="' + cls + '"></button>';
    card.querySelector(".iname").textContent = def
      ? def.emoji + " " + def.name : "🐾 Sin accesorio";
    card.querySelector(".iblurb").textContent = def
      ? def.blurb : "Tal cual es, sin nada puesto";
    var btn = card.querySelector(".buy-btn");
    btn.innerHTML = labelHTML || label;
    btn.setAttribute("aria-label", label +
      (def ? ": " + def.name : "") +
      (target ? " para " + target.name : ""));
    if (!target || (equipped && !def)) btn.disabled = true;
    btn.addEventListener("click", function () {
      buyOrEquipPetAcc(def, card);
    });
    grid.appendChild(card);
  }
  accCard(null);
  PET_ACC_DEFS.forEach(accCard);
}
function buyOrEquipPetAcc(def, card) {
  var targetId = petAccTargetId;
  var target = targetId ? petsState.owned[targetId] : null;
  if (!target) {
    petAccShopMessage("Adopta primero una mascota en el catálogo de al lado 🐾", true);
    return;
  }
  if (!def || target.acc === (def && def.id)) {
    target.acc = "";
    savePets();
    me.pet = activePet();
    netSendPresence();
    renderPetAccShop();
    petAccShopMessage(target.name + " se queda sin accesorio, tal cual es 💛");
    sfx("pop");
    return;
  }
  var owned = petsState.accOwned.indexOf(def.id) >= 0;
  if (!owned) {
    if (maizTotal < def.price) {
      petAccShopMessage("Te faltan " + maizAmount(def.price - maizTotal) +
        " para " + def.name.toLowerCase() + ". Gana maíces jugando y vuelve pronto.", true);
      if (card && animationsOn) {
        card.classList.remove("denied");
        void card.offsetWidth;
        card.classList.add("denied");
      }
      return;
    }
    maizTotal -= def.price;
    petsState.accOwned.push(def.id);
    saveMaiz();
    updateCounters();
  }
  target.acc = def.id;
  savePets();
  me.pet = activePet();
  netSendPresence();
  renderPetAccShop();
  petAccShopMessage((owned ? "¡" : "🎉 ¡Comprado! ") + target.name +
    " lleva ahora " + def.name.toLowerCase() + " " + def.emoji +
    " Solo un accesorio por mascota: el anterior queda guardado.");
  sfx(owned ? "pop" : "buy");
  showBubble(me, def.emoji + " ¡" + target.name + " está guapísimo!", 3000);
}
function openPetAccShop() {
  petAccTargetId = petsState.active && petsState.owned[petsState.active]
    ? petsState.active : petAccTargetId;
  renderPetAccShop();
  $("#petAccMsg").className = "panel-msg";
  $("#petAccShop").classList.add("show");
  resetModalScroll("#petAccShop");
  $("#closePetAccShop").focus();
}
function closePetAccShop() {
  $("#petAccShop").classList.remove("show");
  $("#menuBtn").focus();
}
$("#closePetAccShop").addEventListener("click", closePetAccShop);
$("#petAccShop").addEventListener("click", function (e) {
  if (e.target === this) closePetAccShop();
});


/* ---------- Catálogo y modo decorar del nido 🛋️ ---------- */
function nestShopMessage(text, warn) {
  var m = $("#nestShopMsg");
  m.textContent = text;
  m.className = "panel-msg show" + (warn ? " warn" : "");
}
function nestInventoryMessage(text, warn) {
  var m = $("#nestInventoryMsg");
  m.textContent = text;
  m.className = "panel-msg show" + (warn ? " warn" : "");
}
function nestPlacedIndex(id) {
  for (var i = 0; i < nestState.placed.length; i++)
    if (nestState.placed[i].id === id) return i;
  return -1;
}
function refreshNestRoom() {
  if (me.zone === "nido" && !nestHostId && roomGeom) layoutRoom("nido");
  netSendPresence();
}
function renderNestShop() {
  $("#nestMaiz").textContent = maizTotal;
  var season0 = currentSeason();
  $("#nestMagMonth").textContent = "📅 " + season0.monthName + " · " + season0.emoji + " " + season0.theme;
  $("#nestCoverArt").innerHTML =
    '<span class="mag-sticker">¡A decorar!</span>' +
    '<div class="mag-furn small">' + furnPoster() + "</div>" +
    '<div class="mag-furn">' + furnSofa() + "</div>" +
    '<div class="mag-furn small">' + furnLampTable() + "</div>";
  /* Con un estilo de lujo puesto, la pared y el suelo ya tienen
     sus colores especiales: los colores gratis no se pueden
     escoger hasta volver al Nido clásico, y los que tenías
     quedan guardados tal cual. */
  var luxuryStyle = nestState.style !== "clasico" ? nestStyle(nestState.style) : null;
  var paintNote = $("#nestPaintNote");
  if (paintNote) {
    paintNote.hidden = !luxuryStyle;
    if (luxuryStyle) paintNote.textContent =
      "🔒 Solo el Nido clásico cambia el color de pared y suelo. Con el " +
      luxuryStyle.name + " (" + nestTierLabel(luxuryStyle) + ") puesto, sus colores " +
      "mandan y los tuyos quedan guardados para cuando vuelvas al clásico.";
  }
  var walls = $("#wallSwatches");
  walls.innerHTML = "";
  NEST_WALLS.forEach(function (w) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "paint-swatch" + (nestState.wall === w.id ? " sel" : "");
    b.style.background = w.wall;
    b.disabled = !!luxuryStyle;
    b.title = luxuryStyle
      ? "Pared " + w.name.toLowerCase() + ": desactivada con el " + luxuryStyle.name +
        " puesto; vuelve al Nido clásico para cambiarla"
      : "Pared " + w.name.toLowerCase();
    b.setAttribute("aria-label", luxuryStyle
      ? "Pared " + w.name.toLowerCase() + ", desactivada: con el " + luxuryStyle.name +
        " puesto no se escogen los colores gratis; vuelve al Nido clásico para cambiarla"
      : "Pintar la pared de color " + w.name.toLowerCase());
    b.addEventListener("click", function () {
      if (nestState.style !== "clasico") return;
      nestState.wall = w.id;
      saveNest();
      refreshNestRoom();
      renderNestShop();
      nestShopMessage("🎨 Pared " + w.name.toLowerCase() + ". ¡Qué bonita queda!");
      sfx("sparkle");
    });
    walls.appendChild(b);
  });
  var floors = $("#floorSwatches");
  floors.innerHTML = "";
  NEST_FLOORS.forEach(function (f) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "paint-swatch" + (nestState.floor === f.id ? " sel" : "");
    b.style.background = f.floor;
    b.disabled = !!luxuryStyle;
    b.title = luxuryStyle
      ? f.name + ": desactivado con el " + luxuryStyle.name +
        " puesto; vuelve al Nido clásico para cambiarlo"
      : f.name;
    b.setAttribute("aria-label", luxuryStyle
      ? "Suelo de " + f.name.toLowerCase() + ", desactivado: con el " + luxuryStyle.name +
        " puesto no se escogen los colores gratis; vuelve al Nido clásico para cambiarlo"
      : "Suelo de " + f.name.toLowerCase());
    b.addEventListener("click", function () {
      if (nestState.style !== "clasico") return;
      nestState.floor = f.id;
      saveNest();
      refreshNestRoom();
      renderNestShop();
      nestShopMessage("🪵 Suelo de " + f.name.toLowerCase() + " puesto.");
      sfx("sparkle");
    });
    floors.appendChild(b);
  });
  var grid = $("#nestGrid");
  grid.innerHTML = "";
  var season = currentSeason();
  function nestHead(html, section) {
    var head = document.createElement("div");
    head.className = "shop-section" + (section ? " section-" + section : "");
    if (section) head.dataset.nestSection = section;
    head.innerHTML = html;
    grid.appendChild(head);
  }
  function nestFiller(emo, text, small) {
    var f = document.createElement("div");
    f.className = "mag-filler";
    f.innerHTML = '<span class="mag-filler-emo" aria-hidden="true">' + emo + "</span>" +
      text + "<small>" + small + "</small>";
    grid.appendChild(f);
  }
  /* Tarjeta de mueble: en el catálogo solo se compra; en el
     inventario se coloca o se guarda lo que ya es tuyo. */
  function nestCard(item, mode, targetGrid) {
    var owned = nestState.owned.indexOf(item.id) >= 0;
    var placed = nestPlacedIndex(item.id) >= 0;
    var afford = maizTotal >= item.price;
    var card = document.createElement("div");
    card.className = "shop-item" + (placed ? " equipped" : "") +
      (item.seasonal !== undefined ? " is-season" : " is-permanent");
    var label, labelHTML = null, cls, disabled = false;
    if (mode === "inventory") {
      if (placed) { label = "Colocado ✓ · Guardar"; cls = "buy-btn equipped"; }
      else { label = "Colocar en mi nido"; cls = "buy-btn owned"; }
    } else if (item.seasonal !== undefined && item.seasonal !== season.month && !owned) {
      label = "📅 Solo en " + MONTH_NAMES[item.seasonal] + " · ahora no se vende";
      cls = "buy-btn cant"; disabled = true;
    } else if (afford) {
      label = "Comprar · " + item.price + " maíces";
      labelHTML = "Comprar · " + maizAmountHTML(item.price); cls = "buy-btn";
    } else {
      label = "Te faltan " + (item.price - maizTotal) + " maíces";
      labelHTML = "Te faltan " + maizAmountHTML(item.price - maizTotal); cls = "buy-btn cant";
    }
    card.innerHTML =
      '<div class="thumb nest-thumb" aria-hidden="true">' +
        (item.tint ? '<span class="tint-wrap" style="filter:' + item.tint + '">' + volumeSVG(item.svg(), 0.85) + "</span>"
          : volumeSVG(item.svg(), 0.85)) + "</div>" +
      '<div class="iname"></div><div class="iblurb"></div>' +
      '<div class="iprice">' + (mode === "inventory" ? "Tuyo ✓" : maizAmountHTML(item.price)) + "</div>" +
      (item.seasonal !== undefined
        ? '<span class="season-tag">📅 Temporada · solo en ' + MONTH_NAMES[item.seasonal] + "</span>"
        : '<span class="perm-tag">♾️ De siempre</span>') +
      '<button type="button" class="' + cls + '"></button>';
    card.querySelector(".iname").textContent = item.name;
    card.querySelector(".iblurb").textContent = item.blurb;
    var btn = card.querySelector(".buy-btn");
    btn.innerHTML = labelHTML || label;
    btn.disabled = disabled;
    btn.setAttribute("aria-label", label + ": " + item.name);
    if (!disabled)
      btn.addEventListener("click", function () { nestItemAction(item, card, mode); });
    (targetGrid || grid).appendChild(card);
  }
  renderNestShop._card = nestCard;
  /* 1) Catálogo: solo muebles que aún no tienes, para comprar */
  var buySeason = NEST_ITEMS_ALL.filter(function (i) {
    return i.seasonal === season.month && nestState.owned.indexOf(i.id) < 0;
  });
  var buyRegular = NEST_ITEMS.filter(function (i) {
    return nestState.owned.indexOf(i.id) < 0;
  });
  if (buySeason.length) {
    nestHead("📅 Temporada · " + season.monthName.charAt(0).toUpperCase() + season.monthName.slice(1) +
      " " + season.emoji + " " + season.theme +
      "<small>Solo se vende este mes · al comprarlo va a tu 📦 inventario</small>", "season");
    buySeason.forEach(function (item) { nestCard(item, "buy"); });
  }
  if (buyRegular.length) {
    nestHead("🛋️ De siempre · ♾️ todo el año<small>Los muebles clásicos del nido, siempre a la venta.</small>", "regular");
    buyRegular.forEach(function (item) { nestCard(item, "buy"); });
  }
  if (!buySeason.length && !buyRegular.length) {
    nestHead("🛋️ Catálogo<small>Ya tienes todos los muebles de ahora.</small>", "regular");
    nestFiller("🎉", "¡Colección completa!",
      "Coloca y guarda tus muebles desde tu 📦 Inventario, con su botón al decorar.");
  }
  /* 2) Página solo para los estilos del nido */
  nestHead("🏠 Estilos del nido<small>CLÁSICO gratis y único que cambia colores · ESPECIALES de texturas · DE LUJO con segunda planta, escaleras y relieve. Se compran una vez.</small>", "styles");
  NEST_STYLES.forEach(function (st) {
    var current = nestState.style === st.id;
    var ownedStyle = nestStyleOwned(st);
    var affordStyle = maizTotal >= st.price;
    var card = document.createElement("div");
    card.className = "shop-item nest-style-card" + (current ? " equipped" : "") +
      (st.career ? " is-career" : "");
    var label, labelHTML = null, cls;
    if (current) { label = "Puesto ✓"; cls = "buy-btn equipped"; }
    else if (ownedStyle) { label = "Poner este estilo"; cls = "buy-btn owned"; }
    else if (st.career) {
      label = "⭐ Nivel " + st.careerLevel + " en Mi carrera"; cls = "buy-btn cant";
    }
    else if (affordStyle) {
      label = "Comprar · " + st.price + " maíces";
      labelHTML = "Comprar · " + maizAmountHTML(st.price); cls = "buy-btn";
    } else {
      label = "Te faltan " + (st.price - maizTotal) + " maíces";
      labelHTML = "Te faltan " + maizAmountHTML(st.price - maizTotal); cls = "buy-btn cant";
    }
    card.innerHTML =
      '<div class="thumb nest-style-thumb" aria-hidden="true"></div>' +
      '<div class="iname"></div><div class="iblurb"></div>' +
      '<div class="iprice">' + (ownedStyle ? "Tuyo ✓" : st.career ? "⭐ Niveles · Nv. " + st.careerLevel : st.price === 0 ? "Gratis" : maizAmountHTML(st.price)) + "</div>" +
      '<span class="nest-tier-tag ' + st.tier + '">' + nestTierLabel(st) + "</span>" +
      '<button type="button" class="' + cls + '"></button>';
    var thumb = card.querySelector(".nest-style-thumb");
    thumb.style.background = st.preview;
    thumb.textContent = st.emoji;
    card.querySelector(".iname").textContent = st.name;
    card.querySelector(".iblurb").textContent = st.blurb;
    var sbtn = card.querySelector(".buy-btn");
    sbtn.innerHTML = labelHTML || label;
    sbtn.setAttribute("aria-label", label + ": " + st.name);
    sbtn.addEventListener("click", function () { nestStyleAction(st, card); });
    grid.appendChild(card);
  });
  buildMagazine("nest", "nestGrid", "nestCover", "🛋️", "Tu nido, a tu manera");
}
function nestStyleAction(st, card) {
  if (nestState.style === st.id) {
    nestShopMessage(st.emoji + " " + st.name + " ya es el estilo de tu nido.");
    return;
  }
  var ownedStyle = nestStyleOwned(st);
  if (!ownedStyle) {
    if (st.career) {
      nestShopMessage("⭐ El " + st.name + " se gana en el nivel " +
        st.careerLevel + " de Mi carrera, en tu perfil de pollito.", true);
      return;
    }
    if (maizTotal < st.price) {
      nestShopMessage("Te faltan " + maizAmount(st.price - maizTotal) +
        " para el " + st.name + ". Es un capricho de lujo: gana maíces jugando 🎣🏁🌽.", true);
      if (card && animationsOn) {
        card.classList.remove("denied");
        void card.offsetWidth;
        card.classList.add("denied");
      }
      return;
    }
    maizTotal -= st.price;
    nestState.stylesOwned.push(st.id);
    saveMaiz();
    updateCounters();
    nestState.style = st.id;
    saveNest();
    refreshNestRoom();
    renderNestShop();
    nestShopMessage("🎉 ¡" + st.name + " es tuyo para siempre y ya está puesto! " +
      "Su pared y su suelo tienen colores especiales: los colores gratis quedan " +
      "desactivados y guardados para tu Nido clásico.");
    sfx("buy");
    stampEvent("nest");
    return;
  }
  nestState.style = st.id;
  saveNest();
  refreshNestRoom();
  renderNestShop();
  nestShopMessage(st.id === "clasico"
    ? "🏠 Nido clásico puesto, con tus colores de siempre. Ya puedes escoger " +
      "otra vez los colores gratis de pared y suelo en la portada."
    : st.emoji + " " + st.name + " puesto. ¡Qué bonito queda tu nido! Sus colores " +
      "especiales mandan: los gratis quedan desactivados y guardados para el Nido clásico.");
  sfx("sparkle");
}
function nestItemAction(item, card, mode) {
  if (mode === "inventory") {
    var placedIdx = nestPlacedIndex(item.id);
    if (placedIdx >= 0) {
      nestState.placed.splice(placedIdx, 1);
      if (decorateSel === placedIdx) decorateSel = -1;
      saveNest();
      refreshNestRoom();
      renderNestInventory();
      updateDecorateBar();
      nestInventoryMessage("📦 " + item.name + " guardado en tu inventario. Puedes volver a colocarlo cuando quieras.");
      sfx("pop");
      return;
    }
    nestState.placed.push({ id: item.id, u: item.u, v: item.v });
    saveNest();
    refreshNestRoom();
    renderNestInventory();
    nestInventoryMessage(item.wall
      ? item.name + " colgado en la pared. Cierra el inventario y arrástralo por la pared donde quieras."
      : item.name + " colocado. Cierra el inventario y arrástralo donde quieras.");
    sfx("sparkle");
    stampEvent("nest");
    return;
  }
  /* Catálogo: solo comprar. Lo comprado queda en tu inventario. */
  if (nestState.owned.indexOf(item.id) >= 0) {
    nestShopMessage("📦 " + item.name + " ya es tuyo: colócalo desde tu 📦 Inventario, con su botón al decorar.");
    return;
  }
  if (item.seasonal !== undefined && item.seasonal !== currentSeason().month) {
    nestShopMessage("📅 " + item.name + " era del catálogo de " + MONTH_NAMES[item.seasonal] +
      " y ya no se vende. Mira lo de este mes.", true);
    return;
  }
  if (maizTotal < item.price) {
    var falta = item.price - maizTotal;
    nestShopMessage("Te faltan " + maizAmount(falta) +
      " para " + item.name + ". Gana maíces pescando 🎣 o en la carrera 🏁.", true);
    if (card && animationsOn) {
      card.classList.remove("denied");
      void card.offsetWidth;
      card.classList.add("denied");
    }
    return;
  }
  maizTotal -= item.price;
  nestState.owned.push(item.id);
  saveMaiz();
  updateCounters();
  saveNest();
  renderNestShop();
  nestShopMessage("🎉 ¡" + item.name + " es tuyo! Queda guardado en tu 📦 Inventario: cierra el catálogo y ábrelo con su botón al decorar para colocarlo.");
  sfx("buy");
  stampEvent("nest");
  if (item.seasonal !== undefined) stampEvent("seasonal");
}
function openNestShop() {
  magState.nest = 0;
  renderNestShop();
  $("#nestShopMsg").className = "panel-msg";
  $("#nestShop").classList.add("show");
  resetModalScroll("#nestShop");
  $("#closeNestShop").focus();
}
function closeNestShop() {
  $("#nestShop").classList.remove("show");
  if (decorateMode) $("#decorateDoneBtn").focus();
  else $("#menuBtn").focus();
}
$("#closeNestShop").addEventListener("click", closeNestShop);
$("#nestShop").addEventListener("click", function (e) { if (e.target === this) closeNestShop(); });

/* 📦 Inventario del nido: sección aparte del catálogo. Aquí se
   colocan y se guardan los muebles que ya son tuyos; el catálogo
   queda solo para comprar. */
function renderNestInventory() {
  var grid = $("#nestInventoryGrid");
  if (!grid) return;
  grid.innerHTML = "";
  var ownedItems = NEST_ITEMS_ALL.filter(function (i) {
    return nestState.owned.indexOf(i.id) >= 0;
  });
  if (!ownedItems.length) {
    var empty = document.createElement("div");
    empty.className = "mag-filler";
    empty.innerHTML = '<span class="mag-filler-emo" aria-hidden="true">📦</span>' +
      "Aún no tienes muebles" +
      "<small>Compra el primero en el 🛋️ Catálogo al decorar y aparecerá aquí, listo para colocar.</small>";
    grid.appendChild(empty);
    return;
  }
  if (!renderNestShop._card) renderNestShop();
  ownedItems.forEach(function (item) {
    renderNestShop._card(item, "inventory", grid);
  });
}
function openNestInventory() {
  renderNestInventory();
  $("#nestInventoryMsg").className = "panel-msg";
  $("#nestInventory").classList.add("show");
  resetModalScroll("#nestInventory");
  $("#closeNestInventory").focus();
}
function closeNestInventory() {
  $("#nestInventory").classList.remove("show");
  if (decorateMode) $("#decorateInventoryBtn").focus();
  else $("#menuBtn").focus();
}
$("#closeNestInventory").addEventListener("click", closeNestInventory);
$("#nestInventory").addEventListener("click", function (e) { if (e.target === this) closeNestInventory(); });

/* Modo decorar: tocar un mueble lo elige, arrastrarlo lo mueve y
   tocar el suelo con uno elegido lo coloca ahí. Funciona igual
   con dedo y ratón, y solo en tu propio nido. */
function setDecorateMode(on) {
  decorateMode = !!on && me.zone === "nido" && !nestHostId;
  document.body.classList.toggle("decorating", decorateMode);
  $("#decorateBar").classList.toggle("show", decorateMode);
  $("#signLeft").style.visibility = decorateMode ? "hidden" : "";
  $("#signRight").style.visibility = decorateMode ? "hidden" : "";
  $("#decorateBtn").style.display =
    me.zone === "nido" && !nestHostId && !decorateMode ? "" : "none";
  $("#gardenBtn").style.display =
    me.zone === "nido" && !decorateMode ? "" : "none";
  $("#memoriesBtn").style.display =
    me.zone === "nido" && !nestHostId && !decorateMode ? "" : "none";
  if (me.zone === "nido" && roomGeom) positionLuxuryButtons();
  if (!decorateMode) decorateSel = -1;
  updateDecorateBar();
  updateNestPostBtn();
  if (me.zone === "nido" && roomGeom) buildFurniture("nido");
}
function updateDecorateBar() {
  var hint = $("#decorateHint");
  if (!hint) return;
  var pl = decorateSel >= 0 ? nestState.placed[decorateSel] : null;
  hint.textContent = pl
    ? (nestItem(pl.id).wall
      ? "🖼️ " + nestItem(pl.id).name + ": arrástralo por la pared o toca la pared para colgarlo ahí"
      : nestItem(pl.id).back
        ? "🛋️ " + nestItem(pl.id).name + ": arrástralo por el suelo; puede ir pegado a la pared del fondo"
        : "🛋️ " + nestItem(pl.id).name + ": arrástralo por el suelo o toca el suelo para ponerlo ahí")
    : "Toca un mueble para moverlo, o abre el catálogo o tu inventario";
  $("#decorateStoreBtn").disabled = !pl;
}
function selectNestItem(idx) {
  decorateSel = idx;
  buildFurniture("nido");
  updateDecorateBar();
}
function moveSelectedNestItem(u, v) {
  var pl = nestState.placed[decorateSel];
  if (!pl) return;
  var pos = clampNestPos(nestItem(pl.id), u, v);
  pl.u = pos.u; pl.v = pos.v;
  saveNest();
  buildFurniture("nido");
  netSendPresence();
  stampEvent("nest");
  sfx("pop");
}
var nestDrag = null;
function nestUVFromEvent(e, item) {
  var rect = stageEl.getBoundingClientRect();
  var px = e.clientX - rect.left, py = e.clientY - rect.top;
  if (item && item.wall)
    return { u: ((px / roomGeom.w) - 0.15) / 0.7,
      v: ((py / roomGeom.floorTop) - 0.16) / 0.68 };
  var dest = roomInverse(px, py);
  /* En un palacio el suelo de arriba se ve más alto: se
     corrige la altura para colocar el mueble donde tocas */
  if (nestLuxuryId()) {
    for (var k = 0; k < 2; k++)
      dest = roomInverse(px, py +
        nestElevPx(nestElevationUV(dest.u, dest.v), dest.v));
  }
  return { u: dest.u, v: dest.v };
}
window.addEventListener("pointermove", function (e) {
  if (!nestDrag || !decorateMode) return;
  var pl = nestState.placed[nestDrag.idx];
  if (!pl) return;
  var item = nestItem(pl.id);
  var uv = nestUVFromEvent(e, item);
  var pos = clampNestPos(item, uv.u + (nestDrag.du || 0), uv.v + (nestDrag.dv || 0));
  pl.u = pos.u; pl.v = pos.v;
  nestDrag.moved = true;
  var el = actorsEl.querySelector('.nest-item[data-idx="' + nestDrag.idx + '"]');
  if (el && roomGeom) {
    var p = nestItemPoint(item, pl);
    if (!item.wall)
      p.x = clampFloorX(p.x, pl.v, el.getBoundingClientRect().width);
    el.style.transform = "translate(" + p.x + "px," + p.y + "px) translate(-50%," +
      (item.wall ? "-50%" : "-100%") + ")";
  }
  e.preventDefault();
}, { passive: false });
window.addEventListener("pointerup", function () {
  if (!nestDrag) return;
  var moved = nestDrag.moved;
  nestDrag = null;
  if (moved && decorateMode) {
    saveNest();
    buildFurniture("nido");
    netSendPresence();
    stampEvent("nest");
    sfx("pop");
  }
});
$("#decorateBtn").addEventListener("click", function () { setDecorateMode(true); });
$("#decorateDoneBtn").addEventListener("click", function () { setDecorateMode(false); });
$("#decorateCatalogBtn").addEventListener("click", function () { openNestShop(); });
$("#decorateInventoryBtn").addEventListener("click", openNestInventory);
$("#decorateStoreBtn").addEventListener("click", function () {
  var pl = nestState.placed[decorateSel];
  if (!pl) return;
  var item = nestItem(pl.id);
  nestState.placed.splice(decorateSel, 1);
  decorateSel = -1;
  saveNest();
  buildFurniture("nido");
  netSendPresence();
  updateDecorateBar();
  sfx("pop");
  showBubble(me, "📦 " + item.name + " guardado en tu inventario", 2200);
});


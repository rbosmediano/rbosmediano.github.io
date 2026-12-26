"use strict";
/* Pio Island · mi mascota: cuidados y trucos
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Mi mascota: cuidados y trucos 🐾 ---------- */
var PET_TRICKS = [
  { id: "spin", action: "petspin", label: "🌀 Girar", unlock: 0 },
  { id: "jump", action: "petjump", label: "⬆️ Saltar", unlock: 0 },
  { id: "paw", action: "petpaw", label: "🐾 Dar la pata", unlock: 3 },
  { id: "roll", action: "petroll", label: "🤸 Rodar", unlock: 8 }
];
var lastCareAt = {};
function petCareState(id) {
  var owned = petsState.owned[id];
  if (!owned) return null;
  owned.care = cleanPetCare(owned.care);
  var care = owned.care;
  var now = Date.now();
  var elapsedMs = now - care.updatedAt;
  if (elapsedMs >= 60000) {
    var hours = Math.min(72, elapsedMs / 3600000);
    var n = care.needs;
    if (care.sleeping) {
      n.energy = cleanPetNeed(n.energy + hours * 28, n.energy);
      n.hunger = cleanPetNeed(n.hunger - hours * 2, n.hunger);
      n.clean = cleanPetNeed(n.clean - hours * 1, n.clean);
      n.happy = cleanPetNeed(n.happy - hours * 1.5, n.happy);
      if (n.energy >= 100) care.sleeping = false;
    } else {
      n.hunger = cleanPetNeed(n.hunger - hours * 5, n.hunger);
      n.clean = cleanPetNeed(n.clean - hours * 3.5, n.clean);
      n.happy = cleanPetNeed(n.happy - hours * 4, n.happy);
      n.energy = cleanPetNeed(n.energy - hours * 4.5, n.energy);
    }
    care.updatedAt = now;
    savePets();
  }
  return care;
}
function petMood(care) {
  if (!care) return { icon: "🐾", text: "cuidados" };
  if (care.sleeping) return { icon: "💤", text: "durmiendo y recuperando energía" };
  var n = care.needs;
  var lowest = Math.min(n.hunger, n.clean, n.happy, n.energy);
  if (lowest >= 75) return { icon: "💛", text: "feliz y mimada" };
  if (n.hunger === lowest) return { icon: "🍪", text: "tiene un poquito de hambre" };
  if (n.clean === lowest) return { icon: "🫧", text: "le vendría bien una ducha" };
  if (n.energy === lowest) return { icon: "💤", text: "está cansada" };
  return { icon: "🎾", text: "quiere jugar y mimos" };
}
function petLevel(hearts) {
  if (hearts >= 45) return "Familia 💛💛💛💛";
  if (hearts >= 25) return "Inseparables 💛💛💛";
  if (hearts >= 12) return "Mejores amigos 💛💛";
  if (hearts >= 5) return "Buenos amigos 💛";
  return "Conociéndoos 🐣";
}
function updatePetCareHint() { /* sin app en el PioMóvil: nada que actualizar */ }
function petCareMessage(text, warn) {
  var m = $("#petCareMsg");
  m.textContent = text;
  m.className = "panel-msg show" + (warn ? " warn" : "");
}
function animatePetTrick(actor, trickId) {
  if (!actor || !actor.petEl) return;
  var cls = "trick-" + trickId;
  actor.petEl.classList.remove("trick-spin", "trick-jump", "trick-paw", "trick-roll");
  void actor.petEl.offsetWidth;
  actor.petEl.classList.add(cls);
  if (actor.petState) actor.petState.happyUntil = performance.now() + 1600;
  setTimeout(function () { actor.petEl.classList.remove(cls); }, 1100);
}
function petTrickLabel(trick, def) {
  if (trick.id !== "paw") return trick.label;
  return { dog: "🐾 Dar la pata", cat: "🐾 Dar la pata",
    penguin: "🐧 Dar la aleta", owl: "🦉 Dar el ala" }[def.kind] || trick.label;
}
var PET_FOODS = [
  { id: "cookie", emo: "🍪", name: "Galleta de maíz", hunger: 30, happy: 5, clean: -2 },
  { id: "corn", emo: "🌽", name: "Maíz dulce", hunger: 20, happy: 10, clean: -1 },
  { id: "cake", emo: "🍰", name: "Tarta de nieve", hunger: 40, happy: 13, clean: -8 }
];
function petNeedRow(label, icon, value, color, key) {
  var row = document.createElement("div");
  row.className = "pet-need" + (value < 40 ? " low" : "");
  if (key) row.dataset.need = key;
  var top = document.createElement("div");
  top.className = "pet-need-top";
  var name = document.createElement("span");
  name.textContent = icon + " " + label;
  var pct = document.createElement("span");
  pct.textContent = Math.round(value) + "%";
  top.appendChild(name); top.appendChild(pct);
  var bar = document.createElement("div");
  bar.className = "pet-need-bar";
  bar.setAttribute("role", "meter");
  bar.setAttribute("aria-label", label + ": " + Math.round(value) + " por ciento");
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");
  bar.setAttribute("aria-valuenow", String(Math.round(value)));
  var fill = document.createElement("i");
  fill.className = "pet-need-fill";
  fill.style.width = clamp(value, 0, 100) + "%";
  fill.style.background = color;
  bar.appendChild(fill);
  row.appendChild(top); row.appendChild(bar);
  return row;
}
function petCareFx(emojis) {
  var fx = $("#petFx");
  if (!fx || !animationsOn || reducedMotion()) return;
  emojis.forEach(function (emo, i) {
    var sp = document.createElement("span");
    sp.textContent = emo;
    sp.style.left = (12 + i * 16 + rand(-4, 4)) + "%";
    sp.style.top = rand(8, 42) + "px";
    sp.style.animationDelay = (i * 0.13) + "s";
    fx.appendChild(sp);
    setTimeout(function () { sp.remove(); }, 1900 + i * 140);
  });
}
function renderPetCare() {
  $("#petCareMaiz").textContent = maizTotal;
  var body = $("#petCareBody");
  body.innerHTML = "";
  if (!me.pet) {
    var p = document.createElement("p");
    p.className = "panel-hint";
    p.textContent = "Todavía no tienes una mascota contigo. Adopta un perrito 🐶, un gato 🐱, un pingüino 🐧 o un búho 🦉 y podrás darle de comer, ducharle, jugar, acostarle y enseñarle trucos.";
    body.appendChild(p);
    var adopt = document.createElement("button");
    adopt.type = "button";
    adopt.className = "big-btn blue";
    adopt.style.marginTop = "14px";
    adopt.textContent = "🐾 Ir a la Plaza de tiendas";
    adopt.addEventListener("click", function () {
      closePetCare();
      goToTiendas("MASCOTAS");
    });
    body.appendChild(adopt);
    return;
  }
  var def = petDef(me.pet.id);
  var care = petCareState(me.pet.id);
  var mood = petMood(care);
  var wrap = document.createElement("div");
  wrap.className = "pet-stage-wrap";
  var stage = document.createElement("div");
  stage.className = "pet-stage" + (care.sleeping ? " care-sleep" : "");
  stage.id = "petStage";
  stage.setAttribute("role", "application");
  stage.setAttribute("aria-label", care.sleeping
    ? me.pet.name + " está durmiendo"
    : "Cuida a " + me.pet.name + " con tus manos: elige esponja, comida, caricia o pelota y pásale el dedo o el ratón por encima");
  stage.innerHTML = petSVG(me.pet.id, care.sleeping ? 3 : 2, me.pet.acc) +
    '<div class="care-hand" id="careHand" aria-hidden="true"></div>' +
    '<div class="care-foam" id="careFoam" aria-hidden="true"></div>';
  var fx = document.createElement("div");
  fx.className = "pet-fx"; fx.id = "petFx";
  fx.setAttribute("aria-hidden", "true");
  if (care.sleeping) {
    ["💤", "💤", "💤"].forEach(function (emo, i) {
      var sp = document.createElement("span");
      sp.textContent = emo;
      sp.style.left = (58 + i * 13) + "%";
      sp.style.top = (4 + i * 16) + "px";
      fx.appendChild(sp);
    });
  }
  wrap.appendChild(stage); wrap.appendChild(fx);
  var name = document.createElement("div");
  name.className = "pet-name-big";
  name.textContent = (petEmoji(def) + " ") + me.pet.name;
  var hearts = document.createElement("div");
  hearts.className = "pet-hearts";
  hearts.innerHTML = "❤️ " + care.hearts + " corazones";
  var lvl = document.createElement("small");
  lvl.textContent = petLevel(care.hearts) +
    " · trucos aprendidos: " + Object.keys(care.tricks).length +
    " de " + PET_TRICKS.length;
  hearts.appendChild(lvl);
  var moodEl = document.createElement("p");
  moodEl.className = "pet-mood";
  moodEl.textContent = mood.icon + " " + me.pet.name + " está " + mood.text + ".";
  var needs = document.createElement("div");
  needs.className = "pet-needs";
  needs.appendChild(petNeedRow("Comida", "🍪", care.needs.hunger,
    "linear-gradient(90deg,#ffb347,#f28c28)", "hunger"));
  needs.appendChild(petNeedRow("Limpieza", "🫧", care.needs.clean,
    "linear-gradient(90deg,#7ed6f2,#2b84d8)", "clean"));
  needs.appendChild(petNeedRow("Felicidad", "💛", care.needs.happy,
    "linear-gradient(90deg,#ff8fab,#e6396b)", "happy"));
  needs.appendChild(petNeedRow("Energía", "⚡", care.needs.energy,
    "linear-gradient(90deg,#a8e063,#4caf2e)", "energy"));
  var hint = document.createElement("p");
  hint.className = "panel-hint";
  hint.style.textAlign = "center";
  hint.id = "careHint";
  hint.textContent = care.sleeping
    ? "Está durmiendo: su energía se recupera sola. Despiértala cuando quieras."
    : careToolHint();
  var foods = document.createElement("div");
  foods.className = "pet-food-row";
  foods.setAttribute("role", "group");
  foods.setAttribute("aria-label", "Comida para tu mascota");
  PET_FOODS.forEach(function (food) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "pet-food-btn";
    b.disabled = care.sleeping;
    b.innerHTML = food.emo + " " + food.name +
      "<small>comida +" + food.hunger + "</small>";
    b.setAttribute("aria-label", "Coger " + food.name.toLowerCase() +
      " para dársela a " + me.pet.name + " con la mano");
    if (careTool === "food" && careFood && careFood.id === food.id)
      b.classList.add("sel");
    if (!care.sleeping)
      b.addEventListener("click", function () {
        careTool = "food"; careFood = food; careHandsReset();
        renderPetCare();
      });
    foods.appendChild(b);
  });
  var grid = document.createElement("div");
  grid.className = "care-grid";
  function careBtn(label, small, fn, locked) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "big-btn" + (locked ? "" : " blue");
    b.disabled = !!locked;
    b.innerHTML = label + (small ? "<small>" + small + "</small>" : "");
    if (!locked) b.addEventListener("click", fn);
    grid.appendChild(b);
    return b;
  }
  careBtn(care.sleeping ? "☀️ Despertar" : "💤 Dormir",
    care.sleeping ? "energía recuperándose" : "a recuperar energía",
    function () { careAction("sleep"); }, false);
  PET_TRICKS.forEach(function (trick) {
    var locked = care.sleeping || care.hearts < trick.unlock;
    var learned = !!care.tricks[trick.id];
    careBtn(petTrickLabel(trick, def),
      care.sleeping ? "durmiendo 💤"
        : care.hearts < trick.unlock ? "🔒 con " + trick.unlock + " ❤️"
        : learned ? "aprendido ✓" : "¡a practicar!",
      function () { careAction("trick", trick); }, locked);
  });
  var raceBtn = document.createElement("button");
  raceBtn.type = "button";
  raceBtn.className = "big-btn";
  raceBtn.style.marginTop = "12px";
  raceBtn.textContent = "🎪 ¡Vuela, mascota! en el Parque";
  raceBtn.addEventListener("click", function () {
    closePetCare();
    openMinigame("petrace");
  });
  var tools = document.createElement("div");
  tools.className = "care-tools";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", "Tus manos: elige cómo cuidar a tu mascota");
  [["sponge", "🧽", "Esponja"], ["food", "🍪", "Comida"],
   ["hand", "✋", "Caricia"], ["ball", "", "Pelota"]].forEach(function (t) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "care-tool" + (careTool === t[0] ? " sel" : "");
    b.disabled = care.sleeping;
    b.setAttribute("aria-pressed", String(careTool === t[0]));
    b.innerHTML = '<span aria-hidden="true">' +
      (t[0] === "ball" ? careBallSVG() : t[1]) + "</span>" + t[2];
    b.addEventListener("click", function () {
      careTool = t[0];
      if (t[0] === "food" && !careFood) careFood = PET_FOODS[0];
      careHandsReset();
      renderPetCare();
    });
    tools.appendChild(b);
  });
  body.appendChild(tools);
  body.appendChild(wrap);
  body.appendChild(name);
  body.appendChild(hearts);
  body.appendChild(moodEl);
  body.appendChild(needs);
  body.appendChild(hint);
  body.appendChild(foods);
  body.appendChild(grid);
  body.appendChild(raceBtn);
  bindCareHands(stage, wrap);
}
function careAction(kind, arg) {
  if (!me.pet) return;
  var now = performance.now();
  var key = me.pet.id + ":" + kind +
    (arg && arg.id ? ":" + arg.id : "");
  if (now - (lastCareAt[key] || 0) < 900) {
    petCareMessage("Espera un poquito, que " + me.pet.name +
      " está disfrutando… 💛", true);
    return;
  }
  lastCareAt[key] = now;
  var def = petDef(me.pet.id);
  var care = petCareState(me.pet.id);
  var n = care.needs;
  if (care.sleeping && kind !== "sleep") {
    petCareMessage("💤 " + me.pet.name +
      " está durmiendo. Despiértala primero.", true);
    return;
  }
  /* Corazones con calma: cada tipo de cuidado suma si hacía
     un rato o si de verdad lo necesitaba. Así mimar cuenta,
     pero tocar sin parar no fabrica corazones. */
  var heartKey = me.pet.id + ":heart:" + kind;
  var needy = (kind === "feed" && n.hunger < 60) ||
    (kind === "shower" && n.clean < 60) ||
    (kind === "play" && n.happy < 60) ||
    (kind === "sleep" && n.energy < 60);
  var heartAwarded = needy ||
    now - (lastCareAt[heartKey] || 0) >= 25000;
  if (heartAwarded) lastCareAt[heartKey] = now;
  function addHearts(amount) {
    if (!heartAwarded) return 0;
    care.hearts += amount;
    return amount;
  }
  function worldPet(bubble, particles) {
    if (!me.petState) return;
    me.petState.happyUntil = now + 1800;
    me.petBubbleEl.textContent = bubble;
    me.petBubbleEl.classList.add("show");
    me.petState.bubbleUntil = now + 2200;
    (particles || ["💛"]).forEach(function (emo) {
      spawnParticles(me.petState, emo, 4);
    });
  }
  function finish(stageCls, fxEmojis, message, stampData) {
    care.updatedAt = Date.now();
    savePets();
    renderPetCare();
    var stage = $("#petStage");
    if (stage && stageCls) {
      stage.classList.remove("trick-spin", "trick-jump", "trick-paw",
        "trick-roll", "care-shower", "care-eat", "care-play");
      void stage.offsetWidth;
      stage.classList.add(stageCls);
    }
    petCareFx(fxEmojis);
    if (heartAwarded || (stampData && stampData.learned)) {
      stampData = stampData || {};
      stampData.mimada =
        n.hunger >= 75 && n.clean >= 75 &&
        n.happy >= 75 && n.energy >= 75;
      stampEvent(kind === "trick" ? "pettrick" : "petcare", stampData);
    }
    petCareMessage(message);
    updatePetCareHint();
  }
  if (kind === "feed") {
    var food = arg && arg.hunger ? arg : PET_FOODS[0];
    n.hunger = cleanPetNeed(n.hunger + food.hunger, n.hunger);
    n.happy = cleanPetNeed(n.happy + food.happy, n.happy);
    n.clean = cleanPetNeed(n.clean + food.clean, n.clean);
    care.fed++;
    var gainedFeed = addHearts(2);
    worldPet(food.emo + " ¡Ñam, ñam! 💛", [food.emo, "💛"]);
    sfx(petSound(def));
    setTimeout(function () { sfx("heart"); }, 220);
    finish("care-eat", [food.emo, "💛", "✨", food.emo, "💛"],
      food.emo + " " + me.pet.name + " se ha comido " +
      food.name.toLowerCase() + "." +
      (gainedFeed ? " +" + gainedFeed + " ❤️" : "") +
      " Comida al " + Math.round(n.hunger) + "%.",
      { fed: true });
  } else if (kind === "shower") {
    n.clean = 100;
    n.happy = cleanPetNeed(n.happy + 8, n.happy);
    care.showers++;
    var gainedShower = addHearts(2);
    worldPet("🫧 ¡Qué fresquita! 💛", ["🫧", "💛"]);
    sfx("splash");
    setTimeout(function () { sfx(petSound(def)); }, 260);
    finish("care-shower", ["🫧", "🫧", "💧", "🫧", "✨", "🫧"],
      "🫧 Ducha con burbujas para " + me.pet.name +
      ": limpieza al 100%." +
      (gainedShower ? " +" + gainedShower + " ❤️" : ""),
      { shower: true });
  } else if (kind === "play") {
    n.happy = cleanPetNeed(n.happy + 26, n.happy);
    n.energy = cleanPetNeed(n.energy - 7, n.energy);
    n.hunger = cleanPetNeed(n.hunger - 5, n.hunger);
    care.plays++;
    var gainedPlay = addHearts(2);
    worldPet("🎾 ¡A jugar! 💛", ["🎾", "💛"]);
    animatePetTrick(me, "jump");
    sfx(petSound(def));
    finish("care-play", ["🎾", "💛", "⭐", "💛", "🎾"],
      "🎾 ¡Qué bien se lo pasa " + me.pet.name + " jugando!" +
      (gainedPlay ? " +" + gainedPlay + " ❤️" : "") +
      " Felicidad al " + Math.round(n.happy) + "%.", {});
  } else if (kind === "sleep") {
    if (care.sleeping) {
      care.sleeping = false;
      n.happy = cleanPetNeed(n.happy + 5, n.happy);
      worldPet("☀️ ¡Buenos días! 💛", ["☀️", "💛"]);
      sfx(petSound(def));
      finish("care-play", ["☀️", "💛", "✨"],
        "☀️ " + me.pet.name + " se despierta con energía al " +
        Math.round(n.energy) + "%.", {});
    } else {
      care.sleeping = true;
      care.sleeps++;
      var gainedSleep = addHearts(1);
      worldPet("💤 A dormir…", ["💤"]);
      sfx("heart");
      finish("care-sleep", ["💤", "💤", "💤"],
        "💤 " + me.pet.name +
        " se acuesta a dormir. Su energía se recuperará sola." +
        (gainedSleep ? " +" + gainedSleep + " ❤️" : ""), {});
    }
  } else if (kind === "stroke") {
    n.happy = cleanPetNeed(n.happy + 12, n.happy);
    var gainedStroke = addHearts(1);
    worldPet(petBubbleText(def), ["💛"]);
    sfx(petSound(def));
    finish("trick-paw", ["💛", "💛", "💛", "💛"],
      "💛 Caricia para " + me.pet.name + "." +
      (gainedStroke ? " +" + gainedStroke + " ❤️" : ""), {});
  } else if (kind === "trick" && arg) {
    var trick = arg;
    if (care.hearts < trick.unlock) return;
    var isNew = !care.tricks[trick.id];
    care.tricks[trick.id] = true;
    n.happy = cleanPetNeed(n.happy + 8, n.happy);
    n.energy = cleanPetNeed(n.energy - 3, n.energy);
    var gainedTrick = addHearts(1);
    animatePetTrick(me, trick.id);
    if (me.petState) spawnParticles(me.petState, "💛", 5);
    doAction(me, trick.action, true);
    sfx(petSound(def));
    setTimeout(function () { sfx("sparkle"); }, 300);
    finish("trick-" + trick.id, ["💛", "⭐", "💛"],
      (isNew ? "🎉 ¡" + me.pet.name + " ha aprendido un truco nuevo! "
        : "🐾 ¡Qué bien lo hace " + me.pet.name + "! ") +
      petTrickLabel(trick, def) +
      (gainedTrick ? " · +" + gainedTrick + " ❤️" : ""),
      { distinct: Object.keys(care.tricks).length, learned: isNew });
  }
}
/* ----- 🖐️ Cuidados con tus manos -----
   Nada de botones que lo hacen solos: coges la esponja y se
   la pasas por encima (espuma que aparece y se aclara), le
   das la galletita a bocados, la acaricias frotando y le
   lanzas la pelota. Los medidores responden a lo que haces. */
var careTool = "sponge";
var careFood = null;
var careHands = { dist: 0, bites: 0, throws: 0, done: false,
  down: false, lastX: 0, lastY: 0, lastBiteAt: 0, lastFxAt: 0 };
function careHandsReset() {
  careHands = { dist: 0, bites: 0, throws: 0, done: false,
    down: false, lastX: 0, lastY: 0, lastBiteAt: 0, lastFxAt: 0 };
}
function careToolHint() {
  var name = me.pet ? me.pet.name : "tu mascota";
  if (careTool === "sponge")
    return "🧽 Coge la esponja y frótale a " + name +
      " por encima con el dedo o el ratón: saldrá espuma y la limpieza subirá.";
  if (careTool === "food")
    return "🍪 Acerca la comida a la boca de " + name +
      " y aguanta ahí: se la comerá a bocados.";
  if (careTool === "ball")
    return "⚽ Arrastra la pelota y suéltala para lanzársela a " +
      name + ": saltará a por ella y te la traerá.";
  return "✋ Acaricia a " + name +
    " pasándole la mano por encima, de un lado a otro.";
}
function careToolEmoji() {
  if (careTool === "sponge") return "🧽";
  if (careTool === "food") return (careFood || PET_FOODS[0]).emo;
  if (careTool === "ball") return "⚽";
  return "✋";
}
/* La pelota es una pelota de verdad, dibujada: roja y amarilla
   con sus gajos, brillo y sombra. Nada de emoji suelto. */
function careBallSVG() {
  return '<svg class="care-ball" viewBox="0 0 60 60" aria-hidden="true">' +
    '<circle cx="30" cy="30" r="26" fill="#e63946" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<path d="M6 22 Q30 34 54 22 L54 34 Q30 46 6 34 Z" fill="#ffd93b"/>' +
    '<path d="M30 4 Q38 30 30 56 M30 4 Q22 30 30 56" fill="none" stroke="#ffffff" stroke-width="3.4"/>' +
    '<circle cx="30" cy="30" r="26" fill="none" stroke="' + INK + '" stroke-width="3.4"/>' +
    '<ellipse cx="20" cy="17" rx="7" ry="4.4" transform="rotate(-28 20 17)" fill="#ffffff" opacity=".85"/></svg>';
}
function updateNeedMeter(key) {
  if (!me.pet) return;
  var care = petCareState(me.pet.id);
  var row = document.querySelector('.pet-need[data-need="' + key + '"]');
  if (!row) return;
  var value = clamp(care.needs[key], 0, 100);
  row.classList.toggle("low", value < 40);
  var fill = row.querySelector(".pet-need-fill");
  if (fill) fill.style.width = value + "%";
  var pct = row.querySelector(".pet-need-top span:last-child");
  if (pct) pct.textContent = Math.round(value) + "%";
  var bar = row.querySelector(".pet-need-bar");
  if (bar) bar.setAttribute("aria-valuenow", String(Math.round(value)));
}
function careHandsFx(stage, x, y, emo) {
  if (!animationsOn || reducedMotion()) return;
  var sp = document.createElement("span");
  sp.className = "care-pop";
  sp.textContent = emo;
  sp.style.left = x + "px"; sp.style.top = y + "px";
  stage.appendChild(sp);
  setTimeout(function () { sp.remove(); }, 1200);
}
function completeCareHands(kind, message, fxEmojis) {
  if (careHands.done || !me.pet) return;
  careHands.done = true;
  var care = petCareState(me.pet.id);
  var n = care.needs;
  var now = performance.now();
  var heartKey = me.pet.id + ":heart:" + kind;
  var needy = (kind === "feed" && n.hunger < 75) ||
    (kind === "shower" && n.clean < 75) ||
    (kind === "play" && n.happy < 75) || kind === "stroke";
  var gained = 0;
  if (needy || now - (lastCareAt[heartKey] || 0) >= 25000) {
    lastCareAt[heartKey] = now;
    gained = kind === "stroke" ? 1 : 2;
    care.hearts += gained;
  }
  if (kind === "shower") care.showers++;
  if (kind === "feed") care.fed++;
  if (kind === "play") care.plays++;
  care.updatedAt = Date.now();
  savePets();
  if (gained) stampEvent("petcare", {
    fed: kind === "feed", shower: kind === "shower",
    mimada: n.hunger >= 75 && n.clean >= 75 &&
      n.happy >= 75 && n.energy >= 75 });
  petCareFx(fxEmojis);
  petCareMessage(message + (gained ? " +" + gained + " ❤️" : ""));
  updatePetCareHint();
  var foam = $("#careFoam");
  if (foam) foam.classList.add("rinse");
  setTimeout(function () {
    careHandsReset();
    if ($("#petCare").classList.contains("show")) renderPetCare();
  }, 1300);
}
function bindCareHands(stage, wrap) {
  if (!me.pet) return;
  var care = petCareState(me.pet.id);
  if (care.sleeping) return;
  var hand = stage.querySelector("#careHand");
  var foam = stage.querySelector("#careFoam");
  function pos(e) {
    var r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top,
      w: r.width, h: r.height };
  }
  function showHand(p, scale) {
    if (careTool === "ball") hand.innerHTML = careBallSVG();
    else hand.textContent = careToolEmoji();
    hand.style.display = "block";
    hand.style.left = p.x + "px";
    hand.style.top = p.y + "px";
    hand.style.transform = "translate(-50%,-60%) rotate(-12deg) scale(" +
      (scale || 1) + ")";
  }
  function scrub(p, step) {
    var n = care.needs;
    careHands.dist += step;
    if (careTool === "sponge") {
      n.clean = cleanPetNeed(n.clean + step * 0.06, n.clean);
      updateNeedMeter("clean");
      if (foam && foam.childElementCount < 46 &&
          performance.now() - careHands.lastFxAt > 55) {
        careHands.lastFxAt = performance.now();
        var b = document.createElement("i");
        var size = rand(12, 30);
        b.style.width = b.style.height = size + "px";
        b.style.left = (p.x + rand(-16, 16)) + "px";
        b.style.top = (p.y + rand(-12, 12)) + "px";
        foam.appendChild(b);
        /* Sin sonido de esponja: solo espuma */
      }
      if (careHands.dist >= 620 || n.clean >= 100) {
        n.clean = 100; updateNeedMeter("clean");
        n.happy = cleanPetNeed(n.happy + 8, n.happy);
        sfx("sparkle");
        completeCareHands("shower",
          "🫧 ¡" + me.pet.name + " está limpísima, con su espuma aclarada!",
          ["🫧", "✨", "💛"]);
      }
    } else if (careTool === "hand") {
      /* Acariciar funciona de verdad: unos pocos pases de la
         mano por encima bastan, con corazones al momento */
      n.happy = cleanPetNeed(n.happy + step * 0.055, n.happy);
      updateNeedMeter("happy");
      if (performance.now() - careHands.lastFxAt > 170) {
        careHands.lastFxAt = performance.now();
        careHandsFx(stage, p.x, p.y - 14, "💛");
        sfx("heart");
      }
      if (careHands.dist >= 130 && !careHands._strokeMsg) {
        careHands._strokeMsg = true;
        petCareMessage("💛 ¡Le encanta! Sigue acariciándole un poquito más…", true);
      }
      if (careHands.dist >= 260) {
        completeCareHands("stroke",
          "💛 ¡Qué caricias! " + me.pet.name + " está encantada.",
          ["💛", "💛", "✨"]);
      }
    }
    care.updatedAt = Date.now();
  }
  function bite(p) {
    var now = performance.now();
    if (now - careHands.lastBiteAt < 480 || careHands.done) return;
    careHands.lastBiteAt = now;
    var food = careFood || PET_FOODS[0];
    careHands.bites++;
    var n = care.needs;
    n.hunger = cleanPetNeed(n.hunger + food.hunger / 4, n.hunger);
    n.happy = cleanPetNeed(n.happy + food.happy / 4, n.happy);
    updateNeedMeter("hunger"); updateNeedMeter("happy");
    stage.classList.remove("care-eat"); void stage.offsetWidth;
    stage.classList.add("care-eat");
    careHandsFx(stage, p.x + rand(-8, 8), p.y + 8, "✨");
    sfx(petSound(petDef(me.pet.id)));
    showHand(p, Math.max(0.25, 1 - careHands.bites * 0.22));
    if (careHands.bites >= 4) {
      n.clean = cleanPetNeed(n.clean + food.clean, n.clean);
      hand.style.display = "none";
      completeCareHands("feed",
        food.emo + " " + me.pet.name + " se ha comido " +
        food.name.toLowerCase() + " de tu mano. ¡Ñam!",
        [food.emo, "💛", "✨"]);
    } else {
      petCareMessage("🍪 ¡Ñam! Bocado " + careHands.bites +
        " de 4… sigue dándosela.", true);
    }
    care.updatedAt = Date.now();
    savePets();
  }
  function throwBall(p, vx, vy) {
    if (careHands.done) return;
    careHands.throws++;
    var n = care.needs;
    n.happy = cleanPetNeed(n.happy + 9, n.happy);
    n.energy = cleanPetNeed(n.energy - 3, n.energy);
    updateNeedMeter("happy"); updateNeedMeter("energy");
    stage.classList.remove("care-play"); void stage.offsetWidth;
    stage.classList.add("care-play");
    sfx("pop");
    setTimeout(function () { sfx(petSound(petDef(me.pet.id))); }, 240);
    if (hand.animate && animationsOn && !reducedMotion()) {
      var dx = clamp(vx * 0.22, -130, 130) || rand(-80, 80);
      var dy = clamp(vy * 0.12, -60, 30);
      hand.animate([
        { transform: "translate(-50%,-60%) rotate(0deg) scale(1)" },
        { transform: "translate(calc(-50% + " + dx * 0.55 + "px),calc(-60% + " +
            (dy - 120) + "px)) rotate(200deg) scale(1)", offset: 0.42 },
        { transform: "translate(calc(-50% + " + dx + "px),calc(-60% + " +
            (dy + 26) + "px)) rotate(360deg) scale(1)", offset: 0.72 },
        { transform: "translate(calc(-50% + " + dx * 1.12 + "px),calc(-60% + " +
            (dy - 34) + "px)) rotate(470deg) scale(1)", offset: 0.88 },
        { transform: "translate(calc(-50% + " + dx * 1.2 + "px),calc(-60% + " +
            (dy + 18) + "px)) rotate(540deg) scale(1)" }
      ], { duration: 820, easing: "ease-out" });
    }
    careHandsFx(stage, p.x, p.y - 30, "⭐");
    if (careHands.throws >= 3) {
      n.hunger = cleanPetNeed(n.hunger - 5, n.hunger);
      completeCareHands("play",
        "⚽ ¡Qué bien juega " + me.pet.name + " con la pelota!",
        ["⚽", "💛", "⭐"]);
    } else {
      petCareMessage("⚽ ¡A por ella! Lanzamiento " +
        careHands.throws + " de 3.", true);
    }
    care.updatedAt = Date.now();
    savePets();
  }
  stage.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    var p = pos(e);
    careHands.down = true;
    careHands.lastX = p.x; careHands.lastY = p.y;
    careHands.downAt = performance.now();
    careHands.vx = 0; careHands.vy = 0;
    showHand(p, careTool === "food"
      ? Math.max(0.25, 1 - careHands.bites * 0.22) : 1);
    if (careTool === "food" &&
        Math.abs(p.x - p.w / 2) < p.w * 0.34 && p.y < p.h * 0.62)
      bite(p);
  });
  stage.addEventListener("pointermove", function (e) {
    var p = pos(e);
    if (!careHands.down) {
      if (e.pointerType === "mouse") showHand(p, 1);
      return;
    }
    var step = Math.hypot(p.x - careHands.lastX, p.y - careHands.lastY);
    careHands.vx = (p.x - careHands.lastX) * 8;
    careHands.vy = (p.y - careHands.lastY) * 8;
    careHands.lastX = p.x; careHands.lastY = p.y;
    showHand(p, careTool === "food"
      ? Math.max(0.25, 1 - careHands.bites * 0.22) : 1);
    if (step < 2 || careHands.done) return;
    if (careTool === "sponge" || careTool === "hand") scrub(p, step);
    else if (careTool === "food" &&
        Math.abs(p.x - p.w / 2) < p.w * 0.34 && p.y < p.h * 0.62)
      bite(p);
  });
  function release(e) {
    if (!careHands.down) return;
    careHands.down = false;
    var p = pos(e);
    if (careTool === "ball" && !careHands.done)
      throwBall(p, careHands.vx || 0, careHands.vy || 0);
    if (careTool === "sponge" || careTool === "hand") savePets();
  }
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);
  stage.addEventListener("pointerleave", function () {
    if (!careHands.down && hand) hand.style.display = "none";
  });
}

/* «Mi mascota» ya no es una app del PioMóvil: solo se abre
   tocando a tu mascota equipada, y sin botón Volver. */
function openPetCare() {
  if (!me.pet) return;
  renderPetCare();
  $("#petCareMsg").className = "panel-msg";
  $("#petCare").classList.add("show");
  resetModalScroll("#petCare");
  $("#closePetCare").focus();
}
function closePetCare() {
  $("#petCare").classList.remove("show");
  try { $("#world").focus({ preventScroll: true }); } catch (e) {}
}
$("#closePetCare").addEventListener("click", closePetCare);
$("#petCare").addEventListener("click", function (e) { if (e.target === this) closePetCare(); });


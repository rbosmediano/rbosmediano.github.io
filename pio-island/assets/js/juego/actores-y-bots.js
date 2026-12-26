"use strict";
/* Pio Island · actores en pantalla, mascotas, perfiles, bots y Muse
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Actores en el DOM ---------- */
function createActorEl(a) {
  var el = document.createElement("div");
  el.className = "actor" + (a.kind === "me" ? " me" : "") +
    (a.muse ? " muse-npc" : "");
  el.innerHTML = '<div class="bubble"></div><div class="nametag"></div><div class="activity"></div>' +
    '<div class="shadow"></div><div class="flip"><div class="chick"></div></div><div class="drink-item" aria-hidden="true"></div>';
  a.el = el;
  a.bubbleEl = el.querySelector(".bubble");
  a.activityEl = el.querySelector(".activity");
  a.nameEl = el.querySelector(".nametag");
  a.flipEl = el.querySelector(".flip");
  a.chickEl = el.querySelector(".chick");
  a.drinkEl = el.querySelector(".drink-item");
  a.petEl = null; a.petState = null;
  a._flip = a.facing || 1;
  el.style.setProperty("--idle-delay", (-Math.random() * 4.9).toFixed(2) + "s");
  if (a.pet === undefined) a.pet = null;
  refreshActorLook(a);
  actorsEl.appendChild(el);
}
/* El pollito cartoon de frente o de espaldas según la dirección,
   con pasitos de patitas al caminar. Solo se redibuja si cambia algo. */
function updateActorLook(a, frame) {
  /* Atajo por fotograma: firma con los valores tal cual, sin
     normalizar ni construir el SVG si nada ha cambiado */
  var raw = a.accs || a.acc;
  var rawSig = typeof raw === "string" ? raw
    : raw ? [raw.head, raw.eyes, raw.neck, raw.body, raw.hands,
        raw.back, raw.feet].join(",") : "";
  var sig = a.color + "|" + rawSig + "|" + (a.dir || "front") +
    "|" + frame + "|" + a.name;
  if (a._lookSig === sig) return;
  a._lookSig = sig;
  var accs = normalizeAccs(raw);
  var base = a.color + "|" + accs.head + "," + accs.eyes + "," + accs.neck + "," + accs.body + "," + accs.hands + "," + accs.back + "," + accs.feet;
  var key = "cp|" + base + "|" + (a.dir || "front") + "|" + frame;
  if (a._lookKey !== key) {
    a._lookKey = key;
    a.chickEl.innerHTML = chickSVG(a.color, accs, a.dir === "back", frame);
  }
  if (a.nameEl.textContent !== a.name) a.nameEl.textContent = a.name;
}
function refreshActorLook(a) {
  a._lookKey = null;
  a._lookSig = null;
  updateActorLook(a, 2);
}
function showBubble(a, text, ms) {
  if (isMutedActor(a)) return;
  a.bubbleEl.textContent = text;
  a.bubbleEl.classList.toggle("emo", text.length <= 3);
  a.bubbleEl.classList.add("show");
  a.bubbleUntil = performance.now() + (ms || 4200);
}


/* ¿Se ve este pollito en mi sala? En un nido solo se ven los que
   están en ese mismo nido (el tuyo o el que visitas): cada nido
   es una casa distinta aunque compartan nombre de zona. */
function actorVisible(a) {
  if (a.kind === "me") return true;
  if (a.visitor && !boatActive()) return false;
  /* Barco eliminado en el editor: el capitán no se queda solo */
  if (a.visitor && me.zone === "muelle" &&
      typeof sceneInteractHidden === "function" &&
      sceneInteractHidden("boatBtn")) return false;
  if (a.zone !== me.zone) return false;
  if (me.zone !== "nido" && me.zone !== "jardin") return true;
  return (a.nestHost || a.id) === (nestHostId || myId);
}

/* ---------- Mascota que sigue a su pollito ----------
   Cada pollito (tú, un bot o un jugador remoto) puede llevar UNA
   mascota. La mascota se simula en cada pantalla siguiendo a su
   dueño: trota detrás, se sienta cuando paras y salta si bailas.
   En presencia solo viaja qué mascota es y su nombre. */
function ensurePetEl(a) {
  if (a.petEl) return;
  var el = document.createElement("div");
  el.className = "pet-actor";
  el.innerHTML = '<div class="pet-bubble"></div><div class="pet-name"></div>' +
    '<div class="pet-shadow"></div><div class="pet-body"></div>';
  a.petEl = el;
  a.petBubbleEl = el.querySelector(".pet-bubble");
  a.petNameEl = el.querySelector(".pet-name");
  a.petBodyEl = el.querySelector(".pet-body");
  a.petState = { x: a.x, y: a.y, zone: a.zone, walking: false, sitting: false,
    facing: 1, bubbleUntil: 0, happyUntil: 0, _key: "" };
  actorsEl.appendChild(el);
}
function removePetEl(a) {
  if (a.petEl) a.petEl.remove();
  a.petEl = null; a.petState = null;
}
function updatePet(a, now, dt) {
  if (!a.pet || !petDef(a.pet.id)) { removePetEl(a); return; }
  ensurePetEl(a);
  var ps = a.petState;
  ps.zone = a.zone;
  if (!actorVisible(a) || !roomGeom) {
    if (ps._shown !== false) { ps._shown = false; a.petEl.style.display = "none"; }
    ps.x = a.x; ps.y = a.y; ps.walking = false;
    return;
  }
  if (ps._shown !== true) { ps._shown = true; a.petEl.style.display = ""; }
  /* Destino: un pasito detrás y al lado de su pollito; el búho
     vuela pegado a tu lado, un poco por detrás y en alto */
  var def = petDef(a.pet.id);
  var z = ZONES[a.zone];
  var tx = petFlies(def)
    ? clamp(a.x - a.facing * 3.5, 5, 95)
    : clamp(a.x - a.facing * 8.5, 5, 95);
  var ty = petFlies(def)
    ? clamp(a.y - 2.4, z.minY, 94)
    : clamp(a.y + 2.2, z.minY, 94);
  var dx = tx - ps.x, dy = ty - ps.y;
  var distUV = Math.hypot(dx / 90, dy / zoneSpan(a.zone));
  if (distUV > 0.6) { /* cambio de sala o salto: aparece a su lado */
    ps.x = tx; ps.y = ty; distUV = 0; ps._vx = 0; ps._vy = 0;
  }
  /* Trota con inercia: su velocidad persigue a la deseada, así
     arranca, gira y frena sin tirones tras su pollito. El
     pingüino se desliza rapidísimo en nieve y hielo; el búho
     vuela y tampoco se queda atrás. */
  var speedMul = petFlies(def) ? 1.3
    : def.kind === "penguin"
      ? (a.zone === "pista" ? 1.6 : isOutdoorZone(a.zone) ? 1.35 : 1.05)
      : 1;
  if (ps._vx === undefined) { ps._vx = 0; ps._vy = 0; }
  var wantV = distUV > 0.02
    ? Math.min((0.3 + distUV * 1.5) * speedMul, distUV * 2.4 + 0.06) : 0;
  var desPX = distUV > 0.001 ? dx / distUV * wantV : 0;
  var desPY = distUV > 0.001 ? dy / distUV * wantV : 0;
  var pk = 1 - Math.exp(-dt * 5.2);
  ps._vx += (desPX - ps._vx) * pk;
  ps._vy += (desPY - ps._vy) * pk;
  ps.x += ps._vx * dt;
  ps.y += ps._vy * dt;
  var petSpeed = Math.hypot(ps._vx, ps._vy);
  ps.walking = petSpeed > 0.035 || distUV > 0.12;
  if (ps._vx > 0.03) ps.facing = 1;
  else if (ps._vx < -0.03) ps.facing = -1;
  ps.sitting = !ps.walking && !a.walking && !petFlies(def);
  var happy = ps.happyUntil > now ||
    (a.el && a.el.classList.contains("dancing"));
  /* Sin redibujar a cada paso: patitas, aleteo y balanceo los
     anima CSS; el SVG solo cambia al sentarse o levantarse */
  var frame = ps.walking && animationsOn &&
      (petFlies(def) || def.kind === "penguin") ? 0
    : ps.sitting ? 3 : 2;
  var key = a.pet.id + "|" + (a.pet.acc || "") + "|" + frame;
  if (ps._key !== key) {
    ps._key = key;
    a.petBodyEl.innerHTML = petSVG(a.pet.id, frame, a.pet.acc);
  }
  if (a.petNameEl.textContent !== a.pet.name) a.petNameEl.textContent = a.pet.name;
  var ownCare = a.kind === "me" && petsState.owned[a.pet.id]
    ? petsState.owned[a.pet.id].care : null;
  var petClsSig = (!!ps.walking && animationsOn ? "w" : "") +
    (!!happy && animationsOn ? "h" : "") +
    (petFlies(def) ? "f" : "") +
    (def.kind === "penguin" && ps.walking ? "s" : "") +
    (ownCare && ownCare.sleeping && !ps.walking ? "z" : "");
  if (ps._clsSig !== petClsSig) {
    ps._clsSig = petClsSig;
    a.petEl.classList.toggle("walking", petClsSig.indexOf("w") >= 0);
    a.petEl.classList.toggle("happy", petClsSig.indexOf("h") >= 0);
    a.petEl.classList.toggle("flying", petClsSig.indexOf("f") >= 0);
    a.petEl.classList.toggle("sliding", petClsSig.indexOf("s") >= 0);
    a.petEl.classList.toggle("sleeping", petClsSig.indexOf("z") >= 0);
  }
  var p = roomProject(ps.x, ps.y, a.zone);
  var petElevT = a.zone === "nido" ? nestElevationAt(ps.x, ps.y) : 0;
  if (ps._elev === undefined) ps._elev = petElevT;
  ps._elev += (petElevT - ps._elev) * (1 - Math.exp(-dt * 7));
  var petSink = wadeAmount({ zone: a.zone, x: ps.x, y: ps.y }) *
    roomGeom.chickW * p.scale * 0.14;
  var petWPx = Math.round(roomGeom.chickW * 0.62 * p.scale * 2) / 2;
  if (ps._wPx !== petWPx) {
    ps._wPx = petWPx;
    a.petEl.style.width = petWPx + "px";
  }
  var petZPx = 9 + Math.round(p.depth * 100);
  if (ps._zPx !== petZPx) {
    ps._zPx = petZPx;
    a.petEl.style.zIndex = String(petZPx);
  }
  if (ps._flip === undefined) ps._flip = ps.facing;
  ps._flip = animationsOn
    ? ps._flip + (ps.facing - ps._flip) * (1 - Math.exp(-dt * 13))
    : ps.facing;
  var petTf = "translate(" + p.x.toFixed(2) + "px," +
    (p.y - nestElevPx(ps._elev, p.v) + petSink).toFixed(2) +
    "px) translate(-50%,-96%) scaleX(" + ps._flip.toFixed(3) + ")";
  if (ps._tfStr !== petTf) {
    ps._tfStr = petTf;
    a.petEl.style.transform = petTf;
  }
  /* El nombre no se espeja con la mascota */
  if (ps._nameFacing !== ps.facing) {
    ps._nameFacing = ps.facing;
    a.petNameEl.style.transform = "translateX(-50%) scaleX(" + ps.facing + ")";
  }
  var petBubbleTf = ps.bubbleUntil > now
    ? "translateX(-50%) scale(" + ps.facing + ",1)" : "";
  if (ps._bubbleTf !== petBubbleTf) {
    ps._bubbleTf = petBubbleTf;
    a.petBubbleEl.style.transform = petBubbleTf;
  }
  if (ps.bubbleUntil && now > ps.bubbleUntil) {
    a.petBubbleEl.classList.remove("show");
    ps.bubbleUntil = 0;
  }
}
/* Tocar una mascota: corazón, salto y ladrido o maullido */
function interactPet(owner) {
  if (!owner.pet || !owner.petState) return;
  var ps = owner.petState, def = petDef(owner.pet.id);
  ps.happyUntil = performance.now() + 1400;
  ps.bubbleUntil = performance.now() + 2000;
  owner.petBubbleEl.textContent = petBubbleText(def);
  owner.petBubbleEl.classList.add("show");
  spawnParticles(ps, "💛", 5);
  sfx(petSound(def));
  if (owner.kind === "me") {
    var nowMs = performance.now();
    if (!owner._petTapHeartAt || nowMs - owner._petTapHeartAt > 8000) {
      owner._petTapHeartAt = nowMs;
      var care = petCareState(owner.pet.id);
      if (care) { care.hearts += 1; savePets(); updatePetCareHint(); }
    }
    /* Tocar a TU mascota abre directamente su app */
    if (typeof openPetCare === "function") openPetCare();
  }
}
function petAtPoint(tapX, tapY) {
  if (!roomGeom) return null;
  var list = Object.keys(actors).map(function (id) { return actors[id]; })
    .filter(function (a) { return a.pet && a.petState && actorVisible(a); })
    .sort(function (a, b) { return b.petState.y - a.petState.y; });
  for (var i = 0; i < list.length; i++) {
    var a = list[i], ps = a.petState;
    var p = roomProject(ps.x, ps.y, a.zone);
    var w = roomGeom.chickW * 0.62 * p.scale, h = w * 0.92;
    var lift = petFlies(petDef(a.pet.id)) ? h * 0.58 : 0;
    if (Math.abs(tapX - p.x) < Math.max(w * 0.62, 23) &&
        tapY > p.y - lift - h - 16 && tapY < p.y - lift + 14)
      return a;
  }
  return null;
}

/* ---------- Mascotas en casa 🏠 ----------
   La mascota que no te sigue no desaparece: se queda viviendo en
   tu nido, paseando, sentándose, durmiendo y jugando por la sala,
   con su nombre. Si tienes varias, todas las no equipadas están
   en casa; la que te sigue es la misma y no se duplica al entrar
   con ella. Tocar una mascota tuya en casa la equipa (y la que
   te seguía se queda en su sitio). En presencia viaja la lista
   «homePets» para que quien visite tu nido también las vea; las
   versiones antiguas ignoran el campo sin romperse. */
function ownHomePets() {
  return Object.keys(petsState.owned)
    .filter(function (id) { return id !== petsState.active; })
    .map(function (id) { return { id: id, name: petsState.owned[id].name,
        acc: cleanPetAcc(petsState.owned[id].acc) }; });
}
function normalizeHomePets(raw, activeId) {
  if (!Array.isArray(raw)) return [];
  var seen = {}, out = [];
  raw.slice(0, 16).forEach(function (entry) {
    var pet = normalizePet(entry);
    if (!pet || pet.id === activeId || seen[pet.id]) return;
    seen[pet.id] = true;
    out.push(pet);
  });
  return out;
}
/* Qué mascotas viven en el nido en el que estás ahora */
function currentHomePets() {
  if (me.zone !== "nido") return { hostId: null, own: false, list: [] };
  if (!nestHostId) return { hostId: myId, own: true, list: ownHomePets() };
  var host = actors[nestHostId];
  if (!host) return { hostId: nestHostId, own: false, list: [] };
  var activeId = host.pet ? host.pet.id : null;
  return { hostId: nestHostId, own: false,
    list: hostHomePets(host).filter(function (p) { return p.id !== activeId; }) };
}
var HOME_PET_SPOTS = [
  { x: 24, y: 85 }, { x: 77, y: 85 }, { x: 35, y: 72 }, { x: 66, y: 72 },
  { x: 50, y: 91 }, { x: 17, y: 68 }, { x: 85, y: 68 }, { x: 50, y: 66 }
];
var homePetStates = {}; /* "anfitrión|mascota" -> estado en la sala */
function syncHomePets() {
  var cur = currentHomePets();
  var wanted = {};
  cur.list.forEach(function (pet, i) {
    var key = cur.hostId + "|" + pet.id;
    wanted[key] = true;
    var st = homePetStates[key];
    if (!st) {
      var spot = HOME_PET_SPOTS[i % HOME_PET_SPOTS.length];
      var el = document.createElement("div");
      el.className = "pet-actor home-pet";
      el.innerHTML = '<div class="pet-bubble"></div><div class="pet-name"></div>' +
        '<div class="pet-shadow"></div><div class="pet-body"></div>';
      actorsEl.appendChild(el);
      st = homePetStates[key] = {
        key: key, id: pet.id, name: pet.name, acc: pet.acc || "", own: cur.own,
        el: el, bubbleEl: el.querySelector(".pet-bubble"),
        nameEl: el.querySelector(".pet-name"),
        bodyEl: el.querySelector(".pet-body"),
        x: spot.x, y: spot.y, tx: spot.x, ty: spot.y,
        facing: spot.x < 50 ? 1 : -1, walking: false, mode: "sit",
        nextThink: performance.now() + rand(600, 3200),
        bubbleUntil: 0, happyUntil: 0, _key: ""
      };
    }
    st.name = pet.name;
    st.acc = pet.acc || "";
    st.own = cur.own;
  });
  Object.keys(homePetStates).forEach(function (key) {
    if (!wanted[key]) {
      homePetStates[key].el.remove();
      delete homePetStates[key];
    }
  });
  return cur;
}
function homePetThink(st, now) {
  var r = Math.random();
  if (r < 0.48) { /* pasear por la sala */
    st.mode = "wander";
    st.tx = rand(15, 85);
    /* En un palacio, por la planta baja: la
       segunda planta es para subir con su pollito */
    st.ty = nestLuxuryId() ? rand(78, 92) : rand(66, 92);
    st.nextThink = now + rand(3200, 6500);
  } else if (r < 0.68) { /* sentarse a mirar */
    st.mode = "sit"; st.tx = st.x; st.ty = st.y;
    st.nextThink = now + rand(2600, 5200);
  } else if (r < 0.86) { /* dormirse un rato */
    st.mode = "sleep"; st.tx = st.x; st.ty = st.y;
    st.nextThink = now + rand(4200, 8000);
    st.bubbleEl.textContent = "💤";
    st.bubbleEl.classList.add("show");
    st.bubbleUntil = now + 2800;
  } else { /* jugar: saltitos contentos */
    st.mode = "play"; st.tx = st.x; st.ty = st.y;
    st.happyUntil = now + rand(1400, 2400);
    st.nextThink = now + rand(2600, 4600);
    if (Math.random() < 0.6) {
      st.bubbleEl.textContent = "💛";
      st.bubbleEl.classList.add("show");
      st.bubbleUntil = now + 1800;
    }
  }
}
function updateHomePets(now, dt) {
  syncHomePets();
  var visible = me.zone === "nido" && !!roomGeom;
  Object.keys(homePetStates).forEach(function (key) {
    var st = homePetStates[key];
    if (!visible) { st.el.style.display = "none"; st.walking = false; return; }
    st.el.style.display = "";
    if (now >= st.nextThink) homePetThink(st, now);
    var dx = st.tx - st.x, dy = st.ty - st.y;
    var distUV = Math.hypot(dx / 90, dy / zoneSpan("nido"));
    if (st._vx === undefined) { st._vx = 0; st._vy = 0; }
    var wantHV = st.mode === "wander" && distUV > 0.015
      ? Math.min(0.13, distUV * 1.6 + 0.02) : 0;
    var hk = 1 - Math.exp(-dt * 4.2);
    st._vx += ((distUV > 0.001 ? dx / distUV * wantHV : 0) - st._vx) * hk;
    st._vy += ((distUV > 0.001 ? dy / distUV * wantHV : 0) - st._vy) * hk;
    st.x += st._vx * dt;
    st.y += st._vy * dt;
    st.walking = Math.hypot(st._vx, st._vy) > 0.02;
    if (st._vx > 0.02) st.facing = 1;
    else if (st._vx < -0.02) st.facing = -1;
    if (st.mode === "wander" && distUV <= 0.02 && !st.walking)
      st.mode = "sit";
    var happy = st.happyUntil > now;
    var homeDef = petDef(st.id);
    var frame = st.walking && animationsOn &&
        (petFlies(homeDef) || homeDef.kind === "penguin") ? 0
      : (st.mode === "sit" || st.mode === "sleep") && homeDef.kind !== "owl" ? 3 : 2;
    var frameKey = st.id + "|" + (st.acc || "") + "|" + frame;
    if (st._key !== frameKey) {
      st._key = frameKey;
      st.bodyEl.innerHTML = petSVG(st.id, frame, st.acc);
    }
    if (st.nameEl.textContent !== st.name) st.nameEl.textContent = st.name;
    st.el.classList.toggle("walking", !!st.walking && animationsOn);
    st.el.classList.toggle("happy", !!happy && animationsOn);
    st.el.classList.toggle("flying", petFlies(homeDef));
    st.el.classList.toggle("sliding", homeDef.kind === "penguin" && !!st.walking);
    st.el.classList.toggle("sleeping", st.mode === "sleep" && !st.walking);
    var p = roomProject(st.x, st.y, "nido");
    var homeElevT = nestElevationAt(st.x, st.y);
    if (st._elev === undefined) st._elev = homeElevT;
    st._elev += (homeElevT - st._elev) * (1 - Math.exp(-dt * 6));
    st.el.style.width = (roomGeom.chickW * 0.62 * p.scale) + "px";
    st.el.style.zIndex = String(9 + Math.round(p.depth * 100));
    if (st._flip === undefined) st._flip = st.facing;
    st._flip = animationsOn
      ? st._flip + (st.facing - st._flip) * (1 - Math.exp(-dt * 13))
      : st.facing;
    st.el.style.transform = "translate(" + p.x + "px," +
      (p.y - nestElevPx(st._elev, p.v)) +
      "px) translate(-50%,-96%) scaleX(" + st._flip.toFixed(3) + ")";
    st.nameEl.style.transform = "translateX(-50%) scaleX(" + st.facing + ")";
    st.bubbleEl.style.transform = st.bubbleUntil > now
      ? "translateX(-50%) scale(" + st.facing + ",1)" : "";
    if (st.bubbleUntil && now > st.bubbleUntil) {
      st.bubbleEl.classList.remove("show");
      st.bubbleUntil = 0;
    }
  });
}
function homePetAtPoint(tapX, tapY) {
  if (!roomGeom || me.zone !== "nido") return null;
  var list = Object.keys(homePetStates).map(function (key) { return homePetStates[key]; })
    .sort(function (a, b) { return b.y - a.y; });
  for (var i = 0; i < list.length; i++) {
    var st = list[i];
    var p = roomProject(st.x, st.y, "nido");
    var w = roomGeom.chickW * 0.62 * p.scale, h = w * 0.92;
    var lift = petFlies(petDef(st.id)) ? h * 0.58 : 0;
    if (Math.abs(tapX - p.x) < Math.max(w * 0.62, 23) &&
        tapY > p.y - lift - h - 16 && tapY < p.y - lift + 14)
      return st;
  }
  return null;
}
/* Tocar una mascota en casa: si es tuya, se viene contigo (y la
   que te seguía se queda en el nido); si estás de visita, caricia */
function interactHomePet(st) {
  var def = petDef(st.id);
  st.happyUntil = performance.now() + 1400;
  st.mode = "play";
  st.nextThink = performance.now() + rand(2600, 4600);
  st.bubbleEl.textContent = petBubbleText(def);
  st.bubbleEl.classList.add("show");
  st.bubbleUntil = performance.now() + 2000;
  spawnParticles(st, "💛", 5);
  sfx(petSound(def));
  if (st.own) {
    var prev = me.pet && me.pet.id !== st.id ? me.pet.name : null;
    equipPet(st.id);
    showBubble(me, "💛 " + st.name + " viene conmigo" +
      (prev ? " · " + prev + " se queda en casa 🏠" : "") +
      " · Tócala para cuidarla", 3200);
  } else {
    showBubble(me, "💛 " + st.name, 1800);
  }
}


/* ---------- Perfiles sociales 🐣 ----------
   Datos bonitos y relevantes de cada pollito: desde cuándo
   está en la isla, amigos, sellos, mascota, nido y victorias.
   La fecha de creación se guarda desde ahora (v2.19.0): a
   quien ya jugaba se le pone la de hoy, sin inventar otra.
   Viaja en la presencia como campo opcional: las versiones
   antiguas lo ignoran y el protocolo no se rompe. */
function chickCreatedAt() {
  var v = store.get("createdAt", "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || "")) {
    v = todayKey();
    store.set("createdAt", v);
  }
  return v;
}
function formatSocialDate(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return "—";
  return Number(m[3]) + " de " + MONTH_NAMES[Number(m[2]) - 1] + " de " + m[1];
}
function ownSocialProfile(forPresence) {
  var stamps = 0;
  try {
    stamps = STAMP_DEFS.filter(function (d) {
      return Object.prototype.hasOwnProperty.call(stampsState.earned, d.id);
    }).length;
  } catch (e) { stamps = 0; }
  return {
    created: chickCreatedAt(),
    friends: (typeof friendsState !== "undefined" && Array.isArray(friendsState))
      ? friendsState.length : 0,
    stamps: stamps,
    pet: me.pet ? me.pet.name : "",
    /* En la presencia general, un nido privado no cuenta ni su
       estilo: eso solo lo ve quien entra con llave. En tu
       propio «Mi pollito» sí se ve el tuyo. */
    nest: (forPresence && typeof nestPrivate !== "undefined" && nestPrivate)
      ? "" : (nestState && nestState.style ? nestState.style : "clasico"),
    wins: raceWins + danceWins + hideWins + petRaceWins,
    fish: fishCount,
    muffins: muffinBest
  };
}
function cleanSocialCount(v) {
  v = Math.floor(Number(v));
  return isFinite(v) ? clamp(v, 0, 99999) : 0;
}
function sanitizeSocial(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  var created = /^\d{4}-\d{2}-\d{2}$/.test(raw.created || "") ? raw.created : "";
  return {
    created: created,
    friends: cleanSocialCount(raw.friends),
    stamps: cleanSocialCount(raw.stamps),
    pet: cleanDisplayName(raw.pet, "", 12),
    nest: raw.nest ? nestStyle(raw.nest).id : "",
    wins: cleanSocialCount(raw.wins),
    fish: cleanSocialCount(raw.fish),
    muffins: cleanSocialCount(raw.muffins)
  };
}
function botSocialProfile(def, i) {
  var seed = 0;
  for (var k = 0; k < def.name.length; k++) seed = seed * 31 + def.name.charCodeAt(k);
  function pickN(max, salt) { return Math.abs(seed * (salt + 7) + i * 13) % max; }
  var nestIds = NEST_STYLES.map(function (n) { return n.id; });
  return {
    created: (2025 + pickN(2, 1)) + "-" + String(1 + pickN(12, 2)).padStart(2, "0") +
      "-" + String(1 + pickN(28, 3)).padStart(2, "0"),
    friends: 3 + pickN(26, 4),
    stamps: 2 + pickN(Math.max(3, STAMP_DEFS.length - 2), 5),
    pet: def.pet ? def.pet.name : "",
    nest: nestIds[pickN(nestIds.length, 6)],
    wins: pickN(40, 7),
    fish: pickN(90, 8),
    muffins: pickN(24, 9)
  };
}
function socialHTML(profile) {
  if (!profile) return "";
  var nestName = profile.nest ? nestStyle(profile.nest).name : "🔒 Privado";
  var cards = [
    ["🐣 En la isla desde", formatSocialDate(profile.created)],
    ["⭐ Amigos", String(profile.friends)],
    ["🏅 Sellos", profile.stamps + " de " + STAMP_DEFS.length],
    ["🏆 Victorias", String(profile.wins)],
    ["🐾 Mascota", profile.pet || "Todavía ninguna"],
    ["🏠 Su nido", nestName],
    ["🎣 Peces pescados", String(profile.fish)],
    ["🧁 Récord de muffins", String(profile.muffins)]
  ];
  return '<p class="social-title">🐣 Su vida en la isla</p><div class="social-stats">' +
    cards.map(function (c) {
      return '<div class="social-stat"><small>' + c[0] + '</small><b>' +
        escapeHTML(c[1]) + "</b></div>";
    }).join("") + "</div>";
}
function escapeHTML(t) {
  return String(t).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

/* ---------- Bots del barrio ---------- */
var BOT_DEFS = [
  { name: "Plumita", color: "rosa",    accs: { head: "bow", body: "vestido-fiesta", hands: "globo-rojo", feet: "zapatos-fiesta" }, zone: "plaza" },
  { name: "Tito",    color: "celeste", accs: { head: "cap", body: "camiseta-rayas", back: "mochila-cohete", feet: "zapatillas-rojas" }, zone: "tiendas", pet: { id: "toby", name: "Bobby", acc: "gorra-mascota" } },
  { name: "Lola",    color: "crema",   accs: { head: "straw", neck: "scarf", feet: "botas-nieve" },               zone: "cafe", pet: { id: "nieve", name: "Copito", acc: "lazo-mascota" }, seat: { x: 23.5, y: 83.4, lift: 0.36, key: "furn:5:furnSofa:22-66:0" } },
  { name: "Coco",    color: "naranja", accs: { head: "party", eyes: "glasses", body: "traje-elegante", hands: "varita-magica", feet: "zapatillas-doradas" }, zone: "disco", pet: { id: "buho", name: "Ulu" }, seat: { x: 14.9, y: 81.4, lift: 0.36, key: "furn:1:furnSofa:15-64:0" } },
  { name: "Nube",    color: "menta",   accs: { eyes: "starshades", back: "alas-angel" },      zone: "parque" },
  { name: "Pío",     color: "amarillo",accs: { head: "cap", neck: "scarf", back: "backpack" }, zone: "parque" },
  { name: "Copito",  color: "celeste", accs: { head: "cap", neck: "scarf" },                zone: "pista" },
  { name: "Brisa",   color: "rosa",    accs: { head: "bow", eyes: "starshades" },           zone: "pista", pet: { id: "pingu", name: "Desliz" } },
  { name: "Marina",  color: "celeste", accs: { eyes: "glasses", neck: "scarf", body: "jersey-lana" }, zone: "faro" },
  { name: "Pico",    color: "crema",   accs: { head: "cap", neck: "scarf" },                zone: "montana" },
  { name: "Tula",    color: "rosa",    accs: { head: "straw", body: "chaqueta-vaquera", back: "mochila-maiz" }, zone: "granja", pet: { id: "nieve", name: "Mota" } },
  { name: "Pina",    color: "menta",   accs: { head: "bow", body: "sudadera", back: "alas-mariposa" }, zone: "bosque" },
  { name: "Luna",    color: "lila",    accs: { eyes: "glasses", body: "jersey-lana", hands: "libro-cuentos" }, zone: "biblioteca", sitting: true, seat: { x: 26.1, y: 86.8, lift: 0.36, key: "furn:0:furnSofa:33-80:0" } },
  { name: "Teo",     color: "celeste", accs: { head: "cap", body: "camiseta-rayas", hands: "espada-pirata" }, zone: "biblioteca" },
  { name: "Turbo",   color: "naranja", accs: { head: "cap", body: "sudadera", feet: "patines-ruedas" }, zone: "circuito" },
  { name: "Mía",     color: "rosa",    accs: { head: "bow", body: "vestido-fiesta", hands: "varita-magica", feet: "zapatos-fiesta" }, zone: "tienda" },
  { name: "Roco",    color: "menta",   accs: { neck: "scarf", back: "mochila-maiz" }, zone: "mascotasInt", pet: { id: "toby", name: "Rocky", acc: "bufanda-mascota" } }
];
var BOT_PHRASES = [
  "¡Pío pío! 🐣", "Hoy se gana maíz pescando 🎣", "Me encanta esta plaza 💛",
  "¡Qué guapo vengo hoy!", "¿Bailamos un rato? 💃", "El parque está precioso 🌳",
  "Un muffin de la cafetería, porfa 🧁", "¡Hola, hola! 👋", "Hoy hace un sol estupendo ☀️",
  "Estoy juntando maíces 🌽", "¿Jugamos a pescar o a correr? 🎮", "¡Pío! ¡Qué alegría verte!",
  "¿Has visto la plaza de tiendas? 🛍️", "Sueño con la corona real 👑",
  "Ayer pesqué un pez de colores 🎣", "¿Te apuntas a la carrera? 🏁",
  "En el estanque pican de maravilla 🐟", "¡Soy el pollito más rápido! 💨",
  "¡A patinar a la pista de hielo! ❄️", "¡Guerra de bolas de nieve! ☃️",
  "¿Has visto el catálogo de este mes? 📅", "De noche hay auroras boreales 🌌",
  "A las 21:00, fuegos artificiales 🎆",
  "¡A bailar a la discoteca! 🪩", "¿Concurso de baile en la discoteca? 🪩",
  "La cafetería está en la plaza de tiendas ☕", "¿Memoria 1 contra 1? 🃏",
  "¡Hay pingüinos y búhos en la tienda de mascotas! 🐧🦉",
  "Mi pingüino se desliza de barriga por la nieve 🐧",
  "El búho de Coco vuela a su lado en la discoteca 🦉",
  "¡La carrera ahora es junto a la pista de hielo! 🏁",
  "Desde el Faro se ve toda la isla 🗼",
  "De noche, la aurora desde el mirador del Faro 🌌",
  "¿Desciende por la montaña conmigo? 🏔️",
  "El maizal de la Granja está llenito 🌽",
  "Atrapa el maíz ahora es en la Granja 🌽",
  "¿Escondite en el Bosque nevado? 🌲",
  "La fogata del Bosque calienta de maravilla 🔥",
  "En la Biblioteca hay cuentos de la isla 📚",
  "Shhh… que estoy leyendo 📖",
  "¡Tengo una espada pirata de juguete! ⚔️",
  "Mi globo rojo me sigue a todas partes 🎈",
  "¡A la Pista de carreras, bajo el Tiovivo! 🏎️",
  "En Coches de montaña no te quedes sin gasolina ⛽",
  "Desde el Faro se salta hasta la galaxia 🚀",
  "Tócame el sofá y siéntate conmigo 🛋️",
  "En la Cafetería ya se puede pedir del menú ☕"
];
/* ---------- Muse, el pollito consejero de la Plaza ----------
   Personaje especial fijo en la Plaza central: al tocarlo da
   un consejo del juego, distinto cada vez. Los consejos van
   en una baraja mezclada que no repite hasta agotarse, y al
   remezclar el primero nunca es el último que salió. Es un
   bot local como los demás: no viaja por presencia, no se
   puede añadir como amigo ni recibe postales. */
var MUSE_TIPS = [
  "🌽 ¿Maíces? La misión del día da +25 y la semanal +100. ¡Míralas en la app Misiones de tu PioMóvil!",
  "🏅 Cada sello nuevo te regala +50 maíces. Hay sellos por pescar, bailar y mucho más.",
  "🎣 En el estanque del Parque pican 50 especies de peces. Tu Bestiario está en la segunda página de tu PioMóvil, deslizando.",
  "🏁 La carrera de velocidad está junto a la pista de hielo. ¡A correr!",
  "🌽 En la Granja se juega a Atrapa el maíz. ¡Que no se te escape ninguno!",
  "🃏 En la Cafetería hay Memoria 1 contra 1. Toca su cartel y a emparejar.",
  "🪩 En la Discoteca, el minijuego de baile pone a prueba tu ritmo.",
  "🌲 En el Bosque nevado se juega al Escondite. ¡Busca bien entre los pinos!",
  "🏔️ En la Montaña puedes descender a toda velocidad. ¡Agarra las banderas!",
  "🏎️ Tras la Granja están los Coches de montaña. Ojo con la gasolina ⛽",
  "🚀 Junto al Faro, Saltos te manda hasta la galaxia. ¡Salta sin parar!",
  "🧁 ¿Antojo dulce? En la Cafetería puedes pedir del menú y sentarte a disfrutarlo.",
  "🎠 El Tiovivo gira en su plaza y al lado hay algodón de azúcar 🍭",
  "🐾 Tu mascota puede llevar accesorios: lazo, gorra, bufanda… en la Tienda de mascotas.",
  "💛 Cuida a tu mascota con la mano: comida, baño y mimos la ponen contentísima.",
  "🐧 El pingüino se desliza de barriga y el búho vuela a tu lado. ¿Ya los conoces?",
  "🏠 Tu nido se decora a tu gusto y tus amigos pueden visitarlo y votar con estrellitas ⭐",
  "💌 Al visitar un nido puedes dejar una postal a su dueño.",
  "🔒 Un nido privado solo lo visitan los amigos de su dueño. ¡Haz amigos de verdad!",
  "📚 En la Biblioteca hay cuentos de la isla para leer con calma.",
  "🎆 Cada noche a las 21:00 hay fuegos artificiales, y desde las 22:00, aurora boreal 🌌",
  "📅 El catálogo de temporada cambia cada mes y el stock de la semana, cada lunes.",
  "👋 Toca a otro pollito para ver su tarjeta. La amistad es mutua: hay que aceptarla.",
  "💌 A tus amigos de verdad puedes enviarles postales desde su tarjeta.",
  "☃️ Con el botón de bolas de nieve puedes lanzar bolas en cualquier sala. ¡A jugar!",
  "🛋️ Toca un banco, una silla o un sofá y te sentarás encima. ¡Pruébalo aquí en la Plaza!",
  "🚶 Camina hasta el borde de una sala para pasar al lugar vecino sin abrir el mapa.",
  "🗼 Desde el Faro se ve toda la isla, y de noche la aurora se ve de maravilla.",
  "🎵 En Ajustes puedes apagar la música o los sonidos por separado.",
  "👟 ¿Has visto los zapatos nuevos de la Tienda? En «Mi pollito» van en «Pies», abajo a la derecha.",
  "🧊 La isla se ve en tercera persona: camina hacia el fondo y te harás pequeñito.",
  "📸 En Social puedes hacer una foto donde estés: queda en tu pared de recuerdos con el lugar. Y el modo foto, sin interfaz.",
  "🌱 En tu nido puedes plantar maíz en el jardín y ver tu pared de recuerdos.",
  "🔔 Toca la campana, el muñeco de nieve o un pino: la isla reacciona.",
  "🏖️ A la derecha de las tiendas está la Playa, con el mar a la derecha; por el caminito de abajo llegas al Muelle.",
  "⛵ El barco visitante atraca en el Muelle a las 10, 13, 17 y 20 con ofertas.",
  "🕵️ En la mesa de misiones de la Agencia Pío siempre hay un caso esperando.",
  "✨ Tócame otra vez y te doy otro consejo. ¡Tengo muchos guardados!"
];
var museDeck = [], museLastTip = "";
function nextMuseTip() {
  if (!museDeck.length) {
    museDeck = MUSE_TIPS.slice();
    for (var i = museDeck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = museDeck[i]; museDeck[i] = museDeck[j]; museDeck[j] = t;
    }
    if (museDeck[0] === museLastTip && museDeck.length > 1) {
      var t2 = museDeck[0]; museDeck[0] = museDeck[1]; museDeck[1] = t2;
    }
  }
  museLastTip = museDeck.shift();
  return museLastTip;
}
function museAdvice(a) {
  a.facing = me.x >= a.x ? 1 : -1;
  a.dir = "front";
  a.tx = a.x; a.ty = a.y; /* se para a darte el consejo */
  a.nextThink = performance.now() + 14000;
  doAction(a, "wave", false);
  if (!agentState.codeDone) {
    /* Pistas del código de la Agencia: al pedir la primera, las
       plaquitas empiezan a brillar donde están escondidas */
    if (!agentState.codeStarted) {
      agentState.codeStarted = true;
      saveAgentState();
      updateCodeGlyphs();
    }
    showBubble(a, museCodeHint(), 13000);
  } else showBubble(a, nextMuseTip(), 9500);
  spawnParticles(a, "✨", 5);
  sfx("sparkle");
}

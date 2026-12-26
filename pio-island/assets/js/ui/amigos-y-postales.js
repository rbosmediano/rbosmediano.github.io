"use strict";
/* Pio Island · amigos, peticiones y postales
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Amigos y postales 💌 ---------- */
var friendsState = (function () {
  var raw = store.get("friends", []);
  var out = [], seen = {};
  if (Array.isArray(raw)) {
    raw.slice(0, 40).forEach(function (f) {
      if (!f || typeof f !== "object") return;
      var name = cleanDisplayName(f.name, "", 16);
      if (!name || seen[name.toLowerCase()]) return;
      /* Los bots que se añadieron antes salen de la lista */
      if (BOT_DEFS.some(function (d) {
        return d.name.toLowerCase() === name.toLowerCase();
      })) return;
      seen[name.toLowerCase()] = true;
      out.push({ name: name, color: colorOf(f.color).id,
        accs: normalizeAccs(f.accs), added: cleanCount(f.added, 9999999999999) });
    });
  }
  return out;
})();
var postcardsState = (function () {
  var raw = store.get("postcards", []);
  var out = [];
  if (Array.isArray(raw)) {
    raw.slice(0, 40).forEach(function (p) {
      if (!p || typeof p !== "object") return;
      var from = cleanDisplayName(p.from, "", 16);
      var text = filterText(p.text || "").trim().slice(0, 120);
      if (!from || !text) return;
      out.push({ from: from, text: text,
        at: cleanCount(p.at, 9999999999999), nest: p.nest === true, read: p.read === true });
    });
  }
  return out;
})();
function saveFriends() { store.set("friends", friendsState); }
function savePostcards() { store.set("postcards", postcardsState); }
saveFriends(); savePostcards(); /* partida saneada */
/* Peticiones de amistad: ser amigo ya no es de un solo lado.
   Quien pide queda «pendiente» hasta que el otro acepta o
   rechaza por el relevo; si acepta, ambos se guardan en la
   lista del otro. Todo se guarda en este dispositivo con
   claves nuevas, sin tocar la lista de amigos de antes. */
function cleanFriendReqList(raw, withAccepted) {
  var out = [], seen = {};
  if (!Array.isArray(raw)) return out;
  raw.slice(0, 20).forEach(function (r) {
    if (!r || typeof r !== "object") return;
    var name = cleanDisplayName(r.name, "", 16);
    if (!name || seen[name.toLowerCase()] ||
        !validPlayerId(r.reqId)) return;
    if (BOT_DEFS.some(function (d) {
      return d.name.toLowerCase() === name.toLowerCase();
    })) return;
    seen[name.toLowerCase()] = true;
    var item = { name: name, color: colorOf(r.color).id,
      accs: normalizeAccs(r.accs), reqId: r.reqId,
      at: cleanCount(r.at, 9999999999999) };
    if (withAccepted) item.accepted = r.accepted === true;
    out.push(item);
  });
  return out;
}
var friendReqIn = cleanFriendReqList(store.get("friendReqIn", []), false);
var friendReqOut = cleanFriendReqList(store.get("friendReqOut", []), true);
var friendResOut = (function () {
  var raw = store.get("friendResOut", []), out = [], seen = {};
  if (!Array.isArray(raw)) return out;
  raw.slice(0, 20).forEach(function (r) {
    if (!r || typeof r !== "object") return;
    var name = cleanDisplayName(r.name, "", 16);
    if (!name || seen[name.toLowerCase()] || !validPlayerId(r.reqId) ||
        typeof r.accepted !== "boolean") return;
    seen[name.toLowerCase()] = true;
    out.push({ name: name, reqId: r.reqId, accepted: r.accepted,
      at: cleanCount(r.at, 9999999999999) });
  });
  return out;
})();
/* Avisos de «te he quitado de mi lista» pendientes de entregar:
   si la otra persona no está en la isla, el aviso se guarda aquí
   y sale en cuanto coincidan los dos en línea (el relevo no
   guarda mensajes para quien está fuera). */
var friendRemoveOut = (function () {
  var raw = store.get("friendRemoveOut", []), out = [], seen = {};
  if (!Array.isArray(raw)) return out;
  raw.slice(0, 20).forEach(function (r) {
    if (!r || typeof r !== "object") return;
    var name = cleanDisplayName(r.name, "", 16);
    if (!name || seen[name.toLowerCase()] || !validPlayerId(r.reqId))
      return;
    seen[name.toLowerCase()] = true;
    out.push({ name: name, reqId: r.reqId,
      at: cleanCount(r.at, 9999999999999) });
  });
  return out;
})();
var friendDeclines = (function () {
  var raw = store.get("friendDeclines", []), out = [], seen = {};
  if (!Array.isArray(raw)) return out;
  raw.slice(0, 40).forEach(function (r) {
    if (!r || typeof r !== "object") return;
    var name = cleanDisplayName(r.name, "", 16);
    var until = cleanCount(r.until, 9999999999999);
    if (!name || seen[name.toLowerCase()] || until <= Date.now()) return;
    seen[name.toLowerCase()] = true;
    out.push({ name: name, until: until });
  });
  return out;
})();
/* Estrellitas de nidos: nestRatings guarda TU voto a cada nido
   (uno por nido, bloqueado al votar) y nestVoteTally el
   recuento que conoces: votos por dueño y votante, compartidos
   por el relevo entre quienes coinciden en línea. Sin servidor,
   el recuento es el que ha llegado a este dispositivo: si el
   dueño o algún votante no ha coincidido contigo, sus votos
   pueden faltar hasta que os encontréis en la isla. */
var nestRatings = (function () {
  var raw = store.get("nestRatings", {}), out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  Object.keys(raw).slice(0, 80).forEach(function (key) {
    var r = raw[key];
    if (!r || typeof r !== "object") return;
    var name = cleanDisplayName(r.name, "", 16);
    var stars = Math.floor(Number(r.stars) || 0);
    if (!name || name.toLowerCase() !== key || stars < 1 || stars > 5) return;
    out[key] = { name: name, stars: stars,
      at: cleanCount(r.at, 9999999999999) };
  });
  return out;
})();
function saveFriendRequests() {
  store.set("friendReqIn", friendReqIn);
  store.set("friendReqOut", friendReqOut);
  store.set("friendResOut", friendResOut);
  store.set("friendRemoveOut", friendRemoveOut);
  store.set("friendDeclines", friendDeclines);
}
function saveNestRatings() { store.set("nestRatings", nestRatings); }
var nestVoteTally = (function () {
  var raw = store.get("nestVoteTally", {}), out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  Object.keys(raw).slice(0, 80).forEach(function (key) {
    var entry = raw[key];
    if (!entry || typeof entry !== "object" ||
        !entry.votes || typeof entry.votes !== "object" ||
        Array.isArray(entry.votes)) return;
    var owner = cleanDisplayName(entry.name, "", 16);
    if (!owner || owner.toLowerCase() !== key) return;
    var votes = {};
    Object.keys(entry.votes).slice(0, 100).forEach(function (vKey) {
      var v = entry.votes[vKey];
      if (!v || typeof v !== "object") return;
      var voter = cleanDisplayName(v.name, "", 16);
      var stars = Math.floor(Number(v.stars) || 0);
      if (!voter || voter.toLowerCase() !== vKey ||
          voter.toLowerCase() === key || stars < 1 || stars > 5)
        return;
      votes[vKey] = { name: voter, stars: stars,
        at: cleanCount(v.at, 9999999999999) };
    });
    if (Object.keys(votes).length)
      out[key] = { name: owner, votes: votes };
  });
  return out;
})();
function saveNestVoteTally() { store.set("nestVoteTally", nestVoteTally); }
saveFriendRequests(); saveNestRatings(); saveNestVoteTally(); /* saneado */
function friendKey(name) { return String(name || "").toLowerCase(); }
function pendingIn(name) {
  return friendReqIn.filter(function (r) {
    return friendKey(r.name) === friendKey(name);
  })[0] || null;
}
function pendingOut(name) {
  return friendReqOut.filter(function (r) {
    return friendKey(r.name) === friendKey(name);
  })[0] || null;
}
function friendCooldownUntil(name) {
  var d = friendDeclines.filter(function (x) {
    return friendKey(x.name) === friendKey(name);
  })[0];
  return d && d.until > Date.now() ? d.until : 0;
}
function setFriendCooldown(name) {
  friendDeclines = friendDeclines.filter(function (x) {
    return friendKey(x.name) !== friendKey(name);
  });
  friendDeclines.push({ name: name, until: Date.now() + 10 * 60 * 1000 });
  friendDeclines = friendDeclines.slice(-40);
  saveFriendRequests();
}
function clearQueuedFriendRemoval(name) {
  var before = friendRemoveOut.length;
  friendRemoveOut = friendRemoveOut.filter(function (r) {
    return friendKey(r.name) !== friendKey(name);
  });
  if (friendRemoveOut.length !== before) saveFriendRequests();
}
function addFriendRecord(name, color, accs) {
  /* Si volvéis a ser amigos, un aviso de baja aún sin entregar
     ya no debe salir: os borraría la amistad nueva. */
  clearQueuedFriendRemoval(name);
  var existing = friendsState.filter(function (f) {
    return friendKey(f.name) === friendKey(name);
  })[0];
  if (existing) {
    existing.color = colorOf(color).id;
    existing.accs = normalizeAccs(accs);
    saveFriends();
    return true;
  }
  if (friendsState.length >= 40) return false;
  friendsState.push({ name: name, color: colorOf(color).id,
    accs: normalizeAccs(accs), added: Date.now() });
  saveFriends();
  stampEvent("friend");
  return true;
}
function refreshFriendUI() {
  updateFriendsHint();
  renderFriendRequestToast();
  if (cardTargetId && actors[cardTargetId]) renderPlayerCard();
  if ($("#friends").classList.contains("show")) renderFriends();
}
function sendFriendMessage(kind, toId, reqId, accepted) {
  if (!netOnline || !toId || !canSendFriend()) return false;
  var obj = { t: "social", kind: kind, to: toId, reqId: reqId };
  if (kind === "friendRes") obj.accepted = accepted === true;
  netSend(obj);
  return true;
}
function queueFriendResponse(name, reqId, accepted) {
  var online = onlineActorByName(name);
  if (online && versionAtLeast(online.version, 2, 12) &&
      sendFriendMessage("friendRes", online.id, reqId, accepted)) return;
  friendResOut = friendResOut.filter(function (r) {
    return friendKey(r.name) !== friendKey(name);
  });
  friendResOut.push({ name: name, reqId: reqId,
    accepted: accepted === true, at: Date.now() });
  friendResOut = friendResOut.slice(-20);
  saveFriendRequests();
}
/* Quitar a un amigo es mutuo, como aceptarlo: se avisa por el
   relevo para que también desaparezcas de su lista. Si no está
   en la isla (o su versión aún no entiende el aviso), el aviso
   queda guardado y se entrega en cuanto coincidáis en línea;
   el relevo no guarda mensajes para quien está fuera, así que
   hasta ese momento seguirás en su lista. Las versiones
   antiguas ignoran el aviso sin romperse. */
function queueFriendRemoval(name) {
  var online = onlineActorByName(name);
  var reqId = "fr" + Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
  if (online && versionAtLeastPatch(online.version, 2, 12, 1) &&
      sendFriendMessage("friendRemove", online.id, reqId))
    return "sent";
  friendRemoveOut = friendRemoveOut.filter(function (r) {
    return friendKey(r.name) !== friendKey(name);
  });
  friendRemoveOut.push({ name: name, reqId: reqId, at: Date.now() });
  friendRemoveOut = friendRemoveOut.slice(-20);
  saveFriendRequests();
  return "queued";
}
function removeFriendMutual(name) {
  var online = onlineActorByName(name);
  if (online) {
    clearGrantedNest(online);
    if (me.zone === "nido" && nestHostId === online.id &&
        online.nestPrivate)
      exitVisitedNest("🔒 Has salido del nido de " + online.name,
        "Su nido es solo para amigos y ya no estáis en la lista de los dos.");
  }
  friendsState = friendsState.filter(function (f) {
    return friendKey(f.name) !== friendKey(name);
  });
  saveFriends();
  friendReqIn = friendReqIn.filter(function (r) {
    return friendKey(r.name) !== friendKey(name);
  });
  friendReqOut = friendReqOut.filter(function (r) {
    return friendKey(r.name) !== friendKey(name);
  });
  saveFriendRequests();
  return queueFriendRemoval(name);
}
function receiveFriendRemoval(a) {
  if (!a || a.kind !== "remote") return;
  var wasFriend = isFriend(a.name);
  clearGrantedNest(a);
  if (me.zone === "nido" && nestHostId === a.id && a.nestPrivate)
    exitVisitedNest("🔒 Has salido del nido de " + a.name,
      "Su nido es solo para amigos y ya no estáis en la lista de los dos.");
  friendsState = friendsState.filter(function (f) {
    return friendKey(f.name) !== friendKey(a.name);
  });
  friendReqIn = friendReqIn.filter(function (r) {
    return friendKey(r.name) !== friendKey(a.name);
  });
  friendReqOut = friendReqOut.filter(function (r) {
    return friendKey(r.name) !== friendKey(a.name);
  });
  saveFriends();
  saveFriendRequests();
  if (wasFriend)
    queueToast("star", "⭐ " + a.name + " te ha quitado de su lista",
      "Ya no estáis en la lista de amigos de ninguno de los dos. Podéis seguir jugando y saludándoos en la isla.", null);
  refreshFriendUI();
}
function requestFriend(a) {
  if (!a || a.kind !== "remote") return;
  if (pendingIn(a.name)) { acceptFriendRequest(a.name); return; }
  if (pendingOut(a.name)) {
    queueToast("star", "⏳ Petición ya enviada a " + a.name,
      "Está pendiente: seréis amigos cuando la acepte. Puedes cancelarla en la app Amigos.", null);
    return;
  }
  var until = friendCooldownUntil(a.name);
  if (until) {
    var mins = Math.max(1, Math.ceil((until - Date.now()) / 60000));
    queueToast("star", "⭐ Espera un poquito",
      a.name + " rechazó tu petición hace poco. Podrás volver a pedírsela en unos " +
      mins + (mins === 1 ? " minuto." : " minutos."), null);
    return;
  }
  if (friendsState.length >= 40) {
    queueToast("star", "⭐ Tu lista está llena",
      "Quita a algún amigo para hacer sitio a " + a.name + ".", null);
    return;
  }
  if (!versionAtLeast(a.version, 2, 12)) {
    queueToast("star", "⭐ " + a.name + " tiene una versión antigua",
      "Su juego aún no entiende las peticiones de amistad. Cuando actualice a la v2.12.0 podrás enviarle una; mientras, salúdale o mándale una postal.", null);
    return;
  }
  if (!netOnline) {
    queueToast("star", "⭐ Sin conexión con la isla",
      "La petición necesita el relevo en línea. Inténtalo cuando vuelva la red.", null);
    return;
  }
  var req = { name: a.name, color: a.color, accs: normalizeAccs(a.accs),
    reqId: "fr" + Date.now().toString(36) +
      Math.random().toString(36).slice(2, 8),
    at: Date.now(), accepted: false };
  if (!sendFriendMessage("friendReq", a.id, req.reqId)) {
    queueToast("star", "⭐ Espera un poquito",
      "Has enviado varias peticiones seguidas. Prueba en unos segundos.", null);
    return;
  }
  friendReqOut.push(req);
  saveFriendRequests();
  queueToast("star", "⏳ Petición enviada a " + a.name,
    "Queda pendiente: si la acepta, apareceréis en la lista de amigos de los dos.", "sparkle");
  refreshFriendUI();
}
function cancelFriendRequest(name) {
  var req = pendingOut(name);
  if (!req) return;
  friendReqOut = friendReqOut.filter(function (r) { return r !== req; });
  saveFriendRequests();
  queueFriendResponse(name, req.reqId, false);
  queueToast("star", "⭐ Petición cancelada",
    "Ya no le pides amistad a " + name + ".", null);
  refreshFriendUI();
}
function acceptFriendRequest(name) {
  var req = pendingIn(name);
  if (!req) return;
  if (!addFriendRecord(req.name, req.color, req.accs)) {
    queueToast("star", "⭐ Tu lista está llena",
      "Quita a algún amigo para aceptar a " + req.name + ". Su petición sigue guardada.", null);
    return;
  }
  friendReqIn = friendReqIn.filter(function (r) { return r !== req; });
  friendReqOut = friendReqOut.filter(function (r) {
    return friendKey(r.name) !== friendKey(name);
  });
  saveFriendRequests();
  queueFriendResponse(req.name, req.reqId, true);
  queueToast("star", "⭐ ¡" + req.name + " y tú sois amigos!",
    "Ya estáis en la lista de amigos de los dos.", "sparkle");
  var online = onlineActorByName(req.name);
  if (online) spawnParticles(online, "⭐", 5);
  refreshFriendUI();
}
function rejectFriendRequest(name) {
  var req = pendingIn(name);
  if (!req) return;
  friendReqIn = friendReqIn.filter(function (r) { return r !== req; });
  saveFriendRequests();
  setFriendCooldown(req.name);
  queueFriendResponse(req.name, req.reqId, false);
  queueToast("star", "⭐ Petición rechazada",
    req.name + " no se añade a tu lista. Podrá volver a pedírtela dentro de un rato.", null);
  refreshFriendUI();
}
var friendToastDismissed = null;
function renderFriendRequestToast() {
  var box = $("#friendRequestToast");
  if (!box) return;
  var req = friendReqIn.filter(function (r) {
    return r.reqId !== friendToastDismissed;
  })[0];
  if (!req || !entered) { box.classList.remove("show"); return; }
  var online = onlineActorByName(req.name);
  $("#friendRequestThumb").innerHTML = chickSVG(
    online ? online.color : req.color,
    online ? online.accs : req.accs, false, 2);
  $("#friendRequestTitle").textContent =
    "⭐ " + req.name + " quiere ser tu amigo";
  $("#friendRequestSub").textContent =
    "Si aceptas, apareceréis en la lista de amigos de los dos. Si rechazas, no pasa nada." +
    (friendReqIn.length > 1
      ? " Tienes " + friendReqIn.length + " peticiones en la app Amigos."
      : "");
  $("#friendAcceptBtn").setAttribute("aria-label",
    "Aceptar la petición de amistad de " + req.name);
  $("#friendRejectBtn").setAttribute("aria-label",
    "Rechazar la petición de amistad de " + req.name);
  box.dataset.reqName = req.name;
  box.classList.add("show");
}
function receiveFriendRequest(a, reqId) {
  if (!a || a.kind !== "remote" || !validPlayerId(reqId)) return;
  if (friendCooldownUntil(a.name)) return; /* anti-spam tras rechazar */
  if (isFriend(a.name)) {
    /* Ya estaba en tu lista (de antes): su petición se acepta
       sola para que también aparezcas en la suya */
    queueFriendResponse(a.name, reqId, true);
    return;
  }
  var existing = pendingIn(a.name);
  if (existing) {
    existing.reqId = reqId;
    existing.color = a.color;
    existing.accs = normalizeAccs(a.accs);
    existing.at = Date.now();
    saveFriendRequests();
    return; /* duplicada: sin aviso nuevo */
  }
  if (friendReqIn.length >= 20) return;
  friendReqIn.push({ name: a.name, color: a.color,
    accs: normalizeAccs(a.accs), reqId: reqId, at: Date.now() });
  saveFriendRequests();
  sfx("postcard");
  refreshFriendUI();
}
function receiveFriendResponse(a, reqId, accepted) {
  if (!a || a.kind !== "remote" || !validPlayerId(reqId)) return;
  var incoming = friendReqIn.filter(function (r) {
    return r.reqId === reqId && friendKey(r.name) === friendKey(a.name);
  })[0];
  if (incoming && !accepted) {
    /* Canceló su petición antes de que respondieras */
    friendReqIn = friendReqIn.filter(function (r) { return r !== incoming; });
    saveFriendRequests();
    refreshFriendUI();
    return;
  }
  var req = friendReqOut.filter(function (r) {
    return r.reqId === reqId && friendKey(r.name) === friendKey(a.name);
  })[0];
  if (!req) return;
  if (accepted) {
    if (!addFriendRecord(a.name, a.color, a.accs)) {
      req.accepted = true;
      saveFriendRequests();
      queueToast("star", "⭐ " + a.name + " aceptó tu petición",
        "Pero tu lista está llena: quita a algún amigo y añádele desde la app Amigos.", null);
      refreshFriendUI();
      return;
    }
    friendReqOut = friendReqOut.filter(function (r) { return r !== req; });
    saveFriendRequests();
    queueToast("star", "⭐ ¡" + a.name + " aceptó tu petición!",
      "Ya sois amigos y estáis en la lista de los dos.", "sparkle");
    spawnParticles(a, "⭐", 5);
  } else {
    friendReqOut = friendReqOut.filter(function (r) { return r !== req; });
    saveFriendRequests();
    setFriendCooldown(a.name);
    queueToast("star", "⭐ " + a.name + " no aceptó la petición",
      "No pasa nada: podéis seguir saludándoos y jugando en la isla.", null);
  }
  refreshFriendUI();
}
/* Al ver a un pollito: salen respuestas guardadas y se reenvía
   una vez tu petición pendiente (por si recargaste la página) */
function onRemoteSeenForFriends(a) {
  if (!a || a.kind !== "remote" || !versionAtLeast(a.version, 2, 12)) return;
  /* Aviso de baja guardado: sale en cuanto coincidís en línea
     y su versión ya lo entiende (2.12.1 o más) */
  if (versionAtLeastPatch(a.version, 2, 12, 1)) {
    var removal = friendRemoveOut.filter(function (r) {
      return friendKey(r.name) === friendKey(a.name);
    })[0];
    if (removal &&
        sendFriendMessage("friendRemove", a.id, removal.reqId)) {
      friendRemoveOut = friendRemoveOut.filter(function (r) {
        return r !== removal;
      });
      saveFriendRequests();
    }
  }
  var queued = friendResOut.filter(function (r) {
    return friendKey(r.name) === friendKey(a.name);
  })[0];
  if (queued && sendFriendMessage("friendRes", a.id, queued.reqId, queued.accepted)) {
    friendResOut = friendResOut.filter(function (r) { return r !== queued; });
    saveFriendRequests();
  }
  var out = pendingOut(a.name);
  if (out && !out.accepted && !a._friendReqResent) {
    a._friendReqResent = true;
    sendFriendMessage("friendReq", a.id, out.reqId);
  }
  /* Recuento de votos de nidos: al coincidir con alguien se
     comparte una vez lo que cada uno conoce y se fusiona sin
     duplicar votantes. */
  if (!a._nestVotesShared) {
    a._nestVotesShared = true;
    seedMyVotesInTally();
    shareNestVotesTo(a);
  }
}
function nestRatingFor(name) {
  var r = nestRatings[friendKey(name)];
  return r ? r.stars : 0;
}
/* Tus votos de antes (guardados como nota personal) cuentan
   también en el recuento, como voto tuyo. */
function seedMyVotesInTally() {
  var changed = false;
  Object.keys(nestRatings).forEach(function (key) {
    var r = nestRatings[key];
    if (recordNestVote(r.name, me.name, r.stars, r.at || Date.now()))
      changed = true;
  });
  if (changed) saveNestVoteTally();
  return changed;
}
function recordNestVote(owner, voter, stars, at) {
  owner = cleanDisplayName(owner, "", 16);
  voter = cleanDisplayName(voter, "", 16);
  stars = Math.floor(Number(stars) || 0);
  at = cleanCount(at, 9999999999999) || Date.now();
  if (!owner || !voter || stars < 1 || stars > 5 ||
      friendKey(owner) === friendKey(voter)) return false;
  var oKey = friendKey(owner), vKey = friendKey(voter);
  var entry = nestVoteTally[oKey];
  if (!entry) {
    if (Object.keys(nestVoteTally).length >= 80) return false;
    entry = nestVoteTally[oKey] = { name: owner, votes: {} };
  }
  var existing = entry.votes[vKey];
  if (existing) {
    /* Un voto por votante: si llega otra versión del mismo
       voto, manda la más antigua, la primera que dio. */
    if (at >= existing.at) return false;
    entry.votes[vKey] = { name: voter, stars: stars, at: at };
    return true;
  }
  if (Object.keys(entry.votes).length >= 100) return false;
  entry.votes[vKey] = { name: voter, stars: stars, at: at };
  return true;
}
function nestTallyFor(name) {
  var entry = nestVoteTally[friendKey(name)];
  var sum = 0, count = 0;
  if (entry) Object.keys(entry.votes).forEach(function (vKey) {
    sum += entry.votes[vKey].stars;
    count++;
  });
  return { sum: sum, count: count,
    avg: count ? sum / count : 0 };
}
function nestTallyText(name) {
  var t = nestTallyFor(name);
  if (!t.count) return "Sin votos aún";
  return "★ " + t.avg.toFixed(1).replace(".", ",") + " · " +
    t.count + (t.count === 1 ? " voto" : " votos");
}
function nestVoteRecords() {
  var records = [];
  Object.keys(nestVoteTally).forEach(function (oKey) {
    var entry = nestVoteTally[oKey];
    Object.keys(entry.votes).forEach(function (vKey) {
      var v = entry.votes[vKey];
      records.push({ owner: entry.name, voter: v.name,
        stars: v.stars, at: v.at });
    });
  });
  records.sort(function (a, b) { return b.at - a.at; });
  return records.slice(0, 40);
}
function shareNestVotesTo(a) {
  if (!a || a.kind !== "remote" || !netOnline ||
      !versionAtLeastPatch(a.version, 2, 12, 1)) return false;
  var records = nestVoteRecords();
  if (!records.length || !canSendNestVote()) return false;
  netSend({ t: "social", kind: "nestVotes", to: a.id, votes: records });
  return true;
}
function broadcastNestVotes() {
  Object.keys(actors).map(function (id) { return actors[id]; })
    .filter(function (a) { return a.kind === "remote"; })
    .slice(0, 12)
    .forEach(function (a) { shareNestVotesTo(a); });
}
function refreshNestVoteUI() {
  updateNestRateBox();
  if ($("#nestsApp").classList.contains("show")) renderNestList();
}
function receiveNestVote(a, msg) {
  if (!a || a.kind !== "remote") return;
  var changed = recordNestVote(msg.owner, a.name, msg.stars, Date.now());
  if (!changed) return;
  saveNestVoteTally();
  if (friendKey(msg.owner) === friendKey(me.name))
    queueToast("star", "⭐ " + a.name + " ha votado tu nido",
      "Te ha puesto " + "★".repeat(msg.stars) + ". Tu nido va " +
      nestTallyText(me.name) + " en el recuento que conoce este dispositivo.",
      "sparkle");
  refreshNestVoteUI();
  broadcastNestVotes();
}
function receiveNestVotes(a, msg) {
  if (!a || a.kind !== "remote" || !Array.isArray(msg.votes)) return;
  var changed = false;
  msg.votes.forEach(function (v) {
    if (recordNestVote(v.owner, v.voter, v.stars, v.at)) changed = true;
  });
  if (!changed) return;
  saveNestVoteTally();
  refreshNestVoteUI();
}
/* Votar un nido: una sola vez. Tu voto queda marcado y
   bloqueado en este dispositivo (también tras recargar), entra
   en el recuento y se comparte con el dueño y con quienes
   estén conectados para que su recuento lo incluya. */
function setNestRating(name, stars) {
  if (!name || friendKey(name) === friendKey(me.name)) return false;
  if (nestRatingFor(name)) return false; /* ya votado: bloqueado */
  nestRatings[friendKey(name)] =
    { name: name, stars: stars, at: Date.now() };
  var keys = Object.keys(nestRatings);
  if (keys.length > 80) delete nestRatings[keys[0]];
  saveNestRatings();
  recordNestVote(name, me.name, stars, Date.now());
  saveNestVoteTally();
  var owner = onlineActorByName(name);
  if (owner && netOnline && canSendNestVote())
    netSend({ t: "social", kind: "nestVote", to: owner.id,
      owner: name, stars: stars });
  broadcastNestVotes();
  refreshNestVoteUI();
  return true;
}
function nestStarButtons(name, current) {
  var wrap = document.createElement("span");
  wrap.className = "nest-stars";
  for (var i = 1; i <= 5; i++) {
    (function (stars) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "nest-rate-star" + (stars <= current ? " on" : "");
      b.textContent = "★";
      if (current) {
        /* Ya votado: tu voto queda marcado y bloqueado */
        b.disabled = true;
        b.setAttribute("aria-label",
          "Ya votaste el nido de " + name + " con " + current +
          (current === 1 ? " estrella" : " estrellas") +
          ". No se puede volver a votar.");
      } else {
        b.setAttribute("aria-label",
          "Votar " + stars + (stars === 1 ? " estrella" : " estrellas") +
          " al nido de " + name + ". Solo se puede votar una vez.");
        b.addEventListener("click", function () {
          setNestRating(name, stars);
        });
      }
      b.setAttribute("aria-pressed", String(stars === current));
      wrap.appendChild(b);
    })(i);
  }
  var tally = document.createElement("span");
  tally.className = "nest-tally";
  tally.textContent = nestTallyText(name);
  wrap.appendChild(tally);
  return wrap;
}
function updateNestRateBox() {
  var box = $("#nestRateBox");
  if (!box) return;
  var host = nestHostId ? actors[nestHostId] : null;
  if (!entered || me.zone !== "nido" || !host || decorateMode) {
    box.hidden = true;
    return;
  }
  var current = nestRatingFor(host.name);
  /* Solo la puntuación y cuántos votos tiene, en pequeñito
     arriba a la derecha; las estrellitas de debajo votan. */
  $("#nestRateLabel").textContent = nestTallyText(host.name);
  var stars = $("#nestRateStars");
  stars.innerHTML = "";
  for (var i = 1; i <= 5; i++) {
    (function (n) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "nest-rate-star" + (n <= current ? " on" : "");
      b.textContent = "★";
      if (current) {
        b.disabled = true;
        b.setAttribute("aria-label",
          "Ya votaste este nido con " + current +
          (current === 1 ? " estrella" : " estrellas") +
          ". No se puede volver a votar.");
      } else {
        b.setAttribute("aria-label",
          "Votar " + n + (n === 1 ? " estrella" : " estrellas") +
          " al nido de " + host.name + ". Solo se puede votar una vez.");
        b.addEventListener("click", function () {
          if (setNestRating(host.name, n))
            queueToast("star",
              "⭐ Nido de " + host.name + ": " + "★".repeat(n),
              "Queda bloqueado y entra en el recuento: " +
              nestTallyText(host.name) +
              ". Se comparte con quienes estén conectados.", null);
        });
      }
      b.setAttribute("aria-pressed", String(n === current));
      stars.appendChild(b);
    })(i);
  }
  box.hidden = false;
}
var nestListSignature = "";
function nestListRows() {
  var remotes = Object.keys(actors).map(function (id) { return actors[id]; })
    .filter(function (a) {
      return a.kind === "remote" && (a.nest || a.nestPrivate);
    })
    .sort(function (a, b) {
      var fa = isFriend(a.name) ? 0 : 1, fb = isFriend(b.name) ? 0 : 1;
      return fa - fb || a.name.localeCompare(b.name, "es");
    });
  return {
    remotes: remotes,
    rows: [{ me: true, name: me.name, color: me.color, accs: me.accs,
      zone: me.zone, nest: nestPresenceData(),
      nestPrivate: nestPrivate }].concat(remotes)
  };
}
function nestRowsSignature(rows) {
  return rows.map(function (a) {
    return [a.name, a.zone, a.color, JSON.stringify(a.accs || {}),
      a.nest && a.nest.style,
      a.nest && a.nest.placed && a.nest.placed.length,
      nestRatingFor(a.name), nestTallyText(a.name),
      isFriend(a.name) ? 1 : 0, a.nestPrivate ? 1 : 0].join("|");
  }).join(";");
}
function renderNestList() {
  var list = $("#nestList");
  if (!list) return;
  list.innerHTML = "";
  var data = nestListRows(), remotes = data.remotes, rows = data.rows;
  rows.forEach(function (a) {
    var row = document.createElement("div");
    row.className = "nest-row";
    var thumb = document.createElement("div");
    thumb.className = "friend-thumb";
    thumb.setAttribute("aria-hidden", "true");
    thumb.innerHTML = chickSVG(a.color, a.accs, false, 2);
    var info = document.createElement("div");
    info.className = "friend-info";
    var nm = document.createElement("div");
    nm.className = "friend-name";
    nm.textContent = "🏠 " + a.name + (a.me ? " (tú)" : isFriend(a.name) ? " ⭐" : "");
    var meta = document.createElement("div");
    meta.className = "nest-meta";
    var where = a.me ? "tu nido" : a.zone === "nido" ? "en un nido" :
      a.zone === "faroInt" ? "en el Faro" : ZONES[a.zone].name;
    if (a.nestPrivate && !a.me) {
      /* Su estilo y sus muebles no viajan en la presencia: no se
         inventa un «Nido clásico · 0 muebles», que era justo el
         fallo que se veía. Se ven al entrar con la llave. */
      meta.textContent = "🔒 Nido privado · solo amigos · " + where;
    } else {
      var style = nestStyle(a.nest && a.nest.style);
      var placed = a.nest && Array.isArray(a.nest.placed) ? a.nest.placed.length : 0;
      meta.textContent = style.emoji + " " + style.name + " · " +
        placed + (placed === 1 ? " mueble" : " muebles") + " · " + where;
    }
    info.appendChild(nm); info.appendChild(meta);
    if (!a.me) info.appendChild(nestStarButtons(a.name, nestRatingFor(a.name)));
    else {
      var ownTally = document.createElement("span");
      ownTally.className = "nest-stars";
      var ownText = document.createElement("span");
      ownText.className = "nest-tally";
      ownText.textContent = nestTallyText(a.name);
      ownTally.appendChild(ownText);
      info.appendChild(ownTally);
    }
    var btns = document.createElement("div");
    btns.className = "friend-btns";
    var visit = document.createElement("button");
    visit.type = "button"; visit.className = "wardrobe-btn";
    var blocked = !a.me && !canVisitNest(a);
    visit.textContent = a.me ? "🏠 Ir a mi nido"
      : blocked ? "🔒 Solo amigos" : "🏠 Entrar";
    visit.disabled = blocked;
    visit.setAttribute("aria-label",
      a.me ? "Ir a tu nido"
        : blocked ? "El nido de " + a.name + " es solo para sus amigos"
        : "Entrar en el nido de " + a.name);
    visit.addEventListener("click", function () {
      if (blocked) return;
      closeNests();
      if (a.me) setZone("nido", true);
      else visitRemoteNest(a);
    });
    btns.appendChild(visit);
    row.appendChild(thumb); row.appendChild(info); row.appendChild(btns);
    list.appendChild(row);
  });
  if (!remotes.length) {
    var empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Ahora mismo no hay otros jugadores conectados con nido. Cuando entre alguien, su nido aparecerá aquí para visitarlo y calificarlo.";
    list.appendChild(empty);
  }
  nestListSignature = nestRowsSignature(rows);
}
function refreshNestListIfOpen() {
  if (!$("#nestsApp").classList.contains("show")) return;
  /* Solo se repinta si algo visible cambió: la presencia llega cada pocos
     segundos y repintar siempre cortaría clics y foco en las estrellitas. */
  if (nestRowsSignature(nestListRows().rows) === nestListSignature) return;
  renderNestList();
}
function renderFriendRequests() {
  var inWrap = $("#friendRequestsInWrap"), outWrap = $("#friendRequestsOutWrap");
  if (!inWrap || !outWrap) return;
  inWrap.style.display = friendReqIn.length ? "" : "none";
  outWrap.style.display = friendReqOut.length ? "" : "none";
  var inList = $("#friendRequestsIn"), outList = $("#friendRequestsOut");
  inList.innerHTML = ""; outList.innerHTML = "";
  function rowFor(req, incoming) {
    var online = onlineActorByName(req.name);
    var row = document.createElement("div");
    row.className = "friend-row friend-request-row";
    var thumb = document.createElement("div");
    thumb.className = "friend-thumb";
    thumb.setAttribute("aria-hidden", "true");
    thumb.innerHTML = chickSVG(online ? online.color : req.color,
      online ? online.accs : req.accs, false, 2);
    var info = document.createElement("div");
    info.className = "friend-info";
    var nm = document.createElement("div");
    nm.className = "friend-name";
    nm.textContent = (incoming ? "⭐ " : "⏳ ") + req.name;
    var st = document.createElement("div");
    st.className = "friend-status";
    st.textContent = incoming
      ? "Quiere ser tu amigo. Si aceptas, estaréis en la lista de los dos."
      : req.accepted
        ? "Aceptó tu petición: haz sitio en tu lista para añadirle."
        : "Petición pendiente de respuesta" +
          (online ? " · está en la isla ahora" : " · ahora no está en la isla");
    info.appendChild(nm); info.appendChild(st);
    var btns = document.createElement("div");
    btns.className = "friend-btns";
    function addBtn(text, fn, label) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "wardrobe-btn"; b.textContent = text;
      if (label) b.setAttribute("aria-label", label);
      b.addEventListener("click", fn);
      btns.appendChild(b);
    }
    if (incoming) {
      addBtn("⭐ Aceptar", function () { acceptFriendRequest(req.name); },
        "Aceptar la petición de amistad de " + req.name);
      addBtn("Rechazar", function () { rejectFriendRequest(req.name); },
        "Rechazar la petición de amistad de " + req.name);
    } else if (req.accepted) {
      addBtn("⭐ Añadir ahora", function () {
        if (addFriendRecord(req.name, req.color, req.accs)) {
          friendReqOut = friendReqOut.filter(function (r) { return r !== req; });
          saveFriendRequests();
          friendsMessage("⭐ " + req.name + " ya está en tu lista de amigos.");
        } else friendsMessage("Tu lista sigue llena: quita a algún amigo primero.", true);
        refreshFriendUI();
      });
      addBtn("Cancelar", function () { cancelFriendRequest(req.name); });
    } else {
      addBtn("Cancelar petición", function () { cancelFriendRequest(req.name); },
        "Cancelar tu petición de amistad a " + req.name);
    }
    row.appendChild(thumb); row.appendChild(info); row.appendChild(btns);
    return row;
  }
  friendReqIn.forEach(function (r) { inList.appendChild(rowFor(r, true)); });
  friendReqOut.forEach(function (r) { outList.appendChild(rowFor(r, false)); });
}
function isFriend(name) {
  return friendsState.some(function (f) {
    return f.name.toLowerCase() === String(name || "").toLowerCase();
  });
}
function unreadPostcards() {
  return postcardsState.filter(function (p) { return !p.read; }).length;
}
function onlineActorByName(name) {
  var found = null;
  Object.keys(actors).forEach(function (id) {
    var a = actors[id];
    if (!found && a.kind === "remote" &&
        a.name.toLowerCase() === String(name || "").toLowerCase()) found = a;
  });
  return found;
}
function updateFriendsHint() {
  var hint = $("#friendsMenuHint");
  if (hint) hint.textContent = friendReqIn.length
    ? "⭐ " + friendReqIn.length +
      (friendReqIn.length === 1 ? " petición de amistad" : " peticiones de amistad")
    : friendReqOut.length
      ? "⏳ " + friendReqOut.length +
        (friendReqOut.length === 1 ? " petición pendiente" : " peticiones pendientes")
      : friendsState.length
        ? friendsState.length + (friendsState.length === 1 ? " amigo" : " amigos")
        : "tus amigos";
  var pcHint = $("#postcardsMenuHint");
  var unread = unreadPostcards();
  if (pcHint) pcHint.textContent = unread
    ? "💌 " + unread + (unread === 1 ? " postal nueva" : " postales nuevas")
    : postcardsState.length
      ? postcardsState.length +
        (postcardsState.length === 1 ? " postal guardada" : " postales guardadas")
      : "tu buzón";
  updateNestPostBtn();
}
function updateNestPostBtn() {
  var btn = $("#nestPostBtn");
  if (!btn) return;
  btn.classList.toggle("own-unread", !nestHostId);
  if (!entered || me.zone !== "nido" || decorateMode) {
    btn.style.display = "none";
    updateNestRateBox();
    return;
  }
  if (nestHostId) {
    btn.style.display = "";
    btn.textContent = "💌 Dejar una postal en este nido";
  } else if (unreadPostcards() > 0) {
    btn.style.display = "";
    btn.textContent = "💌 Tienes " + unreadPostcards() +
      (unreadPostcards() === 1 ? " postal nueva" : " postales nuevas");
  } else btn.style.display = "none";
  updateNestRateBox();
}
$("#nestPostBtn").addEventListener("click", function () {
  if (nestHostId) {
    var host = actors[nestHostId];
    if (host) openPostcardComposer(host, true);
  } else { openTopMenu(); openPostcards(); }
});
function toggleFriend(a) {
  if (!a || a.kind === "me") return;
  if (a.kind === "bot") {
    queueToast("star", "🐣 " + a.name + " es del barrio",
      "Los pollitos del barrio no se añaden como amigos: la lista es para jugadores reales. ¡Salúdale!", null);
    return;
  }
  if (isFriend(a.name)) {
    var removal = removeFriendMutual(a.name);
    queueToast("star", "⭐ " + a.name + " ya no está en tu lista",
      removal === "sent"
        ? "También desapareces de su lista: la amistad es mutua al aceptarla y al quitarla. Para volver a ser amigos, envíale una petición y tendrá que aceptarla."
        : "Se le avisará para que también desaparezcas de su lista en cuanto coincidan los dos en la isla; hasta entonces seguirás en la suya, porque el relevo no guarda avisos para quien está fuera. Para volver a ser amigos, envíale una petición y tendrá que aceptarla.",
      null);
    refreshFriendUI();
    return;
  }
  requestFriend(a);
}
function friendsMessage(text, warn) {
  var m = $("#friendsMsg");
  m.textContent = text;
  m.className = "panel-msg show" + (warn ? " warn" : "");
}
function renderFriends() {
  renderFriendRequests();
  var list = $("#friendList");
  list.innerHTML = "";
  if (!friendsState.length) {
    var empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Todavía no tienes amigos en la lista. Toca a un jugador real, envíale una petición desde su tarjeta y, si la acepta, apareceréis en la lista de los dos. Los pollitos del barrio no se pueden añadir.";
    list.appendChild(empty);
  }
  friendsState.forEach(function (f) {
    var online = onlineActorByName(f.name);
    /* Si está en línea, su aspecto de ahora manda sobre el guardado */
    var color = online ? online.color : f.color;
    var accs = online ? online.accs : f.accs;
    var row = document.createElement("div");
    row.className = "friend-row";
    var thumb = document.createElement("div");
    thumb.className = "friend-thumb";
    thumb.setAttribute("aria-hidden", "true");
    thumb.innerHTML = chickSVG(color, accs, false, 2);
    var info = document.createElement("div");
    info.className = "friend-info";
    var nm = document.createElement("div");
    nm.className = "friend-name";
    nm.textContent = "⭐ " + f.name;
    var st = document.createElement("div");
    st.className = "friend-status";
    if (online) {
      st.innerHTML = '<span class="on">🟢 En la isla ahora</span> · ' +
        (online.zone === "nido" ? "en un nido" :
          online.zone === "faroInt" ? "en el Faro" : ZONES[online.zone].name);
    } else {
      st.textContent = "⚪ No está en la isla ahora";
    }
    info.appendChild(nm); info.appendChild(st);
    var btns = document.createElement("div");
    btns.className = "friend-btns";
    if (online && online.kind === "remote" &&
        (online.nest || online.nestPrivate)) {
      var visit = document.createElement("button");
      visit.type = "button"; visit.className = "wardrobe-btn";
      visit.textContent = "🏠 Visitar su nido";
      visit.addEventListener("click", function () {
        closeFriends();
        visitRemoteNest(online);
      });
      btns.appendChild(visit);
    }
    if (online) {
      var post = document.createElement("button");
      post.type = "button"; post.className = "wardrobe-btn";
      post.textContent = "💌 Postal";
      post.addEventListener("click", function () {
        closeFriends(true);
        openPostcardComposer(online, false);
      });
      btns.appendChild(post);
    }
    var remove = document.createElement("button");
    remove.type = "button"; remove.className = "wardrobe-btn";
    remove.textContent = "Quitar";
    remove.setAttribute("aria-label", "Quitar a " + f.name + " de tu lista de amigos");
    remove.addEventListener("click", function () {
      var removal = removeFriendMutual(f.name);
      updateFriendsHint();
      renderFriends();
      friendsMessage(f.name + " ya no está en tu lista de amigos." +
        (removal === "sent"
          ? " También desapareces de la suya."
          : " Se le avisará para que también desaparezcas de la suya en cuanto coincidan los dos en la isla; hasta entonces seguirás en su lista."));
    });
    btns.appendChild(remove);
    row.appendChild(thumb); row.appendChild(info); row.appendChild(btns);
    list.appendChild(row);
  });
}
function renderPostcards() {
  var plist = $("#postcardList");
  plist.innerHTML = "";
  if (!postcardsState.length) {
    var pempty = document.createElement("p");
    pempty.className = "empty-note";
    pempty.textContent = "Tu buzón está vacío. Cuando un pollito te envíe una postal, o te deje una en tu nido, aparecerá aquí.";
    plist.appendChild(pempty);
  }
  postcardsState.forEach(function (p) {
    var card = document.createElement("div");
    card.className = "postcard-item";
    var from = document.createElement("div");
    from.className = "pc-from";
    from.textContent = "💌 De " + p.from + (p.nest ? " · dejada en tu nido 🏠" : "");
    var text = document.createElement("p");
    text.className = "pc-text";
    text.textContent = "«" + p.text + "»";
    var meta = document.createElement("div");
    meta.className = "pc-meta";
    meta.textContent = p.at
      ? new Date(p.at).toLocaleDateString("es-ES",
          { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
      : "";
    card.appendChild(from); card.appendChild(text); card.appendChild(meta);
    plist.appendChild(card);
  });
}
function openFriends() {
  renderFriends();
  $("#friendsMsg").className = "panel-msg";
  if (friendReqIn.length)
    friendsMessage("⭐ Tienes " + friendReqIn.length +
      (friendReqIn.length === 1 ? " petición de amistad" : " peticiones de amistad") +
      " esperando tu respuesta.");
  $("#friends").classList.add("show");
  showInPhone("friends", "friendsBtn");
  resetModalScroll("#friends");
  updateFriendsHint();
  $("#closeFriends").focus();
}
function closeFriends(keepPhone) {
  $("#friends").classList.remove("show");
  hideFromPhone("friends", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
$("#friendsBtn").addEventListener("click", openFriends);
$("#closeFriends").addEventListener("click", closeFriends);
$("#friends").addEventListener("click", function (e) { if (e.target === this) closeFriends(); });
function openPostcards() {
  /* Al abrir el buzón, las postales quedan leídas */
  var hadUnread = unreadPostcards() > 0;
  postcardsState.forEach(function (p) { p.read = true; });
  savePostcards();
  renderPostcards();
  var msg = $("#postcardsMsg");
  if (hadUnread) {
    msg.textContent = "💌 Aquí están tus postales. ¡Qué bonitas!";
    msg.className = "panel-msg show";
  } else msg.className = "panel-msg";
  $("#postcardsApp").classList.add("show");
  showInPhone("postcardsApp", "postcardsBtn");
  resetModalScroll("#postcardsApp");
  updateFriendsHint();
  $("#closePostcards").focus();
}
function closePostcards(keepPhone) {
  $("#postcardsApp").classList.remove("show");
  hideFromPhone("postcardsApp", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
$("#postcardsBtn").addEventListener("click", openPostcards);
$("#closePostcards").addEventListener("click", closePostcards);
$("#postcardsApp").addEventListener("click", function (e) { if (e.target === this) closePostcards(); });
/* Lista de nidos de jugadores conectados: se abre tocando el
   conjunto de nidos del mapa, junto a tu nido apartado. */
function openNests() {
  renderNestList();
  $("#nestsApp").classList.add("show");
  showInPhone("nestsApp", "mapBtn");
  resetModalScroll("#nestsApp");
  $("#closeNests").focus();
}
function closeNests(keepPhone) {
  $("#nestsApp").classList.remove("show");
  hideFromPhone("nestsApp", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
$("#closeNests").addEventListener("click", closeNests);
$("#nestsApp").addEventListener("click", function (e) { if (e.target === this) closeNests(); });
$("#friendAcceptBtn").addEventListener("click", function () {
  var name = $("#friendRequestToast").dataset.reqName;
  if (name) acceptFriendRequest(name);
});
$("#friendRejectBtn").addEventListener("click", function () {
  var name = $("#friendRequestToast").dataset.reqName;
  if (name) rejectFriendRequest(name);
});
$("#friendLaterBtn").addEventListener("click", function () {
  var req = pendingIn($("#friendRequestToast").dataset.reqName || "");
  friendToastDismissed = req ? req.reqId : null;
  renderFriendRequestToast();
  queueToast("star", "⭐ Petición guardada",
    "Puedes aceptarla o rechazarla cuando quieras en la app Amigos de tu 📱 PioMóvil.", null);
});

/* Postal: frases bonitas, vista previa y envío */
var POSTCARD_PHRASES = [
  "¡Qué alegría verte en la isla! 🐣",
  "Tu nido es el más bonito de la isla 🏠",
  "¿Patinamos juntos en la pista de hielo? ❄️",
  "Te guardo un muffin en la cafetería 🧁",
  "¡Eres un pollito estupendo! ⭐",
  "Que tu día sea tan bonito como la aurora 🌌",
  "¡A pescar maíces juntos! 🎣🌽",
  "Un abrazo calentito entre la nieve 💛"
];
var postcardTarget = null; /* {id, name, kind, nest} */
var postcardFromFriends = false;
var postcardPhrase = "";
function postcardMessage(text, warn) {
  var m = $("#postcardMsg");
  m.textContent = text;
  m.className = "panel-msg show" + (warn ? " warn" : "");
}
function refreshPostcardPreview() {
  var typed = filterText($("#postcardText").value).trim().slice(0, 120);
  var body = typed || postcardPhrase;
  $("#pcPreviewBody").textContent = body || "Elige una frase…";
  $("#pcPreviewTo").textContent = postcardTarget
    ? "Para " + postcardTarget.name + (postcardTarget.nest ? " · en su nido 🏠" : "")
    : "Para un pollito";
  $("#pcPreviewSign").textContent = "Con cariño, " + (me.name || "tu pollito") + " 🐣";
  document.querySelectorAll("#phraseGrid .phrase-chip").forEach(function (chip) {
    chip.classList.toggle("sel", !typed && chip.dataset.phrase === postcardPhrase);
  });
}
function openPostcardComposer(a, inNest) {
  if (!a || a.kind === "me") return;
  if (a.kind === "bot") {
    showBubble(me, "💌 Las postales son solo para jugadores reales", 2800);
    return;
  }
  postcardFromFriends = phoneAppPanelId === "friends";
  postcardTarget = { id: a.id, name: a.name, kind: a.kind, nest: !!inNest };
  postcardPhrase = POSTCARD_PHRASES[0];
  $("#postcardText").value = "";
  $("#postcardHint").textContent = inNest
    ? "Deja una postal en el nido de " + a.name + ": la recibirá al momento y quedará en su buzón."
    : "Envía una postal a " + a.name + ": la recibirá al momento y quedará en su buzón.";
  $("#postcardMsg").className = "panel-msg";
  var grid = $("#phraseGrid");
  grid.innerHTML = "";
  POSTCARD_PHRASES.forEach(function (phrase) {
    var chip = document.createElement("button");
    chip.type = "button";
    chip.className = "phrase-chip";
    chip.dataset.phrase = phrase;
    chip.textContent = phrase;
    chip.addEventListener("click", function () {
      postcardPhrase = phrase;
      $("#postcardText").value = "";
      refreshPostcardPreview();
      sfx("pop");
    });
    grid.appendChild(chip);
  });
  refreshPostcardPreview();
  $("#postcard").classList.add("show");
  if (postcardFromFriends) showInPhone("postcard", "friendsBtn");
  var pcBack = $("#postcard .modal-back");
  if (pcBack) pcBack.style.display = postcardFromFriends ? "" : "none";
  resetModalScroll("#postcard");
  $("#closePostcard").focus();
}
function closePostcard(keepPhone) {
  $("#postcard").classList.remove("show");
  hideFromPhone("postcard", keepPhone);
  postcardTarget = null;
  postcardFromFriends = false;
}
$("#closePostcard").addEventListener("click", closePostcard);
$("#postcard").addEventListener("click", function (e) { if (e.target === this) closePostcard(); });
$("#postcardText").addEventListener("input", refreshPostcardPreview);
function receivePostcard(fromName, text, inNest) {
  var clean = filterText(text || "").trim().slice(0, 120);
  var from = cleanDisplayName(fromName, "Un pollito", 16);
  if (!clean) return;
  postcardsState.unshift({ from: from, text: clean, at: Date.now(),
    nest: !!inNest, read: $("#postcardsApp").classList.contains("show") });
  postcardsState = postcardsState.slice(0, 40);
  savePostcards();
  stampEvent("postcard", { sent: false });
  updateFriendsHint();
  if ($("#postcardsApp").classList.contains("show")) renderPostcards();
  if ($("#memories").classList.contains("show")) renderMemories();
  queueToast("mail", "💌 Postal de " + from,
    (inNest ? "Te la ha dejado en tu nido: " : "") + "«" + clean + "»" +
    " · Léela en la app Postales 💌.", "postcard");
}
$("#sendPostcardBtn").addEventListener("click", function () {
  if (!postcardTarget) { closePostcard(); return; }
  var typed = filterText($("#postcardText").value).trim().slice(0, 120);
  var text = typed || postcardPhrase;
  if (!text) { postcardMessage("Elige una frase o escribe la tuya 💌", true); return; }
  var target = postcardTarget;
  if (target.kind === "bot") {
    /* Los pollitos del barrio no reciben postales */
    closePostcard();
    showBubble(me, "💌 Las postales son solo para jugadores reales", 2800);
    return;
  }
  var a = actors[target.id];
  if (!a || a.kind !== "remote") {
    postcardMessage(target.name + " ya no está en la isla. Las postales llegan al momento, cuando está en línea; inténtalo cuando vuelva. 💌", true);
    return;
  }
  if (!netOnline) {
    postcardMessage("Ahora mismo no hay conexión con la isla, así que la postal no puede salir. Inténtalo en un momento. 💌", true);
    return;
  }
  if (!canSendSocial()) {
    postcardMessage("Espera un poquito antes de enviar más postales 🐣", true);
    return;
  }
  netSend({ t: "social", kind: "postcard", to: target.id, text: text, nest: target.nest });
  stampEvent("postcard", { sent: true });
  var backToFriends = postcardFromFriends;
  closePostcard(backToFriends);
  if (backToFriends) openFriends();
  showBubble(me, "💌 Postal enviada a " + target.name, 2800);
  sfx("postcard");
  queueToast("mail", "💌 Postal enviada",
    target.nest
      ? "Has dejado tu postal en el nido de " + target.name + "."
      : target.name + " la recibirá al momento en su buzón.", null);
});


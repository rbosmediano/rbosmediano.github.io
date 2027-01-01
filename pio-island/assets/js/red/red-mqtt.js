"use strict";
/* Pio Island · multijugador: relevo MQTT cifrado e identidad firmada
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Red: relevo MQTT cifrado ---------- */
var BROKERS = [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt",
  "wss://test.mosquitto.org:8081/mqtt"
];
var TOPIC = PIO_TOPIC;
/* Canal heredado de la versión anterior: se escucha y se
   publica tambien ahi para seguir viendo a quien aun no ha
   actualizado (y que te vea). Cada mensaje lleva su numero
   de secuencia, asi que la copia que llega por el otro canal
   se descarta como repetida (alreadySeenSeq). */
var LEGACY_TOPIC = PIO_LEGACY_TOPIC;
var mqttClient = null, netOnline = false, brokerIdx = 0, connectTimer = null, retryTimer = null;
var netGen = 0, failedGen = -1, mqttFallbackTried = false;
var cryptoKeyPromises = {};

function getKey(topic) {
  if (!cryptoKeyPromises[topic]) {
    var material = topic === LEGACY_TOPIC
      ? PIO_LEGACY_KEY_MATERIAL : PIO_KEY_MATERIAL;
    cryptoKeyPromises[topic] = crypto.subtle.digest("SHA-256",
      new TextEncoder().encode(material))
      .then(function (hash) {
        return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
      });
  }
  return cryptoKeyPromises[topic];
}
function b64encode(bytes) {
  var s = "";
  for (var i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return btoa(s);
}
function b64decode(str) {
  var s = atob(str), bytes = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}
function encryptPayload(obj, topic) {
  return getKey(topic).then(function (key) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key,
      new TextEncoder().encode(JSON.stringify(obj)))
      .then(function (cipher) {
        var out = new Uint8Array(12 + cipher.byteLength);
        out.set(iv); out.set(new Uint8Array(cipher), 12);
        return b64encode(out);
      });
  });
}
function decryptPayload(str, topic) {
  /* El tema del relevo es público: puede llegar basura que no
     sea base64 ni un mensaje nuestro. Se descarta en silencio,
     sin errores en consola. */
  var bytes;
  try { bytes = b64decode(str); } catch (e) { return Promise.resolve(null); }
  if (bytes.length < 13) return Promise.resolve(null);
  return getKey(topic).then(function (key) {
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
  }).then(function (plain) { return JSON.parse(new TextDecoder().decode(plain)); });
}

function remoteCount() {
  return Object.keys(actors).filter(function (id) { return actors[id].kind === "remote"; }).length;
}
function updateStatus() {
  var el = $("#status"), txt = $("#statusText");
  el.classList.toggle("online", netOnline);
  el.classList.toggle("offline", !netOnline && entered && !connecting);
  if (netOnline) {
    var n = 1 + remoteCount();
    txt.textContent = "En línea · " + n + (n === 1 ? " pollito" : " pollitos");
  } else if (connecting) txt.textContent = "Conectando…";
  else txt.textContent = "Sin conexión";
  el.title = netOnline ? "Multijugador en línea"
    : connecting ? "Conectando con el relevo…"
    : "Sin conexión: juegas con los pollitos del barrio";
}
var connecting = false;

/* ---------- Identidad firmada de sesión ----------
   Sin cuentas ni servidor propio no se puede impedir que alguien
   entre con el apodo que quiera, pero sí que se haga pasar por
   un pollito que ya está en la plaza: cada sesión genera un par
   de claves efímero, la presencia anuncia la clave pública y
   cada mensaje va firmado. Una vez visto un id con su clave,
   ningún mensaje con ese id se acepta sin su firma (ni chat, ni
   movimientos, ni «bye» para echarlo), y la clave queda atada
   10 minutos tras su salida. Las versiones antiguas no firman:
   se les acepta como antes, con límites anti-spam, pero nadie
   puede «mejorar» su id con otra clave a mitad de sesión.
   Los campos nuevos (v, seq, pub, sig) los ignoran las
   versiones antiguas: el tema y el formato de siempre. */
var MAX_REMOTES = 60;
var sendSeq = Math.floor(Math.random() * 1000000000);
var identity = null, identityPromise = null;
var byeSent = false;
function stableStringify(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v))
    return "[" + v.map(stableStringify).join(",") + "]";
  return "{" + Object.keys(v).sort().map(function (k) {
    return JSON.stringify(k) + ":" + stableStringify(v[k]);
  }).join(",") + "}";
}
function ensureIdentity() {
  if (identityPromise) return identityPromise;
  if (!window.crypto || !crypto.subtle) {
    identityPromise = Promise.resolve(null);
    return identityPromise;
  }
  identityPromise = crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]
  ).then(function (pair) {
    return crypto.subtle.exportKey("jwk", pair.publicKey).then(function (jwk) {
      identity = { privateKey: pair.privateKey,
        pub: { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y } };
      return identity;
    });
  }).catch(function () { identity = null; return null; });
  return identityPromise;
}
ensureIdentity();
function signMessage(obj) {
  if (!identity) return Promise.resolve(obj);
  var unsigned = {};
  Object.keys(obj).forEach(function (k) { unsigned[k] = obj[k]; });
  return crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" },
    identity.privateKey, new TextEncoder().encode(stableStringify(unsigned))
  ).then(function (sig) {
    obj.sig = b64encode(new Uint8Array(sig));
    return obj;
  }).catch(function () { return obj; });
}
/* lightNew: en el latido de presencia, el canal nuevo recibe
   una copia ligera (sin nido, mascotas de casa ni perfil, que
   es lo que pesa) y el heredado la completa de siempre, para
   que quien no ha actualizado siga viéndolo todo. Mismo seq:
   quien escucha los dos canales descarta la segunda copia.
   Cada copia va firmada por separado, porque su contenido
   difiere; el receptor nuevo conserva lo que ya tenía cuando
   llega la ligera (ver applyPresence). */
function netSend(obj, lightNew) {
  if (!mqttClient || !netOnline) return Promise.resolve(false);
  var client = mqttClient;
  obj.id = myId;
  obj.ts = Date.now();
  obj.v = 2;
  obj.seq = ++sendSeq;
  return Promise.resolve(identityPromise).then(function () {
    if (obj.t === "presence" && identity) obj.pub = identity.pub;
    if (!lightNew) return signMessage(obj).then(function (signed) {
      return [signed, signed];
    });
    var light = {};
    Object.keys(obj).forEach(function (k) { light[k] = obj[k]; });
    delete light.nest;
    delete light.homePets;
    delete light.profile;
    light.light = true;
    return Promise.all([signMessage(light), signMessage(obj)]);
  }).then(function (variants) {
    /* El mismo mensaje, cifrado para cada canal: el nuevo y el
       heredado de la versión anterior */
    return Promise.all([
      encryptPayload(variants[0], TOPIC),
      encryptPayload(variants[1], LEGACY_TOPIC)
    ]);
  }).then(function (payloads) {
    /* Aunque estés saliendo (netOnline ya en false), si el cliente
       sigue vivo el mensaje sale: así el «bye» llega de verdad */
    if (mqttClient === client) {
      client.publish(TOPIC, payloads[0], { qos: 0 });
      client.publish(LEGACY_TOPIC, payloads[1], { qos: 0 });
    }
    return true;
  }).catch(function () { return false; });
}
function sendBye() {
  if (!entered || byeSent) return;
  byeSent = true;
  netSend({ t: "bye" });
}
function netSendPresence(lightNew) {
  netSend({
    t: "presence", name: me.name, color: me.color,
    /* Conjunto equipado por ranuras (nuevo) + accesorio principal
       (antiguo): un jugador con la versión anterior ve al menos
       el de cabeza y no se rompe. */
    accs: { head: me.accs.head, eyes: me.accs.eyes, neck: me.accs.neck, body: me.accs.body, hands: me.accs.hands, back: me.accs.back, feet: me.accs.feet },
    acc: primaryAcc(me.accs),
    zone: me.zone, x: +me.x.toFixed(1), y: +me.y.toFixed(1),
    facing: me.facing, dir: me.dir, sitting: me.sitting,
    seatLift: me.sitting ? Math.round((me.seatLift || 0) * 100) / 100 : 0,
    /* En qué asiento estás (v3.2.3): quien te vea te coloca
       sobre ese banco tal como se dibuja en su pantalla,
       aunque el editor lo haya movido o cambiado de tamaño.
       Las versiones antiguas ignoran este campo. */
    seatKey: me.sitting ? (me.seatKey || "") : "",
    activity: me.activity || "",
    /* Mascota que te sigue (solo una) y decoración de tu nido,
       para que puedan visitarte y verla. Las versiones antiguas
       ignoran estos campos sin romperse. */
    pet: me.pet ? { id: me.pet.id, name: me.pet.name, acc: me.pet.acc || "" } : null,
    /* Mascotas que se quedan en tu nido, para quien te visite */
    homePets: nestPrivate ? [] : ownHomePets(),
    nest: nestPrivate ? null : nestPresenceData(),
    nestPrivate: nestPrivate,
    /* Versión del juego: permite saber si el otro pollito
       entiende el escondite para 4 y las peticiones de amistad.
       Las versiones antiguas ignoran este campo. */
    ver: VERSION,
    /* Perfil social público (opcional, v2.19.0) */
    profile: ownSocialProfile(true),
    /* Insignia ADMIN (opcional, v2.22.0): solo viaja si la
       llevas puesta, para que se vea en tu tarjeta. Nunca
       viaja el código ni ningún dato más; las versiones
       antiguas ignoran este campo sin romperse. */
    adminBadge: typeof adminMode !== "undefined" && adminMode === true,
    /* Rango de la Agencia Pío (v2.26.0): solo el número de
       rango, para verlo en tu tarjeta. Las versiones antiguas
       lo ignoran sin romperse. */
    agentRank: agentRank(),
    /* Nivel de pollito (v2.29.0): solo el número, para verlo
       en tu tarjeta. Las versiones antiguas lo ignoran. */
    level: myLevel(),
    nestHost: (me.zone === "nido" || me.zone === "jardin") ? (nestHostId || myId) : null
  }, lightNew === true);
}
var lastPosSent = 0;
function netSendPos(now) {
  if (now - lastPosSent < 160) return;
  lastPosSent = now;
  netSend({
    t: "pos", zone: me.zone, x: +me.x.toFixed(1), y: +me.y.toFixed(1),
    facing: me.facing, dir: me.dir, walking: me.walking, sitting: me.sitting,
    seatLift: me.sitting ? Math.round((me.seatLift || 0) * 100) / 100 : 0,
    seatKey: me.sitting ? (me.seatKey || "") : "",
    nestHost: (me.zone === "nido" || me.zone === "jardin") ? (nestHostId || myId) : null
  });
}

/* ---------- Validación de lo que llega por el relevo ----------
   Todo lo remoto es sospechoso hasta demostrar lo contrario:
   formato estricto por tipo de mensaje, coordenadas numéricas
   acotadas a la zona, textos filtrados, firma comprobada y
   límites de ritmo por pollito. Nadie aparece en la plaza sin
   una presencia válida primero, y hay techo de pollitos. */
function validPlayerId(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]{6,40}$/.test(id);
}
function validPub(pub) {
  return !!pub && typeof pub === "object" && !Array.isArray(pub) &&
    pub.kty === "EC" && pub.crv === "P-256" &&
    typeof pub.x === "string" && typeof pub.y === "string" &&
    /^[A-Za-z0-9_-]{40,50}$/.test(pub.x) &&
    /^[A-Za-z0-9_-]{40,50}$/.test(pub.y);
}
function pubFingerprint(pub) { return pub.x + "." + pub.y; }
var remoteKeyCache = {};
function importRemoteKey(pub) {
  var fp = pubFingerprint(pub);
  if (!remoteKeyCache[fp]) {
    if (Object.keys(remoteKeyCache).length > 200) remoteKeyCache = {};
    remoteKeyCache[fp] = crypto.subtle.importKey("jwk",
      { kty: "EC", crv: "P-256", x: pub.x, y: pub.y, ext: true },
      { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]
    ).catch(function () { delete remoteKeyCache[fp]; return null; });
  }
  return remoteKeyCache[fp];
}
function verifySignedMessage(msg, pub) {
  if (!validPub(pub) || typeof msg.sig !== "string" || msg.sig.length > 200)
    return Promise.resolve(false);
  var sig;
  try { sig = b64decode(msg.sig); } catch (e) { return Promise.resolve(false); }
  if (sig.length !== 64) return Promise.resolve(false);
  var unsigned = {};
  Object.keys(msg).forEach(function (k) {
    if (k !== "sig") unsigned[k] = msg[k];
  });
  return importRemoteKey(pub).then(function (key) {
    if (!key) return false;
    return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, sig,
      new TextEncoder().encode(stableStringify(unsigned)));
  }).catch(function () { return false; });
}
var RATE_LIMITS = {
  presence: [4, 0.7], pos: [18, 9], chat: [5, 0.5],
  action: [6, 1], social: [3, 0.34], friend: [6, 0.2], bye: [1, 0.1],
  /* Juegos online: progreso de carrera cada ~250 ms y jugadas */
  game: [36, 9]
};
function takeRateToken(a, type) {
  var lim = RATE_LIMITS[type];
  if (!lim) return false;
  a._rate = a._rate || {};
  var b = a._rate[type] || (a._rate[type] = { tokens: lim[0], last: Date.now() });
  var now = Date.now();
  b.tokens = Math.min(lim[0], b.tokens + (now - b.last) / 1000 * lim[1]);
  b.last = now;
  if (b.tokens < 1) return false;
  b.tokens -= 1;
  return true;
}
/* Anti-repetición: un mensaje firmado capturado no se puede
   reenviar para repetir un chat o un confeti */
function alreadySeenSeq(a, msg) {
  if (msg.seq === undefined) return false;
  a._seenSeqs = a._seenSeqs || {};
  a._seenSeqList = a._seenSeqList || [];
  var key = String(msg.seq);
  if (a._seenSeqs[key]) return true;
  a._seenSeqs[key] = true;
  a._seenSeqList.push(key);
  if (a._seenSeqList.length > 256)
    delete a._seenSeqs[a._seenSeqList.shift()];
  return false;
}
var recentBindings = {}; /* id -> {fp, until}: clave atada tras salir */
var newRemoteBucket = makeTokenBucket(30, 0.5); /* altas nuevas: 30/min */
function removeRemote(a) {
  if (pendingNestVisit && pendingNestVisit.id === a.id)
    pendingNestVisit = null;
  if (me.zone === "nido" && nestHostId === a.id)
    exitVisitedNest("🏠 " + a.name + " se ha ido de la isla",
      "Su nido se cierra con él: vuelves a la Plaza central.");
  if (a._pubFp) {
    if (Object.keys(recentBindings).length > 200) recentBindings = {};
    recentBindings[a.id] = { fp: a._pubFp, until: Date.now() + 10 * 60 * 1000 };
  }
  removePetEl(a);
  if (a.el) a.el.remove();
  delete actors[a.id];
  if (cardTargetId === a.id) closePlayerCard();
  updateStatus();
  if (typeof refreshNestListIfOpen === "function") refreshNestListIfOpen();
  if (typeof updateNestRateBox === "function") updateNestRateBox();
  if (typeof renderFriends === "function" &&
      $("#friends").classList.contains("show")) renderFriends();
}
function createRemote(msg, pub) {
  var x = clamp(msg.x, 5, 95);
  var y = clamp(msg.y, ZONES[msg.zone].minY, 94);
  var a = {
    id: msg.id, kind: "remote", name: "Pollito", color: "amarillo",
    accs: emptyAccs(), acc: "none",
    zone: msg.zone, x: x, y: y, tx: x, ty: y,
    pet: null, homePets: [], nest: null, nestPrivate: false, nestHost: null,
    grantedNest: null, grantedHomePets: [], version: "",
    social: null, adminBadge: false,
    facing: 1, walking: false, sitting: false, seatLift: 0, vel: 0, dir: "front",
    bubbleUntil: 0, actionUntil: 0, drinkUntil: 0, activity: "", lastSeen: Date.now(),
    _pub: pub || null, _pubFp: pub ? pubFingerprint(pub) : null,
    _rate: {}, _seenSeqs: {}, _seenSeqList: [], _greeted: false
  };
  actors[msg.id] = a;
  createActorEl(a);
  updateStatus();
  return a;
}
function applyRemotePosition(a, msg) {
  var x = clamp(msg.x, 5, 95);
  var y = clamp(msg.y, ZONES[msg.zone].minY, 94);
  if (a.zone !== msg.zone) {
    /* Cambio de zona: aparece ya dentro de los límites de la
       nueva sala, nunca invisible fuera de ella */
    a.zone = msg.zone;
    a.x = x; a.y = y; a.tx = x; a.ty = y;
    a.walking = false; a.vel = 0; a._rvx = 0; a._rvy = 0;
    if (a.petState) { a.petState.x = x; a.petState.y = y; }
  } else {
    /* Su velocidad estimada entre posiciones: el bucle la usa
       para predecir dónde estará y que no vaya a tirones ni
       con retraso de goma elástica. No viaja nada nuevo por la
       red: se deduce de las posiciones de siempre. */
    var nowR = performance.now();
    var dtR = (nowR - (a._rAt || 0)) / 1000;
    if (dtR > 0.04 && dtR < 0.7) {
      var ivx = (x - a.tx) / dtR, ivy = (y - a.ty) / dtR;
      if (Math.hypot(ivx, ivy * 1.6) < 90) {
        a._rvx = (a._rvx || 0) * 0.45 + ivx * 0.55;
        a._rvy = (a._rvy || 0) * 0.45 + ivy * 0.55;
      }
    }
    a._rAt = nowR;
    a.tx = x; a.ty = y;
  }
  a.facing = msg.facing === -1 ? -1 : 1;
  if (msg.dir === "back" || msg.dir === "front") a.dir = msg.dir;
  a.sitting = msg.sitting === true;
  a.seatLift = a.sitting
    ? clamp(typeof msg.seatLift === "number" && isFinite(msg.seatLift) ? msg.seatLift : 0, 0, 1.25)
    : 0;
  /* Su asiento, si lo manda (v3.2.3): se le coloca sobre ese
     mueble tal como se dibuja aquí, movido o no. Solo se
     busca cuando cambia el asiento o la sala, no en cada
     posición que llega. */
  var seatKey = a.sitting && typeof msg.seatKey === "string" &&
    /^[a-z0-9:_-]{1,100}$/i.test(msg.seatKey) ? msg.seatKey : null;
  var seatChanged = seatKey !== (a.seatKey || null) ||
    a._seatZone !== msg.zone;
  a.seatKey = seatKey;
  a._seatZone = msg.zone;
  if (seatKey && seatChanged && msg.zone === me.zone && roomGeom &&
      typeof seatSpotByKey === "function") {
    var spot = seatSpotByKey(seatKey);
    if (spot) {
      a.x = spot.x; a.y = spot.y; a.tx = spot.x; a.ty = spot.y;
      a.seatLift = spot.lift;
      a.walking = false; a.vel = 0; a._rvx = 0; a._rvy = 0;
    }
  }
  /* Sentado en el suelo o en un mueble se ve de frente siempre,
     también si viene de una versión anterior de espaldas. La
     única excepción es el caballito del tiovivo, que gira. */
  if (a.sitting && !(msg.zone === "tiovivo" &&
      Math.abs(a.seatLift - 0.52) < 0.03)) a.dir = "front";
  a.nestHost = (msg.zone === "nido" || msg.zone === "jardin")
    ? (validPlayerId(msg.nestHost) ? msg.nestHost : a.id)
    : null;
}
function applyPresence(a, msg) {
  /* Formato nuevo por ranuras; si viene el antiguo (un solo
     accesorio), se coloca en su ranura. Valores desconocidos
     se descartan sin romper el dibujo. */
  var newAccs = (msg.accs && typeof msg.accs === "object")
    ? normalizeAccs(msg.accs)
    : normalizeAccs(typeof msg.acc === "string" ? msg.acc : "none");
  var newName = cleanDisplayName(msg.name, "Pollito", 16);
  var newColor = colorOf(msg.color).id;
  var changed = a.name !== newName || a.color !== newColor ||
    JSON.stringify(a.accs) !== JSON.stringify(newAccs);
  a.name = newName;
  a.version = (typeof msg.ver === "string" &&
    /^\d+\.\d+(\.\d+)?$/.test(msg.ver)) ? msg.ver : "";
  a.color = newColor;
  a.accs = newAccs;
  a.acc = primaryAcc(newAccs);
  if (changed) {
    refreshActorLook(a);
    if (cardTargetId === a.id) renderPlayerCard();
  }
  applyRemotePosition(a, msg);
  /* Jugadores con la versión anterior no mandan actividad: sin icono */
  a.activity = (msg.activity === "fish" || msg.activity === "race" ||
      msg.activity === "catch" || msg.activity === "memory" ||
      msg.activity === "dance" || msg.activity === "sled" ||
      msg.activity === "hide" || msg.activity === "car" ||
      msg.activity === "sky" || msg.activity === "muffin" ||
      msg.activity === "petrace")
    ? msg.activity : "";
  /* Mascota y nido (versiones antiguas no los mandan: sin mascota) */
  var newPet = normalizePet(msg.pet);
  if (JSON.stringify(a.pet) !== JSON.stringify(newPet)) {
    a.pet = newPet;
    if (cardTargetId === a.id) renderPlayerCard();
  }
  /* Mascotas en su casa (versiones antiguas no las mandan).
     Si su nido es privado, la presencia trae la lista vacía a
     propósito: las de verdad solo llegan con la llave. */
  var nowPrivate = msg.nestPrivate === true;
  /* Presencia ligera del latido: no trae nido, mascotas de casa
     ni perfil; se conserva lo que ya se tenia de la completa
     anterior en vez de borrarlo cada dos latidos. */
  var light = msg.light === true;
  if (!light || nowPrivate)
    a.homePets = nowPrivate ? []
      : normalizeHomePets(msg.homePets, newPet ? newPet.id : null);
  if (!light) a.social = sanitizeSocial(msg.profile);
  /* Insignia ADMIN: solo cuenta el booleano true, como el
     resto de campos opcionales; cualquier otra cosa (o no
     venir, en versiones antiguas) es no llevarla. Si la
     desactivas, la siguiente presencia la apaga también
     en la tarjeta que estén mirando. */
  a.adminBadge = msg.adminBadge === true;
  /* Rango de agente: solo un entero de 0 a 4; cualquier otra
     cosa (o no venir, en versiones antiguas) es sin rango */
  a.agentRank = (typeof msg.agentRank === "number" &&
    msg.agentRank >= 0 && msg.agentRank <= 4 &&
    Math.floor(msg.agentRank) === msg.agentRank) ? msg.agentRank : 0;
  /* Nivel: solo un entero de 1 a 50; si no viene (versiones
     antiguas), sin insignia de nivel */
  a.level = (typeof msg.level === "number" &&
    msg.level >= 1 && msg.level <= 50 &&
    Math.floor(msg.level) === msg.level) ? msg.level : 0;
  if (cardTargetId === a.id) renderPlayerCard();
  var wasPrivate = a.nestPrivate === true;
  var visiting = (me.zone === "nido" || me.zone === "jardin") && nestHostId === a.id;
  var beforeNest = JSON.stringify(hostNestData(a)) + "|" +
    JSON.stringify(hostHomePets(a));
  a.nestPrivate = nowPrivate;
  if (nowPrivate) {
    /* La decoración pública deja de viajar: se limpia la copia
       pública, pero la concedida con llave (grantedNest) NO se
       toca. Antes vivían en el mismo campo y esta presencia,
       que llega cada 2,2 s con nest:null, borraba la concedida
       y el nido visitado se quedaba clásico y vacío. */
    a.nest = null;
    if (!wasPrivate) {
      /* Acaba de hacerse privado: lo que se vio en público no
         vale como llave. Si estás dentro y sois amigos, se
         pide la llave; si no, fuera con aviso. */
      clearGrantedNest(a);
      if (visiting) {
        if (isFriend(a.name)) requestNestData(a, true);
        else exitVisitedNest("🔒 El nido de " + a.name + " ahora es privado",
          "Solo pueden quedarse sus amigos: vuelves a la Plaza central.");
      }
    }
  } else if (!light) {
    if (wasPrivate) clearGrantedNest(a); /* manda ya la pública */
    a.nest = msg.nest ? normalizeNestData(msg.nest) : null;
  } /* ligera y público: el nido conocido se queda como estaba */
  var nestChanged = beforeNest !==
    JSON.stringify(hostNestData(a)) + "|" +
    JSON.stringify(hostHomePets(a));
  /* Si estás de visita en su nido y redecoran, se ve al momento */
  if (nestChanged && visiting && nestHostId === a.id)
    layoutRoom(me.zone);
  if (me.zone === "nido" && nestHostId === a.id)
    $("#zoneSign").textContent = "Nido de " + a.name;
  if (!a._friendToast && entered && isFriend(a.name) &&
      performance.now() - enteredAtMs > 12000) {
    a._friendToast = true;
    queueToast("heart", "⭐ " + a.name + " ha entrado en la isla",
      "Está en " + (ZONE_LABEL[a.zone] || "la isla") + ". ¡Ve a saludarle!",
      "hello");
  }
  if (!a._greeted && actorVisible(a)) {
    a._greeted = true;
    if (isFriend(a.name)) {
      showBubble(a, "¡Hola, " + me.name + "! 👋", 3000);
      doAction(a, "wave", false);
      var nowGreet = performance.now();
      if (!window._lastGreetBackAt || nowGreet - window._lastGreetBackAt > 20000) {
        window._lastGreetBackAt = nowGreet;
        setTimeout(function () {
          if (entered && actorVisible(a)) doAction(me, "wave", true);
        }, 700);
      }
    } else {
      showBubble(a, "¡Hola! 🐣", 2600);
    }
  }
  if (typeof refreshNestListIfOpen === "function") refreshNestListIfOpen();
  if (typeof onRemoteSeenForFriends === "function") onRemoteSeenForFriends(a);
}
/* Carga de un nido que llega por el relevo: forma acotada
   antes de normalizarla (ids cortos, posiciones numéricas,
   techo de muebles y mascotas). Lo que no encaja se descarta
   entero, no se pinta a medias. */
function validNestPayload(nest) {
  if (!nest || typeof nest !== "object" || Array.isArray(nest)) return false;
  var keys = ["wall", "floor", "style"];
  for (var i = 0; i < keys.length; i++)
    if (nest[keys[i]] !== undefined &&
        (typeof nest[keys[i]] !== "string" || nest[keys[i]].length > 24))
      return false;
  if (nest.placed !== undefined) {
    if (!Array.isArray(nest.placed) ||
        nest.placed.length > MAX_NEST_PLACED) return false;
    for (var j = 0; j < nest.placed.length; j++) {
      var pl = nest.placed[j];
      if (!pl || typeof pl !== "object" || Array.isArray(pl) ||
          typeof pl.id !== "string" || !pl.id || pl.id.length > 40 ||
          (pl.u !== undefined &&
            (typeof pl.u !== "number" || !isFinite(pl.u))) ||
          (pl.v !== undefined &&
            (typeof pl.v !== "number" || !isFinite(pl.v)))) return false;
    }
  }
  /* Jardín y recuerdo colgado también acotados: sin esto, el
     techo de bytes del mensaje sería la única defensa y un
     nido legítimo muy decorado caería entero. */
  if (nest.garden !== undefined && nest.garden !== null) {
    var g = nest.garden;
    if (typeof g !== "object" || Array.isArray(g)) return false;
    if (g.placed !== undefined &&
        (!Array.isArray(g.placed) || g.placed.length > 24 ||
         !g.placed.every(function (pl) {
           return pl && typeof pl === "object" &&
             typeof pl.id === "string" && pl.id.length <= 40 &&
             (pl.u === undefined ||
               (typeof pl.u === "number" && isFinite(pl.u))) &&
             (pl.v === undefined ||
               (typeof pl.v === "number" && isFinite(pl.v)));
         }))) return false;
    if (g.plots !== undefined &&
        (!Array.isArray(g.plots) || g.plots.length > 3 ||
         !g.plots.every(function (pl) {
           return pl === null || (pl && typeof pl === "object" &&
             typeof pl.plantedAt === "number" && isFinite(pl.plantedAt) &&
             (pl.wateredAt === undefined ||
               (typeof pl.wateredAt === "number" &&
                isFinite(pl.wateredAt))));
         }))) return false;
  }
  if (nest.hung !== undefined && nest.hung !== null) {
    var h = nest.hung;
    if (typeof h !== "object" || Array.isArray(h) ||
        (h.kind !== undefined &&
          (typeof h.kind !== "string" || h.kind.length > 16)) ||
        (h.place !== undefined &&
          (typeof h.place !== "string" || h.place.length > 80)) ||
        (h.zone !== undefined &&
          (typeof h.zone !== "string" || h.zone.length > 24)) ||
        (h.chicks !== undefined &&
          (!Array.isArray(h.chicks) || h.chicks.length > 12)))
      return false;
  }
  return true;
}
function validHomePetsPayload(list) {
  if (list === undefined) return true;
  if (!Array.isArray(list) || list.length > 16) return false;
  return list.every(function (e) {
    return e && typeof e === "object" && !Array.isArray(e) &&
      typeof e.id === "string" && e.id.length <= 24 &&
      (e.name === undefined ||
        (typeof e.name === "string" && e.name.length <= 32)) &&
      (e.acc === undefined ||
        (typeof e.acc === "string" && e.acc.length <= 40));
  });
}
function basicNetMessageOk(msg) {
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return false;
  if (!validPlayerId(msg.id) || msg.id === myId) return false;
  if (["presence", "pos", "chat", "action", "social", "bye", "game"]
      .indexOf(msg.t) < 0) return false;
  if (typeof msg.ts !== "number" || !isFinite(msg.ts) ||
      Math.abs(Date.now() - msg.ts) > 5 * 60 * 1000) return false;
  if (msg.seq !== undefined &&
      (typeof msg.seq !== "number" || !isFinite(msg.seq) ||
       Math.floor(msg.seq) !== msg.seq || msg.seq < 0)) return false;
  if (msg.t === "presence" || msg.t === "pos") {
    if (!ZONES[msg.zone] ||
        typeof msg.x !== "number" || !isFinite(msg.x) ||
        typeof msg.y !== "number" || !isFinite(msg.y)) return false;
    if (msg.t === "presence") {
      /* Un nido que no encaja (demasiado grande o raro) no debe
         hacer invisible a su pollito: se acepta la presencia y
         se descarta solo el nido, que se verá clásico. Lo mismo
         con las mascotas de casa. */
      if (msg.nest !== undefined && msg.nest !== null &&
          !validNestPayload(msg.nest)) msg.nest = null;
      if (!validHomePetsPayload(msg.homePets)) msg.homePets = [];
      if (msg.nestPrivate !== undefined &&
          typeof msg.nestPrivate !== "boolean") return false;
    }
  }
  if (msg.t === "chat" &&
      (typeof msg.text !== "string" || msg.text.length > 200)) return false;
  if (msg.t === "action" &&
      !(msg.action === "sit" || msg.action === "corn" || ACTION_MS[msg.action]))
    return false;
  if (msg.t === "social") {
    if (!validPlayerId(msg.to)) return false;
    if (["confetti", "snowball", "postcard", "friendReq", "friendRes",
         "friendRemove", "nestVote", "nestVotes",
         "nestRequest", "nestData", "nestDenied"]
        .indexOf(msg.kind) < 0)
      return false;
    if (msg.kind === "postcard" &&
        (typeof msg.text !== "string" || !msg.text.trim() || msg.text.length > 160))
      return false;
    if (msg.kind === "nestData") {
      if (!validNestPayload(msg.nest) ||
          !validHomePetsPayload(msg.homePets)) return false;
    } else if (msg.nest !== undefined && typeof msg.nest !== "boolean")
      return false;
    if (msg.kind === "nestVote") {
      /* Voto a un nido: dueño por nombre y 1-5 estrellas */
      if (typeof msg.owner !== "string" || !msg.owner.trim() ||
          msg.owner.length > 32) return false;
      if (Math.floor(msg.stars) !== msg.stars ||
          msg.stars < 1 || msg.stars > 5) return false;
    }
    if (msg.kind === "nestVotes") {
      /* Recuento que comparte un pollito: lista acotada de votos
         {dueño, votante, estrellas, cuándo} para fusionar con el
         tuyo sin contar dos veces al mismo votante */
      if (!Array.isArray(msg.votes) || msg.votes.length > 40)
        return false;
      for (var vi = 0; vi < msg.votes.length; vi++) {
        var v = msg.votes[vi];
        if (!v || typeof v !== "object" || Array.isArray(v) ||
            typeof v.owner !== "string" || !v.owner.trim() ||
            v.owner.length > 32 ||
            typeof v.voter !== "string" || !v.voter.trim() ||
            v.voter.length > 32 ||
            Math.floor(v.stars) !== v.stars ||
            v.stars < 1 || v.stars > 5 ||
            typeof v.at !== "number" || !isFinite(v.at) ||
            v.at < 0 || v.at > Date.now() + 5 * 60 * 1000) return false;
      }
    }
    if (msg.kind === "friendReq" || msg.kind === "friendRes" ||
        msg.kind === "friendRemove") {
      if (!validPlayerId(msg.reqId)) return false;
      if (msg.kind === "friendRes" && typeof msg.accepted !== "boolean")
        return false;
    }
  }
  if (msg.t === "game") {
    /* Minijuegos online: formato estricto por tipo de jugada.
       Las versiones antiguas ignoran estos mensajes. */
    if (["race", "memory", "dance", "hide"].indexOf(msg.g) < 0) return false;
    if (["seek", "invite", "accept", "lobby", "start", "prog",
         "flip", "score", "hide", "seeking", "check", "roundEnd",
         "leave"].indexOf(msg.k) < 0) return false;
    if (msg.to !== undefined && !validPlayerId(msg.to)) return false;
    if (msg.room !== undefined &&
        (typeof msg.room !== "string" ||
         !/^[A-Za-z0-9_-]{6,48}$/.test(msg.room))) return false;
    if (["invite", "accept", "lobby", "start", "prog", "flip", "score",
         "hide", "seeking", "check", "roundEnd"].indexOf(msg.k) >= 0 &&
        !msg.room) return false;
    if ((msg.k === "seeking" || msg.k === "check" ||
         msg.k === "roundEnd") && msg.g !== "hide") return false;
    if (msg.since !== undefined &&
        (typeof msg.since !== "number" || !isFinite(msg.since))) return false;
    /* «n» también vale para dos cosas: jugadores en la sala
       (1-4, en el «seek») y notas juzgadas del baile (0-40, en
       el «score», validado abajo). Antes se exigía 1-4 siempre
       y la puntuación del rival se congelaba en la 4ª nota. */
    if (msg.k === "seek" && msg.n !== undefined &&
        (Math.floor(msg.n) !== msg.n || msg.n < 1 || msg.n > 4)) return false;
    if (msg.k === "lobby" || msg.k === "start") {
      if (!Array.isArray(msg.players) || msg.players.length < 1 ||
          msg.players.length > 4) return false;
      if (!msg.players.every(validPlayerId)) return false;
      if (msg.players.indexOf(msg.id) < 0) return false;
      if (msg.k === "start" && msg.players.length < 2) return false;
      if (msg.g !== "race" && msg.g !== "hide" &&
          msg.players.length !== 2 &&
          !(msg.k === "lobby" && msg.players.length === 1)) return false;
    }
    if (msg.k === "start" && msg.deck !== undefined) {
      if (!Array.isArray(msg.deck) || msg.deck.length !== 12) return false;
      var counts = {};
      for (var di = 0; di < msg.deck.length; di++) {
        if (["fish", "corn", "snow", "heart", "star", "coffee"]
            .indexOf(msg.deck[di]) < 0) return false;
        counts[msg.deck[di]] = (counts[msg.deck[di]] || 0) + 1;
        if (counts[msg.deck[di]] > 2) return false;
      }
    }
    if (msg.k === "start" && msg.first !== undefined &&
        !validPlayerId(msg.first)) return false;
    if (msg.k === "prog") {
      if (typeof msg.p !== "number" || !isFinite(msg.p) ||
          msg.p < 0 || msg.p > 100) return false;
      if (msg.fin !== undefined &&
          (typeof msg.fin !== "number" || !isFinite(msg.fin) ||
           msg.fin < 0 || msg.fin > 60000)) return false;
    }
    if (msg.k === "flip" &&
        (Math.floor(msg.i) !== msg.i || msg.i < 0 || msg.i > 11))
      return false;
    if (msg.k === "start" && msg.steps !== undefined &&
        (typeof msg.steps !== "string" ||
         !/^[0-3]{16,40}$/.test(msg.steps))) return false;
    if (msg.k === "hide") {
      /* 10 escondites en la versión nueva; la antigua usa 0-7 */
      if (Math.floor(msg.spot) !== msg.spot || msg.spot < 0 || msg.spot > 9)
        return false;
      if (msg.round !== 1 && msg.round !== 2) return false;
    }
    if (msg.k === "seeking" || msg.k === "check" || msg.k === "roundEnd") {
      if (msg.round !== 1 && msg.round !== 2) return false;
      if (msg.k !== "roundEnd" &&
          (Math.floor(msg.tries) !== msg.tries ||
           msg.tries < 1 || msg.tries > 7)) return false;
      if (msg.k === "check" &&
          (Math.floor(msg.spot) !== msg.spot ||
           msg.spot < 0 || msg.spot > 9)) return false;
      var idList = msg.k === "seeking" ? msg.absent : msg.foundIds;
      if (idList !== undefined &&
          (!Array.isArray(idList) || idList.length > 3 ||
           !idList.every(validPlayerId))) return false;
    }
    if (msg.k === "seek") {
      /* «seek» vale para dos cosas: buscar rival en la sala de
         espera (lleva «since», sin sala aún) y la jugada de buscar
         en el Escondite (lleva «found/tries/round» y su sala).
         Antes se validaba siempre como Escondite y ningún
         «busco rival» pasaba: nunca se emparejaba nadie. */
      if (msg.g === "hide" && typeof msg.found === "boolean") {
        if (!msg.room) return false;
        if (Math.floor(msg.tries) !== msg.tries || msg.tries < 1 || msg.tries > 7)
          return false;
        if (msg.round !== 1 && msg.round !== 2) return false;
      } else if (typeof msg.since !== "number" || !isFinite(msg.since)) {
        return false;
      }
    }
    if (msg.k === "score") {
      if (Math.floor(msg.s) !== msg.s || msg.s < 0 || msg.s > 10000)
        return false;
      if (msg.n !== undefined &&
          (Math.floor(msg.n) !== msg.n || msg.n < 0 || msg.n > 40))
        return false;
      if (msg.done !== undefined && typeof msg.done !== "boolean")
        return false;
    }
  }
  return true;
}
function processNetMessage(msg) {
  if (!entered || !basicNetMessageOk(msg)) return Promise.resolve();
  var a = actors[msg.id];
  if (a && a.kind !== "remote") return Promise.resolve();
  if (msg.t === "presence") {
    if (msg.pub && !validPub(msg.pub)) return Promise.resolve();
    var pub = msg.pub
      ? { kty: "EC", crv: "P-256", x: msg.pub.x, y: msg.pub.y } : null;
    var auth = pub ? verifySignedMessage(msg, pub)
      : Promise.resolve(!msg.sig);
    return auth.then(function (ok) {
      if (!ok || !entered) return;
      a = actors[msg.id];
      if (a && a.kind !== "remote") return;
      var fp = pub ? pubFingerprint(pub) : null;
      var tomb = recentBindings[msg.id];
      if (tomb && Date.now() < tomb.until && fp !== tomb.fp) return;
      if (a && a._pubFp && fp !== a._pubFp) return;
      if (!a) {
        if (remoteCount() >= MAX_REMOTES || !newRemoteBucket()) return;
        a = createRemote(msg, pub);
      } else if (pub && !a._pubFp) {
        a._pub = pub;
        a._pubFp = fp;
      }
      if (alreadySeenSeq(a, msg)) return;
      if (!takeRateToken(a, "presence")) return;
      a.lastSeen = Date.now();
      applyPresence(a, msg);
    });
  }
  /* Sin presencia válida previa no hay pollito: ni chat, ni
     movimientos, ni «bye» de desconocidos */
  if (!a) return Promise.resolve();
  var auth2;
  if (a._pub) {
    auth2 = verifySignedMessage(msg, a._pub);
  } else {
    /* Versión antigua sin firma: se acepta con límites, salvo el
       «bye», que sin firma podría echar a otro; al salir, su
       pollito caduca solo en unos segundos */
    if (msg.t === "bye" || msg.sig || msg.pub) return Promise.resolve();
    auth2 = Promise.resolve(true);
  }
  return auth2.then(function (ok) {
    if (!ok || !entered || actors[msg.id] !== a) return;
    if (alreadySeenSeq(a, msg)) return;
    var rateType = msg.t === "social" &&
      (msg.kind === "friendReq" || msg.kind === "friendRes" ||
       msg.kind === "friendRemove" || msg.kind === "nestVote" ||
       msg.kind === "nestVotes" || msg.kind === "nestRequest" ||
       msg.kind === "nestData" || msg.kind === "nestDenied")
      ? "friend" : msg.t;
    if (!takeRateToken(a, rateType)) return;
    a.lastSeen = Date.now();
    if (msg.t === "bye") {
      removeRemote(a);
    } else if (msg.t === "pos") {
      applyRemotePosition(a, msg);
    } else if (msg.t === "chat") {
      var text = filterText(msg.text).trim().slice(0, 80);
      if (text && actorVisible(a) && !isMutedActor(a)) {
        showBubble(a, text);
        sfx("popSoft");
      }
    } else if (msg.t === "action") {
      if (msg.action === "sit") {
        a.sitting = msg.sitting === true;
        if (msg.dir === "back" || msg.dir === "front") a.dir = msg.dir;
        if (a.sitting) a.dir = "front"; /* sentado, siempre de frente */
        a.seatLift = a.sitting
          ? clamp(typeof msg.seatLift === "number" && isFinite(msg.seatLift) ? msg.seatLift : 0, 0, 1.25)
          : 0;
        a.seatKey = a.sitting && typeof msg.seatKey === "string" &&
          /^[a-z0-9:_-]{1,100}$/i.test(msg.seatKey) ? msg.seatKey : null;
        a._seatZone = a.zone;
        if (a.seatKey && a.zone === me.zone && roomGeom &&
            typeof seatSpotByKey === "function") {
          var rSpot = seatSpotByKey(a.seatKey);
          if (rSpot) {
            a.x = rSpot.x; a.y = rSpot.y;
            a.tx = rSpot.x; a.ty = rSpot.y;
            a.seatLift = rSpot.lift;
            a.walking = false; a.vel = 0;
          }
        }
      } else if (msg.action === "drink") {
        if (actorVisible(a) && !isMutedActor(a) && cafeItemById(msg.drink))
          doAction(a, "drink", false, { drink: msg.drink });
      } else if (actorVisible(a) && !isMutedActor(a))
        doAction(a, msg.action === "corn" ? "confetti" : msg.action, false);
    } else if (msg.t === "game") {
      if (!isMutedActor(a)) handleGameMessage(a, msg);
    } else if (msg.t === "social") {
      /* Confeti, bola de nieve o postal dirigidos a ti. Las
         versiones anteriores ignoran estos mensajes, y aquí solo
         se aceptan con firma (o de versiones antiguas, con los
         límites anti-spam de siempre) y sin estar silenciado. */
      /* El aviso de baja y los votos de nido se aplican aunque
         tengas silenciado a quien los manda: no enseñan texto
         suyo, solo mantienen tu lista y el recuento al día. */
      if (msg.to === myId && (msg.kind === "friendRemove" ||
          msg.kind === "nestVote" || msg.kind === "nestVotes" ||
          msg.kind === "nestRequest" || msg.kind === "nestData" ||
          msg.kind === "nestDenied")) {
        if (msg.kind === "friendRemove") receiveFriendRemoval(a);
        else if (msg.kind === "nestVote") receiveNestVote(a, msg);
        else if (msg.kind === "nestVotes") receiveNestVotes(a, msg);
        else if (msg.kind === "nestRequest") {
          /* La decoración va dirigida a ese pollito, no a todos.
             Privado: solo a amigos; a quien no lo sea se le dice
             claro que no, para que no se quede esperando ni entre
             a un nido vacío. Público: se manda igual, por si su
             presencia aún le decía que era privado. Un respiro
             por pollito para que nadie pida la llave en bucle.
             Las versiones antiguas ignoran «nestDenied» y se
             quedan con su aviso de espera, como hasta ahora. */
          var nowReq = Date.now();
          if (nowReq - (a._nestReplyAt || 0) >= 1500) {
            a._nestReplyAt = nowReq;
            if (!nestPrivate || isFriend(a.name))
              netSend({ t: "social", kind: "nestData", to: a.id,
                nest: nestPresenceData(), homePets: ownHomePets() });
            else
              netSend({ t: "social", kind: "nestDenied", to: a.id });
          }
        } else if (msg.kind === "nestDenied") {
          clearGrantedNest(a);
          if (pendingNestVisit && pendingNestVisit.id === a.id) {
            var wasRefresh = pendingNestVisit.refresh;
            pendingNestVisit = null;
            if (wasRefresh && me.zone === "nido" && nestHostId === a.id)
              exitVisitedNest("🔒 El nido de " + a.name + " es solo para amigos",
                "Ya no estás en su lista: vuelves a la Plaza central.");
            else if (!wasRefresh)
              queueToast("home", "🔒 El nido de " + a.name + " es solo para amigos",
                "No te ha dado la llave: tenéis que estar en la lista de amigos de los dos.",
                null);
          }
        } else if (msg.kind === "nestData") {
          var pending = pendingNestVisit &&
            pendingNestVisit.id === a.id &&
            Date.now() - pendingNestVisit.at < 30000
            ? pendingNestVisit : null;
          var inside = me.zone === "nido" && nestHostId === a.id;
          /* Solo se guarda la copia si la pediste o si ya estás
             de visita en ese nido (actualización del dueño).
             Una llave que nadie pidió no se almacena. */
          if (pending || inside) {
            var data = normalizeNestData(msg.nest);
            var pets = normalizeHomePets(msg.homePets,
              a.pet ? a.pet.id : null);
            if (a.nestPrivate) {
              a.grantedNest = data;
              a.grantedHomePets = pets;
            } else {
              a.nest = data;
              a.homePets = pets;
            }
            if (pending) pendingNestVisit = null;
            if (inside) {
              layoutRoom("nido"); /* redecoró: se ve al momento */
            } else if (pending && !pending.refresh) {
              setZone("nido", true, a.id);
              queueToast("home", "🏠 Nido de " + a.name,
                a.nestPrivate
                  ? "¡Llave recibida! Estás de visita en su nido privado."
                  : "Estás de visita: mira su decoración, califícalo con las estrellitas o déjale una postal.",
                null);
            }
          }
        }
      } else if (msg.to === myId && !isMutedActor(a)) {
        if (msg.kind === "confetti" && actorVisible(a)) {
          spawnParticles(me, "🎉", 6);
          spawnParticles(me, "✨", 4);
          showBubble(a, "🎉", 1800);
        } else if (msg.kind === "snowball") {
          incomingSnowball(a);
        } else if (msg.kind === "postcard") {
          receivePostcard(a.name, msg.text, msg.nest === true);
        } else if (msg.kind === "friendReq") {
          receiveFriendRequest(a, msg.reqId);
        } else if (msg.kind === "friendRes") {
          receiveFriendResponse(a, msg.reqId, msg.accepted === true);
        }
      }
    }
  });
}
/* Mensajes de un mismo pollito en orden (su presencia ata la
   clave antes que su primer chat) y techo global anti-inundación */
var senderChains = {}, pendingNetMessages = 0;
function handleNetMessage(msg) {
  if (!entered || !msg || typeof msg !== "object" ||
      !validPlayerId(msg.id) || pendingNetMessages > 300) return;
  pendingNetMessages++;
  var prev = senderChains[msg.id] || Promise.resolve();
  var next = prev.then(function () {
    return processNetMessage(msg);
  }).catch(function () {});
  senderChains[msg.id] = next;
  next.then(function () {
    pendingNetMessages--;
    if (senderChains[msg.id] === next) delete senderChains[msg.id];
  });
}

function connectNet() {
  if (!window.crypto || !crypto.subtle) {
    connecting = false; netOnline = false; updateStatus();
    return;
  }
  if (typeof mqtt === "undefined") {
    /* CDN de reserva para la librería MQTT */
    if (!mqttFallbackTried) {
      mqttFallbackTried = true;
      connecting = true; updateStatus();
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js";
      s.integrity = "sha384-u4uqeACkFcoKl57rBQJHVGDd1pqhW4w8X3WjTu1ZksPdxoLqdt34jpoNkJisE25W";
      s.crossOrigin = "anonymous";
      s.onload = function () { if (entered) connectNet(); };
      s.onerror = function () { connecting = false; netOnline = false; updateStatus(); };
      document.head.appendChild(s);
    } else { connecting = false; netOnline = false; updateStatus(); }
    return;
  }
  connecting = true; updateStatus();
  var gen = ++netGen;
  if (mqttClient) { try { mqttClient.end(true); } catch (e) {} mqttClient = null; }
  var url = BROKERS[brokerIdx % BROKERS.length];
  var client;
  try {
    client = mqtt.connect(url, {
      clientId: "pio-island-" + myId,
      clean: true, keepalive: 30, connectTimeout: 7000, reconnectPeriod: 0
    });
  } catch (e) { failover(gen); return; }
  mqttClient = client;
  clearTimeout(connectTimer);
  connectTimer = setTimeout(function () {
    if (gen === netGen && !netOnline) { try { client.end(true); } catch (e) {} failover(gen); }
  }, 8000);
  client.on("connect", function () {
    if (gen !== netGen) return;
    clearTimeout(connectTimer);
    netOnline = true; connecting = false; byeSent = false;
    client.subscribe(TOPIC, { qos: 0 });
    client.subscribe(LEGACY_TOPIC, { qos: 0 });
    netSendPresence();
    updateStatus();
  });
  client.on("message", function (topic, payload) {
    if (gen !== netGen || (topic !== TOPIC && topic !== LEGACY_TOPIC)) return;
    /* Techo de bytes: una presencia legítima con el nido al
       máximo (MAX_NEST_PLACED muebles, jardín, mascotas, perfil,
       clave y firma) ronda 9 KB en claro, unos 12 KB cifrada en
       base64. 24 KB deja margen sin abrir la puerta a inundar:
       el ritmo por pollito sigue acotado en processNetMessage. */
    if (!payload || payload.length > 24000) return;
    decryptPayload(payload.toString(), topic).then(handleNetMessage).catch(function () {});
  });
  client.on("error", function () {
    if (gen === netGen && !netOnline) { try { client.end(true); } catch (e) {} failover(gen); }
  });
  client.on("close", function () {
    if (gen !== netGen) return;
    var wasOnline = netOnline;
    netOnline = false;
    if (entered) {
      if (wasOnline) { connecting = true; updateStatus(); retryTimer = setTimeout(connectNet, 2500); }
      else failover(gen);
    }
  });
}
function failover(gen) {
  if (gen !== undefined && (gen !== netGen || failedGen === gen)) return;
  failedGen = gen;
  clearTimeout(connectTimer);
  brokerIdx++;
  if (brokerIdx < BROKERS.length * 2) {
    connecting = true; updateStatus();
    retryTimer = setTimeout(connectNet, 600);
  } else {
    connecting = false; netOnline = false; updateStatus();
    /* Reintento tranquilo cada 20 s por si vuelve la red. */
    retryTimer = setTimeout(function () { brokerIdx = 0; if (entered) connectNet(); }, 20000);
  }
}
function disconnectNet() {
  sendBye();
  netGen++;
  clearTimeout(connectTimer); clearTimeout(retryTimer);
  if (mqttClient) {
    var c = mqttClient;
    /* Firmar, cifrar y publicar lleva un instante: el cliente se
       cierra un poco después para que el «bye» llegue */
    setTimeout(function () {
      if (mqttClient === c) mqttClient = null;
      try { c.end(true); } catch (e) {}
    }, 900);
  }
  netOnline = false; connecting = false;
  Object.keys(actors).forEach(function (id) {
    if (actors[id].kind === "remote") removeRemote(actors[id]);
  });
  updateStatus();
}

/* Latido de presencia + expiración de remotos */
var presenceBeat = 0;
setInterval(function () {
  if (!entered) return;
  /* Latido alterno: una presencia completa y una ligera en el
     canal nuevo (el heredado siempre completa). Lo que cambia
     de verdad llama a netSendPresence() sin ligero y viaja
     completo al momento; el latido solo mantiene la presencia. */
  if (netOnline) netSendPresence(++presenceBeat % 2 === 0);
  var now = Date.now();
  Object.keys(actors).forEach(function (id) {
    var a = actors[id];
    if (a.kind === "remote" && now - a.lastSeen > 6500) removeRemote(a);
  });
  Object.keys(recentBindings).forEach(function (id) {
    if (now >= recentBindings[id].until) delete recentBindings[id];
  });
}, 2200);

/* De visita en un nido privado: cada 25 s se vuelve a pedir la
   llave en silencio. Así se ven la redecoración y las mascotas
   nuevas aunque el dueño no avise, y si dejasteis de ser amigos
   te lo dice y sales, en vez de quedarte en una copia vieja. */
setInterval(function () {
  if (!entered || me.zone !== "nido" || !nestHostId) return;
  var host = actors[nestHostId];
  if (host && host.kind === "remote" && host.nestPrivate &&
      isFriend(host.name)) requestNestData(host, true);
}, 25000);

/* Patinaje con inercia ❄️: en la pista no caminas, te deslizas.
   Tocas un punto y el pollito acelera hacia él, se pasa un poco,
   gira y frena poco a poco; contra la valla rebota suave. */
function skateStep(dt) {
  if (me.vx === undefined) { me.vx = 0; me.vy = 0; }
  var span = zoneSpan(me.zone);
  var kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  var ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  var desX = 0, desY = 0, maxV = 0.54;
  if (kx || ky) {
    var kl = Math.hypot(kx, ky);
    desX = kx / kl * maxV;
    desY = ky / kl * maxV;
  } else {
    var du = (me.tx - me.x) / 90, dv = (me.ty - me.y) / span;
    var dist = Math.hypot(du, dv);
    if (dist > 0.018) {
      var want = Math.min(maxV, 0.14 + dist * 1.25);
      desX = du / dist * want;
      desY = dv / dist * want;
    }
  }
  /* En el hielo también rodea farolas y objetos */
  if (desX || desY) {
    var dl = Math.hypot(desX, desY);
    var avI = avoidDir(me, desX / dl, desY / dl);
    desX = avI[0] * dl; desY = avI[1] * dl;
  }
  /* La velocidad persigue a la deseada con pereza: eso es la inercia.
     Sin destino, el rozamiento del hielo frena muy despacio. */
  var rate = (desX || desY) ? 1.85 : 0.85;
  var k = Math.min(1, dt * rate);
  me.vx += (desX - me.vx) * k;
  me.vy += (desY - me.vy) * k;
  me.x += me.vx * 90 * dt;
  me.y += me.vy * span * dt;
  /* Rebote suave contra los bordes de la pista */
  var z = ZONES[me.zone];
  if (me.x < 5) { me.x = 5; me.vx = Math.abs(me.vx) * 0.55; }
  if (me.x > 95) { me.x = 95; me.vx = -Math.abs(me.vx) * 0.55; }
  if (me.y < z.minY) { me.y = z.minY; me.vy = Math.abs(me.vy) * 0.55; }
  if (me.y > 94) { me.y = 94; me.vy = -Math.abs(me.vy) * 0.55; }
  /* Rodear farolas, banco y muñeco sin atravesarlos,
     donde estén tras el editor */
  (typeof sceneObstaclesFor === "function"
    ? sceneObstaclesFor(me.zone) : z.obstacles).forEach(function (o) {
    var ox = (me.x - o.x) / o.rx, oy = (me.y - o.y) / o.ry;
    var d = ox * ox + oy * oy;
    if (d < 1 && d > 0.0001) {
      var sc = 1.03 / Math.sqrt(d);
      me.x = o.x + (me.x - o.x) * sc;
      me.y = o.y + (me.y - o.y) * sc;
      me.vx *= 0.55; me.vy *= 0.55;
    }
  });
  /* Resbalon suave: si giras en seco a toda velocidad, el hielo
     te desliza un pelin de lado (sin caerte ni perder el control) */
  var speed0 = Math.hypot(me.vx, me.vy);
  if (speed0 > 0.34 && (desX || desY) &&
      desX * me.vx + desY * me.vy < -0.08) {
    var nowSlip = performance.now();
    if (!me._slipAt || nowSlip - me._slipAt > 5200) {
      me._slipAt = nowSlip;
      var px = -me.vy / speed0, py = me.vx / speed0;
      var sideSlip = (Math.random() < 0.5 ? -1 : 1) * 0.09;
      me.vx += px * sideSlip; me.vy += py * sideSlip;
      showBubble(me, "¡Uii! ⛸️", 1500);
      spawnParticles(me, "❄️", 3);
      sfx("popSoft");
    }
  }
  var speed = Math.hypot(me.vx, me.vy);
  me.vel = speed;
  me.walking = speed > 0.035;
  if (speed > 0.05) {
    if (me.vy < -0.04) me.dir = "back";
    else if (me.vy > 0.04) me.dir = "front";
    if (me.vx > 0.05) me.facing = 1;
    else if (me.vx < -0.05) me.facing = -1;
  }
  if (speed > 0.34) {
    var nowMs = performance.now();
    if (!me._skateStampAt || nowMs - me._skateStampAt > 2500) {
      me._skateStampAt = nowMs;
      stampEvent("skate");
    }
  }
}


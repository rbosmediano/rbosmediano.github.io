/* Drawtonary — red: salas privadas por relevo MQTT público.
   Cliente MQTT 3.1.1 propio sobre WebSocket seguro, conectado a
   varios brokers a
   la vez (basta que anfitrión e invitado compartan uno alcanzable),
   mensajes cifrados AES-GCM. La clave de sala se deriva del código;
   además, cada invitado acuerda una clave propia con el anfitrión
   (ECDH) para que su rol y su información privada solo los pueda
   leer su dispositivo. Sin lista pública de salas. */
(function (global) {
  "use strict";

  var BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://test.mosquitto.org:8081/mqtt"
  ];
  var CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

  function randomId(len) {
    var out = "";
    var bytes = new Uint8Array(len);
    if (global.crypto && global.crypto.getRandomValues)
      global.crypto.getRandomValues(bytes);
    else for (var i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < len; j++)
      out += CODE_ALPHABET[bytes[j] % CODE_ALPHABET.length];
    return out;
  }

  /* Código corto de 5 caracteres, fácil de dictar y teclear.
     Se siguen aceptando los códigos antiguos de 8 para que una
     sala abierta con la versión anterior no quede inaccesible. */
  function makeCode() { return randomId(5); }
  function formatCode(code) {
    code = normalizeCode(code);
    return code.length === 8 ? code.slice(0, 4) + "-" + code.slice(4) : code;
  }
  function normalizeCode(input) {
    return String(input || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }
  function isValidCode(code) {
    return /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$/.test(normalizeCode(code)) ||
      /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/.test(normalizeCode(code));
  }

  /* ---------- Cifrado ---------- */
  var subtle = (global.crypto && global.crypto.subtle) || null;
  var textEnc = new TextEncoder(), textDec = new TextDecoder();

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

  function roomKeyFor(code) {
    if (!subtle) return Promise.resolve(null);
    return subtle.digest("SHA-256", textEnc.encode("drawtonary/sala/" + code))
      .then(function (hash) {
        return subtle.importKey("raw", hash, { name: "AES-GCM" }, false,
          ["encrypt", "decrypt"]);
      }).catch(function () { return null; });
  }

  /* Derivación de sala. Los códigos cortos de 5 caracteres tienen
     pocas combinaciones, así que el tema MQTT y la clave no se
     derivan con un hash rápido (se podría probar todo el espacio
     de códigos contra un tema visto en el broker), sino con
     PBKDF2 de un millón de iteraciones: probar los ~28 millones
     de códigos llevaría horas de GPU, mucho más que una partida,
     y a quien entra solo le cuesta alrededor de un segundo una
     vez. Los códigos antiguos de 8 mantienen la derivación
     anterior para no dejar fuera a salas ya abiertas. */
  var KDF_ITERATIONS = 1000000;
  function deriveRoom(code) {
    if (!subtle) return Promise.resolve({ key: null, topicHex: null });
    if (code.length === 8) {
      return Promise.all([roomKeyFor(code),
        subtle.digest("SHA-256", textEnc.encode("drawtonary/tema/" + code))])
        .then(function (parts) {
          return { key: parts[0], topicHex: hexOf(parts[1]) };
        }).catch(function () { return { key: null, topicHex: null }; });
    }
    return subtle.importKey("raw", textEnc.encode(code), "PBKDF2", false,
      ["deriveBits"]).then(function (material) {
        return subtle.deriveBits({
          name: "PBKDF2",
          salt: textEnc.encode("drawtonary/sala-v3"),
          iterations: KDF_ITERATIONS,
          hash: "SHA-256"
        }, material, 256);
      }).then(function (baseBits) {
        var base = b64encode(new Uint8Array(baseBits));
        return Promise.all([
          subtle.digest("SHA-256", textEnc.encode("drawtonary/clave-v3/" + base))
            .then(function (hash) {
              return subtle.importKey("raw", hash, { name: "AES-GCM" }, false,
                ["encrypt", "decrypt"]);
            }),
          subtle.digest("SHA-256", textEnc.encode("drawtonary/tema-v3/" + base))
        ]);
      }).then(function (parts) {
        return { key: parts[0], topicHex: hexOf(parts[1]) };
      }).catch(function () { return { key: null, topicHex: null }; });
  }
  function hexOf(buffer) {
    var hex = "";
    new Uint8Array(buffer).slice(0, 16).forEach(function (b) {
      hex += ("0" + b.toString(16)).slice(-2);
    });
    return hex;
  }

  function makeIdentity() {
    if (!subtle) return Promise.resolve(null);
    return subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true,
      ["deriveKey"]).then(function (pair) {
        return subtle.exportKey("jwk", pair.publicKey).then(function (jwk) {
          return { privateKey: pair.privateKey, pubJwk: { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y } };
        });
      }).catch(function () { return null; });
  }

  function derivePeerKey(identity, peerPubJwk) {
    if (!subtle || !identity || !peerPubJwk) return Promise.resolve(null);
    return subtle.importKey("jwk", peerPubJwk,
      { name: "ECDH", namedCurve: "P-256" }, false, [])
      .then(function (pub) {
        return subtle.deriveKey({ name: "ECDH", public: pub },
          identity.privateKey,
          { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      }).catch(function () { return null; });
  }

  function encryptWith(key, obj, from, extra) {
    var id = randomId(10) + Date.now().toString(36);
    var envelope = { id: id, from: from };
    if (extra) Object.keys(extra).forEach(function (k) { envelope[k] = extra[k]; });
    /* Sin WebCrypto no se envía nada: nunca en claro por los
       brokers públicos. */
    if (!key || !subtle) return Promise.reject(new Error("sin cifrado"));
    var iv = global.crypto.getRandomValues(new Uint8Array(12));
    return subtle.encrypt({ name: "AES-GCM", iv: iv }, key,
      textEnc.encode(JSON.stringify(obj))).then(function (cipher) {
        envelope.iv = b64encode(iv);
        envelope.data = b64encode(new Uint8Array(cipher));
        return JSON.stringify(envelope);
      });
  }

  function decryptWith(key, envelope) {
    if (!key || !subtle || !envelope.data) return Promise.resolve(null);
    return subtle.decrypt(
      { name: "AES-GCM", iv: b64decode(envelope.iv) }, key,
      b64decode(envelope.data))
      .then(function (plain) { return JSON.parse(textDec.decode(plain)); })
      .catch(function () { return null; });
  }

  /* ---------- Cliente MQTT mínimo (probado en Duelo de propiedades) ---------- */
const mqttEnc = new TextEncoder(), mqttDec = new TextDecoder();
function mqttStr(s){
  const b = mqttEnc.encode(s), out = new Uint8Array(2+b.length);
  out[0] = b.length>>8; out[1] = b.length&255; out.set(b,2);
  return out;
}
function mqttPacket(type, parts){
  let len = 0; for(const p of parts) len += p.length;
  const head = [type]; let n = len;
  do{ let d = n%128; n = Math.floor(n/128); if(n>0) d |= 128; head.push(d); }while(n>0);
  const out = new Uint8Array(head.length+len);
  out.set(head,0);
  let off = head.length;
  for(const p of parts){ out.set(p,off); off += p.length; }
  return out;
}
function mqttConnectPkt(clientId, willTopic, willPayload){
  let flags = 0x02; // sesión limpia
  /* Keepalive de 120 s: en segundo plano los temporizadores se frenan
     y el PINGREQ puede tardar ~1 min; con 30 s el broker cortaba la
     conexión, disparaba el LWT y la sala desaparecía de la lista. */
  const parts = [mqttStr("MQTT"), new Uint8Array([4,0,0,120]), mqttStr(clientId)];
  if(willTopic){
    /* LWT: si el anfitrión se cae sin avisar, el broker publica el
       anuncio vacío retenido y la sala desaparece de la lista. */
    flags |= 0x04|(1<<3)|0x20; // will + QoS1 + retained
    parts.push(mqttStr(willTopic), mqttStr(willPayload || ""));
  }
  parts[1][1] = flags;
  return mqttPacket(0x10, parts);
}
function mqttPublishPkt(topic, payload, retain, qos, packetId){
  const parts = [mqttStr(topic)];
  if(qos>0) parts.push(new Uint8Array([packetId>>8, packetId&255]));
  if(payload) parts.push(mqttEnc.encode(payload));
  return mqttPacket(0x30|(qos<<1)|(retain?1:0), parts);
}
/* Una conexión MQTT a un broker. opts: {willTopic, willPayload,
   subscribeTopics, maxPayload, fastReconnect, onConnect,
   onMessage(topic,payload,client), onState}. Reconecta sola con
   espera creciente y se re-suscribe mientras la sesión siga abierta. */
function mqttClient(url, opts){
  const c = {url:url, ws:null, buf:new Uint8Array(0), connected:false, closed:false,
    attempts:0, reconnectTimer:null, pingTimer:null, connectTimer:null,
    packetSeq:1, pubackWaiters:new Map(), everConnected:false, failedOnce:false,
    lastRxAt:0};
  function setState(){ if(opts.onState) opts.onState(c); }
  function nextId(){ c.packetSeq = (c.packetSeq%60000)+1; return c.packetSeq; }
  function sendRaw(bytes){
    if(c.ws && c.ws.readyState===1){ try{ c.ws.send(bytes); return true; }catch(e){} }
    return false;
  }
  function fail(){
    if(c.closed) return;
    c.connected = false; c.failedOnce = true;
    if(c.pingTimer){ clearInterval(c.pingTimer); c.pingTimer = null; }
    if(c.connectTimer){ clearTimeout(c.connectTimer); c.connectTimer = null; }
    c.pubackWaiters.forEach(w=>w(false)); c.pubackWaiters.clear();
    const ws = c.ws; c.ws = null;
    if(ws){ try{ ws.close(); }catch(e){} }
    setState();
    if(!c.reconnectTimer){
      const wait = opts.fastReconnect
        ? Math.min(800*Math.pow(1.6, c.attempts), 8000)
        : Math.min(2000*Math.pow(1.7, c.attempts), 30000);
      c.attempts++;
      c.reconnectTimer = setTimeout(()=>{ c.reconnectTimer = null; connect(); }, wait);
    }
  }
  function connect(){
    if(c.closed || c.ws) return;
    let ws;
    try{ ws = new WebSocket(url, "mqtt"); }catch(e){ fail(); return; }
    c.ws = ws; ws.binaryType = "arraybuffer"; c.buf = new Uint8Array(0);
    c.connectTimer = setTimeout(()=>{ if(c.ws===ws && !c.connected) fail(); }, 12000);
    ws.onopen = ()=>{
      if(c.ws!==ws) return;
      const clientId = "draw-"+Math.random().toString(36).slice(2,12);
      if(!sendRaw(mqttConnectPkt(clientId, opts.willTopic||null, opts.willPayload||""))) fail();
    };
    ws.onmessage = ev=>{ if(c.ws===ws) onData(new Uint8Array(ev.data)); };
    ws.onerror = ()=>{ if(c.ws===ws) fail(); };
    ws.onclose = ()=>{ if(c.ws===ws) fail(); };
  }
  function onData(chunk){
    c.lastRxAt = Date.now();
    const merged = new Uint8Array(c.buf.length+chunk.length);
    merged.set(c.buf); merged.set(chunk, c.buf.length); c.buf = merged;
    while(true){
      if(c.buf.length<2) return;
      let len = 0, mult = 1, i = 1, digit, malformed = false;
      do{
        if(i>=c.buf.length) return;
        digit = c.buf[i++]; len += (digit&127)*mult; mult *= 128;
        if(i>5){ malformed = true; break; }
      }while(digit&128);
      /* Un paquete enorme de un tercero no debe tumbar la conexión
         (quien publica basura en el tablón no puede dejar a todos sin
         lista): se descarta al procesarlo; solo un tamaño absurdo
         corta la conexión. */
      if(malformed || len>262144){ fail(); return; }
      if(c.buf.length < i+len) return;
      const type = c.buf[0], body = c.buf.slice(i, i+len);
      c.buf = c.buf.slice(i+len);
      handlePacket(type, body);
      if(c.closed || !c.ws) return;
    }
  }
  function handlePacket(type, body){
    const kind = type&0xf0;
    if(kind===0x20){ // CONNACK
      if(body.length<2 || body[1]!==0){ fail(); return; }
      c.connected = true; c.everConnected = true; c.attempts = 0;
      c.lastRxAt = Date.now();
      if(c.connectTimer){ clearTimeout(c.connectTimer); c.connectTimer = null; }
      if(c.pingTimer) clearInterval(c.pingTimer);
      c.pingTimer = setInterval(()=>{
        /* Conexión zombi: el socket parece abierto pero el broker ya
           no responde ni al PINGREQ (red cambiada, app congelada en
           segundo plano…). Sin esto, el anfitrión creía estar
           anunciado y la lista creía estar conectada, sin estarlo.
           Si no llega nada en 70 s, se reconecta y se reanuncia. */
        if(c.connected && Date.now()-c.lastRxAt > 70000){ fail(); return; }
        sendRaw(mqttPacket(0xc0, []));
      }, 25000);
      const subs = opts.subscribeTopics
        || (opts.subscribeTopic ? [opts.subscribeTopic] : []);
      subs.forEach(topic=>{
        const id = nextId();
        sendRaw(mqttPacket(0x82, [new Uint8Array([id>>8, id&255]),
          mqttStr(topic), new Uint8Array([1])]));
      });
      setState();
      if(opts.onConnect) opts.onConnect(c);
    } else if(kind===0x30){ // PUBLISH entrante
      const qos = (type>>1)&3;
      if(body.length<2) return;
      const tlen = (body[0]<<8)|body[1];
      if(body.length < 2+tlen) return;
      const topic = mqttDec.decode(body.slice(2, 2+tlen));
      let off = 2+tlen, pid = 0;
      if(qos>0){
        if(body.length < off+2) return;
        pid = (body[off]<<8)|body[off+1]; off += 2;
      }
      if(qos===1) sendRaw(mqttPacket(0x40, [new Uint8Array([pid>>8, pid&255])]));
      if(body.length-off > (opts.maxPayload||4096)) return; // imposible: se ignora
      const payload = mqttDec.decode(body.slice(off));
      if(opts.onMessage) opts.onMessage(topic, payload, c);
    } else if(kind===0x40){ // PUBACK
      if(body.length>=2){
        const pid = (body[0]<<8)|body[1], w = c.pubackWaiters.get(pid);
        if(w){ c.pubackWaiters.delete(pid); w(true); }
      }
    }
    /* SUBACK y PINGRESP no necesitan respuesta. */
  }
  c.publish = (topic, payload, retain, qos)=>{
    if(!c.connected) return Promise.resolve(false);
    if(qos>0){
      const id = nextId();
      return new Promise(res=>{
        c.pubackWaiters.set(id, res);
        setTimeout(()=>{ if(c.pubackWaiters.delete(id)) res(false); }, 4000);
        if(!sendRaw(mqttPublishPkt(topic, payload, retain, qos, id))){
          c.pubackWaiters.delete(id); res(false);
        }
      });
    }
    return Promise.resolve(sendRaw(mqttPublishPkt(topic, payload, retain, 0, 0)));
  };
  c.subscribe = topic=>{
    const subs = opts.subscribeTopics
      || (opts.subscribeTopic ? [opts.subscribeTopic] : []);
    if(subs.indexOf(topic)<0){
      subs.push(topic);
      opts.subscribeTopics = subs;
    }
    if(c.connected){
      const id = nextId();
      sendRaw(mqttPacket(0x82, [new Uint8Array([id>>8, id&255]),
        mqttStr(topic), new Uint8Array([1])]));
    }
  };
  c.checkAlive = maxAge=>{
    if(c.closed || !c.connected) return;
    if(Date.now()-c.lastRxAt > maxAge) fail(); // socket zombi: reconectar
    else sendRaw(mqttPacket(0xc0, []));
  };
  c.nudge = ()=>{
    if(c.closed || c.connected || c.ws) return;
    if(c.reconnectTimer){ clearTimeout(c.reconnectTimer); c.reconnectTimer = null; }
    c.attempts = 0; connect();
  };
  c.close = withdrawTopic=>{
    c.closed = true;
    if(c.reconnectTimer){ clearTimeout(c.reconnectTimer); c.reconnectTimer = null; }
    if(c.pingTimer){ clearInterval(c.pingTimer); c.pingTimer = null; }
    if(c.connectTimer){ clearTimeout(c.connectTimer); c.connectTimer = null; }
    c.pubackWaiters.forEach(w=>w(false)); c.pubackWaiters.clear();
    const ws = c.ws;
    const finish = ()=>{
      if(c.ws===ws) c.ws = null;
      if(ws){
        try{ ws.send(mqttPacket(0xe0, [])); }catch(e){} // DISCONNECT: no dispara el LWT
        try{ ws.close(); }catch(e){}
      }
    };
    if(withdrawTopic && c.connected && ws && ws.readyState===1){
      /* Retira el anuncio (retenido vacío) y espera el acuse antes de
         cerrar, para que la sala no quede fantasma en la lista. */
      c.connected = false;
      const id = nextId();
      let done = false;
      const fin = ()=>{ if(!done){ done = true; finish(); } };
      c.pubackWaiters.set(id, fin);
      setTimeout(fin, 1500);
      try{ ws.send(mqttPublishPkt(withdrawTopic, "", true, 1, id)); }
      catch(e){ fin(); }
    } else {
      c.connected = false;
      finish();
    }
  };
  connect();
  return c;
}

  /* ---------- Transporte de sala ----------
     opts: {code, isHost, playerId, onMessage(msg, fromId), onStatus(status)}
     Temas: drawtonary/v2/<hash del código>/pub (latido y clave pública),
            .../up (invitados -> anfitrión),
            .../down/<playerId> (anfitrión -> ese invitado).
     Los temas y las derivaciones de clave llevan el prefijo
     «drawtonary»: las salas abiertas con versiones anteriores al
     cambio de nombre no conectan con esta. */
  function createTransport(opts) {
    var code = normalizeCode(opts.code);
    /* El tema lleva un hash del código, nunca el código: quien mire
       el broker no aprende cómo entrar ni derivar la clave de sala. */
    var base = null;
    var closed = false;
    var seen = new Set();
    var peerKeys = {};        /* anfitrión: playerId -> clave; invitado: "host" */
    var pinnedHostPub = null; /* clave pública del anfitrión fijada al entrar */
    var roomKey = null;
    var identity = null;
    var status = "connecting";

    var ready = Promise.all([deriveRoom(code), makeIdentity()])
      .then(function (parts) {
        roomKey = parts[0].key;
        identity = parts[1];
        if (parts[0].topicHex) {
          base = "drawtonary/v2/" + parts[0].topicHex;
          startClients();
        }
      }).catch(function () {});

    function currentStatus() {
      if (clients.some(function (c) { return c.connected; })) return "online";
      if (clients.every(function (c) { return c.failedOnce; })) return "failed";
      return "connecting";
    }
    function reportStatus() {
      var next = currentStatus();
      if (next !== status) {
        status = next;
        if (opts.onStatus) opts.onStatus(status);
      }
    }

    function publishAll(topic, payload) {
      clients.forEach(function (c) {
        if (c.connected) c.publish(topic, payload, false, 0);
      });
    }

    function sendEncrypted(suffix, key, obj, extra) {
      if (closed) return Promise.resolve(false);
      return ready.then(function () {
        if (!base || !key) return null;
        return encryptWith(key, obj, opts.playerId, extra);
      }).then(function (payload) {
        if (!payload) return false;
        if (!closed) publishAll(base + suffix, payload);
        return true;
      }).catch(function () { return false; });
    }

    /* Descifra y entrega con metadatos de autenticación:
       meta.authenticated = el mensaje venía cifrado con la clave
       acordada con ese remitente (no con la clave común de sala).
       En el hello del invitado, su clave pública viaja en el sobre
       (es pública) para que el anfitrión derive la clave y compruebe
       el token secreto del asiento antes de registrarla: así nadie
       puede suplantar a otro jugador conociendo su ID. */
    function handlePayload(topic, payload) {
      var envelope;
      try { envelope = JSON.parse(payload); } catch (e) { return; }
      if (!envelope || !envelope.id || seen.has(envelope.id)) return;
      seen.add(envelope.id);
      if (seen.size > 800) {
        var it = seen.values();
        for (var i = 0; i < 200; i++) seen.delete(it.next().value);
      }
      if (envelope.from === opts.playerId) return;
      ready.then(function () {
        if (opts.isHost && envelope.pub && identity) {
          return derivePeerKey(identity, envelope.pub).then(function (key) {
            return decryptWith(key, envelope).then(function (msg) {
              return msg ? { msg: msg, meta: {
                authenticated: true, pub: envelope.pub, key: key,
                crypto: !!subtle } } : null;
            });
          });
        }
        var peerKey = opts.isHost ? peerKeys[envelope.from] : peerKeys.host;
        return decryptWith(peerKey, envelope).then(function (msg) {
          if (msg) return { msg: msg, meta: {
            authenticated: !!peerKey, crypto: !!subtle } };
          /* La clave común de sala solo sirve para el latido público
             del anfitrión. */
          return decryptWith(roomKey, envelope).then(function (roomMsg) {
            return roomMsg ? { msg: roomMsg, meta: {
              authenticated: false, crypto: !!subtle } } : null;
          });
        });
      }).then(function (result) {
        if (!result || closed) return;
        var msg = result.msg, meta = result.meta;
        var register = Promise.resolve();
        if (!opts.isHost && msg.t === "hostHello" && msg.pub && identity) {
          var pubId = msg.pub.x + "." + msg.pub.y;
          if (!pinnedHostPub) {
            /* La primera clave del anfitrión queda fijada. */
            pinnedHostPub = pubId;
            register = derivePeerKey(identity, msg.pub).then(function (key) {
              if (key) peerKeys.host = key;
            });
          } else if (pinnedHostPub !== pubId) {
            /* Otro supuesto narrador con otra clave: alguien intenta
               hacerse pasar por el anfitrión. Avisar a la app, que no
               enviará la identidad del invitado. */
            if (!closed && opts.onMessage)
              opts.onMessage({ t: "hostConflict" }, envelope.from,
                { authenticated: false, crypto: !!subtle });
            return;
          }
        }
        return register.then(function () {
          if (!closed && opts.onMessage)
            opts.onMessage(msg, envelope.from, meta);
        });
      }).catch(function () {});
    }

    var clients = [];
    function startClients() {
      if (closed || clients.length) return;
      var topics = opts.isHost
        ? [base + "/up"]
        : [base + "/pub", base + "/down/" + opts.playerId];
      clients = BROKERS.map(function (url) {
        return mqttClient(url, {
          subscribeTopics: topics.slice(),
          maxPayload: 220000,
          fastReconnect: true,
          onMessage: handlePayload,
          onState: reportStatus,
          onConnect: reportStatus
        });
      });
    }

    function nudge() {
      if (closed) return;
      clients.forEach(function (c) {
        if (c.connected) c.checkAlive(45000);
        else c.nudge();
      });
    }
    function onVisible() { if (!document.hidden) nudge(); }
    document.addEventListener("visibilitychange", onVisible);
    global.addEventListener("pageshow", nudge);
    global.addEventListener("focus", nudge);
    global.addEventListener("online", nudge);

    return {
      status: function () { return status; },
      publicKey: function () {
        return ready.then(function () {
          return identity ? identity.pubJwk : null;
        });
      },
      /* Anfitrión: anuncio a toda la sala (latido, sin datos privados). */
      publishPublic: function (obj) {
        return sendEncrypted("/pub", roomKey, obj);
      },
      /* Anfitrión: mensaje privado a un invitado, con su clave propia. */
      sendTo: function (playerId, obj) {
        return sendEncrypted("/down/" + playerId,
          peerKeys[playerId], obj);
      },
      /* Anfitrión: responder a un hello aún no registrado (rechazo)
         cifrado con la clave candidata de ese hello. */
      sendToWithKey: function (playerId, key, obj) {
        return sendEncrypted("/down/" + playerId, key, obj);
      },
      /* Anfitrión: registrar la clave de un asiento ya validado
         (token correcto). Sustituye la anterior solo tras validar. */
      registerPeer: function (playerId, key) {
        if (key) peerKeys[playerId] = key;
      },
      hasHostKey: function () { return !!peerKeys.host || !subtle; },
      /* Invitado: el hello espera a conocer la clave pública del
         anfitrión y viaja cifrado con la clave acordada, con la
         propia clave pública en el sobre. El resto de mensajes usa
         esa misma clave acordada. */
      sendToHost: function (obj) {
        if (obj.t === "hello") {
          if (subtle && (!peerKeys.host || !identity))
            return Promise.resolve(false);
          return sendEncrypted("/up", peerKeys.host, obj,
            identity ? { pub: identity.pubJwk } : null);
        }
        return sendEncrypted("/up", peerKeys.host, obj);
      },
      nudge: nudge,
      close: function () {
        closed = true;
        document.removeEventListener("visibilitychange", onVisible);
        global.removeEventListener("pageshow", nudge);
        global.removeEventListener("focus", nudge);
        global.removeEventListener("online", nudge);
        clients.forEach(function (c) { c.close(null); });
      }
    };
  }

  global.Drawtonary = global.Drawtonary || {};
  global.Drawtonary.net = {
    BROKERS: BROKERS,
    makeCode: makeCode,
    formatCode: formatCode,
    normalizeCode: normalizeCode,
    isValidCode: isValidCode,
    randomId: randomId,
    createTransport: createTransport
  };
})(window);

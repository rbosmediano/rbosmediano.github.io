"use strict";
/* Pio Island · sonido y musica con WebAudio, sin archivos
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Sonido y música (WebAudio, sin archivos) ----------
   Música suave distinta por zona, generada nota a nota, y efectos
   cortitos: pasitos en la nieve, pop del chat, tintineo de
   maíces, chapoteos, cuenta atrás… Todo a volumen bajo. El
   contexto de audio nace tras el primer gesto (entrar/jugar),
   como pide el navegador, y la preferencia de sonido se recuerda
   en este dispositivo con una clave nueva («sound»): no se toca
   ninguna clave guardada anterior. */
var audioCtx = null, masterGain = null, musicGain = null, sfxGain = null, noiseBuf = null;
/* Dos interruptores separados (v2.19.0): Música y Sonidos.
   Quien tenía el sonido apagado/encendido de antes lo hereda
   en los dos, y puede silenciar solo la música dejando los
   pasitos, clics y compras sonando. */
var legacySound = store.get("sound", true);
if (typeof legacySound !== "boolean") legacySound = true;
var musicOn = store.get("music", legacySound);
if (typeof musicOn !== "boolean") musicOn = legacySound;
var sfxOn = store.get("sfx", legacySound);
if (typeof sfxOn !== "boolean") sfxOn = legacySound;
function anySoundOn() { return musicOn || sfxOn; }
var musicZone = null, musicTimer = null, musicStep = 0, musicNextAt = 0, musicToken = 0;
var musicCycle = 0; /* vuelta del bucle: cada una suena distinta */

function ensureAudio() {
  try {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.9;
      masterGain.connect(audioCtx.destination);
      /* Música bajita y con filtro suave: de fondo, sin cansar */
      musicGain = audioCtx.createGain(); musicGain.gain.value = 0.42;
      var musicFilter = audioCtx.createBiquadFilter();
      musicFilter.type = "lowpass"; musicFilter.frequency.value = 2100;
      musicFilter.Q.value = 0.4;
      musicGain.connect(musicFilter);
      musicFilter.connect(masterGain);
      sfxGain = audioCtx.createGain(); sfxGain.gain.value = 0.9;
      sfxGain.connect(masterGain);
      noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    /* iOS deja el contexto en "suspended" al nacer y en
       "interrupted" tras llamadas, Siri o cambiar de app:
       hay que reanudar en ambos casos, no solo en suspended.
       Sin esto la música no arrancaba en el iPhone aunque los
       efectos (que reintentan en cada toque) sí sonaran. */
    if (audioCtx.state !== "running" && audioCtx.state !== "closed") {
      var resumed = audioCtx.resume();
      if (resumed && resumed.catch) resumed.catch(function () {});
    }
    return true;
  } catch (e) { return false; }
}
/* iPhone con el interruptor de silencio puesto: Safari silencia
   WebAudio salvo que la sesión de audio sea de «reproducción».
   Un <audio> silencioso en bucle, arrancado con el gesto de
   entrar, cambia la sesión y la música suena como en cualquier
   juego. Solo en iOS; si el sonido está apagado, no se reproduce. */
var silentAudioEl = null;
var isIOSDevice = /iPhone|iPad|iPod/.test(navigator.userAgent || "") ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function silentWavUri() {
  var rate = 8000, seconds = 1, samples = rate * seconds;
  var bytes = new Uint8Array(44 + samples * 2);
  var view = new DataView(bytes.buffer);
  function writeText(offset, text) {
    for (var i = 0; i < text.length; i++)
      bytes[offset + i] = text.charCodeAt(i);
  }
  writeText(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true);
  writeText(8, "WAVEfmt "); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  writeText(36, "data"); view.setUint32(40, samples * 2, true);
  var binary = "";
  for (var j = 0; j < bytes.length; j += 8192)
    binary += String.fromCharCode.apply(null,
      bytes.subarray(j, Math.min(j + 8192, bytes.length)));
  return "data:audio/wav;base64," + btoa(binary);
}
function startSilentAudio() {
  if (!isIOSDevice || !anySoundOn()) return;
  try {
    if (!silentAudioEl) {
      silentAudioEl = document.createElement("audio");
      silentAudioEl.setAttribute("playsinline", "");
      silentAudioEl.loop = true;
      silentAudioEl.preload = "auto";
      silentAudioEl.src = silentWavUri();
    }
    if (silentAudioEl.paused) {
      var played = silentAudioEl.play();
      if (played && played.catch) played.catch(function () {});
    }
  } catch (e) {}
}
function stopSilentAudio() {
  try {
    if (silentAudioEl && !silentAudioEl.paused) silentAudioEl.pause();
  } catch (e) {}
}
/* Desbloqueo con cualquier gesto: el primer toque crea y
   reanuda el contexto (en la portada ya, para que al entrar
   la música arranque al momento) y, si ya estás en la isla y
   la música se había parado al volver de otra app, la retoma. */
function unlockAudioFromGesture() {
  if (!anySoundOn()) return;
  startSilentAudio();
  if (!ensureAudio()) return;
  if (entered && (!musicTimer ||
      (audioCtx && audioCtx.state !== "running")))
    startMusic(me.zone);
}
document.addEventListener("pointerdown", unlockAudioFromGesture, true);
document.addEventListener("touchend", unlockAudioFromGesture, true);
function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
/* Una nota con envolvente suave. dest: "music" o "sfx". */
function tone(freq, at, dur, type, peak, dest, slideTo) {
  if (!audioCtx) return;
  try {
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(dest === "music" ? musicGain : sfxGain);
    o.start(at); o.stop(at + dur + 0.05);
  } catch (e) {}
}
/* Ruido filtrado: nieve, agua, viento, crepitar del fuego */
function noiseHit(at, dur, peak, filterType, freqFrom, freqTo, dest) {
  if (!audioCtx || !noiseBuf) return;
  try {
    var src = audioCtx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var f = audioCtx.createBiquadFilter(); f.type = filterType || "lowpass";
    f.frequency.setValueAtTime(freqFrom, at);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, at + dur);
    var g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + Math.min(0.03, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f); f.connect(g);
    g.connect(dest === "music" ? musicGain : sfxGain);
    src.start(at, Math.random()); src.stop(at + dur + 0.05);
  } catch (e) {}
}
function sfxReady() { return sfxOn && ensureAudio() && audioCtx.state !== "closed"; }

/* ----- Efectos ----- */
function sfx(name) {
  if (!sfxReady()) return;
  var t = audioCtx.currentTime + 0.01;
  if (name === "click") {
    tone(640, t, 0.07, "sine", 0.045, "sfx", 520);
  } else if (name === "pop") {           /* chat y frases rápidas */
    tone(540, t, 0.13, "sine", 0.09, "sfx", 920);
  } else if (name === "popSoft") {       /* chat que llega de otro */
    tone(500, t, 0.12, "sine", 0.04, "sfx", 760);
  } else if (name === "coin") {          /* ganar maíces 🌽 */
    [1318, 1568, 2093].forEach(function (f, i) { tone(f, t + i * 0.07, 0.32, "triangle", 0.075, "sfx"); });
    tone(2637, t + 0.21, 0.4, "sine", 0.045, "sfx");
  } else if (name === "buy") {           /* comprar en la tienda */
    [1568, 1318, 1046].forEach(function (f, i) { tone(f, t + i * 0.06, 0.2, "triangle", 0.07, "sfx"); });
    [1046, 1318, 1568, 2093].forEach(function (f, i) { tone(f, t + 0.2 + i * 0.08, 0.42, "triangle", 0.07, "sfx"); });
  } else if (name === "sparkle") {       /* equipar / celebrar */
    [1568, 2093].forEach(function (f, i) { tone(f, t + i * 0.08, 0.3, "sine", 0.06, "sfx"); });
  } else if (name === "hello") {         /* saludo */
    tone(784, t, 0.16, "triangle", 0.08, "sfx");
    tone(1046, t + 0.13, 0.26, "triangle", 0.08, "sfx");
  } else if (name === "dance") {
    [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) { tone(f, t + i * 0.11, 0.2, "triangle", 0.06, "sfx"); });
  } else if (name === "laugh") {
    [880, 784, 880, 784, 659].forEach(function (f, i) { tone(f, t + i * 0.09, 0.13, "triangle", 0.055, "sfx", f * 0.92); });
  } else if (name === "heart") {
    tone(1046, t, 0.35, "sine", 0.055, "sfx");
    tone(1568, t + 0.09, 0.45, "sine", 0.04, "sfx");
  } else if (name === "confetti") {
    noiseHit(t, 0.16, 0.07, "highpass", 1800, 3200, "sfx");
    [1568, 2093, 2637].forEach(function (f, i) { tone(f, t + 0.05 + i * 0.07, 0.3, "sine", 0.04, "sfx"); });
  } else if (name === "sit") {
    tone(220, t, 0.14, "sine", 0.06, "sfx", 150);
    noiseHit(t, 0.1, 0.03, "lowpass", 600, 300, "sfx");
  } else if (name === "travel") {        /* cambiar de zona */
    noiseHit(t, 0.42, 0.05, "bandpass", 500, 1900, "sfx");
    tone(880, t + 0.16, 0.28, "sine", 0.04, "sfx", 1174);
  } else if (name === "cast") {          /* lanzar la caña */
    noiseHit(t, 0.34, 0.055, "bandpass", 700, 2400, "sfx");
    tone(620, t + 0.36, 0.16, "sine", 0.06, "sfx", 240);
    noiseHit(t + 0.36, 0.18, 0.05, "lowpass", 1200, 500, "sfx");
  } else if (name === "bite") {          /* ¡pica! */
    tone(1174, t, 0.11, "triangle", 0.09, "sfx");
    tone(1568, t + 0.11, 0.18, "triangle", 0.09, "sfx");
  } else if (name === "splash") {        /* pez fuera del agua */
    noiseHit(t, 0.4, 0.09, "lowpass", 1800, 600, "sfx");
    tone(520, t + 0.05, 0.22, "sine", 0.05, "sfx", 980);
  } else if (name === "boot" || name === "escape") {
    tone(392, t, 0.22, "triangle", 0.06, "sfx", 370);
    tone(330, t + 0.2, 0.34, "triangle", 0.06, "sfx", 262);
  } else if (name === "beep") {          /* cuenta atrás 3·2·1 */
    tone(660, t, 0.16, "square", 0.035, "sfx");
  } else if (name === "go") {            /* ¡YA! */
    tone(990, t, 0.42, "square", 0.04, "sfx");
    tone(1320, t, 0.42, "triangle", 0.06, "sfx");
  } else if (name === "piano") {         /* piano del Palacio dorado */
    [523, 659, 784, 1046, 784, 880, 1046, 1318].forEach(function (f, i) {
      tone(f, t + i * 0.16, 0.55, "triangle", 0.075, "sfx");
      tone(f * 2, t + i * 0.16, 0.3, "sine", 0.02, "sfx");
    });
  } else if (name === "chime") {         /* cristal / estrellas */
    [1568, 2093, 2637, 2093].forEach(function (f, i) {
      tone(f, t + i * 0.11, 0.5, "sine", 0.05, "sfx");
    });
  } else if (name === "fanfare") {       /* meta de la carrera */
    [523, 659, 784, 1046].forEach(function (f, i) { tone(f, t + i * 0.13, 0.4, "triangle", 0.08, "sfx"); });
    tone(1318, t + 0.54, 0.65, "triangle", 0.085, "sfx");
    tone(1046, t + 0.54, 0.65, "sine", 0.05, "sfx");
  } else if (name === "stamp") {         /* sello / misión completada */
    [784, 1046, 1318, 1568].forEach(function (f, i) { tone(f, t + i * 0.09, 0.36, "triangle", 0.075, "sfx"); });
    tone(2093, t + 0.38, 0.5, "sine", 0.05, "sfx");
  } else if (name === "welcome") {       /* entrar a la isla */
    [659, 784, 1046].forEach(function (f, i) { tone(f, t + i * 0.12, 0.4, "triangle", 0.07, "sfx"); });
  } else if (name === "menuOpen") {
    tone(700, t, 0.1, "sine", 0.05, "sfx", 980);
  } else if (name === "menuClose") {
    tone(880, t, 0.1, "sine", 0.04, "sfx", 620);
  } else if (name === "bark") {          /* ¡guau, guau! */
    tone(420, t, 0.09, "square", 0.045, "sfx", 240);
    tone(460, t + 0.14, 0.1, "square", 0.045, "sfx", 260);
    noiseHit(t, 0.07, 0.03, "bandpass", 900, 500, "sfx");
    noiseHit(t + 0.14, 0.07, 0.03, "bandpass", 1000, 550, "sfx");
  } else if (name === "throw") {         /* bola de nieve en vuelo */
    noiseHit(t, 0.3, 0.05, "bandpass", 600, 2200, "sfx");
  } else if (name === "splat") {         /* ¡salpicadura de nieve! */
    noiseHit(t, 0.22, 0.1, "lowpass", 1400, 350, "sfx");
    tone(300, t, 0.16, "sine", 0.06, "sfx", 140);
  } else if (name === "skate") {         /* cuchillas sobre el hielo */
    noiseHit(t, 0.24, 0.035, "bandpass", 2600, 3400, "sfx");
  } else if (name === "postcard") {      /* postal que llega */
    [1046, 1318, 1568].forEach(function (f, i) { tone(f, t + i * 0.09, 0.34, "triangle", 0.06, "sfx"); });
  } else if (name === "firework") {      /* cohete y estallido lejano */
    noiseHit(t, 0.5, 0.03, "bandpass", 500, 2400, "sfx");
    noiseHit(t + 0.52, 0.45, 0.07, "lowpass", 900, 220, "sfx");
    tone(180, t + 0.52, 0.4, "sine", 0.05, "sfx", 90);
  } else if (name === "meow") {          /* ¡miau! */
    tone(620, t, 0.34, "sine", 0.07, "sfx", 980);
    tone(980, t + 0.3, 0.22, "sine", 0.05, "sfx", 640);
  } else if (name === "hoot") {          /* ¡uhuu, uhuu! */
    tone(392, t, 0.24, "sine", 0.075, "sfx", 349);
    tone(392, t + 0.32, 0.38, "sine", 0.075, "sfx", 311);
  } else if (name === "squawk") {        /* graznido de pingüino */
    tone(880, t, 0.11, "square", 0.035, "sfx", 620);
    tone(990, t + 0.15, 0.13, "square", 0.035, "sfx", 660);
    noiseHit(t, 0.08, 0.02, "bandpass", 1800, 1200, "sfx");
  }
}
/* Compatibilidad: el antiguo «chirp» ahora es un brillo suave */
function chirp() { sfx("sparkle"); }
/* Pasitos: crujido de nieve fuera, toc-toc de madera en la cafetería */
var stepSide = 1;
function sfxStep() {
  if (!sfxReady()) return;
  stepSide = -stepSide;
  var t = audioCtx.currentTime + 0.01;
  if (me.zone === "pista") {
    noiseHit(t, 0.2, 0.03, "bandpass", stepSide > 0 ? 2400 : 2900, 1800, "sfx");
  } else if (me.zone === "cafe" || me.zone === "nido" || me.zone === "disco" || me.zone === "faroInt" || me.zone === "biblioteca") {
    tone(stepSide > 0 ? 190 : 165, t, 0.09, "sine", 0.05, "sfx", 120);
    noiseHit(t, 0.05, 0.025, "bandpass", 900, 600, "sfx");
  } else {
    noiseHit(t, 0.13, 0.055, "lowpass", stepSide > 0 ? 1500 : 1150, 450, "sfx");
    tone(120, t, 0.07, "sine", 0.025, "sfx", 85);
  }
}

/* ----- Música por zona -----
   Cuatro compases por zona, pero cada vuelta del bucle suena
   distinta (melodía, respuesta suave, arpegios, respiro) para
   que no canse: es un ciclo de 4 vueltas, bajito y filtrado. */
var MUSIC = {
  plaza: {
    bpm: 116, wave: "triangle", melGain: 0.085, padGain: 0.026, bassGain: 0.075,
    roots: [48, 53, 55, 48],
    chords: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]],
    melody: [76, 0, 79, 0, 84, 0, 79, 81,
             77, 0, 81, 0, 84, 0, 81, 79,
             74, 0, 79, 0, 83, 0, 79, 81,
             84, 0, 0, 79, 76, 74, 72, 0]
  },
  tiendas: {
    bpm: 124, wave: "triangle", melGain: 0.08, padGain: 0.025, bassGain: 0.07, bells: true,
    roots: [53, 48, 55, 50],
    chords: [[65, 69, 72], [60, 64, 67], [62, 67, 71], [62, 66, 69]],
    melody: [77, 0, 81, 84, 81, 0, 77, 0,
             76, 0, 79, 84, 79, 0, 76, 0,
             74, 0, 79, 83, 79, 0, 74, 0,
             78, 0, 81, 0, 77, 74, 72, 0]
  },
  cafe: {
    bpm: 82, wave: "sine", melGain: 0.08, padGain: 0.032, bassGain: 0.07,
    swing: 0.055, crackle: true, walking: true,
    roots: [48, 45, 50, 47],
    chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [59, 62, 65, 67]],
    melody: [76, 0, 0, 79, 0, 83, 0, 79,
             81, 0, 0, 76, 0, 72, 0, 0,
             77, 0, 0, 81, 0, 86, 0, 81,
             83, 0, 0, 79, 0, 74, 0, 0]
  },
  nido: {
    bpm: 76, wave: "sine", melGain: 0.075, padGain: 0.034, bassGain: 0.065,
    swing: 0.04, crackle: true,
    roots: [45, 41, 48, 43],
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 65]],
    melody: [72, 0, 0, 76, 0, 79, 0, 76,
             74, 0, 0, 72, 0, 69, 0, 0,
             76, 0, 0, 79, 0, 84, 0, 79,
             81, 0, 0, 76, 0, 74, 0, 0]
  },
  pista: {
    bpm: 132, wave: "sine", melGain: 0.07, padGain: 0.028, bassGain: 0.06, bells: true,
    roots: [50, 55, 57, 53],
    chords: [[62, 66, 69], [59, 62, 67], [61, 64, 69], [60, 65, 69]],
    melody: [81, 0, 86, 0, 81, 0, 78, 0,
             79, 0, 83, 0, 79, 0, 74, 0,
             76, 0, 81, 0, 85, 0, 81, 0,
             84, 0, 0, 81, 79, 76, 74, 0]
  },
  disco: {
    bpm: 128, wave: "square", melGain: 0.04, padGain: 0.02, bassGain: 0.085, bells: true,
    roots: [45, 41, 48, 43],
    chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
    melody: [69, 0, 72, 0, 76, 0, 72, 69,
             65, 0, 69, 0, 72, 0, 69, 65,
             72, 0, 76, 0, 79, 0, 76, 72,
             71, 0, 74, 0, 71, 69, 67, 0]
  },
  parque: {
    bpm: 96, wave: "sine", melGain: 0.075, padGain: 0.03, bassGain: 0.065,
    birds: true,
    roots: [43, 40, 48, 50],
    chords: [[59, 62, 67], [64, 67, 71], [60, 64, 67], [62, 66, 69]],
    melody: [74, 0, 79, 0, 83, 0, 79, 0,
             76, 0, 79, 0, 83, 0, 86, 0,
             84, 0, 79, 0, 76, 0, 79, 0,
             81, 0, 78, 0, 74, 0, 0, 0]
  },
  faro: {
    bpm: 72, wave: "sine", melGain: 0.07, padGain: 0.034, bassGain: 0.06, bells: true,
    roots: [45, 41, 48, 43],
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 65]],
    melody: [76, 0, 0, 72, 0, 69, 0, 0,
             74, 0, 0, 72, 0, 0, 69, 0,
             76, 0, 79, 0, 76, 0, 72, 0,
             74, 0, 0, 71, 0, 69, 0, 0]
  },
  montana: {
    bpm: 126, wave: "triangle", melGain: 0.075, padGain: 0.026, bassGain: 0.07, bells: true,
    roots: [50, 55, 53, 57],
    chords: [[62, 66, 69], [59, 62, 67], [60, 65, 69], [61, 64, 69]],
    melody: [81, 0, 78, 81, 86, 0, 81, 0,
             79, 0, 83, 79, 74, 0, 79, 0,
             81, 0, 85, 81, 76, 0, 81, 0,
             84, 0, 81, 79, 78, 0, 74, 0]
  },
  granja: {
    bpm: 112, wave: "triangle", melGain: 0.08, padGain: 0.026, bassGain: 0.075,
    roots: [48, 53, 55, 53],
    chords: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [65, 69, 72]],
    melody: [72, 76, 79, 76, 81, 0, 79, 76,
             77, 81, 84, 81, 77, 0, 74, 0,
             74, 79, 83, 79, 81, 0, 79, 74,
             76, 0, 72, 0, 74, 0, 72, 0]
  },
  biblioteca: {
    bpm: 68, wave: "sine", melGain: 0.068, padGain: 0.034, bassGain: 0.058,
    swing: 0.045, crackle: true,
    roots: [45, 41, 43, 48],
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [60, 64, 67, 71]],
    melody: [72, 0, 0, 76, 0, 0, 74, 0,
             69, 0, 0, 72, 0, 0, 0, 0,
             71, 0, 0, 74, 0, 0, 72, 0,
             76, 0, 0, 72, 0, 0, 0, 0]
  },
  circuito: {
    bpm: 132, wave: "triangle", melGain: 0.078, padGain: 0.024, bassGain: 0.072, walking: true,
    roots: [45, 50, 52, 48],
    chords: [[57, 61, 64], [62, 66, 69], [64, 68, 71], [60, 64, 67]],
    melody: [76, 0, 81, 0, 84, 0, 81, 0,
             79, 0, 84, 0, 88, 0, 84, 0,
             81, 0, 79, 0, 76, 0, 79, 0,
             84, 0, 81, 0, 76, 0, 0, 0]
  },
  bosque: {
    bpm: 84, wave: "sine", melGain: 0.07, padGain: 0.032, bassGain: 0.06,
    birds: true, crackle: true,
    roots: [43, 45, 41, 48],
    chords: [[59, 62, 67], [57, 60, 64], [53, 57, 60], [60, 64, 67]],
    melody: [74, 0, 71, 0, 67, 0, 71, 0,
             72, 0, 76, 0, 72, 0, 69, 0,
             74, 0, 77, 0, 74, 0, 71, 0,
             72, 0, 0, 69, 0, 67, 0, 0]
  },
  playa: {
    bpm: 96, wave: "triangle", melGain: 0.07, padGain: 0.03, bassGain: 0.062, birds: true,
    roots: [48, 45, 50, 43],
    chords: [[60, 64, 67], [57, 60, 64], [62, 66, 69], [55, 59, 62]],
    melody: [76, 0, 79, 81, 0, 79, 76, 0,
             74, 0, 76, 79, 0, 0, 72, 0,
             76, 0, 79, 81, 84, 81, 79, 0,
             76, 74, 0, 72, 0, 0, 0, 0]
  },
  muelle: {
    bpm: 86, wave: "sine", melGain: 0.07, padGain: 0.032, bassGain: 0.06, birds: true,
    roots: [45, 41, 48, 43],
    chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
    melody: [72, 0, 0, 76, 0, 74, 0, 0,
             69, 0, 72, 0, 0, 0, 67, 0,
             72, 0, 76, 79, 0, 76, 74, 0,
             72, 0, 0, 0, 0, 0, 0, 0]
  },
};
function scheduleMusicStep(track, step, at, cycle) {
  var bar = Math.floor(step / 8), s = step % 8;
  var stepDur = 60 / track.bpm / 2 * 1.08; /* un pelín más pausada */
  var phase = ((cycle || 0) % 4 + 4) % 4;
  if (track.swing && s % 2 === 1) at += track.swing;
  if (s === 0) { /* acorde suave de fondo */
    track.chords[bar].forEach(function (m) {
      tone(midiHz(m), at, stepDur * 8.4, "triangle", track.padGain * 0.72, "music");
    });
  }
  if (phase === 2 && s % 2 === 0) { /* arpegio flojito del acorde */
    var arp = track.chords[bar][(s / 2) % track.chords[bar].length] + 12;
    tone(midiHz(arp), at, stepDur * 1.7, "sine", track.melGain * 0.3, "music");
  }
  /* Bajo suave: raíz al empezar, quinta o paseo en la cafetería */
  if (s === 0 || s === 4) tone(midiHz(track.roots[bar]), at, stepDur * 3.4, "sine", track.bassGain * 0.68, "music");
  if (track.walking && (s === 2 || s === 6))
    tone(midiHz(track.roots[bar] + (s === 2 ? 7 : 12)), at, stepDur * 1.8, "sine", track.bassGain * 0.5, "music");
  else if (s === 6 && phase !== 3) tone(midiHz(track.roots[bar] + 7), at, stepDur * 1.8, "sine", track.bassGain * 0.46, "music");
  var mel = track.melody[step];
  if (phase === 3 && s % 4 !== 0) mel = 0; /* vuelta de respiro */
  if (phase === 1 && mel && step % 16 >= 8) mel -= 12; /* respuesta grave */
  if (mel) {
    tone(midiHz(mel), at, stepDur * 2.8, track.wave, track.melGain * 0.55, "music");
    tone(midiHz(mel) * 2, at, stepDur * 1.4, "sine", track.melGain * 0.1, "music");
  }
  if (track.bells && mel && phase !== 3 && step % 8 === 0) {
    tone(midiHz(mel + 12), at, stepDur * 1.6, "sine", track.melGain * 0.16, "music");
  }
  if (track.birds && (step === 2 || step === 20) && Math.random() < 0.35) {
    var bt = at + stepDur * 0.5;
    tone(2350, bt, 0.12, "sine", 0.009, "music", 3150);
    tone(2750, bt + 0.16, 0.14, "sine", 0.008, "music", 2200);
  }
  if (track.crackle && Math.random() < 0.16) {
    noiseHit(at + Math.random() * stepDur, 0.05, 0.007, "lowpass", 900, 400, "music");
  }
}
function musicScheduler() {
  /* Pestaña oculta: el audio está suspendido y no se
     programan notas que nadie va a oír (batería) */
  if (!audioCtx || !musicZone || document.hidden) return;
  var track = MUSIC[musicZone];
  var stepDur = 60 / track.bpm / 2 * 1.08;
  if (musicNextAt < audioCtx.currentTime - 0.3) musicNextAt = audioCtx.currentTime + 0.05;
  while (musicNextAt < audioCtx.currentTime + 0.55) {
    scheduleMusicStep(track, musicStep,
      Math.max(musicNextAt, audioCtx.currentTime + 0.02), musicCycle);
    musicNextAt += stepDur;
    musicStep++;
    if (musicStep >= 32) { musicStep = 0; musicCycle++; }
  }
}
MUSIC.tiovivo = { /* vals de feria, alegre y con campanitas */
  bpm: 132, wave: "triangle", melGain: 0.08, padGain: 0.026, bassGain: 0.07, bells: true,
  roots: [48, 55, 53, 55],
  chords: [[60, 64, 67], [62, 66, 69], [65, 69, 72], [62, 66, 69]],
  melody: [76, 79, 84, 79, 81, 79, 76, 0,
           74, 78, 83, 78, 79, 78, 74, 0,
           77, 81, 84, 81, 86, 81, 77, 0,
           79, 83, 86, 83, 84, 0, 79, 0]
};
MUSIC.refugio = { /* chimenea, madera y calma de montaña */
  bpm: 72, wave: "sine", melGain: 0.068, padGain: 0.034, bassGain: 0.058,
  swing: 0.04, crackle: true,
  roots: [43, 48, 45, 50],
  chords: [[55, 59, 62, 66], [60, 64, 67, 71], [57, 60, 64, 67], [62, 66, 69, 72]],
  melody: [71, 0, 0, 74, 0, 0, 72, 0,
           67, 0, 0, 71, 0, 0, 0, 0,
           72, 0, 0, 76, 0, 0, 74, 0,
           71, 0, 0, 67, 0, 0, 0, 0]
};
MUSIC.agencia = { /* sigilo suave de base secreta */
  bpm: 92, wave: "triangle", melGain: 0.062, padGain: 0.03, bassGain: 0.066,
  roots: [45, 45, 41, 43],
  chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
  melody: [69, 0, 0, 72, 0, 71, 0, 0,
           69, 0, 0, 0, 67, 0, 64, 0,
           65, 0, 0, 69, 0, 72, 0, 0,
           71, 0, 69, 0, 67, 0, 0, 0]
};
MUSIC.jardin = MUSIC.parque; /* pájaros y calma en tu jardín */
MUSIC.faroInt = MUSIC.faro;
MUSIC.tienda = MUSIC.tiendas; /* dentro suena la misma alegría */
MUSIC.mascotasInt = MUSIC.tiendas; /* dentro suena la misma calma */
function startMusic(zoneId) {
  if (!musicOn || !entered || !ensureAudio()) return;
  startSilentAudio();
  /* Si el contexto quedó suspendido/interrumpido (volver de
     otra app en iOS), el temporizador sigue vivo pero no suena
     nada: no vale el «ya está sonando», hay que reanudar. */
  if (musicZone === zoneId && musicTimer &&
      audioCtx.state === "running") return;
  var token = ++musicToken;
  var begin = function () {
    if (token !== musicToken || !musicOn || !entered) return;
    ensureAudio();
    musicZone = zoneId;
    musicStep = 0;
    musicNextAt = audioCtx.currentTime + 0.06;
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = setInterval(musicScheduler, 200);
    musicScheduler();
    try {
      musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
      musicGain.gain.setValueAtTime(musicGain.gain.value, audioCtx.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.42, audioCtx.currentTime + 0.7);
    } catch (e) {}
  };
  if (musicTimer) { /* fundido entre zonas, sin corte brusco */
    try {
      musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
      musicGain.gain.setValueAtTime(musicGain.gain.value, audioCtx.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.3);
    } catch (e) {}
    setTimeout(begin, 320);
  } else begin();
}
function stopMusic() {
  musicToken++;
  musicZone = null;
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (audioCtx && musicGain) {
    try {
      musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
      musicGain.gain.setValueAtTime(musicGain.gain.value, audioCtx.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);
    } catch (e) {}
  }
}
/* Botón de sonido visible arriba: apaga/enciende los dos a la
   vez. En Ajustes van por separado: Música y Sonidos. */
function applySoundSetting() {
  var btn = $("#soundBtn"), any = anySoundOn();
  btn.classList.toggle("off", !any);
  btn.setAttribute("aria-pressed", String(any));
  btn.setAttribute("aria-label", any ? "Silenciar música y sonidos" : "Activar música y sonidos");
  btn.innerHTML = icoSpan(any ? "soundOn" : "soundOff") +
    '<span class="sound-label">' + (any ? "Sonido" : "Silencio") + "</span>";
  var mb = $("#musicToggleBtn"), sb = $("#sfxToggleBtn");
  if (mb) {
    mb.textContent = musicOn ? "Sí ✓" : "No";
    mb.setAttribute("aria-pressed", String(musicOn));
  }
  if (sb) {
    sb.textContent = sfxOn ? "Sí ✓" : "No";
    sb.setAttribute("aria-pressed", String(sfxOn));
  }
}
function setMusicOn(on) {
  musicOn = !!on;
  store.set("music", musicOn);
  applySoundSetting();
  if (musicOn) {
    startSilentAudio();
    ensureAudio();
    if (entered) startMusic(me.zone);
  } else {
    stopMusic();
    if (!sfxOn) stopSilentAudio();
  }
}
function setSfxOn(on) {
  sfxOn = !!on;
  store.set("sfx", sfxOn);
  applySoundSetting();
  if (sfxOn) {
    startSilentAudio();
    ensureAudio();
    sfx("hello");
  } else if (!musicOn) stopSilentAudio();
}
$("#soundBtn").addEventListener("click", function () {
  var turnOn = !anySoundOn();
  setMusicOn(turnOn);
  setSfxOn(turnOn);
});
applySoundSetting();
/* Clic suave en los botones; los que tienen sonido propio
   (acciones, frases, comprar, pescar, correr…) no lo duplican */
document.addEventListener("click", function (e) {
  var btn = e.target.closest ? e.target.closest("button") : null;
  if (!btn || btn.disabled) return;
  if (btn.id === "soundBtn" || btn.id === "menuBtn" || btn.id === "enterBtn" ||
      btn.id === "fishBtn" || btn.id === "runBtn") return;
  if (btn.classList.contains("action-btn") || btn.classList.contains("quick-chip") ||
      btn.classList.contains("buy-btn") || btn.classList.contains("zone-btn") ||
      btn.classList.contains("sign") ||
      btn.classList.contains("scene-interact-extra")) return;
  if (btn.id === "stallBtn" || btn.id === "petStallBtn" || btn.id === "pondSignBtn" || btn.id === "petRaceSignBtn" || btn.id === "raceSignBtn" || btn.id === "catchSignBtn" || btn.id === "memorySignBtn" || btn.id === "cafeBtn" || btn.id === "discoBtn" || btn.id === "danceSignBtn" || btn.id === "sledSignBtn" || btn.id === "hideSignBtn" || btn.id === "faroDoorBtn" || btn.id === "bibliotecaBtn" || btn.id === "bibliotecaDoorBtn" || btn.id === "bookStandBtn" || btn.id === "cafeMenuBtn" || btn.id === "cafeCounterBtn" || btn.id === "carSignBtn" || btn.id === "skySignBtn" || btn.id === "shopCatalogBtn" || btn.id === "petCatalogBtn" || btn.id === "petAccCatalogBtn" || btn.id === "tiendaDoorBtn" || btn.id === "mascotasDoorBtn" || btn.id === "discoDoorBtn" || btn.id === "cafeDoorBtn" || btn.id === "carouselBtn" || btn.id === "carouselSignBtn" || btn.id === "nestDoorBtn" || btn.id === "cottonBtn" || btn.id === "luxuryBtnA" || btn.id === "luxuryBtnB" || btn.id === "nestPostBtn" || btn.id === "decorateBtn") return;
  sfx("click");
});

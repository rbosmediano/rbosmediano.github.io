/* Wolf Valley — ambiente sonoro del narrador.
   Solo suena en el dispositivo del anfitrión (app.js nunca lo arranca para
   un invitado). Todo generado con WebAudio, sin archivos: viento
   nocturno (ruido filtrado con vaivén lento), un búho lejano de vez
   en cuando y una campana grave al amanecer y al cerrar la votación.
   Volumen bajo, por debajo de la voz, con ducking mientras el
   narrador habla (lo pide voice.js). Como la voz, pide sesión
   de reproducción en iOS para no devolver la página a una ruta
   ambiental/auricular entre anuncios. */
(function (global) {
  "use strict";

  var LS_ENABLED = "wolf-valley-ambient";

  function read(key) {
    try { return global.localStorage.getItem(key); } catch (e) { return null; }
  }
  function store(key, value) {
    try { global.localStorage.setItem(key, value); } catch (e) {}
  }

  var enabled = read(LS_ENABLED) !== "0"; /* activado por defecto */
  var audible = true;    /* interruptor general de voz/sonido */
  var unlocked = false;  /* hace falta un toque del anfitrión */
  var running = false;   /* el ambiente debería estar sonando */
  var ducked = false;    /* el narrador está hablando */
  var mode = "lobby";    /* lobby|night|day */

  var ctx = null;
  var windGain = null;
  var windLfoGain = null;
  var whistleGain = null;
  var owlTimer = null;

  /* Volumen del viento según el momento: de día apenas se oye. */
  function volumeForMode(m) {
    if (m === "night") return 0.075;
    if (m === "day") return 0.012;
    return 0.04; /* lobby */
  }
  function lfoForMode(m) {
    if (m === "night") return 0.02;
    if (m === "day") return 0.003;
    return 0.01;
  }

  function supported() {
    return typeof global.AudioContext !== "undefined" ||
      typeof global.webkitAudioContext !== "undefined";
  }

  function requestPlaybackSession() {
    try {
      var session = global.navigator && global.navigator.audioSession;
      if (session && session.type !== "playback")
        session.type = "playback";
    } catch (e) {}
  }

  function ensureContext() {
    requestPlaybackSession();
    if (ctx) return true;
    if (!supported()) return false;
    try {
      var AC = global.AudioContext || global.webkitAudioContext;
      ctx = new AC();
    } catch (e) {
      ctx = null;
      return false;
    }

    var master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);

    /* Ruido blanco en bucle: la materia prima del viento. */
    var seconds = 3;
    var buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    var last = 0;
    for (var i = 0; i < data.length; i++) {
      /* Suavizado simple: ruido más marrón, menos siseo. */
      var white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }

    var source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    var filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    filter.Q.value = 0.5;

    windGain = ctx.createGain();
    windGain.gain.value = 0;

    source.connect(filter);
    filter.connect(windGain);
    windGain.connect(master);
    source.start();

    /* Vaivén lento del volumen: ráfagas que vienen y van. */
    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 0;
    lfo.connect(windLfoGain);
    windLfoGain.connect(windGain.gain);
    lfo.start();

    /* Y del tono del viento, a otro ritmo, para que no se note el bucle. */
    var filterLfo = ctx.createOscillator();
    filterLfo.frequency.value = 0.045;
    var filterLfoGain = ctx.createGain();
    filterLfoGain.gain.value = 150;
    filterLfo.connect(filterLfoGain);
    filterLfoGain.connect(filter.frequency);
    filterLfo.start();

    /* Un silbido lejano entre los pinos, casi inaudible. */
    var whistleSource = ctx.createBufferSource();
    whistleSource.buffer = buffer;
    whistleSource.loop = true;
    whistleSource.playbackRate.value = 0.7;
    var whistleFilter = ctx.createBiquadFilter();
    whistleFilter.type = "bandpass";
    whistleFilter.frequency.value = 880;
    whistleFilter.Q.value = 9;
    whistleGain = ctx.createGain();
    whistleGain.gain.value = 0;
    whistleSource.connect(whistleFilter);
    whistleFilter.connect(whistleGain);
    whistleGain.connect(master);
    whistleSource.start();
    var whistleLfo = ctx.createOscillator();
    whistleLfo.frequency.value = 0.11;
    var whistleLfoGain = ctx.createGain();
    whistleLfoGain.gain.value = 0.0016;
    whistleLfo.connect(whistleLfoGain);
    whistleLfoGain.connect(whistleGain.gain);
    whistleLfo.start();

    ambient._master = master;
    return true;
  }

  function applyGain(fast) {
    if (!ctx || !windGain) return;
    var on = enabled && audible && running;
    var target = on ? volumeForMode(mode) * (ducked ? 0.35 : 1) : 0;
    var t = ctx.currentTime;
    windGain.gain.cancelScheduledValues(t);
    windGain.gain.setTargetAtTime(target, t, fast ? 0.15 : 0.6);
    if (windLfoGain)
      windLfoGain.gain.setTargetAtTime(
        on ? lfoForMode(mode) * (ducked ? 0.35 : 1) : 0, t, 0.6);
    if (whistleGain)
      whistleGain.gain.setTargetAtTime(
        on && mode === "night" ? 0.0035 * (ducked ? 0.4 : 1) : 0, t, 0.6);
  }

  /* Búho lejano: dos ululatos suaves, muy de vez en cuando y solo
     de noche. */
  function hoot(at, freq) {
    var osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, at);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.86, at + 0.34);
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.032, at + 0.09);
    gain.gain.setValueAtTime(0.032, at + 0.2);
    gain.gain.linearRampToValueAtTime(0, at + 0.38);
    osc.connect(gain);
    gain.connect(ambient._master);
    osc.start(at);
    osc.stop(at + 0.42);
  }

  function scheduleOwl() {
    if (owlTimer) { clearTimeout(owlTimer); owlTimer = null; }
    if (!running || !enabled || !audible || mode !== "night") return;
    owlTimer = setTimeout(function () {
      owlTimer = null;
      if (!ctx || !running || !enabled || !audible || mode !== "night") return;
      if (ctx.state === "suspended") { scheduleOwl(); return; }
      var t = ctx.currentTime + 0.05;
      var base = 340 + Math.random() * 50;
      hoot(t, base);
      hoot(t + 0.58, base * 0.94);
      scheduleOwl();
    }, 18000 + Math.random() * 32000);
  }

  /* Campana grave y breve: amanecer y cierre de la votación. */
  function bell() {
    requestPlaybackSession();
    if (!enabled || !audible || !unlocked) return;
    if (!ensureContext()) return;
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (e) {}
    }
    var t = ctx.currentTime + 0.02;
    var partials = [
      { freq: 196, amp: 0.11, decay: 2.8 },
      { freq: 392, amp: 0.055, decay: 1.9 },
      { freq: 587, amp: 0.026, decay: 1.2 },
      { freq: 784, amp: 0.012, decay: 0.7 }
    ];
    partials.forEach(function (p) {
      var osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = p.freq;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(p.amp, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + p.decay);
      osc.connect(gain);
      gain.connect(ambient._master);
      osc.start(t);
      osc.stop(t + p.decay + 0.05);
    });
  }

  /* Desbloqueo dentro de un toque del anfitrión (iPhone no deja sonar
     audio antes). No arranca nada por sí solo. */
  function unlock() {
    requestPlaybackSession();
    if (!ensureContext()) return false;
    unlocked = true;
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (e) {}
    }
    return true;
  }

  function start(newMode) {
    if (newMode) mode = newMode;
    running = true;
    if (!enabled || !audible) { applyGain(false); return false; }
    if (!unlock()) return false;
    applyGain(false);
    scheduleOwl();
    return true;
  }

  function stop() {
    running = false;
    if (owlTimer) { clearTimeout(owlTimer); owlTimer = null; }
    applyGain(true);
  }

  function setMode(newMode) {
    mode = newMode || "lobby";
    if (running) {
      applyGain(false);
      scheduleOwl();
    }
  }

  function setEnabled(value) {
    enabled = !!value;
    store(LS_ENABLED, enabled ? "1" : "0");
    if (!enabled) {
      if (owlTimer) { clearTimeout(owlTimer); owlTimer = null; }
      applyGain(true);
    } else if (running && audible && unlocked) {
      applyGain(false);
      scheduleOwl();
    }
  }

  /* Interruptor general de voz/sonido: apagado = silencio total. */
  function setAudible(value) {
    audible = !!value;
    if (!audible && owlTimer) { clearTimeout(owlTimer); owlTimer = null; }
    applyGain(true);
    if (audible) scheduleOwl();
  }

  /* El ambiente baja mientras el narrador habla y vuelve después. */
  function duck(value) {
    ducked = !!value;
    applyGain(true);
  }

  var ambient = {
    supported: supported,
    unlock: unlock,
    start: start,
    stop: stop,
    setMode: setMode,
    setEnabled: setEnabled,
    setAudible: setAudible,
    duck: duck,
    bell: bell,
    requestPlaybackSession: requestPlaybackSession,
    isEnabled: function () { return enabled; },
    isUnlocked: function () { return unlocked; },
    isRunning: function () { return running; },
    mode: function () { return mode; },
    volumeForMode: volumeForMode,
    _master: null
  };

  global.Lobo = global.Lobo || {};
  global.Lobo.ambient = ambient;
  if (typeof module !== "undefined" && module.exports) module.exports = ambient;
})(typeof window !== "undefined" ? window : globalThis);

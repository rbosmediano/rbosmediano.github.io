"use strict";
/* Pio Island · motor Phaser de minijuegos
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ============================================================
   v3.1.0 · Motor Phaser de minijuegos y casos
   Phaser (CDN con SRI) dibuja las escenas de acción, las
   partículas, los tweens y los casos point & click. Las
   reglas, premios, récords, guardados y el online siguen en
   el código de siempre: Phaser solo lee el estado del juego
   y lo pinta bonito y fluido. Si Phaser no carga (sin red),
   se avisa con una plaquita y todo sigue jugable con el
   arte clásico, sin romper nada.
   ============================================================ */
var PHASER_SRI = "sha384-bcpiSslshEqIfUoxXWFNw7kqGDrRhwSYbr2IHOzGmD5dX3pDoM89ZGkqW9qFP0Ks";
var phaserWaiters = [], phaserLoading = false, phaserFailed = false;
function phaserReady() {
  return typeof Phaser !== "undefined" && !!Phaser.Game;
}
function ensurePhaser(cb) {
  if (phaserReady()) { cb(true); return; }
  if (phaserFailed) { cb(false); return; }
  phaserWaiters.push(cb);
  if (phaserLoading) return;
  phaserLoading = true;
  var started = performance.now();
  /* La etiqueta <script defer> del head puede estar cargando:
     esperamos un poco antes de pedir la copia de respaldo. */
  (function poll() {
    if (phaserReady()) return phaserDone(true);
    if (performance.now() - started < 3500) {
      setTimeout(poll, 120);
      return;
    }
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js";
    s.integrity = PHASER_SRI;
    s.crossOrigin = "anonymous";
    s.onload = function () { phaserDone(phaserReady()); };
    s.onerror = function () { phaserDone(false); };
    document.head.appendChild(s);
  })();
  function phaserDone(ok) {
    phaserLoading = false;
    if (!ok) phaserFailed = true;
    var list = phaserWaiters;
    phaserWaiters = [];
    list.forEach(function (fn) { try { fn(ok); } catch (e) {} });
  }
}
function phaserChip(parent) {
  if (!parent || parent.querySelector(".phaser-chip")) return;
  var chip = document.createElement("div");
  chip.className = "phaser-chip";
  chip.setAttribute("role", "status");
  chip.textContent = "⚠️ Phaser no cargó (¿sin conexión?): juegas con el motor clásico, todo sigue funcionando.";
  parent.appendChild(chip);
}
function fxOn() { return animationsOn && !reducedMotion(); }
/* Nitidez retina: el lienzo Phaser se crea a píxeles reales
   (CSS × DPR, hasta 3) y la cámara escala por el DPR, así el
   mundo sigue midiéndose en píxeles CSS pero nada se estira
   borroso en el iPhone. Las texturas por código se generan
   supersampleadas ×3 y los textos con resolución DPR. */
/* En el móvil, texturas ×2 y lienzo hasta DPR 2: nítido
   igual a ese tamaño y mucha menos memoria/GPU que ×3 */
var PX_SS = perfMobile() ? 2 : 3;
function pxDPR(w, h) {
  var d = Math.min(perfMobile() ? 2 : 3, window.devicePixelRatio || 1);
  var budget = perfMobile() ? 3200000 : 5200000;
  while (d > 1 && w * h * d * d > budget) d -= 0.5;
  return d;
}
function pxMeasure(el) {
  /* clientWidth: tamaño de layout, sin la escala de la animación */
  var w = Math.max(2, Math.round(el ? el.clientWidth : 0));
  var h = Math.max(2, Math.round(el ? el.clientHeight : 0));
  return { w: w, h: h, dpr: pxDPR(w, h) };
}
function pxApplyCamera(scene, m) {
  if (!scene.px) scene.px = {};
  scene.px.cssW = m.w;
  scene.px.cssH = m.h;
  scene.px.dpr = m.dpr;
  var cam = scene.cameras.main;
  cam.setZoom(m.dpr);
  cam.centerOn(m.w / 2, m.h / 2);
}
function pxTextRes() {
  return Math.min(perfMobile() ? 2 : 3, window.devicePixelRatio || 1);
}
function pxSyncSize(holder, layer, onResize) {
  if (!layer || !layer.isConnected) return;
  var m = pxMeasure(layer);
  var prev = holder.measure;
  if (prev && Math.abs(prev.w - m.w) < 1 &&
      Math.abs(prev.h - m.h) < 1 && prev.dpr === m.dpr) return;
  holder.measure = m;
  if (holder.game) {
    try {
      holder.game.scale.setGameSize(Math.round(m.w * m.dpr),
        Math.round(m.h * m.dpr));
    } catch (e) {}
  }
  if (holder.scene && onResize) onResize(holder.scene, m);
}
function pxWatchSize(holder, layer, onResize) {
  if (!layer) return;
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      pxSyncSize(holder, layer, onResize);
    });
    ro.observe(layer);
    holder.ro = ro;
  }
  /* La ventana puede asentarse tras la animación de apertura */
  requestAnimationFrame(function () { pxSyncSize(holder, layer, onResize); });
  setTimeout(function () { pxSyncSize(holder, layer, onResize); }, 380);
}
function pxGameConfig(layer, transparent, bg) {
  var m = pxMeasure(layer);
  return { measure: m, config: {
    type: Phaser.AUTO,
    parent: layer,
    transparent: !!transparent,
    backgroundColor: bg,
    banner: false,
    disableContextMenu: true,
    audio: { noAudio: true },
    render: { antialias: true, roundPixels: false,
      powerPreference: "low-power" },
    /* En el móvil Phaser dibuja a 30 fps (la lógica de cada
       minijuego sigue a su ritmo): mitad de GPU y de calor */
    fps: perfMobile()
      ? { target: 30, forceSetTimeOut: true }
      : { target: 60 },
    scale: { mode: Phaser.Scale.NONE,
      width: Math.round(m.w * m.dpr), height: Math.round(m.h * m.dpr) },
    scene: []
  } };
}
function hexInt(css) {
  return parseInt(String(css).replace("#", ""), 16) || 0xffffff;
}
/* Texturas dibujadas por código: nada de imágenes externas */
function phaserTextures(scene) {
  if (scene.textures.exists("px-dot")) return;
  var g = scene.make.graphics({ x: 0, y: 0 }, false);
  function tex(key, w, h, draw) {
    g.clear();
    g.setScale(PX_SS);
    draw(g, w, h);
    g.generateTexture(key, w * PX_SS, h * PX_SS);
    g.setScale(1);
  }
  tex("px-dot", 32, 32, function (g) {
    g.fillGradientStyle(0xffffff, 0xffffff, 0xffffff, 0xffffff, 1, 1, 0, 0);
    g.fillCircle(16, 16, 15);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(16, 16, 7);
  });
  tex("px-star", 40, 40, function (g) {
    g.fillStyle(0xffd93b, 1);
    g.lineStyle(3, 0xa86e04, 1);
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var r = i % 2 ? 8 : 18;
      pts.push(new Phaser.Geom.Point(20 + Math.cos(a) * r, 20 + Math.sin(a) * r));
    }
    g.fillPoints(pts, true);
    g.strokePoints(pts, true);
  });
  tex("px-spark", 36, 36, function (g) {
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(18, 0, 22, 14, 14, 14);
    g.fillTriangle(18, 36, 22, 22, 14, 22);
    g.fillTriangle(0, 18, 14, 14, 14, 22);
    g.fillTriangle(36, 18, 22, 14, 22, 22);
    g.fillCircle(18, 18, 4);
  });
  tex("px-confetti", 16, 10, function (g) {
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(0, 0, 16, 10, 3);
  });
  tex("px-heart", 40, 38, function (g) {
    g.fillStyle(0xff5d8f, 1);
    g.lineStyle(3, 0xb01e4b, 1);
    g.fillCircle(13, 13, 10);
    g.fillCircle(27, 13, 10);
    g.fillTriangle(4, 18, 36, 18, 20, 36);
    g.fillStyle(0xffffff, 0.55);
    g.fillCircle(11, 10, 4);
  });
  tex("px-corn", 64, 84, function (g) {
    g.fillStyle(0x2e9e63, 1);
    g.lineStyle(3, 0x1f6e4a, 1);
    g.fillTriangle(32, 82, 6, 40, 26, 58);
    g.fillTriangle(32, 82, 58, 40, 38, 58);
    g.fillStyle(0xffd93b, 1);
    g.lineStyle(3, 0xb97a08, 1);
    g.fillEllipse(32, 36, 34, 62);
    g.strokeEllipse(32, 36, 34, 62);
    g.lineStyle(2.4, 0xe8a90c, 0.9);
    [22, 32, 42].forEach(function (x) { g.lineBetween(x, 10, x, 62); });
    [20, 32, 44, 56].forEach(function (y) { g.lineBetween(17, y, 47, y); });
    g.fillStyle(0xfff3b0, 0.8);
    g.fillEllipse(25, 24, 8, 20);
  });
  tex("px-pine", 90, 120, function (g) {
    g.fillStyle(0x7a4a21, 1);
    g.fillRoundedRect(41, 96, 9, 20, 3);
    [[45, 4, 24, 52], [45, 30, 34, 84], [45, 56, 42, 108]].forEach(function (t) {
      g.fillStyle(0x1f7a4d, 1);
      g.lineStyle(3, 0x14532d, 1);
      g.fillTriangle(t[0], t[1], t[0] - t[2], t[3], t[0] + t[2], t[3]);
      g.strokeTriangle(t[0], t[1], t[0] - t[2], t[3], t[0] + t[2], t[3]);
      g.fillStyle(0xffffff, 0.92);
      g.fillTriangle(t[0], t[1], t[0] - t[2] * 0.45, t[1] + (t[3] - t[1]) * 0.42,
        t[0] + t[2] * 0.45, t[1] + (t[3] - t[1]) * 0.42);
    });
    g.fillStyle(0xe63946, 1); g.fillCircle(34, 66, 3.6);
    g.fillStyle(0xffd93b, 1); g.fillCircle(56, 80, 3.6);
    g.fillStyle(0x5db2f0, 1); g.fillCircle(42, 94, 3.6);
  });
  tex("px-rock", 96, 80, function (g) {
    g.fillStyle(0x8fa5b5, 1);
    g.lineStyle(3.4, 0x4a5a68, 1);
    var pts = [[10, 70], [18, 32], [42, 12], [72, 18], [88, 44], [84, 70]]
      .map(function (p) { return new Phaser.Geom.Point(p[0], p[1]); });
    g.fillPoints(pts, true);
    g.strokePoints(pts, true);
    g.fillStyle(0xa9bfce, 1);
    g.fillTriangle(18, 32, 42, 12, 50, 44);
    g.fillStyle(0xffffff, 0.95);
    g.fillEllipse(48, 17, 44, 13);
  });
  tex("px-snowman", 90, 120, function (g) {
    g.lineStyle(5, 0x7a4a21, 1);
    g.lineBetween(28, 74, 6, 56);
    g.lineBetween(62, 74, 84, 54);
    g.fillStyle(0xffffff, 1);
    g.lineStyle(3, 0x9fd0f5, 1);
    g.fillCircle(45, 94, 23); g.strokeCircle(45, 94, 23);
    g.fillCircle(45, 60, 17); g.strokeCircle(45, 60, 17);
    g.fillCircle(45, 34, 13); g.strokeCircle(45, 34, 13);
    g.fillStyle(0x2b3a4a, 1);
    g.fillRoundedRect(32, 6, 26, 16, 3);
    g.fillRoundedRect(27, 20, 36, 6, 3);
    g.fillStyle(0xe63946, 1);
    g.fillRect(32, 15, 26, 6);
    g.fillRoundedRect(30, 47, 30, 9, 4);
    g.fillStyle(0x173f5f, 1);
    g.fillCircle(40, 32, 2.2); g.fillCircle(50, 32, 2.2);
    g.fillCircle(45, 84, 3); g.fillCircle(45, 97, 3);
    g.fillStyle(0xf28c28, 1);
    g.fillTriangle(45, 36, 63, 40, 45, 42);
  });
  tex("px-basket", 96, 66, function (g) {
    g.fillStyle(0xffd93b, 1);
    g.lineStyle(3, 0xb97a08, 1);
    g.fillEllipse(48, 16, 22, 26);
    g.strokeEllipse(48, 16, 22, 26);
    g.fillStyle(0xc98d54, 1);
    g.lineStyle(4, 0x6e4a22, 1);
    var pts = [[14, 24], [82, 24], [74, 58], [22, 58]]
      .map(function (p) { return new Phaser.Geom.Point(p[0], p[1]); });
    g.fillPoints(pts, true);
    g.strokePoints(pts, true);
    g.fillStyle(0xa06a35, 1);
    g.fillRoundedRect(8, 16, 80, 14, 7);
    g.strokeRoundedRect(8, 16, 80, 14, 7);
    g.lineStyle(3, 0x96683a, 1);
    g.lineBetween(18, 40, 78, 40);
    g.lineBetween(36, 30, 39, 58);
    g.lineBetween(60, 30, 57, 58);
  });
  tex("px-cloud", 150, 76, function (g) {
    g.fillStyle(0xffffff, 0.96);
    g.fillCircle(45, 50, 26);
    g.fillCircle(78, 38, 34);
    g.fillCircle(110, 52, 24);
    g.fillRoundedRect(22, 44, 106, 28, 14);
  });
  g.destroy();
}
/* Explosión de partículas de un solo uso, con limpieza sola */
function pxBurst(scene, x, y, opts) {
  if (!fxOn() || !scene || !scene.add) return;
  opts = opts || {};
  var life = opts.lifespan || 750;
  var em = scene.add.particles(x, y, opts.texture || "px-spark", {
    speed: { min: opts.minSpeed || 60, max: opts.maxSpeed || 240 },
    angle: { min: 0, max: 360 },
    lifespan: { min: life * 0.55, max: life },
    scale: { start: (opts.scale || 0.75) / PX_SS, end: 0 },
    alpha: { start: 1, end: 0 },
    rotate: { min: 0, max: 360 },
    gravityY: opts.gravityY == null ? 260 : opts.gravityY,
    tint: opts.tint || [0xffd93b, 0xffffff, 0x7fd4f2, 0xff8fab],
    emitting: false
  });
  em.setDepth(opts.depth == null ? 60 : opts.depth);
  em.explode(Math.max(4, Math.round((opts.count || 16) *
    perfParticleScale())), x, y);
  scene.time.delayedCall(life + 120, function () { em.destroy(); });
}
function pxConfetti(scene, big) {
  if (!fxOn() || !scene) return;
  var W = (scene.px && (scene.px.cssW || scene.px.W)) || scene.scale.width;
  var H = (scene.px && (scene.px.cssH || scene.px.H)) || scene.scale.height;
  var em = scene.add.particles(0, 0, "px-confetti", {
    x: { min: 0, max: W },
    y: -14,
    speedY: { min: 130, max: 300 },
    speedX: { min: -70, max: 70 },
    lifespan: 2400,
    scale: { min: 0.7 / PX_SS, max: 1.5 / PX_SS },
    rotate: { min: 0, max: 360 },
    gravityY: 120,
    tint: [0xff5d8f, 0xffd93b, 0x5db2f0, 0x7ed957, 0xb388e6, 0xffb52e],
    quantity: perfMobile() ? 2 : 3,
    frequency: perfMobile() ? 75 : 45,
    emitting: true
  });
  em.setDepth(65);
  scene.time.delayedCall(big ? 1500 : 900, function () { em.stop(); });
  scene.time.delayedCall(4200, function () { em.destroy(); });
  pxBurst(scene, W / 2, H * 0.36, { count: big ? 34 : 22, texture: "px-star",
    maxSpeed: 330, scale: 0.9, lifespan: 950 });
}
function pxFloat(scene, x, y, text, color, size) {
  if (!scene || !scene.add) return;
  x = Math.max(96, Math.min(((scene.px && (scene.px.cssW || scene.px.W)) || scene.scale.width) - 96, x));
  var t = scene.add.text(x, y, text, {
    fontFamily: "Fredoka, Nunito, sans-serif",
    fontSize: (size || 26) + "px",
    fontStyle: "bold",
    color: color || "#ffe98a",
    stroke: "rgba(13,21,38,0.85)",
    strokeThickness: 5
  }).setOrigin(0.5).setDepth(70).setResolution(pxTextRes()).setScale(1 / pxTextRes());
  if (!fxOn()) {
    scene.time.delayedCall(650, function () { t.destroy(); });
    return;
  }
  t.setScale(0.55 / pxTextRes());
  scene.tweens.add({
    targets: t, scale: 1.12 / pxTextRes(), duration: 170, ease: "Back.easeOut",
    onComplete: function () {
      scene.tweens.add({
        targets: t, y: y - 64, alpha: 0, scale: 0.96 / pxTextRes(),
        duration: 760, ease: "Cubic.easeOut",
        onComplete: function () { t.destroy(); }
      });
    }
  });
}
function pxRing(scene, x, y, color, maxR) {
  if (!fxOn() || !scene) return;
  var ring = scene.add.graphics().setDepth(58);
  ring.lineStyle(5, color || 0xffd93b, 0.95);
  ring.strokeCircle(0, 0, 10);
  ring.setPosition(x, y);
  scene.tweens.add({
    targets: ring, scaleX: (maxR || 54) / 10, scaleY: (maxR || 54) / 10,
    alpha: 0, duration: 520, ease: "Cubic.easeOut",
    onComplete: function () { ring.destroy(); }
  });
}
/* Ambiente suave según el juego/tema: nieve, burbujas, notas… */
function pxAmbient(scene, kind) {
  if (!fxOn()) return null;
  var W = (scene.px && (scene.px.cssW || scene.px.W)) || scene.scale.width;
  var cfg = {
    snow: { texture: "px-dot", tint: 0xffffff, speedY: [26, 74],
      speedX: [-26, 26], scale: [0.1, 0.34], alpha: [0.35, 0.9], freq: 190 },
    bubbles: { texture: "px-dot", tint: 0xbdeffd, speedY: [-64, -26],
      speedX: [-14, 14], scale: [0.12, 0.4], alpha: [0.25, 0.7], freq: 260,
      fromBottom: true },
    sparkles: { texture: "px-spark", tint: [0xffd93b, 0xff8fab, 0x7fd4f2],
      speedY: [-34, 20], speedX: [-24, 24], scale: [0.22, 0.55],
      alpha: [0.3, 0.95], freq: 240, anywhere: true },
    petals: { texture: "px-heart", tint: [0xffb7d5, 0xffffff],
      speedY: [22, 58], speedX: [-34, 34], scale: [0.24, 0.5],
      alpha: [0.35, 0.85], freq: 420 },
    fireflies: { texture: "px-dot", tint: 0xffe98a, speedY: [-18, 18],
      speedX: [-26, 26], scale: [0.14, 0.3], alpha: [0.25, 0.95],
      freq: 300, anywhere: true },
    steam: { texture: "px-dot", tint: 0xffffff, speedY: [-52, -24],
      speedX: [-12, 12], scale: [0.3, 0.8], alpha: [0.12, 0.4], freq: 330,
      fromBottom: true }
  }[kind] || null;
  if (!cfg) return null;
  var H = (scene.px && (scene.px.cssH || scene.px.H)) || scene.scale.height;
  var em = scene.add.particles(0, 0, cfg.texture, {
    x: { min: 0, max: W },
    y: cfg.anywhere ? { min: 0, max: H } : cfg.fromBottom ? H + 12 : -12,
    speedY: { min: cfg.speedY[0], max: cfg.speedY[1] },
    speedX: { min: cfg.speedX[0], max: cfg.speedX[1] },
    lifespan: { min: 2600, max: 5200 },
    scale: { min: cfg.scale[0] / PX_SS, max: cfg.scale[1] / PX_SS },
    alpha: { min: cfg.alpha[0], max: cfg.alpha[1] },
    rotate: { min: 0, max: 360 },
    tint: cfg.tint,
    quantity: 1,
    frequency: Math.round(cfg.freq * (perfMobile() ? 1.8 : 1)),
    emitting: true
  });
  em.setDepth(4);
  return em;
}
/* Pollito de verdad (tu aspecto) como textura Phaser */
var pxChickImgs = {};
function pxChickImg(color, accs) {
  var key = color + "|" + JSON.stringify(normalizeAccs(accs));
  if (pxChickImgs[key]) return pxChickImgs[key];
  var img;
  if (color === me.color &&
      JSON.stringify(normalizeAccs(accs)) === JSON.stringify(normalizeAccs(me.accs))) {
    img = myChickSprite();
  } else {
    img = new Image();
    var svg = chickSVG(color, accs, false, 2)
      .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="384" height="435" ');
    try {
      img.src = URL.createObjectURL(new Blob([svg],
        { type: "image/svg+xml;charset=utf-8" }));
    } catch (e) {
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    }
  }
  pxChickImgs[key] = { img: img, key: "px-chick-" +
    Object.keys(pxChickImgs).length + "-" + color };
  return pxChickImgs[key];
}
function pxEnsureChickTexture(scene, color, accs) {
  var rec = pxChickImg(color, accs);
  if (!scene.textures.exists(rec.key) && chickSpriteReady(rec.img)) {
    try { scene.textures.addImage(rec.key, rec.img); } catch (e) {}
  }
  return scene.textures.exists(rec.key) ? rec.key : null;
}
/* Fondo común: cielo en bandas, sol con halo, nubes, colinas */
function pxSky(g, W, H, top, mid, bottom, horizon) {
  g.fillGradientStyle(top, top, mid, mid, 1);
  g.fillRect(0, 0, W, H * horizon);
  g.fillGradientStyle(mid, mid, bottom, bottom, 1);
  g.fillRect(0, H * horizon, W, H * (1 - horizon));
}
function pxSun(g, x, y, r) {
  g.fillStyle(0xfff3b0, 0.35);
  g.fillCircle(x, y, r * 2.1);
  g.fillStyle(0xffe98a, 0.55);
  g.fillCircle(x, y, r * 1.45);
  g.fillStyle(0xffd93b, 1);
  g.lineStyle(3, 0xd98e04, 1);
  g.fillCircle(x, y, r);
  g.strokeCircle(x, y, r);
  g.fillStyle(0x8a5a08, 1);
  g.fillCircle(x - r * 0.32, y - r * 0.1, r * 0.09);
  g.fillCircle(x + r * 0.32, y - r * 0.1, r * 0.09);
  g.lineStyle(3, 0x8a5a08, 1);
  g.beginPath();
  g.arc(x, y + r * 0.12, r * 0.42, 0.25, Math.PI - 0.25);
  g.strokePath();
}
function pxHills(g, W, H, yBase, amp, color, alpha, seed) {
  g.fillStyle(color, alpha == null ? 1 : alpha);
  g.beginPath();
  g.moveTo(0, H);
  for (var x = 0; x <= W; x += 16) {
    var y = yBase + Math.sin(x / W * 5.2 + (seed || 0)) * amp +
      Math.sin(x / W * 11.7 + (seed || 0) * 2) * amp * 0.4;
    g.lineTo(x, y);
  }
  g.lineTo(W, H);
  g.closePath();
  g.fillPath();
}
function pxStars(g, W, H, n, alpha) {
  for (var i = 0; i < n; i++) {
    var x = ((i * 173 + 41) % 997) / 997 * W;
    var y = ((i * 311 + 17) % 613) / 613 * H * 0.62;
    var r = 1 + (i % 3) * 0.8;
    g.fillStyle(0xffffff, (alpha || 0.85) * (0.45 + (i % 5) / 8));
    g.fillCircle(x, y, r);
  }
}
function pxMoon(g, x, y, r, bg) {
  g.fillStyle(0xfff3b0, 0.3);
  g.fillCircle(x, y, r * 1.8);
  g.fillStyle(0xfff8d6, 1);
  g.fillCircle(x, y, r);
  g.fillStyle(bg || 0x2b3a67, 1);
  g.fillCircle(x + r * 0.45, y - r * 0.28, r * 0.82);
}
function pxPineRow(g, W, yBase, h, color, alpha, step, seed) {
  g.fillStyle(color, alpha);
  for (var x = -20 + ((seed || 0) % 37); x < W + 30; x += step) {
    var th = h * (0.78 + ((x * 7) % 40) / 110);
    g.fillTriangle(x, yBase - th, x - th * 0.3, yBase, x + th * 0.3, yBase);
    g.fillTriangle(x, yBase - th * 0.72, x - th * 0.38, yBase, x + th * 0.38, yBase);
  }
}


/* ---------- Minijuegos con Phaser ---------- */
var MG_PHASER = {
  fish:    { sel: "#fishScene",    full: true,  ambient: "bubbles" },
  race:    { sel: "#raceTrack",    full: true,  ambient: "snow" },
  catch:   { sel: "#catchScene",   full: true,  ambient: "petals" },
  memory:  { sel: "#memoryGrid",   full: false, ambient: "sparkles" },
  dance:   { sel: "#danceScene",   full: false, ambient: "sparkles" },
  sled:    { sel: "#sledScene",    full: true,  ambient: "snow" },
  hide:    { sel: "#hideBoard",    full: false, ambient: "snow" },
  car:     { sel: "#carScene",     full: false, ambient: "snow" },
  sky:     { sel: "#skyScene",     full: false, ambient: "sparkles" },
  muffin:  { sel: "#muffinView",   full: false, ambient: "steam" },
  petrace: { sel: "#petRaceTrack", full: false, ambient: "petals" }
};
var mgPhaser = { game: null, kind: null, scene: null, layer: null, box: null,
  measure: null, ro: null };
function destroyMgPhaser() {
  if (mgPhaser.ro) { try { mgPhaser.ro.disconnect(); } catch (e) {} }
  if (mgPhaser.game) {
    try { mgPhaser.game.destroy(true); } catch (e) {}
  }
  if (mgPhaser.layer) mgPhaser.layer.remove();
  if (mgPhaser.box) mgPhaser.box.classList.remove("phaser-on");
  mgPhaser = { game: null, kind: null, scene: null, layer: null, box: null,
    measure: null, ro: null };
}
function mountMgPhaser(kind) {
  destroyMgPhaser();
  var def = MG_PHASER[kind];
  if (!def) return;
  var box = $(def.sel);
  if (!box) return;
  ensurePhaser(function (ok) {
    if (mgOpen !== kind) return;
    if (!ok) { phaserChip(box); return; }
    destroyMgPhaser();
    var layer = document.createElement("div");
    layer.className = "phaser-layer" + (def.full ? "" : " fx");
    layer.setAttribute("aria-hidden", "true");
    box.appendChild(layer);
    if (def.full) box.classList.add("phaser-on");
    mgPhaser.kind = kind;
    mgPhaser.layer = layer;
    mgPhaser.box = box;
    try {
      var built = pxGameConfig(layer, !def.full, "#8fd8f2");
      mgPhaser.measure = built.measure;
      mgPhaser.game = new Phaser.Game(built.config);
      pxWatchSize(mgPhaser, layer, function (scene, m) {
        pxApplyCamera(scene, m);
        mgLayout(scene);
      });
      mgPhaser.game.scene.add("mg", {
        init: mgInit, create: mgCreate, update: mgUpdate
      }, true, { kind: kind });
    } catch (e) {
      destroyMgPhaser();
      phaserChip(box);
    }
  });
}
function mgInit(data) { this.pxKind = data.kind; }
function pxPool(scene, name) {
  if (!scene.px.pools[name]) scene.px.pools[name] = [];
  return scene.px.pools[name];
}
function pxPoolGet(scene, name, i, make) {
  var pool = pxPool(scene, name);
  if (!pool[i]) pool[i] = make();
  pool[i].setVisible(true);
  return pool[i];
}
function pxPoolHide(scene, name, from) {
  var pool = pxPool(scene, name);
  for (var i = from; i < pool.length; i++)
    if (pool[i]) pool[i].setVisible(false);
}
function pxEvery(scene, key, ms, time) {
  if (!scene.px.last) scene.px.last = {};
  if (time - (scene.px.last[key] || 0) >= ms) {
    scene.px.last[key] = time;
    return true;
  }
  return false;
}
function pxElCenter(scene, el) {
  if (!el || !mgPhaser.box) return null;
  var r = el.getBoundingClientRect();
  var b = mgPhaser.box.getBoundingClientRect();
  if (!r.width || !b.width) return null;
  return { x: r.left - b.left + r.width / 2,
           y: r.top - b.top + r.height / 2 };
}
function mgCreate() {
  var s = this;
  s.px = { kind: s.pxKind, pools: {}, snap: {}, last: {}, sig: "" };
  mgPhaser.scene = s;
  pxApplyCamera(s, mgPhaser.measure || pxMeasure(mgPhaser.layer));
  phaserTextures(s);
  s.px.bg = s.add.graphics().setDepth(0);
  s.px.dyn = s.add.graphics().setDepth(28);
  s.px.flash = s.add.rectangle(0, 0, 10, 10, 0xe63946, 0)
    .setOrigin(0).setDepth(55);
  var kind = s.px.kind;
  if (kind === "fish" || kind === "catch") {
    s.px.clouds = [0, 1, 2].map(function (i) {
      return s.add.image(0, 0, "px-cloud").setDepth(2).setAlpha(0.95)
        .setData("speed", 6 + i * 4).setData("lane", i);
    });
  }
  if (kind === "fish") {
    s.px.chick = s.add.container(0, 0).setDepth(20);
    s.px.biteText = s.add.text(0, 0, "¡PICA!", {
      fontFamily: "Fredoka, sans-serif", fontSize: "34px", fontStyle: "bold",
      color: "#ffffff", stroke: "#2c7a1e", strokeThickness: 7
    }).setOrigin(0.5).setDepth(36).setVisible(false).setResolution(pxTextRes()).setScale(1 / pxTextRes());
  }
  if (kind === "catch") {
    s.px.chick = s.add.container(0, 0).setDepth(20);
  }
  if (kind === "sled") {
    s.px.chick = s.add.container(0, 0).setDepth(20);
  }
  if (kind === "race") {
    s.px.countText = s.add.text(0, 0, "", {
      fontFamily: "Fredoka, sans-serif", fontSize: "92px", fontStyle: "bold",
      color: "#ffffff", stroke: "#0f4d8a", strokeThickness: 12
    }).setOrigin(0.5).setDepth(40).setResolution(pxTextRes()).setScale(1 / pxTextRes());
  }
  pxSyncSize(mgPhaser, mgPhaser.layer, function (scene, m) {
    pxApplyCamera(scene, m);
  });
  mgLayout(s);
  /* Foto inicial del estado para no celebrar lo ya pasado */
  mgSnapshot(s, true);
}
function mgLayout(s) {
  var W = s.px.cssW || s.scale.width, H = s.px.cssH || s.scale.height;
  if (!W || !H || !s.px.bg) return;
  s.px.W = W;
  s.px.H = H;
  var g = s.px.bg;
  g.clear();
  var kind = s.px.kind;
  if (kind === "fish") {
    pxSky(g, W, H, 0x5db2f0, 0xa8e2fa, 0xdff3ff, 0.52);
    pxSun(g, W * 0.88, H * 0.16, Math.min(30, H * 0.085));
    pxHills(g, W, H, H * 0.52, H * 0.035, 0xffffff, 1, 1.3);
    /* Agua con profundidad, en bandas */
    g.fillStyle(0x63c7ee, 1);
    g.fillRect(0, H * 0.58, W, H * 0.14);
    g.fillStyle(0x2f9fd8, 1);
    g.fillRect(0, H * 0.72, W, H * 0.14);
    g.fillStyle(0x1b6ac9, 1);
    g.fillRect(0, H * 0.86, W, H * 0.14);
    g.fillStyle(0xffffff, 0.75);
    g.fillEllipse(W * 0.58, H * 0.585, W * 0.5, 10);
    /* Muelle de madera */
    var dockY = H * 0.66;
    g.fillStyle(0xb07a42, 1);
    g.lineStyle(3, 0x6e4a22, 1);
    g.fillRoundedRect(-6, dockY, W * 0.34, 17, 8);
    g.strokeRoundedRect(-6, dockY, W * 0.34, 17, 8);
    g.lineStyle(3, 0x8a5a2b, 1);
    for (var px = 18; px < W * 0.33; px += 30)
      g.lineBetween(px, dockY + 2, px, dockY + 15);
    g.fillStyle(0x7a4d1e, 1);
    g.fillRoundedRect(W * 0.05, dockY + 14, 14, H * 0.2, 5);
    g.fillRoundedRect(W * 0.27, dockY + 14, 14, H * 0.2, 5);
    /* Juncos */
    g.lineStyle(5, 0x2e9e63, 1);
    for (var r = 0; r < 6; r++) {
      var rx = W * 0.93 + (r - 2.5) * 11;
      g.lineBetween(rx, H * 0.98, rx + Math.sin(r * 2.1) * 9, H * (0.68 + (r % 3) * 0.05));
    }
    g.fillStyle(0x8a5a2b, 1);
    g.fillEllipse(W * 0.93, H * 0.7, 13, 34);
    g.fillEllipse(W * 0.965, H * 0.76, 12, 30);
  } else if (kind === "race") {
    pxSky(g, W, H, 0x5db2f0, 0xbdeffd, 0xeaf7ff, 0.2);
    pxSun(g, W * 0.07, H * 0.1, Math.min(24, H * 0.07));
    pxHills(g, W, H, H * 0.2, H * 0.03, 0xffffff, 1, 2.2);
    pxPineRow(g, W, H * 0.21, H * 0.13, 0x1f6e4a, 0.55, 54, 13);
    /* Pista de hielo */
    g.fillGradientStyle(0xffffff, 0xffffff, 0xc9e7fb, 0xa9d2f0, 1);
    g.fillRect(0, H * 0.2, W, H * 0.8);
    /* Banderines */
    var cols = [0xff5d8f, 0xffd93b, 0x5db2f0, 0x7ed957, 0xb388e6];
    g.lineStyle(3, 0x173f5f, 0.65);
    g.lineBetween(0, H * 0.045, W, H * 0.045);
    for (var b = 0; b < Math.ceil(W / 46); b++) {
      var bx = b * 46 + 8;
      g.fillStyle(cols[b % cols.length], 1);
      g.fillTriangle(bx, H * 0.045, bx + 30, H * 0.045, bx + 15, H * 0.045 + 26);
    }
    /* Meta a cuadros */
    var fx = W * 0.905, sq = Math.max(11, H * 0.045);
    for (var row = 0; row < Math.ceil(H * 0.8 / sq); row++)
      for (var col = 0; col < 2; col++) {
        g.fillStyle((row + col) % 2 ? 0x274b63 : 0xffffff, 1);
        g.fillRect(fx + col * sq, H * 0.2 + row * sq, sq, sq);
      }
    g.lineStyle(3, 0x173f5f, 0.8);
    g.lineBetween(fx, H * 0.2, fx, H);
    g.lineBetween(fx + sq * 2, H * 0.2, fx + sq * 2, H);
  } else if (kind === "catch") {
    pxSky(g, W, H, 0x5db2f0, 0xa8e2fa, 0xdff3ff, 0.55);
    pxSun(g, W * 0.1, H * 0.15, Math.min(30, H * 0.085));
    pxHills(g, W, H, H * 0.6, H * 0.05, 0xa5d98a, 1, 0.6);
    pxHills(g, W, H, H * 0.72, H * 0.045, 0x7ed957, 1, 2.8);
    g.fillGradientStyle(0x7ed957, 0x7ed957, 0x4caf2e, 0x2c7a1e, 1);
    g.fillRect(0, H * 0.8, W, H * 0.2);
    /* Valla y flores */
    g.fillStyle(0xffffff, 0.92);
    for (var fx2 = 8; fx2 < W; fx2 += 52)
      g.fillRoundedRect(fx2, H * 0.76, 9, H * 0.09, 4);
    g.fillRoundedRect(0, H * 0.785, W, 7, 3);
    var fcols = [0xff8fab, 0xffd93b, 0xffffff, 0xb388e6];
    for (var f = 0; f < 26; f++) {
      var fxx = ((f * 197 + 31) % 991) / 991 * W;
      var fyy = H * (0.85 + ((f * 89) % 100) / 100 * 0.12);
      g.fillStyle(fcols[f % 4], 0.95);
      g.fillCircle(fxx, fyy, 3.4);
      g.fillStyle(0xffb52e, 1);
      g.fillCircle(fxx, fyy, 1.5);
    }
    /* Maizal al fondo */
    g.lineStyle(4, 0x2e9e63, 0.75);
    for (var c = 0; c < 9; c++) {
      var cx = W * (0.04 + c * 0.115);
      g.lineBetween(cx, H * 0.78, cx + Math.sin(c * 1.7) * 7, H * 0.6);
      g.fillStyle(0xffd93b, 0.9);
      g.fillEllipse(cx + 7, H * 0.68, 11, 24);
    }
  } else if (kind === "sled") {
    pxSky(g, W, H, 0x8fd8f2, 0xdff3ff, 0xffffff, 0.3);
    /* Cumbres */
    g.fillStyle(0x9fc6e8, 1);
    g.fillTriangle(W * 0.08, H * 0.3, W * 0.3, H * 0.02, W * 0.52, H * 0.3);
    g.fillTriangle(W * 0.45, H * 0.3, W * 0.72, H * 0.05, W * 0.98, H * 0.3);
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(W * 0.245, H * 0.115, W * 0.3, H * 0.02, W * 0.355, H * 0.115);
    g.fillTriangle(W * 0.675, H * 0.13, W * 0.72, H * 0.05, W * 0.765, H * 0.13);
    pxSun(g, W * 0.9, H * 0.12, Math.min(24, H * 0.065));
    /* Ladera */
    g.fillGradientStyle(0xffffff, 0xffffff, 0xc9e7fb, 0xa9d2f0, 1);
    g.fillRect(0, H * 0.3, W, H * 0.7);
    pxPineRow(g, W, H * 0.34, H * 0.16, 0x1f6e4a, 0.5, 62, 7);
    /* Bordes de pista */
    g.fillStyle(0xe63946, 0.85);
    for (var p = 0; p < 7; p++) {
      var py = H * (0.36 + p * 0.1);
      g.fillCircle(W * 0.045, py, 5);
      g.fillCircle(W * 0.955, py, 5);
    }
  }
  s.px.flash.setSize(W, H);
  if (s.px.ambient) { s.px.ambient.destroy(); s.px.ambient = null; }
  var def = MG_PHASER[kind];
  if (def && def.ambient) s.px.ambient = pxAmbient(s, def.ambient);
  if (s.px.countText) s.px.countText.setPosition(W / 2, H * 0.52);
  if (s.px.biteText) s.px.biteText.setPosition(W * 0.58, H * 0.4);
}
/* Pollito del jugador dentro de un contenedor (con respaldo emoji) */
function pxChickIn(s, container, heightPx) {
  var key = pxEnsureChickTexture(s, me.color, me.accs);
  var sig = (key || "emoji") + ":" + Math.round(heightPx);
  if (container.getData("sig") === sig) return;
  container.removeAll(true);
  container.setData("lens", null);
  container.setData("img", null);
  var shadow = s.add.image(0, heightPx * 0.46, "px-dot")
    .setTint(0x173f5f).setAlpha(0.28)
    .setDisplaySize(heightPx * 0.95, heightPx * 0.24);
  container.add(shadow);
  if (key) {
    var img = s.add.image(0, 0, key);
    img.setDisplaySize(heightPx * 0.88, heightPx);
    container.add(img);
    container.setData("img", img);
  } else {
    var t = s.add.text(0, 0, "🐣", { fontSize: heightPx * 0.8 + "px" })
      .setOrigin(0.5).setResolution(pxTextRes()).setScale(1 / pxTextRes());
    container.add(t);
    container.setData("img", t);
  }
  container.setData("sig", sig);
}
function mgSnapshot(s, init) {
  var snap = s.px.snap;
  var vals = {
    fishState: fish.state, fishStreak: fish.streak,
    raceState: race.state,
    meProgress: race.racers[0] ? race.racers[0].progress : 0,
    catchScore: catchGame.score, catchState: catchGame.state,
    memoryMatched: memory.matched, memoryState: memory.state,
    danceScore: dance.score, danceCombo: dance.combo,
    danceState: dance.state, danceBeat: dance.lastBeatShown,
    sledHearts: sled.hearts, sledCorns: sled.corns, sledState: sled.state,
    hideChecked: hide.checked.length,
    hideFound: hide.players.filter(function (p) { return p.found; }).length,
    hideState: hide.state,
    carCoins: carGame.coins, carCrash: carGame.crashCd > 0,
    carState: carGame.state, carAir: carGame.air,
    skyMilestone: skyGame.milestone, skyState: skyGame.state,
    skyVy: skyGame.vy,
    muffinServed: muffinGame.served, muffinStreak: muffinGame.streak,
    muffinLeft: muffinGame.left, muffinState: muffinGame.state,
    petScore: petRace.score, petState: petRace.state
  };
  if (init) { s.px.snap = vals; return vals; }
  var prev = snap;
  s.px.snap = vals;
  return prev;
}
function mgUpdate(time, deltaMs) {
  var s = this;
  if (!s.px || !s.px.W) return;
  if (mgPhaser.layer && !mgPhaser.layer.isConnected && mgPhaser.box)
    mgPhaser.box.appendChild(mgPhaser.layer);
  var dt = Math.min(0.05, deltaMs / 1000);
  var prev = mgSnapshot(s, false);
  var cur = s.px.snap;
  var kind = s.px.kind;
  var W = s.px.W, H = s.px.H;
  s.px.dyn.clear();
  if (s.px.clouds) {
    s.px.clouds.forEach(function (cloud, i) {
      var speed = cloud.getData("speed");
      var x = ((time / 1000 * speed + i * W * 0.37) % (W + 220)) - 110;
      cloud.setPosition(x, H * (0.1 + i * 0.09));
      var sc = (W * 0.2) / 150 * (1 - i * 0.16);
      cloud.setScale(Math.max(0.45, sc) / PX_SS);
    });
  }
  if (kind === "fish") mgFish(s, time, prev, cur);
  else if (kind === "race") mgRace(s, time, prev, cur);
  else if (kind === "catch") mgCatch(s, time, prev, cur);
  else if (kind === "sled") mgSled(s, time, prev, cur);
  else if (kind === "dance") mgDance(s, time, prev, cur);
  else if (kind === "memory") {
    if (cur.memoryMatched > prev.memoryMatched) {
      var done = document.querySelectorAll("#memoryGrid .mem-card.done");
      for (var i = Math.max(0, done.length - 2); i < done.length; i++) {
        var c = pxElCenter(s, done[i]);
        if (c) {
          pxBurst(s, c.x, c.y, { count: 18, texture: "px-star", scale: 0.8 });
          pxRing(s, c.x, c.y, 0x7ed957, 52);
        }
      }
      pxFloat(s, W / 2, H * 0.16, "⭐ ¡Pareja!", "#a5d98a", 27);
    }
    if (cur.memoryState === "finished" && prev.memoryState !== "finished")
      pxConfetti(s, true);
  } else if (kind === "hide") {
    if (cur.hideChecked > prev.hideChecked) {
      var checked = document.querySelectorAll("#hideBoard .hide-spot.checked");
      var cc = pxElCenter(s, checked[checked.length - 1]);
      if (cc) pxBurst(s, cc.x, cc.y, { count: 10, texture: "px-dot",
        tint: [0xffffff, 0xc9d9f2], gravityY: 90, scale: 0.55 });
    }
    if (cur.hideFound > prev.hideFound) {
      var found = document.querySelectorAll("#hideBoard .hide-spot.found");
      var fc = pxElCenter(s, found[found.length - 1]);
      if (fc) {
        pxBurst(s, fc.x, fc.y, { count: 26, texture: "px-star", scale: 0.9 });
        pxRing(s, fc.x, fc.y, 0xffd93b, 66);
        pxFloat(s, fc.x, fc.y - 44, "🎉 ¡Encontrado!", "#ffe98a", 26);
      }
    }
    if (cur.hideState === "finished" && prev.hideState !== "finished")
      pxConfetti(s, false);
  } else if (kind === "car") {
    var carX = W * 0.34, carY = H * 0.66;
    if (carGame.state === "running" && Math.abs(carGame.vx) > 2.5 &&
        pxEvery(s, "dust", 110, time))
      pxBurst(s, carX - 34, carY + 16, { count: 4, texture: "px-dot",
        tint: [0xffffff, 0xc9e7fb], gravityY: -30, scale: 0.5,
        minSpeed: 20, maxSpeed: 80, lifespan: 520 });
    if (cur.carCoins > prev.carCoins) {
      pxBurst(s, carX, carY - 34, { count: 16, texture: "px-star", scale: 0.75 });
      pxFloat(s, carX, carY - 74, "🪙 +" + (cur.carCoins - prev.carCoins),
        "#ffe98a", 25);
    }
    if (cur.carCrash && !prev.carCrash) {
      if (fxOn()) s.cameras.main.shake(180, 0.006);
      pxBurst(s, carX + 30, carY, { count: 14, texture: "px-dot",
        tint: [0xffffff, 0xffb52e], scale: 0.6 });
      pxFloat(s, carX, carY - 70, "💥 ¡Choque!", "#ffb3c1", 25);
    }
    if (cur.carAir && !prev.carAir)
      pxRing(s, carX, carY + 22, 0x7fd4f2, 58);
    if (cur.carState === "finished" && prev.carState !== "finished")
      pxConfetti(s, carGame.x > 150);
  } else if (kind === "sky") {
    var skyX = skyGame.x / 10 * W;
    var skyY = H - (skyGame.y - skyGame.camY) * (H / 16.5);
    if (skyGame.state === "running" && pxEvery(s, "trail", 90, time))
      pxBurst(s, skyX, skyY + 18, { count: 3, texture: "px-spark",
        tint: [0x7fd4f2, 0xffffff, 0xffd93b], gravityY: 60, scale: 0.5,
        minSpeed: 8, maxSpeed: 46, lifespan: 560 });
    if (prev.skyVy < -2 && cur.skyVy > 6 && skyGame.state === "running")
      pxRing(s, skyX, skyY + 24, 0xffd93b, 54);
    if (cur.skyMilestone > prev.skyMilestone)
      pxFloat(s, W / 2, H * 0.22,
        "🚀 " + Math.floor(skyGame.maxY) + " m", "#bdeffd", 29);
    if (cur.skyState === "finished" && prev.skyState !== "finished") {
      if (typeof SKY_GOAL !== "undefined" && skyGame.maxY >= SKY_GOAL)
        pxConfetti(s, true);
      else pxBurst(s, skyX, Math.min(H - 30, skyY), { count: 16,
        texture: "px-dot", tint: [0xffffff, 0xc9d9f2], scale: 0.6 });
    }
  } else if (kind === "muffin") {
    if (cur.muffinServed > prev.muffinServed) {
      pxBurst(s, W / 2, H * 0.3, { count: 18, texture: "px-heart", scale: 0.8,
        gravityY: -60 });
      pxFloat(s, W / 2, H * 0.2, "🧁 ¡Servido!", "#ffb3c1", 27);
      if (cur.muffinStreak > 0 && cur.muffinStreak % 3 === 0)
        pxFloat(s, W / 2, H * 0.42, "🔥 Racha x" + cur.muffinStreak,
          "#ffb52e", 29);
    }
    if (cur.muffinLeft > prev.muffinLeft)
      pxFloat(s, W / 2, H * 0.3, "💨 Se cansó de esperar…", "#c9d9f2", 22);
    if (cur.muffinState === "finished" && prev.muffinState !== "finished")
      pxConfetti(s, muffinGame.served >= 8);
  } else if (kind === "petrace") {
    var pet = petRace.pet || { x: 12, y: 66 };
    var petX = pet.x / 100 * W, petY = pet.y / 100 * H;
    if (petRace.state === "flying" && pxEvery(s, "pettrail", 70, time))
      pxBurst(s, petX, petY, { count: 3, texture: "px-star",
        gravityY: 40, scale: 0.55, minSpeed: 6, maxSpeed: 42, lifespan: 620 });
    if (cur.petScore > prev.petScore) {
      pxBurst(s, petX, petY, { count: 22, texture: "px-star", scale: 0.9 });
      pxRing(s, petX, petY, 0xffd93b, 62);
      pxFloat(s, petX, petY - 42, "+" + (cur.petScore - prev.petScore),
        "#ffe98a", 28);
    }
    if (cur.petState === "finished" && prev.petState !== "finished")
      pxConfetti(s, petRace.score >= 40);
  }
}
function mgFish(s, time, prev, cur) {
  var W = s.px.W, H = s.px.H, g = s.px.dyn;
  var waterY = H * 0.6;
  var chickH = Math.min(118, H * 0.34);
  pxChickIn(s, s.px.chick, chickH);
  var chickX = W * 0.17;
  var chickY = H * 0.66 - chickH * 0.42 + Math.sin(time / 620) * 2.5;
  s.px.chick.setPosition(chickX, chickY);
  /* Peces sombra nadando bajo el agua */
  for (var i = 0; i < 3; i++) {
    var sh = pxPoolGet(s, "shadows", i, function () {
      return s.add.image(0, 0, "px-dot").setDepth(6)
        .setTint(0x0f4d8a).setAlpha(0.32);
    });
    var sx = W * (0.42 + 0.2 * Math.sin(time / (1500 + i * 420) + i * 2.2));
    var sy = H * (0.74 + i * 0.09) + Math.sin(time / 700 + i) * 5;
    sh.setPosition(sx, sy);
    sh.setDisplaySize(86 - i * 14, 22 - i * 3);
    sh.setFlipX(Math.cos(time / (1500 + i * 420) + i * 2.2) < 0);
  }
  /* Brillos del agua */
  g.lineStyle(3, 0xffffff, 0.5);
  for (var wv = 0; wv < 7; wv++) {
    var wx = ((wv * 149 + time / 24) % (W + 90)) - 45;
    var wy = H * (0.66 + (wv % 4) * 0.085);
    g.lineBetween(wx, wy, wx + 34, wy);
  }
  var bobX = W * 0.58;
  var bobY = waterY + 12 + Math.sin(time / 480) * 4;
  var inWater = fish.state === "waiting" || fish.state === "bite";
  if (fish.state === "bite") bobY += 11 + Math.sin(time / 55) * 4;
  /* Caña y sedal */
  var handX = chickX + chickH * 0.3, handY = chickY + chickH * 0.08;
  var tipX = W * 0.44, tipY = H * 0.3 + Math.sin(time / 620) * 3;
  if (fish.state === "bite") tipY += 9;
  g.lineStyle(6, 0x7a4d1e, 1);
  g.lineBetween(handX, handY, tipX, tipY);
  g.lineStyle(2.5, 0xffffff, 0.95);
  if (inWater) {
    g.beginPath();
    g.moveTo(tipX, tipY);
    g.lineTo(bobX, bobY - 8);
    g.strokePath();
    /* Ondas */
    for (var rp = 0; rp < 2; rp++) {
      var phase = ((time / 1100) + rp * 0.5) % 1;
      g.lineStyle(3, 0xffffff, 0.75 * (1 - phase));
      g.strokeEllipse(bobX, waterY + 14, 22 + phase * 86, 8 + phase * 24);
    }
    /* Flotador */
    g.fillStyle(0xe63946, 1);
    g.lineStyle(3, 0x173f5f, 1);
    g.fillCircle(bobX, bobY, 11);
    g.strokeCircle(bobX, bobY, 11);
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(bobX, bobY + 5, 19, 10);
  }
  s.px.biteText.setVisible(fish.state === "bite");
  if (fish.state === "bite" && fxOn())
    s.px.biteText.setScale((1 + Math.sin(time / 90) * 0.12) / pxTextRes());
  if (cur.fishState === "waiting" && prev.fishState !== "waiting")
    pxBurst(s, bobX, waterY + 8, { count: 12, texture: "px-dot",
      tint: [0xffffff, 0xbdeffd], gravityY: 340, scale: 0.55,
      minSpeed: 50, maxSpeed: 170 });
  if (cur.fishState === "bite" && prev.fishState !== "bite") {
    pxBurst(s, bobX, waterY + 6, { count: 18, texture: "px-dot",
      tint: [0xffffff, 0x7fd4f2], gravityY: 380, scale: 0.65,
      minSpeed: 70, maxSpeed: 230 });
    pxRing(s, bobX, waterY + 14, 0x7ed957, 62);
  }
  if (cur.fishState === "result" && prev.fishState === "bite") {
    var status = $("#fishStatus").textContent || "";
    if (status.indexOf("+") >= 0 || status.indexOf("pescado") >= 0) {
      /* El pez que salta es el dibujo SVG de su especie (DOM,
         sobre el lienzo), no un emoji genérico */
      pxBurst(s, bobX, waterY + 6, { count: 24, texture: "px-dot",
        tint: [0xffffff, 0xbdeffd, 0x7fd4f2], gravityY: 420, scale: 0.7,
        minSpeed: 80, maxSpeed: 280 });
      if (fish.streak >= 3)
        pxFloat(s, W / 2, H * 0.2, "🔥 Racha x" + fish.streak, "#ffb52e", 30);
    } else {
      pxBurst(s, bobX, waterY + 6, { count: 10, texture: "px-dot",
        tint: [0xffffff, 0xc9d9f2], gravityY: 200, scale: 0.55 });
    }
  }
}
function mgRace(s, time, prev, cur) {
  var W = s.px.W, H = s.px.H, g = s.px.dyn;
  var lanesTop = H * 0.22, laneH = H * 0.78 / 4;
  /* Separadores que corren con la carrera */
  var off = race.state === "running" ? (time / 6) % 56 : 0;
  for (var l = 1; l < 4; l++) {
    var ly = lanesTop + laneH * l;
    g.lineStyle(4, 0x9fd0f5, 0.9);
    for (var x = -off; x < W; x += 56)
      g.lineBetween(x, ly, x + 32, ly);
  }
  g.lineStyle(4, 0x173f5f, 0.55);
  g.lineBetween(W * 0.075, lanesTop, W * 0.075, H);
  /* Corredores */
  var sig = race.racers.map(function (r) {
    return r.name + r.color;
  }).join("|");
  if (sig !== s.px.sig) {
    s.px.sig = sig;
    pxPool(s, "runners").forEach(function (c) { if (c) c.destroy(); });
    s.px.pools.runners = [];
  }
  race.racers.forEach(function (r, i) {
    var c = pxPoolGet(s, "runners", i, function () {
      var cont = s.add.container(0, 0).setDepth(20);
      var shadow = s.add.image(0, 34, "px-dot").setTint(0x173f5f)
        .setAlpha(0.25).setDisplaySize(66, 16);
      cont.add(shadow);
      cont.setData("shadow", shadow);
      return cont;
    });
    var key = pxEnsureChickTexture(s, r.color, r.accs);
    var wantSig = (key || "emoji") + (r.me ? ":me" : "");
    if (c.getData("sig") !== wantSig) {
      var old = c.getData("img");
      if (old) old.destroy();
      var img;
      if (key) {
        img = s.add.image(0, 0, key);
        img.setDisplaySize(58, 66);
      } else {
        img = s.add.text(0, 0, "🐣", { fontSize: "48px" }).setOrigin(0.5).setResolution(pxTextRes()).setScale(1 / pxTextRes());
      }
      c.add(img);
      var name = c.getData("name");
      if (!name) {
        name = s.add.text(0, -46, "", {
          fontFamily: "Fredoka, sans-serif", fontSize: "13px",
          fontStyle: "bold", color: "#ffffff",
          backgroundColor: r.me ? "rgba(27,106,201,0.92)" : "rgba(23,63,95,0.78)",
          padding: { x: 8, y: 2 }
        }).setOrigin(0.5).setResolution(pxTextRes()).setScale(1 / pxTextRes());
        c.add(name);
        c.setData("name", name);
      }
      name.setText(r.me ? r.name + " (tú)" : r.name);
      c.setData("img", img);
      c.setData("sig", wantSig);
    }
    var x = W * 0.075 + clamp(r.progress, 0, 100) / 100 * W * 0.83;
    var running = race.state === "running" && !r.finishAt;
    var bob = fxOn() ? Math.abs(Math.sin(time / (running ? 95 : 420) + i * 1.7)) *
      (running ? 7 : 2.5) : 0;
    var y = lanesTop + laneH * (i + 0.56) - bob;
    c.setPosition(x, y);
    c.setScale(clamp(laneH / 86, 0.62, 1.12));
    c.setRotation(running && fxOn() ? Math.sin(time / 95 + i) * 0.07 : 0);
    if (running && fxOn() && pxEvery(s, "spray" + i, 130, time))
      pxBurst(s, x - 24, y + 32, { count: 3, texture: "px-dot",
        tint: [0xffffff, 0xc9e7fb], gravityY: 160, scale: 0.42,
        minSpeed: 24, maxSpeed: 90, lifespan: 460 });
  });
  pxPoolHide(s, "runners", race.racers.length);
  /* Cuenta atrás grande con muelle */
  var cd = $("#countdown");
  var label = cd && cd.className.indexOf("show") >= 0 ? cd.textContent : "";
  if (label !== s.px.snap.cdLabel) {
    s.px.snap.cdLabel = label;
    s.px.countText.setText(label);
    if (label && fxOn()) {
      s.px.countText.setScale(0.4 / pxTextRes()).setAlpha(1);
      s.tweens.add({ targets: s.px.countText, scale: 1.08 / pxTextRes(),
        duration: 240, ease: "Back.easeOut" });
    }
  }
  s.px.countText.setVisible(!!label);
  if (cur.meProgress - prev.meProgress >= 2.4 && race.state === "running") {
    var me = race.racers[0];
    var mx = W * 0.075 + clamp(me.progress, 0, 100) / 100 * W * 0.83;
    pxBurst(s, mx - 20, lanesTop + laneH * 0.9, { count: 5,
      texture: "px-dot", tint: [0xffffff, 0x7fd4f2], gravityY: 200,
      scale: 0.45, minSpeed: 30, maxSpeed: 110, lifespan: 420 });
  }
  if (cur.raceState === "finished" && prev.raceState !== "finished")
    pxConfetti(s, true);
}
function mgCatch(s, time, prev, cur) {
  var W = s.px.W, H = s.px.H;
  var chickH = Math.min(112, H * 0.32);
  pxChickIn(s, s.px.chick, chickH);
  if (!s.px.basket) {
    s.px.basket = s.add.image(0, 0, "px-basket").setDepth(24);
  }
  var chickX = catchGame.chickX * W;
  var groundY = H - 14;
  var bob = catchGame.moving && fxOn()
    ? Math.abs(Math.sin(time / 85)) * 6 : Math.sin(time / 560) * 2;
  s.px.chick.setPosition(chickX, groundY - chickH * 0.46 - bob);
  s.px.chick.setRotation(clamp((catchGame.vel || 0) * 0.09, -0.14, 0.14));
  var img = s.px.chick.getData("img");
  if (img && img.setFlipX) img.setFlipX(catchGame.facing < 0);
  s.px.basket.setPosition(chickX, groundY - chickH * 0.24 - bob);
  s.px.basket.setDisplaySize(chickH * 0.78, chickH * 0.54);
  s.px.basket.setRotation(clamp((catchGame.vel || 0) * 0.13, -0.2, 0.2));
  /* Maíces que caen, con sombra en el suelo */
  var rainbowCols = [0xff5d8f, 0xffb52e, 0x7ed957, 0x5db2f0, 0xb388e6];
  catchGame.corns.forEach(function (corn, i) {
    var sh = pxPoolGet(s, "cornShadows", i, function () {
      return s.add.image(0, 0, "px-dot").setDepth(8)
        .setTint(0x1f6e4a).setAlpha(0.3);
    });
    var near = clamp((corn.y + 29) / H, 0, 1);
    sh.setPosition(corn.x * W, groundY + 4);
    sh.setDisplaySize(24 + near * 44, 7 + near * 9);
    sh.setAlpha(0.14 + near * 0.24);
    var im = pxPoolGet(s, "corns", i, function () {
      return s.add.image(0, 0, "px-corn").setDepth(18);
    });
    im.setPosition(corn.x * W, corn.y + 29);
    im.setRotation(corn.rot * Math.PI / 180);
    var base = corn.rainbow ? 62 : corn.golden ? 56 : 48;
    im.setDisplaySize(base * 0.76, base);
    if (corn.rainbow)
      im.setTint(rainbowCols[Math.floor(time / 130) % rainbowCols.length]);
    else if (corn.golden) im.setTint(0xffe98a);
    else im.clearTint();
    if ((corn.golden || corn.rainbow) && fxOn() &&
        pxEvery(s, "cornGlow" + i, 150, time))
      pxBurst(s, corn.x * W, corn.y + 29, { count: 2, texture: "px-spark",
        tint: corn.rainbow ? rainbowCols : [0xffd93b, 0xffffff],
        gravityY: 30, scale: 0.5, minSpeed: 8, maxSpeed: 44, lifespan: 480 });
  });
  pxPoolHide(s, "corns", catchGame.corns.length);
  pxPoolHide(s, "cornShadows", catchGame.corns.length);
  if (cur.catchScore > prev.catchScore) {
    var delta = cur.catchScore - prev.catchScore;
    pxBurst(s, chickX, groundY - chickH * 0.55, {
      count: delta >= 3 ? 28 : delta === 2 ? 20 : 13,
      texture: delta >= 2 ? "px-star" : "px-spark", scale: 0.85 });
    pxFloat(s, chickX, groundY - chickH - 16, "+" + delta * 2 + " ₥",
      delta >= 2 ? "#ffe98a" : "#ffffff", delta >= 2 ? 30 : 25);
    if (fxOn())
      s.tweens.add({ targets: s.px.chick, scaleY: 0.86, scaleX: 1.1,
        duration: 90, yoyo: true, ease: "Sine.easeOut",
        onComplete: function () { s.px.chick.setScale(1); } });
  }
  if (cur.catchState === "finished" && prev.catchState !== "finished" &&
      catchGame.score > 0)
    pxConfetti(s, catchGame.score >= 14);
}
function mgSled(s, time, prev, cur) {
  var W = s.px.W, H = s.px.H, g = s.px.dyn;
  /* Estrías de la ladera que suben hacia ti */
  var running = sled.state === "running";
  var speed = running ? 0.55 : 0.08;
  g.lineStyle(4, 0x9fd0f5, 0.55);
  for (var i = 0; i < 9; i++) {
    var lx = W * (0.1 + i * 0.1);
    var ly = ((i * 137 + time * speed) % (H * 0.72)) + H * 0.3;
    g.lineBetween(lx, ly, lx, ly + H * 0.07);
  }
  if (running && fxOn()) {
    g.lineStyle(3, 0xffffff, 0.65);
    for (var v = 0; v < 6; v++) {
      var vx = ((v * 211 + 53) % 997) / 997 * W;
      var vy = ((v * 173 + time * 0.9) % H);
      g.lineBetween(vx, vy, vx, vy + 34);
    }
  }
  /* Objetos de la ladera */
  sled.items.forEach(function (it, i) {
    var kind = it.corn ? "corn"
      : it.el.className.indexOf("pine") >= 0 ? "pine"
      : it.el.className.indexOf("snowman") >= 0 ? "snowman" : "rock";
    var im = pxPoolGet(s, "sledItems", i, function () {
      return s.add.image(0, 0, "px-pine").setDepth(14);
    });
    var tex = "px-" + kind;
    if (im.texture.key !== tex) im.setTexture(tex);
    var grow = 0.72 + clamp(1 - it.y, 0, 1) * 0.5;
    var size = Math.min(92, H * 0.24) * grow;
    im.setPosition(it.x * W, it.y * H);
    if (kind === "rock") im.setDisplaySize(size * 1.1, size * 0.92);
    else if (kind === "corn") im.setDisplaySize(size * 0.62, size * 0.82);
    else im.setDisplaySize(size * 0.78, size * 1.04);
    im.setAlpha(clamp((1.08 - it.y) * 3, 0, 1));
    im.setDepth(10 + Math.round((1 - it.y) * 8));
  });
  pxPoolHide(s, "sledItems", sled.items.length);
  /* Tu pollito en el trineo, arriba */
  var chickH = Math.min(104, H * 0.3);
  pxChickIn(s, s.px.chick, chickH);
  if (!s.px.sledArt) {
    var sg = s.make.graphics({ x: 0, y: 0 }, false);
    sg.fillStyle(0xe63946, 1);
    sg.lineStyle(3, 0x8a2b3d, 1);
    sg.fillRoundedRect(6, 8, 108, 13, 6);
    sg.strokeRoundedRect(6, 8, 108, 13, 6);
    sg.lineStyle(6, 0x8a5a2b, 1);
    sg.beginPath();
    sg.arc(104, 24, 13, Math.PI * 0.9, Math.PI * 1.85);
    sg.strokePath();
    sg.lineBetween(10, 32, 104, 32);
    sg.lineStyle(5, 0xb07a42, 1);
    sg.lineBetween(28, 21, 28, 32);
    sg.lineBetween(84, 21, 84, 32);
    sg.setScale(PX_SS);
    sg.generateTexture("px-sled", 120 * PX_SS, 40 * PX_SS);
    sg.setScale(1);
    sg.destroy();
    s.px.sledArt = s.add.image(0, 0, "px-sled").setDepth(22);
  }
  var chickX = sled.x * W;
  var chickY = 44 + chickH * 0.42 + (running && fxOn()
    ? Math.sin(time / 110) * 3 : Math.sin(time / 600) * 2);
  var tilt = clamp((sled.targetX - sled.x) * 0.7, -0.22, 0.22);
  var invuln = performance.now() < sled.invulnUntil;
  s.px.chick.setPosition(chickX, chickY).setRotation(tilt);
  s.px.chick.setAlpha(invuln && fxOn()
    ? 0.45 + Math.abs(Math.sin(time / 70)) * 0.55 : 1);
  s.px.sledArt.setPosition(chickX, chickY + chickH * 0.48)
    .setDisplaySize(chickH * 1.28, chickH * 0.43).setRotation(tilt);
  if (running && fxOn() && pxEvery(s, "sledSpray", 95, time))
    pxBurst(s, chickX, chickY + chickH * 0.52, { count: 4,
      texture: "px-dot", tint: [0xffffff, 0xc9e7fb], gravityY: 240,
      scale: 0.45, minSpeed: 30, maxSpeed: 110, lifespan: 480 });
  if (cur.sledCorns > prev.sledCorns) {
    pxBurst(s, chickX, chickY, { count: 16, texture: "px-star", scale: 0.8 });
    pxFloat(s, chickX, chickY - chickH * 0.62, "🌽 +1", "#ffe98a", 26);
  }
  if (cur.sledHearts < prev.sledHearts) {
    if (fxOn()) {
      s.cameras.main.shake(220, 0.009);
      s.px.flash.setFillStyle(0xe63946, 0.22);
      s.tweens.add({ targets: s.px.flash, fillAlpha: 0, duration: 340 });
    }
    pxBurst(s, chickX, chickY, { count: 20, texture: "px-dot",
      tint: [0xffffff, 0xff8fab], gravityY: 300, scale: 0.65 });
    pxFloat(s, chickX, chickY - chickH * 0.62, "💥 ¡Choque!", "#ffb3c1", 27);
  }
  if (cur.sledState === "finished" && prev.sledState !== "finished" &&
      sled.hearts > 0)
    pxConfetti(s, true);
}
function mgDance(s, time, prev, cur) {
  var W = s.px.W, H = s.px.H, g = s.px.dyn;
  /* Focos de discoteca que barren la pista */
  if (fxOn()) {
    var cols = [0xff5d8f, 0x5db2f0, 0xffd93b, 0x7ed957];
    for (var i = 0; i < 4; i++) {
      var ang = Math.PI / 2 + Math.sin(time / 900 + i * 1.65) * 0.62;
      var bx = W * (0.16 + i * 0.23), by = -8;
      var len = H * 1.05, spread = 0.16;
      g.fillStyle(cols[i], dance.state === "playing" ? 0.17 : 0.1);
      g.fillTriangle(bx, by,
        bx + Math.cos(ang - spread) * len, by + Math.sin(ang - spread) * len,
        bx + Math.cos(ang + spread) * len, by + Math.sin(ang + spread) * len);
    }
    /* Bola de espejos */
    var mx = W / 2, my = H * 0.055, mr = Math.min(30, H * 0.07);
    g.lineStyle(3, 0xc9d9f2, 0.8);
    g.lineBetween(mx, 0, mx, my - mr);
    g.fillStyle(0xdfe9f5, 0.95);
    g.fillCircle(mx, my, mr);
    for (var d = 0; d < 14; d++) {
      var da = d * 2.4 + time / 1400;
      var dr = mr * (0.3 + (d % 4) * 0.2);
      g.fillStyle(cols[d % 4], 0.85);
      g.fillRect(mx + Math.cos(da) * dr - 3, my + Math.sin(da * 1.3) * dr * 0.8 - 3, 6, 6);
    }
  }
  if (cur.danceScore > prev.danceScore) {
    var judge = $("#danceJudge").textContent || "";
    var perfect = judge.indexOf("erfect") >= 0 || judge.indexOf("¡") >= 0;
    pxBurst(s, W / 2, H * 0.62, { count: perfect ? 20 : 12,
      texture: "px-spark",
      tint: [0xff5d8f, 0xffd93b, 0x5db2f0, 0x7ed957], scale: 0.8,
      gravityY: 140 });
    if (dance.combo > 0 && dance.combo % 5 === 0)
      pxFloat(s, W / 2, H * 0.3, "🔥 Combo x" + dance.combo, "#ffb52e", 31);
  }
  if (prev.danceCombo >= 3 && cur.danceCombo === 0 &&
      dance.state === "playing")
    pxFloat(s, W / 2, H * 0.34, "💨 ¡Se rompió el combo!", "#c9d9f2", 23);
  if (cur.danceBeat !== prev.danceBeat && dance.state === "playing" && fxOn())
    pxRing(s, W / 2, H * 0.055, 0xff8fab, 58);
  if (cur.danceState === "finished" && prev.danceState !== "finished")
    pxConfetti(s, dance.score >= dance.rivalScore);
}



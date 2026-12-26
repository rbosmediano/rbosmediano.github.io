"use strict";
/* Pio Island · casos de la Agencia con Phaser
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Casos de la Agencia con Phaser ---------- */
var casePhaser = { game: null, scene: null, layer: null, box: null,
  pending: null, measure: null, ro: null };
function destroyCasePhaser() {
  if (casePhaser.ro) { try { casePhaser.ro.disconnect(); } catch (e) {} }
  if (casePhaser.game) {
    try { casePhaser.game.destroy(true); } catch (e) {}
  }
  if (casePhaser.layer) casePhaser.layer.remove();
  if (casePhaser.box) casePhaser.box.classList.remove("phaser-on");
  casePhaser = { game: null, scene: null, layer: null, box: null,
    pending: null, measure: null, ro: null };
}
function mountCasePhaser(box, mis, run, objective) {
  casePhaser.pending = { mis: mis, run: run, objective: objective };
  if (casePhaser.game && casePhaser.box === box) {
    if (casePhaser.scene) caseSync(casePhaser.scene);
    return;
  }
  destroyCasePhaser();
  casePhaser.pending = { mis: mis, run: run, objective: objective };
  ensurePhaser(function (ok) {
    if (!box.isConnected || !caseRun || caseRun.id !== mis.id) return;
    if (!ok) {
      box.classList.remove("phaser-on");
      phaserChip(box);
      return;
    }
    if (casePhaser.game && casePhaser.box === box) return;
    destroyCasePhaser();
    casePhaser.pending = { mis: mis, run: run, objective: objective };
    var layer = document.createElement("div");
    layer.className = "case-phaser";
    layer.setAttribute("aria-hidden", "true");
    box.insertBefore(layer, box.firstChild);
    box.classList.add("phaser-on");
    casePhaser.layer = layer;
    casePhaser.box = box;
    try {
      var built = pxGameConfig(layer, false, "#22355c");
      casePhaser.measure = built.measure;
      casePhaser.game = new Phaser.Game(built.config);
      pxWatchSize(casePhaser, layer, function (scene, m) {
        pxApplyCamera(scene, m);
        scene.px.sig = "";
        caseLayout(scene);
        caseSync(scene);
      });
      casePhaser.game.scene.add("case", {
        create: caseCreate, update: caseUpdate
      }, true, {});
    } catch (e) {
      destroyCasePhaser();
      box.classList.remove("phaser-on");
      phaserChip(box);
    }
  });
}
function syncCasePhaser(mis, run, objective) {
  casePhaser.pending = { mis: mis, run: run, objective: objective };
  if (casePhaser.scene) caseSync(casePhaser.scene);
}
function caseCreate() {
  var s = this;
  s.px = { pools: {}, snap: {}, last: {}, sig: "", theme: "",
    agentPos: { x: 0.08, y: 0.9 }, walking: false };
  casePhaser.scene = s;
  pxApplyCamera(s, casePhaser.measure || pxMeasure(casePhaser.layer));
  phaserTextures(s);
  s.px.bg = s.add.graphics().setDepth(0);
  s.px.dyn = s.add.graphics().setDepth(3);
  s.px.hotspots = s.add.container(0, 0).setDepth(12);
  s.px.agent = s.add.container(0, 0).setDepth(30);
  pxSyncSize(casePhaser, casePhaser.layer, function (scene, m) {
    pxApplyCamera(scene, m);
  });
  caseLayout(s);
  caseSync(s);
}
function caseLayout(s) {
  var W = s.px.cssW || s.scale.width, H = s.px.cssH || s.scale.height;
  if (!W || !H || !s.px.bg) return;
  s.px.W = W;
  s.px.H = H;
  var pending = casePhaser.pending;
  if (pending) casePaint(s, pending.mis.scene.theme);
  if (s.px.ambient) { s.px.ambient.destroy(); s.px.ambient = null; }
  var amb = { farm: "fireflies", lighthouse: "sparkles", beach: "sparkles",
    fair: "sparkles", disco: "sparkles", mountain: "snow",
    library: "fireflies", plaza: "petals", vault: "sparkles" };
  if (pending) s.px.ambient = pxAmbient(s, amb[pending.mis.scene.theme]);
  casePlaceAgent(s, false);
}
function casePlaceAgent(s, animate) {
  if (!s.px.W) return;
  var chickH = clamp(Math.min(s.px.W, s.px.H) * 0.21, 62, 118);
  pxChickIn(s, s.px.agent, chickH);
  if (!s.px.agent.getData("lens")) {
    var lens = s.add.text(chickH * 0.34, chickH * 0.1, "🔍",
      { fontSize: Math.round(chickH * 0.42) + "px" }).setOrigin(0.5)
      .setResolution(pxTextRes()).setScale(1 / pxTextRes());
    s.px.agent.add(lens);
    s.px.agent.setData("lens", lens);
  }
  var x = s.px.agentPos.x * s.px.W;
  var y = s.px.agentPos.y * s.px.H - chickH * 0.44;
  if (animate && fxOn()) {
    s.px.walking = true;
    var dist = Math.hypot(x - s.px.agent.x, y - s.px.agent.y);
    var img = s.px.agent.getData("img");
    if (img && img.setFlipX) img.setFlipX(x < s.px.agent.x);
    s.tweens.killTweensOf(s.px.agent);
    s.tweens.add({
      targets: s.px.agent, x: x, y: y,
      duration: clamp(dist * 2.6, 320, 950),
      ease: "Sine.easeInOut",
      onUpdate: function () {
        s.px.agent.setRotation(Math.sin(performance.now() / 85) * 0.055);
      },
      onComplete: function () {
        s.px.walking = false;
        s.px.agent.setRotation(0);
        pxBurst(s, x, y + chickH * 0.42, { count: 6, texture: "px-dot",
          tint: [0xffffff, 0xffd93b], gravityY: 120, scale: 0.45,
          minSpeed: 24, maxSpeed: 90, lifespan: 460 });
      }
    });
  } else {
    s.px.agent.setPosition(x, y);
  }
}
function caseSync(s) {
  var pending = casePhaser.pending;
  if (!pending || !s.px.W) return;
  var mis = pending.mis, run = pending.run, objective = pending.objective;
  if (s.px.theme !== mis.scene.theme) {
    s.px.theme = mis.scene.theme;
    s.px.sig = "";
    caseLayout(s);
  }
  var W = s.px.W, H = s.px.H;
  var scale = clamp(Math.min(W, H) / 560, 0.7, 1.28);
  var visible = mis.hotspots.filter(function (h) {
    if (h.showWhen && !run.flags[h.showWhen]) return false;
    if (h.hideWhen && run.flags[h.hideWhen]) return false;
    return true;
  });
  var sig = visible.map(function (h) {
    var done = hotspotDone(mis, run, h);
    var ready = hotspotReady(mis, run, h, objective);
    var locked = (h.needFlag && !run.flags[h.needFlag]) ||
      (h.needItems && h.needItems.some(function (it) {
        return run.inv.indexOf(it) < 0;
      }));
    return h.id + (done ? "d" : "") + (ready ? "r" : "") +
      (locked && !done ? "l" : "");
  }).join("|") + "@" + Math.round(W) + "x" + Math.round(H);
  if (sig !== s.px.sig) {
    s.px.sig = sig;
    s.px.hotspots.removeAll(true);
    visible.forEach(function (h, idx) {
      var done = hotspotDone(mis, run, h);
      var ready = hotspotReady(mis, run, h, objective);
      var locked = (h.needFlag && !run.flags[h.needFlag]) ||
        (h.needItems && h.needItems.some(function (it) {
          return run.inv.indexOf(it) < 0;
        }));
      var cont = s.add.container(h.x / 100 * W, h.y / 100 * H);
      var emoSize = Math.round((h.size || 56) * scale * 1.12);
      var glow = s.add.image(0, 0, "px-dot")
        .setTint(ready ? 0xffd93b : 0xffffff)
        .setAlpha(ready ? 0.5 : 0.16)
        .setDisplaySize(emoSize * 2.5, emoSize * 2.5);
      cont.add(glow);
      if (ready && fxOn()) {
        var ring = s.add.graphics();
        ring.lineStyle(4, 0xffd93b, 0.95);
        ring.strokeCircle(0, 0, emoSize * 0.62);
        cont.add(ring);
        s.tweens.add({ targets: ring, scaleX: 1.45, scaleY: 1.45,
          alpha: 0, duration: 1150, repeat: -1, ease: "Sine.easeOut" });
        s.tweens.add({ targets: glow, alpha: 0.22, duration: 720,
          yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      }
      var shadow = s.add.image(0, emoSize * 0.52, "px-dot")
        .setTint(0x0d1526).setAlpha(0.3)
        .setDisplaySize(emoSize * 1.15, emoSize * 0.26);
      cont.add(shadow);
      var emo = s.add.text(0, 0, h.emo, { fontSize: emoSize + "px" })
        .setOrigin(0.5).setResolution(pxTextRes()).setScale(1 / pxTextRes())
        .setShadow(0, 5, "rgba(13,21,38,0.45)", 4, false, true);
      cont.add(emo);
      var label = s.add.text(0, 0, h.label, {
        fontFamily: "Fredoka, sans-serif",
        fontSize: Math.max(11, Math.round(13.5 * scale)) + "px",
        fontStyle: "bold",
        color: ready ? "#6b4a08" : "#173f5f"
      }).setOrigin(0.5).setResolution(pxTextRes()).setScale(1 / pxTextRes());
      var pillW = label.displayWidth + 18, pillH = label.displayHeight + 7;
      var labelY = h.y > 88 ? -(emoSize * 0.62 + pillH / 2)
        : emoSize * 0.62 + pillH / 2;
      var labelX = clamp(h.x / 100 * W, pillW / 2 + 4, W - pillW / 2 - 4) -
        h.x / 100 * W;
      var pill = s.add.graphics();
      pill.fillStyle(ready ? 0xffd93b : 0xffffff, 0.95);
      pill.lineStyle(2.5, ready ? 0xa86e04 : 0x4a6a86, 0.9);
      pill.fillRoundedRect(labelX - pillW / 2, labelY - pillH / 2,
        pillW, pillH, pillH / 2);
      pill.strokeRoundedRect(labelX - pillW / 2, labelY - pillH / 2,
        pillW, pillH, pillH / 2);
      cont.add(pill);
      label.setPosition(labelX, labelY);
      cont.add(label);
      if (done || locked) {
        var badge = s.add.graphics();
        badge.fillStyle(done ? 0x57b86e : 0x0d1526, 0.92);
        badge.lineStyle(2.5, 0xffffff, 1);
        badge.fillCircle(emoSize * 0.48, -emoSize * 0.48, 13 * scale + 3);
        badge.strokeCircle(emoSize * 0.48, -emoSize * 0.48, 13 * scale + 3);
        cont.add(badge);
        var badgeText = s.add.text(emoSize * 0.48, -emoSize * 0.48,
          done ? "✓" : "🔒", {
            fontSize: Math.round((done ? 17 : 12) * scale + 3) + "px",
            fontStyle: "bold", color: "#ffffff"
          }).setOrigin(0.5).setResolution(pxTextRes()).setScale(1 / pxTextRes());
        cont.add(badgeText);
      }
      cont.setAlpha(done ? 0.82 : locked ? 0.92 : 1);
      cont.setDepth(12 + idx);
      s.px.hotspots.add(cont);
      if (fxOn() && !done) {
        s.tweens.add({ targets: emo, y: -6, duration: 1050 + idx * 130,
          yoyo: true, repeat: -1, ease: "Sine.easeInOut",
          delay: idx * 160 });
      }
    });
  }
  /* Eventos: caminar, recoger, avanzar, acertijo, victoria */
  var prev = s.px.snap;
  var progress = caseProgress(mis, run);
  var cur = { progress: progress, inv: run.inv.length,
    solved: run.solved, puzzle: run.puzzle || "",
    msg: run.pz ? run.pz.msg || "" : "", tap: run._tapCount || 0 };
  if (cur.tap !== prev.tap && run._tap) {
    var target = mis.hotspots.filter(function (h) {
      return h.id === run._tap;
    })[0];
    if (target) {
      s.px.agentPos = {
        x: clamp(target.x / 100 - 0.075, 0.07, 0.9),
        y: clamp(target.y / 100 + 0.13, 0.3, 0.94)
      };
      casePlaceAgent(s, true);
      pxRing(s, target.x / 100 * W, target.y / 100 * H, 0xffd93b, 58);
    }
  }
  if (prev.inv !== undefined && cur.inv > prev.inv) {
    var item = mis.items[run.inv[run.inv.length - 1]];
    pxBurst(s, s.px.agent.x, s.px.agent.y - 30, { count: 20,
      texture: "px-star", scale: 0.85 });
    if (item) pxFloat(s, s.px.agent.x, s.px.agent.y - 86,
      item.emo + " " + item.name, "#ffe98a", 24);
  }
  if (prev.progress !== undefined && cur.progress > prev.progress &&
      !cur.solved)
    pxFloat(s, W / 2, H * 0.14, "✓ ¡Paso completado!", "#a5d98a", 28);
  if (cur.puzzle && cur.puzzle !== prev.puzzle && fxOn()) {
    s.cameras.main.zoomTo(1.045, 260, "Sine.easeOut", true, function (cam, p) {
      if (p === 1) cam.zoomTo(1, 340, "Sine.easeInOut");
    });
  }
  if (cur.msg && cur.msg !== prev.msg && fxOn())
    s.cameras.main.shake(150, 0.004);
  if (cur.solved && !prev.solved) {
    pxConfetti(s, true);
    pxFloat(s, W / 2, H * 0.2, "🎉 ¡Caso resuelto!", "#ffe98a", 36);
    if (fxOn())
      s.tweens.add({ targets: s.px.agent, y: s.px.agent.y - 34,
        duration: 300, yoyo: true, repeat: 2, ease: "Sine.easeOut" });
  }
  s.px.snap = cur;
}
function caseUpdate(time) {
  var s = this;
  if (!s.px || !s.px.W) return;
  var pending = casePhaser.pending;
  if (!pending) return;
  caseDyn(s, pending.mis.scene.theme, time);
  var agentSig = s.px.agent.getData("sig") || "";
  if (agentSig.indexOf("emoji") === 0 && pxEvery(s, "agentTex", 450, time))
    casePlaceAgent(s, false);
  if (!s.px.walking && fxOn())
    s.px.agent.setScale(1 + Math.sin(time / 640) * 0.018);
}
/* Detalles vivos por tema: haz del faro, noria, láseres… */
function caseDyn(s, theme, time) {
  var g = s.px.dyn, W = s.px.W, H = s.px.H;
  g.clear();
  if (!fxOn()) return;
  if (theme === "lighthouse") {
    var ang = Math.sin(time / 2600) * 0.5;
    g.fillStyle(0xffe98a, 0.16);
    g.fillTriangle(W * 0.68, H * 0.3,
      W * 0.68 + Math.cos(ang) * W * 0.55,
      H * 0.3 + Math.sin(ang) * H * 0.55 - H * 0.12,
      W * 0.68 + Math.cos(ang) * W * 0.55,
      H * 0.3 + Math.sin(ang) * H * 0.55 + H * 0.12);
  } else if (theme === "fair") {
    var cx = W * 0.78, cy = H * 0.34, r = Math.min(W, H) * 0.27;
    g.lineStyle(5, 0xffd93b, 0.9);
    g.strokeCircle(cx, cy, r);
    g.lineStyle(3, 0xbdeffd, 0.8);
    for (var i = 0; i < 8; i++) {
      var a = time / 5200 + i * Math.PI / 4;
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      g.lineBetween(cx, cy, x, y);
      g.fillStyle([0xff5d8f, 0x5db2f0, 0x7ed957, 0xffb52e][i % 4], 1);
      g.fillRoundedRect(x - 13, y - 4, 26, 20, 7);
    }
    g.fillStyle(0xffe98a, 1);
    g.fillCircle(cx, cy, 10);
  } else if (theme === "disco") {
    var cols = [0xff5d8f, 0x5db2f0, 0xffd93b, 0x7ed957];
    for (var d = 0; d < 4; d++) {
      var da = Math.PI / 2 + Math.sin(time / 850 + d * 1.65) * 0.6;
      var bx = W * (0.18 + d * 0.21);
      g.fillStyle(cols[d], 0.15);
      g.fillTriangle(bx, -6,
        bx + Math.cos(da - 0.15) * H * 1.05, Math.sin(da - 0.15) * H * 1.05,
        bx + Math.cos(da + 0.15) * H * 1.05, Math.sin(da + 0.15) * H * 1.05);
    }
  } else if (theme === "beach" || theme === "plaza") {
    g.lineStyle(3.5, 0xffffff, 0.65);
    var baseY = theme === "beach" ? H * 0.47 : H * 0.82;
    for (var wv = 0; wv < 6; wv++) {
      var wx = ((wv * 173 + time / 26) % (W + 100)) - 50;
      var wy = baseY + (wv % 3) * H * 0.035;
      g.lineBetween(wx, wy, wx + 42, wy);
    }
  } else if (theme === "mountain") {
    var flick = 0.82 + Math.sin(time / 95) * 0.12 +
      Math.sin(time / 47) * 0.06;
    g.fillStyle(0xffb52e, 0.34 * flick);
    g.fillCircle(W * 0.64, H * 0.66, Math.min(W, H) * 0.17 * flick);
    g.fillStyle(0xff8c42, 0.95);
    g.fillTriangle(W * 0.64, H * 0.55 * flick + H * 0.04,
      W * 0.605, H * 0.68, W * 0.675, H * 0.68);
    g.fillStyle(0xffd93b, 1);
    g.fillTriangle(W * 0.64, H * 0.6, W * 0.62, H * 0.68, W * 0.66, H * 0.68);
  } else if (theme === "vault") {
    g.lineStyle(3.5, 0xe63946, 0.85);
    for (var lz = 0; lz < 3; lz++) {
      var ly = H * (0.42 + lz * 0.14) + Math.sin(time / 700 + lz * 2) * H * 0.025;
      g.lineBetween(W * 0.3, ly, W * 0.72, ly + Math.sin(time / 900 + lz) * 14);
      g.fillStyle(0xff8fab, 1);
      g.fillCircle(W * 0.3, ly, 5);
      g.fillCircle(W * 0.72, ly + Math.sin(time / 900 + lz) * 14, 5);
    }
  } else if (theme === "library") {
    g.fillStyle(0xffe98a, 0.1 + Math.sin(time / 1800) * 0.025);
    g.fillTriangle(W * 0.82, H * 0.08, W * 0.52, H * 0.92, W * 0.98, H * 0.92);
  }
}


/* Fondos de caso dibujados por tema: capas, luz y detalle,
   nada de fondo vacío con emojis sueltos */
function casePaint(s, theme) {
  var g = s.px.bg, W = s.px.W, H = s.px.H;
  if (!W || !H) return;
  if (s.px.bgTexts) {
    s.px.bgTexts.forEach(function (t) { t.destroy(); });
    s.px.bgTexts = [];
  }
  g.clear();
  var u = Math.min(W, H) / 560;
  function R(x, y, w, h, color, alpha) {
    g.fillStyle(color, alpha == null ? 1 : alpha);
    g.fillRect(x * W, y * H, w * W, h * H);
  }
  function RR(x, y, w, h, r, color, alpha) {
    g.fillStyle(color, alpha == null ? 1 : alpha);
    g.fillRoundedRect(x * W, y * H, w * W, h * H, r * u + 2);
  }
  function C(x, y, r, color, alpha) {
    g.fillStyle(color, alpha == null ? 1 : alpha);
    g.fillCircle(x * W, y * H, r * Math.min(W, H));
  }
  function E(x, y, w, h, color, alpha) {
    g.fillStyle(color, alpha == null ? 1 : alpha);
    g.fillEllipse(x * W, y * H, w * W, h * H);
  }
  function T(x1, y1, x2, y2, x3, y3, color, alpha) {
    g.fillStyle(color, alpha == null ? 1 : alpha);
    g.fillTriangle(x1 * W, y1 * H, x2 * W, y2 * H, x3 * W, y3 * H);
  }
  function L(x1, y1, x2, y2, wdt, color, alpha) {
    g.lineStyle(Math.max(2, wdt * u), color, alpha == null ? 1 : alpha);
    g.lineBetween(x1 * W, y1 * H, x2 * W, y2 * H);
  }
  function stringLights(y, sag, n) {
    var cols = [0xff5d8f, 0xffd93b, 0x5db2f0, 0x7ed957, 0xb388e6];
    g.lineStyle(2.5, 0x0d1526, 0.55);
    g.beginPath();
    for (var i = 0; i <= 24; i++) {
      var x = i / 24;
      var yy = y + Math.sin(x * Math.PI) * sag;
      if (i === 0) g.moveTo(x * W, yy * H);
      else g.lineTo(x * W, yy * H);
    }
    g.strokePath();
    for (var b = 0; b < n; b++) {
      var bx = (b + 0.5) / n;
      var by = y + Math.sin(bx * Math.PI) * sag + 0.018;
      C(bx, by, 0.02, cols[b % cols.length], 0.35);
      C(bx, by, 0.011, cols[b % cols.length], 1);
    }
  }
  if (theme === "farm") {
    g.fillGradientStyle(0x22355c, 0x22355c, 0x7d54b8, 0xb85c7a, 1);
    g.fillRect(0, 0, W, H * 0.56);
    pxStars(g, W, H, 70, 0.9);
    pxMoon(g, W * 0.88, H * 0.14, Math.min(W, H) * 0.055, 0x4a3a6e);
    E(0.5, 0.58, 1.3, 0.22, 0x35507e, 0.8);
    /* Granero */
    RR(0.03, 0.3, 0.24, 0.3, 8, 0x8a3b3b);
    T(0.01, 0.31, 0.15, 0.18, 0.29, 0.31, 0x5e2a2a);
    RR(0.1, 0.42, 0.1, 0.18, 5, 0x6e2f2f);
    L(0.1, 0.42, 0.2, 0.6, 4, 0xf2e3c9, 0.85);
    L(0.2, 0.42, 0.1, 0.6, 4, 0xf2e3c9, 0.85);
    RR(0.125, 0.325, 0.05, 0.055, 4, 0xffd93b, 0.95);
    /* Suelo y camino */
    g.fillGradientStyle(0x4a7a3a, 0x4a7a3a, 0x2c5a24, 0x1f4520, 1);
    g.fillRect(0, H * 0.56, W, H * 0.44);
    E(0.5, 1.02, 0.9, 0.34, 0x6b8f4e, 0.65);
    /* Valla */
    g.fillStyle(0xd9c9a8, 0.95);
    for (var fx = 0.02; fx < 1; fx += 0.085)
      g.fillRoundedRect(fx * W, H * 0.615, 9 * u + 3, H * 0.1, 4);
    R(0, 0.645, 1, 0.016, 0xc9b48c);
    R(0, 0.685, 1, 0.016, 0xc9b48c);
    /* Maizal: cañas con mazorcas */
    for (var c = 0; c < 16; c++) {
      var cx = 0.36 + (c % 8) * 0.075;
      var cy = 0.62 + Math.floor(c / 8) * 0.17;
      var ch = 0.24 - Math.floor(c / 8) * 0.03;
      L(cx, cy + ch * 0.55, cx + Math.sin(c * 1.9) * 0.012, cy - ch * 0.45,
        5, 0x2e9e63, 0.95);
      E(cx + 0.018, cy - ch * 0.08, 0.028, 0.085, 0xffd93b, 0.95);
      L(cx, cy + ch * 0.1, cx - 0.045, cy - ch * 0.18, 4, 0x57b86e, 0.9);
      L(cx, cy + ch * 0.16, cx + 0.045, cy - ch * 0.1, 4, 0x57b86e, 0.9);
    }
    /* Balas de heno y huellas */
    E(0.9, 0.9, 0.15, 0.13, 0xe8c96a);
    E(0.9, 0.9, 0.09, 0.08, 0xd9b44e);
    E(0.06, 0.92, 0.12, 0.1, 0xe8c96a, 0.9);
    for (var p = 0; p < 7; p++)
      E(0.56 + p * 0.045, 0.86 + (p % 2) * 0.035, 0.026, 0.02,
        0xffffff, 0.5);
  } else if (theme === "lighthouse") {
    g.fillGradientStyle(0x2b4468, 0x2b4468, 0x1a2947, 0x141f38, 1);
    g.fillRect(0, 0, W, H);
    for (var px2 = 0; px2 < 12; px2++)
      R(px2 / 12, 0, 0.004, 0.78, 0x0d1526, 0.35);
    /* Ventana redonda con el mar de noche */
    C(0.68, 0.3, 0.21, 0x8a5a2b);
    C(0.68, 0.3, 0.185, 0x16283f);
    pxStars(g, W * 0.68, H * 0.55, 26, 0.8);
    pxMoon(g, W * 0.74, H * 0.21, Math.min(W, H) * 0.035, 0x16283f);
    E(0.68, 0.42, 0.34, 0.1, 0x1b6ac9, 0.9);
    g.lineStyle(3, 0x7fd4f2, 0.7);
    for (var wv = 0; wv < 4; wv++)
      g.lineBetween(W * (0.56 + wv * 0.06), H * (0.4 + wv * 0.022),
        W * (0.62 + wv * 0.06), H * (0.4 + wv * 0.022));
    L(0.68, 0.115, 0.68, 0.485, 6, 0x8a5a2b);
    L(0.495, 0.3, 0.865, 0.3, 6, 0x8a5a2b);
    /* Escalera */
    for (var st = 0; st < 7; st++)
      RR(0.04 + st * 0.045, 0.78 - st * 0.075, 0.11, 0.028, 4, 0xa06a35);
    L(0.05, 0.68, 0.38, 0.22, 6, 0xc98d54);
    /* Estantería con tarros */
    RR(0.4, 0.52, 0.2, 0.02, 3, 0x8a5a2b);
    [0xff8fab, 0x7fd4f2, 0xffd93b, 0xa5d98a].forEach(function (col, i) {
      RR(0.415 + i * 0.047, 0.455, 0.034, 0.065, 5, col, 0.92);
    });
    /* Lámpara colgante y suelo */
    L(0.3, 0, 0.3, 0.12, 4, 0x0d1526, 0.8);
    C(0.3, 0.17, 0.09, 0xffd93b, 0.22);
    T(0.255, 0.17, 0.3, 0.1, 0.345, 0.17, 0xffb52e);
    C(0.3, 0.175, 0.02, 0xfff3b0);
    g.fillGradientStyle(0x8a5a2b, 0x8a5a2b, 0x5e3d1c, 0x4a2f14, 1);
    g.fillRect(0, H * 0.78, W, H * 0.22);
    for (var pl = 0; pl < 9; pl++)
      L(pl / 9, 0.78, pl / 9 - 0.03, 1, 3, 0x3d2812, 0.6);
    E(0.52, 0.9, 0.52, 0.15, 0x7d54b8, 0.85);
    E(0.52, 0.9, 0.4, 0.11, 0x9b72cf, 0.85);
  } else if (theme === "beach") {
    pxSky(g, W, H, 0x5db2f0, 0xa8e2fa, 0xdff3ff, 0.42);
    pxSun(g, W * 0.1, H * 0.14, Math.min(W, H) * 0.06);
    [[0.34, 0.12, 0.16], [0.62, 0.08, 0.2], [0.86, 0.17, 0.13]]
      .forEach(function (cl) {
        E(cl[0], cl[1], cl[2], 0.075, 0xffffff, 0.96);
        E(cl[0] - cl[2] * 0.3, cl[1] + 0.02, cl[2] * 0.7, 0.06, 0xffffff, 0.96);
      });
    /* Mar y arena */
    g.fillGradientStyle(0x3aa7c9, 0x3aa7c9, 0x1b6ac9, 0x155aab, 1);
    g.fillRect(0, H * 0.42, W, H * 0.18);
    E(0.5, 0.6, 1.25, 0.07, 0xffffff, 0.85);
    g.fillGradientStyle(0xffe3a3, 0xffe3a3, 0xf2c96a, 0xe8b44e, 1);
    g.fillRect(0, H * 0.6, W, H * 0.4);
    for (var sd = 0; sd < 30; sd++)
      C(((sd * 197 + 23) % 991) / 991, 0.66 + ((sd * 83) % 100) / 100 * 0.3,
        0.005, 0xc98d2e, 0.55);
    /* Velero */
    T(0.78, 0.42, 0.78, 0.27, 0.86, 0.42, 0xffffff, 0.96);
    T(0.765, 0.42, 0.765, 0.31, 0.71, 0.42, 0xffd9e4, 0.96);
    RR(0.7, 0.42, 0.18, 0.035, 6, 0x8a5a2b);
    /* Sombrilla y palmera */
    L(0.2, 0.78, 0.24, 0.52, 6, 0x8a5a2b);
    T(0.08, 0.54, 0.24, 0.4, 0.4, 0.54, 0xff5d8f);
    T(0.16, 0.475, 0.24, 0.4, 0.32, 0.475, 0xffffff, 0.9);
    g.lineStyle(Math.max(7, 13 * u), 0x8a5a2b, 1);
    g.beginPath();
    g.arc(W * 1.02, H * 0.86, W * 0.16, Math.PI * 1.05, Math.PI * 1.62);
    g.strokePath();
    for (var fr = 0; fr < 6; fr++) {
      var fa = Math.PI * (0.95 + fr * 0.16);
      L(0.9, 0.34, 0.9 + Math.cos(fa) * 0.17, 0.34 + Math.sin(fa) * 0.14,
        7, 0x2e9e63, 0.95);
    }
    C(0.9, 0.36, 0.018, 0x8a5a2b);
    /* Toalla y conchas */
    RR(0.34, 0.86, 0.2, 0.09, 6, 0x5db2f0, 0.9);
    R(0.34, 0.885, 0.2, 0.018, 0xffffff, 0.85);
    R(0.34, 0.92, 0.2, 0.018, 0xff8fab, 0.85);
    ["🐚", "⭐", "🦀"].forEach(function (emo, i) {
      var t = s.add.text(W * (0.12 + i * 0.3), H * 0.94, emo,
        { fontSize: Math.round(26 * u + 8) + "px" }).setOrigin(0.5).setDepth(2)
        .setResolution(pxTextRes()).setScale(1 / pxTextRes());
      s.px.bgTexts = s.px.bgTexts || [];
      s.px.bgTexts.push(t);
    });
  } else if (theme === "fair") {
    g.fillGradientStyle(0x3b2a6e, 0x3b2a6e, 0x7d54b8, 0xb85c7a, 1);
    g.fillRect(0, 0, W, H * 0.62);
    pxStars(g, W, H, 60, 0.9);
    pxMoon(g, W * 0.08, H * 0.12, Math.min(W, H) * 0.045, 0x3a2f5e);
    /* Noria (soporte; la rueda viva va en dyn) */
    L(0.72, 0.72, 0.78, 0.36, 8, 0x4a2a7a);
    L(0.84, 0.72, 0.78, 0.36, 8, 0x4a2a7a);
    /* Carpas a rayas */
    [[0.04, 0.34, 0xff5d8f], [0.3, 0.28, 0x5db2f0]].forEach(function (tent) {
      RR(tent[0], 0.52, tent[1], 0.2, 6, 0xfff6e8);
      for (var stripe = 0; stripe < 5; stripe++)
        R(tent[0] + stripe * tent[1] / 5, 0.52, tent[1] / 10, 0.2,
          tent[2], 0.85);
      T(tent[0] - 0.02, 0.53, tent[0] + tent[1] / 2, 0.36,
        tent[0] + tent[1] + 0.02, 0.53, tent[2]);
      for (var ts = 0; ts < 4; ts++)
        T(tent[0] + ts * tent[1] / 4, 0.53,
          tent[0] + tent[1] / 2, 0.36,
          tent[0] + (ts + 0.5) * tent[1] / 4, 0.53, 0xffffff, 0.75);
      L(tent[0] + tent[1] / 2, 0.36, tent[0] + tent[1] / 2, 0.3, 4, 0xffd93b);
      T(tent[0] + tent[1] / 2, 0.3, tent[0] + tent[1] / 2 + 0.045, 0.325,
        tent[0] + tent[1] / 2, 0.35, 0xffd93b);
    });
    stringLights(0.16, 0.07, 15);
    stringLights(0.3, 0.06, 13);
    g.fillGradientStyle(0x3f6b35, 0x3f6b35, 0x274b24, 0x1c381c, 1);
    g.fillRect(0, H * 0.72, W, H * 0.28);
    E(0.5, 1.0, 0.95, 0.3, 0x8a6a4a, 0.55);
    /* Tiovivo silueta */
    T(0.42, 0.66, 0.52, 0.52, 0.62, 0.66, 0xb388e6, 0.9);
    R(0.44, 0.66, 0.16, 0.1, 0x4a2a7a, 0.85);
    [0.47, 0.52, 0.57].forEach(function (hx) {
      L(hx, 0.66, hx, 0.76, 4, 0xffd93b, 0.9);
      E(hx, 0.74, 0.045, 0.04, 0xffffff, 0.92);
    });
  } else if (theme === "disco") {
    g.fillGradientStyle(0x2a1a4a, 0x2a1a4a, 0x1d1236, 0x140c28, 1);
    g.fillRect(0, 0, W, H * 0.68);
    /* Neón y altavoces */
    g.lineStyle(Math.max(4, 7 * u), 0xff5d8f, 0.9);
    g.strokeCircle(W * 0.5, H * 0.34, Math.min(W, H) * 0.17);
    g.lineStyle(Math.max(3, 5 * u), 0x5db2f0, 0.8);
    g.strokeCircle(W * 0.5, H * 0.34, Math.min(W, H) * 0.135);
    [0.05, 0.87].forEach(function (sx) {
      RR(sx, 0.34, 0.085, 0.34, 8, 0x1a1230);
      C(sx + 0.042, 0.44, 0.032, 0x3b2a6e);
      C(sx + 0.042, 0.44, 0.016, 0x7d54b8);
      C(sx + 0.042, 0.58, 0.04, 0x3b2a6e);
      C(sx + 0.042, 0.58, 0.02, 0xff5d8f);
    });
    stringLights(0.1, 0.05, 13);
    /* Pista de baile en perspectiva */
    var tileCols = [0xff5d8f, 0x5db2f0, 0xffd93b, 0x7ed957, 0xb388e6];
    for (var row = 0; row < 4; row++) {
      var y0 = 0.68 + row * 0.08, y1 = y0 + 0.08;
      for (var col = 0; col < 8; col++) {
        var x0 = col / 8, x1 = (col + 1) / 8;
        var shrink0 = row * 0.012, shrink1 = (row + 1) * 0.012;
        g.fillStyle(tileCols[(row + col) % 5], 0.32 + row * 0.13);
        g.fillPoints([
          new Phaser.Geom.Point((x0 + shrink0) * W, y0 * H),
          new Phaser.Geom.Point((x1 - shrink0) * W, y0 * H),
          new Phaser.Geom.Point((x1 - shrink1) * W, y1 * H),
          new Phaser.Geom.Point((x0 + shrink1) * W, y1 * H)
        ], true);
      }
    }
    R(0, 0.665, 1, 0.014, 0xffd93b, 0.8);
  } else if (theme === "mountain") {
    g.fillGradientStyle(0x16283f, 0x16283f, 0x35507e, 0x5db2f0, 1);
    g.fillRect(0, 0, W, H * 0.55);
    pxStars(g, W, H, 90, 1);
    pxMoon(g, W * 0.9, H * 0.13, Math.min(W, H) * 0.05, 0x22355c);
    /* Cumbres nevadas */
    [[0.02, 0.55, 0.3, 0.12, 0.58, 0.55, 0x5b7fa6],
     [0.4, 0.55, 0.68, 0.18, 0.98, 0.55, 0x4a6a92]].forEach(function (m) {
      T(m[0], m[1], m[2], m[3], m[4], m[5], m[6]);
      T(m[2] - 0.07, m[3] + 0.11, m[2], m[3], m[2] + 0.07, m[3] + 0.11,
        0xffffff, 0.96);
    });
    pxPineRow(g, W, H * 0.6, H * 0.22, 0x14532d, 0.9, 46, 5);
    pxPineRow(g, W, H * 0.66, H * 0.18, 0x1f6e4a, 0.95, 58, 21);
    g.fillGradientStyle(0xffffff, 0xffffff, 0xc9e7fb, 0xa9d2f0, 1);
    g.fillRect(0, H * 0.62, W, H * 0.38);
    E(0.5, 0.66, 1.25, 0.12, 0xffffff, 0.9);
    /* Huellas enormes y hoguera */
    for (var fp = 0; fp < 5; fp++)
      E(0.3 + fp * 0.09, 0.8 + (fp % 2) * 0.06, 0.05, 0.035, 0x9fd0f5, 0.75);
    L(0.6, 0.7, 0.68, 0.66, 8, 0x7a4a21);
    L(0.68, 0.7, 0.6, 0.66, 8, 0x5e3d1c);
    E(0.64, 0.7, 0.13, 0.035, 0x3d2812, 0.8);
    /* Tienda */
    T(0.06, 0.78, 0.15, 0.62, 0.24, 0.78, 0xe63946, 0.95);
    T(0.115, 0.78, 0.15, 0.68, 0.185, 0.78, 0x5e2a2a);
  } else if (theme === "library") {
    g.fillGradientStyle(0x8a5a2b, 0x8a5a2b, 0x6e4a22, 0x54381a, 1);
    g.fillRect(0, 0, W, H * 0.8);
    /* Estanterías con libros de colores */
    var bookCols = [0xe63946, 0x2b84d8, 0x7ed957, 0xffb52e, 0x9b72cf,
      0xff8fab, 0x3ecf8e, 0xf2c14e];
    for (var shelf = 0; shelf < 3; shelf++) {
      var sy = 0.08 + shelf * 0.24;
      R(0.03, sy + 0.17, 0.94, 0.022, 0x54381a);
      var bx = 0.045;
      var bi = shelf * 17;
      while (bx < 0.93) {
        var bw = 0.02 + ((bi * 37) % 14) / 1000;
        var bh = 0.12 + ((bi * 53) % 40) / 1000;
        if (bi % 11 !== 5)
          RR(bx, sy + 0.17 - bh, bw, bh, 2, bookCols[bi % bookCols.length], 0.95);
        bx += bw + 0.004;
        bi++;
      }
    }
    /* Ventana de arco con luna */
    RR(0.78, 0.04, 0.17, 0.34, 40, 0x54381a);
    RR(0.795, 0.055, 0.14, 0.31, 34, 0x22355c);
    pxMoon(g, W * 0.885, H * 0.14, Math.min(W, H) * 0.032, 0x2e3a5e);
    pxStars(g, W * 0.95, H * 0.4, 18, 0.8);
    L(0.865, 0.055, 0.865, 0.365, 5, 0x54381a);
    /* Escalera, alfombra y suelo */
    L(0.6, 0.8, 0.7, 0.14, 7, 0xc98d54);
    L(0.66, 0.8, 0.76, 0.14, 7, 0xc98d54);
    for (var rung = 0; rung < 6; rung++)
      L(0.615 + rung * 0.017, 0.72 - rung * 0.1,
        0.675 + rung * 0.017, 0.72 - rung * 0.1, 5, 0xa06a35);
    g.fillGradientStyle(0x6e4a22, 0x6e4a22, 0x4a2f14, 0x3d2812, 1);
    g.fillRect(0, H * 0.8, W, H * 0.2);
    E(0.46, 0.92, 0.62, 0.15, 0x8a2b3d, 0.92);
    E(0.46, 0.92, 0.5, 0.11, 0xb01e4b, 0.9);
    C(0.14, 0.72, 0.1, 0xffd93b, 0.18);
    T(0.1, 0.72, 0.14, 0.62, 0.18, 0.72, 0xffb52e);
    L(0.14, 0.72, 0.14, 0.84, 6, 0x54381a);
  } else if (theme === "plaza") {
    pxSky(g, W, H, 0x5db2f0, 0xa8e2fa, 0xdff3ff, 0.55);
    pxSun(g, W * 0.92, H * 0.13, Math.min(W, H) * 0.055);
    [[0.16, 0.1, 0.17], [0.7, 0.07, 0.2]].forEach(function (cl) {
      E(cl[0], cl[1], cl[2], 0.07, 0xffffff, 0.96);
    });
    /* Edificios */
    [[0.02, 0.3, 0.17, 0xf2c9a8], [0.8, 0.26, 0.18, 0xf2b8c6]]
      .forEach(function (b) {
        RR(b[0], b[1], b[2], 0.42, 7, b[3]);
        T(b[0] - 0.015, b[1] + 0.01, b[0] + b[2] / 2, b[1] - 0.09,
          b[0] + b[2] + 0.015, b[1] + 0.01, 0xb85c4a);
        for (var wy = 0; wy < 3; wy++)
          for (var wx = 0; wx < 2; wx++)
            RR(b[0] + 0.025 + wx * b[2] * 0.48, b[1] + 0.06 + wy * 0.12,
              b[2] * 0.3, 0.075, 4, 0xbdeffd, 0.95);
      });
    /* Torre del reloj */
    RR(0.43, 0.24, 0.14, 0.48, 7, 0xf2e3c9);
    T(0.415, 0.25, 0.5, 0.1, 0.585, 0.25, 0x2b84d8);
    C(0.5, 0.335, 0.052, 0xffffff);
    g.lineStyle(Math.max(3, 5 * u), 0x173f5f, 1);
    g.strokeCircle(W * 0.5, H * 0.335, Math.min(W, H) * 0.052);
    L(0.5, 0.335, 0.5, 0.3, 5, 0x173f5f);
    L(0.5, 0.335, 0.53, 0.35, 5, 0x173f5f);
    RR(0.47, 0.56, 0.06, 0.16, 16, 0x8a5a2b);
    stringLights(0.2, 0.06, 13);
    /* Suelo, fuente y árboles */
    g.fillGradientStyle(0xc9d9f2, 0xc9d9f2, 0x9fb8dd, 0x84a3cc, 1);
    g.fillRect(0, H * 0.72, W, H * 0.28);
    for (var pv = 0; pv < 7; pv++)
      L(pv / 7, 0.72, pv / 7 - 0.04, 1, 3, 0xffffff, 0.4);
    E(0.7, 0.88, 0.3, 0.11, 0x8fb3d9);
    E(0.7, 0.865, 0.26, 0.09, 0x7fd4f2);
    RR(0.685, 0.74, 0.03, 0.12, 5, 0x8fb3d9);
    C(0.7, 0.73, 0.025, 0xbdeffd, 0.95);
    [0.3, 0.62].forEach(function (tx) {
      L(tx, 0.82, tx, 0.68, 9, 0x7a4a21);
      C(tx, 0.62, 0.075, 0x2e9e63, 0.96);
      C(tx - 0.045, 0.67, 0.055, 0x57b86e, 0.96);
      C(tx + 0.045, 0.67, 0.055, 0x57b86e, 0.96);
      C(tx, 0.6, 0.055, 0xffffff, 0.85);
    });
  } else if (theme === "vault") {
    g.fillGradientStyle(0x22355c, 0x22355c, 0x141f38, 0x0d1526, 1);
    g.fillRect(0, 0, W, H * 0.74);
    for (var panel = 0; panel < 6; panel++) {
      R(panel / 6, 0, 0.004, 0.74, 0x0d1526, 0.7);
      C(panel / 6 + 0.02, 0.04, 0.008, 0x7fd4f2, 0.7);
      C(panel / 6 + 0.02, 0.7, 0.008, 0x7fd4f2, 0.7);
    }
    /* Pantallas */
    [[0.04, 0.1], [0.04, 0.34], [0.24, 0.1]].forEach(function (sc, i) {
      RR(sc[0], sc[1], 0.17, 0.19, 8, 0x0d2a3f);
      g.lineStyle(3, 0x3ecf8e, 0.9);
      g.strokeRoundedRect(sc[0] * W, sc[1] * H, 0.17 * W, 0.19 * H, 8);
      g.lineStyle(3, [0x3ecf8e, 0xffd93b, 0x7fd4f2][i], 0.9);
      g.beginPath();
      for (var pt = 0; pt <= 6; pt++) {
        var px3 = (sc[0] + 0.015 + pt * 0.023) * W;
        var py3 = (sc[1] + 0.13 - ((pt * 37 + i * 21) % 70) / 1000) * H;
        if (pt === 0) g.moveTo(px3, py3);
        else g.lineTo(px3, py3);
      }
      g.strokePath();
    });
    /* Gran puerta de la caja fuerte */
    var vx = 0.72, vy = 0.4;
    C(vx, vy, 0.3, 0x35507e);
    C(vx, vy, 0.27, 0x5b7fa6);
    C(vx, vy, 0.225, 0x35507e);
    C(vx, vy, 0.17, 0x7d9bbd);
    g.lineStyle(Math.max(4, 7 * u), 0xffd93b, 0.95);
    g.strokeCircle(vx * W, vy * H, Math.min(W, H) * 0.27);
    g.lineStyle(Math.max(3, 5 * u), 0x22355c, 0.9);
    for (var spoke = 0; spoke < 6; spoke++) {
      var sa = spoke * Math.PI / 3 + 0.4;
      g.lineBetween(vx * W, vy * H,
        vx * W + Math.cos(sa) * Math.min(W, H) * 0.15,
        vy * H + Math.sin(sa) * Math.min(W, H) * 0.15);
      C(vx + Math.cos(sa) * 0.15 * Math.min(W, H) / W,
        vy + Math.sin(sa) * 0.15 * Math.min(W, H) / H, 0.018, 0xffd93b);
    }
    C(vx, vy, 0.045, 0xffd93b);
    C(vx, vy, 0.026, 0xa86e04);
    /* Vitrinas y suelo reflectante */
    RR(0.04, 0.56, 0.2, 0.18, 8, 0x7fd4f2, 0.16);
    g.lineStyle(3, 0xffd93b, 0.85);
    g.strokeRoundedRect(0.04 * W, 0.56 * H, 0.2 * W, 0.18 * H, 8);
    g.fillGradientStyle(0x2b4468, 0x2b4468, 0x101a30, 0x0a1122, 1);
    g.fillRect(0, H * 0.74, W, H * 0.26);
    for (var fl = 0; fl < 8; fl++)
      L(fl / 8, 0.74, fl / 8 - 0.05, 1, 3, 0x7fd4f2, 0.3);
    E(0.72, 0.86, 0.42, 0.12, 0xffd93b, 0.14);
    /* Focos */
    [0.18, 0.5, 0.86].forEach(function (lx) {
      g.fillStyle(0xffe98a, 0.1);
      g.fillTriangle(lx * W, 0, (lx - 0.13) * W, H * 0.78,
        (lx + 0.13) * W, H * 0.78);
      C(lx, 0.015, 0.016, 0xffe98a);
    });
  }
  /* Viñeta suave para dar profundidad */
  g.fillGradientStyle(0x0d1526, 0x0d1526, 0x0d1526, 0x0d1526, 0.22, 0.22, 0, 0);
  g.fillRect(0, 0, W, H * 0.14);
  g.fillGradientStyle(0x0d1526, 0x0d1526, 0x0d1526, 0x0d1526, 0, 0, 0.26, 0.26);
  g.fillRect(0, H * 0.86, W, H * 0.14);
}

function openGames() {
  renderMgRecords();
  $("#games").classList.add("show");
  showInPhone("games", "gamesBtn");
  resetModalScroll("#games");
  $("#closeGames").focus();
}
function closeGames(keepPhone) {
  $("#games").classList.remove("show");
  hideFromPhone("games", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
}
var MG_DEFS = {
  fish:   { title: "Pesca",             icon: "fish", zone: "parque", view: "#fishView",
    place: "el Parque", sign: "el cartel PESCA junto al estanque",
    how: "🎣 Lanza la caña y toca justo cuando pique. 50 especies en tu Bestiario 🔥" },
  race:   { title: "Carrera",           icon: "flag", zone: "pista",  view: "#raceView",
    place: "la Pista de hielo", sign: "el cartel CARRERA junto a la pista",
    how: "🏁 Toca sin parar para patinar más rápido que los demás." },
  catch:  { title: "Atrapa el maíz",    icon: "corn", zone: "granja", view: "#catchView",
    place: "la Granja", sign: "la tablilla MAÍZ del maizal",
    how: "🌽 Muévete y atrapa el maíz que cae. ¡El arcoíris vale triple! 🌈" },
  memory: { title: "Memoria de la isla", icon: "star", zone: "cafe",  view: "#memoryView",
    place: "la Cafetería", sign: "el cartel MEMORIA",
    how: "🃏 Encuentra las parejas de la isla antes que tu rival." },
  dance:  { title: "Concurso de baile", icon: "note", zone: "disco", view: "#danceView",
    place: "la Discoteca", sign: "el neón BAILE",
    how: "🪩 Repite los pasos al ritmo y no pierdas el compás." },
  sled:   { title: "Desciende por la montaña", icon: "sled", zone: "montana", view: "#sledView",
    place: "la Montaña", sign: "el cartel DESCENDE",
    how: "🛷 Baja la montaña esquivando obstáculos hasta la meta." },
  hide:   { title: "Escondite",         icon: "hide", zone: "bosque", view: "#hideView",
    place: "el Bosque nevado", sign: "el cartel ESCONDITE",
    how: "🌲 Escóndete bien… o encuentra a quien se esconde." },
  car:    { title: "Coches de montaña", icon: "car", zone: "circuito", view: "#carView",
    place: "la Pista de carreras", sign: "el cartel COCHE",
    how: "🏎️ Conduce tu coche de montaña y llega el primero." },
  sky:    { title: "Saltos a la galaxia", icon: "galaxy", zone: "faro", view: "#skyView",
    place: "el Faro", sign: "el cartel SALTOS",
    how: "🚀 Rebota de plataforma en plataforma hasta la galaxia." },
  muffin: { title: "Servir muffins", icon: "star", zone: "cafe", view: "#muffinView",
    place: "la Cafetería", sign: "el menú de la Cafetería",
    how: "🧁 Sirve a cada cliente lo que pide antes de que se canse." },
  petrace: { title: "¡Vuela, mascota!", icon: "paw", zone: "parque", view: "#petRaceView",
    place: "el Parque", sign: "el cartel VUELA junto al camino",
    how: "🎪 Fija ángulo y potencia, ojo al viento 🌬️: anillos y diana 🎯." }
};
/* Desde la app Juegos no se abre el minijuego directamente:
   tu pollito va hasta la sala donde está el juego y allí se
   juega tocando su cartel brillante, como las tiendas. */
function goToMinigamePlace(kind) {
  var def = MG_DEFS[kind];
  if (!def) return;
  closeGames(false);
  if (me.zone !== def.zone || nestHostId) {
    if (def.zone === "cafe" || def.zone === "disco") {
      /* Solo se entra por la puerta: te dejamos frente a ella */
      var cafeDoorTrip = def.zone === "cafe";
      setZone(cafeDoorTrip ? "tiendas" : "plaza", true);
      me.x = cafeDoorTrip ? 85.5 : 84; me.y = 80;
      me.tx = me.x; me.ty = 80;
      netSendPresence();
      queueToast(def.icon, "📍 " + def.title + " está en " + def.place,
        "Entra por su puerta ENTRA y toca " + def.sign + " para jugar.", "sparkle");
      try { $("#world").focus({ preventScroll: true }); } catch (e) {}
      return;
    }
    setZone(def.zone, true);
  }
  queueToast(def.icon, "📍 " + def.title + " está en " + def.place,
    "Toca " + def.sign + " para jugar.", "sparkle");
  try { $("#world").focus({ preventScroll: true }); } catch (e) {}
}
function openMinigame(kind) {
  var def = MG_DEFS[kind];
  if (!def) return;
  $("#games").classList.remove("show");
  mgReturnZone = me.zone;
  mgReturnHost = nestHostId;
  if (me.zone !== def.zone) setZone(def.zone, true);
  mgOpen = kind;
  me.activity = kind;
  netSendPresence();
  $("#mgTitle").innerHTML = icoSpan(def.icon) + " " + def.title;
  $("#mgHow").textContent = def.how || "";
  $("#minigame").dataset.game = kind;
  Object.keys(MG_DEFS).forEach(function (k) {
    $(MG_DEFS[k].view).style.display = k === kind ? "" : "none";
  });
  /* La memoria cabe entera sin scroll: su ventana no desplaza */
  $("#minigame").classList.toggle("memory-open", kind === "memory");
  $("#minigame").classList.toggle("car-open", kind === "car");
  $("#minigame").classList.toggle("sky-open", kind === "sky");
  renderMgRecords();
  if (kind === "fish") resetFishing();
  else if (kind === "race") setupRaceLobby();
  else if (kind === "catch") setupCatch();
  else if (kind === "memory") setupMemoryLobby();
  else if (kind === "sled") setupSled();
  else if (kind === "hide") setupHideLobby();
  else if (kind === "car") setupCar();
  else if (kind === "sky") setupSky();
  else if (kind === "muffin") setupMuffin();
  else if (kind === "petrace") setupPetRace();
  else setupDanceLobby();
  $("#minigame").classList.add("show");
  mountMgPhaser(kind);
  showInPhone("minigame", "gamesBtn");
  resetModalScroll("#minigame");
  $("#closeMg").focus();
}
function closeMinigame(keepPhone) {
  destroyMgPhaser();
  stopLobby(true);
  cleanupDance();
  cleanupSled();
  sled.state = "idle";
  cleanupHide();
  hide.state = "idle";
  clearTimeout(fish.waitTimer); clearTimeout(fish.biteTimer);
  fish.state = "idle";
  race.countdowns.forEach(clearTimeout); race.countdowns = [];
  if (race.tick) { clearInterval(race.tick); race.tick = null; }
  race.state = "idle";
  cleanupCatch();
  catchGame.state = "idle";
  cleanupMemory();
  memory.state = "idle";
  cleanupCar();
  carGame.state = "idle";
  cleanupSky();
  skyGame.state = "idle";
  cleanupMuffin();
  muffinGame.state = "idle";
  cleanupPetRace();
  petRace.state = "idle";
  $("#minigame").classList.remove("memory-open", "car-open", "sky-open");
  mgOpen = null;
  me.activity = "";
  $("#minigame").classList.remove("show");
  /* De vuelta a la zona donde estabas antes de jugar */
  if (mgReturnZone && mgReturnZone !== me.zone) setZone(mgReturnZone, true, mgReturnHost);
  else netSendPresence();
  mgReturnZone = null;
  mgReturnHost = null;
  hideFromPhone("minigame", keepPhone);
  if (keepPhone !== true) $("#menuBtn").focus();
  maybeShowLevelUp();
}
function mgSpace() {
  if (mgOpen === "fish") {
    if (fish.state === "waiting" || fish.state === "bite") fishTap();
    else if (fish.state === "idle" || fish.state === "result") fishCast();
  } else if (mgOpen === "race") {
    if (race.state === "running") raceTap();
    else raceMainButton();
  } else if (mgOpen === "catch") {
    if (catchGame.state === "idle" || catchGame.state === "finished") startCatch();
  } else if (mgOpen === "memory") {
    if (memory.state === "finished") memoryMainButton();
  } else if (mgOpen === "dance") {
    if (dance.state === "finished") danceMainButton();
  } else if (mgOpen === "sled") {
    sledMainButton();
  } else if (mgOpen === "hide") {
    if (hide.state === "finished" || hide.mode === "lobby") hideMainButton();
  } else if (mgOpen === "car") {
    if (carGame.state === "running") carJump();
    else carMainButton();
  } else if (mgOpen === "sky") {
    skyMainButton();
  } else if (mgOpen === "muffin") {
    muffinMainButton();
  } else if (mgOpen === "petrace") {
    petRaceMainButton();
  }
}


/* Render en canvas: arena cenital con el aspecto de cada mundo hundido.
   Errantes con capa y arma propia, Guardianes imponentes con silueta por
   Guardián y criaturas del Vacío por tipo. Sin imágenes externas y con
   pocos shadowBlur para cuidar el rendimiento en móvil. */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};
  var CFG = AV.CONFIG;

  var canvas = null, ctx = null, viewW = 0, viewH = 0, dpr = 1;
  var decor = [];
  var farDecor = [];   /* siluetas lejanas con parallax suave */
  var bossColors = null;
  /* Mundo que se está mirando (menú/mundos) y Errante del menú. */
  var menuWorld = null, menuCharacter = null, menuAspect = null, menuAura = null;
  /* Cámara suave v0.12.0: persigue al Errante con adelanto en la
     dirección de movimiento, sin tirones ni mareo. */
  var camSmoothX = null, camSmoothY = null, lastDrawTime = 0;
  /* Calidad adaptativa v0.17.0: main observa cada frame de partida;
     si la fluidez cae de forma sostenida se recorta resolución y
     partículas (ver utils.createAdaptiveQuality). Lo visible en CSS
     no cambia: enemigos, daño y avisos se quedan igual. */
  var quality = AV.utils.createAdaptiveQuality(CFG.qualityTiers);
  function getQuality() {
    var q = quality.current();
    q.dpr = dpr;
    q.canvasWidth = canvas ? canvas.width : 0;
    q.canvasHeight = canvas ? canvas.height : 0;
    return q;
  }
  function observeFrame(intervalMs, workMs) {
    if (!quality.observe(intervalMs, workMs)) return false;
    resize();
    return true;
  }
  function setPalette(world) { menuWorld = world || null; }
  /* Errante del fondo del menú con su aspecto de rama (si la tiene).
     El menú Errantes usa SVG default y nunca pasa por aquí. */
  function setMenuCharacter(character, aspect, aura) {
    menuCharacter = character;
    menuAspect = aspect || null;
    menuAura = aura || null;
  }
  function getViewport() { return { width: viewW, height: viewH }; }

  /* Movimiento reducido del sistema: sin zoom/vibración de esquiva ni
     líneas de velocidad, y estelas más discretas. */
  function reducedMotion() {
    return !!(root.matchMedia &&
      root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* Identidad visual única de la fusión llevada: sustituye a los
     efectos visuales de sus dos componentes. */
  function fusionVisual(run) {
    var st = run && run.stats ? run.stats : {};
    if (st.fusionStorm) return 'tormenta-fragmentos';
    if (st.fusionCorona) return 'corona-detonante';
    if (st.fusionJuicio) return 'juicio-vacio';
    if (st.fusionDanza) return 'danza-marea';
    if (st.fusionCorazon) return 'corazon-eterno';
    if (st.fusionCorriente) return 'corriente-abisal';
    if (st.fusionHorizonte) return 'horizonte-helado';
    if (st.fusionFiebre) return 'fiebre-vacio';
    if (st.fusionCoraza) return 'coraza-voraz';
    if (st.fusionEcoHambriento) return 'eco-hambriento';
    return null;
  }

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    /* Decoración fija del suelo: ruinas, raíces, cristales o grietas
       según el mundo (se interpreta al dibujar). */
    var rng = AV.utils.makeRng(987654);
    decor = [];
    for (var i = 0; i < 200; i++) {
      var a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * (CFG.arenaRadius + 420);
      decor.push({
        x: Math.cos(a) * d, y: Math.sin(a) * d,
        r: 1 + rng() * 3.2, hue: rng(), rot: rng() * Math.PI * 2,
        kind: Math.floor(rng() * 6), size: 0.7 + rng() * 1.1
      });
    }
    /* Capa lejana: hitos emblemáticos de cada mundo (faro, raíces,
       torres, anillos) que se mueven despacio tras la arena. */
    farDecor = [];
    for (var f = 0; f < 30; f++) {
      var fa = (f / 30) * Math.PI * 2 + rng() * 0.16;
      var fd = 1050 + rng() * 1500;
      farDecor.push({
        x: Math.cos(fa) * fd, y: Math.sin(fa) * fd,
        hue: rng(), kind: Math.floor(rng() * 3), size: 0.9 + rng() * 1.5
      });
    }
    resize();
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(root.devicePixelRatio || 1, quality.current().dprCap);
    /* Tamaño CSS real del canvas (ocupa toda la app): así el dibujo, el
       HUD y lo visible coinciden en cualquier dispositivo, también con
       la barra del navegador de Safari mostrando/ocultándose, donde
       innerWidth/innerHeight no siempre es lo que se ve. */
    viewW = canvas.clientWidth || root.innerWidth;
    viewH = canvas.clientHeight || root.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
  }

  /* ---------- Fondo temático por mundo ---------- */
  function drawDecorItem(d, sx, sy, time, world) {
    var pal = world.palette;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(d.rot);
    var s = d.size;
    if (d.kind === 4) { /* mancha del suelo propia del mundo */
      var patch = { ceniza: 'rgba(251,146,60,0.07)', jardin: 'rgba(52,211,153,0.08)',
        cristal: 'rgba(103,232,249,0.08)', forja: 'rgba(249,115,22,0.09)',
        corazon: 'rgba(244,63,94,0.08)' }[world.id];
      ctx.fillStyle = patch;
      ctx.beginPath(); ctx.ellipse(0, 0, 46 * s, 30 * s, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pal.borderSoft; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 46 * s, 30 * s, 0.4, 0.3, Math.PI * 1.25); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();
      return;
    }
    if (d.kind === 5) { /* grieta / raíz / faceta ramificada */
      var crack = { ceniza: 'rgba(251,191,36,0.4)', jardin: 'rgba(74,222,128,0.42)',
        cristal: 'rgba(165,243,252,0.45)', forja: 'rgba(249,115,22,0.55)',
        corazon: 'rgba(251,113,133,0.5)' }[world.id];
      ctx.strokeStyle = crack; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-34 * s, 6 * s); ctx.lineTo(-14 * s, -4 * s); ctx.lineTo(2 * s, 5 * s);
      ctx.lineTo(20 * s, -6 * s); ctx.lineTo(36 * s, 2 * s);
      ctx.moveTo(2 * s, 5 * s); ctx.lineTo(8 * s, 20 * s);
      ctx.moveTo(-14 * s, -4 * s); ctx.lineTo(-20 * s, -18 * s);
      ctx.moveTo(20 * s, -6 * s); ctx.lineTo(28 * s, -18 * s);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (world.id === 'ceniza') {
      if (d.kind === 0) { /* columna rota de la costa */
        ctx.fillStyle = 'rgba(30,24,48,0.9)';
        ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 1.5;
        ctx.fillRect(-9 * s, -26 * s, 18 * s, 44 * s);
        ctx.strokeRect(-9 * s, -26 * s, 18 * s, 44 * s);
        ctx.fillRect(-13 * s, -32 * s, 26 * s, 8 * s);
        ctx.strokeStyle = 'rgba(251,146,60,0.5)';
        ctx.beginPath(); ctx.moveTo(-4 * s, -20 * s); ctx.lineTo(2 * s, -4 * s); ctx.lineTo(-3 * s, 12 * s); ctx.stroke();
      } else if (d.kind === 1) { /* cristal de sal */
        ctx.fillStyle = 'rgba(254,243,199,0.20)';
        ctx.strokeStyle = 'rgba(254,243,199,0.55)'; ctx.lineWidth = 1.2;
        for (var i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 9 * s, 10 * s); ctx.lineTo(i * 9 * s + 4 * s, -14 * s - Math.abs(i) * -4 * s);
          ctx.lineTo(i * 9 * s + 8 * s, 10 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      } else if (d.kind === 2) { /* roca con brasas */
        ctx.fillStyle = 'rgba(16,12,34,0.9)';
        ctx.beginPath();
        ctx.moveTo(-16 * s, 9 * s); ctx.lineTo(-6 * s, -12 * s); ctx.lineTo(12 * s, -7 * s); ctx.lineTo(16 * s, 9 * s);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(251,146,60,' + (0.5 + 0.3 * Math.sin(time * 2 + d.hue * 20)) + ')';
        ctx.beginPath(); ctx.arc(0, 0, 2.6 * s, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(7 * s, 4 * s, 1.7 * s, 0, Math.PI * 2); ctx.fill();
      } else { /* ceniza a la deriva */
        ctx.fillStyle = 'rgba(226,232,240,' + (0.10 + 0.08 * Math.sin(time + d.hue * 30)) + ')';
        ctx.beginPath(); ctx.arc(0, 0, d.r * 1.6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (world.id === 'jardin') {
      if (d.kind === 0) { /* nenúfar */
        ctx.fillStyle = 'rgba(22,101,52,0.75)';
        ctx.strokeStyle = 'rgba(74,222,128,0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 17 * s, 0.5, Math.PI * 2 - 0.5);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        if (d.hue > 0.6) {
          ctx.fillStyle = 'rgba(244,114,182,0.85)';
          ctx.beginPath(); ctx.arc(4 * s, -3 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
        }
      } else if (d.kind === 1) { /* raíz */
        ctx.strokeStyle = 'rgba(21,83,45,0.95)'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-26 * s, 10 * s);
        ctx.quadraticCurveTo(0, -14 * s, 26 * s, 6 * s); ctx.stroke();
        ctx.strokeStyle = 'rgba(52,211,153,0.35)'; ctx.lineWidth = 2 * s;
        ctx.beginPath(); ctx.moveTo(-26 * s, 7 * s);
        ctx.quadraticCurveTo(0, -17 * s, 26 * s, 3 * s); ctx.stroke();
      } else if (d.kind === 2) { /* juncos */
        ctx.strokeStyle = 'rgba(52,211,153,0.7)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        for (var j = -2; j <= 2; j++) {
          var sway = Math.sin(time * 1.4 + d.hue * 20 + j) * 3;
          ctx.beginPath(); ctx.moveTo(j * 6 * s, 12 * s);
          ctx.quadraticCurveTo(j * 6 * s + sway, -6 * s, j * 7 * s + sway * 1.6, -20 * s);
          ctx.stroke();
        }
      } else { /* esporas flotantes */
        ctx.fillStyle = 'rgba(190,242,100,' + (0.35 + 0.3 * Math.sin(time * 2.2 + d.hue * 24)) + ')';
        ctx.beginPath(); ctx.arc(0, Math.sin(time + d.hue * 10) * 4, 2.4 * s, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(9 * s, 6 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
      }
    } else if (world.id === 'cristal') {
      if (d.kind === 0) { /* fragmento de cristal */
        ctx.fillStyle = 'rgba(103,232,249,0.16)';
        ctx.strokeStyle = 'rgba(165,243,252,0.65)'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -30 * s); ctx.lineTo(11 * s, 8 * s); ctx.lineTo(0, 16 * s); ctx.lineTo(-11 * s, 8 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -30 * s); ctx.lineTo(0, 16 * s); ctx.stroke();
      } else if (d.kind === 1) { /* fractura del suelo */
        ctx.strokeStyle = 'rgba(129,140,248,0.55)'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-28 * s, 0); ctx.lineTo(-10 * s, -6 * s); ctx.lineTo(4 * s, 3 * s); ctx.lineTo(28 * s, -4 * s);
        ctx.moveTo(4 * s, 3 * s); ctx.lineTo(12 * s, 16 * s);
        ctx.moveTo(-10 * s, -6 * s); ctx.lineTo(-16 * s, -18 * s);
        ctx.stroke();
      } else if (d.kind === 2) { /* faceta espejo */
        ctx.fillStyle = 'rgba(224,242,254,0.10)';
        ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -18 * s); ctx.lineTo(16 * s, 0); ctx.lineTo(0, 18 * s); ctx.lineTo(-16 * s, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else { /* destello */
        var tw = 0.4 + 0.4 * Math.sin(time * 2.4 + d.hue * 26);
        ctx.strokeStyle = 'rgba(224,242,254,' + tw + ')'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-7 * s, 0); ctx.lineTo(7 * s, 0); ctx.moveTo(0, -7 * s); ctx.lineTo(0, 7 * s);
        ctx.stroke();
      }
    } else if (world.id === 'forja') {
      if (d.kind === 0) { /* yunque caído */ 
        ctx.fillStyle = 'rgba(41,37,36,0.95)';
        ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-22 * s, -8 * s); ctx.lineTo(10 * s, -8 * s);
        ctx.lineTo(24 * s, -2 * s); ctx.lineTo(8 * s, 2 * s);
        ctx.lineTo(8 * s, 10 * s); ctx.lineTo(14 * s, 16 * s);
        ctx.lineTo(-14 * s, 16 * s); ctx.lineTo(-8 * s, 10 * s);
        ctx.lineTo(-8 * s, 2 * s); ctx.lineTo(-22 * s, 2 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(251,146,60,' + (0.5 + 0.35 * Math.sin(time * 3 + d.hue * 18)) + ')';
        ctx.beginPath(); ctx.arc(-2 * s, -4 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
      } else if (d.kind === 1) { /* espadas clavadas */ 
        ctx.strokeStyle = 'rgba(226,232,240,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        [-10, 2, 13].forEach(function (ox, i) {
          ctx.beginPath();
          ctx.moveTo(ox * s, 16 * s);
          ctx.lineTo((ox + (i - 1) * 5) * s, -18 * s - i * 3 * s);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(251,191,36,0.85)';
          ctx.beginPath();
          ctx.moveTo((ox + (i - 1) * 5 - 6) * s, -12 * s - i * 3 * s);
          ctx.lineTo((ox + (i - 1) * 5 + 6) * s, -12 * s - i * 3 * s);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(226,232,240,0.75)';
        });
      } else if (d.kind === 2) { /* lingotes y escoria */ 
        ctx.fillStyle = 'rgba(68,64,60,0.95)';
        ctx.strokeStyle = 'rgba(251,146,60,0.5)'; ctx.lineWidth = 1.3;
        [[-14, 4], [0, -4], [13, 5]].forEach(function (pt) {
          ctx.beginPath();
          ctx.moveTo((pt[0] - 9) * s, (pt[1] + 6) * s);
          ctx.lineTo((pt[0] - 5) * s, (pt[1] - 5) * s);
          ctx.lineTo((pt[0] + 5) * s, (pt[1] - 5) * s);
          ctx.lineTo((pt[0] + 9) * s, (pt[1] + 6) * s);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        });
        ctx.fillStyle = 'rgba(249,115,22,' + (0.55 + 0.35 * Math.sin(time * 2.6 + d.hue * 22)) + ')';
        ctx.beginPath(); ctx.arc(0, -8 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
      } else { /* brasas que suben */ 
        ctx.fillStyle = 'rgba(251,146,60,' + (0.4 + 0.35 * Math.sin(time * 3.2 + d.hue * 26)) + ')';
        ctx.beginPath();
        ctx.arc(0, -((time * 14 + d.hue * 40) % 26) * s + 10 * s, 2.4 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath(); ctx.arc(9 * s, 4 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
      }
    } else { /* corazon */
      if (d.kind === 0) { /* roca flotante */
        var bob = Math.sin(time * 1.1 + d.hue * 18) * 4;
        ctx.translate(0, bob);
        ctx.fillStyle = 'rgba(26,6,20,0.95)';
        ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-15 * s, 4 * s); ctx.lineTo(-5 * s, -13 * s); ctx.lineTo(12 * s, -8 * s);
        ctx.lineTo(15 * s, 5 * s); ctx.lineTo(0, 13 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (d.kind === 1) { /* grieta que late */
        ctx.strokeStyle = 'rgba(244,63,94,' + (0.45 + 0.3 * Math.sin(time * 2.6 + d.hue * 20)) + ')';
        ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-30 * s, 0); ctx.lineTo(-12 * s, -7 * s); ctx.lineTo(2 * s, 4 * s); ctx.lineTo(30 * s, -3 * s);
        ctx.stroke();
      } else if (d.kind === 2) { /* fragmento de anillo */
        ctx.strokeStyle = 'rgba(192,132,252,0.55)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 20 * s, 0, Math.PI * 1.25); ctx.stroke();
        ctx.strokeStyle = 'rgba(244,63,94,0.4)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 27 * s, Math.PI * 0.4, Math.PI * 1.5); ctx.stroke();
      } else { /* estrella prisionera */
        var tw2 = 0.35 + 0.4 * Math.sin(time * 1.8 + d.hue * 30);
        ctx.fillStyle = 'rgba(254,249,195,' + tw2 + ')';
        ctx.beginPath(); ctx.arc(0, 0, d.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* Capa lejana con parallax: hitos de cada mundo tras la arena. */
  function drawFarItem(d, sx, sy, time, world) {
    var pal = world.palette;
    var s = d.size;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = 0.55;
    var sil = 'rgba(6,5,22,0.92)';
    if (world.id === 'ceniza') {
      if (d.kind === 0) { /* faro roto lejano con haz */
        ctx.fillStyle = sil; ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-26 * s, 90 * s); ctx.lineTo(-15 * s, -70 * s);
        ctx.lineTo(15 * s, -70 * s); ctx.lineTo(26 * s, 90 * s); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillRect(-19 * s, -96 * s, 38 * s, 26 * s); ctx.strokeRect(-19 * s, -96 * s, 38 * s, 26 * s);
        ctx.beginPath(); ctx.moveTo(-24 * s, -96 * s); ctx.lineTo(0, -122 * s); ctx.lineTo(24 * s, -96 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        var beamA = Math.sin(time * 0.35 + d.hue * 9) * 0.5;
        ctx.save(); ctx.translate(0, -83 * s); ctx.rotate(beamA);
        ctx.fillStyle = 'rgba(251,191,36,0.10)';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(240 * s, -34 * s); ctx.lineTo(240 * s, 34 * s);
        ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.fillStyle = 'rgba(253,224,71,0.9)';
        ctx.beginPath(); ctx.arc(0, -83 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
      } else if (d.kind === 1) { /* ruina con columnas */
        ctx.fillStyle = sil; ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 2;
        [-52, -18, 18, 52].forEach(function (ox, i) {
          var h = (i === 1 ? 62 : 96) * s;
          ctx.fillRect(ox * s - 9 * s, 80 * s - h, 18 * s, h);
          ctx.strokeRect(ox * s - 9 * s, 80 * s - h, 18 * s, h);
        });
        ctx.fillRect(-72 * s, -34 * s, 144 * s, 16 * s);
        ctx.strokeRect(-72 * s, -34 * s, 144 * s, 16 * s);
      } else { /* casco de barco náufrago */
        ctx.fillStyle = sil; ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-84 * s, 30 * s); ctx.quadraticCurveTo(0, 84 * s, 84 * s, 30 * s);
        ctx.lineTo(64 * s, 6 * s); ctx.lineTo(-64 * s, 6 * s); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 10 * s); ctx.lineTo(6 * s, -104 * s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(6 * s, -104 * s); ctx.lineTo(58 * s, -18 * s);
        ctx.lineTo(8 * s, -30 * s); ctx.closePath();
        ctx.fillStyle = 'rgba(30,24,48,0.8)'; ctx.fill(); ctx.stroke();
      }
    } else if (world.id === 'jardin') {
      if (d.kind === 0) { /* arco de raíces */
        ctx.strokeStyle = 'rgba(6,32,24,0.95)'; ctx.lineWidth = 20 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-92 * s, 92 * s);
        ctx.quadraticCurveTo(-70 * s, -96 * s, 6 * s, -104 * s);
        ctx.quadraticCurveTo(82 * s, -96 * s, 92 * s, 92 * s); ctx.stroke();
        ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-92 * s, 92 * s);
        ctx.quadraticCurveTo(-70 * s, -96 * s, 6 * s, -104 * s);
        ctx.quadraticCurveTo(82 * s, -96 * s, 92 * s, 92 * s); ctx.stroke();
        ctx.fillStyle = 'rgba(244,114,182,0.8)';
        [[-58, -72], [4, -102], [62, -66]].forEach(function (pt) {
          ctx.beginPath(); ctx.arc(pt[0] * s, pt[1] * s, 7 * s, 0, Math.PI * 2); ctx.fill();
        });
      } else if (d.kind === 1) { /* árbol ahogado */
        ctx.strokeStyle = 'rgba(6,32,24,0.95)'; ctx.lineWidth = 16 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 96 * s); ctx.quadraticCurveTo(8 * s, 0, 0, -62 * s); ctx.stroke();
        ctx.lineWidth = 9 * s;
        ctx.beginPath(); ctx.moveTo(2 * s, -30 * s); ctx.quadraticCurveTo(-56 * s, -72 * s, -84 * s, -58 * s);
        ctx.moveTo(2 * s, -44 * s); ctx.quadraticCurveTo(58 * s, -86 * s, 88 * s, -66 * s); ctx.stroke();
        ctx.fillStyle = 'rgba(10,64,44,0.85)';
        [[-70, -70, 44], [0, -96, 54], [72, -78, 46]].forEach(function (c) {
          ctx.beginPath(); ctx.arc(c[0] * s, c[1] * s, c[2] * s, 0, Math.PI * 2); ctx.fill();
        });
        ctx.strokeStyle = 'rgba(74,222,128,0.4)'; ctx.lineWidth = 2.4;
        [-52, -16, 24, 58].forEach(function (ox, i) {
          var sway = Math.sin(time * 1.2 + d.hue * 14 + i) * 6 * s;
          ctx.beginPath(); ctx.moveTo(ox * s, -56 * s);
          ctx.quadraticCurveTo(ox * s + sway, -8 * s, ox * s + sway * 1.4, 34 * s); ctx.stroke();
        });
      } else { /* nenúfar gigante con flor */
        ctx.fillStyle = 'rgba(8,52,38,0.9)'; ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.arc(0, 0, 86 * s, 0.45, Math.PI * 2 - 0.45); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(244,114,182,0.9)';
        for (var i = 0; i < 6; i++) {
          var pa = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(pa) * 20 * s, -14 * s + Math.sin(pa) * 12 * s,
            17 * s, 9 * s, pa, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#fde68a';
        ctx.beginPath(); ctx.arc(0, -14 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
      }
    } else if (world.id === 'cristal') {
      if (d.kind === 0) { /* torre de cristal */
        ctx.fillStyle = 'rgba(8,24,54,0.92)'; ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-30 * s, 96 * s); ctx.lineTo(-14 * s, -88 * s); ctx.lineTo(0, -132 * s);
        ctx.lineTo(16 * s, -84 * s); ctx.lineTo(30 * s, 96 * s); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -132 * s); ctx.lineTo(0, 96 * s);
        ctx.moveTo(-20 * s, -20 * s); ctx.lineTo(20 * s, -34 * s);
        ctx.moveTo(-24 * s, 34 * s); ctx.lineTo(24 * s, 20 * s); ctx.stroke();
        ctx.fillStyle = 'rgba(165,243,252,0.85)';
        ctx.beginPath(); ctx.arc(0, -58 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
      } else if (d.kind === 1) { /* fragmentos flotantes */
        for (var k = 0; k < 5; k++) {
          var fx = (k - 2) * 44 * s, fy = Math.sin(time * 0.9 + d.hue * 12 + k * 1.7) * 12 * s - Math.abs(k - 2) * -18 * s;
          var fs = (1.15 - Math.abs(k - 2) * 0.22) * s;
          ctx.fillStyle = 'rgba(14,44,92,0.9)'; ctx.strokeStyle = 'rgba(165,243,252,0.38)'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fx, fy - 52 * fs); ctx.lineTo(fx + 20 * fs, fy + 18 * fs);
          ctx.lineTo(fx, fy + 34 * fs); ctx.lineTo(fx - 20 * fs, fy + 18 * fs);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      } else { /* arco de espejos roto */
        ctx.strokeStyle = 'rgba(10,32,72,0.95)'; ctx.lineWidth = 15 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 66 * s, 96 * s, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 66 * s, 96 * s, Math.PI * 1.86, Math.PI * 2.02); ctx.stroke();
        ctx.strokeStyle = 'rgba(165,243,252,0.6)'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 66 * s, 96 * s, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
        ctx.fillStyle = 'rgba(224,242,254,0.8)';
        [[-66, -8], [0, -32], [78, 22]].forEach(function (pt) {
          ctx.save(); ctx.translate(pt[0] * s, pt[1] * s); ctx.rotate(0.6);
          ctx.fillRect(-4 * s, -15 * s, 8 * s, 30 * s); ctx.restore();
        });
      }
    } else if (world.id === 'forja') {
      if (d.kind === 0) { /* chimenea de la fragua con humo y brasas */
        ctx.fillStyle = sil; ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-34 * s, 96 * s); ctx.lineTo(-20 * s, -84 * s);
        ctx.lineTo(20 * s, -84 * s); ctx.lineTo(34 * s, 96 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillRect(-28 * s, -102 * s, 56 * s, 20 * s);
        ctx.strokeRect(-28 * s, -102 * s, 56 * s, 20 * s);
        for (var sm = 0; sm < 4; sm++) {
          var rise = ((time * 22 + sm * 34 + d.hue * 60) % 120) * s;
          ctx.fillStyle = 'rgba(120,113,108,' + (0.4 - rise / (320 * s)) + ')';
          ctx.beginPath();
          ctx.arc(Math.sin(time + sm * 2 + d.hue * 9) * 16 * s,
            -112 * s - rise, (13 + sm * 5) * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(251,146,60,' + (0.7 + 0.3 * Math.sin(time * 4 + d.hue * 14)) + ')';
        ctx.beginPath(); ctx.arc(0, -92 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(253,224,71,0.95)';
        ctx.beginPath(); ctx.arc(0, 58 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
      } else if (d.kind === 1) { /* grúa y yunque gigante */
        ctx.strokeStyle = 'rgba(41,37,36,0.95)'; ctx.lineWidth = 13 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-70 * s, 96 * s); ctx.lineTo(-70 * s, -78 * s);
        ctx.lineTo(74 * s, -78 * s); ctx.stroke();
        ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-70 * s, 96 * s); ctx.lineTo(-70 * s, -78 * s);
        ctx.lineTo(74 * s, -78 * s); ctx.stroke();
        var sway2 = Math.sin(time * 0.9 + d.hue * 11) * 12 * s;
        ctx.strokeStyle = 'rgba(214,211,209,0.8)'; ctx.lineWidth = 3.4 * s;
        ctx.beginPath(); ctx.moveTo(46 * s, -78 * s);
        ctx.lineTo(46 * s + sway2, 6 * s); ctx.stroke();
        ctx.fillStyle = sil; ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 2.2;
        ctx.save(); ctx.translate(46 * s + sway2, 22 * s);
        ctx.beginPath();
        ctx.moveTo(-52 * s, -12 * s); ctx.lineTo(24 * s, -12 * s);
        ctx.lineTo(56 * s, 0); ctx.lineTo(20 * s, 10 * s);
        ctx.lineTo(20 * s, 30 * s); ctx.lineTo(34 * s, 44 * s);
        ctx.lineTo(-34 * s, 44 * s); ctx.lineTo(-20 * s, 30 * s);
        ctx.lineTo(-20 * s, 10 * s); ctx.lineTo(-52 * s, 4 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else { /* arco de espadas clavadas */
        ctx.strokeStyle = 'rgba(41,37,36,0.95)'; ctx.lineWidth = 15 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 72 * s, 98 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        ctx.strokeStyle = 'rgba(251,146,60,0.55)'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 72 * s, 98 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        [-62, -22, 22, 62].forEach(function (ox, i) {
          ctx.save(); ctx.translate(ox * s, (34 - Math.abs(ox) * 0.35) * s);
          ctx.rotate((i - 1.5) * 0.16);
          ctx.fillStyle = 'rgba(226,232,240,0.85)';
          ctx.beginPath();
          ctx.moveTo(0, -64 * s); ctx.lineTo(7 * s, -18 * s);
          ctx.lineTo(4 * s, 34 * s); ctx.lineTo(-4 * s, 34 * s);
          ctx.lineTo(-7 * s, -18 * s); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(251,191,36,0.95)';
          ctx.fillRect(-17 * s, -20 * s, 34 * s, 7 * s);
          ctx.restore();
        });
        ctx.fillStyle = 'rgba(251,146,60,' + (0.65 + 0.3 * Math.sin(time * 3.4 + d.hue * 16)) + ')';
        ctx.beginPath(); ctx.arc(0, -38 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
      }
    } else { /* corazon */
      if (d.kind === 0) { /* anillos de acreción lejanos */
        ctx.save(); ctx.rotate(-0.32);
        for (var ring = 0; ring < 3; ring++) {
          ctx.strokeStyle = ring === 1 ? 'rgba(244,63,94,0.55)' : 'rgba(192,132,252,0.45)';
          ctx.lineWidth = (7 - ring * 1.6) * s;
          ctx.beginPath();
          ctx.ellipse(0, 0, (118 - ring * 26) * s, (42 - ring * 9) * s, 0,
            time * (0.22 - ring * 0.05) + ring, time * (0.22 - ring * 0.05) + ring + Math.PI * 1.5);
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(0, 0, 34 * s, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(253,224,71,0.8)'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, 34 * s, 0, Math.PI * 2); ctx.stroke();
      } else if (d.kind === 1) { /* rocas flotantes con grietas */
        [[-58, 18, 1], [6, -34, 1.35], [64, 26, 0.85]].forEach(function (rock, i) {
          var bob = Math.sin(time * 0.8 + d.hue * 16 + i * 2) * 9 * s;
          ctx.save(); ctx.translate(rock[0] * s, rock[1] * s + bob); ctx.scale(rock[2], rock[2]);
          ctx.fillStyle = 'rgba(24,5,20,0.95)'; ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-44 * s, 16 * s); ctx.lineTo(-16 * s, -34 * s); ctx.lineTo(30 * s, -24 * s);
          ctx.lineTo(46 * s, 14 * s); ctx.lineTo(4 * s, 40 * s); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(244,63,94,0.95)';
      ctx.lineWidth = 3; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(-18 * s, -8 * s); ctx.lineTo(2 * s, 6 * s); ctx.lineTo(22 * s, -6 * s); ctx.stroke();
          ctx.restore();
        });
      } else { /* jaula de estrellas lejana */
        ctx.strokeStyle = 'rgba(148,163,184,0.5)'; ctx.lineWidth = 4.5 * s;
        ctx.beginPath(); ctx.arc(0, 0, 84 * s, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 3.4 * s;
        [-52, -18, 18, 52].forEach(function (ox) {
          ctx.beginPath(); ctx.moveTo(ox * s, -66 * s); ctx.lineTo(ox * s, 66 * s); ctx.stroke();
        });
        ctx.fillStyle = 'rgba(254,249,195,0.95)';
        [[-34, -22], [26, -38], [8, 26], [48, 12], [-50, 30]].forEach(function (pt, i) {
          var tw = 0.55 + 0.45 * Math.sin(time * 2.4 + i * 1.9 + d.hue * 20);
          ctx.globalAlpha = 0.55 * tw;
          ctx.beginPath(); ctx.arc(pt[0] * s, pt[1] * s, 5.4 * s, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 0.55;
      }
    }
    ctx.restore();
  }

  /* Partículas ambientales propias de cada mundo (ceniza, esporas,
     destellos de cristal, estrellas a la deriva). */
  function drawAmbient(camX, camY, time, world) {
    var conf = {
      ceniza: { color: '251,191,36', speed: 14, rise: -9, size: 2.1 },
      jardin: { color: '190,242,100', speed: 9, rise: -13, size: 2.4 },
      cristal: { color: '165,243,252', speed: 7, rise: -5, size: 1.9 },
      forja: { color: '251,146,60', speed: 10, rise: -16, size: 2.2 },
      corazon: { color: '251,113,133', speed: 11, rise: -7, size: 2.0 }
    }[world.id];
    if (!conf) return;
    ctx.save();
    var ambientCount = Math.round(34 * quality.current().particleScale);
    for (var i = 0; i < ambientCount; i++) {
      var seedX = i * 197.3, seedY = i * 311.7;
      var x = ((seedX - camX * 0.55 + time * conf.speed) % (viewW + 60) + viewW + 60) % (viewW + 60) - 30;
      var y = ((seedY - camY * 0.55 + time * conf.rise) % (viewH + 60) + viewH + 60) % (viewH + 60) - 30;
      var tw = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(time * 2 + i * 2.3));
      ctx.fillStyle = 'rgba(' + conf.color + ',' + tw + ')';
      ctx.beginPath();
      ctx.arc(x + Math.sin(time * 0.9 + i) * 7, y, conf.size * (0.7 + (i % 3) * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* Ornamento del borde de la arena según el mundo. */
  function drawBorderOrnament(world, x, y, angle, time, i) {
    var pal = world.palette;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    if (world.id === 'ceniza') { /* cristales de sal con brasa */
      ctx.fillStyle = 'rgba(254,243,199,0.5)';
      ctx.strokeStyle = 'rgba(254,243,199,0.8)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(0, -22); ctx.lineTo(8, 8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(251,146,60,' + (0.55 + 0.35 * Math.sin(time * 3 + i)) + ')';
      ctx.beginPath(); ctx.arc(0, 2, 3, 0, Math.PI * 2); ctx.fill();
    } else if (world.id === 'jardin') { /* brote con flor */
      ctx.strokeStyle = 'rgba(52,211,153,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(3, -6, 0, -18); ctx.stroke();
      ctx.fillStyle = 'rgba(74,222,128,0.85)';
      ctx.beginPath(); ctx.ellipse(-8, -8, 9, 4.5, -0.7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, -13, 9, 4.5, 0.7, 0, Math.PI * 2); ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = 'rgba(244,114,182,0.95)';
        ctx.beginPath(); ctx.arc(0, -21, 5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (world.id === 'cristal') { /* fragmento de cristal */
      ctx.fillStyle = 'rgba(103,232,249,0.4)';
      ctx.strokeStyle = 'rgba(165,243,252,0.9)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(9, 4); ctx.lineTo(0, 12); ctx.lineTo(-9, 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 12); ctx.stroke();
    } else if (world.id === 'forja') { /* hoja de espada con brasa */
      ctx.fillStyle = 'rgba(226,232,240,0.8)';
      ctx.strokeStyle = 'rgba(251,191,36,0.9)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -27); ctx.lineTo(5, -8); ctx.lineTo(3, 8);
      ctx.lineTo(-3, 8); ctx.lineTo(-5, -8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(251,191,36,0.95)';
      ctx.fillRect(-10, 6, 20, 4);
      ctx.fillStyle = 'rgba(249,115,22,' + (0.6 + 0.35 * Math.sin(time * 3.2 + i)) + ')';
      ctx.beginPath(); ctx.arc(0, -12, 3, 0, Math.PI * 2); ctx.fill();
    } else { /* eslabón de cadena con estrella prisionera */
      ctx.strokeStyle = 'rgba(148,163,184,0.85)'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(0, -4, 8, 13, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(254,249,195,' + (0.6 + 0.4 * Math.sin(time * 2.6 + i * 1.4)) + ')';
      ctx.beginPath(); ctx.arc(0, -4, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawBackground(camX, camY, time, world) {
    var pal = world.palette;
    var grad = ctx.createRadialGradient(viewW / 2, viewH / 2, 60, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.78);
    grad.addColorStop(0, pal.bg1);
    grad.addColorStop(0.55, pal.bg2);
    grad.addColorStop(1, pal.bg3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    /* Capa lejana con parallax suave */
    var centerX = camX + viewW / 2, centerY = camY + viewH / 2;
    farDecor.forEach(function (d) {
      var sx = viewW / 2 + (d.x - centerX) * 0.38;
      var sy = viewH / 2 + (d.y - centerY) * 0.38;
      if (sx < -260 || sy < -260 || sx > viewW + 260 || sy > viewH + 260) return;
      drawFarItem(d, sx, sy, time, world);
    });

    /* Motivo central de la arena */
    var cx = -camX, cy = -camY;
    if (cx > -560 && cy > -560 && cx < viewW + 560 && cy < viewH + 560) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = pal.borderSoft;
      if (world.id === 'corazon') {
        for (var k = 0; k < 3; k++) {
          ctx.lineWidth = 3 - k * 0.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, 150 + k * 85, (150 + k * 85) * 0.42, -0.35,
            time * (0.25 - k * 0.06), time * (0.25 - k * 0.06) + Math.PI * 1.45);
          ctx.stroke();
        }
        ctx.save(); ctx.rotate(-0.35);
        ctx.strokeStyle = 'rgba(251,191,36,0.5)'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.ellipse(0, 0, 104, 38, 0, time * 0.7, time * 0.7 + Math.PI * 1.35); ctx.stroke();
        ctx.strokeStyle = 'rgba(244,114,182,0.45)';
        ctx.beginPath(); ctx.ellipse(0, 0, 126, 47, 0, -time * 0.5, -time * 0.5 + Math.PI * 1.2); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(253,224,71,0.75)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(244,63,94,0.55)';
        ctx.beginPath(); ctx.arc(0, 0, 70, time * 0.9, time * 0.9 + Math.PI * 1.4); ctx.stroke();
      } else if (world.id === 'jardin') {
        ctx.fillStyle = 'rgba(4,47,46,0.55)';
        ctx.beginPath(); ctx.ellipse(0, 0, 300, 205, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(0, 0, 300, 205, 0.2, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 0, 205, 138, 0.2, time * 0.12, time * 0.12 + Math.PI * 1.5); ctx.stroke();
        /* Raíces que cruzan el estanque y nenúfares */
        ctx.strokeStyle = 'rgba(21,83,45,0.8)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-300, 60); ctx.quadraticCurveTo(-90, -30, 120, 26);
        ctx.quadraticCurveTo(220, 52, 300, 8); ctx.stroke();
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(-220, -120); ctx.quadraticCurveTo(0, -40, 240, -110); ctx.stroke();
        [[-150, -70], [90, 92], [190, -40], [-60, 120]].forEach(function (pt, i) {
          ctx.fillStyle = 'rgba(22,101,52,0.8)';
          ctx.beginPath(); ctx.moveTo(pt[0], pt[1]);
          ctx.arc(pt[0], pt[1], 34 - i * 4, 0.5, Math.PI * 2 - 0.5); ctx.closePath(); ctx.fill();
          if (i % 2 === 0) {
            ctx.fillStyle = 'rgba(244,114,182,0.9)';
            ctx.beginPath(); ctx.arc(pt[0] + 8, pt[1] - 6, 7, 0, Math.PI * 2); ctx.fill();
          }
        });
      } else if (world.id === 'cristal') {
        ctx.lineWidth = 2;
        for (var m = 0; m < 3; m++) {
          ctx.save();
          ctx.rotate(m * Math.PI / 3 + Math.sin(time * 0.2) * 0.03);
          ctx.strokeRect(-190 + m * 38, -190 + m * 38, 380 - m * 76, 380 - m * 76);
          ctx.restore();
        }
        /* Prisma central que refracta */
        ctx.save(); ctx.rotate(time * 0.14);
        ctx.fillStyle = 'rgba(103,232,249,0.14)';
        ctx.strokeStyle = 'rgba(165,243,252,0.65)'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(52, 58); ctx.lineTo(-52, 58);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(0, 58); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(224,242,254,0.9)';
        ctx.beginPath(); ctx.arc(0, 0, 7 + Math.sin(time * 3) * 1.6, 0, Math.PI * 2); ctx.fill();
      } else if (world.id === 'forja') {
        /* Fragua central: anillos de escoria, yunque y brasas vivas */
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 175, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 272, time * 0.08, time * 0.08 + Math.PI * 1.45); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 368, -time * 0.06, -time * 0.06 + Math.PI * 1.2); ctx.stroke();
        ctx.fillStyle = 'rgba(67,20,7,0.55)';
        ctx.beginPath(); ctx.ellipse(0, 0, 300, 210, 0.15, 0, Math.PI * 2); ctx.fill();
        for (var em = 0; em < 14; em++) {
          var ea = (em / 14) * Math.PI * 2 + time * 0.12;
          var er = 120 + (em % 4) * 58;
          ctx.fillStyle = 'rgba(251,146,60,' +
            (0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 3 + em * 1.9))) + ')';
          ctx.beginPath();
          ctx.arc(Math.cos(ea) * er, Math.sin(ea) * er * 0.72,
            3.4 + (em % 3), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.save(); ctx.scale(2.1, 2.1);
        ctx.fillStyle = 'rgba(41,37,36,0.95)';
        ctx.strokeStyle = pal.borderSoft; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-52, -14); ctx.lineTo(24, -14); ctx.lineTo(58, -2);
        ctx.lineTo(20, 8); ctx.lineTo(20, 28); ctx.lineTo(34, 42);
        ctx.lineTo(-34, 42); ctx.lineTo(-20, 28); ctx.lineTo(-20, 8);
        ctx.lineTo(-52, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(253,224,71,' + (0.75 + 0.25 * Math.sin(time * 4)) + ')';
        ctx.beginPath(); ctx.arc(-8, -30, 10 + Math.sin(time * 4) * 1.8, 0, Math.PI * 2); ctx.fill();
      } else { /* ceniza: base del faro, orilla y haz que barre */
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 170, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 265, time * 0.1, time * 0.1 + Math.PI * 1.4); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 360, -time * 0.07, -time * 0.07 + Math.PI * 1.2); ctx.stroke();
        ctx.save(); ctx.rotate(time * 0.22);
        ctx.fillStyle = 'rgba(251,191,36,0.07)';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(430, -66); ctx.lineTo(430, 66);
        ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(30,24,48,0.9)';
        ctx.strokeStyle = pal.borderSoft;
        ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(251,191,36,0.16)';
        ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(253,224,71,0.9)';
        ctx.beginPath(); ctx.arc(0, 0, 9 + Math.sin(time * 2.6) * 1.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    /* Decoración del suelo. En calidad baja se pinta la mitad:
       es decoración, nunca información de juego. */
    var decorStep = quality.current().tier >= 2 ? 2 : 1;
    decor.forEach(function (d, di) {
      if (di % decorStep !== 0) return;
      var sx = d.x - camX, sy = d.y - camY;
      if (sx < -80 || sy < -80 || sx > viewW + 80 || sy > viewH + 80) return;
      drawDecorItem(d, sx, sy, time, world);
    });

    drawAmbient(camX, camY, time, world);

    /* Borde de la arena: anillo temático con ornamentos del mundo */
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = pal.borderSoft;
    ctx.lineWidth = 16;
    ctx.beginPath(); ctx.arc(0, 0, CFG.arenaRadius + 14, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = pal.border;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 4;
    ctx.shadowColor = pal.border; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(0, 0, CFG.arenaRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 3;
    for (var i = 0; i < 48; i++) {
      var a = (i / 48) * Math.PI * 2;
      var ox = Math.cos(a) * CFG.arenaRadius, oy = Math.sin(a) * CFG.arenaRadius;
      if (cx + ox < -60 || cy + oy < -60 || cx + ox > viewW + 60 || cy + oy > viewH + 60) continue;
      if (i % 2 === 0) {
        drawBorderOrnament(world, ox, oy, a, time, i);
      } else {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (CFG.arenaRadius - 12), Math.sin(a) * (CFG.arenaRadius - 12));
        ctx.lineTo(Math.cos(a) * (CFG.arenaRadius + 8), Math.sin(a) * (CFG.arenaRadius + 8));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawGem(g, camX, camY, time) {
    var sx = g.x - camX, sy = g.y - camY + Math.sin(time * 4 + g.t) * 2;
    var r = g.value >= 8 ? 10 : (g.value >= 3 ? 8 : 6);
    ctx.save();
    ctx.translate(sx, sy); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = g.value >= 8 ? '#fbbf24' : '#22d3ee';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
    ctx.fillRect(-r / 1.5, -r / 1.5, r * 1.34, r * 1.34);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-r / 3.4, -r / 3.4, r / 1.7, r / 1.7);
    ctx.restore();
  }

  /* ---------- Guardianes: cada uno se parece a su nombre ----------
     Silueta y rasgos inconfundibles por Guardián, coherentes en partida,
     en la tarjeta de presentación y en el retrato del Bestiario (ui.js).
     Todo en canvas, grande e imponente, sin imágenes externas. */

  function poly(pts, fill, stroke, lw) {
    ctx.beginPath();
    pts.forEach(function (pt, i) { if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]); });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2.4; ctx.stroke(); }
  }
  function circ(x, y, rad, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2.4; ctx.stroke(); }
  }
  function ell(x, y, rx, ry, rot, fill, stroke, lw) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2.4; ctx.stroke(); }
  }
  function line(pts, color, lw) {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(function (pt, i) { if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]); });
    ctx.stroke();
  }
  function glowEye(x, y, rad, color) {
    circ(x, y, rad, '#0b0618');
    circ(x, y, rad * 0.72, color);
    ell(x, y, rad * 0.2, rad * 0.46, 0, '#12081f');
    circ(x - rad * 0.24, y - rad * 0.28, rad * 0.16, 'rgba(255,255,255,0.95)');
  }
  /* Manto imponente compartido por los Guardianes humanoides. */
  function mantle(r, color, dark, width) {
    var w = width || 0.92;
    var grad = ctx.createLinearGradient(0, -r * 1.05, 0, r * 1.3);
    grad.addColorStop(0, color);
    grad.addColorStop(0.34, dark);
    grad.addColorStop(1, 'rgba(4,4,16,0.98)');
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.02);
    ctx.quadraticCurveTo(r * w, -r * 0.82, r * w * 0.94, r * 0.22);
    ctx.lineTo(r * (w + 0.18), r * 1.22);
    ctx.lineTo(r * 0.56, r * 0.94);
    ctx.lineTo(r * 0.22, r * 1.3);
    ctx.lineTo(0, r * 1.0);
    ctx.lineTo(-r * 0.22, r * 1.3);
    ctx.lineTo(-r * 0.56, r * 0.94);
    ctx.lineTo(-r * (w + 0.18), r * 1.22);
    ctx.lineTo(-r * w * 0.94, r * 0.22);
    ctx.quadraticCurveTo(-r * w, -r * 0.82, 0, -r * 1.02);
    ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.2; ctx.stroke();
  }
  function crown(r, color, y, scale) {
    var s = scale || 1, yy = y == null ? -r * 0.98 : y;
    poly([[-r * 0.52 * s, yy], [-r * 0.6 * s, yy - r * 0.5 * s], [-r * 0.28 * s, yy - r * 0.24 * s],
      [0, yy - r * 0.66 * s], [r * 0.28 * s, yy - r * 0.24 * s], [r * 0.6 * s, yy - r * 0.5 * s],
      [r * 0.52 * s, yy]], color, 'rgba(255,255,255,0.6)', 2);
    circ(0, yy - r * 0.14 * s, r * 0.09 * s, '#fff7ed');
  }
  function tentacleSet(r, color, time, wobble, count, len) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3.5, r * 0.12);
    ctx.lineCap = 'round';
    for (var i = 0; i < count; i++) {
      var side = i % 2 === 0 ? -1 : 1;
      var baseY = -r * 0.05 + Math.floor(i / 2) * r * 0.4;
      var wave = Math.sin(time * 3 + wobble + i * 1.7) * r * 0.24;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.7, baseY);
      ctx.quadraticCurveTo(side * r * (0.7 + len * 0.55), baseY + wave,
        side * r * (0.7 + len), baseY + r * 0.42 + wave * 0.5);
      ctx.stroke();
    }
  }
  function branchAntlers(r, color, leafColor, time) {
    [-1, 1].forEach(function (side) {
      line([[side * r * 0.3, -r * 0.78], [side * r * 0.72, -r * 1.18], [side * r * 0.92, -r * 1.56]], color, Math.max(3.5, r * 0.1));
      line([[side * r * 0.58, -r * 1.06], [side * r * 1.04, -r * 1.14]], color, Math.max(3, r * 0.08));
      line([[side * r * 0.76, -r * 1.3], [side * r * 1.16, -r * 1.34]], color, Math.max(3, r * 0.07));
      line([[side * r * 0.44, -r * 0.94], [side * r * 0.4, -r * 1.34]], color, Math.max(3, r * 0.07));
      if (leafColor) {
        ell(side * r * 0.95, -r * 1.58, r * 0.16, r * 0.08, side * 0.7, leafColor);
        ell(side * r * 1.18, -r * 1.36, r * 0.14, r * 0.07, side * 0.4, leafColor);
        ell(side * r * 0.4, -r * 1.38, r * 0.13, r * 0.07, side * -0.5, leafColor);
      }
    });
  }
  function mawTeeth(cx, cy, rx, ry, count, size, rot) {
    ctx.fillStyle = '#f8fafc';
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + (rot || 0);
      var tx = cx + Math.cos(a) * rx, ty = cy + Math.sin(a) * ry;
      var inw = Math.atan2(cy - ty, cx - tx);
      poly([[tx - Math.sin(a) * size * 0.55, ty + Math.cos(a) * size * 0.55],
        [tx + Math.cos(inw) * size, ty + Math.sin(inw) * size],
        [tx + Math.sin(a) * size * 0.55, ty - Math.cos(a) * size * 0.55]], '#f8fafc');
    }
  }
  function crystalShard(x, y, len, wid, rot, fill, stroke) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    poly([[0, -len], [wid, len * 0.35], [0, len * 0.62], [-wid, len * 0.35]], fill, stroke, 2);
    line([[0, -len], [0, len * 0.62]], stroke, 1.6);
    ctx.restore();
  }
  function blackHoleCore(r, time, scale) {
    var s = scale || 1;
    ctx.save(); ctx.rotate(-0.3);
    ctx.strokeStyle = 'rgba(251,191,36,0.9)'; ctx.lineWidth = r * 0.11 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.02 * s, r * 0.36 * s, 0, time * 1.5, time * 1.5 + Math.PI * 1.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(244,114,182,0.85)';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.02 * s, r * 0.36 * s, 0, time * 1.5 + Math.PI, time * 1.5 + Math.PI * 2.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(103,232,249,0.6)'; ctx.lineWidth = r * 0.07 * s;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.28 * s, r * 0.46 * s, 0, -time * 1.1, -time * 1.1 + Math.PI * 1.15); ctx.stroke();
    ctx.restore();
    circ(0, 0, r * 0.52 * s, '#000');
    ctx.strokeStyle = 'rgba(253,224,71,0.95)'; ctx.lineWidth = Math.max(2.5, r * 0.055 * s);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.52 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1.6, r * 0.03 * s);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.58 * s, time * 2.2, time * 2.2 + Math.PI * 1.25); ctx.stroke();
  }

  /* Arte por Guardián: (r, time, color, dark, A, e) — A tiñe acentos en flash. */
  var BOSS_ART = {
    /* Vigía de Sal: faro roto de sal cristalizada con ojo-linterna. */
    'vigia-sal': function (r, time, color, dark, A, e) {
      var beam = Math.sin(time * 0.85) * 0.75;
      ctx.save(); ctx.rotate(beam);
      ctx.fillStyle = 'rgba(251,191,36,0.15)';
      poly([[0, -r * 1.18], [r * 3.1, -r * 1.85], [r * 3.1, -r * 0.5]], 'rgba(251,191,36,0.15)');
      ctx.restore();
      /* Base de roca y sal */
      poly([[-r * 1.05, r * 1.28], [-r * 0.72, r * 0.72], [r * 0.72, r * 0.72], [r * 1.05, r * 1.28]],
        A('#292040'), 'rgba(255,255,255,0.4)', 2);
      crystalShard(-r * 0.92, r * 0.95, r * 0.5, r * 0.17, -0.35, A('rgba(254,243,199,0.75)'), A('#fde68a'));
      crystalShard(r * 0.94, r * 1.0, r * 0.42, r * 0.15, 0.4, A('rgba(254,243,199,0.7)'), A('#fde68a'));
      crystalShard(-r * 0.6, r * 1.12, r * 0.34, r * 0.12, -0.15, A('rgba(254,243,199,0.6)'), A('#fde68a'));
      /* Torre de sal con bandas y grietas */
      var tower = ctx.createLinearGradient(-r * 0.5, 0, r * 0.5, 0);
      tower.addColorStop(0, A('#fef3c7')); tower.addColorStop(0.5, color); tower.addColorStop(1, A('#92400e'));
      poly([[-r * 0.58, r * 0.85], [-r * 0.4, -r * 0.78], [r * 0.4, -r * 0.78], [r * 0.58, r * 0.85]],
        tower, 'rgba(255,255,255,0.75)', 2.6);
      ctx.fillStyle = A('rgba(120,53,15,0.85)');
      ctx.fillRect(-r * 0.5, -r * 0.34, r * 1.0, r * 0.2);
      ctx.fillRect(-r * 0.55, r * 0.26, r * 1.1, r * 0.2);
      line([[-r * 0.18, -r * 0.72], [-r * 0.05, -r * 0.4], [-r * 0.2, -r * 0.05], [-r * 0.02, r * 0.3]],
        'rgba(69,26,3,0.8)', Math.max(2, r * 0.045));
      line([[r * 0.26, -r * 0.1], [r * 0.16, r * 0.22], [r * 0.3, r * 0.55]],
        'rgba(69,26,3,0.7)', Math.max(2, r * 0.04));
      /* Puerta y ventana */
      poly([[-r * 0.17, r * 0.85], [-r * 0.17, r * 0.48], [0, r * 0.34], [r * 0.17, r * 0.48], [r * 0.17, r * 0.85]],
        '#12081f', A('#fbbf24'), 2.2);
      circ(r * 0.24, -r * 0.52, r * 0.09, '#fde68a');
      /* Linterna-ojo rota */
      ctx.fillStyle = A('#451a03');
      ctx.fillRect(-r * 0.46, -r * 0.92, r * 0.92, r * 0.16);
      poly([[-r * 0.34, -r * 0.92], [-r * 0.34, -r * 1.42], [r * 0.34, -r * 1.42], [r * 0.34, -r * 0.92]],
        'rgba(12,8,28,0.95)', color, 3);
      poly([[-r * 0.48, -r * 1.42], [r * 0.05, -r * 1.78], [r * 0.3, -r * 1.56], [r * 0.48, -r * 1.42]],
        A('#78350f'), 'rgba(255,255,255,0.5)', 2);
      glowEye(0, -r * 1.17, r * 0.27, '#fbbf24');
      line([[-r * 0.34, -r * 1.42], [-r * 0.12, -r * 1.2], [-r * 0.3, -r * 0.98]], 'rgba(255,255,255,0.75)', 2);
    },

    /* Capitán Ahogado: sombrero, barba de algas y ancla. */
    'capitan-ahogado': function (r, time, color, dark, A, e) {
      tentacleSet(r, A('rgba(20,83,45,0.9)'), time, e.wobble, 6, 0.72);
      mantle(r, color, dark, 0.95);
      /* Casaca con botones dorados */
      line([[0, -r * 0.42], [0, r * 0.85]], A('#fbbf24'), Math.max(2.5, r * 0.05));
      [-0.16, 0.1, 0.36, 0.62].forEach(function (yy) {
        circ(-r * 0.14, r * yy, r * 0.055, A('#fde68a'));
        circ(r * 0.14, r * yy, r * 0.055, A('#fde68a'));
      });
      /* Charreteras */
      ell(-r * 0.78, -r * 0.62, r * 0.3, r * 0.16, -0.5, A('#f59e0b'), 'rgba(255,255,255,0.5)', 2);
      ell(r * 0.78, -r * 0.62, r * 0.3, r * 0.16, 0.5, A('#f59e0b'), 'rgba(255,255,255,0.5)', 2);
      /* Ancla a su derecha */
      ctx.save(); ctx.translate(r * 1.08, r * 0.28); ctx.rotate(0.22 + Math.sin(time * 1.6) * 0.05);
      ctx.strokeStyle = A('#cbd5e1'); ctx.lineWidth = Math.max(4, r * 0.11); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -r * 0.72, r * 0.17, 0, Math.PI * 2); ctx.stroke();
      line([[0, -r * 0.55], [0, r * 0.72]], A('#cbd5e1'), Math.max(4, r * 0.11));
      line([[-r * 0.34, -r * 0.3], [r * 0.34, -r * 0.3]], A('#94a3b8'), Math.max(3.5, r * 0.09));
      ctx.beginPath(); ctx.arc(0, r * 0.3, r * 0.52, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
      poly([[-r * 0.52, r * 0.44], [-r * 0.78, r * 0.3], [-r * 0.44, r * 0.12]], A('#cbd5e1'));
      poly([[r * 0.52, r * 0.44], [r * 0.78, r * 0.3], [r * 0.44, r * 0.12]], A('#cbd5e1'));
      ctx.restore();
      /* Rostro ahogado y barba de algas */
      circ(0, -r * 0.66, r * 0.4, A('#a5f3fc'), 'rgba(255,255,255,0.6)', 2.2);
      for (var i = -3; i <= 3; i++) {
        var sway = Math.sin(time * 2.6 + i * 1.3) * r * 0.09;
        line([[i * r * 0.11, -r * 0.44], [i * r * 0.14 + sway, -r * 0.05],
          [i * r * 0.12 - sway, r * (0.34 - Math.abs(i) * 0.045)]],
          A(i % 2 ? '#15803d' : '#22c55e'), Math.max(3.5, r * 0.09));
      }
      glowEye(-r * 0.16, -r * 0.72, r * 0.11, '#0ea5e9');
      glowEye(r * 0.16, -r * 0.72, r * 0.11, '#0ea5e9');
      ell(0, -r * 0.5, r * 0.09, r * 0.13, 0, '#164e63');
      /* Sombrero de capitán */
      poly([[-r * 0.78, -r * 0.94], [-r * 0.52, -r * 1.34], [0, -r * 1.44],
        [r * 0.52, -r * 1.34], [r * 0.78, -r * 0.94], [r * 0.4, -r * 1.04], [-r * 0.4, -r * 1.04]],
        A('#0c2a4a'), A('#fbbf24'), 2.8);
      circ(0, -r * 1.2, r * 0.14, A('#f8fafc'));
      circ(-r * 0.05, -r * 1.22, r * 0.04, '#0c2a4a');
      circ(r * 0.05, -r * 1.22, r * 0.04, '#0c2a4a');
      line([[-r * 0.16, -r * 1.06], [r * 0.16, -r * 1.06]], A('#fbbf24'), Math.max(2.5, r * 0.05));
    },

    /* Leviatán Menor: serpiente marina con aletas y fauces. */
    'leviatan-menor': function (r, time, color, dark, A, e) {
      /* Cuerpo enroscado */
      ctx.strokeStyle = A('#0f766e'); ctx.lineCap = 'round';
      ctx.lineWidth = r * 0.52;
      ctx.beginPath();
      ctx.moveTo(-r * 1.25, r * 0.95);
      ctx.quadraticCurveTo(-r * 1.5, r * 0.05, -r * 0.72, -r * 0.28);
      ctx.quadraticCurveTo(r * 0.1, -r * 0.62, r * 0.78, -r * 0.1);
      ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = r * 0.4;
      ctx.beginPath();
      ctx.moveTo(r * 1.3, r * 1.05);
      ctx.quadraticCurveTo(r * 0.55, r * 1.38, -r * 0.35, r * 1.08);
      ctx.quadraticCurveTo(-r * 1.05, r * 0.82, -r * 1.22, r * 0.92);
      ctx.stroke();
      /* Cola con aleta */
      var tailWave = Math.sin(time * 3.2) * r * 0.12;
      poly([[r * 1.22, r * 1.0], [r * 1.78, r * 0.62 + tailWave], [r * 1.62, r * 1.12],
        [r * 1.86, r * 1.42 + tailWave]], A('rgba(45,212,191,0.85)'), 'rgba(255,255,255,0.55)', 2);
      /* Escamas del lomo */
      ctx.strokeStyle = 'rgba(204,251,241,0.55)'; ctx.lineWidth = Math.max(2, r * 0.045);
      for (var i = 0; i < 6; i++) {
        var sx = -r * 1.05 + i * r * 0.36, sy = r * 0.42 - Math.sin(i * 0.9) * r * 0.34;
        ctx.beginPath(); ctx.arc(sx, sy, r * 0.17, Math.PI * 0.15, Math.PI * 0.95); ctx.stroke();
      }
      /* Aleta dorsal */
      for (var f = 0; f < 4; f++) {
        var fx = -r * 0.72 + f * r * 0.42, fy = -r * 0.52 - Math.sin(f * 1.1) * r * 0.14;
        poly([[fx, fy + r * 0.2], [fx + r * 0.16, fy - r * 0.34], [fx + r * 0.36, fy + r * 0.18]],
          A('rgba(45,212,191,0.8)'), 'rgba(255,255,255,0.5)', 1.8);
      }
      /* Cabeza con fauces */
      var headBob = Math.sin(time * 2.2) * r * 0.05;
      ctx.save(); ctx.translate(r * 0.62, -r * 0.34 + headBob); ctx.rotate(0.14);
      ell(0, 0, r * 0.78, r * 0.58, 0, A('#115e59'), 'rgba(255,255,255,0.65)', 2.6);
      ell(r * 0.1, r * 0.16, r * 0.56, r * 0.36, 0, '#04201d');
      mawTeeth(r * 0.1, r * 0.16, r * 0.52, r * 0.32, 12, r * 0.17, time * 0.15);
      ell(r * 0.1, r * 0.2, r * 0.24, r * 0.15, 0, A('#134e4a'));
      /* Aletas laterales y cuernos */
      poly([[-r * 0.55, -r * 0.3], [-r * 1.15, -r * 0.78], [-r * 0.92, -r * 0.05], [-r * 1.2, r * 0.3], [-r * 0.5, r * 0.34]],
        A('rgba(45,212,191,0.85)'), 'rgba(255,255,255,0.55)', 2);
      poly([[r * 0.28, -r * 0.52], [r * 0.5, -r * 1.02], [r * 0.66, -r * 0.48]],
        A('#99f6e4'), 'rgba(255,255,255,0.6)', 2);
      glowEye(-r * 0.34, -r * 0.34, r * 0.15, '#facc15');
      circ(r * 0.58, -r * 0.3, r * 0.06, '#04201d');
      ctx.restore();
    },

    /* Devorador Abisal: boca colosal, dientes y corona de ceniza. */
    'devorador-abisal': function (r, time, color, dark, A, e) {
      tentacleSet(r, A('rgba(136,19,55,0.95)'), time, e.wobble, 6, 0.66);
      var bodyGrad = ctx.createRadialGradient(0, -r * 0.4, r * 0.2, 0, 0, r * 1.35);
      bodyGrad.addColorStop(0, color); bodyGrad.addColorStop(0.55, dark); bodyGrad.addColorStop(1, '#16040d');
      circ(0, r * 0.08, r * 1.02, bodyGrad, 'rgba(255,255,255,0.6)', 2.6);
      /* Grietas de brasa */
      line([[-r * 0.78, -r * 0.42], [-r * 0.55, -r * 0.18], [-r * 0.72, r * 0.14]], A('#fb923c'), Math.max(2.5, r * 0.05));
      line([[r * 0.8, -r * 0.3], [r * 0.58, -r * 0.02], [r * 0.76, r * 0.34]], A('#fb923c'), Math.max(2.5, r * 0.05));
      line([[-r * 0.4, r * 0.88], [-r * 0.16, r * 0.7], [r * 0.08, r * 0.9]], A('#f97316'), Math.max(2.5, r * 0.05));
      /* Ojos pequeños sobre la boca */
      glowEye(-r * 0.44, -r * 0.66, r * 0.13, '#fbbf24');
      glowEye(r * 0.44, -r * 0.66, r * 0.13, '#fbbf24');
      glowEye(0, -r * 0.82, r * 0.1, '#fb7185');
      /* Boca colosal */
      var open = 1 + Math.sin(time * 2.4) * 0.07;
      ell(0, r * 0.22, r * 0.72, r * 0.56 * open, 0, '#05020c', color, Math.max(3.5, r * 0.08));
      mawTeeth(0, r * 0.22, r * 0.66, r * 0.5 * open, 16, r * 0.24, 0);
      mawTeeth(0, r * 0.22, r * 0.44, r * 0.32 * open, 10, r * 0.16, 0.3);
      var throat = ctx.createRadialGradient(0, r * 0.22, 2, 0, r * 0.22, r * 0.4);
      throat.addColorStop(0, A('#f43f5e')); throat.addColorStop(1, 'rgba(5,2,12,0)');
      circ(0, r * 0.22, r * 0.4, throat);
      /* Corona de ceniza */
      poly([[-r * 0.62, -r * 0.86], [-r * 0.72, -r * 1.42], [-r * 0.34, -r * 1.08],
        [-r * 0.12, -r * 1.58], [r * 0.14, -r * 1.1], [r * 0.42, -r * 1.5],
        [r * 0.62, -r * 1.04], [r * 0.78, -r * 1.3], [r * 0.66, -r * 0.82]],
        A('#57534e'), A('#fbbf24'), 2.6);
      circ(0, -r * 1.0, r * 0.11, A('#fb923c'));
      /* Garras */
      [-1, 1].forEach(function (side) {
        for (var g = 0; g < 3; g++) {
          poly([[side * r * 0.92, r * (0.42 + g * 0.24)], [side * r * 1.42, r * (0.56 + g * 0.26)],
            [side * r * 0.94, r * (0.66 + g * 0.24)]], A('#e7e5e4'), 'rgba(255,255,255,0.5)', 1.8);
        }
      });
    },

    /* Pastor de Esporas: sombrero de seta, bastón y esporas. */
    'pastor-esporas': function (r, time, color, dark, A, e) {
      mantle(r, color, dark, 0.9);
      /* Raíces como pies */
      [-0.5, -0.18, 0.18, 0.5].forEach(function (ox) {
        line([[ox * r, r * 1.05], [ox * r * 1.35, r * 1.38]], A('#365314'), Math.max(3.5, r * 0.09));
      });
      /* Sacos de esporas */
      [[-0.58, 0.3], [0.58, 0.3], [-0.4, 0.74], [0.4, 0.74]].forEach(function (pt, i) {
        var pr = r * (0.18 + 0.025 * Math.sin(time * 3 + i * 1.6));
        circ(pt[0] * r, pt[1] * r, pr, A('#a3e635'), 'rgba(255,255,255,0.5)', 2);
        circ(pt[0] * r - pr * 0.3, pt[1] * r - pr * 0.3, pr * 0.3, 'rgba(255,255,255,0.85)');
      });
      /* Bastón con orbe de esporas */
      ctx.save(); ctx.translate(r * 1.02, r * 0.1); ctx.rotate(0.1);
      line([[0, -r * 0.95], [0, r * 1.15]], A('#4d7c0f'), Math.max(4.5, r * 0.11));
      line([[0, -r * 0.7], [-r * 0.3, -r * 0.95]], A('#4d7c0f'), Math.max(3.5, r * 0.08));
      var orbPulse = 1 + Math.sin(time * 3.4) * 0.12;
      circ(0, -r * 1.08, r * 0.26 * orbPulse, A('rgba(190,242,100,0.9)'), 'rgba(255,255,255,0.8)', 2.4);
      circ(-r * 0.08, -r * 1.16, r * 0.08, '#ffffff');
      ctx.restore();
      /* Rostro en sombra bajo el sombrero */
      ell(0, -r * 0.52, r * 0.42, r * 0.38, 0, '#10240a', 'rgba(255,255,255,0.4)', 2);
      glowEye(-r * 0.17, -r * 0.56, r * 0.11, '#bef264');
      glowEye(r * 0.17, -r * 0.56, r * 0.11, '#bef264');
      ell(0, -r * 0.32, r * 0.13, r * 0.08, 0, A('#365314'));
      /* Sombrero de seta gigante */
      ctx.beginPath();
      ctx.moveTo(-r * 1.22, -r * 0.72);
      ctx.quadraticCurveTo(-r * 1.05, -r * 1.62, 0, -r * 1.66);
      ctx.quadraticCurveTo(r * 1.05, -r * 1.62, r * 1.22, -r * 0.72);
      ctx.quadraticCurveTo(0, -r * 0.5, -r * 1.22, -r * 0.72);
      ctx.closePath();
      var capGrad = ctx.createLinearGradient(0, -r * 1.66, 0, -r * 0.6);
      capGrad.addColorStop(0, A('#84cc16')); capGrad.addColorStop(1, A('#3f6212'));
      ctx.fillStyle = capGrad; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.6; ctx.stroke();
      [[-0.62, -1.12, 0.17], [-0.18, -1.38, 0.2], [0.34, -1.2, 0.15], [0.72, -0.96, 0.13], [0.02, -1.02, 0.11]]
        .forEach(function (pt) { ell(pt[0] * r, pt[1] * r, pt[2] * r, pt[2] * r * 0.62, 0, 'rgba(254,249,195,0.92)'); });
      /* Esporas flotantes */
      for (var i = 0; i < 7; i++) {
        var a = time * 0.9 + i * 0.9;
        circ(Math.cos(a) * r * (1.05 + (i % 3) * 0.16), -r * 0.5 + Math.sin(a * 1.3) * r * 0.55,
          r * 0.05, 'rgba(190,242,100,0.85)');
      }
    },

    /* Ciervo de Raíces: cuernos-ramas y cuerpo de raíces. */
    'ciervo-raices': function (r, time, color, dark, A, e) {
      branchAntlers(r, A('#4d7c0f'), A('rgba(74,222,128,0.9)'), time);
      /* Cuello y pecho de raíces entrelazadas */
      for (var i = -3; i <= 3; i++) {
        var sway = Math.sin(time * 2 + i) * r * 0.05;
        line([[i * r * 0.13, -r * 0.18], [i * r * 0.2 + sway, r * 0.45],
          [i * r * 0.3, r * 1.28]], A(i % 2 ? '#3f6212' : '#65a30d'), Math.max(4, r * 0.11));
      }
      ell(0, r * 0.52, r * 0.52, r * 0.66, 0, 'rgba(20,40,8,0.55)');
      circ(0, r * 0.42, r * 0.17, A('#a3e635'), 'rgba(255,255,255,0.7)', 2.2);
      circ(0, r * 0.42, r * 0.08, '#f7fee7');
      /* Orejas */
      ell(-r * 0.62, -r * 0.52, r * 0.3, r * 0.14, -0.65, A('#4d7c0f'), 'rgba(255,255,255,0.45)', 2);
      ell(r * 0.62, -r * 0.52, r * 0.3, r * 0.14, 0.65, A('#4d7c0f'), 'rgba(255,255,255,0.45)', 2);
      ell(-r * 0.62, -r * 0.52, r * 0.17, r * 0.07, -0.65, A('#a3e635'));
      ell(r * 0.62, -r * 0.52, r * 0.17, r * 0.07, 0.65, A('#a3e635'));
      /* Cabeza alargada de ciervo */
      var headGrad = ctx.createLinearGradient(0, -r * 0.95, 0, r * 0.1);
      headGrad.addColorStop(0, color); headGrad.addColorStop(1, A('#365314'));
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.98);
      ctx.quadraticCurveTo(r * 0.52, -r * 0.88, r * 0.44, -r * 0.34);
      ctx.quadraticCurveTo(r * 0.34, r * 0.08, 0, r * 0.16);
      ctx.quadraticCurveTo(-r * 0.34, r * 0.08, -r * 0.44, -r * 0.34);
      ctx.quadraticCurveTo(-r * 0.52, -r * 0.88, 0, -r * 0.98);
      ctx.closePath();
      ctx.fillStyle = headGrad; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.6; ctx.stroke();
      /* Hocico, nariz y boca */
      ell(0, -r * 0.02, r * 0.24, r * 0.2, 0, A('#365314'));
      ell(0, -r * 0.08, r * 0.13, r * 0.09, 0, '#0c1a04');
      line([[0, r * 0.02], [0, r * 0.12]], 'rgba(247,254,231,0.8)', Math.max(2, r * 0.04));
      glowEye(-r * 0.27, -r * 0.56, r * 0.13, '#fde68a');
      glowEye(r * 0.27, -r * 0.56, r * 0.13, '#fde68a');
      /* Marca de hoja en la frente */
      ell(0, -r * 0.82, r * 0.09, r * 0.17, 0, A('#bef264'));
    },

    /* Viuda del Loto: velo, pétalos de loto y patas de araña. */
    'viuda-loto': function (r, time, color, dark, A, e) {
      /* Patas de araña */
      [-1, 1].forEach(function (side) {
        for (var i = 0; i < 4; i++) {
          var lift = Math.sin(time * 3 + i * 1.4 + (side > 0 ? 2 : 0)) * r * 0.07;
          line([[side * r * 0.52, -r * 0.28 + i * r * 0.34],
            [side * r * 1.32, -r * 0.72 + i * r * 0.5 + lift],
            [side * r * 1.58, r * 0.28 + i * r * 0.34]],
            A('#831843'), Math.max(3.5, r * 0.09));
          circ(side * r * 1.32, -r * 0.72 + i * r * 0.5 + lift, r * 0.07, color);
        }
      });
      mantle(r, color, dark, 0.82);
      /* Velo translúcido */
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.3);
      ctx.quadraticCurveTo(r * 0.92, -r * 0.72, r * 0.78, r * 0.85);
      ctx.quadraticCurveTo(0, r * 0.42, -r * 0.78, r * 0.85);
      ctx.quadraticCurveTo(-r * 0.92, -r * 0.72, 0, -r * 1.3);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; ctx.stroke();
      /* Rostro pálido */
      ell(0, -r * 0.62, r * 0.36, r * 0.44, 0, A('#fdf2f8'), 'rgba(255,255,255,0.7)', 2.2);
      glowEye(-r * 0.15, -r * 0.68, r * 0.1, '#db2777');
      glowEye(r * 0.15, -r * 0.68, r * 0.1, '#db2777');
      line([[-r * 0.1, -r * 0.38], [0, -r * 0.33], [r * 0.1, -r * 0.38]], A('#be185d'), Math.max(2.5, r * 0.05));
      /* Lágrimas negras */
      line([[-r * 0.15, -r * 0.58], [-r * 0.17, -r * 0.36]], 'rgba(20,4,16,0.85)', Math.max(2.5, r * 0.05));
      line([[r * 0.15, -r * 0.58], [r * 0.17, -r * 0.36]], 'rgba(20,4,16,0.85)', Math.max(2.5, r * 0.05));
      /* Corona de pétalos de loto */
      for (var p = -3; p <= 3; p++) {
        var pa = p * 0.42;
        ctx.save();
        ctx.translate(Math.sin(pa) * r * 0.52, -r * 1.02 - Math.cos(pa) * r * 0.18);
        ctx.rotate(pa);
        ell(0, -r * 0.2, r * 0.15, r * 0.34, 0, A(p % 2 ? '#f9a8d4' : '#f472b6'), 'rgba(255,255,255,0.65)', 2);
        ctx.restore();
      }
      circ(0, -r * 1.18, r * 0.13, A('#fde68a'), 'rgba(255,255,255,0.7)', 2);
      /* Loto en el pecho */
      for (var q = -2; q <= 2; q++) {
        ctx.save(); ctx.translate(q * r * 0.14, r * 0.34); ctx.rotate(q * 0.45);
        ell(0, -r * 0.13, r * 0.1, r * 0.22, 0, A('#f472b6'), 'rgba(255,255,255,0.55)', 1.8);
        ctx.restore();
      }
      circ(0, r * 0.3, r * 0.09, A('#fde68a'));
    },

    /* Madre de Raíces: árbol madre con raíces, flores y rostro. */
    'madre-raices': function (r, time, color, dark, A, e) {
      /* Raíces que se extienden */
      [-1, -0.55, 0.55, 1].forEach(function (side) {
        line([[side * r * 0.3, r * 0.72], [side * r * 0.95, r * 1.12], [side * r * 1.45, r * 1.3]],
          A('#14532d'), Math.max(5, r * 0.14));
        line([[side * r * 0.95, r * 1.12], [side * r * 1.2, r * 0.92]], A('#166534'), Math.max(3.5, r * 0.08));
      });
      /* Brazos-rama */
      [-1, 1].forEach(function (side) {
        var sway = Math.sin(time * 1.8 + (side > 0 ? 2 : 0)) * r * 0.06;
        line([[side * r * 0.48, -r * 0.28], [side * r * 1.12, -r * 0.62 + sway],
          [side * r * 1.42, -r * 0.3 + sway]], A('#14532d'), Math.max(5, r * 0.14));
        line([[side * r * 1.12, -r * 0.62 + sway], [side * r * 1.34, -r * 0.98 + sway]],
          A('#166534'), Math.max(3.5, r * 0.09));
        ell(side * r * 1.42, -r * 0.3 + sway, r * 0.17, r * 0.1, side * 0.6, A('rgba(74,222,128,0.9)'));
        ell(side * r * 1.36, -r * 1.0 + sway, r * 0.15, r * 0.09, side * -0.5, A('rgba(74,222,128,0.9)'));
      });
      /* Tronco con rostro */
      var trunk = ctx.createLinearGradient(-r * 0.6, 0, r * 0.6, 0);
      trunk.addColorStop(0, A('#14532d')); trunk.addColorStop(0.5, color); trunk.addColorStop(1, A('#052e16'));
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, -r * 0.72);
      ctx.quadraticCurveTo(-r * 0.66, r * 0.1, -r * 0.58, r * 1.05);
      ctx.lineTo(r * 0.58, r * 1.05);
      ctx.quadraticCurveTo(r * 0.66, r * 0.1, r * 0.34, -r * 0.72);
      ctx.quadraticCurveTo(0, -r * 0.9, -r * 0.34, -r * 0.72);
      ctx.closePath();
      ctx.fillStyle = trunk; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.6; ctx.stroke();
      line([[-r * 0.3, -r * 0.5], [-r * 0.38, r * 0.3], [-r * 0.28, r * 0.9]], 'rgba(5,46,22,0.8)', Math.max(2.5, r * 0.05));
      line([[r * 0.32, -r * 0.44], [r * 0.4, r * 0.36], [r * 0.3, r * 0.92]], 'rgba(5,46,22,0.8)', Math.max(2.5, r * 0.05));
      /* Ojos sabios y boca-nudo */
      glowEye(-r * 0.24, -r * 0.34, r * 0.14, '#fde68a');
      glowEye(r * 0.24, -r * 0.34, r * 0.14, '#fde68a');
      ell(0, r * 0.08, r * 0.2, r * 0.27, 0, '#052e16', A('#a3e635'), 2.4);
      ell(0, r * 0.08, r * 0.1, r * 0.16, 0, A('#365314'));
      /* Semilla-corazón brillante */
      var seedPulse = 1 + Math.sin(time * 2.8) * 0.14;
      ell(0, r * 0.62, r * 0.16 * seedPulse, r * 0.22 * seedPulse, 0, A('#bef264'), 'rgba(255,255,255,0.8)', 2.2);
      /* Copa frondosa con flores */
      [[-0.78, -0.98, 0.52], [0, -1.24, 0.64], [0.78, -0.98, 0.52], [-0.4, -1.34, 0.46], [0.42, -1.34, 0.46]]
        .forEach(function (c, i) {
          var bob = Math.sin(time * 1.6 + i * 1.3) * r * 0.03;
          circ(c[0] * r, c[1] * r + bob, c[2] * r, A(i % 2 ? '#15803d' : '#16a34a'),
            'rgba(187,247,208,0.5)', 2.2);
        });
      [[-0.85, -1.15], [-0.25, -1.5], [0.3, -1.42], [0.88, -1.08], [0.02, -1.08], [-0.55, -0.82], [0.6, -0.8]]
        .forEach(function (pt, i) {
          circ(pt[0] * r, pt[1] * r, r * 0.09, A(i % 2 ? '#f9a8d4' : '#fdf2f8'));
          circ(pt[0] * r, pt[1] * r, r * 0.04, A('#fde68a'));
        });
      /* Enredaderas colgantes */
      [-0.95, -0.5, 0.55, 0.98].forEach(function (ox, i) {
        var sway = Math.sin(time * 1.7 + i * 1.8) * r * 0.08;
        line([[ox * r, -r * 0.95], [ox * r + sway, -r * 0.4], [ox * r - sway, r * 0.08]],
          'rgba(74,222,128,0.65)', Math.max(2.5, r * 0.05));
      });
    },

    /* Centinela Prisma: caballero de cristal con escudo prisma. */
    'centinela-prisma': function (r, time, color, dark, A, e) {
      /* Fragmentos orbitales */
      for (var k = 0; k < 5; k++) {
        var a = (k / 5) * Math.PI * 2 + time * 0.55;
        crystalShard(Math.cos(a) * r * 1.42, Math.sin(a) * r * 1.42 - r * 0.1,
          r * 0.34, r * 0.13, a + Math.PI / 2, A('rgba(103,232,249,0.75)'), A('#a5f3fc'));
      }
      mantle(r, color, dark, 0.88);
      /* Hombreras de cristal */
      crystalShard(-r * 0.88, -r * 0.62, r * 0.52, r * 0.24, -0.7, A('rgba(56,189,248,0.9)'), A('#e0f2fe'));
      crystalShard(r * 0.88, -r * 0.62, r * 0.52, r * 0.24, 0.7, A('rgba(56,189,248,0.9)'), A('#e0f2fe'));
      /* Yelmo facetado con visera-ojo */
      poly([[0, -r * 1.52], [r * 0.46, -r * 1.08], [r * 0.4, -r * 0.58], [0, -r * 0.42],
        [-r * 0.4, -r * 0.58], [-r * 0.46, -r * 1.08]],
        A('#0c4a6e'), A('#a5f3fc'), 3);
      poly([[0, -r * 1.52], [r * 0.46, -r * 1.08], [0, -r * 0.92], [-r * 0.46, -r * 1.08]],
        A('rgba(103,232,249,0.75)'));
      line([[0, -r * 1.52], [0, -r * 0.46]], 'rgba(224,242,254,0.8)', Math.max(2, r * 0.04));
      ell(0, -r * 0.82, r * 0.3, r * 0.11, 0, '#031525');
      ell(0, -r * 0.82, r * 0.2, r * 0.06, 0, '#67e8f9');
      circ(0, -r * 0.82, r * 0.055, '#ffffff');
      /* Cresta prisma */
      crystalShard(0, -r * 1.62, r * 0.34, r * 0.13, 0, A('rgba(165,243,252,0.95)'), A('#ffffff'));
      /* Escudo prisma frontal con ojo */
      var shieldBob = Math.sin(time * 2) * r * 0.03;
      ctx.save(); ctx.translate(0, r * 0.42 + shieldBob);
      poly([[0, -r * 0.72], [r * 0.62, -r * 0.18], [r * 0.44, r * 0.62], [0, r * 0.92],
        [-r * 0.44, r * 0.62], [-r * 0.62, -r * 0.18]],
        A('rgba(8,47,73,0.96)'), A('#67e8f9'), 3.4);
      poly([[0, -r * 0.72], [r * 0.62, -r * 0.18], [0, r * 0.14], [-r * 0.62, -r * 0.18]],
        A('rgba(103,232,249,0.5)'));
      poly([[0, -r * 0.44], [r * 0.34, r * 0.3], [-r * 0.34, r * 0.3]],
        A('rgba(224,242,254,0.35)'), 'rgba(255,255,255,0.7)', 2);
      glowEye(0, r * 0.02, r * 0.2, '#22d3ee');
      ctx.restore();
    },

    /* Duelista Espejo: máscara espejo y dos hojas. */
    'duelista-espejo': function (r, time, color, dark, A, e) {
      mantle(r, color, dark, 0.78);
      /* Hojas cruzadas tras el cuerpo */
      [-1, 1].forEach(function (side) {
        ctx.save(); ctx.translate(side * r * 0.62, r * 0.18);
        ctx.rotate(side * (0.85 + Math.sin(time * 2.2) * 0.06));
        poly([[0, -r * 1.35], [r * 0.09, -r * 0.3], [r * 0.05, r * 0.24], [-r * 0.05, r * 0.24], [-r * 0.09, -r * 0.3]],
          A('#e0f2fe'), 'rgba(255,255,255,0.8)', 1.8);
        line([[-r * 0.2, r * 0.3], [r * 0.2, r * 0.3]], A('#fbbf24'), Math.max(3.5, r * 0.08));
        line([[0, r * 0.3], [0, r * 0.52]], A('#4c1d95'), Math.max(4, r * 0.09));
        circ(0, r * 0.58, r * 0.08, A('#c4b5fd'));
        ctx.restore();
      });
      /* Pecho espejo */
      poly([[0, -r * 0.34], [r * 0.34, r * 0.12], [0, r * 0.72], [-r * 0.34, r * 0.12]],
        A('rgba(224,242,254,0.85)'), 'rgba(255,255,255,0.85)', 2.4);
      poly([[0, -r * 0.34], [r * 0.34, r * 0.12], [0, r * 0.12]], A('rgba(129,140,248,0.65)'));
      line([[-r * 0.2, -r * 0.08], [r * 0.12, r * 0.4]], 'rgba(255,255,255,0.9)', Math.max(2, r * 0.04));
      /* Máscara espejo partida en dos */
      ell(0, -r * 0.78, r * 0.44, r * 0.56, 0, A('#eef2ff'), 'rgba(255,255,255,0.9)', 3);
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, -r * 0.78, r * 0.44, r * 0.56, 0, -Math.PI / 2, Math.PI / 2);
      ctx.closePath(); ctx.clip();
      ctx.fillStyle = A('#312e81');
      ctx.fillRect(0, -r * 1.4, r * 0.5, r * 1.3);
      ctx.restore();
      line([[0, -r * 1.34], [r * 0.07, -r * 1.05], [-r * 0.05, -r * 0.78], [r * 0.06, -r * 0.5], [0, -r * 0.24]],
        'rgba(30,27,75,0.9)', Math.max(2.5, r * 0.05));
      ell(-r * 0.19, -r * 0.86, r * 0.11, r * 0.06, -0.25, '#1e1b4b');
      ell(r * 0.19, -r * 0.86, r * 0.11, r * 0.06, 0.25, '#e0f2fe');
      circ(-r * 0.19, -r * 0.86, r * 0.04, '#a5f3fc');
      circ(r * 0.19, -r * 0.86, r * 0.04, '#312e81');
      line([[-r * 0.13, -r * 0.46], [r * 0.13, -r * 0.46]], 'rgba(49,46,129,0.9)', Math.max(2.5, r * 0.05));
      /* Pluma y destellos */
      ctx.save(); ctx.translate(r * 0.34, -r * 1.28); ctx.rotate(0.55);
      ell(0, -r * 0.3, r * 0.13, r * 0.36, 0, A('#c4b5fd'), 'rgba(255,255,255,0.6)', 2);
      ctx.restore();
      [[-0.72, -1.05], [0.78, -0.42], [-0.6, 0.5]].forEach(function (pt, i) {
        var tw = 0.5 + 0.5 * Math.sin(time * 3.4 + i * 2.1);
        ctx.strokeStyle = 'rgba(224,242,254,' + tw + ')'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pt[0] * r - r * 0.13, pt[1] * r); ctx.lineTo(pt[0] * r + r * 0.13, pt[1] * r);
        ctx.moveTo(pt[0] * r, pt[1] * r - r * 0.13); ctx.lineTo(pt[0] * r, pt[1] * r + r * 0.13);
        ctx.stroke();
      });
    },

    /* Arquitecto Roto: geometría rota, compás y fragmentos. */
    'arquitecto-roto': function (r, time, color, dark, A, e) {
      /* Formas geométricas flotantes y rotas */
      ctx.save(); ctx.rotate(time * 0.3);
      ctx.strokeStyle = A('rgba(129,140,248,0.75)'); ctx.lineWidth = Math.max(3, r * 0.06);
      ctx.strokeRect(-r * 1.28, -r * 1.28, r * 2.56, r * 2.56);
      ctx.restore();
      ctx.save(); ctx.rotate(-time * 0.22 + 0.6);
      ctx.strokeStyle = A('rgba(165,243,252,0.55)'); ctx.lineWidth = Math.max(2.5, r * 0.05);
      ctx.setLineDash([r * 0.34, r * 0.2]);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.42, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      poly([[-r * 1.35, r * 0.72], [-r * 0.92, r * 0.18], [-r * 0.78, r * 0.86]],
        A('rgba(99,102,241,0.8)'), A('#c7d2fe'), 2.2);
      poly([[r * 1.3, -r * 0.85], [r * 1.02, -r * 0.28], [r * 1.48, -r * 0.2]],
        A('rgba(129,140,248,0.8)'), A('#c7d2fe'), 2.2);
      crystalShard(r * 1.24, r * 0.78, r * 0.44, r * 0.16, 0.8, A('rgba(129,140,248,0.8)'), A('#e0e7ff'));
      mantle(r, color, dark, 0.9);
      /* Cuerpo de planos rotos */
      poly([[-r * 0.55, -r * 0.5], [0, -r * 0.78], [r * 0.55, -r * 0.5], [r * 0.4, r * 0.3], [-r * 0.4, r * 0.3]],
        A('rgba(49,46,129,0.92)'), A('#a5b4fc'), 2.6);
      line([[0, -r * 0.78], [0, r * 0.3]], 'rgba(199,210,254,0.8)', Math.max(2, r * 0.04));
      line([[-r * 0.55, -r * 0.5], [r * 0.4, r * 0.3]], 'rgba(199,210,254,0.55)', Math.max(2, r * 0.04));
      line([[r * 0.55, -r * 0.5], [-r * 0.4, r * 0.3]], 'rgba(199,210,254,0.55)', Math.max(2, r * 0.04));
      /* Cabeza: cubo roto con ojo */
      ctx.save(); ctx.translate(0, -r * 0.98); ctx.rotate(Math.sin(time * 1.4) * 0.07);
      poly([[-r * 0.42, -r * 0.2], [0, -r * 0.48], [r * 0.42, -r * 0.2], [r * 0.42, r * 0.34],
        [0, r * 0.56], [-r * 0.42, r * 0.34]], A('#3730a3'), A('#c7d2fe'), 3);
      poly([[-r * 0.42, -r * 0.2], [0, -r * 0.48], [r * 0.42, -r * 0.2], [0, r * 0.04]],
        A('rgba(165,180,252,0.8)'));
      line([[0, r * 0.04], [0, r * 0.56]], 'rgba(224,231,255,0.85)', Math.max(2, r * 0.04));
      glowEye(0, r * 0.08, r * 0.17, '#a5f3fc');
      ctx.restore();
      /* Compás de arquitecto al frente */
      ctx.save(); ctx.translate(0, r * 0.62);
      circ(0, -r * 0.42, r * 0.13, A('#fbbf24'), 'rgba(255,255,255,0.8)', 2.2);
      line([[0, -r * 0.42], [-r * 0.52, r * 0.62]], A('#e2e8f0'), Math.max(4, r * 0.09));
      line([[0, -r * 0.42], [r * 0.52, r * 0.62]], A('#e2e8f0'), Math.max(4, r * 0.09));
      poly([[-r * 0.52, r * 0.62], [-r * 0.62, r * 0.86], [-r * 0.4, r * 0.72]], A('#fbbf24'));
      poly([[r * 0.52, r * 0.62], [r * 0.62, r * 0.86], [r * 0.4, r * 0.72]], A('#fbbf24'));
      ctx.strokeStyle = A('rgba(251,191,36,0.8)'); ctx.lineWidth = Math.max(2.5, r * 0.05);
      ctx.beginPath(); ctx.arc(0, -r * 0.42, r * 0.62, Math.PI * 0.28, Math.PI * 0.72); ctx.stroke();
      ctx.restore();
    },

    /* Reina Fragmentada: corona y vestido de espejos rotos. */
    'reina-fragmentada': function (r, time, color, dark, A, e) {
      /* Fragmentos de espejo flotantes */
      for (var k = 0; k < 6; k++) {
        var a = (k / 6) * Math.PI * 2 + time * 0.4;
        var fx = Math.cos(a) * r * 1.4, fy = Math.sin(a) * r * 1.25 - r * 0.12;
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(a + time * 0.6);
        poly([[0, -r * 0.3], [r * 0.15, r * 0.14], [0, r * 0.26], [-r * 0.15, r * 0.14]],
          A('rgba(232,121,249,0.75)'), A('#fae8ff'), 2);
        ctx.restore();
      }
      /* Vestido de espejos rotos */
      var shards = [
        [[0, -r * 0.42], [r * 0.5, r * 0.3], [r * 0.2, r * 1.32], [-r * 0.14, r * 0.4]],
        [[-r * 0.42, -r * 0.3], [-r * 0.14, r * 0.4], [-r * 0.55, r * 1.28], [-r * 0.98, r * 0.55]],
        [[r * 0.42, -r * 0.3], [r * 0.98, r * 0.55], [r * 0.58, r * 1.3], [r * 0.2, r * 1.32], [r * 0.5, r * 0.3]],
        [[-r * 0.55, r * 1.28], [-r * 0.14, r * 0.4], [r * 0.2, r * 1.32], [-r * 0.1, r * 1.42]]
      ];
      var shardFills = ['rgba(112,26,117,0.95)', 'rgba(162,28,175,0.9)', 'rgba(88,28,135,0.95)', 'rgba(192,38,211,0.85)'];
      shards.forEach(function (pts, i) {
        poly(pts, A(shardFills[i]), 'rgba(250,232,255,0.75)', 2.4);
      });
      line([[-r * 0.3, r * 0.2], [r * 0.22, r * 0.95]], 'rgba(255,255,255,0.75)', Math.max(2, r * 0.04));
      line([[r * 0.55, r * 0.1], [r * 0.32, r * 0.85]], 'rgba(255,255,255,0.6)', Math.max(2, r * 0.04));
      /* Torso y gema */
      poly([[-r * 0.4, -r * 0.62], [r * 0.4, -r * 0.62], [r * 0.3, -r * 0.18], [-r * 0.3, -r * 0.18]],
        A('#701a75'), 'rgba(250,232,255,0.7)', 2.4);
      poly([[0, -r * 0.56], [r * 0.15, -r * 0.36], [0, -r * 0.14], [-r * 0.15, -r * 0.36]],
        A('#f0abfc'), 'rgba(255,255,255,0.9)', 2);
      /* Cetro de espejo */
      ctx.save(); ctx.translate(r * 0.86, r * 0.06); ctx.rotate(0.18);
      line([[0, -r * 0.55], [0, r * 0.95]], A('#fbbf24'), Math.max(4, r * 0.09));
      poly([[0, -r * 1.12], [r * 0.24, -r * 0.72], [0, -r * 0.44], [-r * 0.24, -r * 0.72]],
        A('rgba(240,171,252,0.95)'), 'rgba(255,255,255,0.9)', 2.4);
      ctx.restore();
      /* Rostro agrietado */
      ell(0, -r * 0.92, r * 0.37, r * 0.45, 0, A('#fdf4ff'), 'rgba(255,255,255,0.8)', 2.4);
      line([[r * 0.05, -r * 1.36], [-r * 0.04, -r * 1.08], [r * 0.09, -r * 0.84], [-r * 0.02, -r * 0.56]],
        'rgba(112,26,117,0.9)', Math.max(2.5, r * 0.045));
      glowEye(-r * 0.16, -r * 0.98, r * 0.1, '#d946ef');
      glowEye(r * 0.16, -r * 0.98, r * 0.1, '#d946ef');
      line([[-r * 0.11, -r * 0.68], [0, -r * 0.63], [r * 0.11, -r * 0.68]], A('#a21caf'), Math.max(2.5, r * 0.05));
      /* Corona alta de cristal */
      crown(r, A('#fbbf24'), -r * 1.3, 1.12);
      crystalShard(0, -r * 1.78, r * 0.3, r * 0.11, 0, A('rgba(240,171,252,0.95)'), A('#ffffff'));
      crystalShard(-r * 0.52, -r * 1.6, r * 0.24, r * 0.09, -0.3, A('rgba(240,171,252,0.85)'), A('#ffffff'));
      crystalShard(r * 0.52, -r * 1.6, r * 0.24, r * 0.09, 0.3, A('rgba(240,171,252,0.85)'), A('#ffffff'));
    },

    /* Capataz de Brasas: coloso hexagonal con martillo enorme. */
    'capataz-brasas': function (r, time, color, dark, A, e) {
      var swing = Math.sin(time * 2.2) * 0.22;
      ctx.save(); ctx.translate(r * 0.95, -r * 0.35); ctx.rotate(-0.5 + swing);
      line([[0, r * 0.75], [0, -r * 0.55]], A('#92400e'), Math.max(6, r * 0.17));
      poly([[-r * 0.52, -r * 0.95], [r * 0.52, -r * 0.95], [r * 0.42, -r * 0.42],
        [-r * 0.42, -r * 0.42]], A('#44403c'), A('#fbbf24'), 2.6);
      line([[-r * 0.42, -r * 0.68], [r * 0.42, -r * 0.68]],
        A('rgba(251,146,60,0.9)'), Math.max(3, r * 0.08));
      ctx.restore();
      poly([[0, -r * 1.05], [r * 0.9, -r * 0.52], [r * 0.9, r * 0.58],
        [0, r * 1.12], [-r * 0.9, r * 0.58], [-r * 0.9, -r * 0.52]],
        color, 'rgba(255,255,255,0.65)', 2.6);
      poly([[0, -r * 0.72], [r * 0.6, -r * 0.36], [r * 0.6, r * 0.42],
        [0, r * 0.8], [-r * 0.6, r * 0.42], [-r * 0.6, -r * 0.36]], dark);
      circ(0, r * 0.18, r * 0.3, A('#451a03'), A('#fbbf24'), 2.6);
      circ(0, r * 0.18, r * 0.16 + Math.sin(time * 5) * r * 0.02, A('#fdba74'));
      glowEye(-r * 0.24, -r * 0.52, r * 0.11, A('#fde68a'));
      glowEye(r * 0.24, -r * 0.52, r * 0.11, A('#fde68a'));
      line([[-r * 0.2, -r * 0.24], [r * 0.2, -r * 0.24]], A('#fbbf24'), Math.max(3.5, r * 0.09));
      [-1, 1].forEach(function (side) {
        poly([[side * r * 0.62, -r * 0.88], [side * r * 1.08, -r * 1.18],
          [side * r * 1.02, -r * 0.62]], A('#57534e'), A('#fbbf24'), 2.2);
      });
    },

    /* Madre del Fuelle: fuelle vivo que respira brasas. */
    'madre-fuelle': function (r, time, color, dark, A, e) {
      var breath = 1 + Math.sin(time * 2.6) * 0.07;
      ctx.save(); ctx.scale(breath, 2 - breath > 1.12 ? 1 : 1 / breath);
      poly([[0, -r * 1.25], [r * 0.95, -r * 0.35], [r * 0.72, r * 0.85],
        [0, r * 1.15], [-r * 0.72, r * 0.85], [-r * 0.95, -r * 0.35]],
        A('#7c2d12'), color, 2.8);
      for (var fold = 0; fold < 4; fold++) {
        var fy = -r * 0.55 + fold * r * 0.42;
        var fw = r * (0.78 - Math.abs(fold - 1.5) * 0.13);
        line([[-fw, fy], [0, fy + r * 0.16], [fw, fy]],
          A('rgba(251,191,36,0.75)'), Math.max(3, r * 0.07));
      }
      ctx.restore();
      poly([[-r * 0.3, r * 0.92], [r * 0.3, r * 0.92], [r * 0.14, r * 1.42],
        [-r * 0.14, r * 1.42]], A('#44403c'), A('#fbbf24'), 2.4);
      circ(0, r * 1.48, r * 0.17 + Math.sin(time * 6) * r * 0.03, A('#fdba74'));
      glowEye(-r * 0.3, -r * 0.62, r * 0.12, A('#fde68a'));
      glowEye(r * 0.3, -r * 0.62, r * 0.12, A('#fde68a'));
      ell(0, -r * 0.18, r * 0.24, r * 0.34, 0, A('#451a03'), A('#fb923c'), 2.6);
      circ(0, -r * 0.18, r * 0.12 + Math.sin(time * 5.2) * r * 0.025, A('#fdba74'));
      [-1, 1].forEach(function (side) {
        line([[side * r * 0.28, -r * 1.08], [side * r * 0.72, -r * 1.42]],
          A('#92400e'), Math.max(5, r * 0.13));
        circ(side * r * 0.76, -r * 1.46, r * 0.13, A('#fbbf24'));
      });
    },

    /* El Fundidor Ciego: crisol con venda y colada en la boca. */
    'fundidor-ciego': function (r, time, color, dark, A, e) {
      poly([[-r * 0.95, -r * 0.55], [r * 0.95, -r * 0.55], [r * 0.68, r * 0.85],
        [r * 0.34, r * 1.18], [-r * 0.34, r * 1.18], [-r * 0.68, r * 0.85]],
        A('#450a0a'), color, 2.8);
      ell(0, -r * 0.55, r * 0.95, r * 0.3, 0, A('#7f1d1d'), A('#fca5a5'), 2.6);
      ell(0, -r * 0.58, r * 0.72, r * 0.2, 0, A('#f97316'));
      ell(-r * 0.2, -r * 0.62, r * 0.3, r * 0.09, 0,
        A('rgba(253,224,71,' + (0.75 + 0.25 * Math.sin(time * 4.6)) + ')'));
      /* Venda sobre los ojos y rostro de escoria */
      circ(0, -r * 0.98, r * 0.46, A('#57534e'), color, 2.6);
      poly([[-r * 0.48, -r * 1.1], [r * 0.48, -r * 1.22], [r * 0.48, -r * 0.92],
        [-r * 0.48, -r * 0.8]], A('#292524'), A('#fbbf24'), 2.2);
      line([[r * 0.48, -r * 1.05], [r * 0.85, -r * 0.72]], A('#292524'), Math.max(4, r * 0.1));
      ell(0, -r * 0.68, r * 0.16, r * 0.09, 0, A('#1c1917'));
      /* Brazos de tenaza y gotas de metal */
      [-1, 1].forEach(function (side) {
        line([[side * r * 0.78, r * 0.1], [side * r * 1.25, r * 0.55]],
          A('#44403c'), Math.max(6, r * 0.16));
        line([[side * r * 1.25, r * 0.55], [side * r * 1.48, r * 0.34]],
          A('#d6d3d1'), Math.max(4, r * 0.1));
        line([[side * r * 1.25, r * 0.55], [side * r * 1.5, r * 0.78]],
          A('#d6d3d1'), Math.max(4, r * 0.1));
        var drop = ((time * 0.9 + (side > 0 ? 0.5 : 0)) % 1);
        circ(side * r * 0.55, r * (0.35 + drop * 0.8), r * 0.08,
          A('rgba(249,115,22,' + (1 - drop) + ')'));
      });
      line([[-r * 0.5, r * 0.45], [0, r * 0.68], [r * 0.5, r * 0.45]],
        A('rgba(249,115,22,0.9)'), Math.max(3.5, r * 0.09));
    },

    /* El Primer Herrero: soberano con corona de espadas y yunque. */
    'primer-herrero': function (r, time, color, dark, A, e) {
      for (var sw = -2; sw <= 2; sw++) {
        ctx.save(); ctx.translate(sw * r * 0.42, -r * 1.28); ctx.rotate(sw * 0.24);
        poly([[0, -r * 0.62], [r * 0.1, -r * 0.1], [r * 0.06, r * 0.34],
          [-r * 0.06, r * 0.34], [-r * 0.1, -r * 0.1]],
          A('rgba(226,232,240,0.92)'), A('#fbbf24'), 2);
        line([[-r * 0.2, r * 0.3], [r * 0.2, r * 0.3]], A('#fbbf24'), Math.max(3.5, r * 0.08));
        ctx.restore();
      }
      mantle(r, color, dark, 1.02);
      poly([[-r * 0.78, -r * 0.72], [r * 0.78, -r * 0.72], [r * 0.58, -r * 0.05],
        [-r * 0.58, -r * 0.05]], A('#44403c'), A('#fbbf24'), 2.6);
      circ(-r * 0.5, -r * 0.4, r * 0.08, A('#fde68a'));
      circ(r * 0.5, -r * 0.4, r * 0.08, A('#fde68a'));
      circ(0, -r * 0.98, r * 0.44, A('#78716c'), color, 2.8);
      glowEye(-r * 0.17, -r * 1.02, r * 0.11, A('#fdba74'));
      glowEye(r * 0.17, -r * 1.02, r * 0.11, A('#fdba74'));
      line([[-r * 0.16, -r * 0.72], [r * 0.16, -r * 0.72]], A('#292524'), Math.max(4, r * 0.1));
      /* Yunque en el pecho con corazón de brasa */
      ctx.save(); ctx.translate(0, r * 0.42); ctx.scale(0.72, 0.72);
      poly([[-r * 0.72, -r * 0.2], [r * 0.34, -r * 0.2], [r * 0.8, -r * 0.02],
        [r * 0.3, r * 0.12], [r * 0.3, r * 0.42], [r * 0.48, r * 0.62],
        [-r * 0.48, r * 0.62], [-r * 0.3, r * 0.42], [-r * 0.3, r * 0.12],
        [-r * 0.72, r * 0.04]], A('#292524'), A('#fbbf24'), 2.6);
      ctx.restore();
      circ(0, r * 0.3, r * 0.15 + Math.sin(time * 5) * r * 0.02, A('#fdba74'));
      [-1, 1].forEach(function (side) {
        line([[side * r * 0.72, -r * 0.3], [side * r * 1.28, r * 0.42]],
          A('#44403c'), Math.max(7, r * 0.18));
        circ(side * r * 1.32, r * 0.48, r * 0.17, A('#57534e'), A('#fbbf24'), 2.4);
      });
    },

    /* Heraldo Hueco: capucha y pecho vacío con vórtice. */
    'heraldo-hueco': function (r, time, color, dark, A, e) {
      /* Anillo de acreción tras él */
      ctx.save(); ctx.rotate(-0.32);
      ctx.strokeStyle = A('rgba(192,132,252,0.8)'); ctx.lineWidth = Math.max(3.5, r * 0.09); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 1.62, r * 0.52, 0, time * 1.2, time * 1.2 + Math.PI * 1.45); ctx.stroke();
      ctx.strokeStyle = A('rgba(244,63,94,0.55)');
      ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 1.82, r * 0.6, 0, -time * 0.9, -time * 0.9 + Math.PI * 1.25); ctx.stroke();
      ctx.restore();
      mantle(r, color, dark, 0.9);
      /* Brazos largos con garras */
      [-1, 1].forEach(function (side) {
        var sway = Math.sin(time * 2 + (side > 0 ? 2.4 : 0)) * r * 0.06;
        line([[side * r * 0.66, -r * 0.42], [side * r * 1.12, r * 0.18 + sway],
          [side * r * 1.2, r * 0.72 + sway]], A('#3b0764'), Math.max(5, r * 0.15));
        for (var g = 0; g < 3; g++) {
          line([[side * r * 1.2, r * 0.72 + sway],
            [side * r * (1.34 + g * 0.08), r * (1.0 + g * 0.1) + sway]],
            A('#e9d5ff'), Math.max(3, r * 0.07));
        }
      });
      /* Pecho vacío: vórtice que traga la luz */
      circ(0, r * 0.34, r * 0.52, '#03010a', A('#c084fc'), Math.max(3, r * 0.07));
      for (var s = 0; s < 3; s++) {
        ctx.strokeStyle = s === 1 ? A('rgba(244,63,94,0.9)') : A('rgba(192,132,252,0.9)');
        ctx.lineWidth = Math.max(2.5, r * 0.06); ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, r * 0.34, r * (0.42 - s * 0.12), time * (2.2 - s * 0.4) + s * 2.1,
          time * (2.2 - s * 0.4) + s * 2.1 + Math.PI * 1.35);
        ctx.stroke();
      }
      circ(0, r * 0.34, r * 0.13, '#000', 'rgba(253,224,71,0.9)', 2.4);
      /* Capucha y rostro de vacío */
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.58);
      ctx.quadraticCurveTo(r * 0.78, -r * 1.3, r * 0.66, -r * 0.52);
      ctx.quadraticCurveTo(r * 0.5, -r * 0.18, 0, -r * 0.3);
      ctx.quadraticCurveTo(-r * 0.5, -r * 0.18, -r * 0.66, -r * 0.52);
      ctx.quadraticCurveTo(-r * 0.78, -r * 1.3, 0, -r * 1.58);
      ctx.closePath();
      ctx.fillStyle = A('#2e1065'); ctx.fill();
      ctx.strokeStyle = 'rgba(233,213,255,0.7)'; ctx.lineWidth = 2.8; ctx.stroke();
      ell(0, -r * 0.82, r * 0.4, r * 0.5, 0, '#020108');
      glowEye(-r * 0.17, -r * 0.9, r * 0.11, '#c084fc');
      glowEye(r * 0.17, -r * 0.9, r * 0.11, '#c084fc');
      ell(0, -r * 0.52, r * 0.12, r * 0.19, 0, '#000', A('rgba(192,132,252,0.8)'), 2.2);
      /* Punta de la capucha */
      poly([[0, -r * 1.58], [r * 0.3, -r * 1.86], [r * 0.44, -r * 1.42]], A('#2e1065'),
        'rgba(233,213,255,0.6)', 2.2);
    },

    /* Gemelos del Eclipse: dos cabezas, sol y luna. */
    'gemelos-eclipse': function (r, time, color, dark, A, e) {
      /* Eclipse tras ellos */
      circ(0, -r * 0.72, r * 0.95, 'rgba(10,6,24,0.9)', A('rgba(250,204,21,0.75)'), Math.max(3, r * 0.07));
      ctx.strokeStyle = A('rgba(253,224,71,0.85)'); ctx.lineWidth = Math.max(2.5, r * 0.06); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -r * 0.72, r * 1.08, time * 0.7, time * 0.7 + Math.PI * 1.3); ctx.stroke();
      ctx.strokeStyle = A('rgba(226,232,240,0.7)');
      ctx.beginPath(); ctx.arc(0, -r * 0.72, r * 1.2, -time * 0.55, -time * 0.55 + Math.PI * 1.1); ctx.stroke();
      /* Cuerpo compartido partido en dos */
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.quadraticCurveTo(r * 0.95, -r * 0.3, r * 0.9, r * 0.3);
      ctx.lineTo(r * 1.1, r * 1.26); ctx.lineTo(r * 0.4, r * 0.98); ctx.lineTo(0, r * 1.32);
      ctx.closePath();
      ctx.fillStyle = A('#334155'); ctx.fill();
      ctx.strokeStyle = 'rgba(226,232,240,0.6)'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.quadraticCurveTo(-r * 0.95, -r * 0.3, -r * 0.9, r * 0.3);
      ctx.lineTo(-r * 1.1, r * 1.26); ctx.lineTo(-r * 0.4, r * 0.98); ctx.lineTo(0, r * 1.32);
      ctx.closePath();
      ctx.fillStyle = A('#713f12'); ctx.fill();
      ctx.strokeStyle = 'rgba(253,224,71,0.6)'; ctx.stroke();
      circ(0, r * 0.42, r * 0.2, '#0b0618', A('#facc15'), 2.6);
      circ(-r * 0.07, r * 0.42, r * 0.09, A('#facc15'));
      circ(r * 0.08, r * 0.42, r * 0.09, A('#e2e8f0'));
      /* Cabeza sol (izquierda) */
      var sunBob = Math.sin(time * 2.1) * r * 0.045;
      ctx.save(); ctx.translate(-r * 0.52, -r * 0.78 + sunBob);
      for (var i = 0; i < 9; i++) {
        var ra = (i / 9) * Math.PI * 2 + time * 0.35;
        poly([[Math.cos(ra) * r * 0.42, Math.sin(ra) * r * 0.42],
          [Math.cos(ra + 0.16) * r * 0.42, Math.sin(ra + 0.16) * r * 0.42],
          [Math.cos(ra + 0.08) * r * 0.68, Math.sin(ra + 0.08) * r * 0.68]], A('#f59e0b'));
      }
      circ(0, 0, r * 0.46, A('#facc15'), 'rgba(255,255,255,0.8)', 2.6);
      glowEye(-r * 0.16, -r * 0.08, r * 0.11, '#b45309');
      glowEye(r * 0.16, -r * 0.08, r * 0.11, '#b45309');
      ctx.strokeStyle = A('#92400e'); ctx.lineWidth = Math.max(2.5, r * 0.055); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.2, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      ctx.restore();
      /* Cabeza luna (derecha) */
      var moonBob = Math.sin(time * 2.1 + Math.PI) * r * 0.045;
      ctx.save(); ctx.translate(r * 0.52, -r * 0.78 + moonBob);
      circ(0, 0, r * 0.46, A('#e2e8f0'), 'rgba(255,255,255,0.85)', 2.6);
      circ(r * 0.2, -r * 0.1, r * 0.38, 'rgba(15,23,42,0.92)');
      glowEye(-r * 0.18, -r * 0.08, r * 0.11, '#38bdf8');
      ctx.strokeStyle = A('#475569'); ctx.lineWidth = Math.max(2.5, r * 0.055); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-r * 0.12, r * 0.18, r * 0.16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      circ(-r * 0.3, r * 0.22, r * 0.07, 'rgba(148,163,184,0.8)');
      ctx.restore();
    },

    /* Carcelero de Estrellas: cadenas, llaves y jaula de estrellas. */
    'carcelero-estrellas': function (r, time, color, dark, A, e) {
      mantle(r, color, dark, 0.98);
      /* Jaula alrededor del cuerpo */
      ctx.strokeStyle = A('rgba(148,163,184,0.9)'); ctx.lineWidth = Math.max(3.5, r * 0.08);
      ctx.beginPath(); ctx.arc(0, r * 0.08, r * 1.34, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = Math.max(3, r * 0.065);
      [-0.95, -0.48, 0, 0.48, 0.95].forEach(function (ox) {
        var topY = r * 0.08 - Math.sqrt(Math.max(0, 1.34 * 1.34 - ox * ox)) * r;
        var botY = r * 0.08 + Math.sqrt(Math.max(0, 1.34 * 1.34 - ox * ox)) * r;
        line([[ox * r, topY], [ox * r, botY]], A('rgba(148,163,184,0.75)'), Math.max(3, r * 0.065));
      });
      /* Estrellas prisioneras dentro de la jaula */
      [[-0.78, -0.55], [0.82, -0.4], [-0.9, 0.55], [0.72, 0.78], [0.15, -1.05]].forEach(function (pt, i) {
        var tw = 0.6 + 0.4 * Math.sin(time * 2.8 + i * 1.7);
        ctx.save(); ctx.globalAlpha = tw;
        circ(pt[0] * r, pt[1] * r, r * 0.09, A('#fef9c3'));
        ctx.strokeStyle = A('#fde68a'); ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pt[0] * r - r * 0.16, pt[1] * r); ctx.lineTo(pt[0] * r + r * 0.16, pt[1] * r);
        ctx.moveTo(pt[0] * r, pt[1] * r - r * 0.16); ctx.lineTo(pt[0] * r, pt[1] * r + r * 0.16);
        ctx.stroke();
        ctx.restore();
      });
      /* Cadenas cruzadas con candado */
      ctx.strokeStyle = A('#94a3b8'); ctx.lineWidth = Math.max(3.5, r * 0.08);
      ctx.setLineDash([r * 0.14, r * 0.09]);
      ctx.beginPath(); ctx.moveTo(-r * 0.85, -r * 0.55); ctx.lineTo(r * 0.85, r * 0.75); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.85, -r * 0.55); ctx.lineTo(-r * 0.85, r * 0.75); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = A('#f59e0b');
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-r * 0.24, r * 0.02, r * 0.48, r * 0.44, r * 0.1);
      else ctx.rect(-r * 0.24, r * 0.02, r * 0.48, r * 0.44);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = A('#cbd5e1'); ctx.lineWidth = Math.max(3.5, r * 0.08);
      ctx.beginPath(); ctx.arc(0, r * 0.04, r * 0.17, Math.PI, Math.PI * 2); ctx.stroke();
      circ(0, r * 0.2, r * 0.08, '#451a03');
      line([[0, r * 0.24], [0, r * 0.38]], '#451a03', Math.max(3, r * 0.07));
      /* Llave enorme */
      ctx.save(); ctx.translate(r * 1.18, r * 0.52); ctx.rotate(0.5 + Math.sin(time * 1.7) * 0.06);
      ctx.strokeStyle = A('#fbbf24'); ctx.lineWidth = Math.max(4.5, r * 0.11); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -r * 0.62, r * 0.24, 0, Math.PI * 2); ctx.stroke();
      line([[0, -r * 0.38], [0, r * 0.62]], A('#fbbf24'), Math.max(4.5, r * 0.11));
      line([[0, r * 0.34], [r * 0.3, r * 0.34]], A('#fbbf24'), Math.max(4, r * 0.1));
      line([[0, r * 0.62], [r * 0.38, r * 0.62]], A('#fbbf24'), Math.max(4, r * 0.1));
      ctx.restore();
      /* Yelmo de carcelero con rejilla */
      poly([[-r * 0.48, -r * 0.52], [-r * 0.48, -r * 1.18], [0, -r * 1.42], [r * 0.48, -r * 1.18], [r * 0.48, -r * 0.52]],
        A('#1e293b'), A('#94a3b8'), 3);
      [-0.3, -0.1, 0.1, 0.3].forEach(function (ox) {
        line([[ox * r, -r * 1.16], [ox * r, -r * 0.56]], A('rgba(148,163,184,0.9)'), Math.max(3, r * 0.07));
      });
      glowEye(-r * 0.2, -r * 0.92, r * 0.11, '#fde68a');
      glowEye(r * 0.2, -r * 0.92, r * 0.11, '#fde68a');
      circ(0, -r * 1.34, r * 0.1, A('#fef9c3'), 'rgba(255,255,255,0.8)', 2);
    },

    /* El Hambre Primera: núcleo agujero negro con boca del Vacío. */
    'hambre-primera': function (r, time, color, dark, A, e) {
      tentacleSet(r, A('rgba(76,5,25,0.95)'), time, e.wobble, 8, 0.85);
      /* Corona de espinas del Vacío */
      for (var i = 0; i < 9; i++) {
        var a = -Math.PI * 0.92 + (i / 8) * Math.PI * 0.84;
        var len = r * (0.42 + (i % 2) * 0.22);
        poly([[Math.cos(a - 0.09) * r * 0.98, Math.sin(a - 0.09) * r * 0.98],
          [Math.cos(a) * (r * 0.98 + len), Math.sin(a) * (r * 0.98 + len)],
          [Math.cos(a + 0.09) * r * 0.98, Math.sin(a + 0.09) * r * 0.98]],
          A('#2a0a1e'), A('rgba(255,46,99,0.8)'), 2);
      }
      /* Cuerpo oscuro que rodea el núcleo */
      var bodyGrad = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.25);
      bodyGrad.addColorStop(0, 'rgba(20,2,14,0.35)');
      bodyGrad.addColorStop(0.62, dark);
      bodyGrad.addColorStop(1, '#0a0210');
      circ(0, 0, r * 1.08, bodyGrad, 'rgba(255,255,255,0.5)', 2.6);
      /* Ojos hambrientos en la oscuridad */
      glowEye(-r * 0.72, -r * 0.62, r * 0.11, '#ff2e63');
      glowEye(r * 0.72, -r * 0.62, r * 0.11, '#ff2e63');
      glowEye(-r * 0.85, r * 0.42, r * 0.09, '#c084fc');
      glowEye(r * 0.85, r * 0.42, r * 0.09, '#c084fc');
      /* Boca del Vacío: dientes alrededor del agujero negro */
      mawTeeth(0, 0, r * 0.86, r * 0.86, 18, r * 0.26, time * 0.22);
      blackHoleCore(r, time, 1.28);
      /* Estrellas cayendo en espiral hacia el núcleo */
      for (var s = 0; s < 8; s++) {
        var prog = ((time * 0.32 + s / 8) % 1);
        var ang = prog * Math.PI * 3.4 + s * 1.7;
        var dist = r * (1.75 - prog * 1.05);
        ctx.globalAlpha = 0.25 + prog * 0.75;
        circ(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.82, r * 0.055 * (1.3 - prog * 0.7),
          A(s % 2 ? '#fef9c3' : '#f9a8d4'));
        ctx.globalAlpha = 1;
      }
    },

    /* ---- Ecos del Vacío (Desafío semanal): silueta propia ---- */
    /* La Campana Ahogada: campana de puerto con badajo-ojo y algas. */
    'campana-ahogada': function (r, time, color, dark, A, e) {
      var sway = Math.sin(time * 1.8 + e.wobble) * 0.08;
      ctx.save(); ctx.rotate(sway);
      line([[0, -r * 1.55], [0, -r * 1.05]], A('#94a3b8'), Math.max(4, r * 0.1));
      circ(0, -r * 1.12, r * 0.17, null, A('#cbd5e1'), Math.max(3.5, r * 0.08));
      var bell = ctx.createLinearGradient(-r * 0.8, 0, r * 0.8, 0);
      bell.addColorStop(0, A('#0c2a4a')); bell.addColorStop(0.5, color); bell.addColorStop(1, A('#082f49'));
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, -r * 1.02);
      ctx.quadraticCurveTo(-r * 0.78, -r * 0.72, -r * 0.82, r * 0.28);
      ctx.lineTo(-r * 1.02, r * 0.72); ctx.lineTo(r * 1.02, r * 0.72);
      ctx.lineTo(r * 0.82, r * 0.28);
      ctx.quadraticCurveTo(r * 0.78, -r * 0.72, r * 0.34, -r * 1.02);
      ctx.closePath(); ctx.fillStyle = bell; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = A('rgba(8,47,73,0.9)');
      ctx.fillRect(-r * 0.9, r * 0.5, r * 1.8, r * 0.22);
      line([[-r * 0.5, -r * 0.62], [-r * 0.3, -r * 0.1], [-r * 0.52, r * 0.42]], 'rgba(224,242,254,0.65)', Math.max(2, r * 0.045));
      /* Algas colgando del borde */
      for (var i = -3; i <= 3; i++) {
        var w = Math.sin(time * 2.6 + i * 1.4) * r * 0.08;
        line([[i * r * 0.26, r * 0.72], [i * r * 0.28 + w, r * 1.12]],
          A(i % 2 ? '#15803d' : '#22c55e'), Math.max(3.5, r * 0.08));
      }
      /* Badajo-ojo */
      line([[0, r * 0.4], [Math.sin(time * 2.2) * r * 0.3, r * 0.86]], A('#78350f'), Math.max(4, r * 0.09));
      glowEye(Math.sin(time * 2.2) * r * 0.3, r * 0.95, r * 0.2, '#7dd3fc');
      glowEye(-r * 0.34, -r * 0.42, r * 0.11, '#bae6fd');
      glowEye(r * 0.34, -r * 0.42, r * 0.11, '#bae6fd');
      ctx.restore();
      /* Anillos de campanada */
      ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(time * 3);
      ctx.strokeStyle = color; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, r * (1.35 + 0.12 * Math.sin(time * 3)), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    },

    /* El Cartógrafo Ciego: manto de mapa, brújula y ojos vendados. */
    'cartografo-ciego': function (r, time, color, dark, A, e) {
      mantle(r, color, dark, 0.92);
      /* Rutas del mapa sobre el manto */
      ctx.strokeStyle = A('rgba(253,230,138,0.75)'); ctx.lineWidth = Math.max(2, r * 0.04);
      ctx.setLineDash([r * 0.1, r * 0.08]);
      ctx.beginPath(); ctx.moveTo(-r * 0.62, r * 0.78);
      ctx.quadraticCurveTo(-r * 0.2, r * 0.1, r * 0.3, r * 0.42);
      ctx.quadraticCurveTo(r * 0.62, r * 0.62, r * 0.58, r * 0.95); ctx.stroke();
      ctx.setLineDash([]);
      circ(-r * 0.62, r * 0.78, r * 0.07, A('#fde68a'));
      line([[r * 0.5, r * 0.88], [r * 0.66, r * 1.04]], A('#f87171'), Math.max(3, r * 0.06));
      line([[r * 0.66, r * 0.88], [r * 0.5, r * 1.04]], A('#f87171'), Math.max(3, r * 0.06));
      /* Cabeza vendada */
      circ(0, -r * 0.72, r * 0.42, A('#fef3c7'), 'rgba(255,255,255,0.6)', 2.2);
      ctx.save(); ctx.translate(0, -r * 0.8); ctx.rotate(-0.12);
      ctx.fillStyle = A('#78350f'); ctx.fillRect(-r * 0.46, -r * 0.13, r * 0.92, r * 0.26);
      ctx.restore();
      ell(0, -r * 0.48, r * 0.1, r * 0.06, 0, '#451a03');
      /* Brújula enorme al pecho */
      circ(0, r * 0.08, r * 0.4, A('#451a03'), color, Math.max(3, r * 0.07));
      circ(0, r * 0.08, r * 0.32, A('#fef3c7'));
      var na = time * 1.4;
      poly([[Math.cos(na) * r * 0.28, r * 0.08 + Math.sin(na) * r * 0.28],
        [Math.cos(na + 2.6) * r * 0.1, r * 0.08 + Math.sin(na + 2.6) * r * 0.1],
        [Math.cos(na - 2.6) * r * 0.1, r * 0.08 + Math.sin(na - 2.6) * r * 0.1]], A('#dc2626'));
      poly([[Math.cos(na + Math.PI) * r * 0.28, r * 0.08 + Math.sin(na + Math.PI) * r * 0.28],
        [Math.cos(na + 2.6) * r * 0.1, r * 0.08 + Math.sin(na + 2.6) * r * 0.1],
        [Math.cos(na - 2.6) * r * 0.1, r * 0.08 + Math.sin(na - 2.6) * r * 0.1]], A('#334155'));
      circ(0, r * 0.08, r * 0.07, A('#78350f'));
      /* Pergaminos a los lados */
      [-1, 1].forEach(function (side) {
        ctx.save(); ctx.translate(side * r * 1.02, r * 0.3); ctx.rotate(side * 0.35);
        ctx.fillStyle = A('#fef3c7'); ctx.fillRect(-r * 0.16, -r * 0.52, r * 0.32, r * 1.04);
        ell(0, -r * 0.52, r * 0.16, r * 0.08, 0, A('#fde68a'));
        ell(0, r * 0.52, r * 0.16, r * 0.08, 0, A('#fde68a'));
        ctx.restore();
      });
    },

    /* La Sembradora de Dientes: planta-boca con dientes-semilla. */
    'sembradora-dientes': function (r, time, color, dark, A, e) {
      /* Raíces */
      for (var i = -2; i <= 2; i++) {
        line([[i * r * 0.22, r * 0.72], [i * r * 0.42, r * 1.28]],
          A('#3f6212'), Math.max(4, r * 0.1));
      }
      /* Hojas-brazos */
      [-1, 1].forEach(function (side) {
        var wave = Math.sin(time * 2.4 + side) * r * 0.08;
        ell(side * r * 0.98, -r * 0.18 + wave, r * 0.42, r * 0.18, side * -0.6,
          A('rgba(101,163,13,0.95)'), 'rgba(255,255,255,0.45)', 2);
        ell(side * r * 0.88, r * 0.34 - wave, r * 0.34, r * 0.15, side * 0.5,
          A('rgba(77,124,15,0.95)'), 'rgba(255,255,255,0.4)', 2);
      });
      /* Tallo-cuerpo */
      var grad = ctx.createLinearGradient(0, -r * 0.8, 0, r * 0.9);
      grad.addColorStop(0, color); grad.addColorStop(1, A('#1a2e05'));
      ell(0, r * 0.18, r * 0.66, r * 0.82, 0, grad, 'rgba(255,255,255,0.55)', 2.6);
      /* Boca-brote con dientes */
      var open = 1 + Math.sin(time * 2.8) * 0.1;
      ell(0, -r * 0.52, r * 0.52, r * 0.4 * open, 0, '#0c1a02', color, Math.max(3.5, r * 0.08));
      mawTeeth(0, -r * 0.52, r * 0.46, r * 0.34 * open, 12, r * 0.2, 0);
      glowEye(-r * 0.3, r * 0.08, r * 0.12, '#d9f99d');
      glowEye(r * 0.3, r * 0.08, r * 0.12, '#d9f99d');
      /* Dientes-semilla en el vientre */
      [-0.34, 0, 0.34].forEach(function (ox, idx) {
        poly([[ox * r - r * 0.11, r * 0.52], [ox * r + r * 0.11, r * 0.52],
          [ox * r, r * (0.86 + (idx === 1 ? 0.1 : 0))]], A('#fef9c3'),
          'rgba(255,255,255,0.6)', 1.8);
      });
      /* Brote en la cabeza */
      line([[0, -r * 0.92], [r * 0.06, -r * 1.3]], A('#65a30d'), Math.max(3.5, r * 0.08));
      ell(-r * 0.2, -r * 1.28, r * 0.26, r * 0.12, -0.6, A('#a3e635'));
      ell(r * 0.3, -r * 1.36, r * 0.24, r * 0.11, 0.55, A('#bef264'));
    },

    /* El Relojero Hueco: reloj de pecho con agujas y engranajes. */
    'relojero-hueco': function (r, time, color, dark, A, e) {
      mantle(r, A('#64748b'), dark, 0.9);
      /* Engranajes a los lados */
      [-1, 1].forEach(function (side, gi) {
        ctx.save(); ctx.translate(side * r * 1.02, -r * 0.28 + gi * r * 0.5);
        ctx.rotate(time * (side > 0 ? -0.9 : 0.9));
        for (var t = 0; t < 8; t++) {
          var a = t / 8 * Math.PI * 2;
          poly([[Math.cos(a - 0.16) * r * 0.3, Math.sin(a - 0.16) * r * 0.3],
            [Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44],
            [Math.cos(a + 0.16) * r * 0.3, Math.sin(a + 0.16) * r * 0.3]],
            A('#94a3b8'), 'rgba(255,255,255,0.5)', 1.8);
        }
        circ(0, 0, r * 0.3, A('#334155'), color, 2.4);
        circ(0, 0, r * 0.1, A('#0f172a'));
        ctx.restore();
      });
      /* Cabeza con monóculo */
      circ(0, -r * 0.74, r * 0.4, A('#e2e8f0'), 'rgba(255,255,255,0.6)', 2.2);
      glowEye(-r * 0.16, -r * 0.78, r * 0.11, '#38bdf8');
      circ(r * 0.17, -r * 0.78, r * 0.17, null, A('#fbbf24'), Math.max(3, r * 0.06));
      glowEye(r * 0.17, -r * 0.78, r * 0.09, '#fbbf24');
      line([[r * 0.3, -r * 0.66], [r * 0.42, -r * 0.3]], A('#fbbf24'), Math.max(2, r * 0.04));
      ell(0, -r * 0.5, r * 0.12, r * 0.05, 0, '#334155');
      /* Reloj de pecho */
      circ(0, r * 0.22, r * 0.56, A('#0f172a'), color, Math.max(4, r * 0.09));
      circ(0, r * 0.22, r * 0.47, A('#f8fafc'));
      for (var h = 0; h < 12; h++) {
        var ha = h / 12 * Math.PI * 2;
        line([[Math.cos(ha) * r * 0.38, r * 0.22 + Math.sin(ha) * r * 0.38],
          [Math.cos(ha) * r * 0.44, r * 0.22 + Math.sin(ha) * r * 0.44]],
          '#334155', Math.max(2, r * 0.04));
      }
      var minA = time * 1.9 - Math.PI / 2, hourA = time * 0.32 - Math.PI / 2;
      line([[0, r * 0.22], [Math.cos(hourA) * r * 0.26, r * 0.22 + Math.sin(hourA) * r * 0.26]],
        '#0f172a', Math.max(4, r * 0.08));
      line([[0, r * 0.22], [Math.cos(minA) * r * 0.4, r * 0.22 + Math.sin(minA) * r * 0.4]],
        A('#dc2626'), Math.max(3, r * 0.055));
      circ(0, r * 0.22, r * 0.07, A('#fbbf24'));
      /* Grieta en la esfera */
      line([[r * 0.2, -r * 0.14], [r * 0.08, r * 0.16], [r * 0.24, r * 0.48]],
        'rgba(15,23,42,0.75)', Math.max(2, r * 0.04));
    },

    /* La Duquesa de Humo: velo, abanico y cuerpo que se deshace. */
    'duquesa-humo': function (r, time, color, dark, A, e) {
      /* Humo que la rodea */
      for (var s = 0; s < 7; s++) {
        var sa = s / 7 * Math.PI * 2 + time * 0.55;
        var sd = r * (0.95 + 0.16 * Math.sin(time * 2 + s * 1.7));
        ctx.save(); ctx.globalAlpha = 0.3;
        circ(Math.cos(sa) * sd, Math.sin(sa) * sd * 0.9 + r * 0.1,
          r * (0.3 + 0.08 * Math.sin(time * 2.6 + s)), A('#8b7bb8'));
        ctx.restore();
      }
      mantle(r, color, dark, 0.84);
      /* Rostro pálido con velo */
      ell(0, -r * 0.7, r * 0.34, r * 0.42, 0, A('#f5f3ff'), 'rgba(255,255,255,0.65)', 2.2);
      ctx.save(); ctx.globalAlpha = 0.4;
      poly([[-r * 0.42, -r * 1.08], [r * 0.42, -r * 1.08], [r * 0.56, r * 0.1], [-r * 0.56, r * 0.1]],
        A('#ddd6fe'));
      ctx.restore();
      glowEye(-r * 0.14, -r * 0.76, r * 0.1, '#a78bfa');
      glowEye(r * 0.14, -r * 0.76, r * 0.1, '#a78bfa');
      ell(0, -r * 0.52, r * 0.09, r * 0.05, 0, A('#7e22ce'));
      /* Diadema de humo */
      poly([[-r * 0.4, -r * 1.06], [-r * 0.3, -r * 1.34], [-r * 0.1, -r * 1.14],
        [0, -r * 1.44], [r * 0.12, -r * 1.14], [r * 0.32, -r * 1.34], [r * 0.42, -r * 1.06]],
        A('#4c1d95'), A('#c4b5fd'), 2.2);
      circ(0, -r * 1.16, r * 0.08, A('#e9d5ff'));
      /* Abanico abierto */
      ctx.save(); ctx.translate(r * 0.78, r * 0.42); ctx.rotate(-0.5 + Math.sin(time * 2.2) * 0.1);
      for (var f = -2; f <= 2; f++) {
        ctx.save(); ctx.rotate(f * 0.34);
        poly([[0, 0], [-r * 0.13, -r * 0.78], [r * 0.13, -r * 0.78]],
          A(f % 2 ? '#7c3aed' : '#a78bfa'), 'rgba(255,255,255,0.55)', 1.8);
        ctx.restore();
      }
      circ(0, 0, r * 0.09, A('#fbbf24'));
      ctx.restore();
      /* Collar de perlas de humo */
      for (var p = -2; p <= 2; p++) {
        circ(p * r * 0.16, -r * 0.3 + Math.abs(p) * r * 0.05, r * 0.055, A('#ede9fe'));
      }
    },

    /* El Arponero Sin Mar: sombrero, arpón con cadena y red. */
    'arponero-sin-mar': function (r, time, color, dark, A, e) {
      mantle(r, color, dark, 0.9);
      /* Red al hombro */
      ctx.strokeStyle = A('rgba(153,246,228,0.55)'); ctx.lineWidth = Math.max(1.8, r * 0.035);
      for (var n = -2; n <= 2; n++) {
        ctx.beginPath(); ctx.moveTo(-r * 0.85, r * (0.05 + n * 0.16));
        ctx.quadraticCurveTo(-r * 0.45, r * (0.3 + n * 0.16), -r * 0.1, r * (0.05 + n * 0.16)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-r * (0.75 - Math.abs(n) * 0.08), -r * 0.28);
        ctx.quadraticCurveTo(-r * (0.5 - Math.abs(n) * 0.05), r * 0.3,
          -r * (0.75 - Math.abs(n) * 0.08), r * 0.72); ctx.stroke();
      }
      /* Rostro curtido y barba de salitre */
      circ(0, -r * 0.7, r * 0.4, A('#99f6e4'), 'rgba(255,255,255,0.6)', 2.2);
      for (var b = -2; b <= 2; b++) {
        line([[b * r * 0.13, -r * 0.46], [b * r * 0.16, -r * 0.08]],
          A('#f0fdfa'), Math.max(3.5, r * 0.09));
      }
      glowEye(-r * 0.16, -r * 0.76, r * 0.11, '#2dd4bf');
      line([[r * 0.06, -r * 0.86], [r * 0.28, -r * 0.68]], '#04201d', Math.max(3, r * 0.06));
      /* Sombrero de ala ancha */
      ell(0, -r * 1.02, r * 0.72, r * 0.18, -0.06, A('#134e4a'), color, 2.4);
      poly([[-r * 0.4, -r * 1.04], [-r * 0.3, -r * 1.42], [r * 0.3, -r * 1.42], [r * 0.4, -r * 1.04]],
        A('#0f766e'), 'rgba(255,255,255,0.55)', 2.2);
      /* Arpón enorme con cadena */
      ctx.save(); ctx.translate(r * 0.92, r * 0.05); ctx.rotate(0.42 + Math.sin(time * 1.9) * 0.05);
      line([[0, r * 0.95], [0, -r * 0.95]], A('#a16207'), Math.max(4.5, r * 0.1));
      poly([[0, -r * 1.42], [r * 0.2, -r * 0.82], [r * 0.05, -r * 0.92],
        [-r * 0.05, -r * 0.92], [-r * 0.2, -r * 0.82]], A('#e2e8f0'),
        'rgba(255,255,255,0.7)', 2);
      ctx.strokeStyle = A('rgba(203,213,225,0.8)'); ctx.lineWidth = Math.max(2.4, r * 0.05);
      ctx.setLineDash([r * 0.09, r * 0.07]);
      ctx.beginPath(); ctx.moveTo(0, r * 0.9);
      ctx.quadraticCurveTo(-r * 0.55, r * 1.25, -r * 1.05, r * 0.95); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      /* Cinturón de anzuelos */
      line([[-r * 0.5, r * 0.62], [r * 0.5, r * 0.62]], A('#78350f'), Math.max(4, r * 0.09));
      [-0.3, 0, 0.3].forEach(function (ox) {
        ctx.strokeStyle = A('#e2e8f0'); ctx.lineWidth = Math.max(2.4, r * 0.05);
        ctx.beginPath(); ctx.arc(ox * r, r * 0.76, r * 0.09, Math.PI * 0.1, Math.PI * 1.35); ctx.stroke();
      });
    },

    /* El Vidriero Ciego: cuerpo de botella, soplador y esquirlas. */
    'vidriero-ciego': function (r, time, color, dark, A, e) {
      /* Esquirlas orbitando */
      for (var s = 0; s < 6; s++) {
        var sa = s / 6 * Math.PI * 2 + time * 0.8;
        crystalShard(Math.cos(sa) * r * 1.22, Math.sin(sa) * r * 1.05,
          r * 0.34, r * 0.11, sa + Math.PI / 2,
          A('rgba(207,250,254,0.85)'), A('#a5f3fc'));
      }
      /* Cuerpo-botella de vidrio */
      var glass = ctx.createLinearGradient(-r * 0.7, 0, r * 0.7, 0);
      glass.addColorStop(0, A('rgba(8,51,68,0.96)'));
      glass.addColorStop(0.5, A('rgba(103,232,249,0.55)'));
      glass.addColorStop(1, A('rgba(8,51,68,0.96)'));
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, -r * 0.72);
      ctx.quadraticCurveTo(-r * 0.78, -r * 0.3, -r * 0.72, r * 0.55);
      ctx.quadraticCurveTo(-r * 0.68, r * 1.05, 0, r * 1.08);
      ctx.quadraticCurveTo(r * 0.68, r * 1.05, r * 0.72, r * 0.55);
      ctx.quadraticCurveTo(r * 0.78, -r * 0.3, r * 0.3, -r * 0.72);
      ctx.closePath(); ctx.fillStyle = glass; ctx.fill();
      ctx.strokeStyle = 'rgba(224,242,254,0.85)'; ctx.lineWidth = 2.8; ctx.stroke();
      /* Brillo y grietas */
      line([[-r * 0.48, -r * 0.3], [-r * 0.56, r * 0.55]], 'rgba(255,255,255,0.75)', Math.max(3.5, r * 0.09));
      line([[r * 0.3, -r * 0.45], [r * 0.14, r * 0.05], [r * 0.36, r * 0.5]],
        'rgba(224,242,254,0.8)', Math.max(2, r * 0.045));
      /* Núcleo luminoso dentro del vidrio */
      circ(0, r * 0.34, r * 0.3, A('rgba(103,232,249,0.5)'));
      glowEye(0, r * 0.34, r * 0.17, '#a5f3fc');
      /* Cuello y boca de botella con tapón */
      ctx.fillStyle = A('rgba(8,51,68,0.96)');
      ctx.fillRect(-r * 0.3, -r * 1.18, r * 0.6, r * 0.48);
      ctx.strokeStyle = 'rgba(224,242,254,0.85)'; ctx.lineWidth = 2.4;
      ctx.strokeRect(-r * 0.3, -r * 1.18, r * 0.6, r * 0.48);
      poly([[-r * 0.24, -r * 1.18], [-r * 0.18, -r * 1.46], [r * 0.18, -r * 1.46], [r * 0.24, -r * 1.18]],
        A('#a16207'), 'rgba(255,255,255,0.55)', 2);
      /* Ojos cerrados tras el vidrio */
      line([[-r * 0.34, -r * 0.5], [-r * 0.12, -r * 0.44]], '#083344', Math.max(3, r * 0.06));
      line([[r * 0.12, -r * 0.44], [r * 0.34, -r * 0.5]], '#083344', Math.max(3, r * 0.06));
      /* Tubo de soplar */
      ctx.save(); ctx.translate(r * 0.85, r * 0.55); ctx.rotate(-0.7);
      line([[0, r * 0.7], [0, -r * 0.55]], A('#94a3b8'), Math.max(4, r * 0.09));
      circ(0, -r * 0.72, r * 0.2 + 0.03 * r * Math.sin(time * 3), A('rgba(165,243,252,0.75)'),
        'rgba(255,255,255,0.8)', 2);
      ctx.restore();
    },

    /* El Cantor del Fondo: boca-coro, notas y manto de partitura. */
    'cantor-del-fondo': function (r, time, color, dark, A, e) {
      tentacleSet(r, A('rgba(80,7,36,0.95)'), time, e.wobble, 6, 0.62);
      mantle(r, color, dark, 0.94);
      /* Pentagrama sobre el manto */
      ctx.strokeStyle = A('rgba(253,224,71,0.6)'); ctx.lineWidth = Math.max(1.8, r * 0.035);
      for (var l = 0; l < 5; l++) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.66, r * (0.42 + l * 0.13));
        ctx.quadraticCurveTo(0, r * (0.34 + l * 0.13), r * 0.66, r * (0.42 + l * 0.13));
        ctx.stroke();
      }
      /* Notas flotando */
      [[-0.95, -0.75], [0.95, -0.55], [-1.05, 0.15], [1.05, 0.35]].forEach(function (pt, idx) {
        var bob = Math.sin(time * 2.6 + idx * 1.8) * r * 0.09;
        var nx = pt[0] * r, ny = pt[1] * r + bob;
        ell(nx, ny, r * 0.13, r * 0.1, -0.4, A('#fde68a'));
        line([[nx + r * 0.11, ny - r * 0.03], [nx + r * 0.11, ny - r * 0.42]],
          A('#fde68a'), Math.max(3, r * 0.06));
        poly([[nx + r * 0.11, ny - r * 0.42], [nx + r * 0.3, ny - r * 0.3],
          [nx + r * 0.11, ny - r * 0.18]], A('#f472b6'));
      });
      /* Cabeza-coro: boca enorme cantando */
      circ(0, -r * 0.62, r * 0.48, A('#500724'), 'rgba(255,255,255,0.6)', 2.6);
      var open = 1 + Math.sin(time * 3.4) * 0.14;
      ell(0, -r * 0.52, r * 0.3, r * 0.26 * open, 0, '#1a020d', color, Math.max(3.5, r * 0.07));
      mawTeeth(0, -r * 0.52, r * 0.26, r * 0.22 * open, 10, r * 0.13, 0);
      ell(0, -r * 0.44, r * 0.13, r * 0.09, 0, A('#be123c'));
      /* Ojos cerrados de cantor y cejas */
      line([[-r * 0.36, -r * 0.92], [-r * 0.14, -r * 0.86]], A('#fda4af'), Math.max(3.5, r * 0.07));
      line([[r * 0.14, -r * 0.86], [r * 0.36, -r * 0.92]], A('#fda4af'), Math.max(3.5, r * 0.07));
      /* Corona de notas */
      for (var c = -2; c <= 2; c++) {
        var cx = c * r * 0.26, cy = -r * (1.22 - Math.abs(c) * 0.09);
        ell(cx, cy, r * 0.1, r * 0.08, -0.4, A('#fbbf24'));
        line([[cx + r * 0.09, cy], [cx + r * 0.09, cy - r * 0.3]], A('#fbbf24'), Math.max(2.6, r * 0.05));
      }
      /* Anillos de canto */
      ctx.save(); ctx.globalAlpha = 0.32 + 0.18 * Math.sin(time * 3.4);
      ctx.strokeStyle = color; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, -r * 0.4, r * (1.3 + 0.14 * Math.sin(time * 3.4)), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  };

  function drawBoss(e, r, time, flash, deathP) {
    var def = e.def || {};
    var id = e.twin ? 'gemelos-eclipse' : def.id;
    var color = flash ? '#ffffff' : e.color;
    var dark = flash ? '#e2e8f0' : 'rgba(10,8,28,0.96)';
    function A(hex) { return flash ? '#f1f5f9' : hex; }
    /* Entrada: crece con un anillo de choque */
    var enter = Math.min(1, (e.age == null ? 10 : e.age) / 0.75);
    var scale = 0.55 + 0.45 * (1 - Math.pow(1 - enter, 3));
    if (enter < 1 && !deathP) {
      ctx.save();
      ctx.globalAlpha = (1 - enter) * 0.8;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, r * (1.2 + enter * 2.1), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    /* Muerte: tiembla, se agrieta, colapsa y se desvanece. */
    if (deathP != null) {
      var shakeAmp = deathP < 0.34 ? r * 0.05 * (1 - deathP / 0.34) : 0;
      ctx.translate((Math.random() - 0.5) * shakeAmp * 2, (Math.random() - 0.5) * shakeAmp * 2);
      var collapse = deathP < 0.32 ? 1 : Math.max(0.12, 1 - (deathP - 0.32) / 0.68 * 0.88);
      ctx.scale(scale * (1 + (1 - collapse) * 0.35), scale * collapse);
      ctx.globalAlpha = deathP < 0.5 ? 1 : Math.max(0, 1 - (deathP - 0.5) / 0.5);
    } else {
      ctx.scale(scale, scale);
    }
    var bob = Math.sin(time * 2 + e.wobble) * r * 0.045;
    ctx.translate(0, bob);

    /* Aura */
    var aura = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.9);
    aura.addColorStop(0, 'rgba(255,255,255,0.10)');
    aura.addColorStop(0.55, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color;
    ctx.globalAlpha *= 0.45;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([16, 12]);
    ctx.beginPath(); ctx.arc(0, 0, r * 1.5, time * 0.7, time * 0.7 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = deathP != null && deathP >= 0.5
      ? Math.max(0, 1 - (deathP - 0.5) / 0.5) : 1;

    ctx.shadowColor = e.color; ctx.shadowBlur = 24;
    var art = BOSS_ART[id] || BOSS_ART['hambre-primera'];
    art(r, time, color, dark, A, e);
    ctx.shadowBlur = 0;

    /* Grietas de luz durante la muerte */
    if (deathP != null && deathP > 0.04) {
      var crackAlpha = Math.min(1, deathP / 0.3);
      ctx.globalAlpha = crackAlpha * (deathP < 0.5 ? 1 : Math.max(0, 1 - (deathP - 0.5) / 0.5));
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, r * 0.045);
      ctx.lineCap = 'round';
      var cracks = [
        [[-r * 0.7, -r * 0.9], [-r * 0.3, -r * 0.4], [-r * 0.55, r * 0.15], [-r * 0.2, r * 0.7]],
        [[r * 0.65, -r * 0.95], [r * 0.3, -r * 0.35], [r * 0.6, r * 0.25], [r * 0.25, r * 0.85]],
        [[0, -r * 1.25], [r * 0.12, -r * 0.6], [-r * 0.08, 0], [r * 0.1, r * 0.65], [0, r * 1.15]],
        [[-r * 0.95, r * 0.1], [-r * 0.4, r * 0.3], [r * 0.15, r * 0.12], [r * 0.8, r * 0.4]]
      ];
      cracks.forEach(function (pts) {
        ctx.beginPath();
        pts.forEach(function (pt, i) { if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]); });
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    /* Fases visibles: grietas y aura crecen en Fase II y III. */
    if (!deathP && (e.phase || 1) >= 2) {
      var phase = e.phase || 1;
      ctx.save();
      ctx.globalAlpha = phase === 3 ? 0.95 : 0.72;
      ctx.strokeStyle = phase === 3 ? '#fda4af' : '#fde68a';
      ctx.lineWidth = Math.max(2.4, r * 0.045);
      ctx.lineCap = 'round';
      var phaseCracks = [
        [[-r * 0.62, -r * 0.78], [-r * 0.28, -r * 0.34], [-r * 0.48, r * 0.18]],
        [[r * 0.58, -r * 0.82], [r * 0.26, -r * 0.3], [r * 0.5, r * 0.28]],
        [[0, -r * 1.05], [r * 0.1, -r * 0.45], [-r * 0.06, r * 0.25]]
      ];
      phaseCracks.slice(0, phase === 3 ? 3 : 2).forEach(function (pts) {
        ctx.beginPath();
        pts.forEach(function (pt, i) {
          if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
        });
        ctx.stroke();
      });
      ctx.strokeStyle = phase === 3 ? 'rgba(244,63,94,0.82)' : 'rgba(251,191,36,0.66)';
      ctx.lineWidth = phase === 3 ? 4 : 3;
      ctx.setLineDash([18, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r * (phase === 3 ? 1.68 : 1.58),
        -time * (phase === 3 ? 1.5 : 1), -time * (phase === 3 ? 1.5 : 1) + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (phase === 3) {
        for (var spike = 0; spike < 8; spike++) {
          var sa = spike / 8 * Math.PI * 2 + time * 0.7;
          line([[Math.cos(sa) * r * 1.32, Math.sin(sa) * r * 1.32],
            [Math.cos(sa) * r * 1.58, Math.sin(sa) * r * 1.58]], '#fb7185', 3.2);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* Fantasma de muerte: el Guardián colapsa, estalla en fragmentos y
     suelta su luz, que vuela hacia el Errante. */
  function drawDeathGhosts(run, camX, camY, time) {
    (run.deathGhosts || []).forEach(function (g) {
      var p = Math.min(1, g.t / g.duration);
      var sx = g.x - camX, sy = g.y - camY;
      if (sx < -320 || sy < -320 || sx > viewW + 320 || sy > viewH + 320) return;
      var r = g.radius * 1.18;
      ctx.save();
      ctx.translate(sx, sy);
      /* Sombra que se apaga */
      ctx.fillStyle = 'rgba(0,0,0,' + (0.42 * (1 - p)) + ')';
      ctx.beginPath();
      ctx.ellipse(0, r * 1.05, r * 1.05 * (1 - p * 0.5), r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      /* Pilar de luz al soltar el alma */
      if (p > 0.3) {
        var pillar = Math.sin(Math.min(1, (p - 0.3) / 0.7) * Math.PI);
        var grad = ctx.createLinearGradient(0, r * 1.2, 0, -r * 3.2);
        grad.addColorStop(0, 'rgba(253,224,71,0)');
        grad.addColorStop(0.35, 'rgba(253,224,71,' + (0.34 * pillar) + ')');
        grad.addColorStop(1, 'rgba(253,224,71,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(-r * 0.42, -r * 3.2, r * 0.84, r * 4.4);
      }
      /* El Guardián agrietándose y colapsando */
      if (p < 0.92) {
        drawBoss({
          def: g.def, twin: g.twin, color: g.color, wobble: g.wobble, age: 10
        }, r, time, p > 0.26 && p < 0.4, p);
      }
      /* Fragmentos que salen despedidos */
      if (p > 0.3) {
        var fp = Math.min(1, (p - 0.3) / 0.7);
        for (var i = 0; i < 14; i++) {
          var seed = g.seed + i * 137.5;
          var ang = (seed % 360) * Math.PI / 180;
          var dist = r * (0.4 + fp * (1.5 + (seed % 100) / 90));
          var fx = Math.cos(ang) * dist;
          var fy = Math.sin(ang) * dist - fp * r * 0.55 + fp * fp * r * 0.8;
          var fs = r * (0.16 - fp * 0.08) * (0.7 + (seed % 50) / 80);
          ctx.save();
          ctx.translate(fx, fy);
          ctx.rotate(ang + fp * (3 + (seed % 40) / 12));
          ctx.globalAlpha = 1 - fp;
          poly([[0, -fs], [fs * 0.8, fs * 0.6], [-fs * 0.8, fs * 0.6]], g.color,
            'rgba(255,255,255,0.7)', 1.6);
          ctx.restore();
        }
      }
      /* Anillo de choque */
      if (p > 0.3 && p < 0.85) {
        var rp = (p - 0.3) / 0.55;
        ctx.save();
        ctx.globalAlpha = (1 - rp) * 0.85;
        ctx.strokeStyle = g.color; ctx.lineWidth = 5 - rp * 3;
        ctx.beginPath(); ctx.arc(0, 0, r * (0.7 + rp * 2.5), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      /* Su luz vuela hacia el Errante */
      if (p > 0.42) {
        var sp = Math.min(1, (p - 0.42) / 0.58);
        var ease = sp * sp * (3 - 2 * sp);
        var soulX = sx + (run.x - camX - sx) * ease;
        var soulY = sy - r * 0.4 + (run.y - camY - r * 0.4 - (sy - r * 0.4)) * ease
          - Math.sin(ease * Math.PI) * r * 0.9;
        ctx.save();
        var soulGrad = ctx.createRadialGradient(soulX, soulY, 1, soulX, soulY, r * 0.62);
        soulGrad.addColorStop(0, 'rgba(255,255,255,0.98)');
        soulGrad.addColorStop(0.3, 'rgba(253,224,71,0.9)');
        soulGrad.addColorStop(1, 'rgba(253,224,71,0)');
        ctx.fillStyle = soulGrad;
        ctx.beginPath(); ctx.arc(soulX, soulY, r * 0.62, 0, Math.PI * 2); ctx.fill();
        circ(soulX, soulY, r * 0.17, '#ffffff');
        ctx.restore();
      }
    });
  }

  /* ---------- Variantes de criatura: mundo + corte del Guardián ----------
     Cada criatura común se ve distinta en cada mundo (apéndices y marcas)
     y lleva el emblema del Guardián de ese descenso: su propia corte. */
  function bossColorById(bossId) {
    if (!bossColors) {
      bossColors = {};
      AV.WORLDS.forEach(function (w) {
        w.bosses.forEach(function (b) { bossColors[b.id] = b.color; });
      });
      (AV.WEEKLY_ECOS || []).forEach(function (eco) {
        bossColors[eco.id] = eco.color;
      });
      (AV.SUNK_ECOS || []).forEach(function (eco) {
        bossColors[eco.id] = eco.color;
      });
    }
    return bossColors[bossId] || '#e2e8f0';
  }

  function drawWorldVariant(e, r, time, worldId) {
    ctx.save();
    if (worldId === 'ceniza') {
      /* Cristales de sal en el lomo y brasas en la piel */
      crystalShard(-r * 0.42, -r * 0.78, r * 0.42, r * 0.15, -0.4, 'rgba(254,243,199,0.85)', '#fde68a');
      crystalShard(r * 0.4, -r * 0.82, r * 0.34, r * 0.13, 0.45, 'rgba(254,243,199,0.75)', '#fde68a');
      ctx.fillStyle = 'rgba(251,146,60,' + (0.6 + 0.35 * Math.sin(time * 4 + e.wobble)) + ')';
      circ(r * 0.45, r * 0.52, r * 0.14, ctx.fillStyle);
      circ(-r * 0.52, r * 0.36, r * 0.1, ctx.fillStyle);
      circ(r * 0.05, r * 0.72, r * 0.09, ctx.fillStyle);
    } else if (worldId === 'jardin') {
      /* Brote con hojas y esporas en la piel */
      line([[0, -r * 0.85], [r * 0.08, -r * 1.28]], '#4ade80', Math.max(2.5, r * 0.09));
      ell(-r * 0.22, -r * 1.24, r * 0.3, r * 0.14, -0.65, 'rgba(74,222,128,0.92)');
      ell(r * 0.34, -r * 1.32, r * 0.28, r * 0.13, 0.6, 'rgba(163,230,53,0.92)');
      ctx.fillStyle = 'rgba(190,242,100,0.85)';
      circ(-r * 0.5, r * 0.42, r * 0.11, ctx.fillStyle);
      circ(r * 0.52, r * 0.3, r * 0.09, ctx.fillStyle);
      circ(r * 0.12, r * 0.68, r * 0.08, ctx.fillStyle);
      if (e.variantSeed > 0.55) {
        circ(-r * 0.62, -r * 0.62, r * 0.13, 'rgba(244,114,182,0.95)');
        circ(-r * 0.62, -r * 0.62, r * 0.06, '#fde68a');
      }
    } else if (worldId === 'cristal') {
      /* Fragmentos de cristal en el lomo y facetas espejo */
      crystalShard(0, -r * 1.02, r * 0.55, r * 0.19, 0, 'rgba(224,242,254,0.92)', '#a5f3fc');
      crystalShard(-r * 0.55, -r * 0.72, r * 0.36, r * 0.13, -0.55, 'rgba(165,243,252,0.8)', '#e0f2fe');
      crystalShard(r * 0.55, -r * 0.72, r * 0.36, r * 0.13, 0.55, 'rgba(165,243,252,0.8)', '#e0f2fe');
      line([[-r * 0.6, r * 0.55], [0, r * 0.28], [r * 0.6, r * 0.55]], 'rgba(224,242,254,0.75)', Math.max(2, r * 0.07));
      line([[0, r * 0.28], [0, r * 0.78]], 'rgba(224,242,254,0.6)', Math.max(2, r * 0.06));
    } else if (worldId === 'forja') {
      /* Placas de acero remachadas y brasas en la piel */
      poly([[-r * 0.62, -r * 0.72], [0, -r * 1.12], [r * 0.62, -r * 0.72],
        [r * 0.4, -r * 0.34], [-r * 0.4, -r * 0.34]],
        'rgba(68,64,60,0.95)', 'rgba(251,191,36,0.85)', 2);
      circ(-r * 0.34, -r * 0.62, r * 0.07, '#fde68a');
      circ(r * 0.34, -r * 0.62, r * 0.07, '#fde68a');
      circ(0, -r * 0.86, r * 0.07, '#fde68a');
      ctx.fillStyle = 'rgba(249,115,22,' + (0.65 + 0.35 * Math.sin(time * 4.4 + e.wobble)) + ')';
      circ(-r * 0.5, r * 0.45, r * 0.12, ctx.fillStyle);
      circ(r * 0.52, r * 0.34, r * 0.1, ctx.fillStyle);
      circ(r * 0.08, r * 0.7, r * 0.09, ctx.fillStyle);
      line([[-r * 0.58, r * 0.58], [0, r * 0.34], [r * 0.58, r * 0.58]],
        'rgba(226,232,240,0.65)', Math.max(2, r * 0.07));
    } else if (worldId === 'corazon') {
      /* Grietas del Vacío y anillo de eclipse */
      ctx.strokeStyle = 'rgba(244,63,94,0.85)'; ctx.lineWidth = Math.max(2, r * 0.08); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, r * 0.6); ctx.lineTo(-r * 0.18, r * 0.32); ctx.lineTo(r * 0.22, r * 0.58);
      ctx.lineTo(r * 0.55, r * 0.34);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(192,132,252,0.8)'; ctx.lineWidth = Math.max(2.2, r * 0.09);
      ctx.beginPath();
      ctx.ellipse(0, -r * 1.02, r * 0.52, r * 0.18, -0.3, time * 1.6, time * 1.6 + Math.PI * 1.4);
      ctx.stroke();
      circ(0, -r * 1.02, r * 0.13, '#000', 'rgba(253,224,71,0.9)', 1.8);
    }
    ctx.restore();
  }

  /* Emblema del Guardián: la marca de su corte, en el pecho. */
  function drawBossEmblem(e, r, time) {
    var bossId = e.bossId;
    if (!bossId) return;
    var c = bossColorById(bossId);
    var bx = 0, by = r * 0.58, br = Math.max(7, r * 0.36);
    ctx.save();
    ctx.translate(bx, by);
    circ(0, 0, br, 'rgba(6,4,20,0.88)', c, 2);
    ctx.scale(br / 14, br / 14);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (bossId === 'vigia-sal') {
      poly([[-4, 8], [-3, -4], [3, -4], [4, 8]], c);
      circ(0, -7, 3.4, '#fde68a');
      line([[3, -7], [10, -10]], 'rgba(253,224,71,0.8)', 2.4);
    } else if (bossId === 'capitan-ahogado') {
      ctx.strokeStyle = c; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, -7, 3, 0, Math.PI * 2); ctx.stroke();
      line([[0, -4], [0, 8]], c, 2.6);
      line([[-5, -1], [5, -1]], c, 2.4);
      ctx.beginPath(); ctx.arc(0, 2, 6.5, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    } else if (bossId === 'leviatan-menor') {
      poly([[-9, 6], [-2, -8], [3, 2], [9, -6], [7, 7]], c);
      circ(-1, -2, 1.8, '#04201d');
    } else if (bossId === 'devorador-abisal') {
      ell(0, 1, 8, 6.5, 0, '#05020c', c, 2.2);
      mawTeeth(0, 1, 7.2, 5.6, 8, 3.4, 0);
    } else if (bossId === 'pastor-esporas') {
      ctx.beginPath(); ctx.arc(0, 1, 9, Math.PI, Math.PI * 2); ctx.closePath();
      ctx.fillStyle = c; ctx.fill();
      circ(-4, -4, 2, '#fef9c3'); circ(3, -6, 2.4, '#fef9c3');
      line([[0, 1], [0, 9]], c, 3);
    } else if (bossId === 'ciervo-raices') {
      line([[-3, 4], [-7, -5], [-10, -9]], c, 2.6);
      line([[3, 4], [7, -5], [10, -9]], c, 2.6);
      line([[-6, -4], [-10, -4]], c, 2.2);
      line([[6, -4], [10, -4]], c, 2.2);
      ell(0, 4, 4.4, 6, 0, c);
    } else if (bossId === 'viuda-loto') {
      [-0.7, -0.35, 0, 0.35, 0.7].forEach(function (a) {
        ctx.save(); ctx.rotate(a);
        ell(0, -5, 3, 6.5, 0, c);
        ctx.restore();
      });
      circ(0, 2, 2.6, '#fde68a');
    } else if (bossId === 'madre-raices') {
      circ(-4.5, -5, 5, c); circ(4.5, -5, 5, c); circ(0, -8, 5.5, c);
      line([[0, -3], [0, 6]], c, 3.4);
      line([[0, 6], [-6, 10]], c, 2.6);
      line([[0, 6], [6, 10]], c, 2.6);
      circ(0, 1, 2.2, '#bef264');
    } else if (bossId === 'centinela-prisma') {
      poly([[0, -10], [7, 0], [0, 10], [-7, 0]], 'rgba(103,232,249,0.4)', c, 2.4);
      circ(0, 0, 3, c);
      circ(0, 0, 1.4, '#ffffff');
    } else if (bossId === 'duelista-espejo') {
      ell(0, 0, 6.5, 9, 0, '#eef2ff', c, 2.2);
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 9, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#312e81'; ctx.fillRect(0, -10, 8, 20);
      ctx.restore();
      circ(-2.6, -2, 1.4, '#1e1b4b'); circ(2.6, -2, 1.4, '#e0f2fe');
    } else if (bossId === 'arquitecto-roto') {
      ctx.strokeStyle = c; ctx.lineWidth = 2.4;
      ctx.strokeRect(-7.5, -7.5, 15, 15);
      line([[0, -4], [-6, 9]], '#e2e8f0', 2.6);
      line([[0, -4], [6, 9]], '#e2e8f0', 2.6);
      circ(0, -4, 2.4, '#fbbf24');
    } else if (bossId === 'reina-fragmentada') {
      poly([[-8, 4], [-9, -6], [-4, -1], [0, -9], [4, -1], [9, -6], [8, 4]], '#fbbf24');
      poly([[0, 5], [4.5, 9], [0, 12], [-4.5, 9]], c);
    } else if (bossId === 'capataz-brasas') {
      line([[3, 9], [-2, -3]], '#92400e', 3.2);
      poly([[-9, -9], [4, -11], [6, -4], [-7, -2]], c);
      circ(-1, 5, 2.2, '#fdba74');
    } else if (bossId === 'madre-fuelle') {
      poly([[0, -10], [8, -2], [5, 7], [-5, 7], [-8, -2]], c);
      line([[-6, -2], [0, 1], [6, -2]], '#451a03', 2.2);
      line([[-4, 4], [0, 7], [4, 4]], '#451a03', 2.2);
      circ(0, 10, 2.2, '#fdba74');
    } else if (bossId === 'fundidor-ciego') {
      poly([[-9, -4], [9, -4], [6, 8], [-6, 8]], c);
      ell(0, -4, 9, 3.2, 0, '#f97316');
      circ(0, 3, 2.4, '#fdba74');
    } else if (bossId === 'primer-herrero') {
      poly([[-10, -3], [4, -3], [11, 1], [4, 4], [4, 8], [7, 11],
        [-7, 11], [-4, 8], [-4, 4], [-10, 2]], c);
      circ(-1, 0, 2.2, '#fdba74');
    } else if (bossId === 'heraldo-hueco') {
      ctx.beginPath(); ctx.arc(0, -2, 8, Math.PI * 0.95, Math.PI * 2.05);
      ctx.quadraticCurveTo(6, 8, 0, 5); ctx.quadraticCurveTo(-6, 8, -8, -2);
      ctx.closePath(); ctx.fillStyle = '#2e1065'; ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke();
      circ(-3, -2, 1.7, c); circ(3, -2, 1.7, c);
      circ(0, 8, 3.4, '#000', c, 1.8);
    } else if (bossId === 'gemelos-eclipse') {
      circ(-4.5, 0, 6, '#facc15');
      circ(4.5, 0, 6, '#e2e8f0');
      circ(6.5, -1.5, 4.6, 'rgba(15,23,42,0.95)');
    } else if (bossId === 'carcelero-estrellas') {
      ctx.strokeStyle = c; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.stroke();
      [-4.5, 0, 4.5].forEach(function (ox) { line([[ox, -8], [ox, 8]], c, 2); });
      circ(0, 0, 2.6, '#fef9c3');
    } else if (AV.data.sunkEcoById && AV.data.sunkEcoById(bossId)) {
      /* Corte de un Eco Hundido: rombo ◆. */
      poly([[0, -10], [7, 0], [0, 10], [-7, 0]], c, 'rgba(255,255,255,0.75)', 2);
      circ(0, 0, 2.6, '#12081f');
    } else if (AV.data.weeklyEcoById && AV.data.weeklyEcoById(bossId)) {
      /* Corte de un Eco del Vacío: luna y nota. */
      ctx.beginPath(); ctx.arc(1.5, -1, 7.5, Math.PI * 0.35, Math.PI * 1.65);
      ctx.quadraticCurveTo(-1, 0, 1.5, 6.5);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill();
      ell(5.5, 6, 3.2, 2.4, -0.4, '#fde68a');
      line([[8.2, 5], [8.2, -4]], '#fde68a', 2.2);
    } else if (bossId === 'hambre-primera') {
      ctx.save(); ctx.rotate(-0.3);
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(0, 0, 10.5, 3.8, 0, 0.2, Math.PI * 1.5); ctx.stroke();
      ctx.strokeStyle = '#f472b6';
      ctx.beginPath(); ctx.ellipse(0, 0, 10.5, 3.8, 0, Math.PI + 0.2, Math.PI * 2.4); ctx.stroke();
      ctx.restore();
      circ(0, 0, 5.2, '#000', '#fde68a', 2);
    }
    ctx.restore();
  }

  /* ---------- Ecos Hundidos: silueta propia por Eco (16) ----------
     Cada uno se reconoce sin parecerse al Guardián de su descenso:
     sale antes que él y no debe revelar su nombre ni su forma. */
  function drawSunkEco(e, r, time, flash) {
    var color = flash ? '#ffffff' : e.color;
    var dark = flash ? '#e2e8f0' : 'rgba(10,8,28,0.96)';
    function A(hex) { return flash ? '#f1f5f9' : hex; }
    var bob = Math.sin(time * 2.4 + e.wobble) * r * 0.05;
    ctx.save();
    ctx.translate(0, bob);
    ctx.shadowColor = e.color; ctx.shadowBlur = 18;
    /* Anillo ◆ del Eco, sin corona genérica. */
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.setLineDash([14, 9]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.34, -time * 1.8, -time * 1.8 + Math.PI * 2);
    ctx.stroke(); ctx.setLineDash([]);
    switch (e.shape) {
      case 'lamp': /* farol roto con ojo de luz y púas de sal */
        poly([[-r * 0.55, r * 1.05], [-r * 0.38, -r * 0.25], [r * 0.38, -r * 0.25], [r * 0.55, r * 1.05]], dark, color, 2.6);
        line([[-r * 0.45, r * 0.35], [r * 0.45, r * 0.35]], color, 3);
        ctx.strokeStyle = color; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.arc(0, -r * 0.95, r * 0.34, Math.PI, Math.PI * 2); ctx.stroke();
        circ(0, -r * 0.62, r * 0.42, A('#451a03'), color, 3);
        circ(0, -r * 0.62, r * 0.24 + Math.sin(time * 5) * r * 0.03, A('#fde68a'));
        circ(0, -r * 0.62, r * 0.09, '#12081f');
        crystalShard(-r * 0.85, r * 0.95, r * 0.45, r * 0.14, -0.4, A('rgba(254,243,199,0.85)'), A('#fde68a'));
        crystalShard(r * 0.85, r * 0.95, r * 0.38, r * 0.12, 0.4, A('rgba(254,243,199,0.8)'), A('#fde68a'));
        break;
      case 'sailor': /* grumete con gorra, cuerda y gancho */
        mantle(r, color, dark, 0.78);
        circ(0, -r * 0.62, r * 0.4, A('#a5f3fc'), color, 2.6);
        poly([[-r * 0.46, -r * 0.88], [0, -r * 1.22], [r * 0.46, -r * 0.88], [r * 0.3, -r * 0.78], [-r * 0.3, -r * 0.78]], A('#0c2a4a'), A('#fbbf24'), 2.2);
        glowEye(-r * 0.15, -r * 0.64, r * 0.09, color);
        glowEye(r * 0.15, -r * 0.64, r * 0.09, color);
        ctx.strokeStyle = A('#e2e8f0'); ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.arc(r * 0.85, r * 0.15, r * 0.3, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(r * 0.85, r * 0.15, r * 0.18, 0, Math.PI * 2); ctx.stroke();
        line([[r * 0.85, r * 0.45], [r * 0.85, r * 0.85]], A('#cbd5e1'), 3.4);
        ctx.beginPath(); ctx.arc(r * 0.72, r * 0.85, r * 0.14, 0, Math.PI); ctx.stroke();
        break;
      case 'fin': /* aleta enorme sobre lomo con dientes */
        ell(0, r * 0.42, r * 1.05, r * 0.52, 0, dark, color, 2.8);
        ctx.beginPath();
        ctx.moveTo(-r * 0.25, r * 0.25);
        ctx.quadraticCurveTo(r * 0.05, -r * 1.35, r * 0.72, -r * 1.28);
        ctx.quadraticCurveTo(r * 0.35, -r * 0.55, r * 0.62, r * 0.3);
        ctx.closePath(); ctx.fillStyle = color; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.2; ctx.stroke();
        ell(r * 0.55, r * 0.55, r * 0.42, r * 0.26, 0, '#04201d', color, 2.2);
        mawTeeth(r * 0.55, r * 0.55, r * 0.36, r * 0.2, 8, r * 0.11, 0);
        glowEye(-r * 0.35, r * 0.28, r * 0.11, A('#fde68a'));
        poly([[-r * 1.05, r * 0.42], [-r * 1.45, r * 0.05], [-r * 1.32, r * 0.55], [-r * 1.45, r * 0.95]], color);
        break;
      case 'brute': /* coloso hexagonal con pecho-fauce */
        ctx.strokeStyle = color; ctx.lineWidth = Math.max(4, r * 0.15); ctx.lineCap = 'round';
        [-1, 1].forEach(function (side) {
          ctx.beginPath();
          ctx.moveTo(side * r * 0.55, -r * 0.72);
          ctx.quadraticCurveTo(side * r * 1.2, -r * 1.1, side * r * 1.22, -r * 0.4);
          ctx.stroke();
        });
        poly([[0, -r], [r * 0.88, -r * 0.5], [r * 0.88, r * 0.55], [0, r * 1.05], [-r * 0.88, r * 0.55], [-r * 0.88, -r * 0.5]], color, 'rgba(255,255,255,0.65)', 2.4);
        poly([[0, -r * 0.66], [r * 0.58, -r * 0.33], [r * 0.58, r * 0.38], [0, r * 0.72], [-r * 0.58, r * 0.38], [-r * 0.58, -r * 0.33]], dark);
        ell(0, r * 0.18, r * 0.42, r * 0.3, 0, '#1a0505', A('#fda4af'), 2.4);
        mawTeeth(0, r * 0.18, r * 0.36, r * 0.24, 10, r * 0.12, 0);
        glowEye(-r * 0.26, -r * 0.42, r * 0.1, A('#fde68a'));
        glowEye(r * 0.26, -r * 0.42, r * 0.1, A('#fde68a'));
        break;
      case 'gardener': /* sombrero-seta, ojos cerrados, regadera */
        mantle(r, color, dark, 0.82);
        ell(0, -r * 0.58, r * 0.38, r * 0.36, 0, A('#10240a'), color, 2.4);
        line([[-r * 0.24, -r * 0.6], [-r * 0.08, -r * 0.56]], color, 3.2);
        line([[r * 0.08, -r * 0.56], [r * 0.24, -r * 0.6]], color, 3.2);
        ctx.beginPath(); ctx.arc(0, -r * 0.72, r * 0.78, Math.PI, Math.PI * 2); ctx.closePath();
        ctx.fillStyle = A('#65a30d'); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.stroke();
        circ(-r * 0.38, -r * 1.05, r * 0.13, A('#fef9c3'));
        circ(r * 0.18, -r * 1.22, r * 0.16, A('#fef9c3'));
        circ(r * 0.52, -r * 0.95, r * 0.1, A('#fef9c3'));
        poly([[r * 0.62, r * 0.35], [r * 1.05, r * 0.2], [r * 1.12, r * 0.62], [r * 0.7, r * 0.75]], A('#365314'), color, 2.2);
        line([[r * 1.05, r * 0.25], [r * 1.32, r * 0.02]], color, 3.4);
        break;
      case 'ivy': /* enredadera enrollada con hojas */
        tentacleSet(r, A('#14532d'), time, e.wobble, 6, 0.62);
        circ(0, 0, r * 0.78, dark, color, 3);
        ctx.strokeStyle = color; ctx.lineWidth = Math.max(3.5, r * 0.11);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.55, time * 1.4, time * 1.4 + Math.PI * 1.6); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, r * 0.34, -time * 1.8, -time * 1.8 + Math.PI * 1.5); ctx.stroke();
        [[-0.85, -0.75, -0.7], [0.85, -0.85, 0.7], [-1.0, 0.25, -1.2], [1.0, 0.35, 1.2], [0, -1.15, 0]].forEach(function (pt) {
          ell(pt[0] * r, pt[1] * r, r * 0.3, r * 0.14, pt[2], A('#4ade80'), color, 1.8);
        });
        glowEye(-r * 0.2, -r * 0.08, r * 0.11, A('#fef9c3'));
        glowEye(r * 0.2, -r * 0.08, r * 0.11, A('#fef9c3'));
        break;
      case 'petal': /* pétalos alrededor de una cara pálida */
        for (var pi = 0; pi < 7; pi++) {
          var pa = (pi / 7) * Math.PI * 2 - Math.PI / 2;
          ell(Math.cos(pa) * r * 0.72, Math.sin(pa) * r * 0.72 - r * 0.12,
            r * 0.34, r * 0.52, pa + Math.PI / 2, color, 'rgba(255,255,255,0.6)', 2);
        }
        ell(0, -r * 0.12, r * 0.46, r * 0.54, 0, A('#fdf2f8'), color, 2.6);
        glowEye(-r * 0.17, -r * 0.22, r * 0.09, A('#db2777'));
        glowEye(r * 0.17, -r * 0.22, r * 0.09, A('#db2777'));
        ell(0, r * 0.08, r * 0.12, r * 0.18, 0, '#2a0618');
        line([[0, r * 0.45], [0, r * 1.05]], A('#166534'), 4.5);
        ell(-r * 0.32, r * 0.85, r * 0.32, r * 0.14, -0.6, A('#22c55e'));
        ell(r * 0.32, r * 0.95, r * 0.32, r * 0.14, 0.6, A('#16a34a'));
        break;
      case 'root': /* tronco con ramas y pies-raíz */
        line([[-r * 0.3, r * 0.6], [-r * 0.95, r * 1.1]], A('#14532d'), Math.max(4, r * 0.14));
        line([[r * 0.3, r * 0.6], [r * 0.95, r * 1.1]], A('#14532d'), Math.max(4, r * 0.14));
        line([[-r * 0.45, -r * 0.35], [-r * 1.05, -r * 0.85]], A('#14532d'), Math.max(4, r * 0.13));
        line([[r * 0.45, -r * 0.35], [r * 1.05, -r * 0.85]], A('#14532d'), Math.max(4, r * 0.13));
        poly([[-r * 0.48, r * 0.95], [-r * 0.36, -r * 0.55], [r * 0.36, -r * 0.55], [r * 0.48, r * 0.95]], color, 'rgba(255,255,255,0.55)', 2.4);
        circ(-r * 0.55, -r * 0.95, r * 0.42, A('#15803d'), color, 2.2);
        circ(r * 0.55, -r * 0.95, r * 0.42, A('#15803d'), color, 2.2);
        circ(0, -r * 1.18, r * 0.5, A('#16a34a'), color, 2.2);
        glowEye(-r * 0.18, -r * 0.18, r * 0.1, A('#fde68a'));
        glowEye(r * 0.18, -r * 0.18, r * 0.1, A('#fde68a'));
        ell(0, r * 0.42, r * 0.17, r * 0.26, 0, A('#bef264'), A('#365314'), 2);
        break;
      case 'lens': /* rombo de cristal con un ojo enorme */
        crystalShard(-r * 0.85, -r * 0.55, r * 0.55, r * 0.16, -0.6, A('rgba(165,243,252,0.8)'), color);
        crystalShard(r * 0.85, -r * 0.55, r * 0.55, r * 0.16, 0.6, A('rgba(165,243,252,0.8)'), color);
        poly([[0, -r * 1.15], [r * 0.82, 0], [0, r * 1.15], [-r * 0.82, 0]], dark, color, 3.2);
        poly([[0, -r * 1.15], [r * 0.82, 0], [0, 0]], A('rgba(103,232,249,0.35)'));
        ell(0, 0, r * 0.52, r * 0.34, 0, '#031525', color, 2.6);
        circ(0, 0, r * 0.24, color);
        circ(0, 0, r * 0.11, '#12081f');
        circ(-r * 0.07, -r * 0.08, r * 0.045, '#ffffff');
        break;
      case 'blade': /* dos hojas cruzadas y capucha pequeña */
        line([[-r * 0.95, r * 0.95], [r * 0.85, -r * 1.05]], A('#e0f2fe'), Math.max(4, r * 0.11));
        line([[r * 0.95, r * 0.95], [-r * 0.85, -r * 1.05]], color, Math.max(4, r * 0.11));
        poly([[r * 0.85, -r * 1.05], [r * 0.62, -r * 0.72], [r * 1.02, -r * 0.66]], A('#e0f2fe'));
        poly([[-r * 0.85, -r * 1.05], [-r * 0.62, -r * 0.72], [-r * 1.02, -r * 0.66]], color);
        mantle(r * 0.82, color, dark, 0.72);
        ell(0, -r * 0.5, r * 0.34, r * 0.42, 0, A('#eef2ff'), color, 2.4);
        ctx.save();
        ctx.beginPath(); ctx.ellipse(0, -r * 0.5, r * 0.34, r * 0.42, 0, -Math.PI / 2, Math.PI / 2);
        ctx.closePath(); ctx.clip();
        ctx.fillStyle = A('#312e81'); ctx.fillRect(0, -r, r * 0.4, r);
        ctx.restore();
        glowEye(-r * 0.13, -r * 0.56, r * 0.08, A('#312e81'));
        glowEye(r * 0.13, -r * 0.56, r * 0.08, A('#e0f2fe'));
        break;
      case 'angles': /* marco cuadrado, compás y cabeza triangular */
        ctx.save(); ctx.rotate(Math.sin(time * 0.9 + e.wobble) * 0.08);
        ctx.strokeStyle = color; ctx.lineWidth = 3.4;
        ctx.strokeRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
        ctx.strokeStyle = A('rgba(224,242,254,0.55)'); ctx.lineWidth = 2.2;
        ctx.strokeRect(-r * 0.62, -r * 0.62, r * 1.24, r * 1.24);
        ctx.restore();
        line([[0, -r * 0.35], [-r * 0.62, r * 0.95]], A('#e2e8f0'), 3.6);
        line([[0, -r * 0.35], [r * 0.62, r * 0.95]], A('#e2e8f0'), 3.6);
        poly([[0, -r * 1.05], [r * 0.42, -r * 0.3], [-r * 0.42, -r * 0.3]], dark, color, 2.8);
        circ(0, -r * 0.58, r * 0.13, A('#fbbf24'));
        circ(0, -r * 0.58, r * 0.055, '#12081f');
        break;
      case 'court': /* cortesano con abanico de fragmentos */
        for (var ci = -2; ci <= 2; ci++) {
          crystalShard(ci * r * 0.42, -r * 0.72 - Math.abs(ci) * -r * 0.06,
            r * 0.62, r * 0.15, ci * 0.38, A('rgba(240,171,252,0.75)'), color);
        }
        mantle(r, color, dark, 0.88);
        ell(0, -r * 0.52, r * 0.4, r * 0.48, 0, A('#fdf4ff'), color, 2.6);
        glowEye(-r * 0.16, -r * 0.6, r * 0.09, A('#a21caf'));
        glowEye(r * 0.16, -r * 0.6, r * 0.09, A('#a21caf'));
        line([[-r * 0.14, -r * 0.3], [r * 0.14, -r * 0.3]], A('#a21caf'), 3);
        crown(r * 0.72, A('#fbbf24'), -r * 0.98, 0.8);
        poly([[0, r * 0.18], [r * 0.2, r * 0.45], [0, r * 0.72], [-r * 0.2, r * 0.45]], color, 'rgba(255,255,255,0.7)', 2);
        break;
      case 'apprentice': /* aprendiz con martillo y delantal */
        mantle(r, color, dark, 0.76);
        circ(0, -r * 0.64, r * 0.4, A('#d6d3d1'), color, 2.6);
        poly([[-r * 0.44, -r * 0.92], [r * 0.44, -r * 0.92], [r * 0.34, -r * 0.76],
          [-r * 0.34, -r * 0.76]], A('#92400e'), A('#fbbf24'), 2.2);
        glowEye(-r * 0.15, -r * 0.66, r * 0.09, color);
        glowEye(r * 0.15, -r * 0.66, r * 0.09, color);
        poly([[-r * 0.42, -r * 0.08], [r * 0.42, -r * 0.08], [r * 0.52, r * 0.85],
          [-r * 0.52, r * 0.85]], A('#451a03'), A('#fb923c'), 2.2);
        ctx.save(); ctx.translate(r * 0.88, -r * 0.2);
        ctx.rotate(-0.45 + Math.sin(time * 3) * 0.18);
        line([[0, r * 0.62], [0, -r * 0.42]], A('#92400e'), Math.max(5, r * 0.14));
        poly([[-r * 0.42, -r * 0.78], [r * 0.42, -r * 0.78], [r * 0.34, -r * 0.34],
          [-r * 0.34, -r * 0.34]], A('#57534e'), A('#fbbf24'), 2.4);
        ctx.restore();
        break;
      case 'bellows': /* fuelle roto que respira solo */
        var puff = 1 + Math.sin(time * 3.1) * 0.08;
        ctx.save(); ctx.scale(puff, 1 / puff);
        poly([[0, -r * 1.18], [r * 0.92, -r * 0.3], [r * 0.68, r * 0.8],
          [0, r * 1.05], [-r * 0.68, r * 0.8], [-r * 0.92, -r * 0.3]],
          A('#7c2d12'), color, 2.6);
        for (var bf = 0; bf < 3; bf++) {
          var by2 = -r * 0.42 + bf * r * 0.42;
          line([[-r * 0.68, by2], [0, by2 + r * 0.15], [r * 0.68, by2]],
            A('rgba(251,191,36,0.8)'), Math.max(3, r * 0.07));
        }
        ctx.restore();
        poly([[-r * 0.26, r * 0.88], [r * 0.26, r * 0.88], [r * 0.12, r * 1.38],
          [-r * 0.12, r * 1.38]], A('#44403c'), A('#fbbf24'), 2.2);
        circ(0, r * 1.44, r * 0.15 + Math.sin(time * 6) * r * 0.03, A('#fdba74'));
        glowEye(-r * 0.28, -r * 0.58, r * 0.1, A('#fde68a'));
        glowEye(r * 0.28, -r * 0.58, r * 0.1, A('#fde68a'));
        line([[r * 0.3, -r * 0.95], [r * 0.78, -r * 1.3]], A('#292524'), Math.max(4, r * 0.11));
        break;
      case 'crucible': /* crisol andante con patas de escoria */
        [-1, 1].forEach(function (side) {
          line([[side * r * 0.42, r * 0.72], [side * r * 0.72, r * 1.22]],
            A('#44403c'), Math.max(6, r * 0.15));
          line([[side * r * 0.72, r * 1.22], [side * r * 0.95, r * 1.3]],
            A('#d6d3d1'), Math.max(4, r * 0.1));
        });
        poly([[-r * 0.92, -r * 0.62], [r * 0.92, -r * 0.62], [r * 0.64, r * 0.78],
          [-r * 0.64, r * 0.78]], A('#450a0a'), color, 2.6);
        ell(0, -r * 0.62, r * 0.92, r * 0.28, 0, A('#f97316'), A('#fca5a5'), 2.4);
        ell(-r * 0.18, -r * 0.66, r * 0.34, r * 0.1, 0, A('#fde68a'));
        glowEye(-r * 0.3, r * 0.05, r * 0.11, A('#fdba74'));
        glowEye(r * 0.3, r * 0.05, r * 0.11, A('#fdba74'));
        ell(0, r * 0.42, r * 0.22, r * 0.13, 0, A('#1c1917'));
        circ(r * 0.55, r * 0.55 + ((time * 0.8) % 1) * r * 0.5, r * 0.07, A('#fb923c'));
        break;
      case 'sword': /* espada flotante sin dueño */
        ctx.save(); ctx.rotate(Math.sin(time * 2.2) * 0.14);
        poly([[0, -r * 1.55], [r * 0.2, -r * 0.55], [r * 0.13, r * 0.55],
          [-r * 0.13, r * 0.55], [-r * 0.2, -r * 0.55]],
          A('rgba(226,232,240,0.95)'), A('#fbbf24'), 2.4);
        line([[0, -r * 1.42], [0, r * 0.5]], A('rgba(249,115,22,0.9)'), Math.max(3, r * 0.07));
        line([[-r * 0.62, r * 0.58], [r * 0.62, r * 0.58]], A('#fbbf24'), Math.max(6, r * 0.15));
        line([[0, r * 0.58], [0, r * 1.08]], A('#451a03'), Math.max(7, r * 0.17));
        circ(0, r * 1.2, r * 0.17, A('#f97316'), A('#fde68a'), 2.4);
        glowEye(0, -r * 0.72, r * 0.13, A('#fdba74'));
        ctx.restore();
        [-1, 1].forEach(function (side) {
          ctx.save(); ctx.translate(side * r * 0.85, r * 0.25);
          ctx.rotate(side * 0.5 + Math.sin(time * 2.6 + side) * 0.12);
          poly([[0, -r * 0.72], [r * 0.11, -r * 0.1], [r * 0.07, r * 0.42],
            [-r * 0.07, r * 0.42], [-r * 0.11, -r * 0.1]],
            A('rgba(214,211,209,0.9)'), A('#fb923c'), 2);
          ctx.restore();
        });
        break;
      case 'mouthless': /* capucha sin boca, anillo de anuncio */
        ctx.strokeStyle = color; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.95, r * 0.72, r * 0.24, -0.18, time * 1.6, time * 1.6 + Math.PI * 1.55);
        ctx.stroke();
        mantle(r, color, dark, 0.86);
        ell(0, -r * 0.55, r * 0.42, r * 0.5, 0, A('#2e1065'), color, 2.8);
        glowEye(-r * 0.17, -r * 0.66, r * 0.1, color);
        glowEye(r * 0.17, -r * 0.66, r * 0.1, color);
        /* Sin boca: solo una costura cerrada. */
        line([[-r * 0.16, -r * 0.34], [r * 0.16, -r * 0.34]], A('#e9d5ff'), 2.6);
        circ(0, r * 0.42, r * 0.3, '#03010a', A('#fbbf24'), 2.4);
        circ(0, r * 0.42, r * 0.1, color);
        break;
      case 'twilight': /* mitad sol, mitad luna */
        for (var ri = 0; ri < 5; ri++) {
          var ra = Math.PI * 0.62 + ri * Math.PI * 0.19;
          line([[Math.cos(ra) * r * 0.82, Math.sin(ra) * r * 0.82 - r * 0.1],
            [Math.cos(ra) * r * 1.22, Math.sin(ra) * r * 1.22 - r * 0.1]],
            A('#fbbf24'), 4);
        }
        circ(0, -r * 0.1, r * 0.78, A('#facc15'), 'rgba(255,255,255,0.65)', 2.6);
        ctx.save();
        ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.78, -Math.PI / 2, Math.PI / 2);
        ctx.closePath(); ctx.clip();
        ctx.fillStyle = A('#1e1b4b'); ctx.fillRect(0, -r, r, r * 1.8);
        circ(r * 0.34, -r * 0.42, r * 0.3, A('#e2e8f0'));
        circ(r * 0.48, -r * 0.5, r * 0.26, A('#1e1b4b'));
        ctx.restore();
        glowEye(-r * 0.3, -r * 0.2, r * 0.1, A('#92400e'));
        glowEye(r * 0.3, -r * 0.2, r * 0.1, A('#e0f2fe'));
        ell(0, r * 0.28, r * 0.16, r * 0.1, 0, '#12081f');
        mantle(r * 0.72, color, dark, 0.95);
        break;
      case 'locksmith': /* cerrajero con aro de llaves y candado */
        mantle(r, color, dark, 0.84);
        circ(0, -r * 0.6, r * 0.4, A('#e2e8f0'), color, 2.6);
        poly([[-r * 0.44, -r * 0.86], [r * 0.44, -r * 0.86], [r * 0.34, -r * 1.08], [-r * 0.34, -r * 1.08]], A('#334155'), color, 2.2);
        glowEye(-r * 0.15, -r * 0.64, r * 0.09, A('#0f172a'));
        glowEye(r * 0.15, -r * 0.64, r * 0.09, A('#0f172a'));
        ctx.strokeStyle = A('#fbbf24'); ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.arc(0, r * 0.28, r * 0.3, Math.PI, Math.PI * 2); ctx.stroke();
        poly([[-r * 0.36, r * 0.28], [r * 0.36, r * 0.28], [r * 0.36, r * 0.85], [-r * 0.36, r * 0.85]], A('#475569'), A('#fbbf24'), 2.6);
        circ(0, r * 0.52, r * 0.11, '#0f172a');
        line([[0, r * 0.52], [0, r * 0.72]], '#0f172a', 3.4);
        ctx.strokeStyle = A('#cbd5e1'); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(r * 0.88, -r * 0.15, r * 0.24, 0, Math.PI * 2); ctx.stroke();
        line([[r * 0.88, r * 0.09], [r * 0.88, r * 0.55]], A('#fbbf24'), 3.6);
        line([[r * 0.88, r * 0.42], [r * 1.08, r * 0.42]], A('#fbbf24'), 3.2);
        line([[r * 0.88, r * 0.55], [r * 1.04, r * 0.55]], A('#fbbf24'), 3.2);
        break;
      case 'pit': /* fosa con anillos y dientes */
        blackHoleCore(r, time, 1.05);
        mawTeeth(0, 0, r * 0.92, r * 0.92, 14, r * 0.2, time * 0.35);
        glowEye(-r * 0.34, -r * 1.02, r * 0.11, color);
        glowEye(r * 0.34, -r * 1.02, r * 0.11, color);
        tentacleSet(r * 0.9, A('#500724'), time, e.wobble, 4, 0.55);
        break;
      default:
        circ(0, 0, r * 0.85, dark, color, 3);
        glowEye(-r * 0.25, -r * 0.15, r * 0.12, color);
        glowEye(r * 0.25, -r * 0.15, r * 0.12, color);
    }
    ctx.shadowBlur = 0;
    /* Rombo ◆ en el pecho: marca de Eco Hundido. */
    poly([[0, r * 0.78], [r * 0.16, r * 0.98], [0, r * 1.18], [-r * 0.16, r * 0.98]],
      color, 'rgba(255,255,255,0.85)', 2);
    ctx.restore();
  }

  /* ---------- Criaturas comunes ---------- */
  function drawEnemy(e, camX, camY, time, worldId, run) {
    var sx = e.x - camX, sy = e.y - camY;
    var cull = (e.isBoss || e.isMiniBoss)
      ? (e.dangerRadius || e.radius + 40) + 70 : 110;
    if (sx < -cull || sy < -cull || sx > viewW + cull || sy > viewH + cull) return;
    var r = e.radius;
    var flash = e.hitFlash > 0 || e.phaseFlashTimer > 0;

    /* Anillo de peligro de jefe/mini-jefe: entrar pega por contacto.
       Rojo y con dientes hacia dentro en el Guardián (1/4 de tu vida
       actual), ámbar y menor en el mini-jefe (1/10). En llegada o
       cambio de fase se ve frío y apagado: ahí no hace daño. */
    if (e.isBoss || e.isMiniBoss) {
      var dangerR = e.dangerRadius || (r + (e.isBoss ? 38 : 26));
      var inactive = e.isBoss &&
        (e.arrivalTimer > 0 || e.phaseTransitionTimer > 0);
      var near = !!(run && Math.hypot(run.x - e.x, run.y - e.y) < dangerR + 58);
      var cooling = (e.contactCd || 0) > 0;
      var pulse = reducedMotion() ? 0 : Math.sin(time * (near ? 9 : 5)) * 2.2;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalAlpha = inactive ? 0.38 : near ? 1 : 0.82;
      ctx.fillStyle = inactive ? 'rgba(103,232,249,0.05)'
        : e.isBoss ? 'rgba(225,29,72,' + (near ? 0.17 : 0.09) + ')'
        : 'rgba(245,158,11,' + (near ? 0.15 : 0.08) + ')';
      ctx.beginPath(); ctx.arc(0, 0, dangerR + pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = inactive ? '#67e8f9'
        : e.isBoss ? '#f43f5e' : '#f59e0b';
      ctx.lineWidth = near ? 4 : 3;
      ctx.setLineDash([14, 9]);
      ctx.beginPath();
      ctx.arc(0, 0, dangerR + pulse,
        reducedMotion() ? 0 : time * (e.isBoss ? 0.9 : -0.9),
        (reducedMotion() ? 0 : time * (e.isBoss ? 0.9 : -0.9)) + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!inactive) {
        ctx.fillStyle = e.isBoss ? '#fb7185' : '#fbbf24';
        var teeth = e.isBoss ? 18 : 14;
        for (var ti = 0; ti < teeth; ti++) {
          var ta = ti / teeth * Math.PI * 2 +
            (reducedMotion() ? 0 : time * 0.45);
          var tx = Math.cos(ta) * (dangerR + pulse);
          var ty = Math.sin(ta) * (dangerR + pulse);
          ctx.save(); ctx.translate(tx, ty); ctx.rotate(ta + Math.PI);
          ctx.beginPath();
          ctx.moveTo(11, 0); ctx.lineTo(-3, 5); ctx.lineTo(-3, -5);
          ctx.closePath(); ctx.fill(); ctx.restore();
        }
        if (cooling) {
          var cdFrac = 1 - Math.max(0, Math.min(1,
            (e.contactCd || 0) / (e.contactCooldown || 1.15)));
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, dangerR + 7, -Math.PI / 2,
            -Math.PI / 2 + cdFrac * Math.PI * 2);
          ctx.stroke();
        }
      }
      var dangerLabel = inactive ? 'SIN CONTACTO'
        : e.isWeeklyEco ? '⚠ CONTACTO −1/6 ♥'
        : e.isBoss ? '⚠ CONTACTO −1/4 ♥' : '⚠ CONTACTO −1/10 ♥';
      ctx.font = '800 12px Rajdhani, sans-serif';
      var labelW = ctx.measureText(dangerLabel).width + 18;
      var labelX = Math.max(labelW / 2 + 6,
        Math.min(viewW - labelW / 2 - 6, sx)) - sx;
      var labelY = dangerR + 18;
      if (sy + labelY > viewH - 28) labelY = -dangerR - 34;
      ctx.fillStyle = inactive ? 'rgba(4,20,38,0.88)'
        : e.isBoss ? 'rgba(60,4,20,0.9)' : 'rgba(55,32,2,0.9)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(labelX - labelW / 2, labelY - 11, labelW, 22, 11);
      else ctx.rect(labelX - labelW / 2, labelY - 11, labelW, 22);
      ctx.fill();
      ctx.strokeStyle = inactive ? '#67e8f9' : e.isBoss ? '#fb7185' : '#fbbf24';
      ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#fff7ed';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(dangerLabel, labelX, labelY + 0.5);
      ctx.restore();
    }

    if (!e.isBoss && e.abilityState === 'telegraph' && e.type === 'tank') {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#e11d48';
      ctx.beginPath(); ctx.arc(sx, sy, 178, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(sx, sy, 178, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (!e.isBoss && e.abilityState === 'telegraph' &&
        (e.type === 'fast' || e.type === 'chaser')) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(e.chargeY || 0, e.chargeX || 1));
      ctx.fillStyle = 'rgba(249,115,22,0.24)';
      ctx.fillRect(0, -r * 0.8, 300, r * 1.6);
      ctx.strokeStyle = 'rgba(249,115,22,0.92)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([9, 7]);
      ctx.strokeRect(0, -r * 0.8, 300, r * 1.6);
      ctx.restore();
    }
    if (e.isMiniBoss && e.miniState === 'telegraph-charge') {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(e.chargeY || 0, e.chargeX || 1));
      ctx.fillStyle = 'rgba(249,115,22,0.26)';
      ctx.fillRect(0, -r * 0.95, 360, r * 1.9);
      ctx.strokeStyle = 'rgba(251,146,60,0.95)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(0, -r * 0.95, 360, r * 1.9);
      ctx.restore();
    }
    if (e.isMiniBoss && e.miniState === 'telegraph-radial') {
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = e.color;
      ctx.beginPath(); ctx.arc(sx, sy, 165, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = e.color; ctx.lineWidth = 3; ctx.setLineDash([12, 9]);
      ctx.beginPath(); ctx.arc(sx, sy, 165, time * 2, time * 2 + Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (e.isMiniBoss && e.miniState === 'telegraph-signature') {
      /* Aviso de su ataque propio: cono hacia ti y anillo que se cierra. */
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(e.chargeY || 0, e.chargeX || 1));
      ctx.fillStyle = 'rgba(251,191,36,0.16)';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(330, -120); ctx.lineTo(330, 120);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(251,191,36,0.85)';
      ctx.lineWidth = 2.5; ctx.setLineDash([9, 7]);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(330, -120);
      ctx.moveTo(0, 0); ctx.lineTo(330, 120);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = e.color; ctx.lineWidth = 3;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.arc(sx, sy, r * 1.55, -time * 2.4, -time * 2.4 + Math.PI * 2);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    }
    if (e.isBoss && e.state === 'telegraph') {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(e.chargeY, e.chargeX));
      ctx.fillStyle = 'rgba(225,29,72,0.24)';
      ctx.fillRect(0, -r * 0.95, 520, r * 1.9);
      ctx.strokeStyle = 'rgba(244,63,94,0.95)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(0, -r * 0.95, 520, r * 1.9);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(sx, sy);
    if (e.fading) ctx.globalAlpha = Math.max(0, e.fadeAlpha == null ? 1 : e.fadeAlpha);
    /* Sombra */
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, r * (e.isBoss ? 1.05 : 0.82), r * (e.isBoss ? 1.05 : 0.85), r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (e.isBoss) {
      drawBoss(e, r * 1.18, time, flash);
    } else if (e.isMiniBoss) {
      drawSunkEco(e, r, time, flash);
    } else {
      var body = flash ? '#ffffff' : e.color;
      var dark = flash ? '#e2e8f0' : 'rgba(12,8,32,0.92)';
      if (e.elite) {
        ctx.strokeStyle = 'rgba(251,191,36,0.85)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.arc(0, 0, r * 1.35, time * 1.6, time * 1.6 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = body;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      var faceAng = Math.atan2(e.vy, e.vx);
      if (e.type === 'chaser') {
        /* Bestia de púas con garras */
        var spikes = 9;
        ctx.beginPath();
        for (var i = 0; i < spikes * 2; i++) {
          var a = (i / (spikes * 2)) * Math.PI * 2 + time * 1.8 + e.wobble * 0.12;
          var rr = i % 2 ? r * 0.76 : r * 1.18;
          var px = Math.cos(a) * rr, py = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2); ctx.fill();
      } else if (e.type === 'fast') {
        /* Dardo: pez-flecha con aletas */
        ctx.save();
        ctx.rotate(faceAng);
        ctx.beginPath();
        ctx.moveTo(r * 1.65, 0); ctx.lineTo(r * 0.2, r * 0.72); ctx.lineTo(-r * 0.5, r * 0.35);
        ctx.lineTo(-r * 1.35, r * 0.95); ctx.lineTo(-r * 0.95, 0); ctx.lineTo(-r * 1.35, -r * 0.95);
        ctx.lineTo(-r * 0.5, -r * 0.35); ctx.lineTo(r * 0.2, -r * 0.72);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.ellipse(r * 0.35, 0, r * 0.62, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (e.type === 'tank') {
        /* Coloso acorazado con cuernos */
        ctx.strokeStyle = body; ctx.lineWidth = Math.max(4, r * 0.16); ctx.lineCap = 'round';
        [-1, 1].forEach(function (side) {
          ctx.beginPath();
          ctx.moveTo(side * r * 0.55, -r * 0.72);
          ctx.quadraticCurveTo(side * r * 1.15, -r * 1.05, side * r * 1.2, -r * 0.45);
          ctx.stroke();
        });
        ctx.fillStyle = body;
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
          var ha = (k / 6) * Math.PI * 2 + e.wobble * 0.05;
          var hx = Math.cos(ha) * r, hy = Math.sin(ha) * r;
          if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = dark;
        ctx.beginPath();
        for (var k2 = 0; k2 < 6; k2++) {
          var ha2 = (k2 / 6) * Math.PI * 2 + e.wobble * 0.05;
          var hx2 = Math.cos(ha2) * r * 0.66, hy2 = Math.sin(ha2) * r * 0.66;
          if (k2 === 0) ctx.moveTo(hx2, hy2); else ctx.lineTo(hx2, hy2);
        }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = body; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-r * 0.66, 0); ctx.lineTo(r * 0.66, 0); ctx.stroke();
      } else if (e.type === 'shooter') {
        /* Escupidor: bolsa hinchada con trompa */
        ctx.save();
        ctx.rotate(faceAng + Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.25);
        ctx.quadraticCurveTo(r * 1.05, -r * 0.2, r * 0.85, r * 0.85);
        ctx.quadraticCurveTo(0, r * 1.25, -r * 0.85, r * 0.85);
        ctx.quadraticCurveTo(-r * 1.05, -r * 0.2, 0, -r * 1.25);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.ellipse(0, r * 0.32, r * 0.55, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.arc(0, -r * 1.18, r * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#12081f';
        ctx.beginPath(); ctx.arc(0, -r * 1.22, r * 0.16, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      /* Variante del mundo: apéndices y marcas propias */
      drawWorldVariant(e, r, time, worldId);

      /* Ojos hambrientos */
      var ex = Math.cos(faceAng) * r * 0.18, ey = Math.sin(faceAng) * r * 0.18;
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath(); ctx.arc(ex - r * 0.24, ey - r * 0.08, r * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + r * 0.24, ey - r * 0.08, r * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#12081f';
      ctx.beginPath(); ctx.arc(ex - r * 0.24, ey - r * 0.08, r * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + r * 0.24, ey - r * 0.08, r * 0.06, 0, Math.PI * 2); ctx.fill();
      /* Emblema del Guardián de este descenso: su corte */
      drawBossEmblem(e, r, time);
      if (e.elite) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(-r * 0.5, -r * 1.05); ctx.lineTo(-r * 0.42, -r * 1.5); ctx.lineTo(-r * 0.14, -r * 1.22);
        ctx.lineTo(0, -r * 1.62); ctx.lineTo(r * 0.14, -r * 1.22); ctx.lineTo(r * 0.42, -r * 1.5);
        ctx.lineTo(r * 0.5, -r * 1.05);
        ctx.closePath(); ctx.fill();
      }
      if (e.isMiniBoss) {
        /* Mini-jefe: anillo, corona grande y rombo ◆ inconfundibles. */
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([14, 9]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.32, -time * 1.8, -time * 1.8 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fde68a';
        ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(-r * 0.62, -r * 1.02); ctx.lineTo(-r * 0.55, -r * 1.62);
        ctx.lineTo(-r * 0.2, -r * 1.28); ctx.lineTo(0, -r * 1.78);
        ctx.lineTo(r * 0.2, -r * 1.28); ctx.lineTo(r * 0.55, -r * 1.62);
        ctx.lineTo(r * 0.62, -r * 1.02);
        ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.32); ctx.lineTo(r * 0.2, 0);
        ctx.lineTo(0, r * 0.32); ctx.lineTo(-r * 0.2, 0);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 2; ctx.stroke();
      }
    }

    if (e.isBoss && e.shieldTimer > 0) {
      ctx.strokeStyle = 'rgba(165,243,252,0.9)';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#67e8f9'; ctx.shadowBlur = 16;
      ctx.setLineDash([14, 9]);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.55 + Math.sin(time * 5) * 3, time * 1.4, time * 1.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
    }
    if (e.twin || e.clone) {
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold ' + Math.round(r * 0.7) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(e.clone ? '◆' : '☾', 0, -r * 1.55);
    }
    if (e.summonedByBoss) {
      ctx.strokeStyle = 'rgba(253,224,71,0.92)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.28, time * 2.4, time * 2.4 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('◆', 0, -r * 1.48);
    }
    if (e.isBoss && (e.invulnerableTimer > 0 || e.phaseTransitionTimer > 0)) {
      var invulnPulse = 1 + Math.sin(time * 9) * 0.045;
      ctx.strokeStyle = 'rgba(165,243,252,0.96)';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#67e8f9'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.72 * invulnPulse, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.88 * invulnPulse, time * 2.2, time * 2.2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(4,20,38,0.88)';
      var labelW = Math.max(132, r * 2.05);
      var labelX = Math.max(labelW / 2 + 6,
        Math.min(viewW - labelW / 2 - 6, sx)) - sx;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(labelX - labelW / 2, -r * 2.18, labelW, 24, 12);
      else ctx.rect(labelX - labelW / 2, -r * 2.18, labelW, 24);
      ctx.fill();
      ctx.strokeStyle = '#a5f3fc'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '800 13px Rajdhani, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e.phaseTransitionTimer > 0 ? 'FASE ' + ['I', 'II', 'III'][(e.phase || 1) - 1] + ' · INMUNE' : 'INMUNE',
        labelX, -r * 2.18 + 12);
    }
    ctx.restore();

    if (e.isMiniBoss) {
      /* Barra propia con nombre, siempre visible mientras vive. */
      var mw = Math.max(110, r * 2.6);
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 14px Rajdhani, sans-serif';
      ctx.fillStyle = 'rgba(4,6,26,0.82)';
      var label = '◆ ECO · ' + (e.name || 'Eco');
      var labelW = ctx.measureText(label).width + 18;
      var labelX = Math.max(labelW / 2 + 6,
        Math.min(viewW - labelW / 2 - 6, sx));
      var barX = Math.max(mw / 2 + 6, Math.min(viewW - mw / 2 - 6, sx));
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(labelX - labelW / 2, sy - r - 52, labelW, 22, 11);
      else ctx.rect(labelX - labelW / 2, sy - r - 52, labelW, 22);
      ctx.fill();
      ctx.strokeStyle = e.color; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#fff7ed';
      ctx.fillText(label, labelX, sy - r - 41);
      ctx.fillStyle = 'rgba(4,6,26,0.8)';
      ctx.fillRect(barX - mw / 2, sy - r - 27, mw, 8);
      ctx.fillStyle = e.color;
      ctx.fillRect(barX - mw / 2, sy - r - 27,
        mw * Math.max(0, e.hp / e.maxHp), 8);
      ctx.strokeStyle = 'rgba(255,247,237,0.75)'; ctx.lineWidth = 1.2;
      ctx.strokeRect(barX - mw / 2, sy - r - 27, mw, 8);
      ctx.restore();
    } else if ((e.elite || e.type === 'tank') && e.hp < e.maxHp) {
      var w = r * 2;
      ctx.fillStyle = 'rgba(4,6,26,0.75)';
      ctx.fillRect(sx - w / 2, sy - r - 16, w, 5);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(sx - w / 2, sy - r - 16, w * Math.max(0, e.hp / e.maxHp), 5);
    }
  }

  /* ---------- Aspecto por rama (v0.10.0) ----------
     Detalle visual según la rama elegida en el árbol: halo, grietas,
     rayos, olas, piedra, brasas, sombra, fauces, frascos o anillos.
     Sin rama no se dibuja nada: aspecto default intacto. Se dibuja en
     el espacio ya rotado del Errante (cabeza hacia -Y). */
  function drawAspectDetail(aspect, time) {
    if (!aspect) return;
    var c = aspect.color;
    ctx.save();
    if (aspect.detail === 'halo') {
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
      ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(0, -34 + Math.sin(time * 3) * 2, 15, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      for (var i = 0; i < 5; i++) {
        var a = time * 1.6 + i / 5 * Math.PI * 2;
        ctx.fillStyle = '#fff7ed';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 38, Math.sin(a) * 34, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (aspect.detail === 'grietas') {
      ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.shadowColor = '#7c3aed'; ctx.shadowBlur = 8;
      [[-8, -18, -3, -4, -9, 10], [7, -14, 3, 0, 9, 14],
       [0, -22, -2, -8, 2, 6]].forEach(function (pts) {
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]); ctx.lineTo(pts[2], pts[3]);
        ctx.lineTo(pts[4], pts[5]); ctx.stroke();
      });
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(0, 1, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 1, 5.4, time * 2, time * 2 + Math.PI * 1.5); ctx.stroke();
    } else if (aspect.detail === 'rayos') {
      ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 10;
      for (var r = 0; r < 3; r++) {
        var ra = time * 2.2 + r * 2.1;
        var rx = Math.cos(ra) * 36, ry = Math.sin(ra) * 32;
        ctx.beginPath();
        ctx.moveTo(rx, ry - 9); ctx.lineTo(rx - 4, ry + 1);
        ctx.lineTo(rx + 2, ry + 1); ctx.lineTo(rx - 2, ry + 10);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    } else if (aspect.detail === 'olas') {
      ctx.strokeStyle = 'rgba(94,234,212,0.9)'; ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (var w = 0; w < 2; w++) {
        ctx.beginPath();
        for (var p = 0; p <= 16; p++) {
          var wa = time * 2.4 + w * Math.PI + p * 0.34;
          var wr = 36 + Math.sin(time * 5 + p) * 3;
          var wx = Math.cos(wa) * wr, wy = Math.sin(wa) * wr * 0.86;
          if (p === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(204,251,241,0.9)';
      for (var b = 0; b < 4; b++) {
        var ba = time * 1.8 + b * 1.7;
        ctx.beginPath();
        ctx.arc(Math.cos(ba) * 40, Math.sin(ba) * 36 - 4, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (aspect.detail === 'piedra') {
      ctx.fillStyle = '#57534e';
      ctx.strokeStyle = '#fcd34d'; ctx.lineWidth = 1.8;
      [[-19, -14], [19, -14], [-21, 6], [21, 6]].forEach(function (pt) {
        ctx.beginPath();
        ctx.moveTo(pt[0], pt[1] - 9); ctx.lineTo(pt[0] + 8, pt[1] - 2);
        ctx.lineTo(pt[0] + 5, pt[1] + 9); ctx.lineTo(pt[0] - 6, pt[1] + 8);
        ctx.lineTo(pt[0] - 8, pt[1] - 3);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
    } else if (aspect.detail === 'brasas') {
      for (var f = 0; f < 7; f++) {
        var fa = f / 7 * Math.PI * 2 + time * 2.4;
        var fx = Math.cos(fa) * 37, fy = Math.sin(fa) * 34;
        ctx.fillStyle = f % 2 ? 'rgba(253,186,116,0.95)' : 'rgba(251,146,60,0.95)';
        ctx.shadowColor = '#fb923c'; ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 10);
        ctx.quadraticCurveTo(fx + 6, fy + 2, fx, fy + 8);
        ctx.quadraticCurveTo(fx - 6, fy + 2, fx, fy - 10);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    } else if (aspect.detail === 'sombra') {
      ctx.fillStyle = 'rgba(46,16,101,0.75)';
      for (var s2 = 0; s2 < 3; s2++) {
        var sa = time * 1.5 + s2 * 2.1;
        ctx.save();
        ctx.translate(Math.cos(sa) * 34, Math.sin(sa) * 30);
        ctx.rotate(sa + Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -16); ctx.lineTo(10, 8); ctx.lineTo(0, 2);
        ctx.lineTo(-10, 8);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#f0abfc';
      ctx.beginPath(); ctx.arc(-4, -14, 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4, -14, 1.9, 0, Math.PI * 2); ctx.fill();
    } else if (aspect.detail === 'fauces') {
      ctx.fillStyle = '#fff1f2';
      ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 8;
      for (var t = 0; t < 10; t++) {
        var ta = t / 10 * Math.PI * 2 - time * 1.3;
        ctx.save();
        ctx.translate(Math.cos(ta) * 40, Math.sin(ta) * 37);
        ctx.rotate(ta + Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 10); ctx.lineTo(4.5, -4); ctx.lineTo(-4.5, -4);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.shadowBlur = 0;
    } else if (aspect.detail === 'frascos') {
      [[-26, 14], [27, 18], [-24, -16]].forEach(function (pt, i) {
        ctx.fillStyle = 'rgba(52,211,153,0.4)';
        ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1] + Math.sin(time * 4 + i * 2) * 2, 6.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#a7f3d0';
        ctx.beginPath();
        ctx.arc(pt[0] - 2, pt[1] + 2, 1.8, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = 'rgba(110,231,183,0.35)';
      for (var sm = 0; sm < 3; sm++) {
        ctx.beginPath();
        ctx.arc(-14 + sm * 13, -30 - Math.sin(time * 2.6 + sm) * 3,
          5 + sm, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (aspect.detail === 'anillos') {
      ctx.strokeStyle = 'rgba(165,180,252,0.9)'; ctx.lineWidth = 2.6;
      ctx.shadowColor = '#818cf8'; ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 15, -0.42 + Math.sin(time * 1.8) * 0.08, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(196,181,253,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 34, time * 0.7, time * 0.7 + Math.PI * 1.4);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#e0e7ff';
      for (var o = 0; o < 3; o++) {
        var oa = time * 2.6 + o * 2.1;
        ctx.beginPath();
        ctx.arc(Math.cos(oa) * 42, Math.sin(oa) * 15 - 6, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (aspect.detail === 'raices') {
      ctx.strokeStyle = '#65a30d'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      [-1, 0, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.moveTo(side * 8, 18);
        ctx.quadraticCurveTo(side * 24, 28, side * 30, 42);
        ctx.stroke();
      });
      ctx.fillStyle = '#bef264';
      for (var lf = 0; lf < 6; lf++) {
        var la = lf / 6 * Math.PI * 2 + time * 1.7;
        ctx.save();
        ctx.translate(Math.cos(la) * 38, Math.sin(la) * 34);
        ctx.rotate(la + 0.7);
        ctx.beginPath(); ctx.ellipse(0, 0, 8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else if (aspect.detail === 'esporas') {
      for (var sp = 0; sp < 9; sp++) {
        var spa = sp / 9 * Math.PI * 2 + time * 2.1;
        ctx.fillStyle = sp % 2 ? 'rgba(190,242,100,0.95)' : 'rgba(253,164,175,0.9)';
        ctx.shadowColor = '#a3e635'; ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(Math.cos(spa) * (36 + Math.sin(time * 4 + sp) * 4),
          Math.sin(spa) * 33 - 5, 2.6 + (sp % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    } else if (aspect.detail === 'eclipse') {
      ctx.fillStyle = '#05030f';
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.6;
      ctx.shadowColor = '#818cf8'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(0, -38, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(196,181,253,0.9)'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 43, 16, -0.35 + Math.sin(time * 1.6) * 0.07, 0, Math.PI * 2);
      ctx.stroke();
    } else if (aspect.detail === 'alba') {
      ctx.strokeStyle = 'rgba(253,224,71,0.95)'; ctx.lineWidth = 3;
      ctx.lineCap = 'round'; ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 10;
      for (var ray = 0; ray < 8; ray++) {
        var raya = ray / 8 * Math.PI * 2 + time * 1.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(raya) * 34, Math.sin(raya) * 31);
        ctx.lineTo(Math.cos(raya) * 45, Math.sin(raya) * 41);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  /* Aura cosmética comprada con ◆: estela y motas, sin poder.
     Se combina con el aspecto de rama. */
  function drawAuraDetail(aura, time) {
    if (!aura) return;
    ctx.save();
    ctx.globalAlpha = 0.82;
    for (var i = 0; i < 9; i++) {
      var a = time * 2.3 + i / 9 * Math.PI * 2;
      var r = 43 + Math.sin(time * 3.4 + i * 1.7) * 5;
      var x = Math.cos(a) * r, y = Math.sin(a) * r * 0.88 + 8;
      ctx.fillStyle = i % 2 ? aura.color : aura.color2;
      ctx.shadowColor = aura.color; ctx.shadowBlur = 8;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
      if (aura.detail === 'aura-petalos') {
        ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.2, 0.5, 0, Math.PI * 2); ctx.fill();
      } else if (aura.detail === 'aura-brasas') {
        ctx.beginPath();
        ctx.moveTo(0, -8); ctx.quadraticCurveTo(5, 2, 0, 7);
        ctx.quadraticCurveTo(-5, 2, 0, -8); ctx.fill();
      } else if (aura.detail === 'aura-lunar' || aura.detail === 'aura-eclipse') {
        ctx.beginPath(); ctx.arc(0, 0, 4.6, Math.PI * 0.3, Math.PI * 1.7); ctx.fill();
      } else if (aura.detail === 'aura-marea') {
        ctx.strokeStyle = aura.color; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 6, 0.2, Math.PI * 1.25); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(0, 0, 3 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    ctx.shadowBlur = 0;
    ctx.strokeStyle = aura.color; ctx.globalAlpha = 0.38; ctx.lineWidth = 3;
    ctx.setLineDash([5, 10]);
    ctx.beginPath();
    ctx.ellipse(0, 8, 47, 40, time * 0.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /* Brote espinoso de Sela. */
  function drawSprout(sp, camX, camY, time, whip) {
    var sx = sp.x - camX, sy = sp.y - camY;
    if (sx < -70 || sy < -90 || sx > viewW + 70 || sy > viewH + 70) return;
    var fade = Math.min(1, sp.life / 1.2);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = 0.35 + fade * 0.65;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(0, 10, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(163,230,53,0.55)'; ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.arc(0, 0, 25 + Math.sin(time * 4 + sp.seed) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(Math.sin(sp.wobble || 0) * 0.12);
    ctx.strokeStyle = '#3f6212'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(-5, -4, 0, -18); ctx.stroke();
    ctx.strokeStyle = '#65a30d'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0, 4);
    ctx.quadraticCurveTo(-16, -2, -20, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(16, -8, 20, -20); ctx.stroke();
    ctx.fillStyle = '#84cc16';
    ctx.strokeStyle = '#ecfccb'; ctx.lineWidth = 1.6;
    [[-21, -16, -0.7], [21, -22, 0.7], [-13, 2, -0.4], [13, -4, 0.4]].forEach(function (leaf) {
      ctx.save(); ctx.translate(leaf[0], leaf[1]); ctx.rotate(leaf[2]);
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 4.6, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke(); ctx.restore();
    });
    var head = ctx.createRadialGradient(-3, -27, 2, 0, -24, 17);
    head.addColorStop(0, '#ecfccb'); head.addColorStop(0.45, '#a3e635');
    head.addColorStop(1, '#365314');
    ctx.fillStyle = head;
    ctx.shadowColor = '#a3e635'; ctx.shadowBlur = 13;
    ctx.beginPath(); ctx.arc(0, -24, 14, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (var th = 0; th < 7; th++) {
      var ta = -Math.PI * 0.85 + th * Math.PI * 0.28;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ta) * 12, -24 + Math.sin(ta) * 12);
      ctx.lineTo(Math.cos(ta) * 20, -24 + Math.sin(ta) * 20);
      ctx.stroke();
    }
    ctx.fillStyle = '#1a2e05';
    ctx.beginPath(); ctx.arc(-4.5, -26, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4.5, -26, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#365314'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -20, 5, 0.15, Math.PI - 0.15); ctx.stroke();
    if (whip) {
      ctx.strokeStyle = 'rgba(253,164,175,0.85)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -8, 31, time * 3, time * 3 + Math.PI * 1.2); ctx.stroke();
    }
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = 'rgba(4,6,26,0.75)';
    ctx.fillRect(-16, 15, 32, 4);
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(-16, 15, 32 * Math.max(0, sp.life / (sp.maxLife || 1)), 4);
    ctx.restore();
  }

  /* Estelas de la esquiva: siluetas del Errante estiradas en la
     dirección del impulso, de más vieja a más reciente. */
  function drawDashGhosts(run, camX, camY) {
    var ghosts = run.dashGhosts || [];
    var reduced = reducedMotion();
    ghosts.forEach(function (g, index) {
      if (reduced && index % 2 === 1) return;
      var frac = Math.max(0, Math.min(1, g.life / (g.maxLife || 0.34)));
      ctx.save();
      ctx.translate(g.x - camX, g.y - camY);
      ctx.rotate(g.facing + Math.PI / 2);
      ctx.scale(0.9, 1.22);
      ctx.globalAlpha = (reduced ? 0.16 : 0.34) * frac;
      ctx.fillStyle = g.color2 || g.color;
      ctx.beginPath();
      ctx.moveTo(-13, -6);
      ctx.quadraticCurveTo(-19, 16, -12, 36);
      ctx.lineTo(0, 28); ctx.lineTo(12, 36);
      ctx.quadraticCurveTo(19, 16, 13, -6);
      ctx.quadraticCurveTo(0, -13, -13, -6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = g.color;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -27); ctx.lineTo(15, -8); ctx.lineTo(11, 16);
      ctx.lineTo(0, 8); ctx.lineTo(-11, 16); ctx.lineTo(-15, -8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, -13, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 1, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  /* Líneas de velocidad tras el Errante durante la esquiva. */
  function drawDashSpeedLines(run, camX, camY, time) {
    if (reducedMotion() || !(run.dashFxTimer > 0) ||
        quality.current().tier >= 2) return;
    var duration = run.dashFxDuration || 0.39;
    var progress = 1 - Math.max(0, Math.min(1, run.dashFxTimer / duration));
    var strength = Math.sin(Math.PI * Math.min(1, progress * 1.12));
    if (strength <= 0.03) return;
    var sx = run.x - camX, sy = run.y - camY;
    var dx = run.dashDirX || 0, dy = run.dashDirY || -1;
    var px = -dy, py = dx;
    ctx.save();
    ctx.lineCap = 'round';
    for (var i = 0; i < 11; i++) {
      var side = (i - 5) * 13 + Math.sin(i * 12.9898) * 5;
      var back = 34 + (i % 4) * 17 + progress * 46;
      var len = (42 + (i % 3) * 22) * strength;
      var x1 = sx - dx * back + px * side;
      var y1 = sy - dy * back + py * side;
      ctx.strokeStyle = i % 3 === 0
        ? 'rgba(244,114,182,' + (0.5 * strength) + ')'
        : 'rgba(165,243,252,' + (0.55 * strength) + ')';
      ctx.lineWidth = i % 3 === 0 ? 3 : 2.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - dx * len, y1 - dy * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- Errantes épicos ---------- */
  function drawPlayer(run, camX, camY, time, scale) {
    if (run.over && run.cause === 'death') return;
    scale = scale || 1;
    var sx = run.x - camX, sy = run.y - camY;
    var dashing = (run.dashTimer || 0) > 0 || (run.dashGraceTimer || 0) > 0;
    var dashProgress = run.dashDuration
      ? Math.max(0, Math.min(1, (run.dashElapsed || 0) / run.dashDuration)) : 0;
    var dashStrength = dashing ? Math.sin(Math.PI * dashProgress) : 0;
    var blink = !dashing && run.hurtTimer > 0 &&
      Math.floor(time * 18) % 2 === 0;
    var ch = run.character || AV.CHARACTERS[0];
    /* Aspecto por rama: tiñe aura, capa y cuerpo. Sin rama, default. */
    var aspect = run.aspect || null;
    var mainColor = aspect ? aspect.color : ch.color;
    var capeColor = aspect ? aspect.color2 : ch.color2;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(0, 19, 17, 6.5, 0, 0, Math.PI * 2); ctx.fill();

    /* Aura de la Última Luz */
    var pulse = 1 + Math.sin(time * 3.2) * 0.06;
    var aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 46 * pulse);
    aura.addColorStop(0, aspect ? aspect.aura : 'rgba(255,247,237,0.34)');
    aura.addColorStop(0.45, 'rgba(255,247,237,0.10)');
    aura.addColorStop(1, 'rgba(255,247,237,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(0, 0, 46 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = mainColor;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 9]);
    ctx.beginPath(); ctx.arc(0, 0, 31 * pulse, time * 1.5, time * 1.5 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    if (scale === 1 && !run.stats.fusionCorriente) {
      ctx.strokeStyle = 'rgba(148,197,255,0.10)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, run.stats.magnet, 0, Math.PI * 2); ctx.stroke();
    }
    /* Identidad de fusión alrededor del Errante (no componentes sueltos). */
    var fusion = fusionVisual(run);
    if (fusion === 'eco-hambriento') {
      ctx.save();
      ctx.translate(-Math.cos(run.facing) * 30, -Math.sin(run.facing) * 30);
      ctx.rotate(run.facing + Math.PI / 2);
      ctx.globalAlpha = 0.52 + Math.sin(time * 7) * 0.1;
      ctx.fillStyle = '#701a75';
      ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -27); ctx.lineTo(17, -7); ctx.lineTo(11, 24);
      ctx.lineTo(0, 14); ctx.lineTo(-11, 24); ctx.lineTo(-17, -7);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath(); ctx.arc(-5, -12, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(5, -12, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -2, 7, 0.15, Math.PI - 0.15); ctx.stroke();
      ctx.restore();
    } else if (fusion === 'danza-marea') {
      ctx.save();
      for (var ribbon = 0; ribbon < 3; ribbon++) {
        ctx.strokeStyle = ribbon === 1 ? 'rgba(244,114,182,0.82)' : 'rgba(45,212,191,0.86)';
        ctx.lineWidth = 4 - ribbon * 0.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (var rp = 0; rp <= 18; rp++) {
          var ra = time * 3.4 + ribbon * 2.1 + rp * 0.32;
          var rr2 = 34 + rp * 1.35 + Math.sin(time * 6 + rp) * 3;
          var rx = Math.cos(ra) * rr2, ry = Math.sin(ra) * rr2 * 0.82;
          if (rp === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      }
      ctx.restore();
    } else if (fusion === 'corazon-eterno') {
      ctx.save();
      var heartPulse = 1 + Math.sin(time * 4.2) * 0.12;
      var heartAura = ctx.createRadialGradient(0, 0, 8, 0, 0, 72 * heartPulse);
      heartAura.addColorStop(0, 'rgba(253,224,71,0.34)');
      heartAura.addColorStop(0.55, 'rgba(251,191,36,0.13)');
      heartAura.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = heartAura;
      ctx.beginPath(); ctx.arc(0, 0, 72 * heartPulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(253,224,71,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 43 * heartPulse, time * 1.8, time * 1.8 + Math.PI * 1.55); ctx.stroke();
      ctx.restore();
    } else if (fusion === 'fiebre-vacio') {
      ctx.save();
      for (var flame = 0; flame < 7; flame++) {
        var fa = flame / 7 * Math.PI * 2 + time * 2.7;
        var fx = Math.cos(fa) * 39, fy = Math.sin(fa) * 39;
        ctx.fillStyle = flame % 2 ? 'rgba(163,230,53,0.9)' : 'rgba(251,146,60,0.92)';
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 13);
        ctx.quadraticCurveTo(fx + 8, fy + 3, fx, fy + 10);
        ctx.quadraticCurveTo(fx - 8, fy + 3, fx, fy - 13);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.rotate(run.facing + Math.PI / 2);
    /* Inclinación y estiramiento en la dirección de la esquiva. */
    if (dashing) {
      var tilt = reducedMotion() ? 0.035 : 0.09;
      ctx.rotate(tilt * dashStrength);
      ctx.scale(1 - 0.13 * dashStrength, 1 + 0.18 * dashStrength);
    }
    ctx.globalAlpha = blink ? 0.45 : 1;
    var sway = dashing ? Math.sin(time * 18) * 5.5
      : run.moving ? Math.sin(time * 11) * 3.2 : Math.sin(time * 2.4) * 1.4;

    /* Capa que ondea tras el Errante (color de la rama si la hay) */
    ctx.fillStyle = capeColor;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.quadraticCurveTo(-19 + sway, 16, -13 + sway * 1.5, 34);
    ctx.lineTo(-4 + sway, 27);
    ctx.lineTo(0, 37 + Math.abs(sway));
    ctx.lineTo(4 + sway, 27);
    ctx.lineTo(13 + sway * 1.5, 34);
    ctx.quadraticCurveTo(19 + sway, 16, 13, -6);
    ctx.quadraticCurveTo(0, -13, -13, -6);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    /* Arma / foco propio, tras el cuerpo */
    if (ch.id === 'kael') {
      ctx.save();
      ctx.translate(16, 2); ctx.rotate(0.65);
      ctx.fillStyle = '#e0f2fe';
      ctx.shadowColor = ch.color; ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, -30); ctx.lineTo(4.5, -8); ctx.lineTo(2, 8); ctx.lineTo(-2, 8); ctx.lineTo(-4.5, -8);
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-8, 8, 16, 4);
      ctx.fillRect(-2, 12, 4, 9);
      ctx.restore();
      ctx.fillStyle = '#fff7ed';
      ctx.shadowColor = '#fde68a'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(-17, 4 + Math.sin(time * 3.4) * 2, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    } else if (ch.id === 'lyra') {
      ctx.strokeStyle = '#0e7490'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(17, 26); ctx.lineTo(21, -22); ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(21, -27, 7, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(186,230,253,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(21, -27, 11, time * 3, time * 3 + Math.PI * 1.4); ctx.stroke();
    } else if (ch.id === 'bram') {
      /* Escudo de ceniza */
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-24, -10); ctx.lineTo(-10, -14); ctx.lineTo(-9, 8);
      ctx.quadraticCurveTo(-16, 20, -23, 12);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(-16, 0, 4, 0, Math.PI * 2); ctx.fill();
    } else if (ch.id === 'nyx') {
      ctx.fillStyle = '#f5d0fe';
      ctx.shadowColor = ch.color; ctx.shadowBlur = 10;
      [-1, 1].forEach(function (side) {
        ctx.save();
        ctx.translate(side * 16, 4); ctx.rotate(side * 0.9);
        ctx.beginPath();
        ctx.moveTo(0, -20); ctx.lineTo(4, 2); ctx.lineTo(0, 8); ctx.lineTo(-4, 2);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      ctx.shadowBlur = 0;
    } else if (ch.id === 'orin') {
      /* Frasco burbujeante */
      ctx.fillStyle = 'rgba(52,211,153,0.32)';
      ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(18, 8, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a7f3d0';
      ctx.beginPath(); ctx.arc(15, 11 + Math.sin(time * 5) * 1.5, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(21, 5 + Math.cos(time * 4.2) * 1.5, 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#065f46';
      ctx.strokeStyle = '#34d399';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-23, 8, 11, 14, 3); else ctx.rect(-23, 8, 11, 14);
      ctx.fill(); ctx.stroke();
    } else if (ch.id === 'sela') {
      /* Látigo de enredadera con espinas y brote compañero. */
      ctx.strokeStyle = '#65a30d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(15, 12);
      ctx.quadraticCurveTo(30, 2 + sway, 27, -18);
      ctx.quadraticCurveTo(25, -30, 34, -34 + Math.sin(time * 5) * 3);
      ctx.stroke();
      ctx.fillStyle = '#fda4af';
      [[24, -4], [28, -17], [31, -29]].forEach(function (pt) {
        ctx.beginPath();
        ctx.moveTo(pt[0], pt[1]); ctx.lineTo(pt[0] + 8, pt[1] - 3);
        ctx.lineTo(pt[0] + 2, pt[1] + 5); ctx.closePath(); ctx.fill();
      });
      ctx.strokeStyle = '#3f6212'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-18, 18);
      ctx.quadraticCurveTo(-20, 4, -17, -4); ctx.stroke();
      ctx.fillStyle = '#a3e635';
      ctx.shadowColor = '#a3e635'; ctx.shadowBlur = 11;
      ctx.beginPath(); ctx.arc(-17, -8, 7, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ecfccb';
      ctx.beginPath(); ctx.ellipse(-24, -13, 7, 3, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-10, -14, 7, 3, 0.6, 0, Math.PI * 2); ctx.fill();
    } else if (ch.id === 'iona') {
      /* Arco largo del eclipse con flecha dorada. */
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 11;
      ctx.beginPath();
      ctx.arc(13, -3, 27, -Math.PI * 0.62, Math.PI * 0.62);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,247,237,0.9)'; ctx.lineWidth = 1.8;
      var bowTopX = 13 + Math.cos(-Math.PI * 0.62) * 27;
      var bowTopY = -3 + Math.sin(-Math.PI * 0.62) * 27;
      var bowBotX = 13 + Math.cos(Math.PI * 0.62) * 27;
      var bowBotY = -3 + Math.sin(Math.PI * 0.62) * 27;
      ctx.beginPath();
      ctx.moveTo(bowTopX, bowTopY); ctx.lineTo(8, -3);
      ctx.lineTo(bowBotX, bowBotY); ctx.stroke();
      ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(4, -3); ctx.lineTo(38, -3); ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.moveTo(46, -3); ctx.lineTo(34, -8); ctx.lineTo(36, -3);
      ctx.lineTo(34, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.moveTo(5, -3); ctx.lineTo(-4, -9); ctx.lineTo(-1, -3);
      ctx.lineTo(-4, 3); ctx.closePath(); ctx.fill();
    }

    /* Cuerpo / armadura */
    ctx.shadowColor = mainColor; ctx.shadowBlur = 18;
    var grad = ctx.createLinearGradient(0, -24, 0, 22);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.32, mainColor);
    grad.addColorStop(1, capeColor);
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 2;
    var wide = ch.id === 'bram' ? 19 : 15;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(wide, -8);
    ctx.lineTo(wide - 4, 15);
    ctx.lineTo(5, 9);
    ctx.lineTo(0, 19);
    ctx.lineTo(-5, 9);
    ctx.lineTo(-(wide - 4), 15);
    ctx.lineTo(-wide, -8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;

    /* Hombreras */
    ctx.fillStyle = capeColor;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.ellipse(side * (wide - 1), -9, ch.id === 'bram' ? 9 : 7, 6, side * 0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    });

    /* Cabeza y tocado */
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath(); ctx.arc(0, -13, 7.5, 0, Math.PI * 2); ctx.fill();
    if (ch.id === 'lyra') {
      ctx.fillStyle = ch.color2;
      ctx.beginPath();
      ctx.moveTo(0, -40); ctx.lineTo(9, -17); ctx.lineTo(-9, -17);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = ch.color;
      ctx.beginPath(); ctx.ellipse(0, -16, 16, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    } else if (ch.id === 'bram') {
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      [-1, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.moveTo(side * 7, -18);
        ctx.quadraticCurveTo(side * 17, -24, side * 18, -13);
        ctx.stroke();
      });
      ctx.fillStyle = ch.color2;
      ctx.beginPath(); ctx.arc(0, -15, 8.5, Math.PI, Math.PI * 2); ctx.fill();
    } else if (ch.id === 'nyx') {
      ctx.fillStyle = ch.color2;
      ctx.beginPath();
      ctx.moveTo(0, -28); ctx.quadraticCurveTo(13, -20, 10, -6);
      ctx.quadraticCurveTo(0, -12, -10, -6);
      ctx.quadraticCurveTo(-13, -20, 0, -28);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(11, -24, 4.5, Math.PI * 0.35, Math.PI * 1.65); ctx.fill();
    } else if (ch.id === 'orin') {
      ctx.fillStyle = ch.color2;
      ctx.beginPath(); ctx.arc(0, -16, 9, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.strokeStyle = '#a7f3d0'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(-4, -13, 3.6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(4, -13, 3.6, 0, Math.PI * 2); ctx.stroke();
    } else if (ch.id === 'sela') {
      /* Corona de hojas y espinas rosas. */
      ctx.fillStyle = '#365314';
      ctx.beginPath(); ctx.arc(0, -15, 9, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      for (var leafI = -2; leafI <= 2; leafI++) {
        ctx.save();
        ctx.translate(leafI * 6, -21 - (2 - Math.abs(leafI)) * 2);
        ctx.rotate(leafI * 0.42);
        ctx.fillStyle = leafI % 2 ? '#84cc16' : '#a3e635';
        ctx.beginPath(); ctx.ellipse(0, -6, 4.2, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fda4af';
      ctx.beginPath(); ctx.arc(0, -25, 3.4, 0, Math.PI * 2); ctx.fill();
    } else if (ch.id === 'iona') {
      /* Diadema de eclipse: luna negra con borde dorado. */
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath(); ctx.arc(0, -15, 9, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.fillStyle = '#05030f';
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.2;
      ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(0, -27, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(-9, -19, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(9, -19, 2, 0, Math.PI * 2); ctx.fill();
    } else { /* kael: diadema de luz */
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -15, 8, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = '#fff7ed';
      ctx.beginPath(); ctx.arc(0, -23, 3, 0, Math.PI * 2); ctx.fill();
    }
    /* Núcleo de la Última Luz */
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#fde68a'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(0, 1, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    /* Detalle del aspecto por rama, sobre el cuerpo. */
    drawAspectDetail(aspect, time);
    /* Aura cosmética: se suma al aspecto, no lo sustituye. */
    drawAuraDetail(run.aura || null, time);
    ctx.restore();
    if (run.invulnerableTimer > 0 || dashing) {
      ctx.save();
      ctx.strokeStyle = dashing
        ? 'rgba(165,243,252,0.98)' : 'rgba(253,224,71,0.95)';
      ctx.lineWidth = dashing ? 4 : 3.4;
      ctx.shadowColor = dashing ? '#22d3ee' : '#fbbf24';
      ctx.shadowBlur = 16;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(sx, sy, (dashing ? 45 : 42) * scale + Math.sin(time * 8) * 2,
        time * 2.4, time * 2.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (dashing) {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sx, sy, 37 * scale, -time * 3.2, -time * 3.2 + Math.PI * 1.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (run.slowTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125,211,252,0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.arc(sx, sy, 29 + Math.sin(time * 6) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    /* Escudo: Coraza voraz tiene fauces; Corazón Eterno es dorado. */
    if (run.shield > 0) {
      ctx.save();
      var shieldFrac = Math.min(1, run.shield / Math.max(1, run.stats.shieldMax || run.shield));
      var shieldR = (36 + Math.sin(time * 3) * 2) * scale;
      if (run.stats.fusionCoraza) {
        ctx.strokeStyle = 'rgba(45,212,191,' + (0.45 + shieldFrac * 0.5) + ')';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#2dd4bf'; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(sx, sy, shieldR, time * 1.4, time * 1.4 + Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ccfbf1';
        for (var tooth = 0; tooth < 12; tooth++) {
          var toothA = tooth / 12 * Math.PI * 2 - time * 1.4;
          var tx = sx + Math.cos(toothA) * shieldR;
          var ty = sy + Math.sin(toothA) * shieldR;
          ctx.save(); ctx.translate(tx, ty); ctx.rotate(toothA + Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(0, tooth % 2 ? 11 * scale : -11 * scale);
          ctx.lineTo(5 * scale, 0); ctx.lineTo(-5 * scale, 0);
          ctx.closePath(); ctx.fill(); ctx.restore();
        }
      } else {
        ctx.strokeStyle = run.stats.fusionCorazon
          ? 'rgba(253,224,71,' + (0.45 + shieldFrac * 0.5) + ')'
          : 'rgba(125,211,252,' + (0.35 + shieldFrac * 0.55) + ')';
        ctx.lineWidth = run.stats.fusionCorazon ? 4 : 3;
        ctx.shadowColor = run.stats.fusionCorazon ? '#fbbf24' : '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(sx, sy, shieldR, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
    /* Corriente Abisal: anillo espiral que arrastra gemas orbitando. */
    if (run.stats.fusionCorriente) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34,211,238,0.72)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var sp = 0; sp <= 44; sp++) {
        var spa = time * 2.6 + sp * 0.24;
        var spr = (28 + sp * 1.55) * scale;
        var spx = sx + Math.cos(spa) * spr, spy = sy + Math.sin(spa) * spr * 0.9;
        if (sp === 0) ctx.moveTo(spx, spy); else ctx.lineTo(spx, spy);
      }
      ctx.stroke();
      for (var og = 0; og < 5; og++) {
        var oa = time * 3.2 + (og / 5) * Math.PI * 2;
        var ox = sx + Math.cos(oa) * 92 * scale, oy = sy + Math.sin(oa) * 92 * scale;
        ctx.fillStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(ox, oy - 7 * scale); ctx.lineTo(ox + 5 * scale, oy);
        ctx.lineTo(ox, oy + 7 * scale); ctx.lineTo(ox - 5 * scale, oy);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    /* Orbitales: cuchillas, o núcleos incandescentes si es Corona. */
    if (run.stats.blades > 0) {
      if (run.stats.fusionCorona) {
        ctx.save();
        ctx.strokeStyle = 'rgba(251,146,60,0.55)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.arc(sx, sy, 78 * scale, -time * 1.7, -time * 1.7 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      for (var b = 0; b < run.stats.blades; b++) {
        var ba = run.bladeAngle + (b / run.stats.blades) * Math.PI * 2;
        var bx = sx + Math.cos(ba) * 78 * scale, by = sy + Math.sin(ba) * 78 * scale;
        ctx.save();
        ctx.translate(bx, by);
        if (run.stats.fusionCorona) {
          var corePulse = 1 + Math.sin(time * 8 + b * 1.7) * 0.14;
          ctx.scale(scale * corePulse, scale * corePulse);
          var coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 19);
          coreGrad.addColorStop(0, '#fff7ed');
          coreGrad.addColorStop(0.35, '#fde68a');
          coreGrad.addColorStop(0.72, '#fb923c');
          coreGrad.addColorStop(1, 'rgba(225,29,72,0)');
          ctx.fillStyle = coreGrad;
          ctx.shadowColor = '#fb923c'; ctx.shadowBlur = 18;
          ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, 10, time * 5 + b, time * 5 + b + Math.PI * 1.35); ctx.stroke();
        } else {
          ctx.rotate(ba + time * 9);
          ctx.scale(scale * (run.stats.bladeSize || 1), scale * (run.stats.bladeSize || 1));
          ctx.fillStyle = '#fde68a';
          ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 13;
          ctx.beginPath();
          ctx.moveTo(0, -18); ctx.lineTo(6, 0); ctx.lineTo(0, 18); ctx.lineTo(-6, 0);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  function drawHazard(h, camX, camY, time) {
    var sx = h.x - camX, sy = h.y - camY;
    var reach = h.kind === 'beam' ? (h.length || 680) : (h.radius || 0) + 80;
    if (sx < -reach || sy < -reach || sx > viewW + reach || sy > viewH + reach) return;
    ctx.save();
    var color = h.color || '#f43f5e';
    if (h.kind === 'poison' || h.kind === 'spore') {
      var active = h.delay <= 0;
      ctx.globalAlpha = active ? 0.5 : 0.28;
      ctx.fillStyle = h.kind === 'spore' ? '#65a30d' : '#16a34a';
      ctx.beginPath(); ctx.ellipse(sx, sy, h.radius, h.radius * 0.82, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = active ? 0.92 : 0.62;
      ctx.strokeStyle = active ? (h.kind === 'spore' ? '#bef264' : '#4ade80') : '#fb923c'; ctx.lineWidth = active ? 2.5 : 3;
      ctx.setLineDash(active ? [] : [9, 8]);
      ctx.beginPath(); ctx.ellipse(sx, sy, h.radius, h.radius * 0.82, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(254,249,195,0.9)';
      for (var i = 0; i < 6; i++) {
        var bx = sx + Math.sin(time * 2.2 + i * 2.4) * h.radius * 0.58;
        var by = sy + Math.cos(time * 1.8 + i * 1.7) * h.radius * 0.42 -
          (h.kind === 'spore' ? (time * 18 + i * 13) % 28 : 0);
        ctx.beginPath(); ctx.arc(bx, by, 3 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
    } else if (h.kind === 'beam') {
      var telegraph = h.delay > 0;
      ctx.translate(sx, sy);
      ctx.rotate(h.angle || 0);
      ctx.globalAlpha = telegraph ? 0.22 : 0.34;
      ctx.fillStyle = telegraph ? '#f97316' : color;
      ctx.fillRect(0, -(h.width || 34), h.length || 680, (h.width || 34) * 2);
      ctx.globalAlpha = telegraph ? 0.75 : 1;
      ctx.strokeStyle = telegraph ? '#fb923c' : '#ffffff';
      ctx.lineWidth = telegraph ? 3 : 5;
      ctx.setLineDash(telegraph ? [14, 10] : []);
      ctx.shadowColor = color; ctx.shadowBlur = telegraph ? 0 : 18;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(h.length || 680, 0); ctx.stroke();
      if (!telegraph) {
        ctx.strokeStyle = color; ctx.lineWidth = 11;
        ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(h.length || 680, 0); ctx.stroke();
      }
      ctx.setLineDash([]);
    } else if (h.kind === 'ring' || h.kind === 'void-ring' || h.kind === 'wave-ring') {
      var ringTelegraph = h.delay > 0;
      ctx.globalAlpha = ringTelegraph ? 0.45 : 0.95;
      ctx.strokeStyle = ringTelegraph ? '#fb7185' : (h.kind === 'wave-ring' ? '#5eead4' : color);
      ctx.lineWidth = ringTelegraph ? 3 : 9;
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = ringTelegraph ? 0 : 16;
      ctx.setLineDash(ringTelegraph ? [10, 9] : []);
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(8, h.radius), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(5, h.radius - 18), 0, Math.PI * 2); ctx.stroke();
    } else if (h.kind === 'root' || h.kind === 'cage') {
      var rootActive = h.delay <= 0;
      ctx.globalAlpha = rootActive ? 0.34 : 0.2;
      ctx.fillStyle = h.kind === 'cage' ? '#475569' : '#365314';
      ctx.beginPath(); ctx.arc(sx, sy, h.radius, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = rootActive ? (h.kind === 'cage' ? '#cbd5e1' : '#84cc16') : '#fb923c';
      ctx.lineWidth = 3;
      ctx.setLineDash(rootActive ? [] : [10, 8]);
      ctx.beginPath(); ctx.arc(sx, sy, h.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineCap = 'round';
      for (var bar = -2; bar <= 2; bar++) {
        ctx.strokeStyle = h.kind === 'cage' ? 'rgba(226,232,240,0.9)' : 'rgba(101,163,13,0.95)';
        ctx.lineWidth = h.kind === 'cage' ? 4 : 6;
        ctx.beginPath();
        if (h.kind === 'cage') {
          ctx.moveTo(sx + bar * h.radius * 0.34, sy - h.radius * 0.82);
          ctx.lineTo(sx + bar * h.radius * 0.34, sy + h.radius * 0.82);
        } else {
          ctx.moveTo(sx + bar * 18, sy + h.radius * 0.72);
          ctx.quadraticCurveTo(sx + bar * 26, sy, sx + bar * 12, sy - h.radius * 0.78);
        }
        ctx.stroke();
      }
    } else if (h.kind === 'shard' || h.kind === 'void' || h.kind === 'spike' ||
        h.kind === 'seed' || h.kind === 'pillar' || h.kind === 'meteor' ||
        h.kind === 'ember') {
      var frac = Math.max(0, Math.min(1, h.delay / 1.05));
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(sx, sy, h.radius, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.96;
      ctx.strokeStyle = h.delay > 0 ? '#fb923c' : color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, sy, h.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(sx, sy, h.radius * frac, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 21px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var glyph = h.kind === 'void' ? '◉' : h.kind === 'spike' ? '♜' :
        h.kind === 'seed' ? '✿' : h.kind === 'pillar' ? '◆' :
        h.kind === 'meteor' ? '★' : h.kind === 'ember' ? '♨' : '◇';
      ctx.fillText(glyph, sx, sy);
      if (h.kind === 'meteor' || h.kind === 'pillar') {
        ctx.strokeStyle = 'rgba(255,255,255,0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx + h.radius * 0.55, sy - h.radius * (0.5 + frac));
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
    } else if (h.kind === 'well') {
      var activeW = h.delay <= 0;
      ctx.globalAlpha = activeW ? 0.15 : 0.08;
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath(); ctx.arc(sx, sy, h.radius, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3;
      ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 14;
      for (var k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(sx, sy, 34 + k * 32, time * (1.7 - k * 0.3) + k * 2.1,
          time * (1.7 - k * 0.3) + k * 2.1 + Math.PI * 1.3);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }


  /* Dibuja una run (o el fondo animado del menú si run es null). */

  /* Formaciones: telegrafía previa y etiqueta/forma del grupo para
     que se entienda qué hace cada una de un vistazo. */
  function formationColor(type) {
    return type === 'circle' ? '#67e8f9' : type === 'wedge' ? '#fb923c'
      : type === 'escort' ? '#fbbf24' : '#c084fc';
  }
  function drawFormationLabel(x, y, text, color) {
    ctx.save();
    ctx.font = '800 12px Rajdhani, sans-serif';
    var w = ctx.measureText(text).width + 18;
    var lx = Math.max(w / 2 + 6, Math.min(viewW - w / 2 - 6, x));
    var ly = Math.max(24, Math.min(viewH - 24, y));
    ctx.fillStyle = 'rgba(4,6,26,0.88)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(lx - w / 2, ly - 11, w, 22, 11);
    else ctx.rect(lx - w / 2, ly - 11, w, 22);
    ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fff7ed'; ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, lx, ly + 0.5);
    ctx.restore();
  }
  function drawFormations(run, camX, camY, time) {
    var pending = run.pendingFormation;
    if (pending) {
      var px = pending.x - camX, py = pending.y - camY;
      var color = formationColor(pending.type);
      var frac = 1 - Math.max(0, Math.min(1,
        pending.timer / (pending.duration || 0.9)));
      ctx.save();
      ctx.globalAlpha = 0.32 + frac * 0.5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px, py, pending.radius, pending.radius * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = color; ctx.lineWidth = 3;
      ctx.setLineDash([13, 9]);
      ctx.beginPath();
      ctx.ellipse(px, py, pending.radius, pending.radius * 0.88, 0,
        reducedMotion() ? 0 : time * 1.4,
        (reducedMotion() ? 0 : time * 1.4) + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      /* Puntos donde aparecerán, parpadeando con la cuenta atrás. */
      var dots = pending.type === 'escort' ? 7 : 8;
      ctx.fillStyle = '#fff7ed';
      for (var di = 0; di < dots; di++) {
        var da = di / dots * Math.PI * 2;
        var dr = pending.type === 'circle' ? pending.radius
          : pending.type === 'escort' ? 82 : pending.radius * 0.62;
        ctx.beginPath();
        ctx.arc(px + Math.cos(da) * dr, py + Math.sin(da) * dr * 0.88,
          4 + frac * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      drawFormationLabel(px, py - pending.radius * 0.88 - 22,
        pending.label, color);
    }
    var groups = {};
    run.enemies.forEach(function (e) {
      if (e.dead || !e.formationType || !e.formationId) return;
      if (!groups[e.formationId]) groups[e.formationId] = [];
      groups[e.formationId].push(e);
    });
    Object.keys(groups).forEach(function (id) {
      var members = groups[id];
      var type = members[0].formationType;
      var color = formationColor(type);
      var cx = 0, cy = 0, core = null, mergeTimer = null;
      members.forEach(function (e) {
        cx += e.x; cy += e.y;
        if (e.formationRole === 'core' || e.formationRole === 'leader') core = e;
        if (type === 'merge') {
          mergeTimer = mergeTimer == null ? e.mergeTimer
            : Math.min(mergeTimer, e.mergeTimer || 0);
        }
      });
      cx /= members.length; cy /= members.length;
      var sx = cx - camX, sy = cy - camY;
      if (sx < -260 || sy < -260 || sx > viewW + 260 || sy > viewH + 260) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = type === 'circle' ? 0.34 : 0.42;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 8]);
      if (type === 'circle') {
        ctx.beginPath();
        members.forEach(function (e, i) {
          var ex = e.x - camX, ey = e.y - camY;
          if (i === 0) ctx.moveTo(ex, ey); else ctx.lineTo(ex, ey);
        });
        ctx.closePath(); ctx.stroke();
      } else if (core) {
        members.forEach(function (e) {
          if (e === core) return;
          ctx.beginPath();
          ctx.moveTo(core.x - camX, core.y - camY);
          ctx.lineTo(e.x - camX, e.y - camY);
          ctx.stroke();
        });
        if (type === 'escort' && (core.escortCount || 0) >= 3) {
          ctx.setLineDash([]);
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.arc(core.x - camX, core.y - camY, core.radius + 15 +
            (reducedMotion() ? 0 : Math.sin(time * 5) * 2), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (type === 'merge') {
        ctx.beginPath();
        ctx.arc(sx, sy, 92, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx, sy, 100, -Math.PI / 2,
          -Math.PI / 2 + Math.max(0, Math.min(1, (mergeTimer || 0) / 7)) * Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      var label = type === 'circle' ? '○ RODEO'
        : type === 'wedge' ? '▶ CUÑA'
        : type === 'escort'
          ? ((core && (core.escortCount || 0) >= 3)
            ? 'ESCOLTA · protegido' : 'ESCOLTA')
        : type === 'merge'
          ? '◉ FUSIÓN EN ' + Math.ceil(mergeTimer || 0) + 's'
        : '◉ FUSIONADO';
      drawFormationLabel(sx, sy - 118, label, color);
    });
  }

  function draw(run, time) {
    if (!ctx) return;
    var camX, camY;
    var zoom = 1;
    if (run) {
      var shakeX = run.shake ? (Math.random() - 0.5) * run.shake : 0;
      var shakeY = run.shake ? (Math.random() - 0.5) * run.shake : 0;
      var leadX = 0, leadY = 0;
      /* Pulso de cámara de la esquiva: ligero zoom, la cámara se queda
         un poco atrás (el Errante se adelanta en pantalla) y una
         vibración breve y suave. Con movimiento reducido, nada. */
      if (!reducedMotion() && run.dashFxTimer > 0) {
        var fxDuration = run.dashFxDuration || 0.39;
        var fxProgress = 1 - Math.max(0, Math.min(1,
          run.dashFxTimer / fxDuration));
        var fxStrength = Math.sin(Math.PI * Math.min(1, fxProgress * 1.08));
        zoom = 1 + 0.035 * fxStrength;
        leadX = -(run.dashDirX || 0) * 26 * fxStrength;
        leadY = -(run.dashDirY || 0) * 26 * fxStrength;
        shakeX += Math.sin(time * 92) * 1.6 * fxStrength;
        shakeY += Math.cos(time * 83) * 1.3 * fxStrength;
      }
      /* Objetivo: Errante con ligero adelanto hacia donde se mueve.
         La cámara lo persigue suave (sin tirones al cambiar de rumbo)
         y nunca se retrasa más de 72 px para no perder peligro. */
      var moveLead = run.moving && !reducedMotion() ? 30 : 0;
      var targetX = run.x - viewW / 2 + leadX +
        Math.cos(run.facing || 0) * moveLead;
      var targetY = run.y - viewH / 2 + leadY +
        Math.sin(run.facing || 0) * moveLead;
      var frameDt = lastDrawTime
        ? Math.max(0.001, Math.min(0.05, time - lastDrawTime)) : 0.016;
      if (camSmoothX == null || reducedMotion()) {
        camSmoothX = targetX; camSmoothY = targetY;
      } else {
        var follow = 1 - Math.exp(-frameDt * 7.5);
        camSmoothX += (targetX - camSmoothX) * follow;
        camSmoothY += (targetY - camSmoothY) * follow;
        var lagX = targetX - camSmoothX, lagY = targetY - camSmoothY;
        var lag = Math.hypot(lagX, lagY);
        if (lag > 72) {
          camSmoothX = targetX - lagX / lag * 72;
          camSmoothY = targetY - lagY / lag * 72;
        }
      }
      camX = camSmoothX + shakeX;
      camY = camSmoothY + shakeY;
    } else {
      camSmoothX = null; camSmoothY = null;
      camX = Math.cos(time * 0.07) * 180 - viewW / 2;
      camY = Math.sin(time * 0.05) * 140 - viewH / 2;
    }
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom,
      dpr * viewW / 2 * (1 - zoom), dpr * viewH / 2 * (1 - zoom));
    drawBackground(camX, camY, time, run ? run.world : (menuWorld || AV.WORLDS[0]));
    if (!run) {
      /* Errante elegido flotando sobre el mundo del menú */
      var fake = {
        x: camX + viewW / 2, y: camY + viewH / 2 - Math.min(205, viewH * 0.26),
        facing: -Math.PI / 2 + Math.sin(time * 0.8) * 0.25,
        hurtTimer: 0, over: false, slowTimer: 0, moving: false,
        character: menuCharacter, aspect: menuAspect, aura: menuAura,
        stats: { magnet: 95, blades: 2 }, bladeAngle: time * 1.4
      };
      drawPlayer(fake, camX, camY, time, 1.65);
      return;
    }

    (run.hazards || []).forEach(function (h) { drawHazard(h, camX, camY, time); });
    run.gems.forEach(function (g) { drawGem(g, camX, camY, time); });
    (run.hearts || []).forEach(function (h) {
      var hx = h.x - camX, hy = h.y - camY + Math.sin(time * 4 + h.t) * 3;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.fillStyle = '#34d399';
      ctx.shadowColor = '#34d399'; ctx.shadowBlur = 14;
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('♥', 0, 0);
      ctx.restore();
    });
    (run.friendlyPools || []).forEach(function (pool) {
      var px2 = pool.x - camX, py2 = pool.y - camY;
      if (px2 < -pool.radius - 40 || py2 < -pool.radius - 40 ||
          px2 > viewW + pool.radius + 40 || py2 > viewH + pool.radius + 40) return;
      var fade = Math.min(1, pool.life / 0.6);
      var colors = { rift: '168,85,247', trail: '56,189,248', blast: '251,146,60', poison: '74,222,128' };
      if (pool.kind === 'rift' && run.stats.fusionJuicio) colors.rift = '251,191,36';
      if (pool.kind === 'trail' && run.stats.fusionDanza) colors.trail = '45,212,191';
      if (pool.kind === 'blast' && run.stats.fusionCorona) colors.blast = '244,63,94';
      if (pool.kind === 'poison' && run.stats.fusionFiebre) colors.poison = '163,230,53';
      var rgb = colors[pool.kind] || '168,85,247';
      ctx.save();
      ctx.globalAlpha = 0.2 * fade;
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.beginPath();
      ctx.ellipse(px2, py2, pool.radius, pool.radius * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.5 * fade;
      ctx.strokeStyle = 'rgb(' + rgb + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(px2, py2, pool.radius * (0.92 + Math.sin(time * 5 + pool.x) * 0.05),
        pool.radius * 0.74, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    /* Aura: Horizonte helado sustituye escarcha+gravedad por un anillo
       de hielo con vórtice; sin fusión se ven las auras componentes. */
    if (run.stats.frostRadius > 0 || run.stats.gravityRadius > 0) {
      ctx.save();
      var auraX = run.x - camX, auraY = run.y - camY;
      if (run.stats.fusionHorizonte) {
        var horizonR = Math.max(run.stats.frostRadius, run.stats.gravityRadius * 0.82);
        var horizonGrad = ctx.createRadialGradient(auraX, auraY, 24, auraX, auraY, horizonR);
        horizonGrad.addColorStop(0, 'rgba(196,181,253,0.05)');
        horizonGrad.addColorStop(0.72, 'rgba(165,243,252,0.08)');
        horizonGrad.addColorStop(1, 'rgba(103,232,249,0)');
        ctx.fillStyle = horizonGrad;
        ctx.beginPath(); ctx.arc(auraX, auraY, horizonR, 0, Math.PI * 2); ctx.fill();
        for (var ring = 0; ring < 3; ring++) {
          ctx.strokeStyle = ring === 1 ? 'rgba(196,181,253,0.5)' : 'rgba(165,243,252,0.55)';
          ctx.lineWidth = ring === 1 ? 2.4 : 3.4;
          ctx.setLineDash(ring === 1 ? [7, 11] : [22, 13]);
          ctx.beginPath();
          ctx.arc(auraX, auraY, horizonR - ring * 24 + Math.sin(time * 3 + ring) * 3,
            time * (ring % 2 ? -1.15 : 0.85), time * (ring % 2 ? -1.15 : 0.85) + Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.fillStyle = '#e0f2fe';
        for (var shard = 0; shard < 8; shard++) {
          var shardA = shard / 8 * Math.PI * 2 + time * 0.85;
          var shardX = auraX + Math.cos(shardA) * horizonR;
          var shardY = auraY + Math.sin(shardA) * horizonR;
          ctx.save(); ctx.translate(shardX, shardY); ctx.rotate(shardA);
          ctx.beginPath();
          ctx.moveTo(10, 0); ctx.lineTo(-5, 5); ctx.lineTo(-2, 0); ctx.lineTo(-5, -5);
          ctx.closePath(); ctx.fill(); ctx.restore();
        }
      } else {
        if (run.stats.gravityRadius > 0) {
          ctx.strokeStyle = 'rgba(196,181,253,0.4)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 10]);
          ctx.beginPath();
          ctx.arc(auraX, auraY, run.stats.gravityRadius, time * 0.7, time * 0.7 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (run.stats.frostRadius > 0) {
          ctx.fillStyle = 'rgba(165,243,252,0.07)';
          ctx.beginPath(); ctx.arc(auraX, auraY, run.stats.frostRadius, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(165,243,252,0.38)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(auraX, auraY, run.stats.frostRadius + Math.sin(time * 3) * 3, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    (run.sprouts || []).forEach(function (sp) {
      drawSprout(sp, camX, camY, time, run.stats.sproutWhip > 0);
    });
    drawFormations(run, camX, camY, time);
    run.enemies.forEach(function (e) { drawEnemy(e, camX, camY, time, run.world.id, run); });
    /* Estados: quemadura 🔥, veneno ☠ y escarcha ❄ sobre el enemigo */
    run.enemies.forEach(function (e) {
      if (e.dead || (!e.burnTimer && !e.poisonStacks && !e.frosted && !(e.markTimer > 0))) return;
      if (e.markTimer > 0) {
        ctx.save();
        ctx.translate(e.x - camX, e.y - camY - e.radius - 24);
        ctx.fillStyle = '#05030f';
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.2;
        ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('☾', 0, 0.5);
        ctx.restore();
      }
      if (!e.burnTimer && !e.poisonStacks && !e.frosted) return;
      var marks = run.stats.fusionFiebre && e.burnTimer > 0 && e.poisonStacks > 0
        ? '☣' : (e.burnTimer > 0 ? '🔥' : '') +
          (e.poisonStacks > 0 ? '☠' : '') + (e.frosted ? '❄' : '');
      ctx.save();
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(marks, e.x - camX, e.y - camY - e.radius - 10);
      ctx.restore();
    });
    /* Aturdidos por el rayo: estrellitas */
    run.enemies.forEach(function (e) {
      if (!e.stunTimer || e.stunTimer <= 0 || e.dead) return;
      ctx.save();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      for (var si = 0; si < 3; si++) {
        var sa = time * 6 + si * 2.1;
        ctx.fillText('✦', e.x - camX + Math.cos(sa) * e.radius * 0.7,
          e.y - camY - e.radius - 8 + Math.sin(sa) * 4);
      }
      ctx.restore();
    });
    drawDeathGhosts(run, camX, camY, time);

    /* Rayos en cadena */
    run.chainLines.forEach(function (l) {
      ctx.save();
      ctx.strokeStyle = run.stats.fusionStorm
        ? 'rgba(196,181,253,' + Math.min(0.75, l.life * 5) + ')'
        : 'rgba(253,224,71,' + Math.min(0.75, l.life * 5) + ')';
      ctx.lineWidth = run.stats.fusionStorm ? 2.6 : 2;
      ctx.shadowColor = run.stats.fusionStorm ? '#a78bfa' : '#facc15'; ctx.shadowBlur = 4;
      ctx.beginPath();
      var mx = (l.x1 + l.x2) / 2 + (Math.random() - 0.5) * 26;
      var my = (l.y1 + l.y2) / 2 + (Math.random() - 0.5) * 26;
      ctx.moveTo(l.x1 - camX, l.y1 - camY);
      ctx.lineTo(mx - camX, my - camY);
      ctx.lineTo(l.x2 - camX, l.y2 - camY);
      ctx.stroke();
      ctx.restore();
    });

    /* Disparos inconfundibles también por forma:
       - Tuyos: cápsula redondeada cian con núcleo dorado y estela corta.
       - Enemigos: púa magenta/roja con núcleo oscuro y anillo de aviso. */
    run.projectiles.forEach(function (p) {
      var px = p.x - camX, py = p.y - camY;
      var ang = Math.atan2(p.vy, p.vx);
      ctx.save();
      ctx.translate(px, py); ctx.rotate(ang);
      ctx.globalAlpha = p.echo ? 0.5 : 0.92;
      ctx.lineCap = 'round';
      if (p.kind === 'arrow') {
        /* Flecha larga de Iona: dorada y fina, nunca púa enemiga. */
        ctx.strokeStyle = 'rgba(250,204,21,0.45)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-8, 0); ctx.stroke();
        ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 3;
        ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 7;
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.moveTo(21, 0); ctx.lineTo(9, -5); ctx.lineTo(11, 0);
        ctx.lineTo(9, 5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c4b5fd';
        ctx.beginPath();
        ctx.moveTo(-12, 0); ctx.lineTo(-20, -6); ctx.lineTo(-17, 0);
        ctx.lineTo(-20, 6); ctx.closePath(); ctx.fill();
        ctx.restore();
        return;
      }
      if (p.kind === 'thorn') {
        /* Espina de brote: verde con punta rosa. */
        ctx.strokeStyle = 'rgba(163,230,53,0.45)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-5, 0); ctx.stroke();
        ctx.fillStyle = '#a3e635';
        ctx.shadowColor = '#65a30d'; ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(13, 0); ctx.lineTo(-6, -4.6); ctx.lineTo(-2, 0);
        ctx.lineTo(-6, 4.6); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fda4af';
        ctx.beginPath(); ctx.arc(8, 0, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }
      ctx.strokeStyle = 'rgba(103,232,249,0.4)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-5, 0); ctx.stroke();
      ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 5;
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath(); ctx.ellipse(1, 0, 10, 5.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.ellipse(3, 0, 5.2, 2.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(5, 0, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    run.enemyShots.forEach(function (p) {
      var ex = p.x - camX, ey = p.y - camY;
      var r = Math.max(8, p.radius || 8);
      var spin = time * 7 + ex * 0.01;
      ctx.save();
      ctx.translate(ex, ey);
      /* Anillo de aviso: se lee como peligro aunque no distingas el color. */
      ctx.strokeStyle = 'rgba(244,63,94,0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(0, 0, r + 6 + Math.sin(time * 9) * 1.2, spin, spin + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.shadowColor = '#e11d48'; ctx.shadowBlur = 7;
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(r + 7, 0);
      ctx.lineTo(r * 0.25, r * 0.72);
      ctx.lineTo(-r * 0.9, r * 0.45);
      ctx.lineTo(-r * 0.45, 0);
      ctx.lineTo(-r * 0.9, -r * 0.45);
      ctx.lineTo(r * 0.25, -r * 0.72);
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#2a0618';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });

    drawDashGhosts(run, camX, camY);
    drawDashSpeedLines(run, camX, camY, time);
    drawPlayer(run, camX, camY, time, 1);

    /* Partículas */
    run.particles.forEach(function (p) {
      var alpha = Math.max(0, p.life / p.maxLife) * 0.72;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x - camX, p.y - camY, p.size * (1.25 - alpha * 0.45), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x - camX, p.y - camY, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });

    /* Números de daño */
    ctx.save();
    ctx.textAlign = 'center';
    run.damageNumbers.forEach(function (n) {
      ctx.globalAlpha = Math.min(1, n.life * 2.2);
      ctx.font = '800 ' + (n.heavy ? 22 : n.immune ? 16 : n.crit ? 20 : n.merged > 2 ? 17 : 14) + 'px Rajdhani, sans-serif';
      ctx.fillStyle = n.heavy ? '#fda4af' : n.immune ? '#a5f3fc' : n.hurt ? '#fb7185' : (n.crit ? '#fbbf24' : '#e0f2fe');
      ctx.strokeStyle = 'rgba(4,6,26,0.8)'; ctx.lineWidth = 3;
      var nx = n.x - camX, ny = n.y - camY;
      ctx.strokeText(n.text, nx, ny);
      ctx.fillText(n.text, nx, ny);
    });
    ctx.restore();

    lastDrawTime = time;
    /* Viñeta de daño y de vida baja */
    if (run.flash > 0) {
      var vg = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.34,
        viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.72);
      vg.addColorStop(0, 'rgba(225,29,72,0)');
      vg.addColorStop(1, 'rgba(225,29,72,' + (run.flash * 1.5) + ')');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    if (run.hp > 0 && run.hp / run.stats.maxHp < 0.28) {
      var pulse = 0.16 + 0.1 * Math.sin(time * 6);
      var lg = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.36,
        viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.72);
      lg.addColorStop(0, 'rgba(225,29,72,0)');
      lg.addColorStop(1, 'rgba(225,29,72,' + pulse + ')');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  AV.renderer = { init: init, resize: resize, draw: draw, setPalette: setPalette, setMenuCharacter: setMenuCharacter, getViewport: getViewport, getQuality: getQuality, observeFrame: observeFrame };
})(typeof window !== 'undefined' ? window : globalThis);

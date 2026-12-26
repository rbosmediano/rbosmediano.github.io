"use strict";
/* Pio Island · Coches de montana y Saltos a la galaxia
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ----- 🏎️ Coches de montaña (Pista de carreras, en solitario) -----
   Sube y baja montañas con el gas y el freno: la gasolina se
   gasta, las monedas suman y los bidones te dan más viaje.
   Premio una sola vez por partida, como en los demás juegos. */
var carGame = { state: "idle", x: 0, y: 0, vx: 0, vy: 0, angle: 0,
  fuel: 100, coins: 0, keys: { gas: false, brake: false, jump: false },
  raf: null, lastFrame: 0, rewarded: false, stopFor: 0, camY: 0,
  takenCoins: {}, takenFuel: {}, wheel: 0, air: false, crashCd: 0,
  outOfFuel: false };
function carRecordText() {
  return carPlayed
    ? "Récord: " + carBest + " m · Viajes: " + carPlayed
    : "Aún sin conducir: ¡la Pista de carreras te espera! 🏎️";
}
function carTerrain(x) {
  /* Montañas suaves y uniformes: dos ondas largas, sin dientes */
  var amp = clamp(x / 180, 0.3, 1);
  return (Math.sin(x * 0.035) * 3.4 + Math.sin(x * 0.011 + 1.7) * 5.8) * amp;
}
/* Obstáculos del recorrido: roca, cono y caja, siempre en el
   mismo sitio. Se pasan saltando; si chocas, frenas de golpe. */
function carObstacle(i) {
  return { x: 120 + i * 85 + ((i * 53) % 29), type: i % 3 };
}
function carJump() {
  var g = carGame;
  if (g.state !== "running" || g.air || g.outOfFuel || g.fuel <= 0) return;
  if (g.y > carTerrain(g.x) + 0.75) return;
  g.air = true;
  g.vy = 10.8 + Math.min(2, Math.abs(g.vx) * 0.12);
  sfx("pop");
}
function carSlope(x) {
  return (carTerrain(x + 0.6) - carTerrain(x - 0.6)) / 1.2;
}
function fitCanvas(canvas, scene) {
  var w = scene.clientWidth, h = scene.clientHeight;
  if (!w || !h) return null;
  var dpr = pxDPR(w, h);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  var ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx: ctx, w: w, h: h };
}
function carHud() {
  $("#carDistance").textContent = Math.max(0, Math.floor(carGame.x)) + " m";
  $("#carFuelFill").style.width = clamp(carGame.fuel, 0, 100) + "%";
  $("#carCoins").textContent = "🪙 " + carGame.coins;
}
function setupCar() {
  cleanupCar();
  carGame.state = "idle";
  carGame.x = 0; carGame.y = carTerrain(0) + 0.55;
  carGame.vx = 0; carGame.vy = 0; carGame.angle = 0;
  carGame.fuel = 100; carGame.coins = 0; carGame.rewarded = false;
  carGame.takenCoins = {}; carGame.takenFuel = {}; carGame.air = false; carGame.crashCd = 0;
  carGame.outOfFuel = false; carGame.stopFor = 0;
  carGame.camY = carGame.y;
  myChickSprite();
  carHud();
  $("#carStatus").textContent =
    "🏎️ Gas →, freno ←, salto ↑ o botón Salto. Agarra 🪙 monedas y ⛽ bidones para no quedarte sin gasolina.";
  var btn = $("#carBtn");
  btn.disabled = false;
  btn.textContent = "¡A conducir! 🏎️";
  renderMgRecords();
  requestAnimationFrame(function () { drawCar(performance.now()); });
}
function cleanupCar() {
  if (carGame.raf) cancelAnimationFrame(carGame.raf);
  carGame.raf = null;
  carGame.keys.gas = false; carGame.keys.brake = false; carGame.keys.jump = false;
  $("#carGasBtn").classList.remove("pressed");
  $("#carBrakeBtn").classList.remove("pressed");
  $("#carJumpBtn").classList.remove("pressed");
}
function startCar() {
  cleanupCar();
  carGame.state = "running";
  carGame.x = 0; carGame.y = carTerrain(0) + 0.55;
  carGame.vx = 0; carGame.vy = 0; carGame.angle = 0;
  carGame.fuel = 100; carGame.coins = 0; carGame.rewarded = false;
  carGame.stopFor = 0; carGame.takenCoins = {}; carGame.takenFuel = {}; carGame.air = false; carGame.crashCd = 0;
  carGame.outOfFuel = false;
  myChickSprite();
  carGame.camY = carGame.y;
  carGame.lastFrame = performance.now();
  carHud();
  $("#carStatus").textContent = "🏎️ ¡Gas a fondo! Cuida la gasolina ⛽";
  var btn = $("#carBtn");
  btn.disabled = true;
  btn.textContent = "Conduciendo… 🏎️💨";
  sfx("go");
  carGame.raf = requestAnimationFrame(carFrame);
}
function carCoinGroup(i) {
  var gx = 55 + i * 52 + ((i * 37) % 23);
  return gx;
}
function carFrame(now) {
  if (carGame.state !== "running") return;
  var dt = clamp((now - carGame.lastFrame) / 1000, 0, 0.04);
  carGame.lastFrame = now;
  var g = carGame;
  var slope = carSlope(g.x);
  var ground = carTerrain(g.x) + 0.55;
  var grounded = !g.air && g.y <= ground + 0.03;
  if (g.crashCd > 0) g.crashCd -= dt;
  if (g.fuel > 0 && !g.outOfFuel) {
    g.fuel -= dt * (2.7 + (g.keys.gas ? 2.1 : 0));
    if (g.fuel <= 0) {
      /* Sin gasolina se acaba: el coche frena, se queda quieto
         ahí mismo y la partida termina con su premio una vez.
         Nada de seguir rodando cuesta abajo ni marcha atrás. */
      g.fuel = 0;
      g.outOfFuel = true;
      g.keys.gas = false; g.keys.brake = false; g.keys.jump = false;
      $("#carStatus").textContent = "⛽ ¡Sin gasolina! El coche se para…";
      sfx("beep");
    }
  }
  if (grounded) {
    if (g.outOfFuel) {
      g.vx *= Math.pow(0.015, dt);
      if (Math.abs(g.vx) < 0.08) g.vx = 0;
    } else {
      var accel = -11.5 * Math.sin(Math.atan(slope));
      if (g.keys.gas) accel += 8.5;
      if (g.keys.brake) accel += g.vx > 0.6 ? -15 : -6.5;
      accel -= g.vx * 0.29;
      g.vx = clamp(g.vx + accel * dt, -6, 13);
    }
    g.vy = g.vx * slope;
    g.angle += (Math.atan(slope) - g.angle) * Math.min(1, dt * 10);
  } else {
    g.vy -= 23 * dt;
    if (g.outOfFuel) {
      g.vx *= Math.pow(0.2, dt);
      g.angle += (Math.atan(slope) - g.angle) * Math.min(1, dt * 6);
    } else {
      if (g.keys.gas) g.angle -= 1.5 * dt;
      if (g.keys.brake) g.angle += 1.5 * dt;
    }
    g.angle = clamp(g.angle, -1.25, 1.25);
    g.vx = clamp(g.vx, -6, 13);
  }
  g.x += g.vx * dt;
  if (g.x < 0) { g.x = 0; g.vx = Math.max(0, g.vx); }
  g.y += g.vy * dt;
  ground = carTerrain(g.x) + 0.55;
  if (g.y <= ground) {
    g.y = ground;
    g.vy = g.vx * carSlope(g.x);
    g.air = false;
  }
  /* Choque con un obstáculo si vas bajo: frenazo y rebote */
  var oi = Math.max(0, Math.floor((g.x - 120) / 85));
  for (var o = oi; o <= oi + 1; o++) {
    var ob = carObstacle(o);
    if (!g.outOfFuel && g.crashCd <= 0 && Math.abs(ob.x - g.x) < 1.15 &&
        g.y < carTerrain(ob.x) + 1.5) {
      g.crashCd = 1.2;
      g.vx *= 0.32;
      g.vy = Math.max(g.vy, 4.6);
      g.air = true;
      sfx("splat");
      $("#carStatus").textContent = "💥 ¡Ay! Salta con ↑ o el botón Salto para pasar los obstáculos.";
    }
  }
  g.wheel += g.vx * dt * 2.2;
  /* Monedas en arco y bidones de gasolina */
  var gi = Math.max(0, Math.floor((g.x - 55) / 52));
  for (var i = gi; i <= gi + 1; i++) {
    var gx = carCoinGroup(i);
    for (var c = 0; c < 5; c++) {
      var key = i + ":" + c;
      if (g.takenCoins[key]) continue;
      var cx = gx + c * 1.7;
      var cy = carTerrain(cx) + 1.9 + Math.sin(c / 4 * Math.PI) * 1.7;
      if (Math.abs(cx - g.x) < 1.25 && Math.abs(cy - g.y) < 1.45) {
        g.takenCoins[key] = true;
        g.coins += 1;
        sfx("coin");
        carHud();
      }
    }
  }
  var fi = Math.max(0, Math.floor((g.x - 190) / 230));
  for (var f = fi; f <= fi + 1; f++) {
    if (g.takenFuel[f]) continue;
    var fx = 190 + f * 230;
    if (!g.outOfFuel && Math.abs(fx - g.x) < 1.6 && Math.abs(carTerrain(fx) + 1 - g.y) < 1.9) {
      g.takenFuel[f] = true;
      g.fuel = Math.min(100, g.fuel + 32);
      sfx("sparkle");
      $("#carStatus").textContent = "⛽ ¡Bidón recogido! Gasolina para seguir 🏎️";
      carHud();
    }
  }
  carHud();
  drawCar(now);
  if (g.outOfFuel) {
    g.stopFor += dt;
    var nowGrounded = !g.air && g.y <= carTerrain(g.x) + 0.58;
    if ((nowGrounded && g.vx === 0) || g.stopFor > 2.2) {
      g.vx = 0; g.vy = 0;
      finishCar();
      return;
    }
  } else g.stopFor = 0;
  g.raf = requestAnimationFrame(carFrame);
}
function finishCar() {
  if (carGame.state !== "running") return;
  carGame.state = "finished";
  cleanupCar();
  var dist = Math.max(0, Math.floor(carGame.x));
  var prize = dist >= 250
    ? Math.min(35, 20 + Math.floor((dist - 250) / 90) + Math.min(5, Math.floor(carGame.coins / 8)))
    : Math.min(14, 8 + Math.floor(dist / 45));
  if (!carGame.rewarded) {
    carGame.rewarded = true;
    carPlayed += 1;
    store.set("carPlayed", carPlayed);
    if (dist > carBest) {
      carBest = dist;
      store.set("carBest", carBest);
    }
    awardMaiz(prize, false, $("#carScene"));
    stampEvent("car", { distance: dist });
  }
  $("#carStatus").textContent =
    "🏁 Te quedaste sin gasolina a los " + dist + " m con " +
    carGame.coins + " 🪙. +" + maizAmount(prize) +
    (dist >= carBest && dist > 0 ? " ¡Nuevo récord! 🏆" : "");
  showBubble(me, "🏎️ ¡" + dist + " metros en coche!", 3000);
  if (dist >= 250) sfx("fanfare");
  var btn = $("#carBtn");
  btn.disabled = false;
  btn.textContent = "Conducir otra vez 🏎️";
  renderMgRecords();
  drawCar(performance.now());
}
function carMainButton() {
  if (carGame.state === "idle" || carGame.state === "finished") startCar();
}
function drawCar(now) {
  var fit = fitCanvas($("#carCanvas"), $("#carScene"));
  if (!fit) return;
  var ctx = fit.ctx, w = fit.w, h = fit.h, g = carGame;
  var scale = clamp(w / 52, 9, 20);
  var camX = g.x - (w * 0.34) / scale;
  g.camY += (g.y - g.camY) * 0.08;
  var baseY = h * 0.66;
  function sx(wx) { return (wx - camX) * scale; }
  function sy(wy) { return baseY - (wy - g.camY) * scale * 1.15; }
  var sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#4db2ef");
  sky.addColorStop(0.65, "#a8e2fa");
  sky.addColorStop(1, "#e8f7ff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  /* Brillo del sol y nubes que pasan despacio (paralaje) */
  var sunGlow = ctx.createRadialGradient(w * 0.88, h * 0.16, 6,
    w * 0.88, h * 0.16, 110);
  sunGlow.addColorStop(0, "rgba(255,240,180,.75)");
  sunGlow.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h * 0.55);
  ctx.fillStyle = "rgba(255,255,255,.92)";
  for (var cl = 0; cl < 4; cl++) {
    var clx = ((cl * 271 - camX * scale * 0.14) % (w + 220) + w + 220) % (w + 220) - 110;
    var cly = h * (0.1 + (cl % 3) * 0.09);
    [[0, 0, 26], [-24, 6, 18], [24, 6, 20]].forEach(function (b) {
      ctx.beginPath();
      ctx.arc(clx + b[0], cly + b[1], b[2], 0, 7);
      ctx.fill();
    });
  }
  /* Sol y montañas lejanas con paralaje */
  ctx.fillStyle = "#ffd93b";
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(w * 0.88, h * 0.16, 24, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(147,189,224,.75)";
  ctx.beginPath(); ctx.moveTo(0, h * 0.62);
  for (var mx = 0; mx <= w; mx += 14) {
    var mwx = camX * 0.35 + mx / scale;
    ctx.lineTo(mx, h * 0.62 - (Math.sin(mwx * 0.05) * 26 + Math.sin(mwx * 0.017 + 2) * 40 + 58));
  }
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  /* Terreno nevado con pista */
  ctx.beginPath();
  var first = true;
  for (var px = -10; px <= w + 10; px += 8) {
    var wx = camX + px / scale;
    var py = sy(carTerrain(wx));
    if (first) { ctx.moveTo(px, py); first = false; }
    else ctx.lineTo(px, py);
  }
  ctx.lineTo(w + 10, h + 10); ctx.lineTo(-10, h + 10); ctx.closePath();
  var snow = ctx.createLinearGradient(0, h * 0.4, 0, h);
  snow.addColorStop(0, "#ffffff");
  snow.addColorStop(1, "#a9d2f0");
  ctx.fillStyle = snow; ctx.fill();
  ctx.strokeStyle = "#7fb6dd"; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath();
  first = true;
  for (var px2 = -10; px2 <= w + 10; px2 += 8) {
    var wx2 = camX + px2 / scale;
    var py2 = sy(carTerrain(wx2)) + 5;
    if (first) { ctx.moveTo(px2, py2); first = false; }
    else ctx.lineTo(px2, py2);
  }
  ctx.strokeStyle = "rgba(58,71,86,.4)"; ctx.lineWidth = 9; ctx.stroke();
  /* Pinos y carteles de distancia */
  ctx.textAlign = "center";
  var treeStart = Math.floor(camX / 17);
  for (var t = treeStart; t < treeStart + Math.ceil(w / scale / 17) + 2; t++) {
    if (t < 1 || (t * 29) % 3 === 0) continue;
    var tx = t * 17 + ((t * 13) % 7);
    var txx = sx(tx), tyy = sy(carTerrain(tx));
    ctx.fillStyle = "#1f6e4a";
    ctx.beginPath();
    ctx.moveTo(txx, tyy - 44); ctx.lineTo(txx - 13, tyy - 12);
    ctx.lineTo(txx + 13, tyy - 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(txx, tyy - 44); ctx.lineTo(txx - 6, tyy - 30);
    ctx.lineTo(txx + 6, tyy - 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(txx - 3, tyy - 12, 6, 12);
  }
  var signStart = Math.max(1, Math.floor(camX / 100));
  for (var sg = signStart; sg <= signStart + 2; sg++) {
    var sxx = sx(sg * 100), syy = sy(carTerrain(sg * 100));
    if (sxx < -50 || sxx > w + 50) continue;
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(sxx - 3, syy - 38, 6, 38);
    ctx.fillStyle = "#fff7e0";
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(sxx - 27, syy - 62, 54, 26, 7);
    else ctx.rect(sxx - 27, syy - 62, 54, 26);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = "800 13px Fredoka, sans-serif";
    ctx.fillText((sg * 100) + " m", sxx, syy - 44);
  }
  /* Obstáculos: rocas, conos y cajas sobre la pista */
  var oi2 = Math.max(0, Math.floor((camX - 120) / 85));
  for (var o2 = oi2; o2 <= oi2 + 3; o2++) {
    var ob2 = carObstacle(o2), ox = sx(ob2.x);
    if (ox < -50 || ox > w + 50) continue;
    var oy = sy(carTerrain(ob2.x));
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    if (ob2.type === 0) {
      ctx.fillStyle = "#8d9aa8";
      ctx.beginPath();
      ctx.moveTo(ox - 19, oy); ctx.lineTo(ox - 12, oy - 22);
      ctx.lineTo(ox + 2, oy - 31); ctx.lineTo(ox + 16, oy - 18);
      ctx.lineTo(ox + 19, oy); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(ox - 8, oy - 25); ctx.lineTo(ox + 2, oy - 31);
      ctx.lineTo(ox + 11, oy - 22); ctx.lineTo(ox, oy - 20);
      ctx.closePath(); ctx.fill();
    } else if (ob2.type === 1) {
      ctx.fillStyle = "#f28c28";
      ctx.beginPath();
      ctx.moveTo(ox, oy - 36); ctx.lineTo(ox + 15, oy - 4);
      ctx.lineTo(ox - 15, oy - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ox - 9, oy - 20, 18, 7);
      ctx.fillStyle = "#e07b1f";
      ctx.fillRect(ox - 18, oy - 5, 36, 6);
      ctx.strokeRect(ox - 18, oy - 5, 36, 6);
    } else {
      ctx.fillStyle = "#c98d54";
      ctx.fillRect(ox - 17, oy - 32, 34, 32);
      ctx.strokeRect(ox - 17, oy - 32, 34, 32);
      ctx.beginPath();
      ctx.moveTo(ox - 17, oy - 32); ctx.lineTo(ox + 17, oy);
      ctx.moveTo(ox + 17, oy - 32); ctx.lineTo(ox - 17, oy);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ox - 17, oy - 36, 34, 6);
    }
  }
  /* Monedas y bidones */
  var gi = Math.max(0, Math.floor((camX - 55) / 52));
  for (var i = gi; i <= gi + 3; i++) {
    var gx = carCoinGroup(i);
    for (var c = 0; c < 5; c++) {
      if (g.takenCoins[i + ":" + c]) continue;
      var cx = gx + c * 1.7;
      var cxx = sx(cx);
      if (cxx < -20 || cxx > w + 20) continue;
      var cyy = sy(carTerrain(cx) + 1.9 + Math.sin(c / 4 * Math.PI) * 1.7) +
        Math.sin(now / 280 + c) * 2;
      ctx.fillStyle = "#ffd93b";
      ctx.strokeStyle = "#a86e04"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cxx, cyy, 10, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#a86e04";
      ctx.font = "900 11px Fredoka, sans-serif";
      ctx.fillText("₥", cxx, cyy + 4);
    }
  }
  var fi = Math.max(0, Math.floor((camX - 190) / 230));
  for (var f = fi; f <= fi + 2; f++) {
    if (g.takenFuel[f]) continue;
    var fx = 190 + f * 230, fxx = sx(fx);
    if (fxx < -40 || fxx > w + 40) continue;
    var fyy = sy(carTerrain(fx) + 1) + Math.sin(now / 320) * 2;
    ctx.font = "30px sans-serif";
    ctx.fillText("⛽", fxx, fyy + 10);
  }
  /* El cochecito con tu pollito dentro */
  var carX = sx(g.x), carY = sy(g.y);
  ctx.save();
  ctx.translate(carX, carY);
  ctx.rotate(-g.angle);
  var carK = clamp(scale / 15, 0.74, 1.12);
  ctx.scale(carK, carK);
  /* Tu pollito de verdad al volante: color, ropa y accesorios.
     Se dibuja tras el cristal y la carrocería le tapa la parte
     baja, como sentado en el coche. */
  ctx.fillStyle = "#bdeffd";
  ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-23, -46, 44, 24, 9);
  else ctx.rect(-23, -46, 44, 24);
  ctx.fill(); ctx.stroke();
  var driver = myChickSprite();
  if (chickSpriteReady(driver)) {
    ctx.drawImage(driver, -27, -64, 50, 57);
  } else {
    var col = colorOf(me.color);
    ctx.fillStyle = col.body;
    ctx.beginPath(); ctx.arc(-2, -31, 14, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f28c28";
    ctx.beginPath();
    ctx.moveTo(9, -32); ctx.lineTo(21, -28); ctx.lineTo(9, -24);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(4, -35, 2.6, 0, 7); ctx.fill();
  }
  /* carrocería sobre la parte baja de tu pollito */
  ctx.fillStyle = "#e63946";
  ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-34, -24, 68, 24, 11);
  else ctx.rect(-34, -24, 68, 24);
  ctx.fill(); ctx.stroke();
  /* volante y faro */
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(17, -25, 7, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(17, -25); ctx.lineTo(12, -17); ctx.stroke();
  ctx.fillStyle = "#ffd93b";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(31, -14, 5, 0, 7); ctx.fill(); ctx.stroke();
  /* ruedas */
  [-21, 21].forEach(function (wx3) {
    ctx.save();
    ctx.translate(wx3, 0);
    ctx.rotate(g.wheel);
    ctx.fillStyle = "#26313d";
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#dfe9f2"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, 0); ctx.lineTo(9, 0);
    ctx.moveTo(0, -9); ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
  /* Viñeta suave: el centro manda, los bordes se recogen */
  var vig = ctx.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.42,
    w / 2, h * 0.46, Math.max(w, h) * 0.78);
  vig.addColorStop(0, "rgba(23,63,95,0)");
  vig.addColorStop(1, "rgba(23,63,95,.20)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  if (g.state === "idle") {
    ctx.fillStyle = "rgba(23,63,95,.85)";
    ctx.font = "800 17px Fredoka, sans-serif";
    ctx.fillText("🏁 ¡A por las montañas!", w / 2, 62);
  }
}


/* ----- 🚀 Saltos a la galaxia (Faro, en solitario) -----
   Tu pollito rebota solo de plataforma en plataforma: tú lo
   mueves de lado a lado. Si te caes, pierdes; si llegas a la
   galaxia (240 m), premio gordo. Una sola vez por partida. */
var SKY_GOAL = 240;
var skyGame = { state: "idle", x: 5, y: 0.6, vx: 0, vy: 0, camY: 0,
  maxY: 0, platforms: [], keys: { left: false, right: false },
  targetX: null, pointerId: null, raf: null, lastFrame: 0,
  rewarded: false, milestone: 0, facing: 1 };
function skyRecordText() {
  return skyPlayed
    ? "Récord: " + skyBest + " m · Saltos: " + skyPlayed
    : "Aún sin saltar: ¡la galaxia te espera sobre el Faro! 🚀";
}
function buildSkyPlatforms() {
  /* Dificultad progresiva y justa: al subir, las plataformas se
     separan un poco, se estrechan, se mueven más y algunas se
     rompen tras rebotar. Cada pocas hay una segura y ancha, y
     los muelles siguen ayudando: difícil, no imposible. El
     salto (vy 13,9, gravedad 27) sube unos 3,6 m, así que la
     separación máxima de 3,15 m siempre se puede salvar. */
  var plats = [{ x: 5, y: 0, w: 4.6, type: "ground", phase: 0,
    amp: 0, speed: 0, broken: false, brokenAt: 0 }];
  var x = 5, y = 0, prevType = "ground";
  for (var i = 1; y < SKY_GOAL + 8; i++) {
    var prog = clamp(y / SKY_GOAL, 0, 1);
    var gap = 2.5 + prog * 0.65 + rand(-0.08, 0.08);
    y += gap;
    var maxShift = 2.5 + prog * 1.45;
    x = clamp(x + rand(-maxShift, maxShift), 1.05, 8.95);
    var safe = i % 6 === 0;
    var type = "normal";
    if (i % 15 === 0) type = "spring";
    else if (!safe && prevType !== "break" && prevType !== "moving") {
      var roll = Math.random();
      var breakChance = y < 70 ? 0 : 0.06 + prog * 0.17;
      var moveChance = y < 45 ? 0.08 : 0.16 + prog * 0.24;
      if (roll < breakChance) type = "break";
      else if (roll < breakChance + moveChance) type = "moving";
    }
    var w = safe ? 2.55 - prog * 0.45
      : 2.5 - prog * 1.12 + rand(-0.08, 0.08);
    plats.push({ x: x, y: y, w: Math.max(1.32, w), type: type,
      phase: rand(0, 6.28),
      amp: type === "moving" ? 0.8 + prog * 0.75 : 0,
      speed: type === "moving" ? 0.85 + prog * 0.85 : 0,
      broken: false, brokenAt: 0 });
    prevType = type;
  }
  return plats;
}
function skyPlatformX(pl, now) {
  return pl.type === "moving"
    ? pl.x + Math.sin(now / 1000 * (pl.speed || 1) + pl.phase) *
        (pl.amp || 1.1)
    : pl.x;
}
function skyHud() {
  $("#skyHeight").textContent = Math.max(0, Math.floor(skyGame.maxY)) + " m";
  $("#skyGoal").textContent = "🌌 " +
    Math.min(100, Math.floor(skyGame.maxY / SKY_GOAL * 100)) + "%";
}
function setupSky() {
  cleanupSky();
  skyGame.state = "idle";
  skyGame.x = 5; skyGame.y = 0.6; skyGame.vx = 0; skyGame.vy = 0;
  skyGame.camY = 0; skyGame.maxY = 0; skyGame.rewarded = false;
  skyGame.platforms = buildSkyPlatforms();
  myChickSprite();
  skyHud();
  $("#skyStatus").textContent =
    "🚀 Rebota solo: muévelo arrastrando, con los botones o ← →. ¡Si te caes, pierdes!";
  var btn = $("#skyBtn");
  btn.disabled = false;
  btn.textContent = "¡A saltar! 🚀";
  renderMgRecords();
  requestAnimationFrame(function () { drawSky(performance.now()); });
}
function cleanupSky() {
  if (skyGame.raf) cancelAnimationFrame(skyGame.raf);
  skyGame.raf = null;
  skyGame.keys.left = false; skyGame.keys.right = false;
  skyGame.targetX = null; skyGame.pointerId = null;
  $("#skyLeftBtn").classList.remove("pressed");
  $("#skyRightBtn").classList.remove("pressed");
}
function startSky() {
  cleanupSky();
  skyGame.state = "running";
  skyGame.x = 5; skyGame.y = 0.6; skyGame.vx = 0; skyGame.vy = 13.9;
  myChickSprite();
  skyGame.camY = 0; skyGame.maxY = 0.6; skyGame.rewarded = false;
  skyGame.milestone = 0;
  skyGame.platforms = buildSkyPlatforms();
  skyGame.lastFrame = performance.now();
  skyHud();
  $("#skyStatus").textContent = "🚀 ¡Allá vas! Plataforma a plataforma…";
  var btn = $("#skyBtn");
  btn.disabled = true;
  btn.textContent = "Saltando… 🚀";
  sfx("go");
  skyGame.raf = requestAnimationFrame(skyFrame);
}
function skyFrame(now) {
  if (skyGame.state !== "running") return;
  var dt = clamp((now - skyGame.lastFrame) / 1000, 0, 0.04);
  skyGame.lastFrame = now;
  var g = skyGame;
  var dir = (g.keys.right ? 1 : 0) - (g.keys.left ? 1 : 0);
  if (dir) {
    g.vx = clamp(g.vx + dir * 42 * dt, -7, 7);
    g.targetX = null;
  } else if (g.targetX !== null) {
    var dx = g.targetX - g.x;
    if (dx > 5) dx -= 10;
    if (dx < -5) dx += 10;
    g.vx = clamp(dx * 7, -7, 7);
  } else {
    g.vx *= Math.pow(0.12, dt);
  }
  if (Math.abs(g.vx) > 0.4) g.facing = g.vx > 0 ? 1 : -1;
  var prevY = g.y;
  g.vy -= 27 * dt;
  g.x += g.vx * dt;
  g.y += g.vy * dt;
  if (g.x < -0.4) g.x += 10.8;
  if (g.x > 10.4) g.x -= 10.8;
  /* Rebote al caer sobre una plataforma */
  if (g.vy < 0) {
    for (var i = 0; i < g.platforms.length; i++) {
      var pl = g.platforms[i];
      if (pl.y > prevY + 0.05 || pl.y < g.y - 0.45) continue;
      if (pl.broken) continue;
      var plx = skyPlatformX(pl, now);
      var ddx = Math.abs(g.x - plx);
      if (ddx > 5) ddx = 10.8 - ddx;
      if (ddx < pl.w / 2 + 0.34 && prevY >= pl.y - 0.05 && g.y <= pl.y + 0.35) {
        g.y = pl.y + 0.35;
        if (pl.type === "spring") {
          g.vy = 20.5;
          sfx("sparkle");
          $("#skyStatus").textContent = "🌀 ¡Muellazo! ¡A volar!";
        } else {
          g.vy = 13.9;
          if (pl.type === "break") {
            pl.broken = true;
            pl.brokenAt = now;
            sfx("splat");
            $("#skyStatus").textContent = "💥 ¡Esa plataforma se ha roto! Sigue subiendo…";
          }
        }
        break;
      }
    }
  }
  if (g.y > g.maxY) {
    g.maxY = g.y;
    var mile = Math.floor(g.maxY / 50);
    if (mile > g.milestone && g.maxY < SKY_GOAL) {
      g.milestone = mile;
      sfx("beep");
      $("#skyStatus").textContent = "✨ ¡" + (mile * 50) + " metros! " +
        (mile >= 3 ? "Plataformas estrechas y que se rompen: ¡cuidado!"
          : mile >= 2 ? "Ahora se mueven más…"
          : "Sigue subiendo…");
    }
    skyHud();
  }
  var targetCam = Math.max(0, g.y - 5.9);
  if (targetCam > g.camY) g.camY += (targetCam - g.camY) * Math.min(1, dt * 7);
  drawSky(now);
  if (g.maxY >= SKY_GOAL) { finishSky(true); return; }
  if (g.y < g.camY - 1.2) { finishSky(false); return; }
  g.raf = requestAnimationFrame(skyFrame);
}
function finishSky(reached) {
  if (skyGame.state !== "running") return;
  skyGame.state = "finished";
  cleanupSky();
  var height = Math.max(0, Math.floor(skyGame.maxY));
  var prize = reached ? 35
    : height >= 120 ? 25
    : height >= 60 ? 20
    : height >= 25 ? 12 : 8;
  if (!skyGame.rewarded) {
    skyGame.rewarded = true;
    skyPlayed += 1;
    store.set("skyPlayed", skyPlayed);
    if (height > skyBest) {
      skyBest = height;
      store.set("skyBest", skyBest);
    }
    awardMaiz(prize, false, $("#skyScene"));
    stampEvent("sky", { reached: reached, height: height });
  }
  $("#skyStatus").textContent = reached
    ? "🌌 ¡HAS LLEGADO A LA GALAXIA! " + height + " m de saltos. +" + maizAmount(prize)
    : "💫 Te caíste a los " + height + " m. +" + maizAmount(prize) +
      (height >= skyBest && height > 0 ? " ¡Nuevo récord! 🏆" : " ¡Otra vez, que la galaxia espera!");
  showBubble(me, reached ? "🌌 ¡He llegado a la galaxia!" : "🚀 ¡" + height + " metros de saltos!", 3200);
  if (reached) { sfx("fanfare"); spawnParticles(me, "✨", 8); }
  var btn = $("#skyBtn");
  btn.disabled = false;
  btn.textContent = "Saltar otra vez 🚀";
  renderMgRecords();
  drawSky(performance.now());
}
function skyMainButton() {
  if (skyGame.state === "idle" || skyGame.state === "finished") startSky();
}
function mixRgb(a, b, t) {
  return "rgb(" + a.map(function (v, i) {
    return Math.round(v + (b[i] - v) * t);
  }).join(",") + ")";
}
function drawSky(now) {
  var fit = fitCanvas($("#skyCanvas"), $("#skyScene"));
  if (!fit) return;
  var ctx = fit.ctx, w = fit.w, h = fit.h, g = skyGame;
  var prog = clamp(g.camY / SKY_GOAL, 0, 1);
  var grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, mixRgb([77, 178, 239], [18, 10, 64], prog));
  grad.addColorStop(1, mixRgb([205, 239, 253], [64, 32, 120], prog));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  var scaleY = h / 16.5;
  function sx(wx) { return wx / 10 * w; }
  function sy(wy) { return h - (wy - g.camY) * scaleY; }
  /* Estrellas que aparecen al subir */
  if (prog > 0.12) {
    ctx.fillStyle = "rgba(255,255,255," + clamp((prog - 0.12) * 1.5, 0, 0.95) + ")";
    for (var st = 0; st < 70; st++) {
      var stx = ((st * 173) % 997) / 997 * w;
      var sty = (((st * 311) % 991) / 991 * h + g.camY * 2.2) % h;
      var r = 1 + (st % 3) * 0.7;
      ctx.beginPath(); ctx.arc(stx, sty, r, 0, 7); ctx.fill();
    }
  }
  /* Aurora al entrar en la noche y destellos que titilan */
  if (prog > 0.35) {
    ctx.save();
    ctx.globalAlpha = clamp((prog - 0.35) * 1.1, 0, 0.5);
    for (var au = 0; au < 3; au++) {
      ctx.strokeStyle = au === 1 ? "rgba(93,178,240,.8)" : "rgba(64,255,170,.8)";
      ctx.lineWidth = 15 - au * 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (var ax = -10; ax <= w + 10; ax += 16) {
        var ay = h * (0.13 + au * 0.07) +
          Math.sin(ax / 90 + now / 2600 + au * 1.7) * 13;
        if (ax === -10) ctx.moveTo(ax, ay);
        else ctx.lineTo(ax, ay);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  /* Nubes de camino */
  ctx.fillStyle = "rgba(255,255,255," + (0.92 - prog * 0.55) + ")";
  var cloudStart = Math.floor(g.camY / 18);
  for (var ci = cloudStart; ci <= cloudStart + 2; ci++) {
    var cy = ci * 18 + 9;
    var cxx = ((ci * 37) % 10) / 10 * w + Math.sin(now / 2400 + ci) * 8;
    var cyy = sy(cy);
    if (cyy < -40 || cyy > h + 40) continue;
    [[0, 0, 30], [-26, 6, 21], [26, 6, 23]].forEach(function (b) {
      ctx.beginPath();
      ctx.arc(cxx + b[0], cyy + b[1], b[2], 0, 7);
      ctx.fill();
    });
  }
  /* El Faro al principio del viaje */
  if (g.camY < 22) {
    var fx = w * 0.14, fy = sy(0);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fx - 24, fy); ctx.lineTo(fx - 15, fy - 118);
    ctx.lineTo(fx + 15, fy - 118); ctx.lineTo(fx + 24, fy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e63946";
    [[-96, 30], [-58, 36], [-20, 42]].forEach(function (band) {
      ctx.fillRect(fx - band[1] / 2, fy + band[0], band[1], 17);
    });
    ctx.fillStyle = "#ffd93b";
    ctx.beginPath(); ctx.arc(fx, fy - 130, 13, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#173f5f";
    ctx.beginPath();
    ctx.moveTo(fx - 17, fy - 142); ctx.lineTo(fx, fy - 162);
    ctx.lineTo(fx + 17, fy - 142); ctx.closePath(); ctx.fill();
  }
  /* La galaxia, arriba del todo */
  var gy = sy(SKY_GOAL + 4);
  if (gy > -180 && gy < h + 80) {
    ctx.save();
    ctx.translate(w / 2, gy);
    for (var arm = 0; arm < 3; arm++) {
      ctx.save();
      ctx.rotate(arm * 2.1 + now / 6000);
      for (var d = 0; d < 26; d++) {
        var ang = d * 0.32, rad = 6 + d * 3.4;
        ctx.fillStyle = d % 3 ? "rgba(190,160,255,.85)" : "rgba(255,220,150,.95)";
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.42,
          3.6 - d * 0.09, 0, 7);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 15px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🌌 LA GALAXIA", w / 2, gy + 62);
  }
  /* Plataformas: normales, muelle, móviles con flechitas y
     frágiles agrietadas que se rompen tras rebotar */
  g.platforms.forEach(function (pl) {
    var py = sy(pl.y);
    if (py < -40 || py > h + 50) return;
    var plx = skyPlatformX(pl, now);
    var pw = pl.w / 10 * w;
    var px = sx(plx) - pw / 2;
    var pth = clamp(h / 38, 11, 18);
    if (pl.broken) {
      var fall = Math.min(46, (now - pl.brokenAt) / 12);
      if (fall < 46) {
        ctx.fillStyle = "#d9b48c";
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.rect(px, py + fall, pw / 2 - 3, pth - 3);
        ctx.rect(px + pw / 2 + 3, py + fall + 5, pw / 2 - 3, pth - 3);
        ctx.fill(); ctx.stroke();
      }
      return;
    }
    ctx.fillStyle = pl.type === "spring" ? "#ff8fab"
      : pl.type === "moving" ? "#ffd9a8"
      : pl.type === "break" ? "#e8c39a" : "#ffffff";
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, py, pw, pth, pth / 2);
    else ctx.rect(px, py, pw, pth);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = pl.type === "break"
      ? "rgba(138,90,43,.75)" : "rgba(127,182,221,.8)";
    ctx.fillRect(px + 4, py + pth - 4, Math.max(0, pw - 8), 3);
    if (pl.type === "spring") {
      ctx.font = "17px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🌀", sx(plx), py - 3);
    } else if (pl.type === "moving") {
      ctx.fillStyle = "#8a5a2b";
      ctx.font = "900 12px Fredoka, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("← →", sx(plx), py + pth - 3);
    } else if (pl.type === "break") {
      ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx(plx) - pw * 0.28, py + 2);
      ctx.lineTo(sx(plx) - pw * 0.08, py + pth - 3);
      ctx.lineTo(sx(plx) + pw * 0.12, py + 3);
      ctx.lineTo(sx(plx) + pw * 0.3, py + pth - 3);
      ctx.stroke();
    }
  });
  /* Tu pollito de verdad saltando: color, ropa y accesorios */
  var chickX = sx(g.x), chickY = sy(g.y);
  var stretch = clamp(1 + g.vy * 0.01, 0.86, 1.18);
  var chickK = clamp(Math.min(w, h) / 330, 0.85, 1.5);
  var sprite = myChickSprite();
  ctx.save();
  ctx.translate(chickX, chickY + 4 * chickK);
  ctx.rotate(clamp(g.vx * 0.035, -0.24, 0.24));
  ctx.scale(g.facing * chickK, stretch * chickK);
  if (chickSpriteReady(sprite)) {
    ctx.drawImage(sprite, -25, -57, 50, 57);
  } else {
    var col = colorOf(me.color);
    ctx.fillStyle = col.body;
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -24, 17, 19, 0, 0, 7);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = col.belly;
    ctx.beginPath(); ctx.ellipse(3, -17, 10, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f28c28";
    ctx.beginPath();
    ctx.moveTo(12, -29); ctx.lineTo(24, -25); ctx.lineTo(12, -21);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(7, -32, 2.8, 0, 7); ctx.fill();
  }
  ctx.restore();
  if (g.state === "idle") {
    ctx.fillStyle = "rgba(23,63,95,.85)";
    ctx.font = "800 16px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🚀 Del Faro a la galaxia", w / 2, 60);
  }
}


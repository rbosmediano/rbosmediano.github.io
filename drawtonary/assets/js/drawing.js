/* Drawtonary — lienzo cuadrado 1000×1000, para que el cuadro
   aproveche el alto en el móvil y el ancho en escritorio: pincel,
   relleno, goma, figuras ya hechas y repetición
   de acciones. Cada acción (trazo, relleno, figura, borrado) se
   puede enviar a la sala y reproducir en los demás dispositivos
   tal cual.

   El trazo humano se suaviza con curvas cuadráticas por los puntos
   medios entre muestras del dedo: la curva pasa por los puntos
   medios y usa cada muestra como punto de control, así no quedan
   esquinas poligonales ni saltos. Para que la tinta llegue hasta
   el dedo sin esperar a la siguiente muestra, cada paso dibuja
   también la colita recta hasta la muestra actual, con extremo
   redondo. Quien mira recibe las mismas muestras (con su grosor)
   y repite exactamente los mismos pasos, así que ve el mismo
   trazo en directo, al deshacer y en el pase final. El grosor
   respira un poco con la velocidad: despacio, algo más grueso;
   rápido, algo más fino, como un rotulador. */
(function (global) {
  "use strict";

  var W = 1000, H = 1000;
  var seq = 0;

  function hexToRgb(hex) {
    var n = parseInt(String(hex).replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function clamp(v, min, max) {
    v = Number(v);
    if (!isFinite(v)) return min;
    return Math.max(min, Math.min(max, v));
  }
  function round1(v) { return Math.round(v * 10) / 10; }

  function create(canvas, opts) {
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    canvas.width = W;
    canvas.height = H;
    var actions = [];
    var tool = "brush"; /* brush | fill | eraser | shape */
    var color = "#22223a";
    var size = 12;
    var shapeKind = "circle";
    var shapeFill = false; /* figura rellena o solo contorno */
    var drawing = null; /* trazo en curso */
    var shapeDrag = null; /* figura en curso, con su foto previa */
    var activePointer = null;

    function blank() {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
    }
    blank();

    function strokeStyle(c, w) {
      ctx.strokeStyle = c;
      ctx.fillStyle = c;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }
    function pointWidth(baseW, p) {
      return p && isFinite(p[2]) ? clamp(p[2], 1, 90) : baseW;
    }
    function dot(c, w, p) {
      strokeStyle(c, w);
      ctx.beginPath();
      ctx.arc(p[0], p[1], w / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Trazo recto de siempre: dibujos de los bots y trazos
       guardados de versiones anteriores. */
    function drawSegment(c, w, pts) {
      if (!pts.length) return;
      if (pts.length === 1) { dot(c, w, pts[0]); return; }
      strokeStyle(c, w);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }

    /* Un paso del trazo suavizado: curva del punto medio anterior
       al nuevo punto medio, con la muestra anterior de control, y
       colita hasta la muestra actual para no ir por detrás del
       dedo. Devuelve el nuevo punto medio. */
    function smoothStep(c, baseW, prevRaw, prevMid, p) {
      var mid = [(prevRaw[0] + p[0]) / 2, (prevRaw[1] + p[1]) / 2];
      var wCurve = (pointWidth(baseW, prevRaw) + pointWidth(baseW, p)) / 2;
      strokeStyle(c, wCurve);
      ctx.beginPath();
      ctx.moveTo(prevMid[0], prevMid[1]);
      ctx.quadraticCurveTo(prevRaw[0], prevRaw[1], mid[0], mid[1]);
      ctx.stroke();
      strokeStyle(c, pointWidth(baseW, p));
      ctx.beginPath();
      ctx.moveTo(mid[0], mid[1]);
      ctx.lineTo(p[0], p[1]);
      ctx.stroke();
      return mid;
    }

    function drawStroke(action) {
      var pts = action.pts || [];
      if (!pts.length) return;
      if (!action.sm) { drawSegment(action.c, action.w, pts); return; }
      dot(action.c, pointWidth(action.w, pts[0]), pts[0]);
      var prevRaw = pts[0], prevMid = pts[0];
      for (var i = 1; i < pts.length; i++) {
        prevMid = smoothStep(action.c, action.w, prevRaw, prevMid, pts[i]);
        prevRaw = pts[i];
      }
    }

    /* Figuras ya hechas: se colocan arrastrando para darles
       tamaño, o con un toque para dejarlas a tamaño medio donde
       se toca. Viajan como una acción más ({k:"g"}) con su caja,
       color, grosor y si van rellenas, así se ven igual en
       directo, en el pase final, en la revelación de Teléfono
       roto, en el álbum guardado y al deshacer. Línea y flecha
       guardan su dirección; las cerradas se normalizan a su caja. */
    var SHAPES = { circle: 1, rect: 1, tri: 1, line: 1, arrow: 1,
                   star: 1, heart: 1, diamond: 1 };
    function cleanShape(action) {
      if (!action || !SHAPES[action.shape]) return null;
      var clean = {
        k: "g", shape: action.shape,
        c: /^#[0-9a-fA-F]{6}$/.test(action.c || "")
          ? action.c : "#22223a",
        w: clamp(action.w || 12, 1, 60),
        x0: round1(clamp(action.x0, 0, W)),
        y0: round1(clamp(action.y0, 0, H)),
        x1: round1(clamp(action.x1, 0, W)),
        y1: round1(clamp(action.y1, 0, H)),
        fill: action.fill ? 1 : 0
      };
      if (Math.max(Math.abs(clean.x1 - clean.x0),
                   Math.abs(clean.y1 - clean.y0)) < 4) return null;
      return clean;
    }
    function drawShape(a) {
      var x0 = Math.min(a.x0, a.x1), x1 = Math.max(a.x0, a.x1);
      var y0 = Math.min(a.y0, a.y1), y1 = Math.max(a.y0, a.y1);
      var wdt = x1 - x0, hgt = y1 - y0;
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      strokeStyle(a.c, a.w);
      ctx.beginPath();
      if (a.shape === "line" || a.shape === "arrow") {
        ctx.moveTo(a.x0, a.y0);
        ctx.lineTo(a.x1, a.y1);
        if (a.shape === "arrow") {
          var dx = a.x1 - a.x0, dy = a.y1 - a.y0;
          var len = Math.sqrt(dx * dx + dy * dy) || 1;
          var ang = Math.atan2(dy, dx);
          var head = Math.min(clamp(len * 0.3, 26, 110), len * 0.55);
          [ang + Math.PI - 0.48, ang + Math.PI + 0.48].forEach(
            function (wing) {
              ctx.moveTo(a.x1, a.y1);
              ctx.lineTo(a.x1 + head * Math.cos(wing),
                         a.y1 + head * Math.sin(wing));
            });
        }
        ctx.stroke();
        return;
      }
      if (a.shape === "circle") {
        ctx.ellipse(cx, cy, Math.max(wdt / 2, 1), Math.max(hgt / 2, 1),
                    0, 0, Math.PI * 2);
      } else if (a.shape === "rect") {
        var r = Math.min(26, wdt / 2, hgt / 2,
                         Math.min(wdt, hgt) * 0.14);
        ctx.moveTo(x0 + r, y0);
        ctx.lineTo(x1 - r, y0); ctx.arcTo(x1, y0, x1, y0 + r, r);
        ctx.lineTo(x1, y1 - r); ctx.arcTo(x1, y1, x1 - r, y1, r);
        ctx.lineTo(x0 + r, y1); ctx.arcTo(x0, y1, x0, y1 - r, r);
        ctx.lineTo(x0, y0 + r); ctx.arcTo(x0, y0, x0 + r, y0, r);
        ctx.closePath();
      } else if (a.shape === "tri") {
        ctx.moveTo(cx, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x0, y1);
        ctx.closePath();
      } else if (a.shape === "diamond") {
        ctx.moveTo(cx, y0);
        ctx.lineTo(x1, cy);
        ctx.lineTo(cx, y1);
        ctx.lineTo(x0, cy);
        ctx.closePath();
      } else if (a.shape === "star") {
        for (var i = 0; i < 10; i++) {
          var rad = i % 2 ? 0.45 : 1;
          var a2 = -Math.PI / 2 + i * Math.PI / 5;
          /* Normalizada a la caja: la punta toca arriba y las
             dos de abajo llegan al borde inferior. */
          var sx = x0 + (rad * Math.cos(a2) / 0.951 + 1) / 2 * wdt;
          var sy = y0 + (rad * Math.sin(a2) + 1) / 1.809 * hgt;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
      } else { /* heart */
        var hx = function (v) { return x0 + v / 100 * wdt; };
        var hy = function (v) { return y0 + v / 100 * hgt; };
        ctx.moveTo(hx(50), hy(88));
        ctx.bezierCurveTo(hx(20), hy(62), hx(8), hy(44), hx(8), hy(29));
        ctx.bezierCurveTo(hx(8), hy(14), hx(20), hy(6), hx(32), hy(6));
        ctx.bezierCurveTo(hx(42), hy(6), hx(48), hy(13), hx(50), hy(20));
        ctx.bezierCurveTo(hx(52), hy(13), hx(58), hy(6), hx(68), hy(6));
        ctx.bezierCurveTo(hx(80), hy(6), hx(92), hy(14), hx(92), hy(29));
        ctx.bezierCurveTo(hx(92), hy(44), hx(80), hy(62), hx(50), hy(88));
        ctx.closePath();
      }
      if (a.fill) { ctx.fillStyle = a.c; ctx.fill(); }
      ctx.stroke();
    }

    /* Dilata o erosiona una máscara con una ventana cuadrada de
       radio r, en dos pasadas (filas y columnas) con suma
       deslizante: coste lineal aunque el lienzo sea 1000×1000,
       para que repetir un dibujo con varios rellenos al deshacer
       o en la revelación no se note. */
    function morphMask(mask, r, erode) {
      var tmp = new Uint8Array(W * H);
      var out = new Uint8Array(W * H);
      var widths = new Int32Array(W);
      var x, y, sum;
      for (x = 0; x < W; x++)
        widths[x] = Math.min(W - 1, x + r) - Math.max(0, x - r) + 1;
      for (y = 0; y < H; y++) {
        var row = y * W;
        sum = 0;
        for (x = 0; x <= r && x < W; x++) sum += mask[row + x];
        for (x = 0; x < W; x++) {
          tmp[row + x] = erode ? (sum === widths[x] ? 1 : 0)
                               : (sum > 0 ? 1 : 0);
          if (x - r >= 0) sum -= mask[row + x - r];
          if (x + r + 1 < W) sum += mask[row + x + r + 1];
        }
      }
      for (x = 0; x < W; x++) {
        sum = 0;
        for (y = 0; y <= r && y < H; y++) sum += tmp[y * W + x];
        for (y = 0; y < H; y++) {
          out[y * W + x] = erode ? (sum === widths[y] ? 1 : 0)
                                 : (sum > 0 ? 1 : 0);
          if (y - r >= 0) sum -= tmp[(y - r) * W + x];
          if (y + r + 1 < H) sum += tmp[(y + r + 1) * W + x];
        }
      }
      return out;
    }

    /* Bote de pintura. El relleno de antes comparaba cada píxel
       con el color tocado con tolerancia 48 por canal: los
       píxeles suavizados del borde del trazo (mezcla del interior
       con el contorno) quedaban fuera y dejaban un halo claro
       dentro del dibujo, y por cualquier hueco del contorno se
       escapaba a todo el fondo. Ahora:
       - tolerancia euclídea 40, por debajo de la distancia entre
         los dos colores de paleta más parecidos, para no comerse
         un trazo vecino de color parecido;
       - el contorno se «cierra» (dilatar y erosionar con radio 5)
         antes de inundar, así los huecos de hasta unos 10 píxeles
         del lienzo no dejan escapar la pintura, pero el borde
         vuelve a su sitio y la zona no se encoge;
       - al final la zona pintada crece 2 píxeles sobre el borde,
         que es justo el ancho del suavizado: la pintura llega
         hasta el trazo sin halo y sin taparlo (en pantalla son
         menos de un píxel). */
    function floodFill(x, y, hex) {
      x = Math.max(0, Math.min(W - 1, Math.round(x)));
      y = Math.max(0, Math.min(H - 1, Math.round(y)));
      var img = ctx.getImageData(0, 0, W, H);
      var data = img.data;
      var start = (y * W + x) * 4;
      var tr = data[start], tg = data[start + 1], tb = data[start + 2];
      var fill = hexToRgb(hex);
      var fdr = tr - fill[0], fdg = tg - fill[1], fdb = tb - fill[2];
      if (fdr * fdr + fdg * fdg + fdb * fdb <= 400) return;
      var tol2 = 40 * 40;
      var wall = new Uint8Array(W * H);
      for (var i = 0, o = 0; i < W * H; i++, o += 4) {
        var dr = data[o] - tr, dg = data[o + 1] - tg, db = data[o + 2] - tb;
        if (dr * dr + dg * dg + db * db > tol2) wall[i] = 1;
      }
      var closed = morphMask(morphMask(wall, 5, false), 5, true);
      var seed = y * W + x;
      closed[seed] = 0;
      var core = new Uint8Array(W * H);
      var stack = [seed];
      while (stack.length) {
        var at = stack.pop();
        if (core[at] || closed[at]) continue;
        var cy = Math.floor(at / W), cx = at - cy * W;
        var row = cy * W;
        var left = cx;
        while (left > 0 && !core[row + left - 1] &&
               !closed[row + left - 1]) left--;
        var right = cx;
        while (right < W - 1 && !core[row + right + 1] &&
               !closed[row + right + 1]) right++;
        for (var px = left; px <= right; px++) {
          core[row + px] = 1;
          if (cy > 0 && !core[row - W + px] && !closed[row - W + px])
            stack.push(row - W + px);
          if (cy < H - 1 && !core[row + W + px] &&
              !closed[row + W + px])
            stack.push(row + W + px);
        }
      }
      var paint = morphMask(core, 2, false);
      for (var j = 0, p = 0; j < W * H; j++, p += 4) {
        if (!paint[j]) continue;
        data[p] = fill[0]; data[p + 1] = fill[1];
        data[p + 2] = fill[2]; data[p + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }

    function applyOne(action) {
      if (action.k === "s") drawStroke(action);
      else if (action.k === "f") floodFill(action.x, action.y, action.c);
      else if (action.k === "g") {
        var clean = cleanShape(action);
        if (clean) drawShape(clean);
      }
      else if (action.k === "clear") blank();
    }

    function redrawAll() {
      blank();
      actions.forEach(applyOne);
    }

    /* Puntos que llegan de la sala, validados y con su grosor. */
    function cleanPoints(pts) {
      if (!Array.isArray(pts)) return [];
      var out = [];
      for (var i = 0; i < pts.length && i < 5000; i++) {
        var p = pts[i];
        if (!p || !isFinite(p[0]) || !isFinite(p[1])) continue;
        var clean = [clamp(p[0], 0, W), clamp(p[1], 0, H)];
        if (isFinite(p[2])) clean.push(clamp(p[2], 1, 90));
        out.push(clean);
      }
      return out;
    }

    /* Añade una acción recibida (o propia ya confirmada). Los trozos
       de un mismo trazo comparten id y se fusionan, repitiendo los
       mismos pasos de suavizado que hizo quien dibuja. */
    function addAction(action, render) {
      if (!action) return;
      if (action.k === "s") {
        var pts = cleanPoints(action.pts);
        if (!pts.length) return;
        var clean = { k: "s", id: action.id,
                      c: /^#[0-9a-fA-F]{6}$/.test(action.c || "")
                        ? action.c : "#22223a",
                      w: clamp(action.w || 12, 1, 90),
                      pts: pts, sm: action.sm ? 1 : 0 };
        var last = actions[actions.length - 1];
        if (last && last.k === "s" && last.id === clean.id) {
          var prevRaw = last.pts[last.pts.length - 1];
          var prevMid = last.pts.length > 1
            ? [(last.pts[last.pts.length - 2][0] + prevRaw[0]) / 2,
               (last.pts[last.pts.length - 2][1] + prevRaw[1]) / 2]
            : prevRaw;
          last.pts = last.pts.concat(pts);
          if (render !== false) {
            if (clean.sm) {
              for (var i = 0; i < pts.length; i++) {
                prevMid = smoothStep(clean.c, clean.w, prevRaw, prevMid, pts[i]);
                prevRaw = pts[i];
              }
            } else {
              drawSegment(clean.c, clean.w, [prevRaw].concat(pts));
            }
          }
          return;
        }
        actions.push(clean);
        if (render !== false) drawStroke(clean);
        return;
      }
      if (action.k === "g") {
        var shape = cleanShape(action);
        if (!shape) return;
        actions.push(shape);
        if (render !== false) drawShape(shape);
        return;
      }
      actions.push(action);
      if (render !== false) applyOne(action);
    }

    function posFromEvent(ev) {
      var rect = canvas.getBoundingClientRect();
      return [
        round1(clamp(((ev.clientX - rect.left) / rect.width) * W, 0, W)),
        round1(clamp(((ev.clientY - rect.top) / rect.height) * H, 0, H))
      ];
    }

    /* Figura en curso: se guarda una foto del lienzo al tocar y
       cada movimiento la restaura y pinta la vista previa encima,
       sin repetir todas las acciones (un relleno previo haría el
       arrastre lento). Al soltar, la figura entra como acción. */
    function shapeSnapshot() {
      try {
        var snap = document.createElement("canvas");
        snap.width = W; snap.height = H;
        snap.getContext("2d").drawImage(canvas, 0, 0);
        return snap;
      } catch (e) {
        return ctx.getImageData(0, 0, W, H);
      }
    }
    function restoreSnapshot(snap) {
      if (!snap) return;
      if (snap.data) ctx.putImageData(snap, 0, 0);
      else ctx.drawImage(snap, 0, 0);
    }
    function shapeActionFor(drag) {
      var start = drag.start, at = drag.current;
      var dx = at[0] - start[0], dy = at[1] - start[1];
      if (Math.sqrt(dx * dx + dy * dy) < 14) {
        /* Toque sin arrastrar: tamaño medio centrado en el toque,
           metido dentro del lienzo si toca cerca del borde. */
        var wdt = (shapeKind === "line" || shapeKind === "arrow")
          ? 250 : 190;
        var hgt = (shapeKind === "line" || shapeKind === "arrow")
          ? 0 : 190;
        var x0 = clamp(start[0] - wdt / 2, 8, W - 8 - wdt);
        var y0 = clamp(start[1] - hgt / 2, 8, H - 8 - hgt);
        return { k: "g", shape: shapeKind, c: color, w: size,
                 x0: round1(x0), y0: round1(y0),
                 x1: round1(x0 + wdt), y1: round1(y0 + hgt),
                 fill: shapeFill ? 1 : 0 };
      }
      return { k: "g", shape: shapeKind, c: color, w: size,
               x0: start[0], y0: start[1], x1: at[0], y1: at[1],
               fill: shapeFill ? 1 : 0 };
    }
    function previewShape() {
      if (!shapeDrag) return;
      restoreSnapshot(shapeDrag.snapshot);
      drawShape(shapeActionFor(shapeDrag));
    }

    function flushChunk(final) {
      if (!drawing) return;
      if (drawing.timer) { clearTimeout(drawing.timer); drawing.timer = null; }
      if (drawing.pending.length) {
        var chunk = { k: "s", id: drawing.id, c: drawing.c,
                      w: drawing.baseW, pts: drawing.pending, sm: 1 };
        drawing.pending = [];
        drawing.lastFlush = Date.now();
        if (opts.onAction) opts.onAction(chunk);
      }
      if (final) drawing = null;
    }
    /* Aunque el dedo se pare a mitad de trazo, lo dibujado sale
       hacia la sala en seguida, sin esperar al siguiente movimiento. */
    function scheduleFlush() {
      if (!drawing || drawing.timer) return;
      drawing.timer = setTimeout(function () {
        if (drawing) { drawing.timer = null; flushChunk(false); }
      }, 60);
    }

    function acceptPoint(p, time, force) {
      var last = drawing.pts[drawing.pts.length - 1];
      var dx = p[0] - last[0], dy = p[1] - last[1];
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < (force ? 0.8 : 2.2)) return;
      /* Grosor según velocidad, suavizado para que no pulse:
         despacio un 14 % más grueso, rápido un 20 % más fino.
         La goma no cambia de grosor. */
      if (drawing.tool !== "eraser") {
        var dt = Math.max(4, time - drawing.lastTime);
        var speed = Math.min(2, dist / dt); /* unidades por ms */
        var t = clamp((speed - 0.12) / 0.98, 0, 1);
        var target = 1.14 - 0.34 * t;
        drawing.factor = drawing.factor * 0.55 + target * 0.45;
      }
      drawing.lastTime = time;
      var point = [p[0], p[1], round1(drawing.baseW * drawing.factor)];
      drawing.pts.push(point);
      drawing.pending.push(point);
      drawing.prevMid = smoothStep(drawing.c, drawing.baseW,
                                   drawing.prevRaw, drawing.prevMid, point);
      drawing.prevRaw = point;
      if (drawing.pending.length >= 20 ||
          Date.now() - drawing.lastFlush > 60)
        flushChunk(false);
      else
        scheduleFlush();
    }

    canvas.addEventListener("pointerdown", function (ev) {
      if (activePointer !== null) return; /* un solo dedo dibuja */
      if (ev.isPrimary === false) return;
      if (ev.button && ev.button !== 0) return;
      if (!opts.canDraw()) return;
      ev.preventDefault();
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      activePointer = ev.pointerId;
      var p = posFromEvent(ev);
      if (tool === "fill") {
        var action = { k: "f", c: color, x: Math.round(p[0]), y: Math.round(p[1]) };
        addAction(action);
        if (opts.onAction) opts.onAction(action);
        return;
      }
      if (tool === "shape") {
        shapeDrag = { start: p, current: p, snapshot: shapeSnapshot() };
        previewShape();
        return;
      }
      var baseW = tool === "eraser" ? Math.max(size * 2.4, 26) : size;
      var point = [p[0], p[1], baseW];
      drawing = {
        id: "s" + (++seq) + "-" + Date.now().toString(36),
        c: tool === "eraser" ? "#ffffff" : color,
        tool: tool, baseW: baseW, factor: 1,
        pts: [point], pending: [point],
        lastFlush: Date.now(), lastTime: ev.timeStamp || Date.now(),
        prevRaw: point, prevMid: point, timer: null
      };
      dot(drawing.c, baseW, point);
      /* El trazo entra ya en la lista local; los trozos que salen
         por red llevan el mismo id y se fusionan al volver. El
         primer punto sale al instante para que se vea el toque. */
      actions.push({ k: "s", id: drawing.id, c: drawing.c, w: baseW,
                     pts: drawing.pts, sm: 1 });
      flushChunk(false);
    });

    canvas.addEventListener("pointermove", function (ev) {
      if (shapeDrag && ev.pointerId === activePointer) {
        ev.preventDefault();
        shapeDrag.current = posFromEvent(ev);
        previewShape();
        return;
      }
      if (!drawing || ev.pointerId !== activePointer) return;
      ev.preventDefault();
      /* Todas las muestras que el sistema ha recogido entre dos
         eventos: en curvas rápidas es lo que evita los saltos. */
      var events = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null;
      if (!events || !events.length) events = [ev];
      for (var i = 0; i < events.length; i++) {
        if (!drawing) break;
        acceptPoint(posFromEvent(events[i]),
                    events[i].timeStamp || Date.now(), false);
      }
    });

    /* Cierra la figura en curso tal como está: al soltar el dedo
       o si el paso se entrega con la figura aún arrastrándose,
       para que no se pierda lo que se ve en el lienzo. */
    function finishShape(cancelled) {
      if (!shapeDrag) return;
      var drag = shapeDrag;
      shapeDrag = null;
      restoreSnapshot(drag.snapshot);
      if (cancelled) return;
      var placed = cleanShape(shapeActionFor(drag));
      if (placed) {
        addAction(placed);
        if (opts.onAction) opts.onAction(placed);
      }
    }
    function endStroke(ev, cancelled) {
      if (ev && activePointer !== null && ev.pointerId !== activePointer)
        return;
      if (ev) ev.preventDefault();
      if (shapeDrag) {
        if (ev && !cancelled) shapeDrag.current = posFromEvent(ev);
        finishShape(cancelled);
        activePointer = null;
        return;
      }
      if (drawing && ev && !cancelled)
        acceptPoint(posFromEvent(ev), ev.timeStamp || Date.now(), true);
      flushChunk(true);
      activePointer = null;
    }
    canvas.addEventListener("pointerup", function (ev) { endStroke(ev, false); });
    canvas.addEventListener("pointercancel", function (ev) { endStroke(ev, true); });
    canvas.addEventListener("lostpointercapture", function () {
      if (shapeDrag) {
        restoreSnapshot(shapeDrag.snapshot);
        shapeDrag = null;
        activePointer = null;
      }
      if (drawing) { flushChunk(true); activePointer = null; }
    });
    canvas.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });

    return {
      addAction: addAction,
      setActions: function (list) {
        actions = (list || []).map(function (a) {
          if (a.k === "s")
            return { k: "s", id: a.id, c: a.c, w: a.w, sm: a.sm ? 1 : 0,
                     pts: (a.pts || []).map(function (p) {
                       return p.slice();
                     }) };
          if (a.k === "g") return cleanShape(a);
          return a;
        }).filter(Boolean);
        redrawAll();
      },
      getActions: function () { return actions; },
      popLast: function () {
        var removed = actions.pop() || null;
        redrawAll();
        return removed;
      },
      clearAll: function () {
        if (drawing) flushChunk(true);
        shapeDrag = null;
        actions.push({ k: "clear" });
        blank();
        if (opts.onAction) opts.onAction({ k: "clear" });
      },
      reset: function () {
        if (drawing && drawing.timer) clearTimeout(drawing.timer);
        actions = []; drawing = null; shapeDrag = null;
        activePointer = null; blank();
      },
      setTool: function (t) { tool = t; },
      getTool: function () { return tool; },
      /* Elegir color sale de la goma, pero no de las figuras ni
         del bote: se sigue con la herramienta que llevabas. */
      setColor: function (c) { color = c; if (tool === "eraser") tool = "brush"; },
      getColor: function () { return color; },
      setSize: function (s) { size = s; },
      getSize: function () { return size; },
      setShape: function (kind) {
        if (SHAPES[kind]) shapeKind = kind;
        tool = "shape";
      },
      getShape: function () { return shapeKind; },
      setShapeFill: function (filled) { shapeFill = !!filled; },
      getShapeFill: function () { return shapeFill; },
      finishShape: function () { finishShape(false); },
      isDrawing: function () { return !!drawing || !!shapeDrag; }
    };
  }

  global.Drawtonary = global.Drawtonary || {};
  global.Drawtonary.drawing = { create: create, W: W, H: H };
})(window);

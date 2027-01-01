/* Drawtonary — lienzo cuadrado 1000×1000, para que el cuadro
   aproveche el alto en el móvil y el ancho en escritorio: pincel,
   relleno, goma y repetición de acciones. Cada acción (trazo,
   relleno, borrado) se puede enviar a la sala y reproducir en los
   demás dispositivos tal cual.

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
    var tool = "brush"; /* brush | fill | eraser */
    var color = "#22223a";
    var size = 12;
    var drawing = null; /* trazo en curso */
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

    function floodFill(x, y, hex) {
      x = Math.max(0, Math.min(W - 1, Math.round(x)));
      y = Math.max(0, Math.min(H - 1, Math.round(y)));
      var img = ctx.getImageData(0, 0, W, H);
      var data = img.data;
      var start = (y * W + x) * 4;
      var tr = data[start], tg = data[start + 1], tb = data[start + 2];
      var fill = hexToRgb(hex);
      if (Math.abs(tr - fill[0]) < 8 && Math.abs(tg - fill[1]) < 8 &&
          Math.abs(tb - fill[2]) < 8) return;
      var tol = 48;
      var seen = new Uint8Array(W * H);
      var stack = [y * W + x];
      function matchesAt(idx) {
        var o = idx * 4;
        return Math.abs(data[o] - tr) <= tol &&
               Math.abs(data[o + 1] - tg) <= tol &&
               Math.abs(data[o + 2] - tb) <= tol;
      }
      while (stack.length) {
        var seed = stack.pop();
        if (seen[seed] || !matchesAt(seed)) continue;
        var cy = Math.floor(seed / W), cx = seed - cy * W;
        var row = cy * W;
        var left = cx;
        while (left > 0 && !seen[row + left - 1] &&
               matchesAt(row + left - 1)) left--;
        var right = cx;
        while (right < W - 1 && !seen[row + right + 1] &&
               matchesAt(row + right + 1)) right++;
        for (var px = left; px <= right; px++) {
          seen[row + px] = 1;
          var idx = (row + px) * 4;
          data[idx] = fill[0]; data[idx + 1] = fill[1];
          data[idx + 2] = fill[2]; data[idx + 3] = 255;
          if (cy > 0 && !seen[row - W + px] && matchesAt(row - W + px))
            stack.push(row - W + px);
          if (cy < H - 1 && !seen[row + W + px] &&
              matchesAt(row + W + px))
            stack.push(row + W + px);
        }
      }
      ctx.putImageData(img, 0, 0);
    }

    function applyOne(action) {
      if (action.k === "s") drawStroke(action);
      else if (action.k === "f") floodFill(action.x, action.y, action.c);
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

    function endStroke(ev, cancelled) {
      if (ev && activePointer !== null && ev.pointerId !== activePointer)
        return;
      if (ev) ev.preventDefault();
      if (drawing && ev && !cancelled)
        acceptPoint(posFromEvent(ev), ev.timeStamp || Date.now(), true);
      flushChunk(true);
      activePointer = null;
    }
    canvas.addEventListener("pointerup", function (ev) { endStroke(ev, false); });
    canvas.addEventListener("pointercancel", function (ev) { endStroke(ev, true); });
    canvas.addEventListener("lostpointercapture", function () {
      if (drawing) { flushChunk(true); activePointer = null; }
    });
    canvas.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });

    return {
      addAction: addAction,
      setActions: function (list) {
        actions = (list || []).map(function (a) {
          return a.k === "s"
            ? { k: "s", id: a.id, c: a.c, w: a.w, sm: a.sm ? 1 : 0,
                pts: (a.pts || []).map(function (p) { return p.slice(); }) }
            : a;
        });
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
        actions.push({ k: "clear" });
        blank();
        if (opts.onAction) opts.onAction({ k: "clear" });
      },
      reset: function () {
        if (drawing && drawing.timer) clearTimeout(drawing.timer);
        actions = []; drawing = null; activePointer = null; blank();
      },
      setTool: function (t) { tool = t; },
      getTool: function () { return tool; },
      setColor: function (c) { color = c; if (tool === "eraser") tool = "brush"; },
      getColor: function () { return color; },
      setSize: function (s) { size = s; },
      getSize: function () { return size; },
      isDrawing: function () { return !!drawing; }
    };
  }

  global.Drawtonary = global.Drawtonary || {};
  global.Drawtonary.drawing = { create: create, W: W, H: H };
})(window);

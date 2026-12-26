/* Drawtonary — lienzo cuadrado 1000×1000, para que el cuadro
   aproveche el alto en el móvil y el ancho en escritorio: pincel, relleno, goma y repetición
   de acciones. Cada acción (trazo, relleno, borrado) se puede enviar
   a la sala y reproducir en los demás dispositivos tal cual. */
(function (global) {
  "use strict";

  var W = 1000, H = 1000;
  var seq = 0;

  function hexToRgb(hex) {
    var n = parseInt(String(hex).replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function create(canvas, opts) {
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    canvas.width = W;
    canvas.height = H;
    var actions = [];
    var tool = "brush"; /* brush | fill | eraser */
    var color = "#22223a";
    var size = 10;
    var drawing = null; /* trazo en curso */

    function blank() {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
    }
    blank();

    function drawSegment(c, w, pts) {
      if (!pts.length) return;
      ctx.strokeStyle = c;
      ctx.fillStyle = c;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0][0], pts[0][1], w / 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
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
      var stack = [x, y];
      function matches(px, py) {
        var idx = (py * W + px) * 4;
        return Math.abs(data[idx] - tr) <= tol &&
               Math.abs(data[idx + 1] - tg) <= tol &&
               Math.abs(data[idx + 2] - tb) <= tol;
      }
      while (stack.length) {
        var cy = stack.pop(), cx = stack.pop();
        var left = cx;
        while (left > 0 && !seen[cy * W + left - 1] && matches(left - 1, cy)) left--;
        var right = cx;
        while (right < W - 1 && !seen[cy * W + right + 1] && matches(right + 1, cy)) right++;
        for (var px = left; px <= right; px++) {
          seen[cy * W + px] = 1;
          var idx = (cy * W + px) * 4;
          data[idx] = fill[0]; data[idx + 1] = fill[1];
          data[idx + 2] = fill[2]; data[idx + 3] = 255;
          if (cy > 0 && !seen[(cy - 1) * W + px] && matches(px, cy - 1))
            stack.push(px, cy - 1);
          if (cy < H - 1 && !seen[(cy + 1) * W + px] && matches(px, cy + 1))
            stack.push(px, cy + 1);
        }
      }
      ctx.putImageData(img, 0, 0);
    }

    function applyOne(action) {
      if (action.k === "s") drawSegment(action.c, action.w, action.pts);
      else if (action.k === "f") floodFill(action.x, action.y, action.c);
      else if (action.k === "clear") blank();
    }

    function redrawAll() {
      blank();
      actions.forEach(applyOne);
    }

    /* Añade una acción recibida (o propia ya confirmada). Los trozos
       de un mismo trazo comparten id y se fusionan. */
    function addAction(action, render) {
      if (action.k === "s") {
        var last = actions[actions.length - 1];
        if (last && last.k === "s" && last.id === action.id) {
          var prev = last.pts[last.pts.length - 1];
          last.pts = last.pts.concat(action.pts);
          if (render !== false)
            drawSegment(action.c, action.w,
                        (prev ? [prev] : []).concat(action.pts));
          return;
        }
        actions.push({ k: "s", id: action.id, c: action.c, w: action.w,
                       pts: action.pts.slice() });
      } else {
        actions.push(action);
      }
      if (render !== false) applyOne(action);
    }

    function posFromEvent(ev) {
      var rect = canvas.getBoundingClientRect();
      return [
        Math.round(((ev.clientX - rect.left) / rect.width) * W),
        Math.round(((ev.clientY - rect.top) / rect.height) * H)
      ];
    }

    function flushChunk(final) {
      if (!drawing || !drawing.pending.length) return;
      var chunk = { k: "s", id: drawing.id, c: drawing.c, w: drawing.w,
                    pts: drawing.pending };
      drawing.pending = [];
      drawing.lastFlush = Date.now();
      if (opts.onAction) opts.onAction(chunk);
      if (final) drawing = null;
    }

    canvas.addEventListener("pointerdown", function (ev) {
      if (!opts.canDraw()) return;
      ev.preventDefault();
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      var p = posFromEvent(ev);
      if (tool === "fill") {
        var action = { k: "f", c: color, x: p[0], y: p[1] };
        addAction(action);
        if (opts.onAction) opts.onAction(action);
        return;
      }
      drawing = {
        id: "s" + (++seq) + "-" + Date.now().toString(36),
        c: tool === "eraser" ? "#ffffff" : color,
        w: tool === "eraser" ? Math.max(size * 2.4, 24) : size,
        pts: [p], pending: [p], lastFlush: Date.now()
      };
      drawSegment(drawing.c, drawing.w, [p]);
      /* El trazo entra ya en la lista local; los trozos que salen
         por red llevan el mismo id y se fusionan al volver. */
      actions.push({ k: "s", id: drawing.id, c: drawing.c, w: drawing.w,
                     pts: drawing.pts });
    });

    canvas.addEventListener("pointermove", function (ev) {
      if (!drawing) return;
      ev.preventDefault();
      var p = posFromEvent(ev);
      var last = drawing.pts[drawing.pts.length - 1];
      var dx = p[0] - last[0], dy = p[1] - last[1];
      if (dx * dx + dy * dy < 16) return; /* mínimo 4 unidades */
      drawing.pts.push(p);
      drawing.pending.push(p);
      drawSegment(drawing.c, drawing.w, [last, p]);
      if (drawing.pending.length >= 14 || Date.now() - drawing.lastFlush > 70)
        flushChunk(false);
    });

    function endStroke(ev) {
      if (!drawing) return;
      if (ev) ev.preventDefault();
      flushChunk(true);
    }
    canvas.addEventListener("pointerup", endStroke);
    canvas.addEventListener("pointercancel", endStroke);
    canvas.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });

    return {
      addAction: addAction,
      setActions: function (list) {
        actions = (list || []).map(function (a) {
          return a.k === "s"
            ? { k: "s", id: a.id, c: a.c, w: a.w, pts: a.pts.slice() }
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
        actions.push({ k: "clear" });
        blank();
        if (opts.onAction) opts.onAction({ k: "clear" });
      },
      reset: function () { actions = []; drawing = null; blank(); },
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

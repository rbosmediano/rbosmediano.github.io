/* Entrada: WASD/flechas + espacio en ordenador; joystick dinámico + botón en móvil. */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};

  var keys = {};
  var joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  var dashQueued = false;
  var els = null;
  var enabled = false;   // solo durante la partida

  function init(elements, callbacks) {
    els = elements;

    root.addEventListener('keydown', function (ev) {
      var k = ev.key.toLowerCase();
      keys[k] = true;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) ev.preventDefault();
      if ((k === ' ' || k === 'shift') && !ev.repeat) dashQueued = true;
      if ((k === 'escape' || k === 'p') && callbacks.onPauseKey) callbacks.onPauseKey();
    });
    root.addEventListener('keyup', function (ev) { keys[ev.key.toLowerCase()] = false; });
    root.addEventListener('blur', function () { keys = {}; endJoy(); });

    var canvas = elements.canvas;
    canvas.addEventListener('pointerdown', function (ev) {
      if (!enabled || joy.active) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      joy.active = true; joy.id = ev.pointerId;
      joy.ox = ev.clientX; joy.oy = ev.clientY; joy.x = 0; joy.y = 0;
      showJoy(ev.clientX, ev.clientY, ev.clientX, ev.clientY);
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* noop */ }
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!joy.active || ev.pointerId !== joy.id) return;
      var dx = ev.clientX - joy.ox, dy = ev.clientY - joy.oy;
      var d = Math.hypot(dx, dy);
      var max = 48; /* recorrido corto: velocidad plena antes */
      if (d > max) {
        /* La base sigue al dedo para giros cómodos. */
        joy.ox += dx - (dx / d) * max;
        joy.oy += dy - (dy / d) * max;
        dx = (dx / d) * max; dy = (dy / d) * max; d = max;
      }
      var dead = 5; /* zona muerta mínima sin deriva */
      if (d < dead) { joy.x = 0; joy.y = 0; }
      else {
        var mag = Math.min(1, (d - dead) / (max - dead));
        joy.x = (dx / d) * mag;
        joy.y = (dy / d) * mag;
      }
      showJoy(joy.ox, joy.oy, joy.ox + dx, joy.oy + dy);
    });
    function release(ev) {
      if (joy.active && ev.pointerId === joy.id) endJoy();
    }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    /* El fin del toque también se escucha en la ventana: al abrirse una
       ventana (cartas, pausa, victoria) el pointerup puede no llegar al
       lienzo en iOS y el joystick quedaba trabado andando solo. */
    root.addEventListener('pointerup', release);
    root.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);

    elements.dashBtn.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      dashQueued = true; /* encolada al instante, sin esperar al click */
    });
    elements.dashBtn.addEventListener('contextmenu', function (ev) {
      ev.preventDefault();
    });
    canvas.addEventListener('contextmenu', function (ev) {
      ev.preventDefault();
    });
  }

  function showJoy(ox, oy, kx, ky) {
    els.joystick.classList.remove('hidden');
    /* Base siempre entera en pantalla, aunque el dedo toque el borde:
       solo se desplaza el dibujo, el vector de movimiento no cambia. */
    var r = (els.joystick.offsetWidth || 124) / 2;
    var cx = Math.max(r + 4, Math.min(root.innerWidth - r - 4, ox));
    var cy = Math.max(r + 4, Math.min(root.innerHeight - r - 4, oy));
    els.joystick.style.left = cx + 'px';
    els.joystick.style.top = cy + 'px';
    els.joyKnob.style.left = 'calc(50% + ' + (kx - ox) + 'px)';
    els.joyKnob.style.top = 'calc(50% + ' + (ky - oy) + 'px)';
  }

  function endJoy() {
    joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
    if (els) els.joystick.classList.add('hidden');
  }

  /* Suelta todo: joystick, teclas y esquiva encolada. Se llama al
     abrir/cerrar cartas, pausa o victoria para que ningún toque
     fantasma deje al personaje andando solo. */
  function reset() {
    keys = {};
    dashQueued = false;
    endJoy();
  }

  /* Vector de movimiento actual + esquiva encolada (se consume una vez). */
  function read() {
    var x = 0, y = 0;
    if (keys['a'] || keys['arrowleft']) x -= 1;
    if (keys['d'] || keys['arrowright']) x += 1;
    if (keys['w'] || keys['arrowup']) y -= 1;
    if (keys['s'] || keys['arrowdown']) y += 1;
    if (x === 0 && y === 0 && joy.active) { x = joy.x; y = joy.y; }
    var dash = dashQueued;
    dashQueued = false;
    return { x: x, y: y, dash: dash };
  }

  AV.input = {
    init: init, read: read, reset: reset,
    setEnabled: function (v) { enabled = !!v; if (!v) reset(); },
    queueDash: function () { dashQueued = true; }
  };
})(typeof window !== 'undefined' ? window : globalThis);

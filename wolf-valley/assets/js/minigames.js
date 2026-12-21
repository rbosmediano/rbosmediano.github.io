/* Wolf Valley — minijuegos nocturnos estilo Among Us.
   Todos ocupados a la vez y con la misma carcasa visual (camuflaje):
   dormir en casa es siempre el mismo minijuego tranquilo (respirar
   con la luna); cada lugar público tiene dos tareas que se alternan
   por noche; el lobo caza con un minijuego difícil. El estado vive aquí y sobrevive a los
   re-renderizados de ui.js: attach() reconstruye el DOM en el
   contenedor nuevo y el juego sigue donde iba. La pausa del
   anfitrión congela también el minijuego. Sin reglas de partida:
   al terminar avisa con onDone(success, score 0..1). */
(function (global) {
  "use strict";

  var active = null; /* {key, kind, cb, container, els, state, done} */
  var ticker = null;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rnd(lo, hi) { return lo + Math.random() * (hi - lo); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  var SYMBOLS = ["●", "▲", "■", "◆", "✦", "☾"];

  function newState(kind) {
    var st = { t: 0, status: "", done: false, success: false,
               score: 0, doneAt: 0, holding: false };
    if (kind === "dormir") {
      st.breaths = 0; st.value = 0; st.zone = [0.62, 0.84];
      st.status = "Mantén pulsada la luna y suelta en la zona dorada.";
    } else if (kind === "pozo" || kind === "mercado2") {
      st.cubos = 0; st.value = 0;
      st.zone = [rnd(0.5, 0.68), 0];
      st.zone[1] = st.zone[0] + 0.2;
      st.status = "Mantén para llenar el cubo y suelta en la zona verde.";
    } else if (kind === "mercado") {
      st.round = 0; st.phase = "show"; st.showIdx = -1; st.inputIdx = 0;
      st.retries = 0;
      st.sequence = makeSequence(4);
      st.status = "Memoriza el orden de las monedas…";
    } else if (kind === "iglesia") {
      st.round = 0; st.phase = "show"; st.showIdx = -1; st.inputIdx = 0;
      st.retries = 0;
      st.sequence = makeSequence(3, 5);
      st.status = "Mira qué velas se encienden…";
    } else if (kind === "plaza") {
      st.hits = 0; st.misses = 0; st.lit = -1; st.litLeft = 0;
      st.status = "Toca el farol que se enciende. Necesitas 6.";
    } else if (kind === "molino") {
      st.angle = 0; st.total = 0; st.lastPointerAngle = null;
      st.status = "Arrastra en círculo para girar la rueda: 3 vueltas.";
    } else if (kind === "plaza2") {
      st.round = 0; st.phase = "show"; st.showIdx = -1; st.inputIdx = 0;
      st.retries = 0;
      st.sequence = makeSequence(3);
      st.status = "Memoriza el orden de los banderines…";
    } else if (kind === "pozo2") {
      st.hits = 0; st.misses = 0; st.pos = 0; st.dir = 1;
      st.zone = huntZone(0, kind); st.pauseLeft = 0;
      st.status = "Toca para tirar de la polea en la zona verde. 4 veces.";
    } else if (kind === "mercado2") {
      st.cubos = 0; st.value = 0;
      st.zone = [rnd(0.52, 0.68), 0];
      st.zone[1] = st.zone[0] + 0.18;
      st.status = "Mantén para cargar la báscula y suelta en la zona verde.";
    } else if (kind === "iglesia2") {
      st.hits = 0; st.misses = 0; st.pos = 0; st.dir = 1;
      st.zone = huntZone(0, kind); st.pauseLeft = 0;
      st.status = "Toca para hacer sonar la campana en la zona dorada. 3 veces.";
    } else if (kind === "molino2") {
      st.hits = 0; st.misses = 0; st.lit = -1; st.litLeft = 0;
      st.status = "Toca el saco que brilla. Necesitas 6.";
    } else if (kind === "caza") {
      st.hits = 0; st.misses = 0; st.pos = 0; st.dir = 1;
      st.zone = huntZone(0); st.pauseLeft = 0;
      st.status = "Toca para dar el zarpazo en la zona roja. 3 aciertos, 1 fallo permitido.";
    }
    return st;
  }
  function makeSequence(len, max) {
    var seq = [];
    for (var i = 0; i < len; i++)
      seq.push(Math.floor(Math.random() * (max || SYMBOLS.length)));
    return seq;
  }
  function huntZone(hit, kind) {
    var widths = kind === "pozo2" ? [0.26, 0.22, 0.19, 0.16]
      : kind === "iglesia2" ? [0.24, 0.2, 0.16]
      : [0.2, 0.16, 0.12];
    var width = widths[Math.min(hit, widths.length - 1)];
    var center = rnd(0.25, 0.75);
    return [center - width / 2, center + width / 2];
  }

  function progressText() {
    var st = active.state, kind = active.kind;
    if (kind === "dormir") return "Respiraciones " + st.breaths + "/3";
    if (kind === "pozo") return "Cubos " + st.cubos + "/3";
    if (kind === "mercado") return "Ronda " + (st.round + 1) + "/2";
    if (kind === "iglesia") return "Ronda " + (st.round + 1) + "/2";
    if (kind === "plaza") return "Faroles " + st.hits + "/6";
    if (kind === "molino")
      return "Vueltas " + Math.min(3, Math.floor(Math.abs(st.total) / 360)) + "/3";
    if (kind === "plaza2") return "Ronda " + (st.round + 1) + "/2";
    if (kind === "pozo2") return "Polea " + st.hits + "/4";
    if (kind === "mercado2") return "Pesadas " + st.cubos + "/3";
    if (kind === "iglesia2") return "Campanadas " + st.hits + "/3";
    if (kind === "molino2") return "Sacos " + st.hits + "/6";
    if (kind === "caza") return "Zarpazos " + st.hits + "/3 · fallos " + st.misses + "/2";
    return "";
  }

  function finish(success, score, status) {
    var st = active.state;
    if (st.done) return;
    st.done = true;
    st.success = success;
    st.score = clamp(score, 0, 1);
    st.status = status;
    st.doneAt = st.t + 1.0; /* un segundo para ver el resultado */
    paint();
  }

  /* ---------- Lógica por minijuego (dt en segundos) ---------- */

  function tickGame(dt) {
    var st = active.state, kind = active.kind;
    st.t += dt;
    if (st.done) {
      if (st.t >= st.doneAt && !active.reported) {
        active.reported = true;
        if (active.cb.onDone) active.cb.onDone(st.success, st.score);
      }
      return;
    }
    if (kind === "dormir") {
      if (st.holding) {
        st.value = clamp(st.value + dt / 3.0, 0, 1);
        if (st.value >= 1) {
          st.holding = false; st.value = 0;
          st.status = "Demasiado aire. Suelta antes, en la zona dorada.";
        }
      }
    } else if (kind === "pozo" || kind === "mercado2") {
      if (st.holding) {
        st.value = clamp(st.value + dt / (kind === "pozo" ? 2.2 : 2.6), 0, 1);
        if (st.value >= 1) {
          st.holding = false; st.value = 0;
          st.status = kind === "pozo"
            ? "¡Se desborda! Suelta en la zona verde."
            : "¡Demasiado peso! Suelta en la zona verde.";
        }
      }
    } else if (kind === "mercado" || kind === "iglesia" ||
               kind === "plaza2") {
      if (st.phase === "show") {
        var stepMs = kind === "mercado" ? 0.65 : 0.6;
        var idx = Math.floor(st.t / stepMs);
        if (idx !== st.showIdx) {
          st.showIdx = idx;
          if (idx >= st.sequence.length) {
            st.phase = "input"; st.inputIdx = 0;
            st.status = kind === "mercado"
              ? "Ahora toca las monedas en ese orden."
              : kind === "plaza2"
                ? "Ahora cuelga los banderines en ese orden."
                : "Ahora enciende las velas en ese orden.";
          }
        }
      }
    } else if (kind === "plaza" || kind === "molino2") {
      if (st.lit < 0) {
        st.lit = Math.floor(Math.random() * 8);
        st.litLeft = Math.max(0.75, 1.45 - st.hits * 0.11);
      } else {
        st.litLeft -= dt;
        if (st.litLeft <= 0) {
          st.lit = -1; st.misses += 1;
          st.status = (kind === "plaza"
            ? "Ese farol se apagó. Fallos "
            : "Ese saco se cayó. Fallos ") + st.misses + "/4.";
          if (st.misses >= 4)
            finish(false, st.hits / 6,
              kind === "plaza"
                ? "Demasiados faroles apagados. Tarea a medias."
                : "Demasiados sacos caídos. Tarea a medias.");
        }
      }
    } else if (kind === "caza" || kind === "pozo2" ||
               kind === "iglesia2") {
      if (st.pauseLeft > 0) {
        st.pauseLeft -= dt;
      } else {
        var speeds = kind === "pozo2" ? [0.55, 0.7, 0.85, 1.0]
          : kind === "iglesia2" ? [0.7, 0.9, 1.1]
          : [0.85, 1.2, 1.55];
        var speed = speeds[Math.min(st.hits, speeds.length - 1)];
        st.pos += st.dir * speed * dt;
        if (st.pos > 1) { st.pos = 1; st.dir = -1; }
        if (st.pos < 0) { st.pos = 0; st.dir = 1; }
      }
    }
    paint();
  }

  function releaseHold() {
    var st = active.state, kind = active.kind;
    if (!st.holding || st.done) return;
    st.holding = false;
    if (kind === "dormir") {
      if (st.value >= st.zone[0] && st.value <= st.zone[1]) {
        st.breaths += 1;
        st.status = st.breaths >= 3 ? "Duermes en paz."
          : "Bien. Otra respiración con la luna.";
        if (st.breaths >= 3) { finish(true, 1, "Duermes en paz."); return; }
      } else {
        st.status = "Suelta dentro de la zona dorada.";
      }
      st.value = 0;
    } else if (kind === "pozo" || kind === "mercado2") {
      if (st.value >= st.zone[0] && st.value <= st.zone[1]) {
        st.cubos += 1;
        if (st.cubos >= 3) {
          finish(true, 1, kind === "pozo"
            ? "Cubos llenos. Tarea hecha."
            : "Mercancía pesada. Tarea hecha.");
          return;
        }
        st.status = kind === "pozo"
          ? "Cubo lleno. Otro más." : "Peso justo. Otra pesada.";
        var width = [0.2, 0.17, 0.14][st.cubos];
        var start = rnd(0.48, 0.72);
        st.zone = [start, start + width];
      } else {
        st.status = kind === "pozo"
          ? "Se derrama. Suelta en la zona verde."
          : "Peso mal. Suelta en la zona verde.";
      }
      st.value = 0;
    }
    paint();
  }

  function tapSymbol(index) {
    var st = active.state, kind = active.kind;
    if (st.done || st.phase !== "input") return;
    if (index === st.sequence[st.inputIdx]) {
      st.inputIdx += 1;
      if (st.inputIdx >= st.sequence.length) {
        st.round += 1;
        if (st.round >= 2) {
          finish(true, 1, kind === "mercado"
            ? "Monedas ordenadas. Tarea hecha."
            : kind === "plaza2"
              ? "Banderines colgados. Tarea hecha."
              : "Velas encendidas. Tarea hecha.");
          return;
        }
        st.sequence = kind === "mercado"
          ? makeSequence(5)
          : kind === "plaza2" ? makeSequence(4) : makeSequence(4, 5);
        st.phase = "show"; st.showIdx = -1; st.t = 0; st.retries = 0;
        st.status = kind === "iglesia"
          ? "Segunda ronda: mira las velas…"
          : "Segunda ronda: memoriza…";
      } else {
        st.status = "Bien… sigue.";
      }
    } else {
      st.retries += 1;
      if (st.retries >= 2) {
        finish(false, st.round / 2, "Te has perdido en la secuencia. Tarea a medias.");
        return;
      }
      st.phase = "show"; st.showIdx = -1; st.t = 0; st.inputIdx = 0;
      st.status = "Ese no era. Mira otra vez…";
    }
    paint();
  }

  function tapLantern(index) {
    var st = active.state, kind = active.kind;
    if (st.done || st.lit < 0) return;
    if (index === st.lit) {
      st.hits += 1; st.lit = -1;
      st.status = (kind === "plaza" ? "Farol encendido: " : "Saco recogido: ") +
        st.hits + "/6.";
      if (st.hits >= 6) {
        finish(true, 1, kind === "plaza"
          ? "Plaza iluminada. Tarea hecha."
          : "Sacos guardados. Tarea hecha.");
        return;
      }
    } else {
      st.misses += 1;
      st.status = "Ese no brillaba. Fallos " + st.misses + "/4.";
      if (st.misses >= 4) {
        finish(false, st.hits / 6, "Demasiados fallos. Tarea a medias.");
        return;
      }
    }
    paint();
  }

  function strike() {
    var st = active.state, kind = active.kind;
    if (st.done || st.pauseLeft > 0) return;
    var target = kind === "pozo2" ? 4 : 3;
    var maxMiss = kind === "caza" ? 2 : 3;
    if (st.pos >= st.zone[0] && st.pos <= st.zone[1]) {
      st.hits += 1;
      if (st.hits >= target) {
        finish(true, 1, kind === "caza"
          ? "La garra acierta. Caza conseguida."
          : kind === "pozo2" ? "Cubo arriba. Tarea hecha."
          : "Campanas al vuelo. Tarea hecha.");
        return;
      }
      st.status = kind === "caza"
        ? "¡Acierta! La presa se revuelve… otra vez."
        : "¡Bien! Otra vez en la zona.";
      st.zone = huntZone(st.hits, kind);
    } else {
      st.misses += 1;
      if (st.misses >= maxMiss) {
        finish(false, st.hits / target, kind === "caza"
          ? "La presa escapa. Quedan pistas…"
          : "Se te escapa. Tarea a medias.");
        return;
      }
      st.status = kind === "caza"
        ? "¡Falla! Un fallo más y escapa."
        : "Fuera de la zona. Otra vez.";
      st.zone = huntZone(st.hits, kind);
    }
    st.pauseLeft = 0.55;
    paint();
  }

  /* ---------- DOM: misma carcasa para todos ---------- */

  function areaHtml() {
    var kind = active.kind;
    if (kind === "dormir") {
      return '<button type="button" class="mg-moon" data-mg="hold" ' +
        'aria-label="Mantén pulsada la luna y suelta en la zona dorada">' +
        '<span class="mg-moon-ring"></span>' +
        '<span class="mg-moon-face">☾</span></button>';
    }
    if (kind === "pozo") {
      return '<button type="button" class="mg-bucket" data-mg="hold" ' +
        'aria-label="Mantén para llenar el cubo y suelta en la zona verde">' +
        '<span class="mg-water"></span>' +
        '<span class="mg-zone"></span>' +
        '<span class="mg-bucket-label">Cubo</span></button>';
    }
    if (kind === "mercado") {
      return '<div class="mg-sequence" aria-hidden="true">' +
        active.state.sequence.map(function () {
          return '<span class="mg-seq-dot">·</span>';
        }).join("") + "</div>" +
        '<div class="mg-symbols">' + SYMBOLS.map(function (sym, i) {
          return '<button type="button" class="mg-symbol" data-mg="symbol" ' +
            'data-i="' + i + '" aria-label="Moneda ' + sym + '">' +
            sym + "</button>";
        }).join("") + "</div>";
    }
    if (kind === "iglesia") {
      return '<div class="mg-candles">' + [0, 1, 2, 3, 4].map(function (i) {
        return '<button type="button" class="mg-candle" data-mg="symbol" ' +
          'data-i="' + i + '" aria-label="Vela ' + (i + 1) + '">' +
          '<span class="mg-flame"></span><span class="mg-wax"></span></button>';
      }).join("") + "</div>";
    }
    if (kind === "plaza") {
      return '<div class="mg-lanterns">' + [0, 1, 2, 3, 4, 5, 6, 7]
        .map(function (i) {
          return '<button type="button" class="mg-lantern" data-mg="lantern" ' +
            'data-i="' + i + '" aria-label="Farol ' + (i + 1) + '">' +
            '<span class="mg-lantern-glass"></span></button>';
        }).join("") + "</div>";
    }
    if (kind === "molino") {
      return '<div class="mg-wheel" data-mg="wheel" role="button" tabindex="0" ' +
        'aria-label="Arrastra en círculo para girar la rueda del molino">' +
        '<span class="mg-blades"><i></i><i></i><i></i><i></i></span>' +
        '<span class="mg-hub"></span></div>';
    }
    if (kind === "plaza2") {
      return '<div class="mg-sequence" aria-hidden="true">' +
        active.state.sequence.map(function () {
          return '<span class="mg-seq-dot">·</span>';
        }).join("") + "</div>" +
        '<div class="mg-symbols mg-flags">' + SYMBOLS.map(function (sym, i) {
          return '<button type="button" class="mg-symbol mg-flag" data-mg="symbol" ' +
            'data-i="' + i + '" aria-label="Banderín ' + sym + '">' +
            sym + "</button>";
        }).join("") + "</div>";
    }
    if (kind === "mercado2") {
      return '<button type="button" class="mg-bucket mg-scale" data-mg="hold" ' +
        'aria-label="Mantén para cargar la báscula y suelta en la zona verde">' +
        '<span class="mg-water mg-load"></span>' +
        '<span class="mg-zone"></span>' +
        '<span class="mg-bucket-label">Báscula</span></button>';
    }
    if (kind === "molino2") {
      return '<div class="mg-lanterns mg-sacks">' + [0, 1, 2, 3, 4, 5, 6, 7]
        .map(function (i) {
          return '<button type="button" class="mg-lantern mg-sack" data-mg="lantern" ' +
            'data-i="' + i + '" aria-label="Saco ' + (i + 1) + '">' +
            '<span class="mg-lantern-glass mg-sack-body"></span></button>';
        }).join("") + "</div>";
    }
    if (kind === "caza" || kind === "pozo2" || kind === "iglesia2") {
      var label = kind === "caza" ? "¡Zarpazo!"
        : kind === "pozo2" ? "¡Tira de la polea!" : "¡Campanada!";
      var aria = kind === "caza"
        ? "Toca para dar el zarpazo en la zona roja"
        : kind === "pozo2" ? "Toca para tirar de la polea en la zona verde"
        : "Toca para hacer sonar la campana en la zona dorada";
      return '<button type="button" class="mg-hunt mg-timing-' + kind +
        '" data-mg="strike" aria-label="' + aria + '">' +
        '<span class="mg-hunt-track"><span class="mg-hunt-zone"></span>' +
        '<span class="mg-hunt-claw">✦</span></span>' +
        '<span class="mg-hunt-label">' + label + "</span></button>";
    }
    return "";
  }

  function buildDom(container) {
    container.innerHTML =
      '<div class="mg-head"><strong>' + esc(active.title) + "</strong>" +
      '<span class="mg-progress"></span></div>' +
      '<div class="mg-area">' + areaHtml() + "</div>" +
      '<p class="mg-status" aria-live="polite"></p>' +
      '<div class="mg-paused" hidden>Partida en pausa</div>';
    active.container = container;
    active.els = {
      progress: container.querySelector(".mg-progress"),
      status: container.querySelector(".mg-status"),
      paused: container.querySelector(".mg-paused"),
      area: container.querySelector(".mg-area")
    };
    bindPointer(container);
    paint();
  }

  function paint() {
    if (!active || !active.container || !active.container.isConnected)
      return;
    var st = active.state, kind = active.kind, els = active.els;
    if (els.progress) els.progress.textContent = progressText();
    if (els.status) els.status.textContent = st.status;
    var paused = active.cb.isPaused && active.cb.isPaused();
    if (els.paused) els.paused.hidden = !paused;
    var q = function (sel) { return active.container.querySelector(sel); };
    var qa = function (sel) {
      return active.container.querySelectorAll(sel);
    };
    if (kind === "dormir") {
      var ring = q(".mg-moon-ring"), face = q(".mg-moon-face");
      if (ring) ring.style.background =
        "conic-gradient(var(--accent) 0deg " + (st.value * 360) + "deg, " +
        "transparent " + (st.value * 360) + "deg), " +
        "conic-gradient(var(--line) 0deg " + (st.zone[0] * 360) + "deg, " +
        "#8fd18f " + (st.zone[0] * 360) + "deg " + (st.zone[1] * 360) +
        "deg, var(--line) " + (st.zone[1] * 360) + "deg)";
      if (face) face.style.transform =
        "scale(" + (0.72 + st.value * 0.55).toFixed(3) + ")";
    } else if (kind === "pozo") {
      var water = q(".mg-water"), zone = q(".mg-zone");
      if (water) water.style.height = Math.round(st.value * 100) + "%";
      if (zone) {
        zone.style.bottom = Math.round(st.zone[0] * 100) + "%";
        zone.style.height =
          Math.round((st.zone[1] - st.zone[0]) * 100) + "%";
      }
    } else if (kind === "mercado" || kind === "plaza2") {
      var dots = qa(".mg-seq-dot");
      dots.forEach(function (dot, i) {
        var shown = st.phase === "show" && i <= st.showIdx &&
          i < st.sequence.length;
        var doneInput = st.phase === "input" && i < st.inputIdx;
        dot.textContent = shown ? SYMBOLS[st.sequence[i]]
          : doneInput ? "✓" : "·";
        dot.classList.toggle("mg-seq-on",
          st.phase === "show" && i === st.showIdx);
      });
    } else if (kind === "iglesia") {
      var candles = qa(".mg-candle");
      candles.forEach(function (candle, i) {
        var lit = st.phase === "show" && st.showIdx >= 0 &&
          st.showIdx < st.sequence.length &&
          st.sequence[st.showIdx] === i;
        var doneInput = st.phase === "input" &&
          st.sequence.slice(0, st.inputIdx).indexOf(i) >= 0;
        candle.classList.toggle("mg-lit", lit || doneInput);
      });
    } else if (kind === "plaza" || kind === "molino2") {
      qa(".mg-lantern").forEach(function (lantern, i) {
        lantern.classList.toggle("mg-lit", i === st.lit);
      });
    } else if (kind === "molino") {
      var blades = q(".mg-blades");
      if (blades) blades.style.transform =
        "rotate(" + st.angle.toFixed(1) + "deg)";
    } else if (kind === "caza" || kind === "pozo2" ||
               kind === "iglesia2") {
      var zoneEl = q(".mg-hunt-zone"), claw = q(".mg-hunt-claw");
      if (zoneEl) {
        zoneEl.style.left = (st.zone[0] * 100) + "%";
        zoneEl.style.width = ((st.zone[1] - st.zone[0]) * 100) + "%";
      }
      if (claw) claw.style.left = (st.pos * 100) + "%";
    }
  }

  function pointerAngle(event) {
    var wheel = active.container.querySelector(".mg-wheel");
    if (!wheel) return null;
    var rect = wheel.getBoundingClientRect();
    var x = event.clientX - (rect.left + rect.width / 2);
    var y = event.clientY - (rect.top + rect.height / 2);
    return Math.atan2(y, x) * 180 / Math.PI;
  }

  function bindPointer(container) {
    container.onpointerdown = function (event) {
      if (!active || active.state.done) return;
      if (active.cb.isPaused && active.cb.isPaused()) return;
      var el = event.target.closest ? event.target.closest("[data-mg]") : null;
      if (!el) return;
      event.preventDefault();
      var action = el.dataset.mg;
      if (action === "hold") active.state.holding = true;
      else if (action === "symbol") tapSymbol(Number(el.dataset.i));
      else if (action === "lantern") tapLantern(Number(el.dataset.i));
      else if (action === "strike") strike();
      else if (action === "wheel") {
        active.state.lastPointerAngle = pointerAngle(event);
        active.state.wheelMoved = 0;
        try { el.setPointerCapture(event.pointerId); } catch (e) {}
      }
      paint();
    };
    container.onpointermove = function (event) {
      if (!active || active.kind !== "molino" || active.state.done) return;
      if (active.state.lastPointerAngle == null) return;
      var angle = pointerAngle(event);
      if (angle == null) return;
      var delta = angle - active.state.lastPointerAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      active.state.lastPointerAngle = angle;
      active.state.angle += delta;
      active.state.total += delta;
      active.state.wheelMoved += Math.abs(delta);
      if (Math.abs(active.state.total) >= 1080) {
        finish(true, 1, "Grano molido. Tarea hecha.");
        return;
      }
      active.state.status = "Girando… " +
        Math.min(99, Math.floor(Math.abs(active.state.total) / 10.8)) + " %.";
      paint();
    };
    var release = function (event) {
      if (!active) return;
      if (active.kind === "molino" &&
          active.state.lastPointerAngle != null) {
        /* Toque sin arrastre: un empujón pequeño, para quien no
           puede arrastrar en círculo. */
        if ((active.state.wheelMoved || 0) < 6 && !active.state.done) {
          active.state.angle += 24;
          active.state.total += 24;
          if (Math.abs(active.state.total) >= 1080) {
            finish(true, 1, "Grano molido. Tarea hecha.");
          }
        }
        active.state.lastPointerAngle = null;
        paint();
        return;
      }
      releaseHold();
    };
    container.onpointerup = release;
    container.onpointercancel = release;
    container.onpointerleave = function () {
      if (active && active.kind !== "molino") releaseHold();
    };
    container.onkeydown = function (event) {
      if (!active || active.state.done) return;
      if (event.key !== " " && event.key !== "Enter") return;
      var el = event.target.closest ? event.target.closest("[data-mg]") : null;
      if (!el) return;
      event.preventDefault();
      if (el.dataset.mg === "hold") {
        if (!active.state.holding) active.state.holding = true;
        else releaseHold();
      } else if (el.dataset.mg === "strike") strike();
      else if (el.dataset.mg === "wheel") {
        active.state.angle += 45;
        active.state.total += 45;
        if (Math.abs(active.state.total) >= 1080)
          finish(true, 1, "Grano molido. Tarea hecha.");
        paint();
      }
    };
  }

  function ensureTicker() {
    if (ticker) return;
    var last = Date.now();
    ticker = setInterval(function () {
      var now = Date.now();
      var dt = Math.min(0.12, (now - last) / 1000);
      last = now;
      if (!active) return;
      if (active.cb.isPaused && active.cb.isPaused()) { paint(); return; }
      tickGame(dt);
    }, 50);
  }

  global.Lobo = global.Lobo || {};
  global.Lobo.minigames = {
    /* spec: {key, kind, title}; cb: {onDone, isPaused}.
       Si la clave es la misma, el juego continúa donde iba. */
    attach: function (container, spec, cb) {
      if (!container || !spec) return;
      if (!active || active.key !== spec.key) {
        active = {
          key: spec.key, kind: spec.kind, title: spec.title,
          cb: cb || {}, state: newState(spec.kind),
          container: null, els: {}, reported: false
        };
      } else {
        active.cb = cb || active.cb;
        active.title = spec.title;
      }
      ensureTicker();
      buildDom(container);
    },
    detach: function () { active = null; },
    isActive: function () { return !!active; }
  };
})(typeof window !== "undefined" ? window : globalThis);

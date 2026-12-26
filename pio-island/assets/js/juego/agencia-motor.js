"use strict";
/* Pio Island · motor de casos point and click de la Agencia
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Motor de casos point & click (v3.0.0) ----------
   Una escena tocable por caso, mochila de pistas y
   herramientas, y acertijos de varios tipos (elegir, repetir
   una secuencia, código de números, ordenar, ruedas y luces).
   El estado de la partida (caseRun) vive solo en memoria:
   salir del caso, cerrar la ventana o recargar lo descarta
   entero, sin guardar progreso. La recompensa se entrega una
   sola vez, al completar el caso por primera vez. */
var caseRun = null;
function missionById(id) {
  return AGENT_MISSIONS.filter(function (m) { return m.id === id; })[0] || null;
}
function missionIndex(id) {
  for (var i = 0; i < AGENT_MISSIONS.length; i++)
    if (AGENT_MISSIONS[i].id === id) return i;
  return -1;
}
/* Estado de un caso en la mesa: resuelto, bloqueado (falta el
   anterior) o el siguiente que te toca. Un solo sitio para la
   mesa, la vitrina y las vitrinas de la sala. */
function missionState(idx) {
  var mis = AGENT_MISSIONS[idx];
  var done = agentState.done.indexOf(mis.id) >= 0;
  var locked = !done && AGENT_MISSIONS.slice(0, idx).some(function (prev) {
    return agentState.done.indexOf(prev.id) < 0;
  });
  return { done: done, locked: locked, next: !done && !locked };
}
function nextMission() {
  for (var i = 0; i < AGENT_MISSIONS.length; i++)
    if (missionState(i).next) return AGENT_MISSIONS[i];
  return null;
}
function caseStars(mis) {
  var s = "";
  for (var i = 1; i <= 5; i++) s += i <= (mis.stars || 1) ? "⭐" : "☆";
  return s;
}
function startCase(id) {
  var mis = missionById(id);
  if (!mis || !agentState.agent) return;
  var st = missionState(missionIndex(id));
  if (st.locked) return;
  caseRun = {
    id: mis.id, replay: st.done, flags: {}, inv: [], selected: "",
    narration: mis.intro, hints: 0, solved: false,
    puzzle: "", pz: null, confirmExit: false
  };
  agencyMode = "case";
  sfx("sparkle");
  renderAgency();
  resetModalScroll("#agency");
}
function exitCase() {
  destroyCasePhaser();
  var wasSolved = caseRun && caseRun.solved;
  caseRun = null;
  agencyMode = "missions";
  renderAgency();
  resetModalScroll("#agency");
  if (!wasSolved)
    queueToast("star", "🚪 Caso abandonado",
      "Sin guardar el progreso: cuando vuelvas, el caso empezará de cero.", null);
}
function caseObjective(mis, run) {
  for (var i = 0; i < mis.objectives.length; i++)
    if (!run.flags[mis.objectives[i].flag]) return mis.objectives[i];
  return null;
}
function caseProgress(mis, run) {
  return mis.objectives.filter(function (o) {
    return run.flags[o.flag];
  }).length;
}
function caseGive(mis, run, itemId) {
  if (!itemId || run.inv.indexOf(itemId) >= 0) return false;
  run.inv.push(itemId);
  return true;
}
function caseSetFlag(mis, run, flag) {
  if (flag) run.flags[flag] = true;
}
function hotspotDone(mis, run, h) {
  if (h.puzzle && mis.puzzles[h.puzzle] &&
      run.flags[mis.puzzles[h.puzzle].flag]) return true;
  if (h.useFlag && run.flags[h.useFlag] && !h.puzzle) return true;
  if (h.gives && run.inv.indexOf(h.gives) >= 0) return true;
  if (h.flag && run.flags[h.flag] && !h.gives) return true;
  return false;
}
function hotspotReady(mis, run, h, objective) {
  if (!objective || hotspotDone(mis, run, h)) return false;
  if (h.flag === objective.flag || h.useFlag === objective.flag) return true;
  if (h.puzzle && mis.puzzles[h.puzzle] &&
      mis.puzzles[h.puzzle].flag === objective.flag) return true;
  if (h.gives && objective.flag === h.flag) return true;
  return false;
}
function renderAgencyCase(body) {
  var run = caseRun;
  var mis = run ? missionById(run.id) : null;
  if (!mis) { agencyMode = "missions"; renderAgency(); return; }
  var objective = caseObjective(mis, run);
  var doneCount = caseProgress(mis, run);
  /* Esqueleto persistente: la escena Phaser vive en su capa y
     no se destruye al tocar; solo se actualizan barra, libreta,
     mochila, objetos tocables y la hoja del acertijo. Todo
     cabe en la misma pantalla, sin scroll. */
  var layout = body.querySelector(".case-layout");
  if (!layout || layout.dataset.caseId !== mis.id) {
    destroyCasePhaser();
    body.innerHTML =
      '<div class="case-layout" data-case-id="' + mis.id + '">' +
      '<div class="case-topbar"></div>' +
      '<div class="case-main">' +
      '<div class="case-stage-wrap">' +
      '<div class="case-scene theme-' + mis.scene.theme +
      '" role="group" aria-label="Escena del caso: ' + mis.title + '"></div>' +
      "</div>" +
      '<aside class="case-panel">' +
      '<div class="case-narration" role="status" aria-live="polite"></div>' +
      '<div class="case-steps"></div>' +
      '<p class="case-using" hidden></p>' +
      "</aside></div>" +
      '<div class="case-inv"></div>' +
      '<div class="case-overlay" hidden></div>' +
      "</div>";
    layout = body.querySelector(".case-layout");
  }
  var topbar = layout.querySelector(".case-topbar");
  var sceneEl = layout.querySelector(".case-scene");
  var narrationEl = layout.querySelector(".case-narration");
  var stepsEl = layout.querySelector(".case-steps");
  var usingEl = layout.querySelector(".case-using");
  var invEl = layout.querySelector(".case-inv");
  var overlayEl = layout.querySelector(".case-overlay");
  /* Barra superior: dificultad, objetivo, progreso, pista, salir */
  if (run.confirmExit) {
    topbar.innerHTML =
      '<div class="case-exit-confirm" role="group" ' +
      'aria-label="Confirmar salir del caso" style="flex:1 1 100%">' +
      "<span>¿Salir? Se pierde el progreso del caso.</span>" +
      '<button type="button" id="caseExitYes">Sí, salir</button>' +
      '<button type="button" id="caseExitNo">Seguir jugando</button></div>';
  } else {
    topbar.innerHTML =
      '<span class="case-diff">Dificultad <span class="case-stars" ' +
      'aria-label="Dificultad ' + mis.stars + ' de 5">' + caseStars(mis) +
      "</span>" +
      (run.replay
        ? ' <span class="case-replay">Repetición · sin recompensa</span>'
        : "") + "</span>" +
      '<span class="case-objective"><span class="case-obj-text">🎯 ' +
      (run.solved ? "¡Caso resuelto, agente!"
        : objective ? objective.text : mis.title) + "</span>" +
      '<span class="case-dots" aria-label="Progreso: ' + doneCount +
      " de " + mis.objectives.length + ' pasos">' +
      mis.objectives.map(function (o) {
        return '<i class="' + (run.flags[o.flag] ? "on" : "") + '"></i>';
      }).join("") + "</span></span>" +
      (run.solved ? "" :
        '<button type="button" class="case-hint" id="caseHintBtn">💡 Pista</button>') +
      '<button type="button" class="case-exit" id="caseExitBtn">🚪 Salir</button>';
  }
  /* Escena: decoración y objetos tocables (Phaser dibuja encima
     la escena de verdad; estos botones dan el toque y el foco) */
  var sceneHTML = "";
  (mis.scene.deco || []).forEach(function (d) {
    sceneHTML += '<span class="case-deco" aria-hidden="true" style="left:' +
      d[1] + "%;top:" + d[2] + "%;font-size:" + d[3] + 'px">' + d[0] + "</span>";
  });
  mis.hotspots.forEach(function (h) {
    if (h.showWhen && !run.flags[h.showWhen]) return;
    if (h.hideWhen && run.flags[h.hideWhen]) return;
    var done = hotspotDone(mis, run, h);
    var ready = hotspotReady(mis, run, h, objective);
    var locked = (h.needFlag && !run.flags[h.needFlag]) ||
      (h.needItems && h.needItems.some(function (it) {
        return run.inv.indexOf(it) < 0;
      }));
    sceneHTML += '<button type="button" class="case-hotspot' +
      (done ? " done" : "") + (ready ? " ready" : "") +
      (locked && !done ? " locked" : "") + '" data-hotspot="' + h.id +
      '" style="left:' + h.x + "%;top:" + h.y + "%;--hs:" + (h.size || 56) +
      '" aria-label="' + h.label + (done ? " (ya examinado)" : "") + '">' +
      '<span class="case-hotspot-emo" aria-hidden="true">' + h.emo + "</span>" +
      '<span class="case-hotspot-label">' + h.label + "</span>" +
      (done ? '<span class="case-hotspot-check" aria-hidden="true">✓</span>'
        : locked ? '<span class="case-hotspot-check lock" aria-hidden="true">🔒</span>' : "") +
      "</button>";
  });
  var phaserLayer = sceneEl.querySelector(".case-phaser");
  sceneEl.innerHTML = sceneHTML;
  if (phaserLayer) sceneEl.insertBefore(phaserLayer, sceneEl.firstChild);
  /* Libreta de agente: narración y pasos del caso */
  narrationEl.innerHTML = run.narration;
  stepsEl.innerHTML = "<h3>📓 Libreta del agente</h3><ol>" +
    mis.objectives.map(function (o) {
      var done = !!run.flags[o.flag];
      var now = !done && objective && objective.flag === o.flag;
      return '<li class="' + (done ? "done" : now ? "now" : "") + '"><i>' +
        (done ? "✓" : now ? "›" : "·") + "</i><span>" + o.text +
        "</span></li>";
    }).join("") + "</ol>";
  if (run.selected && mis.items[run.selected]) {
    usingEl.hidden = false;
    usingEl.innerHTML = "Usando: <b>" + mis.items[run.selected].emo +
      " " + mis.items[run.selected].name +
      "</b> · toca dónde quieres usarlo (o tócalo otra vez para guardarlo).";
  } else {
    usingEl.hidden = true;
    usingEl.innerHTML = "";
  }
  /* Mochila abajo, siempre visible */
  var invHTML = '<span class="case-inv-title">🎒 Tu mochila</span>';
  if (!run.inv.length)
    invHTML += '<span class="case-inv-empty">Vacía: toca los objetos de la escena para recoger pistas y herramientas.</span>';
  run.inv.forEach(function (itemId) {
    var item = mis.items[itemId];
    if (!item) return;
    invHTML += '<button type="button" class="case-item' +
      (item.clue ? " clue" : "") +
      (run.selected === itemId ? " selected" : "") +
      '" data-item="' + itemId + '" aria-pressed="' +
      (run.selected === itemId) + '"><span aria-hidden="true">' + item.emo +
      "</span> " + item.name +
      (item.clue ? " <small>📓 pista</small>" : "") + "</button>";
  });
  invEl.innerHTML = invHTML;
  /* Acertijo o victoria: hoja sobre el caso, sin salir de pantalla */
  if (run.solved) {
    overlayEl.hidden = false;
    overlayEl.innerHTML = '<div class="case-sheet">' +
      caseVictoryHTML(mis, run) + "</div>";
  } else if (run.puzzle && mis.puzzles[run.puzzle]) {
    overlayEl.hidden = false;
    overlayEl.innerHTML = '<div class="case-sheet">' +
      casePuzzleHTML(mis, run, mis.puzzles[run.puzzle]) + "</div>";
  } else {
    overlayEl.hidden = true;
    overlayEl.innerHTML = "";
  }
  /* Phaser: monta o sincroniza la escena */
  mountCasePhaser(sceneEl, mis, run, objective);
  syncCasePhaser(mis, run, objective);
  /* Eventos */
  var exitBtn = layout.querySelector("#caseExitBtn");
  if (exitBtn) exitBtn.addEventListener("click", function () {
    if (run.solved) { exitCase(); return; }
    run.confirmExit = true;
    renderAgencyCase(body);
    var yes = layout.querySelector("#caseExitYes");
    if (yes) yes.focus();
  });
  var exitYes = layout.querySelector("#caseExitYes");
  var exitNo = layout.querySelector("#caseExitNo");
  if (exitYes) exitYes.addEventListener("click", exitCase);
  if (exitNo) exitNo.addEventListener("click", function () {
    run.confirmExit = false;
    renderAgencyCase(body);
  });
  var hintBtn = layout.querySelector("#caseHintBtn");
  if (hintBtn) hintBtn.addEventListener("click", function () {
    var obj = caseObjective(mis, run);
    if (!obj) return;
    run.hints++;
    run.narration = "💡 " + obj.hint;
    sfx("popSoft");
    renderAgencyCase(body);
  });
  layout.querySelectorAll("[data-hotspot]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      tapHotspot(mis, run, btn.dataset.hotspot, body);
    });
  });
  layout.querySelectorAll("[data-item]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      tapCaseItem(mis, run, btn.dataset.item, body);
    });
  });
  if (run.solved) {
    var backBtn = layout.querySelector("#caseBackBtn");
    var vitBtn = layout.querySelector("#caseVitrinaBtn");
    if (backBtn) backBtn.addEventListener("click", exitCase);
    if (vitBtn) vitBtn.addEventListener("click", function () {
      destroyCasePhaser();
      caseRun = null;
      agencyMode = "rewards";
      renderAgency();
      resetModalScroll("#agency");
    });
  } else if (run.puzzle && mis.puzzles[run.puzzle]) {
    bindCasePuzzle(mis, run, body);
  }
}
function caseVictoryHTML(mis, run) {
  var rewardName = (ACC_INFO[mis.reward] || {}).name || mis.reward;
  var stampDef2 = typeof stampDef === "function" ? stampDef(mis.stamp) : null;
  return '<div class="case-victory">' +
    '<div class="case-victory-thumb" aria-hidden="true">' +
    accThumbSVG(mis.reward) + "</div>" +
    "<b>🎉 ¡Caso resuelto!</b>" +
    "<span>" + mis.solve + "</span>" +
    (run.replay
      ? '<span class="case-victory-reward">Repetición completada: la recompensa ya era tuya ⭐</span>'
      : '<span class="case-victory-reward">🎁 ' + rewardName + " · +" +
        mis.maiz + " maíces" +
        (stampDef2 ? " · 🏅 Insignia «" + stampDef2.name + "»" : "") +
        "</span>") +
    (run.hints ? '<span class="case-victory-hints">Pistas usadas: ' +
      run.hints + "</span>" : "") +
    '<div class="case-victory-btns">' +
    '<button type="button" class="big-btn" id="caseBackBtn">📁 Volver a la mesa de misiones</button>' +
    '<button type="button" class="agency-rewards-btn" id="caseVitrinaBtn">🏆 Ver la vitrina de premios</button>' +
    "</div></div>";
}
function tapCaseItem(mis, run, itemId, body) {
  var item = mis.items[itemId];
  if (!item || run.solved) return;
  if (item.clue) {
    run.narration = "📓 <b>" + item.name + ":</b> " + item.desc;
    sfx("popSoft");
  } else if (run.selected === itemId) {
    run.selected = "";
    run.narration = "Guardas " + item.name + " en la mochila.";
  } else {
    run.selected = itemId;
    run.narration = item.emo + " <b>" + item.name + ".</b> " + item.desc +
      " Toca en la escena dónde quieres usarlo.";
    sfx("popSoft");
  }
  renderAgencyCase(body);
}
function tapHotspot(mis, run, hotspotId, body) {
  if (run.solved) return;
  run._tap = hotspotId;
  run._tapCount = (run._tapCount || 0) + 1;
  var h = mis.hotspots.filter(function (x) { return x.id === hotspotId; })[0];
  if (!h) return;
  run.confirmExit = false;
  var pz = h.puzzle ? mis.puzzles[h.puzzle] : null;
  var puzzleDone = pz && run.flags[pz.flag];
  /* Ya resuelto o ya recogido: solo reexaminar */
  if (puzzleDone || (h.useFlag && run.flags[h.useFlag] && !pz) ||
      (h.gives && run.inv.indexOf(h.gives) >= 0 && !h.useItem)) {
    run.narration = h.doneText || h.text || "";
    sfx("popSoft");
    renderAgencyCase(body);
    return;
  }
  /* Puertas cerradas: falta un paso anterior o un objeto */
  if (h.needFlag && !run.flags[h.needFlag]) {
    run.narration = h.lockedText || "Todavía no puedes hacer eso, agente.";
    sfx("popSoft");
    renderAgencyCase(body);
    return;
  }
  if (h.needItems && h.needItems.some(function (it) {
        return run.inv.indexOf(it) < 0;
      })) {
    run.narration = h.lockedText || "Te falta algo para esto, agente.";
    sfx("popSoft");
    renderAgencyCase(body);
    return;
  }
  /* Usar una herramienta de la mochila en este objeto */
  if (h.useItem && !(h.useFlag && run.flags[h.useFlag])) {
    var tool = mis.items[h.useItem];
    if (run.selected === h.useItem) {
      run.selected = "";
      if (h.consume) {
        var at = run.inv.indexOf(h.useItem);
        if (at >= 0) run.inv.splice(at, 1);
      }
      caseSetFlag(mis, run, h.useFlag);
      if (h.useGives) caseGive(mis, run, h.useGives);
      run.narration = h.useText || h.text || "";
      sfx("sparkle");
      spawnParticles(me, "✨", 6);
      if (pz && !puzzleDone) openCasePuzzle(mis, run, h.puzzle);
      checkCaseComplete(mis, run);
      renderAgencyCase(body);
      return;
    }
    if (run.selected) {
      run.narration = "«" + mis.items[run.selected].name +
        "» no parece servir aquí. Prueba con otra cosa de tu mochila, o tócalo otra vez para guardarlo.";
    } else if (run.inv.indexOf(h.useItem) >= 0) {
      run.narration = "Tienes " + tool.emo + " <b>" + tool.name +
        "</b> en tu mochila: selecciónalo abajo y luego toca aquí para usarlo.";
    } else {
      run.narration = h.lockedText || h.text || "";
    }
    sfx("popSoft");
    renderAgencyCase(body);
    return;
  }
  /* Acertijo asociado: se abre su panel */
  if (pz && !puzzleDone) {
    run.narration = h.text || run.narration;
    openCasePuzzle(mis, run, h.puzzle);
    sfx("popSoft");
    renderAgencyCase(body);
    return;
  }
  /* Examinar, hablar o recoger */
  run.narration = h.text || "";
  caseSetFlag(mis, run, h.flag);
  if (h.gives && caseGive(mis, run, h.gives)) {
    var got = mis.items[h.gives];
    run.narration += " 🎒 <b>Guardado en tu mochila:</b> " +
      got.emo + " " + got.name + ".";
    sfx("sparkle");
    spawnParticles(me, got.emo, 5);
  } else {
    sfx("popSoft");
  }
  checkCaseComplete(mis, run);
  renderAgencyCase(body);
}
function openCasePuzzle(mis, run, puzzleId) {
  var pz = mis.puzzles[puzzleId];
  run.puzzle = puzzleId;
  run.pz = {
    seqStep: 0, entry: "", orderStep: 0, msg: "",
    dials: (pz.dials || []).map(function (d) { return d.start; }),
    switches: (pz.target || []).map(function () { return 0; }),
    picked: {}
  };
}
function casePuzzleHTML(mis, run, pz) {
  var st = run.pz || {};
  var html = '<div class="case-puzzle"><div class="case-puzzle-head"><b>' +
    pz.title + '</b><button type="button" class="case-puzzle-close" ' +
    'id="casePuzzleClose">✕ Cerrar</button></div>' +
    '<p class="agency-q">' + pz.q + "</p>";
  if (pz.type === "choice") {
    html += '<div class="agency-opts">' + pz.opts.map(function (opt, i) {
      return '<button type="button" data-pz-opt="' + i + '">' + opt +
        "</button>";
    }).join("") + "</div>";
  } else if (pz.type === "sequence") {
    html += '<div class="agency-seq">' + pz.syms.map(function (sym) {
      return '<button type="button" data-pz-sym="' + sym +
        '" aria-label="Símbolo ' + sym + '">' + sym + "</button>";
    }).join("") + '</div><div class="agency-progress">' +
      pz.seq.map(function (_, i) {
        return '<i class="' + (i < (st.seqStep || 0) ? "on" : "") + '"></i>';
      }).join("") + "</div>";
  } else if (pz.type === "code") {
    html += '<div class="code-slots">' +
      pz.code.split("").map(function (_, i) {
        return '<div class="code-slot' +
          ((st.entry || "")[i] ? " filled" : "") + '">' +
          ((st.entry || "")[i] || "·") + "</div>";
      }).join("") + '</div><div class="code-pad case-code-pad">' +
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0"].map(
        function (d) {
          return '<button type="button" data-pz-digit="' + d +
            '" aria-label="' + (d === "⌫" ? "Borrar" : "Número " + d) +
            '">' + d + "</button>";
        }).join("") + "</div>";
  } else if (pz.type === "order") {
    html += '<div class="case-order">' + pz.items.map(function (item) {
      var pickedAt = pz.order.indexOf(item.id);
      var isPicked = st.picked && st.picked[item.id];
      return '<button type="button" class="case-order-item' +
        (isPicked ? " picked" : "") + '" data-pz-order="' + item.id +
        '" aria-label="' + item.label + '">' +
        '<span style="font-size:' + (item.size || 40) + 'px" aria-hidden="true">' +
        item.emo + "</span><small>" + item.label + "</small>" +
        (isPicked ? '<i aria-hidden="true">' + (pickedAt + 1) + "</i>" : "") +
        "</button>";
    }).join("") + "</div>";
  } else if (pz.type === "dials") {
    html += '<div class="case-dials">' + pz.dials.map(function (d, i) {
      var v = (st.dials || [])[i];
      var label = d.pad && v < 10 ? "0" + v : String(v);
      return '<div class="case-dial"><span>' + d.label + "</span>" +
        '<div class="case-dial-row">' +
        '<button type="button" data-pz-dial="' + i +
        '" data-dir="-1" aria-label="Bajar ' + d.label + '">−</button>' +
        "<b>" + label + "</b>" +
        '<button type="button" data-pz-dial="' + i +
        '" data-dir="1" aria-label="Subir ' + d.label + '">+</button>' +
        "</div></div>";
    }).join("") + '</div><button type="button" class="big-btn" ' +
      'id="casePuzzleTry">Probar</button>';
  } else if (pz.type === "switches") {
    html += '<div class="case-switches">' + pz.labels.map(function (label, i) {
      var on = (st.switches || [])[i];
      return '<button type="button" class="case-switch' + (on ? " on" : "") +
        '" data-pz-switch="' + i + '" aria-pressed="' + !!on + '">' +
        '<span aria-hidden="true">' + (on ? "💡" : "⚪") + "</span>" +
        "<small>" + label + "<br>" + (on ? "Encendida" : "Apagada") +
        "</small></button>";
    }).join("") + '</div><button type="button" class="big-btn" ' +
      'id="casePuzzleTry">Probar</button>';
  }
  html += '<p class="agency-msg" role="status" aria-live="polite">' +
    (st.msg || "") + "</p></div>";
  return html;
}
function bindCasePuzzle(mis, run, body) {
  var pz = mis.puzzles[run.puzzle];
  var st = run.pz;
  var closeBtn = $("#casePuzzleClose");
  if (closeBtn) closeBtn.addEventListener("click", function () {
    run.puzzle = "";
    run.pz = null;
    renderAgencyCase(body);
  });
  function wrong(msg) {
    st.msg = "💡 " + (msg || pz.hint);
    sfx("popSoft");
    renderAgencyCase(body);
  }
  body.querySelectorAll("[data-pz-opt]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (Number(btn.dataset.pzOpt) !== pz.ok) {
        btn.classList.add("wrong");
        wrong();
        return;
      }
      btn.classList.add("right");
      solveCasePuzzle(mis, run, pz, body);
    });
  });
  body.querySelectorAll("[data-pz-sym]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (btn.dataset.pzSym === pz.seq[st.seqStep]) {
        st.seqStep++;
        st.msg = "";
        sfx("sparkle");
        if (st.seqStep >= pz.seq.length) {
          solveCasePuzzle(mis, run, pz, body);
          return;
        }
      } else {
        st.seqStep = 0;
        wrong();
        return;
      }
      renderAgencyCase(body);
    });
  });
  body.querySelectorAll("[data-pz-digit]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var d = btn.dataset.pzDigit;
      if (d === "⌫") st.entry = st.entry.slice(0, -1);
      else if (st.entry.length < pz.code.length) st.entry += d;
      st.msg = "";
      sfx("popSoft");
      if (st.entry.length >= pz.code.length) {
        if (st.entry === pz.code) {
          solveCasePuzzle(mis, run, pz, body);
          return;
        }
        st.entry = "";
        wrong();
        return;
      }
      renderAgencyCase(body);
    });
  });
  body.querySelectorAll("[data-pz-order]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.dataset.pzOrder;
      if (st.picked[id]) return;
      if (id === pz.order[st.orderStep]) {
        st.picked[id] = true;
        st.orderStep++;
        st.msg = "";
        sfx("sparkle");
        if (st.orderStep >= pz.order.length) {
          solveCasePuzzle(mis, run, pz, body);
          return;
        }
      } else {
        st.picked = {};
        st.orderStep = 0;
        wrong();
        return;
      }
      renderAgencyCase(body);
    });
  });
  body.querySelectorAll("[data-pz-dial]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var i = Number(btn.dataset.pzDial);
      var d = pz.dials[i];
      var v = st.dials[i] + Number(btn.dataset.dir) * d.step;
      if (v > d.max) v = d.min;
      if (v < d.min) v = d.max;
      st.dials[i] = v;
      st.msg = "";
      sfx("popSoft");
      renderAgencyCase(body);
    });
  });
  body.querySelectorAll("[data-pz-switch]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var i = Number(btn.dataset.pzSwitch);
      st.switches[i] = st.switches[i] ? 0 : 1;
      st.msg = "";
      sfx("popSoft");
      renderAgencyCase(body);
    });
  });
  var tryBtn = $("#casePuzzleTry");
  if (tryBtn) tryBtn.addEventListener("click", function () {
    var ok = pz.type === "dials"
      ? pz.dials.every(function (d, i) { return st.dials[i] === d.target; })
      : pz.target.every(function (t, i) { return st.switches[i] === t; });
    if (ok) solveCasePuzzle(mis, run, pz, body);
    else wrong();
  });
}
function solveCasePuzzle(mis, run, pz, body) {
  caseSetFlag(mis, run, pz.flag);
  run.puzzle = "";
  run.pz = null;
  run.narration = "🎉 " + pz.success;
  if (pz.gives && caseGive(mis, run, pz.gives)) {
    var got = mis.items[pz.gives];
    run.narration += " 🎒 <b>Guardado en tu mochila:</b> " +
      got.emo + " " + got.name + ".";
  }
  sfx("sparkle");
  spawnParticles(me, "⭐", 7);
  checkCaseComplete(mis, run);
  renderAgencyCase(body);
}
function checkCaseComplete(mis, run) {
  if (run.solved || caseObjective(mis, run)) return;
  run.solved = true;
  run.puzzle = "";
  run.pz = null;
  run.selected = "";
  completeCase(mis, run.replay);
}
/* Recompensa del caso: solo la primera vez que se completa.
   Repetirlo es por diversión y no vuelve a pagar. */
function completeCase(mis, replay) {
  sfx("buy");
  spawnParticles(me, "🎉", 10);
  if (replay || agentState.done.indexOf(mis.id) >= 0) return;
  agentState.done.push(mis.id);
  agentState.points = clamp(agentState.points + 1, 1, 10);
  saveAgentState();
  maizTotal += mis.maiz;
  saveMaiz();
  updateCounters();
  gainXp(Math.min(80, Math.max(6, Math.round(mis.maiz / 2))));
  grantAgentItem(mis.reward);
  me.agentRank = agentRank();
  refreshAgentPin();
  netSendPresence();
  if (mis.stamp) grantStamp(mis.stamp);
  if (agentState.done.length === AGENT_MISSIONS.length)
    grantStamp("agente-legendario");
  refreshVitrinas();
  var rewardName = (ACC_INFO[mis.reward] || {}).name || mis.reward;
  queueToast("medal", "🎖️ ¡Caso resuelto! " + agentRankName(agentRank()),
    rewardName + " puesta y +" + mis.maiz + " maíces. Solo para agentes ⭐",
    "sparkle");
}
function openAgency(mode) {
  agencyMode = mode || "missions";
  if (agencyMode !== "case") caseRun = null;
  if (agencyMode === "code") {
    codeEntry = []; codeSolved = false; codeChecking = false;
    if (!agentState.codeStarted) {
      agentState.codeStarted = true;
      saveAgentState();
      updateCodeGlyphs();
    }
  }
  renderAgency();
  $("#agency").classList.add("show");
  resetModalScroll("#agency");
  $("#closeAgency").focus();
}
function closeAgency() {
  /* Cerrar la ventana también descarta el progreso del caso */
  destroyCasePhaser();
  caseRun = null;
  if (agencyMode === "case") agencyMode = "missions";
  $("#agency").classList.remove("show");
  $("#agency").classList.remove("case-mode");
  try { $("#world").focus({ preventScroll: true }); } catch (e) {}
}
function spawnBots() {
  BOT_DEFS.forEach(function (d, i) {
    var a = {
      id: "bot" + i, kind: "bot", name: d.name, color: d.color,
      accs: normalizeAccs(d.accs), acc: primaryAcc(d.accs), zone: d.zone,
      pet: d.pet || null, nest: null, nestHost: null,
      level: 3 + ((i * 7) % 38),
      social: botSocialProfile(d, i),
      x: rand(18, 82), y: rand(68, 90), tx: 0, ty: 0, facing: 1, walking: false, sitting: !!d.sitting, vel: 0, reactUntil: 0,
      bubbleUntil: 0, actionUntil: 0, nextThink: performance.now() + rand(800, 5000)
    };
    a.tx = a.x; a.ty = a.y;
    pushOutOfObstacles(a, a.zone);
    a.x = a.tx; a.y = a.ty;
    if (d.seat) {
      a.x = d.seat.x; a.y = d.seat.y; a.tx = a.x; a.ty = a.y;
      a.sitting = true; a.seatLift = d.seat.lift; a.dir = "front";
      /* Atado a su sofá: si el editor lo mueve, va con él */
      a.seatKey = d.seat.key || null;
    }
    actors[a.id] = a;
    createActorEl(a);
  });
  /* Muse espera en la Plaza central, a un lado del paso y
     lejos de bancos y del árbol, para que tocarlo sea fácil
     y no tape nada. No pasea ni cambia de sala. */
  var muse = {
    id: "muse", kind: "bot", muse: true, name: "Muse", color: "perla",
    accs: normalizeAccs({ head: "crown", body: "traje-noche",
      hands: "varita-magica", back: "alas-angel",
      feet: "zapatillas-doradas" }),
    acc: "crown", zone: "plaza", pet: null, nest: null, nestHost: null, level: 50,
    social: botSocialProfile({ name: "Muse" }, 99),
    x: 60.5, y: 89.5, tx: 60.5, ty: 89.5, facing: -1, dir: "front",
    walking: false, sitting: false, vel: 0, reactUntil: 0,
    bubbleUntil: 0, actionUntil: 0,
    nextThink: performance.now() + rand(2500, 6000)
  };
  actors[muse.id] = muse;
  createActorEl(muse);
  /* El Capitan Brisa solo esta en el Muelle cuando atraca el barco */
  var visitor = {
    id: "visitor", kind: "bot", visitor: true, name: "Capitán Brisa",
    color: "celeste",
    accs: normalizeAccs({ head: "cap", neck: "pajarita-azul",
      body: "camiseta-rayas", hands: "espada-pirata",
      feet: "botas-pirata" }),
    acc: "cap", zone: "muelle", pet: null, nest: null, nestHost: null, level: 34,
    social: botSocialProfile({ name: "Capitán Brisa" }, 98),
    /* En la pasarela de su barco, saludando a quien llega */
    x: 69, y: 71, tx: 69, ty: 71, facing: -1, dir: "front",
    walking: false, sitting: false, vel: 0, reactUntil: 0,
    bubbleUntil: 0, actionUntil: 0,
    nextThink: performance.now() + rand(3000, 7000)
  };
  actors[visitor.id] = visitor;
  createActorEl(visitor);
}
function botThink(a, now) {
  if (a.visitor) {
    a.nextThink = now + rand(7000, 13000);
    a.zone = "muelle"; a.dir = "front";
    /* En la pasarela de su barco, donde esté tras el editor */
    var capHome = me.zone === "muelle" && roomGeom &&
        typeof sceneInteractPoint === "function"
      ? sceneInteractPoint("boatBtn", 69, 71) : { x: 69, y: 71 };
    a.x = capHome.x; a.y = capHome.y;
    a.tx = capHome.x; a.ty = capHome.y;
    if (boatActive() && me.zone === "muelle" &&
        now > (a.bubbleUntil || 0) + 6000 && Math.random() < 0.6) {
      a.facing = me.x >= a.x ? 1 : -1;
      doAction(a, "wave", false);
      showBubble(a, pick([
        "⛵ ¡Ofertas del barco! Tócame",
        "🏖️ Traigo cosas de otros meses, ¡mira!",
        "🌽 Un 30% menos, solo hoy en mi barco"
      ]), 4200);
    }
    return;
  }
  if (a.muse) {
    /* Muse pasea por la Plaza central: camina un rato, se para,
       saluda de vez en cuando y nunca sale de la Plaza */
    var distM = Math.hypot((a.tx - a.x) / 90, (a.ty - a.y) / zoneSpan("plaza"));
    if (a.walking || distM > 0.03) { a.nextThink = now + 1200; return; }
    var rM = Math.random();
    if (rM < 0.62) {
      a.nextThink = now + rand(2600, 5200);
      a.tx = rand(16, 84); a.ty = rand(70, 92);
      pushOutOfObstacles(a, "plaza"); clampToZone(a);
    } else {
      a.nextThink = now + rand(6000, 11000);
      a.dir = "front";
      if (me.zone === "plaza" && now > (a.bubbleUntil || 0) + 8000 &&
          Math.random() < 0.55) {
        a.facing = me.x >= a.x ? 1 : -1;
        doAction(a, "wave", false);
        showBubble(a, pick([
          "\u2728 \u00a1Hola! T\u00f3came y te doy un consejo",
          "\ud83d\udca1 \u00bfUn truquito de la isla? T\u00f3came",
          "\ud83d\udc23 Soy Muse. T\u00f3came y te cuento un secreto"
        ]), 4200);
      }
    }
    return;
  }
  /* De camino a un asiento: que llegue y se siente */
  if (a.seatTarget) { a.nextThink = now + 1400; return; }
  a.nextThink = now + rand(3500, 9000);
  var r = Math.random();
  if (a.sitting && r < 0.6) {
    a.sitting = false; a.seatLift = 0; a.seatKey = null; return;
  }
  if (r < 0.55) { /* pasear */
    a.sitting = false; a.seatLift = 0; a.seatKey = null;
    var z = ZONES[a.zone];
    a.tx = rand(10, 90); a.ty = rand(z.minY + 8, 92);
    pushOutOfObstacles(a, a.zone);
  } else if (r < 0.72) {
    showBubble(a, pick(BOT_PHRASES));
  } else if (r < 0.82) {
    doAction(a, pick(["wave", "dance", "laugh", "heart"]), false);
  } else if (r < 0.9) {
    /* Sentarse: si hay un banco, sofá o puff libre en esta
       sala —también movido o añadido con el editor—, camina
       hasta él y se sienta encima con las patitas; si no,
       en el suelo donde esté. */
    var botSpot = null;
    if (a.zone === me.zone && roomGeom &&
        typeof allSeatSpots === "function" && Math.random() < 0.8) {
      var free = allSeatSpots().filter(function (sp) {
        return !seatOccupied(sp, a);
      }).sort(function (p1, p2) {
        return Math.hypot(p1.x - a.x, (p1.y - a.y) * 2) -
          Math.hypot(p2.x - a.x, (p2.y - a.y) * 2);
      });
      if (free.length)
        botSpot = free[Math.floor(Math.random() *
          Math.min(4, free.length))];
    }
    if (botSpot) {
      a.sitting = false; a.seatLift = 0; a.seatKey = null;
      a.seatTarget = { x: botSpot.x, y: botSpot.y,
        lift: botSpot.lift, key: botSpot.key || "",
        zone: a.zone, at: now };
      a.tx = botSpot.x; a.ty = botSpot.y;
      clampToZone(a);
    } else {
      a.sitting = true; a.seatLift = 0; a.seatKey = null;
      a.tx = a.x; a.ty = a.y; a.dir = "front";
    }
  } else { /* cambiar de zona de vez en cuando */
    var zones = ["parque", "tiovivo", "plaza", "tiendas", "cafe", "pista", "disco", "faro", "montana", "granja", "bosque", "biblioteca", "circuito", "tienda", "mascotasInt", "playa", "muelle"]; /* los bots no entran en tu nido */
    a.zone = pick(zones);
    a.x = rand(20, 80); a.y = rand(72, 90); a.tx = a.x; a.ty = a.y; a.sitting = false; a.seatLift = 0; a.seatKey = null; a.seatTarget = null;
    clampToZone(a); pushOutOfObstacles(a, a.zone); clampToZone(a);
    a.x = a.tx; a.y = a.ty;
  }
}


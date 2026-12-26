"use strict";
/* Pio Island · panel del editor de escenas
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Panel del editor ---------- */
var sceneEditorOpen = false, sceneEditorZone = "plaza",
  sceneEditorTab = "mover", sceneEditorSel = "", sceneDrag = null,
  sceneEditorFilter = "todo", sceneEditorAddCat = "todo",
  sceneEdListOpen = false, sceneLastRemovedAdded = null;
function sceneEditorMsg(text) {
  var m = document.getElementById("sceneEdMsg");
  if (m) m.textContent = text || "";
}
function sceneEditorNote() {
  var note = document.getElementById("sceneEdNote");
  if (!note) return;
  var name = ZONE_LABEL[sceneEditorZone] || sceneEditorZone;
  note.textContent = sceneEditorZone === me.zone
    ? "🛡️ " + name + " · toca una pieza de la sala y arrástrala."
    : "🛡️ Editando " + name + " · se verá cuando vayas allí.";
}
function sceneEditorRoomChanged(zoneId) {
  if (sceneEditorOpen) {
    sceneEditorNote();
    refreshSceneSelectionVisuals();
  }
}
function refreshSceneRoom() {
  if (sceneEditorZone === me.zone && roomGeom) layoutRoom(me.zone);
  sceneEditorNote();
  refreshSceneSelectionVisuals();
}
function sceneOptBtn(sel, inner, label, onPick) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = "scene-ed-opt" + (sel ? " sel" : "");
  b.setAttribute("aria-pressed", String(!!sel));
  b.innerHTML = inner + "<span>" + label + "</span>";
  b.addEventListener("click", onPick);
  return b;
}
function sceneChip(label, sel, onPick) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = "scene-ed-chip" + (sel ? " sel" : "");
  b.setAttribute("aria-pressed", String(!!sel));
  b.textContent = label;
  b.addEventListener("click", onPick);
  return b;
}
function sceneSectionTitle(body, text) {
  var h = document.createElement("h3");
  h.className = "scene-ed-section";
  h.textContent = text;
  body.appendChild(h);
  return h;
}
function sceneHelp(body, text) {
  var p = document.createElement("p");
  p.className = "scene-ed-help";
  p.textContent = text;
  body.appendChild(p);
  return p;
}
function sceneResetRow(body) {
  var row = document.createElement("div");
  row.className = "scene-ed-row";
  var name = ZONE_LABEL[sceneEditorZone] || sceneEditorZone;
  var one = document.createElement("button");
  one.type = "button"; one.className = "scene-ed-btn plain";
  one.textContent = "↩️ Restablecer " + name;
  one.addEventListener("click", function () {
    if (!one.dataset.armed) {
      one.dataset.armed = "1";
      one.textContent = "¿Seguro? Toca otra vez";
      setTimeout(function () {
        delete one.dataset.armed;
        one.textContent = "↩️ Restablecer " + name;
      }, 3200);
      return;
    }
    delete sceneEditorState.zones[sceneEditorZone];
    sceneEditorSel = "";
    saveSceneEditor();
    refreshSceneRoom();
    renderSceneEditor();
    sceneEditorMsg(name + " ha vuelto a como era. ✨");
    sfx("pop");
  });
  var all = document.createElement("button");
  all.type = "button"; all.className = "scene-ed-btn danger";
  all.textContent = "Restablecer todo";
  all.addEventListener("click", function () {
    if (!all.dataset.armed) {
      all.dataset.armed = "1";
      all.textContent = "¿Seguro? Toca otra vez";
      setTimeout(function () {
        delete all.dataset.armed;
        all.textContent = "Restablecer todo";
      }, 3200);
      return;
    }
    sceneEditorState.zones = {};
    sceneEditorSel = "";
    saveSceneEditor();
    refreshSceneRoom();
    renderSceneEditor();
    sceneEditorMsg("Toda la isla ha vuelto a como era. ✨");
    sfx("pop");
  });
  row.appendChild(one);
  row.appendChild(all);
  body.appendChild(row);
}
/* Todo lo seleccionable de una sala: cada elemento del dibujo
   por separado (cielo, fondo, detalles, paredes, decoración),
   la superficie del suelo, edificios, carteles, muebles que ya
   trae la sala y piezas añadidas. Los eliminados van al final,
   en su grupo, para poder restaurarlos. */
function sceneEditorTargets(zoneId) {
  var out = [
    { sel: "transform:layer:floor", name: "🧱 Superficie del suelo",
      group: "🧱 Suelo" }
  ];
  var pieceCounts = {};
  getScenePieceRegistry(zoneId).forEach(function (p) {
    pieceCounts[p.name] = (pieceCounts[p.name] || 0) + 1;
    out.push({ sel: "transform:" + p.key, name: p.name,
      group: p.group, countKey: "piece:" + p.name });
  });
  out.forEach(function (t) {
    if (t.countKey && t.countKey.indexOf("piece:") === 0)
      t.pieceTotal = pieceCounts[t.name];
  });
  (SCENE_BUILDINGS[zoneId] || []).forEach(function (b) {
    out.push({ sel: "transform:" + b.key, name: b.name, group: "Edificios" });
  });
  sceneSignList(zoneId).forEach(function (sg) {
    out.push({ sel: "transform:" + sg.key, name: sg.name,
      group: "Carteles de lugares" });
  });
  var counts = {};
  Object.keys(pieceCounts).forEach(function (n) {
    counts["piece:" + n] = pieceCounts[n];
  });
  function pushFurn(key, name, group) {
    counts[name] = (counts[name] || 0) + 1;
    out.push({ sel: "transform:" + key, name: name,
      group: group || "Objetos que ya trae la sala", countKey: name });
  }
  if (zoneId === "nido") {
    currentNestData().placed.forEach(function (pl, idx) {
      var item = nestItem(pl.id);
      if (item) pushFurn("nest:" + idx + ":" + item.id,
        item.name || "Mueble del nido");
    });
  } else if (zoneId === "jardin") {
    GARDEN_PLOT_UV.forEach(function (uv, i) {
      pushFurn("garden-plot:" + i, "Bancal " + (i + 1));
    });
    currentGardenData().placed.forEach(function (id) {
      var item = gardenItem(id);
      if (item) pushFurn("garden:" + id, item.name || "Objeto del jardín");
    });
  } else {
    (FURNITURE_BY_ZONE[zoneId] || []).forEach(function (f, idx) {
      var kind = (f.svg && f.svg.name) || "";
      var signText = f.svg && f.svg.signText;
      var isSign = !!signText || f.cls === "game-sign" ||
        kind === "furnMemorySign" || kind === "furnDanceSign" ||
        kind === "furnCornPatch" || kind === "furnBookStand";
      if (isSign) {
        var signName = signText ? "🪧 Cartel " + signText
          : kind === "furnCornPatch" ? "🪧 Cartel MAÍZ"
          : kind === "furnBookStand" ? "🪧 Cartel CUENTOS"
          : "🪧 " + (SCENE_FURN_LABELS[kind] || "Cartel");
        pushFurn(sceneFurnitureKey(idx, f), signName,
          "Carteles de lugares");
      } else {
        pushFurn(sceneFurnitureKey(idx, f),
          SCENE_FURN_LABELS[kind] || "Objeto");
      }
    });
  }
  var seen = {};
  out.forEach(function (t) {
    if (t.countKey && counts[t.countKey] > 1) {
      seen[t.countKey] = (seen[t.countKey] || 0) + 1;
      t.name += " " + seen[t.countKey];
    }
    delete t.countKey;
    delete t.pieceTotal;
  });
  /* Eliminados: fuera de su grupo, juntos al final de la lista
     de elementos originales (antes de respawns y añadidos). */
  var visible = [], removed = [];
  out.forEach(function (t) {
    var key = t.sel.slice("transform:".length);
    if (sceneHidden(zoneId, key)) {
      t.hidden = true;
      t.group = "🗑️ Eliminados (toca para restaurar)";
      removed.push(t);
    } else visible.push(t);
  });
  out = visible.concat(removed);
  sceneRespawnList(zoneId).forEach(function (r) {
    out.push({ sel: "respawn:" + r.key, name: r.name,
      group: "Respawns (llegadas a esta sala)" });
  });
  var d = sceneZoneData(zoneId);
  if (d) d.objects.forEach(function (obj) {
    var def = sceneObjDef(obj.kind);
    if (def) out.push({ sel: "added:" + obj.id,
      name: "➕ " + def.name, group: "Añadido por ti" });
  });
  return out;
}
function sceneTargetName(sel, zoneId) {
  var found = "";
  sceneEditorTargets(zoneId || sceneEditorZone).forEach(function (t) {
    if (t.sel === sel) found = t.name;
  });
  return found || "Elemento";
}
function sceneSelectedObject() {
  if (sceneEditorSel.indexOf("added:") !== 0) return null;
  var id = sceneEditorSel.slice("added:".length);
  var d = sceneZoneData(sceneEditorZone), found = null;
  if (d) d.objects.forEach(function (o) { if (o.id === id) found = o; });
  return found;
}
function sceneSelectedTransform(create) {
  if (sceneEditorSel.indexOf("transform:") !== 0) return null;
  var key = sceneEditorSel.slice("transform:".length);
  return create ? ensureSceneTransform(sceneEditorZone, key)
    : sceneTransformFor(sceneEditorZone, key) ||
      { dx: 0, dy: 0, s: 1, rot: 0, flip: false };
}
function sceneSelectedElement() {
  if (!sceneEditorSel || sceneEditorZone !== me.zone) return null;
  if (sceneEditorSel.indexOf("added:") === 0)
    return document.querySelector('.scene-obj[data-scene-obj="' +
      sceneEditorSel.slice("added:".length) + '"]');
  if (sceneEditorSel.indexOf("respawn:") === 0)
    return document.querySelector('.scene-respawn-marker[data-respawn="' +
      sceneEditorSel.slice("respawn:".length) + '"]');
  var key = sceneEditorSel.slice("transform:".length);
  if (key.indexOf("sign:") === 0) {
    var def = sceneSignDef(sceneEditorZone, key);
    if (def && def.html) return document.querySelector(def.html);
    return document.querySelector('#scenery [data-scene-sign="' +
      key + '"]');
  }
  if (key.indexOf("layer:") === 0)
    return document.querySelector('#scenery [data-scene-layer="' +
      key.slice("layer:".length) + '"]');
  if (key.indexOf("building:") === 0)
    return document.querySelector('#scenery [data-scene-building="' +
      key + '"]');
  if (key.indexOf("piece:") === 0)
    return document.querySelector('#scenery [data-scene-piece="' +
      key + '"]');
  return document.querySelector('.furniture[data-scene-furn="' + key + '"]');
}
function updateSceneSelectionBox() {
  var box = document.getElementById("sceneSelectionBox");
  var stage = document.getElementById("stage");
  if (!box || !stage) return;
  var el = sceneEditorOpen && sceneEditorActive()
    ? sceneSelectedElement() : null;
  if (!el) {
    box.classList.remove("show");
    return;
  }
  var sr = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
  if (!r.width || !r.height) {
    box.classList.remove("show");
    return;
  }
  var left = clamp(r.left - sr.left - 4, 3, Math.max(3, sr.width - 24));
  var top = clamp(r.top - sr.top - 4, 3, Math.max(3, sr.height - 24));
  var right = clamp(r.right - sr.left + 4, left + 20, sr.width - 3);
  var bottom = clamp(r.bottom - sr.top + 4, top + 20, sr.height - 3);
  box.style.left = left + "px";
  box.style.top = top + "px";
  box.style.width = (right - left) + "px";
  box.style.height = (bottom - top) + "px";
  document.getElementById("sceneSelectionLabel").textContent =
    sceneTargetName(sceneEditorSel, sceneEditorZone);
  box.classList.add("show");
}
function refreshSceneSelectionVisuals() {
  document.querySelectorAll(".furniture.scene-selected").forEach(function (el) {
    el.classList.remove("scene-selected");
  });
  document.querySelectorAll(".scene-obj.selected").forEach(function (el) {
    el.classList.remove("selected");
  });
  var el = sceneEditorOpen && sceneEditorActive()
    ? sceneSelectedElement() : null;
  if (el && el.classList.contains("scene-obj")) el.classList.add("selected");
  if (el && el.classList.contains("furniture"))
    el.classList.add("scene-selected");
  if (typeof buildSceneRespawnMarkers === "function")
    buildSceneRespawnMarkers();
  updateSceneSelectionBox();
}
function selectSceneTarget(sel, render) {
  sceneEditorSel = sel || "";
  sceneEdListOpen = false;
  refreshSceneSelectionVisuals();
  if (render) renderSceneEditor("sel");
}
function applySceneSelectionLive() {
  if (sceneEditorZone !== me.zone || !roomGeom) return;
  if (sceneEditorSel.indexOf("respawn:") === 0) {
    var pt = sceneRespawnPoint(me.zone,
      sceneEditorSel.slice("respawn:".length));
    positionSceneRespawnMarker(sceneSelectedElement(), pt);
    updateSceneSelectionBox();
    return;
  }
  var obj = sceneSelectedObject();
  if (obj) {
    var objEl = sceneSelectedElement();
    if (objEl) positionSceneObj(objEl, obj);
    if (typeof syncSeatedActorsToSeats === "function")
      syncSeatedActorsToSeats();
    if (typeof syncSceneInteractButtons === "function")
      syncSceneInteractButtons(me.zone);
    updateSceneSelectionBox();
    return;
  }
  if (sceneEditorSel.indexOf("transform:") !== 0) return;
  var key = sceneEditorSel.slice("transform:".length);
  var t = sceneTransformFor(sceneEditorZone, key);
  var el = sceneSelectedElement();
  if (key.indexOf("layer:") === 0 && el) {
    if (t) {
      var c = sceneLayerCenter(key);
      el.setAttribute("transform", sceneSvgTransformValue(t, c.x, c.y));
    } else el.removeAttribute("transform");
  } else if (key.indexOf("sign:") === 0 && el) {
    var sdef = sceneSignDef(sceneEditorZone, key);
    if (sdef && sdef.html) applySceneHtmlSigns(me.zone);
    else if (t) el.setAttribute("transform", sceneSvgTransformValue(t,
      Number(el.dataset.cx) || roomGeom.w / 2,
      Number(el.dataset.cy) || roomGeom.h / 2));
    else el.removeAttribute("transform");
  } else if ((key.indexOf("building:") === 0 ||
      key.indexOf("piece:") === 0) && el) {
    if (t) el.setAttribute("transform", sceneSvgTransformValue(t,
      Number(el.dataset.cx) || roomGeom.w / 2,
      Number(el.dataset.cy) || roomGeom.h / 2));
    else el.removeAttribute("transform");
  } else if (el) {
    applySceneFurnitureEl(el, me.zone);
  }
  /* Moviendo un banco con alguien sentado, va con su asiento;
     y la zona tocable, el destino y el efecto de cualquier
     objeto interactuable van con él en vivo */
  if (typeof syncSeatedActorsToSeats === "function")
    syncSeatedActorsToSeats();
  if (typeof syncSceneInteractButtons === "function")
    syncSceneInteractButtons(me.zone);
  updateSceneSelectionBox();
}
function cycleSceneSel(dir) {
  var targets = sceneEditorTargets(sceneEditorZone);
  if (!targets.length) return;
  var idx = -1;
  targets.forEach(function (t, i) {
    if (t.sel === sceneEditorSel) idx = i;
  });
  idx = (idx + dir + targets.length) % targets.length;
  selectSceneTarget(targets[idx].sel, true);
  sfx("pop");
}
function renderSceneSelectionControls(body) {
  if (!sceneEditorSel) return null;
  var obj = sceneSelectedObject();
  var trans = obj ? null : sceneSelectedTransform(false);
  if (!obj && !trans) return null;
  var box = document.createElement("div");
  box.className = "scene-ed-sel";
  var title = document.createElement("b");
  title.textContent = "✏️ " + sceneTargetName(sceneEditorSel, sceneEditorZone);
  box.appendChild(title);
  function edBtn(label, fn, cls, aria) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "scene-ed-btn plain" + (cls ? " " + cls : "");
    b.textContent = label;
    if (aria) b.setAttribute("aria-label", aria);
    b.addEventListener("click", fn);
    box.appendChild(b);
    return b;
  }
  edBtn("◀", function () { cycleSceneSel(-1); }, "", "Elemento anterior");
  edBtn("▶", function () { cycleSceneSel(1); }, "", "Elemento siguiente");
  if (sceneEditorSel.indexOf("respawn:") === 0) {
    var rkey = sceneEditorSel.slice("respawn:".length);
    var rpt = sceneRespawnPoint(sceneEditorZone, rkey);
    var rhelp = document.createElement("p");
    rhelp.className = "scene-ed-help";
    rhelp.textContent = "Arrastra el marcador 📍 en el suelo o usa las " +
      "flechas. Al entrar o salir por ahí, tu pollito aparecerá en " +
      "ese punto en tu dispositivo (y para todos si la escena se deja fija).";
    box.appendChild(rhelp);
    function moveRespawn(dx, dy) {
      var cur = sceneRespawnPoint(sceneEditorZone, rkey);
      if (!cur) return;
      var minY = (typeof ZONES !== "undefined" &&
        ZONES[sceneEditorZone]) ? ZONES[sceneEditorZone].minY : 56;
      var d = ensureSceneZone(sceneEditorZone);
      d.respawns[rkey] = {
        x: clamp(cur.x + dx, 5, 95),
        y: clamp(cur.y + dy, minY, 94)
      };
      saveSceneEditor();
      buildSceneRespawnMarkers();
      applySceneSelectionLive();
    }
    var rnudge = document.createElement("span");
    rnudge.className = "scene-ed-nudge";
    [["←", -2, 0, "Respawn a la izquierda"],
     ["↑", 0, -2, "Respawn hacia el fondo"],
     ["↓", 0, 2, "Respawn hacia delante"],
     ["→", 2, 0, "Respawn a la derecha"]].forEach(function (n) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "scene-ed-btn plain";
      b.textContent = n[0];
      b.setAttribute("aria-label", n[3]);
      b.addEventListener("click", function () {
        moveRespawn(n[1], n[2]);
        sfx("pop");
      });
      rnudge.appendChild(b);
    });
    box.appendChild(rnudge);
    edBtn("🐣 Probar llegada", function () {
      var cur = sceneRespawnPoint(sceneEditorZone, rkey);
      if (!cur || sceneEditorZone !== me.zone) {
        sceneEditorMsg("Ve a " +
          (ZONE_LABEL[sceneEditorZone] || sceneEditorZone) +
          " para probar esta llegada.");
        return;
      }
      me.x = cur.x; me.y = cur.y; me.tx = cur.x; me.ty = cur.y;
      me.sitting = false; me.seatTarget = null;
      clampToZone(me);
      netSendPresence();
      sceneEditorMsg("Ahí aparecerás al llegar. 🐣");
      sfx("pop");
    });
    edBtn("↩️ Restablecer respawn", function () {
      var d = ensureSceneZone(sceneEditorZone);
      delete d.respawns[rkey];
      saveSceneEditor();
      buildSceneRespawnMarkers();
      applySceneSelectionLive();
      renderSceneEditor();
      sceneEditorMsg("Respawn restablecido. ✨");
      sfx("pop");
    });
    body.appendChild(box);
    return box;
  }
  function slider(label, min, max, step, value, format, onInput) {
    var lab = document.createElement("label");
    var name = document.createElement("span");
    name.textContent = label + " " + format(value);
    var range = document.createElement("input");
    range.type = "range";
    range.min = String(min); range.max = String(max);
    range.step = String(step); range.value = String(value);
    range.setAttribute("aria-label", label + " del elemento elegido");
    range.addEventListener("input", function () {
      var v = Number(range.value);
      name.textContent = label + " " + format(v);
      onInput(v);
    });
    lab.appendChild(name);
    lab.appendChild(range);
    box.appendChild(lab);
  }
  slider("Tamaño", obj ? 0.35 : 0.45, obj ? 2.4 : 2.2, 0.05,
    obj ? obj.s : trans.s,
    function (v) { return Math.round(v * 100) + "%"; },
    function (v) {
      if (obj) obj.s = clamp(v, 0.35, 2.4);
      else sceneSelectedTransform(true).s = clamp(v, 0.45, 2.2);
      saveSceneEditor();
      applySceneSelectionLive();
    });
  slider("Giro", -60, 60, 1, obj ? (obj.rot || 0) : trans.rot,
    function (v) { return Math.round(v) + "°"; },
    function (v) {
      if (obj) obj.rot = clamp(v, -60, 60);
      else sceneSelectedTransform(true).rot = clamp(v, -60, 60);
      saveSceneEditor();
      applySceneSelectionLive();
    });
  edBtn("↔️ Voltear", function () {
    if (obj) obj.flip = !obj.flip;
    else {
      var t = sceneSelectedTransform(true);
      t.flip = !t.flip;
    }
    saveSceneEditor();
    applySceneSelectionLive();
    sfx("pop");
  });
  if (!obj && sceneEditorSel.indexOf("transform:sign:") === 0) {
    var signKey = sceneEditorSel.slice("transform:".length);
    var signDef = sceneSignDef(sceneEditorZone, signKey);
    if (signDef) {
      var textRow = document.createElement("label");
      textRow.className = "scene-ed-sign-text";
      var textName = document.createElement("span");
      textName.textContent = "Texto";
      var textInput = document.createElement("input");
      textInput.type = "text";
      textInput.maxLength = 28;
      textInput.setAttribute("aria-label", "Texto del cartel");
      var curData = sceneZoneData(sceneEditorZone);
      textInput.value = (curData && curData.signTexts &&
        curData.signTexts[signKey]) || signDef.text || "";
      textInput.addEventListener("change", function () {
        var d = ensureSceneZone(sceneEditorZone);
        var val = textInput.value.trim().slice(0, 28);
        if (!val || val === signDef.text) delete d.signTexts[signKey];
        else d.signTexts[signKey] = val;
        saveSceneEditor();
        refreshSceneRoom();
        if (sceneEditorZone === me.zone)
          applySceneHtmlSignTexts(me.zone);
        renderSceneEditor();
        sceneEditorMsg("Cartel actualizado. 🪧");
        sfx("pop");
      });
      textRow.appendChild(textName);
      textRow.appendChild(textInput);
      box.appendChild(textRow);
    }
  }
  var nudge = document.createElement("span");
  nudge.className = "scene-ed-nudge";
  [["←", -1, 0, "Mover a la izquierda"], ["↑", 0, -1, "Mover arriba"],
   ["↓", 0, 1, "Mover abajo"], ["→", 1, 0, "Mover a la derecha"]]
  .forEach(function (n) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "scene-ed-btn plain";
    b.textContent = n[0];
    b.setAttribute("aria-label", n[3]);
    b.addEventListener("click", function () {
      if (obj) {
        obj.u = clamp(obj.u + n[1] * 0.018, -0.08, 1.08);
        obj.v = clamp(obj.v + n[2] * 0.018, -0.04, 1.04);
      } else {
        var t = sceneSelectedTransform(true);
        t.dx = clamp(t.dx + n[1] * 0.012, -0.45, 0.45);
        t.dy = clamp(t.dy + n[2] * 0.012, -0.45, 0.45);
      }
      saveSceneEditor();
      applySceneSelectionLive();
      sfx("pop");
    });
    nudge.appendChild(b);
  });
  box.appendChild(nudge);
  edBtn("↩️ Restablecer elemento", function () {
    if (obj) {
      obj.s = 1; obj.rot = 0; obj.flip = false;
    } else {
      var d = ensureSceneZone(sceneEditorZone);
      var resetKey = sceneEditorSel.slice("transform:".length);
      delete d.transforms[resetKey];
      if (d.signTexts) delete d.signTexts[resetKey];
      if (d.hidden) delete d.hidden[resetKey];
    }
    saveSceneEditor();
    refreshSceneRoom();
    renderSceneEditor();
    sceneEditorMsg("Elemento restablecido. ✨");
    sfx("pop");
  });
  if (!obj) {
    var selKey = sceneEditorSel.slice("transform:".length);
    if (sceneHidden(sceneEditorZone, selKey)) {
      var goneNote = document.createElement("p");
      goneNote.className = "scene-ed-help";
      goneNote.textContent = "🗑️ Este elemento está eliminado " +
        "(oculto en tu dispositivo).";
      box.appendChild(goneNote);
      edBtn("↩️ Restaurar elemento", function () {
        setSceneHidden(sceneEditorZone, selKey, false);
        refreshSceneRoom();
        renderSceneEditor();
        sceneEditorMsg("Elemento restaurado. ✨");
        sfx("pop");
      });
    } else {
      edBtn("🗑️ Eliminar elemento", function () {
        setSceneHidden(sceneEditorZone, selKey, true);
        refreshSceneRoom();
        renderSceneEditor();
        sceneEditorMsg("Eliminado en tu dispositivo, con su " +
          "interacción: si era una puerta, un cartel de juego " +
          "o un puesto, ya no se puede tocar en el sitio viejo. " +
          "Restáuralo aquí o en 🗑️ Eliminados.");
        sfx("pop");
      }, "danger");
    }
  }
  if (obj) {
    edBtn("⧉ Duplicar", function () {
      var d = ensureSceneZone(sceneEditorZone);
      if (d.objects.length >= SCENE_OBJ_MAX) {
        sceneEditorMsg("Ya hay " + SCENE_OBJ_MAX + " piezas añadidas en esta sala.");
        return;
      }
      var copy = {
        id: "o" + Date.now().toString(36) +
          Math.floor(Math.random() * 999),
        kind: obj.kind,
        u: clamp(obj.u + 0.07, -0.08, 1.08),
        v: clamp(obj.v + 0.04, -0.04, 1.04),
        s: obj.s, rot: obj.rot || 0, flip: obj.flip
      };
      d.objects.push(copy);
      sceneEditorSel = "added:" + copy.id;
      saveSceneEditor();
      refreshSceneRoom();
      renderSceneEditor();
      sfx("pop");
    });
    edBtn("🗑️ Quitar", function () {
      var d = ensureSceneZone(sceneEditorZone);
      sceneLastRemovedAdded = { zone: sceneEditorZone,
        obj: JSON.parse(JSON.stringify(obj)) };
      d.objects = d.objects.filter(function (o) { return o.id !== obj.id; });
      sceneEditorSel = "";
      saveSceneEditor();
      refreshSceneRoom();
      renderSceneEditor();
      sceneEditorMsg("Pieza quitada. Puedes deshacerlo en la lista.");
      sfx("pop");
    }, "danger");
  }
  body.appendChild(box);
  return box;
}
/* Con pieza elegida, sus controles van primero y enteros; la
   lista larga queda plegada tras un botón para que el panel se
   ajuste justo a su contenido, sin hueco ni controles cortados. */
function sceneListToggle(body, label) {
  var row = document.createElement("div");
  row.className = "scene-ed-row";
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "scene-ed-btn plain scene-ed-list-toggle";
  btn.textContent = sceneEdListOpen ? "🙈 Ocultar la lista" : label;
  btn.setAttribute("aria-expanded", String(sceneEdListOpen));
  btn.addEventListener("click", function () {
    sceneEdListOpen = !sceneEdListOpen;
    renderSceneEditor("top");
    sfx("pop");
  });
  row.appendChild(btn);
  body.appendChild(row);
}
function sceneUndoRemovedRow(body) {
  if (!sceneLastRemovedAdded ||
      sceneLastRemovedAdded.zone !== sceneEditorZone) return;
  var row = document.createElement("div");
  row.className = "scene-ed-row";
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "scene-ed-btn plain";
  var def = sceneObjDef(sceneLastRemovedAdded.obj.kind);
  btn.textContent = "↩️ Deshacer quitar" +
    (def ? " · " + def.name : "");
  btn.addEventListener("click", function () {
    var d = ensureSceneZone(sceneEditorZone);
    if (d.objects.length >= SCENE_OBJ_MAX) {
      sceneEditorMsg("Ya hay " + SCENE_OBJ_MAX +
        " piezas añadidas en esta sala.");
      return;
    }
    d.objects.push(sceneLastRemovedAdded.obj);
    sceneEditorSel = "added:" + sceneLastRemovedAdded.obj.id;
    sceneLastRemovedAdded = null;
    saveSceneEditor();
    refreshSceneRoom();
    renderSceneEditor("sel");
    sceneEditorMsg("Pieza restaurada. ✨");
    sfx("pop");
  });
  row.appendChild(btn);
  body.appendChild(row);
}
function renderSceneMover(body) {
  var selBox = renderSceneSelectionControls(body);
  if (selBox) {
    sceneListToggle(body, "☰ Elegir otra pieza");
    if (!sceneEdListOpen) return selBox;
  }
  sceneHelp(body, "Cada elemento de la escena es independiente: toca uno en la sala y arrástralo, o elígelo aquí. Con 🗑️ Eliminar elemento lo quitas y puedes restaurarlo. Solo cambia tu dispositivo, con admin.");
  sceneUndoRemovedRow(body);
  sceneSectionTitle(body, "Al tocar la sala, elegir");
  var filters = document.createElement("div");
  filters.className = "scene-ed-chip-grid";
  [["todo", "✨ Todo"], ["signs", "🪧 Carteles"],
   ["respawn", "📍 Respawns"], ["sky", "🌤️ Cielo"],
   ["backdrop", "🖼️ Fondo"], ["floor", "🧱 Suelo"],
   ["decor", "🌸 Decoración"], ["building", "🏠 Edificios"],
   ["furniture", "🪑 Objetos"]]
  .forEach(function (f) {
    filters.appendChild(sceneChip(f[1], sceneEditorFilter === f[0],
      function () {
        sceneEditorFilter = f[0];
        renderSceneEditor("top");
        sfx("pop");
      }));
  });
  body.appendChild(filters);
  var targets = sceneEditorTargets(sceneEditorZone);
  var groups = [];
  targets.forEach(function (t) {
    if (groups.indexOf(t.group) < 0) groups.push(t.group);
  });
  groups.forEach(function (group) {
    sceneSectionTitle(body, group);
    var grid = document.createElement("div");
    grid.className = "scene-ed-chip-grid";
    targets.filter(function (t) { return t.group === group; })
      .forEach(function (t) {
        grid.appendChild(sceneChip(t.name, sceneEditorSel === t.sel,
          function () {
            selectSceneTarget(t.sel, true);
            sfx("pop");
          }));
      });
    body.appendChild(grid);
  });
  return selBox;
}
function renderSceneAdd(body, data) {
  var selBox = renderSceneSelectionControls(body);
  if (selBox) {
    sceneListToggle(body, "➕ Añadir otra pieza");
    if (!sceneEdListOpen) return selBox;
  }
  sceneHelp(body, "Toca una pieza para añadirla; luego arrástrala en la sala.");
  sceneUndoRemovedRow(body);
  var cats = document.createElement("div");
  cats.className = "scene-ed-chip-grid";
  SCENE_CATEGORIES.forEach(function (cat) {
    cats.appendChild(sceneChip(cat.name, sceneEditorAddCat === cat.id,
      function () {
        sceneEditorAddCat = cat.id;
        renderSceneEditor("top");
        sfx("pop");
      }));
  });
  body.appendChild(cats);
  var hint = document.createElement("p");
  hint.className = "scene-ed-msg";
  hint.textContent = "Piezas añadidas en esta sala: " + data.objects.length +
    " de " + SCENE_OBJ_MAX + ".";
  body.appendChild(hint);
  SCENE_CATEGORIES.slice(1).forEach(function (cat) {
    if (sceneEditorAddCat !== "todo" && sceneEditorAddCat !== cat.id) return;
    sceneSectionTitle(body, cat.name);
    var grid = document.createElement("div");
    grid.className = "scene-ed-grid";
    SCENE_OBJECTS.filter(function (def) { return def.cat === cat.id; })
      .forEach(function (def) {
        grid.appendChild(sceneOptBtn(false,
          '<span class="scene-ed-thumb" aria-hidden="true">' + def.fn() + "</span>",
          def.name, function () {
            var d = ensureSceneZone(sceneEditorZone);
            if (d.objects.length >= SCENE_OBJ_MAX) {
              sceneEditorMsg("Ya hay " + SCENE_OBJ_MAX +
                " piezas añadidas en esta sala: quita alguna para poner otra.");
              sfx("pop");
              return;
            }
            var obj = {
              id: "o" + Date.now().toString(36) +
                Math.floor(Math.random() * 999),
              kind: def.id,
              u: clamp(0.5 + (Math.random() - 0.5) * 0.18, 0.08, 0.92),
              v: def.cat === "edificios" ? 0.42 :
                def.cat === "caminos" ? 0.72 : 0.58,
              s: 1, rot: 0, flip: false
            };
            d.objects.push(obj);
            sceneEditorSel = "added:" + obj.id;
            sceneEdListOpen = false;
            saveSceneEditor();
            refreshSceneRoom();
            renderSceneEditor("sel");
            sceneEditorMsg(def.name + " añadido. Arrástralo en la sala.");
            sfx("pop");
          }));
      });
    body.appendChild(grid);
  });
  return selBox;
}
function renderSceneEditor(scrollMode) {
  var body = document.getElementById("sceneEdBody");
  if (!body) return;
  if (!sceneEditorActive()) {
    syncSceneEditorAccess();
    return;
  }
  document.body.classList.toggle("scene-editing", sceneEditorOpen);
  document.querySelectorAll("[data-scene-tab]").forEach(function (tab) {
    tab.setAttribute("aria-selected",
      String(tab.dataset.sceneTab === sceneEditorTab));
  });
  var sel = document.getElementById("sceneZoneSel");
  if (sel && sel.value !== sceneEditorZone) sel.value = sceneEditorZone;
  sceneEditorNote();
  var prevScroll = body.scrollTop;
  body.innerHTML = "";
  var data = sceneZoneData(sceneEditorZone) || cleanSceneZone(null);
  var selBox = null;
  if (sceneEditorTab === "mover") {
    selBox = renderSceneMover(body);
  } else if (sceneEditorTab === "anadir") {
    selBox = renderSceneAdd(body, data);
  } else {
    var list = sceneEditorTab === "suelo" ? SCENE_FLOORS
      : sceneEditorTab === "cielo" ? SCENE_SKIES : SCENE_BGS;
    var current = sceneEditorTab === "suelo" ? data.floor
      : sceneEditorTab === "cielo" ? data.sky : data.bg;
    sceneHelp(body, sceneEditorTab === "suelo"
      ? "Elige la textura; la superficie del suelo y cada detalle se pueden arrastrar o eliminar en la sala."
      : sceneEditorTab === "cielo"
        ? "Elige el ambiente; cada elemento del cielo se puede arrastrar o eliminar en la sala."
        : "Elige el fondo; cada elemento decorativo se puede arrastrar o eliminar en la sala.");
    var grid = document.createElement("div");
    grid.className = "scene-ed-grid";
    list.forEach(function (opt) {
      var inner;
      if (sceneEditorTab === "suelo") {
        var pal = ISO_FLOOR[opt.id];
        inner = '<span class="scene-ed-swatch" aria-hidden="true" style="background:' +
          (pal ? "linear-gradient(135deg," + pal.top1 + "," + pal.top2 + ")"
               : "linear-gradient(135deg,#ffffff,#bcd9f2)") + '"></span>';
      } else if (sceneEditorTab === "cielo") {
        inner = '<span class="scene-ed-swatch" aria-hidden="true" style="background:' +
          opt.sw + '"></span>';
      } else {
        inner = '<span class="scene-ed-emo" aria-hidden="true">' + opt.emo + "</span>";
      }
      grid.appendChild(sceneOptBtn(current === opt.id, inner, opt.name,
        function () {
          var d = ensureSceneZone(sceneEditorZone);
          if (sceneEditorTab === "suelo") {
            d.floor = opt.id;
            sceneEditorSel = "transform:layer:floor";
          } else if (sceneEditorTab === "cielo") {
            d.sky = opt.id;
            sceneEditorSel = "";
          } else {
            d.bg = opt.id;
            sceneEditorSel = "";
          }
          saveSceneEditor();
          refreshSceneRoom();
          if (!sceneEditorSel && sceneEditorTab !== "suelo") {
            var wantSeg = sceneEditorTab === "cielo" ? "sky" : null;
            var firstPiece = null;
            getScenePieceRegistry(sceneEditorZone).forEach(function (p) {
              if (firstPiece) return;
              if (wantSeg ? p.segment === wantSeg
                  : p.segment.indexOf("bg-") === 0)
                firstPiece = p;
            });
            if (firstPiece)
              sceneEditorSel = "transform:" + firstPiece.key;
          }
          renderSceneEditor();
          sfx("pop");
        }));
    });
    body.appendChild(grid);
    selBox = renderSceneSelectionControls(body);
  }
  sceneResetRow(body);
  var panel = document.getElementById("sceneEditor");
  if (panel) panel.classList.toggle("has-sel", !!selBox);
  refreshSceneSelectionVisuals();
  /* Sin huecos ni títulos a medias: al cambiar de pestaña o sala
     se empieza arriba; al elegir una pieza se enseñan sus
     controles; en el resto se conserva el sitio, ajustado al
     alto real del contenido. */
  requestAnimationFrame(function () {
    if (scrollMode === "top") body.scrollTop = 0;
    else if (scrollMode === "sel" && selBox)
      body.scrollTop = Math.max(0, selBox.offsetTop - 6);
    else body.scrollTop = Math.min(prevScroll,
      Math.max(0, body.scrollHeight - body.clientHeight));
  });
}
function stopMeForSceneEditor() {
  me.tx = me.x; me.ty = me.y;
  me.vel = 0; me.vx = 0; me.vy = 0; me.walking = false;
  me._route = null; me.drinkTarget = null;
  if (!me.sitting) me.seatTarget = null;
  edgeExit = null; pathExit = null; doorWalk = null;
  if (typeof keys !== "undefined")
    keys.left = keys.right = keys.up = keys.down = false;
  if (typeof kbActive !== "undefined") kbActive = false;
  if (typeof carouselRide !== "undefined" && carouselRide.active &&
      typeof stopCarouselRide === "function") stopCarouselRide(false);
  hideDestMarker(true);
}
function openSceneEditor() {
  if (!sceneEditorActive()) {
    syncSceneEditorAccess();
    return;
  }
  materializeDefaultScene();
  sceneEditorOpen = true;
  /* Editando, tu pollito se queda quieto: ni destino anterior,
     ni salida por el borde, ni puerta, ni teclado lo mueven.
     Los toques y arrastres solo editan. */
  stopMeForSceneEditor();
  sceneEditorZone = me.zone;
  sceneEditorTab = "mover";
  sceneEditorFilter = "todo";
  sceneEditorSel = "";
  sceneEdListOpen = false;
  if (typeof toggleQuickBar === "function") toggleQuickBar(false);
  var sel = document.getElementById("sceneZoneSel");
  if (sel && !sel.options.length) {
    SCENE_ZONES.forEach(function (z) {
      var o = document.createElement("option");
      o.value = z;
      o.textContent = ZONE_LABEL[z] || z;
      sel.appendChild(o);
    });
  }
  var panel = document.getElementById("sceneEditor");
  panel.classList.remove("peek");
  document.getElementById("sceneEdPeek")
    .setAttribute("aria-pressed", "false");
  panel.classList.add("show");
  document.body.classList.add("scene-editing");
  renderSceneEditor("top");
  sceneEditorMsg("");
  var close = document.getElementById("sceneEditorClose");
  if (close) close.focus();
  sfx("menuOpen");
}
function closeSceneEditor() {
  var wasOpen = sceneEditorOpen;
  sceneEditorOpen = false;
  sceneDrag = null;
  if (typeof hideSceneImportConfirm === "function")
    hideSceneImportConfirm();
  document.body.classList.remove("scene-editing");
  var panel = document.getElementById("sceneEditor");
  if (panel) panel.classList.remove("show");
  refreshSceneSelectionVisuals();
  if (wasOpen && roomGeom) layoutRoom(me.zone);
  if (wasOpen) sfx("menuClose");
}
function syncSceneEditorAccess() {
  var on = sceneEditorActive();
  var btn = document.getElementById("sceneEditorBtn");
  var row = document.getElementById("sceneEditorSettingsRow");
  var dot = document.getElementById("appDot2");
  if (btn) btn.hidden = !on;
  if (row) row.hidden = !on;
  if (dot) dot.setAttribute("aria-label", on
    ? "Página 2 de apps: Bestiario, Editor y Novedades"
    : "Página 2 de apps: Bestiario y Novedades");
  if (!on && sceneEditorOpen) closeSceneEditor();
}
function sceneNearestSelection(tapX, tapY) {
  var stage = document.getElementById("stage");
  if (!stage) return "";
  var sr = stage.getBoundingClientRect(), best = "", bestDist = Infinity;
  document.querySelectorAll(".scene-obj,.furniture[data-scene-furn]")
    .forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var cx = r.left - sr.left + r.width / 2;
      var cy = r.top - sr.top + r.height / 2;
      var dist = Math.hypot(cx - tapX, cy - tapY);
      if (dist < bestDist) {
        bestDist = dist;
        best = el.classList.contains("scene-obj")
          ? "added:" + el.dataset.sceneObj
          : "transform:" + el.dataset.sceneFurn;
      }
    });
  return best;
}
/* Cartel bajo el dedo, por geometría: los laterales
   (← TIOVIVO, TIENDAS →), los inferiores/superiores de destino
   (PISTA HIELO ↓…), ENTRA/SALIR y el nombre de la sala se
   agarran tocándolos, con un margen de dedo alrededor. */
function sceneSignAtPoint(clientX, clientY) {
  var pad = 14, best = "", bestArea = Infinity;
  function consider(el, sel) {
    if (!el || el.style.display === "none") return;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (clientX < r.left - pad || clientX > r.right + pad ||
        clientY < r.top - pad || clientY > r.bottom + pad) return;
    var area = r.width * r.height;
    if (area < bestArea) { bestArea = area; best = sel; }
  }
  document.querySelectorAll("#scenery [data-scene-sign]")
    .forEach(function (el) {
      consider(el, "transform:" + el.dataset.sceneSign);
    });
  consider(document.getElementById("zoneSign"), "transform:sign:zone");
  consider(document.getElementById("exitSignLeft"),
    "transform:sign:lado-izquierda");
  consider(document.getElementById("exitSignRight"),
    "transform:sign:lado-derecha");
  return best;
}
function scenePieceSegment(key) {
  var m = /^piece:([^:]+):/.exec(key || "");
  return m ? m[1] : "";
}
function sceneFirstPieceSel(segments) {
  var found = "";
  getScenePieceRegistry(sceneEditorZone).forEach(function (p) {
    if (found) return;
    if (segments.indexOf(p.segment) >= 0 ||
        (segments.indexOf("bg") >= 0 &&
          p.segment.indexOf("bg-") === 0))
      found = "transform:" + p.key;
  });
  return found;
}
function sceneHitTarget(e, tapX, tapY) {
  var filter = sceneEditorTab === "mover" ? sceneEditorFilter : "todo";
  var stack = document.elementsFromPoint
    ? document.elementsFromPoint(e.clientX, e.clientY) : [e.target];
  var added = "", furn = "", building = "", sign = "", respawn = "",
    piece = "", pieceKeys = [], floor = false;
  stack.forEach(function (el) {
    if (!el || !el.closest) return;
    var markerEl = el.closest(".scene-respawn-marker");
    if (markerEl && !respawn) respawn = "respawn:" + markerEl.dataset.respawn;
    var signEl = el.closest("[data-scene-sign]");
    if (signEl && !sign) sign = "transform:" + signEl.dataset.sceneSign;
    if (!sign && el.closest("#zoneSign"))
      sign = "transform:sign:zone";
    if (!sign && el.closest("#exitSignLeft"))
      sign = "transform:sign:lado-izquierda";
    if (!sign && el.closest("#exitSignRight"))
      sign = "transform:sign:lado-derecha";
    var objEl = el.closest(".scene-obj");
    if (objEl && !added) added = "added:" + objEl.dataset.sceneObj;
    var furnEl = el.closest(".furniture[data-scene-furn]");
    if (furnEl && !furn) furn = "transform:" + furnEl.dataset.sceneFurn;
    var bEl = el.closest("[data-scene-building]");
    if (bEl && !building)
      building = "transform:" + bEl.dataset.sceneBuilding;
    /* La pieza más interna bajo el dedo: el primer elemento de
       la pila que vive dentro de una pieza manda. */
    var pieceEl = el.closest("[data-scene-piece]");
    if (pieceEl) {
      var pk = pieceEl.getAttribute("data-scene-piece");
      if (!piece) piece = "transform:" + pk;
      if (pieceKeys.indexOf(pk) < 0) pieceKeys.push(pk);
      var parentPiece = pieceEl.parentElement &&
        pieceEl.parentElement.closest
        ? pieceEl.parentElement.closest("[data-scene-piece]") : null;
      while (parentPiece) {
        var ppk = parentPiece.getAttribute("data-scene-piece");
        if (pieceKeys.indexOf(ppk) < 0) pieceKeys.push(ppk);
        parentPiece = parentPiece.parentElement &&
          parentPiece.parentElement.closest
          ? parentPiece.parentElement.closest("[data-scene-piece]")
          : null;
      }
    }
    var layerEl = el.closest("[data-scene-layer]");
    if (layerEl && layerEl.dataset.sceneLayer === "floor")
      floor = true;
  });
  var geoSign = sceneSignAtPoint(e.clientX, e.clientY);
  if (geoSign) sign = geoSign;
  function pieceInSegments(segments) {
    for (var i = 0; i < pieceKeys.length; i++) {
      var seg = scenePieceSegment(pieceKeys[i]);
      if (segments.indexOf(seg) >= 0 ||
          (segments.indexOf("bg") >= 0 && seg.indexOf("bg-") === 0))
        return "transform:" + pieceKeys[i];
    }
    return "";
  }
  if (filter === "sky")
    return pieceInSegments(["sky"]) || sceneFirstPieceSel(["sky"]) ||
      "transform:layer:floor";
  if (filter === "backdrop")
    return building || pieceInSegments(["back"]) ||
      sceneFirstPieceSel(["back"]) || "transform:layer:floor";
  if (filter === "floor") return "transform:layer:floor";
  if (filter === "decor")
    return pieceInSegments(["decor", "walls", "bg", "post"]) ||
      sceneFirstPieceSel(["decor", "walls", "bg", "post"]) ||
      "transform:layer:floor";
  if (filter === "building") {
    if (building) return building;
    var buildings = sceneEditorTargets(sceneEditorZone).filter(function (t) {
      return t.group === "Edificios";
    });
    return buildings.length ? buildings[0].sel
      : pieceInSegments(["back"]) || sceneFirstPieceSel(["back"]) ||
        "transform:layer:floor";
  }
  if (filter === "furniture")
    return added || furn || sceneNearestSelection(tapX, tapY) ||
      piece || "transform:layer:floor";
  if (filter === "signs") {
    if (sign) return sign;
    var signTargets = sceneEditorTargets(sceneEditorZone).filter(
      function (t) { return t.group === "Carteles de lugares"; });
    return furn && signTargets.some(function (t) { return t.sel === furn; })
      ? furn : (signTargets.length ? signTargets[0].sel
        : piece || "transform:layer:floor");
  }
  if (filter === "respawn") {
    if (respawn) return respawn;
    var respTargets = sceneEditorTargets(sceneEditorZone).filter(
      function (t) { return t.sel.indexOf("respawn:") === 0; });
    return respTargets.length ? respTargets[0].sel
      : "transform:layer:floor";
  }
  if (respawn) return respawn;
  if (sign) return sign;
  if (added) return added;
  if (furn) return furn;
  if (building) return building;
  if (piece) return piece;
  if (floor) return "transform:layer:floor";
  return tapY > roomGeom.floorTop
    ? "transform:layer:floor"
    : sceneFirstPieceSel(["back", "sky"]) || "transform:layer:floor";
}
/* Con el editor admin abierto, tocar la sala selecciona y
   arrastra; no camina, no entra en edificios y no abre tarjetas. */
function sceneEditorTap(e, tapX, tapY) {
  if (!sceneEditorOpen || !sceneEditorActive() || !roomGeom) return false;
  if (tapX < 0 || tapY < 0 || tapX > roomGeom.w || tapY > roomGeom.h)
    return false;
  var btn = e.target && e.target.closest ? e.target.closest("button") : null;
  if (btn) {
    var suppress = function (ev) {
      ev.stopPropagation(); ev.preventDefault();
    };
    btn.addEventListener("click", suppress, { capture: true, once: true });
    setTimeout(function () {
      btn.removeEventListener("click", suppress, true);
    }, 600);
  }
  e.preventDefault();
  if (sceneEditorZone !== me.zone) {
    sceneEditorMsg("Estás editando " +
      (ZONE_LABEL[sceneEditorZone] || sceneEditorZone) +
      ": ve a esa sala para mover tocando, o elige esta en el selector.");
    return true;
  }
  var sel = sceneHitTarget(e, tapX, tapY);
  sceneEditorSel = sel;
  sceneEdListOpen = false;
  var obj = sceneSelectedObject();
  if (sel.indexOf("respawn:") === 0) {
    var rpt = sceneRespawnPoint(me.zone, sel.slice("respawn:".length));
    var ruv = roomInverse(tapX, tapY);
    sceneDrag = { sel: sel, moved: false, respawn: true,
      startX: ruv.x, startY: ruv.y,
      origX: rpt ? rpt.x : 50, origY: rpt ? rpt.y : 80 };
  } else if (obj) {
    var uv = roomInverse(tapX, tapY);
    sceneDrag = { sel: sel, moved: false, startU: uv.u, startV: uv.v,
      origU: obj.u, origV: obj.v };
  } else {
    var t = sceneSelectedTransform(true);
    sceneDrag = { sel: sel, moved: false,
      startX: e.clientX, startY: e.clientY, origDx: t.dx, origDy: t.dy };
  }
  refreshSceneSelectionVisuals();
  renderSceneEditor("sel");
  return true;
}
window.addEventListener("pointermove", function (e) {
  if (!sceneDrag || !sceneEditorOpen || !sceneEditorActive() ||
      sceneEditorZone !== me.zone || !roomGeom) return;
  var stage = document.getElementById("stage");
  if (!stage) return;
  var rect = stage.getBoundingClientRect();
  var obj = sceneSelectedObject();
  if (sceneDrag.respawn && sceneDrag.sel === sceneEditorSel) {
    var ruv2 = roomInverse(e.clientX - rect.left,
      e.clientY - rect.top);
    var rd = ensureSceneZone(me.zone);
    rd.respawns[sceneDrag.sel.slice("respawn:".length)] = {
      x: clamp(sceneDrag.origX + ruv2.x - sceneDrag.startX, 5, 95),
      y: clamp(sceneDrag.origY + ruv2.y - sceneDrag.startY,
        ZONES[me.zone].minY, 94)
    };
  } else if (obj && sceneDrag.sel === sceneEditorSel) {
    var uv = roomInverse(e.clientX - rect.left, e.clientY - rect.top);
    obj.u = clamp(sceneDrag.origU + uv.u - sceneDrag.startU, -0.08, 1.08);
    obj.v = clamp(sceneDrag.origV + uv.v - sceneDrag.startV, -0.04, 1.04);
  } else {
    var t = sceneSelectedTransform(true);
    if (!t) return;
    t.dx = clamp(sceneDrag.origDx +
      (e.clientX - sceneDrag.startX) / roomGeom.w, -0.45, 0.45);
    t.dy = clamp(sceneDrag.origDy +
      (e.clientY - sceneDrag.startY) / roomGeom.h, -0.45, 0.45);
  }
  sceneDrag.moved = true;
  applySceneSelectionLive();
  e.preventDefault();
}, { passive: false });
window.addEventListener("pointerup", function () {
  if (!sceneDrag) return;
  var moved = sceneDrag.moved;
  sceneDrag = null;
  saveSceneEditor();
  if (moved) {
    renderSceneEditor();
    sfx("pop");
  }
});
window.addEventListener("pointercancel", function () {
  if (!sceneDrag) return;
  sceneDrag = null;
  saveSceneEditor();
});
document.querySelectorAll("[data-scene-tab]").forEach(function (tab) {
  tab.addEventListener("click", function () {
    sceneEditorTab = tab.dataset.sceneTab;
    sceneEdListOpen = false;
    var panel = document.getElementById("sceneEditor");
    panel.classList.remove("peek");
    document.getElementById("sceneEdPeek")
      .setAttribute("aria-pressed", "false");
    renderSceneEditor("top");
    sfx("pop");
  });
});
document.getElementById("sceneEdPeek").addEventListener("click", function () {
  var panel = document.getElementById("sceneEditor");
  var peek = panel.classList.toggle("peek");
  this.setAttribute("aria-pressed", String(peek));
  sfx("pop");
});
document.getElementById("sceneZoneSel").addEventListener("change", function () {
  sceneEditorZone = this.value;
  sceneEditorSel = "";
  sceneEdListOpen = false;
  renderSceneEditor("top");
  sfx("pop");
});
document.getElementById("sceneEditorClose").addEventListener("click",
  closeSceneEditor);
document.getElementById("sceneEditorBtn").addEventListener("click", function () {
  if (!sceneEditorActive()) { syncSceneEditorAccess(); return; }
  closeTopMenu(false);
  openSceneEditor();
});
document.getElementById("sceneEditorSettingsBtn").addEventListener("click",
  function () {
    if (!sceneEditorActive()) { syncSceneEditorAccess(); return; }
    closeSettings();
    openSceneEditor();
  });
document.addEventListener("keydown", function (e) {
  if (sceneEditorOpen && e.key === "Escape") closeSceneEditor();
});


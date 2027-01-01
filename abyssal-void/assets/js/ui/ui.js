/* Interfaz: pantallas, HUD, mundos, Errantes, reliquias, diario, bestiario,
   cómo jugar, Mejoras y cartas. Sin lógica de juego: lee el guardado y los
   datos, y avisa a main.js. */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};
  var U = AV.utils, P = AV.progress;

  function $(id) { return document.getElementById(id); }
  /* Candado dibujado para lo bloqueado: sin emoji en la interfaz. */
  var LOCK = '<svg class="btn-ico lock-ico" viewBox="0 0 24 24" aria-hidden="true" ' +
    'focusable="false" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="5" y="11" width="14" height="9" rx="2"/>' +
    '<path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  /* Iconos dibujados de cartas y árbol de Mejoras (v0.18.0): los datos
     guardan un glifo; aquí cada glifo se dibuja con el mismo trazo en
     vez de mezclar emoji del sistema (🔥🌊🩸…) con símbolos de texto.
     Mismos símbolos de siempre, una sola mano. Si un glifo no está en
     el mapa, se pinta el glifo tal cual. */
  var GLYPH_ICONS = {
    '♥': '<path fill="currentColor" stroke="none" d="M12 20.5S4.7 15.9 2.7 11A5.2 5.2 0 0 1 12 6.2 5.2 5.2 0 0 1 21.3 11c-2 4.9-9.3 9.5-9.3 9.5z"/>',
    '⚔': '<path d="M4.5 3.5l12 12M19.5 3.5l-12 12M3.5 16.5l4 4M20.5 16.5l-4 4M14 5l5 5M10 5L5 10"/>',
    '➤': '<path d="M4 12h13M13 5l7 7-7 7"/>',
    '◎': '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>',
    '✦': '<path fill="currentColor" stroke="none" d="M12 2.5l2 7.5 7.5 2-7.5 2-2 7.5-2-7.5L2.5 12 10 10z"/>',
    '↻': '<path d="M20 12a8 8 0 1 1-2.4-5.7M20.2 3v5h-5"/>',
    '☀': '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.8M12 18.7v2.8M2.5 12h2.8M18.7 12h2.8M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    '♛': '<path d="M4 17.5L3 8l5.2 4L12 5l3.8 7L21 8l-1 9.5zM4.5 20.5h15"/>',
    '◉': '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
    '🛡': '<path d="M12 3l7 2.8V12c0 4.4-2.9 7.4-7 9-4.1-1.6-7-4.6-7-9V5.8z"/>',
    '✧': '<path d="M12 3l1.6 7.4L21 12l-7.4 1.6L12 21l-1.6-7.4L3 12l7.4-1.6z"/>',
    'ϟ': '<path fill="currentColor" stroke="none" d="M13.2 2L4.8 13.2h5L8.6 22l8.6-11.2h-5.2z"/>',
    '⚡': '<path fill="currentColor" stroke="none" d="M13.2 2L4.8 13.2h5L8.6 22l8.6-11.2h-5.2z"/>',
    '≋': '<path d="M3 7.5c3-2.8 6-2.8 9 0s6 2.8 9 0M3 12.5c3-2.8 6-2.8 9 0s6 2.8 9 0M3 17.5c3-2.8 6-2.8 9 0s6 2.8 9 0"/>',
    '♜': '<path d="M6 21V9.5M18 21V9.5M6 9.5h12M6 9.5V4h3.8v2.8h4.4V4H18v5.5M9.2 21v-4.6a2.8 2.8 0 0 1 5.6 0V21"/>',
    '✚': '<path fill="currentColor" stroke="none" d="M9.8 4h4.4v5.8H20v4.4h-5.8V20H9.8v-5.8H4V9.8h5.8z"/>',
    '✿': '<circle cx="12" cy="6.8" r="3.4"/><circle cx="17" cy="10.6" r="3.4"/><circle cx="15.4" cy="16.2" r="3.4"/><circle cx="8.6" cy="16.2" r="3.4"/><circle cx="7" cy="10.6" r="3.4"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
    '❀': '<circle cx="12" cy="6.4" r="3.2"/><circle cx="16.8" cy="10" r="3.2"/><circle cx="7.2" cy="10" r="3.2"/><path d="M12 12.5V21M12 16.5c-2.4.2-4-1-4.6-3M12 18c2.4.2 4-1 4.6-3"/>',
    '🔥': '<path d="M12 2.8c.9 3.8-4.2 5.8-4.2 10a4.4 4.4 0 0 0 8.8 0c0-1.9-.9-3.4-2-4.9-.1 1.8-.9 2.9-2.1 3.2C13.3 8.4 13 5.2 12 2.8z"/>',
    '☾': '<path d="M20 14.6A8.6 8.6 0 1 1 9.4 4a7.1 7.1 0 0 0 10.6 10.6z"/>',
    '≫': '<path d="M4.5 5l7 7-7 7M11.5 5l7 7-7 7"/>',
    '⚗': '<path d="M9.8 3h4.4M11 3v5.8L5.6 18a2.4 2.4 0 0 0 2.1 3.6h8.6a2.4 2.4 0 0 0 2.1-3.6L13 8.8V3M8.2 15h7.6"/>',
    '✺': '<path d="M12 3v4.6M12 16.4V21M3 12h4.6M16.4 12H21M5.6 5.6l3.3 3.3M15.1 15.1l3.3 3.3M18.4 5.6l-3.3 3.3M8.9 15.1l-3.3 3.3"/>',
    '✸': '<circle cx="12" cy="12" r="2.2"/><path d="M12 2.8v4M12 17.2v4M2.8 12h4M17.2 12h4M5.4 5.4l2.9 2.9M15.7 15.7l2.9 2.9M18.6 5.4l-2.9 2.9M8.3 15.7l-2.9 2.9"/>',
    '💥': '<path d="M12 2.2l1.9 5.7 5.9-2.9-2.9 5.9 5.9 1.9-5.9 1.9 2.9 5.9-5.9-2.9L12 23.4l-1.9-5.7-5.9 2.9 2.9-5.9L1.2 12.8l5.9-1.9L4.2 5l5.9 2.9z"/>',
    '❄': '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M12 3l-2.4 2.6M12 3l2.4 2.6M12 21l-2.4-2.6M12 21l2.4-2.6"/>',
    '☠': '<path d="M12 3a8 8 0 0 0-8 8c0 2.9 1.6 5 4 6.2V20a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.8c2.4-1.2 4-3.3 4-6.2a8 8 0 0 0-8-8z"/><circle cx="9" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
    '☣': '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="6.2" r="3.1"/><circle cx="7" cy="15" r="3.1"/><circle cx="17" cy="15" r="3.1"/>',
    '◐': '<circle cx="12" cy="12" r="8.5"/><path fill="currentColor" stroke="none" d="M12 3.5a8.5 8.5 0 0 1 0 17z"/>',
    '◆': '<path fill="currentColor" stroke="none" d="M12 2.8l6.2 9.2L12 21.2 5.8 12z"/>',
    '◇': '<path d="M12 3.5l5.2 8.5L12 20.5 6.8 12z"/>',
    '⚖': '<path d="M12 4v13.5M6.5 20.5h11M12 7H5.2M12 7h6.8M5.2 7L2.8 13a3.4 3.4 0 0 0 4.8 0zM18.8 7L16.4 13a3.4 3.4 0 0 0 4.8 0z"/><circle cx="12" cy="4" r="1.4" fill="currentColor" stroke="none"/>',
    '∿': '<path d="M3 12c3-6.2 6-6.2 9 0s6 6.2 9 0"/>',
    '🌀': '<path d="M12 12.2a2 2 0 0 1 2 2 4.2 4.2 0 0 1-4.2 4.2A6.6 6.6 0 0 1 3.2 12 8.9 8.9 0 0 1 12 3.1a8.9 8.9 0 0 1 8.8 8.9"/>',
    '🌊': '<path d="M3 16.5c3-2.8 6-2.8 9 0s6 2.8 9 0M4.6 11.6c2.2-4.4 6.4-5.8 10-4-2.2.1-3.6 1.2-4.2 3"/>',
    '🩸': '<path d="M12 2.8c3.1 4.6 6.2 8.2 6.2 11.3a6.2 6.2 0 0 1-12.4 0C5.8 11 8.9 7.4 12 2.8z"/>',
    '👻': '<path d="M6 21v-8.8a6 6 0 0 1 12 0V21l-3-2.6L12 21l-3-2.6z"/><circle cx="9.4" cy="11" r="1.3" fill="currentColor" stroke="none"/><circle cx="14.6" cy="11" r="1.3" fill="currentColor" stroke="none"/>',
    '💢': '<circle cx="12" cy="12" r="1.8"/><path d="M12 3.2c1.1 2.6 1.1 4.6 0 6.8-1.1-2.2-1.1-4.2 0-6.8zM12 20.8c-1.1-2.6-1.1-4.6 0-6.8 1.1 2.2 1.1 4.2 0 6.8zM3.2 12c2.6-1.1 4.6-1.1 6.8 0-2.2 1.1-4.2 1.1-6.8 0zM20.8 12c-2.6 1.1-4.6 1.1-6.8 0 2.2-1.1 4.2-1.1 6.8 0z"/>',
    '★': '<path fill="currentColor" stroke="none" d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z"/>',
    '✓': '<path d="M4.5 12.8l5 5L19.5 6.8"/>'
  };
  function iconSvg(glyph) {
    var inner = GLYPH_ICONS[glyph];
    if (!inner) return glyph;
    return '<svg class="glyph-ico" viewBox="0 0 24 24" aria-hidden="true" ' +
      'focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  }
  var screens = ['menuScreen', 'howScreen', 'bestiaryScreen', 'worldsScreen',
    'weeklyScreen', 'charactersScreen', 'skillsScreen', 'diaryScreen',
    'shopScreen', 'changelogScreen', 'levelScreen', 'pauseScreen',
    'victoryScreen', 'relicScreen', 'endScreen', 'currencyScreen', 'secondLightScreen',
    'confirmScreen', 'difficultyScreen', 'achievementsScreen'];
  var confirmHandler = null;
  var toastTimer = null;
  var currentScreen = 'menuScreen';
  var currencyReturn = 'menuScreen';

  /* Menú y cartas caben enteros sin scroll, ni de página ni interno:
     los tamaños ya son fluidos según el alto visible (responsive.css)
     y esto es la red de seguridad. Si aun así el contenido natural
     supera el hueco (pantalla muy baja, letra del sistema grande…),
     se escala la caja entera lo justo para que se vea completa, sin
     cortar ni solapar texto. Nunca agranda por encima de 1. */
  function fitBox(screen, box) {
    if (!screen || !box || screen.classList.contains('hidden')) return;
    box.style.transform = '';
    var cs = root.getComputedStyle(screen);
    var availH = screen.clientHeight -
      parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var availW = screen.clientWidth -
      parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var rect = box.getBoundingClientRect();
    if (!rect.height || !rect.width || availH <= 0 || availW <= 0) return;
    var scale = Math.min(1, availH / rect.height, availW / rect.width);
    if (scale < 0.999) {
      box.style.transform = 'scale(' + scale.toFixed(4) + ')';
    }
    box.dataset.fitScale = scale.toFixed(3);
  }

  function fitNoScrollScreens() {
    fitBox($('menuScreen'),
      document.querySelector('#menuScreen .menu-panel'));
    fitBox($('levelScreen'),
      document.querySelector('#levelScreen .level-wrap'));
  }

  function show(id) {
    if (id) currentScreen = id;
    screens.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    /* Un aviso de partida no tapa las cartas ni la pausa. */
    if (id === 'levelScreen' || id === 'pauseScreen' ||
        id === 'victoryScreen' || id === 'relicScreen' || id === 'endScreen') {
      $('toast').classList.add('hidden');
      var pickup = $('pickupToast');
      if (pickup) pickup.classList.add('hidden');
    }
    fitNoScrollScreens();
  }
  function hideAll() { show(null); }

  function setHudVisible(visible) {
    $('hud').classList.toggle('hidden', !visible);
    $('dashBtn').classList.toggle('hidden', !visible);
  }

  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2800);
  }

  function confirm(title, text, onYes, yesLabel) {
    $('confirmTitle').textContent = title;
    $('confirmText').textContent = text;
    $('confirmYesBtn').textContent = yesLabel || 'Sí';
    confirmHandler = onYes;
    show('confirmScreen');
  }

  /* Explicación breve al tocar esquirlas, fragmentos o el Nivel del Errante. */
  var lastSave = null; /* para el desglose del Nivel del Errante */
  /* Una frase corta por pastilla, sin rodeos. */
  var CURRENCY_INFO = {
    shards: {
      icon: '✧', title: 'Esquirlas',
      text: 'Mejoras y Segunda Luz. Caen de enemigos y jefes.'
    },
    void: {
      icon: '◆', title: 'Fragmentos del Vacío',
      text: 'Errantes y auras. Guardianes siempre; cada Eco, una vez por semana.'
    }
  };

  function showCurrencyInfo(kind) {
    var info = CURRENCY_INFO[kind];
    if (kind === 'wanderer') {
      var b = lastSave ? P.wandererLevelBreakdown(lastSave)
        : { base: 1, upgrades: 0, total: 1 };
      info = { icon: '◉', title: 'Nivel del Errante ' + b.total,
        text: '1 + nodos de su árbol de Mejoras.' };
    }
    if (!info) return;
    currencyReturn = currentScreen;
    $('currencyIcon').textContent = info.icon;
    $('currencyIcon').className = 'currency-icon ' + kind;
    $('currencyTitle').textContent = info.title;
    $('currencyText').textContent = info.text;
    show('currencyScreen');
  }

  function closeCurrencyInfo() { show(currencyReturn); }

  function bindCurrencyButtons(scope) {
    var rootEl = scope || document;
    rootEl.querySelectorAll('[data-currency], [data-info]').forEach(function (el) {
      if (el.dataset.currencyBound) return;
      el.dataset.currencyBound = '1';
      el.addEventListener('click', function () {
        showCurrencyInfo(el.dataset.currency || el.dataset.info);
      });
    });
  }

  function pips(level, next, max) {
    var out = '';
    for (var i = 1; i <= (max || AV.upgrades.MAX_LEVEL); i++) {
      out += '<i class="lvl-pip' + (i <= level ? ' on' : (next && i === level + 1 ? ' next' : '')) + '"></i>';
    }
    return '<span class="lvl-pips" aria-hidden="true">' + out + '</span>';
  }

  /* Pausa en dos secciones: Build (cuadrados tocables con ventanita de
     información) y Estadísticas (valores reales del motor). */
  var pauseTab = 'build';
  var pauseRun = null;

  function pauseBuildIds(run) {
    var ids = Object.keys(run.build).filter(function (id) { return run.build[id] > 0; });
    ids.sort(function (a, b) {
      var fa = AV.upgrades.fusionById(a) ? 1 : 0;
      var fb = AV.upgrades.fusionById(b) ? 1 : 0;
      if (fa !== fb) return fb - fa;
      return (run.build[b] || 0) - (run.build[a] || 0);
    });
    return ids;
  }

  function pauseBuildMeta(run, id) {
    var fusion = AV.upgrades.fusionById(id);
    var level = run.build[id] || 0;
    var bits = [];
    var grade = run.buildGrades && run.buildGrades[id];
    if (grade && grade.mult > 1) {
      bits.push('<span class="grade-tag grade-' + grade.grade + '">' +
        grade.icon + ' Bonus de grado ' + grade.name + ' ×' +
        String(grade.mult).replace('.', ',') + '</span>');
    }
    var synergy = AV.meta ? AV.meta.synergyFor(run.character.id, id) : null;
    if (synergy) {
      bits.push('<span class="card-synergy">◆ Sinergia de ' +
        run.character.name + ': ' + synergy.desc + '</span>');
    } else if (AV.meta &&
        AV.meta.isRecommended(run.character.id, run.branchId, id)) {
      bits.push('<span class="rec-tag">★ Recomendada para ' +
        run.character.name + '</span>');
    }
    if (fusion) {
      bits.push('Pareja: ' + fusion.pair.map(function (pid) {
        var def = AV.upgrades.byId(pid);
        return def.name + ' ' + AV.upgrades.maxFor(pid) + '/' + AV.upgrades.maxFor(pid);
      }).join(' + '));
      var opps = fusion.pair.map(function (pid) {
        return AV.upgrades.incompatibleWith(pid);
      }).filter(Boolean);
      if (opps.length) {
        bits.push('<span class="incompatible">Incompatible con ' +
          opps.map(function (oid) { return AV.upgrades.byId(oid).name; }).join(' y ') +
          '</span>');
      }
    } else if (id !== 'botin') {
      var def = AV.upgrades.byId(id);
      if (def.fusionWith) {
        var partner = AV.upgrades.byId(def.fusionWith);
        var fusionDef = AV.FUSIONS.filter(function (f) {
          return f.pair.indexOf(id) >= 0;
        })[0];
        bits.push('Fusiona con ' + partner.name + ' (' +
          (run.build[def.fusionWith] || 0) + '/' + AV.upgrades.maxFor(def.fusionWith) + ')' +
          (fusionDef ? ' → ' + fusionDef.name : ''));
      }
      var oppId = AV.upgrades.incompatibleWith(id);
      if (oppId) {
        bits.push('<span class="incompatible">Incompatible con ' +
          AV.upgrades.byId(oppId).name + '</span>');
      }
      if (def.simple) bits.push(def.simple);
    }
    return bits.join('<br>');
  }

  function showPauseDetail(id) {
    if (!pauseRun) return;
    var u = AV.upgrades.byId(id);
    var level = pauseRun.build[id] || 0;
    var fusion = AV.upgrades.fusionById(id);
    $('pauseDetailIcon').innerHTML = iconSvg(u.icon);
    $('pauseDetailTitle').textContent = u.name;
    var detailGrade = pauseRun.buildGrades && pauseRun.buildGrades[id];
    $('pauseDetailLevel').textContent = (fusion ? '★ FUSIÓN ★'
      : id === 'botin' ? '×' + level
      : 'Nivel ' + level + ' / ' + AV.upgrades.maxFor(id)) +
      (detailGrade && detailGrade.mult > 1
        ? ' · ' + detailGrade.icon + ' ' + detailGrade.name + ' ×' +
          String(detailGrade.mult).replace('.', ',') : '');
    $('pauseDetailText').textContent = AV.upgrades.summaryFor(id, level);
    $('pauseDetailMeta').innerHTML = pauseBuildMeta(pauseRun, id);
    $('pauseDetail').classList.remove('hidden');
  }

  function hidePauseDetail() {
    var el = $('pauseDetail');
    if (el) el.classList.add('hidden');
  }

  function setPauseTab(tab) {
    pauseTab = tab === 'stats' ? 'stats' : 'build';
    document.querySelectorAll('[data-pause-tab]').forEach(function (btn) {
      var active = btn.dataset.pauseTab === pauseTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    $('pauseBuildSection').classList.toggle('hidden', pauseTab !== 'build');
    $('pauseStatsSection').classList.toggle('hidden', pauseTab !== 'stats');
  }

  function fmtNum(v, decimals) {
    return Number(v).toFixed(decimals).replace('.', ',');
  }

  function renderPause(run, save) {
    pauseRun = run;
    /* En el Desafío semanal no se puede huir: solo seguir luchando. */
    $('retireBtn').classList.toggle('hidden', run.mode === 'weekly');
    hidePauseDetail();
    setPauseTab(pauseTab);
    var grid = $('pauseBuild');
    grid.innerHTML = '';
    var ids = pauseBuildIds(run);
    if (!ids.length) {
      grid.innerHTML = '<p class="pause-empty">Sin habilidades aún: recoge gemas.</p>';
    } else {
      ids.forEach(function (id) {
        var u = AV.upgrades.byId(id);
        var level = run.build[id];
        var fusion = AV.upgrades.fusionById(id);
        var btn = document.createElement('button');
        btn.type = 'button';
        var synergy = AV.meta ? AV.meta.synergyFor(run.character.id, id) : null;
        var recommended = AV.meta &&
          AV.meta.isRecommended(run.character.id, run.branchId, id);
        var grade = run.buildGrades && run.buildGrades[id];
        btn.className = 'pause-build-square' + (fusion ? ' is-fusion' : '') +
          (synergy ? ' is-synergy' : '') +
          (recommended ? ' is-recommended' : '') +
          (grade && grade.mult > 1 ? ' grade-' + grade.grade : '');
        btn.dataset.buildId = id;
        if (grade && grade.mult > 1) btn.dataset.grade = grade.grade;
        if (fusion && fusion.visual) btn.dataset.fusionVisual = fusion.visual;
        btn.innerHTML = '<span class="pause-square-icon">' + iconSvg(u.icon) + '</span>' +
          '<span class="pause-square-level">' +
          (fusion ? 'FUSIÓN' : id === 'botin' ? '×' + level
            : level + '/' + AV.upgrades.maxFor(id)) + '</span>' +
          '<span class="pause-square-name">' + u.name + '</span>' +
          (grade && grade.mult > 1
            ? '<span class="build-square-grade">' + grade.icon + ' ' +
              grade.name + '</span>' : '') +
          (synergy ? '<span class="build-square-mark">◆</span>'
            : recommended ? '<span class="build-square-mark">★</span>' : '');
        btn.setAttribute('aria-label', u.name + (fusion ? ', fusión' :
          ', nivel ' + level + ' de ' + AV.upgrades.maxFor(id)) +
          (grade && grade.mult > 1 ? ', bonus de grado ' + grade.name : '') +
          '. Toca para ver su información');
        btn.addEventListener('click', function () { showPauseDetail(id); });
        grid.appendChild(btn);
      });
    }
    var st = AV.engine.playerStatsSnapshot(run);
    var stats = [
      ['♥ ' + st.hp + ' / ' + st.maxHp, 'Vida'],
      ['➤ ' + st.speed, 'Velocidad'],
      ['⚔ ' + st.damage, 'Daño por disparo'],
      ['≋ ' + fmtNum(st.fireRate, 2) + '/s', 'Cadencia'],
      ['✸ ' + st.projectiles, 'Proyectiles'],
      ['✦ ' + Math.round(st.critChance * 100) + '% ×' + fmtNum(st.critMult, 1), 'Crítico'],
      ['≫ ' + fmtNum(st.dashCooldown, 1) + ' s · ' + st.dashStock + '/' + st.dashCharges, 'Esquiva'],
      ['✚ ' + fmtNum(st.regen, 2) + '/s', 'Regeneración']
    ];
    if (st.shieldMax > 0 || st.shield > 0) {
      stats.push([st.shield + ' / ' + st.shieldMax, 'Escudo']);
    }
    if (st.armor > 0) stats.push(['−' + Math.round(st.armor * 100) + '%', 'Daño recibido']);
    if (st.sproutMax > 0) stats.push(['' + st.sproutMax, 'Brotes espinosos']);
    if (st.markPower > 0) stats.push(['+' + Math.round(st.markPower * 100) + '%', 'Daño a marcados']);
    if (st.pierce > 0) stats.push(['' + st.pierce, 'Perforación']);
    stats.push([st.weekly ? 'No funciona aquí'
      : st.secondLight ? 'Lista'
      : st.secondLightUsed ? 'Usada' : '—', 'Segunda Luz']);
    stats.push(['' + st.magnet, 'Imán de gemas']);
    stats.push(['Nvl ' + st.level + ' · ' + st.xpPct + '%', 'Siguiente carta']);
    stats.push([run.endless ? '∞ Infinito · ciclo ' + run.cycle : st.difficultyName,
      'Dificultad · Guardián ' + (st.bossesDefeatedInRun + 1) + '/20']);
    stats.push([st.bossName, st.worldName]);
    $('pauseStats').innerHTML = stats.map(function (row) {
      return '<div class="pause-stat"><strong>' + row[0] + '</strong><span>' + row[1] + '</span></div>';
    }).join('') +
      '<p class="pause-note">⚠ El anillo rojo del jefe quita 1/4 de tu ' +
      'vida actual al acercarte; el escudo frena como máximo la mitad ' +
      'de cada golpe de jefe y el resto va a tu vida.</p>';
  }

  function statBox(value, label) {
    return '<div><strong>' + value + '</strong><span>' + label + '</span></div>';
  }


  /* ---------- Dibujos SVG (Errantes, Guardianes, criaturas) ---------- */
  /* Retrato del Errante. Sin aspecto = default de siempre (así se ve
     SIEMPRE en el menú Errantes). Con aspecto de rama (Mejoras) tiñe
     capa/anillo y añade el detalle de la rama. */
  function characterSvg(def, aspect, aura) {
    var c = aspect ? aspect.color : def.color;
    var c2 = aspect ? aspect.color2 : def.color2;
    var extra = '';
    if (def.id === 'kael') {
      extra = '<path d="M44 30 L56 12 L58 30 L48 38 Z" fill="#e0f2fe"/><circle cx="18" cy="34" r="5" fill="#fff7ed"/>';
    } else if (def.id === 'lyra') {
      extra = '<path d="M32 2 L40 20 L24 20 Z" fill="' + c2 + '"/><ellipse cx="32" cy="21" rx="15" ry="4" fill="' + c + '"/>' +
        '<path d="M50 58 L54 24" stroke="#a5f3fc" stroke-width="3" stroke-linecap="round"/><circle cx="55" cy="20" r="6" fill="#bae6fd"/>';
    } else if (def.id === 'bram') {
      extra = '<path d="M18 16 Q10 8 8 18 Q16 20 20 24 Z M46 16 Q54 8 56 18 Q48 20 44 24 Z" fill="#fde68a"/>' +
        '<path d="M8 34 Q4 48 14 56 L20 44 L16 32 Z" fill="#92400e" stroke="#fbbf24" stroke-width="2"/>';
    } else if (def.id === 'nyx') {
      extra = '<path d="M48 28 L60 18 L54 34 Z M16 28 L4 18 L10 34 Z" fill="#f5d0fe"/>' +
        '<path d="M46 8 a9 9 0 1 0 6 14 a11 11 0 1 1-6-14" fill="#fde68a"/>';
    } else if (def.id === 'orin') {
      extra = '<circle cx="52" cy="40" r="8" fill="rgba(52,211,153,.35)" stroke="#6ee7b7" stroke-width="2"/>' +
        '<circle cx="49" cy="43" r="2.4" fill="#a7f3d0"/><circle cx="55" cy="36" r="1.8" fill="#a7f3d0"/>' +
        '<rect x="10" y="42" width="10" height="12" rx="3" fill="#065f46" stroke="#34d399" stroke-width="2"/>';
    } else if (def.id === 'sela') {
      extra = '<path d="M46 52 Q58 42 54 24 Q52 14 60 8" stroke="#65a30d" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M54 28 L61 25 L56 34 Z M56 16 L62 13 L58 21 Z" fill="#fda4af"/>' +
        '<ellipse cx="22" cy="12" rx="5" ry="10" fill="#a3e635" transform="rotate(-28 22 12)"/>' +
        '<ellipse cx="32" cy="8" rx="5" ry="11" fill="#84cc16"/>' +
        '<ellipse cx="42" cy="12" rx="5" ry="10" fill="#bef264" transform="rotate(28 42 12)"/>' +
        '<circle cx="32" cy="15" r="3.4" fill="#fda4af"/>' +
        '<path d="M12 56 Q10 44 15 38" stroke="#3f6212" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<circle cx="16" cy="34" r="7" fill="#a3e635" stroke="#ecfccb" stroke-width="1.6"/>' +
        '<ellipse cx="8" cy="28" rx="7" ry="3" fill="#ecfccb" transform="rotate(-35 8 28)"/>' +
        '<ellipse cx="24" cy="27" rx="7" ry="3" fill="#bef264" transform="rotate(35 24 27)"/>' +
        '<circle cx="13.5" cy="33" r="1.4" fill="#1a2e05"/><circle cx="18.5" cy="33" r="1.4" fill="#1a2e05"/>';
    } else if (def.id === 'iona') {
      extra = '<path d="M48 8 Q62 24 52 48" stroke="#facc15" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<path d="M48 8 L44 30 L52 48" stroke="#fff7ed" stroke-width="1.8" fill="none"/>' +
        '<path d="M38 30 L58 30" stroke="#fff7ed" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M62 30 L52 25 L54 30 L52 35 Z" fill="#fde68a"/>' +
        '<path d="M39 30 L31 24 L34 30 L31 36 Z" fill="#c4b5fd"/>' +
        '<circle cx="32" cy="9" r="7" fill="#05030f" stroke="#fde68a" stroke-width="2.4"/>' +
        '<path d="M32 2 L34 7 M25 5 L28 9 M39 5 L36 9" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="18" cy="18" r="2" fill="#fde68a"/><circle cx="46" cy="16" r="1.8" fill="#c4b5fd"/>';
    }
    var aspectArt = '';
    if (aspect) {
      var details = {
        halo: '<ellipse cx="32" cy="6" rx="11" ry="3.6" fill="none" stroke="#fde68a" stroke-width="2.6"/>' +
          '<circle cx="8" cy="30" r="2" fill="#fff7ed"/><circle cx="56" cy="30" r="2" fill="#fff7ed"/>',
        grietas: '<path d="M26 24 L30 34 L25 46 M38 22 L34 34 L40 48 M32 18 L31 30 L34 42" stroke="#c4b5fd" stroke-width="2" fill="none" stroke-linecap="round"/>' +
          '<circle cx="32" cy="38" r="3" fill="#000" stroke="#a78bfa" stroke-width="1.6"/>',
        rayos: '<path d="M10 18 L6 28 L11 28 L7 38 M54 18 L58 28 L53 28 L57 38" stroke="#bae6fd" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
        olas: '<path d="M6 48 Q14 42 22 48 Q30 54 38 48 Q46 42 58 48" stroke="#5eead4" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          '<circle cx="12" cy="24" r="2.4" fill="#ccfbf1"/><circle cx="52" cy="20" r="2" fill="#ccfbf1"/>',
        piedra: '<path d="M10 22 L18 16 L20 28 L12 32 Z M54 22 L46 16 L44 28 L52 32 Z" fill="#57534e" stroke="#fcd34d" stroke-width="1.8"/>',
        brasas: '<path d="M10 44 Q6 34 11 28 Q16 36 13 44 Z M54 44 Q50 34 55 28 Q60 36 57 44 Z" fill="#fb923c"/>' +
          '<circle cx="18" cy="14" r="2" fill="#fdba74"/><circle cx="47" cy="12" r="1.8" fill="#fdba74"/>',
        sombra: '<path d="M8 44 L14 28 L20 44 L14 38 Z M56 44 L50 28 L44 44 L50 38 Z" fill="rgba(46,16,101,.85)"/>' +
          '<circle cx="28" cy="24" r="1.8" fill="#f0abfc"/><circle cx="36" cy="24" r="1.8" fill="#f0abfc"/>',
        fauces: '<path d="M14 12 L18 20 L22 12 M42 12 L46 20 L50 12 M10 40 L17 44 L11 50 M54 40 L47 44 L53 50" fill="#fff1f2"/>',
        frascos: '<circle cx="11" cy="42" r="6" fill="rgba(52,211,153,.4)" stroke="#6ee7b7" stroke-width="2"/>' +
          '<circle cx="53" cy="46" r="5" fill="rgba(52,211,153,.4)" stroke="#6ee7b7" stroke-width="2"/>' +
          '<circle cx="24" cy="8" r="3.4" fill="rgba(110,231,183,.4)"/><circle cx="38" cy="6" r="2.6" fill="rgba(110,231,183,.35)"/>',
        anillos: '<ellipse cx="32" cy="34" rx="27" ry="10" fill="none" stroke="#a5b4fc" stroke-width="2.4" transform="rotate(-16 32 34)"/>' +
          '<circle cx="8" cy="24" r="2.6" fill="#e0e7ff"/><circle cx="56" cy="44" r="2.6" fill="#e0e7ff"/>',
        raices: '<path d="M18 52 Q10 58 6 62 M32 54 Q32 60 30 63 M46 52 Q54 58 58 62" stroke="#65a30d" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
          '<ellipse cx="10" cy="30" rx="7" ry="3" fill="#bef264" transform="rotate(-35 10 30)"/>' +
          '<ellipse cx="54" cy="30" rx="7" ry="3" fill="#a3e635" transform="rotate(35 54 30)"/>',
        esporas: '<circle cx="10" cy="28" r="3" fill="#bef264"/><circle cx="54" cy="24" r="2.6" fill="#fda4af"/>' +
          '<circle cx="14" cy="46" r="2.4" fill="#a3e635"/><circle cx="50" cy="48" r="3" fill="#bef264"/>' +
          '<circle cx="24" cy="8" r="2.2" fill="#fda4af"/><circle cx="42" cy="7" r="2.6" fill="#a3e635"/>',
        eclipse: '<circle cx="32" cy="8" r="9" fill="#05030f" stroke="#fde68a" stroke-width="2.6"/>' +
          '<ellipse cx="32" cy="36" rx="28" ry="10" fill="none" stroke="#c4b5fd" stroke-width="2.4" transform="rotate(-14 32 36)"/>',
        alba: '<path d="M32 2 L32 10 M14 8 L19 14 M50 8 L45 14 M6 26 L13 28 M58 26 L51 28" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/>' +
          '<circle cx="12" cy="48" r="2.4" fill="#fde68a"/><circle cx="52" cy="48" r="2.4" fill="#fbbf24"/>'
      };
      aspectArt = details[aspect.detail] || '';
    }
    var auraArt = '';
    if (aura) {
      auraArt = '<circle cx="32" cy="34" r="29" fill="none" stroke="' + aura.color +
        '" stroke-width="2.4" stroke-dasharray="4 7" opacity=".75"/>' +
        '<circle cx="8" cy="42" r="3" fill="' + aura.color + '"/>' +
        '<circle cx="56" cy="42" r="3" fill="' + aura.color2 + '"/>' +
        '<circle cx="14" cy="16" r="2.4" fill="' + aura.color2 + '"/>' +
        '<circle cx="50" cy="14" r="2.4" fill="' + aura.color + '"/>' +
        '<ellipse cx="32" cy="59" rx="18" ry="4" fill="' + aura.color + '" opacity=".35"/>';
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="27" fill="none" stroke="' + c + '" stroke-width="2" opacity=".45"/>' +
      auraArt +
      '<path d="M32 14 Q46 22 44 40 L50 60 L38 54 L32 62 L26 54 L14 60 L20 40 Q18 22 32 14 Z" fill="' + c2 + '"/>' +
      '<path d="M32 16 Q42 24 40 40 L32 50 L24 40 Q22 24 32 16 Z" fill="' + c + '"/>' +
      '<circle cx="32" cy="24" r="8" fill="#fff7ed"/>' +
      '<path d="M24 22 Q32 12 40 22 L40 18 Q32 10 24 18 Z" fill="' + c2 + '"/>' +
      '<circle cx="32" cy="38" r="4" fill="#ffffff"/>' + extra + aspectArt + '</svg>';
  }

  /* Retrato de cada Guardián: la misma silueta que en partida,
     reconocible por su nombre incluso en pequeño. */
  function bossSvg(boss, world, locked) {
    var c = locked ? '#475569' : boss.color;
    var dark = locked ? '#0f172a' : 'rgba(8,10,30,.94)';
    var pale = locked ? '#64748b' : '#fdf2f8';
    var gold = locked ? '#475569' : '#fbbf24';
    var art = '';
    switch (boss.id) {
      case 'vigia-sal':
        art = '<path d="M32 8 L52 16 L52 30 Z" fill="' + gold + '" opacity=".28"/>' +
          '<path d="M20 58 L26 24 L38 24 L44 58 Z" fill="' + c + '"/>' +
          '<rect x="23" y="36" width="18" height="5" fill="rgba(120,53,15,.9)"/>' +
          '<rect x="24" y="12" width="16" height="13" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M21 12 L33 3 L39 9 L43 12 Z" fill="' + c + '"/>' +
          '<circle cx="32" cy="18.5" r="5" fill="' + gold + '"/><circle cx="32" cy="18.5" r="2.2" fill="#12081f"/>' +
          '<path d="M14 58 L20 46 L24 58 Z M42 58 L47 48 L52 58 Z" fill="' + pale + '" opacity=".85"/>';
        break;
      case 'capitan-ahogado':
        art = '<path d="M32 16 Q50 22 48 42 L54 62 L40 55 L32 63 L24 55 L10 62 L16 42 Q14 22 32 16 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<circle cx="32" cy="28" r="10" fill="' + (locked ? '#334155' : '#a5f3fc') + '"/>' +
          '<path d="M24 34 Q25 46 22 54 M29 36 Q30 48 28 56 M35 36 Q34 48 36 56 M40 34 Q39 46 42 54" stroke="' + (locked ? '#334155' : '#22c55e') + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          '<path d="M13 20 Q20 8 32 8 Q44 8 51 20 L41 17 L23 17 Z" fill="' + (locked ? '#1e293b' : '#0c2a4a') + '" stroke="' + gold + '" stroke-width="2"/>' +
          '<circle cx="32" cy="13" r="3.4" fill="' + pale + '"/>' +
          '<circle cx="28" cy="27" r="2" fill="#12081f"/><circle cx="36" cy="27" r="2" fill="#12081f"/>' +
          '<g stroke="' + (locked ? '#64748b' : '#cbd5e1') + '" stroke-width="3" fill="none" stroke-linecap="round">' +
          '<circle cx="52" cy="34" r="3.6"/><path d="M52 38 L52 56 M46 43 L58 43 M43 49 Q52 60 61 49"/></g>';
        break;
      case 'leviatan-menor':
        art = '<path d="M8 52 Q6 30 24 26 Q42 22 46 36" stroke="' + (locked ? '#334155' : '#0f766e') + '" stroke-width="11" fill="none" stroke-linecap="round"/>' +
          '<path d="M54 52 Q40 62 22 56" stroke="' + c + '" stroke-width="9" fill="none" stroke-linecap="round"/>' +
          '<path d="M52 50 L62 40 L60 52 L63 60 Z" fill="' + c + '" opacity=".85"/>' +
          '<path d="M18 24 L24 12 L29 23 M32 21 L39 10 L43 22" fill="' + c + '" opacity=".85"/>' +
          '<ellipse cx="42" cy="30" rx="15" ry="11" fill="' + (locked ? '#1e293b' : '#115e59') + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<ellipse cx="45" cy="33" rx="9" ry="6" fill="#04201d"/>' +
          '<path d="M38 28 L41 33 L44 28 L47 33 L50 28 L52 32 L49 37 L46 33 L43 37 L40 33 Z" fill="' + pale + '"/>' +
          '<circle cx="35" cy="24" r="2.6" fill="' + gold + '"/>';
        break;
      case 'devorador-abisal':
        art = '<circle cx="32" cy="36" r="24" fill="' + dark + '" stroke="' + c + '" stroke-width="3"/>' +
          '<ellipse cx="32" cy="40" rx="16" ry="12" fill="#05020c" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M19 33 L23 40 L27 33 L31 40 L35 33 L39 40 L43 33 L45 38 L41 45 L37 39 L33 46 L29 39 L25 45 L21 39 Z" fill="' + pale + '"/>' +
          '<circle cx="32" cy="40" r="4.5" fill="' + c + '"/>' +
          '<circle cx="21" cy="22" r="2.6" fill="' + gold + '"/><circle cx="43" cy="22" r="2.6" fill="' + gold + '"/>' +
          '<path d="M16 18 L14 5 L24 12 L29 3 L34 12 L42 4 L46 13 L51 7 L49 19 Z" fill="' + (locked ? '#334155' : '#57534e') + '" stroke="' + gold + '" stroke-width="2"/>';
        break;
      case 'pastor-esporas':
        art = '<path d="M32 22 Q50 28 48 44 L54 62 L40 55 L32 63 L24 55 L10 62 L16 44 Q14 28 32 22 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<ellipse cx="32" cy="31" rx="10" ry="9" fill="#10240a"/>' +
          '<circle cx="28" cy="30" r="2.2" fill="' + c + '"/><circle cx="36" cy="30" r="2.2" fill="' + c + '"/>' +
          '<path d="M6 26 Q10 6 32 5 Q54 6 58 26 Q32 18 6 26 Z" fill="' + (locked ? '#334155' : '#65a30d') + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<ellipse cx="20" cy="15" rx="4.5" ry="2.8" fill="#fef9c3"/><ellipse cx="36" cy="11" rx="5" ry="3" fill="#fef9c3"/><ellipse cx="47" cy="18" rx="3.6" ry="2.2" fill="#fef9c3"/>' +
          '<path d="M54 62 L56 30" stroke="' + (locked ? '#334155' : '#4d7c0f') + '" stroke-width="3.4" stroke-linecap="round"/>' +
          '<circle cx="56" cy="24" r="6" fill="' + c + '"/><circle cx="54" cy="22" r="2" fill="#fff"/>' +
          '<circle cx="20" cy="47" r="4.4" fill="' + c + '"/><circle cx="44" cy="47" r="4.4" fill="' + c + '"/>';
        break;
      case 'ciervo-raices':
        art = '<path d="M24 18 Q14 8 12 2 M24 18 Q20 8 22 3 M22 12 L12 11 M40 18 Q50 8 52 2 M40 18 Q44 8 42 3 M42 12 L52 11" stroke="' + (locked ? '#334155' : '#4d7c0f') + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
          '<ellipse cx="12" cy="4" rx="4" ry="2.2" fill="' + c + '" transform="rotate(-40 12 4)"/>' +
          '<ellipse cx="52" cy="4" rx="4" ry="2.2" fill="' + c + '" transform="rotate(40 52 4)"/>' +
          '<path d="M22 44 Q20 58 14 63 M28 46 Q27 58 25 63 M36 46 Q37 58 39 63 M42 44 Q44 58 50 63" stroke="' + (locked ? '#334155' : '#3f6212') + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
          '<path d="M32 14 Q44 16 42 30 Q40 42 32 45 Q24 42 22 30 Q20 16 32 14 Z" fill="' + c + '" stroke="rgba(255,255,255,.6)" stroke-width="2"/>' +
          '<ellipse cx="32" cy="39" rx="6" ry="5" fill="' + (locked ? '#1e293b' : '#365314') + '"/>' +
          '<circle cx="26" cy="27" r="2.6" fill="' + gold + '"/><circle cx="38" cy="27" r="2.6" fill="' + gold + '"/>' +
          '<ellipse cx="15" cy="24" rx="7" ry="3.4" fill="' + c + '" transform="rotate(-38 15 24)"/>' +
          '<ellipse cx="49" cy="24" rx="7" ry="3.4" fill="' + c + '" transform="rotate(38 49 24)"/>';
        break;
      case 'viuda-loto':
        art = '<path d="M18 34 L6 24 L4 44 M18 44 L5 40 L5 58 M46 34 L58 24 L60 44 M46 44 L59 40 L59 58" stroke="' + (locked ? '#334155' : '#831843') + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
          '<path d="M32 18 Q48 24 46 42 L51 62 L39 55 L32 63 L25 55 L13 62 L18 42 Q16 24 32 18 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M32 8 Q50 18 47 48 Q32 38 17 48 Q14 18 32 8 Z" fill="rgba(255,255,255,.16)"/>' +
          '<ellipse cx="32" cy="29" rx="9" ry="11" fill="' + pale + '"/>' +
          '<circle cx="28.5" cy="28" r="2" fill="' + (locked ? '#334155' : '#db2777') + '"/><circle cx="35.5" cy="28" r="2" fill="' + (locked ? '#334155' : '#db2777') + '"/>' +
          '<path d="M28.5 31 L28 37 M35.5 31 L36 37" stroke="#140410" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path d="M18 16 Q16 6 22 4 Q25 11 24 17 M26 13 Q26 3 32 2 Q38 3 38 13 M40 17 Q39 11 42 4 Q48 6 46 16" fill="' + c + '"/>' +
          '<circle cx="32" cy="13" r="3.2" fill="' + gold + '"/>';
        break;
      case 'madre-raices':
        art = '<path d="M26 50 Q14 58 5 60 M38 50 Q50 58 59 60 M28 54 Q20 62 14 63 M36 54 Q44 62 50 63" stroke="' + (locked ? '#334155' : '#14532d') + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
          '<path d="M20 34 Q8 28 5 18 M44 34 Q56 28 59 18" stroke="' + (locked ? '#334155' : '#14532d') + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
          '<path d="M24 24 L21 56 L43 56 L40 24 Q32 19 24 24 Z" fill="' + c + '" stroke="rgba(255,255,255,.55)" stroke-width="2.2"/>' +
          '<circle cx="27" cy="33" r="2.8" fill="' + gold + '"/><circle cx="37" cy="33" r="2.8" fill="' + gold + '"/>' +
          '<ellipse cx="32" cy="42" rx="4.6" ry="6" fill="#052e16" stroke="' + (locked ? '#475569' : '#a3e635') + '" stroke-width="2"/>' +
          '<ellipse cx="32" cy="52" rx="3.6" ry="4.8" fill="' + (locked ? '#475569' : '#bef264') + '"/>' +
          '<circle cx="16" cy="17" r="11" fill="' + (locked ? '#1e293b' : '#15803d') + '"/>' +
          '<circle cx="48" cy="17" r="11" fill="' + (locked ? '#1e293b' : '#15803d') + '"/>' +
          '<circle cx="32" cy="12" r="13" fill="' + (locked ? '#273549' : '#16a34a') + '"/>' +
          '<circle cx="20" cy="13" r="2.4" fill="' + (locked ? '#64748b' : '#f9a8d4') + '"/><circle cx="36" cy="8" r="2.4" fill="' + pale + '"/><circle cx="47" cy="15" r="2.4" fill="' + (locked ? '#64748b' : '#f9a8d4') + '"/>';
        break;
      case 'centinela-prisma':
        art = '<path d="M32 18 Q50 24 48 42 L54 62 L40 55 L32 63 L24 55 L10 62 L16 42 Q14 24 32 18 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M10 30 L4 16 L16 22 Z M54 30 L60 16 L48 22 Z" fill="' + c + '" opacity=".9"/>' +
          '<path d="M32 4 L43 15 L40 30 L32 35 L24 30 L21 15 Z" fill="' + (locked ? '#1e293b' : '#0c4a6e') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M32 4 L43 15 L32 20 L21 15 Z" fill="' + c + '" opacity=".75"/>' +
          '<ellipse cx="32" cy="24" rx="7" ry="2.8" fill="#031525"/><ellipse cx="32" cy="24" rx="4.4" ry="1.6" fill="' + c + '"/>' +
          '<path d="M32 36 L46 45 L42 58 L32 63 L22 58 L18 45 Z" fill="' + (locked ? '#1e293b' : 'rgba(8,47,73,.96)') + '" stroke="' + c + '" stroke-width="2.8"/>' +
          '<path d="M32 36 L46 45 L32 51 L18 45 Z" fill="' + c + '" opacity=".5"/>' +
          '<circle cx="32" cy="49" r="4.6" fill="' + c + '"/><circle cx="32" cy="49" r="2" fill="#12081f"/>';
        break;
      case 'duelista-espejo':
        art = '<path d="M18 52 L8 20 M46 52 L56 20" stroke="' + (locked ? '#64748b' : '#e0f2fe') + '" stroke-width="3.4" stroke-linecap="round"/>' +
          '<path d="M32 20 Q48 26 46 42 L51 62 L39 55 L32 63 L25 55 L13 62 L18 42 Q16 26 32 20 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M32 38 L40 47 L32 59 L24 47 Z" fill="' + (locked ? '#334155' : 'rgba(224,242,254,.9)') + '"/>' +
          '<ellipse cx="32" cy="24" rx="11" ry="14" fill="' + (locked ? '#334155' : '#eef2ff') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M32 10 A11 14 0 0 1 32 38 Z" fill="' + (locked ? '#1e293b' : '#312e81') + '"/>' +
          '<path d="M32 10 L34 18 L30 25 L33 32 L32 38" stroke="rgba(30,27,75,.9)" stroke-width="2" fill="none"/>' +
          '<circle cx="27.5" cy="22" r="1.9" fill="#1e1b4b"/><circle cx="36.5" cy="22" r="1.9" fill="#e0f2fe"/>' +
          '<ellipse cx="45" cy="9" rx="3.4" ry="8" fill="' + c + '" transform="rotate(32 45 9)"/>';
        break;
      case 'arquitecto-roto':
        art = '<rect x="7" y="7" width="50" height="50" fill="none" stroke="' + c + '" stroke-width="2.4" opacity=".65" transform="rotate(12 32 32)"/>' +
          '<circle cx="32" cy="32" r="28" fill="none" stroke="' + c + '" stroke-width="2" stroke-dasharray="7 5" opacity=".55"/>' +
          '<path d="M32 24 Q48 30 46 44 L51 62 L39 55 L32 63 L25 55 L13 62 L18 44 Q16 30 32 24 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M21 22 L32 13 L43 22 L43 34 L32 40 L21 34 Z" fill="' + (locked ? '#1e293b' : '#3730a3') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M21 22 L32 13 L43 22 L32 27 Z" fill="' + c + '" opacity=".8"/>' +
          '<circle cx="32" cy="30" r="4" fill="' + (locked ? '#64748b' : '#a5f3fc') + '"/><circle cx="32" cy="30" r="1.8" fill="#12081f"/>' +
          '<path d="M32 45 L21 61 M32 45 L43 61" stroke="' + (locked ? '#64748b' : '#e2e8f0') + '" stroke-width="3.2" stroke-linecap="round"/>' +
          '<circle cx="32" cy="45" r="3.4" fill="' + gold + '"/>' +
          '<path d="M19 57 Q32 65 45 57" stroke="' + gold + '" stroke-width="2.4" fill="none"/>';
        break;
      case 'reina-fragmentada':
        art = '<path d="M32 30 L46 42 L40 62 L24 62 L18 42 Z" fill="' + (locked ? '#1e293b' : '#701a75') + '" stroke="' + c + '" stroke-width="2.4"/>' +
          '<path d="M32 30 L46 42 L32 48 Z M18 42 L32 48 L24 62 Z M32 48 L40 62 L24 62 Z" fill="' + c + '" opacity=".55"/>' +
          '<path d="M52 62 L54 34" stroke="' + gold + '" stroke-width="3.2" stroke-linecap="round"/>' +
          '<path d="M54 20 L59 28 L54 35 L49 28 Z" fill="' + c + '"/>' +
          '<ellipse cx="32" cy="24" rx="9.5" ry="11.5" fill="' + pale + '"/>' +
          '<path d="M33 13 L31 20 L34 26 L32 34" stroke="' + (locked ? '#334155' : '#701a75') + '" stroke-width="2" fill="none"/>' +
          '<circle cx="28" cy="23" r="2" fill="' + (locked ? '#334155' : '#d946ef') + '"/><circle cx="36" cy="23" r="2" fill="' + (locked ? '#334155' : '#d946ef') + '"/>' +
          '<path d="M19 15 L17 4 L25 10 L32 2 L39 10 L47 4 L45 15 Z" fill="' + gold + '"/>' +
          '<path d="M8 34 L12 26 L15 35 L11 40 Z M52 14 L56 8 L58 16 L54 20 Z" fill="' + c + '" opacity=".85"/>';
        break;
      case 'capataz-brasas':
        art = '<path d="M48 58 L58 24" stroke="' + (locked ? '#475569' : '#92400e') + '" stroke-width="4.4" stroke-linecap="round"/>' +
          '<path d="M46 10 L63 14 L60 27 L43 23 Z" fill="' + (locked ? '#334155' : '#44403c') + '" stroke="' + gold + '" stroke-width="2.4"/>' +
          '<path d="M32 10 L52 21 L52 45 L32 60 L12 45 L12 21 Z" fill="' + c + '"/>' +
          '<path d="M32 20 L44 27 L44 41 L32 49 L20 41 L20 27 Z" fill="' + dark + '"/>' +
          '<circle cx="32" cy="40" r="7" fill="' + (locked ? '#1e293b' : '#451a03') + '" stroke="' + gold + '" stroke-width="2.2"/>' +
          '<circle cx="32" cy="40" r="3.4" fill="' + (locked ? '#64748b' : '#fdba74') + '"/>' +
          '<circle cx="26" cy="28" r="2.4" fill="' + (locked ? '#64748b' : '#fde68a') + '"/><circle cx="38" cy="28" r="2.4" fill="' + (locked ? '#64748b' : '#fde68a') + '"/>' +
          '<path d="M16 16 L10 6 L20 12 M48 16 L54 6 L44 12" fill="' + (locked ? '#334155' : '#57534e') + '" stroke="' + gold + '" stroke-width="1.8"/>';
        break;
      case 'madre-fuelle':
        art = '<path d="M32 6 L52 24 L46 50 L32 60 L18 50 L12 24 Z" fill="' + (locked ? '#1e293b' : '#7c2d12') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M16 26 L32 33 L48 26 M18 38 L32 45 L46 38" stroke="' + gold + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<path d="M26 52 L38 52 L34 62 L30 62 Z" fill="' + (locked ? '#334155' : '#44403c') + '" stroke="' + gold + '" stroke-width="2"/>' +
          '<circle cx="32" cy="63" r="2.6" fill="' + (locked ? '#64748b' : '#fdba74') + '"/>' +
          '<circle cx="25" cy="19" r="2.4" fill="' + (locked ? '#64748b' : '#fde68a') + '"/><circle cx="39" cy="19" r="2.4" fill="' + (locked ? '#64748b' : '#fde68a') + '"/>' +
          '<ellipse cx="32" cy="30" rx="5" ry="7" fill="' + (locked ? '#0f172a' : '#451a03') + '" stroke="' + c + '" stroke-width="2"/>' +
          '<path d="M24 10 L16 3 M40 10 L48 3" stroke="' + (locked ? '#475569' : '#92400e') + '" stroke-width="3.6" stroke-linecap="round"/>' +
          '<circle cx="15" cy="3" r="3" fill="' + gold + '"/><circle cx="49" cy="3" r="3" fill="' + gold + '"/>';
        break;
      case 'fundidor-ciego':
        art = '<path d="M10 24 L54 24 L46 54 L38 62 L26 62 L18 54 Z" fill="' + (locked ? '#1e293b' : '#450a0a') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<ellipse cx="32" cy="24" rx="22" ry="6.5" fill="' + (locked ? '#334155' : '#f97316') + '" stroke="' + (locked ? '#475569' : '#fca5a5') + '" stroke-width="2.2"/>' +
          '<ellipse cx="26" cy="23" rx="8" ry="2.6" fill="' + (locked ? '#475569' : '#fde68a') + '"/>' +
          '<circle cx="32" cy="13" r="10.5" fill="' + (locked ? '#334155' : '#57534e') + '" stroke="' + c + '" stroke-width="2.4"/>' +
          '<path d="M21 10 L43 7 L43 14 L21 17 Z" fill="' + (locked ? '#0f172a' : '#292524') + '" stroke="' + gold + '" stroke-width="1.8"/>' +
          '<path d="M43 10 L54 17" stroke="' + (locked ? '#334155' : '#292524') + '" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M14 38 L4 48 M50 38 L60 48" stroke="' + (locked ? '#475569' : '#44403c') + '" stroke-width="4.4" stroke-linecap="round"/>' +
          '<path d="M20 46 L32 52 L44 46" stroke="' + (locked ? '#64748b' : '#f97316') + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
        break;
      case 'primer-herrero':
        art = '<g fill="' + (locked ? '#475569' : '#e2e8f0') + '" stroke="' + gold + '" stroke-width="1.6">' +
          '<path d="M14 16 L17 4 L20 16 Z M24 13 L28 1 L32 13 Z M35 13 L39 1 L43 13 Z M45 16 L48 4 L51 16 Z"/></g>' +
          '<path d="M32 22 Q50 28 48 44 L54 62 L40 55 L32 63 L24 55 L10 62 L16 44 Q14 28 32 22 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<circle cx="32" cy="20" r="10" fill="' + (locked ? '#334155' : '#78716c') + '" stroke="' + c + '" stroke-width="2.4"/>' +
          '<circle cx="28" cy="19" r="2.2" fill="' + (locked ? '#64748b' : '#fdba74') + '"/><circle cx="36" cy="19" r="2.2" fill="' + (locked ? '#64748b' : '#fdba74') + '"/>' +
          '<path d="M14 42 L38 42 L50 47 L38 51 L38 57 L43 61 L21 61 L26 57 L26 51 L14 49 Z" fill="' + (locked ? '#1e293b' : '#292524') + '" stroke="' + gold + '" stroke-width="2.2"/>' +
          '<circle cx="32" cy="46" r="3.6" fill="' + (locked ? '#64748b' : '#fdba74') + '"/>';
        break;
      case 'aprendiz-turno':
        art = '<path d="M46 58 L56 28" stroke="' + (locked ? '#475569' : '#92400e') + '" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M45 15 L60 18 L57 29 L42 26 Z" fill="' + (locked ? '#334155' : '#57534e') + '" stroke="' + gold + '" stroke-width="2.2"/>' +
          '<path d="M28 28 Q44 33 43 46 L48 62 L36 56 L28 63 L20 56 L8 62 L13 46 Q12 33 28 28 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.4"/>' +
          '<path d="M18 36 L38 36 L41 58 L15 58 Z" fill="' + (locked ? '#1e293b' : '#451a03') + '" stroke="' + c + '" stroke-width="2"/>' +
          '<circle cx="28" cy="20" r="10" fill="' + (locked ? '#334155' : '#d6d3d1') + '" stroke="' + c + '" stroke-width="2.4"/>' +
          '<path d="M17 15 L39 15 L36 10 L20 10 Z" fill="' + (locked ? '#1e293b' : '#92400e') + '" stroke="' + gold + '" stroke-width="1.8"/>' +
          '<circle cx="24" cy="21" r="2.1" fill="' + c + '"/><circle cx="32" cy="21" r="2.1" fill="' + c + '"/>';
        break;
      case 'fuelle-roto':
        art = '<path d="M32 7 L52 25 L46 49 L32 58 L18 49 L12 25 Z" fill="' + (locked ? '#1e293b' : '#7c2d12') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M16 27 L32 34 L48 27 M18 39 L32 46 L46 39" stroke="' + gold + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<path d="M26 51 L38 51 L34 61 L30 61 Z" fill="' + (locked ? '#334155' : '#44403c') + '" stroke="' + gold + '" stroke-width="2"/>' +
          '<circle cx="25" cy="20" r="2.3" fill="' + (locked ? '#64748b' : '#fde68a') + '"/><circle cx="39" cy="20" r="2.3" fill="' + (locked ? '#64748b' : '#fde68a') + '"/>' +
          '<path d="M40 12 L52 5" stroke="' + (locked ? '#334155' : '#292524') + '" stroke-width="3.4" stroke-linecap="round"/>';
        break;
      case 'crisol-andante':
        art = '<path d="M20 50 L14 62 M44 50 L50 62" stroke="' + (locked ? '#475569' : '#44403c') + '" stroke-width="4.4" stroke-linecap="round"/>' +
          '<path d="M10 20 L54 20 L46 52 L18 52 Z" fill="' + (locked ? '#1e293b' : '#450a0a') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<ellipse cx="32" cy="20" rx="22" ry="6.5" fill="' + (locked ? '#334155' : '#f97316') + '" stroke="' + (locked ? '#475569' : '#fca5a5') + '" stroke-width="2.2"/>' +
          '<ellipse cx="27" cy="19" rx="8" ry="2.6" fill="' + (locked ? '#475569' : '#fde68a') + '"/>' +
          '<circle cx="25" cy="35" r="2.5" fill="' + (locked ? '#64748b' : '#fdba74') + '"/><circle cx="39" cy="35" r="2.5" fill="' + (locked ? '#64748b' : '#fdba74') + '"/>' +
          '<ellipse cx="32" cy="44" rx="5" ry="3" fill="' + (locked ? '#0f172a' : '#1c1917') + '"/>';
        break;
      case 'espada-sin-dueno':
        art = '<path d="M32 2 L37 20 L35 42 L29 42 L27 20 Z" fill="' + (locked ? '#475569' : '#e2e8f0') + '" stroke="' + gold + '" stroke-width="2"/>' +
          '<path d="M32 6 L32 40" stroke="' + (locked ? '#64748b' : '#f97316') + '" stroke-width="2.4"/>' +
          '<path d="M16 44 L48 44" stroke="' + gold + '" stroke-width="4.4" stroke-linecap="round"/>' +
          '<path d="M32 44 L32 56" stroke="' + (locked ? '#334155' : '#451a03') + '" stroke-width="5" stroke-linecap="round"/>' +
          '<circle cx="32" cy="60" r="4.4" fill="' + (locked ? '#334155' : '#f97316') + '" stroke="' + (locked ? '#64748b' : '#fde68a') + '" stroke-width="2"/>' +
          '<circle cx="32" cy="24" r="3" fill="' + (locked ? '#64748b' : '#fdba74') + '"/>' +
          '<path d="M12 30 L16 18 L19 32 Z M52 30 L48 18 L45 32 Z" fill="' + (locked ? '#334155' : '#d6d3d1') + '" stroke="' + c + '" stroke-width="1.8"/>';
        break;
      case 'heraldo-hueco':
        art = '<ellipse cx="32" cy="38" rx="29" ry="10" fill="none" stroke="' + c + '" stroke-width="3" opacity=".8" transform="rotate(-14 32 38)"/>' +
          '<path d="M32 14 Q50 20 48 42 L54 62 L40 55 L32 63 L24 55 L10 62 L16 42 Q14 20 32 14 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<circle cx="32" cy="46" r="10" fill="#03010a" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M25 42 A8 8 0 0 1 38 40 M38 51 A8 8 0 0 1 26 52" stroke="' + c + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<circle cx="32" cy="46" r="3" fill="#000" stroke="' + gold + '" stroke-width="1.8"/>' +
          '<path d="M32 4 Q47 10 44 27 Q40 35 32 33 Q24 35 20 27 Q17 10 32 4 Z" fill="' + (locked ? '#1e293b' : '#2e1065') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<ellipse cx="32" cy="21" rx="8.5" ry="10.5" fill="#020108"/>' +
          '<circle cx="28.5" cy="20" r="2.1" fill="' + c + '"/><circle cx="35.5" cy="20" r="2.1" fill="' + c + '"/>' +
          '<ellipse cx="32" cy="28" rx="2.6" ry="4" fill="#000" stroke="' + c + '" stroke-width="1.6"/>';
        break;
      case 'gemelos-eclipse':
        art = '<circle cx="32" cy="24" r="19" fill="rgba(10,6,24,.92)" stroke="' + gold + '" stroke-width="2.6"/>' +
          '<path d="M32 34 Q48 38 47 48 L52 62 L40 56 L32 63 L24 56 L12 62 L17 48 Q16 38 32 34 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.4"/>' +
          '<path d="M32 34 L32 63 L24 56 L12 62 L17 48 Q16 38 32 34 Z" fill="' + (locked ? '#273549' : '#713f12') + '" opacity=".9"/>' +
          '<g fill="' + (locked ? '#475569' : '#f59e0b') + '">' +
          '<path d="M20 12 L22 5 L25 12 Z M13 19 L7 15 L14 13 Z M13 29 L6 30 L12 25 Z"/></g>' +
          '<circle cx="23" cy="24" r="10" fill="' + (locked ? '#475569' : '#facc15') + '"/>' +
          '<circle cx="20" cy="22" r="1.9" fill="#451a03"/><circle cx="26.5" cy="22" r="1.9" fill="#451a03"/>' +
          '<path d="M19 28 Q23 31 27 28" stroke="#92400e" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
          '<circle cx="42" cy="24" r="10" fill="' + (locked ? '#64748b' : '#e2e8f0') + '"/>' +
          '<circle cx="46.5" cy="21.5" r="8" fill="rgba(15,23,42,.94)"/>' +
          '<circle cx="38" cy="22" r="1.9" fill="' + (locked ? '#334155' : '#38bdf8') + '"/>';
        break;
      case 'carcelero-estrellas':
        art = '<path d="M32 18 Q50 24 48 42 L54 62 L40 55 L32 63 L24 55 L10 62 L16 42 Q14 24 32 18 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M15 30 L49 54 M49 30 L15 54" stroke="' + (locked ? '#475569' : '#94a3b8') + '" stroke-width="3" stroke-dasharray="4 3"/>' +
          '<rect x="26" y="38" width="12" height="11" rx="2.5" fill="' + gold + '"/>' +
          '<path d="M28 38 A4.5 4.5 0 0 1 36 38" stroke="' + (locked ? '#64748b' : '#cbd5e1') + '" stroke-width="2.6" fill="none"/>' +
          '<circle cx="32" cy="43" r="2" fill="#451a03"/>' +
          '<circle cx="32" cy="33" r="27" fill="none" stroke="' + (locked ? '#475569' : '#94a3b8') + '" stroke-width="3"/>' +
          '<path d="M14 14 L14 52 M32 6 L32 60 M50 14 L50 52" stroke="' + (locked ? '#475569' : '#94a3b8') + '" stroke-width="2.4" opacity=".8"/>' +
          '<path d="M21 12 L24 24 L20 36 L24 48 L21 58 L28 60 L32 48 L36 60 L43 58 L40 48 L44 36 L40 24 L43 12 L36 10 L32 20 L28 10 Z" fill="none"/>' +
          '<path d="M21 26 L21 12 Q32 5 43 12 L43 26 Z" fill="' + (locked ? '#1e293b' : '#1e293b') + '" stroke="' + c + '" stroke-width="2.4"/>' +
          '<circle cx="27.5" cy="19" r="2.1" fill="' + gold + '"/><circle cx="36.5" cy="19" r="2.1" fill="' + gold + '"/>' +
          '<circle cx="14" cy="20" r="2.2" fill="#fef9c3"/><circle cx="51" cy="42" r="2.2" fill="#fef9c3"/><circle cx="16" cy="48" r="2" fill="#fef9c3"/>' +
          '<g stroke="' + gold + '" stroke-width="3" fill="none" stroke-linecap="round">' +
          '<circle cx="55" cy="30" r="4"/><path d="M55 34 L55 50 M55 44 L60 44 M55 50 L61 50"/></g>';
        break;
      case 'hambre-primera':
        art = '<path d="M14 44 Q6 38 4 28 M50 44 Q58 38 60 28 M18 54 Q10 54 5 48 M46 54 Q54 54 59 48" stroke="' + (locked ? '#334155' : '#4c0519') + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
          '<path d="M18 18 L13 6 L23 13 L28 3 L33 12 L40 3 L44 13 L52 7 L48 19 Z" fill="' + (locked ? '#1e293b' : '#2a0a1e') + '" stroke="' + c + '" stroke-width="2"/>' +
          '<circle cx="32" cy="36" r="23" fill="' + dark + '" stroke="' + c + '" stroke-width="2.8"/>' +
          '<path d="M14 27 L19 34 L23 26 L27 34 L31 26 L35 34 L39 26 L43 34 L47 27 L49 34 L44 41 L40 35 L36 43 L32 36 L28 43 L24 35 L20 41 L15 35 Z" fill="' + pale + '"/>' +
          '<ellipse cx="32" cy="38" rx="21" ry="7.5" fill="none" stroke="' + gold + '" stroke-width="3.4" transform="rotate(-14 32 38)"/>' +
          '<ellipse cx="32" cy="38" rx="25" ry="9.5" fill="none" stroke="' + (locked ? '#475569' : '#f472b6') + '" stroke-width="2.4" opacity=".8" transform="rotate(-14 32 38)"/>' +
          '<circle cx="32" cy="36" r="11.5" fill="#000" stroke="' + gold + '" stroke-width="2.6"/>' +
          '<circle cx="16" cy="24" r="2.2" fill="' + c + '"/><circle cx="48" cy="24" r="2.2" fill="' + c + '"/>';
        break;
      case 'bruto-ceniza':
        art = '<path d="M14 58 L18 34 L12 24 L24 18 L28 8 L38 8 L44 18 L54 25 L47 35 L50 58 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M18 34 L30 27 L38 35 L47 35 L43 47 L28 52 L20 45 Z" fill="' + c + '" opacity=".72"/>' +
          '<circle cx="27" cy="24" r="2.6" fill="' + gold + '"/><circle cx="40" cy="24" r="2.6" fill="' + gold + '"/>' +
          '<path d="M25 39 L31 44 L36 38 L42 44" stroke="#fff7ed" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<path d="M12 16 L18 7 L20 18 M50 14 L57 6 L55 19 M32 7 L35 1 L39 8" fill="' + c + '"/>' +
          '<circle cx="20" cy="52" r="2.4" fill="' + gold + '"/><circle cx="45" cy="53" r="2" fill="' + gold + '"/>';
        break;
      case 'raiz-hambrienta':
        art = '<path d="M32 58 Q28 42 32 30 Q36 42 32 58 M32 48 Q18 46 10 56 M32 42 Q47 40 55 51 M31 36 Q17 32 9 22 M34 34 Q48 29 56 18" stroke="' + (locked ? '#334155' : '#3f6212') + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
          '<ellipse cx="32" cy="25" rx="15" ry="13" fill="' + dark + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<ellipse cx="32" cy="28" rx="9" ry="6" fill="#0c1a02"/>' +
          '<path d="M24 24 L27 30 L30 24 L33 30 L36 24 L39 30 L41 24" stroke="' + pale + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
          '<circle cx="25" cy="18" r="2.4" fill="' + gold + '"/><circle cx="39" cy="18" r="2.4" fill="' + gold + '"/>' +
          '<ellipse cx="18" cy="12" rx="7" ry="3.4" fill="' + c + '" transform="rotate(-34 18 12)"/>' +
          '<ellipse cx="46" cy="10" rx="7" ry="3.4" fill="' + c + '" transform="rotate(30 46 10)"/>';
        break;
      case 'duelista-menor':
        art = '<path d="M18 54 L8 18 M46 54 L56 18" stroke="' + (locked ? '#64748b' : '#e0f2fe') + '" stroke-width="3.2" stroke-linecap="round"/>' +
          '<path d="M32 18 Q47 24 45 41 L50 60 L39 54 L32 62 L25 54 L14 60 L19 41 Q17 24 32 18 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M32 5 L42 17 L32 29 L22 17 Z" fill="' + (locked ? '#1e293b' : 'rgba(224,242,254,.92)') + '" stroke="' + c + '" stroke-width="2.4"/>' +
          '<path d="M32 5 L32 29 L22 17 Z" fill="' + c + '" opacity=".55"/>' +
          '<circle cx="27" cy="16" r="1.9" fill="#164e63"/><circle cx="37" cy="16" r="1.9" fill="#164e63"/>' +
          '<path d="M32 38 L39 47 L32 57 L25 47 Z" fill="' + c + '"/>';
        break;
      case 'heraldo-menor':
        art = '<ellipse cx="32" cy="40" rx="27" ry="9" fill="none" stroke="' + c + '" stroke-width="2.8" opacity=".8" transform="rotate(-14 32 40)"/>' +
          '<path d="M32 16 Q48 22 46 41 L51 60 L39 54 L32 62 L25 54 L13 60 L18 41 Q16 22 32 16 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M32 4 Q44 9 42 23 Q39 31 32 29 Q25 31 22 23 Q20 9 32 4 Z" fill="' + (locked ? '#1e293b' : '#500724') + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<circle cx="27" cy="18" r="2.1" fill="' + pale + '"/><circle cx="37" cy="18" r="2.1" fill="' + pale + '"/>' +
          '<path d="M27 25 L37 25" stroke="' + pale + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<circle cx="32" cy="46" r="8" fill="#03010a" stroke="' + gold + '" stroke-width="2.2"/>' +
          '<circle cx="32" cy="46" r="2.6" fill="' + c + '"/>';
        break;
      case 'campana-ahogada':
        art = '<path d="M32 6 L32 12" stroke="' + (locked ? '#64748b' : '#94a3b8') + '" stroke-width="3.4" stroke-linecap="round"/>' +
          '<circle cx="32" cy="14" r="4" fill="none" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M24 18 Q16 24 15 40 L11 50 L53 50 L49 40 Q48 24 40 18 Z" fill="' + c + '" stroke="rgba(255,255,255,.65)" stroke-width="2.4"/>' +
          '<rect x="12" y="45" width="40" height="5" fill="' + dark + '"/>' +
          '<path d="M18 50 Q17 57 19 61 M27 50 Q28 57 26 62 M37 50 Q36 57 38 62 M46 50 Q47 57 45 61" stroke="' + (locked ? '#334155' : '#22c55e') + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          '<circle cx="32" cy="56" r="5" fill="' + (locked ? '#334155' : '#7dd3fc') + '"/><circle cx="32" cy="56" r="2.2" fill="#12081f"/>' +
          '<circle cx="25" cy="31" r="2.2" fill="' + pale + '"/><circle cx="39" cy="31" r="2.2" fill="' + pale + '"/>';
        break;
      case 'cartografo-ciego':
        art = '<path d="M32 18 Q50 24 48 42 L54 62 L40 55 L32 63 L24 55 L10 62 L16 42 Q14 24 32 18 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M16 54 Q26 40 34 46 Q44 52 46 60" stroke="' + gold + '" stroke-width="2.2" stroke-dasharray="4 3" fill="none"/>' +
          '<circle cx="32" cy="26" r="10" fill="' + pale + '"/>' +
          '<rect x="21" y="21" width="22" height="6" rx="2" fill="' + (locked ? '#334155' : '#78350f') + '" transform="rotate(-6 32 24)"/>' +
          '<circle cx="32" cy="44" r="11" fill="' + pale + '" stroke="' + c + '" stroke-width="2.8"/>' +
          '<path d="M32 36 L35 44 L32 52 L29 44 Z" fill="' + (locked ? '#475569' : '#dc2626') + '"/>' +
          '<path d="M24 44 L32 41 L40 44 L32 47 Z" fill="' + (locked ? '#64748b' : '#334155') + '"/>' +
          '<circle cx="32" cy="44" r="2" fill="' + gold + '"/>';
        break;
      case 'sembradora-dientes':
        art = '<path d="M20 52 Q14 60 10 62 M28 55 Q26 61 24 63 M36 55 Q38 61 40 63 M44 52 Q50 60 54 62" stroke="' + (locked ? '#334155' : '#3f6212') + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
          '<ellipse cx="10" cy="30" rx="10" ry="5" fill="' + (locked ? '#334155' : '#65a30d') + '" transform="rotate(-38 10 30)"/>' +
          '<ellipse cx="54" cy="30" rx="10" ry="5" fill="' + (locked ? '#334155' : '#65a30d') + '" transform="rotate(38 54 30)"/>' +
          '<ellipse cx="32" cy="40" rx="16" ry="20" fill="' + c + '" stroke="rgba(255,255,255,.55)" stroke-width="2.4"/>' +
          '<ellipse cx="32" cy="24" rx="13" ry="10" fill="#0c1a02" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M21 19 L25 26 L29 19 L33 26 L37 19 L41 26 L44 20 L42 29 L38 24 L34 30 L30 24 L26 29 L22 24 Z" fill="' + pale + '"/>' +
          '<circle cx="25" cy="40" r="2.4" fill="' + (locked ? '#64748b' : '#d9f99d') + '"/><circle cx="39" cy="40" r="2.4" fill="' + (locked ? '#64748b' : '#d9f99d') + '"/>' +
          '<path d="M22 50 L27 50 L24.5 58 Z M29.5 50 L34.5 50 L32 60 Z M37 50 L42 50 L39.5 58 Z" fill="' + pale + '"/>' +
          '<path d="M32 14 Q32 8 35 5" stroke="' + (locked ? '#334155' : '#65a30d') + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          '<ellipse cx="27" cy="6" rx="6" ry="3" fill="' + c + '" transform="rotate(-35 27 6)"/>' +
          '<ellipse cx="41" cy="4" rx="6" ry="3" fill="' + (locked ? '#475569' : '#bef264') + '" transform="rotate(30 41 4)"/>';
        break;
      case 'relojero-hueco':
        art = '<path d="M32 20 Q50 26 48 44 L54 62 L40 55 L32 63 L24 55 L10 62 L16 44 Q14 26 32 20 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<circle cx="32" cy="24" r="10" fill="' + pale + '"/>' +
          '<circle cx="27.5" cy="23" r="2" fill="#12081f"/>' +
          '<circle cx="37" cy="23" r="4.4" fill="none" stroke="' + gold + '" stroke-width="2.2"/>' +
          '<circle cx="37" cy="23" r="1.8" fill="' + gold + '"/>' +
          '<circle cx="32" cy="46" r="14" fill="' + pale + '" stroke="' + c + '" stroke-width="3.2"/>' +
          '<path d="M32 35 L32 38 M32 54 L32 57 M21 46 L24 46 M40 46 L43 46" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>' +
          '<path d="M32 46 L32 37 M32 46 L39 50" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M32 46 L26 40" stroke="' + (locked ? '#64748b' : '#dc2626') + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<circle cx="32" cy="46" r="2.2" fill="' + gold + '"/>' +
          '<circle cx="11" cy="36" r="7" fill="none" stroke="' + (locked ? '#475569' : '#94a3b8') + '" stroke-width="3.4" stroke-dasharray="4 3"/>' +
          '<circle cx="53" cy="36" r="7" fill="none" stroke="' + (locked ? '#475569' : '#94a3b8') + '" stroke-width="3.4" stroke-dasharray="4 3"/>';
        break;
      case 'duquesa-humo':
        art = '<circle cx="13" cy="26" r="9" fill="' + (locked ? '#273549' : '#8b7bb8') + '" opacity=".55"/>' +
          '<circle cx="51" cy="24" r="10" fill="' + (locked ? '#273549' : '#8b7bb8') + '" opacity=".5"/>' +
          '<circle cx="10" cy="46" r="8" fill="' + (locked ? '#1e293b' : '#6d5ba8') + '" opacity=".5"/>' +
          '<circle cx="54" cy="48" r="8" fill="' + (locked ? '#1e293b' : '#6d5ba8') + '" opacity=".5"/>' +
          '<path d="M32 20 Q48 26 46 44 L51 62 L39 55 L32 63 L25 55 L13 62 L18 44 Q16 26 32 20 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<ellipse cx="32" cy="26" rx="9" ry="11" fill="' + pale + '"/>' +
          '<path d="M21 16 L32 12 L43 16 L47 42 Q32 34 17 42 Z" fill="rgba(221,214,254,.35)"/>' +
          '<circle cx="28.5" cy="25" r="2" fill="' + (locked ? '#334155' : '#7c3aed') + '"/><circle cx="35.5" cy="25" r="2" fill="' + (locked ? '#334155' : '#7c3aed') + '"/>' +
          '<path d="M21 15 L24 5 L29 11 L32 3 L35 11 L40 5 L43 15 Z" fill="' + (locked ? '#334155' : '#4c1d95') + '" stroke="' + c + '" stroke-width="2"/>' +
          '<path d="M44 54 L38 36 L46 34 L50 30 L52 38 L58 36 L54 54 Z" fill="' + c + '" opacity=".92"/>' +
          '<circle cx="46" cy="54" r="2.6" fill="' + gold + '"/>';
        break;
      case 'arponero-sin-mar':
        art = '<path d="M32 20 Q50 26 48 44 L54 62 L40 55 L32 63 L24 55 L10 62 L16 44 Q14 26 32 20 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<circle cx="32" cy="26" r="10" fill="' + (locked ? '#334155' : '#99f6e4') + '"/>' +
          '<path d="M25 32 Q26 42 24 48 M30 34 Q30 44 29 50 M35 34 Q34 44 35 50 M40 32 Q38 42 40 48" stroke="' + pale + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          '<circle cx="28" cy="24" r="2" fill="#12081f"/><path d="M34 21 L39 26" stroke="#04201d" stroke-width="2.6" stroke-linecap="round"/>' +
          '<ellipse cx="32" cy="16" rx="18" ry="4.6" fill="' + (locked ? '#1e293b' : '#134e4a') + '" stroke="' + c + '" stroke-width="2"/>' +
          '<path d="M22 15 L25 5 L39 5 L42 15 Z" fill="' + (locked ? '#273549' : '#0f766e') + '"/>' +
          '<path d="M52 58 L56 18" stroke="' + (locked ? '#64748b' : '#a16207') + '" stroke-width="3.6" stroke-linecap="round"/>' +
          '<path d="M57 6 L61 16 L57 14 L53 17 Z" fill="' + pale + '"/>' +
          '<path d="M52 58 Q42 64 34 58" stroke="' + (locked ? '#475569' : '#cbd5e1') + '" stroke-width="2.2" stroke-dasharray="3.4 2.6" fill="none"/>';
        break;
      case 'vidriero-ciego':
        art = '<path d="M14 18 L18 8 L21 18 Z M46 14 L50 5 L53 15 Z M8 40 L13 32 L15 42 Z" fill="' + c + '" opacity=".9"/>' +
          '<path d="M25 14 L25 26 Q15 32 16 46 Q17 60 32 60 Q47 60 48 46 Q49 32 39 26 L39 14 Z" fill="' + (locked ? '#1e293b' : 'rgba(103,232,249,.4)') + '" stroke="' + c + '" stroke-width="2.8"/>' +
          '<rect x="25" y="6" width="14" height="9" rx="2" fill="' + (locked ? '#334155' : '#a16207') + '"/>' +
          '<path d="M22 34 Q20 46 23 55" stroke="rgba(255,255,255,.8)" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
          '<path d="M38 30 L32 42 L40 52" stroke="rgba(224,242,254,.85)" stroke-width="2" fill="none"/>' +
          '<circle cx="32" cy="46" r="7.5" fill="' + (locked ? '#273549' : 'rgba(103,232,249,.55)') + '"/>' +
          '<circle cx="32" cy="46" r="3.4" fill="' + (locked ? '#64748b' : '#a5f3fc') + '"/><circle cx="32" cy="46" r="1.6" fill="#12081f"/>' +
          '<path d="M23 32 L29 35 M35 35 L41 32" stroke="#083344" stroke-width="2.6" stroke-linecap="round"/>' +
          '<path d="M50 58 L57 40" stroke="' + (locked ? '#64748b' : '#94a3b8') + '" stroke-width="3.2" stroke-linecap="round"/>' +
          '<circle cx="58" cy="35" r="5" fill="' + (locked ? '#334155' : 'rgba(165,243,252,.8)') + '"/>';
        break;
      case 'cantor-del-fondo':
        art = '<path d="M32 22 Q50 28 48 46 L54 62 L40 55 L32 63 L24 55 L10 62 L16 46 Q14 28 32 22 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<path d="M16 48 Q32 43 48 48 M16 53 Q32 48 48 53 M16 58 Q32 53 48 58" stroke="' + gold + '" stroke-width="1.8" fill="none" opacity=".75"/>' +
          '<circle cx="32" cy="28" r="13" fill="' + (locked ? '#273549' : '#500724') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<ellipse cx="32" cy="32" rx="8" ry="7" fill="#1a020d" stroke="' + c + '" stroke-width="2.2"/>' +
          '<path d="M25 27 L28 32 L31 27 L34 32 L37 27 L39 31 L36 36 L33 32 L30 36 L27 32 Z" fill="' + pale + '"/>' +
          '<path d="M21 20 L27 22 M37 22 L43 20" stroke="' + (locked ? '#64748b' : '#fda4af') + '" stroke-width="2.8" stroke-linecap="round"/>' +
          '<ellipse cx="12" cy="18" rx="3.6" ry="2.8" fill="' + gold + '" transform="rotate(-25 12 18)"/>' +
          '<path d="M15 17 L15 7 L20 10" stroke="' + gold + '" stroke-width="2.4" fill="none"/>' +
          '<ellipse cx="52" cy="14" rx="3.6" ry="2.8" fill="' + gold + '" transform="rotate(-25 52 14)"/>' +
          '<path d="M55 13 L55 3 L60 6" stroke="' + gold + '" stroke-width="2.4" fill="none"/>';
        break;
      case 'lampara-rota':
        art = '<path d="M22 16 Q32 4 42 16" stroke="' + c + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
          '<circle cx="32" cy="24" r="11" fill="' + (locked ? '#1e293b' : '#451a03') + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<circle cx="32" cy="24" r="6" fill="' + gold + '"/><circle cx="32" cy="24" r="2.4" fill="#12081f"/>' +
          '<path d="M20 60 L25 36 L39 36 L44 60 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M23 47 L41 47" stroke="' + c + '" stroke-width="3"/>' +
          '<path d="M10 60 L15 48 L19 60 Z M45 60 L50 50 L54 60 Z" fill="' + pale + '" opacity=".85"/>';
        break;
      case 'grumete-sin-barco':
        art = '<path d="M32 20 Q47 26 45 42 L50 61 L39 55 L32 62 L25 55 L14 61 L19 42 Q17 26 32 20 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<circle cx="32" cy="27" r="9" fill="' + (locked ? '#334155' : '#a5f3fc') + '"/>' +
          '<path d="M21 21 L32 11 L43 21 L37 19 L27 19 Z" fill="' + (locked ? '#1e293b' : '#0c2a4a') + '" stroke="' + gold + '" stroke-width="2"/>' +
          '<circle cx="28.5" cy="27" r="1.9" fill="#12081f"/><circle cx="35.5" cy="27" r="1.9" fill="#12081f"/>' +
          '<circle cx="52" cy="40" r="7" fill="none" stroke="' + pale + '" stroke-width="3"/>' +
          '<circle cx="52" cy="40" r="3.6" fill="none" stroke="' + pale + '" stroke-width="2.4"/>' +
          '<path d="M52 47 L52 58 M47 53 Q52 61 57 53" stroke="' + pale + '" stroke-width="2.8" fill="none" stroke-linecap="round"/>';
        break;
      case 'aleta-hundida':
        art = '<ellipse cx="32" cy="46" rx="24" ry="12" fill="' + dark + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<path d="M26 40 Q30 12 50 8 Q40 26 44 42 Z" fill="' + c + '" stroke="rgba(255,255,255,.6)" stroke-width="2"/>' +
          '<path d="M10 46 L2 34 L6 46 L2 58 Z" fill="' + c + '" opacity=".85"/>' +
          '<ellipse cx="44" cy="49" rx="9" ry="5.5" fill="#04201d" stroke="' + c + '" stroke-width="2"/>' +
          '<path d="M37 46 L40 51 L43 46 L46 51 L49 46" stroke="' + pale + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
          '<circle cx="24" cy="42" r="2.5" fill="' + gold + '"/>';
        break;
      case 'jardinero-dormido':
        art = '<path d="M32 24 Q47 30 45 45 L50 61 L39 55 L32 62 L25 55 L14 61 L19 45 Q17 30 32 24 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<ellipse cx="32" cy="32" rx="9" ry="8" fill="#10240a"/>' +
          '<path d="M25 32 L29 34 M35 34 L39 32" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/>' +
          '<path d="M8 26 Q12 7 32 6 Q52 7 56 26 Q32 18 8 26 Z" fill="' + (locked ? '#334155' : '#65a30d') + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<ellipse cx="21" cy="15" rx="4.4" ry="2.7" fill="#fef9c3"/><ellipse cx="37" cy="11" rx="5" ry="3" fill="#fef9c3"/><ellipse cx="47" cy="18" rx="3.5" ry="2.1" fill="#fef9c3"/>' +
          '<path d="M48 48 L58 42 L60 52 L50 56 Z" fill="' + (locked ? '#1e293b' : '#365314') + '" stroke="' + c + '" stroke-width="2"/>';
        break;
      case 'yedra-corredora':
        art = '<path d="M14 52 Q6 34 20 26 M50 52 Q58 34 44 26 M32 58 Q30 44 32 36" stroke="' + (locked ? '#334155' : '#14532d') + '" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
          '<circle cx="32" cy="32" r="17" fill="' + dark + '" stroke="' + c + '" stroke-width="2.8"/>' +
          '<path d="M20 26 Q32 16 44 26 M20 40 Q32 50 44 40" stroke="' + c + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          '<ellipse cx="13" cy="14" rx="7" ry="3.4" fill="' + (locked ? '#334155' : '#4ade80') + '" transform="rotate(-38 13 14)"/>' +
          '<ellipse cx="51" cy="14" rx="7" ry="3.4" fill="' + (locked ? '#334155' : '#4ade80') + '" transform="rotate(38 51 14)"/>' +
          '<ellipse cx="32" cy="8" rx="7" ry="3.4" fill="' + c + '"/>' +
          '<circle cx="26" cy="31" r="2.5" fill="' + gold + '"/><circle cx="38" cy="31" r="2.5" fill="' + gold + '"/>';
        break;
      case 'petalo-errante':
        art = '<path d="M32 6 Q40 18 32 26 Q24 18 32 6 M52 16 Q52 30 42 33 Q40 20 52 16 M56 38 Q46 46 39 40 Q46 31 56 38 M44 56 Q34 54 33 45 Q43 44 44 56 M20 56 Q21 44 31 45 Q30 54 20 56 M8 38 Q18 31 25 40 Q18 46 8 38 M12 16 Q24 20 22 33 Q12 30 12 16" fill="' + c + '" opacity=".9"/>' +
          '<ellipse cx="32" cy="32" rx="11" ry="13" fill="' + pale + '" stroke="' + c + '" stroke-width="2.4"/>' +
          '<circle cx="28" cy="30" r="2" fill="' + (locked ? '#334155' : '#db2777') + '"/><circle cx="36" cy="30" r="2" fill="' + (locked ? '#334155' : '#db2777') + '"/>' +
          '<ellipse cx="32" cy="38" rx="2.8" ry="4" fill="#2a0618"/>';
        break;
      case 'mirilla-cristal':
        art = '<path d="M8 22 L4 8 L16 16 Z M56 22 L60 8 L48 16 Z" fill="' + c + '" opacity=".9"/>' +
          '<path d="M32 4 L52 32 L32 60 L12 32 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="3"/>' +
          '<path d="M32 4 L52 32 L32 32 Z" fill="' + c + '" opacity=".35"/>' +
          '<ellipse cx="32" cy="32" rx="13" ry="8" fill="#031525" stroke="' + c + '" stroke-width="2.4"/>' +
          '<circle cx="32" cy="32" r="5.5" fill="' + c + '"/><circle cx="32" cy="32" r="2.4" fill="#12081f"/>';
        break;
      case 'aprendiz-angulos':
        art = '<rect x="10" y="10" width="44" height="44" fill="none" stroke="' + c + '" stroke-width="3"/>' +
          '<rect x="17" y="17" width="30" height="30" fill="none" stroke="' + pale + '" stroke-width="1.8" opacity=".55"/>' +
          '<path d="M32 24 L18 56 M32 24 L46 56" stroke="' + pale + '" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M32 6 L43 26 L21 26 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.6"/>' +
          '<circle cx="32" cy="19" r="3.2" fill="' + gold + '"/><circle cx="32" cy="19" r="1.4" fill="#12081f"/>';
        break;
      case 'corte-menor':
        art = '<path d="M14 22 L10 6 L20 14 Z M26 16 L26 3 L33 13 Z M42 14 L50 4 L51 18 Z" fill="' + c + '" opacity=".85"/>' +
          '<path d="M32 22 Q48 28 46 44 L51 61 L39 55 L32 62 L25 55 L13 61 L18 44 Q16 28 32 22 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<ellipse cx="32" cy="31" rx="9.5" ry="11" fill="' + pale + '" stroke="' + c + '" stroke-width="2.3"/>' +
          '<circle cx="28.5" cy="30" r="1.9" fill="' + (locked ? '#334155' : '#a21caf') + '"/><circle cx="35.5" cy="30" r="1.9" fill="' + (locked ? '#334155' : '#a21caf') + '"/>' +
          '<path d="M28.5 37 L35.5 37" stroke="' + (locked ? '#64748b' : '#a21caf') + '" stroke-width="2.4" stroke-linecap="round"/>' +
          '<path d="M32 44 L38 51 L32 59 L26 51 Z" fill="' + c + '"/>';
        break;
      case 'crepusculo-menor':
        art = '<path d="M10 18 L4 12 M8 32 L1 32 M12 46 L6 52" stroke="' + gold + '" stroke-width="3.4" stroke-linecap="round"/>' +
          '<circle cx="32" cy="30" r="19" fill="' + (locked ? '#334155' : '#facc15') + '" stroke="rgba(255,255,255,.6)" stroke-width="2.4"/>' +
          '<path d="M32 11 A19 19 0 0 1 32 49 Z" fill="' + (locked ? '#1e293b' : '#1e1b4b') + '"/>' +
          '<circle cx="40" cy="21" r="6.5" fill="' + pale + '"/><circle cx="44" cy="19" r="5.5" fill="' + (locked ? '#1e293b' : '#1e1b4b') + '"/>' +
          '<circle cx="25" cy="28" r="2.2" fill="#12081f"/><circle cx="39" cy="28" r="2.2" fill="' + pale + '"/>' +
          '<ellipse cx="32" cy="38" rx="3.6" ry="2.6" fill="#12081f"/>' +
          '<path d="M18 62 L24 50 L40 50 L46 62 L38 57 L32 62 L26 57 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.2"/>';
        break;
      case 'cerrajero-fondo':
        art = '<path d="M32 20 Q47 26 45 42 L50 61 L39 55 L32 62 L25 55 L14 61 L19 42 Q17 26 32 20 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<circle cx="32" cy="27" r="9" fill="' + pale + '"/>' +
          '<path d="M22 21 L42 21 L39 13 L25 13 Z" fill="' + (locked ? '#1e293b' : '#334155') + '" stroke="' + c + '" stroke-width="2"/>' +
          '<circle cx="28.5" cy="27" r="1.9" fill="#12081f"/><circle cx="35.5" cy="27" r="1.9" fill="#12081f"/>' +
          '<path d="M24 44 Q24 36 32 36 Q40 36 40 44" stroke="' + gold + '" stroke-width="3.2" fill="none"/>' +
          '<rect x="22" y="44" width="20" height="15" rx="2" fill="' + (locked ? '#334155' : '#475569') + '" stroke="' + gold + '" stroke-width="2.4"/>' +
          '<circle cx="32" cy="50" r="2.6" fill="#0f172a"/><path d="M32 50 L32 56" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>' +
          '<circle cx="54" cy="26" r="5.5" fill="none" stroke="' + pale + '" stroke-width="2.6"/>' +
          '<path d="M54 32 L54 46 M54 41 L59 41 M54 46 L58 46" stroke="' + gold + '" stroke-width="2.8" stroke-linecap="round"/>';
        break;
      case 'fosa-respira':
        art = '<ellipse cx="32" cy="34" rx="27" ry="10" fill="none" stroke="' + gold + '" stroke-width="3" transform="rotate(-16 32 34)"/>' +
          '<ellipse cx="32" cy="34" rx="27" ry="10" fill="none" stroke="' + c + '" stroke-width="2.4" opacity=".8" transform="rotate(14 32 34)"/>' +
          '<circle cx="32" cy="34" r="16" fill="#000" stroke="' + gold + '" stroke-width="2.6"/>' +
          '<path d="M19 27 L23 33 L27 26 L31 32 L35 26 L39 32 L43 27 L41 36 L36 31 L32 37 L28 31 L23 36 Z" fill="' + pale + '"/>' +
          '<circle cx="22" cy="10" r="2.6" fill="' + c + '"/><circle cx="42" cy="10" r="2.6" fill="' + c + '"/>' +
          '<path d="M12 54 Q8 62 14 62 M52 54 Q56 62 50 62" stroke="' + (locked ? '#334155' : '#500724') + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
        break;
      default:
        art = '<path d="M32 12 Q50 18 48 38 L54 60 L40 52 L32 62 L24 52 L10 60 L16 38 Q14 18 32 12 Z" fill="' + dark + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<circle cx="32" cy="32" r="10" fill="' + c + '"/><circle cx="32" cy="32" r="4.5" fill="#12081f"/>';
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + art +
      (locked ? '<text x="32" y="61" text-anchor="middle" font-size="12" font-weight="800" fill="#94a3b8">???</text>' : '') +
      '</svg>';
  }

  /* Silueta misteriosa genérica: no revela forma, rasgos ni colores de
     lo que aún no has derrotado (variantes y Guardianes del Bestiario). */
  function mysterySvg() {
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M32 7 Q47 12 46 30 Q52 44 48 58 L39 52 L32 59 L25 52 L16 58 Q12 44 18 30 Q17 12 32 7 Z" ' +
      'fill="#182144" stroke="#5b6b8c" stroke-width="2.2"/>' +
      '<circle cx="26" cy="29" r="2.6" fill="#a8b6d4"/>' +
      '<circle cx="38" cy="29" r="2.6" fill="#a8b6d4"/>' +
      '<text x="32" y="50" text-anchor="middle" font-size="13" font-weight="800" fill="#cbd5e1">???</text>' +
      '</svg>';
  }

  /* Criatura del Bestiario; con `world` muestra su variante de ese mundo
     (color, apéndices y marcas), como se ve en partida. */
  function creatureSvg(entry, locked, world) {
    var colors = { chaser: '#f472b6', fast: '#fb923c', shooter: '#a78bfa', tank: '#f43f5e', elite: '#fbbf24' };
    var c = locked ? '#334155' : (world && world.palette.enemy[entry.kind]
      ? world.palette.enemy[entry.kind] : (colors[entry.kind] || '#94a3b8'));
    var body = '';
    if (entry.kind === 'fast') {
      body = '<path d="M56 32 L22 14 L30 32 L22 50 Z" fill="' + c + '"/><path d="M22 14 L10 8 L16 24 M22 50 L10 56 L16 40" fill="' + c + '" opacity=".7"/>';
    } else if (entry.kind === 'shooter') {
      body = '<path d="M32 8 L52 50 L12 50 Z" fill="' + c + '"/><circle cx="32" cy="38" r="11" fill="rgba(8,10,30,.75)"/>';
    } else if (entry.kind === 'tank') {
      body = '<path d="M32 6 L54 19 L54 45 L32 58 L10 45 L10 19 Z" fill="' + c + '"/>' +
        '<path d="M32 18 L44 25 L44 39 L32 46 L20 39 L20 25 Z" fill="' + (locked ? '#1e293b' : 'rgba(8,10,30,.72)') + '"/>' +
        '<path d="M14 14 Q8 4 4 12 M50 14 Q56 4 60 12" stroke="' + c + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
    } else {
      var spikes = '';
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        spikes += '<path d="M' + (32 + Math.cos(a) * 15) + ' ' + (32 + Math.sin(a) * 15) +
          ' L' + (32 + Math.cos(a) * 27) + ' ' + (32 + Math.sin(a) * 27) +
          ' L' + (32 + Math.cos(a + 0.5) * 15) + ' ' + (32 + Math.sin(a + 0.5) * 15) + ' Z" fill="' + c + '"/>';
      }
      body = spikes + '<circle cx="32" cy="32" r="17" fill="' + c + '"/>';
      if (entry.kind === 'elite') {
        body += '<path d="M20 14 L26 4 L32 12 L38 4 L44 14 L42 20 L22 20 Z" fill="' + (locked ? '#475569' : '#fde68a') + '"/>';
      }
    }
    var mark = '';
    if (world && !locked) {
      if (world.id === 'ceniza') {
        mark = '<path d="M18 22 L22 10 L26 22 Z M40 22 L44 12 L47 22 Z" fill="#fef3c7" opacity=".9"/>' +
          '<circle cx="42" cy="44" r="3" fill="#fb923c"/><circle cx="22" cy="47" r="2.4" fill="#fb923c"/>';
      } else if (world.id === 'jardin') {
        mark = '<path d="M32 18 Q32 10 35 6" stroke="#4ade80" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<ellipse cx="26" cy="8" rx="6" ry="3" fill="#4ade80" transform="rotate(-35 26 8)"/>' +
          '<ellipse cx="41" cy="6" rx="6" ry="3" fill="#a3e635" transform="rotate(30 41 6)"/>' +
          '<circle cx="21" cy="45" r="2.6" fill="#bef264"/><circle cx="44" cy="42" r="2.2" fill="#bef264"/>';
      } else if (world.id === 'cristal') {
        mark = '<path d="M32 2 L37 16 L32 21 L27 16 Z" fill="#e0f2fe"/>' +
          '<path d="M16 18 L20 9 L23 18 Z M41 18 L44 9 L48 18 Z" fill="#a5f3fc" opacity=".9"/>' +
          '<path d="M20 48 L32 41 L44 48" stroke="#e0f2fe" stroke-width="2.2" fill="none"/>';
      } else if (world.id === 'forja') {
        mark = '<path d="M17 20 L32 9 L47 20 L41 27 L23 27 Z" fill="#44403c" stroke="#fbbf24" stroke-width="2"/>' +
          '<circle cx="23" cy="20" r="2" fill="#fde68a"/><circle cx="41" cy="20" r="2" fill="#fde68a"/>' +
          '<circle cx="32" cy="15" r="2" fill="#fde68a"/>' +
          '<circle cx="20" cy="46" r="2.8" fill="#f97316"/><circle cx="45" cy="43" r="2.4" fill="#f97316"/>' +
          '<path d="M19 52 L32 46 L45 52" stroke="#e2e8f0" stroke-width="2.2" fill="none"/>';
      } else if (world.id === 'corazon') {
        mark = '<ellipse cx="32" cy="11" rx="11" ry="4" fill="none" stroke="#c084fc" stroke-width="2.4" transform="rotate(-16 32 11)"/>' +
          '<circle cx="32" cy="11" r="3.4" fill="#000" stroke="#fde68a" stroke-width="1.6"/>' +
          '<path d="M19 48 L27 42 L36 48 L45 43" stroke="#f43f5e" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
      }
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + body + mark +
      '<circle cx="27" cy="30" r="3.4" fill="#12081f"/><circle cx="38" cy="30" r="3.4" fill="#12081f"/>' +
      '<circle cx="27" cy="30" r="1.5" fill="' + (locked ? '#64748b' : '#fef9c3') + '"/>' +
      '<circle cx="38" cy="30" r="1.5" fill="' + (locked ? '#64748b' : '#fef9c3') + '"/>' +
      (locked ? '<text x="32" y="60" text-anchor="middle" font-size="12" font-weight="800" fill="#94a3b8">???</text>' : '') +
      '</svg>';
  }

  /* ---------------- Menú ---------------- */
  function renderMenu(save) {
    lastSave = save;
    $('versionLabel').textContent = 'v' + AV.CONFIG.version;
    $('menuShards').textContent = save.shards;
    $('menuVoid').textContent = save.voidFragments;
    var character = AV.data.characterById(save.selectedCharacter) || AV.CHARACTERS[0];
    /* Arriba, en la pastilla de nivel: Errante actual, rama y nivel.
       Sin línea inferior repetida. */
    var branchId = P.chosenBranch(save, character.id);
    var branch = branchId && AV.meta
      ? AV.meta.branchDef(character.id, branchId) : null;
    var wandererLabel = $('menuWandererLabel');
    if (wandererLabel) {
      wandererLabel.innerHTML = 'Errante Actual: <strong>' + character.name +
        '</strong> · ' + (branch ? 'Rama: ' + branch.name : 'Sin rama') +
        ' · Nvl <strong>' + P.wandererLevel(save) + '</strong>';
    }
    var progressEl = $('menuProgress');
    if (progressEl) {
      progressEl.textContent = '';
      progressEl.classList.add('hidden');
    }
    var cp = save.continueRun;
    var continueBtn = $('continueBtn');
    if (cp) {
      var cpChar = AV.data.characterById(cp.characterId) || character;
      var cpWorld = AV.data.worldById(cp.worldId);
      var fusions = AV.FUSIONS.filter(function (f) { return cp.build && cp.build[f.id]; }).length;
      $('continueSummary').textContent = cpChar.name + ' · ' +
        (cp.weekly ? 'Desafío semanal'
          : AV.data.difficultyById(cp.difficulty || 'normal').name) + ' · ' +
        (cpWorld ? cpWorld.name : '') + ' · Nvl ' + (1 + (cp.cardsChosen || 0)) +
        ' · ♥ ' + Math.ceil(cp.hp) +
        (fusions ? ' · ' + fusions + (fusions === 1 ? ' fusión' : ' fusiones') : '');
      continueBtn.classList.remove('hidden');
      $('playBtn').classList.remove('btn-primary');
    } else {
      continueBtn.classList.add('hidden');
      $('playBtn').classList.add('btn-primary');
    }
    var secondBtn = $('secondLightBtn');
    if (secondBtn) {
      var price = P.secondLightPrice();
      var ready = (save.secondLight || 0) >= 1;
      secondBtn.innerHTML = ready
        ? '<svg class="btn-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19"/></svg> <strong>Segunda Luz lista</strong>'
        : '<svg class="btn-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19"/></svg> Segunda Luz · ✧ <strong>' + price + '</strong>';
      secondBtn.classList.toggle('ready', ready);
      secondBtn.classList.toggle('unaffordable', !ready && save.shards < price);
      secondBtn.disabled = false;
      secondBtn.setAttribute('aria-label', ready
        ? 'Segunda Luz lista: ver explicación'
        : 'Ver Segunda Luz: cuesta ' + price +
          ' esquirlas y revive una vez con mitad de vida');
    }
    $('menuStats').textContent = save.stats.runs > 0
      ? save.stats.runs + (save.stats.runs === 1 ? ' descenso · ' : ' descensos · ') +
        save.stats.totalKills + ' enemigos derrotados · ' +
        save.stats.bosses + (save.stats.bosses === 1 ? ' Guardián derrotado' : ' Guardianes derrotados')
      : 'Empieza en la Costa de Ceniza.';
    fitNoScrollScreens();
  }

  /* Desafío semanal: modificadores y récord de la semana, hitos ✧
     y ◆ una vez por Eco y semana. */
  function renderWeekly(save) {
    lastSave = save;
    var card = $('weeklyDetails');
    if (!card || !AV.meta) return;
    var challenge = AV.meta.weeklyChallenge();
    var state = save.weekly && save.weekly.weekKey === challenge.weekKey
      ? save.weekly : null;
    var record = state && state.bestGuardians > 0
      ? 'Récord: ' + state.bestGuardians + '/20 Ecos · ' +
        U.formatTime(state.bestTime)
      : 'Sin récord esta semana.';
    var milestones = challenge.milestones.map(function (m) {
      var done = state && state.milestones && state.milestones[m.guardians];
      return '<span class="weekly-milestone' + (done ? ' done' : '') + '">' +
        (done ? '✓ ' : '') + m.guardians + ' Ecos · ✧ ' + m.shards + '</span>';
    }).join('');
    card.innerHTML =
      '<span class="weekly-head"><strong>' + challenge.name + '</strong>' +
      '<span class="weekly-week">' + challenge.weekKey + '</span></span>' +
      '<span class="weekly-mods">' + challenge.modifiers.map(function (m) {
        return '<span class="weekly-mod" title="' + m.desc + '">' +
          m.icon + ' ' + m.name + '</span>';
      }).join('') + '</span>' +
      '<span class="weekly-desc">' + challenge.modifiers.map(function (m) {
        return m.desc;
      }).join(' ') + '</span>' +
      '<span class="weekly-desc">Cada Eco da ◆ ' +
      AV.meta.WEEKLY_ECO_VOID + ' la primera vez esta semana; después, ' +
      'solo ✧. Te quedan ◆ ' +
      AV.meta.weeklyVoidRemaining(save, challenge) +
      ' por cobrar. Sin guardar ni huir; tu run guardada no se toca. ' +
      'Segunda Luz no funciona.</span>' +
      '<span class="weekly-milestones">' + milestones + '</span>' +
      '<span class="weekly-record">' + record + '</span>';
    var startBtn = $('startWeeklyBtn');
    if (startBtn) {
      startBtn.setAttribute('aria-label', 'Empezar el Desafío semanal: ' +
        challenge.modifiers.map(function (m) { return m.name; }).join(', '));
    }
  }

  /* Segunda Luz: tocarla solo abre esta ventana. Comprar cobra; cancelar,
     tener ya una o no llegar a ✧ no cobra nada. */
  function renderSecondLight(save) {
    lastSave = save;
    var price = P.secondLightPrice();
    var ready = (save.secondLight || 0) >= 1;
    var affordable = save.shards >= price;
    $('secondLightPrice').textContent = '✧ ' + price;
    $('secondLightShards').textContent = '✧ ' + save.shards;
    $('secondLightStatus').textContent = ready
      ? 'Ya tienes una.'
      : affordable
      ? 'Se cobrarán ✧ ' + price + '.'
      : 'Te faltan ✧ ' + (price - save.shards) + '.';
    var buyBtn = $('secondLightBuyBtn');
    buyBtn.disabled = ready || !affordable;
    buyBtn.textContent = ready ? 'Ya la tienes' : 'Comprar · ✧ ' + price;
  }

  /* ---------------- Mundos y Guardianes ---------------- */
  function renderWorlds(save, onSelectWorld) {
    lastSave = save;
    $('worldsVoid').textContent = save.voidFragments;
    $('worldsShards').textContent = save.shards;
    $('worldsTitle').textContent = 'Mundos hundidos';
    $('worldsSub').textContent = '20 Guardianes en orden con Empezar Run.';
    $('worldDetail').classList.add('hidden');
    $('worldsActions').classList.remove('hidden');
    $('worldDetailBackBtn').classList.add('hidden');
    var list = $('worldList');
    list.classList.remove('hidden');
    list.innerHTML = '';
    AV.WORLDS.forEach(function (world, wi) {
      var unlocked = P.isWorldUnlocked(save, wi);
      var prog = P.worldProgress(save, wi);
      var relic = AV.data.relicById(world.relicId);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'world-card' + (unlocked ? '' : ' locked');
      btn.style.setProperty('--accent', world.palette.accent);
      btn.disabled = !unlocked;
      var pips = world.bosses.map(function (b) {
        return '<i class="' + (P.isBossDefeated(save, b.id) ? 'on' : '') + '"></i>';
      }).join('');
      btn.innerHTML =
        '<span class="world-main"><strong>' + (unlocked ? '' : LOCK + ' ') + world.name + '</strong>' +
        '<span class="world-sub">' + world.subtitle + '</span>' +
        '<span class="world-desc">' + (unlocked ? world.desc
          : 'Derrota al Soberano anterior.') +
        '</span></span>' +
        '<span class="world-side"><span class="boss-pips">' + pips + '</span>' +
        '<span class="world-prog">' + prog.done + ' / ' + prog.total + ' Guardianes</span>' +
        '<span class="world-relic">' + (save.relics[relic.id] ? '♛ ' : '◇ ') + relic.name + '</span></span>';
      if (unlocked) btn.addEventListener('click', function () { onSelectWorld(world.id); });
      list.appendChild(btn);
    });
  }

  function renderWorldDetail(save, worldId, onEndless, onBackToWorlds) {
    var wi = AV.data.worldIndex(worldId);
    var world = AV.WORLDS[wi];
    var relic = AV.data.relicById(world.relicId);
    $('worldsVoid').textContent = save.voidFragments;
    $('worldsShards').textContent = save.shards;
    $('worldsTitle').textContent = world.name;
    $('worldsSub').textContent = world.subtitle + ' · Reliquia del Soberano: ' +
      relic.icon + ' ' + relic.name + (save.relics[relic.id] ? ' (obtenida)' : '') + ' — ' + relic.desc;
    $('worldList').classList.add('hidden');
    /* En la lista de Guardianes, «← Todos los mundos» va debajo del
       panel, como el botón Volver: siempre visible, sin tapar la
       lista. La run se empieza desde Mundos. */
    $('worldsActions').classList.add('hidden');
    var back = $('worldDetailBackBtn');
    back.textContent = '← Todos los mundos';
    back.onclick = onBackToWorlds;
    back.classList.remove('hidden');
    var detail = $('worldDetail');
    detail.classList.remove('hidden');
    detail.innerHTML = '';

    world.bosses.forEach(function (boss, bi) {
      var state = P.bossState(save, wi, bi);
      /* Sin spoilers: hasta derrotarlo no se ve su silueta real, su
         nombre, su título ni sus patrones. */
      var revealed = P.isBossRevealed(save, boss.id);
      var row = document.createElement('div');
      row.className = 'boss-row ' + state + (boss.final ? ' final' : '') +
        (revealed ? '' : ' unrevealed');
      row.style.setProperty('--accent', revealed ? boss.color : '#64748b');
      var stateLabel = state === 'defeated' ? '✓ Derrotado'
        : state === 'available' ? 'Sin derrotar' : 'Bloqueado';
      var record = save.endlessRecords && save.endlessRecords[boss.id];
      var recordText = revealed && record && record.bestCycle > 0
        ? ' · ∞ récord: ciclo ' + record.bestCycle + ' · ' + U.formatTime(record.bestTime) : '';
      var displayName = revealed ? boss.name : '???';
      var displayTitle = revealed ? boss.title
        : (boss.final ? 'Soberano sin revelar' : 'Guardián sin revelar');
      var displayDesc = revealed
        ? boss.desc + ' · oleadas ' + boss.waveSeconds + ' s' + recordText
        : 'Guardián ' + (bi + 1) + ' de ' + world.bosses.length + ' · ' + world.name +
          ' · oleadas ' + boss.waveSeconds + ' s';
      row.innerHTML =
        '<span class="boss-orb">' + (revealed ? bossSvg(boss, world, false) : mysterySvg()) + '</span>' +
        '<span class="boss-info"><strong>' + displayName + '</strong>' +
        '<span class="boss-title">' + displayTitle + '</span>' +
        '<span class="boss-desc">' + displayDesc + '</span></span>' +
        '<span class="boss-side"><span class="boss-state">' + stateLabel + '</span></span>';
      if (state === 'defeated') {
        var actions = document.createElement('span');
        actions.className = 'boss-actions';
        var endlessBtn = document.createElement('button');
        endlessBtn.type = 'button';
        endlessBtn.className = 'btn boss-btn endless-btn';
        endlessBtn.textContent = '∞ Infinito';
        endlessBtn.setAttribute('aria-label',
          'Modo infinito contra ' + boss.name + ': ciclos cada vez más duros, solo esquirlas');
        endlessBtn.addEventListener('click', function () { onEndless(world.id, boss.id); });
        actions.appendChild(endlessBtn);
        row.appendChild(actions);
      }
      detail.appendChild(row);
    });
  }

  /* ---------------- Descender: dificultad de la run completa ---------------- */
  function renderDifficulty(save, onPick) {
    lastSave = save;
    var list = $('difficultyList');
    list.innerHTML = '';
    P.runDifficultyStates(save).forEach(function (state) {
      var def = AV.data.difficultyById(state.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'difficulty-option diff-' + state.id +
        (state.cleared ? ' cleared' : '') + (state.unlocked ? '' : ' locked');
      btn.disabled = !state.unlocked;
      btn.dataset.difficulty = state.id;
      var rewardText = '◆ run entera: ' +
        P.runVoidTotal(state.id, true) + ' · repetida: ' +
        P.runVoidTotal(state.id, false) + ' (⅓ por Guardián)' +
        (state.id === 'hard' ? ' · esquirlas ×1,5'
          : state.id === 'nightmare' ? ' · esquirlas ×1,85' : '');
      var badge = state.cleared ? '✓ Completada'
        : state.unlocked ? 'Disponible' : state.lockReason;
      btn.innerHTML =
        '<span class="difficulty-icon">' + def.icon + '</span>' +
        '<span class="difficulty-main"><strong>' + def.name + '</strong>' +
        '<span class="difficulty-desc">' + def.desc + '</span>' +
        '<span class="difficulty-reward">' + rewardText + '</span></span>' +
        '<span class="difficulty-badge">' + badge + '</span>';
      btn.setAttribute('aria-label', 'Descender: run completa en ' + def.name +
        (state.unlocked ? '' : '. Bloqueada: ' + state.lockReason));
      if (state.unlocked) {
        btn.addEventListener('click', function () { onPick(state.id); });
      }
      list.appendChild(btn);
    });
  }

  /* ---------------- Errantes ---------------- */
  function characterStatsLine(def) {
    var s = {};
    Object.keys(AV.BASE_STATS).forEach(function (k) { s[k] = AV.BASE_STATS[k]; });
    Object.keys(def.stats).forEach(function (k) { s[k] = def.stats[k]; });
    var bits = ['♥ ' + s.maxHp, '⚔ ' + s.damage, '➤ ' + s.speed];
    if (s.chain > 0) bits.push('ϟ cadena');
    if (s.blades > 0) bits.push('✿ cuchilla');
    if (s.blast > 0) bits.push('✺ explosión');
    if (s.critChance >= 0.15) bits.push('✦ crítico ' + Math.round(s.critChance * 100) + '%');
    if (s.magnet >= 200) bits.push('◎ imán grande');
    if (s.sproutMax > 0) bits.push('❀ ' + s.sproutMax + ' brotes · ☠ veneno');
    if (s.markPower > 0) bits.push('☾ marca +' + Math.round(s.markPower * 100) + '% · perfora');
    return bits.join(' · ');
  }

  function renderCharacters(save, onBuy, onSelect) {
    lastSave = save;
    $('charactersVoid').textContent = save.voidFragments;
    var list = $('characterList');
    list.innerHTML = '';
    AV.CHARACTERS.forEach(function (def) {
      var owned = P.ownsCharacter(save, def.id);
      var selected = save.selectedCharacter === def.id;
      var row = document.createElement('div');
      row.className = 'char-card' + (selected ? ' selected' : '') + (owned ? '' : ' locked');
      row.style.setProperty('--accent', def.color);
      /* Aspecto SIEMPRE default aquí, aunque tenga rama elegida.
         Sin recomendadas ni sinergias en la ficha: eso se ve en las
         cartas, en Habilidades y en la pausa. */
      row.innerHTML =
        '<span class="char-orb">' + characterSvg(def) + '</span>' +
        '<span class="char-info"><strong>' + def.name + ' <em>' + def.title + '</em></strong>' +
        '<span class="char-passive">' + def.passive + '</span>' +
        '<span class="char-stats">' + characterStatsLine(def) +
        (owned ? ' · ◉ ' + P.wandererLevel(save, def.id) +
          ' · Nodos ' + P.treeNodeCount(save, def.id) : '') +
        '</span></span>';
      var btn = document.createElement('button');
      btn.type = 'button';
      if (selected) {
        btn.className = 'btn char-btn btn-primary';
        btn.textContent = '✓ Elegido';
        btn.disabled = true;
      } else if (owned) {
        btn.className = 'btn char-btn';
        btn.textContent = 'Elegir';
        btn.addEventListener('click', function () { onSelect(def.id); });
      } else {
        btn.className = 'btn char-btn' + (save.voidFragments >= def.price ? ' btn-primary' : '');
        btn.textContent = '◆ ' + def.price;
        btn.disabled = save.voidFragments < def.price;
        btn.setAttribute('aria-label', 'Despertar a ' + def.name + ' por ' + def.price + ' fragmentos');
        btn.addEventListener('click', function () { onBuy(def.id); });
      }
      row.appendChild(btn);
      list.appendChild(row);
    });
  }


  /* ---------------- Bestiario del Vacío (sin spoilers) ----------------
     Una variante solo se ve si derrotaste a ese tipo en ese mundo; un
     Guardián solo muestra su verdadera forma si ya cayó. Lo demás es
     silueta misteriosa con «???», sin rasgos ni colores que lo revelen. */
  var bestiaryTab = 'creatures';
  var bestiarySave = null;
  function renderBestiary(save, tab) {
    /* Al abrirlo (llega el guardado) empieza en Criaturas; las pestañas
       vuelven a pintar con el mismo guardado sin salir de la pantalla. */
    if (save) { bestiarySave = save; if (!tab) bestiaryTab = 'creatures'; }
    if (tab === 'creatures' || tab === 'ecos' || tab === 'bosses') bestiaryTab = tab;
    save = bestiarySave;
    if (!save) return;
    var creatureTotal = 0, creatureFound = 0, bossTotal = 0, bossFound = 0;
    var sunkTotal = (AV.SUNK_ECOS || []).length, sunkFound = 0;
    var voidTotal = (AV.WEEKLY_ECOS || []).length, voidFound = 0;
    var ecoTotal = sunkTotal + voidTotal, ecoFound = 0;
    AV.BESTIARY_COMMON.forEach(function (entry) {
      if (entry.kind === 'elite') {
        creatureTotal += 1;
        if (P.isCreatureUnlocked(save, entry.id)) creatureFound += 1;
      } else {
        AV.WORLDS.forEach(function (w) {
          creatureTotal += 1;
          if (P.isVariantUnlocked(save, entry.id, w.id)) creatureFound += 1;
        });
      }
    });
    AV.WORLDS.forEach(function (world) {
      world.bosses.forEach(function (boss) {
        bossTotal += 1;
        if (P.isBossRevealed(save, boss.id)) bossFound += 1;
      });
    });
    (AV.SUNK_ECOS || []).forEach(function (sunk) {
      if (P.isSunkEcoRevealed(save, sunk.id)) sunkFound += 1;
    });
    (AV.WEEKLY_ECOS || []).forEach(function (eco) {
      if (P.isEcoRevealed(save, eco.id)) voidFound += 1;
    });
    ecoFound = sunkFound + voidFound;
    document.querySelectorAll('[data-bestiary-tab]').forEach(function (btn) {
      var active = btn.dataset.bestiaryTab === bestiaryTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.textContent = btn.dataset.bestiaryTab === 'bosses'
        ? 'Guardianes · ' + bossFound + '/' + bossTotal
        : btn.dataset.bestiaryTab === 'ecos'
          ? 'Ecos · ' + ecoFound + '/' + ecoTotal
          : 'Criaturas · ' + creatureFound + '/' + creatureTotal;
    });
    $('bestiaryProgress').textContent = bestiaryTab === 'bosses'
      ? bossFound + ' de ' + bossTotal +
        ' Guardianes descubiertos. Cada uno muestra su verdadera forma solo cuando cae.'
      : bestiaryTab === 'ecos'
        ? ecoFound + ' de ' + ecoTotal +
          ' Ecos descubiertos. Hundidos en run normal; del Vacío en el Desafío semanal.'
        : creatureFound + ' de ' + creatureTotal +
          ' criaturas descubiertas. Cada variante se revela al derrotarla en su mundo.';
    var list = $('bestiaryList');
    list.innerHTML = '';

    function groupTitle(text) {
      var h = document.createElement('h3');
      h.className = 'bestiary-group';
      h.textContent = text;
      list.appendChild(h);
    }
    /* Nombre del grupo de Ecos y, debajo, qué lo distingue. */
    function ecoGroupHead(name, desc, found, total) {
      var head = document.createElement('div');
      head.className = 'bestiary-eco-head';
      head.innerHTML = '<h3 class="bestiary-group">' + name + ' · ' +
        found + ' de ' + total + '</h3>' +
        '<p class="bestiary-group-desc">' + desc + '</p>';
      list.appendChild(head);
    }
    function card(svg, name, sub, desc, open, accent, extraHtml) {
      var div = document.createElement('div');
      div.className = 'bestiary-card' + (open ? '' : ' locked');
      div.style.setProperty('--accent', accent || '#64748b');
      div.innerHTML = '<span class="bestiary-art">' + svg + '</span>' +
        '<span class="bestiary-info"><strong>' + (open ? name : '???') + '</strong>' +
        (sub ? '<span class="bestiary-sub">' + (open ? sub : 'Sin descubrir') + '</span>' : '') +
        '<span class="bestiary-desc">' + desc + '</span>' + (extraHtml || '') + '</span>';
      list.appendChild(div);
    }

    if (bestiaryTab === 'creatures') {
    /* Como Guardianes: un bloque por mundo, con su contador y la
       variante de cada criatura en ese mundo. Una variante sigue en
       «???» hasta derrotarla allí, aunque ya la conozcas en otro
       mundo. La Élite no tiene variantes: cierra la lista. */
    var species = AV.BESTIARY_COMMON.filter(function (entry) {
      return entry.kind !== 'elite';
    });
    AV.WORLDS.forEach(function (world) {
      var worldFound = species.filter(function (entry) {
        return P.isVariantUnlocked(save, entry.id, world.id);
      }).length;
      groupTitle('Criaturas · ' + world.name + ' · ' + worldFound +
        ' de ' + species.length);
      species.forEach(function (entry) {
        var open = P.isVariantUnlocked(save, entry.id, world.id);
        card(open ? creatureSvg(entry, false, world) : mysterySvg(),
          entry.name, world.name,
          open ? entry.desc
            : 'Derrota a uno en este mundo para descubrir su ficha.',
          open, open ? world.palette.enemy[entry.kind] : '#475569');
      });
    });
    var elite = AV.BESTIARY_COMMON.filter(function (entry) {
      return entry.kind === 'elite';
    })[0];
    if (elite) {
      var eliteOpen = P.isCreatureUnlocked(save, elite.id);
      groupTitle('Criaturas · Todos los mundos · ' +
        (eliteOpen ? 1 : 0) + ' de 1');
      card(eliteOpen ? creatureSvg(elite, false) : mysterySvg(),
        elite.name, 'Todos los mundos',
        eliteOpen ? elite.desc
          : 'Derrota a una para descubrir su ficha.',
        eliteOpen, eliteOpen ? '#fbbf24' : '#475569');
    }
    } else if (bestiaryTab === 'ecos') {
    /* Dos tipos de Eco, cada uno con su descripción: Hundidos en run
       normal, por mundo; del Vacío solo en el Desafío semanal. */
    ecoGroupHead('Ecos Hundidos',
      'Salen a mitad de cada descenso en una run normal. Uno por Guardián.',
      sunkFound, sunkTotal);
    AV.WORLDS.forEach(function (world) {
      var ecos = P.sunkEcosForWorld(world.id);
      var worldFound = ecos.filter(function (sunk) {
        return P.isSunkEcoRevealed(save, sunk.id);
      }).length;
      groupTitle('Ecos Hundidos · ' + world.name + ' · ' +
        worldFound + ' de ' + ecos.length);
      ecos.forEach(function (sunk) {
        var open = P.isSunkEcoRevealed(save, sunk.id);
        card(open ? bossSvg(sunk, world, false) : mysterySvg(),
          sunk.name, sunk.title,
          open ? sunk.desc
            : 'Derrótalo a mitad de un descenso en este mundo para revelar su ficha.',
          open, open ? sunk.color : '#475569');
      });
    });
    ecoGroupHead('Ecos del Vacío',
      'Solo en el Desafío semanal. Rotan cada semana.',
      voidFound, voidTotal);
    (AV.WEEKLY_ECOS || []).forEach(function (eco) {
      var open = P.isEcoRevealed(save, eco.id);
      card(open ? bossSvg(eco, null, false) : mysterySvg(),
        eco.name, eco.title,
        open ? eco.bestiaryDesc
          : 'Un Eco del Vacío aún sin descubrir. Derrótalo en el Desafío semanal para revelar su ficha.',
        open, open ? eco.color : '#475569');
    });
    } else {
    AV.WORLDS.forEach(function (world) {
      var worldFound = world.bosses.filter(function (boss) {
        return P.isBossRevealed(save, boss.id);
      }).length;
      groupTitle('Guardianes · ' + world.name + ' · ' + worldFound +
        ' de ' + world.bosses.length);
      world.bosses.forEach(function (boss) {
        var open = P.isBossRevealed(save, boss.id);
        card(open ? bossSvg(boss, world, false) : mysterySvg(),
          boss.name, boss.title,
          open ? AV.BOSS_BESTIARY_DESC[boss.id]
            : 'Su verdadera forma sigue oculta. Derrota a este Guardián para revelarla.',
          open, open ? boss.color : '#475569');
      });
    });
    }
  }

  /* ---------------- Reliquias (en el Diario) y Habilidades ----------------
     Las reliquias ya no tienen pantalla propia: se ven en el Diario.
     Bloqueada = «???» sin revelar nombre ni mundo sin alcanzar. */
  function renderDiaryRelics(save) {
    var wrap = $('diaryRelics');
    if (!wrap) return;
    var owned = AV.RELICS.filter(function (r) { return save.relics[r.id]; }).length;
    var html = '<h3 class="bestiary-group">Reliquias · ' + owned + ' de ' +
      AV.RELICS.length + '</h3>';
    AV.RELICS.forEach(function (relic) {
      var has = !!save.relics[relic.id];
      var world = AV.data.worldById(relic.worldId);
      var wi = AV.data.worldIndex(relic.worldId);
      var worldOpen = P.isWorldUnlocked(save, wi);
      html += '<div class="relic-card' + (has ? ' owned' : ' locked') +
        '" style="--accent:' + (has ? world.palette.accent : '#475569') + '">' +
        '<span class="relic-icon">' + (has ? relic.icon : LOCK) + '</span>' +
        '<span class="relic-info"><strong>' + (has ? relic.name : '???') + '</strong>' +
        '<span>' + (has ? relic.desc + ' Se aplica siempre a todos tus Errantes.'
          : worldOpen
            ? 'Derrota al Soberano de ' + world.name + ' para recuperarla.'
            : 'Un Soberano aún sin alcanzar la guarda.') +
        '</span></span>' +
        '<span class="relic-state">' + (has ? '✓ Activa' : 'Sellada') + '</span></div>';
    });
    wrap.innerHTML = html;
  }

  /* Guía simple de habilidades y fusiones, desde los mismos datos que
     usa el juego (AV.upgrades.guide): nunca se desincroniza. Dos
     pestañas separadas, sin lista mezclada: abre en Habilidades. */
  var skillsFilter = 'skills';
  var skillsSave = null;
  function renderSkills(filter, save) {
    if (save) skillsSave = save;
    if (filter === 'skills' || filter === 'fusions') skillsFilter = filter;
    document.querySelectorAll('[data-skills-filter]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.skillsFilter === skillsFilter);
    });
    var guide = AV.upgrades.guide();
    var list = $('skillsList');
    list.innerHTML = '';
    function groupTitle(text) {
      var h = document.createElement('h3');
      h.className = 'bestiary-group';
      h.textContent = text;
      list.appendChild(h);
    }
    /* Recomendadas ★ y sinergias ◆ de tu Errante actual (y su rama). */
    var curChar = skillsSave
      ? AV.data.characterById(skillsSave.selectedCharacter) : null;
    var curBranch = curChar && skillsSave
      ? P.chosenBranch(skillsSave, curChar.id) : null;
    var sub = $('skillsSub');
    if (sub && curChar) {
      var branchDef = curBranch && AV.meta
        ? AV.meta.branchDef(curChar.id, curBranch) : null;
      sub.textContent = '★ Recomendada para ' + curChar.name +
        (branchDef ? ' (rama ' + branchDef.name + ')' : '') +
        ' · ◆ sinergia suya. Grados ×1,5 / ×2 / ×3.';
    }
    if (skillsFilter === 'skills') {
      groupTitle('Habilidades · ' + guide.skills.length);
      guide.skills.forEach(function (sk) {
        var recommended = curChar && AV.meta &&
          AV.meta.isRecommended(curChar.id, curBranch, sk.id);
        var div = document.createElement('div');
        div.className = 'skill-card' + (recommended ? ' is-recommended' : '');
        div.dataset.skillId = sk.id;
        div.innerHTML =
          '<span class="skill-icon">' + iconSvg(sk.icon) + '</span>' +
          '<span class="skill-info"><strong>' + sk.name +
          ' <em class="skill-max">máx. ' + sk.max + '</em></strong>' +
          (recommended
            ? '<span class="rec-tag">★ Recomendada para ' + curChar.name + '</span>'
            : '') +
          pips(0, false, sk.max) +
          '<span class="skill-simple">' + sk.simple + '</span>' +
          '<span class="skill-levels">' + sk.levels + '</span>' +
          '<span class="skill-meta">Fusiona con ' + sk.fusionWith +
          ' → ' + sk.fusionName +
          (sk.incompatibleWith
            ? ' · <em class="incompatible">Incompatible con ' +
              sk.incompatibleWith + '</em>'
            : '') +
          '</span></span>';
        list.appendChild(div);
      });
    }
    if (skillsFilter === 'fusions') {
      groupTitle('Fusiones · ' + guide.fusions.length);
      guide.fusions.forEach(function (f) {
        var synergy = curChar && AV.meta
          ? AV.meta.synergyFor(curChar.id, f.id) : null;
        var synergyNames = AV.meta ? AV.meta.synergyCharacters(f.id) : [];
        var div = document.createElement('div');
        div.className = 'skill-card is-fusion' + (synergy ? ' is-synergy' : '');
        div.dataset.fusionId = f.id;
        div.dataset.fusionVisual = f.visual || '';
        div.innerHTML =
          '<span class="skill-icon">' + iconSvg(f.icon) + '</span>' +
          '<span class="skill-info"><strong>' + f.name + '</strong>' +
          (synergy
            ? '<span class="synergy-tag">◆ Sinergia de ' + curChar.name + '</span>'
            : '') +
          '<span class="skill-recipe">' + f.recipe + '</span>' +
          '<span class="skill-simple">' + f.simple + '</span>' +
          (synergy
            ? '<span class="skill-synergy">' + synergy.desc + '</span>'
            : synergyNames.length
              ? '<span class="skill-meta">◆ Sinergia con: ' +
                synergyNames.join(' y ') + '</span>'
              : '') +
          '</span>';
        list.appendChild(div);
      });
    }
  }

  /* Cuadrados de build (resumen y visor de código), solo lectura. */
  function buildSquaresHtml(build, characterId, branchId, buildGrades) {
    var ids = Object.keys(build || {}).filter(function (id) {
      return build[id] > 0;
    });
    ids.sort(function (a, b) {
      var fa = AV.upgrades.fusionById(a) ? 1 : 0;
      var fb = AV.upgrades.fusionById(b) ? 1 : 0;
      if (fa !== fb) return fb - fa;
      return (build[b] || 0) - (build[a] || 0);
    });
    if (!ids.length) {
      return '<p class="pause-empty">Sin habilidades en esta build.</p>';
    }
    return ids.map(function (id) {
      var u = AV.upgrades.byId(id);
      var fusion = AV.upgrades.fusionById(id);
      var synergy = characterId && AV.meta
        ? AV.meta.synergyFor(characterId, id) : null;
      var recommended = characterId && AV.meta &&
        AV.meta.isRecommended(characterId, branchId, id);
      var grade = buildGrades && buildGrades[id];
      return '<span class="build-square' + (fusion ? ' is-fusion' : '') +
        (synergy ? ' is-synergy' : '') +
        (grade && grade.mult > 1 ? ' grade-' + grade.grade : '') +
        '" title="' + u.name +
        (grade && grade.mult > 1 ? ' · ' + grade.name : '') + '">' +
        '<span class="build-square-icon">' + iconSvg(u.icon) + '</span>' +
        '<span class="build-square-level">' +
        (fusion ? 'FUSIÓN' : id === 'botin' ? '×' + build[id]
          : build[id] + '/' + AV.upgrades.maxFor(id)) + '</span>' +
        '<span class="build-square-name">' + u.name + '</span>' +
        (grade && grade.mult > 1
          ? '<span class="build-square-grade">' + grade.icon + ' ' +
            grade.name + '</span>' : '') +
        (synergy ? '<span class="build-square-mark">◆</span>'
          : recommended ? '<span class="build-square-mark">★</span>' : '') +
        '</span>';
    }).join('');
  }

  /* Ver una build pegando su código: solo lectura, no concede nada. */
  function renderBuildCode(code, container) {
    if (!container) return false;
    var decoded = AV.meta ? AV.meta.decodeBuild(code) : null;
    if (!decoded) {
      container.innerHTML =
        '<p class="build-code-error">Ese código no es válido. Revisa que esté completo.</p>';
      return false;
    }
    var diffName = decoded.difficulty === 'weekly' ? 'Desafío semanal'
      : decoded.difficulty === 'endless' ? 'Infinito'
      : AV.data.difficultyById(decoded.difficulty).name;
    container.innerHTML =
      '<p class="build-code-head"><strong>' + decoded.characterName + '</strong>' +
      ' · ' + (decoded.branchName ? 'Rama: ' + decoded.branchName : 'Sin rama') +
      ' · ' + diffName + ' · solo lectura</p>' +
      '<div class="build-squares">' +
      buildSquaresHtml(decoded.build, decoded.characterId, decoded.branchId, decoded.buildGrades) +
      '</div>';
    return true;
  }

  function renderDiary(save) {
    renderDiaryRelics(save);
    var unlocked = AV.LORE.filter(function (e) { return save.lore[e.id]; }).length;
    $('diaryProgress').textContent = unlocked + ' de ' + AV.LORE.length +
      ' entradas. Se desbloquean al derrotar Guardianes y despertar Errantes.';
    var list = $('diaryList');
    list.innerHTML = '';
    AV.LORE.forEach(function (entry) {
      var open = !!save.lore[entry.id];
      var div = document.createElement('div');
      div.className = 'diary-entry' + (open ? '' : ' locked');
      div.innerHTML = open
        ? '<strong>' + entry.title + '</strong><p>' + entry.text + '</p>'
        : '<strong>☾ Entrada sellada</strong><p>' + entry.hint + ' para leerla.</p>';
      list.appendChild(div);
    });
  }

  /* ---------------- Novedades ---------------- */
  function renderChangelog() {
    var list = $('changelogList');
    list.innerHTML = '';
    AV.CHANGELOG.forEach(function (entry, i) {
      var div = document.createElement('div');
      div.className = 'changelog-entry' + (i === 0 ? ' latest' : '');
      div.innerHTML =
        '<div class="changelog-head"><strong>v' + entry.version + '</strong>' +
        '<span>' + entry.date + '</span></div><ul>' +
        entry.items.map(function (item) { return '<li>' + item + '</li>'; }).join('') +
        '</ul>';
      list.appendChild(div);
    });
  }

  /* ---------------- Árbol de Mejoras ----------------
     El árbol manda: tronco en dos filas numeradas y las dos ramas
     bajando en paralelo, con scroll dentro de la ventana. El detalle
     del nodo tocado va fijo abajo (#treeDetail), sin tapar el árbol,
     y el nodo seleccionado se resalta sobre el resto. Reiniciar
     devuelve todo lo gastado en ese Errante. */
  var treeSelectedNode = null;
  var treeLastArgs = null;
  var shopTab = 'tree';
  function setShopTab(tab) {
    shopTab = ['tree', 'mastery', 'aura'].indexOf(tab) >= 0 ? tab : 'tree';
    document.querySelectorAll('[data-shop-tab]').forEach(function (btn) {
      var active = btn.dataset.shopTab === shopTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    var sections = { tree: 'shopTreeSection', mastery: 'shopMasterySection',
      aura: 'shopAuraSection' };
    Object.keys(sections).forEach(function (key) {
      var el = $(sections[key]);
      if (el) el.classList.toggle('hidden', key !== shopTab);
    });
    var subs = {
      tree: 'Tronco y una rama · se paga con ✧',
      mastery: 'Marcas de este Errante · sin poder',
      aura: 'Aura cosmética · solo aspecto'
    };
    if ($('shopSub')) $('shopSub').textContent = subs[shopTab];
    /* Reiniciar vive dentro de la sección Árbol: al cambiar a
       Maestría o Aura desaparece con ella y las tres pestañas no
       cambian ni de tamaño ni de sitio. */
  }
  function masteryRewardText(reward) {
    if (!reward) return '—';
    var bits = [];
    if (reward.shards) bits.push('✧ +' + reward.shards);
    if (reward.voidFragments) bits.push('◆ +' + reward.voidFragments);
    if (reward.title) bits.push('♛ ' + reward.title);
    return bits.join(' · ');
  }
  function renderMastery(save, character) {
    var wrap = $('shopMastery');
    if (!wrap || !AV.meta) return;
    var state = AV.meta.masteryState(save, character.id);
    var nextText = state.next
      ? 'Siguiente: <strong>' + state.next.icon + ' ' + state.next.name +
        '</strong> en ' + state.pointsToNext + ' puntos · ' +
        masteryRewardText(state.next.reward)
      : 'Maestría completa: <strong>♛ ' + (state.title || 'Maestro del Vacío') + '</strong>';
    wrap.innerHTML =
      '<div class="mastery-head" style="--mastery:' + state.tier.color + '">' +
      '<span class="mastery-badge">' + state.tier.icon + '</span>' +
      '<span class="mastery-head-info"><strong>' +
      (state.tier.id === 'none' ? 'Sin maestría aún'
        : 'Maestría ' + state.tier.name) + '</strong>' +
      '<span>' + state.points + ' puntos · ' + character.name + '</span>' +
      '<span class="mastery-next">' + nextText + '</span></span></div>' +
      '<div class="mastery-bar" aria-label="Progreso de maestría">' +
      '<i style="width:' + Math.round(state.progress * 100) + '%"></i></div>' +
      '<div class="mastery-marks">' + state.marks.map(function (mark) {
        return '<div class="mastery-mark"><span>' + mark.icon + ' ' +
          mark.label + '</span><strong>' + mark.value + '</strong>' +
          '<em>' + (mark.detail || (mark.pointsEach
            ? '+' + mark.pointsEach + ' pts cada una' : '')) + '</em></div>';
      }).join('') + '</div>' +
      '<div class="mastery-tiers">' + AV.meta.MASTERY_TIERS.slice(1).map(function (tier) {
        var claimed = !!state.claimed[tier.id];
        var current = state.tier.id === tier.id;
        var reached = state.points >= tier.points;
        return '<div class="mastery-tier' + (claimed ? ' claimed' : '') +
          (current ? ' current' : '') + (reached ? ' reached' : '') +
          '" style="--mastery:' + tier.color + '">' +
          '<span class="mastery-tier-icon">' + tier.icon + '</span>' +
          '<span class="mastery-tier-info"><strong>' + tier.name +
          '</strong><span>' + tier.points + ' puntos · ' +
          masteryRewardText(tier.reward) + '</span></span>' +
          '<span class="mastery-tier-state">' +
          (claimed ? '✓ Cobrada' : reached ? 'Lista' : 'Sellada') +
          '</span></div>';
      }).join('') + '</div>';
  }

  function renderShop(save, onBuy, characterId, onSelectCharacter, handlers) {
    lastSave = save;
    characterId = characterId || save.selectedCharacter || 'kael';
    var character = AV.data.characterById(characterId) || AV.CHARACTERS[0];
    characterId = character.id;
    treeLastArgs = [save, onBuy, characterId, onSelectCharacter, handlers];
    $('shopShards').textContent = save.shards;
    $('shopVoid').textContent = save.voidFragments;
    var spent = P.treeSpent(save, characterId);
    var chosen = P.chosenBranch(save, characterId);
    var branches = P.treeBranches(characterId);
    var chosenName = chosen
      ? branches.filter(function (b) { return b.id === chosen; })[0].name
      : null;
    setShopTab(shopTab);
    /* Tarjeta compacta: retrato con el aspecto de su rama, nombre,
       Nivel y rama. Sin rango pone solo «Sin maestría»; con rango,
       «Maestría Bronce» y demás. */
    var aspect = AV.meta ? AV.meta.aspectFor(characterId, chosen) : null;
    var aura = AV.meta ? AV.meta.auraForSave(save, characterId) : null;
    var hero = $('shopHero');
    if (hero) {
      var heroMastery = AV.meta
        ? AV.meta.masteryState(save, characterId).tier : null;
      hero.dataset.characterId = characterId;
      hero.dataset.branchId = chosen || '';
      hero.dataset.aspect = aspect ? aspect.detail : 'normal';
      hero.dataset.aura = aura ? aura.detail : 'none';
      hero.innerHTML =
        '<span class="shop-hero-orb">' + characterSvg(character, aspect, aura) + '</span>' +
        '<span class="shop-hero-info"><strong>' + character.name +
        ' <em>' + character.title + '</em></strong>' +
        '<span class="shop-hero-meta">◉ Nivel ' +
        P.wandererLevel(save, characterId) +
        ' · ' + (chosenName ? 'Rama ' + chosenName : 'Sin rama') +
        (heroMastery
          ? (heroMastery.id === 'none'
            ? ' · Sin maestría'
            : ' · Maestría ' + heroMastery.name)
          : '') +
        (aura ? ' · ' + aura.name : '') + '</span></span>';
    }
    var resetBtn = $('resetTreeBtn');
    resetBtn.innerHTML = '<span aria-hidden="true">↺</span> Reiniciar';
    resetBtn.disabled = spent <= 0;
    resetBtn.setAttribute('aria-label', spent > 0
      ? 'Reiniciar árbol de ' + character.name +
        ', devuelve ' + spent + ' esquirlas'
      : 'Reiniciar árbol de ' + character.name);
    resetBtn.title = spent > 0
      ? 'Reiniciar árbol · devuelve ✧ ' + spent : 'Reiniciar árbol';

    /* Sumidero de Mejoras: aura cosmética con ◆. La Segunda Luz
       vive solo en el menú principal. */
    var auraWrap = $('shopAura');
    if (auraWrap && AV.meta) {
      var auraDef = AV.meta.auraDef(characterId);
      var ownsAura = P.ownsAura(save, characterId);
      var auraOn = P.auraEquipped(save, characterId);
      auraWrap.innerHTML =
        '<span class="sink-icon" style="--accent:' + auraDef.color + '">✦</span>' +
        '<span class="sink-info"><strong>' + auraDef.name + '</strong>' +
        '<span>' + auraDef.desc + '</span></span>';
      var auraBtn = document.createElement('button');
      auraBtn.type = 'button';
      auraBtn.className = 'btn sink-btn' + (!ownsAura && save.voidFragments >= auraDef.price ? ' btn-primary' : '');
      auraBtn.textContent = ownsAura ? (auraOn ? 'Quitar' : 'Equipar')
        : '◆ ' + auraDef.price;
      auraBtn.disabled = !ownsAura && save.voidFragments < auraDef.price;
      auraBtn.setAttribute('aria-label', ownsAura
        ? (auraOn ? 'Quitar ' : 'Equipar ') + auraDef.name + ' de ' + character.name
        : 'Comprar ' + auraDef.name + ' para ' + character.name +
          ' por ' + auraDef.price + ' fragmentos');
      auraBtn.addEventListener('click', function () {
        if (!handlers) return;
        if (ownsAura) { if (handlers.onToggleAura) handlers.onToggleAura(characterId); }
        else if (handlers.onBuyAura) handlers.onBuyAura(characterId);
      });
      auraWrap.appendChild(auraBtn);
    }
    /* Selección de Errante: una sola fila de retratos circulares.
       El elegido lleva anillo y nombre encendido; los que aún no
       despiertan van en gris con un candado pequeño. */
    var switcher = $('shopCharacters');
    switcher.innerHTML = '';
    AV.CHARACTERS.forEach(function (def) {
      var owned = P.ownsCharacter(save, def.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shop-char-btn' + (def.id === characterId ? ' active' : '') +
        (owned ? '' : ' locked');
      btn.style.setProperty('--accent', def.color);
      btn.disabled = !owned;
      btn.setAttribute('aria-pressed', def.id === characterId ? 'true' : 'false');
      var defAspect = owned && AV.meta
        ? AV.meta.aspectFor(def.id, P.chosenBranch(save, def.id)) : null;
      var defAura = owned && AV.meta
        ? AV.meta.auraForSave(save, def.id) : null;
      btn.innerHTML =
        '<span class="shop-char-orb">' +
        characterSvg(def, defAspect, defAura) +
        (owned
          ? '<span class="shop-char-level">◉' +
            P.wandererLevel(save, def.id) + '</span>'
          : '<span class="shop-char-lock" aria-hidden="true">' + LOCK + '</span>') +
        '</span>' +
        '<span class="shop-char-name">' + def.name + '</span>';
      btn.setAttribute('aria-label', owned
        ? 'Ver el árbol de ' + def.name +
          ', Nivel ' + P.wandererLevel(save, def.id)
        : def.name + ' aún sin despertar');
      if (owned && onSelectCharacter) {
        btn.addEventListener('click', function () {
          treeSelectedNode = null;
          onSelectCharacter(def.id);
          var scroller = $('treeScroll');
          if (scroller) scroller.scrollTop = 0;
        });
      }
      switcher.appendChild(btn);
    });

    renderMastery(save, character);
    /* Nodo seleccionado por defecto: el siguiente comprable. */
    var allNodes = AV.UPGRADE_TREE.trunk.slice();
    branches.forEach(function (b) { allNodes = allNodes.concat(b.nodes); });
    var selectedValid = treeSelectedNode && allNodes.some(function (n) {
      return n.id === treeSelectedNode;
    });
    if (!selectedValid) {
      var next = allNodes.filter(function (n) {
        return P.treeNodeState(save, characterId, n.id).state === 'available';
      })[0];
      treeSelectedNode = next ? next.id : allNodes[0].id;
    }

    function nodeButton(node, branchColor, step) {
      var st = P.treeNodeState(save, characterId, node.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tree-node ' + st.state +
        (node.id === treeSelectedNode ? ' selected' : '');
      if (branchColor) btn.style.setProperty('--accent', branchColor);
      btn.dataset.nodeId = node.id;
      if (step) btn.dataset.step = step;
      btn.innerHTML =
        (step ? '<span class="tree-node-step" aria-hidden="true">' +
          step + '</span>' : '') +
        '<span class="tree-node-icon">' +
        iconSvg(st.state === 'owned' ? '✓' : node.icon) + '</span>' +
        '<span class="tree-node-cost">' +
        (st.state === 'owned' ? 'Tuyo' : '✧ ' + node.cost) + '</span>';
      btn.setAttribute('aria-label',
        (step ? 'Nodo ' + step + ' de 6 del tronco. ' : '') +
        node.name + '. ' + node.desc +
        (st.state === 'owned' ? ' Ya comprado.'
          : st.state === 'available' ? ' Cuesta ' + node.cost + ' esquirlas.'
          : ' Bloqueado: ' + st.reason));
      btn.addEventListener('click', function () {
        /* El detalle va fijo abajo, fuera del scroll: al cambiar de
           nodo el árbol no salta; solo conservamos su posición. */
        var scroller = $('treeScroll');
        var beforeTop = scroller ? scroller.scrollTop : 0;
        treeSelectedNode = node.id;
        renderShop.apply(null, treeLastArgs);
        if (scroller) scroller.scrollTop = beforeTop;
      });
      return btn;
    }

    var wrap = $('treeWrap');
    wrap.innerHTML = '';
    var tree = document.createElement('div');
    tree.className = 'upgrade-tree';
    /* Primero el tronco entero en dos filas numeradas, en serpiente:
       1→2→3 arriba y 6←5←4 abajo, para que el camino baje del 3 al 4
       y siga hasta el 6, de donde sale la horquilla. Solo cambia el
       orden visual; cada nodo conserva icono, precio y estado, y el
       orden de compra y el guardado no se tocan. */
    var trunkEl = document.createElement('div');
    trunkEl.className = 'tree-trunk';
    var trunkTitle = document.createElement('div');
    trunkTitle.className = 'tree-branch-title trunk-title';
    trunkTitle.textContent = 'Tronco';
    trunkEl.appendChild(trunkTitle);
    [0, 1, 2, 5, 4, 3].forEach(function (index) {
      trunkEl.appendChild(nodeButton(
        AV.UPGRADE_TREE.trunk[index], character.color, index + 1));
    });
    tree.appendChild(trunkEl);
    /* …luego la bifurcación… */
    var fork = document.createElement('div');
    fork.className = 'tree-fork';
    fork.setAttribute('aria-hidden', 'true');
    tree.appendChild(fork);
    /* …y las dos ramas bajando en paralelo, etiqueta sobre cada columna. */
    var branchesEl = document.createElement('div');
    branchesEl.className = 'tree-branches';
    branches.forEach(function (branch) {
      var col = document.createElement('div');
      col.className = 'tree-branch' +
        (chosen && chosen !== branch.id ? ' branch-locked' : '') +
        (chosen === branch.id ? ' branch-chosen' : '');
      col.style.setProperty('--accent', branch.color);
      var title = document.createElement('div');
      title.className = 'tree-branch-title';
      title.innerHTML = iconSvg(branch.icon) + ' ' + branch.name +
        (chosen && chosen !== branch.id ? ' · sellada' : '');
      col.appendChild(title);
      branch.nodes.forEach(function (node) {
        col.appendChild(nodeButton(node, branch.color));
      });
      branchesEl.appendChild(col);
    });
    tree.appendChild(branchesEl);
    wrap.appendChild(tree);

    /* Detalle compacto del nodo tocado, fijo abajo sobre Volver:
       nombre y efecto a la izquierda, compra a la derecha. */
    var detail = $('treeDetail');
    var found = P.treeNodeById(characterId, treeSelectedNode);
    var selState = P.treeNodeState(save, characterId, treeSelectedNode);
    var sel = found.node;
    var where = found.kind === 'trunk'
      ? 'Tronco' : 'Rama ' + found.branch.name;
    var stateLine = '';
    if (selState.state === 'owned') {
      stateLine = '<span class="tree-detail-state owned">✓ Ya es tuyo</span>';
    } else if (selState.state === 'locked') {
      stateLine = '<span class="tree-detail-state locked">' + LOCK + ' ' +
        selState.reason + '</span>';
    } else if (save.shards < sel.cost) {
      stateLine = '<span class="tree-detail-state locked">Te faltan ✧ ' +
        (sel.cost - save.shards) + '</span>';
    }
    detail.innerHTML =
      '<span class="tree-detail-icon">' + iconSvg(sel.icon) + '</span>' +
      '<span class="tree-detail-info"><strong>' + sel.name +
      ' <em>' + where + '</em></strong>' +
      '<span class="tree-detail-desc">' + sel.desc +
      (stateLine ? ' ' + stateLine : '') + '</span></span>';
    if (selState.state === 'available') {
      var buy = document.createElement('button');
      buy.type = 'button';
      buy.className = 'btn btn-primary tree-buy-btn';
      buy.innerHTML = 'Comprar<span>✧ ' + sel.cost + '</span>';
      buy.disabled = save.shards < sel.cost;
      buy.setAttribute('aria-label',
        'Comprar ' + sel.name + ' para ' + character.name +
        ' por ' + sel.cost + ' esquirlas');
      buy.addEventListener('click', function () {
        var scroller = $('treeScroll');
        var beforeTop = scroller ? scroller.scrollTop : 0;
        onBuy(sel.id, characterId);
        if (scroller) scroller.scrollTop = beforeTop;
      });
      detail.appendChild(buy);
    }
  }

  /* ---------------- Cartas y HUD ---------------- */
  function renderCards(run, cards, onPick) {
    $('levelTitle').textContent = '¡Nvl ' + (AV.engine.experienceLevel(run) + 1) + '!';
    var row = $('cardRow');
    row.innerHTML = '';
    cards.forEach(function (card) {
      var level = run.build[card.id] || 0;
      var fusion = AV.upgrades.fusionById(card.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      /* Guía sin forzar: ★ recomendada y ◆ sinergia de tu Errante. */
      var synergy = AV.meta
        ? AV.meta.synergyFor(run.character.id, card.id) : null;
      var recommended = AV.meta &&
        AV.meta.isRecommended(run.character.id, run.branchId, card.id);
      var grade = AV.upgrades.gradeById(card.grade);
      btn.className = 'upgrade-card' + (fusion ? ' fusion-card' : '') +
        (synergy ? ' synergy-card' : '') +
        (recommended ? ' recommended-card' : '') +
        ' grade-' + grade.id;
      btn.dataset.cardId = card.id;
      btn.dataset.grade = grade.id;
      var desc, levelLine, hint = '';
      var gradeBadge = '<span class="card-badge grade-badge grade-' +
        grade.id + '">' + grade.icon + ' ' + grade.name +
        (grade.mult > 1 ? ' ×' + String(grade.mult).replace('.', ',') : '') +
        '</span>';
      /* Grado y sinergia/recomendada en una sola fila de pastillas:
         dos filas gastaban alto y en móvil empujaban la carta. */
      var badge = '<span class="card-badges">' + gradeBadge + (synergy
        ? '<span class="card-badge synergy-badge">◆ Sinergia de ' +
          run.character.name + '</span>'
        : recommended
          ? '<span class="card-badge rec-badge">★ Recomendada para ' +
            run.character.name + '</span>'
          : '') + '</span>';
      if (fusion) {
        desc = AV.upgrades.descForCard(card, 1);
        levelLine = '<span class="fusion-tag">★ FUSIÓN ★</span> ' +
          fusion.pair.map(function (pid) {
            return AV.upgrades.byId(pid).name + ' ' + AV.upgrades.maxFor(pid) +
              '/' + AV.upgrades.maxFor(pid);
          }).join(' + ');
        hint = 'Sustituye a ambas, conserva sus efectos y libera espacio de build.' +
          (synergy ? '<br><span class="card-synergy">' + synergy.desc + '</span>' : '');
      } else {
        var cardMax = AV.upgrades.maxFor(card.id);
        var next = Math.min(cardMax, level + 1);
        desc = AV.upgrades.descForCard(card, next);
        levelLine = (level === 0 ? 'Nueva · ' : 'Nivel ' + level + ' → ' + next + ' · ') +
          pips(level, true, cardMax) + ' <span class="card-max">máx. ' + cardMax + '</span>';
        if (card.fusionWith) {
          var partner = AV.upgrades.byId(card.fusionWith);
          hint = 'Fusiona con ' + partner.name + ' al máximo (' +
            (run.build[card.fusionWith] || 0) + '/' +
            AV.upgrades.maxFor(card.fusionWith) + ')';
        }
        var oppId = AV.upgrades.incompatibleWith(card.id);
        if (oppId) {
          hint += (hint ? '<br>' : '') +
            '<span class="incompatible">Incompatible con ' +
            AV.upgrades.byId(oppId).name + '</span>';
        }
      }
      btn.innerHTML =
        '<span class="card-icon">' + iconSvg(card.icon) + '</span>' +
        '<span class="card-main">' + badge + '<strong>' + card.name + '</strong>' +
        '<span class="card-desc">' + desc + '</span>' +
        '<span class="card-level">' + levelLine + '</span>' +
        (hint ? '<span class="card-hint">' + hint + '</span>' : '') + '</span>';
      btn.setAttribute('aria-label', card.name + ', carta ' + grade.name +
        (grade.mult > 1 ? ' por ' + String(grade.mult).replace('.', ',') : '') +
        '. ' + desc);
      btn.addEventListener('click', function () { onPick(card); });
      row.appendChild(btn);
    });
    var reroll = $('rerollBtn');
    reroll.classList.toggle('hidden', run.rerolls <= 0);
    reroll.textContent = '↻ Cambiar las 3 cartas (' + run.rerolls + ')';
    fitNoScrollScreens();
  }

  var pickupTimer = null;
  function showPickup(text) {
    var el = $('pickupToast');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    if (pickupTimer) clearTimeout(pickupTimer);
    pickupTimer = setTimeout(function () { el.classList.add('hidden'); }, 2600);
  }

  function encounterContext(run) {
    var parts = [];
    if (run.weekly) parts.push('☾ Semanal');
    if (run.endless) parts.push('∞ Ciclo ' + run.cycle);
    if (run.difficulty !== 'normal') parts.push(run.difficultyDef.name);
    return parts.join(' · ');
  }

  function setEncounterHead(role, isMini, name, suffix, status, value) {
    var roleEl = $('bossProgressRole');
    roleEl.textContent = role;
    roleEl.className = 'encounter-role ' + (isMini ? 'is-mini' : 'is-boss');
    $('bossProgressName').textContent = name || '';
    $('bossProgressSuffix').textContent = suffix
      ? (name ? '· ' + suffix : suffix) : '';
    $('bossProgressTime').textContent = status || '';
    $('bossProgressValue').textContent = value || '';
  }

  /* Texto accesible de la barra. Antes de aparecer, un Guardián nunca
     derrotado no muestra su nombre: solo JEFE. Al aparecer se revela. */
  function objectiveText(run, mini) {
    var revealed = !!run.bossRevealed;
    var weekly = run.mode === 'weekly';
    var bossName = weekly ? (revealed ? run.bossDef.name : '???')
      : revealed || run.boss ? run.bossDef.name : '';
    var bossLabel = weekly ? 'ECO · ' + bossName
      : bossName ? 'JEFE · ' + bossName : 'JEFE';
    var bossLeft = Math.max(0, run.bossAt - run.segmentTime);
    if (run.breatherTimer > 0) {
      return 'Siguiente ' + bossLabel + ' en ' +
        U.formatTime(Math.ceil(run.breatherTimer));
    }
    if (run.bossDeath || run.bossDefeated) return bossLabel + ' derrotado';
    if (run.boss && !run.boss.dead) {
      var phase = run.boss.phase || 1;
      return bossLabel + ' · Fase ' + ['I', 'II', 'III'][phase - 1] +
        ((run.boss.invulnerableTimer > 0 || run.boss.phaseTransitionTimer > 0)
          ? ' · INMUNE' : '');
    }
    if (mini && mini.state === 'alive') {
      return 'ECO · ' + mini.name + ' · JEFE en ' +
        U.formatTime(Math.ceil(bossLeft));
    }
    if (mini && mini.state === 'pending') {
      return 'ECO en ' + U.formatTime(Math.ceil(mini.inSeconds)) +
        ' · ' + bossLabel + ' en ' + U.formatTime(Math.ceil(bossLeft));
    }
    return bossLabel + ' en ' + U.formatTime(Math.ceil(bossLeft));
  }

  function updateHud(run) {
    var hpPct = Math.max(0, Math.min(100, (run.hp / run.stats.maxHp) * 100));
    $('hpFill').style.width = hpPct + '%';
    $('hpText').textContent = Math.ceil(run.hp) + ' / ' + Math.round(run.stats.maxHp);
    document.querySelector('.hp-bar').classList.toggle('low', hpPct < 28);
    $('xpFill').style.width = Math.min(100, (run.xp / run.xpNext) * 100) + '%';
    $('xpText').textContent = 'Nvl ' + AV.engine.experienceLevel(run);
    var killNum = $('killCount').querySelector('span');
    if (killNum) killNum.textContent = run.kills;
    var secondHud = $('secondLightHud');
    if (secondHud) {
      secondHud.classList.toggle('hidden', !run.secondLight);
      secondHud.title = 'Segunda Luz lista: revives una vez con mitad de vida';
    }

    /* Barra superior de encuentro, compacta y sin etiquetas duplicadas:
       - Oleadas: línea de tiempo fina; cabecera ECO (cuenta atrás
         o ✓) a la izquierda y JEFE EN m:ss a la derecha; marcas ◆/✓ y
         ☠ como iconos sobre la línea.
       - Eco vivo: la barra principal pasa a su vida y debajo
         queda la línea de tiempo fina hasta el JEFE.
       - Jefe vivo: vida del JEFE con marcas de fase 66/33.
       Sin spoilers: si el Guardián nunca ha caído, antes de aparecer
       solo pone JEFE, sin nombre. */
    var progress = $('bossProgress');
    var mini = AV.engine.miniBossState ? AV.engine.miniBossState(run) : null;
    var revealed = !!run.bossRevealed;
    var weekly = run.mode === 'weekly';
    /* Eco semanal sin derrotar: «ECO · ???» hasta que caiga. */
    var bossName = weekly ? (revealed ? run.bossDef.name : '???')
      : revealed || run.boss ? run.bossDef.name : '';
    var context = encounterContext(run);
    var bossLeft = Math.max(0, run.bossAt - run.segmentTime);
    var timelinePct = Math.max(0, Math.min(100,
      AV.engine.bossProgress(run) * 100));
    var bossAlive = !!(run.boss && !run.boss.dead);
    var miniAlive = !bossAlive && !run.bossDeath && !run.bossDefeated &&
      run.breatherTimer <= 0 && mini && mini.state === 'alive';
    progress.classList.remove('is-waves', 'is-mini', 'is-boss', 'is-done',
      'is-breather', 'is-immune', 'phase-2', 'phase-3');
    $('encounterTimelineFill').style.width = timelinePct.toFixed(1) + '%';
    progress.setAttribute('aria-label', objectiveText(run, mini));

    if (bossAlive) {
      var phase = run.boss.phase || 1;
      var bossHpPct = Math.max(0, Math.min(100,
        (run.boss.hp / run.boss.maxHp) * 100));
      var immune = run.boss.invulnerableTimer > 0 ||
        run.boss.phaseTransitionTimer > 0;
      progress.classList.add('is-boss');
      if (phase === 2) progress.classList.add('phase-2');
      if (phase === 3) progress.classList.add('phase-3');
      if (immune) progress.classList.add('is-immune');
      setEncounterHead(
        weekly ? 'ECO' : (run.bossDef.final ? '♛ JEFE' : 'JEFE'),
        weekly, bossName, context,
        immune ? 'INMUNE · FASE ' + ['I', 'II', 'III'][phase - 1]
          : run.boss.shieldTimer > 0
            ? 'ESCUDO · ' + Math.ceil(bossHpPct) + '%'
            : 'FASE ' + ['I', 'II', 'III'][phase - 1] + ' · ' +
              Math.ceil(bossHpPct) + '%',
        immune ? 'INMUNE' : Math.ceil(bossHpPct) + '%');
      $('bossProgressFill').style.width = bossHpPct.toFixed(1) + '%';
    } else if (run.bossDeath || run.bossDefeated) {
      progress.classList.add('is-done');
      setEncounterHead(weekly ? 'ECO' : 'JEFE', weekly, bossName,
        context ? 'DERROTADO · ' + context : 'DERROTADO', '✓', '0%');
      $('bossProgressFill').style.width = '0%';
    } else if (run.breatherTimer > 0) {
      progress.classList.add('is-breather');
      setEncounterHead(weekly ? 'ECO' : 'JEFE', weekly, bossName,
        context ? 'SIGUIENTE · ' + context : 'SIGUIENTE',
        'en ' + U.formatTime(Math.ceil(run.breatherTimer)), '');
      $('bossProgressFill').style.width = '0%';
    } else if (miniAlive) {
      var miniHpPct = Math.max(0, Math.min(100, mini.hpPct * 100));
      progress.classList.add('is-mini');
      setEncounterHead('ECO', true, mini.name, context,
        'JEFE EN ' + U.formatTime(Math.ceil(bossLeft)),
        Math.ceil(miniHpPct) + '%');
      $('bossProgressFill').style.width = miniHpPct.toFixed(1) + '%';
    } else {
      /* Oleadas: la pastilla izquierda es el Eco (cuenta atrás o
         ✓ si ya cayó) y la derecha, JEFE EN m:ss. Cada evento se nombra
         una sola vez; las marcas de la línea son solo iconos. */
      progress.classList.add('is-waves');
      var miniDoneWaves = mini && (mini.state === 'done' || mini.state === 'gone');
      if (weekly) {
        /* Semanal: solo el Eco al final del descenso, con su cuenta atrás. */
        setEncounterHead('ECO · ' + U.formatTime(Math.ceil(bossLeft)),
          true, bossName, context, '', '');
      } else {
        setEncounterHead(
          miniDoneWaves ? 'ECO ✓'
            : mini && mini.state === 'pending'
              ? 'ECO · ' + U.formatTime(Math.ceil(mini.inSeconds))
              : 'JEFE',
          !!(mini && (miniDoneWaves || mini.state === 'pending')),
          bossName, context,
          'JEFE EN ' + U.formatTime(Math.ceil(bossLeft)), '');
      }
      $('bossProgressFill').style.width = timelinePct.toFixed(1) + '%';
    }

    /* Marcas de la línea de tiempo. Al superar el Eco queda ✓;
       el siguiente evento pulsa. Con el jefe en pantalla se ocultan y
       quedan las etiquetas de fase bajo sus marcas 66/33. */
    var miniMark = $('miniBossMark');
    var bossMark = $('bossTimelineMark');
    var showMarks = !bossAlive && !run.bossDeath && !run.bossDefeated &&
      run.breatherTimer <= 0 && (weekly || !!mini);
    miniMark.classList.toggle('hidden', !showMarks || weekly);
    bossMark.classList.toggle('hidden', !showMarks);
    if (showMarks && weekly) {
      bossMark.classList.add('is-next');
      bossMark.classList.remove('is-done', 'is-alive');
      $('bossMarkIcon').textContent = '☾';
      $('bossMarkLabel').textContent = '';
    } else if (showMarks) {
      var miniDone = mini.state === 'done' || mini.state === 'gone';
      miniMark.style.left = 'calc(var(--encounter-side-pad) + ' +
        '(100% - (var(--encounter-side-pad) * 2)) * ' + mini.mark + ')';
      miniMark.classList.toggle('is-done', miniDone);
      miniMark.classList.toggle('is-alive', mini.state === 'alive');
      miniMark.classList.toggle('is-next', mini.state === 'pending');
      $('miniBossMarkIcon').textContent = miniDone ? '✓' : '◆';
      /* Sin etiqueta bajo la marca: el texto va en la cabecera. */
      $('miniBossMarkLabel').textContent = '';
      bossMark.classList.toggle('is-next', miniDone);
      bossMark.classList.remove('is-done', 'is-alive');
      $('bossMarkIcon').textContent = '☠';
      $('bossMarkLabel').textContent = '';
    }

    var announce = $('announce');
    if (run.announce && run.time < run.announce.until) {
      announce.innerHTML = run.announce.text +
        (run.announce.sub ? '<span class="announce-sub">' + run.announce.sub + '</span>' : '');
      announce.classList.remove('hidden');
    } else {
      announce.classList.add('hidden');
    }

    /* Botón de esquiva que se rellena de abajo arriba mientras vuelve
       la siguiente carga; lleno y brillante cuando está lista. */
    var total = AV.CONFIG.dashCooldown * run.stats.dashCdMult;
    var dashFillPct;
    if (run.dashStock >= run.stats.dashCharges) dashFillPct = 100;
    else if (run.dashRecharge > 0) {
      dashFillPct = (1 - run.dashRecharge / total) * 100;
    } else dashFillPct = run.dashStock > 0 ? 100 : 0;
    dashFillPct = Math.max(0, Math.min(100, dashFillPct));
    $('dashCooldown').style.height = dashFillPct.toFixed(1) + '%';
    var dashBtn = $('dashBtn');
    dashBtn.classList.toggle('ready', run.dashStock > 0);
    dashBtn.classList.toggle('cooling', run.dashStock <= 0);
    dashBtn.classList.toggle('dashing',
      run.dashTimer > 0 || (run.dashGraceTimer || 0) > 0);
    dashBtn.setAttribute('aria-label', run.dashStock > 0
      ? 'Esquivar, lista' + (run.stats.dashCharges > 1
        ? ' (' + run.dashStock + ' de ' + run.stats.dashCharges + ' cargas)' : '')
      : 'Esquivar, vuelve en ' + Math.max(0, run.dashRecharge).toFixed(1) + ' segundos');
    $('dashLabel').textContent = run.dashStock <= 0
      ? 'ESQUIVA ' + Math.max(0, run.dashRecharge).toFixed(1)
      : run.stats.dashCharges > 1
        ? 'ESQUIVA ' + '●'.repeat(run.dashStock) +
          '○'.repeat(run.stats.dashCharges - run.dashStock)
        : 'ESQUIVA';
  }

  /* ---------------- Victoria y fin ---------------- */
  function rewardLines(result) {
    if (!result) return '';
    var lines = [];
    if (result.shards) {
      lines.push('<button class="reward-line shards currency-btn" type="button" data-currency="shards">✧ +' +
        result.shards + ' esquirlas</button>');
    }
    if (result.voidFragments > 0) {
      lines.push('<button class="reward-line void currency-btn" type="button" data-currency="void">◆ +' +
        result.voidFragments + ' Fragmentos · ' +
        (result.weeklyVoid ? 'Eco, primera vez esta semana'
          : result.firstTime ? 'primera vez' : 'repetida (⅓)') +
        (result.difficulty && result.difficulty !== 'normal' &&
            result.difficulty !== 'weekly'
          ? ' · ' + AV.data.difficultyById(result.difficulty).name
          : '') + '</button>');
    }
    if (result.weeklyMilestone) {
      lines.push('<div class="reward-line unlock">Hito: ' +
        result.weeklyMilestone.guardians + ' Ecos · ✧ +' +
        result.weeklyMilestone.shards + '</div>');
    }
    if (result.relic) {
      lines.push('<div class="reward-line relic">Reliquia: <strong>' +
        result.relic.name + '</strong><span>' + result.relic.desc + '</span></div>');
    }
    if (result.unlockedWorld) {
      lines.push('<div class="reward-line unlock">Nuevo mundo: <strong>' +
        result.unlockedWorld.name + '</strong></div>');
    }
    if (result.completedAll && !result.runCompleted) {
      lines.push('<div class="reward-line unlock">5 mundos conquistados.</div>');
    }
    if (result.firstTime && result.difficulty === 'normal') {
      lines.push('<div class="reward-line lore">Nueva entrada del Diario</div>');
    }
    if (result.bestiaryNew) {
      lines.push('<div class="reward-line lore">' +
        (result.weeklyEco ? 'Nueva ficha de Eco en el Bestiario'
          : 'Nueva ficha del Bestiario') + '</div>');
    }
    (result.masteryUnlocks || []).forEach(function (unlock) {
      lines.push('<div class="reward-line unlock">' + unlock.icon +
        ' Maestría ' + unlock.name + ': ✧ +' + unlock.shards +
        (unlock.voidFragments ? ' · ◆ +' + unlock.voidFragments : '') +
        (unlock.title ? ' · ♛ ' + unlock.title : '') + '</div>');
    });
    if (result.runCompleted) {
      lines.push('<div class="reward-line unlock">★ Run ' +
        AV.data.difficultyById(result.difficulty).name + ' completada (20/20)' +
        (result.unlockedDifficulty
          ? '. Se abre <strong>' + AV.data.difficultyById(result.unlockedDifficulty).name + '</strong>'
          : '') + '</div>');
    }
    return lines.join('');
  }

  function showVictory(run, result, next) {
    $('victorySaved').classList.toggle('hidden',
      !(result && result.continueSaved));
    var diffName = run.weekly ? 'Desafío semanal' : run.difficultyDef.name;
    $('victoryKicker').textContent = !next && result && result.runCompleted
      ? 'RUN ' + diffName.toUpperCase() + ' COMPLETADA'
      : run.mode === 'weekly'
        ? 'ECO DERROTADO · ' + diffName.toUpperCase()
        : run.bossDef.final ? 'SOBERANO DERROTADO · ' + diffName.toUpperCase()
        : 'GUARDIÁN DERROTADO · ' + diffName.toUpperCase();
    $('victoryTitle').textContent = '¡' + run.bossDef.name + ' ha caído!';
    $('victoryText').textContent = next
      ? 'Botín asegurado. ' +
        (run.mode === 'weekly' ? 'Eco ' : 'Guardián ') +
        run.bossesDefeatedInRun + '/20.'
      : run.mode === 'weekly'
        ? '20/20 Ecos. Botín asegurado.'
        : '20/20 Guardianes. Botín asegurado.';
    $('victoryRewards').innerHTML = rewardLines(result);
    bindCurrencyButtons($('victoryRewards'));
    var hp = Math.max(0, Math.ceil(run.hp)) + ' / ' + Math.round(run.stats.maxHp);
    $('victoryNext').innerHTML = next
      ? '<span>Siguiente: <strong>' + (next.revealed ? next.boss.name : '???') +
        '</strong> · ' + next.world.name + ' · ' + diffName + '</span>' +
        '<span>Vida <strong>' + hp + '</strong> · Nvl ' + AV.engine.experienceLevel(run) + ' · Errante ' + (result && result.wandererLevel ? result.wandererLevel : '—') + '</span>'
      : '<span>Vida <strong>' + hp + '</strong> · Nvl ' + AV.engine.experienceLevel(run) + ' · Errante ' + (result && result.wandererLevel ? result.wandererLevel : '—') + '</span>';
    $('victoryContinueBtn').classList.toggle('hidden', !next);
    if (next && run.mode === 'weekly') {
      /* Semanal: solo seguir descendiendo, sin Guardar progreso. */
      $('victoryContinueBtn').innerHTML = '<svg class="btn-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg> Seguir descendiendo';
      $('victoryExitBtn').classList.add('hidden');
    } else if (next) {
      $('victoryContinueBtn').innerHTML = '<svg class="btn-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg> Seguir descendiendo';
      $('victoryExitBtn').classList.remove('hidden');
      $('victoryExitBtn').textContent = 'Guardar progreso';
      $('victoryExitBtn').className = 'btn';
    } else {
      $('victoryExitBtn').classList.remove('hidden');
      $('victoryExitBtn').textContent = 'Volver al menú';
      $('victoryExitBtn').className = 'btn btn-primary btn-big';
    }
  }

  /* Ventana emergente al conseguir una reliquia de verdad (result.relic
     solo llega la primera vez): icono, nombre y qué hace. Al seguir se
     pasa a la pantalla de victoria (Seguir descendiendo / Guardar). */
  var relicContinueHandler = null;
  function showRelic(relic, onContinue) {
    if (!relic) { if (onContinue) onContinue(); return; }
    var world = AV.data.worldById(relic.worldId);
    var panel = document.querySelector('.relic-panel');
    if (panel && world) panel.style.setProperty('--accent', world.palette.accent);
    $('relicIcon').textContent = relic.icon;
    $('relicTitle').textContent = relic.name;
    $('relicWorld').textContent = world
      ? 'Reliquia de ' + world.name + ' · permanente' : 'Reliquia permanente';
    $('relicDesc').textContent = relic.desc;
    relicContinueHandler = onContinue || null;
    show('relicScreen');
    var btn = $('relicContinueBtn');
    if (btn && btn.focus) btn.focus();
  }

  /* Resumen de run: muerte, huida, run completada, semanal o infinito.
     Build en cuadrados, fusiones, daño, tiempo, récord y código. */
  var lastBuildCode = '';
  function showEnd(summary) {
    var endless = summary.mode === 'endless';
    var weekly = summary.mode === 'weekly';
    var modeName = endless ? 'Infinito' : weekly
      ? 'Desafío semanal' : summary.difficultyName;
    $('endKicker').textContent = endless ? 'FIN DEL MODO INFINITO'
      : weekly ? 'FIN DEL DESAFÍO SEMANAL'
      : 'RESUMEN DE LA RUN · ' + modeName.toUpperCase();
    $('endTitle').textContent =
      summary.cause === 'victory' ? '¡Run completada!'
      : summary.cause === 'flee' ? 'Has huido'
      : endless ? 'El ciclo te ha vencido' : 'Has caído';
    if (summary.cause === 'victory') {
      $('endCause').textContent = weekly
        ? '20/20 Ecos. Botín asegurado.'
        : '20/20 Guardianes en ' + summary.difficultyName +
          '. Botín asegurado.';
    } else if (summary.cause === 'flee') {
      $('endCause').textContent = 'Lo asegurado se queda.';
    } else if (endless) {
      $('endCause').textContent = summary.cyclesCleared > 0
        ? summary.cyclesCleared +
          (summary.cyclesCleared === 1 ? ' ciclo' : ' ciclos') +
          ' contra ' + summary.bossName + '. Lo asegurado se queda.'
        : summary.bossName + ' aguantó el primer ciclo.';
    } else if (summary.bossesDefeated > 0) {
      $('endCause').textContent = 'Caíste ante ' +
        (summary.bossRevealed ? summary.bossName
          : weekly ? 'un Eco del Vacío' : 'el Guardián') +
        '. Lo asegurado se queda; este descenso se pierde.';
    } else {
      $('endCause').textContent =
        (summary.bossRevealed ? summary.bossName
          : weekly ? 'Un Eco del Vacío' : 'El Guardián') +
        ' sigue en ' + summary.worldName + '. Sin botín de este descenso.';
    }
    /* Quién y con qué rama/aspecto. */
    var who = $('endWho');
    if (who) {
      who.innerHTML = '<strong>' + summary.characterName + '</strong> · ' +
        (summary.branchName ? 'Rama: ' + summary.branchName : 'Sin rama') +
        (summary.aspectName ? ' · ' + summary.aspectName : '') +
        (summary.auraName ? ' · ' + summary.auraName : '') +
        ' · ' + modeName +
        (weekly && summary.weekly
          ? ' · ' + summary.weekly.modifiers.join(' · ') : '');
    }
    $('endShards').textContent = '+' + summary.shards;
    $('endVoid').textContent = '+' + summary.voidFragments;
    $('endVoidWrap').classList.toggle('dim', summary.voidFragments <= 0);
    var unlocks = summary.bossReward ? rewardLines(summary.bossReward) : '';
    if (summary.mastery) {
      unlocks += '<div class="reward-line unlock">' +
        summary.mastery.tier.icon + ' Maestría de ' +
        summary.characterName + ': <strong>' + summary.mastery.tier.name +
        '</strong> · ' + summary.mastery.points + ' puntos' +
        (summary.mastery.next
          ? ' · faltan ' + summary.mastery.pointsToNext + ' para ' +
            summary.mastery.next.name : '') + '</div>';
    }
    if (summary.secondLightRevived) {
      unlocks += '<div class="reward-line unlock">Segunda Luz usada.</div>';
    }
    if (summary.cause === 'death' &&
        (summary.lostShards > 0 || summary.lostVoid > 0 || summary.lostRelic)) {
      var lostBits = [];
      if (summary.lostShards > 0) lostBits.push('✧ ' + summary.lostShards + ' esquirlas');
      if (summary.lostVoid > 0) lostBits.push('◆ ' + summary.lostVoid + ' Fragmentos del Vacío');
      if (summary.lostRelic) lostBits.push('♛ ' + summary.lostRelic);
      unlocks += '<div class="reward-line lost">Perdido: ' +
        lostBits.join(' · ') + '. Lo asegurado se queda.</div>';
    }
    if (endless && summary.endlessRecord && summary.endlessRecord.bestCycle > 0) {
      unlocks += '<div class="reward-line unlock">∞ Récord contra ' + summary.bossName +
        ': ciclo ' + summary.endlessRecord.bestCycle + ' · ' +
        U.formatTime(summary.endlessRecord.bestTime) + '</div>';
    }
    $('endUnlocks').innerHTML = unlocks;
    bindCurrencyButtons($('endUnlocks'));
    var buildEl = $('endBuild');
    if (buildEl) {
      var fusionNames = (summary.fusions || []).map(function (id) {
        var syn = AV.meta ? AV.meta.synergyFor(summary.characterId, id) : null;
        return AV.upgrades.byId(id).name + (syn ? ' ◆' : '');
      });
      buildEl.innerHTML =
        '<p class="end-build-title">Tu build' +
        (fusionNames.length ? ' · Fusiones: ' + fusionNames.join(' · ') : '') +
        '</p><div class="build-squares">' +
        buildSquaresHtml(summary.build, summary.characterId, summary.branchId, summary.buildGrades) +
        '</div>';
    }
    $('endStats').innerHTML =
      statBox(endless ? summary.cyclesCleared
          : summary.bossesDefeated + '/20',
        endless ? 'Ciclos' : weekly ? 'Ecos' : 'Guardianes') +
      statBox(summary.kills, 'Enemigos') +
      statBox(summary.miniBossKills || 0, 'Ecos') +
      statBox(summary.damageDealt || 0, 'Daño hecho') +
      statBox(U.formatTime(summary.time), 'Tiempo') +
      statBox('Nvl ' + (summary.experienceLevel || (summary.runUpgrades + 1)),
        'Nivel de run');
    var recordEl = $('endRecord');
    if (recordEl) {
      if (weekly && summary.weekly) {
        recordEl.innerHTML = '☾ Récord semanal: <strong>' +
          summary.weekly.bestGuardians + '/20 Ecos</strong> · ' +
          U.formatTime(summary.weekly.bestTime);
        recordEl.classList.remove('hidden');
      } else if (summary.record) {
        var r = summary.record;
        recordEl.innerHTML = (r.isRecord ? '★ ¡Nuevo récord! ' : 'Récord ') +
          summary.difficultyName + ' con ' + summary.characterName + ': <strong>' +
          r.bestGuardians + '/20 Guardianes</strong> · ' +
          U.formatTime(r.bestTime);
        recordEl.classList.remove('hidden');
      } else {
        recordEl.classList.add('hidden');
      }
    }
    lastBuildCode = summary.buildCode || '';
    var codeEl = $('endBuildCode');
    if (codeEl) {
      codeEl.textContent = lastBuildCode;
      codeEl.parentElement.classList.toggle('hidden', !lastBuildCode);
    }
    $('againBtn').textContent = endless
      ? 'Reintentar modo infinito'
      : weekly ? 'Desafío semanal otra vez'
      : 'Descender de nuevo (' + summary.difficultyName + ')';
    $('endMenuBtn').textContent = 'Volver al menú';
  }

  /* Logros: progreso x/y y cada logro con qué hacer, avance y
     recompensa en esquirlas una sola vez. */
  function renderAchievements(save) {
    var state = AV.meta.achievementState(save);
    var progress = $('achievementsProgress');
    if (progress) {
      progress.textContent = state.done + '/' + state.total +
        ' conseguidos · ✧ una sola vez por logro.';
    }
    var list = $('achievementsList');
    if (!list) return;
    list.innerHTML = state.list.map(function (a) {
      var pct = Math.round((a.value / a.target) * 100);
      return '<article class="achievement-card' + (a.done ? ' done' : '') + '">' +
        '<div class="achievement-icon" aria-hidden="true">' + a.icon + '</div>' +
        '<div class="achievement-main">' +
          '<div class="achievement-head"><strong>' + U.esc(a.name) + '</strong>' +
          '<span class="achievement-reward">' +
            (a.done ? '★ conseguido' : '✧ +' + a.reward) + '</span></div>' +
          '<p>' + U.esc(a.desc) + '</p>' +
          '<div class="achievement-bar" aria-hidden="true"><i style="width:' +
            pct + '%"></i></div>' +
        '</div>' +
        '<div class="achievement-count">' + a.value + '/' + a.target + '</div>' +
      '</article>';
    }).join('');
  }

  function bind(handlers) {
    $('playBtn').addEventListener('click', handlers.onPlay);
    if ($('weeklyBtn') && handlers.onWeeklyMenu) {
      $('weeklyBtn').addEventListener('click', handlers.onWeeklyMenu);
    }
    if ($('weeklyBackBtn') && handlers.onWeeklyBack) {
      $('weeklyBackBtn').addEventListener('click', handlers.onWeeklyBack);
    }
    if ($('startWeeklyBtn') && handlers.onStartWeekly) {
      $('startWeeklyBtn').addEventListener('click', handlers.onStartWeekly);
    }
    $('continueBtn').addEventListener('click', handlers.onContinue);
    $('charactersBtn').addEventListener('click', handlers.onCharacters);
    $('shopBtn').addEventListener('click', handlers.onShop);
    if ($('secondLightBtn') && handlers.onSecondLight) {
      $('secondLightBtn').addEventListener('click', handlers.onSecondLight);
    }
    if ($('secondLightCancelBtn') && handlers.onSecondLightCancel) {
      $('secondLightCancelBtn').addEventListener('click', handlers.onSecondLightCancel);
    }
    if ($('secondLightBuyBtn') && handlers.onSecondLightBuy) {
      $('secondLightBuyBtn').addEventListener('click', handlers.onSecondLightBuy);
    }
    $('howBtn').addEventListener('click', handlers.onHow);
    $('howBackBtn').addEventListener('click', handlers.onBackToMenu);
    $('bestiaryBtn').addEventListener('click', handlers.onBestiary);
    if ($('achievementsBtn') && handlers.onAchievements) {
      $('achievementsBtn').addEventListener('click', handlers.onAchievements);
    }
    if ($('achievementsBackBtn')) {
      $('achievementsBackBtn').addEventListener('click', handlers.onBackToMenu);
    }
    $('bestiaryBackBtn').addEventListener('click', handlers.onBackToMenu);
    $('diaryBtn').addEventListener('click', handlers.onDiary);
    $('versionBtn').addEventListener('click', handlers.onChangelog);
    $('changelogBackBtn').addEventListener('click', handlers.onBackToMenu);
    $('skillsBtn').addEventListener('click', handlers.onSkills);
    $('worldsBackBtn').addEventListener('click', handlers.onWorldsBack);
    $('startRunBtn').addEventListener('click', handlers.onStartRun);
    $('charactersBackBtn').addEventListener('click', handlers.onCharactersBack);
    $('skillsBackBtn').addEventListener('click', handlers.onBackToMenu);
    $('diaryBackBtn').addEventListener('click', handlers.onBackToMenu);
    $('shopBackBtn').addEventListener('click', handlers.onShopBack);
    $('resetTreeBtn').addEventListener('click', handlers.onResetTree);
    $('pauseBtn').addEventListener('click', handlers.onPause);
    $('resumeBtn').addEventListener('click', handlers.onResume);
    $('retireBtn').addEventListener('click', handlers.onRetire);
    $('relicContinueBtn').addEventListener('click', function () {
      var handler = relicContinueHandler;
      relicContinueHandler = null;
      if (handler) handler();
    });
    $('victoryExitBtn').addEventListener('click', handlers.onVictoryExit);
    $('victoryContinueBtn').addEventListener('click', handlers.onVictoryContinue);
    $('againBtn').addEventListener('click', handlers.onAgain);
    $('endMenuBtn').addEventListener('click', handlers.onMenu);
    $('rerollBtn').addEventListener('click', handlers.onReroll);
    $('difficultyBackBtn').addEventListener('click', handlers.onDifficultyBack);
    $('currencyCloseBtn').addEventListener('click', closeCurrencyInfo);
    $('confirmYesBtn').addEventListener('click', function () {
      if (confirmHandler) confirmHandler();
      confirmHandler = null;
    });
    $('confirmNoBtn').addEventListener('click', handlers.onConfirmCancel);
    document.querySelectorAll('[data-pause-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () { setPauseTab(btn.dataset.pauseTab); });
    });
    document.querySelectorAll('[data-shop-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () { setShopTab(btn.dataset.shopTab); });
    });
    $('pauseDetailClose').addEventListener('click', hidePauseDetail);
    $('pauseDetail').addEventListener('click', function (ev) {
      if (ev.target === $('pauseDetail')) hidePauseDetail();
    });
    document.querySelectorAll('[data-skills-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        renderSkills(btn.dataset.skillsFilter);
      });
    });
    document.querySelectorAll('[data-bestiary-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        renderBestiary(null, btn.dataset.bestiaryTab);
      });
    });
    /* Código de build: copiar el tuyo y ver uno pegado (solo lectura). */
    var copyBtn = $('copyBuildCodeBtn');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      copyBuildCode();
    });
    var viewBtn = $('viewBuildCodeBtn');
    if (viewBtn) viewBtn.addEventListener('click', function () {
      var input = $('buildCodeInput');
      renderBuildCode(input ? input.value : '', $('buildCodeResult'));
    });
    bindCurrencyButtons(document);
  }

  function copyBuildCode() {
    if (!lastBuildCode) return;
    function done() { toast('Código de build copiado: ' + lastBuildCode); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastBuildCode).then(done, function () {
        fallbackCopy();
      });
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = lastBuildCode;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); }
      catch (e) { toast('Tu código: ' + lastBuildCode); }
      document.body.removeChild(ta);
    }
  }

  /* Al cargar las fuentes el texto puede crecer un poco: reajustar
     menú/cartas para que sigan cabiendo sin scroll. */
  if (typeof document !== 'undefined' && document.fonts &&
      document.fonts.ready) {
    document.fonts.ready.then(function () { fitNoScrollScreens(); });
  }

  AV.ui = {
    show: show, hideAll: hideAll, setHudVisible: setHudVisible, toast: toast,
    fitNoScrollScreens: fitNoScrollScreens,
    confirm: confirm, renderMenu: renderMenu, renderBestiary: renderBestiary,
    renderAchievements: renderAchievements,
    showCurrencyInfo: showCurrencyInfo,
    renderWorlds: renderWorlds, renderWorldDetail: renderWorldDetail,
    renderWeekly: renderWeekly, renderSecondLight: renderSecondLight,
    renderDifficulty: renderDifficulty,
    renderCharacters: renderCharacters, renderSkills: renderSkills,
    renderDiaryRelics: renderDiaryRelics,
    renderDiary: renderDiary, renderChangelog: renderChangelog,
    renderShop: renderShop, renderCards: renderCards,
    updateHud: updateHud, showVictory: showVictory, showRelic: showRelic,
    showEnd: showEnd,
    bind: bind, renderPause: renderPause, setPauseTab: setPauseTab,
    setShopTab: setShopTab, renderMastery: renderMastery,
    hidePauseDetail: hidePauseDetail, showPickup: showPickup, $: $,
    characterSvg: characterSvg, buildSquaresHtml: buildSquaresHtml,
    renderBuildCode: renderBuildCode, copyBuildCode: copyBuildCode
  };
})(typeof window !== 'undefined' ? window : globalThis);

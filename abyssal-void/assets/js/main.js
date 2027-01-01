/* Arranque y máquina de estados:
   menú → mundos/Errantes/habilidades/diario/bestiario/cómo jugar/Mejoras →
   Descender (20 Guardianes en orden en una dificultad) o modo infinito
   por ciclos → nivel/pausa/victoria/fin. El progreso se guarda en el
   dispositivo tras cada cambio. Sin sonidos: no hay botón que los controle. */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid;
  var ui = AV.ui, $ = ui.$;

  var storage = root.localStorage;
  var save = AV.save.loadSave(storage);
  var run = null;
  /* menu | worlds | worldDetail | weekly | characters | skills | diary |
     bestiary | how | shop | difficulty | secondLight | playing | levelup |
     paused | victory | dying | end */
  var state = 'menu';
  var charactersReturn = 'menu';
  var browsingWorldId = null;
  var shopCharacterId = null;
  var confirmCancelAction = null;
  var deathTimer = 0;
  var lastTs = 0;

  function persist() { AV.save.storeSave(storage, save); }

  /* La app se clava al viewport visible real. En Safari iOS,
     visualViewport descuenta la barra del navegador y sigue su
     aparición/desaparición sin que la interfaz se corte ni se desplace. */
  function syncAppViewport() {
    var vv = root.visualViewport;
    var w = vv ? vv.width : root.innerWidth;
    var h = vv ? vv.height : root.innerHeight;
    var style = document.documentElement.style;
    style.setProperty('--app-w', Math.round(w) + 'px');
    style.setProperty('--app-h', Math.round(h) + 'px');
    style.setProperty('--app-top', Math.round(vv ? vv.offsetTop : 0) + 'px');
    style.setProperty('--app-left', Math.round(vv ? vv.offsetLeft : 0) + 'px');
    /* Menú y cartas se reajustan al nuevo alto visible: sin scroll. */
    if (ui.fitNoScrollScreens) ui.fitNoScrollScreens();
  }

  /* Sin pull-to-refresh nunca y sin scroll fuera de las ventanas:
     el arrastre vertical solo desplaza el interior de una ventana
     (.panel-scroll y zonas equivalentes). Fuera de ellas se bloquea,
     y dentro también se frena en los bordes para que el gesto no
     llegue a la página y Safari no enseñe el símbolo de recargar.
     Los botones siguen recibiendo su toque y el joystick/esquiva van
     por pointer events, no por touchmove. */
  /* Menú y cartas no están: caben enteros, sin scroll interno. */
  var SCROLL_ZONES = '.panel-scroll, .tree-scroll, .shop-section,' +
    ' .pause-section, .small-panel, .pause-detail-card';
  function blockPullToRefresh() {
    var lastY = null;
    document.addEventListener('touchstart', function (ev) {
      lastY = ev.touches && ev.touches.length === 1
        ? ev.touches[0].clientY : null;
    }, { passive: true });
    document.addEventListener('touchmove', function (ev) {
      var t = ev.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      var zone = t && t.closest ? t.closest(SCROLL_ZONES) : null;
      var y = ev.touches && ev.touches.length === 1
        ? ev.touches[0].clientY : null;
      if (zone && y !== null && lastY !== null) {
        var dy = y - lastY;
        var canScroll = zone.scrollHeight > zone.clientHeight + 1;
        var atTop = zone.scrollTop <= 0;
        var atBottom = zone.scrollTop + zone.clientHeight >=
          zone.scrollHeight - 1;
        lastY = y;
        /* Dentro de la ventana y con recorrido: scroll normal. */
        if (canScroll && !(atTop && dy > 0) && !(atBottom && dy < 0)) return;
      } else if (y !== null) {
        lastY = y;
      }
      if (ev.cancelable) ev.preventDefault();
    }, { passive: false });
    document.addEventListener('gesturestart', function (ev) {
      ev.preventDefault();
    }, { passive: false });
    /* Sin zoom por doble toque/clic en todo el juego: iOS Safari puede
       ignorar user-scalable=no, así que el doble toque se corta aquí.
       Los botones y campos siguen recibiendo su toque normal. */
    document.addEventListener('dblclick', function (ev) {
      ev.preventDefault();
    }, { passive: false });
    var lastTapAt = 0, lastTapX = 0, lastTapY = 0;
    document.addEventListener('touchend', function (ev) {
      if (!ev.changedTouches || ev.changedTouches.length !== 1) return;
      var t = ev.changedTouches[0];
      var now = Date.now();
      var near = Math.abs(t.clientX - lastTapX) < 40 &&
        Math.abs(t.clientY - lastTapY) < 40;
      var target = ev.target;
      var interactive = target && target.closest &&
        target.closest('button, input, textarea, select, a, label');
      if (!interactive && now - lastTapAt < 350 && near && ev.cancelable) {
        ev.preventDefault();
      }
      lastTapAt = now; lastTapX = t.clientX; lastTapY = t.clientY;
    }, { passive: false });
    /* Pinch con dos dedos: tampoco agranda. */
    document.addEventListener('touchmove', function (ev) {
      if (ev.touches && ev.touches.length > 1 && ev.cancelable) {
        ev.preventDefault();
      }
    }, { passive: false });
  }

  function syncViewport() {
    if (!run || !AV.renderer.getViewport) return;
    var vp = AV.renderer.getViewport();
    AV.engine.setViewport(run, vp.width, vp.height);
  }

  function menuWorld() {
    var next = AV.progress.nextObjective(save);
    return next ? next.world : AV.WORLDS[AV.WORLDS.length - 1];
  }

  function syncMenuBackdrop() {
    AV.renderer.setPalette(menuWorld());
    var menuChar = AV.data.characterById(save.selectedCharacter);
    AV.renderer.setMenuCharacter(menuChar,
      AV.meta ? AV.meta.aspectForSave(save, menuChar.id) : null,
      AV.meta ? AV.meta.auraForSave(save, menuChar.id) : null);
  }

  function goMenu() {
    if (save.continueRun && save.continueRun.weekly && AV.meta &&
        save.continueRun.weekKey !== AV.meta.weeklyChallenge().weekKey) {
      save.continueRun = null;
      persist();
    }
    run = null;
    state = 'menu';
    AV.input.setEnabled(false);
    ui.setHudVisible(false);
    syncMenuBackdrop();
    ui.renderMenu(save);
    ui.show('menuScreen');
    claimAchievements();
  }

  function goWorlds() {
    state = 'worlds';
    browsingWorldId = null;
    AV.input.setEnabled(false);
    ui.setHudVisible(false);
    syncMenuBackdrop();
    ui.renderWorlds(save, goWorldDetail);
    ui.show('worldsScreen');
  }

  /* Desafío semanal: menú propio, separado de Mundos / Descender. */
  function goWeekly() {
    state = 'weekly';
    AV.input.setEnabled(false);
    ui.setHudVisible(false);
    syncMenuBackdrop();
    ui.renderWeekly(save);
    ui.show('weeklyScreen');
  }

  function goWorldDetail(worldId) {
    state = 'worldDetail';
    browsingWorldId = worldId;
    AV.renderer.setPalette(AV.data.worldById(worldId));
    ui.renderWorldDetail(save, worldId,
      function (w, b) { startEndless(w, b); }, goWorlds);
    ui.show('worldsScreen');
  }

  /* Descender: selector de dificultad de la run completa. */
  function goDifficulty() {
    state = 'difficulty';
    AV.input.setEnabled(false);
    ui.setHudVisible(false);
    syncMenuBackdrop();
    ui.renderDifficulty(save, function (difficultyId) {
      startFullRun(difficultyId);
    });
    ui.show('difficultyScreen');
  }

  function goCharacters(from) {
    charactersReturn = from || charactersReturn;
    state = 'characters';
    AV.input.setEnabled(false);
    ui.setHudVisible(false);
    ui.renderCharacters(save, buyCharacter, selectCharacter);
    ui.show('charactersScreen');
  }

  function buyCharacter(id) {
    if (AV.progress.buyCharacter(save, id)) {
      persist();
      var def = AV.data.characterById(id);
      shopCharacterId = id;
      syncMenuBackdrop();
      ui.renderCharacters(save, buyCharacter, selectCharacter);
      ui.renderMenu(save);
      ui.toast(def.name + ' despierta. Nueva entrada del Diario');
      claimAchievements();
    } else {
      ui.toast('Te faltan ◆: derrota Guardianes o Ecos');
    }
  }

  function selectCharacter(id) {
    if (AV.progress.selectCharacter(save, id)) {
      shopCharacterId = id;
      persist();
      syncMenuBackdrop();
      ui.renderCharacters(save, buyCharacter, selectCharacter);
      ui.renderMenu(save);
    }
  }

  function goSkills() {
    state = 'skills';
    ui.renderSkills('skills', save);
    ui.show('skillsScreen');
  }

  function goDiary() {
    state = 'diary';
    ui.renderDiary(save);
    ui.show('diaryScreen');
  }

  function goBestiary() {
    state = 'bestiary';
    ui.renderBestiary(save);
    ui.show('bestiaryScreen');
  }

  /* Logros: cobra los recién conseguidos (retroactivos incluidos) una
     sola vez y avisa breve. Devuelve true si entró algo. */
  function claimAchievements() {
    if (!AV.meta || !AV.meta.claimAchievements) return false;
    var res = AV.meta.claimAchievements(save);
    if (!res.unlocked.length) return false;
    persist();
    ui.renderMenu(save);
    ui.toast(res.unlocked.length === 1
      ? '★ Logro: ' + res.unlocked[0].name + ' · ✧ +' + res.shards
      : '★ ' + res.unlocked.length + ' logros nuevos · ✧ +' + res.shards);
    return true;
  }

  function goAchievements() {
    state = 'achievements';
    AV.input.setEnabled(false);
    ui.setHudVisible(false);
    claimAchievements();
    ui.renderAchievements(save);
    ui.show('achievementsScreen');
  }

  function goHow() {
    state = 'how';
    ui.show('howScreen');
  }

  function goChangelog() {
    state = 'changelog';
    ui.renderChangelog();
    ui.show('changelogScreen');
  }

  function goShop(characterId) {
    state = 'shop';
    shopCharacterId = characterId || shopCharacterId || save.selectedCharacter;
    if (!AV.progress.ownsCharacter(save, shopCharacterId)) {
      shopCharacterId = save.selectedCharacter;
    }
    /* Maestría sembrada de guardados antiguos: se cobra una vez al
       abrir Mejoras, con aviso claro. */
    if (AV.meta) {
      var claimed = AV.meta.claimMasteryRewards(save, shopCharacterId);
      if (claimed.unlocked.length) {
        persist();
        var charDef = AV.data.characterById(shopCharacterId);
        ui.toast(claimed.unlocked[claimed.unlocked.length - 1].icon +
          ' Maestría de ' + charDef.name + ': ✧ +' + claimed.shards +
          (claimed.voidFragments ? ' · ◆ +' + claimed.voidFragments : ''));
      }
    }
    AV.input.setEnabled(false);
    ui.setHudVisible(false);
    ui.renderShop(save, buyTreeNode, shopCharacterId, selectShopCharacter,
      shopHandlers());
    ui.show('shopScreen');
  }

  /* Cambiar de Errante en Mejoras también lo deja elegido para jugar. */
  function selectShopCharacter(id) {
    if (AV.progress.selectCharacter(save, id)) {
      shopCharacterId = id;
      persist();
      syncMenuBackdrop();
      goShop(id);
      ui.renderMenu(save);
    }
  }

  function buyTreeNode(id, characterId) {
    characterId = characterId || shopCharacterId || save.selectedCharacter;
    if (AV.save.buyTreeNode(save, id, characterId)) {
      persist();
      ui.renderShop(save, buyTreeNode, characterId, selectShopCharacter,
        shopHandlers());
      ui.renderMenu(save);
    } else {
      ui.toast('No te llegan las esquirlas ✧');
    }
  }

  function shopHandlers() {
    return {
      onBuyAura: buyAura,
      onToggleAura: toggleAura,
      onSecondLight: openSecondLight
    };
  }

  function buyAura(characterId) {
    if (AV.progress.buyAura(save, characterId)) {
      persist();
      syncMenuBackdrop();
      goShop(characterId);
      ui.renderMenu(save);
      var aura = AV.meta.auraDef(characterId);
      ui.toast('✦ ' + aura.name + ' equipada (solo aspecto)');
      claimAchievements();
    } else {
      ui.toast('Te faltan ◆ para el aura');
    }
  }

  function toggleAura(characterId) {
    if (AV.progress.toggleAura(save, characterId)) {
      persist();
      syncMenuBackdrop();
      goShop(characterId);
      ui.renderMenu(save);
    }
  }

  /* Segunda Luz: tocarla nunca compra. Abre la explicación; solo el
     botón Comprar de la ventana cobra, una vez. */
  function openSecondLight() {
    state = 'secondLight';
    AV.input.setEnabled(false);
    ui.setHudVisible(false);
    ui.renderSecondLight(save);
    ui.show('secondLightScreen');
  }

  function closeSecondLight() {
    /* Solo se abre desde el menú principal. */
    goMenu();
  }

  function confirmSecondLight() {
    if (AV.progress.buySecondLight(save)) {
      persist();
      closeSecondLight();
      ui.toast('Segunda Luz lista');
    } else {
      /* Ya la tienes o no te llega: la ventana lo dice y no cobra. */
      ui.renderSecondLight(save);
    }
  }

  /* Reiniciar el árbol del Errante que estás viendo: devuelve todo lo
     gastado en él para repartirlo de otra forma, sin penalización. */
  function resetTree() {
    var characterId = shopCharacterId || save.selectedCharacter;
    var character = AV.data.characterById(characterId);
    var spent = AV.progress.treeSpent(save, characterId);
    if (spent <= 0) return;
    confirmCancelAction = goShop;
    ui.confirm('¿Reiniciar el árbol de ' + character.name + '?',
      'Recuperas ✧ ' + spent + ' y podrás cambiar de rama. ' +
      'Su Nivel baja a 1 hasta volver a gastar.',
      function () {
        var refund = AV.save.resetTree(save, characterId);
        persist();
        goShop(characterId);
        ui.renderMenu(save);
        ui.toast('↺ Árbol reiniciado: ✧ +' + refund + ' devueltas');
      }, 'Sí, reiniciar');
  }

  function beginRun(selection, options) {
    options = options || {};
    run = AV.engine.createRun(save, null, selection);
    if (options.checkpoint) AV.engine.restoreCheckpoint(run, options.checkpoint);
    syncViewport();
    AV.renderer.setPalette(run.world);
    ui.hideAll();
    ui.setHudVisible(true);
    ui.updateHud(run);
    AV.input.reset();
    AV.input.setEnabled(true);
    if (run.pendingLevels > 0) {
      openLevelUp();
    } else {
      state = 'playing';
    }
  }

  /* Descender: desde el primer Guardián, los 20 en orden en la
     dificultad elegida. Sustituye al checkpoint guardado si lo hay,
     con confirmación. */
  function startFullRun(difficulty, options) {
    options = options || {};
    difficulty = difficulty === 'nightmare' ? 'nightmare'
      : difficulty === 'hard' ? 'hard' : 'normal';
    if (!AV.progress.canPlayRunDifficulty(save, difficulty)) {
      var locked = AV.progress.runDifficultyStates(save)
        .filter(function (st) { return st.id === difficulty; })[0];
      ui.toast((locked && locked.lockReason ? locked.lockReason : 'Esa dificultad aún está sellada'));
      return;
    }
    if (save.continueRun && !options.confirmed) {
      confirmCancelAction = goDifficulty;
      ui.confirm('¿Sustituir la run guardada?',
        'Perderás ese punto de continuación. Lo asegurado se queda.',
        function () {
          save.continueRun = null;
          persist();
          startFullRun(difficulty, { confirmed: true });
        }, 'Sí, empezar otra');
      return;
    }
    var firstWorld = AV.WORLDS[0];
    beginRun({ worldId: firstWorld.id, bossId: firstWorld.bosses[0].id,
      mode: 'run', difficulty: difficulty, fullRunEligible: true });
    ui.toast('Run ' + run.difficultyDef.name + ': 20 Guardianes en orden');
  }

  /* Infinito: única repetición de un Guardián suelto, solo si ya cayó.
     No toca el checkpoint ni desbloquea dificultades. */
  function startEndless(worldId, bossId) {
    if (!AV.progress.canPlayEndless(save, worldId, bossId)) {
      ui.toast('El modo infinito se abre al derrotar a ese Guardián');
      return;
    }
    beginRun({ worldId: worldId, bossId: bossId, mode: 'endless', difficulty: 'endless' });
    ui.toast('∞ Modo infinito contra ' + run.bossDef.name + ': cada ciclo, más duro');
  }

  /* Desafío semanal: misma semilla y modificadores toda la semana.
     Modo aparte e independiente de la run guardada: empezarlo nunca
     sustituye ni borra el Continuar Run, y dentro no se puede guardar
     progreso ni huir. ◆ una vez por Eco y semana; luego, solo ✧. */
  function startWeekly() {
    var firstWorld = AV.WORLDS[0];
    beginRun({ worldId: firstWorld.id, bossId: firstWorld.bosses[0].id,
      mode: 'weekly', difficulty: 'normal', fullRunEligible: false });
    ui.toast('☾ Desafío semanal: ' +
      run.weekly.modifiers.map(function (m) { return m.name; }).join(' · '));
  }

  /* Reanuda la run guardada tras el último Guardián derrotado. El punto
     se queda guardado durante el descenso: cerrar la app vuelve aquí;
     morir o huir en pausa lo borra, y derrotar el siguiente Guardián lo
     actualiza. */
  function continueRun() {
    var cp = AV.save.normalizeContinueRun(save.continueRun, save);
    if (!cp) {
      save.continueRun = null;
      persist();
      ui.renderMenu(save);
      ui.toast('No hay ninguna run guardada');
      return;
    }
    /* Checkpoint semanal de versiones anteriores: se reanuda una sola
       vez y se consume al entrar, porque el desafío ya no se guarda.
       El de la run normal se queda durante el descenso. */
    save.continueRun = cp.weekly ? null : cp;
    AV.progress.selectCharacter(save, cp.characterId);
    shopCharacterId = cp.characterId;
    persist();
    syncMenuBackdrop();
    beginRun({ worldId: cp.worldId, bossId: cp.bossId,
      mode: cp.weekly ? 'weekly' : 'run',
      difficulty: cp.weekly ? 'normal' : (cp.difficulty || 'normal'),
      fullRunEligible: cp.fullRunEligible === true,
      secondLightUsed: cp.secondLightUsed === true,
      characterId: cp.characterId }, { checkpoint: cp });
  }

  function openLevelUp() {
    state = 'levelup';
    /* Al abrir las cartas el joystick se suelta y el personaje se
       para: ningún toque fantasma lo deja andando solo. La esquiva
       en buffer también caduca aquí. */
    if (run) run.dashBuffer = 0;
    AV.input.setEnabled(false);
    var cards = AV.upgrades.chooseThree(run.build, run.rng);
    ui.renderCards(run, cards, pickCard);
    ui.show('levelScreen');
  }

  function pickCard(card) {
    AV.upgrades.apply(run, card);
    run.pendingLevels = Math.max(0, run.pendingLevels - 1);
    var fusion = AV.upgrades.fusionById(card.id);
    var synergy = fusion && AV.meta
      ? AV.meta.synergyFor(run.character.id, card.id) : null;
    var grade = AV.upgrades.gradeById(card.grade);
    var gradeText = grade.mult > 1
      ? grade.icon + ' ' + grade.name.toUpperCase() + ' ×' +
        String(grade.mult).replace('.', ',') + ' · ' : '';
    ui.showPickup(gradeText + (synergy
      ? '◆ SINERGIA · ' + card.icon + ' ' + card.name + ' · ' + synergy.desc
      : fusion
      ? '★ FUSIÓN · ' + card.icon + ' ' + card.name
      : card.icon + ' ' + card.name + ' · ' + (run.build[card.id] || 0) +
        '/' + AV.upgrades.maxFor(card.id)));
    ui.updateHud(run);
    if (run.pendingLevels > 0) {
      openLevelUp();
    } else {
      AV.input.reset();
      AV.input.setEnabled(true);
      ui.hideAll();
      state = 'playing';
    }
  }

  function rerollCards() {
    if (!run || run.rerolls <= 0) return;
    run.rerolls -= 1;
    openLevelUp();
  }

  function pauseGame() {
    if (state !== 'playing' || !run) return;
    state = 'paused';
    run.dashBuffer = 0;
    AV.input.setEnabled(false);
    var branch = run.branchId && AV.meta
      ? AV.meta.branchDef(run.character.id, run.branchId) : null;
    $('pauseInfo').textContent = run.character.name +
      (branch ? ' · Rama: ' + branch.name : ' · Sin rama') +
      ' · ' + run.world.name +
      (run.endless
        ? ' · ∞ Modo infinito, ciclo ' + run.cycle + ' contra ' + run.bossDef.name
        : run.weekly
        ? ' · ☾ Desafío semanal · Eco ' +
          (run.bossesDefeatedInRun + 1) + '/20: ' +
          (run.bossRevealed ? run.bossDef.name : '???')
        : ' · Run ' + run.difficultyDef.name + ' · Guardián ' +
          (run.bossesDefeatedInRun + 1) + '/20: ' +
          (run.bossRevealed ? run.bossDef.name : '???')) +
      ' · Nivel del Errante ' + AV.progress.wandererLevel(save, run.character.id) +
      (run.weekly ? ' · Segunda Luz no funciona aquí'
        : run.secondLight ? ' · Segunda Luz lista'
        : run.secondLightUsed ? ' · Segunda Luz usada' : '') +
      ' · Botín: ✧ ' + run.lootShards + (run.lootVoid > 0 ? ' · ◆ ' + run.lootVoid : '');
    ui.renderPause(run, save);
    ui.show('pauseScreen');
  }

  function resumeGame() {
    if (state !== 'paused') return;
    ui.hidePauseDetail();
    AV.input.reset();
    AV.input.setEnabled(true);
    ui.hideAll();
    state = 'playing';
  }

  /* Muerte: pantalla de fin con solo reintentar o huir. */
  function endRun(cause) {
    var summary = AV.engine.finishRun(run, save, cause);
    persist();
    state = 'end';
    AV.input.setEnabled(false);
    ui.setHudVisible(false);
    syncMenuBackdrop();
    ui.showEnd(summary);
    ui.renderMenu(save);
    ui.show('endScreen');
    claimAchievements();
  }

  /* Huir en pausa: borra el checkpoint y muestra el resumen de la run.
     En el Desafío semanal no se puede huir (el botón ni aparece). */
  function fleeWithLoot() {
    if (!run) { goMenu(); return; }
    if (run.mode === 'weekly') return;
    endRun('flee');
  }

  /* Salir de la victoria sin huir: con siguiente Guardián, «Guardar
     progreso» conserva el checkpoint para Continuar run en la misma
     dificultad (también tras cerrar el juego) y no duplica el botín ya
     asegurado. Sin checkpoint (último Guardián) cierra la run. */
  function exitVictory() {
    if (!run) { goMenu(); return; }
    /* Semanal con Guardianes por delante: no hay Guardar progreso ni
       salida; solo seguir descendiendo (el botón ni aparece). Al
       completar los 20 sí cierra y vuelve al menú. */
    if (run.mode === 'weekly' &&
        AV.progress.nextBossAfter(run.worldIndex, run.bossIndex)) return;
    if (AV.engine.saveProgress(run, save)) {
      persist();
      goMenu();
      ui.toast('Guardado: sigue con «Continuar run»');
      return;
    }
    endRun('victory');
  }

  /* Cobros pendientes del motor: bestiario y ciclos infinitos. */
  function drainRunCredits() {
    if (!run) return;
    if (run.pendingBestiary.length) {
      var names = {
        chaser: 'Acechador', fast: 'Dardo', shooter: 'Escupidor',
        tank: 'Coloso', elite: 'Élite'
      };
      var fresh = [];
      run.pendingBestiary.forEach(function (entry) {
        var id = typeof entry === 'string' ? entry : entry.id;
        var worldId = typeof entry === 'string' ? null : entry.worldId;
        var world = worldId ? AV.data.worldById(worldId) : null;
        if (entry && entry.sunkEco) {
          var eco = AV.progress.sunkEcoById(id);
          if (AV.progress.unlockSunkEco(save, id)) {
            fresh.push(eco ? eco.name : id);
          }
          return;
        }
        var res = AV.progress.unlockCreature(save, id, worldId);
        if (res.newEntry) fresh.push(names[id] || id);
        else if (res.newVariant && world) {
          fresh.push((names[id] || id) + ' de ' + world.name);
        }
      });
      run.pendingBestiary.length = 0;
      if (fresh.length) {
        persist();
        ui.toast('☠ Bestiario: ' + fresh.join(', ') + ' descubierto' +
          (fresh.length === 1 ? '' : 's'));
      }
    }
    if (run.pendingEndless) {
      AV.engine.claimEndlessReward(run, save);
      persist();
    }
    if (run.pendingMastery && run.pendingMastery.length && AV.meta) {
      var masteryUnlocks = [];
      run.pendingMastery.forEach(function (event) {
        var res = AV.meta.recordMastery(save, run.character.id, event);
        masteryUnlocks = masteryUnlocks.concat(res.unlocked);
      });
      run.pendingMastery.length = 0;
      if (masteryUnlocks.length) {
        run.masteryUnlocks = (run.masteryUnlocks || []).concat(masteryUnlocks);
        var lastUnlock = masteryUnlocks[masteryUnlocks.length - 1];
        var totalShards = masteryUnlocks.reduce(function (sum, u) {
          return sum + u.shards;
        }, 0);
        var totalVoid = masteryUnlocks.reduce(function (sum, u) {
          return sum + u.voidFragments;
        }, 0);
        ui.toast(lastUnlock.icon + ' Maestría ' + lastUnlock.name +
          ' de ' + run.character.name + ': ✧ +' + totalShards +
          (totalVoid ? ' · ◆ +' + totalVoid : ''));
      }
      persist();
    }
    if (run.secondLightPendingConsume) {
      run.secondLightPendingConsume = false;
      save.secondLight = Math.max(0, (save.secondLight || 0) - 1);
      persist();
      ui.renderMenu(save);
    }
    run.events.length = 0;
    claimAchievements();
  }

  function frame(ts) {
    requestAnimationFrame(frame);
    var intervalMs = lastTs ? ts - lastTs : 0;
    var dt = Math.min(0.033, lastTs ? intervalMs / 1000 : 0.016);
    lastTs = ts;
    var time = ts / 1000;
    /* Calidad adaptativa: solo se observa en partida (en menús el
       dibujo es barato y recuperaría un nivel que luego no sostiene).
       El trabajo incluye motor, HUD y dibujo de este frame. */
    var wasPlaying = (state === 'playing' || state === 'dying') && !!run;
    var workStart = wasPlaying && root.performance
      ? root.performance.now() : 0;
    if (wasPlaying && AV.renderer.getQuality) {
      run.particleScale = AV.renderer.getQuality().particleScale;
    }

    if (state === 'playing' && run) {
      syncViewport();
      AV.engine.update(run, dt, AV.input.read());
      drainRunCredits();
      ui.updateHud(run);
      if (run.over && run.cause === 'death') {
        if (run.mode === 'run' && save.continueRun) {
          save.continueRun = null;
          persist();
        }
        state = 'dying';
        AV.input.setEnabled(false);
        deathTimer = 1.15;
      } else if (run.awaitingVictoryChoice) {
        /* La muerte del Guardián ya se vio en pantalla; ahora sí, victoria.
           Cobrar ◆/reliquia/esquirlas ya: aunque luego guardes el progreso,
           es tuyo y no se duplica al reanudar. */
        var result = AV.engine.claimBossReward(run, save);
        if (result) result.wandererLevel = AV.progress.wandererLevel(save, run.character.id);
        persist();
        var next = AV.progress.nextBossAfter(run.worldIndex, run.bossIndex);
        if (next && run.mode === 'weekly') {
          /* Siguiente descenso del desafío: el siguiente Eco, sin
             nombrar ni revelar al Guardián de ese tramo. */
          next = { world: next.world, worldIndex: next.worldIndex,
            bossIndex: next.bossIndex,
            boss: AV.engine.weeklyEcoDef(run.weekly, next.worldIndex, next.bossIndex) };
          next.revealed = AV.progress.isEcoRevealed(save, next.boss.id);
        } else if (next) {
          next.revealed = AV.progress.isBossDefeated(save, next.boss.id);
        }
        state = 'victory';
        AV.input.setEnabled(false);
        ui.showVictory(run, result, next);
        /* Reliquia nueva (solo la primera vez): ventana emergente con
           cuál es y qué hace, antes de Seguir/Guardar. Si ya la
           tenías, result.relic es null y no se anuncia. */
        if (result && result.relic) {
          ui.showRelic(result.relic, function () {
            ui.show('victoryScreen');
          });
        } else {
          ui.show('victoryScreen');
        }
      } else if (run.pendingLevels > 0 && !run.bossDeath) {
        openLevelUp();
      }
    } else if (state === 'dying' && run) {
      syncViewport();
      AV.engine.update(run, dt, { x: 0, y: 0, dash: false });
      drainRunCredits();
      deathTimer -= dt;
      if (deathTimer <= 0) endRun('death');
    }

    var inGame = ['playing', 'levelup', 'paused', 'victory', 'dying', 'end'].indexOf(state) >= 0;
    AV.renderer.draw(inGame ? run : null, time);
    if (wasPlaying && AV.renderer.observeFrame) {
      AV.renderer.observeFrame(intervalMs,
        root.performance ? root.performance.now() - workStart : 0);
    }
  }

  ui.bind({
    onPlay: goWorlds,
    onWeeklyMenu: goWeekly,
    onWeeklyBack: goMenu,
    onStartWeekly: function () { startWeekly(); },
    onContinue: continueRun,
    onCharacters: function () { goCharacters('menu'); },
    onStartRun: goDifficulty,
    onCharactersBack: function () {
      if (charactersReturn === 'worlds') {
        if (browsingWorldId) goWorldDetail(browsingWorldId); else goWorlds();
      } else {
        goMenu();
      }
    },
    onSkills: goSkills,
    onDiary: goDiary,
    onBestiary: goBestiary,
    onAchievements: goAchievements,
    onHow: goHow,
    onChangelog: goChangelog,
    onBackToMenu: goMenu,
    onWorldsBack: goMenu,
    onShop: goShop,
    onSecondLight: openSecondLight,
    onSecondLightCancel: closeSecondLight,
    onSecondLightBuy: confirmSecondLight,
    onShopBack: goMenu,
    onResetTree: resetTree,
    onConfirmCancel: function () {
      var action = confirmCancelAction || goShop;
      confirmCancelAction = null;
      action();
    },
    onPause: pauseGame,
    onResume: resumeGame,
    onRetire: fleeWithLoot,
    onVictoryExit: exitVictory,
    onDifficultyBack: goWorlds,
    onVictoryContinue: function () {
      if (!run) return;
      var next = AV.engine.advanceToNextBoss(run, save);
      if (!next) { exitVictory(); return; }
      persist();
      syncViewport();
      AV.renderer.setPalette(run.world);
      ui.hideAll();
      ui.setHudVisible(true);
      ui.updateHud(run);
      AV.input.reset();
      AV.input.setEnabled(true);
      if (run.pendingLevels > 0) {
        openLevelUp();
      } else {
        state = 'playing';
      }
    },
    onAgain: function () {
      if (run && run.summary && run.summary.mode === 'endless') {
        var sel = run.summary.selection;
        startEndless(sel.worldId, sel.bossId);
      } else if (run && run.summary && run.summary.mode === 'weekly') {
        startWeekly();
      } else if (run && run.summary) {
        /* Morir termina la run: se empieza otra entera, no ese Guardián. */
        startFullRun(run.summary.difficulty, { confirmed: true });
      } else {
        goWorlds();
      }
    },
    onMenu: goMenu,
    onReroll: rerollCards
  });

  AV.input.init(
    { canvas: $('gameCanvas'), joystick: $('joystick'), joyKnob: $('joyKnob'), dashBtn: $('dashBtn') },
    { onPauseKey: function () { if (state === 'playing') pauseGame(); else if (state === 'paused') resumeGame(); } }
  );

  /* Tocar la pantalla tras el primer segundo salta la muerte del Guardián. */
  $('gameCanvas').addEventListener('pointerdown', function () {
    if (state === 'playing' && run && run.bossDeath) AV.engine.skipBossDeath(run);
  });
  root.addEventListener('keydown', function (ev) {
    if (state === 'playing' && run && run.bossDeath &&
        (ev.key === ' ' || ev.key === 'Enter')) AV.engine.skipBossDeath(run);
  });

  root.addEventListener('resize', function () {
    syncAppViewport();
    AV.renderer.resize();
    syncViewport();
  });
  /* Safari iOS: al aparecer/desaparecer la barra del navegador cambia el
     viewport visual sin disparar siempre resize en window. */
  if (root.visualViewport) {
    root.visualViewport.addEventListener('resize', function () {
      syncAppViewport();
      AV.renderer.resize();
      syncViewport();
    });
    root.visualViewport.addEventListener('scroll', syncAppViewport);
  }
  root.addEventListener('orientationchange', function () {
    syncAppViewport();
    setTimeout(function () {
      syncAppViewport(); AV.renderer.resize(); syncViewport();
    }, 120);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      AV.input.reset();
      if (state === 'playing') pauseGame();
    }
  });

  blockPullToRefresh();
  syncAppViewport();
  AV.renderer.init($('gameCanvas'));
  goMenu();
  /* Migración al árbol: avisa de la devolución una sola vez. */
  if (save.migrationRefund > 0) {
    var refunded = save.migrationRefund;
    delete save.migrationRefund;
    persist();
    ui.toast('✧ +' + refunded + ' devueltas: gástalas en Mejoras');
  }
  requestAnimationFrame(frame);

  /* Ganchos discretos para pruebas automatizadas (sonda) del prototipo. */
  AV.debug = {
    getState: function () { return state; },
    getRun: function () { return run; },
    getQuality: function () {
      return AV.renderer.getQuality ? AV.renderer.getQuality() : null;
    },
    getSave: function () { return save; },
    startFullRun: startFullRun,
    startWeekly: startWeekly,
    startEndless: startEndless,
    pauseGame: pauseGame,
    endRun: endRun,
    continueRun: continueRun,
    goShop: goShop,
    setShopTab: ui.setShopTab,
    goWorlds: goWorlds,
    goWeekly: goWeekly,
    goWorldDetail: goWorldDetail,
    goDifficulty: goDifficulty,
    goCharacters: function () { goCharacters('menu'); },
    goDiary: goDiary,
    goBestiary: goBestiary,
    goAchievements: goAchievements,
    goHow: goHow,
    goSkills: goSkills,
    goMenu: goMenu,
    buyAura: buyAura,
    toggleAura: toggleAura,
    openSecondLight: openSecondLight,
    closeSecondLight: closeSecondLight,
    confirmSecondLight: confirmSecondLight,
    persist: persist
  };
})(window);

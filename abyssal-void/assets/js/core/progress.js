/* Progreso del descenso: desbloqueos secuenciales, recompensas de jefe,
   reliquias y compra/selección de personajes. Puro y testeable en Node. */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};

  function isBossDefeated(save, bossId) { return !!(save.defeatedBosses && save.defeatedBosses[bossId]); }

  /* Un mundo se abre al derrotar al Soberano (jefe final) del anterior.
     Nadie pierde un mundo ya alcanzado: si algún Guardián de este mundo
     (o de uno posterior) ya cayó, sigue abierto. Además, quien ya tenía
     el Corazón abierto antes de La Forja Muerta (v0.15.0) lo conserva
     vía save.unlockedWorlds (ver migración en save.js). */
  function isWorldUnlocked(save, worldIndex) {
    if (worldIndex <= 0) return true;
    var world = AV.WORLDS[worldIndex];
    var prev = AV.WORLDS[worldIndex - 1];
    if (!world || !prev) return false;
    if (save.unlockedWorlds && save.unlockedWorlds[world.id]) return true;
    if (isBossDefeated(save, prev.bosses[prev.bosses.length - 1].id)) return true;
    for (var wi = worldIndex; wi < AV.WORLDS.length; wi++) {
      var bosses = AV.WORLDS[wi].bosses;
      for (var bi = 0; bi < bosses.length; bi++) {
        if (isBossDefeated(save, bosses[bi].id)) return true;
      }
    }
    return false;
  }

  /* 'defeated' | 'available' | 'locked' — secuencial dentro del mundo. */
  function bossState(save, worldIndex, bossIndex) {
    var world = AV.WORLDS[worldIndex];
    if (!world || !world.bosses[bossIndex]) return 'locked';
    if (isBossDefeated(save, world.bosses[bossIndex].id)) return 'defeated';
    if (!isWorldUnlocked(save, worldIndex)) return 'locked';
    if (bossIndex === 0) return 'available';
    return isBossDefeated(save, world.bosses[bossIndex - 1].id) ? 'available' : 'locked';
  }

  function canPlayBoss(save, worldId, bossId) {
    var wi = AV.data.worldIndex(worldId);
    if (wi < 0) return false;
    var bosses = AV.WORLDS[wi].bosses;
    for (var i = 0; i < bosses.length; i++) {
      if (bosses[i].id === bossId) return bossState(save, wi, i) !== 'locked';
    }
    return false;
  }

  /* Fragmentos del Vacío ◆ (v0.11.0): cada Guardián en run da siempre.
     La primera victoria en cada dificultad paga completo; las
     repetidas, un tercio. Difícil y Pesadilla dan más por Guardián. */
  function bossReward(bossDef, firstTime) {
    return firstTime === false
      ? Math.max(1, Math.round(bossDef.reward / 3)) : bossDef.reward;
  }

  /* ◆ de un Guardián según dificultad y si es primera victoria ahí:
     Normal base, Difícil +75% y Pesadilla +125%; repetida, un tercio.
     Infinito: 0 ◆. Los ◆ del semanal son por Eco (ver meta.js).
     Sin firstTime se asume primera. */
  function bossVoidReward(bossDef, difficultyId, firstTime) {
    if (difficultyId === 'endless' || difficultyId === 'weekly') return 0;
    var full = difficultyId === 'hard' ? Math.round(bossDef.reward * 1.75)
      : difficultyId === 'nightmare' ? Math.round(bossDef.reward * 2.25)
      : bossDef.reward;
    return firstTime === false ? Math.max(1, Math.round(full / 3)) : full;
  }

  /* ◆ totales de una run completa de 20 Guardianes por dificultad,
     primera vez o repetida. */
  function runVoidTotal(difficultyId, firstTime) {
    var total = 0;
    AV.WORLDS.forEach(function (w) {
      w.bosses.forEach(function (b) {
        total += bossVoidReward(b, difficultyId, firstTime);
      });
    });
    return total;
  }

  /* Aplica la victoria sobre un Guardián al guardado.
     Devuelve qué se ganó (para la pantalla de victoria). */
  function applyBossVictory(save, worldId, bossId) {
    var wi = AV.data.worldIndex(worldId);
    var boss = AV.data.bossById(worldId, bossId);
    if (wi < 0 || !boss) return null;
    var world = AV.WORLDS[wi];
    var firstTime = !isBossDefeated(save, bossId);
    var reward = bossReward(boss, firstTime);
    save.voidFragments += reward;
    save.stats.totalVoid = (save.stats.totalVoid || 0) + reward;
    save.defeatedBosses[bossId] = true;
    save.lore[bossId] = true;
    var bestiaryNew = unlockBestiary(save, bossId);

    var result = {
      worldId: worldId, bossId: bossId, bossName: boss.name, bossTitle: boss.title,
      firstTime: firstTime, repeat: !firstTime, voidFragments: reward, final: !!boss.final,
      bestiaryNew: bestiaryNew,
      relic: null, unlockedWorld: null, completedAll: false
    };
    if (boss.final && firstTime) {
      var relic = AV.data.relicById(world.relicId);
      if (relic && !save.relics[relic.id]) {
        save.relics[relic.id] = true;
        result.relic = relic;
      }
      if (wi + 1 < AV.WORLDS.length) {
        result.unlockedWorld = AV.WORLDS[wi + 1];
      } else {
        result.completedAll = true;
        save.lore.epilogo = true;
      }
    }
    return result;
  }

  function worldProgress(save, worldIndex) {
    var world = AV.WORLDS[worldIndex];
    var done = 0;
    world.bosses.forEach(function (b) { if (isBossDefeated(save, b.id)) done += 1; });
    return { done: done, total: world.bosses.length };
  }

  /* Siguiente Guardián por derrotar (para el menú), o null si todo cayó. */
  function nextObjective(save) {
    for (var wi = 0; wi < AV.WORLDS.length; wi++) {
      if (!isWorldUnlocked(save, wi)) break;
      var bosses = AV.WORLDS[wi].bosses;
      for (var bi = 0; bi < bosses.length; bi++) {
        if (!isBossDefeated(save, bosses[bi].id)) {
          return { world: AV.WORLDS[wi], boss: bosses[bi], worldIndex: wi, bossIndex: bi };
        }
      }
    }
    return null;
  }

  /* Siguiente Guardián en orden tras (worldIndex, bossIndex): el siguiente
     del mundo o el primero del mundo siguiente. Null si era el último de
     todos. Es la ruta de la run continua: seguir sin pasar por selección. */
  function nextBossAfter(worldIndex, bossIndex) {
    var world = AV.WORLDS[worldIndex];
    if (!world) return null;
    if (bossIndex + 1 < world.bosses.length) {
      return { world: world, boss: world.bosses[bossIndex + 1],
        worldIndex: worldIndex, bossIndex: bossIndex + 1 };
    }
    if (worldIndex + 1 < AV.WORLDS.length) {
      var next = AV.WORLDS[worldIndex + 1];
      return { world: next, boss: next.bosses[0],
        worldIndex: worldIndex + 1, bossIndex: 0 };
    }
    return null;
  }

  /* Modo infinito: solo contra Guardianes ya derrotados. */
  function canPlayEndless(save, worldId, bossId) {
    return canPlayBoss(save, worldId, bossId) && isBossDefeated(save, bossId);
  }

  /* ---------- Dificultades de la run completa ----------
     Normal siempre está abierta. Difícil exige haber derrotado a los 20
     Guardianes en una misma run Normal; Pesadilla, lo mismo en Difícil.
     Quien ya lo desbloqueó con 16 (antes de La Forja Muerta) lo conserva:
     runCompletions nunca se revoca al migrar.
     difficultyWins recuerda qué Guardianes ya cayeron en Difícil/
     Pesadilla: su primera victoria ahí paga completo y luego un tercio. */
  function difficultyWins(save, bossId) {
    return (save.difficultyWins && save.difficultyWins[bossId]) || {};
  }

  function runCompletions(save) {
    var raw = save.runCompletions || {};
    return { normal: !!raw.normal, hard: !!raw.hard, nightmare: !!raw.nightmare };
  }

  function hasCompletedRun(save, difficultyId) {
    return !!runCompletions(save)[difficultyId];
  }

  /* Estado de las 3 opciones del selector de Descender. */
  function runDifficultyStates(save) {
    var done = runCompletions(save);
    return [
      { id: 'normal', unlocked: true, cleared: done.normal, lockReason: null },
      { id: 'hard', unlocked: done.normal, cleared: done.hard,
        lockReason: done.normal ? null
          : 'Completa Normal (20/20)' },
      { id: 'nightmare', unlocked: done.hard, cleared: done.nightmare,
        lockReason: done.hard ? null
          : 'Completa Difícil (20/20)' }
    ];
  }

  function canPlayRunDifficulty(save, difficultyId) {
    var states = runDifficultyStates(save);
    for (var i = 0; i < states.length; i++) {
      if (states[i].id === difficultyId) return states[i].unlocked;
    }
    return false;
  }

  /* ¿Este Guardián ya cayó en esta dificultad? Si sí, la siguiente
     victoria ahí paga un tercio de Fragmentos. */
  function difficultyBonusClaimed(save, bossId, difficultyId) {
    if (difficultyId !== 'hard' && difficultyId !== 'nightmare') return false;
    return !!difficultyWins(save, bossId)[difficultyId];
  }

  /* ◆ de un Guardián en Difícil/Pesadilla: completo la primera vez
     en esa dificultad y un tercio al repetir. */
  function difficultyVoidBonus(bossDef, difficultyId, firstTime) {
    return bossVoidReward(bossDef, difficultyId, firstTime);
  }

  /* Siguiente dificultad que se abre al completar esta run (o null). */
  function nextDifficultyAfter(difficultyId) {
    if (difficultyId === 'normal') return 'hard';
    if (difficultyId === 'hard') return 'nightmare';
    return null;
  }

  /* Marca una dificultad como completada en run entera. Devuelve si es
     la primera vez y qué dificultad se abre con ello. */
  function completeRunDifficulty(save, difficultyId) {
    if (difficultyId !== 'normal' && difficultyId !== 'hard' &&
        difficultyId !== 'nightmare') return null;
    if (!save.runCompletions) save.runCompletions = {};
    var firstTime = !save.runCompletions[difficultyId];
    save.runCompletions[difficultyId] = true;
    if (difficultyId === 'hard') save.runCompletions.normal = true;
    if (difficultyId === 'nightmare') {
      save.runCompletions.hard = true;
      save.runCompletions.normal = true;
    }
    return { difficulty: difficultyId, firstTime: firstTime,
      unlockedDifficulty: firstTime ? nextDifficultyAfter(difficultyId) : null };
  }

  /* Victoria sobre un Guardián dentro de una run (cualquier dificultad):
     ◆ siempre; primera victoria en esa dificultad completa y repetidas
     a un tercio. Normal da reliquia y mundo siguiente la primera vez.
     Difícil/Pesadilla escalan ◆ (+75% / +125%) y esquirlas. */
  function applyRunBossVictory(save, worldId, bossId, difficultyId) {
    if (difficultyId === 'normal' || !difficultyId) {
      var normal = applyBossVictory(save, worldId, bossId);
      if (normal) {
        normal.difficulty = 'normal';
        normal.bonusVoid = 0;
      }
      return normal;
    }
    var boss = AV.data.bossById(worldId, bossId);
    if (!boss || (difficultyId !== 'hard' && difficultyId !== 'nightmare')) return null;
    if (!save.difficultyWins) save.difficultyWins = {};
    var firstTime = !difficultyBonusClaimed(save, bossId, difficultyId);
    var bonus = bossVoidReward(boss, difficultyId, firstTime);
    if (!save.difficultyWins[bossId]) save.difficultyWins[bossId] = {};
    save.difficultyWins[bossId][difficultyId] = true;
    if (difficultyId === 'nightmare') save.difficultyWins[bossId].hard = true;
    save.defeatedBosses[bossId] = true;
    save.lore[bossId] = true;
    save.voidFragments += bonus;
    save.stats.totalVoid = (save.stats.totalVoid || 0) + bonus;
    var bestiaryNew = unlockBestiary(save, bossId);
    return {
      worldId: worldId, bossId: bossId, bossName: boss.name, bossTitle: boss.title,
      difficulty: difficultyId, firstTime: firstTime, repeat: !firstTime,
      voidFragments: bonus,
      bonusVoid: bonus,
      final: !!boss.final, bestiaryNew: bestiaryNew,
      relic: null, unlockedWorld: null, completedAll: false,
      unlockedDifficulty: null
    };
  }

  /* Todos los Guardianes en orden de run (para contar la run completa). */
  function allBossIds() {
    var ids = [];
    AV.WORLDS.forEach(function (w) {
      w.bosses.forEach(function (b) { ids.push(b.id); });
    });
    return ids;
  }

  /* Escalado del Guardián en modo infinito, ciclo a ciclo (solo ahí). */
  function endlessScale(cycle) {
    var c = Math.max(1, cycle) - 1;
    return {
      hp: 1 + c * 0.45,
      damage: 1 + c * 0.18,
      speed: Math.min(1.45, 1 + c * 0.06),
      shot: 1 + c * 0.15,
      waveHp: 1 + c * 0.25,
      waveDamage: 1 + c * 0.12
    };
  }

  /* Esquirlas extra por completar un ciclo infinito (crece con el
     ciclo), además de las del tramo. Sin ◆: no es granja de Errantes
     ni de auras, y el ciclo 1 no supera a una run normal. */
  function endlessReward(worldIndex, bossDef, cycle) {
    var base = 18 + worldIndex * 8 + (bossDef && bossDef.final ? 12 : 0);
    return Math.round(base * (1 + (Math.max(1, cycle) - 1) * 0.35));
  }

  /* ---------- Bestiario sin spoilers ----------
     Criaturas: cada variante (tipo × mundo) se desbloquea al derrotar a
     ese tipo en ese mundo. Guardianes: su verdadera forma solo se revela
     al derrotarlos. El contador cuenta lo realmente desbloqueado:
     variantes de las 4 criaturas (4×5) + Élite + 20 Ecos Hundidos +
     8 Ecos del Vacío + 20 Guardianes = 69. */
  function unlockBestiary(save, id) {
    if (!save.bestiary) save.bestiary = {};
    if (save.bestiary[id]) return false;
    save.bestiary[id] = true;
    return true;
  }

  function isVariantUnlocked(save, typeId, worldId) {
    return !!(save.bestiaryVariants && save.bestiaryVariants[typeId] &&
      save.bestiaryVariants[typeId][worldId]);
  }

  /* ¿Se conoce ya esta criatura (alguna variante vista, o la Élite)? */
  function isCreatureUnlocked(save, typeId) {
    if (save.bestiary && save.bestiary[typeId]) return true;
    var variants = save.bestiaryVariants && save.bestiaryVariants[typeId];
    return !!(variants && Object.keys(variants).length);
  }

  /* Registra la derrota de una criatura en un mundo. Devuelve
     { newEntry, newVariant }: newEntry = primera vez que se conoce el
     tipo; newVariant = variante de ese mundo recién descubierta. */
  function unlockCreature(save, typeId, worldId) {
    var known = isCreatureUnlocked(save, typeId);
    var newVariant = false;
    if (worldId && AV.data.worldById(worldId)) {
      if (!save.bestiaryVariants) save.bestiaryVariants = {};
      if (!save.bestiaryVariants[typeId]) save.bestiaryVariants[typeId] = {};
      if (!save.bestiaryVariants[typeId][worldId]) {
        save.bestiaryVariants[typeId][worldId] = true;
        newVariant = true;
      }
    }
    unlockBestiary(save, typeId);
    return { newEntry: !known, newVariant: newVariant };
  }

  /* Un Guardián solo muestra su verdadera forma si ya cayó. */
  function isBossRevealed(save, bossId) {
    return isBossDefeated(save, bossId);
  }

  /* Un Eco del Vacío solo se revela al derrotarlo en el Desafío
     semanal; su ficha vive en save.bestiary como las demás. */
  function isEcoRevealed(save, ecoId) {
    return !!(save.bestiary && save.bestiary[ecoId]);
  }

  /* Ecos Hundidos: uno distinto por Guardián (20, 4 por mundo), a
     mitad de su descenso en run normal. Solo se revela al derrotarlo
     allí; su nombre/silueta no revelan al Guardián. */
  function sunkEcosForWorld(worldId) {
    return AV.data.sunkEcosForWorld(worldId);
  }
  function sunkEcoForBoss(worldId, bossId) {
    return AV.data.sunkEcoForBoss(worldId, bossId);
  }
  function sunkEcoById(id) { return AV.data.sunkEcoById(id); }
  /* Compatibilidad: primer Eco Hundido del mundo. */
  function sunkEcoForWorld(worldId) {
    var list = sunkEcosForWorld(worldId);
    return list.length ? list[0] : null;
  }
  function isSunkEcoRevealed(save, ecoId) {
    return !!(save.bestiary && save.bestiary[ecoId]);
  }
  function unlockSunkEco(save, ecoId) {
    return sunkEcoById(ecoId) ? unlockBestiary(save, ecoId) : false;
  }

  function bestiaryTotal() {
    var bosses = 0;
    AV.WORLDS.forEach(function (w) { bosses += w.bosses.length; });
    var species = AV.BESTIARY_COMMON.filter(function (e) { return e.kind !== 'elite'; }).length;
    return species * AV.WORLDS.length + 1 /* Élite */ + bosses +
      (AV.SUNK_ECOS || []).length /* Ecos Hundidos, uno por Guardián */ +
      (AV.WEEKLY_ECOS || []).length /* Ecos del Vacío */;
  }

  function bestiaryCount(save) {
    var n = 0;
    AV.BESTIARY_COMMON.forEach(function (e) {
      if (e.kind === 'elite') {
        if (isCreatureUnlocked(save, e.id)) n += 1;
      } else {
        AV.WORLDS.forEach(function (w) {
          if (isVariantUnlocked(save, e.id, w.id)) n += 1;
        });
      }
    });
    AV.WORLDS.forEach(function (w) {
      w.bosses.forEach(function (b) { if (isBossRevealed(save, b.id)) n += 1; });
    });
    (AV.SUNK_ECOS || []).forEach(function (eco) {
      if (isSunkEcoRevealed(save, eco.id)) n += 1;
    });
    (AV.WEEKLY_ECOS || []).forEach(function (eco) {
      if (isEcoRevealed(save, eco.id)) n += 1;
    });
    return n;
  }

  /* Récord de modo infinito por Guardián: mejor ciclo completado y
     descenso infinito más largo contra él. */
  function recordEndless(save, bossId, cycleCleared, time) {
    if (!save.endlessRecords) save.endlessRecords = {};
    var rec = save.endlessRecords[bossId] || { bestCycle: 0, bestTime: 0 };
    if (cycleCleared > rec.bestCycle) rec.bestCycle = cycleCleared;
    if (time > rec.bestTime) rec.bestTime = time;
    save.endlessRecords[bossId] = rec;
    return rec;
  }

  /* ---------- Árbol de Mejoras por Errante (v0.8.0) ----------
     Tronco común encadenado + dos ramas excluyentes de 4 nodos por
     Errante. Comprar el primer nodo de una rama bloquea la otra hasta
     reiniciar el árbol. Nivel del Errante = 1 + nodos comprados. */
  function treeBranches(characterId) {
    return (AV.UPGRADE_TREE.branches[characterId] ||
      AV.UPGRADE_TREE.branches.kael);
  }

  function treeNodeById(characterId, nodeId) {
    var found = null;
    AV.UPGRADE_TREE.trunk.forEach(function (n) {
      if (n.id === nodeId) found = { node: n, kind: 'trunk', branch: null };
    });
    treeBranches(characterId).forEach(function (branch) {
      branch.nodes.forEach(function (n) {
        if (n.id === nodeId) found = { node: n, kind: 'branch', branch: branch };
      });
    });
    return found;
  }

  function emptyTreeState() { return { nodes: {}, spent: 0, branch: null, paid: {} }; }

  function treeState(save, characterId) {
    characterId = characterId || save.selectedCharacter || 'kael';
    var raw = save.tree && save.tree[characterId];
    if (!raw || typeof raw !== 'object') return emptyTreeState();
    return {
      nodes: raw.nodes && typeof raw.nodes === 'object' ? raw.nodes : {},
      spent: Math.max(0, Math.floor(raw.spent || 0)),
      branch: raw.branch || null,
      paid: raw.paid && typeof raw.paid === 'object' ? raw.paid : {}
    };
  }

  function hasTreeNode(save, characterId, nodeId) {
    return !!treeState(save, characterId).nodes[nodeId];
  }

  function trunkComplete(save, characterId) {
    return AV.UPGRADE_TREE.trunk.every(function (n) {
      return hasTreeNode(save, characterId, n.id);
    });
  }

  /* Rama elegida (id) o null: se deriva de los nodos comprados. */
  function chosenBranch(save, characterId) {
    var state = treeState(save, characterId);
    var chosen = null;
    treeBranches(characterId).forEach(function (branch) {
      branch.nodes.forEach(function (n) {
        if (state.nodes[n.id]) chosen = branch.id;
      });
    });
    return chosen || state.branch || null;
  }

  function treeNodeCount(save, characterId) {
    var state = treeState(save, characterId);
    var n = 0;
    AV.UPGRADE_TREE.trunk.forEach(function (node) {
      if (state.nodes[node.id]) n += 1;
    });
    treeBranches(characterId).forEach(function (branch) {
      branch.nodes.forEach(function (node) {
        if (state.nodes[node.id]) n += 1;
      });
    });
    return n;
  }

  function treeSpent(save, characterId) {
    return treeState(save, characterId).spent;
  }

  /* Costes totales: tronco, cada rama y camino completo (tronco+rama). */
  function treeCosts(characterId) {
    var trunk = AV.UPGRADE_TREE.trunk.reduce(function (a, n) {
      return a + n.cost;
    }, 0);
    var branches = treeBranches(characterId).map(function (branch) {
      return {
        id: branch.id, name: branch.name,
        cost: branch.nodes.reduce(function (a, n) { return a + n.cost; }, 0)
      };
    });
    return { trunk: trunk, branches: branches,
      fullPath: trunk + (branches[0] ? branches[0].cost : 0) };
  }

  /* Estado de un nodo: 'owned' | 'available' | 'locked' con motivo.
     Disponible = siguiente en su cadena (y rama no bloqueada). */
  function treeNodeState(save, characterId, nodeId) {
    var found = treeNodeById(characterId, nodeId);
    if (!found) return { state: 'locked', reason: 'Nodo desconocido' };
    if (hasTreeNode(save, characterId, nodeId)) {
      return { state: 'owned', reason: null, node: found.node };
    }
    if (found.kind === 'trunk') {
      var idx = AV.UPGRADE_TREE.trunk.indexOf(found.node);
      if (idx > 0 && !hasTreeNode(save, characterId,
          AV.UPGRADE_TREE.trunk[idx - 1].id)) {
        return { state: 'locked', node: found.node,
          reason: 'Primero compra «' + AV.UPGRADE_TREE.trunk[idx - 1].name + '»' };
      }
      return { state: 'available', reason: null, node: found.node };
    }
    var chosen = chosenBranch(save, characterId);
    if (chosen && chosen !== found.branch.id) {
      return { state: 'locked', node: found.node,
        reason: 'Otra rama elegida. Reinicia para cambiar.' };
    }
    if (!trunkComplete(save, characterId)) {
      return { state: 'locked', node: found.node,
        reason: 'Completa antes el tronco.' };
    }
    var bIdx = found.branch.nodes.indexOf(found.node);
    if (bIdx > 0 && !hasTreeNode(save, characterId,
        found.branch.nodes[bIdx - 1].id)) {
      return { state: 'locked', node: found.node,
        reason: 'Primero compra «' + found.branch.nodes[bIdx - 1].name + '»' };
    }
    return { state: 'available', reason: null, node: found.node };
  }

  function totalUpgradeLevels(save, characterId) {
    return treeNodeCount(save, characterId);
  }

  /* Nivel del Errante de UN personaje: 1 de base + nodos de su árbol.
     Solo sube con Mejoras: derrotar Guardianes y obtener reliquias no
     da niveles. Al reiniciar el árbol baja a 1 hasta volver a gastar. */
  function wandererLevelBreakdown(save, characterId) {
    characterId = characterId || save.selectedCharacter || 'kael';
    var upgrades = treeNodeCount(save, characterId);
    return { base: 1, upgrades: upgrades, characterId: characterId,
      total: 1 + upgrades };
  }

  function wandererLevel(save, characterId) {
    return wandererLevelBreakdown(save, characterId).total;
  }

  function guardianScale(worldIndex, bossIndex) {
    var idx = Math.max(0, Math.min(AV.GUARDIAN_SCALE.length - 1, worldIndex * 4 + bossIndex));
    return AV.GUARDIAN_SCALE[idx];
  }

  function ownsCharacter(save, id) { return !!(save.characters && save.characters[id]); }

  /* Comprar un Errante con Fragmentos del Vacío; al comprarlo queda seleccionado. */
  function buyCharacter(save, id) {
    var def = AV.data.characterById(id);
    if (!def || ownsCharacter(save, id)) return false;
    if (save.voidFragments < def.price) return false;
    save.voidFragments -= def.price;
    save.characters[id] = true;
    save.selectedCharacter = id;
    save.lore['char-' + id] = true;
    return true;
  }

  function selectCharacter(save, id) {
    if (!ownsCharacter(save, id)) return false;
    save.selectedCharacter = id;
    return true;
  }

  /* ---------- Sumideros v0.11.0 ----------
     Aura cosmética por Errante con ◆ (sin poder) y Segunda Luz con ✧
     (consumible, máximo 1 guardada). */
  function ownsAura(save, characterId) {
    return !!(save.auras && save.auras[characterId]);
  }
  function auraEquipped(save, characterId) {
    return ownsAura(save, characterId) &&
      !!(save.equippedAuras && save.equippedAuras[characterId]);
  }
  function buyAura(save, characterId) {
    var aura = AV.meta && AV.meta.auraDef(characterId);
    if (!aura || ownsAura(save, characterId)) return false;
    if (save.voidFragments < aura.price) return false;
    save.voidFragments -= aura.price;
    if (!save.auras) save.auras = {};
    if (!save.equippedAuras) save.equippedAuras = {};
    save.auras[characterId] = true;
    save.equippedAuras[characterId] = true;
    return true;
  }
  function toggleAura(save, characterId) {
    if (!ownsAura(save, characterId)) return false;
    if (!save.equippedAuras) save.equippedAuras = {};
    save.equippedAuras[characterId] = !save.equippedAuras[characterId];
    return true;
  }
  function secondLightPrice() {
    return AV.ECONOMY ? AV.ECONOMY.secondLightPrice : 450;
  }
  function buySecondLight(save) {
    if ((save.secondLight || 0) >= 1) return false;
    if (save.shards < secondLightPrice()) return false;
    save.shards -= secondLightPrice();
    save.secondLight = 1;
    return true;
  }

  AV.progress = {
    isBossDefeated: isBossDefeated, isWorldUnlocked: isWorldUnlocked,
    bossState: bossState, canPlayBoss: canPlayBoss, bossReward: bossReward,
    bossVoidReward: bossVoidReward, runVoidTotal: runVoidTotal,
    applyBossVictory: applyBossVictory, worldProgress: worldProgress,
    nextObjective: nextObjective, nextBossAfter: nextBossAfter,
    canPlayEndless: canPlayEndless, endlessScale: endlessScale,
    difficultyWins: difficultyWins, runCompletions: runCompletions,
    hasCompletedRun: hasCompletedRun,
    runDifficultyStates: runDifficultyStates,
    canPlayRunDifficulty: canPlayRunDifficulty,
    difficultyBonusClaimed: difficultyBonusClaimed,
    difficultyVoidBonus: difficultyVoidBonus,
    nextDifficultyAfter: nextDifficultyAfter,
    completeRunDifficulty: completeRunDifficulty,
    applyRunBossVictory: applyRunBossVictory, allBossIds: allBossIds,
    endlessReward: endlessReward, unlockBestiary: unlockBestiary,
    unlockCreature: unlockCreature, isVariantUnlocked: isVariantUnlocked,
    isCreatureUnlocked: isCreatureUnlocked, isBossRevealed: isBossRevealed,
    isEcoRevealed: isEcoRevealed, sunkEcoForWorld: sunkEcoForWorld,
    sunkEcosForWorld: sunkEcosForWorld, sunkEcoForBoss: sunkEcoForBoss,
    sunkEcoById: sunkEcoById,
    isSunkEcoRevealed: isSunkEcoRevealed, unlockSunkEco: unlockSunkEco,
    bestiaryTotal: bestiaryTotal, bestiaryCount: bestiaryCount,
    recordEndless: recordEndless, ownsCharacter: ownsCharacter,
    treeBranches: treeBranches, treeNodeById: treeNodeById,
    treeState: treeState, hasTreeNode: hasTreeNode,
    trunkComplete: trunkComplete, chosenBranch: chosenBranch,
    treeNodeCount: treeNodeCount, treeSpent: treeSpent,
    treeCosts: treeCosts, treeNodeState: treeNodeState,
    totalUpgradeLevels: totalUpgradeLevels, guardianScale: guardianScale,
    wandererLevel: wandererLevel, wandererLevelBreakdown: wandererLevelBreakdown,
    buyCharacter: buyCharacter, selectCharacter: selectCharacter,
    ownsAura: ownsAura, auraEquipped: auraEquipped, buyAura: buyAura,
    toggleAura: toggleAura, secondLightPrice: secondLightPrice,
    buySecondLight: buySecondLight
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AV;
})(typeof window !== 'undefined' ? window : globalThis);

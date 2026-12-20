/* Guardado permanente en el dispositivo (localStorage) + migración.
   v1 → v2: los antiguos «fragmentos» pasan a ser Esquirlas (Mejoras) sin
   perder nada; los Fragmentos del Vacío ◆ empiezan a 0 (solo de jefes).
   v2 → v3: Bestiario y récords de modo infinito por Guardián.
   v3 → v4: dificultades vencidas por Guardián (Difícil/Pesadilla).
   v4 → v5: Bestiario sin spoilers (variantes por tipo y mundo).
   v5 → v6: Mejoras separadas por Errante (base + 2 propias) y punto de
   continuación de run tras derrotar un Guardián.
   v6 → v7 (v0.8.0): árbol de Mejoras por Errante. Lo gastado en las
   Mejoras antiguas (base y propias) se devuelve en esquirlas para
   gastarlo en el árbol; el solape Kael/elegido de la migración v6 se
   devuelve una sola vez, sin duplicar moneda.
   v7 → v8 (v0.9.0): dificultades de run completa. Se conservan monedas,
   Errantes, árbol, reliquias, Bestiario/Diario, Guardianes derrotados,
   Infinito y el checkpoint; los antiguos desbloqueos por Guardián ya
   no abren Difícil/Pesadilla (recuerdan primeras victorias ◆ ahí).
   v8 → v9 (v0.10.0): récords locales de run, estado del Desafío
   semanal y checkpoint semanal; todo lo anterior se conserva.
   v9 → v10 (v0.11.0): precios nuevos de Errantes/árbol sin cobrar
   diferencias a quien ya los tenía; el árbol recuerda lo pagado por
   nodo para que reiniciar devuelva eso, no el precio nuevo. Auras
   cosméticas y Segunda Luz empiezan vacías.
   v10 → v11 (v0.12.0): maestría por Errante. Se siembra solo con
   marcas conocidas (récord por Errante y dificultades completadas);
   las recompensas se cobran una vez al abrir Mejoras o al jugar.
   El checkpoint guarda grados de carta en el historial (id@grado).
   v11 → v12 (v0.15.0): La Forja Muerta entra antes del Corazón del
   Vacío (20 Guardianes) y llega la sección Logros. Quien ya tenía el
   Corazón abierto lo conserva (unlockedWorlds) y Difícil/Pesadilla ya
   desbloqueados no se pierden; un checkpoint que apuntaba al primer
   Guardián del Corazón tras la Ciudad de Cristal pasa a apuntar a La
   Forja Muerta, que es el siguiente mundo en el nuevo orden. */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};
  var utils = AV.utils;

  function emptyTree() {
    var out = {};
    AV.CHARACTERS.forEach(function (c) {
      out[c.id] = { nodes: {}, spent: 0, branch: null, paid: {} };
    });
    return out;
  }

  function emptyMastery() {
    var out = {};
    AV.CHARACTERS.forEach(function (c) {
      out[c.id] = { guardians: 0, miniBosses: 0, fusions: 0,
        runsCompleted: 0, difficulties: {}, claimed: {} };
    });
    return out;
  }

  function defaultSave() {
    return {
      version: 12,
      shards: 0,            /* Esquirlas ✧ — Mejoras y Segunda Luz */
      voidFragments: 0,     /* Fragmentos ◆ — Errantes y auras */
      auras: {},            /* aura cosmética por Errante */
      equippedAuras: {},    /* aura equipada por Errante */
      secondLight: 0,       /* Segunda Luz guardada (0 o 1) */
      tree: emptyTree(),    /* árbol por Errante: nodos, gastado y rama */
      continueRun: null,    /* punto de continuación tras un Guardián */
      defeatedBosses: {},   /* bossId -> true */
      relics: {},           /* relicId -> true */
      characters: { kael: true },
      selectedCharacter: 'kael',
      lore: { intro: true },
      bestiary: {},         /* id de criatura/Guardián -> true (descubierto) */
      bestiaryVariants: {}, /* id de criatura -> { worldId: true } (variante vista) */
      endlessRecords: {},   /* bossId -> { bestCycle, bestTime } */
      difficultyWins: {},   /* primera victoria ◆ por dificultad: bossId -> { hard, nightmare } */
      runCompletions: { normal: false, hard: false, nightmare: false }, /* run entera */
      runRecords: { byDifficulty: {}, byCharacter: {} }, /* récord local x/20 */
      achievements: {},     /* Logros cobrados: id -> true (v0.15.0) */
      unlockedWorlds: {},   /* mundos conservados al migrar (Corazón) */
      weekly: null,         /* Desafío semanal: semana, récord e hitos */
      mastery: emptyMastery(), /* maestría por Errante (v0.12.0) */
      stats: { runs: 0, bestTime: 0, bestLevel: 0, totalKills: 0, bosses: 0, totalVoid: 0 }
    };
  }

  function num(v, fallback) {
    var n = Number(v);
    return isFinite(n) && n >= 0 ? n : fallback;
  }

  /* Copia solo claves conocidas de un mapa booleano del guardado. */
  function boolMap(raw, validIds) {
    var out = {};
    if (raw && typeof raw === 'object') {
      validIds.forEach(function (id) { if (raw[id]) out[id] = true; });
    }
    return out;
  }

  /* Precio que costaba cada nodo antes de v0.11.0, para migrar el
     reembolso de árboles antiguos sin inventar esquirlas. */
  function legacyNodeCost(node) {
    var trunk = { 'tronco-vida': 25, 'tronco-dano': 30, 'tronco-paso': 30,
      'tronco-alma': 40, 'tronco-despertar': 90, 'tronco-destino': 70 };
    if (trunk[node.id] != null) return trunk[node.id];
    var branch = { '1': 60, '2': 90, '3': 140, '4': 220 };
    return branch[node.id.slice(-1)] || node.cost;
  }

  /* Valida el árbol guardado: solo nodos conocidos, tronco en orden,
     una sola rama en orden y solo con el tronco completo. `spent`
     conserva lo realmente pagado (precios antiguos incluidos) para
     que reiniciar devuelva eso y no el precio actual. */
  function normalizeTree(rawTree, rawVersion) {
    var tree = emptyTree();
    if (!rawTree || typeof rawTree !== 'object') return tree;
    AV.CHARACTERS.forEach(function (c) {
      var raw = rawTree[c.id];
      if (!raw || typeof raw !== 'object' ||
          !raw.nodes || typeof raw.nodes !== 'object') return;
      var state = tree[c.id];
      var kept = [];
      var trunkDone = true;
      AV.UPGRADE_TREE.trunk.forEach(function (n) {
        if (trunkDone && raw.nodes[n.id]) {
          state.nodes[n.id] = true;
          kept.push(n);
        } else {
          trunkDone = false;
        }
      });
      function finishSpent() {
        var paidSum = 0;
        kept.forEach(function (n) {
          var rawPaid = raw.paid && typeof raw.paid === 'object'
            ? Number(raw.paid[n.id]) : NaN;
          var paid = isFinite(rawPaid) && rawPaid >= 0
            ? Math.min(100000, Math.floor(rawPaid))
            : (rawVersion >= 10 ? n.cost : legacyNodeCost(n));
          state.paid[n.id] = paid;
          paidSum += paid;
        });
        var rawSpent = Math.floor(num(raw.spent, 0));
        state.spent = rawSpent > 0 ? Math.min(rawSpent, paidSum) : paidSum;
      }
      if (!trunkDone) { finishSpent(); return; }
      var branches = AV.progress.treeBranches(c.id);
      /* Si hubiera nodos de las dos ramas (guardado corrupto), manda la
         rama declarada o la primera con nodos; la otra se descarta. */
      var chosen = null;
      branches.forEach(function (branch) {
        if (raw.branch === branch.id) chosen = branch;
      });
      if (!chosen) {
        branches.forEach(function (branch) {
          if (!chosen && branch.nodes.some(function (n) {
            return raw.nodes[n.id];
          })) chosen = branch;
        });
      }
      if (!chosen) { finishSpent(); return; }
      var chainDone = true;
      chosen.nodes.forEach(function (n) {
        if (chainDone && raw.nodes[n.id]) {
          state.nodes[n.id] = true;
          kept.push(n);
          state.branch = chosen.id;
        } else {
          chainDone = false;
        }
      });
      finishSpent();
    });
    return tree;
  }

  /* Coste total pagado por `level` niveles de una Mejora antigua. */
  function legacySpent(def, level) {
    var total = 0;
    var lvl = Math.min(def.max, Math.max(0, Math.floor(level || 0)));
    for (var i = 0; i < lvl; i++) {
      total += Math.round(def.baseCost * Math.pow(def.growth, i));
    }
    return total;
  }

  /* Devolución al migrar de las Mejoras antiguas al árbol: todo lo
     gastado en base y propias vuelve en esquirlas. La migración v6
     copió las genéricas a Kael y al Errante elegido: ese solape se
     devuelve una sola vez (el mayor de los dos por Mejora), nunca dos.
     Sin characterUpgrades (guardado v5 o anterior), las genéricas de
     `perm` eran un único fondo y se devuelven una vez. */
  function legacyRefund(raw, selectedCharacter) {
    var refund = 0;
    var hasByChar = !!(raw.characterUpgrades &&
      typeof raw.characterUpgrades === 'object' &&
      AV.CHARACTERS.some(function (c) {
        return raw.characterUpgrades[c.id] &&
          typeof raw.characterUpgrades[c.id] === 'object';
      }));
    if (!hasByChar) {
      if (raw.perm && typeof raw.perm === 'object') {
        AV.LEGACY_UPGRADES.base.forEach(function (def) {
          refund += legacySpent(def, num(raw.perm[def.id], 0));
        });
      }
      return refund;
    }
    function levelOf(characterId, upgradeId) {
      var byChar = raw.characterUpgrades[characterId];
      return byChar && typeof byChar === 'object'
        ? num(byChar[upgradeId], 0) : 0;
    }
    AV.CHARACTERS.forEach(function (c) {
      (AV.LEGACY_UPGRADES.byCharacter[c.id] || []).forEach(function (def) {
        refund += legacySpent(def, levelOf(c.id, def.id));
      });
    });
    AV.LEGACY_UPGRADES.base.forEach(function (def) {
      AV.CHARACTERS.forEach(function (c) {
        if (selectedCharacter !== 'kael' &&
            (c.id === 'kael' || c.id === selectedCharacter)) return;
        refund += legacySpent(def, levelOf(c.id, def.id));
      });
      if (selectedCharacter !== 'kael') {
        refund += legacySpent(def, Math.max(
          levelOf('kael', def.id), levelOf(selectedCharacter, def.id)));
      }
    });
    return refund;
  }

  /* Punto de continuación: solo datos conocidos y coherentes. Si algo no
     encaja (Errante sin despertar, Guardián sellado, vida imposible),
     se descarta entero en vez de reanudar una run corrupta. */
  function normalizeContinueRun(raw, save) {
    if (!raw || typeof raw !== 'object') return null;
    var characterId = raw.characterId;
    if (!AV.data.characterById(characterId) || !save.characters[characterId]) return null;
    var world = AV.data.worldById(raw.worldId);
    var boss = world && AV.data.bossById(raw.worldId, raw.bossId);
    if (!world || !boss) return null;
    /* Checkpoint semanal de versiones anteriores (desde v0.12.7 el
       desafío no se guarda y es independiente del Continuar Run):
       recorría los 16 aunque el mundo siguiera sellado en la
       progresión normal, así que no exige desbloqueo. Se reanuda una
       sola vez y se consume al entrar (ver main.js). */
    /* Checkpoint anterior a La Forja Muerta (v0.15.0) que apuntaba al
       primer Guardián del Corazón justo tras la Ciudad de Cristal:
       pasa a apuntar al primer Guardián de La Forja Muerta, el
       siguiente mundo en el nuevo orden, sin perder vida ni build.
       Si la Forja ya cayó en otra run, el checkpoint se queda. */
    if (raw.worldId === 'corazon' && raw.bossId === 'heraldo-hueco' &&
        !save.defeatedBosses['primer-herrero']) {
      raw = Object.assign({}, raw, { worldId: 'forja', bossId: 'capataz-brasas' });
      world = AV.data.worldById(raw.worldId);
      boss = world && AV.data.bossById(raw.worldId, raw.bossId);
      if (!world || !boss) return null;
    }
    var weekly = raw.weekly === true;
    var weekKey = weekly && typeof raw.weekKey === 'string' &&
      /^\d{4}-W\d{2}$/.test(raw.weekKey) ? raw.weekKey : null;
    if (weekly && !weekKey) return null;
    if (!weekly && !AV.progress.canPlayBoss(save, raw.worldId, raw.bossId)) return null;
    var hp = Number(raw.hp);
    if (!isFinite(hp) || hp <= 0) return null;

    var skillMax = {}, fusionIds = {};
    (AV.RUN_UPGRADES || []).forEach(function (u) { skillMax[u.id] = u.max || 3; });
    (AV.FUSIONS || []).forEach(function (f) { fusionIds[f.id] = true; });
    var build = {};
    if (raw.build && typeof raw.build === 'object') {
      Object.keys(raw.build).forEach(function (id) {
        var lvl = Math.floor(num(raw.build[id], 0));
        /* Checkpoint antiguo: se ajusta al máximo propio actual. El
           historial conserva las cartas, pero upgrades.apply no reaplica
           niveles que ya superan ese máximo. */
        if (skillMax[id]) build[id] = Math.min(skillMax[id], lvl);
        else if (fusionIds[id]) build[id] = Math.min(1, lvl);
        else if (id === 'botin') build[id] = Math.min(99, lvl);
        if (!build[id]) delete build[id];
      });
    }
    var history = [];
    if (Array.isArray(raw.buildHistory)) {
      raw.buildHistory.slice(0, 220).forEach(function (entry) {
        if (typeof entry !== 'string') return;
        var parts = entry.split('@');
        var id = parts[0];
        var grade = ['rare', 'epic', 'golden'].indexOf(parts[1]) >= 0
          ? parts[1] : null;
        if (skillMax[id] || fusionIds[id] || id === 'botin') {
          history.push(grade ? id + '@' + grade : id);
        }
      });
    }
    var buildGrades = {};
    if (raw.buildGrades && typeof raw.buildGrades === 'object') {
      Object.keys(raw.buildGrades).forEach(function (id) {
        var g = raw.buildGrades[id];
        if (!build[id] || !g || typeof g !== 'object') return;
        if (['rare', 'epic', 'golden'].indexOf(g.grade) < 0) return;
        var def = AV.upgrades ? AV.upgrades.gradeById(g.grade) : null;
        if (!def) return;
        buildGrades[id] = { grade: def.id, name: def.name, icon: def.icon,
          mult: def.mult, count: Math.min(99, Math.floor(num(g.count, 1))) };
      });
    }
    if (!history.length) {
      Object.keys(build).forEach(function (id) {
        for (var i = 0; i < build[id]; i++) history.push(id);
      });
    }
    var level = Math.min(99, Math.max(1, Math.floor(num(raw.level, 1))));
    var difficulty = raw.difficulty === 'hard' || raw.difficulty === 'nightmare'
      ? raw.difficulty : 'normal';
    /* Guardianes derrotados en ESTA run, en orden y sin repetir. */
    var allIds = AV.progress.allBossIds();
    var defeatedInRun = [];
    if (Array.isArray(raw.defeatedBossIdsInRun)) {
      raw.defeatedBossIdsInRun.forEach(function (id) {
        if (allIds.indexOf(id) >= 0 && defeatedInRun.indexOf(id) < 0) {
          defeatedInRun.push(id);
        }
      });
    }
    var bossesInRun = Math.min(20, Math.floor(num(raw.bossesDefeatedInRun, defeatedInRun.length)));
    if (!defeatedInRun.length && bossesInRun > 0) {
      /* Checkpoint antiguo sin lista: solo se reconstruye si el número
         encaja con haber empezado en el primer Guardián (ver abajo). */
      var nextIndex0 = allIds.indexOf(raw.bossId);
      if (bossesInRun === nextIndex0) defeatedInRun = allIds.slice(0, bossesInRun);
    }
    /* Elegible para desbloquear la siguiente dificultad solo si la run
       empezó en el primer Guardián: o lo declara el checkpoint nuevo, o
       el antiguo lo demuestra (tantos Guardianes derrotados en la run
       como posición del siguiente, en orden desde el primero). */
    var nextIndex = allIds.indexOf(raw.bossId);
    var provesFullRun = bossesInRun === nextIndex && nextIndex > 0 &&
      defeatedInRun.length === bossesInRun &&
      defeatedInRun.every(function (id, i) { return id === allIds[i]; });
    var fullRunEligible = !weekly &&
      (raw.fullRunEligible === true || provesFullRun);
    if (weekly) difficulty = 'normal';
    if (difficulty !== 'normal' && !fullRunEligible &&
        !AV.progress.canPlayRunDifficulty(save, difficulty)) return null;
    return {
      version: 2,
      weekly: weekly, weekKey: weekKey,
      difficulty: difficulty,
      fullRunEligible: fullRunEligible,
      defeatedBossIdsInRun: defeatedInRun,
      characterId: characterId,
      worldId: raw.worldId, bossId: raw.bossId,
      hp: Math.min(10000, hp),
      shield: Math.min(600, num(raw.shield, 0)),
      level: level,
      xp: Math.min(10000, num(raw.xp, 0)),
      xpNext: Math.max(1, num(raw.xpNext, utils.xpForLevel(level))),
      pendingLevels: Math.min(20, Math.floor(num(raw.pendingLevels, 0))),
      rerolls: Math.min(10, Math.floor(num(raw.rerolls, 0))),
      cardsChosen: Math.min(220, Math.floor(num(raw.cardsChosen, history.length))),
      build: build, buildHistory: history, buildGrades: buildGrades,
      time: Math.min(86400, num(raw.time, 0)),
      kills: Math.min(100000, Math.floor(num(raw.kills, 0))),
      eliteKills: Math.min(10000, Math.floor(num(raw.eliteKills, 0))),
      bossesDefeatedInRun: bossesInRun,
      lootShards: Math.min(100000, Math.floor(num(raw.lootShards, 0))),
      lootVoid: Math.min(10000, Math.floor(num(raw.lootVoid, 0))),
      bonusShards: Math.min(100000, Math.floor(num(raw.bonusShards, 0))),
      damageDealt: Math.min(100000000, Math.floor(num(raw.damageDealt, 0))),
      miniBossKills: Math.min(99, Math.floor(num(raw.miniBossKills, 0))),
      segment: Math.min(99, Math.max(1, Math.floor(num(raw.segment, 1)))),
      secondLightUsed: raw.secondLightUsed === true,
      savedAt: Math.floor(num(raw.savedAt, 0))
    };
  }

  /* Acepta guardados parciales/antiguos y devuelve siempre la forma actual. */
  function normalizeSave(raw) {
    var save = defaultSave();
    if (!raw || typeof raw !== 'object') return save;
    /* Migración v1: fragments -> shards (esquirlas). */
    save.shards = Math.floor(num(raw.shards != null ? raw.shards : raw.fragments, 0));
    save.voidFragments = Math.floor(num(raw.voidFragments, 0));
    var bossIds = [];
    AV.WORLDS.forEach(function (w) { w.bosses.forEach(function (b) { bossIds.push(b.id); }); });
    save.defeatedBosses = boolMap(raw.defeatedBosses, bossIds);
    save.relics = boolMap(raw.relics, AV.RELICS.map(function (r) { return r.id; }));
    save.characters = boolMap(raw.characters, AV.CHARACTERS.map(function (c) { return c.id; }));
    save.characters.kael = true;
    save.selectedCharacter = save.characters[raw.selectedCharacter] ? raw.selectedCharacter : 'kael';
    /* Auras y Segunda Luz (v10). Un Errante ya desbloqueado se queda
       aunque su precio haya subido: nunca se cobra la diferencia. */
    save.auras = {};
    save.equippedAuras = {};
    AV.CHARACTERS.forEach(function (c) {
      if (save.characters[c.id] && raw.auras && raw.auras[c.id]) {
        save.auras[c.id] = true;
        if (raw.equippedAuras && raw.equippedAuras[c.id]) {
          save.equippedAuras[c.id] = true;
        }
      }
    });
    save.secondLight = Math.min(1, Math.floor(num(raw.secondLight, 0)));

    /* Árbol de Mejoras (v7). Sin árbol guardado, lo gastado en las
       Mejoras antiguas se devuelve en esquirlas (una sola vez: al
       guardar de nuevo ya viaja el árbol y no se repite). */
    if (raw.tree && typeof raw.tree === 'object') {
      save.tree = normalizeTree(raw.tree, Math.floor(num(raw.version, 0)));
    } else {
      var refund = legacyRefund(raw, save.selectedCharacter);
      if (refund > 0) {
        save.shards += refund;
        save.migrationRefund = refund;
      }
      save.tree = emptyTree();
    }

    save.lore = boolMap(raw.lore, AV.LORE.map(function (e) { return e.id; }));
    save.lore.intro = true;
    var bestiaryIds = AV.BESTIARY_COMMON.map(function (e) { return e.id; })
      .concat(bossIds)
      .concat((AV.SUNK_ECOS || []).map(function (eco) { return eco.id; }))
      /* Ecos Hundidos: los 4 ids antiguos se conservan en un Eco de
         su mundo, así lo ya revelado no se pierde al migrar. */
      .concat((AV.WEEKLY_ECOS || []).map(function (eco) { return eco.id; }));
    save.bestiary = boolMap(raw.bestiary, bestiaryIds);
    /* Migración: un Guardián ya derrotado ya está descubierto. */
    bossIds.forEach(function (id) { if (save.defeatedBosses[id]) save.bestiary[id] = true; });
    save.bestiaryVariants = {};
    var worldIds = AV.WORLDS.map(function (w) { return w.id; });
    AV.BESTIARY_COMMON.forEach(function (entry) {
      var rawVariants = raw.bestiaryVariants && typeof raw.bestiaryVariants === 'object'
        ? raw.bestiaryVariants[entry.id] : null;
      var variants = boolMap(rawVariants, worldIds);
      if (save.bestiary[entry.id] && !Object.keys(variants).length) {
        variants[worldIds[0]] = true;
      }
      if (Object.keys(variants).length) {
        save.bestiaryVariants[entry.id] = variants;
        save.bestiary[entry.id] = true;
      }
    });
    save.endlessRecords = {};
    if (raw.endlessRecords && typeof raw.endlessRecords === 'object') {
      bossIds.forEach(function (id) {
        var rec = raw.endlessRecords[id];
        if (rec && typeof rec === 'object') {
          var bestCycle = Math.floor(num(rec.bestCycle, 0));
          var bestTime = num(rec.bestTime, 0);
          if (bestCycle > 0 || bestTime > 0) {
            save.endlessRecords[id] = { bestCycle: bestCycle, bestTime: bestTime };
          }
        }
      });
    }
    save.difficultyWins = {};
    if (raw.difficultyWins && typeof raw.difficultyWins === 'object') {
      bossIds.forEach(function (id) {
        if (!save.defeatedBosses[id]) return;
        var wins = raw.difficultyWins[id];
        if (!wins || typeof wins !== 'object') return;
        var clean = {};
        if (wins.hard || wins.nightmare) clean.hard = true;
        if (wins.nightmare) clean.nightmare = true;
        if (clean.hard) save.difficultyWins[id] = clean;
      });
    }
    save.runCompletions = { normal: false, hard: false, nightmare: false };
    if (raw.runCompletions && typeof raw.runCompletions === 'object') {
      if (raw.runCompletions.normal) save.runCompletions.normal = true;
      if (raw.runCompletions.hard) {
        save.runCompletions.hard = true;
        save.runCompletions.normal = true;
      }
      if (raw.runCompletions.nightmare) {
        save.runCompletions.nightmare = true;
        save.runCompletions.hard = true;
        save.runCompletions.normal = true;
      }
    }
    /* Récords locales de run (v9): Guardianes x/20 y tiempo. */
    save.runRecords = { byDifficulty: {}, byCharacter: {} };
    if (raw.runRecords && typeof raw.runRecords === 'object') {
      ['normal', 'hard', 'nightmare'].forEach(function (diff) {
        var rec = raw.runRecords.byDifficulty &&
          raw.runRecords.byDifficulty[diff];
        if (rec && typeof rec === 'object' && num(rec.guardians, 0) > 0) {
          save.runRecords.byDifficulty[diff] = {
            guardians: Math.min(20, Math.floor(num(rec.guardians, 0))),
            time: num(rec.time, 0),
            characterId: save.characters[rec.characterId]
              ? rec.characterId : save.selectedCharacter
          };
        }
      });
      AV.CHARACTERS.forEach(function (c) {
        var rec = raw.runRecords.byCharacter &&
          raw.runRecords.byCharacter[c.id];
        if (rec && typeof rec === 'object' && num(rec.guardians, 0) > 0) {
          save.runRecords.byCharacter[c.id] = {
            guardians: Math.min(20, Math.floor(num(rec.guardians, 0))),
            time: num(rec.time, 0),
            difficulty: ['hard', 'nightmare'].indexOf(rec.difficulty) >= 0
              ? rec.difficulty : 'normal'
          };
        }
      });
    }
    /* Desafío semanal (v9): semana, récord e hitos cobrados. */
    save.weekly = null;
    if (raw.weekly && typeof raw.weekly === 'object' &&
        typeof raw.weekly.weekKey === 'string' &&
        /^\d{4}-W\d{2}$/.test(raw.weekly.weekKey)) {
      var milestones = {};
      if (raw.weekly.milestones && typeof raw.weekly.milestones === 'object') {
        [4, 8, 12, 16, 20].forEach(function (g) {
          if (raw.weekly.milestones[g]) milestones[g] = true;
        });
      }
      var voidClaimed = {};
      if (raw.weekly.voidClaimed &&
          typeof raw.weekly.voidClaimed === 'object') {
        (AV.WEEKLY_ECOS || []).forEach(function (eco) {
          if (raw.weekly.voidClaimed[eco.id]) voidClaimed[eco.id] = true;
        });
      }
      save.weekly = {
        weekKey: raw.weekly.weekKey,
        bestGuardians: Math.min(20, Math.floor(num(raw.weekly.bestGuardians, 0))),
        bestTime: num(raw.weekly.bestTime, 0),
        milestones: milestones,
        voidClaimed: voidClaimed,
        runs: Math.floor(num(raw.weekly.runs, 0))
      };
    }
    if (raw.stats && typeof raw.stats === 'object') {
      save.stats.runs = Math.floor(num(raw.stats.runs, 0));
      save.stats.bestTime = num(raw.stats.bestTime, 0);
      save.stats.bestLevel = Math.floor(num(raw.stats.bestLevel, 0));
      save.stats.totalKills = Math.floor(num(raw.stats.totalKills, 0));
      save.stats.bosses = Math.floor(num(raw.stats.bosses, 0));
      save.stats.totalVoid = Math.floor(num(raw.stats.totalVoid, 0));
    }
    /* Maestría por Errante (v11). Guardado antiguo: se siembra solo
       con marcas conocidas, sin inventar mini-jefes ni fusiones. */
    save.mastery = emptyMastery();
    if (raw.mastery && typeof raw.mastery === 'object') {
      AV.CHARACTERS.forEach(function (c) {
        var rawEntry = raw.mastery[c.id];
        if (!rawEntry || typeof rawEntry !== 'object') return;
        var entry = save.mastery[c.id];
        entry.guardians = Math.min(100000, Math.floor(num(rawEntry.guardians, 0)));
        entry.miniBosses = Math.min(100000, Math.floor(num(rawEntry.miniBosses, 0)));
        entry.fusions = Math.min(100000, Math.floor(num(rawEntry.fusions, 0)));
        entry.runsCompleted = Math.min(10000, Math.floor(num(rawEntry.runsCompleted, 0)));
        if (rawEntry.difficulties && typeof rawEntry.difficulties === 'object') {
          ['normal', 'hard', 'nightmare'].forEach(function (d) {
            if (rawEntry.difficulties[d]) entry.difficulties[d] = true;
          });
        }
        if (rawEntry.claimed && typeof rawEntry.claimed === 'object') {
          ['bronce', 'plata', 'oro', 'vacio'].forEach(function (tier) {
            if (rawEntry.claimed[tier]) entry.claimed[tier] = true;
          });
        }
      });
    } else if (Math.floor(num(raw.version, 0)) < 11) {
      AV.CHARACTERS.forEach(function (c) {
        var rec = save.runRecords.byCharacter[c.id];
        if (!rec) return;
        var entry = save.mastery[c.id];
        entry.guardians = Math.max(entry.guardians, rec.guardians || 0);
        if ((rec.guardians || 0) >= 16) {
          entry.runsCompleted = Math.max(entry.runsCompleted, 1);
          entry.difficulties[rec.difficulty || 'normal'] = true;
        }
      });
      var selectedEntry = save.mastery[save.selectedCharacter];
      if (selectedEntry) {
        ['normal', 'hard', 'nightmare'].forEach(function (d) {
          if (save.runCompletions[d]) selectedEntry.difficulties[d] = true;
        });
        var completedCount = ['normal', 'hard', 'nightmare'].filter(function (d) {
          return save.runCompletions[d];
        }).length;
        if (completedCount > 0) {
          selectedEntry.runsCompleted =
            Math.max(selectedEntry.runsCompleted, completedCount);
          selectedEntry.guardians =
            Math.max(selectedEntry.guardians, completedCount * 16);
        }
      }
    }
    /* Logros (v12): solo ids conocidos ya cobrados. */
    var achievementIds = AV.meta && AV.meta.ACHIEVEMENTS
      ? AV.meta.ACHIEVEMENTS.map(function (a) { return a.id; }) : [];
    save.achievements = boolMap(raw.achievements, achievementIds);
    /* Mundos conservados: quien ya tenía el Corazón abierto antes de
       La Forja Muerta (guardado anterior a v12 con la Reina
       Fragmentada derrotada, o algún Guardián del Corazón caído) no
       lo pierde aunque aún no haya pasado por la Forja. */
    save.unlockedWorlds = boolMap(raw.unlockedWorlds,
      AV.WORLDS.map(function (w) { return w.id; }));
    var rawVersion = Math.floor(num(raw.version, 0));
    if (rawVersion < 12 && save.defeatedBosses['reina-fragmentada']) {
      save.unlockedWorlds.corazon = true;
    }
    save.continueRun = normalizeContinueRun(raw.continueRun, save);
    return save;
  }

  function loadSave(storage) {
    try {
      var raw = storage.getItem(AV.CONFIG.saveKey);
      if (raw == null && AV.CONFIG.legacySaveKey) {
        /* Migración de clave: si solo existe el guardado anterior al
           renombrado, se lee, se normaliza y se copia a la clave nueva. */
        var legacyRaw = storage.getItem(AV.CONFIG.legacySaveKey);
        if (legacyRaw != null) {
          var migrated = normalizeSave(JSON.parse(legacyRaw));
          storeSave(storage, migrated);
          return migrated;
        }
      }
      return normalizeSave(raw ? JSON.parse(raw) : null);
    } catch (e) {
      return defaultSave();
    }
  }

  function storeSave(storage, save) {
    try { storage.setItem(AV.CONFIG.saveKey, JSON.stringify(save)); } catch (e) { /* sin espacio/modo privado */ }
  }

  /* Compra un nodo del árbol de un Errante con Esquirlas. Solo el
     siguiente de su cadena; la primera compra de rama bloquea la otra. */
  function buyTreeNode(save, nodeId, characterId) {
    characterId = characterId || save.selectedCharacter || 'kael';
    if (!AV.data.characterById(characterId)) return false;
    if (!save.tree || typeof save.tree !== 'object') save.tree = emptyTree();
    if (!save.tree[characterId]) {
      save.tree[characterId] = { nodes: {}, spent: 0, branch: null, paid: {} };
    }
    var check = AV.progress.treeNodeState(save, characterId, nodeId);
    if (check.state !== 'available') return false;
    var node = check.node;
    if (save.shards < node.cost) return false;
    save.shards -= node.cost;
    var state = save.tree[characterId];
    state.nodes[nodeId] = true;
    state.spent = (state.spent || 0) + node.cost;
    if (!state.paid || typeof state.paid !== 'object') state.paid = {};
    state.paid[nodeId] = node.cost;
    var found = AV.progress.treeNodeById(characterId, nodeId);
    if (found && found.branch) state.branch = found.branch.id;
    return true;
  }

  /* Reinicia el árbol de un Errante: devuelve TODAS las esquirlas
     gastadas en él, limpia los nodos y desbloquea ambas ramas.
     Devuelve la cantidad reembolsada (0 si no había nada). */
  function resetTree(save, characterId) {
    characterId = characterId || save.selectedCharacter || 'kael';
    if (!AV.data.characterById(characterId)) return 0;
    if (!save.tree || typeof save.tree !== 'object') save.tree = emptyTree();
    var state = save.tree[characterId];
    var refund = state ? Math.max(0, Math.floor(state.spent || 0)) : 0;
    save.shards += refund;
    save.tree[characterId] = { nodes: {}, spent: 0, branch: null, paid: {} };
    return refund;
  }

  /* Stats de una run nueva: base → personaje → árbol de ese Errante
     → reliquias compartidas. */
  function statsFromSave(save, characterId) {
    var s = {};
    Object.keys(AV.BASE_STATS).forEach(function (k) { s[k] = AV.BASE_STATS[k]; });

    characterId = characterId || save.selectedCharacter;
    var character = AV.data.characterById(characterId) || AV.CHARACTERS[0];
    characterId = character.id;
    Object.keys(character.stats).forEach(function (k) { s[k] = character.stats[k]; });

    /* Nodos del árbol de este Errante (efectos declarados en config). */
    var treeState = AV.progress.treeState(save, characterId);
    function applyNode(node) {
      if (!treeState.nodes[node.id]) return;
      var fx = node.effects || {};
      if (fx.maxHp) s.maxHp += fx.maxHp;
      if (fx.damageMult) s.damage *= fx.damageMult;
      if (fx.fireRateMult) s.fireRate *= fx.fireRateMult;
      if (fx.speedMult) s.speed *= fx.speedMult;
      if (fx.magnetMult) s.magnet *= fx.magnetMult;
      if (fx.xpMult) s.xpMult *= fx.xpMult;
      if (fx.critChance) s.critChance += fx.critChance;
      if (fx.critMult) s.critMult += fx.critMult;
      if (fx.regen) s.regen += fx.regen;
      if (fx.armor) s.armor = Math.min(0.6, s.armor + fx.armor);
      if (fx.shieldMax) s.shieldMax += fx.shieldMax;
      if (fx.dashCdMult) s.dashCdMult *= fx.dashCdMult;
      if (fx.dashCharges) s.dashCharges += fx.dashCharges;
      if (fx.chainDamageMult) s.chainDamageMult *= fx.chainDamageMult;
      if (fx.stun) s.stun = Math.max(s.stun, fx.stun);
      if (fx.bladeDamageMult) s.bladeDamageMult *= fx.bladeDamageMult;
      if (fx.bladeSizeMult) s.bladeSize *= fx.bladeSizeMult;
      if (fx.bladeSpeedMult) s.bladeSpeed *= fx.bladeSpeedMult;
      if (fx.blastPowerMult) s.blastPowerMult *= fx.blastPowerMult;
      if (fx.blastRadiusMult) s.blastRadiusMult *= fx.blastRadiusMult;
      if (fx.shardMult) s.shardMult *= fx.shardMult;
      if (fx.bossDamageMult) s.bossDamageMult *= fx.bossDamageMult;
      if (fx.startingCards) s.startingCards += fx.startingCards;
      if (fx.rerollsBonus) s.rerollsBonus += fx.rerollsBonus;
      if (fx.sproutMax) s.sproutMax += fx.sproutMax;
      if (fx.sproutDamageMult) s.sproutDamageMult *= fx.sproutDamageMult;
      if (fx.sproutDuration) s.sproutDuration += fx.sproutDuration;
      if (fx.sproutCooldownMult) s.sproutCooldown *= fx.sproutCooldownMult;
      if (fx.sproutPoison) s.sproutPoison += fx.sproutPoison;
      if (fx.sproutWhip) s.sproutWhip += fx.sproutWhip;
      if (fx.poisonDamageMult) s.poisonDamageMult *= fx.poisonDamageMult;
      if (fx.poisonPowerAdd) s.poisonPower += fx.poisonPowerAdd;
      if (fx.poisonMaxStacks) s.poisonMaxStacks += fx.poisonMaxStacks;
      if (fx.poisonCloud) s.poisonCloud = true;
      if (fx.markPower) s.markPower += fx.markPower;
      if (fx.markDuration) s.markDuration += fx.markDuration;
      if (fx.markCritBonus) s.markCritBonus += fx.markCritBonus;
      if (fx.pierce) s.pierce += fx.pierce;
      if (fx.projLifeMult) s.projLifeMult *= fx.projLifeMult;
      if (fx.projSpeedMult) s.projSpeedMult *= fx.projSpeedMult;
    }
    AV.UPGRADE_TREE.trunk.forEach(applyNode);
    AV.progress.treeBranches(characterId).forEach(function (branch) {
      branch.nodes.forEach(applyNode);
    });

    if (save.relics['corazon-ceniza']) { s.maxHp += 20; s.regen += 0.35; }
    if (save.relics['semilla-eterna']) { s.regen += 0.8; s.dashHeal += 4; s.dashCleanse = true; }
    if (save.relics['prisma-vacio']) { s.critChance += 0.08; s.critMult += 0.5; }
    if (save.relics['yunque-eterno']) {
      s.bossDamageMult = (s.bossDamageMult || 1) * 1.12; s.maxHp += 10;
    }
    if (save.relics['corona-hueca']) {
      s.damage *= 1.10; s.speed *= 1.10; s.maxHp = Math.round(s.maxHp * 1.10);
      s.magnet *= 1.10; s.xpMult *= 1.10; s.dashCharges += 1;
    }
    return s;
  }

  AV.save = {
    defaultSave: defaultSave, normalizeSave: normalizeSave,
    loadSave: loadSave, storeSave: storeSave,
    buyTreeNode: buyTreeNode, resetTree: resetTree,
    statsFromSave: statsFromSave, normalizeTree: normalizeTree,
    legacyRefund: legacyRefund, legacySpent: legacySpent,
    normalizeContinueRun: normalizeContinueRun,
    emptyTree: emptyTree
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AV;
})(typeof window !== 'undefined' ? window : globalThis);

/* Motor del descenso: oleadas, combate y Guardianes. Sin DOM: testeable en Node.
   Una run recorre los 20 Guardianes en orden en una dificultad (Normal,
   Difícil o Pesadilla): al derrotar uno puedes seguir directamente al
   siguiente (misma vida, nivel y build) o guardar el progreso para
   continuar luego la misma run desde el menú.
   El modo infinito es aparte: ciclos contra un Guardián ya derrotado, cada
   ciclo más duro. La UI llama a update(run, dt, input) y lee run.events. */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};
  var U = AV.utils, CFG = AV.CONFIG;

  /* Eco del Vacío de un descenso del Desafío semanal: sustituye al
     Guardián de ese tramo (mismo mundo, oleadas y escalado), con su
     nombre, silueta y ataque propio. Vida/daño salen del Guardián de
     ese descenso por sus multiplicadores: equilibrio por tramo sin
     tocar a los Guardianes ni revelarlos. */
  function weeklyEcoDef(weekly, worldIndex, bossIndex) {
    var world = AV.WORLDS[worldIndex] || AV.WORLDS[0];
    var template = world.bosses[bossIndex] || world.bosses[0];
    var descent = worldIndex * 4 + bossIndex;
    var ecoId = weekly && weekly.ecos && weekly.ecos.length
      ? weekly.ecos[descent % weekly.ecos.length] : null;
    var eco = (ecoId && AV.data.weeklyEcoById(ecoId)) ||
      AV.WEEKLY_ECOS[descent % AV.WEEKLY_ECOS.length];
    return {
      id: eco.id, ecoId: eco.id, weeklyEco: true,
      name: eco.name, title: eco.title, shape: eco.shape, icon: eco.icon,
      desc: eco.desc, bestiaryDesc: eco.bestiaryDesc,
      patterns: eco.patterns.slice(), signature: eco.signature,
      summonType: eco.summonType || null,
      radialCount: eco.radialCount || null,
      radialCd: eco.radialCd || null,
      spiralArms: eco.spiralArms || null,
      chargeSpeed: eco.chargeSpeed || null, chargeCd: eco.chargeCd || null,
      teleportCd: eco.teleportCd || null,
      waveSeconds: template.waveSeconds,
      hp: Math.round(template.hp * (eco.hpMult || 0.88)),
      speed: eco.speed, damage: template.damage * (eco.damageMult || 0.94),
      radius: eco.radius, color: eco.color, color2: eco.color2,
      reward: 0, final: descent >= 19
    };
  }

  function createRun(save, seed, selection) {
    selection = selection || {};
    var world = AV.data.worldById(selection.worldId) || AV.WORLDS[0];
    var bossDef = AV.data.bossById(world.id, selection.bossId) || world.bosses[0];
    var character = AV.data.characterById(selection.characterId || save.selectedCharacter) || AV.CHARACTERS[0];
    var stats = AV.save.statsFromSave(save, character.id);
    /* run = run completa en una dificultad · endless = ciclos contra un
       Guardián ya derrotado · weekly = Desafío semanal (modo aparte:
       ◆ una vez por Eco y semana, hitos y récord; sin desbloqueos).
       La dificultad viaja en selection.difficulty. */
    var mode = selection.mode === 'endless' ? 'endless'
      : selection.mode === 'weekly' ? 'weekly' : 'run';
    var difficulty = mode === 'endless' ? 'endless'
      : mode === 'weekly' ? 'normal'
      : selection.difficulty === 'nightmare' ? 'nightmare'
      : selection.difficulty === 'hard' ? 'hard' : 'normal';
    var difficultyDef = AV.data.difficultyById(difficulty);
    var weekly = mode === 'weekly' && AV.meta
      ? (selection.weekKey ? AV.meta.weeklyForKey(selection.weekKey)
        : AV.meta.weeklyChallenge(selection.date))
      : null;
    var branchId = AV.progress.chosenBranch(save, character.id);
    var bossIndex = world.bosses.indexOf(bossDef);
    /* Semanal: en lugar del Guardián de cada descenso espera un Eco
       del Vacío (rotación de la semana). Su nombre solo se conoce si
       ya lo derrotaste alguna vez: si no, es «???» hasta que caiga. */
    var slotBossId = bossDef.id;
    if (mode === 'weekly') {
      bossDef = weeklyEcoDef(weekly, AV.data.worldIndex(world.id), bossIndex);
    }
    var seedValue = seed == null ? (Date.now() % 2147483647) : seed;
    var run = {
      rng: U.makeRng(seedValue),
      /* RNG solo visual (partículas y números de daño): recortar
         partículas por calidad adaptativa no debe cambiar la
         secuencia de juego (apariciones, críticos, botín). */
      fxRng: U.makeRng((seedValue ^ 0x9e3779b9) >>> 0),
      particleScale: 1,
      mode: mode, endless: mode === 'endless',
      weekly: weekly,
      weeklyMods: weekly && AV.meta ? AV.meta.weeklyMods(weekly) : null,
      difficulty: difficulty,
      difficultyDef: difficultyDef,
      difficultyScale: mode === 'endless' ? null : difficultyDef.scale,
      hardDifficulty: difficulty === 'hard' || difficulty === 'nightmare',
      /* Solo una run que empieza en el primer Guardián puede desbloquear
         la siguiente dificultad al completar los 20. El semanal nunca. */
      fullRunEligible: mode === 'run' && selection.fullRunEligible === true,
      /* Rama y aspecto visual del Errante en esta run (sin rama: default). */
      branchId: branchId,
      aspect: AV.meta ? AV.meta.aspectFor(character.id, branchId) : null,
      /* Aura cosmética equipada (sin poder) y Segunda Luz guardada.
         En el semanal la Segunda Luz no se usa ni se consume. */
      aura: AV.meta ? AV.meta.auraForSave(save, character.id) : null,
      secondLight: mode !== 'weekly' && (save.secondLight || 0) >= 1 &&
        selection.secondLightUsed !== true,
      secondLightUsed: selection.secondLightUsed === true,
      secondLightRevived: false, secondLightPendingConsume: false,
      invulnerableTimer: 0,
      sprouts: [], sproutTimer: 0.35,
      synergiesApplied: {}, damageDealt: 0, miniBossKills: 0,
      defeatedBossIdsInRun: [],
      cycle: 1, cyclesCleared: 0,
      world: world, worldIndex: AV.data.worldIndex(world.id), bossIndex: bossIndex,
      bossDef: bossDef, character: character,
      bossRevealed: mode === 'weekly'
        ? AV.progress.isEcoRevealed(save, bossDef.id)
        : AV.progress.isBossDefeated(save, bossDef.id),
      currentSelection: { worldId: world.id, bossId: slotBossId, mode: mode, difficulty: difficulty },
      segment: 1, segmentTime: 0, breatherTimer: 0,
      bossAt: bossDef.waveSeconds || CFG.bossAtSeconds,
      /* Viewport real del canvas (móvil o navegador): main/renderer lo
         sincronizan; el ataque dirigido solo ve enemigos dentro. */
      viewport: { width: 390, height: 844 },
      openingWavePending: true,
      time: 0, over: false, cause: null,
      stats: stats, hp: stats.maxHp,
      x: 0, y: 0, vx: 0, vy: 0, facing: -Math.PI / 2, moving: false,
      level: 1, xp: 0, xpNext: U.xpForLevel(1), pendingLevels: 0,
      build: {}, buildHistory: [], buildGrades: {}, cardsChosen: 0,
      fusionsAchieved: 0, pendingMastery: [], masteryUnlocks: [],
      kills: 0, eliteKills: 0, bonusShards: 0, bonusVoid: 0,
      enemies: [], projectiles: [], enemyShots: [], gems: [], hearts: [],
      particles: [], damageNumbers: [], chainLines: [], hazards: [],
      spawnTimer: 0.35,
      eliteTimer: 40, /* se ajusta abajo con eliteFirstDelay(run) */
      fireTimer: 0, chainTimer: 0,
      shield: stats.shieldMax || 0, shieldIdle: 0, volleyCount: 0, friendlyPools: [],
      trailTimer: 0, pulseTimer: 8, voidPulseTimer: 6, coronaTimer: 2.4,
      frostPulseTimer: 5, gravityPulseTimer: 4.5,
      lifestealUsed: 0, lifestealTimer: 0, echoBoostTimer: 0,
      magnetTick: 0, orbitTimer: 0, currentBoost: 0, blastDepth: 0,
      hazardTimer: 7, poolTick: 0, slowTimer: 0,
      stillTime: 0, pressure: 0, voidHazardTimer: 4, stillAnnounced: false,
      spawnAngle: 0,
      dashTimer: 0, dashCd: 0, dashDirX: 0, dashDirY: -1, hurtTimer: 0,
      dashStock: stats.dashCharges, dashRecharge: 0, dashBuffer: 0,
      /* Sensación de esquiva v0.12.0: progreso, gracia de invulnerabilidad,
         estelas (afterimages) y pulso de cámara para el renderer. */
      dashElapsed: 0, dashDuration: CFG.dashTime, dashGraceTimer: 0,
      dashGhosts: [], dashGhostTimer: 0, dashFxTimer: 0, dashFxDuration: 0,
      knockbackX: 0, knockbackY: 0, knockbackTimer: 0,
      bladeAngle: 0, shake: 0, flash: 0,
      /* Fluidez v0.12.0: hitstop breve en críticos y al caer
         mini-jefe/jefe; formaciones telegrafiadas por oleadas. */
      hitstopTimer: 0, hitstopCd: 0,
      formationTimer: 18, pendingFormation: null, formationSeq: 0,
      formationsSpawned: 0,
      bossSpawned: false, boss: null, bossDefeated: false,
      /* Mini-jefe del descenso: hacia la mitad de las oleadas, marcado
         en la barra superior (miniBossAt / bossAt ≈ 52%). */
      miniBossAt: 0, miniBossSpawned: false, miniBoss: null,
      miniBossDefeated: false,
      bossReward: null, bossRewardClaimed: false, pendingRelic: null,
      awaitingVictoryChoice: false,
      /* Muerte del Guardián en pantalla: animación antes de la victoria
         (o breve entre ciclos en infinito). deathGhosts es solo visual. */
      bossDeath: null, deathGhosts: [],
      bossesDefeatedInRun: 0, lootShards: 0, lootVoid: 0,
      segmentStart: { kills: 0, eliteKills: 0, bonusShards: 0 },
      segmentCredited: false, pendingEndless: null,
      pendingBestiary: [], bestiarySeen: {},
      rerolls: stats.rerollsBonus || 0,
      events: [], announce: null, announced: {}
    };
    run.miniBossAt = run.bossAt * MINI_BOSS_FRACTION;
    /* «Despertar» (tronco del árbol): elecciones gratuitas al empezar.
       El modificador semanal de cartas suma las suyas. */
    run.pendingLevels += stats.startingCards || 0;
    if (run.weeklyMods) {
      run.pendingLevels += run.weeklyMods.startingCards || 0;
      run.rerolls += run.weeklyMods.rerolls || 0;
    }
    run.spawnAngle = run.rng() * Math.PI * 2;
    run.eliteTimer = eliteFirstDelay(run);
    return run;
  }

  function announce(run, text, key, sub, duration) {
    if (key && run.announced[key]) return;
    if (key) run.announced[key] = true;
    run.announce = { text: text, sub: sub || null, until: run.time + (duration || 2.2) };
    run.events.push('announce');
  }

  function setViewport(run, width, height) {
    if (!run || !(width > 0) || !(height > 0)) return;
    run.viewport = { width: width, height: height };
  }

  /* ¿Se ve al menos parte del enemigo en el viewport actual? La cámara
     va centrada en el Errante, así que basta comparar con la mitad de
     la pantalla más su radio. */
  function isVisible(run, e) {
    if (!e || e.dead || e.fading) return false;
    var vp = run.viewport || { width: 390, height: 844 };
    return Math.abs(e.x - run.x) <= vp.width / 2 + (e.radius || 0) &&
      Math.abs(e.y - run.y) <= vp.height / 2 + (e.radius || 0);
  }

  /* Progreso hacia el Guardián para el HUD (0..1). En pausa/cartas el
     motor no avanza, así que la barra tampoco. */
  function bossProgress(run) {
    if (!run) return 0;
    if (run.boss || run.bossDeath || run.bossDefeated) return 1;
    if (!run.bossAt) return 0;
    return Math.max(0, Math.min(1, run.segmentTime / run.bossAt));
  }

  /* Mini-jefe: sale hacia la mitad del descenso. La fracción es la
     posición de su marca en la barra superior de progreso. */
  var MINI_BOSS_FRACTION = 0.52;
  function miniBossMark(run) {
    if (!run || !run.bossAt) return MINI_BOSS_FRACTION;
    return Math.max(0, Math.min(1, (run.miniBossAt || 0) / run.bossAt));
  }
  function miniBossState(run) {
    if (!run) return null;
    /* En el semanal no hay eco de mitad de descenso: el Eco del Vacío
       es el jefe al final de cada descenso. */
    if (run.mode === 'weekly') {
      return { mark: miniBossMark(run), at: 0, state: 'none',
        spawned: false, defeated: false, alive: false, name: 'Eco',
        hpPct: 0, hpFrac: 0, inSeconds: 0 };
    }
    var alive = run.miniBoss && !run.miniBoss.dead ? run.miniBoss : null;
    var def = run.world && run.bossDef
      ? AV.data.sunkEcoForBoss(run.world.id, run.bossDef.id) : null;
    return {
      mark: miniBossMark(run),
      at: run.miniBossAt || 0,
      state: alive ? 'alive'
        : run.miniBossDefeated ? 'done'
        : run.miniBossSpawned ? 'gone' : 'pending',
      spawned: !!run.miniBossSpawned,
      defeated: !!run.miniBossDefeated,
      alive: !!alive,
      name: alive ? alive.name : (def ? def.name : 'Eco'),
      hpPct: alive ? Math.max(0, alive.hp / alive.maxHp) : 0,
      hpFrac: alive ? Math.max(0, alive.hp / alive.maxHp) : 0,
      inSeconds: run.miniBossSpawned ? 0
        : Math.max(0, (run.miniBossAt || 0) - run.segmentTime)
    };
  }


  /* ---------- Escalado por Guardián, dificultad y poder de la run ----------
     El poder ofensivo estimado crece con cartas y fusiones; enemigos y
     Guardianes escalan con una fracción de ese poder (exponente < 1):
     fusionar te hace fuerte, pero ya no intocable ni mata jefes en
     segundos. Empezar fresco en un Guardián tardío también se nota:
     su vida baja respecto a llegar con una build continua. */
  function guardianScale(run) {
    return AV.progress.guardianScale(run.worldIndex, run.bossIndex);
  }
  /* Techo de criaturas de oleada vivas a la vez. Solo el primer
     descenso en Normal baja a firstDescentEnemyCap (60): es la
     entrada del juego, sin Mejoras ni build, y antes se sostenía
     en 95-104. No toca ritmo de aparición, daño, presión anti-quieto
     ni telegrafías: al matar, el hueco se rellena enseguida. El Eco,
     el Guardián y sus invocados quedan fuera (duelo limpio). */
  function waveEnemyCap(run) {
    if (run.mode === 'run' && run.difficulty === 'normal' &&
        guardianScale(run).index === 1) {
      return CFG.firstDescentEnemyCap || 60;
    }
    return CFG.maxEnemies;
  }
  /* Primera élite del tramo: antes en Difícil/Pesadilla y con las
     oleadas más cortas, sin salir nunca pegada a la llegada del jefe. */
  function eliteFirstDelay(run) {
    var base = Math.max(30, guardianScale(run).eliteEvery);
    if (run.hardDifficulty && run.difficultyScale) {
      base = Math.min(base, run.difficultyScale.eliteFirst);
    }
    var weeklyMult = run.weeklyMods ? run.weeklyMods.eliteEveryMult : 1;
    return Math.max(18, Math.min(base * 0.88 * weeklyMult,
      (run.bossAt || 70) - 14));
  }
  function eliteEveryDelay(run) {
    var base = guardianScale(run).eliteEvery;
    if (run.hardDifficulty && run.difficultyScale) {
      base = Math.min(base, run.difficultyScale.eliteEvery);
    }
    var weeklyMult = run.weeklyMods ? run.weeklyMods.eliteEveryMult : 1;
    return Math.max(16, base * 0.9 * weeklyMult);
  }
  function fusionCount(build) {
    var n = 0;
    AV.FUSIONS.forEach(function (f) { if (build && build[f.id]) n += 1; });
    return n;
  }
  function offensivePower(run) {
    var s = run.stats;
    var dps = s.damage * s.fireRate * s.projectiles * s.projDamageMult *
      (1 + s.critChance * (s.critMult - 1));
    dps += s.blades * s.damage * 0.75 * s.bladeDamageMult;
    dps += s.damage * 0.35 * s.chainDamageMult * Math.min(5, s.chain);
    dps += s.damage * 0.22 * s.blast * (s.blastPowerMult || 1);
    /* Habilidades v0.8.0: quemadura, veneno, eco y furia también escalan
       a los enemigos para que ninguna build nueva sea intocable. */
    dps += s.damage * (s.burnPower || 0) * 0.8;
    dps += s.damage * (s.poisonPower || 0) * Math.min(6, s.poisonMaxStacks || 0) * 0.55;
    dps *= 1 + (s.echoChance || 0) * (s.echoDamage || 0);
    dps *= 1 + (s.furyDamage || 0) * 0.35;
    /* Iona: perforación y marca también cuentan como poder. */
    dps *= 1 + Math.min(2, s.pierce || 0) * 0.18;
    dps *= 1 + (s.markPower || 0) * 0.8;
    /* Sela: los brotes disparan, azotan y envenenan por ella. */
    if (s.sproutMax > 0) {
      dps += s.sproutMax * s.damage * s.sproutDamageMult * 1.25;
      dps += s.sproutMax * (s.sproutWhip || 0) * s.damage * 0.18;
    }
    dps *= 1 + Math.min(3, fusionCount(run.build)) * 0.10;
    return Math.max(1, dps);
  }
  function powerRatio(run) {
    return offensivePower(run) / guardianScale(run).expectedPower;
  }
  function powerScale(run, exponent, min, max) {
    return Math.max(min, Math.min(max, Math.pow(powerRatio(run), exponent)));
  }
  /* v0.10.0: la vida enemiga sigue más de cerca tu poder (exponente
     0,45) para que con build avanzada dar vueltas ya no los borre al
     instante; el suelo 0,72 evita la esponja con personaje nuevo. */
  function enemyHpPowerScale(run) { return powerScale(run, 0.55, 0.72, 3.2); }
  function enemyDamagePowerScale(run) { return powerScale(run, 0.15, 0.85, 1.4); }
  function bossHpPowerScale(run) {
    /* v0.9.0: duelo largo de verdad. La vida escala casi al ritmo del
       poder ofensivo (exponente 0,78): una build fuerte sigue ganando
       antes, pero ya no derrite el 75% en segundos. */
    return 7.4 * powerScale(run, 0.78, 0.42, 5.2) *
      (1 + Math.min(2, fusionCount(run.build)) * 0.04);
  }

  function clampToArena(x, y, margin) {
    var d = Math.hypot(x, y), max = CFG.arenaRadius - margin;
    if (d > max) { x *= max / d; y *= max / d; }
    return { x: x, y: y };
  }

  /* Posición de aparición en el borde del viewport: la oleada inicial
     entra ya visible; el resto aparece justo fuera y entra enseguida.
     Así hay acción inmediata sin disparar a enemigos invisibles. */
  function edgeSpawnPosition(run, radius, inside) {
    var vp = run.viewport || { width: 390, height: 844 };
    var halfW = vp.width / 2, halfH = vp.height / 2;
    var best = null, bestScore = -Infinity;
    for (var attempt = 0; attempt < 10; attempt++) {
      var perimeter = 2 * (vp.width + vp.height);
      var roll = run.rng() * perimeter;
      var x, y;
      var out = inside ? -radius * 0.35 : 32 + run.rng() * 48;
      if (roll < vp.width) {
        x = -halfW + roll; y = -halfH - out;
      } else if (roll < vp.width + vp.height) {
        x = halfW + out; y = -halfH + (roll - vp.width);
      } else if (roll < vp.width * 2 + vp.height) {
        x = halfW - (roll - vp.width - vp.height); y = halfH + out;
      } else {
        x = -halfW - out; y = halfH - (roll - vp.width * 2 - vp.height);
      }
      if (run.moving && attempt === 0 && run.rng() < 0.34) {
        var ahead = Math.max(halfW, halfH) * 0.72;
        x = Math.cos(run.facing) * ahead + (run.rng() - 0.5) * vp.width * 0.45;
        y = Math.sin(run.facing) * ahead + (run.rng() - 0.5) * vp.height * 0.45;
        var scaleEdge = Math.max(Math.abs(x) / (halfW + out), Math.abs(y) / (halfH + out), 1);
        x *= scaleEdge; y *= scaleEdge;
      }
      var pos = clampToArena(run.x + x, run.y + y, Math.max(34, radius));
      var dist = Math.hypot(pos.x - run.x, pos.y - run.y);
      var score = Math.min(dist, 520) - Math.abs(dist - 430) * 0.22;
      if (dist > 175 && score > bestScore) { best = pos; bestScore = score; }
      if (best && attempt >= 3) break;
    }
    if (best) return best;
    var angle = run.rng() * Math.PI * 2;
    return clampToArena(run.x + Math.cos(angle) * 260,
      run.y + Math.sin(angle) * 260, Math.max(34, radius));
  }

  function spawnEnemy(run, typeId, elite, opts) {
    opts = opts || {};
    var def = AV.ENEMY_TYPES[typeId];
    var scale = run.world.scale;
    var g = guardianScale(run);
    var radius = def.radius * (elite ? 1.55 : 1) * (opts.radiusMult || 1);
    var pos = opts.x != null && opts.y != null
      ? clampToArena(opts.x, opts.y, Math.max(34, radius))
      : edgeSpawnPosition(run, radius, !!opts.insideEdge);
    var cycleScale = run.endless ? AV.progress.endlessScale(run.cycle) : null;
    var diffScale = run.difficultyScale;
    var hpScale = U.enemyHpScale(run.segmentTime) * scale.hp * g.waveHp *
      enemyHpPowerScale(run) * 1.45 * (elite ? 8.5 : 1) *
      (cycleScale ? cycleScale.waveHp : 1) * (diffScale ? diffScale.waveHp : 1) *
      (run.weeklyMods ? run.weeklyMods.enemyHpMult : 1);
    var e = {
      type: typeId, elite: !!elite, x: pos.x, y: pos.y, vx: 0, vy: 0,
      hp: def.hp * hpScale, maxHp: def.hp * hpScale,
      speed: def.speed * scale.speed * g.speed * (0.92 + run.rng() * 0.18) *
        (elite ? 0.98 : 1) * (diffScale ? diffScale.waveSpeed : 1) *
        (run.weeklyMods ? run.weeklyMods.enemySpeedMult : 1),
      damage: def.damage * U.enemyDamageScale(run.segmentTime) * scale.damage *
        g.damage * enemyDamagePowerScale(run) *
        (elite ? 1.55 : 1) * (cycleScale ? cycleScale.waveDamage : 1) *
        (diffScale ? diffScale.waveDamage : 1),
      radius: radius,
      /* v0.12.0: ~35% más criaturas y formaciones; cada una da un
         10% menos XP para que el ritmo de cartas no se dispare.
         Élites sin cambio. */
      xp: def.xp * (elite ? 8 : 0.93),
      color: (run.world.palette.enemy && run.world.palette.enemy[typeId]) || def.color,
      worldId: run.world.id, bossId: run.bossDef.id, variantSeed: run.rng(),
      fadeAlpha: 1,
      summonedByBoss: !!opts.summonedByBoss,
      summonedPhase: opts.summonedPhase || 0,
      touchCd: 0, shootCd: 0.7 + run.rng() * 1.3, bladeCd: 0, hitFlash: 0, age: 0,
      stunTimer: 0, slowTimer: 0,
      burnTimer: 0, poisonStacks: 0, poisonTimer: 0, dotTick: 0,
      flankDir: run.rng() < 0.5 ? -1 : 1,
      slotAngle: run.rng() * Math.PI * 2,
      abilityCd: 1.6 + run.rng() * 2.2, abilityState: 'chase', abilityTimer: 0,
      chargeX: 0, chargeY: 0, burstLeft: 0, burstTimer: 0,
      wobble: run.rng() * Math.PI * 2
    };
    if (opts.xpMult) e.xp *= opts.xpMult;
    if (opts.formationType) {
      e.formationId = opts.formationId;
      e.formationType = opts.formationType;
      e.formationRole = opts.formationRole || 'member';
      e.formationIndex = opts.formationIndex || 0;
      e.formationCount = opts.formationCount || 1;
      e.formationAngle = opts.formationAngle || 0;
      e.formationTimer = 0;
      e.mergeTimer = opts.mergeTimer || 0;
    }
    if (opts.hpMult) { e.hp *= opts.hpMult; e.maxHp *= opts.hpMult; }
    if (opts.speedMult) e.speed *= opts.speedMult;
    if (opts.damageMult) e.damage *= opts.damageMult;
    run.enemies.push(e);
    if (opts.summonedByBoss) addParticles(run, e.x, e.y, run.bossDef.color, 7, 130);
    return e;
  }

  /* Eco Hundido del descenso: uno distinto por Guardián, con nombre,
     silueta y ataque propio que no revelan al Guardián (sale antes
     que él). Su vida se calcula desde tu poder ofensivo para que el
     duelo dure unos 12–20 s reales (no todo tu daño va a él: hay
     oleada), y escala un poco por Guardián, dificultad e Infinito. */
  function spawnMiniBoss(run) {
    if (run.mode === 'weekly') return null; /* el Eco es el jefe final */
    var def = AV.data.sunkEcoForBoss(run.world.id, run.bossDef.id);
    if (!def) return null;
    var g = guardianScale(run);
    var diffHp = run.difficulty === 'nightmare' ? 1.3
      : run.difficulty === 'hard' ? 1.15 : 1;
    var cycleHp = run.endless ? 1 + (run.cycle - 1) * 0.18 : 1;
    var weeklyHp = run.weeklyMods ? run.weeklyMods.enemyHpMult : 1;
    var hp = offensivePower(run) * 5.4 * (0.9 + g.index * 0.045) *
      diffHp * cycleHp * weeklyHp * (def.hpMult || 1);
    var e = spawnEnemy(run, 'tank', false, { insideEdge: true });
    e.isMiniBoss = true;
    e.miniBossId = def.id;
    e.bossId = def.id; /* su corte, no la del Guardián sin revelar */
    e.def = def;
    e.name = def.name;
    e.icon = def.icon;
    e.shape = def.shape;
    e.attack = def.attack;
    e.signature = def.attack;
    e.phase = 1;
    e.color = def.color;
    e.color2 = def.color2;
    e.radius = def.radius || 44;
    /* Contacto de mini-jefe: duele, pero menos que el del Guardián. */
    e.dangerRadius = e.radius + 26;
    e.contactDamageFrac = 0.10;
    e.contactCd = 0;
    e.contactCooldown = 1.0;
    e.hp = hp; e.maxHp = hp;
    e.speed = 64 * run.world.scale.speed * g.speed * (def.speedMult || 1) *
      (run.weeklyMods ? run.weeklyMods.enemySpeedMult : 1);
    e.damage *= 1.35;
    e.shotDamage = e.damage * 0.82;
    e.shotSpeed = run.difficultyScale ? run.difficultyScale.shotSpeed : 1;
    e.suctionTimer = 0;
    e.miniCycle = 0;
    e.miniVolley = 0;
    e.xp = 14;
    e.miniState = 'chase';
    e.miniTimer = 0;
    e.miniAttackCd = 2.2;
    e.miniAttack = 'signature';
    e.chargeX = 0; e.chargeY = 0;
    run.miniBoss = e;
    run.miniBossSpawned = true;
    addParticles(run, e.x, e.y, def.color, 26, 240);
    run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.55,
      maxLife: 0.55, color: def.color, size: 120, ring: true });
    run.events.push('miniboss');
    return e;
  }

  /* La llegada del Guardián despeja la arena: ningún enemigo normal,
     élite, mini-jefe o de corte sobrevive a su entrada (sin botín
     extra). Durante el duelo solo habrá enemigos si el propio
     Guardián los invoca. */
  function clearArenaForBoss(run) {
    run.miniBoss = null;
    run.enemies.forEach(function (e) {
      if (!e.isBoss && !e.dead) {
        addParticles(run, e.x, e.y, e.color, 7, 210);
        addParticles(run, e.x, e.y, '#c084fc', 3, 150);
      }
    });
    run.enemies = run.enemies.filter(function (e) { return e.isBoss && !e.dead; });
    run.enemyShots = [];
    run.hazards = [];
    run.chainLines = [];
  }

  function bossArrivalPosition(run, def) {
    var vp = run.viewport || { width: 390, height: 844 };
    var target = Math.max(150, Math.min(255, Math.min(vp.width, vp.height) * 0.36));
    target = Math.max(target, def.radius + 92);
    var best = null, bestScore = -Infinity;
    var baseAngle = run.rng() * Math.PI * 2;
    for (var i = 0; i < 16; i++) {
      var angle = baseAngle + (i / 16) * Math.PI * 2;
      var pos = clampToArena(run.x + Math.cos(angle) * target,
        run.y + Math.sin(angle) * target, def.radius + 18);
      var dist = Math.hypot(pos.x - run.x, pos.y - run.y);
      var visible = Math.abs(pos.x - run.x) <= vp.width / 2 - def.radius * 0.35 &&
        Math.abs(pos.y - run.y) <= vp.height / 2 - def.radius * 0.35;
      var score = (visible ? 1000 : 0) - Math.abs(dist - target) * 2 -
        (dist < def.radius + 72 ? 900 : 0);
      if (score > bestScore) { best = pos; bestScore = score; }
    }
    return best;
  }

  /* Guardián del descenso (o su mitad gemela/clon). Aparece al lado del
     personaje, visible y a distancia segura, invulnerable 2 s y sin
     hacer daño por contacto durante la llegada. En infinito cada ciclo
     lo hace más duro: más vida, daño y velocidad (solo en ese modo). */
  function spawnBoss(run, opts) {
    opts = opts || {};
    var def = run.bossDef;
    if (!opts.twin && !opts.clone) clearArenaForBoss(run);
    var pos = bossArrivalPosition(run, def);
    var cycleScale = run.endless && !opts.twin && !opts.clone
      ? AV.progress.endlessScale(run.cycle) : { hp: 1, damage: 1, speed: 1, shot: 1 };
    var diffScale = run.difficultyScale ||
      { hp: 1, damage: 1, speed: 1, shot: 1, shotSpeed: 1, patternRate: 1,
        radialBonus: 0, summonBonus: 0, gravity: 1 };
    var g = guardianScale(run);
    var hp = def.hp * (opts.twin ? 0.42 : opts.clone ? 0.3 : 1) *
      cycleScale.hp * diffScale.hp * bossHpPowerScale(run) *
      (run.weeklyMods ? run.weeklyMods.bossHpMult : 1);
    var patterns = opts.clone ? ['charge', 'radial']
      : opts.twin ? ['spiral', 'charge'] : def.patterns.slice();
    var e = {
      type: 'boss', isBoss: true, isWeeklyEco: !!def.weeklyEco,
      twin: !!opts.twin, clone: !!opts.clone,
      endless: run.endless,
      bossId: def.id, worldId: run.world.id, difficulty: run.difficulty,
      signature: opts.clone ? null : (def.signature || null),
      patternRate: diffScale.patternRate * g.patternRate * 0.88,
      radialBonus: diffScale.radialBonus,
      summonBonus: diffScale.summonBonus, shotSpeed: diffScale.shotSpeed || 1,
      gravityMult: diffScale.gravity || 1, enraged: false,
      cycle: run.endless ? run.cycle : 0, age: 0,
      def: def, name: opts.clone ? 'Reflejo' : opts.twin ? 'Mitad del Eclipse' : def.name,
      patterns: patterns,
      x: pos.x, y: pos.y, vx: 0, vy: 0,
      hp: hp, maxHp: hp,
      speed: def.speed * run.world.scale.speed * g.speed * cycleScale.speed * diffScale.speed * 1.08,
      baseSpeed: def.speed * run.world.scale.speed * g.speed * cycleScale.speed * diffScale.speed * 1.08,
      /* Duelo largo pero justo: muchos ataques telegrafiados. v0.12.0:
         daño de Guardián 0,38 → 0,456 (+20%) manteniendo las
         telegrafías; el semanal puede apretar más. El contacto va
         aparte: 1/4 de tu vida actual (ver updateEnemies). */
      damage: def.damage * run.world.scale.damage * g.damage * cycleScale.damage * diffScale.damage * 0.456 *
        (run.weeklyMods ? run.weeklyMods.bossDamageMult : 1),
      shotDamage: (7 + run.worldIndex * 1.7 + (def.final ? 2 : 0)) * 0.456 *
        run.world.scale.damage * g.shot * cycleScale.shot * diffScale.shot *
        (run.weeklyMods ? run.weeklyMods.bossDamageMult : 1),
      radius: def.radius * (opts.twin || opts.clone ? 0.8 : 1),
      /* Anillo de peligro visible: entrar quita 1/4 de tu vida actual
         por golpe, con enfriamiento y empujón para salir. En la
         llegada invulnerable y al cambiar de fase no hace daño. */
      dangerRadius: def.radius * (opts.twin || opts.clone ? 0.8 : 1) + 38,
      /* Eco del Vacío: contacto menor que el de un Guardián. */
      contactDamageFrac: def.weeklyEco ? 0.16 : 0.25,
      contactCd: 0,
      contactCooldown: run.difficulty === 'nightmare' ? 0.95
        : run.difficulty === 'hard' ? 1.05 : 1.15,
      xp: def.final ? 40 : 26, color: def.color, shape: def.shape || 'orb',
      touchCd: 0, bladeCd: 0, hitFlash: 0, wobble: run.rng() * Math.PI * 2,
      state: 'chase', stateTimer: 2.5 * diffScale.patternRate, chargeX: 0, chargeY: 0,
      radialCd: 2.4, spiralCd: 1.1, spiralAngle: run.rng() * Math.PI * 2,
      summonCd: 5.2, teleportCd: def.teleportCd || 4.6, poolCd: 2.2, shardCd: 2.8,
      shieldTimer: 0, shieldCd: 4.2, twinSpawned: false,
      phase: 1, phaseIndex: 0, phaseFlashTimer: 0, phaseTransitionTimer: 0,
      arrivalTimer: 2, invulnerableTimer: 2, invulnFxCd: 0,
      signatureCd: 2.7, signatureCount: 0, suctionTimer: 0, strafeDir: run.rng() < 0.5 ? -1 : 1,
      burnTimer: 0, poisonStacks: 0, poisonTimer: 0, dotTick: 0
    };
    if ((opts.twin || opts.clone) && run.boss) {
      var side = opts.clone ? -1 : 1;
      var twinPos = clampToArena(run.x + side * Math.max(150, def.radius + 96),
        run.y + (run.rng() - 0.5) * 120, def.radius + 18);
      e.x = twinPos.x; e.y = twinPos.y;
    }
    /* Al aparecer se revela el Guardián; el Eco semanal solo se
       revela al derrotarlo (su ficha del Bestiario). */
    if (!opts.twin && !opts.clone && !def.weeklyEco) run.bossRevealed = true;
    run.enemies.push(e);
    if (!opts.twin && !opts.clone) run.boss = e;
    addParticles(run, e.x, e.y, e.color, 34, 280);
    run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.65, maxLife: 0.65,
      color: e.color, size: e.radius * 2.15, ring: true });
    run.events.push('bossarrival');
    return e;
  }


  /* ---------- Formaciones de enemigos (v0.12.0) ----------
     Grupos con comportamiento propio, telegrafiados ~0,9 s antes de
     aparecer (anillo/forma y etiqueta en pantalla): círculo que rodea,
     cuña que avanza, escolta que protege a un Coloso y pequeños que
     se fusionan en uno mayor si tardas en matarlos. Frecuencia
     creciente por mundo, Guardián y dificultad. */
  var FORMATION_TYPES = ['circle', 'wedge', 'escort', 'merge'];
  var FORMATION_LABELS = {
    circle: '○ ¡RODEO!', wedge: '▶ ¡CUÑA!',
    escort: '¡ESCOLTA!', merge: '◉ ¡SE FUSIONAN!'
  };
  function formationInterval(run) {
    var g = guardianScale(run);
    var base = 32 - run.worldIndex * 2.6 - g.index * 0.55 -
      (run.difficulty === 'nightmare' ? 4 : run.difficulty === 'hard' ? 2 : 0);
    return Math.max(16, base) * (0.85 + run.rng() * 0.3);
  }
  function formationCenter(run, type) {
    var vp = run.viewport || { width: 390, height: 844 };
    if (type === 'circle') return { x: run.x, y: run.y };
    var angle = run.rng() * Math.PI * 2;
    var dist = Math.min(340, Math.max(240, Math.min(vp.width, vp.height) * 0.72));
    return clampToArena(run.x + Math.cos(angle) * dist,
      run.y + Math.sin(angle) * dist, 70);
  }
  function planFormation(run) {
    /* Rotación con algo de azar: se ven las cuatro sin repetirse. */
    var type = FORMATION_TYPES[(run.formationSeq +
      Math.floor(run.rng() * 2)) % FORMATION_TYPES.length];
    run.formationSeq += 1;
    var center = formationCenter(run, type);
    var vp = run.viewport || { width: 390, height: 844 };
    run.pendingFormation = {
      id: 'f' + run.segment + '-' + run.formationSeq,
      type: type, label: FORMATION_LABELS[type],
      x: center.x, y: center.y,
      angle: Math.atan2(run.y - center.y, run.x - center.x),
      radius: type === 'circle'
        ? Math.min(330, Math.max(250, vp.height * 0.4))
        : type === 'escort' ? 105 : type === 'merge' ? 92 : 120,
      timer: 0.9, duration: 0.9
    };
    announce(run, FORMATION_LABELS[type], null,
      type === 'circle' ? 'Te rodean: sal del círculo'
      : type === 'wedge' ? 'Una cuña avanza hacia ti'
      : type === 'escort' ? 'La escolta protege al grande: mata primero a la escolta'
      : 'Mátalos antes de que se fusionen', 1.8);
    run.events.push('formationtelegraph');
  }
  function spawnFormation(run, plan) {
    var count, i, e;
    run.formationsSpawned = (run.formationsSpawned || 0) + 1;
    if (plan.type === 'circle') {
      count = Math.min(11, 8 + run.worldIndex +
        (run.hardDifficulty ? 1 : 0));
      for (i = 0; i < count && run.enemies.length < waveEnemyCap(run); i++) {
        var a = (i / count) * Math.PI * 2 + run.rng() * 0.25;
        e = spawnEnemy(run, i % 3 === 2 ? 'fast' : 'chaser', false, {
          x: plan.x + Math.cos(a) * plan.radius,
          y: plan.y + Math.sin(a) * plan.radius,
          formationId: plan.id, formationType: 'circle',
          formationIndex: i, formationCount: count, formationAngle: a
        });
        addParticles(run, e.x, e.y, '#67e8f9', 4, 90);
      }
    } else if (plan.type === 'wedge') {
      count = 7 + Math.min(3, run.worldIndex) + (run.hardDifficulty ? 1 : 0);
      var dirX = Math.cos(plan.angle), dirY = Math.sin(plan.angle);
      var sideX = -dirY, sideY = dirX;
      var leader = null;
      for (i = 0; i < count && run.enemies.length < waveEnemyCap(run); i++) {
        var row = Math.floor((i + 1) / 2);
        var side = i === 0 ? 0 : (i % 2 ? 1 : -1) * row;
        e = spawnEnemy(run, i % 2 ? 'fast' : 'chaser', false, {
          x: plan.x - dirX * row * 46 + sideX * side * 44,
          y: plan.y - dirY * row * 46 + sideY * side * 44,
          formationId: plan.id, formationType: 'wedge',
          formationRole: i === 0 ? 'leader' : 'member',
          formationIndex: i, formationCount: count,
          formationAngle: plan.angle
        });
        e.formationRow = row; e.formationSide = side;
        if (i === 0) leader = e; else e.formationLeader = leader;
        addParticles(run, e.x, e.y, '#fb923c', 4, 90);
      }
    } else if (plan.type === 'escort') {
      var core = spawnEnemy(run, 'tank', run.worldIndex >= 2 && run.rng() < 0.35, {
        x: plan.x, y: plan.y, hpMult: 1.15,
        formationId: plan.id, formationType: 'escort',
        formationRole: 'core', formationIndex: 0, formationCount: 7
      });
      core.escortCount = 0;
      count = 6 + (run.hardDifficulty ? 1 : 0);
      for (i = 0; i < count && run.enemies.length < waveEnemyCap(run); i++) {
        var ea = (i / count) * Math.PI * 2;
        e = spawnEnemy(run, i % 3 === 2 ? 'fast' : 'chaser', false, {
          x: plan.x + Math.cos(ea) * 82,
          y: plan.y + Math.sin(ea) * 82,
          formationId: plan.id, formationType: 'escort',
          formationRole: 'guard', formationIndex: i + 1,
          formationCount: count + 1, formationAngle: ea
        });
        e.formationCore = core;
        addParticles(run, e.x, e.y, '#fbbf24', 4, 90);
      }
      core.escortCount = count;
    } else { /* merge */
      count = 6 + Math.min(2, run.worldIndex);
      for (i = 0; i < count && run.enemies.length < waveEnemyCap(run); i++) {
        var ma = (i / count) * Math.PI * 2;
        e = spawnEnemy(run, i % 2 ? 'fast' : 'chaser', false, {
          x: plan.x + Math.cos(ma) * 58,
          y: plan.y + Math.sin(ma) * 58,
          radiusMult: 0.72, hpMult: 0.55, xpMult: 0.55,
          formationId: plan.id, formationType: 'merge',
          formationIndex: i, formationCount: count,
          formationAngle: ma, mergeTimer: 7
        });
        addParticles(run, e.x, e.y, '#c084fc', 5, 100);
      }
    }
    run.particles.push({ x: plan.x, y: plan.y, vx: 0, vy: 0,
      life: 0.45, maxLife: 0.45, color: '#e0f2fe',
      size: plan.radius, ring: true });
    run.events.push('formation');
  }
  function formationMembers(run, id) {
    return run.enemies.filter(function (e) {
      return !e.dead && e.formationId === id;
    });
  }
  /* Fusión de pequeños: si quedan 4+ al acabar la cuenta, se juntan
     en un Coloso mayor con la vida que les quedaba, reforzada. */
  function mergeFormation(run, id) {
    var members = formationMembers(run, id).filter(function (e) {
      return e.formationType === 'merge';
    });
    if (!members.length) return;
    if (members.length < 4) {
      members.forEach(function (e) {
        e.formationType = null; e.speed *= 1.18;
        addParticles(run, e.x, e.y, '#c084fc', 4, 110);
      });
      announce(run, '◉ Fusión rota', null, 'Quedaban pocos: se dispersan furiosos', 1.4);
      return;
    }
    var cx = 0, cy = 0, hp = 0, xp = 0;
    members.forEach(function (e) {
      cx += e.x; cy += e.y; hp += Math.max(0, e.hp); xp += e.xp || 0;
      e.dead = true; e.mergedAway = true;
      addParticles(run, e.x, e.y, '#c084fc', 7, 160);
    });
    cx /= members.length; cy /= members.length;
    run.enemies = run.enemies.filter(function (e) { return !e.dead; });
    var merged = spawnEnemy(run, 'tank', false, {
      x: cx, y: cy, radiusMult: 1.28,
      formationId: id, formationType: 'merged',
      formationRole: 'core', formationCount: 1
    });
    merged.hp = merged.maxHp = Math.max(merged.maxHp * 0.72, hp * 1.35);
    merged.damage *= 1.3;
    merged.xp = Math.max(merged.xp, xp);
    merged.formationTimer = 0;
    run.particles.push({ x: cx, y: cy, vx: 0, vy: 0, life: 0.55,
      maxLife: 0.55, color: '#c084fc', size: 120, ring: true });
    run.shake = Math.max(run.shake, 6);
    announce(run, '◉ ¡SE HAN FUSIONADO!', null,
      'Un Coloso mayor: derríbalo', 1.8);
    run.events.push('formationmerge');
  }
  function updateFormations(run, dt) {
    if (run.boss && !run.boss.dead) { run.pendingFormation = null; return; }
    if (run.pendingFormation) {
      run.pendingFormation.timer -= dt;
      if (run.pendingFormation.timer <= 0) {
        var plan = run.pendingFormation;
        run.pendingFormation = null;
        spawnFormation(run, plan);
      }
      return;
    }
    /* Cuenta de fusión y escolta viva, una vez por frame. */
    var mergeIds = {};
    run.enemies.forEach(function (e) {
      if (e.dead) return;
      if (e.formationType === 'merge') {
        e.mergeTimer = Math.max(0, (e.mergeTimer || 0) - dt);
        if (e.mergeTimer <= 0) mergeIds[e.formationId] = true;
      }
      if (e.formationType === 'escort' && e.formationRole === 'core') {
        e.escortCount = run.enemies.filter(function (other) {
          return !other.dead && other.formationId === e.formationId &&
            other.formationRole === 'guard';
        }).length;
      }
    });
    Object.keys(mergeIds).forEach(function (id) { mergeFormation(run, id); });
    run.formationTimer = (run.formationTimer == null ? 15 : run.formationTimer) - dt;
    var miniAlive = run.miniBoss && !run.miniBoss.dead;
    if (run.formationTimer <= 0 && !miniAlive &&
        run.segmentTime > 11 && run.segmentTime < run.bossAt - 7 &&
        run.enemies.length < waveEnemyCap(run) - 12) {
      planFormation(run);
      run.formationTimer = formationInterval(run);
    } else if (run.formationTimer <= 0) {
      run.formationTimer = 2.5; /* reintenta pronto si no cabía */
    }
  }

  function pickType(run) {
    var t = run.segmentTime, r = run.rng();
    var idx = guardianScale(run).index - 1;
    /* Tipos duros antes y con más peso según Guardián y dificultad. */
    var hardCut = run.difficulty === 'nightmare' ? 20 : run.difficulty === 'hard' ? 12 : 0;
    var tankAt = Math.max(26, 48 - idx * 1.5 - hardCut);
    var shooterAt = Math.max(14, 31 - idx * 1.1 - hardCut * 0.7);
    var fastAt = Math.max(6, 14 - idx * 0.5 - hardCut * 0.35);
    var tankW = 0.10 + idx * 0.006 + (run.hardDifficulty ? 0.04 : 0);
    var shooterW = tankW + 0.16 + idx * 0.007 + (run.hardDifficulty ? 0.06 : 0);
    if (t >= tankAt && r < tankW) return 'tank';
    if (t >= shooterAt && r < shooterW) return 'shooter';
    if (t >= fastAt && r < 0.52) return 'fast';
    return 'chaser';
  }

  function updateSpawning(run, dt) {
    /* Respiro entre Guardianes/ciclos: sin oleadas, recoge gemas y corazones. */
    if (run.breatherTimer > 0) return;
    if (!run.bossSpawned && run.segmentTime >= run.bossAt) {
      run.bossSpawned = true;
      spawnBoss(run);
      if (run.mode === 'weekly') {
        announce(run, '☾ ECO · ' +
          (run.bossRevealed ? run.bossDef.name.toUpperCase() : '???') + ' ☾',
          'boss-' + run.segment + '-' + run.cycle + '-' + run.bossDef.id,
          (run.bossRevealed ? run.bossDef.title : 'Un Eco del Vacío') +
            ' · ' + run.world.name, 2.8);
      } else {
        announce(run, '⚠ JEFE · ' + run.bossDef.name.toUpperCase() + ' ⚠',
          'boss-' + run.segment + '-' + run.cycle + '-' + run.bossDef.id,
          run.bossDef.title + ' · ' + run.world.name +
            (run.endless ? ' · Ciclo ' + run.cycle : '') +
            (run.difficulty !== 'normal' ? ' · ' + run.difficultyDef.name.toUpperCase() : ''), 2.8);
      }
      run.events.push('boss');
    }
    if (run.segmentTime >= 10) announce(run, '¡Llegan los Dardos!', 'fast');
    if (run.segmentTime >= 24) announce(run, '¡Escupidores a distancia!', 'shooter');
    if (run.segmentTime >= 40) announce(run, '¡Un Coloso se acerca!', 'tank');
    /* Eco a mitad del descenso (marca ◆ en la barra superior).
       En el semanal no sale: el Eco del Vacío es el jefe final. */
    if (run.mode !== 'weekly' && !run.miniBossSpawned && !run.bossSpawned &&
        run.segmentTime >= run.miniBossAt) {
      var mini = spawnMiniBoss(run);
      if (mini) {
        announce(run, '◆ ECO · ' + mini.name.toUpperCase() + ' ◆', null,
          'Derríbalo para botín: esquirlas, gemas y curación', 2.2);
      }
    }

    var bossActive = run.boss && !run.boss.dead;
    /* Duelo limpio: ni oleadas ni élites externas. Solo puede haber
       enemigos invocados por el propio Guardián. */
    if (bossActive || run.bossDeath) { run.pendingFormation = null; return; }
    updateFormations(run, dt);

    var g = guardianScale(run);
    if (run.openingWavePending) {
      run.openingWavePending = false;
      /* v0.12.0: primera oleada 8 → 11, ya visible por los bordes. */
      var opening = 11 + Math.floor(g.index / 5) + (run.hardDifficulty ? 2 : 0);
      for (var oi = 0; oi < opening && run.enemies.length < waveEnemyCap(run); oi++) {
        var openingType = g.index >= 5 && oi % 3 === 2 ? 'fast' : 'chaser';
        spawnEnemy(run, openingType, false, { insideEdge: true });
      }
      run.spawnTimer = Math.min(run.spawnTimer, 0.55);
    }
    run.spawnTimer -= dt;
    if (run.spawnTimer <= 0 && run.enemies.length < waveEnemyCap(run)) {
      var batch = run.rng() < 0.45 ? 2 : 1;
      if (run.segmentTime > 50) batch = run.rng() < 0.6 ? 3 : 2;
      else if (run.segmentTime > 34) batch = 2;
      else if (run.segmentTime > 18) batch = run.rng() < 0.58 ? 2 : 1;
      if (g.index >= 9 && run.segmentTime > 34) batch += 1;
      if (run.difficulty === 'hard' && run.segmentTime > 34) batch += 1;
      if (run.difficulty === 'nightmare' && run.segmentTime > 20) batch += 1;
      if (run.difficulty === 'nightmare' && run.segmentTime > 42) batch += 1;
      if (run.pressure > 0.55) batch += 1;
      for (var i = 0; i < batch && run.enemies.length < waveEnemyCap(run); i++) {
        spawnEnemy(run, pickType(run), false);
      }
      var diffSpawn = run.difficultyScale ? run.difficultyScale.spawn : 1;
      var earlyPace = run.segmentTime < 16 ? 0.78 : run.segmentTime < 30 ? 0.90 : 1;
      run.spawnTimer = U.spawnInterval(run.segmentTime) * run.world.scale.spawn *
        g.spawn * diffSpawn * earlyPace * (0.85 + run.rng() * 0.3) *
        (1 - run.pressure * 0.35);
    }
    run.eliteTimer -= dt;
    if (run.eliteTimer <= 0) {
      run.eliteTimer = eliteEveryDelay(run);
      if (run.enemies.length < waveEnemyCap(run)) {
        var eliteType = run.segmentTime > 44 && run.rng() < 0.45 ? 'tank'
          : run.rng() < 0.35 ? 'shooter' : run.rng() < 0.5 ? 'fast' : 'chaser';
        spawnEnemy(run, eliteType, true);
        announce(run, '★ ¡ÉLITE! ★', null);
      }
    }
    /* Recicla criaturas muy lejanas al borde: acción y rendimiento sin
       acumular enemigos invisibles que nunca llegan. */
    var vp = run.viewport || { width: 390, height: 844 };
    var recycleDist = Math.hypot(vp.width, vp.height) * 0.62 + 270;
    run.enemies.forEach(function (e) {
      if (e.isBoss || e.isMiniBoss || e.elite || e.summonedByBoss || e.formationType || e.burnTimer > 0 || e.poisonStacks > 0) return;
      if (Math.hypot(e.x - run.x, e.y - run.y) > recycleDist) {
        var pos = edgeSpawnPosition(run, e.radius, false);
        e.x = pos.x; e.y = pos.y; e.vx = 0; e.vy = 0;
      }
    });
  }

  /* Partículas contenidas: menos, más lentas, más pequeñas y más breves
     para que los ataques del jugador no tapen enemigos ni telegrafías.
     Con calidad adaptativa baja se generan menos y el techo baja en
     la misma proporción; los anillos y avisos no pasan por aquí. */
  function addParticles(run, x, y, color, count, speed) {
    var fx = run.fxRng || run.rng;
    var scale = Math.max(0.2, Math.min(1,
      run.particleScale == null ? 1 : run.particleScale));
    var n = Math.max(1, Math.round(count * 0.55 * scale));
    var cap = Math.max(12, Math.floor(CFG.maxParticles * scale));
    for (var i = 0; i < n && run.particles.length < cap; i++) {
      var a = fx() * Math.PI * 2, sp = speed * 0.82 * (0.3 + fx() * 0.8);
      run.particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.26 + fx() * 0.3, maxLife: 0.56, color: color,
        size: 1.6 + fx() * 2.2
      });
    }
  }

  function addDamageNumber(run, x, y, amount, crit, hurt, opts) {
    opts = opts || {};
    /* Fluidez/lectura: números cercanos del mismo tipo se suman en uno
       solo, más grande, en vez de tapar la acción con una nube. */
    if (!opts.label && !opts.heavy) {
      for (var i = run.damageNumbers.length - 1; i >= 0; i--) {
        var n = run.damageNumbers[i];
        if (n.label || n.heavy || n.immune) continue;
        if (!!n.crit === !!crit && !!n.hurt === !!hurt &&
            Math.abs(n.x - x) < 42 && Math.abs(n.y - (y - 14)) < 42 &&
            n.life > 0.3) {
          n.amount = (n.amount || Number(n.text) || 0) + amount;
          n.text = String(Math.round(n.amount));
          n.life = Math.max(n.life, 0.55);
          n.merged = (n.merged || 1) + 1;
          return;
        }
      }
    }
    if (run.damageNumbers.length >= CFG.maxDamageNumbers) run.damageNumbers.shift();
    run.damageNumbers.push({
      x: x + ((run.fxRng || run.rng)() - 0.5) * 18, y: y - 14, vy: opts.heavy ? -58 : -46,
      text: opts.label || String(Math.round(amount)), amount: amount,
      crit: !!crit, hurt: !!hurt, heavy: !!opts.heavy,
      life: opts.heavy ? 0.85 : 0.55
    });
  }

  function dropGem(run, x, y, value) {
    if (run.gems.length >= CFG.maxGems) {
      run.gems[0].value += value;
      return;
    }
    run.gems.push({ x: x, y: y, vx: (run.rng() - 0.5) * 60, vy: (run.rng() - 0.5) * 60, value: value, t: run.rng() * 6 });
  }

  function gainXp(run, amount) {
    /* Hay más criaturas en menos tiempo: cada gema vale un poco menos
       para que la build no se dispare solo por cantidad. En Difícil y
       Pesadilla vale aún menos, como hasta ahora. */
    var diffXp = run.difficultyScale ? run.difficultyScale.xp : 1;
    var weeklyXp = run.weeklyMods ? run.weeklyMods.xpMult : 1;
    run.xp += amount * run.stats.xpMult * run.world.scale.xp * diffXp * weeklyXp * 1.2;
    while (run.xp >= run.xpNext) {
      run.xp -= run.xpNext;
      run.level += 1;
      run.xpNext = U.xpForLevel(run.level);
      run.pendingLevels += 1;
      run.events.push('levelup');
    }
  }

  /* Furia del Hambre: bonus según la vida que te falta. */
  function furyMult(run) {
    var s = run.stats;
    if (!s.furyDamage) return 1;
    var missing = 1 - Math.max(0, Math.min(1, run.hp / s.maxHp));
    return 1 + s.furyDamage * missing;
  }

  function applyBurn(run, e) {
    var s = run.stats;
    if (!s.burnPower || e.dead) return;
    e.burnTimer = Math.max(e.burnTimer || 0, s.burnDuration);
  }

  function applyPoison(run, e, stacks) {
    var s = run.stats;
    if (!s.poisonPower || e.dead) return;
    e.poisonStacks = Math.min(s.poisonMaxStacks,
      (e.poisonStacks || 0) + (stacks || 1));
    e.poisonTimer = 4;
  }

  /* Marca del eclipse de Iona: lo marcado recibe más daño. */
  function applyMark(run, e) {
    var s = run.stats;
    if (!s.markPower || !s.markDuration || e.dead) return;
    e.markTimer = Math.max(e.markTimer || 0, s.markDuration);
    e.markMax = s.markDuration;
  }

  /* Drenaje del Vacío: roba vida con tope por segundo (no inmortal).
     Con Coraza voraz, lo drenado también recarga el escudo. */
  function applyLifesteal(run, actual, e) {
    var s = run.stats;
    if (!s.lifesteal || actual <= 0 || run.hp <= 0) return;
    var rate = s.lifesteal *
      ((e.isBoss || e.elite) ? (s.lifestealEliteMult || 1) : 1);
    var want = actual * rate;
    var room = Math.max(0, (s.lifestealCap || 0) - (run.lifestealUsed || 0));
    var heal = Math.min(want, room, s.maxHp - run.hp);
    if (heal <= 0) return;
    run.lifestealUsed = (run.lifestealUsed || 0) + heal;
    run.hp += heal;
    if (s.fusionCoraza && s.shieldMax > 0) {
      run.shield = Math.min(s.shieldMax, (run.shield || 0) + heal * 0.8);
    }
  }

  function damageEnemy(run, e, amount, crit, opts) {
    opts = opts || {};
    if (e.hp <= 0 || e.fading || e.dead) return 0;
    /* Nada de daño dirigido a enemigos fuera del viewport real. El DoT
       ya aplicado no lleva requireVisible y sigue su lógica. */
    if (opts.requireVisible && !isVisible(run, e)) return 0;
    if (e.isBoss && (e.invulnerableTimer > 0 || e.phaseTransitionTimer > 0)) {
      e.invulnFxCd = Math.max(0, (e.invulnFxCd || 0) - 0.08);
      if (e.invulnFxCd <= 0) {
        e.invulnFxCd = 0.22;
        addParticles(run, e.x, e.y - e.radius * 0.7, '#a5f3fc', 3, 95);
        run.damageNumbers.push({ x: e.x, y: e.y - e.radius - 18, vy: -24,
          text: 'INMUNE', crit: false, hurt: false, immune: true, life: 0.65 });
        if (run.damageNumbers.length > CFG.maxDamageNumbers) run.damageNumbers.shift();
      }
      return 0;
    }
    var s = run.stats;
    if (e.markTimer > 0 && !opts.noMarkBonus) {
      amount *= 1 + (s.markPower || 0);
      if (crit) amount *= 1 + (s.markCritBonus || 0);
    }
    if (!opts.isDot && !opts.noFury) amount *= furyMult(run);
    if (e.isBoss || e.isMiniBoss) amount *= (s.bossDamageMult || 1);
    if (e.isBoss && e.shieldTimer > 0) {
      amount *= 0.1;
      addParticles(run, e.x, e.y - e.radius, '#a5f3fc', 2, 90);
    }
    /* Juicio del Vacío / Ojo crítico 5: ejecutar débiles, herir Guardianes.
       Sinergia de Kael: sus críticos contra Guardianes hieren +25% más. */
    if (crit && s.fusionJuicio && e.isBoss) amount *= 1.35;
    if (crit && s.synergyJuicioKael && e.isBoss) amount *= 1.25;
    if (crit && s.execute > 0 && !e.isBoss && e.hp / e.maxHp <= s.execute) {
      amount = Math.max(amount, e.hp);
      addParticles(run, e.x, e.y, '#fbbf24', 14, 240);
    }
    /* Marca de fase: el daño sobrante no atraviesa el 66% ni el 33%. */
    var phaseThreshold = null;
    if (e.isBoss && !e.twin && !e.clone && (e.phase || 1) < 3) {
      phaseThreshold = e.maxHp * ((e.phase || 1) === 1 ? 2 / 3 : 1 / 3);
      if (e.hp > phaseThreshold) amount = Math.min(amount, e.hp - phaseThreshold);
      else amount = 0;
    }
    /* Escolta: mientras queden 3+ guardias, el grande recibe un 45%
       menos. Se lee en pantalla con su anillo de escudo. */
    if (e.formationType === 'escort' && e.formationRole === 'core' &&
        (e.escortCount || 0) >= 3) {
      amount *= 0.55;
      if (run.rng() < 0.35) {
        addParticles(run, e.x, e.y - e.radius, '#fbbf24', 2, 80);
      }
    }
    var actual = Math.min(amount, e.hp);
    e.hp -= amount;
    run.damageDealt = (run.damageDealt || 0) + actual;
    e.hitFlash = 0.09;
    applyLifesteal(run, actual, e);
    /* Efectos de impacto (quemar/envenenar): solo impactos directos,
       nunca el propio daño con el tiempo ni las zonas. Si el golpe
       mata, no se aplica: morir quemado exige llevarlo de antes. */
    if (!opts.noOnHit && !opts.isDot && e.hp > 0) {
      applyBurn(run, e);
      if (!opts.noPoison) applyPoison(run, e, opts.poisonStacks || 1);
      if (opts.mark) applyMark(run, e);
    }
    if (!opts.silent && amount > 0) addDamageNumber(run, e.x, e.y - e.radius * 0.4, amount, crit, false);
    /* Hitstop ligero en críticos, con enfriamiento para no frenar el
       juego cuando la build crita sin parar. */
    if (crit && actual > 0 && (run.hitstopCd || 0) <= 0 && !e.isBoss) {
      run.hitstopTimer = Math.max(run.hitstopTimer || 0, 0.028);
      run.hitstopCd = 0.55;
    }
    /* Ojo crítico 3/5: los críticos explotan en zona. */
    if (crit && s.critBlast > 0 && !opts.noBlast && run.blastDepth < 3) {
      var br = 52 + s.critBlast * 26;
      run.blastDepth += 1;
      run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.26, maxLife: 0.26,
        color: '#fbbf24', size: br, ring: true });
      run.enemies.slice().forEach(function (other) {
        if (other !== e && !other.dead &&
            U.dist2(e.x, e.y, other.x, other.y) < br * br) {
          damageEnemy(run, other, s.damage * 0.45 * s.critBlast, false, { noBlast: true, noOnHit: true, requireVisible: true });
        }
      });
      run.blastDepth -= 1;
    }
    if (phaseThreshold != null && e.hp <= phaseThreshold + 0.001 && e.hp > 0) {
      startBossPhaseTransition(run, e);
    } else if (e.hp <= 0 && !e.dead) killEnemy(run, e);
    return actual;
  }

  /* Cruce de fase: destello, cartel, breve invulnerabilidad y patrones
     nuevos. Los invocados de la fase anterior desaparecen. */
  function startBossPhaseTransition(run, e) {
    if (!e || e.dead || (e.phase || 1) >= 3 || e.phaseTransitionTimer > 0) return;
    e.phase = (e.phase || 1) + 1;
    e.phaseIndex = e.phase - 1;
    e.phaseTransitionTimer = 0.7;
    e.invulnerableTimer = Math.max(e.invulnerableTimer || 0, 0.7);
    e.phaseFlashTimer = 0.7;
    e.hitFlash = 0.7;
    e.enraged = e.phase === 3;
    e.speed = (e.baseSpeed || e.speed) * (e.phase === 2 ? 1.1 : 1.22);
    e.patternRate = Math.max(0.34, (e.patternRate || 1) * (e.phase === 2 ? 0.86 : 0.78));
    e.signatureCd = Math.min(e.signatureCd || 1, 0.85);
    e.radialCd = Math.min(e.radialCd || 1, 0.8);
    e.summonCd = Math.min(e.summonCd || 1, 1.4);
    e.state = 'chase';
    e.vx = 0; e.vy = 0;
    run.enemies.forEach(function (other) {
      if (!other.isBoss && other.summonedByBoss && !other.dead) {
        addParticles(run, other.x, other.y, e.color, 8, 190);
        other.dead = true;
      }
    });
    run.enemies = run.enemies.filter(function (other) { return !other.dead; });
    run.enemyShots = run.enemyShots.filter(function (shot) { return shot.keepOnPhase; });
    addParticles(run, e.x, e.y, '#ffffff', 28, 300);
    addParticles(run, e.x, e.y, e.color, 34, 340);
    run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.55, maxLife: 0.55,
      color: e.color, size: e.radius * 2.5, ring: true });
    run.shake = Math.max(run.shake, 7);
    run.flash = Math.max(run.flash, 0.1);
    announce(run, e.phase === 2 ? '⚠ FASE II ⚠' : '⚠ FASE III ⚠', null,
      e.phase === 2 ? 'INMUNE mientras cambia de patrón' : 'Furia final · INMUNE un instante', 1.7);
    /* Respiro justo en un duelo largo: un corazón al cambiar de fase. */
    run.hearts.push({ x: e.x, y: e.y, t: 0 });
    run.events.push('bossphase');
  }

  /* Charco aliado (grieta, estela, explosión): daña con el tiempo. */
  function addFriendlyPool(run, kind, x, y, radius, life, dps) {
    if (run.friendlyPools.length > 28) run.friendlyPools.shift();
    run.friendlyPools.push({ kind: kind, x: x, y: y, radius: radius,
      life: life, maxLife: life, dps: dps, tick: 0 });
  }

  function updateFriendlyPools(run, dt) {
    run.friendlyPools = run.friendlyPools.filter(function (pool) {
      pool.life -= dt;
      if (pool.life <= 0) return false;
      pool.tick -= dt;
      if (pool.tick <= 0) {
        pool.tick = 0.25;
        run.enemies.slice().forEach(function (e) {
          if (e.dead || e.fading) return;
          if (U.dist2(pool.x, pool.y, e.x, e.y) < pool.radius * pool.radius) {
            if (pool.kind === 'trail') e.slowTimer = Math.max(e.slowTimer || 0, 0.5);
            if (pool.kind === 'poison') applyPoison(run, e, 1);
            damageEnemy(run, e, pool.dps * 0.25, false,
              { silent: true, noBlast: true, noOnHit: true, isDot: true, requireVisible: true });
          }
        });
      }
      return true;
    });
  }

  /* ---------- Muerte del Guardián en pantalla ----------
     Al caer, primero se le ve morir: se agrieta, colapsa y suelta su luz
     mientras su corte se desvanece y el jugador queda a salvo. Después
     llega la pantalla de victoria (o el siguiente ciclo en infinito).
     Tocar tras el primer segundo salta la animación (skipBossDeath). */
  var BOSS_DEATH_TIME = 2.8;        /* Normal / Difícil / Pesadilla */
  var BOSS_DEATH_TIME_ENDLESS = 1.4; /* breve entre ciclos */

  function startBossDeath(run, e, kind) {
    var duration = kind === 'endless' ? BOSS_DEATH_TIME_ENDLESS : BOSS_DEATH_TIME;
    run.bossDeath = {
      kind: kind, t: 0, duration: duration, bossId: e.def.id,
      name: e.name, color: e.color, x: e.x, y: e.y, radius: e.radius,
      shakeDone: false
    };
    run.deathGhosts.push({
      def: e.def, bossId: e.def.id, twin: false, name: e.name, color: e.color,
      x: e.x, y: e.y, radius: e.radius, wobble: e.wobble,
      t: 0, duration: duration, seed: run.rng() * 1000
    });
    /* Su corte se desvanece con él y los disparos se apagan: estás a salvo. */
    run.enemyShots = [];
    run.hazards = [];
    run.friendlyPools = [];
    run.enemies.forEach(function (other) {
      if (!other.dead && !other.isBoss) other.fading = true;
    });
    run.shake = Math.max(run.shake, 12);
    run.flash = Math.max(run.flash, 0.12);
    run.events.push('bossdeath');
  }

  /* Cierra la animación: victoria (seguir/guardar progreso o fin del
     run) o siguiente ciclo infinito. La recompensa ya quedó calculada una vez. */
  function finishBossDeath(run) {
    if (!run.bossDeath) return;
    var kind = run.bossDeath.kind;
    run.bossDeath = null;
    run.enemies = run.enemies.filter(function (e) { return !e.dead && !e.fading; });
    if (kind === 'endless') {
      var cleared = run.cyclesCleared;
      run.cycle += 1;
      run.segment += 1;
      resetSegment(run, Math.max(34, (run.bossDef.waveSeconds || 65) - 10 * (run.cycle - 1)));
      var reward = run.pendingEndless ? run.pendingEndless.shards : 0;
      announce(run, '★ CICLO ' + cleared + ' COMPLETADO ★', null,
        '+' + reward + ' ✧ · El Guardián regresa más duro: ciclo ' + run.cycle, 2.6);
      run.events.push('endlesscycle');
    } else {
      run.awaitingVictoryChoice = true;
      run.events.push('victorychoice');
    }
  }

  /* Saltar la animación tocando la pantalla (tras el primer segundo). */
  function skipBossDeath(run) {
    if (!run.bossDeath) return false;
    var minTime = run.bossDeath.kind === 'endless' ? 0.5 : 1;
    if (run.bossDeath.t < minTime) return false;
    run.deathGhosts.forEach(function (g) { g.t = Math.max(g.t, g.duration); });
    finishBossDeath(run);
    return true;
  }

  function updateBossDeath(run, dt) {
    var death = run.bossDeath;
    death.t += dt;
    /* Partículas del colapso y luz que se escapa. */
    if (death.t < death.duration * 0.75) {
      addParticles(run, death.x + (run.rng() - 0.5) * death.radius * 1.4,
        death.y + (run.rng() - 0.5) * death.radius * 1.4,
        death.color, 3, 240);
      if (run.rng() < 0.5) {
        addParticles(run, death.x, death.y - death.radius * 0.4, '#fde68a', 1, 60);
      }
    }
    if (!death.shakeDone && death.t > death.duration * 0.32) {
      death.shakeDone = true;
      run.shake = Math.max(run.shake, 9);
      addParticles(run, death.x, death.y, death.color, 46, 380);
      addParticles(run, death.x, death.y, '#ffffff', 18, 300);
      run.particles.push({ x: death.x, y: death.y, vx: 0, vy: 0,
        life: 0.55, maxLife: 0.55, color: death.color,
        size: death.radius * 2.6, ring: true });
      run.events.push('bossburst');
    }
    /* La corte se desvanece flotando hacia arriba. */
    run.enemies.forEach(function (e) {
      if (e.fading) {
        e.fadeAlpha = Math.max(0, 1 - death.t / (death.duration * 0.8));
        e.y -= 26 * dt;
        e.wobble += dt * 3;
      }
    });
    if (death.t >= death.duration) finishBossDeath(run);
  }

  function killEnemy(run, e) {
    e.dead = true;
    run.kills += 1;
    if (e.isMiniBoss) {
      /* Botín claro del mini-jefe: esquirlas, gemas y curación/escudo.
         Nunca Fragmentos del Vacío ◆. */
      run.miniBossKills = (run.miniBossKills || 0) + 1;
      run.miniBossDefeated = true;
      if (run.miniBoss === e) run.miniBoss = null;
      var miniShards = 10 + run.worldIndex * 4 +
        Math.floor(guardianScale(run).index / 2);
      run.bonusShards += miniShards;
      dropGem(run, e.x - 22, e.y, 5);
      dropGem(run, e.x + 22, e.y, 5);
      var healMult = run.weeklyMods ? run.weeklyMods.healMult : 1;
      var healed = Math.min(run.stats.maxHp - run.hp, 14 * healMult);
      run.hp += healed;
      var shieldGain = 0;
      if (run.stats.shieldMax > 0) {
        shieldGain = Math.min(run.stats.shieldMax - (run.shield || 0), 16);
        run.shield = (run.shield || 0) + shieldGain;
      }
      /* Bestiario: en run normal, derrotarlo revela solo su ficha de
         Eco Hundido. En Infinito no cuenta como run normal. */
      if (run.mode === 'run' && e.miniBossId) {
        var ecoSeenKey = e.miniBossId + '@' + run.world.id;
        if (!run.bestiarySeen[ecoSeenKey]) {
          run.bestiarySeen[ecoSeenKey] = true;
          run.pendingBestiary.push({ id: e.miniBossId,
            worldId: run.world.id, sunkEco: true });
        }
      }
      announce(run, '★ ECO DERROTADO ★', null,
        '+' + miniShards + ' ✧ · gemas' +
        (healed > 0.5 ? ' · ♥ +' + Math.round(healed) : '') +
        (shieldGain > 0.5 ? ' · Escudo +' + Math.round(shieldGain) : ''), 2.2);
      run.hitstopTimer = Math.max(run.hitstopTimer || 0, 0.09);
      if (run.pendingMastery) run.pendingMastery.push('miniboss');
      run.events.push('minibosskill');
    }
    if (!e.isBoss && !e.isMiniBoss) {
      /* Bestiario sin spoilers: se registra tipo + mundo de la derrota,
         para revelar solo la variante de ese mundo. */
      var bestiaryId = e.elite ? 'elite' : e.type;
      var seenKey = bestiaryId + '@' + run.world.id;
      if (!run.bestiarySeen[seenKey]) {
        run.bestiarySeen[seenKey] = true;
        run.pendingBestiary.push({ id: bestiaryId, worldId: run.world.id });
      }
    }
    if (e.elite) { run.eliteKills += 1; run.events.push('elitekill'); run.hearts.push({ x: e.x, y: e.y, t: 0 }); }
    addParticles(run, e.x, e.y, e.color, e.isBoss ? 70 : (e.elite ? 30 : 10), e.isBoss ? 320 : 190);
    dropGem(run, e.x, e.y, e.xp);
    /* Filo abisal 5 / Juicio: grieta al matar. */
    if (!e.isBoss && run.stats.riftOnKill > 0 && run.rng() < run.stats.riftOnKill) {
      addFriendlyPool(run, 'rift', e.x, e.y, 74, 2.6, run.stats.damage * 0.9);
      run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.4, maxLife: 0.4,
        color: '#c084fc', size: 74, ring: true });
      run.events.push('rift');
    }
    /* Llama 3 / Veneno 3 / Fiebre del Vacío: contagio al morir. */
    if (!e.isBoss && (e.burnTimer > 0 || e.poisonStacks > 0)) {
      var ks = run.stats;
      if (ks.fusionFiebre && e.burnTimer > 0 && e.poisonStacks > 0) {
        run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.36, maxLife: 0.36,
          color: '#a3e635', size: 104, ring: true });
        run.enemies.slice().forEach(function (other) {
          if (other === e || other.dead) return;
          if (U.dist2(e.x, e.y, other.x, other.y) < 104 * 104) {
            damageEnemy(run, other, ks.damage * 0.8, false,
              { noBlast: true, noOnHit: true, requireVisible: true });
            if (!other.dead) { applyBurn(run, other); applyPoison(run, other, 2); }
          }
        });
        run.events.push('blast');
      } else {
        if (ks.burnSpread && e.burnTimer > 0) {
          run.enemies.slice().forEach(function (other) {
            if (other !== e && !other.dead &&
                U.dist2(e.x, e.y, other.x, other.y) < 120 * 120) {
              applyBurn(run, other);
            }
          });
        }
        if (ks.poisonCloud && e.poisonStacks > 0) {
          addFriendlyPool(run, 'poison', e.x, e.y, 82, 3,
            ks.damage * 0.35);
          run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.4, maxLife: 0.4,
            color: '#4ade80', size: 82, ring: true });
        }
      }
    }
    if (run.stats.blast > 0 && !e.isBoss && run.blastDepth < 3) {
      var radius = (52 + run.stats.blast * 18) * (run.stats.blastRadiusMult || 1);
      var dmg = run.stats.damage * (0.3 + run.stats.blast * 0.22) * (run.stats.blastPowerMult || 1);
      run.blastDepth += 1;
      run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.28, maxLife: 0.28, color: '#fbbf24', size: radius, ring: true });
      run.events.push('blast');
      run.enemies.slice().forEach(function (other) {
        if (other !== e && !other.dead && U.dist2(e.x, e.y, other.x, other.y) < radius * radius) {
          damageEnemy(run, other, dmg, false, { noBlast: true, noOnHit: true, requireVisible: true });
        }
      });
      /* Explosión abisal 3/5: charco persistente (+ cadena en el 5). */
      if (run.stats.blastPool > 0) {
        addFriendlyPool(run, 'blast', e.x, e.y, 54 + run.stats.blastPool * 22,
          2.2 + run.stats.blastPool, run.stats.damage * 0.55);
      }
      if (run.stats.blastChain > 0 && run.rng() < run.stats.blastChain) {
        run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.36, maxLife: 0.36,
          color: '#fb923c', size: radius * 1.5, ring: true });
        run.enemies.slice().forEach(function (other) {
          if (other !== e && !other.dead &&
              U.dist2(e.x, e.y, other.x, other.y) < radius * radius * 2.25) {
            damageEnemy(run, other, dmg * 0.7, false, { noBlast: true, noOnHit: true, requireVisible: true });
          }
        });
      }
      run.blastDepth -= 1;
    }
    if (e.isBoss) {
      run.hitstopTimer = Math.max(run.hitstopTimer || 0, 0.13);
      run.shake = Math.max(run.shake, 10);
      run.events.push('bosskill');
      if (e.twin || e.clone) {
        run.bonusShards += e.clone ? 8 : 15;
        announce(run, e.clone ? '◆ REFLEJO ROTO · +8 ✧ ◆'
          : '★ MITAD DEL ECLIPSE CAÍDA · +15 ✧ ★', null);
        /* La mitad también se ve morir, sin pausar el duelo. */
        run.deathGhosts.push({
          def: e.def, bossId: e.def.id, twin: true, name: e.name, color: e.color,
          x: e.x, y: e.y, radius: e.radius, wobble: e.wobble,
          t: 0, duration: 1.3, seed: run.rng() * 1000
        });
      } else if (run.endless) {
        /* Ciclo completado: recompensa creciente en esquirlas (sin ◆),
           calculada una sola vez. Primero la muerte breve en pantalla;
           al terminar, respiro y siguiente ciclo más duro. */
        var cycleReward = AV.progress.endlessReward(run.worldIndex, run.bossDef, run.cycle) +
          segmentShards(run, true);
        run.cyclesCleared = run.cycle;
        run.pendingEndless = { cycle: run.cycle, shards: cycleReward, bossId: run.bossDef.id };
        run.segmentCredited = true;
        run.boss = null;
        startBossDeath(run, e, 'endless');
      } else if (!run.bossDefeated) {
        /* Primero se ve morir; la pantalla de victoria llega después.
           La recompensa se cobra una sola vez al mostrarla. */
        run.bossDefeated = true;
        run.boss = null;
        startBossDeath(run, e, 'victory');
      }
    }
  }

  /* Daño al Errante. Devuelve qué pasó (bloqueado / escudo / vida) para
     que el contacto de jefe solo consuma su enfriamiento si golpea.
     Contra jefe y mini-jefe el escudo protege, pero no anula: absorbe
     como máximo la mitad del golpe y el resto va a la vida. Sin
     escudo, el golpe entra completo. El daño normal sigue pudiendo
     quedar absorbido entero por el escudo. */
  function hurtPlayer(run, amount, opts) {
    opts = opts || {};
    var blocked = { blocked: true, applied: false, hpDamage: 0, shieldDamage: 0 };
    /* Esquiva e invulnerabilidad claras; durante la muerte del
       Guardián el jugador queda a salvo. */
    if (run.over || run.dashTimer > 0 || (run.dashGraceTimer || 0) > 0 ||
        run.bossDeath) return blocked;
    if (run.invulnerableTimer > 0) return blocked;
    if (run.hurtTimer > 0 && !opts.ignoreHurtTimer) return blocked;
    run.shieldIdle = 0;
    if (!opts.ignoreArmor) {
      amount *= 1 - Math.min(0.6, run.stats.armor || 0);
    }
    var heavy = !!(opts.bossDamage || opts.miniBossDamage || opts.heavy);
    var shieldPierce = opts.shieldPierce != null ? opts.shieldPierce
      : heavy ? 0.5 : 0;
    shieldPierce = Math.max(0, Math.min(1, shieldPierce));
    var absorbed = 0;
    if (run.shield > 0 && amount > 0) {
      absorbed = Math.min(run.shield, amount * (1 - shieldPierce));
      run.shield -= absorbed;
      amount -= absorbed;
      /* Coraza voraz: lo absorbido cura un poco. */
      if (run.stats.fusionCoraza && absorbed > 0) {
        run.hp = Math.min(run.stats.maxHp, run.hp + absorbed * 0.18);
      }
      addParticles(run, run.x, run.y - 14, '#7dd3fc', 7, 130);
      if (absorbed > 0 && run.shield <= 0 &&
          (run.stats.shieldBurst || run.stats.shieldPush)) {
        var burstR = run.stats.shieldPush ? 175 : 150;
        run.particles.push({ x: run.x, y: run.y, vx: 0, vy: 0, life: 0.4, maxLife: 0.4,
          color: '#7dd3fc', size: burstR, ring: true });
        run.enemies.slice().forEach(function (e) {
          if (!e.dead && U.dist2(run.x, run.y, e.x, e.y) < burstR * burstR) {
            var d = Math.hypot(e.x - run.x, e.y - run.y) || 1;
            var push = (run.stats.shieldPush ? 78 : 46) * (e.isBoss ? 0.08 : 1);
            e.x += ((e.x - run.x) / d) * push; e.y += ((e.y - run.y) / d) * push;
            if (run.stats.shieldBurst) {
              damageEnemy(run, e, run.stats.damage * 0.8, false,
                { noBlast: true, noOnHit: true, requireVisible: true });
            }
          }
        });
        run.events.push('shieldburst');
      }
      if (amount <= 0) {
        if (!opts.ignoreHurtTimer) run.hurtTimer = 0.6;
        run.events.push('shieldhit');
        return { blocked: false, applied: absorbed > 0,
          hpDamage: 0, shieldDamage: absorbed };
      }
    }
    run.hp -= amount;
    if (!opts.ignoreHurtTimer) run.hurtTimer = 0.6;
    run.shake = Math.max(run.shake, heavy ? 11 : 6);
    run.flash = Math.max(run.flash || 0, heavy ? 0.38 : 0.25);
    addDamageNumber(run, run.x, run.y - 20, amount, false, true,
      { label: opts.label || null, heavy: heavy });
    addParticles(run, run.x, run.y, '#fb7185', heavy ? 16 : 8,
      heavy ? 220 : 160);
    if (heavy) {
      run.particles.push({ x: run.x, y: run.y, vx: 0, vy: 0, life: 0.34,
        maxLife: 0.34, color: '#f43f5e', size: 58, ring: true });
    }
    run.events.push('hurt');
    var result = { blocked: false, applied: true,
      hpDamage: amount, shieldDamage: absorbed };
    if (run.hp <= 0) {
      /* Segunda Luz: revive una vez con mitad de vida. No funciona
         en el Desafío semanal y ahí tampoco se consume. */
      if (run.secondLight && run.mode !== 'weekly') {
        run.secondLight = false;
        run.secondLightUsed = true;
        run.secondLightRevived = true;
        run.secondLightPendingConsume = true;
        run.hp = Math.max(1, Math.round(run.stats.maxHp / 2));
        run.invulnerableTimer = 2.5;
        run.hurtTimer = 2.5;
        run.enemyShots = [];
        run.enemies.forEach(function (e) {
          if (e.dead || e.isBoss) return;
          var dx = e.x - run.x, dy = e.y - run.y;
          var d = Math.hypot(dx, dy) || 1;
          if (d < 220) { e.x += (dx / d) * 90; e.y += (dy / d) * 90; }
        });
        run.particles.push({ x: run.x, y: run.y, vx: 0, vy: 0, life: 0.7,
          maxLife: 0.7, color: '#fde68a', size: 190, ring: true });
        addParticles(run, run.x, run.y, '#fde68a', 42, 260);
        announce(run, '☀ SEGUNDA LUZ', null,
          'Revives con mitad de vida · la Segunda Luz se ha consumido', 2.6);
        run.events.push('secondlight');
        return result;
      }
      run.hp = 0;
      run.over = true;
      run.cause = 'death';
      addParticles(run, run.x, run.y, run.character.color, 60, 300);
      run.events.push('death');
    }
    return result;
  }

  function nearestEnemies(run, count, fromX, fromY, exclude) {
    /* Guardián y mini-jefe visibles tienen prioridad suave: su distancia
       efectiva cuenta menos, sin ignorar una amenaza pegada a ti. */
    function score(e) {
      var d2 = U.dist2(fromX, fromY, e.x, e.y);
      return (e.isBoss || e.isMiniBoss) ? d2 * 0.18 : d2;
    }
    var sorted = run.enemies.filter(function (e) {
      return !e.dead && e !== exclude && isVisible(run, e);
    })
      .sort(function (a, b) { return score(a) - score(b); });
    return sorted.slice(0, count);
  }

  /* Rayo en cadena desde un enemigo: saltos, bifurcación y aturdimiento. */
  function chainFrom(run, fromEnemy, jumps) {
    var s = run.stats;
    var from = fromEnemy, hitSet = [fromEnemy];
    var branches = [{ from: fromEnemy, left: jumps }];
    if (s.chainFork > 0) branches.push({ from: fromEnemy, left: s.chainFork });
    var any = false;
    branches.forEach(function (branch) {
      var cur = branch.from;
      for (var j = 0; j < branch.left; j++) {
        var next = null, best = 200 * 200;
        run.enemies.forEach(function (o) {
          if (o.dead || o.fading || hitSet.indexOf(o) >= 0 || !isVisible(run, o)) return;
          var d2 = U.dist2(cur.x, cur.y, o.x, o.y);
          if (d2 < best) { best = d2; next = o; }
        });
        if (!next) break;
        if (run.chainLines.length >= 36) run.chainLines.shift();
        run.chainLines.push({ x1: cur.x, y1: cur.y, x2: next.x, y2: next.y, life: 0.12 });
        if (s.stun > 0) {
          next.stunTimer = Math.max(next.stunTimer || 0,
            s.stun * (next.isBoss ? 0.35 : 1));
        }
        damageEnemy(run, next, s.damage * 0.55 * s.chainDamageMult, false, { noBlast: true, requireVisible: true });
        hitSet.push(next);
        cur = next;
        any = true;
      }
    });
    if (any) run.events.push('chain');
  }

  function spawnProjectile(run, x, y, angle, opts) {
    opts = opts || {};
    var s = run.stats;
    var speed = 540 * s.projSpeedMult * (opts.speedMult || 1);
    run.projectiles.push({
      x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      kind: opts.kind || (run.character.id === 'iona' ? 'arrow' : 'capsule'),
      poisonStacks: opts.poisonStacks || 0,
      life: opts.life || 1.15 * (s.projLifeMult || 1),
      radius: opts.radius || 6,
      damageMult: (opts.damageMult || 1) * s.projDamageMult,
      pierce: opts.pierce != null ? opts.pierce : s.pierce,
      split: opts.split != null ? opts.split : s.split,
      homing: opts.homing != null ? opts.homing : s.homing,
      echo: !!opts.echo,
      visual: opts.visual || (s.fusionStorm ? 'tormenta-fragmentos'
        : s.fusionJuicio ? 'juicio-vacio'
        : s.fusionDanza ? 'danza-marea'
        : s.fusionFiebre ? 'fiebre-vacio'
        : s.fusionEcoHambriento ? 'eco-hambriento'
        : s.fusionCorona ? 'corona-detonante'
        : s.fusionCorazon ? 'corazon-eterno'
        : s.fusionCorriente ? 'corriente-abisal'
        : s.fusionHorizonte ? 'horizonte-helado'
        : s.fusionCoraza ? 'coraza-voraz' : null),
      hitSet: []
    });
  }

  /* Brotes espinosos de Sela: brotan cerca, disparan espinas a
     enemigos visibles y, con Raíz, azotan a los cercanos. */
  function updateSprouts(run, dt) {
    var s = run.stats;
    if (!run.sprouts) run.sprouts = [];
    if (!s.sproutMax) { run.sprouts = []; return; }
    run.sproutTimer = (run.sproutTimer == null ? 0.35 : run.sproutTimer) - dt;
    if (run.sprouts.length < s.sproutMax && run.sproutTimer <= 0 &&
        !run.bossDeath && run.breatherTimer <= 0) {
      var angle = run.rng() * Math.PI * 2;
      var dist = 74 + run.rng() * 48;
      var pos = clampToArena(run.x + Math.cos(angle) * dist,
        run.y + Math.sin(angle) * dist, 28);
      run.sprouts.push({ x: pos.x, y: pos.y, life: s.sproutDuration,
        maxLife: s.sproutDuration, fireCd: 0.25, whipCd: 0.8,
        wobble: run.rng() * Math.PI * 2, seed: run.rng() * 1000 });
      addParticles(run, pos.x, pos.y, '#a3e635', 10, 130);
      run.events.push('sprout');
      run.sproutTimer = s.sproutCooldown;
    }
    if (run.sprouts.length >= s.sproutMax) {
      run.sproutTimer = Math.min(run.sproutTimer, 0.25);
    }
    run.sprouts = run.sprouts.filter(function (sp) {
      sp.life -= dt;
      sp.wobble += dt * 3.2;
      if (sp.life <= 0) {
        addParticles(run, sp.x, sp.y, '#65a30d', 7, 110);
        return false;
      }
      if (s.synergySelaHorizonte) {
        run.enemies.forEach(function (e) {
          if (!e.dead && !e.isBoss && isVisible(run, e) &&
              U.dist2(sp.x, sp.y, e.x, e.y) < 112 * 112) {
            e.slowTimer = Math.max(e.slowTimer || 0, 0.3);
          }
        });
      }
      sp.whipCd -= dt;
      if (s.sproutWhip > 0 && sp.whipCd <= 0) {
        var whipped = false;
        run.enemies.slice().forEach(function (e) {
          if (e.dead || !isVisible(run, e) ||
              U.dist2(sp.x, sp.y, e.x, e.y) > 96 * 96) return;
          whipped = true;
          e.slowTimer = Math.max(e.slowTimer || 0, e.isBoss ? 0.25 : 0.65);
          damageEnemy(run, e,
            s.damage * s.sproutDamageMult * 0.5 *
              (1 + (s.sproutWhip - 1) * 0.3),
            false, { noBlast: true, requireVisible: true,
              poisonStacks: s.sproutPoison });
        });
        if (whipped) {
          sp.whipCd = 1.6;
          run.particles.push({ x: sp.x, y: sp.y, vx: 0, vy: 0, life: 0.3,
            maxLife: 0.3, color: '#a3e635', size: 96, ring: true });
          run.events.push('sproutwhip');
        } else sp.whipCd = 0.25;
      }
      sp.fireCd -= dt;
      if (sp.fireCd <= 0) {
        var target = null, best = Infinity;
        run.enemies.forEach(function (e) {
          if (e.dead || e.fading || !isVisible(run, e)) return;
          var d2 = U.dist2(sp.x, sp.y, e.x, e.y);
          var range = s.sproutRange + e.radius;
          if (d2 > range * range) return;
          var score = (e.isBoss || e.isMiniBoss) ? d2 * 0.18 : d2;
          if (score < best) { best = score; target = e; }
        });
        if (target) {
          sp.fireCd = 0.8;
          spawnProjectile(run, sp.x, sp.y - 18,
            Math.atan2(target.y - sp.y, target.x - sp.x), {
              kind: 'thorn', visual: 'espina-sela',
              damageMult: s.sproutDamageMult,
              pierce: 0, split: 0, homing: 0, radius: 5,
              speedMult: 0.86, life: 0.95,
              poisonStacks: s.sproutPoison
            });
          run.events.push('sproutshoot');
        } else sp.fireCd = 0.16;
      }
      return true;
    });
  }

  function updateCombat(run, dt) {
    var s = run.stats;
    run.fireTimer -= dt;
    run.chainTimer -= dt;
    if (run.fireTimer <= 0) {
      var targets = nearestEnemies(run, s.projectiles, run.x, run.y, null);
      if (targets.length) {
        var rateMult = (run.echoBoostTimer > 0 ? 1.25 : 1) *
          (s.furyHaste && run.hp < s.maxHp * 0.5 ? 1.18 : 1);
        run.fireTimer = 1 / (s.fireRate * rateMult);
        run.volleyCount += 1;
        var shots = s.projectiles;
        /* Cadencia voraz 3/5: ráfaga periódica. */
        if (s.burstEvery > 0 && run.volleyCount % s.burstEvery === 0) {
          shots += s.burstShots;
          run.events.push('burst');
        }
        for (var i = 0; i < shots; i++) {
          var target = targets[Math.min(i, targets.length - 1)];
          var ang = Math.atan2(target.y - run.y, target.x - run.x);
          if (i >= targets.length) ang += (i - targets.length + 1) * 0.16 * (i % 2 ? 1 : -1);
          spawnProjectile(run, run.x, run.y - 6, ang,
            run.character.id === 'iona' ? { kind: 'arrow' } : null);
        }
        /* Danza de la Marea: disparar recarga la esquiva. */
        if (s.fusionDanza && run.dashRecharge > 0) {
          run.dashRecharge = Math.max(0, run.dashRecharge - 0.12);
        }
        run.events.push('shoot');
      } else {
        run.fireTimer = 0.08;
      }
    }

    var spawned = [];
    run.projectiles = run.projectiles.filter(function (p) {
      /* Proyectil extra 3+: busca enemigos. */
      if (p.homing > 0) {
        var near = nearestEnemies(run, 1, p.x, p.y, null)[0];
        if (near && p.hitSet.indexOf(near) < 0) {
          var want = Math.atan2(near.y - p.y, near.x - p.x);
          var cur = Math.atan2(p.vy, p.vx);
          var diff = want - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          var turn = Math.max(-p.homing * dt, Math.min(p.homing * dt, diff));
          var spd = Math.hypot(p.vx, p.vy);
          p.vx = Math.cos(cur + turn) * spd;
          p.vy = Math.sin(cur + turn) * spd;
        }
      }
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) return false;
      for (var i = 0; i < run.enemies.length; i++) {
        var e = run.enemies[i];
        if (e.dead || e.fading || p.hitSet.indexOf(e) >= 0 || !isVisible(run, e)) continue;
        var rr = e.radius + p.radius;
        if (U.dist2(p.x, p.y, e.x, e.y) < rr * rr) {
          var crit = run.rng() < s.critChance;
          var dmg = s.damage * p.damageMult * (crit ? s.critMult : 1) *
            (0.9 + run.rng() * 0.2);
          var echoOpts = p.echo && !s.echoEffects ? { noOnHit: true } : {};
          damageEnemy(run, e, dmg, crit, Object.assign({}, echoOpts, {
            requireVisible: true, mark: p.kind === 'arrow',
            poisonStacks: p.poisonStacks || undefined
          }));
          addParticles(run, p.x, p.y, p.echo ? '#c4b5fd' : run.character.color, 3, 120);
          /* Eco hambriento: matar con un eco da un impulso breve. */
          if (p.echo && e.dead && s.fusionEcoHambriento) {
            run.echoBoostTimer = 2.5;
            run.events.push('danza');
          }
          /* Eco espectral: el disparo se repite más débil (el eco nunca
             genera otro eco). A poca vida, Eco hambriento lo refuerza. */
          if (!p.echo && s.echoChance > 0) {
            var lowHp = 1 - Math.max(0, Math.min(1, run.hp / s.maxHp));
            var echoChance = s.echoChance +
              (s.fusionEcoHambriento ? lowHp * 0.25 : 0);
            if (run.rng() < echoChance) {
              var echoDmg = s.echoDamage *
                (s.fusionEcoHambriento ? 1 + lowHp * 0.5 : 1);
              spawned.push({ x: p.x, y: p.y,
                angle: Math.atan2(p.vy, p.vx), echo: true, kind: p.kind,
                poisonStacks: p.poisonStacks,
                damageMult: echoDmg });
            }
          }
          /* Rayo en cadena; con Tormenta de Fragmentos, en cada impacto.
             El eco solo encadena con su hito de nivel 3. */
          if ((!p.echo || s.echoEffects) && s.fusionStorm) {
            chainFrom(run, e, 2);
          } else if ((!p.echo || s.echoEffects) &&
              s.chain > 0 && run.chainTimer <= 0) {
            run.chainTimer = 0.35;
            chainFrom(run, e, s.chain);
          }
          /* Proyectil extra 5: se divide en dos al impactar. */
          if (p.split > 0) {
            var baseAng = Math.atan2(p.vy, p.vx);
            for (var k = 0; k < p.split; k++) {
              spawned.push({ x: p.x, y: p.y, kind: p.kind,
                poisonStacks: p.poisonStacks,
                angle: baseAng + (k === 0 ? -0.55 : 0.55) });
            }
          }
          p.hitSet.push(e);
          if (p.pierce > 0) { p.pierce -= 1; return true; }
          return false;
        }
      }
      return true;
    });
    spawned.forEach(function (sp) {
      spawnProjectile(run, sp.x, sp.y, sp.angle,
        { damageMult: sp.damageMult != null ? sp.damageMult : 0.5,
          kind: sp.kind, poisonStacks: sp.poisonStacks,
          pierce: 0, split: 0, life: sp.kind === 'arrow' ? 1.15 : 0.7,
          radius: 5, echo: !!sp.echo });
    });

    if (s.blades > 0) {
      run.bladeAngle += dt * 2.6 * s.bladeSpeed;
      for (var b = 0; b < s.blades; b++) {
        var ba = run.bladeAngle + (b / s.blades) * Math.PI * 2;
        var bx = run.x + Math.cos(ba) * 78, by = run.y + Math.sin(ba) * 78;
        run.enemies.forEach(function (e) {
          if (e.dead || e.bladeCd > 0) return;
          var rr = e.radius + 17 * s.bladeSize;
          if (U.dist2(bx, by, e.x, e.y) < rr * rr) {
            e.bladeCd = 0.45;
            damageEnemy(run, e, s.damage * 0.8 * s.bladeDamageMult, false, { requireVisible: true });
            addParticles(run, bx, by, '#a78bfa', 4, 140);
          }
        });
      }
      /* Corona Detonante: las cuchillas detonan periódicamente. */
      if (s.fusionCorona) {
        run.coronaTimer -= dt;
        if (run.coronaTimer <= 0) {
          run.coronaTimer = 2.4;
          for (var c = 0; c < s.blades; c++) {
            var ca = run.bladeAngle + (c / s.blades) * Math.PI * 2;
            var cx = run.x + Math.cos(ca) * 78, cy = run.y + Math.sin(ca) * 78;
            run.particles.push({ x: cx, y: cy, vx: 0, vy: 0, life: 0.32, maxLife: 0.32,
              color: '#fb923c', size: 76, ring: true });
            run.enemies.slice().forEach(function (e) {
              if (!e.dead && U.dist2(cx, cy, e.x, e.y) < 76 * 76) {
                damageEnemy(run, e, s.damage * 0.9, false, { noBlast: true, noOnHit: true, requireVisible: true });
              }
            });
          }
          run.events.push('corona');
        }
      }
    }

    run.enemyShots = run.enemyShots.filter(function (p) {
      if (p.curve) {
        var spd = Math.hypot(p.vx, p.vy) || 1;
        var ang = Math.atan2(p.vy, p.vx) + p.curve * dt;
        p.vx = Math.cos(ang) * spd; p.vy = Math.sin(ang) * spd;
      }
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) return false;
      var rr = 15 + p.radius;
      if (U.dist2(p.x, p.y, run.x, run.y) < rr * rr) {
        hurtPlayer(run, p.damage, {
          bossDamage: !!p.bossDamage,
          miniBossDamage: !!p.miniBossDamage
        });
        if (p.kind === 'anchor' && p.source && !p.source.dead &&
            run.dashTimer <= 0) {
          var adx = p.source.x - run.x, ady = p.source.y - run.y;
          var ad = Math.hypot(adx, ady) || 1;
          run.x += (adx / ad) * 58; run.y += (ady / ad) * 58;
          run.slowTimer = Math.max(run.slowTimer, 0.8);
          run.events.push('anchor');
        }
        return false;
      }
      return true;
    });
  }

  function hasPattern(e, name) { return e.patterns.indexOf(name) >= 0; }

  function addHazard(run, kind, x, y, radius, delay, life, opts) {
    opts = opts || {};
    var pos = clampToArena(x, y, Math.min(radius * 0.5, 90));
    var hazard = { kind: kind, x: pos.x, y: pos.y, radius: radius,
      delay: delay, life: life, t: 0, tick: 0, hitDone: false,
      damage: opts.damage || 0, color: opts.color || null,
      angle: opts.angle || 0, sweep: opts.sweep || 0,
      length: opts.length || 620, width: opts.width || 34,
      speed: opts.speed || 260, source: opts.source || null,
      bossDamage: !!(opts.source && opts.source.isBoss),
      miniBossDamage: !!(opts.source && opts.source.isMiniBoss),
      phase: opts.phase || 1, signature: opts.signature || null };
    run.hazards.push(hazard);
    if (run.hazards.length > 42) run.hazards.splice(0, run.hazards.length - 42);
    return hazard;
  }

  function bossShot(run, e, angle, speed, damageMult, opts) {
    opts = opts || {};
    run.enemyShots.push({
      x: e.x, y: e.y,
      vx: Math.cos(angle) * speed * (e.shotSpeed || 1),
      vy: Math.sin(angle) * speed * (e.shotSpeed || 1),
      life: opts.life || 3.4, radius: opts.radius || 8,
      damage: e.shotDamage * (damageMult || 1),
      bossDamage: !!e.isBoss, miniBossDamage: !!e.isMiniBoss, source: e,
      kind: opts.kind || 'orb', color: opts.color || e.color,
      curve: opts.curve || 0, homing: opts.homing || 0,
      signature: e.signature || null
    });
  }

  function summonedCount(run) {
    return run.enemies.filter(function (other) {
      return !other.isBoss && other.summonedByBoss && !other.dead;
    }).length;
  }

  function summonCap(run, e) {
    var cap = run.difficulty === 'nightmare' ? 8 : run.difficulty === 'hard' ? 6 : 4;
    if (e.def && e.def.final) cap += 2;
    if ((e.phase || 1) === 3) cap += 1;
    return cap;
  }

  function summonBossMinions(run, e, typeId, count, opts) {
    opts = opts || {};
    var spawned = 0;
    for (var i = 0; i < count; i++) {
      if (summonedCount(run) >= summonCap(run, e)) break;
      if (run.enemies.length >= CFG.maxEnemies) break;
      var angle = (i / Math.max(1, count)) * Math.PI * 2 + run.rng() * 0.7;
      var dist = e.radius + 72 + run.rng() * 54;
      var minion = spawnEnemy(run, typeId || 'chaser', !!opts.elite, {
        x: e.x + Math.cos(angle) * dist,
        y: e.y + Math.sin(angle) * dist,
        summonedByBoss: true, summonedPhase: e.phase || 1,
        radiusMult: opts.radiusMult || 1,
        hpMult: opts.hpMult || 0.82,
        speedMult: opts.speedMult || 1.04,
        damageMult: 0.5
      });
      minion.color = e.color;
      if (e.isMiniBoss) minion.bossId = e.miniBossId;
      spawned += 1;
    }
    if (spawned) run.events.push('summon');
    return spawned;
  }

  function bossRadial(run, e, count, speed, damageMult, kind) {
    var offset = run.rng() * Math.PI * 2;
    for (var i = 0; i < count; i++) {
      bossShot(run, e, offset + (i / count) * Math.PI * 2,
        speed || 198, damageMult || 1, { kind: kind || 'orb' });
    }
    run.events.push('bossradial');
  }

  function bossArc(run, e, centerAngle, count, spread, speed, damageMult, kind) {
    for (var i = 0; i < count; i++) {
      var t = count === 1 ? 0 : i / (count - 1) - 0.5;
      bossShot(run, e, centerAngle + t * spread, speed, damageMult,
        { kind: kind || 'orb', radius: kind === 'wave' ? 11 : 8 });
    }
  }

  function bossBeam(run, e, angle, sweep, delay, life, width) {
    addHazard(run, 'beam', e.x, e.y, 0, delay, life, {
      source: e, angle: angle, sweep: sweep, length: 680,
      width: width || 34, damage: e.shotDamage * 1.15,
      color: e.color, phase: e.phase || 1, signature: e.signature
    });
    run.events.push('bosstelegraph');
  }

  function bossRing(run, e, x, y, speed, damageMult, kind) {
    addHazard(run, kind || 'ring', x, y, 24, 0.32, 2.4, {
      source: e, speed: speed || 255, width: 34,
      damage: e.shotDamage * (damageMult || 1.05),
      color: e.color, phase: e.phase || 1, signature: e.signature
    });
  }

  function bossGround(run, e, kind, x, y, radius, delay, life, damageMult) {
    addHazard(run, kind, x, y, radius, delay, life, {
      source: e, damage: e.shotDamage * (damageMult || 1.05),
      color: e.color, phase: e.phase || 1, signature: e.signature
    });
  }

  /* Ataque firma de cada Guardián. Piezas reutilizables (rayo, anillo,
     zona, invocación con tope, proyectiles con curva), pero cada uno
     se reconoce por su nombre/silueta y cambia en Fase II y III. */
  function bossSignature(run, e, dx, dy, d) {
    var phase = e.phase || 1;
    var angle = Math.atan2(dy, dx);
    var hardBonus = run.difficulty === 'nightmare' ? 2 : run.difficulty === 'hard' ? 1 : 0;
    e.signatureCount = (e.signatureCount || 0) + 1;
    run.events.push('bosssignature:' + e.signature);
    switch (e.signature) {
      case 'faro-sal':
        bossBeam(run, e, angle - 0.55, phase === 3 ? 1.35 : phase === 2 ? 1.1 : 0.85,
          0.62, phase === 3 ? 1.25 : 1.05, 36);
        for (var s = 0; s < 2 + phase + hardBonus; s++) {
          bossGround(run, e, 'spike', run.x + (run.rng() - 0.5) * 330,
            run.y + (run.rng() - 0.5) * 330, 72, 0.85, 0.12, 1.05);
        }
        break;
      case 'ancla-tripulacion':
        bossShot(run, e, angle, 330, 1.35, { kind: 'anchor', radius: 13, life: 2.2 });
        summonBossMinions(run, e, 'fast', 2 + phase + hardBonus, { hpMult: 0.72 });
        if (phase >= 2) bossArc(run, e, angle, 3 + phase, 0.72, 205, 0.9, 'wave');
        break;
      case 'mordida-olas':
        e.state = 'telegraph'; e.stateTimer = phase === 3 ? 0.42 : 0.52;
        e.chargeX = dx / d; e.chargeY = dy / d; e.signatureCharge = true;
        bossArc(run, e, angle, 3 + phase * 2 + hardBonus, 1.15, 215, 0.92, 'wave');
        if (phase >= 2) bossRing(run, e, e.x, e.y, 235, 0.95, 'wave-ring');
        run.events.push('bosstelegraph');
        break;
      case 'succion-anillos':
        e.suctionTimer = phase === 3 ? 2.1 : 1.65;
        bossRing(run, e, e.x, e.y, 245, 1.08, 'void-ring');
        if (phase >= 2) bossRing(run, e, run.x, run.y, 285, 0.95, 'void-ring');
        if (phase >= 3) summonBossMinions(run, e, 'fast', 2, { hpMult: 0.7 });
        break;
      case 'nubes-esporas':
        for (var p = 0; p < 2 + phase + hardBonus; p++) {
          bossGround(run, e, 'spore', run.x + (run.rng() - 0.5) * 390,
            run.y + (run.rng() - 0.5) * 390, 92, 0.72, 4.4, 0.72);
        }
        summonBossMinions(run, e, 'chaser', 1 + phase, { hpMult: 0.78, radiusMult: 0.9 });
        break;
      case 'raices-cuernos':
        for (var r = 1; r <= 3 + phase; r++) {
          var t = r / (4 + phase);
          bossGround(run, e, 'root', e.x + dx * t, e.y + dy * t,
            76, 0.48 + r * 0.1, 1.15, 1.02);
        }
        e.state = 'telegraph'; e.stateTimer = phase === 3 ? 0.4 : 0.5;
        e.chargeX = dx / d; e.chargeY = dy / d; e.signatureCharge = true;
        run.events.push('bosstelegraph');
        break;
      case 'petalos-arannas':
        for (var v = 0; v < 4 + phase * 2 + hardBonus; v++) {
          var va = angle + (v / (4 + phase * 2)) * Math.PI * 2;
          bossShot(run, e, va, 218, 0.92,
            { kind: 'petal', radius: 8, curve: (v % 2 ? -1 : 1) * (1.25 + phase * 0.22), life: 3.2 });
        }
        summonBossMinions(run, e, 'fast', 1 + phase, { hpMult: 0.62, radiusMult: 0.72, speedMult: 1.18 });
        break;
      case 'muros-semillas':
        for (var m = -2; m <= 2; m++) {
          var ma = angle + m * 0.34;
          bossGround(run, e, 'root', run.x + Math.cos(ma) * 150,
            run.y + Math.sin(ma) * 150, 82, 0.68, 2.6, 0.9);
        }
        for (var seed = 0; seed < 2 + phase + hardBonus; seed++) {
          bossGround(run, e, 'seed', run.x + (run.rng() - 0.5) * 360,
            run.y + (run.rng() - 0.5) * 360, 88, 1.05, 0.12, 1.18);
        }
        if (phase >= 2) summonBossMinions(run, e, 'chaser', 2, { hpMult: 0.8 });
        break;
      case 'rayos-refractados':
        bossBeam(run, e, angle, phase === 3 ? -0.75 : -0.45, 0.58, 0.95, 30);
        bossBeam(run, e, angle + 0.72, phase >= 2 ? 0.62 : 0.35, 0.72, 0.9, 26);
        if (phase >= 3) bossBeam(run, e, angle - 0.72, -0.62, 0.86, 0.9, 26);
        for (var c = 0; c < 2 + phase; c++) {
          bossGround(run, e, 'shard', run.x + (run.rng() - 0.5) * 340,
            run.y + (run.rng() - 0.5) * 340, 84, 0.95, 0.12, 1.05);
        }
        break;
      case 'clon-tajos': {
        var hasClone = run.enemies.some(function (other) {
          return other.clone && !other.dead;
        });
        if (!hasClone && phase >= 1) spawnBoss(run, { clone: true });
        addParticles(run, e.x, e.y, e.color, 18, 210);
        var ta = run.rng() * Math.PI * 2;
        var tp = clampToArena(run.x + Math.cos(ta) * (phase === 3 ? 185 : 225),
          run.y + Math.sin(ta) * (phase === 3 ? 185 : 225), e.radius + 18);
        e.x = tp.x; e.y = tp.y;
        var ndx = run.x - e.x, ndy = run.y - e.y, nd = Math.hypot(ndx, ndy) || 1;
        e.state = 'telegraph'; e.stateTimer = phase === 3 ? 0.36 : 0.46;
        e.chargeX = ndx / nd; e.chargeY = ndy / nd; e.signatureCharge = true;
        bossArc(run, e, Math.atan2(ndy, ndx), 2 + phase, 0.58, 245, 0.9, 'petal');
        run.events.push('teleport');
        run.events.push('bosstelegraph');
        break;
      }
      case 'pilares-geometria':
        for (var gx = -1; gx <= 1; gx++) {
          for (var gy = -1; gy <= 1; gy++) {
            if (phase === 1 && gx !== 0 && gy !== 0) continue;
            bossGround(run, e, 'pillar', run.x + gx * 165, run.y + gy * 165,
              78, 0.82 + Math.abs(gx + gy) * 0.08, 0.16, 1.12);
          }
        }
        if (phase >= 2) bossRadial(run, e, 10 + phase * 3 + hardBonus * 2, 205, 0.88, 'shard-shot');
        break;
      case 'corte-fragmentos':
        summonBossMinions(run, e, 'shooter', 1 + phase + hardBonus, { hpMult: 0.72 });
        for (var f = 0; f < 3 + phase * 2 + hardBonus; f++) {
          bossGround(run, e, 'shard', run.x + (run.rng() - 0.5) * 430,
            run.y + (run.rng() - 0.5) * 430, 86, 0.92, 0.12, 1.08);
        }
        if (phase >= 2) bossRadial(run, e, 12 + phase * 3, 218, 0.9, 'shard-shot');
        break;
      case 'martillo-yunque':
        for (var hy = 1; hy <= 3 + phase; hy++) {
          var ht = hy / (4 + phase);
          bossGround(run, e, 'ember', e.x + dx * ht, e.y + dy * ht,
            80, 0.5 + hy * 0.1, 0.12, 1.08);
        }
        if (phase >= 2) bossRing(run, e, e.x, e.y, 248, 0.98, 'ring');
        if (phase >= 3) {
          e.state = 'telegraph'; e.stateTimer = 0.42;
          e.chargeX = dx / d; e.chargeY = dy / d; e.signatureCharge = true;
          run.events.push('bosstelegraph');
        }
        break;
      case 'fuelle-brasas':
        bossArc(run, e, angle, 5 + phase * 2 + hardBonus, 1.1, 222, 0.92, 'sun-shot');
        for (var fb = 0; fb < 2 + phase; fb++) {
          bossGround(run, e, 'ember', run.x + (run.rng() - 0.5) * 380,
            run.y + (run.rng() - 0.5) * 380, 86, 0.95, 0.12, 1.05);
        }
        if (phase >= 2) bossBeam(run, e, angle - 0.45, 0.9, 0.6, 0.95, 30);
        break;
      case 'colada-metal':
        for (var cm = 0; cm < 3 + phase + hardBonus; cm++) {
          bossGround(run, e, 'ember', run.x + (run.rng() - 0.5) * 430,
            run.y + (run.rng() - 0.5) * 430, 90, 1.0, 0.12, 1.14);
        }
        summonBossMinions(run, e, 'chaser', 1 + phase, { hpMult: 0.74 });
        if (phase >= 3) bossRadial(run, e, 14, 210, 0.9, 'sun-shot');
        break;
      case 'forja-eterna':
        for (var fe = 0; fe < 4 + phase * 2 + hardBonus; fe++) {
          bossGround(run, e, 'ember', run.x + (run.rng() - 0.5) * 460,
            run.y + (run.rng() - 0.5) * 460, 88, 0.92, 0.12, 1.1);
        }
        bossRing(run, e, e.x, e.y, 255, 1.05, 'ring');
        if (phase >= 2) bossBeam(run, e, angle - 0.5, 1.0, 0.6, 1.0, 32);
        if (phase >= 3) summonBossMinions(run, e, 'fast', 2, { hpMult: 0.68 });
        break;
      case 'campanas-vacio':
        bossRing(run, e, e.x, e.y, 248, 1.05, 'void-ring');
        if (phase >= 2) bossRing(run, e, run.x, run.y, 292, 0.95, 'void-ring');
        addParticles(run, e.x, e.y, e.color, 20, 220);
        var ha = run.rng() * Math.PI * 2;
        var hp2 = clampToArena(run.x + Math.cos(ha) * 230,
          run.y + Math.sin(ha) * 230, e.radius + 18);
        e.x = hp2.x; e.y = hp2.y;
        if (phase >= 3) bossBeam(run, e, Math.atan2(run.y - e.y, run.x - e.x), 0.55, 0.55, 0.9, 32);
        run.events.push('teleport');
        break;
      case 'sol-luna':
        if (e.signatureCount % 2 === 1) {
          bossRadial(run, e, 12 + phase * 4 + hardBonus * 2, 214, 0.95, 'sun-shot');
        } else {
          for (var l = 0; l < 5 + phase * 2; l++) {
            bossShot(run, e, angle + (l - 2) * 0.28, 232, 0.95,
              { kind: 'moon-shot', radius: 9, curve: (l % 2 ? -1 : 1) * 1.35, life: 3.2 });
          }
        }
        if (phase >= 2) {
          bossBeam(run, e, angle + 0.62, -0.5, 0.66, 0.85, 27);
          bossBeam(run, e, angle - 0.62, 0.5, 0.66, 0.85, 27);
        }
        break;
      case 'cadenas-meteoros':
        bossGround(run, e, 'cage', run.x, run.y, phase === 3 ? 118 : 104, 0.72, 2.7, 0.82);
        for (var mt = 0; mt < 3 + phase + hardBonus; mt++) {
          bossGround(run, e, 'meteor', run.x + (run.rng() - 0.5) * 430,
            run.y + (run.rng() - 0.5) * 430, 92, 1.08, 0.14, 1.22);
        }
        if (phase >= 2) bossShot(run, e, angle, 315, 1.18, { kind: 'anchor', radius: 12, life: 2.1 });
        break;
      case 'horizonte-negro':
        addHazard(run, 'well', run.x + (run.rng() - 0.5) * 150,
          run.y + (run.rng() - 0.5) * 150, phase === 3 ? 430 : 370, 0.55, 3.1, {
            source: e, damage: e.shotDamage, color: e.color,
            phase: phase, signature: e.signature
          });
        bossRing(run, e, e.x, e.y, 252, 1.08, 'void-ring');
        if (phase >= 2) bossRing(run, e, run.x, run.y, 300, 0.98, 'void-ring');
        if (phase >= 3) {
          bossBeam(run, e, angle - 0.5, 1.0, 0.6, 1.0, 34);
          summonBossMinions(run, e, 'fast', 2, { hpMult: 0.68 });
        }
        break;
      /* ---- Ecos del Vacío (Desafío semanal) ---- */
      case 'campanada-sumergida':
        bossRing(run, e, e.x, e.y, 238, 1.0, 'wave-ring');
        if (phase >= 2) bossRing(run, e, e.x, e.y, 292, 0.92, 'wave-ring');
        for (var cb = 0; cb < 1 + phase; cb++) {
          bossGround(run, e, 'spore', run.x + (run.rng() - 0.5) * 360,
            run.y + (run.rng() - 0.5) * 360, 88, 0.72, 3.6, 0.68);
        }
        break;
      case 'rutas-borradas':
        bossBeam(run, e, angle - 0.62, 0.62, 0.6, 0.9, 27);
        bossBeam(run, e, angle + 0.62, -0.62, 0.6, 0.9, 27);
        if (phase >= 2) bossBeam(run, e, angle, phase === 3 ? 0.8 : -0.8, 0.78, 0.9, 27);
        for (var rp = -1; rp <= 1; rp++) {
          bossGround(run, e, 'pillar', run.x + rp * 150, run.y,
            74, 0.85, 0.16, 1.05);
          if (phase >= 3) {
            bossGround(run, e, 'pillar', run.x, run.y + rp * 150,
              74, 0.95, 0.16, 1.05);
          }
        }
        break;
      case 'siembra-de-dientes':
        for (var sd = 0; sd < 3 + phase + hardBonus; sd++) {
          bossGround(run, e, 'seed', run.x + (run.rng() - 0.5) * 400,
            run.y + (run.rng() - 0.5) * 400, 84, 1.0, 0.12, 1.12);
        }
        summonBossMinions(run, e, 'chaser', 1 + phase,
          { hpMult: 0.66, radiusMult: 0.8, speedMult: 1.1 });
        if (phase >= 3) bossArc(run, e, angle, 7, 1.0, 212, 0.9, 'petal');
        break;
      case 'hora-rota':
        bossRadial(run, e, 10 + phase * 3, 202, 0.92, 'orb');
        bossBeam(run, e, angle - 0.9, phase === 3 ? 1.8 : 1.25, 0.62, 1.0, 29);
        if (phase >= 2) {
          bossShot(run, e, angle, 300, 1.15, { kind: 'moon-shot', radius: 10, curve: 1.1, life: 3.0 });
          bossShot(run, e, angle, 300, 1.15, { kind: 'sun-shot', radius: 10, curve: -1.1, life: 3.0 });
        }
        break;
      case 'velo-de-humo':
        addParticles(run, e.x, e.y, e.color, 24, 230);
        var va2 = run.rng() * Math.PI * 2;
        var vp2 = clampToArena(run.x + Math.cos(va2) * 215,
          run.y + Math.sin(va2) * 215, e.radius + 18);
        e.x = vp2.x; e.y = vp2.y;
        var vdx = run.x - e.x, vdy = run.y - e.y;
        bossArc(run, e, Math.atan2(vdy, vdx), 5 + phase * 2, 1.05, 228, 0.92, 'petal');
        if (phase >= 3) bossRadial(run, e, 12, 200, 0.88, 'orb');
        run.events.push('teleport');
        break;
      case 'arpon-de-marea':
        bossShot(run, e, angle, 345, 1.3, { kind: 'anchor', radius: 13, life: 2.1 });
        bossArc(run, e, angle, 3 + phase * 2, 0.95, 212, 0.9, 'wave');
        e.state = 'telegraph'; e.stateTimer = phase === 3 ? 0.4 : 0.5;
        e.chargeX = dx / d; e.chargeY = dy / d; e.signatureCharge = true;
        run.events.push('bosstelegraph');
        break;
      case 'lluvia-de-vidrio':
        for (var vg = 0; vg < 4 + phase * 2 + hardBonus; vg++) {
          bossGround(run, e, 'shard', run.x + (run.rng() - 0.5) * 440,
            run.y + (run.rng() - 0.5) * 440, 82, 0.9, 0.12, 1.05);
        }
        bossArc(run, e, angle, 4 + phase, 0.7, 238, 0.92, 'shard-shot');
        if (phase >= 2 && e.shieldTimer <= 0) {
          e.shieldTimer = 2.2;
          announce(run, '¡ESCUDO DE ESPEJO!', null, 'Apenas recibe daño: sobrevive y espera', 1.3);
          run.events.push('shield');
        }
        break;
      case 'canto-del-fondo':
        e.suctionTimer = phase === 3 ? 2.0 : 1.55;
        bossRing(run, e, e.x, e.y, 242, 1.02, 'void-ring');
        bossArc(run, e, angle, 5 + phase * 2, 1.2, 218, 0.92, 'moon-shot');
        if (phase >= 3) bossRing(run, e, run.x, run.y, 288, 0.92, 'void-ring');
        break;
      default:
        bossRadial(run, e, 12 + phase * 3, 205, 0.95, 'orb');
        break;
    }
  }

  /* Patrones combinables de Guardián + firma por fase. */
  function updateBoss(run, e, dt) {
    var def = e.def;
    var dx = run.x - e.x, dy = run.y - e.y;
    var d = Math.hypot(dx, dy) || 1;
    e.phaseFlashTimer = Math.max(0, (e.phaseFlashTimer || 0) - dt);
    e.invulnFxCd = Math.max(0, (e.invulnFxCd || 0) - dt);

    /* Llegada y transición: visible, invulnerable y sin atacar. */
    if (e.arrivalTimer > 0 || e.phaseTransitionTimer > 0) {
      e.arrivalTimer = Math.max(0, (e.arrivalTimer || 0) - dt);
      e.phaseTransitionTimer = Math.max(0, (e.phaseTransitionTimer || 0) - dt);
      e.invulnerableTimer = Math.max(e.arrivalTimer, e.phaseTransitionTimer);
      e.vx *= 0.82; e.vy *= 0.82;
      if (run.rng() < 0.55) {
        addParticles(run, e.x + (run.rng() - 0.5) * e.radius * 1.7,
          e.y + (run.rng() - 0.5) * e.radius * 1.7, '#a5f3fc', 1, 70);
      }
      return;
    }
    e.invulnerableTimer = 0;

    /* Si un test o un efecto deja la vida bajo la marca, la fase entra
       igual: nunca se salta Fase II ni Fase III. */
    if (!e.twin && !e.clone && (e.phase || 1) < 3) {
      var threshold = e.maxHp * ((e.phase || 1) === 1 ? 2 / 3 : 1 / 3);
      if (e.hp <= threshold) {
        e.hp = Math.max(e.hp, threshold);
        startBossPhaseTransition(run, e);
        return;
      }
    }

    e.stateTimer -= dt;
    e.radialCd -= dt; e.spiralCd -= dt; e.summonCd -= dt;
    e.teleportCd -= dt; e.poolCd -= dt; e.shardCd -= dt;
    e.signatureCd -= dt;
    e.suctionTimer = Math.max(0, (e.suctionTimer || 0) - dt);
    if (e.shieldTimer > 0) e.shieldTimer -= dt;

    /* Escudo cíclico del Centinela: reduce daño, no lo anula. */
    if (hasPattern(e, 'shield')) {
      e.shieldCd -= dt;
      if (e.shieldCd <= 0 && e.shieldTimer <= 0) {
        e.shieldTimer = run.difficulty === 'nightmare' ? 3.4 : run.difficulty === 'hard' ? 3 : 2.5;
        e.shieldCd = 7.2 * (e.patternRate || 1);
        announce(run, '¡ESCUDO ACTIVADO!', null, 'Apenas recibe daño: sobrevive y espera', 1.4);
        run.events.push('shield');
      }
    }

    /* Gemelos: la otra mitad despierta en Fase II. */
    if (hasPattern(e, 'twin') && !e.twinSpawned && (e.phase || 1) >= 2) {
      e.twinSpawned = true;
      spawnBoss(run, { twin: true });
      announce(run, '☾ ¡EL OTRO GEMELO DESPIERTA! ☽', null, 'Dos mitades de la noche', 2);
      run.events.push('boss');
    }

    /* Gravedad / succión: arrastra al jugador hacia el Guardián. */
    var suction = e.suctionTimer > 0;
    if ((hasPattern(e, 'gravity') || suction) && d < 620 && run.dashTimer <= 0) {
      var pullBase = suction ? 330 : 215;
      var pull = (pullBase * (1 - d / 620) + (suction ? 72 : 40)) * (e.gravityMult || 1);
      run.x -= (dx / d) * pull * dt;
      run.y -= (dy / d) * pull * dt;
      if (run.rng() < 0.4) addParticles(run, run.x, run.y, '#c084fc', 1, 55);
      /* La succión ya no pega aparte: su peligro es arrastrarte al
         anillo de contacto del Guardián. */
    }

    /* Movimiento que presiona: persigue, orbita a distancia de disparo
       y cambia de lado por fase para no ser un blanco quieto. */
    var keepRange = !hasPattern(e, 'charge') && !hasPattern(e, 'teleport') &&
      !hasPattern(e, 'gravity') && !e.twin && !e.clone;
    if (e.state === 'chase') {
      var dir = 1;
      if (keepRange) dir = d > 292 ? 1 : (d < 205 ? -0.82 : 0);
      var sp = e.speed * (e.shieldTimer > 0 ? 0.58 : 1);
      var strafe = keepRange && d >= 205 && d <= 292
        ? 0.72 * (e.strafeDir || 1) : 0.18 * (e.strafeDir || 1);
      e.vx = ((dx / d) * dir + (-dy / d) * strafe) * sp;
      e.vy = ((dy / d) * dir + (dx / d) * strafe) * sp;
      if (run.rng() < dt * 0.16) e.strafeDir = -(e.strafeDir || 1);
      if (hasPattern(e, 'charge') && e.stateTimer <= 0 && d < 610) {
        e.state = 'telegraph';
        e.stateTimer = Math.max(0.42, (def.telegraph || 0.62) *
          (0.72 + 0.28 * (e.patternRate || 1)) - ((e.phase || 1) - 1) * 0.055);
        e.chargeX = dx / d; e.chargeY = dy / d; e.signatureCharge = false;
        run.events.push('bosstelegraph');
      }
    } else if (e.state === 'telegraph') {
      e.vx *= 0.78; e.vy *= 0.78;
      if (!e.signatureCharge || (e.phase || 1) >= 3) {
        e.chargeX = dx / d; e.chargeY = dy / d;
      }
      if (e.stateTimer <= 0) {
        e.state = 'charge'; e.stateTimer = e.signatureCharge ? 0.72 : 0.62;
        run.events.push('bosscharge');
      }
    } else if (e.state === 'charge') {
      var cs = ((def.chargeSpeed || 455) + (e.signatureCharge ? 65 : 0)) *
        guardianScale(run).speed *
        (run.difficultyScale ? run.difficultyScale.speed : 1) *
        (1 + ((e.phase || 1) - 1) * 0.07);
      e.vx = e.chargeX * cs; e.vy = e.chargeY * cs;
      addParticles(run, e.x, e.y, e.color, 2, 65);
      if (e.stateTimer <= 0) {
        e.state = 'chase'; e.signatureCharge = false;
        e.stateTimer = ((def.chargeCd || 4.2) + run.rng() * 1.1) * (e.patternRate || 1);
      }
    }

    if (e.signature && e.signatureCd <= 0 && e.state !== 'charge') {
      var phase = e.phase || 1;
      e.signatureCd = Math.max(2.35,
        (5.45 - phase * 0.58) * (e.patternRate || 1) *
        (run.difficulty === 'nightmare' ? 0.82 : run.difficulty === 'hard' ? 0.9 : 1));
      bossSignature(run, e, dx, dy, d);
      /* En Fase III el firma se combina con un básico corto. */
      if (phase === 3 && e.state !== 'telegraph') {
        if (hasPattern(e, 'radial')) e.radialCd = Math.min(e.radialCd, 0.55);
        else if (hasPattern(e, 'spiral')) e.spiralCd = Math.min(e.spiralCd, 0.12);
        else if (hasPattern(e, 'summon')) e.summonCd = Math.min(e.summonCd, 0.9);
      }
    }

    if (hasPattern(e, 'radial') && e.radialCd <= 0 && e.state !== 'charge') {
      e.radialCd = (def.radialCd || 5.2) * (e.patternRate || 1);
      var rn = (def.radialCount || 12) + (e.radialBonus || 0) + ((e.phase || 1) - 1) * 3;
      bossRadial(run, e, rn, 196, 1, 'orb');
    }
    if (hasPattern(e, 'spiral') && e.spiralCd <= 0 && e.state !== 'charge') {
      e.spiralCd = 0.16 * (e.patternRate || 1);
      e.spiralAngle += 0.52 + ((e.phase || 1) - 1) * 0.05;
      var arms = (def.spiralArms || 2) + ((e.phase || 1) === 3 ? 1 : 0);
      for (var k = 0; k < arms; k++) {
        bossShot(run, e, e.spiralAngle + (k / arms) * Math.PI * 2,
          182, 0.78, { radius: 7, life: 3.6 });
      }
    }
    if (hasPattern(e, 'summon') && e.summonCd <= 0) {
      e.summonCd = 8.2 * (e.patternRate || 1);
      summonBossMinions(run, e, def.summonType || 'chaser',
        2 + (e.phase || 1) + Math.floor((e.summonBonus || 0) / 2),
        { hpMult: 0.82 });
    }
    if (hasPattern(e, 'teleport') && e.teleportCd <= 0 && e.state === 'chase' &&
        e.signature !== 'clon-tajos' && e.signature !== 'campanas-vacio') {
      e.teleportCd = (def.teleportCd || 4.6) * (e.patternRate || 1);
      addParticles(run, e.x, e.y, e.color, 20, 215);
      var ta = run.rng() * Math.PI * 2;
      var tdist = (e.phase || 1) === 3 ? 218 : 248;
      var tp = clampToArena(run.x + Math.cos(ta) * tdist,
        run.y + Math.sin(ta) * tdist, e.radius + 18);
      e.x = tp.x; e.y = tp.y;
      e.stateTimer = Math.max(e.stateTimer, 0.85);
      addParticles(run, e.x, e.y, e.color, 20, 215);
      run.events.push('teleport');
    }
    if (hasPattern(e, 'pools') && e.poolCd <= 0) {
      e.poolCd = 4.1 * (e.patternRate || 1);
      bossGround(run, e, 'poison', run.x, run.y, 88, 0.78, 4.6, 0.72);
      bossGround(run, e, 'poison', run.x + (run.rng() - 0.5) * 340,
        run.y + (run.rng() - 0.5) * 340, 80, 0.78, 4.6, 0.72);
      if ((e.phase || 1) >= 2 || run.hardDifficulty) {
        bossGround(run, e, 'poison', run.x + (run.rng() - 0.5) * 430,
          run.y + (run.rng() - 0.5) * 430, 80, 0.78, 4.6, 0.72);
      }
    }
    if (hasPattern(e, 'shards') && e.shardCd <= 0) {
      e.shardCd = 4.4 * (e.patternRate || 1);
      for (var s2 = 0; s2 < 3 + ((e.phase || 1) - 1) * 2 +
          (run.difficulty === 'nightmare' ? 3 : run.difficulty === 'hard' ? 1 : 0); s2++) {
        bossGround(run, e, 'shard', run.x + (run.rng() - 0.5) * 320,
          run.y + (run.rng() - 0.5) * 320, 90, 1.02, 0.12, 1.05);
      }
    }
  }


  /* Peligro ambiental propio de cada mundo (simple, telegrafiado). */
  function updateAmbientHazard(run, dt) {
    var kind = run.world.hazard;
    if (!kind || kind === 'none' || (run.boss && !run.boss.dead)) return;
    run.hazardTimer -= dt;
    if (run.hazardTimer > 0) return;
    if (kind === 'poison') {
      run.hazardTimer = 8;
      var a = run.rng() * Math.PI * 2;
      addHazard(run, 'poison', run.x + Math.cos(a) * 190, run.y + Math.sin(a) * 190, 82, 0.9, 4.2);
    } else if (kind === 'shards') {
      run.hazardTimer = 6.5;
      addHazard(run, 'shard', run.x + (run.rng() - 0.5) * 260, run.y + (run.rng() - 0.5) * 260, 90, 1.2, 0.1);
    } else if (kind === 'embers') {
      run.hazardTimer = 6;
      addHazard(run, 'ember', run.x + (run.rng() - 0.5) * 280,
        run.y + (run.rng() - 0.5) * 280, 92, 1.15, 0.12);
    } else if (kind === 'gravity') {
      run.hazardTimer = 9;
      var ga = run.rng() * Math.PI * 2;
      addHazard(run, 'well', run.x + Math.cos(ga) * 260, run.y + Math.sin(ga) * 260, 360, 0.6, 3.2);
      announce(run, '◉ ¡POZO DE GRAVEDAD!', null, 'Aléjate de su centro', 1.5);
    }
  }

  function hazardDamage(run, h, fallback) {
    if (h.damage) return h.damage;
    return (fallback || 15) * run.world.scale.damage *
      guardianScale(run).damage *
      (run.difficultyScale ? run.difficultyScale.waveDamage : 1);
  }

  function hazardHurtOpts(h) {
    return { ignoreHurtTimer: true,
      bossDamage: !!(h && (h.bossDamage || (h.source && h.source.isBoss))),
      miniBossDamage: !!(h && (h.miniBossDamage ||
        (h.source && h.source.isMiniBoss))) };
  }

  function updateHazards(run, dt) {
    var inPoison = false;
    var inBossPoison = false;
    run.hazards = run.hazards.filter(function (h) {
      h.t += dt;
      if (h.delay > 0) {
        h.delay -= dt;
        if (h.delay > 0) return true;
        if (h.kind === 'shard' || h.kind === 'void' || h.kind === 'spike' ||
            h.kind === 'seed' || h.kind === 'pillar' || h.kind === 'meteor' ||
            h.kind === 'ember') {
          addParticles(run, h.x, h.y, h.color || (h.kind === 'void' ? '#c084fc' : '#a5f3fc'), 24, 300);
          run.particles.push({ x: h.x, y: h.y, vx: 0, vy: 0, life: 0.3, maxLife: 0.3,
            color: h.color || (h.kind === 'void' ? '#a855f7' : '#67e8f9'),
            size: h.radius, ring: true });
          run.events.push('blast');
          if (U.dist2(h.x, h.y, run.x, run.y) < h.radius * h.radius) {
            hurtPlayer(run, hazardDamage(run, h, 15), hazardHurtOpts(h));
          }
          return false;
        }
      }
      h.life -= dt;
      if (h.life <= 0) return false;
      var d2 = U.dist2(h.x, h.y, run.x, run.y);
      var dist = Math.sqrt(d2) || 1;
      if ((h.kind === 'poison' || h.kind === 'spore') && d2 < h.radius * h.radius) {
        inPoison = true;
        if (h.bossDamage || (h.source && h.source.isBoss)) inBossPoison = true;
      }
      if ((h.kind === 'root' || h.kind === 'cage') && d2 < h.radius * h.radius) {
        run.slowTimer = Math.max(run.slowTimer, h.kind === 'cage' ? 0.65 : 0.45);
        h.tick -= dt;
        if (h.tick <= 0) {
          h.tick = 0.65;
          hurtPlayer(run, hazardDamage(run, h, 9), hazardHurtOpts(h));
        }
      }
      if (h.kind === 'well' && run.dashTimer <= 0) {
        if (dist < h.radius) {
          var pull = 275 * (1 - dist / h.radius) + 34;
          run.x += ((h.x - run.x) / dist) * pull * dt;
          run.y += ((h.y - run.y) / dist) * pull * dt;
          if (dist < 54) {
            h.tick -= dt;
            if (h.tick <= 0) {
              h.tick = 0.7;
              hurtPlayer(run, hazardDamage(run, h, 12), hazardHurtOpts(h));
            }
          }
        }
      }
      if (h.kind === 'beam' && h.source && !h.source.dead) {
        h.x = h.source.x; h.y = h.source.y;
        h.angle += (h.sweep || 0) * dt;
        var relX = run.x - h.x, relY = run.y - h.y;
        var along = relX * Math.cos(h.angle) + relY * Math.sin(h.angle);
        var side = Math.abs(-relX * Math.sin(h.angle) + relY * Math.cos(h.angle));
        h.tick -= dt;
        if (along > 0 && along < h.length && side < h.width && h.tick <= 0) {
          h.tick = 0.55;
          hurtPlayer(run, hazardDamage(run, h, 14), hazardHurtOpts(h));
        }
      }
      if ((h.kind === 'ring' || h.kind === 'void-ring' || h.kind === 'wave-ring')) {
        h.radius += (h.speed || 255) * dt;
        if (!h.hitDone && Math.abs(dist - h.radius) < (h.width || 34) * 0.62) {
          h.hitDone = true;
          hurtPlayer(run, hazardDamage(run, h, 14), hazardHurtOpts(h));
        }
        if (h.radius > 760) return false;
      }
      return true;
    });
    if (inPoison && run.dashTimer <= 0) {
      run.slowTimer = Math.max(run.slowTimer, 0.45);
      run.poolTick += dt;
      if (run.poolTick >= 0.5) {
        run.poolTick = 0;
        hurtPlayer(run, 5.5 * run.world.scale.damage,
          { ignoreHurtTimer: true, bossDamage: inBossPoison });
      }
    } else {
      run.poolTick = 0;
    }
  }


  /* Disparo del Escupidor con adelanto: si te quedas quieto o corres en
     línea recta, te encuentra; esquivar y cambiar de rumbo lo evita. */
  function fireShooterShot(run, e, dx, dy, d) {
    var shotSpeed = 255 * guardianScale(run).speed *
      (run.difficultyScale ? run.difficultyScale.shotSpeed : 1);
    var lead = Math.min(0.55, d / shotSpeed) * 0.68;
    var tx = run.x + run.vx * lead - e.x;
    var ty = run.y + run.vy * lead - e.y;
    var td = Math.hypot(tx, ty) || 1;
    run.enemyShots.push({
      x: e.x, y: e.y, vx: (tx / td) * shotSpeed, vy: (ty / td) * shotSpeed,
      life: 3, radius: 7, damage: e.damage
    });
    run.events.push('enemyshoot');
  }

  /* Ataque propio de cada Eco Hundido (20, uno por Guardián).
     Piezas telegrafiadas reutilizables (rayo, zona, anillo, invocación
     con tope, proyectiles con curva), combinadas distinto en cada Eco
     y sin copiar el nombre ni la forma del Guardián de su descenso.
     Devuelve 'charge' si tras el ataque embiste. */
  function sunkEcoAttack(run, e, dx, dy, d) {
    var angle = Math.atan2(dy, dx);
    run.events.push('sunkeco:' + e.attack);
    function ground(kind, x, y, radius, delay, life, mult) {
      bossGround(run, e, kind, x, y, radius, delay, life, mult || 0.95);
    }
    function scatter(kind, count, radius, delay, life, mult) {
      for (var i = 0; i < count; i++) {
        ground(kind, run.x + (run.rng() - 0.5) * 360,
          run.y + (run.rng() - 0.5) * 360, radius, delay, life, mult);
      }
    }
    function teleportNear(dist) {
      addParticles(run, e.x, e.y, e.color, 20, 220);
      var a = run.rng() * Math.PI * 2;
      var pos = clampToArena(run.x + Math.cos(a) * dist,
        run.y + Math.sin(a) * dist, e.radius + 18);
      e.x = pos.x; e.y = pos.y;
      run.events.push('teleport');
      return Math.atan2(run.y - e.y, run.x - e.x);
    }
    switch (e.attack) {
      case 'lamp-beam':
        bossBeam(run, e, angle - 0.5, 0.95, 0.55, 0.95, 32);
        scatter('spike', 3, 70, 0.85, 0.12, 0.95);
        break;
      case 'rope-anchor':
        bossShot(run, e, angle, 340, 1.1,
          { kind: 'anchor', radius: 12, life: 2.2 });
        summonBossMinions(run, e, 'fast', 2, { hpMult: 0.62 });
        break;
      case 'wave-bite':
        bossArc(run, e, angle, 5, 1.05, 215, 0.9, 'wave');
        return 'charge';
      case 'ash-maw':
        e.suctionTimer = 1.6;
        bossRing(run, e, e.x, e.y, 240, 0.95, 'void-ring');
        break;
      case 'spore-sleep':
        scatter('spore', 3, 90, 0.72, 4.2, 0.68);
        summonBossMinions(run, e, 'chaser', 2, { hpMult: 0.7 });
        break;
      case 'ivy-charge':
        for (var r = 1; r <= 4; r++) {
          var t = r / 5;
          ground('root', e.x + dx * t, e.y + dy * t, 74, 0.45 + r * 0.1, 1.1, 0.92);
        }
        return 'charge';
      case 'petal-vanish': {
        var pa = teleportNear(215);
        for (var v = 0; v < 6; v++) {
          bossShot(run, e, pa + (v / 6) * Math.PI * 2, 212, 0.85,
            { kind: 'petal', radius: 8, curve: v % 2 ? -1.2 : 1.2, life: 3.1 });
        }
        break;
      }
      case 'root-wall':
        for (var m = -2; m <= 2; m++) {
          var ma = angle + m * 0.34;
          ground('root', run.x + Math.cos(ma) * 150,
            run.y + Math.sin(ma) * 150, 80, 0.68, 2.4, 0.85);
        }
        scatter('seed', 3, 86, 1.05, 0.12, 1.05);
        break;
      case 'lens-beam':
        bossBeam(run, e, angle - 0.62, 0.62, 0.58, 0.9, 27);
        bossBeam(run, e, angle + 0.62, -0.62, 0.58, 0.9, 27);
        scatter('shard', 3, 82, 0.95, 0.12, 0.95);
        break;
      case 'twin-blade': {
        var ta = teleportNear(225);
        bossArc(run, e, ta, 4, 0.62, 248, 0.88, 'petal');
        return 'charge';
      }
      case 'angle-grid':
        [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (cell, i) {
          ground('pillar', run.x + cell[0] * 160, run.y + cell[1] * 160,
            76, 0.82 + i * 0.07, 0.16, 1.0);
        });
        break;
      case 'court-shards':
        scatter('shard', 4, 84, 0.92, 0.12, 0.95);
        summonBossMinions(run, e, 'shooter', 2, { hpMult: 0.66 });
        break;
      case 'hammer-tap':
        for (var r2 = 1; r2 <= 4; r2++) {
          var t2 = r2 / 5;
          ground('ember', e.x + dx * t2, e.y + dy * t2, 74, 0.45 + r2 * 0.1, 0.12, 0.98);
        }
        return 'charge';
      case 'bellows-puff':
        bossArc(run, e, angle, 6, 1.05, 218, 0.88, 'sun-shot');
        scatter('ember', 3, 84, 0.95, 0.12, 0.98);
        break;
      case 'crucible-pour':
        scatter('ember', 4, 88, 1.0, 0.12, 1.05);
        summonBossMinions(run, e, 'chaser', 2, { hpMult: 0.66 });
        break;
      case 'sword-rain': {
        scatter('shard', 4, 82, 0.92, 0.12, 0.98);
        var sa2 = teleportNear(220);
        bossArc(run, e, sa2, 4, 0.6, 250, 0.9, 'petal');
        return 'charge';
      }
      case 'mouthless-ring':
        bossRing(run, e, e.x, e.y, 248, 0.95, 'void-ring');
        teleportNear(235);
        break;
      case 'twilight-volley':
        e.miniVolley = (e.miniVolley || 0) + 1;
        if (e.miniVolley % 2 === 1) {
          bossRadial(run, e, 12, 208, 0.88, 'sun-shot');
        } else {
          for (var l = 0; l < 6; l++) {
            bossShot(run, e, angle + (l - 2.5) * 0.26, 230, 0.88,
              { kind: 'moon-shot', radius: 9,
                curve: l % 2 ? -1.3 : 1.3, life: 3.1 });
          }
        }
        break;
      case 'lock-cage':
        ground('cage', run.x, run.y, 106, 0.72, 2.5, 0.78);
        scatter('meteor', 3, 90, 1.08, 0.14, 1.1);
        break;
      case 'pit-well':
        addHazard(run, 'well', run.x + (run.rng() - 0.5) * 140,
          run.y + (run.rng() - 0.5) * 140, 360, 0.55, 2.8, {
            source: e, damage: e.shotDamage * 0.9, color: e.color,
            signature: e.attack
          });
        bossRing(run, e, e.x, e.y, 246, 0.95, 'void-ring');
        break;
      default:
        bossRadial(run, e, 10, 215, 0.88, 'orb');
    }
    return null;
  }

  /* Eco Hundido: persigue despacio y alterna su ataque propio con
     embestida y ráfaga radial, todo telegrafiado: aviso claro y
     tiempo para esquivar. */
  function updateMiniBoss(run, e, dt, dx, dy, d) {
    var pressureSpeed = 1 + run.pressure * 0.2;
    e.miniAttackCd = Math.max(0, (e.miniAttackCd || 0) - dt);
    e.suctionTimer = Math.max(0, (e.suctionTimer || 0) - dt);
    if (e.suctionTimer > 0 && d < 560 && run.dashTimer <= 0) {
      var pull = 300 * (1 - d / 560) + 64;
      run.x -= (dx / d) * pull * dt;
      run.y -= (dy / d) * pull * dt;
      if (run.rng() < 0.4) addParticles(run, run.x, run.y, e.color, 1, 55);
    }
    if (e.miniState === 'telegraph-charge') {
      e.miniTimer -= dt;
      e.vx *= 0.7; e.vy *= 0.7;
      e.chargeX = dx / d; e.chargeY = dy / d;
      if (e.miniTimer <= 0) {
        e.miniState = 'charge';
        e.miniTimer = 0.5;
        run.events.push('bosscharge');
      }
    } else if (e.miniState === 'charge') {
      e.miniTimer -= dt;
      var chargeSpeed = 470 * guardianScale(run).speed;
      e.vx = e.chargeX * chargeSpeed;
      e.vy = e.chargeY * chargeSpeed;
      addParticles(run, e.x, e.y, e.color, 2, 60);
      if (e.miniTimer <= 0) {
        e.miniState = 'chase';
        e.miniAttackCd = 2.7;
      }
    } else if (e.miniState === 'telegraph-radial') {
      e.miniTimer -= dt;
      e.vx *= 0.7; e.vy *= 0.7;
      if (e.miniTimer <= 0) {
        e.miniState = 'chase';
        e.miniAttackCd = 2.7;
        var count = 10 + run.worldIndex * 2 +
          (run.difficulty === 'nightmare' ? 4 : run.difficulty === 'hard' ? 2 : 0);
        bossRadial(run, e, count, 235 * guardianScale(run).speed, 0.85, 'orb');
      }
    } else if (e.miniState === 'telegraph-signature') {
      e.miniTimer -= dt;
      e.vx *= 0.7; e.vy *= 0.7;
      e.chargeX = dx / d; e.chargeY = dy / d;
      if (e.miniTimer <= 0) {
        var follow = sunkEcoAttack(run, e, dx, dy, d);
        if (follow === 'charge') {
          e.miniState = 'telegraph-charge';
          e.miniTimer = 0.45;
          e.chargeX = dx / d; e.chargeY = dy / d;
          run.events.push('bosstelegraph');
        } else {
          e.miniState = 'chase';
          e.miniAttackCd = 2.9;
        }
      }
    } else {
      e.vx = (dx / d) * e.speed * pressureSpeed;
      e.vy = (dy / d) * e.speed * pressureSpeed;
      if (e.miniAttackCd <= 0 && d < 520) {
        var cycle = ['signature', 'charge', 'signature', 'radial'];
        var next = cycle[(e.miniCycle || 0) % cycle.length];
        e.miniCycle = (e.miniCycle || 0) + 1;
        e.miniAttack = next;
        e.miniState = next === 'radial' ? 'telegraph-radial'
          : next === 'charge' ? 'telegraph-charge' : 'telegraph-signature';
        e.miniTimer = next === 'radial' ? 0.75 : next === 'charge' ? 0.7 : 0.72;
        e.chargeX = dx / d; e.chargeY = dy / d;
        run.events.push('bosstelegraph');
      }
    }
  }


  function steerTo(e, tx, ty, maxSpeed) {
    var dx = tx - e.x, dy = ty - e.y;
    var d = Math.hypot(dx, dy) || 1;
    var speed = Math.min(maxSpeed, d * 4.2);
    e.vx = (dx / d) * speed;
    e.vy = (dy / d) * speed;
  }
  /* Movimiento propio de cada formación. Devuelve true si manda la
     formación; al cumplirse su tiempo se suelta y persigue normal. */
  function formationVelocity(run, e, dt, dx, dy, d) {
    if (!e.formationType || e.formationType === 'merged') return false;
    if (e.formationType === 'escort' && e.formationRole === 'core') return false;
    e.formationTimer = (e.formationTimer || 0) + dt;
    var t = e.formationTimer;
    if (e.formationType === 'circle') {
      if (t > 5.5) { e.formationType = null; return false; }
      e.formationAngle += dt * 0.55 * (e.flankDir || 1);
      var radius = 305 - Math.min(1, t / 4.5) * 112;
      steerTo(e, run.x + Math.cos(e.formationAngle) * radius,
        run.y + Math.sin(e.formationAngle) * radius * 1.12,
        e.speed * 1.65);
      return true;
    }
    if (e.formationType === 'wedge') {
      var leader = e.formationRole === 'leader' ? e : e.formationLeader;
      if (!leader || leader.dead || t > 7 || d < 100) {
        e.formationType = null; return false;
      }
      if (e.formationRole === 'leader') {
        e.vx = (dx / d) * e.speed * 1.1;
        e.vy = (dy / d) * e.speed * 1.1;
        return true;
      }
      var ang = Math.atan2(run.y - leader.y, run.x - leader.x);
      var dirX = Math.cos(ang), dirY = Math.sin(ang);
      steerTo(e,
        leader.x - dirX * (e.formationRow || 1) * 46 -
          dirY * (e.formationSide || 0) * 44,
        leader.y - dirY * (e.formationRow || 1) * 46 +
          dirX * (e.formationSide || 0) * 44,
        e.speed * 1.75);
      return true;
    }
    if (e.formationType === 'escort') {
      var core = e.formationCore;
      if (!core || core.dead) {
        e.formationType = null; e.speed *= 1.15; return false;
      }
      e.formationAngle += dt * 1.15;
      steerTo(e, core.x + Math.cos(e.formationAngle) * 82,
        core.y + Math.sin(e.formationAngle) * 82, e.speed * 1.8);
      return true;
    }
    if (e.formationType === 'merge') {
      e.formationAngle += dt * 0.8;
      var slotR = 118 - Math.min(1, t / 7) * 42;
      steerTo(e, run.x + Math.cos(e.formationAngle) * slotR,
        run.y + Math.sin(e.formationAngle) * slotR, e.speed * 1.45);
      return true;
    }
    return false;
  }

  function updateEnemies(run, dt) {
    run.enemies.forEach(function (e) {
      if (e.dead) return;
      e.touchCd -= dt; e.bladeCd -= dt; e.hitFlash -= dt;
      e.contactCd = Math.max(0, (e.contactCd || 0) - dt);
      e.stunTimer = Math.max(0, (e.stunTimer || 0) - dt);
      e.slowTimer = Math.max(0, (e.slowTimer || 0) - dt);
      e.markTimer = Math.max(0, (e.markTimer || 0) - dt);
      /* Quemadura y veneno: daño con el tiempo cada 0,5 s. Contra
         Guardianes rinde menos para no derretirlos. */
      if (e.burnTimer > 0 || e.poisonStacks > 0) {
        e.burnTimer = Math.max(0, (e.burnTimer || 0) - dt);
        e.poisonTimer = Math.max(0, (e.poisonTimer || 0) - dt);
        if (e.poisonTimer <= 0) e.poisonStacks = 0;
        e.dotTick = (e.dotTick || 0) + dt;
        if (e.dotTick >= 0.5 && !e.dead) {
          e.dotTick = 0;
          var ds = run.stats;
          var dotFactor = e.isBoss ? 0.55 : e.elite ? 0.8 : 1;
          var dps = 0;
          if (e.burnTimer > 0) {
            dps += ds.damage * ds.burnPower *
              (ds.fusionFiebre && e.poisonStacks > 0 ? 1.4 : 1);
          }
          if (e.poisonStacks > 0) {
            dps += ds.damage * ds.poisonPower * e.poisonStacks *
              (ds.poisonDamageMult || 1) *
              (ds.fusionFiebre && e.burnTimer > 0 ? 1.4 : 1);
          }
          if (dps > 0) {
            damageEnemy(run, e, dps * 0.5 * dotFactor, false,
              { silent: true, noBlast: true, noOnHit: true, isDot: true });
            if (run.rng() < 0.5) {
              addParticles(run, e.x, e.y - e.radius * 0.5,
                e.burnTimer > 0 ? '#fb923c' : '#4ade80', 1, 50);
            }
          }
        }
      }
      e.age = (e.age || 0) + dt;
      e.wobble += dt * 4;
      var dx = run.x - e.x, dy = run.y - e.y;
      var d = Math.hypot(dx, dy) || 1;

      if (e.isBoss) {
        updateBoss(run, e, dt);
        e.vx *= 1 + run.pressure * 0.12;
        e.vy *= 1 + run.pressure * 0.12;
      } else if (e.isMiniBoss) {
        updateMiniBoss(run, e, dt, dx, dy, d);
      } else if (e.abilityState === 'chase' &&
          formationVelocity(run, e, dt, dx, dy, d)) {
        e.abilityCd = Math.max(0.35, (e.abilityCd || 0) - dt);
      } else {
        e.abilityCd = Math.max(0, (e.abilityCd || 0) - dt);
        var pressureSpeed = 1 + run.pressure * 0.32;
        if (e.abilityState === 'telegraph') {
          e.abilityTimer -= dt;
          e.vx *= 0.72; e.vy *= 0.72;
          if (e.type === 'fast' || e.type === 'chaser') {
            e.chargeX = dx / d; e.chargeY = dy / d;
          }
          if (e.abilityTimer <= 0) {
            if (e.type === 'tank') {
              e.abilityState = 'chase';
              e.abilityCd = e.elite ? 3.6 : 5;
              run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.42,
                maxLife: 0.42, color: e.color, size: 178, ring: true });
              run.shake = Math.max(run.shake, 5);
              run.events.push('blast');
              if (d < 178) hurtPlayer(run, e.damage * 1.25);
            } else {
              e.abilityState = 'charge';
              e.abilityTimer = e.elite ? 0.44 : 0.38;
              run.events.push('bosscharge');
            }
          }
        } else if (e.abilityState === 'charge') {
          e.abilityTimer -= dt;
          var chargeSpeed = (e.elite ? 515 : 440) * guardianScale(run).speed;
          e.vx = e.chargeX * chargeSpeed;
          e.vy = e.chargeY * chargeSpeed;
          addParticles(run, e.x, e.y, e.color, 1, 45);
          if (e.abilityTimer <= 0) {
            e.abilityState = 'chase';
            e.abilityCd = e.elite ? 2.4 : 3.1;
          }
        } else if (e.type === 'shooter') {
          var want = 248 - run.pressure * 24;
          var dir = d > want + 24 ? 1 : (d < want - 42 ? -1 : 0);
          var strafe = Math.sin(e.wobble * 0.85) * 0.62 * (e.flankDir || 1);
          e.vx = ((dx / d) * dir + (-dy / d) * strafe) * e.speed * pressureSpeed;
          e.vy = ((dy / d) * dir + (dx / d) * strafe) * e.speed * pressureSpeed;
          e.shootCd -= dt;
          e.burstTimer = Math.max(0, (e.burstTimer || 0) - dt);
          if (e.burstLeft > 0 && e.burstTimer <= 0 && d < 520) {
            e.burstLeft -= 1;
            e.burstTimer = 0.16;
            fireShooterShot(run, e, dx, dy, d);
          } else if (e.shootCd <= 0 && d < 500) {
            var idx = guardianScale(run).index;
            e.shootCd = Math.max(1.2, (e.elite ? 1.75 : 2.2) - idx * 0.035 -
              run.pressure * 0.55 - (run.hardDifficulty ? 0.25 : 0));
            e.burstLeft = (e.elite ? 2 : run.hardDifficulty ? 1 : 0) +
              (run.pressure > 0.55 ? 1 : 0);
            e.burstTimer = 0.16;
            fireShooterShot(run, e, dx, dy, d);
          }
        } else {
          /* Flanqueo: llegan rodeando, no en fila; el Dardo carga con
             telegrafía y la élite Acechador también. */
          e.slotAngle = (e.slotAngle || 0) + dt * 0.4 * (e.flankDir || 1);
          var flank = d > 240 ? 0.5 : d > 120 ? 0.28 : 0.08;
          var zig = e.type === 'fast' ? Math.sin(e.wobble * 1.7) * 0.38 : 0;
          var side = flank * (e.flankDir || 1) + zig;
          e.vx = ((dx / d) + (-dy / d) * side) * e.speed * pressureSpeed;
          e.vy = ((dy / d) + (dx / d) * side) * e.speed * pressureSpeed;
          var canCharge = e.type === 'fast' || (e.elite && e.type === 'chaser');
          if (canCharge && e.abilityCd <= 0 && d > 150 && d < 380) {
            e.abilityState = 'telegraph';
            e.abilityTimer = e.elite ? 0.5 : 0.45;
            e.chargeX = dx / d; e.chargeY = dy / d;
            run.events.push('bosstelegraph');
          }
          if (e.type === 'tank' && (e.elite || guardianScale(run).index >= 9 || run.hardDifficulty) &&
              e.abilityCd <= 0 && d < 185) {
            e.abilityState = 'telegraph';
            e.abilityTimer = 0.65;
            run.events.push('bosstelegraph');
          }
        }
      }

      var moveMult = e.stunTimer > 0 ? 0.12 : (e.slowTimer > 0 ? 0.55 : 1);
      /* Escarcha profunda: aura que ralentiza (al Guardián, menos).
         No inicia el efecto en enemigos fuera del viewport. */
      if (run.stats.frostRadius > 0 && d < run.stats.frostRadius && isVisible(run, e)) {
        moveMult *= 1 - run.stats.frostSlow * (e.isBoss ? 0.45 : 1);
        e.frosted = true;
      } else {
        e.frosted = false;
      }
      e.x += e.vx * moveMult * dt; e.y += e.vy * moveMult * dt;
      /* Gravedad menor: atrae y agrupa (al Guardián casi no lo mueve). */
      if (run.stats.gravityRadius > 0 && d > 72 && d < run.stats.gravityRadius && isVisible(run, e)) {
        var gPull = (run.stats.gravityForce * (1 - d / run.stats.gravityRadius) + 18) *
          (e.isBoss ? 0.04 : e.elite ? 0.5 : e.type === 'tank' ? 0.6 : 1);
        e.x += (dx / d) * gPull * dt;
        e.y += (dy / d) * gPull * dt;
      }
      var ep = clampToArena(e.x, e.y, e.radius);
      e.x = ep.x; e.y = ep.y;

      /* Contacto: criaturas normales al tocar; jefe/mini-jefe por su
         anillo de peligro visible. El Guardián quita 1/4 de tu vida
         ACTUAL por golpe y el mini-jefe 1/10, con enfriamiento propio
         y empujón para salir: quedarse dentro duele mucho, pero no es
         muerte instantánea. En llegada/cambio de fase no pega. */
      var contactDist = Math.hypot(run.x - e.x, run.y - e.y);
      if (e.isBoss || e.isMiniBoss) {
        var dangerR = e.dangerRadius || (e.radius + (e.isBoss ? 38 : 26));
        e.dangerNear = contactDist < dangerR + 58;
        var bossInactive = e.isBoss &&
          (e.arrivalTimer > 0 || e.phaseTransitionTimer > 0);
        if (!bossInactive && contactDist < dangerR && (e.contactCd || 0) <= 0) {
          var frac = e.contactDamageFrac || (e.isBoss ? 0.25 : 0.10);
          var hpBefore = run.hp;
          var hit = hurtPlayer(run, hpBefore * frac, {
            bossDamage: !!e.isBoss,
            miniBossDamage: !!e.isMiniBoss,
            ignoreArmor: true,
            label: e.isBoss ? '−1/4 ♥' : '−1/10 ♥'
          });
          if (hit && hit.applied) {
            e.contactCd = e.contactCooldown || (e.isBoss ? 1.15 : 1.0);
            e.touchCd = 0.72;
            if (e.isBoss && hasPattern(e, 'slow') && run.dashTimer <= 0) {
              run.slowTimer = Math.max(run.slowTimer, 2);
              announce(run, '❄ ¡RALENTIZADO!', null,
                'Las raíces te agarran los pies', 1.3);
            }
            /* Empujón claro fuera del anillo (impulso, no teletransporte). */
            var awayX = run.x - e.x, awayY = run.y - e.y;
            var awayD = Math.hypot(awayX, awayY);
            if (awayD < 0.01) {
              awayX = -Math.cos(run.facing); awayY = -Math.sin(run.facing);
              awayD = 1;
            }
            awayX /= awayD; awayY /= awayD;
            run.x += awayX * 16; run.y += awayY * 16;
            var pushed = clampToArena(run.x, run.y, 18);
            run.x = pushed.x; run.y = pushed.y;
            run.knockbackX = awayX * (e.isBoss ? 660 : 540);
            run.knockbackY = awayY * (e.isBoss ? 660 : 540);
            run.knockbackTimer = 0.24;
            run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0,
              life: 0.36, maxLife: 0.36,
              color: e.isBoss ? '#f43f5e' : '#f59e0b',
              size: dangerR, ring: true });
            run.events.push(e.isBoss ? 'bosscontact' : 'minibosscontact');
          }
        }
      } else {
        var rr = e.radius + 15;
        if (contactDist < rr && e.touchCd <= 0) {
          e.touchCd = 0.72;
          hurtPlayer(run, e.damage);
        }
      }
    });
    /* Separación con rejilla espacial: con 104 enemigos en pantalla
       solo se comparan vecinos de celda, no todos contra todos.
       Las formaciones se separan menos para conservar su forma. */
    var list = run.enemies;
    var cell = 76;
    var grid = {};
    list.forEach(function (e, idx) {
      if (e.dead) return;
      var key = Math.floor(e.x / cell) + ',' + Math.floor(e.y / cell);
      if (!grid[key]) grid[key] = [];
      grid[key].push(idx);
    });
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (a.dead) continue;
      var cx = Math.floor(a.x / cell), cy = Math.floor(a.y / cell);
      for (var gx = cx - 1; gx <= cx + 1; gx++) {
        for (var gy = cy - 1; gy <= cy + 1; gy++) {
          var bucket = grid[gx + ',' + gy];
          if (!bucket) continue;
          for (var bi = 0; bi < bucket.length; bi++) {
            var j = bucket[bi];
            if (j <= i) continue;
            var b = list[j];
            if (b.dead) continue;
            var dx = b.x - a.x, dy = b.y - a.y;
            var min = (a.radius + b.radius) * 0.82;
            var d2 = dx * dx + dy * dy;
            if (d2 > 0.01 && d2 < min * min) {
              var d = Math.sqrt(d2);
              var strength = a.formationId && a.formationId === b.formationId
                ? 0.16 : 0.32;
              var push = (min - d) / d * strength;
              a.x -= dx * push; a.y -= dy * push;
              b.x += dx * push; b.y += dy * push;
            }
          }
        }
      }
    }
    run.enemies = run.enemies.filter(function (e) { return !e.dead; });
    if (run.boss && run.boss.dead) run.boss = null;
  }

  function updateGems(run, dt) {
    /* Corriente Abisal: moverte amplía el imán. */
    var magnetR = run.stats.magnet *
      (run.stats.fusionCorriente && run.moving ? 1.8 : 1);
    var magnet2 = magnetR * magnetR;
    run.gems = run.gems.filter(function (g) {
      g.t += dt;
      var d2 = U.dist2(g.x, g.y, run.x, run.y);
      if (d2 < magnet2) {
        var d = Math.sqrt(d2) || 1;
        var pull = 560 * (1 - d / (magnetR * 1.6)) + 240;
        g.vx = ((run.x - g.x) / d) * pull;
        g.vy = ((run.y - g.y) / d) * pull;
      } else {
        g.vx *= 0.88; g.vy *= 0.88;
      }
      g.x += g.vx * dt; g.y += g.vy * dt;
      if (d2 < 30 * 30) {
        gainXp(run, g.value);
        if (run.stats.fusionCorriente) run.currentBoost = 1.2;
        addParticles(run, run.x, run.y - 10, '#22d3ee', 2, 70);
        run.events.push('gem');
        return false;
      }
      return true;
    });
    run.hearts = run.hearts.filter(function (h) {
      h.t += dt;
      if (U.dist2(h.x, h.y, run.x, run.y) < 34 * 34) {
        var heartHeal = 20 * (run.weeklyMods ? run.weeklyMods.healMult : 1);
        run.hp = Math.min(run.stats.maxHp, run.hp + heartHeal);
        addDamageNumber(run, run.x, run.y - 24, heartHeal, false, false);
        addParticles(run, run.x, run.y, '#34d399', 10, 130);
        run.events.push('heal');
        return false;
      }
      return h.t < 25;
    });
  }

  /* Perfil de la esquiva: arranca rápido, acelera hasta el pico a
     mitad de recorrido y sale con impulso. Se siente el desplazamiento,
     no un parpadeo. Impulso fugaz y Nyx acortan el enfriamiento y/o
     dan cargas como hasta ahora (stats.dashCdMult / dashCharges). */
  function dashSpeedAt(progress) {
    var p = Math.max(0, Math.min(1, progress || 0));
    var wave = Math.pow(Math.sin(Math.PI * p), 0.72);
    return CFG.dashBaseSpeed + (CFG.dashSpeed - CFG.dashBaseSpeed) * wave;
  }

  function spawnDashGhost(run) {
    if (!run.dashGhosts) run.dashGhosts = [];
    var maxGhosts = Math.max(5, Math.round(12 *
      Math.max(0.2, Math.min(1, run.particleScale == null ? 1 : run.particleScale))));
    if (run.dashGhosts.length >= maxGhosts) run.dashGhosts.shift();
    var aspect = run.aspect || null;
    run.dashGhosts.push({
      x: run.x, y: run.y, facing: Math.atan2(run.dashDirY, run.dashDirX),
      dirX: run.dashDirX, dirY: run.dashDirY,
      life: 0.34, maxLife: 0.34,
      color: aspect ? aspect.color : run.character.color,
      color2: aspect ? aspect.color2 : run.character.color2,
      characterId: run.character.id
    });
  }

  function updateFx(run, dt) {
    run.dashGhosts = (run.dashGhosts || []).filter(function (g) {
      g.life -= dt;
      return g.life > 0;
    });
    run.dashFxTimer = Math.max(0, (run.dashFxTimer || 0) - dt);
    run.particles = run.particles.filter(function (p) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.92; p.vy *= 0.92;
      return p.life > 0;
    });
    run.damageNumbers = run.damageNumbers.filter(function (n) {
      n.life -= dt; n.y += n.vy * dt; n.vy *= 0.9;
      return n.life > 0;
    });
    run.chainLines = run.chainLines.filter(function (l) { l.life -= dt; return l.life > 0; });
    run.deathGhosts = run.deathGhosts.filter(function (g) {
      g.t += dt;
      return g.t < g.duration + 0.4;
    });
    run.shake = Math.max(0, run.shake - dt * 26);
    run.flash = Math.max(0, run.flash - dt);
  }

  /* input: {x, y} vector de movimiento (-1..1), dash: bool (pulsación) */
  function update(run, dt, input) {
    if (run.over) { updateFx(run, dt); return; }
    /* Hitstop: congela la acción un instante (los efectos siguen a
       cámara lenta). La esquiva pulsada ahí se guarda y sale al volver:
       nada de latencia ni pulsaciones perdidas. */
    if ((run.hitstopTimer || 0) > 0) {
      run.hitstopTimer -= dt;
      run.hitstopCd = Math.max(0, (run.hitstopCd || 0) - dt);
      if (input && input.dash) run.dashBuffer = CFG.dashBufferTime;
      updateFx(run, dt * 0.22);
      if (run.hitstopTimer > 0) return;
      /* Si el hitstop acaba dentro de este frame, se juega el resto:
         la esquiva guardada sale sin esperar otro frame. */
      dt = -run.hitstopTimer;
      run.hitstopTimer = 0;
      if (dt <= 0) return;
    }
    run.hitstopCd = Math.max(0, (run.hitstopCd || 0) - dt);
    /* Buffer de esquiva (v0.17.0): la pulsación se guarda 150 ms y
       sale en cuanto haya carga y no estés ya esquivando. Pulsar un
       instante antes de que vuelva la carga ya no se pierde, algo
       que en pantalla táctil se notaba mucho. La dirección es la del
       momento en que sale, no la de la pulsación. */
    if (input && input.dash) {
      run.dashBuffer = Math.max(run.dashBuffer || 0, CFG.dashBufferTime);
    }
    run.time += dt;
    if (run.breatherTimer > 0) run.breatherTimer = Math.max(0, run.breatherTimer - dt);
    else if (!run.bossDeath) run.segmentTime += dt;
    var s = run.stats;

    var mx = input.x || 0, my = input.y || 0;
    var mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    run.moving = mag > 0.12;
    if (run.moving) run.facing = Math.atan2(my, mx);
    /* Anti-quieto justo: unos segundos sin moverte y el Vacío aprieta
       (presión, disparos y pulsos telegrafiados sobre tu posición).
       Moverse lo disipa rápido; esquivar también cuenta. */
    if (mag < 0.18 && run.dashTimer <= 0 && !run.bossDeath && run.breatherTimer <= 0) {
      run.stillTime = (run.stillTime || 0) + dt;
    } else {
      run.stillTime = Math.max(0, (run.stillTime || 0) - dt * 2.4);
    }
    run.pressure = Math.max(0, Math.min(1, ((run.stillTime || 0) - 2.6) / 4.5));
    if (run.pressure > 0.22 && !run.stillAnnounced) {
      run.stillAnnounced = true;
      announce(run, '◉ EL VACÍO TE HA ENCONTRADO', null, 'Muévete: quedarse quieto ya no protege', 1.9);
    }
    if (run.pressure < 0.04) run.stillAnnounced = false;
    if (run.pressure > 0.2 && !run.bossDeath && run.breatherTimer <= 0) {
      run.voidHazardTimer = (run.voidHazardTimer == null ? 4 : run.voidHazardTimer) - dt;
      if (run.voidHazardTimer <= 0) {
        addHazard(run, 'void', run.x, run.y, 104, 1.2, 0.1);
        run.voidHazardTimer = Math.max(2.8, 5.8 - run.pressure * 2.6) *
          (run.difficulty === 'nightmare' ? 0.65 : run.difficulty === 'hard' ? 0.8 : 1);
        run.events.push('pool');
      }
    }
    run.hurtTimer -= dt;
    run.dashGraceTimer = Math.max(0, (run.dashGraceTimer || 0) - dt);
    run.invulnerableTimer = Math.max(0, (run.invulnerableTimer || 0) - dt);
    run.slowTimer = Math.max(0, run.slowTimer - dt);
    run.echoBoostTimer = Math.max(0, (run.echoBoostTimer || 0) - dt);
    run.lifestealTimer = (run.lifestealTimer || 0) + dt;
    if (run.lifestealTimer >= 1) {
      run.lifestealTimer = 0;
      run.lifestealUsed = 0;
    }

    /* Esquiva con cargas (la Corona Hueca da una extra) */
    if (run.dashStock < s.dashCharges) {
      run.dashRecharge -= dt;
      if (run.dashRecharge <= 0) {
        run.dashStock += 1;
        run.dashRecharge = run.dashStock < s.dashCharges ? CFG.dashCooldown * s.dashCdMult : 0;
      }
    }
    if ((run.dashBuffer || 0) > 0 && run.dashStock > 0 && run.dashTimer <= 0) {
      run.dashBuffer = 0;
      run.dashDuration = CFG.dashTime;
      run.dashElapsed = 0;
      run.dashTimer = CFG.dashTime;
      /* Invulnerable durante toda la esquiva y un instante al salir. */
      run.dashGraceTimer = CFG.dashTime + 0.04;
      run.dashFxDuration = CFG.dashTime + 0.12;
      run.dashFxTimer = run.dashFxDuration;
      run.dashGhostTimer = 0;
      run.knockbackTimer = 0;
      run.knockbackX = 0; run.knockbackY = 0;
      run.dashStock -= 1;
      if (run.dashRecharge <= 0) run.dashRecharge = CFG.dashCooldown * s.dashCdMult;
      if (run.moving) { run.dashDirX = mx / (mag || 1); run.dashDirY = my / (mag || 1); }
      else { run.dashDirX = Math.cos(run.facing); run.dashDirY = Math.sin(run.facing); }
      run.facing = Math.atan2(run.dashDirY, run.dashDirX);
      spawnDashGhost(run);
      if (s.dashHeal > 0) run.hp = Math.min(s.maxHp, run.hp + s.dashHeal);
      if (s.dashCleanse) run.slowTimer = 0;
      /* Impulso fugaz 5: onda al esquivar. Danza de la Marea: descarga. */
      if (s.dashWave) {
        run.particles.push({ x: run.x, y: run.y, vx: 0, vy: 0, life: 0.38, maxLife: 0.38,
          color: '#f9a8d4', size: 140, ring: true });
        run.enemies.slice().forEach(function (e) {
          if (!e.dead && U.dist2(run.x, run.y, e.x, e.y) < 140 * 140) {
            damageEnemy(run, e, s.damage * 0.7, false, { noBlast: true, noOnHit: true, requireVisible: true });
          }
        });
      }
      if (s.fusionDanza) {
        for (var di = 0; di < 8; di++) {
          spawnProjectile(run, run.x, run.y - 6,
            run.facing + (di - 3.5) * 0.28, { damageMult: 0.65, life: 0.8 });
        }
        run.events.push('danza');
      }
      run.events.push('dash');
    } else if ((run.dashBuffer || 0) > 0) {
      /* Aún sin carga o esquivando: el buffer envejece y caduca. */
      run.dashBuffer = Math.max(0, run.dashBuffer - dt);
    }
    run.dashCd = run.dashStock > 0 ? 0 : Math.max(0, run.dashRecharge);

    if (run.dashTimer > 0) {
      var dashMid = ((run.dashElapsed || 0) + dt * 0.5) /
        (run.dashDuration || CFG.dashTime);
      var dashSpeed = dashSpeedAt(dashMid);
      run.dashElapsed = (run.dashElapsed || 0) + dt;
      run.dashTimer = Math.max(0,
        (run.dashDuration || CFG.dashTime) - run.dashElapsed);
      run.vx = run.dashDirX * dashSpeed;
      run.vy = run.dashDirY * dashSpeed;
      run.dashGhostTimer = (run.dashGhostTimer || 0) - dt;
      if (run.dashGhostTimer <= 0) {
        run.dashGhostTimer = 0.024;
        spawnDashGhost(run);
      }
      addParticles(run, run.x, run.y, run.character.color, 2, 40);
    } else {
      var speedMult = (run.slowTimer > 0 ? 0.55 : 1) *
        (run.currentBoost > 0 ? 1.25 : 1) *
        (run.echoBoostTimer > 0 ? 1.18 : 1) *
        (s.furyHaste && run.hp < s.maxHp * 0.5 ? 1.12 : 1);
      run.vx = mx * s.speed * speedMult;
      run.vy = my * s.speed * speedMult;
      /* Empujón del contacto de jefe/mini-jefe: impulso que decae. */
      if ((run.knockbackTimer || 0) > 0) {
        run.knockbackTimer = Math.max(0, run.knockbackTimer - dt);
        run.vx += run.knockbackX || 0;
        run.vy += run.knockbackY || 0;
        var kbDecay = Math.pow(0.0015, dt);
        run.knockbackX = (run.knockbackX || 0) * kbDecay;
        run.knockbackY = (run.knockbackY || 0) * kbDecay;
        if (run.knockbackTimer <= 0) {
          run.knockbackX = 0; run.knockbackY = 0;
        }
      }
    }
    run.x += run.vx * dt;
    run.y += run.vy * dt;
    var pp = clampToArena(run.x, run.y, 18);
    run.x = pp.x; run.y = pp.y;
    run.currentBoost = Math.max(0, run.currentBoost - dt);
    if (s.regen > 0) {
      var healed = Math.min(s.maxHp - run.hp, s.regen * dt);
      run.hp += healed;
      /* Regeneración 3: el exceso se convierte en escudo. */
      if (s.overhealShield > 0 && healed < s.regen * dt) {
        var shieldCap = Math.max(s.shieldMax, s.overhealShield);
        run.shield = Math.min(shieldCap, run.shield + (s.regen * dt - healed));
      }
    }
    /* Escudo (Corazón profundo 3/5, Corazón Eterno): se regenera en calma. */
    run.shieldIdle += dt;
    var shieldDelay = s.fusionCorazon ? Math.min(3, s.shieldDelay || 6)
      : (s.shieldDelay || 6);
    var shieldRate = s.fusionCorazon ? Math.max(12, s.shieldRate || 6)
      : (s.shieldRate || 6);
    if (s.shieldMax > 0 && run.shield < s.shieldMax &&
        run.shieldIdle > shieldDelay) {
      run.shield = Math.min(s.shieldMax, run.shield + shieldRate * dt);
    }
    /* Estelas: Botas de corriente 3/5 al moverte, Impulso fugaz 3/5 al esquivar. */
    run.trailTimer -= dt;
    if (run.trailTimer <= 0) {
      if (run.dashTimer > 0 && s.dashTrail > 0) {
        run.trailTimer = 0.07;
        addFriendlyPool(run, 'trail', run.x, run.y, 34, 1.05,
          s.damage * (0.35 + s.dashTrail * 0.25));
      } else if (run.moving && s.trail > 0) {
        run.trailTimer = 0.22;
        addFriendlyPool(run, 'trail', run.x, run.y, 32, 1.15,
          s.damage * (0.22 + s.trail * 0.16));
      }
    }

    if (run.bossDeath) {
      /* Solo la muerte del Guardián: sin oleadas ni daño, recoge gemas. */
      updateBossDeath(run, dt);
      updateGems(run, dt);
      updateFx(run, dt);
      return;
    }
    updateSpawning(run, dt);
    updateAmbientHazard(run, dt);
    updateEnemies(run, dt);
    updateHazards(run, dt);
    var pp2 = clampToArena(run.x, run.y, 18);
    run.x = pp2.x; run.y = pp2.y;
    updateSkillEffects(run, dt);
    updateFriendlyPools(run, dt);
    updateSprouts(run, dt);
    updateCombat(run, dt);
    updateGems(run, dt);
    updateFx(run, dt);
  }

  /* Efectos periódicos de hitos y fusiones (pulsos, imán, órbita). */
  function updateSkillEffects(run, dt) {
    var s = run.stats;
    /* Escarcha 3 / Horizonte helado: pulso de congelación cercana.
       Los Guardianes nunca se congelan del todo: solo se ralentizan. */
    if (s.frostPulse) {
      run.frostPulseTimer -= dt;
      if (run.frostPulseTimer <= 0) {
        run.frostPulseTimer = s.fusionHorizonte ? 3.6 : 5;
        var frostR = s.frostRadius * 0.8;
        run.particles.push({ x: run.x, y: run.y, vx: 0, vy: 0, life: 0.45,
          maxLife: 0.45, color: '#a5f3fc', size: frostR, ring: true });
        run.enemies.slice().forEach(function (e) {
          if (e.dead || !isVisible(run, e) || U.dist2(run.x, run.y, e.x, e.y) > frostR * frostR) return;
          if (e.isBoss) {
            e.slowTimer = Math.max(e.slowTimer || 0, 1.4);
          } else {
            e.stunTimer = Math.max(e.stunTimer || 0,
              s.fusionHorizonte ? 1.1 : 0.85);
          }
          addParticles(run, e.x, e.y, '#a5f3fc', 3, 70);
        });
        run.events.push('voidpulse');
      }
    }
    /* Gravedad 3 / Horizonte helado: pulso que junta enemigos. */
    if (s.gravityPulse) {
      run.gravityPulseTimer -= dt;
      if (run.gravityPulseTimer <= 0) {
        run.gravityPulseTimer = s.fusionHorizonte ? 3.4 : 4.5;
        var gravR = s.gravityRadius + 70;
        run.particles.push({ x: run.x, y: run.y, vx: 0, vy: 0, life: 0.45,
          maxLife: 0.45, color: '#c4b5fd', size: gravR, ring: true });
        run.enemies.slice().forEach(function (e) {
          if (e.dead || !isVisible(run, e)) return;
          var gd = Math.hypot(run.x - e.x, run.y - e.y) || 1;
          if (gd > gravR || gd < 76) return;
          var pull = Math.min(gd - 76, 92) *
            (e.isBoss ? 0.03 : e.elite ? 0.45 : 1);
          e.x += ((run.x - e.x) / gd) * pull;
          e.y += ((run.y - e.y) / gd) * pull;
          if (s.fusionHorizonte && !e.isBoss) {
            e.slowTimer = Math.max(e.slowTimer || 0, 0.9);
          }
        });
        run.events.push('voidpulse');
      }
    }
    /* Imán de gemas 3/5: daño a enemigos dentro del radio. */
    if (s.magnetDamage > 0) {
      run.magnetTick -= dt;
      if (run.magnetTick <= 0) {
        run.magnetTick = 0.5;
        var mr = Math.min(s.magnet, 300);
        run.enemies.slice().forEach(function (e) {
          if (!e.dead && U.dist2(run.x, run.y, e.x, e.y) < mr * mr) {
            damageEnemy(run, e, s.magnetDamage * 0.5, false,
              { silent: true, noBlast: true, noOnHit: true, isDot: true, requireVisible: true });
          }
        });
      }
    }
    /* Imán de gemas 5: pulso de vacío. */
    if (s.voidPulse) {
      run.voidPulseTimer -= dt;
      if (run.voidPulseTimer <= 0) {
        run.voidPulseTimer = 6;
        run.particles.push({ x: run.x, y: run.y, vx: 0, vy: 0, life: 0.5, maxLife: 0.5,
          color: '#c084fc', size: 260, ring: true });
        run.gems.forEach(function (g) {
          var d = Math.hypot(run.x - g.x, run.y - g.y) || 1;
          if (d < 620) { g.vx = ((run.x - g.x) / d) * 620; g.vy = ((run.y - g.y) / d) * 620; }
        });
        run.enemies.slice().forEach(function (e) {
          if (e.dead || !isVisible(run, e)) return;
          var d2 = U.dist2(run.x, run.y, e.x, e.y);
          if (d2 < 260 * 260) {
            var d = Math.sqrt(d2) || 1;
            if (!e.isBoss) { e.x += ((e.x - run.x) / d) * 54; e.y += ((e.y - run.y) / d) * 54; }
            damageEnemy(run, e, s.damage * 0.6, false, { noBlast: true, noOnHit: true, requireVisible: true });
          }
        });
        run.events.push('voidpulse');
      }
    }
    /* Regeneración 5 / Corazón Eterno: pulso curativo a poca vida. */
    if (s.regenPulse) {
      run.pulseTimer -= dt;
      if (run.pulseTimer <= 0) {
        run.pulseTimer = 8;
        if (run.hp < s.maxHp * 0.55) {
          var heal = s.fusionCorazon ? 24 : 13;
          run.hp = Math.min(s.maxHp, run.hp + heal);
          addDamageNumber(run, run.x, run.y - 26, heal, false, false);
          run.particles.push({ x: run.x, y: run.y, vx: 0, vy: 0, life: 0.45, maxLife: 0.45,
            color: '#34d399', size: 160, ring: true });
          run.enemies.slice().forEach(function (e) {
            if (!e.dead && U.dist2(run.x, run.y, e.x, e.y) < 160 * 160) {
              damageEnemy(run, e, s.damage * 0.5, false, { noBlast: true, noOnHit: true, requireVisible: true });
            }
          });
          run.events.push('regenpulse');
        }
      }
    }
    /* Corriente Abisal: gemas en órbita que dañan al pasar. */
    if (s.fusionCorriente) {
      run.orbitTimer -= dt;
      if (run.orbitTimer <= 0) {
        run.orbitTimer = 0.45;
        run.enemies.slice().forEach(function (e) {
          if (!e.dead && U.dist2(run.x, run.y, e.x, e.y) < 105 * 105) {
            damageEnemy(run, e, s.damage * 0.4, false,
              { silent: true, noBlast: true, noOnHit: true, isDot: true, requireVisible: true });
          }
        });
      }
    }
  }

  /* Esquirlas del tramo actual (oleadas + Guardián o ciclo infinito):
     rendimiento del tramo + bonificación si el Guardián cayó. */
  function segmentShards(run, bossDown) {
    var bossShards = run.bossDef.final ? 20 : 10;
    return Math.round(U.shardsForRun({
      time: run.segmentTime, level: run.level,
      guardianIndex: guardianScale(run).index + 1,
      progress: bossDown ? 1 : bossProgress(run),
      kills: run.kills - run.segmentStart.kills,
      eliteKills: run.eliteKills - run.segmentStart.eliteKills,
      bossDefeated: !!bossDown, bossShards: bossShards
    }) * (run.stats.shardMult || 1) *
      (run.weeklyMods ? run.weeklyMods.shardMult : 1)) +
      (run.bonusShards - run.segmentStart.bonusShards);
  }

  /* Prepara el siguiente tramo sin tocar vida, nivel, experiencia ni build:
     limpia la arena, deja gemas/corazones y da un breve respiro. */
  function resetSegment(run, waveSeconds) {
    run.enemies.forEach(function (e) { addParticles(run, e.x, e.y, e.color, 6, 180); });
    run.enemies = [];
    run.enemyShots = [];
    run.hazards = [];
    run.chainLines = [];
    run.boss = null;
    run.bossSpawned = false;
    run.bossDefeated = false;
    run.miniBoss = null;
    run.miniBossSpawned = false;
    run.miniBossDefeated = false;
    run.bossReward = null;
    run.bossRewardClaimed = false;
    run.awaitingVictoryChoice = false;
    run.bossDeath = null;
    run.segmentTime = 0;
    run.bossAt = waveSeconds;
    run.miniBossAt = waveSeconds * MINI_BOSS_FRACTION;
    run.breatherTimer = 3.5;
    run.openingWavePending = true;
    run.pendingFormation = null;
    run.formationTimer = 13;
    run.spawnTimer = 0.55;
    run.eliteTimer = eliteFirstDelay(run);
    run.hazardTimer = 7;
    run.slowTimer = 0;
    run.hurtTimer = 0;
    run.dashBuffer = 0;
    run.sprouts = [];
    run.sproutTimer = 0.45;
    run.segmentStart = { kills: run.kills, eliteKills: run.eliteKills, bonusShards: run.bonusShards };
    run.segmentCredited = false;
  }

  /* Punto de continuación: foto de la run justo tras derrotar un
     Guardián, apuntando al siguiente. Conserva dificultad, elegibilidad
     de run completa y Guardianes ya derrotados en esta run: guardar y
     reanudar sigue siendo la misma run. El botín ya asegurado viaja solo
     como total informativo: al reanudar no se vuelve a cobrar. */
  function snapshotContinue(run, next) {
    if (!next) return null;
    return {
      version: 2,
      weekly: run.mode === 'weekly',
      weekKey: run.weekly ? run.weekly.weekKey : null,
      difficulty: run.difficulty,
      fullRunEligible: !!run.fullRunEligible,
      defeatedBossIdsInRun: (run.defeatedBossIdsInRun || []).slice(),
      characterId: run.character.id,
      worldId: next.world.id, bossId: next.boss.id,
      hp: run.hp, shield: run.shield || 0,
      level: run.level, xp: run.xp, xpNext: run.xpNext,
      pendingLevels: run.pendingLevels, rerolls: run.rerolls,
      cardsChosen: run.cardsChosen,
      build: Object.assign({}, run.build),
      buildGrades: JSON.parse(JSON.stringify(run.buildGrades || {})),
      fusionsAchieved: run.fusionsAchieved || 0,
      buildHistory: (run.buildHistory || []).slice(),
      time: run.time, kills: run.kills, eliteKills: run.eliteKills,
      bossesDefeatedInRun: run.bossesDefeatedInRun,
      lootShards: run.lootShards, lootVoid: run.lootVoid,
      bonusShards: run.bonusShards,
      damageDealt: Math.round(run.damageDealt || 0),
      miniBossKills: run.miniBossKills || 0,
      secondLightUsed: !!run.secondLightUsed,
      segment: run.segment + 1,
      savedAt: Date.now()
    };
  }

  /* Reanuda una run guardada al inicio del descenso siguiente: misma
     vida, Nvl, gemas y build (se reaplica el historial de cartas sobre
     las stats actuales del Errante y sus reliquias). */
  function restoreCheckpoint(run, cp) {
    if (!cp) return run;
    run.build = {};
    run.buildHistory = [];
    run.buildGrades = {};
    run.pendingMastery = [];
    run.restoringCheckpoint = true;
    run.cardsChosen = 0;
    run.bonusShards = 0;
    run.hp = run.stats.maxHp;
    run.shield = 0;
    run.dashStock = run.stats.dashCharges;
    (cp.buildHistory || []).forEach(function (entry) {
      AV.upgrades.apply(run, entry);
    });
    run.restoringCheckpoint = false;
    run.pendingMastery = [];
    if (cp.buildGrades && typeof cp.buildGrades === 'object') {
      run.buildGrades = JSON.parse(JSON.stringify(cp.buildGrades));
    }
    run.fusionsAchieved = cp.fusionsAchieved != null
      ? cp.fusionsAchieved : (run.fusionsAchieved || 0);
    run.build = Object.assign({}, cp.build || run.build);
    run.buildHistory = (cp.buildHistory || run.buildHistory).slice();
    run.cardsChosen = cp.cardsChosen != null ? cp.cardsChosen : run.cardsChosen;
    run.hp = Math.min(run.stats.maxHp, Math.max(1, cp.hp));
    run.shield = Math.min(600, cp.shield || 0);
    run.level = cp.level || 1;
    run.xp = cp.xp || 0;
    run.xpNext = cp.xpNext || U.xpForLevel(run.level);
    run.pendingLevels = cp.pendingLevels || 0;
    run.rerolls = cp.rerolls || 0;
    run.time = cp.time || 0;
    run.kills = cp.kills || 0;
    run.eliteKills = cp.eliteKills || 0;
    run.bossesDefeatedInRun = cp.bossesDefeatedInRun || 0;
    run.defeatedBossIdsInRun = (cp.defeatedBossIdsInRun || []).slice();
    run.fullRunEligible = cp.fullRunEligible === true;
    run.lootShards = cp.lootShards || 0;
    run.lootVoid = cp.lootVoid || 0;
    run.bonusShards = cp.bonusShards || 0;
    run.damageDealt = cp.damageDealt || 0;
    run.miniBossKills = cp.miniBossKills || 0;
    run.secondLightUsed = cp.secondLightUsed === true;
    if (run.secondLightUsed) run.secondLight = false;
    run.sprouts = [];
    run.sproutTimer = 0.45;
    run.segment = cp.segment || run.segment;
    run.segmentTime = 0;
    run.bossAt = run.bossDef.waveSeconds || CFG.bossAtSeconds;
    run.miniBossAt = run.bossAt * MINI_BOSS_FRACTION;
    run.miniBoss = null;
    run.miniBossSpawned = false;
    run.miniBossDefeated = false;
    run.breatherTimer = 3.5;
    run.openingWavePending = true;
    run.pendingFormation = null;
    run.formationTimer = 13;
    run.segmentStart = { kills: run.kills, eliteKills: run.eliteKills,
      bonusShards: run.bonusShards };
    run.segmentCredited = false;
    run.enemies = []; run.enemyShots = []; run.hazards = [];
    run.x = 0; run.y = 0; run.vx = 0; run.vy = 0;
    run.stillTime = 0; run.pressure = 0; run.slowTimer = 0; run.hurtTimer = 0;
    run.dashBuffer = 0;
    run.dashStock = Math.min(run.stats.dashCharges, Math.max(1, run.dashStock));
    run.events.length = 0;
    run.eliteTimer = eliteFirstDelay(run);
    announce(run, '▶ RUN CONTINUADA', null,
      run.difficultyDef.name + ' · ' + run.world.name +
      ' · tu vida y tu build se quedan como estaban', 2.4);
    return run;
  }

  /* Cobra la recompensa del Guardián una sola vez (◆, reliquia, desbloqueos,
     diario, bestiario y las esquirlas del tramo): queda asegurado aunque
     luego guardes el progreso, huyas en pausa o mueras. La UI la llama al
     mostrar la victoria. */
  function claimBossReward(run, save) {
    if (run.endless || !run.bossDefeated || run.bossRewardClaimed) return run.bossReward;
    run.bossRewardClaimed = true;
    if (run.mode === 'weekly') {
      /* Semanal: cae un Eco del Vacío. ◆ solo la primera vez que
         cae esa semana; repetirlo da solo esquirlas. Sin reliquia
         ni desbloquear Guardianes, mundos o dificultades. */
      var ecoNew = AV.progress.unlockBestiary(save, run.bossDef.id);
      var ecoVoid = AV.meta && run.weekly
        ? AV.meta.claimWeeklyEcoVoid(save, run.weekly, run.bossDef.id) : 0;
      run.bossRevealed = true;
      run.bossReward = {
        worldId: run.world.id, bossId: run.bossDef.id, ecoId: run.bossDef.id,
        bossName: run.bossDef.name, bossTitle: run.bossDef.title,
        difficulty: 'weekly', firstTime: ecoNew, voidFragments: ecoVoid,
        weeklyVoid: ecoVoid > 0,
        bonusVoid: 0, final: !!run.bossDef.final, bestiaryNew: ecoNew,
        relic: null, unlockedWorld: null, completedAll: false,
        weekly: true, weeklyEco: true
      };
    } else {
      run.bossReward = AV.progress.applyRunBossVictory(
        save, run.world.id, run.bossDef.id, run.difficulty);
    }
    if (run.bossReward) {
      run.lootVoid += run.bossReward.voidFragments;
      run.pendingRelic = run.bossReward.relic;
    }
    var shardMult = run.difficultyDef && run.difficultyDef.shardMult
      ? run.difficultyDef.shardMult : 1;
    var shards = Math.round(segmentShards(run, true) * shardMult);
    run.segmentCredited = true;
    run.lootShards += shards;
    save.shards += shards;
    run.bossesDefeatedInRun += 1;
    if (run.defeatedBossIdsInRun.indexOf(run.bossDef.id) < 0) {
      run.defeatedBossIdsInRun.push(run.bossDef.id);
    }
    /* Un Eco no cuenta como Guardián derrotado. */
    if (run.mode !== 'weekly') save.stats.bosses += 1;
    if (run.bossReward) run.bossReward.shards = shards;
    /* Maestría del Errante: Guardián asegurado = marca de Guardián;
       Eco asegurado = marca de Eco. */
    if (AV.meta) {
      var mastery = AV.meta.recordMastery(save, run.character.id,
        run.mode === 'weekly' ? 'miniboss' : 'guardian');
      if (mastery.unlocked.length) {
        run.masteryUnlocks = (run.masteryUnlocks || []).concat(mastery.unlocked);
        if (run.bossReward) run.bossReward.masteryUnlocks = mastery.unlocked;
      }
    }
    if (run.mode === 'weekly' && run.weekly && AV.meta) {
      var milestone = AV.meta.claimWeeklyMilestones(
        save, run.weekly, run.bossesDefeatedInRun);
      if (milestone.shards > 0) {
        run.lootShards += milestone.shards;
        if (run.bossReward) {
          run.bossReward.weeklyMilestone = milestone;
        }
      }
      AV.meta.recordWeekly(save, run.weekly,
        run.bossesDefeatedInRun, run.time);
    }
    /* Run completa: al caer el 20.º en una run que empezó en el primero
       se marca la dificultad y se abre la siguiente. Un checkpoint
       antiguo que no demuestra ese inicio no desbloquea nada. Una run
       empezada antes de La Forja Muerta que ya iba por el Corazón
       completa con sus 16 Guardianes de entonces. */
    var next = AV.progress.nextBossAfter(run.worldIndex, run.bossIndex);
    var legacyFullRun = run.defeatedBossIdsInRun.length >= 16 &&
      run.defeatedBossIdsInRun.indexOf('hambre-primera') >= 0 &&
      run.defeatedBossIdsInRun.indexOf('primer-herrero') < 0;
    if (!next && run.fullRunEligible &&
        (run.defeatedBossIdsInRun.length >= AV.progress.allBossIds().length ||
         legacyFullRun)) {
      var completion = AV.progress.completeRunDifficulty(save, run.difficulty);
      if (AV.meta) {
        var runMastery = AV.meta.recordMastery(save, run.character.id,
          'runCompleted', { difficulty: run.difficulty });
        if (runMastery.unlocked.length) {
          run.masteryUnlocks = (run.masteryUnlocks || []).concat(runMastery.unlocked);
          if (run.bossReward) {
            run.bossReward.masteryUnlocks =
              (run.bossReward.masteryUnlocks || []).concat(runMastery.unlocked);
          }
        }
      }
      if (run.bossReward && completion) {
        run.bossReward.runCompleted = true;
        run.bossReward.completionFirstTime = completion.firstTime;
        run.bossReward.unlockedDifficulty = completion.unlockedDifficulty;
      }
    }
    /* Checkpoint de Continuar run en cualquier dificultad. El Desafío
       semanal es independiente: ni crea checkpoint propio ni toca el
       de la run normal guardada, tampoco al vencer al último Guardián. */
    if (run.mode !== 'weekly') {
      save.continueRun = next ? snapshotContinue(run, next) : null;
    }
    if (run.bossReward) {
      run.bossReward.continueSaved = run.mode !== 'weekly' && !!next;
    }
    return run.bossReward;
  }

  /* «Guardar progreso» tras vencer a un Guardián: conserva el
     checkpoint de Continuar run ya creado al asegurar el botín, con su
     dificultad. No cierra la run ni vuelve a cobrar nada; la UI solo
     vuelve al menú y persiste. Infinito, el último Guardián y el
     Desafío semanal no tienen checkpoint: false. */
  function saveProgress(run, save) {
    if (!run || run.endless || run.mode === 'weekly' ||
        !run.bossDefeated) return false;
    claimBossReward(run, save);
    return !!(save.continueRun && run.bossReward && run.bossReward.continueSaved);
  }

  /* Aplica la reliquia recién recuperada a la run en curso (sin curar:
     tu vida se queda como acabaste; sube el máximo y el resto de efectos). */
  function applyRelicToRun(run, relic) {
    if (!relic) return;
    var s = run.stats;
    if (relic.id === 'corazon-ceniza') { s.maxHp += 20; s.regen += 0.35; }
    if (relic.id === 'semilla-eterna') { s.regen += 0.8; s.dashHeal += 4; s.dashCleanse = true; }
    if (relic.id === 'prisma-vacio') { s.critChance += 0.08; s.critMult += 0.5; }
    if (relic.id === 'yunque-eterno') {
      s.bossDamageMult = (s.bossDamageMult || 1) * 1.12; s.maxHp += 10;
    }
    if (relic.id === 'corona-hueca') {
      s.damage *= 1.10; s.speed *= 1.10; s.maxHp = Math.round(s.maxHp * 1.10);
      s.magnet *= 1.10; s.xpMult *= 1.10; s.dashCharges += 1; run.dashStock += 1;
    }
    run.hp = Math.min(run.hp, s.maxHp);
  }

  /* «Seguir descendiendo»: siguiente Guardián en orden (o primer Guardián
     del siguiente mundo tras el Soberano, con su reliquia ya aplicada),
     conservando vida, nivel, experiencia y build. Null si no hay siguiente. */
  function advanceToNextBoss(run, save) {
    if (run.endless) return null; /* solo la run sigue al siguiente Guardián */
    var next = AV.progress.nextBossAfter(run.worldIndex, run.bossIndex);
    if (!next) return null;
    claimBossReward(run, save);
    applyRelicToRun(run, run.pendingRelic);
    run.pendingRelic = null;
    var newWorld = next.world.id !== run.world.id;
    run.world = next.world;
    run.worldIndex = next.worldIndex;
    run.bossIndex = next.bossIndex;
    if (run.mode === 'weekly') {
      /* Siguiente descenso del desafío: el siguiente Eco de la rotación. */
      run.bossDef = weeklyEcoDef(run.weekly, next.worldIndex, next.bossIndex);
      run.bossRevealed = AV.progress.isEcoRevealed(save, run.bossDef.id);
    } else {
      run.bossDef = next.boss;
      run.bossRevealed = AV.progress.isBossDefeated(save, next.boss.id);
    }
    run.currentSelection = { worldId: next.world.id, bossId: next.boss.id, mode: run.mode, difficulty: run.difficulty };
    run.segment += 1;
    resetSegment(run, run.bossDef.waveSeconds || CFG.bossAtSeconds);
    announce(run, newWorld ? '▼ ' + next.world.name.toUpperCase() + ' ▼' : '▼ SIGUES DESCENDIENDO ▼',
      null, (run.mode === 'weekly' ? 'Siguiente Eco: ' : 'Siguiente Guardián: ') +
        (run.bossRevealed ? run.bossDef.name : '???') +
        ' · tu vida se queda como está', 2.6);
    run.events.push('announce');
    return next;
  }

  /* Cobra un ciclo infinito completado: esquirlas y récord. Sin ◆. */
  function claimEndlessReward(run, save) {
    if (!run.pendingEndless) return null;
    var pending = run.pendingEndless;
    run.pendingEndless = null;
    run.lootShards += pending.shards;
    save.shards += pending.shards;
    if (AV.meta) {
      var endlessMastery = AV.meta.recordMastery(save, run.character.id, 'guardian');
      if (endlessMastery.unlocked.length) {
        run.masteryUnlocks = (run.masteryUnlocks || []).concat(endlessMastery.unlocked);
      }
    }
    var record = AV.progress.recordEndless(save, pending.bossId, pending.cycle, run.time);
    return { cycle: pending.cycle, shards: pending.shards, record: record };
  }

  /* Cartas 1 de 3 elegidas en esta run (temporales; se mantienen al
     seguir descendiendo y se reinician al morir, huir o empezar otra
     run). No es el Nivel del Errante, que es permanente. */
  function runUpgradesCount(run) {
    if (run.cardsChosen != null) return run.cardsChosen;
    var n = 0;
    Object.keys(run.build || {}).forEach(function (id) { n += run.build[id] || 0; });
    return n;
  }

  /* Nivel real de experiencia de la partida («Nvl» en pantalla):
     empieza en 1 y sube con cada carta elegida. */
  function experienceLevel(run) {
    return 1 + runUpgradesCount(run);
  }

  /* Cierra la run (huir en pausa, morir, salir del infinito o volver al
     menú tras el último Guardián). Una sola vez.
     - Huir en pausa asegura las esquirlas del tramo en curso.
     - Morir pierde el botín del descenso donde caíste: las esquirlas
       acumuladas en ese tramo y, si el Guardián cayó pero su recompensa
       aún no estaba asegurada, sus ◆ y su reliquia. Se conserva todo lo
       ya asegurado (Guardianes/ciclos anteriores, Mejoras, reliquias y
       el Nivel del Errante, que nunca se reinicia). */
  function finishRun(run, save, cause) {
    if (run.finished) return run.summary;
    run.finished = true;
    run.over = true;
    run.cause = cause;
    var died = cause === 'death';
    var lostShards = 0, lostVoid = 0, lostRelic = null;
    if (died && run.mode !== 'weekly' && run.bossDefeated && !run.bossRewardClaimed) {
      /* El Guardián cayó pero moriste antes de asegurar su recompensa. */
      var firstTime = run.hardDifficulty
        ? !AV.progress.difficultyBonusClaimed(save, run.bossDef.id, run.difficulty)
        : !AV.progress.isBossDefeated(save, run.bossDef.id);
      lostVoid = run.hardDifficulty
        ? AV.progress.difficultyVoidBonus(run.bossDef, run.difficulty, firstTime)
        : AV.progress.bossReward(run.bossDef, firstTime);
      if (!run.hardDifficulty && run.bossDef.final && firstTime) {
        var relic = AV.data.relicById(run.world.relicId);
        if (relic && !save.relics[relic.id]) lostRelic = relic.name;
      }
      run.bossRewardClaimed = true; /* no se cobra: se perdió */
    } else {
      claimBossReward(run, save);
    }
    claimEndlessReward(run, save);
    run.bossDeath = null;
    if (!run.segmentCredited) {
      var shards = segmentShards(run, run.bossDefeated);
      run.segmentCredited = true;
      if (died) {
        lostShards = shards;
      } else {
        run.lootShards += shards;
        save.shards += shards;
      }
    }
    if (run.endless) {
      AV.progress.recordEndless(save, run.bossDef.id, run.cyclesCleared, run.time);
    }
    var next = run.endless
      ? null : AV.progress.nextBossAfter(run.worldIndex, run.bossIndex);
    var summary = {
      time: run.time, level: run.level, kills: run.kills,
      runUpgrades: runUpgradesCount(run), experienceLevel: experienceLevel(run),
      wandererLevel: AV.progress.wandererLevel(save, run.character.id),
      lostShards: lostShards, lostVoid: lostVoid, lostRelic: lostRelic,
      eliteKills: run.eliteKills, bossDefeated: run.bossesDefeatedInRun > 0,
      bossesDefeated: run.bossesDefeatedInRun, cause: cause,
      mode: run.mode, difficulty: run.difficulty,
      difficultyName: run.difficultyDef ? run.difficultyDef.name : 'Normal',
      cycle: run.cycle, cyclesCleared: run.cyclesCleared,
      hp: Math.max(0, Math.ceil(run.hp)), maxHp: Math.round(run.stats.maxHp),
      worldName: run.world.name, bossName: run.bossDef.name, bossTitle: run.bossDef.title,
      /* El Eco semanal solo se nombra si ya cayó alguna vez. */
      bossRevealed: run.mode === 'weekly'
        ? AV.progress.isEcoRevealed(save, run.bossDef.id)
        : !!(run.bossRevealed || run.bossSpawned),
      characterName: run.character.name, bossReward: run.bossReward,
      selection: { worldId: run.currentSelection.worldId, bossId: run.currentSelection.bossId,
        mode: run.mode, difficulty: run.difficulty },
      nextBoss: next && run.mode !== 'weekly'
        ? { name: next.boss.name, title: next.boss.title, worldName: next.world.name } : null,
      endlessRecord: run.endless && save.endlessRecords
        ? save.endlessRecords[run.bossDef.id] || null : null
    };
    /* Resumen v0.10.0: build, fusiones, daño, rama y código para
       compartir (solo lectura al pegarlo). Récord local por dificultad
       y Errante en run normal; récord e hitos en el semanal. */
    var branch = run.branchId && AV.meta
      ? AV.meta.branchDef(run.character.id, run.branchId) : null;
    summary.characterId = run.character.id;
    summary.branchId = run.branchId || null;
    summary.branchName = branch ? branch.name : null;
    summary.aspectName = run.aspect ? run.aspect.name : null;
    summary.build = Object.assign({}, run.build);
    summary.buildGrades = JSON.parse(JSON.stringify(run.buildGrades || {}));
    summary.fusionsAchieved = run.fusionsAchieved || 0;
    summary.mastery = AV.meta
      ? AV.meta.masteryState(save, run.character.id) : null;
    summary.masteryUnlocks = (run.masteryUnlocks || []).slice();
    summary.fusions = AV.FUSIONS.filter(function (f) {
      return run.build[f.id];
    }).map(function (f) { return f.id; });
    summary.damageDealt = Math.round(run.damageDealt || 0);
    summary.miniBossKills = run.miniBossKills || 0;
    summary.secondLightUsed = !!run.secondLightUsed;
    summary.secondLightRevived = !!run.secondLightRevived;
    summary.auraName = run.aura ? run.aura.name : null;
    summary.weekly = run.mode === 'weekly' && run.weekly ? {
      weekKey: run.weekly.weekKey, name: run.weekly.name,
      modifiers: run.weekly.modifiers.map(function (m) { return m.name; })
    } : null;
    summary.buildCode = AV.meta ? AV.meta.encodeBuild({
      characterId: run.character.id, branchId: run.branchId,
      difficulty: run.mode === 'weekly' ? 'weekly'
        : run.endless ? 'endless' : run.difficulty,
      build: run.build, buildGrades: run.buildGrades
    }) : null;
    if (run.mode === 'run' && AV.meta) {
      summary.record = AV.meta.recordRun(save, {
        difficulty: run.difficulty, characterId: run.character.id,
        guardians: run.bossesDefeatedInRun, time: run.time
      });
    }
    if (run.mode === 'weekly' && run.weekly && AV.meta) {
      summary.record = AV.meta.recordWeekly(save, run.weekly,
        run.bossesDefeatedInRun, run.time);
      var wState = AV.meta.weeklyState(save, run.weekly);
      summary.weekly.bestGuardians = wState.bestGuardians;
      summary.weekly.bestTime = wState.bestTime;
      summary.weekly.milestones = Object.assign({}, wState.milestones);
    }
    /* Huir en pausa o morir termina la run normal y borra su punto
       guardado: no hay reintento de ese Guardián suelto. Guardar
       progreso tras la victoria no pasa por aquí y lo conserva.
       El Desafío semanal nunca toca ese checkpoint: al perder o
       completarlo, el Continuar Run sigue intacto. */
    if (run.mode === 'run') save.continueRun = null;
    summary.shards = run.lootShards;
    summary.voidFragments = run.lootVoid;
    save.stats.runs += 1;
    save.stats.totalKills += run.kills;
    save.stats.bestTime = Math.max(save.stats.bestTime, run.time);
    /* bestLevel guarda el récord de cartas elegidas en una run. */
    save.stats.bestLevel = Math.max(save.stats.bestLevel, summary.runUpgrades);
    run.summary = summary;
    return summary;
  }

  /* Foto de las estadísticas reales del personaje en esta run, para la
     pestaña Estadísticas de la pausa. Sale del motor, no de la UI. */
  function playerStatsSnapshot(run) {
    var s = run.stats;
    return {
      hp: Math.max(0, Math.ceil(run.hp)),
      maxHp: Math.round(s.maxHp),
      shield: Math.max(0, Math.ceil(run.shield || 0)),
      shieldMax: Math.round(s.shieldMax || 0),
      speed: Math.round(s.speed * (run.slowTimer > 0 ? 0.55 : 1)),
      damage: Math.round(s.damage * (s.projDamageMult || 1)),
      fireRate: s.fireRate,
      projectiles: s.projectiles,
      critChance: s.critChance,
      critMult: s.critMult,
      dashCooldown: AV.CONFIG.dashCooldown * s.dashCdMult,
      dashCharges: s.dashCharges,
      dashStock: run.dashStock,
      regen: s.regen,
      armor: s.armor || 0,
      magnet: Math.round(s.magnet),
      level: experienceLevel(run),
      xpPct: Math.min(100, Math.round((run.xp / run.xpNext) * 100)),
      difficulty: run.difficulty,
      difficultyName: run.difficultyDef ? run.difficultyDef.name : 'Normal',
      worldName: run.world.name,
      bossName: run.bossRevealed ? run.bossDef.name : '???',
      bossesDefeatedInRun: run.bossesDefeatedInRun,
      kills: run.kills,
      time: run.time,
      sproutMax: s.sproutMax || 0,
      markPower: s.markPower || 0,
      pierce: s.pierce || 0,
      secondLight: !!run.secondLight,
      secondLightUsed: !!run.secondLightUsed,
      weekly: run.mode === 'weekly'
    };
  }

  AV.engine = {
    createRun: createRun, update: update, finishRun: finishRun,
    claimBossReward: claimBossReward, saveProgress: saveProgress,
    advanceToNextBoss: advanceToNextBoss,
    claimEndlessReward: claimEndlessReward, segmentShards: segmentShards,
    runUpgradesCount: runUpgradesCount, experienceLevel: experienceLevel,
    skipBossDeath: skipBossDeath, snapshotContinue: snapshotContinue,
    weeklyEcoDef: weeklyEcoDef,
    restoreCheckpoint: restoreCheckpoint, fusionCount: fusionCount,
    offensivePower: offensivePower, powerRatio: powerRatio,
    guardianScale: guardianScale, bossHpPowerScale: bossHpPowerScale,
    waveEnemyCap: waveEnemyCap,
    BOSS_DEATH_TIME: BOSS_DEATH_TIME, BOSS_DEATH_TIME_ENDLESS: BOSS_DEATH_TIME_ENDLESS,
    spawnEnemy: spawnEnemy, spawnBoss: spawnBoss,
    hurtPlayer: hurtPlayer, gainXp: gainXp, furyMult: furyMult,
    applyBurn: applyBurn, applyPoison: applyPoison, applyMark: applyMark,
    updateSprouts: updateSprouts,
    setViewport: setViewport, isVisible: isVisible, bossProgress: bossProgress,
    MINI_BOSS_FRACTION: MINI_BOSS_FRACTION, miniBossMark: miniBossMark,
    miniBossState: miniBossState, spawnMiniBoss: spawnMiniBoss,
    sunkEcoAttack: sunkEcoAttack,
    enemyHpPowerScale: enemyHpPowerScale,
    dashSpeedAt: dashSpeedAt,
    planFormation: planFormation, spawnFormation: spawnFormation,
    updateFormations: updateFormations, mergeFormation: mergeFormation,
    formationInterval: formationInterval,
    FORMATION_TYPES: FORMATION_TYPES, FORMATION_LABELS: FORMATION_LABELS,
    damageEnemy: damageEnemy, nearestEnemies: nearestEnemies,
    playerStatsSnapshot: playerStatsSnapshot,
    summonedCount: summonedCount, summonCap: summonCap,
    startBossPhaseTransition: startBossPhaseTransition
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AV;
})(typeof window !== 'undefined' ? window : globalThis);

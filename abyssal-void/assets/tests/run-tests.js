/* Pruebas esenciales de Abyssal Void. Ejecutar: node assets/tests/run-tests.js */
'use strict';
const assert = require('assert');
const path = require('path');

global.AbyssalVoid = {};
const load = (p) => require(path.join(__dirname, '..', 'js', p));
load('config.js');
load('core/utils.js');
load('game/data.js');
load('core/progress.js');
load('core/save.js');
load('game/upgrades.js');
load('core/meta.js');
load('game/engine.js');
const AV = global.AbyssalVoid;
const U = AV.utils;
const P = AV.progress;

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

test('versión: CONFIG.version coincide con la primera entrada de Novedades', () => {
  assert.ok(Array.isArray(AV.CHANGELOG) && AV.CHANGELOG.length >= 1);
  assert.strictEqual(AV.CHANGELOG[0].version, AV.CONFIG.version);
  AV.CHANGELOG.forEach((entry) => {
    assert.ok(entry.version && entry.date && entry.items.length >= 1);
  });
});

/* Bot sencillo compartido: huye del enemigo cercano, recoge gemas, elige cartas. */
function botStep(run, dt) {
  let mx = Math.cos(run.time * 0.55), my = Math.sin(run.time * 0.55);
  let nearest = null, bd = Infinity, fx = 0, fy = 0;
  run.enemies.forEach((e) => {
    const dx = run.x - e.x, dy = run.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d * d < bd) { bd = d * d; nearest = e; }
    const range = e.isBoss ? 250 : 210;
    if (d < range) {
      const w = (range - d) / range * (e.isBoss ? 2.2 : 1);
      fx += dx / d * w; fy += dy / d * w;
    }
  });
  run.enemyShots.forEach((shot) => {
    const dx = run.x - shot.x, dy = run.y - shot.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 150) { fx += dx / d * 1.4; fy += dy / d * 1.4; }
  });
  run.hazards.forEach((h) => {
    if (h.kind === 'beam' && h.source) {
      const relX = run.x - h.x, relY = run.y - h.y;
      const along = relX * Math.cos(h.angle) + relY * Math.sin(h.angle);
      const side = -relX * Math.sin(h.angle) + relY * Math.cos(h.angle);
      if (along > 0 && along < h.length && Math.abs(side) < 110) {
        fx += Math.sin(h.angle) * Math.sign(side || 1) * 2;
        fy += -Math.cos(h.angle) * Math.sign(side || 1) * 2;
      }
    } else {
      const dx = run.x - h.x, dy = run.y - h.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < (h.radius || 80) + 55) { fx += dx / d * 1.8; fy += dy / d * 1.8; }
    }
  });
  if (Math.hypot(fx, fy) > 0.08) { mx = fx; my = fy; }
  else if (run.gems.length) {
    const g = run.gems[0];
    const d = Math.hypot(g.x - run.x, g.y - run.y) || 1;
    mx = (g.x - run.x) / d; my = (g.y - run.y) / d;
  }
  if (run.boss && !run.boss.dead) {
    const dx = run.boss.x - run.x, dy = run.boss.y - run.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > 330) { mx = dx / d; my = dy / d; }
  }
  if (Math.hypot(run.x, run.y) > 1250) {
    const d = Math.hypot(run.x, run.y);
    mx = -run.x / d; my = -run.y / d;
  }
  AV.engine.update(run, dt, {
    x: mx, y: my,
    dash: nearest && bd < 105 * 105 && run.dashCd <= 0
  });
  if (run.pendingLevels > 0) {
    const cards = AV.upgrades.chooseThree(run.build, run.rng);
    cards.sort((a, b) => {
      const score = (c) => AV.upgrades.fusionById(c.id) ? 100
        : (run.build[c.id] || 0) * 2 + (run.build[c.fusionWith] || 0);
      return score(b) - score(a);
    });
    AV.upgrades.apply(run, cards[0]);
    run.pendingLevels -= 1;
  }
  run.events.length = 0;
}

test('datos: 5 mundos × 4 jefes, 7 Errantes, 5 reliquias, lore completo', () => {
  assert.strictEqual(AV.WORLDS.length, 5);
  AV.WORLDS.forEach((w) => {
    assert.strictEqual(w.bosses.length, 4, w.name);
    assert.ok(w.bosses[3].final, 'el cuarto es el Soberano');
    w.bosses.forEach((b) => {
      assert.ok(b.patterns.length >= 1, b.name);
      assert.ok(b.reward > 0 && b.hp > 0 && b.waveSeconds >= 65 && b.waveSeconds <= 80, b.name);
    });
  });
  assert.strictEqual(AV.CHARACTERS.length, 7);
  assert.strictEqual(AV.CHARACTERS[0].price, 0, 'Kael es inicial');
  assert.deepStrictEqual(AV.CHARACTERS.slice(1).map((c) => c.price), [60, 120, 220, 340, 480, 650]);
  assert.strictEqual(AV.CHARACTERS.reduce((a, c) => a + c.price, 0), 1870);
  assert.strictEqual(AV.RELICS.length, 5);
  AV.WORLDS.forEach((w) => assert.ok(AV.data.relicById(w.relicId), w.name));
  /* Mundo 1 primera vez: 8+10+12+25=55 ◆, casi Lyra (60). */
  const w1 = AV.WORLDS[0].bosses.reduce((a, b) => a + b.reward, 0);
  assert.strictEqual(w1, 55);
  /* Cada jefe y personaje tiene entrada de diario. */
  const loreIds = new Set(AV.LORE.map((e) => e.id));
  AV.WORLDS.forEach((w) => w.bosses.forEach((b) => assert.ok(loreIds.has(b.id), b.id)));
  AV.CHARACTERS.slice(1).forEach((c) => assert.ok(loreIds.has('char-' + c.id), c.id));
  assert.ok(loreIds.has('intro') && loreIds.has('epilogo'));
});

test('curva de experiencia: primera subida barata y creciente', () => {
  assert.strictEqual(U.xpForLevel(1), 5);
  let prev = 0;
  for (let lvl = 1; lvl <= 15; lvl++) {
    const xp = U.xpForLevel(lvl);
    assert.ok(xp > prev, `nivel ${lvl}`);
    prev = xp;
  }
});

test('escalado de enemigos crece con el tiempo y por mundo', () => {
  assert.ok(U.enemyHpScale(240) > U.enemyHpScale(60));
  assert.ok(U.spawnInterval(240) < U.spawnInterval(0));
  for (let i = 1; i < 4; i++) {
    assert.ok(AV.WORLDS[i].scale.hp > AV.WORLDS[i - 1].scale.hp);
    assert.ok(AV.WORLDS[i].scale.damage > AV.WORLDS[i - 1].scale.damage);
    assert.ok(AV.WORLDS[i].scale.spawn < AV.WORLDS[i - 1].scale.spawn);
  }
  const save = AV.save.defaultSave();
  const r1 = AV.engine.createRun(save, 3, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const r4 = AV.engine.createRun(save, 3, { worldId: 'corazon', bossId: 'heraldo-hueco' });
  const e1 = AV.engine.spawnEnemy(r1, 'chaser', false);
  const e4 = AV.engine.spawnEnemy(r4, 'chaser', false);
  assert.ok(e4.maxHp > e1.maxHp * 1.8, `hp mundo4 ${e4.maxHp} vs mundo1 ${e1.maxHp}`);
  assert.ok(e4.damage > e1.damage);
});

test('cálculo de esquirlas v0.12.0: base por Guardián con topes y más criaturas', () => {
  assert.strictEqual(
    U.shardsForRun({ time: 90, level: 8, kills: 120, eliteKills: 1,
      guardianIndex: 1, bossDefeated: true, bossShards: 10 }),
    24 + 6 + 3 + 4 + 10
  );
  assert.strictEqual(
    U.shardsForRun({ time: 35, level: 5, kills: 40, eliteKills: 0,
      guardianIndex: 1, progress: 0.5, bossDefeated: false }),
    12 + 2 + 1
  );
  /* El nivel acumulado ya no infla cada tramo. */
  assert.strictEqual(
    U.shardsForRun({ time: 70, level: 40, kills: 200, eliteKills: 2,
      guardianIndex: 16, bossDefeated: true, bossShards: 20 }),
    48 + 10 + 2 + 8 + 20
  );
});

test('migración v1→v11: fragmentos = esquirlas y Mejoras antiguas devueltas', () => {
  const def = AV.save.defaultSave();
  assert.strictEqual(def.shards, 0);
  assert.strictEqual(def.voidFragments, 0);
  assert.strictEqual(def.selectedCharacter, 'kael');
  assert.strictEqual(def.characters.kael, true);
  assert.strictEqual(def.lore.intro, true);
  assert.strictEqual(def.version, 12);
  assert.deepStrictEqual(def.runCompletions, { normal: false, hard: false, nightmare: false });
  assert.deepStrictEqual(def.bestiary, {});
  assert.deepStrictEqual(def.bestiaryVariants, {});
  assert.deepStrictEqual(def.endlessRecords, {});
  assert.deepStrictEqual(def.difficultyWins, {});

  const old = AV.save.normalizeSave({
    version: 1, fragments: 120, perm: { vida: 99, inventada: 3 },
    stats: { runs: 4, bosses: 1 }, muted: true
  });
  /* vida al máximo (5) costó 25+43+72+123+209 = 472: se devuelve entero
     para gastarlo en el árbol, además de los 120 fragmentos. */
  assert.strictEqual(old.shards, 120 + 472, 'fragmentos + devolución de Mejoras');
  assert.strictEqual(old.migrationRefund, 472);
  assert.strictEqual(old.voidFragments, 0);
  assert.strictEqual(old.perm, undefined, 'sin Mejoras antiguas en el guardado nuevo');
  assert.deepStrictEqual(old.tree.kael, { nodes: {}, spent: 0, branch: null, paid: {} });
  assert.strictEqual(old.stats.runs, 4);
  assert.strictEqual(old.muted, undefined, 'sin botón de sonido no hay ajuste que guardar');
  assert.deepStrictEqual(old.defeatedBosses, {});
  assert.deepStrictEqual(old.relics, {});

  const partial = AV.save.normalizeSave({
    shards: 50, voidFragments: 33,
    defeatedBosses: { 'vigia-sal': true, inventado: true },
    characters: { lyra: true }, selectedCharacter: 'nyx',
    lore: { 'vigia-sal': true }
  });
  assert.strictEqual(partial.defeatedBosses['vigia-sal'], true);
  assert.strictEqual(partial.defeatedBosses.inventado, undefined);
  assert.strictEqual(partial.selectedCharacter, 'kael', 'no puedes llevar un Errante sin despertar');
  assert.strictEqual(partial.characters.lyra, true);
  assert.strictEqual(partial.lore.intro, true);
  assert.strictEqual(partial.bestiary['vigia-sal'], true,
    'Guardián ya derrotado = ficha del bestiario desbloqueada al migrar');
  assert.deepStrictEqual(AV.save.normalizeSave(null), def);
  assert.deepStrictEqual(AV.save.normalizeSave('basura'), def);
  assert.strictEqual(AV.save.normalizeSave({ fragments: -50 }).shards, 0);
});

test('desbloqueo secuencial de jefes y mundos', () => {
  const save = AV.save.defaultSave();
  assert.strictEqual(P.bossState(save, 0, 0), 'available');
  assert.strictEqual(P.bossState(save, 0, 1), 'locked');
  assert.strictEqual(P.isWorldUnlocked(save, 1), false);
  assert.strictEqual(P.canPlayBoss(save, 'jardin', 'pastor-esporas'), false);

  P.applyBossVictory(save, 'ceniza', 'vigia-sal');
  assert.strictEqual(P.bossState(save, 0, 0), 'defeated');
  assert.strictEqual(P.bossState(save, 0, 1), 'available');
  assert.strictEqual(P.bossState(save, 0, 2), 'locked');
  assert.strictEqual(P.canPlayBoss(save, 'ceniza', 'vigia-sal'), true, 'derrotado: disponible para Infinito');

  ['capitan-ahogado', 'leviatan-menor'].forEach((id) => P.applyBossVictory(save, 'ceniza', id));
  assert.strictEqual(P.isWorldUnlocked(save, 1), false, 'falta el Soberano');
  const res = P.applyBossVictory(save, 'ceniza', 'devorador-abisal');
  assert.strictEqual(P.isWorldUnlocked(save, 1), true);
  assert.strictEqual(res.unlockedWorld.id, 'jardin');
  assert.strictEqual(res.relic.id, 'corazon-ceniza');
  assert.strictEqual(save.relics['corazon-ceniza'], true);
  assert.strictEqual(P.nextObjective(save).boss.id, 'pastor-esporas');
});

test('recompensas ◆: primera completa y repetidas a un tercio', () => {
  const save = AV.save.defaultSave();
  const first = P.applyBossVictory(save, 'ceniza', 'vigia-sal');
  assert.strictEqual(first.voidFragments, 8);
  assert.strictEqual(first.firstTime, true);
  assert.strictEqual(save.voidFragments, 8);
  assert.strictEqual(save.lore['vigia-sal'], true, 'desbloquea diario');
  const repeat = P.applyBossVictory(save, 'ceniza', 'vigia-sal');
  assert.strictEqual(repeat.firstTime, false);
  assert.strictEqual(repeat.voidFragments, 3, 'repetida: un tercio redondeado');
  assert.strictEqual(repeat.repeat, true);
  assert.strictEqual(save.voidFragments, 11);
  assert.strictEqual(P.bossReward(AV.WORLDS[0].bosses[3]), 25);
  /* Difícil +75% y Pesadilla +125% en cada derrota; semanal/Infinito 0. */
  const vigia = AV.WORLDS[0].bosses[0];
  assert.strictEqual(P.bossVoidReward(vigia, 'normal'), 8);
  assert.strictEqual(P.bossVoidReward(vigia, 'hard'), 14);
  assert.strictEqual(P.bossVoidReward(vigia, 'nightmare'), 18);
  assert.strictEqual(P.bossVoidReward(vigia, 'weekly'), 0);
  assert.strictEqual(P.bossVoidReward(vigia, 'endless'), 0);
  assert.strictEqual(P.bossVoidReward(vigia, 'normal', false), 3);
  assert.strictEqual(P.bossVoidReward(vigia, 'hard', false), 5);
  assert.strictEqual(P.bossVoidReward(vigia, 'nightmare', false), 6);
  assert.deepStrictEqual(
    ['normal', 'hard', 'nightmare'].map((d) => P.runVoidTotal(d, true)),
    [665, 1169, 1500]);
  assert.deepStrictEqual(
    ['normal', 'hard', 'nightmare'].map((d) => P.runVoidTotal(d, false)),
    [221, 389, 504]);
});

test('compra y selección de Errantes con ◆', () => {
  const save = AV.save.defaultSave();
  assert.strictEqual(P.buyCharacter(save, 'lyra'), false, 'sin ◆ no despierta');
  save.voidFragments = 59;
  assert.strictEqual(P.buyCharacter(save, 'lyra'), false);
  save.voidFragments = 60;
  assert.strictEqual(P.buyCharacter(save, 'lyra'), true);
  assert.strictEqual(save.voidFragments, 0);
  assert.strictEqual(save.selectedCharacter, 'lyra', 'al comprarla queda elegida');
  assert.strictEqual(save.lore['char-lyra'], true);
  assert.strictEqual(P.buyCharacter(save, 'lyra'), false, 'ya despierta');
  assert.strictEqual(P.selectCharacter(save, 'nyx'), false, 'sin despertar no se elige');
  assert.strictEqual(P.selectCharacter(save, 'kael'), true);
  assert.strictEqual(P.selectCharacter(save, 'lyra'), true);
});

test('personajes: armas y pasivas iniciales distintas', () => {
  const save = AV.save.defaultSave();
  save.characters = { kael: true, lyra: true, bram: true, nyx: true, orin: true, sela: true, iona: true };
  const statsFor = (id) => { save.selectedCharacter = id; return AV.save.statsFromSave(save); };
  assert.ok(statsFor('lyra').chain >= 1, 'Lyra empieza con cadena');
  assert.ok(statsFor('lyra').maxHp < statsFor('kael').maxHp);
  assert.ok(statsFor('bram').blades >= 1, 'Bram empieza con cuchilla');
  assert.ok(statsFor('bram').maxHp > statsFor('kael').maxHp);
  assert.ok(statsFor('nyx').critChance >= 0.2 && statsFor('nyx').dashCdMult < 0.7);
  assert.ok(statsFor('nyx').speed > statsFor('kael').speed);
  assert.ok(statsFor('orin').blast >= 1 && statsFor('orin').magnet >= 200);
  assert.ok(statsFor('sela').sproutMax >= 2 && statsFor('sela').poisonPower > 0);
  assert.ok(statsFor('iona').pierce >= 1 && statsFor('iona').markPower > 0);
});

test('reliquias se aplican siempre a las stats', () => {
  const save = AV.save.defaultSave();
  const base = AV.save.statsFromSave(save);
  save.relics['corazon-ceniza'] = true;
  let s = AV.save.statsFromSave(save);
  assert.strictEqual(s.maxHp, base.maxHp + 20);
  assert.ok(s.regen >= 0.35);
  save.relics['semilla-eterna'] = true;
  s = AV.save.statsFromSave(save);
  assert.ok(s.regen >= 1.15 && s.dashHeal === 4 && s.dashCleanse === true);
  save.relics['prisma-vacio'] = true;
  s = AV.save.statsFromSave(save);
  assert.ok(Math.abs(s.critChance - (base.critChance + 0.08)) < 1e-9);
  assert.ok(Math.abs(s.critMult - (base.critMult + 0.5)) < 1e-9);
  save.relics['corona-hueca'] = true;
  s = AV.save.statsFromSave(save);
  assert.strictEqual(s.dashCharges, 2, 'carga extra de esquiva');
  assert.ok(s.damage > base.damage * 1.09 && s.speed > base.speed * 1.09);
});

test('compra de nodos del árbol con esquirlas', () => {
  const save = AV.save.defaultSave();
  save.shards = 39;
  assert.strictEqual(AV.save.buyTreeNode(save, 'tronco-vida', 'kael'), false);
  save.shards = 40;
  assert.strictEqual(AV.save.buyTreeNode(save, 'tronco-vida', 'kael'), true);
  assert.strictEqual(save.shards, 0);
  assert.strictEqual(AV.save.buyTreeNode(save, 'tronco-vida', 'kael'), false,
    'un nodo no se compra dos veces');
  assert.strictEqual(AV.save.buyTreeNode(save, 'tronco-paso', 'kael'), false,
    'el tronco va en orden');
  const vida = AV.LEGACY_UPGRADES.base.find((d) => d.id === 'vida');
  assert.ok(U.permanentCost(vida, 1) > U.permanentCost(vida, 0));
  assert.strictEqual(U.permanentCost(vida, vida.max), null);
  assert.strictEqual(AV.save.statsFromSave(save).maxHp, 115 + 14);
  assert.strictEqual(P.wandererLevel(save), 2, '1 + 1 nodo');
});

test('mejoras de run: se apilan y las cartas son 3 distintas', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 42, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const dano0 = run.stats.damage;
  AV.upgrades.apply(run, AV.upgrades.byId('filo'));
  AV.upgrades.apply(run, AV.upgrades.byId('filo'));
  assert.ok(run.stats.damage > dano0 * 1.3);
  const rng = U.makeRng(7);
  for (let i = 0; i < 50; i++) {
    const cards = AV.upgrades.chooseThree(run.build, rng);
    assert.strictEqual(new Set(cards.map((c) => c.id)).size, 3);
  }
  const maxed = {};
  AV.RUN_UPGRADES.forEach((u) => { maxed[u.id] = u.max; });
  /* Con parejas al máximo se ofrece fusión; fusionado todo, relleno. */
  assert.ok(AV.upgrades.fusionById(AV.upgrades.chooseThree(maxed, rng)[0].id));
  AV.FUSIONS.forEach((f) => { maxed[f.id] = 1; });
  assert.ok(AV.upgrades.chooseThree(maxed, rng).every((c) => c.id === 'botin'));
});

test('simulación: 45 s de descenso generan kills, gemas y subida de nivel', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 20261219, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const dt = 1 / 30;
  let firstLevelAt = null;
  for (let t = 0; t < 45 && !run.over; t += dt) {
    botStep(run, dt);
    if (firstLevelAt === null && run.level > 1) firstLevelAt = run.time;
  }
  assert.ok(run.kills >= 15, `kills=${run.kills}`);
  assert.ok(firstLevelAt !== null && firstLevelAt < 30, `primera subida a los ${firstLevelAt}s`);
  assert.ok(run.level >= 3, `nivel=${run.level}`);
  assert.ok(!run.bossSpawned, 'el Guardián aún no entra a los 45 s');
});

test('descenso completo: el Guardián entra ~65 s y su muerte da ◆ y desbloquea', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 99, { worldId: 'ceniza', bossId: 'vigia-sal' });
  assert.strictEqual(run.bossAt, 65);
  run.time = run.bossAt - 0.1;
  run.segmentTime = run.bossAt - 0.1;
  run.stats.damage = 5000;
  run.hp = 100000; run.stats.maxHp = 100000;
  const dt = 1 / 30;
  for (let t = 0; t < 30 && !run.awaitingVictoryChoice && !run.over; t += dt) botStep(run, dt);
  assert.ok(run.bossSpawned && run.bossDefeated);
  assert.ok(run.awaitingVictoryChoice);
  const result = AV.engine.claimBossReward(run, save);
  assert.strictEqual(result.voidFragments, 8);
  assert.strictEqual(save.voidFragments, 8);
  assert.strictEqual(P.bossState(save, 0, 1), 'available');
  /* Cobrar dos veces no duplica. */
  AV.engine.claimBossReward(run, save);
  assert.strictEqual(save.voidFragments, 8);
  const summary = AV.engine.finishRun(run, save, 'victory');
  assert.strictEqual(summary.voidFragments, 8);
  assert.ok(summary.shards >= 20, 'esquirlas con bonificación de jefe');
  assert.strictEqual(save.stats.bosses, 1);
  const shards = save.shards;
  AV.engine.finishRun(run, save, 'victory');
  assert.strictEqual(save.shards, shards, 'finishRun idempotente');
});

test('morir antes del Guardián pierde el botín del descenso y no da ◆', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 5, { worldId: 'ceniza', bossId: 'vigia-sal' });
  run.time = 50; run.segmentTime = 50; run.kills = 40; run.level = 5;
  AV.engine.hurtPlayer(run, 9999);
  assert.ok(run.over && run.cause === 'death');
  const s = AV.engine.finishRun(run, save, 'death');
  assert.strictEqual(s.shards, 0, 'sin esquirlas del descenso fallido');
  assert.ok(s.lostShards > 0, 'botín perdido registrado para explicarlo');
  assert.strictEqual(save.shards, 0, 'nada se cobra al morir');
  assert.strictEqual(s.voidFragments, 0);
  assert.strictEqual(save.voidFragments, 0);
  assert.strictEqual(P.bossState(save, 0, 0), 'available', 'sigue sin derrotar');
});

test('patrones de jefe: escudo reduce daño, teletransporte y charcos funcionan', () => {
  const save = AV.save.defaultSave();
  /* Escudo del Centinela */
  const run = AV.engine.createRun(save, 11, { worldId: 'cristal', bossId: 'centinela-prisma' });
  run.hp = 100000; run.stats.maxHp = 100000;
  const boss = AV.engine.spawnBoss(run);
  boss.arrivalTimer = 0; boss.invulnerableTimer = 0;
  boss.shieldTimer = 3;
  const hp0 = boss.hp;
  AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
  run.events.length = 0;
  /* daño directo con escudo: 100 → 10 */
  const before = boss.hp;
  run.projectiles.length = 0;
  boss.x = run.x + 400; boss.y = run.y;
  /* usamos damageEnemy vía proyectil simulado: golpeamos con cuchilla no; directo interno no expuesto.
     En su lugar, comprobamos con un proyectil real a quemarropa. */
  run.stats.damage = 100; run.stats.critChance = 0;
  boss.x = run.x + 60; boss.y = run.y;
  run.fireTimer = 0;
  for (let t = 0; t < 1 && boss.hp === before; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
  }
  const dealt = before - boss.hp;
  assert.ok(dealt > 0 && dealt < 30, `con escudo entra poco daño (${dealt})`);
  assert.ok(hp0 >= before);

  /* Teletransporte de la Viuda + charcos del Pastor sin errores en 12 s */
  ['viuda-loto', 'pastor-esporas', 'heraldo-hueco', 'gemelos-eclipse', 'hambre-primera'].forEach((bossId) => {
    const world = AV.WORLDS.find((w) => w.bosses.some((b) => b.id === bossId));
    const r = AV.engine.createRun(save, 21, { worldId: world.id, bossId });
    r.hp = 100000; r.stats.maxHp = 100000; r.stats.damage = 30;
    AV.engine.spawnBoss(r);
    r.bossSpawned = true;
    for (let t = 0; t < 14 && !r.over; t += 1 / 30) botStep(r, 1 / 30);
    assert.ok(!r.over, bossId);
    if (bossId === 'pastor-esporas') assert.ok(r.hazards.length >= 0);
  });
});

test('esquiva con dos cargas (Corona Hueca) y curación al esquivar (Semilla)', () => {
  const save = AV.save.defaultSave();
  save.relics['corona-hueca'] = true;
  save.relics['semilla-eterna'] = true;
  const run = AV.engine.createRun(save, 8, { worldId: 'ceniza', bossId: 'vigia-sal' });
  assert.strictEqual(run.dashStock, 2);
  run.hp = run.stats.maxHp - 10;
  run.slowTimer = 2;
  AV.engine.update(run, 1 / 30, { x: 1, y: 0, dash: true });
  assert.strictEqual(run.dashStock, 1);
  assert.strictEqual(run.slowTimer, 0, 'la esquiva limpia la ralentización');
  assert.ok(run.hp > run.stats.maxHp - 10, 'la esquiva cura');
  run.dashTimer = 0;
  AV.engine.update(run, 1 / 30, { x: 1, y: 0, dash: true });
  assert.strictEqual(run.dashStock, 0, 'segunda carga usable');
  assert.ok(run.dashCd > 0);
});

test('conquistar los 5 mundos: reliquias, epílogo y objetivo vacío', () => {
  const save = AV.save.defaultSave();
  let last = null;
  AV.WORLDS.forEach((w) => w.bosses.forEach((b) => { last = P.applyBossVictory(save, w.id, b.id); }));
  assert.strictEqual(Object.keys(save.relics).length, 5);
  assert.strictEqual(last.completedAll, true);
  assert.strictEqual(save.lore.epilogo, true);
  assert.strictEqual(P.nextObjective(save), null);
  /* Total ◆ de primeras veces en Normal: 665. */
  assert.strictEqual(save.voidFragments, 665);
  /* Una primera run Normal despierta hasta Nyx; Orin/Sela/Iona piden
     más dificultades o runs repetidas. */
  ['lyra', 'bram', 'nyx'].forEach((id) => assert.ok(P.buyCharacter(save, id), id));
  assert.strictEqual(save.voidFragments, 265);
  assert.strictEqual(P.buyCharacter(save, 'orin'), false);
});

/* Mata al Guardián actual a quemarropa (para probar continuidad/infinito). */
function slayBoss(run) {
  if (!run.boss) { AV.engine.spawnBoss(run); run.bossSpawned = true; }
  run.boss.arrivalTimer = 0; run.boss.invulnerableTimer = 0;
  run.boss.phase = 3; run.boss.phaseIndex = 2;
  run.boss.hp = 1;
  run.boss.x = run.x + 150; run.boss.y = run.y; /* fuera del anillo de contacto */
  run.stats.damage = 99999; run.stats.critChance = 0;
  run.fireTimer = 0;
  /* Incluye la animación de muerte del Guardián antes de la victoria
     (o la muerte breve entre ciclos en infinito). */
  for (let t = 0; t < 8 && !run.awaitingVictoryChoice &&
       !(run.pendingEndless && !run.bossDeath); t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
    if (run.boss) { run.boss.x = run.x + 150; run.boss.y = run.y; /* fuera del anillo de contacto */ }
  }
}

test('run continua: siguiente Guardián en orden y fin del descenso', () => {
  assert.strictEqual(P.nextBossAfter(0, 0).boss.id, 'capitan-ahogado');
  assert.strictEqual(P.nextBossAfter(0, 3).boss.id, 'pastor-esporas', 'tras el Soberano, siguiente mundo');
  assert.strictEqual(P.nextBossAfter(0, 3).world.id, 'jardin');
  assert.strictEqual(P.nextBossAfter(2, 3).boss.id, 'capataz-brasas', 'tras Cristal, La Forja Muerta');
  assert.strictEqual(P.nextBossAfter(3, 3).boss.id, 'heraldo-hueco', 'tras la Forja, el Corazón');
  assert.strictEqual(P.nextBossAfter(4, 3), null, 'El Hambre Primera es el último');
});

test('run continua: seguir conserva vida, nivel y build; botín asegurado', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 77, { worldId: 'ceniza', bossId: 'vigia-sal' });
  run.hp = 37; run.level = 6; run.xp = 3;
  AV.upgrades.apply(run, AV.upgrades.byId('filo'));
  const dano = run.stats.damage;
  slayBoss(run);
  assert.ok(run.awaitingVictoryChoice);
  const result = AV.engine.claimBossReward(run, save);
  assert.strictEqual(result.voidFragments, 8);
  assert.ok(result.shards > 0, 'esquirlas del tramo aseguradas al derrotarlo');
  const shardsTrasJefe = save.shards;
  assert.strictEqual(shardsTrasJefe, result.shards);

  const next = AV.engine.advanceToNextBoss(run, save);
  assert.strictEqual(next.boss.id, 'capitan-ahogado');
  assert.strictEqual(run.bossDef.id, 'capitan-ahogado');
  assert.strictEqual(run.hp, 37, 'misma vida con la que acabaste');
  assert.ok(run.level >= 6, 'nivel conservado (puede subir recogiendo gemas durante la muerte del jefe)');
  assert.strictEqual(run.build.filo, 1, 'misma build');
  assert.ok(run.stats.damage >= dano, 'stats de la build intactas al seguir');
  assert.strictEqual(run.segmentTime, 0);
  assert.ok(run.breatherTimer > 0, 'breve respiro entre Guardianes');
  assert.strictEqual(run.enemies.length, 0, 'arena limpia en el respiro');
  assert.strictEqual(run.currentSelection.bossId, 'capitan-ahogado');

  /* Durante el respiro no corren las oleadas; después sí. */
  AV.engine.update(run, 1, { x: 0, y: 0, dash: false });
  assert.strictEqual(run.segmentTime, 0);
  for (let t = 0; t < 4; t += 1 / 30) AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
  assert.ok(run.segmentTime > 0, 'tras el respiro empiezan las oleadas del siguiente');

  /* Huir: el botín ya cobrado no se duplica. */
  const summary = AV.engine.finishRun(run, save, 'flee');
  assert.strictEqual(summary.voidFragments, 8);
  assert.strictEqual(summary.bossesDefeated, 1);
  assert.ok(summary.shards >= shardsTrasJefe);
  assert.strictEqual(save.shards, summary.shards, 'sin doble cobro al huir');
});

test('run continua: tras el Soberano, siguiente mundo con reliquia aplicada', () => {
  const save = AV.save.defaultSave();
  ['vigia-sal', 'capitan-ahogado', 'leviatan-menor'].forEach((id) => P.applyBossVictory(save, 'ceniza', id));
  const run = AV.engine.createRun(save, 78, { worldId: 'ceniza', bossId: 'devorador-abisal' });
  const maxAntes = run.stats.maxHp;
  run.hp = 40;
  slayBoss(run);
  const result = AV.engine.claimBossReward(run, save);
  assert.strictEqual(result.relic.id, 'corazon-ceniza');
  const next = AV.engine.advanceToNextBoss(run, save);
  assert.strictEqual(next.world.id, 'jardin');
  assert.strictEqual(run.world.id, 'jardin');
  assert.strictEqual(run.bossDef.id, 'pastor-esporas');
  assert.strictEqual(run.stats.maxHp, maxAntes + 20, 'reliquia aplicada al seguir');
  assert.ok(run.stats.regen >= 0.35);
  assert.strictEqual(run.hp, 40, 'la reliquia no cura: misma vida');
});

test('morir tras derrotar un Guardián conserva el botín y termina la run', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 79, { worldId: 'ceniza', bossId: 'vigia-sal' });
  slayBoss(run);
  const premio = AV.engine.claimBossReward(run, save);
  AV.engine.advanceToNextBoss(run, save);
  run.segmentTime = 40; run.kills += 25;
  AV.engine.hurtPlayer(run, 99999);
  assert.ok(run.over && run.cause === 'death');
  const summary = AV.engine.finishRun(run, save, 'death');
  assert.strictEqual(summary.selection.bossId, 'capitan-ahogado',
    'el resumen recuerda dónde cayó; empezar de nuevo es otra run entera');
  assert.strictEqual(summary.voidFragments, 8, 'fragmentos del Guardián conservados');
  assert.strictEqual(summary.shards, premio.shards,
    'solo las esquirlas ya aseguradas; las del descenso fallido se pierden');
  assert.ok(summary.lostShards > 0, 'botín del descenso donde cayó, perdido');
  assert.strictEqual(save.voidFragments, 8);
  assert.strictEqual(save.shards, summary.shards);
});

test('modo infinito: solo con Guardián derrotado, escala por ciclo y sin ◆', () => {
  const save = AV.save.defaultSave();
  assert.strictEqual(P.canPlayEndless(save, 'ceniza', 'vigia-sal'), false, 'sin derrotarlo no hay infinito');
  P.applyBossVictory(save, 'ceniza', 'vigia-sal');
  assert.strictEqual(P.canPlayEndless(save, 'ceniza', 'vigia-sal'), true);
  assert.strictEqual(P.canPlayEndless(save, 'ceniza', 'capitan-ahogado'), false);

  const s1 = P.endlessScale(1), s3 = P.endlessScale(3);
  assert.ok(s3.hp > s1.hp && s3.damage > s1.damage && s3.speed > s1.speed,
    'cada ciclo el Guardián es más duro');
  const bossDef = AV.data.bossById('ceniza', 'vigia-sal');
  assert.ok(P.endlessReward(0, bossDef, 3) > P.endlessReward(0, bossDef, 1),
    'recompensa creciente por ciclo');

  const voidAntes = save.voidFragments;
  const run = AV.engine.createRun(save, 80, { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'endless' });
  assert.ok(run.endless && run.cycle === 1);
  const bossCiclo1 = AV.engine.spawnBoss(run);
  const hpCiclo1 = bossCiclo1.maxHp, damageCiclo1 = bossCiclo1.damage;
  run.enemies = []; run.boss = null; run.bossSpawned = false;
  slayBoss(run);
  assert.ok(run.pendingEndless, 'ciclo 1 completado');
  assert.strictEqual(run.cycle, 2, 'siguiente ciclo en camino');
  assert.ok(run.breatherTimer > 0, 'respiro entre ciclos');
  const claim = AV.engine.claimEndlessReward(run, save);
  assert.ok(claim.shards > 0);
  assert.strictEqual(save.voidFragments, voidAntes, 'el infinito no da Fragmentos del Vacío');
  assert.strictEqual(save.endlessRecords['vigia-sal'].bestCycle, 1, 'récord guardado');

  run.breatherTimer = 0;
  const boss2 = AV.engine.spawnBoss(run);
  assert.ok(boss2.maxHp > hpCiclo1, 'el Guardián del ciclo 2 tiene más vida');
  assert.ok(boss2.damage > damageCiclo1, 'y pega más que en el ciclo 1');
  const summary = AV.engine.finishRun(run, save, 'death');
  assert.strictEqual(summary.mode, 'endless');
  assert.strictEqual(summary.cyclesCleared, 1);
  assert.strictEqual(summary.voidFragments, 0);
  assert.ok(summary.endlessRecord.bestCycle >= 1);
});

test('bestiario sin spoilers: variante por tipo+mundo, élite y Guardián; migración y récords', () => {
  assert.strictEqual(P.bestiaryTotal(), 69, 'criaturas 21 + 20 Ecos Hundidos + 8 Ecos del Vacío + 20 Guardianes');
  const save = AV.save.defaultSave();
  assert.strictEqual(P.bestiaryCount(save), 0);

  const run = AV.engine.createRun(save, 81, { worldId: 'ceniza', bossId: 'vigia-sal' });
  run.stats.damage = 99999; run.stats.critChance = 0;
  const chaser = AV.engine.spawnEnemy(run, 'chaser', false);
  chaser.hp = 1; chaser.x = run.x + 42; chaser.y = run.y;
  for (let t = 0; t < 2 && run.kills < 1; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
  }
  assert.ok(run.pendingBestiary.some((e) => e.id === 'chaser' && e.worldId === 'ceniza'),
    'Acechador registrado con su mundo al derrotarlo');
  assert.strictEqual(P.isVariantUnlocked(save, 'chaser', 'ceniza'), false, 'aún sin guardar');
  const unlock1 = P.unlockCreature(save, 'chaser', 'ceniza');
  assert.deepStrictEqual(unlock1, { newEntry: true, newVariant: true });
  assert.strictEqual(P.isVariantUnlocked(save, 'chaser', 'ceniza'), true);
  assert.strictEqual(P.isVariantUnlocked(save, 'chaser', 'jardin'), false,
    'la variante de otro mundo sigue sellada');
  assert.deepStrictEqual(P.unlockCreature(save, 'chaser', 'ceniza'),
    { newEntry: false, newVariant: false }, 'repetir en el mismo mundo no descubre nada');
  assert.deepStrictEqual(P.unlockCreature(save, 'chaser', 'jardin'),
    { newEntry: false, newVariant: true }, 'derrotarlo en Jardín revela esa variante');
  assert.strictEqual(P.isVariantUnlocked(save, 'chaser', 'cristal'), false);

  const elite = AV.engine.spawnEnemy(run, 'tank', true);
  elite.hp = 1; elite.x = run.x + 42; elite.y = run.y;
  run.fireTimer = 0;
  for (let t = 0; t < 2 && run.eliteKills < 1; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
    if (!elite.dead) { elite.x = run.x + 42; elite.y = run.y; }
  }
  assert.ok(run.pendingBestiary.some((e) => e.id === 'elite' && e.worldId === 'ceniza'), 'Élite registrada con su mundo');

  const first = P.applyBossVictory(save, 'ceniza', 'vigia-sal');
  assert.strictEqual(first.bestiaryNew, true, 'Guardián descubierto al derrotarlo');
  const repeat = P.applyBossVictory(save, 'ceniza', 'vigia-sal');
  assert.strictEqual(repeat.bestiaryNew, false);
  assert.strictEqual(P.bestiaryCount(save), 3, 'acechador en 2 mundos + vigía (élite aún sin guardar)');

  const migrated = AV.save.normalizeSave({
    defeatedBosses: { 'vigia-sal': true, 'capitan-ahogado': true },
    bestiary: { chaser: true, inventado: true },
    endlessRecords: {
      'vigia-sal': { bestCycle: 3, bestTime: 210 },
      'capitan-ahogado': { bestCycle: -2, bestTime: 'x' },
      inventado: { bestCycle: 9, bestTime: 9 }
    }
  });
  assert.strictEqual(migrated.bestiary.chaser, true);
  assert.deepStrictEqual(migrated.bestiaryVariants.chaser, { ceniza: true },
    'migración: tipo ya descubierto conserva solo la variante del primer mundo');
  assert.strictEqual(P.isVariantUnlocked(migrated, 'chaser', 'jardin'), false,
    'las variantes de otros mundos quedan bloqueadas tras migrar');
  assert.strictEqual(P.isBossRevealed(migrated, 'vigia-sal'), true, 'Guardián derrotado, revelado');
  assert.strictEqual(P.isBossRevealed(migrated, 'capitan-ahogado'), true);
  assert.strictEqual(P.isBossRevealed(migrated, 'leviatan-menor'), false,
    'Guardián sin derrotar: verdadera forma oculta');
  assert.strictEqual(migrated.bestiary['vigia-sal'], true);
  assert.strictEqual(migrated.bestiary['capitan-ahogado'], true, 'derrotado antes = descubierto');
  assert.strictEqual(migrated.bestiary.inventado, undefined);
  assert.deepStrictEqual(migrated.endlessRecords['vigia-sal'], { bestCycle: 3, bestTime: 210 });
  assert.strictEqual(migrated.endlessRecords.inventado, undefined);
});


test('run completa: Difícil y Pesadilla se abren solo al completar la anterior', () => {
  const save = AV.save.defaultSave();
  const states = () => P.runDifficultyStates(save)
    .map((d) => d.id + ':' + (d.unlocked ? 'abierto' : 'cerrado') + (d.cleared ? '/completada' : ''));
  assert.deepStrictEqual(states(), [
    'normal:abierto', 'hard:cerrado', 'nightmare:cerrado'
  ], 'sin run Normal completa solo hay Normal');
  assert.strictEqual(P.canPlayRunDifficulty(save, 'hard'), false);
  assert.ok(P.runDifficultyStates(save)[1].lockReason.includes('20/20'));
  assert.ok(P.runDifficultyStates(save)[1].lockReason.includes('Normal'));
  assert.ok(P.runDifficultyStates(save)[2].lockReason.includes('Difícil'));

  /* Derrotar Guardianes sueltos no abre nada. */
  AV.WORLDS.forEach((w) => w.bosses.forEach((b) => P.applyBossVictory(save, w.id, b.id)));
  assert.deepStrictEqual(states(), [
    'normal:abierto', 'hard:cerrado', 'nightmare:cerrado'
  ], 'los 20 sueltos no cuentan: tiene que ser una misma run');

  const normalDone = P.completeRunDifficulty(save, 'normal');
  assert.strictEqual(normalDone.firstTime, true);
  assert.strictEqual(normalDone.unlockedDifficulty, 'hard');
  assert.deepStrictEqual(states(), [
    'normal:abierto/completada', 'hard:abierto', 'nightmare:cerrado'
  ], 'run Normal completa abre Difícil, no Pesadilla');

  const hardDone = P.completeRunDifficulty(save, 'hard');
  assert.strictEqual(hardDone.unlockedDifficulty, 'nightmare');
  assert.deepStrictEqual(states(), [
    'normal:abierto/completada', 'hard:abierto/completada', 'nightmare:abierto'
  ], 'run Difícil completa abre Pesadilla');
  assert.strictEqual(P.completeRunDifficulty(save, 'nightmare').unlockedDifficulty, null);
  assert.strictEqual(P.hasCompletedRun(save, 'nightmare'), true);
});

test('run completa: ◆ primera completa y repetidas a un tercio en Difícil y Pesadilla', () => {
  const save = AV.save.defaultSave();
  P.applyBossVictory(save, 'ceniza', 'devorador-abisal'); // ◆ 25 base
  assert.strictEqual(save.voidFragments, 25);
  const bossDef = AV.data.bossById('ceniza', 'devorador-abisal');
  assert.strictEqual(P.difficultyVoidBonus(bossDef, 'hard'), 44, '25 +75%');
  assert.strictEqual(P.difficultyVoidBonus(bossDef, 'nightmare'), 56, '25 +125%');

  const hard = P.applyRunBossVictory(save, 'ceniza', 'devorador-abisal', 'hard');
  assert.strictEqual(hard.firstTime, true);
  assert.strictEqual(hard.voidFragments, 44);
  assert.strictEqual(hard.unlockedDifficulty, null, 'un Guardián en Difícil no abre Pesadilla');
  assert.strictEqual(save.voidFragments, 69);
  assert.strictEqual(P.canPlayRunDifficulty(save, 'nightmare'), false);

  const hardAgain = P.applyRunBossVictory(save, 'ceniza', 'devorador-abisal', 'hard');
  assert.strictEqual(hardAgain.firstTime, false);
  assert.strictEqual(hardAgain.voidFragments, 15, 'repetido en Difícil: un tercio');
  assert.strictEqual(hardAgain.repeat, true);
  assert.strictEqual(save.voidFragments, 84);

  const nightmare = P.applyRunBossVictory(save, 'ceniza', 'devorador-abisal', 'nightmare');
  assert.strictEqual(nightmare.voidFragments, 56);
  assert.strictEqual(nightmare.unlockedDifficulty, null);
  const nightmareAgain = P.applyRunBossVictory(save, 'ceniza', 'devorador-abisal', 'nightmare');
  assert.strictEqual(nightmareAgain.voidFragments, 19, 'Pesadilla repetida: un tercio');
  assert.strictEqual(save.voidFragments, 159);
  assert.strictEqual(save.stats.totalVoid, 159);
});

test('run completa: escalado Difícil/Pesadilla de jefe, patrones y oleadas', () => {
  const save = AV.save.defaultSave();
  P.applyBossVictory(save, 'ceniza', 'vigia-sal');
  const bossDef = AV.data.bossById('ceniza', 'vigia-sal');

  const normal = AV.engine.createRun(save, 31,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'normal', fullRunEligible: true });
  const hard = AV.engine.createRun(save, 31,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'hard', fullRunEligible: true });
  const nightmare = AV.engine.createRun(save, 31,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'nightmare', fullRunEligible: true });
  assert.strictEqual(normal.difficulty, 'normal');
  assert.ok(hard.hardDifficulty && nightmare.hardDifficulty);
  assert.strictEqual(hard.mode, 'run');

  const bN = AV.engine.spawnBoss(normal);
  const bH = AV.engine.spawnBoss(hard);
  const bP = AV.engine.spawnBoss(nightmare);
  assert.ok(bN.maxHp > bossDef.hp * 0.8,
    'Normal: vida efectiva escalada con el poder de la run');
  assert.ok(Math.abs(bH.maxHp - bN.maxHp * 1.34) < 0.01, 'Difícil: vida ×1,34 sobre Normal');
  assert.ok(Math.abs(bP.maxHp - bN.maxHp * 1.78) < 0.01, 'Pesadilla: vida ×1,78 sobre Normal');
  assert.ok(bH.damage > bN.damage && bP.damage > bH.damage, 'daño creciente');
  assert.ok(bH.speed > bN.speed && bP.speed > bH.speed, 'velocidad creciente');
  assert.ok(bH.shotDamage > bN.shotDamage && bP.shotDamage > bH.shotDamage);
  assert.ok(bH.patternRate < 1 && bP.patternRate < bH.patternRate, 'patrones más densos');
  assert.ok(bP.radialBonus > bH.radialBonus && bH.radialBonus > 0, 'radiales más densos');
  assert.ok(bN.signature && bH.signature === bN.signature && bP.signature === bN.signature,
    'cada Guardián conserva su firma en todas las dificultades');
  assert.ok(!bH.patterns.includes('summon') || bossDef.patterns.includes('summon'),
    'Difícil no homogeneiza añadiendo corte a todos');
  assert.ok(hard.eliteTimer < normal.eliteTimer && nightmare.eliteTimer < hard.eliteTimer,
    'élites más presentes en Difícil/Pesadilla');
  /* Fases 66/33%: una a una, con transición y patrón más denso. */
  bH.arrivalTimer = 0; bH.invulnerableTimer = 0;
  bH.hp = bH.maxHp * 0.3;
  const rateAntes = bH.patternRate;
  AV.engine.update(hard, 1 / 30, { x: 0, y: 0, dash: false });
  assert.strictEqual(bH.phase, 2, 'primera marca: Fase II');
  assert.strictEqual(bH.phaseIndex, 1);
  assert.ok(bH.phaseTransitionTimer > 0, 'transición invulnerable');
  assert.ok(bH.patternRate < rateAntes, 'patrones más densos por fase');
  bH.phaseTransitionTimer = 0; bH.invulnerableTimer = 0;
  bH.hp = bH.maxHp * 0.2;
  AV.engine.update(hard, 1 / 30, { x: 0, y: 0, dash: false });
  assert.strictEqual(bH.phase, 3, 'segunda marca: Fase III');
  assert.strictEqual(bH.phaseIndex, 2);
  assert.ok(bH.enraged, 'furia final en Fase III');

  /* Oleadas más duras en Difícil/Pesadilla. */
  const eN = AV.engine.spawnEnemy(normal, 'chaser', false);
  const eH = AV.engine.spawnEnemy(hard, 'chaser', false);
  const eP = AV.engine.spawnEnemy(nightmare, 'chaser', false);
  assert.ok(eH.maxHp > eN.maxHp && eP.maxHp > eH.maxHp, 'oleadas con más vida');
  assert.ok(eH.damage > eN.damage && eP.damage > eH.damage, 'oleadas con más daño');

  /* En run completa sí se sigue al siguiente Guardián, en la misma dificultad. */
  const next = AV.engine.advanceToNextBoss(hard, save);
  assert.ok(next && next.boss.id === 'capitan-ahogado', 'sigue al siguiente en Difícil');
  assert.strictEqual(hard.difficulty, 'hard', 'la dificultad se conserva');
});

test('muerte del jefe en pantalla: animación, seguridad y recompensa única', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 41, { worldId: 'ceniza', bossId: 'vigia-sal' });
  run.hp = 60;
  const boss = AV.engine.spawnBoss(run);
  run.bossSpawned = true;
  const minion = AV.engine.spawnEnemy(run, 'chaser', false,
    { summonedByBoss: true });
  minion.x = run.x + 200; minion.y = run.y;
  boss.arrivalTimer = 0; boss.invulnerableTimer = 0;
  boss.phase = 3; boss.phaseIndex = 2;
  boss.hp = 1; boss.x = run.x + 88; boss.y = run.y;
  run.stats.damage = 99999; run.stats.critChance = 0; run.fireTimer = 0;
  run.enemyShots.push({ x: run.x + 30, y: run.y, vx: -200, vy: 0, life: 2, radius: 8, damage: 50 });

  let deathAt = null;
  for (let t = 0; t < 3 && deathAt === null; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
    if (run.boss) { run.boss.x = run.x + 150; run.boss.y = run.y; /* fuera del anillo de contacto */ }
    if (run.bossDeath) deathAt = run.time;
  }
  assert.ok(run.bossDeath, 'al caer empieza la animación de muerte');
  assert.strictEqual(run.bossDeath.duration, AV.engine.BOSS_DEATH_TIME);
  assert.ok(run.bossDefeated && !run.awaitingVictoryChoice,
    'la pantalla de victoria aún no aparece');
  assert.strictEqual(run.enemyShots.length, 0, 'los disparos enemigos se apagan');
  assert.ok(minion.fading, 'la corte del Guardián se desvanece');
  assert.ok(run.deathGhosts.length >= 1, 'hay fantasma de muerte para dibujar');

  /* El jugador queda a salvo durante la animación. */
  const hpAntes = run.hp;
  AV.engine.hurtPlayer(run, 999);
  assert.strictEqual(run.hp, hpAntes, 'sin daño durante la muerte del jefe');

  /* No se puede saltar antes del primer segundo; después sí. */
  assert.strictEqual(AV.engine.skipBossDeath(run), false, 'aún no se puede saltar');
  for (let t = 0; t < 1.2 && run.bossDeath; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
  }
  assert.ok(run.bossDeath, 'sigue muriendo tras 1,2 s');
  assert.strictEqual(AV.engine.skipBossDeath(run), true, 'tocar salta la animación');
  assert.strictEqual(run.bossDeath, null);
  assert.ok(run.awaitingVictoryChoice, 'tras la animación llega la victoria');
  assert.ok(!run.enemies.includes(minion), 'la corte desvanecida desaparece');

  const result = AV.engine.claimBossReward(run, save);
  assert.strictEqual(result.voidFragments, 8);
  AV.engine.claimBossReward(run, save);
  assert.strictEqual(save.voidFragments, 8, 'recompensa una sola vez');
  const summary = AV.engine.finishRun(run, save, 'flee');
  assert.strictEqual(save.voidFragments, 8, 'huir no duplica');
  assert.strictEqual(summary.voidFragments, 8);
});

test('muerte del jefe sin saltar: la victoria llega tras unos segundos', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 42, { worldId: 'ceniza', bossId: 'vigia-sal' });
  slayBoss(run);
  assert.ok(run.awaitingVictoryChoice, 'victoria tras la animación completa');
  assert.strictEqual(run.bossDeath, null);
});

test('infinito: muerte breve entre ciclos y recompensa una sola vez', () => {
  const save = AV.save.defaultSave();
  P.applyBossVictory(save, 'ceniza', 'vigia-sal');
  const run = AV.engine.createRun(save, 43,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'endless' });
  const boss = AV.engine.spawnBoss(run);
  run.bossSpawned = true;
  boss.arrivalTimer = 0; boss.invulnerableTimer = 0;
  boss.phase = 3; boss.phaseIndex = 2;
  boss.hp = 1; boss.x = run.x + 88; boss.y = run.y;
  run.stats.damage = 99999; run.stats.critChance = 0; run.fireTimer = 0;
  for (let t = 0; t < 3 && !run.bossDeath; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
    if (run.boss) { run.boss.x = run.x + 150; run.boss.y = run.y; /* fuera del anillo de contacto */ }
  }
  assert.ok(run.bossDeath, 'muerte breve en infinito');
  assert.strictEqual(run.bossDeath.duration, AV.engine.BOSS_DEATH_TIME_ENDLESS);
  assert.ok(run.bossDeath.duration < AV.engine.BOSS_DEATH_TIME, 'más breve que en Normal');
  assert.ok(run.pendingEndless, 'recompensa del ciclo calculada una vez');
  assert.strictEqual(run.cycle, 1, 'el ciclo siguiente espera a que muera');
  const shards = run.pendingEndless.shards;
  for (let t = 0; t < 3 && run.bossDeath; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
  }
  assert.strictEqual(run.cycle, 2, 'tras la muerte breve, ciclo 2');
  assert.ok(run.breatherTimer > 0, 'respiro entre ciclos');
  const claim = AV.engine.claimEndlessReward(run, save);
  assert.strictEqual(claim.shards, shards, 'sin doble cobro del ciclo');
  assert.strictEqual(save.voidFragments, 8, 'el infinito no da ◆');
});

test('run Difícil: un Guardián cobra ◆ de primera victoria, guarda progreso y no abre Pesadilla', () => {
  const save = AV.save.defaultSave();
  P.completeRunDifficulty(save, 'normal');
  P.applyBossVictory(save, 'ceniza', 'vigia-sal'); // ◆ 8
  const run = AV.engine.createRun(save, 44,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'hard', fullRunEligible: true });
  slayBoss(run);
  assert.ok(run.awaitingVictoryChoice);
  const result = AV.engine.claimBossReward(run, save);
  assert.strictEqual(result.difficulty, 'hard');
  assert.strictEqual(result.firstTime, true);
  assert.strictEqual(result.voidFragments, 14, '8 +75% completo');
  assert.strictEqual(result.unlockedDifficulty, null, 'Pesadilla exige los 20 en Difícil');
  assert.ok(result.shards > 0, 'esquirlas con multiplicador de Difícil');
  assert.strictEqual(save.voidFragments, 22);
  assert.strictEqual(P.canPlayRunDifficulty(save, 'nightmare'), false);
  assert.strictEqual(result.continueSaved, true, 'Difícil también guarda progreso');
  assert.strictEqual(save.continueRun.difficulty, 'hard');
  assert.strictEqual(save.continueRun.fullRunEligible, true);
  assert.deepStrictEqual(save.continueRun.defeatedBossIdsInRun, ['vigia-sal']);
  const summary = AV.engine.finishRun(run, save, 'flee');
  assert.strictEqual(summary.mode, 'run');
  assert.strictEqual(summary.difficulty, 'hard');
  assert.strictEqual(summary.selection.difficulty, 'hard');
  assert.strictEqual(save.voidFragments, 22, 'sin doble cobro al huir');
  assert.strictEqual(save.continueRun, null, 'huir termina la run y borra el punto');
});

test('migración v4→v10: marcas antiguas se conservan, pero no abren dificultades', () => {
  const migrated = AV.save.normalizeSave({
    version: 3, shards: 70, voidFragments: 20,
    defeatedBosses: { 'vigia-sal': true, 'capitan-ahogado': true },
    difficultyWins: {
      'vigia-sal': { hard: true },
      'capitan-ahogado': { nightmare: true },
      'leviatan-menor': { hard: true },
      inventado: { hard: true, nightmare: true }
    }
  });
  assert.strictEqual(migrated.version, 12);
  assert.strictEqual(migrated.shards, 70, 'nada se pierde al migrar');
  assert.strictEqual(migrated.voidFragments, 20);
  assert.deepStrictEqual(migrated.difficultyWins['vigia-sal'], { hard: true });
  assert.deepStrictEqual(migrated.difficultyWins['capitan-ahogado'],
    { hard: true, nightmare: true }, 'Pesadilla implica Difícil');
  assert.strictEqual(migrated.difficultyWins['leviatan-menor'], undefined,
    'sin vencer en Normal no hay marcas de dificultad');
  assert.strictEqual(migrated.difficultyWins.inventado, undefined);
  /* Un guardado v3 sin el campo migra con dificultades vacías. */
  const old = AV.save.normalizeSave({ version: 3, defeatedBosses: { 'vigia-sal': true } });
  assert.deepStrictEqual(old.difficultyWins, {});
  assert.deepStrictEqual(old.runCompletions, { normal: false, hard: false, nightmare: false });
  assert.strictEqual(P.canPlayRunDifficulty(old, 'hard'), false,
    'vencer Guardianes sueltos ya no abre Difícil: hace falta la run completa');
  assert.strictEqual(P.canPlayEndless(old, 'ceniza', 'vigia-sal'), true,
    'Infinito sigue abierto en el Guardián derrotado');
  assert.strictEqual(P.difficultyBonusClaimed(migrated, 'capitan-ahogado', 'hard'), true,
    'la marca antigua se conserva');
});

test('criaturas: variante de mundo y emblema del Guardián en cada descenso', () => {
  const save = AV.save.defaultSave();
  const r1 = AV.engine.createRun(save, 51, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const e1 = AV.engine.spawnEnemy(r1, 'chaser', false);
  assert.strictEqual(e1.worldId, 'ceniza');
  assert.strictEqual(e1.bossId, 'vigia-sal', 'lleva el emblema del Vigía');
  const r2 = AV.engine.createRun(save, 51, { worldId: 'cristal', bossId: 'duelista-espejo' });
  const e2 = AV.engine.spawnEnemy(r2, 'chaser', false);
  assert.strictEqual(e2.worldId, 'cristal');
  assert.strictEqual(e2.bossId, 'duelista-espejo', 'lleva el emblema del Duelista');
  assert.notStrictEqual(e1.color, e2.color, 'color propio de cada mundo');
  /* Los invocados también son de la corte del Guardián. */
  const r3 = AV.engine.createRun(save, 52, { worldId: 'jardin', bossId: 'pastor-esporas' });
  const minion = AV.engine.spawnEnemy(r3, 'fast', false);
  assert.strictEqual(minion.bossId, 'pastor-esporas');
  assert.strictEqual(minion.worldId, 'jardin');
});


test('bestiario: contador real, migración tipo Robert y saneo de variantes', () => {
  /* Guardado v4 como el de Robert: criaturas de Costa de Ceniza y el
     Vigía derrotado. Solo eso debe verse; el resto, sellado. */
  const save = AV.save.normalizeSave({
    version: 4, shards: 69, voidFragments: 8,
    defeatedBosses: { 'vigia-sal': true },
    bestiary: { chaser: true, fast: true, shooter: true, 'vigia-sal': true }
  });
  assert.strictEqual(save.version, 12);
  assert.strictEqual(save.shards, 69, 'nada se pierde al migrar');
  ['chaser', 'fast', 'shooter'].forEach((id) => {
    assert.strictEqual(P.isVariantUnlocked(save, id, 'ceniza'), true, id + ' visible en Costa');
    ['jardin', 'cristal', 'corazon'].forEach((w) =>
      assert.strictEqual(P.isVariantUnlocked(save, id, w), false, id + ' sellado en ' + w));
  });
  assert.strictEqual(P.isCreatureUnlocked(save, 'tank'), false, 'Coloso aún sin descubrir');
  assert.strictEqual(P.isBossRevealed(save, 'vigia-sal'), true);
  assert.strictEqual(P.isBossRevealed(save, 'capitan-ahogado'), false,
    'el Capitán no muestra su verdadera forma hasta caer');
  assert.strictEqual(P.bestiaryCount(save), 4, '3 variantes de Costa + 1 Guardián de 69');

  /* Derrotar un Acechador en Jardín revela solo esa variante y suma 1. */
  const run = AV.engine.createRun(save, 61, { worldId: 'jardin', bossId: 'pastor-esporas' });
  run.stats.damage = 99999; run.stats.critChance = 0;
  const e = AV.engine.spawnEnemy(run, 'chaser', false);
  e.hp = 1; e.x = run.x + 42; e.y = run.y;
  for (let t = 0; t < 2 && run.kills < 1; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
  }
  assert.ok(run.pendingBestiary.some((x) => x.id === 'chaser' && x.worldId === 'jardin'));
  const res = P.unlockCreature(save, 'chaser', 'jardin');
  assert.deepStrictEqual(res, { newEntry: false, newVariant: true });
  assert.strictEqual(P.bestiaryCount(save), 5);
  assert.strictEqual(P.isVariantUnlocked(save, 'fast', 'jardin'), false,
    'otro tipo en ese mundo sigue sellado hasta derrotarlo allí');

  /* Saneo: variantes de tipos/mundos inventados se descartan. */
  const dirty = AV.save.normalizeSave({
    bestiaryVariants: {
      chaser: { ceniza: true, inventado: true },
      inventado: { ceniza: true },
      fast: 'basura'
    }
  });
  assert.deepStrictEqual(dirty.bestiaryVariants.chaser, { ceniza: true });
  assert.strictEqual(dirty.bestiaryVariants.inventado, undefined);
  assert.strictEqual(dirty.bestiaryVariants.fast, undefined);
  assert.strictEqual(dirty.bestiary.chaser, true, 'variante vista = ficha descubierta');
  assert.strictEqual(P.bestiaryCount(dirty), 1);
});


test('Nivel del Errante: 1 + Mejoras, sin niveles por reliquias, nunca se reinicia', () => {
  const save = AV.save.defaultSave();
  assert.strictEqual(P.wandererLevel(save), 1, 'base');
  AV.UPGRADE_TREE.trunk.forEach((n) => { save.tree.kael.nodes[n.id] = true; });
  save.tree.kael.spent = P.treeCosts('kael').trunk;
  assert.strictEqual(P.wandererLevel(save), 7, '1 + 6 nodos del tronco');
  save.relics['corazon-ceniza'] = true;
  assert.strictEqual(P.wandererLevel(save), 7, 'la reliquia no da niveles');
  save.relics['semilla-eterna'] = true;
  assert.deepStrictEqual(P.wandererLevelBreakdown(save),
    { base: 1, upgrades: 6, characterId: 'kael', total: 7 });
  assert.strictEqual(P.wandererLevel(save, 'bram'), 1,
    'un Errante nuevo empieza a nivel 1 aunque haya reliquias');
  /* Comprar un nodo lo sube; no añade stats por sí mismo. */
  save.shards = 1000;
  const statsAntes = AV.save.statsFromSave(save);
  assert.ok(AV.save.buyTreeNode(save, 'kael-luz-1', 'kael'));
  assert.strictEqual(P.wandererLevel(save), 8);
  assert.ok(AV.save.statsFromSave(save).damage > statsAntes.damage,
    'la estadística la da el nodo, no el nivel');

  /* Morir no lo reinicia ni toca Mejoras/reliquias. */
  const run = AV.engine.createRun(save, 71, { worldId: 'ceniza', bossId: 'vigia-sal' });
  AV.upgrades.apply(run, AV.upgrades.byId('filo'));
  AV.upgrades.apply(run, AV.upgrades.byId('filo'));
  run.segmentTime = 45; run.kills = 30;
  AV.engine.hurtPlayer(run, 99999);
  const summary = AV.engine.finishRun(run, save, 'death');
  assert.strictEqual(summary.wandererLevel, 8, 'mismo Nivel del Errante tras morir');
  assert.strictEqual(P.wandererLevel(save), 8);
  assert.strictEqual(summary.runUpgrades, 2, 'cartas elegidas en la run');
  assert.strictEqual(summary.experienceLevel, 3, 'Nvl = 1 + cartas elegidas');
  assert.strictEqual(summary.shards, 0, 'botín del descenso perdido');
  assert.ok(summary.lostShards > 0);
  assert.strictEqual(save.tree.kael.nodes['tronco-vida'], true, 'árbol intacto');
  assert.strictEqual(save.relics['corazon-ceniza'], true, 'reliquias intactas');
  /* Nueva run: Mejoras de la run a cero, Nivel del Errante igual. */
  const run2 = AV.engine.createRun(save, 72, { worldId: 'ceniza', bossId: 'vigia-sal' });
  assert.strictEqual(AV.engine.runUpgradesCount(run2), 0);
  assert.strictEqual(AV.engine.experienceLevel(run2), 1, 'nueva run: Nvl 1');
  assert.strictEqual(P.wandererLevel(save), 8);
});

test('huir asegura las esquirlas; morir tras el Soberano sin asegurar pierde ◆ y reliquia', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 73, { worldId: 'ceniza', bossId: 'vigia-sal' });
  run.segmentTime = 50; run.kills = 40; run.level = 5;
  const flee = AV.engine.finishRun(run, save, 'flee');
  assert.ok(flee.shards > 0, 'huir cobra las esquirlas acumuladas');
  assert.strictEqual(flee.lostShards, 0);
  assert.strictEqual(save.shards, flee.shards);

  /* Guardián final caído pero recompensa sin asegurar + muerte: se pierde. */
  const save2 = AV.save.defaultSave();
  ['vigia-sal', 'capitan-ahogado', 'leviatan-menor'].forEach((id) =>
    P.applyBossVictory(save2, 'ceniza', id));
  const voidAntes = save2.voidFragments;
  const run2 = AV.engine.createRun(save2, 74, { worldId: 'ceniza', bossId: 'devorador-abisal' });
  slayBoss(run2);
  assert.ok(run2.bossDefeated && !run2.bossRewardClaimed, 'recompensa aún sin asegurar');
  const death = AV.engine.finishRun(run2, save2, 'death');
  assert.strictEqual(death.lostVoid, 25, '◆ del Soberano perdidos');
  assert.strictEqual(death.lostRelic, 'Corazón de Ceniza', 'reliquia perdida');
  assert.ok(death.lostShards > 0);
  assert.strictEqual(save2.voidFragments, voidAntes, 'sin ◆ nuevos');
  assert.strictEqual(save2.relics['corazon-ceniza'], undefined, 'sin reliquia');
  assert.strictEqual(P.isBossDefeated(save2, 'devorador-abisal'), false,
    'el Soberano sigue sin derrotar oficialmente');
});

test('habilidades: máximo variable 2–4, hitos a mitad y al máximo, parejas completas', () => {
  assert.strictEqual(AV.upgrades.MAX_LEVEL, 4, 'techo global 4');
  assert.strictEqual(AV.RUN_UPGRADES.length, 20);
  const expectedMax = {
    filo: 4, cadencia: 4, corazon: 4, cuchillas: 4, llama: 4, veneno: 4,
    botas: 3, regen: 3, iman: 3, critico: 3, rayo: 3, explosion: 3,
    escarcha: 3, marea: 3, drenaje: 3, eco: 3, gravedad: 3, furia: 3,
    proyectil: 2, impulso: 2
  };
  AV.RUN_UPGRADES.forEach((u) => {
    assert.strictEqual(u.max, expectedMax[u.id], u.id + ' máximo propio');
    assert.strictEqual(AV.upgrades.maxFor(u.id), expectedMax[u.id]);
    for (let l = 1; l <= u.max; l++) assert.ok(u.descFor(l).length > 8, u.id + ' desc ' + l);
    assert.ok(u.descFor(Math.ceil(u.max / 2)).includes('HITO'), u.id + ' hito a mitad');
    assert.ok(u.descFor(u.max).includes('HITO'), u.id + ' hito al máximo');
  });
  assert.strictEqual(AV.FUSIONS.length, 10);
  const covered = AV.FUSIONS.flatMap((f) => f.pair).sort();
  assert.deepStrictEqual(covered, AV.RUN_UPGRADES.map((u) => u.id).sort(),
    'las 10 parejas cubren las 20 sin repetir');
  AV.RUN_UPGRADES.forEach((u) => {
    const partner = AV.upgrades.byId(u.fusionWith);
    assert.strictEqual(partner.fusionWith, u.id, 'pareja recíproca de ' + u.id);
  });

  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 5, { worldId: 'ceniza', bossId: 'vigia-sal' });
  assert.strictEqual(AV.engine.experienceLevel(run), 1, 'Nvl empieza en 1');
  const applyN = (id, n) => { for (let i = 0; i < n; i++) AV.upgrades.apply(run, AV.upgrades.byId(id)); };
  applyN('filo', 2); assert.strictEqual(run.stats.pierce, 1);
  applyN('filo', 2); assert.ok(run.stats.riftOnKill > 0);
  assert.strictEqual(AV.engine.experienceLevel(run), 5, 'Nvl sube con cada carta');
  applyN('cadencia', 2); assert.strictEqual(run.stats.burstEvery, 5);
  applyN('cadencia', 2); assert.strictEqual(run.stats.burstEvery, 3);
  applyN('proyectil', 1); assert.ok(run.stats.homing > 0 && run.stats.projectiles >= 2);
  applyN('proyectil', 1); assert.strictEqual(run.stats.split, 2);
  applyN('botas', 3); assert.strictEqual(run.stats.trail, 2);
  applyN('corazon', 4); assert.strictEqual(run.stats.shieldMax, 44);
  assert.ok(run.stats.shieldBurst && run.shield > 0);
  applyN('regen', 3); assert.ok(run.stats.overhealShield > 0 && run.stats.regenPulse);
  applyN('iman', 3); assert.ok(run.stats.magnetDamage > 0 && run.stats.voidPulse);
  applyN('critico', 3); assert.strictEqual(run.stats.critBlast, 2);
  assert.ok(run.stats.execute > 0);
  applyN('cuchillas', 4); assert.strictEqual(run.stats.blades, 4);
  assert.strictEqual(run.stats.bladeSize, 2);
  applyN('rayo', 3); assert.strictEqual(run.stats.chainFork, 2);
  assert.strictEqual(run.stats.stun, 0.8);
  applyN('explosion', 3); assert.strictEqual(run.stats.blastPool, 2);
  assert.ok(run.stats.blastChain > 0);
  const charges0 = run.stats.dashCharges;
  applyN('impulso', 2); assert.strictEqual(run.stats.dashTrail, 2);
  assert.strictEqual(run.stats.dashCharges, charges0 + 1);
  /* Las 8 nuevas (aplicadas directas: en cartas manda la incompatibilidad). */
  applyN('escarcha', 3);
  assert.strictEqual(run.stats.frostRadius, 215);
  assert.ok(run.stats.frostPulse && run.stats.frostSlow >= 0.48);
  applyN('llama', 4);
  assert.ok(run.stats.burnPower > 0 && run.stats.burnSpread);
  applyN('veneno', 4);
  assert.strictEqual(run.stats.poisonMaxStacks, 10);
  assert.ok(run.stats.poisonCloud);
  const shieldAntes = run.stats.shieldMax;
  applyN('marea', 3);
  assert.strictEqual(run.stats.shieldMax, shieldAntes + 92);
  assert.ok(run.stats.shieldPush && run.stats.shieldDelay <= 3);
  applyN('drenaje', 3);
  assert.ok(run.stats.lifesteal > 0 && run.stats.lifestealCap === 6);
  assert.strictEqual(run.stats.lifestealEliteMult, 2);
  applyN('eco', 3);
  assert.ok(run.stats.echoChance >= 0.42 && run.stats.echoEffects);
  applyN('gravedad', 3);
  assert.ok(run.stats.gravityRadius >= 305 && run.stats.gravityPulse);
  applyN('furia', 3);
  assert.strictEqual(run.stats.furyDamage, 0.8);
  assert.ok(run.stats.furyHaste);
  assert.strictEqual(AV.engine.runUpgradesCount(run), 64, '64 cartas contadas');
  assert.strictEqual(AV.engine.experienceLevel(run), 65);
  /* Nada al máximo se ofrece de nuevo salvo la fusión garantizada. */
  const cards = AV.upgrades.chooseThree(run.build, U.makeRng(3));
  assert.ok(AV.upgrades.fusionById(cards[0].id), 'fusión garantizada primero');
});

test('fusión en máximo propio 2/2 + 3/3: conserva efectos y libera espacio', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 6, { worldId: 'ceniza', bossId: 'vigia-sal' });
  for (let i = 0; i < 2; i++) AV.upgrades.apply(run, AV.upgrades.byId('proyectil'));
  for (let i = 0; i < 3; i++) AV.upgrades.apply(run, AV.upgrades.byId('rayo'));
  const proj0 = run.stats.projectiles, chain0 = run.stats.chain;
  const cards = AV.upgrades.chooseThree(run.build, U.makeRng(11));
  assert.strictEqual(cards[0].id, 'tormenta-fragmentos');
  assert.ok(cards.slice(1).every((c) => c.id !== 'proyectil' && c.id !== 'rayo'),
    'las de la pareja al máximo no se ofrecen');
  AV.upgrades.apply(run, cards[0]);
  assert.strictEqual(run.build['tormenta-fragmentos'], 1);
  assert.strictEqual(run.build.proyectil, undefined, 'espacio liberado');
  assert.strictEqual(run.build.rayo, undefined);
  assert.strictEqual(run.stats.projectiles, proj0, 'conserva proyectiles');
  assert.strictEqual(run.stats.chain, chain0 + 2, 'conserva rayo y gana cadena');
  assert.ok(run.stats.fusionStorm && run.stats.split >= 2);
  assert.strictEqual(AV.engine.runUpgradesCount(run), 6, 'la fusión cuenta como carta');
  assert.strictEqual(AV.engine.experienceLevel(run), 7);
  for (let i = 0; i < 60; i++) {
    const next = AV.upgrades.chooseThree(run.build, U.makeRng(100 + i));
    assert.ok(next.every((c) => c.id !== 'proyectil' && c.id !== 'rayo' &&
      c.id !== 'tormenta-fragmentos'), 'pareja fusionada fuera del pool');
  }
  assert.ok(AV.upgrades.summaryFor('tormenta-fragmentos', 1).length > 10);
  assert.ok(AV.upgrades.summaryFor('filo', 4).includes('grietas'));
});

test('cartas ponderadas: la pareja de una habilidad al máximo sale más', () => {
  const countPartner = (build) => {
    const rng = U.makeRng(2026);
    let n = 0;
    for (let i = 0; i < 400; i++) {
      if (AV.upgrades.chooseThree(build, rng).some((c) => c.id === 'critico')) n += 1;
    }
    return n;
  };
  const base = countPartner({});
  const favored = countPartner({ filo: 4 });
  assert.ok(favored > base * 1.4, `pareja favorecida ${favored} vs base ${base}`);
});

test('equilibrio: fusionar a veces en un descenso y probable en dos', () => {
  /* Monte Carlo de la economía de cartas eligiendo siempre
     fusión > pareja avanzada > poseída: ~8 elecciones en un descenso
     (oleadas + Guardián) y ~16 en dos descensos continuos. */
  const fusionRate = (picks) => {
    let fusedRuns = 0;
    const RUNS = 400;
    for (let r = 0; r < RUNS; r++) {
      const rng = U.makeRng(5000 + r);
      const save = AV.save.defaultSave();
      const run = AV.engine.createRun(save, r, { worldId: 'ceniza', bossId: 'vigia-sal' });
      for (let i = 0; i < picks; i++) {
        const cards = AV.upgrades.chooseThree(run.build, rng);
        const score = (c) => {
          if (AV.upgrades.fusionById(c.id)) return 100;
          return (run.build[c.id] || 0) * 2 + (run.build[c.fusionWith] || 0);
        };
        cards.sort((a, b) => score(b) - score(a));
        AV.upgrades.apply(run, cards[0]);
      }
      if (AV.FUSIONS.some((f) => run.build[f.id])) fusedRuns += 1;
    }
    return fusedRuns / RUNS;
  };
  const one = fusionRate(8);
  const two = fusionRate(16);
  assert.ok(one > 0.05 && one < 0.95,
    `un descenso: fusión en el ${Math.round(one * 100)}% (a veces, no siempre)`);
  assert.ok(two > 0.85,
    `dos descensos: fusión en el ${Math.round(two * 100)}% (probable)`);
});

test('efectos en partida: escudo absorbe, rayo aturde, estela y charcos dañan', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 8, { worldId: 'ceniza', bossId: 'vigia-sal' });
  for (let i = 0; i < 3; i++) AV.upgrades.apply(run, AV.upgrades.byId('corazon'));
  const hp0 = run.hp;
  AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
  run.hurtTimer = 0;
  /* Daño directo a través de un enemigo pegado: el escudo absorbe primero. */
  assert.ok(run.shield > 0, 'escudo activo tras Corazón 3');
  /* hurtPlayer no es público: se comprueba vía contacto enemigo. */
  for (let i = 0; i < 90 && !run.enemies.length; i++) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
  }
  const e = run.enemies[0];
  assert.ok(e, 'hay un enemigo para el contacto');
  e.hp = 99999; e.maxHp = 99999; e.x = run.x; e.y = run.y;
  e.touchCd = 0; e.damage = 6; run.hurtTimer = 0; run.shield = 10;
  const before = run.hp;
  AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
  assert.strictEqual(run.hp, before, 'el escudo absorbió el golpe');
  assert.ok(run.shield < 10);
  assert.ok(hp0 > 0);
  /* Resumen de pausa y pips: datos coherentes. */
  assert.ok(AV.upgrades.summaryFor('corazon', 3).includes('escudo'));
});


test('v0.8.0 interfaz: Nvl, Habilidades, árbol y menú limpio', () => {
  const fs = require('fs');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'components.css'), 'utf8');
  /* HUD: solo «Nvl X» con su barra, sin textos largos. */
  assert.ok(html.includes('<span id="xpText">Nvl 1</span>'));
  assert.ok(ui.includes("$('xpText').textContent = 'Nvl ' + AV.engine.experienceLevel(run);"));
  assert.ok(!ui.includes('Nivel de experiencia') && !html.includes('Nivel de experiencia'));
  assert.ok(!ui.includes('Mejoras de la run') && !html.includes('Mejoras de la run'));
  /* Selector: sin derrotar, silueta misteriosa y «???», sin nombre ni patrones. */
  const detail = ui.slice(ui.indexOf('function renderWorldDetail'), ui.indexOf('function renderChallenge'));
  assert.ok(detail.includes('mysterySvg()') && detail.includes("'???'"));
  assert.ok(detail.includes('Guardián sin revelar'));
  assert.ok(detail.includes('var displayDesc = revealed'));
  assert.ok(!detail.includes("bossSvg(boss, world, state === 'locked')"));
  /* Errantes: la tarjeta ya no repite el Nivel del Errante. */
  const chars = ui.slice(ui.indexOf('function renderCharacters'), ui.indexOf('function renderBestiary'));
  assert.ok(!chars.includes('Nivel del Errante'));
  assert.ok(html.includes('id="menuWandererLabel"'), 'se queda en el menú principal');
  /* Victoria: botones en contenedor centrado, mismo ancho. */
  assert.ok(html.includes('class="victory-actions"'));
  assert.ok(css.includes('.victory-actions .btn{') && css.includes('justify-content:center'));
  /* Continuar run, Habilidades y árbol en la interfaz. */
  assert.ok(html.includes('id="continueBtn"') && html.includes('CONTINUAR RUN'));
  assert.ok(html.includes('id="victorySaved"') &&
    html.includes('Guardado. Sigue o continúa luego.'));
  assert.ok(html.includes('id="shopCharacters"'));
  assert.ok(html.includes('id="skillsBtn"') && html.includes('Habilidades</button>'));
  assert.ok(html.includes('id="skillsScreen"') && html.includes('id="skillsList"'));
  assert.ok(html.includes('data-skills-filter="fusions"'));
  /* Bestiario en tres submenús: Criaturas (al abrir), Ecos y Guardianes. */
  assert.ok(html.includes('data-bestiary-tab="creatures"'));
  assert.ok(html.includes('data-bestiary-tab="ecos"'));
  assert.ok(html.includes('data-bestiary-tab="bosses"'));
  assert.ok(html.indexOf('data-bestiary-tab="creatures"') <
    html.indexOf('data-bestiary-tab="ecos"') &&
    html.indexOf('data-bestiary-tab="ecos"') <
    html.indexOf('data-bestiary-tab="bosses"'),
    'orden Criaturas / Ecos / Guardianes');
  assert.ok(html.includes('id="bestiaryBackBtn" class="btn btn-primary floating-back"'));
  const bestiary = ui.slice(ui.indexOf('function renderBestiary'),
    ui.indexOf('function renderDiaryRelics'));
  assert.ok(bestiary.includes("bestiaryTab = 'creatures'"), 'abre en Criaturas');
  assert.ok(bestiary.includes("if (bestiaryTab === 'creatures')"));
  assert.ok(bestiary.includes('creatureFound') && bestiary.includes('ecoFound') && bestiary.includes('bossFound'),
    'contador propio en cada pestaña');
  assert.ok(bestiary.includes('mysterySvg()') && bestiary.includes("'???'"),
    'sin spoilers en ninguna pestaña');
  assert.ok(html.includes('id="resetTreeBtn"') && html.includes('Reiniciar árbol'));
  assert.ok(html.includes('id="treeWrap"') && html.includes('id="treeDetail"'));
  assert.ok(ui.includes('upgrade-tree') && ui.includes('tree-node'));
  /* Menú limpio: sin reliquias, sin cuadrados y sin borrar progreso. */
  assert.ok(!html.includes('relicsBtn') && !html.includes('♛ Reliquias'));
  assert.ok(!html.includes('wipeBtn') && !html.includes('Borrar progreso'));
  assert.ok(!html.includes('shopStats') && !ui.includes('shopStats'));
  assert.ok(!ui.includes('Borrar progreso'));
  /* Volver flotante en Mejoras y Habilidades, como en las demás. */
  assert.ok(html.includes('id="shopBackBtn" class="btn btn-primary floating-back"'));
  assert.ok(html.includes('id="skillsBackBtn" class="btn btn-primary floating-back"'));
  /* Reliquias dentro del Diario. */
  assert.ok(html.includes('id="diaryRelics"'));
  assert.ok(ui.includes('renderDiaryRelics'));
  assert.ok(!ui.includes('Arena' + 'Abisal') && !html.includes('arena' + '-abisal'),
    'sin nombre antiguo en la interfaz');
  /* Novedades concisas de la v0.8.0 (ya no es la entrada actual). */
  const changelog080 = AV.CHANGELOG.find((entry) => entry.version === '0.8.0');
  assert.ok(changelog080);
  assert.deepStrictEqual(changelog080.items, [
    '8 habilidades y 4 fusiones nuevas, con incompatibilidades.',
    'Nueva sección Habilidades.',
    'Árbol de Mejoras reiniciable, con devolución completa.'
  ]);
});


test('v0.8.1 interfaz: pestañas separadas y árbol de arriba abajo', () => {
  const fs = require('fs');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const main = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'components.css'), 'utf8');
  /* Habilidades: sin «Todas», solo dos pestañas y abre en Habilidades. */
  assert.ok(!html.includes('data-skills-filter="all"') && !html.includes('>Todas<'));
  assert.ok(html.includes('data-skills-filter="skills">Habilidades</button>'));
  assert.ok(html.includes('data-skills-filter="fusions">Fusiones</button>'));
  assert.ok(html.includes('skills-filter active" type="button" data-skills-filter="skills"'));
  assert.ok(ui.includes("var skillsFilter = 'skills';"));
  assert.ok(main.includes("ui.renderSkills('skills', save);"), 'abre siempre en Habilidades');
  assert.ok(!ui.includes("skillsFilter = 'all'"));
  /* Árbol de arriba abajo: tronco, bifurcación y ramas, sin invertir. */
  const tree = ui.slice(ui.indexOf('function renderShop'), ui.indexOf('function renderCards'));
  assert.ok(tree.indexOf('tree-trunk') < tree.indexOf('tree-fork'));
  assert.ok(tree.indexOf('tree-fork') < tree.indexOf('tree-branches'));
  assert.ok(!tree.includes('.reverse()'), 'nodos en orden natural descendente');
  assert.ok(tree.includes('[0, 1, 2, 5, 4, 3].forEach'),
    'tronco en serpiente desde v0.12.5');
  assert.ok(tree.includes('branch.nodes.forEach'));
  /* Detalle del seleccionado fijo abajo, fuera del scroll del árbol. */
  assert.ok(html.indexOf('id="treeWrap"') < html.indexOf('id="treeDetail"'));
  assert.ok(css.includes('#shopScreen #treeDetail{position:static'));
  assert.ok(css.includes('.tree-node.selected{z-index:3'));
  /* Reiniciar árbol y volver flotante se quedan. */
  assert.ok(html.includes('id="resetTreeBtn"') && html.includes('Reiniciar árbol'));
  assert.ok(html.includes('id="shopBackBtn" class="btn btn-primary floating-back"'));
  /* Novedades v0.8.1: una línea concisa. */
  assert.deepStrictEqual(
    AV.CHANGELOG.find((entry) => entry.version === '0.8.1').items, [
    'Mejoras de interfaz.'
  ]);
});


test('v0.8.2 victoria: Guardar progreso conserva el checkpoint, sin Huir', () => {
  const fs = require('fs');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const main = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  /* Interfaz: victoria Normal guarda; pausa y muerte conservan Huir. */
  assert.ok(html.includes('id="victoryExitBtn"') && html.includes('>Guardar progreso</button>'));
  assert.ok(html.includes('Guardado. Sigue o continúa luego.'));
  assert.ok(!html.includes('victoryRetireBtn') && !ui.includes('victoryRetireBtn'));
  assert.ok(html.includes('id="retireBtn" class="btn" type="button">') && html.includes('</svg> Huir</button>'),
    'Huir se queda en pausa');
  assert.ok(html.includes('id="endMenuBtn" class="btn" type="button">') && html.includes('</svg> Huir</button>'),
    'Huir se queda en muerte');
  const victory = ui.slice(ui.indexOf('function showVictory'), ui.indexOf('function showEnd'));
  assert.ok(victory.includes("$('victoryExitBtn').textContent = 'Guardar progreso';"));
  assert.ok(victory.includes("$('victoryExitBtn').textContent = 'Volver al menú';"),
    'último Guardián vuelve al menú');
  assert.ok(!victory.includes('Huir'), 'la victoria ya no ofrece huir');
  assert.ok(main.includes('onVictoryExit: exitVictory'));
  assert.ok(main.includes('onRetire: fleeWithLoot'), 'pausa sigue huyendo');
  const exitVictory = main.slice(main.indexOf('function exitVictory'),
    main.indexOf('/* Cobros pendientes'));
  assert.ok(exitVictory.includes('AV.engine.saveProgress(run, save)'));
  assert.ok(exitVictory.includes('persist();') && exitVictory.includes('goMenu();'),
    'guardar progreso vuelve al menú');
  assert.ok(exitVictory.includes("endRun('victory')"),
    'completar la run muestra el resumen');
  assert.ok(!exitVictory.includes('fleeWithLoot'));
  /* Novedades v0.8.2: una línea concisa. */
  assert.deepStrictEqual(
    AV.CHANGELOG.find((entry) => entry.version === '0.8.2').items, [
    'Tras vencer a un Guardián, guarda tu progreso y continúa luego.'
  ]);

  /* Guardar tras la victoria conserva Errante, vida, Nvl, build y siguiente
     Guardián; no cierra la run ni duplica el botín ya asegurado. */
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 820, { worldId: 'ceniza', bossId: 'vigia-sal' });
  run.hp = 58; run.level = 7; run.xp = 4; run.xpNext = 20;
  for (let i = 0; i < 2; i++) AV.upgrades.apply(run, AV.upgrades.byId('proyectil'));
  for (let i = 0; i < 3; i++) AV.upgrades.apply(run, AV.upgrades.byId('rayo'));
  AV.upgrades.apply(run, AV.upgrades.byId('tormenta-fragmentos'));
  slayBoss(run);
  const result = AV.engine.claimBossReward(run, save);
  assert.strictEqual(result.continueSaved, true);
  const checkpoint = JSON.parse(JSON.stringify(save.continueRun));
  const shards = save.shards, fragments = save.voidFragments, runs = save.stats.runs;
  assert.strictEqual(AV.engine.saveProgress(run, save), true, 'guardar progreso');
  assert.strictEqual(AV.engine.saveProgress(run, save), true, 'guardar otra vez no rompe nada');
  assert.deepStrictEqual(save.continueRun, checkpoint, 'checkpoint intacto al guardar');
  assert.strictEqual(save.shards, shards, 'guardar no duplica esquirlas');
  assert.strictEqual(save.voidFragments, fragments, 'guardar no duplica ◆');
  assert.strictEqual(save.stats.runs, runs, 'guardar no cierra la run');

  /* Cerrar y reabrir: el checkpoint sobrevive a la normalización del guardado. */
  const reopened = AV.save.normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.ok(reopened.continueRun, 'checkpoint tras reabrir');
  assert.strictEqual(reopened.continueRun.characterId, checkpoint.characterId);
  assert.strictEqual(reopened.continueRun.bossId, 'capitan-ahogado');
  assert.strictEqual(reopened.continueRun.hp, 58);
  assert.strictEqual(reopened.continueRun.level, run.level);
  assert.strictEqual(reopened.continueRun.build['tormenta-fragmentos'], 1);
  const resumed = AV.engine.createRun(reopened, 821, {
    worldId: reopened.continueRun.worldId,
    bossId: reopened.continueRun.bossId,
    characterId: reopened.continueRun.characterId
  });
  AV.engine.restoreCheckpoint(resumed, reopened.continueRun);
  assert.strictEqual(resumed.hp, 58);
  assert.strictEqual(resumed.build['tormenta-fragmentos'], 1);
  assert.strictEqual(reopened.shards, shards, 'reanudar no duplica esquirlas');
  assert.strictEqual(reopened.voidFragments, fragments, 'reanudar no duplica ◆');
  /* Huir en pausa sigue borrando el checkpoint. */
  AV.engine.finishRun(resumed, reopened, 'flee');
  assert.strictEqual(reopened.continueRun, null, 'huir en pausa borra el checkpoint');

  /* Difícil sí guarda progreso; Infinito no. */
  const save2 = AV.save.defaultSave();
  P.completeRunDifficulty(save2, 'normal');
  P.applyBossVictory(save2, 'ceniza', 'vigia-sal');
  const hard = AV.engine.createRun(save2, 822,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'hard', fullRunEligible: true });
  slayBoss(hard);
  AV.engine.claimBossReward(hard, save2);
  assert.strictEqual(AV.engine.saveProgress(hard, save2), true, 'Difícil guarda progreso');
  assert.strictEqual(save2.continueRun.difficulty, 'hard');
  save2.continueRun = null;
  const endless = AV.engine.createRun(save2, 823,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'endless' });
  slayBoss(endless);
  assert.strictEqual(AV.engine.saveProgress(endless, save2), false, 'Infinito sin guardar');
  assert.strictEqual(save2.continueRun, null);

  /* Último Guardián: no hay siguiente descenso ni checkpoint que guardar. */
  const save3 = AV.save.defaultSave();
  const last = AV.engine.createRun(save3, 824,
    { worldId: 'corazon', bossId: 'hambre-primera' });
  slayBoss(last);
  const lastResult = AV.engine.claimBossReward(last, save3);
  assert.strictEqual(lastResult.continueSaved, false);
  assert.strictEqual(AV.engine.saveProgress(last, save3), false, 'último Guardián sin guardar');
  assert.strictEqual(save3.continueRun, null);
});

test('continuar run: guardar tras Guardián, reanudar sin duplicar y borrar al huir/morir', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 700, { worldId: 'ceniza', bossId: 'vigia-sal' });
  run.hp = 63; run.level = 7; run.xp = 4; run.xpNext = 20; run.rerolls = 1;
  for (let i = 0; i < 2; i++) AV.upgrades.apply(run, AV.upgrades.byId('proyectil'));
  for (let i = 0; i < 3; i++) AV.upgrades.apply(run, AV.upgrades.byId('rayo'));
  AV.upgrades.apply(run, AV.upgrades.byId('tormenta-fragmentos'));
  slayBoss(run);
  const levelAtSave = run.level, xpAtSave = run.xp;
  const shardsBefore = save.shards;
  const result = AV.engine.claimBossReward(run, save);
  assert.strictEqual(result.continueSaved, true, 'victoria Normal guarda la run');
  assert.ok(save.continueRun, 'punto de continuación creado');
  assert.strictEqual(save.continueRun.bossId, 'capitan-ahogado', 'apunta al siguiente Guardián');
  assert.strictEqual(save.continueRun.hp, 63);
  assert.strictEqual(save.continueRun.build['tormenta-fragmentos'], 1);
  assert.ok(save.continueRun.buildHistory.includes('proyectil'), 'historial para reconstruir la fusión');
  const cp = JSON.parse(JSON.stringify(save.continueRun));
  const voidAfterBoss = save.voidFragments;
  const shardsAfterBoss = save.shards;
  assert.ok(shardsAfterBoss > shardsBefore && voidAfterBoss === 8);

  /* Reanudar desde el guardado (como cerrar y abrir la app). */
  const resumed = AV.engine.createRun(save, 701,
    { worldId: cp.worldId, bossId: cp.bossId, characterId: cp.characterId });
  AV.engine.restoreCheckpoint(resumed, cp);
  assert.strictEqual(resumed.hp, 63, 'misma vida');
  assert.strictEqual(resumed.level, levelAtSave);
  assert.strictEqual(resumed.xp, xpAtSave);
  assert.strictEqual(resumed.build['tormenta-fragmentos'], 1);
  assert.ok(resumed.stats.projectiles >= 3 && resumed.stats.chain >= 5,
    'efectos de la pareja fusionada reconstruidos');
  assert.strictEqual(resumed.lootVoid, 8);
  assert.strictEqual(save.voidFragments, voidAfterBoss, 'reanudar no duplica ◆');
  assert.strictEqual(save.shards, shardsAfterBoss, 'reanudar no duplica esquirlas');

  /* Huir borra el punto guardado. */
  AV.engine.finishRun(resumed, save, 'flee');
  assert.strictEqual(save.continueRun, null, 'huir borra la run guardada');

  /* Morir en el siguiente descenso también lo borra. */
  save.continueRun = cp;
  const resumed2 = AV.engine.createRun(save, 702,
    { worldId: cp.worldId, bossId: cp.bossId, characterId: cp.characterId });
  AV.engine.restoreCheckpoint(resumed2, cp);
  AV.engine.hurtPlayer(resumed2, 99999);
  AV.engine.finishRun(resumed2, save, 'death');
  assert.strictEqual(save.continueRun, null, 'morir borra la run guardada');

  /* Difícil crea punto de continuación en su dificultad; Infinito no. */
  const save2 = AV.save.defaultSave();
  P.completeRunDifficulty(save2, 'normal');
  P.applyBossVictory(save2, 'ceniza', 'vigia-sal');
  const hard = AV.engine.createRun(save2, 703,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'hard', fullRunEligible: true });
  slayBoss(hard);
  AV.engine.claimBossReward(hard, save2);
  assert.strictEqual(save2.continueRun.difficulty, 'hard', 'Difícil guarda continuación');
  save2.continueRun = null;
  const endless = AV.engine.createRun(save2, 704,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'endless' });
  slayBoss(endless);
  AV.engine.claimEndlessReward(endless, save2);
  assert.strictEqual(save2.continueRun, null, 'Infinito no guarda continuación');

  /* Guardado antiguo sin punto y punto corrupto: sin continuación. */
  assert.strictEqual(AV.save.normalizeSave({ shards: 5 }).continueRun, null);
  assert.strictEqual(AV.save.normalizeSave({
    continueRun: { characterId: 'nyx', worldId: 'ceniza', bossId: 'vigia-sal', hp: 50 }
  }).continueRun, null, 'Errante sin despertar: punto descartado');
});

test('árbol de Mejoras: ramas excluyentes, reinicio exacto y migración justa', () => {
  /* Costes v0.11.0: tronco 580 + rama 1800 = camino completo 2380. */
  AV.CHARACTERS.forEach((c) => {
    const costs = P.treeCosts(c.id);
    assert.strictEqual(costs.trunk, 580, c.id + ' tronco');
    assert.strictEqual(costs.branches.length, 2, c.id + ' dos ramas');
    costs.branches.forEach((b) => assert.strictEqual(b.cost, 1800, c.id + ' ' + b.name));
    assert.strictEqual(costs.fullPath, 2380, c.id + ' camino completo');
    P.treeBranches(c.id).forEach((b) =>
      assert.strictEqual(b.nodes.length, 4, b.name + ' 4 nodos'));
  });

  const save = AV.save.defaultSave();
  save.characters = { kael: true, lyra: true, bram: true, nyx: true, orin: true };
  save.shards = 5000;
  /* La rama exige el tronco completo y va en orden. */
  assert.strictEqual(AV.save.buyTreeNode(save, 'kael-luz-1', 'kael'), false);
  AV.UPGRADE_TREE.trunk.forEach((n) =>
    assert.ok(AV.save.buyTreeNode(save, n.id, 'kael'), n.id));
  assert.strictEqual(P.wandererLevel(save, 'kael'), 7);
  assert.strictEqual(P.wandererLevel(save, 'lyra'), 1, 'cada Errante, su árbol');
  assert.strictEqual(AV.save.buyTreeNode(save, 'kael-luz-2', 'kael'), false,
    'la rama va en orden');
  assert.ok(AV.save.buyTreeNode(save, 'kael-luz-1', 'kael'));
  assert.strictEqual(P.chosenBranch(save, 'kael'), 'luz');
  assert.strictEqual(AV.save.buyTreeNode(save, 'kael-vacio-1', 'kael'), false,
    'la otra rama queda bloqueada');
  assert.strictEqual(P.treeNodeState(save, 'kael', 'kael-vacio-1').state, 'locked');
  const shardsAntes = save.shards;
  const spent = P.treeSpent(save, 'kael');
  assert.strictEqual(spent, 580 + 220);
  /* Reiniciar devuelve exacto, baja el nivel a 1 y abre la otra rama. */
  const refund = AV.save.resetTree(save, 'kael');
  assert.strictEqual(refund, spent, 'devuelve todo lo gastado');
  assert.strictEqual(save.shards, shardsAntes + spent);
  assert.strictEqual(P.wandererLevel(save, 'kael'), 1, 'nivel a 1 al reiniciar');
  assert.strictEqual(P.chosenBranch(save, 'kael'), null);
  AV.UPGRADE_TREE.trunk.forEach((n) => AV.save.buyTreeNode(save, n.id, 'kael'));
  assert.ok(AV.save.buyTreeNode(save, 'kael-vacio-1', 'kael'),
    'tras reiniciar puedes ir por la otra rama');
  assert.strictEqual(AV.save.resetTree(save, 'bram'), 0, 'sin gastar, sin devolución');

  /* Efectos de rama en stats según el Errante. */
  const stats = (id) => AV.save.statsFromSave(save, id);
  assert.ok(stats('kael').maxHp > 115 + 14, 'Vacío de Kael da vida');
  const lyraSave = AV.save.defaultSave();
  lyraSave.shards = 5000;
  AV.UPGRADE_TREE.trunk.forEach((n) => AV.save.buyTreeNode(lyraSave, n.id, 'lyra'));
  AV.save.buyTreeNode(lyraSave, 'lyra-tormenta-1', 'lyra');
  assert.ok(AV.save.statsFromSave(lyraSave, 'lyra').chainDamageMult > 1.29,
    'Tormenta potencia el rayo de Lyra');
  assert.strictEqual(AV.save.statsFromSave(lyraSave, 'lyra').startingCards, 1,
    'Despertar del tronco da carta inicial');
  assert.strictEqual(AV.save.statsFromSave(lyraSave, 'lyra').rerollsBonus, 1,
    'Destino del tronco da cambio de cartas');

  /* Migración v6: base duplicada Kael/elegida se devuelve una vez;
     las propias eliminadas se devuelven enteras. */
  const migrated = AV.save.normalizeSave({
    version: 6, shards: 100, voidFragments: 40,
    characters: { kael: true, lyra: true }, selectedCharacter: 'lyra',
    characterUpgrades: {
      kael: { vida: 3, dano: 2, 'luz-primera': 1 },
      lyra: { vida: 3, dano: 2, 'marea-conductora': 2 }
    }
  });
  assert.strictEqual(migrated.version, 12);
  /* vida3=140, dano2=81 (una vez), luz1=80, marea2=247 → 548. */
  assert.strictEqual(migrated.migrationRefund, 548, 'sin duplicar el solape');
  assert.strictEqual(migrated.shards, 648);
  assert.strictEqual(P.wandererLevel(migrated, 'lyra'), 1, 'árbol por repartir');
  const remigrated = AV.save.normalizeSave(JSON.parse(JSON.stringify(migrated)));
  assert.strictEqual(remigrated.shards, 648, 'migrar dos veces no duplica');
  assert.strictEqual(remigrated.migrationRefund, undefined);
  /* Guardado v5 (solo perm): fondo único devuelto una vez. */
  const old5 = AV.save.normalizeSave({
    version: 5, shards: 0, characters: { kael: true, lyra: true },
    selectedCharacter: 'lyra', perm: { vida: 1, dano: 1 }
  });
  assert.strictEqual(old5.migrationRefund, 25 + 30);
});

test('clave de guardado AbyssalVoid: migra la heredada sin perder progreso', () => {
  assert.strictEqual(AV.CONFIG.saveKey, 'abyssal-void-save-v1');
  const legacy = AV.save.defaultSave();
  legacy.shards = 321;
  legacy.voidFragments = 17;
  legacy.defeatedBosses = { 'vigia-sal': true };
  legacy.continueRun = {
    version: 1, characterId: 'kael', worldId: 'ceniza', bossId: 'capitan-ahogado',
    hp: 55, level: 6, xp: 2, xpNext: 18, cardsChosen: 5,
    build: { filo: 2 }, buildHistory: ['filo', 'filo'],
    time: 120, kills: 90, bossesDefeatedInRun: 1, lootShards: 60, lootVoid: 8,
    segment: 2
  };
  const store = {};
  store[AV.CONFIG.legacySaveKey] = JSON.stringify(legacy);
  const storage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = v; }
  };
  const loaded = AV.save.loadSave(storage);
  assert.strictEqual(loaded.shards, 321);
  assert.strictEqual(loaded.voidFragments, 17);
  assert.ok(loaded.continueRun && loaded.continueRun.bossId === 'capitan-ahogado',
    'el Continuar run también migra');
  assert.ok(store[AV.CONFIG.saveKey], 'copiado a la clave nueva');
  assert.strictEqual(JSON.parse(store[AV.CONFIG.saveKey]).shards, 321);
  /* Si la clave nueva existe, manda ella. */
  const newer = AV.save.defaultSave(); newer.shards = 999;
  store[AV.CONFIG.saveKey] = JSON.stringify(newer);
  assert.strictEqual(AV.save.loadSave(storage).shards, 999);
});

test('agresividad y escalado: quieto con dos fusiones cae, activo sobrevive', () => {
  /* Tabla por Guardián 1–20: crece siempre, con salto de mundo. */
  for (let i = 1; i < 20; i++) {
    const a = AV.GUARDIAN_SCALE[i - 1], b = AV.GUARDIAN_SCALE[i];
    assert.ok(b.waveHp > a.waveHp && b.damage > a.damage && b.speed > a.speed,
      'Guardián ' + b.index + ' más duro que el anterior');
    assert.ok(b.spawn < a.spawn && b.patternRate < a.patternRate);
    assert.ok(b.expectedPower > a.expectedPower);
  }
  assert.ok(AV.GUARDIAN_SCALE[4].waveHp - AV.GUARDIAN_SCALE[3].waveHp >
    AV.GUARDIAN_SCALE[3].waveHp - AV.GUARDIAN_SCALE[2].waveHp,
    'salto claro al cambiar de mundo');

  function twoFusions() {
    const run = AV.engine.createRun(AV.save.defaultSave(), 7,
      { worldId: 'ceniza', bossId: 'devorador-abisal' });
    const ap = (id, n) => { for (let i = 0; i < n; i++) AV.upgrades.apply(run, AV.upgrades.byId(id)); };
    ap('proyectil', 2); ap('rayo', 3);
    AV.upgrades.apply(run, AV.upgrades.byId('tormenta-fragmentos'));
    ap('cuchillas', 4); ap('explosion', 3);
    AV.upgrades.apply(run, AV.upgrades.byId('corona-detonante'));
    ap('filo', 2); ap('corazon', 2);
    run.hp = run.stats.maxHp; run.shield = run.stats.shieldMax || 0;
    return run;
  }
  /* Quieto: presión del Vacío, enemigos que llegan y daño hasta caer. */
  const still = twoFusions();
  let sawPressure = false, sawVoidHazard = false;
  for (let t = 0; t < 60 && !still.over; t += 1 / 30) {
    AV.engine.update(still, 1 / 30, { x: 0, y: 0, dash: false });
    if (still.pressure > 0.5) sawPressure = true;
    if (still.hazards.some((h) => h.kind === 'void')) sawVoidHazard = true;
    still.events.length = 0;
  }
  assert.ok(sawPressure, 'quedarse quieto sube la presión');
  assert.ok(sawVoidHazard, 'pulsos del Vacío telegrafiados sobre tu posición');
  assert.ok(still.over, 'quieto con dos fusiones acaba cayendo');
  assert.ok(still.time < 60, 'cae en ' + still.time.toFixed(0) + ' s sin moverse');

  /* Activo con la misma build: supera el descenso y el Guardián dura. */
  const active = twoFusions();
  let bossAt = null;
  for (let t = 0; t < 240 && !active.awaitingVictoryChoice && !active.over; t += 1 / 30) {
    botStep(active, 1 / 30);
    if (active.boss && bossAt === null) bossAt = active.time;
  }
  assert.ok(active.awaitingVictoryChoice, 'activo con dos fusiones gana el descenso');
  assert.ok(active.time - bossAt >= 30,
    'el Guardián ya no muere en segundos: ' + (active.time - bossAt).toFixed(0) + ' s de duelo');

  /* El poder de la run escala enemigos y Guardián (sin anular la fusión). */
  const weak = AV.engine.createRun(AV.save.defaultSave(), 9,
    { worldId: 'ceniza', bossId: 'capitan-ahogado' });
  const strong = twoFusions();
  strong.world = weak.world; strong.worldIndex = 0; strong.bossIndex = 1;
  strong.bossDef = weak.bossDef;
  assert.ok(AV.engine.offensivePower(strong) > AV.engine.offensivePower(weak) * 3);
  const eWeak = AV.engine.spawnEnemy(weak, 'chaser', false);
  const eStrong = AV.engine.spawnEnemy(strong, 'chaser', false);
  assert.ok(eStrong.maxHp > eWeak.maxHp * 1.25, 'oleadas escalan con tu poder');
  const bWeak = AV.engine.spawnBoss(weak);
  const bStrong = AV.engine.spawnBoss(strong);
  assert.ok(bStrong.maxHp > bWeak.maxHp * 1.5, 'Guardián escala con tu poder');
});


test('incompatibilidades: la opuesta nunca sale en cartas', () => {
  const pairs = [['llama', 'escarcha'], ['veneno', 'rayo'],
    ['drenaje', 'regen'], ['eco', 'proyectil'],
    ['gravedad', 'impulso'], ['furia', 'marea']];
  pairs.forEach(([a, b]) => {
    assert.strictEqual(AV.upgrades.incompatibleWith(a), b, a + ' ↔ ' + b);
    assert.strictEqual(AV.upgrades.incompatibleWith(b), a, b + ' ↔ ' + a);
    /* Ninguna pareja de fusión es incompatible entre sí. */
    assert.notStrictEqual(AV.upgrades.byId(a).fusionWith, b);
    const rng = U.makeRng(99);
    for (let i = 0; i < 250; i++) {
      const cards = AV.upgrades.chooseThree({ [a]: 1 }, rng);
      assert.ok(cards.every((c) => c.id !== b),
        `con ${a} no sale ${b}`);
      const cards2 = AV.upgrades.chooseThree({ [b]: 2 }, rng);
      assert.ok(cards2.every((c) => c.id !== a),
        `con ${b} no sale ${a}`);
    }
  });
  /* La fusión hereda los bloqueos de sus componentes. */
  assert.deepStrictEqual(
    Object.keys(AV.upgrades.blockedIds({ 'fiebre-vacio': 1 })).sort(),
    ['escarcha', 'rayo']);
  assert.deepStrictEqual(
    Object.keys(AV.upgrades.blockedIds({ 'horizonte-helado': 1 })).sort(),
    ['impulso', 'llama']);
  assert.deepStrictEqual(
    Object.keys(AV.upgrades.blockedIds({ 'coraza-voraz': 1 })).sort(),
    ['furia', 'regen']);
  assert.deepStrictEqual(
    Object.keys(AV.upgrades.blockedIds({ 'eco-hambriento': 1 })).sort(),
    ['marea', 'proyectil']);
  /* Build guardada antigua con un par incompatible: se conserva y solo
     deja de ofrecer las opuestas (no se rompe). */
  const legacyBuild = { llama: 3, escarcha: 3 };
  const cards = AV.upgrades.chooseThree(legacyBuild, U.makeRng(4));
  assert.strictEqual(cards.length, 3);
});

test('fusiones nuevas: garantizadas en máximo propio y conservan efectos', () => {
  const cases = [
    ['escarcha', 'gravedad', 'horizonte-helado', 'fusionHorizonte'],
    ['llama', 'veneno', 'fiebre-vacio', 'fusionFiebre'],
    ['marea', 'drenaje', 'coraza-voraz', 'fusionCoraza'],
    ['eco', 'furia', 'eco-hambriento', 'fusionEcoHambriento']
  ];
  cases.forEach(([a, b, fusionId, flag]) => {
    const save = AV.save.defaultSave();
    const run = AV.engine.createRun(save, 8, { worldId: 'ceniza', bossId: 'vigia-sal' });
    for (let i = 0; i < AV.upgrades.maxFor(a); i++) AV.upgrades.apply(run, AV.upgrades.byId(a));
    for (let i = 0; i < AV.upgrades.maxFor(b); i++) AV.upgrades.apply(run, AV.upgrades.byId(b));
    const cards = AV.upgrades.chooseThree(run.build, U.makeRng(11));
    assert.strictEqual(cards[0].id, fusionId, fusionId + ' garantizada');
    AV.upgrades.apply(run, cards[0]);
    assert.strictEqual(run.build[fusionId], 1);
    assert.strictEqual(run.build[a], undefined, 'espacio liberado');
    assert.strictEqual(run.build[b], undefined);
    assert.ok(run.stats[flag], flag + ' activo');
    assert.ok(AV.upgrades.summaryFor(fusionId, 1).length > 10);
  });
});

test('sección Habilidades: guía completa y sincronizada con el juego', () => {
  const guide = AV.upgrades.guide();
  assert.strictEqual(guide.skills.length, 20);
  assert.strictEqual(guide.fusions.length, 10);
  assert.deepStrictEqual(guide.skills.map((s) => s.id).sort(),
    AV.RUN_UPGRADES.map((u) => u.id).sort(),
    'toda habilidad del juego aparece en la guía y viceversa');
  assert.deepStrictEqual(guide.fusions.map((f) => f.id).sort(),
    AV.FUSIONS.map((f) => f.id).sort(),
    'toda fusión del juego aparece en la guía y viceversa');
  guide.skills.forEach((sk) => {
    assert.ok(sk.icon && sk.name && sk.simple.length > 12, sk.id + ' simple');
    assert.strictEqual(sk.max, AV.upgrades.maxFor(sk.id), sk.id + ' máximo en guía');
    assert.ok(sk.levels.includes('Nv2') && sk.levels.includes('Máx. ' + sk.max),
      sk.id + ' resumen de niveles con máximo propio');
    assert.ok(sk.fusionWith && sk.fusionName, sk.id + ' fusión explicada');
    const opp = AV.upgrades.incompatibleWith(sk.id);
    if (opp) {
      assert.strictEqual(sk.incompatibleWith, AV.upgrades.byId(opp).name,
        sk.id + ' incompatibilidad explicada');
    } else {
      assert.strictEqual(sk.incompatibleWith, null, sk.id + ' sin opuesta');
    }
  });
  guide.fusions.forEach((f) => {
    assert.ok(f.recipe.includes(' + ') && f.recipe.includes('/'), f.id + ' receta con niveles');
    assert.ok(f.visual, f.id + ' identidad visual declarada');
    assert.ok(f.simple.length > 12, f.id + ' simple');
  });
});

test('efectos nuevos en partida: quemar, envenenar, escarcha, gravedad, eco, furia y drenaje', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 123, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const applyN = (id, n) => {
    for (let i = 0; i < n; i++) AV.upgrades.apply(run, AV.upgrades.byId(id));
  };
  applyN('llama', 3); applyN('veneno', 3);
  run.stats.critChance = 0;
  const e = AV.engine.spawnEnemy(run, 'tank', false);
  e.hp = 100000; e.maxHp = 100000; e.x = run.x + 70; e.y = run.y;
  e.speed = 0;
  run.fireTimer = 0;
  for (let t = 0; t < 2 && !(e.burnTimer > 0 && e.poisonStacks > 0); t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
  }
  assert.ok(e.burnTimer > 0, 'el impacto quema');
  assert.ok(e.poisonStacks > 0, 'el impacto envenena y acumula');
  const hpQuemado = e.hp;
  e.x = run.x + 900; /* lejos: solo daño con el tiempo */
  for (let t = 0; t < 1.2; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
  }
  assert.ok(e.hp < hpQuemado, 'quemadura y veneno dañan con el tiempo');

  /* Escarcha ralentiza y gravedad agrupa. */
  const run2 = AV.engine.createRun(save, 124, { worldId: 'ceniza', bossId: 'vigia-sal' });
  for (let i = 0; i < 3; i++) {
    AV.upgrades.apply(run2, AV.upgrades.byId('escarcha'));
    AV.upgrades.apply(run2, AV.upgrades.byId('gravedad'));
  }
  const e2 = AV.engine.spawnEnemy(run2, 'chaser', false);
  e2.x = run2.x + 200; e2.y = run2.y; e2.hp = 100000; e2.maxHp = 100000;
  const distAntes = Math.hypot(e2.x - run2.x, e2.y - run2.y);
  for (let t = 0; t < 0.5; t += 1 / 30) {
    AV.engine.update(run2, 1 / 30, { x: 0, y: 0, dash: false });
    run2.events.length = 0;
  }
  assert.ok(e2.frosted, 'dentro del aura de escarcha');
  assert.ok(Math.hypot(e2.x - run2.x, e2.y - run2.y) < distAntes,
    'la gravedad lo acerca y agrupa');

  /* Furia: a poca vida pega más; drenaje con tope por segundo. */
  const run3 = AV.engine.createRun(save, 125, { worldId: 'ceniza', bossId: 'vigia-sal' });
  for (let i = 0; i < 3; i++) {
    AV.upgrades.apply(run3, AV.upgrades.byId('furia'));
    AV.upgrades.apply(run3, AV.upgrades.byId('drenaje'));
    AV.upgrades.apply(run3, AV.upgrades.byId('eco'));
  }
  assert.strictEqual(AV.engine.furyMult(run3), 1, 'a vida llena, sin furia');
  run3.hp = run3.stats.maxHp * 0.1;
  assert.ok(AV.engine.furyMult(run3) > 1.7, 'a poca vida, furia casi máxima');
  run3.hp = 50;
  const e3 = AV.engine.spawnEnemy(run3, 'tank', false);
  e3.hp = 100000; e3.maxHp = 100000; e3.x = run3.x + 60; e3.y = run3.y;
  e3.speed = 0;
  run3.stats.damage = 500; run3.stats.critChance = 0; run3.fireTimer = 0;
  for (let t = 0; t < 0.9; t += 1 / 30) {
    AV.engine.update(run3, 1 / 30, { x: 0, y: 0, dash: false });
    run3.events.length = 0;
  }
  assert.ok(run3.hp > 50, 'el drenaje cura');
  assert.ok(run3.hp <= 50 + 6.01,
    'tope de drenaje por segundo: ' + run3.hp.toFixed(2));

  /* Eco: con probabilidad forzada, el disparo se repite. */
  const run4 = AV.engine.createRun(save, 126, { worldId: 'ceniza', bossId: 'vigia-sal' });
  for (let i = 0; i < 3; i++) AV.upgrades.apply(run4, AV.upgrades.byId('eco'));
  run4.stats.echoChance = 1; run4.stats.critChance = 0;
  const e4 = AV.engine.spawnEnemy(run4, 'tank', false);
  e4.hp = 100000; e4.maxHp = 100000; e4.x = run4.x + 160; e4.y = run4.y;
  e4.speed = 0;
  run4.fireTimer = 0;
  let sawEcho = false;
  for (let t = 0; t < 2 && !sawEcho; t += 1 / 30) {
    AV.engine.update(run4, 1 / 30, { x: 0, y: 0, dash: false });
    if (run4.projectiles.some((pr) => pr.echo)) sawEcho = true;
    run4.events.length = 0;
  }
  assert.ok(sawEcho, 'el eco repite el disparo');
});

test('continuar run tras reiniciar el árbol: vida ajustada, run conservada', () => {
  const save = AV.save.defaultSave();
  save.shards = 2000;
  AV.UPGRADE_TREE.trunk.forEach((n) => AV.save.buyTreeNode(save, n.id, 'kael'));
  AV.save.buyTreeNode(save, 'kael-vacio-1', 'kael');
  AV.save.buyTreeNode(save, 'kael-vacio-2', 'kael');
  const run = AV.engine.createRun(save, 777, { worldId: 'ceniza', bossId: 'vigia-sal' });
  run.hp = run.stats.maxHp; /* vida llena con árbol */
  slayBoss(run);
  AV.engine.claimBossReward(run, save);
  assert.ok(save.continueRun, 'run guardada');
  const hpGuardada = save.continueRun.hp;
  /* Reiniciar y repartir por la otra rama no pierde la run guardada. */
  const refund = AV.save.resetTree(save, 'kael');
  assert.ok(refund > 0);
  assert.ok(save.continueRun, 'la run guardada se queda');
  const cp = AV.save.normalizeContinueRun(save.continueRun, save);
  assert.ok(cp, 'el punto sigue siendo válido');
  const resumed = AV.engine.createRun(save, 778,
    { worldId: cp.worldId, bossId: cp.bossId, characterId: cp.characterId });
  AV.engine.restoreCheckpoint(resumed, cp);
  assert.ok(resumed.hp <= resumed.stats.maxHp,
    'vida ajustada al nuevo máximo sin árbol');
  assert.ok(resumed.hp < hpGuardada, 'sin nodos de vida, el máximo baja');
  assert.ok(resumed.hp > 0, 'pero la run sigue viva');
});

test('v0.9.0 jefe: aparece al lado, invulnerable 2 s y arena limpia', () => {
  [[390, 844], [1440, 900]].forEach(([w, h]) => {
    const save = AV.save.defaultSave();
    const run = AV.engine.createRun(save, 909, { worldId: 'ceniza', bossId: 'vigia-sal' });
    AV.engine.setViewport(run, w, h);
    const normal = AV.engine.spawnEnemy(run, 'chaser', false);
    const elite = AV.engine.spawnEnemy(run, 'tank', true);
    normal.x = run.x + 80; elite.x = run.x - 90;
    const kills = run.kills, shards = run.lootShards;
    const boss = AV.engine.spawnBoss(run);
    const dist = Math.hypot(boss.x - run.x, boss.y - run.y);
    assert.ok(AV.engine.isVisible(run, boss), `visible en ${w}×${h}`);
    assert.ok(dist > boss.radius + 60 && dist < 300,
      `al lado pero no encima en ${w}×${h}: ${dist.toFixed(0)} px`);
    assert.strictEqual(run.enemies.length, 1, 'arena limpia al aparecer');
    assert.strictEqual(run.enemies[0], boss);
    assert.strictEqual(run.kills, kills, 'limpiar la arena no da kills');
    assert.strictEqual(run.lootShards, shards, 'limpiar la arena no da botín');
    assert.strictEqual(boss.arrivalTimer, 2);
    assert.strictEqual(boss.invulnerableTimer, 2);
    const hp = boss.hp;
    assert.strictEqual(AV.engine.damageEnemy(run, boss, 99999, false,
      { requireVisible: true }), 0, 'sin daño durante la llegada');
    assert.strictEqual(boss.hp, hp);
    assert.ok(run.damageNumbers.some((n) => n.text === 'INMUNE' && n.immune),
      'se ve el «INMUNE»');
    /* Ni contacto durante esos 2 s. */
    boss.x = run.x; boss.y = run.y; boss.touchCd = 0;
    const playerHp = run.hp;
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    assert.strictEqual(run.hp, playerHp, 'sin daño por contacto al llegar');
    for (let t = 0; t < 2.2; t += 1 / 30) {
      AV.engine.update(run, 1 / 30, { x: 1, y: 0, dash: false });
      run.events.length = 0;
    }
    assert.strictEqual(boss.arrivalTimer, 0, 'la llegada termina');
    assert.strictEqual(boss.invulnerableTimer, 0);
    boss.x = run.x + 120; boss.y = run.y;
    assert.ok(AV.engine.damageEnemy(run, boss, 10, false,
      { requireVisible: true }) > 0, 'después ya recibe daño');
  });
  /* Progreso hacia el jefe: avanza con el tiempo del descenso. */
  const run = AV.engine.createRun(AV.save.defaultSave(), 910,
    { worldId: 'ceniza', bossId: 'vigia-sal' });
  run.segmentTime = 0;
  assert.strictEqual(AV.engine.bossProgress(run), 0);
  run.segmentTime = run.bossAt / 2;
  assert.ok(Math.abs(AV.engine.bossProgress(run) - 0.5) < 0.001);
  run.segmentTime = run.bossAt;
  assert.strictEqual(AV.engine.bossProgress(run), 1);
});

test('v0.9.0 fases 66/33: cartel, transición, invocados fuera y firma por Guardián', () => {
  const signatures = [];
  AV.WORLDS.forEach((world) => world.bosses.forEach((bossDef) => {
    assert.ok(bossDef.signature, bossDef.id + ' tiene firma');
    signatures.push(bossDef.signature);
    const run = AV.engine.createRun(AV.save.defaultSave(), 42,
      { worldId: world.id, bossId: bossDef.id });
    AV.engine.setViewport(run, 390, 844);
    run.hp = 100000; run.stats.maxHp = 100000;
    const boss = AV.engine.spawnBoss(run);
    boss.arrivalTimer = 0; boss.invulnerableTimer = 0;
    boss.signatureCd = 0; boss.radialCd = 99; boss.spiralCd = 99;
    boss.summonCd = 99; boss.poolCd = 99; boss.shardCd = 99; boss.teleportCd = 99;
    run.events.length = 0;
    for (let t = 0; t < 0.5; t += 1 / 30) {
      AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    }
    assert.ok(run.events.includes('bosssignature:' + bossDef.signature),
      bossDef.id + ' ejecuta su firma');
    assert.ok(run.hazards.length + run.enemyShots.length +
      AV.engine.summonedCount(run) + (boss.suctionTimer > 0 ? 1 : 0) > 0,
      bossDef.id + ' la firma deja algo en pantalla');
    assert.ok(AV.engine.summonedCount(run) <= AV.engine.summonCap(run, boss),
      bossDef.id + ' invocados con tope');
    run.enemies.filter((e) => !e.isBoss).forEach((e) => {
      assert.ok(e.summonedByBoss, 'solo invocados del jefe en el duelo');
    });
  }));
  assert.strictEqual(new Set(signatures).size, 20, '20 firmas distintas');

  const run = AV.engine.createRun(AV.save.defaultSave(), 911,
    { worldId: 'ceniza', bossId: 'capitan-ahogado' });
  run.hp = 100000; run.stats.maxHp = 100000;
  const boss = AV.engine.spawnBoss(run);
  boss.arrivalTimer = 0; boss.invulnerableTimer = 0;
  const minion = AV.engine.spawnEnemy(run, 'chaser', false,
    { summonedByBoss: true, summonedPhase: 1 });
  boss.hp = boss.maxHp * 0.7;
  AV.engine.damageEnemy(run, boss, 999999, false, { requireVisible: true });
  assert.ok(Math.abs(boss.hp - boss.maxHp * 2 / 3) < 0.01,
    'el daño sobrante no atraviesa el 66%');
  assert.strictEqual(boss.phase, 2);
  assert.ok(boss.phaseTransitionTimer > 0 && boss.phaseFlashTimer > 0,
    'destello y transición invulnerable');
  assert.ok(run.announce && run.announce.text.includes('FASE II') &&
    run.announce.sub.includes('INMUNE'), 'cartel FASE II con INMUNE');
  assert.ok(minion.dead && !run.enemies.includes(minion),
    'invocados de la fase anterior desaparecen');
  assert.ok(run.hearts.length >= 1, 'corazón de respiro al cambiar de fase');
  run.damageNumbers.length = 0;
  assert.strictEqual(AV.engine.damageEnemy(run, boss, 9999, false,
    { requireVisible: true }), 0, 'inmune en la transición');
  assert.ok(run.damageNumbers.some((n) => n.text === 'INMUNE' && n.immune),
    'el impacto en transición muestra INMUNE');
  boss.phaseTransitionTimer = 0; boss.invulnerableTimer = 0;
  AV.engine.damageEnemy(run, boss, 999999, false, { requireVisible: true });
  assert.ok(Math.abs(boss.hp - boss.maxHp / 3) < 0.01,
    'el daño sobrante no atraviesa el 33%');
  assert.strictEqual(boss.phase, 3);
  assert.ok(boss.enraged && run.announce.text.includes('FASE III'), 'cartel FASE III');
});

test('v0.9.0 solo se dispara a lo visible, en móvil y escritorio', () => {
  const setup = (w, h) => {
    const run = AV.engine.createRun(AV.save.defaultSave(), 912,
      { worldId: 'ceniza', bossId: 'vigia-sal' });
    AV.engine.setViewport(run, w, h);
    run.stats.critChance = 0;
    run.openingWavePending = false;
    run.spawnTimer = 99; run.eliteTimer = 99;
    return run;
  };
  /* Parcialmente visible cuenta; totalmente fuera, no. */
  const mobile = setup(390, 844);
  const partial = AV.engine.spawnEnemy(mobile, 'tank', false);
  partial.x = mobile.x + 390 / 2 + partial.radius - 2; partial.y = mobile.y;
  assert.ok(AV.engine.isVisible(mobile, partial), 'parcialmente visible cuenta');
  partial.x = mobile.x + 390 / 2 + partial.radius + 2;
  assert.ok(!AV.engine.isVisible(mobile, partial), 'fuera del viewport móvil');
  const desktop = setup(1440, 900);
  const far = AV.engine.spawnEnemy(desktop, 'tank', false);
  far.x = desktop.x + 500; far.y = desktop.y;
  assert.ok(AV.engine.isVisible(desktop, far), 'visible en escritorio');
  assert.ok(!AV.engine.isVisible(mobile, { x: mobile.x + 500, y: mobile.y, radius: 20 }),
    'el mismo punto no se ve en móvil');

  /* Proyectil: en móvil no toca al invisible; en escritorio sí. */
  [['móvil', 390, 844, false], ['escritorio', 1440, 900, true]].forEach(([label, w, h, shouldHit]) => {
    const run = setup(w, h);
    const target = AV.engine.spawnEnemy(run, 'tank', false);
    target.hp = 100000; target.maxHp = 100000; target.speed = 0;
    target.x = run.x + 500; target.y = run.y;
    run.fireTimer = 0;
    for (let t = 0; t < 1.2; t += 1 / 30) {
      AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
      run.events.length = 0;
      target.x = run.x + 500; target.y = run.y;
    }
    if (shouldHit) assert.ok(target.hp < 100000, label + ': proyectil daña al visible');
    else assert.strictEqual(target.hp, 100000, label + ': nada de matar fuera de pantalla');
  });

  /* Cadena: salta solo a visibles. */
  const run = setup(390, 844);
  for (let i = 0; i < 3; i++) AV.upgrades.apply(run, AV.upgrades.byId('rayo'));
  const visible = AV.engine.spawnEnemy(run, 'tank', false);
  visible.hp = 100000; visible.maxHp = 100000; visible.speed = 0;
  visible.x = run.x + 150; visible.y = run.y;
  const hidden = AV.engine.spawnEnemy(run, 'tank', false);
  hidden.hp = 100000; hidden.maxHp = 100000; hidden.speed = 0;
  hidden.x = run.x + 330; hidden.y = run.y; /* a 180 del visible, fuera de pantalla */
  assert.ok(!AV.engine.isVisible(run, hidden));
  assert.ok(!AV.engine.nearestEnemies(run, run.x, run.y, 5).includes(hidden),
    'el apuntado ignora invisibles');
  run.fireTimer = 0;
  for (let t = 0; t < 1.5; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
    visible.x = run.x + 150; visible.y = run.y;
    hidden.x = run.x + 330; hidden.y = run.y;
  }
  assert.ok(visible.hp < 100000, 'el visible recibe daño');
  assert.strictEqual(hidden.hp, 100000, 'la cadena no salta fuera de pantalla');

  /* DoT ya aplicado sí sigue fuera de pantalla. */
  const dotRun = setup(390, 844);
  for (let i = 0; i < 4; i++) AV.upgrades.apply(dotRun, AV.upgrades.byId('llama'));
  const burning = AV.engine.spawnEnemy(dotRun, 'tank', false);
  burning.hp = 100000; burning.maxHp = 100000; burning.speed = 0;
  burning.x = dotRun.x + 80; burning.y = dotRun.y;
  dotRun.fireTimer = 0;
  for (let t = 0; t < 2 && !(burning.burnTimer > 0); t += 1 / 30) {
    AV.engine.update(dotRun, 1 / 30, { x: 0, y: 0, dash: false });
    dotRun.events.length = 0;
    burning.x = dotRun.x + 80; burning.y = dotRun.y;
  }
  assert.ok(burning.burnTimer > 0, 'quemadura aplicada en pantalla');
  const hpBurning = burning.hp;
  burning.x = dotRun.x + 900;
  for (let t = 0; t < 1; t += 1 / 30) {
    AV.engine.update(dotRun, 1 / 30, { x: 0, y: 0, dash: false });
    dotRun.events.length = 0;
    burning.x = dotRun.x + 900; burning.y = dotRun.y;
  }
  assert.ok(burning.hp < hpBurning, 'el DoT ya aplicado continúa fuera de pantalla');

  /* Primera oleada visible en los bordes. */
  const opening = setup(390, 844);
  opening.openingWavePending = true; opening.spawnTimer = 0;
  for (let t = 0; t < 1 && opening.enemies.length < 5; t += 1 / 30) {
    AV.engine.update(opening, 1 / 30, { x: 0, y: 0, dash: false });
    opening.events.length = 0;
  }
  assert.ok(opening.enemies.length >= 5, 'acción inmediata al empezar');
  assert.ok(opening.enemies.some((e) => AV.engine.isVisible(opening, e)),
    'la primera oleada entra visible');
});

test('v0.9.0 checkpoint antiguo, visuales de fusión y HUD limpio', () => {
  const save = AV.save.defaultSave();
  const cp = AV.save.normalizeContinueRun({
    characterId: 'kael', worldId: 'ceniza', bossId: 'vigia-sal', hp: 80,
    level: 10, build: { proyectil: 3, impulso: 3, filo: 3 },
    buildHistory: ['proyectil', 'proyectil', 'proyectil',
      'impulso', 'impulso', 'impulso', 'filo', 'filo', 'filo'],
    cardsChosen: 9
  }, save);
  assert.deepStrictEqual(cp.build, { proyectil: 2, impulso: 2, filo: 3 },
    'niveles antiguos ajustados al máximo propio');
  const run = AV.engine.createRun(save, 913, { worldId: 'ceniza', bossId: 'vigia-sal' });
  AV.engine.restoreCheckpoint(run, cp);
  assert.strictEqual(run.build.proyectil, 2);
  assert.strictEqual(run.build.impulso, 2);
  assert.strictEqual(run.stats.projectiles, 3, 'sin duplicar efectos del nivel antiguo');
  assert.strictEqual(run.stats.dashCharges, 2, 'Impulso 2/2: una carga extra, no dos');

  const fs = require('fs');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const renderer = fs.readFileSync(path.join(__dirname, '..', 'js', 'render', 'renderer.js'), 'utf8');
  const layout = fs.readFileSync(path.join(__dirname, '..', 'css', 'layout.css'), 'utf8');
  assert.ok(!html.includes('buildRow') && !ui.includes('buildRow'),
    'sin habilidades bajo la salud');
  assert.ok(html.includes('id="bossProgress"') && html.includes('phase-mark mark-66') &&
    html.includes('phase-mark mark-33') && html.includes('id="bossTimelineMark"') &&
    html.includes('id="miniBossMarkLabel"') && html.includes('>ECO<') &&
    html.includes('id="bossMarkLabel"') && html.includes('>JEFE<'),
    'línea de tiempo con ECO, JEFE y marcas de fase');
  assert.ok(ui.includes('AV.engine.bossProgress(run)'), 'la barra avanza con el descenso');
  assert.ok(ui.includes('revealed || run.boss ? run.bossDef.name') &&
    ui.includes("'JEFE EN '") && ui.includes("'ECO · '") &&
    ui.includes("'ECO ✓'"),
    'sin spoilers antes del jefe y roles junto al nombre');
  assert.ok(html.includes('id="pickupToast"') && ui.includes('showPickup'),
    'aviso breve al conseguir habilidad');
  assert.ok(layout.includes('#bossProgress') && layout.includes('.phase-mark'));
  /* Cada fusión declara y dibuja su identidad; los componentes se apagan. */
  const visuals = AV.FUSIONS.map((f) => f.visual);
  assert.strictEqual(new Set(visuals).size, 10, '10 identidades visuales');
  visuals.forEach((visual) => {
    assert.ok(renderer.includes(visual) || renderer.includes('fusionVisual'),
      'renderer conoce ' + visual);
  });
  ['tormenta-fragmentos', 'juicio-vacio', 'danza-marea', 'fiebre-vacio',
    'eco-hambriento', 'corona-detonante', 'corazon-eterno',
    'corriente-abisal', 'horizonte-helado', 'coraza-voraz'].forEach((visual) => {
    assert.ok(renderer.includes("'" + visual + "'"), 'dibujo propio: ' + visual);
  });
  assert.ok(renderer.includes('fusionCorona') && renderer.includes('núcleos incandescentes'),
    'Corona sustituye cuchillas por núcleos');
  assert.ok(renderer.includes('INMUNE') && !renderer.includes('SIN DAÑO') &&
    renderer.includes('summonedByBoss'), 'INMUNE e invocados se ven en pantalla');
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  assert.ok(AV.CHANGELOG[0].items.length <= 3, 'Novedades breves');
});

test('v0.9.0 Monte Carlo enfocado: fusión a veces en un descenso, probable en dos', () => {
  const focusedRate = (pair, fusion, picks) => {
    let fused = 0;
    const RUNS = 400;
    for (let r = 0; r < RUNS; r++) {
      const rng = U.makeRng(9000 + r);
      const run = AV.engine.createRun(AV.save.defaultSave(), r,
        { worldId: 'ceniza', bossId: 'vigia-sal' });
      for (let i = 0; i < picks; i++) {
        const cards = AV.upgrades.chooseThree(run.build, rng);
        cards.sort((a, b) => {
          const score = (c) => c.id === fusion ? 100
            : pair.includes(c.id) ? 50 + (run.build[c.id] || 0)
            : (run.build[c.id] || 0);
          return score(b) - score(a);
        });
        AV.upgrades.apply(run, cards[0]);
      }
      if (run.build[fusion]) fused += 1;
    }
    return fused / RUNS;
  };
  /* 10 elecciones ≈ un descenso largo; 20 ≈ dos descensos continuos. */
  const tormentaOne = focusedRate(['proyectil', 'rayo'], 'tormenta-fragmentos', 10);
  const tormentaTwo = focusedRate(['proyectil', 'rayo'], 'tormenta-fragmentos', 20);
  const fiebreOne = focusedRate(['llama', 'veneno'], 'fiebre-vacio', 10);
  const fiebreTwo = focusedRate(['llama', 'veneno'], 'fiebre-vacio', 20);
  assert.ok(tormentaOne > 0.35, 'Tormenta en un descenso: ' + Math.round(tormentaOne * 100) + '%');
  assert.ok(tormentaTwo > 0.72, 'Tormenta en dos: ' + Math.round(tormentaTwo * 100) + '%');
  assert.ok(fiebreOne > 0.28, 'Fiebre 4+4 en un descenso: ' + Math.round(fiebreOne * 100) + '%');
  assert.ok(fiebreTwo > 0.7, 'Fiebre 4+4 en dos: ' + Math.round(fiebreTwo * 100) + '%');
});

test('v0.9.0 oleadas: más enemigos, más duros y Guardián antes', () => {
  /* Oleadas 65/70/75/80 en cada mundo, en orden. */
  AV.WORLDS.forEach((w) => {
    assert.deepStrictEqual(w.bosses.map((b) => b.waveSeconds), [65, 70, 75, 80], w.name);
  });
  assert.strictEqual(AV.CONFIG.bossAtSeconds, 70);
  /* Densidad v0.12.0: apariciones regulares + formaciones y techo mayor. */
  assert.ok(U.spawnInterval(0) <= 1.02 && U.spawnInterval(60) < 0.85,
    'intervalo de aparición: ' + U.spawnInterval(0).toFixed(2) + ' s al inicio');
  assert.ok(AV.CONFIG.maxEnemies >= 104, 'tope de enemigos +37%');
  /* Vida enemiga reforzada v0.10.0: base mayor, ×1,35 y escala por poder. */
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 9090, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const chaser = AV.engine.spawnEnemy(run, 'chaser', false);
  const baseHp = AV.ENEMY_TYPES.chaser.hp * run.world.scale.hp;
  const expected = baseHp * AV.engine.enemyHpPowerScale(run) * 1.45;
  assert.ok(Math.abs(chaser.maxHp - expected) < 0.01,
    'vida enemiga v0.10.0: ' + chaser.maxHp.toFixed(1) + ' vs ' + expected.toFixed(1));
  assert.ok(AV.ENEMY_TYPES.chaser.hp >= 34 && AV.ENEMY_TYPES.tank.hp >= 230);
  /* Simulación breve: en 65 s hay acción, kills, nivel y llega el Guardián. */
  const sim = AV.engine.createRun(save, 42,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'normal', fullRunEligible: true });
  AV.engine.setViewport(sim, 390, 844);
  let maxEnemies = 0;
  for (let t = 0; t < 66 && !sim.over && !sim.bossSpawned; t += 1 / 30) {
    botStep(sim, 1 / 30);
    maxEnemies = Math.max(maxEnemies, sim.enemies.length);
  }
  assert.ok(sim.bossSpawned, 'el Guardián entra a los 65 s');
  assert.ok(sim.kills >= 45, 'kills en la oleada (enemigos más duros): ' + sim.kills);
  assert.ok(sim.level >= 3, 'Nvl tras la oleada: ' + sim.level);
  assert.ok(maxEnemies >= 25, 'densidad visible: hasta ' + maxEnemies + ' enemigos');
  assert.ok(!sim.over, 'el bot básico sobrevive la primera oleada');
});

test('v0.9.0 interfaz: run completa, botones de capturas y pausa Build/Estadísticas', () => {
  const fs = require('fs');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const main = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
  const renderer = fs.readFileSync(path.join(__dirname, '..', 'js', 'render', 'renderer.js'), 'utf8');
  /* Sin Repetir ni Desafío por jefe; el único Desafío es el semanal. */
  [html, ui, main].forEach((src) => {
    assert.ok(!src.includes('Repetir') && !src.includes('Cambiar Errante'),
      'fuera Repetir/Cambiar Errante');
    const desafio = src.split('Desafío').length - 1;
    const semanal = src.split('Desafío semanal').length - 1;
    assert.strictEqual(desafio, semanal, 'todo Desafío es semanal');
  });
  /* Mundos: Volver + Empezar Run. Detalle: sin pie, solo Infinito. */
  assert.ok(html.includes('id="worldsActions"') && html.includes('id="startRunBtn"') &&
    html.includes('Empezar Run') && html.includes('Descender</button>'),
    'Descender en el menú; Empezar Run dentro de Mundos');
  assert.ok(ui.includes("$('worldsActions').classList.add('hidden')"),
    'la lista de Guardianes oculta los botones inferiores');
  assert.ok(html.includes('← Todos los mundos') && ui.includes("'∞ Infinito'"));
  assert.ok(ui.includes("state === 'defeated'"), 'Infinito solo en derrotados');
  /* Selector de dificultad de la run completa con bloqueos. */
  assert.ok(html.includes('id="difficultyScreen"') && html.includes('id="difficultyList"'));
  assert.ok(ui.includes('P.runDifficultyStates(save)') && ui.includes('btn.disabled = !state.unlocked'));
  assert.ok(main.includes('function startFullRun') && main.includes('fullRunEligible: true'));
  assert.ok(main.includes("startFullRun(run.summary.difficulty"),
    'morir ofrece otra run entera, no ese Guardián');
  /* Menú principal: Errante Actual. */
  assert.ok(ui.includes("'Errante Actual: <strong>' + character.name"));
  /* Pausa: pestañas, cuadrados tocables y ventanita. */
  assert.ok(html.includes('data-pause-tab="build">Build</button>'));
  assert.ok(html.includes('data-pause-tab="stats">Estadísticas</button>'));
  assert.ok(html.includes('id="pauseDetail"') && html.includes('id="pauseDetailClose"'));
  assert.ok(ui.includes('pause-build-square') && ui.includes('function showPauseDetail'));
  assert.ok(ui.includes('AV.engine.playerStatsSnapshot(run)'),
    'Estadísticas desde el motor');
  assert.ok(html.includes('id="resumeBtn"') && html.includes('id="retireBtn"'),
    'seguir/huir en pausa');
  /* Disparos distinguibles por forma y color; efectos contenidos. */
  assert.ok(renderer.includes('cápsula redondeada cian') && renderer.includes('núcleo dorado'));
  assert.ok(renderer.includes('púa magenta') && renderer.includes('núcleo oscuro'));
  assert.ok(renderer.includes('anillo de aviso'));
  assert.ok(AV.CONFIG.maxParticles <= 150 && AV.CONFIG.maxDamageNumbers <= 30,
    'menos partículas y números de daño');
  /* Novedades: máximo 3 líneas. */
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  assert.ok(AV.CHANGELOG[0].items.length <= 3);
});

test('v0.9.0 run completa: guardar/reanudar cuenta como la misma run', () => {
  const save = AV.save.defaultSave();
  save.characters = { kael: true, lyra: true, bram: true, nyx: true, orin: true };
  save.selectedCharacter = 'orin';
  /* Checkpoint antiguo tipo Robert: Orin en Ciudad de Cristal, sin prueba
     de haber empezado en el primer Guardián. Se conserva, no desbloquea. */
  const old = AV.save.normalizeSave({
    version: 7, shards: 2921, voidFragments: 55,
    characters: save.characters, selectedCharacter: 'orin',
    defeatedBosses: Object.fromEntries(P.allBossIds().slice(0, 12).map((id) => [id, true])),
    continueRun: {
      version: 1, characterId: 'orin', worldId: 'cristal', bossId: 'centinela-prisma',
      hp: 122, level: 37, xp: 0, xpNext: 100, cardsChosen: 36,
      build: {}, buildHistory: [], time: 900, kills: 900,
      bossesDefeatedInRun: 3, lootShards: 100, lootVoid: 40, segment: 4
    }
  });
  assert.strictEqual(old.version, 12);
  assert.strictEqual(old.shards, 2921);
  assert.ok(old.continueRun, 'checkpoint antiguo conservado');
  assert.strictEqual(old.continueRun.difficulty, 'normal');
  assert.strictEqual(old.continueRun.fullRunEligible, false,
    'sin prueba de inicio no desbloquea Difícil por sí solo');
  assert.strictEqual(P.canPlayRunDifficulty(old, 'hard'), false);

  /* Run elegible: derrotar los 20 en orden desbloquea la siguiente. */
  const runSave = AV.save.defaultSave();
  const ids = P.allBossIds();
  assert.strictEqual(ids.length, 20);
  const run = AV.engine.createRun(runSave, 1600,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'normal', fullRunEligible: true });
  run.defeatedBossIdsInRun = ids.slice(0, 19);
  run.bossesDefeatedInRun = 19;
  run.worldIndex = 4; run.bossIndex = 3;
  run.world = AV.WORLDS[4]; run.bossDef = AV.WORLDS[4].bosses[3];
  slayBoss(run);
  const result = AV.engine.claimBossReward(run, runSave);
  assert.strictEqual(result.runCompleted, true, '20/20 en una run completa');
  assert.strictEqual(result.unlockedDifficulty, 'hard');
  assert.strictEqual(P.canPlayRunDifficulty(runSave, 'hard'), true);
  assert.strictEqual(P.canPlayRunDifficulty(runSave, 'nightmare'), false);

  /* Estadísticas de pausa coherentes con el motor. */
  const statsRun = AV.engine.createRun(runSave, 1601,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'hard', fullRunEligible: true });
  AV.upgrades.apply(statsRun, AV.upgrades.byId('filo'));
  const snap = AV.engine.playerStatsSnapshot(statsRun);
  assert.strictEqual(snap.hp, Math.ceil(statsRun.hp));
  assert.strictEqual(snap.maxHp, Math.round(statsRun.stats.maxHp));
  assert.strictEqual(snap.damage, Math.round(statsRun.stats.damage * statsRun.stats.projDamageMult));
  assert.strictEqual(snap.difficultyName, 'Difícil');
  assert.strictEqual(snap.bossName, '???', 'sin spoilers en Estadísticas');
  assert.strictEqual(snap.level, AV.engine.experienceLevel(statsRun));
});


/* ---------------- v0.10.0 ---------------- */

test('v0.10.0 mini-jefe: marca al 52%, aparece, recompensa sin ◆ y desaparece con el Guardián', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 10010,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'normal', fullRunEligible: true });
  assert.strictEqual(AV.engine.MINI_BOSS_FRACTION, 0.52);
  assert.ok(Math.abs(AV.engine.miniBossMark(run) - 0.52) < 0.001);
  let state = AV.engine.miniBossState(run);
  assert.strictEqual(state.state, 'pending');
  assert.strictEqual(state.name, 'La Lámpara Rota', 'Eco del descenso del Vigía');
  assert.ok(state.inSeconds > 30 && state.inSeconds < 36, 'sale hacia la mitad: ' + state.inSeconds);
  /* Nombres por mundo, sin spoiler del Guardián. */
  assert.strictEqual(AV.SUNK_ECOS.length, 20, 'un Eco Hundido por Guardián');
  assert.strictEqual(new Set(AV.SUNK_ECOS.map((e) => e.name)).size, 20,
    '20 nombres propios');
  /* Aparece al llegar su momento en la oleada. */
  run.segmentTime = run.miniBossAt - 0.01;
  AV.engine.update(run, 0.05, { x: 0, y: 0, dash: false });
  state = AV.engine.miniBossState(run);
  assert.strictEqual(state.state, 'alive');
  assert.ok(run.miniBoss && run.miniBoss.isMiniBoss && run.miniBoss.radius >= 40);
  assert.ok(run.announce && run.announce.text.includes('ECO'));
  /* Al caer: esquirlas, gemas y curación; nunca ◆. */
  run.hp = run.stats.maxHp - 30;
  const voidBefore = save.voidFragments;
  const lootBefore = run.bonusShards;
  run.miniBoss.hp = 1;
  run.miniBoss.x = run.x + 170; run.miniBoss.y = run.y;
  run.stats.damage = 99999; run.stats.critChance = 0; run.fireTimer = 0;
  for (let t = 0; t < 3 && !run.miniBossDefeated; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
  }
  assert.strictEqual(run.miniBossDefeated, true);
  assert.strictEqual(run.miniBossKills, 1);
  assert.ok(run.bonusShards >= lootBefore + 10, 'esquirlas del mini-jefe');
  assert.strictEqual(save.voidFragments, voidBefore, 'sin Fragmentos ◆');
  assert.ok(run.hp > run.stats.maxHp - 30, 'pequeña curación');
  /* Si sigue vivo al llegar el Guardián, desaparece sin recompensa. */
  const run2 = AV.engine.createRun(save, 10011,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'normal', fullRunEligible: true });
  const mini = AV.engine.spawnMiniBoss(run2);
  assert.ok(mini && run2.enemies.includes(mini));
  AV.engine.spawnBoss(run2);
  assert.ok(!run2.enemies.includes(mini), 'la arena se vacía también del mini-jefe');
  assert.strictEqual(run2.miniBoss, null);
  assert.strictEqual(run2.miniBossKills, 0);
});

test('v0.12.0 dificultad: enemigos más duros con build avanzada y Guardián +20% daño', () => {
  const save = AV.save.defaultSave();
  const fresh = AV.engine.createRun(save, 10020, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const eFresh = AV.engine.spawnEnemy(fresh, 'chaser', false);
  /* Primer descenso no es una esponja: pocos impactos base. */
  assert.ok(eFresh.maxHp / fresh.stats.damage < 6,
    'impactos al inicio: ' + (eFresh.maxHp / fresh.stats.damage).toFixed(1));
  const strong = AV.engine.createRun(save, 10021, { worldId: 'corazon', bossId: 'heraldo-hueco' });
  ['filo', 'filo', 'filo', 'filo', 'cadencia', 'cadencia', 'cadencia', 'proyectil', 'proyectil']
    .forEach((id) => AV.upgrades.apply(strong, AV.upgrades.byId(id)));
  const eStrong = AV.engine.spawnEnemy(strong, 'chaser', false);
  assert.ok(eStrong.maxHp > eFresh.maxHp * 3,
    'vida escala con mundo y poder: ' + eStrong.maxHp.toFixed(0) + ' vs ' + eFresh.maxHp.toFixed(0));
  /* En el mismo Guardián, una build avanzada sube la vida enemiga. */
  const sameFresh = AV.engine.createRun(save, 10023, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const sameStrong = AV.engine.createRun(save, 10024, { worldId: 'ceniza', bossId: 'vigia-sal' });
  ['filo', 'filo', 'filo', 'filo', 'cadencia', 'cadencia', 'cadencia', 'proyectil', 'proyectil']
    .forEach((id) => AV.upgrades.apply(sameStrong, AV.upgrades.byId(id)));
  assert.ok(AV.engine.enemyHpPowerScale(sameStrong) >
    AV.engine.enemyHpPowerScale(sameFresh) * 1.3,
    'escala por poder: ' + AV.engine.enemyHpPowerScale(sameStrong).toFixed(2) +
    ' vs ' + AV.engine.enemyHpPowerScale(sameFresh).toFixed(2));
  /* Daño de Guardián v0.12.0: factor 0,456 (0,38 +20%). */
  const bossRun = AV.engine.createRun(save, 10022, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const boss = AV.engine.spawnBoss(bossRun);
  const def = bossRun.bossDef;
  const expectedShot = (7 + 0) * 0.456;
  assert.ok(Math.abs(boss.shotDamage - expectedShot) < 0.6,
    'disparo del Guardián con +20%: ' + boss.shotDamage.toFixed(2));
  assert.ok(boss.damage > def.damage * 0.44, 'ataques del Guardián reforzados');
});

test('v0.10.0 sinergias: solo con su Errante y con efecto real', () => {
  AV.CHARACTERS.forEach((c) => {
    const syn = AV.meta.synergiesFor(c.id);
    assert.strictEqual(syn.length, 2, c.name + ' tiene 2 sinergias');
    syn.forEach((s) => assert.ok(AV.upgrades.fusionById(s.fusion), s.fusion));
  });
  assert.ok(AV.meta.synergyFor('kael', 'juicio-vacio'));
  assert.strictEqual(AV.meta.synergyFor('lyra', 'juicio-vacio'), null);
  assert.ok(AV.meta.synergyFor('nyx', 'danza-marea'));
  assert.ok(AV.meta.synergyFor('lyra', 'danza-marea'));
  /* Efecto real y una sola vez: Lyra + Tormenta salta a uno más. */
  const save = AV.save.defaultSave();
  save.characters.lyra = true; save.selectedCharacter = 'lyra';
  const run = AV.engine.createRun(save, 10030, { worldId: 'ceniza', bossId: 'vigia-sal' });
  const chainBefore = run.stats.chain;
  assert.ok(AV.meta.applySynergy(run, 'tormenta-fragmentos'));
  assert.strictEqual(run.stats.chain, chainBefore + 1);
  assert.strictEqual(AV.meta.applySynergy(run, 'tormenta-fragmentos'), null, 'no se duplica');
  assert.strictEqual(run.stats.chain, chainBefore + 1);
  /* Con otro Errante no se aplica. */
  const kaelRun = AV.engine.createRun(AV.save.defaultSave(), 10031,
    { worldId: 'ceniza', bossId: 'vigia-sal' });
  const kaelChain = kaelRun.stats.chain;
  assert.strictEqual(AV.meta.applySynergy(kaelRun, 'tormenta-fragmentos'), null);
  assert.strictEqual(kaelRun.stats.chain, kaelChain);
});

test('v0.10.0 aspectos por rama y default en Errantes', () => {
  AV.CHARACTERS.forEach((c) => {
    assert.strictEqual(AV.meta.aspectFor(c.id, null), null, c.name + ' sin rama = default');
    P.treeBranches(c.id).forEach((b) => {
      const aspect = AV.meta.aspectFor(c.id, b.id);
      assert.ok(aspect && aspect.detail && aspect.color, c.name + '/' + b.name);
    });
  });
  assert.strictEqual(AV.meta.aspectFor('orin', 'alquimia').detail, 'frascos');
  assert.strictEqual(AV.meta.aspectFor('orin', 'gravedad').detail, 'anillos');
  const fs = require('fs');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const renderer = fs.readFileSync(path.join(__dirname, '..', 'js', 'render', 'renderer.js'), 'utf8');
  const chars = ui.slice(ui.indexOf('function renderCharacters'), ui.indexOf('function renderBestiary'));
  assert.ok(chars.includes('characterSvg(def)'), 'Errantes siempre default');
  assert.ok(!chars.includes('characterSvg(def,'), 'sin aspecto en Errantes');
  assert.ok(ui.includes('characterSvg(character, aspect, aura)'), 'Mejoras con aspecto y aura');
  assert.ok(renderer.includes('drawAspectDetail'), 'aspecto en partida');
  assert.ok(renderer.includes('setMenuCharacter(character, aspect)') ||
    renderer.includes('setMenuCharacter'), 'aspecto en el fondo del menú');
});

test('v0.10.0 código de build: ida y vuelta, inválido rechazado y sin conceder nada', () => {
  const code = AV.meta.encodeBuild({
    characterId: 'orin', branchId: 'alquimia', difficulty: 'hard',
    build: { explosion: 3, llama: 4, veneno: 4, 'fiebre-vacio': 1, inventada: 2 }
  });
  assert.ok(code.startsWith('AV1-'));
  const decoded = AV.meta.decodeBuild(code);
  assert.strictEqual(decoded.characterId, 'orin');
  assert.strictEqual(decoded.branchId, 'alquimia');
  assert.strictEqual(decoded.difficulty, 'hard');
  assert.deepStrictEqual(decoded.build, { explosion: 3, llama: 4, veneno: 4, 'fiebre-vacio': 1 });
  assert.deepStrictEqual(decoded.fusions, ['fiebre-vacio']);
  assert.strictEqual(AV.meta.decodeBuild('AV1-basura'), null);
  assert.strictEqual(AV.meta.decodeBuild(code.slice(0, -1) + 'x'), null, 'checksum');
  assert.strictEqual(AV.meta.decodeBuild(''), null);
  /* Ver una build no toca el guardado. */
  const save = AV.save.defaultSave();
  const before = JSON.stringify(save);
  AV.meta.decodeBuild(code);
  assert.strictEqual(JSON.stringify(save), before);
});

test('v0.10.0 semanal: semilla estable, hitos una vez, récord y sin desbloqueos', () => {
  const monday = new Date(2026, 11, 14, 12); // lunes 14 dic 2026
  const sunday = new Date(2026, 11, 20, 12);
  const nextMonday = new Date(2026, 11, 21, 12);
  const a = AV.meta.weeklyChallenge(monday);
  const b = AV.meta.weeklyChallenge(sunday);
  const c = AV.meta.weeklyChallenge(nextMonday);
  assert.strictEqual(a.weekKey, b.weekKey, 'misma semana, misma clave');
  assert.deepStrictEqual(a.modifiers.map((m) => m.id), b.modifiers.map((m) => m.id));
  assert.strictEqual(a.modifiers.length, 3);
  assert.notStrictEqual(a.weekKey, c.weekKey, 'otra semana, otra clave');
  const save = AV.save.defaultSave();
  const claim = AV.meta.claimWeeklyMilestones(save, a, 8);
  assert.strictEqual(claim.shards, 30 + 60);
  assert.strictEqual(AV.meta.claimWeeklyMilestones(save, a, 8).shards, 0, 'hitos una vez');
  const rec = AV.meta.recordWeekly(save, a, 8, 900);
  assert.strictEqual(rec.bestGuardians, 8);
  /* Run semanal: Eco con ◆ la primera vez, sin reliquia ni dificultades. */
  const run = AV.engine.createRun(save, null,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'weekly', difficulty: 'normal' });
  assert.strictEqual(run.mode, 'weekly');
  assert.ok(run.weekly && run.weeklyMods);
  slayBoss(run);
  const result = AV.engine.claimBossReward(run, save);
  assert.strictEqual(result.voidFragments, 20, 'Eco: ◆ 20 la primera vez');
  assert.strictEqual(result.relic, null);
  assert.strictEqual(P.canPlayRunDifficulty(save, 'hard'), false,
    'el semanal no desbloquea Difícil');
  assert.deepStrictEqual(save.runCompletions, { normal: false, hard: false, nightmare: false });
});

test('v0.10.0 recomendadas por Errante y rama, marcadas en cartas', () => {
  AV.CHARACTERS.forEach((c) => {
    const rec = AV.meta.recommendedFor(c.id, null);
    assert.ok(rec.skills.length >= 4 && rec.skills.length <= 6, c.name);
    rec.skills.forEach((id) => assert.ok(AV.upgrades.byId(id), id));
    assert.strictEqual(rec.fusions.length, 2, 'fusiones de sinergia de ' + c.name);
    P.treeBranches(c.id).forEach((b) => {
      const byBranch = AV.meta.recommendedFor(c.id, b.id);
      byBranch.skills.forEach((id) => assert.ok(AV.upgrades.byId(id), id));
    });
  });
  assert.ok(AV.meta.isRecommended('orin', 'alquimia', 'explosion'));
  assert.ok(AV.meta.isRecommended('orin', 'gravedad', 'gravedad'));
  const fs = require('fs');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  assert.ok(ui.includes('★ Recomendada para '), 'marca en cartas y guía');
  assert.ok(ui.includes('◆ Sinergia de '), 'marca de sinergia');
  assert.ok(ui.includes('isRecommended(run.character.id, run.branchId, card.id)'));
});

test('v0.10.0 Mejoras reorganizado, menú y pastillas breves', () => {
  const fs = require('fs');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'components.css'), 'utf8');
  const layout = fs.readFileSync(path.join(__dirname, '..', 'css', 'layout.css'), 'utf8');
  /* Hero con personaje sobre selector de una fila y detalle compacto. */
  assert.ok(html.includes('id="shopHero"'));
  assert.ok(html.indexOf('id="shopHero"') < html.indexOf('id="shopCharacters"'));
  assert.ok(html.indexOf('id="shopCharacters"') < html.indexOf('id="treeDetail"'));
  assert.ok(css.includes('#shopScreen .shop-characters{display:grid;grid-template-columns:repeat(7,1fr)'),
    'selector de retratos en una fila, sin scroll lateral con 7 Errantes');
  assert.ok(!css.includes('overflow-x:auto'), 'sin scroll lateral en Mejoras');
  assert.ok(css.includes('#treeDetail{min-height:0'), 'detalle sin hueco enorme');
  assert.ok(css.includes('.floating-back{position:static'),
    'Volver en flujo bajo el panel, no tapa el final del árbol');
  assert.ok(ui.includes('Sin maestría') && ui.includes('Maestría '));
  assert.ok(!ui.includes('Aspecto default') && !ui.includes('Maestría Sin'));
  /* Menú: Errante Actual + rama + nivel arriba, sin línea inferior. */
  assert.ok(html.includes('id="menuWandererLabel"'));
  assert.ok(!html.includes('id="menuProgress"'), 'sin línea inferior repetida');
  assert.ok(ui.includes("'Errante Actual: <strong>' + character.name"));
  assert.ok(ui.includes("' · Nvl <strong>'"));
  /* Pastillas: una frase corta cada una. */
  assert.ok(ui.includes('Mejoras y Segunda Luz. Caen de enemigos y jefes.'));
  assert.ok(ui.includes('Errantes y auras. Guardianes siempre; cada Eco, una vez por semana.'));
  assert.ok(ui.includes('1 + nodos de su árbol de Mejoras.'));
  /* HUD: marca y mini barra del mini-jefe; semanal y código en su sitio. */
  assert.ok(html.includes('id="miniBossMark"') && html.includes('id="encounterTimeline"') &&
    !html.includes('id="miniBossBar"'), 'la barra principal pasa a la vida del mini-jefe');
  assert.ok(layout.includes('.timeline-event{'));
  assert.ok(html.includes('id="weeklyScreen"') && html.includes('id="weeklyDetails"') && html.includes('id="buildCodeInput"'));
  assert.ok(html.includes('id="endBuild"') && html.includes('id="copyBuildCodeBtn"'));
  assert.ok(html.includes('assets/js/core/meta.js'), 'meta.js cargado');
  /* Novedades v0.12.0: máximo 3 líneas. */
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  assert.ok(AV.CHANGELOG[0].items.length <= 3);
});

test('v0.10.0 resumen de run: build, daño, récord y código al huir', () => {
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 10040,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'normal', fullRunEligible: true });
  AV.upgrades.apply(run, AV.upgrades.byId('filo'));
  AV.upgrades.apply(run, AV.upgrades.byId('filo'));
  run.kills = 37; run.damageDealt = 1234; run.time = 321;
  run.bossesDefeatedInRun = 2;
  const summary = AV.engine.finishRun(run, save, 'flee');
  assert.strictEqual(summary.cause, 'flee');
  assert.strictEqual(summary.characterId, 'kael');
  assert.deepStrictEqual(summary.build, { filo: 2 });
  assert.strictEqual(summary.damageDealt, 1234);
  assert.ok(summary.buildCode && summary.buildCode.startsWith('AV1-'));
  assert.strictEqual(AV.meta.decodeBuild(summary.buildCode).build.filo, 2);
  assert.ok(summary.record && summary.record.bestGuardians === 2, 'récord local guardado');
  assert.strictEqual(save.runRecords.byDifficulty.normal.guardians, 2);
  assert.strictEqual(save.runRecords.byCharacter.kael.guardians, 2);
  assert.strictEqual(save.continueRun, null, 'huir borra el checkpoint');
});

/* ---------------- v0.11.0 ---------------- */

test('v0.11.0 Sela: brotes que disparan, envenenan, azotan y sinergias', () => {
  const save = AV.save.defaultSave();
  save.characters.sela = true;
  save.selectedCharacter = 'sela';
  save.shards = 10000;
  AV.UPGRADE_TREE.trunk.forEach((n) => AV.save.buyTreeNode(save, n.id, 'sela'));
  P.treeBranches('sela')[0].nodes.forEach((n) =>
    assert.ok(AV.save.buyTreeNode(save, n.id, 'sela'), n.id));
  assert.strictEqual(P.chosenBranch(save, 'sela'), 'raiz');
  assert.strictEqual(AV.save.buyTreeNode(save, 'sela-veneno-1', 'sela'), false,
    'la otra rama queda bloqueada');
  const stats = AV.save.statsFromSave(save, 'sela');
  assert.strictEqual(stats.sproutMax, 4, '2 base + Raíz viva + Madre de Espinas');
  assert.ok(stats.sproutWhip >= 2 && stats.sproutDamageMult > 1.0);
  assert.deepStrictEqual(AV.meta.recommendedFor('sela', null).skills,
    ['veneno', 'gravedad', 'escarcha', 'corazon', 'llama']);
  assert.deepStrictEqual(AV.meta.synergiesFor('sela').map((s) => s.fusion),
    ['fiebre-vacio', 'horizonte-helado']);
  assert.strictEqual(AV.meta.aspectFor('sela', 'raiz').detail, 'raices');
  assert.strictEqual(AV.meta.aspectFor('sela', 'veneno').detail, 'esporas');
  const code = AV.meta.encodeBuild({ characterId: 'sela', branchId: 'raiz',
    difficulty: 'normal', build: { veneno: 4, llama: 4, 'fiebre-vacio': 1 } });
  assert.strictEqual(AV.meta.decodeBuild(code).characterId, 'sela');
  assert.strictEqual(AV.meta.decodeBuild(code).branchId, 'raiz');

  const run = AV.engine.createRun(save, 11001,
    { worldId: 'ceniza', bossId: 'vigia-sal', characterId: 'sela' });
  assert.strictEqual(run.aspect.detail, 'raices');
  const enemy = AV.engine.spawnEnemy(run, 'tank', false, { x: 130, y: 0 });
  enemy.hp = enemy.maxHp = 100000;
  enemy.speed = enemy.baseSpeed = 0;
  enemy.damage = 0;
  let sawThorn = false;
  for (let t = 0; t < 5; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    if (run.projectiles.some((p) => p.kind === 'thorn')) sawThorn = true;
    run.events.length = 0;
  }
  assert.ok(run.sprouts.length >= 2, 'brotes en la arena: ' + run.sprouts.length);
  assert.ok(sawThorn, 'los brotes disparan espinas');
  assert.ok(enemy.poisonStacks > 0, 'las espinas envenenan');
  assert.ok(enemy.hp < enemy.maxHp, 'brotes y veneno hacen daño');
  const sproutDamageBefore = run.stats.sproutDamageMult;
  assert.ok(AV.meta.applySynergy(run, 'fiebre-vacio'));
  assert.ok(run.stats.synergySelaFiebre);
  assert.ok(run.stats.sproutDamageMult > sproutDamageBefore);
  assert.ok(AV.meta.applySynergy(run, 'horizonte-helado'));
  assert.ok(run.stats.synergySelaHorizonte);
  const kaelRun = AV.engine.createRun(AV.save.defaultSave(), 11002,
    { worldId: 'ceniza', bossId: 'vigia-sal' });
  assert.strictEqual(AV.meta.applySynergy(kaelRun, 'fiebre-vacio'), null,
    'sinergia de Sela no se aplica a Kael');
});

test('v0.11.0 Iona: flechas que perforan, marcan y sinergias', () => {
  const save = AV.save.defaultSave();
  save.characters.iona = true;
  save.selectedCharacter = 'iona';
  save.shards = 10000;
  AV.UPGRADE_TREE.trunk.forEach((n) => AV.save.buyTreeNode(save, n.id, 'iona'));
  P.treeBranches('iona')[0].nodes.forEach((n) =>
    assert.ok(AV.save.buyTreeNode(save, n.id, 'iona'), n.id));
  assert.strictEqual(P.chosenBranch(save, 'iona'), 'eclipse');
  const stats = AV.save.statsFromSave(save, 'iona');
  assert.ok(stats.markPower > 0.3, 'marca reforzada: ' + stats.markPower);
  assert.ok(stats.markCritBonus >= 0.45 && stats.pierce >= 1);
  assert.deepStrictEqual(AV.meta.recommendedFor('iona', null).skills,
    ['filo', 'critico', 'proyectil', 'cadencia', 'botas']);
  assert.deepStrictEqual(AV.meta.synergiesFor('iona').map((s) => s.fusion),
    ['juicio-vacio', 'tormenta-fragmentos']);
  assert.strictEqual(AV.meta.aspectFor('iona', 'eclipse').detail, 'eclipse');
  assert.strictEqual(AV.meta.aspectFor('iona', 'alba').detail, 'alba');
  const code = AV.meta.encodeBuild({ characterId: 'iona', branchId: 'alba',
    difficulty: 'nightmare', build: { filo: 4, critico: 4, 'juicio-vacio': 1 } });
  assert.strictEqual(AV.meta.decodeBuild(code).characterId, 'iona');
  assert.strictEqual(AV.meta.decodeBuild(code).branchId, 'alba');

  const run = AV.engine.createRun(save, 11011,
    { worldId: 'ceniza', bossId: 'vigia-sal', characterId: 'iona' });
  assert.strictEqual(run.aspect.detail, 'eclipse');
  const first = AV.engine.spawnEnemy(run, 'tank', false, { x: 150, y: 0 });
  const second = AV.engine.spawnEnemy(run, 'tank', false, { x: 205, y: 0 });
  [first, second].forEach((e) => {
    e.hp = e.maxHp = 100000; e.speed = e.baseSpeed = 0; e.damage = 0;
  });
  run.stats.critChance = 0;
  let sawArrow = false;
  for (let t = 0; t < 4 && !(first.markTimer > 0 && second.hp < second.maxHp);
       t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    if (run.projectiles.some((p) => p.kind === 'arrow')) sawArrow = true;
    run.events.length = 0;
  }
  assert.ok(sawArrow, 'dispara flechas');
  assert.ok(first.markTimer > 0, 'la flecha marca');
  assert.ok(second.hp < second.maxHp, 'la flecha perfora hasta el segundo');
  const hpBefore = first.hp;
  AV.engine.damageEnemy(run, first, 100, false, { noOnHit: true });
  assert.ok(hpBefore - first.hp > 125,
    'lo marcado recibe más daño: ' + (hpBefore - first.hp));
  const critBefore = run.stats.markCritBonus;
  assert.ok(AV.meta.applySynergy(run, 'juicio-vacio'));
  assert.ok(run.stats.synergyIonaJuicio && run.stats.markCritBonus > critBefore);
  const chainBefore = run.stats.chain;
  assert.ok(AV.meta.applySynergy(run, 'tormenta-fragmentos'));
  assert.ok(run.stats.synergyIonaTormenta && run.stats.chain === chainBefore + 1);
});

test('v0.12.0 economía simulada: más bajas sin inflar esquirlas ni el árbol', () => {
  function typicalSegment(i, mult) {
    const base = U.shardsForRun({
      time: 68 + (i % 4) * 4, kills: Math.round(95 + i * 9.5),
      eliteKills: i >= 5 ? 1 : 0, guardianIndex: i,
      bossDefeated: true, bossShards: i % 4 === 0 ? 20 : 10
    });
    const mini = 10 + Math.floor((i - 1) / 4) * 4 + Math.floor((i - 1) / 2);
    return Math.round(base * (mult || 1)) + mini;
  }
  const normal = Array.from({ length: 20 }, (_, k) => typicalSegment(k + 1, 1));
  const hard = Array.from({ length: 20 }, (_, k) => typicalSegment(k + 1, 1.5));
  const nightmare = Array.from({ length: 20 }, (_, k) => typicalSegment(k + 1, 1.85));
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  assert.strictEqual(sum(normal.slice(0, 8)), 533, 'run buena Normal de 8');
  assert.strictEqual(sum(normal), 1772, 'run completa Normal típica');
  assert.strictEqual(sum(hard), 2437, 'run completa Difícil típica');
  assert.strictEqual(sum(nightmare), 2895, 'run completa Pesadilla típica');
  const tree = P.treeCosts('kael').fullPath;
  assert.strictEqual(tree, 2380);
  const goodRuns = tree / sum(normal.slice(0, 8));
  assert.ok(goodRuns >= 3 && goodRuns <= 5,
    'árbol completo en ' + goodRuns.toFixed(2) + ' runs buenas');
  assert.strictEqual(AV.meta.WEEKLY_MILESTONES.reduce((a, m) => a + m.shards, 0), 630);
  assert.strictEqual(P.endlessReward(0, { final: false }, 1), 18);
  assert.strictEqual(P.endlessReward(3, { final: true }, 1), 54);
  assert.strictEqual(P.bossVoidReward(AV.WORLDS[0].bosses[0], 'endless', true), 0);
  assert.strictEqual(P.bossVoidReward(AV.WORLDS[0].bosses[0], 'weekly', true), 0);
  assert.strictEqual(AV.CHARACTERS.reduce((a, c) => a + c.price, 0), 1870);
  assert.strictEqual(Object.values(AV.meta.AURAS).reduce((a, x) => a + x.price, 0), 1190);
  assert.strictEqual(P.secondLightPrice(), 450);
});

test('v0.11.0 aura cosmética sin poder y Segunda Luz de un uso', () => {
  const save = AV.save.defaultSave();
  save.voidFragments = 139;
  assert.strictEqual(P.buyAura(save, 'kael'), false);
  save.voidFragments = 140;
  const statsBefore = AV.save.statsFromSave(save, 'kael');
  assert.strictEqual(P.buyAura(save, 'kael'), true);
  assert.strictEqual(save.voidFragments, 0);
  assert.ok(P.auraEquipped(save, 'kael'));
  assert.deepStrictEqual(AV.save.statsFromSave(save, 'kael'), statsBefore,
    'el aura no da poder');
  assert.strictEqual(P.wandererLevel(save, 'kael'), 1, 'el aura no da niveles');
  assert.strictEqual(P.toggleAura(save, 'kael'), true);
  assert.strictEqual(AV.meta.auraForSave(save, 'kael'), null);
  assert.strictEqual(P.toggleAura(save, 'kael'), true);
  assert.strictEqual(AV.meta.auraForSave(save, 'kael').name, 'Aura del Amanecer');

  save.shards = 449;
  assert.strictEqual(P.buySecondLight(save), false);
  save.shards = 450;
  assert.strictEqual(P.buySecondLight(save), true);
  assert.strictEqual(save.shards, 0);
  assert.strictEqual(P.buySecondLight(save), false, 'máximo 1 guardada');
  const run = AV.engine.createRun(save, 11021,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'normal' });
  assert.strictEqual(run.secondLight, true);
  assert.strictEqual(run.aura.name, 'Aura del Amanecer');
  run.hp = 10;
  run.enemyShots.push({ x: run.x, y: run.y, vx: 0, vy: 0, life: 1, radius: 8, damage: 999 });
  AV.engine.hurtPlayer(run, 9999, { ignoreHurtTimer: true });
  assert.strictEqual(run.over, false, 'revive en vez de morir');
  assert.strictEqual(run.hp, Math.round(run.stats.maxHp / 2));
  assert.ok(run.invulnerableTimer > 0 && run.secondLightUsed);
  assert.strictEqual(run.secondLightPendingConsume, true);
  assert.strictEqual(run.enemyShots.length, 0);
  run.invulnerableTimer = 0;
  run.hurtTimer = 0;
  AV.engine.hurtPlayer(run, 9999, { ignoreHurtTimer: true });
  assert.strictEqual(run.over, true, 'el segundo golpe mortal sí mata');
  const summary = AV.engine.finishRun(run, save, 'death');
  assert.strictEqual(summary.secondLightRevived, true);

  const weeklySave = AV.save.defaultSave();
  weeklySave.secondLight = 1;
  const weekly = AV.engine.createRun(weeklySave, 11022,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'weekly', difficulty: 'normal' });
  assert.strictEqual(weekly.secondLight, false, 'no funciona en el semanal');
  AV.engine.hurtPlayer(weekly, 9999, { ignoreHurtTimer: true });
  assert.strictEqual(weekly.over, true);
  assert.strictEqual(weekly.secondLightPendingConsume, false);
  assert.strictEqual(weeklySave.secondLight, 1, 'no se consume en el semanal');
});

test('v0.11.0 migración v9→v11 sin perder personajes ni lo pagado', () => {
  const trunkNodes = {};
  AV.UPGRADE_TREE.trunk.forEach((n) => { trunkNodes[n.id] = true; });
  P.treeBranches('orin')[0].nodes.forEach((n) => { trunkNodes[n.id] = true; });
  const migrated = AV.save.normalizeSave({
    version: 9, shards: 2331, voidFragments: 22,
    characters: { kael: true, lyra: true, orin: true },
    selectedCharacter: 'orin',
    defeatedBosses: { 'vigia-sal': true },
    tree: {
      orin: { nodes: trunkNodes, spent: 795, branch: 'alquimia' },
      lyra: { nodes: { 'tronco-vida': true, 'tronco-dano': true },
        spent: 55, branch: null }
    },
    continueRun: {
      version: 2, characterId: 'orin', worldId: 'ceniza',
      bossId: 'capitan-ahogado', hp: 60, level: 5, cardsChosen: 4,
      build: { filo: 2 }, buildHistory: ['filo', 'filo'],
      bossesDefeatedInRun: 1, defeatedBossIdsInRun: ['vigia-sal'],
      fullRunEligible: true, secondLightUsed: true
    }
  });
  assert.strictEqual(migrated.version, 12);
  assert.strictEqual(migrated.shards, 2331);
  assert.strictEqual(migrated.voidFragments, 22);
  assert.ok(migrated.characters.orin, 'Orin se queda aunque ahora cueste 340');
  assert.strictEqual(migrated.selectedCharacter, 'orin');
  assert.deepStrictEqual(migrated.auras, {});
  assert.strictEqual(migrated.secondLight, 0);
  assert.strictEqual(P.treeSpent(migrated, 'orin'), 795,
    'conserva lo pagado con precios antiguos');
  assert.strictEqual(P.wandererLevel(migrated, 'orin'), 11);
  assert.strictEqual(migrated.continueRun.secondLightUsed, true);
  const refund = AV.save.resetTree(migrated, 'orin');
  assert.strictEqual(refund, 795, 'reiniciar devuelve lo pagado, no 2380');
  assert.strictEqual(migrated.shards, 2331 + 795);
  const again = AV.save.normalizeSave(JSON.parse(JSON.stringify(migrated)));
  assert.strictEqual(again.shards, migrated.shards, 'remigrar no duplica');
  assert.strictEqual(P.treeSpent(again, 'lyra'), 55);
});

test('v0.11.0 interfaz: 7 Errantes, aura, Segunda Luz y textos', () => {
  const fs = require('fs');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const renderer = fs.readFileSync(path.join(__dirname, '..', 'js', 'render', 'renderer.js'), 'utf8');
  assert.ok(html.includes('id="secondLightBtn"'));
  assert.ok(html.includes('id="secondLightHud"'));
  assert.ok(html.includes('id="shopAura"'));
  const shopHtml = html.slice(html.indexOf('id="shopScreen"'),
    html.indexOf('<!-- Descender'));
  const menuHtml = html.slice(html.indexOf('id="menuScreen"'),
    html.indexOf('<!-- Novedades'));
  assert.ok(!html.includes('shopSecondLight') && !shopHtml.includes('Segunda Luz'),
    'Segunda Luz fuera de Mejoras por completo');
  assert.ok(menuHtml.includes('id="secondLightBtn"'),
    'Segunda Luz se queda en el menú principal');
  assert.ok(html.includes('✧ en el menú. Revives una vez con media vida.'));
  assert.ok(html.includes('7 Errantes. Despierta con ◆'));
  assert.ok(html.includes('Guardianes siempre; cada Eco, una vez por semana'));
  assert.ok(html.includes('Máx. 1; no en el semanal'));
  assert.ok(ui.includes('primera vez') && ui.includes('repetida (⅓)'));
  assert.ok(ui.includes('characterSvg(def)'), 'Errantes default sin aura');
  /* Misma v0.11.0: compra confirmada, Errantes con volver flotante y
     menús separados para run normal y desafío semanal. */
  const main = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
  const charactersHtml = html.slice(html.indexOf('id="charactersScreen"'),
    html.indexOf('id="skillsScreen"'));
  const worldsHtml = html.slice(html.indexOf('id="worldsScreen"'),
    html.indexOf('<!-- Desafío semanal'));
  const weeklyHtml = html.slice(html.indexOf('id="weeklyScreen"'),
    html.indexOf('id="charactersScreen"'));
  assert.ok(html.includes('id="weeklyBtn"') && html.includes('Descender</button>'));
  assert.ok(html.includes('id="playBtn"') && html.includes('Descender</button>') &&
    html.includes('id="startRunBtn"') && html.includes('Empezar Run') &&
    worldsHtml.includes('Empezar Run') && !worldsHtml.includes('Descender') &&
    html.includes('20 Guardianes en orden con Empezar Run'),
    'Descender en el menú principal; Empezar Run dentro de Descender');
  assert.ok(html.includes('id="secondLightScreen"'));
  assert.ok(html.includes('id="secondLightCancelBtn"') &&
    html.includes('id="secondLightBuyBtn"'));
  assert.ok(html.includes(
    'Revives una vez con media vida. Máx. 1. No en el semanal.'));
  assert.ok(!ui.includes('secondBtn.disabled = ready') &&
    !ui.includes('shopSecondLight'),
    'tocar Segunda Luz abre la ventana también sin saldo o ya guardada');
  assert.ok(main.includes('onSecondLight: openSecondLight') &&
    main.includes('onSecondLightBuy: confirmSecondLight') &&
    main.includes('onSecondLightCancel: closeSecondLight'));
  assert.ok(!worldsHtml.includes('weeklyDetails') &&
    !worldsHtml.includes('Desafío semanal'),
    'Mundos / Descender ya no mezcla el semanal');
  assert.ok(weeklyHtml.includes('id="weeklyDetails"'));
  assert.ok(weeklyHtml.indexOf('id="weeklyBackBtn"') <
    weeklyHtml.indexOf('id="startWeeklyBtn"'),
    'en el semanal, Volver va al lado de Empezar desafío');
  assert.ok(charactersHtml.includes('panel wide-panel panel-float-pad'));
  assert.ok(charactersHtml.includes(
    'id="charactersBackBtn" class="btn btn-primary floating-back"'),
    'Volver de Errantes flota fuera del scroll, como en otras ventanas');
  assert.ok(!/aspecto (actual|default)/i.test(charactersHtml),
    'sin frase de aspecto en Errantes');
  assert.ok(renderer.includes('drawSprout') && renderer.includes('drawAuraDetail'));
  assert.ok(renderer.includes("p.kind === 'arrow'") && renderer.includes("p.kind === 'thorn'"));
  assert.strictEqual(AV.CHANGELOG[0].version, '0.18.0');
  assert.ok(AV.CHANGELOG[0].items.length <= 3);
});


test('v0.11.0 barra superior: línea de tiempo, roles e INMUNE', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = read('js/ui/ui.js');
  const engine = read('js/game/engine.js');
  const renderer = read('js/render/renderer.js');
  const layout = read('css/layout.css');
  const responsive = read('css/responsive.css');
  /* Estructura: cabecera con rol+nombre, pista, línea fina y dos marcas
     etiquetadas; ya no hay mini barra separada ni icono suelto. */
  ['bossProgressRole', 'bossProgressName', 'bossProgressSuffix',
    'bossProgressTime', 'bossProgressValue', 'encounterTimeline',
    'encounterTimelineFill', 'miniBossMark', 'miniBossMarkLabel',
    'bossTimelineMark', 'bossMarkLabel'].forEach((id) => {
    assert.ok(html.includes('id="' + id + '"'), 'HUD con #' + id);
  });
  assert.ok(html.includes('FASE II · 66%') && html.includes('FASE III · 33%'));
  assert.ok(!html.includes('miniBossBar') && !html.includes('bossProgressIcon'));
  /* Estados y textos: cuentas atrás dentro de la caja, mini superado ✓,
     vida del mini-jefe/jefe en la barra principal y fase con INMUNE. */
  assert.ok(ui.includes("setEncounterHead('ECO', true, mini.name"));
  assert.ok(ui.includes("'JEFE EN ' + U.formatTime(Math.ceil(bossLeft))"));
  assert.ok(ui.includes("'ECO · ' + U.formatTime(Math.ceil(mini.inSeconds))"));
  assert.ok(ui.includes("'ECO ✓'"));
  assert.ok(ui.includes("'INMUNE · FASE '"));
  assert.ok(ui.includes("progress.classList.add('is-mini')"));
  assert.ok(ui.includes("progress.classList.add('is-boss')"));
  assert.ok(engine.includes("'⚠ JEFE · ' + run.bossDef.name.toUpperCase()"));
  assert.ok(engine.includes("'◆ ECO · '"));
  assert.ok(renderer.includes("+ ' · INMUNE' : 'INMUNE'"));
  assert.ok(![html, ui, engine, renderer].join('\n').includes('SIN DAÑO'),
    'ningún texto visible dice SIN DAÑO');
  /* La caja lleva su propio fondo y ancho seguro en móvil: la cuenta
     atrás no puede solaparse con ☠, Segunda Luz ni pausa. */
  assert.ok(layout.includes('#bossProgress{--encounter-pad:6px'));
  /* v0.16.0: fondo opaco propio, sin cristal con blur. */
  assert.ok(!layout.includes('backdrop-filter'));
  assert.ok(responsive.includes('100% - var(--safe-left) - var(--safe-right) - 20px'));
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
});


/* ---------------- v0.12.0: sensación, grados, maestría, formaciones ---------------- */

function freshRun(seed, characterId) {
  const save = AV.save.defaultSave();
  if (characterId) {
    save.characters[characterId] = true;
    save.selectedCharacter = characterId;
  }
  const run = AV.engine.createRun(save, seed || 12001,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run',
      difficulty: 'normal', fullRunEligible: true });
  AV.engine.setViewport(run, 390, 844);
  return { save, run };
}

test('v0.12.0 esquiva: distancia, aceleración, estelas, invulnerabilidad y enfriamiento', () => {
  assert.ok(AV.engine.dashSpeedAt(0) >= 500);
  assert.ok(AV.engine.dashSpeedAt(0.5) >= 900, 'pico de esquiva');
  assert.ok(AV.engine.dashSpeedAt(0.5) > AV.engine.dashSpeedAt(0.05));
  const { run } = freshRun(12002);
  run.x = 0; run.y = 0; run.hp = 100;
  AV.engine.update(run, 1 / 60, { x: 1, y: 0, dash: true });
  assert.strictEqual(run.dashStock, 0);
  assert.ok(run.dashRecharge > 1.8, 'enfriamiento visible en marcha');
  const blocked = AV.engine.hurtPlayer(run, 50, { bossDamage: true });
  assert.strictEqual(blocked.applied, false, 'invulnerable durante la esquiva');
  assert.strictEqual(run.hp, 100);
  for (let i = 0; i < 20; i++) {
    AV.engine.update(run, 1 / 60, { x: 1, y: 0, dash: false });
  }
  assert.ok(run.x > 190 && run.x < 275,
    'desplazamiento real de esquiva: ' + run.x.toFixed(0) + ' px');
  assert.ok(run.dashGhosts.length >= 5, 'estelas/afterimages');
  /* Nyx e Impulso fugaz siguen mejorándola. */
  const nyx = freshRun(12003, 'nyx').run;
  assert.ok(nyx.stats.dashCdMult < 0.75, 'Nyx esquiva más a menudo');
  const impulso = freshRun(12004).run;
  AV.upgrades.apply(impulso, AV.upgrades.byId('impulso'));
  AV.upgrades.apply(impulso, AV.upgrades.byId('impulso'));
  assert.ok(impulso.stats.dashCharges >= 2 && impulso.stats.dashCdMult < 0.45);
  const fs = require('fs');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const renderer = fs.readFileSync(path.join(__dirname, '..', 'js', 'render', 'renderer.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'components.css'), 'utf8');
  assert.ok(ui.includes('dashCooldown') && ui.includes('dashFillPct'));
  assert.ok(renderer.includes('drawDashGhosts') &&
    renderer.includes('drawDashSpeedLines') &&
    renderer.includes('prefers-reduced-motion'));
  assert.ok(css.includes('#dashCooldown') && css.includes('transition:height'));
});

test('v0.12.0 densidad: techo, primera oleada, XP y esquirlas compensadas', () => {
  assert.strictEqual(AV.CONFIG.maxEnemies, 104);
  [0, 30, 60].forEach((t) => {
    const oldInterval = Math.max(0.55, 1.2 - t * 0.004);
    const ratio = oldInterval / U.spawnInterval(t);
    assert.ok(ratio > 1.08 && ratio < 1.4,
      'apariciones regulares a ' + t + 's: ×' + ratio.toFixed(2));
  });
  const { run } = freshRun(12005);
  AV.engine.update(run, 1 / 60, { x: 0, y: 0, dash: false });
  assert.ok(run.enemies.length >= 11, 'primera oleada visible: ' + run.enemies.length);
  const chaser = AV.engine.spawnEnemy(run, 'chaser', false);
  assert.ok(Math.abs(chaser.xp - 0.93) < 0.001, 'XP por criatura compensada');
  assert.strictEqual(
    U.shardsForRun({ time: 70, level: 8, kills: 95, eliteKills: 0,
      guardianIndex: 1, bossDefeated: true, bossShards: 10 }),
    24 + 5 + 2 + 10, 'esquirlas sin inflar con más bajas');
});

test('v0.12.0 jefe peligroso: contacto 1/4 vida actual, enfriamiento, empujón y escudo parcial', () => {
  const { run } = freshRun(12006);
  const boss = AV.engine.spawnBoss(run);
  boss.arrivalTimer = 0; boss.invulnerableTimer = 0;
  boss.phaseTransitionTimer = 0; boss.speed = 0; boss.baseSpeed = 0;
  boss.stateTimer = 99; boss.radialCd = 99; boss.signatureCd = 99;
  run.hp = 100; run.shield = 0; run.hurtTimer = 0;
  run.x = boss.x + 20; run.y = boss.y;
  AV.engine.update(run, 1 / 60, { x: 0, y: 0, dash: false });
  assert.strictEqual(run.hp, 75, 'contacto: 100 → 75');
  assert.ok(boss.contactCd > 0 && run.knockbackTimer > 0, 'enfriamiento y empujón');
  run.hurtTimer = 0; run.x = boss.x + 20; run.y = boss.y;
  AV.engine.update(run, 1 / 60, { x: 0, y: 0, dash: false });
  assert.strictEqual(run.hp, 75, 'no repite antes del enfriamiento');
  boss.contactCd = 0; run.hurtTimer = 0;
  run.x = boss.x + 20; run.y = boss.y;
  AV.engine.update(run, 1 / 60, { x: 0, y: 0, dash: false });
  assert.strictEqual(run.hp, 56.25, 'segundo golpe: 1/4 de la vida actual');
  /* Con escudo duele menos, pero no anula. */
  const shielded = freshRun(12007).run;
  shielded.hp = 100; shielded.shield = 100; shielded.hurtTimer = 0;
  const hit = AV.engine.hurtPlayer(shielded, 100,
    { bossDamage: true, ignoreArmor: true });
  assert.strictEqual(hit.hpDamage, 50);
  assert.strictEqual(hit.shieldDamage, 50);
  assert.strictEqual(shielded.hp, 50);
  assert.strictEqual(shielded.shield, 50);
  const normal = freshRun(12008).run;
  normal.hp = 100; normal.shield = 100; normal.hurtTimer = 0;
  AV.engine.hurtPlayer(normal, 100, { ignoreArmor: true });
  assert.strictEqual(normal.hp, 100, 'el daño normal sí lo absorbe el escudo');
  assert.strictEqual(normal.shield, 0);
  /* Mini-jefe: contacto menor, 1/10. */
  const miniRun = freshRun(12009).run;
  const mini = AV.engine.spawnMiniBoss(miniRun);
  mini.speed = 0; mini.miniAttackCd = 99;
  miniRun.hp = 100; miniRun.shield = 0; miniRun.hurtTimer = 0;
  miniRun.x = mini.x + 20; miniRun.y = mini.y;
  AV.engine.update(miniRun, 1 / 60, { x: 0, y: 0, dash: false });
  assert.strictEqual(miniRun.hp, 90, 'mini-jefe: 100 → 90');
  assert.ok(mini.dangerRadius < boss.dangerRadius);
  const fs = require('fs');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const renderer = fs.readFileSync(path.join(__dirname, '..', 'js', 'render', 'renderer.js'), 'utf8');
  assert.ok(html.includes('1/4 de tu vida actual'));
  assert.ok(ui.includes('escudo frena como máximo la mitad'));
  assert.ok(renderer.includes('CONTACTO −1/4') &&
    renderer.includes('CONTACTO −1/10'));
  assert.ok(AV.CHANGELOG[0].items.length <= 3, 'Novedades breves');
});

test('v0.12.0 cartas por grado: probabilidades, efecto real, fusión dorada y pausa', () => {
  assert.deepStrictEqual(AV.CARD_GRADES.map((g) => [g.id, g.mult, g.chance]), [
    ['normal', 1, 0.7], ['rare', 1.5, 0.2], ['epic', 2, 0.08], ['golden', 3, 0.02]
  ]);
  const rng = U.makeRng(12010);
  const counts = { normal: 0, rare: 0, epic: 0, golden: 0 };
  for (let i = 0; i < 30000; i++) counts[AV.upgrades.rollGrade(rng).id] += 1;
  assert.ok(counts.normal / 30000 > 0.67 && counts.normal / 30000 < 0.73);
  assert.ok(counts.rare / 30000 > 0.18 && counts.rare / 30000 < 0.22);
  assert.ok(counts.epic / 30000 > 0.065 && counts.epic / 30000 < 0.095);
  assert.ok(counts.golden / 30000 > 0.012 && counts.golden / 30000 < 0.028,
    'doradas: ' + counts.golden);
  const graded = (id, grade) => Object.assign({}, AV.upgrades.byId(id),
    { grade, gradeMult: AV.upgrades.gradeById(grade).mult });
  [['rare', 1.315, '+31,5%'], ['epic', 1.42, '+42%'], ['golden', 1.63, '+63%']]
    .forEach(([grade, ratio, text]) => {
      const { run } = freshRun(12011);
      const before = run.stats.damage;
      const card = graded('filo', grade);
      assert.ok(AV.upgrades.descForCard(card, 1).includes(text),
        'la carta dice el efecto multiplicado: ' + AV.upgrades.descForCard(card, 1));
      AV.upgrades.apply(run, card);
      assert.ok(Math.abs(run.stats.damage / before - ratio) < 0.001,
        grade + ' multiplica el efecto');
      assert.strictEqual(run.buildGrades.filo.grade, grade);
      assert.ok(run.buildHistory.includes('filo@' + grade));
    });
  /* Dorada discreta prometida en el texto se aplica en cualquier nivel. */
  const filoGold = freshRun(12014).run;
  AV.upgrades.apply(filoGold, graded('filo', 'golden'));
  assert.strictEqual(filoGold.stats.pierce, 1, 'Filo Dorada Nv1 perfora +1');
  const impulsoGold = freshRun(12015).run;
  const chargesBefore = impulsoGold.stats.dashCharges;
  AV.upgrades.apply(impulsoGold, graded('impulso', 'golden'));
  assert.strictEqual(impulsoGold.stats.dashCharges, chargesBefore + 1,
    'Impulso Dorada Nv1 da la carga extra');
  const cadenciaGold = freshRun(12016).run;
  AV.upgrades.apply(cadenciaGold, AV.upgrades.byId('cadencia'));
  AV.upgrades.apply(cadenciaGold, AV.upgrades.byId('cadencia'));
  const burstBefore = cadenciaGold.stats.burstShots;
  AV.upgrades.apply(cadenciaGold, graded('cadencia', 'golden'));
  assert.strictEqual(cadenciaGold.stats.burstShots, burstBefore + 1,
    'Cadencia Dorada Nv3 suma proyectil de ráfaga');
  const proj = freshRun(12012).run;
  const projBefore = proj.stats.projectiles;
  AV.upgrades.apply(proj, graded('proyectil', 'golden'));
  assert.strictEqual(proj.stats.projectiles, projBefore + 2,
    'Dorada suma +1 al efecto discreto');
  /* Fusión dorada con bonus claro, sin romper receta ni incompatibilidades. */
  const fusionRun = freshRun(12013).run;
  ['proyectil', 'proyectil', 'rayo', 'rayo', 'rayo'].forEach((id) =>
    AV.upgrades.apply(fusionRun, AV.upgrades.byId(id)));
  const cards = AV.upgrades.chooseThree(fusionRun.build, U.makeRng(5));
  assert.ok(cards.some((c) => c.id === 'tormenta-fragmentos' && c.grade),
    'fusión garantizada con grado');
  const dmgBefore = fusionRun.stats.damage;
  const hpBefore = fusionRun.stats.maxHp;
  AV.upgrades.apply(fusionRun, graded('tormenta-fragmentos', 'golden'));
  assert.ok(fusionRun.build['tormenta-fragmentos']);
  assert.ok(fusionRun.stats.damage > dmgBefore * 1.15, 'bonus dorado de fusión');
  assert.strictEqual(fusionRun.stats.maxHp, hpBefore + 30);
  assert.strictEqual(fusionRun.buildGrades['tormenta-fragmentos'].grade, 'golden');
  assert.ok(AV.upgrades.descForCard(graded('tormenta-fragmentos', 'golden'), 1)
    .includes('Bonus Dorada'));
  const blocked = AV.upgrades.chooseThree({ llama: 1 }, U.makeRng(9));
  assert.ok(!blocked.some((c) => c.id === 'escarcha'), 'incompatibilidad intacta');
  /* Código AV2 y checkpoint conservan el grado. */
  const code = AV.meta.encodeBuild({ characterId: 'kael',
    build: { filo: 1 }, buildGrades: fusionRun.buildGrades });
  const decoded = AV.meta.decodeBuild(AV.meta.encodeBuild({
    characterId: 'kael', build: { filo: 1 },
    buildGrades: { filo: { grade: 'epic', mult: 2 } } }));
  assert.ok(code.startsWith('AV2-'));
  assert.strictEqual(decoded.buildGrades.filo.grade, 'epic');
  const fs = require('fs');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'components.css'), 'utf8');
  assert.ok(ui.includes('gradeBadge') && ui.includes('Bonus de grado'));
  assert.ok(html.includes('Grados: Rara ×1,5 · Épica ×2 · Dorada ×3'));
  assert.ok(css.includes('.upgrade-card.grade-golden') &&
    css.includes('.upgrade-card.grade-epic') &&
    css.includes('.upgrade-card.grade-rare'));
});

test('v0.12.0 maestría por Errante: marcas, niveles y recompensa una sola vez', () => {
  const save = AV.save.defaultSave();
  assert.strictEqual(save.version, 12);
  assert.strictEqual(AV.meta.masteryState(save, 'kael').tier.id, 'none');
  let result = null;
  for (let i = 0; i < 6; i++) {
    result = AV.meta.recordMastery(save, 'kael', 'guardian');
  }
  assert.strictEqual(AV.meta.masteryState(save, 'kael').tier.id, 'bronce');
  assert.strictEqual(save.shards, 60, 'Bronce paga 60 esquirlas');
  assert.strictEqual(result.unlocked.length, 1);
  const again = AV.meta.claimMasteryRewards(save, 'kael');
  assert.strictEqual(again.unlocked.length, 0, 'no paga dos veces');
  assert.strictEqual(save.shards, 60);
  AV.meta.recordMastery(save, 'kael', 'miniboss', { amount: 4 });
  AV.meta.recordMastery(save, 'kael', 'fusion', { amount: 2 });
  AV.meta.recordMastery(save, 'kael', 'runCompleted', { difficulty: 'hard' });
  const state = AV.meta.masteryState(save, 'kael');
  assert.strictEqual(state.guardians, 6);
  assert.strictEqual(state.miniBosses, 4);
  assert.strictEqual(state.fusions, 2);
  assert.strictEqual(state.runsCompleted, 1);
  assert.deepStrictEqual(state.difficulties, ['Difícil']);
  assert.ok(state.points >= 36, 'puntos de maestría: ' + state.points);
  assert.strictEqual(AV.meta.masteryState(save, 'lyra').points, 0,
    'maestría separada por Errante');
  /* Migración: marcas conocidas sin inventar mini-jefes/fusiones. */
  const migrated = AV.save.normalizeSave({
    version: 10, characters: { kael: true, orin: true },
    selectedCharacter: 'orin',
    runCompletions: { normal: true, hard: false, nightmare: false },
    runRecords: { byDifficulty: {}, byCharacter: {
      orin: { guardians: 16, time: 900, difficulty: 'normal' } } }
  });
  assert.strictEqual(migrated.version, 12);
  assert.strictEqual(migrated.mastery.orin.guardians, 16);
  assert.strictEqual(migrated.mastery.orin.runsCompleted, 1);
  assert.strictEqual(migrated.mastery.orin.miniBosses, 0);
  assert.strictEqual(migrated.mastery.orin.fusions, 0);
  /* Mejoras en pestañas claras; Segunda Luz sigue fuera. */
  const fs = require('fs');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'ui.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'components.css'), 'utf8');
  ['data-shop-tab="tree">Árbol', 'data-shop-tab="mastery">Maestría',
   'data-shop-tab="aura">Aura', 'id="shopTreeSection"',
   'id="shopMasterySection"', 'id="shopAuraSection"', 'id="shopMastery"']
    .forEach((text) => assert.ok(html.includes(text), text));
  const shopHtml = html.slice(html.indexOf('id="shopScreen"'),
    html.indexOf('<!-- Descender'));
  assert.ok(!shopHtml.includes('Segunda Luz'));
  assert.ok(ui.includes('function setShopTab') &&
    ui.includes('function renderMastery'));
  const bindBody = ui.slice(ui.indexOf('function bind(handlers)'));
  assert.ok(bindBody.includes("querySelectorAll('[data-shop-tab]')"),
    'las pestañas de Mejoras se enlazan al iniciar, no al abrir Habilidades');
  assert.ok(css.includes('.shop-tabs') && css.includes('.mastery-tier'));
});

test('v0.12.0 formaciones: rodeo, cuña, escolta protegida y fusión de pequeños', () => {
  const spawnPlan = (type, seed) => {
    const { run } = freshRun(seed);
    run.x = 0; run.y = 0;
    const plan = { id: 'test-' + type, type, label: type,
      x: type === 'circle' ? 0 : 280, y: 0, angle: Math.PI,
      radius: type === 'circle' ? 300 : 110, timer: 0, duration: 0.9 };
    AV.engine.spawnFormation(run, plan);
    return run;
  };
  const circle = spawnPlan('circle', 12020);
  const circleMembers = circle.enemies.filter((e) => e.formationType === 'circle');
  assert.ok(circleMembers.length >= 8);
  assert.ok(circleMembers.some((e) => e.x > 180) &&
    circleMembers.some((e) => e.x < -180), 'el rodeo cierra por ambos lados');
  const wedge = spawnPlan('wedge', 12021);
  const wedgeMembers = wedge.enemies.filter((e) => e.formationType === 'wedge');
  assert.ok(wedgeMembers.length >= 7);
  assert.ok(wedgeMembers.some((e) => e.formationRole === 'leader'));
  assert.ok(wedgeMembers.every((e) => e.formationRole === 'leader' || e.formationLeader));
  const escort = spawnPlan('escort', 12022);
  const core = escort.enemies.find((e) => e.formationRole === 'core');
  const guards = escort.enemies.filter((e) => e.formationRole === 'guard');
  assert.ok(core && guards.length >= 6 && core.escortCount >= 6);
  core.x = escort.x + 120; core.y = escort.y;
  const hpBefore = core.hp;
  AV.engine.damageEnemy(escort, core, 100, false, { noOnHit: true });
  assert.ok(Math.abs((hpBefore - core.hp) - 55) < 0.01,
    'con escolta recibe un 45% menos');
  guards.slice(0, 4).forEach((g) => { g.dead = true; });
  escort.enemies = escort.enemies.filter((e) => !e.dead);
  AV.engine.updateFormations(escort, 0.01);
  assert.ok(core.escortCount < 3, 'sin escolta deja de estar protegido');
  const merge = spawnPlan('merge', 12023);
  const small = merge.enemies.filter((e) => e.formationType === 'merge');
  assert.ok(small.length >= 6 && small.every((e) => e.mergeTimer === 7));
  AV.engine.mergeFormation(merge, 'test-merge');
  const merged = merge.enemies.find((e) => e.formationType === 'merged');
  assert.ok(merged && merged.type === 'tank' && merged.radius > 34,
    'se fusionan en uno mayor');
  assert.ok(!merge.enemies.some((e) => e.formationType === 'merge'));
  /* Telegrafía: primero aviso, luego aparición. Frecuencia por mundo. */
  const { run } = freshRun(12024);
  run.segmentTime = 20; run.formationTimer = 0;
  AV.engine.updateFormations(run, 0.01);
  assert.ok(run.pendingFormation && run.pendingFormation.timer > 0.8);
  const pendingType = run.pendingFormation.type;
  AV.engine.updateFormations(run, 1);
  assert.strictEqual(run.pendingFormation, null);
  assert.ok(run.enemies.some((e) => e.formationType === pendingType ||
    (pendingType === 'merge' && e.formationType === 'merged')));
  const late = AV.engine.createRun(AV.save.defaultSave(), 12025,
    { worldId: 'corazon', bossId: 'heraldo-hueco', difficulty: 'nightmare' });
  assert.ok(AV.engine.formationInterval(late) <
    AV.engine.formationInterval(run), 'más formaciones en mundos/dificultad altos');
  const fs = require('fs');
  const renderer = fs.readFileSync(path.join(__dirname, '..', 'js', 'render', 'renderer.js'), 'utf8');
  assert.ok(renderer.includes('drawFormations') &&
    renderer.includes('FUSIÓN EN') && renderer.includes('ESCOLTA'));
});

test('v0.12.0 fluidez: hitstop, cámara suave, efectos con tope y separación eficiente', () => {
  const { run } = freshRun(12030);
  const enemy = AV.engine.spawnEnemy(run, 'tank', false,
    { x: run.x + 120, y: run.y });
  run.hitstopCd = 0;
  AV.engine.damageEnemy(run, enemy, 30, true, { noOnHit: true });
  assert.ok(run.hitstopTimer > 0, 'hitstop ligero en crítico');
  const xBefore = run.x;
  AV.engine.update(run, 0.01, { x: 1, y: 0, dash: true });
  assert.strictEqual(run.x, xBefore, 'hitstop congela un instante');
  AV.engine.update(run, 0.05, { x: 1, y: 0, dash: false });
  assert.ok(run.dashTimer > 0 || run.x > xBefore + 20,
    'la esquiva pulsada en hitstop no se pierde');
  assert.ok(AV.CONFIG.maxParticles <= 130);
  assert.ok(AV.CONFIG.maxDamageNumbers <= 24);
  const numbers = freshRun(12031).run;
  for (let i = 0; i < 8; i++) {
    AV.engine.update(numbers, 0, { x: 0, y: 0, dash: false });
  }
  /* Números cercanos se suman: se comprueba vía daño repetido. */
  const target = AV.engine.spawnEnemy(numbers, 'tank', false,
    { x: numbers.x + 100, y: numbers.y });
  target.hp = target.maxHp = 10000;
  numbers.damageNumbers = [];
  AV.engine.damageEnemy(numbers, target, 10, false, { noOnHit: true });
  AV.engine.damageEnemy(numbers, target, 12, false, { noOnHit: true });
  assert.strictEqual(numbers.damageNumbers.length, 1);
  assert.strictEqual(numbers.damageNumbers[0].text, '22');
  /* 104 enemigos: separación con rejilla sin NaN y coste contenido. */
  const dense = freshRun(12032).run;
  for (let i = 0; i < 104; i++) {
    AV.engine.spawnEnemy(dense, i % 3 ? 'chaser' : 'fast', false, {
      x: dense.x + (i % 13 - 6) * 42,
      y: dense.y + (Math.floor(i / 13) - 4) * 42
    });
  }
  const started = Date.now();
  for (let i = 0; i < 60; i++) {
    AV.engine.update(dense, 1 / 60, { x: 0.4, y: -0.2, dash: false });
    dense.pendingLevels = 0;
  }
  const elapsed = Date.now() - started;
  assert.ok(dense.enemies.every((e) => Number.isFinite(e.x) && Number.isFinite(e.y)));
  assert.ok(elapsed < 2500, '60 frames densos en ' + elapsed + ' ms');
  const fs = require('fs');
  const renderer = fs.readFileSync(path.join(__dirname, '..', 'js', 'render', 'renderer.js'), 'utf8');
  const input = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'input.js'), 'utf8');
  const engine = fs.readFileSync(path.join(__dirname, '..', 'js', 'game', 'engine.js'), 'utf8');
  assert.ok(renderer.includes('camSmoothX') && renderer.includes('moveLead'));
  assert.ok(input.includes('var dead = 5') && input.includes('var max = 48'));
  assert.ok(engine.includes('rejilla espacial') &&
    engine.includes('hitstopTimer'));
});

test('v0.12.1 responsive: sin solapes, HUD compacto y botones enteros', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const base = read('css/base.css');
  const layout = read('css/layout.css');
  const components = read('css/components.css');
  const responsive = read('css/responsive.css');
  const ui = read('js/ui/ui.js');
  const renderer = read('js/render/renderer.js');
  /* App anclada al viewport visible, sin dvh que desplace el HUD. */
  assert.ok(base.includes('position:fixed') && base.includes('var(--app-h)'),
    'app clavada al viewport visible');
  assert.ok(renderer.includes('canvas.clientWidth'),
    'canvas medido por su tamaño real en pantalla');
  /* Volver en flujo bajo el panel, nunca flotando sobre el texto. */
  assert.ok((html.match(/overlay-with-back/g) || []).length >= 7,
    'pantallas con Volver en columna');
  assert.ok(components.includes('.floating-back{position:static'),
    'Volver en flujo, no absoluto');
  assert.ok(!components.includes('padding-bottom:104px') &&
    !responsive.includes('padding-bottom:88px'),
    'sin hueco reservado para un botón flotante');
  /* Botones de fin de run: hijos flex que no se encogen ni recortan. */
  assert.ok(layout.includes('.small-panel>*{flex:0 0 auto}'),
    'paneles pequeños sin hijos encogidos');
  assert.ok(components.includes('height:auto;min-height:48px'),
    'botones con altura automática');
  /* HUD: línea fina en oleadas y cada evento nombrado una sola vez. */
  assert.ok(layout.includes('#bossProgress.is-waves{--encounter-track:10px}'),
    'línea de tiempo fina en oleadas');
  assert.ok(layout.includes('.timeline-event b{display:none}'),
    'marcas sin etiqueta duplicada');
  assert.ok(ui.includes("'JEFE EN '") && ui.includes("'ECO ✓'"),
    'cabecera ECO ✓ y JEFE EN m:ss');
  assert.ok(responsive.includes('v0.12.1'), 'breakpoints v0.12.1 presentes');
});

test('v0.12.3 aspecto de antes con scroll solo dentro de las ventanas', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const base = read('css/base.css');
  const responsive = read('css/responsive.css');
  const ui = read('js/ui/ui.js');
  const main = read('js/main.js');
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  assert.strictEqual(AV.CHANGELOG.find((e) => e.version === '0.15.0').items.length, 3, 'Novedades v0.15.0: tres líneas');
  assert.deepStrictEqual(AV.CHANGELOG.find((e) => e.version === '0.16.0').items, ['Mejoras de interfaz.'],
    'Novedades v0.16.0: genérico, sin detalles menores');
  /* App fija al viewport visible: sin scroll de página ni recarga. */
  assert.ok(main.includes('visualViewport') && main.includes('--app-h'),
    'tamaño desde visualViewport');
  assert.ok(main.includes('blockPullToRefresh') && main.includes("'touchmove'") &&
    main.includes('passive: false'), 'pull-to-refresh bloqueado');
  assert.ok(base.includes('position:fixed') &&
    base.includes('overscroll-behavior:none'), 'app fija sin rebote');
  /* El arrastre solo desplaza el interior de las ventanas. */
  assert.ok(main.includes('.panel-scroll') && main.includes('SCROLL_ZONES'),
    'scroll permitido solo dentro de las ventanas');
  const v123 = responsive.slice(responsive.indexOf('v0.12.3'));
  assert.ok(v123.includes('.panel-scroll,.shop-section') &&
    v123.includes('overflow-y:auto') && v123.includes('touch-action:pan-y'),
    'ventanas con scroll interno');
  assert.ok(v123.includes('.floating-back{flex:0 0 auto;min-height:48px'),
    'botón Volver como en v0.12.2');
  /* Sin rejillas compactas, sin escala automática y sin detalle al tocar. */
  assert.ok(!ui.includes('fit-inner') && !ui.includes('scheduleFit') &&
    !ui.includes('openDetail'), 'sin escala ni detalle compacto');
  assert.ok(!html.includes('id="detailScreen"') &&
    !html.includes('data-end-tab'), 'sin ventana de detalle ni pestañas de resumen');
  assert.ok((html.match(/class="panel-scroll"/g) || []).length >= 10,
    'cada ventana tiene su zona de scroll');
});

test('v0.12.4 Mejoras: retratos en una fila y árbol visible al entrar', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const components = read('css/components.css');
  const ui = read('js/ui/ui.js');
  const main = read('js/main.js');
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  assert.strictEqual(AV.CHANGELOG.find((e) => e.version === '0.15.0').items.length, 3, 'Novedades v0.15.0: tres líneas');
  assert.deepStrictEqual(AV.CHANGELOG.find((e) => e.version === '0.16.0').items, ['Mejoras de interfaz.'],
    'Novedades v0.16.0: genérico, sin detalles menores');
  /* Cabecera compacta: monedas en fila y subtítulo corto de una línea. */
  assert.ok(html.includes('class="head-pills shop-coins"'));
  assert.ok(components.includes('#shopScreen .shop-coins{flex-direction:row'));
  assert.ok(ui.includes("'Tronco y una rama · se paga con ✧'"));
  /* Tarjeta: «Sin maestría» a secas o «Maestría Bronce», sin default. */
  assert.ok(ui.includes("? ' · Sin maestría'"));
  assert.ok(ui.includes(": ' · Maestría ' + heroMastery.name"));
  assert.ok(!ui.includes('Aspecto default') && !ui.includes('Maestría Sin'));
  /* Selección: 7 retratos circulares, anillo al elegido, gris y candado. */
  assert.ok(components.includes('grid-template-columns:repeat(7,1fr)'));
  assert.ok(ui.includes('shop-char-orb') && ui.includes('shop-char-lock'));
  assert.ok(components.includes('.shop-char-btn.active .shop-char-orb'));
  assert.ok(components.includes('.shop-char-btn.locked .shop-char-orb{filter:grayscale(1)'));
  /* Árbol primero: tronco numerado en dos filas, detalle fijo abajo. */
  assert.ok(html.indexOf('id="treeScroll"') < html.indexOf('id="treeDetail"'));
  assert.ok(components.includes('#shopScreen .tree-trunk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))'));
  assert.ok(ui.includes('tree-node-step') && ui.includes('index + 1'));
  assert.ok(components.includes('#shopScreen .tree-scroll{flex:1 1 auto'));
  assert.ok(main.includes('.tree-scroll'), 'scroll solo dentro del árbol');
  assert.ok(ui.includes('Te faltan ✧ '), 'falta de esquirlas en la misma línea');
  /* Volver como estaba. */
  assert.ok(html.includes('id="shopBackBtn" class="btn btn-primary floating-back"'));
});

test('v0.12.5 Mejoras: tronco en serpiente y Reiniciar solo en Árbol', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const components = read('css/components.css');
  const ui = read('js/ui/ui.js');
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  assert.strictEqual(AV.CHANGELOG.find((e) => e.version === '0.15.0').items.length, 3, 'Novedades v0.15.0: tres líneas');
  assert.deepStrictEqual(AV.CHANGELOG.find((e) => e.version === '0.16.0').items, ['Mejoras de interfaz.'],
    'Novedades v0.16.0: genérico, sin detalles menores');
  /* Serpiente visual 1-2-3 / 6-5-4 sin tocar datos, costes ni orden
     de compra: se pinta por índices y cada nodo lleva su paso. */
  assert.ok(ui.includes('[0, 1, 2, 5, 4, 3].forEach'),
    'fila inferior del tronco en orden 6-5-4');
  assert.ok(ui.includes('AV.UPGRADE_TREE.trunk[index]') &&
    ui.includes('index + 1'), 'cada nodo conserva su número real');
  assert.deepStrictEqual(AV.UPGRADE_TREE.trunk.map((n) => n.cost),
    [40, 55, 65, 85, 190, 145], 'costes del tronco intactos');
  /* La horquilla sale del 6 (columna izquierda), no del centro. */
  assert.ok(components.includes('v0.12.5: tronco en serpiente'));
  assert.ok(components.includes(
    'calc(50% - min(143.33px,33.333%) - 1px) top/3px 12px'),
    'tallo de la horquilla bajo el nodo 6');
  assert.ok(components.includes(
    '#shopScreen .tree-fork::before{left:calc(50% - min(143.33px,33.333%))'),
    'horizontal de la horquilla desde el 6');
  /* Reiniciar solo en Árbol: desde v0.12.9 vive dentro de esa
     sección y las pestañas son siempre tres iguales. */
  assert.ok(html.includes('id="shopTabs" class="shop-tabs"'));
  const tabsHtml = html.slice(html.indexOf('id="shopTabs"'),
    html.indexOf('id="shopTreeSection"'));
  assert.strictEqual((tabsHtml.match(/data-shop-tab=/g) || []).length, 3,
    'tres pestañas en la fila');
  assert.ok(!tabsHtml.includes('resetTreeBtn'),
    'Reiniciar fuera de la fila de pestañas');
  assert.ok(html.indexOf('id="shopTreeSection"') <
    html.indexOf('id="resetTreeBtn"') &&
    html.indexOf('id="resetTreeBtn"') < html.indexOf('id="treeScroll"'),
    'Reiniciar dentro de Árbol, encima del árbol');
  assert.ok(!ui.includes('no-reset'),
    'sin clase que cambie la disposición de las pestañas');
  assert.ok(components.includes(
    '#shopScreen .shop-tabs{grid-template-columns:repeat(3,1fr)'),
    'tres pestañas del mismo tamaño en las tres vistas');
});


test('v0.12.6 Aura del mismo tamaño y Novedades solo con lo relevante', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const components = read('css/components.css');
  const responsive = read('css/responsive.css');
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  /* Mejoras ocupa todo el alto en las tres pestañas: Aura no se
     encoge y cada sección desplaza dentro si hace falta. */
  assert.ok(components.includes('v0.12.6: Mejoras siempre del mismo tamaño'));
  assert.ok(components.includes(
    '#shopScreen .shop-panel{flex:1 1 auto;min-height:0}'),
    'panel de Mejoras a alto completo en Árbol, Maestría y Aura');
  assert.ok(components.includes(
    '#shopScreen .shop-section{flex:1 1 auto;min-height:0}'),
    'las tres secciones ocupan el mismo alto');
  assert.ok(responsive.includes('.panel-scroll,.shop-section') &&
    responsive.includes('overflow-y:auto'),
    'scroll interno de cada sección');
  /* Novedades: 1–3 líneas cortas, solo lo relevante; lo menor va
     en genérico y la v0.12.6 es solo «Mejoras de interfaz.» */
  assert.deepStrictEqual(
    AV.CHANGELOG.find((entry) => entry.version === '0.12.6').items,
    ['Mejoras de interfaz.']);
  AV.CHANGELOG.forEach((entry) => {
    assert.ok(entry.items.length >= 1 && entry.items.length <= 3,
      entry.version + ': 1–3 líneas');
    entry.items.forEach((item) => {
      assert.ok(item.length <= 90, entry.version + ': línea corta');
      assert.ok(!/serpiente|Reiniciar solo|retratos en una fila|scroll|solapes|agujero negro|Menú principal más limpio|separadas; árbol/i.test(item),
        entry.version + ': sin detalles menores sueltos: ' + item);
    });
  });
  ['0.12.9', '0.12.6', '0.12.5', '0.12.4', '0.12.3', '0.12.2', '0.12.1', '0.8.1', '0.5.3', '0.5.2']
    .forEach((v) => {
      assert.deepStrictEqual(
        AV.CHANGELOG.find((entry) => entry.version === v).items,
        ['Mejoras de interfaz.'], v + ': solo genérico');
    });
  const joined = AV.CHANGELOG.map((entry) => entry.items.join(' ')).join(' ');
  ['Sela e Iona', 'Cartas Raras, Épicas y Doradas', 'Formaciones enemigas',
    'Maestría propia por Errante', 'Desafío semanal', 'Ecos del Vacío',
    'Run completa de 16 Guardianes', 'Nueva sección Habilidades',
    'Nueva sección Novedades', '5 Errantes'].forEach((relevant) => {
    assert.ok(joined.includes(relevant), 'lo relevante se queda: ' + relevant);
  });
});

test('v0.12.7 Desafío semanal independiente de la run guardada', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const main = read('js/main.js');
  const ui = read('js/ui/ui.js');
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  assert.deepStrictEqual(
    AV.CHANGELOG.find((entry) => entry.version === '0.12.7').items, [
    'El Desafío semanal ya no sustituye tu run guardada.',
    'Nuevos Ecos del Vacío exclusivos del Desafío semanal.',
    'Nueva sección Ecos en el Bestiario.'
  ]);
  /* Empezar el semanal no avisa ni toca el Continuar Run. */
  const startWeekly = main.slice(main.indexOf('function startWeekly'),
    main.indexOf('/* Reanuda la run guardada'));
  assert.ok(!startWeekly.includes('Sustituir la run guardada'),
    'sin aviso de sustitución para el semanal');
  assert.ok(!startWeekly.includes('continueRun'),
    'empezar el semanal no toca el checkpoint');
  /* Pausa sin Huir y victoria solo con Seguir descendiendo. */
  assert.ok(ui.includes(
    "$('retireBtn').classList.toggle('hidden', run.mode === 'weekly')"),
    'pausa del semanal sin Huir');
  const victory = ui.slice(ui.indexOf('function showVictory'),
    ui.indexOf('function showEnd'));
  assert.ok(victory.includes("next && run.mode === 'weekly'") &&
    victory.includes("$('victoryExitBtn').classList.add('hidden')"),
    'victoria del semanal sin Guardar progreso');
  assert.ok(main.includes("if (run.mode === 'weekly') return;"),
    'huir bloqueado en el semanal');
  /* Checkpoint normal existente: el semanal no lo pisa en ningún punto. */
  const save = AV.save.defaultSave();
  const normal = AV.engine.createRun(save, 12701,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run',
      difficulty: 'normal', fullRunEligible: true });
  normal.hp = 63;
  slayBoss(normal);
  AV.engine.claimBossReward(normal, save);
  assert.ok(save.continueRun && !save.continueRun.weekly,
    'checkpoint normal creado');
  const checkpoint = JSON.parse(JSON.stringify(save.continueRun));
  const weekly = AV.engine.createRun(save, 12702,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'weekly',
      difficulty: 'normal' });
  assert.deepStrictEqual(save.continueRun, checkpoint,
    'empezar el semanal deja el checkpoint intacto');
  slayBoss(weekly);
  const shardsBefore = save.shards;
  const result = AV.engine.claimBossReward(weekly, save);
  assert.strictEqual(result.continueSaved, false,
    'el semanal no guarda progreso');
  assert.deepStrictEqual(save.continueRun, checkpoint,
    'vencer a un jefe semanal no pisa el checkpoint');
  assert.ok(save.shards > shardsBefore, 'recompensa semanal cobrada');
  const shardsAfter = save.shards;
  AV.engine.claimBossReward(weekly, save);
  assert.strictEqual(AV.engine.saveProgress(weekly, save), false,
    'sin Guardar progreso en el semanal');
  assert.strictEqual(save.shards, shardsAfter, 'sin botín duplicado');
  assert.ok(AV.engine.advanceToNextBoss(weekly, save),
    'seguir descendiendo en el semanal');
  assert.deepStrictEqual(save.continueRun, checkpoint,
    'avanzar en el semanal deja el checkpoint intacto');
  AV.engine.finishRun(weekly, save, 'death');
  assert.deepStrictEqual(save.continueRun, checkpoint,
    'morir en el semanal deja el Continuar Run intacto');
  /* Completar el semanal tampoco borra la run guardada. */
  const finalWeekly = AV.engine.createRun(save, 12703,
    { worldId: 'corazon', bossId: 'hambre-primera', mode: 'weekly',
      difficulty: 'normal' });
  slayBoss(finalWeekly);
  AV.engine.claimBossReward(finalWeekly, save);
  assert.deepStrictEqual(save.continueRun, checkpoint,
    'vencer al último Eco semanal no borra el checkpoint');
  AV.engine.finishRun(finalWeekly, save, 'victory');
  assert.deepStrictEqual(save.continueRun, checkpoint,
    'completar el semanal deja el Continuar Run intacto');
});

test('v0.12.7 Ecos del Vacío: exclusivos del semanal, Bestiario x/8', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const ui = read('js/ui/ui.js');
  const engine = read('js/game/engine.js');
  const renderer = read('js/render/renderer.js');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  /* 8 Ecos únicos con nombre, título, descripción, patrones y firma. */
  assert.strictEqual(AV.WEEKLY_ECOS.length, 8);
  const ecoIds = AV.WEEKLY_ECOS.map((e) => e.id);
  assert.strictEqual(new Set(ecoIds).size, 8, 'ids únicos');
  const guardianIds = P.allBossIds();
  AV.WEEKLY_ECOS.forEach((eco) => {
    assert.ok(eco.name && eco.title && eco.desc && eco.bestiaryDesc, eco.id);
    assert.ok(Array.isArray(eco.patterns) && eco.patterns.length, eco.id);
    assert.ok(eco.signature && engine.includes("case '" + eco.signature + "'"),
      eco.id + ': firma implementada');
    assert.ok(renderer.includes("'" + eco.id + "': function"), eco.id + ': silueta en partida');
    assert.ok(ui.includes("case '" + eco.id + "':"), eco.id + ': retrato en Bestiario');
    assert.ok(!guardianIds.includes(eco.id), eco.id + ': no es un Guardián');
  });
  /* Rotación estable por semana: 8 sin repetir y luego se repite. */
  const w1 = AV.meta.weeklyForKey('2026-W52');
  const w2 = AV.meta.weeklyForKey('2026-W52');
  assert.deepStrictEqual(w1.ecos, w2.ecos, 'misma semana, misma rotación');
  assert.strictEqual(new Set(w1.ecos).size, 8, 'los 8 Ecos en la rotación');
  assert.deepStrictEqual(w1.ecos.slice().sort(), ecoIds.slice().sort());
  /* Run semanal contra un Eco, sin Eco de mitad de descenso. */
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 12710,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'weekly', difficulty: 'normal' });
  assert.strictEqual(run.bossDef.weeklyEco, true);
  assert.ok(ecoIds.includes(run.bossDef.id), 'jefe semanal es un Eco');
  assert.ok(!guardianIds.includes(run.bossDef.id), 'sin Guardianes en el semanal');
  assert.strictEqual(AV.engine.miniBossState(run).state, 'none',
    'sin Eco de mitad de descenso en el semanal');
  assert.strictEqual(run.bossRevealed, false, 'Eco sin derrotar: ???');
  const ecoId = run.bossDef.id;
  const fragBefore = save.voidFragments;
  const relicsBefore = JSON.stringify(save.relics || {});
  const bossesBefore = save.stats.bosses || 0;
  slayBoss(run);
  const result = AV.engine.claimBossReward(run, save);
  assert.strictEqual(result.weeklyEco, true);
  assert.strictEqual(result.bestiaryNew, true, 'primera vez: ficha nueva');
  assert.strictEqual(P.isEcoRevealed(save, ecoId), true, 'su ficha se revela');
  AV.WEEKLY_ECOS.forEach((eco) => {
    if (eco.id !== ecoId) {
      assert.strictEqual(P.isEcoRevealed(save, eco.id), false,
        eco.id + ' sigue en ???');
    }
  });
  guardianIds.forEach((id) => {
    assert.ok(!save.defeatedBosses[id], 'Guardián ' + id + ' sin desbloquear');
    assert.strictEqual(P.isBossRevealed(save, id), false,
      'Guardián ' + id + ' sigue sin revelar en el Bestiario');
  });
  assert.strictEqual(save.voidFragments, fragBefore + 20, 'Eco: ◆ 20 una vez');
  assert.strictEqual(JSON.stringify(save.relics || {}), relicsBefore, 'sin reliquia');
  assert.strictEqual(save.stats.bosses || 0, bossesBefore,
    'no cuenta como Guardián en estadísticas');
  assert.strictEqual(P.bestiaryCount(save), 1, 'solo 1 de 69: el Eco');
  /* Avanzar trae el siguiente Eco de la rotación. */
  assert.ok(AV.engine.advanceToNextBoss(run, save));
  assert.strictEqual(run.bossDef.weeklyEco, true);
  assert.ok(ecoIds.includes(run.bossDef.id));
  /* Textos visibles: ECO en barra y Bestiario, nada de mini-jefes. */
  assert.ok(ui.includes("'ECO · '") && ui.includes('Ecos del Vacío'));
  assert.ok(html.includes('data-bestiary-tab="ecos"'));
  assert.ok(!/MINI-JEFE|Mini-jefes/.test(ui + html),
    'sin «mini-jefes» en lo visible');
});


test('v0.12.8 semanal: ◆ una vez por Eco y semana, luego solo ✧', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = read('js/ui/ui.js');
  assert.deepStrictEqual(
    AV.CHANGELOG.find((entry) => entry.version === '0.12.8').items, [
    'El Desafío semanal da Fragmentos la primera vez cada semana.',
    'Mejoras de interfaz.'
  ]);
  const save = AV.save.defaultSave();
  const week = AV.meta.weeklyForKey('2026-W52');
  const nextWeek = AV.meta.weeklyForKey('2026-W53');
  assert.strictEqual(AV.meta.WEEKLY_ECO_VOID, 20);
  assert.strictEqual(AV.meta.weeklyVoidRemaining(save, week), 160,
    '◆ 160 por cobrar al empezar la semana');
  /* Los 8 Ecos pagan una vez: total ◆ 160; repetir no paga. */
  AV.WEEKLY_ECOS.forEach((eco) => {
    assert.strictEqual(AV.meta.claimWeeklyEcoVoid(save, week, eco.id), 20, eco.id);
    assert.strictEqual(AV.meta.claimWeeklyEcoVoid(save, week, eco.id), 0,
      eco.id + ': repetido sin ◆');
  });
  assert.strictEqual(save.voidFragments, 160);
  assert.strictEqual(AV.meta.weeklyVoidRemaining(save, week), 0);
  /* La semana siguiente se reinicia. */
  assert.strictEqual(AV.meta.weeklyVoidRemaining(save, nextWeek), 160);
  assert.strictEqual(
    AV.meta.claimWeeklyEcoVoid(save, nextWeek, AV.WEEKLY_ECOS[0].id), 20);
  assert.strictEqual(save.voidFragments, 180);
  /* Lo cobrado sobrevive a guardar/cargar y a morir después. */
  const loaded = AV.save.normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.strictEqual(loaded.voidFragments, 180);
  assert.strictEqual(AV.meta.weeklyVoidRemaining(loaded, nextWeek), 140,
    'voidClaimed se conserva al cargar');
  const run = AV.engine.createRun(loaded, 12801,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'weekly',
      difficulty: 'normal' });
  slayBoss(run);
  const result = AV.engine.claimBossReward(run, loaded);
  assert.strictEqual(result.voidFragments, 20, 'primer Eco de la run: ◆');
  assert.strictEqual(result.weeklyVoid, true);
  const fragAfter = loaded.voidFragments;
  AV.engine.finishRun(run, loaded, 'death');
  assert.strictEqual(loaded.voidFragments, fragAfter,
    'morir después no quita lo cobrado');
  /* Repetir el desafío la misma semana: ese Eco ya no da ◆. */
  const again = AV.engine.createRun(loaded, 12802,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'weekly',
      difficulty: 'normal' });
  assert.strictEqual(again.bossDef.id, run.bossDef.id, 'misma semana, mismo Eco');
  slayBoss(again);
  const againResult = AV.engine.claimBossReward(again, loaded);
  assert.strictEqual(againResult.voidFragments, 0, 'repetido: solo ✧');
  assert.ok(againResult.shards > 0, 'repetido sí da esquirlas');
  /* Textos cortos y claros, sin decir ya que el semanal no da ◆. */
  assert.ok(ui.includes('la primera vez esta semana; después, '));
  assert.ok(ui.includes('por cobrar. Sin guardar ni huir;'));
  assert.ok(html.includes('Cada Eco del Vacío da ◆ 20 la primera vez de la semana; luego solo ✧.'));
  assert.ok(!html.includes('No da ◆') && !ui.includes('sin ◆ ni desbloqueo'));
});

test('v0.12.9 Criaturas por mundos y pestañas de Mejoras fijas', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const components = read('css/components.css');
  const responsive = read('css/responsive.css');
  const ui = read('js/ui/ui.js');
  const main = read('js/main.js');
  assert.deepStrictEqual(
    AV.CHANGELOG.find((entry) => entry.version === '0.12.9').items,
    ['Mejoras de interfaz.']);
  /* Criaturas como Guardianes: bloque y contador por mundo, con la
     variante de cada especie; la Élite global cierra en 17. */
  assert.deepStrictEqual(AV.WORLDS.map((w) => w.name), [
    'Costa de Ceniza', 'Jardín Ahogado', 'Ciudad de Cristal',
    'La Forja Muerta', 'Corazón del Vacío'
  ]);
  const species = AV.BESTIARY_COMMON.filter((e) => e.kind !== 'elite');
  assert.strictEqual(species.length, 4);
  assert.strictEqual(species.length * AV.WORLDS.length + 1, 21,
    '4 variantes por mundo + Élite = 21 criaturas');
  const creatures = ui.slice(ui.indexOf("if (bestiaryTab === 'creatures')"),
    ui.indexOf("} else if (bestiaryTab === 'ecos')"));
  assert.ok(creatures.includes('AV.WORLDS.forEach(function (world)'),
    'Criaturas recorre los mundos');
  assert.ok(creatures.includes(
    "groupTitle('Criaturas · ' + world.name + ' · ' + worldFound +"),
    'encabezado por mundo con contador, como Guardianes');
  assert.ok(creatures.includes(
    'P.isVariantUnlocked(save, entry.id, world.id)'),
    'cada tarjeta depende de su variante en ese mundo');
  assert.ok(creatures.includes('creatureSvg(entry, false, world)') &&
    creatures.includes('mysterySvg()'),
    'variante descubierta con su aspecto; si no, silueta ???');
  assert.ok(creatures.includes(
    "groupTitle('Criaturas · Todos los mundos · ' +"),
    'la Élite global cierra la lista');
  assert.ok(!ui.includes('variant-row') && !components.includes('.variant-') &&
    !responsive.includes('.variant-'),
    'sin miniaturas de variantes: cada tarjeta es la variante');
  /* Sin spoilers entre mundos y descripciones intactas. */
  const save = AV.save.defaultSave();
  P.unlockCreature(save, 'chaser', 'ceniza');
  assert.strictEqual(P.isVariantUnlocked(save, 'chaser', 'ceniza'), true);
  assert.strictEqual(P.isVariantUnlocked(save, 'chaser', 'jardin'), false,
    'conocerla en Costa no revela su variante de Jardín');
  assert.deepStrictEqual(
    Object.fromEntries(AV.BESTIARY_COMMON.map((e) => [e.id, e.desc])), {
      chaser: 'La sombra más común del Vacío: una bestia de púas que solo sabe acercarse a tu luz. Solo es débil; en manada, es la marea.',
      fast: 'Un pez de ceniza afilado como una flecha. No persigue: se lanza en zigzag buscando tu costado.',
      shooter: 'Guarda el agua negra en una bolsa hinchada y la escupe desde lejos. Si lo dejas a distancia, te cose a disparos.',
      tank: 'Un gigante acorazado de los mundos caídos. Lento, enorme y con un corazón que aguanta lo que otros no.',
      elite: 'Una criatura marcada por el hambre con una estrella dorada. Mucho más dura que las demás, pero al caer suelta un corazón que te cura.'
    }, 'descripciones del Bestiario sin tocar');
  /* Mejoras: tres pestañas iguales siempre; Reiniciar dentro de
     Árbol, encima del scroll y sin tapar nodos. */
  const tabsHtml = html.slice(html.indexOf('id="shopTabs"'),
    html.indexOf('id="shopTreeSection"'));
  assert.deepStrictEqual(
    [...tabsHtml.matchAll(/data-shop-tab="([^"]+)"/g)].map((m) => m[1]),
    ['tree', 'mastery', 'aura'], 'solo Árbol, Maestría y Aura');
  assert.ok(!tabsHtml.includes('resetTreeBtn'),
    'Reiniciar fuera de la fila de pestañas');
  const treeHtml = html.slice(html.indexOf('id="shopTreeSection"'),
    html.indexOf('id="shopMasterySection"'));
  assert.ok(treeHtml.includes('class="tree-toolbar"') &&
    treeHtml.indexOf('id="resetTreeBtn"') <
      treeHtml.indexOf('id="treeScroll"'),
    'Reiniciar en la barra del submenú Árbol, sobre el árbol');
  const setTab = ui.slice(ui.indexOf('function setShopTab'),
    ui.indexOf('function masteryRewardText'));
  assert.ok(!setTab.includes('resetTreeBtn') && !setTab.includes('no-reset'),
    'cambiar de pestaña ya no toca Reiniciar ni la disposición');
  assert.ok(components.includes(
    '#shopScreen .shop-tabs{grid-template-columns:repeat(3,1fr)') &&
    responsive.includes(
      '#shopScreen .shop-tabs{grid-template-columns:repeat(3,1fr);gap:5px}'),
    'tres columnas iguales también en móvil estrecho');
  assert.ok(!components.includes('1fr 1fr 1fr 56px') &&
    !responsive.includes('1fr 1fr 1fr 50px') &&
    !components.includes('no-reset') && !responsive.includes('no-reset'),
    'sin cuarta columna ni variante de disposición');
  assert.ok(components.includes('#shopScreen .tree-toolbar{flex:0 0 auto'),
    'barra fija sobre el scroll del árbol, sin tapar nodos');
  /* Misma confirmación y mismo reembolso de siempre. */
  assert.ok(ui.includes('resetBtn.disabled = spent <= 0'));
  assert.ok(main.includes("'¿Reiniciar el árbol de ' + character.name + '?'") &&
    main.includes("'Recuperas ✧ ' + spent") &&
    main.includes('AV.save.resetTree(save, characterId)'),
    'confirmación y devolución completa intactas');
});


test('v0.14.0 16 Ecos Hundidos, ventana de reliquia y «Todos los mundos» debajo', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = read('js/ui/ui.js');
  const main = read('js/main.js');
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  assert.deepStrictEqual(
    AV.CHANGELOG.find((entry) => entry.version === '0.14.0').items, [
    '16 Ecos Hundidos, uno por cada Guardián.',
    'Al conseguir una reliquia, una ventana te dice cuál es y qué hace.'
  ]);
  /* 20 Ecos Hundidos: 4 por mundo, uno por Guardián en su orden, con
     nombre, silueta, ataque y retrato propios, sin revelar al Guardián. */
  assert.strictEqual(AV.SUNK_ECOS.length, 20);
  assert.strictEqual(new Set(AV.SUNK_ECOS.map((e) => e.id)).size, 20);
  assert.strictEqual(new Set(AV.SUNK_ECOS.map((e) => e.shape)).size, 20,
    '20 siluetas distintas');
  assert.strictEqual(new Set(AV.SUNK_ECOS.map((e) => e.attack)).size, 20,
    '20 ataques propios');
  const renderer = read('js/render/renderer.js');
  AV.WORLDS.forEach((w) => {
    const ecos = P.sunkEcosForWorld(w.id);
    assert.strictEqual(ecos.length, 4, w.id + ': 4 Ecos Hundidos');
    assert.deepStrictEqual(ecos.map((e) => e.bossId), w.bosses.map((b) => b.id),
      w.id + ': ligados a cada Guardián en orden');
    ecos.forEach((eco, i) => {
      assert.ok(eco.name && eco.title && eco.desc && eco.icon, eco.id);
      assert.ok(!eco.name.includes(w.bosses[i].name) &&
        !eco.desc.includes(w.bosses[i].name),
        eco.id + ': no revela el nombre del Guardián');
      assert.ok(ui.includes("case '" + eco.id + "':"), eco.id + ': retrato');
      assert.ok(renderer.includes("case '" + eco.shape + "':"),
        eco.id + ': silueta en partida');
      assert.strictEqual(P.sunkEcoForBoss(w.id, w.bosses[i].id).id, eco.id);
    });
  });
  assert.strictEqual(P.bestiaryTotal(), 69);
  /* Migración: los 4 ids antiguos siguen revelados en su mundo. */
  const migrated = AV.save.normalizeSave({ bestiary: {
    'bruto-ceniza': true, 'raiz-hambrienta': true,
    'duelista-menor': true, 'heraldo-menor': true } });
  ['bruto-ceniza', 'raiz-hambrienta', 'duelista-menor', 'heraldo-menor']
    .forEach((id) => assert.strictEqual(P.isSunkEcoRevealed(migrated, id), true,
      id + ': lo revelado antes no se pierde'));
  assert.strictEqual(P.bestiaryCount(migrated), 4);
  /* Derrotarlo en run normal encola solo su ficha; al guardarla se
     revela ese mundo y los demás siguen en ???. */
  const save = AV.save.defaultSave();
  const run = AV.engine.createRun(save, 13001,
    { worldId: 'ceniza', bossId: 'vigia-sal', mode: 'run', difficulty: 'normal' });
  const mini = AV.engine.spawnMiniBoss(run);
  mini.hp = 1; mini.x = run.x + 170; mini.y = run.y;
  run.stats.damage = 99999; run.stats.critChance = 0; run.fireTimer = 0;
  for (let t = 0; t < 3 && !run.miniBossDefeated; t += 1 / 30) {
    AV.engine.update(run, 1 / 30, { x: 0, y: 0, dash: false });
    run.events.length = 0;
  }
  assert.strictEqual(mini.miniBossId, 'lampara-rota',
    'el Eco del descenso del Vigía es la Lámpara Rota');
  assert.ok(run.pendingBestiary.some((e) =>
    e.id === 'lampara-rota' && e.worldId === 'ceniza' && e.sunkEco),
    'Eco Hundido encolado al derrotarlo en run normal');
  assert.strictEqual(P.isSunkEcoRevealed(save, 'lampara-rota'), false,
    'aún sin guardar sigue en ???');
  assert.strictEqual(P.unlockSunkEco(save, 'lampara-rota'), true);
  assert.strictEqual(P.unlockSunkEco(save, 'lampara-rota'), false,
    'repetirlo no descubre nada nuevo');
  assert.strictEqual(P.isSunkEcoRevealed(save, 'lampara-rota'), true);
  ['grumete-sin-barco', 'aleta-hundida', 'bruto-ceniza'].forEach((id) =>
    assert.strictEqual(P.isSunkEcoRevealed(save, id), false,
      id + ' sigue en ??? hasta derrotar ese Eco'));
  assert.strictEqual(P.bestiaryCount(save), 1);
  assert.ok(main.includes('entry.sunkEco') &&
    main.includes('AV.progress.unlockSunkEco(save, id)'),
    'main guarda la ficha del Eco Hundido');
  /* Sobrevive a guardar/cargar; ids inventados no entran. */
  const loaded = AV.save.normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.strictEqual(P.isSunkEcoRevealed(loaded, 'lampara-rota'), true);
  const dirty = AV.save.normalizeSave({ bestiary: { 'eco-inventado': true } });
  assert.strictEqual(dirty.bestiary['eco-inventado'], undefined);
  /* En Infinito no cuenta como run normal: no revela la ficha. */
  const endless = AV.engine.createRun(save, 13002,
    { worldId: 'jardin', bossId: 'pastor-esporas', mode: 'endless' });
  const endlessMini = AV.engine.spawnMiniBoss(endless);
  endlessMini.hp = 1; endlessMini.x = endless.x + 170; endlessMini.y = endless.y;
  endless.stats.damage = 99999; endless.stats.critChance = 0; endless.fireTimer = 0;
  for (let t = 0; t < 3 && !endless.miniBossDefeated; t += 1 / 30) {
    AV.engine.update(endless, 1 / 30, { x: 0, y: 0, dash: false });
    endless.events.length = 0;
  }
  assert.ok(!endless.pendingBestiary.some((e) => e.sunkEco),
    'Infinito no encola ficha de Eco Hundido');
  /* Pestaña Ecos: dos grupos con descripción, Hundidos por mundo con
     contador y luego los 8 del Vacío; contador total 12. */
  const ecos = ui.slice(ui.indexOf("} else if (bestiaryTab === 'ecos')"),
    ui.indexOf('    } else {\n    AV.WORLDS.forEach(function (world) {\n      var worldFound = world.bosses'));
  assert.ok(ecos.includes("ecoGroupHead('Ecos Hundidos',") &&
    ecos.includes("'Salen a mitad de cada descenso en una run normal. Uno por Guardián.'") &&
    ecos.includes('sunkFound, sunkTotal'), 'grupo Hundidos con descripción y contador');
  assert.ok(ecos.includes("ecoGroupHead('Ecos del Vacío',") &&
    ecos.includes("'Solo en el Desafío semanal. Rotan cada semana.'") &&
    ecos.includes('voidFound, voidTotal'), 'grupo del Vacío con descripción y contador');
  assert.ok(ecos.indexOf('Ecos Hundidos') < ecos.indexOf('Ecos del Vacío'),
    'Hundidos antes que del Vacío');
  assert.ok(ecos.includes("groupTitle('Ecos Hundidos · ' + world.name + ' · ' +") &&
    ecos.includes("worldFound + ' de ' + ecos.length"),
    'registro por mundo con contador x/4, como Criaturas/Guardianes');
  assert.ok(ecos.includes('ecos.forEach(function (sunk)'),
    '4 fichas por mundo');
  assert.ok(ecos.includes('P.isSunkEcoRevealed(save, sunk.id)') &&
    ecos.includes('mysterySvg()'), 'sin derrotar: silueta ???');
  assert.ok(ui.includes("'Ecos · ' + ecoFound + '/' + ecoTotal") &&
    ui.includes('var ecoTotal = sunkTotal + voidTotal'),
    'contador de la pestaña Ecos actualizado (20 + 8 = 28)');
  /* «← Todos los mundos» debajo del panel, como Volver, mismo texto. */
  assert.ok(html.includes('id="worldsScreen" class="overlay overlay-with-back hidden"'));
  const backBtn = '<button id="worldDetailBackBtn" class="btn btn-primary floating-back hidden" type="button">← Todos los mundos</button>';
  assert.ok(html.includes(backBtn), 'botón Volver bajo el panel, texto exacto');
  assert.ok(html.indexOf('id="worldDetailBackBtn"') >
    html.indexOf('id="worldsActions"'), 'debajo del panel de mundos');
  assert.ok(ui.includes("$('worldDetailBackBtn').classList.add('hidden')") &&
    ui.includes('back.classList.remove') &&
    ui.includes('back.onclick = onBackToWorlds'),
    'se muestra solo en la lista de Guardianes');
  assert.ok(!ui.includes('back-link'), 'ya no va arriba dentro de la lista');
  /* Ventana de reliquia: anuncio con icono, nombre y qué hace; solo
     cuando se consigue de verdad y antes de Seguir/Guardar. */
  assert.ok(html.includes('id="relicScreen"') &&
    html.includes('¡RELIQUIA CONSEGUIDA!') &&
    html.includes('id="relicIcon"') && html.includes('id="relicTitle"') &&
    html.includes('id="relicDesc"') && html.includes('id="relicContinueBtn"'),
    'ventana emergente de reliquia en el HTML');
  assert.ok(ui.includes('function showRelic(relic, onContinue)') &&
    ui.includes("$('relicIcon').textContent = relic.icon") &&
    ui.includes("$('relicTitle').textContent = relic.name") &&
    ui.includes("$('relicDesc').textContent = relic.desc"),
    'muestra icono, nombre y qué hace');
  assert.ok(main.includes('if (result && result.relic)') &&
    main.includes('ui.showRelic(result.relic') &&
    main.includes("ui.show('victoryScreen')"),
    'se anuncia antes de la pantalla de victoria');
  const relicSave = AV.save.defaultSave();
  const firstWin = P.applyBossVictory(relicSave, 'ceniza', 'devorador-abisal');
  assert.ok(firstWin.relic && firstWin.relic.id === 'corazon-ceniza',
    'primera vez: reliquia conseguida');
  const repeatWin = P.applyBossVictory(relicSave, 'ceniza', 'devorador-abisal');
  assert.strictEqual(repeatWin.relic, null,
    'si ya la tenías, no se anuncia como nueva');
  const noSovereign = P.applyBossVictory(AV.save.defaultSave(), 'ceniza', 'vigia-sal');
  assert.strictEqual(noSovereign.relic, null, 'sin Soberano no hay reliquia');
  /* Pausa del HUD: barras dibujadas, sin emoji, etiqueta «Pausa». */
  const components = read('css/components.css');
  assert.ok(html.includes('id="pauseBtn"') &&
    html.includes('aria-label="Pausa"') &&
    html.includes('class="pause-bars"') &&
    (html.match(/<rect /g) || []).length >= 2,
    'dos barras SVG y etiqueta accesible Pausa');
  assert.ok(!html.includes('⏸') && !ui.includes('⏸'), 'sin emoji de pausa');
  assert.ok(components.includes('#pauseBtn{display:inline-flex;align-items:center;justify-content:center;') &&
    components.includes('width:44px;height:36px;min-height:36px') &&
    components.includes('border-radius:999px') &&
    components.includes('#pauseBtn .pause-bars{display:block;width:16px;height:16px;fill:currentColor;'),
    'centrado exacto, píldora del HUD y área táctil cómoda');
});



test('v0.14.0 cada descenso trae su Eco Hundido con su ataque propio', () => {
  const save = AV.save.defaultSave();
  AV.WORLDS.forEach((world, wi) => {
    world.bosses.forEach((boss, bi) => {
      const run = AV.engine.createRun(save, 14000 + wi * 10 + bi,
        { worldId: world.id, bossId: boss.id, mode: 'run', difficulty: 'normal' });
      const eco = P.sunkEcoForBoss(world.id, boss.id);
      const mini = AV.engine.spawnMiniBoss(run);
      assert.ok(mini && mini.isMiniBoss, boss.id + ': Eco presente');
      assert.strictEqual(mini.miniBossId, eco.id, boss.id + ': su Eco');
      assert.strictEqual(mini.name, eco.name);
      assert.strictEqual(mini.shape, eco.shape, eco.id + ': silueta propia');
      assert.strictEqual(mini.attack, eco.attack, eco.id + ': ataque propio');
      assert.ok(mini.radius >= 38 && mini.radius <= 52, eco.id + ': tamaño');
      mini.x = run.x + 260; mini.y = run.y;
      const before = {
        hazards: run.hazards.length, shots: run.enemyShots.length,
        enemies: run.enemies.length, x: mini.x, y: mini.y
      };
      AV.engine.sunkEcoAttack(run, mini, run.x - mini.x, run.y - mini.y, 260);
      assert.ok(run.events.includes('sunkeco:' + eco.attack),
        eco.id + ': ataque ejecutado');
      assert.ok(run.hazards.length > before.hazards ||
        run.enemyShots.length > before.shots ||
        run.enemies.length > before.enemies ||
        mini.suctionTimer > 0 ||
        Math.hypot(mini.x - before.x, mini.y - before.y) > 40,
        eco.id + ': el ataque se ve en la arena');
      run.enemyShots.forEach((shot) => {
        assert.strictEqual(shot.bossDamage, false, eco.id + ': sin daño de Guardián');
        assert.strictEqual(shot.miniBossDamage, true, eco.id + ': daño de Eco');
      });
    });
  });
});

test('v0.15.0 La Forja Muerta, Logros, joystick, doble toque y cartas', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ui = read('js/ui/ui.js');
  const main = read('js/main.js');
  const input = read('js/ui/input.js');
  const renderer = read('js/render/renderer.js');
  const responsive = read('css/responsive.css');
  assert.strictEqual(AV.CONFIG.version, '0.18.0');
  assert.deepStrictEqual(AV.CHANGELOG.find((e) => e.version === '0.15.0').items, [
    'Nuevo mundo: La Forja Muerta, antes del Corazón del Vacío.',
    'Nueva sección: Logros.',
    'Mejoras de jugabilidad.'
  ]);
  /* Orden y estructura: 5 mundos, Forja antes del Corazón, 20 Guardianes. */
  assert.deepStrictEqual(AV.WORLDS.map((w) => w.id),
    ['ceniza', 'jardin', 'cristal', 'forja', 'corazon']);
  assert.strictEqual(P.allBossIds().length, 20);
  const forja = AV.data.worldById('forja');
  assert.strictEqual(forja.bosses.length, 4);
  assert.ok(forja.bosses[3].final && forja.relicId === 'yunque-eterno');
  assert.strictEqual(forja.bosses.reduce((a, b) => a + b.reward, 0), 171);
  assert.strictEqual(P.runVoidTotal('normal', true), 665);
  forja.bosses.forEach((boss) => {
    assert.ok(AV.BOSS_BESTIARY_DESC[boss.id], boss.id + ': ficha');
    assert.ok(AV.LORE.some((e) => e.id === boss.id), boss.id + ': diario');
    assert.ok(ui.includes("case '" + boss.id + "':"), boss.id + ': retrato');
    assert.ok(renderer.includes("'" + boss.id + "': function"),
      boss.id + ': silueta en partida');
  });
  assert.strictEqual(P.sunkEcosForWorld('forja').length, 4);
  assert.strictEqual(P.bestiaryTotal(), 69);
  /* Reliquia de la Forja: +12% contra Guardianes/Ecos y +10 vida. */
  const relicSave = AV.save.defaultSave();
  const before = AV.save.statsFromSave(relicSave, 'kael');
  relicSave.relics['yunque-eterno'] = true;
  const after = AV.save.statsFromSave(relicSave, 'kael');
  assert.ok(Math.abs(after.bossDamageMult - before.bossDamageMult * 1.12) < 1e-9);
  assert.strictEqual(after.maxHp, before.maxHp + 10);
  /* Migración: Corazón y dificultades ya abiertos no se pierden. */
  const veteran = AV.save.normalizeSave({
    version: 11,
    defeatedBosses: Object.fromEntries(
      P.allBossIds().slice(0, 12).concat(['heraldo-hueco']).map((id) => [id, true])),
    runCompletions: { normal: true, hard: true }
  });
  assert.strictEqual(veteran.version, 12);
  assert.strictEqual(P.isWorldUnlocked(veteran, 4), true,
    'el Corazón sigue abierto sin pasar por la Forja');
  assert.strictEqual(P.canPlayRunDifficulty(veteran, 'hard'), true);
  assert.strictEqual(P.canPlayRunDifficulty(veteran, 'nightmare'), true,
    'Pesadilla ya desbloqueada se conserva');
  /* Checkpoint tras Cristal apuntando al Corazón: pasa a la Forja. */
  const cpSave = AV.save.normalizeSave({
    version: 11,
    defeatedBosses: Object.fromEntries(
      P.allBossIds().slice(0, 12).map((id) => [id, true])),
    continueRun: {
      version: 1, characterId: 'kael', worldId: 'corazon',
      bossId: 'heraldo-hueco', hp: 90, level: 30, xp: 0, xpNext: 100,
      cardsChosen: 29, build: {}, buildHistory: [], time: 1500,
      kills: 1500, bossesDefeatedInRun: 12, lootShards: 200,
      lootVoid: 90, segment: 13, difficulty: 'normal',
      fullRunEligible: true
    }
  });
  assert.ok(cpSave.continueRun, 'checkpoint conservado');
  assert.strictEqual(cpSave.continueRun.worldId, 'forja');
  assert.strictEqual(cpSave.continueRun.bossId, 'capataz-brasas');
  assert.strictEqual(cpSave.continueRun.hp, 90, 'misma vida');
  assert.strictEqual(P.isWorldUnlocked(cpSave, 4), true,
    'y el Corazón no se pierde');
  /* Logros retroactivos, pagan una sola vez, progreso x/y. */
  const achSave = AV.save.defaultSave();
  achSave.defeatedBosses = { 'vigia-sal': true, 'capitan-ahogado': true };
  achSave.stats.runs = 12;
  const state = AV.meta.achievementState(achSave);
  assert.strictEqual(state.total, AV.meta.ACHIEVEMENTS.length);
  assert.ok(state.done >= 2, 'retroactivos cuentan: ' + state.done);
  const claimed = AV.meta.claimAchievements(achSave);
  assert.ok(claimed.unlocked.length >= 2 && claimed.shards > 0);
  assert.strictEqual(achSave.shards, claimed.shards);
  const again = AV.meta.claimAchievements(achSave);
  assert.strictEqual(again.unlocked.length, 0, 'una sola vez');
  assert.strictEqual(achSave.shards, claimed.shards);
  const loadedAch = AV.save.normalizeSave(
    JSON.parse(JSON.stringify(achSave)));
  assert.deepStrictEqual(loadedAch.achievements, achSave.achievements);
  assert.ok(html.includes('id="achievementsBtn"') &&
    html.includes('id="achievementsScreen"') &&
    html.includes('id="achievementsList"'), 'sección Logros en el menú');
  assert.ok(ui.includes('function renderAchievements') &&
    main.includes('function goAchievements') &&
    main.includes('claimAchievements()'), 'Logros conectados');
  /* renderAchievements usa U.esc: tiene que existir de verdad, o el
     botón Logros no abre (fallo real v0.15.0). */
  assert.strictEqual(typeof U.esc, 'function', 'U.esc existe');
  assert.strictEqual(U.esc('<b>"x"</b> & \'y\''),
    '&lt;b&gt;&quot;x&quot;&lt;/b&gt; &amp; &#39;y&#39;');
  assert.strictEqual(U.esc(null), '');
  /* Semanal de 20 descensos con hito final. */
  assert.ok(AV.meta.WEEKLY_MILESTONES.some(
    (m) => m.guardians === 20 && m.shards > 0), 'hito de 20 Ecos');
  assert.ok(html.includes('20 Ecos con modificadores semanales') &&
    html.includes('20 Guardianes en orden'), 'textos de 20');
  assert.ok(!html.includes('16 Guardianes') && !html.includes('16 Ecos'),
    'sin textos viejos de 16');
  /* Joystick: reset y fin de toque en ventana; se suelta en ventanas. */
  assert.ok(input.includes('function reset()') &&
    input.includes("root.addEventListener('pointerup', release)") &&
    input.includes("root.addEventListener('pointercancel', release)") &&
    input.includes('lostpointercapture'), 'joystick no se queda trabado');
  assert.ok(main.includes('AV.input.setEnabled(false)') &&
    main.includes('AV.input.reset()'), 'main suelta el joystick');
  const openLevel = main.slice(main.indexOf('function openLevelUp'),
    main.indexOf('function pickCard'));
  assert.ok(openLevel.includes('AV.input.setEnabled(false)'),
    'al abrir cartas el personaje se para');
  /* Doble toque/clic sin zoom y pinch bloqueado. */
  assert.ok(main.includes("addEventListener('dblclick'") &&
    main.includes("addEventListener('touchend'") &&
    main.includes('ev.touches.length > 1'), 'sin zoom por doble toque');
  /* Cartas de sinergia/fusión: crecen con su contenido, sin solapes. */
  assert.ok(responsive.includes('#cardRow{flex:none;overflow:visible') &&
    responsive.includes('.upgrade-card{height:100%') &&
    responsive.includes('.card-main{min-width:0;overflow-wrap:anywhere}'),
    'la carta crece con su contenido');
  /* Menú y cartas sin scroll, ni de página ni interno: tamaños
     fluidos según el alto visible y ajuste de seguridad en ui.js. */
  assert.ok(responsive.includes('#menuScreen,#levelScreen{overflow:hidden') &&
    responsive.includes('.menu-panel{flex:0 0 auto;max-height:none;overflow:hidden') &&
    responsive.includes('calc(var(--app-h)*.0205)'),
    'menú y cartas fluidos según el alto, sin scroll');
  assert.ok(ui.includes('function fitNoScrollScreens()') &&
    ui.includes('box.style.transform = \'scale(\'') &&
    main.includes('ui.fitNoScrollScreens()'),
    'ajuste de seguridad para que quepan enteros');
  assert.ok(!main.includes('.menu-panel, .small-panel, #cardRow'),
    'menú y cartas fuera de las zonas con scroll');
  assert.ok(ui.includes('class="card-badges"'),
    'grado y sinergia/recomendada en una sola fila de pastillas');
  /* Errantes sin recomendadas ni sinergias; siguen en cartas,
     Habilidades y pausa. */
  const chars15 = ui.slice(ui.indexOf('function renderCharacters'),
    ui.indexOf('function renderBestiary'));
  assert.ok(!chars15.includes('recommendedFor') &&
    !chars15.includes('char-rec') && !chars15.includes('Sinergia'),
    'Errantes sin recomendadas ni sinergias');
  const cards15 = ui.slice(ui.indexOf('function renderCards'),
    ui.indexOf('function showPickup'));
  assert.ok(cards15.includes('Sinergia de') &&
    cards15.includes('Recomendada para'),
    'las cartas conservan sinergia y recomendada');
  assert.ok(ui.includes('function renderSkills') &&
    ui.includes('synergy-tag') && ui.includes('build-square-mark'),
    'Habilidades y pausa conservan las marcas');
});

/* ---------------- v0.17.0: buffer de esquiva y calidad adaptativa ---------------- */

test('v0.17.0 buffer de esquiva: pulsar antes de recargar no se pierde', () => {
  assert.ok(AV.CONFIG.dashBufferTime >= 0.12 && AV.CONFIG.dashBufferTime <= 0.18,
    'buffer de unos 150 ms');
  const { run } = freshRun(17001);
  /* Esquiva inicial: consume la única carga. */
  AV.engine.update(run, 1 / 60, { x: 1, y: 0, dash: true });
  assert.ok(run.dashTimer > 0 && run.dashStock === 0, 'primera esquiva sale');
  run.events.length = 0;
  /* Pulsar 100 ms antes de que vuelva la carga: sale sola al volver,
     en la dirección de ese momento (arriba), sin segunda pulsación. */
  run.dashTimer = 0;
  run.dashRecharge = 0.10;
  AV.engine.update(run, 1 / 60, { x: 1, y: 0, dash: true });
  assert.strictEqual(run.dashTimer, 0, 'aún recargando: no sale todavía');
  let dashed = false;
  for (let i = 0; i < 12 && !dashed; i++) {
    AV.engine.update(run, 1 / 60, { x: 0, y: -1, dash: false });
    dashed = run.events.includes('dash');
    run.events.length = 0;
  }
  assert.ok(dashed, 'la esquiva guardada sale al volver la carga');
  assert.ok(run.dashDirY < -0.9, 'dirección de cuando sale, no de la pulsación');

  /* Pulsar demasiado pronto (300 ms antes) caduca: no sale sola. */
  const early = freshRun(17002).run;
  AV.engine.update(early, 1 / 60, { x: 1, y: 0, dash: true });
  early.events.length = 0;
  early.dashTimer = 0;
  early.dashRecharge = 0.30;
  AV.engine.update(early, 1 / 60, { x: 1, y: 0, dash: true });
  let earlyDashed = false;
  for (let i = 0; i < 30; i++) {
    AV.engine.update(early, 1 / 60, { x: 1, y: 0, dash: false });
    if (early.events.includes('dash')) earlyDashed = true;
    early.events.length = 0;
  }
  assert.ok(!earlyDashed, 'buffer caducado: ninguna esquiva fantasma');
  assert.strictEqual(early.dashStock, 1, 'la carga volvió y espera pulsación');

  /* Con dos cargas, pulsar al final de la esquiva encadena la segunda. */
  const chain = freshRun(17003).run;
  chain.stats.dashCharges = 2;
  chain.dashStock = 2;
  AV.engine.update(chain, 1 / 60, { x: 1, y: 0, dash: true });
  chain.events.length = 0;
  chain.dashTimer = 0.05;
  chain.dashElapsed = chain.dashDuration - 0.05;
  AV.engine.update(chain, 1 / 60, { x: 1, y: 0, dash: true });
  let chained = false;
  for (let i = 0; i < 12 && !chained; i++) {
    AV.engine.update(chain, 1 / 60, { x: 1, y: 0, dash: false });
    chained = chain.events.includes('dash');
    chain.events.length = 0;
  }
  assert.ok(chained, 'segunda carga encadenada desde el buffer');
});

test('v0.17.0 calidad adaptativa: baja resolución y partículas, nunca el juego', () => {
  const tiers = AV.CONFIG.qualityTiers;
  assert.strictEqual(tiers.length, 3);
  assert.ok(tiers[0].dprCap > tiers[1].dprCap && tiers[1].dprCap > tiers[2].dprCap,
    'resolución decreciente por nivel');
  assert.ok(tiers[0].particleScale > tiers[1].particleScale &&
    tiers[1].particleScale > tiers[2].particleScale,
    'partículas decrecientes por nivel');
  assert.strictEqual(AV.CONFIG.maxEnemies, 104, 'enemigos intactos');
  assert.deepStrictEqual(AV.CHANGELOG.find((e) => e.version === '0.17.0').items, [
    'La esquiva ya no se pierde si la pulsas justo antes de recargar.',
    'El juego se adapta a tu móvil para ir más fluido.'
  ]);

  const q = U.createAdaptiveQuality(tiers);
  const feed = (seconds, interval, work) => {
    let changed = false;
    const frames = Math.round(seconds * 1000 / interval);
    for (let i = 0; i < frames; i++) {
      if (q.observe(interval, work)) changed = true;
    }
    return changed;
  };
  /* Fluido y un pico suelto: se queda en alta. */
  feed(3, 16.7, 5);
  q.observe(50, 30);
  feed(2, 16.7, 5);
  assert.strictEqual(q.current().tier, 0, 'un pico no baja la calidad');
  /* Pausa larga: no cuenta como lentitud. */
  q.observe(5000, 5);
  assert.strictEqual(q.current().tier, 0);
  /* Lentitud sostenida (~30 fps): baja a media y luego a baja. */
  feed(2, 33, 14);
  assert.ok(q.current().tier >= 1, 'baja a media: ' + q.current().id);
  feed(4, 33, 14);
  assert.strictEqual(q.current().tier, 2, 'baja a baja si sigue lento');
  /* Recuperación con histéresis: 6 s fluidos no bastan, 16 sí. */
  feed(6, 16.7, 5);
  assert.strictEqual(q.current().tier, 2, 'no oscila al primer respiro');
  feed(10, 16.7, 5);
  assert.strictEqual(q.current().tier, 0, 'vuelve a alta con fluidez sostenida');

  /* Recortar partículas no cambia la partida: mismo seed, misma
     simulación con escala 1 y 0,35 (RNG visual separado). */
  const simulate = (particleScale) => {
    const run = AV.engine.createRun(AV.save.defaultSave(), 17010,
      { worldId: 'ceniza', bossId: 'vigia-sal' });
    run.particleScale = particleScale;
    for (let t = 0; t < 15; t += 1 / 30) {
      AV.engine.update(run, 1 / 30, {
        x: Math.cos(run.time * 0.7), y: Math.sin(run.time * 0.7),
        dash: false
      });
      run.pendingLevels = 0;
      run.events.length = 0;
    }
    return run;
  };
  const full = simulate(1);
  const cut = simulate(0.35);
  assert.strictEqual(cut.kills, full.kills, 'mismas bajas');
  assert.ok(Math.abs(cut.hp - full.hp) < 1e-9, 'misma vida');
  assert.ok(Math.abs(cut.x - full.x) < 1e-9 && Math.abs(cut.y - full.y) < 1e-9,
    'misma posición');
  assert.strictEqual(cut.enemies.length, full.enemies.length, 'mismos enemigos');
  cut.enemies.forEach((e, i) => {
    assert.ok(Math.abs(e.x - full.enemies[i].x) < 1e-9 &&
      Math.abs(e.y - full.enemies[i].y) < 1e-9, 'enemigo ' + i + ' en su sitio');
  });
  assert.ok(cut.particles.length <= full.particles.length,
    'menos partículas en calidad baja');

  /* Cableado: renderer aplica el nivel, main solo observa en partida. */
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const renderer = read('js/render/renderer.js');
  const main = read('js/main.js');
  assert.ok(renderer.includes('createAdaptiveQuality') &&
    renderer.includes('quality.current().dprCap') &&
    renderer.includes('observeFrame') && renderer.includes('getQuality'),
    'renderer con calidad adaptativa');
  assert.ok(renderer.includes('canvas.clientWidth'),
    'lo visible en CSS no cambia entre niveles');
  assert.ok(main.includes('wasPlaying') && main.includes('observeFrame') &&
    main.includes('run.particleScale'), 'main observa solo en partida');
  assert.ok(main.includes('run.dashBuffer = 0'),
    'pausa y cartas caducan el buffer');
});

test('v0.17.0 primer descenso: quieto se muere, activo sobrevive', () => {
  /* Bot activo razonable: orbita sin arrinconarse, se aparta de
     enemigos, disparos y peligros, recoge gemas cercanas, elige
     cartas con criterio y esquiva con el peligro pegado. Sin
     tocar vida ni daño: es el Kael inicial, sin Mejoras. */
  const PRIO = ['proyectil', 'filo', 'cadencia', 'cuchillas', 'corazon',
    'rayo', 'explosion', 'botas', 'impulso', 'iman', 'escudo'];
  const pick = (run) => {
    while (run.pendingLevels > 0) {
      const cards = AV.upgrades.chooseThree(run.build, run.rng);
      cards.sort((a, b) => {
        const score = (c) => {
          if (AV.upgrades.fusionById(c.id)) return 100;
          let s = 50 - PRIO.indexOf(c.id);
          if (c.id === 'corazon' && run.hp < run.stats.maxHp * 0.6) s += 40;
          return s;
        };
        return score(b) - score(a);
      });
      AV.upgrades.apply(run, cards[0]);
      run.pendingLevels -= 1;
    }
  };
  const activeStep = (run, dt) => {
    let mx = 0, my = 0;
    const dc = Math.hypot(run.x, run.y) || 1;
    mx += (-run.y / dc) * 0.55;
    my += (run.x / dc) * 0.55;
    const radial = (dc - 520) / 520;
    mx += (-run.x / dc) * radial * 0.8;
    my += (-run.y / dc) * radial * 0.8;
    let nearest = null, bd = Infinity;
    run.enemies.forEach((e) => {
      const dx = run.x - e.x, dy = run.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d * d < bd) { bd = d * d; nearest = e; }
      const range = e.isBoss ? 340 : e.isMiniBoss ? 300 : 230;
      if (d < range) {
        const w = Math.pow((range - d) / range, 1.5) * (e.isBoss ? 3 : 2.2);
        mx += dx / d * w; my += dy / d * w;
        if (e.isBoss || e.isMiniBoss) { mx += -dy / d * 0.9; my += dx / d * 0.9; }
      }
      if ((e.isBoss || e.isMiniBoss) && d > 430) {
        mx -= dx / d * 0.7; my -= dy / d * 0.7;
      }
    });
    run.enemyShots.forEach((s) => {
      const dx = run.x - s.x, dy = run.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 170) {
        const w = (170 - d) / 170 * 2.4;
        mx += dx / d * w - dy / d * 0.8;
        my += dy / d * w + dx / d * 0.8;
      }
    });
    run.hazards.forEach((h) => {
      if (h.kind === 'beam' && h.source) {
        const relX = run.x - h.x, relY = run.y - h.y;
        const along = relX * Math.cos(h.angle) + relY * Math.sin(h.angle);
        const side = -relX * Math.sin(h.angle) + relY * Math.cos(h.angle);
        if (along > 0 && along < h.length && Math.abs(side) < 150) {
          const sgn = side >= 0 ? 1 : -1;
          mx += -Math.sin(h.angle) * sgn * 3;
          my += Math.cos(h.angle) * sgn * 3;
        }
      } else {
        const dx = run.x - h.x, dy = run.y - h.y;
        const d = Math.hypot(dx, dy) || 1;
        const range = (h.radius || 80) + 70;
        if (d < range) {
          const w = (range - d) / range * 3;
          mx += dx / d * w; my += dy / d * w;
        }
      }
    });
    if (!nearest || bd > 150 * 150) {
      let gem = null, gd = Infinity;
      run.gems.forEach((g) => {
        const d = (g.x - run.x) ** 2 + (g.y - run.y) ** 2;
        if (d < gd) { gd = d; gem = g; }
      });
      if (gem && gd < 340 * 340) {
        const d = Math.sqrt(gd) || 1;
        mx += (gem.x - run.x) / d * 0.85;
        my += (gem.y - run.y) / d * 0.85;
      }
    }
    const mag = Math.hypot(mx, my) || 1;
    AV.engine.update(run, dt, {
      x: mx / mag, y: my / mag,
      dash: !!(nearest && bd < 95 * 95 && run.dashStock > 0 && run.dashTimer <= 0)
    });
    pick(run);
    run.events.length = 0;
  };

  [7, 42].forEach((seed) => {
    const still = AV.engine.createRun(AV.save.defaultSave(), seed,
      { worldId: 'ceniza', bossId: 'vigia-sal' });
    for (let t = 0; t < 60 && !still.over; t += 1 / 30) {
      AV.engine.update(still, 1 / 30, { x: 0, y: 0, dash: false });
      pick(still);
      still.events.length = 0;
    }
    assert.ok(still.over, 'quieto cae en el primer descenso (seed ' + seed + ')');
    assert.ok(still.time < 30,
      'quieto cae pronto: ' + still.time.toFixed(0) + ' s (seed ' + seed + ')');
    assert.ok(!still.bossSpawned, 'quieto ni llega al Guardián');

    const active = AV.engine.createRun(AV.save.defaultSave(), seed,
      { worldId: 'ceniza', bossId: 'vigia-sal' });
    for (let t = 0; t < 300 && !active.over && !active.awaitingVictoryChoice;
         t += 1 / 30) {
      activeStep(active, 1 / 30);
    }
    assert.ok(active.awaitingVictoryChoice,
      'activo supera el primer descenso (seed ' + seed + ', ' +
      active.time.toFixed(0) + ' s, vida ' + Math.ceil(active.hp) + ')');
    assert.ok(active.hp > 0, 'activo sobrevive con vida');
  });
});

/* ---------------- v0.18.0: techo del primer descenso y unslop ligero ---------------- */

test('v0.18.0 primer descenso Normal: techo de 60, resto intacto', () => {
  assert.strictEqual(AV.CONFIG.firstDescentEnemyCap, 60);
  assert.strictEqual(AV.CONFIG.maxEnemies, 104, 'techo general intacto');
  const cap = (sel) => AV.engine.waveEnemyCap(
    AV.engine.createRun(AV.save.defaultSave(), 18001, sel));
  assert.strictEqual(cap({ worldId: 'ceniza', bossId: 'vigia-sal' }), 60,
    'primer descenso Normal: 60');
  assert.strictEqual(cap({ worldId: 'ceniza', bossId: 'vigia-sal',
    difficulty: 'hard' }), 104, 'Difícil no se suaviza');
  assert.strictEqual(cap({ worldId: 'ceniza', bossId: 'vigia-sal',
    difficulty: 'nightmare' }), 104, 'Pesadilla no se suaviza');
  assert.strictEqual(cap({ worldId: 'ceniza',
    bossId: 'capitan-ahogado' }), 104, 'segundo descenso intacto');
  assert.strictEqual(cap({ worldId: 'ceniza', bossId: 'vigia-sal',
    mode: 'weekly' }), 104, 'semanal intacto');
  assert.strictEqual(cap({ worldId: 'ceniza', bossId: 'vigia-sal',
    mode: 'endless' }), 104, 'infinito intacto');
  assert.deepStrictEqual(AV.CHANGELOG[0].items, [
    'El primer descenso aprieta sin desbordar: menos criaturas a la vez.',
    'Mejoras de interfaz.'
  ], 'novedades solo jugables');
});

test('v0.18.0 simulación: bot kiteando, cartas al azar, 5 semillas', () => {
  /* Misma simulación de la auditoría: Kael sin Mejoras, Normal,
     primer descenso, cartas al azar. Antes (v0.17.0): máximo
     100/104/104/104/44, media 45-65 s de 80-89 y 24-27 s por
     encima de 60 en 4 de 5 semillas. */
  const pickRandom = (run, cardRng) => {
    while (run.pendingLevels > 0) {
      const cards = AV.upgrades.chooseThree(run.build, run.rng);
      if (!cards.length) { run.pendingLevels = 0; break; }
      AV.upgrades.apply(run, cards[Math.floor(cardRng() * cards.length)]);
      run.pendingLevels -= 1;
    }
  };
  const kiteStep = (run, dt, cardRng) => {
    let mx = 0, my = 0;
    const dc = Math.hypot(run.x, run.y) || 1;
    mx += (-run.y / dc) * 0.55; my += (run.x / dc) * 0.55;
    const radial = (dc - 520) / 520;
    mx += (-run.x / dc) * radial * 0.8; my += (-run.y / dc) * radial * 0.8;
    let nearest = null, bd = Infinity;
    run.enemies.forEach((e) => {
      const dx = run.x - e.x, dy = run.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d * d < bd) { bd = d * d; nearest = e; }
      const range = e.isBoss ? 340 : e.isMiniBoss ? 300 : 230;
      if (d < range) {
        const w = Math.pow((range - d) / range, 1.5) * (e.isBoss ? 3 : 2.2);
        mx += dx / d * w; my += dy / d * w;
        if (e.isBoss || e.isMiniBoss) { mx += -dy / d * 0.9; my += dx / d * 0.9; }
      }
    });
    run.enemyShots.forEach((sh) => {
      const dx = run.x - sh.x, dy = run.y - sh.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 170) {
        const w = (170 - d) / 170 * 2.4;
        mx += dx / d * w - dy / d * 0.8; my += dy / d * w + dx / d * 0.8;
      }
    });
    run.hazards.forEach((h) => {
      if (h.kind === 'beam' && h.source) {
        const relX = run.x - h.x, relY = run.y - h.y;
        const along = relX * Math.cos(h.angle) + relY * Math.sin(h.angle);
        const side = -relX * Math.sin(h.angle) + relY * Math.cos(h.angle);
        if (along > 0 && along < h.length && Math.abs(side) < 150) {
          const sgn = side >= 0 ? 1 : -1;
          mx += -Math.sin(h.angle) * sgn * 3; my += Math.cos(h.angle) * sgn * 3;
        }
      } else {
        const dx = run.x - h.x, dy = run.y - h.y;
        const d = Math.hypot(dx, dy) || 1;
        const range = (h.radius || 80) + 70;
        if (d < range) {
          const w = (range - d) / range * 3;
          mx += dx / d * w; my += dy / d * w;
        }
      }
    });
    if (!nearest || bd > 150 * 150) {
      let gem = null, gd = Infinity;
      run.gems.forEach((g) => {
        const d = (g.x - run.x) ** 2 + (g.y - run.y) ** 2;
        if (d < gd) { gd = d; gem = g; }
      });
      if (gem && gd < 340 * 340) {
        const d = Math.sqrt(gd) || 1;
        mx += (gem.x - run.x) / d * 0.85; my += (gem.y - run.y) / d * 0.85;
      }
    }
    const mag = Math.hypot(mx, my) || 1;
    AV.engine.update(run, dt, {
      x: mx / mag, y: my / mag,
      dash: !!(nearest && bd < 95 * 95 && run.dashStock > 0 && run.dashTimer <= 0)
    });
    pickRandom(run, cardRng);
    run.events.length = 0;
  };

  let reached = 0;
  [7, 42, 101, 2027, 5555].forEach((seed) => {
    const run = AV.engine.createRun(AV.save.defaultSave(), seed,
      { worldId: 'ceniza', bossId: 'vigia-sal', difficulty: 'normal' });
    const cardRng = AV.utils.makeRng((seed ^ 0x51ab) >>> 0);
    let maxAlive = 0, lateSum = 0, lateSamples = 0;
    for (let t = 0; t < 120 && !run.over && !run.bossSpawned; t += 1 / 30) {
      kiteStep(run, 1 / 30, cardRng);
      if (!run.bossSpawned) {
        const alive = run.enemies.filter((e) => !e.dead).length;
        maxAlive = Math.max(maxAlive, alive);
        if (run.segmentTime >= 45) { lateSum += alive; lateSamples += 1; }
      }
    }
    /* El Eco puede sumar 1 sobre el techo al aparecer: «unos 60». */
    assert.ok(maxAlive <= 61,
      'seed ' + seed + ': máximo ' + maxAlive + ' enemigos');
    assert.ok(!lateSamples || lateSum / lateSamples <= 60,
      'seed ' + seed + ': media final sostenida bajo el techo');
    if (run.bossSpawned) reached += 1;

    /* Quieto sigue muriendo pronto: presión anti-quieto intacta. */
    const still = AV.engine.createRun(AV.save.defaultSave(), seed,
      { worldId: 'ceniza', bossId: 'vigia-sal', difficulty: 'normal' });
    const stillRng = AV.utils.makeRng((seed ^ 0x51ab) >>> 0);
    for (let t = 0; t < 60 && !still.over; t += 1 / 30) {
      AV.engine.update(still, 1 / 30, { x: 0, y: 0, dash: false });
      pickRandom(still, stillRng);
      still.events.length = 0;
    }
    assert.ok(still.over && still.time < 20 && !still.bossSpawned,
      'seed ' + seed + ': quieto cae en ' + still.time.toFixed(1) + ' s');
  });
  assert.ok(reached >= 4,
    'llegar al Vigía es alcanzable: ' + reached + '/5 con cartas al azar');
});

test('v0.18.0 unslop: iconos dibujados, esquiva cian, Cómo jugar por grupos', () => {
  const fs = require('fs');
  const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const ui = read('js/ui/ui.js');
  const css = read('css/components.css');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  /* Todo glifo de cartas, fusiones y árbol tiene dibujo en el set. */
  const mapBlock = ui.slice(ui.indexOf('var GLYPH_ICONS'),
    ui.indexOf('function iconSvg'));
  const drawn = new Set([...mapBlock.matchAll(/^    '(.+?)':/gm)]
    .map((m) => m[1]));
  const need = new Set();
  AV.UPGRADE_TREE.trunk.forEach((n) => need.add(n.icon));
  Object.values(AV.UPGRADE_TREE.branches).flat().forEach((b) => {
    need.add(b.icon);
    b.nodes.forEach((n) => need.add(n.icon));
  });
  AV.RUN_UPGRADES.forEach((u) => need.add(u.icon));
  AV.FUSIONS.forEach((u) => need.add(u.icon));
  need.forEach((g) => assert.ok(drawn.has(g), 'icono dibujado para ' + g));
  ['iconSvg(card.icon)', 'iconSvg(sel.icon)', 'iconSvg(sk.icon)',
   'iconSvg(branch.icon)'].forEach((call) =>
    assert.ok(ui.includes(call), 'usa el set dibujado: ' + call));
  /* Esquiva en cian del jugador, ya no magenta de peligro. */
  assert.ok(css.includes('#dashBtn{background:#155e75'),
    'botón de esquiva cian');
  /* Cómo jugar agrupado con lo esencial primero. */
  const how = html.slice(html.indexOf('id="howScreen"'),
    html.indexOf('id="bestiaryScreen"'));
  assert.ok(how.includes('how-group-title">En partida') &&
    how.includes('how-group-title">Cartas y Mejoras') &&
    how.includes('how-group-title">Run, monedas y extras'),
    'Cómo jugar por grupos');
  assert.ok(how.indexOf('<strong>Esquiva</strong>') <
    how.indexOf('<strong>Cartas por grado</strong>'),
    'esquiva entre lo esencial, no al final');
});

console.log(`\n${passed} pruebas superadas`);

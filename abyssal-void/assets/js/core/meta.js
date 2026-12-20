/* Metajuego v0.10.0–v0.12.0 — progresar y rejugar:
   - Aspectos por rama del árbol (solo visuales; sin rama = default y
     el menú Errantes siempre muestra el aspecto default).
   - Sinergias Errante + fusión: efecto extra real al conseguir la
     fusión con ese Errante.
   - Habilidades recomendadas por Errante (y ajuste por rama): solo
     guía visual ★, nunca fuerza la elección.
   - Código corto de build para compartir y ver en solo lectura.
   - Desafío semanal: misma semilla y modificadores toda la semana,
     récord local e hitos en esquirlas; modo aparte que no desbloquea
     dificultades ni sustituye la run completa.
   - Récords locales de run por dificultad y por Errante.
   - Maestría propia de cada Errante (v0.12.0): marcas por jugarlo,
     niveles Bronce/Plata/Oro/Vacío y recompensa única sin poder.
   Puro y testeable en Node (sin DOM). */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};

  /* ---------------- Aspectos por rama ----------------
     detail: dibujo extra que aplican renderer (canvas) y ui (SVG).
     color/color2 tiñen cuerpo y capa; aura tiñe el resplandor. */
  var ASPECTS = {
    'kael:luz': { name: 'Aspecto de Luz', detail: 'halo',
      color: '#fde68a', color2: '#b45309', aura: 'rgba(253,224,71,0.5)',
      desc: 'Luminoso, con halo dorado.' },
    'kael:vacio': { name: 'Aspecto del Vacío', detail: 'grietas',
      color: '#a78bfa', color2: '#1e1b4b', aura: 'rgba(124,58,237,0.5)',
      desc: 'Oscuro, con grietas violetas.' },
    'lyra:tormenta': { name: 'Aspecto de Tormenta', detail: 'rayos',
      color: '#7dd3fc', color2: '#1e3a8a', aura: 'rgba(56,189,248,0.55)',
      desc: 'Eléctrico, con arcos de rayo.' },
    'lyra:marea': { name: 'Aspecto de Marea', detail: 'olas',
      color: '#5eead4', color2: '#134e4a', aura: 'rgba(45,212,191,0.5)',
      desc: 'Acuoso, con olas y espuma.' },
    'bram:muralla': { name: 'Aspecto de Muralla', detail: 'piedra',
      color: '#fcd34d', color2: '#44403c', aura: 'rgba(245,158,11,0.45)',
      desc: 'Pétreo, con placas de piedra.' },
    'bram:ceniza': { name: 'Aspecto de Ceniza', detail: 'brasas',
      color: '#fdba74', color2: '#7c2d12', aura: 'rgba(251,146,60,0.55)',
      desc: 'Incandescente, con brasas vivas.' },
    'nyx:sombra': { name: 'Aspecto de Sombra', detail: 'sombra',
      color: '#f0abfc', color2: '#2e1065', aura: 'rgba(217,70,239,0.45)',
      desc: 'Sigiloso, con jirones de sombra.' },
    'nyx:hambre': { name: 'Aspecto del Hambre', detail: 'fauces',
      color: '#fda4af', color2: '#4c0519', aura: 'rgba(244,63,94,0.55)',
      desc: 'Voraz, con fauces alrededor.' },
    'orin:alquimia': { name: 'Aspecto de Alquimia', detail: 'frascos',
      color: '#6ee7b7', color2: '#064e3b', aura: 'rgba(52,211,153,0.5)',
      desc: 'Con frascos burbujeantes y humo verde.' },
    'orin:gravedad': { name: 'Aspecto de Gravedad', detail: 'anillos',
      color: '#a5b4fc', color2: '#312e81', aura: 'rgba(129,140,248,0.55)',
      desc: 'Con anillos que orbitan a su alrededor.' },
    'sela:raiz': { name: 'Aspecto de Raíz', detail: 'raices',
      color: '#bef264', color2: '#365314', aura: 'rgba(132,204,22,0.5)',
      desc: 'Con raíces vivas y hojas de espino.' },
    'sela:veneno': { name: 'Aspecto de Veneno', detail: 'esporas',
      color: '#a3e635', color2: '#1a2e05', aura: 'rgba(163,230,53,0.55)',
      desc: 'Con esporas brillantes y pétalos tóxicos.' },
    'iona:eclipse': { name: 'Aspecto del Eclipse', detail: 'eclipse',
      color: '#c4b5fd', color2: '#1e1b4b', aura: 'rgba(129,140,248,0.55)',
      desc: 'Con corona de eclipse y luna negra.' },
    'iona:alba': { name: 'Aspecto del Alba', detail: 'alba',
      color: '#fde68a', color2: '#92400e', aura: 'rgba(251,191,36,0.55)',
      desc: 'Dorado, con rayos de amanecer.' }
  };

  /* Auras cosméticas v0.11.0: una por Errante, con Fragmentos ◆.
     Sin poder: solo estela y resplandor en partida y en Mejoras.
     En el menú Errantes nunca se muestran (siempre default). */
  var AURAS = {
    kael: { id: 'aura-amanecer', name: 'Aura del Amanecer', price: 140,
      detail: 'aura-amanecer', color: '#fde68a', color2: '#f59e0b',
      desc: 'Estela dorada de amanecer. Solo cosmética.' },
    lyra: { id: 'aura-marea', name: 'Estela de Marea', price: 150,
      detail: 'aura-marea', color: '#5eead4', color2: '#0e7490',
      desc: 'Olas y espuma tras de ti. Solo cosmética.' },
    bram: { id: 'aura-brasas', name: 'Aura de Brasas', price: 160,
      detail: 'aura-brasas', color: '#fb923c', color2: '#7c2d12',
      desc: 'Brasas vivas a tu alrededor. Solo cosmética.' },
    nyx: { id: 'aura-lunar', name: 'Estela Lunar', price: 170,
      detail: 'aura-lunar', color: '#f0abfc', color2: '#701a75',
      desc: 'Jirones de luna y sombra. Solo cosmética.' },
    orin: { id: 'aura-alquimia', name: 'Aura Alquímica', price: 180,
      detail: 'aura-alquimia', color: '#6ee7b7', color2: '#065f46',
      desc: 'Burbujas y humo verde. Solo cosmética.' },
    sela: { id: 'aura-petalos', name: 'Aura de Pétalos', price: 190,
      detail: 'aura-petalos', color: '#fda4af', color2: '#365314',
      desc: 'Pétalos y espinas en órbita. Solo cosmética.' },
    iona: { id: 'aura-eclipse', name: 'Aura del Eclipse', price: 200,
      detail: 'aura-eclipse', color: '#c4b5fd', color2: '#1e1b4b',
      desc: 'Anillo de eclipse tras tus flechas. Solo cosmética.' }
  };

  function auraDef(characterId) {
    var aura = AURAS[characterId];
    if (!aura) return null;
    return { characterId: characterId, id: aura.id, name: aura.name,
      price: aura.price, detail: aura.detail, color: aura.color,
      color2: aura.color2, desc: aura.desc };
  }

  /* Aura equipada de un Errante según el guardado, o null. */
  function auraForSave(save, characterId) {
    characterId = characterId || (save && save.selectedCharacter) || 'kael';
    if (!save || !save.auras || !save.auras[characterId]) return null;
    if (!save.equippedAuras || !save.equippedAuras[characterId]) return null;
    return auraDef(characterId);
  }

  function branchDef(characterId, branchId) {
    if (!branchId) return null;
    var branches = AV.progress.treeBranches(characterId);
    for (var i = 0; i < branches.length; i++) {
      if (branches[i].id === branchId) return branches[i];
    }
    return null;
  }

  /* Aspecto de una rama concreta, o null sin rama (default). */
  function aspectFor(characterId, branchId) {
    if (!characterId || !branchId) return null;
    var aspect = ASPECTS[characterId + ':' + branchId];
    if (!aspect) return null;
    var branch = branchDef(characterId, branchId);
    return {
      characterId: characterId, branchId: branchId,
      branchName: branch ? branch.name : branchId,
      name: aspect.name, detail: aspect.detail,
      color: aspect.color, color2: aspect.color2, aura: aspect.aura,
      desc: aspect.desc
    };
  }

  /* Aspecto actual de un Errante según su árbol guardado. */
  function aspectForSave(save, characterId) {
    characterId = characterId || (save && save.selectedCharacter) || 'kael';
    var branchId = save ? AV.progress.chosenBranch(save, characterId) : null;
    return aspectFor(characterId, branchId);
  }

  /* ---------------- Recomendadas y sinergias ----------------
     5 habilidades base por Errante + 2 de ajuste por rama. Las
     fusiones recomendadas son justo las de sinergia de cada Errante. */
  var RECOMMENDED = {
    kael: { skills: ['filo', 'critico', 'corazon', 'regen', 'cadencia'],
      branches: { luz: ['filo', 'critico'], vacio: ['marea', 'corazon'] } },
    lyra: { skills: ['rayo', 'proyectil', 'cadencia', 'impulso', 'critico'],
      branches: { tormenta: ['rayo', 'critico'], marea: ['marea', 'botas'] } },
    bram: { skills: ['cuchillas', 'explosion', 'corazon', 'marea', 'drenaje'],
      branches: { muralla: ['corazon', 'marea'], ceniza: ['cuchillas', 'llama'] } },
    nyx: { skills: ['eco', 'furia', 'critico', 'cadencia', 'impulso'],
      branches: { sombra: ['critico', 'impulso'], hambre: ['furia', 'drenaje'] } },
    orin: { skills: ['explosion', 'iman', 'botas', 'llama', 'veneno'],
      branches: { alquimia: ['explosion', 'llama'], gravedad: ['gravedad', 'escarcha'] } },
    sela: { skills: ['veneno', 'gravedad', 'escarcha', 'corazon', 'llama'],
      branches: { raiz: ['corazon', 'gravedad'], veneno: ['veneno', 'llama'] } },
    iona: { skills: ['filo', 'critico', 'proyectil', 'cadencia', 'botas'],
      branches: { eclipse: ['critico', 'filo'], alba: ['cadencia', 'proyectil'] } }
  };

  /* Sinergias: efecto extra real, equilibrado y en una frase simple. */
  var SYNERGIES = {
    kael: [
      { fusion: 'juicio-vacio',
        desc: 'Sinergia de Kael: tus críticos contra Guardianes hieren un 25% más.',
        apply: function (s) { s.synergyJuicioKael = true; } },
      { fusion: 'corazon-eterno',
        desc: 'Sinergia de Kael: escudo que vuelve antes y +0,5 de regeneración.',
        apply: function (s) {
          s.shieldDelay = Math.min(s.shieldDelay, 2);
          s.shieldRate = Math.max(s.shieldRate, 20);
          s.regen += 0.5;
        } }
    ],
    lyra: [
      { fusion: 'tormenta-fragmentos',
        desc: 'Sinergia de Lyra: el rayo salta a +1 enemigo y pega un 25% más.',
        apply: function (s) { s.chain += 1; s.chainDamageMult *= 1.25; } },
      { fusion: 'danza-marea',
        desc: 'Sinergia de Lyra: esquivas un 15% más a menudo y disparas un 8% más rápido.',
        apply: function (s) { s.dashCdMult *= 0.85; s.fireRate *= 1.08; } }
    ],
    bram: [
      { fusion: 'coraza-voraz',
        desc: 'Sinergia de Bram: −6% de daño recibido y escudo +30.',
        apply: function (s, run) {
          s.armor = Math.min(0.6, (s.armor || 0) + 0.06);
          s.shieldMax += 30;
          run.shield = Math.min(s.shieldMax, (run.shield || 0) + 30);
        } },
      { fusion: 'corona-detonante',
        desc: 'Sinergia de Bram: cuchillas +30% de daño y explosiones +20%.',
        apply: function (s) {
          s.bladeDamageMult *= 1.3;
          s.blastPowerMult *= 1.2;
        } }
    ],
    nyx: [
      { fusion: 'eco-hambriento',
        desc: 'Sinergia de Nyx: ecos más frecuentes y fuertes, y +5% de crítico.',
        apply: function (s) {
          s.echoChance = Math.max(s.echoChance, 0.58);
          s.echoDamage = Math.max(s.echoDamage, 0.75);
          s.critChance += 0.05;
        } },
      { fusion: 'danza-marea',
        desc: 'Sinergia de Nyx: +1 carga de esquiva y +6% de velocidad.',
        apply: function (s, run) {
          s.dashCharges += 1;
          run.dashStock = (run.dashStock || 0) + 1;
          s.speed *= 1.06;
        } }
    ],
    orin: [
      { fusion: 'fiebre-vacio',
        desc: 'Sinergia de Orin: quemadura y veneno un 20% más fuertes.',
        apply: function (s) {
          s.burnPower *= 1.2;
          s.poisonPower *= 1.2;
        } },
      { fusion: 'horizonte-helado',
        desc: 'Sinergia de Orin: aura de frío mayor, más gravedad y +15% de imán.',
        apply: function (s) {
          s.frostRadius += 30;
          s.gravityForce += 40;
          s.magnet *= 1.15;
        } }
    ],
    sela: [
      { fusion: 'fiebre-vacio',
        desc: 'Sinergia de Sela: tus brotes queman y envenenan, y pegan un 20% más.',
        apply: function (s) {
          s.synergySelaFiebre = true;
          s.sproutDamageMult *= 1.2;
          s.poisonDamageMult *= 1.2;
        } },
      { fusion: 'horizonte-helado',
        desc: 'Sinergia de Sela: tus brotes ralentizan a los enemigos cercanos.',
        apply: function (s) {
          s.synergySelaHorizonte = true;
          s.sproutRange += 45;
          s.frostRadius += 25;
        } }
    ],
    iona: [
      { fusion: 'juicio-vacio',
        desc: 'Sinergia de Iona: tus críticos a enemigos marcados hieren mucho más.',
        apply: function (s) {
          s.synergyIonaJuicio = true;
          s.markCritBonus += 0.35;
          s.execute = Math.max(s.execute, 0.3);
        } },
      { fusion: 'tormenta-fragmentos',
        desc: 'Sinergia de Iona: el rayo salta a +1 enemigo y tu marca dura más.',
        apply: function (s) {
          s.synergyIonaTormenta = true;
          s.chain += 1;
          s.chainDamageMult *= 1.2;
          s.markDuration += 1.5;
        } }
    ]
  };

  function synergiesFor(characterId) {
    return (SYNERGIES[characterId] || []).slice();
  }

  function synergyFor(characterId, fusionId) {
    var list = SYNERGIES[characterId] || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].fusion === fusionId) return list[i];
    }
    return null;
  }

  /* Errantes que tienen sinergia con una fusión (para la guía). */
  function synergyCharacters(fusionId) {
    return AV.CHARACTERS.filter(function (c) {
      return !!synergyFor(c.id, fusionId);
    }).map(function (c) { return c.name; });
  }

  /* Aplica la sinergia si la fusión es de este Errante. Una sola vez
     por run, también al reanudar un checkpoint. */
  function applySynergy(run, fusionId) {
    if (!run || !run.character) return null;
    var synergy = synergyFor(run.character.id, fusionId);
    if (!synergy) return null;
    if (!run.synergiesApplied) run.synergiesApplied = {};
    if (run.synergiesApplied[fusionId]) return null;
    run.synergiesApplied[fusionId] = true;
    synergy.apply(run.stats, run);
    run.events.push('synergy');
    return synergy;
  }

  /* Recomendadas de un Errante, con el ajuste de su rama si la hay. */
  function recommendedFor(characterId, branchId) {
    var def = RECOMMENDED[characterId] || { skills: [], branches: {} };
    var skills = def.skills.slice();
    var branchSkills = (branchId && def.branches[branchId]) || [];
    branchSkills.forEach(function (id) {
      if (skills.indexOf(id) < 0) skills.push(id);
    });
    return {
      skills: skills,
      branchSkills: branchSkills.slice(),
      fusions: synergiesFor(characterId).map(function (s) { return s.fusion; })
    };
  }

  function isRecommended(characterId, branchId, id) {
    var rec = recommendedFor(characterId, branchId);
    return rec.skills.indexOf(id) >= 0 || rec.fusions.indexOf(id) >= 0;
  }

  /* ---------------- Código de build ----------------
     Corto y solo lectura: AV1-<Errante/rama/dificultad>-<entradas>-<control>.
     Cada entrada: índice base36 de la habilidad/fusión + nivel.
     Si hay cartas con grado, AV2 añade un dígito de grado por entrada
     (0 Normal, 1 Rara, 2 Épica, 3 Dorada). Pegarlo solo muestra la
     build; no concede nada. */
  var DIFF_CODES = { normal: '0', hard: '1', nightmare: '2', endless: '3', weekly: '4' };
  var DIFF_BY_CODE = { '0': 'normal', '1': 'hard', '2': 'nightmare', '3': 'endless', '4': 'weekly' };

  function buildEntries() {
    return AV.RUN_UPGRADES.map(function (u) { return u.id; })
      .concat(AV.FUSIONS.map(function (f) { return f.id; }))
      .concat(['botin']);
  }

  function checksum(text) {
    var sum = 0;
    for (var i = 0; i < text.length; i++) sum += text.charCodeAt(i) * (i + 3);
    return (sum % 36).toString(36);
  }

  function encodeBuild(info) {
    info = info || {};
    var character = AV.data.characterById(info.characterId) || AV.CHARACTERS[0];
    var charIdx = AV.CHARACTERS.indexOf(character);
    var branches = AV.progress.treeBranches(character.id);
    var branchIdx = 0;
    branches.forEach(function (b, i) {
      if (b.id === info.branchId) branchIdx = i + 1;
    });
    var diff = DIFF_CODES[info.difficulty] || '0';
    var ids = buildEntries();
    var gradeCodes = { rare: '1', epic: '2', golden: '3' };
    var hasGrades = Object.keys(info.buildGrades || {}).some(function (id) {
      return info.buildGrades[id] && info.buildGrades[id].mult > 1;
    });
    var entries = '';
    Object.keys(info.build || {}).forEach(function (id) {
      var idx = ids.indexOf(id);
      var level = Math.floor(info.build[id] || 0);
      if (idx < 0 || level <= 0) return;
      entries += idx.toString(36).toUpperCase() + Math.min(9, level);
      if (hasGrades) {
        var g = info.buildGrades[id];
        entries += g ? (gradeCodes[g.grade] || '0') : '0';
      }
    });
    var body = (hasGrades ? 'AV2-' : 'AV1-') + charIdx + branchIdx + diff +
      '-' + (entries || '0');
    return body + '-' + checksum(body);
  }

  function decodeBuild(code) {
    if (!code || typeof code !== 'string') return null;
    var clean = code.trim().toUpperCase().replace(/\s+/g, '');
    var parts = clean.split('-');
    if (parts.length !== 4 || (parts[0] !== 'AV1' && parts[0] !== 'AV2')) return null;
    var entrySize = parts[0] === 'AV2' ? 3 : 2;
    var body = parts.slice(0, 3).join('-');
    if (checksum(body) !== parts[3].toLowerCase()) return null;
    var head = parts[1];
    if (!/^[0-9][0-2][0-4]$/.test(head)) return null;
    var character = AV.CHARACTERS[Number(head[0])];
    if (!character) return null;
    var branchIdx = Number(head[1]);
    var branch = branchIdx > 0
      ? AV.progress.treeBranches(character.id)[branchIdx - 1] : null;
    if (branchIdx > 0 && !branch) return null;
    var ids = buildEntries();
    var build = {};
    var buildGrades = {};
    var gradeByCode = { '1': 'rare', '2': 'epic', '3': 'golden' };
    var raw = parts[2].toLowerCase();
    if (raw !== '0') {
      if (raw.length % entrySize !== 0) return null;
      for (var i = 0; i < raw.length; i += entrySize) {
        var idx = parseInt(raw[i], 36);
        var level = Number(raw[i + 1]);
        if (!(idx >= 0 && idx < ids.length) || !(level >= 1)) return null;
        var id = ids[idx];
        var max = AV.upgrades.fusionById(id) ? 1
          : id === 'botin' ? 9 : AV.upgrades.maxFor(id);
        build[id] = Math.min(max, Math.max(build[id] || 0, level));
        if (entrySize === 3 && gradeByCode[raw[i + 2]]) {
          var grade = AV.upgrades.gradeById(gradeByCode[raw[i + 2]]);
          buildGrades[id] = { grade: grade.id, name: grade.name,
            icon: grade.icon, mult: grade.mult, count: 1 };
        }
      }
    }
    return {
      characterId: character.id, characterName: character.name,
      branchId: branch ? branch.id : null,
      branchName: branch ? branch.name : null,
      difficulty: DIFF_BY_CODE[head[2]] || 'normal',
      build: build, buildGrades: buildGrades,
      fusions: AV.FUSIONS.filter(function (f) { return build[f.id]; })
        .map(function (f) { return f.id; })
    };
  }

  /* ---------------- Desafío semanal ---------------- */
  var WEEKLY_MODIFIERS = [
    { id: 'rapidos', name: 'Enemigos rápidos', icon: '➤',
      desc: 'Criaturas +18% de velocidad.',
      mods: { enemySpeedMult: 1.18 } },
    { id: 'duros', name: 'Piel dura', icon: '♜',
      desc: 'Criaturas +25% de vida.',
      mods: { enemyHpMult: 1.25 } },
    { id: 'elites', name: 'Corte de élites', icon: '★',
      desc: 'Élites casi el doble.',
      mods: { eliteEveryMult: 0.55 } },
    { id: 'luz-escasa', name: 'Luz escasa', icon: '♥',
      desc: 'Los corazones curan la mitad.',
      mods: { healMult: 0.5 } },
    { id: 'cartas', name: 'Cartas del Vacío', icon: '✦',
      desc: '+1 carta inicial y +1 cambio.',
      mods: { startingCards: 1, rerolls: 1 } },
    { id: 'botin', name: 'Botín generoso', icon: '✧',
      desc: '+50% de esquirlas ✧.',
      mods: { shardMult: 1.5 } },
    { id: 'furiosos', name: 'Ecos furiosos', icon: '☠',
      desc: 'Ecos +10% de vida y +15% de daño.',
      mods: { bossHpMult: 1.10, bossDamageMult: 1.15 } },
    { id: 'gemas', name: 'Gemas hambrientas', icon: '◎',
      desc: '-20% de XP, +30% de esquirlas ✧.',
      mods: { xpMult: 0.8, shardMult: 1.3 } }
  ];
  var WEEKLY_NAMES = ['Semana del Hambre', 'Semana de la Marea Negra',
    'Semana de las Brasas', 'Semana del Espejo Roto', 'Semana de la Raíz',
    'Semana del Eclipse', 'Semana de la Sal', 'Semana del Jardín'];
  /* Hitos semanales: total 630 ✧ una vez por semana en los 20
     descensos, un empujón sin superar a una run normal completa. */
  /* Fragmentos del semanal (v0.12.8): cada Eco da ◆ 20 la primera
     vez que cae esa semana (8 Ecos = ◆ 160); repetirlo esa semana
     da solo esquirlas. La semana siguiente se reinicia. */
  var WEEKLY_ECO_VOID = 20;
  var WEEKLY_MILESTONES = [
    { guardians: 4, shards: 30 },
    { guardians: 8, shards: 60 },
    { guardians: 12, shards: 110 },
    { guardians: 16, shards: 170 },
    { guardians: 20, shards: 260 }
  ];

  /* Clave ISO de semana (lunes a domingo), estable toda la semana. */
  function weekKeyFor(date) {
    var d = new Date(date ? date.getTime() : Date.now());
    d.setHours(12, 0, 0, 0);
    var day = (d.getDay() + 6) % 7; /* lunes = 0 */
    d.setDate(d.getDate() - day + 3); /* jueves de esta semana */
    var isoYear = d.getFullYear();
    var firstThursday = new Date(isoYear, 0, 4, 12);
    var firstDay = (firstThursday.getDay() + 6) % 7;
    firstThursday.setDate(firstThursday.getDate() - firstDay + 3);
    var week = 1 + Math.round((d - firstThursday) / (7 * 24 * 3600 * 1000));
    return isoYear + '-W' + (week < 10 ? '0' : '') + week;
  }

  function hashSeed(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function weeklyForKey(weekKey) {
    var seed = hashSeed('abyssal-void-' + weekKey);
    var rng = AV.utils.makeRng(seed);
    var pool = WEEKLY_MODIFIERS.slice();
    var modifiers = [];
    while (modifiers.length < 3 && pool.length) {
      modifiers.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    }
    /* Ecos del Vacío de la semana: los 8 en orden rotado por la
       semilla; el descenso i del desafío se enfrenta a ecos[i % 8],
       así que cada Eco sale dos o tres veces en los 20 descensos. */
    var ecoPool = (AV.WEEKLY_ECOS || []).map(function (eco) { return eco.id; });
    var ecos = [];
    while (ecoPool.length) {
      ecos.push(ecoPool.splice(Math.floor(rng() * ecoPool.length), 1)[0]);
    }
    return {
      weekKey: weekKey, seed: seed,
      name: WEEKLY_NAMES[seed % WEEKLY_NAMES.length],
      modifiers: modifiers,
      ecos: ecos,
      milestones: WEEKLY_MILESTONES.slice()
    };
  }

  function weeklyChallenge(date) {
    return weeklyForKey(weekKeyFor(date));
  }

  /* Modificadores combinados de la semana, con valores neutros. */
  function weeklyMods(challenge) {
    var out = { enemyHpMult: 1, enemySpeedMult: 1, eliteEveryMult: 1,
      healMult: 1, xpMult: 1, shardMult: 1, bossHpMult: 1,
      bossDamageMult: 1, startingCards: 0, rerolls: 0 };
    (challenge && challenge.modifiers || []).forEach(function (mod) {
      Object.keys(mod.mods || {}).forEach(function (key) {
        if (key === 'startingCards' || key === 'rerolls') out[key] += mod.mods[key];
        else out[key] *= mod.mods[key];
      });
    });
    return out;
  }

  /* Estado semanal guardado: si la semana cambió, récord e hitos se
     reinician (la recompensa de hitos es una vez por semana). */
  function weeklyState(save, challenge) {
    if (!save.weekly || save.weekly.weekKey !== challenge.weekKey) {
      save.weekly = { weekKey: challenge.weekKey, bestGuardians: 0,
        bestTime: 0, milestones: {}, voidClaimed: {}, runs: 0 };
    }
    if (!save.weekly.milestones) save.weekly.milestones = {};
    if (!save.weekly.voidClaimed) save.weekly.voidClaimed = {};
    return save.weekly;
  }

  /* Hitos recién alcanzados al llevar `guardians` Guardianes caídos.
     Marca y devuelve la recompensa total en esquirlas (una vez). */
  function claimWeeklyMilestones(save, challenge, guardians) {
    var state = weeklyState(save, challenge);
    var shards = 0, reached = [];
    WEEKLY_MILESTONES.forEach(function (m) {
      if (guardians >= m.guardians && !state.milestones[m.guardians]) {
        state.milestones[m.guardians] = true;
        shards += m.shards;
        reached.push(m.guardians);
      }
    });
    if (shards > 0) save.shards += shards;
    return { shards: shards, reached: reached };
  }

  /* ◆ que quedan por cobrar esta semana (sin tocar el guardado). */
  function weeklyVoidRemaining(save, challenge) {
    var total = WEEKLY_ECO_VOID * (AV.WEEKLY_ECOS || []).length;
    if (!save.weekly || save.weekly.weekKey !== challenge.weekKey ||
        !save.weekly.voidClaimed) return total;
    var claimed = 0;
    (AV.WEEKLY_ECOS || []).forEach(function (eco) {
      if (save.weekly.voidClaimed[eco.id]) claimed += 1;
    });
    return Math.max(0, total - claimed * WEEKLY_ECO_VOID);
  }

  /* Cobra los ◆ de un Eco: solo la primera vez esa semana. Queda
     marcado al momento, así que morir después no lo quita. */
  function claimWeeklyEcoVoid(save, challenge, ecoId) {
    var known = (AV.WEEKLY_ECOS || []).some(function (eco) {
      return eco.id === ecoId;
    });
    if (!known || !challenge) return 0;
    var state = weeklyState(save, challenge);
    if (state.voidClaimed[ecoId]) return 0;
    state.voidClaimed[ecoId] = true;
    save.voidFragments = (save.voidFragments || 0) + WEEKLY_ECO_VOID;
    if (save.stats) {
      save.stats.totalVoid = (save.stats.totalVoid || 0) + WEEKLY_ECO_VOID;
    }
    return WEEKLY_ECO_VOID;
  }

  function recordWeekly(save, challenge, guardians, time) {
    var state = weeklyState(save, challenge);
    var isRecord = guardians > state.bestGuardians ||
      (guardians === state.bestGuardians && guardians > 0 &&
        (state.bestTime === 0 || time < state.bestTime));
    if (guardians > state.bestGuardians) {
      state.bestGuardians = guardians;
      state.bestTime = time;
    } else if (isRecord) {
      state.bestTime = time;
    }
    return { isRecord: isRecord, bestGuardians: state.bestGuardians,
      bestTime: state.bestTime };
  }

  /* ---------------- Récords de run ---------------- */
  function emptyRunRecords() {
    return { byDifficulty: {}, byCharacter: {} };
  }

  function betterRecord(prev, guardians, time) {
    if (!prev) return guardians > 0;
    if (guardians !== prev.guardians) return guardians > prev.guardians;
    return guardians > 0 && time < prev.time;
  }

  /* Guarda el récord local de una run normal (no semanal ni infinito).
     Devuelve si es récord nuevo y la mejor marca de esa dificultad. */
  function recordRun(save, info) {
    if (!save.runRecords) save.runRecords = emptyRunRecords();
    var records = save.runRecords;
    if (!records.byDifficulty) records.byDifficulty = {};
    if (!records.byCharacter) records.byCharacter = {};
    var guardians = Math.max(0, Math.floor(info.guardians || 0));
    var time = Math.max(0, info.time || 0);
    var prevDiff = records.byDifficulty[info.difficulty] || null;
    var isRecord = betterRecord(prevDiff, guardians, time);
    if (isRecord || (!prevDiff && guardians > 0)) {
      records.byDifficulty[info.difficulty] = {
        guardians: guardians, time: time, characterId: info.characterId
      };
    }
    var prevChar = records.byCharacter[info.characterId] || null;
    if (betterRecord(prevChar, guardians, time) ||
        (!prevChar && guardians > 0)) {
      records.byCharacter[info.characterId] = {
        guardians: guardians, time: time, difficulty: info.difficulty
      };
    }
    var best = records.byDifficulty[info.difficulty] || null;
    return { isRecord: isRecord,
      bestGuardians: best ? best.guardians : guardians,
      bestTime: best ? best.time : time };
  }


  /* ---------------- Maestría por Errante (v0.12.0) ----------------
     Marcas por jugar a cada Errante: Guardianes, Ecos, fusiones,
     runs completadas y dificultades completadas. Niveles Bronce /
     Plata / Oro / Vacío con recompensa única (esquirlas/fragmentos y
     título en Vacío), sin poder: nunca rompe el equilibrio. */
  var MASTERY_TIERS = [
    { id: 'none', name: 'Sin maestría', icon: '◇', points: 0, color: '#94a3b8',
      reward: null },
    { id: 'bronce', name: 'Bronce', icon: '◆', points: 12, color: '#d97706',
      reward: { shards: 60, voidFragments: 0 } },
    { id: 'plata', name: 'Plata', icon: '◆', points: 36, color: '#cbd5e1',
      reward: { shards: 140, voidFragments: 8 } },
    { id: 'oro', name: 'Oro', icon: '★', points: 80, color: '#fbbf24',
      reward: { shards: 300, voidFragments: 20 } },
    { id: 'vacio', name: 'Vacío', icon: '◉', points: 150, color: '#c084fc',
      reward: { shards: 550, voidFragments: 40, title: 'Maestro del Vacío' } }
  ];

  function emptyMasteryEntry() {
    return { guardians: 0, miniBosses: 0, fusions: 0, runsCompleted: 0,
      difficulties: {}, claimed: {} };
  }
  function emptyMastery() {
    var out = {};
    AV.CHARACTERS.forEach(function (c) { out[c.id] = emptyMasteryEntry(); });
    return out;
  }
  function masteryEntry(save, characterId) {
    if (!save.mastery || typeof save.mastery !== 'object') {
      save.mastery = emptyMastery();
    }
    if (!save.mastery[characterId]) {
      save.mastery[characterId] = emptyMasteryEntry();
    }
    var entry = save.mastery[characterId];
    if (!entry.difficulties) entry.difficulties = {};
    if (!entry.claimed) entry.claimed = {};
    return entry;
  }
  function masteryPoints(entry) {
    return (entry.guardians || 0) * 2 + (entry.miniBosses || 0) +
      (entry.fusions || 0) * 3 + (entry.runsCompleted || 0) * 12 +
      (entry.difficulties.hard ? 8 : 0) +
      (entry.difficulties.nightmare ? 14 : 0);
  }
  function masteryTierFor(points) {
    var tier = MASTERY_TIERS[0], next = null;
    MASTERY_TIERS.forEach(function (t, i) {
      if (points >= t.points) {
        tier = t;
        next = MASTERY_TIERS[i + 1] || null;
      }
    });
    return { tier: tier, next: next };
  }
  function masteryState(save, characterId) {
    characterId = characterId || (save && save.selectedCharacter) || 'kael';
    var character = AV.data.characterById(characterId) || AV.CHARACTERS[0];
    var entry = masteryEntry(save, character.id);
    var points = masteryPoints(entry);
    var found = masteryTierFor(points);
    var tier = found.tier, next = found.next;
    var span = next ? next.points - tier.points : 1;
    var progress = next
      ? Math.max(0, Math.min(1, (points - tier.points) / span)) : 1;
    var diffNames = { normal: 'Normal', hard: 'Difícil', nightmare: 'Pesadilla' };
    return {
      characterId: character.id, characterName: character.name,
      guardians: entry.guardians || 0,
      miniBosses: entry.miniBosses || 0,
      fusions: entry.fusions || 0,
      runsCompleted: entry.runsCompleted || 0,
      difficulties: Object.keys(diffNames).filter(function (d) {
        return entry.difficulties[d];
      }).map(function (d) { return diffNames[d]; }),
      points: points, tier: tier, next: next, progress: progress,
      pointsToNext: next ? Math.max(0, next.points - points) : 0,
      title: tier.id === 'vacio' ? 'Maestro del Vacío' : null,
      claimed: Object.assign({}, entry.claimed),
      marks: [
        { id: 'guardians', icon: '☠', label: 'Guardianes caídos',
          value: entry.guardians || 0, pointsEach: 2 },
        { id: 'miniBosses', icon: '◆', label: 'Ecos derrotados',
          value: entry.miniBosses || 0, pointsEach: 1 },
        { id: 'fusions', icon: '✦', label: 'Fusiones logradas',
          value: entry.fusions || 0, pointsEach: 3 },
        { id: 'runsCompleted', icon: '▼', label: 'Runs completadas (20/20)',
          value: entry.runsCompleted || 0, pointsEach: 12 },
        { id: 'difficulties', icon: '♛', label: 'Dificultades completadas',
          value: Object.keys(diffNames).filter(function (d) {
            return entry.difficulties[d];
          }).length,
          detail: Object.keys(diffNames).filter(function (d) {
            return entry.difficulties[d];
          }).map(function (d) { return diffNames[d]; }).join(' · ') || 'Ninguna aún',
          pointsEach: null }
      ]
    };
  }
  /* Cobra recompensas de maestría alcanzadas y aún no cobradas.
     Cada nivel paga una sola vez por Errante, aunque se recalcule. */
  function claimMasteryRewards(save, characterId) {
    var state = masteryState(save, characterId);
    var entry = masteryEntry(save, state.characterId);
    var unlocked = [], shards = 0, voidFragments = 0;
    MASTERY_TIERS.forEach(function (tier) {
      if (!tier.reward || state.points < tier.points) return;
      if (entry.claimed[tier.id]) return;
      entry.claimed[tier.id] = true;
      shards += tier.reward.shards || 0;
      voidFragments += tier.reward.voidFragments || 0;
      unlocked.push({ tier: tier.id, name: tier.name, icon: tier.icon,
        shards: tier.reward.shards || 0,
        voidFragments: tier.reward.voidFragments || 0,
        title: tier.reward.title || null });
    });
    if (shards > 0) save.shards = (save.shards || 0) + shards;
    if (voidFragments > 0) {
      save.voidFragments = (save.voidFragments || 0) + voidFragments;
    }
    return { unlocked: unlocked, shards: shards,
      voidFragments: voidFragments, state: masteryState(save, state.characterId) };
  }
  /* Registra una marca de maestría y cobra lo que desbloquee.
     event: guardian | miniboss | fusion | runCompleted (+difficulty). */
  function recordMastery(save, characterId, event, options) {
    options = options || {};
    var entry = masteryEntry(save, characterId);
    var amount = Math.max(1, Math.floor(options.amount || 1));
    if (event === 'guardian') entry.guardians = (entry.guardians || 0) + amount;
    else if (event === 'miniboss') entry.miniBosses = (entry.miniBosses || 0) + amount;
    else if (event === 'fusion') entry.fusions = (entry.fusions || 0) + amount;
    else if (event === 'runCompleted') {
      entry.runsCompleted = (entry.runsCompleted || 0) + amount;
      if (options.difficulty) entry.difficulties[options.difficulty] = true;
    }
    return claimMasteryRewards(save, characterId);
  }

  /* ---------------- Logros (v0.15.0) ----------------
     Cada logro: nombre, qué hay que hacer en una frase y recompensa en
     esquirlas una sola vez al conseguirlo. El progreso se calcula desde
     el guardado (retroactivo: lo ya hecho cuenta al abrir el juego).
     metric/target: la marca que se mide y su objetivo. */
  var ACHIEVEMENTS = [
    { id: 'primer-guardian', icon: '☠', metric: 'guardians', target: 1, reward: 40,
      name: 'Primera luz', desc: 'Derrota a tu primer Guardián.' },
    { id: 'costa-conquistada', icon: '♜', metric: 'guardians', target: 4, reward: 80,
      name: 'Costa conquistada', desc: 'Derrota a 4 Guardianes distintos.' },
    { id: 'media-bajada', icon: '▼', metric: 'guardians', target: 8, reward: 120,
      name: 'Media bajada', desc: 'Derrota a 8 Guardianes distintos.' },
    { id: 'sin-miedo', icon: '⚔', metric: 'guardians', target: 12, reward: 180,
      name: 'Sin miedo a la fragua', desc: 'Derrota a 12 Guardianes distintos.' },
    { id: 'forja-apagada', icon: '⚒', metric: 'guardians', target: 16, reward: 260,
      name: 'La fragua se apaga', desc: 'Derrota a 16 Guardianes distintos.' },
    { id: 'todos-guardianes', icon: '♛', metric: 'guardians', target: 20, reward: 450,
      name: 'Los 20 Guardianes', desc: 'Derrota a los 20 Guardianes.' },
    { id: 'primera-reliquia', icon: '♛', metric: 'relics', target: 1, reward: 60,
      name: 'Primera reliquia', desc: 'Recupera tu primera reliquia.' },
    { id: 'cinco-reliquias', icon: '✦', metric: 'relics', target: 5, reward: 350,
      name: 'Las cinco reliquias', desc: 'Recupera las 5 reliquias.' },
    { id: 'primer-eco-hundido', icon: '◆', metric: 'sunkEcos', target: 1, reward: 50,
      name: 'Eco a mitad de camino', desc: 'Derrota a tu primer Eco Hundido.' },
    { id: 'diez-ecos-hundidos', icon: '◆', metric: 'sunkEcos', target: 10, reward: 160,
      name: 'Cazador de ecos', desc: 'Derrota a 10 Ecos Hundidos distintos.' },
    { id: 'todos-ecos-hundidos', icon: '◉', metric: 'sunkEcos', target: 20, reward: 400,
      name: 'Ningún eco queda', desc: 'Derrota a los 20 Ecos Hundidos.' },
    { id: 'primer-eco-vacio', icon: '☾', metric: 'voidEcos', target: 1, reward: 60,
      name: 'Eco del Vacío', desc: 'Derrota a un Eco en el Desafío semanal.' },
    { id: 'todos-ecos-vacio', icon: '☾', metric: 'voidEcos', target: 8, reward: 300,
      name: 'La semana entera', desc: 'Derrota a los 8 Ecos del Vacío.' },
    { id: 'semanal-ocho', icon: '☾', metric: 'weeklyBest', target: 8, reward: 120,
      name: 'Semana fuerte', desc: 'Llega a 8 Ecos en un Desafío semanal.' },
    { id: 'semanal-completo', icon: '★', metric: 'weeklyBest', target: 20, reward: 500,
      name: 'Desafío completado', desc: 'Completa los 20 Ecos del Desafío semanal.' },
    { id: 'primera-fusion', icon: '✦', metric: 'fusions', target: 1, reward: 60,
      name: 'Primera fusión', desc: 'Consigue tu primera fusión de habilidades.' },
    { id: 'quince-fusiones', icon: '✦', metric: 'fusions', target: 15, reward: 200,
      name: 'Alquimista de cartas', desc: 'Consigue 15 fusiones en total.' },
    { id: 'cuarenta-fusiones', icon: '★', metric: 'fusions', target: 40, reward: 400,
      name: 'Maestro de fusiones', desc: 'Consigue 40 fusiones en total.' },
    { id: 'run-normal', icon: '▼', metric: 'difficulty', target: 1, reward: 250,
      name: 'Descenso completo', desc: 'Completa la run entera en Normal.' },
    { id: 'run-dificil', icon: '⚔', metric: 'difficulty', target: 2, reward: 450,
      name: 'Sin respiro', desc: 'Completa la run entera en Difícil.' },
    { id: 'run-pesadilla', icon: '☠', metric: 'difficulty', target: 3, reward: 800,
      name: 'Pesadilla dominada', desc: 'Completa la run entera en Pesadilla.' },
    { id: 'bestiario-20', icon: '☠', metric: 'bestiary', target: 20, reward: 100,
      name: 'Ojo curioso', desc: 'Descubre 20 fichas del Bestiario.' },
    { id: 'bestiario-45', icon: '☠', metric: 'bestiary', target: 45, reward: 250,
      name: 'Cronista del Vacío', desc: 'Descubre 45 fichas del Bestiario.' },
    { id: 'bestiario-completo', icon: '♛', metric: 'bestiary', target: 69, reward: 600,
      name: 'Bestiario completo', desc: 'Descubre las 69 fichas del Bestiario.' },
    { id: 'cuatro-errantes', icon: '◉', metric: 'characters', target: 4, reward: 120,
      name: 'Compañía', desc: 'Despierta a 4 Errantes.' },
    { id: 'siete-errantes', icon: '◉', metric: 'characters', target: 7, reward: 350,
      name: 'Los siete Errantes', desc: 'Despierta a los 7 Errantes.' },
    { id: 'primera-aura', icon: '✧', metric: 'auras', target: 1, reward: 80,
      name: 'Luz propia', desc: 'Compra tu primera aura cosmética.' },
    { id: 'diez-runs', icon: '▼', metric: 'runs', target: 10, reward: 100,
      name: 'Constancia', desc: 'Termina 10 descensos.' },
    { id: 'treinta-runs', icon: '▼', metric: 'runs', target: 30, reward: 250,
      name: 'El descenso es casa', desc: 'Termina 30 descensos.' },
    { id: 'cinco-mil-bajas', icon: '☠', metric: 'kills', target: 5000, reward: 150,
      name: 'Marea rota', desc: 'Derrota a 5.000 enemigos en total.' },
    { id: 'veinte-mil-bajas', icon: '☠', metric: 'kills', target: 20000, reward: 400,
      name: 'El hambre retrocede', desc: 'Derrota a 20.000 enemigos en total.' },
    { id: 'cincuenta-guardianes', icon: '♜', metric: 'bossKills', target: 50, reward: 300,
      name: 'Veterano del descenso', desc: 'Derrota Guardianes 50 veces en total.' }
  ];

  /* Marcas actuales del guardado para medir los Logros. Todo sale de
     datos ya guardados: por eso los Logros son retroactivos. */
  function achievementMetrics(save) {
    var guardians = 0;
    AV.WORLDS.forEach(function (w) {
      w.bosses.forEach(function (b) {
        if (save.defeatedBosses && save.defeatedBosses[b.id]) guardians += 1;
      });
    });
    var sunk = 0, voidEcos = 0;
    (AV.SUNK_ECOS || []).forEach(function (eco) {
      if (save.bestiary && save.bestiary[eco.id]) sunk += 1;
    });
    (AV.WEEKLY_ECOS || []).forEach(function (eco) {
      if (save.bestiary && save.bestiary[eco.id]) voidEcos += 1;
    });
    var fusions = 0;
    AV.CHARACTERS.forEach(function (c) {
      var entry = save.mastery && save.mastery[c.id];
      if (entry) fusions += entry.fusions || 0;
    });
    var completions = save.runCompletions || {};
    var weeklyBest = 0;
    if (save.weekly) {
      weeklyBest = save.weekly.bestGuardians || 0;
      if (save.weekly.milestones) {
        Object.keys(save.weekly.milestones).forEach(function (g) {
          if (save.weekly.milestones[g]) {
            weeklyBest = Math.max(weeklyBest, Number(g) || 0);
          }
        });
      }
    }
    return {
      guardians: guardians,
      relics: AV.RELICS.filter(function (r) {
        return save.relics && save.relics[r.id];
      }).length,
      sunkEcos: sunk,
      voidEcos: voidEcos,
      weeklyBest: weeklyBest,
      fusions: fusions,
      difficulty: completions.nightmare ? 3
        : completions.hard ? 2 : completions.normal ? 1 : 0,
      bestiary: AV.progress.bestiaryCount(save),
      characters: AV.CHARACTERS.filter(function (c) {
        return save.characters && save.characters[c.id];
      }).length,
      auras: AV.CHARACTERS.filter(function (c) {
        return save.auras && save.auras[c.id];
      }).length,
      runs: (save.stats && save.stats.runs) || 0,
      kills: (save.stats && save.stats.totalKills) || 0,
      bossKills: (save.stats && save.stats.bosses) || 0
    };
  }

  /* Estado de cada logro para la sección Logros: progreso x/y,
     conseguido o no, y recompensa. No cobra nada. */
  function achievementState(save) {
    var metrics = achievementMetrics(save);
    var claimed = save.achievements || {};
    var list = ACHIEVEMENTS.map(function (def) {
      var value = Math.min(def.target, metrics[def.metric] || 0);
      var done = !!claimed[def.id] || value >= def.target;
      return { id: def.id, icon: def.icon, name: def.name, desc: def.desc,
        reward: def.reward, value: value, target: def.target, done: done };
    });
    return { list: list,
      done: list.filter(function (a) { return a.done; }).length,
      total: list.length };
  }

  /* Cobra los Logros recién conseguidos (una sola vez cada uno) y
     devuelve cuáles y cuántas esquirlas entraron. */
  function claimAchievements(save) {
    if (!save.achievements || typeof save.achievements !== 'object') {
      save.achievements = {};
    }
    var metrics = achievementMetrics(save);
    var unlocked = [], shards = 0;
    ACHIEVEMENTS.forEach(function (def) {
      if (save.achievements[def.id]) return;
      if ((metrics[def.metric] || 0) < def.target) return;
      save.achievements[def.id] = true;
      shards += def.reward;
      unlocked.push({ id: def.id, icon: def.icon, name: def.name,
        reward: def.reward });
    });
    if (shards > 0) save.shards = (save.shards || 0) + shards;
    return { unlocked: unlocked, shards: shards };
  }

  AV.meta = {
    ASPECTS: ASPECTS, aspectFor: aspectFor, aspectForSave: aspectForSave,
    AURAS: AURAS, auraDef: auraDef, auraForSave: auraForSave,
    branchDef: branchDef,
    RECOMMENDED: RECOMMENDED, SYNERGIES: SYNERGIES,
    synergiesFor: synergiesFor, synergyFor: synergyFor,
    synergyCharacters: synergyCharacters, applySynergy: applySynergy,
    recommendedFor: recommendedFor, isRecommended: isRecommended,
    encodeBuild: encodeBuild, decodeBuild: decodeBuild,
    WEEKLY_MODIFIERS: WEEKLY_MODIFIERS, WEEKLY_MILESTONES: WEEKLY_MILESTONES,
    WEEKLY_ECO_VOID: WEEKLY_ECO_VOID,
    weekKeyFor: weekKeyFor, weeklyForKey: weeklyForKey,
    weeklyChallenge: weeklyChallenge, weeklyMods: weeklyMods,
    weeklyState: weeklyState, claimWeeklyMilestones: claimWeeklyMilestones,
    weeklyVoidRemaining: weeklyVoidRemaining,
    claimWeeklyEcoVoid: claimWeeklyEcoVoid,
    recordWeekly: recordWeekly,
    emptyRunRecords: emptyRunRecords, recordRun: recordRun,
    MASTERY_TIERS: MASTERY_TIERS, emptyMastery: emptyMastery,
    emptyMasteryEntry: emptyMasteryEntry, masteryState: masteryState,
    masteryPoints: masteryPoints, claimMasteryRewards: claimMasteryRewards,
    recordMastery: recordMastery,
    ACHIEVEMENTS: ACHIEVEMENTS, achievementMetrics: achievementMetrics,
    achievementState: achievementState, claimAchievements: claimAchievements
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AV;
})(typeof window !== 'undefined' ? window : globalThis);

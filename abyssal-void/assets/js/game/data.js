/* Abyssal Void — datos del juego: mundos, jefes, personajes, reliquias y lore.
   Solo datos (sin lógica): el motor combina los patrones de jefe declarados aquí.
   Patrones disponibles: charge, radial, spiral, summon, teleport, pools,
   shards, shield, gravity, slow, twin. Cada Guardián suma además un
   ataque firma propio (signature), solo visible dentro de la pelea. */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};

  /* ---------------- Reliquias (una por mundo, permanentes) ---------------- */
  AV.RELICS = [
    { id: 'corazon-ceniza', icon: '♥', name: 'Corazón de Ceniza', worldId: 'ceniza',
      desc: '+20 de vida máxima y regeneración leve (+0,35/s), para siempre.' },
    { id: 'semilla-eterna', icon: '❀', name: 'Semilla Eterna', worldId: 'jardin',
      desc: 'Regeneración mayor (+0,8/s). Esquivar te cura 4 y limpia la ralentización.' },
    { id: 'prisma-vacio', icon: '◇', name: 'Prisma del Vacío', worldId: 'cristal',
      desc: '+8% de probabilidad de crítico y +50% de daño crítico, para siempre.' },
    { id: 'yunque-eterno', icon: '⚒', name: 'Yunque Eterno', worldId: 'forja',
      desc: '+12% de daño contra Guardianes y Ecos, y +10 de vida máxima, para siempre.' },
    { id: 'corona-hueca', icon: '♛', name: 'Corona Hueca', worldId: 'corazon',
      desc: '+10% a daño, velocidad, vida e imán, y una carga extra de esquiva.' }
  ];

  /* ---------------- Personajes (Errantes) ----------------
     stats: valores que sustituyen a BASE_STATS antes de mejoras y reliquias. */
  AV.CHARACTERS = [
    { id: 'kael', name: 'Kael', title: 'el Errante', price: 0, color: '#22d3ee', color2: '#6d28d9',
      passive: 'Equilibrado, sin puntos débiles. Ideal para aprender.',
      stats: { maxHp: 115, speed: 228, damage: 18 } },
    { id: 'lyra', name: 'Lyra', title: 'Bruja de Marea', price: 60, color: '#38bdf8', color2: '#0e7490',
      passive: 'Empieza con Rayo en cadena. Poca vida, mucha cadencia.',
      stats: { maxHp: 86, speed: 238, damage: 15, fireRate: 2.7, critChance: 0.08, chain: 1 } },
    { id: 'bram', name: 'Bram', title: 'Guardián de Ceniza', price: 120, color: '#fbbf24', color2: '#b45309',
      passive: 'Empieza con Cuchilla orbital. Tanque lento con regeneración.',
      stats: { maxHp: 168, speed: 196, damage: 19, fireRate: 2.1, regen: 0.35, blades: 1 } },
    { id: 'nyx', name: 'Nyx', title: 'la Sombra', price: 220, color: '#e879f9', color2: '#701a75',
      passive: 'Críticos 22% (×2,5) y esquiva casi sin enfriamiento.',
      stats: { maxHp: 92, speed: 268, damage: 13, fireRate: 2.6, critChance: 0.22, critMult: 2.5, dashCdMult: 0.62 } },
    { id: 'orin', name: 'Orin', title: 'Alquimista del Vacío', price: 340, color: '#34d399', color2: '#065f46',
      passive: 'Empieza con Explosión abisal e imán enorme.',
      stats: { maxHp: 102, speed: 220, damage: 16, fireRate: 2.2, magnet: 245, blast: 1 } },
    { id: 'sela', name: 'Sela', title: 'Tejedora de Espinas', price: 480, color: '#a3e635', color2: '#365314',
      passive: 'Invoca brotes espinosos que disparan y envenenan. Control y veneno.',
      stats: { maxHp: 98, speed: 214, damage: 13, fireRate: 2.0, magnet: 150,
        sproutMax: 2, poisonPower: 0.05, poisonMaxStacks: 3 } },
    { id: 'iona', name: 'Iona', title: 'Arquera del Eclipse', price: 650, color: '#facc15', color2: '#1e1b4b',
      passive: 'Flechas largas que perforan y marcan: lo marcado recibe más daño.',
      stats: { maxHp: 94, speed: 242, damage: 24, fireRate: 1.55, critChance: 0.12,
        pierce: 1, projSpeedMult: 1.35, projLifeMult: 1.45,
        markPower: 0.14, markDuration: 4 } }
  ];

  /* ---------------- Mundos y jefes ----------------
     Cada jefe es un «Descenso»: waveSeconds de oleadas y entra el Guardián.
     reward: Fragmentos del Vacío base en Normal en la primera victoria
     (Difícil +75%, Pesadilla +125%; repetidas, un tercio). */
  AV.WORLDS = [
    {
      id: 'ceniza', name: 'Costa de Ceniza', subtitle: 'Donde el mar se apagó',
      desc: 'La orilla de un mundo que se quemó y luego se ahogó. Aquí aprendes a descender.',
      hazard: 'none', relicId: 'corazon-ceniza',
      scale: { hp: 1, damage: 1, speed: 1, spawn: 1, xp: 1 },
      palette: { bg1: '#1b1233', bg2: '#0e0a26', bg3: '#05040f', grid: 'rgba(251,146,60,0.10)',
        border: '#f59e0b', borderSoft: 'rgba(244,114,182,0.30)', accent: '#fb923c',
        enemy: { chaser: '#f472b6', fast: '#fb923c', shooter: '#a78bfa', tank: '#f43f5e' } },
      bosses: [
        { id: 'vigia-sal', signature: 'faro-sal', name: 'Vigía de Sal', title: 'el Faro Muerto', shape: 'triangle',
          desc: 'Rayo de faro que barre y púas de sal', patterns: ['charge'], waveSeconds: 65,
          hp: 952, speed: 74, damage: 14, radius: 46, color: '#fbbf24', reward: 8 },
        { id: 'capitan-ahogado', signature: 'ancla-tripulacion', name: 'Capitán Ahogado', title: 'Señor de los Náufragos', shape: 'crown',
          desc: 'Ancla con cadena y tripulación invocada', patterns: ['summon', 'radial'], summonType: 'fast',
          waveSeconds: 70, hp: 1139, speed: 70, damage: 15, radius: 50, color: '#38bdf8', reward: 10 },
        { id: 'leviatan-menor', signature: 'mordida-olas', name: 'Leviatán Menor', title: 'Boca de la Marea', shape: 'orb',
          desc: 'Mordidas, embestidas y olas', patterns: ['spiral'], spiralArms: 2,
          waveSeconds: 75, hp: 1343, speed: 66, damage: 16, radius: 54, color: '#2dd4bf', reward: 12 },
        { id: 'devorador-abisal', signature: 'succion-anillos', name: 'Devorador Abisal', title: 'Soberano de la Ceniza', shape: 'orb', final: true,
          desc: 'Succión de fauces y anillos del Vacío', patterns: ['charge', 'radial', 'summon'], summonType: 'fast',
          waveSeconds: 80, hp: 1768, speed: 78, damage: 18, radius: 58, color: '#e11d48', reward: 25 }
      ]
    },
    {
      id: 'jardin', name: 'Jardín Ahogado', subtitle: 'Lo que crece bajo el agua negra',
      desc: 'Un jardín real hundido en veneno dulce. Las esporas flotan y el suelo respira.',
      hazard: 'poison', relicId: 'semilla-eterna',
      scale: { hp: 1.35, damage: 1.16, speed: 1.06, spawn: 0.92, xp: 1.3 },
      palette: { bg1: '#07332a', bg2: '#04211b', bg3: '#020d0b', grid: 'rgba(52,211,153,0.11)',
        border: '#10b981', borderSoft: 'rgba(163,230,53,0.28)', accent: '#34d399',
        enemy: { chaser: '#34d399', fast: '#bef264', shooter: '#f0abfc', tank: '#16a34a' } },
      bosses: [
        { id: 'pastor-esporas', signature: 'nubes-esporas', name: 'Pastor de Esporas', title: 'Sembrador del Sueño', shape: 'ring',
          desc: 'Nubes de esporas y setas invocadas', patterns: ['pools', 'summon'], summonType: 'chaser',
          waveSeconds: 65, hp: 2204, speed: 68, damage: 17, radius: 50, color: '#a3e635', reward: 14 },
        { id: 'ciervo-raices', signature: 'raices-cuernos', name: 'Ciervo de Raíces', title: 'Astas del Bosque Hundido', shape: 'crown',
          desc: 'Líneas de raíces y carga de cuernos', patterns: ['charge', 'slow'], chargeSpeed: 500, chargeCd: 3.4,
          waveSeconds: 70, hp: 2546, speed: 88, damage: 18, radius: 48, color: '#65a30d', reward: 17 },
        { id: 'viuda-loto', signature: 'petalos-arannas', name: 'Viuda del Loto', title: 'Novia del Agua Negra', shape: 'diamond',
          desc: 'Cuchillas de pétalo y arañitas', patterns: ['teleport', 'radial'], radialCount: 14,
          waveSeconds: 75, hp: 2926, speed: 76, damage: 19, radius: 48, color: '#f472b6', reward: 20 },
        { id: 'madre-raices', signature: 'muros-semillas', name: 'Madre de Raíces', title: 'Soberana del Jardín', shape: 'ring', final: true,
          desc: 'Muros de raíces y semillas bomba', patterns: ['pools', 'summon', 'spiral'], summonType: 'fast', spiralArms: 2,
          waveSeconds: 80, hp: 3781, speed: 62, damage: 21, radius: 62, color: '#059669', reward: 40 }
      ]
    },
    {
      id: 'cristal', name: 'Ciudad de Cristal', subtitle: 'Cada calle, un espejo roto',
      desc: 'Una ciudad que se miró a sí misma hasta romperse. Sus fragmentos aún cortan.',
      hazard: 'shards', relicId: 'prisma-vacio',
      scale: { hp: 1.8, damage: 1.34, speed: 1.11, spawn: 0.86, xp: 1.55 },
      palette: { bg1: '#0d2450', bg2: '#081632', bg3: '#030812', grid: 'rgba(103,232,249,0.12)',
        border: '#38bdf8', borderSoft: 'rgba(129,140,248,0.32)', accent: '#67e8f9',
        enemy: { chaser: '#38bdf8', fast: '#e0f2fe', shooter: '#818cf8', tank: '#2563eb' } },
      bosses: [
        { id: 'centinela-prisma', signature: 'rayos-refractados', name: 'Centinela Prisma', title: 'Ojo de la Ciudad', shape: 'diamond',
          desc: 'Rayos refractados y esquirlas espejo', patterns: ['shield', 'radial'], radialCount: 12,
          waveSeconds: 65, hp: 5152, speed: 66, damage: 20, radius: 52, color: '#67e8f9', reward: 22 },
        { id: 'duelista-espejo', signature: 'clon-tajos', name: 'Duelista Espejo', title: 'Tu Reflejo Armado', shape: 'triangle',
          desc: 'Clon espejo y tajos con dash', patterns: ['teleport', 'charge'], chargeSpeed: 560, chargeCd: 2.9, teleportCd: 4,
          waveSeconds: 70, hp: 5980, speed: 96, damage: 21, radius: 46, color: '#c4b5fd', reward: 26 },
        { id: 'arquitecto-roto', signature: 'pilares-geometria', name: 'Arquitecto Roto', title: 'Constructor de Ruinas', shape: 'hex',
          desc: 'Pilares de cristal y zonas geométricas', patterns: ['radial', 'shards'], radialCount: 18, radialCd: 4.6,
          waveSeconds: 75, hp: 6923, speed: 60, damage: 22, radius: 56, color: '#818cf8', reward: 30 },
        { id: 'reina-fragmentada', signature: 'corte-fragmentos', name: 'Reina Fragmentada', title: 'Soberana de Cristal', shape: 'crown', final: true,
          desc: 'Corte de espejos y tormenta de fragmentos', patterns: ['teleport', 'spiral', 'summon'], summonType: 'shooter', spiralArms: 3,
          waveSeconds: 80, hp: 8970, speed: 74, damage: 24, radius: 58, color: '#e879f9', reward: 60 }
      ]
    },
    {
      id: 'forja', name: 'La Forja Muerta', subtitle: 'La fragua que no se apagó',
      desc: 'Forjaron armas contra el Vacío y cayeron con la fragua encendida. El metal aún recuerda para qué era.',
      hazard: 'embers', relicId: 'yunque-eterno',
      scale: { hp: 2.08, damage: 1.46, speed: 1.135, spawn: 0.83, xp: 1.72 },
      palette: { bg1: '#2b1408', bg2: '#1a0b06', bg3: '#0a0403', grid: 'rgba(251,146,60,0.12)',
        border: '#f97316', borderSoft: 'rgba(251,191,36,0.30)', accent: '#fb923c',
        enemy: { chaser: '#fb923c', fast: '#fde68a', shooter: '#f87171', tank: '#ea580c' } },
      bosses: [
        { id: 'capataz-brasas', signature: 'martillo-yunque', name: 'Capataz de Brasas', title: 'El que nunca soltó el martillo', shape: 'hex',
          desc: 'Golpes de martillo en línea y anillos de brasa', patterns: ['charge', 'radial'], radialCount: 14,
          waveSeconds: 65, hp: 10900, speed: 72, damage: 22, radius: 54, color: '#fbbf24', reward: 28 },
        { id: 'madre-fuelle', signature: 'fuelle-brasas', name: 'Madre del Fuelle', title: 'Aliento de la fragua', shape: 'ring',
          desc: 'Soplidos que frenan y espirales de brasas', patterns: ['spiral', 'slow'], spiralArms: 3,
          waveSeconds: 70, hp: 13400, speed: 66, damage: 23, radius: 52, color: '#fb923c', reward: 33 },
        { id: 'fundidor-ciego', signature: 'colada-metal', name: 'El Fundidor Ciego', title: 'Vierte sin mirar', shape: 'diamond',
          desc: 'Coladas de metal fundido y obreros invocados', patterns: ['summon', 'shards'], summonType: 'chaser',
          waveSeconds: 75, hp: 16500, speed: 64, damage: 24, radius: 58, color: '#f87171', reward: 38 },
        { id: 'primer-herrero', signature: 'forja-eterna', name: 'El Primer Herrero', title: 'Soberano de la Forja Muerta', shape: 'crown', final: true,
          desc: 'Lluvia de brasas, rayo de fragua y la corte de la forja', patterns: ['charge', 'radial', 'spiral', 'summon'], summonType: 'fast',
          radialCount: 16, spiralArms: 3,
          waveSeconds: 80, hp: 20400, speed: 76, damage: 26, radius: 64, color: '#ff6b35', reward: 72 }
      ]
    },
    {
      id: 'corazon', name: 'Corazón del Vacío', subtitle: 'Donde el hambre late',
      desc: 'El centro de todo lo caído. Aquí la gravedad es un apetito y las estrellas, prisioneras.',
      hazard: 'gravity', relicId: 'corona-hueca',
      scale: { hp: 2.4, damage: 1.58, speed: 1.16, spawn: 0.80, xp: 1.9 },
      palette: { bg1: '#33081d', bg2: '#1a0410', bg3: '#08020a', grid: 'rgba(244,63,94,0.11)',
        border: '#e11d48', borderSoft: 'rgba(192,132,252,0.30)', accent: '#f43f5e',
        enemy: { chaser: '#fb7185', fast: '#fda4af', shooter: '#c084fc', tank: '#be123c' } },
      bosses: [
        { id: 'heraldo-hueco', signature: 'campanas-vacio', name: 'Heraldo Hueco', title: 'Voz del Hambre', shape: 'ring',
          desc: 'Campanas del Vacío y teletransporte', patterns: ['gravity', 'radial'], radialCount: 14,
          waveSeconds: 65, hp: 25000, speed: 68, damage: 23, radius: 54, color: '#c084fc', reward: 34 },
        { id: 'gemelos-eclipse', signature: 'sol-luna', name: 'Gemelos del Eclipse', title: 'Dos Mitades de la Noche', shape: 'orb',
          desc: 'Sol y luna alternos; la otra mitad despierta en Fase II', patterns: ['twin', 'spiral'], spiralArms: 2,
          waveSeconds: 70, hp: 29200, speed: 82, damage: 24, radius: 50, color: '#facc15', reward: 40 },
        { id: 'carcelero-estrellas', signature: 'cadenas-meteoros', name: 'Carcelero de Estrellas', title: 'Guardián de la Última Puerta', shape: 'hex',
          desc: 'Jaulas de cadenas y meteoros', patterns: ['spiral', 'charge'], spiralArms: 3, chargeSpeed: 480,
          waveSeconds: 75, hp: 33700, speed: 72, damage: 25, radius: 58, color: '#94a3b8', reward: 46 },
        { id: 'hambre-primera', signature: 'horizonte-negro', name: 'El Hambre Primera', title: 'Soberano del Vacío', shape: 'orb', final: true,
          desc: 'Agujero negro que atrae y anillos de horizonte',
          patterns: ['charge', 'radial', 'spiral', 'teleport', 'summon'], summonType: 'fast',
          radialCount: 16, spiralArms: 2, radialCd: 6, teleportCd: 7,
          waveSeconds: 80, hp: 43200, speed: 80, damage: 27, radius: 66, color: '#ff2e63', reward: 90 }
      ]
    }
  ];


  /* Escalado por Guardián 1–20: cada Guardián aprieta un poco más y cada
     mundo da un salto claro. Se combina con la escala del mundo, la
     dificultad y el poder de la run (ver engine.js). */
  AV.GUARDIAN_SCALE = [];
  AV.WORLDS.forEach(function (world, wi) {
    world.bosses.forEach(function (boss, bi) {
      var idx = wi * 4 + bi;
      AV.GUARDIAN_SCALE.push({
        index: idx + 1, worldIndex: wi, bossIndex: bi, bossId: boss.id,
        waveHp: 1 + idx * 0.13 + wi * 0.18,
        damage: 1 + idx * 0.035 + wi * 0.05,
        speed: 1 + idx * 0.009 + wi * 0.015,
        spawn: Math.max(0.66, 1.08 - idx * 0.014 - wi * 0.024),
        eliteEvery: Math.max(34, 60 - idx * 1.4 - wi * 3),
        patternRate: Math.max(0.62, 1 - idx * 0.014 - wi * 0.02),
        shot: 1 + idx * 0.03 + wi * 0.04,
        expectedPower: 125 * Math.pow(1.23, idx)
      });
    });
  });

  /* ---------------- Ecos Hundidos (v0.14.0) ----------------
     Uno distinto por Guardián: 20 en total, 4 por mundo, ligado al
     descenso de su Guardián (bossId) y a mitad de las oleadas, marcado
     en la barra superior. Sale ANTES que el Guardián, así que su
     nombre, silueta y ataque son propios y no revelan el nombre ni la
     forma del Guardián: solo comparten el tema del mundo. Al caer da
     esquirlas, gemas y una pequeña curación/escudo; nunca ◆.
     Derrotarlo en run normal revela su ficha del Bestiario
     (Ecos > Ecos Hundidos, 4 por mundo). Los ids de los 4 Ecos
     antiguos (uno por mundo) se conservan en un Eco de ese mundo para
     no perder lo ya revelado. */
  AV.SUNK_ECOS = [
    /* Costa de Ceniza */
    { id: 'lampara-rota', worldId: 'ceniza', bossId: 'vigia-sal',
      name: 'La Lámpara Rota', title: 'Eco Hundido de la Costa', icon: '☀',
      shape: 'lamp', attack: 'lamp-beam', color: '#f59e0b', color2: '#451a03',
      radius: 42, speedMult: 0.95, hpMult: 0.92,
      desc: 'Guardaba una luz que ya no guía a nadie. Barre con su rayo y siembra púas de sal.' },
    { id: 'grumete-sin-barco', worldId: 'ceniza', bossId: 'capitan-ahogado',
      name: 'El Grumete Sin Barco', title: 'Eco Hundido de la Costa', icon: '⚓',
      shape: 'sailor', attack: 'rope-anchor', color: '#38bdf8', color2: '#082f49',
      radius: 40, speedMult: 1.05, hpMult: 0.95,
      desc: 'Esperó órdenes en un puerto seco. Lanza su cuerda con gancho y llama a los suyos.' },
    { id: 'aleta-hundida', worldId: 'ceniza', bossId: 'leviatan-menor',
      name: 'La Aleta Hundida', title: 'Eco Hundido de la Costa', icon: '≋',
      shape: 'fin', attack: 'wave-bite', color: '#2dd4bf', color2: '#04201d',
      radius: 44, speedMult: 1.0, hpMult: 1.0,
      desc: 'Solo se le ve la aleta entre la ceniza. Muerde con olas y embiste de lado.' },
    { id: 'bruto-ceniza', worldId: 'ceniza', bossId: 'devorador-abisal',
      name: 'Bruto de Ceniza', title: 'Eco Hundido de la Costa', icon: '♜',
      shape: 'brute', attack: 'ash-maw', color: '#fb923c', color2: '#7c2d12',
      radius: 48, speedMult: 0.9, hpMult: 1.12,
      desc: 'Un coloso de ceniza compacta. Su pecho-fauce tira de ti y escupe anillos de brasa.' },
    /* Jardín Ahogado */
    { id: 'jardinero-dormido', worldId: 'jardin', bossId: 'pastor-esporas',
      name: 'El Jardinero Dormido', title: 'Eco Hundido del Jardín', icon: '❀',
      shape: 'gardener', attack: 'spore-sleep', color: '#a3e635', color2: '#1a2e05',
      radius: 42, speedMult: 0.92, hpMult: 0.95,
      desc: 'Se durmió entre las flores y no despertó. Siembra charcos de esporas que frenan.' },
    { id: 'yedra-corredora', worldId: 'jardin', bossId: 'ciervo-raices',
      name: 'La Yedra Corredora', title: 'Eco Hundido del Jardín', icon: '♧',
      shape: 'ivy', attack: 'ivy-charge', color: '#65a30d', color2: '#14532d',
      radius: 40, speedMult: 1.18, hpMult: 0.92,
      desc: 'Una enredadera con prisa y mala idea. Marca una línea de raíces y carga por ella.' },
    { id: 'petalo-errante', worldId: 'jardin', bossId: 'viuda-loto',
      name: 'El Pétalo Errante', title: 'Eco Hundido del Jardín', icon: '✿',
      shape: 'petal', attack: 'petal-vanish', color: '#f472b6', color2: '#500724',
      radius: 38, speedMult: 1.12, hpMult: 0.9,
      desc: 'Un pétalo que aprendió a esconderse. Desaparece y reaparece soltando cuchillas.' },
    { id: 'raiz-hambrienta', worldId: 'jardin', bossId: 'madre-raices',
      name: 'Raíz Hambrienta', title: 'Eco Hundido del Jardín', icon: '❀',
      shape: 'root', attack: 'root-wall', color: '#4ade80', color2: '#14532d',
      radius: 50, speedMult: 0.85, hpMult: 1.15,
      desc: 'Una raíz enorme que se lanza a por ti, levanta muros y suelta semillas que explotan.' },
    /* Ciudad de Cristal */
    { id: 'mirilla-cristal', worldId: 'cristal', bossId: 'centinela-prisma',
      name: 'La Mirilla de Cristal', title: 'Eco Hundido de la Ciudad', icon: '◇',
      shape: 'lens', attack: 'lens-beam', color: '#67e8f9', color2: '#164e63',
      radius: 42, speedMult: 0.9, hpMult: 0.98,
      desc: 'Un ojo de vidrio que nunca parpadea. Cruza dos rayos y clava esquirlas en el suelo.' },
    { id: 'duelista-menor', worldId: 'cristal', bossId: 'duelista-espejo',
      name: 'La Hoja Gemela', title: 'Eco Hundido de la Ciudad', icon: '⚔',
      shape: 'blade', attack: 'twin-blade', color: '#c4b5fd', color2: '#312e81',
      radius: 38, speedMult: 1.25, hpMult: 0.9,
      desc: 'Dos hojas que se buscan en el aire. Se teletransporta y taja en abanico.' },
    { id: 'aprendiz-angulos', worldId: 'cristal', bossId: 'arquitecto-roto',
      name: 'El Aprendiz de Ángulos', title: 'Eco Hundido de la Ciudad', icon: '△',
      shape: 'angles', attack: 'angle-grid', color: '#818cf8', color2: '#1e1b4b',
      radius: 44, speedMult: 0.88, hpMult: 1.05,
      desc: 'Dibuja la ciudad que ya no existe. Sus pilares caen en cruz sobre ti.' },
    { id: 'corte-menor', worldId: 'cristal', bossId: 'reina-fragmentada',
      name: 'La Corte Menor', title: 'Eco Hundido de la Ciudad', icon: '♛',
      shape: 'court', attack: 'court-shards', color: '#e879f9', color2: '#500724',
      radius: 46, speedMult: 1.0, hpMult: 1.12,
      desc: 'Los últimos cortesanos de un salón roto. Lluvia de fragmentos y escolta de cristal.' },
    /* La Forja Muerta */
    { id: 'aprendiz-turno', worldId: 'forja', bossId: 'capataz-brasas',
      name: 'El Aprendiz de Turno', title: 'Eco Hundido de la Forja', icon: '⚒',
      shape: 'apprentice', attack: 'hammer-tap', color: '#fbbf24', color2: '#451a03',
      radius: 42, speedMult: 1.08, hpMult: 0.94,
      desc: 'Su turno nunca terminó. Golpea el suelo en línea y embiste con el martillo por delante.' },
    { id: 'fuelle-roto', worldId: 'forja', bossId: 'madre-fuelle',
      name: 'El Fuelle Roto', title: 'Eco Hundido de la Forja', icon: '♨',
      shape: 'bellows', attack: 'bellows-puff', color: '#fb923c', color2: '#431407',
      radius: 44, speedMult: 0.92, hpMult: 1.02,
      desc: 'Respira aunque nadie lo accione. Cada soplido suelta brasas y deja el suelo ardiendo.' },
    { id: 'crisol-andante', worldId: 'forja', bossId: 'fundidor-ciego',
      name: 'El Crisol Andante', title: 'Eco Hundido de la Forja', icon: '◍',
      shape: 'crucible', attack: 'crucible-pour', color: '#f87171', color2: '#450a0a',
      radius: 48, speedMult: 0.88, hpMult: 1.12,
      desc: 'Un crisol con patas de escoria. Vierte metal fundido y llama a los obreros de la fragua.' },
    { id: 'espada-sin-dueno', worldId: 'forja', bossId: 'primer-herrero',
      name: 'La Espada Sin Dueño', title: 'Eco Hundido de la Forja', icon: '†',
      shape: 'sword', attack: 'sword-rain', color: '#ff6b35', color2: '#431407',
      radius: 42, speedMult: 1.15, hpMult: 1.05,
      desc: 'La última arma forjada busca una mano. Lluvia de filos y tajos que aparecen a tu espalda.' },
    /* Corazón del Vacío */
    { id: 'heraldo-menor', worldId: 'corazon', bossId: 'heraldo-hueco',
      name: 'El Eco Sin Boca', title: 'Eco Hundido del Corazón', icon: '◉',
      shape: 'mouthless', attack: 'mouthless-ring', color: '#c084fc', color2: '#2e1065',
      radius: 42, speedMult: 1.0, hpMult: 1.0,
      desc: 'Repite un anuncio que nadie puede oír. Anillos del Vacío y saltos cortos.' },
    { id: 'crepusculo-menor', worldId: 'corazon', bossId: 'gemelos-eclipse',
      name: 'El Crepúsculo Menor', title: 'Eco Hundido del Corazón', icon: '☾',
      shape: 'twilight', attack: 'twilight-volley', color: '#facc15', color2: '#1e1b4b',
      radius: 42, speedMult: 1.05, hpMult: 1.05,
      desc: 'Ni día ni noche: lo que queda entre los dos. Alterna sol en círculo y luna curva.' },
    { id: 'cerrajero-fondo', worldId: 'corazon', bossId: 'carcelero-estrellas',
      name: 'El Cerrajero del Fondo', title: 'Eco Hundido del Corazón', icon: '⚷',
      shape: 'locksmith', attack: 'lock-cage', color: '#94a3b8', color2: '#0f172a',
      radius: 46, speedMult: 0.9, hpMult: 1.1,
      desc: 'Cierra puertas que ya no llevan a ninguna parte. Jaula de cadenas y meteoros.' },
    { id: 'fosa-respira', worldId: 'corazon', bossId: 'hambre-primera',
      name: 'La Fosa que Respira', title: 'Eco Hundido del Corazón', icon: '◎',
      shape: 'pit', attack: 'pit-well', color: '#ff2e63', color2: '#2a0618',
      radius: 52, speedMult: 0.88, hpMult: 1.2,
      desc: 'Un agujero que inhala despacio. Tira de ti hacia su centro y suelta anillos.' }
  ];

  /* ---------------- Ecos del Vacío (v0.12.7) ----------------
     Jefes exclusivos del Desafío semanal: ecos de los caídos que el
     Vacío devuelve cada semana, en lugar de los Guardianes. Rotan
     según la semilla de la semana en los 20 descensos del desafío
     (cada Eco sale dos o tres veces, más duro al repetir). Derrotarlos no
     revela ni desbloquea Guardianes ni da reliquias; da ◆ solo la
     primera vez que cae esa semana (meta.js) y no toca
     el Continuar Run; solo revela su ficha en el Bestiario (Ecos).
     hpMult/damageMult se aplican sobre el Guardián de ese descenso
     para mantener el equilibrio de cada tramo. */
  AV.WEEKLY_ECOS = [
    { id: 'campana-ahogada', name: 'La Campana Ahogada',
      title: 'Eco del puerto hundido', shape: 'bell', icon: '♪',
      desc: 'Campanadas que salen en anillos y charcos que te frenan',
      bestiaryDesc: 'La campana del puerto siguió sonando bajo el agua negra. Cada campanada es un anillo que te busca; su eco, un charco que te frena.',
      patterns: ['radial', 'slow'], signature: 'campanada-sumergida',
      radialCount: 12, color: '#38bdf8', color2: '#0c2a4a',
      hpMult: 0.88, damageMult: 0.92, speed: 66, radius: 52 },
    { id: 'cartografo-ciego', name: 'El Cartógrafo Ciego',
      title: 'Eco de las rutas borradas', shape: 'compass', icon: '✦',
      desc: 'Rutas de luz que se cruzan y pilares en cruz',
      bestiaryDesc: 'Dibujó los mapas de los mundos caídos y el Vacío le borró los ojos. Ahora traza las rutas sobre ti, a ciegas, con luz.',
      patterns: ['radial', 'shards'], signature: 'rutas-borradas',
      radialCount: 10, color: '#fbbf24', color2: '#451a03',
      hpMult: 0.84, damageMult: 0.95, speed: 70, radius: 48 },
    { id: 'sembradora-dientes', name: 'La Sembradora de Dientes',
      title: 'Eco del jardín de huesos', shape: 'maw-plant', icon: '❀',
      desc: 'Siembra dientes que explotan y brotes que muerden',
      bestiaryDesc: 'Sembraba el jardín real con las manos desnudas. El Vacío le dio semillas con dientes, y ella sigue sembrando donde pisas.',
      patterns: ['pools', 'summon'], signature: 'siembra-de-dientes',
      summonType: 'chaser', color: '#a3e635', color2: '#1a2e05',
      hpMult: 0.9, damageMult: 0.9, speed: 62, radius: 54 },
    { id: 'relojero-hueco', name: 'El Relojero Hueco',
      title: 'Eco de la hora rota', shape: 'clock', icon: '◷',
      desc: 'Agujas que barren en espiral y una hora que no pasa',
      bestiaryDesc: 'Arreglaba el reloj de la Ciudad de Cristal cuando el tiempo se rompió. Su pecho marca una hora que ya no existe, y sus agujas cortan.',
      patterns: ['spiral'], signature: 'hora-rota', spiralArms: 2,
      color: '#e2e8f0', color2: '#1e293b',
      hpMult: 0.86, damageMult: 0.94, speed: 74, radius: 50 },
    { id: 'duquesa-humo', name: 'La Duquesa de Humo',
      title: 'Eco del salón quemado', shape: 'smoke', icon: '☾',
      desc: 'Se deshace en humo, aparece a tu espalda y abanica púas',
      bestiaryDesc: 'Bailó en el último salón de la Costa mientras ardía. El humo la guardó entera: abanico, velo y una risa que llega antes que ella.',
      patterns: ['teleport', 'radial'], signature: 'velo-de-humo',
      radialCount: 12, teleportCd: 4.4, color: '#c4b5fd', color2: '#2e1065',
      hpMult: 0.82, damageMult: 0.96, speed: 84, radius: 46 },
    { id: 'arponero-sin-mar', name: 'El Arponero Sin Mar',
      title: 'Eco de la última marea', shape: 'harpoon', icon: '⚓',
      desc: 'Arpón con cadena, embestida y olas de salitre',
      bestiaryDesc: 'Cazaba leviatanes cuando el mar se apagó. Sin mar que cazar, su arpón busca la última luz que se mueve: la tuya.',
      patterns: ['charge'], signature: 'arpon-de-marea',
      chargeSpeed: 520, chargeCd: 3.6, color: '#2dd4bf', color2: '#04201d',
      hpMult: 0.92, damageMult: 0.98, speed: 82, radius: 50 },
    { id: 'vidriero-ciego', name: 'El Vidriero Ciego',
      title: 'Eco del taller de cristal', shape: 'glass', icon: '◇',
      desc: 'Lluvia de vidrio, escudo de espejo y esquirlas que rebotan',
      bestiaryDesc: 'Soplaba el cristal de las ventanas de la Ciudad. El Vacío le llenó los pulmones de esquirlas: cada soplido suyo es una lluvia que corta.',
      patterns: ['shield', 'shards'], signature: 'lluvia-de-vidrio',
      color: '#67e8f9', color2: '#083344',
      hpMult: 0.87, damageMult: 0.93, speed: 64, radius: 52 },
    { id: 'cantor-del-fondo', name: 'El Cantor del Fondo',
      title: 'Eco de la última canción', shape: 'singer', icon: '◉',
      desc: 'Su canto te arrastra y sus notas salen en anillos',
      bestiaryDesc: 'Cantaba en el coro del Corazón del Vacío cuando el hambre aprendió a escuchar. Su canción tira de ti como una marea con nombre.',
      patterns: ['gravity', 'radial'], signature: 'canto-del-fondo',
      radialCount: 14, color: '#f472b6', color2: '#500724',
      hpMult: 0.94, damageMult: 0.97, speed: 68, radius: 56 }
  ];

  /* ---------------- Diario del Vacío (lore desbloqueable) ----------------
     id: 'intro', id de jefe, 'char-<id>' o 'epilogo'. */
  AV.LORE = [
    { id: 'intro', title: 'La Caída', hint: 'Entrada inicial',
      text: 'El Vacío no es un lugar. Es un hambre. Cuando la realidad se rompió, los mundos caídos quedaron flotando dentro de él como recuerdos que nadie quiere olvidar. Tú eres un Errante, portador de la Última Luz, y desciendes mundo a mundo para arrancarles sus reliquias a los Guardianes que los custodian.' },
    { id: 'vigia-sal', title: 'El faro que nadie apaga', hint: 'Derrota al Vigía de Sal',
      text: 'El Vigía encendía el faro para guiar barcos a casa. Cuando el mar se apagó, siguió encendiéndolo. Ahora su luz solo atrae náufragos… y a ti.' },
    { id: 'capitan-ahogado', title: 'La tripulación eterna', hint: 'Derrota al Capitán Ahogado',
      text: 'El Capitán se negó a abandonar su barco. El Vacío le concedió el deseo: su tripulación nunca lo abandona, porque ya no puede morir.' },
    { id: 'leviatan-menor', title: 'Boca de la Marea', hint: 'Derrota al Leviatán Menor',
      text: 'Dicen que era el hijo pequeño de algo mucho mayor. Su espiral de disparos es el remolino donde antes respiraba el océano.' },
    { id: 'devorador-abisal', title: 'Soberano de la Ceniza', hint: 'Derrota al Devorador Abisal',
      text: 'El Devorador no conquistó la Costa: la digirió. Su Corazón de Ceniza aún late, y ahora late en ti. El Jardín Ahogado se abre bajo tus pies.' },
    { id: 'pastor-esporas', title: 'El sueño verde', hint: 'Derrota al Pastor de Esporas',
      text: 'El Pastor cuidaba el jardín real y dormía entre las flores. Las esporas le enseñaron a soñar para siempre, y a compartir el sueño.' },
    { id: 'ciervo-raices', title: 'Astas del bosque', hint: 'Derrota al Ciervo de Raíces',
      text: 'Era el ciervo blanco de los reyes, intocable por ley. Las raíces lo alcanzaron donde la ley no llegaba.' },
    { id: 'viuda-loto', title: 'La novia del agua negra', hint: 'Derrota a la Viuda del Loto',
      text: 'Esperó a su esposo junto al estanque de lotos hasta que el agua subió. Sigue esperando, y aparece donde menos la esperas tú.' },
    { id: 'madre-raices', title: 'Soberana del Jardín', hint: 'Derrota a la Madre de Raíces',
      text: 'La Madre plantó el primer árbol del mundo y se quedó a verlo crecer. La Semilla Eterna es su último fruto: crece incluso en la oscuridad.' },
    { id: 'centinela-prisma', title: 'El Ojo de la Ciudad', hint: 'Derrota al Centinela Prisma',
      text: 'El Centinela vigilaba las murallas de cristal sin parpadear. Su escudo es la mirada de la ciudad entera, y no le gusta lo que ve en ti.' },
    { id: 'duelista-espejo', title: 'Tu reflejo armado', hint: 'Derrota al Duelista Espejo',
      text: 'El Duelista perdió contra su propio reflejo y el Vacío lo contrató para siempre. Cada carga suya es un duelo que ya ganó una vez.' },
    { id: 'arquitecto-roto', title: 'Constructor de ruinas', hint: 'Derrota al Arquitecto Roto',
      text: 'Diseñó la Ciudad de Cristal para que durara eternamente. Ahora diseña su ruina con la misma precisión, ángulo a ángulo.' },
    { id: 'reina-fragmentada', title: 'Soberana de Cristal', hint: 'Derrota a la Reina Fragmentada',
      text: 'La Reina se miró en mil espejos y cada reflejo quiso el trono. El Prisma del Vacío es el único fragmento que aún refleja la verdad.' },
    { id: 'capataz-brasas', title: 'El turno que no acaba', hint: 'Derrota al Capataz de Brasas',
      text: 'El Capataz marcaba el ritmo de la fragua a martillazos: cada golpe, una espada; cada espada, una esperanza. Cayó la Forja y él siguió marcando el ritmo. Si escuchas el martillo, ya estás en su línea.' },
    { id: 'madre-fuelle', title: 'Aliento de la fragua', hint: 'Derrota a la Madre del Fuelle',
      text: 'Nadie recuerda su nombre, solo que su fuelle nunca se detuvo, ni cuando el Vacío entró por la chimenea. Su aliento avivó las últimas armas… y ahora aviva las brasas contra ti.' },
    { id: 'fundidor-ciego', title: 'Vierte sin mirar', hint: 'Derrota al Fundidor Ciego',
      text: 'Perdió los ojos en la primera colada contra el Vacío y siguió fundiendo de memoria. Dice que el metal le cuenta dónde estás. Por cómo vierte, parece que es verdad.' },
    { id: 'primer-herrero', title: 'Soberano de la Forja Muerta', hint: 'Derrota al Primer Herrero',
      text: 'El Primer Herrero forjó las armas con las que los mundos intentaron defenderse, y se quedó a templar la última cuando todo cayó. Su Yunque Eterno aún suena: cada golpe tuyo contra un Guardián pesará más. Tras la Forja solo queda el Corazón.' },
    { id: 'heraldo-hueco', title: 'La voz del hambre', hint: 'Derrota al Heraldo Hueco',
      text: 'El Heraldo anunció el fin del mundo con tanta convicción que el Vacío lo dejó quedarse a anunciarlo eternamente. Su voz tira de ti.' },
    { id: 'gemelos-eclipse', title: 'Dos mitades de la noche', hint: 'Derrota a los Gemelos del Eclipse',
      text: 'Nacieron el día en que el sol y la luna se taparon mutuamente. Nunca aprendieron a estar separados; herir a uno llama al otro.' },
    { id: 'carcelero-estrellas', title: 'La última puerta', hint: 'Derrota al Carcelero de Estrellas',
      text: 'Guardaba las estrellas que caían para que nadie las robara. El Vacío le dio una prisión más grande: todas las que quedan.' },
    { id: 'hambre-primera', title: 'El Hambre Primera', hint: 'Derrota a El Hambre Primera',
      text: 'Antes de los mundos hubo hambre, y el hambre aprendió a esperar. Has llegado al fondo del descenso conocido. La Corona Hueca no pesa: huele a nada.' },
    { id: 'char-lyra', title: 'Lyra despierta', hint: 'Despierta a Lyra',
      text: 'Lyra vendió su sombra a la marea a cambio de poder. Los Fragmentos del Vacío le devuelven un cuerpo; la deuda, de momento, no.' },
    { id: 'char-bram', title: 'Bram despierta', hint: 'Despierta a Bram',
      text: 'Bram aguantó la puerta de la Costa mientras todos huían. Nadie volvió a buscarlo. Tú sí.' },
    { id: 'char-nyx', title: 'Nyx despierta', hint: 'Despierta a Nyx',
      text: 'Nyx robó un fragmento del Vacío antes de que el Vacío existiera. O eso cuenta. Con ella, nunca sabes qué es verdad y qué es huida.' },
    { id: 'char-orin', title: 'Orin despierta', hint: 'Despierta a Orin',
      text: 'Orin destiló el Vacío en una botella y se lo bebió para ver qué pasaba. Pasó esto.' },
    { id: 'char-sela', title: 'Sela despierta', hint: 'Despierta a Sela',
      text: 'Sela tejía setos para proteger el Jardín Ahogado. Cuando el agua negra subió, las espinas aprendieron a cazar por ella.' },
    { id: 'char-iona', title: 'Iona despierta', hint: 'Despierta a Iona',
      text: 'Iona guardaba la última torre de la Ciudad de Cristal y marcaba cada sombra antes de soltar la flecha. El eclipse la marcó a ella.' },
    { id: 'epilogo', title: 'Fin del descenso (por ahora)', hint: 'Derrota a El Hambre Primera',
      text: 'Has conquistado los cinco mundos conocidos y tu luz ya no es la última: es la primera de algo nuevo. El Vacío sigue hambriento, pero ahora te teme un poco. Repite Guardianes, despierta Errantes y mantén la luz encendida.' }
  ];

  /* ---------------- Bestiario del Vacío ----------------
     Fichas que se desbloquean al derrotar por primera vez a cada tipo.
     Los nombres y el lore son los de siempre; esto solo los resume. */
  AV.BESTIARY_COMMON = [
    { id: 'chaser', name: 'Acechador', kind: 'chaser',
      desc: 'La sombra más común del Vacío: una bestia de púas que solo sabe acercarse a tu luz. Solo es débil; en manada, es la marea.' },
    { id: 'fast', name: 'Dardo', kind: 'fast',
      desc: 'Un pez de ceniza afilado como una flecha. No persigue: se lanza en zigzag buscando tu costado.' },
    { id: 'shooter', name: 'Escupidor', kind: 'shooter',
      desc: 'Guarda el agua negra en una bolsa hinchada y la escupe desde lejos. Si lo dejas a distancia, te cose a disparos.' },
    { id: 'tank', name: 'Coloso', kind: 'tank',
      desc: 'Un gigante acorazado de los mundos caídos. Lento, enorme y con un corazón que aguanta lo que otros no.' },
    { id: 'elite', name: 'Élite', kind: 'elite',
      desc: 'Una criatura marcada por el hambre con una estrella dorada. Mucho más dura que las demás, pero al caer suelta un corazón que te cura.' }
  ];

  /* Breve ficha de cada Guardián para el Bestiario (sin tocar su lore). */
  AV.BOSS_BESTIARY_DESC = {
    'vigia-sal': 'El faro muerto de la Costa. Su luz ya no guía barcos: te marca a ti antes de cargar.',
    'capitan-ahogado': 'Señor de los náufragos. Su tripulación eterna acude cuando él lo ordena.',
    'leviatan-menor': 'Boca de la Marea. Su espiral de disparos es el remolino donde respiraba el océano.',
    'devorador-abisal': 'Soberano de la Ceniza. No conquistó la Costa: la digirió. Guarda el Corazón de Ceniza.',
    'pastor-esporas': 'Sembrador del Sueño. Siembra charcos venenosos y comparte su sueño verde.',
    'ciervo-raices': 'Astas del Bosque Hundido. Carga tan rápido que sus raíces te agarran los pies.',
    'viuda-loto': 'Novia del Agua Negra. Aparece donde menos la esperas, entre lotos y disparos.',
    'madre-raices': 'Soberana del Jardín. Plantó el primer árbol del mundo y guarda la Semilla Eterna.',
    'centinela-prisma': 'Ojo de la Ciudad. Su escudo de cristal apenas deja pasar tu luz: espera y sobrevive.',
    'duelista-espejo': 'Tu Reflejo Armado. Cada carga suya es un duelo que ya ganó una vez.',
    'arquitecto-roto': 'Constructor de Ruinas. Diseña la destrucción de la ciudad ángulo a ángulo.',
    'reina-fragmentada': 'Soberana de Cristal. Mil reflejos quisieron su trono; guarda el Prisma del Vacío.',
    'capataz-brasas': 'El que nunca soltó el martillo. Sus golpes marcan una línea: no te quedes en ella.',
    'madre-fuelle': 'Aliento de la fragua. Su soplido te frena y sus brasas giran en espiral.',
    'fundidor-ciego': 'Vierte sin mirar. El metal fundido cae donde pisas y sus obreros acuden.',
    'primer-herrero': 'Soberano de la Forja Muerta. Forjó las armas contra el Vacío; guarda el Yunque Eterno.',
    'heraldo-hueco': 'Voz del Hambre. Su gravedad tira de ti como si ya fueras suyo.',
    'gemelos-eclipse': 'Dos Mitades de la Noche. Herir a uno despierta al otro.',
    'carcelero-estrellas': 'Guardián de la Última Puerta. Encierra las estrellas que quedan.',
    'hambre-primera': 'Soberano del Vacío. Antes de los mundos hubo hambre, y aprendió a esperar.'
  };

  /* ---------------- Dificultades de la run completa ----------------
     Descender recorre los 20 Guardianes en orden. Difícil se abre al
     completar la run Normal entera y Pesadilla al completar Difícil.
     Cada Guardián derrotado da Fragmentos del Vacío siempre: primera
     victoria completa en cada dificultad (Normal base, Difícil +75%,
     Pesadilla +125%) y repetidas a un tercio. */
  AV.DIFFICULTIES = [
    { id: 'normal', name: 'Normal', icon: '▼',
      desc: '20 Guardianes en orden.',
      scale: { hp: 1, damage: 1, speed: 1, shot: 1, shotSpeed: 1, patternRate: 1,
        radialBonus: 0, summonBonus: 0, spawn: 1, waveHp: 1, waveDamage: 1,
        waveSpeed: 1, gravity: 1, xp: 1, eliteFirst: 42, eliteEvery: 60 },
      voidBonus: 0, shardMult: 1 },
    { id: 'hard', name: 'Difícil', icon: '⚔',
      desc: 'Mucho más duro: patrones casi sin pausa y élites.',
      scale: { hp: 1.34, damage: 1.42, speed: 1.13, shot: 1.4, shotSpeed: 1.17,
        patternRate: 0.64, radialBonus: 6, summonBonus: 2, spawn: 0.94,
        waveHp: 1.12, waveDamage: 1.08, waveSpeed: 1.09, gravity: 1.26, xp: 0.85,
        eliteFirst: 36, eliteEvery: 46 },
      voidBonus: 0.75, shardMult: 1.5 },
    { id: 'nightmare', name: 'Pesadilla', icon: '☠',
      desc: 'Patrones densísimos y élites sin respiro.',
      scale: { hp: 1.78, damage: 1.72, speed: 1.22, shot: 1.62, shotSpeed: 1.3,
        patternRate: 0.5, radialBonus: 12, summonBonus: 4, spawn: 0.82,
        waveHp: 1.26, waveDamage: 1.2, waveSpeed: 1.15, gravity: 1.48, xp: 0.75,
        eliteFirst: 30, eliteEvery: 38 },
      voidBonus: 1.25, shardMult: 1.85 },
    { id: 'endless', name: 'Infinito', icon: '∞',
      desc: 'Ciclos cada vez más duros. Solo ✧ y récord.',
      scale: null, voidBonus: 0, shardMult: 1 }
  ];

  function difficultyById(id) {
    for (var i = 0; i < AV.DIFFICULTIES.length; i++) {
      if (AV.DIFFICULTIES[i].id === id) return AV.DIFFICULTIES[i];
    }
    return AV.DIFFICULTIES[0];
  }

  /* ---------------- Buscadores ---------------- */
  function worldById(id) {
    for (var i = 0; i < AV.WORLDS.length; i++) if (AV.WORLDS[i].id === id) return AV.WORLDS[i];
    return null;
  }
  function worldIndex(id) {
    for (var i = 0; i < AV.WORLDS.length; i++) if (AV.WORLDS[i].id === id) return i;
    return -1;
  }
  function bossById(worldId, bossId) {
    var w = worldById(worldId);
    if (!w) return null;
    for (var i = 0; i < w.bosses.length; i++) if (w.bosses[i].id === bossId) return w.bosses[i];
    return null;
  }
  function characterById(id) {
    for (var i = 0; i < AV.CHARACTERS.length; i++) if (AV.CHARACTERS[i].id === id) return AV.CHARACTERS[i];
    return null;
  }
  function relicById(id) {
    for (var i = 0; i < AV.RELICS.length; i++) if (AV.RELICS[i].id === id) return AV.RELICS[i];
    return null;
  }
  function sunkEcoById(id) {
    for (var i = 0; i < AV.SUNK_ECOS.length; i++) {
      if (AV.SUNK_ECOS[i].id === id) return AV.SUNK_ECOS[i];
    }
    return null;
  }
  function sunkEcosForWorld(worldId) {
    return AV.SUNK_ECOS.filter(function (eco) { return eco.worldId === worldId; });
  }
  /* El Eco Hundido del descenso de ese Guardián. */
  function sunkEcoForBoss(worldId, bossId) {
    for (var i = 0; i < AV.SUNK_ECOS.length; i++) {
      if (AV.SUNK_ECOS[i].worldId === worldId &&
          AV.SUNK_ECOS[i].bossId === bossId) return AV.SUNK_ECOS[i];
    }
    var list = sunkEcosForWorld(worldId);
    return list.length ? list[0] : null;
  }
  function weeklyEcoById(id) {
    for (var i = 0; i < AV.WEEKLY_ECOS.length; i++) {
      if (AV.WEEKLY_ECOS[i].id === id) return AV.WEEKLY_ECOS[i];
    }
    return null;
  }

  AV.data = {
    worldById: worldById, worldIndex: worldIndex, bossById: bossById,
    characterById: characterById, relicById: relicById,
    weeklyEcoById: weeklyEcoById, sunkEcoById: sunkEcoById,
    sunkEcosForWorld: sunkEcosForWorld, sunkEcoForBoss: sunkEcoForBoss,
    difficultyById: difficultyById
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AV;
})(typeof window !== 'undefined' ? window : globalThis);

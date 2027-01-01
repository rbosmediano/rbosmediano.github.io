/* Abyssal Void — configuración y constantes de equilibrio.
   Script clásico: registra en window.AbyssalVoid (y module.exports en Node para tests). */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};

  /* Versión visible del juego: única fuente. Al publicar una edición,
     sube CONFIG.version y añade su entrada al principio de CHANGELOG
     (la primera entrada debe coincidir con CONFIG.version; lo comprueba
     un test). */
  AV.CONFIG = {
    version: '0.18.0',
    saveKey: 'abyssal-void-save-v1',
    /* Clave heredada anterior al renombrado: solo para migrar el progreso
       guardado a la clave nueva sin perder nada (ver save.js). */
    legacySaveKey: ['arena', 'abisal', 'save', 'v1'].join('-'),
    arenaRadius: 1500,
    bossAtSeconds: 70,           // oleadas más cortas: entra antes el Guardián
    /* v0.12.0: techo +37% (76 → 104) para oleadas más pobladas sin
       disparar el coste en móvil; la XP por criatura baja en engine.js. */
    maxEnemies: 104,
    /* v0.18.0, única palanca de entrada: techo de oleada solo en el
       primer descenso en Normal. Antes la pantalla se llenaba hasta
       100-104 criaturas sostenidas; con 60 sigue habiendo presión
       (los huecos se rellenan al matar) sin desbordar a quien llega
       sin Mejoras. El resto de descensos y dificultades no cambia. */
    firstDescentEnemyCap: 60,
    maxParticles: 130,
    maxDamageNumbers: 24,
    maxGems: 320,
    dashCooldown: 2.2,
    /* Buffer de esquiva: pulsar hasta 150 ms antes de que la carga
       vuelva (o de que acabe la esquiva anterior) ya no pierde la
       pulsación; sale en cuanto está disponible. */
    dashBufferTime: 0.15,
    /* Calidad adaptativa: si la fluidez cae de forma sostenida se
       recorta primero resolución y partículas, nunca enemigos, daño
       ni avisos. El tamaño CSS (lo visible) no cambia entre niveles. */
    qualityTiers: [
      { id: 'alta', dprCap: 1.9, particleScale: 1 },
      { id: 'media', dprCap: 1.35, particleScale: 0.62 },
      { id: 'baja', dprCap: 1, particleScale: 0.35 }
    ],
    /* Esquiva larga y con aceleración: arranca a dashBaseSpeed, toca
       dashSpeed a mitad de recorrido y sale con impulso (ver engine.js).
       Recorre unos 220 px frente a los ~115 de antes. */
    dashTime: 0.27,
    dashBaseSpeed: 500,
    dashSpeed: 960
  };

  /* Novedades, de más nueva a más antigua. Solo información
     relevante para el jugador: jugabilidad importante, secciones
     nuevas, Errantes nuevos, modos y jefes. Nada de cambios de
     nombre ni detalles menores sueltos: eso se resume en genérico
     («Mejoras de interfaz», «Mejoras de jugabilidad» o
     «Correcciones y pulido»). Cada versión, 1–3 líneas cortas y
     sin spoilers de lo que aún no se ha descubierto. */
  AV.CHANGELOG = [
    { version: '0.18.0', date: '1 ene 2027', items: [
      'El primer descenso aprieta sin desbordar: menos criaturas a la vez.',
      'Mejoras de interfaz.'
    ] },
    { version: '0.17.0', date: '30 dic 2026', items: [
      'La esquiva ya no se pierde si la pulsas justo antes de recargar.',
      'El juego se adapta a tu móvil para ir más fluido.'
    ] },
    { version: '0.16.0', date: '26 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.15.0', date: '20 dic 2026', items: [
      'Nuevo mundo: La Forja Muerta, antes del Corazón del Vacío.',
      'Nueva sección: Logros.',
      'Mejoras de jugabilidad.'
    ] },
    { version: '0.14.0', date: '20 dic 2026', items: [
      '16 Ecos Hundidos, uno por cada Guardián.',
      'Al conseguir una reliquia, una ventana te dice cuál es y qué hace.'
    ] },
    { version: '0.13.0', date: '20 dic 2026', items: [
      'Los Ecos Hundidos ya están en el Bestiario.',
      'Mejoras de interfaz.'
    ] },
    { version: '0.12.9', date: '20 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.12.8', date: '20 dic 2026', items: [
      'El Desafío semanal da Fragmentos la primera vez cada semana.',
      'Mejoras de interfaz.'
    ] },
    { version: '0.12.7', date: '20 dic 2026', items: [
      'El Desafío semanal ya no sustituye tu run guardada.',
      'Nuevos Ecos del Vacío exclusivos del Desafío semanal.',
      'Nueva sección Ecos en el Bestiario.'
    ] },
    { version: '0.12.6', date: '19 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.12.5', date: '19 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.12.4', date: '19 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.12.3', date: '19 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.12.2', date: '19 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.12.1', date: '19 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.12.0', date: '19 dic 2026', items: [
      'Cartas Raras, Épicas y Doradas, con el efecto multiplicado.',
      'Formaciones enemigas, oleadas más densas y esquiva mejorada.',
      'Maestría propia por Errante; jefes más peligrosos.'
    ] },
    { version: '0.11.0', date: '19 dic 2026', items: [
      'Sela e Iona se unen a los Errantes.',
      'Auras cosméticas con ◆ y Segunda Luz: revive una vez en la run.',
      'Fragmentos ◆ en cada Guardián: primera victoria completa, repetidas un tercio.'
    ] },
    { version: '0.10.0', date: '19 dic 2026', items: [
      'Eco a mitad de cada descenso.',
      'Desafío semanal y sinergias por Errante.',
      'Resumen de la run con código de build.'
    ] },
    { version: '0.9.0', date: '19 dic 2026', items: [
      'Run completa de 16 Guardianes, con Difícil y Pesadilla.',
      'Guardianes con 3 fases y ataques propios.',
      'Pausa con tu build y tus estadísticas.'
    ] },
    { version: '0.8.2', date: '19 dic 2026', items: [
      'Tras vencer a un Guardián, guarda tu progreso y continúa luego.'
    ] },
    { version: '0.8.1', date: '19 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.8.0', date: '19 dic 2026', items: [
      '8 habilidades y 4 fusiones nuevas, con incompatibilidades.',
      'Nueva sección Habilidades.',
      'Árbol de Mejoras reiniciable, con devolución completa.'
    ] },
    { version: '0.7.1', date: '19 dic 2026', items: [
      'Mejoras de jugabilidad.'
    ] },
    { version: '0.7.0', date: '19 dic 2026', items: [
      'Continúa tu run tras derrotar a un Guardián.',
      'Cada Errante tiene sus propias Mejoras.',
      'Enemigos y Guardianes más peligrosos.'
    ] },
    { version: '0.6.0', date: '19 dic 2026', items: [
      'Difícil ahora es un verdadero desafío.',
      'Habilidades hasta nivel 3: fusiones más alcanzables.',
      'Mejoras de interfaz.'
    ] },
    { version: '0.5.3', date: '19 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.5.2', date: '19 dic 2026', items: [
      'Mejoras de interfaz.'
    ] },
    { version: '0.5.1', date: '19 dic 2026', items: [
      'Nueva sección Novedades.'
    ] },
    { version: '0.5.0', date: '19 dic 2026', items: [
      'Nivel del Errante permanente.',
      'Habilidades hasta nivel 5, con fusiones.',
      'Pausa con tus habilidades.'
    ] },
    { version: '0.4.0', date: '19 dic 2026', items: [
      'Desafíos por Guardián: Difícil, Pesadilla e Infinito.',
      'Mejoras de interfaz.'
    ] },
    { version: '0.3.0', date: '19 dic 2026', items: [
      'Run continua: sigue descendiendo o huye.',
      'Nuevas secciones Bestiario y Cómo jugar.'
    ] },
    { version: '0.2.0', date: '19 dic 2026', items: [
      '4 mundos con 4 Guardianes cada uno.',
      '5 Errantes y reliquias permanentes.'
    ] },
    { version: '0.1.0', date: '19 dic 2026', items: [
      'Primera versión jugable.'
    ] }
  ];

  AV.BASE_STATS = {
    maxHp: 110,
    speed: 225,
    damage: 17,
    fireRate: 2.4,        // disparos por segundo
    projectiles: 1,
    magnet: 130,           // radio de imán de gemas
    critChance: 0.05,
    critMult: 2,
    regen: 0,             // vida por segundo
    blades: 0,            // cuchillas orbitales
    chain: 0,             // saltos de rayo en cadena
    blast: 0,             // nivel de explosión al matar
    dashCdMult: 1,
    dashCharges: 1,       // cargas de esquiva (la Corona Hueca da +1)
    dashHeal: 0,          // vida al esquivar (Semilla Eterna)
    dashCleanse: false,   // esquivar limpia la ralentización
    xpMult: 1,
    armor: 0,             // reducción de daño recibido (0..0.6)
    blastPowerMult: 1, blastRadiusMult: 1,
    /* Hitos de habilidades (nivel 2/3) y fusiones: ver upgrades.js */
    pierce: 0, riftOnKill: 0,
    burstEvery: 0, burstShots: 0,
    projDamageMult: 1, projSpeedMult: 1, homing: 0, split: 0,
    trail: 0,
    shieldMax: 0, shieldBurst: false, overhealShield: 0, regenPulse: false,
    magnetDamage: 0, voidPulse: false,
    critBlast: 0, execute: 0,
    bladeSize: 1, bladeSpeed: 1, bladeDamageMult: 1,
    chainFork: 0, stun: 0, chainDamageMult: 1,
    blastPool: 0, blastChain: 0,
    dashTrail: 0, dashWave: false,
    fusionStorm: false, fusionCorona: false, fusionJuicio: false,
    fusionDanza: false, fusionCorazon: false, fusionCorriente: false,
    /* Árbol de Mejoras permanente */
    shardMult: 1, bossDamageMult: 1, startingCards: 0, rerollsBonus: 0,
    shieldDelay: 6, shieldRate: 6, shieldPush: false,
    /* Habilidades nuevas v0.8.0 */
    frostRadius: 0, frostSlow: 0, frostPulse: false,
    burnPower: 0, burnDuration: 0, burnSpread: false,
    poisonPower: 0, poisonMaxStacks: 0, poisonCloud: false,
    lifesteal: 0, lifestealCap: 0, lifestealEliteMult: 1,
    echoChance: 0, echoDamage: 0.35, echoEffects: false,
    gravityRadius: 0, gravityForce: 0, gravityPulse: false,
    furyDamage: 0, furyHaste: false,
    fusionHorizonte: false, fusionFiebre: false,
    fusionCoraza: false, fusionEcoHambriento: false,
    /* Sinergias Errante + fusión (v0.10.0, ver core/meta.js) */
    synergyJuicioKael: false,
    /* Sela (v0.11.0): brotes espinosos invocados. */
    sproutMax: 0, sproutDamageMult: 0.55, sproutDuration: 9,
    sproutCooldown: 3.2, sproutRange: 335, sproutPoison: 1,
    sproutWhip: 0, poisonDamageMult: 1,
    synergySelaFiebre: false, synergySelaHorizonte: false,
    /* Iona (v0.11.0): flechas largas que marcan. */
    markPower: 0, markDuration: 0, markCritBonus: 0, projLifeMult: 1,
    synergyIonaJuicio: false, synergyIonaTormenta: false
  };

  /* Economía v0.11.0: una run buena de 8 Guardianes da unas 520–580 ✧
     en Normal; el árbol completo cuesta 2380 ✧ (unas 4 runs buenas).
     Segunda Luz es el sumidero repetible de esquirlas. */
  AV.ECONOMY = {
    secondLightPrice: 450,
    treeTrunkCost: 580,
    treeBranchCost: 1800,
    treeFullPathCost: 2380
  };

  /* Tipos de enemigo: comportamiento distinto por tipo (ver engine.js). */
  /* v0.10.0: bastante más vida base para que las criaturas se vean y
     aguanten varios impactos (antes morían casi al aparecer). La XP
     sube un poco para compensar que caen más despacio. */
  AV.ENEMY_TYPES = {
    chaser:  { name: 'Acechador', hp: 34,  speed: 82,  damage: 8, radius: 16, xp: 1, color: '#f472b6', unlock: 0 },
    fast:    { name: 'Dardo',     hp: 22,  speed: 140, damage: 7,  radius: 12, xp: 1, color: '#fb923c', unlock: 35 },
    shooter: { name: 'Escupidor', hp: 50,  speed: 66,  damage: 10, radius: 16, xp: 4, color: '#a78bfa', unlock: 75 },
    tank:    { name: 'Coloso',    hp: 230, speed: 44,  damage: 18, radius: 30, xp: 7, color: '#f43f5e', unlock: 110 },
    boss:    { name: 'El Devorador Abisal', hp: 1100, speed: 78, damage: 15, radius: 52, xp: 30, color: '#e11d48', unlock: 240 }
  };

  /* Mejoras antiguas (hasta v0.7.1): ya no se venden. Solo se usan para
     calcular la devolución en esquirlas al migrar al árbol (save.js). */
  AV.LEGACY_UPGRADES = {
    base: [
      { id: 'vida', max: 5, baseCost: 25, growth: 1.7 },
      { id: 'dano', max: 5, baseCost: 30, growth: 1.7 },
      { id: 'velocidad', max: 5, baseCost: 20, growth: 1.7 },
      { id: 'experiencia', max: 5, baseCost: 25, growth: 1.7 },
      { id: 'arranque', max: 2, baseCost: 90, growth: 2.2 },
      { id: 'destino', max: 3, baseCost: 60, growth: 1.9 }
    ],
    byCharacter: {
      kael: [
        { id: 'luz-primera', max: 3, baseCost: 80, growth: 1.9 },
        { id: 'paso-errante', max: 3, baseCost: 70, growth: 1.9 }
      ],
      lyra: [
        { id: 'marea-conductora', max: 3, baseCost: 85, growth: 1.9 },
        { id: 'ojo-tormenta', max: 3, baseCost: 80, growth: 1.9 }
      ],
      bram: [
        { id: 'piel-ceniza', max: 3, baseCost: 85, growth: 1.9 },
        { id: 'corona-ceniza', max: 3, baseCost: 80, growth: 1.9 }
      ],
      nyx: [
        { id: 'filo-sombra', max: 3, baseCost: 90, growth: 1.9 },
        { id: 'paso-sombra', max: 3, baseCost: 80, growth: 1.9 }
      ],
      orin: [
        { id: 'polvora-vacio', max: 3, baseCost: 85, growth: 1.9 },
        { id: 'iman-alquimico', max: 3, baseCost: 75, growth: 1.9 }
      ]
    }
  };

  /* Árbol de Mejoras por Errante (v0.8.0): tronco común encadenado y dos
     ramas excluyentes de 4 nodos. Comprar el primer nodo de una rama
     bloquea la otra hasta reiniciar el árbol (devuelve todo lo gastado).
     effects: claves que aplica save.js sobre las stats de la run. */
  function node(id, icon, name, desc, cost, effects) {
    return { id: id, icon: icon, name: name, desc: desc, cost: cost, effects: effects };
  }
  AV.UPGRADE_TREE = {
    trunk: [
      node('tronco-vida', '♥', 'Corazón abisal', '+14 de vida máxima.', 40, { maxHp: 14 }),
      node('tronco-dano', '⚔', 'Filo eterno', '+7% de daño.', 55, { damageMult: 1.07 }),
      node('tronco-paso', '➤', 'Corriente ligera', '+4% de velocidad y +10% de imán.', 65,
        { speedMult: 1.04, magnetMult: 1.10 }),
      node('tronco-alma', '◎', 'Imán de almas', '+12% de experiencia.', 85, { xpMult: 1.12 }),
      node('tronco-despertar', '✦', 'Despertar', 'Empiezas cada run eligiendo 1 carta extra.', 190,
        { startingCards: 1 }),
      node('tronco-destino', '↻', 'Destino flexible', '+1 cambio de cartas en cada run.', 145,
        { rerollsBonus: 1 })
    ],
    branches: {
      kael: [
        { id: 'luz', name: 'Luz', icon: '☀', color: '#fbbf24', nodes: [
          node('kael-luz-1', '☀', 'Luz Primera', '+6% de daño y de cadencia.', 220,
            { damageMult: 1.06, fireRateMult: 1.06 }),
          node('kael-luz-2', '✦', 'Ojo claro', '+5% de crítico.', 350, { critChance: 0.05 }),
          node('kael-luz-3', '♛', 'Cazaguardianes', '+12% de daño contra Guardianes.', 520,
            { bossDamageMult: 1.12 }),
          node('kael-luz-4', '☀', 'Amanecer', '+12% de daño y cadencia, +10% contra Guardianes.', 710,
            { damageMult: 1.12, fireRateMult: 1.12, bossDamageMult: 1.10 })
        ] },
        { id: 'vacio', name: 'Vacío', icon: '◉', color: '#a78bfa', nodes: [
          node('kael-vacio-1', '♥', 'Piel del Vacío', '+22 de vida máxima y +0,3 de regeneración.', 220,
            { maxHp: 22, regen: 0.3 }),
          node('kael-vacio-2', '🛡', 'Velo hueco', 'Escudo de 25 que se regenera en calma.', 350,
            { shieldMax: 25 }),
          node('kael-vacio-3', '✧', 'Hambre paciente', '+15% de esquirlas y +10% de experiencia.', 520,
            { shardMult: 1.15, xpMult: 1.10 }),
          node('kael-vacio-4', '◉', 'Corazón hueco', '+30 de vida, escudo +25 y +1 carga de esquiva.', 710,
            { maxHp: 30, shieldMax: 25, dashCharges: 1 })
        ] }
      ],
      lyra: [
        { id: 'tormenta', name: 'Tormenta', icon: 'ϟ', color: '#38bdf8', nodes: [
          node('lyra-tormenta-1', 'ϟ', 'Marea Conductora', 'Rayo en cadena +30% de daño.', 220,
            { chainDamageMult: 1.30 }),
          node('lyra-tormenta-2', '◎', 'Ojo de la Tormenta', '+5% de crítico y +6% de cadencia.', 350,
            { critChance: 0.05, fireRateMult: 1.06 }),
          node('lyra-tormenta-3', 'ϟ', 'Trueno largo', 'El rayo aturde un poco más y +25% de daño en cadena.', 520,
            { chainDamageMult: 1.25, stun: 0.15 }),
          node('lyra-tormenta-4', '⚡', 'Reina de la Tormenta', '+10% de daño, +8% de crítico y +15% contra Guardianes.', 710,
            { damageMult: 1.10, critChance: 0.08, bossDamageMult: 1.15 })
        ] },
        { id: 'marea', name: 'Marea', icon: '≋', color: '#2dd4bf', nodes: [
          node('lyra-marea-1', '➤', 'Corriente viva', '+6% de velocidad y +20% de imán.', 220,
            { speedMult: 1.06, magnetMult: 1.20 }),
          node('lyra-marea-2', '🛡', 'Espuma guardiana', 'Escudo de 22 y +0,35 de regeneración.', 350,
            { shieldMax: 22, regen: 0.35 }),
          node('lyra-marea-3', '✧', 'Tesoro de la marea', '+15% de esquirlas y +12% de experiencia.', 520,
            { shardMult: 1.15, xpMult: 1.12 }),
          node('lyra-marea-4', '≋', 'Marea eterna', 'Esquiva un 18% más a menudo, +8% de velocidad y +8% de cadencia.', 710,
            { dashCdMult: 0.82, speedMult: 1.08, fireRateMult: 1.08 })
        ] }
      ],
      bram: [
        { id: 'muralla', name: 'Muralla', icon: '♜', color: '#f59e0b', nodes: [
          node('bram-muralla-1', '♜', 'Piel de Ceniza', '+26 de vida máxima y -4% de daño recibido.', 220,
            { maxHp: 26, armor: 0.04 }),
          node('bram-muralla-2', '✚', 'Brasa lenta', '+0,55 de regeneración.', 350, { regen: 0.55 }),
          node('bram-muralla-3', '🛡', 'Muro de ceniza', 'Escudo de 34 que se regenera en calma.', 520,
            { shieldMax: 34 }),
          node('bram-muralla-4', '♜', 'Muralla viva', '+40 de vida, -6% de daño recibido y escudo +26.', 710,
            { maxHp: 40, armor: 0.06, shieldMax: 26 })
        ] },
        { id: 'ceniza', name: 'Ceniza', icon: '✿', color: '#fb923c', nodes: [
          node('bram-ceniza-1', '✿', 'Corona de Ceniza', 'Cuchillas orbitales +25% de daño.', 220,
            { bladeDamageMult: 1.25 }),
          node('bram-ceniza-2', '✿', 'Filo ancho', 'Cuchillas +18% de tamaño y +15% de velocidad.', 350,
            { bladeSizeMult: 1.18, bladeSpeedMult: 1.15 }),
          node('bram-ceniza-3', '⚔', 'Golpe de fragua', '+9% de daño.', 520, { damageMult: 1.09 }),
          node('bram-ceniza-4', '🔥', 'Corona ardiente', 'Cuchillas +40% de daño y +15% contra Guardianes.', 710,
            { bladeDamageMult: 1.40, bossDamageMult: 1.15 })
        ] }
      ],
      nyx: [
        { id: 'sombra', name: 'Sombra', icon: '☾', color: '#e879f9', nodes: [
          node('nyx-sombra-1', '☾', 'Filo de Sombra', '+6% de crítico.', 220, { critChance: 0.06 }),
          node('nyx-sombra-2', '≫', 'Paso de Sombra', 'Esquiva un 14% más a menudo y +4% de velocidad.', 350,
            { dashCdMult: 0.86, speedMult: 1.04 }),
          node('nyx-sombra-3', '✦', 'Punto ciego', 'Daño crítico +45%.', 520, { critMult: 0.45 }),
          node('nyx-sombra-4', '☾', 'Noche cerrada', '+8% de crítico, daño crítico +40% y +1 carga de esquiva.', 710,
            { critChance: 0.08, critMult: 0.40, dashCharges: 1 })
        ] },
        { id: 'hambre', name: 'Hambre', icon: '◉', color: '#f43f5e', nodes: [
          node('nyx-hambre-1', '⚔', 'Apetito', '+8% de daño.', 220, { damageMult: 1.08 }),
          node('nyx-hambre-2', '♥', 'Sangre robada', '+18 de vida máxima y +0,4 de regeneración.', 350,
            { maxHp: 18, regen: 0.4 }),
          node('nyx-hambre-3', '✧', 'Botín oscuro', '+18% de esquirlas.', 520, { shardMult: 1.18 }),
          node('nyx-hambre-4', '◉', 'Hambre primera', '+12% de daño, +8% de cadencia y +15% contra Guardianes.', 710,
            { damageMult: 1.12, fireRateMult: 1.08, bossDamageMult: 1.15 })
        ] }
      ],
      orin: [
        { id: 'alquimia', name: 'Alquimia', icon: '⚗', color: '#34d399', nodes: [
          node('orin-alquimia-1', '✺', 'Pólvora del Vacío', 'Explosiones +30% de daño.', 220,
            { blastPowerMult: 1.30 }),
          node('orin-alquimia-2', '✺', 'Frasco grande', 'Explosiones +18% de radio.', 350,
            { blastRadiusMult: 1.18 }),
          node('orin-alquimia-3', '⚗', 'Mezcla inestable', '+8% de daño y +6% de crítico.', 520,
            { damageMult: 1.08, critChance: 0.06 }),
          node('orin-alquimia-4', '💥', 'Gran destilación', 'Explosiones +45% de daño y +15% contra Guardianes.', 710,
            { blastPowerMult: 1.45, bossDamageMult: 1.15 })
        ] },
        { id: 'gravedad', name: 'Gravedad', icon: '◎', color: '#818cf8', nodes: [
          node('orin-gravedad-1', '◎', 'Imán Alquímico', '+35% de imán y +8% de experiencia.', 220,
            { magnetMult: 1.35, xpMult: 1.08 }),
          node('orin-gravedad-2', '🛡', 'Órbita segura', 'Escudo de 24 y +6% de velocidad.', 350,
            { shieldMax: 24, speedMult: 1.06 }),
          node('orin-gravedad-3', '✧', 'Masa de tesoro', '+15% de esquirlas y +12% de experiencia.', 520,
            { shardMult: 1.15, xpMult: 1.12 }),
          node('orin-gravedad-4', '◉', 'Centro del Vacío', '+45% de imán, +1 cambio de cartas y escudo +24.', 710,
            { magnetMult: 1.45, rerollsBonus: 1, shieldMax: 24 })
        ] }
      ],
      sela: [
        { id: 'raiz', name: 'Raíz', icon: '❀', color: '#65a30d', nodes: [
          node('sela-raiz-1', '❀', 'Raíz viva', '+1 brote espinoso y brotes que duran +3 s.', 220,
            { sproutMax: 1, sproutDuration: 3 }),
          node('sela-raiz-2', '✿', 'Corteza espinosa', 'Brotes +35% de daño y azotan a los enemigos cercanos.', 350,
            { sproutDamageMult: 1.35, sproutWhip: 1 }),
          node('sela-raiz-3', '♥', 'Jardín paciente', 'Brotes un 25% más a menudo y +18 de vida máxima.', 520,
            { sproutCooldownMult: 0.75, maxHp: 18 }),
          node('sela-raiz-4', '♛', 'Madre de Espinas', '+1 brote, brotes +40% de daño y azote más fuerte.', 710,
            { sproutMax: 1, sproutDamageMult: 1.40, sproutWhip: 1 })
        ] },
        { id: 'veneno', name: 'Veneno', icon: '☠', color: '#a3e635', nodes: [
          node('sela-veneno-1', '☠', 'Esporas vivas', 'Los brotes aplican +1 acumulación de veneno.', 220,
            { sproutPoison: 1, poisonPowerAdd: 0.04, poisonMaxStacks: 2 }),
          node('sela-veneno-2', '☣', 'Veneno tejido', 'Veneno +35% de daño y los brotes envenenan más.', 350,
            { poisonDamageMult: 1.35, sproutPoison: 1 }),
          node('sela-veneno-3', '✦', 'Propagación', 'Al morir envenenado deja nube venenosa y +4% de crítico.', 520,
            { poisonCloud: true, critChance: 0.04 }),
          node('sela-veneno-4', '☠', 'Fiebre de raíz', 'Veneno +45%, brotes +25% de daño y +10% de daño.', 710,
            { poisonDamageMult: 1.45, sproutDamageMult: 1.25, damageMult: 1.10 })
        ] }
      ],
      iona: [
        { id: 'eclipse', name: 'Eclipse', icon: '☾', color: '#818cf8', nodes: [
          node('iona-eclipse-1', '☾', 'Marca profunda', 'Tu marca hace que reciban +8% de daño.', 220,
            { markPower: 0.08 }),
          node('iona-eclipse-2', '✦', 'Ojo del eclipse', '+6% de crítico y críticos a marcados +25%.', 350,
            { critChance: 0.06, markCritBonus: 0.25 }),
          node('iona-eclipse-3', '◐', 'Luna negra', 'La marca dura +2 s y +10% contra Guardianes.', 520,
            { markDuration: 2, bossDamageMult: 1.10 }),
          node('iona-eclipse-4', '☾', 'Eclipse total', 'Marca +10%, +8% de crítico y críticos a marcados +20%.', 710,
            { markPower: 0.10, critChance: 0.08, markCritBonus: 0.20 })
        ] },
        { id: 'alba', name: 'Alba', icon: '☀', color: '#fbbf24', nodes: [
          node('iona-alba-1', '☀', 'Primera luz', '+12% de cadencia.', 220,
            { fireRateMult: 1.12 }),
          node('iona-alba-2', '➤', 'Flecha larga', 'Perfora +1 enemigo y tus flechas vuelan más lejos.', 350,
            { pierce: 1, projLifeMult: 1.25, projSpeedMult: 1.15 }),
          node('iona-alba-3', '⚔', 'Vuelo certero', '+10% de daño y +6% de velocidad.', 520,
            { damageMult: 1.10, speedMult: 1.06 }),
          node('iona-alba-4', '♛', 'Amanecer armado', '+15% de cadencia, +12% de daño y perfora +1.', 710,
            { fireRateMult: 1.15, damageMult: 1.12, pierce: 1 })
        ] }
      ]
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = AV;
})(typeof window !== 'undefined' ? window : globalThis);

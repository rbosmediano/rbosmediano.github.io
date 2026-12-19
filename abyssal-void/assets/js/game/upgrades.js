/* Tu Nvl en partida: cartas 1 de 3 con gemas.
   Temporales: se apilan, se mantienen al seguir descendiendo y se
   reinician al morir/huir. Las 20 habilidades tienen máximo propio
   variable (2, 3 o 4), con hitos a mitad de camino y al máximo. Hay 10
   parejas de fusión que cubren las 20: con ambas en su máximo propio,
   la siguiente elección ofrece garantizada la carta de FUSIÓN, que
   sustituye a ambas conservando sus efectos, liberando espacio de
   build y cambiando su identidad visual. Las cartas favorecen lo ya
   poseído y la pareja de una habilidad avanzada, para que fusionar sea
   alcanzable a veces en un solo descenso y casi seguro en dos.
   Incompatibilidades (v0.8.0): pares opuestos que no pueden convivir en
   la misma run. Si llevas una, su opuesta nunca sale en cartas; la
   fusión hereda los bloqueos de sus dos componentes. Ninguna pareja de
   fusión es incompatible entre sí.
   Grados (v0.12.0): Normal 70%, Rara 20% (×1,5), Épica 8% (×2) y
   Dorada 2% (×3). El grado multiplica el efecto numérico de esa carta
   (la Dorada suma además +1 a su efecto discreto si lo tiene) sin
   cambiar niveles máximos ni recetas de fusión. */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};

  var MAX_LEVEL = 4; /* techo global; cada habilidad declara su máximo */

  /* Grados de carta: probabilidad por carta y multiplicador del efecto. */
  AV.CARD_GRADES = [
    { id: 'normal', name: 'Normal', icon: '◇', mult: 1, chance: 0.70, color: '#a5b4fc' },
    { id: 'rare', name: 'Rara', icon: '◆', mult: 1.5, chance: 0.20, color: '#22d3ee' },
    { id: 'epic', name: 'Épica', icon: '✦', mult: 2, chance: 0.08, color: '#c084fc' },
    { id: 'golden', name: 'Dorada', icon: '★', mult: 3, chance: 0.02, color: '#fbbf24' }
  ];
  function gradeById(id) {
    var found = AV.CARD_GRADES[0];
    AV.CARD_GRADES.forEach(function (g) { if (g.id === id) found = g; });
    return found;
  }
  function rollGrade(rng) {
    var roll = rng(), acc = 0, picked = AV.CARD_GRADES[0];
    AV.CARD_GRADES.forEach(function (g) {
      if (picked === AV.CARD_GRADES[0] && roll >= acc && roll < acc + g.chance) picked = g;
      acc += g.chance;
    });
    return picked;
  }
  function fmtMult(m) { return String(m).replace('.', ','); }
  function fmtNum(v) {
    var rounded = Math.round(v * 100) / 100;
    return String(rounded).replace('.', ',');
  }

  /* Pares opuestos: no pueden convivir en la misma run. */
  AV.INCOMPATIBLE = {
    llama: 'escarcha', escarcha: 'llama',
    veneno: 'rayo', rayo: 'veneno',
    drenaje: 'regen', regen: 'drenaje',
    eco: 'proyectil', proyectil: 'eco',
    gravedad: 'impulso', impulso: 'gravedad',
    furia: 'marea', marea: 'furia'
  };

  /* apply(stats, run, level): efecto al subir AL nivel indicado (1..máx. propio).
     descFor(level): efecto exacto de ese nivel, para la carta. */
  AV.RUN_UPGRADES = [
    { id: 'filo', icon: '⚔', name: 'Filo abisal', max: 4, fusionWith: 'critico',
      simple: 'Tus disparos hacen más daño.',
      levels: 'Máx. 4 · Nv2: perforan +1 enemigo. Nv4: al matar, a veces abres una grieta que daña en zona.',
      descFor: function (l) {
        if (l === 2) return '+21% de daño · HITO: tus proyectiles perforan +1 enemigo';
        if (l === 4) return '+21% de daño · HITO: al matar, a veces abres una grieta que daña en zona';
        return '+21% de daño';
      },
      apply: function (s, run, l) {
        s.damage *= 1.21;
        if (l === 2) s.pierce += 1;
        if (l === 4) s.riftOnKill = 0.38;
      } },
    { id: 'cadencia', icon: '≋', name: 'Cadencia voraz', max: 4, fusionWith: 'impulso',
      simple: 'Disparas más rápido.',
      levels: 'Máx. 4 · Nv2: ráfaga extra periódica. Nv4: ráfaga cada 3 descargas y más grande.',
      descFor: function (l) {
        if (l === 2) return '+16% de cadencia · HITO: cada 5ª descarga dispara +2 proyectiles en ráfaga';
        if (l === 3) return '+16% de cadencia · ráfaga cada 4 descargas con +2 proyectiles';
        if (l === 4) return '+16% de cadencia · HITO: ráfaga cada 3 descargas con +3 proyectiles';
        return '+16% de velocidad de disparo';
      },
      apply: function (s, run, l) {
        s.fireRate *= 1.16;
        if (l === 2) { s.burstEvery = 5; s.burstShots = 2; }
        if (l === 3) { s.burstEvery = 4; s.burstShots = 2; }
        if (l === 4) { s.burstEvery = 3; s.burstShots = 3; }
      } },
    { id: 'proyectil', icon: '✸', name: 'Proyectil extra', max: 2, fusionWith: 'rayo',
      simple: 'Disparas un proyectil más cada vez.',
      levels: 'Máx. 2 · Nv1: +1 proyectil que busca un poco. Nv2: otro más, busca mejor, pega más y se divide.',
      descFor: function (l) {
        if (l === 1) return '+1 proyectil · HITO: tus proyectiles buscan un poco a los enemigos visibles';
        return '+1 proyectil · HITO: buscan mejor, +55% de daño y al impactar se dividen en dos';
      },
      apply: function (s, run, l) {
        s.projectiles += 1;
        if (l === 1) s.homing = Math.max(s.homing, 1.8);
        if (l === 2) {
          s.homing = Math.max(s.homing, 4.2);
          s.projDamageMult *= 1.55; s.projSpeedMult *= 1.25;
          s.split = 2;
        }
      } },
    { id: 'botas', icon: '➤', name: 'Botas de corriente', max: 3, fusionWith: 'iman',
      simple: 'Te mueves más rápido.',
      levels: 'Máx. 3 · Nv2: dejas una estela que daña y ralentiza. Nv3: estela más fuerte y esquiva más a menudo.',
      descFor: function (l) {
        if (l === 2) return '+15% de velocidad · HITO: dejas una estela que daña y ralentiza';
        if (l === 3) return '+15% de velocidad · HITO: estela más fuerte y esquiva un 20% más a menudo';
        return '+15% de velocidad de movimiento';
      },
      apply: function (s, run, l) {
        s.speed *= 1.15;
        if (l === 2) s.trail = Math.max(s.trail, 1);
        if (l === 3) { s.trail = 2; s.dashCdMult *= 0.8; }
      } },
    { id: 'corazon', icon: '♥', name: 'Corazón profundo', max: 4, fusionWith: 'regen',
      simple: 'Más vida máxima y te curas al elegirla.',
      levels: 'Máx. 4 · Nv2: escudo que se regenera en calma. Nv4: escudo mayor y onda al romperse.',
      descFor: function (l) {
        if (l === 2) return '+27 de vida máxima y te curas 27 · HITO: escudo de 14 que se regenera sin recibir daño';
        if (l === 3) return '+27 de vida máxima y te curas 27 · escudo +14';
        if (l === 4) return '+27 de vida máxima y te curas 27 · HITO: escudo +16 y al romperse emite una onda';
        return '+27 de vida máxima y te curas 27';
      },
      apply: function (s, run, l) {
        s.maxHp += 27;
        run.hp = Math.min(s.maxHp, run.hp + 27);
        if (l === 2) { s.shieldMax += 14; run.shield = Math.max(run.shield || 0, 14); }
        if (l === 3) { s.shieldMax += 14; run.shield = (run.shield || 0) + 14; }
        if (l === 4) { s.shieldMax += 16; s.shieldBurst = true; run.shield = (run.shield || 0) + 16; }
      } },
    { id: 'regen', icon: '✚', name: 'Regeneración', max: 3, fusionWith: 'corazon',
      simple: 'Recuperas vida poco a poco.',
      levels: 'Máx. 3 · Nv2: la curación sobrante se vuelve escudo. Nv3: a poca vida, pulso curativo con onda.',
      descFor: function (l) {
        if (l === 2) return '+1,15 de vida/s · HITO: la curación sobrante se convierte en escudo';
        if (l === 3) return '+1,15 de vida/s · HITO: a poca vida, pulso curativo con onda cada 8 s';
        return '+1,15 de vida por segundo';
      },
      apply: function (s, run, l) {
        s.regen += 1.15;
        if (l === 2) s.overhealShield = Math.max(s.overhealShield, 20);
        if (l === 3) s.regenPulse = true;
      } },
    { id: 'iman', icon: '◎', name: 'Imán de gemas', max: 3, fusionWith: 'botas',
      simple: 'Las gemas vienen a ti desde más lejos.',
      levels: 'Máx. 3 · Nv2: tu imán daña a los enemigos cercanos. Nv3: pulso que atrae gemas y empuja enemigos.',
      descFor: function (l) {
        if (l === 2) return '+50% de radio de imán · HITO: tu imán daña a los enemigos cercanos';
        if (l === 3) return '+50% de radio de imán · HITO: pulso de vacío que atrae gemas y empuja enemigos';
        return '+50% de radio para atraer gemas';
      },
      apply: function (s, run, l) {
        s.magnet *= 1.5;
        if (l === 2) s.magnetDamage = Math.max(s.magnetDamage, 8);
        if (l === 3) { s.magnetDamage = Math.max(s.magnetDamage, 12); s.voidPulse = true; }
      } },
    { id: 'critico', icon: '✦', name: 'Ojo crítico', max: 3, fusionWith: 'filo',
      simple: 'A veces tus golpes pegan el doble.',
      levels: 'Máx. 3 · Nv2: tus críticos explotan en zona. Nv3: críticos más fuertes y ejecutas enemigos débiles.',
      descFor: function (l) {
        if (l === 2) return '+11% de crítico · HITO: tus críticos explotan en zona';
        if (l === 3) return '+11% de crítico · HITO: daño crítico +80% y ejecutas enemigos débiles';
        return '+11% de probabilidad de crítico (×2)';
      },
      apply: function (s, run, l) {
        s.critChance += 0.11;
        if (l === 2) s.critBlast = Math.max(s.critBlast, 1);
        if (l === 3) { s.critMult += 0.8; s.critBlast = 2; s.execute = 0.15; }
      } },
    { id: 'cuchillas', icon: '✿', name: 'Cuchilla orbital', max: 4, fusionWith: 'explosion',
      simple: 'Una cuchilla gira a tu alrededor y corta.',
      levels: 'Máx. 4 · Nv2: cuchillas más grandes y rápidas. Nv4: cuatro cuchillas enormes y muy rápidas.',
      descFor: function (l) {
        if (l === 2) return '+1 cuchilla · HITO: cuchillas más grandes, rápidas y con más daño';
        if (l === 3) return '+1 cuchilla · cuchillas aún más grandes y rápidas';
        if (l === 4) return '+1 cuchilla · HITO: cuchillas enormes, muy rápidas y con mucho más daño';
        return '+1 cuchilla girando a tu alrededor';
      },
      apply: function (s, run, l) {
        s.blades += 1;
        if (l === 2) {
          s.bladeSize = Math.max(s.bladeSize, 1.35);
          s.bladeSpeed = Math.max(s.bladeSpeed, 1.2);
          s.bladeDamageMult *= 1.2;
        }
        if (l === 3) {
          s.bladeSize = Math.max(s.bladeSize, 1.65);
          s.bladeSpeed = Math.max(s.bladeSpeed, 1.45);
          s.bladeDamageMult *= 1.3;
        }
        if (l === 4) { s.bladeSize = 2; s.bladeSpeed = 1.7; s.bladeDamageMult *= 1.35; }
      } },
    { id: 'rayo', icon: 'ϟ', name: 'Rayo en cadena', max: 3, fusionWith: 'proyectil',
      simple: 'Tus impactos saltan a otro enemigo.',
      levels: 'Máx. 3 · Nv2: el rayo se bifurca y aturde. Nv3: aturde más y pega más.',
      descFor: function (l) {
        if (l === 2) return 'El rayo salta a +2 enemigos · HITO: se bifurca y aturde un instante';
        if (l === 3) return 'El rayo salta a +2 enemigos · HITO: aturdimiento más largo y rayo con más daño';
        return 'Tus impactos saltan a +1 enemigo';
      },
      apply: function (s, run, l) {
        s.chain += (l === 1 ? 1 : 2);
        if (l === 2) { s.chainFork = Math.max(s.chainFork, 1); s.stun = Math.max(s.stun, 0.4); }
        if (l === 3) { s.chainFork = 2; s.stun = 0.8; s.chainDamageMult *= 1.5; }
      } },
    { id: 'explosion', icon: '✺', name: 'Explosión abisal', max: 3, fusionWith: 'cuchillas',
      simple: 'Los enemigos explotan al morir.',
      levels: 'Máx. 3 · Nv2: las explosiones dejan un charco dañino. Nv3: charcos grandes y explosiones en cadena.',
      descFor: function (l) {
        if (l === 2) return 'Explosiones mucho más fuertes · HITO: dejan un charco que sigue dañando';
        if (l === 3) return 'Explosiones mucho más fuertes · HITO: charcos grandes y explosiones en cadena';
        return 'Los enemigos explotan al morir dañando a los cercanos';
      },
      apply: function (s, run, l) {
        s.blast += (l === 2 ? 1 : 2);
        if (l === 2) s.blastPool = Math.max(s.blastPool, 1);
        if (l === 3) { s.blastPool = 2; s.blastChain = 0.35; }
      } },
    { id: 'impulso', icon: '≫', name: 'Impulso fugaz', max: 2, fusionWith: 'cadencia',
      simple: 'Esquivas más a menudo.',
      levels: 'Máx. 2 · Nv1: esquiva mucho más a menudo y deja estela. Nv2: +1 carga y onda al esquivar.',
      descFor: function (l) {
        if (l === 1) return 'Esquiva un 36% más a menudo · HITO: tu esquiva deja una estela dañina';
        return 'Esquiva un 36% más a menudo · HITO: +1 carga de esquiva, estela fuerte y onda al esquivar';
      },
      apply: function (s, run, l) {
        s.dashCdMult *= 0.64;
        if (l === 1) s.dashTrail = Math.max(s.dashTrail, 1);
        if (l === 2) { s.dashTrail = 2; s.dashWave = true; s.dashCharges += 1; run.dashStock += 1; }
      } },
    { id: 'escarcha', icon: '❄', name: 'Escarcha profunda', max: 3, fusionWith: 'gravedad',
      simple: 'Un aura de frío a tu alrededor ralentiza a los enemigos cercanos.',
      levels: 'Máx. 3 · Nv2: aura más grande y más lenta. Nv3: pulsos que congelan un instante a los muy cercanos (a los Guardianes solo los ralentiza).',
      descFor: function (l) {
        if (l === 2) return 'Aura de frío mayor: ralentiza un 38% · HITO: los enemigos cercanos casi se paran';
        if (l === 3) return 'Aura máxima: ralentiza un 48% · HITO: pulso de congelación a los muy cercanos';
        return 'Aura de frío: ralentiza un 28% a los enemigos cercanos';
      },
      apply: function (s, run, l) {
        if (l === 1) { s.frostRadius = 150; s.frostSlow = 0.28; }
        if (l === 2) { s.frostRadius = 185; s.frostSlow = 0.38; }
        if (l === 3) { s.frostRadius = 215; s.frostSlow = 0.48; s.frostPulse = true; }
      } },
    { id: 'llama', icon: '🔥', name: 'Llama hambrienta', max: 4, fusionWith: 'veneno',
      simple: 'Tus impactos prenden fuego: el enemigo sigue quemándose unos segundos.',
      levels: 'Máx. 4 · Nv2: quema más y dura más. Nv4: al morir quemado, la llama salta a los enemigos cercanos.',
      descFor: function (l) {
        if (l === 2) return 'Quemadura más fuerte y larga · HITO: el fuego muerde de verdad';
        if (l === 3) return 'Quemadura muy fuerte y larga';
        if (l === 4) return 'Quemadura máxima · HITO: al morir quemado, la llama se extiende a los cercanos';
        return 'Tus impactos queman durante 2,2 s';
      },
      apply: function (s, run, l) {
        if (l === 1) { s.burnPower = 0.24; s.burnDuration = 2.2; }
        if (l === 2) { s.burnPower = 0.42; s.burnDuration = 2.8; }
        if (l === 3) { s.burnPower = 0.62; s.burnDuration = 3.4; }
        if (l === 4) { s.burnPower = 0.88; s.burnDuration = 4.2; s.burnSpread = true; }
      } },
    { id: 'veneno', icon: '☠', name: 'Veneno de esporas', max: 4, fusionWith: 'llama',
      simple: 'Tus impactos envenenan y el veneno se acumula golpe a golpe.',
      levels: 'Máx. 4 · Nv2: más daño y más acumulaciones. Nv4: al morir envenenado deja una nube venenosa.',
      descFor: function (l) {
        if (l === 2) return 'Veneno más fuerte, hasta 5 acumulaciones · HITO: cada golpe suma';
        if (l === 3) return 'Veneno muy fuerte, hasta 7 acumulaciones';
        if (l === 4) return 'Veneno máximo, hasta 10 acumulaciones · HITO: nube venenosa al morir envenenado';
        return 'Tus impactos envenenan, hasta 3 acumulaciones';
      },
      apply: function (s, run, l) {
        if (l === 1) { s.poisonPower = 0.07; s.poisonMaxStacks = 3; }
        if (l === 2) { s.poisonPower = 0.11; s.poisonMaxStacks = 5; }
        if (l === 3) { s.poisonPower = 0.16; s.poisonMaxStacks = 7; }
        if (l === 4) { s.poisonPower = 0.22; s.poisonMaxStacks = 10; s.poisonCloud = true; }
      } },
    { id: 'marea', icon: '🌊', name: 'Escudo de marea', max: 3, fusionWith: 'drenaje',
      simple: 'Un escudo absorbe daño por ti y se recarga si dejas de recibir golpes.',
      levels: 'Máx. 3 · Nv2: escudo mayor y recarga más rápida. Nv3: al romperse empuja a los enemigos cercanos.',
      descFor: function (l) {
        if (l === 2) return 'Escudo +30 y recarga rápida · HITO: vuelve antes a protegerte';
        if (l === 3) return 'Escudo +38 · HITO: al romperse, la marea empuja a los enemigos cercanos';
        return 'Escudo de 24 que se recarga tras 4 s sin recibir daño';
      },
      apply: function (s, run, l) {
        var gain = l === 1 ? 24 : l === 2 ? 30 : 38;
        s.shieldMax += gain;
        run.shield = Math.min(s.shieldMax, (run.shield || 0) + gain);
        s.shieldDelay = Math.min(s.shieldDelay, l === 1 ? 4 : l === 2 ? 3.5 : 3);
        s.shieldRate = Math.max(s.shieldRate, l === 1 ? 10 : l === 2 ? 13 : 16);
        if (l === 3) s.shieldPush = true;
      } },
    { id: 'drenaje', icon: '🩸', name: 'Drenaje del Vacío', max: 3, fusionWith: 'marea',
      simple: 'Robas un poco de vida con el daño que haces, con un tope por segundo.',
      levels: 'Máx. 3 · Nv2: robas más y el tope sube. Nv3: robas más contra élites y Guardianes.',
      descFor: function (l) {
        if (l === 2) return 'Robas el 5% del daño (tope 4,5 vida/s) · HITO: el Vacío te alimenta';
        if (l === 3) return 'Robas el 7% del daño (tope 6 vida/s) · HITO: robas el doble contra élites y Guardianes';
        return 'Robas el 3,5% del daño como vida (tope 3 vida/s)';
      },
      apply: function (s, run, l) {
        if (l === 1) { s.lifesteal = 0.035; s.lifestealCap = 3; }
        if (l === 2) { s.lifesteal = 0.05; s.lifestealCap = 4.5; }
        if (l === 3) { s.lifesteal = 0.07; s.lifestealCap = 6; s.lifestealEliteMult = 2; }
      } },
    { id: 'eco', icon: '👻', name: 'Eco espectral', max: 3, fusionWith: 'furia',
      simple: 'A veces tu disparo se repite como un eco más débil.',
      levels: 'Máx. 3 · Nv2: eco más frecuente y fuerte. Nv3: el eco también quema, envenena y encadena rayos.',
      descFor: function (l) {
        if (l === 2) return '32% de eco con el 45% de daño · HITO: tu sombra dispara contigo';
        if (l === 3) return '42% de eco con el 55% de daño · HITO: el eco aplica tus efectos de impacto';
        return '22% de probabilidad de eco con el 35% de daño';
      },
      apply: function (s, run, l) {
        if (l === 1) { s.echoChance = 0.22; s.echoDamage = 0.35; }
        if (l === 2) { s.echoChance = 0.32; s.echoDamage = 0.45; }
        if (l === 3) { s.echoChance = 0.42; s.echoDamage = 0.55; s.echoEffects = true; }
      } },
    { id: 'gravedad', icon: '◉', name: 'Gravedad menor', max: 3, fusionWith: 'escarcha',
      simple: 'Atraes a los enemigos cercanos y los juntas en grupo.',
      levels: 'Máx. 3 · Nv2: atrae desde más lejos y con más fuerza. Nv3: pulsos que juntan a los enemigos de golpe.',
      descFor: function (l) {
        if (l === 2) return 'Gravedad mayor y más fuerte · HITO: los grupos se forman solos';
        if (l === 3) return 'Gravedad máxima · HITO: pulsos periódicos que juntan a los enemigos';
        return 'Atraes a los enemigos cercanos hacia ti';
      },
      apply: function (s, run, l) {
        if (l === 1) { s.gravityRadius = 210; s.gravityForce = 55; }
        if (l === 2) { s.gravityRadius = 260; s.gravityForce = 85; }
        if (l === 3) { s.gravityRadius = 305; s.gravityForce = 120; s.gravityPulse = true; }
      } },
    { id: 'furia', icon: '💢', name: 'Furia del Hambre', max: 3, fusionWith: 'eco',
      simple: 'Cuanta menos vida tienes, más daño haces.',
      levels: 'Máx. 3 · Nv2: el bonus máximo sube. Nv3: a poca vida también disparas y te mueves más rápido.',
      descFor: function (l) {
        if (l === 2) return 'Hasta +55% de daño a poca vida · HITO: herido, pegas como un Guardián';
        if (l === 3) return 'Hasta +80% de daño a poca vida · HITO: a poca vida, más cadencia y velocidad';
        return 'Hasta +35% de daño cuanta menos vida tengas';
      },
      apply: function (s, run, l) {
        if (l === 1) s.furyDamage = 0.35;
        if (l === 2) s.furyDamage = 0.55;
        if (l === 3) { s.furyDamage = 0.80; s.furyHaste = true; }
      } }

  ];

  /* Carta de relleno cuando todo está al máximo o fusionado. */
  AV.FALLBACK_UPGRADE = {
    id: 'botin', icon: '✧', name: 'Botín abisal', max: 999,
    descFor: function () { return 'Te curas 40 y ganas +10 esquirlas si aseguras el botín'; },
    apply: function (s, run) { run.hp = Math.min(s.maxHp, run.hp + 40); run.bonusShards += 10; }
  };

  /* Las 10 fusiones: parejas que cubren las 20 habilidades. Al fusionar
     se conservan todos los efectos ya ganados y se añade el evolucionado. */
  AV.FUSIONS = [
    { id: 'tormenta-fragmentos', icon: '◆', name: 'Tormenta de Fragmentos',
      pair: ['proyectil', 'rayo'],
      visual: 'cristal-violeta',
      desc: 'FUSIÓN: tus proyectiles encadenan rayos al impactar y se dividen más.',
      apply: function (s) { s.fusionStorm = true; s.chain += 2; s.split = Math.max(s.split, 2); } },
    { id: 'corona-detonante', icon: '♛', name: 'Corona Detonante',
      pair: ['cuchillas', 'explosion'],
      visual: 'nucleos-incandescentes',
      desc: 'FUSIÓN: tus cuchillas orbitales detonan periódicamente en zona.',
      apply: function (s) { s.fusionCorona = true; } },
    { id: 'juicio-vacio', icon: '⚖', name: 'Juicio del Vacío',
      pair: ['critico', 'filo'],
      visual: 'hojas-negro-doradas',
      desc: 'FUSIÓN: tus críticos abren grietas, ejecutan enemigos débiles y hieren más a Guardianes.',
      apply: function (s) { s.fusionJuicio = true; s.execute = Math.max(s.execute, 0.25); s.riftOnKill = Math.max(s.riftOnKill, 0.5); } },
    { id: 'danza-marea', icon: '∿', name: 'Danza de la Marea',
      pair: ['cadencia', 'impulso'],
      visual: 'cintas-marea',
      desc: 'FUSIÓN: esquivar dispara una descarga en abanico y disparar recarga tu esquiva.',
      apply: function (s) { s.fusionDanza = true; } },
    { id: 'corazon-eterno', icon: '☀', name: 'Corazón Eterno',
      pair: ['corazon', 'regen'],
      visual: 'aura-dorada',
      desc: 'FUSIÓN: escudo grande que se regenera rápido y pulso curativo con onda.',
      apply: function (s, run) {
        s.fusionCorazon = true; s.shieldMax += 40; s.shieldBurst = true;
        s.regenPulse = true; s.overhealShield = Math.max(s.overhealShield, 45);
        run.shield = (run.shield || 0) + 40;
      } },
    { id: 'corriente-abisal', icon: '🌀', name: 'Corriente Abisal',
      pair: ['botas', 'iman'],
      visual: 'espiral-gemas',
      desc: 'FUSIÓN: moverte atrae gemas que orbitan dañando; recogerlas te da impulso.',
      apply: function (s) { s.fusionCorriente = true; s.magnetDamage = Math.max(s.magnetDamage, 12); } },
    { id: 'horizonte-helado', icon: '◐', name: 'Horizonte helado',
      pair: ['escarcha', 'gravedad'],
      visual: 'anillo-hielo-gravedad',
      desc: 'FUSIÓN: juntas a los enemigos y los congelas y ralentizas en pulsos.',
      apply: function (s) {
        s.fusionHorizonte = true;
        s.frostRadius = Math.max(s.frostRadius, 245);
        s.frostSlow = Math.max(s.frostSlow, 0.55);
        s.frostPulse = true; s.gravityPulse = true;
        s.gravityForce = Math.max(s.gravityForce, 150);
      } },
    { id: 'fiebre-vacio', icon: '☣', name: 'Fiebre del Vacío',
      pair: ['llama', 'veneno'],
      visual: 'llamas-plaga',
      desc: 'FUSIÓN: quemadura y veneno se potencian; al morir, el enemigo estalla y contagia ambos.',
      apply: function (s) {
        s.fusionFiebre = true;
        s.burnPower = Math.max(s.burnPower, 1.05);
        s.poisonPower = Math.max(s.poisonPower, 0.26);
        s.burnSpread = true; s.poisonCloud = true;
      } },
    { id: 'coraza-voraz', icon: '♜', name: 'Coraza voraz',
      pair: ['marea', 'drenaje'],
      visual: 'escudo-fauces',
      desc: 'FUSIÓN: el daño que absorbe tu escudo te cura un poco y drenar recarga el escudo.',
      apply: function (s, run) {
        s.fusionCoraza = true;
        s.shieldMax += 30; s.shieldPush = true;
        s.shieldDelay = Math.min(s.shieldDelay, 2.5);
        s.shieldRate = Math.max(s.shieldRate, 18);
        run.shield = Math.min(s.shieldMax, (run.shield || 0) + 30);
      } },
    { id: 'eco-hambriento', icon: '☾', name: 'Eco hambriento',
      pair: ['eco', 'furia'],
      visual: 'doble-espectral',
      desc: 'FUSIÓN: ecos más fuertes y frecuentes a poca vida; matar con un eco te da un impulso breve.',
      apply: function (s) {
        s.fusionEcoHambriento = true;
        s.echoChance = Math.max(s.echoChance, 0.5);
        s.echoDamage = Math.max(s.echoDamage, 0.65);
        s.echoEffects = true;
      } }
  ];

  /* Efecto actual en una frase, para la ventana de pausa. */
  var SUMMARIES = {
    filo: function (l) { return 'Daño +' + Math.round((Math.pow(1.21, l) - 1) * 100) + '%' +
      (l >= 4 ? ' · perfora y abre grietas' : l >= 2 ? ' · perfora +1' : ''); },
    cadencia: function (l) { return 'Cadencia +' + Math.round((Math.pow(1.16, l) - 1) * 100) + '%' +
      (l >= 4 ? ' · ráfaga cada 3' : l >= 2 ? ' · ráfaga periódica' : ''); },
    proyectil: function (l) { return '+' + l + ' proyectiles' +
      (l >= 2 ? ' · buscan y se dividen' : ' · buscan un poco'); },
    botas: function (l) { return 'Velocidad +' + Math.round((Math.pow(1.15, l) - 1) * 100) + '%' +
      (l >= 2 ? ' · estela dañina' : ''); },
    corazon: function (l) { return '+' + (l * 27) + ' de vida máxima' +
      (l >= 4 ? ' · escudo 44 con onda' : l >= 2 ? ' · escudo regenerativo' : ''); },
    regen: function (l) { return '+' + (l * 1.15).toFixed(2).replace('.', ',').replace(/0$/, '') + ' de vida/s' +
      (l >= 3 ? ' · pulso curativo' : l >= 2 ? ' · exceso a escudo' : ''); },
    iman: function (l) { return 'Imán +' + Math.round((Math.pow(1.5, l) - 1) * 100) + '%' +
      (l >= 3 ? ' · pulso de vacío' : l >= 2 ? ' · daña cercanos' : ''); },
    critico: function (l) { return 'Crítico +' + (l * 11) + '%' +
      (l >= 3 ? ' · explota y ejecuta' : l >= 2 ? ' · críticos explosivos' : ''); },
    cuchillas: function (l) { return l + ' cuchillas orbitales' +
      (l >= 4 ? ' · enormes y rápidas' : l >= 2 ? ' · grandes y rápidas' : ''); },
    rayo: function (l) { return 'Rayo salta a ' + [0, 1, 3, 5][l] + ' enemigos' +
      (l >= 2 ? ' · se bifurca y aturde' : ''); },
    explosion: function (l) { return 'Explosiones nivel ' + [0, 2, 3, 5][l] +
      (l >= 3 ? ' · charcos y cadena' : l >= 2 ? ' · deja charcos' : ''); },
    impulso: function (l) { return 'Esquiva ' + Math.round((1 - Math.pow(0.64, l)) * 100) + '% más a menudo' +
      (l >= 2 ? ' · +1 carga y onda' : ' · estela dañina'); },
    escarcha: function (l) { return 'Aura de frío: ralentiza ' + [0, 28, 38, 48][l] + '%' +
      (l >= 3 ? ' · pulso de congelación' : ''); },
    llama: function (l) { return 'Quemadura nivel ' + l + '/4' +
      (l >= 4 ? ' · se extiende al morir' : ''); },
    veneno: function (l) { return 'Veneno hasta ' + [0, 3, 5, 7, 10][l] + ' acumulaciones' +
      (l >= 4 ? ' · nube al morir' : ''); },
    marea: function (l) { return 'Escudo de marea nivel ' + l + ' · recarga rápida' +
      (l >= 3 ? ' · empuja al romperse' : ''); },
    drenaje: function (l) { return 'Robas vida al dañar (tope ' + [0, 3, '4,5', 6][l] + '/s)' +
      (l >= 3 ? ' · más contra élites y Guardianes' : ''); },
    eco: function (l) { return 'Eco ' + [0, 22, 32, 42][l] + '% de probabilidad' +
      (l >= 3 ? ' · aplica tus efectos' : ''); },
    gravedad: function (l) { return 'Atraes enemigos cercanos nivel ' + l +
      (l >= 3 ? ' · pulsos que los juntan' : ''); },
    furia: function (l) { return 'Hasta +' + [0, 35, 55, 80][l] + '% de daño a poca vida' +
      (l >= 3 ? ' · más cadencia y velocidad' : ''); },
    botin: function (l) { return 'Botín cobrado ×' + l; }
  };


  /* Texto de la carta con el efecto REAL ya multiplicado por su grado. */
  function descForCard(card, level) {
    var grade = gradeById(card && card.grade);
    var m = grade.mult;
    var fusion = card && fusionById(card.id);
    if (fusion) {
      if (m <= 1) return fusion.desc;
      var bonus = grade.id === 'golden'
        ? 'Bonus Dorada: +20% de daño, +10% de cadencia y +30 de vida y escudo.'
        : grade.id === 'epic'
        ? 'Bonus Épica: +12% de daño y +6% de cadencia.'
        : 'Bonus Rara: +6% de daño.';
      return fusion.desc + ' Efecto numérico ×' + fmtMult(m) + '. ' + bonus;
    }
    if (!card || card.id === 'botin') {
      return 'Te curas ' + Math.round(40 * m) + ' y ganas +' +
        Math.round(10 * m) + ' esquirlas si aseguras el botín';
    }
    if (m <= 1) return card.descFor(level);
    var pct = function (v) { return fmtNum(v * m); };
    var gold = grade.id === 'golden';
    switch (card.id) {
      case 'filo':
        return '+' + pct(21) + '% de daño' +
          (level === 2 ? ' · HITO: tus proyectiles perforan +' + (gold ? 2 : 1) + ' enemigos'
          : level === 4 ? ' · HITO: al matar, a veces abres una grieta que daña en zona'
          : gold ? ' · Dorada: perforas +1 enemigo' : '');
      case 'cadencia':
        return '+' + pct(16) + '% de cadencia' +
          (level >= 2 ? ' · ráfaga periódica' + (gold ? ' con +1 proyectil extra' : '') : '');
      case 'proyectil':
        return '+' + (gold ? 2 : 1) + ' proyectiles · buscan a los enemigos visibles' +
          (level >= 2 ? ', +' + pct(55) + '% de daño y se dividen al impactar' : '') +
          ' · +' + (gold ? 12 : grade.id === 'epic' ? 8 : 4) + '% de daño de grado';
      case 'botas':
        return '+' + pct(15) + '% de velocidad' +
          (level >= 2 ? ' · HITO: dejas una estela que daña y ralentiza' : '') +
          (level >= 3 ? ' · esquiva un ' + Math.min(60, 20 * m) + '% más a menudo' : '');
      case 'corazon': {
        var shield = level === 2 ? 14 : level === 3 ? 14 : level === 4 ? 16 : 0;
        return '+' + Math.round(27 * m) + ' de vida máxima y te curas ' +
          Math.round(27 * m) +
          (shield ? ' · escudo +' + Math.round(shield * m) + ' regenerativo' : '') +
          (level >= 4 ? ' y onda al romperse' : '');
      }
      case 'regen':
        return '+' + fmtNum(1.15 * m) + ' de vida por segundo' +
          (level >= 2 ? ' · el exceso se convierte en escudo' : '') +
          (level >= 3 ? ' · pulso curativo a poca vida' : '');
      case 'iman':
        return '+' + pct(50) + '% de radio de imán' +
          (level >= 2 ? ' · tu imán daña a los cercanos (×' + fmtMult(m) + ')' : '') +
          (level >= 3 ? ' · pulso de vacío' : '');
      case 'critico':
        return '+' + pct(11) + '% de crítico' +
          (level >= 2 ? ' · tus críticos explotan en zona' : '') +
          (level >= 3 ? ' · daño crítico +' + pct(80) + '% y ejecutas débiles' : '');
      case 'cuchillas':
        return '+' + (gold ? 2 : 1) + ' cuchillas orbitales · tamaño, velocidad y daño ×' +
          fmtMult(m) + ' en esta carta';
      case 'rayo':
        return 'El rayo salta a +' + ((level === 1 ? 1 : 2) + (gold ? 1 : 0)) +
          ' enemigos' + (level >= 2 ? ' · se bifurca, aturde y pega ×' + fmtMult(m) : '') +
          ' · +' + (gold ? 12 : grade.id === 'epic' ? 8 : 4) + '% de daño de grado';
      case 'explosion':
        return 'Explosiones ×' + fmtMult(m) + ' de fuertes' +
          (level >= 2 ? ' · dejan charco dañino' : '') +
          (level >= 3 ? ' · charcos grandes y cadena' : '') +
          (gold ? ' · Dorada: +1 nivel de explosión' : '');
      case 'impulso': {
        var reduction = Math.min(75, 36 * m);
        return 'Esquiva un ' + fmtNum(reduction) + '% más a menudo · estela dañina' +
          (level >= 2 ? ' · +1 carga y onda al esquivar' : '') +
          (gold ? ' · Dorada: +1 carga extra' : '');
      }
      case 'escarcha': {
        var slow = Math.min(70, [0, 28, 38, 48][level] * m);
        return 'Aura de frío ×' + fmtMult(m) + ': ralentiza un ' + fmtNum(slow) +
          '% a los cercanos' + (level >= 3 ? ' · pulso de congelación' : '');
      }
      case 'llama':
        return 'Quemadura ×' + fmtMult(m) + ' de fuerte y larga' +
          (level >= 4 ? ' · al morir quemado, la llama se extiende' : '');
      case 'veneno':
        return 'Veneno ×' + fmtMult(m) + ', hasta ' +
          ([0, 3, 5, 7, 10][level] + (gold ? 1 : 0)) + ' acumulaciones' +
          (level >= 4 ? ' · nube venenosa al morir envenenado' : '');
      case 'marea': {
        var gain = [0, 24, 30, 38][level];
        return 'Escudo +' + Math.round(gain * m) + ' que se recarga en calma' +
          (level >= 3 ? ' · al romperse empuja a los cercanos' : '');
      }
      case 'drenaje':
        return 'Robas el ' + fmtNum([0, 3.5, 5, 7][level] * m) +
          '% del daño (tope ' + fmtNum([0, 3, 4.5, 6][level] * m) + ' vida/s)' +
          (level >= 3 ? ' · más contra élites y Guardianes' : '');
      case 'eco':
        return fmtNum(Math.min(75, [0, 22, 32, 42][level] * m)) +
          '% de eco con el ' + fmtNum(Math.min(90, [0, 35, 45, 55][level] * m)) +
          '% de daño' + (level >= 3 ? ' · aplica tus efectos' : '');
      case 'gravedad':
        return 'Gravedad ×' + fmtMult(m) + ': atraes y juntas a los cercanos' +
          (level >= 3 ? ' · pulsos que los juntan de golpe' : '');
      case 'furia':
        return 'Hasta +' + fmtNum(Math.min(140, [0, 35, 55, 80][level] * m)) +
          '% de daño a poca vida' +
          (level >= 3 ? ' · más cadencia y velocidad' : '');
      default:
        return card.descFor(level) + ' · efecto ×' + fmtMult(m);
    }
  }

  var MULT_KEYS = { damage: 1, fireRate: 1, speed: 1, magnet: 1,
    projDamageMult: 1, projSpeedMult: 1, bladeDamageMult: 1,
    chainDamageMult: 1, blastPowerMult: 1, blastRadiusMult: 1,
    dashCdMult: 1, xpMult: 1, shardMult: 1, bossDamageMult: 1,
    bladeSize: 1, bladeSpeed: 1, poisonDamageMult: 1, sproutDamageMult: 1 };
  var INT_KEYS = { projectiles: 1, pierce: 1, blades: 1, chain: 1,
    blast: 1, dashCharges: 1, split: 1, burstShots: 1, trail: 1,
    dashTrail: 1, critBlast: 1, poisonMaxStacks: 1, chainFork: 1,
    blastPool: 1, sproutMax: 1, sproutWhip: 1, sproutPoison: 1 };
  var CAPS = { critChance: 0.85, echoChance: 0.75, echoDamage: 0.9,
    frostSlow: 0.7, frostRadius: 310, gravityRadius: 430,
    gravityForce: 260, burnDuration: 5, lifesteal: 0.14,
    lifestealCap: 12, riftOnKill: 0.8, execute: 0.4, stun: 1.6,
    homing: 7, furyDamage: 1.4, shieldDelay: null };
  var DISCRETE_CARDS = { proyectil: 1, cuchillas: 1, rayo: 1, explosion: 1 };

  /* Escala el delta numérico que acaba de aplicar la carta. Los efectos
     discretos (proyectiles, cuchillas…) no se multiplican: reciben un
     bonus de daño claro y la Dorada suma +1 discreto. */
  function scaleGradeDelta(run, card, grade, beforeStats, beforeRun) {
    var m = grade.mult;
    if (m <= 1) return;
    var s = run.stats;
    Object.keys(s).forEach(function (key) {
      var before = beforeStats[key], after = s[key];
      if (typeof before !== 'number' || typeof after !== 'number' ||
          after === before) return;
      if (INT_KEYS[key]) {
        if (grade.id === 'golden' && after > before) {
          s[key] = after + 1;
          if (key === 'dashCharges') run.dashStock = (run.dashStock || 0) + 1;
        }
        return;
      }
      if (key === 'burstEvery') {
        if (grade.id === 'golden' && after < before) s[key] = Math.max(2, after - 1);
        return;
      }
      var value;
      if (MULT_KEYS[key] && before !== 0) {
        value = before * (1 + (after / before - 1) * m);
      } else {
        value = before + (after - before) * m;
      }
      if (key === 'dashCdMult') value = Math.max(0.25, value);
      if (key === 'shieldDelay') value = Math.max(2, value);
      if (CAPS[key] != null) value = Math.min(CAPS[key], value);
      s[key] = value;
    });
    /* Vida/escudo/botín ganados por la carta también se multiplican. */
    if (run.hp > beforeRun.hp) {
      run.hp = Math.min(s.maxHp, beforeRun.hp + (run.hp - beforeRun.hp) * m);
    }
    if ((run.shield || 0) > beforeRun.shield) {
      run.shield = beforeRun.shield + ((run.shield || 0) - beforeRun.shield) * m;
    }
    if ((run.bonusShards || 0) > beforeRun.bonusShards) {
      run.bonusShards = beforeRun.bonusShards +
        Math.round(((run.bonusShards || 0) - beforeRun.bonusShards) * m);
    }
    if (fusionById(card.id)) {
      if (grade.id === 'golden') {
        s.damage *= 1.20; s.fireRate *= 1.10; s.maxHp += 30;
        run.hp = Math.min(s.maxHp, run.hp + 30);
        s.shieldMax += 30; run.shield = (run.shield || 0) + 30;
      } else if (grade.id === 'epic') {
        s.damage *= 1.12; s.fireRate *= 1.06;
      } else {
        s.damage *= 1.06;
      }
    } else if (DISCRETE_CARDS[card.id]) {
      s.damage *= grade.id === 'golden' ? 1.12 : grade.id === 'epic' ? 1.08 : 1.04;
    }
    /* Doradas que prometen un +1 discreto aunque ese nivel concreto no
       lo suba por sí solo: se aplica igual, texto y efecto coinciden. */
    if (grade.id === 'golden') {
      if (card.id === 'filo' && s.pierce === beforeStats.pierce) s.pierce += 1;
      if (card.id === 'cadencia' && (run.build.cadencia || 0) >= 2 &&
          s.burstShots === beforeStats.burstShots) s.burstShots += 1;
      if (card.id === 'impulso' && s.dashCharges === beforeStats.dashCharges) {
        s.dashCharges += 1;
        run.dashStock = (run.dashStock || 0) + 1;
      }
    }
  }

  function recordGrade(run, id, grade) {
    if (!run.buildGrades) run.buildGrades = {};
    var prev = run.buildGrades[id];
    if (!prev || grade.mult > prev.mult) {
      run.buildGrades[id] = { grade: grade.id, name: grade.name,
        icon: grade.icon, mult: grade.mult,
        count: (prev ? prev.count : 0) + (grade.mult > 1 ? 1 : 0) };
    } else if (grade.mult > 1) {
      prev.count = (prev.count || 0) + 1;
    }
    if (run.buildGrades[id] && run.buildGrades[id].mult <= 1) {
      delete run.buildGrades[id];
    }
  }

  function summaryFor(id, level) {
    var fusion = fusionById(id);
    if (fusion) return fusion.desc.replace(/^FUSIÓN: /, '');
    var fn = SUMMARIES[id];
    return fn ? fn(level) : '';
  }

  function upgradeById(id) {
    var found = null;
    AV.RUN_UPGRADES.forEach(function (u) { if (u.id === id) found = u; });
    if (found) return found;
    AV.FUSIONS.forEach(function (f) { if (f.id === id) found = f; });
    return found || AV.FALLBACK_UPGRADE;
  }

  function fusionById(id) {
    var found = null;
    AV.FUSIONS.forEach(function (f) { if (f.id === id) found = f; });
    return found;
  }

  function maxFor(id) {
    var def = upgradeById(id);
    return def && def.max ? def.max : MAX_LEVEL;
  }

  /* Fusión disponible: ambas de la pareja en su máximo propio. */
  function availableFusion(build) {
    var found = null;
    AV.FUSIONS.forEach(function (f) {
      if (found || build[f.id]) return;
      if ((build[f.pair[0]] || 0) >= maxFor(f.pair[0]) &&
          (build[f.pair[1]] || 0) >= maxFor(f.pair[1])) found = f;
    });
    return found;
  }

  function isFusedSkill(build, id) {
    var fused = false;
    AV.FUSIONS.forEach(function (f) {
      if (build[f.id] && f.pair.indexOf(id) >= 0) fused = true;
    });
    return fused;
  }

  /* Habilidades que ya no pueden salir por incompatibilidad con lo que
     llevas (incluidos los componentes de tus fusiones). */
  function blockedIds(build) {
    var blocked = {};
    Object.keys(build || {}).forEach(function (id) {
      if (!build[id]) return;
      var fusion = fusionById(id);
      var components = fusion ? fusion.pair : [id];
      components.forEach(function (cid) {
        var opp = AV.INCOMPATIBLE[cid];
        if (opp) blocked[opp] = cid;
      });
    });
    return blocked;
  }

  /* Opuesta de una habilidad (o null). */
  function incompatibleWith(id) {
    return AV.INCOMPATIBLE[id] || null;
  }

  /* ¿Puede ofrecerse esta habilidad con esta build? */
  function isOfferable(build, id) {
    return !blockedIds(build)[id];
  }

  /* Datos de la sección Habilidades, desde las mismas definiciones que
     usa el juego: nunca se desincroniza. */
  function guide() {
    return {
      grades: AV.CARD_GRADES.map(function (g) {
        return { id: g.id, name: g.name, icon: g.icon, mult: g.mult, chance: g.chance };
      }),
      skills: AV.RUN_UPGRADES.map(function (u) {
        var partner = upgradeById(u.fusionWith);
        var opp = incompatibleWith(u.id);
        var fusion = AV.FUSIONS.filter(function (f) {
          return f.pair.indexOf(u.id) >= 0;
        })[0];
        return {
          id: u.id, icon: u.icon, name: u.name, max: u.max,
          simple: u.simple || u.descFor(1),
          levels: u.levels || '',
          fusionWith: partner ? partner.name : '',
          fusionName: fusion ? fusion.name : '',
          incompatibleWith: opp ? upgradeById(opp).name : null
        };
      }),
      fusions: AV.FUSIONS.map(function (f) {
        return {
          id: f.id, icon: f.icon, name: f.name,
          visual: f.visual,
          recipe: f.pair.map(function (pid) {
            var def = upgradeById(pid);
            return def.name + ' ' + def.max + '/' + def.max;
          }).join(' + '),
          simple: f.desc.replace(/^FUSIÓN: /, '')
        };
      })
    };
  }

  /* Peso de una carta: favorece lo poseído y la pareja de lo avanzado.
     El progreso se mide en proporción a cada máximo propio: cerrar una
     pareja 4+4 pide más elecciones, así que su pareja avanzada pesa más
     para que también sea alcanzable a veces en un descenso y casi
     segura en dos sin regalarla. */
  function cardWeight(build, def) {
    var level = build[def.id] || 0;
    var partnerLevel = build[def.fusionWith] || 0;
    var partnerMax = maxFor(def.fusionWith);
    var partnerProgress = partnerMax ? partnerLevel / partnerMax : 0;
    var pairLevels = (def.max || MAX_LEVEL) + partnerMax;
    var w = 1;
    if (level > 0) w += 2 + (level / (def.max || MAX_LEVEL)) * 5;
    if (partnerLevel >= partnerMax) w += 14 + pairLevels * 0.8;
    else if (partnerProgress >= 0.5) w += 8 + pairLevels * 0.7;
    else if (partnerLevel > 0) w += 4 + pairLevels * 0.35;
    var pairProgress = (level + partnerLevel) / pairLevels;
    if (level > 0 && partnerLevel > 0) w += pairProgress * pairProgress * 60;
    return w;
  }

  /* Elige 3 cartas: la fusión disponible va garantizada y destacada;
     el resto sale ponderado sin ofrecer habilidades al máximo/fusionadas. */
  function chooseThree(build, rng) {
    var picks = [];
    var fusion = availableFusion(build);
    if (fusion) picks.push(fusion);
    var blocked = blockedIds(build);
    var pool = AV.RUN_UPGRADES.filter(function (u) {
      return (build[u.id] || 0) < u.max && !isFusedSkill(build, u.id) &&
        !blocked[u.id];
    });
    /* Afinidad: si una mitad de una pareja ya va avanzada, la otra
       aparece entre las cartas. Tú decides si la coges; así enfocar una
       fusión 4+4 es viable sin regalarla. */
    if (!fusion && picks.length < 3) {
      var affinity = null, affinityScore = -1;
      pool.forEach(function (u) {
        var partnerLevel = build[u.fusionWith] || 0;
        var partnerMax = maxFor(u.fusionWith);
        var level = build[u.id] || 0;
        var affinityThreshold = (u.max + partnerMax >= 7) ? 1
          : Math.ceil(partnerMax / 2);
        if (partnerLevel >= affinityThreshold &&
            level < Math.ceil(u.max / 2)) {
          var score = (u.max + partnerMax) * 10 +
            partnerLevel / partnerMax - level / u.max;
          if (score > affinityScore) { affinityScore = score; affinity = u; }
        }
      });
      if (affinity) {
        picks.push(affinity);
        pool = pool.filter(function (u) { return u !== affinity; });
      }
    }
    while (picks.length < 3 && pool.length) {
      var total = 0;
      pool.forEach(function (u) { total += cardWeight(build, u); });
      var roll = rng() * total;
      var idx = 0;
      while (idx < pool.length - 1 && roll > cardWeight(build, pool[idx])) {
        roll -= cardWeight(build, pool[idx]);
        idx += 1;
      }
      picks.push(pool.splice(idx, 1)[0]);
    }
    while (picks.length < 3) picks.push(AV.FALLBACK_UPGRADE);
    /* Cada carta tira su grado: la fusión garantizada también puede
       salir Rara, Épica o Dorada con su bonus. */
    return picks.map(function (def) {
      var grade = rollGrade(rng);
      var card = Object.assign({}, def);
      card.grade = grade.id;
      card.gradeName = grade.name;
      card.gradeIcon = grade.icon;
      card.gradeMult = grade.mult;
      card.gradeColor = grade.color;
      return card;
    });
  }

  /* Aplica una carta: habilidad (sube de nivel), fusión (sustituye a la
     pareja conservando efectos y liberando espacio) o relleno. */
  function applyUpgrade(run, upgrade) {
    /* Historial/checkpoint: "id" o "id@rare|epic|golden". */
    if (typeof upgrade === 'string') {
      var parts = upgrade.split('@');
      var def = upgradeById(parts[0]);
      upgrade = Object.assign({}, def);
      var g = gradeById(parts[1]);
      upgrade.grade = g.id; upgrade.gradeName = g.name;
      upgrade.gradeIcon = g.icon; upgrade.gradeMult = g.mult;
      upgrade.gradeColor = g.color;
    }
    var grade = gradeById(upgrade.grade);
    /* Checkpoint antiguo: una habilidad que ya supera su nuevo máximo
       no reaplica su efecto al reconstruir la build. */
    if (!fusionById(upgrade.id) && upgrade.id !== AV.FALLBACK_UPGRADE.id &&
        (run.build[upgrade.id] || 0) >= (upgrade.max || MAX_LEVEL)) {
      run.build[upgrade.id] = upgrade.max || MAX_LEVEL;
      return;
    }
    run.cardsChosen = (run.cardsChosen || 0) + 1;
    if (!run.buildHistory) run.buildHistory = [];
    run.buildHistory.push(upgrade.id +
      (grade.mult > 1 ? '@' + grade.id : ''));
    if (!run.buildGrades) run.buildGrades = {};
    var beforeStats = Object.assign({}, run.stats);
    var beforeRun = { hp: run.hp, shield: run.shield || 0,
      bonusShards: run.bonusShards || 0 };
    var fusion = fusionById(upgrade.id);
    if (fusion) {
      if (run.build[fusion.id]) return; /* ya fusionada: no duplicar */
      /* El mejor grado de los componentes se conserva en la fusión. */
      var inherited = grade;
      fusion.pair.forEach(function (pid) {
        var pg = run.buildGrades[pid];
        if (pg && pg.mult > inherited.mult) inherited = gradeById(pg.grade);
        delete run.buildGrades[pid];
      });
      delete run.build[fusion.pair[0]];
      delete run.build[fusion.pair[1]];
      run.build[fusion.id] = 1;
      fusion.apply(run.stats, run);
      scaleGradeDelta(run, fusion, grade, beforeStats, beforeRun);
      recordGrade(run, fusion.id, inherited);
      run.fusionsAchieved = (run.fusionsAchieved || 0) + 1;
      if (run.pendingMastery && !run.restoringCheckpoint) {
        run.pendingMastery.push('fusion');
      }
      /* Sinergia Errante + fusión: efecto extra solo con su Errante. */
      if (AV.meta) AV.meta.applySynergy(run, fusion.id);
      run.events.push('fusion');
      if (grade.mult > 1) run.events.push('gradedcard');
      return;
    }
    if (upgrade.id === AV.FALLBACK_UPGRADE.id) {
      upgrade.apply(run.stats, run, 1);
      scaleGradeDelta(run, upgrade, grade, beforeStats, beforeRun);
      run.build[upgrade.id] = (run.build[upgrade.id] || 0) + 1;
      recordGrade(run, upgrade.id, grade);
      if (grade.mult > 1) run.events.push('gradedcard');
      return;
    }
    var level = Math.min(upgrade.max || MAX_LEVEL, (run.build[upgrade.id] || 0) + 1);
    run.build[upgrade.id] = level;
    upgrade.apply(run.stats, run, level);
    scaleGradeDelta(run, upgrade, grade, beforeStats, beforeRun);
    recordGrade(run, upgrade.id, grade);
    if (grade.mult > 1) run.events.push('gradedcard');
    if (level === Math.ceil((upgrade.max || MAX_LEVEL) / 2) ||
        level === (upgrade.max || MAX_LEVEL)) run.events.push('milestone');
  }

  AV.upgrades = {
    byId: upgradeById, chooseThree: chooseThree, apply: applyUpgrade,
    availableFusion: availableFusion, fusionById: fusionById,
    isFusedSkill: isFusedSkill, cardWeight: cardWeight, MAX_LEVEL: MAX_LEVEL,
    summaryFor: summaryFor, blockedIds: blockedIds, maxFor: maxFor,
    incompatibleWith: incompatibleWith, isOfferable: isOfferable, guide: guide,
    gradeById: gradeById, rollGrade: rollGrade, descForCard: descForCard
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AV;
})(typeof window !== 'undefined' ? window : globalThis);

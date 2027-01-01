/* Utilidades puras y fórmulas de equilibrio (testeables en Node). */
(function (root) {
  'use strict';
  var AV = root.AbyssalVoid = root.AbyssalVoid || {};

  function clamp(v, min, max) { return v < min ? min : (v > max ? max : v); }
  function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

  /* RNG con semilla (mulberry32): runs reproducibles en tests. */
  function makeRng(seed) {
    var a = (seed >>> 0) || 123456789;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Escapa texto antes de meterlo en innerHTML (Logros lo usa para
     nombre y descripción; sin esto la sección no abría). */
  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatTime(seconds) {
    var s = Math.max(0, Math.floor(seconds));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  /* XP necesaria para subir DESDE el nivel dado.
     Nivel 1→2 cuesta 5 gemas: primera elección en ~15-20 s. */
  function xpForLevel(level) {
    var n = Math.max(1, level) - 1;
    return Math.round(5 + n * 3 + Math.pow(n, 1.4));
  }

  /* Escalado de enemigos con el tiempo de run. */
  function enemyHpScale(seconds) {
    var m = seconds / 60;
    return 1 + m * 0.32 + m * m * 0.035;
  }
  function enemyDamageScale(seconds) { return 1 + seconds / 340; }
  function spawnInterval(seconds) {
    /* v0.12.0: apariciones regulares ~+18%; sumando las formaciones
       telegrafiadas, la densidad total sube ~+35% sin saturar. */
    return Math.max(0.47, 1.01 - seconds * 0.0032);
  }

  /* Esquirlas ganadas en un tramo de la run (para Mejoras y Segunda
     Luz). Base por Guardián (24–48) prorrateada si huyes, rendimiento
     con topes y bonus de Guardián. Ya no se multiplica el nivel
     acumulado en cada tramo, que inflaba el final de la run.
     v0.12.0: hay ~35% más criaturas con formaciones, así que el rendimiento por bajas
     pasa de /14 a /19 para no inflar la economía. */
  function shardsForRun(summary) {
    var index = Math.max(1, Math.min(16, summary.guardianIndex || 1));
    var progress = summary.bossDefeated ? 1
      : Math.max(0, Math.min(1, summary.progress || 0));
    var base = (24 + (index - 1) * 1.6) * progress;
    var total = base
      + Math.min(18, Math.floor((summary.kills || 0) / 19))
      + Math.min(6, Math.floor((summary.time || 0) / 30))
      + Math.min(8, (summary.eliteKills || 0) * 4)
      + (summary.bossDefeated ? (summary.bossShards || 10) : 0);
    return Math.max(0, Math.round(total));
  }

  /* Coste del siguiente nivel de una Mejora (null si está al máximo). */
  function permanentCost(def, currentLevel) {
    if (currentLevel >= def.max) return null;
    return Math.round(def.baseCost * Math.pow(def.growth, currentLevel));
  }

  /* Calidad adaptativa (v0.17.0): observa el intervalo entre frames y
     el trabajo de CPU por frame (motor + dibujo). Baja un nivel solo
     si la lentitud se sostiene ~0,9 s (un pico suelto no basta) y
     sube solo tras 7 s fluidos, con enfriamiento entre cambios para
     no oscilar. Los niveles recortan resolución y partículas; nunca
     enemigos, daño ni avisos. Puro y testeable en Node. */
  function createAdaptiveQuality(tiers) {
    var levels = (tiers && tiers.length) ? tiers : [
      { id: 'alta', dprCap: 1.9, particleScale: 1 }
    ];
    var tier = 0;
    var intervalEma = null, workEma = null;
    var slowFor = 0, fastFor = 0, cooldown = 0;

    function current() {
      var def = levels[tier];
      return {
        tier: tier, id: def.id, dprCap: def.dprCap,
        particleScale: def.particleScale,
        intervalEma: intervalEma, workEma: workEma
      };
    }

    /* Devuelve true si el nivel ha cambiado con esta muestra. */
    function observe(intervalMs, workMs) {
      /* Pausas, pestaña oculta o primer frame: no cuentan. */
      if (!(intervalMs > 0) || intervalMs > 100) return false;
      var work = Math.max(0, Math.min(100, workMs || 0));
      var alpha = 1 - Math.exp(-intervalMs / 350);
      intervalEma = intervalEma == null ? intervalMs
        : intervalEma + (intervalMs - intervalEma) * alpha;
      workEma = workEma == null ? work
        : workEma + (work - workEma) * alpha;
      cooldown = Math.max(0, cooldown - intervalMs / 1000);
      /* Lento: por debajo de ~51 fps sostenidos o CPU que amenaza el
         presupuesto de 16,7 ms. Fluido: 60 fps estables con margen. */
      var slow = intervalEma > 19 || workEma > 13;
      var fast = intervalEma < 17.8 && workEma < 8.5;
      if (slow) { slowFor += intervalMs / 1000; fastFor = 0; }
      else if (fast) { fastFor += intervalMs / 1000; slowFor = 0; }
      else { slowFor = 0; fastFor = 0; }
      if (tier < levels.length - 1 && slowFor >= 0.9 && cooldown <= 0) {
        tier += 1; slowFor = 0; fastFor = 0; cooldown = 2;
        return true;
      }
      if (tier > 0 && fastFor >= 7 && cooldown <= 0) {
        tier -= 1; slowFor = 0; fastFor = 0; cooldown = 4;
        return true;
      }
      return false;
    }

    return { current: current, observe: observe };
  }

  AV.utils = {
    clamp: clamp, dist2: dist2, makeRng: makeRng, esc: esc,
    formatTime: formatTime,
    xpForLevel: xpForLevel, enemyHpScale: enemyHpScale,
    enemyDamageScale: enemyDamageScale, spawnInterval: spawnInterval,
    shardsForRun: shardsForRun, fragmentsForRun: shardsForRun, permanentCost: permanentCost,
    createAdaptiveQuality: createAdaptiveQuality
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AV;
})(typeof window !== 'undefined' ? window : globalThis);

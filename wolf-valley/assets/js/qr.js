/* Wolf Valley — código QR generado en el propio navegador.
   Sin servicios externos: el anfitrión enseña el QR de su sala y
   quien lo escanea entra con el código ya puesto (?sala=CODIGO).

   Codificador QR mínimo y completo para lo que necesita la sala:
   modo byte (UTF-8), corrección de errores M y versiones 1–10
   (el enlace de unión cabe de sobra en la versión 4). Devuelve la
   matriz de módulos; la interfaz la pinta como SVG nítido. */
(function (global) {
  "use strict";

  /* Tabla de la versión (nivel M): palabras de código totales,
     ECC por bloque y bloques de datos [nº bloques, datos/bloque]
     de cada grupo. */
  var VERSIONS = [
    null,
    { total: 26,  ecc: 10, groups: [[1, 16]] },
    { total: 44,  ecc: 16, groups: [[1, 28]] },
    { total: 70,  ecc: 26, groups: [[1, 44]] },
    { total: 100, ecc: 18, groups: [[2, 32]] },
    { total: 134, ecc: 24, groups: [[2, 43]] },
    { total: 172, ecc: 16, groups: [[4, 27]] },
    { total: 196, ecc: 18, groups: [[4, 31]] },
    { total: 242, ecc: 22, groups: [[2, 38], [2, 39]] },
    { total: 292, ecc: 22, groups: [[3, 36], [2, 37]] },
    { total: 346, ecc: 26, groups: [[4, 43], [1, 44]] }
  ];
  var ALIGNMENT = [
    null, [], [6, 18], [6, 22], [6, 26], [6, 30],
    [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
  ];
  var REMAINDER_BITS = [0, 0, 7, 7, 7, 7, 7, 0, 0, 0, 0];

  /* ---------- GF(256) y Reed-Solomon ---------- */

  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();

  function gfMul(a, b) {
    return a && b ? EXP[LOG[a] + LOG[b]] : 0;
  }

  /* Polinomio generador de grado n: ∏ (x − α^i), i = 0..n−1. */
  function rsGenerator(n) {
    var poly = [1];
    for (var i = 0; i < n; i++) {
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= gfMul(poly[j], EXP[i]);
        next[j + 1] ^= poly[j];
      }
      poly = next;
    }
    return poly; /* coeficientes de menor a mayor grado */
  }

  function rsEcc(data, eccLen) {
    var gen = rsGenerator(eccLen);
    var res = new Array(eccLen).fill(0);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ res.shift();
      res.push(0);
      if (factor) {
        for (var j = 0; j < eccLen; j++)
          res[j] ^= gfMul(gen[eccLen - 1 - j], factor);
      }
    }
    return res;
  }

  /* ---------- Datos: modo byte, terminador y relleno ---------- */

  function utf8Bytes(text) {
    if (typeof TextEncoder !== "undefined")
      return Array.from(new TextEncoder().encode(text));
    var encoded = unescape(encodeURIComponent(text)), out = [];
    for (var i = 0; i < encoded.length; i++) out.push(encoded.charCodeAt(i));
    return out;
  }

  function dataCapacity(version) {
    return VERSIONS[version].groups.reduce(function (sum, g) {
      return sum + g[0] * g[1];
    }, 0);
  }

  function encodeData(bytes, version) {
    var capacity = dataCapacity(version);
    var bits = [];
    function push(value, length) {
      for (var i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
    }
    push(0x4, 4);                       /* modo byte */
    push(bytes.length, version >= 10 ? 16 : 8);
    bytes.forEach(function (b) { push(b, 8); });
    var maxBits = capacity * 8;
    push(0, Math.min(4, maxBits - bits.length));   /* terminador */
    while (bits.length % 8) bits.push(0);
    var out = [];
    for (var i = 0; i < bits.length; i += 8) {
      var byte = 0;
      for (var j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      out.push(byte);
    }
    var pads = [0xec, 0x11], p = 0;
    while (out.length < capacity) out.push(pads[p++ % 2]);
    return out;
  }

  /* Bloques de datos + ECC entrelazados, como manda la norma. */
  function finalCodewords(data, version) {
    var spec = VERSIONS[version];
    var blocks = [], eccBlocks = [], offset = 0;
    spec.groups.forEach(function (group) {
      for (var i = 0; i < group[0]; i++) {
        var block = data.slice(offset, offset + group[1]);
        offset += group[1];
        blocks.push(block);
        eccBlocks.push(rsEcc(block, spec.ecc));
      }
    });
    var out = [];
    var maxData = Math.max.apply(null, blocks.map(function (b) { return b.length; }));
    for (var i = 0; i < maxData; i++)
      blocks.forEach(function (b) { if (i < b.length) out.push(b[i]); });
    for (var j = 0; j < spec.ecc; j++)
      eccBlocks.forEach(function (b) { out.push(b[j]); });
    return out;
  }

  /* ---------- Matriz: patrones de función y datos ---------- */

  function buildMatrix(version) {
    var size = version * 4 + 17;
    var modules = [], reserved = [];
    for (var y = 0; y < size; y++) {
      modules.push(new Array(size).fill(0));
      reserved.push(new Array(size).fill(false));
    }
    function set(x, y, value) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      modules[y][x] = value ? 1 : 0;
      reserved[y][x] = true;
    }

    /* Buscadores con separadores en tres esquinas. */
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++)
        for (var dx = -4; dx <= 4; dx++) {
          var d = Math.max(Math.abs(dx), Math.abs(dy));
          set(cx + dx, cy + dy, d !== 2 && d !== 4);
        }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);

    /* Patrones de alineación (salvo donde pisan un buscador). */
    var centers = ALIGNMENT[version];
    centers.forEach(function (cy) {
      centers.forEach(function (cx) {
        var corner = (cx <= 8 && cy <= 8) ||
          (cx >= size - 9 && cy <= 8) || (cx <= 8 && cy >= size - 9);
        if (corner) return;
        for (var dy = -2; dy <= 2; dy++)
          for (var dx = -2; dx <= 2; dx++)
            set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });

    /* Temporización. */
    for (var i = 8; i < size - 8; i++) {
      set(i, 6, i % 2 === 0);
      set(6, i, i % 2 === 0);
    }

    /* Reserva de formato y módulo oscuro. */
    for (var f = 0; f < 9; f++) {
      if (f !== 6) { set(8, f, 0); set(f, 8, 0); }
    }
    for (var g = 0; g < 8; g++) {
      set(size - 1 - g, 8, 0);
      set(8, size - 1 - g, 0);
    }
    set(8, size - 8, 1); /* módulo oscuro */

    /* Información de versión (7 en adelante). */
    if (version >= 7) {
      var rem = version;
      for (var v = 0; v < 12; v++)
        rem = (rem << 1) ^ (((rem >>> 11) & 1) ? 0x1f25 : 0);
      var versionBits = (version << 12) | (rem & 0xfff);
      for (var k = 0; k < 18; k++) {
        var bit = (versionBits >>> k) & 1;
        set(Math.floor(k / 3), size - 11 + (k % 3), bit);
        set(size - 11 + (k % 3), Math.floor(k / 3), bit);
      }
    }
    return { size: size, modules: modules, reserved: reserved };
  }

  function placeData(matrix, codewords, version) {
    var bits = [];
    codewords.forEach(function (byte) {
      for (var i = 7; i >= 0; i--) bits.push((byte >>> i) & 1);
    });
    for (var r = 0; r < REMAINDER_BITS[version]; r++) bits.push(0);
    var size = matrix.size, idx = 0, upward = true;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col = 5; /* saltar la columna de temporización */
      for (var n = 0; n < size; n++) {
        var y = upward ? size - 1 - n : n;
        for (var dx = 0; dx < 2; dx++) {
          var x = col - dx;
          if (!matrix.reserved[y][x])
            matrix.modules[y][x] = idx < bits.length ? bits[idx++] : 0;
        }
      }
      upward = !upward;
    }
  }

  var MASKS = [
    function (x, y) { return (x + y) % 2 === 0; },
    function (x, y) { return y % 2 === 0; },
    function (x) { return x % 3 === 0; },
    function (x, y) { return (x + y) % 3 === 0; },
    function (x, y) { return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0; },
    function (x, y) { return ((x * y) % 2 + (x * y) % 3) === 0; },
    function (x, y) { return (((x * y) % 2 + (x * y) % 3) % 2) === 0; },
    function (x, y) { return (((x + y) % 2 + (x * y) % 3) % 2) === 0; }
  ];

  /* Información de formato: nivel M (00) + máscara, BCH y máscara fija. */
  function formatBits(mask) {
    var data = mask; /* (00 << 3) | mask */
    var rem = data;
    for (var i = 0; i < 10; i++)
      rem = (rem << 1) ^ (((rem >>> 9) & 1) ? 0x537 : 0);
    return ((data << 10) | (rem & 0x3ff)) ^ 0x5412;
  }

  function applyMaskAndFormat(matrix, mask) {
    var size = matrix.size, out = matrix.modules.map(function (row) {
      return row.slice();
    });
    for (var y = 0; y < size; y++)
      for (var x = 0; x < size; x++)
        if (!matrix.reserved[y][x] && MASKS[mask](x, y))
          out[y][x] ^= 1;
    var bits = formatBits(mask);
    function bit(i) { return (bits >>> i) & 1; }
    /* Primera copia, alrededor del buscador superior izquierdo. */
    var first = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
                 [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8],
                 [2, 8], [1, 8], [0, 8]];
    first.forEach(function (pos, i) { out[pos[1]][pos[0]] = bit(14 - i); });
    /* Segunda copia, repartida en las otras dos esquinas. */
    for (var i = 0; i < 7; i++) out[size - 1 - i][8] = bit(14 - i);
    for (var j = 0; j < 8; j++) out[8][size - 8 + j] = bit(7 - j);
    out[size - 8][8] = 1; /* módulo oscuro */
    return out;
  }

  /* Penalización estándar para elegir la máscara más legible. */
  function penalty(m) {
    var size = m.length, score = 0, x, y, run, last;
    function runPenalty(length) { return length >= 5 ? length - 2 : 0; }
    for (y = 0; y < size; y++) {
      run = 1; last = m[y][0];
      for (x = 1; x < size; x++) {
        if (m[y][x] === last) run++;
        else { score += runPenalty(run); run = 1; last = m[y][x]; }
      }
      score += runPenalty(run);
    }
    for (x = 0; x < size; x++) {
      run = 1; last = m[0][x];
      for (y = 1; y < size; y++) {
        if (m[y][x] === last) run++;
        else { score += runPenalty(run); run = 1; last = m[y][x]; }
      }
      score += runPenalty(run);
    }
    for (y = 0; y < size - 1; y++)
      for (x = 0; x < size - 1; x++)
        if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] &&
            m[y][x] === m[y + 1][x + 1]) score += 3;
    var patternA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    var patternB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    function matches(get, start) {
      var a = true, b = true;
      for (var i = 0; i < 11; i++) {
        if (get(start + i) !== patternA[i]) a = false;
        if (get(start + i) !== patternB[i]) b = false;
      }
      return a || b;
    }
    for (y = 0; y < size; y++)
      for (x = 0; x + 11 <= size; x++)
        if (matches(function (i) { return m[y][i]; }, x)) score += 40;
    for (x = 0; x < size; x++)
      for (y = 0; y + 11 <= size; y++)
        if (matches(function (i) { return m[i][x]; }, y)) score += 40;
    var dark = 0;
    m.forEach(function (row) {
      row.forEach(function (v) { dark += v; });
    });
    var percent = dark * 100 / (size * size);
    score += Math.floor(Math.abs(percent - 50) / 5) * 10;
    return score;
  }

  /* Matriz QR (sin zona tranquila) para un texto, o null si no cabe. */
  function matrix(text) {
    var bytes = utf8Bytes(String(text || ""));
    var version = 0;
    for (var v = 1; v <= 10; v++) {
      var headerBits = 4 + (v >= 10 ? 16 : 8);
      if (headerBits + bytes.length * 8 <= dataCapacity(v) * 8) {
        version = v;
        break;
      }
    }
    if (!version) return null;
    var data = encodeData(bytes, version);
    var codewords = finalCodewords(data, version);
    var base = buildMatrix(version);
    placeData(base, codewords, version);
    var best = null, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var candidate = applyMaskAndFormat(base, mask);
      var score = penalty(candidate);
      if (score < bestScore) { bestScore = score; best = candidate; }
    }
    return best;
  }

  /* SVG nítido con zona tranquila de 4 módulos: fondo blanco y
     módulos oscuros, para que cualquier cámara lo lea. */
  function svg(text, label) {
    var m = matrix(text);
    if (!m) return "";
    var size = m.length, quiet = 4, total = size + quiet * 2;
    var path = "";
    for (var y = 0; y < size; y++) {
      var x = 0;
      while (x < size) {
        if (!m[y][x]) { x++; continue; }
        var start = x;
        while (x < size && m[y][x]) x++;
        path += "M" + (start + quiet) + " " + (y + quiet) +
          "h" + (x - start) + "v1h-" + (x - start) + "z";
      }
    }
    var escLabel = String(label || "Código QR").replace(/"/g, "&quot;");
    return '<svg class="qr-svg" viewBox="0 0 ' + total + " " + total +
      '" role="img" aria-label="' + escLabel + '">' +
      '<rect width="' + total + '" height="' + total + '" fill="#ffffff"/>' +
      '<path d="' + path + '" fill="#141021"/></svg>';
  }

  global.Lobo = global.Lobo || {};
  global.Lobo.qr = { matrix: matrix, svg: svg };
  if (typeof module !== "undefined" && module.exports)
    module.exports = global.Lobo.qr;
})(typeof window !== "undefined" ? window : globalThis);

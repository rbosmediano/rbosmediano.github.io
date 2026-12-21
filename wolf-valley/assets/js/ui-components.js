/* Wolf Valley — componentes de interfaz reutilizables: iconos
   dibujados, escape de texto, avatares y chips de composición.
   Sin reglas de juego; las pantallas viven en ui.js. */
(function (global) {
  "use strict";
  var config = global.Lobo.config;

  var ICONS = {
    lobo: '<path d="M5 3l4.2 3.2h5.6L19 3l-1.1 7.2L15 16l-3 5-3-5-2.9-5.8z"/><circle cx="9.2" cy="11" r="0.6" fill="currentColor"/><circle cx="14.8" cy="11" r="0.6" fill="currentColor"/><path d="M10.6 17.6h2.8l-1.4 1.7z"/>',
    vidente: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.2"/>',
    bruja: '<path d="M10 3h4M11 3v5.2L6.2 17a2.4 2.4 0 0 0 2.1 3.6h7.4A2.4 2.4 0 0 0 17.8 17L13 8.2V3"/><path d="M8.5 14h7"/><circle cx="10.6" cy="17" r="0.7" fill="currentColor"/><circle cx="13.8" cy="15.4" r="0.55" fill="currentColor"/>',
    cazador: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.6"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/>',
    protector: '<path d="M12 3l7 2.6v6c0 4.6-3 7.7-7 9.4-4-1.7-7-4.8-7-9.4v-6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    aldeano: '<path d="M4 11l8-7 8 7"/><path d="M6.5 9.5V20h11V9.5"/><path d="M10 20v-5h4v5"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19"/>',
    dawn: '<path d="M5 18a7 7 0 0 1 14 0"/><path d="M12 6V3M5.6 8.6L3.8 6.8M18.4 8.6l1.8-1.8M2.5 21h19M6 18h12"/>',
    flame: '<path d="M12 3c1 3.2 4.6 5.2 4.6 9a4.6 4.6 0 1 1-9.2 0c0-1.9 1-3.4 2.1-4.9.4 1.2 1 2 2 2.6C11.2 7.6 11.4 5.2 12 3z"/>',
    speaker: '<path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10"/>',
    check: '<path d="M4.5 12.5l5 5L19.5 6.5"/>',
    espera: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    play: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    skip: '<path d="M5 5l8 7-8 7zM16.5 5v14"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    repeat: '<path d="M4.5 9a8 8 0 1 1-1 6"/><path d="M4 4v5h5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v.01M14 21v.01M18 18h3v3h-3z"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M16 5.8a3.2 3.2 0 0 1 0 5.9M17.8 15.4c1.7.7 2.9 2.3 3.2 4.6"/>',
    cards: '<rect x="4" y="6" width="11" height="15" rx="2" transform="rotate(-8 9.5 13.5)"/><rect x="10" y="3" width="11" height="15" rx="2" transform="rotate(8 15.5 10.5)"/>',
    vote: '<path d="M5 12.5l4.5 4.5L19 7.5"/><path d="M4 20.5h16"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4.5a2.5 2.5 0 0 0 2.6 4.6M17 5h2.5a2.5 2.5 0 0 1-2.6 4.6M12 14v3M8.5 20.5h7M10 17h4l.6 3.5H9.4z"/>',
    eyeOff: '<path d="M4 4l16 16M9.9 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17.6 17.6 0 0 1-3 3.7M6 8A16.8 16.8 0 0 0 2.5 12S6 18.5 12 18.5c1.2 0 2.3-.3 3.3-.7"/><path d="M9.9 9.9a3.2 3.2 0 0 0 4.2 4.2"/>',
    bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4.5M9 4.5h6"/><circle cx="9.3" cy="13" r="0.7" fill="currentColor"/><circle cx="14.7" cy="13" r="0.7" fill="currentColor"/><path d="M9.5 16.5h5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3A2.7 2.7 0 1 1 12 12.4V14"/><circle cx="12" cy="17.2" r="0.7" fill="currentColor"/>',
    rio: '<path d="M2.5 8c2.4-2 4.8-2 7.2 0s4.8 2 7.1 0 3.2-1.6 4.7-.6M2.5 13c2.4-2 4.8-2 7.2 0s4.8 2 7.1 0 3.2-1.6 4.7-.6M2.5 18c2.4-2 4.8-2 7.2 0s4.8 2 7.1 0 3.2-1.6 4.7-.6"/>',
    bosque: '<path d="M12 3l5 7h-3l4 6H6l4-6H7z"/><path d="M12 16v5M8.5 21h7"/>',
    molino: '<path d="M9.5 21l1.2-9h2.6l1.2 9z"/><path d="M12 12L6.5 5.5M12 12l6-3.5M12 12l-1 6.5M12 12L6 15"/><circle cx="12" cy="12" r="1.3"/>',
    colina: '<path d="M2.5 20c3-6.5 6.5-10 9.5-10s6.5 3.5 9.5 10z"/><path d="M9 14.5c1-1.6 2-2.4 3-2.4"/>',
    huella: '<ellipse cx="8" cy="17" rx="3" ry="4"/><ellipse cx="16.5" cy="9" rx="2.6" ry="3.6"/><circle cx="5" cy="11" r="1.2"/><circle cx="8.6" cy="9.6" r="1.2"/><circle cx="13.6" cy="4.6" r="1.1"/><circle cx="17" cy="3.8" r="1.1"/>',
    sospecha: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/>',
    fantasma: '<path d="M5.5 20v-7.5a6.5 6.5 0 0 1 13 0V20l-2.6-2.2-2.4 2.2-2.5-2.2L8.5 20z"/><circle cx="9.6" cy="11.5" r="0.8" fill="currentColor"/><circle cx="14.4" cy="11.5" r="0.8" fill="currentColor"/>',
    niebla: '<path d="M6.5 15a4 4 0 1 1 .8-7.9A5 5 0 0 1 17 8.6 3.6 3.6 0 0 1 17.5 15z"/><path d="M5 18.5h14M8 21h9"/>',
    lunaLlena: '<circle cx="12" cy="12" r="7.5"/><circle cx="9.5" cy="10" r="1.4"/><circle cx="14.5" cy="14" r="1.1"/>',
    mercado: '<path d="M4 10l1.2-5h13.6L20 10a2.8 2.8 0 0 1-5.4.8 2.9 2.9 0 0 1-5.2 0A2.8 2.8 0 0 1 4 10z"/><path d="M5.5 13.5V20h13v-6.5M9.5 20v-4h5v4"/>',
    campana: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0M12 5V3.5"/>',
    tormenta: '<path d="M13 2.5L5 13.5h5L9.5 21.5 18 10h-5.5z"/>',
    calma: '<path d="M5 19c8 1 14-5 14-14-9 0-15 6-14 14z"/><path d="M5 19c2-5 5.5-8.5 10-10.5"/>',
    interrogatorio: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l6 6M8 10.5h5M10.5 8v5"/>',
    ultimas: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    plaza: '<path d="M12 3v3M8 21h8M12 6v15"/><path d="M5 10a7 7 0 0 1 14 0"/><circle cx="12" cy="10" r="1.6"/>',
    pozo: '<path d="M5 21h14M7 21v-6h10v6M7 15l5-8 5 8M12 7v5"/><path d="M9.5 18.5h5"/>',
    iglesia: '<path d="M12 2.5v4M10 4.5h4"/><path d="M6 21V11l6-4.5L18 11v10"/><path d="M10 21v-4.5a2 2 0 0 1 4 0V21"/>',
    farol: '<path d="M12 2.5v3M9 5.5h6l1 3H8z"/><path d="M8.5 8.5v7h7v-7M7 18.5h10M12 18.5V21"/><circle cx="12" cy="12" r="1.8"/>',
    prueba: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    silencio: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    maldicion: '<path d="M13 2.5L5 13.5h5L9.5 21.5 18 10h-5.5z"/>',
    candado: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><circle cx="12" cy="15.2" r="1.4"/>',
    casa: '<path d="M4 11l8-7 8 7"/><path d="M6.5 9.5V20h11V9.5"/><path d="M10 20v-5h4v5"/>'
  };

  function icon(name, cls) {
    return '<svg class="icon ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function avatarColor(id, index) {
    var sum = 0;
    String(id).split("").forEach(function (c) { sum += c.charCodeAt(0); });
    return config.AVATAR_COLORS[(sum + (index || 0)) % config.AVATAR_COLORS.length];
  }

  function compositionChips(list) {
    return '<div class="chips">' + list.map(function (e) {
      return '<span class="chip chip-' + e.role + '">' + icon(e.role) +
        e.count + " " + esc(e.name) + (e.count > 1 ? "s" : "") + "</span>";
    }).join("") + "</div>";
  }

  function placeMeta(id) {
    for (var i = 0; i < config.PLACES.length; i++)
      if (config.PLACES[i].id === id) return config.PLACES[i];
    return null;
  }

  function zoneMeta(id) {
    for (var i = 0; i < config.ZONES.length; i++)
      if (config.ZONES[i].id === id) return config.ZONES[i];
    return null;
  }

  global.Lobo = global.Lobo || {};
  global.Lobo.uiComponents = {
    zoneMeta: zoneMeta,
    placeMeta: placeMeta,
    icon: icon,
    esc: esc,
    avatarColor: avatarColor,
    compositionChips: compositionChips
  };
})(window);

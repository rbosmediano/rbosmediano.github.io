"use strict";
/* Pio Island · arte SVG de iconos de la interfaz y de las mascotas
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Iconos cartoon de la interfaz ---------- */
var ICONS = {
  corn: '<path d="M14 34 Q6 26 8 14 Q16 20 18 30 Z" fill="#4caf2e" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M34 34 Q42 26 40 14 Q32 20 30 30 Z" fill="#6fce7e" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="24" cy="21" rx="9" ry="15" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/><path d="M19 11 v20 M24 8 v26 M29 11 v20 M16 17 h16 M16 25 h16" stroke="#f5b921" stroke-width="2.4" stroke-linecap="round"/>',
  chick: '<path d="M22 11 C18 7.5 17 3.5 18.8 1 C22 3.5 23 7.5 22.8 11 Z M26 11 C30 7.5 31 3.5 29.2 1 C26 3.5 25 7.5 25.2 11 Z" fill="#f5b921" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/><path d="M12.5 23 C6.5 25.5 3.5 33 5 41 C5.6 44.5 9 44.5 11 41 C14 35.5 15 28 14.6 24.2 C14.5 23.2 13.7 22.7 12.5 23 Z M35.5 23 C41.5 25.5 44.5 33 43 41 C42.4 44.5 39 44.5 37 41 C34 35.5 33 28 33.4 24.2 C33.5 23.2 34.3 22.7 35.5 23 Z" fill="#f5b921" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 10 C34.5 10 39.5 19 39.3 30 C39.1 41 33.5 47.5 24 47.5 C14.5 47.5 8.9 41 8.7 30 C8.5 19 13.5 10 24 10 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><ellipse cx="24" cy="37.5" rx="9" ry="9" fill="#fff3b0"/><ellipse cx="18.5" cy="20.5" rx="4.2" ry="5.4" fill="#fff" stroke="' + INK + '" stroke-width="2.2"/><ellipse cx="29.5" cy="20.5" rx="4.2" ry="5.4" fill="#fff" stroke="' + INK + '" stroke-width="2.2"/><circle cx="19.1" cy="21.8" r="2.2" fill="' + INK + '"/><circle cx="30.1" cy="21.8" r="2.2" fill="' + INK + '"/><path d="M20 26.5 Q24 24.8 28 26.5 Q27.2 30.5 24 31.2 Q20.8 30.5 20 26.5 Z" fill="#f59e0b" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>',
  bag: '<path d="M16 17 V13 a8 8 0 0 1 16 0 v4" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/><path d="M10 16 h28 l-2.6 25 a4 4 0 0 1 -4 3.6 H16.6 a4 4 0 0 1 -4 -3.6 Z" fill="#ff7aa2" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 38 C14 30 17 21 24 26 C31 21 34 30 24 38 Z" fill="#fff"/>',
  pad: '<rect x="4" y="14" width="40" height="22" rx="11" fill="#5db2f0" stroke="' + INK + '" stroke-width="2.8"/><path d="M15 20 v10 M10 25 h10" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="33" cy="21.5" r="3" fill="#ffd93b" stroke="' + INK + '" stroke-width="2"/><circle cx="38.5" cy="27.5" r="3" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2"/>',
  star: '<polygon points="' + starPoints(24, 24, 19, 8.5) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.8" stroke-linejoin="round"/>',
  tree: '<rect x="21" y="36" width="6" height="9" rx="2" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.4"/><polygon points="24,3 38,24 10,24" fill="#2e8b57" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><polygon points="24,15 41,38 7,38" fill="#35a065" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M15 20 Q24 14 33 20 L29 13 Q24 10 19 13 Z" fill="#fff"/><circle cx="18" cy="31" r="2.6" fill="#ff5d8f"/><circle cx="30" cy="34" r="2.6" fill="#ffd93b"/>',
  fountain: '<path d="M24 6 v10 M14 10 Q18 18 24 18 Q30 18 34 10" fill="none" stroke="#5db2f0" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="5" r="3" fill="#5db2f0"/><path d="M8 24 h32 l-4 9 H12 Z" fill="#bcd9f2" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><ellipse cx="24" cy="24" rx="16" ry="4" fill="#8fd8f2" stroke="' + INK + '" stroke-width="2.6"/><rect x="20" y="33" width="8" height="8" fill="#9fc6e8" stroke="' + INK + '" stroke-width="2.4"/><path d="M10 44 h28" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>',
  coffee: '<path d="M17 6 q3 4 0 8 M26 6 q3 4 0 8" fill="none" stroke="#9fd0f5" stroke-width="3" stroke-linecap="round"/><path d="M10 18 h24 v10 a10 10 0 0 1 -10 10 h-4 a10 10 0 0 1 -10 -10 Z" fill="#fff" stroke="' + INK + '" stroke-width="2.8"/><path d="M34 21 h3 a6 6 0 0 1 0 12 h-4" fill="none" stroke="' + INK + '" stroke-width="3"/><ellipse cx="22" cy="20" rx="11" ry="3" fill="#8a5a2b"/><path d="M8 43 h30" stroke="#bcd9f2" stroke-width="4" stroke-linecap="round"/>',
  cap: '<path d="M8 30 A17 14 0 0 1 40 30 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><ellipse cx="24" cy="31" rx="20" ry="5" fill="#155aab" stroke="' + INK + '" stroke-width="2.6"/><circle cx="24" cy="15" r="3.4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>',
  bow: '<ellipse cx="13" cy="22" rx="11" ry="7.5" transform="rotate(-22 13 22)" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.8"/><ellipse cx="35" cy="22" rx="11" ry="7.5" transform="rotate(22 35 22)" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.8"/><circle cx="24" cy="23" r="5.5" fill="#e6396b" stroke="' + INK + '" stroke-width="2.6"/><path d="M20 28 l-3 11 7 -4 4 5 -1 -12" fill="#e6396b" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>',
  scarf: '<rect x="7" y="14" width="34" height="11" rx="5.5" fill="#e63946" stroke="' + INK + '" stroke-width="2.8"/><path d="M14 14 v11 M24 14 v11 M34 14 v11" stroke="#ffd93b" stroke-width="3.4"/><rect x="28" y="24" width="11" height="17" rx="5" fill="#e63946" stroke="' + INK + '" stroke-width="2.8"/><path d="M28 32 h11" stroke="#ffd93b" stroke-width="3.4"/><path d="M31 41 v4 M35.5 41 v4" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>',
  glasses: '<path d="M6 18 L3 14 M42 18 L45 14" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/><rect x="5" y="17" width="16" height="14" rx="6" fill="#22303c" stroke="' + INK + '" stroke-width="2.6"/><rect x="27" y="17" width="16" height="14" rx="6" fill="#22303c" stroke="' + INK + '" stroke-width="2.6"/><path d="M21 22 Q24 19 27 22" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/><path d="M9 28 L15 20 M31 28 L37 20" stroke="#9fd0f5" stroke-width="3" stroke-linecap="round"/>',
  hat: '<ellipse cx="24" cy="31" rx="21" ry="6.5" fill="#f2d492" stroke="' + INK + '" stroke-width="2.8"/><path d="M11 30 A14 12 0 0 1 37 30 Z" fill="#f7e3ae" stroke="' + INK + '" stroke-width="2.8"/><path d="M11 28 Q24 33 37 28 L37 23 Q24 28 11 23 Z" fill="#2a9d8f"/>',
  confetti: '<polygon points="24,5 12,34 36,34" fill="#9b72cf" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M18 21 h12 M15.5 28 h17" stroke="#ffd93b" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="5" r="4.5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/><circle cx="8" cy="40" r="2.6" fill="#ff5d8f"/><circle cx="18" cy="43" r="2.6" fill="#2b84d8"/><circle cx="30" cy="43" r="2.6" fill="#4caf2e"/><circle cx="41" cy="40" r="2.6" fill="#f28c28"/>',
  pack: '<rect x="11" y="12" width="26" height="31" rx="10" fill="#2a9d8f" stroke="' + INK + '" stroke-width="2.8"/><path d="M11 24 Q24 32 37 24 L37 19 Q37 12 30 12 H18 Q11 12 11 19 Z" fill="#21867a" stroke="' + INK + '" stroke-width="2.4"/><rect x="17" y="31" width="14" height="9" rx="4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/><path d="M18 12 a6 6 0 0 1 12 0" fill="none" stroke="' + INK + '" stroke-width="3"/>',
  crown: '<polygon points="7,36 7,14 17,25 24,9 31,25 41,14 41,36" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><rect x="7" y="32" width="34" height="8" rx="3.5" fill="#f5b921" stroke="' + INK + '" stroke-width="2.6"/><circle cx="16" cy="28" r="3" fill="#e63946"/><circle cx="24" cy="24" r="3.4" fill="#2b84d8"/><circle cx="32" cy="28" r="3" fill="#2a9d8f"/>',
  rainbow: '<path d="M7 36 A17 17 0 0 1 41 36" fill="none" stroke="#e63946" stroke-width="5"/><path d="M12 36 A12 12 0 0 1 36 36" fill="none" stroke="#f28c28" stroke-width="5"/><path d="M17 36 A7 7 0 0 1 31 36" fill="none" stroke="#ffd93b" stroke-width="5"/><ellipse cx="9" cy="38" rx="8" ry="5.5" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/><ellipse cx="39" cy="38" rx="8" ry="5.5" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/>',
  heart: '<path d="M24 42 C6 29 9 12 19 12 C23 12 24 16 24 18 C24 16 25 12 29 12 C39 12 42 29 24 42 Z" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><ellipse cx="16" cy="19" rx="4" ry="2.6" transform="rotate(-24 16 19)" fill="#ffc2d6"/>',
  /* Mano abierta saludando, inconfundible a tamaño pequeño: los
     cuatro dedos separados y de distinta altura, el pulgar fuera
     y arcos de movimiento a ambos lados, como el 👋 de siempre */
  hand: '<path d="M4 9 q-2.5 6 .5 11.5 M44.5 7 q3 6.5 1 12.5" fill="none" stroke="#2b84d8" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M17.5 43 V29 C11.5 28 6.8 24 7.8 19.6 C8.7 15.8 13.2 15.2 15.8 18.6 L17.5 21 V12 a2.8 2.8 0 0 1 5.6 0 V19.5 L23.1 19.5 V8.6 a2.8 2.8 0 0 1 5.6 0 V19.5 L28.7 19.5 V10.6 a2.8 2.8 0 0 1 5.6 0 V20 L34.3 20 V15 a2.7 2.7 0 0 1 5.4 0 V28 C39.7 36.5 35 43 28.5 43 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.7" stroke-linejoin="round"/>' +
    '<path d="M20 31 q4.5 3.5 10 1.5" fill="none" stroke="#d98e04" stroke-width="2.4" stroke-linecap="round"/>' +
    '<rect x="15.5" y="40.5" width="24" height="6" rx="3" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.5"/>',
  note: '<path d="M18 36 V12 l20 -4 v22" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/><path d="M18 12 l20 -4 v7 l-20 4 Z" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="13" cy="37" rx="6" ry="4.6" transform="rotate(-16 13 37)" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.6"/><ellipse cx="33" cy="31" rx="6" ry="4.6" transform="rotate(-16 33 31)" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.6"/>',
  chair: '<rect x="13" y="6" width="22" height="19" rx="7" fill="#ff7aa2" stroke="' + INK + '" stroke-width="2.8"/><rect x="9" y="25" width="30" height="9" rx="4.5" fill="#e6396b" stroke="' + INK + '" stroke-width="2.8"/><path d="M14 34 v8 M34 34 v8" stroke="' + INK + '" stroke-width="3.6" stroke-linecap="round"/>',
  laugh: '<circle cx="24" cy="24" r="18" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/><path d="M12 20 q3 -4 6 0 M30 20 q3 -4 6 0" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/><path d="M13 27 Q24 40 35 27 Q24 32 13 27 Z" fill="#8a4d00" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/><path d="M18 33 Q24 37 30 33 Q24 35 18 33 Z" fill="#ff8fab"/>',
  fish: '<path d="M6 24 Q17 10 30 12 Q42 14 43 24 Q42 34 30 36 Q17 38 6 24 Z" fill="#5db2f0" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><polygon points="8,24 2,14 3,34" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><circle cx="35" cy="21" r="3" fill="#fff"/><circle cx="35.8" cy="21" r="1.7" fill="' + INK + '"/><path d="M26 13 Q30 24 26 35" fill="none" stroke="#2b84d8" stroke-width="3"/>',
  flag: '<path d="M11 44 V5" stroke="' + INK + '" stroke-width="3.6" stroke-linecap="round"/><path d="M11 6 h27 l-6 8 6 8 H11 Z" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M17 6 v16 M24 6 l-2 8 2 8" stroke="#fff" stroke-width="2.6"/>',
  sun: '<g stroke="#f5b921" stroke-width="4" stroke-linecap="round"><path d="M24 3 v6 M24 39 v6 M3 24 h6 M39 24 h6 M9 9 l4 4 M35 35 l4 4 M39 9 l-4 4 M13 35 l-4 4"/></g><circle cx="24" cy="24" r="12" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/><circle cx="20" cy="22" r="1.8" fill="' + INK + '"/><circle cx="28" cy="22" r="1.8" fill="' + INK + '"/><path d="M19 27 Q24 31 29 27" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>',
  cloud: '<path d="M14 36 a9 9 0 0 1 -1 -18 a12 12 0 0 1 22 -3 a9.5 9.5 0 0 1 3 21 Z" fill="#fff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>',
  reeds: '<path d="M12 46 Q10 26 14 12 M24 46 Q24 22 22 8 M36 46 Q38 28 34 14" fill="none" stroke="#2e8b57" stroke-width="4" stroke-linecap="round"/><rect x="19" y="4" width="7" height="15" rx="3.5" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.4"/><path d="M8 46 Q24 40 40 46" fill="none" stroke="#5db2f0" stroke-width="3.6" stroke-linecap="round"/>',
  medal: '<path d="M17 4 L24 18 L31 4 L39 4 L28 24 L20 24 L9 4 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M20.5 4 L24 13 L27.5 4" fill="none" stroke="#e63946" stroke-width="3.4"/><circle cx="24" cy="33" r="12" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/><polygon points="' + starPoints(24, 33, 7.5, 3.4) + '" fill="#f5a623" stroke="#b97a08" stroke-width="1.8" stroke-linejoin="round"/>',
  chat: '<path d="M7 8 h34 a4 4 0 0 1 4 4 v17 a4 4 0 0 1 -4 4 H20 l-11 9 v-9 H7 a4 4 0 0 1 -4 -4 V12 a4 4 0 0 1 4 -4 Z" transform="translate(0,-2)" fill="#fff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><circle cx="15" cy="18" r="3" fill="#2b84d8"/><circle cx="24" cy="18" r="3" fill="#ff5d8f"/><circle cx="33" cy="18" r="3" fill="#4caf2e"/>',
  soundOn: '<path d="M8 19 h7 l11 -10 v30 L15 29 H8 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M32 17 q6 7 0 14 M37 12 q9 12 0 24" fill="none" stroke="#2b84d8" stroke-width="3.6" stroke-linecap="round"/>',
  soundOff: '<path d="M8 19 h7 l11 -10 v30 L15 29 H8 Z" fill="#b8cddd" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M32 18 l11 12 M43 18 L32 30" stroke="#e63946" stroke-width="4" stroke-linecap="round"/>'
,
  paw: '<ellipse cx="24" cy="31" rx="11" ry="9" fill="#f28c28" stroke="' + INK + '" stroke-width="2.8"/><ellipse cx="10" cy="22" rx="4.6" ry="6.4" transform="rotate(-18 10 22)" fill="#f28c28" stroke="' + INK + '" stroke-width="2.4"/><ellipse cx="18" cy="14" rx="4.8" ry="6.8" transform="rotate(-6 18 14)" fill="#f28c28" stroke="' + INK + '" stroke-width="2.4"/><ellipse cx="29" cy="14" rx="4.8" ry="6.8" transform="rotate(6 29 14)" fill="#f28c28" stroke="' + INK + '" stroke-width="2.4"/><ellipse cx="38" cy="22" rx="4.6" ry="6.4" transform="rotate(18 38 22)" fill="#f28c28" stroke="' + INK + '" stroke-width="2.4"/>',
  snow: '<g stroke="#2b84d8" stroke-width="4" stroke-linecap="round"><path d="M24 5 v38 M7.5 14.5 l33 19 M40.5 14.5 l-33 19"/><path d="M24 5 l-6 6 M24 5 l6 6 M24 43 l-6 -6 M24 43 l6 -6"/></g><circle cx="24" cy="24" r="4.5" fill="#bdeffd" stroke="#2b84d8" stroke-width="2.6"/>',
  snowball: '<circle cx="24" cy="27" r="16" fill="#ffffff" stroke="#8fc3e8" stroke-width="3"/><ellipse cx="17" cy="20" rx="6" ry="4" transform="rotate(-24 17 20)" fill="#eaf7ff"/><path d="M8 12 q-4 4 -2 9 M40 8 q5 5 3 11" fill="none" stroke="#5db2f0" stroke-width="3.4" stroke-linecap="round"/>',
  mail: '<rect x="5" y="12" width="38" height="26" rx="6" fill="#fff8e6" stroke="' + INK + '" stroke-width="2.8"/><path d="M7 15 L24 29 L41 15" fill="none" stroke="#e6396b" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 36 C16 30 18 23 24 27 C30 23 32 30 24 36 Z" fill="#ff5d8f"/>',
  calendar: '<rect x="7" y="10" width="34" height="32" rx="6" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8"/><path d="M7 19 h34" stroke="#e6396b" stroke-width="6"/><path d="M15 5 v9 M33 5 v9" stroke="' + INK + '" stroke-width="3.6" stroke-linecap="round"/><circle cx="16" cy="27" r="2.8" fill="#2b84d8"/><circle cx="24" cy="27" r="2.8" fill="#ffd93b"/><circle cx="32" cy="27" r="2.8" fill="#ff5d8f"/><circle cx="20" cy="35" r="2.8" fill="#4caf2e"/><circle cx="28" cy="35" r="2.8" fill="#9b72cf"/>',
  aurora: '<rect x="5" y="6" width="38" height="36" rx="9" fill="#14265e"/><path d="M8 30 Q17 12 25 24 Q32 34 40 16" fill="none" stroke="#40ffaa" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="M8 36 Q18 22 27 31 Q34 38 40 26" fill="none" stroke="#5db2f0" stroke-width="4.4" stroke-linecap="round" opacity=".8"/><circle cx="14" cy="13" r="1.9" fill="#fff"/><circle cx="33" cy="11" r="1.6" fill="#fff"/><circle cx="24" cy="17" r="1.4" fill="#fff"/>',
  fireworks: '<g stroke-linecap="round" stroke-width="3.6"><path d="M24 24 V7 M24 24 L36 12 M24 24 L41 24 M24 24 L36 36 M24 24 L12 36 M24 24 L7 24 M24 24 L12 12" stroke="#ff5d8f"/><path d="M24 24 L30 9 M24 24 L39 17 M24 24 L39 31 M24 24 L18 39 M24 24 L9 31 M24 24 L9 17" stroke="#ffd93b"/></g><circle cx="24" cy="24" r="4" fill="#fff" stroke="#e6396b" stroke-width="2.4"/>',
  cookie: '<circle cx="24" cy="24" r="17" fill="#d9a05b" stroke="' + INK + '" stroke-width="2.8"/><circle cx="17" cy="18" r="3" fill="#6e4a22"/><circle cx="29" cy="15" r="2.6" fill="#6e4a22"/><circle cx="31" cy="27" r="3.2" fill="#6e4a22"/><circle cx="19" cy="31" r="2.7" fill="#6e4a22"/><circle cx="25" cy="22" r="2.2" fill="#6e4a22"/>',
  lighthouse: '<polygon points="17,42 20,16 28,16 31,42" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M18.6 30 h10.8 l.8 7 H17.8 Z M19.8 19 h8.4 l.6 6 H19.2 Z" fill="#e63946"/><rect x="18" y="9" width="12" height="8" rx="2" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/><polygon points="16,9 24,3 32,9" fill="#e63946" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M30 12 L44 7 M30 14 L44 18" stroke="#ffd93b" stroke-width="3.4" stroke-linecap="round"/><path d="M8 44 q5 -4 10 0 q6 -4 12 0 q6 -4 10 0" fill="none" stroke="#2b84d8" stroke-width="3.4" stroke-linecap="round"/>',
  mountain: '<polygon points="24,5 44,42 4,42" fill="#bcd9f2" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><polygon points="24,5 31,18 24,23 17,17" fill="#ffffff"/><polygon points="38,20 47,42 29,42" fill="#8fc3e8" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 5 v-2 M24 3 l7 2.4 -7 2.4" fill="#e63946" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>',
  barn: '<rect x="9" y="20" width="30" height="23" fill="#e63946" stroke="' + INK + '" stroke-width="2.8"/><polygon points="6,21 15,9 33,9 42,21" fill="#b01e4b" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><rect x="18" y="28" width="12" height="15" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6"/><path d="M18 28 l12 15 M30 28 L18 43" stroke="#e63946" stroke-width="2.6"/><rect x="20" y="14" width="8" height="7" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/><path d="M5 43 h38" stroke="#2e8b57" stroke-width="3.6" stroke-linecap="round"/>',
  sled: '<path d="M8 34 Q8 42 17 42 H40" fill="none" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/><path d="M13 33 h27 M18 33 v7 M33 33 v7" stroke="#b07a42" stroke-width="3.6" stroke-linecap="round"/><ellipse cx="25" cy="23" rx="10" ry="11" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/><circle cx="21.5" cy="20" r="1.8" fill="' + INK + '"/><circle cx="28.5" cy="20" r="1.8" fill="' + INK + '"/><path d="M21 25 Q25 23 29 25 Q27.5 29 25 29.4 Q22.5 29 21 25 Z" fill="#f59e0b" stroke="' + INK + '" stroke-width="2"/><path d="M6 14 h9 M3 21 h10 M7 28 h8" stroke="#5db2f0" stroke-width="3.4" stroke-linecap="round"/>',
  hide: '<polygon points="24,4 38,24 10,24" fill="#1f6e4a" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><polygon points="24,14 41,38 7,38" fill="#2e8b57" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M14 20 Q24 14 34 20 L30 13 Q24 10 18 13 Z" fill="#fff"/><ellipse cx="24" cy="33" rx="7.5" ry="8" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/><circle cx="21.5" cy="31" r="1.6" fill="' + INK + '"/><circle cx="26.5" cy="31" r="1.6" fill="' + INK + '"/><path d="M21 35 Q24 33.4 27 35 Q25.8 38 24 38.3 Q22.2 38 21 35 Z" fill="#f59e0b"/>',
  shirt: '<path d="M17 8 L7 16 L12 24 L16 21 V41 a2 2 0 0 0 2 2 h12 a2 2 0 0 0 2 -2 V21 l4 3 5 -8 L31 8 Q24 14 17 8 Z" fill="#2a9d8f" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M16 28 h16 M16 35 h16" stroke="#ffffff" stroke-width="3.6"/>',
  sweater: '<path d="M17 8 L7 16 L12 24 L16 21 V41 a2 2 0 0 0 2 2 h12 a2 2 0 0 0 2 -2 V21 l4 3 5 -8 L31 8 Q24 14 17 8 Z" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><polygon points="24,24 29,30 24,36 19,30" fill="#ffd93b" stroke="#a31f30" stroke-width="2" stroke-linejoin="round"/><path d="M17 9 Q24 14 31 9" fill="none" stroke="#c92a3a" stroke-width="3.4"/>',
  hoodie: '<path d="M15 14 Q15 5 24 5 Q33 5 33 14" fill="none" stroke="#7c4dbd" stroke-width="5" stroke-linecap="round"/><path d="M17 11 L7 18 L12 26 L16 23 V41 a2 2 0 0 0 2 2 h12 a2 2 0 0 0 2 -2 V23 l4 3 5 -8 L31 11 Q24 16 17 11 Z" fill="#9b72cf" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M18 34 h12 l-2 8 h-8 Z" fill="#7c4dbd" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/><path d="M21 17 l-1 6 M27 17 l1 6" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>',
  dress: '<path d="M18 6 h12 l-2 11 9 22 a2 2 0 0 1 -2 3 H13 a2 2 0 0 1 -2 -3 l9 -22 Z" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M19.5 17 h9 l1.2 5 H18.3 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/><circle cx="19" cy="31" r="2.4" fill="#fff"/><circle cx="29" cy="34" r="2.4" fill="#fff"/><circle cx="24" cy="27" r="2.2" fill="#ffe3ec"/>',
  jacket: '<path d="M17 8 L7 16 L12 24 L16 21 V41 a2 2 0 0 0 2 2 h12 a2 2 0 0 0 2 -2 V21 l4 3 5 -8 L31 8 Q24 14 17 8 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M19 9 L24 20 L29 9 Q24 13 19 9 Z" fill="#fff3b0" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 20 V42" stroke="#1b6ac9" stroke-width="3"/><path d="M17 32 h5 M26 32 h5" stroke="#ffd93b" stroke-width="2.6" stroke-dasharray="3 2.4" stroke-linecap="round"/>',
  suit: '<path d="M17 8 L7 16 L12 24 L16 21 V41 a2 2 0 0 0 2 2 h12 a2 2 0 0 0 2 -2 V21 l4 3 5 -8 L31 8 Q24 14 17 8 Z" fill="#334155" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M19 9 L24 24 L29 9 Q24 13 19 9 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/><polygon points="24,15 17,11.5 17,18.5" fill="#e63946" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/><polygon points="24,15 31,11.5 31,18.5" fill="#e63946" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="15" r="2.2" fill="#c92a3a"/>',
  cornpack: '<ellipse cx="13" cy="14" rx="5" ry="10" transform="rotate(-26 13 14)" fill="#4caf2e" stroke="' + INK + '" stroke-width="2.4"/><ellipse cx="35" cy="14" rx="5" ry="10" transform="rotate(26 35 14)" fill="#6fce7e" stroke="' + INK + '" stroke-width="2.4"/><rect x="11" y="13" width="26" height="31" rx="11" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/><path d="M19 16 v25 M24 15 v27 M29 16 v25 M13 24 h22 M13 33 h22" stroke="#f5b921" stroke-width="2.6"/><rect x="17" y="33" width="14" height="9" rx="4" fill="#4caf2e" stroke="' + INK + '" stroke-width="2.4"/>',
  rocket: '<rect x="9" y="10" width="11" height="29" rx="5.5" fill="#dbe7f3" stroke="' + INK + '" stroke-width="2.6"/><rect x="28" y="10" width="11" height="29" rx="5.5" fill="#dbe7f3" stroke="' + INK + '" stroke-width="2.6"/><path d="M9 17 a5.5 5.5 0 0 1 11 0 Z M28 17 a5.5 5.5 0 0 1 11 0 Z" fill="#e63946"/><rect x="18" y="15" width="12" height="25" rx="6" fill="#e63946" stroke="' + INK + '" stroke-width="2.6"/><circle cx="24" cy="25" r="4" fill="#bdeffd" stroke="' + INK + '" stroke-width="2.2"/><polygon points="11,36 5,45 14,41" fill="#f28c28" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/><polygon points="37,36 43,45 34,41" fill="#f28c28" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>',
  butterfly: '<path d="M23 22 C14 8 4 7 4 16 C4 24 13 26 23 25 Z" fill="#b388e6" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M25 22 C34 8 44 7 44 16 C44 24 35 26 25 25 Z" fill="#b388e6" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M23 27 C13 25 6 30 9 37 C12 43 20 38 23 32 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M25 27 C35 25 42 30 39 37 C36 43 28 38 25 32 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="24" cy="27" rx="3.4" ry="11" fill="#6d4fa1" stroke="' + INK + '" stroke-width="2.2"/><circle cx="13" cy="16" r="2.8" fill="#ffd93b"/><circle cx="35" cy="16" r="2.8" fill="#ffd93b"/>',
  cape: '<path d="M15 8 Q24 4 33 8 C38 20 37 34 33 43 Q28.5 39 24 43 Q19.5 39 15 43 C11 34 10 20 15 8 Z" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><polygon points="' + starPoints(24, 24, 8, 3.6) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="2" stroke-linejoin="round"/><circle cx="15" cy="8" r="3.4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/><circle cx="33" cy="8" r="3.4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>',
  wings: '<path d="M23 26 C15 11 5 7 3 14 C7 17 6 21 10 23 C6 26 9 31 14 30 C11 35 17 38 23 34 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M25 26 C33 11 43 7 45 14 C41 17 42 21 38 23 C42 26 39 31 34 30 C37 35 31 38 25 34 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M18 24 C14 18 10 15 7 16 M30 24 C34 18 38 15 41 16" fill="none" stroke="#bcd9f2" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="24" cy="40" rx="7" ry="4.6" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>',
  book: '<path d="M24 13 C19 8.5 11 7.5 6 9.5 V39 C11 37 19 38 24 42.5 C29 38 37 37 42 39 V9.5 C37 7.5 29 8.5 24 13 Z" fill="#fff8e6" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 13 V42.5" stroke="#d9b96a" stroke-width="3"/><path d="M10.5 15.5 Q16 14 20.5 16.5 M10.5 22 Q16 20.5 20.5 23 M27.5 16.5 Q32 14 37.5 15.5 M27.5 23 Q32 20.5 37.5 22" fill="none" stroke="#c9b58c" stroke-width="2.6" stroke-linecap="round"/><path d="M33 9.5 v11 l-3.2 -2.8 L26.6 20.5 V10.8" fill="#e63946" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>',
  sword: '<polygon points="15,33 20,28 40,8 43,5 45,7 42,10 22,30" fill="#dbe7f3" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M12 26 L22 36" stroke="#f5b921" stroke-width="5.5" stroke-linecap="round"/><path d="M16 32 L7 41" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><circle cx="6" cy="42" r="3.6" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>',
  balloon: '<path d="M24 44 C20 38 28 34 24 29" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="24" cy="17" rx="13" ry="15" fill="#e63946" stroke="' + INK + '" stroke-width="2.8"/><ellipse cx="19" cy="11" rx="3.8" ry="6" transform="rotate(-18 19 11)" fill="#ffb3c1"/><polygon points="24,31.5 20.5,36 27.5,36" fill="#c92a3a" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>',
  icecream: '<polygon points="14,26 34,26 24,45" fill="#e0a458" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M17.5 31 h13 M20 36.5 h8 M18 27 L26 42 M30 27 L22 42" stroke="#b97a3a" stroke-width="2.2"/><circle cx="15" cy="21" r="8" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.6"/><circle cx="33" cy="21" r="8" fill="#fff3d6" stroke="' + INK + '" stroke-width="2.6"/><circle cx="24" cy="14" r="8" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6"/><circle cx="24" cy="4.5" r="3.6" fill="#e63946" stroke="' + INK + '" stroke-width="2.2"/>',
  net: '<path d="M27 30 L13 44" stroke="#8a5a2b" stroke-width="5.5" stroke-linecap="round"/><ellipse cx="31" cy="17" rx="13" ry="16" transform="rotate(24 31 17)" fill="rgba(189,239,255,.55)" stroke="#9b72cf" stroke-width="3.6"/><path d="M24 6 Q31 17 38 28 M38 6 Q31 17 24 28 M19 17 H43" fill="none" stroke="#c3a6e8" stroke-width="2.2"/><ellipse cx="25" cy="14" rx="5.4" ry="4" transform="rotate(-30 25 14)" fill="#ff8fab" stroke="' + INK + '" stroke-width="2"/><ellipse cx="36" cy="14" rx="5.4" ry="4" transform="rotate(30 36 14)" fill="#ff8fab" stroke="' + INK + '" stroke-width="2"/><ellipse cx="30.5" cy="16.5" rx="2.3" ry="4.8" fill="#6d4fa1"/>',
  shield: '<path d="M10 10 Q24 4 38 10 V24 Q38 37 24 44 Q10 37 10 24 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M15 14.5 Q24 10.5 33 14.5 V23.5 Q33 33 24 38.5 Q15 33 15 23.5 Z" fill="#fff3d6" stroke="#f5b921" stroke-width="2.8" stroke-linejoin="round"/><circle cx="19.5" cy="22" r="2.4" fill="' + INK + '"/><circle cx="28.5" cy="22" r="2.4" fill="' + INK + '"/><path d="M20 27 Q24 25 28 27 Q26.8 31.4 24 31.8 Q21.2 31.4 20 27 Z" fill="#f59e0b" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>',
  wand: '<path d="M10 42 L29 23" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><path d="M15 36 L21 30" stroke="#ffd93b" stroke-width="3" stroke-linecap="round"/><polygon points="' + starPoints(35, 15, 12.5, 5.6) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.8" stroke-linejoin="round"/><circle cx="35" cy="15" r="3" fill="#ff8fab"/><path d="M12 12 v8 M8 16 h8 M42 32 v7 M38.5 35.5 h7" stroke="#ff8fab" stroke-width="3" stroke-linecap="round"/>',
  car: '<path d="M7 31 L11 20 Q12 16 17 15 L31 15 Q36 16 39 21 L42 27 Q44 29 43 33 L42 36 H36 M13 36 H7 Q5 36 6 32 Z" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M15 20 L19 11 H30 L35 20 Z" fill="#bdeffd" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 11 V20" stroke="' + INK + '" stroke-width="2.4"/><circle cx="15" cy="36" r="5" fill="#3a4756" stroke="' + INK + '" stroke-width="2.6"/><circle cx="35" cy="36" r="5" fill="#3a4756" stroke="' + INK + '" stroke-width="2.6"/><circle cx="15" cy="36" r="1.8" fill="#fff"/><circle cx="35" cy="36" r="1.8" fill="#fff"/><path d="M8 27 h5 M38 27 h4" stroke="#ffd93b" stroke-width="3" stroke-linecap="round"/>',
  galaxy: '<path d="M24 4 Q35 14 34 29 L29 36 H19 L14 29 Q13 14 24 4 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><circle cx="24" cy="19" r="6" fill="#8fd8f2" stroke="' + INK + '" stroke-width="2.6"/><path d="M15 27 Q7 31 8 40 L17 36 M33 27 Q41 31 40 40 L31 36" fill="#e63946" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 38 Q24 47 28 38 Q24 41 20 38 Z" fill="#ffb52e" stroke="#d98e04" stroke-width="2.4" stroke-linejoin="round"/><path d="M8 8 l2 4 M40 7 l-1 4" stroke="#ffd93b" stroke-width="3" stroke-linecap="round"/>',
  antlers: '<path d="M15 34 C9 24 7 14 8 5 M12 22 C7 18 4 18 2 20 M13 14 C9 11 8 7 9 4 M33 34 C39 24 41 14 40 5 M36 22 C41 18 44 18 46 20 M35 14 C39 11 40 7 39 4" fill="none" stroke="#b07a42" stroke-width="4.4" stroke-linecap="round"/><path d="M10 38 Q24 28 38 38" fill="none" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/><ellipse cx="11" cy="36" rx="7" ry="4" transform="rotate(-30 11 36)" fill="#c98d54" stroke="' + INK + '" stroke-width="2.4"/><ellipse cx="37" cy="36" rx="7" ry="4" transform="rotate(30 37 36)" fill="#c98d54" stroke="' + INK + '" stroke-width="2.4"/><circle cx="24" cy="31" r="5" fill="#e63946" stroke="' + INK + '" stroke-width="2.4"/>',
  mistletoe: '<ellipse cx="14" cy="16" rx="10" ry="5" transform="rotate(-34 14 16)" fill="#2e8b57" stroke="' + INK + '" stroke-width="2.6"/><ellipse cx="34" cy="16" rx="10" ry="5" transform="rotate(34 34 16)" fill="#2e8b57" stroke="' + INK + '" stroke-width="2.6"/><ellipse cx="24" cy="10" rx="10" ry="5" fill="#35a065" stroke="' + INK + '" stroke-width="2.6"/><circle cx="19" cy="24" r="4.4" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/><circle cx="28" cy="22" r="4.4" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/><circle cx="24" cy="29" r="4.4" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/><ellipse cx="15" cy="37" rx="9" ry="5.5" transform="rotate(-22 15 37)" fill="#e63946" stroke="' + INK + '" stroke-width="2.6"/><ellipse cx="33" cy="37" rx="9" ry="5.5" transform="rotate(22 33 37)" fill="#e63946" stroke="' + INK + '" stroke-width="2.6"/><circle cx="24" cy="37" r="4.4" fill="#a31f30" stroke="' + INK + '" stroke-width="2.4"/>',
  bowtie: '<polygon points="24,24 5,13 5,35" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><polygon points="24,24 43,13 43,35" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M12 18 L19 24 L12 30 M36 18 L29 24 L36 30" fill="none" stroke="#a31f30" stroke-width="2.6" stroke-linecap="round"/><rect x="19" y="18" width="10" height="12" rx="3.5" fill="#a31f30" stroke="' + INK + '" stroke-width="2.6"/>',
  chain: '<path d="M9 9 Q24 36 39 9" fill="none" stroke="#b97a08" stroke-width="5.5" stroke-linecap="round"/><path d="M9 9 Q24 36 39 9" fill="none" stroke="#ffd93b" stroke-width="2.8" stroke-dasharray="4.5 3.6" stroke-linecap="round"/><polygon points="' + starPoints(24, 35, 9.5, 4.4) + '" fill="#ffd93b" stroke="#b97a08" stroke-width="2.6" stroke-linejoin="round"/>',
  pearls: '<path d="M9 8 Q24 34 39 8" fill="none" stroke="#d9cdb4" stroke-width="3"/><circle cx="11" cy="13" r="4" fill="#fffaf0" stroke="' + INK + '" stroke-width="2.2"/><circle cx="16" cy="21" r="4" fill="#fffaf0" stroke="' + INK + '" stroke-width="2.2"/><circle cx="24" cy="25" r="4" fill="#fffaf0" stroke="' + INK + '" stroke-width="2.2"/><circle cx="32" cy="21" r="4" fill="#fffaf0" stroke="' + INK + '" stroke-width="2.2"/><circle cx="37" cy="13" r="4" fill="#fffaf0" stroke="' + INK + '" stroke-width="2.2"/><circle cx="24" cy="35" r="6" fill="#ffe9a8" stroke="#b97a08" stroke-width="2.6"/>',
  headphones: '<path d="M11 34 V24 a13 13 0 0 1 26 0 v10" fill="none" stroke="#274b63" stroke-width="5.5" stroke-linecap="round"/><rect x="5" y="28" width="12" height="17" rx="6" fill="#e63946" stroke="' + INK + '" stroke-width="2.8"/><rect x="31" y="28" width="12" height="17" rx="6" fill="#e63946" stroke="' + INK + '" stroke-width="2.8"/><rect x="9" y="33" width="4.5" height="7" rx="2.2" fill="#a31f30"/><rect x="34.5" y="33" width="4.5" height="7" rx="2.2" fill="#a31f30"/>',
  shoe: '<path d="M6 34 V22 q0-3 4-3 q7 0 11 5 q3 4 9 5 l8 1 q5 1 5 5 v1 q0 3-4 3 H10 q-4 0-4-5 Z" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M6 34 h37" stroke="#ffffff" stroke-width="4.5"/><path d="M15 24 l5 4 M20 23 l5 4" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/><path d="M30 30 q6 1 11 1" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>',
  boot: '<path d="M13 6 h15 v19 q0 4 5 6 l6 2 q4 1 4 5 v1 q0 3-4 3 H17 q-4 0-4-4 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><rect x="11" y="4" width="19" height="9" rx="4.5" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6"/><path d="M13 37 h30" stroke="#ffffff" stroke-width="4.5"/><circle cx="20" cy="24" r="2.2" fill="#bdeffd"/><circle cx="20" cy="31" r="2.2" fill="#bdeffd"/>',
  map: '<path d="M6 10 L17 6 L31 10 L42 6 V38 L31 42 L17 38 L6 42 Z" fill="#fff3d6" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M17 6 V38 M31 10 V42" fill="none" stroke="#d9b96a" stroke-width="2.6"/><path d="M10 30 Q16 22 23 26 Q30 30 36 18" fill="none" stroke="#2b84d8" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="1 6"/><path d="M35 8 C31.5 8 29 10.6 29 14 C29 19 35 24 35 24 C35 24 41 19 41 14 C41 10.6 38.5 8 35 8 Z" fill="#e63946" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/><circle cx="35" cy="14" r="2.6" fill="#fff"/>',
  target: '<circle cx="24" cy="25" r="18" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8"/><circle cx="24" cy="25" r="12.5" fill="#e63946"/><circle cx="24" cy="25" r="7" fill="#ffffff"/><circle cx="24" cy="25" r="3" fill="#e63946"/><path d="M24 25 L41 8" stroke="#8a5a2b" stroke-width="3.6" stroke-linecap="round"/><path d="M41 8 l-7 .5 L39.5 3 Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>',
  gear: '<g fill="#8fc3e8" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"><rect x="20" y="4" width="8" height="11" rx="3"/><rect x="20" y="33" width="8" height="11" rx="3"/><rect x="4" y="20" width="11" height="8" rx="3"/><rect x="33" y="20" width="11" height="8" rx="3"/><rect x="20" y="4" width="8" height="11" rx="3" transform="rotate(45 24 24)"/><rect x="20" y="33" width="8" height="11" rx="3" transform="rotate(45 24 24)"/><rect x="4" y="20" width="11" height="8" rx="3" transform="rotate(45 24 24)"/><rect x="33" y="20" width="11" height="8" rx="3" transform="rotate(45 24 24)"/></g><circle cx="24" cy="24" r="13" fill="#5db2f0" stroke="' + INK + '" stroke-width="2.8"/><circle cx="24" cy="24" r="5.5" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6"/>',
  phone: '<rect x="13" y="4" width="22" height="40" rx="6" fill="#22303c" stroke="' + INK + '" stroke-width="2.8"/><rect x="16.5" y="9" width="15" height="27" rx="3" fill="#8fd8f2"/><path d="M16.5 30 L31.5 16 V33 a3 3 0 0 1 -3 3 h-9 a3 3 0 0 1 -3 -3 Z" fill="#bdeffd"/><circle cx="24" cy="40" r="2.2" fill="#ffd93b"/>',
  news: '<path d="M8 8 h28 a4 4 0 0 1 4 4 v24 a6 6 0 0 1 -6 6 H14 a6 6 0 0 1 -6 -6 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><rect x="13" y="13" width="17" height="11" rx="2" fill="#bdeffd" stroke="' + INK + '" stroke-width="2.4"/><circle cx="18" cy="17.5" r="2.2" fill="#ffd93b"/><path d="M13 24 l6 -5 5 4 3 -2.5 3 3.5 Z" fill="#7ed957"/><path d="M33 15 h3 M33 20 h3 M13 30 h23 M13 35.5 h23" stroke="#9fc6e8" stroke-width="3" stroke-linecap="round"/>',
  palette: '<path d="M24 5 a19 19 0 1 0 0 38 c3.5 0 4.5 -2.4 3.4 -4.6 c-1 -2 .4 -4.4 3 -4.4 H36 a8 8 0 0 0 8 -8 C44 14.6 35 5 24 5 Z" fill="#fff3d6" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><circle cx="15" cy="17" r="4" fill="#e63946"/><circle cx="26" cy="12" r="4" fill="#ffd93b"/><circle cx="35" cy="19" r="4" fill="#2b84d8"/><circle cx="14" cy="29" r="4" fill="#4caf2e"/><path d="M30 42 L43 29" stroke="#8a5a2b" stroke-width="4.4" stroke-linecap="round"/><path d="M43 29 l3.5 -3.5 l-4.5 -1 Z" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>',
  boat: '<path d="M25 5 V31" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/><path d="M27 7 L40 29 H27 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M23 12 L12 29 H23 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M25 5 l8 2.6 -8 2.6 Z" fill="#e63946" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/><path d="M7 33 h34 l-5 8 H13 Z" fill="#b07a42" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M5 45 q5 -4 10 0 q6 -4 12 0 q6 -4 10 0" fill="none" stroke="#2b84d8" stroke-width="3.4" stroke-linecap="round"/>',
  home: '<path d="M7 24 L24 8 L41 24" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 21 V40 a2 2 0 0 0 2 2 h20 a2 2 0 0 0 2 -2 V21" fill="#ffe3ba" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M20 42 V30 a4 4 0 0 1 8 0 v12" fill="#8a5a2b" stroke="' + INK + '" stroke-width="2.6"/><path d="M9 20 Q24 8 39 20 L36 24 Q24 14 12 24 Z" fill="#fff"/>'
};
function iconSVG(name) {
  return ICONS[name] ? '<svg viewBox="0 0 48 48" aria-hidden="true">' + ICONS[name] + "</svg>" : "";
}
var ACC_ICON = { cap: "cap", bow: "bow", straw: "hat", party: "confetti",
  crown: "crown", glasses: "glasses", starshades: "star", scarf: "scarf",
  rainbow: "rainbow", backpack: "pack",
  "camiseta-rayas": "shirt", "jersey-lana": "sweater", sudadera: "hoodie",
  "vestido-fiesta": "dress", "chaqueta-vaquera": "jacket",
  "traje-elegante": "suit", "vestido-azul": "dress", "traje-noche": "suit",
  "cadena-dorada": "chain", "collar-perlas": "pearls",
  "collar-corazon": "heart", auriculares: "headphones",
  boina: "cap", "gorro-pompon": "cap", "gafas-redondas": "glasses",
  monoculo: "glasses", "gafas-nieve": "glasses",
  "pajarita-azul": "bowtie", "bufanda-rayas": "scarf",
  "mochila-maiz": "cornpack",
  "mochila-cohete": "rocket", "alas-mariposa": "butterfly",
  "capa-heroe": "cape", "alas-angel": "wings",
  "helado-maiz": "icecream", "globo-rojo": "balloon",
  "libro-cuentos": "book", "espada-pirata": "sword",
  cazamariposas: "net", "escudo-pollito": "shield",
  "gafas-agente": "glasses", "placa-agente": "star", "gorra-agente": "cap",
  "chaqueta-agente": "jacket", "mochila-agente": "pack",
  "varita-magica": "wand",
  "zapatillas-rojas": "shoe", "botas-nieve": "boot",
  "botas-maiz": "boot", "zapatos-fiesta": "shoe",
  "botas-pirata": "boot", "patines-ruedas": "shoe",
  "zapatillas-doradas": "shoe" };
var SLOT_ICON = { head: "cap", eyes: "glasses", neck: "scarf",
  body: "shirt", hands: "hand", back: "pack", feet: "shoe" };
SEASONAL.forEach(function (def, m) {
  seasonalAccs(def, m).forEach(function (acc) { ACC_ICON[acc.id] = acc.icon; });
});
CAREER_ITEM_DEFS.concat(AGENT_NEW_ITEM_DEFS).forEach(function (acc) {
  ACC_ICON[acc.id] = acc.icon;
});
function icoSpan(name) { return '<span class="ico" aria-hidden="true">' + iconSVG(name) + "</span>"; }
/* Símbolo del maíz: M con doble trazo, como el €. En texto plano
   (bocadillos y avisos) se escribe ₥; en la interfaz se dibuja
   con .maiz-symbol para que se vea igual en todos los dispositivos. */
var MAIZ_SYMBOL = "₥";
var MAIZ_SYMBOL_HTML = '<span class="maiz-symbol" aria-hidden="true">M</span>';
function maizAmount(n) { return n + " " + MAIZ_SYMBOL; }
function maizAmountHTML(n) {
  return '<span class="maiz-amount">' + n + " " + MAIZ_SYMBOL_HTML + "</span>";
}
function paintIcons() {
  document.querySelectorAll("[data-icon]").forEach(function (el) {
    el.innerHTML = iconSVG(el.dataset.icon);
  });
}
/* Peces cartoon de la pesca (y la bota vieja): cada especie
   del Bestiario se dibuja con su color, su dibujo y su forma */
var fishClipSeq = 0;
function fishSVG(kind) {
  var def = (typeof fishDef === "function") ? fishDef(kind) : null;
  if (kind === "boot" || !def || !def.body) {
    return '<svg viewBox="0 0 96 72" aria-hidden="true">' +
      '<path d="M32 4 h28 v32 q0 6 8 9 l14 7 q8 4 5 12 q-2 7 -12 7 H38 q-9 0 -9 -9 V12 q0 -8 3 -8 Z" fill="#7a5a3a" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<rect x="27" y="2" width="38" height="14" rx="7" fill="#5d4226" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<path d="M31 62 h54" stroke="#4a3319" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="48" cy="32" r="4.4" fill="#4a3319"/><path d="M64 50 q8 2 13 7" fill="none" stroke="#4a3319" stroke-width="3.4" stroke-linecap="round"/></svg>';
  }
  var body = def.body, accent = def.accent || shadeHex(body, 0.75);
  var dark = shadeHex(body, 0.72), light = shadeHex(body, 1.18);
  function eye(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<circle cx="' + (x + r * 0.25) + '" cy="' + y + '" r="' + (r * 0.55) + '" fill="' + INK + '"/>' +
      '<circle cx="' + (x + r * 0.45) + '" cy="' + (y - r * 0.3) + '" r="' + (r * 0.22) + '" fill="#fff"/>';
  }
  function spots(list, col) {
    return list.map(function (p) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="' + col + '"/>';
    }).join("");
  }
  /* Siluetas propias: anguila/morena, raya, martillo, luna,
     lenguado/platija y dragón de mar no comparten cuerpo */
  if (kind === "anguila" || kind === "morena") {
    var eelSpots = kind === "morena"
      ? spots([[26, 42, 3.4], [40, 34, 3], [54, 44, 3.4], [66, 34, 2.8]], "#f2c94c") : "";
    return '<svg viewBox="0 0 96 72" aria-hidden="true">' +
      '<path d="M8 54 Q24 32 40 44 Q56 56 68 38 Q76 26 86 30" fill="none" stroke="' + INK + '" stroke-width="19" stroke-linecap="round"/>' +
      '<path d="M8 54 Q24 32 40 44 Q56 56 68 38 Q76 26 86 30" fill="none" stroke="' + body + '" stroke-width="13.5" stroke-linecap="round"/>' +
      '<path d="M14 50 Q28 34 40 42" fill="none" stroke="' + light + '" stroke-width="4" stroke-linecap="round" opacity=".7"/>' +
      eelSpots +
      '<path d="M52 50 Q60 62 70 56 Q62 48 52 50 Z" fill="' + accent + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      (kind === "morena"
        ? '<path d="M84 36 Q92 40 88 46 Q82 44 80 39 Z" fill="#fff" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>'
        : '<path d="M84 36 Q89 39 85 43" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/>') +
      eye(82, 27, 4.6) + "</svg>";
  }
  if (kind === "raya") {
    return '<svg viewBox="0 0 96 72" aria-hidden="true">' +
      '<path d="M48 48 Q44 60 30 68" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M48 48 Q44 60 30 68" fill="none" stroke="' + dark + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M48 8 Q84 18 93 36 Q72 52 48 50 Q24 52 3 36 Q12 18 48 8 Z" fill="' + body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      spots([[30, 28, 3.4], [62, 24, 3], [72, 38, 3.6], [24, 40, 2.8], [52, 42, 2.6]], "#ffffff") +
      '<path d="M14 38 Q30 46 48 45 Q66 46 82 38" fill="none" stroke="' + accent + '" stroke-width="3" opacity=".55"/>' +
      eye(42, 24, 4.4) + eye(55, 24, 4.4) +
      '<path d="M44 34 Q48 37 53 34" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/></svg>';
  }
  if (kind === "martillo") {
    return '<svg viewBox="0 0 96 72" aria-hidden="true">' +
      '<polygon points="20,38 4,18 9,38 4,58" fill="' + dark + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M18 38 Q34 20 60 22 L66 30 L66 46 Q40 56 18 38 Z" fill="' + body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M36 22 Q44 4 56 20 Q46 26 36 22 Z" fill="' + dark + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="42" cy="47" rx="20" ry="7" fill="#ffffff" opacity=".75"/>' +
      '<path d="M38 44 Q46 56 56 48 Q47 40 38 44 Z" fill="' + dark + '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<rect x="60" y="13" width="33" height="19" rx="9.5" fill="' + body + '" stroke="' + INK + '" stroke-width="3.6"/>' +
      eye(66, 22, 4.2) + eye(87, 22, 4.2) +
      '<path d="M70 40 Q77 45 84 40" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M73 42 l2 4 l2 -4 M79 43 l2 4 l2 -4" fill="#fff" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  }
  if (kind === "pez-luna") {
    return '<svg viewBox="0 0 96 72" aria-hidden="true">' +
      '<path d="M40 12 Q50 -2 60 10 Q50 16 40 12 Z" fill="' + dark + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M40 60 Q50 74 60 62 Q50 56 40 60 Z" fill="' + dark + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M24 36 Q26 8 54 7 Q82 8 85 36 Q82 64 54 65 Q26 64 24 36 Z" fill="' + body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M24 24 q5 6 0 12 q5 6 0 12" fill="none" stroke="' + accent + '" stroke-width="3.4"/>' +
      spots([[40, 24, 3.4], [52, 50, 3], [36, 46, 2.6]], accent) +
      eye(66, 29, 5.4) +
      '<circle cx="83" cy="41" r="4.6" fill="#fff" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<circle cx="83" cy="41" r="1.8" fill="' + INK + '"/></svg>';
  }
  if (kind === "lenguado" || kind === "platija") {
    var flatSpots = kind === "platija" ? "#e8843c" : accent;
    return '<svg viewBox="0 0 96 72" aria-hidden="true">' +
      '<path d="M10 42 Q16 18 48 16 Q82 17 90 40 Q84 60 48 61 Q16 60 10 42 Z" fill="' + body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M16 54 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0" fill="none" stroke="' + accent + '" stroke-width="3.4"/>' +
      spots([[34, 34, 4], [52, 26, 3.4], [64, 42, 4.2], [42, 48, 3], [24, 42, 2.8]], flatSpots) +
      '<path d="M70 24 v-6 M82 26 v-6" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
      eye(70, 15, 5) + eye(82, 17, 5) +
      '<path d="M76 36 Q81 39 76 43" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/></svg>';
  }
  if (kind === "dragon-mar") {
    var leaves = [[34, 14], [26, 26], [24, 40], [30, 52]].map(function (p) {
      return '<path d="M' + p[0] + ' ' + p[1] + ' q-14 -8 -16 4 q10 6 16 -4 Z" fill="#4caf2e" stroke="#2c7a1e" stroke-width="2.4" stroke-linejoin="round"/>';
    }).join("");
    return '<svg viewBox="0 0 96 72" aria-hidden="true">' + leaves +
      '<path d="M44 58 q-16 8 -20 -4 q-3 -10 8 -11 q9 -1 8 7 q-1 6 -7 4" fill="none" stroke="' + INK + '" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M44 58 q-16 8 -20 -4 q-3 -10 8 -11 q9 -1 8 7 q-1 6 -7 4" fill="none" stroke="' + body + '" stroke-width="6.5" stroke-linecap="round"/>' +
      '<path d="M40 60 Q30 38 44 24 Q54 14 66 18 L84 24 L66 30 Q58 44 56 58 Q48 64 40 60 Z" fill="' + body + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M42 44 Q50 50 56 44 M44 34 Q52 39 58 34" fill="none" stroke="' + accent + '" stroke-width="3"/>' +
      '<path d="M52 14 l-3 -9 l8 5 l3 -8 l4 9" fill="#ffd93b" stroke="#a86e04" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M66 18 q12 -8 14 2 q-8 6 -14 -2 Z" fill="#7ed957" stroke="#2c7a1e" stroke-width="2.4" stroke-linejoin="round"/>' +
      eye(62, 23, 4.6) + "</svg>";
  }
  /* Cuerpo común con cola, aleta dorsal, dibujo y rasgos propios */
  var shapes = {
    normal: ["M20 36 Q34 13 58 14 Q83 16 86 36 Q83 56 58 58 Q34 59 20 36 Z", 14, 58],
    round:  ["M22 36 Q30 10 56 10 Q83 11 86 36 Q83 61 56 62 Q30 62 22 36 Z", 10, 62],
    disc:   ["M24 36 Q32 6 58 6 Q84 8 86 36 Q84 64 58 66 Q32 66 24 36 Z", 6, 66],
    long:   ["M14 36 Q38 20 62 21 Q84 23 88 36 Q84 49 62 51 Q38 52 14 36 Z", 21, 51],
    flat:   ["M12 40 Q30 22 56 22 Q84 23 88 40 Q84 54 56 55 Q30 56 12 40 Z", 22, 55]
  };
  var shapeKey = (kind === "angel" || kind === "mariposa" || kind === "disco-pez")
    ? "disc" : (def.shape || "normal");
  var sh = shapes[shapeKey] || shapes.normal;
  var shape = sh[0], top = sh[1], bot = sh[2], mid = (top + bot) / 2;
  var tails = {
    fork: "fork", sardina: "fork", boqueron: "fork", arenque: "fork",
    caballa: "crescent", bonito: "crescent", "atun-rojo": "crescent",
    "pez-espada": "crescent", "pez-vela": "crescent",
    betta: "veil", guppy: "fan", angel: "veil", disco: "round",
    globo: "round", payaso: "round", color: "round", koi: "veil",
    "koi-dorado": "veil", carpa: "round", golden: "round",
    arcoiris: "fan", "pez-unicornio": "fan", tetra: "fork",
    cirujano: "crescent", loro: "round", mandarin: "fan",
    leon: "fan", escorpion: "fan"
  };
  var tailKind = tails[kind] || (shapeKey === "long" ? "fork" : "round");
  var tailCol = kind === "cirujano" ? "#ffd93b" : shadeHex(body, 0.82);
  var tail = "";
  if (tailKind === "fork")
    tail = '<polygon points="22,36 4,19 9,36 4,53" fill="' + tailCol + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>';
  else if (tailKind === "crescent")
    tail = '<path d="M22 36 Q7 17 2 11 Q11 36 2 61 Q7 55 22 36 Z" fill="' + tailCol + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>';
  else if (tailKind === "veil")
    tail = '<path d="M24 36 Q4 6 3 26 Q8 36 3 46 Q4 66 24 36 Z" fill="' + accent + '" opacity=".88" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
  else if (tailKind === "fan")
    tail = '<path d="M23 36 L5 15 Q0 36 5 57 Z" fill="' + accent + '" opacity=".9" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
  else
    tail = '<path d="M23 36 Q5 20 7 36 Q5 52 23 36 Z" fill="' + tailCol + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>';
  if (kind === "guppy")
    tail += spots([[12, 27, 3], [10, 40, 3.4], [15, 48, 2.6]], "#ffffff");
  /* Aleta dorsal según la especie */
  var dorsal = "";
  if (kind === "pez-vela")
    dorsal = '<path d="M30 ' + (top + 4) + ' Q38 -8 68 ' + (top - 2) + ' Q50 ' + (top + 8) + ' 30 ' + (top + 4) + ' Z" fill="#35b6f0" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
  else if (kind === "pez-remo")
    dorsal = '<path d="M24 ' + (top + 2) + ' Q50 ' + (top - 13) + ' 78 ' + (top + 2) + ' Q50 ' + (top + 5) + ' 24 ' + (top + 2) + ' Z" fill="#e63946" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>';
  else if (kind === "perca" || kind === "escorpion" || kind === "leon") {
    var spikes = "";
    for (var si = 0; si < 6; si++) {
      var sx = 34 + si * 6;
      spikes += '<polygon points="' + sx + ',' + (top + 4) + ' ' + (sx + 3) + ',' + (top - 11) + ' ' + (sx + 6) + ',' + (top + 4) + '" fill="' + accent + '" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>';
    }
    dorsal = spikes;
  } else if (kind === "angel")
    dorsal = '<path d="M38 ' + (top + 6) + ' Q52 ' + (top - 8) + ' 68 ' + (top + 4) + ' Q54 ' + (top + 10) + ' 38 ' + (top + 6) + ' Z" fill="' + accent + '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<path d="M38 ' + (bot - 6) + ' Q52 ' + (bot + 8) + ' 68 ' + (bot - 4) + ' Q54 ' + (bot - 10) + ' 38 ' + (bot - 6) + ' Z" fill="' + accent + '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>';
  else if (kind !== "globo")
    dorsal = '<path d="M38 ' + (top + 3) + ' Q50 ' + (top - 11) + ' 64 ' + (top + 2) + ' Q51 ' + (top + 7) + ' 38 ' + (top + 3) + ' Z" fill="' + shadeHex(body, 0.85) + '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>';
  /* Dibujo del cuerpo, recortado por la silueta */
  var clipId = "fishclip" + (++fishClipSeq);
  var pat = "";
  function band(x, col, w) {
    return '<path d="M' + x + ' ' + (top - 2) + ' Q' + (x + 6) + ' ' + mid + ' ' + x + ' ' + (bot + 2) +
      '" fill="none" stroke="' + col + '" stroke-width="' + (w || 6) + '"/>';
  }
  if (kind === "payaso") {
    pat = band(38, INK, 13) + band(38, "#ffffff", 9) +
          band(58, INK, 12) + band(58, "#ffffff", 8) +
          band(76, INK, 10) + band(76, "#ffffff", 6);
  } else if (kind === "angel") {
    pat = band(40, "#2b2b2b", 9) + band(60, "#2b2b2b", 8) + band(74, "#2b2b2b", 7);
  } else if (kind === "arcoiris") {
    pat = band(30, "#e63946", 6) + band(40, "#f28c28", 6) + band(50, "#ffd93b", 6) +
          band(60, "#4caf2e", 6) + band(70, "#2b84d8", 6);
  } else if (kind === "color") {
    pat = band(34, "#2b84d8", 7) + band(47, "#ffd93b", 7) + band(60, "#7ed957", 7);
  } else if (kind === "tetra") {
    pat = '<rect x="14" y="' + mid + '" width="76" height="' + (bot - mid + 4) + '" fill="#e63946"/>' +
      '<path d="M16 ' + (mid - 4) + ' Q50 ' + (mid - 9) + ' 88 ' + (mid - 4) + '" fill="none" stroke="#7df0ff" stroke-width="5"/>';
  } else if (kind === "trucha") {
    pat = '<path d="M18 ' + mid + ' Q50 ' + (mid - 6) + ' 88 ' + mid + '" fill="none" stroke="#ff8fab" stroke-width="8" opacity=".85"/>' +
      spots([[34, top + 9, 2.6], [48, top + 7, 2.4], [40, bot - 8, 2.6], [58, bot - 9, 2.4]], accent);
  } else if (kind === "cirujano") {
    pat = '<path d="M30 ' + (top + 8) + ' Q58 ' + (top + 2) + ' 72 ' + mid + ' Q56 ' + (bot - 6) + ' 34 ' + (bot - 10) + ' Q44 ' + mid + ' 30 ' + (top + 8) + ' Z" fill="#173f5f"/>';
  } else if (kind === "koi" || kind === "koi-dorado") {
    var patch = kind === "koi" ? "#e63946" : "#ffffff";
    pat = '<ellipse cx="40" cy="' + (top + 13) + '" rx="11" ry="8" fill="' + patch + '"/>' +
      '<ellipse cx="58" cy="' + (bot - 12) + '" rx="9" ry="7" fill="' + patch + '"/>' +
      '<circle cx="70" cy="' + (top + 12) + '" r="5" fill="' + patch + '"/>';
  } else if (kind === "mandarin") {
    pat = '<circle cx="40" cy="' + (mid - 7) + '" r="7" fill="none" stroke="' + accent + '" stroke-width="4"/>' +
      '<circle cx="56" cy="' + (mid + 8) + '" r="6" fill="none" stroke="' + accent + '" stroke-width="4"/>' +
      '<circle cx="40" cy="' + (mid - 7) + '" r="2.4" fill="#ffd93b"/>';
  } else if (kind === "disco-pez") {
    pat = band(34, accent, 3.4) + band(44, accent, 3.4) + band(54, accent, 3.4) + band(64, accent, 3.4);
  } else if (kind === "caballa" || kind === "bonito") {
    pat = '<path d="M26 ' + (top + 8) + ' q6 -6 12 0 q6 -6 12 0 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="' + accent + '" stroke-width="4"/>' +
      '<path d="M28 ' + (top + 15) + ' q6 -6 12 0 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="' + accent + '" stroke-width="3.4" opacity=".7"/>';
  } else if (def.pattern === "bands") {
    pat = band(38, accent, 6) + band(52, accent, 6);
  } else if (def.pattern === "spots") {
    pat = spots([[36, mid - 9, 4.2], [48, mid + 7, 3.6], [58, mid - 11, 3], [28, mid + 8, 2.8]], accent);
  } else if (def.pattern === "star") {
    pat = '<polygon points="' + starPoints(38, mid - 8, 8, 3.6) + '" fill="#fff3b0" stroke="#d98e04" stroke-width="2" stroke-linejoin="round"/>' +
      '<polygon points="' + starPoints(54, mid + 10, 6.4, 3) + '" fill="#fff3b0" stroke="#d98e04" stroke-width="2" stroke-linejoin="round"/>' +
      band(66, accent, 5);
  } else if (def.pattern === "stripe") {
    pat = band(48, accent, 6);
  }
  if (kind === "sardina" || kind === "arenque" || kind === "boqueron")
    pat += '<ellipse cx="50" cy="' + (bot - 7) + '" rx="26" ry="7" fill="#ffffff" opacity=".8"/>';
  if (kind === "carpa" || kind === "loro") {
    var scales = "";
    for (var ry = 0; ry < 3; ry++)
      for (var rx = 0; rx < 4; rx++)
        scales += '<path d="M' + (30 + rx * 11 + (ry % 2) * 5) + ' ' + (top + 14 + ry * 11) +
          ' q5 6 11 0" fill="none" stroke="' + accent + '" stroke-width="2.4" opacity=".65"/>';
    pat += scales;
  }
  /* Rasgos de la cara y adornos */
  var front = "";
  if (kind === "pez-espada")
    front += '<polygon points="84,31 97,35 84,39" fill="' + dark + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
  if (kind === "lucio")
    front += '<path d="M78 28 L95 33 L78 42 Q84 35 78 28 Z" fill="' + light + '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>';
  if (kind === "esturion")
    front += '<polygon points="80,30 95,37 80,44" fill="' + light + '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      spots([[34, mid - 12, 3], [46, mid - 13, 3], [58, mid - 12, 3]], accent);
  if (kind === "koi" || kind === "koi-dorado" || kind === "carpa")
    front += '<path d="M84 42 q7 3 6 9 M82 45 q4 6 0 10" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>';
  if (kind === "salmonete")
    front += '<path d="M80 46 q2 9 -4 12 M86 44 q5 8 0 13" fill="none" stroke="' + accent + '" stroke-width="3.2" stroke-linecap="round"/>';
  if (kind === "bacalao" || kind === "merluza")
    front += '<path d="M82 48 q1 8 -4 10" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/>';
  if (kind === "globo") {
    var spikes2 = "";
    for (var gi = 0; gi < 14; gi++) {
      var ga = gi / 14 * Math.PI * 2;
      var gx = 54 + Math.cos(ga) * 31, gy = 36 + Math.sin(ga) * 25;
      spikes2 += '<line x1="' + gx.toFixed(1) + '" y1="' + gy.toFixed(1) +
        '" x2="' + (54 + Math.cos(ga) * 38).toFixed(1) + '" y2="' + (36 + Math.sin(ga) * 31).toFixed(1) +
        '" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>';
    }
    front = spikes2 + front;
  }
  if (kind === "leon") {
    var rays = "";
    for (var li = 0; li < 7; li++) {
      var lx = 30 + li * 7;
      rays += '<line x1="' + lx + '" y1="' + (top + 6) + '" x2="' + (lx - 6) + '" y2="' + (top - 13) +
        '" stroke="' + accent + '" stroke-width="3.4" stroke-linecap="round"/>';
    }
    front = rays + front;
  }
  if (kind === "mariposa")
    front += band(72, "#2b2b2b", 7) +
      '<circle cx="36" cy="' + (mid - 8) + '" r="6" fill="#2b2b2b"/><circle cx="36" cy="' + (mid - 8) + '" r="2.6" fill="#fff"/>';
  if (kind === "pez-unicornio")
    front += '<polygon points="68,14 80,-8 84,16" fill="#ffd93b" stroke="#a86e04" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M58 12 q-8 12 -2 24 q-10 -4 -8 -16 q1 -9 10 -8 Z" fill="#ff8fab" stroke="#c2185b" stroke-width="2.4" stroke-linejoin="round"/>';
  if (kind === "golden")
    front += '<path d="M62 12 l3 -10 l6 7 l6 -9 l3 12 Z" fill="#ffd93b" stroke="#a86e04" stroke-width="2.6" stroke-linejoin="round"/>';
  if (kind === "pez-limon")
    front += '<path d="M56 12 q2 -12 14 -12 q0 12 -14 12 Z" fill="#4caf2e" stroke="#2c7a1e" stroke-width="2.6" stroke-linejoin="round"/>';
  if (kind === "atun-rojo")
    front += spots([[30, bot - 4, 2.6], [40, bot - 3, 2.6], [50, bot - 3, 2.6]], "#ffd93b");
  if (kind === "jurel")
    front += '<path d="M24 ' + mid + ' Q52 ' + (mid - 3) + ' 80 ' + mid + '" fill="none" stroke="' + accent + '" stroke-width="3" stroke-dasharray="5 4"/>';
  if (kind === "lisa")
    front += '<path d="M26 ' + (mid - 8) + ' H78 M26 ' + mid + ' H80 M28 ' + (mid + 8) + ' H76" stroke="' + accent + '" stroke-width="2.6" opacity=".6"/>';
  if (kind === "small" || kind === "guppy" || kind === "payaso")
    front += '<circle cx="66" cy="' + (mid + 7) + '" r="4.6" fill="#ff8fab" opacity=".75"/>';
  var mouth;
  if (kind === "loro")
    mouth = '<path d="M82 32 q10 2 7 9 q-6 5 -11 0 q3 -6 4 -9 Z" fill="#f28c28" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>';
  else if (kind === "mero" || kind === "escorpion")
    mouth = '<ellipse cx="82" cy="' + (mid + 8) + '" rx="6" ry="4.6" fill="#fff" stroke="' + INK + '" stroke-width="2.8"/>';
  else if (kind === "salmon-real")
    mouth = '<path d="M80 ' + (mid + 4) + ' q8 2 6 8 q-7 2 -10 -3" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>';
  else
    mouth = '<path d="M79 ' + (mid + 5) + ' Q84 ' + (mid + 9) + ' 79 ' + (mid + 13) +
      '" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>';
  return '<svg viewBox="0 0 -14 96 86" aria-hidden="true">' +
    '<defs><clipPath id="' + clipId + '"><path d="' + shape + '"/></clipPath></defs>' +
    tail + dorsal +
    '<path d="' + shape + '" fill="' + body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<g clip-path="url(#' + clipId + ')">' + pat +
    '<ellipse cx="52" cy="' + (bot - 2) + '" rx="30" ry="12" fill="#ffffff" opacity=".32"/>' +
    '<ellipse cx="46" cy="' + (top + 7) + '" rx="24" ry="8" fill="#ffffff" opacity=".28"/></g>' +
    '<path d="M64 ' + (top + 8) + ' Q58 ' + mid + ' 64 ' + (bot - 8) +
      '" fill="none" stroke="' + INK + '" stroke-width="2.6" opacity=".45"/>' +
    '<path d="M40 ' + (bot - 10) + ' Q49 ' + (bot + 1) + ' 59 ' + (bot - 5) +
      ' Q50 ' + (bot - 14) + ' 40 ' + (bot - 10) + ' Z" fill="' +
      shadeHex(body, 0.85) + '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    front + eye(72, mid - 6, 6) + mouth + "</svg>";
}


/* ---------- Mascotas cartoon ----------
   De frente y redonditas, como el pollito: perrito, gato,
   pingüino que se desliza de barriga y búho que vuela a tu lado.
   frame: 0 y 1 son el movimiento (trote, deslizamiento o aleteo),
   2 quieto, 3 sentado. */
function petEmoji(def) {
  return { dog: "🐶", cat: "🐱", penguin: "🐧", owl: "🦉", unicorn: "🦄" }[def.kind] || "🐾";
}
function petKindLabel(def) {
  return { dog: "Perrito", cat: "Gato", penguin: "Pingüino", owl: "Búho", unicorn: "Unicornio" }[def.kind] || "Mascota";
}
function petSound(def) {
  return { dog: "bark", cat: "meow", penguin: "squawk", owl: "hoot", unicorn: "sparkle" }[def.kind] || "pop";
}
function petFlies(def) {
  return !!def && (def.kind === "owl" || def.kind === "unicorn");
}
function petBubbleText(def) {
  return { dog: "¡Guau! 💛", cat: "¡Miau! 💛",
    penguin: "¡A deslizar! 💛", owl: "¡Uhuu! 💛",
    unicorn: "¡Brilla! 🦄✨" }[def.kind] || "💛";
}

/* ---------- Accesorios para mascotas (v2.16.0) ----------
   Un solo accesorio por mascota, comprado para siempre en el
   catálogo de la Tienda de mascotas. Se dibuja sobre cualquier
   especie (perro, gato, pingüino o búho) y viaja en presencia
   como pet.acc: las versiones antiguas lo ignoran sin romperse
   y un id desconocido se dibuja sin accesorio. */
var PET_ACC_DEFS = [
  { id: "lazo-mascota", name: "Lazo rosa", emoji: "🎀", price: 45,
    blurb: "Un lacito para la oreja, la aleta o el penacho" },
  { id: "flor-mascota", name: "Flor de nieve", emoji: "🌸", price: 50,
    blurb: "La primera flor de la isla, para tu mascota" },
  { id: "gorra-mascota", name: "Gorra de explorador", emoji: "🧢", price: 60,
    blurb: "Para explorar la isla con estilo" },
  { id: "gafas-mascota", name: "Gafas de sol", emoji: "🕶️", price: 70,
    blurb: "Demasiado guapo para la nieve" },
  { id: "bufanda-mascota", name: "Bufanda arcoíris", emoji: "🧣", price: 75,
    blurb: "Todos los colores, bien calentita" },
  { id: "cascabel-mascota", name: "Collar con cascabel", emoji: "🔔", price: 80,
    blurb: "Tilín, tilín… se le oye venir" },
  { id: "mochila-mascota", name: "Mochilita de maíz", emoji: "🎒", price: 95,
    blurb: "Para llevar sus galletas de maíz" },
  { id: "alas-mascota", name: "Alitas de mariposa", emoji: "🦋", price: 120,
    blurb: "Moradas y rosas, con lunares" },
  { id: "corona-mascota", name: "Corona real", emoji: "👑", price: 140,
    blurb: "La realeza de las mascotas" }
];
function petAccDef(id) {
  for (var i = 0; i < PET_ACC_DEFS.length; i++)
    if (PET_ACC_DEFS[i].id === id) return PET_ACC_DEFS[i];
  return null;
}
function cleanPetAcc(id) { return petAccDef(id) ? id : ""; }
/* Puntos de anclaje por especie en el lienzo 100×92 de la mascota */
function petAccAnchors(kind) {
  if (kind === "penguin")
    return { topX: 69, topY: 17, capY: 13, eyeY: 30, neckY: 50 };
  if (kind === "owl")
    return { topX: 70, topY: 20, capY: 16, eyeY: 38, neckY: 54 };
  if (kind === "unicorn")
    return { topX: 71, topY: 19, capY: 11, eyeY: 34, neckY: 59 };
  return { topX: 71, topY: 15, capY: 9, eyeY: 33, neckY: 57 };
}
function petAccBehindSVG(accId, kind) {
  if (accId === "alas-mascota") {
    return volGroup(
      '<path d="M48 50 C28 20 2 16 1 34 C0 50 26 58 47 57 Z" fill="#b388e6" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M52 50 C72 20 98 16 99 34 C100 50 74 58 53 57 Z" fill="#b388e6" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M47 61 C24 54 4 61 7 75 C10 87 36 82 48 70 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M53 61 C76 54 96 61 93 75 C90 87 64 82 52 70 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="14" cy="36" r="5" fill="#ffd93b"/><circle cx="86" cy="36" r="5" fill="#ffd93b"/>' +
      '<circle cx="27" cy="46" r="3.4" fill="#ffffff" opacity=".85"/><circle cx="73" cy="46" r="3.4" fill="#ffffff" opacity=".85"/>' +
      '<circle cx="19" cy="70" r="3.6" fill="#b388e6"/><circle cx="81" cy="70" r="3.6" fill="#b388e6"/>',
      0, 12, 100, 78, 0.8);
  }
  if (accId === "mochila-mascota") {
    return volGroup(
      '<rect x="3" y="40" width="94" height="46" rx="18" fill="#ffd93b" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<path d="M11 50 v28 M89 50 v28" stroke="#e09a10" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="11" cy="60" r="2.6" fill="#f5b921"/><circle cx="11" cy="70" r="2.6" fill="#f5b921"/>' +
      '<circle cx="89" cy="60" r="2.6" fill="#f5b921"/><circle cx="89" cy="70" r="2.6" fill="#f5b921"/>' +
      '<ellipse cx="13" cy="34" rx="7" ry="14" transform="rotate(-30 13 34)" fill="#4caf2e" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<ellipse cx="87" cy="34" rx="7" ry="14" transform="rotate(30 87 34)" fill="#6fce7e" stroke="' + INK + '" stroke-width="2.6"/>',
      0, 18, 100, 72, 0.8);
  }
  return "";
}
function petAccFrontSVG(accId, kind) {
  var a = petAccAnchors(kind), s = "";
  if (accId === "lazo-mascota") {
    s += '<ellipse cx="' + (a.topX - 10) + '" cy="' + a.topY + '" rx="11" ry="7" transform="rotate(-24 ' +
      (a.topX - 10) + ' ' + a.topY + ')" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<ellipse cx="' + (a.topX + 10) + '" cy="' + a.topY + '" rx="11" ry="7" transform="rotate(24 ' +
      (a.topX + 10) + ' ' + a.topY + ')" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<path d="M' + (a.topX - 4) + ' ' + (a.topY + 5) + ' l-3 9 l6 -3 l3 5 l2 -9 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="' + a.topX + '" cy="' + a.topY + '" r="5" fill="#e6396b" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<circle cx="' + (a.topX - 1.6) + '" cy="' + (a.topY - 1.6) + '" r="1.6" fill="#ffd9e4"/>';
  } else if (accId === "flor-mascota") {
    for (var i = 0; i < 5; i++) {
      var ang = i / 5 * Math.PI * 2 - Math.PI / 2;
      s += '<circle cx="' + (a.topX + Math.cos(ang) * 8).toFixed(1) + '" cy="' +
        (a.topY + Math.sin(ang) * 8).toFixed(1) + '" r="6.6" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.5"/>';
    }
    s += '<circle cx="' + a.topX + '" cy="' + a.topY + '" r="5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<circle cx="' + (a.topX - 1.6) + '" cy="' + (a.topY - 1.6) + '" r="1.6" fill="#fff3b0"/>';
  } else if (accId === "gorra-mascota") {
    s += '<path d="M25 ' + (a.capY + 15) + ' A25 21 0 0 1 75 ' + (a.capY + 15) + ' Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M50 ' + (a.capY - 6) + ' Q42 ' + (a.capY + 4) + ' 41 ' + (a.capY + 15) + ' M50 ' + (a.capY - 6) + ' Q58 ' + (a.capY + 4) + ' 59 ' + (a.capY + 15) + '" fill="none" stroke="#155aab" stroke-width="2.6" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="' + (a.capY + 17) + '" rx="25" ry="6" fill="#155aab" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<path d="M34 ' + (a.capY + 15.5) + ' Q50 ' + (a.capY + 20) + ' 66 ' + (a.capY + 15.5) + '" fill="none" stroke="#7ec3f7" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="50" cy="' + (a.capY - 6) + '" r="4" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>';
  } else if (accId === "corona-mascota") {
    s += '<path d="M32 ' + (a.capY + 14) + ' L34 ' + (a.capY - 8) + ' L44 ' + (a.capY + 4) + ' L50 ' +
      (a.capY - 12) + ' L56 ' + (a.capY + 4) + ' L66 ' + (a.capY - 8) + ' L68 ' + (a.capY + 14) +
      ' Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="' + (a.capY + 7) + '" r="3.6" fill="#e63946"/>' +
      '<circle cx="39" cy="' + (a.capY + 8) + '" r="2.8" fill="#2b84d8"/>' +
      '<circle cx="61" cy="' + (a.capY + 8) + '" r="2.8" fill="#4caf2e"/>';
  } else if (accId === "gafas-mascota") {
    s += '<path d="M24 ' + (a.eyeY - 4) + ' H76" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<rect x="26" y="' + (a.eyeY - 7) + '" width="21" height="15" rx="7" fill="#26313d" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="53" y="' + (a.eyeY - 7) + '" width="21" height="15" rx="7" fill="#26313d" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M30 ' + (a.eyeY - 4) + ' l8 8 M38 ' + (a.eyeY - 4) + ' l5 5 M57 ' + (a.eyeY - 4) + ' l8 8 M65 ' + (a.eyeY - 4) + ' l5 5" stroke="#bdeffd" stroke-width="3" stroke-linecap="round"/>';
  } else if (accId === "bufanda-mascota") {
    var cols = ["#e63946", "#f28c28", "#ffd93b", "#4caf2e", "#2b84d8"];
    s += '<path d="M25 ' + a.neckY + ' Q50 ' + (a.neckY + 11) + ' 75 ' + a.neckY + ' L75 ' +
      (a.neckY + 10) + ' Q50 ' + (a.neckY + 21) + ' 25 ' + (a.neckY + 10) + ' Z" fill="#e63946" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
    cols.forEach(function (c, i) {
      s += '<path d="M' + (34 + i * 8) + ' ' + (a.neckY + 3 + Math.sin(i) * 1.5) + ' v7" stroke="' + c +
        '" stroke-width="5" stroke-linecap="round"/>';
    });
    s += '<path d="M64 ' + (a.neckY + 8) + ' L70 ' + (a.neckY + 26) + ' L58 ' + (a.neckY + 27) +
      ' L56 ' + (a.neckY + 10) + ' Z" fill="#2b84d8" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<path d="M59 ' + (a.neckY + 27) + ' v5 M64 ' + (a.neckY + 27) + ' v5 M69 ' + (a.neckY + 26) + ' v5" stroke="#ffd93b" stroke-width="2.6" stroke-linecap="round"/>';
  } else if (accId === "cascabel-mascota") {
    s += '<path d="M28 ' + a.neckY + ' Q50 ' + (a.neckY + 10) + ' 72 ' + a.neckY + ' L72 ' +
      (a.neckY + 7) + ' Q50 ' + (a.neckY + 17) + ' 28 ' + (a.neckY + 7) + ' Z" fill="#7d54b8" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="' + (a.neckY + 15) + '" r="7.5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<path d="M44 ' + (a.neckY + 17) + ' h12 M50 ' + (a.neckY + 17) + ' v5" stroke="#a86e04" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="47" cy="' + (a.neckY + 11.5) + '" r="2.2" fill="#fff3b0"/>';
  } else if (accId === "mochila-mascota") {
    s += '<path d="M31 ' + (a.neckY - 8) + ' Q27 ' + (a.neckY + 12) + ' 34 ' + (a.neckY + 26) +
      ' M69 ' + (a.neckY - 8) + ' Q73 ' + (a.neckY + 12) + ' 66 ' + (a.neckY + 26) +
      '" fill="none" stroke="#e07b1f" stroke-width="6.4" stroke-linecap="round"/>' +
      '<rect x="27.5" y="' + (a.neckY + 10) + '" width="8" height="7" rx="2" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<rect x="64.5" y="' + (a.neckY + 10) + '" width="8" height="7" rx="2" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.2"/>';
  } else if (accId === "alas-mascota") {
    s += '<path d="M32 ' + (a.neckY - 6) + ' Q30 ' + (a.neckY + 12) + ' 35 ' + (a.neckY + 24) +
      ' M68 ' + (a.neckY - 6) + ' Q70 ' + (a.neckY + 12) + ' 65 ' + (a.neckY + 24) +
      '" fill="none" stroke="#9b72cf" stroke-width="4.6" stroke-linecap="round"/>';
  }
  return volGroup(s, 0, 0, 100, 92, 0.7);
}
function penguinSVG(d, frame, accId) {
  var slide = frame === 0 || frame === 1, sitting = frame === 3;
  /* Al deslizarse en la sala (frame 0) el balanceo lo hace CSS
     de forma continua; el frame 1 es la foto fija de la carrera */
  var tilt = frame === 1 ? 9 : 0;
  var s = '<svg viewBox="0 0 100 92" aria-hidden="true">' +
    '<ellipse cx="50" cy="89" rx="30" ry="4.6" fill="rgba(23,63,95,.22)"/>';
  if (slide) /* nieve que salpica al deslizarse de barriga */
    s += '<g fill="#ffffff" stroke="#bcd9f2" stroke-width="2.4">' +
      '<circle cx="14" cy="80" r="6"/><circle cx="24" cy="86" r="4.6"/>' +
      '<circle cx="86" cy="82" r="5.2"/><circle cx="77" cy="87" r="3.8"/></g>';
  s += '<g class="penguin-tilt" transform="rotate(' + tilt + ' 50 58)">';
  s += petAccBehindSVG(accId, "penguin");
  /* Aletas: hacia atrás al deslizarse, abiertas al sentarse */
  var flip = slide ? "M22 52 Q6 62 8 76 Q20 72 27 62 Z" : "M23 50 Q8 58 12 74 Q24 68 28 58 Z";
  var flipR = slide ? "M78 52 Q94 62 92 76 Q80 72 73 62 Z" : "M77 50 Q92 58 88 74 Q76 68 72 58 Z";
  s += '<path d="' + flip + '" fill="' + d.dark + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="' + flipR + '" fill="' + d.dark + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M19 56 Q13 64 15 72 M81 56 Q87 64 85 72" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity=".35"/>';
  /* Pies naranjas */
  var fy = sitting ? 85 : 86, frx = sitting ? 13 : 11;
  s += '<ellipse cx="35" cy="' + fy + '" rx="' + frx + '" ry="5.6" fill="#f28c28" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<ellipse cx="65" cy="' + fy + '" rx="' + frx + '" ry="5.6" fill="#f28c28" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<path d="M30 ' + (fy - 2) + ' v4 M37 ' + (fy - 2.4) + ' v4.4 M63 ' + (fy - 2.4) + ' v4.4 M70 ' + (fy - 2) + ' v4" stroke="#c96a12" stroke-width="2.2" stroke-linecap="round"/>';
  /* Cuerpo con barriga blanca */
  s += '<path d="M50 12 C68 12 80 32 80 56 C80 78 67 88 50 88 C33 88 20 78 20 56 C20 32 32 12 50 12 Z" fill="' +
    d.body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M66 20 C76 32 80 44 80 56 C80 74 71 85 58 88 C68 78 72 66 71 52 C70 38 68 28 66 20 Z" fill="' + d.dark + '" opacity=".45"/>' +
    '<path d="M36 17 C27 26 21.5 40 21 56 C20.6 70 25 81 34 86 C27 76 24.5 64 25.5 50 C26.4 36 30 24 36 17 Z" fill="#ffffff" opacity=".28"/>' +
    '<ellipse cx="50" cy="60" rx="19" ry="25" fill="' + d.belly + '"/>' +
    '<path d="M63 44 C68 54 68 70 61 80 C66 69 66 55 63 44 Z" fill="' + d.dark + '" opacity=".14"/>' +
    '<ellipse cx="50" cy="82" rx="14" ry="4.6" fill="' + d.dark + '" opacity=".16"/>' +
    /* Parche facial blanco alrededor de ojos y pico */
    '<ellipse cx="50" cy="34" rx="21" ry="18.5" fill="' + d.belly + '"/>';
  if (d.pattern === "spot")
    s += '<ellipse cx="31" cy="40" rx="7" ry="10" transform="rotate(16 31 40)" fill="' + d.dark + '" opacity=".5"/>';
  /* Cara: ojos, mofletes y pico */
  s += '<ellipse cx="32" cy="38" rx="6" ry="3.8" fill="#ff9db8" opacity=".6"/>' +
    '<ellipse cx="68" cy="38" rx="6" ry="3.8" fill="#ff9db8" opacity=".6"/>' +
    '<ellipse cx="39" cy="30" rx="6.2" ry="8.2" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<ellipse cx="61" cy="30" rx="6.2" ry="8.2" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="40" cy="32" r="3.5" fill="' + INK + '"/><circle cx="62" cy="32" r="3.5" fill="' + INK + '"/>' +
    '<circle cx="41.3" cy="30.4" r="1.3" fill="#fff"/><circle cx="63.3" cy="30.4" r="1.3" fill="#fff"/>' +
    '<path d="M43 40 Q50 37 57 40 Q54 47 50 47 Q46 47 43 40 Z" fill="#f28c28" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<ellipse cx="47" cy="40.6" rx="3" ry="1.5" transform="rotate(-14 47 40.6)" fill="#ffe1a8"/>';
  /* Bufanda con medallita */
  s += '<path d="M29 50 Q50 59.5 71 50 L71 57.5 Q50 67 29 57.5 Z" fill="' + (d.scarf || "#2b84d8") +
    '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M63 58 L68 73 L58 74 L56 60 Z" fill="' + (d.scarf || "#2b84d8") +
    '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M59.5 74 v4 M64 73.6 v4" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>' +
    '<circle cx="50" cy="61.5" r="5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>' +
    '<circle cx="48.2" cy="59.6" r="1.6" fill="#fff3b0"/>';
  s += petAccFrontSVG(accId, "penguin");
  return s + "</g></svg>";
}
function owlSVG(d, frame, accId) {
  var flap = frame === 0 || frame === 1, sitting = frame === 3;
  var wingUp = frame === 0;
  var s = '<svg viewBox="0 0 100 92" aria-hidden="true">' +
    '<ellipse cx="50" cy="89" rx="29" ry="4.6" fill="rgba(23,63,95,.22)"/>';
  s += petAccBehindSVG(accId, "owl");
  /* Alas: aleteando al volar, plegadas al posarse */
  var wl = flap
    ? (wingUp ? "M24 46 Q2 30 4 12 Q22 22 30 38 Z" : "M24 52 Q4 56 6 74 Q22 68 29 58 Z")
    : "M24 48 Q10 60 15 76 Q27 68 30 56 Z";
  var wr = flap
    ? (wingUp ? "M76 46 Q98 30 96 12 Q78 22 70 38 Z" : "M76 52 Q96 56 94 74 Q78 68 71 58 Z")
    : "M76 48 Q90 60 85 76 Q73 68 70 56 Z";
  s += '<path class="owl-wing-l" d="' + wl + '" fill="' + d.dark + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path class="owl-wing-r" d="' + wr + '" fill="' + d.dark + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    (flap ? "" :
      '<path d="M19 56 Q15 66 19 74 M81 56 Q85 66 81 74" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".3"/>');
  /* Patitas con garras */
  var fy = sitting ? 86 : 84;
  s += '<path d="M35 ' + fy + ' h13 M38 ' + (fy - 3) + ' v6 M44 ' + (fy - 3) + ' v6 M52 ' + fy + ' h13 M55 ' + (fy - 3) + ' v6 M61 ' + (fy - 3) + ' v6" stroke="#f28c28" stroke-width="4" stroke-linecap="round"/>';
  /* Cuerpo redondito con barriga de plumas */
  s += '<path d="M50 16 C68 16 80 34 80 56 C80 78 67 88 50 88 C33 88 20 78 20 56 C20 34 32 16 50 16 Z" fill="' +
    d.body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M66 23 C76 35 80 46 80 56 C80 74 71 85 58 88 C68 78 72 66 71 52 C70 39 68 30 66 23 Z" fill="' + d.dark + '" opacity=".4"/>' +
    '<path d="M36 20 C27 29 21.5 42 21 56 C20.6 70 25 81 34 86 C27 76 24.5 64 25.5 50 C26.4 37 30 26 36 20 Z" fill="#ffffff" opacity=".3"/>' +
    '<ellipse cx="50" cy="66" rx="17" ry="19" fill="' + d.belly + '"/>' +
    '<path d="M40 58 q5 5 10 0 q5 5 10 0 M39 67 q5.5 5 11 0 q5.5 5 11 0 M41 76 q4.5 4.5 9 0 q4.5 4.5 9 0" fill="none" stroke="' + d.dark + '" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>' +
    /* Disco facial en forma de corazón */
    '<path d="M50 54 C38 54 27 46 27 35 C27 25 35 19 43 21 C47 22 50 26 50 29 C50 26 53 22 57 21 C65 19 73 25 73 35 C73 46 62 54 50 54 Z" fill="' + d.belly + '" opacity=".92"/>';
  /* Penachos de las orejas */
  s += '<polygon points="30,24 24,6 42,15" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<polygon points="70,24 76,6 58,15" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>';
  /* Ojos enormes de búho y pico pequeño */
  s += '<circle cx="38" cy="38" r="12.5" fill="#fff" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="62" cy="38" r="12.5" fill="#fff" stroke="' + INK + '" stroke-width="3"/>' +
    '<circle cx="38" cy="39" r="6" fill="' + INK + '"/><circle cx="62" cy="39" r="6" fill="' + INK + '"/>' +
    '<circle cx="40" cy="36.6" r="2" fill="#fff"/><circle cx="64" cy="36.6" r="2" fill="#fff"/>' +
    '<ellipse cx="27" cy="50" rx="5.6" ry="3.6" fill="#ff9db8" opacity=".55"/>' +
    '<ellipse cx="73" cy="50" rx="5.6" ry="3.6" fill="#ff9db8" opacity=".55"/>' +
    '<polygon points="45,48 55,48 50,55" fill="#f28c28" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<circle cx="48" cy="50" r="1.4" fill="#ffe1a8"/>';
  s += petAccFrontSVG(accId, "owl");
  return s + "</svg>";
}
/* Unicornio de verdad: poni blanco de frente con cuerno
   dorado en espiral, crin y cola arcoíris, hocico rosado
   con ollares y alitas de plumas (vuela a tu lado). Nada de
   gato disfrazado: sin bigotes ni boca de gato. */
function unicornSVG(d, frame, accId) {
  var sitting = frame === 3, flap = frame === 0 || frame === 1;
  var legL = frame === 0 ? 84 : 87, legR = frame === 1 ? 84 : 87;
  var s = '<svg viewBox="0 0 100 92" aria-hidden="true">' +
    '<ellipse cx="50" cy="89.5" rx="30" ry="4.4" fill="rgba(23,63,95,.2)"/>';
  s += petAccBehindSVG(accId, "unicorn");
  /* Cola arcoíris ondeando por la derecha */
  s += '<path class="pet-tail" d="M74 56 Q97 54 96 38 Q95 29 88 33 Q91 49 68 50 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M75 63 Q97 64 97 49 Q97 41 90 44 Q91 58 69 57 Z" fill="#5db2f0" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M74 70 Q93 74 94 60 Q94 52 88 56 Q87 67 68 64 Z" fill="#b388e6" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>';
  /* Alitas de plumas a los lados del lomo */
  var wy = flap && frame === 0 ? -4 : 2;
  s += '<g transform="translate(0 ' + wy + ')">' +
    '<path d="M28 54 Q10 50 7 36 Q17 38 24 44 Q15 44 10 41 Q18 52 28 57 Z" fill="#ffe3f0" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M72 54 Q90 50 93 36 Q83 38 76 44 Q85 44 90 41 Q82 52 72 57 Z" fill="#ffe3f0" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M25 51 Q17 48 12 43 M75 51 Q83 48 88 43" fill="none" stroke="#ff8fab" stroke-width="2.4" stroke-linecap="round"/></g>';
  /* Cuerpo de poni con barriga rosada y estrella en el flanco */
  s += '<path d="M50 42 C68 42 79 54 79 68 C79 81 66 88 50 88 C34 88 21 81 21 68 C21 54 32 42 50 42 Z" fill="' +
    d.body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M66 48 C75 55 79 61 79 68 C79 79 70 86 58 88 C67 80 70 70 69 60 C68.6 55 67.4 51 66 48 Z" fill="' + d.dark + '" opacity=".45"/>' +
    '<ellipse cx="50" cy="74" rx="16" ry="12.5" fill="' + d.belly + '"/>' +
    '<polygon points="' + starPoints(50, 73, 7.5, 3.4) + '" fill="#ffd93b" stroke="#a86e04" stroke-width="2" stroke-linejoin="round"/>';
  /* Patas delanteras con cascos dorados */
  if (sitting) {
    s += '<ellipse cx="31" cy="83" rx="12" ry="7.5" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="69" cy="83" rx="12" ry="7.5" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M20 84 Q31 79 42 84 L42 88 Q31 91 20 88 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M58 84 Q69 79 80 84 L80 88 Q69 91 58 88 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<rect x="40" y="66" width="8" height="17" rx="4" fill="' + d.body + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<rect x="52" y="66" width="8" height="17" rx="4" fill="' + d.body + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<path d="M40 79 h8 v5 q-4 2 -8 0 Z M52 79 h8 v5 q-4 2 -8 0 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
  } else {
    s += '<rect x="35" y="70" width="9" height="' + (legL - 70) + '" rx="4.5" fill="' + d.body + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<rect x="56" y="70" width="9" height="' + (legR - 70) + '" rx="4.5" fill="' + d.body + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<path d="M35 ' + (legL - 5) + ' h9 v4 q-4.5 2.4 -9 0 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M56 ' + (legR - 5) + ' h9 v4 q-4.5 2.4 -9 0 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
  }
  /* Crin larga arcoíris cayendo a los dos lados del cuello */
  s += '<path d="M31 18 Q16 30 19 54 Q20 66 27 68 Q24 48 30 34 Q33 26 31 18 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M69 18 Q84 30 81 54 Q80 66 73 68 Q76 48 70 34 Q67 26 69 18 Z" fill="#5db2f0" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M34 24 Q26 38 28 58 Q29 64 33 63 Q31 44 36 32 Z" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M66 24 Q74 38 72 58 Q71 64 67 63 Q69 44 64 32 Z" fill="#b388e6" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';
  /* Orejas de caballo, redondeadas */
  s += '<path d="M33 20 Q27 6 34 4 Q41 6 40 17 Q36 21 33 20 Z" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M67 20 Q73 6 66 4 Q59 6 60 17 Q64 21 67 20 Z" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M34.5 16 Q32 9 35 8 Q38 10 37.5 15 Z" fill="#ffb7d5"/>' +
    '<path d="M65.5 16 Q68 9 65 8 Q62 10 62.5 15 Z" fill="#ffb7d5"/>';
  /* Cara alargada de poni, estrechándose hacia el hocico */
  s += '<path d="M50 13 C64 13 72 24 71 37 C70 50 63 61 50 61 C37 61 30 50 29 37 C28 24 36 13 50 13 Z" fill="' +
    d.body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M63 17 C69 23 71 30 71 37 C71 48 65 57 56 60 C63 52 66 43 65 33 C64.5 27 64 21 63 17 Z" fill="' + d.dark + '" opacity=".35"/>' +
    '<ellipse cx="39" cy="20" rx="8" ry="5" transform="rotate(-22 39 20)" fill="#ffffff" opacity=".5"/>';
  /* Flequillo de crin entre las orejas, bajo el cuerno */
  s += '<path d="M36 16 Q42 7 50 12 Q58 7 64 16 Q59 21 54 18 Q50 23 46 18 Q41 21 36 16 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M43 13 Q50 9 57 13 Q53 16 50 14.5 Q47 16 43 13 Z" fill="#5db2f0"/>';
  /* Cuerno dorado en espiral */
  s += '<path d="M50 1 L56.5 17 Q50 20 43.5 17 Z" fill="#ffd93b" stroke="#a86e04" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M47.6 7.5 Q50 9.4 52.4 7.5 M46.2 12 Q50 14.2 53.8 12 M45 16 Q50 18.4 55 16" fill="none" stroke="#e8a33d" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M49 4 L46.8 15" stroke="#fff3b0" stroke-width="2" stroke-linecap="round"/>';
  /* Ojos grandes con pestañas y mofletes */
  s += '<ellipse cx="33" cy="44" rx="5.6" ry="3.6" fill="#ff9db8" opacity=".6"/>' +
    '<ellipse cx="67" cy="44" rx="5.6" ry="3.6" fill="#ff9db8" opacity=".6"/>' +
    '<ellipse cx="40" cy="34" rx="6" ry="8" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<ellipse cx="60" cy="34" rx="6" ry="8" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="41" cy="36" r="3.5" fill="' + INK + '"/><circle cx="61" cy="36" r="3.5" fill="' + INK + '"/>' +
    '<circle cx="42.3" cy="34.4" r="1.3" fill="#fff"/><circle cx="62.3" cy="34.4" r="1.3" fill="#fff"/>' +
    '<path d="M34.5 28.5 L31 25.5 M36.5 26.8 L34.4 23.4 M65.5 28.5 L69 25.5 M63.5 26.8 L65.6 23.4" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>';
  /* Hocico rosado con ollares y sonrisa */
  s += '<ellipse cx="50" cy="53" rx="11.5" ry="8" fill="#ffd9e4" stroke="' + INK + '" stroke-width="2.8"/>' +
    '<ellipse cx="45.5" cy="51.5" rx="1.9" ry="2.6" fill="#c2187a"/>' +
    '<ellipse cx="54.5" cy="51.5" rx="1.9" ry="2.6" fill="#c2187a"/>' +
    '<path d="M45 57 Q50 60 55 57" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>';
  s += petAccFrontSVG(accId, "unicorn");
  return s + "</svg>";
}
function petSVG(petId, frame, accId) {
  var d = petDef(petId) || PET_DEFS[0];
  if (d.kind === "penguin") return penguinSVG(d, frame, accId);
  if (d.kind === "owl") return owlSVG(d, frame, accId);
  if (d.kind === "unicorn") return unicornSVG(d, frame, accId);
  var dog = d.kind === "dog", sitting = frame === 3;
  var pawL = frame === 0 ? 82 : 86, pawR = frame === 1 ? 82 : 86;
  var s = '<svg viewBox="0 0 100 92" aria-hidden="true">' +
    '<ellipse cx="50" cy="89.5" rx="31" ry="4.6" fill="rgba(23,63,95,.22)"/>';
  s += petAccBehindSVG(accId, d.kind);
  /* Cola contenta asomando por un lado */
  if (dog) {
    s += '<path class="pet-tail" d="M76 66 Q94 60 92 42 Q90 34 84 38 Q78 52 68 58 Z" fill="' + d.dark +
      '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M92 42 Q90 34 84 38 Q86 44 88 48 Q91 46 92 42 Z" fill="' + d.belly + '"/>';
  } else {
    s += '<path class="pet-tail" d="M74 70 Q96 66 94 44 Q93 34 86 36 Q82 54 66 60 Z" fill="' + d.body +
      '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M94 44 Q93 34 86 36 Q88 42 90 47 Q93 46 94 44 Z" fill="' + d.belly + '"/>' +
      (d.pattern === "stripes"
        ? '<path d="M88 44 Q90 52 86 60 M80 52 Q84 58 78 63" fill="none" stroke="' + d.dark + '" stroke-width="3.4" stroke-linecap="round"/>' : "");
  }
  /* Patitas */
  if (sitting) {
    s += '<ellipse cx="28" cy="82" rx="13" ry="8" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="72" cy="82" rx="13" ry="8" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="40" y="66" width="8" height="18" rx="4" fill="' + d.body + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<rect x="52" y="66" width="8" height="18" rx="4" fill="' + d.body + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<path d="M22 78 Q28 73 34 78 M66 78 Q72 73 78 78" fill="none" stroke="' + d.dark + '" stroke-width="2.6" stroke-linecap="round" opacity=".5"/>' +
      '<ellipse cx="44" cy="85" rx="7.5" ry="4.6" fill="' + d.belly + '" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<ellipse cx="56" cy="85" rx="7.5" ry="4.6" fill="' + d.belly + '" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<path d="M41 83.5 v3 M47 83.5 v3 M53 83.5 v3 M59 83.5 v3" stroke="' + d.dark + '" stroke-width="2" stroke-linecap="round"/>';
  } else {
    s += '<ellipse class="paw-l" cx="34" cy="' + pawL + '" rx="10" ry="5.6" fill="' + d.belly + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<ellipse class="paw-r" cx="66" cy="' + pawR + '" rx="10" ry="5.6" fill="' + d.belly + '" stroke="' + INK + '" stroke-width="2.8"/>' +
      '<path d="M30 ' + (pawL - 1.6) + ' v3.6 M37 ' + (pawL - 1.6) + ' v3.6 M63 ' + (pawR - 1.6) + ' v3.6 M70 ' + (pawR - 1.6) + ' v3.6" stroke="' + d.dark + '" stroke-width="2.2" stroke-linecap="round"/>';
  }
  /* Cuerpo redondito */
  s += '<path d="M50 34 C70 34 82 50 82 66 C82 80 68 88 50 88 C32 88 18 80 18 66 C18 50 30 34 50 34 Z" fill="' +
    d.body + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M68 42 C78 50 82 58 82 66 C82 78 72 86 59 88 C69 80 73 70 72 58 C71.4 51 70 46 68 42 Z" fill="' + d.dark + '" opacity=".38"/>' +
    '<path d="M34 39 C25 46 19 55 18.5 66 C18 76 24 84 33 87 C26 79 23 70 24 59 C25 50 29 43 34 39 Z" fill="#ffffff" opacity=".3"/>' +
    '<ellipse cx="50" cy="72" rx="18" ry="15" fill="' + d.belly + '"/>' +
    '<ellipse cx="50" cy="84" rx="13" ry="4" fill="' + d.dark + '" opacity=".15"/>' +
    (!dog && d.pattern === "stripes"
      ? '<path d="M24 58 q6 3 11 1 M65 59 q5 2 11 -1 M26 68 q5 3 10 1 M64 69 q5 2 10 -1" fill="none" stroke="' + d.dark + '" stroke-width="3" stroke-linecap="round" opacity=".55"/>' : "");
  if (d.pattern === "spot") {
    s += '<ellipse cx="30" cy="58" rx="9" ry="12" transform="rotate(18 30 58)" fill="' + d.dark + '" opacity=".55"/>';
  }
  /* Orejas */
  if (dog) {
    s += '<ellipse cx="21" cy="34" rx="10" ry="19" transform="rotate(14 21 34)" fill="' + d.dark + '" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<ellipse cx="79" cy="34" rx="10" ry="19" transform="rotate(-14 79 34)" fill="' + d.dark + '" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<ellipse cx="22" cy="36" rx="4.6" ry="12" transform="rotate(14 22 36)" fill="#ffb7d5" opacity=".55"/>' +
      '<ellipse cx="78" cy="36" rx="4.6" ry="12" transform="rotate(-14 78 36)" fill="#ffb7d5" opacity=".55"/>';
  } else {
    s += '<polygon points="26,26 24,4 44,16" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<polygon points="74,26 76,4 56,16" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<polygon points="29,21 28,10 39,16" fill="#ffb7d5"/>' +
      '<polygon points="71,21 72,10 61,16" fill="#ffb7d5"/>';
  }
  /* Cabeza */
  s += '<circle cx="50" cy="34" r="27" fill="' + d.body + '" stroke="' + INK + '" stroke-width="3.6"/>' +
    '<path d="M66 14 C74 20 77 27 77 34 C77 46 70 56 59 60 C68 52 71 43 70 33 C69.4 25 68 19 66 14 Z" fill="' + d.dark + '" opacity=".3"/>' +
    '<ellipse cx="37" cy="20" rx="9" ry="6" transform="rotate(-24 37 20)" fill="#ffffff" opacity=".32"/>';
  if (d.pattern === "spot" && dog) {
    s += '<ellipse cx="66" cy="26" rx="11" ry="13" transform="rotate(-16 66 26)" fill="' + d.dark + '" opacity=".5"/>';
  }
  if (d.pattern === "stripes") {
    s += '<path d="M40 10 v9 M50 8 v10 M60 10 v9" stroke="' + d.dark + '" stroke-width="4" stroke-linecap="round"/>';
  }
  /* Ojos grandes y mofletes */
  s += '<ellipse cx="31" cy="42" rx="6" ry="3.8" fill="#ff9db8" opacity=".55"/>' +
    '<ellipse cx="69" cy="42" rx="6" ry="3.8" fill="#ff9db8" opacity=".55"/>' +
    '<ellipse cx="39" cy="33" rx="6.4" ry="8.4" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<ellipse cx="61" cy="33" rx="6.4" ry="8.4" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
    '<circle cx="40" cy="35" r="3.6" fill="' + INK + '"/><circle cx="62" cy="35" r="3.6" fill="' + INK + '"/>' +
    '<circle cx="41.3" cy="33.4" r="1.3" fill="#fff"/><circle cx="63.3" cy="33.4" r="1.3" fill="#fff"/>';
  if (dog) {
    /* Hocico con lengua fuera */
    s += '<ellipse cx="50" cy="48" rx="14" ry="10.5" fill="' + d.belly + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="50" cy="43" rx="6.4" ry="4.6" fill="' + INK + '"/>' +
      '<ellipse cx="47.6" cy="41.4" rx="2.4" ry="1.4" transform="rotate(-18 47.6 41.4)" fill="#ffffff" opacity=".8"/>' +
      '<path d="M50 47 v4 M50 51 Q44 56 39 52 M50 51 Q56 56 61 52" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M44 54 Q44 64 50 64 Q56 64 56 54 Q50 57 44 54 Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M50 57 v5" stroke="#e6396b" stroke-width="2.2" stroke-linecap="round"/>' +
      '<ellipse cx="47.4" cy="58.6" rx="1.8" ry="2.8" fill="#ffd9e4" opacity=".85"/>';
  } else {
    /* Naricita, boca de gato y bigotes */
    s += '<polygon points="45,44 55,44 50,49.5" fill="#ff5d8f" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M50 49.5 Q46 54 41.5 51.5 M50 49.5 Q54 54 58.5 51.5" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M26 45 L10 42 M27 50 L12 52 M74 45 L90 42 M73 50 L88 52" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round" opacity=".65"/>';
  }
  /* Collar con medallita */
  s += '<path d="M31 57 Q50 66 69 57 L69 63 Q50 72 31 63 Z" fill="' + (dog ? "#e63946" : "#2b84d8") +
    '" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<circle cx="50" cy="67" r="5" fill="#ffd93b" stroke="' + INK + '" stroke-width="2.4"/>' +
    '<path d="M47.5 67 h5" stroke="#b97a08" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="48.2" cy="65.2" r="1.5" fill="#fff3b0"/>';
  s += petAccFrontSVG(accId, d.kind);
  return s + "</svg>";
}


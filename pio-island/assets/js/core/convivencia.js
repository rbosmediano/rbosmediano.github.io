"use strict";
/* Pio Island · texto seguro, filtro de palabras y limites anti-spam
   Script clasico: comparte el ambito global con el resto de
   assets/js y se carga en el orden de index.html. */
/* ---------- Texto seguro y convivencia ----------
   Filtro básico para el chat y los nombres: palabras feas en
   español e inglés (también con acentos, letras repetidas o
   trucos tipo p.u.t.a o put4) y datos personales evidentes
   (correos y teléfonos) se tapan con *** o •••. Se aplica al
   enviar y al recibir, así también protege de versiones
   antiguas sin filtro. No es perfecto: por eso la tarjeta de
   jugador lleva botón «Silenciar». */
var BAD_WORDS = {};
("puta puto putas putos putamadre mierda joder cojon cojones conyo cabron cabrona " +
 "gilipolas imbecil idiota culero chinga chingada verga pinche maricon marica " +
 "retrasado fuck fucking shit bitch ashole bastard dick pusy cunt whore slut " +
 "faggot retard nigger nigga").split(" ").forEach(function (w) { BAD_WORDS[w] = true; });
function foldForFilter(token) {
  var s = String(token).toLowerCase().replace(/ñ/g, "ny")
    .replace(/^[!|]+|[!|]+$/g, ""); /* ¡...! no es leet, es puntuación */
  if (s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036F]/g, "");
  s = s.replace(/[@4]/g, "a").replace(/3/g, "e").replace(/[1!|]/g, "i")
       .replace(/0/g, "o").replace(/[5$]/g, "s").replace(/7/g, "t");
  s = s.replace(/[^a-z]/g, "").replace(/(.)\1+/g, "$1");
  return s;
}
function filterText(text) {
  var out = String(text == null ? "" : text)
    .replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ");
  out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "•••");
  out = out.replace(/(?:\+\d{1,3}[\s.-]?)?(?:\d{9,15}|\d{3}[\s.-]\d{3}[\s.-]\d{3,4}|\d{3}[\s.-]\d{2}[\s.-]\d{2}[\s.-]\d{2})\b/g, "•••");
  return out.replace(/[A-Za-zÀ-ÖØ-öø-ÿ0-9@$*_!|.-]+/g, function (token) {
    return BAD_WORDS[foldForFilter(token)] ? "***" : token;
  });
}
function cleanDisplayName(raw, fallback, max) {
  var name = filterText(raw).trim().slice(0, max || 16).trim();
  if (!name || /^\*+$/.test(name)) return fallback;
  return name;
}
/* Pollitos silenciados en esta sesión (por su id de sesión):
   no se ven su chat, sus emociones ni su confeti */
var mutedIds = {};
function isMutedActor(a) { return !!(a && a.id && mutedIds[a.id]); }
/* Cubo de fichas: ráfaga corta permitida, inundación no */
function makeTokenBucket(capacity, refillPerSec) {
  var tokens = capacity, last = Date.now();
  return function () {
    var now = Date.now();
    tokens = Math.min(capacity, tokens + (now - last) / 1000 * refillPerSec);
    last = now;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}
var canSendChat = makeTokenBucket(5, 0.5);
var canSendAction = makeTokenBucket(6, 1);
var canSendSocial = makeTokenBucket(3, 0.34);
var canSendFriend = makeTokenBucket(6, 0.2);
var canSendNestVote = makeTokenBucket(10, 0.5);


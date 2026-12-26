"use strict";
/* Pio Island · compatibilidad con la version anterior
   El juego se llama solo Pio Island. Quedan aqui, y solo aqui, los
   identificadores heredados que hacen falta para no perder nada:
   - las claves de guardado antiguas se migran a «pio-island-…»
     al arrancar, sin perder la partida;
   - el canal multijugador antiguo se sigue escuchando y
     publicando en paralelo (ver red/red-mqtt.js), para seguir
     viendo a quien aun juegue con la version anterior.
   Cuando ya nadie use la version anterior, este archivo y el
   canal heredado se pueden retirar. */
var PIO_STORAGE_PREFIX = "pio-island-";
var PIO_LEGACY_STORAGE_PREFIX = "pollitos-";
var PIO_TOPIC = "pio-island/v1/plaza";
var PIO_KEY_MATERIAL = "pio-island::plaza-compartida::v1";
var PIO_LEGACY_TOPIC = "pollitos-despeinados/v1/plaza";
var PIO_LEGACY_KEY_MATERIAL = "pollitos-despeinados::plaza-compartida::v1";

/* Nombre actual de una clave de guardado (heredada o ya nueva) */
function pioStorageKeyName(key) {
  return key.indexOf(PIO_LEGACY_STORAGE_PREFIX) === 0
    ? PIO_STORAGE_PREFIX + key.slice(PIO_LEGACY_STORAGE_PREFIX.length)
    : key;
}

/* Migracion de guardados: copia cada clave heredada a su clave
   «pio-island-…» (si ya existe la nueva, manda la nueva) y retira
   la heredada. Si algo falla a mitad, lo ya copiado queda a salvo
   y la proxima visita lo termina. */
(function migrateLegacyStorage() {
  try {
    var legacy = [];
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (key && key.indexOf(PIO_LEGACY_STORAGE_PREFIX) === 0)
        legacy.push(key);
    }
    legacy.forEach(function (key) {
      var name = pioStorageKeyName(key);
      if (localStorage.getItem(name) === null)
        localStorage.setItem(name, localStorage.getItem(key));
      localStorage.removeItem(key);
    });
  } catch (e) { /* sin guardado accesible: se juega igual */ }
})();

# Pio Island

Juego multijugador para navegador: pollitos en una isla nevada que
caminan, chatean y juegan en salas compartidas. Sin servidor propio:
el multijugador va por un relevo MQTT público con mensajes cifrados
(AES-GCM) y firmados por sesión, y la partida se guarda en el
dispositivo (`localStorage`, claves `pio-island-…`).

## Estructura

```
README.md                   Este archivo, en la raiz: GitHub lo
                            muestra al abrir la carpeta del juego.
index.html                  HTML de todas las pantallas y ventanas.
                            Solo enlaza CSS y JS, en orden.
sw.js                       Service worker (instalar como app).
                            Debe ir junto a index.html.
assets/
  README.md                 Copia de este README, para que viaje
                            siempre con la carpeta assets/.
  manifest.webmanifest      Manifiesto de instalación.
  icon-*.png                Iconos de la app.
  css/                      Estilos, numerados en orden de carga.
  js/
    core/                   Arranque: compatibilidad, guardado,
                            convivencia, ajustes/admin, instalar
                            como app e interruptor de mantenimiento.
    data/                   Datos: novedades y catálogo de tienda.
    arte/                   Dibujo SVG: pollito, iconos, mascotas,
                            salas y muebles.
    editor/                 Editor de escenas (solo admin).
    juego/                  Estado, actores, movimiento, zonas,
                            tienda, sonido, Agencia Pío, bucle.
    red/                    Multijugador MQTT cifrado.
    minijuegos/             Minijuegos clásicos y con Phaser.
    ui/                     Entrada, PioMóvil, perfil, amigos,
                            mascota, eventos y controles.
```

## Reglas para no romper nada

- **El orden de carga es el de `index.html`.** Los CSS conservan su
  cascada histórica (los archivos posteriores pisan a los anteriores)
  y los JS son scripts clásicos que comparten el ámbito global: no
  hay módulos ni `import`/`export`, a propósito, para que el juego
  funcione igual en GitHub Pages y en la vista previa.
- Al publicar una versión nueva, sube el número en `VERSION`
  (`assets/js/data/novedades.js`), en el `?v=` de los `<link>` y
  `<script>` de `index.html`, en la pantalla de mantenimiento y en
  `CACHE` de `sw.js`. El `?v=` evita que un navegador con la versión
  anterior guardada mezcle HTML nuevo con código viejo.
- **Mantenimiento para todos:** `PIO_MAINTENANCE` en
  `assets/js/core/mantenimiento.js` (`true` + publicar = todos ven
  el cartel; `false` + publicar = juego normal).
- **Compatibilidad:** `assets/js/core/compatibilidad.js` concentra
  los identificadores de la versión anterior. Las claves de guardado
  antiguas se migran solas a `pio-island-…` sin perder la partida, y
  el multijugador publica y escucha en el canal nuevo y en el
  heredado, para seguir viendo a quien no haya actualizado (los
  duplicados se descartan por número de secuencia). Cuando la
  versión anterior ya no se use, se puede retirar el canal heredado.

## Publicar en GitHub Pages

Sube los archivos reales, con su estructura, a la carpeta del juego:
`index.html`, `sw.js`, `README.md` y toda la carpeta `assets/`
(css, js, manifiesto e iconos). Nada incrustado como `data:` dentro
del HTML: Chrome/Edge no aceptan un manifiesto `data:` y la
instalación como app no se ofrecería.

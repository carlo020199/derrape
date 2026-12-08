ESTADO: COMPLETO

## Qué se ha hecho
- Rama `release1/pulido-04` (ya existía, local y en origin; PR #37 abierto contra `main`, sin fusionar). `git fetch` hecho. No se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. El `NOCHE_T3_HECHO.md` anterior (BatchedMesh) está renombrado a `NOCHE_T3_noche04_HECHO.md`.
- **Modo de depuración sin `WEBGL_multi_draw`:** `?multidraw=0` en el cliente; `SIN_MULTIDRAW=1` en `npm run medir` (y `PILOTO=…`; `TOMAS=1` mide las tomas a-d y de vuelta con la cámara de carrera y desglosa las llamadas por malla).
- **Árboles sin extensión:** las celdas de antes superaban 95 000 triángulos en las tomas reales (`c-curva-valla` 108 778, `vuelta-55` 113 906). Ahora van en una `InstancedMesh` por modelo con descarte por instancia en `onBeforeRender` (`cullInstances`): mismos árboles que `BatchedMesh`, 3 llamadas en vez de 1. Las celdas siguen con `?arboles=celdas`.
- **Peor encuadre con 8 karts (`a-salida`)**: aún daba 66 llamadas con la extensión y 68 sin ella. Dos cambios sin efecto en los píxeles: (1) kart lejano (> 15 m) con coche y piloto en una sola malla (2 → 1 llamada por kart; piloto fijo en su asiento, sombreado del coche; 586 triángulos como antes) y (2) todos los postes de las vallas en una `InstancedMesh` con descarte por instancia (también baja triángulos).
- No hizo falta LOD ni impostores de árboles.
- Tests nuevos/ajustados en `animasProps.test.ts` y `animas.test.ts`. 311 tests, `npm run build`, `npm run lint` y el test del bot en verde.

## Números medidos (Laguna, `npm run medir`, llamadas / triángulos)
Peor encuadre con 8 karts (`TOMAS=1 KARTS=8`), **sin extensión: `a-salida` 59 / 91 619** (≤ 60 y ≤ 95 000 ✓); con extensión 57 / 91 619. Antes del ajuste: 68 / 94 339 sin extensión y 66 / 94 339 con ella.
| 8 karts | con extensión antes → después | sin extensión antes → después |
|---|---|---|
| `a-salida` | 66 / 94 339 → **57 / 91 619** | 68 / 94 339 → **59 / 91 619** |
| `c-curva-valla` | 49 / 89 667 → 47 / 80 067 | 51 / 89 667 (celdas: más) → 49 / 80 067 |
| `vuelta-55` | 49 / 93 655 → 46 / 84 375 | 51 / 93 655 → 48 / 84 375 |
| resto (b, d, vuelta-25, vuelta-82) | | 44–48 llamadas, ≤ 75 867 |
| parrilla de `medir` | 54 / 79 761 → 44 / 76 721 | 57 / 88 581 (celdas) → **46 / 76 721** |
Con 4 karts, parrilla: 46 / 77 957 → 40 / 74 917 (con) y 49 / 86 777 → 42 / 74 917 (sin). Lía y Calavera en cabeza dan lo mismo en la parrilla.
Capturas modo fijo, `renderer.info`, 4 karts, sin extensión (celdas → ahora): Lía `a-salida` 59 / 97 226 → **56 / 86 702**, `c-curva-valla` 57 / 108 778 → 52 / 77 162, `vuelta-55` 58 / 113 906 → 51 / 82 310; Calavera peor 53 / 84 856.
Píxeles (> 8/255) en a-g y las tres de vuelta, Lía y Calavera: antes del ajuste frente a después ≤ 0,0002 %; modo normal frente a `?multidraw=0` ≤ 0,0002 % (el umbral pedido era 1 %). Peor circuito del juego (Viñedos, 100 296 triángulos): sin cambios. Todo en `medidas.json` (`noche05_t3`).

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts
- /workspace/derrape-release/apps/client/src/render/animasProps.test.ts
- /workspace/derrape-release/apps/client/src/render/animas.test.ts
- /workspace/derrape-release/apps/client/src/render/kartModel.ts (modelo lejano fundido)
- /workspace/derrape-release/scripts/medir-escena.ts
- /workspace/derrape-release/medidas.json (`noche05_t3`)
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md (sección «Árboles sin WEBGL_multi_draw»)
- /workspace/derrape-release/NOCHE_T3_HECHO.md y NOCHE_T3_noche04_HECHO.md (el anterior, renombrado)
- Capturas de comparación (temporales, no en el repo): /tmp/cap-normal, /tmp/cap-sin (celdas), /tmp/cap-sin2 (recortados), /tmp/cap3-normal y /tmp/cap3-sin (estado final)

## Qué falta
- Probar en Safari iOS y Android: qué camino toma (`renderer.extensions.has("WEBGL_multi_draw")`) y fps con y sin `?multidraw=0`. Sin móvil en el box.

## Cómo comprobarlo
- `SIN_MULTIDRAW=1 KARTS=8 npm run medir` (fila `laguna-de-las-animas`: 56 / 79 761) y `SIN_MULTIDRAW=1 TOMAS=1 npm run medir` (`peorToma`).
- `npm run dev -w @derrape/client` y abrir `/?track=laguna-de-las-animas&multidraw=0`; capturas: `EXTRA="&multidraw=0" npm run capturas -- http://localhost:5173 /tmp/x lia`.
- `npm test`, `npm run build`, `npm run lint`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`.

## Bloqueos
Ninguno.

## Decisiones para Carlo
- **No he añadido LOD ni impostores de árboles:** el descarte por instancia deja los triángulos idénticos a los del modo con extensión y no toca el aspecto.
- **Kart lejano:** el piloto va fijo y con el sombreado del coche (antes con el degradado del hueso). No sale en las capturas a-g (0,0002 % de diferencia), pero míralo en carrera real a > 15 m; si no te gusta, se puede devolver la segunda malla a cambio de 1 llamada por kart lejano (`a-salida` con 8 karts volvería a ~66–68).
- Con la extensión presente sigo usando `BatchedMesh` (1 llamada). Los árboles recortados (3 llamadas, sin depender de la extensión) quizá sean más seguros en iOS; decide tras probarlo en el móvil si conviene usarlos siempre.
- `medir` cuenta ~3 000 triángulos más que `renderer.info` con 4 karts (otra colocación de los karts); sirve como cota conservadora.
- Los fps de Safari iOS/Android siguen pendientes de prueba en dispositivo.

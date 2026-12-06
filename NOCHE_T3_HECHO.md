ESTADO: COMPLETO

## Qué se ha hecho
- Rama `release1/pulido-04` (ya existía, local y en origin; PR #37 abierto contra `main`, sin fusionar). `git fetch` hecho. No se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. El `NOCHE_T3_HECHO.md` anterior (BatchedMesh) está renombrado a `NOCHE_T3_noche04_HECHO.md`.
- **Modo de depuración sin `WEBGL_multi_draw`:** `?multidraw=0` en el cliente; `SIN_MULTIDRAW=1` en `npm run medir` (y `PILOTO=…`, `TOMAS=1` para medir las tomas a-d y de vuelta con la cámara de carrera).
- **Medido el modo sin extensión (camino de antes: celdas):** la parrilla de `npm run medir` con 8 karts daba 57 llamadas / 88 581 triángulos (dentro de 60 / 95 000), pero las tomas reales superaban los 95 000 triángulos (`renderer.info`, 4 karts): `c-curva-valla` 108 778, `vuelta-55` 113 906, `vuelta-82` 102 592, `a-salida` 97 226.
- **Arreglo, sin LOD ni impostores:** sin la extensión los árboles van ahora en una `InstancedMesh` por modelo con descarte por instancia en `onBeforeRender` (`cullInstances` en `animasProps.ts`), la misma prueba de esfera que `BatchedMesh`. Mismos árboles visibles → mismos triángulos que con la extensión; cuesta 3 llamadas en vez de 1. Las celdas siguen disponibles con `?arboles=celdas` / `ARBOLES=celdas`.
- Tests nuevos en `animasProps.test.ts` (lote = recortados = celdas en posición/escala/giro/modelo; el descarte deja exactamente los árboles que `BatchedMesh` dibujaría en 5 posiciones de la vuelta). 311 tests, `npm run build`, `npm run lint` y el test del bot en verde.

## Números medidos (Laguna, `npm run medir`, llamadas / triángulos)
| | con extensión (BatchedMesh) | sin extensión, antes (celdas) | sin extensión, después (recortados) |
|---|---|---|---|
| parrilla, 8 karts | 54 / 79 761 | 57 / 88 581 | **56 / 79 761** |
| parrilla, 4 karts | 46 / 77 957 | 49 / 86 777 | 48 / 77 957 |

Lía y Calavera en cabeza dan lo mismo en la parrilla (los dos quedan a < 15 m de la cámara).
Capturas modo fijo, `renderer.info`, 4 karts (sin extensión, celdas → recortados; con extensión):
| toma (Lía) | con extensión | celdas | recortados |
|---|---|---|---|
| a-salida | 56 / 89 422 | 59 / 97 226 | 58 / 89 422 |
| c-curva-valla | 52 / 86 762 | 57 / 108 778 | 54 / 86 762 |
| vuelta-55 | 51 / 87 590 | 58 / 113 906 | 53 / 87 590 |
| vuelta-82 | 51 / 79 808 | 56 / 102 592 | 53 / 79 808 |
Calavera: a-salida 53 / 87 576 → 55; peor sin extensión 55 llamadas (≤ 60). Diferencia de píxeles a-g y vuelta entre modo normal y `?multidraw=0`: 0,0000 % > 8/255 (≤ 1 % pedido). Todo en `medidas.json` (clave `noche05_t3`).

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts
- /workspace/derrape-release/apps/client/src/render/animasProps.test.ts
- /workspace/derrape-release/scripts/medir-escena.ts
- /workspace/derrape-release/medidas.json (`noche05_t3`)
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md (sección «Árboles sin WEBGL_multi_draw»)
- /workspace/derrape-release/NOCHE_T3_HECHO.md y NOCHE_T3_noche04_HECHO.md (el anterior, renombrado)
- Capturas de comparación (temporales, no en el repo): /tmp/cap-normal, /tmp/cap-sin (celdas), /tmp/cap-sin2 (recortados)

## Qué falta
- Probar en Safari iOS y Android: qué camino toma (`renderer.extensions.has("WEBGL_multi_draw")`) y fps con y sin `?multidraw=0`. Sin móvil en el box.

## Cómo comprobarlo
- `SIN_MULTIDRAW=1 KARTS=8 npm run medir` (fila `laguna-de-las-animas`: 56 / 79 761) y `SIN_MULTIDRAW=1 TOMAS=1 npm run medir` (`peorToma`).
- `npm run dev -w @derrape/client` y abrir `/?track=laguna-de-las-animas&multidraw=0`; capturas: `EXTRA="&multidraw=0" npm run capturas -- http://localhost:5173 /tmp/x lia`.
- `npm test`, `npm run build`, `npm run lint`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`.

## Bloqueos
Ninguno.

## Decisiones para Carlo
- **No he añadido LOD ni impostores:** el descarte por instancia deja los triángulos idénticos a los del modo con extensión y no toca el aspecto. Si en el móvil el cuello son los píxeles y no la geometría, el LOD no ayudaría de todos modos.
- **Interpretación del criterio «peor encuadre con 8 karts ≤ 60 llamadas»:** con la fila de la parrilla de `npm run medir` se cumple (56 / 79 761). Con la cámara de `a-salida` y los 8 karts en cuadro salen 66 llamadas **también con la extensión** (68 sin ella): son los karts, no los árboles. Las capturas (4 karts) quedan en 58–59. ¿Quieres un modelo más barato para los karts de la parrilla de salida?
- Con la extensión presente sigo usando `BatchedMesh` (1 llamada). Los recortados (3 llamadas, sin depender de la extensión) quizá sean más seguros en iOS; decide tras probarlo en el móvil si conviene usarlos siempre y quitar la detección.
- `medir` cuenta ~3 000 triángulos más que `renderer.info` con 4 karts (otra colocación de los karts); sirve como cota conservadora.

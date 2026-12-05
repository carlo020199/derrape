ESTADO: COMPLETO

## Qué se ha hecho
- Rama `release1/pulido-03` ya existía (local y en origin); no se ha creado. No se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. El `NOCHE_T3_HECHO.md` anterior está renombrado a `NOCHE_T3_pulido02_HECHO.md`.
- **Árboles en `BatchedMesh`** (`animasProps.ts`, `createTrees`): los tres modelos van en una sola malla (una llamada) con descarte por instancia (`perObjectFrustumCulled`, `sortObjects = false`). Mismas posiciones, escalas, giros, colores por vértice y `toonMaterial`. Las celdas de 300/150 m siguen en el código como alternativa.
- **Alternativa sin `WEBGL_multi_draw`:** en r170 `BatchedMesh` sin esa extensión dibuja una llamada de GL por árbol visible (peor que antes). El cliente la detecta con un contexto WebGL2 desechable y, si falta, usa las celdas de antes. `?arboles=celdas` fuerza las celdas (se usó para generar las capturas «antes»).
- `scripts/medir-escena.ts`: cuenta las instancias visibles de una `BatchedMesh` con la misma prueba que el renderer; `ARBOLES=celdas` mide el camino anterior.
- Test nuevo en `animasProps.test.ts`: el lote y las celdas colocan exactamente los mismos árboles por modelo.
- LOD de árboles lejanos: **no hecho** (paso 3 condicional): el margen ya se cumple sin cambiar nada visible.
- `medidas.json` (clave `noche04_t3`) y `PENDIENTE.md` actualizados. 306 tests, `npm run build`, `npm run lint` y el test del bot en verde.

## Números antes → después
`npm run medir`, Laguna (cámara vertical, parrilla):
| | Llamadas | Triángulos |
|---|---|---|
| 4 karts | 50 → **46** | 80 579 → **74 967** |
| 8 karts | 58 → **54** | 82 383 → **76 771** |

Ribera de las Ánimas (mismo tema, también cambia): 4 karts 54 → 46 / 79 437 → 74 537; 8 karts 62 → 54 / 81 241 → 76 341. El peor circuito en triángulos (Viñedos, 98 492 / 100 296) no cambia.

`renderer.info` en las capturas (modo fijo, Lía, 4 karts):
| Toma | Llamadas | Triángulos |
|---|---|---|
| a-salida | 60 → 56 | 91 028 → **86 432** (el peor) |
| b | 53 → 49 | 80 292 → 68 160 |
| c-curva-valla | 57 → 52 | 93 036 → 79 132 |
| d-laguna | 49 → 46 | 68 004 → 59 632 |
| e-frontal | 50 → 48 | 74 178 → 64 566 |

Peor encuadre con Lía y 4 karts: 86 432 → **margen 8 568 bajo 95 000** (objetivo ≥ 5 000) y 56 llamadas (≤ 60). Antes el peor era c-curva-valla, con 93 036 por `renderer.info` (margen 1 964). Con Calavera Chispas el máximo es 84 586 (a-salida) y 53 llamadas.

Píxeles a-g, Lía y Calavera, modo fijo, «antes» (`?arboles=celdas`, mismo código que T2) frente a «después»: **0,000 % > 8/255** en todas (14 pares); solo `a-salida` tiene 2 píxeles distintos, con diferencia ≤ 8/255. Las capturas se generaron en esta misma ejecución con el mismo cliente, así que es una comparación par a par.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts
- /workspace/derrape-release/apps/client/src/render/animasProps.test.ts
- /workspace/derrape-release/scripts/medir-escena.ts
- /workspace/derrape-release/medidas.json
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md
- /workspace/derrape-release/NOCHE_T3_HECHO.md
- /workspace/derrape-release/NOCHE_T3_pulido02_HECHO.md (el anterior, renombrado)
- Temporales (no versionados): /tmp/t3/ (capturas antes/después, `cmp.py`, `cmp.json`, salidas de `medir`)

## Qué falta
- Confirmar en un iPhone y un Android que (a) el navegador tiene `WEBGL_multi_draw` (si no, usa las celdas, sin ganancia) y (b) los 60 fps se sostienen. Está en `PENDIENTE.md`.

## Cómo comprobarlo
- `KARTS=4 npx tsx scripts/medir-escena.ts` y `KARTS=8 …` (Laguna: 46 y 54 llamadas); `ARBOLES=celdas` da las cifras de antes.
- Con `npm run dev -w @derrape/client`: `npx tsx scripts/capturas-release.ts http://localhost:5173 /tmp/x lia` y lo mismo con `EXTRA="&arboles=celdas"`; comparar las PNG.
- `npm test && npm run build && npm run lint`.

## Bloqueos
- Ninguno. Las capturas de `docs/release-v1/capturas/` siguen siendo anteriores al modo fijo y no se han regenerado ni commiteado (las nuevas están en /tmp/t3).

## Decisiones para Carlo
1. **`WEBGL_multi_draw` en Safari iOS.** No he podido comprobarlo en el box (Chrome con SwiftShader sí la tiene). Si el iPhone no la ofrece, el juego usa las celdas y se queda como antes, sin pérdida; pero la ganancia de este turno solo existe donde la extensión esté. Conviene mirarlo en el móvil.
2. **LOD de árboles lejanos:** no lo he hecho porque no hacía falta; si quieres más margen en móvil, es el siguiente paso, aunque cambia el aspecto lejano.
3. **Las capturas de `docs/release-v1/capturas/` están desfasadas** (anteriores al modo fijo). ¿Las regenero con el modo fijo y las commiteo?
4. **Ribera de las Ánimas** también se beneficia (comparte tema), pero no la he capturado; solo `medir`.

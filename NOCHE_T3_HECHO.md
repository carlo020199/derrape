ESTADO: PARCIAL

## Qué se ha hecho
- Rama `perf/noche-28` creada desde `origin/main`.
- **track.test.ts**: el coste venía de un `expect` por cada par de puntos de `checkShape` (O(n²) aserciones). Ahora se busca el peor par con aritmética plana y se hace una sola aserción (misma condición, mismo mensaje con el par). 10,6 s → 0,35 s (≈30×). Además `testTimeout: 30_000` en `vitest.config.ts`. 3 ejecuciones seguidas de track.test.ts y 3 de la suite completa (292 tests) en verde.
- **Medidas** (`npm run medir`, 8 karts, 390×844): Laguna 59 llamadas / 78 407 triángulos; Desván 43 / 53 782.
- **Medidas en Chrome headless** (`scripts/medir-fps.ts`, parrilla de salida, CPU throttling 4×): Laguna 63 llamadas / 91 564 tri, JS de render 1,06 ms (×1) → 3,43 ms (×4); Desván 47 / 65 312, 0,65 ms → 2,74 ms. El intervalo entre fotogramas (50–70 ms) es el rasterizado por software (SwiftShader) y no representa una GPU móvil.
- **Optimizaciones**: ninguna necesaria; las dos pistas están bajo 90 llamadas, 110 000 triángulos y 16 ms de CPU. No se ha tocado nada visual.
- Lint, build y test del bot en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/packages/shared/src/track.test.ts
- /workspace/derrape-release/vitest.config.ts
- /workspace/derrape-release/scripts/medir-fps.ts
- /workspace/derrape-release/medidas.json (entrada `perf_noche28`)
- /workspace/derrape-release/NOCHE_T3_HECHO.md

## Qué falta
- **El objetivo «asegurar 60 fps en móvil» NO está verificado**: en el box no hay iPhone ni Android; solo hay métricas proxy (llamadas, triángulos, ms de CPU de dibujado con throttling 4×), todas bajo los presupuestos. Por eso el estado es PARCIAL.
- Fps reales en iPhone/Android: solo los confirma Carlo (pendiente de prueba en dispositivo).

## Cómo comprobarlo
- `npx vitest run packages/shared/src/track.test.ts` (×3) y `npm test`.
- `npm run medir`; con el cliente en marcha (`npm run dev -w @derrape/client`): `npx tsx scripts/medir-fps.ts`.

## Bloqueos
Ninguno.

## Decisiones para Carlo
- El throttling de CPU no mueve el intervalo de fotograma porque domina SwiftShader; por eso se mide también el tiempo JS de render. ¿Prefieres una prueba con Remote Debugging en un móvil real?
- Este fichero sustituye al NOCHE_T3_HECHO.md anterior de main (sigue en el historial de git).

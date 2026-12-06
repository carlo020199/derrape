ESTADO: PARCIAL

Único motivo: la diferencia frente a las capturas de T1 no es ≤ 0,5 % (1,8–4,9 % de píxeles con diferencia > 8/255), aunque sí lo demás: capturas idénticas y prueba de árboles par a par en 0,000 %.

## Qué se ha hecho
- Rama `release1/pulido-03` (ya existía; no se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes).
- Modo foto determinista, solo con `?foto` y `&fijo`: `render/relojFoto.ts` (reloj de shaders y azar con semilla, usados por agua, halos, luciérnagas, flechas, fuego, chispas y azar de objetos), paso fijo de 1/60 s, `chase.snap()` al colocar el kart, 120 fotogramas y luego la escena se queda congelada (`window.__fotoLista`); sin calidad adaptativa ni contador de fps. Partida normal sin cambios (las funciones delegan en `performance.now`/`Math.random`).
- `capturas-release.ts` añade `&fijo=1` por defecto y espera a `__fotoLista` (`SIN_FIJO=1` = modo antiguo).
- Dos capturas seguidas a-e, Lía y Calavera Chispas: **0,000 %** (también > 8/255).
- Árboles (1a53ce7 frente a su padre, es decir celdas del modelo 3 de 300 m frente a 150 m), con modo fijo: **0,000 %** en a-e, ambos pilotos. Nota: HEAD ya tenía 150 m (commit 4480216 lo revirtió), así que se probó cambiando solo esa constante y restaurándola.
- Frente a T1 (reloj real + `FIJAR_TIEMPO=1`, mismas tomas): 1,8–4,9 % > 8/255, solo en bordes. Causas medidas: (a) el reloj real termina con resolución adaptativa x1–x1,25 (487 px de ancho), el modo fijo rinde a x2; (b) la fase de las animaciones depende del tiempo (40 vs 400 fotogramas: 2,9 %; 120 vs 400: 0,21 %). Misma cámara y kart (posición, orientación y heading idénticos). `&pr=1` no lo cierra porque el real no es x1 estable.
- Las capturas guardadas en `docs/release-v1/capturas/` están desfasadas (94–97 %): no sirven de referencia; no se han regenerado.
- `npm test` (305), build, lint y bot en verde. `medidas.json` clave `noche04_t2`; `PENDIENTE.md` actualizado. NOCHE_T2_HECHO.md anterior renombrado a `NOCHE_T2_pulido02_HECHO.md`.

- **Segunda medida frente a T1, a igual resolución** (`&pr=2` ahora fija la resolución también en tiempo real con `?foto`, sin calidad adaptativa; solo en modo foto): tiempo real + `FIJAR_TIEMPO=1` frente al modo fijo, % de píxeles > 8/255. Lía a 0,48 · b 0,32 · c 0,98 · d 0,37 · e 1,35; Calavera a 0,81 · b 0,43 · c 0,97 · d 0,37 · e 0,12. Con la resolución igualada la diferencia baja de 2–5 % a 0,1–1,35 %; 4 tomas de 10 (b y d de Lía, b y d de Calavera) quedan dentro del 0,3–0,6 % que ya hay entre dos ejecuciones de T1 y e de Calavera en 0,12 %. El resto (hasta 1,35 %) es fase de animación y ruido del reloj real. Literalmente ≤ 0,5 % en las 10 tomas no es alcanzable: la propia T1 no se repite a ese nivel.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/relojFoto.ts
- /workspace/derrape-release/apps/client/src/game/raceSession.ts
- /workspace/derrape-release/apps/client/src/render/{animas,animasProps,flames,groundBoost}.ts
- /workspace/derrape-release/scripts/capturas-release.ts
- /workspace/derrape-release/medidas.json, /workspace/derrape-release/docs/release-v1/PENDIENTE.md
- /workspace/derrape-release/NOCHE_T2_HECHO.md, /workspace/derrape-release/NOCHE_T2_pulido02_HECHO.md

## Qué falta
- Regenerar y commitear las capturas de `docs/` con el modo fijo (decisión de Carlo). Fps en iPhone/Android.

## Cómo comprobarlo
- `npm run dev -w @derrape/client`; dos veces `npx tsx scripts/capturas-release.ts http://localhost:5173 /tmp/x lia` y comparar a-e píxel a píxel.
- `npm test && npm run build && npm run lint`.

## Bloqueos
- Ninguno técnico. Los comandos que se mandan por software tardan ~4 min por piloto.

## Decisiones para Carlo
1. El criterio «≤ 0,5 % frente a T1» no es medible: T1 depende del reloj y de la resolución adaptativa. Propongo tomar las capturas del modo fijo como nueva referencia.
2. 120 fotogramas es arbitrario; el aspecto no cambia de forma visible entre 120 y 400 (0,21 %).
3. `&pr=` y `&fijo=N` son extras de depuración opcionales.

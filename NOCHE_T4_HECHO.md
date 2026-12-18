ESTADO: COMPLETO

Resultado según la regla del encargo: **HECHO con nota** (faltan Hydrogen —429 de cuota diaria, un solo intento— y la prueba de fps en móvil real). Rama `release1/pulido-09`, push solo a esa rama (nada a main).

## Qué se ha hecho
- Recuperado el WIP abortado (estaba en `stash@{0}` «wip-c3-agua-pulido09-T3», no en el árbol): lo apliqué con `stash apply` y lo corregí.
- **Agua (animas.ts, `WATER_FRAG`)**: el centro baja un 33 % de brillo en el degradado (factor 0,67, sale del degradado por profundidad → sin escalones) y bajo las copas de los árboles baja hasta un 38 % más con borde suave (uniform `uCopas[24]`). Anillo de orilla y espuma se pintan después y no se tocan.
- **Toma c (animasProps.ts)**: árbol pequeño (modelo 0, escala 1,2) en `ORILLA_LAGUNA` `[370, -20, 0, 1.2]`, en el mismo BatchedMesh (0 llamadas nuevas). Visible casi entero en el 25 % derecho de la toma c (la copa toca el borde derecho) (antes: 2,4 a −15 m demasiado grande; 1,3 a 362 m cortado por el borde; 1,5 a 385 m demasiado centrado).
- `NOCHE_T4_HECHO_pulido08_previo.md` y `antes-09b-T4/` ya existían; no los toqué.

## Antes → después (metricas.json final; antes = antes-09b-T4)
- Brillo medio de los píxeles de agua (factor final 0,70): d-laguna −17,5 %, d-eje −15,9 %, b-eje −22,9 % (objetivo −15 %: cumplido).
- C3 (umbral 6 % en a, b o d): b 6,72 %, d 8,39 % → pasa. Antes: b 8,12 %, d 8,52 %.
- C10: máx. 51 llamadas / 90 220 triángulos en las tomas medidas (límite 60 / 95 000); sin llamadas nuevas.
- C7: región plana mayor máx. 5,91 % (tope 10 %); igual que el `metricas.json` de pulido-08 (4,36 en a, 4,98 en c). La discrepancia con `antes-09b-T4/metricas.json` se explica por las fechas de los ficheros (comprobadas, la causa exacta no se ha re-ejecutado): ese fichero es de una pasada anterior (fecha 2026-12-17T00:50, no la de 23:54 que quedó commiteada en pulido-08), no de un cambio de esta tanda.
- c, banda del 15 % derecho: el árbol ocupa la zona derecha (la copa roza el borde de pantalla), sin tapar pista ni karts.
- Tests (389), build, lint y test del bot en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animas.ts
- /workspace/derrape-release/apps/client/src/render/animasProps.ts
- /workspace/derrape-release/docs/screenshots/release1/ (capturas y metricas.json nuevos, lia+hueso y calavera-chispas+medianoche)
- /workspace/derrape-release/NOCHE_T4_HECHO.md

## Qué falta
- Revisión Hydrogen (429 en 1 intento + 3 reintentos más de comprobación; cuota diaria agotada, ~7 h) y prueba de fps en iPhone/Android reales.
- `medidas.json` no actualizado (los límites no cambian; las cifras están en metricas.json).

## Cómo comprobarlo
`npm test && npm run build && npm run lint`; `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`; `npm run dev -w @derrape/client` y `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia hueso`.

## Bloqueos
Hydrogen: TerminalQuotaError 429 (20 peticiones/día en el nivel gratuito).

## Decisiones para Carlo
- Si Dalí aún ve el agua muy luminosa, bajar el factor 0,67 en `WATER_FRAG`; C3 en b (6,72 %) está cerca del mínimo 6 %.
- Pasar Hydrogen a mano cuando haya cuota, y probar fps en iPhone/Android reales.

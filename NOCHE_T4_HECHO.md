ESTADO: COMPLETO

Resultado según la regla del encargo: **HECHO con nota** (faltan Hydrogen —429 de cuota diaria, un solo intento— y la prueba de fps en móvil real). Rama `release1/pulido-09`, push solo a esa rama (nada a main).

## Qué se ha hecho
- Recuperado el WIP abortado (estaba en `stash@{0}` «wip-c3-agua-pulido09-T3», no en el árbol): lo apliqué con `stash apply` y lo corregí.
- **Agua (animas.ts, `WATER_FRAG`)**: el centro baja un 24 % de brillo (factor 0,76, sale del degradado por profundidad → sin escalones) y bajo las copas de los árboles baja hasta un 38 % más con borde suave (uniform `uCopas[24]`). Anillo de orilla y espuma se pintan después y no se tocan.
- **Toma c (animasProps.ts)**: árbol pequeño (modelo 0, escala 1,3) en `ORILLA_LAGUNA` `[362, -19, 0, 1.3]`, en el mismo BatchedMesh (0 llamadas nuevas). Probé antes escala 2,4 a −15 m (demasiado grande) y −24 m a 345 m (fuera de cuadro).
- `NOCHE_T4_HECHO_pulido08_previo.md` y `antes-09b-T4/` ya existían; no los toqué.

## Antes → después (metricas.json; antes = antes-09b-T4)
| toma | C3 % | llamadas / triángulos |
|---|---|---|
| d-laguna | 8,52 → 8,43 | 47/66 762 → 44/64 916 |
| d-eje | 3,75 → 3,29 | 48/71 248 → 45/69 742 |
| b-eje | 2,54 → 2,19 | 52/91 726 → 49/90 220 |
| b-recta-campanario | 8,12 → 6,89 | 51/78 982 → 48/79 540 |
| c-curva-valla | 11,74 → 10,68 | 47/70 254 → 44/68 748 |
- Brillo medio de los píxeles de agua, antes → final (factor 0,76; capturas y metricas.json de `docs/screenshots/release1/` son de la versión final): d-laguna 163,5 → 143,2 (−12,4 %), d-eje 155,3 → 137,8 (−11,3 %), b-eje 166,3 → 140,5 (−15,5 %), b-recta 175,7 → 144,3 (−17,9 %). Objetivo −15 %: b lo cumple; d queda 3 puntos corto (la media incluye orilla y zonas ya oscuras).
- C3 pasa (b 6,89 %, d 8,43 %; umbral 6 % en a, b o d). El margen de b es más estrecho.
- c, banda del 15 % derecho: agua 25,3 % → 11,3 %; árbol visible en el borde derecho sin tapar pista ni karts.
- C10: máx. 51 llamadas / 90 220 triángulos en las tomas medidas (límite 60 / 95 000).
- C7: región plana mayor ≤ 5,9 % (tope 10 %), igual que el metricas.json commiteado en pulido-08. `antes-09b-T4/metricas.json` tenía valores C7 menores (0,62 en a) con triángulos idénticos; no sé la causa.
- Tests (389), build, lint y test del bot en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animas.ts
- /workspace/derrape-release/apps/client/src/render/animasProps.ts
- /workspace/derrape-release/docs/screenshots/release1/ (capturas y metricas.json nuevos, lia+hueso y calavera-chispas+medianoche)
- /workspace/derrape-release/NOCHE_T4_HECHO.md

## Qué falta
- Revisión Hydrogen (429, reintento posible en ~7 h) y prueba de fps en iPhone/Android reales.
- `medidas.json` no actualizado (los límites no cambian; las cifras están en metricas.json).

## Cómo comprobarlo
`npm test && npm run build && npm run lint`; `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`; `npm run dev -w @derrape/client` y `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia hueso`.

## Bloqueos
Hydrogen: TerminalQuotaError 429 (20 peticiones/día en el nivel gratuito).

## Decisiones para Carlo
- ¿El agua sigue demasiado luminosa para Dalí? Bajar más el factor 0,76 en `WATER_FRAG` reduce C3 en b (ahora 6,89 %, mínimo 6 %).
- El árbol de c es pequeño y queda cortado por el borde derecho; si se quiere entero, acercar lateral a −16 o mover a ~355 m.
- Diferencia de C7 en `antes-09b-T4/metricas.json` frente al commiteado (arriba).

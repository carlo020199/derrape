ESTADO: PARCIAL

Rama `release1/pulido-06` (desde `release1/pulido-05`). No se tocó `main` ni `/workspace/derrape-cc/repo`; sin push a `main`. `GEMINI_API_KEY` no se imprimió.

## Qué se ha hecho
- **Árboles de orilla** (`ORILLA_LAGUNA` en `animasProps.ts`, 13 árboles Ánima en el agua, copa #9B6BFF/#6B3FD6) en la misma `BatchedMesh` de los árboles: 0 llamadas nuevas. Troncos de los tres modelos ahora en Ciruela #1E1830.
- **Juntas de losa en la calzada de la Laguna** (shader, `materials.ts` + `trackMesh.ts`; activadas solo para `laguna-de-las-animas` en `raceSession.ts`, Ribera/Cresta/Tobogán/Desván sin cambios). Sin ellas la región plana (calzada) seguía en 12–24 %.
- **Medición**: `scripts/capturas-release.ts` suma `c7_lateralIzq/Der` (bloques de 64 px por lateral) y `arbolesLaterales` (proyección de árboles); `scripts/sonda-lado-lago.ts` calcula dónde caen los rayos de la cámara en cada toma. Test nuevo de la tabla de orilla.
- Medidas (64 px, región plana mayor, antes → después): a 9,02 → 2,18 · b 15,24 → 4,04 · d 14,93 → 5,29 · f 24,27 → 7,47. Árboles en el 15 % derecho (40–60 %): 0/0/0/1 → 3/3/3/6; b izquierda 0 → 3.
- Presupuesto (`renderInfo`, Lía): a 51 llamadas/85 870 → 89 606 tris · b 48/70 888 → 72 964 · d 47/68 762 → 69 630 · f 53/90 054 → 93 186. Barrido de 8 karts: pico 94 233 tris (46 llamadas) sin cambio, máx. 55 llamadas (87 691 tris, antes 85 427): dentro de 60 / 95 000.
- Hydrogen: 503 y luego 429; se usó mi medición (`docs/release-v1/REVISION_C7_PULIDO06.md`).
- Verificado: `npm test` (378), `npm run build`, `npm run lint` y bot «piloto automático» en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts, animas.ts, materials.ts, trackMesh.ts, animas.test.ts; /workspace/derrape-release/apps/client/src/game/raceSession.ts
- /workspace/derrape-release/scripts/capturas-release.ts, /workspace/derrape-release/scripts/sonda-lado-lago.ts
- /workspace/derrape-release/docs/screenshots/release1/ (capturas nuevas, `metricas.json`, `calavera-chispas-*`) y /workspace/derrape-release/docs/screenshots/release1/antes-06/
- /workspace/derrape-release/docs/release-v1/REVISION_C7_PULIDO06.md, /workspace/derrape-release/medidas.json (`pulido06_c7`)
- El NOCHE_T1_HECHO.md anterior pasó a /workspace/derrape-release/docs/release-v1/NOCHE_T1_HECHO_pulido05.md

## Qué falta
- **Revisión de Hydrogen de C7: no existe.** Tres intentos con `gemini -m gemini-4-hydrogen`: 503 (varios reintentos) y 429. Se usó la medición propia, como permite el encargo. Material listo en `/tmp/hyd6/` (temporal) para repetirla.
- **60 fps en móvil: sin verificar.** Aquí solo hay WebGL por software. «Presupuesto igual o mejor» tampoco se cumple al pie de la letra: las llamadas de dibujo no cambian, pero los triángulos por toma suben 0,9–3,7k (a 85 870 → 89 606, f 90 054 → 93 186); el pico del barrido de 8 karts no cambia (94 233) y sigue bajo 95 000. Las juntas del asfalto son shader (coste de fragmento, no medido en dispositivo).
- El informe de pulido-05 se había sobrescrito; `docs/release-v1/NOCHE_T1_HECHO_pulido05.md` es una **reconstrucción** a partir de lo que mostró la consola, no el original.
- fps reales en iPhone/Android: pendiente de prueba en dispositivo.
- `e-frontal` (C9) queda en 10,6 % de región plana (no estaba en el encargo).

## Cómo comprobarlo
`npm test`, `npm run build`, `npm run lint`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`; `npm run dev -w @derrape/client` y `FIJAR_TIEMPO=1 npm run capturas -- http://localhost:5173 /tmp/c lia` (mira `c7_regionPlanaMayorPctPantalla`, `arbolesLaterales`, `c7_lateralDer`); `npx tsx scripts/sonda-lado-lago.ts`.

## Bloqueos
Ninguno. Hydrogen no respondió (503/429); revisión propia.

## Decisiones para Carlo
- **Rejilla en el asfalto:** las juntas hacen que la calzada de la Laguna parezca de losas. Es lo que baja C7 por debajo del 10 % en b/d/f; si no te gusta, quita `asphaltJoints` en `raceSession.ts` y C7 vuelve a fallar en esas tomas (otra vía: más contraste en rodadas).
- **Árboles de b a la izquierda:** la calzada llena ese lado; los 3 árboles son de la orilla lejana. ¿Vale, o prefieres más postes de valla?
- **Árboles grandes en el agua (b, escala 2,2):** tapan un farolillo en b. ¿Los reduzco?

## Decisión tomada de noche (sin supervisión)
- **Presupuesto de triángulos:** acepto el sobrecoste de +0,9–3,4k por toma (los árboles de orilla) en vez de recortar nubes, farolillos o vallas. Motivo: el presupuesto del release (CLAUDE.md) es ≤ 90 llamadas y ≤ 110 000 triángulos por escena y el límite duro de la rama es 60 / 95 000; la Laguna queda en 48–55 llamadas y como mucho 94 233 triángulos (pico del barrido de 8 karts, sin cambio). Recortar arte ya revisado para igualar una cifra relativa no compensa. Se probó recortar árboles de relleno: bajaba ~600 triángulos solo en a y nada en b/d, y se revirtió. Es una lectura mía del criterio «igual o mejor»; si Carlo exige paridad literal por toma, hay que recortar nubes (`sky.ts`, 7 000 triángulos) o farolillos (`LANTERN_DRAW_MAX`).
- **Hydrogen:** 5 intentos entre las 14:3x y las 15:xx; 503 y 429. Repetir con `/tmp/hyd6/` (temporal) o con las capturas de `docs/screenshots/release1/`.

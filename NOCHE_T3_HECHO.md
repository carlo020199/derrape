ESTADO: PARCIAL

Rama `release1/pulido-05`. `git fetch` hecho. No se tocó `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. `GEMINI_API_KEY` no se imprimió. La nota T3 anterior pasa a `NOCHE_T3_pulido05_2026-12-08_HECHO.md`.

## Qué se ha hecho
- **Revisión C1–C10** en `docs/release-v1/HYDROGEN_PULIDO05.md`, con las 5 diferencias frente al 06/12 y una lista de 8 arreglos. **Hydrogen contestó** (a las 21:50; la primera llamada dio 429): su nota C1–C10 está íntegra en el documento, con mi lectura y el contraste. Hydrogen: NO PASA (fallan C1 5, C3 4, C7 4, C9 4; C10 sin datos). Mi lectura: NO PASA solo por C7.
- **2 arreglos** sin tocar pista, física ni bot, 0 llamadas y 0 triángulos nuevos: parches de desgaste del asfalto (`materials.ts`) y turbo azul en #1FA896 (`groundBoost.ts`).
- Efecto medido (región plana mayor, Lía, antes → después): a 9,96 → 9,02 · b 15,55 → 15,24 · d 16,80 → 14,93 · f 28,62 → 24,27 · vuelta-55 19,60 → 17,42 · vuelta-82 21,15 → 17,73; **b-eje empeora 18,35 → 26,13**. Mejora modesta, no resuelve C7.
- Se probó limitar el tamaño de los farolillos cercanos (para que no tapen el HUD en c): sin efecto, descartado y revertido.
- Capturas de Lía y Calavera regeneradas (`docs/release-v1/capturas/`, con `metricas.json`).
- Batería: `npm test` 377 en verde, `npm run lint`, `npm run build` y el bot «piloto automático» en verde.
- Presupuesto (`medir-escena`, 8 karts, cada 20 m): Laguna 93 133 tris / ≤ 55 llamadas; Cresta 93 881 / 56; Tobogán 92 885 / 56 (límite 95 000 / 60). Sin cambios.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/docs/release-v1/HYDROGEN_PULIDO05.md
- /workspace/derrape-release/apps/client/src/render/materials.ts
- /workspace/derrape-release/apps/client/src/render/groundBoost.ts
- /workspace/derrape-release/docs/release-v1/capturas/ (y `calavera-chispas/`), docs/release-v1/PENDIENTE.md
- /workspace/derrape-release/NOCHE_T3_pulido05_2026-12-08_HECHO.md (nota anterior)

## Qué falta
- C7: región plana mayor > 10 % en b, d, vuelta y derrape (calzada cercana y agua lisa). Siguiente paso: bandas toon en el agua.
- Hydrogen vio las capturas de ANTES de los dos arreglos; no se le han pasado las nuevas (cuota). Sus arreglos 3 (árboles en los márgenes) y 4 (cara en los postes) son los siguientes baratos.
- fps reales en iPhone/Android: pendiente de prueba en dispositivo.

## Cómo comprobarlo
`npm test`, `npm run lint`, `npm run build`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`; `BARRIDO=laguna-de-las-animas KARTS=8 DESDE=20 npx tsx scripts/medir-escena.ts`; `npm run capturas -- http://localhost:5173 docs/release-v1/capturas lia` (y `.../capturas/calavera-chispas calavera-chispas`).

## Bloqueos
Ninguno. Hydrogen dio 429 y 503 en los primeros intentos y contestó en el siguiente.

## Decisiones para Carlo
- Hydrogen suspende C1 y C3 y yo los apruebo con las cifras medidas; conviene que Dalí arbitre (los motivos están en el documento).
- C7 no se cierra con parches de shader: ¿se acepta bajar la región plana con agua con ondas (arreglo 3) y, si no basta, relleno de colinas en el lado del lago?
- El criterio del 10 % de región plana se mide con bloques de 16 px; con 4 px da más. Conviene fijar cuál vale.

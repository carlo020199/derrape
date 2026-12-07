ESTADO: COMPLETO

Rama `release1/pulido-05`. No se tocó `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. No se usó `GEMINI_API_KEY`.

## Qué se ha hecho
- Revisados y mantenidos los cambios sin commitear: recorte del agua sobre calzada/arcén (`lagoonWaterGeometry` con `track`) y zona `avoid` del campanario en `createTrees`. Test nuevo del recorte.
- Batería: `npm test` (377), `npm run build`, `npm run lint` y bot («piloto automático») en verde. Sin tocar pista, física ni bot.
- Capturas de Lía y Calavera regeneradas (`docs/release-v1/capturas/`, copiadas a `docs/screenshots/release1/`) y fotos 200/700/1000 de la Cresta con `TRACK=cresta-del-paramo`.
- Medido (8 karts, desde el metro 100): pico Laguna 93 133 tris / 46 llamadas, Cresta 88 619 / 49, Tobogán 88 597 / 47; máx. 55 llamadas. Límite 60 / 95 000.
- Agua c3 (Lía/Calavera): a 1,39/1,06 · b 10,50/10,25 · c 10,77/10,12 · d 8,92/8,84.
- `PENDIENTE.md`, `medidas.json` (`pulido05_t2`) y descripción del PR #38 actualizados.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animas.ts, animasProps.ts, animas.test.ts
- /workspace/derrape-release/docs/release-v1/capturas/ y /workspace/derrape-release/docs/screenshots/release1/
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md, /workspace/derrape-release/medidas.json

## Qué falta
- fps reales en iPhone/Android (pendiente de prueba en dispositivo).

## Cómo comprobarlo
`npm test`, `npm run lint`, `npm run build`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`; `CIRCUITO=cresta-del-paramo TOMAS=1 KARTS=8 npx tsx scripts/medir-escena.ts`.

## Bloqueos
Ninguno. Las capturas muestran `ERR_CONNECTION_REFUSED` en consola: es el servidor de juego, no arrancado a propósito.

## Decisiones para Carlo
- **Parrilla (metros 20–90, 8 karts):** 112–120 mil triángulos, por encima de los 95 000 del encargo pero bajo el límite duro de 150 000. El resto de la vuelta cumple. ¿Se recorta el decorado de la salida?
- **a-salida:** el campanario no se ve desde la parrilla (~330 m). ¿Acercarlo o alargar el plano lejano?
- **C7:** la región plana en Cresta (10,9 % y 16,5 %) es asfalto; sigue pendiente decidir la métrica solo-lateral propuesta en `PENDIENTE.md`.
- **Fusión del PR #38:** sin fusionar; decide tú.

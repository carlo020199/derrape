ESTADO: COMPLETO

Rama `release1/pulido-05`. No se tocó `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. No se usó `GEMINI_API_KEY`.

## Qué se ha hecho
- Revisados y mantenidos los cambios sin commitear: recorte del agua sobre calzada/arcén (`lagoonWaterGeometry` con `track`) y zona `avoid` del campanario en `createTrees`. Test nuevo del recorte.
- Batería: `npm test` (377), `npm run build`, `npm run lint` y bot («piloto automático») en verde. Sin tocar pista, física ni bot.
- Capturas de Lía y Calavera regeneradas (`docs/release-v1/capturas/`, copiadas a `docs/screenshots/release1/`) y fotos 200/700/1000 de la Cresta con `TRACK=cresta-del-paramo`.
- Parrilla recortada: la parrilla daba 112–120 mil tris porque los 8 karts iban en alta definición. Ahora detalle solo en el kart más cercano (<15 m) y en los demás a <8 m, máx. 3 (`isNearDetail` en `raceSession.ts` y `medir-escena.ts`).
- Medido (8 karts, barrido cada 20 m desde el metro 20, parrilla incluida): pico Laguna 93 133 tris / 46 llamadas, Cresta 91 129 / 49, Tobogán 92 885 / 51; máx. 55 llamadas. Límite 60 / 95 000: cumple en todos los encuadres.
- Agua c3 (Lía/Calavera): a 1,39/1,06 · b 10,50/10,25 · c 10,77/10,12 · d 8,92/8,84.
- `PENDIENTE.md`, `medidas.json` (`pulido05_t2`) y descripción del PR #38 actualizados.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animas.ts, animasProps.ts, animas.test.ts, apps/client/src/game/raceSession.ts, scripts/medir-escena.ts
- /workspace/derrape-release/docs/release-v1/capturas/ y /workspace/derrape-release/docs/screenshots/release1/
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md, /workspace/derrape-release/medidas.json

## Qué falta
- fps reales en iPhone/Android (pendiente de prueba en dispositivo).

## Cómo comprobarlo
`npm test`, `npm run lint`, `npm run build`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`; `CIRCUITO=cresta-del-paramo TOMAS=1 KARTS=8 npx tsx scripts/medir-escena.ts`.

## Bloqueos
Ninguno. Las capturas muestran `ERR_CONNECTION_REFUSED` en consola: es el servidor de juego, no arrancado a propósito.

## Decisiones para Carlo
- **Rivales en la parrilla:** a 8–15 m usan el modelo barato (solo tu kart va en alta definición). Es lo que permite cumplir 95 000 en la salida; ¿te parece bien o prefieres recortar decorado?
- **a-salida:** el campanario no se ve desde la parrilla (~330 m). ¿Acercarlo o alargar el plano lejano?
- **C7:** la región plana en Cresta (10,9 % y 16,5 %) es asfalto; sigue pendiente decidir la métrica solo-lateral propuesta en `PENDIENTE.md`.
- **Fusión del PR #38:** sin fusionar; decide tú.

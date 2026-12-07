ESTADO: PARCIAL

Rama `release1/pulido-05`. No se tocó `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. No se usó `GEMINI_API_KEY`.

## Qué se ha hecho
- **C3:** las tomas oficiales b y d son las del kart girado hacia el lago; las del eje se renombraron `b-eje` y `d-eje` (script, `medir-escena.ts`, capturas, `hoja-*`, `medidas.json`). `PENDIENTE.md` explica el techo físico del ~3,65 % en el eje.
- **d en el eje por encima del 6 %: NO conseguido** sin tocar el trazado: da 3,73 % (Lía) y 3,40 % (Calavera). El 6,03 % antiguo incluía agua falsa sobre el asfalto.
- **HUD:** el indicador de objeto pasa a abajo-derecha, 56 px, pegado al borde (`style.css`). En `d-laguna` el agua de la derecha queda libre.
- Capturas de Lía y Calavera regeneradas. Agua (Lía/Calavera): a 2,14/1,81 · b 11,24/10,99 · c 11,90/11,25 · d 10,14/10,06 · b-eje 2,47/2,13 · d-eje 3,73/3,40.
- `npm test` (377), `npm run lint`, `npm run build` y bot «piloto automático» en verde.
- Presupuesto (8 karts, barrido cada 20 m): Laguna 93 133 tris / ≤ 55 llamadas; Cresta 93 881 / 56; Tobogán 92 885 / 56 (límite 60 / 95 000).

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/style.css
- /workspace/derrape-release/scripts/capturas-release.ts, medir-escena.ts
- /workspace/derrape-release/docs/release-v1/capturas/ (y `calavera-chispas/`), docs/release-v1/PENDIENTE.md, medidas.json
- /workspace/derrape-release/docs/release-v1/NOCHE_T2_HECHO_pulido05_anterior.md (copia de la nota T2 anterior)

## Qué falta
- fps reales en iPhone/Android y táctil real con el indicador en su nueva posición (pendiente de prueba en dispositivo).
- Horizontal comprobado en escritorio (844×390, rectángulos medidos): el indicador (774–836, 284–346) no solapa minimapa, velocímetro, ajustes, vuelta ni posición. En móvil táctil horizontal sale el aviso de girar; no probado en un móvil real.

## Cómo comprobarlo
`npm test`, `npm run lint`, `npm run build`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`; `BARRIDO=<circuito> KARTS=8 DESDE=20 npx tsx scripts/medir-escena.ts`; `npm run capturas -- http://localhost:5173 docs/release-v1/capturas lia`.

## Bloqueos
Ninguno. `ERR_CONNECTION_REFUSED` en las capturas es el servidor de juego, no arrancado a propósito.

## Decisiones para Carlo
- ¿Vale que b y d oficiales sean con el kart girado (kart a 7 m del eje)? El criterio del 8 % no es alcanzable en el eje.
- C7 sigue sin métrica solo-lateral (ver `PENDIENTE.md`); por eso el ESTADO es PARCIAL junto con los fps sin verificar.
- Campanario no visible desde `a-salida` (sigue pendiente).

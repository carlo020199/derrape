ESTADO: PARCIAL

## Qué se ha hecho
- Rama `release1/pulido-05` (PR #38 abierto contra `main`, sin fusionar). `git fetch` hecho; no se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. La nota anterior pasa a `NOCHE_T3_pulido04_HECHO.md`.
- Revisados los 3 cambios sin commitear de anoche y **conservados los tres** (funcionan):
  - `materials.ts`: rodadas en morado oscuro suave (`RUTS.dark` 0,72 → 0,42, `core` 0,13 → 0,10, color #2A1F5C aprox., el emisivo solo baja a la mitad bajo la rodada). En las capturas se ven moradas y suaves, sin bandas casi negras (casi negro 0,6–1,1 % en las tomas de carrera; 4,4 % en `e-frontal`, que mira a contraluz).
  - `animasProps.ts`: `lanternMaterial` con `fog: false`. Ningún farolillo sale gris de lejos (comprobado a ojo en `a-salida`, `b-recta-campanario`, `g-derrape-cerca`; todos ámbar).
  - `kartSkins.ts`: escapes de Hueso más separados (±0,46), más bajos y casi horizontales. La boca del escape es hijo rígido del chasis (`pinExhaust`), por lo que la llama de Lía sale de la boca y no gira con el kart (se ve en `b-recta-campanario` y `g-derrape-cerca`).
- 0 llamadas nuevas (solo shader, material y geometría de escapes).
- Capturas de Lía + Hueso y Calavera + Medianoche regeneradas en `docs/release-v1/capturas/` y copiadas a `docs/screenshots/release1/` (Calavera con prefijo `calavera-chispas-`).

## Números medidos
- Batería: `npm test` 377 en verde, `npm run build`, `npm run lint` y test del bot en verde.
- `KARTS=8 TOMAS=1 npm run medir` (llamadas / triángulos): Laguna parrilla 42 / 74 729; peor toma `vuelta-25` 47 / 87 971; Cresta 43 / 80 659; Tobogán 43 / 77 541. Todos ≤ 60 y ≤ 95 000. Pareja máxima de cerca 9 978 (≤ 10 000), lejos 586.
- `renderer.info` en las capturas (4 karts): máx. 53 llamadas / 90 836 triángulos (Lía `b-eje`); Calavera máx. 50 / 88 208.
- Región plana mayor (C7 aproximado): Lía `a-salida` 9,96 %, Calavera 9,64 %, `c-curva-valla` 7,47 %; `b-recta-campanario` 15,5 %, `d-laguna` 16,8 %, derrape 28 %.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/materials.ts, animasProps.ts, kartSkins.ts
- /workspace/derrape-release/docs/release-v1/capturas/ (y `calavera-chispas/`), /workspace/derrape-release/docs/screenshots/release1/
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md
- /workspace/derrape-release/NOCHE_T3_HECHO.md, NOCHE_T3_pulido04_HECHO.md

## Qué falta
- Región plana ≤ 10 % solo en `a-salida` (9,96 / 9,64 %); b, d, e, f, g y tomas de eje/vuelta siguen en 15–28 % (terreno liso y agua).
- fps reales en iPhone/Android: pendiente de prueba en dispositivo.

## Región plana: resuelta en `a-salida` (segunda pasada)
- Causa: las rodadas existían, pero casi no se notaban: el color del asfalto lo da sobre todo el emisivo y solo bajaba a la mitad bajo la rodada (8 % más oscuro), así que los bloques de 64 px quedaban con σ < 0,03 y la región plana a los lados de la tira de chevrones medía 10,58 %.
- Cambio (solo shader de `materials.ts`, 0 llamadas): rodadas con borde más nítido (`soft` 0,03, `fwidth × 0,8`), tercera banda lateral (`RUTS.edge` 0,8, `half` 0,25), `dark` 0,5 / `core` 0,15, color #1C1042 aprox. y el emisivo baja con `1 − 0,8·rodada`. Siguen moradas, sin negro (casi negro 0,94 % en `a-salida`, igual que antes).
- Resultado: `a-salida` **9,96 %** (Lía) y **9,64 %** (Calavera), ≤ 10 %. También mejoran: b 16,8 → 15,5, d 22,4 → 16,8, b-eje 27,1 → 18,4, d-eje 24,9 → 19,9, f-derrape 31,1 → 28,6.
- Siguen por encima de 10 % las tomas b, d, e, f, g y las de eje/vuelta (15–28 %): ahí la región plana grande es terreno liso o agua, no asfalto, y no la he tocado.
- Batería en verde (377 tests, build, lint, bot); `KARTS=8 TOMAS=1 npm run medir` sin cambios: Laguna 42 / 74 729 (peor toma 47 / 87 971), Cresta 43 / 80 659, Tobogán 43 / 77 541.

## Cómo comprobarlo
- `npm test && npm run build && npm run lint && npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`
- `KARTS=8 TOMAS=1 npm run medir`
- Capturas: `npm run dev -w @derrape/client` y `npm run capturas -- http://localhost:5173 docs/release-v1/capturas lia`.

## Bloqueos
- Ninguno.

## Decisiones para Carlo
- ¿Quieres que lleve también las tomas b, d y de derrape a ≤ 10 %? Pide variar el color del terreno liso y del agua cerca de la cámara (solo shader, sin triángulos).
- Hay un `docs/release-v1/NOCHE_T3_HECHO_pulido05_previo.md` sin seguimiento (copia de la nota de pulido-04); no lo he commiteado, bórralo si sobra.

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
- Región plana mayor (C7 aproximado): Lía `a-salida` 10,58 %, Calavera 10,27 %, `c-curva-valla` 7,47 %; en `b-recta-campanario` 16,8 % y en tomas de eje/derrape 22–31 %.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/materials.ts, animasProps.ts, kartSkins.ts
- /workspace/derrape-release/docs/release-v1/capturas/ (y `calavera-chispas/`), /workspace/derrape-release/docs/screenshots/release1/
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md
- /workspace/derrape-release/NOCHE_T3_HECHO.md, NOCHE_T3_pulido04_HECHO.md

## Qué falta
- La región plana ≤ 10 % no se cumple en todas las tomas: `a-salida` roza (10,58 / 10,27 %) y las tomas de eje y derrape quedan en 22–31 %. No viene de las rodadas sino del terreno morado liso y del agua; no lo he tocado para no gastar triángulos (el pico está en 90 836 de 95 000).
- fps reales en iPhone/Android: pendiente de prueba en dispositivo.

## Intentos fallidos con la región plana (segunda pasada)
- Diagnóstico: en `a-salida` (cámara a −16 m, detrás de la salida) la región plana es el suelo ancho a los dos lados de la tira de chevrones: bloques de 64 px con σ ≈ 0,00 (píxel constante 47,26,97). Cambiar `RUTS.dark/core`, el color de las rodadas, la densidad de manchas de aceite y añadir una ondulación de ±7–15 % en `mottle` (con y sin `edgeW`) dejó la métrica en 10,27–10,58 %: esa zona no responde a las variables del shader de asfalto que toqué. Todo revertido; el estado commiteado es el de antes.
- Siguiente paso sugerido: identificar con `__escena` qué malla pinta ese suelo (ocultando mallas por nombre) y variarle el color por vértice.

## Cómo comprobarlo
- `npm test && npm run build && npm run lint && npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`
- `KARTS=8 TOMAS=1 npm run medir`
- Capturas: `npm run dev -w @derrape/client` y `npm run capturas -- http://localhost:5173 docs/release-v1/capturas lia`.

## Bloqueos
- Ninguno.

## Decisiones para Carlo
- ¿Aceptas la región plana de 10–11 % en `a-salida` (resto de tomas en 7–31 %)? Bajarla pide más detalle en terreno/agua, que cuesta triángulos.
- Hay un `docs/release-v1/NOCHE_T3_HECHO_pulido05_previo.md` sin seguimiento (copia de la nota de pulido-04); no lo he commiteado, bórralo si sobra.

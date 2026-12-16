ESTADO: COMPLETO

(Falta solo la prueba de fps en un iPhone real: pendiente de prueba en dispositivo; según el encargo no impide COMPLETO. Proxy: 0 llamadas nuevas y **−388 triángulos** en la Laguna con 8 karts (78 765 → 78 377), y ≤ que antes en las 12 tomas.)

## Qué se ha hecho
Rama `release1/pulido-08` (se sigue encima de lo ya commiteado). Cifras de la **última tanda** de capturas (`docs/screenshots/release1/metricas.json`, 2026-12-16T23:48Z) frente a la anterior guardada en `docs/screenshots/release1/antes-09/` (22:30Z).

### 1. Montículos bajo cada árbol del lago (`animasProps.ts`, `moundGeometry`)
- Elipse de **3 × 1,5 m de huella** (semiejes 1,5 y 0,75), 0,6 m sobre el agua, #3A3352 con cima #4A3F6B (radio < 0,35) y anillo #1FA896 de 0,3 m en la línea de agua. Lathe hexagonal (6 lados, sin falda bajo el agua ni cuadriláteros degenerados): **30 triángulos** por montículo.
- **Presupuesto pagado**: los montículos sumaban +1 040 triángulos (a 8 lados) y las nubes de la Laguna pasan de 12 a 10 lados (−1 168, `createClouds(…, sides)`; el resto de circuitos conserva 12). Resultado neto ≤ 0 en todas las tomas.
- Van como **cuarto modelo de la misma BatchedMesh de árboles** (0 llamadas nuevas; sin multi-draw, InstancedMesh recortada) y solo para los árboles que están en el agua (`ORILLA_LAGUNA` con nivel de agua y los de `wadingTreeSlots`). Solo en la Laguna (parámetro `mounds`).

### 2. Agua (`animas.ts`, shader del lago)
- **Escalones de píxel eliminados**: venían de `fwidth(s)` (salta entre cuadrantes 2×2 y estaba contaminado por el ruido) combinado con `step()`. Ahora la malla lleva `aShore`, **distancia con signo a la orilla** (m, 0 exacto en la línea de contacto), continua al interpolar. Todos los cortes son `smoothstep` de ~1 px. Sin `fwidth` en el shader (hay prueba).
- Anillo de orilla #1FA896 de 0,3 m; espuma de 2 px (convertidos a metros con la focal real del renderer y la distancia/inclinación de la vista); degradado #1FA896 → #3FF2C8 → #7FFFE0 por profundidad; bruma Espectro (#3FF2C8) al 6 % de 60 a 260 m.
- No se subió la resolución de la malla (se eligió el shader por ser lo más barato): el agua sigue en 1 llamada y ~5 288 triángulos.

### 3. Toma b
- `LAP_MOVER_LAGUNA[142]`: **+1,2 m** hacia el centro (1,98 → 3,16 m, como pide el encargo) y +1,9 m de altura (antes 1,5; +0,4 m solo para que la cola quede a la izquierda del engranaje). La punta entra entera en el cuadro; sin solape con el botón de ajustes; solo roza la píldora del cronómetro (HUD translúcido).
- Farolillo del borde derecho (`pista/5`): 2,6 m hacia el eje (`PISTA_MOVER_LAGUNA`, nuevo). Queda entero delante del tronco (confirmado en la captura y por Hydrogen).
- **Campanario de vuelta en b**: no se veía porque los árboles de orilla de 160 m y 178 m caían justo en la línea de mirada (a 0,2 m de ella). Movidos a lateral −27 y −31 (`ORILLA_LAGUNA`). Con el mismo giro de −10° de siempre el campanario se ve **entero** (aguja, cuerpo y base sobre la isla) a la izquierda del centro (x ≈ 0,27); solo está velado por la bruma de los 227 m, igual que cualquier elemento lejano del cielo de la Laguna. Recorte ampliado en `docs/screenshots/release1/b-campanario-recorte.png`. Probé giros de −3° a −11°: −5° a −8° lo centran más pero C7 de b sube a 5,6 %; con −10° C7 queda idéntico. La toma no cambia de nombre ni de cámara.

### Medidas antes → después (misma tanda del box)
| Toma | C7 región plana (%) | C3 agua (%) | Llamadas | Triángulos (1 kart) |
|---|---:|---:|---:|---:|
| a-salida | 0.62 → 0.62 | 1.96 → 1.94 | 51 → 51 | 90510 → 90302 |
| b-recta-campanario | 5.29 → 5.29 | 8.38 → 8.12 | 51 → 51 | 81700 → 80982 |
| c-curva-valla | 0.62 → 0.62 | 11.65 → 11.73 | 47 → 47 | 73584 → 72446 |
| d-laguna | 0.93 → 0.93 | 8.62 → 8.54 | 47 → 47 | 70006 → 69018 |
| e-frontal | 1.87 → 1.87 | 2.68 → 2.68 | 44 → 44 | 62848 → 61740 |
| f-derrape | 1.24 → 1.24 | 1.74 → 1.74 | 53 → 53 | 94090 → 93972 |
| g-derrape-cerca | 4.98 → 4.98 | 1.5 → 1.51 | 52 → 52 | 93844 → 93666 |
| b-eje | 0.93 → 0.93 | 2.56 → 2.54 | 52 → 52 | 94080 → 93662 |
| d-eje | 1.24 → 1.24 | 3.75 → 3.77 | 48 → 48 | 74334 → 73376 |
| vuelta 25/55/82 | 2,18 / 1,24 / 0,93 (sin cambio) | — | 49 / 45 / 46 | sin cambio |

- **C7 igual en las 12 tomas** (peor: b 5,29 %, g 4,98 %; ≤ 10 %). C3 sigue ≥ 6 % en b (8,12) y d (8,54).
- **`npm run medir` (Laguna, 8 karts): 42 llamadas / 78 765 → 78 377 triángulos** (objetivo del release 90 / 110 000; duro 120 / 150 000: igual o mejor que antes).
- ms/fotograma por software (SwiftShader): 104–141 ms, igual o algo menor que antes (no es un iPhone).
- Escollos: con el degradado solo por profundidad real C7 subía en d (0,93 → 2,49 %); se resolvió mezclando 1/3 profundidad real y 2/3 «aparente» (distancia a la orilla en pantalla, 170 px). Los primeros montículos (144 triángulos) añadían hasta +9 800 triángulos por toma; ahora son 30 y se compensan con las nubes.

### Verificación
- `npm test`: 36 archivos, 383 pruebas (3 nuevas en `animas.test.ts`, «remate de la Laguna (pulido-09)»: montículo, shader del agua y `aShore`, farolillo/árboles de b) en verde. `npm run lint`, `npm run build` y el test del bot (`-t "piloto automático"`) en verde.
- **Hydrogen** (una revisión, `docs/release-v1/HYDROGEN_PULIDO09.md`; 503 reintentados por el propio CLI, la respuesta llegó): montículos SÍ; orilla sin escalones SÍ; campanario visible SÍ («muy apagado»); farolillo superior no solapa el engranaje, solo roza el cronómetro; farolillo del borde derecho entero SÍ. Fidelidad a la referencia 6,5/10 (pide agua menos plana/saturada y menos cuadrícula en el asfalto).

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animas.ts (malla y shader del agua, `aShore`, montículos activados)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts (`moundGeometry`, `PISTA_MOVER_LAGUNA`, `LAP_MOVER_LAGUNA`, árboles de 160/178 m)
- /workspace/derrape-release/apps/client/src/render/animas.test.ts
- /workspace/derrape-release/scripts/capturas-release.ts y /workspace/derrape-release/scripts/sonda-lado-lago.ts (solo comentario/consistencia de la toma b; mismo giro −10°)
- /workspace/derrape-release/docs/screenshots/release1/ (tanda final + `metricas.json`) y .../antes-09/ (la anterior)
- /workspace/derrape-release/docs/release-v1/HYDROGEN_PULIDO09.md
- /workspace/derrape-release/medidas.json (entrada `pulido09_remate_laguna`)
- /workspace/derrape-release/NOCHE_T2_HECHO_pulido06_previo.md (copia del informe T2 anterior, que este sustituye)

## Qué falta
- Prueba de fps en un iPhone real: pendiente de prueba en dispositivo (solo la confirma Carlo).

## Cómo comprobarlo
```
npm test && npm run lint && npm run build
npx vitest run packages/shared/src/race.test.ts -t "piloto automático"
npm run medir
npm run dev -w @derrape/client            # en otra terminal
npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia
```
Mirar `b-recta-campanario`, `d-eje` y `d-laguna` frente a `antes-09/`.

## Bloqueos
Ninguno. El servidor de Vite se cerraba al terminar cada comando del box; se lanzó con `setsid`.

## Decisiones para Carlo
1. **Campanario en b**: se ve (silueta con la aguja a la izquierda del centro), pero tenue por la bruma a 227 m y tapado en parte por árboles de relleno. Giros de −5° a −8° lo centran más a costa de C7 5,6 % en b (sigue ≤ 10 %); no lo cambié por la regla «C7 no puede empeorar». Si prefieres C7 5,6 % con el campanario más claro, el giro es el tercer valor de `foto` en `SHOTS_BASE` (`scripts/capturas-release.ts`).
2. **Nubes de la Laguna a 10 lados** (en vez de 12) para pagar los triángulos de los montículos; es casi imperceptible a esa distancia.
3. **Shader del agua compartido**: `lagoonMaterial` lo usan también los circuitos de tema Ánimas distintos de la Laguna (cambia su orilla y degradado); montículos, nubes de 10 lados y ajustes de b son solo de la Laguna. No regeneré capturas de los otros circuitos.
4. Los 2 px de espuma se miden en píxeles del búfer (en la captura @2x equivalen a 1 px CSS).

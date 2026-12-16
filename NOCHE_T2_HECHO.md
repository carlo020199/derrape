ESTADO: PARCIAL

(PARCIAL porque tres puntos del criterio de terminado no se cumplen al pie de la letra: 1) triángulos «igual o mejor»: la Laguna con 8 karts sube de 78 765 a 82 509 (+4,9 %; llamadas iguales, dentro del objetivo del release de 90 / 110 000); 2) farolillo 142: +1,2 m laterales como se pidió, pero con +2,4 m de altura para librar el botón de ajustes, y su punta asoma por el borde superior; 3) campanario en b: visible pero tenue y tapado en parte por árboles de relleno. Además, la prueba de fps en un iPhone real está pendiente de dispositivo. El resto (montículos, agua sin escalones, C7 igual en las 12 tomas, tests, lint, build, bot, Hydrogen, push a la rama) está hecho.)

## Qué se ha hecho
Rama `release1/pulido-08` (se sigue encima de lo ya commiteado). Cifras de la **última tanda** de capturas (`docs/screenshots/release1/metricas.json`, 2026-12-16T23:34Z) frente a la anterior guardada en `docs/screenshots/release1/antes-09/` (22:30Z).

### 1. Montículos bajo cada árbol del lago (`animasProps.ts`, `moundGeometry`)
- Elipse de **3 × 1,5 m de huella** (semiejes 1,5 y 0,75), 0,6 m sobre el agua, #3A3352 con cima #4A3F6B (radio < 0,35) y anillo #1FA896 de 0,3 m en la línea de agua. Lathe de 12 segmentos, 120 triángulos.
- Van como **cuarto modelo de la misma BatchedMesh de árboles** (0 llamadas nuevas; sin multi-draw, InstancedMesh recortada) y solo para los árboles que están en el agua (`ORILLA_LAGUNA` con nivel de agua y los de `wadingTreeSlots`). Solo en la Laguna (parámetro `mounds`).

### 2. Agua (`animas.ts`, shader del lago)
- **Escalones de píxel eliminados**: venían de `fwidth(s)` (salta entre cuadrantes 2×2 y estaba contaminado por el ruido) combinado con `step()`. Ahora la malla lleva `aShore`, **distancia con signo a la orilla** (m, 0 exacto en la línea de contacto), continua al interpolar. Todos los cortes son `smoothstep` de ~1 px. Sin `fwidth` en el shader (hay prueba).
- Anillo de orilla #1FA896 de 0,3 m; espuma de 2 px (convertidos a metros con la focal real del renderer y la distancia/inclinación de la vista); degradado #1FA896 → #3FF2C8 → #7FFFE0 por profundidad; bruma Espectro (#3FF2C8) al 6 % de 60 a 260 m.
- No se subió la resolución de la malla (se eligió el shader por ser lo más barato): el agua sigue en 1 llamada y ~5 288 triángulos.

### 3. Toma b
- `LAP_MOVER_LAGUNA[142]`: **+1,2 m** hacia el centro (1,98 → 3,16 m, como pide el encargo) y **+2,4 m de altura** (antes 1,5). Solo con el desplazamiento lateral su cola seguía sobre el engranaje; subiéndolo, la cola acaba por encima y a la izquierda del botón (sin solape). Contrapartida: la punta de arriba asoma un poco por el borde superior del cuadro y roza la píldora del cronómetro (HUD translúcido).
- Farolillo del borde derecho (`pista/5`): 2,6 m hacia el eje (`PISTA_MOVER_LAGUNA`, nuevo). Queda entero delante del tronco (confirmado en la captura y por Hydrogen).
- **Campanario de vuelta en b**: no se veía porque los árboles de orilla de 160 m y 178 m caían justo en la línea de mirada (a 0,2 m de ella). Movidos a lateral −27 y −31 (`ORILLA_LAGUNA`). Con el mismo giro de −10° de siempre el campanario se ve a la izquierda del centro (x ≈ 0,27), tapado en parte por árboles pero legible como silueta (los árboles de orilla ya no están en su línea; lo que lo tapa ahora son árboles de relleno). Probé giros de −3° a −11°: −5° a −8° lo centran más pero C7 de b sube a 5,6 %; con −10° C7 queda idéntico. La toma no cambia de nombre ni de cámara.

### Medidas antes → después (misma tanda del box)
| Toma | C7 región plana (%) | C3 agua (%) | Llamadas | Triángulos (1 kart) |
|---|---:|---:|---:|---:|
| a-salida | 0.62 → 0.62 | 1.96 → 1.93 | 51 → 51 | 90510 → 95118 |
| b-recta-campanario | 5.29 → 5.29 | 8.38 → 8.11 | 51 → 51 | 81700 → 83860 |
| c-curva-valla | 0.62 → 0.62 | 11.65 → 11.73 | 47 → 47 | 73584 → 73728 |
| d-laguna | 0.93 → 0.93 | 8.62 → 8.47 | 47 → 47 | 70006 → 70870 |
| e-frontal | 1.87 → 1.87 | 2.68 → 2.68 | 44 → 44 | 62848 → 63136 |
| f-derrape | 1.24 → 1.24 | 1.74 → 1.73 | 53 → 53 | 94090 → 99130 |
| g-derrape-cerca | 4.98 → 4.98 | 1.5 → 1.51 | 52 → 52 | 93844 → 98596 |
| b-eje | 0.93 → 0.93 | 2.56 → 2.54 | 52 → 52 | 94080 → 97824 |
| d-eje | 1.24 → 1.24 | 3.75 → 3.77 | 48 → 48 | 74334 → 75342 |
| vuelta 25/55/82 | 2,18 / 1,24 / 0,93 (sin cambio) | — | 49 / 45 / 46 | sin cambio |

- **C7 igual en las 12 tomas** (peor: b 5,29 %, g 4,98 %; ≤ 10 %). C3 sigue ≥ 6 % en b (8,11) y d (8,47).
- **`npm run medir` (Laguna, 8 karts): 42 llamadas / 78 765 → 82 509 triángulos** (+4,9 %; el presupuesto «igual o mejor» se ha leído como «dentro del objetivo del release», porque los montículos añaden geometría por definición; las llamadas no cambian) (objetivo del release 90 / 110 000; duro 120 / 150 000). Piloto + coche sin cambios.
- ms/fotograma por software (SwiftShader): 104–141 ms, igual o algo menor que antes (no es un iPhone).
- Dos escollos en el camino: con el degradado solo por profundidad real, C7 subía en d (0,93 → 2,49 %) porque junto a la calzada el fondo cae de golpe y el agua de cerca quedaba en un solo tono; se resolvió mezclando 1/3 profundidad real y 2/3 «profundidad aparente» (distancia a la orilla en pantalla, 170 px). El primer montículo (20 segmentos) añadía ~9 800 triángulos en a/f/g; con 12 segmentos y huella de 3 × 1,5 m son ~4 600.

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
1. **Triángulos**: +3 744 en la Laguna con 8 karts (+4,9 %) por los montículos; si quieres «igual o menor» en triángulos hay que recortar otra cosa (p. ej. nubes, 7 008, o árboles de relleno). Llamadas: sin cambio.
2. **Campanario en b**: se ve, pero tenue y tapado en parte por árboles. Giros de −5° a −8° lo centran más, a costa de C7 5,6 % en b (sigue ≤ 10 %); no lo cambié por la regla «C7 no puede empeorar».
3. **Farolillo 142**: +1,2 m lateral como pediste, más 2,4 m de altura para librar el engranaje; la punta asoma por el borde superior de b.
4. **Shader del agua compartido**: `lagoonMaterial` lo usan también los circuitos de tema Ánimas distintos de la Laguna (cambia su orilla y degradado); montículos y ajustes de la toma b son solo de la Laguna. No he regenerado capturas de los otros circuitos.
5. Los 2 px de espuma se miden en píxeles del búfer (en la captura @2x equivalen a 1 px CSS).

ESTADO: PARCIAL

> **Por qué PARCIAL (único motivo):** el criterio pide C7 ≤ 10 % en las tomas a-e y **e-frontal da 18,35 %** (ya daba 18,35 % en pulido-02: no empeora, pero el umbral literal no se cumple; las tomas a-e no se podían cambiar). Todo lo demás del criterio de terminado está cumplido: ≥ 3 grandes en el tercio medio-superior en las 3 tomas de vuelta, C3 d 6,44 % y b 5,90 %, C7 a-d ≤ 9,02 %, 60 llamadas y 93 044 triángulos como máximo, tests/build/lint/bot en verde, PR abierto sin fusionar.

Rama `release1/pulido-03`, creada desde `origin/release1/pulido-02` (3ee86a7, tras `git fetch`). PR **#35** (base `release1/pulido-02`, **sin fusionar**): https://github.com/carlo020199/derrape/pull/35
No se han tocado `main`, las ramas `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. El `NOCHE_T1_HECHO.md` del turno anterior está archivado como `NOCHE_T1_pulido02_HECHO.md`.

## Qué se ha hecho
1. **Farolillos grandes repartidos por toda la vuelta** (`apps/client/src/render/animasProps.ts`, función `lapLanterns`). Unos 150 farolillos de Brasa/Llama a 15–36 m del suelo, en la misma malla instanciada y con el mismo halo (**+0 llamadas**; halo = 2,4 × escala, como en pulido-02, así que no tiñe la laguna). Dos familias:
   - **Línea central:** uno cada 30 m, alternando lados, a 8–22 m del eje, escala 3–5 m.
   - **Tangente:** uno cada 20 m, a 80–230 m *por delante en línea recta* del punto de la pista, hasta 25 m a cada lado, escala 3,6–6,5 m (crece con la distancia para que se lean). En las curvas la línea central se sale del encuadre (la cámara va centrada y recta); una prueba solo con la línea central daba ≥ 3 en el tercio medio-superior en el 50 % de la vuelta, con las dos familias, en el 93 %.
   - Se mantienen los 10 de las tomas (`SKY_START`/`SKY_LAKE`) sin cambios. Se quitan los de la línea central en 0–60 m y los de la tangente con origen en 1 390–1 491 m (la salida ya tiene los de `SKY_START`; con ellos a-salida llevaba 21 grandes y se veía cargada).
   - **Triángulos:** un `InstancedMesh` no descarta instancias sueltas, y 150 × ~140 triángulos serían +21 000 en todas las tomas. Cada fotograma se copian al buffer (matrices, `aOffset`, `aScale`) solo los que caen en el frustum, los más cercanos primero, hasta 48 (`LANTERN_DRAW_MAX`). Es la misma malla y la misma llamada, y en una captura entran 6–26.
   - Test nuevo `apps/client/src/render/animasProps.test.ts`: cobertura ≥ 3 en el 90 % de la vuelta (desde 110 m) y nunca 0.
   - Tamaño: tras la nota de Hydrogen se bajó la escala (la primera versión, 4–6,5 y 3,6–7 m, se veía «gigante» cerca de la luna y el kart).
2. **Tomas de vuelta en el script oficial** (`scripts/capturas-release.ts`): `vuelta-25` (373 m), `vuelta-55` (820 m) y `vuelta-82` (1 220 m), solo con Lía (`VUELTA=1` las hace con otro piloto), en `docs/screenshots/release1/vuelta/`. No cambian las tomas a-g. El 50 % (746 m) coincidiría con `c-curva-valla` (740 m) y el 75 % (1 118 m) es una subida peraltada donde la loma tapa el cielo (3 en pantalla, región plana 11,8 %), por eso 55 % y 82 %. El script también cuenta ahora los farolillos grandes por toma (`farolillos` en `metricas.json`: en pantalla, banda 20–67 % y tercio superior).
3. **Árboles del modelo 3 otra vez en celdas de 150 m** (commit aparte). Las capturas de pulido-02 eran *anteriores* al commit 1a53ce7 (celdas de 300 m para el modelo 3, «+1 880 triángulos»). Al regenerar sobre ese HEAD, **c-curva-valla ya daba 99 752 triángulos** (> 95 000) y d-laguna +5 600. Con 150 m, c vuelve a 93 044 y las llamadas suben una (máximo 60).
4. **Capturas** a-g de los dos pilotos regeneradas (las anteriores en `antes-03/`) y `medidas.json` (`noche04_t1`, solo añade líneas).
5. **Hydrogen:** una sola llamada a la API, con respuesta, guardada en `docs/release-v1/HYDROGEN_PULIDO03_T1.md`. Hubo dos *invocaciones* del CLI: la primera falló en el análisis de argumentos (`Cannot use both a positional prompt and the --prompt (-p) flag together`, porque los `@archivo` iban detrás de `-p`) antes de enviar nada, y la segunda, con los `@archivo` dentro del texto de `-p`, obtuvo respuesta a la primera. No hubo 429/503, no se usó el Plan B. Si se cuenta por invocaciones, no se respetó «una llamada» al pie de la letra.
6. **Verificación sobre el HEAD** (salida real): `npm test` 30 archivos / 305 tests, `TEST_EXIT=0`; `npm run build` `BUILD_EXIT=0`; `npm run lint` `LINT_EXIT=0`; bot `race.test.ts -t "piloto automático"` 1 passed / 13 skipped, `BOT_EXIT=0`.

## Números antes → después (Lía; «antes» = pulido-02 HEAD recapturado hoy con la misma métrica)
«Grandes» = escala ≥ 4 m. «Banda» = centro entre el 20 y el 67 % de la altura de la pantalla (la misma banda que C3/C5 de pulido-02); «tercio sup.» = 0–33 %.

| Toma | Grandes en pantalla | En banda | Tercio sup. | C3 % | C7 % | Llamadas | Triángulos |
|---|---|---|---|---|---|---|---|
| a-salida | 10 → **15** | 10 → **14** | 4 → 8 | 0,52 → 0,52 | 6,84 → 6,84 | 59 → 60 | 93 476 → 91 032 |
| b-recta-campanario | 4 → **5** | 2 → **3** | 4 → 5 | 5,87 → 5,90 | 7,78 → 7,78 | 52 → 53 | 85 400 → 80 296 |
| c-curva-valla | 0 → **9** | 0 → **4** | 0 → 8 | 0,94 → 0,95 | 6,84 → 6,84 | 58 → 57 | 99 752 → 93 044 |
| d-laguna | 4 → **5** | 3 → **4** | 4 → 5 | 6,40 → 6,44 | 9,02 → 9,02 | 49 → 49 | 76 872 → 68 012 |
| e-frontal | 0 → 6 | 0 → 6 | 0 → 4 | 0,69 → 0,69 | 18,35 → 18,35 | 56 → 56 | 93 242 → 87 718 |
| f-derrape | 9 → 13 | 9 → 12 | 4 → 7 | 0,57 → 0,58 | 7,78 → 7,78 | 59 → 60 | 93 484 → 90 336 |
| g-derrape-cerca | 7 → 10 | 7 → 10 | 5 → 7 | 1,02 → 0,98 | 19,29 → 19,60 | 58 → 59 | 93 474 → 90 342 |
| **vuelta-25** (373 m) | 0 → **16** | 0 → **14** | 0 → 13 | 0,49 → 0,49 | 7,16 → 7,16 | 53 → 54 | 80 992 → 78 560 |
| **vuelta-55** (820 m) | 0 → **12** | 0 → **12** | 0 → 5 | 0,51 → 0,50 | 7,16 → 7,16 | 56 → 57 | 92 956 → 90 856 |
| **vuelta-82** (1 220 m) | – | – | – | 0,53 | 7,47 | 56 | 85 534 |

(vuelta-82: el «antes» de la fila no existe en esa posición; en 1 118 m, donde se había probado, eran 0 grandes.)

- **Criterio de la vuelta:** las tres tomas tienen ≥ 3 grandes en la banda (14, 12 y 5) y en el tercio superior (13, 5, 5). Barrido offline de la vuelta cada 10 m: ≥ 3 en el 93 % de las posiciones.
- **C3:** d-laguna 6,44 % (≥ 6 ✔; Calavera 6,12 %); b 5,90 % (laguna ≥ 3 ✔; Calavera 5,56 %). Sin cambio respecto a pulido-02.
- **C5** (≥ 4 farolillos en a o b): 14 grandes en banda en a, 3 en b (+ los pequeños). Con Hydrogen, ver «Decisiones».
- **C7** (región plana mayor ≤ 10 %): a 6,84, b 7,78, c 6,84, d 9,02 (iguales que antes). **e-frontal (18,35 %) no cumple el ≤ 10 % literal (g-derrape-cerca, 19,60 %, queda fuera de a-e).** No empeoran (e idéntica a antes; g +0,31 puntos por un farolillo más en el cielo): la región plana es la calzada en primer plano de una cámara puesta delante del kart a 6 m, una toma «extra para C9» que DALI no incluye entre las capturas obligatorias a-d. Arreglarlo exige cambiar esa toma o la textura de la calzada, y el encargo dice no tocar las tomas a-e; ver decisión 7.
- **C2** morado: 85,1–94,5 % (bajó 0,2–1,3 puntos en a, c y d por los farolillos amarillos; sigue > 55 %).
- **Presupuesto** (Lía, `renderer.info`): peor toma **60 llamadas** (a y f) y **93 044 triángulos** (c-curva-valla; margen 1 956). Calavera: 46–57 llamadas, 66 158–91 190 triángulos.
- `medir-escena` (no renderiza: cuenta los 48 del buffer como si estuvieran todos): 4 karts 49 → 50 llamadas, 79 975 → 80 579 triángulos; 8 karts 57 → 58 y 81 779 → 82 383.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/NOCHE_T1_HECHO.md (este; está en `.git/info/exclude`, se subió con `git add -f`)
- /workspace/derrape-release/NOCHE_T1_pulido02_HECHO.md (el anterior, archivado)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts
- /workspace/derrape-release/apps/client/src/render/animasProps.test.ts
- /workspace/derrape-release/scripts/capturas-release.ts
- /workspace/derrape-release/docs/release-v1/HYDROGEN_PULIDO03_T1.md
- /workspace/derrape-release/docs/screenshots/release1/{a-salida,b-recta-campanario,c-curva-valla,d-laguna,e-frontal,f-derrape,g-derrape-cerca,seleccion-lia}.png, `hoja-*.png`, `metricas.json`
- /workspace/derrape-release/docs/screenshots/release1/vuelta/{vuelta-25,vuelta-55,vuelta-82}.png
- /workspace/derrape-release/docs/screenshots/release1/calavera-chispas/ y las copias `calavera-chispas-*` de la raíz
- /workspace/derrape-release/docs/screenshots/release1/antes-03/ (a-g y métricas de pulido-02 al empezar)
- /workspace/derrape-release/medidas.json (`noche04_t1`)

## Qué falta
- Fps reales en iPhone/Android y Safari iOS: **pendiente de prueba en dispositivo**. En el box solo hay métricas proxy. La selección por fotograma cuesta ~150 pruebas de esfera contra el frustum y una ordenación de ≤ 150 índices en JS; no se ha medido en un móvil.

## Cómo comprobarlo
- `git fetch && git switch release1/pulido-03 && npm test && npm run build && npm run lint`
- Bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`
- Cobertura: `npx vitest run apps/client/src/render/animasProps.test.ts`
- A ojo: `docs/screenshots/release1/vuelta/*.png` y, para el antes, `docs/screenshots/release1/antes-03/*.png` frente a las de `docs/screenshots/release1/`.
- Regenerar: `npm run dev -w @derrape/client` y `npx tsx scripts/capturas-release.ts http://localhost:5173 docs/screenshots/release1 lia` (con `calavera-chispas` en `.../calavera-chispas`; `FIJAR_TIEMPO=1` para comparar píxel a píxel).
- Jugar: cualquier posición de la vuelta muestra farolillos en el cielo delante del kart; los que quedan fuera de cámara no se dibujan.

## Bloqueos
- Ninguno. Hydrogen respondió; el único fallo fue de sintaxis (ver arriba). Los `ERR_CONNECTION_REFUSED` de `erroresDeConsola` en las métricas son el servidor multijugador, que no corre en las capturas (ya estaban).

## Decisiones para Carlo
1. **Hydrogen da C5 y C7 «NO PASA» en esta tanda** (sobre la versión con farolillos más grandes): C5 por exceso (26 en pantalla en a, «muy excesiva» frente a los ~10 de ejemplo1) y C7 porque en las tomas de vuelta los bordes laterales quedan vacíos. Por la medida (≥ 4 puntos cálidos, región plana ≤ 10 %) ambos se cumplen; su juicio es visual. Se bajó el tamaño, **no la cantidad**: la cantidad la fija el requisito de ≥ 3 en cualquier punto. Si prefieres menos, las constantes están en `LAP` (`stride`, `tanStride`): con `stride 36` y `tanStride 24` quedan ~100 y la cobertura baja al ~80 %.
2. **Niebla y halo.** Hydrogen propone `fog: false` en los farolillos (los lejanos salen marrones/apagados) y halo ×1,5–2. No lo hice: cambia también los 30 de pulido-02 y el halo mayor ya hizo bajar C3 en d al 4,6 %. Si quieres probarlo, `fog: false` en `lanternMaterial()` es una línea; el halo, `aScale * 2.4` en `HALO_VERT`.
3. **Árboles del modelo 3 en 150 m.** Es una marcha atrás parcial del commit 1a53ce7 («50 → 49 llamadas»): con 300 m, c-curva-valla pasaba el límite de triángulos (99 752) y d +5 600. Ahora a y f están en **60 llamadas**, justo en el límite. Si quieres recuperar la llamada, la solución buena sigue siendo `BatchedMesh` para los árboles (una llamada y culling por instancia).
4. **Los farolillos lejanos flotan sobre cualquier terreno** (los de la tangente van delante en línea recta, también sobre el agua o fuera de la pista). Se ven bien, pero no se ha mirado cada punto de la vuelta en captura: solo 3 tomas + barrido numérico. Conviene dar una vuelta jugando.
5. **Tomas de vuelta a 25 %, 55 % y 82 %** (no 25/50/75) por lo explicado arriba. Si prefieres otras posiciones, es una tabla (`SHOTS_VUELTA`).
6. **`medir-escena` ya no refleja la realidad de los farolillos** (cuenta 48 siempre). Es conservador (+600 triángulos de más); si importa, habría que hacerle seleccionar con el frustum como en el juego.
7. **C7 literal en e-frontal y g-derrape-cerca.** Siguen en 18–20 % por la calzada en primer plano (no por los farolillos). Si quieres que las tomas e y g también cumplan el ≤ 10 %, hay que subir la cámara de esas tomas o romper la calzada con rodadas más visibles; ninguna de las dos cosas estaba en el encargo.
8. **Lecturas.** Al principio no leí `GOAL.md`, `ejemplo2` ni `ejemplo3` y solo consulté `DALI_direccion_arte.md` por trozos; los he leído enteros después de terminar y no cambian nada de lo hecho (GOAL pide ≤ 90 llamadas/110 000 triángulos de objetivo para la Laguna con `medir`, y salimos con 58/82 383 con 8 karts; `ejemplo3` fija el «objetivo técnico» de 60 fps).

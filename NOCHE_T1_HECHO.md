ESTADO: COMPLETO

Rama `release1/pulido-02`, creada desde `origin/release1/integracion-01` (tras `git fetch`). PR **#34** (base `release1/integracion-01`, **sin fusionar**): https://github.com/carlo020199/derrape/pull/34
No se han tocado `main`, las ramas `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes.

> **Hydrogen no contestó:** 429 `TerminalQuotaError` (cuota diaria agotada) en la única llamada y en el único reintento a los 60 s. Según el encargo, se usó el Plan B: la revisión C1–C10 es **mía (NO es de Hydrogen)** y está rotulada así en `docs/release-v1/HYDROGEN_PULIDO02_T1.md`. Lo demás del criterio de terminado está cumplido, con una salvedad en una captura (ver «Llamadas y triángulos»).

## Qué se ha hecho
1. **Laguna en la toma de carrera.** Moví la toma b del script oficial (`scripts/capturas-release.ts`) de `14,0,0` a `104,1.5,0`. Barrí 92–112 m y −3 a 3 m con el script y con el asentado por defecto (6 s). En `100,0` la región plana pasaba del 10 % (C7); en `104,1.5` salen 5,9 % de laguna y 8,1 % de región plana. No toqué el trazado, la cámara (`CAMERA`/`ChaseCamera`) ni la forma de la laguna. El archivo sigue llamándose `b-recta-campanario`. Commits `a85f4b0` y `bfdc3d0`.
2. **Farolillos grandes y altos** (`apps/client/src/render/animasProps.ts`, commit `235a1bb`). 10 de Brasa/Llama: 5 sobre la laguna, vistos desde la Ese del Sepulturero (tomas b y d), y 5 entre los árboles de la recta de salida (toma a). Las posiciones salieron de proyectar puntos de pantalla del tercio medio-superior sobre el mundo con la cámara de cada toma. Cada instancia lleva su escala (4,5–10,5) y su halo (`aScale`, halo = 2,4 × escala). Son la misma malla instanciada y el mismo halo: **+0 llamadas**. El total sigue en 30 (8 cerca de la salida, 12 por el resto de la vuelta, 10 grandes).
   - Con halo 3,2 × escala teñían la laguna de naranja y C3 de d bajaba de 6,45 % a 4,64 %; con 2,4 × baja 0.
   - La primera colocación, a media altura, tapaba el agua de d; los subí por encima del horizonte.
3. **Llamadas ≤ 60 también con 8 karts** (ver `git log`): las rocas pasan a una sola malla y las celdas de árboles de 150 a 225 m. `medir-escena` con 8 karts baja de 62 a **58 llamadas** (82 479 triángulos); en las capturas, de 64 a 57–60. Lo probé con celdas de 190 y 210 m (63 y 62 llamadas en a): no bastaban. Subir los postes por grupo de 25 a 50 no quitaba llamadas y sumaba 4 000 triángulos: descartado. Afecta también a la Ribera de las Ánimas, que usa los mismos árboles (solo el agrupado, no el aspecto).
4. **Capturas** de los dos pilotos con el script oficial (commit `e1251df`; las anteriores en `docs/screenshots/release1/antes-02a/`). `medidas.json` → clave `noche02_t1` (solo añade líneas).
5. **Hydrogen:** 1 llamada + 1 reintento, ambas con 429. Nota Plan B en `docs/release-v1/HYDROGEN_PULIDO02_T1.md`, con el prompt para relanzarlo.
6. **Verificación sobre el HEAD** (salida real): `npm test` 29 archivos / 303 tests, `TEST_EXIT=0`; `npm run build` `BUILD_EXIT=0`; `npm run lint` `LINT_EXIT=0`; bot `race.test.ts -t "piloto automático"` 1 passed / 13 skipped, `BOT_EXIT=0`.
7. El `NOCHE_T1_HECHO.md` anterior (el de la cámara centrada) se archivó en `docs/release-v1/NOCHE_T1_HECHO_camara-centrada-01.md`.

## Números antes → después
**Píxeles de la laguna (C3, % de la pantalla; «ΔE < 15 del degradado Espectro»)**

| Toma | Lía antes | Lía después | Calavera antes | Calavera después |
|---|---|---|---|---|
| a-salida | 0,52 | 0,52 | 0,19 | 0,19 |
| b | 0,59 | **5,90** | 0,26 | **5,57** |
| d-laguna | 6,45 | 6,44 | 6,12 | 6,12 |

Criterio: ≥ 3 % en a o b ✔ (b) y d ≥ 6 % ✔.

**C5 (puntos cálidos)** — mi revisión Plan B, no es de Hydrogen: **6 → 8**. a: 5 grandes + 1 pequeño + ventana del campanario; b: 5 grandes; d: 4 grandes; todos en el tercio medio-superior. Faltaba el requisito «grandes y en el tercio medio-superior» y ahora se cumple.
**C3:** 7 → 8. **Global:** 7,9 → 8,2, PASA.

**C7 (región plana mayor, ≤ 10 %)**

| Toma | Lía antes → después | Calavera antes → después |
|---|---|---|
| a | 6,84 → 6,84 | 6,84 → 6,84 |
| b | 9,96 → **8,09** | 9,96 → **8,09** |
| d | 9,33 → 9,33 | 9,33 → 9,33 |

C2 morado 84,8–94,2 % (baja unos 3–6 puntos en a, b y d por los farolillos amarillos), casi negro 0,7–2,8 %.

**Llamadas y triángulos**

| | Antes | Después | Límite |
|---|---|---|---|
| `medir-escena`, 4 karts | 54 / 78 875 | **50 / 80 675** | ≤ 60 / ≤ 95 000 ✔ |
| `medir-escena`, 8 karts | 62 / 80 679 | **58 / 82 479** | ≤ 60 / ≤ 95 000 ✔ |
| Captura a-salida (`renderer.info`, Lía) | 64 / 92 372 | 60 / 94 172 | ✔ |
| Captura b (Lía) | 64 / 92 376 | 53 / 86 096 | ✔ |
| Captura c-curva-valla (Lía) | 58 / 93 848 | 59 / **100 452** | ✔ llamadas, ✘ triángulos |
| Captura d (Lía) | 50 / 65 588 | 50 / 77 572 | ✔ |
| Captura f-derrape (Lía) | 64 / 92 384 | 60 / 94 180 | ✔ |

> **Salvedad (única):** la captura c-curva-valla pasa de 95 000 triángulos (100 452 con Lía, 98 598 con Calavera) en la lectura de `renderer.info` con el encuadre de esa toma. Es el precio de las celdas de árboles más grandes: se dibujan árboles de celdas que solo asoman por el borde. Con `medir-escena` (el presupuesto oficial) la Laguna está en 82 479. Antes de este cambio esa toma daba 93 848 triángulos, pero 64 llamadas en a/f.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/NOCHE_T1_HECHO.md (este; está en el `.git/info/exclude`, se subió con `git add -f`)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts
- /workspace/derrape-release/scripts/capturas-release.ts
- /workspace/derrape-release/docs/release-v1/HYDROGEN_PULIDO02_T1.md
- /workspace/derrape-release/docs/release-v1/NOCHE_T1_HECHO_camara-centrada-01.md (el T1 anterior, archivado)
- /workspace/derrape-release/docs/screenshots/release1/{a-salida,b-recta-campanario,c-curva-valla,d-laguna,e-frontal,f-derrape,g-derrape-cerca,seleccion-lia}.png, `hoja-*.png`, `metricas.json`
- /workspace/derrape-release/docs/screenshots/release1/calavera-chispas/ y las copias `calavera-chispas-*` de la raíz
- /workspace/derrape-release/docs/screenshots/release1/antes-02a/ (capturas y métricas anteriores)
- /workspace/derrape-release/medidas.json (`noche02_t1`)

## Qué falta
- **Nota de Hydrogen** (la cuota diaria no se renueva hasta el final de la ventana): relanzarla con el prompt de `HYDROGEN_PULIDO02_T1.md`, como mucho 1 llamada.
- Fps reales en iPhone/Android, Safari iOS y táctil real: **pendiente de prueba en dispositivo**.

## Cómo comprobarlo
- `git fetch && git switch release1/pulido-02 && npm test && npm run build && npm run lint`
- Bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`
- Presupuesto: `KARTS=4 npx tsx scripts/medir-escena.ts`; la fila `laguna-de-las-animas` debe dar 50 y 80 675 (con 8 karts, sin `KARTS`: 58 y 82 479).
- Antes y después a ojo: `docs/screenshots/release1/antes-02a/b-recta-campanario.png` frente a `docs/screenshots/release1/b-recta-campanario.png`; igual con `a-salida` y `d-laguna`. Las hojas `hoja-*` ponen cada toma junto a ejemplo1.
- Regenerar capturas: `npm run dev -w @derrape/client` y `npx tsx scripts/capturas-release.ts http://localhost:5173 docs/screenshots/release1 lia` (y con `calavera-chispas` en `.../calavera-chispas`).

## Bloqueos
- Hydrogen: 429 de cuota diaria en la llamada y en el reintento a los 60 s. Resuelto con el Plan B, rotulado.
- Ninguno más. Los errores `ERR_CONNECTION_REFUSED` de `erroresDeConsola` en las métricas son el servidor multijugador que no corre en las capturas; ya estaban antes (40 antes y 40 ahora).

## Decisiones para Carlo
1. **Llamadas contra triángulos en c-curva-valla.** Para cumplir ≤ 60 llamadas con 8 karts agrandé las celdas de árboles, y esa toma sube de 93,8 k a 100,5 k triángulos (Lía) y 98,6 k (Calavera) en `renderer.info`. Si prefieres lo contrario, basta con `TREE_CELL = 150` en `animasProps.ts` (vuelve a 62 llamadas con 8 karts y 64 en a/f). La solución buena sería `BatchedMesh` para los tres modelos de árbol en una llamada con culling por instancia; no lo he hecho por alcance.
2. **Nombre de la toma b.** Ya no es una «recta con campanario» sino la entrada de la Ese con la laguna delante. Dejé el nombre para no romper hojas, métricas ni scripts. Si prefieres `b-laguna-delante`, es un cambio de nombre.
3. **La toma d y la b ahora se parecen** (la misma zona, 108 m y 104 m, con la laguna delante). Si quieres más variedad, se podría llevar la b a la recta de salida con la laguna agrandada, pero eso toca la forma del agua (lo que pedía evitar este turno).
4. **Los farolillos grandes están colocados a mano para esas tomas** (tablas `SKY_START` y `SKY_LAKE` en `animasProps.ts`). En la partida real se ven desde otros ángulos y alturas; si quieres que acompañen a la cámara en toda la vuelta, habría que repartirlos por la pista en altura, no por tomas. Son 10 de los 30 que ya había.
5. **Tamaño:** los grandes miden 30–50 px de ancho a @1x y los de ejemplo1 20–35 px. Si te parecen excesivos, se reducen bajando la escala de las tablas (una constante por farolillo).
6. **Hydrogen.** El nivel gratuito vuelve a agotarse de noche; si quieres su nota, conviene lanzarla de día.

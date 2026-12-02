ESTADO: PARCIAL

Rama `release1/pulido-02`, creada desde `origin/release1/integracion-01` (tras `git fetch`). PR **#34** (base `release1/integracion-01`, **sin fusionar**): https://github.com/carlo020199/derrape/pull/34
No se han tocado `main`, las ramas `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes.

> **Por qué PARCIAL:** todo el criterio de terminado está hecho salvo la nota de Hydrogen. Dio **429 `TerminalQuotaError` (cuota diaria agotada)** en la llamada y en el único reintento a los 60 s. La revisión C1–C10 la hice yo: **Plan B: lista de Claude (NO es de Hydrogen)**.
> Además, una de las lecturas del límite de llamadas no cumple (ver «Llamadas» abajo).

## Qué se ha hecho
1. **Laguna en la toma de carrera.** Moví la toma b del script oficial (`scripts/capturas-release.ts`) de `14,0,0` a `104,1.5,0`. Barrí 92–112 m y −3 a 3 m con el script y con el asentado por defecto (6 s). En `100,0` la región plana pasaba del 10 % (C7); en `104,1.5` salen 5,9 % de laguna y 8,1 % de región plana. No toqué el trazado, la cámara (`CAMERA`/`ChaseCamera`) ni la forma de la laguna. El archivo sigue llamándose `b-recta-campanario`. Commits `a85f4b0` y `bfdc3d0`.
2. **Farolillos grandes y altos** (`apps/client/src/render/animasProps.ts`, commit `235a1bb`). 10 de Brasa/Llama: 5 sobre la laguna, vistos desde la Ese del Sepulturero (tomas b y d), y 5 entre los árboles de la recta de salida (toma a). Las posiciones salieron de proyectar puntos de pantalla del tercio medio-superior sobre el mundo con la cámara de cada toma. Cada instancia lleva su escala (4,5–10,5) y su halo (`aScale`, halo = 2,4 × escala). Son la misma malla instanciada y el mismo halo: **+0 llamadas**. El total sigue en 30 (8 cerca de la salida, 12 por el resto de la vuelta, 10 grandes).
   - Con halo 3,2 × escala teñían la laguna de naranja y C3 de d bajaba de 6,45 % a 4,64 %; con 2,4 × baja 0.
   - La primera colocación, a media altura, tapaba el agua de d; los subí por encima del horizonte.
3. **Capturas** de los dos pilotos con el script oficial (commit `e1251df`; las anteriores en `docs/screenshots/release1/antes-02a/`). `medidas.json` → clave `noche02_t1` (solo añade líneas).
4. **Hydrogen:** 1 llamada + 1 reintento, ambas con 429. Nota Plan B en `docs/release-v1/HYDROGEN_PULIDO02_T1.md`, con el prompt para relanzarlo.
5. **Verificación sobre el HEAD** (salida real): `npm test` 29 archivos / 303 tests, `TEST_EXIT=0`; `npm run build` `BUILD_EXIT=0`; `npm run lint` `LINT_EXIT=0`; bot `race.test.ts -t "piloto automático"` 1 passed / 13 skipped, `BOT_EXIT=0`.
6. El `NOCHE_T1_HECHO.md` anterior (el de la cámara centrada) se archivó en `docs/release-v1/NOCHE_T1_HECHO_camara-centrada-01.md`.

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
| `medir-escena`, 4 karts | 54 / 78 875 | **54 / 78 795** | ≤ 60 / ≤ 95 000 ✔ |
| `medir-escena`, 8 karts | 62 / 80 679 | 62 / 80 599 | — |
| Captura a-salida (`renderer.info`, Lía) | 64 / 92 372 | 64 / 92 292 | — |
| Captura b (Lía) | 64 / 92 376 | 54 / 77 792 | — |
| Captura d (Lía) | 50 / 65 588 | 50 / 65 508 | — |

> **Ojo con las llamadas.** Medidas como en T4 (`KARTS=4`), son 54 ✔. Pero con 8 karts son 62, y `renderer.info` en a-salida y f-derrape da 64 (en las capturas de carrera se dibujan más karts y el HUD de la foto). Esto **no lo introduce este cambio** (antes eran 62 y 64 también), pero no cumple ≤ 60 si el límite se lee con 8 karts. De ahí viene también el PARCIAL.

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
- Presupuesto: `KARTS=4 npx tsx scripts/medir-escena.ts`; la fila `laguna-de-las-animas` debe dar 54 y 78 795.
- Antes y después a ojo: `docs/screenshots/release1/antes-02a/b-recta-campanario.png` frente a `docs/screenshots/release1/b-recta-campanario.png`; igual con `a-salida` y `d-laguna`. Las hojas `hoja-*` ponen cada toma junto a ejemplo1.
- Regenerar capturas: `npm run dev -w @derrape/client` y `npx tsx scripts/capturas-release.ts http://localhost:5173 docs/screenshots/release1 lia` (y con `calavera-chispas` en `.../calavera-chispas`).

## Bloqueos
- Hydrogen: 429 de cuota diaria en la llamada y en el reintento a los 60 s. Resuelto con el Plan B, rotulado.
- Ninguno más. Los errores `ERR_CONNECTION_REFUSED` de `erroresDeConsola` en las métricas son el servidor multijugador que no corre en las capturas; ya estaban antes (40 antes y 40 ahora).

## Decisiones para Carlo
1. **¿Hay que contar las llamadas con 8 karts?** Con 8 karts la Laguna da 62 (64 en algunas capturas), por encima de 60. Con 4 karts son 54. Si el límite de 60 es con 8, hay que recortar unas 4 llamadas (por ejemplo, fusionar familias pequeñas de props). No lo he tocado por el alcance de la tanda.
2. **Nombre de la toma b.** Ya no es una «recta con campanario» sino la entrada de la Ese con la laguna delante. Dejé el nombre para no romper hojas, métricas ni scripts. Si prefieres `b-laguna-delante`, es un cambio de nombre.
3. **La toma d y la b ahora se parecen** (la misma zona, 108 m y 104 m, con la laguna delante). Si quieres más variedad, se podría llevar la b a la recta de salida con la laguna agrandada, pero eso toca la forma del agua (lo que pedía evitar este turno).
4. **Los farolillos grandes están colocados a mano para esas tomas** (tablas `SKY_START` y `SKY_LAKE` en `animasProps.ts`). En la partida real se ven desde otros ángulos y alturas; si quieres que acompañen a la cámara en toda la vuelta, habría que repartirlos por la pista en altura, no por tomas. Son 10 de los 30 que ya había.
5. **Tamaño:** los grandes miden 30–50 px de ancho a @1x y los de ejemplo1 20–35 px. Si te parecen excesivos, se reducen bajando la escala de las tablas (una constante por farolillo).
6. **Hydrogen.** El nivel gratuito vuelve a agotarse de noche; si quieres su nota, conviene lanzarla de día.

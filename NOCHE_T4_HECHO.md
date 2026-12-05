ESTADO: PARCIAL

Rama `release1/integracion-01`: existía en origin (T3 terminó). Tras `git fetch` ya estaba sincronizada, así que no hizo falta crear `release1/pulido-01`. Todo está commiteado sobre ella, sin fusionar. El PR **#33** (https://github.com/carlo020199/derrape/pull/33) se actualiza con el push.

No se han tocado `main`, `laguna/c3-terraplen`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes.

> **La revisión C1–C10 no es de Hydrogen.** Hydrogen dio 429 (cuota diaria gratuita agotada) en la llamada y en los dos reintentos a los 60 s, así que la revisión la hice yo: **Plan B: lista de Claude (NO es de Hydrogen).**

## Qué se ha hecho

### 1. Revisión C1–C10 → `docs/release-v1/HYDROGEN_NOCHE01.md`
- Llamada a `gemini -m gemini-4-hydrogen` con las 10 capturas a–e de los dos pilotos, `ejemplo1-3` y los criterios. Lanzada desde `/tmp/t4h` con `--skip-trust`.
- Resultado: **429 `TerminalQuotaError` (cuota diaria agotada)** en la llamada y en los dos reintentos a los 60 s. No hubo más intentos. El primer intento falló antes de llegar a la API por un error de sintaxis del CLI (`@rutas` fuera de `-p`); no gastó cuota.
- La comparación la hice yo, a ojo y con muestras de color HSV contra ejemplo1, y queda rotulada «**Plan B: lista de Claude (NO es de Hydrogen)**». Incluye:
  - nota por criterio;
  - 10 diferencias ordenadas por impacto;
  - una línea sobre el centro del agua;
  - el prompt listo para relanzarlo en Hydrogen.
- Las referencias se llaman en disco `ejemplo1_2026-11-13.png`, `ejemplo2_2026-11-20.png` y `ejemplo3_image.png`, no `ejemploN.png`.

### 2. Tres arreglos pequeños (un commit cada uno)
1. **`26c4f19` Calzada más oscura.** Emisivo Ánima prof. del asfalto de 0,2 a 0,15.
   - La calzada pasa de V ≈ 0,42–0,45 a 0,34–0,40; en ejemplo1 está en 0,26–0,35.
   - Probé 0,12: llegaba a 0,31–0,36, pero la región plana de d-laguna subía a 11,8 % y rompía C7.
   - El emisivo pasa a ser configurable (`TrackColors.asphaltGlow`, un material por intensidad). El Desván, que hereda la pista de Ánimas, se queda en 0,2 y no cambia.
2. **`ea93077` El cenit del cielo llega antes** (`skyDeep.rise` de 0,5 a 0,4).
   - El tercio superior pasa de #553C97 (V 0,59) a #3F2C70 (V 0,44); en ejemplo1 es #38226C (V ~0,44).
   - La luna recorta más y no aparecen bandas. Solo afecta a Ánimas: el Desván no usa `skyDeep`.
3. **`a2116a8` Campana del campanario.** Antes era una esfera Llama con un aro en el ecuador y se leía como un planeta.
   - Ahora es una `LatheGeometry` con perfil de campana, con el aro en la boca, delante de un hueco arqueado en Noche, todo horneado en la malla del campanario (como en ejemplo1).
   - Mismas llamadas y +120 triángulos.
- **Probado y descartado:** quitar la niebla del cuerpo de los farolillos. Los píxeles cálidos de a y b solo cambiaron +1–2 % y a ojo era idéntico: los farolillos visibles están a menos de 50 m. Revertido sin commit.
- No se ha tocado la cámara centrada de T1 ni el agua.

### 3. Capturas, métricas y medidas
- Las capturas anteriores se movieron con `git mv` a `docs/screenshots/release1/antes-01c/`.
- Regeneradas con el script oficial (`npx tsx scripts/capturas-release.ts http://localhost:5173 <carpeta> <piloto>`) y Vite recién arrancado: Lía en la raíz, Calavera en `calavera-chispas/` más copias `calavera-chispas-*` en la raíz, como en T3. Commit `7d828d0`.
- `medidas.json` → clave **`noche01_t4`** (commit `67bcac4`); el diff solo añade líneas.

### 4. Verificación (salida real, sobre el HEAD final)
- `npm test`: 29 archivos y 303 tests en verde, `TEST_EXIT=0`.
- `npm run build`: `BUILD_EXIT=0`.
- `npm run lint`: `LINT_EXIT=0`.
- Bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"` da 1 passed y 13 skipped, `BOT_EXIT=0`.

## Notas antes / después

**C1–C10** (antes: `HYDROGEN_NOCHE01.md`; después: mi revisión de las capturas nuevas, también Plan B)

| | Antes | Después | Por qué |
|---|---|---|---|
| C1 Encuadre | 8 | 8 | Cámara sin tocar |
| C2 Color | 9 | 9 | Morado 87,4–94,2 % y casi negro 0,7–2,8 %, prácticamente igual |
| C3 Laguna | 7 | 7 | d: 6,45 % (Lía) y 6,12 % (Calavera) |
| C4 Cielo | 8 | **9** | Tercio superior como ejemplo1; la luna destaca más |
| C5 Puntos cálidos | 6 | 6 | Farolillos sin cambio (el intento se descartó) |
| C6 Bordes | 8 | 8 | — |
| C7 Relleno lateral | 7 | 7 | Sigue ≤ 10 %, pero con menos margen (ver abajo) |
| C8 Pilotos | 8 | 8 | — |
| C9 Legibilidad | 7 | 7 | — |
| C10 Técnico | 10 | 10 | — |
| Ambiente general | — | mejor | La calzada oscura hace destacar kart, bordillo y laguna; el campanario se lee como campanario |
| **Global** | **7,8** | **7,9** | PASA en los dos casos |

**Perf: `KARTS=4 npx tsx scripts/medir-escena.ts`, Laguna**

| | Llamadas | Triángulos |
|---|---|---|
| Antes (`noche01_t3`) | 54 | 78 755 |
| **Después** | **54** | **78 875** |
| Límite | ≤ 60 ✔ | ≤ 95 000 ✔ |

- Con 8 karts: 62 llamadas y 80 679 triángulos (antes 62 y 80 559).
- Piloto + coche: Lía + Hueso 9 516 / 478; Calavera + Medianoche 8 452 / 550; peor pareja de cerca 9 978. Sin cambios.

**Métricas de las capturas (antes → después)**
- C2: morado 87,4–94,2 %, casi negro 0,7–2,8 %, sin cambios.
- C3 en d: 6,44 → 6,45 (Lía) y 6,12 → 6,12 (Calavera).
- C7, región plana mayor, en las tomas de carrera:

| Toma | Antes | Después |
|---|---|---|
| a-salida | 6,84 | 6,84 |
| b-recta-campanario | 7,78 | **9,96** |
| c-curva-valla | 6,53 | 7,16 |
| d-laguna | 9,02 | 9,33 |
| f-derrape | 6,84–7,47 | 9,02–9,64 |

- `renderer.info`: mismas llamadas en cada toma; triángulos +116 a +128 (la campana).
- Tiempo por fotograma por software: 45–69 ms. Es SwiftShader, no un móvil.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/NOCHE_T4_HECHO.md (este)
- /workspace/derrape-release/docs/release-v1/HYDROGEN_NOCHE01.md
- /workspace/derrape-release/docs/release-v1/NOCHE_T4_HECHO_2026-11-29.md (el T4 anterior, del Desván, archivado)
- /workspace/derrape-release/apps/client/src/render/materials.ts, trackMesh.ts, themes.ts, animas.ts
- /workspace/derrape-release/docs/screenshots/release1/{a-salida,b-recta-campanario,c-curva-valla,d-laguna,e-frontal,f-derrape,g-derrape-cerca,seleccion-lia}.png, `hoja-*.png` y `metricas.json`
- /workspace/derrape-release/docs/screenshots/release1/calavera-chispas/ (juego completo y `metricas.json`) y las copias `calavera-chispas-*` en la raíz
- /workspace/derrape-release/docs/screenshots/release1/antes-01c/ (capturas anteriores)
- /workspace/derrape-release/medidas.json (`noche01_t4`)

## Qué falta
- **La nota de Hydrogen (motivo del PARCIAL)**: la de esta noche es de Claude. Se usaron las 3 llamadas permitidas (todas 429) y la cuota no se renueva hasta las 09:00, el final de la ventana. Todo lo demás del criterio de terminado está hecho. El prompt está al final de `HYDROGEN_NOCHE01.md` para relanzarlo con la cuota renovada (como mucho 1 llamada).
- Fps reales en iPhone y Android, Safari iOS y táctil real: **pendiente de prueba en dispositivo**.

## Cómo comprobarlo
- `git fetch && git switch release1/integracion-01 && npm test && npm run build && npm run lint`
- Bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`
- Medidas: `KARTS=4 npx tsx scripts/medir-escena.ts`. La fila `laguna-de-las-animas` debe dar 54 y 78 875.
- Antes y después a ojo: `docs/screenshots/release1/antes-01c/b-recta-campanario.png` frente a `docs/screenshots/release1/b-recta-campanario.png` (campana, cielo y calzada).
- Que el Desván no cambia: `asphaltGlow: 0.2` en `themes.ts` (const `desvan`); `medir-escena` da 32 llamadas y 51 796 triángulos con 4 karts.

## Bloqueos
- Hydrogen: 429 de cuota diaria (nivel gratuito) en los 3 intentos. Se resolvió con el Plan B, rotulado.
- Ninguno más.

## Decisiones para Carlo
1. **El centro del agua se ve «quemado».** En d-laguna sale #7EFEE8 con V 1,0: casi blanco-menta y plano. Es el #7FFFE0 que pide Dalí, así que no se ha cambiado. Si lo quieres más turquesa, la opción barata es bajar el centro hacia #5FE8CC (derivado de Espectro) en el shader del agua, sin tocar la forma. Ojo: puede bajar C3 en d, que hoy está en 6,1–6,4 % con mínimo de 6 %.
2. **Margen de C7 en b-recta: 9,96 % con un límite de 10 %.** La calzada más oscura reduce la variación de luz y sube la región plana medida. Si prefieres margen, `asphaltGlow: 0.17` en `themes.ts` (no lo he medido) o volver a 0,2 (7,78 %, la calzada clara de antes). Las tomas extra e y g (no son de carrera) suben a 18–24 %.
3. **Farolillos (C5 justo).** Quitar la niebla no cambia nada. Lo que falta respecto a ejemplo1 son farolillos altos y grandes en el tercio medio-superior del encuadre (flotando sobre la laguna y entre los árboles). Es una decisión de colocación, no de material; queda para otra tanda.
4. **La laguna en a y b** solo ocupa el 0,2–0,6 % de los píxeles; en ejemplo1 es el foco. Arreglarlo es trazado o cámara, fuera del alcance de T4.
5. **Hydrogen.** El nivel gratuito ya se había agotado a las 00:48. Si se quiere su nota esta semana, lánzalo de día o reparte las llamadas entre turnos.
6. **Nombres de las referencias.** Los prompts piden `ejemplo1.png`…, pero en `/workspace/derrape-look-ejemplos/` llevan fecha. Esta noche se copiaron a `/tmp` con el nombre corto. Quizá conviene unificarlo en los prompts.

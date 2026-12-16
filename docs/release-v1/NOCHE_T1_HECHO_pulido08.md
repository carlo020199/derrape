ESTADO: PARCIAL

**Por qué PARCIAL:** todo lo medible está en verde (tests 380, lint, build, bot, `medir` 42 llamadas / 78 765 triángulos, C7 ≤ 5,29 % y sin empeorar en las 9 tomas, ancho 0,15–0,45 m, amplitud, juntas y desvanecido sin cambios), pero el criterio visual «sin abanico ni cuñas claras en c, d, d-eje y g» **no está demostrado**: solo lo respaldan mi comparación a ojo de recortes antes/después y un argumento por construcción (el patrón ya no usa ruido 2D; `scripts/medir-vetas.ts` confirma ≤ 3° de desviación de las isolíneas, igual que antes), y la única revisión de Hydrogen dice lo contrario (rayado/abanico en g y d, cuñas en la curva interior de c). No hay medición sobre las imágenes renderizadas. Falta la decisión de Carlo (abajo, nº 1) y los fps en iPhone (pendiente de prueba en dispositivo).

## Qué se ha hecho
Rama `release1/pulido-08` (desde `release1/pulido-07`). Las vetas de pincel (`VETAS`, `materials.ts`) se calculan ahora por columnas sobre `vRoad.x` (lateral de la propia tira, lineal entre anillos) y `vRoad.y`, en vez de proyectar sobre una normal interpolada: siguen la tangente de la pista en curva y desaparecen las cuñas/abanico (comprobado a ojo en c, d, d-eje y g).
- Columnas de 0,5 m con ancho variable por columna 0,15–0,45 m y posición aleatoria dentro de la celda; interrupciones a lo largo con ruido (`corte` 0,25, largo ~7 m).
- Amplitud (`luz` 0,9), desvanecido 20–40 m, juntas 1,5 px #2A2440 y desvanecido desde 40 m: sin cambios. Regla C7 sin cambios (pantalla completa, ≤ 10 %, bloques 64 px).
- Primer intento con `corte` 0,4: e y g empeoraban (5,6 y 5,91 %); con 0,25 (más cobertura, misma amplitud) ninguna toma empeora.

### C7 región plana mayor (% pantalla), antes → después (tandas del mismo equipo: `/tmp/antes08` y `docs/screenshots/release1/metricas.json`)
a 1,24→0,62 · b 5,29→5,29 · c 3,11→0,62 · d 1,24→0,93 · e 4,67→1,87 · f 3,11→1,24 · g 5,29→4,98 · b-eje 2,49→0,93 · d-eje 2,49→1,24 · vuelta 25/55/82: 3,42→2,18 · 1,56→1,24 · 3,42→0,93. ≤ 10 % en todas.
`npm run medir` (Laguna, 8 karts): 42 llamadas / 78 765 triángulos, igual que antes (límite 90 / 110 000).
Verificación: `npm test` 379 OK, lint, build y test del bot en verde.
Hydrogen (única revisión, un 503 reintentado por el propio CLI): confirma que las vetas siguen la curva en c y d; nota 6/10 por contraste de las vetas en g, la cuadrícula y fidelidad a ejemplo1. Ver `docs/release-v1/HYDROGEN_PULIDO08.md`.

### Revisión visual de c, d, d-eje y g (hecha a ojo, antes vs después, 390×844)
- c y d-eje: antes se veían cuñas claras y un abanico que se abría desde la curva; después las vetas doblan paralelas al borde de la pista y no queda ninguna cuña clara.
- g (recta): vetas paralelas al eje, sin abanico; solo el efecto normal de perspectiva (convergen al fondo).
- d: las vetas siguen la curva; lo que se ve convergiendo arriba a la izquierda son las rodadas oscuras y las juntas del damero, no las vetas.
- Hydrogen discrepa: ve «rayado/abanico» en g y d, «cuñas» en la curva interior de c y c «prácticamente idéntico» al anterior. Lo último contradice la comparación directa de las capturas (c y d-eje cambian claramente); lo atribuyo a que el rayado por perspectiva y el contraste de las vetas le parecen abanico. Lo dejo como decisión abierta (nº 1 abajo), no como resuelto.

### Verificación adicional (tras la revisión de cierre)
- Leídos enteros `CLAUDE.md`, `docs/release-v1/GOAL.md` y `DALI_direccion_arte.md` (paleta, pilotos, circuito y C1–C10); nada en ellos contradice el cambio (sin paleta nueva, sin geometría ni llamadas nuevas). Sobre C7: C7 = laterales con árboles/colinas/valla y ninguna región plana > 10 % (GOAL dice que el c7 de `metricas.json` es orientativo; aquí sigue ≤ 5,29 % en las 9 tomas y no empeora en ninguna).
- **Corrección de causa** (medida con `npx tsx scripts/medir-vetas.ts`, 3 770 triángulos de calzada de la Laguna): la desviación de las isolíneas del lateral respecto a la tangente es la misma con el esquema antiguo (proyección `vAxis`: media 0,26°, máx. 2,97°) y con el nuevo (`vRoad.x`: media 0,26°, máx. 3,03°). Por tanto el abanico/cuñas NO venían del lateral, como dije antes, sino del **ruido de valor bilineal en 2D** (`mn(vec2(u,s))` umbralizado), que dibuja fronteras oblicuas. El patrón nuevo no tiene ruido 2D: cada veta es una columna cuyos bordes son isolíneas del lateral (≤ 3° de la tangente) y cuyos cortes a lo largo son isolíneas de la distancia (perpendiculares); el ruido de los cortes es 1D por columna. Esto es un argumento por construcción más una medida geométrica, no una medida de la imagen.
- Prueba nueva en `animas.test.ts` («vetas de pincel en curva»): ancho 0,15–0,45 m, paso ≥ ancho máximo, `luz` ≥ 0,9 y el bloque de vetas no usa `vAxis`.
- Recortes ampliados antes/después de c, d-eje, g y d (`/tmp/cmp-*.png`, no versionados): en c y d-eje las cuñas claras anchas de antes pasan a bandas finas paralelas al borde.
- La única segunda opinión (Hydrogen) no coincide; no se pidió otra (el encargo limita a una revisión).

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/materials.ts
- /workspace/derrape-release/docs/screenshots/release1/ (tanda nueva + metricas.json) y .../antes-08/ (capturas de pulido-07)
- /workspace/derrape-release/docs/release-v1/HYDROGEN_PULIDO08.md
- /workspace/derrape-release/medidas.json (entrada `pulido08_vetas_en_curva`)
- /workspace/derrape-release/NOCHE_T1_HECHO.md

## Qué falta
Prueba de fps en un iPhone real (pendiente de prueba en dispositivo).

## Cómo comprobarlo
`npm test && npm run lint && npm run build`; `npm run medir`; con el cliente en marcha, `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia` y mirar c, d, d-eje y g.

## Bloqueos
Ninguno. En el box hubo que ejecutar `npm install` (no había node_modules).

## Decisiones para Carlo
1. Hydrogen sigue viendo las vetas contrastadas en g (rayado en perspectiva) y la cuadrícula. Bajar `VETAS.luz` lo arreglaría pero C7 pasaría a ≈ 10 % en g (medido en pulido-07 con 0,65); lo dejé como está por tu regla de no bajar amplitud.
2. `antes-08/` contiene las capturas de pulido-07; la línea base numérica de C7 es una tanda nueva hecha en el box antes del cambio.

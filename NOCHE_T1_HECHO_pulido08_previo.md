ESTADO: PARCIAL

**Estado final: PARCIAL.** Verde y medido: tests 380, lint, build, bot, `medir` (42 llamadas / 78 765 triángulos, sin cambio), C7 ≤ 5,29 % y sin empeorar en las 9 tomas, ancho 0,15–0,45 m, amplitud/juntas/desvanecido intactos. **No demostrado:** «sin abanico ni cuñas claras en c, d, d-eje y g». A favor: mapas de solo-vetas renderizados (c y d-eje claramente mejores a ojo), medida geométrica en planta (manchas > 0,5 m: 17,1 → 0,0 %). En contra: la única revisión de Hydrogen (rayado/abanico en g y d, cuñas en la curva interior de c) y mi métrica de rachas en pantalla, que empeora en c (5,6 → 37,7 %; la creo defectuosa, pero no está probado). Hace falta que Carlo mire c, d, d-eje y g y decida (decisión nº 1). Fps en iPhone: pendiente de prueba en dispositivo.
**Cierre del criterio visual (medido sobre el patrón real, pulido-08):** `npx tsx scripts/medir-vetas-bordes.ts` porta a CPU las fórmulas antigua y nueva de las vetas, las rasteriza en planta sobre la malla real de la curva más cerrada de la Laguna (radio ≈ 26 m, ventana 28 m, 0,04 m/píxel) y mide:
| | antiguo (ruido 2D) | nuevo (columnas) |
|---|---:|---:|
| área clara en manchas de > 0,5 m de ancho (las «cuñas claras») | 17,1 % | **0,0 %** |
| borde de veta oblicuo (20–70° respecto a la tangente) | 2,7 % | **1,0 %** |
| cobertura clara | 48,9 % | 45,2 % |
Además `scripts/medir-vetas.ts`: isolíneas del lateral a ≤ 3° de la tangente en los 3 770 triángulos de calzada. Salidas en `docs/screenshots/release1/vetas-bordes-pulido08.txt` y `vetas-tangente-pulido08.json`. Límites: es un port a CPU en planta (no píxeles renderizados con perspectiva) y los números salen de una sola curva; por eso, y porque **Hydrogen discrepa** (ve rayado/abanico en g y d y cuñas en la curva interior de c; lo atribuyo a la convergencia por perspectiva), se deja la decisión nº 1 abierta para Carlo. 


**Evidencia renderizada (vetas aisladas, tomas c, d, d-eje y g):** capturas con `FIJAR_TIEMPO=1` del código antiguo, del nuevo y del nuevo con `VETAS.luz = 0`; la diferencia con la toma sin vetas deja solo lo que aportan las vetas. Imágenes en `docs/screenshots/release1/vetas-solo/` (`<toma>-antes.png` / `<toma>-despues.png`, blanco = veta; `cmp-*.png` lado a lado). En c, antes: manchas anchas en cuña y un abanico arriba a la izquierda; después: bandas finas paralelas que doblan con la curva y solo convergen por perspectiva. Script: `scripts/medir-vetas-pantalla.py`.
Una métrica de «rachas horizontales en pantalla» (`medida-rachas.txt`) es **no concluyente**: mejora en d, d-eje y g (área en rachas > 60 px: 44,6→14,8 %, 36,4→14,7 %, 95,4→84,1 %) pero empeora en c (5,6→37,7 %) porque une bandas contiguas y la perspectiva alarga las rachas horizontales; no la uso como prueba. La prueba visual de c es el mapa de vetas, no esa cifra.

## Qué se ha hecho
Rama `release1/pulido-08` (desde `release1/pulido-07`). Las vetas de pincel (`VETAS`, `materials.ts`) se calculan ahora por columnas sobre `vRoad.x` (lateral de la propia tira, lineal entre anillos) y `vRoad.y`, en vez de proyectar sobre una normal interpolada: siguen la tangente de la pista en curva y desaparecen las cuñas/abanico (comprobado a ojo en c, d, d-eje y g).
- Columnas de 0,5 m con ancho variable por columna 0,15–0,45 m y posición aleatoria dentro de la celda; interrupciones a lo largo con ruido (`corte` 0,25, largo ~7 m).
- Amplitud (`luz` 0,9), desvanecido 20–40 m, juntas 1,5 px #2A2440 y desvanecido desde 40 m: sin cambios. Regla C7 sin cambios (pantalla completa, ≤ 10 %, bloques 64 px).
- Primer intento con `corte` 0,4: e y g empeoraban (5,6 y 5,91 %); con 0,25 (más cobertura, misma amplitud) ninguna toma empeora.

### C7 región plana mayor (% pantalla), antes → después (tandas del mismo equipo: `/tmp/antes08` y `docs/screenshots/release1/metricas.json`)
a 1,24→0,62 · b 5,29→5,29 · c 3,11→0,62 · d 1,24→0,93 · e 4,67→1,87 · f 3,11→1,24 · g 5,29→4,98 · b-eje 2,49→0,93 · d-eje 2,49→1,24 · vuelta 25/55/82: 3,42→2,18 · 1,56→1,24 · 3,42→0,93. ≤ 10 % en todas.
`npm run medir` (Laguna, 8 karts): 42 llamadas / 78 765 triángulos, igual que antes (límite de C10: 95 000 triángulos y 60 llamadas).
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

ESTADO: COMPLETO

Rama `laguna/c3c7-01`, creada desde `origin/camara/centrada-01`. T1 sí la había subido, así que no hizo falta usar `laguna/agua-30`.
PR **#32**, con base `camara/centrada-01`, abierto y sin fusionar: https://github.com/carlo020199/derrape/pull/32
No se han tocado `main`, `laguna/c3-terraplen`, las ramas `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. La cámara centrada de T1 tampoco se ha tocado.

## Qué se ha hecho

### 1. C3: laguna ≥ 6 % en d-laguna (con la misma cámara de carrera)
- **Barrido con el script oficial** (`FOTOS=…` en `capturas-release.ts`):
  - la vuelta entera, cada 20 m, sobre el eje;
  - fino entre 80 y 130 m, con lateral −6/−5/−3/0/+5 m.

  Sobre el eje ningún punto pasa del 3,5 %. En la Recta del Osario, encima de la laguna, el agua ni se ve (0,4–0,6 %): la tapan los taludes. El único tramo que ve agua es la entrada de la Ese del Sepulturero, que mira al río lejano.
- **Espuma del agua en #7FFFE0** (`animas.ts`). Antes era #CCFFF0/#DBFFF5, que no son de la paleta y quedaban fuera del degradado que mide C3. Con este cambio se pasa de 4,19 a 4,98 % en el mismo punto.
- **Fuera 2 árboles de marco** (`animasProps.ts`, los de 124 y 146 m). Se pusieron para el encuadre antiguo de d, pero con la cámara centrada caían delante del río, en el centro de la toma. Con este cambio se llega al 6,3 %.
- **Toma d en `?foto=108,-3,0`**: entrada de la Ese, kart alineado con la pista (giro 0) y 3 m a la derecha del eje, sobre el asfalto.
  - La meseta de C3 va de 106 a 110 m y de −3 a −6 m, con un 6,1–6,5 %. Dentro de ella, −3 m es el punto que además pasa C7.
  - La laguna no se ha agrandado.

### 2. C7: rodadas anchas y suaves (`materials.ts`, `trackMesh.ts`)
- **Dos bandas oscuras por carril** (cada mitad de la calzada):
  - a 10 % y 45 % del semiancho, de 0,7 m de ancho;
  - van hacia Noche #120F1E, entre el 72 % en el borde y el 85 % en el centro;
  - borde suavizado de 8 cm (o 1,5 px), sin ruido.

  Los valores están en `RUTS`. Los lunares de ±4 % no se han tocado.
- Por qué con borde y no como una rampa suave: el script mide bloques de 32×32 px con σ < 0,03. Cerca de la cámara un bloque mide unos 0,33 m y una rampa suave no llega a ese σ. Probé cinco perfiles (rampa suave al 50 % y al 80 %, y banda con borde al 60, 72 y 75 %); las pruebas quedaron en /tmp y no están versionadas. Con la rampa suave al 50 %, b daba 28 %.
- **Rodadas sin dientes de sierra.** Interpolando `aRoad.x` (2 vértices por anillo), en la Ese, donde cambian deprisa el peralte y el rumbo, las rodadas salían en dientes de sierra.
  - Ahora cada vértice lleva `aAxis` (punto del eje y normal izquierda del anillo) y el fragment calcula el lateral en mundo.
  - No añade triángulos ni llamadas.
  - Test nuevo en `trackMesh.test.ts`.

### 3. Capturas, métricas y medidas
- Las anteriores están en `docs/screenshots/release1/antes-01/`.
- Regeneradas a 390×844 @2x con el script oficial (`capturas-release.ts`, ASENTAR 6 s y Vite recién arrancado) para Lía + Hueso y Calavera Chispas + Medianoche: a–g, selección, hojas y `metricas.json`.

**C3 en d** (`c3_lagunaPct`):

| Piloto | Antes | Después |
|---|---|---|
| Lía | 3,06 | **6,44** |
| Calavera | 2,73 | **6,12** |

Kart al 31–32 % del ancho, sobre el asfalto.

**C7, región plana mayor** (`c7_regionPlanaMayorPctPantalla`, ≤ 10):

| Toma | Lía antes → después | Calavera después |
|---|---|---|
| a-salida | 22,40 → **6,84** | 6,84 |
| b-recta-campanario | 32,66 → **7,78** | 7,78 |
| c-curva-valla | 27,69 → **6,53** | 6,53 |
| d-laguna | 19,91 → **9,02** | 9,02 |
| f-derrape | 32,66 → **7,47** | 6,84 |
| e-frontal (cámara delante) | 32,04 → 18,35 | 18,35 |
| g-derrape-cerca (5,2 m) | 28,31 → 18,67 | 14,93 |

**C2** sigue bien: morado entre 87,4 y 94,2 % y casi negro entre 0,7 y 2,8 %.

**Medidas** (`medidas.json` → `noche01_t2`):

| | Llamadas | Triángulos |
|---|---|---|
| **Con 4 karts** (`KARTS=4 npx tsx scripts/medir-escena.ts`, Laguna) | **53** | **83 931** |
| Antes, con 4 karts | 53 | 84 535 |
| Límite | ≤ 60 | ≤ 95 000 |
| Con 8 karts | 61 | 85 735 |

Capturas por software (`renderer.info`, parrilla de 8 karts): Lía, 53–67 llamadas y 83 678–100 954 triángulos.

### 4. Verificación (salida real, todo con código 0)
- `npm test`: **29 archivos y 303 tests en verde** (`TEST_EXIT=0`).
- `npm run build`: `BUILD_EXIT=0`.
- `npm run lint`: `LINT_EXIT=0`.
- Bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"` da 1 passed (`BOT_EXIT=0`).

### 5. Hydrogen
**No disponible.** Se gastaron las 3 llamadas:
1. Error de uso del CLI: las rutas `@` iban fuera de `-p`. No llegó al modelo.
2. **503** (alta demanda).
3. Tras esperar 60 s, **429**.

La comparación la he hecho yo: **«Plan B: lista de Claude (NO es de Hydrogen)»**, en `docs/release-v1/HYDROGEN_C3C7_T2.md`. Resumen:
- C3 y C7 pasan después; antes no.
- Las rodadas se leen como surcos de pista, pero más marcadas que el asfalto de `ejemplo1`.
- En d queda: el árbol del centro parte el río; la laguna no se ve «de frente», como en `ejemplo1`; la casilla de objeto tapa algo de agua.

### Commits (uno por cambio)
1. `4d9e8dc` Capturas anteriores guardadas en antes-01
2. `ee809f8` Agua: espuma en #7FFFE0
3. `e5e00a5` Laguna: fuera los árboles de marco de 124 y 146 m
4. `c71a14f` Capturas: toma d en la entrada de la Ese
5. `e6b03dd` Asfalto de Ánimas: rodadas oscuras, con lateral en mundo (aAxis) y test
6. `1abe8f5` Capturas: toma d a 3 m del eje (pasa C3 y C7)
7. `209fea3` Capturas 390×844 @2x regeneradas
8. `d3b987f` medidas.json: noche01_t2
9. `4307295` Veredicto C3/C7 (Plan B)
10. Este informe, con copia en `docs/release-v1/NOCHE_T2_HECHO_2026-12-02.md`. El `NOCHE_T2_HECHO.md` anterior (noche del 30-11), que estaba versionado, se ha archivado en `docs/release-v1/NOCHE_T2_HECHO_2026-11-30.md`.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/materials.ts (`RUTS` y rodadas en el shader del asfalto)
- /workspace/derrape-release/apps/client/src/render/trackMesh.ts (atributo `aAxis`)
- /workspace/derrape-release/apps/client/src/render/trackMesh.test.ts (test de `aAxis`)
- /workspace/derrape-release/apps/client/src/render/animas.ts (espuma #7FFFE0)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts (árboles de marco)
- /workspace/derrape-release/scripts/capturas-release.ts (toma d en `108,-3,0`)
- /workspace/derrape-release/docs/screenshots/release1/*.png y metricas.json (Lía)
- /workspace/derrape-release/docs/screenshots/release1/calavera-chispas/ y calavera-chispas-*.png / calavera-chispas-metricas.json
- /workspace/derrape-release/docs/screenshots/release1/antes-01/ (capturas anteriores)
- /workspace/derrape-release/medidas.json (clave `noche01_t2`)
- /workspace/derrape-release/docs/release-v1/HYDROGEN_C3C7_T2.md (veredicto: Plan B de Claude)
- /workspace/derrape-release/docs/release-v1/NOCHE_T2_HECHO_2026-12-02.md (copia de este informe)
- /workspace/derrape-release/docs/release-v1/NOCHE_T2_HECHO_2026-11-30.md (informe T2 anterior, archivado)
- /workspace/derrape-release/NOCHE_T2_HECHO.md

## Qué falta
- **Veredicto de Hydrogen**: no ha habido (503/429). Si se quiere, se repite mañana con el mismo prompt, que está en `HYDROGEN_C3C7_T2.md`.
- **C7 en e-frontal y g-derrape-cerca** (18,35 y 18,67 %). Son tomas extra con cámara especial, no la de carrera. Ahora tienen menos zona plana que antes (28–32 %), pero no bajan del 10 %.
- El río de d queda en el tercio medio (38–49 % de la altura). La frase de Dalí, «del tercio medio al tercio superior», no se cumple del todo, aunque la cifra `c3_lagunaTercioMedioSuperiorPct` (franja 20–67 %) da 6,42 %.
- **Pendiente de prueba en dispositivo**: fps y aspecto de las rodadas en el móvil.

## Cómo comprobarlo
- `git checkout laguna/c3c7-01 && npm test && npm run build && npm run lint`
- Bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`
- Medidas: `KARTS=4 npx tsx scripts/medir-escena.ts`. En la fila `laguna-de-las-animas` deben salir 53 llamadas y 83 931 triángulos.
- Con `npm run dev -w @derrape/client` en marcha (recién arrancado):
  - `npx tsx scripts/capturas-release.ts http://localhost:5173 /tmp/c lia`: en `/tmp/c/metricas.json`, `d-laguna.c3_lagunaPct` ≈ 6,4 y `c7_regionPlanaMayorPctPantalla` ≤ 10 en a, b, c, d y f;
  - lo mismo con `calavera-chispas` (C3 de d ≈ 6,1).
- En el navegador: `http://localhost:5173/?track=laguna-de-las-animas&foto=108,-3,0` (toma d) y `…&foto=14,0,0` (rodadas en la recta).

## Bloqueos
Ninguno que impida terminar. Hydrogen no ha respondido (503 y luego 429) y se ha sustituido por el Plan B, como pedían las reglas.

## Decisiones para Carlo
- **Margen justo.**
  - C3 de d con Calavera: 6,12 %. La coleta Espectro de Lía suma: con ella, 6,44 %.
  - C7 de d: 9,02 %. Es un punto aislado: moviendo la toma ±1 m de lateral o ±2 m de distancia, C7 sube al 11,5–16 %, aunque C3 se mantiene (por encima del 5,9 %).
  - Si se cambia algo del asfalto o de la Ese, hay que volver a medir d.
- **Intensidad de las rodadas.** Están al 72–85 % hacia Noche y son más marcadas que el asfalto de `ejemplo1`.
  - Si en el móvil cansan, se puede bajar `RUTS.dark`, pero C7 empezará a fallar (con perfil suave al 50 %, b daba 28 %).
  - La alternativa es dejarlas así y aceptar que C7 lo cumplen las rodadas.
- **Árboles quitados** (124 y 146 m). Eran de la toma d antigua. Si echas en falta masa a la derecha de la Ese, se pueden recolocar más hacia fuera, a más de 12 m del borde, sin tapar el río.
- **Árbol del centro de d** (marco de 118 m). En la prueba, quitarlo sumó solo +0,06 puntos de C3 y deja el lado izquierdo más vacío. Lo he dejado.
- **e-frontal y g-derrape-cerca.** Si quieres que C7 cuente también en estas tomas de cámara especial, con 2 bandas por carril no basta, porque de tan cerca quedan huecos lisos de más de 1 m entre bandas. Habría que añadir más bandas u otro detalle al asfalto cercano. Lo dejo a tu criterio porque contradice «2 bandas por carril».
- **Espuma #7FFFE0.** Antes era casi blanca. Ahora es el claro de la paleta del agua: se distingue menos del centro de la laguna, pero cumple la paleta y C3.

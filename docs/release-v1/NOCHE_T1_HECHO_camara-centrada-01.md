ESTADO: COMPLETO

Rama `camara/centrada-01`, creada desde `origin/laguna/agua-30` (PR #30, sin fusionar). PR **#31**, con base `laguna/agua-30`, abierto y sin fusionar: https://github.com/carlo020199/derrape/pull/31
No se han tocado `main`, `laguna/c3-terraplen`, las ramas `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes.

## Qué se ha hecho

### 1. Cámara centrada («La cámara está torcida, céntrala»)
Lo que la torcía:
- **Vista 3/4 del PR #28.** La cámara giraba 10° alrededor del kart, hacia su izquierda (`reliefPortraitThreeQuarterDeg`). Además, para devolver el kart al centro, desplazaba el punto de mira (`reliefPortraitLookShift`). Resultado: la vista quedaba guiñada unos 7° respecto a la pista.
- **Alabeo con el peralte.** Ladeaba el horizonte hasta 8°.
- **Apoyo en la normal de la calzada.** Con 4,7 m de altura, desplazaba la cámara unos 0,8 m hacia el interior de las curvas peraltadas.

Lo que hace ahora:
- La cámara va siempre en el plano vertical que pasa por el kart y por su rumbo suavizado (`CAMERA.yawFollow` = 7/s). En pantalla, el kart queda exactamente en el centro horizontal.
- En las curvas solo se ve al kart girar un poco sobre sí mismo. Al salir, la cámara se realinea en unos 0,5 s. Es un filtro exponencial y nunca gira más deprisa que el kart, así que no marea.
- No hay desplazamiento lateral, órbita ni alabeo: el horizonte va nivelado.
- Misma distancia (8,6 m), altura (4,7 m), mirada adelante (10 m) y altura del punto de mira (0,9 m) que antes.
- La cámara de capturas (`?foto`) es la misma `ChaseCamera` del juego. `medir-escena` usa `placeChase()`, que es el mismo cálculo; un test lo comprueba.
- Tests nuevos en `chaseCamera.test.ts`:
  - kart centrado (±3 %, aquí sale 0) en recta, sin guiñada fija y con la misma altura;
  - en una vuelta entera a 25 m/s: kart a ±3 % en **todos** los fotogramas, sin alabeo, cámara que no gira más deprisa que el kart y realineada a menos de 2° en las rectas que siguen a las curvas;
  - no da la vuelta al pasar el rumbo de π a −π.
- **Todos los circuitos** (`61b796e`). El test da una vuelta a 25 m/s en los 14 circuitos, con y sin relieve, en vertical y en horizontal. En todos: kart a ±3 % del centro en cada fotograma, sin alabeo y realineado a menos de 2° al salir de las curvas.
- Sonda en Chrome real (`scripts/sonda-centrado.ts [url] [circuito]`). El bot conduce 40 s, unas 400 muestras por circuito. **Peor desvío del kart respecto al centro: 0,0 % del ancho en todos:**

| Circuito | Giro acumulado | Velocidad máx. |
|---|---|---|
| Laguna | 1 066° | 36 m/s |
| Desván (con saltos) | 699° | 45 m/s |
| Ribera | 359° | — |
| Ciudad Neón (sin relieve) | 279° | — |
| Paseo del Puerto (sin relieve) | 348° | — |

### 2. Llamas fijas al escape («Los fuegos de los escapes siguen girándose»)
**Por qué giraban.** El PR #29 fijó los tubos, pero el fuego no estaba atado a ellos. Había tres causas:
1. **Orden de dibujo.** `drawKart` llamaba a `paintKartFire` **antes** de `orientKart`. Las llamas se colocaban con `root.rotation.y = heading`, sin suavizar y sin peralte ni cabeceo. Después `orientKart` sustituía la orientación del kart por un slerp que va unos 80 ms por detrás e incluye peralte y cabeceo. En cada curva la llama quedaba por delante del tubo y barría a su alrededor. Era lo más visible en la Laguna, que tiene relieve.
2. **Hélice animada.** `paintExhaust` colocaba los 9–15 sprites en espiral alrededor del eje, con `ang = i·1,8 + time·7`. Es una rotación de unas 1,1 vueltas por segundo.
3. **Partículas en espacio mundo.** La chispa Espectro de la llama se creaba con `fire.puff`: tenía velocidad propia y vivía 0,22 s en coordenadas del mundo, así que se quedaba atrás al girar o derrapar.

Los sprites son billboards sin rotación propia (la matriz de instancia solo lleva posición y escala); eso no era la causa, y el test lo comprueba.

**Arreglo:**
- `drawKart` orienta el kart (`orientKart`) y **después** pinta el fuego.
- `paintExhaust(fire, boca, largo, modo, tiempo, tinte)` recibe el `Object3D` de la boca (+Z = salida) y coloca cada sprite en `(0, 0, d)` de su espacio local, transformado por la `matrixWorld` del escape de ese fotograma. Las distancias `d` son fijas y solo el tamaño parpadea.
- La chispa Espectro es un sprite más en el eje, que parpadea a 12 Hz.
- Se ha borrado `Fire.puff`, que ya no se usaba.
- El garaje también usa la nueva `paintExhaust`.

**Test** (`flames.test.ts`). Para los 10 coches, en reposo, derrape y turbo, con el kart girado **90° y 180°** (más cabeceo y peralte) y el chasis derrapando ±0,35 rad, y en otro instante de tiempo:
- cada sprite está en el eje local de su escape (|x|, |y| < 1e-5), entre la boca y la punta, y en el mismo sitio que con el kart sin girar;
- el primero está en la boca;
- la dirección boca → punta coincide con el eje del escape (< 1e-4 rad) y apunta hacia atrás del kart;
- ninguna instancia tiene rotación propia.

Con el código anterior este test fallaba por la hélice.

### 3. Capturas y medidas
- Las anteriores están en `docs/screenshots/release1/antes-01a/`.
- Regeneradas a 390×844 @2x para Lía + Hueso y Calavera Chispas + Medianoche: `a-salida`, `b-recta-campanario`, `c-curva-valla`, `d-laguna`, `e-frontal`, selección, hojas y `metricas.json`.
- Dos tomas nuevas:
  - **`f-derrape`**: cámara de carrera, kart derrapando;
  - **`g-derrape-cerca`**: de cerca, a 5,2 m por detrás, kart derrapando. Se ven las dos llamas saliendo de la boca de cada tubo con el chasis girado.
- El derrape de las fotos se activa con `?foto=…&derrape=1`. Solo cambia el dibujo: si cambiara la física, el kart giraría sobre sí mismo.
- `medidas.json` → **`noche01_t1`**:

| Medida | Llamadas | Triángulos |
|---|---|---|
| **Con 4 karts** (`KARTS=4 npx tsx scripts/medir-escena.ts`, Laguna, después) | **53** | **84 535** |
| Con 4 karts, antes | 53 | 84 535 |
| Límite | ≤ 60 | ≤ 95 000 |

  - El cambio de cámara no encarece la escena.
  - Capturas por software (`renderer.info`, con la parrilla completa de 8 karts de la carrera): Lía, 56–67 llamadas y 92 550–101 558 triángulos; Calavera, 53–64 llamadas y 90 696–99 704 triángulos. Antes (Lía): 54–69 llamadas y 84 810–104 266 triángulos.

### 4. Verificación (salida real, todo con código 0)
- `npm test`: **302 tests en verde** (`TEST_EXIT=0`), con el test de todos los circuitos.
- `npm run build`: `BUILD_EXIT=0`.
- `npm run lint`: `LINT_EXIT=0`.
- Bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"` da 1 passed (`BOT_EXIT=0`).

### Commits (uno por cambio)
1. `ee28ee7` Cámara de carrera centrada detrás del kart: fuera la vista 3/4 del PR #28 y el alabeo
2. `3e28450` Llamas de los escapes fijas a la boca, en el espacio local del kart
3. `87155f8` Capturas anteriores (agua-30) guardadas en antes-01a
4. `9431b1e` Capturas: tomas de derrape (f-derrape con la cámara de carrera y g-derrape-cerca) y sonda del centrado
5. `6684811` Capturas 390×844 @2x regeneradas con la cámara centrada y las llamas fijas (incluido derrape de cerca)
6. `5d5541c` medidas.json: noche01_t1
7. `61b796e` Cámara: test del centrado (±3 %) y la realineación en todos los circuitos; sonda con circuito como parámetro
8. Copia de este informe en `docs/release-v1/NOCHE_T1_HECHO_2026-12-01.md`. `NOCHE_T1_HECHO.md`, en la raíz, está en `.git/info/exclude` y se queda local.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/chaseCamera.ts (cámara centrada, `chaseRig`, `placeChase`)
- /workspace/derrape-release/apps/client/src/render/chaseCamera.test.ts
- /workspace/derrape-release/apps/client/src/render/flames.ts (`paintExhaust` en espacio local de la boca)
- /workspace/derrape-release/apps/client/src/render/flames.test.ts (test de 90°/180°)
- /workspace/derrape-release/apps/client/src/render/garagePreview.ts
- /workspace/derrape-release/apps/client/src/game/raceSession.ts (orden orientar → pintar fuego, `&derrape=` en fotos)
- /workspace/derrape-release/scripts/medir-escena.ts (usa `placeChase`)
- /workspace/derrape-release/scripts/capturas-release.ts (tomas `f-derrape` y `g-derrape-cerca`)
- /workspace/derrape-release/scripts/sonda-centrado.ts (nuevo)
- /workspace/derrape-release/docs/screenshots/release1/*.png y metricas.json (Lía, regeneradas)
- /workspace/derrape-release/docs/screenshots/release1/calavera-chispas/ y calavera-chispas-*.png (regeneradas)
- /workspace/derrape-release/docs/screenshots/release1/f-derrape.png, g-derrape-cerca.png, calavera-chispas-f-derrape.png, calavera-chispas-g-derrape-cerca.png (nuevas)
- /workspace/derrape-release/docs/screenshots/release1/antes-01a/ (capturas anteriores)
- /workspace/derrape-release/medidas.json (clave `noche01_t1`)
- /workspace/derrape-release/NOCHE_T1_HECHO.md (local, excluido de git)
- /workspace/derrape-release/docs/release-v1/NOCHE_T1_HECHO_2026-12-01.md (copia versionada)

## Qué falta
- Probarlo en el móvil: sensación de la cámara en curvas y derrapes, y fps reales. Queda **pendiente de prueba en dispositivo**.
- No se han tocado las capturas de `docs/screenshots/release1/evidencia/` (guías C1/C9 de una noche anterior), que siguen mostrando la cámara 3/4.

## Cómo comprobarlo
- `git checkout camara/centrada-01 && npm test && npm run build && npm run lint`
- `npx vitest run apps/client/src/render/chaseCamera.test.ts apps/client/src/render/flames.test.ts`
- Bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`
- Medidas: `KARTS=4 npx tsx scripts/medir-escena.ts`. En la fila `laguna-de-las-animas` deben salir 53 llamadas y 84 535 triángulos.
- Con `npm run dev -w @derrape/client` en marcha:
  - `npx tsx scripts/sonda-centrado.ts http://localhost:5173 <circuito>` debe dar `peorDesvioPctAncho` ≤ 3 (sale 0 en todos los probados);
  - en el navegador, `http://localhost:5173/?track=laguna-de-las-animas&foto=14,0,0&derrape=1&vista=k,5.2,2.2,180` muestra las llamas en el derrape de cerca.
- En el móvil: `npm run dev:host`. Dar una vuelta a la Laguna derrapando: el kart debe ir en el centro, con el horizonte recto, y el fuego pegado a los tubos.

## Bloqueos
Ninguno.

Aviso: en la raíz ya había un `NOCHE_T1_HECHO.md` local, sin versionar, de una noche anterior. Lo he sobrescrito con este informe sin hacer copia antes. Si no estaba archivado en `docs/release-v1/NOCHE_T1_HECHO_*.md`, esa versión se ha perdido.

## Decisiones para Carlo
- **También he quitado el alabeo de la cámara con el peralte** (antes, hasta 8°). Tu captura mostraba la vista «ladeada», y con la cámara alta el alabeo saca el kart del centro unos 4–5 % del ancho en las curvas peraltadas. Si quieres algo de inclinación en el peralte, se puede devolver pequeña (2–3°) sin pasar del ±3 %.
- La vista 3/4 se puso en el PR #28 para el C9 de Dalí (ver el costado del cráneo). Con la cámara centrada se ve la nuca en carrera. Las cuencas y los dientes siguen en `e-frontal` y en la cuenta atrás, porque el piloto mira a la cámara (`glance`).
- Rapidez de seguimiento: `CAMERA.yawFollow = 7` (1/s). Si en el móvil la notas lenta en las eses, sube a 9–10; si marea, baja a 5.
- Las cifras de las capturas (`renderer.info` con 8 karts y por software) pasan de 60 llamadas y 95 000 triángulos en algunas tomas, igual que antes del cambio (c-curva-valla: 69 → 67 llamadas). El criterio de 4 karts se mide con `medir-escena` (53 / 84 535).
- Otros circuitos: en la captura que me pasaste la pista era de libros y armarios, así que probablemente el Desván, que también tiene relieve. La cámara nueva vale para todos los circuitos, con y sin relieve.

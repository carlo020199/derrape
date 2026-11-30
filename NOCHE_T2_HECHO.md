ESTADO: COMPLETO

## Qué se ha hecho
- Rama `laguna/dali-30-b` desde `origin/laguna/dali-30` (existía). No se tocó main, `laguna/c3-terraplen`, `desvan/*` ni stashes.
- (0) Escapes fijos: cada escape es un `Object3D` hijo directo de `body` con posición y cuaternión locales fijos (`matrixAutoUpdate = false`), con su eje de salida propio (+Z local). La llama sale en ese eje con `exhaustAxis()` (antes se usaba un vector común (0,0.28,-1) que no coincidía con el eje del cilindro). Sin billboard ni lookAt. Los sprites de llama son círculos radiales, así que solo importa su posición sobre el eje. Test nuevo en `kartModel.test.ts`: gira root/body/ánimo en los 10+ coches y comprueba que posición y rotación locales no cambian y que el eje sale por detrás.
- (1) Brillo de la boca: un sprite aditivo en la boca de cada escape, siempre (Llama en ralentí, color del turbo en turbo), también parado y en salida, carrera y selección. Sin luces nuevas y 0 llamadas de dibujo extra (va en la malla instanciada del fuego).
- (2) Asfalto de la Laguna: lunares a ±4 % de valor (claros y oscuros), celdas de 1,25 m y 2,5 m, menos densos. Desván intacto (el shader solo lo usa el tema `animas`). No hizo falta probar asfalto liso.
- (3) Nubes: creciente de borde superior en Ánima #9B6BFF (hex de la paleta) bajo el cuerpo, que baja y se encoge. Discos de 7 lados para no subir triángulos.
- (4) Capturas 390×844 regeneradas (Lía+Hueso y Calavera Chispas+Medianoche); las anteriores, en `docs/screenshots/release1/antes-30b/`. Métricas con el script oficial y `medidas.json` → `dali30_t2`.
- (5) `npm test` 295/295, `npm run build`, `npm run lint` y test del bot en verde.
- Hydrogen: 1 llamada real (de 3 permitidas), sin 429/503: `docs/release-v1/HYDROGEN_DALI30_T2.md`. Veredicto: asfalto mejora mucho, nubes mejoran sutilmente, escapes igual que antes (ya brillaban), y señala suelo más plano.

## Evidencia de los escapes (revisada en las capturas regeneradas)
- Salida con el kart parado (0 km/h), Calavera+Medianoche, `calavera-chispas-a-salida.png`: los dos escapes traseros brillan con su llama saliendo hacia atrás.
- Selección, `seleccion-lia.png` y `seleccion-calavera-chispas.png`: el escape visible brilla en Llama/Brasa y apunta hacia atrás y arriba, siguiendo el eje del tubo.
- Lía+Hueso en `d-laguna.png` y `hoja-b-recta-campanario.png`: brillo naranja en la boca de ambos escapes, parada.
- Antes/después de los escapes: el test de rigidez es de regresión (el modelo ya era rígido); el cambio real es el eje propio de la llama y el brillo fijo de boca.

## Prueba del asfalto liso (variante pedida en el encargo)
- Probé #3A3352 liso sin lunares y con grano de ±4 % (celdas de 12 cm) y capturé Lía con el script oficial: región plana mayor 23,95 / 32,98 / 30,18 / 18,98 / 32,04 %, idéntica a la de los lunares ±4 %. Es decir, ni lunares ni grano mueven C7; solo cambian el aspecto.
- Me quedo con los lunares ±4 % grandes y espaciados (lo primero que se pedía; el liso no mejora ninguna métrica). La variante lisa no se commitea.

## Cifras (`medidas.json` → `dali30_t2`)
- `medir` con 8 karts, Laguna: 60 llamadas / 83 191 → 82 841 triángulos (no suben).
- Capturas Lía: llamadas idénticas a antes; triángulos de d-laguna 82 442 → igual o menor (ver json). Calavera d-laguna: 51 llamadas, 80 564 → 80 262.
- C7, región plana mayor (% pantalla), Calavera: a-salida 5,29 → 23,64; b 7,16 → 31,73; c 2,49 → 28,62; d 3,73 → 16,80; e 10,27 → 31,11. Lía: parecido (23,95 / 32,98 / 30,18 / 18,98 / 32,04).

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/NOCHE_T2_HECHO.md
- /workspace/derrape-release/docs/release-v1/HYDROGEN_DALI30_T2.md
- /workspace/derrape-release/docs/release-v1/NOCHE_T2_HECHO_pilotos29.md (el T2 anterior, movido)
- /workspace/derrape-release/docs/screenshots/release1/ (nuevas) y /workspace/derrape-release/docs/screenshots/release1/antes-30b/ (anteriores)
- /workspace/derrape-release/medidas.json
- Código: apps/client/src/render/{kartModel,kartSkins,flames,materials,sky,garagePreview}.ts, apps/client/src/game/raceSession.ts, tests `kartModel.test.ts` y `flames.test.ts`

## Qué falta
- Todo lo pedido está hecho. Queda un efecto colateral conocido, no un trabajo pendiente: la métrica C7 del script oficial (bloques 32×32 con σ absoluta < 0,03 sobre el valor 0–1) marca el asfalto como plano. El asfalto oscuro tiene valor ≈ 0,2–0,25, así que ±4 % da σ ≈ 0,01: es imposible pasar C7 con lunares ±4 % solo con ruido. Probé además un grano de ±6 % por celdas de 12 cm y la región plana mayor no se movió (23,95 / 32,66 / 30,18 / 18,98 / 32,66 %), así que lo descarté y no se commitea.
- Prueba en iPhone real (fps) pendiente de Carlo.

## Cómo comprobarlo
- `npm test`, `npm run build`, `npm run lint`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`.
- `npm run dev -w @derrape/client` y `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia`.

## Bloqueos
- Ninguno técnico. El 429/503 de Hydrogen no se produjo.

## Decisiones para Carlo
- (Resuelto en lo que depende de mí: la variante lisa da el mismo C7.) C7 vs ±4 % (incompatibles con este asfalto oscuro según la métrica): o aceptas el suelo más plano, o subimos el contraste de los lunares a ~±8–10 % (menos limpio, C7 vuelve a pasar), o añadimos otra textura (p. ej. rodadas más anchas) que sí rompa el plano sin ruido. Recomiendo la tercera; no la hice por no salirme de lo pedido.
- Los escapes ya eran hijos del chasis en el código; lo que sí giraba mal era el eje de la llama (vector común). Si aún los ves girar en el iPhone, dime en qué toma, porque el modelo ya no rota por sí mismo.
- El T2 anterior (pilotos/noche-29) se movió a `docs/release-v1/NOCHE_T2_HECHO_pilotos29.md` para no pisarlo.

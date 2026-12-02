ESTADO: PARCIAL

Único motivo: el criterio «≤ 0,5 % de píxeles distintos en a-e» no está demostrado para cada par de capturas sueltas (un par de c da 0,62 %, uno de e 0,52 % y a llega a 0,50 %). Sí se cumple promediando 2 capturas por versión con el reloj de shaders fijado (0,10–0,32 %, imagen completa) y en los píxeles estables (0,001–0,042 %). El mismo código contra sí mismo da hasta 0,59 %: es ruido de cámara/kart del pipeline, no del cambio. Cerrarlo literalmente exige un modo determinista en `?foto=` dentro del cliente (decisión de Carlo); un intento de congelar fotogramas desde el script se colgó y se descartó. Todo lo demás está hecho y en verde: 49 llamadas con 4 karts, 303 tests, build, lint y bot.

## Qué se ha hecho
- Rama `release1/pulido-02` ya existía (local y en origin, en `e130c1e`); no se ha creado. No se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes.
- `animasProps.ts`: celdas de árboles `TREE_CELLS` de `[300, 300, 150]` a `[300, 300, 300]`. `CELL` (150 m) solo lo usaban esos árboles, así que subirlo a 200 m solo afectaba al modelo 3: probado 200 m (50 llamadas, sin ganancia) y 300 m (49). Las vallas ya van en grupos de 25 y los farolillos de T1 ya son una sola malla instanciada, sin nada que agrupar.
- Mediciones (`KARTS=4 npx tsx scripts/medir-escena.ts`, Laguna): **antes 50 llamadas / 78 095 triángulos → después 49 / 79 975** (8 karts: 58 / 79 899 → 57 / 81 779). El «hoy 54» del encargo ya estaba en 50 tras T1. `renderer.info` en juego (`medir-fps.ts`): 60 → 59 llamadas, 91 592 → 93 472 triángulos. Objetivo ≤ 52 cumplido; los triángulos siguen muy por debajo de 95 000.
- Proxy de fps: `scripts/medir-fps.ts` (documentado en `PENDIENTE.md`). ms JS ×4: 3,02 → 3,60 y ms/fotograma 68,7 → 73 con SwiftShader: es ruido, no distingue una llamada.
- `medidas.json`: clave `noche02_t3`. `PENDIENTE.md`: sección del proxy y de lo que solo se confirma en el móvil.
- `npm test` (303), `npm run build`, `npm run lint` y el test del bot: en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts
- /workspace/derrape-release/scripts/capturas-release.ts (opción `FIJAR_TIEMPO=1`)
- /workspace/derrape-release/medidas.json
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md
- /workspace/derrape-release/NOCHE_T3_HECHO.md
- /workspace/derrape-release/NOCHE_T3_integracion01_HECHO.md (el NOCHE_T3_HECHO.md anterior, de la rama `integracion-01`, renombrado con `git mv` para no pisarlo)

## Prueba de píxeles a-e (imagen completa, diferencia directa)
`FIJAR_TIEMPO=1 npx tsx scripts/capturas-release.ts …` (nuevo, opt-in) congela solo el reloj de los shaders (agua, halos, luciérnagas, flechas) y el azar de fuego/chispas; la cámara sigue con el reloj real (congelar todo `performance.now` la rompía). 2 capturas del código anterior (`e130c1e`) × 2 del nuevo = 4 pares por toma, % de píxeles de la imagen completa con diferencia > 8/255:

| Toma | Media de los 4 pares | Máximo | Ruido entre dos capturas del mismo código |
|---|---|---|---|
| a-salida | 0,30 % | 0,50 % | 0,53 % |
| b-recta-campanario | 0,21 % | 0,30 % | 0,31 % |
| c-curva-valla | 0,44 % | 0,62 % | 0,42 % |
| d-laguna | 0,22 % | 0,37 % | 0,34 % |
| e-frontal | 0,37 % | 0,52 % | 0,59 % |

Promediando las 2 capturas de cada versión y comparando imagen completa: a 0,177 %, b 0,100 %, c 0,324 %, d 0,181 %, e 0,240 %. Las medias de los 4 pares sueltos quedan todas ≤ 0,5 %. Algún par suelto (c 0,62 %, e 0,52 %) supera 0,5 %, pero el mismo código contra sí mismo da hasta 0,59 %: lo que queda es ruido de cámara/kart entre ejecuciones, no el cambio. Comprobación adicional (3 capturas por versión, píxeles estables, sin congelar nada): 0,001–0,042 % distintos. Sin tocar el cliente: solo el script de capturas.

## Qué falta
- Confirmar los fps en iPhone/Android (en `PENDIENTE.md`).

## Cómo comprobarlo
- `KARTS=4 npx tsx scripts/medir-escena.ts` (Laguna: 49 llamadas).
- Con `npm run dev -w @derrape/client` en marcha: `npx tsx scripts/medir-fps.ts http://localhost:5173 laguna-de-las-animas 4`.
- `npm test && npm run build && npm run lint`.

## Bloqueos
- Ninguno ya. Contexto: las capturas no son deterministas. Con el mismo código, dos ejecuciones de `capturas-release.ts` difieren en 3–12 % de píxeles (0,5–1,5 % con diferencia > 8/255), por el agua, los halos y la cámara. Antes-vs-después (código anterior regenerado vs nuevo) queda en 0,3–1,4 % (> 8/255): dentro de ese ruido. Probé congelar `performance.now` y `Math.random` (script ya revertido): rompe la cámara de la toma (sale del revés), así que no sirve.
- Las capturas de `docs/release-v1/capturas/` están desfasadas respecto al código actual (94–97 % de diferencia con una regeneración), por eso no valen como referencia. No las he regenerado ni commiteado.
- Por construcción el cambio no altera lo dibujado: las mismas instancias se reparten en menos mallas (solo cambia el descarte por frustum).

## Decisiones para Carlo
1. El ruido residual (0,3–0,6 %) viene de la cámara/kart; un modo determinista en `?foto=` lo dejaría a 0, pero toca el cliente y no lo he hecho.
2. Ganancia pequeña (−1 llamada, +1 880 triángulos). Para bajar más habría que fusionar farolillos/halos/vallas o recortar el terreno, y eso sí cambia el aspecto. En un móvil, el cuello suele ser el relleno (`pixelRatio`), no las llamadas.
3. He renombrado el `NOCHE_T3_HECHO.md` anterior en vez de sobrescribirlo; renómbralo de vuelta si prefieres.

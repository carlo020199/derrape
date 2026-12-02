ESTADO: PARCIAL

Único motivo: el criterio «≤ 0,5 % de píxeles distintos en a-e» no se puede demostrar con el pipeline de capturas actual (no es determinista). Todo lo demás está hecho y en verde.

## Qué se ha hecho
- Rama `release1/pulido-02` ya existía (local y en origin, en `e130c1e`); no se ha creado. No se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes.
- `animasProps.ts`: celdas de árboles `TREE_CELLS` de `[300, 300, 150]` a `[300, 300, 300]`. `CELL` (150 m) solo lo usaban esos árboles, así que subirlo a 200 m solo afectaba al modelo 3: probado 200 m (50 llamadas, sin ganancia) y 300 m (49). Las vallas ya van en grupos de 25 y los farolillos de T1 ya son una sola malla instanciada, sin nada que agrupar.
- Mediciones (`KARTS=4 npx tsx scripts/medir-escena.ts`, Laguna): **antes 50 llamadas / 78 095 triángulos → después 49 / 79 975** (8 karts: 58 / 79 899 → 57 / 81 779). El «hoy 54» del encargo ya estaba en 50 tras T1. `renderer.info` en juego (`medir-fps.ts`): 60 → 59 llamadas, 91 592 → 93 472 triángulos. Objetivo ≤ 52 cumplido; los triángulos siguen muy por debajo de 95 000.
- Proxy de fps: `scripts/medir-fps.ts` (documentado en `PENDIENTE.md`). ms JS ×4: 3,02 → 3,60 y ms/fotograma 68,7 → 73 con SwiftShader: es ruido, no distingue una llamada.
- `medidas.json`: clave `noche02_t3`. `PENDIENTE.md`: sección del proxy y de lo que solo se confirma en el móvil.
- `npm test` (303), `npm run build`, `npm run lint` y el test del bot: en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts
- /workspace/derrape-release/medidas.json
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md
- /workspace/derrape-release/NOCHE_T3_HECHO.md
- /workspace/derrape-release/NOCHE_T3_integracion01_HECHO.md (el NOCHE_T3_HECHO.md anterior, de la rama `integracion-01`, renombrado con `git mv` para no pisarlo)

## Qué falta
- Una comparación de píxeles a-e que dé un % fiable (ver Bloqueos).
- Confirmar los fps en iPhone/Android (en `PENDIENTE.md`).

## Cómo comprobarlo
- `KARTS=4 npx tsx scripts/medir-escena.ts` (Laguna: 49 llamadas).
- Con `npm run dev -w @derrape/client` en marcha: `npx tsx scripts/medir-fps.ts http://localhost:5173 laguna-de-las-animas 4`.
- `npm test && npm run build && npm run lint`.

## Bloqueos
- **Capturas no deterministas.** Con el mismo código, dos ejecuciones de `capturas-release.ts` difieren en 3–12 % de píxeles (0,5–1,5 % con diferencia > 8/255), por el agua, los halos y la cámara. Antes-vs-después (código anterior regenerado vs nuevo) queda en 0,3–1,4 % (> 8/255): dentro de ese ruido. Probé congelar `performance.now` y `Math.random` (script ya revertido): rompe la cámara de la toma (sale del revés), así que no sirve.
- Las capturas de `docs/release-v1/capturas/` están desfasadas respecto al código actual (94–97 % de diferencia con una regeneración), por eso no valen como referencia. No las he regenerado ni commiteado.
- Por construcción el cambio no altera lo dibujado: las mismas instancias se reparten en menos mallas (solo cambia el descarte por frustum).

## Decisiones para Carlo
1. ¿Aceptas el cambio sin la prueba de ≤ 0,5 % exacta? Mi criterio: sí (49 llamadas, mismas instancias). Si no, hace falta un modo de captura determinista (reloj de animación y cámara fijos en `?foto=`); lo haría en otro turno.
2. Ganancia pequeña (−1 llamada, +1 880 triángulos). Para bajar más habría que fusionar farolillos/halos/vallas o recortar el terreno, y eso sí cambia el aspecto. En un móvil, el cuello suele ser el relleno (`pixelRatio`), no las llamadas.
3. He renombrado el `NOCHE_T3_HECHO.md` anterior en vez de sobrescribirlo; renómbralo de vuelta si prefieres.

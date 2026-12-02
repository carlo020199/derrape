ESTADO: COMPLETO

Rama `release1/pulido-02` (ya existía, con la de T1). No se han tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. El informe de la noche anterior con este nombre se ha movido a `docs/release-v1/NOCHE_T2_HECHO_noche01.md`.

## Qué se ha hecho
1. **C7 en b-recta con margen.** Con la cámara centrada actual, el punto de partida ya medía 8,09 % (el 9,96 % de T4 era de antes del cambio de cámara/toma). Aun así se probó el cambio barato: `asphaltGlow` 0,15 → 0,17 en `themes.ts` (solo Ánimas; el Desván sigue en 0,2). Resultado con el script oficial:

| Medida | Antes | Después |
|---|---|---|
| C7 b-recta, Lía + Hueso | 8,09 % | **7,78 %** |
| C7 b-recta, Calavera Chispas + Medianoche | 8,09 % | **7,78 %** |
| C7 d-laguna (ambos) | 9,33 % | 9,02 % |
| C3 d-laguna, Lía | 6,45 % | 6,44 % |
| C3 d-laguna, Calavera | 6,12 % | 6,12 % |

   C3 en d sigue ≥ 6 %. Cambio aceptado.
2. **Evidencia C1/C9 regenerada** en `docs/screenshots/release1/evidencia/` con las capturas nuevas; las anteriores están en `evidencia/antes-02/`. También se regeneraron las capturas de `docs/screenshots/release1/` (y `calavera-chispas/`). `scripts/evidencia-criterios.py` acepta ahora `EV_BASE` y `EV_OUT` (por defecto, las rutas de antes).
3. **`medidas.json`**: clave `noche02_t2`.
4. **Comprobaciones**: `npm test` 303/303, `npm run build`, `npm run lint` y el test del bot, en verde. Capturas: máx. 60 llamadas y 94 860 triángulos. `medir-escena`: 58 / 79 899 con 8 karts; 50 / 78 095 con 4.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/themes.ts
- /workspace/derrape-release/docs/screenshots/release1/evidencia/ (y `antes-02/`, `evidencia.json`)
- /workspace/derrape-release/docs/screenshots/release1/ (capturas y `metricas.json` nuevos)
- /workspace/derrape-release/scripts/evidencia-criterios.py
- /workspace/derrape-release/medidas.json (`noche02_t2`)

## Qué falta
- Fps reales en iPhone y Android: **pendiente de prueba en dispositivo**.

## Cómo comprobarlo
- `npm test && npm run build && npm run lint`; bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`.
- Con `npm run dev -w @derrape/client` en marcha: `npm run capturas -- http://localhost:5173 /tmp/x lia hueso` y leer `c7_regionPlanaMayorPctPantalla` de b y `c3_lagunaPct` de d en `/tmp/x/metricas.json`.

## Bloqueos
- Ninguno.

## Decisiones para Carlo
1. 0,17 deja la calzada algo más oscura que 0,15. Si prefieres la de antes, vuelve a 0,15: C7 en b sigue en 8,09 %, dentro del límite.
2. `a-salida`, `f-derrape` y `g-derrape-cerca` de Lía llegan a 60 llamadas, justo en el límite. Cualquier añadido a la escena lo rebasa.
3. La toma b tiene C3 = 5,9 % (Lía) y 5,56 % (Calavera). La guía solo lo exige en d, y ahí cumple.

ESTADO: PARCIAL


Motivo de PARCIAL: sin revisión de Hydrogen (503/429), sin fps medidos en dispositivo y tonos aplicados como luz aditiva con capas finas cerca de la cámara (no literal #3A3352/#2A2440 cada 2–3 m). La región plana (≤ 5,6 %), la toma b a −10°, los tests, el lint, el build y el bot sí cumplen.
Rama `release1/pulido-06` (encima de T1). No se tocó `main`, `/workspace/derrape-cc/repo` ni hubo merges. No se imprimió `GEMINI_API_KEY`.

## Qué se ha hecho
- **Asfalto en damero (shader, sin texturas ni triángulos extra)** en `apps/client/src/render/materials.ts` (`BANDAS`, `BANDAS_GLSL`), solo con `joints` (la calzada de la Laguna):
  - tramos de 2–3 m a lo largo (periodo de 5 m, frontera central con ±0,5 m de hash) × celdas de 2,5 m a lo ancho, que alternan un tono claro (≈ #3A3352) y uno oscuro (≈ #2A2440), borde de ~4 cm con antialias por `fwidth`;
  - se desvanece entre 45 y 80 m;
  - **dos capas finas solo cerca de la cámara**: damero de 1,25 m (fuera a 9–16 m) y de 0,4 m (fuera a 4–8 m). Sin ellas el asfalto bajo el kart seguía en regiones de 200+ px (tomas e, f, g).
  - Desviación respecto a lo pedido: el contraste se aplica como **luz emisiva aditiva**, no multiplicando el color. Multiplicar daba una diferencia de ~0,03 en luminancia y la métrica (σ absoluta < 0,03 por bloque de 64 px) no bajaba; los tonos renderizados no son literalmente los hex.
- **Toma b con giro −10°** (`foto: "80,-7,-10"` en `scripts/capturas-release.ts`; antes −18°).
- **Calavera Chispas** regenerada en `docs/screenshots/release1/calavera-chispas/`: región plana a 0,93 · 5,29 · 1,24 · 2,80 · 5,60 (e) · 3,11 (f) · 1,24 (g) % (máx. 5,6 %).
- **Base:** `release1/pulido-05` es ancestro de HEAD (verificado con `git merge-base`), con T1 debajo.
- **Hydrogen** (2 intentos, ambos 503/429) (`gemini -m gemini-4-hydrogen`, con `GEMINI_CLI_TRUST_WORKSPACE=true`): 503 y luego cuota diaria agotada. **No hay revisión de Hydrogen.** Revisión propia (Plan B, no es de Hydrogen) abajo.

## Medidas antes/después (Lía, región plana contigua mayor, bloques de 64 px, % de pantalla)
"Antes" = HEAD de pulido-06 con la toma b ya a −10° (en −18° daba 4,98 % en b).

| toma | antes | después |
|---|---|---|
| a-salida | 2,18 | 0,93 |
| b-recta-campanario | 5,29 | 5,29 |
| c-curva-valla | 2,18 | 1,24 |
| d-laguna | 5,29 | 2,80 |
| e-frontal | 10,58 | 2,18 |
| f-derrape | 7,47 | 3,11 |
| g-derrape-cerca | 19,91 | 1,24 |
| b-eje | 5,60 | 1,24 |
| d-eje | 1,87 | 1,24 |

Todas ≤ 5,3 % (objetivo ≤ 9 %). Bloques planos totales (σ < 0,03): a 12,5→4,2 · b 24,0→16,2 · c 8,3→4,2 · d 19,3→13,5.
- C2 (morado / casi negro) y C3 (agua) sin cambios: a 85,72→85,70 morado, b 79,88→79,88, c 72,34→72,34, d 84,93→84,93; agua idéntica (1,94 · 9,01 · 11,59 · 9,25).
- Presupuesto: sin cambios en geometría (solo shader). `npm run medir`, Laguna: **42 llamadas, 77 861 triángulos** (límite ≤ 90 / ≤ 110 000).
- Revisión propia a ojo (b, d, g): el damero se lee como losas/parches de asfalto; C1, C4–C6 y C8–C10 no cambian (mismas composición, cielo, agua, pilotos). Riesgo: cerca del kart el damero fino (0,4 m) es algo más «cuadriculado» que la referencia.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/materials.ts
- /workspace/derrape-release/scripts/capturas-release.ts
- /workspace/derrape-release/docs/screenshots/release1/ (capturas y `metricas.json` nuevas)
- /workspace/derrape-release/docs/screenshots/release1/antes-t2-06/ (capturas y métricas «antes»)
- /workspace/derrape-release/NOCHE_T2_HECHO.md

## Qué falta
- fps reales en iPhone/Android (pendiente de prueba en dispositivo). Coste añadido: unas decenas de ALU en el fragmento de la calzada, solo en el asfalto.

## Cómo comprobarlo
`npm run dev -w @derrape/client` y `VUELTA=0 npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia`; leer `c7_regionPlanaMayorPctPantalla` en `metricas.json`. `npm test` (378), `npm run lint`, `npm run build` y el bot «piloto automático» en verde.

## Bloqueos
- Hydrogen no disponible (503 / cuota diaria) en dos intentos: criterio no cumplible esta noche.
- fps en móvil: solo proxy (`renderer.info`, `npm run medir`, ms/fotograma por software); falta prueba en iPhone.

## Decisiones para Carlo
- ¿Te vale el damero fino cerca de la cámara (1,25 m y 0,4 m), que no es «cada 2–3 m» literal? Sin él, e/f/g no bajaban de 9 %. Si lo quitas, basta con borrar los dos bloques `fq`/`gq` de `BANDAS_GLSL`.
- ¿Prefieres que el contraste sea multiplicativo (fiel a los hex) aunque no baje la métrica?
- Confirmar en el iPhone que el patrón no centellea al moverse (hay antialias por `fwidth`).

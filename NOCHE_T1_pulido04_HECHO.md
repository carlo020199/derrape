ESTADO: COMPLETO

Rama `release1/pulido-04`, creada desde `origin/main` (8419c99, PR #36) tras `git fetch`. No se han tocado `main`, las ramas `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. El informe del turno anterior queda archivado como `NOCHE_T1_pulido03_HECHO.md`.

> **Aviso sobre Hydrogen:** respondió a la primera llamada (notas «antes»), pero la segunda (notas «después») dio `429 TerminalQuotaError` (cuota diaria agotada). Las notas «después» son **mías (Plan B)** y están rotuladas así. Todo lo demás del criterio de terminado está cumplido.

## Qué se ha hecho
1. **Capturas oficiales de `main` en modo fijo** (390×844 @2x, `&fijo=1`), a-g + selecciones + 3 tomas de vuelta de Lía, para Lía Brasas y Calavera Chispas. Las de partida (a-e y vuelta) están en `docs/screenshots/release1/antes-04/`.
2. **Nota C1–C10 de Hydrogen** (`gemini-4-hydrogen`, una llamada con respuesta) frente a `ejemplo1-3` y `DALI_direccion_arte.md`: `docs/release-v1/HYDROGEN_PULIDO04_T1.md`. Peores: **C7 2,5**, **C3 3**, **C4 3,5** (después C8 4, C9 5).
3. **Arreglos (3 commits, uno por criterio, con tests/lint en verde):**
   - **C4 Cielo** (`sky.ts`): las nubes eran hexágonos (`CircleGeometry` de 6 lados). Ahora 12 lados y 30 nubes en vez de 36 (para no subir triángulos): lóbulos redondos con borde claro. Se ven en toda la vuelta.
   - **C7 Relleno lateral** (`animasProps.ts`, `lapTreeSlots`): un par de árboles cada 21 m desde el metro 180, con la escala ajustada a la caída entre el asfalto y el suelo (en una partida real la cámara va centrada y la calzada elevada tapaba los árboles de siempre). Misma BatchedMesh, 0 llamadas nuevas. Test nuevo de cobertura por tramos de 100 m (`animasProps.test.ts`).
   - **C3 Laguna** (`animas.ts`): río lejano más ancho (`halfs`). `b` 5,95 → 6,43 % y `d` 6,49 → 7,56 % (Lía); Calavera 6,09 % y 7,23 %.
   - Probado y **descartado**: resplandor del río más fuerte (bajaba C3 a 4,99/5,41 %) y árboles cada 14 m (no se ve más y +4 000 triángulos).
4. **Capturas «después»** regeneradas desde el HEAD y guardadas en `docs/screenshots/release1/`; tabla antes/después en `docs/release-v1/PENDIENTE.md`; `medidas.json` (`pulido04_t1`).

## Números medidos
| | Valor | Límite |
|---|---|---|
| `npm run medir` Laguna, 8 karts | **54 llamadas / 79 761 triángulos** (antes 54 / 76 771) | ≤ 60 y ≤ 95 000 del encargo; duro 120 / 150 000 |
| Peor encuadre a-e (`renderer.info`, 4 karts) | **56 / 89 422** (`a-salida`, Lía; antes 56 / 86 432) | ≤ 60 y ≤ 95 000 |
| Calavera Chispas, peor a-e | 53 / 87 576 (`a-salida`) | idem |
| Tomas de vuelta (Lía) | 49–51 llamadas, 77 662–87 590 triángulos | — |
| Piloto + coche cerca / lejos | 9 516 (Lía+Hueso), 8 452 (Chispas+Medianoche) / 478, 550 | ≤ 10 000 / ≤ 1 500 |
| Peor circuito del juego | Viñedos 37 / 100 296 | ≤ 120 / 150 000 |
| C2 (a-e, los dos pilotos) | morado 82,2–94,1 %, casi negro 0,75–4,56 % | > 55 % / < 5 % |
| C3 laguna en `d` | 7,56 % (Lía), 7,23 % (Chispas) | ≥ 6 % |
| Verificación sobre el HEAD | `TEST_EXIT=0` (31 archivos, 309 tests), `BUILD_EXIT=0`, `LINT_EXIT=0`, bot `BOT_EXIT=0` (1 passed, 13 skipped) | — |

Notas (Hydrogen antes → mía después): C3 3 → 5, C4 3,5 → 6, C7 2,5 → 5; el resto sin cambios. Tabla completa en `PENDIENTE.md`.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/docs/screenshots/release1/ (Lía en la raíz; `calavera-chispas/` y copias `calavera-chispas-*`; `vuelta/`; `metricas.json`)
- /workspace/derrape-release/docs/screenshots/release1/antes-04/ (partida desde main)
- /workspace/derrape-release/docs/release-v1/HYDROGEN_PULIDO04_T1.md
- /workspace/derrape-release/docs/release-v1/PENDIENTE.md (sección «Pulido-04»)
- /workspace/derrape-release/medidas.json (`pulido04_t1`)
- /workspace/derrape-release/apps/client/src/render/sky.ts, animasProps.ts, animasProps.test.ts, animas.ts

## Qué falta
- **C3 en `a-salida` sigue en 0,55 %**: la laguna queda oculta tras la cresta de la calzada elevada desde la salida; arreglarlo exige tocar terreno/calzada.
- **C7 en la horquilla peraltada (`vuelta-55`)**: la calzada ocupa casi todo el lateral; la mejora es pequeña.
- La nota «después» de Hydrogen (cuota diaria): relanzarla de día con `/tmp/hyd3/prompt.txt` (comando en `HYDROGEN_PULIDO04_T1.md`; si `/tmp` se ha limpiado, el prompt está en el mismo documento descrito y las capturas en `docs/screenshots/release1/`).
- fps reales en iPhone/Android: pendiente de prueba en dispositivo.

## Cómo comprobarlo
`npm test && npm run build && npm run lint`; `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`; `npm run medir`; con `npm run dev -w @derrape/client` en marcha: `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia` (y `… docs/screenshots/release1/calavera-chispas calavera-chispas`). Comparar `docs/screenshots/release1/antes-04/` con las nuevas.

## Bloqueos
- Hydrogen 429 (cuota diaria) en la segunda llamada; resuelto con Plan B rotulado.
- El script `capturas-release.ts` escribe `a-salida.png` etc. sin prefijo de piloto: ejecutar los dos pilotos en la misma carpeta se pisa (me pasó una vez y repetí la de Lía; no afecta al resultado).

## Decisiones para Carlo
1. **Árboles grandes junto a la valla** (`c-curva-valla`): las copas de hasta 3,2× tapan parte del cielo y de los farolillos a la izquierda. Si prefieres menos, baja el tope en `lapTreeSlots` (`0.9, 3.2`).
2. **Más triángulos en tomas de vuelta** (hasta 87 590 con 4 karts, +8 700 en `vuelta-55` respecto a main, incluidas las nubes): dentro de presupuesto, pero a vigilar en iPhone viejo (metros 740 y 820–1 220).
3. **C3 desde la salida**: ¿bajar la cresta de terreno/calzada para que se vea la laguna en `a-salida`? Cambia el aspecto de toda la salida; no lo he hecho.
4. **Siguientes peores según Hydrogen**: C8 (flequillo «de visera», Hueso «plano», artefactos del outline) y C9 (dientes a @1x empastados).
5. Tamaño del repo: `docs/screenshots/release1` pesa ya > 335 MB con todos los `antes-*`; quizá convenga podar carpetas antiguas.

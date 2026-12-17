ESTADO: COMPLETO

Resultado según la regla del encargo: **HECHO con nota** (falta solo la prueba de fps en móvil real). `NOCHE_T4_HECHO.md` es el `NOCHE_Tn_HECHO.md` de esta tanda (n = 4).

(Cierre con la nota habitual: los fps reales en un iPhone/Android siguen **pendientes de prueba en dispositivo**; solo hay métricas proxy. Hydrogen respondió en la primera llamada, aunque el CLI registró un 503 interno que reintentó él solo.)

## Qué se ha hecho
1. **`scripts/medir-escena.ts` mide el peor caso real.** Con `TOMAS=1 npm run medir` ahora incluye, además de a–d y vuelta, los encuadres de **f-derrape** (cámara de persecución girada `driftOrbit` 13° como `ChaseCamera` con `driftCamDir`) y **g-derrape-cerca** (`vista=k,5.2,2.2,180`), siempre con **8 karts** (Lía+Hueso en cabeza; los otros 7 delante y detrás del líder, se cuenta el peor). Árboles de orilla y montículos ya entran porque van en `decorate`. Escribe `peorToma`, `peorLlamadas` y el `margen` frente a 60 llamadas / 95 000 triángulos. Un `DEPURAR` no queda en el código.
2. **Primera medición honesta (antes):** g con 8 karts = **93 215** triángulos (otros detrás) / 91 891 (delante) → margen **1,9 %** (< 5 %). f = 88 579; llamadas máx. 55.
3. **Reducción sin cambio visible, 0 llamadas nuevas:** `cuerda-vallas` (3 408 tri) y `linea-espectro` (2 512 tri) eran mallas de toda la vuelta con esfera de límites enorme, así que se pagaban enteras en cada fotograma. Nuevo `apps/client/src/render/recorteCeldas.ts` (`recortarPorCeldas`): parte la malla en celdas de triángulos consecutivos, y antes de dibujar solo escribe en el índice las que tocan el frustum (misma idea que `cullInstances` de los árboles). Misma malla, material y llamada. Los árboles no necesitaron LOD (ya son de 6×4 segmentos y están recortados por instancia); los pilotos lejanos ya usan el modelo barato.
4. Test nuevo `recorteCeldas.test.ts` (4 casos: recorte, orden de índices, nada a la vista, malla ya indexada).
5. `medidas.json`: entrada `t4_c10_peor_caso` con antes/después por toma.

### Medidas antes → después (`npm run medir`, 8 karts, sin WebGL)
| Toma | Llamadas | Triángulos antes | Triángulos después |
|---|---:|---:|---:|
| a-salida | 53 | 87 563 | 82 579 |
| b-recta-campanario | 46 | 76 701 | 71 429 |
| c-curva-valla | 45 | 75 915 | 70 699 |
| d-laguna | 45 | 73 467 | 67 995 |
| vuelta-25 | 47 | 86 803 | 81 795 |
| f-derrape (otros delante) | 55 | 88 579 | 83 563 |
| f-derrape (otros detrás) | 46 | 83 937 | 78 921 |
| g-derrape-cerca (otros delante) | 54 | 91 891 | 86 939 |
| g-derrape-cerca (otros detrás) | 49 | 93 215 | **88 263** (pico) |

Pico en triángulos: **88 263** → margen **7,1 %** sobre 95 000 (tope con 5 %: 90 250). Pico en llamadas: **55** → margen **8,3 %** sobre 60 (tope con 5 %: 57). Cumple los dos con ≥ 5 %.

### Última tanda de capturas (`docs/screenshots/release1/metricas.json`, 2026-12-17T00:50Z, 1 kart, `renderer.info`) frente a la anterior (T3, 00:39Z, copia en `antes-t4/metricas.json`)
- **C7 (región plana mayor, %) idéntico en las 13 tomas** (p. ej. b 5,29 → 5,29; g 4,98 → 4,98): no empeora.
- Llamadas idénticas; triángulos −1 900 a −2 300 por toma (f 92 592 → 90 656; g 93 674 → 91 802).
- Diferencia de píxeles con las capturas anteriores: ≤ 0,08 % de la imagen (ruido de animación), sin cambios visibles.
- Hydrogen (una revisión, `docs/release-v1/HYDROGEN_T4_C10.md`): línea Espectro y cuerda continuas, sin cortes ni huecos en a, f y g.
- Tests (389 + 4 nuevos en verde), `npm run build`, `npm run lint` y el test del bot en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/recorteCeldas.ts
- /workspace/derrape-release/apps/client/src/render/recorteCeldas.test.ts
- /workspace/derrape-release/apps/client/src/render/animasProps.ts (cuerda recortada)
- /workspace/derrape-release/apps/client/src/render/trackMesh.ts (línea Espectro recortada)
- /workspace/derrape-release/scripts/medir-escena.ts
- /workspace/derrape-release/medidas.json (`t4_c10_peor_caso`)
- /workspace/derrape-release/docs/screenshots/release1/ (capturas + `metricas.json` nuevos), `antes-t4/metricas.json`
- /workspace/derrape-release/docs/release-v1/HYDROGEN_T4_C10.md
- /workspace/derrape-release/NOCHE_T4_HECHO.md

## Qué falta
- Prueba de fps en iPhone y Android reales (solo la puede hacer Carlo). Proxy: 0 llamadas nuevas, −5 000 triángulos en el peor caso, y menos vértices que procesar.

## Cómo comprobarlo
- `TOMAS=1 npm run medir` (mira `peorToma`, `peorLlamadas`, `margen`).
- `npm test`, `npm run lint`, `npm run build`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`.
- Capturas: `npm run dev -w @derrape/client` y `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia hueso`.

## Bloqueos
Ninguno.

## Decisiones para Carlo
- El peor caso de g «otros detrás» pone karts pegados a la cámara; es poco realista (en g no hay otros karts), pero lo dejé como cota conservadora. Si lo prefieres, se quita y el pico pasa a 86 939 (g delante).
- Aviso de Dalí: sus 94 090/93 844 eran de 1 kart en una tanda anterior; en la última tanda T3 eran 92 592/93 674 y ahora 90 656/91 802 (1 kart, `renderer.info`).
- Queda margen en el kart de cerca (≈ 14 000 tri con contorno): si quieres más holgura habría que tocar el contorno de los pilotos, que cambia el aspecto y no lo he hecho.

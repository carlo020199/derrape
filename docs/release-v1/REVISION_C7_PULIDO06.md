# Revisión C7 · pulido-06 (10/12/2026)

**Hydrogen:** no disponible. `gemini -m gemini-4-hydrogen` con las 4 capturas, `ejemplo1` y `DALI_direccion_arte.md` dio 503 (seis reintentos) y, en la segunda llamada, 429. Aquí va solo **mi medición** (script `scripts/capturas-release.ts`, bloques de 64 px = 32 px CSS a @2x, σ de luminancia < 0,03, región plana contigua mayor fuera del 40 % superior).

| Toma | Región plana mayor (antes → después) | Árboles Ánima en el 15 % derecho, 40–60 % de alto (antes → después) | Agua en esa banda |
|---|---|---|---|
| a-salida | 9,02 → **2,18 %** | 0 → **3** | 21,8 → 18,1 % |
| b-recta-campanario | 15,24 → **4,04 %** | 0 → **3** (+3 en el 15 % izquierdo, antes 0) | 92,3 → 62,5 % |
| d-laguna | 14,93 → **5,29 %** | 0 → **3** | 99,0 → 70,7 % |
| f-derrape | 24,27 → **7,47 %** | 1 → **6** | 27,5 → 25,3 % |
| c-curva-valla (no pedida) | 7,16 → 2,18 % | | |
| e-frontal (no pedida) | 13,38 → **10,58 %** (sigue > 10 %) | | |

Los árboles se cuentan proyectando el eje de cada árbol de la `BatchedMesh` con la cámara del último fotograma (no descuenta oclusiones; las capturas se miran además a ojo). Calavera Chispas da lo mismo ±0,7 (a 1,56 · b 4,04 · d 5,29 · f 6,84).

**Lectura de C7:** Pasa en a, b, d y f: los dos laterales llevan árboles, y ninguna región plana pasa del 10 %. Reservas: (1) la calzada de la Laguna ahora tiene juntas de losa visibles (rejilla morada oscura); es el precio de bajar la región plana de la calzada cercana. (2) `e-frontal` (toma de C9) sigue en 10,6 %. (3) Los árboles de b a la izquierda están lejos (orilla opuesta tras la curva): la calzada ocupa todo el lado izquierdo bajo el horizonte.

Capturas: `docs/screenshots/release1/` (nuevas) y `docs/screenshots/release1/antes-06/` (estado de pulido-05 con la misma métrica).

ESTADO: COMPLETO

## Qué se ha hecho
- Rama `laguna/agua-30` desde `origin/laguna/dali-30-b` (existía; anotado). No se tocó main, `laguna/c3-terraplen`, `desvan/*` ni los stashes. El `NOCHE_T3_HECHO.md` anterior se movió a `docs/release-v1/NOCHE_T3_HECHO_previo.md`.
- (1) Cuenca hundida en el heightmap (`lagoonProfile` en `animas.ts`): el fondo baja hasta ~4,2 m bajo el agua hacia el centro. Antes el terreno de alrededor estaba por debajo del nivel del agua (el óvalo era un plano flotando); ahora hay meseta de orilla que se funde con el terreno a 12–34 m.
- (2) Malla del agua recortada por el terreno (`lagoonWaterGeometry`): rejilla con los mismos vértices y diagonal que el terreno, con la profundidad (nivel − terreno) por vértice; el fragment descarta profundidad < 0. La orilla es la intersección real y sigue la cuenca. Más espuma en la línea de contacto.
- (3) El borde de tierra queda 0,45–1,3 m POR ENCIMA del agua, con margen irregular (ruido) y contorno de orilla desplazado ±3,5 m.
- (4) Ondulación en vertex shader: dos senos, amplitud máx. 2,5 cm.
- (5) Degradado por profundidad: #1FA896 en la orilla → #7FFFE0 a 4 m.
- Pista, trazado y física intactos (test: el asfalto de la zona del salto está ≥1,5 m sobre el agua; el test existente de que el terreno no cruza la calzada sigue verde).
- Tests nuevos en `animas.test.ts` (2). `npm test` 298/298, `npm run build`, `npm run lint` y bot en verde.

## Cifras (`medidas.json` → `dali30_t3`)
- `KARTS=4 npm run medir`, Laguna: 52 llamadas / 81 037 triángulos → **53 / 84 535** (límite ≤60 / ≤95 000). Agua: 368 → ~3 300 triángulos, sigue siendo 1 llamada.
- Capturas 390×844 (renderer.info por software, pendiente de prueba en dispositivo), d-laguna: Lía 54 / 84 810; Calavera 51 / 82 960.
- C7 región plana mayor (% pantalla) Lía a/b/c/d/e: 23,95 / 32,98 / 30,18 / 18,98 / 32,04 (igual que en T2); Calavera: 23,02 / 31,73 / 28,93 / 17,11 / 31,11. C3 laguna visible en d: 5,15 → 3,93 % (Lía), porque la tierra ahora tapa parte del agua.
- Nota: las capturas a/b/c superan 95 000 triángulos porque llevan 8 karts y toda la parrilla en pantalla; el criterio de 4 karts es el de `medir`.

## Veredicto de Hydrogen
Ver `docs/release-v1/HYDROGEN_AGUA30_T3.md`. Llamada 1: mejora clara, el agua ya no parece plano, pero faltaba espuma de contacto y el centro quema. Llamada 2: 429 (cuota diaria). La revisión final es **Plan B: lista de Claude (NO es de Hydrogen)**.

## Criterios de Dalí (leído `DALI_direccion_arte.md`, C1–C10) y comprobaciones
- Agua según Dalí: centro #7FFFE0, orilla #1FA896, espuma de orilla. Es exactamente lo pedido; el «centro quemado» es opinión de Hydrogen y está como decisión para Carlo.
- **C3 (laguna ≥ 6 % de píxeles): no se cumple, ni antes ni ahora.** d-laguna Lía bajó de 5,15 % a 3,93 % (Calavera 4,78 → 3,59 %) porque la tierra de la orilla tapa agua. Probé ensanchar la laguna (rx 62→70, rz 72→78): empeora (2,85 %), porque el encuadre lo limitan terreno, árboles y vallas, no el tamaño del agua; revertido. Es un asunto de cámara/composición fuera del encargo. Propuesta: ensanchar la laguna o bajar el nivel de las vallas del encuadre.
- **C7 (región plana > 10 %)**: sin cambio frente a T2 (la métrica oficial marca el asfalto liso; el agua y el terreno no son esas regiones). No se afirma mejora.
- C10: 53 llamadas / 84 535 triángulos con 4 karts; `medir` con 8 karts no se repitió tras el cambio.
- Verificado: `main`, `laguna/c3-terraplen` y `desvan/pulido-28/29/30` conservan sus SHA (f9d0434, 444a740, 0cd35a9, 4cafc5f, a537e8c); la pila de stashes sigue con 1 entrada que no es mía; el diff de la rama no toca `packages/` ni la pista.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/NOCHE_T3_HECHO.md
- /workspace/derrape-release/docs/release-v1/HYDROGEN_AGUA30_T3.md
- /workspace/derrape-release/docs/release-v1/NOCHE_T3_HECHO_previo.md
- /workspace/derrape-release/docs/screenshots/release1/ (nuevas) y /workspace/derrape-release/docs/screenshots/release1/antes-30c/ (anteriores)
- /workspace/derrape-release/medidas.json
- Código: apps/client/src/render/animas.ts, animas.test.ts

## Qué falta
- Prueba en iPhone real (fps y aspecto): pendiente de Carlo.
- La orilla se ve poligonal a ~7,6 m de segmento porque comparte rejilla con el terreno (100×100). Afinar exigiría más triángulos de terreno.

## Cómo comprobarlo
- `npm test`, `npm run build`, `npm run lint`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`, `KARTS=4 npm run medir`.
- Capturas: `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia`; comparar `d-laguna.png` con `antes-30c/d-laguna.png`.

## Bloqueos
- Hydrogen 429 en la 2.ª llamada (cuota diaria). Sin otros bloqueos.
- `pkill -f vite` mata la shell del agente (sin consecuencias, ya avisado en T1).

## Decisiones para Carlo
- El centro #7FFFE0 es el pedido, pero Hydrogen lo ve «quemado»; si quieres, lo bajo a ~#5FEFCB o lo alcanzo a más profundidad.
- Orilla más fina (celdas de 3,8 m solo cerca de la laguna) a cambio de ~+6 000 triángulos de terreno.
- El terreno junto a la laguna ahora sube a una meseta baja en vez de caer en talud; si prefieres el talud de antes, es un cambio de una línea en `terrainHeightField`.

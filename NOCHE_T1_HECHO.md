ESTADO: PARCIAL

**Motivo de PARCIAL:** el encargo exige a la vez suavizar el damero y que C7 «no pueda empeorar»; con el damero al 50 % C7 sube en 12 de 13 tomas (máx. 5,91 %, bajo el tope del 10 % y bajo el 8 % que activa el 65 %). Cumple los umbrales numéricos (b y g ≤ 7 %) pero no «sin empeorar». Hace falta que Carlo decida (decisión 1). Además faltan Hydrogen (429) y fps en móvil real.

**Prueba del 65 % (hecha):** con `BANDAS.luz` 0,0065 C7 no mejora: mismas cifras o peores (c 5,29; e-frontal 4,04; e2 2,18; resto igual). La subida viene sobre todo de las juntas (1 px, más claras, desvanecidas desde 25 m) y no del damero, así que subir el contraste del damero no la corrige. Se deja el 50 %. Para recuperar C7 habría que ceder en las juntas (decisión 1).

**Aislamiento de la causa (medido):** con damero original (0,01) y juntas originales de 1,5 px/40 m (solo vetas con tono variable + color de junta intermedio) C7 ya sube (a 3,73; c 3,42; g 5,91; vuelta-25 5,91). Con el damero al 50 % y juntas originales: a 4,36, c 3,42. Es decir, el tono variable de las vetas y el color más claro de las juntas bastan para subir C7; no hay combinación de lo pedido que lo deje igual. Queda el código commiteado según el encargo (50 %, 1 px, 25 m).

## Qué se ha hecho
Asfalto más suave en `apps/client/src/render/materials.ts`, sin tocar `VETAS.luz` (0,9) ni el ancho de vetas (0,15–0,45 m, siguen la tangente):
1. Cuadrícula: contraste al 50 % (`BANDAS.luz` 0,01 → 0,005; equivale a mezclar cada tono un 50 % hacia #3A3352).
2. Juntas: 1 px (antes 1,5), color #322C48 (punto medio entre #2A2440 y #3A3352), desvanecidas desde 25 m (antes 40), hasta 65 m igual.
3. Vetas: tono por veta entre 60 % y 100 % de la amplitud (hash 1D por columna); la amplitud máxima no baja.
Verde: `npm test` (389), `npm run lint`, `npm run build`, test del bot. Solo cambia el shader: llamadas y triángulos iguales (44–54 llamadas, 59–92 k triángulos por toma, dentro de 60 / 95 000).

## C7 (región plana mayor, % de pantalla; antes → después)
| toma | antes | después |
|---|---|---|
| a-salida | 0.62 | 4.36 |
| b-recta-campanario | 5.29 | 5.29 |
| c-curva-valla | 0.62 | 4.98 |
| d-laguna | 0.93 | 2.8 |
| e-frontal | 1.87 | 2.18 |
| e2-frontal-derrape | 1.56 | 1.56 |
| f-derrape | 0.62 | 4.04 |
| g-derrape-cerca | 4.98 | 5.6 |
| b-eje | 0.93 | 3.42 |
| d-eje | 1.24 | 3.42 |
| vuelta-25 | 2.18 | 5.91 |
| vuelta-55 | 1.24 | 4.36 |
| vuelta-82 | 0.93 | 5.6 |

Todas ≤ 5,91 % (ninguna pasa del 8 %, así que la cuadrícula se queda al 50 %). b queda en 5,29 y g pasa de 4,98 a 5,60, ambas ≤ 7 %. Por qué suben varias: el damero y las juntas rompían la calzada en bloques; con menos contraste hay más región plana (a 0,62→4,36; c 0,62→4,98; vuelta-82 0,93→5,6). Es la contrapartida directa de lo pedido y «C7 no puede empeorar» choca con ello; lo marco para Carlo.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/materials.ts
- /workspace/derrape-release/docs/screenshots/release1/ (capturas y metricas.json nuevos)
- /workspace/derrape-release/docs/screenshots/release1/antes-09b-T1/ (anteriores)
- /workspace/derrape-release/NOCHE_T1_HECHO_pulido08_previo.md

## Qué falta
- Prueba de fps en iPhone/Android reales (pendiente de prueba en dispositivo).
- Revisión Hydrogen no hecha: 429 por cuota diaria gratuita agotada (reintento en ~9 h, no tiene sentido reintentar). Se usa mi medición y mirar la captura g.

## Cómo comprobarlo
`npm test && npm run lint && npm run build`; `npm run dev -w @derrape/client` y `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia hueso`; comparar con antes-09b-T1/.

## Bloqueos
Ninguno (Hydrogen sin cuota).

## Decisiones para Carlo
1. C7 sube en varias tomas (máx. 5,91 %) por el damero más suave: ¿lo aceptas o prefieres el 65 % de contraste?
2. Hay cambios sin commitear de otra tarea (agua C3: animas.ts, animasProps.ts); no van en este commit.
3. El color de las juntas es aproximado (valores tuneados escalados por canal); no he medido el píxel final.

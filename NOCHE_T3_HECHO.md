ESTADO: PARCIAL

Rama `release1/pulido-06`. No se tocó `main`, `/workspace/derrape-cc/repo` ni hubo push a main. `GEMINI_API_KEY` no se imprimió. La nota T3 anterior pasa a `NOCHE_T3_pulido05_final_HECHO.md`.

## Qué se ha hecho
- **Agua** (`animas.ts`): la malla del agua lleva un atributo `aEdge` (0 en la orilla, 1 a mitad del ancho local; la calzada y el arcén cuentan como tierra). El shader pinta #1FA896 en la orilla, #3FF2C8 entre medias y #7FFFE0 solo en el centro, con una onda toon dentro del centro. La espuma es una línea de 2,5 px de pantalla (`fwidth`). Sin llamadas ni triángulos nuevos.
- **C9 cabeza** (`kartModel.ts`): giro hacia la cámara 3/4 de 11° en recta y 22,5° en derrape (suavizado por |giro|), para los dos pilotos (comparten código). Sustituye al antiguo `steer*0.4`.
- **C9 temporizador** (`style.css`): fondo #1E1830 al 70 % detrás de `#race-time`.
- Cámara 3/4 y postes sin tocar.
- Capturas 390×844 de Lía y Calavera regeneradas.
- Verde: `npm test` (378), `npm run lint`, `npm run build` y el bot «piloto automático».

## Medidas
- Reparto del agua (clasificación por color; orilla / medio / centro, % del agua visible). Antes: todo #3FF2C8. Después, con bandas en píxeles de pantalla desde la orilla (16 px y 80 px, `px = s / fwidth(s)`, independientes de la perspectiva): **d-laguna 10,5 / 58 / 31 (cumple)** · **b-recta 0,5 / 66 / 34 (centro cumple; orilla oculta tras el bordillo)** · c-curva 41 / 46 / 13 · b-eje 8 / 86 / 6 · d-eje 31 / 63 / 6 · f-derrape 5,5 / 92 / 3. Cumple en 1-2 de 6 tomas.
- C7 (región plana mayor, Lía): a 0,93 · b 5,29 · c 1,24 · d 1,87 · f 3,11 · b-eje 1,24 · d-eje 1,24 · vuelta 0,93-1,56 %. Todas ≤ 10 % (antes en pulido-05: b 15,2, d 14,9, f 24,3). Calavera: máx 5,6 % (e-frontal).
- Escena: llamadas y triángulos iguales que antes (a-salida 51 / 89 606; Calavera 48 / 87 760). Laguna ≤ 93 133 triángulos según `medir-escena`, igual que en pulido-05.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animas.ts
- /workspace/derrape-release/apps/client/src/render/kartModel.ts
- /workspace/derrape-release/apps/client/src/style.css
- /workspace/derrape-release/docs/screenshots/release1/ (y `calavera-chispas/`, con `metricas.json`)
- /workspace/derrape-release/NOCHE_T3_HECHO.md y NOCHE_T3_pulido05_final_HECHO.md

## Qué falta
- **Reparto del agua solo cumple en d-laguna y, para el centro, en b-recta.** En el resto hay poca agua visible (franjas de pocos píxeles) o la orilla queda tras el bordillo. Hace falta un valor de bandas por toma o más agua visible en el eje (ver `PENDIENTE.md`). Bandas en `uBandPx` de `animas.ts`.
- Pruebas de fps en iPhone/Android: pendiente de prueba en dispositivo.
- **Revisión de Hydrogen: intentada y no obtenida.** `gemini -m gemini-4-hydrogen` (con `GEMINI_CLI_TRUST_WORKSPACE=true`, capturas en `/tmp/hyd6/`) dio 503 y después 429: cuota diaria del plan gratuito agotada (20 peticiones/día; reintento en ~15 h). No se usó ningún servicio de pago. Queda sin contrastar; hay que repetirla con cuota.
- Probé también la distancia exacta al arcén: empeoró d-laguna y lo revertí.
- Espuma: 2,5 px por construcción (`fwidth`). En d-laguna solo 18 de 204 tramos de #7FFFE0 por fila miden 1-4 px, el resto son el centro; la medida por color no aísla la línea de espuma (antialiasing y niebla).
- `medidas.json` no se actualizó (no cambian llamadas ni triángulos).

## Cómo comprobarlo
`npm test`, `npm run lint`, `npm run build`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`, `BARRIDO=laguna-de-las-animas KARTS=8 DESDE=20 npx tsx scripts/medir-escena.ts`, y con `npm run dev -w @derrape/client` en marcha: `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia`.

## Bloqueos
La sesión se cortó una vez y el servidor de desarrollo murió. Las capturas intermedias salieron viejas y se repitieron. Las capturas finales son nuevas.

## Decisiones para Carlo
- ¿Subo la resolución de la malla del agua (más triángulos, hoy sobra margen) para cumplir 8-10 % / 30-40 % de forma exacta?
- Propuesta (no aplicada): postes ×1,3 y cámara 3/4 tal como está.
- 11° / 22,5° se aplican a todos los pilotos, no solo a Lía y Calavera. ¿Lo limito a esos dos?
- En derrape la cabeza gira siempre hacia la cámara, no hacia la curva. ¿Prefieres que mire hacia dentro de la curva?

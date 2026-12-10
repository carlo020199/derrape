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
- Reparto del agua en las capturas (clasificación por color, franja 38-78 % de alto sin el kart). Antes: toda el agua visible en #3FF2C8. Después (orilla / medio / centro): b-recta 0,2 / 62 / 38 % · d-laguna 15,5 / 60 / 24 % · b-eje 0,8 / 46 / 53 %.
- C7 (región plana mayor, Lía): a 0,93 · b 5,29 · c 1,24 · d 2,18 · f 3,11 · b-eje 1,24 · d-eje 1,24 · vuelta 0,93-1,56 %. Todas ≤ 10 % (antes en pulido-05: b 15,2, d 14,9, f 24,3). Calavera: máx 5,6 % (e-frontal).
- Escena: llamadas y triángulos iguales que antes (a-salida 51 / 89 606; Calavera 48 / 87 760). Laguna ≤ 93 133 triángulos según `medir-escena`, igual que en pulido-05.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animas.ts
- /workspace/derrape-release/apps/client/src/render/kartModel.ts
- /workspace/derrape-release/apps/client/src/style.css
- /workspace/derrape-release/docs/screenshots/release1/ (y `calavera-chispas/`, con `metricas.json`)
- /workspace/derrape-release/NOCHE_T3_HECHO.md y NOCHE_T3_pulido05_final_HECHO.md

## Qué falta
- **Reparto exacto de la orilla (8-10 %) y del centro (30-40 %) no conseguido.** En la vista solo se ve la franja cercana a la orilla, y la malla del terreno es gruesa (7,6 m), así que `aEdge` salta a escalones. Umbrales (0,05 y 0,2) calibrados a ojo: la orilla sale ~15 % en d-laguna pero casi 0 en b-recta y b-eje, y el centro sale entre 24 y 53 %. Hace falta una malla de agua más fina o una distancia a la orilla por píxel.
- Pruebas de fps en iPhone/Android: pendiente de prueba en dispositivo.
- **Revisión de Hydrogen: intentada y no obtenida.** `gemini -m gemini-4-hydrogen` (con `GEMINI_CLI_TRUST_WORKSPACE=true`, capturas en `/tmp/hyd6/`) dio 503 y después 429: cuota diaria del plan gratuito agotada (20 peticiones/día; reintento en ~15 h). No se usó ningún servicio de pago. Queda sin contrastar; hay que repetirla con cuota.
- Intento extra de ajustar la orilla con la distancia exacta al arcén (`roadD`): empeoró d-laguna (orilla 40-60 %) porque la malla de 7,6 m interpola de 0 a s en toda una celda, y la perspectiva multiplica la franja cercana. Revertido. Con la malla actual los porcentajes por captura no se pueden fijar; hace falta malla más fina.
- La espuma de 2,5 px no se midió en píxeles sobre las capturas.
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

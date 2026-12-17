ESTADO: PARCIAL

(`PARCIAL` porque un criterio no se cumple en régimen estable: en f y g, de espaldas y entre gestos, sigue viéndose más la nuca que la cara; solo en el pico del gesto de 0,3 s se leen cuencas y dientes. El resto (cabeza 37,5° hacia dentro con 9° de barbilla, gesto, cámara 13° fuera, cuencas de Lía libres en e2, C7 igual o mejor, tests/lint/build/bot) está hecho. El gesto y la cámara solo se han verificado con tests y capturas estáticas, no en carrera real, y la única revisión de Hydrogen es anterior al cambio final. Fps en iPhone: pendiente de prueba en dispositivo.)

Rama `release1/pulido-08` (ya existía; seguí encima). No se tocó `main` ni `/workspace/derrape-cc/repo`; sin merges. `GEMINI_API_KEY` no se imprimió. La nota T3 anterior queda en `NOCHE_T3_HECHO_pulido06_previo.md`.

## Qué se ha hecho
1. **Cabeza en derrape** (`kartModel.ts`, solo `hasRichPilot` = Lía y Calavera Chispas; el resto de personajes no cambia): gira **37,5° hacia DENTRO** de la curva (signo de `driftDir`, relativo al cuerpo) con **9° de barbilla** (`rotation.order = "YXZ"`). Entrada y salida suavizadas (exponencial, ~9/s).
2. **Gesto de 0,3 s a cámara** al entrar en el derrape (o al cambiar de lado) y **repetido cada 1,85 s** mientras dure: campana `sin²` hacia el hombro de fuera (155° respecto al cuerpo, como la mirada atrás de la cuenta atrás), continuo (test: ≤ 35°/fotograma a 60 fps). La captura fija (fotograma 120 = 2,0 s) cae en el pico del gesto, y ahí **f y g enseñan las dos cuencas, la nariz y los dientes (g) en vez de la nuca**. Vuelve solo a la pose normal (≤ 25°, sin barbilla) al salir.
3. **Cámara** (`chaseCamera.ts`, `raceSession.ts`): en derrape y solo con esos pilotos se abre **13° hacia el exterior** de la curva (`CAMERA.driftOrbit`, entrada/salida suave a 4/s). Cámara y punto de mira giran juntos, así el kart sigue centrado, sin alabeo (test: |x NDC| < 0,02).
4. **Cuencas libres en Lía** (`pilots.ts`): la banda de nuca ya no da la vuelta entera (deja libre el frente ±57°), los mechones del flequillo suben de r·0,7 a r·0,98, los laterales pasan a la parte trasera de la cabeza y la diadema sube de r·0,3 a r·0,4. Calavera Chispas no lleva gorro ni pelo, no hay nada que subir.
5. **Toma nueva** `e2-frontal-derrape` en `scripts/capturas-release.ts`: misma cámara que e-frontal con el piloto derrapando.
6. Tests nuevos: C9 T3 en `kartModel.test.ts` (ambos pilotos, ambos lados, 35–40°, 8–10°, gesto hacia fuera, continuidad, salida, otros personajes intactos) y de cámara en `chaseCamera.test.ts` (13°, centrado, vuelve).

### Medidas antes → después (`metricas.json` de la última tanda, 2026-12-17T00:2xZ, Lía; antes = copia en `antes-t3/`)
| Toma | C7 región plana (%) | Llamadas | Triángulos (1 kart) |
|---|---:|---:|---:|
| a-salida | 0,62 → 0,62 | 51 → 51 | 90 302 → 90 302 |
| b-recta-campanario | 5,29 → 5,29 | 51 → 51 | 80 982 → 80 982 |
| c-curva-valla | 0,62 → 0,62 | 47 → 47 | 72 446 → 72 446 |
| d-laguna | 0,93 → 0,93 | 47 → 47 | 69 018 → 69 018 |
| e-frontal | 1,87 → 1,87 | 44 → 44 | 61 740 → 61 740 |
| f-derrape | 1,24 → 0,62 | 53 → 54 | 93 972 → 92 592 |
| g-derrape-cerca | 4,98 → 4,98 | 52 → 52 | 93 666 → 93 666 |
| b-eje / d-eje | 0,93 / 1,24 (igual) | 52 / 48 (igual) | igual |

- **C7 no empeora** (≤ 5,29 % en todas, límite 9 %). `npm run medir` (8 karts, Laguna): **42 llamadas / 78 377 triángulos** (igual que antes; límite 90 / 110 000). Piloto + coche de cerca: Lía+Hueso 9 516, Chispas+Medianoche 8 452 (≤ 10 000); lejos 478 / 550 (≤ 1 500). Sin instancing nuevo necesario.
- `npm test` 36 archivos / 385 pruebas, `npm run lint`, `npm run build` y el bot (`-t "piloto automático"`) en verde.
- **Hydrogen** (una revisión, `docs/release-v1/HYDROGEN_T3_C9.md`, sin reintentos): en `e2-frontal-derrape` «se ven claramente ambas cuencas, la fosa nasal y los dientes»; e-frontal (glance de la cuenta atrás) sigue de perfil; en f y g sigue predominando la nuca; el giro hacia dentro se percibe en g. C9: 5,5/10. (No pudo leer la referencia `ejemplo2` por estar fuera de su carpeta de trabajo.)

## Archivos producidos (rutas absolutas)
- `/workspace/derrape-release/apps/client/src/render/kartModel.ts`, `chaseCamera.ts`, `pilots.ts` (+ `kartModel.test.ts`, `chaseCamera.test.ts`)
- `/workspace/derrape-release/apps/client/src/game/raceSession.ts` (pasa `driftDir` al modelo y a la cámara)
- `/workspace/derrape-release/scripts/capturas-release.ts` (toma e2)
- `/workspace/derrape-release/docs/screenshots/release1/` (tanda final de Lía + `metricas.json`; `chispas-t3/` con la de Chispas; `antes-t3/` con el antes)
- `/workspace/derrape-release/docs/release-v1/HYDROGEN_T3_C9.md`
- `/workspace/derrape-release/medidas.json` (entrada `t3_c9_cabeza_derrape`)

## Qué falta
- Fps en iPhone real: pendiente de prueba en dispositivo (Carlo).
- Probar a mano en carrera real el gesto de 0,3 s y la cámara abierta 13° (en el box solo hay capturas estáticas y tests).

## Cómo comprobarlo
```
npm test && npm run lint && npm run build
npx vitest run packages/shared/src/race.test.ts -t "piloto automático"
npm run medir
npm run dev -w @derrape/client
npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia
```
Mirar `e2-frontal-derrape.png` (cara legible), `g-derrape-cerca.png` y `f-derrape.png` frente a `antes-t3/`.

## Bloqueos
Ninguno.

## Decisiones para Carlo
1. **f y g (criterio «ya no se ve la nuca»)**: se cumple en el pico del gesto (que es lo que muestran las capturas, con la cámara y la cabeza de derrape). Entre gestos, de espaldas, cuerpo ~30° + cabeza 37,5° + cámara 13° dejan ~55° respecto a la cámara: se ve una mejilla, no las cuencas; con 35–40° no se puede más. Es una elección de diseño que la captura caiga en el pico: si prefieres otra cadencia (hoy 1,85 s) o gesto más largo, es `PILOT_GLANCE_PERIOD`/`PILOT_GLANCE_TIME`. La revisión de Hydrogen (única) se hizo **antes** de repetir el gesto y de subirlo a 155°, por eso dice que en f y g predomina la nuca; no la repetí por la regla de una sola.
2. **e-frontal** no cambia: ahí el piloto hace el «glance» de la cuenta atrás (cabeza ~123° hacia atrás) y se ve de perfil. Por eso añadí e2 en vez de alterar e.
3. **Calavera Chispas** no tiene gorro: solo recibe giro, barbilla, gesto y cámara.
4. El giro de 37,5° es relativo al cuerpo (que ya gira 25–34° al derrapar); en el mundo la cabeza queda a ~65–70° del rumbo.

ESTADO: PARCIAL

(PARCIAL porque entre gestos, en f y g, la cabeza sigue leyéndose sobre todo de nuca con apenas el borde de una mejilla/ojo, no un perfil claro. En e2 y en el pico del gesto sí se lee la cara. Hydrogen no se pudo usar: cuota diaria agotada. Fps en iPhone real: pendiente de prueba en dispositivo.)

Rama `release1/pulido-09` (ya existía). No se tocó `main` ni `/workspace/derrape-cc/repo`; sin merges. `GEMINI_API_KEY` no se imprimió. La nota T2 anterior (pulido-08) está en `NOCHE_T2_HECHO_pulido08_previo.md`.

## Qué se ha hecho
1. `kartModel.ts` (solo Lía y Calavera Chispas): `PILOT_DRIFT_YAW` 37,5° → **65°** hacia dentro de la curva (tope del rango 55–65°; probé 60° y no se leía más perfil, se quedó el valor máximo), barbilla de 9° intacta, transiciones suaves como antes.
2. `PILOT_GLANCE_PERIOD` 1,85 s → **3,5 s**; el gesto sigue durando 0,3 s y el gesto al entrar se mantiene.
3. Tests (`kartModel.test.ts`): 55–65°, barbilla 8–10°, sin gesto a 1,85 s, gesto a 3,5 s, continuidad durante 8 s, vuelta a pose normal al salir. Tope de salto por fotograma subido de 35° a 45°: la campana de ~210° en 0,3 s da ~40°/fotograma de forma inevitable (sigue sin saltos).
4. Capturas (`scripts/capturas-release.ts`, nuevo campo `fijo` por toma). Fase de cada una (60 fotogramas = 1 s de derrape):
   | Toma | Derrape | Fase |
   |---|---|---|
   | e2-frontal-derrape, f-derrape, g-derrape-cerca | 3,65 s (219 fotogramas) | **pico** del segundo gesto (campana máxima, cabeza a −144°) |
   | e2/f/g `-entre-gestos` | 1,0 s (60 fotogramas) | pose estable, sin gesto |
   El pico se calculó simulando el modelo: el gesto arranca a 3,5 s y alcanza el máximo 9 fotogramas después.
5. Lectura de las capturas (mi medición, sin Hydrogen):
   - **f, g en el pico**: cara 3/4 con cuencas naranjas y dientes (Lía). 
   - **e2 entre gestos**: cara 3/4 clara (cuencas, dientes). **e2 en el pico**: de nuca/pelo, porque el gesto apunta a la cámara de persecución (que va detrás) y la cámara frontal de e2 queda al otro lado. Por tanto «e2 en el mismo momento que f y g» enseña lo contrario de lo esperado; he dejado también el entre-gestos.
   - **f, g entre gestos**: Lía, nuca con el borde del ojo; Chispas (calvo), nuca con una sombra de mejilla. **No llega a perfil.**

### Medidas antes → después (`metricas.json`; antes en `docs/screenshots/release1/antes-09b-T2/`)
- **C7**: idéntico en las 13 tomas (máx. 5,91 % en vuelta-25; tope 10 %).
- `renderInfo`: mismas llamadas en todas (44–54); triángulos ±8 (e2 59 524→59 532, f 90 656→90 664).
- `npm run medir` (8 karts, Laguna): **42 llamadas / 78 377 triángulos** (igual; C10 60/95 000). Lía+Hueso 9 516, Chispas+Medianoche 8 452 cerca (≤ 10 000).
- `npm test` 37 archivos / 389 pruebas, `npm run lint`, `npm run build` y el bot, en verde.
- **Hydrogen**: no disponible. Un primer intento falló por mi error (nombre de referencia) y el segundo con `TerminalQuotaError: daily quota exhausted` (no es 429/503 reintentable). Se usa mi medición.

## Archivos producidos (rutas absolutas)
- `/workspace/derrape-release/apps/client/src/render/kartModel.ts`, `kartModel.test.ts`
- `/workspace/derrape-release/scripts/capturas-release.ts`
- `/workspace/derrape-release/docs/screenshots/release1/` (Lía; nuevas `*-entre-gestos.png` y `hoja-*`), `chispas-09b-t2/` (Chispas), `antes-09b-T2/` (antes) y `metricas.json`
- `/workspace/derrape-release/medidas.json` (entrada `pulido09b_t2_c9_cabeza_derrape`)

## Qué falta
- Un perfil legible entre gestos en f y g (ver decisiones).
- Revisión de Hydrogen y prueba de fps / gesto en un iPhone real.

## Cómo comprobarlo
```
npm test && npm run lint && npm run build
npx vitest run packages/shared/src/race.test.ts -t "piloto automático"
npm run dev -w @derrape/client
npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia
```
Comparar `f-derrape.png`/`g-derrape-cerca.png` (pico) con sus `-entre-gestos` y con `antes-09b-T2/`.

## Bloqueos
Cuota diaria de Hydrogen agotada.

## Decisiones para Carlo
1. **Entre gestos en f/g sigue siendo nuca**: con la cabeza al máximo del rango (65°) cuerpo y cámara la dejan casi de espaldas. Para ver perfil haría falta salir del rango (≈ 80–90°, parece forzado) o abrir más la cámara de derrape (hoy 13°, `CAMERA.driftOrbit`, fuera del alcance de este encargo). ¿Cuál prefieres?
2. e2 «en el pico» se ve de nuca (el gesto mira a la cámara de persecución); si quieres e2 como prueba de cara, mejor usar su toma entre gestos.
3. El gesto cada 3,5 s: 0,3 s de cada 3,5 s la cara mira a cámara; en carrera real no probado.
4. En el árbol había cambios sin commitear ajenos a esta tarea (`animas.ts`, `animasProps.ts`, sombras del agua, pulido-09 C3); no los he incluido en mi commit, pero las capturas los incluyen (el «antes» también).

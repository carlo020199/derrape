ESTADO: COMPLETO

## Qué se ha hecho
Rama `release1/pulido-04`, PR #37 actualizado **sin fusionar**. No se ha tocado `main`, ni las ramas `desvan/*`, ni `/workspace/derrape-cc/repo`, ni los stashes. (El `NOCHE_T4_HECHO.md` anterior, de otra noche, está ahora en `docs/release-v1/NOCHE_T4_HECHO_pulido01.md`.)

1. **Diagnóstico (por qué frenaba).** Con `scripts/perfil-velocidad.ts` (bot a fondo) sobre el circuito antiguo (commit `7cf9d86`): el peralte estaba bien orientado (0 m de curva con peralte hacia fuera) y los bordes casi no intervenían. La causa era **geometría contra el tope de agarre del kart** (`gripCap`, μ = 1,1): 150 m con radio < 25 m (mínimo 11,5 m) y 311 m con R < 40 m, con el peralte cruzando por 0° en mitad de la curva. 300 m de la vuelta iban por debajo del 90 % de la punta (220 por agarre) y el mínimo en curva era **13,2 m/s**. Como la causa no está en la física, **no se ha tocado `kart.ts`, `tuning.ts` ni `track.ts`**.
2. **Trazado nuevo** (`11-laguna-de-las-animas.ts` + `tracks/clotoide.ts`): poligonal de 14 esquinas con redondeos de clotoide, 1 885 m, antihorario, cierra exacto, radio mínimo 29,4 m, peralte calculado de la curvatura (tope 28°, progresivo), gran curva peraltada rápida (Sol Negro, R 70–75 m), esses, horquilla, zambullida y subida a meta.
3. **Turbos y saltos como el Desván:** 16 azules (×1,5), 5 naranjas (×1,75), raíl triturbo ×3 de 50 m antes de meta, rampas S×3 y M×1 con turbo de aterrizaje y una rampa gigante XL con mandíbula sobre el río.
4. **Decorado y capturas:** `lagoonPlan` (laguna/río/salto según el trazado), mandíbula a escala para la XL, rampas con turbo como lomos de hueso, plano lejano 300 m en la Laguna, tomas oficiales nuevas (a −16 m, b 60 m, c 330 m, d 230 m, vuelta 471/1 037/1 546 m), capturas regeneradas para Lía y Calavera Chispas (las antiguas, en `docs/release-v1/capturas/antes-t4/`). Ribera: píxeles idénticos (0,0000 %).
5. **Tests y herramientas:** `packages/shared/src/lagunaFluida.test.ts` (8 tests: velocidad mínima antes/después con el trazado antiguo como fixture, radio ≥ 29 m, peralte hacia dentro, suavidad, separación entre tramos, turbos, rampas, vuelta con todo), tests de cliente adaptados, `scripts/perfil-velocidad.ts`, `diseno-poligonal.ts`, `diseno-laguna.ts`, `saltos-laguna.ts`, `smoke-laguna-bot.ts`.

**Números medidos**

| | antes | ahora |
|---|---:|---:|
| Velocidad mínima del bot a fondo en curva (R < 100 m, sin turbos ni rampas; punta 26 m/s) | 13,2 m/s | **25,5 m/s** (98 %) |
| Radio mínimo / metros con R < 25 m | 11,5 m / 150 m | 29,4 m / 0 m |
| Largo | 1 491 m | 1 885 m |
| Vuelta del bot sin turbos / con turbos y rampas | 61,9 s / 57,1 s | 71,3 s / 53,2 s (52,3 s en el navegador, 0 reapariciones, 5 saltos) |
| `npm run medir`, 8 karts, parrilla | 56 llam. / 79 761 tri. | **44 / 80 569** |
| Peor encuadre (`a-salida`, 8 karts) | 59 / 91 619 | **55 / 90 349** (límite 60 / 95 000) |
| `renderer.info` capturas oficiales (4 karts) | 56 / 86 702 | 53 / 90 750 (a-salida), resto 41–52 / 57 766–89 050 |

Peralte máx. 28°, ritmo 0,77 °/m, aceleración 0,046 °/m², pendiente máx. 14,9 %. `npm test` 319 en verde (32 archivos), `npm run build` y `npm run lint` limpios, test del bot (`race.test.ts -t "piloto automático"`) en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/packages/shared/src/tracks/11-laguna-de-las-animas.ts
- /workspace/derrape-release/packages/shared/src/tracks/clotoide.ts
- /workspace/derrape-release/packages/shared/src/lagunaFluida.test.ts
- /workspace/derrape-release/packages/shared/src/track.test.ts (Laguna: rampas y tiempo de vuelta)
- /workspace/derrape-release/apps/client/src/render/animas.ts (`lagoonPlan`, mandíbula escalada, rampas como lomos)
- /workspace/derrape-release/apps/client/src/render/furniture.ts (`furnitureMesh(track, theme)`)
- /workspace/derrape-release/apps/client/src/game/raceSession.ts (plano lejano 300 m en la Laguna)
- /workspace/derrape-release/apps/client/src/render/{animas,furniture,groundBoost,trackMesh}.test.ts
- /workspace/derrape-release/scripts/{perfil-velocidad,diseno-poligonal,diseno-laguna,saltos-laguna,smoke-laguna-bot,capturas-release,medir-escena}.ts
- /workspace/derrape-release/docs/release-v1/capturas/ (oficiales; `antes-t4/` las anteriores), /workspace/derrape-release/docs/release-v1/PENDIENTE.md (sección T4), /workspace/derrape-release/medidas.json (`t4_laguna`), /workspace/derrape-release/docs/PLAN.md

## Qué falta
- Prueba en iPhone/Android (fps; el circuito es un 26 % más largo, mirar la salida y la rampa XL) y sensación de conducción con dedo real.
- Decidir qué hacer con C3 (ver abajo) y con la métrica C7 (propuesta ya en PENDIENTE.md).
- `docs/screenshots/release1/` sigue con el trazado antiguo (no se ha tocado).

## Cómo comprobarlo
- `npm test`, `npm run lint`, `npm run build`; `npx vitest run packages/shared/src/lagunaFluida.test.ts`.
- Velocidad en curva: `npx tsx scripts/perfil-velocidad.ts laguna-de-las-animas` (el antiguo: `git show 7cf9d86:…` o el fixture del test).
- Saltos: `SIN_TURBOS=1 ANTES=14 npx tsx scripts/saltos-laguna.ts`. Presupuesto: `npm run medir` y `TOMAS=1 KARTS=8 npm run medir`.
- Navegador: `npm run dev -w @derrape/client` y `http://localhost:5173/?track=laguna-de-las-animas`; smoke del bot `npx tsx scripts/smoke-laguna-bot.ts`.

## Bloqueos
Ninguno. Al principio perdí (con un `git checkout` sobre un archivo sin commitear) los cambios de la laguna/cauce y los rehíce; las capturas oficiales se hicieron con el código final.

## Decisiones para Carlo
1. **C3 (laguna ≥ 6 % de píxeles en a/b/d) ya no pasa por la métrica**: se ve agua a la izquierda en b y d (≈ 2 %), pero la calzada es un terraplén más alto que el agua. El 8 % de `c-curva-valla` es el turbo azul bajo el kart (mismo teal). ¿Se acepta, o se baja el terreno junto a la calzada / se acerca más la laguna a costa de otras cosas?
2. **El circuito tiene ahora 1 885 m** (antes 1 491): vuelta de ≈ 53 s con turbos, ≈ 71 s sin ellos. Si prefieres una vuelta más corta, se puede escalar la poligonal (los radios mínimos mandan: por debajo de ≈ 0,9× aparece el tope de agarre).
3. **Con todos los turbos el kart pasa de 45 m/s casi toda la vuelta** (a propósito: «bomba de dopamina»). Si resulta demasiado fácil, quitar los naranjas de las curvas lentas (zambullida y horquilla) es lo primero.
4. `cornerSpeed` usa `|peralte|` sin mirar el sentido: no afecta a las pistas actuales, pero un peralte mal orientado ayudaría en vez de frenar. No lo he tocado (es física); ¿lo arreglamos en otro turno?
5. La rampa XL de la Laguna sin turbo previo aterriza de morro y no da turbo de aterrizaje (igual que las del Desván): solo se cobra entrando con el naranja de la salida de la curva. Es el diseño, pero conviene confirmar que se entiende al jugar.

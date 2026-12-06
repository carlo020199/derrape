ESTADO: COMPLETO

## Qué se ha hecho
Rama `release1/pulido-04`, PR #37 (abierto, **sin fusionar**). No se ha tocado `main`, ni las ramas `desvan/*`, ni los stashes.

**Gemini:** la rama `circuitos/portimao-gemini` existe solo en local (worktree `/workspace/derrape-gemini-t6`), sin ningún commit propio (está en el mismo commit `69ee3b0` que partía) y no existe en `origin`. Solo dejó `PROPUESTA_PORTIMAO.md` sin añadir ni `GEMINI_T6_HECHO.md`, y su proceso ya no estaba en marcha al reanudar. Según la consigna («si no existe o está vacía, hazlo tú») el circuito es mío. De su propuesta («Garganta del Dragón») he conservado la secuencia de sectores: caída tras meta, valle con horquilla, subida ciega con salto XL en la cresta, eses en bajada y gran curva final peraltada hacia meta. He descartado sus coordenadas a mano (mismo problema que en T5: radios muy cerrados) y su tema `canon`.

**Circuito 15 «Tobogán de las Ánimas»** (id `tobogan-de-las-animas`, sin copa, 3 vueltas, nombre original), 1 965 m, sentido horario, desnivel 17,5 m (valle −4 m, cresta +13,5 m). Trazado por poligonal con redondeos de clotoide (`clotoide.ts`): cierre exacto, radio mínimo 40 m, peralte sacado de la curvatura (máx. 27°, variación progresiva).
- Recta de meta con una cresta suave (salto S) → **La Caída** (derecha peraltada en picado, −7 m en 120 m) → izquierda con cresta y salto S → derecha rápida al valle.
- **Horquilla del Valle** (139°, R 40–42, punto más bajo) → **Subida Ciega**: izquierda peraltada en plena subida (+13 m) y recta de 190 m que acaba en una cresta con el **salto XL** sobre un barranco (pendiente +10 % antes del labio, −4 % después, cae 3 m en 60 m: la calzada desaparece tras la cresta).
- **Las Eses** en bajada (izquierda 55° y dos derechas enlazadas) con salto S y M (cresta antes de la entrada a la curva final).
- **Gran Curva Final**: 84° a derechas con peralte de −19°, ≈ 180 m peraltados, sube hacia meta y desemboca en el **raíl triturbo ×3** (44 m antes de la línea).
- **Turbos:** 22 azules ×1,5, 9 naranjas ×1,75 (uno en el labio del XL) y 1 raíl ×3. **Rampas:** 1 XL, 1 M, 3 S, todas con turbo de aterrizaje. 6 filas de cajas.
- **Tema `tobogan`** (nuevo `ThemeId`): variante de la Cresta (mundo de Ánimas). `crestaPlan(track, interior?)` se ha generalizado: laguna en el hueco interior (`TOBOGAN_LAGUNA`, a 92 m de cualquier tramo) y cauce bajo el vuelo del XL, con la normal orientada al interior (la Cresta es antihoraria y esta horaria; la Cresta no cambia).
- Registrado en `tracks/index.ts` (número 15): sale solo en los selectores (recorren `TRACKS`); el servidor lo acepta por el mismo índice.

**Números medidos**

| | valor |
|---|---:|
| Largo / desnivel / peralte máx. / pendiente máx. | 1 965 m / 17,5 m / 27° / 10,8 % |
| Radio mínimo | 40 m (horquilla) |
| Vuelta del bot sin turbos / con turbos y rampas | 74,8 s / 52,2 s (0 reapariciones) |
| Velocidad mínima del bot en curva (sin turbos) | 25,8 m/s de 26 (≥ 90 % exigido) |
| Navegador (`?correr=bot`) | vuelta de 51,7 s, 0 reapariciones, 5 saltos aterrizados, punta 70,6 m/s, 0 errores de consola |
| Salto XL | vuelo de ≈ 98 m (labio 1 140 → aterrizaje 1 238), 32 m antes de Las Eses |
| `a-salida`, 8 karts (criterio del encargo) | **56 llamadas / 91 363 triángulos** (límite 60 / 95 000) |
| `renderer.info` de fotos (navegador) | 52–54 llamadas / 85 676–93 372 |
| Peor toma del barrido completo (d = 24 m) | 74 / 110 171 (la Cresta da 72 / 106 267 igual) |

`npm test` 366 en verde (35 archivos), `npm run build` y `npm run lint` limpios, test del bot (`race.test.ts -t "piloto automático"`) en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/packages/shared/src/tracks/15-tobogan-de-las-animas.ts
- /workspace/derrape-release/packages/shared/src/tracks/index.ts, types.ts (registro y `ThemeId` `tobogan`)
- /workspace/derrape-release/packages/shared/src/tobogan.test.ts (21 tests: trazado, fluidez, forma de montaña rusa —desnivel, Caída, horquilla, Subida Ciega, rasantes de cada rampa, Eses, curva final—, bot con/sin turbos, 3 tipos de turbo, raíl, cajas, rampas y salto XL, 5 saltos del bot)
- /workspace/derrape-release/apps/client/src/render/tobogan.test.ts (3 tests: tema, laguna/cauce, terreno bajo la calzada)
- /workspace/derrape-release/apps/client/src/render/animas.ts (`crestaPlan` generalizada, `TOBOGAN_LAGUNA`, `crestaLike`), themes.ts, props.ts, ../game/raceSession.ts (far 300)
- /workspace/derrape-release/docs/release-v1/capturas/tobogan/ (`aerea.png`, `foto--16.png`, `foto-1090.png`)
- /workspace/derrape-release/medidas.json (`t6_tobogan`), docs/PLAN.md, NOCHE_T6_HECHO.md

## Qué falta
- Prueba en iPhone/Android (fps y tacto): pendiente de prueba en dispositivo.
- Sin hojas comparativas `ejemplo1/2` ni métricas C1–C10 para este circuito (solo 3 fotos sueltas y la vista cenital).
- Sin barranco propio bajo el XL (cauce de agua + `fall` a los lados, como en la Cresta).
- Aterrizajes con curva por delante: el salto M (d 1 612) cae dentro de la entrada a la Gran Curva Final; el bot lo supera, un humano a 60+ m/s debe frenar.

## Cómo comprobarlo
- `npm test`, `npm run lint`, `npm run build`; `npx vitest run packages/shared/src/tobogan.test.ts apps/client/src/render/tobogan.test.ts`.
- Navegador: `npm run dev -w @derrape/client` → `http://localhost:5173/?track=tobogan-de-las-animas` (o «15. Tobogán de las Ánimas» en el selector). Bot: `TRACK=tobogan-de-las-animas npx tsx scripts/smoke-laguna-bot.ts`.
- Presupuesto: `DESDE=-16 HASTA=0 KARTS=8 BARRIDO=tobogan-de-las-animas npm run medir`. Vista cenital: `npx tsx scripts/foto-aerea.ts http://localhost:5173 tobogan-de-las-animas /tmp/aerea.png`.

## Bloqueos
La sesión se cortó por límite de uso y se reanudó pasadas las 09:00 (hora de Madrid); el cierre (ajuste de tests, medidas, fotos, informe) se hizo fuera de la ventana. Ningún otro bloqueo.

## Decisiones para Carlo
1. **Gemini no entregó nada**: si más adelante aparece `circuitos/portimao-gemini` en `origin` con un circuito 15, habría que decidir cuál se queda (el número 15 ya lo ocupa este).
2. **Tema:** reutiliza el mundo de Ánimas/Cresta (paleta de Dalí); la propuesta de Gemini pedía cañón rojo, pero ese tema es plano y no sigue el terreno.
3. **Presupuesto:** cumple 60 / 95 000 en `a-salida` (el criterio de T5), pero el peor encuadre del barrido (74 / 110 171) lo supera, igual que la Cresta (72 / 106 267). Si se quiere cumplir en todo el circuito hay que recortar árboles/vallas/farolillos.
4. **Nombre:** «Tobogán de las Ánimas» y los sectores (Caída, Horquilla del Valle, Subida Ciega, Las Eses, Gran Curva Final) son provisionales; cambiar con buscar y reemplazar.
5. **Sin turbos la vuelta es de 75 s** (con todos, 52 s): algo más larga que la Cresta por los 1 965 m.

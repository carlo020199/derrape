ESTADO: PARCIAL

Todo lo verificable desde el PC está hecho y en verde (F0–F6 en commits, PR #39 en borrador, 426 tests, typecheck, lint y build, piloto con derrapes en los 6 circuitos, humo de red del `slip`). Es PARCIAL solo porque las salidas de F3, F5 y F6 que dependen de un móvil real (tacto, métricas D1–D7, iOS, dos móviles) no se pueden comprobar desde aquí: las pasa Carlo con `docs/controles/PRUEBA_MOVIL.md`.

Rama `release1/controles-01` (desde `release1/pulido-05` en 894b2d5), subida a origin. PR en borrador contra `release1/pulido-05`: https://github.com/carlo020199/derrape/pull/39 (sin fusionar). No se ha tocado `main`, ni `/workspace/derrape-release`, ni sus ramas. No se ha usado ninguna clave ni servicio de pago.

Falta lo que solo puede decidir el móvil de Carlo: ver «Qué falta».

## Qué se ha hecho
Un commit por fase, con tests, typecheck, lint y build en verde en cada cierre (al final: **426 tests** frente a los 377 de partida; `npm run typecheck`, `npm run lint` y `npm run build` limpios).

Decisiones de Carlo aplicadas: esquema A (un dedo; toque = objeto), contravolante a tope **sin meseta** (el giro sigue bajando y a tope abre −0,3·base; `driftDir` no cambia), ángulo cruzado 29° (`driftSlipBase` 0,50), salir del derrape solo al levantar el dedo, carga a 0,6× (180/s) en recto cruzado, filtro 1€, giroscopio sin cambios, `docs/FISICAS.md` actualizado, saltito 0,30 s / 0,40 m.

- **F0** · `scripts/medir-derrape.ts` + `npm run derrape`; `docs/controles/medidas-antes.json` (coincide con la investigación: giro cierra 3,10; contravolante a tope 155°/3 s; saltito 0,37 s / 0,65 m). 377 tests en verde.
- **F1** · Física V2 (`tuning.ts`, `kart.ts`, `karts.ts`, `race.ts`): `driftSlip` (ángulo de carrocería con dinámica propia), `driftTime`, `driftTurnRate(inside)` exportada (continua y decreciente: neutro 1,6; 0 con contravolante 0,7; −0,48 a tope), entrada suave (0,3→1 en 0,3 s), `driftSteerRate` 10, carga lenta 180/s. `driftTurnOpen` eliminado. Tests nuevos en `kart.test.ts`: recto cruzado en ambos lados, sin meseta, nunca invierte `driftDir`, entrada suave, saltito, ángulo de carrocería, carga, simetría.
- **F2** · `BotDriver.drift?` opcional en `bot.ts` (por defecto no derrapa: los bots existentes no cambian) y `botDerrape.test.ts`: los 6 circuitos con curva, 2 vueltas, 0 reapariciones, ≥ 1 turbo, 0 frenazos, vuelta ≤ sin derrapar + 3 s. Más un test de recto cruzado con controlador (a < 1 m del eje, ambos lados).
- **F3** · `input/steerFilter.ts` (zona muerta reescalada, curva 1,35, filtro 1€), `gestures.ts` reescrito (derrape con espera de 80 ms, contravolante remapeado con el neutro en el disparo, `DriftRequest` con buffer de 120 ms), `touch.ts` (eventos fusionados, `use` suprimido 150 ms tras soltar un derrape, filtro reiniciado al cancelar o tras un hueco > 250 ms), `index.ts`, `TOUCH` en `tuning.ts`. Tests: `gestures.test.ts`, `steerFilter.test.ts`, `pipeline.test.ts` (dedo→kart sin DOM).
- **F4** · `NetKartState.slip?` (acotado a [−1, 1] en el servidor, interpolado en el cliente); el jugador dibuja `driftSlip` sin volver a suavizarlo; los rivales usan `slip` y, sin él, el ángulo fijo de antes. Tests en `interpolation.test.ts` y `raceLogic.test.ts`.
- **F5** · Ajustes: sensibilidad del giro 70/80/100 px y «Mostrar métricas del control» (overlay con p95 de fotograma, latencia dedo→giro, Δsteer máximo y derrapes iniciados/cancelados; `input/fluidez.ts` + test). Los parámetros nuevos de `KART` y `TOUCH` ya son editables en vivo en el panel F1. Se dejó sin hacer el interruptor «Derrape automático» (no estaba decidido). `scripts/smoke-controles.ts`: smoke con un dedo simulado (CDP).
- **F6** · Verificación, `docs/FISICAS.md` (corregido el «13 fotogramas ≈ 0,22 s»), `docs/controles/PRUEBA_MOVIL.md`, `docs/controles/medidas-despues.json`, casilla en `docs/PLAN.md`.

### Números medidos (`docs/controles/medidas-antes.json` → `medidas-despues.json`)
| Métrica | Antes | Después | Objetivo |
|---|---|---|---|
| Saltito | 0,37 s / 0,65 m | 0,32 s (19 pasos) / 0,40 m | 0,30±0,03 / 0,40±0,05 |
| Giro cerrando (rad/s) | 3,10 | 2,80 | ≥ 2,5 |
| Giro con contravolante 0,7 / 1 | 1,23 / 0,90 | **0 / −0,48** | 0 en 0,7 |
| Rumbo cambiado en 3 s, contravolante 0,7 | 211° | **0°** (76 m recto) | < 3° |
| Rumbo en 3 s, contravolante a tope | 155° | −82° (abre al otro lado, decisión de Carlo) | — |
| Salto máx. de velocidad angular por paso | 3,10 | **0,86** | ≤ 1,0 |
| Tiempo al 90 % del giro | 0,02 s | **0,23 s** | 0,15–0,30 |
| Rumbo girado durante el saltito | 65° | 35° | 25–45° |
| Ángulo de carrocería | solo dibujo | 40° cerrando / 29° neutro / 17° a tope; 90 % en 0,23 s; < 2° a los 0,6 s | ≤ 0,25 s / ≤ 0,6 s |
| Turbo cerrando (niveles 1/2/3) | 1,25 / 2,25 / 3,25 s | 1,20 / 2,20 / 3,20 s | no peor |
| Turbo con contravolante | 1,27 / 2,52 / 3,77 s | 1,40 / 3,07 / 4,73 s | más lento a propósito |
| Salto de `steer` al salir de la zona muerta | 0,067 | 0 | ≤ 0,01 |
| Latencia al 90 % en flick | 67 ms | 83 ms | ≤ 100 |
| Temblor (σ, dedo quieto) | 0,0089 | 0,0048 | ≤ 0,006 |

Piloto automático con derrapes, 2ª vuelta (con / sin derrapar): Paseo 53,5 / 57,4 s · Laguna 51,9 / 49,7 · Ribera 52,1 / 55,2 · Desván 52,6 / 52,9 · Cresta 50,1 / 50,1 · Tobogán 48,5 / 49,9. Todos con 0 reapariciones y 0 frenazos (derrapes 6–22 por 2 vueltas). La Laguna es +2,2 s (límite del test: +3 s).

## Archivos producidos (rutas absolutas)
- /workspace/derrape-controles/NOCHE_T4_HECHO.md
- /workspace/derrape-controles/docs/controles/PRUEBA_MOVIL.md
- /workspace/derrape-controles/docs/controles/medidas-antes.json
- /workspace/derrape-controles/docs/controles/medidas-despues.json
- /workspace/derrape-controles/docs/FISICAS.md (actualizado), /workspace/derrape-controles/docs/PLAN.md (casilla)
- /workspace/derrape-controles/scripts/medir-derrape.ts, /workspace/derrape-controles/scripts/smoke-controles.ts
- /workspace/derrape-controles/packages/shared/src/{tuning,kart,karts,race,bot,messages}.ts (modificados) y `botDerrape.test.ts`, `kart.test.ts`, `rampasMueble.test.ts`
- /workspace/derrape-controles/apps/client/src/input/{gestures,touch,index}.ts (modificados), `steerFilter.ts`, `fluidez.ts` y sus tests (`gestures`, `steerFilter`, `fluidez`, `pipeline`)
- /workspace/derrape-controles/apps/client/src/game/raceSession.ts, `net/interpolation.ts`, `ui/{settings,menu}.ts`, `index.html`, `style.css` (modificados)
- /workspace/derrape-controles/apps/server/src/rooms/raceLogic.ts (+ test)

## Qué falta
- **Todo lo que solo se juzga en un móvil real** (CLAUDE.md lo exige por fase): tacto del giro y del filtro, dificultad de mantener el recto cruzado, derrapes accidentales, fps y p95 con un dedo, bordes de iOS, ver el coche cruzado de otro jugador por red (dos clientes reales; aquí solo hay tests de red e interpolación). Lista en `docs/controles/PRUEBA_MOVIL.md`.
- Marcado como **pendiente de prueba en dispositivo** (el PR sigue en borrador).
- No hecho a propósito: esquema B (segundo dedo), «Derrape automático», pasar el giroscopio por la misma tubería.
- El smoke con Chrome por software confirma que un dedo simulado arma el derrape y que el ángulo llega a 25–33°, pero va muy lento (WebGL por software) y el kart sin dirección acaba en el muro: no sirve de prueba de tacto.

## Cómo comprobarlo
1. `npm ci && npm test` (426 en verde), `npm run typecheck`, `npm run lint`, `npm run build`.
2. `npm run derrape` repite la tabla de arriba; `npx vitest run packages/shared/src/botDerrape.test.ts` el piloto con derrapes en los 6 circuitos.
3. Móvil: `npm run dev:host`, abrir la IP del PC, y seguir `docs/controles/PRUEBA_MOVIL.md` (Ajustes → «Mostrar métricas del control»).

## Bloqueos
Ninguno. `npm ci` necesitó instalarse en el worktree (no tenía `node_modules`).

## Decisiones para Carlo
1. **Tests tocados** (ninguno debilitado): se reescribieron a propósito los dos de contravolante de `kart.test.ts` (ahora comprueban que `driftDir` no cambia, que el giro pasa por 0 y que abre como mucho −0,3·base); `rampasMueble.test.ts` «derrapando no se salta» usa `steer: -1` (como proponía la investigación); `gestures.test.ts` se reescribió entero porque el gesto cambió de API y de curva (los casos de objetos, zona muerta, rango y «volver un poco endereza» se conservan).
2. **Contravolante a tope = −0,48 rad/s** (82° hacia el otro lado en 3 s). Es lo que pediste («abrir un poco»), pero a tope el kart ya gira sensiblemente hacia fuera; el punto exacto de recto es muy fino (0,7 de contravolante ≈ 13 px del origen). Si cuesta mantenerlo, bajar `driftOpenMax` (0,3) o subir `driftStraightAt`.
3. `driftVisualSlip()` se queda como `@deprecated`: solo dibuja rivales de clientes antiguos sin `slip`.
4. El texto de ayuda táctil dice ahora «lejos y quieto para derrapar».
5. El overlay de métricas y la sensibilidad están en Ajustes; si no quieres que lleguen a jugadores, se pueden dejar solo para pruebas.
6. Al fusionar: el PR va contra `release1/pulido-05`, no contra `main` (Render despliega `main`).

## Anexo (comprobaciones añadidas tras la revisión)
- **Red de extremo a extremo (sin móvil):** `scripts/smoke-slip.ts` con el servidor local: un cliente manda `slip: 5` y el otro lo recibe acotado a `1`; un cliente sin `slip` (antiguo) llega sin él y el receptor dibuja el ángulo fijo de siempre (`bodySlip`, con test). Salida: `smoke slip OK`.
- **Buffer del derrape (F3 test 5):** cubierto en `gestures.test.ts` (`DriftRequest`) y en `pipeline.test.ts` (a 5 m/s el derrape pedido se descarta a los ~120 ms y el giro vuelve a ser normal).
- **«Derrape automático»:** no se implementa: el plan lo deja «si Carlo lo decide» y la decisión 4 de Carlo es salir del derrape solo al levantar el dedo (sin esquema B ni derrape automático).
- **Margen de +3 s del piloto:** es el criterio del propio plan (F2 test 2). Laguna +2,2 s; los otros cinco circuitos igual o más rápidos.
- **Lo que no se puede cerrar desde el PC** (D1–D7 y las 8 preguntas de `docs/controles/PRUEBA_MOVIL.md`) queda como entrega para Carlo; las métricas «Sin móvil» (M1–M12) están todas en verde.

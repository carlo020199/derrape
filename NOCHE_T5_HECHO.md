ESTADO: COMPLETO

## Qué se ha hecho
Rama `release1/pulido-04`, PR #37 actualizado **sin fusionar**. No se ha tocado `main`, ni las ramas `desvan/*`, ni los stashes. (El `NOCHE_T4_HECHO.md` anterior está ahora en `docs/release-v1/NOCHE_T4_HECHO_laguna.md`.) Gemini dejó una propuesta (`Cresta del Titán`, tema cañón, 2 055 m); la he usado como inspiración de la secuencia de sectores (bajada → compresión → subida peraltada → recta larga → carrusel → chicane/horquilla), pero medida con el motor real (`scripts/evaluar-propuesta-spa.ts`) su poligonal cierra (hueco de 1 m) y es de 2 055 m, pero tiene un **radio mínimo de 7,7 m** y el bot a fondo baja a **7,3 m/s** en curva (punta 26): justo el frenazo que se arregló en la Laguna en T4. Con el criterio de «curva fluida sin frenazos» la descarté como trazado y el mío usa clotoides con radio ≥ 30 m y el tema, el de Ánimas en vez del cañón (ver «Decisiones»).

**Circuito 14 «Cresta del Páramo»** (original, sin nombres oficiales; id `cresta-del-paramo`, sin copa, 3 vueltas), 1 921 m, antihorario, desnivel 18 m. Trazado por poligonal con redondeos de clotoide (`tracks/clotoide.ts`) como la Laguna: sin saltos de radio, cierre exacto, radio mínimo ≥ 30 m. Peralte sacado de la curvatura (máx. 28°, progresivo).
- **Recta de meta y bajada** (0–107 m) a **La Compresión** (valle, izquierda) y la **Subida del Sepulcro** (derecha, peraltada −28° en plena subida de 13 m), cima en S a la izquierda.
- **Recta de cresta** con rampa M y S; **chicane** derecha-izquierda; **La Horquilla** (dos giros, 107° + 33°, R 34–40).
- Curvas rápidas enlazadas: entrada derecha, **el Vórtice** (cuenco a izquierdas de 70° con peralte +28° y abanico de turbos), salida derecha, **la Lanzadera**, y la **gran curva ancha del oeste** (85°, abanico de turbos).
- **Recta larga del oeste** (199 m) con el **salto gigante XL** sobre un barranco (voids a los lados) y, antes de meta, el **raíl triturbo ×3** (44 m).
- **Turbos:** 21 azules ×1,5, 8 naranjas ×1,75 (incl. uno en el labio del salto XL) y 1 raíl ×3. **Rampas:** 1 XL, 1 M, 3 S, todas con turbo de aterrizaje. 6 filas de cajas.
- **Tema `cresta`** (nuevo `ThemeId`): variante de Ánimas (cielo, terreno, árboles, farolillos, vallas de hueso, rampas-lomo, campanario, arco de calavera). `crestaPlan()` en `animas.ts` coloca una laguna en el hueco interior y un cauce ancho que cruza por debajo del vuelo del salto XL.
- Registrado en `tracks/index.ts` (número 14): aparece solo en los dos selectores (`main.ts`, `ui/screens.ts` recorren `TRACKS`); el servidor lo acepta porque usa el mismo índice.

**Correspondencia con la forma de Spa (solo la forma; nombres y diseño propios)**

| Gran premio de referencia | Cresta del Páramo (m desde meta) |
|---|---|
| Recta de meta y bajada hacia el valle | Recta de meta y bajada, 0–107 m (−14 m de altura) |
| Eau Rouge: compresión en el valle, izquierda-derecha-izquierda | La Compresión (izq., 107–156) → Subida del Sepulcro (der., 164–252, peralte −28°) → Cima (izq., 261–370) |
| Raidillon: gran subida peraltada | La Subida del Sepulcro: +13 m en ~100 m con peralte máximo |
| Recta de Kemmel | Recta de cresta (370–522) con rampas M y S, y recta larga del oeste (1 537–1 736, 199 m) con raíl ×3 antes de meta |
| Les Combes: chicane | Chicane derecha-izquierda (522–663) |
| Rivage: horquilla | La Horquilla (666–842): 107° + 33°, R 34–40 |
| Pouhon / Fagnes / Stavelot: curvas rápidas enlazadas | Entrada al Vórtice (der.), el Vórtice (izq. 70°, peralte +28°), salida (der.), la Lanzadera (899–1 295) |
| Blanchimont: curva rápida final | Gran curva ancha del oeste (1 379–1 537, 85°) con abanico de turbos y salto XL a continuación |

Del plano de Gemini se ha conservado el orden de sectores (bajada → compresión → subida peraltada → recta con salto → carrusel → chicane/horquilla) y la idea de salto grande + raíl; se han cambiado el trazado (radio mínimo 7,7 m, bot a 7,3 m/s) y el tema. Una primera redacción de este informe decía que «no cerraba»: era incorrecto, cierra; el problema es el radio.

**Números medidos**

| | valor |
|---|---:|
| Largo / desnivel / peralte máx. | 1 921 m / 18,2 m / 28° |
| Vuelta del bot sin turbos / con turbos y rampas | 73,1 s / 52,9 s (52,4 s en el navegador, 0 reapariciones, 5 saltos aterrizados) |
| Punta con raíl | 64,5 m/s (bot) · 69,1 m/s (navegador) |
| Velocidad mínima del bot en curva (sin turbos) | ≥ 90 % de la punta (test) |
| Salto XL | vuelo de 86 m (labio 1 576 → aterrizaje 1 662), 74 m de margen antes de la gran curva |
| `npm run medir`, 8 karts, parrilla | 43 llamadas / 83 371 triángulos |
| Peor encuadre (`a-salida`, 8 karts) | **56 llamadas / 91 693** (límite 60 / 95 000) |
| `renderer.info` de las fotos (navegador) | 47–51 llamadas / 61 060–88 998 |

Para entrar en 95 000 en `a-salida` hubo que bajar a 50 los árboles de relleno y a 130 postes (cada 3,8 m) las vallas, **solo en la Cresta** (sin eso: 56 / 96 697). La Laguna y el Desván no han cambiado (Laguna: mismas 55 / 90 349).

`npm test` 343 en verde (34 archivos), `npm run build` y `npm run lint` limpios, test del bot (`race.test.ts -t "piloto automático"`) en verde, smoke del bot en el navegador sin errores de consola.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/packages/shared/src/tracks/14-cresta-del-paramo.ts
- /workspace/derrape-release/packages/shared/src/tracks/index.ts, types.ts (registro y `ThemeId` `cresta`)
- /workspace/derrape-release/packages/shared/src/cresta.test.ts (19 tests: trazado, fluidez, forma tipo Spa (compresión izquierda-derecha-izquierda, recta larga, chicane, horquilla, curvas enlazadas), bot con/sin turbos, 3 tipos de turbo, raíl, cajas, rampas y salto XL)
- /workspace/derrape-release/apps/client/src/render/animas.ts (`crestaPlan`), themes.ts, props.ts, ../game/raceSession.ts (far 300)
- /workspace/derrape-release/apps/client/src/render/cresta.test.ts (3 tests: tema, laguna/cauce, terreno bajo la calzada)
- /workspace/derrape-release/scripts/evaluar-propuesta-spa.ts (mide la propuesta de Gemini con el motor real), foto-aerea.ts (vista cenital), foto-rapida.ts y smoke-laguna-bot.ts (variable `TRACK`), medir-escena.ts (`BARRIDO`, `DESDE`, `HASTA`)
- /workspace/derrape-release/docs/release-v1/capturas/cresta/plano.png (plano real con sectores, turbos, rampas, altura y peralte), y las fotos a −16, 200, 380, 700, 1 000 y 1 480 m, y `aerea.png`)
- /workspace/derrape-release/medidas.json (`t5_cresta`), docs/PLAN.md, NOCHE_T5_HECHO.md

## Qué falta
- Prueba en iPhone/Android (fps, sensación con el dedo): pendiente de prueba en dispositivo. Mirar la salida del raíl hacia la Compresión y el salto XL.
- Capturas «oficiales» con `npm run capturas` solo existen para la Laguna; para la Cresta hay fotos sueltas, sin hojas comparativas con `ejemplo1/2` ni métricas C1–C10.
- Un modelo de «barranco» propio bajo el XL (ahora es el cauce de agua + `fall` a los lados, sin mandíbula).

## Cómo comprobarlo
- `npm test`, `npm run lint`, `npm run build`; `npx vitest run packages/shared/src/cresta.test.ts apps/client/src/render/cresta.test.ts`.
- Navegador: `npm run dev -w @derrape/client` → `http://localhost:5173/?track=cresta-del-paramo` (o elegir «14. Cresta del Páramo» en el selector). Bot: `TRACK=cresta-del-paramo npx tsx scripts/smoke-laguna-bot.ts`.
- Velocidad en curva: `npx tsx scripts/perfil-velocidad.ts cresta-del-paramo`. Presupuesto: `DESDE=-16 HASTA=0 KARTS=8 BARRIDO=cresta-del-paramo npm run medir`. Vista cenital: `npx tsx scripts/foto-aerea.ts http://localhost:5173 cresta-del-paramo /tmp/aerea.png`.

## Bloqueos
Ninguno. Perdí un rato en el diseño de la planta: varias secuencias de curvas no cerraban con rectas positivas y acabé fijando la poligonal a mano sobre un esquema de «bucle fino» (recta de ida con compresión y subida, horquilla en el extremo este, vuelta con curvas rápidas).

## Decisiones para Carlo
1. **Tema:** la propuesta de Gemini usaba `canon` (cañón rojo). Lo descarté: ese tema es plano y no sigue el terreno (el circuito sube 18 m), y el release 1 tiene la paleta de Dalí. Si prefieres otro look (p. ej. un bosque verde-ámbar tipo Ardenas), hay que dibujar un tema nuevo; el `ThemeId` `cresta` ya existe para poder hacerlo sin tocar el circuito.
2. **Sin turbos la vuelta es de 73 s** (más larga que la Laguna, 71 s): por el largo de 1 921 m. Con todos los turbos, 53 s.
3. **El raíl ×3 está justo después de la curva de la unión, antes de meta**, y tras la línea hay solo 107 m de recta hasta la Compresión: a 60+ m/s se llega pasado y el tope de agarre frena (el bot lo supera sin chocar). Si resulta frustrante, mover el raíl a la recta del oeste (antes del salto XL) o acortarlo.
4. **Nombre:** «Cresta del Páramo» y los sectores (Sepulcro, Vórtice, Lanzadera, Horquilla) son provisionales; cambiar con buscar y reemplazar.
5. **Presupuesto justo:** la Cresta a-salida está en 91 693 (límite 95 000) gracias a menos árboles/vallas. Si luego se añade decorado, hay que recortar en otro sitio.
6. `scripts/foto-rapida.ts`/`smoke-laguna-bot.ts` mantienen el nombre «laguna» pero admiten `TRACK=<id>`.

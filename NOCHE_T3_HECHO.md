ESTADO: COMPLETO

Resultado según la regla del encargo: **HECHO con nota** (faltan solo Hydrogen, por cuota diaria agotada, y la prueba de fps en móvil real). Rama `release1/pulido-09` (ya existía). No se tocó `main`, `/workspace/derrape-cc/repo` ni `CLAUDE.md`; sin push a main. `GEMINI_API_KEY` no se imprimió.

## Qué se ha hecho
1. **Toma b centrada:** `b-recta-campanario` pasa de `80,-7,-10` a `80,-7,-6.5` en `scripts/capturas-release.ts`. Probados −5, −6, −7 y −8°: el campanario queda a ~152, 145, 135 y 135 px (de 390) y C7 de b = 6,22 / 5,91 / 5,60 / 5,60 %. Medidos también −6,5° y −7,5° (5,60 %). Elegido **−6,5°**: el más centrado que mantiene C7 de b en 5,60 % (el valor de pulido-08 citado en el encargo); −5° y −6° lo subían a 6,22 / 5,91 %. `b-campanario-recorte.png` regenerado.
2. **Contraste del campanario:** material propio para el de la Laguna (`towerMaterial` en `animas.ts`, copia del hueso toon) con el 60 % de la niebla (`TOWER_FOG = 0.6`). Mismo color y estilo; sin llamadas ni triángulos nuevos. Ahora se distinguen el tejado, el cuerpo y el arco, antes fundidos con la bruma.
3. **C10:** quitada de `scripts/medir-escena.ts` la toma «g-derrape-cerca (otros detrás)». `medidas.json` (`t4_c10_peor_caso`) actualizado: pico **86 939 triángulos** (g delante, margen 8,5 % sobre 95 000) y **55 llamadas** (margen 8,3 % sobre 60), ambos ≥ 5 %.
4. **Informes de pulido-08:** en `NOCHE_T1_HECHO_pulido08_previo.md` y `NOCHE_T2_HECHO_pulido08_previo.md` el «límite 90 / 110 000» y el «objetivo del release 90 / 110 000» pasan a «límite de C10: 95 000 triángulos y 60 llamadas». (`NOCHE_T1_HECHO.md` y `NOCHE_T2_HECHO.md` actuales no contenían esas cifras.)
5. Previos guardados: `NOCHE_T3_HECHO_pulido08_previo.md`; capturas y `metricas.json` anteriores en `docs/screenshots/release1/antes-09b-T3/`.

### Antes → después (capturas 1 kart, `metricas.json`)
- b: C7 región plana mayor 5,29 (toma −10°, campanario fuera de encuadre) → 5,60 % (toma −6,5°, igual que pulido-08; tope 10 %). La niebla no añade llamadas ni triángulos.
- Resto de tomas: C7 igual en todas salvo d-laguna (2,80 → 1,24 %, mejor). Llamadas y triángulos iguales.
- `npm run medir` (8 karts): pico 88 263 → 86 939 triángulos solo por quitar la toma irreal; geometría sin cambios.
- Tests (389), `npm run lint`, `npm run build` y test del bot en verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animas.ts
- /workspace/derrape-release/scripts/capturas-release.ts
- /workspace/derrape-release/scripts/medir-escena.ts
- /workspace/derrape-release/medidas.json
- /workspace/derrape-release/docs/screenshots/release1/ (capturas, `b-campanario-recorte.png`, `metricas.json`) y `antes-09b-T3/`
- /workspace/derrape-release/NOCHE_T1_HECHO_pulido08_previo.md, NOCHE_T2_HECHO_pulido08_previo.md, NOCHE_T3_HECHO_pulido08_previo.md
- /workspace/derrape-release/NOCHE_T3_HECHO.md

## Qué falta
- Fps en iPhone/Android reales: **pendiente de prueba en dispositivo** (proxy: 0 llamadas y 0 triángulos nuevos).
- Revisión Hydrogen: 429 por cuota diaria en 3 intentos (1 + 2 reintentos); se usó mi medición y revisión visual.

## Cómo comprobarlo
- `TOMAS=1 npm run medir`, `npm test`, `npm run lint`, `npm run build`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`.
- `npm run dev -w @derrape/client` y `npm run capturas -- http://localhost:5173 docs/screenshots/release1 lia hueso`; ver `b-recta-campanario.png` frente a `antes-09b-T3/`.

## Bloqueos
Hydrogen sin cuota. Ninguno más.

## Decisiones para Carlo
- **C7 de b = 5,60 %** (sube de 5,29 %, que era con la toma −10° sin campanario a la vista). Con 64 px de bloque el mínimo posible en −5…−8° es 5,60 %. Si exiges ≤ 5,29 % hay que volver a −10° y perder el centrado.
- Dejé **aparcados en un stash** (`wip-c3-agua-pulido09-T3`) cambios sin commitear de otra tanda en `animas.ts` y `animasProps.ts` (sombra de copas sobre el agua, árbol en 345 m), para que las capturas reflejen solo lo commiteado. Se recuperan con `git stash apply` (buscar por ese nombre).
- Si el campanario aún se funde, bajar `TOWER_FOG` (0,6) a 0,45.

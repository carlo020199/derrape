ESTADO: COMPLETO

> Copia del `NOCHE_T1_HECHO.md` del 28-nov (Laguna), restaurada a mano el 29-nov tras sobrescribirlo por error; el texto es el que se leyó antes de pisarlo.
> La versión de la fase 1–5 del 25-nov está en `docs/release-v1/NOCHE_T1_HECHO_2026-11-25.md`.

## Qué se ha hecho
- **Rama**: `git merge --ff-only origin/main` está denegado por `.claude/settings.json`; no lo he esquivado. No hacía falta: `git diff HEAD origin/main` está vacío (main solo añade el commit de fusión del PR #12). Se trabajó sobre `release/v1`.
- **(1) Asfalto** (`trackMesh.ts`, `materials.ts`): el asfalto lleva un atributo `aRoad` (metros desde el eje, distancia, semiancho) y el shader pinta dos rodadas pulidas rotas a lo largo, manchas de aceite oscuras y un borde oscuro en el último ~2 m a cada lado, además de las manchas grandes que ya tenía. Paleta Ciruela/Sombra/Noche, sin texturas ni triángulos extra.
- **(2) Laderas** (`materials.ts`, `animasProps.ts`, `animas.ts`): parches de color con borde duro en el material del terreno (hacia Sombra y hacia Ánima, ruido de mundo a 2–6 m) y `createRocks`: ~110 grupos de rocas pequeñas (0,3–1,3 m, Niebla arriba / Sombra en flancos) en **un único InstancedMesh** (+1 llamada, ~3 700 triángulos).
- **(3) Nubes**: ya tenían borde claro (`sky.ts`, commit cdb652a). No se tocaron.
- **Hydrogen**: una sola llamada. No pudo leer la ruta externa de `ejemplo1` y usó la copia del repo. Dijo que C7 seguía sin cumplirse: asfalto casi liso y laterales sin árboles grandes ni vallas. Arreglado lo barato (más contraste en rodadas/borde, más rocas y parches). Respuesta íntegra en `docs/release-v1/HYDROGEN_vs_referencias.md`.
- **Capturas** 390×844 @2x regeneradas (Lía+Hueso y Calavera Chispas+Medianoche).
- Verificación: `npm test` 191/191, bot «piloto automático» 1 passed, `npm run lint` 0, `npm run build` 0. `npm run medir`, Laguna: **54 llamadas · 89 762 triángulos** (≤ 90 / ≤ 110 000). `renderer.info` en capturas: 46–62 llamadas, 96 136–103 280 triángulos. `d-laguna` laguna 7,97 % / 7,37 % (≥ 6 %); morado 83–94 %, casi negro ≤ 1,66 %.
- Métrica proxy C7 «bloques planos relativo» en `a-salida`: de 46,4 % a 22,4 % (Lía). La «región plana mayor» apenas cambia (~31 %), porque la dominan el cielo y las colinas lejanas.

## Qué falta
- Prueba de fps en iPhone/Android: **pendiente de prueba en dispositivo**.
- C7 sigue siendo juicio visual; Hydrogen lo considera aún flojo en los laterales (árboles grandes y vallas en primer plano). Probado en T3 y revertido por tapar el campanario y la laguna.

## Bloqueos
- `git merge` denegado por la configuración (no necesario, árboles idénticos).
- `npm test` falla de forma intermitente por timeouts (10 s) en `track.test.ts` cuando el equipo va cargado; pasa con la máquina libre.
- Hydrogen no lee rutas fuera del workspace.

## Decisiones para Carlo
- ¿Seguir con C7 en los laterales (árboles grandes/vallas) rediseñando la colocación, o dar por bueno el asfalto y las laderas actuales?
- ¿Subir el timeout de los tests de pista (`track.test.ts`) para que no fallen con carga?

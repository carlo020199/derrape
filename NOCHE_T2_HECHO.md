ESTADO: COMPLETO

(Pendiente de que Carlo vea el PR; no se ha fusionado nada ni se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes.)

## Qué se ha hecho
- `git fetch`; la rama `release1/pulido-04` ya existía (contiene `origin/main` 8419c99) y el PR #37 está abierto contra `main`.
- **Revisión de a14612d (merge de Desván) y 75ccc6f.** Script nuevo `scripts/auditar-escena.ts` (sin WebGL) sobre Laguna y Ribera:
  - mallas duplicadas (misma geometría y matriz, e instancias): 0 (las `vallas-hueso-N` comparten geometría pero tienen instancias distintas);
  - suelos/superficies planas coincidentes de distinto material (z-fighting): 0; solo hay un `terreno` en 9 trozos, una laguna y una calzada;
  - materiales de igual aspecto con instancias distintas: 3 (nubes/colinas, ojos de calavera, árboles/rocas); tienen geometría distinta y no cambian las llamadas, se dejan;
  - `decorateAnimas` no duplica `groundBoostMesh` (Ánimas no pasa por `withDress`) ni los farolillos (los de Desván van en su rama);
  - imports muertos: ninguno (`lint` con `noUnusedLocals` limpio); sí había **exports muertos**: `boneToonMaterial` e `isShared` en `materials.ts`, eliminados (sin cambio visual; el commit 75ccc6f decía que ya no existían).
- **Capturas en modo fijo.** Dos ejecuciones seguidas de a–g, Lía y Calavera Chispas: **0,0000 %** de píxeles distintos en las 14 tomas. Las `seleccion-*` (garaje, sin modo fijo) varían 1,17 % / 0,83 % de píxeles (0,48 % / 0,13 % > 8/255) por la animación en tiempo real del piloto.
- `docs/release-v1/capturas/` regeneradas con el modo fijo (a–e, hojas, selección y `metricas.json` de ambos pilotos) y nueva carpeta `ribera/` (a, b, c y d con Lía). Vistas a mano: sin z-fighting visible en Ribera.
- Números: `npm run medir` (8 karts) Laguna 54 llamadas · 79 761 triángulos, Ribera 54 · 81 743. `renderer.info` en las capturas (4 karts): Lía 46–56 llamadas · 62 622–89 422 triángulos; Calavera 43–53 · 60 776–87 576. C3 (laguna en `d`): 7,56 % Lía, 7,23 % Calavera; en `b` 6,43 % y 6,09 %. Morado 82–94 %, casi negro ≤ 4,6 %.
- `npm test` 309 verdes, `npm run build` y `npm run lint` con código 0, bot «piloto automático» verde.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/scripts/auditar-escena.ts
- /workspace/derrape-release/apps/client/src/render/materials.ts (solo borra dos exports)
- /workspace/derrape-release/docs/release-v1/capturas/ (regeneradas) y /workspace/derrape-release/docs/release-v1/capturas/ribera/
- /workspace/derrape-release/medidas.json (clave `pulido04_t2`), /workspace/derrape-release/docs/release-v1/PENDIENTE.md
- /workspace/derrape-release/NOCHE_T2_HECHO.md; el anterior pasa a /workspace/derrape-release/NOCHE_T2_pulido03_HECHO.md

## Qué falta
- Fps en iPhone/Android (solo Carlo). Capturas de Ribera solo con Lía; las tomas usan los metros de la Laguna y no están afinadas para C1–C10 en Ribera.

## Cómo comprobarlo
- `npx tsx scripts/auditar-escena.ts laguna-de-las-animas ribera-de-las-animas`
- `npm run dev -w @derrape/client`; dos veces `VUELTA=0 npx tsx scripts/capturas-release.ts http://localhost:5173 /tmp/x lia` y comparar píxel a píxel.
- `npm test && npm run build && npm run lint`.

## Bloqueos
- Ninguno. `ERR_CONNECTION_REFUSED` en `erroresDeConsola` de las métricas: es el servidor de partida, que no se arranca para las capturas (igual que antes).

## Decisiones para Carlo
1. Las capturas del modo fijo son ya la referencia; las de T1 (reloj real) dejan de compararse.
2. ¿Afino las tomas de la Ribera (encuadre y C3) o basta con estas de comprobación?
3. En Ribera, en `d`, se ve una cuña morada translúcida junto a la calzada (a la izquierda del kart); parece sombreado del asfalto y no geometría sobrante (0 coplanares), pero no lo he aislado.

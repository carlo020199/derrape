ESTADO: COMPLETO

(Pendiente de que Carlo vea el PR; no se ha fusionado nada ni se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes.)

## Qué se ha hecho
- `git fetch`; la rama `release1/pulido-04` ya existía (contiene `origin/main` 8419c99) y el PR #37 está abierto contra `main`.
- **Revisión de a14612d (merge de Desván) y 75ccc6f.** Script nuevo `scripts/auditar-escena.ts` (sin WebGL) sobre Laguna y Ribera:
  - mallas duplicadas (misma geometría y matriz, e instancias): 0 (las `vallas-hueso-N` comparten geometría pero tienen instancias distintas);
  - suelos/superficies planas coincidentes de distinto material (z-fighting): 0; solo hay un `terreno` en 9 trozos, una laguna y una calzada;
  - materiales de igual aspecto con instancias distintas: 3 (nubes/colinas, ojos de calavera, árboles/rocas); tienen geometría distinta y no cambian las llamadas, se dejan;
  - `decorateAnimas` no duplica `groundBoostMesh` (Ánimas no pasa por `withDress`) ni los farolillos (los de Desván van en su rama);
  - **terreno sobre la calzada (rayos verticales cada 3 m y 7 laterales):** Laguna 0 de 3 486; **Ribera 120 de 3 418, hasta 10,6 m por encima del asfalto** → defecto real (ver más abajo), corregido;
  - imports muertos: ninguno (`lint` con `noUnusedLocals` limpio); sí había **exports muertos**: `boneToonMaterial` e `isShared` en `materials.ts`, eliminados (sin cambio visual; el commit 75ccc6f decía que ya no existían).
- **Defecto de Ribera encontrado y corregido.** La «cuña morada» de `d` era el flanco de la isla-colina del campanario (a 16 m del eje, radio 30 m, cima 14 m sobre el agua): tapaba 63–90 m de calzada (visible en `a-salida`, la carretera se metía en una colina) y asomaba por el asfalto. Aislado ocultando mallas una a una (desaparece al ocultar un trozo de `terreno`). Arreglo en `terrainHeightField` (`animas.ts`): la colina sube como mucho 0,6 m por metro desde el borde de la calzada. Tras el arreglo: Ribera 0 de 3 418 muestras malas (margen mínimo 0,893 m); Laguna idéntica (0 y mismo margen; capturas a–e 0,0000 % frente a las anteriores). Tests 309, build, lint y bot siguen en verde.
- **DALI C1–C10 leídos** (`/workspace/derrape-look-ejemplos/DALI_direccion_arte.md`, sección 3). Laguna (oficial, modo fijo): C2 morado 82–94 %, casi negro ≤ 4,6 %; C3 7,56 % / 7,23 % en `d`; C10 54 llamadas y 79 761 triángulos con 8 karts (límite 120 / 150 000). Ribera (orientativo, a–d con Lía): C2 morado 91–94 %, casi negro ≤ 1,1 %; C5 6–20 farolillos grandes; C3 0,5–0,6 % (esas tomas no encuadran el río; el criterio es de la Laguna). C1, C4, C6, C8, C9 no han cambiado desde la evaluación completa de `docs/release-v1/evidencia/EVIDENCIA.md` (no se ha tocado el modelo de pilotos, cielo ni vallas) y no se han reevaluado hoy.
- **Capturas en modo fijo.** Dos ejecuciones seguidas de a–g (incluye a–e), Lía y Calavera Chispas: **0,0000 %** de píxeles distintos en las 14 tomas; Ribera a–d repetida: 0,0000 %. Las `seleccion-*` (garaje, sin modo fijo) varían 1,17 % / 0,83 % de píxeles (0,48 % / 0,13 % > 8/255) por la animación en tiempo real del piloto.
- `docs/release-v1/capturas/` regeneradas con el modo fijo (a–e, hojas, selección y `metricas.json` de ambos pilotos) y nueva carpeta `ribera/` (a, b, c y d con Lía). Vistas a mano: sin z-fighting visible en Ribera.
- Números: `npm run medir` (8 karts) Laguna 54 llamadas · 79 761 triángulos, Ribera 54 · 81 743. `renderer.info` en las capturas (4 karts): Lía 46–56 llamadas · 62 622–89 422 triángulos; Calavera 43–53 · 60 776–87 576. C3 (laguna en `d`): 7,56 % Lía, 7,23 % Calavera; en `b` 6,43 % y 6,09 %. Morado 82–94 %, casi negro ≤ 4,6 %.
- `npm test` 309 verdes, `npm run build` y `npm run lint` con código 0, bot «piloto automático» verde.

## Revisión adicional (Ribera)
- **C1–C10 sobre las capturas de Ribera (vistas a mano, `ribera/a-salida`, `b-recta`, `c-curva`, `d-ribera`):** C1 pasa (kart ≈ 32 % del ancho, centro ≈ 64 % de la altura, horizonte ≈ 38 %, cámara en picado con cabeza entera); C2 pasa (medido); C3 no aplica en estas tomas (0,5–0,6 %: el río solo asoma a la izquierda; es criterio de la Laguna); C4 pasa (luna circular ≈ 14 % del ancho en `b`, degradado sin bandas, nubes más claras arriba); C5 pasa (≥ 6 farolillos cálidos en `b`, faros emisivos); C6 pasa en `b` (≥ 8 postes-calavera con cuerda a la izquierda, bordillo bicolor y línea Espectro), en `c` solo ~4 y el botón de objeto tapa uno; C7 a ojo pasa (árboles, colinas y vallas en los dos laterales; proxy 6,8–12,8 %, ver propuesta de arriba); C8 (selección de pilotos) y C9 (dientes a 1×) no dependen del circuito y no se han tocado; C10 54 llamadas · 81 743 triángulos con 8 karts. Resultado orientativo: pasaría con los opcionales C4, C5, C6; Ribera no es el objetivo del release.
- **Efecto visual del arreglo de la colina:** comparadas `a-salida` y `d-ribera` antes/después: la carretera ya no entra en la colina y la cuña de `d` desaparece; Laguna 0,0000 % de diferencia. Fuera de las tomas a–d no he recorrido la vuelta entera de Ribera.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/scripts/auditar-escena.ts
- /workspace/derrape-release/apps/client/src/render/materials.ts (solo borra dos exports) y /workspace/derrape-release/apps/client/src/render/animas.ts (límite de la colina)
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
3. El arreglo de la colina cambia el terreno de Ribera (la colina del campanario queda más empinada junto a la calzada y deja de cubrirla). Revisa a ojo `ribera/a-salida.png`: el campanario ahora se ve más bajo.

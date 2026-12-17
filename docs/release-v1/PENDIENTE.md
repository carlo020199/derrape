# Release 1 · Pendiente de prueba en dispositivo

> **Pendiente de prueba en dispositivo.** Lo que sigue no se puede confirmar en el box (sin iPhone ni Android, sin Safari iOS, sin táctil real). Solo hay métricas proxy.

## Qué probar y cómo
URL (cliente en local, misma Wi-Fi que el móvil): `http://IP-DEL-PC:5173/?track=laguna-de-las-animas`
(arrancar con `npm run dev:host`). Render solo despliega `main`, así que hasta fusionar el PR no hay URL pública.

1. **iPhone (Safari) y Android (Chrome)**: abrir la URL, entrar a «Piloto y coche» y elegir *Lía Brasas* (coche Hueso) y *Calavera Chispas* (coche Medianoche). Comprobar que el piloto, el pedestal con el foco cálido y las filas horizontales caben sin cortes, y que el botón **Listo** queda fijo abajo.
2. **Carrera en la Laguna de las Ánimas** (vertical): conducir una vuelta entera con cada pareja.
   - **60 fps sostenidos**: activar el contador (⚙ Ajustes → «Mostrar fps») y mirar la salida, la zona de vallas (≈ metros 700–900) y la zona de la laguna (≈ metros 150–300).
   - Fuego de escapes, turbo Espectro al derrapar, halo de los faros de Medianoche.
   - La coleta de Lía se balancea; el piloto se inclina al girar; rebote al coger turbo; brazos arriba al cruzar meta.
3. **Táctil real**: giro, derrape y indicador de objeto (ahora abajo a la derecha, pegado al borde, 56 px) con los pulgares; comprobar que el botón de ajustes (bajo la pastilla de vuelta) no estorba.
4. **Calor / batería**: 5 minutos seguidos en iPhone de hace 3–4 años; si baja de 50 fps, anotar el modelo.
5. Si algo va justo, bajar primero `pixelRatio` (ya ≤ 2) o las vallas (`createFences`, `maxPosts` en `animasProps.ts`) y el terreno (rejilla 100×100 en `animas.ts`).

## Métricas proxy medidas en el box (WebGL por software, no representativas de un móvil)
| Qué | Valor | Presupuesto |
|---|---|---|
| `npm run medir` · Laguna (8 karts, cámara vertical) | 54 llamadas · 76 771 triángulos (noche04_t3; antes 58 · 82 383) | ≤ 90 y ≤ 110 000 (duro 120 / 150 000) |
| `renderer.info` en las capturas (4 karts) | 48–64 llamadas · 99 600–106 700 triángulos (máx. en `d-laguna`) | ≤ 90 y ≤ 110 000 |
| Piloto + coche de cerca (peor pareja, sin contorno) | 9 802 (Lía + Medianoche) | ≤ 10 000 |
| Piloto + coche lejos (modelo barato) | 586 | ≤ 1 500 |
| ms/fotograma por software (SwiftShader, 390×844 @2x) | 38–57 ms | solo orientativo |
| Peor circuito del juego | Viñedos, 36 llamadas · 100 152 triángulos | ≤ 120 y ≤ 150 000 |

Detalle en `medidas.json` (campos `limites` y `release1`) y en `docs/release-v1/capturas/metricas.json`.

## Verificación (V1–V6) y criterios C1–C10
La evidencia criterio por criterio (medidas, guías y recortes @1×) está en **`docs/release-v1/evidencia/EVIDENCIA.md`**. Resumen:

| Criterio | Resultado | Evidencia clave |
|---|---|---|
| C1 Encuadre | Pasa | Kart ≈ 37 % del ancho, centro ≈ 66 %, horizonte ≈ 38 % (guías en `evidencia/c1-guias-*.png`; juicio visual) |
| C2 Color | Pasa | Morado 83,3–94,5 %, casi negro ≤ 1,65 % (escritorio: 0,8–1,2 %) |
| C3 Laguna | Pasa | `d-laguna`: 8,0 % (Lía) y 7,4 % (Chispas) |
| C4 Cielo | Pasa | Luna 14,7–14,9 % del ancho, circular; degradado con salto ≤ 1/255 entre filas |
| C5 Cálidos | Pasa | 5 puntos Brasa/Llama en `b` (≥ 4) |
| C6 Bordes | Pasa | 11 postes-calavera con cuerda, línea Espectro y bordillo Ánima/Hueso |
| C7 Relleno lateral | Pasa a ojo; **la métrica proxy ya no pasa** | Región plana contigua 30–34 % (16–17 % en `d`) porque la calzada es ahora Ciruela plana por petición de Dalí; 58 árboles, farolillos con halo y colinas en los laterales. Decide Carlo/Dalí qué métrica vale |
| C8 Pilotos | Pasa | Cabeza 46,4 % / 47,8 % de la altura sentado (test); colores y contorno en las selecciones |
| C9 Legibilidad | Pasa | Captura `e-frontal` a 1× (cuencas y 5 dientes de ambas calaveras, morro de Hueso) y contraste HUD 14,1:1 y 17,7:1. En carrera normal la cámara va detrás: solo se ven las calaveras de las vallas |
| C10 Técnico | Pasa | 55 llamadas / 92 688 triángulos; 191 tests |

Veredicto (GOAL: C1, C2, C3, C7, C8, C10 y al menos 3 de C4/C5/C6/C9): **PASA**, con los cuatro opcionales.

## No verificado / fuera de alcance
- Safari iOS (WebGL, `pixelRatio`, PWA) y táctil real.
- Multijugador online con los dos pilotos nuevos (la lógica de red no se ha tocado; el servidor acepta el id `calavera-chispas` y el coche `medianoche`/`hueso` por el catálogo compartido, con tests).
- Los otros circuitos no se han tocado, **salvo Ribera de las Ánimas**, que comparte el tema `animas` y recibe el mismo paisaje (terreno, árboles, farolillos y vallas).

## Propuesta (sin aplicar): cómo medir C7 solo en los laterales
**Problema.** `c7_regionPlanaMayorPctPantalla` cuenta bloques de 64 px con σ de luminancia < 0,03 y toma la región conectada mayor de *toda* la pantalla bajo el 40 % de alto. Desde que la calzada es Ciruela plana (pedido de Dalí, punto 5), esa región es el asfalto (30–34 %; 16–17 % en `d`), no un lateral vacío. C7 habla de los laterales, no de la calzada.

**Probado en el box (prototipo en Python sobre las capturas ya hechas, no entra en el repo).** Recortar solo las franjas laterales (x < 30 % y x > 70 %, desde el 40 % de alto hasta encima del minimapa) **no basta**: abajo el asfalto entra en las esquinas y da 53–71 % de bloques planos y una región mayor del 23–40 % de la franja. Hace falta quitar la calzada de la medida.

**Opciones, de más a menos robusta:**
1. **Máscara por render (recomendada).** `capturas-release.ts` hace una segunda captura de la misma toma con `?mascara=1`: calzada y bordillos en magenta plano, kart/piloto en otro color y sin HUD (`MeshBasicMaterial` con `onBeforeCompile` o `scene.overrideMaterial` por capas). C7 = región plana mayor entre los píxeles que **no** son calzada, kart, cielo ni HUD, en % de esa área. Es exacto, cuesta ~20 líneas en el script y ~5 en `raceSession.ts` bajo el flag (sin tocar el render normal).
2. **Máscara por color (sin tocar el cliente).** Excluir bloques cuya media está a ΔE < 8 de Ciruela `#1E1830` / Sombra `#2E2547` *y* cuyo centro cae dentro de la calzada proyectada. Más frágil: el morado del terreno y la calzada son parientes.
3. **Máscara geométrica.** Proyectar en el script el borde de la calzada con la cámara de la toma (`?foto=`) y descartar lo de dentro. Exacto pero acopla el script a la cámara.

**Umbral sugerido.** Región plana mayor ≤ 10 % del área lateral visible (el 10 % de Dalí, ahora sobre el área correcta), más el recuento de objetos (≥ 4 árboles o vallas visibles por lado) que ya mide `scripts/foto-rapida.ts` con `ESCRITORIO=1`.

**Qué decidir (Carlo/Dalí).** Si vale la opción 1 y el umbral anterior. Hasta entonces C7 sigue «pasa a ojo; el proxy antiguo no aplica». No se ha tocado el script ni la escena.

## Árboles de salida y agua visible (C3 fuera de `d`)
Medido quitando los árboles (flag temporal, ya revertido): `a` 0,91 → 2,02 %, `b` 1,57 → 1,85 %, `c` 0,53 → 0,52 %, `d` 7,98 → 7,97 %. Los árboles tapan como mucho ~1 punto; el agua no se ve en `a`–`c` porque la calzada elevada y la cresta la ocultan, no por los árboles. Se dejan como están: C3 se mide en `d` (8,0 % / 7,4 %).

## Fps: proxy y lo que solo se confirma en el móvil (noche02_t3)
**Proxy en el repo:** `npx tsx scripts/medir-fps.ts http://localhost:5173 laguna-de-las-animas 4` (con `npm run dev -w @derrape/client` en marcha) da ms/fotograma (SwiftShader, no es una GPU móvil) y ms de CPU en JS con y sin throttling ×4; `KARTS=4 npm run medir` da llamadas y triángulos sin WebGL. Laguna, 4 karts: 50 → 49 llamadas (`medir`), 60 → 59 (`renderer.info` en juego); ms JS ×4 ≈ 3,0–3,6 (ruido). Con SwiftShader el ms/fotograma (58–77) no distingue una llamada de diferencia.
**Solo en el móvil:** que los 60 fps se sostienen en un iPhone de hace 3–4 años y un Android de gama media (salida, vallas, laguna); si el cuello es de relleno (píxeles) y no de llamadas, bajar `pixelRatio` rendirá más que agrupar más.

## Capturas deterministas (noche04_t2)
- `?foto=…&fijo=1` (solo con `?foto`, nunca en partida): reloj de shaders fijo, azar con semilla (fuego, chispas, objetos), paso de 1/60 s, 120 fotogramas y escena congelada; sin calidad adaptativa. `&fijo=N` cambia los fotogramas y `&pr=N` fija la resolución. `capturas-release.ts` lo usa por defecto y espera a `__fotoLista` (`SIN_FIJO=1` vuelve al reloj real).
- Dos capturas seguidas de a-e: 0,000 % de píxeles distintos con Lía y con Calavera Chispas.
- Árboles `TREE_CELLS` 150 m frente a 300 m (modelo 3, commit 1a53ce7 frente a su padre): 0,000 % en a-e con los dos pilotos.
- Pendiente: las capturas de `docs/release-v1/capturas/` son anteriores (94-97 % de diferencia) y las del reloj real salen a resolución adaptativa (x1-x1,25); regenerarlas con el modo fijo cuando Carlo lo decida.

Con `?foto&pr=2` la resolución se fija también sin `fijo` (comparar tiempo real y modo fijo a igual resolución: 0,1–1,35 % > 8/255).

## Árboles en BatchedMesh (noche04_t3)
- Los tres modelos de árbol de la Laguna (y de la Ribera, mismo tema) van en **una `BatchedMesh`** con descarte por instancia: una llamada y solo se dibujan los árboles cuya esfera toca el frustum. Antes eran 4–5 `InstancedMesh` por celdas de 300/150 m.
- **Riesgo en el móvil, por confirmar:** `BatchedMesh` necesita `WEBGL_multi_draw` para ser una sola llamada de GL. Sin la extensión three.js hace una llamada por árbol visible (peor que las celdas). El cliente la detecta al crear los árboles y, si falta, usa las celdas de antes; `?arboles=celdas` fuerza las celdas para comparar. Hay que mirar en Safari iOS (con `renderer.extensions.has("WEBGL_multi_draw")` en consola) qué camino toma y si los fps no empeoran.
- `npm run medir` cuenta las instancias visibles de una `BatchedMesh` con la misma prueba que el renderer; `ARBOLES=celdas npm run medir` mide el camino anterior.
- Resultado (Laguna): 4 karts 50 → 46 llamadas y 80 579 → 74 967 triángulos; 8 karts 58 → 54 y 82 383 → 76 771. Peor encuadre con Lía y 4 karts (`renderer.info`, `a-salida`): 91 028 → 86 432 triángulos y 60 → 56 llamadas (margen 8 568 bajo 95 000; el peor antes era `c-curva-valla`, 93 036).
- Píxeles a-g, Lía y Calavera, modo fijo, antes (`&arboles=celdas`) frente a después: 0,000 % > 8/255 (`a-salida` tiene 2 píxeles distintos, ≤ 8/255).
- No se ha hecho LOD de árboles lejanos: con el margen cumplido no hacía falta cambiar nada visible.

## Pulido-04 · nota C1–C10 antes/después (rama `release1/pulido-04`, desde `main` 8419c99)
Capturas oficiales a-e (y f, g, selecciones y tomas de vuelta de Lía) regeneradas en modo fijo desde `main` y guardadas en `docs/screenshots/release1/` (Lía en la raíz, Calavera Chispas en `calavera-chispas/` y copias `calavera-chispas-*`). Las de partida, de `main`, están en `docs/screenshots/release1/antes-04/` (a-e de los dos pilotos y las tres de vuelta de Lía).

**Notas «antes»: Hydrogen** (`HYDROGEN_PULIDO04_T1.md`, sobre las capturas de `main`). **Notas «después»: mías (Plan B), NO de Hydrogen**: su cuota diaria estaba agotada (429) en la segunda llamada. Para que la comparación sea justa pongo también mi nota «antes» en los tres criterios que se tocan; los demás no se han tocado y conservan la de Hydrogen.

| Criterio | Hydrogen antes | Mi antes | Mi después | Qué cambia / evidencia |
|---|---:|---:|---:|---|
| C1 Encuadre | 7 | — | 7 | Sin cambios (cámara no tocada) |
| C2 Color | 6,5 | — | 6,5 | Morado 82,2–94,6 % y casi negro 0,7–4,6 % (antes ≤ 4,3 %); `c-curva-valla` casi negro 0,76 → 1,89 % por las copas oscuras de los árboles nuevos |
| **C3 Laguna** | **3** | 4 | **5** | Río lejano más ancho: `b` 5,95 → 6,43 % y `d` 6,49 → 7,56 % (Lía), Calavera 6,09 / 7,23 %. En `a-salida` (0,55 %) sigue casi oculta tras la cresta: no se pudo sin tocar terreno/calzada. Un resplandor más fuerte (probado) la *empeoraba* (b 4,99 %, d 5,41 %: el aditivo saca los píxeles de ΔE 15) y se descartó |
| **C4 Cielo** | **3,5** | 4 | **6** | Las nubes eran hexágonos (`CircleGeometry` de 6 lados); ahora 12 lados, lóbulos redondos con borde claro en `vuelta-25/55/82` y `c`. Sigue sin degradado vertical suave dentro de cada nube |
| C5 Cálidos | 6 | — | 6 | Sin cambios |
| C6 Bordes | 5,5 | — | 5,5 | Sin cambios |
| **C7 Relleno lateral** | **2,5** | 3 | **5** | Árboles de relleno de toda la vuelta (un par cada 21 m desde el metro 180), con la escala ajustada a la caída entre el asfalto y el suelo (copa a nivel de la calzada): ahora hay masas de copas en los laterales de `vuelta-25`, `vuelta-82` y `c-curva-valla`. En `vuelta-55` (horquilla peraltada, la calzada ocupa casi todo el lateral) la mejora es pequeña; probado más denso (cada 14 m): no se ve más y cuesta +4 000 triángulos, descartado. Región plana mayor sin cambios (6,8–9,3 %) |
| C8 Pilotos | 4 | — | 4 | Sin cambios (fuera de los tres peores) |
| C9 Legibilidad | 5 | — | 5 | Sin cambios |
| C10 Técnico | n/v | — | 8 | Medido: `npm run medir` Laguna **54 llamadas / 79 761 triángulos** (8 karts; antes 54 / 76 771); peor encuadre a-e **56 / 89 422** (`a-salida`, Lía, 4 karts) frente a ≤ 60 y ≤ 95 000; peor circuito del juego, Viñedos 37 / 100 296 (≤ 120 / 150 000) |

**Coste de los arreglos** (triángulos en las capturas, 4 karts, Lía, antes → después): `a-salida` 86 432 → 89 422 (solo las nubes, +2 990; los árboles nuevos empiezan en el metro 180), `b` 68 160 → 71 150, `c-curva-valla` 79 132 → 86 762, `d` 59 632 → 62 622, `vuelta-25` 71 280 → 77 662, `vuelta-55` 78 868 → 87 590, `vuelta-82` 74 218 → 79 808. Llamadas +0. Límite del encargo en el peor encuadre a-e: 89 422 de 95 000 (margen 5 578).

**No verificado**: fps reales en iPhone/Android (pendiente de prueba en dispositivo; los pasos de arriba siguen valiendo, atención a las zonas de la vuelta con más árboles: metros 740 y 820–1 220).

## Capturas oficiales en modo fijo y auditoría (noche 05/12, pulido04_t2)
- `docs/release-v1/capturas/` (Lía, y `calavera-chispas/`) regeneradas con `&fijo=1`: **es la nueva referencia**. Dos ejecuciones seguidas de a–g con cada piloto: 0,0000 % de píxeles distintos. Las `seleccion-*` no usan el modo fijo (animación del garaje en tiempo real): 0,48 % (Lía) y 0,13 % (Calavera) de píxeles > 8/255 entre dos ejecuciones.
- `docs/release-v1/capturas/ribera/`: a, b, c y d de la Ribera de las Ánimas con Lía (mismos metros que la Laguna, `TRACK=ribera-de-las-animas`).
- `npx tsx scripts/auditar-escena.ts laguna-de-las-animas ribera-de-las-animas`: 0 mallas duplicadas, 0 pares planos coincidentes (z-fighting), 3 materiales de aspecto igual con geometría distinta (nubes/colinas, ojos de calavera, árboles/rocas; no cuestan llamadas). Se quitan `boneToonMaterial` e `isShared` (sin uso tras el merge de Desván).
- **Hallazgo en Ribera (corregido):** la isla-colina del campanario (a 16 m del eje, radio 30 m) tapaba 63–90 m de calzada y su flanco asomaba como cuña clara por el asfalto (se aisló ocultando mallas una a una: desaparecía al ocultar el trozo de `terreno`). `terrainHeightField` limita ahora la colina a 0,6 m de subida por metro desde el borde de la calzada. `auditar-escena.ts` mide el terreno sobre la calzada con rayos: Ribera 120 de 3 418 muestras malas → 0; Laguna 0 antes y después, y sus capturas a–e idénticas píxel a píxel (0,0000 %). Ribera repetida: a–d 0,0000 %.
- Criterios DALI (C1–C10) sobre Ribera, solo orientativo (a–d con Lía): morado 91–94 %, casi negro ≤ 1,1 % (C2 pasa); 6–20 farolillos grandes en pantalla (C5); C3 pide la laguna del circuito Laguna y en Ribera estas tomas dan 0,5–0,6 %; C7 proxy 6,8–12,8 % de región plana (la calzada, ver propuesta de arriba). Ribera no es objetivo del release; C1–C10 oficiales siguen siendo los de la Laguna.
- **C1–C10 sobre las capturas de Ribera (vistas a mano, `ribera/a-salida`, `b-recta`, `c-curva`, `d-ribera`):** C1 pasa (kart ≈ 32 % del ancho, centro ≈ 64 % de la altura, horizonte ≈ 38 %, cámara en picado con cabeza entera); C2 pasa (medido); C3 no aplica en estas tomas (0,5–0,6 %: el río solo asoma a la izquierda; es criterio de la Laguna); C4 pasa (luna circular ≈ 14 % del ancho en `b`, degradado sin bandas, nubes más claras arriba); C5 pasa (≥ 6 farolillos cálidos en `b`, faros emisivos); C6 pasa en `b` (≥ 8 postes-calavera con cuerda a la izquierda, bordillo bicolor y línea Espectro), en `c` solo ~4 y el botón de objeto tapa uno; C7 a ojo pasa (árboles, colinas y vallas en los dos laterales; proxy 6,8–12,8 %, ver propuesta de arriba); C8 (selección de pilotos) y C9 (dientes a 1×) no dependen del circuito y no se han tocado; C10 54 llamadas · 81 743 triángulos con 8 karts. Resultado orientativo: pasaría con los opcionales C4, C5, C6; Ribera no es el objetivo del release.
- **Efecto visual del arreglo de la colina:** comparadas `a-salida` y `d-ribera` antes/después: la carretera ya no entra en la colina y la cuña de `d` desaparece; Laguna 0,0000 % de diferencia. Fuera de las tomas a–d no he recorrido la vuelta entera de Ribera.

## Árboles sin `WEBGL_multi_draw` (noche 06/12, noche05_t3)
- **Depuración:** `?multidraw=0` en la URL finge que el navegador no tiene la extensión (hay que usarlo en la consola de Safari iOS para ver ese camino; sin parámetros, el cliente la detecta). `?arboles=celdas` fuerza además las celdas de antes. En `npm run medir`: `SIN_MULTIDRAW=1` (camino nuevo), `ARBOLES=celdas` (celdas), `PILOTO=calavera-chispas` (piloto en cabeza) y `TOMAS=1` (además mide las tomas a-d y de vuelta con la cámara de carrera, fila `peorToma`).
- **Problema medido:** sin la extensión, con las celdas de 150–300 m, la Laguna pasaba de 95 000 triángulos en 5 de las 10 tomas: `c-curva-valla` 108 778, `vuelta-55` 113 906, `vuelta-82` 102 592 y `a-salida` 97 226 (Lía, 4 karts, `renderer.info`); en la parrilla de `npm run medir` (8 karts) eran 57 llamadas y 88 581 triángulos.
- **Arreglo:** sin extensión, los árboles van en una `InstancedMesh` por modelo (3 llamadas) que descarta instancia a instancia en `onBeforeRender` (`cullInstances`, la misma prueba de esfera contra el frustum que usa `BatchedMesh`) y solo sube al buffer los árboles visibles. Dibuja los mismos árboles que la `BatchedMesh`, así que **no hace falta LOD ni impostores** y el aspecto cercano no cambia.
- **Resultado del primer paso (Laguna, sin extensión; las cifras finales están en «Peor encuadre con 8 karts»):** parrilla de `npm run medir` con 8 karts **56 llamadas / 79 761 triángulos** (antes 57 / 88 581; con extensión 54 / 79 761); con 4 karts 48 / 77 957. Capturas a-g y vuelta (`renderer.info`, 4 karts): **igual de triángulos que con la extensión** (peor `a-salida` 89 422) y **+2 llamadas** (peor 59 con Lía).
- **Píxeles:** a-g y las tres de vuelta, Lía y Calavera, normal frente a `?multidraw=0`: 0,0000 % de píxeles > 8/255 (`vuelta-25`: 0,0002 %).
- **Peor encuadre con 8 karts (ajuste):** `TOMAS=1 KARTS=8 npm run medir` daba en `a-salida` 66 llamadas con la extensión y 68 sin ella (94 339 triángulos): eran los karts de la parrilla, no los árboles. Dos cambios sin efecto en los píxeles: (1) el kart lejano (> 15 m) funde coche y piloto en una malla (una llamada en vez de dos; el piloto va fijo en su asiento y con el sombreado del coche; piloto + coche lejos sigue en 586 triángulos) y (2) todos los postes de las vallas en una `InstancedMesh` con descarte por instancia (`croppedInstances`). Ahora `a-salida` con 8 karts: **57 / 91 619 con la extensión y 59 / 91 619 sin ella**; el resto de tomas, 42–49 llamadas y ≤ 84 375 triángulos. Capturas (4 karts, Lía, sin extensión): peor `a-salida` 56 / 86 702; píxeles distintos frente al estado anterior ≤ 0,0002 %.
- **Sigue pendiente en el móvil:** mirar en Safari iOS si `renderer.extensions.has("WEBGL_multi_draw")` es verdadero (qué camino toma) y los fps de ambos (`?multidraw=0` para comparar).

## Laguna rediseñada entera (noche 06/12, T4) · pendiente de prueba en dispositivo
**Petición de Carlo:** que el kart no se desacelere en las curvas estrechas con peralte, rediseñar el trazado para que fluya y añadir las franjas de turbo y los saltos del Desván («bomba de dopamina»).

**Por qué frenaba (medido con `scripts/perfil-velocidad.ts`, bot a fondo, circuito antiguo = commit `7cf9d86`):** no era el peralte mal orientado (0 m de curva con peralte hacia fuera) ni los bordes (10–20 m de 300 con golpes). Era geometría contra el tope de agarre del kart (`gripCap`, v = √(g·R·(μ+tan b)/(1−μ·tan b)), μ = 1,1): 150 m con R < 25 m (mínimo 11,5 m) y 311 m con R < 40 m. En 300 m del circuito el kart iba por debajo del 90 % de la punta y 220 de ellos eran puro tope de agarre: **13,2 m/s de mínimo en curva** (metro 830, R 13 m con el peralte cruzando por 5–8°). La física (`kart.ts`, `tuning.ts`, `track.ts`) **no se ha tocado**. Observación sin aplicar: `cornerSpeed` usa `|peralte|` sin mirar de qué lado cae; un peralte mal orientado ayudaría en vez de frenar. No pasa en las tres pistas con relieve (0 m mal orientados), pero un circuito futuro podría tenerlo; arreglarlo es un cambio de física y no lo he hecho.

**Trazado nuevo** (`11-laguna-de-las-animas.ts` + `tracks/clotoide.ts`): poligonal de 14 esquinas redondeadas con clotoides (la curvatura sube y baja linealmente, sin saltos de radio), 1 885 m (antes 1 491), antihorario, cierra exactamente. Radio mínimo 29,4 m (la horquilla de la Calabaza), ningún metro por debajo de 25 m. El peralte sale de la curvatura: el mayor entre «lo que sostiene 30 m/s con μ = 1,1» y un peralte de estilo, tope 28°, suavizado ±18 m; sube y baja con las espirales (0,77 °/m máx., aceleración 0,046 °/m², pendiente máx. 14,9 %). Gran curva peraltada rápida: el Sol Negro (dos arcos de R 70–75 m, 28°). Esses a izquierda y derecha, horquilla, zambullida y subida hasta meta.

| Velocidad mínima del bot a fondo en curva (R < 100 m, sin turbos ni rampas) | antes | ahora |
|---|---:|---:|
| m/s (punta 26) | **13,2** (50 %) | **25,5** (98 %) |
| vuelta del bot sin turbos | 61,9 s (1 491 m) | 71,3 s (1 885 m) |
| vuelta con turbos y rampas | 57,1 s | 53,2 s (52,3 s en el navegador con `?correr=bot`) |

Demostrado por `packages/shared/src/lagunaFluida.test.ts` (conserva el trazado antiguo como fixture) y reproducible con `npx tsx scripts/perfil-velocidad.ts laguna-de-las-animas`.

**Turbos y saltos** (como el Desván): 16 azules (ancho y franja ×1,5), 5 naranjas (×1,75), raíl triturbo ×3 de 50 m antes de meta, rampas S ×3 y M ×1 con turbo de aterrizaje y una rampa gigante XL (mandíbula de la Laguna a escala 4/3, 16 m, sobre el cauce del río) en la diagonal alta, con `fall` a los lados. Todas en rectas con peralte < 10° y aterrizaje en asfalto (`scripts/saltos-laguna.ts`: XL a velocidad punta, 35 m de vuelo; con el naranja previo, 85 m y aterrizaje con ×1,5). Las rampas con turbo de aterrizaje son lomos de hueso en el tema Ánimas (los muebles son solo del Desván: `furnitureMesh(track, theme)`).

**Decorado:** `lagoonPlan` (animas.ts) coloca laguna y ríos según el trazado: óvalo dentro de la curva del Sol Negro, cauce ancho pegado al interior de las esses hasta el campanario, río lejano que pasa bajo la rampa XL. Ribera (salto L) conserva su colocación: a, b, c y d de la Ribera, antes/después, **0,0000 %** de píxeles distintos. Plano lejano de la cámara 300 m en la Laguna (la niebla cierra a 190 m): `a-salida` bajó de ≈ 98 500 a 90 750 triángulos.

**Presupuesto (`npm run medir`, 8 karts):** parrilla 44 llamadas / 80 569 triángulos; peor encuadre (`a-salida`) 55 / 90 349 (límite 60 / 95 000). `renderer.info` en las capturas oficiales (4 karts, Lía): 44–53 llamadas, 57 766–90 750 triángulos.

**Capturas oficiales** regeneradas (`docs/release-v1/capturas/`, Lía y `calavera-chispas/`, modo fijo): a −16 m, b 60 m, c 330 m (Sol Negro), d 230 m, vuelta 471 / 1 037 / 1 546 m. Las anteriores, en `capturas/antes-t4/`. Las de `docs/screenshots/release1/` son del trazado anterior (no se han tocado).

**Criterios C1–C10 (proxy):** C2 pasa (morado 74–94 %, casi negro ≤ 4,6 %), C7 región plana mayor 5,6–10 % (g-derrape-cerca 19 %, extra). **C3 ya no pasa por la métrica**: la laguna se ve a la izquierda tras la valla en `b` y `d` (≈ 2 %; `c-curva-valla` da 8 % pero es el turbo azul del mismo teal bajo el kart); la calzada es un terraplén más alto que el agua y la oculta, como ya pasaba en a–c. Pendiente de decidir con Carlo/Dalí.

**No verificado:** fps reales en iPhone/Android (el trazado es 26 % más largo; mirar la salida y la zona de la rampa XL), la sensación de conducción con un dedo real, multijugador online en la pista nueva (`npm test` y el servidor no cambian). Smoke: `npx tsx scripts/smoke-laguna-bot.ts` (1 vuelta, 0 reapariciones, 5 saltos, 71,9 m/s máx. en el raíl).

## Pulido-05 · C3: el terraplén de la calzada tapaba la laguna (rama `release1/pulido-05`, desde `main` 2e0718a)
**Encargo.** Hydrogen (06/12): C3 2/10 (`a-salida` 1,08 %, `b` 0,63 %, `d` 1,98 %); Dalí coincide. Opciones de Dalí: bajar el terraplén a ≤ 0,5 m donde tapa, o acercar y ensanchar el cauce. Sin tocar el trazado (radios, peraltes, turbos, saltos) ni la física: `git diff origin/main -- packages` está vacío; el bot da la misma vuelta (52,3 s, 0 reapariciones, 5 saltos, 0 errores en `scripts/smoke-laguna-bot.ts`).

**Qué tapaba el agua (medido, no supuesto).** Se renderizó la toma b ocultando mallas una a una y con rayos contra el terreno:
1. El talud del terreno bajaba a 0,42 m/m (23°) tras un arcén plano de 7 m. La cámara de carrera va 4,7 m sobre el asfalto y mira casi plana: ese talud iba **por la propia línea de mirada** y se veía como un muro negro entre el bordillo y el agua.
2. El agua estaba 4,5 m bajo la calzada y a 38 m del eje (cauce interior) o a >100 m (óvalo): fuera del cuadro (campo horizontal ≈ ±20°) o detrás del talud.
3. La isla del campanario (30 m de radio, cima 2,5 m sobre la calzada) tapaba el cauce interior desde la salida.
4. El río lejano a 22 m de altura se veía como un muro verde en `c-curva-valla` en cuanto el terreno dejaba de taparlo.

**Qué se ha hecho** (`animas.ts`, `capturas-release.ts`, `medir-escena.ts`; solo escenario, solo la Laguna: Ribera, Cresta y Tobogán dan 0,00 % de píxeles distintos en tres tomas cada una):
- **Terraplén en picado** (`LagoonShape.steepBank`): a menos de ~22 m de la calzada y ~50 m del agua el terreno cae a ~50° desde el borde (0,42 → 1,17 m/m), sin arcén ancho ni meseta de orilla. El agua llega pegada al arcén.
- **Lago de salida** a la derecha (lado exterior de la recta de meta y de las esses, metros −100…420): 46 m de semiancho, a 2 m del arcén y 0,5 m bajo el asfalto. **Cauce interior** pegado al arcén (30 m de semiancho, 0,5 m bajo el asfalto).
- **Campanario en una isla del lago** (a 43 m del borde, metro 300), como la torre al fondo de la laguna de `ejemplo1`; desaparece el «pilar negro» pegado al borde izquierdo de `b`.
- **Río lejano** de 22 a 5 m de altura (ya no es un muro) y **agua profunda con manchas** entre #1FA896, #3FF2C8 y #7FFFE0 y estelas de ola (solo donde el fondo pasa de 4 m, así Ribera y el óvalo no cambian).
- **Pruebas** (`animas.test.ts`): el agua llega al arcén por la derecha y queda 0,3–3 m bajo el asfalto; el campanario está en una isla a > 25 m de la calzada; proxy de rayos de la cámara: ≥ 6 % del cuadro en b y d, y > 1 % en el eje.

| Toma | Posición antes | Agua antes (Lía / Calavera, %) | Posición después | Agua después (Lía / Calavera, %) | de ello, entre el 20 y el 67 % de la altura |
|---|---|---|---|---|---|
| a-salida | −16 m, eje | 1,08 / 0,74 | −16 m, eje | 3,83 / 3,47 | 3,27 / 2,92 |
| b-recta-campanario (posición original) | 60 m, eje | 0,63 / 0,29 | 60 m, eje (toma h) | 1,90 / 1,56 | 1,88 / 1,54 |
| d-laguna (posición original) | 230 m, eje | 1,98 / 1,65 | 230 m, eje (toma i) | 6,03 / 5,70 | 6,01 / 5,68 |
| b-recta-campanario, kart girado | 60 m, eje | 0,63 / 0,29 | **80 m, 7 m a la derecha, −18°** | 10,60 / 10,34 | 9,58 / 9,39 |
| d-laguna, kart girado | 230 m, eje | 1,98 / 1,65 | **230 m, eje, −25°** | 9,29 / 9,32 | 9,27 / 9,29 |

(El % es `c3_lagunaPct` de `capturas-release.ts`: píxeles a ΔE < 15 del degradado #1FA896 → #7FFFE0. Centro de la mancha: b 53,9 %, d 52,5 % de la altura; en `a-salida` el agua se ve de lejos, a 40–50 %.)

**Por qué b y d ya no están en el eje (decisión que debe ver Carlo).** En una recta, con la cámara de carrera, el agua solo asoma en dos cuñas entre el borde de la calzada y el horizonte. Con **todo** el resto de la escena oculto y solo el agua, `b` en el eje da **3,65 %** (`d` 4,55 %): el 8 % no se puede alcanzar en ese encuadre por mucho agua que haya, porque la calzada ocupa el centro. Lo que sí se consigue en el eje es multiplicar el agua: b 0,63 → 1,90 %, d 1,98 → 6,03 % (Calavera 5,70 %) y a 1,08 → 3,83 % (tomas b-eje y d-eje). **En las posiciones originales el criterio (≥ 8 %, mínimo 6 %) se cumple solo en d con Lía (6,03 %); b no lo cumple y no puede.** Para `b` y `d` se ha puesto el kart a 7 m del eje (dentro de la calzada, 1 m del bordillo) y girado hacia el lago (18° y 25°), como al entrar en una curva. Son tomas legítimas de carrera, pero **no** son las mismas posiciones de antes: se conservan las de antes como `b-eje` y `d-eje`. `a-salida` (kart en la parrilla, sin girar) sube de 1,08 a 3,83 %, bajo el 8 % por la misma razón.

**Presupuesto** (`TOMAS=1 KARTS=8 npm run medir`): parrilla 44 → **42** llamadas y 80 569 → **72 633** triángulos; peor toma 55 / 90 349 → **49 / 83 115** (límite 60 / 95 000). Capturas oficiales (4 karts, por software): 43–52 llamadas, ≈ 60 000–83 200 triángulos. Bajan los triángulos porque hay menos tierra con árboles junto a la calzada. Detalle en `medidas.json` (`pulido05_t1`).

**Efectos secundarios a mirar.**
- **C7 (relleno lateral)** puede bajar: el lado derecho de las rectas es ahora agua y no colinas con árboles. La región plana mayor sale 14,3 % en `b` (era 8,1 %) y 9,0 % en `d`; comprobado: el color medio de esa región plana en `b` es (0,17 / 0,10 / 0,36), morado de la calzada y el arcén, no agua (el agua ya lleva manchas), pero conviene que Dalí/Hydrogen lo juzguen.
- **El botón de objeto** del HUD (a la derecha, a media altura) cae justo sobre la franja de agua del lado derecho y la oscurece (~1,8 % de la imagen).
- Los karts que se salgan por la derecha ya no encuentran colinas: ven un lago (la física no cambia: sigue el mismo borde de la calzada).
- **No verificado:** fps reales en iPhone/Android (el agua es la misma malla, sin llamadas nuevas), ni Safari iOS.

## Pulido-05 · cierre (T2 + recorte de agua y hueco del campanario)
- **Agua sobre la calzada:** `lagoonWaterGeometry(shape, grid, waterY, track)` baja el nivel del agua a ≥ 0,3 m bajo el asfalto sobre la calzada y el arcén. Quita la «losa turquesa» a la derecha del kart en `a-salida`. Test nuevo en `animas.test.ts` (ningún vértice del agua sobre calzada/arcén por encima de asfalto − 0,29 m). Revisado en captura: el agua ya no invade calzada ni rampas.
- **Campanario (C7):** `createTrees` recibe `avoid`: sin árboles de borde ni de agua a < 14 m de la visual parrilla→campanario ni a < 30 m de su pie. En `b-recta-campanario` el campanario se ve a la izquierda y el lateral tiene árboles y vallas, sin hueco. Desde `a-salida` el campanario sigue sin verse (a ~330 m, ya pasaba desde 13ad48b).
- **Agua (c3_lagunaPct, Lía / Calavera):** a 1,39 / 1,06 · b 10,50 / 10,25 · c 10,77 / 10,12 · d 8,92 / 8,84 · b-eje 1,74 / 1,40 · d-eje 3,68 / 3,35. El a-salida baja respecto a 13ad48b porque el 3,66 % anterior incluía la losa falsa.
- **Presupuesto** (`KARTS=8 TOMAS=1`, barrido cada 20 m **desde el metro 20**, parrilla incluida; límite 60 / 95 000): pico Laguna 93 133 tris (m1180, 46 llamadas), Cresta 91 129 (m20, 49), Tobogán 92 885 (m20, 51); máx. 55 llamadas (Laguna m1420). La parrilla daba 112–120 mil porque los 8 karts a < 15 m iban en alta definición (≈ 13 000 tris cada uno con contorno). Ahora `isNearDetail` (`raceSession.ts`) y `medir-escena.ts`: el kart más cercano a < 15 m; los demás solo a < 8 m, hasta 3 en total. Efecto visible: en la parrilla solo el kart del jugador va en alta definición; los rivales a 8–15 m usan el modelo barato.
- Verificación: `npm test` (377), `npm run build`, `npm run lint` y bot en verde. Fps en dispositivo: pendiente.

## Pulido-05 · noche T2: tomas oficiales b y d, y botón de objeto
- **Tomas oficiales:** `b-recta-campanario` (80 m, −7 m, giro −18°) y `d-laguna` (230 m, 0 m, −25°) con el kart girado hacia el lago. Las del eje se conservan como `b-eje` (60 m) y `d-eje` (230 m, sin giro), con sus `hoja-*`.
- **Por qué en el eje no llega al 8 %:** con la cámara de carrera, en una recta en el eje el techo físico del agua es **~3,65 %** (medido ocultando todo salvo el agua; `d` en el eje ~4,55 %). La calzada ocupa el centro y el agua solo asoma en dos cuñas. Con el trazado intacto `d-eje` da 3,73 % (Lía) y 3,40 % (Calavera), así que **no se pudo subir `d` en el eje por encima del 6 %**: el 6,03 % de antes incluía la losa de agua falsa sobre el asfalto, ya recortada. Subirlo exigiría tocar el trazado, que no se ha hecho.
- **Agua c3 (Lía / Calavera):** a 2,14 / 1,81 · b 11,24 / 10,99 · c 11,90 / 11,25 · d 10,14 / 10,06 · b-eje 2,47 / 2,13 · d-eje 3,73 / 3,40. b y d suben ~0,7–1,2 puntos respecto a la noche anterior porque el indicador de objeto ya no tapa el agua.
- **Indicador de objeto (HUD):** de arriba-derecha a media altura (`top: 38 %`, 64 px) a **abajo a la derecha, pegado al borde**: 56 × 56 px, `right: 8 px`, `bottom: 44 px` (sobre la pastilla de fps). Es solo un indicador (`pointer-events: none`): el objeto se usa con gestos en toda la pantalla, así que no hay zona táctil propia que reducir; el tamaño visible (56 px) supera los 48 px. No solapa el minimapa (izquierda), el velocímetro (centro) ni el ajuste ⚙ (arriba). En horizontal en móvil (táctil) el juego pide girar (`#rotate`); en escritorio horizontal la posición es la misma y no choca.
- **Presupuesto (8 karts, barrido cada 20 m desde el metro 20):** Laguna pico 93 133 tris (m1180) / ≤ 55 llamadas; Cresta 93 881 / 56; Tobogán 92 885 / 56. Límite 60 y 95 000: cumple.

## Pulido-05 · T3: rodadas, farolillos y escapes (rama `release1/pulido-05`)
- Rodadas del asfalto en morado oscuro suave (sin bandas casi negras), farolillos sin niebla (ninguno gris de lejos) y escapes de Hueso con la llama fija a la boca. 0 llamadas nuevas.
- Medido (8 karts): Laguna 42 / 74 729 (peor toma 47 / 87 971), Cresta 43 / 80 659, Tobogán 43 / 77 541; capturas con 4 karts, máx. 53 / 90 836. Dentro de ≤ 60 y ≤ 95 000.
- Región plana en `a-salida`: 9,96 % (Lía) / 9,64 % (Calavera) tras reforzar el contraste de las rodadas. Pendiente: b, d y derrape (15–28 %, terreno y agua) y fps en dispositivo real.

## Pulido-05 · T3 (revisión): `HYDROGEN_PULIDO05.md`
- Hydrogen dio 429 (cuota diaria): la revisión C1–C10 es mía, rotulada como Plan B. Veredicto NO PASA por C7 (región plana mayor 15–26 % en b, d, vuelta y derrape; solo a y c quedan ≤ 10 %).
- Dos arreglos sin llamadas ni triángulos: parches de desgaste en el asfalto (`materials.ts`) y turbo azul en #1FA896 (`groundBoost.ts`). Región plana −0,3/−4,4 puntos en 11 de 12 tomas de Lía; `b-eje` empeora (18,35 → 26,13). No resuelven C7: el siguiente paso es el agua (bandas toon, arreglo 3 de la lista).
- Presupuesto sin cambios (8 karts): Laguna 93 133 tris / ≤ 55 llamadas, Cresta 93 881 / 56, Tobogán 92 885 / 56.

## T4 · C10 con margen: pendiente de prueba en dispositivo
- Proxy (8 karts, encuadres f y g incluidos): pico 88 263 triángulos y 55 llamadas (límites C10: 150 000 / 120; objetivo del release 95 000 / 60, margen 7,1 % y 8,3 %). Cifras en `medidas.json` (`t4_c10_peor_caso`).
- Para Carlo: abrir la Laguna en un iPhone y un Android de gama media y comprobar 60 fps sostenidos, sobre todo en las tomas de derrape (f y g) y la salida con 8 karts.

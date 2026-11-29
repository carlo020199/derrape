# Hydrogen — diferencias de pilotos y karts (noche 29)

Origen: **Hydrogen real** (`gemini-4-hydrogen`, 1 llamada; un 503 interno reintentado por la CLI y resuelto). Entradas: `docs/release-v1/referencias/ejemplo1-3` (copias idénticas de las de `/workspace/derrape-look-ejemplos/`, porque la CLI solo lee dentro del workspace) y las capturas «antes» de `docs/screenshots/release1/antes/`.

Lista priorizada de diferencias (de mayor a menor impacto en lectura móvil y fidelidad a las referencias), centrada únicamente en **pilotos y karts**:

1. **Contorno sucio y mandíbula rígida en los pilotos (Expresividad)**
   - **Qué se ve:** En Lía y Calavera Chispas el *outline* negro crea manchas y líneas rotas alrededor de cuencas, nariz, dedos, costillas y pelo; además, la mandíbula es cuadrada/plana con dientes rectangulares rígidos (y el morro de *Hueso* repite esos dientes cuadrados).
   - **Qué debería verse:** Calaveras chibi redondeadas y amables («calaveras que sonríen», ref. 2 y 3), con mejillas suaves, nariz pequeña limpia y una sonrisa curva continua sin rejilla dental agresiva.
   - **Cambio concreto en modelo/material:** Redondear el mentón del cráneo y sustituir los dientes en bloque por una línea curva limpia pintada o hendidura suave; aplicar el *outline* `BackSide` solo a las mallas exteriores continuas (cráneo y silueta de tronco) y excluir ojos, nariz, boca, costillas, dedos y mechones interiores, usando ciruela noche (`#120F1E`) en lugar de negro puro.

2. **Falta de contraste de *Medianoche* y neumáticos sobre el asfalto (Legibilidad a tamaño de móvil / Colores)**
   - **Qué se ve:** En carrera, el kart *Medianoche* y las ruedas casi negras de ambos coches se funden con la pista violeta oscura y la sombra inferior; a tamaño móvil solo flotan las tiras naranjas laterales y las llamas.
   - **Qué debería verse:** Incluso el kart oscuro debe recortar al instante su carrocería y sus cuatro ruedas respecto al asfalto (ref. 1 y 3).
   - **Cambio concreto en modelo/material:** Aclarar la carrocería de *Medianoche* de `#1E1830` a `#2E2547`–`#46386B` con un ribete o panel superior de contraste (`#5B4E7A` o `#C8B597`), cambiar los neumáticos de negro puro a carbón azulado (`#2A2438`) y añadir aros de llanta anchos en brasa (`#FF6A1F`) o espectro (`#3FF2C8`) bien visibles en 3/4 trasero.

3. **Ruedas octogonales afiladas en lugar de neumáticos mullidos (Silueta / Legibilidad)**
   - **Qué se ve:** Las ruedas son cilindros de 8 caras muy angulosos y planos, con apariencia de bloques recortados en carrera y en selección.
   - **Qué debería verse:** Neumáticos anchos, gruesos y redondeados tipo juguete/chibi, con bisel lateral marcado y llanta hundida (ref. 1 y 2).
   - **Cambio concreto en modelo/material:** Subir los segmentos radiales a 14–16 con bisel en el hombro del neumático (perfil en toroide/chaflán suave), ensanchar ligeramente las ruedas traseras y dar mayor grosor al aro naranja/hueso de la llanta con bandas toon bien contrastadas.

4. **Chasis planos de caja frente a carrocería esculpida (Silueta)**
   - **Qué se ve:** *Hueso* parece una plataforma beige recta con tubos pegados y un cráneo plano delante; *Medianoche* es un bloque rectangular con un alerón fino de lámina.
   - **Qué debería verse:** Volúmenes gorditos, continuos y biselados (ref. 1 y 2), con guardabarros curvos abrazando el habitáculo y el emblema de calavera de *Hueso* integrado con suavidad en un parachoques liso.
   - **Cambio concreto en modelo/material:** Reemplazar prismas rectos por geometría con biseles amplios y pontones redondeados; en *Hueso*, modelar un parachoques frontal curvo y liso con la calavera en bajorrelieve limpio (sin dientes sobresalientes); en *Medianoche*, cambiar el alerón fino por un arco/cola trasero más grueso y curvo.

5. **Postura del piloto: «sentado encima» en vez de encajado en el kart (Silueta / Legibilidad)**
   - **Qué se ve:** Ambos pilotos van muy erguidos y altos, con torso largo y estrecho expuesto; en carrera desde atrás la cabeza parece flotar desconectada del coche.
   - **Qué debería verse:** Pilotos compactos metidos dentro del asiento envolvente, con cabeza grande ligeramente inclinada al volante y hombros arropados por el cockpit (ref. 1 y 2).
   - **Cambio concreto en modelo/material:** Bajar la altura del asiento/piloto un 15–25 %, acortar el torso para reforzar la proporción chibi (cabeza ≈ 45–50 % de la altura visible) y subir el borde lateral/trasero del cockpit alrededor de la cintura.

6. **Brillo de ojos y calidez del material hueso (Expresividad / Brillo de materiales)**
   - **Qué se ve:** Los ojos violetas de Calavera Chispas dentro de cuencas negras casi desaparecen en miniatura; además, el hueso de Lía y de *Hueso* luce algo grisáceo/apagado y plano.
   - **Qué debería verse:** Cuencas profundas con pupilas emisivas de alto contraste (ámbar `#FFB423` en Lía; brillo áureo/ánima/espectro muy luminoso en Calavera Chispas) y hueso cremoso cálido (`#F3E7D3` en luz, `#C8B597` en sombra).
   - **Cambio concreto en modelo/material:** Hacer las pupilas emisivas con centro claro casi blanco-amarillo/cian para que lean a 48 px; calibrar el `gradientMap` del `MeshToonMaterial` del hueso hacia tonos cálidos (`#F3E7D3` / `#C8B597`) y añadir una luz de relleno/borde suave que marque la curvatura del cráneo desde atrás.

7. **Pelo de Lía Brasas: bolas agrupadas frente a coleta fluida (Silueta / Expresividad)**
   - **Qué se ve:** En selección parece un gorro verde con dos bultos frontales y un moño rígido; en carrera desde atrás se ve un racimo de esferas cortado por líneas negras del contorno.
   - **Qué debería verse:** Flequillo curvo que enmarca la frente bajo una cinta morada limpia y una coleta alta ondulada cayendo hacia atrás con dinamismo (ref. 2), inconfundible en carrera.
   - **Cambio concreto en modelo/material:** Sustituir las esferas apiladas por 3–5 mechones curvos afilados en punta (*tapered ribbons/tubes*) orientados hacia atrás en la coleta y hacia los lados en el flequillo, con transición tonal de `#3FF2C8` (puntas) a verde azulado más oscuro en raíz y sin contorno interno entre mechones.

8. **Separación de valor entre traje, asiento y chasis (Colores / Legibilidad)**
   - **Qué se ve:** La sudadera de Lía (con cordones finos sueltos) y el torso de Calavera Chispas tienen casi el mismo tono oscuro que el respaldo y el chasis de *Medianoche*, perdiendo definición de hombros y brazos.
   - **Qué debería verse:** Lectura nítida por bloques de color entre piloto, asiento y carrocería (ref. 1 y 2).
   - **Cambio concreto en modelo/material:** Diferenciar valores en `MeshToonMaterial`: traje de Lía en morado medio (`#4B367C`) con dos botones llama (`#FFB423`) y sin cordones finos; asiento en tono distinto al chasis (`#2E2547` o respaldo en hueso); en Calavera Chispas, engrosar y aclarar las costillas (`#F3E7D3`) sobre torso `#2E2547`.

9. **Escapes traseros bajos y llamas monocolor (Silueta / Brillo de materiales)**
   - **Qué se ve:** En *Hueso* salen dos bocas rectas y bajas; en *Medianoche* la llama asoma detrás de la rueda sin tubo reconocible, con un resplandor naranja simple.
   - **Qué debería verse:** Doble tubo grueso elevado y angulado hacia atrás/afuera tras el asiento, rematado con fuego aditivo vibrante (ref. 2 y 3).
   - **Cambio concreto en modelo/material:** Subir e inclinar (~30–40°) dos tubos anchos biselados en gris hueso (`#C8B597`) a ambos lados del respaldo y componer los sprites aditivos con núcleo llama (`#FFB423`), cuerpo brasa (`#FF6A1F`) y chispas/punta espectral (`#3FF2C8`) en aceleración o en *Medianoche*.

10. **Llave inglesa poco visible y detalles parásitos en volante/faros (Silueta / Limpieza)**
    - **Qué se ve:** La llave inglesa de Lía queda pequeña y semioculta tras el respaldo; ambos karts tienen un cubo morado flotando sobre el volante y los faros de *Medianoche* parecen cilindros amarillos planos pegados delante.
    - **Qué debería verse:** La llave inglesa debe sobresalir como rasgo icónico en diagonal sobre el hombro en ambas vistas (ref. 2), con volante y faros integrados de forma limpia.
    - **Cambio concreto en modelo/material:** Escalar la llave inglesa ~1,6× en color `#F3E7D3` inclinándola claramente fuera de la silueta del asiento; reemplazar el cubo morado del volante por una tapa circular plana (`#2E2547`/`#FFB423`) y encastrar los faros de *Medianoche* en carcasas redondeadas con lente emisiva degradada (`#FFB423` → `#FF6A1F`).

---

## Qué se hizo con cada diferencia (noche 29)

| # | Estado | Detalle |
|---|--------|---------|
| 1 | **Corregida en parte; Hydrogen: «parcial»** | El contorno de Lía y Calavera Chispas pasa de casco escalado 1,04 a malla inflada 0,025 m por las normales (grosor uniforme, Noche `#120F1E`, medida de DALI), sin triángulos extra (`kartModel.ts`, `inflated()`; test actualizado). Hydrogen: «el contorno exterior sí está más limpio y uniforme», pero ve manchas oscuras en cuencas, nariz y dientes: son las cuencas y la nariz hundida que pide DALI (y los 4-5 dientes cuadrados), no contorno. No se tocan. |
| 2 | **Hecha (parcial)** | Medianoche: ribete de hombro, primero Niebla `#5B4E7A` y luego Hueso sombra `#C8B597` (más legible en carrera). El aclarado de neumáticos se descarta (DALI fija el neumático en `#141018`); además, en las capturas las ruedas oscuras ya contrastan con el asfalto `#3A3352`; aclararlas lo reduciría. |
| 3 | **Corregida; Hydrogen NO la acepta** | Causa real hallada con un recorte ampliado: el aspecto anguloso venía de la sección del neumático (que yo había bajado a 4 lados) y del aro de flanco de 12 lados. Ahora `kartSkins.ts`: neumático 6×16, aro de flanco 3×16 (y recortes en faros, llanta y buje de Medianoche para seguir ≤ 10 000: Lía+Medianoche 9 978). Evidencia: `docs/screenshots/release1/ruedas-antes-despues.png` (aro poligonal desaparecido, neumático más redondo). Hydrogen, a 390×844, sigue diciendo «No» y pide 24-32 segmentos y sombreado más suave; no cabe en el tope de 10 000. Desacuerdo abierto. |
| 4 | Pendiente | Rediseño de chasis: fuera del alcance de un cambio pequeño y del presupuesto de triángulos. |
| 5 | Pendiente | Bajar piloto/asiento exige iterar contra el cockpit; riesgo de solapes. |
| 6 | **Hecha (parte pupilas)** | Calavera Chispas: pupila Ánima más grande con núcleo Espectro (commit 2). Calidez del hueso no tocada. |
| 7–9 | Pendiente | Pelo en mechones, colores de traje, escapes: cambios mayores. |
| 10 | **Descartada (revertida)** | Se probó una tapa plana Llama en el volante, pero DALI_direccion_arte.md (kart «Hueso») pide «volante en Noche con un cubo en Ánima». Se revirtió. No existe «llave inglesa» en el modelo (la lista la supone). |

Como las dif. 1, 3, 4 y 5 no eran viables como cambio pequeño, las implementadas son 2 y 6, más el ajuste de contraste del ribete de la 2 (3 commits de cambio; el de la 10 se revirtió por contradecir DALI). Nota: la dif. 1 también choca con DALI, que pide «4-5 dientes cuadrados».

## Verificación con Hydrogen (1 llamada, tras los cambios)

1. Ribete Niebla: se nota poco en `e-frontal` y es imperceptible en cámara de carrera; mejora levemente la selección. Bajo contraste.
2. Pupilas: «se nota con claridad… mejora mucho la expresividad».
3. Tapa del volante: «mejora el conjunto», coherente con la dirección de arte; invisible desde la cámara trasera.

Veredicto de Hydrogen: aprobado con matices; en carrera real (cámara trasera) el impacto es mínimo y el ribete tiene poco contraste. Decisión de Carlo: ¿subir el ribete a Hueso sombra `#C8B597`?

> Corrección: la verificación de Hydrogen de arriba se hizo con el ribete Niebla y la tapa Llama; ambos se cambiaron después (ribete Hueso sombra, cubo Ánima restaurado). Las capturas actuales están en `docs/screenshots/release1/`. 

## Verificación final con Hydrogen (versión corregida, 1 llamada)

- Ribete Hueso sombra: «se nota tanto en selección como en carrera trasera… mejora claramente la lectura de silueta», coherente con la paleta.
- Pupilas con núcleo Espectro: se nota de inmediato en selección y plano frontal (no en cámara trasera); mejora la expresividad.
- Veredicto de Hydrogen: **aprobado**; el cubo Ánima del volante no se altera.

## Consultas posteriores sobre las diferencias 1-3 (Hydrogen real)

- Revisión de las justificaciones 1-3: dif. 1 **No** (ve rebabas de contorno y boca rígida); dif. 2 **Parcial** (acepta el ribete; la goma delantera sigue fundiéndose con el faldón en `e-frontal`); dif. 3 **No** (ruedas angulosas).
- Tras subir a 20 y luego 24 segmentos: sigue en **No** (mejora «mínima»). Queda registrado como desacuerdo abierto, no como resuelto.

- Tras el contorno uniforme (dif. 1): Hydrogen **acepta parcialmente** (exterior más limpio; persisten manchas internas de cuencas/nariz/dientes, que son geometría de DALI).

- Dif. 3 tras sección 6 lados + aro 16: Hydrogen **No** (a 390×844 el cambio le parece casi imperceptible). Con recorte ampliado el cambio sí se ve: `ruedas-antes-despues.png`. Más redondez exige subir el tope o suavizar normales (decisión de Carlo).

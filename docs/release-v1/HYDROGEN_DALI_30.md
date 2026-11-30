# Hydrogen · revisión de Dalí del 30/11 (cámara de d-laguna)

3 llamadas reales a `gemini-4-hydrogen` (sin Plan B, sin 429/503). Comandos con `@ruta` dentro del repo, p. ej.
`gemini -m gemini-4-hydrogen -p "Compara @docs/screenshots/release1/d-laguna.png con @docs/screenshots/release1/antes-30/d-laguna.png y @docs/release-v1/referencias/ejemplo1_2026-11-13.png …"`.
Hydrogen no es determinista: entre la 2.ª y la 3.ª llamada cambió de «Sí» a «No» el mismo punto (cámara alineada).

## Llamada 1 (d a 108 m, árboles grandes)
1. Cámara alineada: **Parcial**. 2. Kart sobre el asfalto: **Sí**. 3. 30-40 % del ancho: **Sí** (~36-38 %). 4. Picado y 3/4 de 8-12°: **Sí**. 5. Cuencas y dientes: **No (solo la nuca)**. 6. Árboles y valla en el 15 % lateral: **Parcial** (un árbol enorme invadía el cuadrante superior derecho).
→ Cambio: árboles de marco más pequeños y más hacia fuera.

## Llamada 2 (d a 112 m, c-curva-valla)
1. Alineada: **Sí**. 2. Kart sobre asfalto, ~35 %: **Sí**. 3. Picado y 3/4 ~10°: **Sí**. 4. Valla y árboles en el 15 % lateral: **Parcial** (en el 15 % derecho la valla se cortaba tras el tronco). 5. c-curva-valla: **Sí** (>12 postes con cuerda, bordillo con línea cian). 6. Cuencas y dientes: **No**.
→ Cambio: d pasa a 113,5 m (postes en ambos bordes del encuadre).

## Llamada 3 (d a 113,5 m, Lía y Calavera Chispas)
1. Alineada: **No** (el borde del asfalto cruza la mitad inferior: la pista gira a la izquierda justo delante). 2. Kart sobre asfalto y ~34 %: **Sí**. 3. Picado y 3/4: **Parcial** (más trasero que la referencia). 4. Valla y árboles en los dos 15 %: **Parcial** (valla en ambos; árbol solo a la derecha). 5. Cuencas y dientes: **Solo la nuca**.
Diferencias principales que señala: dirección de cámara/ángulo del piloto, y falta de luna, campanario y árbol izquierdo de encuadre.

## Lectura de Claude
- Alineación: la cámara mira a ~7° del rumbo de la pista (test), pero d está en la Ese del Sepulturero (la pista gira ~100° en 40 m): el borde exterior siempre cruza el encuadre.
- Árbol a la izquierda: allí está la laguna (`lagoonClear` rechaza árboles a < 8 m del agua); el árbol más próximo queda en el 20-45 %.
- Cuencas y dientes: con el piloto mirando al frente y la cámara detrás a 10° no se pueden ver. Con la cabeza girada ~90° hacia la cámara se asoma un ojo, pero el piloto mira fuera de la pista; no se ha dejado. Se leen en `e-frontal.png` (cámara delante).

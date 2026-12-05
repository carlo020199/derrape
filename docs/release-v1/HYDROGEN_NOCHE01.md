# Revisión C1–C10 de la tanda integrada (noche 01, T4)

> **Plan B: lista de Claude (NO es de Hydrogen).**
> Llamada a `gemini -m gemini-4-hydrogen` el 02/12/2026 hacia las 00:48 (hora de Madrid), con un reintento a los 60 s y otro a los 120 s:
> las tres devolvieron **429 `TerminalQuotaError: You have exhausted your daily quota on this model`**, es decir, la cuota diaria gratuita estaba agotada.
> No se repitió más (la regla permite como mucho 2 reintentos). El prompt preparado para Hydrogen está al final, por si Carlo quiere lanzarlo con la cuota renovada.

**Material revisado**
- Capturas 390×844 @2x de `docs/screenshots/release1/` (commit `8d6de5f`, Release 1 integrado):
  - Lía + Hueso: `a-salida`, `b-recta-campanario`, `c-curva-valla`, `d-laguna`, `e-frontal`.
  - Calavera Chispas + Medianoche: las mismas con prefijo `calavera-chispas-`.
- Referencias de `/workspace/derrape-look-ejemplos/`. En disco se llaman `ejemplo1_2026-11-13.png`, `ejemplo2_2026-11-20.png` y `ejemplo3_image.png`, no `ejemploN.png`.
- Criterios: `DALI_direccion_arte.md` §3. C2, C3 y C10 salen de `metricas.json` y de `medir-escena`; el resto se juzga a ojo.

**Muestras de color** (media de 9×9 píxeles, HSV)

| Zona | Juego (Lía, a-salida) | ejemplo1 |
|---|---|---|
| Calzada iluminada | #392174 · S 0,72 · V 0,45 | #30225A · S 0,62 · V 0,35 |
| Calzada, otra zona | #351E6C · V 0,42 | #1E1743–#211B49 · V 0,26–0,29 |
| Cielo, tercio superior | #553C97 · V 0,59 | #38226C · V 0,42–0,46 |
| Centro del agua (d) | #7EFEE8 · V 1,00 | — |

## 1. Nota por criterio (antes de los arreglos de T4)

| | Nota | ¿Pasa? | Evidencia |
|---|---|---|---|
| C1 Encuadre | 8 | PASA | En a y b el kart ocupa ~32 % del ancho y su centro cae al ~66 % de la altura. Se ven la cabeza entera y la pista; horizonte al ~40 %. Cámara centrada de T1. |
| C2 Color dominante | 9 | PASA | Medido: morado 87,4–94,2 %, casi negro 0,7–2,8 %. Sin gris neutro dominante. |
| C3 Laguna | 7 | PASA | Medido en d: 6,44 % (Lía) y 6,12 % (Calavera), justo por encima del 6 %. En a y b la laguna es solo una franja fina en el horizonte (0,5–0,6 %). |
| C4 Cielo | 8 | PASA | Luna circular de ~13 % del ancho en a y b. Degradado sin bandas y nubes con el borde superior claro. El cielo es más claro que el de ejemplo1, así que la luna destaca menos. |
| C5 Puntos cálidos | 6 | PASA (justo) | En a: farolillo grande a la izquierda, ventana del campanario y 2–3 pequeños; en b, 4–5 junto al campanario. Los lejanos salen apagados y con niebla, no Llama vivo como en ejemplo1. Los escapes y faros sí son lo más saturado del tercio inferior. |
| C6 Bordes | 8 | PASA | En c hay más de 10 postes-calavera con cuerda, bordillo bicolor y línea Espectro. |
| C7 Relleno lateral | 7 | PASA | Hay árboles o valla en los dos laterales de a, b y d. Región plana mayor medida: 6,5–9,0 % (≤ 10 %). En c, el lateral izquierdo inferior es calzada. |
| C8 Pilotos | 8 | PASA | Coleta Espectro de Lía y ojos Llama, kart Hueso con morro de calavera (e). Calavera con kart oscuro y faros Llama (e). Outline Noche visible. |
| C9 Legibilidad | 7 | PASA | Dientes y cuencas legibles en e y en las calaveras de la valla (c). Desde atrás (a y b) la cara de Calavera apenas se ve. HUD Texto sobre Ciruela, con contraste alto. |
| C10 Técnico | 10 | PASA | 54 llamadas y 78 755 triángulos con 4 karts (62 y 80 559 con 8). 303 tests en verde. |

**Nota global: 7,8/10. Veredicto: PASA** (cumple C1, C2, C3, C7, C8 y C10, y 4 de C4, C5, C6 y C9).

## 2. Diferencias con ejemplo1/2/3, por impacto visual

1. **La calzada está demasiado clara y saturada** (a, b, c, d; los dos pilotos). Ocupa ~45 % de la pantalla con V ≈ 0,42–0,45, frente a 0,26–0,35 en ejemplo1. Por eso el kart, el bordillo y la laguna destacan menos que en la referencia.
   → Bajar el emisivo Ánima prof. del asfalto (hoy 0,2, que aporta casi toda su luz).
2. **Los farolillos lejanos están apagados por la niebla** (a, b). En ejemplo1 todos son puntos Llama vivos con halo; aquí los que están a más de ~50 m se tiñen de #4A3F66, porque el cuerpo es `MeshBasicMaterial` con niebla (el halo ya va sin niebla).
   → Quitar la niebla del cuerpo emisivo del farolillo.
3. **El cielo del tercio superior es más claro que en ejemplo1** (a, b, e). V 0,59 frente a ~0,44: la luna y los farolillos recortan menos.
   → Que el cenit Ciruela llegue antes (`skyDeep.rise`).
4. **La laguna apenas se ve en a y b** (0,5–0,6 % de píxeles). En ejemplo1 es el foco del plano medio. Arreglarlo es trazado o cámara; fuera del alcance de T4.
5. **Las rodadas oscuras son muy anchas y largas** (a, b, c). Rayan toda la calzada en franjas paralelas; en ejemplo1 la calzada es casi lisa. Está ligado a C7 (romper el plano), así que no se toca sin medir.
6. **La ventana del campanario es un disco naranja grande con aro** (a, b). Se lee como un planeta; en ejemplo1 son ventanas pequeñas.
7. **El lateral izquierdo de c es solo calzada y talud**. Sin árboles cerca de cámara, se ve más vacío que ejemplo1.
8. **Las colinas del horizonte son una banda plana gris lavanda** (a, b, e). Es el color de niebla #4A3F66 que pide Dalí; ejemplo1 tiene capas de colinas más saturadas.
9. **La cara de Calavera Chispas no se ve desde atrás** (a, b de Calavera). Es normal con la cámara detrás, pero en ejemplo1 se ve la calavera de tres cuartos.
10. **El botón de objeto (cuadro Brasa) deja ver la escena a través**. En ejemplo1 tiene fondo y un icono; es HUD, no es de T4.

## 3. Centro del agua
**Sí: el centro se ve casi blanco-menta (#7EFEE8, V 1,0) y plano, al borde de «quemado».** Es el #7FFFE0 que pide Dalí, y la regla de T4 es no cambiarlo, así que queda como decisión para Carlo (ver `NOCHE_T4_HECHO.md`).

## 4. Arreglos elegidos en T4 (como mucho 3)
Al final, los puntos **1** (calzada), **3** (cielo) y **6** (campana del campanario). No se tocan la cámara ni el agua.
El **2** (farolillos sin niebla) se probó y se descartó: a ojo era idéntico y los píxeles cálidos solo subían +1–2 %, porque los farolillos visibles están a menos de 50 m.
El antes y el después están en `NOCHE_T4_HECHO.md`.

## Prompt preparado para Hydrogen (no llegó a ejecutarse)
Se ejecuta desde `/tmp/t4h` con `--skip-trust`, adjuntando con `@` `criterios.md`, `ejemplo1-3.png` y las 10 capturas a–e.
Pide: una tabla de nota 0–10 por criterio con evidencia y veredicto; hasta 10 diferencias ordenadas por impacto, con un arreglo pequeño sin tocar la cámara; y una línea sobre si el centro del agua se ve quemado.

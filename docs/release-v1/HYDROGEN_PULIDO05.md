# Revisión C1–C10 · pulido-05 T3 (08/12/2026)

**Dos lecturas.** (1) **Hydrogen** (`gemini -m gemini-4-hydrogen`, 21:50 Madrid, a la segunda llamada; la primera, a las ~21:10, dio 429 de cuota). Vio `ejemplo1`, `ejemplo2`, `DALI_direccion_arte.md` y 10 capturas de `a5a8551` (antes de los dos arreglos de esta noche; copias en `/tmp/hyd5/`). Su respuesta está íntegra al final, tal cual. (2) **Mi lectura** (la primera sección de abajo), con las cifras de `metricas.json` y `medir-escena`. Donde discrepan, está anotado.

## Mi lectura
### Nota C1–C10 (Lía; Calavera Chispas da lo mismo ±0,5)

| Criterio | Nota | Pasa | Evidencia |
|---|---:|---|---|
| C1 Encuadre | 8 | Sí | Kart ≈ 33 % del ancho, centro ≈ 64 % de la altura, horizonte ≈ 35–39 % en a, b, c, d y Cresta. En a, b y vuelta solo se ve la nuca. |
| C2 Color | 9 | Sí | Morado 72–94 % en carrera; casi negro 0,6–1,0 % (e-frontal 4,4 %, bajo el 5 %). |
| C3 Laguna | 7 | Sí (b y d) | Agua: b 11,2 %, d 10,1 % (kart girado hacia el lago), c 11,9 % (incluye el turbo azul, no es toda agua); a 2,1 %, b-eje 2,5 %, d-eje 3,7 % (techo físico en el eje, ver `PENDIENTE.md`). La mancha llega al tercio medio (b: 10,5 % en tercio medio-superior). |
| C4 Cielo | 7 | Sí | Luna de 13 % del ancho en a; degradado limpio; nubes con borde superior claro. En Cresta-700 la luna sale cortada por el borde. |
| C5 Cálidos | 7,5 | Sí | a: 14 farolillos grandes (b: 4, d: 4); ninguno gris de lejos; escapes de Hueso con llama fija. |
| C6 Bordes | 7 | Sí | En c se leen ≈ 12 postes-calavera con cuerda, bordillo bicolor y línea Espectro; el turbo ya no tiene cuñas moradas. Postes de tamaño pequeño. |
| C7 Relleno lateral | 5,5 | **No** | Laterales con árboles, colinas o valla en todas. Pero la región plana mayor sale 9,0–9,6 % en a (bien), 7,2 % en c, y **14,9–15,2 % en b, 14,9 % en d, 17–19 % en vuelta y 22–26 % en derrape** (medida de 16 px; es la calzada cercana entre rodadas más el agua). |
| C8 Pilotos | 8 | Sí | `seleccion-lia`: cabeza grande, ojos Llama, coleta Espectro, kart Hueso con morro de calavera; Calavera Chispas con kart oscuro y faros Llama; outline Noche. |
| C9 Legibilidad | 5,5 | No | HUD con buen contraste. En carrera solo se ve la nuca; cuencas y dientes solo en selección y en `e-frontal`. |
| C10 Técnico | 8 (provisional) | Sí | Peor encuadre con 8 karts: Laguna 93 133 tris (≤ 55 llamadas), Cresta 93 881 / 56, Tobogán 92 885 / 56 (límite 95 000 / 60). Tests, build, lint y bot en verde. Fps en iPhone: pendiente de Carlo. |

**Veredicto: NO PASA.** Falla el obligatorio **C7** (región plana > 10 % en b, d, vuelta y derrape) y C9 no llega; cumplen C1, C2, C3, C8, C10. Opcionales: C4, C5, C6 sí, C9 no (3 de 4).

### Las 5 diferencias principales frente a la revisión del 06/12 (C3 2, C6 4, C7 5)
1. **C3 2 → 7.** El agua pasa de 0,6 % (b) y 1,9 % (d) a 11,2 % y 10,1 %, porque las tomas oficiales b y d miran con el kart girado hacia el lago y el terraplén ya no la tapa. En el eje (b-eje, d-eje) sigue en 2,5–3,7 %: no se arregló sin tocar el trazado.
2. **C6 4 → 7.** En c hay ≈ 12 postes con cuerda (el 06/12: 0) y el turbo ya no hace z-fighting con el bordillo (`LIFT` 0,13 m + polygonOffset).
3. **C7 5 → 5,5, con matiz.** Los laterales ya no están pelados (árboles en a, b, c, d), pero la región plana mayor **empeora** en b y d (14,9–15,2 % frente a 8,1 % y 9,0 %), porque el lado derecho pasó de colinas a agua lisa. Con los arreglos de esta noche baja 0,3–4,4 puntos en 11 de 12 tomas de Lía; sigue por encima del 10 %.
4. **C5 6,5 → 7,5.** Los escapes de Lía llevan llama (el 06/12 eran dos puntos), los farolillos lejanos ya no se ven grises (sin niebla) y a tiene 14 grandes.
5. **Asfalto / C2: rodadas.** El 06/12 eran 4–5 bandas casi Noche que dominaban el suelo; ahora son dos bandas anchas por carril, en morado oscuro suave, con casi negro ≤ 1 %. Morado en d: 83,9 % (era 88,9 %: más rodada, algo menos de morado puro; sigue ≫ 55 %).

### Lista de arreglos (de esta revisión), por impacto/coste
| # | Arreglo | Impacto | Coste | Triángulos / llamadas |
|---|---|---|---|---|
| 1 | Parches de desgaste en la calzada cercana para romper la región plana (C7), en el shader | Medio | Bajo | 0 / 0 |
| 2 | Turbo azul en Espectro oscuro #1FA896: menos deslumbre y menos confusión con el agua | Bajo | Bajo | 0 / 0 |
| 3 | Agua con bandas toon de ondas (C7 en b y d, a la derecha del kart) | Medio | Medio | 0 / 0 |
| 4 | Giro de cabeza del piloto de 10–12° en recta (C9) | Bajo: de espaldas el giro no enseña la cara; haría falta un 3/4 de cámara | Medio | 0 / 0 |
| 5 | Luna entera en Cresta-700 (fijar la luna al rumbo de la cámara) | Bajo | Medio | 0 / 0 |
| 6 | Más farolillos en las curvas de Cresta | Bajo | Medio | + (instancias) |
| 7 | Arco de `vuelta-25` con textura y cuencas | Bajo | Medio | + |
| 8 | Quitar o mover los farolillos grandes que quedan detrás de «VUELTA» (c) | Bajo | Bajo-medio | 0 / 0 |

**Elegidos: 1 y 2** (los más baratos sin tocar pista, física ni bot y sin subir llamadas ni triángulos). Se probó también limitar el tamaño de los farolillos cercanos (arreglo 8): sin efecto (los de c no están cerca, solo son grandes en pantalla), se descartó y no está en el código.

### Qué se cambió y cuánto sirvió
- `materials.ts` (asfalto de Ánimas): parches alargados de desgaste (+18 % / −14 % de luminosidad, ≈ 20 m × 2 m, borde corto, se desvanecen de 40 a 70 m). Región plana mayor, Lía, antes → después: a 9,96 → 9,02 · b 15,55 → 15,24 · c 7,47 → 7,16 · d 16,80 → 14,93 · e 14,62 → 13,38 · f 28,62 → 24,27 · g 26,13 → 23,64 · d-eje 19,91 → 19,60 · vuelta-25 19,91 → 18,98 · vuelta-55 19,60 → 17,42 · vuelta-82 21,15 → 17,73; **b-eje empeora, 18,35 → 26,13** (la región plana pasa a ser otra zona de la calzada). Mejora modesta: **no resuelve C7**.
- `groundBoost.ts`: base del turbo azul en #1FA896. El agua medida en c baja solo 0,3 puntos (11,86 → 11,59) porque el detector usa también ese tono; el cambio es visual.
- Calavera Chispas: región plana a −0,3/−5 puntos (a 9,64 → 9,02, d 15,87 → 13,69, f 28,31 → 23,33), b-eje 18,35 → 25,82.
- Morado, casi negro, agua, llamadas y triángulos de las capturas: sin cambios apreciables (agua ±0,3).

## Respuesta de Hydrogen (íntegra)

**Notas de lectura.** Los nombres de archivo que propone para los arreglos (`src/juego/camara.ts`, `src/circuito/laguna.ts`…) no existen en el repo: son suposiciones suyas (los reales están en `apps/client/src/render/`). C10 lo da «sin datos» porque no se le pasó la salida de `medir-escena`; mide 93 133 / ≤ 55 (ver arriba).

### 1) Tabla de revisión C1–C10

| Criterio | Nota (0-10) | Estado | Evidencia (citando archivos) |
|---|---:|---|---|
| **C1 · Encuadre** | 5 | **NO PASA** | El tamaño del kart (30-35 % del ancho), su centro vertical (~64-72 %) y el ligero picado mostrando la cabeza completa cumplen en `lia-a-salida.png`, `cal-a-salida.png`, `lia-c-curva-valla.png`, `lia-d-laguna.png` y `lia-vuelta-55.png`. Sin embargo, en `lia-a-salida.png` y `cal-a-salida.png` el horizonte cae demasiado bajo (~43-44 % de altura, frente a ~35-38 % en `ejemplo1.png`), y por delante del piloto apenas queda calzada/paisaje visible (~12-16 % de altura hasta el horizonte en `lia-a-salida.png`, `lia-b-recta-campanario.png` y `cresta-700.png`, muy por debajo del 40 % pedido). |
| **C2 · Color dominante** | 8 | **PASA** | En todas las capturas de carrera (`lia-a-salida.png`, `cal-a-salida.png`, `lia-b-recta-campanario.png`, `lia-c-curva-valla.png`, `lia-d-laguna.png`, `lia-vuelta-55.png`, `cresta-700.png`) predomina claramente la gama morada/violeta (>60 % entre cielo, asfalto, árboles y colinas), sin superficies grises dominantes y con negros muy contenidos (<5 %, limitados a ruedas, outlines y troncos en `lia-a-salida.png`). |
| **C3 · Laguna** | 4 | **NO PASA** | En `lia-a-salida.png` y `cal-a-salida.png` (`a`) la laguna apenas asoma como una cuña pequeña a la derecha (<3-4 % de pantalla) y no se ve de frente ni serpentea hacia el campanario como en `ejemplo1.png`. En `lia-b-recta-campanario.png` (`b`) y `lia-d-laguna.png` (`d`) supera el 6 % de píxeles (~15-18 %), pero **no alcanza el tercio superior** (se corta por debajo del ~40 % de altura), carece de orilla oscura `#1FA896` y espuma marcada, y en `lia-b-recta-campanario.png` el campanario ni siquiera se ve (en su lugar aparece una flecha gris vertical a la izquierda). |
| **C4 · Cielo** | 8 | **PASA** | En `lia-a-salida.png` y `cal-a-salida.png` la luna es circular y mide ~14 % del ancho (dentro del 10-16 %). El degradado de Ciruela a Niebla no presenta bandas en ninguna captura (`lia-a-salida.png`, `lia-c-curva-valla.png`, `lia-vuelta-55.png`). Las nubes muestran el borde superior más claro que el inferior en todas las capturas, aunque lucen más planas y geométricas que en `ejemplo1.png`. |
| **C5 · Puntos cálidos** | 8 | **PASA** | En `lia-a-salida.png` y `cal-a-salida.png` hay ~18-20 farolillos en Llama/Brasa, y en `lia-b-recta-campanario.png` unos 5-6 (≥4). En todas las vistas de carrera (`lia-a-salida.png`, `cal-a-salida.png`, `lia-b-recta-campanario.png`, `lia-c-curva-valla.png`, `lia-d-laguna.png`, `lia-vuelta-55.png`, `cresta-700.png`) los escapes traseros emiten llamas aditivas saturadas en Llama/Brasa en el tercio inferior (nota: en `lia-a-salida.png` un farolillo tapa parcialmente la luna y los chevrones de turbo bajo el kart compiten en saturación). |
| **C6 · Bordes** | 8 | **PASA** | En `lia-c-curva-valla.png` (`c`), `lia-vuelta-55.png`, `lia-b-recta-campanario.png` y `cresta-700.png` se distinguen >15 postes-calavera en Hueso unidos por cuerda, el bordillo bicolor alterno y la línea Espectro en el borde exterior. Como defecto menor, en `lia-d-laguna.png` sobresale un faldón oscuro de la calzada sobre el agua a la derecha. |
| **C7 · Relleno lateral** | 4 | **NO PASA** | En `lia-b-recta-campanario.png` ni el 15 % izquierdo (calzada y cielo con una flecha gris) ni el 15 % derecho (agua plana y un farolillo) tienen árboles, colinas ni valla. En `lia-d-laguna.png` el 15 % derecho es casi todo agua plana de la laguna sin árboles, colinas ni valla, y dicha lámina ocupa >15 % con variación tonal mínima. En `cresta-700.png` y `lia-vuelta-55.png` el margen izquierdo queda muy pobre frente a `ejemplo1.png`. |
| **C8 · Pilotos** | 7 | **PASA** | En `lia-seleccion-lia.png` y `cal-seleccion.png` las cabezas cumplen el 45-50 % de la altura sentado; Lía lleva coleta Espectro, ojos Llama y kart Hueso con morro de calavera; Calavera Chispas lleva kart oscuro con faros Llama; ambos muestran outline en Noche y sus siluetas son distinguibles por la coleta. Aun así, respecto a `ejemplo2.png`, en `lia-seleccion-lia.png` y `lia-e-frontal.png` el flequillo de Lía parece una visera rígida con costuras negras del outline, su sonrisa se ve sucia/dentada y la carrocería del kart Hueso es más cuadrada y con ruedas más pequeñas. |
| **C9 · Legibilidad** | 4 | **NO PASA** | El texto del HUD (`1º`, `VUELTA 1/3`, `0:00.00`, `0 km/h`) supera holgadamente el contraste 4,5:1 sobre fondo oscuro en todas las capturas (`lia-a-salida.png`, `cal-a-salida.png`, etc.). Sin embargo, **los dientes no se leen en ninguna captura de carrera a @1x**: los pilotos van de espaldas (`cal-a-salida.png`, `lia-a-salida.png`, `lia-c-curva-valla.png`) y los postes-calavera (`lia-c-curva-valla.png`, `lia-vuelta-55.png`, `cresta-700.png`) son esferas diminutas con dos manchas oscuras por cuencas y sin dentadura ni mandíbula legible como en `ejemplo1.png`. |
| **C10 · Técnico** | 0 *(sin datos)* | **NO PASA** *(no verificable)* | No se adjunta salida de `scripts/medir-escena.ts` (draw calls ≤120, triángulos ≤150k con 8 karts), resultado de tests ni confirmación de fps reales en iPhone por Carlo; no es verificable desde las capturas. |

**Veredicto global: NO PASA.**  
Según `DALI.md`, deben aprobarse todos los criterios obligatorios (**C1, C2, C3, C7, C8, C10**) y al menos 3 de **C4, C5, C6, C9**. Aquí cumplen **C2, C4, C5, C6 y C8**, pero fallan **C1, C3, C7, C9** y falta la verificación de **C10**. Debe repetirse la tanda sobre **C1, C3, C7, C9 y C10**.

---

### 2) Lista de 8 arreglos priorizados (sin añadir triángulos ni draw calls)

1. **Ajustar altura, picado y FOV de la cámara de carrera**  
   - **Archivo probable:** `src/juego/camara.ts` (o `src/escena/camaraSeguimiento.ts`)  
   - **Impacto:** Alto  
   - **Coste estimado:** Bajo  
   - **Detalle:** Subir la cámara y aumentar ligeramente el picado para situar el horizonte entre el 32 % y el 36 % en recta y salida (`lia-a-salida.png`, `cal-a-salida.png`, `cresta-700.png`), manteniendo el kart entre el 65 % y el 72 % y liberando >40 % de pista y paisaje por delante (C1 y ayuda directa a C3).

2. **Reencuadrar la laguna en shader/UVs para que serpenteé desde salida hasta el campanario y corregir el faldón de pista**  
   - **Archivo probable:** `src/circuito/laguna.ts` y `src/shaders/lagunaShader.ts` (o `src/circuito/calzada.ts`)  
   - **Impacto:** Alto  
   - **Coste estimado:** Medio  
   - **Detalle:** Reajustar el trazado/UV del plano existente de la laguna para que se vea de frente en `a)` (`lia-a-salida.png`) y suba visualmente hacia el tercio superior en `b)` y `d)` (`lia-b-recta-campanario.png`, `lia-d-laguna.png`), acentuando en el fragment shader el borde `#1FA896` y la espuma animada `#7FFFE0` para eliminar el aspecto plano (C3, C7). Recortar/ocultar el faldón negro que sobresale sobre el agua en `lia-d-laguna.png`.

3. **Redistribuir instancias existentes de árboles, colinas y faroles hacia ambos márgenes (15 % izq/der) y corregir la recta del campanario**  
   - **Archivo probable:** `src/circuito/decorado.ts` y `src/circuito/campanario.ts`  
   - **Impacto:** Alto  
   - **Coste estimado:** Bajo  
   - **Detalle:** Sin crear nuevas instancias ni draw calls, mover árboles y montículos ya instanciados para enmarcar los dos laterales (15 % izq/der) en `lia-b-recta-campanario.png`, `lia-d-laguna.png` y `cresta-700.png` (C7). Eliminar o reubicar la flecha gris vertical que aparece a la izquierda en `lia-b-recta-campanario.png` y alinear el campanario al fondo de esa recta.

4. **Añadir textura/UV facial legible (cuencas, nariz y dientes) a los postes-calavera y orientarlos hacia la pista**  
   - **Archivo probable:** `src/circuito/vallas.ts`  
   - **Impacto:** Alto  
   - **Coste estimado:** Bajo  
   - **Detalle:** Mapear una textura compartida (sin subir triángulos ni draw calls del `InstancedMesh`) con cuencas grandes y 4-5 dientes separados por ranuras en Noche en la cara frontal de las calaveras de la valla, escalar ligeramente la cabeza en la matriz de instancia y orientarla hacia la calzada en curvas (`lia-c-curva-valla.png`, `lia-b-recta-campanario.png`, `cresta-700.png`) para garantizar legibilidad a @1x (C9).

5. **Corregir la malla del flequillo, coleta y boca de Lía Brasas (y limpiar el outline invertido)**  
   - **Archivo probable:** `src/pilotos/lia.ts` (o `src/modelos/pilotoLia.ts`)  
   - **Impacto:** Medio  
   - **Coste estimado:** Medio  
   - **Detalle:** Reacomodar los vértices actuales del flequillo para que caiga suavemente sobre la frente (quitando el efecto visera de `lia-seleccion-lia.png` y `lia-e-frontal.png`), separar o ajustar los mechones de la coleta para evitar intersecciones negras del casco invertido y suavizar la textura/relieve de dientes y ojos para lograr la expresión amable de `ejemplo2.png` (C8, C9).

6. **Redondear el kart «Hueso» y reescalar sus ruedas a 0,55× dentro del mismo presupuesto de vértices**  
   - **Archivo probable:** `src/karts/kartHueso.ts` (o `src/modelos/karts.ts`)  
   - **Impacto:** Medio  
   - **Coste estimado:** Medio  
   - **Detalle:** Remodelar la carrocería existente sin añadir caras para sustituir el bloque recto por el perfil redondeado de `ejemplo2.png`, agrandar las 4 ruedas al `0,55×` de la altura del kart y calibrar las normales del outline en Noche para que rodee limpiamente el chasis blanco en `lia-seleccion-lia.png` y `lia-e-frontal.png` (C8).

7. **Reposicionar farolillos que tapan la luna, suavizar nubes y aclarar troncos a Sombra**  
   - **Archivo probable:** `src/circuito/faroles.ts` y `src/circuito/cielo.ts`  
   - **Impacto:** Bajo  
   - **Coste estimado:** Bajo  
   - **Detalle:** Desplazar en su matriz las dos instancias de farolillos que pisan la luna o se solapan a la derecha en `lia-a-salida.png`, ajustar la opacidad/degradado del material toon de las nubes para que no parezcan recortes opacos y sustituir el color casi negro de los troncos de árboles por Sombra `#2E2547` (C2, C4, C5).

8. **Ejecutar `scripts/medir-escena.ts` con 8 karts, pasar tests, medir fps en iPhone y destapar filas ocultas en selección**  
   - **Archivo probable:** `scripts/medir-escena.ts` y `src/ui/seleccionPiloto.ts`  
   - **Impacto:** Alto  
   - **Coste estimado:** Bajo  
   - **Detalle:** Capturar la métrica real de ≤120 draw calls, ≤150k triángulos, tests en verde y 60 fps en iPhone confirmados por Carlo para cerrar C10. Aprovechar para ajustar el scroll/margen inferior en `lia-seleccion-lia.png` y `cal-seleccion.png` de modo que la fila `COLOR` no quede cortada tras el botón `LISTO`.


## Contraste de Hydrogen con mi lectura
- **Coinciden:** veredicto NO PASA; C2, C4, C5, C6 y C8 pasan; C7 y C9 no pasan; la nota de C8 es parecida (7 / 8) y señala lo mismo del flequillo de Lía.
- **C1 (5 / mi 8):** dice que el horizonte cae al 43–44 % en `a-salida`. Mi medida: 35–39 %. Es una lectura a ojo y la regla de «40 % de pantalla por delante» no es lo que mide `DALI`; no cambio nada.
- **C3 (4 / mi 7):** reconoce > 6 % en b y d (15–18 % a ojo; medido 11,2 % y 10,1 %), pero lo suspende porque no llega al tercio superior y le falta espuma. Es cierto en parte: la mancha llega al tercio medio (b: 10,5 % en el tercio medio-superior) y no hay espuma marcada.
- **C7 (4 / mi 5,5):** dice que el 15 % derecho de b y d es solo agua plana sin árboles ni valla (cierto: es el lago) y que el lado izquierdo de b tiene «una flecha gris», que es el campanario lejano en la niebla. Coincide en que el agua lisa es el problema.
- **C9 (4 / mi 5,5):** coincide: de espaldas no se leen dientes; añade que los postes-calavera son pequeños.
- **Arreglos:** sus prioridades altas (cámara, laguna, redistribuir árboles) tocan cámara o trazado del terreno y quedan fuera de «los dos más baratos». Aplicado: mis arreglos 1 y 2. De su lista, el 3 (redistribuir árboles a los márgenes) y el 4 (cara en los postes) son los siguientes candidatos baratos.

## Por qué no se aplicaron los arreglos 3 y 4 de Hydrogen
- **4 (cara en los postes):** ya existe. `skullPostGeometry` (`animasProps.ts`) lleva cuencas Noche, nariz y tres dientes, a escala 1,7 (cráneo ≈ 0,5 m). A 390 px de ancho miden pocos píxeles; hacerlos legibles exige más triángulos (el pico de Cresta tiene 1 119 de margen) o postes más grandes, que tapan la pista. Decisión de diseño, no un arreglo barato.
- **3 (redistribuir árboles a los márgenes):** el hueco en b y d es el lago (agua lisa a la derecha), no falta de árboles; moverlos no lo cubre sin árboles sobre el agua. Se probó mover un farolillo (arreglo 7 parcial): sin efecto en la captura, revertido.

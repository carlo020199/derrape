# Hydrogen — pulido-04 T1 (nota C1–C10 sobre las capturas regeneradas desde main 8419c99)

**Quién responde:** `gemini-4-hydrogen` (CLI `gemini -m gemini-4-hydrogen -p … --skip-trust -y`). Una sola invocación, con respuesta (sin 429/503, sin Plan B). 2 min 30 s.
**Qué vio:** `ejemplo1-3`, `DALI_direccion_arte.md` y, de Lía, `a-salida`, `b-recta-campanario`, `c-curva-valla`, `d-laguna`, `e-frontal`, `vuelta-25`, `vuelta-55`, `seleccion-lia`; de Calavera Chispas, `a-salida`, `c-curva-valla`, `seleccion`. No se le dio la salida de `medir-escena` (por eso C10 sale «sin verificar»; C10 se mide aparte: ver PENDIENTE.md).
**Nota de lectura:** la respuesta es de Hydrogen, tal cual. Algunas lecturas son discutibles (p. ej. «cilindros lisos sin fémur», «outline negro en la cara»); las cifras de color salen de `metricas.json`, no de él.

## Respuesta

### 1) Evaluación C1–C10

| Criterio | Nota | Veredicto | Evidencia |
|---|---:|---|---|
| **C1 Encuadre** | 7.0 | PASA | En `lia-a-salida.png` y `lia-c-curva-valla.png` el kart mide ~34 % del ancho en el 64–65 % de altura y el horizonte cae entre 30–38 % en `lia-vuelta-25.png` y `lia-vuelta-55.png`, aunque la cámara tan centrada pierde la profundidad 3/4 de `ejemplo1.png`. |
| **C2 Color dominante** | 6.5 | PASA | Supera el 80 % de píxeles morados y <1 % casi negros en `lia-a-salida.png` y `lia-vuelta-55.png`, pero las franjas oscuras del asfalto (`lia-vuelta-25.png`) y las colinas moteadas (`cal-c-curva-valla.png`) ensucian el toon limpio de `ejemplo1.png`. |
| **C3 Laguna** | 3.0 | NO PASA | En `lia-a-salida.png` (0,5 %) y `cal-a-salida.png` (0,2 %) apenas asoma una línea horizontal; en `lia-b-recta-campanario.png` (6,0 %) y `lia-d-laguna.png` (6,6 %) no alcanza el tercio superior ni conecta al campanario y desaparece en `lia-vuelta-25.png` y `lia-vuelta-55.png`. |
| **C4 Cielo** | 3.5 | NO PASA | Aunque la luna mide ~12,8 % del ancho en `lia-a-salida.png`, las nubes de `lia-vuelta-25.png`, `lia-vuelta-55.png` y `cal-c-curva-valla.png` son hexágonos planos de un solo color (`[91,69,141]`) sin degradado superior claro ni suavidad de capas. |
| **C5 Puntos cálidos** | 6.0 | PASA | Hay >4 faroles y escapes emisivos saturados en `lia-a-salida.png` y `cal-a-salida.png`, pero un farol gigante pisa el «1º» en salida, los lejanos se apagan en `lia-vuelta-55.png` y faltan faroles en poste en `lia-c-curva-valla.png`. |
| **C6 Bordes** | 5.5 | PASA | En `lia-c-curva-valla.png` y `cal-c-curva-valla.png` se ven >4 postes-calavera con cuerda, bordillo bicolor y línea Espectro, pero los postes son cilindros lisos sin fémur/vértebras y en `lia-vuelta-55.png` el bordillo pierde bloques alternos y valla exterior. |
| **C7 Relleno lateral** | 2.5 | NO PASA | Fuera de la salida, el 15 % derecho en `lia-vuelta-25.png` y `lia-c-curva-valla.png` y ambos laterales en `lia-vuelta-55.png` quedan vacíos de árboles y relieve cercano, frente al encuadre frondoso de `ejemplo1.png`. |
| **C8 Pilotos** | 4.0 | NO PASA | Cumplen proporción de cabeza en `lia-seleccion-lia.png` y `cal-seleccion.png`, pero Lía lleva flequillo rígido tipo visera, el kart Hueso es una tabla plana con dientes salientes (`lia-e-frontal.png`) y ambos sufren artefactos negros del outline en cara y dientes frente a `ejemplo2.png`. |
| **C9 Legibilidad** | 5.0 | NO PASA | El HUD supera 7:1 de contraste en `lia-a-salida.png`, pero a `@1x` en carrera los dientes de pilotos y postes (`cal-a-salida.png`, `cal-c-curva-valla.png`) se empastan en manchas negras, el botón de objeto está vacío y en `lia-seleccion-lia.png` «LISTO» tapa la fila «COLOR». |
| **C10 Técnico** | — | NO PASA (sin verificar) | No se aporta salida de `scripts/medir-escena.ts` ni de tests; visualmente cumple toon, sombras blob e instancing en `lia-a-salida.png`, pero el presupuesto real queda sin evidencia. |

**Veredicto global:** **NO PASA** (fallan los criterios obligatorios **C3**, **C7**, **C8** y **C10**, además de **C4** y **C9**).

---

### 2) Los 3 criterios evaluados con peor nota y ajustes (ordenados por impacto)

#### **1. C7 Relleno lateral (2.5/10)**
1. **Reasignar instancias del `InstancedMesh` de árboles hacia tramos medios de vuelta (`vuelta-25`, `vuelta-55`, `c-curva-valla`)**: redistribuir copias hacia ambos bordes del 15 % lateral en curvas y crestas (y mover el árbol que tapa el centro en `lia-d-laguna.png` al margen izquierdo), manteniendo 0 draw calls extra y ≤80 instancias.
2. **Subir el relieve lateral en la malla única de terreno**: elevar vértices en `vuelta-25` (margen derecho) y `vuelta-55` (ambos márgenes) para crear montículos suaves en `Sombra`/`Niebla` que cierren los laterales sin añadir geometría.
3. **Limpiar el shader/textura de las colinas y las bandas del asfalto**: sustituir las manchas moteadas de `cal-c-curva-valla.png` por degradado de altura toon y atenuar las franjas oscuras longitudinales de la calzada (`lia-vuelta-25.png`).

#### **2. C3 Laguna (3.0/10)**
1. **Extender y elevar la geometría del brazo frontal en la malla única de la laguna**: estirar el cauce en el plano XZ para que serpentee de forma continua desde la recta de salida hasta la base del campanario (`a-salida`) y asome en `vuelta-25`/`vuelta-55`, sin añadir draw calls.
2. **Bajar la cresta de terreno entre la recta de salida y el campanario**: hundir esos vértices en la malla de terreno existente para que la laguna no quede oculta detrás del asfalto en `lia-a-salida.png` (pasando de 0,5 % a >6 % visible).
3. **Suavizar orilla y remolinos en el shader actual de la laguna**: interpolar `#1FA896`→`#3FF2C8`→`#7FFFE0` con ruido UV animado y alfa suave en el borde para eliminar el contorno poligonal recto de `lia-d-laguna.png`.

#### **3. C4 Cielo (3.5/10)**
1. **Reemplazar los hexágonos planos de las nubes por lóbulos suavizados en el mismo `InstancedMesh`**: usar esferas/cápsulas achatadas con normales suaves y degradado vertical por color de vértice (`Niebla` arriba más claro que `Sombra` abajo).
2. **Quitar el borde brillante uniforme y bajar opacidad en el material de nubes**: eliminar el trazo perimetral duro visible en `lia-vuelta-25.png` y aplicar transparencia suave en 2 capas de profundidad.
3. **Añadir halo aditivo `Ánima` al 25 % en el sprite de luna y suavizar el shader de cúpula**: integrar el brillo lunar ya previsto en `DALI.md` y suavizar la transición hacia el horizonte en `lia-a-salida.png`.

---

## Segunda pasada (después de los arreglos): Hydrogen no contestó

Se lanzó la misma petición con las capturas nuevas (`docs/screenshots/release1/`) y devolvió `429 TerminalQuotaError: You have exhausted your daily quota on this model` (sin reintento: la cuota es diaria). Por eso las notas «después» de `PENDIENTE.md` son **mías (Plan B, NO de Hydrogen)** y están rotuladas así. Para relanzarlo de día:

```
cd /tmp/hyd3   # copias de ejemplo1-3, DALI.md y las capturas nuevas (ver prompt.txt)
gemini -m gemini-4-hydrogen -p "$(cat prompt.txt)" --skip-trust -y
```

# Revisión C1–C10 · pulido-02 T1 (2026-12-02)

> **Plan B: lista de Claude (NO es de Hydrogen).**
> La llamada a `gemini -m gemini-4-hydrogen` (una sola, con `ejemplo1`, `DALI_direccion_arte.md` y las capturas a, b y d de los dos pilotos) dio **429 `TerminalQuotaError`: «You have exhausted your daily quota on this model»**. Se esperaron 60 s y se reintentó una vez: otro 429. No hubo más intentos. La respuesta de Hydrogen está vacía; esta revisión la hice yo mirando las capturas nuevas junto a `ejemplo1` y con `metricas.json`.

**Material:** capturas 390×844 @2x de `docs/screenshots/release1/` (Lía + Hueso y `calavera-chispas-*`), `ejemplo1_2026-11-13.png`, criterios de `DALI_direccion_arte.md` §3. Las anteriores están en `antes-02a/`.

**Cambios de esta tanda:** (1) la toma b pasa de 14 m a 104 m y 1,5 m a la izquierda del eje, sin tocar trazado ni cámara; (2) 10 farolillos grandes y altos de Brasa (5 sobre la laguna, 5 entre los árboles de la recta de salida), en la misma malla instanciada que los demás (+0 llamadas).

## Nota por criterio

| | Antes (T4) | Ahora | ¿Pasa? | Evidencia |
|---|---|---|---|---|
| C1 Encuadre | 8 | 8 | PASA | Cámara sin tocar. En b el kart va girado porque la foto está en la entrada de la Ese; sigue ~30 % del ancho. |
| C2 Color | 9 | 9 | PASA | Morado 84,8–94,2 %, casi negro 0,7–2,8 %. Los farolillos amarillos bajan el morado ~3–6 puntos en a, b y d. |
| C3 Laguna | 7 | **8** | PASA | d: 6,44 % (Lía) y 6,12 % (Calavera), igual que antes. **b: 5,9 % y 5,6 %** (antes 0,6 y 0,3). La laguna se ve de frente y en diagonal, como en ejemplo1. |
| C4 Cielo | 9 | 9 | PASA | Sin cambios. La luna se ve en a; en b y d queda fuera del encuadre. |
| C5 Puntos cálidos | 6 | **8** | PASA | a: 5 farolillos grandes + uno pequeño + la ventana del campanario. b: 5 grandes. d: 4 grandes. En el tercio medio-superior y con halo, como en ejemplo1. Los escapes y faros siguen siendo lo más saturado del tercio inferior. |
| C6 Bordes | 8 | 8 | PASA | c sin cambios. En b y d se ven postes-calavera con cuerda a lo largo de la laguna. |
| C7 Relleno lateral | 7 | 7 | PASA | Región plana mayor: a 6,84 %, b 8,09 % (antes 9,96 %), d 9,33 %. Hay árbol, valla o colina a los dos lados. En e y g (no son de carrera) sigue en 18–24 %. |
| C8 Pilotos | 8 | 8 | PASA | Sin cambios. |
| C9 Legibilidad | 7 | 7 | PASA | Sin cambios. |
| C10 Técnico | 10 | 10 | PASA | 50 llamadas y 80 675 triángulos con 4 karts (58 y 82 479 con 8). La captura c-curva-valla sube a ~100 k triángulos por las celdas de árboles mayores. |

**Nota global: 8,2/10 (antes 7,9). Veredicto: PASA** (C1, C2, C3, C7, C8, C10 y los cuatro de C4, C5, C6, C9).

## Farolillos frente a ejemplo1
- **Tamaño:** de 30–50 px de ancho a @1x en a, b y d, en la franja entre el 15 y el 45 % de la altura. En ejemplo1 son 20–35 px. Los míos son algo más grandes y menos numerosos: hay 4–5 por toma, en ejemplo1 hay 8–10 y de varios tamaños.
- **Halo:** suave. Con 3,2 × escala el halo teñía la laguna de naranja (C3 de d bajaba de 6,45 % a 4,64 %). Con 2,4 × escala no la ensucia (6,44 %).
- **No tapan la laguna:** los de la laguna van por encima del horizonte (alturas de 31 a 57 m sobre el agua, con la cámara a 29 m de altura sobre el agua más baja).

## Diferencias que quedan con ejemplo1
1. Faltan farolillos pequeños y lejanos de relleno en el plano medio (más puntos cálidos de varios tamaños).
2. Los farolillos grandes son todos del mismo modelo y color; en ejemplo1 hay variación de tono (Brasa a Llama).
3. El agua es plana y de un solo tono (#7EFEE8 al centro); en ejemplo1 tiene espuma y olas más marcadas.
4. La calzada tiene rodadas largas; en ejemplo1 es casi lisa.
5. Las colinas del horizonte son una banda de color uniforme.

## Prompt usado (para relanzarlo con la cuota renovada)
Adjuntar con `@` dentro de `-p`: `DALI_direccion_arte.md`, `/workspace/derrape-look-ejemplos/ejemplo1_2026-11-13.png` y las capturas a, b y d de los dos pilotos; ejecutar desde `/workspace` con `--skip-trust --approval-mode plan --include-directories`.

```
Eres revisor de arte de un juego de karts móvil (Derrape, Three.js toon). Compara las capturas del juego (390x844 @2x, tomas a-salida, b y d-laguna de dos pilotos) con la referencia ejemplo1 y revisa los criterios C1-C10 del archivo DALI_direccion_arte.md (seccion 3). Cambios de esta tanda: (1) la toma b se movio a 104 m para que la laguna quede delante; (2) 10 farolillos grandes de Brasa flotando en el tercio medio-superior (5 sobre la laguna, 5 entre los arboles de la recta de salida). Responde en espanol: 1) tabla nota 0-10 por criterio C1-C10 con evidencia breve y PASA/NO PASA; 2) si los farolillos se leen como los de ejemplo1 (tamano, posicion, halo) y si tapan o ensucian la laguna; 3) hasta 5 diferencias restantes con ejemplo1, ordenadas por impacto, con un arreglo pequeno cada una sin tocar la camara. Se breve.
```

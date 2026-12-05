# Hydrogen — pulido-03 T1 (farolillos repartidos por la vuelta)

**Quién responde:** `gemini-4-hydrogen` (CLI `gemini`). Una sola llamada a la API (con respuesta).
**Incidencias:** hubo dos invocaciones del CLI, no dos llamadas a la API. La primera falló al instante por sintaxis (`Cannot use both a positional prompt and the --prompt (-p) flag together`: los `@archivo` fuera del `-p` se leen como prompt posicional), sin llegar a la API; el segundo, con los `@archivo` dentro del texto de `-p`, contestó a la primera (el CLI reintentó una vez por dentro tras un `fetch failed`). No hubo 429/503, así que no se usó el Plan B.
**Qué vio:** `ejemplo1`, `a-salida`, `d-laguna`, `vuelta-25`, `vuelta-55`, `vuelta-82` (de Lía, con 150 farolillos de escala 3,6–7 m, es decir, **antes** del ajuste de tamaño de este mismo turno) y `DALI_direccion_arte.md`.

> La respuesta es de Hydrogen, tal cual. Sus cifras de farolillos salen de `metricas.json`; la nota de C7 habla de lo que se ve en las tomas de vuelta, no de la medida (región plana mayor 7,2–7,5 % en esas tomas).

## Respuesta

### 1) Evaluación C1–C10

| Criterio | Nota | Veredicto | Evidencia breve |
|---|---:|---|---|
| **C1 Encuadre** | 8/10 | **PASA** | Kart ~33 % de ancho en tercio inferior, picado suave, se ve cabeza de Lía y >40 % de pista delante. |
| **C2 Color dominante** | 9/10 | **PASA** | 85,1–94,2 % morado y <1 % casi negro en `metricas.json` (`a-salida`, `d-laguna`, `vuelta-*`). |
| **C3 Laguna** | 7/10 | **PASA** | 6,44 % en `d-laguna` (justo sobre el 6 %), aunque un árbol central la parte y el agua se ve algo plana frente a `ejemplo1`. |
| **C4 Cielo** | 7/10 | **PASA** | Degradado limpio y luna circular en `a-salida`; nubes en `vuelta-*` demasiado poligonales/duras. |
| **C5 Puntos cálidos** | 5/10 | **NO PASA** | Escapes bien, pero exceso masivo de farolillos grandes y muchos lejanos apagados/marrones por la niebla. |
| **C6 Bordes** | 7/10 | **PASA** | En `d-laguna` se ven ≥4 postes-calavera con cuerda, bordillo y línea Espectro (falta `c-curva-valla` en esta tanda). |
| **C7 Relleno lateral** | 5/10 | **NO PASA** | Bien en `a-salida`/`d-laguna`, pero en `vuelta-25`, `vuelta-55` y `vuelta-82` los bordes laterales fuera de pista quedan muy vacíos/lisos. |
| **C8 Pilotos** | 8/10 | **PASA** | Lía con coleta Espectro, ojos Llama, kart Hueso y outline Noche (sin vista de selección ni Chispas en esta tanda). |
| **C9 Legibilidad** | 8/10 | **PASA** | HUD nítido y alto contraste; cuencas legibles en Lía y en postes-calavera en `d-laguna`. |
| **C10 Técnico** | 9/10 | **PASA** | 49–60 draw calls y 68k–93k triángulos en `metricas.json` (muy por debajo de 120 / 150k). |

*(No pasa el global por fallar **C7**, criterio obligatorio).*

### 2) Farolillos vs. `ejemplo1` y efecto en la laguna

- **Cantidad:** **Muy excesiva.** Frente a los ~3 grandes y ~7 pequeños lejanos de `ejemplo1`, en `a-salida` hay **26 en pantalla (17 grandes)**, en `vuelta-25` **22 (17 grandes)** y en `vuelta-55` **20 (16 grandes)**. Saturan el cielo y tapan parcialmente el campanario en `a-salida`.
- **Tamaño y forma:** Los más cercanos (hasta 7 m) se ven **gigantes** y compiten con la luna y el kart; además la borla/cono naranja inferior es demasiado larga y picuda.
- **Halo y niebla:** El halo aditivo es tímido frente al resplandor cálido de `ejemplo1`, y la niebla morada apaga los farolillos de media/larga distancia convirtiéndolos en manchas oscuras/marrones (`vuelta-25`, `vuelta-55`, `vuelta-82`).
- **¿Ensucian la laguna?** En `d-laguna` **no** invaden la mancha turquesa del agua (quedan arriba, en el cielo/árboles), pero en `a-salida` sí recargan el corredor visual hacia el campanario y la franja de laguna al fondo.

### 3) Hasta 5 ajustes pequeños por orden de impacto (sin tocar cámara)

1. **Reducir farolillos a ~35–45 en toda la vuelta y bajar su escala (2,0–4,2 m):** apuntar a 2–3 grandes en laterales y 4–7 pequeños de fondo por plano, apartándolos del eje central frente al campanario y achicando la borla inferior.
2. **Desactivar niebla en los farolillos (`fog: false`) y ampliar su halo aditivo (×1,5–2):** evita las siluetas marrones apagadas en el cielo de `vuelta-25/55/82` y reproduce el brillo suave de `ejemplo1`.
3. **Rellenar los laterales de los tramos `vuelta-25`, `vuelta-55` y `vuelta-82`:** acercar grupos de árboles, rocas y vallas de calavera a ambos bordes de la calzada en esas curvas/rectas para cerrar C7.
4. **Despejar y enriquecer la laguna en `d-laguna`:** desplazar el árbol que parte verticalmente el agua en el centro del encuadre y reforzar la espuma/degradado interno `#7FFFE0 → #1FA896`.
5. **Redondear y suavizar las nubes toon:** reemplazar los polígonos hexagonales de canto duro en `vuelta-25/55/82` por discos/lóbulos más suaves y translúcidos.

## Qué se hizo con ella (comentario del que escribe, no de Hydrogen)

- **Ajuste 1 (parcial):** se bajó la escala de los farolillos de la vuelta (línea central 4–6,5 → 3–5 m; tangente 3,6–7 → 3,6–6,5 m). No se redujo la cantidad: el criterio del turno pide ≥ 3 grandes en el tercio medio-superior en tomas de mitad de vuelta y la cobertura medida (test `animasProps.test.ts`) lo necesita. En pantalla no hay más de 26 a la vez (6–26 según la toma), porque solo se dibujan los que caen en el frustum.
- **No se hizo (decisión para Carlo):** ajuste 2 (`fog: false` y halo ×1,5–2 cambian todos los farolillos, también los 20 de siempre y la mancha sobre la laguna: C3 ya bajó una vez al 4,6 % con un halo mayor), ajuste 3 (C7 se mide ≤ 10 % en las tomas; añadir árboles cuesta triángulos y c-curva-valla está a ~2 000 del límite), ajuste 4 y 5 (no tocar laguna ni nubes en este turno).
- C5 «NO PASA» de Hydrogen es por exceso de farolillos; la medida de C5 (≥ 4 farolillos en a o b) se cumple de sobra.

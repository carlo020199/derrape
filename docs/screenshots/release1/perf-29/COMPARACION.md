# Comparación antes/después (perf/noche-29)

**Plan B: lista de Claude (NO es de Hydrogen).** `gemini-4-hydrogen` respondió «TerminalQuotaError: You have exhausted your daily quota on this model» (cuota diaria agotada, no un 429/503 pasajero); se reintentó 2 veces tras 60 s y siguió igual.

Método: diferencia de píxeles por captura (390×844 @2x, `diff-*.png`: blanco = canal que cambia más de 24/255) y revisión visual de los pares.

| Captura | Píxeles con cambio | Dónde está el cambio | ¿Se distingue? |
|---|---|---|---|
| a-salida | 0,25 % | cabeza/llamas del kart del jugador (animación), farolillos y destellos del agua | No |
| b-recta-campanario | 0,35 % | ídem | No |
| c-curva-valla | 0,51 % | cajas de objetos (giran con el tiempo) y llamas | No |
| d-laguna | 2,85 % | solo el agua de la laguna (shader animado con el tiempo, no tocado) | No |
| e-frontal | 0,13 % | animación del piloto | No |

Árboles, rocas, terreno, campanario, mandíbula, vallas y farolillos no aparecen en ninguna máscara de diferencia.

## Hydrogen (respuesta real, 1 de 5 pares)
Tras un 503 pasajero, `gemini-4-hydrogen` contestó para **a-salida**: «No se aprecia ninguna diferencia visual en los árboles, rocas, terreno, farolillos, campanario, vallas, paleta de color ni composición» (ignorando agua, llamas, piloto y cajas, que están animados).
Para **b, c, d y e** volvió `TerminalQuotaError` (cuota diaria agotada) tras los reintentos: esos cuatro siguen con el Plan B de Claude de la tabla de arriba.

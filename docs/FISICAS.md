# Físicas de referencia (investigación)

Cómo se comportan los juegos de karts de referencia (sobre todo la saga Mario Kart: Wii, 7, 8 Deluxe
y Tour para móvil) y qué hemos copiado. Las **mecánicas** del género se pueden imitar; el contenido
(nombres, personajes, gráficos, sonidos) sigue siendo original (ver `CLAUDE.md`).

## Aviso importante
- Nintendo no publica sus físicas. Los números vienen de la comunidad: datos extraídos de los juegos
  (*datamining*), TAS y conteo de fotogramas. Son fiables en proporciones y tiempos, no en unidades.
- Cada juego de la saga es distinto (Wii ≠ 7 ≠ 8 Deluxe ≠ Tour). Tour reutiliza la base de Mario Kart 7.
- Por tanto no se puede hacer "idéntico" al 100 %: hemos copiado **tiempos, proporciones y reglas**,
  traducidos a nuestra escala (metros y segundos). Todo vive en `packages/shared/src/tuning.ts`.

## Lo que hemos aplicado

### Aceleración en dos fases
En Mario Kart 7 cada fotograma la velocidad sube lo **menor** de dos cosas: un tope absoluto
(`AccLmtFwd`, 0,08 u/f por defecto) y una fracción de lo que falta hasta la punta (`SpdKfFwd`, 0,02).
Efecto: arranque muy fuerte y llegada suave a la punta.
- Nuestro modelo: `accelLimit` = 16,4 m/s² y `accelRelative` = 1,2/s (las mismas proporciones respecto
  a la velocidad punta). Llega al ~95 % de la punta en unos 2,7 s.

### Derrape: salto, dirección y carga
- **Salto (hop):** pulsar derrape hace un saltito **solo visual** de 0,30 s y 0,40 m (18 pasos de física; `hopTime`,
  `hopHeight`). No cambia `y` ni `airborne`. (Esto corrige la versión anterior de este documento, que decía
  «13 fotogramas ≈ 0,22 s» —dato de Mario Kart Wii— cuando el código usaba 0,36 s y 0,65 m.) El lado del derrape
  se compromete al pulsar si ya hay dirección; si no giras, solo es un salto.
- **Velocidad mínima** para derrapar: 10 m/s. Por debajo, solo salto. Un derrape pedido con el dedo que el kart no
  puede empezar se guarda 120 ms y luego se descarta hasta soltar el dedo.
- **Trayectoria y ángulo de carrocería separados (V2):** el rumbo (`heading`) sigue siendo la dirección de movimiento;
  el ángulo con el que se ve cruzado el coche es `driftSlip` (estado propio, solo dibujo y red). Objetivo
  `driftDir·(driftSlipBase 0,70 + (cerrando driftSlipRange 0,30 | abriendo driftSlipRangeOpen 0,32)·inside)` rad: **40°** neutro, 57° cerrando, ~29° recto
  cruzado y 22° con contravolante a tope (rango cerrar↔abrir ≈ 35°, como la referencia de Mario Kart 8), con constante de tiempo 0,10 s al derrapar y 0,12 s al soltar (90 % en 0,23 s; < 2° a los
  0,6 s; sin sobreoscilación). Referencia: en MK Wii la carrocería llega a 45° del vector de movimiento.
- **Giro derrapando.** `inside` ∈ [−1, 1] = −`driftSteer`·`driftDir` (1 = cerrando, −1 = contravolante a tope).
  El giro de trayectoria `driftTurnRate(inside)` es continuo y monótono decreciente al abrir, con dos cúbicas de pendiente
  nula en `-driftStraightAt` (banda ancha de recto cruzado):
  - neutro: `driftTurnBase` 1,6 rad/s (≈ el giro normal máximo, 1,7);
  - cerrando a tope: base + `driftTurnClose` 1,2 = 2,8 rad/s (radio 9,3 m a 26 m/s);
  - con `driftStraightAt` 0,6 de contravolante el giro es **0** (`base·(1−a/S)³` antes, smoothstep después): |giro| ≤ 0,05 rad/s
    (< 9° en 3 s) en un tramo de ≈ 0,36 de `inside`;
  - a tope abre claramente al otro lado: −`driftOpenMax` 0,13·base = −0,208 rad/s (≈ 35° en 3 s). **`driftDir` no cambia** (el derrape,
    el mini-turbo y el lado del coche siguen siendo los mismos).
  - Entrada suave: el giro sube de `driftEntryMin` 0,3 a 1 en `driftEntryTime` 0,3 s (smoothstep): ya no «se tira»
    a la curva (salto de velocidad angular por paso 0,86 rad/s frente a 3,1; 90 % del giro en 0,23 s frente a 0,02 s).
  - `driftSteer` sigue al control a `driftSteerRate` 10/s.
- **Carga:** girar **hacia dentro** (`inside` ≥ 0,4) carga 300/s (5 por fotograma); neutro o hacia fuera, **180/s**
  (0,6×; antes 240): ir recto cruzado no es turbo gratis. Cerrar y abrir alternadamente (zigzag) carga ×1,25 durante
  0,5 s. Mientras estás en el aire o en el saltito no carga.
- **Umbrales:** mini-turbo a 270; súper a 570 (Mario Kart 8). El tercer nivel (ultra, chispas moradas)
  existe en 8 Deluxe y en Tour, pero su umbral no está documentado: usamos 870 (mismo salto de 300).
  - Cerrando el derrape: azul a 1,2 s, naranja a 2,2 s y morado a 3,2 s (incluye los 0,30 s del saltito, sin carga).
  - Con contravolante: 1,4 s, 3,1 s y 4,7 s.
- Chocar de frente contra un muro corta el derrape sin turbo.
- Medidas antes/después: `docs/controles/medidas-antes.json` y `medidas-despues.json` (`npm run derrape`).

### Mini-turbos
- **Duraciones** (vídeo de Nintendo para 8 Deluxe): 0,62 s (azul), 1,67 s (naranja), 2,63 s (morado).
- **Fuerza:** el mini-turbo sube la velocidad un **20 %** sobre la máxima (dato de Wii).
- El Nitro (equivalente a un champiñón) es más fuerte: +30 %, 1,5 s.

### Controles en móvil (Tour y los nuestros)
- Tour tiene derrape automático y "derrape manual". El morado solo es posible en manual.
- Nuestro esquema (V2, un dedo relativo; el primer toque es el centro):
  - **Girar:** zona muerta del 8 % **reescalada** (sin escalón al salir de ella), curva de exponente 1,35 y filtro 1€
    (`minCutoff` 1,5 Hz, `beta` 3: quieto = sin temblor, rápido = casi sin retardo; ≈ 83 ms al 90 % en un flick).
    `steerRange` 80 px (ajustable 70/80/100 en Ajustes).
  - **Derrapar:** arrastrar a ≥ 55 % del rango (44 px) **y quedarse ≥ 80 ms**. Soltar el dedo = mini-turbo. El derrape
    solo termina al levantar el dedo (como Tour).
  - **Contravolante remapeado:** una vez armado el derrape, el punto de disparo es el neutro. `inside` = (u − disparo)/(disparo + `driftCounterRange` 0,45)
    por el lado del origen (u = fracción de `steerRange` hacia el lado del derrape). El origen (`inside` −0,55) cae en
    la banda de recto cruzado (de −20 a +11,5 px, 31,5 px de ancho); contravolante a tope a 36 px **al otro lado** del
    origen; más allá del disparo, cierra.
  - **Toque corto** = objeto; deslizar vertical = adelante/atrás. Tras soltar un derrape, un toque no lanza objeto
    durante 150 ms.
- Tour también tiene "giro inteligente" (te impide salirte); no lo hemos puesto.
- Giroscopio: sin cambios (lineal, sin filtro).

## Relieve (solo Laguna de las Ánimas)

El resto de circuitos sigue en 2D: si el punto no trae `bank` y la rampa no tiene tamaño, no cambia nada.

- **Cuesta:** `speed += −0,35·14·sin(pendiente)·dt`, con tope ±3,5 m/s². No sube la velocidad punta.
- **Peralte:** el giro hacia el lado alto va ×(1 + 0,35·sin|bank|). Parado, resbala hacia el borde bajo. En un peralte de 25° o más el derrape carga ×1,15. El muro exterior frena la mitad.
- **Agarre** μ = 1,1 (g = 9,81): sin peralte hay que soltar en la curva cerrada; con 40° se puede ir a fondo. No se aplica en los otros circuitos.
- **Rampas S/M/L:** vuelo de verdad (`vy = v·sin(ángulo + pendiente)`, g = 14). En el aire, 30 % de giro y los muros solo por debajo de 0,9 m (4 m en el salto L). Deslizar hacia arriba da un mini-turbo al aterrizar (0,4 / 0,6 / 0,9 s).

## Pendiente (cuando toque cada fase)
| Mecánica | Cómo es en la referencia | Fase |
|---|---|---|
| Salida con turbo | Pulsar justo cuando sale el "2" de la cuenta atrás; pronto = el motor se cala unos segundos; tarde = turbo más débil | 3 |
| Fuera de pista | Velocidad máxima ×0,78 / ×0,43 / ×0,31 según lo malo que sea el terreno (MK7, tierra) | 3 |
| Paneles de turbo y rampas | Turbo al pisarlos; truco en el aire al saltar da mini-turbo | 3 / 8 |
| Choques entre karts | Masa que pasa de "parado" a "a tope" según la velocidad; el más pesado empuja más | 4 / 7 |
| Estadísticas por coche | Velocidad, aceleración, peso, manejo, agarre y una oculta de mini-turbo (cambia carga y duración) | 7 |
| Rebufo | Ir detrás de otro un rato da un acelerón | después de la 1.0 |

## Fuentes
- [MKWii TAS Wiki — Miniturbo](https://wiki.mkwtas.com/wiki/Miniturbo): carga 5/2 por fotograma, umbral 270, duraciones, +20 %.
- [MKWii TAS Wiki — Hop](https://wiki.mkwtas.com/wiki/Hop): salto de 13 fotogramas, dirección al aterrizar, velocidad mínima.
- [Super Mario Wiki — Mini-Turbo](https://www.mariowiki.com/Mini-Turbo): umbrales de MK8 (270 / 570), tres niveles en 8 Deluxe y Tour, Tour basado en MK7.
- [Super Mario Wiki — Mario Kart 7 in-game statistics](https://www.mariowiki.com/Mario_Kart_7_in-game_statistics): aceleración en dos fases, giro normal frente a derrape, fuera de pista, masas de choque.
- [Perfectly Nintendo — comparativa de mini-turbos](https://www.perfectly-nintendo.com/?p=205734): 0,621 / 1,674 / 2,633 s.
- [Kotaku — Everything you didn't know about drifting](https://kotaku.com/everything-you-didn-t-know-about-drifting-in-mario-kart-1819196173): estadística oculta de mini-turbo.
- [GameSkinny — manual drift en Tour](https://www.gameskinny.com/047p0/how-to-manual-drift-in-mario-kart-tour) e [iMore — derrape en Tour](https://www.imore.com/mario-kart-tour-how-drift-and-when-you-should-try-it).
- [Super Mario Wiki — Rocket Start](https://www.mariowiki.com/Starting_Boost) y [Nintendo Life — salida en 8 Deluxe](https://Nintendolife.Com/guides/mario-kart-8-deluxe-boost-how-to-get-a-rocket-start).

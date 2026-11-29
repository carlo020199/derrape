# Lista de Hydrogen — Desván de las Maravillas (pulido 30, 2026-11-29)

Fuente: **Hydrogen** (`gemini -m gemini-4-hydrogen`, una llamada, sin reintentos; la primera invocación falló por sintaxis de la CLI: las rutas `@` van dentro del prompt).
Entrada: las 4 capturas de `docs/screenshots/desvan/antes-30/` (estado de pulido 29) + `ejemplo1-3` de `docs/release-v1/referencias/`.
Respuesta íntegra, sin editar:

---

### Agua de luna turquesa en la captura `b` (`b-eses-muebles.png`)
**No se ve.** En `b-eses-muebles.png` no aparece ni la mancha de agua turquesa (`#3FF2C8`) ni el haz de luz vertical que sí asoma al fondo en `a-salida.png` y `c-rail-triturbo.png`; detrás de las eses solo hay horizonte gris-morado plano, el oso y siluetas lejanas.

---

### Lista priorizada de diferencias (Desván de las Maravillas vs. referencias)

| # | Diferencia | Criterio C | Captura donde se ve | Arreglo propuesto viable (paleta/materiales/VFX, sin luces reales, sin geometría pesada) |
|---|---|---|---|---|
| 1 | **Sin mancha alargada de agua turquesa**: en `a` y `c` solo hay un haz vertical estrecho sobre una franja mínima al fondo (<1 % de píxeles) y en `b`/`d` desaparece; no existe el río/laguna emisivo serpenteante del tercio medio al superior como en `ejemplo1`. | C3 | `a`, `b`, `c`, `d` | Añadir una banda plana/cinta baja bajo el nivel de pista con material emisivo unlit/shader barato en `#3FF2C8` (mezclado con `#1E1830` en orillas y `#FFF7EA` suave en espuma animada por UV), trazada lateralmente junto a la recta de salida (`a`) y visible tras la curva (`b`, `c`), sustituyendo el cilindro de haz suelto. |
| 2 | **Ausencia de farolillos cálidos y llamas de escape desacopladas**: no hay puntos emisivos `#FF6A1F`/`#FFB423` flotando en el fondo; además, en `b` los sprites de llama trasera flotan desplazados a la derecha fuera de los tubos de escape. | C5 | `a`, `b`, `c`, `d` | Instanciar 15–25 farolillos low-poly con cara emisiva en `#FF6A1F`/`#FFB423` + sprite aditivo radial sin luces reales, distribuidos en profundidad sobre los laterales y el fondo; corregir el anclaje local de los sprites aditivos de escape al hueso/nodo del kart (espacio local, no mundo con retraso). |
| 3 | **Paleta contaminada y pérdida de morado dominante**: aparecen marrones, beiges, verde oliva, rosa apagado (oso, lámpara, libros, cubos), raíl arcoíris (`c`), rampa terracota (`b`) y suelo de lunares ruidosos (`d`) en lugar del dominio `#1E1830`/`#2E2547`/`#5B4E7A`/`#6B3FD6`/`#9B6BFF`. | C2, C10 | `a`, `b`, `c`, `d` | Remapear todos los props del desván a `MeshToonMaterial` (gradientMap de 3 escalones) usando solo `#120F1E`, `#1E1830`, `#2E2547`, `#5B4E7A`, `#6B3FD6` y `#9B6BFF` con acentos puntuales en `#FF6A1F`/`#FFB423`/`#3FF2C8`; unificar el asfalto (`d` incluido) a textura limpia toon en `#2E2547`/`#1E1830` y el raíl (`c`) a `#3FF2C8` + `#9B6BFF`. |
| 4 | **Laterales vacíos y fondos planos lisos**: los 15 % izq./der. quedan desnudos en `b` y derecha de `d`; entre muebles hay grandes extensiones de suelo/horizonte liso y siluetas de cajas rectas sin volumen orgánico. | C7 | `a`, `b`, `c`, `d` | Bordear toda la pista con lomas/módulos bajos de terreno toon en `#2E2547`–`#5B4E7A` y grupos instanciados (sin geometría pesada) de props redondeados del tema (cojines, baúles, relojes/libros curvos, copas `#6B3FD6`/`#9B6BFF`) cerrando ambos márgenes en `b` y `d` y fundiéndolos con `Fog` lineal en `#5B4E7A`/`#2E2547`. |
| 5 | **Bordes de pista sin postes-calavera ni bordillo de referencia**: el borde es una cinta continua fina, sin los postes de hueso/calavera con cuerda (`#F3E7D3`/`#C8B597`) ni el bordillo bicolor grueso de `ejemplo1`. | C6 | `a`, `b`, `c`, `d` | Pintar por UV/vertex-color el bordillo alterno en `#2E2547`/`#F3E7D3` (o `#6B3FD6`/`#F3E7D3`) con banda exterior emisiva `#3FF2C8`, e instanciar postes low-poly en `#F3E7D3` + cuerda en `#C8B597` cada ~3 m en el exterior de las curvas (`b`, `c`, `d`). |
| 6 | **Cielo apagado, nubes opacas planas y luna ausente/cortada**: el degradado celeste tiende a gris-malva sin el cenit oscuro `#120F1E`/`#1E1830` de `ejemplo1`; las nubes son discos opacos uniformes; la luna se corta en `c` y falta en `b`/`d`. | C4 | `a`, `b`, `c`, `d` | Ajustar shader de cúpula de cielo a `#120F1E` (cenit) → `#1E1830` → `#2E2547` → `#5B4E7A` (horizonte); dar a las nubes un gradiente vertical (`#5B4E7A` arriba / `#2E2547` abajo) con alpha suave (0,65–0,8); posicionar luna `#F3E7D3`/`#C8B597` con halo aditivo `#9B6BFF` visible en los tramos `a` y `b`. |
| 7 | **Detalle trasero del kart/piloto (Lía + Hueso)**: las ruedas se ven como bloques negros sin llanta (`ejemplo2`), la coleta `#3FF2C8` presenta artefactos oscuros del casco invertido y mechones rígidos, y falta lectura cálida en escapes/faros cuando no acelera. | C8, C5 | `a`, `b`, `c`, `d` | Añadir anillo de llanta en `#C8B597`/`#FF6A1F` sobre la textura/geometría de rueda; suavizar normales del outline (`#120F1E`) en la coleta `#3FF2C8` para evitar líneas negras rotas y añadir brillo en `#FFF7EA`/`#3FF2C8` + chispas aditivas `#FFB423`/`#3FF2C8` en los escapes en todo momento. |
| 8 | **HUD con ruido visual y menor contraste/jerarquía**: aparecen un cronómetro (`0:00.00`) y un botón de engranaje ausentes en `ejemplo1`; `0 km/h` es pequeño, las 3 monedas están vacías y el botón de objeto sin icono pierde presencia. | C9, C1 | `a`, `b`, `c`, `d` | Alinear HUD con `ejemplo1`: agrandar `0 km/h` en `#FFF7EA` con borde `#120F1E`, rellenar las monedas activas en `#FFB423`, dar fondo `#1E1830` al 80 % al hueco de objeto con borde `#FF6A1F` y reducir/ocultar elementos secundarios (`0:00.00`, engranaje) durante carrera. |

---

# Estado tras el pulido 30 (Claude)

| # Hydrogen | Estado | Qué se hizo / por qué |
|---|---|---|
| 1 — agua turquesa no se ve (C3) | **Corregido en lo pedido; C3 sigue sin llegar al 6 %** | Charco extra a ~130 m delante de las eses (d=720) y radio 30→40 m (`desvanLuz.ts`, commit 6eecf5d). Ahora se ven el haz y una banda cian en `b`. El agua queda en parte tapada por el borde de la pista (el suelo está 12 m bajo la calzada); C3 en `b`: 0,20 % → 0,34 %. Llegar al 6 % pediría un río serpenteante nuevo (rediseño), fuera de alcance. |
| 2 — sin farolillos cálidos | **Corregido** | 26 farolillos instanciados con halo aditivo, sin luces (`animas.ts`, reutiliza `createLanterns`): +3 llamadas, +~4 000 triángulos. Visibles en `a` y `c`. **Justificado, no tocado:** el desplazamiento de las llamas de escape en `b` es el turbo con el kart girando en foto fija (el mismo efecto que en la Laguna); es física/VFX compartida. |
| 3 — paleta contaminada / lunares | **Corregido en lo concreto; resto justificado** | Los lunares eran la gravilla de la Laguna, que volvió al Desván por un `replace` roto tras el merge de `main` (`materials.ts`). Los marrones/beige/rosas de oso, libros y lámparas son la identidad de «muebles gigantes de juguete»: remapearlos a toon morado cambiaría el circuito entero y queda como decisión de Carlo. |
| 4–8 | Sin tocar | Bordillos/postes-calavera, cielo, rueda/coleta de Lía y HUD son del release 1 o de otras fases. |

## Verificación final de Hydrogen (1 llamada, con capturas nuevas y antiguas)
1. Agua/haz en `b`: **Sí**, haz vertical turquesa y resplandor cian en la base; la lámina de agua queda parcialmente tapada por el borde y se percibe más como foco.
2. Farolillos en `a`: **Sí**, varios naranja-amarillos con halo a ambos lados (también en `c`).
3. Calzada sin lunares: **Sí**, en las cuatro capturas.
4. Pendiente frente a `ejemplo1`: (a) agua con superficie orgánica/espuma y haz con bordes suaves (hoy es un cono recto de bordes duros que nace de una nube); (b) cielo índigo más oscuro y bruma por capas, nubes poligonales de contorno duro; (c) bordillos más gruesos con postes, vegetación voluminosa y farolillos cerca de cámara en `b`/`d`.

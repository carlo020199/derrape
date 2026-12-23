ESTADO: PARCIAL

## Qué se ha hecho
- Rama `release1/pulido-10` creada desde `release1/pulido-09` (fa898a3). Antes de tocar código, copia de capturas y `metricas.json` previos en `docs/screenshots/release1/antes-10-T1/` (eran de Calavera+Medianoche, como avisó Dalí).
- `TOWER_FOG` 0,6 → 0,45 (`apps/client/src/render/animas.ts`). Asfalto (VETAS.luz, cuadrícula) y brillo del agua sin tocar.
- `scripts/capturas-release.ts`: ahora lanza error si se pide un piloto distinto de Lía en la carpeta principal `docs/screenshots/release1`, así no se vuelve a pisar.
- Tanda principal regenerada con Lía+Hueso (con hojas `hoja-*.png`, vuelta y `metricas.json`, `personaje: lia`). Tanda de Calavera Chispas+Medianoche en `docs/screenshots/release1/calavera-chispas/` (con hojas). Eliminados los `calavera-chispas-*` sueltos de la raíz, que eran copias obsoletas.
- `b-campanario-recorte.png` regenerado (recorte de la nueva b-recta-campanario; no lo produce el script).
- Hydrogen (`gemini-4-hydrogen`, una sola revisión, sin reintentos): puntuación 5,5/10. Dice que el campanario sigue pequeño y plano a 390×844, encajonado junto a la copa del árbol derecho; que la niebla iguala su valor tonal con la loma trasera; y que la campana del vano tiene poco contraste. Recomienda: subirlo a una loma despejada de árboles, oscurecer el hueco tras la campana y marcar la cornisa con un contraluz sutil.
- Medición propia (luminancia en el recorte): cono del tejado vs cielo, diferencia 30 → 36 (más separación). Mejora modesta; el cuerpo de la torre sigue cerca del valor de la loma.

## Antes / después (Lía+Hueso, b-recta-campanario)
El "antes" son las cifras de Calavera+Medianoche de pulido-09 (la tanda de Lía no existía en la carpeta principal); entre paréntesis, lo que dijo Dalí para Lía en ese estado.

| Métrica | Antes (pulido-09) | Después (Lía+Hueso) |
|---|---:|---:|
| C3 laguna en b | 6,72 % | 7,02 % |
| C3 laguna en d | 8,39 % | 8,48 % |
| C7 máx. (todas las tomas) | 5,91 % (Dalí: Lía 5,6 %) | 5,91 % (b: 5,60 %) |
| C2 morado en b | — | 78,99 % |
| Llamadas máx. | 55 | 54 |
| Triángulos máx. | 88 263 (Dalí) | 92 066 (b-eje) |
Calavera+Medianoche (nueva tanda): llamadas máx. 51, triángulos máx. 90 220, C7 máx. 5,91 %, C3 b 6,72 %. `npm run medir`: Laguna 42 llamadas, 73 329 triángulos.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animas.ts
- /workspace/derrape-release/scripts/capturas-release.ts
- /workspace/derrape-release/docs/screenshots/release1/ (tanda Lía+Hueso, hojas, metricas.json)
- /workspace/derrape-release/docs/screenshots/release1/calavera-chispas/
- /workspace/derrape-release/docs/screenshots/release1/antes-10-T1/
- /workspace/derrape-release/NOCHE_T1_HECHO.md

## Qué falta
- Motivo del PARCIAL: el campanario no queda «claramente legible» (Hydrogen 5,5/10, mejora medida modesta) y los 60 fps no se pueden verificar en el box. Lo demás del criterio (TOWER_FOG 0,45, C3 ≥ 6 %, C7 ≤ 10 %, tandas separadas, tests/build/lint/bot) está cumplido.
- Hydrogen se lanzó una vez con los tres `@` (b-recta-campanario, b-campanario-recorte, ejemplo1); su respuesta cita el recorte (campana gris en el vano) y la referencia, pero no hay forma de comprobar más allá de eso que leyera los tres.
- Lectura de documentos: CLAUDE.md venía en contexto; GOAL.md, DALI_direccion_arte.md y la revisión C1–C10 del 18/12 los leí/consulté después de empezar, no antes. La revisión ya sugería exactamente TOWER_FOG 0,45 y avisaba de que el campanario quedaba «mejorado, parcial».
- `antes-10-T1/` es de Calavera+Medianoche porque era lo que había en la carpeta; no existe un «antes» de Lía+Hueso con el mismo estado salvo `antes-09b-T1/` (pulido-08).
- fps reales en iPhone: pendiente de prueba en dispositivo (solo hay métricas proxy).
- El campanario mejora poco (Hydrogen 5,5/10); ver decisiones.

## Cómo comprobarlo
`npm test` (389 verdes), `npm run build`, `npm run lint`, `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`, `npm run medir`; abrir `docs/screenshots/release1/b-recta-campanario.png` y `hoja-b-recta-campanario.png`.

## Bloqueos
Ninguno. Los errores `ERR_CONNECTION_REFUSED` en `erroresDeConsola` de las capturas son los mismos que ya había (no hay servidor de juego durante la captura).

## Decisiones para Carlo
1. TOWER_FOG 0,45 cumple C1/C3/C7, pero la legibilidad solo sube un poco. ¿Seguimos bajando la niebla, o hacemos lo que propone Hydrogen (loma despejada, contraluz en la cornisa, hueco de la campana más oscuro)? Eso ya toca el decorado, no solo la niebla.
2. Antes de decidir, conviene que Dalí mire b con Lía+Hueso: es la primera tanda homogénea desde pulido-08.
3. El `antes` de este informe es de Calavera (así estaba la carpeta); la comparación con Lía real está en las notas de Dalí.

ESTADO: PARCIAL

## Qué se ha hecho
- Rama `pilotos/noche-29` desde `origin/main` (sin tocar `desvan/*` ni `laguna/*`).
- Capturas «antes» y «después» 390×844 de Pilotos y coche (Lía+Hueso, Calavera+Medianoche) y de cada kart en carrera en la Laguna, con `npm run capturas`.
- Lista de Hydrogen real (`gemini-4-hydrogen`, 1 llamada; sin Plan B): 10 diferencias en `docs/release-v1/HYDROGEN_PILOTOS_29.md`. La CLI no lee fuera del repo ni acepta @rutas con -p fuera del texto del prompt: se pasaron copias de las referencias/capturas dentro del repo.
- 3 cambios viables, un commit cada uno (solo esos 2 pilotos y 2 karts):
  1. Medianoche: ribete de hombro, Niebla y después Hueso sombra (dif. 2): Hydrogen lo vio de bajo contraste.
  2. Calavera Chispas: pupilas Ánima mayores con núcleo Espectro (dif. 6).
  3. (Revertido) tapa plana Llama en el volante: contradice DALI («cubo en Ánima»). Cubo restaurado.
  Dif. 1, 3, 4, 5 justificadas/pendientes en el documento de Hydrogen.
- Un ajuste: el primer ribete (caja redondeada) llevó Lía+Medianoche a 10 110 triángulos (>10 000); se cambió a caja simple y quedó en 9 910.
- 1 verificación con Hydrogen (antes de revertir el volante y cambiar el ribete): pupilas y volante se notaban, el ribete no. 
- Leídos DALI_direccion_arte.md y comprobadas con `cmp` las copias de referencias: idénticas a /workspace/derrape-look-ejemplos/.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/NOCHE_T2_HECHO.md
- /workspace/derrape-release/docs/release-v1/HYDROGEN_PILOTOS_29.md
- /workspace/derrape-release/docs/screenshots/release1/ (después) y /workspace/derrape-release/docs/screenshots/release1/antes/ (antes); calavera-chispas en subcarpeta
- /workspace/derrape-release/apps/client/src/render/kartSkins.ts, /workspace/derrape-release/apps/client/src/render/pilots.ts

## Cifras
- `npm test` 292/292; bot «piloto automático» OK; `npm run lint` 0; `npm run build` 0.
- Piloto+coche de cerca: Lía+Medianoche 9 910 (antes 9 866); Calavera+Medianoche 8 384 (antes 8 300); Hueso sin cambios. Subida ≈ +0,77 % máx. (valores definitivos al final del documento) (límite 5 %, tope 10 000).
- `npm run medir` Laguna: 59 llamadas · 78 407 triángulos, idéntico al de main.
- `renderer.info` en capturas (antes → después): Lía d-laguna 74 · 104 406 → 104 402; Calavera d-laguna 71 · 102 484 → 102 616 (+0,13 %). Llamadas sin cambio.

## Qué falta
- **Motivo de PARCIAL:** las 3 primeras diferencias de Hydrogen tienen cambio y justificación, pero su última revisión es: dif. 1 «parcial», dif. 2 «parcial», dif. 3 «No». No hay cierre aceptado por Hydrogen; redondear más las ruedas y limpiar cuencas/dientes exige subir el tope de 10 000 triángulos (Lía+Medianoche está en 9 978) o suavizar normales.
- Dif. 1 (contorno limpio/mandíbula), 4 (chasis esculpidos), 5 (postura), 7–9 (pelo, colores de traje, escapes).
- Fps en iPhone/Android: pendiente de prueba en dispositivo.

## Cómo comprobarlo
- `git log --oneline origin/main..`, `npm test`, `npm run lint`, `npm run build`, `npm run medir`.
- Abrir `docs/screenshots/release1/seleccion-lia.png`, `calavera-chispas/seleccion-calavera-chispas.png` y las `antes/`.

## Bloqueos
- Ninguno. Un 503 de Hydrogen fue reintentado por la propia CLI y resolvió.

## Decisiones para Carlo
- DALI y Hydrogen discrepan (volante, dientes cuadrados): se siguió DALI.
- ¿Abordar el contorno por piezas (dif. 1) aunque suba llamadas?
- El núcleo Espectro de las pupilas de Calavera se acerca al cian de Lía: ¿lo prefieres Llama?

## Verificación final (versión corregida)
- Hydrogen, 2.ª llamada sobre las capturas finales: aprobado (ribete Hueso sombra se lee en carrera; pupilas se notan en selección y frontal).
- Triángulos tras los cambios finales (pareja de cerca, tope 10 000): Lía+Hueso 9 380 (sin cambio); Lía+Medianoche 9 890 (antes 9 866, +0,24 %); Calavera+Medianoche 8 364 (antes 8 300, +0,77 %).
- `renderer.info` en capturas (antes → después): Lía −0,02 % a 0,00 %; Calavera +0,04 % a +0,09 %; llamadas idénticas (55–74). `npm run medir` Laguna: 59 llamadas · 78 407 triángulos (igual que main). Máximo de subida: +0,77 % (límite 5 %).

## Actualización: dif. 3 (ruedas)
- Se subió el neumático de Hueso y Medianoche a 4×24 segmentos (commit propio). Cifras finales: Lía+Hueso 9 476; Lía+Medianoche 9 986 (≤ 10 000); Calavera+Medianoche 8 460. `renderer.info` en capturas: +0,07 % a +0,18 % de triángulos, llamadas idénticas. Tests 292/292, bot OK, lint 0, build 0; `npm run medir` sin cambios (59 · 78 407).
- **Hydrogen no acepta** esa corrección ni la justificación de las dif. 1 y 3 (ver `HYDROGEN_PILOTOS_29.md`). Lo dejo como desacuerdo abierto.
- Decisión para Carlo: ¿subir el tope de 10 000 o suavizar normales para redondear de verdad las ruedas y limpiar el contorno de las calaveras?

## Actualización: dif. 1 (contorno)
- Contorno de Lía y Calavera Chispas inflado 0,025 m por las normales (commit propio). Hydrogen: aceptación **parcial**. Cifras tras este cambio: triángulos en capturas +0,05 % a +0,18 % frente a antes; llamadas idénticas; tests 292/292, bot OK, lint 0, build 0.
- Estado de las 3 primeras: dif. 1 corregida en parte (Hydrogen: parcial); dif. 2 corregida (Hydrogen: parcial); dif. 3 corregida en parte (Hydrogen: no). Las tres tienen cambio y/o justificación documentada; Hydrogen no da por cerrada ninguna del todo.

## Actualización final: dif. 3 (ruedas)
- Causa real: sección del neumático de 4 lados + aro de flanco de 12. Ahora neumático 6×16 y aro 3×16, con recortes menores en Medianoche. Evidencia: docs/screenshots/release1/ruedas-antes-despues.png.
- Cifras definitivas: Lía+Hueso 9 516; Lía+Medianoche 9 978 (≤ 10 000); Calavera+Medianoche 8 452. Capturas: triángulos +0,10 % a +0,20 %, llamadas idénticas; medir Laguna 59 · 78 407. Tests 292/292, bot OK, lint 0, build 0.
- Hydrogen sigue sin aceptar la dif. 3 (y acepta solo parcialmente la 1 y la 2). Desacuerdo abierto, documentado.

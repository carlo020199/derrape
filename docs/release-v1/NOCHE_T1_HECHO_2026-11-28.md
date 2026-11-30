ESTADO: COMPLETO

> La versión anterior de este archivo (Laguna, 28-nov) está en `docs/release-v1/NOCHE_T1_HECHO_2026-11-28.md`.

## Qué se ha hecho
- Rama `desvan/pulido-30` creada desde `desvan/pulido-29` (PR #24, sin fusionar). No se tocó `main`, `laguna/c3-terraplen` ni los stashes.
- **Hydrogen (real, no Plan B):** 1 llamada para la lista priorizada (8 diferencias) → `docs/screenshots/desvan/HYDROGEN_lista_30.md`. La primera invocación falló por sintaxis de la CLI (las rutas `@` van dentro del `-p`); no hubo 429/503. 1 llamada final de verificación, con respuesta incluida en el mismo archivo.
- **Prioridad fija (agua en la captura b):** charco de luna extra delante de las eses (d=720) y radio 30→40 m. Ahora se ven el haz turquesa y una banda de agua cian desde `b-eses-muebles`. Sin luces nuevas y sin tocar el trazado. Test nuevo `desvanLuz.test.ts` (colocación y visibilidad desde 640 m).
- **Diferencia 3 de Hydrogen (paleta/materiales):** la calzada de tablones del Desván había vuelto a salir con lunares de gravilla (el `replace` de `materials.ts` dejó de coincidir tras el merge de `main`, que cambió 1,6/1,2 → 1,3/1,0). Ahora es una regex.
- **Diferencia 2 de Hydrogen (VFX):** 26 farolillos instanciados con halo aditivo (reutiliza `createLanterns`, sin luces reales); Brasa/Llama, visibles en `a` y `c`.
- 4 commits de cambio + lista + capturas/medidas (uno por cambio). Capturas anteriores en `docs/screenshots/desvan/antes-30/`.
- Verificación: `npm test` 294/294, bot «piloto automático» 1 passed, `npm run lint` limpio, `npm run build` limpio.

## Cifras
- `npm run medir` Desván: **49 llamadas · 58 462 triángulos** (antes 46 · 54 412). Límite ≤ 90 / ≤ 110 000: dentro.
- `renderer.info` en capturas 390×844: 47–54 llamadas · 63 625–72 153 triángulos.
- C2 morado 80,9–90,5 %, casi negro ≤ 0,93 %.
- C3 (agua) en `b`: 0,20 % → 0,34 %; `a` 0,48 %; `d` 1,62 %. **No llega al 6 %** del criterio (ver Decisiones).
- `medidas.json`, clave `desvan_pulido30`.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/desvanLuz.ts (+ desvanLuz.test.ts), animas.ts, materials.ts
- /workspace/derrape-release/docs/screenshots/desvan/{a-salida,b-eses-muebles,c-rail-triturbo,d-plataforma}.png y metricas.json
- /workspace/derrape-release/docs/screenshots/desvan/antes-30/ (capturas anteriores)
- /workspace/derrape-release/docs/screenshots/desvan/HYDROGEN_lista_30.md
- /workspace/derrape-release/medidas.json
- /workspace/derrape-release/NOCHE_T1_HECHO.md y docs/release-v1/NOCHE_T1_HECHO_2026-11-28.md
- PR: https://github.com/carlo020199/derrape/pull/25 (base desvan/pulido-29, sin fusionar)

## Qué falta
- Prueba de fps en iPhone/Android: **pendiente de prueba en dispositivo**.
- Lo que Hydrogen señala como pendiente: agua con superficie orgánica y haz de bordes suaves, cielo/bruma por capas, bordillos con postes y vegetación voluminosa.
- La posición exacta de la captura `d-plataforma` no estaba registrada; se usó `1270,0,0` (cajas `?` y mueble-torre, parecido al antiguo).

## Cómo comprobarlo
- `git log --oneline -8`; abrir `docs/screenshots/desvan/b-eses-muebles.png` (haz y agua turquesa arriba a la izquierda) y `a-salida.png` (farolillos).
- `npm run dev -w @derrape/client` y `/?track=desvan-de-las-maravillas&foto=640,0,0`.
- `npm test`, `npm run lint`, `npm run build`, `npm run medir`.

## Bloqueos
- Ninguno. Aviso: al archivar el `NOCHE_T1_HECHO.md` anterior (no versionado, excluido por `info/exclude`) lo sobrescribí por error; lo restauré a mano desde lo leído al inicio (puede tener diferencias menores de formato). Además, un `pkill -f vite` mío mató mi propia shell a mitad de turno (sin pérdida: nada estaba sin commitear salvo copiar capturas, repetido).

## Decisiones para Carlo
- ¿Quieres que el Desván llegue de verdad al 6 % de C3? Haría falta un río/cinta de agua serpenteante visible en las eses (rediseño ligero del decorado), no solo charcos. Hoy el agua se ve, pero ocupa <2 % de la pantalla.
- ¿Remapear los marrones/beige/rosas de los muebles (oso, libros, lámparas) a la paleta morada? Hydrogen lo pide, pero cambia la identidad de «juguetes gigantes».
- ¿Los farolillos tienen sitio en un desván? Funcionan como puntos cálidos (C5); si prefieres otra cosa, se quitan en 4 líneas de `animas.ts`.
- El haz de luz nace visiblemente de una nube en `a`/`c` y tiene bordes duros; ablandarlo es barato si lo quieres.

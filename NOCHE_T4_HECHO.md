ESTADO: PARCIAL

## Qué se ha hecho
- Rama `desvan/pulido-28` desde origin/main. Capturas 390×844@2x del circuito 13 (salida, eses con muebles, raíl triturbo, plataforma flotante), antes y después.
- Tres arreglos baratos, sin tocar física, trazado ni nombre: (1) pantallas de lámpara solo emisivas cálidas, (2) niebla 55–200 → 80–260, (3) luz hemi 1,05→0,85 y key 1,1→1,4 (`themes.ts`, `desvanProps.ts`).
- `scripts/capturas-release.ts`: variable `TRACK` para capturar otros circuitos.
- `npm run medir` Desván: 43 llamadas · 53 710 triángulos (antes 43 · 53 782); límites 90 / 110 000 respetados.
- lint, build, `npm test` (292) y bot «piloto automático» en verde.
- PR abierto sin fusionar: https://github.com/carlo020199/derrape/pull/23

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/docs/screenshots/desvan/{a-salida,b-eses-muebles,c-rail-triturbo,d-plataforma}.png (+ metricas.json)
- /workspace/derrape-release/docs/screenshots/desvan/antes/ (las mismas, antes de los cambios)
- /workspace/derrape-release/docs/screenshots/desvan/HYDROGEN_lista.md
- /workspace/derrape-release/NOCHE_T4_HECHO.md

## Qué falta
- La lista de Hydrogen: no se pudo obtener (ver Bloqueos). La lista incluida es de Claude y está rotulada así.
- Revisión en iPhone real (fps y aspecto): pendiente de prueba en dispositivo.
- Puntos 4 y 5 de la lista (agua/luz grande, suelo y calzada planos) quedan sin hacer.

## Cómo comprobarlo
`npm run dev -w @derrape/client` y abrir `/?track=desvan-de-las-maravillas&foto=1790,0,0`; comparar con `docs/screenshots/desvan/antes/`. `npm run medir`, `npm run lint`, `npm run build`, `npm test`.

## Bloqueos
- Hydrogen (`gemini -m gemini-4-hydrogen`): «must specify GEMINI_API_KEY». No se usan claves de API por regla del turno.
- Reintento a las 03:2x: `~/.gemini/settings.json` tiene `selectedType: gemini-api-key` y no existe `oauth_creds.json` (la sesión de las noches anteriores ya no está). Sin login interactivo ni clave no hay forma legítima de llamar a Hydrogen; no he tocado `~/.gemini` (fuera de la carpeta permitida).

## Decisiones para Carlo
- ¿Reautenticar la CLI de Gemini en el box para que Hydrogen pueda hacer la pasada pendiente?
- ¿Aprobar el cambio de niebla/luz? Afecta a todo el circuito 13 (también al kart).
- ¿Hacer otra pasada para los puntos 4 y 5?

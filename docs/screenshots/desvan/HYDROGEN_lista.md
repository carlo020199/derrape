# Hydrogen vs referencias — Desván de las Maravillas (T4, 2026-11-29)

## Resultado de Hydrogen: NO DISPONIBLE
`gemini -m gemini-4-hydrogen -p "Compara @docs/screenshots/desvan/*.png con ejemplo1-3 según C1–C10…"` falla al instante:
`When using Gemini API, you must specify the GEMINI_API_KEY environment variable.` En el box no hay sesión de la CLI (la cuota
gratuita de las noches anteriores iba por otro acceso) y las reglas del turno prohíben usar claves de API. No hay lista de Hydrogen.

## Plan B: lista de Claude (NO es de Hydrogen)
Capturas «antes» en `docs/screenshots/desvan/antes/`, «después» en `docs/screenshots/desvan/`.

| # | Diferencia (C) | Estado |
|---|---|---|
| 1 | C5 — las pantallas de las lámparas se veían rosa polvo (tela toon crema bajo niebla) en vez de luz cálida como los farolillos de ejemplo1 | **Arreglado**: solo queda la pantalla emisiva (#FFD98A); −triángulos |
| 2 | C4/C7 — los muebles lejanos se diluían en la niebla (55–200 m) y perdían color | **Arreglado**: niebla 80–260 m |
| 3 | C1/C7 — luz muy plana (hemi 1,05 / key 1,1): los volúmenes de los muebles y el kart sin contraste toon | **Arreglado**: hemi 0,85, key 1,4 |
| 4 | C3 — no hay agua ni elemento luminoso grande en el tramo | **Arreglado (pulido 29)**: charcos de agua de luna turquesa (#1FA896/#3FF2C8/#7FFFE0) con un haz de luz aditivo cada uno (`desvanLuz.ts`, 2 mallas, sin luces); el haz se ve desde la salida |
| 5 | C7 — calzada Ciruela con motas, zonas planas grandes a los lados (suelo −12 m casi negro) | **Arreglado (pulido 29)**: calzada de tablones (tono por tablón, juntas, veta; sin gravilla) con `desvanAsphaltMaterial`; suelo de tablones con alfombras en shader (1 llamada). Laguna intacta |
| 6 | C9 — HUD igual que en la Laguna (ya validado) | Nada |

ESTADO: PARCIAL

Motivo del PARCIAL: Hydrogen no pudo responder (falta `GEMINI_API_KEY`, y las reglas del turno prohíben claves de API), así que "las 3 diferencias que más pesan según Hydrogen" no se pueden cumplir al pie de la letra. Las 3 diferencias implementadas salen de una comparación hecha por Claude con medidas de píxeles. Todo lo demás está hecho y verificado.

## Qué se ha hecho
- **Hydrogen**: `gemini -m gemini-4-hydrogen -p "…" @capturas @referencias` devolvió en 1,5 s `You must specify the GEMINI_API_KEY environment variable` (`~/.gemini/settings.json` pide `gemini-api-key` y no hay clave en el entorno). No es 429/503, así que no hubo reintentos. Segundo intento, con `GOOGLE_GENAI_USE_GCA=true` (login de Google en vez de clave): mismo error, porque `~/.gemini` no tiene `oauth_creds.json` y el login es interactivo. No se buscó ni se usó ninguna clave. **No hay opinión final de Hydrogen esta noche**; la última suya es la del 27-nov en `docs/release-v1/HYDROGEN_vs_referencias.md`.
- **Comparación de Claude** con `ejemplo1`/`ejemplo3` y C1–C10 (medida con píxeles). Se excluyó lo descartado (nubes traslúcidas, sombra de contacto, cámara más alta, bajar más el terraplén) y la toma d.
- **3 cambios, un commit cada uno** (rama `pulido/noche-28` desde `origin/main`):
  1. `a278d1b` Cielo más saturado: alto de pantalla `#3C3353` → `#33245D` (ref. `#150939`). Solo Ánimas (`themes.skyDeep`); Desván intacto.
  2. `f694faa` Calzada índigo saturado + línea guía Espectro `#3FF2C8` en el borde (shader, sin geometría). Una primera versión con menos gravilla subió la región plana a 12–16 % (C7 < 10 %) y se descartó; la final queda en 0,9–8,1 % en carrera.
  3. `7ec8fa6` Perspectiva aérea: colinas lejanas violetas y bruma más densa (solo Laguna/Ribera). Efecto sutil, porque el terreno tapa parte del horizonte.
  4. `207b205` Capturas, `medidas.json` (entrada `noche28`) y nota de Hydrogen.
- **Antes → después** (390×844 @2x, Calavera+Medianoche; Lía en `despues-lia`):
  - Cielo alto `#3C3353` → `#33245D`; calzada cerca `#1B152B` → `#23124B` (índigo en vez de gris).
  - Laguna `medir`: 59 llamadas · 78 407 triángulos → **igual** (sin geometría nueva). `renderer.info` en capturas: 55–74 llamadas · 87–104 k triángulos (≤ 90 / ≤ 110 000).
  - C2 morado 91,6–94,5 %, casi negro ≤ 1,6 %; C3 `d-laguna` 17,8 %.
- **Verificación en frío** (dev server parado): `npm test` 292/292, `npm run lint` 0, `npm run build` 0, bot «piloto automático» OK.
- **PR #21 abierto hacia `main`, sin fusionar**: https://github.com/carlo020199/derrape/pull/21

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/NOCHE_T2_HECHO.md (este informe; el anterior, del 27-nov, está en /workspace/derrape-release/docs/release-v1/NOCHE_T2_HECHO_2026-11-27.md)
- /workspace/derrape-release/docs/release-v1/noche28/antes-despues-a-salida.png (también `-b-recta-campanario`, `-c-curva-valla`, `-seleccion-calavera-chispas`)
- /workspace/derrape-release/docs/release-v1/noche28/antes/, /despues/, /despues-lia/ (capturas, hojas junto a ejemplo1/2 y metricas.json)
- /workspace/derrape-release/docs/release-v1/capturas/ (set final regenerado)
- /workspace/derrape-release/docs/release-v1/HYDROGEN_vs_referencias.md (sección 2026-11-28)
- /workspace/derrape-release/medidas.json
- Código: apps/client/src/render/{sky,materials,themes,animas}.ts y apps/client/src/game/raceSession.ts

## Qué falta
- Opinión de Hydrogen sobre el resultado (hace falta `GEMINI_API_KEY` en el entorno, o login OAuth interactivo).
- Prueba de fps en iPhone/Android: **pendiente de prueba en dispositivo**.
- Diferencias que siguen abiertas respecto a ejemplo1: árboles/vallas más grandes en primer plano, relieve de la orilla de la laguna, espuma y volutas en el agua, campanario con arcos y campana. Requieren rediseño.

## Cómo comprobarlo
- `git log --oneline origin/main..pulido/noche-28`; `npm test`; `npm run lint`; `npm run build`; `npm run medir`.
- `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`.
- Ver `docs/release-v1/noche28/antes-despues-*.png`.
- Capturas nuevas: `npm run dev -w @derrape/client` y `npm run capturas -- http://localhost:5173 <dir> calavera-chispas medianoche`.

## Bloqueos
- Hydrogen: sin `GEMINI_API_KEY` ni credenciales OAuth guardadas (ver arriba). No se eludió. **Es el único requisito del objetivo que no se puede cumplir sin que Carlo aporte una credencial o haga `gemini` login**; una vez hecho, basta repetir el comando de `docs/release-v1/HYDROGEN_vs_referencias.md` (prompt en el PR) con las capturas de `docs/release-v1/noche28/despues/`.
- Tests intermitentes con la máquina cargada: `track.test.ts` (Playa Dorada, dos tests distintos) y `groundBoost.test.ts` fallaron una vez cada uno mientras había dev server y otras sesiones activas; pasan en aislamiento y en la corrida en frío. No se tocó su código; conviene revisar sus timeouts.

## Decisiones para Carlo
- ¿Pasas `GEMINI_API_KEY` (capa gratuita) o haces `gemini` login para que Hydrogen valide esto? Si no, ¿te vale la comparación de Claude?
- `e-frontal` (no es toma de carrera) sube de 7,2 % a 10,3–10,9 % de región plana por la calzada más lisa. ¿Se acepta, o se sube la gravilla en cámara frontal?
- Ribera de las Ánimas comparte tema y recibe también el cielo, la calzada y la perspectiva aérea. Desván queda como estaba.
- Tu trabajo sin commitear de `laguna/c3-terraplen` lo guardé en un stash etiquetado `noche28-wip-carlo-laguna-c3` (copia en /tmp/carlo_wip.patch) para poder cambiar de rama. Ver sección siguiente.

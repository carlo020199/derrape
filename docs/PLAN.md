# Derrape — Plan del proyecto

## 1. Objetivo
Un juego de karts propio para echar carreras con los amigos desde el móvil, con iPhone y Android
en la misma partida, sin depender de ninguna tienda de apps.

**Versión 1.0 (la que jugaréis):** **10 circuitos, 8 personajes y 10 coches** disponibles desde el
principio, partidas de 2 a 8 amigos con código de sala, derrapes con turbo y objetos.
Catálogo completo en `docs/CONTENIDO.md`.

## 2. Decisión clave: juego web (PWA), no app nativa

| Opción | iPhone + Android juntos | Coste | Complicación |
|---|---|---|---|
| **Web / PWA (elegida)** | Sí, mismo código y enlace | Hosting gratis o casi | Baja |
| Godot / Unity nativo | Sí, pero dos builds | Cuenta de Apple (~99 $/año) + Google (~25 $ una vez) | **Para compilar para iPhone hace falta un Mac** |
| Capacitor (envolver la web) | Sí | Igual que nativo | Opción futura si algún día lo quieres en las tiendas |

Con la web: mandas un enlace por WhatsApp, lo abren y juegan. En iPhone, "Compartir → Añadir a
pantalla de inicio" lo abre a pantalla completa como si fuera una app.

## 3. Diseño del juego

### Controles (móvil, en vertical, estilo karts de móvil)
- **Acelerar siempre automático.** No hay botón de gas ni de freno.
- **Un dedo en cualquier parte de la pantalla:**
  - arrastrar a izquierda/derecha = girar (proporcional a lo que arrastras);
  - arrastrar lejos hacia un lado = **derrapar** en esa dirección; mientras mantienes el dedo
    el derrape sigue y cargas chispas; al **levantar el dedo**, mini-turbo.
- **Objetos:** tocar = usar; **deslizar hacia arriba = lanzar adelante**; **deslizar hacia abajo = lanzar atrás**.
  Con un segundo dedo también se pueden usar mientras el primero gira.
- **Opcional:** girar inclinando el móvil (giroscopio). En iPhone exige pedir permiso con un toque
  y servir la web por HTTPS.
- Teclado en PC para desarrollar y probar rápido.

### Conducción
- Física arcade: agarre alto, velocidad punta clara, choques suaves que rebotan sin frenar del todo.
- **Derrape con turbo:** arrastrar lejos al girar (Espacio en PC) → chispas nivel 1 → 2 → 3 según el tiempo →
  al soltar, mini-turbo proporcional.
- **Turbo de salida:** acelerar en el momento justo de la cuenta atrás.
- Rampas y saltos (los usan varios circuitos).

### Personajes y coches
- 8 personajes (ligero / medio / pesado) y 10 coches con estadísticas distintas.
- Pantalla de selección: personaje → coche (con barras de estadísticas) → color.
- Detalle en `docs/CONTENIDO.md`.

### Objetos (4, todos originales)
| Objeto | Efecto |
|---|---|
| **Nitro** | Acelerón de 1,5 s |
| **Mancha de aceite** | Se deja detrás; quien la pisa trompea 1 s |
| **Cohete** | Persigue al kart de delante; al impactar, trompo |
| **Escudo** | Bloquea un golpe durante 8 s |

Reparto según posición: los últimos reciben objetos mejores (así nadie se descuelga).
Ideas para después: muelle (salto), bomba de humo, imán que te engancha al de delante.

### Circuitos
- 10 circuitos en 2 copas (Copa Sol y Copa Luna), cada uno con su tema y su mecánica propia.
- Definidos como datos (spline 3D + decoración por kit de tema), así añadir uno no exige programar de cero.

### Modos
1. **Carrera libre multijugador:** el anfitrión elige circuito (o "aleatorio").
2. **Copa multijugador:** 5 circuitos seguidos con puntos y podio final.
3. Contrarreloj en solitario con fantasma de tu mejor vuelta (después de la 1.0).
4. Bots para rellenar huecos y practicar (después de la 1.0).

### Lobby
Crear sala → código de 4 letras + botón "Invitar" (comparte enlace por WhatsApp) → los amigos
entran → eligen personaje, coche y color → el anfitrión elige circuito o copa y pulsa EMPEZAR.
Si alguien pierde conexión, puede volver a la carrera en curso.

### Estilo visual
Low-poly colorido, sombras sencillas, sin post-procesado pesado. Assets gratuitos CC0 como base:
- Kenney.nl (packs de coches, karts y circuitos)
- Quaternius (personajes, animales y escenarios low-poly)

## 4. Arquitectura
Resumen (detalle en `CLAUDE.md`):
- Cliente web (Three.js) ↔ WebSocket ↔ servidor Colyseus.
- Cada móvil simula su kart; el servidor manda en salas, objetos, impactos, vueltas y resultados.
- Simulación del kart en `packages/shared` para poder testearla sin pantalla.
- Personajes, coches y circuitos son **datos** en `packages/shared` (no código suelto por todas partes).

## 5. Particularidades de móvil (checklist)
- [x] iOS no permite bloquear la orientación en el navegador → aviso "pon el móvil en vertical".
- [x] Pantalla completa real en iPhone solo como PWA (añadida a inicio) → manifest + iconos.
- [x] Audio: se desbloquea en el primer toque del usuario.
- [x] Giroscopio en iOS: pedir permiso tras un toque y solo con HTTPS.
- [ ] Vibración: funciona en Android, no en iPhone (no depender de ella).
- [x] Muesca / isla dinámica: respetar `safe-area-inset` en el HUD.
- [x] Evitar zoom por doble toque, selección de texto y scroll accidental.
- [x] Limitar resolución interna (pixel ratio máx. 2) y bajar calidad si los fps caen.
- [ ] Pausar al cambiar de app y reconectar al volver.
- [ ] Cargar solo el circuito que se juega y los karts presentes; la primera carga, por debajo de 10 s con 4G.

## 6. Fases

Cada fase termina con algo jugable, tests en verde y un commit. Prompts en `docs/PROMPTS.md`.

- [x] **Fase 0 — Esqueleto.** Monorepo, Vite + Three.js, servidor Colyseus vacío, scripts, Vitest, GitHub.
  *Hecho cuando:* `npm run dev` muestra un cubo girando y el servidor responde.
- [x] **Fase 1 — Conducir.** Kart arcade con teclado en un óvalo de prueba, cámara de persecución, derrape con turbo.
  *Hecho cuando:* conducir y derrapar en PC es divertido.
- [x] **Fase 2 — Móvil.** Controles táctiles en vertical, PWA, HUD básico, medidor de fps. Probar en iPhone y Android.
  *Hecho cuando:* se juega cómodo y a ~60 fps en los móviles de tus amigos.
- [x] **Fase 3 — Carrera y sistema de circuitos.** Formato de circuito como datos + kit de tema; circuito 1
  (Paseo del Puerto); checkpoints, vueltas, cuenta atrás, tiempos, pantalla final.
  *Hecho cuando:* puedes completar una carrera de 3 vueltas tú solo.
- [x] **Fase 4 — Multijugador.** Salas con código, lobby, sincronización e interpolación, posiciones, resultados.
  (Probado en local y contra Render desde fuera de la red de casa vía `scripts/smoke-live.ts`. Queda la pasada final con 2 móviles de amigos.)
  *Hecho cuando:* 2+ móviles en redes distintas corren juntos sin tirones.
- [x] **Fase 5 — Objetos.** Cajas, 4 objetos, reparto por posición, todo validado por el servidor.
  (Hecho en solitario y online; smoke online local + servidor Render despierto.)
  *Hecho cuando:* los objetos funcionan igual en todos los móviles.
- [x] **Fase 6 — Despliegue.** Cliente y servidor en Render (Frankfurt), HTTPS.
  - Web: https://derrape.onrender.com/
  - Servidor: https://derrape-servidor.onrender.com/health
  *Hecho cuando:* abres el enlace desde el móvil fuera de casa y funciona (aún no se invita a nadie).
- [x] **Fase 7 — Personajes y coches.** 5 personajes, 10 coches, estadísticas, pantalla de selección, modelos.
  (Datos + simulación + garage. Equilibrio simulado con `scripts/equilibrio.ts`: ~4 s entre el más rápido y el más lento. Falta medir fps con 8 karts en móviles de verdad.)
  *Hecho cuando:* se nota la diferencia entre un coche ligero y uno pesado y todo va fluido con 8 karts.
- [x] **Fase 8 — Circuitos 2 a 10.** Un circuito por sesión, en orden; luego Copas y elección de circuito en el lobby.
  *Hecho cuando:* los 10 circuitos se pueden jugar, cada uno con su mecánica, a ~60 fps en móvil.
- [x] **Fase 9 — Versión 1.0.** Sonido sintético, partículas, minimapa, pantalla de podio. (Falta la prueba final con amigos en iPhone + Android tras el despliegue.)
  *Hecho cuando:* jugáis una copa entera entre iPhone y Android sin problemas → **lanzamiento**.
- **Release 1 (rama `release/v1`)** — 2 pilotos, 2 coches y la Laguna de las Ánimas con el aspecto de `docs/release-v1/referencias/`.
  - [x] R1·Fase 1 — Base: paleta, Lilita One/Nunito y CSS del HUD/menús.
  - [x] R1·Fase 2 — Laguna: cielo, niebla, terreno, laguna, árboles, farolillos, vallas de hueso, bordillo, campanario.
  - [x] R1·Fase 3 — Fuego: escapes con sprites aditivos, chispas, turbo Espectro.
  - [x] R1·Fase 4 — Pilotos y coches: Lía + Hueso, Calavera Chispas + Medianoche, animaciones, selección sobre pedestal.
  - [x] R1·Fase 5 — Pulido y rendimiento; `medidas.json`.
  - [x] R1·T4 — Laguna rediseñada entera: trazado por clotoides (R ≥ 30 m, peralte progresivo calculado de la curvatura) para que el kart a fondo no frene en curva; turbos azul/naranja, raíl triturbo ×3, rampas S/M y gigante XL como el Desván.
  - [x] R1·T5 — Circuito 14 «Cresta del Páramo» (inspirado en la forma de un gran premio de bosque y colinas): 1 921 m con bajada a una compresión, gran subida peraltada en S, recta de cresta con rampas, chicane, horquilla doble, el Vórtice (cuenco peraltado), recta larga del oeste con salto XL y raíl triturbo ×3 antes de meta; 21 azules, 8 naranjas, rampas S/M/XL. Tema `cresta` (variante de Ánimas).
  - [x] R1·T6 — Circuito 15 «Tobogán de las Ánimas» (inspirado en un autódromo de montaña rusa): 1 965 m, horario, 20 m de desnivel; la Caída en picado, horquilla en el valle (−4 m), subida peraltada ciega con salto XL en la cresta sobre un barranco, Las Eses en bajada y Gran Curva Final de 84° peraltada hacia meta con raíl ×3; 22 azules, 9 naranjas, rampas S/M/XL. Tema `tobogan` (variante de la Cresta).
- **Circuito nuevo (rama `circuito/nuevo`, plan en `docs/circuito-nuevo/`):**
  - [x] CN·Fase 1 — Trazado «Desván de las Maravillas» + turbos de suelo azul/naranja, jugable en práctica en solitario.
  - [x] CN·Fase 2 — Rampas-mueble del Desván: turbo de aterrizaje ×1,5 durante 0,5 s, cadenas de 2 y 3, visual de muebles viejos.
  - [x] CN·Fase 3 — Raíl triturbo ×3 (50 m, del ancho de un kart) con barrido de cajas/aceite a 78 m/s.
  - [x] CN·Fase 4 — Rampas gigantes XL (a la plataforma flotante y la que termina en salto) y plataforma como tramo elevado de la pista con zonas `fall`.
  - [x] CN·Fase 5 — Asfalto pintado decorativo rosa y morado entre tramos (sin efecto de juego, 1 llamada de dibujo).
  - [x] CN·Fase 6 — Arte de fantasía del Desván (tema `desvan`: muebles gigantes, ambiente) + VFX/SFX de turbos (flechas animadas, destello, llamas por color, sonidos por código) + `PR.md`.
  - [ ] CN·Fases 7–8 — Cohete v2, pulido.
- [x] **Controles V2** (rama `release1/controles-01`, PR en borrador; pendiente de prueba en móvil, ver `docs/controles/PRUEBA_MOVIL.md`):
  - [x] F0 — medidor `npm run derrape` y medidas de partida (`docs/controles/medidas-antes.json`).
  - [x] F1 — física V2 del derrape: ángulo de carrocería `driftSlip`, contravolante sin meseta (recto cruzado a 0,7, a tope abre −0,3·base), entrada suave, saltito 0,30 s / 0,40 m.
  - [x] F2 — piloto automático con derrapes (`BotDriver.drift`): 6 circuitos con curva, 0 reapariciones, 0 frenazos.
  - [x] F3 — entrada táctil: zona muerta reescalada, curva, filtro 1€, derrape con espera de 80 ms, contravolante remapeado, buffer de 120 ms.
  - [x] F4 — el ángulo de carrocería real se dibuja y viaja por red (`NetKartState.slip?`).
  - [x] F5 — sensibilidad del giro (70/80/100 px) y overlay de métricas de fluidez.
  - [x] F6 — verificación, `docs/FISICAS.md`, `docs/controles/PRUEBA_MOVIL.md`.
- [ ] **Después de la 1.0:** bots, contrarreloj con fantasma, circuitos espejo, más objetos.

Consejo: aunque la 1.0 sea con todo el contenido, no esperes a tenerlo todo para probar: la sensación
de conducción (Fase 1–2) es lo que decide si el juego engancha.

## 7. Cómo probar en móviles durante el desarrollo
- Misma Wi-Fi: `npm run dev:host` y abrir `http://IP-del-PC:5173` en el móvil (sin giroscopio ni PWA).
- Con HTTPS: un túnel (p. ej. Cloudflare Tunnel) o el despliegue de la Fase 6.
- Pide a tus amigos el modelo de su iPhone para saber el mínimo que hay que aguantar.

## 8. Lo que necesitas antes de empezar
- PC con **Node.js LTS**, **Git** y **Claude Code** instalados (guía oficial: https://docs.claude.com)
- Cuenta de **GitHub** (repositorio privado)
- Cuentas en un hosting de cliente y otro de servidor (ver Fase 6; todas tienen opción gratuita o muy barata)
- Un iPhone a mano para probar (el de un amigo vale)

## 9. Riesgos
| Riesgo | Cómo se mitiga |
|---|---|
| Va lento en iPhones viejos | Low-poly, límite de pixel ratio, medir fps desde la Fase 2 |
| Lag entre jugadores | Simulación local + interpolación; servidor en Europa |
| Rarezas de Safari | Probar en iPhone en cada fase |
| 10 circuitos es mucho trabajo | Circuitos como datos + kits de tema + mecánicas reutilizables; uno por sesión |
| 10 coches desequilibrados | Estadísticas que suman lo mismo; ajustar todo en `tuning.ts` tras jugar |
| La descarga pesa demasiado | Cargar bajo demanda; modelos low-poly comprimidos |
| Problemas de propiedad intelectual | Todo original y assets CC0 anotados |

## 10. Decisiones abiertas (no bloquean empezar)
- Nombre definitivo del juego
- ¿Cuántos jugadores máximos? (4 es lo seguro; 8 si va bien)
- Nombres definitivos de personajes, coches y circuitos

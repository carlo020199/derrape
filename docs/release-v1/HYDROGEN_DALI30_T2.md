# Hydrogen — dali30_t2 (1 llamada, `gemini-4-hydrogen`, sin Plan B)

Entrada: `docs/screenshots/release1/antes-30b/d-laguna.png` (antes) y `docs/screenshots/release1/d-laguna.png` (después).
La primera invocación con `@rutas` fuera del texto de `-p` falló al analizar argumentos (sin llamada al modelo); la buena lleva las `@rutas` dentro del prompt.

1. Escapes: apenas hay diferencia visible en esta toma porque en «antes» ya brillaban; el efecto se sigue viendo bien.
2. Asfalto: se nota muchísimo y mejora; desaparece el ruido de puntos pequeños y queda un suelo limpio con manchas suaves y espaciadas.
3. Nubes: se nota sutilmente en la nube tras el tronco y mejora su separación frente al cielo oscuro.
4. Peor: al limpiar tanto el asfalto, el suelo se siente algo más plano y se distingue más la línea cian fina cruzando la pista.

Nota de Claude: el punto 4 coincide con la métrica C7 (ver NOCHE_T2_HECHO.md).

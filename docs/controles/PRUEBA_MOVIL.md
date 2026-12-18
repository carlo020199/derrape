# Qué probar en el móvil (controles V2)

iPhone y Android, **HTTPS**, en vertical, modo normal. Cada punto: **¿bien / regular / mal?** y una frase.
Activa en Ajustes (⚙): «Mostrar fps» y «Mostrar métricas del control» (abajo a la izquierda: `p95 … ms · lat … ms · Δ… · derrapes N (−M)`).

1. **Girar sin derrape (30 s).** Circuito de pruebas, 3 vueltas despacio.
   - ¿Un arrastre corto gira «un poco» y uno largo «mucho», sin escalones ni tirones?
   - ¿Al dejar el dedo quieto el kart va recto (sin temblor)?
   - ¿Da igual dónde pongas el dedo en la pantalla?
2. **Meter derrape (2 min).** Paseo del Puerto, curvas a derechas y a izquierdas.
   - ¿El saltito se nota **pero suave** (ni «salta» ni «se tira»)?
   - ¿Cuánto tardas en armar el derrape? ¿Lo notas lento? (hay que llegar a ≈ 44 px y quedarse ≈ 80 ms)
   - ¿Te salió un derrape **sin querer** al esquivar? (cuenta cuántos; el overlay lo cuenta en «derrapes N»)
3. **Contravolante (2 min).** Dentro de un derrape, lleva el dedo **de vuelta hacia donde empezaste**.
   - ¿El kart abre la curva poco a poco?
   - Con el dedo a ≈ 13 px del punto de inicio, ¿**va recto estando cruzado**? ¿Es fácil mantenerlo 2 s en la recta?
   - Con el dedo justo en el punto de inicio, el kart **abre un poco hacia el otro lado** (decisión de Carlo): ¿se nota bien o es demasiado?
   - ¿Hay un punto «raro» donde el giro cambia de golpe?
4. **Salir del derrape.** Levantar el dedo: ¿mini-turbo cuando toca? ¿Se lanza un objeto sin querer al soltar (toque corto)?
   ¿Te molestaría poder terminar el derrape **sin** levantar el dedo?
5. **Ver a los demás (2 móviles, o 1 móvil + PC, sala privada).** ¿El coche del otro se ve **cruzado igual** que el tuyo? ¿Tirones en su derrape?
6. **Tacto general.** ¿Cansa el pulgar? ¿Se tapa algo importante? ¿Los bordes de iOS (gesto «atrás») interfieren?
   Prueba la sensibilidad del giro en Ajustes: 70 / 80 / 100 px. ¿Cuál prefieres?
7. **Panel F1** (si hay teclado Bluetooth) **o los valores de abajo**: apunta con cuáles te gustó más
   `driftTurnBase` (1,6), `driftStraightAt` (0,7), `driftOpenMax` (0,3), `driftSlipBase` (0,50), `driftEntryTime` (0,3),
   y en `touch`: `driftDwellMs` (80), `driftTrigger` (0,55), `steerCurve` (1,35), `filterBeta` (3).
8. **Fotogramas.** Overlay: apunta el p95 (objetivo ≤ 20 ms). Si baja de 50 fps, avisa. Latencia «lat» objetivo ≤ 100 ms;
   Δ (salto máximo de giro por paso al girar suave) objetivo ≤ 0,15.

Objetivos del plan (sección 3.2): D1 p95 ≤ 20 ms · D2 latencia ≤ 100 ms · D3 Δsteer ≤ 0,15 · D4 ≤ 1 derrape accidental en 20 curvas
sin intención · D5 ≤ 2 derrapes fallidos en 20 intentos · D6 recto cruzado 2 s en ≥ 8 de 10 intentos.

**Devolver a la sesión:** las 8 respuestas + los valores favoritos + el modelo de móvil.

## Cómo probarlo en local
`npm run dev:host` y abrir `http://<IP del PC>:5173` desde el móvil (en la misma Wi-Fi; algunas funciones, como el giroscopio, exigen HTTPS).
Smoke con un dedo simulado en el PC: `npx tsx scripts/smoke-controles.ts` (con el cliente en marcha).

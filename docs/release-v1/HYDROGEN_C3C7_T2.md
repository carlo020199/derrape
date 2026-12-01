# Veredicto C3/C7 · noche del 2026-12-02 (T2, rama `laguna/c3c7-01`)

## Hydrogen: no disponible
Se usaron las 3 llamadas permitidas, con `bash -lc 'gemini -m gemini-4-hydrogen -p "…"'`:
1. **Error de uso del CLI** (`Cannot use both a positional prompt and the --prompt flag`): las rutas `@…` iban fuera del texto de `-p`. No llegó al modelo.
2. **503 UNAVAILABLE** («This model is currently experiencing high demand»).
3. Tras esperar 60 s, **429** (cuota).

Las tres llamadas usaban las mismas hojas:
- `antes-01/hoja-d-laguna.png`;
- `hoja-d-laguna.png`;
- `hoja-b-recta-campanario.png`.

## Plan B: lista de Claude (NO es de Hydrogen)
Comparación hecha a ojo sobre las hojas, junto a `ejemplo1`, y con las cifras de `scripts/capturas-release.ts`.

### C3, laguna ≥ 6 % (toma d)
- **Antes: NO PASA.** Lía 3,06 % y Calavera 2,73 %. La toma estaba a 113,5 m sobre el eje y dos árboles grandes tapaban el río en el centro.
- **Después: PASA.** Lía 6,44 % y Calavera 6,12 %; en el tercio medio-superior, 6,42 % y 6,10 %.
- El río se ve como una mancha alargada de izquierda a derecha, entre el 38 y el 49 % de la altura de la pantalla. Llega al tercio medio, pero **no al tercio superior** que pide Dalí («del tercio medio al tercio superior»).

### C7, región plana ≤ 10 % y laterales con relleno
- **Antes: NO PASA.** La región plana mayor iba del 19,9 % (d) al 32,7 % (b): era el asfalto liso bajo el kart.
- **Después: PASA en todas las tomas con la cámara de carrera** (a, b, c, d y f), en los dos pilotos:
  - Lía: 6,84 · 7,78 · 6,53 · 9,02 · 7,47 %;
  - Calavera: 6,84 · 7,78 · 6,53 · 9,02 · 6,84 %.
- Laterales de d:
  - a la izquierda, valla de calaveras, orilla y colina;
  - a la derecha, un árbol ánima, un poste de la valla y la loma.
- **No pasan** e-frontal (18,35 %) ni g-derrape-cerca (18,67 % Lía, 14,93 % Calavera). Son tomas extra con cámara especial (delante del kart o a 5,2 m), no la cámara de carrera. Antes daban 28–32 %.

### Rodadas: ¿se leen como rodadas o como defecto?
- Se leen como surcos oscuros de pista que siguen la curva. En la Ese ya no hay dientes de sierra: el lateral se calcula en mundo.
- Son **más marcadas que en `ejemplo1`**, donde el asfalto es casi liso y lo que da ritmo es el bordillo. En la recta b, cerca de la cámara, compiten un poco con el kart.
- Si Carlo las quiere más discretas, se puede bajar `RUTS.dark`, en `materials.ts`.
  - Ojo: con menos contraste el borde deja de romper los bloques de 32×32.
  - En las pruebas, con bandas de perfil suave al 50 % hacia Noche, b daba 28 %.
  - Con el perfil actual no se ha probado por debajo de 0,72; d (9,02 %) es la toma con menos margen.

### Los 3 problemas visuales que más pesan en d (después)
1. **El árbol ánima del centro** (marco de 118 m) sigue partiendo la mancha del río. En `ejemplo1` el agua queda libre en el centro del encuadre.
2. **La laguna no se ve «de frente»**, como en `ejemplo1`, al fondo de la curva. Asoma a la izquierda, tras la valla.
   - El kart va sobre el peralte de 26° de la Ese y se ve inclinado, aunque la cámara está nivelada (es el peralte, no la cámara).
3. **La casilla de objeto vacía** (marco Brasa, arriba a la derecha) tapa una parte del agua. Además, las rodadas de la curva son anchas y muy oscuras en la mitad inferior.

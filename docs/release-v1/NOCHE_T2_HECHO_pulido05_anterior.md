ESTADO: PARCIAL

Rama `release1/pulido-05`. Un commit hecho (8eaa27e, local, **sin push**; PR #38 sin actualizar). Hay cambios sin commitear en `animas.ts` y `animasProps.ts` y capturas regeneradas sin commitear. No se ha tocado `main`, `desvan/*`, `/workspace/derrape-cc/repo` ni los stashes. No se usó `GEMINI_API_KEY`.

## Qué se ha hecho
- **C7 (laterales):** `edgeTreeSlots` y `wadingTreeSlots` en `animasProps.ts`. En cada curva peraltada hay un árbol alto pegado a la valla, otro grande más atrás y matorral. Hay también árboles dentro del lago en las curvas, nunca bajo el vuelo de una rampa. Todo va en la misma BatchedMesh (0 llamadas nuevas). Los árboles de relleno de asfalto se saltan las curvas. Ribera no cambia. Para entrar en presupuesto: Cresta y Tobogán con 40 árboles de zancada, la salida y la llegada con la mitad de densidad y un `avoid` hacia el campanario.
- **C6:** vallas de la Laguna a 230 postes, así que el Sol Negro (metros 269–449) ya tiene postes-calavera con cuerda en `c-curva-valla` (comprobado en captura).
- **Z-fighting:** `LIFT` del turbo de suelo 0,05 → 0,13 m. Las franjas del bordillo peraltado (0,10 m) asomaban como cuñas moradas. Corregido en captura.
- **Pilar negro:** el campanario está en una isla a > 25 m del borde desde T1. En `b-recta` ya no hay pilar pegado al lateral.
- **Pruebas nuevas:** turbo ≥ 0,10 m sobre la calzada, valla en el Sol Negro, árboles de borde y de agua. En el último `npm test` completo: 376 pasan. Después se editó el código y no se volvió a ejecutar.
- **Medido (`medir`, 8 karts, barrido cada 20 m con `CIRCUITO`/`METROS`):** pico Laguna 93 133 triángulos (m1180), Cresta 93 845, Tobogán 90 423; ≤ 56 llamadas (límite 60 / 95 000). Excluye la parrilla amontonada en la zona 0–90 m.
- **Capturas (Lía y Calavera) y fotos de la Cresta 200/700/1000** regeneradas en el árbol de trabajo. Las anteriores están en `docs/release-v1/capturas/antes-t2/`.

## Archivos producidos (rutas absolutas)
- /workspace/derrape-release/apps/client/src/render/animasProps.ts, animas.ts, groundBoost.ts
- /workspace/derrape-release/apps/client/src/render/animasProps.test.ts, groundBoost.test.ts
- /workspace/derrape-release/scripts/medir-escena.ts (`CIRCUITO`, `METROS`)
- /workspace/derrape-release/docs/release-v1/capturas/ (Laguna, `calavera-chispas/`, `cresta/`, `antes-t2/`)
- /workspace/derrape-release/docs/release-v1/NOCHE_T2_HECHO_pulido04.md (copia del T2 anterior)

## Qué falta
- Ejecutar `npm test`, `npm run build`, `npm run lint` y el test del bot tras los últimos cambios sin commitear; el último `lint` limpio fue antes del último cambio de `animas.ts`. El servidor de desarrollo se cayó y no se relanzó.
- **Cambios sin commitear:** el recorte del agua sobre la calzada en `lagoonWaterGeometry` y la zona `avoid` del campanario (funcionan en captura, sin test). Falta decidir si se quedan. El recorte quita la «losa turquesa» sobre el asfalto a la derecha del kart en `a-salida` (ya estaba en 13ad48b, no es de este turno). Con esa losa, `c3_lagunaPct` de a-salida bajaba de 3,66 % a 1,39 % al quitarla: el 3,66 % de T1 incluía agua falsa.
- Commit, push y actualizar el PR #38. Actualizar `PENDIENTE.md` y `medidas.json`. Nada de esto está hecho.
- Las capturas del árbol de trabajo son de un estado anterior a los dos últimos cambios; hay que regenerarlas.
- No se ha hecho `git push`.

## Cómo comprobarlo
`npm run dev -w @derrape/client`, luego `npm run capturas -- http://localhost:5173 docs/release-v1/capturas lia`. La Cresta: `TRACK=cresta-del-paramo FOTOS="foto-200:200,0,0;foto-700:700,0,0;foto-1000:1000,0,0" npx tsx scripts/capturas-release.ts http://localhost:5173 /tmp/cr lia`. Presupuesto: `CIRCUITO=cresta-del-paramo METROS=100,200,700 TOMAS=1 KARTS=8 npx tsx scripts/medir-escena.ts`. Bot: `npx vitest run packages/shared/src/race.test.ts -t "piloto automático"`.

## Bloqueos
Se cortó el turno por presupuesto semanal.

## Decisiones para Carlo
- **Región plana < 10 %:** en Cresta `foto-700` da 10,9 % y `foto-1000` 16,5 %. Es el asfalto junto al kart, no un lateral vacío (comprobado con superposición). Los laterales sí tienen árboles y vallas. El criterio necesita la métrica solo-lateral ya propuesta en `PENDIENTE.md`. No toqué el asfalto.
- **Presupuesto justo:** el margen es de 1 000–2 000 triángulos (Laguna 93 133, Cresta 93 845 de 95 000). Más árboles exigen recortar otro decorado (nubes, farolillos).
- **Campanario:** desde `a-salida` no se ve (a ~330 m, pasado el plano lejano) desde 13ad48b. No lo causan estos cambios. Habría que acercarlo o alargar el plano lejano.
- **Lateral izquierdo en `c-curva-valla`:** el primer plano sigue siendo agua lisa. Los árboles no entran en el encuadre por el campo de visión. Los árboles de agua solo se ponen en curvas.
- No he verificado fps en móvil (pendiente de prueba en dispositivo).

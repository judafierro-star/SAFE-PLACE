# Safe Place

Installable web app (React 19 + Vite + TS + vite-plugin-pwa) for Juanda (j, Pit Wall theme) and Saimar (s, Girasol theme), plus a Maestro profile (m).

- `npm run dev` / `npm run build` / `npm test` (Vitest)
- Data: `src/data/store.ts` (localStorage `sp:` prefix; Firestore in Part 7). Visibility: privado | compartido | juntos.
- Logic in `src/logic/*` (habits, mood, trophies, agenda, posts), screens in `src/screens/*`, design in `src/styles/`.
- Map: `docs/MAPA.md`. Pending work: `docs/PENDIENTES.md`. Close each session with tests, a commit, a map update and the text to start the next one.

## Reglas del proyecto (Juanda, 2027-01-01)
- Un push a `main` PUBLICA la app: solo con su "sí" directo en esa conversación. Si son solo documentos, el commit lleva [skip ci] para que no publique.
- El repositorio es público: nada personal en código, documentos, pruebas ni commits. Lo personal va solo en Firestore.
- El regalo de cumpleaños ya se entregó y vive en Más: no tocarlo.

## Tarea nueva, conversación nueva (regla de Juanda, 2027-01-01)
- Si Juanda pide o aprueba algo nuevo que no es continuación de lo que se está haciendo aquí, abrirle automáticamente una conversación nueva en este mismo repositorio. Si no se puede abrir, darle el botón o el mensaje listo para pegar. Si es de otra app, decirle en qué repositorio abrirla: cada app queda en su propio grupo del menú.
- Lo que él no pidió ni aprobó no se abre: va a `docs/PENDIENTES.md`. Máximo tres a la vez y nunca sobre los mismos archivos.
- El mensaje de la nueva lleva solo lo necesario: objetivo, archivos, decisiones tomadas, qué falta y cómo saber que quedó. Sin claves ni datos personales. Título corto con el nombre de la app y la tarea.
- Se queda aquí: dudas, ajustes y correcciones de la misma tarea. Si él dice "hazlo aquí", se hace aquí.
- Al terminar una tarea: dejar lo pendiente anotado en el proyecto y ofrecer archivar la conversación.

# Safe Place

Installable web app (React 19 + Vite + TS + vite-plugin-pwa) for Juanda (j, Pit Wall theme) and Saimar (s, Girasol theme), plus a Maestro profile (m).

- `npm run dev` / `npm run build` / `npm test` (Vitest)
- Data: `src/data/store.ts` (localStorage `sp:` prefix; Firestore in Part 7). Visibility: privado | compartido | juntos.
- Logic in `src/logic/*` (habits, mood, trophies, agenda, posts), screens in `src/screens/*`, design in `src/styles/`.
- Map: `docs/MAPA.md`. Pending work: `docs/PENDIENTES.md`. Close each session with tests, a commit, a map update and the text to start the next one.

## Tarea nueva, conversación nueva (regla de Juanda, 2027-01-01)
- Si Juanda pide algo nuevo que no es continuación de lo que se está haciendo aquí (otra tarea, otro módulo, otro proyecto o herramienta), no empezarlo en esta conversación: ofrecerle una independiente con un botón, usando `start_session` (tarjeta para abrirla) solo si la tarea es de este mismo repositorio: la tarjeta la ubica en el menú bajo el repositorio de esta conversación. Si es de otra app, o esa herramienta no está, darle el mensaje listo para pegar y decirle en qué repositorio abrir la conversación nueva. Cada app debe quedar en su propio grupo del menú.
- El mensaje de la nueva lleva solo lo necesario: objetivo, archivos, decisiones tomadas, qué falta y cómo saber que quedó. Sin claves ni datos personales. Título corto con el nombre de la app y la tarea.
- Se queda aquí: dudas, ajustes y correcciones de la misma tarea. Si él dice "hazlo aquí", se hace aquí.
- Al terminar una tarea: dejar lo pendiente anotado en el proyecto y ofrecer archivar la conversación.

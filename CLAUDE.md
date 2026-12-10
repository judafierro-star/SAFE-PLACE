# Safe Place

Installable web app (React 19 + Vite + TS + vite-plugin-pwa) for Juanda (j, Pit Wall theme) and Saimar (s, Girasol theme), plus a Maestro profile (m).

- `npm run dev` / `npm run build` / `npm test` (Vitest)
- Data: `src/data/store.ts` (localStorage `sp:` prefix; Firestore in Part 7). Visibility: privado | compartido | juntos.
- Logic in `src/logic/*` (habits, mood, trophies, agenda, posts), screens in `src/screens/*`, design in `src/styles/`.
- Map: `docs/MAPA.md`. Close each session with tests, a commit, a map update and the text to start the next one.

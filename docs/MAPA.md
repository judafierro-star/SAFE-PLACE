# Map

| Part | Status |
|---|---|
| 1 Foundation (profiles, PIN, themes, PWA, Más, Maestro) | done |
| 2 Habits, mood, GP, trophies | done |
| 3 Agenda (holidays CO, repeats, .ics, countdown) | done |
| 4 Nosotros: wall, side by side + couple goals, memories (jar, album), profile (photo, about), unread badge, private mood detail | done |
| 7 Firebase: hosting (GitHub Actions), Google sign-in, Firestore rules (firestore.rules), sync (src/firebase/sync.ts) | done (Storage not enabled; rules deployed by REST, not by CI) |
| 5 Juntos: 10 modules in src/screens/juntos (generic FormSheet), tab "Juntos" in Nosotros, sticker posts | done |
| 6 Mi vida: finanzas privadas (cuentas, movimientos, presupuesto, deudas, ahorros; logic/finance.ts), Universidad, Fe, Taller, Salud, Proyectos, Amigos, Trabajo, Iglesia, Paddock (F1 via Jolpica API), Revisión; generic ListModule; "Seguir a" the other (read-only, shared only) | done |
| 8 Push: FCM token per device (src/firebase/push.ts, items col "devices"), custom SW src/sw.ts (injectManifest), scheduler scripts/notify.ts + .github/workflows/notify.yml every 20 min, pure rules in src/logic/notify.ts, deep links ?go= | done |

| Logo: pixel-art heart (public/logo.svg, 32x32 grid, crispEdges); icons regenerated from it; proposals in docs/logo-variants (pixel, neon) | done |

## Next (agreed order)
1. Migrate data from the old artifact "UN MUNDO COMPARTIDO" (claude.ai artifact 0a2b265d-92d5-47e5-af2b-9da86bb31465): read how it stores data, add an "Exportar a Safe Place" button there, write an importer here that maps to the new collections with the right visibility.
2. Universidad private by default (decision 7) + weekly automatic Firestore backup via GitHub Actions.
3. Fe (rotating verse, "Oré por ti" + push, saved verses) and Saimar's home (20-question survey, phrase of the day, messages from Juanda).
4. Juanda: pomodoro, quick-add +, Enlaces, level by points; GP result on Sunday.
5. Extra push (comments, capsule ready, budget 80 %, tithe, low mood to Juanda) and Apple Calendar webcal subscription.

Notes: repo is public (unlimited Actions minutes). Firestore rules live in firestore.rules but are not deployed by CI. The service account key should be rotated (it was pasted in chat); the GitHub secret FIREBASE_SERVICE_ACCOUNT is used by deploy and notify workflows.

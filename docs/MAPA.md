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

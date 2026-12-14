# Map

| Part | Status |
|---|---|
| 1 Foundation (profiles, PIN, themes, PWA, Más, Maestro) | done |
| 2 Habits, mood, GP, trophies | done |
| 3 Agenda (holidays CO, repeats, .ics, countdown) | done |
| 4 Nosotros: wall, side by side + couple goals, memories (jar, album), profile (photo, about), unread badge, private mood detail | done |
| 7 Firebase: hosting + firestore.rules (both deployed by deploy.yml), Google sign-in, Firestore rules (firestore.rules), sync (src/firebase/sync.ts) | done (Storage not enabled; rules deployed by REST, not by CI) |
| 5 Juntos: 10 modules in src/screens/juntos (generic FormSheet), tab "Juntos" in Nosotros, sticker posts | done |
| 6 Mi vida: finanzas privadas (cuentas, movimientos, presupuesto, deudas, ahorros; logic/finance.ts), Universidad, Fe, Taller, Salud, Proyectos, Amigos, Trabajo, Iglesia, Paddock (F1 via Jolpica API), Revisión; generic ListModule; "Seguir a" the other (read-only, shared only) | done |
| Migración: src/logic/migrate.ts (planMigration, ids `old-…`, idempotente), Más → Datos → Importar reconoce el JSON del artefacto viejo; cada persona importa solo lo suyo (reglas) | done (export generado desde la base del artefacto en migracion/, gitignored) |
| Alma: Juanda parrilla de 5 luces + «¡Meta alcanzada!» (motor opcional, src/ui/alma); Saimar inicio en tablero de corcho, girasol/luna, saludos por hora, mascotas, vaquita; pregunta del día → muro; pomodoro para los dos (src/ui/Pomodoro.tsx); Nuestro árbol de un año (logic/tree.ts, doc 'tree'); alcancía cerdito + celebración; Universidad completa (logic/uni.ts, col 'unitasks', privada por defecto, modo estudio); Taller completo (Taller.tsx: proyectos, sorpresas, Pinterest 'pins', 'materials', 'palettes', reto semanal doc 'retos') | done (sin revisión visual aún) |
| 8 Push: FCM token per device (src/firebase/push.ts, items col "devices"), custom SW src/sw.ts (injectManifest), scheduler scripts/notify.ts + .github/workflows/notify.yml every 20 min, pure rules in src/logic/notify.ts, deep links ?go= | done |
| Logo: pixel-art heart (public/logo.svg, 32x32 grid, crispEdges); icons regenerated from it; proposals in docs/logo-variants (pixel, neon) | done |

## Next (agreed order)
1. (hecho) Migración. Pendiente solo: que Juanda y Saimar importen el archivo cada uno en su dispositivo; config.survey/about de Saimar se usarán en el punto 3.
2. Universidad private by default (decision 7) + weekly automatic Firestore backup via GitHub Actions.
3. Revisar en el teléfono el bloque Alma (SVG recreados, mascotas por confirmar: Presley, Joy, Jessi, Sanemi en src/ui/alma/art.tsx). Luego Fe (rotating verse, "Oré por ti" + push, saved verses) and Saimar's home (20-question survey, phrase of the day, messages from Juanda).
4. Juanda: pomodoro, quick-add +, Enlaces, level by points; GP result on Sunday.
5. Extra push (comments, capsule ready, budget 80 %, tithe, low mood to Juanda) and Apple Calendar webcal subscription.

Notes: repo is public (unlimited Actions minutes). Firestore rules live in firestore.rules but are not deployed by CI. The service account key should be rotated (it was pasted in chat); the GitHub secret FIREBASE_SERVICE_ACCOUNT is used by deploy and notify workflows.

# Map

| Part | Status |
|---|---|
| 1 Foundation (profiles, PIN, themes, PWA, Más, Maestro) | done |
| 2 Habits, mood, GP, trophies | done |
| 3 Agenda (holidays CO, repeats, .ics, countdown) | done |
| 4 Nosotros: wall, side by side + couple goals, memories (jar, album), profile (photo, about), unread badge, private mood detail | done |
| 7 Firebase: hosting + firestore.rules (both deployed by deploy.yml), Google sign-in, Firestore rules (firestore.rules), sync (src/firebase/sync.ts) | done (Storage not enabled) |
| 5 Juntos: 10 modules in src/screens/juntos (generic FormSheet), tab "Juntos" in Nosotros, sticker posts | done |
| 6 Mi vida: finanzas privadas (cuentas, movimientos, presupuesto, deudas, ahorros; logic/finance.ts), Universidad, Fe, Taller, Salud, Proyectos, Amigos, Trabajo, Iglesia, Paddock (F1 via Jolpica API), Revisión; generic ListModule; "Seguir a" the other (read-only, shared only) | done |
| Migración: src/logic/migrate.ts (planMigration, ids `old-…`, idempotente), Más → Datos → Importar reconoce el JSON del artefacto viejo; cada persona importa solo lo suyo (reglas) | done (export generado desde la base del artefacto en migracion/, gitignored) |
| Alma: Juanda parrilla de 5 luces + «¡Meta alcanzada!» (motor opcional, src/ui/alma); Saimar inicio en tablero de corcho, girasol/luna, saludos por hora, mascotas, vaquita; pregunta del día → muro; pomodoro para los dos (src/ui/Pomodoro.tsx); Nuestro árbol de un año (logic/tree.ts, doc 'tree'); alcancía cerdito + celebración; Universidad completa (logic/uni.ts, col 'unitasks', privada por defecto, modo estudio); Taller completo (Taller.tsx: proyectos, sorpresas, Pinterest 'pins', 'materials', 'palettes', reto semanal doc 'retos') | done (sin revisión visual aún) |
| 8 Push: FCM token per device (src/firebase/push.ts, items col "devices"), custom SW src/sw.ts (injectManifest), scheduler scripts/notify.ts + .github/workflows/notify.yml every 20 min, pure rules in src/logic/notify.ts, deep links ?go= | done |
| Logo: pixel-art heart (public/logo.svg, 32x32 grid, crispEdges); icons regenerated from it; proposals in docs/logo-variants (pixel, neon) | done |

## Hecho en dic 2026 (rama claude/friendly-pasteur-qsnddm)
Contador al 31 + banner «¡Ya eres legal!» (src/ui/Legal.tsx, solo Saimar); Mi día y choques de horario (logic/uni.ts); mascotas reales; Fe con pestañas Hoy/Devocional/Oración/Guardados, versículo del día, «Oré por ti» (col prayedfor), versículos (col verses); mensajitos de Juanda (col lovenotes) y frase del día; QuickAdd «+»; Enlaces (col links); nivel por puntos (logic/level.ts); resultado del GP domingo; push extra (respuestas, oré, presupuesto 80 %, diezmo, ánimo bajo); respaldo cifrado semanal (backup.yml, secreto BACKUP_KEY); calendario webcal (ical.yml, secretos ICAL_TOKEN_J/S; enlace en items col icallinks, privado).

## Next
1. Calendario de casillas (31 dic): `src/logic/regalo.ts`, `src/firebase/gift.ts`, `src/screens/regalo/`. Contenido solo en Firestore (`gift`, `giftpics`, sellado por `openAt` en las reglas); nunca en el código, el repo es público. Respuestas en `items` col `cumple`.
2. Crear secretos BACKUP_KEY, ICAL_TOKEN_J, ICAL_TOKEN_S y probar los workflows.
3. Avisos: funciones `avisos` y `alInstante` (functions/src), se activan con scripts/activar-avisos.sh (docs/AVISOS.md); notify.yml es el respaldo.
   Rendimiento: pantallas con lazy() en App.tsx y sync.ts cargado aparte; sync solo refresca colecciones que cambian; notify.ts lee solo las colecciones que usa.
4. Pendiente opcional: push de reacciones (necesita timestamp en rx); «leído» de mensajitos solo por dispositivo.

Íconos: si cambia public/logo.svg, regenerar los PNG icon-v2-* y subir el número (v3…) en index.html, vite.config.ts, sw.ts y push.ts; revisar la imagen antes de publicar.

Dirección: https://nuestro-safeplace.web.app (sitio adicional; scripts/site.mjs + deploy.yml). La antigua safe-place-d8586.web.app sirve la misma app; cada dirección guarda sus datos locales aparte.

Notes: repo is public (unlimited Actions minutes). Firestore rules live in firestore.rules and are deployed by deploy.yml. The service account key should be rotated (it was pasted in chat); the GitHub secret FIREBASE_SERVICE_ACCOUNT is used by deploy and notify workflows.
- `src/ui/Cumple.tsx`: casilla fija «Tus 18» en Más (solo s): abre el regalo (`Caja.tsx`) y las diez pistas-juego, todas abiertas y repetibles. Las pistas están en `PISTAS` de `src/logic/espera.ts` (reglas en `src/logic/pistas.ts`, pantallas en `Pista.tsx` y `PistaMas.tsx`). La cuenta regresiva ya terminó y su pantalla se quitó.
- Caja (`src/ui/Caja.tsx`): desde el 1 de enero de 2027 (hora de Colombia) su tarjeta queda solo en Más (`lugares` en `src/logic/caja.ts`); el día 31 también en el inicio.
- Nuestra ruta (asesor de viaje a Europa): casilla en Más (`src/ui/RutaTarjeta.tsx`) que abre `src/screens/Ruta.tsx`, un marco con la página de `public/ruta/` (mapa, lugares, horarios, costos, modo viaje). Lo que agregan vive en `docs/ruta` (sincronizado; `public/ruta/nube.js` traduce, listas como mapas para no pisarse). Los papeles se cifran en el teléfono (`public/ruta/papeles.js`, IndexedDB `nuestra-ruta-papeles`) y suben ya cifrados a `docs/papeles` y `docs/papel<letras>` (`src/firebase/papeles.ts`); la clave nunca sale del teléfono y el respaldo semanal no los incluye. No va en la instalación: el service worker guarda lo visitado en la caché `ruta`. Zona donde duermen: la eligen en Ruta, no está en el código.
- Nuestra ruta, lo que se suma: votos (`vo`), tope de plata (`tope`), clima de Open-Meteo, avisos (`av`, los calcula `avisos()` en `public/ruta/app.js` y los manda `functions/src/send.ts`, tipo `viaje`) y preguntas a Claude (`pe`, respuestas en `pe.*.r`, datos al día en `ac`). Claude entra por la función `ruta` (`functions/src/ruta.ts`): ver `docs/ASESOR.md`.
- Copias (Más → Datos): `importAll` en `src/data/store.ts` junta, nunca reemplaza ni borra: en registros gana el más reciente (`updated`), en documentos sueltos gana lo actual. No trae claves, sesión, dispositivos ni el enlace del calendario. Con cuenta exige estar en línea.
- Fotos: `shrinkImage` (`src/logic/posts.ts`) garantiza un peso máximo (850 000 caracteres; perfil 100 000, sticker 150 000) bajando calidad y medidas; las pantallas usan `readPhoto` (`src/ui/photo.ts`), que avisa y no guarda si no puede. El editor del regalo llama a `shrinkImage` directo.
- Memoria llena: si `write` (`src/data/store.ts`) no puede guardar en el navegador, `ToastHost` muestra un aviso una sola vez por apertura, hasta tocar «Entendido».
- Fotos en la nube (`docs/FOTOS.md`): Storage con `storage.rules`; construido y apagado (`FOTOS_NUBE = false`). Las pantallas muestran fotos con `<Foto>` (`src/ui/Foto.tsx`), que acepta texto o referencia.
- Borrar: solo quien creó el registro (`canDelete` en `src/data/store.ts`); la otra persona puede editar lo «de los dos». Toda pantalla nueva con botón de borrar debe usarlo.
- Pendientes (Mi vida, solo j): una casilla para Trabajo, Iglesia y Proyectos (src/screens/vida/Pendientes.tsx; orden y ocultas en src/logic/pendientes.ts). Colecciones `tasks` y `projects` sin cambios. En Maestro es un solo interruptor.
- Claves: la puerta es `src/screens/Clave.tsx` (escribir, crear, recuperar, cambiar) y las reglas están en `src/auth/session.ts`. Nadie entra sin clave; solo se reemplaza con la actual o confirmando con la cuenta de Google de su dueño (`src/firebase/cuenta.ts`, conexión aparte que no cambia la cuenta del teléfono). Maestro exige además la cuenta que administra conectada, no se guarda como sesión y se cierra al salir de la app. La clave es un seguro de pantalla: los datos los protegen la cuenta y `firestore.rules`. Tras 5 fallos seguidos hay que esperar (30 s, 1, 2, 5 y máximo 15 min): se cuenta por perfil y por teléfono en `sp:intentos`, también en «Cambiar clave», y seguir escribiendo la misma clave es un solo intento. Una clave creada antes de conectar Google se conserva y se sube si la nube no tiene (`mergeProfiles` en `src/firebase/sync.ts`). «Exportar todo» no lleva `pinHash`. Pruebas: `tests/claves.test.ts`.

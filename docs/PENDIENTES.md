# Pendientes de Safe Place

Análisis del 2027-01-01 (solo lectura). Al resolver algo, quitarlo de aquí. El repositorio es público: nada personal en este archivo.
«Comprobado» = visto en el código o en los registros; no en teléfonos reales.

## Errores y mejoras, de lo más a lo menos importante
1. [Soporte · alta] **Respaldo semanal apagado** (comprobado). `backup.yml` termina «bien» pero se salta: falta el secreto `BACKUP_KEY` o no está disponible. Crear el secreto, correrlo a mano y probar que se descifra. Que avise cuando se salte. `BACKUP_KEY` la crea el dueño. Listo cuando: una ejecución a mano guarda el respaldo, se descifra y, sin la clave, la tarea falla con aviso.
2. [Soporte · alta] **Importar una copia vieja borra lo agregado después, también en la nube** (probado con datos falsos). `importAll` en `src/data/store.ts` reemplaza listas y `src/firebase/sync.ts` borra lo que falta. Debe juntar, no reemplazar, y confirmar antes. Listo cuando: con datos de prueba, importar una copia vieja conserva lo nuevo en el teléfono y en la nube.
3. [Soporte · alta] **Lo «de los dos» que creó uno y borra el otro vuelve** (comprobado). Decidido el 2027-01-01: **solo borra quien lo creó**; los dos pueden editar. Las reglas ya lo exigen: falta que las pantallas (`EventSheet.tsx`, Juntos) muestren el botón solo al autor. Listo cuando: nada ofrece borrar lo que la nube va a rechazar.
4. [Mejora · media] **Avisos del viaje y respuestas de Claude sin activar**: pasos del dueño en `docs/ASESOR.md`. Publicar las funciones también activa los avisos de viaje. Listo cuando: una pregunta real en la ruta recibe respuesta y llega un aviso de viaje.
5. [Soporte · alta] **Clave de perfiles y Maestro** (`src/auth/session.ts`, `Maestro.tsx`, `Chooser.tsx`, `Mas.tsx`). Decidido el 2027-01-01: Maestro pide clave siempre y solo abre con la cuenta de Google del dueño, con recuperación por esa cuenta; clave obligatoria en los dos perfiles: quien no tenga la crea al entrar y no se quita sin poner otra. Listo cuando: no se entra a un perfil ni a Maestro sin la clave correcta, con prueba que lo cubra.
6. [Soporte · media] **Fechas en hora UTC** (comprobado): después de las 7 p. m. en Colombia cuentan el día siguiente. `src/logic/posts.ts:43`, `src/screens/nosotros/Nosotros.tsx:65,259,271`. Usar `key()` de `src/logic/dates.ts`. Listo cuando: una prueba a las 8 p. m. de Colombia da la fecha de hoy.
7. [Soporte · media] **Fotos**: llenan la memoria del navegador sin avisar y una muy pesada puede pasar el límite de 1 MB de Firestore (leído en el código, sin comprobar en un teléfono). `store.ts`, `shrinkImage` en `posts.ts`. Va después de A y B (mismos archivos). Listo cuando: una foto pesada se achica y, si no cabe, la app avisa.
8. [Soporte · media] **El sobre de sorpresa sellada nunca se ve** (comprobado): `visiblePost` la oculta antes. `posts.ts`, `PostCard.tsx`, `Nosotros.tsx`. Listo cuando: el sobre cerrado se ve antes de la fecha sin mostrar su contenido.
9. [Soporte · media] **Datos personales en el código público**. Decidido el 2027-01-01: el repositorio **sigue público**. Falta que el dueño diga si se sacan los nombres y las fechas del código; lo ya publicado sigue en el historial.
10. [Mejora · baja] **Pulido**: botones pequeños (flechas de mes, casillas de hábitos, pestañas internas), textos viejos (`Mas.tsx` Seguridad, `HabitSheet.tsx`), interruptores «Juntos» y «Muro» de Maestro que no hacen nada, letras de Google que frenan el arranque (`index.html`). Listo cuando: los botones se presionan bien en un teléfono y no quedan textos ni interruptores sin uso.

[Soporte · baja] Menores: dos «Pregunta del día» distintas; hábitos privados visibles en «Lado a lado» si los dos perfiles usan el mismo teléfono; el marcador puede diferir entre teléfonos; un evento dañado deja la app en blanco; las reglas dejan reescribir lo compartido del otro.

## Encontrado al arreglar A y B
- [Soporte · media] En lo «de los dos», quien no lo creó puede cambiar «Quién lo ve» (`EventSheet.tsx`, y `HabitSheet.tsx` al quitar «De equipo») y la nube rechaza ese cambio completo. Listo cuando: esa opción solo le sale al autor.
- [Soporte · media] Exportar incluye la huella de las claves (`pinHash`), corta y fácil de adivinar. Propuesto para C. Listo cuando: la copia no la lleva.
- [Soporte · baja] `Mas.tsx`: el nombre de la copia descargada usa la hora UTC y puede salir con fecha de mañana.
- [Mejora · baja] El sello de las sorpresas es solo de pantalla: el contenido sí llega al teléfono y a la copia descargada.
- [Mejora · baja] Con cuenta conectada, importar no recupera registros del otro que ya no están en la nube: cada quien importa su copia.
- Sin comprobar: importar en un teléfono real con la cuenta conectada y cómo se ve el sobre cerrado.

## En curso (2027-01-01)
- A, datos seguros (2 y 3): rama `claude/datos-seguros`.
- B, fechas y sorpresas del muro (6 y 8): rama `claude/fechas-y-sorpresas`.
- C, claves y Maestro (5): se abre cuando termine A, porque las dos cambian `Mas.tsx`. El 7 va después de A y B.

## Solo el dueño
- [Soporte · alta] Cambiar las llaves de Firebase y GitHub (ver MAPA). Aplazado por el dueño el 2027-01-01: recordárselo.
- [Soporte · alta] Crear `BACKUP_KEY` en GitHub y guardarla en un gestor de contraseñas. Aplazado también; mientras tanto no hay respaldo.
- [Mejora · media] Los dos pasos de Claude en `docs/ASESOR.md`.
- [Mejora · baja] Fechas y presupuesto del viaje. Canción y MP3 que faltan.

## Sin decidir
- [Mejora · baja] Limpieza: Mensajitos, Frases y Stickers al muro; Ruleta a Salidas; Trabajo, Iglesia y Proyectos en «Pendientes».
- [Mejora · baja] Calendario suscrito en el iPhone: apagado, faltan `ICAL_TOKEN_J` e `ICAL_TOKEN_S`. `ical.yml` publica solo en la dirección antigua.
- [Soporte · baja] Ramas viejas: `claude/calendario-3d` tiene 2 cambios sin unir de algo que ya pasó; las demás ya están en main o no aportan.

## Sin revisar
[Soporte · media] Teléfonos reales, dos teléfonos a la vez, llegada de avisos, uso sin internet, el interior de Nuestra ruta y la factura de Firebase.

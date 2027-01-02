# Pendientes de Safe Place

Análisis del 2027-01-01 (solo lectura). Al resolver algo, quitarlo de aquí. El repositorio es público: nada personal en este archivo.
«Comprobado» = visto en el código o en los registros; no en teléfonos reales.
Hecho y publicado el 2027-01-01: 2, 3, 6 y 8 (por eso faltan esos números).

## Errores y mejoras, de lo más a lo menos importante
1. [Soporte · alta] **Respaldo semanal apagado** (comprobado). `backup.yml` termina «bien» pero se salta: falta el secreto `BACKUP_KEY` o no está disponible. Crear el secreto, correrlo a mano y probar que se descifra. Que avise cuando se salte. `BACKUP_KEY` la crea el dueño. Listo cuando: una ejecución a mano guarda el respaldo, se descifra y, sin la clave, la tarea falla con aviso.
4. [Mejora · media] **Avisos del viaje y respuestas de Claude sin activar**: pasos del dueño en `docs/ASESOR.md`. Publicar las funciones también activa los avisos de viaje. Listo cuando: una pregunta real en la ruta recibe respuesta y llega un aviso de viaje.
5. [Soporte · alta] **Clave de perfiles y Maestro** (`src/auth/session.ts`, `Maestro.tsx`, `Chooser.tsx`, `Mas.tsx`). Decidido el 2027-01-01: Maestro pide clave siempre y solo abre con la cuenta de Google del dueño, con recuperación por esa cuenta; clave obligatoria en los dos perfiles: quien no tenga la crea al entrar y no se quita sin poner otra. Listo cuando: no se entra a un perfil ni a Maestro sin la clave correcta, con prueba que lo cubra.
7. [Soporte · media] **Fotos**: llenan la memoria del navegador sin avisar y una muy pesada puede pasar el límite de 1 MB de Firestore (leído en el código, sin comprobar en un teléfono). `store.ts`, `shrinkImage` en `posts.ts`. Ya se puede empezar. Listo cuando: una foto pesada se achica y, si no cabe, la app avisa.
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

## En curso (2027-01-02)
- C, claves y Maestro (5): rama `claude/claves-y-maestro`. Empieza con un plan corto que el dueño debe aprobar.

## Decidido, sin empezar
- [Mejora · baja] Reunir Trabajo, Iglesia y Proyectos en una sola sección «Pendientes», con etiqueta para separarlas y sin perder lo guardado (`src/screens/vida/MiVida.tsx`, `modules.tsx`; revisar los nombres en Maestro). Mensajitos, Frases, Stickers y Ruleta se quedan igual. Plan corto antes. Listo cuando: lo que había en las tres se ve en la nueva.
- [Soporte · media] `deploy.yml` no evita dos publicaciones a la vez y la más vieja podría quedar encima: agregar un grupo `concurrency`. Mientras tanto, publicar de a una.
- [Mejora · baja] Calendario suscrito en el iPhone: se queda apagado por ahora. Para encenderlo faltan `ICAL_TOKEN_J` e `ICAL_TOKEN_S`, y que `ical.yml` publique en la dirección nueva.

## Solo el dueño
- [Soporte · alta] Cambiar las llaves de Firebase y GitHub (ver MAPA). Aplazado por el dueño el 2027-01-01: recordárselo.
- [Soporte · alta] Crear `BACKUP_KEY` en GitHub y guardarla en un gestor de contraseñas. Aplazado también; mientras tanto no hay respaldo.
- [Soporte · baja] Borrar en GitHub las ramas viejas: `datos-seguros`, `fechas-y-sorpresas`, `friendly-pasteur-qsnddm`, `revision-general`, `awesome-clarke-emkcf7` y `calendario-3d` (todas `claude/…`). Aprobado el 2027-01-02; las conversaciones no tienen permiso para borrarlas.
- [Mejora · media] Los dos pasos de Claude en `docs/ASESOR.md`.
- [Mejora · baja] Fechas y presupuesto del viaje. Canción y MP3 que faltan.

## Sin revisar
[Soporte · media] Teléfonos reales, dos teléfonos a la vez, llegada de avisos, uso sin internet, el interior de Nuestra ruta y la factura de Firebase.

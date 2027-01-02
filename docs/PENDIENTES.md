# Pendientes de Safe Place

Análisis del 2027-01-01 (solo lectura). Al resolver algo, quitarlo de aquí. El repositorio es público: nada personal en este archivo.
«Comprobado» = visto en el código o en los registros; no en teléfonos reales.
Hecho y publicado el 2027-01-01: 2, 3, 6 y 8. El 2027-01-02: 5, el primer paso de 7 y la sección «Pendientes» (por eso faltan esos números).

## Errores y mejoras, de lo más a lo menos importante
1. [Soporte · alta] **Respaldo semanal apagado** (comprobado). `backup.yml` termina «bien» pero se salta: falta el secreto `BACKUP_KEY` o no está disponible. Crear el secreto, correrlo a mano y probar que se descifra. Que avise cuando se salte. `BACKUP_KEY` la crea el dueño. Listo cuando: una ejecución a mano guarda el respaldo, se descifra y, sin la clave, la tarea falla con aviso.
4. [Mejora · media] **Avisos del viaje y respuestas de Claude sin activar**: pasos del dueño en `docs/ASESOR.md`. Publicar las funciones también activa los avisos de viaje. Listo cuando: una pregunta real en la ruta recibe respuesta y llega un aviso de viaje.
9. [Soporte · media] **Datos personales en el código público**. Decidido el 2027-01-01: el repositorio **sigue público**. Falta que el dueño diga si se sacan los nombres y las fechas del código; lo ya publicado sigue en el historial.
10. [Mejora · baja] **Pulido**: botones pequeños (flechas de mes, casillas de hábitos, pestañas internas), textos viejos (`Mas.tsx` Seguridad, `HabitSheet.tsx`), interruptores «Juntos» y «Muro» de Maestro que no hacen nada, letras de Google que frenan el arranque (`index.html`). Listo cuando: los botones se presionan bien en un teléfono y no quedan textos ni interruptores sin uso.

[Soporte · baja] Menores: dos «Pregunta del día» distintas; hábitos privados visibles en «Lado a lado» si los dos perfiles usan el mismo teléfono; el marcador puede diferir entre teléfonos; un evento dañado deja la app en blanco; las reglas dejan reescribir lo compartido del otro.

## Encontrado al arreglar A, B, C y fotos
- [Soporte · media] Un hábito privado que su autor marca «De equipo» al editarlo sigue privado y la otra persona no lo ve (`HabitSheet.tsx`; al crearlo sí queda bien). Listo cuando: al marcarlo queda «de los dos».
- [Soporte · baja] Adelantar el reloj del teléfono salta la espera tras claves incorrectas: cada salto da un intento.
- [Soporte · media] Probar en un iPhone real, con la app instalada, «Olvidé mi clave»: la ventana de Google podría bloquearse. Maestro ya funciona (lo confirmó el dueño el 2027-01-02). Listo cuando: se recupera una clave en el teléfono.
- [Mejora · media] **Fotos en la nube**: primera publicación hecha el 2027-01-02 (apagadas, con el aviso de memoria llena). Faltan `BACKUP_KEY`, activar Storage y la segunda publicación; orden en `docs/FOTOS.md`. Sin comprobar: Storage real y teléfonos. Listo cuando: el álbum de los dos muestra las mismas fotos tras la mudanza.
- [Soporte · alta] Antes de la segunda publicación: las reglas de fotos no se pudieron publicar (`The caller does not have permission`). Revisar tras activar Storage; puede faltar un permiso a la cuenta de servicio. Con las fotos encendidas la publicación se detiene si sigue igual.
- [Soporte · baja] El respaldo junta las fotos en un solo texto: con varios cientos de fotos hay que sacarlas a archivos aparte.
- [Mejora · media] Hacer esperar tras varias claves incorrectas: hoy se puede intentar sin límite.
- [Soporte · media] En lo «de los dos», quien no lo creó puede cambiar «Quién lo ve» (`EventSheet.tsx`, y `HabitSheet.tsx` al quitar «De equipo») y la nube rechaza ese cambio completo. Listo cuando: esa opción solo le sale al autor.
- [Soporte · baja] `Mas.tsx`: el nombre de la copia descargada usa la hora UTC y puede salir con fecha de mañana.
- [Soporte · baja] Una clave creada sin cuenta conectada se pierde al conectar Google si la nube no tiene una: la app la pide otra vez. Listo cuando: se conserva y sube.
- [Mejora · baja] El sello de las sorpresas es solo de pantalla: el contenido sí llega al teléfono y a la copia descargada.
- [Mejora · baja] Con cuenta conectada, importar no recupera registros del otro que ya no están en la nube: cada quien importa su copia.
- Sin comprobar: importar en un teléfono real con la cuenta conectada y cómo se ve el sobre cerrado; una foto de la cámara de un iPhone.

## En curso (2027-01-02)
- Arreglos de claves y permisos: lista y revisada en `claude/arreglos-claves-permisos` (espera tras claves incorrectas, «Quién lo ve» solo del autor, clave creada antes de conectar Google, publicaciones en fila). Falta el sí del dueño para publicar; al salir, quitar esos cuatro de esta lista. Comprobar entonces que `deploy.yml` e `ical.yml` corran con el grupo `hosting`, y conectar Google en un teléfono con una clave creada antes.
- Aviso de memoria llena: publicado con la primera publicación de fotos.

## Decidido, sin empezar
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

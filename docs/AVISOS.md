# Avisos puntuales

**Elegido (2026-12-29): funciones de Firebase, plan Blaze.**
- `alInstante`: mensaje, respuesta, «Oré por ti» o respuesta a una casilla, apenas se guarda.
- `avisos`: revisa cada 5 minutos, todo el día y toda la noche. No hay horas de silencio (se quitaron el 2026-12-29).
- `notify.yml` en GitHub queda de respaldo. Solo no alcanza: GitHub se salta la mayoría de las revisiones (3 al día en vez de 54).

Activar o actualizar: en Cloud Shell, con la cuenta dueña, correr `scripts/activar-avisos.sh`. Pasa el proyecto a Blaze (pregunta antes), crea la alerta de gasto y publica.
Al final corre `scripts/revisar-avisos.sh`: da a las funciones permiso de leer Firestore y mandar FCM, y comprueba que corran.
Así la cuenta de servicio de GitHub no necesita permisos nuevos. `functions.yml` no publica mientras no los tenga: tras cambiar la lógica de avisos, volver a correr el script.

## Reloj externo (descartado, cron-job.org)
Pausado por el usuario: la prueba en cron-job.org daba 404. GitHub responde 404 si el método es GET: revisar que
en Avanzado → Método de solicitud diga POST y que se haya guardado. No ha llegado ninguna llamada `workflow_dispatch`.

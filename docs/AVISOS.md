# Avisos puntuales

**Elegido (2026-12-22): reloj externo gratis.** cron-job.org llama cada 10 minutos (6:00 a 23:59, Bogotá) a
`POST https://api.github.com/repos/judafierro-star/SAFE-PLACE/actions/workflows/notify.yml/dispatches` con cuerpo `{"ref":"main"}`
y un token de GitHub limitado a este repositorio (Actions: lectura y escritura). El token vence: renovarlo en cron-job.org.
El cron de `notify.yml` queda de respaldo.

## Alternativa sin activar: función de Firebase (requiere Blaze)

La función `avisos` (functions/src) revisa cada 5 minutos, de 6:00 a 23:59. `notify.yml` en GitHub queda de respaldo.

Activarla (una sola vez):
1. Firebase → proyecto safe-place-d8586 → **Actualizar** a **Blaze**, con la cuenta de facturación existente. Poner una alerta de presupuesto de USD 1.
2. Google Cloud → **IAM** (mismo proyecto) → lápiz en la cuenta `firebase-adminsdk-…` → agregar los roles **Editor**, **Usuario de cuenta de servicio** y **Administrador de Cloud Functions**.
3. GitHub → **Actions** → «Avisos puntuales (función de Firebase)» → **Run workflow**.

Desde ahí se actualiza sola con cada cambio de la lógica de avisos.

## Estado del reloj (2026-12-23)
Pausado por el usuario: la prueba en cron-job.org daba 404. GitHub responde 404 si el método es GET: revisar que
en Avanzado → Método de solicitud diga POST y que se haya guardado. No ha llegado ninguna llamada `workflow_dispatch`.

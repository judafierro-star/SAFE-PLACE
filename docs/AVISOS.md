# Avisos puntuales

La función `avisos` (functions/src) revisa cada 5 minutos, de 6:00 a 23:59. `notify.yml` en GitHub queda de respaldo.

Activarla (una sola vez):
1. Firebase → proyecto safe-place-d8586 → **Actualizar** a **Blaze**, con la cuenta de facturación existente. Poner una alerta de presupuesto de USD 1.
2. Google Cloud → **IAM** (mismo proyecto) → lápiz en la cuenta `firebase-adminsdk-…` → agregar los roles **Editor**, **Usuario de cuenta de servicio** y **Administrador de Cloud Functions**.
3. GitHub → **Actions** → «Avisos puntuales (función de Firebase)» → **Run workflow**.

Desde ahí se actualiza sola con cada cambio de la lógica de avisos.

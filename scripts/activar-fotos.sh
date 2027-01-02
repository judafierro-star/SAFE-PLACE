#!/usr/bin/env bash
# Correr una vez en Cloud Shell, DESPUÉS de activar Storage en la consola (ver docs/FOTOS.md).
# Permite que la app, desde sus direcciones, descargue las fotos. Quién puede verlas lo deciden storage.rules.
set -euo pipefail
P=safe-place-d8586
cat > /tmp/cors.json <<'JSON'
[{ "origin": ["https://nuestro-safeplace.web.app", "https://safe-place-d8586.web.app", "https://safe-place-d8586.firebaseapp.com"],
   "method": ["GET"], "maxAgeSeconds": 3600 }]
JSON
gcloud storage buckets update "gs://$P.firebasestorage.app" --cors-file=/tmp/cors.json --project="$P"
echo "Listo: las fotos se pueden descargar desde la app."

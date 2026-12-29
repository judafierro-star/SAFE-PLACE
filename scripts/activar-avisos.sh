#!/usr/bin/env bash
# Activa los avisos al instante. Se corre en Google Cloud Shell con la cuenta dueña del proyecto (docs/AVISOS.md).
# No usa ni crea llaves: trabaja con la sesión del dueño.
set -euo pipefail
P=safe-place-d8586
cd "$(dirname "$0")/.."
echo "1/4 Plan Blaze"
gcloud services enable cloudbilling.googleapis.com --project $P
if [ "$(gcloud billing projects describe $P --format='value(billingEnabled)')" = True ]; then echo "  Ya está en Blaze."
else
  mapfile -t C < <(gcloud billing accounts list --filter=open=true --format='value(name.basename())')
  if [ ${#C[@]} -eq 0 ]; then echo "No encontré una cuenta de facturación en esta cuenta de Google. Entra con la misma que usas en Nata Nails."; exit 1; fi
  B=${C[0]}
  if [ ${#C[@]} -gt 1 ]; then gcloud billing accounts list --filter=open=true; read -rp "Copia el ACCOUNT_ID que quieres usar: " B </dev/tty; fi
  echo "  Se va a cobrar a: $(gcloud billing accounts describe "$B" --format='value(displayName)') ($B)"
  read -rp "  ¿Pasar Safe Place a Blaze con esa cuenta? Escribe si: " R </dev/tty
  [[ "${R,,}" =~ ^s[ií]?$ ]] || { echo "Cancelado, no cambié nada."; exit 1; }
  gcloud billing projects link $P --billing-account="$B" >/dev/null
fi
echo "2/4 Servicios y alerta de gasto"
gcloud services enable cloudfunctions.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com run.googleapis.com \
  eventarc.googleapis.com pubsub.googleapis.com cloudscheduler.googleapis.com firestore.googleapis.com fcm.googleapis.com billingbudgets.googleapis.com --project $P
B=$(gcloud billing projects describe $P --format='value(billingAccountName.basename())')
if [ -z "$(gcloud billing budgets list --billing-account="$B" --billing-project=$P --filter='displayName="Safe Place"' --format='value(name)' 2>/dev/null)" ]; then
  M=1; [ "$(gcloud billing accounts describe "$B" --format='value(currencyCode)' 2>/dev/null)" = COP ] && M=4000
  gcloud billing budgets create --billing-account="$B" --billing-project=$P --display-name="Safe Place" --budget-amount=$M --filter-projects=projects/$P \
    --threshold-rule=percent=0.5 --threshold-rule=percent=1.0 >/dev/null 2>&1 && echo "  Alerta creada." || echo "  La alerta no se pudo crear: hazla a mano en Facturación → Presupuestos y alertas."
fi
echo "3/4 Preparar"
echo "  Base de datos en: $(gcloud firestore databases describe --database='(default)' --project $P --format='value(locationId)')"
npm ci --no-audit --no-fund --silent
npm run build:functions --silent
npm ci --prefix functions --no-audit --no-fund --silent
echo "4/4 Publicar (la primera vez Google tarda en dar permisos y puede fallar una o dos veces)"
for i in 1 2 3 4; do
  if npx -y firebase-tools@16 deploy --only functions --project $P --force; then
    echo; echo "✅ LISTO. Los avisos de Safe Place ya salen al instante."; exit 0
  fi
  [ $i -lt 4 ] && { echo "Intento $i no pasó. Espero 90 segundos y pruebo otra vez…"; sleep 90; }
done
echo "❌ No se pudo. Copia las últimas 20 líneas y pásaselas a Claude."; exit 1

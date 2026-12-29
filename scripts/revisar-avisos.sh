#!/usr/bin/env bash
# Da a las funciones de avisos permiso de leer la base y mandar notificaciones, y comprueba que funcionen.
# Se corre en Google Cloud Shell con la cuenta dueña. Se puede repetir sin problema.
set -uo pipefail
P=safe-place-d8586; L=us-central1
N=$(gcloud projects describe $P --format='value(projectNumber)') || exit 1
SA=$(gcloud run services describe avisos --region $L --project $P --format='value(spec.template.spec.serviceAccountName)')
SA=${SA:-$N-compute@developer.gserviceaccount.com}
echo "1/3 Permisos para $SA"
for r in datastore.user firebasecloudmessaging.admin run.invoker eventarc.eventReceiver; do
  if gcloud projects add-iam-policy-binding $P --member="serviceAccount:$SA" --role="roles/$r" --condition=None >/dev/null 2>/tmp/e; then echo "  ok $r"; else echo "  FALLÓ $r: $(tail -1 /tmp/e)"; fi
done
J=$(gcloud scheduler jobs list --location $L --project $P --format='value(name.basename())' | grep avisos | head -1)
echo "2/3 Reloj: ${J:-NO EXISTE} ($(gcloud scheduler jobs describe "$J" --location $L --project $P --format='value(state)' 2>/dev/null))"
echo "3/3 Probar (los permisos tardan un par de minutos)"
for i in 1 2 3 4 5 6; do
  T=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  gcloud scheduler jobs run "$J" --location $L --project $P >/dev/null 2>/tmp/e || tail -1 /tmp/e
  sleep 30
  O=$(gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=avisos AND timestamp>=\"$T\"" --project $P --limit 30 --format='value(severity,textPayload,jsonPayload.message,httpRequest.status)' 2>&1)
  if grep -qE 'window .*devices|quiet hours|no devices' <<<"$O"; then echo; echo "✅ FUNCIONA. Los avisos ya pueden leer la base."; exit 0; fi
  echo "  Intento $i: todavía no."
done
echo "❌ Sigue fallando. Pásale esto a Claude:"; grep -v '^[[:space:]]*$' <<<"$O" | cut -c1-300 | head -15; exit 1

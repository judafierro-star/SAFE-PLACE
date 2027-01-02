# Fotos en la nube (Firebase Storage)

El registro guarda `foto:<dueño>/<id>`; el archivo está en `fotos/<dueño>/<id>` con quién lo ve (`vis`) y, si es sorpresa, desde cuándo (`abre`).
Código: `src/logic/fotos.ts` (interruptor `FOTOS_NUBE`), `src/data/fotos.ts` (mudanza y borrado), `src/data/fotocache.ts` (copia en el teléfono), `src/firebase/fotos.ts`, `storage.rules`.

- La mudanza es automática: con cuenta conectada, cada teléfono sube las fotos de lo que creó, las vuelve a bajar para comprobarlas y solo entonces cambia el texto por la referencia. Una foto nueva sin internet queda como antes (dentro del registro) y se muda al volver la señal.
- Una sorpresa con foto se sube antes de guardarse, así que necesita internet.
- Los archivos de stickers no se borran. La foto de perfil sigue dentro del perfil.

## Encender (en este orden)
1. Crear el secreto `BACKUP_KEY` y correr el respaldo a mano.
2. Consola de Firebase → Storage → Comenzar → región `us-central1` (no se puede cambiar) → modo producción. Confirmar plan Blaze y alerta de gasto.
3. En Cloud Shell: `bash scripts/activar-fotos.sh`.
4. Primera publicación (con `FOTOS_NUBE = false`). Revisar en el registro de la publicación que diga «Storage rules released». Abrir la app en los dos teléfonos.
5. Segunda publicación: `FOTOS_NUBE = true`. Abrir la app con internet en los dos y comprobar que el álbum tiene las mismas fotos que antes.

# Pendientes de Safe Place

Análisis del 2027-01-01 (solo lectura). Al resolver algo, quitarlo de aquí. El repositorio es público: nada personal en este archivo.
«Comprobado» = visto en el código o en los registros; no en teléfonos reales.

## Errores y mejoras, de lo más a lo menos importante
1. [Soporte · alta] **Respaldo semanal apagado** (comprobado). `backup.yml` termina «bien» pero se salta: falta el secreto `BACKUP_KEY` o no está disponible. Crear el secreto, correrlo a mano y probar que se descifra. Que avise cuando se salte. `BACKUP_KEY` la crea el dueño. Listo cuando: una ejecución a mano guarda el respaldo, se descifra y, sin la clave, la tarea falla con aviso.
2. [Soporte · alta] **Importar una copia vieja borra lo agregado después, también en la nube** (probado con datos falsos). `importAll` en `src/data/store.ts` reemplaza listas y `src/firebase/sync.ts` borra lo que falta. Debe juntar, no reemplazar, y confirmar antes. Listo cuando: con datos de prueba, importar una copia vieja conserva lo nuevo en el teléfono y en la nube.
3. [Soporte · alta] **Lo «de los dos» que creó uno y borra el otro vuelve** (comprobado). `sync.ts` y `firestore.rules` solo dejan borrar lo propio; las pantallas de Juntos y `EventSheet.tsx` ofrecen borrar lo de ambos. Falta decidir; recomendado: en «juntos» ambos pueden borrar. Toca permisos: revisión completa. Listo cuando: lo borrado por cualquiera no vuelve en el otro teléfono y nadie puede borrar lo privado del otro.
4. [Mejora · media] **Avisos del viaje y respuestas de Claude sin activar**: pasos del dueño en `docs/ASESOR.md`. Publicar las funciones también activa los avisos de viaje. Listo cuando: una pregunta real en la ruta recibe respuesta y llega un aviso de viaje.
5. [Soporte · alta] **Clave de perfiles**: revisar la entrada por Maestro (`src/auth/session.ts`, `Maestro.tsx`, `Chooser.tsx`). Listo cuando: no se entra a un perfil ni a Maestro sin la clave correcta, con prueba que lo cubra.
6. [Soporte · media] **Fechas en hora UTC** (comprobado): después de las 7 p. m. en Colombia cuentan el día siguiente. `src/logic/posts.ts:43`, `src/screens/nosotros/Nosotros.tsx:65,259,271`. Usar `key()` de `src/logic/dates.ts`. Listo cuando: una prueba a las 8 p. m. de Colombia da la fecha de hoy.
7. [Soporte · media] **Fotos**: llenan la memoria del navegador sin avisar y una muy pesada puede pasar el límite de 1 MB de Firestore (leído en el código, sin comprobar en un teléfono). `store.ts`, `shrinkImage` en `posts.ts`. Va después de A y B (mismos archivos). Listo cuando: una foto pesada se achica y, si no cabe, la app avisa.
8. [Soporte · media] **El sobre de sorpresa sellada nunca se ve** (comprobado): `visiblePost` la oculta antes. `posts.ts`, `PostCard.tsx`, `Nosotros.tsx`. Listo cuando: el sobre cerrado se ve antes de la fecha sin mostrar su contenido.
9. [Soporte · alta] **Datos personales en el código público**: decidir si el repositorio pasa a privado (los minutos de GitHub dejan de ser ilimitados: bajar `notify.yml`) o si se sacan del código. Listo cuando: el dueño decida y no queden datos personales a la vista. Ojo: lo ya publicado sigue en el historial.
10. [Mejora · baja] **Pulido**: botones pequeños (flechas de mes, casillas de hábitos, pestañas internas), textos viejos (`Mas.tsx` Seguridad, `HabitSheet.tsx`), interruptores «Juntos» y «Muro» de Maestro que no hacen nada, letras de Google que frenan el arranque (`index.html`). Listo cuando: los botones se presionan bien en un teléfono y no quedan textos ni interruptores sin uso.

[Soporte · baja] Menores: dos «Pregunta del día» distintas; hábitos privados visibles en «Lado a lado» si los dos perfiles usan el mismo teléfono; el marcador puede diferir entre teléfonos; un evento dañado deja la app en blanco; las reglas dejan reescribir lo compartido del otro.

Ramas: ninguna de estas tareas ha empezado ni tiene rama todavía.

## Recomendadas para empezar (no cambian los mismos archivos)
A. Datos seguros: 2 y 3, guiando la 1. · B. Fechas y sorpresas del muro: 6 y 8. · C. Clave y Maestro: 5. Modelos: A y C con Opus, B con Sonnet. Falta el sí del dueño para abrirlas.

## Banner de modelos (herramienta de Claude Code, no de la app)
- [Mejora · media] Versión 0.5.0 hecha y con sus dos pruebas bien, en la rama `claude/wizardly-keller-63q4e1`. Falta unirla a main con [skip ci]: espera el sí del dueño.
- [Mejora · media] Sin comprobar: que el dueño la guardó en su cuenta («Save plugin») y cómo se ve en pantalla. Archivos: `.claude/skills/casilla-modelos/`. Listo cuando: se ve un solo banner, a color y con la tarea, en una conversación nueva. Conviene borrar de la cuenta el plugin repetido «modelos».

## Solo el dueño
- [Soporte · alta] Cambiar las llaves de Firebase y GitHub (ver MAPA).
- [Soporte · alta] Crear `BACKUP_KEY` en GitHub y guardarla en un gestor de contraseñas.
- [Mejora · media] Los dos pasos de Claude en `docs/ASESOR.md`.
- [Mejora · baja] Fechas y presupuesto del viaje. Canción y MP3 que faltan.

## Sin decidir
- [Mejora · baja] Limpieza: Mensajitos, Frases y Stickers al muro; Ruleta a Salidas; Trabajo, Iglesia y Proyectos en «Pendientes».
- [Mejora · baja] Calendario suscrito en el iPhone: apagado, faltan `ICAL_TOKEN_J` e `ICAL_TOKEN_S`. `ical.yml` publica solo en la dirección antigua.
- [Mejora · baja] Agregar a CLAUDE.md las pocas reglas del dueño que no están en sus instrucciones generales: ya se le mostraron el 2027-01-01, falta su sí.
- [Soporte · baja] Ramas viejas: `claude/calendario-3d` tiene 2 cambios sin unir de algo que ya pasó; las demás ya están en main o no aportan.

## Sin revisar
[Soporte · media] Teléfonos reales, dos teléfonos a la vez, llegada de avisos, uso sin internet, el interior de Nuestra ruta y la factura de Firebase.

# Arquitectura propuesta — entrevista inicial

**Estado:** diseño técnico preliminar. No aplicar cambios de base de datos ni desplegar servicios a partir de este documento sin revisar la propuesta y aprobar el alcance.

## 1. Objetivo técnico

Permitir que una persona complete la entrevista inicial en varias sesiones, respondiendo por texto o audio, y que pueda revisar cada transcripción antes de que se use para proponer cambios en su perfil.

El diseño debe reutilizar Expo, Supabase Auth/Postgres y el Cloudflare Worker existente. No requiere introducir R2 como almacenamiento permanente de grabaciones.

## 2. Componentes y responsabilidades

- **Aplicación Expo:** presenta una pregunta por pantalla; permite escribir o grabar; reproduce/revisa la grabación; muestra la transcripción editable; conserva el estado local necesario para recuperarse de interrupciones.
- **Supabase Auth:** identifica al usuario. El cliente nunca decide la propiedad de una entrevista usando datos editables del dispositivo.
- **Supabase Postgres:** conserva el borrador, respuestas confirmadas, estado del recorrido y propuesta de perfil pendiente de aprobación.
- **Cloudflare Worker:** valida el JWT de Supabase, aplica límites de tamaño/duración/formato, reenvía el audio al proveedor de transcripción y devuelve el texto. Las credenciales del proveedor permanecen en secretos del Worker.
- **Proveedor de transcripción:** convierte audio a texto en español. La selección debe basarse en pruebas con español rioplatense, ruido ambiente, diferentes voces y duraciones reales.

## 3. Flujo de audio propuesto

1. La persona toca «Grabar respuesta» y concede permiso de micrófono.
2. Expo graba en un formato compatible con el proveedor seleccionado.
3. La persona puede detener, escuchar, descartar o volver a grabar.
4. La aplicación envía el archivo al Worker junto con el token de sesión.
5. El Worker valida identidad, formato, tamaño, duración y límites de uso.
6. El Worker transmite el archivo al proveedor sin exponer secretos al cliente.
7. El Worker devuelve la transcripción y descarta el contenido temporal.
8. La aplicación presenta el texto para que la persona lo corrija y confirme.
9. Solo el texto confirmado se guarda como respuesta de entrevista.

El audio original no debe persistirse por defecto. R2 queda disponible si una necesidad posterior y una política de retención aprobada justifican almacenamiento temporal o duradero; no forma parte del flujo mínimo.

## 4. Persistencia de la entrevista

El esquema actual de Supabase no contiene una tabla específica para entrevistas ni para guardar su progreso. Las tablas profiles, profile_skills y experiences no sustituyen un borrador de entrevista: mezclar respuestas sin revisar con datos del perfil crearía ambigüedad sobre qué declaró y qué aprobó el trabajador.

Propuesta a evaluar:

- Una entidad de entrevista por usuario y versión del guion, con estado (in_progress, ready_for_review, completed, abandoned), pregunta actual y marcas de tiempo.
- Respuestas estructuradas por identificador estable de pregunta. Cada respuesta confirmada guarda el texto confirmado y el modo de entrada (text o audio_transcription).
- La propuesta de perfil se guarda separada de las respuestas originales y permanece en estado pendiente hasta que el trabajador la apruebe.
- Una vez aprobada, se aplican cambios a profiles y profile_skills en una operación controlada; no crear experiencias laborales automáticamente a partir de inferencias de la entrevista.
- Mantener la versión del guion para que cambios futuros de preguntas no rompan entrevistas empezadas.

La forma física (tabla única con JSONB o tablas relacionadas para entrevista y respuestas) queda pendiente de comparar según consultas, auditoría y facilidad de evolución. No crear columnas o tablas hasta cerrar ese diseño.

## 5. Seguridad y privacidad

- RLS habilitado en todas las tablas expuestas; cada trabajador solo puede leer y modificar su propia entrevista.
- Las políticas deben incluir comprobaciones de propiedad en USING y WITH CHECK para operaciones de actualización.
- El Worker debe validar el JWT y no confiar en un user_id enviado por el cliente.
- Claves del proveedor solo en secretos del Worker; nunca en la app móvil, variables públicas ni repositorio.
- No enviar al proveedor nombre, correo, teléfono ni otros datos del perfil si la transcripción no los necesita.
- Solicitar permiso de micrófono en contexto y explicar para qué se usa el audio.
- Definir aviso de privacidad, retención, eliminación y tratamiento por terceros antes de habilitar la función a usuarios.
- Registrar métricas técnicas sin almacenar el contenido sensible de las respuestas en logs.

## 6. Errores y recuperación

La experiencia debe contemplar: permiso denegado, grabación vacía, límite excedido, formato no admitido, conexión interrumpida, sesión vencida, proveedor no disponible, transcripción vacía o de baja confianza y fallo al guardar.

En todos los casos:
- conservar el texto que la persona ya haya confirmado;
- no avanzar de pregunta si la respuesta no pudo guardarse;
- permitir reintentar sin tener que repetir respuestas anteriores;
- ofrecer siempre la alternativa de escribir;
- explicar el problema con lenguaje simple y una acción concreta.

## 7. Límites iniciales a definir mediante pruebas

No fijar todavía duración máxima, tamaño máximo, formatos, proveedor ni límites por usuario. Deben determinarse con una prueba de concepto que mida precisión, latencia, coste por minuto, errores y comportamiento con conexiones móviles reales.

## 8. Fases de implementación

1. Cerrar el guion y el modelo de datos de entrevista.
2. Implementar y probar la entrevista escrita con guardado y recuperación.
3. Integrar grabación local y controles de revisión en Expo.
4. Integrar transcripción mediante el Worker, con límites y manejo de errores.
5. Construir la revisión de perfil propuesto y aprobación explícita.
6. Probar el flujo completo en Android de pantalla angosta, con accesibilidad de texto, red inestable y cuentas nuevas/existentes.
7. Solo después de validar UX, seguridad y costes, preparar una build de prueba.

## 9. Fuera del primer alcance

- Conversación de voz en tiempo real.
- Audio obligatorio.
- Publicación automática del perfil generado.
- Guardado permanente de grabaciones.
- Creación automática de experiencias, certificaciones o referencias a partir de la entrevista.
- Reemplazar el flujo de autenticación o reconstruir la aplicación completa.

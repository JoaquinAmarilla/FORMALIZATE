# Propuesta de persistencia — entrevista del trabajador

**Estado:** propuesta técnica para revisión; no aplicada a ninguna base de datos.  
**Objetivo de costo:** reutilizar el proyecto Supabase existente. No crear proyectos/branches pagos ni contratar proveedores para esta etapa.

## 1. Decisión de modelado

Se propone separar el recorrido de entrevista de los datos públicos del perfil mediante dos tablas:

- `worker_interviews`: una sesión por persona y versión del guion, con estado y pregunta actual.
- `worker_interview_answers`: una respuesta por pregunta, editable hasta que el trabajador la confirme.

La propuesta de perfil no se guarda en `profiles` ni en `profile_skills` hasta que el trabajador la revise y apruebe. Para la primera etapa sin servicios de IA pagos, la pantalla de revisión puede organizar únicamente lo que la persona escribió, sin inferir niveles, certificaciones ni experiencias.

## 2. Estados

`worker_interviews.status`:
- `in_progress`: entrevista abierta.
- `ready_for_review`: respuestas completadas; falta revisar el resumen.
- `completed`: el trabajador confirmó la propuesta.
- `abandoned`: estado reservado para cierre voluntario o limpieza futura; no borrar automáticamente.

Cada entrevista conserva `script_version`. Un cambio futuro en las preguntas crea una versión nueva, sin reinterpretar sesiones existentes.

## 3. SQL de referencia (borrador, no ejecutar todavía)

El siguiente SQL es una especificación revisable. Antes de convertirlo en migración hay que verificar el historial local de migraciones, compatibilidad con la versión real de Supabase CLI y los permisos de Data API.

```sql
create table public.worker_interviews (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  script_version text not null,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'ready_for_review', 'completed', 'abandoned')),
  current_question_id text not null default 'intro',
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (profile_id, script_version)
);

create table public.worker_interview_answers (
  id uuid primary key default gen_random_uuid(),
  interview_id uuid not null references public.worker_interviews(id) on delete cascade,
  question_id text not null,
  answer_text text not null default '',
  input_mode text not null default 'text'
    check (input_mode in ('text', 'audio_transcription')),
  is_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (interview_id, question_id)
);

create index worker_interviews_profile_status_idx
  on public.worker_interviews(profile_id, status);
create index worker_interview_answers_interview_idx
  on public.worker_interview_answers(interview_id);

alter table public.worker_interviews enable row level security;
alter table public.worker_interview_answers enable row level security;

create policy "Workers read their own interviews"
on public.worker_interviews for select to authenticated
using ((select auth.uid()) = profile_id);

create policy "Workers create their own interviews"
on public.worker_interviews for insert to authenticated
with check ((select auth.uid()) = profile_id);

create policy "Workers update their own interviews"
on public.worker_interviews for update to authenticated
using ((select auth.uid()) = profile_id)
with check ((select auth.uid()) = profile_id);

create policy "Workers delete their own interviews"
on public.worker_interviews for delete to authenticated
using ((select auth.uid()) = profile_id);

create policy "Workers read their own interview answers"
on public.worker_interview_answers for select to authenticated
using (
  exists (
    select 1 from public.worker_interviews i
    where i.id = interview_id and i.profile_id = (select auth.uid())
  )
);

create policy "Workers create their own interview answers"
on public.worker_interview_answers for insert to authenticated
with check (
  exists (
    select 1 from public.worker_interviews i
    where i.id = interview_id and i.profile_id = (select auth.uid())
  )
);

create policy "Workers update their own interview answers"
on public.worker_interview_answers for update to authenticated
using (
  exists (
    select 1 from public.worker_interviews i
    where i.id = interview_id and i.profile_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.worker_interviews i
    where i.id = interview_id and i.profile_id = (select auth.uid())
  )
);

create policy "Workers delete their own interview answers"
on public.worker_interview_answers for delete to authenticated
using (
  exists (
    select 1 from public.worker_interviews i
    where i.id = interview_id and i.profile_id = (select auth.uid())
  )
);

-- El estado de la entrevista es metadato del flujo, no autorización
-- para publicar un perfil ni modificar datos de terceros.
grant select, insert, update, delete on public.worker_interviews to authenticated;
grant select, insert, update, delete on public.worker_interview_answers to authenticated;
```

## 4. Seguridad y reglas de aplicación

- El propietario se deriva de `auth.uid()`; nunca se acepta un `profile_id` elegido libremente por el cliente.
- Las respuestas no tienen políticas para `anon`; no son públicas.
- La app realiza upsert por `(interview_id, question_id)`, por lo que reintentar el guardado no duplica respuestas.
- La app solo marca `is_confirmed = true` después de que la persona revise el texto.
- `status` es estado de navegación del propio trabajador; nunca debe usarse como prueba de verificación, certificación ni autorización para publicar.
- El resumen se reconstruye desde las respuestas guardadas; no se duplica en un JSON editable ni se trata como dato verificado.
- El trabajador puede borrar su entrevista; las respuestas se eliminan en cascada. Esto permite reiniciar el recorrido y atender solicitudes de eliminación.
- No se permite cambiar el dueño de una entrevista ni mover respuestas entre entrevistas.
- No se guarda audio en estas tablas. En la primera fase se persiste texto confirmado y borrador escrito.
- El cliente no puede marcar una propuesta como publicada: la aplicación debe mostrar revisión explícita y aplicar solo los campos aprobados.
- Si se implementa audio más adelante, la transcripción se presenta como texto editable; solo se guarda después de la confirmación del trabajador.
- Evitar registrar respuestas completas en logs.

## 5. Comportamiento de guardado

1. Al iniciar, buscar entrevista de la versión vigente para el usuario autenticado.
2. Si no existe, crear una sesión propia.
3. Guardar cada respuesta al avanzar y al volver; mantener la última respuesta confirmada si falla una nueva escritura.
4. No avanzar cuando el guardado falla. Mostrar un mensaje claro y permitir reintentar.
5. Al terminar las preguntas, cambiar a `ready_for_review`.
6. Al aprobar el resumen, persistir solo los campos que el trabajador aceptó en `profiles` y `profile_skills`. No crear experiencias laborales automáticamente.
7. Marcar `completed` solo como estado de navegación después de guardar los cambios aceptados; nunca usar ese valor como evidencia de validación externa.

## 6. Compatibilidad con el esquema actual

La auditoría de solo lectura confirmó:
- `profiles.id` referencia `auth.users.id`.
- `experiences.profile_id` y `profile_skills.profile_id` referencian `profiles.id`.
- `profile_skills` permite únicamente niveles `Inicial`, `Intermedio`, `Avanzado` y evidencia `declared`, `supported`, `certified`.
- Existe una restricción única `(profile_id, skill_name)`; al aprobar habilidades sugeridas se debe evitar duplicar nombres ya existentes.
- Las políticas actuales de perfiles y habilidades aplican propiedad por `auth.uid()`. Las tablas nuevas deben mantener ese mismo límite de propiedad, sin heredar la visibilidad pública del perfil.

## 7. Pruebas obligatorias antes de producción

- Un usuario no puede leer ni modificar la entrevista de otro.
- Un usuario no puede insertar respuestas para una entrevista ajena.
- Dos guardados repetidos de la misma pregunta no generan duplicados.
- El avance se recupera tras cerrar y reabrir la app.
- Una caída de red no borra respuestas previamente confirmadas.
- Las respuestas de entrevista no aparecen en el perfil público.
- La aprobación actualiza únicamente los campos aceptados y no crea experiencias, certificaciones ni referencias.
- El flujo funciona con texto vacío/omitido y con respuestas cortas.
- No se habilita audio hasta definir límites, privacidad y coste operativo.

## 8. Límite de esta entrega

El SQL se ejecutó únicamente dentro de una transacción de prueba que terminó en `ROLLBACK`; la ejecución no dejó tablas ni políticas en producción. La comprobación de esquema posterior debe confirmar que ambos nombres de tabla siguen ausentes. Este documento no aplica cambios persistentes ni consume servicios externos. La migración versionada real se preparará con la herramienta de migraciones de Supabase y se revisará antes de cualquier aplicación.


## 9. Validación realizada

- Se ejecutó el DDL propuesto en una transacción con `ROLLBACK` para comprobar sintaxis y compatibilidad de constraints/policies.
- No se hizo `COMMIT`, no se aplicó migración y no se alteró el esquema persistente.
- Antes de implementar se debe volver a validar la versión de CLI y generar el archivo de migración mediante `supabase migration new`, según las instrucciones de Supabase.


## 10. Hallazgo pendiente: historial de migraciones

La lectura del historial remoto de Supabase devolvió estas versiones aplicadas:

- `20261129165710` — `tighten_function_permissions_and_search_path`
- `20261129165730` — `index_uncovered_foreign_keys`
- `20261130011534` — `add_profile_education`
- `20261130021102` — `limit_experience_media_to_ten`

En el repositorio, los archivos correspondientes visibles tienen prefijos `20261130010000` y `20261130021500`, que no coinciden con las versiones remotas. Esto indica una posible divergencia entre los nombres locales y el historial aplicado. No conviene crear ni aplicar otra migración hasta reconciliar ese historial con Supabase CLI; de lo contrario se corre el riesgo de duplicar o desordenar cambios. Esta reconciliación debe hacerse sin crear una rama de base de datos ni incurrir en cargos.

## 11. Primer componente de interfaz (aislado)

Se agregó `src/features/onboarding/components/WorkerInterviewScreen.tsx` como componente visual independiente en la rama `feat/worker-onboarding-ux`.

Incluye:
- Una pregunta por pantalla y barra de progreso.
- La pregunta inicial aprobada y las cuatro preguntas de seguimiento definidas como borrador.
- Respuestas en lenguaje libre, con límite de 2.000 caracteres por pregunta.
- Navegación anterior/continuar y acción final para pasar a revisión.
- Diseño adaptable con desplazamiento, teclado y etiquetas de accesibilidad.

**Límites deliberados de este primer componente:**
- Todavía no está conectado a `AppRoot` ni a Supabase.
- Recibe las respuestas desde el componente padre; por sí solo no persiste ni garantiza autosave.
- No se debe presentar a trabajadores como una entrevista terminada hasta integrar el guardado y recuperación de borradores.
- Esta iteración es solo texto. La grabación de audio y su transcripción quedan fuera hasta resolver privacidad, permisos y un mecanismo que no agregue costos.
- Las preguntas de seguimiento siguen siendo editables como contenido de producto; solo la primera pregunta está confirmada literalmente por el usuario.

El siguiente paso técnico es reconciliar el historial de migraciones y preparar la persistencia; después integrar este componente con estados de carga/error y una pantalla de revisión antes de modificar el perfil.

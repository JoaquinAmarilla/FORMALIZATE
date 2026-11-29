# Supabase — configuración inicial

**Estado:** proyecto Supabase identificado y URL incorporada a `.env.example`; la Publishable key debe configurarse como variable segura y la migración todavía no fue aplicada ni probada.

## 1. Crear el proyecto

1. Crear un proyecto en Supabase y elegir una región cercana a los usuarios iniciales (por ejemplo, South America si está disponible).
2. Guardar la contraseña de base de datos en un gestor seguro; no incorporarla al repositorio.
3. En Project Settings → API, copiar la Project URL y la clave pública de cliente (Publishable key o anon key).
4. Copiar `.env.example` a `.env` y completar las variables con la Project URL y la Publishable key del proyecto:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `EXPO_PUBLIC_SUPABASE_ANON_KEY` para proyectos antiguos).
5. No compartir ni publicar la `service_role` key. La app móvil nunca debe utilizarla.

## 2. Aplicar el esquema

La migración inicial se encuentra en `supabase/migrations/202611290001_initial_schema.sql`.

Con Supabase CLI:
```bash
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase db push
```

También se puede revisar y ejecutar la migración desde el SQL Editor del proyecto. Revisar primero el SQL completo antes de ejecutarlo.

## 3. Autenticación

La app utiliza el SDK oficial `@supabase/supabase-js` y almacena la sesión en SecureStore de Expo. Configurar en Authentication → URL Configuration los enlaces de redirección que se definan al integrar recuperación de contraseña y confirmación de correo.

Para el primer entorno se recomienda habilitar email y contraseña y exigir confirmación de correo. No habilitar proveedores sociales hasta que exista una necesidad concreta.

## 4. Modelo inicial

- `profiles`: identidad profesional y datos públicos controlados por el titular.
- `profile_roles`: roles combinables por cuenta.
- `skills`, `profile_skills`, `experiences`: capacidades y trayectoria.
- `activity_posts`: actividad profesional.
- `organizations`, `organization_members`: empresas y equipos con membresías.
- `opportunities`: empleo y obra/servicio en una misma entidad tipada.
- `applications`: postulaciones y seguimiento básico.
- `work_references`: referencias emitidas por terceros y publicadas únicamente tras aceptación del trabajador.
- `profile-media`: bucket privado para archivos.

## 5. Seguridad y límites

- Row Level Security está habilitado en todas las tablas de la migración.
- El cliente móvil usa únicamente la clave pública; la protección real está en RLS.
- Las referencias son inmutables en su contenido: el trabajador solo puede responder sobre su publicación.
- El bucket de archivos es privado y limita el acceso inicial a la carpeta del propio usuario.
- No se guardan claves de servicio en la app ni en Git.
- La migración es una primera base y requiere pruebas de políticas en un proyecto aislado antes de producción. En particular, revisar el alta de miembros de organizaciones, los estados de postulaciones y la exposición de campos personales antes de abrir el registro público.

## 6. Configuración del entorno

Para desarrollo local, crear `.env` a partir de `.env.example` y completar las dos variables. En GitHub Codespaces, configurar `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` como Codespaces secrets/variables del repositorio y reiniciar el Codespace. En un build de Expo/EAS, configurar las mismas variables en el entorno de build correspondiente. No subir `.env` al repositorio.

La Publishable key está diseñada para clientes públicos; la seguridad depende de las políticas RLS. Nunca colocar `sb_secret_...`, `service_role` ni contraseñas de base de datos en una app móvil, en variables `EXPO_PUBLIC_*`, en el chat o en Git.

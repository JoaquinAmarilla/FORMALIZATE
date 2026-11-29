# Fotos de experiencias — Cloudflare R2

## Alcance

Las fotografías asociadas a una experiencia laboral se almacenan en Cloudflare R2. Supabase conserva únicamente los metadatos en `public.experience_media`.

## Componentes

- Aplicación móvil: `ExperiencePhotosField` permite seleccionar varias imágenes, subirlas, previsualizarlas y eliminarlas.
- Servicio: `src/services/experienceMedia.ts` obtiene el JWT vigente de Supabase Auth y se comunica con el Worker.
- Cloudflare Worker: `https://formalizate-r2-api.formalizate-api.workers.dev`.
- Bucket R2: `formalizar`.

## Flujo de carga

1. La experiencia debe existir previamente en Supabase.
2. El usuario selecciona imágenes desde la galería del dispositivo.
3. La aplicación envía cada archivo como multipart/form-data a `POST /upload`, con el JWT de Supabase en Authorization.
4. El Worker valida la sesión con Supabase Auth y comprueba que la experiencia pertenece al usuario autenticado.
5. El archivo se guarda en R2 bajo una clave que incluye el ID del propietario y el ID de la experiencia.
6. Se inserta el registro de metadatos en `experience_media`. Si falla la inserción, el Worker elimina el objeto recién cargado.

## Privacidad

- Las nuevas fotos se cargan con visibilidad `private`.
- Las lecturas y eliminaciones se autorizan mediante RLS de Supabase.
- La aplicación no recibe credenciales de R2 ni claves secretas de Cloudflare.
- El límite del Worker es 10 MB por archivo.
- Tipos admitidos por el módulo móvil: JPG, PNG y WebP.

## Integración en el formulario de experiencia

La rama actual todavía contiene la pantalla de arranque y no tiene implementados el flujo de autenticación ni el formulario de experiencias. Por eso, este PR incorpora el componente reutilizable y su servicio, pero no lo monta aún en una pantalla navegable. Cuando esos dos módulos existan, el formulario deberá guardar primero la experiencia y obtener su UUID. Luego podrá renderizar el componente:

```tsx
<ExperiencePhotosField
  experienceId={experience.id}
  supabase={supabase}
  initialMedia={experience.media}
/>
```

`supabase` es la instancia autenticada de Supabase JS. El módulo no debe montar el selector antes de que la experiencia exista.

## Configuración Expo

El proyecto utiliza Expo SDK 58. La dependencia `expo-image-picker` debe mantenerse alineada con ese SDK. La configuración de permisos de galería se declara en `app.json`.

## Pendientes de validación

- Probar carga, lectura y eliminación con una cuenta autenticada real.
- Probar permisos denegados y sesión vencida.
- Confirmar que la experiencia privada no sea accesible desde otra cuenta.
- Definir el flujo de publicación pública de imágenes cuando se diseñe la visibilidad del perfil.
- Incorporar pruebas automatizadas de integración para el Worker y RLS.
- Montar el componente en el formulario real de experiencias cuando se implemente el flujo de autenticación y persistencia de experiencias.

# Fotos de experiencias — Cloudflare R2

## Alcance

Las fotografías asociadas a una experiencia laboral se almacenan en el bucket privado de Cloudflare R2. Supabase conserva únicamente los metadatos en `public.experience_media`.

## Límites

- Máximo de **10 fotografías por experiencia**.
- Máximo de **5 MB por fotografía**.
- Formatos admitidos: JPG, PNG y WebP.
- Las fotografías se cargan como privadas por defecto.

El límite de cantidad se aplica en PostgreSQL mediante un trigger que bloquea la fila de la experiencia antes de contar e insertar. Esto serializa las cargas concurrentes para una misma experiencia y evita superar el máximo por solicitudes simultáneas. El Worker elimina el objeto de R2 si Supabase rechaza el registro de metadatos.

## Componentes

- Aplicación móvil: `ExperiencePhotosField` permite seleccionar, cargar, previsualizar y eliminar imágenes.
- Servicio: `src/services/experienceMedia.ts` obtiene el JWT vigente de Supabase Auth y se comunica con el Worker.
- Cloudflare Worker: `https://formalizate-r2-api.formalizate-api.workers.dev`.
- Bucket R2: `formalizar`.

## Flujo de carga

1. La experiencia debe existir previamente en Supabase.
2. La aplicación permite seleccionar solo las plazas disponibles hasta llegar a 10.
3. La aplicación valida el tamaño y formato antes de enviar el archivo.
4. El Worker vuelve a validar sesión, propiedad, formato y tamaño.
5. El archivo se guarda en R2 bajo una clave que incluye el ID del propietario y el ID de la experiencia.
6. PostgreSQL valida el máximo transaccional al insertar el metadato en `experience_media`.
7. Si falla la inserción, el Worker elimina el objeto recién cargado.

## Privacidad

- Las nuevas fotos se cargan con visibilidad `private`.
- Las lecturas y eliminaciones se autorizan mediante RLS de Supabase.
- La aplicación no recibe credenciales de R2 ni claves secretas de Cloudflare.

## Integración en el formulario

El componente ya está montado en la pestaña **Experiencia**. La experiencia se guarda primero en Supabase y, una vez que tiene UUID, se muestra el campo de fotografías dentro de su tarjeta:

```tsx
<ExperiencePhotosField experienceId={item.id} supabase={supabase} />
```

## Validaciones pendientes

- Probar carga, lectura y eliminación con una cuenta autenticada real.
- Probar permisos denegados y sesión vencida.
- Confirmar que una experiencia privada no sea accesible desde otra cuenta.
- Probar el rechazo de la foto número 11 y de archivos mayores a 5 MB.

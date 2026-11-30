# Integración de fotos de experiencias

`experience-media.integration.mjs` valida el flujo contra un proyecto Supabase y
un Cloudflare Worker reales. No necesita dependencias npm; usa `fetch`, `FormData`
y `Blob` de Node.js.

Configurá estas variables en la terminal antes de ejecutarlo:

- `SUPABASE_URL` y `SUPABASE_ANON_KEY` del proyecto de prueba.
- `OWNER_EMAIL` y `OWNER_PASSWORD` para una cuenta propietaria.
- `OWNER_EXPERIENCE_ID` de una experiencia vacía y dedicada a esta prueba.
- `OTHER_EMAIL` y `OTHER_PASSWORD` para una segunda cuenta autenticada.
- `EXPERIENCE_MEDIA_API_URL` es opcional; por defecto usa el Worker desplegado.

Ejecutalo desde la raíz del repositorio:

```sh
node scripts/experience-media.integration.mjs
```

El script sube fotos temporales para comprobar autenticación, propiedad,
privacidad, lectura, eliminación y el límite de diez. Elimina las fotos que crea
al finalizar. Usá cuentas y una experiencia de prueba; no configures credenciales
de producción.


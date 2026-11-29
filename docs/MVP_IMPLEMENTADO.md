# Formalizate — avance del MVP

## Alcance funcional representado en el prototipo

- Inicio de una experiencia de perfil y selección de rol.
- Roles de trabajador, contratista y contratante en una misma cuenta conceptual.
- Perfil profesional con presentación, ubicación, habilidades, experiencias, actividad y referencias.
- Distinción entre habilidades declaradas, respaldadas y certificadas.
- Referencias emitidas por terceros que solo se muestran públicamente cuando el trabajador acepta su publicación.
- Dos modalidades de oportunidad: búsqueda de empleo y contratación de obra/servicio.
- Filtros de oportunidades.
- Publicación de actividad.
- Publicación de oportunidades con ubicación, habilidades requeridas y cantidad de personas.
- Modelo mixto de precios para servicios: precio público o presupuesto personalizado.
- Contacto inicial mediante WhatsApp o teléfono.

## Decisiones respetadas

- No es una red social de seguidores.
- No se incorporan likes, reacciones ni comentarios públicos.
- No se exigen categorías obligatorias para publicaciones de actividad.
- El chat interno queda fuera de esta etapa.
- No se incorporan alertas de necesidades de servicios.
- Las referencias, tests, cursos integrados y escalas gremiales avanzadas se desarrollarán en etapas posteriores, salvo el flujo básico de aceptación de publicación de referencias.

## Estado técnico y limitaciones

La interfaz actual continúa siendo un prototipo navegable con datos locales de demostración. Se preparó una base de backend Supabase en la rama de implementación: migración PostgreSQL, cliente con SecureStore, servicios de autenticación y repositorios de dominio. Sin embargo, el prototipo todavía no está conectado a un proyecto Supabase real ni las pantallas existentes consumen esos repositorios.

La conexión real requiere crear el proyecto, configurar las variables públicas, aplicar la migración y probar las políticas RLS. La carga de archivos ya tiene un repositorio inicial y un bucket privado definido, pero falta integrar selector de medios y flujo visual.

Los números telefónicos de demostración no son contactos reales.

## Próximos criterios de aceptación

1. Crear el proyecto Supabase y aplicar la migración inicial.
2. Integrar autenticación y sesión a las pantallas del prototipo.
3. Conectar perfiles, habilidades, experiencias, actividad y oportunidades a los repositorios.
4. Implementar invitación y emisión externa de referencias, aceptación de publicación y trazabilidad inmutable.
5. Integrar postulaciones y gestión de estados en la experiencia del contratante.
6. Incorporar selector de medios, carga multimedia y visualización con URLs firmadas.
7. Agregar pruebas funcionales, de permisos y privacidad con varias cuentas.


## Entrega técnica

Esta entrega se mantiene en la rama `feat/mvp-core-experience` y debe revisarse mediante pull request antes de integrarse en la rama de fundamentos.

## Base Supabase preparada

La rama `feat/supabase-backend-foundation` incorpora la migración inicial, cliente y servicios de dominio. Revisar `docs/SUPABASE_SETUP.md` antes de conectar un proyecto. Los perfiles nuevos son privados por defecto; su publicación requiere consentimiento explícito.

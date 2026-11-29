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

La interfaz actual es un prototipo navegable con datos locales de demostración. No es todavía un servicio listo para usuarios reales. No implementa persistencia, autenticación real, API, base de datos, carga real de archivos, verificación de identidad, notificaciones ni controles de acceso de servidor.

Antes de habilitar datos reales se debe seleccionar y configurar backend, autenticación, almacenamiento y políticas de privacidad. La pantalla de actividad anticipa el flujo multimedia, pero la carga de fotos y videos requiere almacenamiento y permisos definidos.

Los números telefónicos de demostración no son contactos reales.

## Próximos criterios de aceptación

1. Elegir e implementar backend y autenticación.
2. Diseñar el esquema de datos y migraciones.
3. Implementar autorización por cuenta, rol y titularidad de datos.
4. Guardar perfiles, habilidades, experiencias, publicaciones y oportunidades en servidor.
5. Implementar invitación y emisión externa de referencias, aceptación de publicación y trazabilidad inmutable.
6. Implementar contacto seguro y gestión de postulaciones.
7. Incorporar carga multimedia con límites, validación y almacenamiento.
8. Agregar pruebas funcionales, de permisos y privacidad.


## Entrega técnica

Esta entrega se mantiene en la rama `feat/mvp-core-experience` y debe revisarse mediante pull request antes de integrarse en la rama de fundamentos.

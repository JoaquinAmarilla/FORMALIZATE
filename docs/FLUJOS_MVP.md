# Flujos del MVP — Formalizate

**Estado:** especificación funcional de trabajo para el prototipo y la siguiente etapa de backend.

## 1. Principio de producto

Formalizate no es una red social generalista. Su objetivo es convertir experiencia, habilidades y referencias en información útil para decisiones de contratación. El lado contratante debe poder encontrar perfiles por oficio, habilidad y ubicación; el trabajador conserva control sobre sus datos y sobre qué referencias se hacen públicas.

## 2. Una cuenta, varios roles

Una persona tiene una cuenta y puede activar uno o más roles:

- **Trabajador:** crea y administra su perfil profesional, comparte actividad y se postula a búsquedas.
- **Contratista:** ofrece servicios y puede incorporar personas para ejecutar una obra.
- **Contratante:** busca perfiles, publica búsquedas de empleo o contrata servicios.

El rol activo cambia las herramientas prioritarias, no crea una identidad separada.

## 3. Perfil profesional

El perfil reúne presentación, experiencia, habilidades, actividad y formación. La vista pública se organiza en cuatro secciones principales: Actividad, Experiencia, Habilidades y Formación. Las referencias y verificaciones aparecen integradas donde correspondan.

Las habilidades pueden declararse sin certificado. El sistema debe distinguir:
- Declarada por la persona.
- Respaldada por referencias o evidencia.
- Acreditada por certificación o evaluación externa.

La experiencia informal, independiente y por cuenta propia debe poder registrarse sin forzar una relación laboral formal.

## 4. Directorio para contratantes

El directorio permite buscar trabajadores por:
- Oficio o rubro.
- Habilidades.
- Ubicación.
- Experiencia y referencias públicas disponibles.

Los resultados deben ayudar a comparar perfiles por información verificable, no por seguidores, likes o popularidad. Las referencias privadas o pendientes no se exponen en los resultados públicos.

## 5. Actividad profesional

La persona puede compartir trabajos realizados o en curso, fotos y videos, nuevas habilidades, formación y certificados. La descripción es opcional y no se exige una categoría obligatoria. No hay comentarios, likes ni reacciones públicas.

La publicación de actividad no equivale automáticamente a una experiencia laboral corroborada.

## 6. Publicaciones de oportunidades

### 6.1 Búsqueda de empleo
Una empresa, organización, equipo o contratante publica una necesidad de incorporación. Debe describir el puesto, ubicación, habilidades requeridas, cantidad de personas y forma de contacto. El trabajador puede postularse y consultar el estado de sus postulaciones.

### 6.2 Obra o servicio
Un contratista o contratante publica un trabajo determinado. Debe describir la tarea, ubicación, habilidades requeridas, cantidad de personas y forma de contacto. Se admite un modelo mixto:
- Precio público cuando el servicio tiene un precio definido.
- Presupuesto personalizado cuando depende del alcance o visita.

En esta etapa el contacto se inicia por WhatsApp o teléfono. El chat interno se posterga.

## 7. Referencias

Un referente puede emitir una referencia sin aprobación previa del trabajador. La emisión se conserva como registro separado de su publicación. La referencia solo se muestra en el perfil público si el trabajador acepta publicarla. El contenido original no puede ser editado por el trabajador; rechazar la publicación no significa borrar el registro.

El sistema futuro debe distinguir al menos:
- Identidad del referente confirmada.
- Relación con el trabajador confirmada.
- Referencia emitida.
- Publicación aceptada por el trabajador.

## 8. Postulaciones y contacto

Las búsquedas de empleo reciben postulaciones. Las publicaciones de obra/servicio reciben consultas o contactos. El contratante necesita gestionar el proceso y distinguir estados, sin depender de una conversación social pública.

## 9. Funciones excluidas o posteriores

- Chat interno.
- Likes, reacciones, seguidores y comentarios públicos.
- Alertas automáticas de necesidades de servicios (pausadas).
- Tests de capacidad, cursos integrados y directorio de cursos avanzado.
- Escalas gremiales integradas.
- Verificaciones avanzadas y automatizaciones de referencias.

## 10. Límite del prototipo actual

La rama actual implementa navegación y flujos locales de demostración para onboarding, perfil, roles, directorio, oportunidades, publicación, actividad, postulaciones y aceptación de publicación de referencias. No persiste datos ni permite usuarios reales. La integración de autenticación, base de datos, almacenamiento multimedia, invitaciones externas de referencias y autorización del servidor queda como siguiente bloque técnico.

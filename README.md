# Formalizate

![Estado](https://img.shields.io/badge/estado-definici%C3%B3n-yellow)
![Plataforma](https://img.shields.io/badge/plataforma-m%C3%B3vil-blue)
![Documentaci%C3%B3n](https://img.shields.io/badge/documentaci%C3%B3n-espa%C3%B1ol-lightgrey)

**Plataforma móvil que permite demostrar capacidades laborales, respaldar experiencias y conectar a las personas con oportunidades de empleo y contratación.**

> *El trabajador no tiene que demostrar que tuvo un empleo formal; tiene que poder demostrar que sabe trabajar.*

---

## Propósito

Formalizate permite que personas con trayectorias formales, informales, mixtas o independientes presenten sus habilidades, experiencias, trabajos, formación y referencias, y que accedan a oportunidades laborales a partir de ellas.

Formalizate no exige que la experiencia provenga de empleos registrados: también reconoce los conocimientos adquiridos mediante trabajos independientes, proyectos personales y experiencias informales.

## Estado del proyecto

🟡 **Prototipo navegable + base Supabase en implementación.**

El repositorio ya contiene una base React Native/Expo y un prototipo local navegable. La migración inicial, el cliente Supabase y los repositorios de dominio ya están preparados en una rama de trabajo. La conexión real requiere crear/configurar el proyecto Supabase y ejecutar pruebas de integración y permisos.

## Roles

| Rol | Descripción |
|---|---|
| **Trabajador** | Busca empleo y presenta su identidad profesional. |
| **Contratista** | Ofrece servicios y puede organizar trabajos que requieran incorporar personas. |
| **Contratante** | Busca trabajadores o contrata servicios para una necesidad. |

Una misma persona puede activar más de un rol desde una única cuenta. Puede buscar empleo, ofrecer servicios y contratar a otras personas sin necesidad de crear cuentas diferentes.

## Alcance de la primera versión

La versión inicial prioriza una experiencia funcional y acotada:

- Cuentas y roles
- Perfiles
- Habilidades
- Publicaciones
- Búsquedas de empleo
- Contratación de obras y servicios

Las funciones avanzadas se incorporarán por etapas, según la [hoja de ruta](docs/HOJA_DE_RUTA.md).

## Documentación

| Documento | Contenido |
|---|---|
| [Requisitos funcionales](docs/REQUISITOS_FUNCIONALES.md) | Qué debe hacer el producto |
| [Arquitectura propuesta](docs/ARQUITECTURA.md) | Estructura técnica del sistema |
| [Modelo de datos preliminar](docs/MODELO_DE_DATOS.md) | Entidades y relaciones |
| [Seguridad y permisos](docs/SEGURIDAD_Y_PERMISOS.md) | Control de acceso y protección de datos |
| [Hoja de ruta](docs/HOJA_DE_RUTA.md) | Etapas y prioridades |\n| [Flujos del MVP](docs/FLUJOS_MVP.md) | Recorridos y reglas funcionales |\n| [Estado implementado](docs/MVP_IMPLEMENTADO.md) | Alcance real y limitaciones del prototipo |\n| [Configuración Supabase](docs/SUPABASE_SETUP.md) | Crear el proyecto y conectar el backend |

## Criterios de trabajo

- Las decisiones **confirmadas**, **propuestas** y **pendientes** se mantienen diferenciadas.
- No se implementa una funcionalidad que todavía no tenga requisitos y reglas suficientemente definidos.

## Idioma y convenciones

- La documentación del producto se mantiene en **español**.
- Los nombres técnicos, identificadores, rutas y convenciones de código pueden usar **inglés** cuando sea una práctica estándar del ecosistema.

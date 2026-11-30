# Auditoría de calidad de código — Formalizate

**Rama:** `feat/worker-onboarding-ux`  
**Alcance revisado:** código TypeScript/React Native, componentes de experiencia y entrevista, cliente Supabase, servicio de medios, Cloudflare Worker, migraciones y workflow CI visibles en esta rama.  
**Criterio:** manuales instalados de Expo (expo-overview, expo-design-system y expo-native-ui), Supabase y Cloudflare Workers best practices.  
**Estado:** primera pasada correctiva; no es una certificación de seguridad ni reemplaza pruebas en dispositivo.

## 1. Correcciones aplicadas

### Entrevista del trabajador
- Se eliminó `useMemo` para un cálculo escalar trivial; el progreso se calcula directamente.
- La lista de preguntas ahora es una constante inmutable validada con `satisfies readonly Question[]`.
- `onExit` pasó a ser obligatorio: el control “Salir” no debe poder renderizarse sin una acción.
- Se trasladaron los colores de placeholder y bordes al tema compartido.

### Estado de React en AppRoot
Se cambiaron actualizaciones basadas en arrays capturados por el render por actualizaciones funcionales en roles, experiencias, habilidades, formación, oportunidades, postulaciones y referencias. Esto evita perder cambios cuando hay actualizaciones cercanas o asíncronas.

## 2. Hallazgos por prioridad

### Alta — resolver antes de integrar más funcionalidades

1. **`src/app/AppRoot.tsx` (líneas originales 24–287): responsabilidades mezcladas.** Un único componente contiene sesión, carga de datos, autenticación, mutaciones, validaciones y estado de seis secciones. Extraer hooks/servicios por dominio y pantallas por sección, sin reestructurar todo en un solo cambio.
2. **`src/app/AppRoot.tsx` (líneas originales 83–114): carga asíncrona sin cancelación ni protección contra cambio de usuario.** Una respuesta iniciada para una sesión anterior puede terminar actualizando el estado después de cerrar sesión o cambiar de cuenta. Agregar control de vigencia/cancelación y probar cambio de sesión durante la carga.
3. **`src/app/AppRoot.tsx` (líneas originales 95–110): tipado débil.** Hay `any` explícitos y casts de respuestas de Supabase. Definir tipos de base de datos generados desde el esquema real y eliminar casts solo después de comprobar columnas y enums.
4. **`workers/formalizate-r2-api/worker.js` (archivo completo): falta manejo explícito de excepciones de red y bindings.** Fallos de Auth, Supabase REST o R2 pueden escapar como errores no estructurados. Agregar límites claros, respuestas consistentes y logs estructurados sin tokens ni datos personales; validar con pruebas del Worker.
5. **`src/services/experienceMedia.ts` y `ExperiencePhotosField.tsx`: token de imagen potencialmente obsoleto.** El componente obtiene el token una sola vez; una renovación de sesión puede dejar imágenes enviando un token viejo. Suscribirse a cambios de Auth o resolver el token vigente al cargar imágenes.

### Media — corregir durante la refactorización

6. **`src/app/AppRoot.tsx`: estado global `busy`.** Una sola bandera mezcla cargas, guardados y acciones independientes; puede bloquear controles no relacionados o producir indicadores confusos. Separar estados por operación o dominio.
7. **`src/app/AppRoot.tsx`: listas sin paginación/virtualización.** Experiencias, habilidades, referencias y oportunidades se renderizan con `map` dentro de un ScrollView. Para conjuntos crecientes, usar listas virtualizadas y paginación.
8. **`src/app/AppRoot.tsx`: estados de pantalla incompletos.** La carga inicial muestra un indicador global, pero no distingue consistentemente error, vacío, carga y contenido por sección. Seguir los cuatro estados de Expo.
9. **`src/app/AppRoot.tsx`: consultas y mutaciones con tipos inferidos débiles.** Seleccionar columnas explícitas en vez de `select("*")`, generar tipos Supabase y centralizar los DTOs de cada dominio.
10. **`src/features/experiences/components/ExperiencePhotosField.tsx`: estado local duplicado.** `initialMedia` se copia al estado local; debe documentarse como snapshot inicial o pasar a una fuente de verdad clara. Revisar también actualizaciones concurrentes de borrado.
11. **`src/features/experiences/components/ExperiencePhotosField.tsx`: accesibilidad.** Los botones de eliminar no incluyen el nombre de la foto/posición y la imagen no tiene una descripción contextual. Agregar etiquetas útiles y probar lector de pantalla.
12. **`src/features/onboarding/components/WorkerInterviewScreen.tsx`: integración incompleta.** Es un componente aislado sin persistencia, recuperación de borrador, pantalla de revisión ni manejo de error de guardado. No conectarlo al registro hasta resolver la divergencia de migraciones y el contrato de persistencia.
13. **`src/theme/index.ts`: tema insuficiente.** Solo centraliza colores básicos; las pantallas siguen definiendo tipografías, radios, espaciados y varios colores. Extender gradualmente tokens de espaciado, tipografía y radios, sin introducir un segundo sistema visual.
14. **`src/app/AppRoot.tsx`: safe areas y teclado.** Revisar los bordes superiores/inferiores y el acceso a la acción principal con teclado abierto en Android. No declarar el layout terminado sin prueba en dispositivo.
15. **`src/services/experienceMedia.ts`: contrato de API débil.** La respuesta JSON se castea sin validación en runtime. Validar estructura y errores de respuesta; definir timeout/cancelación donde corresponda.
16. **`.github/workflows/validate.yml`: reproducibilidad.** Usa `npm install` y no hay lockfile en la raíz del repo. Versionar lockfile y usar `npm ci`; fijar versiones de acciones a SHA revisado como mejora de cadena de suministro.

### Revisión de esquema y seguridad Supabase

17. **Migraciones:** el historial remoto y los prefijos locales no coinciden. No crear ni aplicar migraciones nuevas hasta reconciliarlo mediante Supabase CLI. No se alteró producción durante esta auditoría.
18. **RLS y funciones privilegiadas:** permanecen los hallazgos anteriores del asesor de Supabase sobre funciones `SECURITY DEFINER` accesibles a authenticated y protección de contraseñas filtradas deshabilitada. Revisarlos por separado; no modificar permisos a ciegas.
19. **Medios privados:** el Worker consulta metadatos usando el JWT del usuario y depende de RLS para controlar acceso. Antes de cambiarlo, probar explícitamente lectura pública de medios públicos, rechazo de medios privados a otros usuarios, y eliminación solo por el dueño.

## 3. Reglas de los manuales aplicadas

- **Expo:** preferir componentes y APIs compatibles con el SDK fijado; revisar estados loading/error/empty/content, accesibilidad, safe areas, teclado y comportamiento real de cada control. Consultar `expo-ui` antes de reemplazar controles nativos por componentes comunitarios.
- **Expo Design System:** un solo tema, valores repetidos como tokens, componentes con estados y accesibilidad; evitar valores visuales duplicados.
- **Supabase:** RLS en tablas expuestas, políticas de propiedad explícitas, `USING` y `WITH CHECK` en updates, no usar metadata editable por el usuario para autorización, no exponer service-role, y verificar cambios con consultas/pruebas.
- **Cloudflare Workers:** no ocultar errores de bindings o red, no usar `any` para contratos del runtime, mantener las operaciones asíncronas ligadas al ciclo de vida del request y usar bindings R2 en lugar de APIs remotas para el almacenamiento.

## 4. Límites de esta pasada

- No se modificó Supabase ni Cloudflare en producción.
- No se agregaron dependencias, servicios ni costos.
- No se integró ni publicó la entrevista.
- No se ejecutaron pruebas de dispositivo ni pruebas de integración R2.
- La CI existente valida dependencias, compatibilidad Expo y TypeScript; no demuestra por sí sola seguridad, UX ni comportamiento en Android.

## 5. Orden recomendado de trabajo

1. Resolver divergencia del historial de migraciones con Supabase CLI, sin crear ramas pagas.
2. Generar tipos desde el esquema real de Supabase y retirar `any`/casts de forma segura.
3. Separar la carga de datos y las mutaciones de `AppRoot`, agregando protección frente a cambios de sesión.
4. Auditar y probar RLS del almacenamiento privado; robustecer el Worker con pruebas locales.
5. Corregir ciclo de vida del token y estados de carga de imágenes.
6. Reorganizar navegación y pantallas después de acordar UX; no generar APK hasta validar en Android.
7. Integrar entrevista, persistencia y revisión con pruebas de recuperación, fallos de red y aislamiento entre usuarios.

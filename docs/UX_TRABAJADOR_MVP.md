# Experiencia del trabajador y entrevista inicial

**Estado:** definición funcional en evolución; primera pregunta aprobada y modalidad de audio propuesta para el MVP.  
**Alcance:** diseño previo a la implementación. Los cambios de esquema, proveedores de IA y políticas de retención requieren una revisión técnica y de privacidad antes de ejecutarse.

## 1. Objetivo

Que una persona pueda comenzar a construir su perfil laboral contando, con palabras simples, qué sabe hacer. La aplicación no debe exigirle que conozca cómo redactar un CV ni que tenga empleos formales para empezar.

La primera experiencia debe sentirse como una conversación breve y guiada, no como completar un formulario extenso.

## 2. Recorrido principal

1. **Crear cuenta o ingresar.** El nombre capturado durante el registro se reutiliza; no se vuelve a pedir sin necesidad.
2. **Bienvenida.** Explicar en pocas palabras que Formalizate ayuda a mostrar lo que la persona sabe hacer y conectar ese perfil con oportunidades.
3. **Entrevista inicial.** Objetivo de 3 a 5 minutos, una pregunta por pantalla, lenguaje cotidiano y ejemplos opcionales. La persona puede responder escribiendo o grabando audio; ninguna modalidad es obligatoria.
4. **Revisión del perfil propuesto.** Formalizate organiza las respuestas en una presentación y una primera lista de habilidades. La persona puede corregir antes de guardar.
5. **Perfil creado.** Mostrar un resultado entendible y explicar qué información quedó declarada y qué todavía no está respaldada.
6. **Completar cuando quiera.** Recién después ofrecer agregar experiencias concretas, fotos, referencias, formación y otros detalles. No bloquear el perfil si la persona decide hacerlo más adelante.

La entrevista no debe impedir que una persona vuelva atrás, salga y continúe después. El mecanismo de guardado y recuperación se definirá junto con el modelo de datos antes de implementarse.

## 3. Guion inicial

La primera pregunta está aprobada. Las preguntas siguientes siguen siendo borradores para validar con pruebas de uso.

1. **Contame un poco sobre vos y los trabajos que sabés hacer.**  
   Ejemplos orientativos: construcción, electricidad, limpieza, cocina, cuidado de personas, reparto, mantenimiento, administración, otros.
2. **¿Qué tareas hacés o hiciste en esos trabajos?**  
   Permitir respuesta libre y selección de sugerencias relacionadas.
3. **¿Cómo aprendiste a hacer ese trabajo?**  
   Opciones posibles: trabajando, con alguien que me enseñó, por mi cuenta, en un curso o escuela, otra forma. Se pueden elegir varias.
4. **¿Qué herramientas, máquinas o materiales sabés utilizar?**  
   Respuesta opcional; permitir indicar que no corresponde.
5. **¿Qué tipo de trabajo te gustaría realizar ahora?**  
   Permitir más de una opción y respuesta abierta.

### Reglas de la entrevista

- Una sola pregunta principal por pantalla.
- No solicitar empresa, empleador, fechas exactas ni documentación como condición para responder.
- Aceptar respuestas breves, lenguaje cotidiano y texto libre.
- Ofrecer ejemplos sin sugerir que son las únicas respuestas válidas.
- Permitir omitir una pregunta cuando no corresponda.
- No inferir certificaciones ni experiencia formal a partir de una respuesta.
- No asignar automáticamente un nivel de dominio definitivo. La lógica de niveles por habilidad sigue pendiente de diseño y validación.
- La respuesta escrita y la respuesta por audio deben ofrecerse como alternativas equivalentes.
- En el MVP, el audio se convierte a texto; la persona debe poder revisar y corregir la transcripción antes de continuar.
- La grabación no debe publicarse ni convertirse directamente en datos del perfil sin revisión y confirmación del trabajador.
- La conversación de voz en tiempo real y las repreguntas generadas dinámicamente por IA quedan fuera del primer alcance.

## 4. Presentación de cada pantalla

Cada paso de entrevista debe incluir:

- Indicador de avance claro (por ejemplo, «Pregunta 2 de 5»).
- Pregunta principal breve y legible.
- Una explicación o ejemplo opcional, visualmente secundario.
- Campo de texto y una opción clara para grabar audio; el usuario puede elegir cualquiera de las dos modalidades.
- Si se usa audio: controles visibles para iniciar, detener, escuchar/revisar, descartar y volver a grabar; estado de transcripción y manejo de errores.
- Acción principal «Continuar».
- Acción secundaria «Volver».
- Opción «Ahora no» cuando la pregunta sea opcional.
- Estado de guardado visible, sin interrumpir el flujo.

No utilizar pestañas horizontales, formularios largos ni varias preguntas juntas en el recorrido inicial.

## 5. Perfil que se genera

A partir de las respuestas, el sistema puede proponer:

- una presentación profesional breve;
- rubros u oficios de interés;
- habilidades declaradas;
- herramientas o materiales mencionados;
- preferencias de trabajo.

El perfil debe mostrarse como una propuesta editable, no como una evaluación definitiva. La persona conserva el control sobre lo que declara y sobre qué se publica.

La información generada por la entrevista se considera **declarada por el trabajador**. No equivale a referencia, verificación, certificación ni evaluación externa.

## 6. Experiencias laborales: etapa posterior

Una vez finalizada la entrevista y presentado el perfil inicial, ofrecer «Agregar una experiencia» como una mejora opcional.

El registro de experiencia debe admitir, sin jerarquías ni penalizaciones:

- empleo en una empresa;
- trabajo informal;
- trabajo independiente;
- trabajos para clientes particulares;
- obras o servicios por proyecto;
- tareas ocasionales o por encargo.

Solicitar primero qué trabajo realizó y qué tareas llevó a cabo. El empleador, cliente, período y descripción detallada deben ser opcionales cuando no correspondan. Las fotos y referencias pueden agregarse como respaldo, nunca como requisito para declarar experiencia.

## 7. Navegación posterior y roles

La experiencia del trabajador debe priorizar su perfil y su actividad profesional. Las funciones de contratista y contratante deben conservarse, pero presentarse como espacios diferenciados que la persona puede activar o cambiar desde su cuenta.

La vista pública del perfil conserva las cuatro secciones definidas: Actividad, Experiencia, Habilidades y Formación. La presentación profesional aparece antes de la vista previa de actividad. Las referencias y verificaciones se integran en las secciones correspondientes, sin crear una quinta sección pública.

## 8. Calidad visual, legibilidad y accesibilidad

Criterios obligatorios para las pantallas nuevas:

- Diseñar primero para Android y pantallas móviles angostas.
- No truncar la última letra ni recortar texto en títulos, campos, botones o pestañas.
- Usar dimensiones flexibles y permitir que el texto envuelva en varias líneas.
- Comprobar padding, altura de línea, escalado de fuente y alineación vertical de React Native.
- No depender de alturas fijas cuando el contenido puede variar.
- Mantener áreas táctiles cómodas y separación suficiente entre acciones.
- Mostrar errores junto al campo o paso correspondiente con instrucciones concretas.
- Mantener el texto en español argentino claro, consistente y revisado.
- Evitar tecnicismos y mensajes que responsabilicen al trabajador por no tener documentación.

## 9. Criterios de aceptación antes de publicar una prueba

- Una cuenta nueva puede registrarse y llegar a la entrevista sin volver a ingresar su nombre.
- La entrevista presenta una pregunta por pantalla y se completa en un recorrido corto.
- Se puede volver a una pregunta anterior sin perder las respuestas.
- Se puede salir y recuperar el avance, una vez implementado el guardado persistente.
- Cada pregunta admite respuesta escrita o audio; la transcripción se puede corregir antes de confirmar.
- El perfil propuesto se puede revisar y corregir antes de confirmarlo.
- Terminar la entrevista no exige agregar una experiencia, una referencia ni una foto.
- El flujo permite declarar trabajo informal, independiente y para particulares.
- Las respuestas no se presentan como certificaciones ni verificaciones.
- Las funciones de contratista y contratante siguen disponibles en recorridos diferenciados.
- Se verifica el renderizado en Android en una pantalla angosta y con tamaño de fuente aumentado.
- Se prueban errores, estados de carga, teclado abierto, navegación atrás y pérdida de conexión.
- No se genera un APK de distribución hasta revisar visualmente el flujo y resolver defectos críticos.

## 10. Decisiones técnicas pendientes antes de implementar

- Definir dónde y cómo se guardan las respuestas parciales y finales de la entrevista.
- Seleccionar e integrar un proveedor de transcripción compatible con español rioplatense; verificar precisión con voces, acentos y ruido reales antes de elegirlo.
- Definir duración máxima, tamaño máximo, formatos aceptados, límites de uso y comportamiento ante mala conexión.
- Definir consentimiento explícito, propósito, retención y eliminación del audio original. Preferir no conservar el audio después de completar la transcripción, salvo que exista una necesidad aprobada.
- Mantener las credenciales del proveedor exclusivamente en backend; la app móvil nunca debe contener claves privadas.
- Resolver si el audio se procesa temporalmente desde el Worker o si necesita almacenamiento temporal en R2; no asumir que R2 es obligatorio.
- Definir el vínculo entre respuestas, habilidades sugeridas y presentación profesional.
- Definir cómo se migra la experiencia de cuentas que ya existen para no obligarlas a repetir el onboarding.
- Definir reglas de consentimiento y publicación del perfil generado.
- Diseñar los componentes visuales reutilizables y sus pruebas de layout.

Estas decisiones deben resolverse revisando el esquema real de Supabase, las políticas existentes y las capacidades del Worker. Este documento no presupone que ya existan tablas o columnas para almacenar la entrevista ni que el proveedor de transcripción esté seleccionado.

## Estado de implementación (30/11/2026)

- La entrevista escrita de cinco preguntas ya está conectada al registro de cuentas nuevas y a cuentas que conserven la marca de onboarding pendiente.
- El avance se guarda localmente en SecureStore por usuario y puede recuperarse al volver a ingresar desde el mismo dispositivo. Todavía no existe sincronización del borrador entre dispositivos ni persistencia de respuestas en Supabase.
- Al terminar, se muestra una revisión editable de la presentación construida con las respuestas iniciales. La persona confirma antes de guardar el texto en el perfil; el perfil queda privado por defecto y se activa el rol trabajador.
- Esta primera integración no usa IA generativa ni afirma extraer habilidades automáticamente. Tampoco incluye grabación ni transcripción de audio.
- El audio queda pendiente de una alternativa de transcripción que respete la restricción de no sumar costos. No se agregaron proveedores, APIs pagas ni nuevas dependencias para esta etapa.
- La validación automatizada de TypeScript/Expo se ejecuta en CI; la prueba visual y funcional en Android sigue pendiente.


## Rediseño de navegación (30/11/2026)

- La navegación principal del trabajador se simplificó a cuatro destinos: **Inicio, Empleos, Publicar y Perfil**.
- Inicio prioriza acciones concretas: completar la presentación, agregar un trabajo, declarar habilidades y buscar oportunidades.
- Empleos muestra búsquedas de incorporación laboral y contrataciones por obra o servicio, sin mezclar el formulario de publicación en el recorrido del trabajador.
- Publicar concentra la creación de oportunidades y se habilita al activar el rol Contratista o Contratante.
- Perfil reúne presentación, visibilidad y configuración de roles. Experiencia, habilidades, formación y referencias quedan como subsecciones accesibles desde allí.
- Los roles múltiples se mantienen: una cuenta puede seguir siendo trabajador, contratista y contratante.
- Este cambio es una primera implementación estructural. Falta probarla visual y funcionalmente en Android, especialmente navegación inferior, teclado, escalado de texto y pantallas angostas. No se considera lista para distribución hasta completar esa validación.

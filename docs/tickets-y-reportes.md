# Soporte y arbitraje en FASE1

Investigación de integración · 22 de noviembre de 2026

## El caso que debe resolver

Durante una semifinal, una capitana abre la sala desde el cuadro. Si pregunta por el check-in, puede recibir una respuesta inmediata con el reglamento de esa edición. Si adjunta una captura porque el rival ha enviado otro marcador, organización necesita un expediente, un aviso en la portada y un acceso directo a las pruebas. Solo la segunda situación afecta al resultado del partido.

## Qué podemos reutilizar

- En `src/lib/competition.ts`, `reportResult` abre una reclamación ante propuestas incompatibles. `openDispute` admite una reclamación explícita y `resolveDispute` firma la resolución con marcador y motivo. PostgreSQL limita las reclamaciones abiertas a una por cruce. La cuenta de la capitanía y el panel de partidos ya consultan estas filas.
- `roomAccess` y `playerRooms` delimitan el chat por convocatoria o por permiso arbitral. Las capturas están asociadas a partido y pareja de inscripciones. Si una corrección cambia el rival, hay que conservar ese contexto al revisar las pruebas anteriores.
- La tabla `outbox` tiene una clave de deduplicación. El worker entrega hoy avisos de trofeo a una bandeja vinculada a `playerId`. Un árbitro puede carecer de ficha de jugador. El aviso de guardia debe dirigirse a una cuenta de organización. El proceso de demo local solo inicia partidos por horario, y necesitaría despachar también los avisos si se quiere probar el flujo completo en el puerto 3001.

## Diseño recomendado

| Decisión | Propuesta |
|---|---|
| Entrada | «Pedir ayuda» en la web y «Reportar un problema» en la sala. Elegir consulta, incidencia técnica, conducta o resultado. Capturar edición y cruce desde el servidor y mostrar al usuario el alcance de su reporte. |
| Expediente | Una fila de ticket con solicitante, categoría, prioridad, estado, responsable y, cuando proceda, torneo, partido y reclamación. La restricción única sobre el ID de reclamación reúne en un solo expediente dos avisos sobre el mismo conflicto. Las consultas ordinarias pueden coexistir en el mismo partido. |
| Conversación | Mensajes con autor y fecha. Separar respuestas visibles al solicitante, aportaciones compartidas con la otra capitanía y notas internas. Un reporte de conducta debe poder llegar al árbitro sin aparecer automáticamente en el chat rival. Referenciar capturas autorizadas mediante su ID y validar el acceso al servir cada imagen. |
| Operativa | Bandeja ADMIN con «Sin asignar», «En curso», «Espera respuesta» y «Resuelto», filtro por juego y enlace al cruce. Asignación atómica para que dos árbitros no crean que han tomado el mismo caso. Historial de reasignación, respuesta, resolución y reapertura. |
| Marcadores | Crear o recuperar el ticket en la misma transacción que la reclamación, tanto en el reporte manual como en la discrepancia automática. Resolver mediante la operación arbitral existente y actualizar ticket y evento en la misma transacción. Un ticket de soporte normal puede cerrarse sin modificar un marcador. |
| Destinatarios | Primer aviso a organización con permiso sobre la competición. Tras la asignación, avisar al responsable de nuevas respuestas. El solicitante ve sus respuestas pendientes. Lectura por cuenta y asignación del caso son estados independientes. |

### Cómo avisar en la web principal

**Primera entrega.** Un indicador en la cabecera compartida muestra el número de casos pendientes para la sesión autorizada de organización. Una consulta autenticada con cursor devuelve eventos nuevos al recuperar el foco y cada 15 segundos mientras la pestaña esté visible. Mostrar un aviso accesible con enlace al caso. Guardar recibos por cuenta y evento en el servidor, con una restricción única. Coordinar pestañas del mismo navegador para emitir un solo sonido por evento. El indicador sigue funcionando en silencio. Para evitar dos sonidos simultáneos, una pestaña obtiene un bloqueo de emisión por evento antes de reproducirlo y comunica el recibo a las demás. [Coordinación entre pestañas](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API)

**Sonido.** Añadir «Activar sonido» con prueba corta, volumen y opción de silenciar. Crear o reanudar el contexto de audio al pulsar. Una carga inicial con diez casos antiguos muestra el contador, y el próximo caso nuevo produce un aviso. El navegador puede suspender el audio en segundo plano. [Web Audio y gesto de usuario](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)

**Notificaciones del sistema.** Pedir permiso tras pulsar «Activar notificaciones». Cuando el panel está en segundo plano, mostrar un mensaje genérico, por ejemplo «Nueva incidencia de competición». Para avisar con el sitio cerrado, implantar una suscripción Web Push y un service worker sobre HTTPS. Al abrir el aviso, volver a comprobar sesión y permisos. Si aumenta la carga, sustituir el sondeo en primer plano por SSE con cursor de reanudación. [Notificaciones](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API) · [Web Push](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) · [SSE](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)

### Cómo enseñar al asistente

Empezar con preguntas frecuentes que organización pueda redactar, previsualizar y publicar por juego, edición, idioma y versión. Cada respuesta debe apuntar a su apartado de normativa o ficha. Para «¿cuándo cierra el check-in?», consultar la fecha guardada y mostrarla con la zona del torneo. Para «¿cuánto dura un BO3?», explicar que gana quien logra dos mapas y que el tiempo real depende de la serie.

Si se incorpora búsqueda semántica, recuperar únicamente fragmentos publicados y vigentes que ese usuario pueda consultar. Guardar qué versión sustentó la respuesta. Un cambio de reglamento debe retirar los fragmentos anteriores de las respuestas para esa edición. Tratar el texto enviado por usuarios como contenido de la consulta. Las conversaciones, capturas privadas y notas internas quedan fuera de la base de respuestas compartida.

Ofrecer «Hablar con organización» en cualquier momento. Una reclamación, una sanción, una contradicción entre fuentes o una pregunta sin fuente aplicable pasa a una persona con el contexto permitido. Para medir el piloto, seguir el tiempo hasta la primera respuesta humana, las consultas resueltas por artículo y los casos reabiertos después de una respuesta automática.

## Alternativas evaluadas

| Opción | Cuándo la elegiría | Coste principal |
|---|---|---|
| Bandeja nativa con PostgreSQL y el worker que ya usa FASE1 | Primera versión. Permite seguir desde la portada hasta la reclamación, el chat y el acta bajo los permisos existentes. | Implementar asignación, mensajes, recibos y entrega fiable. Probar las carreras entre árbitros y la recuperación después de una caída del worker. |
| Chatwoot con Agent Bot | Si la mesa de clubes quiere atender además web, correo u otros canales desde una sola bandeja. Permite conectar un bot y entregar la conversación a un agente humano. | Operar otra aplicación y mantener identidad, permisos y sincronización. El conector debería enviar referencias mínimas y mantener el arbitraje en FASE1. [Agent Bots](https://app.chatwoot.com/hc/user-guide/articles/1677497472-how-to-use-agent-bots) |
| Zammad | Si la prioridad pasa a ser una mesa de soporte con tickets, propietarios e historial de artículos. Su API distingue, entre otros datos, artículos internos. | Mapear grupos, agentes y estados. Verificar que los adjuntos y las notas conservan su visibilidad al sincronizarse. [Tickets](https://docs.zammad.org/en/latest/api/ticket/index.html) · [Artículos](https://docs.zammad.org/en/latest/api/ticket/articles.html) |

## Prompt listo para implementación

Trabaja sobre el repositorio FASE1 y su demo local persistente. Implementa un primer sistema de soporte que permita a una capitana pedir ayuda desde el cuadro y a organización responder desde la web principal. Revisa primero los servicios de competición, la autorización de salas, las capturas y la entrega de eventos. Reutiliza las funciones de dominio y aplica migraciones compatibles con los torneos existentes.

1. Añade tickets, mensajes, asignación y recibos por cuenta. Mantén la reclamación como registro arbitral. Vincula los dos puntos de apertura de reclamaciones al mismo mecanismo. Incluye recuperación de reclamaciones abiertas anteriores al despliegue.
2. Crea las entradas «Pedir ayuda» y «Reportar un problema», la bandeja ADMIN y enlaces de retorno al partido. Valida los permisos al listar, abrir, responder, asignar o descargar una prueba. Respeta el ámbito de una captura cuando cambie el rival.
3. Implementa el contador de la cabecera, alertas visuales y sonido opcional. Deduplica por evento y destinatario también con dos pestañas abiertas. Comprueba reconexión, silencio y permiso denegado. Habilita Web Push como una segunda entrega si se necesita avisar con la web cerrada.
4. Incorpora un editor de preguntas frecuentes con ámbito, versión, revisión humana y previsualización. Contesta con fuente y enlace. Escala dudas sin respuesta y conserva el hilo para la persona que atienda el caso. Toda decisión sobre marcadores o sanciones requiere acción arbitral.
5. Verifica con tres sesiones locales. Una capitanía abre una consulta de horarios y recibe el enlace correcto. Dos capitanías discrepan sobre un marcador y aparece un único expediente. Organización recibe un aviso mientras está en la Home, entra al caso, responde y firma la resolución. El resultado se propaga al cuadro una sola vez. Un visitante y un jugador de un tercer club no ven los mensajes privados.
6. Entrega capturas móvil y escritorio, pruebas de concurrencia y reintento, y una demostración con sonido activado y silenciado. Usa datos de ejemplo y servicios locales en el piloto.

El entregable de esta revisión es la propuesta y el prompt. Las alertas y el asistente descritos son trabajo de implementación posterior.

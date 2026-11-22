# Cómo atender una jornada de FASE1

## Durante una competición

La web conserva el expediente y sus permisos. El jugador entra desde su cruce, plantea la pregunta y puede pedir una persona en cualquier momento. La mesa de Organización permite contestar desde la portada, asignarse el caso y añadir una nota privada. Una discrepancia de marcador llega a arbitraje. La firma del acta decide el resultado.

El sonido y el aviso de escritorio son voluntarios. El navegador necesita un gesto para activar audio y permiso para las notificaciones. En esta versión la pestaña debe permanecer abierta. Al entrar sin sonido, la lista sigue mostrando la cola pendiente. Un navegador suspendido o cerrado exige un canal fuera de la web para una guardia real. [Audio en el navegador](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) · [Notificaciones](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API)

## Invitación de creadores

Organización emite un enlace para una dirección de correo, válido durante 72 horas. El responsable lo entrega al streamer. Al activarlo se crea una cuenta individual para presentar el canal. El revisor comprueba la prueba de titularidad y aprueba el canal antes de que pueda crear torneos. Las opciones del torneo se limitan a los permisos de ese creador. Un servicio de correo transaccional y una plantilla de invitación serían el siguiente paso para automatizar el envío. La titularidad de un canal y el tamaño de su audiencia son comprobaciones distintas.

## Cobertura humana propuesta

Programaría una guardia desde la apertura del check-in hasta el cierre de las actas y un suplente para las finales. Fuera de ese horario, mostraría en la web la próxima franja de atención y conservaría las consultas. El usuario puede marcar que un problema bloquea la competición. Antes de disparar una llamada, el servidor debería comprobar que existe una serie en curso o un check-in a punto de vencer. Una disputa deportiva sigue su propio circuito aunque requiera atención urgente.

| Situación | Primera acción | Si falta acuse |
| --- | --- | --- |
| Consulta de reglas o plazos | Respuesta publicada con enlace y opción de escribir | Ticket ordinario para el próximo turno |
| Incidencia técnica sin bloqueo | Cola de la mesa y notificación web | Recordatorio al responsable |
| Partido detenido o cierre de check-in en riesgo | Aviso inmediato a guardia con enlace autenticado | Propuesta de llamada a los 3 minutos y suplente a los 7 |
| Conducta, sanciones o marcador impugnado | Atención privada de organización o arbitraje | Escalado humano según el impacto |

Los plazos son una propuesta operativa. Para implementar la guardia, registrar evento, plazo y clave de deduplicación en una transacción. Un trabajador procesa la cola, revalida el estado y registra intentos. Asignarse el ticket o responder equivale a acusar recibo. Cancelar escalados al recibir acuse o cerrar el expediente. Agrupar incidencias del mismo partido y aplicar límites por usuario y por destino. Un fallo del proveedor vuelve a la cola y queda visible para Organización.

GoAlert ofrece calendarios y políticas que pasan al siguiente contacto si nadie acusa recibo. Su documentación exige configurar un proveedor para llamadas y SMS y describe la integración con Twilio. Hace falta definir responsables, franjas, números consentidos, presupuesto y una prueba con destinatario autorizado antes de activarlo. [Políticas de guardia](https://goalert.me/docs/goalert-features/escalation-policies/) · [Configuración de voz](https://goalert.me/docs/developer-getting-started/)

## Asistente

La ayuda rápida local recupera respuestas que Organización ha publicado. La sala añade el plazo real de la edición. El editor conserva versiones y permite retirar una respuesta. Para dudas ambiguas o de conducta, el jugador pasa a una persona. Conviene registrar preguntas sin respuesta sin copiar conversaciones privadas a una base pública.

Evalué el proyecto openbot-build/openbot bajo el nombre OpenBot. Ofrece un servidor con API HTTP, historial y ejecución de trabajo. Requiere un cliente y operación propios. Antes de incorporarlo ensayaría un único permiso de lectura sobre FAQ publicadas y calendario, con preguntas reales anonimizadas, límites de gasto y derivación cuando carezca de una fuente. La nota de evaluación debe medir respuestas correctas con cita y errores confiados. El árbitro conserva los permisos de resultados y sanciones. [Repositorio y licencia de OpenBot](https://github.com/openbot-build/openbot)

Si el equipo crece y atiende también correo y mensajería, Chatwoot ya contempla bandejas por canal y el traspaso de un AgentBot a operadores. Evaluaría esa plataforma en ese momento, manteniendo en FASE1 el identificador del partido, el expediente y las autorizaciones. [Bandejas de Chatwoot](https://app.chatwoot.com/hc/user-guide/articles/1677492191-adding-inboxes) · [Traspaso a un agente](https://app.chatwoot.com/hc/user-guide/articles/1677497472-how-to-use-agent-bots)

## Discord

Discord es opcional para competir. Propondría que un organizador vincule un canal por torneo y elija cuatro avisos públicos: apertura de check-in, publicación del cuadro, próximo cruce y resultado oficial. Cada aviso enlazaría a la acción en FASE1 y mostraría hora local de Discord. Los clubes pueden seguir usando la web. Chats, pruebas de conducta y teléfonos permanecen en la mesa privada.

Un webhook entrante basta para publicar en un canal autorizado. Guardar el token en el servidor, desactivar menciones libres y aplicar los límites de Discord con reintento. Para cambios de horario o correcciones de marcador, guardar el identificador del mensaje y editarlo. Distinguir eventos por torneo, partido, versión y destino. La cola existente de FASE1 puede alimentar este adaptador tras incorporar recordatorios de check-in y planificación por encuentro. Las acciones interactivas y los mensajes directos requerirían otra integración. [Webhooks](https://docs.discord.com/developers/resources/webhook) · [Límites de envío](https://docs.discord.com/developers/topics/rate-limits)

En esta entrega funcionan la atención web y las invitaciones locales. Correo, Discord, OpenBot y telefonía quedan como integraciones evaluadas.

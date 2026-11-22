# Auditoría de jornadas, contenidos y retransmisión

Revisión local del 22 de noviembre de 2026. La demo conserva los torneos existentes y añade dos ediciones semanales. Los patrocinios, la trayectoria editorial de los clubes y la emisión de Pulso Live en esta demo son ejemplos.

## Recorrido de competición

| Prueba | Resultado |
| --- | --- |
| GSL de CS2 | Cuatro clubes juegan dos aperturas, cruce de ganadores, supervivencia, clasificatorio y final. El ganador de la vía superior descansa en la tercera semana. |
| Liga de LoL | Cuatro clubes se enfrentan una vez entre sí y los dos primeros disputan la final. La tabla desempata por diferencia de mapas y después por semilla. La demo conserva la primera jornada resuelta. |
| Calendario | La capitanía propone una o varias de siete fechas a la hora fijada para la jornada. La primera coincidencia cronológica de las ofertas vigentes confirma el partido. Si vence el plazo se conserva la fecha inicial. |
| Convocatoria | Cinco jugadores iniciales y hasta dos suplentes del mismo juego. La capitanía elige cualquier quinteto de la convocatoria congelada. En las nuevas ediciones, el inicio exige confirmación de ambos clubes por defecto. Las ediciones previas conservan sus reglas. |
| CS2 | En BO3 se alternan dos descartes, dos elecciones y dos descartes. El mapa restante decide el empate. El acta comprueba las elecciones y su orden. El pool corresponde a la edición de ejemplo. |
| Resultado | Las pruebas de integración completaron las seis series GSL y las siete de liga, comprobaron el campeón y descartaron la presencia de un equipo en dos cruces de una misma semana. |
| Otros formatos | Eliminación directa disponible. Suizo y doble eliminación completa aparecen explicados en el panel como pendientes. |

La sala de la demo conserva la preparación de KORVAX contra Melilla Titans. En escritorio y móvil se accede desde el cuadro con una capitanía o con organización. El visitante puede consultar las actas oficiales. [GSL](http://127.0.0.1:3001/counter-strike-2/torneos/gsl-semanal?vista=cuadro#cuadro) · [Liga](http://127.0.0.1:3001/league-of-legends/torneos/liga-de-grupos?vista=cuadro#cuadro)

## Reglas públicas contrastadas

- GGTech identifica LoL y VALORANT como los dos juegos de la temporada de Circuito Tormenta. Las reglas de LoL combinan una clasificación anual y competiciones individuales. Las de VALORANT detallan elegibilidad y vetos. En FASE1 cada participante puede consultar el reglamento de la edición. [Temporada](https://press.ggtech.gg/el-circuito-tormenta-se-refuerza-en-2026-mas-competicion-festivales-de-musica-creadores-de-contenido-y-eventos-gaming/) · [LoL](https://global-cdn.ggtech.gg/uploads/Normativa/mmdzdewtsm6ut7grgh) · [VALORANT](https://global-cdn.ggtech.gg/uploads/Normativa/mr6fgozdvv24q5jjb4)
- Spike Series remite al reglamento de cada torneo. LVP Rising publica por separado normativa, conducta y comunicados. FASE1 separa la versión del reglamento del expediente de una reclamación. [Spike Series](https://spikeserieseu.es/terms) · [LVP Rising](https://rising.lvp.global/normativa-y-comunicados/)
- OWN publica sus clasificatorios 5v5, las inscripciones en FACEIT y el canal de retransmisión. Su PDF de referencia corresponde a 2025. [Circuito](https://www.openworldnow.com/cs2-spanish-circuit-by-winamax/) · [Reglamento publicado](https://www.openworldnow.com/wp-content/uploads/2025/04/NORMATIVA-5v5-CS2-SPANISH-CIRCUIT-by-WINAMAX.pdf)
- FACEIT documenta la negociación de horarios en ESEA y la fecha prevista para cada cruce. En FASE1, el acuerdo por disponibilidad y el GSL semanal son decisiones de diseño propias. La revisión se hizo con fuentes públicas. La herramienta denominada REA no estaba disponible en este entorno. [Programación de partidos](https://support.faceit.com/hc/en-us/articles/9732156430108-How-do-I-schedule-my-league-matches) · [Guía de ESEA](https://support.faceit.com/hc/en-us/articles/9718325954972-The-complete-guide-to-the-ESEA-League)

## Sitio público y administración

| Área | Comportamiento comprobado |
| --- | --- |
| Portada | Los tres juegos y la barra de partners entran en la primera vista. Se probaron las tres creatividades a 320 × 568, 375 × 667, 667 × 375, 1366 × 768 y 1440 × 900. |
| Catálogo | Las tarjetas giran por clic o teclado. El reverso muestra inscritos, check-ins, jugadores y nombres de clubes. Solo la primera inscripción abierta recibe más espacio. |
| Noticias y fichas | Portadas con fotografía y marca del juego o club, titular de menor tamaño y edición destacada. La ficha del club reúne plantilla por juego, trayectoria, patrocinadores, vídeo, redes, palmarés y estadísticas. |
| Candidaturas | Una solicitud de ejemplo llegó a la bandeja de KORVAX. Se verificaron el destinatario y la entrega única con un transporte de correo simulado. Para entrega real hay que configurar Resend y un remitente verificado. |
| Emisiones | Las emisiones del club aparecen en portada, juego y ficha del club. La retransmisión oficial aparece en el torneo y abre el canal. Organización puede confirmar Twitch o YouTube por tiempo limitado. Con credenciales de Twitch el worker contrasta el canal y su categoría cada dos minutos. Una prueba simuló el paso de VALORANT a otro juego. |
| Media kit | ZIP, marca editable, marcador transparente, pantalla de espera y cabecera de vídeo en la carpeta pública. La página explica cómo usar los recursos en OBS y coordinar derechos de emisión. |
| Parches | El worker de PostgreSQL consulta Riot y Steam al arrancar si es necesario y después cada seis horas. Se conserva la última lectura correcta si una fuente falla. La demo embebida refresca al arrancar y tras una lectura caducada cuando se consulta la pestaña. |
| SEO | Títulos y descripciones por juego, torneo, noticia y club. Dominio canónico configurable, tarjetas sociales, datos estructurados y sitemap de contenido publicado. El entorno de demostración bloquea el rastreo. La posición en buscadores requiere observación posterior en la web pública. |
| Acerca de FASE1 | La página explica Mesa de Clubes, admisión de clubes, invitaciones de jugadores y verificación de canales de creadores. |

## Soporte y calidad

- KEKO acertó las doce consultas informativas del banco de prueba y dejó seis incidencias o consultas sin fuente para atención humana. El resultado mide ese conjunto de ejemplos. Tras leer una respuesta publicada, el visitante puede confirmar si resolvió su duda o si necesita ayuda. ADMIN muestra ambos recuentos y el porcentaje sobre valoraciones voluntarias. El mismo navegador puede corregir su voto para esa versión sin duplicar el recuento.
- En el recorrido de soporte, Oxygen abrió un ticket desde la final de Copa Bruma. Organización recibió el aviso y la señal de audio después de activar el sonido, respondió en la portada y cerró el expediente. Se comprobó la separación entre respuesta pública, nota interna y vista del rival. El audio se comprobó midiendo la señal del navegador.
- Se ejecutaron las pruebas de lógica e integración, los 19 recorridos generales del navegador y 168 visitas de comprobación sobre la demo, con las cuatro pestañas de sus 16 torneos. Se revisaron ocho tamaños de ventana. El recorrido de soporte también verificó los quince cruces del invitacional.
- La comprobación de SEO cubre dominio canónico, fichas publicadas en sitemap, exclusión de áreas privadas y bloqueo de la demo. Los servicios de terceros se probaron contra fuentes reales de parches y mediante dobles para Twitch autenticado y correo de salida.

Para repetir los recorridos, la demo debe estar activa en el puerto 3001. Los scripts de navegador aceptan CHROME_PATH y guardan capturas en la carpeta local .data. La prueba de jornadas conserva las decisiones en el partido de ejemplo. La de soporte conserva un expediente resuelto. El perfil local separado de guardia permite comprobar una sola alerta por cuenta aunque otra pestaña de organización ya tenga el sonido activo.

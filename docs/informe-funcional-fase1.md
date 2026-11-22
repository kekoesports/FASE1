# FASE1 · Informe funcional y auditoría de experiencia

**22 de noviembre de 2026.** Revisión de la demo local de Mesa de Clubes, asociación de clubes amateurs y semiprofesionales. La portada, los tres circuitos, las candidaturas, el cuadro, el arbitraje, los premios y el catálogo de Kekos comparten la misma aplicación y base de datos.

## Portada en tu pantalla

En una ventana de 1920 px, la composición ocupa 1280 px y el carrusel mide **1216 × 377 px**, controles incluidos. Cada tarjeta de juego mide **396 × 238 px**. La misma composición se mantiene al pasar a 1440 px. Antes, el banner ocupaba todo el ancho y el tamaño de las tarjetas seguía creciendo con la pantalla.

En una ventana de 768 px, el carrusel ocupa 730 px y caben tres tarjetas de 234 px. En 390 px, el carrusel ocupa 358 px y las tarjetas pasan a dos columnas de 175 px. Cuando queda un único juego en la última fila móvil aprovecha el ancho con imagen y texto en horizontal. Los siguientes juegos se distribuyen automáticamente. La cabecera conserva los circuitos y pliega las secciones generales en el menú.

![Portada de escritorio](ux-fase1/escritorio.webp)

[Portada en móvil](ux-fase1/movil.webp) · [Abrir FASE1 en local](http://127.0.0.1:3001/)

## Qué puede hacer cada persona

| Quién | Recorrido disponible |
| --- | --- |
| Visitante | Elegir un juego y aterrizar en sus torneos. Ver inscripciones abiertas, check-in, competiciones en marcha y ediciones terminadas. Consultar el resumen General, reglamento, calendario, clasificación, estadísticas y actualizaciones del juego. Leer noticias, buscar convocatorias y visitar las fichas de clubes. |
| Club solicitante | Registrar el club y su representante. Organización revisa la solicitud. Una capitanía admitida invita a los jugadores y gestiona su plantilla por juego. Las candidaturas a vacantes llegan a la bandeja del club. |
| Jugador | Activar una invitación, consultar convocatorias y partidos, conversar con el rival en su sala privada, enviar evidencias, ver actas, títulos, premios de participación y canjes. Puede vincular Steam o Riot mediante los proveedores configurados. |
| Capitanía | Elegir cinco titulares y hasta dos suplentes para el torneo, hacer check-in y confirmar los cinco que juegan cada encuentro cuando lo pide la edición. Acordar fechas, vetar mapas en CS2, comunicar el resultado, confirmar el del rival o reclamar. Publicar y cerrar vacantes de jugadores o creadores y gestionar los Kekos del club. |
| Fan | Entrar al reto de un canal con alias y correo. Ver su posición, la convocatoria y la lista de espera. El correo queda reservado al organizador y ADMIN. Este acceso no da de alta un jugador en el circuito. |
| Creador | Presentar el canal y la propuesta. Un canal verificado puede publicar una copa de clubes, definir premios y abrir check-in o cuadro. También puede publicar un reto 1v1 con turnos para fans. Para un proyecto asistido se crea una solicitud que organización puede tomar, invitar o cerrar. |
| Árbitro y personal de competición | Gestionar partidos y reclamaciones según su rol, consultar salas y evidencias, registrar decisiones y ver el avance del cuadro. Puede revisar el estado de los servidores y conceder una nueva ventana de conexión. |
| ADMIN | Ver colas de trabajo, admitir clubes, verificar canales, emitir invitaciones de creador, gestionar usuarios y roles, noticias y sus previsualizaciones, banners, marcas, emisiones, juegos, reglamentos, torneos, actas, clasificaciones y trofeos. Puede gestionar inventario, entregas y devoluciones y atender un expediente desde la Home. |

## Competición, clasificación y premios

- El catálogo abre la ficha haciendo clic en cualquier punto de la tarjeta. En escritorio, el cursor o el foco de teclado muestran formato, equipos, check-ins y convocados. En pantallas táctiles se muestran cifras en el pie y un toque abre el torneo.
- Cada edición reúne plazas, fechas, equipos, cuadro, estadísticas y patrocinios propios. El trofeo facetado usa el nombre y el identificador de edición. Órbita incorpora un anillo, Umbral un arco y Horizonte un sol. Se puede girar en la landing. La ficha del club campeón muestra la misma pieza.
- Los torneos de eliminación simple admiten cuadros de hasta 128 plazas. Los ejemplos semanales de cuatro equipos incluyen GSL y liga de grupos. La publicación de cuadro, los descansos, el avance del ganador y las correcciones pasan por el motor de competición. El formato suizo y la doble eliminación general siguen pendientes.
- En la clasificación se puede elegir temporada, publicación y etapa. Una flecha cuenta puestos reales frente a la referencia anterior. En Liga Horizonte, Melilla Titans pasa a primera con 160 puntos, KORVAX baja a segunda con 100 y Oxygen entra con 60. Se puede abrir cada fila y ver puntos y plantilla. Las ligas de grupos enlazan su tabla por jornadas.
- El ranking por juego cuenta series oficiales. Para los jugadores usa la alineación confirmada y, en el histórico sin alineaciones, los titulares de la inscripción. Las estadísticas individuales detalladas dependen de los datos registrados en el acta o disponibles mediante la integración.
- Organización y creadores verificados publican premios para primero, segundo y tercero. Pueden editarlos antes de la primera inscripción. La copa de campeón sigue disponible en cualquier edición sin dotación material.

[Consultar Liga Horizonte](http://127.0.0.1:3001/valorant/clasificacion) · [Premios de Copa Umbral](http://127.0.0.1:3001/valorant/torneos/umbral-jornada) · [Ver clasificación](ux-fase1/clasificacion.webp)

## Kekos y recompensas

Cada serie oficial disputada suma dos Kekos y cada torneo distinto aporta otros cinco. Se calcula el derecho a puntos desde los encuentros oficiales. Los descansos y las incomparecencias registradas por el control de asistencia quedan fuera. Un jugador conserva su saldo al cambiar de equipo. Los clubes disponen de otro saldo compartido por sus capitanías. Hay insignias por superar diez series, superar diez torneos, competir en dos juegos y superar un año. El directorio de clubes reconoce antigüedad y participación.

El catálogo de ejemplo tiene fondos digitales, una camiseta y una sesión de análisis. Los canjes consumen saldo y existencias en la misma transacción. ADMIN entrega o cancela. Al cancelar vuelven la unidad y el saldo. Si se retira un artículo, sus solicitudes anteriores conservan el coste. El stock de demostración representa una simulación.

Para una primera temporada usaría artículos aportados por los clubes y sesiones con entrenadores. Las tarjetas de Steam o VALORANT pueden entrar como artículos con denominación, región y unidades confirmadas. El catálogo admite su gestión y la entrega manual de un código privado. No se han comprado códigos ni configurado pagos, sorteos o una conversión a dinero. [Steam Gift Cards](https://store.steampowered.com/digitalgiftcards/) · [Tarjetas de prepago de VALORANT](https://support-valorant.riotgames.com/hc/en-us/articles/360049090894-Prepaid-Gift-Cards)

## Sala de CS2 y asistencia

En la sala se identifican los dos equipos y el turno. Empieza el que aparece arriba o a la izquierda del cuadro. En un BO3 se descartan dos mapas, se elige uno por equipo y se descartan otros dos. El restante es el decisivo. Cada elección actualiza los controles de ambas sesiones y genera aviso a la siguiente capitanía. El servidor comprueba el rol, el turno, el mapa disponible y la versión de la sala.

En el ensayo real de navegador, KORVAX vetó Ancient y Melilla vetó Anubis. KORVAX eligió Dust II y Melilla eligió Inferno. Tras los vetos de Mirage y Nuke, quedó Overpass. La copia de ensayo permitió conservar los siete mapas sin tocar en la sala principal de demostración.

![Turno de Melilla tras el veto de KORVAX](ux-fase1/melilla.webp)

Con un dedicado configurado, el agente reclama una serie a la hora acordada cuando ya hay mapas y dos alineaciones con Steam verificado. MatchZy carga el orden decidido en la web. El contador de quince minutos comienza cuando el agente observa la partida correcta. La sala privada muestra dirección, mapa, última lectura, alias y asistencia por equipo. Los asistentes se deduplican y se excluyen espectadores y bots.

| Lectura al cierre | Decisión |
| --- | --- |
| 5 de 5 en ambos equipos | El encuentro pasa a estar en juego. |
| 5 de 5 frente a un quinteto incompleto, con señal fiable | Incomparecencia del incompleto. El acta registra el motivo y el cuadro recibe un único ganador. |
| Ambos incompletos o telemetría interrumpida | Se abre revisión para arbitraje. Una persona puede reabrir la ventana de acceso. |

La demo anuncia una **IP simulada**. La integración compila contra CounterStrikeSharp y se ha probado la reserva, la configuración MatchZy, la identificación de equipos, las lecturas, la caducidad y el avance en base de datos. Queda pendiente la validación sobre un dedicado con diez clientes de Steam reales. El adaptador actual gestiona una dirección configurada por instalación.

[Entrar en Arena de Vetos como KORVAX](http://127.0.0.1:3001/entrar?perfil=capitan&next=/cuenta/partidos/114) · [Consultar la sala con servidor simulado](http://127.0.0.1:3001/entrar?perfil=capitan&next=/cuenta/partidos/101) · [Integración del dedicado](../integrations/cs2/README.md)

## Clubes, noticias, fans y marcas

La ficha del club reúne identidad, trayectoria, juegos, rosters, logros, actividad competitiva, palmarés, estadísticas y mapas cuando hay datos, redes, contenido, marcas y convocatorias. Alguien puede solicitar una vacante concreta o presentar una candidatura espontánea. La capitanía lee el mensaje en su bandeja y puede responder por correo. El worker entrega los avisos externos cuando se configura Resend. La demo local conserva los mensajes en la bandeja.

Noticias filtra por juego y sección editorial. Las vacantes públicas proceden del anuncio activo de cada club, de modo que desaparecen del tablón al cerrarse. Los partners disponen de categorías principal, tecnológica, institucional y colaboradora. Las fichas de marcas activas admiten enlace externo patrocinado y una propuesta de patrocinio llega a organización. Las campañas restringidas conservan el ámbito por juego y están excluidas del directorio general. SOCIALPRO figura como agencia de intermediación entre marcas de gaming y creadores.

El creador dispone de tres accesos directos para retos de fans, organización de copa y gestión de ediciones. En el reto 1v1, una reserva por correo ordena los turnos. Liberar una plaza asciende automáticamente al siguiente fan. Es una cola de participación para el directo. La partida individual se juega y se modera en el canal. Los 5v5 usan las cuentas, actas y cuadros del circuito. El media kit y las emisiones oficiales enlazan desde la web.

[Convocatorias](http://127.0.0.1:3001/noticias?seccion=convocatorias) · [Creadores](http://127.0.0.1:3001/creadores#comunidad) · [Partners](http://127.0.0.1:3001/partners) · [Guía de acceso](http://127.0.0.1:3001/sobre-nosotros)

## Soporte y operativa

Agente KEKO tiene una entrada con su nombre, un retrato mayor y movimiento que respeta la preferencia de movimiento reducido. Busca en respuestas publicadas y dirige a su fuente. La respuesta permite indicar si resolvió la consulta. Una incidencia de acceso, un conflicto o un error pasan a soporte. En un expediente se conservan la conversación y la referencia de partido. Organización puede activar el sonido en el navegador, recibir la alerta en la Home, responder y cerrar. La apertura de un expediente genera una asignación de trabajo, sin garantizar atención humana inmediata.

La revisión desde ADMIN permite distinguir qué se puede resolver automáticamente y qué requiere juicio. Los turnos de veto, ascensos de lista de espera, duplicados de candidatura y stock se resuelven mediante reglas. La verificación de autoría del canal, la admisión de clubes, los conflictos de marcador, la entrega del material y los casos ambiguos de asistencia quedan en manos de organización. El directorio, el reglamento, las noticias y las fichas públicas están preparados para metadatos y sitemap. La indexación del dominio público requiere configurar su URL canónica.

## Auditoría UX y evidencia

| Comprobación | Resultado observable |
| --- | --- |
| Escala de escritorio | Se corrigió el estiramiento de las tarjetas y el recorte excesivo de la foto. A 1440 y 1920 px la composición conserva las mismas medidas. |
| Orientación al entrar en un juego | Torneos aparece primero. General recupera el resumen, y la clasificación conserva el contexto de temporada y etapa. |
| Navegación y estado | La tarjeta entera lleva a la ficha. El teclado y el toque tienen alternativas al hover. Un mapa vetado conserva su nombre, equipo y estado en texto. |
| Jerarquía visual | El carbón y el verde de acción vuelven a ser la base. La identidad de cada juego queda en sus elementos propios. Las variaciones del ranking tienen signo y flecha. |
| Competición en dos sesiones | El rival vio automáticamente los seis cambios. En cada turno solo la capitanía correspondiente tenía mapas habilitados. |
| Vacantes y retos | Se comprobó publicar, solicitar, recibir y cerrar. En un reto de dos plazas la tercera persona avanzó al liberarse la primera. El visitante vio alias y turnos, y el organizador tuvo acceso a los correos. |
| Atención y seguridad de roles | Se probaron el reporte con Oxygen, la alerta con señal de audio medida en el navegador, la respuesta de organización y el cierre. Se recorrieron 22 destinos de ADMIN. |
| Responsive | 45 comprobaciones de nueve páginas a 320, 390, 768, 1280 y 1920 px sin desbordamiento horizontal del documento. El cuadro conserva su navegación interna. La matriz adicional recorrió ocho tamaños, incluido móvil apaisado. |

Se ejecutaron **45 pruebas de lógica e integración**, **20 recorridos E2E**, una pasada de **183 visitas a 19 ediciones** y otra de **41 visitas de comunidad y organización**. Se verificó el giro del trofeo, el paso al torneo al pulsar una esquina de la tarjeta, la compilación de producción y la compilación Release del agente .NET. Los escenarios de audio miden la señal generada tras habilitar el sonido. La audibilidad física depende del dispositivo. Las pruebas de navegador se realizaron en Chromium. Safari/iOS y Firefox siguen pendientes de prueba en dispositivos reales.

### Fricciones que permanecen

| Situación | Impacto para quien participa | Prioridad |
| --- | --- | --- |
| Falta vincular Steam a uno de los diez titulares | El servidor de producción espera la alineación elegible. La sala identifica los alias pendientes y enlaza a la vinculación de Steam. Cada titular debe completar personalmente la identificación en Steam. | Corregida en la sala, pendiente la prueba en el dedicado |
| Un fan quiere liberar su turno desde el móvil | Actualmente lo gestiona el creador. Un enlace privado de cancelación en el correo reduciría las consultas y los turnos vacíos. | Media al aumentar el volumen de retos |
| Una misma persona descubre por primera vez las copas 5v5 y los retos 1v1 | Los dos formatos comparten la página de creadores y la solicitud se alarga en móvil. Conviene observar si los visitantes identifican el flujo correcto en su primer intento. | Media para el primer piloto con creadores |
| Una persona depende del lector de pantalla o usa Safari móvil | Se probaron nombres accesibles, foco y navegación por teclado en Chromium. Falta observar el recorrido completo con VoiceOver y dispositivos iOS reales. | Media antes de apertura pública |

Los resultados de asistencia, el catálogo y los logos de ejemplo permiten evaluar la experiencia. La entrega física, la disponibilidad de códigos, la emisión en un canal externo y el servidor de juego requieren recursos reales de la organización. La sincronización y el correo externo requieren las credenciales del proveedor. El QA no midió conversión, latencia a escala de un torneo público ni posicionamiento en buscadores.

[Prompt por fases](prompt-premios-y-sala-cs2.md) · [Galería de la sala](ux-fase1/veto.webp) · [Veto cerrado](ux-fase1/serie.webp) · [Servidor simulado](ux-fase1/servidor.webp)

## Revisión del 22 de noviembre de 2026

| Encargo revisado | Resultado observado |
| --- | --- |
| Premios y trayectoria | El creador puede publicar premios por puesto. El trofeo de la edición tiene una geometría facetada giratoria que depende del nombre y del identificador. Las fichas muestran los títulos ganados. El directorio reconoce antigüedad y participación. |
| Sala CS2 | En dos sesiones sobre una copia de la demo, KORVAX y Melilla propusieron el mismo día y confirmaron cinco tras sustituir un titular por J6. Cada capitanía vio su propia selección y la alineación rival. El original quedó disponible para repetir la experiencia. Los bandos del mapa no se asignan a partir de la ilustración. |
| Home y experiencia móvil | Se volvió a recorrer la portada, el listado de torneos, el resumen, la clasificación y la sala a tamaños entre 320 y 1920 px. El ancho del documento quedó dentro del viewport en los recorridos probados. La validación específica anterior del servidor dedicado con diez clientes reales sigue pendiente. |
| Kekocoins | +1 por el primer acceso personal del día de Madrid, +2 por serie oficial jugada, +5 por la primera de la edición, +3 por victoria y +15 por ganar la final de una edición cerrada. Club y jugadores mantienen saldos separados. Los canjes reservan stock y su cancelación devuelve saldo y unidad. Dos solicitudes simultáneas de visita generaron un abono. |
| Experiencia de ayuda | KEKO abre la ayuda tras 60 segundos de inactividad en la pestaña visible. La escritura, los controles con foco y la sesión de organización conservan su espacio. Se comprobó que el cierre se recuerda al navegar en la misma pestaña. |
| Distribución y SEO | El menú enlaza al catálogo. Los clubes y el directorio enlazan a las fichas de creadores. El mapa del sitio incluye las fichas públicas y omite el duplicado de la portada de cada juego. La demo bloquea la indexación. Los patrocinadores identifican sus enlaces comerciales. No se han medido dominios de referencia ni tráfico orgánico. |

### Puntos, recompensas y catálogo

La referencia de SocialPro ayudó a separar misiones, saldo y catálogo. En FASE1 cada canje tiene un coste conocido y requiere existencias. Una jugadora que dispute por primera vez un torneo, gane una semifinal y pierda la final suma 12 puntos competitivos. Si también gana la final, suma 30. Organización fija costes y unidades a partir del presupuesto disponible. Las tarjetas Steam de 5, 10 y 20 euros y los diseños de camisetas son artículos de la demo. La entrega de productos y códigos requiere inventario real y condiciones de entrega. [Referencia de diseño](https://socialpro.es/sorteos/imantado)

### Privacidad y atribución

La sesión dura 14 días, la validación del retorno de Steam o Riot dura 10 minutos y la cookie de valoración de KEKO se crea al votar y dura 90 días. La marca de saludo de KEKO es de sesión de pestaña. Las políticas se enlazan desde el pie y se añadió información en el alta, candidaturas, creadores y contacto comercial. Faltan la identificación jurídica, un correo operativo para derechos, validar las bases jurídicas por finalidad, proveedores y transferencias, plazos de conservación y el tratamiento aplicable a menores antes de recoger datos reales. [RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj) · [LSSI](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758) · [Guía de cookies de la AEPD](https://www.aepd.es/guias/guia-cookies.pdf)

Las fichas de JamesCrasher, XGonnn_ y LaNaicita enlazan los canales publicados por Melilla Titans. Los miembros adultos con canal aprobado y una afiliación vigente tienen una ficha automática. En la demo se abrió también la ficha automática de OXY_Bruma desde el directorio. Una visita anónima a ocho rutas públicas terminó sin cookies de FASE1 ni peticiones a dominios externos antes de interactuar con servicios opcionales. La presencia en el directorio editorial no concede permisos de organizador. No se publicó una atribución nominal externa sin confirmar para Oxygen ni KORVAX. Los enlaces entrantes existen cuando publica la otra parte. Se pueden contrastar en Search Console al verificar el dominio. [Directorio de Melilla Titans](https://melillatitans.com/) · [Criterio de Google para enlaces comerciales](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links)

[Quintetos de KORVAX y Melilla](ux-fase1/convocatoria.webp) · [Calendario de votación](ux-fase1/semana.webp) · [Catálogo de la demo](ux-fase1/premios-kekocoins.webp)

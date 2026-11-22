# FASE1 · Decisión de lanzamiento
22 de noviembre de 2026 · Revisión del producto local y su repositorio

**Recomiendo un ensayo con cuatro clubes invitados y organización presente. La inscripción pública y un torneo comercial de 64 equipos deben esperar.** El recorrido competitivo termina con un campeón, un acta y un trofeo verificables. El riesgo principal está en quién atiende incidencias, recupera el servicio y entrega lo prometido cuando participan personas reales.

## Qué puede probar hoy un usuario

| Quién | Recorrido comprobado | Qué falta para la apertura |
| --- | --- | --- |
| Visitante | Descubre el circuito por juego, abre un cuadro, consulta el resultado y la clasificación. Recompensas muestra artículos y condiciones de puntos. | Identificar una primera edición real con plazas, hora local, premio disponible, plazo de check-in y contacto de guardia. |
| Capitanía | Registra su club, espera admisión, invita jugadores, inscribe cinco titulares, hace check-in, entra a la sala, habla con el rival y confirma el resultado. | Ensayar con capitanías nuevas sin acompañamiento. Medir en qué paso abandonan, el tiempo hasta el quinto jugador y las ausencias en check-in. |
| Organización | Abre inscripciones desde ADMIN, cierra listas, publica el cuadro, resuelve incidencias, oficializa y publica la clasificación de la temporada. En grupos y GSL el formulario fija cuatro plazas. | Asignar una persona de guardia y suplente. Ensayar recuperación de cuenta, caída de servidor y aplazamiento. Los campos de fecha de ADMIN indican UTC. |
| Marca, candidato o colaborador | Ocho fichas de ejemplo en Partners explican la contribución. Un único contacto distingue patrocinio, consulta, feedback y trabajo. Organización ve el motivo y puede marcarlo atendido. | Acordar responsable y plazo de primera respuesta. Las solicitudes se guardan en ADMIN. La respuesta por correo la gestiona una persona. |

La prueba de navegador creó un Open de VALORANT desde cero con cuatro clubes y veinte jugadores. Tres capitanías hicieron check-in. Una ausencia dejó un pase de ronda. Se comprobaron el chat entre rivales, una reclamación, la final confirmada, el cierre público y el trofeo. Se reutilizó el panel normal, con datos ficticios y cuentas de prueba. [Cuadro de la edición cerrada en local](http://127.0.0.1:3335/valorant/torneos/open-d54c3c-94fbc775?vista=cuadro).

## Marketing de esports y experiencia

La propuesta que mejor explica FASE1 a un club es **competir con su plantilla, tener un rival asignado y conservar un historial oficial**. Para un creador el beneficio es organizar una copa con su comunidad y contar con arbitraje. Para una marca es asociarse a una edición o a una activación concreta. Cada audiencia necesita su propio destino desde el menú o la landing.

- **Patrocinadores.** SOCIALPRO aparece como intermediaria entre marcas y creadores. ClipHub ocupa tecnología y Ayuntamiento de Melilla, instituciones. Se corrigió la asignación por categoría. Las ocho fichas de demostración incluyen gráfica y aplicación concreta. Antes de publicar, retirar ejemplos, confirmar permisos de logo, vigencia, juegos y contraprestación de cada acuerdo. Para vender el primer patrocinio prepararía una ficha de edición con calendario de emisión, emplazamientos, entregables y estadísticas posteriores. Los datos previstos y los realizados deben identificarse.
- **Recompensas.** El menú y la portada del catálogo dicen Recompensas. La unidad de saldo sigue visible al ganar o canjear puntos. Comunicar existencias, coste, quién envía el premio y plazo de entrega antes del canje. Reservar presupuesto y stock antes de anunciar tarjetas o camisetas.
- **Diseño.** Se sustituyó la cuadrícula con categorías vacías por una galería de dos identidades por categoría en la demo. Se comprobaron portada, partners, recompensas, contacto, trabajo, privacidad, torneos, club y creadores a 320, 390, 768, 1280 y 1920 px. Las 45 combinaciones pasaron sin desbordamiento horizontal de la página ni excepciones de JavaScript. Quedan por medir lectura con tecnologías de asistencia, contraste por estado, interacción táctil real y rendimiento en red móvil. [Escritorio](ux-fase1/partners-1280.webp) · [Móvil](ux-fase1/partners-390.webp).
- **Métricas para el primer Open.** Contar clubes que empiezan la solicitud, son admitidos, reúnen cinco jugadores, se inscriben y hacen check-in. Medir mediana de primera respuesta y tickets por partido. Para marcas, entregar impresiones observadas, clics y emisiones realizadas con periodo y método. La prueba local no ofrece métricas de audiencia comercial.

## Qué ocurre con 64 equipos

Se probaron tres Opens de eliminación directa mediante los servicios de competición contra PostgreSQL, uno por juego. En cada Open dos clubes compitieron por la última plaza. Entró uno, el otro recibió aforo completo. Confirmaron 64 equipos y se oficializaron **63 encuentros en seis rondas** (32, 16, 8, 4, 2 y 1). Los tres terminaron con estado finalizado. En total se comprobaron **189 resultados**. Cinco por equipo son 320 titulares por edición. Con dos suplentes serían hasta 448 jugadores convocados en esa edición.

| Pregunta | Resultado operativo |
| --- | --- |
| ¿Se puede hacer un GSL o grupo único de 64? | La implementación semanal actual está diseñada para cuatro clubes y final. ADMIN aplica esa capacidad al crear y editar. Para 16 grupos de cuatro falta un motor de grupos múltiples y clasificación cruzada. |
| ¿Pueden arrancar los 32 cruces de CS2 al mismo tiempo? | La integración configura una dirección de servidor. Para 32 cruces simultáneos hacen falta 32 instancias de partido, asignación exclusiva, comprobación de disponibilidad y liberación. Para el piloto se pueden escalonar encuentros. |
| ¿Resistiría un pico de 960 jugadores y espectadores? | Esta prueba validó las reglas y una carrera por la última plaza. Falta carga de navegador/API/BD. Ensayar en preproducción la apertura de check-in, votación de mapa, salas con consulta periódica de chat y subida de capturas. Registrar errores, latencia p95, conexiones de BD y retraso de trabajos. |
| ¿Qué ocurre con el horario? | Una ronda con 32 mejores-de-tres puede exceder cualquier ventana estimada. Publicar franjas escalonadas y responsable de aplazamientos. Antes de aplicar incomparecencias reales, ensayar con diez SteamID vinculados, pérdida de telemetría y caída del host. |

Los tres cuadros quedaron disponibles en local. En cada uno comprobé los 63 cruces y las seis rondas en el visor de navegador a 390 y 1280 px. En los seis casos el documento mantuvo el ancho de pantalla. [VALORANT](http://127.0.0.1:3336/valorant/torneos/open-de-aforo-val-714e557f?vista=cuadro) · [League of Legends](http://127.0.0.1:3336/league-of-legends/torneos/open-de-aforo-lol-87a69a8a?vista=cuadro) · [CS2](http://127.0.0.1:3336/counter-strike-2/torneos/open-de-aforo-cs2-3c075d48?vista=cuadro).

## SEO y captación

Las fichas públicas de circuitos, torneos y clubes son los destinos para búsquedas específicas. El sitemap selecciona torneos publicados, clubes admitidos y noticias visibles. Tanto la demo general como la de creadores restringen el rastreo aunque haya un origen HTTPS configurado. Para el lanzamiento debe usarse una base independiente, sin cuentas de demostración. Las siete páginas visitadas llevaban noindex y robots.txt denegaba el rastreo. La dirección anterior del catálogo redirige con 308 a /recompensas. El código genera canonical y Open Graph cuando hay un SITE_ORIGIN HTTPS público. La imagen social genérica sirve de respaldo. Preparar una portada propia por torneo destacado y un título que identifique juego, edición y temporada.

Al estrenar el dominio definitivo, verificar portada, torneo abierto/cerrado, club y noticia con la herramienta de inspección de Search Console. Enviar el sitemap y comprobar la URL canónica que elige Google. Mantener las pruebas y datos de ejemplo fuera de ese dominio. No hay datos de posiciones o conversiones orgánicas del lanzamiento.

La página de Partners enlaza al patrocinador con rel=sponsored. Un enlace en FASE1 hacia un club no genera un enlace entrante. El media kit puede ofrecer a los clubes y creadores una URL estable de su ficha y otra de su torneo para que decidan enlazarlas en su calendario o crónica. Comprobar los enlaces recibidos cuando existan. [Google Search Central](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links).

## Privacidad, seguridad y arquitectura

**Antes de recoger datos de público real**, Mesa de Clubes debe completar denominación, NIF, domicilio, registro cuando corresponda y buzón atendido. Concretar finalidad, base y conservación para solicitudes de trabajo, invitaciones, actas, chat, capturas y envíos de premios. Identificar proveedores/destinos, formalizar encargos cuando proceda y probar supresión y ejercicio de derechos. Asignar responsable a las solicitudes de menores y permisos de imagen. Revisar condiciones de canje y normas de marca/editor por juego antes de promocionar un premio. La sección legal de la demo aún indica campos pendientes. [RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj) · [LSSI](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758) · [AEPD sobre selección y empleo](https://www.aepd.es/guias/la-proteccion-de-datos-en-las-relaciones-laborales.pdf).

En una visita nueva a siete páginas públicas no hubo cookies ni peticiones a otros orígenes. Cuenta, vinculación y valoración de KEKO tienen almacenamiento específico explicado en Cookies. Rehacer el inventario si entran píxeles de patrocinio, analítica o reproductores externos y comprobar activación, rechazo y retirada cuando proceda. [Guía de cookies de la AEPD](https://www.aepd.es/guias/guia-cookies.pdf).

| Capa | Comprobación o cambio | Siguiente control |
| --- | --- | --- |
| Accesos | Hash de contraseña con scrypt asíncrono, entradas acotadas, ventana compartida en BD de 12 intentos por cuenta y 10 minutos. Pruebas de caducidad y acceso. Las pruebas de permisos excluyen a jugadores del panel y limitan acciones del staff. | Añadir protección de volumen en el perímetro, recuperación verificada y segundo factor para organización. Probar el desbloqueo asistido. |
| Navegador y datos privados | Cabeceras contra interpretación de tipos, encuadre ajeno y objetos incrustados. Los adjuntos de acta comprueban acceso a la sala. La sonda pública entrega estado, las métricas de incidencias y cola requieren sesión de admin en /api/health?ready&details. | Completar y observar CSP de scripts y conexiones, comprobar HTTPS, retención de adjuntos, rotación de secretos y acceso mínimo a copias. |
| Dependencias | Se corrigió el aviso de uuid en la dependencia de brackets-manager. La auditoría final de producción devolvió cero avisos conocidos en 135 dependencias. El visor y el acceso a chat/acta siguieron pasando por navegador. | Repetir en CI, revisar recursos precompilados, imagen del sistema y complementos del servidor por separado. |
| Backend | Next.js lleva interfaz y acciones. Los servicios de competición mantienen estados en PostgreSQL con transacciones. El worker separado gestiona colas y tareas. PGlite facilita la demo local. | Vigilar worker y colas por separado. Dar identificador único a cada entrega externa y ensayar reintentos. Asegurar credenciales y redes de BD antes de desplegar, con copias cifradas y restauración medida. |
| Mantenimiento | Las migraciones versionan consultas de contacto y control de acceso. Hay pruebas de servicio y de navegador. competition.ts concentra varias responsabilidades y el panel de torneos carga las inscripciones para contarlas en memoria. | Extraer por comportamiento cuando cambien reglas (inscripción, cuadro, resultados), conservando transacciones y pruebas. Para varias temporadas, agregar conteos en SQL y paginar ADMIN. Evitar una reescritura general. |

## Agente KEKO y automatización

KEKO usa respuestas aprobadas y deriva las incidencias a soporte. Se añadieron consultas de puntos, canje, sugerencias y colaboración. La nueva batería cubre cuatro preguntas resueltas y cuatro que deben derivarse. Son ejemplos controlados. Para medir resolución real, cruzar «me ayudó» con apertura del mismo ticket y reapertura, revisar falsos positivos y medir la espera hasta una persona. Antes de añadir un modelo, darle contexto permitido de juego, fase y rol, enlaces a la regla vigente y una salida explícita si la respuesta falta. Las decisiones de sanción, disputa o entrega deben seguir teniendo responsable identificable.

| Herramienta abierta | Aplicación concreta | Prioridad |
| --- | --- | --- |
| [pg-boss](https://github.com/timgit/pg-boss) | Ya programa publicación, inicios, directos, parches y correo de clubes. Añadir reintentos trazables, alerta de cola atrasada y prueba de entrega duplicada. | Piloto |
| [MatchZy](https://github.com/shobhit-pathak/MatchZy) | Ensayar la integración existente de CS2 en un dedicado real con dos plantillas, veto y retorno del resultado. | Antes del primer CS2 real |
| [pgBackRest](https://github.com/pgbackrest/pgbackrest) y [Uptime Kuma](https://github.com/louislam/uptime-kuma) | Copias/restauración de PostgreSQL, sonda externa de disponibilidad y aviso de guardia. Comprobar la recepción humana del aviso y restaurar en una base distinta. | Antes de abrir |
| [Grafana k6](https://github.com/grafana/k6) | Reproducir ráfagas de check-in y consultas de salas en un entorno propio de preproducción. | Antes de anunciar 64 |
| [Chatwoot](https://developers.chatwoot.com/self-hosted) | Valorar cuando existan varios agentes o canales. En el piloto mantener el ticket del partido como expediente único y medir tiempos. | Tras medir demanda |

## Coste operativo sin web ni dominio

Presupuesto orientativo para **un evento al mes**, en euros salvo indicación. Las horas y reservas son hipótesis de planificación y deben sustituirse por los costes reales del equipo. Las cifras incluyen el valor del trabajo aunque lo asuman socios. No incluyen IVA, cotizaciones adicionales, licencias específicas, asesoramiento inicial extraordinario ni captación pagada. Los patrocinios solo reducirían el desembolso al confirmarse.

| Concepto | Piloto pequeño | Open de 64 clubes |
| --- | ---: | ---: |
| Arbitraje y soporte | 2 personas × 8 h × 20 € = 320 € | 4 × 12 h × 20 € = 960 € |
| Realización y contenido | 4 h × 25 € = 100 € | 12 h × 25 € = 300 € |
| Premios y canjes | 100 € | 350 € |
| Preparación y envíos | 4 × 7 € = 28 € | 10 × 7 € = 70 € |
| Dedicados de juego si es CS2 | Una instancia, 8–20 € | Cuatro por franjas, 32–80 € |
| Reserva de gestoría, seguros y legal | 100–250 € | 100–250 € |
| **Total estimado** | **656–818 €** | **1.812–2.010 €** |

La partida CS2 toma como referencia un proveedor español que anuncia 5v5 con plugins desde 7,99 €/mes antes de IVA. Confirmar capacidad real y compatibilidad. El escenario con cuatro servidores presupone un asignador o planificación operativa que aún debe implantarse. Con un evento íntegro de LoL o VALORANT se puede retirar esa partida concreta. Un Open con cuatro servidores y varias rondas puede ocupar varios días, con más horas de guardia. [Referencia de servidor CS2](https://hostealo.es/gaming-servers/servidores-cs2).

Añadir correo según volumen. Resend anuncia hasta 3.000 mensajes al mes y 100 al día en el plan gratuito, frente a un plan Pro desde 20 USD/mes. Un hipotético aviso individual a los 320 titulares el mismo día agotaría la cuota diaria gratuita. Como referencia optativa para copias o capturas, 100 GB-mes en R2 Standard cuestan aproximadamente 1,35 USD de almacenamiento tras los 10 GB gratuitos, más operaciones facturables. [Resend](https://resend.com/pricing) · [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/).

## Decisión de apertura

1. **Ensayo cerrado con identidades ficticias — disponible.** 56 pruebas de lógica/integración, 22 recorridos de navegador, compilación y comprobación de tipos correctas. Las pruebas de escritorio y móvil cubren las nueve rutas indicadas. Se verificó el estado final del Open desde un navegador anónimo.
2. **Piloto con clubes reales — condicionado.** Organización completa los datos legales y condiciones, aprueba creatividades y premios, valida protección de cuentas, restaura una copia y hace el simulacro con el personal de guardia. Competición invita a cuatro capitanías y observa el recorrido sin guiarlas.
3. **Apertura general — pendiente de evidencia operativa.** Publicar el calendario y el canal de incidencias después de un piloto cerrado sin bloqueos de inscripción o resultado. Para abrir 64 plazas exigir además un ensayo de carga, disponibilidad de árbitros y, en CS2, capacidad de juego por franja. La conclusión se refiere a la versión local probada.

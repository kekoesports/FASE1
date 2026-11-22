# Auditoría de experiencia de usuario de FASE1

22 de noviembre de 2026 · Copia limpia de GitHub `92e79ce` · Datos ficticios · Madrid

## Revisión de las correcciones en la copia limpia

La aplicación local de la rama `fix/qa-piloto` está disponible en el puerto 3417. La comparación incluye el control original, su sustitución y el motivo del cambio. Para revisar el caso más delicado, abre F16 y cambia entre la confirmación de ADMIN, los participantes, el club afectado y el árbitro. Las capturas proceden de sesiones reales con cuentas ficticias. [Galería local](http://127.0.0.1:3413/correcciones/) · [Aplicación](http://127.0.0.1:3417/) · [Estados y commits](hallazgos.csv)

De los 16 hallazgos originales, 14 se cerraron. En F04 ya constan en local la razón social y el domicilio de PLAYMAKER MEDIA LLC. Quedan por completar los datos fiscales y registrales aplicables y el buzón de derechos y F08 sigue por encima del objetivo de rendimiento móvil. Se corrigieron además dos hallazgos durante la ampliación del ensayo, F17 (ancho en patrocinadores) y F18 (captura privada en soporte).

### Normativa de Mesa de Clubes

El PDF original de seis páginas se publica en la normativa general y en la ficha de cada club. Una capitanía adulta autorizada introduce su nombre, confirma su contraseña y acepta el documento antes de una nueva inscripción. El justificante vincula club, representante, fecha, declaración y huella SHA-256. La ficha pública enseña la fecha y el número del justificante. La copia íntegra queda disponible para la capitanía y ADMIN. La batería de lógica e integración pasó 68 pruebas, incluidas cuatro sobre firma, permisos, concurrencia, documento y convocatoria de CS2.

Las capturas proceden del mismo club ficticio antes y después de su aceptación. [Formulario de capitanía](correcciones/mesa/01-pendiente.png) · [Justificante disponible](correcciones/mesa/02-firmada.png) · [Ficha pública en móvil](correcciones/mesa/03-publica-movil.png) · [Logo original en Partners](correcciones/mesa/04-partner.png)

El documento distingue convivencia obligatoria, colaboración esperada y guía editorial voluntaria. Para una próxima versión conviene concretar el plazo «cada X meses» y precisar cuándo procede la expulsión inmediata y cómo se tramitan la audiencia y la revisión. El piloto conserva el PDF recibido.

La medición adicional de la portada con Lighthouse móvil registró un LCP de 3,95 s y 87/100 en rendimiento. F08 sigue abierto frente al objetivo de 2,5 s.

### Qué cambia para el piloto

- El club conserva su plaza hasta el cierre del check-in. El cierre excepcional exige rol ADMIN, motivo y confirmación. En una carrera entre cierre y check-in, el registro de auditoría coincide con el estado final. Un reintento del outbox genera un solo aviso por destinatario. Dos ediciones de prueba equivalentes permiten ver qué recibieron la capitanía afectada y el árbitro antes y después.
- Publicar un Open deja intacta la normativa del juego. La migración registró 33 reglamentos históricos reclasificados en la copia de ensayo. El torneo enlaza la general y muestra su anexo. Se aplicó el criterio de Organización comunicado por el promotor. Prevalece la normativa general. Organización estudia cada conflicto y puede modificar las bases o conceder una excepción expresa. Los textos deportivos completos quedan pendientes de recibir.
- Los cinco titulares y el límite de suplentes de la edición se usan en inscripción, congelación y consulta de las bases. La configuración inicial conserva los dos suplentes del piloto. Se probó también cinco más tres, incluido el rechazo del noveno jugador. Organización confirmó cinco titulares, hasta dos suplentes y un coach adicional en CS2. El coach se elige en la hoja del partido. El límite del circuito queda fijado para las nuevas ediciones.
- Se mantiene el alta de jugadores por invitación. Una capitanía que pierde la contraseña puede solicitar un enlace o acudir a soporte. Se verificaron el envío por el adaptador local, la caducidad de 30 minutos, el uso único y el cierre de la sesión anterior. Se probaron también la misma respuesta para correos conocidos y desconocidos y el acceso posterior con la nueva contraseña. La entrega externa requiere configurar el remitente, el proveedor y el origen HTTPS. Para distinguir las IP en producción debe configurarse la cabecera que sobrescribe el proxy de confianza. Cuando falta esa cabecera, el límite se aplica a un contador compartido, además del límite por correo.
- Privacidad y aviso legal admiten los datos del responsable. ADMIN identifica los campos pendientes y la cuenta enlaza el ejercicio de derechos. En una ficha ficticia de menor se buscó un nombre privado identificable y el correo en las respuestas públicas relevantes. La revisión incluyó el HTML recibido por el navegador y los endpoints públicos incluidos en la prueba. El control de acceso del adjunto se comprobó con una sesión de soporte y otra anónima.
- La navegación anónima por Home, privacidad, cookies y una ficha de torneo dejó la lista de cookies vacía. En esos recorridos tampoco hubo peticiones de red a dominios externos. La copia ensayada usa recursos locales y enlaces de salida; el informe no extiende este resultado a futuras integraciones publicitarias. Si se introducen cookies de medición no exentas, aceptar y rechazar deben ofrecerse con la misma facilidad. [Guía de la AEPD](https://www.aepd.es/guias/guia-cookies.pdf)
- Se identifica a FASE1 como organizador independiente en las bases y ediciones de los juegos de Riot. Organización debe revisar la licencia territorial, las marcas, los patrocinadores y los premios de la edición concreta antes de anunciarla. El aviso de la web por sí solo no acredita una licencia. [Portal de torneos de Riot](https://tod.riotgames.com/faq)

### Formatos y pruebas competitivas

La matriz ampliada da de alta ocho ediciones mediante ADMIN por dispositivo. Un adaptador de prueba inscribió los clubes y ejecutó los resultados con los servicios del producto en el PostgreSQL de ensayo. La clasificación publicada y el cuadro final se abrieron en el navegador. Un recorrido independiente jugó un torneo completo con sesiones de capitanes, jugadores, visitante y organización. Las observaciones de comprensión describen lo que ve el usuario. No se ha realizado un estudio de comprensión con personas.

| Formato y aforo | Se puede crear | Cuadro correcto | Clasificación correcta | Se entiende desde la web | Corrección retroactiva |
|---|---|---|---|---|---|
| Simple, 8 | Sí | 7 series, 0 pases libres | Sí | Rondas y final visibles | Reclamación y cambio de ganador antes del siguiente partido |
| Simple, 13 | Sí | 12 series, 3 pases libres | Sí | Los pases libres cubren el cuadro de 16 posiciones | Reclamación y cambio de ganador |
| Doble eliminación, 8 y 13 | No soportado · L | — | — | No figura en ADMIN | — |
| Liga todos contra todos, 8 y 13 | No soportado para esos tamaños · M | La variante de 4 sí genera 6 cruces y final | Probada con 4 | El formulario explica el límite de cuatro | Probada con 4 |
| Grupos con playoffs, 8 y 13 | No soportado con varios grupos · L | Un grupo de 4 con final funciona | Probada con 4 | Límite junto al selector | Probada con 4 |
| GSL, 8 y 13 | No soportado para esos tamaños · M | La variante de 4 genera 5 cruces de grupo y final | Probada con 4 | Límite junto al selector | Probada con 4 |
| Suizo, 8 y 13 | No soportado · L | — | — | No figura en ADMIN | — |
| Temporada por puntos | Sí, una edición de 8 y otra de 13 en la misma temporada | Ambas ediciones cerradas | Ocho clubes con dos jornadas; suma comprobada para cada club y líder publicado | La ficha enlaza la temporada | Recalculada tras la corrección de cada jornada |
| Escalera de retos, 8 y 13 | No soportado · L | — | — | No figura en ADMIN | — |
| CS2 BO1, BO3 y BO5 | Sí | Veto alterno de seis decisiones; 1, 3 y 5 mapas resultantes | Se contabilizan las series oficiales | Elecciones, descartes y mapa decisivo en la sala | Reclamación, corrección y cierre probados en las tres distancias |

Se cruzaron los tres tipos de serie con los dos aforos de eliminación simple. La matriz cerró 70 series por dispositivo, con reclamación y corrección en el ecuador de cada edición. Hubo un torneo de 8 y uno de 13 en BO1, BO3 y BO5. También se ejercitó BO3 en los dos formatos de 4. La estimación M implica ampliar el generador, la validación y pruebas de aforo. L incluye además nuevas reglas de emparejamiento o progresión, interfaz y tratamiento de correcciones. [Resultados en escritorio](correcciones/pruebas/formatos-escritorio.json) · [Resultados en móvil](correcciones/pruebas/formatos-movil.json)

### Soporte, arbitraje y permisos

Una capitanía abrió un ticket, adjuntó una captura y recibió la respuesta de Staff. Staff abrió la imagen, contestó y cerró el expediente. La petición anónima de esa imagen devolvió 404. Dos capitanías presentaron marcadores incompatibles al mismo tiempo. Arbitraje recibió la reclamación y firmó un único resultado. Una propuesta sin confirmar cumplió 15 minutos y generó un expediente urgente incluso al repetir el proceso automático. El marcador siguió pendiente. Para el *walkover* de CS2 se simularon nueve conexiones de los diez titulares durante quince minutos; el equipo incompleto perdió y la segunda lectura del mismo cierre conservó el resultado. La muestra reproduce el adaptador de presencia en local, sin servidor público de juego.

Un club ajeno al cruce recibió el rechazo del servicio al intentar entregar un marcador. Una cuenta de jugador fue redirigida desde ADMIN. Staff pudo trabajar en soporte, mientras que el cambio de roles y el cierre excepcional quedaron reservados. Los controles de sesión y permisos se probaron con datos de ensayo.

### Verificación local

Antes de integrar Mesa de Clubes, la batería incluía 64 pruebas de lógica e integración en una base desechable y 36 recorridos de Playwright repartidos entre Chromium de escritorio y WebKit con el perfil iPhone 13. La inspección por rol cubre 82 rutas o vistas en cada tamaño. En el barrido final no hubo desbordamientos horizontales ni infracciones detectadas por las reglas automáticas de axe ejecutadas. El escáner deja algunos contrastes sobre imágenes para inspección manual. [Cifras de verificación](correcciones/pruebas/resumen.json)

La galería permite 66 comparaciones con 110 capturas distintas; se comprobó la carga de cada pareja. Las capturas, los resultados por navegador y la matriz de formatos se guardan junto al informe. El piloto se verificó con emulación móvil; queda por medir la experiencia en redes y dispositivos físicos de los clubes.

Para repetir el ensayo se utiliza la base local específica de QA indicada en `.data/qa-fix.env`, una segunda base exclusiva de Vitest y el adaptador de correo local. Con el servidor de producción local y el proxy HTTPS móvil arrancados, `pnpm qa` ejecuta Playwright. `node --env-file=.data/qa-fix.env node_modules/vitest/vitest.mjs run` ejecuta las pruebas de integración. Los enlaces de recuperación llegan al buzón privado de pruebas. Las capturas públicas omiten esos enlaces.

Al abrir y cerrar KEKO inmediatamente después de entrar en la portada, una pasada aislada registró un máximo de 848 ms. Se repitió la misma acción alternando ambas compilaciones en un mismo navegador. La original registró 744, 16 y 16 ms; la corregida, 16, 16 y 16 ms. Se conserva la variabilidad observada y queda pendiente medir interacciones de usuarios reales. [Tiempos por interacción](correcciones/pruebas/interaccion-ayuda.json)

### Diseño y rendimiento

Se conservaron el menú, la composición, los colores de marca y la fotografía. Las diferencias visibles están en los textos y controles necesarios para completar una tarea, el estado del club tras el cierre, el aviso legal privado, el texto oscuro de dos botones lima y la pantalla de error en español. La imagen móvil y las ilustraciones de KEKO tienen versiones redimensionadas de los mismos originales. En el panel de patrocinadores, un nombre largo de torneo hacía que la página de 390 px midiera 413 px. Se limitó al espacio disponible el ancho del selector de ubicación. La baja de un miembro ya existía en **Gestionar plantilla**. Se añadió el canal para solicitar el relevo supervisado de capitanía. Una edición llena ofrece otras convocatorias; el piloto no gestiona una lista de espera automática.

Lighthouse 13.6.0 móvil, misma configuración de laboratorio. Portada inicial **4,74 s**. Las tres cargas posteriores fueron **3,86 / 3,85 / 3,89 s** de LCP, mediana **3,86 s**, mejora aproximada del **19 %**. La portada permanece abierta como F08 porque el objetivo es inferior a 2,5 s. La imagen crítica se descubre desde el HTML, pero los estilos, las fuentes y la ejecución inicial siguen compitiendo durante el primer render. La clasificación obtuvo 0,75 s, el perfil 2,63 s y la ficha del torneo 3,72 s en las cargas individuales. También se midió, en una compilación separada, incluir todos los estilos dentro del HTML. El documento creció hasta 109 kB transferidos y el LCP fue 4,23 s. Se conservó la carga de estilos de la versión del piloto. [Tres cargas de portada](correcciones/pruebas/portada-tres-cargas.json)

## Auditoría inicial, anterior a las correcciones

## Decisión para el piloto

**6,8/10. Recomiendo continuar con clubes invitados y organización de guardia. Aplazaría la apertura a personas reales hasta completar la información de privacidad y resolver cómo se protegen los plazos, las bases y el acceso de las capitanías.** La competición llega desde la admisión del club hasta el trofeo. Las mayores fricciones aparecen cuando alguien olvida una contraseña, busca la regla que le aplica o todavía tiene derecho a confirmar su asistencia.

La nota es una valoración editorial con cuatro dimensiones de igual peso: funcionamiento competitivo 8/10, incorporación y soporte 7/10, reglas y recuperación ante errores 5/10, experiencia móvil 7/10. Se redondea la media de 6,75. La investigación combina navegador, pruebas de dominio y lectura del código. No mide satisfacción declarada de jugadores.

| Prioridad | Lo que ocurrió en la prueba | Primer cambio que haría |
|---|---|---|
| F16 · Cierre anticipado | El 22 de noviembre una capitanía apareció como «No presentado» cuando su check-in vencía el 27. ADMIN había pulsado «Cerrar check-in y publicar cuadro». | Mostrar los clubes pendientes y el tiempo restante. Exigir un segundo paso con motivo si se adelanta el cierre. |
| F01 · Reglamento sustituido | Tras publicar un Open desde ADMIN, la pestaña Normativa de VALORANT enseñó las reglas particulares de ese Open como bases del juego. | Separar las bases vigentes del circuito y los anexos de cada edición. Probar dos torneos simultáneos. |
| F02 · Recuperación | Al fallar la contraseña, la capitanía puede reintentar pero carece de un recorrido para recuperar su cuenta. | Añadir recuperación mediante enlace temporal. Como medida inmediata, ofrecer contacto desde el error de acceso. |
| F03 · Tamaño de plantilla | Las bases de CS2 mostraban 5–8. La inscripción permite cinco titulares y hasta dos suplentes. | Publicar una única cifra procedente de la configuración de la edición. Identificar el rol del coach por separado. |
| F04 · Privacidad | La página de la copia limpia conserva campos del titular pendientes y carece de un buzón publicado. | Completar la información de la entidad y probar una solicitud de derechos antes de incorporar participantes reales. |

**Cinco mejoras rápidas para la siguiente revisión:** corregir el texto de plantillas, enlazar ayuda desde el error de acceso, identificar el reglamento con juego y edición, usar texto oscuro en el botón lima «Ver el cuadro» y mostrar la cuenta de equipos sin confirmar al lado del botón de cierre. Los cambios de ámbito de normativa, recuperación y cierre necesitan también validación en el servidor.

[Galería con las dos vistas](./index.html) · [16 hallazgos con pasos, gravedad y evidencia](./hallazgos.csv) · [Comparación con nueve plataformas](./competencia.md)

## Qué hicimos con cada rol

Lucía navegó sin cuenta. Marco representa a un jugador con cuenta de ensayo que está sin club activo. Para una incorporación nueva, el club solicita admisión y la capitanía invita a cada jugador por correo. Se abrió la invitación, se creó la cuenta con el correo destinatario y se probó una invitación revocada. El alta individual abierta contradiría el modelo de FASE1. Vega y la capitanía rival utilizaron sesiones separadas. Noa permitió contrastar el perfil público de una menor. Staff resolvió incidencias y ADMIN organizó la competición.

Los números de la segunda columna expresan acciones o hitos observados. Cuando un test entró directamente por URL o preparó los datos en el dominio, se indica. No equivalen a una estimación de todos los clics necesarios para un usuario nuevo.

| Recorrido | Trayecto comprobado | Resultado y fricción |
|---|---|---|
| 1. Primera visita | Portada → ficha destacada en **1 clic** en ambas vistas. También se llegó a una edición abierta en **2 clics**: VALORANT en el menú y su tarjeta de inscripción abierta. Se recorrieron calendario, normativa y clasificación. | La ficha reúne estado y siguiente acción. La portada depende del torneo destacado. Comprensión en cinco segundos pendiente de prueba con personas. |
| 2. Acceso | Acceso → activar invitación → formulario. Se probaron campos vacíos, clave corta, correo duplicado, credenciales incorrectas, cierre voluntario, invitación revocada y pérdida de sesión. | Validación visible. Una invitación corresponde a un destinatario y se consume una vez. Sin recuperación de contraseña (F02). Las vinculaciones de juego son posteriores al acceso. |
| 3. Perfil | Cuenta → conexiones → solicitud de verificación → revisión → ficha pública. | El identificador social se publica tras aprobación y se puede ocultar. Conservación de identidad al cambiar de club comprobada en el dominio. F15 afecta a correcciones ordinarias. |
| 4. Club y plantilla | Solicitud → aprobación → invitación → aceptación. En el ensayo principal se crearon cuatro capitanías y dieciséis jugadores invitados. | Un club en revisión no ocupa una plaza. Se puede revocar una invitación. Al intentar aceptar la invitación de otro club del mismo juego, la capitanía rival recibió «Ya perteneces a un club de este juego». El relevo de capitanía o la baja de un miembro aceptado carecen de una acción clara (F11). |
| 5. Inscripción | Ficha pública → «Inscribir mi equipo» → confirmación con cinco titulares. | Con Riot/X pendientes la web explica qué falta. El núcleo evita que dos clubes ocupen la última plaza. No hay espera al completarse el aforo (F13). |
| 6. Check-in | Se abrió el plazo, confirmaron tres de cuatro clubes y ADMIN publicó el cuadro. La prueba de dominio cubrió antes, en el límite, un milisegundo después y una retirada. | Los límites de confirmación del capitán funcionan. La acción de ADMIN puede convertir una falta de confirmación en ausencia antes del vencimiento (F16). |
| 7. Día del partido | Cuadro → partido → alineaciones y chat. Se contrastaron visitante, jugadores propios, rival y organización. | El visitante sigue el partido y los miembros autorizados conversan. Se conservó la separación entre chats cuando cambia un rival. CS2 se probó con telemetría de ensayo. |
| 8. Acta | Quinteto → iniciar partido → enviar marcador → subir captura de ensayo. Se probaron series BO1, BO3 y BO5 y marcadores incompatibles. | El rival ve el resultado pendiente. Un marcador imposible se rechaza. La evidencia corresponde a la web de ensayo. |
| 9. Confirmación y reclamación | Rival → validar o reclamar → resolución motivada → cuadro público. | Dos propuestas incompatibles pasan a arbitraje. Falta definir qué ocurre al vencer los quince minutos si el rival guarda silencio (F05). |
| 10. Soporte | Vega abre ticket → Staff responde → resuelve → Vega recibe la respuesta. | Flujo completo visto en ambas pantallas, con confirmación y posibilidad de reabrir. La captura del acta y el expediente de soporte son recorridos distintos. |
| 11. Cambios de cuenta | Cuenta → conexiones y perfil → privacidad y contacto. Se contrastó la plantilla congelada con el acta. | El usuario controla visibilidad de sus identificadores. El recorrido para corregir nick, cambiar correo o pedir supresión necesita señalización (F15). |
| 12. Trofeos | Final oficial → clasificación publicada → vitrina. Se abrió un perfil adulto y otro menor sin sesión. | La prueba de dominio corrigió una final y reasignó el premio sin duplicados. El perfil del menor restringe los datos públicos. El alta permite indicar minoría de edad. El formulario de aceptación para una cuenta existente enlaza la política. La base jurídica y un eventual consentimiento parental requieren evaluación según la finalidad y la edad. |
| 13. Arbitraje | Árbitro → reclamación → firma y publicación. Pruebas de retención y de corrección antes y después del siguiente cruce. | El cuadro avanza una vez. El árbitro gestiona resultados. La publicación de bases y la gestión de usuarios están reservadas. |
| 14. Organización | Torneo → cuadro → acta → clasificación final. Se probó también publicar noticia, ocultar/reactivar juego y añadir patrocinador. | Las tareas deportivas esenciales se completan en la web. La publicación diferida y la idempotencia se verificaron en el worker. Títulos genéricos dificultan trabajar en varias pestañas (F12). |

En la copia de ensayo quedó accesible una final de VALORANT resuelta 2–0. Se puede seguir desde el cruce hasta la ficha pública del club que ganó. [Cuadro en local](http://127.0.0.1:3411/valorant/torneos/open-b07429-2f55baea?vista=cuadro) · [Marcador y alineaciones](http://127.0.0.1:3411/partidos/205) · [Club campeón](http://127.0.0.1:3411/clubes/club-0-b07429-f6870be7)

## Formatos y capacidad

En cada tamaño, ADMIN creó la edición desde el formulario. Para los cuatro torneos de formato se inscribió y jugó mediante las mismas funciones de dominio de la aplicación y se comprobó en navegador el resultado público. El ensayo de capitanías usa además formularios, sesiones independientes y confirmación bilateral. No se simularon torneos para los formatos que el organizador no puede seleccionar.

| Formato | Participantes y marcador | Resultado |
|---|---|---|
| Eliminación directa | 8, BO1 | 7 series disputadas, 0 pases automáticos; campeón y cuadro final. |
| Eliminación directa | 13, BO5 | 12 series disputadas, 3 pases automáticos en un cuadro de 16. |
| GSL semanal + final | 4, BO3 | 6 series, incluidas la decisiva del grupo y la final. Para 8 o 13, el formulario fija las plazas en 4. |
| Liga semanal + final | 4, BO3 | 6 cruces de liga y una final. Orden por victorias, diferencia de mapas y siembra. Sin edición impar de 13 ni varios grupos en esta versión. |
| Doble eliminación | Sin selector | Falta cuadro de perdedores y decisión sobre reinicio de la final. Esfuerzo alto. |
| Suizo | Sin selector | Faltan emparejamientos sin repetición, corte y desempates. Esfuerzo alto. |
| Grupos múltiples y playoffs | Soporte parcial | Un solo grupo de cuatro más final. Varios grupos y cruces entre grupos requieren ampliar el generador. Esfuerzo medio-alto. |
| Ladder, gathers y tercer puesto opcional | Sin opción identificada | Requieren reglas de admisión y cierre distintas. Dejarlos fuera de la oferta del piloto. |

La regresión de aforo cerró tres Opens de 64 clubes, rechazó la plaza 65 y registró 189 resultados en el dominio. Es una prueba de integridad del cuadro. Una prueba de carga con cientos de espectadores y capitanías concurrentes sigue siendo necesaria para estimar infraestructura. Para una futura doble eliminación puede evaluarse el motor de cuadros con licencia MIT que documenta ese formato. [brackets-manager.js](https://github.com/Drarig29/brackets-manager.js)

## Experiencia transversal

**Regresión.** Pasaron 59 pruebas de dominio e integración y 22 pruebas de navegador de la suite base. La auditoría adicional completó, por lotes, 30 combinaciones de caso y dispositivo. El torneo completo se repitió por separado en ambos navegadores. Al coincidir varias ediciones, el test se ajustó para seleccionar la temporada que correspondía. También se repitió el cierre de sesión con la redirección del proxy HTTPS corregida. Algunas pruebas comprueban el mismo flujo en capas diferentes. [Resultados de regresión](./evidencias/regresion.json)

**Escritorio y móvil.** Chrome a 1440×900 y WebKit con iPhone 13 emulado a 390×844. 82 combinaciones de pantalla y rol por dispositivo, 164 en total. Ninguna tuvo desbordamiento horizontal del documento. El cuadro puede tener desplazamiento interno. En escritorio se llegó a clasificación desde la portada usando solo Tab y Enter, con foco visible. En móvil se repitió el camino mediante toque. También probamos Tab en WebKit móvil: en esa configuración la secuencia visitó botones y campos, pero no alcanzó el enlace del juego en 90 pulsaciones. Queda pendiente repetir con un teclado físico y los ajustes de acceso completo del dispositivo. Se comprobó el foco táctil y la preferencia de movimiento reducido. El escáner detectó discrepancias entre etiqueta y nombre accesible en 11 vistas de escritorio y 56 de móvil, y contraste insuficiente en cuatro de cada tamaño. Estos recuentos incluyen componentes repetidos. El análisis automático deja pendientes pruebas con lector de pantalla y uso real por voz. [Resultados escritorio](./evidencias/pantallas-escritorio.json) · [Resultados móvil](./evidencias/pantallas-movil.json)

**Rendimiento.** Una carga por ruta con Lighthouse móvil, compilación de producción y servidor local. La última columna es la duración máxima de dos interacciones sintéticas con ayuda. El INP de usuarios reales requiere datos de campo. [Mediciones completas](./evidencias/mediciones.json) · [Definición de las métricas](https://web.dev/articles/vitals)

| Página | Rendimiento /100 | LCP | CLS | TBT | Interacción de ensayo |
|---|---:|---:|---:|---:|---:|
| Portada | 83 | 4,74 s | 0,004 | 30 ms | 56 ms |
| Torneo | 87 | 3,99 s | 0 | 36 ms | 16 ms |
| Clasificación | 100 | 0,75 s | 0,004 | 14 ms | 40 ms |
| Perfil | 90 | 3,61 s | 0 | 26 ms | 16 ms |

**Estados y avisos.** El circuito vacío y una búsqueda de noticias sin coincidencias explicaron la ausencia de contenido. La ruta inexistente devolvió el 404 en español. Un servidor local aislado con la base de datos desconectada devolvió 500 en inglés (F10). Las pruebas verificaron la notificación web de resultado, el aviso único de check-in y el reintento del worker sin duplicados. Chrome permitió contar la activación del tono y el aviso tras el nuevo resultado. Sonido medido por Web Audio, sin escucha humana. Las entregas reales de SMTP, Discord y notificaciones del sistema operativo quedaron fuera del ensayo. [Estados](./evidencias/estados.json) · [Captura del fallo de servidor](./evidencias/caida.png)

**Permisos y privacidad.** Se comprobaron por las entradas normales la denegación de ADMIN a jugadores, las restricciones al personal, la ocultación del chat privado y de identificadores no publicados, y la revocación de invitaciones. La sesión usó cookie HttpOnly, Secure y SameSite=Lax. La página de cookies no creó cookies en la sesión anónima medida. WebKit necesitó HTTPS local para las sesiones en esta compilación. El proxy de ensayo conserva ese mismo origen al salir. No hubo intercambio con proveedores externos ni prueba de penetración. La identificación del responsable y el canal de derechos deben completarse para datos reales. Conviene confirmar con el organizador el texto aplicable a los torneos españoles de Riot antes de anunciarlos. [Derechos, AEPD](https://www.aepd.es/derechos-y-deberes/conoce-tus-derechos) · [Políticas del desarrollador de VALORANT](https://developer.riotgames.com/docs/valorant)

**SEO y enlaces compartidos.** En local se observaron idioma español, títulos públicos diferenciados, descripciones, robots con bloqueo, sitemap de demo y ausencia intencionada de canonical/OG públicos. La prueba de configuración pública comprueba las fichas indexables. La administración repite el título «Panel · FASE1». La imagen social compartida es genérica. Queda pendiente comprobar la URL pública definitiva en WhatsApp, X y Discord y medir indexación con el dominio real.

**Particularidades por juego.** CS2 ofrece veto propio y asignación de servidor a diez identidades. El ensayo verificó el forfeit y el tratamiento de telemetría perdida con el adaptador simulado. Quedan pendientes una sesión real de side select, GOTV y descarga de demo. En VALORANT verificamos la hoja de resultados y la vinculación Riot/X. No se identificó un veto equivalente al de CS2. En LoL no se identificó un flujo ejecutable de códigos de torneo. Los lobbies de los clientes oficiales requieren ensayo con los proveedores. La clasificación y los trofeos de temporada sí se verificaron en FASE1.

**Cobertura pendiente.** No se realizaron partidas en clientes de Riot o Valve, autenticación con una cuenta de juego real, escucha en altavoces de iPhone ni pruebas moderadas de comprensión con jugadores. No hay medida de INP en producción, prueba jurídica del consentimiento ni certificación de accesibilidad. El recorrido de la incidencia usa un marcador de prueba y una captura tomada de la sala. La experiencia con una liga de trece clubes no se pudo ejecutar porque el formulario solo admite cuatro.

## Repetir en una copia nueva

1. Instalar con `corepack pnpm@10.28.0 install --frozen-lockfile`. Preparar PostgreSQL local y una base **nueva** cuyo nombre cumpla `fase1_qa…_e2e`. Por ejemplo, usar `fase1_qa_piloto_e2e`. Configurar `.data/qa.env` según las variables de ejemplo del repositorio, con `DATABASE_URL`, administrador de demo, secreto de sesión de ensayo y `E2E_BASE_URL=http://127.0.0.1:3411`. Reservar una base distinta terminada en `_test` para Vitest, que reinicializa el esquema.
2. Ejecutar `node --env-file=.data/qa.env --import tsx scripts/seed-qa.ts`. Compilar con la configuración de ensayo y arrancar `node --env-file=.data/qa.env node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3411`.
3. Crear una clave y certificado **locales** en `.data/qa.key` y `.data/qa.crt` para 127.0.0.1. Ejecutar `node --env-file=.data/qa.env scripts/qa-https.mjs`. WebKit usa el puerto 3412. Playwright acepta el certificado local en la prueba. Preparar motores con `pnpm exec playwright install chromium webkit ffmpeg` o indicar `CHROME_PATH` para el Chrome instalado.
4. Ejecutar `pnpm qa`. Para repetir Lighthouse, guardar primero los informes JSON de Lighthouse móvil en `.data/lh-home.json`, `.data/lh-valorant-torneos-val-open-1.json`, `.data/lh-valorant-clasificacion.json` y `.data/lh-jugadores-noa7.json`. Se agregan los informes y los tiempos de interacción con `node --env-file=.data/qa.env e2e/qa/mediciones.mjs` con Chrome disponible. Las trazas locales de depuración pueden contener datos de sesión y se almacenan en la carpeta ignorada `.data`. La galería incluye exclusivamente evidencia seleccionada.
5. Servir **solo** `docs/qa` mediante `py -3 -m http.server 3413 --bind 127.0.0.1 --directory docs/qa`. La [galería local](http://127.0.0.1:3413/) permite alternar las dos vistas. Las páginas consultan el torneo generado en esa ejecución.

Los cambios de esta rama añaden instrumentación, datos de ensayo e informes. Los 16 hallazgos permanecen reproducibles en el producto auditado.

# Auditoría de experiencia de usuario de FASE1

22 de noviembre de 2026 · Copia limpia de GitHub `92e79ce` · Datos ficticios · Madrid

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

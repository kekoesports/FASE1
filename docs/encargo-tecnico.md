# Plataforma de competiciones GGTech · 2027

Prompt de desarrollo para Codex o Claude Code. Copia desde «Encargo» hasta «Fin del encargo» o entrega el archivo completo al agente con acceso al repositorio. Las referencias al final forman parte del contexto de trabajo.

## Encargo

Actúa como responsable técnico de una plataforma de esports y trabaja junto a un director de competición de GGTech. Desarrolla una web para League of Legends, Counter-Strike 2, VALORANT y PUBG MOBILE. Tu primera entrega es una infraestructura ejecutable que un árbitro pueda poner a prueba antes de diseñar la web. Escribe documentación y ejemplos en español de España.

Piensa en un sábado de Circuito Tormenta. Un capitán llega a dos minutos del cierre, el rival reclama la elegibilidad de un suplente, realización pide retener una semifinal y un resultado llega dos veces. El árbitro de guardia debe ver qué requiere su intervención, qué reloj sigue corriendo y qué ha quedado publicado. El lunes, League Ops tiene que poder explicar de dónde salieron los puntos de cada equipo.

### 1. Inspecciona y toma decisiones

Si existe repositorio, lee sus instrucciones, comprueba el trabajo en curso, ejecuta sus verificaciones y reutiliza las piezas que encajen. Si está vacío, crea una base reproducible. Implementa el primer hito en el entorno de desarrollo disponible. Si faltan credenciales externas, avanza con operación manual y fixtures identificados como simulación. Registra por separado qué has probado con terceros.

Antes de fijar versiones, revisa documentación oficial, releases estables, requisitos de runtime, licencias del código y pesos de modelos y actividad reciente. Deja en el repo una tabla corta con componente, versión seleccionada, fecha, enlace, licencia, uso y alternativa. Ten en cuenta las funciones actuales de las cuatro plataformas y distingue novedades fechadas de prestaciones ya documentadas. El horizonte de producto es 2027. Para funcionalidades anunciadas, anota disponibilidad y condiciones de acceso.

### 2. Traduce las referencias en decisiones de producto

| Referencia | Qué aprovechar | Qué debe poder hacer nuestro usuario |
|---|---|---|
| Circuito Tormenta | Temporadas, paradas con distinta puntuación, clasificación global, plazas para finales y reglamentos por juego | Un capitán puede consultar qué parada aportó cada punto, qué plantilla lo consiguió y qué criterio resolvió un empate. |
| FACEIT | Sala de partido, turno de veto y gestión de plantilla. Team Home de ESEA S59 merece revisión al diseñar el área del capitán | El capitán ve quién actúa, cuánto tiempo queda y cuándo se libera el acceso al servidor. El árbitro puede retener el encuentro. |
| Challengermode | Registro y confirmación de asistencia separados, inicio automático o manual, horarios y avisos móviles | League Ops puede dejar que avance un open y reservar el inicio de la final para realización. |
| Battlefy | Confirmación del resultado por el rival y reclamación desde el partido | Un resultado impugnado entra en la cola del árbitro, con marcador, evidencia y equipos afectados. |

La marca y el reglamento de cada circuito deben ser configurables. Usa identidad neutra y datos ficticios para desarrollo. Las reglas de 2026 sirven como casos de prueba históricos. En particular, trata condiciones de residencia, restricciones VCL/VRL, límites de plantilla, servidor, pausas, plazos y puntos como políticas versionadas de cada competición.

### 3. Construye el núcleo más pequeño que cubra los cuatro juegos

Punto de partida recomendado para un proyecto nuevo: monolito modular TypeScript, aplicación Next.js con API, PostgreSQL, Drizzle y migraciones SQL, un worker Node con pg-boss y almacenamiento privado compatible con S3 para evidencias. Un repositorio, una base canónica y dos procesos desplegables, aplicación y worker. Justifica cualquier servicio adicional con una limitación demostrada. Separa los servidores dedicados de CS2 del despliegue web. Diseña la primera instalación para un equipo pequeño capaz de operar en fines de semana.

- **Dominio.** Organización → circuito → temporada → parada → fase → encuentro → mapa o partida. Cada fase declara su formato. Un encuentro admite varios participantes. Para series, guarda mapas y victorias necesarias. Para battle royale, guarda sala, mangas, participantes y resultados por escuadra. Un equipo mantiene identidad estable, cada inscripción congela titulares, suplentes y versión del reglamento. Separa puntos de partida, clasificación de fase y puntos de circuito.
- **Autoridad.** Competición como ámbito de permisos. Diferencia jugador, capitán, administrador de parada, director de circuito, realización con permisos limitados y público. Documenta quién aprueba una plantilla, resuelve una disputa, reabre un resultado o publica el ranking. Un organizador invitado puede operar únicamente sus paradas.
- **Estados.** Distingue registro de equipo, check-in de parada, preparación del encuentro y resultado oficial. Define transiciones válidas, plazos, actor, precondiciones y efecto en el siguiente partido. Usa UTC internamente, zona IANA del evento para sus plazos y hora local en la interfaz. Un aplazamiento conserva el horario anterior.
- **Integridad.** Guarda propuestas de resultado y sus fuentes por separado del resultado ratificado. Una transacción confirma el acta, actualiza el cuadro o la clasificación y registra los eventos pendientes de envío. Aplica restricciones únicas, idempotencia y control de concurrencia a inscripciones, resultados y ajustes. Si una revisión afecta a un cruce que ya empezó, bloquea la propagación y presenta el impacto al director. Conserva el historial y publica la decisión con la visibilidad apropiada.
- **Entrega técnica.** Proporciona arranque local con un comando, archivo de entorno de ejemplo, migraciones, seeds de los cuatro juegos, contrato OpenAPI con ejemplos, health/readiness, pruebas de permisos y concurrencia y CI. Añade logs con identificador de encuentro, métricas de antigüedad de disputas, retraso de cola y callbacks fallidos. Prueba una copia y restauración de la base y la recuperación de la evidencia asociada. Documenta cómo volver a la versión anterior sin perder actas. Identifica los pasos que necesiten infraestructura externa.
- **Datos privados.** Un invitado puede ver calendario, resultados oficiales y clasificación pública. Los códigos de sala y las capturas se entregan sólo a roles autorizados. Mantén las claves en el servidor. Registra acceso a evidencias y prevé plazos configurables de conservación. Revisa con la organización los datos mínimos y el tratamiento de menores antes de abrir inscripciones reales.
- **Notificaciones.** El estado canónico vive en la plataforma. Un primer adaptador registra mensajes de prueba. El envío a Discord o por correo puede añadirse con credenciales específicas por organizador. Un fallo de entrega se reintenta sin reabrir el partido ni duplicar puntos.

### 4. Aísla normas e integraciones por juego

| Juego | Primer flujo operativo | Integración que debes contrastar |
|---|---|---|
| League of Legends | 5v5, inscripción de plantilla, serie Bo1/Bo3, reporte de capitanes y arbitraje | Riot Tournament API v5, un código por partida y reconciliación si falta el callback. Usa acceso aprobado cuando esté disponible. Contrasta región, partida, participantes y código antes de aceptar la evidencia. |
| Counter-Strike 2 | Serie, veto secuencial de mapas, selección de lado, conexión a servidor asignado, acta por mapa | Ensaya MatchZy en un dedicado de pruebas con las versiones compatibles de CS2, Metamod y CounterStrikeSharp. Valida reserva y liberación del servidor, eventos repetidos y recuperación tras caída. Identifica cualquier servicio anticheat contratado como dependencia aparte. |
| VALORANT | Lobby personalizado, capitanes confirmados, veto según formato, servidor configurable, acta, evidencia y reclamación | Revisa RSO, opt-in y los endpoints aprobados para este producto. La operación manual es el camino disponible hasta demostrar acceso y cobertura de datos de privadas. No traslades a VALORANT los códigos de torneo de LoL. |
| PUBG MOBILE | Escuadras, grupos y rotaciones de salas, varias mangas, puesto final, eliminaciones, compensaciones/penalizaciones y desempates | Parte de carga manual y CSV con previsualización y validaciones. Reserva un adaptador para un feed autorizado de MOBILE. La API pública de PUBG excluye datos de Mobile. Separa las reglas de puntuación del formato de importación. |

Cada adaptador declara sus capacidades y su estado (manual, simulado o verificado). Diseña timeouts y reconciliación para fallos del proveedor. Carga las integraciones sólo donde estén habilitadas. Verifica por separado acceso técnico y condiciones del organizador para operar torneos.

### 5. Aprovecha el software abierto donde ahorre trabajo

- Ensaya brackets-manager.js en eliminación simple (primera entrega), doble y grupos todos contra todos (ampliaciones). Usa su historial de correcciones de BYE, seeds y adaptadores para construir pruebas de regresión. Evalúa el almacenamiento transaccional y la capacidad de reconstruir una fase antes de delegarle el cuadro. La clasificación battle royale necesita su propio cálculo reproducible. El formato suizo se puede evaluar cuando un evento lo requiera.
- Usa pg-boss para recordatorios de check-in, reintentos y tareas periódicas. Prueba qué pasa cuando se reinicia el worker entre un efecto externo y su confirmación. La idempotencia de los efectos pertenece a nuestra aplicación.
- Encapsula MatchZy detrás del adaptador CS2. Conserva un protocolo de reporte manual para caídas o cambios de versión del juego. Auto Tournament puede servir como referencia funcional. Su licencia pública PolyForm Noncommercial exige resolver el uso comercial antes de reutilizar su código.
- Para IA, compara PaddleOCR local frente a un modelo multimodal con salida JSON validada sobre las mismas actas anonimizadas o sintéticas. Selecciona motor y versión con exactitud por campo crítico, falsos positivos, coste por acta y latencia. Los primeros campos son equipo, mapa o manga, posición y eliminaciones. Devuelve evidencia visible y permite que el árbitro corrija cada campo antes de firmar. Si el modelo falla, el formulario manual continúa. Segundo uso opcional: un asistente de reglamento que cite artículo, versión y evento, y derive al árbitro si falta base. Mantén al modelo fuera de la adjudicación de victorias, sanciones y elegibilidad.

### 6. Primer hito ejecutable y comprobación

Implementa dos recorridos completos en local. Basta una API y comandos de demostración reproducibles. Usa fixtures y valores de puntuación explícitos.

**Recorrido A · Parada 5v5.** Siembra una temporada, dos paradas y cuatro equipos ficticios en VALORANT. Desde una instalación limpia, abre inscripción, congela plantillas, confirma asistencia, genera dos semifinales y retén la final para el stream. Recibe un 2–1, una reclamación del rival y la resolución del árbitro. Avanza una sola vez al equipo correcto. Cierra la parada y muestra el desglose de puntos de temporada. Repite el flujo básico con presets de LoL y CS2 sin claves privadas.

**Recorrido B · PUBG MOBILE.** Siembra una sala con cuatro escuadras y dos mangas, con una tabla de puntos específica de prueba. Importa un CSV dos veces, rechaza puestos duplicados dentro de la misma manga y admite filas válidas repetidas entre mangas distintas. Crea un empate y resuélvelo aplicando la secuencia del reglamento guardada al crear la fase. Corrige un acta firmada, recalcula la clasificación una sola vez y muestra el antes y el después.

**Pruebas de guardia.** Dos capitanes intentan ocupar la última plaza a la vez. Un equipo llega justo en el límite del check-in. Se recibe dos veces un callback y después uno antiguo. Un árbitro intenta operar una parada de otra organización. Realización retiene un encuentro mientras el worker procesa su inicio. Se reinicia el worker con una notificación pendiente. El ranking público debe seguir mostrando la última versión oficial hasta la siguiente publicación. Para cada caso deja un comando o test, el resultado esperado y el observado.

**Tamaño inicial.** Si no hay datos de tráfico, ensaya como hipótesis un open de 64 equipos con 32 encuentros simultáneos y un cierre de check-in concentrado en el último minuto. Registra latencia, errores y conflictos en un entorno descrito. Estima costes base y por fin de semana separando aplicación, base de datos, evidencias y servidores CS2 por horas. Identifica qué dato real de GGTech cambiaría la estimación.

### 7. Segunda fase, diseño y experiencia

Cuando los dos recorridos anteriores sean reproducibles, usa sus datos para diseñar la web. Orden de pantallas: «Mi próximo partido» y check-in desde móvil, mesa del árbitro con incidencias priorizadas, ficha de parada, cuadro o tabla de salas según formato, ranking de temporada con desglose y calendario público. El capitán debe ver de un vistazo rival o sala, hora, acción pendiente y plazo. La vista de realización muestra qué encuentro está preparado para emisión y respeta la retención de directos. Diseña estados vacío, sin conexión, retraso, disputa y resultado corregido. Usa accesibilidad de teclado y alternativas al color para todos los estados.

### 8. Qué tienes que devolver

Entrega código ejecutable y una guía corta para probar ambos recorridos desde cero. Incluye la arquitectura adoptada, modelo de datos, matriz de integraciones reales/simuladas/manuales, resultados de las pruebas, dependencias de acceso y los siguientes tres hitos priorizados. Diferencia claramente lo probado, lo propuesto y lo bloqueado. Nunca presentes datos de demostración como una integración real. Empieza por inspeccionar el repo y construir el primer recorrido.

**Fin del encargo.**

## Referencias primarias para el agente

Consulta de referencia del 21 de noviembre de 2026. Comprueba versiones y permisos contra estas fuentes al iniciar la implementación.

| Tema | Fuente |
|---|---|
| Circuito Tormenta | [Reglamento 2026 de VALORANT](https://global-cdn.ggtech.gg/uploads/Normativa/mr6fgozdvv24q5jjb4) y [reglamento de LoL](https://global-cdn.ggtech.gg/uploads/Normativa/mmdzdewtsm6ut7grgh) |
| FACEIT | [Vetos y ajustes de CS2](https://support.faceit.com/hc/en-us/articles/17063642043292-Setup-Game-settings-Counter-Strike-2) y [ESEA S59 y Team Home](https://www.faceit.com/es/news/esea-league-season-59) |
| Challengermode | [Creación de torneos, horarios y control de rondas](https://support.challengermode.com/en/organizing-tournaments1/creating-a-tournament) |
| Battlefy | [Confirmación y disputa del marcador](https://help.battlefy.com/en/articles/6966478-using-score-confirmation-on-battlefy) |
| Riot | [LoL y Tournament API](https://developer.riotgames.com/docs/lol) y [VALORANT, RSO y endpoints](https://developer.riotgames.com/docs/valorant) |
| PUBG MOBILE | [Reglamento oficial v1.7.0](https://esports.pubgmobile.com/static/doc/Competition_Rulebook_PUBGM_-_Version_1.7.0.pdf) y [cobertura de la API pública de PUBG](https://developer.pubg.com/faq) |
| Software de competición | [Releases de brackets-manager.js](https://github.com/Drarig29/brackets-manager.js/releases), [MatchZy](https://github.com/shobhit-pathak/MatchZy), [instalación y dependencias](https://shobhit-pathak.github.io/MatchZy/installation/) y [licencia de Auto Tournament](https://github.com/Auto-Tournament/auto-tournament) |
| Trabajos asíncronos e IA | [pg-boss](https://github.com/timgit/pg-boss), [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) y [salidas estructuradas](https://developers.openai.com/api/docs/guides/structured-outputs) |

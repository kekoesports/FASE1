# Auditoría de FASE1

21 de noviembre de 2026 · Revisión previa a la implementación

**Decisión recomendada.** Conservar el código de Claude como punto de partida. El cuadro, las actas y la clasificación ya resuelven problemas de competición y tienen pruebas. La siguiente inversión debería permitir a una organización celebrar un torneo nuevo desde la web. Hoy la demo empieza con clubes, calendarios y cuadros ya preparados, justo después de varios de los pasos que necesitará el organizador.

## Qué se revisó

La carpeta FASE1 estaba vacía. En Descargas había cuatro ZIP del proyecto. Tres eran idénticos por SHA-256. Se auditó `rivales (3).zip`, la copia más reciente, contrastándola con `RIVALES_prompt_codex.md`. SHA-256 de la copia auditada: `1B1742762FCB5DB56BCC1433C14C7E246018F57230C9F6B240B09690A9E4D709`. Las referencias de código de este informe son relativas a la carpeta `rivales/` de ese ZIP.

| Comprobación independiente | Resultado |
|---|---|
| Instalación con el lockfile, comprobación TypeScript, migración, carga de datos y compilación de producción | Completadas en una copia temporal con Windows, Node 24.11.1, pnpm 10.28.0 y una instancia aislada de PostgreSQL 16. |
| Vitest | 17 de 17. Son 16 casos en `guardia.test.ts` y uno de marca. |
| Playwright con Chrome sobre el servidor de producción local | 10 de 10. Incluyen publicar contenido, aplicar permisos básicos y resolver una reclamación preexistente. |
| Ensayo incluido de concurrencia | De 70 clubes entraron 64 y 6 quedaron fuera por aforo. Se obtuvieron 32 resultados oficiales y 16 cruces completos en la siguiente ronda. Es una medición del núcleo local. |
| Infraestructura y terceros | El ZIP contiene un flujo de CI. Su ejecución en GitHub, la restauración, los servicios externos y un despliegue real quedan sin verificar. El propio código identifica el callback como simulado. |

## Claude frente a las necesidades de FASE1

| Decisión | Qué ofrece Claude | Qué haría en FASE1 |
|---|---|---|
| Identidad y portada | Dos marcas configurables, portada por juego y temporada escrita a mano. | Adoptar FASE1 como marca única. Mantener las portadas por juego y dar acceso directo a competiciones con plazas, fecha, estado y siguiente acción. |
| Actas y resultados | Validación del marcador para una serie, transacciones, historial y avance del ganador. | Conservar el núcleo y cerrar primero el fallo de corrección en revisión descrito abajo. |
| Operación del torneo | Funciones para congelar, confirmar asistencia y generar cuadro. El editor de competición llega en el hito 3, después del almacenamiento y los logos. | Adelantar el editor y conectar las funciones al panel y a la cuenta del capitán. El organizador debe poder repetir la competición con fechas y equipos distintos. |
| Experiencia del club | Cuenta con próximo partido, avisos, inscripción y reclamación. Registro, creación de club e invitaciones siguen pendientes. | Completar la entrada del capitán y de sus jugadores antes del piloto. Mostrar quién debe actuar y hasta cuándo. |
| Clasificación y trofeos | Clasificación publicada por versiones y trofeos ligados a la plantilla histórica. | Conservar ambos. Exigir cierre explícito de temporada y un empate real en las pruebas antes de conceder el título. |
| Contenido e integraciones | Noticias, patrocinadores y perfiles ya tienen interfaz. Hay planes para Riot, MatchZy, Discord y archivos. | Aprovechar lo existente. Posponer nuevas piezas editoriales e integraciones hasta que se pueda operar y arbitrar el torneo manualmente. |

## Qué corregir y cómo aceptar la corrección

Los siguientes hallazgos proceden de la lectura del código. Las cifras de la tabla anterior corresponden a las pruebas ejecutadas.

| Prioridad | Hallazgo y evidencia en el ZIP | Consecuencia y criterio de aceptación |
|---|---|---|
| Antes del piloto | **Una reclamación sobre un acta oficial puede romper el cuadro.** Abrir la reclamación cambia el partido a `review`. Al resolver, la protección de la ronda siguiente y la revocación de trofeos dependen de que el estado anterior siga siendo `official`. `src/lib/competition.ts`, líneas 235, 260, 312, 341 y 345. | Un cambio de ganador puede sustituir un equipo en una final empezada y devolverla a programada. Conservar la identidad del acta oficial durante la revisión. Aceptar cuando ratificar un acta mantenga intacta la ronda siguiente, invertir una semifinal con la final empezada requiera resolución explícita y corregir una final deje un único palmarés vigente. |
| Antes del piloto | **Falta el recorrido del organizador.** Las funciones `freezeRosters`, `checkIn` y `generateBracket` existen, pero no tienen acción en la web ni llamada desde el worker. Tampoco hay editor de torneos. Véanse `src/lib/competition.ts`, `src/app/admin/actions.ts` y `src/app/cuenta/actions.ts`. | En una temporada vacía el torneo se atasca. Aceptar cuando organización y capitanes completen el ciclo desde sus cuentas, incluido el caso de un club ausente y un pase automático de ronda. |
| Antes del piloto | **La capitanía se comprueba por club, sin acotarla al juego.** La página de inscripción filtra por juego, pero la acción compartida solo comprueba club, jugador, rol y membresía activa. `src/app/cuenta/actions.ts`, líneas 8–14, y `src/app/cuenta/inscribir/[id]/page.tsx`, líneas 22–23. | Con un club multijuego, comprobar en el servidor la capitanía correspondiente al torneo o partido. Aceptar con dos equipos del mismo club y capitanes distintos. Para una segunda organización, exigir además permisos por competición antes de darle acceso al panel. |
| Antes de abrir cuentas reales | **Separación incompleta entre demo y operación.** La página de acceso muestra credenciales de demostración, incluidas las de administrador, de forma incondicional. El seed crea las cuentas y el reset permite vaciar los esquemas de la base indicada. `src/app/entrar/page.tsx:40`, `scripts/seed.ts` y `scripts/reset.ts`. | Distinguir el arranque de demo del alta de producción. Verificar un entorno limpio con administrador propio, acceso sin credenciales de ejemplo y reset limitado a bases desechables. |
| Antes de admitir menores | **La privacidad cambia según la ruta.** El perfil individual distingue al menor, pero el buscador publica el juego y la plantilla del club relaciona nick, juego y rol. `src/app/jugadores/[nick]/page.tsx:23`, `src/app/jugadores/page.tsx` y `src/lib/queries.ts:147`. | Aplicar el mismo criterio de visibilidad en todas las vistas públicas. Recorrer perfil, buscador, plantilla y desglose de clasificación con un mismo jugador ficticio. |
| Antes del primer torneo | **El check-in solo valida el límite superior.** No exige fase de check-in ni inscripción elegible. Al congelar, se eligen cinco titulares por orden de alta y se marca la plantilla como congelada incluso si ha perdido jugadores. `src/lib/competition.ts`, líneas 50–83. | Definir quién elige titulares, validar el mínimo al congelar y hacer explícitas las transiciones de fase. Cubrir baja de última hora, retirada y límites de apertura y cierre. |
| Antes del título de temporada | **Se puede premiar sobre una clasificación intermedia.** La concesión toma la última versión publicada. La prueba denominada «primer puesto compartido» acepta tanto éxito como rechazo. El desempate se guarda en el esquema y el cálculo aplica un criterio fijo. `src/lib/competition.ts:423`, `src/lib/competition.ts:470` y `tests/guardia.test.ts:227`. | Distinguir publicación provisional de cierre final. Fijar el desempate que se ofrece en el piloto. Cubrir temporada abierta, empate efectivo y ganador único con tres resultados esperados distintos. |

## Primera competición que demostraría el producto

Propongo un piloto con un organizador, un juego elegido por la organización y eliminación simple. La base puede conservar los tres juegos. Este alcance sirve para verificar el flujo y deja abierta la futura participación de otros organizadores.

1. El organizador crea temporada y torneo, fija horario, aforo, formato y reglamento, y abre la inscripción.
2. Los capitanes dan de alta sus clubes, invitan jugadores, eligen su plantilla y ven cuándo confirmar asistencia.
3. La organización cierra la lista, gestiona una ausencia y publica el cuadro. Cada capitán ve su próximo partido.
4. Los capitanes informan y confirman un resultado. Un árbitro resuelve una discrepancia y deja motivo e historial.
5. Un visitante consulta el cuadro y la clasificación publicada. Ganadores y finalistas reciben el trofeo con el club correcto.

La prueba de aceptación empieza con una base migrada y un organizador. Los clubes, el cuadro y los resultados se crean durante el recorrido desde la interfaz. La organización debe poder celebrar un segundo torneo con otras fechas sin intervención técnica.

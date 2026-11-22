# Propuesta de acceso para FASE1

Mantendría pública la parte que un equipo necesita para decidir si solicita entrar y que un aficionado necesita para seguir a su club. La admisión da acceso al trabajo de competir. El valor de la asociación está en la organización, el arbitraje y la comunidad. Una pantalla a la que accede un miembro puede fotografiarse o reproducirse.

| Quién entra | Qué debería poder consultar o hacer |
| --- | --- |
| Visitante | Ver juegos, calendario, cuadro, resultados, quintetos publicados, estadísticas oficiales, noticias, clubes y patrocinadores. Solicitar admisión. |
| Solicitante | Seguir su propia solicitud y atender peticiones de organización. |
| Miembro de un club admitido | Gestionar su perfil y acceder a sus convocatorias. Jugadores convocados y coach designado acceden al chat y a la preparación de su cruce. |
| Capitanía | Inscribir al club, confirmar asistencia, elegir titulares y coach por partido, votar horario, vetar mapas y validar el resultado. |
| Creador verificado | Gestionar sus torneos, premios y retransmisiones. El acceso a conversaciones concretas requiere una función de arbitraje asignada. |
| Organización | Resolver incidencias, revisar pruebas y auditar las decisiones según las competencias de cada rol. |

## Prompt para implementar tras aprobar el alcance

1. Inventaría las rutas, acciones, archivos y consultas de FASE1. Identifica el propietario y el permiso necesario para cada dato. Comprueba las reglas que ya funcionan antes de modificarlas.
2. Implementa la admisión por club o por canal verificado. Distingue solicitud pendiente, admitida, revocada y miembro dado de baja. Conserva los enlaces públicos de torneos y patrocinadores.
3. Aplica la matriz en el servidor y en cada operación de lectura y escritura. Sirve las capturas, tickets, datos de conexión y herramientas del encuentro únicamente a sus destinatarios. Mantén una sola ficha de partido con secciones condicionadas por los permisos.
4. Añade a ADMIN la asignación de árbitros por torneo y el registro de cambios de permisos. Verifica que una baja, una revocación y un cambio de coach se reflejen también con la sesión abierta.
5. Prueba cada recorrido con visitante, solicitante, jugador, coach, capitán, creador de otro torneo y árbitro. Comprueba enlaces directos, respuestas de servidor, caché y navegación móvil. Entrega a la organización una tabla de resultados y las decisiones pendientes antes de abrir el piloto.

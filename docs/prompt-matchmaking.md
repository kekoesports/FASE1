# Prompt de desarrollo · Matchmaking interno de FASE1

Implementa un espacio privado para encontrar entrenamiento por juego. Un miembro debe entender de un vistazo quién puede apuntarse, cuántas plazas faltan y cómo reunirse en el cliente del juego.

1. **Acceso y selección.** Usa la plantilla activa de un club admitido. Ofrece elección individual o quinteto de capitanía para los circuitos 5v5 de VALORANT, LoL y CS2. Mantén separadas las colas por juego y modalidad. Valida en servidor los cinco titulares, su club, juego y disponibilidad.
2. **Emparejamiento.** Empareja por orden de llegada. Forma dos equipos de cinco en individual. En clubes conserva la convocatoria y busca un club distinto. Impide plazas duplicadas incluso con peticiones simultáneas. Permite retirar una búsqueda y caducar plazas abandonadas.
3. **Sala privada.** Notifica a los diez jugadores. Muestra equipo, responsable, escudo y avatar. Permite compartir el código de personalizada o servidor y cerrar el entrenamiento. Mantén las scrims fuera de las actas, kekos y rankings oficiales.
4. **Aceptación.** Comprueba acceso público y sesión de miembro, noveno y décimo jugador, concurrencia, cancelación, doble inscripción y permisos de edición. Recorre un Oxygen–KORVAX desde dos sesiones y revisa la sala en escritorio y móvil.

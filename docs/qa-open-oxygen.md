# Open de VALORANT con Oxygen Gaming

Recorrido ejecutado en la demo local de FASE1 el 22 de noviembre de 2026. Los resultados y las estadísticas son ficticios. La demo conserva el torneo terminado al reiniciar el servidor.

| Paso | Resultado comprobado |
| --- | --- |
| Inscripción | OXY_Bruma inscribió a Bruma, Duna, Lince, Chispa y Nacar. Faro quedó inscrito como suplente. Solo los cinco titulares disputaron las series. |
| Check-in | Las capitanías de Oxygen, Melilla Titans y KORVAX confirmaron su asistencia desde Mi equipo. Organización publicó el cuadro de tres clubes. |
| Semifinal | Oxygen ganó 2–0 a Melilla Titans en Ascent y Haven. KORVAX recibió un pase directo. |
| Final | Oxygen ganó Haven, KORVAX empató en Bind y Oxygen ganó el desempate en Ascent. Organización firmó el 2–1. |
| Palmarés | La ficha de Oxygen enlaza los trofeos de Copa Umbral · Apertura y Copa Umbral · Open. |
| Clasificación | Oxygen es primero con 200 puntos tras publicar la clasificación de VALORANT. La temporada sigue abierta. |
| Estadísticas | En el Open, Bruma suma 61 bajas, 77 muertes y 17 asistencias en dos series, con KDA 1,01. En el circuito suma 109, 130 y 39 en cuatro series, con KDA 1,14. |

[Cuadro local](http://localhost:3001/valorant/torneos/umbral-open?vista=cuadro#cuadro) · [Palmarés](http://localhost:3001/clubes/oxygen-gaming#palmares) · [Clasificación](http://localhost:3001/valorant/clasificacion) · [Estadísticas del Open](http://localhost:3001/valorant/torneos/umbral-open?vista=estadisticas#edicion)

![Cuadro de Copa Umbral · Open](open-oxygen-cuadro.webp)

## Cobertura de QA

- Navegación en Chrome por 194 rutas y vistas distintas. Incluye las cuatro pestañas de los torneos, los tres circuitos, las fichas públicas de 75 jugadores y cuatro clubes, las nueve noticias, ocho cuentas de demostración y los doce destinos de organización. Se comprobó la respuesta de las páginas y la ausencia de excepciones de JavaScript.
- Ocho pantallas a 390, 768 y 1440 píxeles. Se comprobó que alta, creadores, torneos, calendario, estadísticas, clasificación, cuadro y club caben en la ventana. Se verificó que las fotografías y los escudos del calendario cargan. Los clubes que carecen de imagen usan sus siglas.
- En Creadores se verificaron las llamadas a la acción con un jugador que puede solicitar verificación, un canal pendiente y una creadora aprobada.
- En las series del Open se registraron diez líneas individuales por acta. La prueba de regresión comprueba participantes válidos, rechazo de una edición desactualizada, cero muertes y que una rectificación del marcador retire las estadísticas de la versión anterior.
- Compilación de producción, comprobación de TypeScript y pruebas de lógica y navegador. Los recorridos que crean, modifican o cierran competiciones de prueba se ejecutan en una base de QA independiente.

![Alta de club en escritorio](open-oxygen-alta.webp)

El resultado del Open se conserva en la base local de demostración. Una instalación nueva empieza con la inscripción abierta para poder repetir el recorrido. Las estadísticas se introducen desde Organización → Partidos → Rendimiento individual.

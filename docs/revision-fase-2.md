# FASE1 · Revisión de la propuesta de fase 2

**Decisión de producto.** Aprobada parcialmente. Para el primer circuito interesa que un capitán pueda convocar a su plantilla, que organización pueda resolver un desacuerdo y que el público pueda reconstruir cómo ganó un club. La prioridad es que el torneo completo funcione incluso cuando el juego carece de integración.

| Propuesta | Decisión | Qué puede comprobar organización |
| --- | --- | --- |
| Confirmación cruzada y arbitraje | Aprobada. Dos propuestas incompatibles abren revisión. Una propuesta corregida sustituye a la anterior del mismo club. | Comparar lo enviado por los capitanes y resolver desde Partidos. El cuadro refleja el resultado oficial. |
| Procedencia y versión del acta | Aprobada. La ficha muestra cómo se oficializó el marcador. El historial conserva las correcciones. | Consultar en el torneo la fuente del resultado y en el club su efecto en victorias, derrotas y palmarés. |
| Datos por mapa | Aprobada para CS2 y VALORANT. Organización registra la secuencia, quién eligió el mapa y quién ganó. | La secuencia debe reproducir el marcador. Si se corrige la serie, el desglose antiguo deja de contar hasta validar uno nuevo. En LoL se computan series y títulos. |
| Silencio del rival y plazos fijos para reclamar | Aplazada. La entrega del aviso, los horarios de juego y las reglas de apelación necesitan quedar definidos antes de adjudicar una victoria por tiempo. | Se mantiene la confirmación expresa o resolución de organización. |
| CS2 por webhook firmado, Tournament API en LoL, RSO y consulta de partidas en VALORANT | Aplazada. El motor tiene una entrada interna para resultados de proveedor. No hay un conector desplegado para estos tres juegos. | Antes de habilitarlos, validar proveedor, acceso concedido, consentimiento cuando corresponda, correspondencia de plantillas y tratamiento de duplicados. Referencias oficiales de [LoL](https://developer.riotgames.com/docs/lol) y [VALORANT](https://developer.riotgames.com/docs/valorant). |
| OCR de capturas | Aplazada hasta medir precisión por juego con actas revisadas. | El árbitro conserva la decisión ante un marcador discrepante. |
| Cuotas, Stripe, alojamiento de demos, clips con GPU | Fuera de esta entrega. Requieren demanda contrastada, reglas de conservación y un presupuesto acordado. | Mostrar una publicidad de ClipHub no implica procesar vídeos ni cobrar. |
| Gathers, matchmaking, Steam, servidores y estimación de infraestructura | Aplazada. Es otro servicio y necesita reglas de acceso compatibles con la admisión por clubes. | Las plazas de la competición actual se gestionan por club y circuito. |

## Qué probar en la demo

1. Abrir [Registrar mi club](http://localhost:3001/alta) y presentar equipo, circuito y responsable. La solicitud pendiente no crea un perfil público de jugador. La aprobación en Organización activa la capitanía.
2. Desde Mi equipo, emitir una invitación para un correo. El enlace permite crear la cuenta de jugador, vincularla a la plantilla y consumir el código en la misma operación. El capitán puede preparar un correo en su cliente o compartir el enlace. Los códigos antiguos sin correo siguen sirviendo únicamente a cuentas ya existentes.
3. Revisar [KORVAX](http://localhost:3001/clubes/korvax) y la [Copa Órbita](http://localhost:3001/counter-strike-2/torneos/copa-orbita). Los pases sin rival no suman como victorias de series. Los mapas se cuentan a partir de la última acta oficial. Una serie sin desglose aporta al balance de series y queda fuera del balance de mapas.
4. En la [portada](http://localhost:3001/#marcas), alternar las tres creatividades de ejemplo. Las marcas y el distintivo de los clubes se administran por separado. Consultar los rankings desde cada juego.

Los resultados de la Copa Órbita y sus patrocinios son ejemplos para navegar en local. La mención del Ayuntamiento de Melilla ilustra una creatividad institucional.

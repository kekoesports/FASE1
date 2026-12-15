# FASE1

FASE1 permite organizar competiciones de esports por equipos. El piloto admite Champions de 16 o 40 clubes, eliminación simple, GSL y liga, con series BO1, BO3 o BO5. El organizador puede celebrar varios torneos y agruparlos por juego y temporada.

Para colaborar, empieza por la [guía del equipo](CONTRIBUTING.md). La [prueba de resistencia](docs/resistencia.md) describe cómo reproducir la Champions con 200 jugadores ficticios.

![Portada del Open Inaugural](docs/portada-escritorio.png)

## Probar la Copa Órbita de creadores

Abre [la final de CS2](http://localhost:3001/counter-strike-2/torneos/copa-orbita) para ver el cuadro, los resultados y los ocho mapas de la edición. Vega Live organiza la copa. KORVAX, Melilla Titans, Oxygen Gaming y Atlas Five aportan cinco titulares cada uno. Los datos, las colaboraciones y el patrocinio de SOCIALPRO son ejemplos locales.

El [recorrido por roles](http://localhost:3001/demo/creadores) incluye accesos de prueba. Pulsa **Entrar** en cada perfil para cambiar de papel.

1. Compara el código de la biografía simulada de Pulso Live con la solicitud de verificación. Organización aprueba el canal tras revisar su titularidad y audiencia.
2. Solicita la admisión de Atlas Academy como capitana. Pasa a Organización, revisa la solicitud, activa el distintivo de partner y aprueba. El club aparece en el directorio. El pie muestra hasta seis clubes partners admitidos.
3. Entra como capitán de KORVAX y confirma los cinco titulares para **Copa Órbita II**, la edición abierta.
4. Consulta las [estadísticas de CS2](http://localhost:3001/counter-strike-2/estadisticas). Cada juego tiene su propia pestaña.
5. Abre la [portada](http://localhost:3001) para ver las seis noticias y los escudos de los clubes partners en el pie. En [Banners de portada](http://localhost:3001/entrar?perfil=organizacion&next=/admin/banners) puedes añadir, ordenar y ocultar campañas como «¿Quieres pertenecer a FASE1?».

Para arrancarla en este PC, desde la carpeta del proyecto:

```sh
npm run build
npm run demo:creadores
```

La demo escucha en el puerto 3001 y conserva sus cambios en `.data/creator-cup`. El piloto usa el puerto 3000 y su propia base de datos. Las fechas de los torneos se fijan al crear la demo por primera vez.

En esta instalación local se ha recorrido la segunda edición con Pulso Live y el capitán de KORVAX. Puedes comparar las capturas de la ficha [antes](docs/copa-orbita-ii-antes.webp) y [después de confirmar la primera plaza](docs/copa-orbita-ii-despues.webp). El recorrido muestra el estado que hay en su base de datos.

El menú de la demo muestra cuatro logos en una franja propia, también en móvil: VALORANT, League of Legends, Counter-Strike 2 y Rocket League. Los banners cambian cada siete segundos, con pausa manual y navegación por teclado. La preferencia de movimiento reducido conserva el avance manual.

[Ver la ficha completa](docs/copa-orbita.png) · [Ver la nueva zona de clubes y el pie de página](docs/home-comunidad.png)

La imagen de la convocatoria se generó con ImageGen para FASE1. Muestra a tres compañeros a la salida del túnel, con contraluz violeta y espacio a la izquierda para el botón de admisión.

## Organizar el primer torneo en este PC

Abre [la web local](http://localhost:3000) y entra en [Organizar torneos](http://localhost:3000/admin/torneos). El correo y la contraseña de organización de esta instalación están en `.data/acceso-local.txt`. Git excluye la carpeta de datos y el archivo de entorno.

1. El **Open Inaugural** está en inscripción. Abre **Editar fechas y plazas** si necesitas ajustar el calendario antes de la primera inscripción. El formulario de organización indica las horas en UTC. La ficha pública muestra el inicio en la hora del visitante.
2. El acceso competitivo requiere admisión del club. El responsable presenta el club y el circuito desde **Registrar mi club**. Solo la aprobación de Organización activa su capitanía. En **Mi equipo** invita a cada jugador por correo y circuito mediante un enlace personal de siete días. El capitán puede preparar el mensaje en su correo, copiar el enlace, revocarlo o dar de baja a un miembro.
3. La presentación forma parte del registro. Un administrador decide en **Solicitudes y partners**. El distintivo partner se gestiona aparte. En la ficha del torneo, el capitán inscribe a su equipo y elige cinco titulares. Puede editar la inscripción hasta el cierre. El organizador cierra inscripciones y abre el check-in desde el panel. El capitán confirma asistencia desde **Mi equipo**.
4. Al publicar el cuadro, los equipos sin confirmar quedan ausentes. Se necesitan dos confirmados como mínimo. El sistema asigna los pases automáticos. En **Partidos y reclamaciones** se puede iniciar un encuentro, firmar un acta o resolver una discrepancia. Desde su perfil de jugador, cada capitán abre el partido en juego para presentar, confirmar o reclamar el marcador.
5. Tras la final, los jugadores reciben sus trofeos. En **Clasificación y trofeos** se publica la tabla provisional o se cierra la temporada para fijar la final y conceder el título. Un empate en cabeza impide concederlo.

Usa **Nuevo torneo** en el panel para repetir el ciclo con otras fechas. La edición piloto usa una sola organización. La operación de los juegos es manual.

## Arranque

En la instalación preparada de Windows, abre `Iniciar-Windows.bat`. También puedes ejecutar `npm run local`. El lanzador sirve la web en la interfaz de bucle local y arranca el worker de avisos y programación. En este PC también puede iniciar el clúster PostgreSQL del proyecto después de reiniciar. Para usar una compilación nueva, ejecuta `pnpm build` antes de iniciar.

Para preparar una instalación limpia, se necesita Node 22 o 24, pnpm 10.28 y PostgreSQL 16. Crea una base para la aplicación y otra para las pruebas. Copia `.env.example` a `.env`, asigna las conexiones y configura un correo y una contraseña propios de administración. Con Docker, `docker compose up -d` prepara las bases locales en una instalación nueva. La asignación de puertos del compose solo admite conexiones desde el propio equipo.

```sh
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm db:pilot --primer-torneo
pnpm build
pnpm local
```

`pnpm db:pilot` prepara juegos, catálogo de trofeos y organización. Con `--primer-torneo` crea el Open Inaugural si todavía no hay torneos. La demo ficticia se abre por separado con `pnpm demo` y requiere el puerto 3000 libre. El código heredado y las decisiones de revisión se describen en [la auditoría](AUDITORIA-FASE1.md).

## Verificación

[Prompt por fases para revisar la estructura, probar los recorridos y publicar en GitHub](docs/prompt-integracion-fase1.md)

`pnpm test` utiliza la base desechable de `TEST_DATABASE_URL`. `pnpm typecheck` comprueba TypeScript. La suite Playwright usa una **tercera base local desechable**, una instancia web conectada a ella y `E2E_BASE_URL` apuntando a esa instancia. El flujo de CI prepara los ejemplos y una cuenta de organización exclusiva para esas pruebas. Los ejemplos se crean con `db:seed` solo en bases locales de demo o pruebas.

El recorrido de `e2e/torneo.spec.ts` crea los torneos, los veinte usuarios, los cuatro clubes, las invitaciones y los resultados desde la interfaz. Incluye una ausencia, un pase automático, una reclamación, una final confirmada por los capitanes y el título de temporada. Las demás pruebas de navegador cubren navegación, privacidad, roles y contenidos.

## Identidad visual

El monograma combina una F y el número 1. Los cortes ascendentes recuerdan al avance por las rondas del cuadro. El archivo maestro está en [public/fase1.svg](public/fase1.svg). La portada usa una imagen de arena generada para el proyecto, iconos Lucide y las familias Archivo e IBM Plex Mono autoalojadas. [Ver la portada móvil](docs/portada-movil.png).

[Ver la ficha del torneo](docs/ficha-torneo.png) · [Ver el panel de organización](docs/panel-torneos.png)

La portada incluye una guía interactiva con una mascota original de FASE1. Las tarjetas de los circuitos usan los logos del [kit de prensa de Riot Games](https://www.riotgames.com/en/press) y el [logotipo de Counter-Strike 2 publicado por Valve en Steam](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/730/logo.png). Las imágenes se sirven desde el proyecto en WebP. Las tarjetas se inclinan al mover el ratón y respetan la preferencia de movimiento reducido.

Las [cuatro poses de la guía](docs/poses-guia.png) proceden del mismo personaje. Para generar la lámina con ImageGen se usó como referencia `public/guia-fase1.webp` y se pidieron tres figuras de cintura para arriba, aisladas sobre transparencia, con el mismo casco violeta, visor lima y chaqueta crema. Las indicaciones de pose fueron brazos cruzados, pase de torneo entre las manos y puño en alto. Las variantes se sirven desde [equipo](public/guia-equipo.webp), [inscripción](public/guia-inscripcion.webp) y [check-in](public/guia-checkin.webp).

## Partners, ranking y Mesa de Clubes

La [zona de partners de la demo](http://localhost:3001/#marcas) alterna una creatividad cada siete segundos en un único banner, con tres ejemplos editables desde Organización → Patrocinadores. Un titular en una campaña activa de portada habilita el banner inferior. El control de pausa permite detener la cinta de marcas, que también respeta la preferencia de movimiento reducido. Las propuestas de contacto quedan en Organización → Propuestas de marcas. El piloto admite inicializar la campaña de SOCIALPRO con `npm run db:pilot -- --socialpro`.

Los rankings de jugadores y clubes están en la landing de cada juego y en sus estadísticas. La [clasificación por juego](http://localhost:3001/counter-strike-2/estadisticas#ranking) cuenta victorias de series oficiales de dos equipos. Para jugadores usa la plantilla titular congelada y comparte puestos en caso de empate. La demo usa seis retratos ficticios. En [Sobre nosotros](http://localhost:3001/sobre-nosotros) se presenta a Mesa de Clubes.

[Prompt de implementación y fuentes de logos](docs/prompt-portada-partners.md) · [Captura de publicidad](docs/marcas-del-circuito.webp) · [Captura del ranking](docs/ranking-circuito.webp)

## Landings y comunidad

La portada enlaza con [Creadores](http://localhost:3000/creadores), [Clubes](http://localhost:3000/clubes) y [Estadísticas](http://localhost:3000/estadisticas). El recuento usa inscripciones y actas reales. Para añadir las tres noticias iniciales al piloto de forma idempotente, ejecuta `npm run db:pilot -- --noticias`.

En **Creadores**, el titular facilita su canal, la audiencia declarada y una propuesta. El administrador contrasta la audiencia y comprueba en la biografía pública el código asignado a la solicitud antes de aprobar. Los creadores verificados publican su propio torneo, abren el check-in y generan su cuadro. El arbitraje corresponde al equipo de FASE1. La verificación es manual y no exige un umbral de seguidores.

En **Patrocinadores**, cada campaña tiene una ubicación (portada, juego o torneo). Las ubicaciones generales y las de Riot excluyen la categoría apuestas. En CS2 el administrador debe revisar y confirmar cada campaña de esa categoría antes de publicarla. Las marcas de muestra y el club de ejemplo están identificados en la web.

La [ficha de KORVAX](http://localhost:3001/clubes/korvax) reúne el palmarés y los resultados oficiales de cada torneo. Las actas por mapa se gestionan en Organización → Partidos. [Revisión y alcance de la propuesta de fase 2](docs/revision-fase-2.md).

## Sala de partido y ficha de torneo

La [Copa Órbita](http://localhost:3001/counter-strike-2/torneos/copa-orbita) reúne información, participantes con búsqueda y filtro de check-in, actas y cuadro por rondas. El [Showmatch Órbita](http://localhost:3001/counter-strike-2/torneos/showmatch-orbita) mantiene un cruce activo de ejemplo. Abre [KVX_Rift](http://localhost:3001/entrar?perfil=korvaxJugador) y [MT_Echo](http://localhost:3001/entrar?perfil=melillaJugador) en dos perfiles de navegador independientes, pulsa Entrar y elige el showmatch en **Salas de partido**. Cada equipo ve el nick, las siglas de club y la hora de los mensajes. La sala consulta novedades cada cuatro segundos mientras está visible y se archiva al oficializar el resultado.

[Prompt de la ficha y el chat](docs/prompt-ficha-y-chat.md) · [Vista de la ficha](docs/landing-copa-orbita.webp) · [Vista de la sala](docs/chat-de-partido.webp)

## Demo completa en local

Abre [Explorar FASE1](http://localhost:3001/demo) para recorrer los tres juegos, usar los perfiles de prueba o entrar en organización. La demo añade a cada circuito una edición terminada con resultados y puntos, una jornada en curso o en check-in y un Open con plazas libres. Las clasificaciones se publican desde los resultados oficiales. Organización tiene una reclamación de LoL, solicitudes de club y canal, un borrador editorial y una propuesta comercial ficticia para revisar. Los datos de muestra se añaden una sola vez en la base local de la demo. [Conversación en dos sesiones](docs/chat-dos-sesiones.webp).

## Recorridos y auditoría

Consulta el [informe funcional y la auditoría de experiencia](docs/informe-funcional-fase1.md) para probar la Home responsive, Arena de Vetos, las clasificaciones por etapas, las vacantes y los canjes. El [agente de servidor CS2](integrations/cs2/README.md) conecta el dedicado de la organización con el cuadro y la sala privada.

[Informe de lanzamiento, aforo, seguridad y costes](docs/informe-lanzamiento.md).

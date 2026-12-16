# FASE1

**Competiciones de esports para clubes amateurs y semiprofesionales de España.** FASE1 es una iniciativa de Mesa de Clubes. Reúne en un mismo lugar la inscripción, la sala de partido, el arbitraje y el historial de cada equipo.

[**Probar la demo**](#demo) · [**Explorar la plataforma**](#recorrido) · [**Instalar con PostgreSQL**](#instalacion) · [**Desarrollar y probar**](#desarrollo) · [Estado de las pruebas](https://github.com/kekoesports/FASE1/actions/workflows/ci.yml)

![Portada de FASE1 con el Open de VALORANT, los cuatro circuitos y la franja de patrocinadores](docs/guia/inicio.jpg)

<a id="demo"></a>
## Primera visita · Demo con clubes y partidos

Para enseñar la web a un compañero, empieza aquí. La demo incluye torneos abiertos, partidos en curso, resultados, noticias y cuentas de prueba. Utiliza **PGlite**, una base de datos integrada que guarda los cambios en tu equipo.

Necesitas [Git](https://git-scm.com/downloads) y [Node.js](https://nodejs.org/) 22 o 24 con npm. Usa una terminal de PowerShell, macOS o Linux. Estos comandos ejecutan la versión de pnpm que fija el proyecto, sin instalarla globalmente.

```sh
git clone https://github.com/kekoesports/FASE1.git
cd FASE1
npx --yes pnpm@10.28.0 install --frozen-lockfile
npx --yes pnpm@10.28.0 build
npx --yes pnpm@10.28.0 demo:creadores
```

Cuando la terminal indique **Ready**, abre **[Explorar FASE1](http://127.0.0.1:3001/demo)**. Los enlaces locales de esta guía funcionan mientras la aplicación esté encendida. La primera ejecución prepara los datos. No necesitas Docker, claves de terceros ni un archivo `.env` para esta demo.

| Qué quieres probar | Por dónde empezar |
| --- | --- |
| Seguir una final | Abre la [Copa Órbita](http://127.0.0.1:3001/counter-strike-2/torneos/copa-orbita?vista=cuadro#edicion). Pulsa **Ver encuentro** o **Ver acta** en el cuadro. |
| Gestionar un equipo | Entra como [capitán de KORVAX](http://127.0.0.1:3001/entrar?perfil=capitan). Revisa la convocatoria y el check-in de CS2. |
| Hablar con el rival | Abre [KVX_Rift](http://127.0.0.1:3001/entrar?perfil=korvaxJugador) y [MT_Echo](http://127.0.0.1:3001/entrar?perfil=melillaJugador) en dos perfiles de navegador distintos. En **Mi cuenta**, busca el Showmatch Órbita y abre el chat. |
| Proponer un torneo | Entra como [Pulso Live](http://127.0.0.1:3001/entrar?perfil=canal) para ver cómo se acredita el canal o como [Vega Live](http://127.0.0.1:3001/entrar?perfil=creadora) para gestionar una copa. |
| Revisar una reclamación | Entra como [Organización](http://127.0.0.1:3001/entrar?perfil=organizacion). Abre **Partidos y reclamaciones** y consulta el acta de la Copa del Estrecho. |

Pulsa **Entrar** en la pantalla de cada perfil. Para cambiar de persona, vuelve al [selector de la demo](http://127.0.0.1:3001/demo). Los clubes, resultados, cuentas y patrocinios ilustran el funcionamiento del piloto.

**Parar y volver.** Pulsa `Ctrl+C`. Para continuar otro día, ejecuta de nuevo el último comando desde la carpeta del proyecto. Los cambios se conservan en `.data/creator-cup`. Tras actualizar el código, repite la instalación y la compilación.

<a id="recorrido"></a>
## De la inscripción al acta

### 1 · El club forma su plantilla

El responsable solicita el alta del club y Organización revisa la solicitud. Una vez admitido, el club puede crear plantillas por juego y asignar capitanías. **Los jugadores entran por invitación del club.** El enlace o código se asocia a un correo y una plantilla, caduca a los siete días y se consume al aceptarlo. La capitanía puede revocarlo antes.

La ficha pública reúne la trayectoria, las plantillas, las vacantes, los creadores, los patrocinadores y la vitrina. Cada jugador tiene su propio perfil con cuentas de juego, estadísticas, trofeos, logros y firmas moderadas.

| [Clubes y plantillas](http://127.0.0.1:3001/clubes/korvax) | [Creadores y retos de comunidad](http://127.0.0.1:3001/creadores) |
| --- | --- |
| ![Ficha de KORVAX con juegos y próximos encuentros](docs/guia/club.jpg) | ![Solicitud de verificación y opciones para organizar un torneo de comunidad](docs/guia/creadores.jpg) |

### 2 · Organización publica la competición

El panel agrupa las ediciones por juego. Permite definir temporada, plazas, formato, series, fechas, reglamento y premios, y previsualizar la ficha antes de abrir las inscripciones. Los creadores verificados pueden organizar copas para su comunidad. El equipo de FASE1 conserva el arbitraje.

| Formato | Cómo avanza la competición |
| --- | --- |
| Eliminación directa | Cada serie decide quién avanza. Puede haber pases automáticos. |
| GSL de cuatro clubes | Dos victorias clasifican y dos derrotas eliminan. El partido decisivo resuelve la segunda plaza. |
| Liga de cuatro clubes | Todos se enfrentan y los dos mejores disputan la final. |
| Champions de 16 o 40 clubes | Cuatro jornadas ante rivales distintos, clasificación común, repesca y eliminatorias. Con 40 clubes, los ocho primeros pasan a octavos y los puestos 9 a 24 disputan la repesca. |

**BO1, BO3 y BO5** indican cuántos mapas o partidas puede durar una serie. Se gana al alcanzar una, dos o tres victorias, respectivamente.

| Organización · Ediciones por circuito | Vista pública · Cuadro de la Copa Órbita |
| --- | --- |
| ![Panel para crear, editar y dirigir torneos por juego](docs/guia/panel.jpg) | ![Semifinales y final con enlaces a los encuentros y actas](docs/guia/copa.jpg) |

### 3 · La capitanía confirma la asistencia

La capitanía activa del club para ese juego elige la convocatoria al inscribirse. Cuando se abre el **check-in**, confirma una vez por equipo desde la ficha del torneo o desde **Mi equipo**. Jugadores, suplentes y entrenador pueden consultar su situación. La confirmación corresponde a la capitanía.

Al cerrar el plazo, Organización publica el cuadro. El público puede seguir los cruces y resultados. Las acciones de partido dependen de la sesión, el club, el juego y el rol.

### 4 · Los equipos entran en la sala

En la hoja del encuentro se confirman los cinco titulares y, cuando corresponde, el entrenador. Las competiciones semanales permiten acordar fecha. En CS2, la sala indica quién debe vetar o elegir mapa y bloquea los turnos del rival.

![Sala de CS2 de KORVAX y Melilla Titans con el primer turno del veto y el acuerdo de horario](docs/guia/sala.jpg)

- **Coordinación.** Los participantes autorizados y el personal de arbitraje pueden consultar el chat. El historial queda en modo lectura al oficializar el resultado.
- **Retransmisión.** Un caster solicita permiso y ambas capitanías deben autorizar la emisión.
- **Resultado.** Una capitanía propone el marcador y puede aportar una captura. La rival confirma o reclama. Arbitraje revisa las pruebas, registra la resolución y los capitanes reciben el aviso.
- **CS2.** Con el [agente de servidor](integrations/cs2/README.md) configurado, la sala muestra el mapa y la presencia de jugadores. La demo usa conexiones simuladas. El piloto de Akros tampoco sustituye a un servicio de anticheat en producción.

### 5 · El resultado pasa al historial

Las actas alimentan la clasificación del circuito y la vitrina. Cuando se registran estadísticas individuales, se pueden comparar bajas, muertes, asistencias, K/D y KDA. Los miembros consultan por separado sus **kekos** y los del club, los rankings, el catálogo y el estado de cada canje.

| [Rendimiento de CS2](http://127.0.0.1:3001/counter-strike-2/estadisticas) | [Recompensas de miembros](http://127.0.0.1:3001/recompensas) |
| --- | --- |
| ![Tabla de rendimiento individual de jugadores de CS2](docs/guia/ranking.jpg) | ![Recompensas y clasificación de kekos para jugadores y clubes](docs/guia/premios.jpg) |

## Entre jornadas

| Área | Qué puedes hacer |
| --- | --- |
| Circuitos | Consultar torneos, normativa, clasificación, calendario mensual, estadísticas y notas de actualización. La demo presenta VALORANT, League of Legends, Counter-Strike 2 y Rocket League. |
| Entrenamientos | Buscar una scrim individual o con el quinteto del club. Los entrenamientos quedan fuera de la clasificación oficial. |
| Comunidad | Publicar noticias y vacantes, recibir candidaturas y descubrir creadores asociados a los clubes. |
| Emisiones y campañas | Destacar directos, descargar el kit de emisión y gestionar banners y patrocinadores por portada, juego o torneo. |
| Agente KEKO | Consultar dudas frecuentes, abrir incidencias y trasladar casos a Organización. El panel permite responder, cerrar tickets y revisar la utilidad de la ayuda. |
| Administración | Gestionar admisiones, permisos, normativa, reclamaciones, recompensas y automatizaciones. El [MCP de arbitraje](src/app/api/mcp/route.ts) ofrece una consulta de solo lectura para ADMIN sobre partidos bloqueados y sus pruebas. |

<details>
<summary>Ver la búsqueda de entrenamientos</summary>

![Selector de partida de práctica individual o con cinco jugadores del mismo club](docs/guia/scrims.jpg)

</details>

<a id="instalacion"></a>
## Instalación completa · PostgreSQL y automatizaciones

Elige esta opción para desarrollar, probar permisos o montar un piloto propio. La web y el proceso de tareas comparten PostgreSQL. **La demo del puerto 3001 conserva sus propios datos.** Usa perfiles de navegador distintos si mantienes las dos sesiones abiertas, ya que las cookies de un mismo host pueden compartirse entre puertos.

### 1. Preparar el proyecto

Si ya clonaste el repositorio y ejecutaste la instalación de la demo, continúa en el paso 2. Para una instalación nueva usa Node 22 o 24, Git y pnpm 10.28.0.

```sh
git clone https://github.com/kekoesports/FASE1.git
cd FASE1
npm install --global pnpm@10.28.0
pnpm install --frozen-lockfile
```

También puedes sustituir `pnpm` por `npx --yes pnpm@10.28.0` en los comandos siguientes.

### 2. Crear las bases locales

**Con Docker Compose**, ejecuta lo siguiente y espera hasta que PostgreSQL acepte conexiones.

```sh
docker compose up -d db
docker compose exec db pg_isready -U postgres -d fase1
```

El [Compose incluido](docker-compose.yml) publica el puerto 5432 únicamente en el equipo local y crea `fase1` y `fase1_test` al inicializar un volumen nuevo. Usa autenticación de confianza para desarrollo local. No expongas ese servicio a la red.

**Con PostgreSQL 16 instalado**, crea las dos bases con un usuario local autorizado. Ajusta las conexiones del paso 3 a tu usuario, contraseña, host y puerto.

```sh
createdb -U postgres fase1
createdb -U postgres fase1_test
```

### 3. Configurar el entorno

Copia [`.env.example`](.env.example) a `.env` en la raíz y edita la copia. Este comando sirve en PowerShell, macOS y Linux y evita sobrescribir una configuración previa.

```sh
node -e "const fs=require('node:fs'); fs.copyFileSync('.env.example','.env',fs.constants.COPYFILE_EXCL)"
```

| Variable | Valor para trabajar en local |
| --- | --- |
| `DATABASE_URL` | `postgres://postgres@127.0.0.1:5432/fase1` con el Compose incluido |
| `TEST_DATABASE_URL` | `postgres://postgres@127.0.0.1:5432/fase1_test` solo para pruebas |
| `ADMIN_EMAIL` | Un correo para iniciar sesión como Organización |
| `ADMIN_PASSWORD` | Una contraseña propia de 12 caracteres o más |

No subas `.env`, copias de seguridad ni sesiones a Git. Puedes dejar vacías las claves de proveedores externos para el primer arranque.

### 4. Crear el torneo y arrancar

```sh
pnpm db:migrate
pnpm db:pilot --primer-torneo --noticias
pnpm build
pnpm local
```

Abre la [portada](http://127.0.0.1:3000), entra en [ADMIN](http://127.0.0.1:3000/admin) con las credenciales del paso anterior y visita [Organizar torneos](http://127.0.0.1:3000/admin/torneos). En una base nueva verás el **Open Inaugural de VALORANT**, con ocho plazas, series BO3 e inscripción abierta. La opción `--primer-torneo` solo crea la edición si todavía no hay torneos.

En [Estado del sistema](http://127.0.0.1:3000/admin/sistema) comprueba la conexión, el pulso del proceso de tareas, la cola de avisos y las copias. Las tareas programadas pueden tardar unos minutos en mostrar su primera ejecución. La copia de seguridad requiere [configuración adicional](docs/operaciones-fase1.md).

Para parar la aplicación, pulsa `Ctrl+C`. Con Docker, `docker compose stop db` detiene PostgreSQL conservando el volumen. Para volver, ejecuta `docker compose start db` y después `pnpm local`.

<a id="desarrollo"></a>
## Desarrollo y pruebas

FASE1 utiliza **Next.js, React, TypeScript, Drizzle ORM y PostgreSQL**. El proceso de tareas utiliza pg-boss para programar publicaciones, partidos, avisos y otras operaciones. Para editar con recarga automática, detén `pnpm local`, abre dos terminales en el proyecto y ejecuta `pnpm dev` en una y `pnpm worker` en la otra.

| Comando | Resultado esperado |
| --- | --- |
| `pnpm typecheck` | Comprueba los tipos de TypeScript. |
| `pnpm test` | Ejecuta Vitest con una base de pruebas desechable. |
| `pnpm build` | Genera la compilación que utilizan el piloto y la demo completa. |
| `pnpm demo` | Arranca una demo reducida en el puerto 3000 con su propia base integrada. |
| `pnpm db:backup` | Genera una copia con las herramientas de PostgreSQL y `FASE1_BACKUP_DIR` configurado. |

> [!WARNING]
> Las pruebas pueden vaciar su base. Usa siempre bases distintas para la aplicación, Vitest y Playwright. Reserva `fase1_e2e` para los recorridos de navegador y sigue la [secuencia de integración continua](.github/workflows/ci.yml). Nunca apuntes `db:reset` a datos que quieras conservar.

### Si algo falla

| Síntoma | Qué revisar |
| --- | --- |
| El puerto está ocupado | La demo completa usa 3001. El piloto, el modo de desarrollo y la demo reducida comparten 3000. Detén la instancia anterior antes de cambiar de modo. |
| El panel aparece vacío | Comprueba el puerto y la identidad. El piloto empieza sin clubes admitidos. Los perfiles precargados se eligen en [la demo](http://127.0.0.1:3001/demo). |
| Faltan tablas o falla la conexión | Revisa la URL y el puerto, espera a que PostgreSQL esté listo y ejecuta `pnpm db:migrate` en la base correcta. |
| Los cambios de código no aparecen | Vuelve a ejecutar `pnpm build` antes de reiniciar `pnpm local` o `pnpm demo:creadores`. |
| No llegan avisos | Comprueba [la salud del proceso de tareas](http://127.0.0.1:3000/api/health?worker) y revisa la cola en ADMIN. |

### Para profundizar

[Colaborar](CONTRIBUTING.md) · [Arquitectura](docs/arquitectura.md) · [Operaciones y copias](docs/operaciones-fase1.md) · [Pruebas](docs/pruebas.md) · [Ensayo de 200 sesiones](docs/resistencia.md) · [Informe funcional](docs/informe-funcional-fase1.md)

Las capturas proceden de una instalación local con datos ficticios. El ensayo de resistencia incluye servidores de juego simulados. Las integraciones externas, la emisión de correo y los servidores dedicados requieren su propia configuración.

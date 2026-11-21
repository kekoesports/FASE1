# Progreso

## Hecho y probado

- Base: Next.js 16, PostgreSQL, Drizzle con migraciones SQL, tokens de RIVALES e INTERCLUBES, tipografías autoalojadas.
- Web pública: Home, portada de cada juego con sus cuatro secciones, ficha de torneo con cuadro, noticias, jugadores con vitrina, clubes con palmarés, plantilla, rivalidades y kit de marca, páginas de pie.
- Cuentas: sesiones, área privada con próximo partido, informar, confirmar o reclamar resultado, avisos e inscripción del club por el capitán.
- Panel: pendientes, noticias con borrador, programación, vista previa y destacada; patrocinadores; juegos visibles; partidos, actas, reclamaciones y retención para emisión; publicación de clasificación y trofeo de temporada; normativa; usuarios y roles.
- Núcleo: inscripción, congelación de plantilla, check-in, cuadro con cabezas de serie y BYE, resultados con propuestas, reclamaciones, callbacks, correcciones, clasificación versionada y trofeos.
- Worker con pg-boss y outbox idempotente.
- 17 pruebas de integración, 10 end to end y ensayo de carga. Ver `pruebas.md`.

## Propuesto, sin hacer

- Registro abierto de jugadores y creación de clubes desde la web (ahora los crea el seed).
- Login con Discord.
- Subida de imágenes y logos a almacenamiento S3; PDF de normativa.
- Editor de normativa y de torneos en el panel (hoy se publican, no se editan).
- Organizaciones y permisos por competición.
- Formatos doble eliminación y grupos (evaluar brackets-manager.js).
- Prueba de convivencia de Payload CMS.
- CI, Docker Compose de despliegue y copia y restauración probadas.

## Bloqueado por accesos o decisiones

- Integraciones reales con Riot Tournament API, VALORANT y MatchZy para CS2: necesitan acceso aprobado y servidores.
- Imágenes de los juegos y logotipos de patrocinadores: los aporta la organización.
- Tratamiento de menores y datos mínimos: revisar con la organización antes de abrir inscripciones reales.
- Nombre definitivo: RIVALES o INTERCLUBES.

## Siguientes tres hitos

1. Registro de jugadores y clubes, invitaciones y login con Discord.
2. Almacenamiento S3 para imágenes, logos, evidencias y PDF, con copia y restauración probadas.
3. Editor de torneos y normativa en el panel y despliegue con CI.

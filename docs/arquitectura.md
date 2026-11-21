# Arquitectura

Monolito modular en TypeScript. Un repositorio, una base PostgreSQL canónica y dos procesos desplegables.

| Proceso | Qué hace |
|---|---|
| Aplicación (`next start`) | Web pública, área privada, panel y API. Server Components y Server Actions de Next.js 16 |
| Worker (`pnpm worker`) | pg-boss programa la publicación de noticias y el inicio de partidos cada minuto; un bucle de 3 s vacía el outbox de avisos |

## Capas

| Carpeta | Contenido |
|---|---|
| `src/db/schema.ts` | Esquema Drizzle. Migraciones SQL en `drizzle/` |
| `src/lib/competition.ts` | Núcleo de competición. Única puerta para cambiar el estado oficial |
| `src/lib/notifications.ts` | Entrega idempotente del outbox |
| `src/lib/jobs.ts` | Tareas del worker |
| `src/lib/queries.ts` | Lecturas para las páginas |
| `src/lib/permissions.ts` | Matriz de permisos por rol |
| `src/app` | Páginas y acciones |

## Integridad

- **Resultado oficial en una transacción.** `applyOfficialResult` bloquea el partido (`SELECT … FOR UPDATE`), valida el marcador según la serie, guarda historial y auditoría, avanza el cuadro, cierra el torneo, concede o revoca trofeos y escribe los eventos del outbox. O todo o nada.
- **Propuestas separadas del oficial.** `result_proposals` guarda lo que informan capitanes, callbacks y árbitros. Solo `applyOfficialResult` escribe el resultado del partido.
- **Idempotencia.** Mismo resultado dos veces: sin cambios. Callback repetido: `external_id` único. Callback antiguo: se registra como ignorado. Trofeos: índice único parcial por jugador, tipo y torneo (o temporada). Avisos: `dedupe_key` único.
- **Concurrencia.** La inscripción bloquea el torneo; la última plaza no se vende dos veces. Retener y arrancar un partido bloquean la misma fila; nunca queda en juego y retenido a la vez.
- **Correcciones.** Si cambia el ganador y el cruce siguiente ya empezó, se bloquea con `PROPAGATION_BLOCKED` y se devuelve el impacto. Si es la final, se revocan los trofeos y se conceden a los correctos.
- **Clasificación publicada.** `standings_versions` guarda versiones numeradas. El público siempre ve la última publicada; el panel muestra si hay cambios sin publicar.

## Trofeos

| Tipo | Quién | Cuándo |
|---|---|---|
| Campeón de Open (oro) | Plantilla congelada del ganador de la final | Al ser oficial la final |
| Finalista de Open (plata) | Plantilla congelada del finalista | Igual |
| Campeón de temporada | Plantilla del primer clasificado en su último torneo | Acción del admin tras publicar la clasificación final; se niega si el primer puesto está compartido |

El trofeo guarda el club con el que se ganó, así que un cambio de club no lo altera.

## Modelo de datos

```
users ─ sessions
users ─ players ─ club_members ─ clubs
games ─ seasons ─ tournaments ─ registrations ─ registration_roster ─ players
                  tournaments ─ matches ─ result_proposals
                                matches ─ disputes
                                matches ─ result_history
                  rules (versionada por juego)
trophy_types ─ trophies ─ (players, clubs, tournaments | seasons)
seasons ─ standings_versions
news · sponsors · audit_log · outbox · notifications
```

Horas: `timestamptz` en UTC. Cada torneo guarda su zona IANA. La interfaz muestra la hora local del visitante.

## Privacidad

El perfil público muestra nick, club, juegos y palmarés. Nombre real, edad y contacto no se exponen. Si `is_minor` está activo, el perfil se limita a nick y palmarés con avatar genérico.

## Volver a una versión anterior

Las migraciones solo añaden. Para volver atrás sin perder actas: desplegar el código anterior sin revertir migraciones (las tablas nuevas se ignoran) y revisar `docs/progreso.md` por si alguna migración requiere un paso manual.

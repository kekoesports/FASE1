# Pruebas

Ejecutadas el 21 de noviembre de 2026 en un contenedor Linux de 2 vCPU y 8 GB, con PostgreSQL 16.15 local y Next.js 16.4 en modo producción.

## Integración (`pnpm test`, Vitest contra PostgreSQL)

| # | Caso | Esperado | Observado |
|---|---|---|---|
| 1 | Dos capitanes intentan ocupar la última plaza a la vez | Uno entra, el otro recibe `FULL` | Correcto |
| 2 | El mismo club se inscribe dos veces | `DUPLICATE` | Correcto |
| 3 | Check-in exactamente en el cierre y 1 ms después | El primero entra, el segundo `LATE` | Correcto |
| 4 | Callback dos veces y después uno antiguo | `applied`, `duplicate`, `stale`; una sola fila de historial | Correcto |
| 5 | 2–1, reclamación del rival y resolución del árbitro | Confirmar queda bloqueado; el cuadro avanza una sola vez al ganador correcto; resolver dos veces falla | Correcto |
| 6 | Corrección que cambia el ganador con el cruce siguiente empezado | `PROPAGATION_BLOCKED`; cambiar solo el marcador sí se permite | Correcto |
| 7 | Marcador imposible (3–0 en Bo3) | `SCORE` | Correcto |
| 8 | Realización retiene mientras el worker arranca el partido (5 carreras) | Nunca en juego y retenido a la vez | Correcto |
| 9 | Worker se cae tras entregar un aviso y antes de marcarlo | Al reiniciar, el jugador tiene un solo aviso | Correcto |
| 10 | Noticia programada | No se publica antes de su hora; sí después | Correcto |
| 11 | Final oficial | Un trofeo por jugador de cada plantilla congelada; reenviar el acta no duplica | Correcto |
| 12 | Corrección de la final | Trofeos revocados con aviso, concedidos al nuevo campeón, sin duplicados | Correcto |
| 13 | noa7 cambió de club | Conserva Copa de Verano con Faro Sur y Open 1 con Atalaya | Correcto |
| 14 | Trofeo de temporada con primer puesto compartido | Se niega (`TIE`) o se concede si no hay empate | Correcto |
| 15 | Ranking público tras terminar un torneo | Sigue la versión anterior hasta publicar la siguiente | Correcto |
| 16 | Permisos de staff | Contenido y resultados sí; normativa, usuarios y juegos no | Correcto |
| 17 | `BRAND` | Cambia el nombre entre RIVALES e INTERCLUBES | Correcto |

## End to end (`pnpm exec playwright test`, Chrome)

| # | Recorrido | Observado |
|---|---|---|
| 1 | Visitante: tres cards, entra en VALORANT y recorre las cuatro pestañas | Correcto |
| 2 | Staff crea noticia, previsualiza, publica como destacada; aparece en Home y en VALORANT | Correcto |
| 3 | Admin añade patrocinador con orden 3; aparece antes del 4 en la barra | Correcto |
| 4 | Admin oculta CS2: sin card y la ruta da 404; al mostrarlo vuelve | Correcto |
| 5 | Staff no ve Usuarios, se le redirige y no puede publicar normativa | Correcto |
| 6 | Un jugador no entra en el panel | Correcto |
| 7 | Árbitro resuelve la reclamación de LoL desde el panel; el cuadro deja de mostrar «En revisión» | Correcto |
| 8 | Perfil de noa7: vitrina con el club de cada trofeo y el de temporada por conseguir | Correcto |
| 9 | Perfil de un menor: solo nick y palmarés | Correcto |
| 10 | Clasificación pública: versión oficial n.º 2 y desglose de 170 puntos | Correcto |

## Carga (`pnpm tsx scripts/carga.ts`)

Hipótesis sin datos reales: open de 64 equipos, check-in en el último minuto y 32 partidos a la vez.

| Fase | Total | p50 | p95 | Errores |
|---|---|---|---|---|
| 70 clubes se inscriben a la vez para 64 plazas | 196 ms | 122 ms | 195 ms | 6 `FULL` (esperados) |
| 64 check-in en el último minuto | 74 ms | 44 ms | 73 ms | 0 |
| 32 partidos, los dos capitanes informan a la vez (64 transacciones) | 229 ms | 139 ms | 225 ms | 0 |

Resultado: 32 partidos oficiales y 16 cruces de segunda ronda completos, sin conflictos. Mide el núcleo contra la base, no el tráfico HTTP. El dato real que cambiaría la estimación: visitas simultáneas en directo y número de torneos a la vez en un fin de semana.

## Pendiente de probar

- Copia y restauración de la base con evidencias (requiere el almacenamiento S3).
- Un árbitro operando un torneo de otra organización: el modelo aún no tiene organizaciones.
- Recorrido completo de capitán en la interfaz (informar, confirmar, reclamar); está cubierto en integración.
- Auditoría de accesibilidad automatizada y LCP en móvil.

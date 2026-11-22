# Dependencias

Versiones instaladas el 21 de noviembre de 2026.

| Componente | Versión | Licencia | Uso | Alternativa |
|---|---|---|---|---|
| Next.js | 16.4.6 | MIT | Aplicación, rutas, Server Actions | Remix |
| brackets-viewer | 1.9.1 | MIT | Visor local del cuadro con enlaces a chat y acta | Cuadro HTML de respaldo |
| React | 19.3.1 | MIT | Interfaz | — |
| PostgreSQL | 16.15 | PostgreSQL | Base canónica | — |
| drizzle-orm / drizzle-kit | 0.45.4 / 0.31.11 | Apache-2.0 | Esquema, consultas, migraciones SQL | Kysely |
| postgres (postgres.js) | 4.1.1 | Unlicense | Driver | pg |
| pg-boss | 12.39.0 | MIT | Tareas programadas del worker | Graphile Worker |
| Tailwind CSS | 4.3.5 | MIT | Tokens y estilos | CSS Modules |
| @fontsource/archivo, ibm-plex-mono | 5.x | OFL-1.1 | Tipografías servidas desde el sitio | Google Fonts |
| lucide-react | 1.77.0 | ISC | Iconos | — |
| zod | 4.6.7 | MIT | Validación | — |
| Vitest | 5.1.1 | MIT | Pruebas de integración | Jest |
| @playwright/test | instalado | Apache-2.0 | Pruebas end to end | Cypress |
| TypeScript | 5.9 | Apache-2.0 | Tipos. Se fija 5.9 porque TS 7 aún no encaja con la comprobación de tipos de Next | — |

## Evaluadas y no incorporadas todavía

| Pieza | Motivo |
|---|---|
| Payload CMS | El panel se ha hecho a medida con Server Actions para mantener un solo esquema Drizzle y una sola autenticación. Queda pendiente la prueba de convivencia que pedía el encargo |
| brackets-manager.js | El motor de eliminación directa sigue en FASE1. El gestor externo queda en evaluación para doble eliminación y grupos |
| shadcn/ui | Los componentes son propios sobre los mismos tokens; se puede migrar componente a componente |
| Auth.js | Sesiones propias en base de datos con scrypt. Login con Discord pendiente |

La revisión del 22 de noviembre amplía la evaluación a ocho herramientas y concreta los pilotos de cuadros, estadísticas de CS2 y emisión para creadores. [Comparativa de herramientas de competición](herramientas-competicion.md)

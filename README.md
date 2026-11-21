# RIVALES · Liga de clubes amateur

Web pública, cuentas de jugadores y capitanes, panel de administración y núcleo de competición para League of Legends, Counter-Strike 2 y VALORANT. PUBG MOBILE existe en el modelo, pero está oculto desde el panel.

El nombre es configurable: `BRAND=rivales` (por defecto) o `BRAND=interclubes` cambia nombre y logotipo en toda la web.

Todos los clubes, jugadores, resultados, noticias y patrocinadores son **datos de demostración**. No hay integraciones reales con Riot ni con servidores de CS2 en esta entrega.

## Probarlo en tu ordenador (sin instalar base de datos)

1. Instala Node.js LTS desde https://nodejs.org si no lo tienes.
2. Descomprime el proyecto.
3. Doble clic en `Iniciar-Windows.bat` (Windows) o `Iniciar-Mac.command` (Mac; si macOS lo bloquea: clic derecho › Abrir).
4. La primera vez instala dependencias y prepara los datos (unos minutos). Se abre http://localhost:3000.

La demo usa PostgreSQL integrado (PGlite) en la carpeta `.data`. Para empezar de cero: `npm run demo:reset`.

## Arranque para desarrollo

Requisitos: Node 22, pnpm 10 y PostgreSQL 16 (local o `docker compose up -d`).

```bash
cp .env.example .env
pnpm install
pnpm db:reset      # vacía la base, aplica migraciones y siembra los datos de ejemplo
pnpm dev           # aplicación en http://localhost:3000
pnpm worker        # segundo proceso: noticias programadas, inicio de partidos y avisos
```

Cuentas de demostración:

| Rol | Correo | Contraseña |
|---|---|---|
| Admin | admin@rivales.test | Admin1234! |
| Staff | staff@rivales.test | Staff1234! |
| Capitán de Atalaya (VALORANT) | vega@rivales.test | Vega1234! |
| Jugador con trofeos | noa7@rivales.test | Noa71234! |

## Pruebas

```bash
pnpm test                                   # 17 pruebas de integración contra PostgreSQL (base rivales_test)
pnpm db:reset && pnpm build && pnpm start   # app en modo producción
CHROME_PATH=/usr/bin/google-chrome pnpm exec playwright test   # 10 recorridos end to end
pnpm tsx scripts/carga.ts                   # ensayo de carga del open de 64 equipos
```

Detalle de cada caso y resultados en [`docs/pruebas.md`](docs/pruebas.md).

## Qué hay dentro

| Ruta | Página |
|---|---|
| `/` | Home: cards de juego, patrocinadores y noticias |
| `/[juego]` | Portada del juego con Torneos Open, Normativa, Clasificación y Calendario |
| `/[juego]/torneos/[slug]` | Ficha de torneo con cuadro |
| `/jugadores/[nick]` | Perfil con vitrina de trofeos |
| `/clubes/[slug]` | Ficha de club: palmarés, plantilla, rivalidades y kit de marca |
| `/cuenta` | Área privada: próximo partido, informar, confirmar o reclamar resultado, avisos |
| `/admin` | Panel: noticias, patrocinadores, juegos, partidos y reclamaciones, clasificación, normativa, usuarios |
| `/api/health` y `/api/health?ready` | Salud y disponibilidad, con antigüedad del outbox y de las reclamaciones |

Arquitectura y modelo de datos en [`docs/arquitectura.md`](docs/arquitectura.md). Dependencias en [`docs/dependencias.md`](docs/dependencias.md). Estado del trabajo en [`docs/progreso.md`](docs/progreso.md).

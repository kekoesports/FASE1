# Plataforma de clubes · Prompt end to end

Prompt de desarrollo para Claude Code con **Claude Opus 5.5**. Antes de empezar, en la sesión de Claude Code ejecuta `/model claude-opus-5-5` (o arranca con `claude --model claude-opus-5-5`). Entrega el archivo completo al agente con acceso al repositorio y añade al repo, en `docs/`, el encargo técnico «Plataforma de competiciones GGTech · 2027» como referencia del núcleo de competición.

Sustituye al prompt «Web pública y panel de administración» y lo amplía con perfiles de jugador, trofeos y la nueva identidad.

## Encargo

Actúa como responsable técnico y de producto de una liga de clubes amateur de esports. Construye de principio a fin, en un solo repositorio, la web pública, las cuentas de jugadores y clubes, el panel de administración y el núcleo de competición que los alimenta. Tres juegos: League of Legends, Counter-Strike 2 y VALORANT. PUBG MOBILE queda fuera, pero el modelo de juegos debe permitir activarlo más adelante desde el panel.

Escribe la interfaz, la documentación y los ejemplos en español de España. Trabaja por hitos, deja cada uno ejecutable y verificado antes de pasar al siguiente, y lleva un registro corto en `docs/progreso.md` con lo hecho, lo probado y lo pendiente.

### 0. Contexto del proyecto

La liga nace de una asociación de clubes amateur cuyo código de convivencia pide tres cosas que el producto debe reflejar: igualdad entre clubes (ningún club destaca por tamaño o audiencia), rivalidades que generen afición y no conflictos, y uso correcto de la identidad de cada club (logotipos buenos y bien nombrados). Traduce eso en decisiones: listados de clubes por orden alfabético, historial de enfrentamientos visible y un kit de marca descargable por club.

### 1. Identidad

El nombre no está cerrado. Hay dos candidatos y el producto debe poder cambiar de uno a otro con una sola línea de configuración (`BRAND=rivales | interclubes`), sin tocar componentes.

| Candidato | Símbolo | Palabra |
|---|---|---|
| **RIVALES** (por defecto) | Dos trazos que se encaran y forman una V de «versus» | «RIVALES» en Archivo 800, espaciado 0.08em |
| INTERCLUBES | Dos cuadrados redondeados que se solapan | «INTER» en Archivo 500 y «CLUBES» en 800 |

Símbolo de RIVALES sobre fondo oscuro:

```html
<svg viewBox="0 0 44 44" role="img" aria-label="RIVALES">
  <polygon points="2,6 11,6 21,38 12,38" fill="#2EE6C5"/>
  <polygon points="42,6 33,6 23,38 32,38" fill="#F2F0EB"/>
</svg>
```

Sobre fondo claro: trazo izquierdo `#0F9E87`, derecho `#111216`. Icono de aplicación: fondo `#2EE6C5` y los dos trazos en `#111216`.

Símbolo de INTERCLUBES (recoloreado a la paleta nueva):

```html
<svg viewBox="0 0 44 44" role="img" aria-label="INTERCLUBES">
  <rect x="2" y="2" width="26" height="26" rx="6" fill="#2EE6C5"/>
  <rect x="16" y="16" width="26" height="26" rx="6" fill="#F2F0EB"/>
  <path d="M22 16H28V22A6 6 0 0 1 22 28H16V22A6 6 0 0 1 22 16Z" fill="#111216"/>
</svg>
```

### 2. Sistema visual

Tema oscuro grafito. No uses azul como color de marca.

| Token | Valor | Uso |
|---|---|---|
| `bg` | `#111216` | Página |
| `bg-raised` | `#16171C` | Cabecera secundaria, pie, bandas |
| `surface` | `#1C1E24` | Cards y bloques |
| `surface-2` | `#24272F` | Elementos dentro de cards |
| `line` | `#30333C` | Bordes y separadores |
| `text` | `#F2F0EB` | Texto principal |
| `text-muted` | `#A6A9B2` | Texto secundario |
| `brand` | `#2EE6C5` (texto encima `#111216`) | Enlaces, foco, botones de la liga |
| `warn` | `#FFB534` | Pendiente, en revisión |
| `gold` | `#E8B04B` (sombra `#C08A2E`) | Campeón |
| `silver` | `#C9CDD4` (sombra `#8E939C`) | Finalista |
| `game-lol` | `#C9A45C` | Acento de League of Legends |
| `game-cs2` | `#F08A24` | Acento de Counter-Strike 2 |
| `game-val` | `#FF4655` | Acento de VALORANT |

- Tipografía: Archivo (500, 600, 800) para todo el texto y titulares; IBM Plex Mono (500, 600) para horas, marcadores, etiquetas y cifras. Servidas desde el propio sitio.
- Titulares en mayúsculas, peso 800, tamaño grande y fluido con `clamp()`. Los títulos de sección terminan en un punto en color `brand`.
- El acento de cada juego se aplica con `data-game="val"` en el contenedor de su sección y tiñe portada, pestaña activa, botones y gráficos de ese juego.
- Los estados se distinguen por forma además de por color: en juego (relleno con punto), en revisión (borde `warn` e icono de aviso), oficial (borde e icono de check), programado (solo texto), retenido para emisión (borde discontinuo), borrador (borde discontinuo).
- Sin emoji, sin degradados decorativos, sin tarjetas con borde lateral de color.
- Accesibilidad: contraste 4.5:1, navegación completa por teclado, foco visible en `brand`, áreas táctiles de 44 px, texto alternativo obligatorio en cada imagen subida, `prefers-reduced-motion` respetado.
- Diseña primero para móvil. Comprueba 390, 768 y 1440 px.

### 3. Mapa del sitio

| Ruta | Página |
|---|---|
| `/` | Home |
| `/[juego]` | Portada del juego |
| `/[juego]/torneos` y `/[juego]/torneos/[slug]` | Torneos Open y ficha de torneo con cuadro |
| `/[juego]/normativa` | Normativa versionada |
| `/[juego]/clasificacion` | Clasificación de temporada |
| `/[juego]/calendario` | Calendario |
| `/noticias` y `/noticias/[slug]` | Noticias |
| `/jugadores` y `/jugadores/[nick]` | Buscador y perfil de jugador |
| `/clubes` y `/clubes/[slug]` | Directorio y ficha de club |
| `/cuenta` | Área privada del jugador y del capitán |
| `/admin` | Panel de administración |

Los juegos son registros en base de datos, no rutas escritas a mano.

### 4. Páginas públicas

**Home**, en este orden:
1. Cabecera: logotipo, los tres juegos, Noticias, Jugadores y «Acceso clubes».
2. Cards de juego como protagonista de la primera pantalla: grandes, verticales, imagen a sangre teñida con el acento del juego, nombre, una línea de estado («Inscripción abierta · Open 3», «Open 2 en juego», «Próximo open: sábado 10 abr»), accesos a sus cuatro secciones y botón «Entrar» en el color del juego. Reacción suave al pasar el cursor. En móvil se apilan o se deslizan con ajuste por card.
3. Barra de patrocinadores: logotipos en un solo tono, enlazados, ordenados por nivel y orden del panel. Si no caben, bucle que se detiene al pasar el cursor.
4. Noticias: una destacada grande con imagen y entradilla y cuatro recientes con miniatura, etiqueta de juego y fecha.
5. Pie: normativa general, código de convivencia, contacto y redes.

**Portada de juego.** Cabecera a sangre con la imagen del juego y su nombre a gran tamaño. Subnavegación fija con cuatro pestañas en mayúsculas: **TORNEOS OPEN · NORMATIVA · CLASIFICACIÓN · CALENDARIO**. Debajo: el próximo open con fechas, formato, barra de plazas ocupadas y botón «Inscribir a mi club»; los cinco primeros de la clasificación; los próximos partidos; el índice de la normativa vigente con descarga en PDF; y las noticias del juego.

- **Torneos Open:** cards por estado (inscripción abierta, en juego, finalizados). Ficha con fechas, formato, plazas, inscritos, cuadro y resultados.
- **Normativa:** documento versionado con índice lateral, buscador, fecha de entrada en vigor y PDF.
- **Clasificación:** tabla de temporada con logotipo de club, desglose por torneo al abrir una fila y criterio que resolvió cada empate. Indica qué versión es la oficial y cuándo se publicó; el público ve la última publicada hasta la siguiente.
- **Calendario:** lista por día con filtro por torneo, estado de cada partido y hora local del visitante.

**Perfil de jugador** (`/jugadores/[nick]`):
- Cabecera con avatar, nick a gran tamaño, juego principal, club actual y fecha de alta en la liga.
- Tres cifras: títulos, finales y torneos jugados.
- **Vitrina de trofeos:** una balda con los trofeos dibujados como copas SVG. Oro para campeón, plata para finalista y un trofeo mayor para campeón de temporada. Cada trofeo lleva tipo, torneo, juego, fecha y el club con el que se ganó. Los trofeos de temporada aún en juego se muestran en contorno discontinuo como «Por conseguir».
- Historial de torneos con resultado, y clubes por los que ha pasado.
- Privacidad: el perfil público muestra solo nick, avatar, club, juegos y palmarés. Nombre real, edad, correo y cuentas de juego quedan privados por defecto. Si el jugador es menor, el perfil público se limita a nick y palmarés y el avatar es el genérico salvo autorización registrada.

**Ficha de club:** logo, juegos, plantilla actual por juego, palmarés del club, rivalidades (historial de cruces con cada club) y kit de marca descargable (logo SVG, versiones sobre oscuro y claro, colores y cuentas oficiales).

### 5. Trofeos y premios

Los trofeos son consecuencia del resultado oficial, nunca se conceden a mano salvo por un admin con motivo registrado.

| Trofeo | Se concede a | Cuándo |
|---|---|---|
| Campeón de Open (oro) | Cada jugador de la plantilla congelada del club ganador | Al ser oficial el resultado de la final |
| Finalista de Open (plata) | Cada jugador de la plantilla del club finalista | Igual |
| Campeón de temporada (trofeo mayor) | Plantilla del club campeón de la clasificación final | Al publicar la clasificación final de temporada |

Reglas:
- Se calcula en la misma transacción que confirma el acta de la final o publica la clasificación final. Restricción única por jugador, torneo y tipo: reprocesar nunca duplica.
- Se otorga a quien estaba en la plantilla congelada de esa inscripción, titulares y suplentes, aunque luego cambie de club. El trofeo guarda el club con el que se ganó.
- Si un árbitro corrige el resultado de una final, los trofeos afectados se revocan y se conceden a quien corresponda, con historial. El perfil no muestra trofeos revocados.
- Al ganar un trofeo, el jugador recibe un aviso en su área privada.
- El catálogo de trofeos es configurable desde el panel (nombre, nivel, imagen o color, regla), para añadir más adelante otros como MVP de la final.

### 6. Cuentas y área privada

- Registro con correo y verificación. Opcional, iniciar sesión con Discord.
- Un jugador crea su perfil (nick, avatar, juegos, IDs de juego privadas) y pertenece como mucho a un club por juego a la vez.
- Un capitán crea su club, invita jugadores, gestiona la plantilla e inscribe al club en torneos. La plantilla se congela al cerrar la inscripción.
- `/cuenta` muestra: próximo partido con acción pendiente y plazo, invitaciones, trofeos nuevos y datos personales.
- Antes de abrir inscripciones reales, revisa con la organización los datos mínimos y el tratamiento de menores. Deja el flujo de consentimiento parental preparado y desactivado por configuración.

### 7. Panel de administración

Roles: **admin** (todo, incluidos usuarios, juegos, patrocinadores, catálogo de trofeos y publicación de normativa y clasificaciones) y **staff** (noticias, torneos, calendario, resultados y borradores de normativa). Un staff no puede publicar normativa ni gestionar usuarios.

| Colección | Campos clave |
|---|---|
| Noticias | Título, entradilla, cuerpo, portada con texto alternativo, juego, destacada, estado (borrador, programada, publicada), autor, fecha |
| Patrocinadores | Nombre, logo para oscuro y claro, enlace, nivel, orden, activo, vigencia |
| Juegos | Nombre, slug, imagen, acento, orden, visible |
| Torneos Open | Juego, nombre, fechas, formato, plazas, estado, inscripción, versión de normativa, emisión |
| Partidos | Torneo, equipos, fecha y hora, estado, resultado, acta, evidencias |
| Normativa | Juego, versión, cuerpo, entrada en vigor, PDF |
| Clubes y jugadores | Altas, verificación, sanciones, kit de marca |
| Trofeos | Catálogo, concesiones, revocaciones con motivo |
| Usuarios | Alta, baja, rol |

Portada del panel: lo pendiente (noticias sin publicar, torneos con inscripción abierta, partidos jugados sin resultado, reclamaciones abiertas). Borrador y vista previa antes de publicar, publicación programada, historial de versiones, registro de quién cambió qué y actualización inmediata de la web al publicar.

### 8. Núcleo de competición

Sigue el encargo técnico de `docs/` sin PUBG MOBILE. Lo imprescindible para este proyecto:
- Dominio: organización → temporada → torneo → fase → encuentro → mapa o partida. Cada fase declara su formato. Puntos de partida, clasificación de fase y puntos de temporada separados.
- Estados con transiciones válidas para inscripción, check-in, preparación del encuentro y resultado oficial. UTC en base de datos, zona del evento para plazos, hora local en la interfaz.
- Propuestas de resultado separadas del resultado oficial. Una transacción confirma el acta, avanza el cuadro, actualiza la clasificación, concede o revoca trofeos y encola las notificaciones. Idempotencia y control de concurrencia en inscripciones, resultados y trofeos.
- Reclamación del rival desde el partido, que entra en la cola del árbitro con marcador, evidencia y equipos afectados.
- Realización puede retener un encuentro para emisión.
- Integraciones con Riot y servidores de CS2 detrás de adaptadores; en esta entrega funcionan en modo manual y simulado, marcados como tales.

### 9. Pila técnica

Comprueba antes la última versión estable, la licencia y la compatibilidad de cada pieza, y deja en `docs/dependencias.md` una tabla con componente, versión, fecha, enlace, licencia y uso.

| Pieza | Uso |
|---|---|
| TypeScript, Next.js 16 (App Router), React | Aplicación y API |
| PostgreSQL y Drizzle con migraciones SQL | Base canónica |
| Payload CMS con adaptador de PostgreSQL | Panel y contenido. Antes, prueba de convivencia con el esquema Drizzle: esquema de PostgreSQL propio y migraciones separadas. Si falla, panel a medida con shadcn/ui y TanStack Table, documentando el motivo |
| Worker Node con pg-boss | Recordatorios, publicación programada, notificaciones y reintentos |
| Almacenamiento compatible con S3 | Imágenes, evidencias y PDF |
| Tailwind CSS v4 y shadcn/ui | Tokens y componentes |
| Lucide, Motion, Embla Carousel | Iconos, animación y carruseles |
| brackets-manager.js y brackets-viewer.js | Lógica y dibujo del cuadro |
| TanStack Table | Clasificación y tablas del panel |
| Auth.js o la autenticación de Payload | Cuentas; elige una sola y justifícalo |
| Storybook | Catálogo de componentes y estados, incluida la vitrina |
| Vitest y Playwright | Pruebas unitarias, de integración y end to end |

Dos procesos desplegables: aplicación y worker. Cualquier servicio adicional se justifica con una limitación demostrada.

### 10. Imágenes y marcas de terceros

Las imágenes de cada juego y los logotipos de patrocinadores los aportará la organización. Hasta entonces usa marcadores rotulados («IMAGEN · VALORANT», «PATROCINADOR 1») sobre el color del juego. No dibujes logotipos de juegos ni de patrocinadores y no enlaces imágenes de terceros.

### 11. Hitos

1. **Base.** Repo, arranque local con un comando (`docker compose up` y `pnpm dev`), `.env.example`, tokens, tipografías, logotipos de ambas marcas, Storybook y CI.
2. **Web pública con datos de ejemplo.** Home, portada de juego y sus cuatro secciones, noticias, clubes y perfil de jugador con vitrina.
3. **Panel.** Colecciones, roles, publicación y vista previa.
4. **Cuentas.** Registro, perfil, club, invitaciones, inscripción y congelación de plantilla.
5. **Competición.** Torneo de 8 clubes en eliminación simple Bo3: check-in, cuadro, resultado, reclamación, resolución, avance único, clasificación y trofeos.
6. **Pulido.** Accesibilidad, rendimiento, estados vacíos, sin conexión, retraso y resultado corregido.

### 12. Comprobación end to end

Deja cada caso como test de Playwright o de integración, con resultado esperado y observado en `docs/pruebas.md`:

1. Un visitante entra en la Home, ve las tres cards, pulsa VALORANT y navega por las cuatro pestañas.
2. Un staff crea una noticia de VALORANT, la previsualiza, la programa y aparece a su hora en la Home y en el juego.
3. Un admin añade un patrocinador y aparece en la barra en el orden indicado.
4. Un admin oculta Counter-Strike 2: desaparecen su card, su menú y sus rutas. Lo muestra y regresan.
5. Un staff intenta publicar normativa o gestionar usuarios y se le impide.
6. Un jugador se registra, crea su perfil, acepta la invitación de un club y su capitán inscribe al club.
7. Dos capitanes intentan ocupar la última plaza a la vez: solo uno entra.
8. Se juega el torneo de ejemplo. Al ser oficial la final, cada jugador de las plantillas congeladas del campeón y del finalista recibe su trofeo una sola vez, y aparece en su vitrina con el club correcto.
9. El rival reclama un resultado, el árbitro lo corrige y el cuadro avanza una sola vez al equipo correcto.
10. Se corrige el resultado de la final: los trofeos se revocan y se conceden a los correctos, sin duplicados.
11. Un jugador cambia de club y conserva sus trofeos con el club original.
12. Un perfil de menor solo muestra nick y palmarés.
13. Se reinicia el worker con una notificación de trofeo pendiente: se envía una sola vez.
14. La clasificación pública sigue mostrando la última versión publicada hasta la siguiente publicación.
15. Cambiar `BRAND` de `rivales` a `interclubes` cambia nombre y logotipo en toda la web sin otros cambios.
16. Capturas de Home, portada de juego, perfil y panel a 390, 768 y 1440 px; informe de accesibilidad y LCP por debajo de 2,5 s en móvil.

### 13. Qué tienes que devolver

Código ejecutable, guía corta para arrancar y recorrer los casos desde cero, arquitectura y modelo de datos en `docs/`, tabla de dependencias, resultados de las pruebas, capturas, lista de marcadores por sustituir y los tres siguientes pasos priorizados. Diferencia lo probado, lo propuesto y lo bloqueado. Nunca presentes datos de ejemplo o integraciones simuladas como reales.

**Fin del encargo.**

## Referencias para el agente

Consulta del 21 de noviembre de 2026. Comprueba versiones y licencias al empezar.

| Tema | Fuente |
|---|---|
| Next.js | [Blog y versiones](https://nextjs.org/blog) |
| shadcn/ui | [Registro de cambios](https://ui.shadcn.com/docs/changelog) |
| Payload CMS | [Repositorio](https://github.com/payloadcms/payload) |
| Cuadros | [brackets-manager.js](https://github.com/Drarig29/brackets-manager.js) y [brackets-viewer.js](https://github.com/Drarig29/brackets-viewer.js) |
| Trabajos asíncronos | [pg-boss](https://github.com/timgit/pg-boss) |
| Riot | [Documentación para desarrolladores](https://developer.riotgames.com/docs/lol) |
| Diseño de referencia | Lienzo «Plataforma de clubes · estructura visual», página «Propuesta B · RIVALES» |

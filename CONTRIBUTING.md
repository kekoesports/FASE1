# Trabajar en FASE1

## Preparar el equipo

Usa Node 22 o 24, pnpm 10.28.0 y PostgreSQL 16. Para una primera visita, instala las dependencias con `pnpm install --frozen-lockfile` y ejecuta `pnpm demo` en local con datos ficticios. El [README](README.md) explica el arranque completo y la configuración del proceso de tareas.

Para desarrollar con PostgreSQL, copia `.env.example` a `.env` y utiliza una base local propia. Separa la aplicación, las pruebas automáticas y Playwright. Las pruebas pueden vaciar su base. Nunca apuntes una suite a un piloto compartido, producción o una copia con datos de personas reales.

## Entregar cambios

1. Crea una rama desde la última versión de main. Describe el problema, los roles afectados y los pasos para reproducirlo.
2. Lee las instrucciones de AGENTS.md. Si cambias permisos, cubre el caso de otro club y el de un usuario sin sesión. Si cambias un resultado o un pago en kekos, prueba también el reintento.
3. Ejecuta `pnpm typecheck`, `pnpm test` con TEST_DATABASE_URL desechable y `pnpm build`. Para los recorridos completos sigue el flujo de .github/workflows. La [simulación de resistencia](docs/resistencia.md) es opcional y requiere una hora.
4. Abre una PR con el resultado de las pruebas, las migraciones y, si cambia la interfaz, capturas sin información personal. Pide revisión antes de fusionar.

## Compartir con compañeros

Invita a cada compañero desde GitHub con su propia cuenta y el acceso que necesite. No compartas archivos .env, cookies de sesión, bases de datos, claves ni capturas de usuarios reales. Comunica incidencias de seguridad por un canal privado a los responsables del repositorio.

Antes de abrir el repositorio al público, revisa por separado los derechos de distribución de las fotografías, marcas, mapas, documentos y materiales de premios. Revisa también los vídeos y capturas de QA, los metadatos de autoría y el historial de todas las ramas. El equipo debe decidir qué licencia aplica al código y qué recursos quedan fuera.

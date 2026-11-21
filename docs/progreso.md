# Estado del piloto FASE1

El piloto local arranca con un organizador, el catálogo de juegos y un Open Inaugural de VALORANT. El torneo está abierto. Las cuentas y resultados usados para las pruebas viven en bases desechables independientes.

## Qué se ha comprobado

- Compilación de producción y TypeScript sobre Windows con PostgreSQL 16.
- 21 pruebas de Vitest, incluidas la última plaza concurrente, la capitanía acotada al juego, el check-in fuera de fase, un empate en la clasificación final y la protección de la siguiente ronda al revisar un acta.
- 11 recorridos de navegador. El recorrido nuevo prepara cuatro clubes y veinte jugadores desde la web, tramita una ausencia, un pase automático y una reclamación, completa la final y publica la clasificación. También comprueba el trofeo de temporada y la creación de una segunda competición.
- Restauración de una copia de la base de prueba con `pg_dump -Fc` y `pg_restore` en otra base. Coincidieron dos entradas del historial de resultados, quince trofeos, una reclamación y una versión de clasificación.
- Portada verificada en escritorio de 1440 píxeles y móvil de 390 píxeles. La imagen de arena se sirve en WebP desde el proyecto.

El piloto usa una organización, arbitraje manual y eliminación simple. Las evidencias de una reclamación se registran como texto o referencia. Las integraciones con proveedores de juego, la carga de archivos, la verificación de correo y la explotación pública quedan fuera del alcance entregado.

El procedimiento de operación está en el [README](../README.md). Los encargos originales y el informe de pruebas de la base de Claude se conservan como material histórico.

# Operaciones de FASE1

## Arranque y despliegue

1. Instalar con pnpm 10.28.0 y el lockfile congelado. Compilar con pnpm build. El proceso de compilación no necesita los datos de producción.
2. Conservar una copia recuperable. Aplicar pnpm db:migrate al PostgreSQL correcto antes del cambio. La migración 0039 añade columnas y tablas sin eliminar datos.
3. Configurar DATABASE_URL para la web y el worker. Desactivar los modos de demo en producción. Usar cuentas de base con permisos acotados. Arrancar pnpm start y pnpm worker como servicios supervisados separados. No solapar workers antiguos con los nuevos durante la actualización.
4. Si hay que revertir, detener ambos procesos, volver al artefacto anterior y mantener la migración aditiva. Revisar la cola antes de habilitar los consumidores. El consumidor antiguo ignora los aplazamientos.
5. Conservar las demos en un equipo local aislado. Sus cuentas ficticias nunca deben publicarse.

## Vigilancia

- /api/health comprueba el proceso. /api/health?ready exige acceso a la base y columnas de operaciones. /api/health?worker devuelve 503 sin un ciclo correcto reciente en 90 segundos. Consultarlo desde un monitor independiente cada 15 segundos con aviso al responsable de guardia. Pendiente de conectar el canal real.
- ADMIN → Estado del sistema se actualiza cada 15 segundos mientras está visible. Un pulso correcto no garantiza la entrega a terceros. Revisar también el último ciclo de cada tarea y los errores de los proveedores.
- Ante una caída, verificar conexión, migraciones y registros. Recuperar el worker y comprobar el descenso de la cola antes de repetir operaciones. Los eventos se reservan durante 60 segundos. Después de un fallo se espera de 5 segundos a 5 minutos. Tras diez intentos se apartan. Corregir la causa, pulsar Reintentar y verificar el historial y el resultado. La operación conserva la clave de deduplicación y registra el actor. No genera un nuevo canje ni modifica actas.
- Las reservas de CS2 se cuentan desde la base. No equivalen a capacidad ni a conectividad de un servidor.

## Copias y simulacro

- Instalar pg_dump y pg_restore compatibles. Montar fuera del proyecto una carpeta privada cifrada y con retención. Definir FASE1_BACKUP_DIR con su ruta absoluta existente en el worker. Configurar replicación externa y archivado continuo en el proveedor antes de una jornada real.
- pnpm db:backup genera un archivo personalizado, comprueba su índice y lo renombra al finalizar. El worker lo programa a las 03:15 UTC. Sin ruta no se programa una nueva tarea. El panel avisa si faltan copias correctas de las últimas 26 horas. El registro acredita creación e índice, no existencia posterior, cifrado o restaurabilidad.
- Para ensayar, crear otra base vacía y aislada sin worker, correo ni integraciones. Usar pg_restore --exit-on-error -d BASE_DE_ENSAYO ARCHIVO.dump con la conexión local de prueba. Comparar contra el instante de la copia, revisar partidos, saldos, actas y notificaciones. No iniciar consumidores sobre una restauración con avisos pendientes hasta reconciliar entregas. Cronometrar la recuperación.
- CI verifica una restauración de datos ficticios y compara el contenido de los partidos. No sustituye una prueba de recuperación del servicio completo.

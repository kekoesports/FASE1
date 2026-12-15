# Resistencia de Champions CS2

Este ensayo requiere PostgreSQL local y una compilación de producción. Usa únicamente una base nueva llamada `fase1_resistencia` en 127.0.0.1. Exporta DATABASE_URL en cada terminal con la conexión a esa base. Deja sin configurar los servicios externos y CS2_SERVER_ADDRESS. Mantén la aplicación, las copias y sus sesiones de prueba en el equipo local. No arranques el worker durante esta simulación.

## Preparar la jornada

Ejecuta estos comandos una vez, desde la raíz y con las dependencias instaladas. Para repetir el ensayo utiliza una base nueva y guarda los registros anteriores por separado.

```sh
pnpm db:migrate
pnpm exec tsx scripts/qa-champions-load.ts setup
pnpm exec tsx scripts/qa-champions-load.ts check
pnpm exec tsx scripts/qa-champions-load.ts chat
pnpm build
pnpm exec next start -H 127.0.0.1 -p 3140
```

La primera fase carga datos ficticios. Las siguientes confirman asistencia dos veces por equipo, publican el cuadro, fijan las alineaciones, simulan los vetos y generan 200 mensajes con reintentos. El servidor de juego se simula mediante lecturas de presencia. La web y PostgreSQL son reales. Para medir solo un minuto puedes usar `pnpm exec tsx scripts/qa-champions-load.ts webMinute`.

## Ejecutar la hora

En otra terminal, ejecuta `pnpm exec tsx scripts/qa-champions-soak.ts`. Verifica el inicio con 200 jugadores y 20 salas. Cada usuario solicita el HTML autenticado de su sala cada seis segundos y lee el chat mediante el servicio interno cada cuatro segundos. Se reparten los inicios a lo largo del intervalo. Son 120.000 solicitudes HTTP y 180.000 lecturas de servicio. No se simulan 200 navegadores completos, el tráfico del motor de juego ni los proveedores externos.

En una tercera terminal, durante los primeros diez minutos, ejecuta en orden los siguientes pasos. Los comandos de incidencias usan el prefijo `pnpm exec tsx scripts/qa-recovery.ts` seguido de una acción.

1. `lost 4` desconecta un jugador de la quinta sala. Comprueba el 9/10. Espera más de 45 segundos sin enviar muestras y verifica el aviso de señal desactualizada. `return 4` restablece los diez y conserva el mapa.
2. `review` presenta resultados y abre tres reclamaciones. Repite la apertura y comprueba el rechazo.
3. Detén solo el proceso de Next de la primera terminal con Ctrl+C. Tras unos segundos, vuelve a ejecutar el mismo comando de arranque en el puerto 3140. No reinicies PostgreSQL. Comprueba que se recupera /api/health y que las reclamaciones continúan abiertas. Registra las horas de inicio y fin de cada corte.
4. `resolve` aplica tres decisiones arbitrales, verifica el rechazo de la segunda resolución y exige una única entrada de historial por partido.
5. `cycles` simula 48 minutos de señales de los 17 partidos restantes. En cada sala desconecta un jugador, lo reincorpora, interrumpe la telemetría durante un minuto, intenta enviar una lectura antigua y recupera la señal. Reenvía un mensaje dos veces con el mismo identificador. Se exige un solo registro.
6. Al terminar la hora, ejecuta `verify` para comprobar los 17 encuentros en juego, tres oficiales y los 200 identificadores de la última lectura. Las salas oficiales conservan su última muestra histórica.

## Interpretar los resultados

Los registros locales son `.data/soak.jsonl` y `.data/recovery.jsonl`. Las marcas de tiempo están en UTC. El p95 se calcula sobre las operaciones correctas desde el momento programado. La columna errors cuenta los fallos iniciales y recovered los que se solucionan con el único reintento inmediato. Un fallo sin recuperar en ese reintento produce un código de salida distinto de cero aunque el siguiente ciclo funcione. Conserva esos fallos en el informe. Contrasta cada minuto con los cortes provocados y comprueba que las 200 sesiones vuelven a responder.

Una lectura antigua no acredita la presencia actual ni justifica una derrota. El ensayo comprueba la continuidad de la ficha y los datos en FASE1. La restauración del proceso de CS2, la ronda en curso, las copias de seguridad y el anticheat necesitan una prueba independiente con infraestructura de juego.

## Ensayo del 15 al 16 de diciembre de 2026

La prueba duró 60 minutos, de 23:14 a 00:14 en Madrid. Los [resultados por minuto](resistencia-minutos.csv) combinan varios estados de la aplicación porque se aplicaron correcciones durante la hora.

| Operación | Programadas | Correctas al primer intento | P95 de las correctas |
| --- | ---: | ---: | ---: |
| Sala por HTTP | 120.000 | 119.496 | 37 ms |
| Chat por servicio interno | 180.000 | 180.000 | 19 ms |

Los tres reinicios tardaron 7,28 s, 1,06 s y 9,07 s hasta la primera respuesta de salud correcta. De las 504 peticiones HTTP fallidas, 78 se recuperaron en el primer reintento. Las otras 426 quedaron sin respuesta en su ciclo y activaron el indicador de fallo del generador. Desde el minuto 8 hasta el 60 no hubo errores. En Chromium se comprobó la recuperación de la conversación y del borrador frente a un corte local y frente al último reinicio.

Tras resolver tres reclamaciones quedaron tres actas y 17 encuentros activos. Los 17 conservaron el mapa tras la reconexión. Había 217 mensajes con identificadores únicos, incluidos los 17 mensajes de recuperación sometidos a reenvío. Los servidores CS2 y las identidades se simularon. El proceso web y PostgreSQL se ejecutaron localmente. Las lecturas directas de chat no miden la disponibilidad del chat web durante un reinicio.

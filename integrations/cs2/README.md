# Agente de asistencia FASE1

Esta integración asigna **un servidor dedicado por instalación del agente** a los partidos programados. Usa CounterStrikeSharp y MatchZy para cargar la serie elegida en la web y leer los jugadores humanos conectados a los equipos del juego. La asignación reutiliza una IP existente del operador. La contratación de máquinas e IPs pertenece al proveedor.

## Preparación

1. Instala las dependencias en un servidor dedicado CS2 de la organización. Consulta la [instalación oficial de MatchZy](https://shobhit-pathak.github.io/MatchZy/installation/).
2. Compila el proyecto con `dotnet build -c Release` y copia `Fase1Host.dll` a `game/csgo/addons/counterstrikesharp/plugins/Fase1Host/`. Concede al proceso de CS2 escritura en `game/csgo/cfg/fase1/`.
3. Configura en la web y en su worker `CS2_SERVER_ADDRESS` con la IP o nombre de acceso y puerto, y `CS2_AGENT_TOKEN` con un secreto aleatorio de al menos 32 caracteres. En el proceso de CS2 configura `FASE1_CONTROL_URL` como la URL HTTPS completa de `/api/cs2/control` y `FASE1_AGENT_TOKEN` con el mismo secreto. La excepción HTTP se limita a loopback. Arranca el worker de FASE1 para detectar silencios vencidos.
4. Cada jugador vincula Steam en Mi cuenta. Los diez titulares tienen que tener SteamID64 distintos. Usa la opción de confirmar los cinco titulares en el torneo. A la hora programada, el primer servidor libre reclama el cruce disponible. La interfaz muestra la dirección tras la primera lectura válida del mapa y de la identidad de la reserva.

## Observación y recuperación

El agente envía lecturas cada cinco segundos. Solo considera jugadores autenticados del bando T o CT. La identidad de la reserva se confirma mediante el nombre de servidor cargado en la configuración MatchZy y el mapa en curso. El último mapa, el último sondeo, los dos contadores y la presencia por alias se consultan dentro de la sala privada. Los dos equipos confirman su quinteto antes de reservar el servidor y se conectan a la hora acordada.

La ventana comienza tras confirmar la carga. Con diez dentro, FASE1 marca el partido en juego. Para empezar las rondas en CS2 se aplica el ready-up de MatchZy. Si un solo equipo está incompleto al cierre con lecturas válidas, el acta registra incomparecencia. Si faltan jugadores en ambos equipos o se pierde la señal, arbitraje recibe un ticket. En ADMIN → Servidores de CS2 se puede conceder un nuevo plazo. El flujo de marcador ordinario sigue empleando propuestas y confirmación del rival.

En la demo, el rango 192.0.2.0/24 identifica una simulación aislada. ADMIN puede simular nueve o diez asistentes. El marcador simulado nunca requiere conectarse a Steam ni a una máquina remota.

[Configuración y eventos de MatchZy](https://shobhit-pathak.github.io/MatchZy/configuration/) · [Formato de la serie](https://shobhit-pathak.github.io/MatchZy/match_setup/) · [API de CounterStrikeSharp](https://docs.cssharp.dev/).

## Imágenes de mapas

Las vistas de los siete mapas proceden de los recursos gráficos de Counter-Strike 2 de Valve, recopilados por el proyecto cs2-map-icons. FASE1 sirve copias WebP reducidas para el tablero. [Recursos fuente y revisión utilizada](https://github.com/MurkyYT/cs2-map-icons/tree/e4084ea21b0093603e984d53f255a66851dbf9e2/images/thumbs).

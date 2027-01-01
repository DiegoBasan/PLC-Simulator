# PLC-Simulator · Peldaño

Entorno de práctica de PLC con CPU virtual: hardware, variables, KOP, FUP, SCL, compilación, carga, observación online, diagnóstico, PID con puesta en servicio, Traces, fuentes externas, biblioteca y HMI con avisos y curvas. Funciona en el navegador, sin instalar nada.

- **App:** https://diegobasan.github.io/PLC-Simulator/
- **Panel de E/S para celular:** https://diegobasan.github.io/PLC-Simulator/io/
- **Simulador anterior:** https://diegobasan.github.io/PLC-Simulator/version-anterior/

## Plantas virtuales
Menú **Online > Plantas virtuales**: tanque, banda con clasificación, semáforo, horno, elevador y arranque estrella-triángulo. Cada una crea sus variables y trae un reto.

Es una herramienta de estudio independiente; no está hecha ni respaldada por ningún fabricante.

## Enlazar el celular
1. En la laptop o iPad: iniciar la simulación y cargar el programa.
2. En la ventana del simulador: **Enlazar celular**.
3. Escanear el QR con el celular.

Primero se intenta una conexión directa entre equipos (WebRTC, con PeerJS para presentarlos). Si la red la bloquea, a los 4 segundos se usa una ruta de respaldo por servidores MQTT públicos, con los datos cifrados; la clave sale del código del QR.

## Archivos
- `index.html`: la app completa en un archivo. **Se genera**, no se edita a mano.
- `src/`: código fuente. Después de cambiarlo: `python build.py`
- `io/`: panel de E/S para celular
- `vendor/`: PeerJS y QR Code Generator (licencia MIT)
- `version-anterior/`: FORGE PLC, el simulador que estaba antes aquí

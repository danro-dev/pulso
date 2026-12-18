# Pulso

Monitor de red y actividad de archivos para Windows y Linux. El núcleo está escrito en Rust y la interfaz utiliza Tauri. Versión experimental en desarrollo.

**Privacidad y permisos.** El agente se inicia con el equipo y registra información sensible de todos los usuarios, incluidas rutas de archivos y direcciones IP. Requiere permisos administrativos. Instálalo únicamente en equipos que administras y con conocimiento de los usuarios. Los datos se guardan localmente durante dos años por defecto. Las capturas de paquetes se habilitan por aplicación.

**Protección experimental.** Una coincidencia en una lista de riesgo puede interrumpir comunicaciones legítimas. El monitor no garantiza el bloqueo del primer paquete ni el aislamiento de procesos compartidos. No sustituye al firewall del sistema.

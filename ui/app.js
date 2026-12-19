'use strict';
const $ = s => document.querySelector(s), main = $('#content'), tip = $('#tip');

let lang = localStorage.getItem('lang') || 'en';
if (!['en', 'es'].includes(lang)) lang = 'en';
document.documentElement.lang = lang;
const locale = () => (lang === 'es' ? 'es-ES' : 'en-US');

const I18N = {
  en: {
    logoSub: 'Local monitor',
    thisDevice: 'THIS DEVICE',
    connecting: 'Connecting…',
    connected: 'Service connected',
    offline: 'Offline',
    darkMode: 'Dark mode',
    lightMode: 'Light mode',
    cancel: 'Cancel',
    confirm: 'Confirm',
    refreshTitle: 'Refresh (R)',
    nav_home: 'Overview',
    nav_apps: 'Applications',
    nav_map: 'Destinations',
    nav_analysis: 'Analysis',
    nav_history: 'History',
    nav_alerts: 'Quarantine',
    nav_files: 'Files',
    nav_settings: 'Settings',
    p_today: 'Today',
    p_week: '7 days',
    p_month: 'Month',
    p_year: 'Year',
    p_all: 'All',
    mode_0: 'Disabled',
    mode_1: 'Smart',
    mode_2: 'Always',
    op_0: 'Open',
    op_1: 'Read',
    op_2: 'Write',
    op_3: 'Close',
    op_other: 'Other',
    all: 'All',
    filterPlaceholder: 'Filter…',
    noColMatch: 'No rows match the column filter',
    noRecords: 'No records in this period',
    neverUpdated: 'Not updated',
    unknownCountry: 'Unknown',
    route_Directo: 'Direct',
    route_Sin: 'Unknown',
    route_Túnel: 'Tunnel',
    route_VPN: 'VPN',
    route_Local: 'Local',
    route_Mobile: 'Mobile',
    prev: 'Previous',
    next: 'Next',
    recordsRange: 'Records {a}–{b}',
    ago60: '60 s ago',
    peak: 'Peak · {v}/s',
    peak60: '60 s peak · {v}/s',
    download: 'Download',
    upload: 'Upload',
    received: 'Received',
    sent: 'Sent',
    total: 'Total',
    share: 'Share',
    app: 'Application',
    route: 'Route',
    capture: 'Capture',
    blockedPill: 'Blocked',
    internetUsage: 'Internet usage',
    currentSpeed: 'Current speed',
    activeApps: 'Active apps',
    viaVpn: '{n}% via VPN',
    protection: 'Protection',
    noBlocks: 'No blocks',
    blockedCount: '{n} blocked',
    activeRules: '{n} active rules',
    liveTraffic: 'Live traffic',
    liveAvg: '60 s average',
    liveTotal: '60 s total',
    liveNow: 'Now',
    globalDest: 'Global destinations',
    viewMap: 'View map',
    noGeoYet: 'No geolocated destinations yet.',
    geoAttr: 'IP Geolocation by DB-IP · Natural Earth',
    blockRequested: '{n} application(s) queued for blocking',
    reviewQuarantine: 'Review in Quarantine',
    netRoutes: 'Network routes',
    netRoutesSub: 'External tunnel and local LAN are shown separately',
    topApps: 'Top applications',
    viewAll: 'View all',
    adapters: 'Network adapters',
    adaptersSub: 'System counters, including VPN tunnels',
    iface: 'Interface',
    type: 'Type',
    connections: 'Connections',
    connectionsSub: 'Unique destinations per application',
    searchIpPort: 'Search IP, port or proto',
    exportCsv: 'Export CSV',
    date: 'Date',
    process: 'Process',
    destination: 'Destination',
    protocol: 'Protocol',
    traffic: 'Traffic',
    appUsageTitle: 'Per-application usage',
    searchApp: 'Search app or path',
    sortTotal: 'Highest total',
    sortRx: 'Most downloaded',
    sortTx: 'Most uploaded',
    sortName: 'Name A–Z',
    sortBlocked: 'Blocked first',
    f_all: 'All',
    f_vpn: 'VPN',
    f_direct: 'Direct',
    f_blocked: 'Blocked',
    f_capture: 'Capture',
    blockActive: 'Blocked',
    allowed: 'Allowed',
    copyPath: 'Copy path',
    packetCapture: 'Packet capture',
    capDesc0: 'Statistics and connection flows are kept.',
    capDesc1: 'Up to 5 minutes of observable packets are captured after an alert.',
    capDesc2: 'Packets attributable to this program are saved. Disk usage may grow.',
    pcapHint: 'Linux · up to 2048 bytes per packet. Windows · requires Npcap.',
    restoreNet: 'Restore Internet',
    blockNet: 'Block Internet',
    files: 'Files',
    history: 'History',
    destinations: 'Destinations',
    analysis: 'Analysis',
    live60: 'Live traffic (60 s)',
    appDest: 'Destinations for this app',
    noExtDest: 'No external destinations in this period',
    recentPackets: 'Recent packets',
    dpiSub: 'DPI dissection (TLS SNI / DNS / HTTP) + hex dump',
    time: 'Time',
    size: 'Size',
    dump: 'Dump',
    estCountry: 'Estimated country of connections',
    filterChip: 'Filter: {c}',
    mapHint: 'IPs may belong to an intermediary. Click a country to filter. IP Geolocation by DB-IP · Natural Earth.',
    countryCol: 'Country',
    findings: 'Findings',
    anomaliesDetected: 'Detected anomalies',
    cleartextTraffic: 'Cleartext traffic',
    pctOfTraffic: '{n}% of traffic',
    uniqueIps: 'Unique IPs',
    distinctPorts: '{n} distinct ports',
    dpiHosts: 'DPI hostnames',
    behaviorFindings: 'Behavioral findings',
    behaviorSub: 'Local anomaly and plaintext traffic detection',
    inspect: 'Inspect',
    noAnomalies: 'No anomalies detected in this period.',
    riskHigh: 'High risk',
    riskMed: 'Warning',
    riskInfo: 'Info',
    protoDist: 'Protocol distribution',
    noProtoSamples: 'No protocol samples',
    topPorts: 'Top ports & services',
    cleartextBadge: 'Cleartext',
    noPortActivity: 'No port activity',
    riskMatrix: 'Application risk matrix',
    riskMatrixSub: 'Heuristic score 0–100 and detected signals',
    level: 'Level',
    uploadPct: '% Upload',
    ipsPorts: 'IPs / Ports',
    signals: 'Signals',
    normal: 'Normal',
    decodedTitle: 'Decoded hostnames (DPI)',
    decodedSub: 'Extracted from captured packets via etherparse, tls-parser and simple-dns',
    hostnameCol: 'Hostname / SNI / Domain',
    detail: 'Detail',
    dpiEmpty: 'Enable Smart or Always packet capture on an app to inspect TLS SNI, DNS and HTTP.',
    histTotal: 'All-time total',
    monthsRecorded: '{n} month(s) recorded',
    peakMonth: 'Peak month · {m}',
    monthlyAvg: 'Monthly average',
    internetOnly: 'Internet traffic only',
    monthlyUsage: 'Monthly usage',
    allHistory: 'Full Internet history',
    firstData: 'Data will appear as soon as traffic is detected.',
    protStatus: 'Protection status',
    active: 'Active',
    paused: 'Paused',
    watchedRanges: '{n} watched ranges',
    isolatedApps: 'Isolated applications',
    perExeIsolation: 'Per-executable isolation',
    recentIncidents: 'Recent incidents',
    last100: 'Last 100 events',
    toggleVpnOn: 'Enable local VPN firewall',
    toggleVpnOff: 'Disable local VPN',
    recentAlerts: 'Recent alerts',
    noAlerts: 'No alerts recorded.',
    checkFiles: 'Inspect files',
    allow15m: 'Allow this IP 15 min',
    exActive: 'Exception active · {m} min',
    noActiveBlock: 'No active block',
    fileActivity: 'File activity',
    fileHint: 'Files accessed by networked applications. A file access followed by a connection is an indicator, not proof of an upload by itself.',
    searchPath: 'Search by path',
    search: 'Search',
    action: 'Action',
    path: 'Path',
    localStorage: 'Local storage & language',
    languageLabel: 'Interface language',
    retentionYears: 'History retention (years)',
    diskUsed: '{v} used in local database.',
    pruneBtn: 'Prune expired',
    watchFiles: 'Monitor system-wide file access',
    desktopNotif: 'Desktop notifications',
    vpnRoutes: 'VPN routes',
    vpnRoutesHint: 'If auto-detection misses your VPN, add interface or executable names separated by commas.',
    vpnIfaces: 'VPN interfaces',
    tunnelExes: 'Outer tunnel executables',
    protectionSec: 'Protection',
    isolateRisk: 'Isolate apps contacting risk IPs',
    isolateWarn: 'Blocking may affect legitimate or LAN services. Stopping the first packet is not guaranteed.',
    updateListsOpt: 'Update Spamhaus DROP and DB-IP',
    localPrivacy: 'Country and risk lookups happen locally without sending your recorded IPs.',
    customRisk: 'Additional risk IPs and CIDR ranges',
    customRiskPh: 'One IP address or CIDR per line',
    rulesCount: '{n} rules',
    listDate: 'List · {d}',
    geoDate: 'Countries · {d}',
    updateListsBtn: 'Update lists now',
    rollingTitle: 'Updates',
    autoUpdateOpt: 'Automatically download and install updates',
    rollingDesc: 'Checks the latest versioned release on GitHub Releases and verifies every installer with SHA-256.',
    upToDate: 'Up to date',
    latestBuild: 'Latest build: v{v} ({c}){d}',
    checkUpdatesBtn: 'Check for updates',
    updateNowBtn: 'Update now',
    saveSettings: 'Save settings',
    serviceStatus: 'Service status',
    since: 'Since {d}',
    noIssues: 'No recent issues.',
    appearance: 'Appearance',
    androidInfoTitle: 'Android mobile monitor',
    androidInfoBody: 'Pulse measures real per-app traffic via <code>NetworkStatsManager</code> and isolates apps locally with <code>VpnService</code> without root.',
    mcpTitle: 'MCP Server & AI Agent Prompts',
    copyMcpJson: 'Copy MCP JSON',
    mcpDesc: 'Connect AI assistants over local <code>stdio</code> to inspect live metrics, run DPI analysis, and manage app isolation. Copy a ready-to-use prompt:',
    copyPrompt: 'Copy prompt',
    viewJson: 'View JSON configuration (<code>stdio</code>)',
    aboutTitle: 'About Pulse',
    aboutDesc: 'Pulse is an open-source, privacy-first local network monitor, DPI inspector, and per-app firewall for Windows, Linux, and Android.',
    aboutVersion: 'Version',
    aboutCommit: 'Build commit',
    aboutSensor: 'Active sensor',
    aboutLicense: 'License',
    aboutRepo: 'Repository',
    monitorUnavailable: 'Monitor unavailable',
    monitorHelp: 'On Windows check the PulsoAgent scheduled task. On Linux check pulso.service and membership in the pulso group.',
    monitorHelpAndroid: 'Grant Usage Access in Android Settings or restart Pulse on this device.',
    reconnect: 'Reconnect',
    startingMonitor: 'Starting monitor…',
    details: 'Details',
    androidPermBanner: 'Grant Usage Access in Android to measure real per-app traffic',
    grantPerm: 'Grant permission',
    updateBanner: 'New update available: v{v} ({c}){n}',
    savedToast: 'Settings saved',
    exportedToast: 'Exported {f}',
    copiedPromptToast: 'Prompt for {a} copied',
    copiedMcpToast: 'MCP configuration copied',
    copiedPathToast: 'Path copied',
    copyFailToast: 'Could not copy',
    pruneTitle: 'Prune expired records',
    pruneBody: 'Records older than the configured retention period will be deleted.',
    pruneDone: 'Pruning complete',
    listsStarted: 'List update started in background',
    checkingUpdates: 'Checking for updates…',
    installTitle: 'Install update',
    installBody: 'The latest version of Pulse will be downloaded, verified (SHA-256), and installed. The service will restart briefly.',
    downloadingUpdate: 'Downloading and installing update…',
    installerStarted: 'Installer started; Pulse will restart in a few seconds.',
    actionRequested: 'Action requested',
    confirmBlock: 'Internet access for this app will be blocked. Local network access may also be affected.',
    confirmRestore: 'The app will be allowed to connect again. Contacting a risk IP may isolate it again.',
    confirmAllow: 'Internet will be restored and this IP allowed for 15 minutes. It may be risky.',
    reviewAccess: 'Review access',
    confirmCaptureTitle: 'Enable capture',
    confirmCaptureBody: 'Local packets that may contain private data will be stored. Disk usage can grow quickly.',
    confirmReduceTitle: 'Reduce history',
    confirmReduceBody: 'Records and captures older than the new retention period will be deleted on the next prune.',
    needDesktop: 'Open the desktop or mobile app to connect to the monitor.'
  },
  es: {
    logoSub: 'Monitor local',
    thisDevice: 'ESTE EQUIPO',
    connecting: 'Conectando…',
    connected: 'Servicio conectado',
    offline: 'Sin conexión',
    darkMode: 'Tema oscuro',
    lightMode: 'Tema claro',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    refreshTitle: 'Actualizar (R)',
    nav_home: 'Resumen',
    nav_apps: 'Aplicaciones',
    nav_map: 'Destinos',
    nav_analysis: 'Análisis',
    nav_history: 'Historial',
    nav_alerts: 'Cuarentena',
    nav_files: 'Archivos',
    nav_settings: 'Ajustes',
    p_today: 'Hoy',
    p_week: '7 días',
    p_month: 'Mes',
    p_year: 'Año',
    p_all: 'Todo',
    mode_0: 'Desactivada',
    mode_1: 'Inteligente',
    mode_2: 'Permanente',
    op_0: 'Apertura',
    op_1: 'Lectura',
    op_2: 'Escritura',
    op_3: 'Cierre',
    op_other: 'Otro',
    all: 'Todos',
    filterPlaceholder: 'Filtrar…',
    noColMatch: 'Sin coincidencias con el filtro de columna',
    noRecords: 'Sin registros en este período',
    neverUpdated: 'Sin actualizar',
    unknownCountry: 'Sin determinar',
    route_Directo: 'Directo',
    route_Sin: 'Sin determinar',
    route_Túnel: 'Túnel',
    route_VPN: 'VPN',
    route_Local: 'Local',
    route_Mobile: 'Datos móviles',
    prev: 'Anterior',
    next: 'Siguiente',
    recordsRange: 'Registros {a}–{b}',
    ago60: 'Hace 60 s',
    peak: 'Pico · {v}/s',
    peak60: 'Pico 60 s · {v}/s',
    download: 'Descarga',
    upload: 'Subida',
    received: 'Recibido',
    sent: 'Enviado',
    total: 'Total',
    share: 'Cuota',
    app: 'Aplicación',
    route: 'Ruta',
    capture: 'Captura',
    blockedPill: 'Bloqueada',
    internetUsage: 'Consumo de Internet',
    currentSpeed: 'Velocidad actual',
    activeApps: 'Aplicaciones activas',
    viaVpn: '{n}% por VPN',
    protection: 'Protección',
    noBlocks: 'Sin bloqueos',
    blockedCount: '{n} bloqueada(s)',
    activeRules: '{n} reglas activas',
    liveTraffic: 'Tráfico en vivo',
    liveAvg: 'Promedio 60 s',
    liveTotal: 'Total 60 s',
    liveNow: 'Ahora',
    globalDest: 'Destinos globales',
    viewMap: 'Ver mapa',
    noGeoYet: 'Aún no hay destinos geolocalizados.',
    geoAttr: 'IP Geolocation by DB-IP · Natural Earth',
    blockRequested: '{n} aplicación(es) con bloqueo solicitado',
    reviewQuarantine: 'Revisar en Cuarentena',
    netRoutes: 'Rutas de red',
    netRoutesSub: 'El túnel exterior y la red local se muestran aparte',
    topApps: 'Principales aplicaciones',
    viewAll: 'Ver todas',
    adapters: 'Adaptadores de red',
    adaptersSub: 'Contadores del sistema, incluidos los túneles',
    iface: 'Interfaz',
    type: 'Tipo',
    connections: 'Conexiones',
    connectionsSub: 'Destinos únicos por aplicación',
    searchIpPort: 'Buscar IP, puerto o proto',
    exportCsv: 'Exportar CSV',
    date: 'Fecha',
    process: 'Proceso',
    destination: 'Destino',
    protocol: 'Protocolo',
    traffic: 'Tráfico',
    appUsageTitle: 'Consumo por aplicación',
    searchApp: 'Buscar aplicación o ruta',
    sortTotal: 'Mayor total',
    sortRx: 'Mayor descarga',
    sortTx: 'Mayor subida',
    sortName: 'Nombre A–Z',
    sortBlocked: 'Bloqueadas primero',
    f_all: 'Todas',
    f_vpn: 'VPN',
    f_direct: 'Directo',
    f_blocked: 'Bloqueadas',
    f_capture: 'Captura',
    blockActive: 'Bloqueo activo',
    allowed: 'Permitida',
    copyPath: 'Copiar ruta',
    packetCapture: 'Captura de paquetes',
    capDesc0: 'Se conservan las estadísticas y las conexiones.',
    capDesc1: 'Tras una alerta se capturan hasta cinco minutos de actividad observable.',
    capDesc2: 'Se guardan los paquetes atribuibles a este programa. El uso de disco puede ser elevado.',
    pcapHint: 'Linux · hasta 2048 bytes por paquete. Windows · requiere Npcap.',
    restoreNet: 'Restaurar Internet',
    blockNet: 'Bloquear Internet',
    files: 'Archivos',
    history: 'Historial',
    destinations: 'Destinos',
    analysis: 'Análisis',
    live60: 'Tráfico en vivo (60 s)',
    appDest: 'Destinos de esta aplicación',
    noExtDest: 'Sin destinos externos en este período',
    recentPackets: 'Paquetes recientes',
    dpiSub: 'Disección DPI (TLS SNI / DNS / HTTP) + volcado hexadecimal',
    time: 'Hora',
    size: 'Tamaño',
    dump: 'Volcado',
    estCountry: 'País estimado de las conexiones',
    filterChip: 'Filtro: {c}',
    mapHint: 'La IP puede corresponder a un intermediario. Haz clic en un país para filtrar. IP Geolocation by DB-IP · Natural Earth.',
    countryCol: 'País',
    findings: 'Hallazgos',
    anomaliesDetected: 'Anomalías detectadas',
    cleartextTraffic: 'Tráfico sin cifrar',
    pctOfTraffic: '{n}% del tráfico',
    uniqueIps: 'IPs únicas',
    distinctPorts: '{n} puertos distintos',
    dpiHosts: 'Hostnames DPI',
    behaviorFindings: 'Hallazgos de comportamiento',
    behaviorSub: 'Detección local de anomalías y tráfico en texto plano',
    inspect: 'Inspeccionar',
    noAnomalies: 'No se detectaron anomalías en este período.',
    riskHigh: 'Riesgo alto',
    riskMed: 'Atención',
    riskInfo: 'Informativo',
    protoDist: 'Distribución por protocolo',
    noProtoSamples: 'Sin muestras de protocolo',
    topPorts: 'Puertos y servicios principales',
    cleartextBadge: 'Sin cifrar',
    noPortActivity: 'Sin actividad de puertos',
    riskMatrix: 'Matriz de riesgo por aplicación',
    riskMatrixSub: 'Puntuación heurística 0–100 y señales detectadas',
    level: 'Nivel',
    uploadPct: '% Subida',
    ipsPorts: 'IPs / Puertos',
    signals: 'Señales',
    normal: 'Normal',
    decodedTitle: 'Hostnames decodificados (DPI)',
    decodedSub: 'Extraídos de paquetes capturados con etherparse, tls-parser y simple-dns',
    hostnameCol: 'Hostname / SNI / Dominio',
    detail: 'Detalle',
    dpiEmpty: 'Activa la captura Inteligente o Permanente en una aplicación para inspeccionar TLS SNI, DNS y HTTP.',
    histTotal: 'Total histórico',
    monthsRecorded: '{n} mes(es) registrados',
    peakMonth: 'Mes pico · {m}',
    monthlyAvg: 'Promedio mensual',
    internetOnly: 'Solo tráfico de Internet',
    monthlyUsage: 'Consumo mensual',
    allHistory: 'Todo el historial de Internet',
    firstData: 'Los primeros datos aparecerán al detectar tráfico.',
    protStatus: 'Estado de protección',
    active: 'Activa',
    paused: 'Pausada',
    watchedRanges: '{n} rangos vigilados',
    isolatedApps: 'Aplicaciones aisladas',
    perExeIsolation: 'Aislamiento por ejecutable',
    recentIncidents: 'Incidentes recientes',
    last100: 'Últimos 100 eventos',
    toggleVpnOn: 'Activar cortafuegos VPN local',
    toggleVpnOff: 'Desactivar VPN local',
    recentAlerts: 'Alertas recientes',
    noAlerts: 'No hay alertas registradas.',
    checkFiles: 'Consultar archivos',
    allow15m: 'Permitir esta IP 15 min',
    exActive: 'Excepción activa · {m} min',
    noActiveBlock: 'Sin bloqueo activo',
    fileActivity: 'Actividad de archivos',
    fileHint: 'Archivos accedidos por aplicaciones con actividad de red. Un acceso seguido de una conexión es un indicio, no prueba de subida.',
    searchPath: 'Buscar por ruta',
    search: 'Buscar',
    action: 'Acción',
    path: 'Ruta',
    localStorage: 'Registro local e idioma',
    languageLabel: 'Idioma de la interfaz',
    retentionYears: 'Años de historial',
    diskUsed: '{v} ocupados en base local.',
    pruneBtn: 'Limpiar vencidos',
    watchFiles: 'Vigilar archivos de todo el sistema',
    desktopNotif: 'Notificaciones del escritorio',
    vpnRoutes: 'Rutas de VPN',
    vpnRoutesHint: 'Si la detección automática no identifica tu VPN, añade nombres separados por comas.',
    vpnIfaces: 'Interfaces VPN',
    tunnelExes: 'Ejecutables del túnel exterior',
    protectionSec: 'Protección',
    isolateRisk: 'Aislar apps que contacten IP de riesgo',
    isolateWarn: 'El bloqueo puede afectar a servicios legítimos y a la red local. No se garantiza detener el primer paquete.',
    updateListsOpt: 'Actualizar Spamhaus DROP y DB-IP',
    localPrivacy: 'Las consultas de países y riesgos se realizan localmente sin enviar las IP registradas.',
    customRisk: 'IP y rangos adicionales de riesgo',
    customRiskPh: 'Una dirección o red CIDR por línea',
    rulesCount: '{n} reglas',
    listDate: 'Lista · {d}',
    geoDate: 'Países · {d}',
    updateListsBtn: 'Actualizar listas ahora',
    rollingTitle: 'Actualizaciones',
    autoUpdateOpt: 'Descargar e instalar actualizaciones automáticamente',
    rollingDesc: 'Consulta la última versión publicada en GitHub Releases y verifica cada instalador con SHA-256.',
    upToDate: 'Al día',
    latestBuild: 'Última compilación: v{v} ({c}){d}',
    checkUpdatesBtn: 'Buscar actualizaciones',
    updateNowBtn: 'Actualizar ahora',
    saveSettings: 'Guardar ajustes',
    serviceStatus: 'Estado del servicio',
    since: 'Desde {d}',
    noIssues: 'Sin incidencias recientes.',
    appearance: 'Apariencia',
    androidInfoTitle: 'Monitor móvil Android',
    androidInfoBody: 'Pulse mide el tráfico real por aplicación con <code>NetworkStatsManager</code> y aísla aplicaciones localmente mediante <code>VpnService</code> sin requerir root.',
    mcpTitle: 'Servidor MCP y Prompts para Agentes de IA',
    copyMcpJson: 'Copiar JSON MCP',
    mcpDesc: 'Conecta tus asistentes por <code>stdio</code> local para analizar métricas, inspeccionar tráfico DPI y aislar aplicaciones de riesgo. Copia un prompt listo para cada asistente:',
    copyPrompt: 'Copiar prompt',
    viewJson: 'Ver configuración JSON (<code>stdio</code>)',
    aboutTitle: 'Acerca de Pulse',
    aboutDesc: 'Pulse es un monitor de red local, inspector DPI y cortafuegos por aplicación de código abierto centrado en la privacidad para Windows, Linux y Android.',
    aboutVersion: 'Versión',
    aboutCommit: 'Compilación',
    aboutSensor: 'Sensor activo',
    aboutLicense: 'Licencia',
    aboutRepo: 'Repositorio',
    monitorUnavailable: 'Monitor no disponible',
    monitorHelp: 'En Windows comprueba la tarea PulsoAgent. En Linux revisa pulso.service y el acceso del usuario al grupo pulso.',
    monitorHelpAndroid: 'Concede Acceso de uso en Ajustes de Android o reinicia Pulse en este dispositivo.',
    reconnect: 'Volver a conectar',
    startingMonitor: 'Iniciando la monitorización…',
    details: 'Detalles',
    androidPermBanner: 'Concede acceso de uso en Android para medir el tráfico real por aplicación',
    grantPerm: 'Conceder permiso',
    updateBanner: 'Nueva actualización disponible: v{v} ({c}){n}',
    savedToast: 'Cambio guardado',
    exportedToast: 'Exportado {f}',
    copiedPromptToast: 'Prompt para {a} copiado',
    copiedMcpToast: 'Configuración MCP copiada',
    copiedPathToast: 'Ruta copiada',
    copyFailToast: 'No se pudo copiar',
    pruneTitle: 'Limpiar registros vencidos',
    pruneBody: 'Se eliminarán los registros que superen el período de retención configurado.',
    pruneDone: 'Limpieza completada',
    listsStarted: 'Actualización iniciada en segundo plano',
    checkingUpdates: 'Comprobando actualizaciones…',
    installTitle: 'Instalar actualización',
    installBody: 'Se descargará, verificará (SHA-256) e instalará la última versión de Pulse. El servicio se reiniciará brevemente.',
    downloadingUpdate: 'Descargando e instalando actualización…',
    installerStarted: 'Instalador iniciado; Pulse se reiniciará en unos segundos.',
    actionRequested: 'Acción solicitada',
    confirmBlock: 'Se interrumpirá el acceso a Internet de esta aplicación. También puede afectar a la red local.',
    confirmRestore: 'La aplicación volverá a conectarse. Un nuevo intento hacia una IP de riesgo puede aislarla de nuevo.',
    confirmAllow: 'Se restaurará Internet y se permitirá esta IP para la aplicación durante 15 minutos. Podría ser peligrosa.',
    reviewAccess: 'Revisar acceso',
    confirmCaptureTitle: 'Activar captura',
    confirmCaptureBody: 'Se guardarán paquetes locales que pueden contener información privada. El uso de disco puede crecer rápidamente.',
    confirmReduceTitle: 'Reducir historial',
    confirmReduceBody: 'En la próxima limpieza se eliminarán los registros y capturas que superen el nuevo período.',
    needDesktop: 'Abre la aplicación para conectar con el servicio.'
  }
};

function t(key, vars = {}) {
  let s = I18N[lang]?.[key] ?? I18N.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v ?? ''));
  return s;
}

const viewDefs = {
  home: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  apps: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  map: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 0 0 18 13.5 13.5 0 0 0 0-18Z"/>',
  analysis: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l5-5"/><circle cx="12" cy="12" r="1.3"/>',
  history: '<path d="M3 20h18"/><rect x="5" y="10" width="3" height="7" rx="1"/><rect x="10.5" y="5" width="3" height="12" rx="1"/><rect x="16" y="8" width="3" height="9" rx="1"/>',
  alerts: '<path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.7 8 10 4.6-1.3 8-5.2 8-10V6.5L12 3Z"/><path d="m9 12 2 2 4-4"/>',
  files: '<path d="M3 7a2 2 0 0 1 2-2h4.2a2 2 0 0 1 1.6.8l1 1.2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
  settings: '<path d="M4 6h4m4 0h8M4 12h10m4 0h2M4 18h6m4 0h6"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="12" cy="18" r="2"/>'
};
const viewKeys = Object.keys(viewDefs);
const viewName = k => t(`nav_${k}`);
const modes = () => [t('mode_0'), t('mode_1'), t('mode_2')];
const opNames = () => [t('op_0'), t('op_1'), t('op_2'), t('op_3')];
const opClasses = ['direct', 'ok', 'warn', 'local'];

const icons = {
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  download: '<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M6 6v13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6"/>',
  shieldCheck: '<path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.7 8 10 4.6-1.3 8-5.2 8-10V6.5L12 3Z"/><path d="m9 12 2 2 4-4"/>',
  shieldAlert: '<path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.7 8 10 4.6-1.3 8-5.2 8-10V6.5L12 3Z"/><path d="M12 8v4m0 3.5v.5"/>',
  shieldBan: '<path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.7 8 10 4.6-1.3 8-5.2 8-10V6.5L12 3Z"/><path d="m8.5 8.5 7 7"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  layers: '<path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 0 0 18 13.5 13.5 0 0 0 0-18Z"/>',
  server: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><circle cx="7" cy="7" r=".6"/><circle cx="7" cy="17" r=".6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m18 13-6 6-6-6"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  sortNone: '<path d="m8 9 4-4 4 4"/><path d="m16 15-4 4-4-4"/>',
  sortAsc: '<path d="m8 14 4-4 4 4"/>',
  sortDesc: '<path d="m8 10 4 4 4-4"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  alertTriangle: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>'
};
const icon = (name, cls = '') => icons[name] ? `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>` : '';
const avatarClass = name => {
  let h = 0;
  for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 6 ? `av${h % 6}` : '';
};

const appIconCache = new Map();
const appIconRequested = new Set();

const brandIcons = {
  gemini: {
    bg: 'linear-gradient(135deg,#2563eb26,#8b5cf626,#06b6d426)',
    fg: '#3b82f6',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="gemG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="50%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#06b6d4"/></linearGradient></defs><path fill="url(#gemG)" d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z"/></svg>'
  },
  antigravity: {
    bg: 'linear-gradient(135deg,#4285f418,#34a85318,#fbbc0418,#ea433518)',
    fg: '#2563eb',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="agGrad" x1="2" y1="20" x2="22" y2="4" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#EA4335"/><stop offset="32%" stop-color="#FBBC04"/><stop offset="66%" stop-color="#34A853"/><stop offset="100%" stop-color="#4285F4"/></linearGradient></defs><path fill="url(#agGrad)" d="M12.02 2.4c-.7 0-1.34.42-1.66 1.09L3.35 19.12c-.46 1.02.52 2.08 1.54 1.61 2.29-1.05 4.41-3.36 7.11-3.36 2.7 0 4.82 2.31 7.11 3.36 1.02.47 2-.59 1.54-1.61L13.68 3.49c-.32-.67-.96-1.09-1.66-1.09Zm-.02 5.45 2.77 6.53a7.9 7.9 0 0 0-5.54 0l2.77-6.53Z"/></svg>'
  },
  microsoft: {
    bg: '#0078d41f',
    fg: '#0078d4',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.2" fill="#f25022"/><rect x="13" y="3" width="8" height="8" rx="1.2" fill="#7fba00"/><rect x="3" y="13" width="8" height="8" rx="1.2" fill="#00a4ef"/><rect x="13" y="13" width="8" height="8" rx="1.2" fill="#ffb900"/></svg>'
  },
  edge: {
    bg: '#0078d421',
    fg: '#0078d4',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.5 14.2c-1 2.9-3.9 5-7.4 5-4.3 0-7.8-3.3-7.8-7.4 0-3.2 2.1-6 5.1-7-1.9 1.6-2.4 4.3-1 6.3 1.2 1.7 3.5 2.2 5.4 1.2.9-.5 1.8-.3 2.3.5.4.6.2 1.4-.5 1.8-1.5.9-3.5 1-5 .2 1.6 1.8 4.4 2.1 6.5.8 1-.6 2.1-.2 2.4.6ZM12 3a9 9 0 0 0-8.9 7.8C4.4 6.6 8.3 4 12.6 4.4c3.9.4 7 3.6 7.3 7.5a5 5 0 0 0-4.9-4.1c-2.6 0-4.7 1.8-5 4.2.5-1.5 2-2.5 3.7-2.5 2.3 0 4.2 1.8 4.2 4.1 0 .2 0 .4-.1.6 1.4-.7 2.4-2.1 2.4-3.7A8.5 8.5 0 0 0 12 3Z"/></svg>'
  },
  chrome: {
    bg: '#4285f41f',
    fg: '#4285f4',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.6" fill="currentColor"/><path stroke="currentColor" stroke-width="2" d="M12 8.4h8.2M8.9 13.8l-4.1-7M15.1 13.8l-4.1 7"/></svg>'
  },
  code: {
    bg: '#007acc21',
    fg: '#007acc',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m17.5 3-7.4 6.8L5.4 6 3.5 7.4l4.7 4.6-4.7 4.6L5.4 18l4.7-3.8 7.4 6.8 3-1.5V4.5L17.5 3Zm-.5 4.7v8.6l-4.9-4.3 4.9-4.3Z"/></svg>'
  },
  chatgpt: {
    bg: '#10a37f1f',
    fg: '#10a37f',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/></svg>'
  },
  claude: {
    bg: '#d977571f',
    fg: '#d97757',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2c.55 0 .92 3.1.92 6.8 0 .25.18.38.4.24 2.86-2.1 5.05-3.95 5.44-3.56.39.39-1.46 2.58-3.56 5.44-.14.22-.01.4.24.4 3.7 0 6.8.37 6.8.92s-3.1.92-6.8.92c-.25 0-.38.18-.24.4 2.1 2.86 3.95 5.05 3.56 5.44-.39.39-2.58-1.46-5.44-3.56-.22-.14-.4-.01-.4.24 0 3.7-.37 6.8-.92 6.8s-.92-3.1-.92-6.8c0-.25-.18-.38-.4-.24-2.86 2.1-5.05 3.95-5.44 3.56-.39-.39 1.46-2.58 3.56-5.44.14-.22.01-.4-.24-.4-3.7 0-6.8-.37-6.8-.92s3.1-.92 6.8-.92c.25 0 .38-.18.24-.4-2.1-2.86-3.95-5.05-3.56-5.44.39-.39 2.58 1.46 5.44 3.56.22.14.4.01.4-.24 0-3.7.37-6.8.92-6.8Z"/></svg>'
  },
  firefox: {
    bg: '#ff71391f',
    fg: '#ff7139',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M12 21a9 9 0 1 0-7.7-4.3"/><path fill="currentColor" d="M14.5 7.5c2.2 1.4 3.5 3.7 3.5 6a6 6 0 1 1-11.2-3c.8-1.4 2.3-2.3 4-2.5-.6 1.1-.3 2.5.8 3.2 1.2.8 2.8.2 3.2-1.2.2-.9 0-1.8-.3-2.5Z"/></svg>'
  },
  brave: {
    bg: '#fb542b1f',
    fg: '#fb542b',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m12 3 7 3.5-1.5 9.5L12 21l-5.5-5L5 6.5 12 3Z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="m9 10 3 2 3-2m-3 2v4"/></svg>'
  },
  discord: {
    bg: '#5865f21f',
    fg: '#5865f2',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M8 6.5c2.6-.7 5.4-.7 8 0l2.2 2c1.2 2.8 1.5 5.8.8 8.7l-3.3 1.5-1.2-1.8c-1.6.4-3.4.4-5 0l-1.2 1.8L5 17.2c-.7-2.9-.4-5.9.8-8.7l2.2-2Z"/><circle cx="9.5" cy="12.5" r="1.2" fill="currentColor"/><circle cx="14.5" cy="12.5" r="1.2" fill="currentColor"/></svg>'
  },
  telegram: {
    bg: '#26a5e41f',
    fg: '#26a5e4',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="m20.5 4.5-17 6.8 5.4 2.1 2.1 5.6 3.2-3.5 4.2 3 2.1-14Z"/><path stroke="currentColor" stroke-width="1.7" d="m8.9 13.4 8.6-6.2"/></svg>'
  },
  whatsapp: {
    bg: '#25d3661f',
    fg: '#1fa855',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5Z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M9.5 9.2c.4 2.3 2.6 4.4 4.9 4.8l1.2-1.1"/></svg>'
  },
  spotify: {
    bg: '#1db9541f',
    fg: '#1db954',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M7.5 9.5c3.2-.9 6.6-.6 9.3.8M8.3 12.6c2.6-.7 5.3-.5 7.5.7M9.2 15.6c2-.5 4-.3 5.7.5"/></svg>'
  },
  steam: {
    bg: '#1b28381f',
    fg: '#3b82f6',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="15" cy="8.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="7.5" cy="15.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="m12.3 10.9-3.1 2.9m-5.2-1 2.8 1.5"/></svg>'
  },
  docker: {
    bg: '#2496ed1f',
    fg: '#2496ed',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M3 13.5h15.5c1.5 0 2.5-1 2.5-2.3 0-.8-.5-1.4-1.2-1.7M5 13.5c0 4 3 6.5 7.5 6.5s7.8-2.5 8.3-6.5"/><path fill="currentColor" d="M6 9.5h2.5V12H6zm3.3 0h2.5V12H9.3zm3.3 0h2.5V12h-2.5zM9.3 6.5h2.5V9H9.3zm3.3 0h2.5V9h-2.5z"/></svg>'
  },
  git: {
    bg: '#f050321f',
    fg: '#f05032',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="6.5" r="2" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="7" cy="17.5" r="2" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="17" cy="9.5" r="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path fill="none" stroke="currentColor" stroke-width="1.9" d="M7 8.5v7M7 8.5c0 2 3 2 8 1"/></svg>'
  },
  node: {
    bg: '#3399331f',
    fg: '#339933',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="m12 3 7.5 4.3v9.4L12 21l-7.5-4.3V7.3L12 3Z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M9.5 14.5V9.5l5 5V9.5"/></svg>'
  },
  python: {
    bg: '#3776ab1f',
    fg: '#3776ab',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M12 3.5c-3 0-3.5 1.3-3.5 2.7v2h4.5v1H7.2C5.2 9.2 4 10.6 4 12.8s1 3.6 3 3.6h1.5v-2.2c0-1.6 1.2-2.8 3-2.8h4c1.5 0 2.5-1 2.5-2.5V6.2c0-1.5-1.4-2.7-6-2.7ZM12 20.5c3 0 3.5-1.3 3.5-2.7v-2H11v-1h5.8c2 0 3.2-1.4 3.2-3.6s-1-3.6-3-3.6h-1.5v2.2c0 1.6-1.2 2.8-3 2.8h-4c-1.5 0-2.5 1-2.5 2.5v2.7c0 1.5 1.4 2.7 6 2.7Z"/></svg>'
  },
  rust: {
    bg: '#ea580c1f',
    fg: '#ea580c',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/></svg>'
  },
  vpn: {
    bg: '#7c3aed1f',
    fg: '#7c3aed',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" d="M12 3 4.5 6.5V12c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6.5L12 3Z"/><rect x="9" y="11" width="6" height="4.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path fill="none" stroke="currentColor" stroke-width="1.7" d="M10.2 11V9.5a1.8 1.8 0 0 1 3.6 0V11"/></svg>'
  },
  terminal: {
    bg: '#0f172a1f',
    fg: 'var(--ink)',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="m7.5 9.5 3 2.5-3 2.5m5 0h4"/></svg>'
  },
  pulso: {
    bg: 'linear-gradient(135deg,#0d2d6b26,#14e8d226)',
    fg: '#165dcc',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M3 12h3.5l2.5-6.5L12 18.5l2.8-8.5L16.8 12H21"/></svg>'
  }
};

function matchBrand(name, path) {
  const s = `${name || ''} ${path || ''}`.toLowerCase();
  if (/\bgemini\b/.test(s)) return 'gemini';
  if (/antigravity/.test(s)) return 'antigravity';
  if (/msedge|\bedge\b/.test(s)) return 'edge';
  if (/microsoft|windows|svchost|explorer|onedrive|teams|outlook|winword|excel|powerpnt|msmpeng|smartscreen|searchhost|runtimebroker|taskhost|winget|store/.test(s)) return 'microsoft';
  if (/chrome|chromium/.test(s)) return 'chrome';
  if (/vscode|\bcode\.exe\b|\/code$/.test(s)) return 'code';
  if (/chatgpt|openai/.test(s)) return 'chatgpt';
  if (/claude|anthropic/.test(s)) return 'claude';
  if (/firefox/.test(s)) return 'firefox';
  if (/brave/.test(s)) return 'brave';
  if (/discord/.test(s)) return 'discord';
  if (/telegram/.test(s)) return 'telegram';
  if (/whatsapp/.test(s)) return 'whatsapp';
  if (/spotify/.test(s)) return 'spotify';
  if (/steam/.test(s)) return 'steam';
  if (/docker/.test(s)) return 'docker';
  if (/\bgit\b|git-remote/.test(s)) return 'git';
  if (/\bnode(\.exe)?\b/.test(s)) return 'node';
  if (/python/.test(s)) return 'python';
  if (/cargo|rustc/.test(s)) return 'rust';
  if (/tailscale|wireguard|wg-quick|openvpn|nordvpn|protonvpn|mullvad|vpn/.test(s)) return 'vpn';
  if (/powershell|pwsh|cmd\.exe|windowsterminal|\bwt\.exe\b|bash|zsh/.test(s)) return 'terminal';
  if (/pulso|\bpulse\b/.test(s)) return 'pulso';
  return '';
}

function appIconHtml(a, large = false) {
  const path = String(a?.path || '');
  const sz = large ? ' lg' : '';
  const cached = appIconCache.get(path);
  if (cached) {
    return `<span class="appIco${sz}" data-icon-path="${esc(path)}"><img class="appIcoImg" src="${esc(cached)}" alt=""></span>`;
  }
  const key = matchBrand(a?.name, path);
  if (key && brandIcons[key]) {
    const b = brandIcons[key];
    return `<span class="appIco appIcoBrand${sz}" style="--brand:${b.bg};color:${b.fg}" data-icon-path="${esc(path)}">${b.svg}</span>`;
  }
  const ch = esc((a?.name || '?')[0]?.toUpperCase() || '?');
  return `<span class="initial${sz} ${avatarClass(a?.name)}" data-icon-path="${esc(path)}">${ch}</span>`;
}

async function hydrateAppIcons(list) {
  if (!native || !Array.isArray(list) || !list.length) return;
  const missing = [];
  for (const a of list) {
    const p = String(a?.path || '').trim();
    if (p && !appIconRequested.has(p) && !appIconCache.has(p)) {
      appIconRequested.add(p);
      missing.push(p);
      if (missing.length >= 64) break;
    }
  }
  if (!missing.length) return;
  try {
    const map = await native.invoke('app_icons', { paths: missing });
    if (!map || typeof map !== 'object') return;
    for (const [p, uri] of Object.entries(map)) {
      if (typeof uri === 'string' && uri.startsWith('data:image/')) appIconCache.set(p, uri);
    }
    for (const el of document.querySelectorAll('[data-icon-path]')) {
      const p = el.dataset.iconPath;
      const uri = appIconCache.get(p);
      if (!uri) continue;
      const large = el.classList.contains('lg');
      const wrap = document.createElement('span');
      wrap.className = `appIco${large ? ' lg' : ''}`;
      wrap.dataset.iconPath = p;
      const img = document.createElement('img');
      img.className = 'appIcoImg';
      img.src = uri;
      img.alt = '';
      wrap.appendChild(img);
      el.replaceWith(wrap);
    }
  } catch { }
}

const routeMeta = {
  VPN: ['vpn', 'var(--vpn)', 'lock'],
  Directo: ['direct', 'var(--blue)', 'globe'],
  Mobile: ['ok', 'var(--green)', 'zap'],
  'Sin determinar': ['local', 'var(--mut)', ''],
  Local: ['local', 'var(--line)', 'server'],
  'Túnel': ['tunnel', 'var(--tunnel)', 'shieldCheck']
};
function routeLabel(r) {
  if (r === 'Directo') return t('route_Directo');
  if (r === 'Sin determinar') return t('route_Sin');
  if (r === 'Túnel') return t('route_Túnel');
  if (r === 'VPN') return t('route_VPN');
  if (r === 'Local') return t('route_Local');
  if (r === 'Mobile') return t('route_Mobile');
  return r;
}

function createAndroidBridge() {
  if (!window.PulsoAndroid) return null;
  let seq = 0;
  const pending = {};
  window.__pulsoResolve = (id, ok, payload) => {
    const p = pending[id];
    if (!p) return;
    delete pending[id];
    if (ok) p.resolve(payload);
    else p.reject(new Error(payload));
  };
  return {
    invoke(name, payload) {
      return new Promise((resolve, reject) => {
        const id = ++seq;
        pending[id] = { resolve, reject };
        window.PulsoAndroid.call(id, name, JSON.stringify(payload || {}));
      });
    }
  };
}

const state = { view: 'home', app: 0, period: 'today', filter: '', route: '', q: '', op: -1, offset: 0, path: '' };
const tableState = {};
const tableRegistry = {};
const viewCache = {};
let data, settings = {}, lastSettings = {}, lastBlockedCount = 0, lastNavBlocked = -1, lastNavLang = '', revision = 0, search = '', appFilter = 'all', appSort = 'total', timer, tipLock = false;
const native = window.__TAURI__?.core || createAndroidBridge();

const fmtCache = { lang: '', num: null, date: null, time: null, monthLong: null, monthShort: null, regions: null, countries: new Map() };
function ensureFmt() {
  if (fmtCache.lang === lang) return fmtCache;
  const loc = locale();
  fmtCache.lang = lang;
  fmtCache.num = new Intl.NumberFormat(loc, { maximumFractionDigits: 2 });
  fmtCache.numInt = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
  fmtCache.date = new Intl.DateTimeFormat(loc, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  fmtCache.time = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  fmtCache.monthLong = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' });
  fmtCache.monthShort = new Intl.DateTimeFormat(loc, { month: 'short' });
  try { fmtCache.regions = new Intl.DisplayNames([lang], { type: 'region' }); } catch { fmtCache.regions = null; }
  fmtCache.countries.clear();
  return fmtCache;
}

function esc(v) {
  return String(v ?? '').replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&#39;', '"': '&quot;' }[c]));
}
function bytes(v = 0) {
  const f = ensureFmt();
  let n = Number(v), i = 0;
  while (n >= 1000 && i < 5) { n /= 1000; i++; }
  return (i ? f.num : f.numInt).format(n) + ' ' + ['B', 'KB', 'MB', 'GB', 'TB', 'PB'][i];
}
const date = ts => ts ? ensureFmt().date.format(new Date(Number(ts) * 1000)) : t('neverUpdated');
const shortTime = ts => ensureFmt().time.format(new Date(Number(ts) * 1000));
const country = c => {
  if (!c) return t('unknownCountry');
  const f = ensureFmt();
  if (f.countries.has(c)) return f.countries.get(c);
  let res = t('unknownCountry');
  try { res = f.regions?.of(c) || res; } catch {}
  f.countries.set(c, res);
  return res;
};
const total = r => (r.rx || 0) + (r.tx || 0);
const sum = (arr, k) => arr.reduce((s, v) => s + (v[k] || 0), 0);
const empty = txt => `<div class="empty">${esc(txt)}</div>`;
const row = (a, b) => `<div class="between">${a}${b}</div>`;
const title = (txt, extra = '') => row(`<h2>${txt}</h2>`, extra);
const go = (target, label, app = 0, ico = '', after = false) =>
  `<button type="button" class="link" data-view="${target}" data-id="${app}">${!after && ico ? icon(ico, 'sm') : ''}<span>${esc(label)}</span>${after && ico ? icon(ico, 'sm') : ''}</button>`;
const split = (rx, tx, m = rx + tx) => `<div class="bar"><i style="width:${100 * rx / (m || 1)}%"></i><i style="width:${100 * tx / (m || 1)}%"></i></div>`;
const amounts = r => `<div class="amtPair"><span class="amtVal blue">${icon('arrowDown', 'xs')}${bytes(r.rx)}</span><span class="amtVal green">${icon('arrowUp', 'xs')}${bytes(r.tx)}</span></div>`;
const pill = (text, cls = '', ico = '') => `<span class="pill ${cls}">${ico ? icon(ico, 'xs') : ''}${esc(text)}</span>`;
const routePills = r => (r || '').split(',').map(x => x.trim()).filter(Boolean).map(x => pill(routeLabel(x), routeMeta[x]?.[0] || '', routeMeta[x]?.[2] || '')).join(' ') || '<span class="muted">—</span>';

function pages(list) {
  return state.offset || list.length === 80
    ? `<div class="space between"><button type="button" data-step="-80" ${!state.offset ? 'disabled' : ''}>${icon('chevronLeft', 'sm')}${t('prev')}</button><small>${t('recordsRange', { a: state.offset + 1, b: state.offset + list.length })}</small><button type="button" data-step="80" ${list.length < 80 ? 'disabled' : ''}>${t('next')}${icon('chevronRight', 'sm')}</button></div>`
    : '';
}

function smartTable(id, cols, items, opts = {}) {
  const st = tableState[id] || (tableState[id] = { sortCol: opts.sortCol || '', sortDir: opts.sortDir || 'desc', filters: {} });
  tableRegistry[id] = { cols, items, opts };
  const hasFilters = cols.some(c => c.filter);
  const rowsHtml = computeSmartRows(id);
  const headHtml = `<tr class="cols">${cols.map(c => {
    const active = st.sortCol === c.key;
    const sIcon = !c.sortable ? esc(c.label) : `<button type="button" class="thBtn ${active ? 'active' : ''}" data-sort-table="${id}" data-sort-col="${c.key}"><span>${esc(c.label)}</span>${icon(active ? (st.sortDir === 'asc' ? 'sortAsc' : 'sortDesc') : 'sortNone', 'xs')}</button>`;
    return `<th class="${c.num ? 'num' : ''}">${sIcon}</th>`;
  }).join('')}</tr>`;
  const filterRow = hasFilters ? `<tr class="colFilters">${cols.map(c => {
    const val = st.filters[c.key] || '';
    if (!c.filter) return '<th></th>';
    if (c.filter === 'select') {
      const optsList = c.options || [...new Set(items.map(x => String(c.value ? c.value(x) : x[c.key] ?? '')).filter(Boolean))];
      return `<th><select class="colFilter" data-col-table="${id}" data-col-filter="${c.key}" aria-label="${esc(c.label)}"><option value="">${t('all')}</option>${optsList.map(o => `<option value="${esc(typeof o === 'object' ? o.v : o)}" ${val === (typeof o === 'object' ? o.v : o) ? 'selected' : ''}>${esc(typeof o === 'object' ? o.l : o)}</option>`).join('')}</select></th>`;
    }
    return `<th><input class="colFilter" data-col-table="${id}" data-col-filter="${c.key}" placeholder="${t('filterPlaceholder')}" aria-label="${esc(c.label)}" value="${esc(val)}"></th>`;
  }).join('')}</tr>` : '';

  return items.length
    ? `<div class="scroll"><table data-smart-table="${id}"><thead>${headHtml}${filterRow}</thead><tbody>${rowsHtml}</tbody></table></div>`
    : empty(opts.emptyText || t('noRecords'));
}

function computeSmartRows(id) {
  const reg = tableRegistry[id];
  const st = tableState[id];
  if (!reg || !st) return '';
  const { cols, items, opts } = reg;
  const filtered = items.filter(item => cols.every(c => {
    const f = (st.filters[c.key] || '').trim().toLowerCase();
    if (!f) return true;
    const raw = String(c.value ? c.value(item) : item[c.key] ?? '').toLowerCase();
    return c.filter === 'select' ? raw.split(',').some(x => x.trim() === f) || raw === f : raw.includes(f);
  }));
  const sc = cols.find(c => c.key === st.sortCol);
  const sorted = sc ? [...filtered].sort((a, b) => {
    const va = sc.sortVal ? sc.sortVal(a) : (sc.value ? sc.value(a) : a[sc.key]);
    const vb = sc.sortVal ? sc.sortVal(b) : (sc.value ? sc.value(b) : b[sc.key]);
    const cmp = (typeof va === 'number' && typeof vb === 'number')
      ? va - vb
      : String(va ?? '').localeCompare(String(vb ?? ''), lang, { numeric: true });
    return st.sortDir === 'asc' ? cmp : -cmp;
  }) : filtered;
  if (!sorted.length) return `<tr><td colspan="${cols.length}">${empty(t('noColMatch'))}</td></tr>`;
  return sorted.map(item => `<tr ${opts.rowAttrs ? opts.rowAttrs(item) : ''}>${cols.map(c => `<td class="${c.num ? 'num' : ''}">${c.render(item)}</td>`).join('')}</tr>`).join('');
}

function refreshSmartTableBody(id) {
  const tbl = document.querySelector(`table[data-smart-table="${id}"]`);
  if (!tbl) return;
  const st = tableState[id];
  tbl.querySelector('tbody').innerHTML = computeSmartRows(id);
  for (const btn of tbl.querySelectorAll('thead tr.cols .thBtn')) {
    const active = st.sortCol === btn.dataset.sortCol;
    btn.classList.toggle('active', active);
    const svg = btn.querySelector('svg');
    if (svg) svg.innerHTML = icons[active ? (st.sortDir === 'asc' ? 'sortAsc' : 'sortDesc') : 'sortNone'];
  }
}

function showTip(x, y, html) {
  tipLock = true;
  tip.innerHTML = html;
  tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = Math.min(window.innerWidth - r.width - 12, Math.max(12, x + 14)) + 'px';
  tip.style.top = Math.min(window.innerHeight - r.height - 12, Math.max(12, y - r.height - 10)) + 'px';
}
function hideTip() { tipLock = false; tip.hidden = true; }

function exportCsv(filename, headers, rows) {
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + [headers.map(cell).join(','), ...rows.map(r => r.map(cell).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast(t('exportedToast', { f: filename }));
}

function hexAscii(hex) {
  if (!hex) return '';
  const clean = String(hex).replace(/[^0-9a-fA-F]/g, '');
  const lines = [];
  for (let i = 0; i < clean.length; i += 32) {
    const slice = clean.slice(i, i + 32);
    const bytesArr = slice.match(/.{1,2}/g) || [];
    const hexPart = bytesArr.join(' ').padEnd(47, ' ');
    const ascii = bytesArr.map(b => {
      const code = parseInt(b, 16);
      return code >= 32 && code <= 126 ? String.fromCharCode(code) : '.';
    }).join('');
    lines.push(`${i.toString(16).padStart(4, '0')}  ${hexPart}  ${ascii}`);
  }
  return `<pre class="hexDump">${esc(lines.join('\n'))}</pre>`;
}

function speed() {
  const d = data.samples || [], byTime = Object.fromEntries(d.map(s => [s.ts, s]));
  const max = Math.max(1, ...d.flatMap(x => [x.rx || 0, x.tx || 0]));
  const pts = Array.from({ length: 60 }, (_, i) => {
    const ts = data.now - 59 + i;
    const s = byTime[ts] || { rx: 0, tx: 0 };
    return { i, ts, rx: s.rx || 0, tx: s.tx || 0 };
  });
  const totalRx = pts.reduce((a, p) => a + p.rx, 0);
  const totalTx = pts.reduce((a, p) => a + p.tx, 0);
  const avgRx = Math.round(totalRx / pts.length);
  const avgTx = Math.round(totalTx / pts.length);
  const nowPt = pts[pts.length - 1] || { rx: 0, tx: 0 };
  const path = k => pts.map((p, i) => `${i ? 'L' : 'M'}${i},${(96 - 88 * p[k] / max).toFixed(2)}`).join(' ');
  return `<div class="chartWrap" data-chart="speed">
    <svg viewBox="0 0 59 100" preserveAspectRatio="none" class="chart" role="img" aria-label="${t('liveTraffic')}">
      <defs>
        <linearGradient id="fillRx" x2="0" y2="1"><stop stop-color="var(--blue)" stop-opacity=".28"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient>
        <linearGradient id="fillTx" x2="0" y2="1"><stop stop-color="var(--green)" stop-opacity=".18"/><stop offset="1" stop-color="var(--green)" stop-opacity="0"/></linearGradient>
      </defs>
      <path d="M0 8H59M0 38H59M0 68H59M0 96H59" stroke="var(--line)" stroke-dasharray="3 4"/>
      <path d="${path('rx')}L59 100H0Z" fill="url(#fillRx)"/>
      <path d="${path('tx')}L59 100H0Z" fill="url(#fillTx)"/>
      <path d="${path('rx')}" stroke="var(--blue)" stroke-width="2" fill="none"/>
      <path d="${path('tx')}" stroke="var(--green)" stroke-width="2" fill="none"/>
      <line class="crosshair" x1="0" y1="0" x2="0" y2="100" stroke="var(--mut)" stroke-width="1.2" stroke-dasharray="4 4" visibility="hidden"/>
    </svg>
    ${row(`<small>${t('ago60')}</small>`, `<small>${t('peak', { v: bytes(max === 1 ? 0 : max) })}</small>`)}
  </div>
  <div class="liveStats">
    <div class="liveStat"><small>${t('liveAvg')}</small><div class="liveStatVals"><span class="amtVal blue">${icon('arrowDown', 'xs')}${bytes(avgRx)}/s</span><span class="amtVal green">${icon('arrowUp', 'xs')}${bytes(avgTx)}/s</span></div></div>
    <div class="liveStat"><small>${t('liveTotal')}</small><div class="liveStatVals"><span class="amtVal blue">${icon('arrowDown', 'xs')}${bytes(totalRx)}</span><span class="amtVal green">${icon('arrowUp', 'xs')}${bytes(totalTx)}</span></div></div>
    <div class="liveStat"><small>${t('liveNow')}</small><div class="liveStatVals"><span class="amtVal blue">${icon('arrowDown', 'xs')}${bytes(nowPt.rx)}/s</span><span class="amtVal green">${icon('arrowUp', 'xs')}${bytes(nowPt.tx)}/s</span></div></div>
  </div>`;
}

function world(big = false) {
  const list = data.countries || [], top = list.filter(r => atlas.points[r.country] && total(r) > 0);
  const max = Math.max(1, ...top.map(total));
  return `<div class="mapFrame"><svg class="map ${big ? 'large' : ''}" viewBox="0 0 720 308" role="img" aria-label="${t('estCountry')}">
    <path stroke="var(--line)" stroke-width=".6" stroke-dasharray="3 4" fill="none" d="M0 77H720M0 154H720M0 231H720M180 0V308M360 0V308M540 0V308"/>
    <path fill="var(--blue)" opacity=".2" fill-rule="evenodd" stroke="var(--card)" stroke-width=".7" d="${atlas.path}"/>
    ${top.map(x => {
      const [a, b] = atlas.points[x.country], r = 4 + Math.sqrt(total(x) / max) * 9;
      const active = state.filter === x.country;
      return `<g class="countryNode" data-country="${esc(x.country)}" data-tip="${esc(country(x.country))} · ${t('received')} ${bytes(x.rx)} · ${t('sent')} ${bytes(x.tx)}">
        <circle cx="${a}" cy="${b}" r="${r * 1.9}" fill="var(--blue)" opacity="${active ? '.34' : '.17'}"/>
        <circle class="bubble" cx="${a}" cy="${b}" r="${r}" fill="${active ? 'var(--green)' : 'var(--blue)'}" stroke="var(--edge)" stroke-width="${active ? '2.5' : '1.8'}"/>
      </g>`;
    }).join('')}
  </svg></div>`;
}

function appTable(id, list) {
  const maxApp = Math.max(1, ...list.map(total));
  const mList = modes();
  const routeOpts = ['VPN', 'Directo', 'Local', 'Túnel'].map(v => ({ v, l: routeLabel(v) }));
  return smartTable(id, [
    {
      key: 'name', label: t('app'), sortable: true, filter: 'text',
      value: a => `${a.name} ${a.path}`,
      sortVal: a => a.name,
      render: a => `<div class="appName">${appIconHtml(a, false)}<div style="min-width:0;flex:1"><div class="appTitleRow">${go('apps', a.name, a.id)}${a.blocked ? pill(t('blockedPill'), 'warn') : ''}</div><div class="miniBar"><i style="width:${Math.max(3, 100 * total(a) / maxApp)}%"></i></div></div></div>`
    },
    {
      key: 'routes', label: t('route'), sortable: true, filter: 'select', options: routeOpts,
      value: a => a.routes || '',
      render: a => routePills(a.routes)
    },
    { key: 'rx', label: t('received'), num: true, sortable: true, sortVal: a => a.rx || 0, render: a => `<span class="blue">${bytes(a.rx)}</span>` },
    { key: 'tx', label: t('sent'), num: true, sortable: true, sortVal: a => a.tx || 0, render: a => `<span class="green">${bytes(a.tx)}</span>` },
    { key: 'total', label: t('total'), num: true, sortable: true, sortVal: a => total(a), render: a => `<b>${bytes(total(a))}</b>` },
    {
      key: 'mode', label: t('capture'), sortable: true, filter: 'select', options: mList,
      value: a => mList[a.mode] || mList[0],
      render: a => pill(mList[a.mode] || mList[0], a.mode === 2 ? 'warn' : a.mode === 1 ? 'direct' : 'local')
    }
  ], list, { sortCol: 'total', sortDir: 'desc', rowAttrs: a => `data-app="${a.id}"` });
}

function flowTable(extra = '') {
  const list = data.flows || [];
  const appById = new Map((data.apps || []).map(a => [a.id, a]));
  const routes = [['', t('f_all')], ['VPN', t('route_VPN')], ['Directo', t('route_Directo')], ['Local', t('route_Local')], ['Túnel', t('route_Túnel')]];
  const routeOpts = ['VPN', 'Directo', 'Local', 'Túnel'].map(v => ({ v, l: routeLabel(v) }));
  const controls = `<div class="between space" style="gap:8px">
    <div class="chips">${routes.map(([val, lbl]) => `<button type="button" class="chip" data-route="${esc(val)}" aria-pressed="${state.route === val}">${esc(lbl)}</button>`).join('')}</div>
    <div class="inline">
      <div class="searchWrap"><input id="flowSearch" style="width:215px" placeholder="${t('searchIpPort')}" aria-label="${t('searchIpPort')}" value="${esc(state.q)}">${icon('search')}</div>
      ${list.length ? `<button type="button" id="csvFlows">${icon('download')}${t('exportCsv')}</button>` : ''}
    </div>
  </div>`;
  const tbl = smartTable('flows', [
    { key: 'ts', label: t('date'), sortable: true, sortVal: r => r.ts, render: r => date(r.ts) },
    {
      key: 'name', label: t('process'), sortable: true, filter: 'text',
      value: r => `${r.name} ${r.pid} ${r.service || ''}`,
      render: r => {
        const appObj = appById.get(r.app) || { name: r.name, path: r.path || r.name };
        return `<div class="inline" style="gap:8px;flex-wrap:nowrap">${appIconHtml(appObj, false)}<div style="min-width:0">${go('apps', r.name, r.app)}<div><small>PID ${r.pid} ${esc(r.service)}</small></div></div></div>`;
      }
    },
    {
      key: 'ip', label: t('destination'), sortable: true, filter: 'text',
      value: r => `${r.ip}:${r.port} ${country(r.country)}`,
      render: r => `<span class="mono">${esc(r.ip)}:${r.port}</span><br><small>${esc(country(r.country))}</small>`
    },
    {
      key: 'proto', label: t('protocol'), sortable: true, filter: 'text',
      value: r => `${r.proto} ${r.service_label || ''} ${r.local}:${r.src}`,
      render: r => `${pill(r.service_label ? `${r.proto} · ${r.service_label}` : r.proto, 'local')}<br><small>${esc(r.local)}:${r.src}</small>`
    },
    {
      key: 'route', label: t('route'), sortable: true, filter: 'select', options: routeOpts,
      value: r => r.route || '',
      render: r => routePills(r.route)
    },
    {
      key: 'total', label: t('traffic'), num: true, sortable: true,
      sortVal: r => (r.rx || 0) + (r.tx || 0),
      render: r => `<span class="amtVal blue">${icon('arrowDown', 'xs')}${bytes(r.rx)}</span><br><span class="amtVal green">${icon('arrowUp', 'xs')}${bytes(r.tx)}</span>`
    }
  ], list, { sortCol: 'ts', sortDir: 'desc' });
  return `<section>${title(t('connections'), extra || `<small>${t('connectionsSub')}</small>`)}${controls}${tbl}${pages(list)}</section>`;
}

function home() {
  const internet = (data.routes || []).filter(x => ['VPN', 'Directo', 'Mobile', 'Sin determinar'].includes(x.route));
  const rx = sum(internet, 'rx'), tx = sum(internet, 'tx'), netTotal = rx + tx;
  const vpnBytes = total((data.routes || []).find(x => x.route === 'VPN') || {});
  const vpnPct = netTotal ? Math.round(100 * vpnBytes / netTotal) : 0;
  const samples = data.samples || [];
  const latest = samples.find(s => s.ts === data.now) || samples[samples.length - 1] || { rx: 0, tx: 0 };
  const peak = Math.max(0, ...samples.map(s => Math.max(s.rx || 0, s.tx || 0)));
  const list = (data.countries || []).filter(c => c.country);
  const maxC = Math.max(1, ...list.map(total));
  const blockedN = data.blocked_count ?? (data.apps || []).filter(a => a.blocked).length;
  const hasMobile = settings.platform === 'android' || (data.routes || []).some(x => x.route === 'Mobile');
  const allRoutes = hasMobile ? ['Directo', 'Mobile', 'VPN', 'Local'] : ['VPN', 'Directo', 'Sin determinar', 'Local', 'Túnel'];
  const allRouteSum = Math.max(1, sum(data.routes || [], 'rx') + sum(data.routes || [], 'tx'));

  return `<div class="kpiGrid">
    <div class="kpi"><div class="kpiHead"><small>${t('internetUsage')}</small><span class="kpiIcon">${icon('activity')}</span></div><div class="kpiValue">${bytes(netTotal)}</div>${amounts({ rx, tx })}</div>
    <div class="kpi"><div class="kpiHead"><small>${t('currentSpeed')}</small><span class="kpiIcon green">${icon('zap')}</span></div><div class="kpiValue">${bytes((latest.rx || 0) + (latest.tx || 0))}/s</div><small>${t('peak60', { v: bytes(peak) })}</small></div>
    <div class="kpi"><div class="kpiHead"><small>${t('activeApps')}</small><span class="kpiIcon vpn">${icon('layers')}</span></div><div class="kpiValue">${(data.apps || []).length}</div><small>${t('viaVpn', { n: vpnPct })}</small></div>
    <div class="kpi"><div class="kpiHead"><small>${t('protection')}</small><span class="kpiIcon ${blockedN ? 'warn' : 'green'}">${icon(blockedN ? 'shieldAlert' : 'shieldCheck')}</span></div><div class="kpiValue ${blockedN ? 'warn' : 'green'}">${blockedN ? t('blockedCount', { n: blockedN }) : t('noBlocks')}</div><small>${t('activeRules', { n: Number(settings.riskCount || 0).toLocaleString(locale()) })}</small></div>
  </div>
  <div class="grid">
    <section class="liveCard">${title(t('liveTraffic'), `<div class="inline">${pill(t('download'), 'direct', 'arrowDown')}${pill(t('upload'), 'ok', 'arrowUp')}<span class="tag">60 s</span></div>`)}
      ${speed()}</section>
    <section>${title(t('globalDest'), go('map', t('viewMap'), 0, 'chevronRight', true))}${world()}
      ${list.length ? list.slice(0, 4).map(c => `<div class="between" style="margin-top:8px"><div class="inline" style="gap:8px"><span class="ccBadge">${esc(c.country || '—')}</span><div><b>${esc(country(c.country))}</b><div class="miniBar"><i style="width:${Math.max(4, 100 * total(c) / maxC)}%"></i></div></div></div>${amounts(c)}</div>`).join('') : `<p>${t('noGeoYet')}</p>`}
      <small class="space" style="display:block">${t('geoAttr')}</small></section>
  </div>
  ${blockedN ? `<div class="note between"><b>${t('blockRequested', { n: blockedN })}</b>${go('alerts', t('reviewQuarantine'), 0, 'chevronRight', true)}</div>` : ''}
  <section>${title(t('netRoutes'), `<small>${t('netRoutesSub')}</small>`)}
    <div class="stackBar">${allRoutes.map(k => {
      const v = total((data.routes || []).find(x => x.route === k) || {});
      const w = 100 * v / allRouteSum;
      return w > 0 ? `<span style="width:${w.toFixed(2)}%;background:${routeMeta[k][1]}" title="${esc(routeLabel(k))}: ${bytes(v)}"></span>` : '';
    }).join('')}</div>
    <div class="inline space">${allRoutes.map(k => {
      const a = (data.routes || []).find(x => x.route === k);
      const v = a ? total(a) : 0;
      const pct = Math.round(100 * v / allRouteSum);
      return `<div style="flex:1;min-width:100px"><small class="inline" style="gap:6px"><span class="dot" style="background:${routeMeta[k][1]}"></span>${esc(routeLabel(k))}</small><h2>${bytes(v)}</h2><small>${pct}%</small></div>`;
    }).join('')}</div></section>
  <section>${title(t('topApps'), go('apps', t('viewAll'), 0, 'chevronRight', true))}${appTable('homeApps', (data.apps || []).slice(0, 6))}</section>
  <section>${title(t('adapters'), `<small>${t('adaptersSub')}</small>`)}${smartTable('adapters', [
    { key: 'name', label: t('iface'), sortable: true, filter: 'text', render: a => `<b>${esc(a.name)}</b>` },
    { key: 'route', label: t('type'), sortable: true, filter: 'select', render: a => routePills(a.route) },
    { key: 'rx', label: t('received'), num: true, sortable: true, sortVal: a => a.rx || 0, render: a => `<span class="blue">${bytes(a.rx)}</span>` },
    { key: 'tx', label: t('sent'), num: true, sortable: true, sortVal: a => a.tx || 0, render: a => `<span class="green">${bytes(a.tx)}</span>` }
  ], data.interfaces || [], { sortCol: 'rx', sortDir: 'desc' })}</section>`;
}

function filteredApps() {
  const q = search.toLowerCase();
  const list = (data.apps || []).filter(r => {
    if (q && !r.path.toLowerCase().includes(q) && !r.name.toLowerCase().includes(q)) return false;
    if (appFilter === 'vpn') return (r.routes || '').includes('VPN');
    if (appFilter === 'direct') return (r.routes || '').includes('Directo');
    if (appFilter === 'blocked') return !!r.blocked;
    if (appFilter === 'capture') return r.mode > 0;
    return true;
  });
  const cmp = {
    total: (a, b) => total(b) - total(a),
    rx: (a, b) => b.rx - a.rx,
    tx: (a, b) => b.tx - a.tx,
    name: (a, b) => a.name.localeCompare(b.name, lang),
    blocked: (a, b) => (b.blocked - a.blocked) || (total(b) - total(a))
  }[appSort];
  return [...list].sort(cmp);
}

function apps() {
  const a = (data.apps || []).find(x => x.id === state.app);
  if (!a) {
    const list = filteredApps();
    const chips = [['all', t('f_all')], ['vpn', t('f_vpn')], ['direct', t('f_direct')], ['blocked', t('f_blocked')], ['capture', t('f_capture')]];
    return `<section>${title(t('appUsageTitle'), `<div class="inline">
      <div class="searchWrap"><input style="width:220px" id="search" placeholder="${t('searchApp')}" aria-label="${t('searchApp')}" value="${esc(search)}">${icon('search')}</div>
      <select id="appSort" aria-label="${t('appUsageTitle')}">
        <option value="total" ${appSort === 'total' ? 'selected' : ''}>${t('sortTotal')}</option>
        <option value="rx" ${appSort === 'rx' ? 'selected' : ''}>${t('sortRx')}</option>
        <option value="tx" ${appSort === 'tx' ? 'selected' : ''}>${t('sortTx')}</option>
        <option value="name" ${appSort === 'name' ? 'selected' : ''}>${t('sortName')}</option>
        <option value="blocked" ${appSort === 'blocked' ? 'selected' : ''}>${t('sortBlocked')}</option>
      </select>
      ${list.length ? `<button type="button" id="csvApps">${icon('download')}${t('exportCsv')}</button>` : ''}
    </div>`)}
    <div class="chips space">${chips.map(([k, lbl]) => `<button type="button" class="chip" data-appfilter="${k}" aria-pressed="${appFilter === k}">${lbl}</button>`).join('')}</div>
    <div id="appList">${appTable('appsMain', list)}</div></section>${flowTable()}`;
  }
  const topCountries = (data.countries || []).filter(c => c.country).slice(0, 5);
  const mList = modes();
  const capDescs = [t('capDesc0'), t('capDesc1'), t('capDesc2')];
  return `<section>
    ${row(go('apps', viewName('apps'), 0, 'chevronLeft'), `<div class="inline">${routePills(a.routes)}${a.blocked ? pill(t('blockActive'), 'warn') : pill(t('allowed'), 'ok')}</div>`)}
    <div class="inline space" style="gap:14px">
      ${appIconHtml(a, true)}
      <div style="min-width:0;flex:1">
        <h2>${esc(a.name)}</h2>
        <div class="inline" style="margin-top:4px"><span class="mono muted">${esc(a.path)}</span><button type="button" class="link" id="copyPath" data-copy="${esc(a.path)}">${icon('copy', 'sm')}${t('copyPath')}</button></div>
      </div>
    </div>
    <div class="kpiGrid space" style="grid-template-columns:repeat(3,minmax(0,1fr))">
      <div class="kpi"><div class="kpiHead"><small>${t('total')}</small><span class="kpiIcon">${icon('activity')}</span></div><div class="kpiValue">${bytes(total(a))}</div></div>
      <div class="kpi"><div class="kpiHead"><small>${t('received')}</small><span class="kpiIcon">${icon('arrowDown')}</span></div><div class="kpiValue blue">${bytes(a.rx)}</div></div>
      <div class="kpi"><div class="kpiHead"><small>${t('sent')}</small><span class="kpiIcon green">${icon('arrowUp')}</span></div><div class="kpiValue green">${bytes(a.tx)}</div></div>
    </div>
    <div class="rule between">
      <div><b>${t('packetCapture')}</b><p>${capDescs[a.mode] || capDescs[0]}</p></div>
      <select id="capture" aria-label="${t('packetCapture')}">${mList.map((m, i) => `<option value="${i}" ${i === a.mode ? 'selected' : ''}>${m}</option>`).join('')}</select>
    </div>
    <small>${esc(settings.pcap || t('pcapHint'))}</small>
    <div class="rule between">
      <button type="button" class="${a.blocked ? 'primary' : 'danger'}" data-action="${a.blocked ? 'restore' : 'block'}" data-id="${a.id}">${icon(a.blocked ? 'shieldCheck' : 'shieldBan')}${a.blocked ? t('restoreNet') : t('blockNet')}</button>
      <div class="inline">${go('files', t('files'), a.id)}${go('history', t('history'), a.id)}${go('map', t('destinations'), a.id)}${go('analysis', t('analysis'), a.id)}</div>
    </div>
    ${a.status ? `<p class="space">${esc(a.status)}</p>` : ''}
  </section>
  <div class="grid">
    <section>${title(t('live60'))}${speed()}</section>
    <section>${title(t('appDest'), go('map', t('viewMap'), a.id, 'chevronRight', true))}${topCountries.length ? topCountries.map(c => row(`<span class="inline" style="gap:8px"><span class="ccBadge">${esc(c.country || '—')}</span><b>${esc(country(c.country))}</b></span>`, amounts(c))).join('') : empty(t('noExtDest'))}</section>
  </div>
  ${flowTable()}
  <section>${title(t('recentPackets'), `<small>${t('dpiSub')}</small>`)}${smartTable('packets', [
    { key: 'ts', label: t('time'), sortable: true, sortVal: x => x.ts, render: x => date(x.ts) },
    { key: 'ip', label: 'IP', sortable: true, filter: 'text', render: x => `<span class="mono">${esc(x.ip)}</span>` },
    { key: 'l7', label: 'DPI / Protocol', sortable: true, filter: 'text', value: x => `${x.l7 || x.l4 || ''} ${x.host || ''} ${x.summary || ''}`, render: x => `${x.l7 ? pill(x.l7, x.l7 === 'HTTP' ? 'warn' : 'direct') : pill(x.l4 || '—', 'local')}${x.host ? `<div class="mono" style="margin-top:3px">${esc(x.host)}</div>` : ''}${x.summary ? `<small>${esc(x.summary)}</small>` : ''}` },
    { key: 'bytes', label: t('size'), num: true, sortable: true, sortVal: x => x.bytes || 0, render: x => bytes(x.bytes) },
    { key: 'preview', label: t('dump'), render: x => hexAscii(x.preview) }
  ], data.packets || [], { sortCol: 'ts', sortDir: 'desc' })}</section>`;
}

function mapView() {
  const list = data.countries || [];
  const maxC = Math.max(1, ...list.map(total));
  const grand = Math.max(1, list.reduce((s, c) => s + total(c), 0));
  return `<section>${title(t('estCountry'), state.filter ? `<button type="button" class="chip" data-country="" aria-pressed="true">${t('filterChip', { c: country(state.filter) })}${icon('x', 'xs')}</button>` : '')}
    ${world(true)}<small>${t('mapHint')}</small>
    ${smartTable('countries', [
      { key: 'country', label: t('countryCol'), sortable: true, filter: 'text', value: c => `${c.country} ${country(c.country)}`, render: c => `<div class="inline" style="gap:8px;flex-wrap:nowrap"><span class="ccBadge">${esc(c.country || '—')}</span><div style="min-width:0;flex:1">${c.country ? `<button type="button" class="link" data-country="${esc(c.country)}">${esc(country(c.country))}</button>` : t('unknownCountry')}<div class="miniBar"><i style="width:${Math.max(3, 100 * total(c) / maxC)}%"></i></div></div></div>` },
      { key: 'rx', label: t('received'), num: true, sortable: true, sortVal: c => c.rx || 0, render: c => `<span class="blue">${bytes(c.rx)}</span>` },
      { key: 'tx', label: t('sent'), num: true, sortable: true, sortVal: c => c.tx || 0, render: c => `<span class="green">${bytes(c.tx)}</span>` },
      { key: 'total', label: t('total'), num: true, sortable: true, sortVal: c => total(c), render: c => `<b>${bytes(total(c))}</b>` },
      { key: 'pct', label: t('share'), num: true, sortable: true, sortVal: c => total(c), render: c => `${(100 * total(c) / grand).toFixed(1)}%` }
    ], list, { sortCol: 'total', sortDir: 'desc' })}</section>${flowTable()}`;
}

function analysisView() {
  const a = data.analysis || {};
  const s = a.summary || {};
  const protos = a.protocols || [];
  const ports = a.top_ports || [];
  const findings = a.findings || [];
  const scores = a.app_scores || [];
  const hosts = a.decoded_hosts || [];
  const protoColors = { TCP: 'var(--blue)', UDP: 'var(--green)', ICMP: 'var(--vpn)' };
  const circ = 2 * Math.PI * 44;
  let offset = 0;
  const donutSvg = protos.length ? `<div class="donutWrap">
    <svg class="donutSvg" viewBox="0 0 110 110" role="img" aria-label="${t('protoDist')}">
      <circle cx="55" cy="55" r="44" fill="none" stroke="var(--line)" stroke-width="14"/>
      ${protos.map((p, idx) => {
        const len = circ * (p.share_pct || 0) / 100;
        const color = protoColors[p.proto] || ['var(--tunnel)', 'var(--warn)', 'var(--mut)'][idx % 3];
        const seg = `<circle cx="55" cy="55" r="44" fill="none" stroke="${color}" stroke-width="14" stroke-dasharray="${len.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"/>`;
        offset += len;
        return seg;
      }).join('')}
    </svg>
    <div class="donutLegend">${protos.map((p, idx) => {
      const color = protoColors[p.proto] || ['var(--tunnel)', 'var(--warn)', 'var(--mut)'][idx % 3];
      return row(`<span class="inline" style="gap:7px"><span class="dot" style="background:${color}"></span><b>${esc(p.proto)}</b></span>`, `<span>${p.share_pct}% · ${bytes(p.total)}</span>`);
    }).join('')}</div>
  </div>` : empty(t('noProtoSamples'));

  const maxPort = Math.max(1, ...ports.map(p => p.total || 0));
  const portsHtml = ports.length ? ports.slice(0, 8).map(p => `
    <div style="margin-top:8px">
      ${row(`<span class="inline" style="gap:6px"><b>${p.port}/${esc(p.proto)}</b><small>${esc(p.service)}</small>${p.cleartext ? pill(t('cleartextBadge'), 'warn') : ''}</span>`, `<b>${bytes(p.total)}</b>`)}
      <div class="miniBar" style="max-width:100%"><i style="width:${Math.max(3, 100 * (p.total || 0) / maxPort)}%"></i></div>
    </div>`).join('') : empty(t('noPortActivity'));

  return `<div class="kpiGrid">
    <div class="kpi"><div class="kpiHead"><small>${t('findings')}</small><span class="kpiIcon ${s.findings_count ? 'warn' : 'green'}">${icon(s.findings_count ? 'alertTriangle' : 'shieldCheck')}</span></div><div class="kpiValue ${s.findings_count ? 'warn' : 'green'}">${s.findings_count || 0}</div><small>${t('anomaliesDetected')}</small></div>
    <div class="kpi"><div class="kpiHead"><small>${t('cleartextTraffic')}</small><span class="kpiIcon ${(s.cleartext_bytes || 0) > 0 ? 'warn' : 'green'}">${icon('lock')}</span></div><div class="kpiValue">${bytes(s.cleartext_bytes || 0)}</div><small>${t('pctOfTraffic', { n: s.cleartext_pct || 0 })}</small></div>
    <div class="kpi"><div class="kpiHead"><small>${t('uniqueIps')}</small><span class="kpiIcon">${icon('globe')}</span></div><div class="kpiValue">${s.unique_ips || 0}</div><small>${t('distinctPorts', { n: s.unique_ports || 0 })}</small></div>
    <div class="kpi"><div class="kpiHead"><small>${t('dpiHosts')}</small><span class="kpiIcon vpn">${icon('activity')}</span></div><div class="kpiValue">${s.decoded_count || 0}</div><small>TLS SNI / DNS / HTTP</small></div>
  </div>
  <section>${title(t('behaviorFindings'), `<small>${t('behaviorSub')}</small>`)}${findings.length ? findings.map(f => `
    <div class="rule between">
      <div style="min-width:0;flex:1">
        <div class="inline">${pill(f.severity === 'high' ? t('riskHigh') : f.severity === 'medium' ? t('riskMed') : t('riskInfo'), f.severity === 'high' ? 'danger' : f.severity === 'medium' ? 'warn' : 'direct')}<b>${esc(f.title)}</b><span class="tag">${esc(f.metric)}</span></div>
        <p>${esc(f.detail)}</p>
      </div>
      <div class="inline">${go('apps', t('inspect'), f.app_id)}</div>
    </div>`).join('') : empty(t('noAnomalies'))}</section>
  <div class="grid">
    <section>${title(t('protoDist'))}${donutSvg}</section>
    <section>${title(t('topPorts'))}${portsHtml}</section>
  </div>
  <section>${title(t('riskMatrix'), `<small>${t('riskMatrixSub')}</small>`)}${smartTable('riskMatrix', [
    { key: 'name', label: t('app'), sortable: true, filter: 'text', value: x => `${x.name} ${x.path}`, render: x => go('apps', x.name, x.id) },
    { key: 'level', label: t('level'), sortable: true, filter: 'select', options: ['Alto', 'Medio', 'Bajo'], render: x => pill(`${x.level} (${x.risk_score})`, x.level === 'Alto' ? 'danger' : x.level === 'Medio' ? 'warn' : 'ok') },
    { key: 'tx_ratio_pct', label: t('uploadPct'), num: true, sortable: true, sortVal: x => x.tx_ratio_pct || 0, render: x => `${x.tx_ratio_pct}%` },
    { key: 'unique_ips', label: t('ipsPorts'), num: true, sortable: true, sortVal: x => x.unique_ips || 0, render: x => `${x.unique_ips} / ${x.unique_ports}` },
    { key: 'signals', label: t('signals'), filter: 'text', value: x => (x.signals || []).join(' '), render: x => (x.signals || []).map(sig => pill(sig, 'local')).join(' ') || `<span class="muted">${t('normal')}</span>` },
    { key: 'total', label: t('total'), num: true, sortable: true, sortVal: x => x.total || 0, render: x => `<b>${bytes(x.total)}</b>` }
  ], scores, { sortCol: 'risk_score', sortDir: 'desc' })}</section>
  <section>${title(t('decodedTitle'), `<small>${t('decodedSub')}</small>`)}${smartTable('dpiHosts', [
    { key: 'ts', label: t('time'), sortable: true, sortVal: x => x.ts, render: x => date(x.ts) },
    { key: 'app_name', label: t('app'), sortable: true, filter: 'text', render: x => go('apps', x.app_name, x.app) },
    { key: 'l7', label: t('protocol'), sortable: true, filter: 'select', render: x => pill(x.l7 || x.l4, x.l7 === 'HTTP' ? 'warn' : 'direct') },
    { key: 'host', label: t('hostnameCol'), sortable: true, filter: 'text', render: x => `<span class="mono">${esc(x.host || x.ip)}</span>` },
    { key: 'summary', label: t('detail'), filter: 'text', render: x => `<small>${esc(x.summary)}</small>` }
  ], hosts, { sortCol: 'ts', sortDir: 'desc', emptyText: t('dpiEmpty') })}</section>`;
}

function history() {
  const all = data.months || [], peak = [...all].sort((a, b) => total(b) - total(a))[0];
  const grandTotal = all.reduce((s, m) => s + total(m), 0);
  const avg = all.length ? grandTotal / all.length : 0;
  const label = m => ensureFmt().monthLong.format(new Date(m + '-15T12:00:00'));
  const shortLabel = m => ensureFmt().monthShort.format(new Date(m + '-15T12:00:00'));
  const chartMonths = [...all].slice(0, 12).reverse();
  const maxBar = Math.max(1, ...chartMonths.map(total));

  const barSvg = chartMonths.length ? `<svg viewBox="0 0 ${chartMonths.length * 44} 130" class="barChart" role="img" aria-label="${t('monthlyUsage')}">
    ${chartMonths.map((m, idx) => {
      const x = idx * 44 + 8, rxH = 92 * m.rx / maxBar, txH = 92 * m.tx / maxBar;
      const tipText = `${label(m.month)} · ${t('received')} ${bytes(m.rx)} · ${t('sent')} ${bytes(m.tx)}`;
      return `<g data-tip="${esc(tipText)}">
        <rect x="${x}" y="${102 - rxH}" width="12" height="${Math.max(1, rxH)}" rx="3" fill="var(--blue)"/>
        <rect x="${x + 14}" y="${102 - txH}" width="12" height="${Math.max(1, txH)}" rx="3" fill="var(--green)"/>
        <text x="${x + 13}" y="120" text-anchor="middle" fill="var(--mut)" font-size="9">${esc(shortLabel(m.month))}</text>
      </g>`;
    }).join('')}
  </svg>` : '';

  return `${all.length ? `<div class="kpiGrid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
    <div class="kpi"><div class="kpiHead"><small>${t('histTotal')}</small><span class="kpiIcon">${icon('clock')}</span></div><div class="kpiValue">${bytes(grandTotal)}</div><small>${t('monthsRecorded', { n: all.length })}</small></div>
    <div class="kpi"><div class="kpiHead"><small>${t('peakMonth', { m: label(peak.month) })}</small><span class="kpiIcon green">${icon('zap')}</span></div><div class="kpiValue blue">${bytes(total(peak))}</div>${amounts(peak)}</div>
    <div class="kpi"><div class="kpiHead"><small>${t('monthlyAvg')}</small><span class="kpiIcon vpn">${icon('activity')}</span></div><div class="kpiValue">${bytes(avg)}</div><small>${t('internetOnly')}</small></div>
  </div>` : ''}
  <section>${title(t('monthlyUsage'), `<small>${t('allHistory')}</small>`)}
    ${peak ? `${barSvg}${all.map(m => `<div class="rule">${row(`<b>${label(m.month)}</b>`, amounts(m) + `<b>${bytes(total(m))}</b>`)}${split(m.rx, m.tx, total(peak))}</div>`).join('')}` : empty(t('firstData'))}
  </section>`;
}

function alerts() {
  const blockedApps = (data.apps || []).filter(a => a.blocked);
  const protectOn = settings.protect !== '0';
  return `<div class="kpiGrid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
    <div class="kpi"><div class="kpiHead"><small>${t('protStatus')}</small><span class="kpiIcon ${protectOn ? 'green' : 'warn'}">${icon(protectOn ? 'shieldCheck' : 'shieldAlert')}</span></div><div class="kpiValue ${protectOn ? 'green' : 'warn'}">${protectOn ? t('active') : t('paused')}</div><small>${t('watchedRanges', { n: Number(settings.riskCount || 0).toLocaleString(locale()) })}</small></div>
    <div class="kpi"><div class="kpiHead"><small>${t('isolatedApps')}</small><span class="kpiIcon ${blockedApps.length ? 'warn' : ''}">${icon('shieldBan')}</span></div><div class="kpiValue ${blockedApps.length ? 'warn' : ''}">${blockedApps.length}</div><small>${t('perExeIsolation')}</small></div>
    <div class="kpi"><div class="kpiHead"><small>${t('recentIncidents')}</small><span class="kpiIcon">${icon('activity')}</span></div><div class="kpiValue">${(data.alerts || []).length}</div><small>${t('last100')}</small></div>
  </div>
  <section>${title(t('isolatedApps'), settings.platform === 'android' ? `<button type="button" class="${settings.vpnActive === '1' ? '' : 'primary'}" data-android-cmd="toggle_vpn">${icon('shieldCheck', 'sm')}${settings.vpnActive === '1' ? t('toggleVpnOff') : t('toggleVpnOn')}</button>` : '')}${appTable('isolatedApps', blockedApps)}</section>
  <section>${title(t('recentAlerts'), `<small>${t('last100')}</small>`)}${(data.alerts || []).map(r => {
    const rem = r.until > data.now ? Math.ceil((r.until - data.now) / 60) : 0;
    return `<div class="rule">
      ${row(go('apps', r.name, r.app), `<small>${date(r.ts)}</small>`)}
      <h3 class="space">${esc(r.ip)} · ${r.port} / ${esc(r.proto)} · ${routePills(r.route)}</h3>
      <p>${esc(r.source)} · PID ${r.pid} · ${esc(r.service || '—')}</p>
      <div class="mono muted">${esc(r.path)}</div>
      <p class="warn">${esc(r.action)} · ${bytes(r.bytes)}</p>
      <div class="inline">${go('files', t('checkFiles'), r.app)}
        ${r.blocked ? `<button type="button" class="primary" data-action="restore" data-id="${r.app}">${icon('shieldCheck', 'sm')}${t('restoreNet')}</button><button type="button" data-action="allow" data-id="${r.app}" data-alert="${r.id}">${t('allow15m')}</button>` : rem > 0 ? pill(t('exActive', { m: rem }), 'ok') : pill(t('noActiveBlock'), 'local')}
      </div>
    </div>`;
  }).join('') || empty(t('noAlerts'))}</section>`;
}

function files() {
  const oNames = opNames();
  const ops = [[-1, t('f_all')], [0, oNames[0]], [1, oNames[1]], [2, oNames[2]], [3, oNames[3]]];
  const list = data.files || [];
  return `<section>${title(t('fileActivity'), list.length ? `<button type="button" id="csvFiles">${icon('download')}${t('exportCsv')}</button>` : '')}
    <p>${t('fileHint')}</p>
    <form class="inline" id="pathForm">
      <div class="searchWrap" style="flex:1;min-width:200px"><input aria-label="${t('searchPath')}" placeholder="${t('searchPath')}" value="${esc(state.path)}" id="path">${icon('search')}</div>
      <button type="submit">${t('search')}</button>
    </form>
    <div class="chips space">${ops.map(([k, lbl]) => `<button type="button" class="chip" data-op="${k}" aria-pressed="${state.op === k}">${lbl}</button>`).join('')}</div>
    ${smartTable('files', [
      { key: 'ts', label: t('date'), sortable: true, sortVal: f => f.ts, render: f => date(f.ts) },
      { key: 'name', label: t('app'), sortable: true, filter: 'text', value: f => `${f.name} ${f.pid}`, render: f => `${go('apps', f.name, f.app)}<br><small>PID ${f.pid}</small>` },
      { key: 'op', label: t('action'), sortable: true, filter: 'select', options: oNames, value: f => oNames[f.op] || t('op_other'), render: f => pill(oNames[f.op] || t('op_other'), opClasses[f.op] || 'local') },
      { key: 'path', label: t('path'), sortable: true, filter: 'text', render: f => `<span class="mono">${esc(f.path)}</span>` }
    ], list, { sortCol: 'ts', sortDir: 'desc' })}${pages(list)}</section>`;
}

function mcpBinPath() {
  const isWin = /Windows/i.test(navigator.userAgent) || String(settings.sensor || '').includes('ETW');
  return isWin ? 'C:\\Program Files\\Pulso\\pulso-agent.exe' : '/usr/lib/pulso/pulso-agent';
}

function mcpSnippet() {
  return JSON.stringify({ mcpServers: { pulso: { command: mcpBinPath(), args: ['--mcp'] } } }, null, 2);
}

function mcpPrompt(agent) {
  const bin = mcpBinPath();
  const tools = 'pulso_get_overview, pulso_list_apps, pulso_inspect_app, pulso_list_connections, pulso_list_destinations, pulso_list_files, pulso_list_alerts, pulso_analyze_traffic, pulso_block_app, pulso_restore_app, pulso_allow_alert_ip, pulso_set_capture_mode, pulso_update_risk_rules, pulso_check_update';
  if (lang === 'es') {
    if (agent === 'chatgpt') {
      return `Actúa como analista local de red y seguridad usando el servidor MCP de Pulse en este equipo.\n\nConexión MCP (stdio):\n- Comando: ${bin}\n- Argumentos: --mcp\n\nHerramientas disponibles: ${tools}.\n\nInstrucciones:\n1. Empieza con pulso_get_overview y pulso_analyze_traffic para detectar subidas inusuales, tráfico sin cifrar o destinos desconocidos.\n2. Inspecciona aplicaciones concretas con pulso_inspect_app antes de sugerir cambios.\n3. Pide mi confirmación antes de ejecutar acciones destructivas como pulso_block_app o modificar pulso_update_risk_rules.`;
    }
    if (agent === 'claude') {
      return `Configura en Claude Desktop el servidor MCP local "pulso" (archivo claude_desktop_config.json):\n\n${mcpSnippet()}\n\nCuando te pida auditar mi red:\n- Usa pulso_get_overview, pulso_analyze_traffic y pulso_list_alerts para evaluar riesgos.\n- Detalla hallazgos por aplicación con pulso_inspect_app y pulso_list_connections.\n- Solicita confirmación explícita antes de usar pulso_block_app, pulso_restore_app o pulso_update_risk_rules.`;
    }
    return `Usa el servidor MCP local "pulso" en Antigravity para monitorizar el tráfico y los procesos de este equipo.\n\nRegistro MCP (mcp_config.json):\n${mcpSnippet()}\n\nFlujo recomendado:\n- Diagnóstico: pulso_get_overview + pulso_analyze_traffic + pulso_list_destinations.\n- Investigación profunda: pulso_inspect_app, pulso_list_files y pulso_check_update.\n- Respuesta segura: consulta pulso_list_alerts y confirma conmigo antes de aislar una app con pulso_block_app o editar reglas con pulso_update_risk_rules.`;
  }
  if (agent === 'chatgpt') {
    return `Act as a local network and security analyst using the Pulse MCP server on this device.\n\nMCP Connection (stdio):\n- Command: ${bin}\n- Args: --mcp\n\nAvailable tools: ${tools}.\n\nInstructions:\n1. Start with pulso_get_overview and pulso_analyze_traffic to detect unusual uploads, cleartext traffic, or unknown destinations.\n2. Inspect specific apps with pulso_inspect_app before suggesting changes.\n3. Ask for my confirmation before running destructive actions like pulso_block_app or editing pulso_update_risk_rules.`;
  }
  if (agent === 'claude') {
    return `Configure the local "pulso" MCP server in Claude Desktop (claude_desktop_config.json):\n\n${mcpSnippet()}\n\nWhen auditing my network:\n- Use pulso_get_overview, pulso_analyze_traffic, and pulso_list_alerts to assess risks.\n- Break down per-app findings with pulso_inspect_app and pulso_list_connections.\n- Ask for explicit confirmation before calling pulso_block_app, pulso_restore_app, or pulso_update_risk_rules.`;
  }
  return `Use the local "pulso" MCP server in Antigravity to monitor network traffic and processes on this computer.\n\nMCP Config (mcp_config.json):\n${mcpSnippet()}\n\nRecommended workflow:\n- Triage: pulso_get_overview + pulso_analyze_traffic + pulso_list_destinations.\n- Deep inspection: pulso_inspect_app, pulso_list_files, and pulso_check_update.\n- Safe response: review pulso_list_alerts and confirm with me before isolating an app via pulso_block_app or editing pulso_update_risk_rules.`;
}

function localizeStatus(s) {
  const v = String(s || '').trim();
  if (!v) return '';
  if (v === 'Iniciando' || v === 'Starting...' || v === 'Starting…') return lang === 'es' ? 'Iniciando…' : 'Starting…';
  if (v === 'Comprobando actualizaciones...' || v === 'Checking for updates...') return t('checkingUpdates');
  if (v === 'Actualizado' || v === 'Up to date') return t('upToDate');
  if (v === 'ETW · TCP y UDP' || v === 'ETW · TCP & UDP') return 'ETW · TCP & UDP';
  return v;
}

function preferences() {
  const check = (id, text) => `<label class="switch"><span>${text}</span><input type="checkbox" name="${id}" ${settings[id] !== '0' ? 'checked' : ''}></label>`;
  const mcpJson = mcpSnippet();
  const ver = esc(data.version || '0.3.0');
  const com = esc(data.commit || 'dev');
  const logoSvg = $('.logo svg')?.outerHTML || '';
  return `<section class="aboutCard">
    <div class="aboutHead">
      <div class="aboutLogo">${logoSvg}</div>
      <div>
        <h2>${t('aboutTitle')}</h2>
        <p style="margin:3px 0 0">${t('aboutDesc')}</p>
      </div>
    </div>
    <div class="aboutMeta">
      <div><small>${t('aboutVersion')}</small><br><b>Pulse v${ver}</b></div>
      <div><small>${t('aboutCommit')}</small><br><b class="mono">${com}</b></div>
      <div><small>${t('aboutSensor')}</small><br><b>${esc(localizeStatus(settings.sensor) || t('connected'))}</b></div>
      <div><small>${t('aboutLicense')}</small><br><b>MIT · Open Source</b></div>
      <div><small>${t('aboutRepo')}</small><br><b class="mono">danro-dev/pulso</b></div>
    </div>
  </section>
  <form id="prefs"><div class="grid">
    <section><h2>${t('localStorage')}</h2>
      <label><span>${t('languageLabel')}</span>
        <select id="langSelect" aria-label="${t('languageLabel')}">
          <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
          <option value="es" ${lang === 'es' ? 'selected' : ''}>Español</option>
        </select>
      </label>
      <label><span>${t('retentionYears')}</span><input name="years" type="number" min="1" max="100" required value="${Number(settings.years || 2)}"></label>
      <div class="between space"><small>${t('diskUsed', { v: bytes(data.disk) })}</small><button type="button" id="pruneBtn">${icon('trash')}${t('pruneBtn')}</button></div>
      ${check('files', t('watchFiles'))}
      ${check('notify', t('desktopNotif'))}
      <h2 class="rule">${t('vpnRoutes')}</h2>
      <p>${t('vpnRoutesHint')}</p>
      <label><span>${t('vpnIfaces')}</span><input name="vpn" placeholder="tun0, wg0" value="${esc(settings.vpn)}"></label>
      <label><span>${t('tunnelExes')}</span><input name="tunnels" placeholder="openvpn.exe" value="${esc(settings.tunnels)}"></label>
    </section>
    <section><h2>${t('protectionSec')}</h2>
      ${check('protect', t('isolateRisk'))}
      <p>${t('isolateWarn')}</p>
      ${check('online', t('updateListsOpt'))}
      <p>${t('localPrivacy')}</p>
      <label><span>${t('customRisk')}</span><textarea rows="3" name="custom" placeholder="${t('customRiskPh')}">${esc(settings.custom)}</textarea></label>
      <div class="between space">
        <div><b>${t('rulesCount', { n: Number(settings.riskCount || 0).toLocaleString(locale()) })}</b><br><small>${t('listDate', { d: date(settings.drop) })}<br>${t('geoDate', { d: date(settings.geo) })}</small></div>
        <button type="button" id="refreshIntelBtn">${icon('refresh')}${t('updateListsBtn')}</button>
      </div>
    </section>
  </div>
  <section>${title(t('rollingTitle'), `<small>v${ver} (${com})</small>`)}
    ${check('autoUpdate', t('autoUpdateOpt'))}
    <p>${t('rollingDesc')}</p>
    <div class="between space">
      <div>
        <b>${esc(localizeStatus(settings.updateStatus) || t('upToDate'))}</b>
        ${settings.updateLatestCommit ? `<br><small>${t('latestBuild', { v: esc(settings.updateLatestVersion || ver), c: esc(settings.updateLatestCommit), d: settings.updateChecked ? ' · ' + date(settings.updateChecked) : '' })}</small>` : ''}
        ${settings.updateError ? `<br><small class="warn">${esc(settings.updateError)}</small>` : ''}
      </div>
      <div class="inline">
        <button type="button" id="checkUpdateBtn">${icon('refresh')}${t('checkUpdatesBtn')}</button>
        ${settings.updateAvailable === '1' ? `<button type="button" class="primary" id="applyUpdateBtn">${icon('download')}${t('updateNowBtn')}</button>` : ''}
      </div>
    </div>
  </section>
  <div class="end"><button type="submit" class="primary">${t('saveSettings')}</button></div></form>
  <section>${title(t('serviceStatus'), `<small>${t('since', { d: date(settings.started) })}</small>`)}
    <div class="inline space">${pill(localizeStatus(settings.sensor) || t('offline'), 'direct')}${pill(localizeStatus(settings.fileSensor) || '—', 'ok')}${settings.pcap ? pill(settings.pcap, 'local') : ''}</div>
    ${settings.platform === 'android' ? `<div class="between space"><span>${t('appearance')}</span><button type="button" id="mobileThemeBtn">${icon(localStorage.getItem('theme') === 'dark' ? 'sun' : 'moon', 'sm')}${localStorage.getItem('theme') === 'dark' ? t('lightMode') : t('darkMode')}</button></div>` : ''}
    ${(data.issues || []).map(v => `<div class="rule"><small>${date(v.ts)}</small><p>${esc(v.note)}</p></div>`).join('') || `<p class="space">${t('noIssues')}</p>`}
  </section>
  ${settings.platform === 'android'
    ? `<section><h2>${t('androidInfoTitle')}</h2><p>${t('androidInfoBody')}</p></section>`
    : `<section>${title(t('mcpTitle'), `<button type="button" id="copyMcp" data-copy="${esc(mcpJson)}">${icon('copy', 'sm')}${t('copyMcpJson')}</button>`)}
    <p>${t('mcpDesc')}</p>
    <div class="mcpGrid">
      <div class="mcpCard">
        <div class="mcpCardHead"><span class="mcpBrand chatgpt">${brandIcons.chatgpt.svg}</span><div><h3>ChatGPT</h3><small>Desktop / MCP stdio</small></div></div>
        <p>${lang === 'es' ? 'Prompt con ruta local, herramientas de análisis y reglas de confirmación.' : 'Prompt with local binary path, analysis tools, and confirmation rules.'}</p>
        <button type="button" data-copy-prompt="chatgpt">${icon('copy', 'sm')}${t('copyPrompt')}</button>
      </div>
      <div class="mcpCard">
        <div class="mcpCardHead"><span class="mcpBrand claude">${brandIcons.claude.svg}</span><div><h3>Claude</h3><small>Claude Desktop / Code</small></div></div>
        <p>${lang === 'es' ? 'Incluye el bloque JSON para <code>claude_desktop_config.json</code> y flujo de auditoría.' : 'Includes JSON snippet for <code>claude_desktop_config.json</code> and audit flow.'}</p>
        <button type="button" data-copy-prompt="claude">${icon('copy', 'sm')}${t('copyPrompt')}</button>
      </div>
      <div class="mcpCard">
        <div class="mcpCardHead"><span class="mcpBrand antigravity">${brandIcons.antigravity.svg}</span><div><h3>Antigravity</h3><small>Local agent · MCP</small></div></div>
        <p>${lang === 'es' ? 'Configuración para <code>mcp_config.json</code> y diagnóstico completo con DPI.' : 'Configuration for <code>mcp_config.json</code> and full DPI diagnostics.'}</p>
        <button type="button" class="primary" data-copy-prompt="antigravity">${icon('copy', 'sm')}${t('copyPrompt')}</button>
      </div>
    </div>
    <details class="mcpCode"><summary>${t('viewJson')}</summary><pre class="hexDump space">${esc(mcpJson)}</pre></details>
  </section>`}`;
}

function toast(msg) {
  const box = $('#toast'); box.textContent = msg; box.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => box.hidden = true, 4800);
}

function confirmAction(label, body) {
  const q = $('#question');
  q.querySelector('h2').textContent = label;
  q.querySelector('p').textContent = body;
  return new Promise(resolve => {
    q.onclose = () => resolve(q.returnValue === 'yes');
    $('#cancel').onclick = () => q.close('no');
    $('#confirm').onclick = () => q.close('yes');
    q.returnValue = 'no';
    q.showModal();
  });
}

async function call(request) {
  if (!native) throw Error(t('needDesktop'));
  return native.invoke('query', { request });
}

async function update(request, okMsg) {
  try { await call(request); toast(okMsg || t('savedToast')); await refresh(); }
  catch (e) { toast(String(e)); await refresh(); }
}

function renderNav(blockedCount = 0) {
  $('#nav').innerHTML = Object.entries(viewDefs).map(([key, path]) => {
    const badge = key === 'alerts' && blockedCount > 0 ? `<span class="badge">${blockedCount}</span>` : '';
    const d = key === 'alerts' && blockedCount > 0 ? icons.shieldAlert : path;
    return `<button type="button" data-view="${key}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg><span>${esc(viewName(key))}</span>${badge}</button>`;
  }).join('');
}

function applyStaticChrome() {
  document.documentElement.lang = lang;
  const sub = $('#logoSub');
  if (sub) sub.textContent = t('logoSub');
  const cancelBtn = $('#cancel');
  if (cancelBtn) cancelBtn.textContent = t('cancel');
  const confirmBtn = $('#confirm');
  if (confirmBtn) confirmBtn.textContent = t('confirm');
  const reloadBtn = $('#reload');
  if (reloadBtn) reloadBtn.title = t('refreshTitle');
  for (const btn of document.querySelectorAll('#period button[data-period]')) {
    btn.textContent = t(`p_${btn.dataset.period}`);
  }
  const curTheme = localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  $('#themeText').textContent = curTheme === 'dark' ? t('lightMode') : t('darkMode');
}

let renderedKey = '';
let renderedSig = '';
function payloadSignature(payload, view, app) {
  if (view === 'home' || (view === 'apps' && app > 0)) {
    return JSON.stringify(payload);
  }
  const { now: _now, ...rest } = payload || {};
  return JSON.stringify(rest);
}

function renderPayload(payload, view, app) {
  data = payload;
  settings = Object.fromEntries((data.settings || []).map(v => [v.key, v.value]));
  if (Object.keys(settings).length) lastSettings = settings;
  const blockedCount = data.blocked_count ?? (data.apps || []).filter(a => a.blocked).length;
  lastBlockedCount = blockedCount;
  if (blockedCount !== lastNavBlocked || lang !== lastNavLang) {
    renderNav(blockedCount);
    lastNavBlocked = blockedCount;
    lastNavLang = lang;
  }
  for (const el of document.querySelectorAll('#nav button')) {
    el.setAttribute('aria-current', view === el.dataset.view ? 'page' : 'false');
  }
  const appObj = (data.apps || []).find(a => a.id === app);
  $('#context').innerHTML = appObj
    ? `${go('apps', viewName('apps'), 0, 'chevronLeft')} · ${esc(appObj.name)}`
    : t('thisDevice');
  $('#healthText').textContent = localizeStatus(settings.sensor) || t('connected');
  const dot = $('#health .dot');
  const incomplete = !settings.sensor || settings.sensor === 'Iniciando' || settings.sensor === 'Starting...' || !!payload.starting;
  dot.className = `dot ${incomplete ? 'warn' : ''}`;
  const samples = data.samples || [];
  const latest = samples.find(s => s.ts === data.now) || samples[samples.length - 1];
  if (latest) {
    $('#liveSpeed').innerHTML = `<span class="amtVal blue">${icon('arrowDown', 'xs')}${bytes(latest.rx)}/s</span><span class="muted">·</span><span class="amtVal green">${icon('arrowUp', 'xs')}${bytes(latest.tx)}/s</span>`;
    $('#liveChip').hidden = false;
  } else if (view !== 'settings') {
    $('#liveChip').hidden = true;
  }
  $('#banner').innerHTML = (settings.platform === 'android' && settings.needsUsagePerm === '1')
    ? `<div class="note between"><span>${t('androidPermBanner')}</span><button type="button" class="primary" data-android-cmd="open_usage_settings">${t('grantPerm')}</button></div>`
    : settings.updateAvailable === '1'
      ? `<div class="note between"><span>${t('updateBanner', { v: esc(settings.updateLatestVersion || data.version || '0.3.0'), c: esc(settings.updateLatestCommit || ''), n: settings.updateNotes ? ' · ' + esc(settings.updateNotes) : '' })}</span><button type="button" class="primary" data-apply-update="1">${icon('download')}${t('updateNowBtn')}</button></div>`
      : (incomplete || data.issues?.[0]?.ts > data.now - 300
        ? `<div class="note between"><span>${esc(data.issues?.[0]?.note || localizeStatus(settings.sensor) || t('startingMonitor'))}</span>${go('settings', t('details'))}</div>`
        : '');
  const rKey = `${lang}:${view}:${app}:${state.period}:${state.filter}:${state.route}:${state.q}:${state.op}:${state.offset}:${state.path}`;
  const rSig = payloadSignature(payload, view, app);
  if (rKey === renderedKey && rSig === renderedSig) {
    return;
  }
  renderedKey = rKey;
  renderedSig = rSig;
  const positions = Array.from(main.querySelectorAll('.scroll'), n => n.scrollTop);
  main.innerHTML = ({ home, apps, map: mapView, analysis: analysisView, history, alerts, files, settings: preferences })[view]();
  main.querySelectorAll('.scroll').forEach((node, i) => node.scrollTop = positions[i] || 0);
  hydrateAppIcons(data.apps || []);
}

let inFlight = false;
let monitorOffline = false;
let monitorStarting = false;
let prefetchedPeriod = '';
let prefetchTimer = null;

function schedulePrefetch(period) {
  if (!native || prefetchedPeriod === period) return;
  prefetchedPeriod = period;
  clearTimeout(prefetchTimer);
  const views = ['apps', 'map', 'files', 'analysis', 'history', 'alerts', 'settings'];
  let idx = 0;
  const step = async () => {
    if (prefetchedPeriod !== period) return;
    while (idx < views.length && viewCache[`${views[idx]}:0:${period}`]) idx++;
    if (idx >= views.length) return;
    const v = views[idx++];
    if (!inFlight && !monitorOffline && !monitorStarting && !document.hidden) {
      try {
        const res = await call({ cmd: 'report', view: v, app: 0, period, filter: '', route: '', q: '', op: -1, offset: 0, path: '' });
        if (res && !res.starting) viewCache[`${v}:0:${period}`] = res;
      } catch {}
    }
    prefetchTimer = setTimeout(step, 120);
  };
  prefetchTimer = setTimeout(step, 150);
}

async function refresh() {
  const seq = ++revision;
  const { view, app } = state;
  $('#reload').classList.add('spin');
  $('#title').textContent = viewName(view);
  $('#period').hidden = ['settings', 'alerts', 'history'].includes(view);
  for (const el of document.querySelectorAll('#period button')) {
    el.setAttribute('aria-pressed', String(el.dataset.period === state.period));
  }
  for (const el of document.querySelectorAll('#nav button')) {
    el.setAttribute('aria-current', view === el.dataset.view ? 'page' : 'false');
  }
  const hasFilters = !!(state.filter || state.route || state.q || state.op !== -1 || state.offset || state.path);
  const cacheKey = `${view}:${app}:${state.period}`;
  const fallbackKey = `${view}:${app}:today`;
  if (!hasFilters && viewCache[cacheKey]) {
    renderPayload(viewCache[cacheKey], view, app);
  } else if (!hasFilters && viewCache[fallbackKey]) {
    renderPayload(viewCache[fallbackKey], view, app);
  } else if (view === 'settings' && Object.keys(lastSettings).length && data) {
    renderPayload(data, view, app);
  } else if (data) {
    renderedSig = '';
    main.innerHTML = `<section><h2>${esc(viewName(view))}</h2><p class="muted">${t('connecting')}</p></section>`;
  }
  inFlight = true;
  try {
    const response = await call({ cmd: 'report', ...state });
    if (seq !== revision) return;
    monitorOffline = false;
    monitorStarting = !!response?.starting;
    if (!monitorStarting && !hasFilters) {
      viewCache[cacheKey] = response;
      schedulePrefetch(state.period);
    }
    renderPayload(response, view, app);
  } catch (err) {
    if (seq !== revision) return;
    monitorOffline = true;
    monitorStarting = false;
    renderedSig = '';
    $('#healthText').textContent = t('offline');
    $('#health .dot').className = 'dot off';
    $('#liveChip').hidden = true;
    $('#banner').innerHTML = '';
    main.innerHTML = `<section><h2>${t('monitorUnavailable')}</h2><p>${esc(err)}</p><p>${window.PulsoAndroid ? t('monitorHelpAndroid') : t('monitorHelp')}</p><button type="button" class="primary" data-retry="1">${t('reconnect')}</button></section>`;
  } finally {
    inFlight = false;
    if (seq === revision) $('#reload').classList.remove('spin');
  }
}

renderNav(0);
function theme(v) {
  document.documentElement.style.colorScheme = v;
  localStorage.setItem('theme', v);
  $('#themeIcon').innerHTML = icon(v === 'dark' ? 'sun' : 'moon');
  $('#themeText').textContent = v === 'dark' ? t('lightMode') : t('darkMode');
}
theme(localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'));
applyStaticChrome();
$('#theme').onclick = () => theme(localStorage.getItem('theme') === 'dark' ? 'light' : 'dark');
$('#reload').onclick = refresh;

document.addEventListener('click', async e => {
  const sortBtn = e.target.closest('button[data-sort-table]');
  if (sortBtn) {
    const id = sortBtn.dataset.sortTable, col = sortBtn.dataset.sortCol;
    const st = tableState[id];
    if (st) {
      st.sortDir = st.sortCol === col ? (st.sortDir === 'asc' ? 'desc' : 'asc') : 'desc';
      st.sortCol = col;
      refreshSmartTableBody(id);
    }
    return;
  }

  if (e.target.id === 'pruneBtn') {
    if (await confirmAction(t('pruneTitle'), t('pruneBody'))) {
      await update({ cmd: 'prune' }, t('pruneDone'));
    }
    return;
  }
  if (e.target.closest('#refreshIntelBtn')) {
    await update({ cmd: 'refresh' }, t('listsStarted'));
    return;
  }
  const androidBtn = e.target.closest('[data-android-cmd]');
  if (androidBtn) {
    await update({ cmd: androidBtn.dataset.androidCmd }, t('actionRequested'));
    return;
  }
  if (e.target.closest('#mobileThemeBtn')) {
    const next = localStorage.getItem('theme') === 'dark' ? 'light' : 'dark';
    theme(next);
    const b = $('#mobileThemeBtn');
    if (b) b.innerHTML = `${icon(next === 'dark' ? 'sun' : 'moon', 'sm')}${next === 'dark' ? t('lightMode') : t('darkMode')}`;
    return;
  }
  if (e.target.closest('#checkUpdateBtn')) {
    await update({ cmd: 'check_update' }, t('checkingUpdates'));
    return;
  }
  if (e.target.closest('#applyUpdateBtn, [data-apply-update]')) {
    if (await confirmAction(t('installTitle'), t('installBody'))) {
      try {
        toast(t('downloadingUpdate'));
        await native.invoke('apply_update', {});
        toast(t('installerStarted'));
      } catch (err) {
        toast(String(err));
      }
    }
    return;
  }
  if (e.target.id === 'csvApps') {
    const mList = modes();
    exportCsv('pulse-apps.csv', [t('app'), t('path'), t('route'), t('received'), t('sent'), t('total'), t('blockedPill'), t('capture')],
      filteredApps().map(a => [a.name, a.path, a.routes, a.rx, a.tx, total(a), a.blocked ? '1' : '0', mList[a.mode]]));
    return;
  }
  if (e.target.id === 'csvFlows') {
    exportCsv('pulse-connections.csv', [t('date'), t('app'), 'PID', 'IP', 'Port', t('protocol'), t('route'), t('countryCol'), t('received'), t('sent')],
      (data.flows || []).map(f => [date(f.ts), f.name, f.pid, f.ip, f.port, f.proto, f.route, country(f.country), f.rx, f.tx]));
    return;
  }
  if (e.target.id === 'csvFiles') {
    const oNames = opNames();
    exportCsv('pulse-files.csv', [t('date'), t('app'), 'PID', t('action'), t('path')],
      (data.files || []).map(f => [date(f.ts), f.name, f.pid, oNames[f.op] || f.op, f.path]));
    return;
  }
  const promptBtn = e.target.closest('[data-copy-prompt]');
  if (promptBtn) {
    const agent = promptBtn.dataset.copyPrompt;
    const names = { chatgpt: 'ChatGPT', claude: 'Claude', antigravity: 'Antigravity' };
    try { await navigator.clipboard.writeText(mcpPrompt(agent)); toast(t('copiedPromptToast', { a: names[agent] || 'AI' })); }
    catch { toast(t('copyFailToast')); }
    return;
  }
  if (e.target.id === 'copyPath' || e.target.id === 'copyMcp') {
    try { await navigator.clipboard.writeText(e.target.dataset.copy || ''); toast(e.target.id === 'copyMcp' ? t('copiedMcpToast') : t('copiedPathToast')); }
    catch { toast(t('copyFailToast')); }
    return;
  }

  const pBtn = e.target.closest('#period button[data-period]');
  if (pBtn) { state.period = pBtn.dataset.period; state.offset = 0; await refresh(); return; }

  const afBtn = e.target.closest('[data-appfilter]');
  if (afBtn) {
    appFilter = afBtn.dataset.appfilter;
    for (const b of document.querySelectorAll('[data-appfilter]')) b.setAttribute('aria-pressed', String(b === afBtn));
    $('#appList').innerHTML = appTable('appsMain', filteredApps());
    hydrateAppIcons(data.apps || []);
    return;
  }

  const rBtn = e.target.closest('[data-route]');
  if (rBtn) { state.route = rBtn.dataset.route; state.offset = 0; await refresh(); return; }

  const opBtn = e.target.closest('[data-op]');
  if (opBtn) { state.op = Number(opBtn.dataset.op); state.offset = 0; await refresh(); return; }

  const el = e.target.closest('[data-view],[data-app],[data-country],[data-step],[data-retry],[data-action]');
  if (!el) return;
  const a = el.dataset;
  if (a.action) {
    const msg = { block: t('confirmBlock'), restore: t('confirmRestore'), allow: t('confirmAllow') };
    if (await confirmAction((data.apps || []).find(x => x.id === +a.id)?.name || t('reviewAccess'), msg[a.action])) {
      await update({ cmd: a.action, app: +a.id, alert: +a.alert || 0 });
    }
    return;
  }
  if ('country' in a) { state.filter = a.country; state.offset = 0; }
  else if (a.step) { state.offset = Math.max(0, state.offset + Number(a.step)); }
  else if (!a.retry) {
    Object.assign(state, { view: a.view || 'apps', app: Number(a.id || a.app || 0), filter: '', route: '', q: '', op: -1, offset: 0, path: '' });
    search = '';
    window.scrollTo(0, 0);
  }
  await refresh();
});

main.addEventListener('input', e => {
  if (e.target.dataset.colFilter) {
    const id = e.target.dataset.colTable, col = e.target.dataset.colFilter;
    if (tableState[id]) {
      tableState[id].filters[col] = e.target.value;
      refreshSmartTableBody(id);
    }
    return;
  }
  if (e.target.id === 'search') {
    search = e.target.value;
    $('#appList').innerHTML = appTable('appsMain', filteredApps());
    hydrateAppIcons(data.apps || []);
  }
});

main.addEventListener('change', async e => {
  if (e.target.id === 'langSelect') {
    lang = e.target.value === 'es' ? 'es' : 'en';
    localStorage.setItem('lang', lang);
    renderedSig = '';
    applyStaticChrome();
    renderNav(lastBlockedCount);
    lastNavBlocked = lastBlockedCount;
    lastNavLang = lang;
    for (const el of document.querySelectorAll('#nav button')) {
      el.setAttribute('aria-current', state.view === el.dataset.view ? 'page' : 'false');
    }
    $('#title').textContent = viewName(state.view);
    if (state.view === 'settings') main.innerHTML = preferences();
    return;
  }
  if (e.target.dataset.colFilter && e.target.tagName === 'SELECT') {
    const id = e.target.dataset.colTable, col = e.target.dataset.colFilter;
    if (tableState[id]) {
      tableState[id].filters[col] = e.target.value;
      refreshSmartTableBody(id);
    }
    return;
  }
  if (e.target.id === 'appSort') {
    appSort = e.target.value;
    $('#appList').innerHTML = appTable('appsMain', filteredApps());
    hydrateAppIcons(data.apps || []);
    return;
  }
  if (e.target.id === 'flowSearch') {
    state.q = e.target.value.trim();
    state.offset = 0;
    await refresh();
    return;
  }
  if (e.target.id === 'capture') {
    const mode = Number(e.target.value);
    if (mode === 0 || await confirmAction(t('confirmCaptureTitle'), t('confirmCaptureBody'))) {
      await update({ cmd: 'capture', app: state.app, mode });
    } else {
      refresh();
    }
  }
});

main.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'pathForm') { state.path = $('#path').value; state.offset = 0; refresh(); return; }
  const f = new FormData(e.target);
  if (Number(f.get('years')) < Number(settings.years || 2) && !await confirmAction(t('confirmReduceTitle'), t('confirmReduceBody'))) return;
  const req = { cmd: 'settings', ...Object.fromEntries(f), years: Number(f.get('years')) };
  for (const k of ['files', 'protect', 'notify', 'online', 'autoUpdate']) req[k] = f.has(k);
  await update(req);
});

main.addEventListener('mousemove', e => {
  const tipNode = e.target.closest('[data-tip]');
  if (tipNode) {
    showTip(e.clientX, e.clientY, esc(tipNode.dataset.tip));
    return;
  }
  const chart = e.target.closest('.chartWrap[data-chart="speed"]');
  if (chart && data?.samples) {
    const svg = chart.querySelector('svg');
    const rect = svg.getBoundingClientRect();
    const idx = Math.max(0, Math.min(59, Math.round(59 * (e.clientX - rect.left) / (rect.width || 1))));
    const ts = data.now - 59 + idx;
    const s = data.samples.find(x => x.ts === ts) || { rx: 0, tx: 0 };
    const line = svg.querySelector('.crosshair');
    if (line) { line.setAttribute('x1', idx); line.setAttribute('x2', idx); line.setAttribute('visibility', 'visible'); }
    showTip(e.clientX, e.clientY, `<b>${esc(shortTime(ts))}</b><br>${t('received')} ${bytes(s.rx)}/s · ${t('sent')} ${bytes(s.tx)}/s`);
    return;
  }
  hideTip();
});
main.addEventListener('mouseleave', () => {
  hideTip();
  for (const l of main.querySelectorAll('.crosshair')) l.setAttribute('visibility', 'hidden');
});

document.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    if (e.key === 'Enter' && document.activeElement.id === 'flowSearch') {
      state.q = document.activeElement.value.trim(); state.offset = 0; refresh();
    }
    return;
  }
  if (e.key >= '1' && e.key <= String(viewKeys.length)) {
    Object.assign(state, { view: viewKeys[Number(e.key) - 1], app: 0, filter: '', route: '', q: '', op: -1, offset: 0, path: '' });
    refresh();
  } else if (e.key.toLowerCase() === 'r') {
    refresh();
  } else if (e.key === 'Escape' && state.app > 0 && !$('#question').open) {
    state.app = 0; state.offset = 0; refresh();
  }
});

window.__pulsoRefresh = refresh;
refresh();
setInterval(() => {
  if (!inFlight && !document.hidden && (monitorOffline || monitorStarting || (!tipLock && !$('#question').open && ['home', 'apps', 'alerts'].includes(state.view) && !state.offset && !main.contains(document.activeElement) && !window.getSelection().toString()))) {
    refresh();
  }
}, 1500);

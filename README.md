<div align="center">

<img src="icons/icon.png" alt="Logo de Pulso" width="84" height="84">

# Pulso

**Monitor local de tráfico de red, destinos y actividad de archivos por aplicación para Windows y Linux.**

[![Desktop Build](https://github.com/danro-dev/pulso/actions/workflows/build.yml/badge.svg)](https://github.com/danro-dev/pulso/actions/workflows/build.yml)
![Rust](https://img.shields.io/badge/Rust-2021-orange?logo=rust)
![Tauri](https://img.shields.io/badge/Tauri-2.0-24C8DB?logo=tauri)
![Plataformas](https://img.shields.io/badge/Plataformas-Windows%20x64%20%7C%20Linux%20amd64-blue)

</div>

> **Versión experimental en desarrollo.** Pulso registra la actividad de red y los accesos a archivos del equipo de forma estrictamente local, atribuyendo el tráfico por ejecutable, ruta (VPN, Directo, Local o Túnel) y país estimado.

---

## Características principales

- **Resumen en tiempo real (60 s):** KPIs de consumo total, velocidad instantánea de descarga/subida (`↓` / `↑`), pico reciente, porcentaje de tráfico por VPN y gráfico interactivo con *crosshair* y *tooltip*.
- **Consumo y detalle por aplicación:** métricas por ejecutable, barra proporcional, búsqueda, filtros rápidos (`Todas`, `VPN`, `Directo`, `Bloqueadas`, `Captura`), ordenación, exportación a CSV y vista de detalle con gráfico propio y destinos.
- **Destinos globales sin telemetría:** mapa mundial interactivo (Natural Earth 1:110m) con geolocalización local mediante **DB-IP Country Lite** (`country.mmdb`), burbujas clicables y filtrado de conexiones por país.
- **Historial mensual y retención configurable:** almacenamiento local en **SQLite (WAL)** con desglose mensual en gráfico de barras SVG, retención configurable de **1 a 100 años** (2 años por defecto) y limpieza bajo demanda.
- **Cuarentena y protección experimental:** detección local de IPs de riesgo usando **Spamhaus DROP (IPv4/IPv6)** y listas CIDR personalizadas, aislamiento por ejecutable (`netsh advfirewall` en Windows, políticas eBPF por PID en Linux), excepciones temporales de 15 minutos y notificaciones de escritorio.
- **Actividad de archivos:** registro de aperturas, lecturas, escrituras y cierres mediante **ETW FileIo** (Windows) y **fanotify** (Linux), con filtros por ruta, operación y exportación a CSV.
- **Captura de paquetes por aplicación:** modo `Desactivada`, `Inteligente` (5 minutos tras una alerta) o `Permanente`, con visor hexadecimal y ASCII de los primeros 96 bytes (en Linux hasta 2048 B vía eBPF; en Windows requiere **Npcap**).
- **Interfaz nativa ligera:** tema claro y oscuro automático/manual, diseño adaptable desde `780×580` y cero dependencias externas en tiempo de ejecución (CSP estricto).

---

## Arquitectura

Pulso separa la recolección privilegiada del sistema (`pulso-agent`) de la interfaz de usuario (`pulso`), comunicándose mediante un socket local autenticado en `127.0.0.1` con un secreto hexadecimal efímero (`access`).

```mermaid
flowchart LR
    subgraph OS["Sensores del sistema"]
        W["Windows: ETW (TCP/UDP, FileIo) + Npcap + netsh advfirewall"]
        L["Linux: eBPF cgroup v2 + fanotify"]
    end

    subgraph Agent["pulso-agent (Servicio privilegiado)"]
        E["Engine + Intel (Spamhaus DROP & DB-IP local)"]
        DB[("SQLite WAL\nhistory.db")]
        IPC["TCP 127.0.0.1\nToken efímero (access)"]
    end

    subgraph Desktop["pulso (Tauri 2 + WebView)"]
        UI["Interfaz HTML/CSS/JS\n(ui/)"]
        Notify["--notify\nNotificaciones"]
    end

    W --> E
    L --> E
    E --> DB
    E <--> IPC
    IPC <--> UI
    IPC <--> Notify
```

### Estructura del repositorio

| Ruta | Descripción |
| --- | --- |
| [src/main.rs](src/main.rs) | Punto de entrada de `pulso-agent`, servidor IPC local y bucle de eventos. |
| [src/engine.rs](src/engine.rs) | Motor de correlación por PID/ejecutable, rutas (`VPN`/`Directo`/`Local`/`Túnel`) y cuarentena. |
| [src/store.rs](src/store.rs) | Esquema SQLite (`history.db`), consultas de informes y poda por retención. |
| [src/intel.rs](src/intel.rs) | Descarga en segundo plano y consulta local de Spamhaus DROP y DB-IP Country Lite. |
| [src/windows.rs](src/windows.rs) | Captura ETW (`ferrisetw`), enumeración de servicios Win32 y reglas de firewall (`netsh`). |
| [src/npcap.rs](src/npcap.rs) | Carga segura y opcional de `C:\Windows\System32\Npcap\wpcap.dll`. |
| [src/linux.rs](src/linux.rs) | Integración con eBPF (`native/`) y vigilancia de volúmenes con `fanotify`. |
| [native/network.bpf.c](native/network.bpf.c) | Programas eBPF (`cgroup/sock_create`, `connect4/6`, `cgroup_skb`) y mapas LPM/RingBuf. |
| [native/loader.c](native/loader.c) | Cargador `libbpf` para adjuntar los programas al cgroup raíz. |
| [src/desktop.rs](src/desktop.rs) | Aplicación Tauri 2 (`pulso`), puente `query` y sondeo único de notificaciones. |
| [ui/](ui/) | Frontend estático sin *bundler* (`index.html`, `style.css`, `app.js`, `world.js`). |
| [packaging/](packaging/) | Instaladores para Windows (NSIS + `setup.ps1`) y Linux (`.deb` + `systemd`). |
| [tests/desktop.py](tests/desktop.py) | Prueba automatizada de interfaz y capturas con Playwright. |

---

## Instalación

Descarga el instalador correspondiente desde los artefactos de [GitHub Actions](https://github.com/danro-dev/pulso/actions) o compílalo localmente.

### Windows (`Pulso-Windows-x64.exe`)

- **Requisitos:** Windows 10/11 x64 en `C:\Windows`, permisos de **administrador** y **WebView2** (opcional: **Npcap** para captura de paquetes).
- Ejecuta `Pulso-Windows-x64.exe` (soporta instalación silenciosa con `/S`).
- El instalador copia los binarios en `C:\Program Files\Pulso\`, crea la carpeta de estado protegida `C:\ProgramData\Pulso\`, registra la tarea programada **`PulsoAgent`** (ejecutada como `SYSTEM` al arranque) y añade el acceso directo de notificaciones al inicio de sesión (`pulso.exe --notify`).
- **Desinstalación:** desde *Aplicaciones instaladas* o ejecutando `"$env:ProgramFiles\Pulso\Uninstall.exe" /S`. Elimina la tarea `PulsoAgent` y las reglas de firewall `Pulso-*` (conservando `C:\ProgramData\Pulso` con tu historial).

### Linux (`Pulso-Linux-amd64.deb`)

- **Requisitos:** distribución basada en Debian/Ubuntu (`amd64`), `systemd`, **cgroup v2** montado en `/sys/fs/cgroup` y `WebKitGTK 4.1`.
- Instala el paquete y autoriza a tu usuario en el grupo `pulso`:
  ```bash
  sudo apt install ./dist/Pulso-Linux-amd64.deb
  sudo adduser "$USER" pulso
  ```
  *(Cierra e inicia sesión de nuevo si tu usuario no se añadió automáticamente mediante `SUDO_USER`.)*
- El servicio `pulso.service` se habilita automáticamente y guarda sus datos en `/var/lib/pulso` con socket de acceso en `/run/pulso/access` (`0640`).
- **Desinstalación:** `sudo apt remove pulso`.

---

## Uso y atajos de teclado

### Línea de comandos

```bash
# Consultar estado del agente local (aplicaciones e incidentes recientes)
pulso-agent --status

# Mostrar versión
pulso-agent --version

# Iniciar el agente manualmente (requiere privilegios de administrador / root)
pulso-agent --agent

# Abrir la interfaz de escritorio o iniciar en modo notificaciones
pulso
pulso --notify
```

### Atajos en la interfaz

| Atajo | Acción |
| --- | --- |
| `1` – `7` | Cambiar entre vistas (`Resumen`, `Aplicaciones`, `Destinos`, `Historial`, `Cuarentena`, `Archivos`, `Ajustes`). |
| `R` | Actualizar datos manualmente. |
| `Esc` | Volver del detalle de aplicación a la lista general. |

---

## Desarrollo, compilación y pruebas

### Requisitos

- **Rust** (`stable`) con `cargo` y `--locked`.
- **Windows:** Visual Studio Build Tools con Windows SDK (`kernel32.lib`) y **NSIS** (`makensis.exe`) para empaquetado.
- **Linux:** `clang`, `libbpf-dev`, `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`.
- **Docker (alternativa multiplataforma para compilar y probar Linux):** incluye un [Dockerfile](Dockerfile) listo sobre `rust:1-bookworm`.
- **Pruebas de UI:** Python 3 con `playwright`.

### Comandos

```bash
# Pruebas unitarias (sin compilar la ventana Tauri)
cargo test --locked --no-default-features

# Compilación release completa (pulso + pulso-agent)
cargo build --locked --release

# Pruebas de interfaz en navegador headless (requiere Playwright)
python -u tests/desktop.py
```

En un entorno Linux con privilegios (`sudo`) o Windows con permisos administrativos, la sonda de integración nativa verifica la atribución real de red y archivos:

```bash
# Linux
CARGO_TARGET_X86_64_UNKNOWN_LINUX_GNU_RUNNER="sudo env PULSO_SENSOR_PROBE=1" \
  cargo test --locked --release --no-default-features --bin pulso-agent -- --ignored --exact probe::native_events --nocapture
```

```powershell
# Windows (PowerShell como Administrador)
$env:PULSO_SENSOR_PROBE = '1'
cargo test --locked --release --no-default-features --bin pulso-agent -- --ignored --exact probe::native_events --nocapture
```

---

## Privacidad, seguridad y limitaciones

- **Privacidad y permisos:** el agente se inicia con el equipo y registra información sensible de todos los usuarios, incluidas rutas de archivos y direcciones IP contactadas. Requiere permisos administrativos. Instálalo únicamente en equipos que administras y con conocimiento de los usuarios.
- **Almacenamiento local sin telemetría:** todos los registros (`history.db`) y capturas se guardan localmente (2 años por defecto). Cuando las actualizaciones están activas, el agente descarga las bases de Spamhaus DROP y DB-IP Country Lite sin enviar ninguna IP ni dato del equipo.
- **Aislamiento del canal local:** en Windows la carpeta `C:\ProgramData\Pulso` restringe permisos a `SYSTEM`, `Administradores` y el usuario instalador; en Linux `/run/pulso/access` usa modo `0640` para el grupo `pulso`.
- **Protección experimental:** una coincidencia en una lista de riesgo puede interrumpir comunicaciones legítimas o de red local. El monitor no garantiza el bloqueo del primer paquete ni el aislamiento de procesos compartidos (`svchost.exe`, `systemd`, etc.), ni aísla ejecutables críticos del sistema o de Pulso. **No sustituye al firewall del sistema.**

---

## Atribuciones

- Geolocalización de IP por **DB-IP** (`dbip-country-lite`).
- Geometría del mapa mundial basada en **Natural Earth** (1:110m, dominio público).
- Listas de riesgo DROP por **The Spamhaus Project**.

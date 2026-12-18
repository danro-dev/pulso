<div align="center">

<img src="icons/icon.png" alt="Pulse" width="96" height="96">

# Pulse

**Local per-application network, destination &amp; activity monitor for Windows, Linux &amp; Android (EN/ES UI).**

[![Desktop Build](https://github.com/danro-dev/pulso/actions/workflows/build.yml/badge.svg)](https://github.com/danro-dev/pulso/actions/workflows/build.yml)
![Rust](https://img.shields.io/badge/Rust-2021-orange?logo=rust)
![Tauri](https://img.shields.io/badge/Tauri-2.0-24C8DB?logo=tauri)
![Plataformas](https://img.shields.io/badge/Plataformas-Windows%20x64%20%7C%20Linux%20amd64-blue)

[Instalación rápida](#instalación-rápida) · [Características](#qué-hace-pulso) · [Arquitectura](#arquitectura-y-módulos) · [Compilar desde el código](#compilar-y-probar-desde-el-código-fuente)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/preview-light.png">
  <img alt="Vista principal de Pulso" src="docs/preview-light.png" width="100%">
</picture>

</div>

---

## Qué hace Pulso

| | |
| --- | --- |
| **Tráfico en vivo y KPIs** | Consumo de Internet en tiempo real, velocidad instantánea (`↓` / `↑`), pico de los últimos 60 s y gráfico interactivo con *crosshair*. |
| **Atribución por aplicación** | Desglose por ejecutable, rutas de red (`VPN`, `Directo`, `Local`, `Túnel`), filtros rápidos, ordenación y exportación a CSV. |
| **Mapa mundial sin telemetría** | Geolocalización local con **DB-IP Country Lite** (`country.mmdb`) sobre **Natural Earth** 1:110m con burbujas clicables por país. |
| **Cuarentena experimental** | Detección local contra **Spamhaus DROP** (IPv4/IPv6) y listas CIDR propias, aislamiento por ejecutable y excepciones de 15 minutos. |
| **Actividad de archivos** | Registro de aperturas, lecturas, escrituras y cierres con **ETW FileIo** (Windows) y **fanotify** (Linux), con búsqueda por ruta y filtro de acción. |
| **Análisis avanzado (DPI)** | Disección de paquetes con `etherparse`, `tls-parser` y `simple-dns` (TLS SNI, DNS, HTTP), matriz de riesgo (0–100) y detección de anomalías/tráfico sin cifrar. |
| **Historial y captura selectiva** | Base **SQLite (WAL)** local con retención configurable (1–100 años, 2 por defecto) y volcado hex + ASCII por aplicación (`Npcap` en Windows, `eBPF` en Linux). |

<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/destinations.png" alt="Mapa de destinos globales" width="100%"><br>
      <sub><b>Destinos globales</b> · Filtrado interactivo por país</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/preview-light.png" alt="Tema claro adaptativo" width="100%"><br>
      <sub><b>Tema claro y oscuro</b> · Diseño adaptable desde 780×580</sub>
    </td>
  </tr>
</table>
</div>

---

## Instalación rápida

Descarga el instalador correspondiente desde la [**Rolling Release (`latest`)**](https://github.com/danro-dev/pulso/releases/tag/latest) (actualizada automáticamente en cada cambio en `main` con verificación `SHA256SUMS.txt` y autoactualización integrada en la app).

### Windows (`Pulso-Windows-x64.exe`)

> **Requisitos:** Windows 10/11 x64 en `C:\Windows`, permisos de **administrador** y **WebView2**. *(Opcional: **Npcap** para captura de paquetes).*

1. Ejecuta `Pulso-Windows-x64.exe` (soporta instalación silenciosa con `/S`).
2. El instalador copia los binarios en `C:\Program Files\Pulso\`, protege `C:\ProgramData\Pulso\`, registra la tarea **`PulsoAgent`** (`SYSTEM`) y añade las notificaciones al inicio de sesión (`pulso.exe --notify`).
3. Para desinstalar: desde *Aplicaciones instaladas* o `"$env:ProgramFiles\Pulso\Uninstall.exe" /S` (conserva `C:\ProgramData\Pulso` con tu historial).

### Linux (`Pulso-Linux-amd64.deb`)

> **Requisitos:** Debian/Ubuntu (`amd64`), `systemd`, **cgroup v2** en `/sys/fs/cgroup` y `WebKitGTK 4.1`.

```bash
sudo apt install ./dist/Pulso-Linux-amd64.deb
sudo adduser "$USER" pulso
```

*(Cierra e inicia sesión de nuevo si tu usuario no se añadió automáticamente mediante `SUDO_USER`.)*  
El servicio `pulso.service` guarda sus datos en `/var/lib/pulso` y expone el canal local en `/run/pulso/access` (`0640`). Para desinstalar: `sudo apt remove pulso`.

> **Bandeja del sistema (segundo plano):** tanto en Windows como en Linux, Pulso muestra su icono en la bandeja del sistema (`Abrir Pulso`, estado del monitor, `Buscar actualizaciones` y `Salir`). Al cerrar la ventana principal permanece activo en segundo plano.

### Android (`Pulso-Android.apk`)

> **Requisitos:** Android 8.0+ (API 26), permiso de **Acceso de uso** (`NetworkStatsManager`) para medir el consumo real por aplicación y confirmación de **VPN local** (`VpnService`) si deseas aislar aplicaciones sin root.

1. Descarga `Pulso-Android.apk` desde la [**Rolling Release (`latest`)**](https://github.com/danro-dev/pulso/releases/tag/latest) e instálalo en tu teléfono.
2. Al abrir Pulso, concede el permiso de **Acceso de uso** desde el aviso superior para visualizar el tráfico Wi-Fi y móvil por aplicación con sus iconos reales.
3. En *Aplicaciones* o *Cuarentena* puedes bloquear cualquier app mediante el cortafuegos VPN local (`PulsoVpnService`) sin necesidad de root.

---

> [!IMPORTANT]
> **Privacidad y permisos:** `pulso-agent` se inicia con el equipo con permisos administrativos y registra información sensible de todos los usuarios (rutas de archivos e IPs contactadas) durante **2 años** por defecto. Instálalo únicamente en equipos que administras y con conocimiento de los usuarios. Todos los datos permanecen en el equipo; las bases de Spamhaus DROP y DB-IP se descargan localmente sin enviar direcciones registradas.

> [!NOTE]
> **Protección experimental:** una coincidencia en una lista de riesgo puede interrumpir comunicaciones legítimas o de red local. El monitor no garantiza detener el primer paquete ni aísla procesos compartidos (`svchost.exe`, `systemd`, etc.) ni binarios críticos del sistema o de Pulso. **No sustituye al firewall del sistema.**

---

<details>
<summary><b>Arquitectura y módulos</b></summary>

<br>

Pulso separa el agente privilegiado (`pulso-agent`) de la interfaz de usuario (`pulso`), comunicándose por TCP local (`127.0.0.1`) autenticado con un secreto hexadecimal efímero (`access`).

```mermaid
flowchart LR
    subgraph OS["Sensores del sistema"]
        W["Windows: ETW (TCP/UDP, FileIo) + Npcap + netsh"]
        L["Linux: eBPF cgroup v2 + fanotify"]
    end

    subgraph Agent["pulso-agent (Servicio privilegiado)"]
        E["Engine + Intel (Spamhaus DROP & DB-IP)"]
        DB[("SQLite WAL\nhistory.db")]
        IPC["TCP 127.0.0.1\nToken efímero (access)"]
    end

    subgraph Desktop["pulso (Tauri 2 + WebView)"]
        UI["Interfaz HTML/CSS/JS (ui/)"]
        Notify["--notify (Notificaciones)"]
    end

    W --> E
    L --> E
    E --> DB
    E <--> IPC
    IPC <--> UI
    IPC <--> Notify
```

| Ruta | Responsabilidad |
| --- | --- |
| [src/main.rs](src/main.rs) | Entrada de `pulso-agent`, servidor IPC local y bucle de eventos. |
| [src/engine.rs](src/engine.rs) | Correlación por PID/ejecutable, rutas (`VPN`/`Directo`/`Local`/`Túnel`) y cuarentena. |
| [src/store.rs](src/store.rs) | Esquema SQLite (`history.db`), consultas de informes y poda por retención. |
| [src/intel.rs](src/intel.rs) | Descarga y consulta local de Spamhaus DROP y DB-IP Country Lite. |
| [src/windows.rs](src/windows.rs) | Captura ETW (`ferrisetw`), servicios Win32 y reglas `netsh advfirewall`. |
| [src/npcap.rs](src/npcap.rs) | Carga segura y opcional de `C:\Windows\System32\Npcap\wpcap.dll`. |
| [src/linux.rs](src/linux.rs) | Integración con eBPF (`native/`) y vigilancia de volúmenes con `fanotify`. |
| [native/network.bpf.c](native/network.bpf.c) | Programas eBPF (`sock_create`, `connect4/6`, `cgroup_skb`) y mapas LPM/RingBuf. |
| [native/loader.c](native/loader.c) | Cargador `libbpf` para adjuntar los programas al cgroup raíz. |
| [src/desktop.rs](src/desktop.rs) | Ventana Tauri 2 (`pulso`), puente `query` y sondeo único de notificaciones. |
| [ui/](ui/) | Frontend estático sin *bundler* (`index.html`, `style.css`, `app.js`, `world.js`). |
| [packaging/](packaging/) | Instaladores para Windows (NSIS + `setup.ps1`) y Linux (`.deb` + `systemd`). |
| [tests/desktop.py](tests/desktop.py) | Suite automatizada de interfaz y capturas con Playwright. |

</details>

<details>
<summary><b>Servidor MCP para asistentes de IA (<code>pulso-agent --mcp</code>)</b></summary>

<br>

Pulso incluye un servidor **Model Context Protocol (MCP)** por `stdio` (`JSON-RPC 2.0`) para que tus asistentes de IA (Antigravity, Claude Desktop, Cursor, etc.) consulten métricas en vivo y tomen decisiones sobre aplicaciones o reglas de riesgo.

**Windows:**
```json
{
  "mcpServers": {
    "pulso": {
      "command": "C:\\Program Files\\Pulso\\pulso-agent.exe",
      "args": ["--mcp"]
    }
  }
}
```

**Linux:**
```json
{
  "mcpServers": {
    "pulso": {
      "command": "/usr/lib/pulso/pulso-agent",
      "args": ["--mcp"]
    }
  }
}
```

| Categoría | Herramientas |
| --- | --- |
| **Análisis** | `pulso_get_overview`, `pulso_list_apps`, `pulso_inspect_app`, `pulso_list_connections`, `pulso_list_destinations`, `pulso_list_files`, `pulso_list_alerts`, `pulso_get_history`, `pulso_analyze_traffic`, `pulso_get_settings`, `pulso_check_update` |
| **Decisiones** | `pulso_block_app`, `pulso_restore_app`, `pulso_allow_alert_ip`, `pulso_set_capture_mode`, `pulso_update_risk_rules` |

</details>

<details>
<summary><b>CLI y atajos de teclado</b></summary>

```bash
pulso-agent --status    # Resumen rápido de aplicaciones e incidentes recientes
pulso-agent --mcp       # Inicia el servidor MCP por stdio para asistentes de IA
pulso-agent --version   # Versión instalada
pulso-agent --agent     # Inicia el agente (requiere administrador / root)
pulso                   # Abre la interfaz de escritorio
pulso --notify          # Ejecuta solo el supervisor de notificaciones
```

| Atajo | Acción |
| --- | --- |
| `1` – `7` | Cambia entre `Resumen`, `Aplicaciones`, `Destinos`, `Historial`, `Cuarentena`, `Archivos` y `Ajustes`. |
| `R` | Actualiza los datos manualmente. |
| `Esc` | Vuelve del detalle de aplicación a la lista general. |

</details>

<details>
<summary><b>Compilar y probar desde el código fuente</b></summary>

- **Prerrequisitos:** Rust (`stable`), `cargo --locked`. En Linux: `clang`, `libbpf-dev`, `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`. En Windows: MSVC + Windows SDK y NSIS. *(También incluye [Dockerfile](Dockerfile) sobre `rust:1-bookworm`.)*

```bash
# Pruebas unitarias
cargo test --locked --no-default-features

# Compilación release completa (pulso + pulso-agent)
cargo build --locked --release

# Pruebas de interfaz con Playwright
python -u tests/desktop.py
```

Para ejecutar la sonda nativa de integración (`probe::native_events`) en un entorno con privilegios:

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

</details>

---

<div align="center">
  <sub>Geolocalización de IP por <a href="https://db-ip.com">DB-IP</a> · Mapa mundial basado en <a href="https://www.naturalearthdata.com">Natural Earth</a> · Listas DROP por <a href="https://www.spamhaus.org">The Spamhaus Project</a></sub>
</div>

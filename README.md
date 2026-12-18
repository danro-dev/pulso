<div align="center">

<img src="icons/icon.png" alt="Pulse" width="96" height="96">

# Pulse

**Local per-application network monitor, DPI inspector &amp; firewall for Windows, Linux &amp; Android.**

[![Build & Release](https://github.com/danro-dev/pulso/actions/workflows/build.yml/badge.svg)](https://github.com/danro-dev/pulso/actions/workflows/build.yml)
![Version](https://img.shields.io/badge/Version-v0.3.0-2F7BF6)
![Rust](https://img.shields.io/badge/Rust-2021-orange?logo=rust)
![Tauri](https://img.shields.io/badge/Tauri-2.0-24C8DB?logo=tauri)
![Platforms](https://img.shields.io/badge/Platforms-Windows%20x64%20%7C%20Linux%20amd64%20%7C%20Android-blue)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[Quick Install](#quick-install) · [Features](#features) · [Architecture](#architecture--modules) · [MCP & AI](#mcp-server--ai-assistants) · [Build from Source](#building-from-source)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/preview-light.png">
  <img alt="Pulse Overview" src="docs/preview-light.png" width="100%">
</picture>

</div>

---

## Features

| | |
| --- | --- |
| **Live Traffic & KPIs** | Real-time internet usage, instantaneous speed (`↓` / `↑`), 60-second peak rate, and interactive chart with crosshair inspection. |
| **Per-App Attribution** | Traffic breakdown by executable/package, route classification (`VPN`, `Direct`, `Local`, `Tunnel`), native app icons, column filtering, sorting, and CSV export. |
| **Offline World Map** | Zero-telemetry geolocation using **DB-IP Country Lite** (`country.mmdb`) rendered over **Natural Earth** 1:110m with clickable country bubbles. |
| **Deep Packet Inspection (DPI)** | Live packet dissection powered by `etherparse`, `tls-parser`, and `simple-dns` (TLS SNI, DNS, HTTP), risk scoring (0–100), and cleartext/anomaly detection. |
| **Per-App Firewall & Quarantine** | Local threat detection against **Spamhaus DROP** (IPv4/IPv6) and custom CIDR lists, one-click app isolation, and 15-minute temporary exceptions. |
| **File Activity Monitor** | Tracks file opens, reads, writes, and closes via **ETW FileIo** (Windows) and **fanotify** (Linux) with path search and operation filters. |
| **System Tray & Auto-Updates** | Background tray indicator with quick controls, native notifications, and automatic SHA-256 verified updates from versioned GitHub Releases. |
| **Native Android App** | Standalone on-device Android APK using `NetworkStatsManager`, `TrafficStats`, `PackageManager` icons, and a local `VpnService` firewall + DPI engine without root. |
| **Bilingual UI (EN / ES)** | Instant language switching between **English** (default) and **Spanish** in Settings, plus synchronized Light and Dark themes. |

<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/destinations.png" alt="Global Destinations Map" width="100%"><br>
      <sub><b>Global Destinations</b> · Interactive per-country filtering</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/analysis.png" alt="Deep Packet Inspection & Risk Analysis" width="100%"><br>
      <sub><b>DPI &amp; Risk Analysis</b> · Protocol breakdown &amp; decoded hosts</sub>
    </td>
  </tr>
</table>
</div>

---

## Quick Install

Download the latest versioned release from [**GitHub Releases**](https://github.com/danro-dev/pulso/releases/latest) (all installers include `SHA256SUMS.txt` verification):

### Windows (`x64`)
1. Download `Pulso-Windows-x64.exe` from the [latest release](https://github.com/danro-dev/pulso/releases/latest).
2. Run the installer (registers the `PulsoAgent` background service, system tray autostart, and optional Npcap packet capture).
3. Launch **Pulse** from the Start Menu or System Tray.

### Linux (`x86_64`)

**Debian / Ubuntu / Mint / Pop!_OS (`.deb`)**
```bash
sudo apt-get install ./Pulso-Linux-amd64.deb
sudo adduser "$USER" pulso
```

**Fedora / RHEL / openSUSE (`.rpm`)**
```bash
sudo dnf install ./Pulso-Linux-x86_64.rpm   # or: sudo zypper install ./Pulso-Linux-x86_64.rpm
sudo usermod -aG pulso "$USER"
```

**Arch Linux / Manjaro / CachyOS (`.pkg.tar.zst` or [`PKGBUILD`](packaging/linux/PKGBUILD))**
```bash
sudo pacman -U ./Pulso-Linux-x86_64.pkg.tar.zst
sudo usermod -aG pulso "$USER"
```

**Any `systemd` Distribution (Universal `.tar.gz`)**
```bash
tar -xzf Pulso-Linux-x86_64.tar.gz
cd pulso-* && sudo ./install.sh
```
*(Log out and back in after adding your user to the `pulso` group.)*

### Android (`APK`)
1. Download `Pulso-Android.apk` from the [latest release](https://github.com/danro-dev/pulso/releases/latest).
2. Install the APK on your device.
3. Grant **Usage Access** when prompted for accurate per-app traffic attribution, and optionally enable the local **VpnService** for on-device DPI and per-app blocking (no root required).

---

## Architecture & Modules

Pulse separates privileged packet/kernel capture from the desktop UI:

```
┌──────────────────────────────────┐       Local IPC (Pipe / Unix Socket)       ┌───────────────────────────────┐
│  pulso (Tauri 2 Desktop / Tray)  │ ◄────────────────────────────────────────► │  pulso-agent (Background Svc) │
│  • Embedded WebView UI (EN / ES) │                                            │  • ETW / eBPF / Npcap Sensor  │
│  • System Tray & Notifications   │       stdio JSON-RPC 2.0 (MCP Server)      │  • DPI (TLS SNI / DNS / HTTP) │
│  • Native App Icon Extraction    │ ◄────────────────────────────────────────► │  • SQLite WAL + Firewall      │
└──────────────────────────────────┘         AI Assistants (Claude, etc.)       └───────────────────────────────┘
```

| Module | Responsibility |
| --- | --- |
| `src/desktop.rs` | Tauri 2 desktop window, system tray icon/menu, single-instance focus, and concurrent IPC commands. |
| `src/main.rs` | Privileged background agent (`pulso-agent`), IPC server, retention pruning, and scheduled list/update checks. |
| `src/probe/` | Platform capture engines: Windows **ETW** + **Npcap**, Linux **eBPF** + **fanotify** + `/proc`. |
| `src/dpi.rs` & `src/analysis.rs` | Zero-copy packet dissection (`etherparse`, `tls-parser`, `simple-dns`), risk scoring, and anomaly detection. |
| `src/store.rs` | Local **SQLite (WAL)** database with view-scoped queries and configurable retention (default: 2 years). |
| `src/firewall.rs` | Per-executable blocking (Windows Firewall / Linux `nftables`/`iptables`) and Spamhaus DROP matching. |
| `src/update.rs` | Versioned GitHub Releases checker with strict SHA-256 verification and silent installer handoff. |
| `src/mcp.rs` | Built-in **Model Context Protocol (MCP)** server over `stdio` exposing 16 tools to AI assistants. |
| `mobile/android/` | Native Kotlin Android wrapper (`NetworkStatsManager`, `VpnService`, `PackageManager`) sharing the same UI. |

---

## MCP Server & AI Assistants

Pulse includes a built-in **MCP server** (`pulso-agent --mcp`) so local AI assistants (ChatGPT, Claude, Antigravity, etc.) can inspect traffic metrics, run DPI analysis, and manage app isolation.

1. Open **Pulse → Settings → MCP Server & AI Agent Prompts**.
2. Click **Copy MCP JSON** (or copy a pre-built prompt for ChatGPT, Claude, or Antigravity).
3. Add it to your client's MCP configuration:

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
*(On Linux, use `/usr/lib/pulso/pulso-agent` with `["--mcp"]`.)*

Available MCP tools include `pulso_get_overview`, `pulso_list_apps`, `pulso_inspect_app`, `pulso_analyze_traffic`, `pulso_list_destinations`, `pulso_list_alerts`, `pulso_list_files`, `pulso_block_app`, `pulso_allow_ip_15m`, `pulso_update_risk_rules`, and `pulso_check_update`.

---

## CLI & Keyboard Shortcuts

| Command | Description |
| --- | --- |
| `pulso` | Open the Pulse desktop UI. |
| `pulso --notify` | Start minimized in the system tray with desktop alerts enabled. |
| `pulso-agent --status` | Check background service health and sensor status. |
| `pulso-agent --mcp` | Start the JSON-RPC 2.0 MCP server over `stdio`. |

---

## Building from Source

### Prerequisites
- **Rust** (stable, 2021 edition)
- **Windows**: MSVC Build Tools, WebView2, and [NSIS](https://nsis.sourceforge.io/) (for installer packaging)
- **Linux**: `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `libgtk-3-dev`, `librsvg2-dev`, `libbpf-dev`, `clang`
- **Android**: JDK 17 + Android SDK (`compileSdk 35`) + Gradle 8.10.2

### Build & Test
```bash
# Run Rust unit tests (agent & core logic)
cargo test --locked --release --no-default-features

# Build full desktop app + agent
cargo build --locked --release

# Run Playwright UI smoke test (requires Python + playwright)
python -u tests/desktop.py

# Build Android APK
gradle -p mobile/android :app:assembleRelease
```

---

## License

Licensed under the [MIT License](LICENSE).

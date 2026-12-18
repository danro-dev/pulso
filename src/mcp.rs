use crate::{engine, intel};
use anyhow::{anyhow, ensure, Result};
use serde_json::{json, Value};
use std::{
    collections::{HashMap, HashSet},
    io::{self, BufRead, Write},
};

const PROTOCOL_VERSION: &str = "2024-11-05";

pub fn run() -> Result<()> {
    let stdin = io::stdin();
    let stdout = io::stdout();
    serve_io(stdin.lock(), stdout.lock(), pulso::call)
}

pub fn serve_io<R, W, F>(reader: R, mut writer: W, call: F) -> Result<()>
where
    R: BufRead,
    W: Write,
    F: Fn(Value) -> Result<Value>,
{
    for line in reader.lines() {
        let line = line?;
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let msg: Value = match serde_json::from_str(trimmed) {
            Ok(v) => v,
            Err(e) => {
                write_rpc(
                    &mut writer,
                    json!({
                        "jsonrpc": "2.0",
                        "id": Value::Null,
                        "error": {"code": -32700, "message": format!("Parse error: {e}")}
                    }),
                )?;
                continue;
            }
        };
        if msg.get("id").is_none() || msg["id"].is_null() {
            continue;
        }
        let id = msg["id"].clone();
        let method = msg["method"].as_str().unwrap_or("");
        let params = &msg["params"];
        let resp = match dispatch(method, params, &call) {
            Ok(result) => json!({"jsonrpc": "2.0", "id": id, "result": result}),
            Err((code, message)) => {
                json!({"jsonrpc": "2.0", "id": id, "error": {"code": code, "message": message}})
            }
        };
        write_rpc(&mut writer, resp)?;
    }
    Ok(())
}

fn write_rpc<W: Write>(writer: &mut W, value: Value) -> Result<()> {
    writeln!(writer, "{value}")?;
    writer.flush()?;
    Ok(())
}

fn dispatch<F>(method: &str, params: &Value, call: &F) -> std::result::Result<Value, (i64, String)>
where
    F: Fn(Value) -> Result<Value>,
{
    match method {
        "initialize" => {
            let requested = params["protocolVersion"].as_str().unwrap_or(PROTOCOL_VERSION);
            let version = match requested {
                "2024-11-05" | "2025-03-26" | "2025-06-18" => requested,
                _ => PROTOCOL_VERSION,
            };
            Ok(json!({
                "protocolVersion": version,
                "capabilities": { "tools": {} },
                "serverInfo": {
                    "name": "pulso",
                    "version": env!("CARGO_PKG_VERSION")
                },
                "instructions": "Pulso monitoriza el tráfico de red, rutas (VPN/Directo/Local/Túnel), destinos por país, actividad de archivos y alertas de riesgo en este equipo. Inspecciona primero con pulso_get_overview o pulso_inspect_app antes de bloquear o modificar reglas."
            }))
        }
        "ping" => Ok(json!({})),
        "tools/list" => Ok(json!({ "tools": tool_definitions() })),
        "tools/call" => {
            let name = params["name"]
                .as_str()
                .ok_or((-32602, "Missing tool name".to_string()))?;
            let args = params.get("arguments").cloned().unwrap_or_else(|| json!({}));
            if !args.is_object() {
                return Err((-32602, "Tool arguments must be an object".to_string()));
            }
            if !tool_exists(name) {
                return Err((-32602, format!("Unknown tool: {name}")));
            }
            match execute_tool(name, &args, call) {
                Ok(payload) => Ok(json!({
                    "content": [{ "type": "text", "text": serde_json::to_string_pretty(&payload).unwrap_or_else(|_| payload.to_string()) }],
                    "isError": false
                })),
                Err(err) => Ok(json!({
                    "content": [{ "type": "text", "text": err.to_string() }],
                    "isError": true
                })),
            }
        }
        _ => Err((-32601, format!("Method not found: {method}"))),
    }
}

fn period(args: &Value) -> &str {
    match args["period"].as_str().unwrap_or("today") {
        "today" | "week" | "month" | "year" | "all" => args["period"].as_str().unwrap_or("today"),
        _ => "today",
    }
}

fn settings_map(report: &Value) -> HashMap<String, String> {
    report["settings"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|s| {
            Some((
                s["key"].as_str()?.to_string(),
                s["value"].as_str()?.to_string(),
            ))
        })
        .collect()
}

fn enrich_app(a: &Value) -> Value {
    let mut obj = a.clone();
    if let Some(m) = obj.as_object_mut() {
        let rx = m.get("rx").and_then(Value::as_i64).unwrap_or(0);
        let tx = m.get("tx").and_then(Value::as_i64).unwrap_or(0);
        let can_iso = engine::can_isolate(m.get("path").and_then(Value::as_str).unwrap_or(""));
        m.insert("total".into(), json!(rx + tx));
        m.insert("can_isolate".into(), json!(can_iso));
    }
    obj
}

fn execute_tool<F>(name: &str, args: &Value, call: &F) -> Result<Value>
where
    F: Fn(Value) -> Result<Value>,
{
    match name {
        "pulso_get_overview" => {
            let r = call(json!({"cmd": "report", "view": "home", "period": period(args)}))?;
            let cfg = settings_map(&r);
            let apps: Vec<Value> = r["apps"].as_array().into_iter().flatten().map(enrich_app).collect();
            let blocked_count = apps.iter().filter(|a| a["blocked"] == 1).count();
            let routes = r["routes"].as_array().cloned().unwrap_or_default();
            let (mut internet_rx, mut internet_tx) = (0_i64, 0_i64);
            for rt in &routes {
                if matches!(rt["route"].as_str(), Some("VPN" | "Directo" | "Sin determinar")) {
                    internet_rx += rt["rx"].as_i64().unwrap_or(0);
                    internet_tx += rt["tx"].as_i64().unwrap_or(0);
                }
            }
            Ok(json!({
                "period": period(args),
                "now": r["now"],
                "internet": { "rx": internet_rx, "tx": internet_tx, "total": internet_rx + internet_tx },
                "routes": routes,
                "active_apps_count": apps.len(),
                "blocked_apps_count": blocked_count,
                "top_apps": apps.into_iter().take(10).collect::<Vec<_>>(),
                "top_countries": r["countries"].as_array().into_iter().flatten().take(10).cloned().collect::<Vec<_>>(),
                "interfaces": r["interfaces"],
                "alerts_count": r["alerts"].as_array().map_or(0, Vec::len),
                "disk_bytes": r["disk"],
                "sensor": cfg.get("sensor"),
                "file_sensor": cfg.get("fileSensor"),
                "risk_rules_count": cfg.get("riskCount"),
                "issues": r["issues"]
            }))
        }
        "pulso_list_apps" => {
            let r = call(json!({"cmd": "report", "view": "apps", "period": period(args)}))?;
            let search = args["search"].as_str().unwrap_or("").to_ascii_lowercase();
            let route_filter = args["route"].as_str().unwrap_or("");
            let only_blocked = args["only_blocked"].as_bool().unwrap_or(false);
            let sort_by = args["sort"].as_str().unwrap_or("total");
            let limit = args["limit"].as_u64().unwrap_or(50).clamp(1, 200) as usize;
            let mut apps: Vec<Value> = r["apps"]
                .as_array()
                .into_iter()
                .flatten()
                .filter(|a| {
                    let name = a["name"].as_str().unwrap_or("").to_ascii_lowercase();
                    let path = a["path"].as_str().unwrap_or("").to_ascii_lowercase();
                    let routes = a["routes"].as_str().unwrap_or("");
                    (search.is_empty() || name.contains(&search) || path.contains(&search))
                        && (route_filter.is_empty() || routes.split(',').any(|x| x.trim() == route_filter))
                        && (!only_blocked || a["blocked"] == 1)
                })
                .map(enrich_app)
                .collect();
            apps.sort_by(|a, b| match sort_by {
                "rx" => b["rx"].as_i64().unwrap_or(0).cmp(&a["rx"].as_i64().unwrap_or(0)),
                "tx" => b["tx"].as_i64().unwrap_or(0).cmp(&a["tx"].as_i64().unwrap_or(0)),
                "name" => a["name"].as_str().unwrap_or("").cmp(b["name"].as_str().unwrap_or("")),
                _ => b["total"].as_i64().unwrap_or(0).cmp(&a["total"].as_i64().unwrap_or(0)),
            });
            let total_matched = apps.len();
            apps.truncate(limit);
            Ok(json!({ "period": period(args), "total_matched": total_matched, "apps": apps }))
        }
        "pulso_inspect_app" => {
            let p = period(args);
            let mut app_id = args["app_id"].as_i64().unwrap_or(0);
            if app_id <= 0 {
                let query = args["name"]
                    .as_str()
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .ok_or_else(|| anyhow!("Indica app_id o name"))?
                    .to_ascii_lowercase();
                let list = call(json!({"cmd": "report", "view": "apps", "period": p}))?;
                let found = list["apps"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .find(|a| a["name"].as_str().unwrap_or("").to_ascii_lowercase() == query)
                    .or_else(|| {
                        list["apps"].as_array().into_iter().flatten().find(|a| {
                            a["name"].as_str().unwrap_or("").to_ascii_lowercase().contains(&query)
                                || a["path"].as_str().unwrap_or("").to_ascii_lowercase().contains(&query)
                        })
                    })
                    .ok_or_else(|| anyhow!("No se encontró ninguna aplicación coincidente con '{query}'"))?;
                app_id = found["id"].as_i64().unwrap_or(0);
            }
            ensure!(app_id > 0, "app_id inválido");
            let r = call(json!({"cmd": "report", "view": "apps", "app": app_id, "period": p}))?;
            let app = r["apps"]
                .as_array()
                .into_iter()
                .flatten()
                .find(|a| a["id"].as_i64() == Some(app_id))
                .map(enrich_app)
                .ok_or_else(|| anyhow!("Aplicación {app_id} no encontrada"))?;
            Ok(json!({
                "period": p,
                "app": app,
                "routes": r["routes"],
                "countries": r["countries"],
                "samples": r["samples"],
                "flows": r["flows"],
                "files": r["files"],
                "alerts": r["alerts"],
                "packets": r["packets"]
            }))
        }
        "pulso_list_connections" => {
            let r = call(json!({
                "cmd": "report",
                "view": "apps",
                "period": period(args),
                "app": args["app_id"].as_i64().unwrap_or(0),
                "filter": args["country"].as_str().unwrap_or(""),
                "route": args["route"].as_str().unwrap_or(""),
                "q": args["query"].as_str().unwrap_or(""),
                "offset": args["offset"].as_i64().unwrap_or(0).max(0)
            }))?;
            Ok(json!({ "flows": r["flows"], "now": r["now"] }))
        }
        "pulso_list_destinations" => {
            let r = call(json!({
                "cmd": "report",
                "view": "map",
                "period": period(args),
                "app": args["app_id"].as_i64().unwrap_or(0)
            }))?;
            let countries = r["countries"].as_array().cloned().unwrap_or_default();
            let grand: i64 = countries
                .iter()
                .map(|c| c["rx"].as_i64().unwrap_or(0) + c["tx"].as_i64().unwrap_or(0))
                .sum();
            let enriched: Vec<Value> = countries
                .into_iter()
                .map(|mut c| {
                    let tot = c["rx"].as_i64().unwrap_or(0) + c["tx"].as_i64().unwrap_or(0);
                    let pct = if grand > 0 { (tot as f64 * 1000.0 / grand as f64).round() / 10.0 } else { 0.0 };
                    if let Some(m) = c.as_object_mut() {
                        m.insert("total".into(), json!(tot));
                        m.insert("share_pct".into(), json!(pct));
                    }
                    c
                })
                .collect();
            Ok(json!({ "total_bytes": grand, "countries": enriched }))
        }
        "pulso_list_files" => {
            let r = call(json!({
                "cmd": "report",
                "view": "files",
                "period": period(args),
                "app": args["app_id"].as_i64().unwrap_or(0),
                "path": args["path"].as_str().unwrap_or(""),
                "op": args["op"].as_i64().unwrap_or(-1),
                "offset": args["offset"].as_i64().unwrap_or(0).max(0)
            }))?;
            Ok(json!({ "files": r["files"] }))
        }
        "pulso_list_alerts" => {
            let r = call(json!({
                "cmd": "report",
                "view": "alerts",
                "app": args["app_id"].as_i64().unwrap_or(0)
            }))?;
            let cfg = settings_map(&r);
            let isolated: Vec<Value> = r["apps"]
                .as_array()
                .into_iter()
                .flatten()
                .filter(|a| a["blocked"] == 1)
                .map(enrich_app)
                .collect();
            Ok(json!({
                "protect_enabled": cfg.get("protect").map(String::as_str) != Some("0"),
                "risk_rules_count": cfg.get("riskCount"),
                "isolated_apps": isolated,
                "alerts": r["alerts"],
                "now": r["now"]
            }))
        }
        "pulso_get_history" => {
            let r = call(json!({
                "cmd": "report",
                "view": "history",
                "app": args["app_id"].as_i64().unwrap_or(0)
            }))?;
            Ok(json!({ "months": r["months"] }))
        }
        "pulso_analyze_traffic" => {
            let r = call(json!({
                "cmd": "report",
                "view": "analysis",
                "period": period(args),
                "app": args["app_id"].as_i64().unwrap_or(0)
            }))?;
            Ok(r["analysis"].clone())
        }
        "pulso_get_settings" => {
            let r = call(json!({"cmd": "report", "view": "settings"}))?;
            Ok(json!({
                "settings": settings_map(&r),
                "disk_bytes": r["disk"],
                "issues": r["issues"]
            }))
        }
        "pulso_block_app" => {
            let app_id = args["app_id"].as_i64().ok_or_else(|| anyhow!("app_id requerido"))?;
            let reason = args["reason"].as_str().unwrap_or("Bloqueado vía MCP");
            call(json!({"cmd": "block", "app": app_id, "reason": reason}))
        }
        "pulso_restore_app" => {
            let app_id = args["app_id"].as_i64().ok_or_else(|| anyhow!("app_id requerido"))?;
            call(json!({"cmd": "restore", "app": app_id}))
        }
        "pulso_allow_alert_ip" => {
            let app_id = args["app_id"].as_i64().ok_or_else(|| anyhow!("app_id requerido"))?;
            let alert_id = args["alert_id"].as_i64().ok_or_else(|| anyhow!("alert_id requerido"))?;
            call(json!({"cmd": "allow", "app": app_id, "alert": alert_id}))
        }
        "pulso_set_capture_mode" => {
            let app_id = args["app_id"].as_i64().ok_or_else(|| anyhow!("app_id requerido"))?;
            let mode = args["mode"].as_u64().ok_or_else(|| anyhow!("mode requerido (0, 1 o 2)"))?;
            ensure!(mode <= 2, "mode debe ser 0 (desactivada), 1 (inteligente) o 2 (permanente)");
            call(json!({"cmd": "capture", "app": app_id, "mode": mode}))
        }
        "pulso_update_risk_rules" => {
            let cur = call(json!({"cmd": "report", "view": "settings"}))?;
            let cfg = settings_map(&cur);
            let mut cidrs: Vec<String> = cfg
                .get("custom")
                .map(|s| s.split_whitespace().map(str::to_string).collect())
                .unwrap_or_default();
            let mut seen: HashSet<String> = cidrs.iter().cloned().collect();
            for item in args["add_cidrs"].as_array().into_iter().flatten() {
                if let Some(raw) = item.as_str() {
                    let net = intel::parse(raw.trim())?.to_string();
                    if seen.insert(net.clone()) {
                        cidrs.push(net);
                    }
                }
            }
            let remove_set: HashSet<String> = args["remove_cidrs"]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(|v| v.as_str())
                .filter_map(|s| intel::parse(s.trim()).ok().map(|n| n.to_string()))
                .collect();
            cidrs.retain(|c| !remove_set.contains(c));

            let years = cfg.get("years").and_then(|s| s.parse::<u64>().ok()).unwrap_or(2);
            let bool_cfg = |k: &str| cfg.get(k).map(String::as_str) != Some("0");
            let protect = args["protect"].as_bool().unwrap_or_else(|| bool_cfg("protect"));
            let res = call(json!({
                "cmd": "settings",
                "years": years,
                "notify": bool_cfg("notify"),
                "online": bool_cfg("online"),
                "files": bool_cfg("files"),
                "protect": protect,
                "vpn": cfg.get("vpn").map(String::as_str).unwrap_or(""),
                "tunnels": cfg.get("tunnels").map(String::as_str).unwrap_or(""),
                "custom": cidrs.join("\n")
            }))?;
            if args["refresh_intel"].as_bool().unwrap_or(false) {
                let _ = call(json!({"cmd": "refresh"}));
            }
            Ok(json!({ "ok": res["ok"], "custom_cidrs": cidrs, "protect": protect }))
        }
        "pulso_check_update" => {
            if args["check_now"].as_bool().unwrap_or(false) {
                let _ = call(json!({"cmd": "check_update"}));
            }
            let r = call(json!({"cmd": "report", "view": "settings"}))?;
            let cfg = settings_map(&r);
            Ok(json!({
                "current_version": pulso::VERSION,
                "current_commit": pulso::SHORT_COMMIT,
                "update_available": cfg.get("updateAvailable").map(String::as_str) == Some("1"),
                "latest_version": cfg.get("updateLatestVersion"),
                "latest_commit": cfg.get("updateLatestCommit"),
                "status": cfg.get("updateStatus"),
                "error": cfg.get("updateError"),
                "auto_update": cfg.get("autoUpdate").map(String::as_str) != Some("0"),
                "checked_at": cfg.get("updateChecked"),
                "notes": cfg.get("updateNotes")
            }))
        }
        _ => Err(anyhow!("Herramienta desconocida: {name}")),
    }
}

fn tool_exists(name: &str) -> bool {
    matches!(
        name,
        "pulso_get_overview"
            | "pulso_list_apps"
            | "pulso_inspect_app"
            | "pulso_list_connections"
            | "pulso_list_destinations"
            | "pulso_list_files"
            | "pulso_list_alerts"
            | "pulso_get_history"
            | "pulso_analyze_traffic"
            | "pulso_get_settings"
            | "pulso_block_app"
            | "pulso_restore_app"
            | "pulso_allow_alert_ip"
            | "pulso_set_capture_mode"
            | "pulso_update_risk_rules"
            | "pulso_check_update"
    )
}

fn tool_definitions() -> Value {
    let period_prop = json!({
        "type": "string",
        "enum": ["today", "week", "month", "year", "all"],
        "description": "Período de consulta (por defecto 'today')."
    });
    json!([
        {
            "name": "pulso_get_overview",
            "description": "Obtiene el resumen ejecutivo de Pulso: tráfico de Internet (RX/TX), rutas (VPN/Directo/Local/Túnel), top 10 aplicaciones, top 10 países, adaptadores, conteo de bloqueos, salud de sensores e incidencias.",
            "inputSchema": { "type": "object", "properties": { "period": period_prop } },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_list_apps",
            "description": "Lista y filtra las aplicaciones con tráfico o políticas activas, incluyendo si pueden aislarse de forma segura (can_isolate).",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "period": period_prop,
                    "search": { "type": "string", "description": "Filtro por nombre o ruta del ejecutable." },
                    "route": { "type": "string", "enum": ["VPN", "Directo", "Local", "Túnel", "Sin determinar"] },
                    "only_blocked": { "type": "boolean" },
                    "sort": { "type": "string", "enum": ["total", "rx", "tx", "name"], "description": "Ordenación (por defecto 'total')." },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 200 }
                }
            },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_inspect_app",
            "description": "Inspección profunda de una aplicación por app_id o nombre: totales, muestras de los últimos 60s, países, conexiones recientes, actividad de archivos, alertas y paquetes capturados.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "app_id": { "type": "integer", "description": "ID numérico de la aplicación en Pulso." },
                    "name": { "type": "string", "description": "Nombre o fragmento del ejecutable (si no se conoce app_id)." },
                    "period": period_prop
                }
            },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_list_connections",
            "description": "Consulta conexiones recientes agregadas por segundo, filtrables por app, país ISO, ruta o IP/puerto/protocolo.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "period": period_prop,
                    "app_id": { "type": "integer" },
                    "country": { "type": "string", "description": "Código ISO de país (ej. 'US', 'DE', 'MX')." },
                    "route": { "type": "string", "enum": ["VPN", "Directo", "Local", "Túnel", "Sin determinar"] },
                    "query": { "type": "string", "description": "Búsqueda por IP, puerto, protocolo o app." },
                    "offset": { "type": "integer", "minimum": 0 }
                }
            },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_list_destinations",
            "description": "Lista los países de destino contactados con bytes recibidos, enviados, total y porcentaje de participación.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "period": period_prop,
                    "app_id": { "type": "integer" }
                }
            },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_list_files",
            "description": "Consulta la actividad de archivos registrada (0=Apertura, 1=Lectura, 2=Escritura, 3=Cierre).",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "period": period_prop,
                    "app_id": { "type": "integer" },
                    "path": { "type": "string", "description": "Fragmento de ruta a buscar." },
                    "op": { "type": "integer", "enum": [0, 1, 2, 3] },
                    "offset": { "type": "integer", "minimum": 0 }
                }
            },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_list_alerts",
            "description": "Lista aplicaciones actualmente aisladas, alertas recientes de riesgo y excepciones temporales activas.",
            "inputSchema": {
                "type": "object",
                "properties": { "app_id": { "type": "integer" } }
            },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_get_history",
            "description": "Devuelve el historial mensual de tráfico de Internet (global o por aplicación).",
            "inputSchema": {
                "type": "object",
                "properties": { "app_id": { "type": "integer" } }
            },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_analyze_traffic",
            "description": "Ejecuta análisis avanzado de tráfico y DPI: anomalías (subida dominante, tráfico sin cifrar, dispersión de IPs/puertos, beacons), matriz de riesgo por aplicación (0-100), puertos/servicios, protocolos y hostnames TLS SNI/DNS/HTTP decodificados.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "period": period_prop,
                    "app_id": { "type": "integer" }
                }
            },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_get_settings",
            "description": "Devuelve la configuración actual, uso de disco de history.db, estado de sensores e incidencias.",
            "inputSchema": { "type": "object", "properties": {} },
            "annotations": { "readOnlyHint": true, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_block_app",
            "description": "Bloquea el acceso a Internet de una aplicación mediante el firewall del sistema (Windows) o eBPF (Linux). Rechaza procesos críticos o de identidad compartida.",
            "inputSchema": {
                "type": "object",
                "required": ["app_id"],
                "properties": {
                    "app_id": { "type": "integer" },
                    "reason": { "type": "string", "description": "Motivo del bloqueo registrado en Pulso." }
                }
            },
            "annotations": { "readOnlyHint": false, "destructiveHint": true, "idempotentHint": true }
        },
        {
            "name": "pulso_restore_app",
            "description": "Restaura el acceso a Internet de una aplicación previamente bloqueada.",
            "inputSchema": {
                "type": "object",
                "required": ["app_id"],
                "properties": { "app_id": { "type": "integer" } }
            },
            "annotations": { "readOnlyHint": false, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_allow_alert_ip",
            "description": "Restaura Internet para una aplicación y autoriza temporalmente durante 15 minutos la IP de una alerta concreta.",
            "inputSchema": {
                "type": "object",
                "required": ["app_id", "alert_id"],
                "properties": {
                    "app_id": { "type": "integer" },
                    "alert_id": { "type": "integer" }
                }
            },
            "annotations": { "readOnlyHint": false, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_set_capture_mode",
            "description": "Configura la captura de paquetes de una aplicación: 0=Desactivada, 1=Inteligente (5 min tras alerta), 2=Permanente.",
            "inputSchema": {
                "type": "object",
                "required": ["app_id", "mode"],
                "properties": {
                    "app_id": { "type": "integer" },
                    "mode": { "type": "integer", "enum": [0, 1, 2] }
                }
            },
            "annotations": { "readOnlyHint": false, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_update_risk_rules",
            "description": "Añade o elimina IPs/CIDRs de la lista personalizada de riesgo y opcionalmente activa/pausa el aislamiento automático o refresca Spamhaus/DB-IP.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "add_cidrs": { "type": "array", "items": { "type": "string" } },
                    "remove_cidrs": { "type": "array", "items": { "type": "string" } },
                    "protect": { "type": "boolean" },
                    "refresh_intel": { "type": "boolean" }
                }
            },
            "annotations": { "readOnlyHint": false, "destructiveHint": false, "idempotentHint": true }
        },
        {
            "name": "pulso_check_update",
            "description": "Consulta la versión actual de Pulso, el estado de la última comprobación rolling en GitHub Releases y opcionalmente dispara una comprobación en segundo plano.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "check_now": { "type": "boolean", "description": "Si es true, solicita al agente comprobar el manifiesto rolling ahora." }
                }
            },
            "annotations": { "readOnlyHint": false, "destructiveHint": false, "idempotentHint": true }
        }
    ])
}

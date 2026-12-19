use anyhow::{ensure, Result};
use serde_json::Value;

pub const VERSION: &str = env!("CARGO_PKG_VERSION");
pub const COMMIT: &str = env!("PULSO_COMMIT");
pub const SHORT_COMMIT: &str = env!("PULSO_SHORT_COMMIT");

pub mod icons;
use std::{
    io::{BufRead, BufReader, Write},
    net::TcpStream,
    path::PathBuf,
    sync::{LazyLock, RwLock},
    time::Duration,
};

static ENDPOINT_CACHE: LazyLock<RwLock<Option<(u16, String)>>> = LazyLock::new(Default::default);

fn load_endpoint() -> Result<(u16, String)> {
    if let Ok(guard) = ENDPOINT_CACHE.read() {
        if let Some(ep) = guard.as_ref() {
            return Ok(ep.clone());
        }
    }
    let info = std::fs::read_to_string(endpoint())
        .map_err(|_| anyhow::anyhow!("Monitor sin iniciar o sin permiso para este usuario"))?;
    let (port, key) = info
        .trim()
        .split_once(':')
        .ok_or_else(|| anyhow::anyhow!("Credenciales locales incompletas"))?;
    let parsed = (port.parse::<u16>()?, key.to_string());
    if let Ok(mut guard) = ENDPOINT_CACHE.write() {
        *guard = Some(parsed.clone());
    }
    Ok(parsed)
}

fn clear_endpoint_cache() {
    if let Ok(mut guard) = ENDPOINT_CACHE.write() {
        *guard = None;
    }
}

fn call_once(port: u16, key: &str, request: &Value) -> Result<Value> {
    let mut stream = TcpStream::connect_timeout(
        &([127, 0, 0, 1], port).into(),
        Duration::from_secs(2),
    )?;
    let _ = stream.set_nodelay(true);
    stream.set_read_timeout(Some(Duration::from_secs(20)))?;
    writeln!(
        stream,
        "{}",
        serde_json::json!({"key": key, "request": request})
    )?;
    let mut response = String::new();
    BufReader::new(stream).read_line(&mut response)?;
    let v: Value = serde_json::from_str(&response)?;
    ensure!(
        v["error"].is_null(),
        "{}",
        v["error"].as_str().unwrap_or("Error del agente")
    );
    Ok(v)
}

pub fn home() -> PathBuf {
    #[cfg(windows)]
    {
        PathBuf::from(r"C:\ProgramData\Pulso")
    }
    #[cfg(not(windows))]
    {
        PathBuf::from("/var/lib/pulso")
    }
}
pub fn endpoint() -> PathBuf {
    #[cfg(windows)]
    {
        home().join("access")
    }
    #[cfg(not(windows))]
    {
        PathBuf::from("/run/pulso/access")
    }
}
pub fn call(request: Value) -> Result<Value> {
    let had_cached = ENDPOINT_CACHE.read().ok().is_some_and(|g| g.is_some());
    let (port, key) = load_endpoint()?;
    match call_once(port, &key, &request) {
        Ok(v) => Ok(v),
        Err(err) => {
            clear_endpoint_cache();
            if had_cached {
                let (port2, key2) = load_endpoint()?;
                call_once(port2, &key2, &request)
            } else {
                Err(err)
            }
        }
    }
}

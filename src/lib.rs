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
    time::Duration,
};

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
    let info = std::fs::read_to_string(endpoint())
        .map_err(|_| anyhow::anyhow!("Monitor sin iniciar o sin permiso para este usuario"))?;
    let (port, key) = info
        .trim()
        .split_once(':')
        .ok_or_else(|| anyhow::anyhow!("Credenciales locales incompletas"))?;
    let mut stream = TcpStream::connect_timeout(
        &([127, 0, 0, 1], port.parse::<u16>()?).into(),
        Duration::from_secs(2),
    )?;
    stream.set_read_timeout(Some(Duration::from_secs(20)))?;
    writeln!(
        stream,
        "{}",
        serde_json::json!({"key":key,"request":request})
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

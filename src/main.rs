use anyhow::{anyhow, ensure, Result};
use chrono::{Local, Utc};
use crossbeam_channel::{bounded, Sender};
use rusqlite::{params, Connection};
use serde_json::{json, Value};
use std::{
    collections::{HashMap, HashSet},
    fs,
    io::{BufRead, Read, Write},
    net::{IpAddr, TcpListener, TcpStream},
    path::Path,
    sync::{
        atomic::{AtomicU64, AtomicUsize, Ordering},
        Arc, Mutex, RwLock,
    },
    thread,
    time::{Duration, Instant},
};
use store::{get, put, rows};
use sysinfo::{Networks, Pid, ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};
mod analytics;
mod engine;
mod inspect;
mod intel;
mod mcp;
#[cfg(windows)]
mod npcap;
#[cfg(windows)]
#[path = "windows.rs"]
mod os;
#[cfg(target_os = "linux")]
#[path = "linux.rs"]
mod os;
#[cfg(test)]
mod probe;
mod store;
#[cfg(test)]
mod tests;
mod update;
fn now() -> i64 {
    Utc::now().timestamp()
}
#[derive(Debug)]
pub struct Net {
    pid: u32,
    ip: IpAddr,
    local: IpAddr,
    src: u16,
    port: u16,
    proto: u8,
    send: bool,
    bytes: u32,
    denied: u8,
    packet: Vec<u8>,
}
enum Event {
    Net(Net),
    File(u32, String, u8),
    Issue(String),
    Status(&'static str, String),
    Refresh,
    #[cfg(windows)]
    Packet(npcap::Packet),
}
#[derive(Clone)]
struct Bus {
    events: Sender<(i64, Event)>,
    files: Sender<(i64, u32, String, u8)>,
    drops: Arc<AtomicU64>,
}
impl Bus {
    fn send(&self, event: Event) {
        if self.events.try_send((now(), event)).is_err() {
            self.drops.fetch_add(1, Ordering::Relaxed);
        }
    }
    fn send_file(&self, pid: u32, path: String, op: u8) {
        let _ = self.files.try_send((now(), pid, path, op));
    }
    fn issue(&self, note: String) {
        self.send(Event::Issue(note));
    }
}
#[derive(Default)]
struct Rules {
    flags: HashMap<String, u32>,
    exceptions: Vec<(String, IpAddr, i64)>,
    nets: Vec<ipnet::IpNet>,
    version: i64,
}
#[derive(Default)]
struct Runtime {
    version: i64,
    #[cfg(target_os = "linux")]
    pids: HashMap<u32, u32>,
    #[cfg(target_os = "linux")]
    nets: Vec<ipnet::IpNet>,
}
fn issue(db: &Connection, msg: &str) {
    eprintln!("{msg}");
    let _ = db.execute("INSERT INTO issues VALUES(?,?)", params![now(), msg]);
}
fn notify(db: &Connection, req: &Value) -> Result<Value> {
    let last = get(db, "seen", "0").parse::<i64>().unwrap_or_default();
    let alert=rows(db,"SELECT e.id,a.name,e.ip,e.action FROM alerts e JOIN apps a ON a.id=e.app WHERE e.id>? ORDER BY e.id DESC LIMIT 1",[last])?;
    if let Some(a) = alert.first() {
        return Ok(
            json!({"enabled":get(db,"notify","1")=="1","id":a["id"],"text":format!("{} → {} · {}",a["name"].as_str().unwrap_or("Servicio"),a["ip"].as_str().unwrap_or(""),a["action"].as_str().unwrap_or(""))}),
        );
    }
    let _ = req;
    Ok(json!({}))
}
fn handle(db: &Connection, req: &Value, bus: &Bus, live: Option<&store::LiveMetrics>) -> Result<Value> {
    let cmd = req["cmd"].as_str().unwrap_or("");
    let id = req["app"].as_i64().unwrap_or(0);
    match cmd {
        "report" => {
            let mut data = store::report_with_live(db, req, live)?;
            data["version"] = json!(pulso::VERSION);
            data["commit"] = json!(pulso::SHORT_COMMIT);
            data["full_commit"] = json!(pulso::COMMIT);
            data["disk"] = json!(["history.db", "history.db-wal", "history.db-shm"]
                .iter()
                .map(|s| fs::metadata(pulso::home().join(s))
                    .map(|x| x.len())
                    .unwrap_or(0))
                .sum::<u64>());
            return Ok(data);
        }
        "notifications" => return notify(db, req),
        "seen" => put(
            db,
            "seen",
            &req["id"].as_i64().unwrap_or_default().to_string(),
        )?,
        "settings" => {
            let years = req["years"].as_u64().unwrap_or(2);
            ensure!((1..=100).contains(&years), "Elige de 1 a 100 años");
            let tx = db.unchecked_transaction()?;
            put(&tx, "years", &years.to_string())?;
            for k in ["notify", "online", "files", "protect", "autoUpdate"] {
                if let Some(v) = req[k].as_bool() {
                    put(&tx, k, if v { "1" } else { "0" })?;
                }
            }
            for k in ["vpn", "tunnels"] {
                if let Some(v) = req[k].as_str() {
                    ensure!(v.len() < 2048, "Lista demasiado larga");
                    put(&tx, k, v)?;
                }
            }
            if let Some(raw) = req["custom"].as_str() {
                ensure!(raw.len() < 8192, "Lista demasiado larga");
                for item in raw.split_whitespace() {
                    intel::parse(item)?;
                }
                put(&tx, "custom", raw)?;
            }
            tx.commit()?;
            if get(db, "online", "1") == "1" {
                intel::update(bus.clone(), false);
            }
        }
        "refresh" => {
            ensure!(
                get(db, "online", "1") == "1",
                "Activa las actualizaciones en Ajustes"
            );
            intel::update(bus.clone(), true);
        }
        "check_update" => {
            ensure!(
                get(db, "online", "1") == "1",
                "Activa las actualizaciones en Ajustes"
            );
            let auto_apply = get(db, "autoUpdate", "1") == "1";
            let attempted = get(db, "updateAttempted", "");
            update::check(bus.clone(), auto_apply, attempted, true);
        }
        "apply_update" => {
            return update::apply(db, bus);
        }
        "prune" => {
            store::prune(db)?;
        }
        "capture" => {
            let mode = req["mode"]
                .as_u64()
                .ok_or_else(|| anyhow!("Modo inválido"))?;
            ensure!(mode <= 2, "Modo inválido");
            ensure!(
                db.execute(
                    "UPDATE apps SET mode=? WHERE id=?",
                    params![mode as i64, id]
                )? == 1,
                "Aplicación inexistente"
            );
        }
        "block" | "restore" | "allow" => {
            let path: String =
                db.query_row("SELECT path FROM apps WHERE id=?", [id], |r| r.get(0))?;
            ensure!(
                engine::can_isolate(&path),
                "Identidad compartida o ruta desconocida. No se bloqueará el grupo."
            );
            let block = cmd == "block";
            let ip = if cmd == "allow" {
                let alert = req["alert"].as_i64().unwrap_or_default();
                Some(db.query_row::<String, _, _>(
                    "SELECT ip FROM alerts WHERE id=? AND app=?",
                    params![alert, id],
                    |r| r.get(0),
                )?)
            } else {
                None
            };
            let status = os::firewall(&path, block)?;
            let tx = db.unchecked_transaction()?;
            tx.execute("DELETE FROM exceptions WHERE app=?", [id])?;
            if let Some(ip) = ip {
                tx.execute(
                    "INSERT INTO exceptions VALUES(?,?,?)",
                    params![id, ip, now() + 900],
                )?;
            }
            let reason = if block {
                req["reason"]
                    .as_str()
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .map(|s| s.chars().take(160).collect::<String>())
                    .unwrap_or_else(|| "Manual".to_string())
            } else {
                String::new()
            };
            tx.execute(
                "UPDATE apps SET blocked=?,status=?,reason=? WHERE id=?",
                params![block, status, reason, id],
            )?;
            tx.commit()?;
        }
        _ => return Err(anyhow!("Acción desconocida")),
    }
    bus.send(Event::Refresh);
    Ok(json!({"ok":true}))
}
struct ReadyState {
    readers: Arc<[Mutex<Connection>; 4]>,
    rr: Arc<AtomicUsize>,
    writer: Arc<Mutex<Connection>>,
    bus: Bus,
    live: Arc<RwLock<store::LiveMetrics>>,
}
enum ServerState {
    Starting(String),
    Ready(ReadyState),
}
fn serve(mut stream: TcpStream, key: &str, state: &Arc<RwLock<ServerState>>) -> Result<()> {
    let _ = stream.set_nodelay(true);
    stream.set_read_timeout(Some(Duration::from_secs(2)))?;
    stream.set_write_timeout(Some(Duration::from_secs(5)))?;
    let mut line = String::new();
    std::io::BufReader::new((&stream).take(32768)).read_line(&mut line)?;
    let msg: Value = serde_json::from_str(&line)?;
    ensure!(msg["key"].as_str() == Some(key), "Access denied");
    let req = &msg["request"];
    let cmd = req["cmd"].as_str().unwrap_or("");
    let answer = match &*state.read().map_err(|_| anyhow!("State lock error"))? {
        ServerState::Starting(status) => match cmd {
            "report" => json!({
                "starting": true,
                "version": pulso::VERSION,
                "commit": pulso::SHORT_COMMIT,
                "full_commit": pulso::COMMIT,
                "apps": [],
                "routes": [],
                "months": [],
                "samples": [],
                "interfaces": [],
                "alerts": [],
                "countries": [],
                "flows": [],
                "files": [],
                "issues": [],
                "blocked_count": 0,
                "disk": 0,
                "now": now(),
                "settings": [{"key": "sensor", "value": status}]
            }),
            "notifications" => json!({}),
            _ => json!({"error": "Servicio iniciando, intenta en unos segundos"}),
        },
        ServerState::Ready(ready) => {
            if matches!(cmd, "report" | "notifications") {
                let idx = ready.rr.fetch_add(1, Ordering::Relaxed) % ready.readers.len();
                let db = ready.readers[idx]
                    .lock()
                    .map_err(|_| anyhow!("Lock error"))?;
                let live_guard = ready.live.read().ok();
                handle(&db, req, &ready.bus, live_guard.as_deref())
                    .unwrap_or_else(|e| json!({"error": e.to_string()}))
            } else {
                let db = ready.writer.lock().map_err(|_| anyhow!("Lock error"))?;
                let live_guard = ready.live.read().ok();
                handle(&db, req, &ready.bus, live_guard.as_deref())
                    .unwrap_or_else(|e| json!({"error": e.to_string()}))
            }
        }
    };
    writeln!(stream, "{answer}")?;
    Ok(())
}
fn agent() -> Result<()> {
    #[allow(deprecated)]
    let _ = rustls::crypto::ring::default_provider().install_default();
    let root = pulso::home();
    fs::create_dir_all(&root)?;
    let lock = fs::File::create(root.join("agent.lock"))?;
    lock.try_lock()
        .map_err(|_| anyhow!("Service is already running"))?;
    let _ = fs::remove_file(pulso::endpoint());
    let listener = TcpListener::bind(("127.0.0.1", 0))?;
    let mut secret = [0u8; 32];
    getrandom::fill(&mut secret).map_err(|e| anyhow!("{e}"))?;
    let key = hex::encode(secret);
    let ep = pulso::endpoint();
    fs::create_dir_all(ep.parent().unwrap())?;
    fs::write(&ep, format!("{}:{key}", listener.local_addr()?.port()))?;
    #[cfg(target_os = "linux")]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&ep, fs::Permissions::from_mode(0o640))?;
    }
    let state = Arc::new(RwLock::new(ServerState::Starting(
        "Optimizing local database...".into(),
    )));
    let state_srv = Arc::clone(&state);
    thread::spawn(move || {
        for socket in listener.incoming().flatten() {
            let k = key.clone();
            let s = Arc::clone(&state_srv);
            thread::spawn(move || {
                let _ = serve(socket, &k, &s);
            });
        }
    });

    let path = root.join("history.db");
    if let Err(e) = store::rebuild_if_bloated(&path) {
        eprintln!("rebuild_if_bloated: {e}");
    }
    let db = store::open(&path)?;
    let commands = Arc::new(Mutex::new(store::open(&path)?));
    let readers = Arc::new([
        Mutex::new(store::open_readonly(&path)?),
        Mutex::new(store::open_readonly(&path)?),
        Mutex::new(store::open_readonly(&path)?),
        Mutex::new(store::open_readonly(&path)?),
    ]);
    let rr = Arc::new(AtomicUsize::new(0));
    let live = Arc::new(RwLock::new(store::LiveMetrics::default()));
    let (events, rx) = bounded(262_144);
    let (files_tx, file_rx) = bounded(65_536);
    let bus = Bus {
        events,
        files: files_tx,
        drops: Default::default(),
    };
    *state.write().map_err(|_| anyhow!("State lock error"))? = ServerState::Ready(ReadyState {
        readers,
        rr,
        writer: commands,
        bus: bus.clone(),
        live: Arc::clone(&live),
    });
    put(&db, "sensor", "Starting...")?;
    put(&db, "fileSensor", "Starting...")?;
    put(&db, "started", &now().to_string())?;
    os::start(bus.clone());
    #[cfg(windows)]
    npcap::start(bus.clone());
    let mut engine = engine::Engine::with_live(live);
    let mut tick = 0;
    let mut last = Instant::now();
    let mut last_error = String::new();
    loop {
        let mut batch: Vec<(i64, Event)> = rx.try_iter().take(50_000).collect();
        let mut file_seen: HashSet<(i64, u32, String, u8)> = HashSet::new();
        for (ts, pid, fpath, op) in file_rx.try_iter().take(8_000) {
            if file_seen.insert((ts, pid, fpath.clone(), op)) {
                batch.push((ts, Event::File(pid, fpath, op)));
            }
        }
        let empty = batch.is_empty();
        let advance = tick == 0 || last.elapsed() >= Duration::from_secs(1);
        if advance {
            last = Instant::now();
            if tick == 0 {
                engine.invalidate();
            } else if tick % 86400 == 0 {
                engine.invalidate();
                if get(&db, "online", "1") == "1" {
                    intel::update(bus.clone(), false);
                }
            }
            if tick == 5 || (matches!(tick, 45 | 120 | 300) && intel::needs_retry()) {
                if get(&db, "online", "1") == "1" {
                    intel::update(bus.clone(), false);
                }
            }
            if tick == 60 || (tick > 60 && tick % 21600 == 0) {
                if let Err(e) = store::prune(&db) {
                    issue(&db, &e.to_string())
                }
            }
            if tick > 0 && tick % 60 == 0 {
                store::checkpoint(&db);
            }
            if tick == 15
                || (matches!(tick, 45 | 120 | 300) && update::needs_retry())
                || (tick > 15 && tick % 21600 == 0)
            {
                if get(&db, "online", "1") == "1" {
                    let auto_apply = get(&db, "autoUpdate", "1") == "1";
                    let attempted = get(&db, "updateAttempted", "");
                    update::check(bus.clone(), auto_apply, attempted, false);
                }
            }
            tick += 1;
            let lost = bus.drops.swap(0, Ordering::Relaxed);
            if lost > 0 {
                issue(
                    &db,
                    &format!("Incomplete log · {lost} network events dropped"),
                );
            }
        }
        if let Err(e) = engine.step(&db, batch, advance) {
            engine.invalidate();
            let msg = e.to_string();
            if last_error != msg {
                issue(&db, &msg);
                last_error = msg
            }
            thread::sleep(Duration::from_millis(200));
        }
        if empty {
            thread::sleep(Duration::from_millis(25));
        }
    }
}
fn main() -> Result<()> {
    match std::env::args().nth(1).as_deref() {
        Some("--agent") => agent(),
        Some("--mcp") => mcp::run(),
        Some("--status") => {
            let v = pulso::call(json!({"cmd":"report","view":"status"}))?;
            println!(
                "{} applications · {} recent alerts",
                v["apps"].as_array().map_or(0, Vec::len),
                v["alerts"].as_array().map_or(0, Vec::len)
            );
            Ok(())
        }
        Some("--version") => {
            println!("Pulse {} ({})", pulso::VERSION, pulso::SHORT_COMMIT);
            Ok(())
        }
        _ => {
            println!("Pulse · --agent | --status | --mcp | --version");
            Ok(())
        }
    }
}

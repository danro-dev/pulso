use super::*;
use ferrisetw::{
    parser::{Parser, Pointer},
    provider::{kernel_providers::*, Provider},
    schema_locator::SchemaLocator,
    trace::*,
    EventRecord,
};
use std::os::windows::process::CommandExt;
use std::sync::RwLock;
use windows_sys::Win32::System::Services::*;

static NET_PIDS: std::sync::LazyLock<RwLock<HashMap<u32, i64>>> =
    std::sync::LazyLock::new(Default::default);

fn mark_net_pid(pid: u32) {
    let t = now();
    if let Ok(guard) = NET_PIDS.read() {
        if guard.get(&pid).is_some_and(|&prev| t - prev < 30) {
            return;
        }
    }
    if let Ok(mut guard) = NET_PIDS.write() {
        if guard.len() > 4096 {
            guard.retain(|_, prev| t - *prev <= 600);
        }
        guard.insert(pid, t);
    }
}

fn is_net_pid(pid: u32, ts: i64) -> bool {
    NET_PIDS
        .read()
        .ok()
        .and_then(|g| g.get(&pid).copied())
        .is_some_and(|prev| ts - prev <= 600)
}

fn network(rec: &EventRecord, loc: &SchemaLocator, tx: &Bus, proto: u8) {
    let op = rec.opcode();
    if !matches!(op, 10 | 11 | 12 | 15 | 26 | 27 | 28 | 31) {
        return;
    }
    let Ok(schema) = loc.event_schema(rec) else {
        return;
    };
    let p = Parser::create(rec, &schema);
    let (Ok(pid), Ok(s), Ok(d)) = (
        p.try_parse::<u32>("PID"),
        p.try_parse::<IpAddr>("saddr"),
        p.try_parse::<IpAddr>("daddr"),
    ) else {
        return;
    };
    let send = matches!(op, 10 | 12 | 26 | 28);
    let bytes = if matches!(op, 10 | 11 | 26 | 27) {
        p.try_parse::<u32>("size").unwrap_or(0)
    } else {
        0
    };
    let port = |key| p.try_parse::<u16>(key).unwrap_or(0).to_be();
    let (local, ip, src, dst) = if proto == 6 || send {
        (s, d, port("sport"), port("dport"))
    } else {
        (d, s, port("dport"), port("sport"))
    };
    if !ip.is_loopback() {
        mark_net_pid(pid);
        tx.send(Event::Net(Net {
            pid,
            ip,
            local,
            src,
            port: dst,
            proto,
            send,
            bytes,
            denied: 0,
            packet: vec![],
        }));
    }
}
pub fn start(bus: Bus) {
    let tx = bus.clone();
    let tcp = Provider::kernel(&TCP_IP_PROVIDER)
        .add_callback(move |e, s| network(e, s, &tx, 6))
        .build();
    let tx = bus.clone();
    let udp = Provider::by_guid("bf3a50c5-a9c9-4988-a005-2df0b7c80f80")
        .add_callback(move |e, s| network(e, s, &tx, 17))
        .build();
    let tx = bus.clone();
    let mut names: HashMap<usize, String> = HashMap::new();
    let mut last_files: HashMap<(u32, usize, u8), i64> = HashMap::new();
    let files = Provider::kernel(&FILE_IO_PROVIDER)
        .add_callback(move |record, locator| {
            let op = record.opcode();
            if !matches!(op, 0 | 32 | 35 | 36 | 64 | 66 | 67 | 68) {
                return;
            }
            let Ok(schema) = locator.event_schema(record) else {
                return;
            };
            let p = Parser::create(record, &schema);
            let ptr = |key| p.try_parse::<Pointer>(key).ok().map(|n| *n);
            let Some(obj) = ptr("FileObject") else { return };
            if op == 66 || op == 35 {
                names.remove(&obj);
                return;
            }
            if matches!(op, 0 | 32 | 36 | 64) {
                if let Ok(path) =
                    p.try_parse::<String>(if op == 64 { "OpenPath" } else { "FileName" })
                {
                    if names.len() > 100_000 {
                        names.clear();
                        tx.issue("Active file index reset".into());
                    }
                    names.insert(obj, path.trim_end_matches('\0').to_string());
                }
                if op != 64 {
                    return;
                }
            }
            let pid = record.process_id();
            if pid == std::process::id() {
                return;
            }
            let ts_sec = now();
            if !is_net_pid(pid, ts_sec) {
                return;
            }
            let Some(path) = names
                .get(&obj)
                .or_else(|| ptr("FileKey").and_then(|f| names.get(&f)))
                .cloned()
            else {
                return;
            };
            let low = path.to_ascii_lowercase();
            if low.contains(r"\programdata\pulso\")
                || low.starts_with(r"\device\namedpipe\")
                || low.starts_with(r"\device\afd")
                || low.starts_with(r"\device\condrv")
                || low.starts_with(r"\device\mup\")
                || low.contains(r"\windows\")
                || low.contains(r"\programdata\microsoft\windows defender\")
                || low.contains(r"\$mft")
                || low.contains(r"\$logfile")
                || low.contains(r"\$extend")
                || (low.contains(r"\appdata\local\temp\") && !low.contains("pulso-sensor-probe.txt"))
                || low.contains(r"\appdata\local\microsoft\windows\")
                || low.contains(r"\appdata\local\packages\")
                || low.contains(r"\appdata\roaming\microsoft\")
                || low.contains(r"\program files\windowsapps\")
                || low.contains(r"\system volume information\")
                || low.contains(r"\prefetch\")
                || low.contains(r"\winsxs\")
                || low.contains(r"\assembly\")
                || low.contains(r"\cache\")
                || low.contains(r"\code cache\")
                || low.contains(r"\gpucache\")
                || low.contains(r"\crashpad\")
                || low.contains(r"\indexeddb\")
                || low.contains(r"\local storage\")
                || low.contains(r"\session storage\")
                || low.contains(r"\.git\objects\")
                || low.contains(r"\node_modules\")
                || low.contains(r"\target\")
                || low.ends_with(".tmp")
                || low.ends_with(".etl")
                || low.ends_with(".db-wal")
                || low.ends_with(".db-shm")
                || low.ends_with(".ldb")
                || low.ends_with(".sst")
                || low.ends_with("ntuser.dat")
                || low.ends_with("usrclass.dat")
            {
                return;
            }
            let op_code = match op {
                64 => 0,
                67 => 1,
                _ => 2,
            };
            if last_files.len() > 4096 {
                last_files.clear();
            }
            if last_files
                .get(&(pid, obj, op_code))
                .is_some_and(|&prev| ts_sec - prev < 60)
            {
                return;
            }
            last_files.insert((pid, obj, op_code), ts_sec);
            tx.send_file(pid, path, op_code);
        })
        .build();
    std::thread::spawn(move || {
        let _ = stop_trace_by_name("Pulso.Network.Files");
        let trace = KernelTrace::new()
            .named("Pulso.Network.Files".into())
            .enable(tcp)
            .enable(udp)
            .enable(files)
            .enable(Provider::kernel(&FILE_INIT_IO_PROVIDER).build())
            .enable(Provider::kernel(&DISK_FILE_IO_PROVIDER).build())
            .start_and_process();
        match trace {
            Ok(handle) => {
                bus.send(Event::Status("sensor", "ETW · TCP & UDP".into()));
                bus.send(Event::Status("fileSensor", "ETW FileIo".into()));
                let _keep_alive = handle;
                loop {
                    std::thread::park();
                }
            }
            Err(e) => bus.issue(format!("No se pudo iniciar ETW: {e:?}")),
        }
    });
}
static SERVICES: std::sync::LazyLock<RwLock<HashMap<u32, String>>> =
    std::sync::LazyLock::new(Default::default);
pub fn service(pid: u32) -> String {
    SERVICES
        .read()
        .unwrap()
        .get(&pid)
        .cloned()
        .unwrap_or_default()
}
fn refresh_services() {
    unsafe {
        let h = OpenSCManagerW(
            std::ptr::null(),
            std::ptr::null(),
            SC_MANAGER_ENUMERATE_SERVICE,
        );
        if h.is_null() {
            return;
        }
        let mut buf = vec![0u64; 32768];
        let (mut count, mut needed, mut resume) = (0, 0, 0);
        let mut ok = EnumServicesStatusExW(
            h,
            SC_ENUM_PROCESS_INFO,
            SERVICE_WIN32,
            SERVICE_ACTIVE,
            buf.as_mut_ptr().cast(),
            262144,
            &mut needed,
            &mut count,
            &mut resume,
            std::ptr::null(),
        );
        if ok == 0 && needed > 0 && needed <= 2 * 1024 * 1024 {
            let cap = (needed as usize).div_ceil(8);
            buf.resize(cap, 0);
            count = 0;
            resume = 0;
            ok = EnumServicesStatusExW(
                h,
                SC_ENUM_PROCESS_INFO,
                SERVICE_WIN32,
                SERVICE_ACTIVE,
                buf.as_mut_ptr().cast(),
                (cap * 8) as u32,
                &mut needed,
                &mut count,
                &mut resume,
                std::ptr::null(),
            );
        }
        CloseServiceHandle(h);
        if ok == 0 {
            return;
        }
        let mut result: HashMap<u32, String> = HashMap::new();
        for row in std::slice::from_raw_parts(
            buf.as_ptr().cast::<ENUM_SERVICE_STATUS_PROCESSW>(),
            count as usize,
        ) {
            let ptr = row.lpServiceName;
            if ptr.is_null() {
                continue;
            }
            let mut len = 0;
            while *ptr.add(len) != 0 {
                len += 1
            }
            let s = String::from_utf16_lossy(std::slice::from_raw_parts(ptr, len));
            let name = result
                .entry(row.ServiceStatusProcess.dwProcessId)
                .or_default();
            if !name.is_empty() {
                name.push_str(", ")
            }
            name.push_str(&s);
        }
        *SERVICES.write().unwrap() = result;
    }
}
pub fn sync(_sys: &sysinfo::System, rules: &Rules, old: &mut Runtime) -> Result<()> {
    if old.version != now() / 15 {
        refresh_services();
        old.version = now() / 15;
    }
    super::npcap::configure(rules)
}
pub fn firewall(path: &str, block: bool) -> Result<String> {
    use sha2::{Digest, Sha256};
    ensure!(
        Path::new(path).is_absolute() && !path.contains(['*', '?', '"', '\n', '\r']),
        "Ruta no válida"
    );
    let name = format!(
        "name=Pulso-{}",
        hex::encode(Sha256::digest(path.as_bytes()))
    );
    let program = format!("program={path}");
    let run = |args: &[&str]| {
        std::process::Command::new(r"C:\Windows\System32\netsh.exe")
            .creation_flags(0x08000000)
            .args(["advfirewall", "firewall"])
            .args(args)
            .output()
    };
    if block {
        for dir in ["dir=out", "dir=in"] {
            if run(&["show", "rule", &name, dir])?.status.success() {
                continue;
            }
            let status = run(&[
                "add",
                "rule",
                &name,
                dir,
                "action=block",
                &program,
                "profile=any",
                "enable=yes",
            ])?;
            ensure!(
                status.status.success(),
                "Cuarentena parcial · error del firewall ({dir})"
            );
        }
        Ok("Reglas de entrada y salida aplicadas al ejecutable".into())
    } else {
        let out = run(&["delete", "rule", &name, &program])?;
        ensure!(
            out.status.success() || !run(&["show", "rule", &name])?.status.success(),
            "Error al retirar la regla"
        );
        Ok("Acceso restaurado".into())
    }
}

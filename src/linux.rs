use super::*;
use std::{
    os::raw::{c_int, c_void},
    sync::atomic::AtomicBool,
};
use sysinfo::System;
#[repr(C)]
struct Record {
    pid: u32,
    size: u32,
    iface: u32,
    local_port: u16,
    peer_port: u16,
    proto: u8,
    send: u8,
    denied: u8,
    ipv6: u8,
    local: [u8; 16],
    peer: [u8; 16],
    cap: u32,
}
static READY: AtomicBool = AtomicBool::new(false);
unsafe extern "C" {
    fn pulso_start(
        buf: *const u8,
        n: usize,
        cb: unsafe extern "C" fn(*mut c_void, *mut c_void, usize) -> c_int,
        ctx: *mut c_void,
    ) -> c_int;
    fn pulso_poll() -> c_int;
    fn pulso_lost() -> u64;
    fn pulso_policy(pid: u32, flags: u32) -> c_int;
    fn pulso_danger(prefix: u32, addr: *const u8, remove: c_int) -> c_int;
    fn pulso_allow(pid: u32, addr: *const u8, seconds: u32) -> c_int;
}
unsafe extern "C" fn on_net(ctx: *mut c_void, data: *mut c_void, n: usize) -> c_int {
    let header = std::mem::size_of::<Record>();
    if n < header {
        return 0;
    }
    let e = unsafe { std::ptr::read_unaligned(data.cast::<Record>()) };
    let tx = unsafe { &*(ctx as *const Bus) };
    let addr = |ip: [u8; 16]| {
        if e.ipv6 == 1 {
            IpAddr::from(ip)
        } else {
            IpAddr::from([ip[0], ip[1], ip[2], ip[3]])
        }
    };
    let packet = if e.cap > 0 && e.cap as usize <= n - header {
        unsafe {
            std::slice::from_raw_parts((data as *const u8).add(header), e.cap as usize).to_vec()
        }
    } else {
        vec![]
    };
    tx.send(Event::Net(Net {
        pid: e.pid,
        bytes: e.size,
        local: addr(e.local),
        ip: addr(e.peer),
        src: e.local_port,
        port: e.peer_port,
        proto: e.proto,
        send: e.send == 1,
        denied: e.denied,
        packet,
    }));
    0
}
pub fn start(bus: Bus) {
    let b = bus.clone();
    std::thread::spawn(move || {
        if let Err(e) = files(b.clone()) {
            b.issue(format!("fanotify: {e}"));
        }
    });
    std::thread::spawn(move || {
        let obj = include_bytes!(concat!(env!("OUT_DIR"), "/network.o"));
        let rc = unsafe {
            pulso_start(
                obj.as_ptr(),
                obj.len(),
                on_net,
                (&bus as *const Bus).cast_mut().cast(),
            )
        };
        if rc != 0 {
            bus.issue(format!(
                "eBPF sin acceso ({rc}). Se requieren cgroup v2 y permisos del servicio."
            ));
            return;
        }
        READY.store(true, Ordering::Release);
        bus.send(Event::Status("sensor", "eBPF activo".into()));
        let mut prev = 0;
        loop {
            let rc = unsafe { pulso_poll() };
            if rc < 0 && rc != -libc::EINTR {
                bus.issue(format!("eBPF interrumpido ({rc})"));
                break;
            }
            let lost = unsafe { pulso_lost() };
            if lost > prev {
                bus.drops.fetch_add(lost - prev, Ordering::Relaxed);
                prev = lost
            }
        }
        READY.store(false, Ordering::Release);
    });
}
pub fn sync(system: &System, rules: &Rules, old: &mut Runtime) -> Result<()> {
    ensure!(READY.load(Ordering::Acquire), "eBPF no disponible");
    let mut active = HashMap::new();
    for (pid, proc) in system.processes() {
        let Some(exe) = proc.exe() else { continue };
        let Some(flags) = rules.flags.get(exe.to_string_lossy().as_ref()) else {
            continue;
        };
        let pid = pid.as_u32();
        if old.pids.get(&pid) != Some(flags) {
            ensure!(
                unsafe { pulso_policy(pid, *flags) } == 0,
                "No se pudo aplicar la política"
            );
        }
        active.insert(pid, *flags);
        for (path, ip, until) in &rules.exceptions {
            if path == &exe.to_string_lossy() && *until > now() {
                ensure!(
                    unsafe {
                        pulso_allow(pid, v6(*ip).as_ptr(), (*until - now()).clamp(0, 900) as u32)
                    } == 0,
                    "No se pudo autorizar IP"
                );
            }
        }
    }
    for pid in old.pids.keys() {
        if !active.contains_key(pid) {
            unsafe { pulso_policy(*pid, 0) };
        }
    }
    old.pids = active;
    if old.version != rules.version {
        for net in &old.nets {
            set_net(net, true)?;
        }
        old.nets.clear();
        for net in &rules.nets {
            set_net(net, false)?;
            old.nets.push(*net)
        }
        old.version = rules.version;
    }
    Ok(())
}
fn v6(ip: IpAddr) -> [u8; 16] {
    match ip {
        IpAddr::V4(v) => v.to_ipv6_mapped().octets(),
        IpAddr::V6(v) => v.octets(),
    }
}
fn set_net(n: &ipnet::IpNet, remove: bool) -> Result<()> {
    let bits = n.prefix_len() as u32 + if n.addr().is_ipv4() { 96 } else { 0 };
    ensure!(
        unsafe { pulso_danger(bits, v6(n.network()).as_ptr(), remove as i32) } == 0,
        "No se pudo actualizar la lista eBPF"
    );
    Ok(())
}
pub fn firewall(_path: &str, _block: bool) -> Result<String> {
    ensure!(
        READY.load(Ordering::Acquire),
        "Cuarentena parcial · eBPF no disponible"
    );
    Ok("Política por PID · cobertura parcial hasta verificar los sockets".into())
}
pub fn service(pid: u32) -> String {
    fs::read_to_string(format!("/proc/{pid}/cgroup"))
        .unwrap_or_default()
        .split('/')
        .rev()
        .find(|s| s.trim().ends_with(".service"))
        .unwrap_or("")
        .trim()
        .into()
}
fn files(bus: Bus) -> Result<()> {
    use std::ffi::CString;
    use std::io::Read;
    use std::os::fd::{AsRawFd, FromRawFd};
    let fd = unsafe {
        libc::fanotify_init(
            libc::FAN_CLASS_NOTIF | libc::FAN_CLOEXEC | libc::FAN_NONBLOCK,
            (libc::O_RDONLY | libc::O_CLOEXEC | libc::O_LARGEFILE) as u32,
        )
    };
    ensure!(fd >= 0, "{}", std::io::Error::last_os_error());
    let mut file = unsafe { fs::File::from_raw_fd(fd) };
    let mut buf = vec![0u8; 65536];
    let mut marked = HashSet::new();
    let mut last = 0;
    loop {
        if now() - last >= 15 {
            last = now();
            let mut active = HashSet::new();
            for row in fs::read_to_string("/proc/self/mountinfo")?.lines() {
                let Some((head, tail)) = row.split_once(" - ") else {
                    continue;
                };
                let kind = tail.split_whitespace().next().unwrap_or_default();
                if matches!(
                    kind,
                    "proc"
                        | "sysfs"
                        | "cgroup2"
                        | "cgroup"
                        | "tracefs"
                        | "devpts"
                        | "devtmpfs"
                        | "mqueue"
                        | "debugfs"
                        | "bpf"
                        | "securityfs"
                        | "pstore"
                        | "configfs"
                        | "hugetlbfs"
                        | "autofs"
                        | "nsfs"
                        | "fusectl"
                ) {
                    continue;
                }
                let Some(mount) = head.split_whitespace().nth(4) else {
                    continue;
                };
                active.insert(mount.to_string());
                if !marked.insert(mount.to_string()) {
                    continue;
                }
                let path = CString::new(mount.replace("\\040", " "))?;
                let rc = unsafe {
                    libc::fanotify_mark(
                        file.as_raw_fd(),
                        libc::FAN_MARK_ADD | libc::FAN_MARK_FILESYSTEM,
                        libc::FAN_OPEN
                            | libc::FAN_ACCESS
                            | libc::FAN_MODIFY
                            | libc::FAN_CLOSE_WRITE,
                        libc::AT_FDCWD,
                        path.as_ptr(),
                    )
                };
                if rc < 0 {
                    bus.issue(format!(
                        "Sin vigilancia en {mount}: {}",
                        std::io::Error::last_os_error()
                    ));
                }
            }
            marked.retain(|k| active.contains(k));
            bus.send(Event::Status(
                "fileSensor",
                "fanotify · cobertura según los volúmenes".into(),
            ));
        }
        let n = match file.read(&mut buf) {
            Ok(n) => n,
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                std::thread::sleep(Duration::from_millis(40));
                continue;
            }
            Err(e) => return Err(e.into()),
        };
        let mut off = 0;
        while off + std::mem::size_of::<libc::fanotify_event_metadata>() <= n {
            let ev = unsafe {
                std::ptr::read_unaligned(
                    buf[off..].as_ptr().cast::<libc::fanotify_event_metadata>(),
                )
            };
            if ev.event_len == 0 {
                break;
            }
            off += ev.event_len as usize;
            if ev.mask & libc::FAN_Q_OVERFLOW != 0 {
                bus.issue("Registro de archivos incompleto · desbordamiento de fanotify".into());
            }
            if ev.fd < 0 {
                continue;
            }
            let f = unsafe { fs::File::from_raw_fd(ev.fd) };
            if ev.pid as u32 == std::process::id() {
                continue;
            }
            if let Ok(path) = fs::read_link(format!("/proc/self/fd/{}", f.as_raw_fd())) {
                let path = path.to_string_lossy();
                for (flag, op) in [
                    (libc::FAN_OPEN, 0),
                    (libc::FAN_ACCESS, 1),
                    (libc::FAN_MODIFY, 2),
                    (libc::FAN_CLOSE_WRITE, 3),
                ] {
                    if ev.mask & flag != 0 {
                        bus.send(Event::File(ev.pid as u32, path.to_string(), op));
                    }
                }
            }
        }
    }
}

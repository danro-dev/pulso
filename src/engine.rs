use super::*;
use network_interface::{NetworkInterface, NetworkInterfaceConfig};

#[derive(Default)]
pub struct Engine {
    system: System,
    adapter: Networks,
    rt: Runtime,
    rules: Rules,
    intel: intel::Intel,
    interfaces: HashMap<IpAddr, String>,
    routes: HashMap<String, String>,
    apps: HashMap<String, i64>,
    paths: HashMap<String, i64>,
    services: HashMap<u32, String>,
    recent: HashMap<i64, i64>,
    exceptions: HashSet<(i64, IpAddr)>,
    active: HashSet<i64>,
    armed: HashMap<i64, i64>,
    file_recent: HashMap<(i64, i64, u8), i64>,
    tunnels: Vec<String>,
    last_problem: String,
    watch: bool,
    initialized: bool,
    last_scan: i64,
    extended: i64,
}
pub fn can_isolate(path: &str) -> bool {
    let name = path
        .rsplit(['\\', '/'])
        .next()
        .unwrap_or("")
        .to_ascii_lowercase();
    Path::new(path).is_absolute()
        && !matches!(
            name.as_str(),
            "svchost.exe"
                | "system"
                | "systemd"
                | "lsass.exe"
                | "services.exe"
                | "wininit.exe"
                | "pulso-agent.exe"
                | "pulso-agent"
                | "pulso.exe"
                | "pulso"
                | "csrss.exe"
                | "smss.exe"
                | "winlogon.exe"
                | "registry"
                | ""
        )
}
fn local(ip: IpAddr) -> bool {
    match ip.to_canonical() {
        IpAddr::V4(a) => {
            a.is_private()
                || a.is_loopback()
                || a.is_link_local()
                || a.is_unspecified()
                || a.is_multicast()
                || a.is_broadcast()
        }
        IpAddr::V6(a) => {
            a.is_loopback()
                || a.is_unspecified()
                || a.is_unique_local()
                || a.is_unicast_link_local()
                || a.is_multicast()
        }
    }
}
fn words(list: &str) -> Vec<String> {
    list.split([',', '\n'])
        .map(|s| s.trim().to_lowercase())
        .filter(|x| !x.is_empty())
        .collect()
}
pub fn is_tunnel_exe(exe: &str, custom: &[String]) -> bool {
    let x = exe.to_ascii_lowercase();
    custom.iter().any(|c| x == *c)
        || [
            "openvpn",
            "wireguard",
            "nordlynx",
            "tailscaled",
            "mullvad-daemon",
            "wg-quick",
            "protonvpnservice",
        ]
        .iter()
        .any(|k| x.contains(k))
}
fn is_vpn(name: &str, extra: &[String]) -> bool {
    let x = name.to_lowercase();
    [
        "proton",
        "surfshark",
        "windscribe",
        "openvpn",
        "wireguard",
        "wintun",
        "nordlynx",
        "tailscale",
        "vpn",
        "tap-windows",
    ]
    .iter()
    .any(|v| x.contains(v))
        || x.starts_with("tun")
        || x.starts_with("wg")
        || extra.iter().any(|e| x == *e)
}
#[derive(PartialEq, Eq, Hash)]
struct Key {
    ts: i64,
    id: i64,
    pid: u32,
    local: IpAddr,
    src: u16,
    ip: IpAddr,
    port: u16,
    proto: u8,
    route: String,
}
fn protocol(p: u8) -> String {
    match p {
        6 => "TCP".into(),
        17 => "UDP".into(),
        1 | 58 => "ICMP".into(),
        _ => p.to_string(),
    }
}
impl Engine {
    pub fn invalidate(&mut self) {
        self.paths.clear();
        self.apps.clear();
        self.initialized = false;
    }
    fn name(&self, pid: u32) -> String {
        self.system
            .process(Pid::from_u32(pid))
            .and_then(|p| p.exe())
            .map(|p| p.to_string_lossy().to_string())
            .unwrap_or_else(|| "Sin atribuir".into())
    }
    fn id(&mut self, db: &Connection, name: &str) -> Result<i64> {
        if let Some(id) = self.apps.get(name) {
            return Ok(*id);
        }
        let id = store::register(db, name)?;
        self.apps.insert(name.to_string(), id);
        Ok(id)
    }
    fn refresh(&mut self, db: &Connection) -> Result<()> {
        self.recent.clear();
        self.watch = get(db, "files", "1") == "1";
        self.intel.load(db);
        self.rules.nets = self.intel.risks.keys().copied().collect();
        self.rules.version += 1;
        self.tunnels = words(&get(db, "tunnels", ""));
        self.active.clear();
        self.rules.flags.clear();
        self.exceptions.clear();
        self.rules.exceptions.clear();
        for r in rows(db,"SELECT a.path,e.app,e.ip,e.until FROM exceptions e JOIN apps a ON e.app=a.id WHERE e.until>?",[now()])?{
 if let Ok(ip)=r["ip"].as_str().unwrap_or("").parse::<IpAddr>(){
 self.exceptions.insert((r["app"].as_i64().unwrap(),ip));
 self.rules.exceptions.push((r["path"].as_str().unwrap().to_string(),ip,r["until"].as_i64().unwrap()));
 }
 }
        for r in rows(
            db,
            "SELECT id,path,mode,blocked FROM apps WHERE mode>0 OR blocked=1",
            [],
        )? {
            let id = r["id"].as_i64().unwrap();
            let path = r["path"].as_str().unwrap().to_string();
            let mut flags = 0;
            if r["blocked"] == 1 {
                self.active.insert(id);
                flags |= 1;
            }
            if r["mode"] == 2 || r["mode"] == 1 && self.armed.get(&id).is_some_and(|t| *t > now()) {
                flags |= 2;
            }
            if flags > 0 && Path::new(&path).is_absolute() {
                self.rules.flags.insert(path, flags);
            }
        }
        for (path, _, _) in &self.rules.exceptions {
            self.rules.flags.entry(path.clone()).or_insert(0);
        }
        put(db, "riskCount", &self.rules.nets.len().to_string())?;
        self.initialized = true;
        Ok(())
    }
    fn scan(&mut self, db: &Connection, advance: bool) -> Result<()> {
        let t = now();
        if self.last_scan != t {
            self.system.refresh_processes_specifics(
                ProcessesToUpdate::All,
                true,
                ProcessRefreshKind::nothing().with_exe(UpdateKind::Always),
            );
            self.last_scan = t;
        }
        if !self.initialized
            || self.rules.exceptions.iter().any(|(_, _, u)| *u <= t)
            || self.armed.values().any(|v| *v <= t)
        {
            self.armed.retain(|_, v| *v > t);
            self.refresh(db)?;
        }
        if advance {
            if t - self.extended >= 10 {
                self.extended = t;
                self.services.clear();
                self.recent.retain(|_, v| *v + 120 > t);
                let extra = words(&get(db, "vpn", ""));
                self.interfaces.clear();
                self.routes.clear();
                for dev in NetworkInterface::show().unwrap_or_default() {
                    let route = if is_vpn(&dev.name, &extra) {
                        "VPN"
                    } else if dev.internal {
                        "Local"
                    } else if ["veth", "br-", "virbr", "docker", "vEthernet"]
                        .iter()
                        .any(|s| dev.name.starts_with(s))
                    {
                        "Sin determinar"
                    } else {
                        "Directo"
                    };
                    for a in dev.addr {
                        self.interfaces
                            .insert(a.ip().to_canonical(), route.to_string());
                    }
                    self.routes.insert(dev.name, route.to_string());
                }
                put(db, "riskCount", &self.rules.nets.len().to_string())?;
            }
            self.adapter.refresh(true);
            for (name, d) in self.adapter.iter() {
                if d.received() + d.transmitted() == 0 {
                    continue;
                }
                let route = self
                    .routes
                    .get(name)
                    .map(String::as_str)
                    .unwrap_or("Sin determinar");
                db.execute(
                    "INSERT INTO adapters VALUES(?,?,?,?,?)",
                    params![
                        t,
                        name,
                        route,
                        i64::try_from(d.received())?,
                        i64::try_from(d.transmitted())?
                    ],
                )?;
            }
        }
        match os::sync(&self.system, &self.rules, &mut self.rt) {
            Err(e) if self.last_problem != e.to_string() => {
                self.last_problem = e.to_string();
                issue(db, &self.last_problem)
            }
            Ok(()) => self.last_problem.clear(),
            _ => (),
        }
        Ok(())
    }
    fn route(&self, path: &str, n: &Net) -> String {
        let exe = path.rsplit(['\\', '/']).next().unwrap_or("").to_lowercase();
        if is_tunnel_exe(&exe, &self.tunnels) {
            return "Túnel".into();
        }
        if local(n.ip) {
            return "Local".into();
        }
        self.interfaces
            .get(&n.local)
            .cloned()
            .unwrap_or_else(|| "Sin determinar".into())
    }
    fn service(&mut self, pid: u32) -> String {
        self.services
            .entry(pid)
            .or_insert_with(|| os::service(pid))
            .clone()
    }
    fn risk(&mut self, db: &Connection, n: &Net, id: i64, path: &str, route: &str) -> Result<()> {
        if !n.send || self.active.contains(&id) || self.exceptions.contains(&(id, n.ip)) {
            return Ok(());
        }
        let Some(source) = self.intel.risk(n.ip).map(str::to_owned) else {
            return Ok(());
        };
        if self.recent.get(&id).is_some_and(|t| t + 10 > now()) {
            return Ok(());
        }
        self.recent.insert(id, now());
        self.armed.insert(id, now() + 300);
        let isolate =
            can_isolate(path) && route != "Túnel" && self.service(n.pid).split(", ").count() == 1;
        let outcome = if isolate {
            os::firewall(path, true)
        } else {
            Err(anyhow!("Proceso compartido, túnel o identidad desconocida"))
        };
        let action = match outcome {
            Ok(s) => s,
            Err(e) => format!("Cuarentena parcial · {e}"),
        };
        if isolate {
            self.active.insert(id);
            db.execute(
                "UPDATE apps SET blocked=1,reason=?,status=? WHERE id=?",
                params![n.ip.to_string(), action, id],
            )?;
        }
        db.execute("INSERT INTO alerts(ts,app,pid,service,ip,port,proto,route,source,bytes,action) VALUES(?,?,?,?,?,?,?,?,?,?,?)",params![now(),id,n.pid,self.service(n.pid),n.ip.to_string(),n.port,protocol(n.proto),route,source,if n.denied==0{n.bytes}else{0},action])?;
        if isolate { self.initialized = false; }
        Ok(())
    }
    pub fn step(&mut self, db: &Connection, batch: Vec<(i64, Event)>, advance: bool) -> Result<()> {
        if advance || !self.initialized {
            self.scan(db, advance)?;
        }
        if batch.is_empty() {
            return Ok(());
        }
        let tx = db.unchecked_transaction()?;
        let mut totals: HashMap<Key, (i64, i64)> = HashMap::new();
        let mut seen_files: HashSet<(i64, i64, u32, i64, u8)> = HashSet::new();
        let mut file_inserts: usize = 0;
        if self.file_recent.len() > 8192 {
            self.file_recent.clear();
        }
        for (ts, event) in batch {
            match event {
                Event::Refresh => self.initialized = false,
                Event::Issue(note) => issue(&tx, &note),
                Event::Status(key, v) => put(&tx, key, &v)?,
                Event::File(pid, file, op) => {
                    if !self.watch || pid == std::process::id() || file_inserts >= 150 {
                        continue;
                    }
                    let path = self.name(pid);
                    let id = self.id(&tx, &path)?;
                    let fid = if let Some(fid) = self.paths.get(&file) {
                        *fid
                    } else {
                        if self.paths.len() >= 65536 {
                            self.paths.clear();
                        }
                        tx.prepare_cached("INSERT OR IGNORE INTO paths(path) VALUES(?)")?
                            .execute([&file])?;
                        let fid: i64 = tx
                            .prepare_cached("SELECT id FROM paths WHERE path=?")?
                            .query_row([&file], |r| r.get(0))?;
                        self.paths.insert(file, fid);
                        fid
                    };
                    if self
                        .file_recent
                        .get(&(id, fid, op))
                        .is_some_and(|&prev| ts - prev < 30)
                    {
                        continue;
                    }
                    if seen_files.insert((ts, id, pid, fid, op)) {
                        self.file_recent.insert((id, fid, op), ts);
                        file_inserts += 1;
                        tx.prepare_cached("INSERT INTO files VALUES(?,?,?,?,?)")?
                            .execute(params![ts, id, pid, fid, op])?;
                    }
                }
                #[cfg(windows)]
                Event::Packet(p) => {
                    if let Some(id) = npcap::identified(&p) {
                        tx.prepare_cached("INSERT INTO captures VALUES(?,?,?,?)")?
                            .execute(params![ts, id, p.ip.to_string(), p.bytes])?;
                    }
                }
                Event::Net(mut n) => {
                    n.ip = n.ip.to_canonical();
                    n.local = n.local.to_canonical();
                    if n.ip.is_loopback() || n.ip.is_unspecified() || n.pid == std::process::id() {
                        continue;
                    }
                    let path = self.name(n.pid);
                    let id = self.id(&tx, &path)?;
                    let route = self.route(&path, &n);
                    self.risk(&tx, &n, id, &path, &route)?;
                    if n.denied != 0 {
                        continue;
                    }
                    #[cfg(windows)]
                    npcap::observe(
                        &n,
                        id,
                        self.rules.flags.get(&path).is_some_and(|f| f & 2 != 0)
                            && route != "Túnel"
                            && can_isolate(&path),
                    );
                    if !n.packet.is_empty()
                        && route != "Túnel"
                        && self.rules.flags.get(&path).is_some_and(|f| f & 2 != 0)
                        && can_isolate(&path)
                    {
                        tx.prepare_cached("INSERT INTO captures VALUES(?,?,?,?)")?
                            .execute(params![ts, id, n.ip.to_string(), n.packet])?;
                    }
                    let key = Key {
                        ts,
                        id,
                        pid: n.pid,
                        ip: n.ip,
                        local: n.local,
                        src: n.src,
                        port: n.port,
                        proto: n.proto,
                        route,
                    };
                    let entry = totals.entry(key).or_default();
                    if n.send {
                        entry.1 += i64::from(n.bytes)
                    } else {
                        entry.0 += i64::from(n.bytes)
                    }
                }
            }
        }
        for (k, (rx, up)) in totals {
            let country = self.intel.country(k.ip).unwrap_or_default();
            tx.prepare_cached("INSERT INTO flows VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)")?
                .execute(params![
                    k.ts,
                    k.id,
                    k.pid,
                    self.service(k.pid),
                    k.local.to_string(),
                    k.src,
                    k.ip.to_string(),
                    k.port,
                    protocol(k.proto),
                    k.route,
                    country,
                    rx,
                    up
                ])?;
            let date = chrono::DateTime::from_timestamp(k.ts, 0)
                .unwrap_or_default()
                .with_timezone(&Local)
                .date_naive()
                .to_string();
            tx.prepare_cached("INSERT INTO daily VALUES(?,?,?,?,?) ON CONFLICT(day,app,route) DO UPDATE SET rx=rx+excluded.rx,tx=tx+excluded.tx")?.execute(params![date,k.id,k.route,rx,up])?;
            if !country.is_empty() && matches!(k.route.as_str(), "Directo" | "VPN" | "Sin determinar") {
                tx.prepare_cached("INSERT INTO daily_country VALUES(?,?,?,?,?) ON CONFLICT(day,app,country) DO UPDATE SET rx=rx+excluded.rx,tx=tx+excluded.tx")?
                    .execute(params![date, k.id, country, rx, up])?;
            }
        }
        tx.commit()?;
        Ok(())
    }
}

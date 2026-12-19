use super::*;
use chrono::{Datelike, Months};
use ipnet::IpNet;
use std::sync::atomic::AtomicBool;
static FETCHING: AtomicBool = AtomicBool::new(false);
static NEEDS_RETRY: AtomicBool = AtomicBool::new(false);

pub fn needs_retry() -> bool {
    NEEDS_RETRY.load(Ordering::Relaxed)
}
pub fn parse(input: &str) -> Result<IpNet> {
    let n: IpNet = if let Ok(addr) = input.parse::<IpAddr>() {
        addr.into()
    } else {
        input
            .parse()
            .map_err(|_| anyhow!("IP o rango inválido: {input}"))?
    };
    ensure!(
        n.prefix_len() >= if n.addr().is_ipv4() { 8 } else { 16 },
        "El rango es demasiado amplio"
    );
    Ok(n.trunc())
}
fn fetch(url: &str) -> Result<Vec<u8>> {
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(90)))
        .build()
        .into();
    let mut response = agent
        .get(url)
        .header("User-Agent", concat!("Pulso/", env!("CARGO_PKG_VERSION")))
        .call()?;
    Ok(response
        .body_mut()
        .with_config()
        .limit(32 * 1024 * 1024)
        .read_to_vec()?)
}
fn download_drop() -> Result<()> {
    let mut list = Vec::new();
    for v in ["v4", "v6"] {
        let bytes = fetch(&format!("https://www.spamhaus.org/drop/drop_{v}.json"))?;
        let mut count = 0;
        for line in std::str::from_utf8(&bytes)?
            .lines()
            .filter(|s| !s.trim().is_empty())
        {
            let row: Value = serde_json::from_str(line)?;
            if let Some(cidr) = row["cidr"].as_str() {
                let net = parse(cidr)?;
                ensure!(net.addr().is_ipv4() == (v == "v4"), "Entrada DROP inválida");
                count += 1;
            }
        }
        ensure!(count > 0, "Lista DROP vacía");
        list.extend(bytes);
        list.push(b'\n');
    }
    save("drop.json", &list)
}
fn save(name: &str, data: &[u8]) -> Result<()> {
    let file = pulso::home().join(name);
    let tmp = file.with_extension("new");
    fs::write(&tmp, data)?;
    fs::rename(tmp, file)?;
    Ok(())
}
fn download_geo() -> Result<()> {
    let today = Utc::now().date_naive();
    for month in [today, today.checked_sub_months(Months::new(1)).unwrap()] {
        let url = format!(
            "https://download.db-ip.com/free/dbip-country-lite-{}-{:02}.mmdb.gz",
            month.year(),
            month.month()
        );
        if let Ok(data) = fetch(&url) {
            let mut mmdb = vec![];
            flate2::read::GzDecoder::new(&data[..])
                .take(96 * 1024 * 1024)
                .read_to_end(&mut mmdb)?;
            maxminddb::Reader::from_source(&mmdb[..])?;
            return save("country.mmdb", &mmdb);
        }
    }
    Err(anyhow!("No se pudo descargar la base de países DB-IP"))
}
pub fn update(bus: Bus, force: bool) {
    if FETCHING.swap(true, Ordering::AcqRel) {
        return;
    }
    thread::spawn(move || {
        let mut had_error = false;
        for (name, interval, action) in [
            ("drop", 86400, download_drop as fn() -> Result<()>),
            ("geo", 86400 * 28, download_geo as fn() -> Result<()>),
        ] {
            let stamp = pulso::home().join(format!("{name}.checked"));
            if !force
                && fs::metadata(&stamp)
                    .and_then(|m| m.modified())
                    .ok()
                    .and_then(|s| s.elapsed().ok())
                    .is_some_and(|t| t.as_secs() < interval)
            {
                continue;
            }
            match action() {
                Ok(()) => {
                    let _ = fs::write(&stamp, b"");
                    bus.send(Event::Status(name, now().to_string()));
                    bus.send(Event::Refresh);
                }
                Err(e) => {
                    had_error = true;
                    bus.issue(format!("Actualización {name}: {e}"));
                }
            }
        }
        NEEDS_RETRY.store(had_error, Ordering::Relaxed);
        FETCHING.store(false, Ordering::Release);
    });
}
#[derive(Default)]
pub struct Intel {
    pub geo: Option<maxminddb::Reader<Vec<u8>>>,
    pub risks: HashMap<IpNet, String>,
    prefixes: Vec<u8>,
}
impl Intel {
    pub fn load(&mut self, db: &Connection) {
        self.geo = maxminddb::Reader::open_readfile(pulso::home().join("country.mmdb")).ok();
        self.risks.clear();
        if get(db, "protect", "1") == "1" {
            if let Ok(text) = fs::read_to_string(pulso::home().join("drop.json")) {
                for row in text
                    .lines()
                    .filter_map(|s| serde_json::from_str::<Value>(s).ok())
                {
                    if let Some(Ok(n)) = row["cidr"].as_str().map(parse) {
                        self.risks.insert(n, format!("Spamhaus DROP · {n}"));
                    }
                }
            }
            for n in get(db, "custom", "")
                .split_whitespace()
                .filter_map(|s| parse(s).ok())
            {
                self.risks.insert(n, format!("Lista personal · {n}"));
            }
        }
        self.prefixes = self.risks.keys().map(IpNet::prefix_len).collect();
        self.prefixes.sort_unstable();
        self.prefixes.dedup();
    }
    pub fn risk(&self, ip: IpAddr) -> Option<&str> {
        self.prefixes
            .iter()
            .rev()
            .filter_map(|n| IpNet::new(ip, *n).ok())
            .find_map(|n| self.risks.get(&n.trunc()).map(String::as_str))
    }
    pub fn country(&self, ip: IpAddr) -> Option<String> {
        let info = self
            .geo
            .as_ref()?
            .lookup(ip)
            .ok()?
            .decode::<maxminddb::geoip2::Country>()
            .ok()??;
        Some(info.country.iso_code?.to_string())
    }
}

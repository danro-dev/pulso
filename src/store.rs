use super::*;
use chrono::{Datelike, Local, Months};
use rusqlite::{params, types::ValueRef, Connection, Params};
pub const SCHEMA_VERSION: i64 = 2;

#[derive(Default)]
pub struct LiveMetrics {
    buckets: HashMap<i64, HashMap<i64, (i64, i64)>>,
    interfaces: HashMap<(String, String), (i64, i64)>,
}

impl LiveMetrics {
    pub fn record_flow(&mut self, ts: i64, app: i64, route: &str, rx: i64, tx: i64) {
        if !matches!(route, "Directo" | "VPN" | "Sin determinar") || (rx == 0 && tx == 0) {
            return;
        }
        let entry = self
            .buckets
            .entry(ts)
            .or_default()
            .entry(app)
            .or_default();
        entry.0 += rx;
        entry.1 += tx;
        if self.buckets.len() > 75 {
            let cutoff = ts - 70;
            self.buckets.retain(|&t, _| t >= cutoff);
        }
    }

    pub fn record_adapter(&mut self, name: &str, route: &str, rx: i64, tx: i64) {
        if rx == 0 && tx == 0 {
            return;
        }
        let entry = self
            .interfaces
            .entry((name.to_string(), route.to_string()))
            .or_default();
        entry.0 += rx;
        entry.1 += tx;
    }

    pub fn samples(&self, now_ts: i64, app_id: i64) -> Vec<Value> {
        let cutoff = now_ts - 60;
        let mut pts: Vec<(i64, i64, i64)> = self
            .buckets
            .iter()
            .filter(|(&t, _)| t >= cutoff)
            .filter_map(|(&t, by_app)| {
                let (rx, tx) = if app_id > 0 {
                    by_app.get(&app_id).copied().unwrap_or((0, 0))
                } else {
                    by_app
                        .values()
                        .fold((0_i64, 0_i64), |acc, &(r, tx)| (acc.0 + r, acc.1 + tx))
                };
                (rx > 0 || tx > 0).then_some((t, rx, tx))
            })
            .collect();
        pts.sort_unstable_by_key(|x| x.0);
        pts.into_iter()
            .map(|(ts, rx, tx)| json!({"ts": ts, "rx": rx, "tx": tx}))
            .collect()
    }

    pub fn interfaces(&self) -> Vec<Value> {
        let mut list: Vec<(&str, &str, i64, i64)> = self
            .interfaces
            .iter()
            .map(|((name, route), &(rx, tx))| (name.as_str(), route.as_str(), rx, tx))
            .collect();
        list.sort_unstable_by(|a, b| (b.2 + b.3).cmp(&(a.2 + a.3)));
        list.into_iter()
            .map(|(name, route, rx, tx)| json!({"name": name, "route": route, "rx": rx, "tx": tx}))
            .collect()
    }
}

pub fn open(path: &Path) -> Result<Connection> {
    let db = Connection::open(path)?;
    db.busy_timeout(Duration::from_secs(5))?;
    db.execute_batch("
    PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON;
    PRAGMA cache_size=-16000; PRAGMA temp_store=MEMORY; PRAGMA mmap_size=134217728;
    PRAGMA wal_autocheckpoint=1000;
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS apps(id INTEGER PRIMARY KEY,path TEXT UNIQUE NOT NULL,name TEXT NOT NULL,mode INTEGER NOT NULL DEFAULT 0,blocked INTEGER NOT NULL DEFAULT 0,reason TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS flows(ts INTEGER NOT NULL,app INTEGER NOT NULL,pid INTEGER,service TEXT,local TEXT,src INTEGER,ip TEXT NOT NULL,port INTEGER NOT NULL,proto TEXT NOT NULL,route TEXT NOT NULL,country TEXT NOT NULL DEFAULT '',rx INTEGER NOT NULL DEFAULT 0,tx INTEGER NOT NULL DEFAULT 0,hits INTEGER NOT NULL DEFAULT 1,PRIMARY KEY(app,ip,port,proto,route)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS ftime ON flows(ts);
    CREATE INDEX IF NOT EXISTS froute ON flows(route,ts);
    CREATE TABLE IF NOT EXISTS daily(day TEXT,app INTEGER,route TEXT,rx INTEGER,tx INTEGER,PRIMARY KEY(day,app,route)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS daily_app ON daily(app,day);
    CREATE TABLE IF NOT EXISTS daily_country(day TEXT,app INTEGER,country TEXT,rx INTEGER,tx INTEGER,PRIMARY KEY(day,app,country)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS daily_country_app ON daily_country(app,day);
    CREATE TABLE IF NOT EXISTS paths(id INTEGER PRIMARY KEY,path TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS files(ts INTEGER NOT NULL,app INTEGER NOT NULL,pid INTEGER,file INTEGER NOT NULL,op INTEGER NOT NULL,PRIMARY KEY(app,file)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS filetime ON files(ts);
    CREATE TABLE IF NOT EXISTS alerts(id INTEGER PRIMARY KEY AUTOINCREMENT,ts INTEGER,app INTEGER,pid INTEGER,service TEXT,ip TEXT,port INTEGER,proto TEXT,route TEXT,source TEXT,bytes INTEGER,action TEXT);
    CREATE TABLE IF NOT EXISTS captures(ts INTEGER,app INTEGER,ip TEXT,data BLOB);
    CREATE INDEX IF NOT EXISTS ctime ON captures(ts);
    CREATE TABLE IF NOT EXISTS exceptions(app INTEGER,ip TEXT,until INTEGER,PRIMARY KEY(app,ip));
    CREATE TABLE IF NOT EXISTS issues(ts INTEGER,note TEXT);
    ")?;
    let ver: i64 = db
        .query_row("PRAGMA user_version", [], |r| r.get(0))
        .unwrap_or(0);
    if ver == 0 {
        let _ = db.execute_batch(&format!("PRAGMA user_version = {SCHEMA_VERSION};"));
    }
    Ok(db)
}
pub fn open_readonly(path: &Path) -> Result<Connection> {
    let flags = rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY | rusqlite::OpenFlags::SQLITE_OPEN_NO_MUTEX;
    let db = Connection::open_with_flags(path, flags)?;
    db.busy_timeout(Duration::from_secs(2))?;
    db.execute_batch("PRAGMA query_only=ON; PRAGMA cache_size=-16000; PRAGMA temp_store=MEMORY;")?;
    Ok(db)
}
pub fn get(db: &Connection, key: &str, default: &str) -> String {
    db.query_row("SELECT value FROM settings WHERE key=?", [key], |r| {
        r.get(0)
    })
    .unwrap_or_else(|_| default.to_string())
}
pub fn put(db: &Connection, key: &str, val: &str) -> Result<()> {
    db.execute("INSERT OR REPLACE INTO settings VALUES(?,?)", [key, val])?;
    Ok(())
}
pub fn rows(db: &Connection, sql: &str, args: impl Params) -> Result<Vec<Value>> {
    let mut stmt = db.prepare_cached(sql)?;
    let names: Vec<String> = stmt.column_names().into_iter().map(str::to_owned).collect();
    let results = stmt
        .query_map(args, |r| {
            let mut o = serde_json::Map::new();
            for (i, k) in names.iter().enumerate() {
                let v = match r.get_ref(i)? {
                    ValueRef::Text(t) => json!(String::from_utf8_lossy(t)),
                    ValueRef::Integer(x) => json!(x),
                    ValueRef::Real(x) => json!(x),
                    _ => Value::Null,
                };
                o.insert(k.clone(), v);
            }
            Ok(Value::Object(o))
        })?
        .collect::<rusqlite::Result<_>>()?;
    Ok(results)
}
pub fn register(db: &Connection, path: &str) -> Result<i64> {
    let name = path.rsplit(['/', '\\']).next().unwrap_or(path);
    db.execute(
        "INSERT OR IGNORE INTO apps(path,name) VALUES(?,?)",
        params![path, name],
    )?;
    Ok(db.query_row("SELECT id FROM apps WHERE path=?", [path], |r| r.get(0))?)
}
pub fn rebuild_if_bloated(path: &Path) -> Result<bool> {
    if !path.exists() {
        return Ok(false);
    }
    let name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("history.db");
    let db_size = fs::metadata(path).map(|m| m.len()).unwrap_or(0);
    let wal_size = fs::metadata(path.with_file_name(format!("{name}-wal")))
        .map(|m| m.len())
        .unwrap_or(0);
    let mut needs_rebuild = db_size + wal_size > 32 * 1024 * 1024;

    if !needs_rebuild {
        let conn = Connection::open(path)?;
        let _ = conn.busy_timeout(Duration::from_secs(2));
        let ver: i64 = conn
            .query_row("PRAGMA user_version", [], |r| r.get(0))
            .unwrap_or(0);
        let flows_count: i64 = conn
            .query_row("SELECT count(*) FROM flows", [], |r| r.get(0))
            .unwrap_or(0);
        let files_count: i64 = conn
            .query_row("SELECT count(*) FROM files", [], |r| r.get(0))
            .unwrap_or(0);
        needs_rebuild = ver < SCHEMA_VERSION || flows_count > 30_000 || files_count > 10_000;
    }

    if !needs_rebuild {
        return Ok(false);
    }

    let clean = path.with_file_name(format!("{name}.clean"));
    for suffix in ["", "-wal", "-shm"] {
        let _ = fs::remove_file(path.with_file_name(format!("{name}.clean{suffix}")));
    }

    {
        let clean_db = open(&clean)?;
        clean_db.execute_batch("PRAGMA synchronous=OFF;")?;
        clean_db.execute("ATTACH DATABASE ? AS old", [path.to_string_lossy().as_ref()])?;
        let cutoff_flows = now() - 7 * 86400;
        let tx = clean_db.unchecked_transaction()?;
        let _ = tx.execute(
            "INSERT OR IGNORE INTO main.settings SELECT key,value FROM old.settings",
            [],
        );
        let _ = tx.execute(
            "INSERT OR IGNORE INTO main.apps SELECT id,path,name,mode,blocked,reason,status FROM old.apps",
            [],
        );
        let _ = tx.execute(
            "INSERT OR IGNORE INTO main.daily SELECT day,app,route,rx,tx FROM old.daily",
            [],
        );
        let _ = tx.execute(
            "INSERT OR IGNORE INTO main.daily_country SELECT day,app,country,rx,tx FROM old.daily_country",
            [],
        );
        let _ = tx.execute(
            "INSERT OR IGNORE INTO main.flows(ts,app,pid,service,local,src,ip,port,proto,route,country,rx,tx,hits)
             SELECT ts,app,pid,service,local,src,ip,port,proto,route,coalesce(country,''),coalesce(rx,0),coalesce(tx,0),1
             FROM old.flows WHERE ts>=? ORDER BY ts DESC LIMIT 2000",
            [cutoff_flows],
        );
        let _ = tx.execute(
            "INSERT OR IGNORE INTO main.alerts SELECT id,ts,app,pid,service,ip,port,proto,route,source,bytes,action FROM old.alerts",
            [],
        );
        let _ = tx.execute(
            "INSERT OR IGNORE INTO main.exceptions SELECT app,ip,until FROM old.exceptions",
            [],
        );
        let _ = tx.execute(
            "INSERT INTO main.issues SELECT ts,note FROM old.issues ORDER BY rowid DESC LIMIT 50",
            [],
        );
        let _ = tx.execute(
            "INSERT INTO main.captures SELECT ts,app,ip,data FROM old.captures ORDER BY rowid DESC LIMIT 50",
            [],
        );
        let has_dc: i64 = tx
            .query_row("SELECT count(*) FROM main.daily_country", [], |r| r.get(0))
            .unwrap_or(0);
        if has_dc == 0 {
            let _ = tx.execute(
                "INSERT OR IGNORE INTO main.daily_country SELECT date(ts,'unixepoch','localtime'),app,country,sum(rx),sum(tx) FROM main.flows WHERE country!='' AND route IN ('Directo','VPN','Sin determinar') GROUP BY 1,2,3",
                [],
            );
        }
        tx.commit()?;
        clean_db.execute_batch("DETACH DATABASE old; PRAGMA wal_checkpoint(TRUNCATE);")?;
    }

    for suffix in ["-wal", "-shm"] {
        let _ = fs::remove_file(path.with_file_name(format!("{name}{suffix}")));
        let _ = fs::remove_file(path.with_file_name(format!("{name}.clean{suffix}")));
    }
    if fs::remove_file(path).is_err() {
        let old_backup = path.with_file_name(format!("{name}.old"));
        let _ = fs::remove_file(&old_backup);
        let _ = fs::rename(path, &old_backup);
        let _ = fs::remove_file(&old_backup);
    }
    fs::rename(&clean, path)?;
    Ok(true)
}
pub fn checkpoint(db: &Connection) {
    let _ = db.execute_batch("PRAGMA wal_checkpoint(PASSIVE);");
}
pub fn prune(db: &Connection) -> Result<()> {
    let years = get(db, "years", "2")
        .parse::<u32>()
        .unwrap_or(2)
        .clamp(1, 100);
    let first = Local::now()
        .date_naive()
        .checked_sub_months(Months::new(12 * years))
        .unwrap();
    let cutoff = first
        .and_hms_opt(0, 0, 0)
        .unwrap()
        .and_local_timezone(Local)
        .earliest()
        .ok_or_else(|| anyhow!("Invalid local time"))?
        .timestamp();
    let t = now();
    let flow_cutoff = t - 30 * 86400;
    let file_cutoff = t - 7 * 86400;
    let tx = db.unchecked_transaction()?;
    for table in ["alerts", "issues", "captures"] {
        tx.execute(&format!("DELETE FROM {table} WHERE ts<?"), [cutoff])?;
    }
    tx.execute(
        "DELETE FROM issues WHERE rowid NOT IN (SELECT rowid FROM issues ORDER BY rowid DESC LIMIT 50)",
        [],
    )?;
    tx.execute(
        "DELETE FROM captures WHERE rowid NOT IN (SELECT rowid FROM captures ORDER BY rowid DESC LIMIT 200)",
        [],
    )?;
    tx.execute("DELETE FROM flows WHERE ts<?", [flow_cutoff])?;
    if let Ok(cut) = tx.query_row::<i64, _, _>(
        "SELECT ts FROM flows ORDER BY ts DESC LIMIT 1 OFFSET 15000",
        [],
        |r| r.get(0),
    ) {
        tx.execute("DELETE FROM flows WHERE ts<?", [cut])?;
    }
    tx.execute("DELETE FROM files WHERE ts<?", [file_cutoff])?;
    if let Ok(cut) = tx.query_row::<i64, _, _>(
        "SELECT ts FROM files ORDER BY ts DESC LIMIT 1 OFFSET 5000",
        [],
        |r| r.get(0),
    ) {
        tx.execute("DELETE FROM files WHERE ts<?", [cut])?;
    }
    tx.execute("DELETE FROM paths WHERE id NOT IN (SELECT file FROM files)", [])?;
    tx.execute("DELETE FROM daily WHERE day<?", [first.to_string()])?;
    tx.execute("DELETE FROM daily_country WHERE day<?", [first.to_string()])?;
    tx.execute("DELETE FROM exceptions WHERE until<=?", [t])?;
    tx.commit()?;
    let _ = db.execute_batch("PRAGMA wal_checkpoint(TRUNCATE);");
    Ok(())
}
pub fn report(db: &Connection, req: &Value) -> Result<Value> {
    report_with_live(db, req, None)
}
pub fn report_with_live(db: &Connection, req: &Value, live: Option<&LiveMetrics>) -> Result<Value> {
    let id = req["app"].as_i64().unwrap_or(0);
    let today = Local::now().date_naive();
    let d = match req["period"].as_str() {
        Some("week") => today - chrono::Days::new(6),
        Some("month") => today.with_day(1).unwrap(),
        Some("year") => today.with_ordinal(1).unwrap(),
        Some("all") => chrono::NaiveDate::from_ymd_opt(1970, 1, 1).unwrap(),
        _ => today,
    };
    let start = d.to_string();
    let day = d
        .and_hms_opt(0, 0, 0)
        .unwrap()
        .and_local_timezone(Local)
        .earliest()
        .map(|t| t.timestamp())
        .unwrap_or_default();
    let view = req["view"].as_str().unwrap_or("");
    let issues = rows(db, "SELECT * FROM issues ORDER BY rowid DESC LIMIT 8", [])?;
    let settings = rows(db, "SELECT * FROM settings", [])?;
    let blocked_count: i64 = db
        .query_row("SELECT count(*) FROM apps WHERE blocked=1", [], |r| r.get(0))
        .unwrap_or(0);
    let mut result = json!({
        "apps": [],
        "routes": [],
        "months": [],
        "samples": [],
        "interfaces": [],
        "alerts": [],
        "settings": settings,
        "issues": issues,
        "blocked_count": blocked_count,
        "now": now()
    });
    if view == "settings" {
        return Ok(result);
    }
    if view == "status" {
        result["apps"] = json!(rows(db, "SELECT id,blocked FROM apps", [])?);
        result["alerts"] = json!(rows(db, "SELECT id FROM alerts ORDER BY id DESC LIMIT 100", [])?);
        return Ok(result);
    }
    let offset = req["offset"].as_i64().unwrap_or(0).max(0);
    let full = view.is_empty() || !matches!(view, "home" | "apps" | "map" | "analysis" | "history" | "alerts" | "files");
    if full || matches!(view, "home" | "apps" | "alerts") {
        result["apps"] = json!(rows(db,"SELECT a.*,coalesce(sum(d.rx),0) rx,coalesce(sum(d.tx),0) tx,group_concat(DISTINCT d.route) routes FROM apps a LEFT JOIN daily d ON a.id=d.app AND d.day>=?1 GROUP BY a.id HAVING rx+tx>0 OR a.blocked OR a.mode OR a.id=?2 ORDER BY a.blocked DESC,coalesce(sum(d.rx+d.tx),0) DESC",params![start,id])?);
    } else if matches!(view, "map" | "analysis") {
        result["apps"] = json!(rows(db, "SELECT id,name,path,blocked FROM apps", [])?);
    }
    if full || view == "home" {
        result["routes"] = json!(rows(db,"SELECT route,sum(rx) rx,sum(tx) tx FROM daily WHERE day>=?1 AND (?2=0 OR app=?2) GROUP BY route",params![start,id])?);
        result["interfaces"] = json!(live.map(LiveMetrics::interfaces).unwrap_or_default());
    }
    if full || view == "history" {
        result["months"] = json!(rows(db,"SELECT substr(day,1,7) month,sum(rx) rx,sum(tx) tx FROM daily WHERE (?1=0 OR app=?1) AND route IN ('Directo','VPN','Sin determinar') GROUP BY month ORDER BY month DESC",[id])?);
    }
    if full || view == "home" || (view == "apps" && id > 0) {
        result["samples"] = json!(live.map(|l| l.samples(now(), id)).unwrap_or_default());
    }
    if full || view == "alerts" {
        result["alerts"] = json!(rows(db,"SELECT e.*,a.name,a.path,a.blocked,a.status,x.until FROM alerts e JOIN apps a ON e.app=a.id LEFT JOIN exceptions x ON x.app=e.app AND x.ip=e.ip WHERE (?1=0 OR e.app=?1) ORDER BY e.id DESC LIMIT 100",[id])?);
    }
    if view == "map" || view == "home" || id > 0 {
        let mut countries = rows(db,"SELECT country,sum(rx) rx,sum(tx) tx FROM daily_country WHERE day>=?1 AND (?2=0 OR app=?2) GROUP BY country ORDER BY sum(tx+rx) DESC",params![start,id])?;
        if countries.is_empty() {
            countries = rows(db,"SELECT country,sum(rx) rx,sum(tx) tx FROM flows WHERE ts>=?1 AND (?2=0 OR app=?2) AND route IN ('Directo','VPN','Sin determinar') GROUP BY country ORDER BY sum(tx+rx) DESC",params![day,id])?;
        }
        result["countries"] = json!(countries);
    }
    if full || matches!(view, "apps" | "map") {
        let filter = req["filter"].as_str().unwrap_or("");
        let route = req["route"].as_str().unwrap_or("");
        let q = req["q"].as_str().unwrap_or("");
        let mut flows = rows(db,"SELECT f.*,a.name FROM flows f JOIN apps a ON a.id=f.app WHERE ts>=?1 AND (?2=0 OR app=?2) AND (?3='' OR country=?3) AND (?5='' OR f.route=?5) AND (?6='' OR instr(lower(f.ip),lower(?6))>0 OR instr(lower(a.name),lower(?6))>0 OR instr(lower(f.proto),lower(?6))>0 OR cast(f.port as text)=?6) ORDER BY f.ts DESC LIMIT 80 OFFSET ?4",params![day,id,filter,offset,route,q])?;
        for f in &mut flows {
            let port = f["port"].as_u64().unwrap_or(0) as u16;
            let proto = f["proto"].as_str().unwrap_or("");
            let (svc, _) = crate::inspect::service_for_port(proto, port);
            if let Some(m) = f.as_object_mut() {
                m.insert("service_label".into(), json!(svc));
            }
        }
        result["flows"] = json!(flows);
    }
    if view == "analysis" {
        result["analysis"] = crate::analytics::analyze(db, day, id)?;
    }
    if view == "files" || id > 0 {
        let path = req["path"].as_str().unwrap_or("");
        let op = req["op"].as_i64().unwrap_or(-1);
        result["files"]=json!(rows(db,"SELECT f.ts,f.pid,f.op,p.path,a.name,f.app FROM files f JOIN paths p ON p.id=f.file JOIN apps a ON a.id=f.app WHERE ts>=?1 AND (?2=0 OR app=?2) AND (?3='' OR instr(lower(p.path),lower(?3))>0) AND (?5=-1 OR f.op=?5) ORDER BY f.ts DESC LIMIT 80 OFFSET ?4",params![day,id,path,offset,op])?);
    }
    if id > 0 {
        let mut stmt = db.prepare_cached("SELECT ts,ip,length(data),substr(data,1,1500) FROM captures WHERE app=? ORDER BY rowid DESC LIMIT 32")?;
        let packets: Vec<Value> = stmt
            .query_map([id], |r| {
                Ok((
                    r.get::<_, i64>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, i64>(2)?,
                    r.get::<_, Vec<u8>>(3)?,
                ))
            })?
            .filter_map(Result::ok)
            .map(|(ts, ip, bytes, data)| {
                let info = crate::inspect::dissect(&data);
                let preview = hex::encode(&data[..data.len().min(96)]).to_ascii_uppercase();
                json!({
                    "ts": ts,
                    "ip": ip,
                    "bytes": bytes,
                    "preview": preview,
                    "l4": info.l4,
                    "flags": info.flags,
                    "l7": info.l7,
                    "host": info.host,
                    "summary": info.summary
                })
            })
            .collect();
        result["packets"] = json!(packets);
    }
    Ok(result)
}

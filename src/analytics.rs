use crate::{engine, inspect, store::rows};
use anyhow::Result;
use rusqlite::{params, Connection};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

pub fn analyze(db: &Connection, day: i64, app_id: i64) -> Result<Value> {
    let proto_rows = rows(
        db,
        "SELECT proto, coalesce(sum(rx),0) rx, coalesce(sum(tx),0) tx, count(*) flows
         FROM flows WHERE ts>=?1 AND (?2=0 OR app=?2)
         GROUP BY proto ORDER BY sum(rx+tx) DESC",
        params![day, app_id],
    )?;
    let total_bytes: i64 = proto_rows
        .iter()
        .map(|r| r["rx"].as_i64().unwrap_or(0) + r["tx"].as_i64().unwrap_or(0))
        .sum();
    let protocols: Vec<Value> = proto_rows
        .into_iter()
        .map(|mut r| {
            let tot = r["rx"].as_i64().unwrap_or(0) + r["tx"].as_i64().unwrap_or(0);
            let pct = if total_bytes > 0 {
                (tot as f64 * 1000.0 / total_bytes as f64).round() / 10.0
            } else {
                0.0
            };
            if let Some(m) = r.as_object_mut() {
                m.insert("total".into(), json!(tot));
                m.insert("share_pct".into(), json!(pct));
            }
            r
        })
        .collect();

    let port_rows = rows(
        db,
        "SELECT port, proto, coalesce(sum(rx),0) rx, coalesce(sum(tx),0) tx, count(*) flows
         FROM flows WHERE ts>=?1 AND (?2=0 OR app=?2) AND route IN ('Directo','VPN','Sin determinar')
         GROUP BY port, proto ORDER BY sum(rx+tx) DESC LIMIT 15",
        params![day, app_id],
    )?;
    let top_ports: Vec<Value> = port_rows
        .into_iter()
        .map(|mut r| {
            let port = r["port"].as_u64().unwrap_or(0) as u16;
            let proto = r["proto"].as_str().unwrap_or("");
            let (svc, cleartext) = inspect::service_for_port(proto, port);
            let tot = r["rx"].as_i64().unwrap_or(0) + r["tx"].as_i64().unwrap_or(0);
            if let Some(m) = r.as_object_mut() {
                m.insert("service".into(), json!(if svc.is_empty() { "Otro" } else { svc }));
                m.insert("cleartext".into(), json!(cleartext));
                m.insert("total".into(), json!(tot));
            }
            r
        })
        .collect();

    let endpoint_rows = rows(
        db,
        "SELECT f.ip, f.port, f.proto, f.country, f.app, a.name app_name,
                coalesce(sum(f.rx),0) rx, coalesce(sum(f.tx),0) tx, count(*) flows
         FROM flows f JOIN apps a ON a.id=f.app
         WHERE f.ts>=?1 AND (?2=0 OR f.app=?2) AND f.route IN ('Directo','VPN','Sin determinar')
         GROUP BY f.ip, f.port, f.proto, f.app
         ORDER BY sum(f.rx+f.tx) DESC LIMIT 15",
        params![day, app_id],
    )?;
    let top_endpoints: Vec<Value> = endpoint_rows
        .into_iter()
        .map(|mut r| {
            let port = r["port"].as_u64().unwrap_or(0) as u16;
            let proto = r["proto"].as_str().unwrap_or("");
            let (svc, cleartext) = inspect::service_for_port(proto, port);
            let tot = r["rx"].as_i64().unwrap_or(0) + r["tx"].as_i64().unwrap_or(0);
            if let Some(m) = r.as_object_mut() {
                m.insert("service".into(), json!(if svc.is_empty() { "—" } else { svc }));
                m.insert("cleartext".into(), json!(cleartext));
                m.insert("total".into(), json!(tot));
            }
            r
        })
        .collect();

    let app_stats = rows(
        db,
        "SELECT a.id, a.name, a.path, a.blocked,
                coalesce(sum(f.rx),0) rx, coalesce(sum(f.tx),0) tx,
                count(DISTINCT f.ip) unique_ips,
                count(DISTINCT f.port) unique_ports,
                count(DISTINCT CASE WHEN f.country!='' THEN f.country END) unique_countries,
                coalesce(sum(CASE WHEN f.proto='TCP' AND f.port IN (80,21,23,25,110,143,8080) THEN f.rx+f.tx ELSE 0 END),0) cleartext_bytes
         FROM flows f JOIN apps a ON a.id=f.app
         WHERE f.ts>=?1 AND (?2=0 OR f.app=?2) AND f.route IN ('Directo','VPN','Sin determinar')
         GROUP BY a.id ORDER BY sum(f.rx+f.tx) DESC LIMIT 25",
        params![day, app_id],
    )?;

    let alert_counts: HashMap<i64, i64> = rows(
        db,
        "SELECT app, count(*) cnt FROM alerts WHERE ts>=?1 AND (?2=0 OR app=?2) GROUP BY app",
        params![day, app_id],
    )?
    .into_iter()
    .filter_map(|r| Some((r["app"].as_i64()?, r["cnt"].as_i64()?)))
    .collect();

    let beacon_rows = rows(
        db,
        "SELECT f.app, a.name app_name, f.ip, group_concat(DISTINCT f.ts) times
         FROM flows f JOIN apps a ON a.id=f.app
         WHERE f.ts>=?1 AND (?2=0 OR f.app=?2) AND f.route IN ('Directo','VPN','Sin determinar')
         GROUP BY f.app, f.ip HAVING count(DISTINCT f.ts)>=8 LIMIT 50",
        params![day, app_id],
    )?;
    let mut beacon_apps: HashSet<i64> = HashSet::new();
    let mut findings: Vec<Value> = Vec::new();
    for b in beacon_rows {
        let mut ts: Vec<i64> = b["times"]
            .as_str()
            .unwrap_or("")
            .split(',')
            .filter_map(|s| s.parse().ok())
            .collect();
        ts.sort_unstable();
        if ts.len() < 8 {
            continue;
        }
        let deltas: Vec<f64> = ts.windows(2).map(|w| (w[1] - w[0]) as f64).filter(|&d| d > 0.0).collect();
        if deltas.len() < 7 {
            continue;
        }
        let mean = deltas.iter().sum::<f64>() / deltas.len() as f64;
        if !(5.0..=600.0).contains(&mean) {
            continue;
        }
        let var = deltas.iter().map(|d| (d - mean).powi(2)).sum::<f64>() / deltas.len() as f64;
        let cv = var.sqrt() / mean;
        if cv < 0.25 {
            let aid = b["app"].as_i64().unwrap_or(0);
            beacon_apps.insert(aid);
            findings.push(json!({
                "severity": "medium",
                "kind": "beacon",
                "app_id": aid,
                "app_name": b["app_name"],
                "title": format!("Conexión periódica cada ~{} s", mean.round() as i64),
                "detail": format!("{} contacta repetidamente a {} con baja variación temporal.", b["app_name"].as_str().unwrap_or(""), b["ip"].as_str().unwrap_or("")),
                "metric": format!("{} muestras", ts.len())
            }));
        }
    }

    let mut total_cleartext: i64 = 0;
    let mut internet_total: i64 = 0;
    let mut app_scores: Vec<Value> = Vec::new();

    for r in app_stats {
        let id = r["id"].as_i64().unwrap_or(0);
        let name = r["name"].as_str().unwrap_or("").to_string();
        let path = r["path"].as_str().unwrap_or("").to_string();
        let rx = r["rx"].as_i64().unwrap_or(0);
        let tx = r["tx"].as_i64().unwrap_or(0);
        let tot = rx + tx;
        let ips = r["unique_ips"].as_i64().unwrap_or(0);
        let ports = r["unique_ports"].as_i64().unwrap_or(0);
        let countries = r["unique_countries"].as_i64().unwrap_or(0);
        let clear = r["cleartext_bytes"].as_i64().unwrap_or(0);
        let alerts_cnt = *alert_counts.get(&id).unwrap_or(&0);

        internet_total += tot;
        total_cleartext += clear;

        let tx_ratio_pct = if tot > 0 { (tx as f64 * 100.0 / tot as f64).round() as i64 } else { 0 };
        let mut score: i64 = 0;
        let mut signals: Vec<String> = Vec::new();

        if tx >= 2_000_000 && tx > rx.saturating_mul(3) {
            score += if tx >= 20_000_000 { 35 } else { 25 };
            signals.push(format!("Subida dominante ({tx_ratio_pct}%)"));
            findings.push(json!({
                "severity": if tx >= 20_000_000 { "high" } else { "medium" },
                "kind": "upload_ratio",
                "app_id": id,
                "app_name": name,
                "title": "Subida muy superior a la descarga",
                "detail": format!("{name} envió {tx} B frente a {rx} B recibidos."),
                "metric": format!("{tx_ratio_pct}% subida")
            }));
        }
        if clear > 0 {
            score += 20;
            signals.push("Tráfico sin cifrar".into());
            findings.push(json!({
                "severity": "medium",
                "kind": "cleartext",
                "app_id": id,
                "app_name": name,
                "title": "Tráfico sin cifrar detectado",
                "detail": format!("{name} usó puertos en texto plano (HTTP/FTP/SMTP)."),
                "metric": format!("{clear} B")
            }));
        }
        if ips >= 25 || ports >= 15 {
            score += 20;
            signals.push(format!("Alta dispersión ({ips} IPs / {ports} puertos)"));
            findings.push(json!({
                "severity": "info",
                "kind": "fan_out",
                "app_id": id,
                "app_name": name,
                "title": "Alta dispersión de destinos",
                "detail": format!("{name} contactó {ips} IPs y {ports} puertos distintos."),
                "metric": format!("{ips} IPs")
            }));
        }
        if countries >= 6 {
            score += 10;
            signals.push(format!("{countries} países"));
            findings.push(json!({
                "severity": "info",
                "kind": "multi_country",
                "app_id": id,
                "app_name": name,
                "title": "Conexiones a múltiples países",
                "detail": format!("{name} se comunicó con {countries} países distintos."),
                "metric": format!("{countries} países")
            }));
        }
        if beacon_apps.contains(&id) {
            score += 20;
            signals.push("Patrón periódico".into());
        }
        if alerts_cnt > 0 {
            score += 35;
            signals.push(format!("{alerts_cnt} alertas de riesgo"));
        }

        let risk_score = score.clamp(0, 100);
        let level = if risk_score >= 60 { "Alto" } else if risk_score >= 30 { "Medio" } else { "Bajo" };
        app_scores.push(json!({
            "id": id,
            "name": name,
            "path": path,
            "blocked": r["blocked"],
            "can_isolate": engine::can_isolate(&path),
            "rx": rx,
            "tx": tx,
            "total": tot,
            "tx_ratio_pct": tx_ratio_pct,
            "unique_ips": ips,
            "unique_ports": ports,
            "unique_countries": countries,
            "cleartext_bytes": clear,
            "alerts_count": alerts_cnt,
            "risk_score": risk_score,
            "level": level,
            "signals": signals
        }));
    }

    app_scores.sort_by(|a, b| {
        b["risk_score"]
            .as_i64()
            .unwrap_or(0)
            .cmp(&a["risk_score"].as_i64().unwrap_or(0))
            .then_with(|| b["total"].as_i64().unwrap_or(0).cmp(&a["total"].as_i64().unwrap_or(0)))
    });

    let mut stmt = db.prepare_cached(
        "SELECT c.ts, c.app, a.name app_name, c.ip, c.data
         FROM captures c JOIN apps a ON a.id=c.app
         WHERE c.ts>=?1 AND (?2=0 OR c.app=?2)
         ORDER BY c.rowid DESC LIMIT 80",
    )?;
    let mut decoded_hosts: Vec<Value> = Vec::new();
    let mut seen_hosts: HashSet<(i64, String, String)> = HashSet::new();
    let cap_rows = stmt.query_map(params![day, app_id], |r| {
        Ok((
            r.get::<_, i64>(0)?,
            r.get::<_, i64>(1)?,
            r.get::<_, String>(2)?,
            r.get::<_, String>(3)?,
            r.get::<_, Vec<u8>>(4)?,
        ))
    })?;
    for row in cap_rows.flatten() {
        let (ts, aid, aname, ip, data) = row;
        let info = inspect::dissect(&data);
        if info.host.is_empty() && info.l7.is_empty() {
            continue;
        }
        if !seen_hosts.insert((aid, info.l7.clone(), if info.host.is_empty() { ip.clone() } else { info.host.clone() })) {
            continue;
        }
        decoded_hosts.push(json!({
            "ts": ts,
            "app": aid,
            "app_name": aname,
            "ip": ip,
            "l4": info.l4,
            "l7": info.l7,
            "host": info.host,
            "flags": info.flags,
            "summary": info.summary
        }));
        if decoded_hosts.len() >= 30 {
            break;
        }
    }

    let totals_row = rows(
        db,
        "SELECT count(DISTINCT ip) unique_ips, count(DISTINCT port) unique_ports
         FROM flows WHERE ts>=?1 AND (?2=0 OR app=?2) AND route IN ('Directo','VPN','Sin determinar')",
        params![day, app_id],
    )?;
    let unique_ips = totals_row.first().and_then(|r| r["unique_ips"].as_i64()).unwrap_or(0);
    let unique_ports = totals_row.first().and_then(|r| r["unique_ports"].as_i64()).unwrap_or(0);
    let cleartext_pct = if internet_total > 0 {
        (total_cleartext as f64 * 1000.0 / internet_total as f64).round() / 10.0
    } else {
        0.0
    };

    Ok(json!({
        "summary": {
            "findings_count": findings.len(),
            "cleartext_bytes": total_cleartext,
            "cleartext_pct": cleartext_pct,
            "unique_ips": unique_ips,
            "unique_ports": unique_ports,
            "decoded_count": decoded_hosts.len()
        },
        "protocols": protocols,
        "top_ports": top_ports,
        "findings": findings,
        "app_scores": app_scores,
        "top_endpoints": top_endpoints,
        "decoded_hosts": decoded_hosts
    }))
}

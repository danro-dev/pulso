use super::*;
fn setup() -> Connection {
    store::open(Path::new(":memory:")).unwrap()
}
fn net(send: bool, ip: &str, amount: u32) -> Net {
    Net {
        pid: 0,
        ip: ip.parse().unwrap(),
        local: "192.168.1.4".parse().unwrap(),
        src: 41000,
        port: 443,
        proto: 6,
        send,
        bytes: amount,
        denied: 0,
        packet: vec![],
    }
}
#[test]
fn splits_directions_excludes_lan_and_deduplicates_flows_and_files() {
    let db = setup();
    put(&db, "online", "0").unwrap();
    let mut e = engine::Engine::default();
    let t = now();
    e.step(
        &db,
        vec![
            (t, Event::Net(net(true, "203.0.113.1", 800))),
            (t, Event::Net(net(false, "203.0.113.1", 3400))),
            (t, Event::Net(net(true, "192.168.3.8", 100))),
            (t, Event::File(0, "ejemplo.pdf".into(), 1)),
        ],
        false,
    )
    .unwrap();
    e.step(
        &db,
        vec![
            (t + 61, Event::File(0, "ejemplo.pdf".into(), 2)),
            (t + 61, Event::File(9999, "unrelated.tmp".into(), 1)),
        ],
        false,
    )
    .unwrap();
    let r = store::report(&db, &json!({"period":"all"})).unwrap();
    assert_eq!(r["months"][0]["rx"], 3400);
    assert_eq!(r["months"][0]["tx"], 800);
    assert_eq!(r["routes"].as_array().unwrap().len(), 2);
    let flow_hits: i64 = db
        .query_row(
            "SELECT hits FROM flows WHERE ip='203.0.113.1'",
            [],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(flow_hits, 1);
    let rf = store::report(&db, &json!({"period":"all","view":"files"})).unwrap();
    assert_eq!(rf["files"].as_array().unwrap().len(), 1);
    assert_eq!(rf["files"][0]["path"], "ejemplo.pdf");
    assert_eq!(rf["files"][0]["op"], 2);
}
#[test]
fn quarantine_never_isolates_an_unknown_process() {
    let db = setup();
    put(&db, "custom", "203.0.113.0/24 2001:db8::/32").unwrap();
    let mut e = engine::Engine::default();
    e.step(
        &db,
        vec![
            (now(), Event::Net(net(true, "203.0.113.20", 17))),
            (now(), Event::Net(net(true, "203.0.113.20", 3))),
        ],
        false,
    )
    .unwrap();
    let r = store::report(&db, &json!({"view":"alerts"})).unwrap();
    assert_eq!(r["alerts"].as_array().unwrap().len(), 1);
    assert_eq!(r["alerts"][0]["blocked"], 0);
    assert!(r["alerts"][0]["action"]
        .as_str()
        .unwrap()
        .contains("parcial"));
}
#[test]
fn retention_keeps_recent_records_and_removes_expired_ones() {
    let db = setup();
    db.execute_batch("INSERT INTO paths VALUES(1,'old'),(2,'new'); INSERT INTO files VALUES(10,1,1,1,1),(unixepoch('now','-1 day'),1,1,2,1);").unwrap();
    store::prune(&db).unwrap();
    let paths = rows(&db, "SELECT * FROM paths", []).unwrap();
    assert_eq!(paths.len(), 1);
    assert_eq!(paths[0]["path"], "new");
}
#[test]
fn blocks_invalid_ranges_and_does_not_confuse_families() {
    let db = setup();
    assert!(intel::parse("0.0.0.0/0").is_err());
    assert!(intel::parse("oops").is_err());
    put(&db, "custom", "203.0.113.50\n2001:db8::/32").unwrap();
    let mut i = intel::Intel::default();
    i.load(&db);
    assert!(i.risk("203.0.113.50".parse().unwrap()).is_some());
    assert!(i.risk("203.0.113.51".parse().unwrap()).is_none());
    assert!(i.risk("2001:db8::123".parse().unwrap()).is_some());
}
#[test]
fn mode_is_per_application() {
    let db = setup();
    let a = store::register(&db, "/usr/bin/test-app").unwrap();
    let b = store::register(&db, "/usr/bin/test-other").unwrap();
    let bus = Bus {
        events: bounded(8).0,
        files: bounded(8).0,
        drops: Default::default(),
    };
    handle(&db, &json!({"cmd":"capture","app":a,"mode":2}), &bus, None).unwrap();
    assert!(handle(&db, &json!({"cmd":"capture","app":b,"mode":3}), &bus, None).is_err());
    let data = rows(&db, "SELECT mode FROM apps ORDER BY id", []).unwrap();
    assert_eq!(data[0]["mode"], 2);
    assert_eq!(data[1]["mode"], 0);
}
#[test]
fn can_isolate_rejects_system_and_pulso_binaries() {
    assert!(!engine::can_isolate("pulso.exe"));
    assert!(!engine::can_isolate(r"C:\Program Files\Pulso\pulso.exe"));
    assert!(!engine::can_isolate("/usr/bin/pulso"));
    assert!(!engine::can_isolate("/usr/lib/pulso/pulso-agent"));
    assert!(!engine::can_isolate(r"C:\Windows\System32\svchost.exe"));
    assert!(!engine::can_isolate("/usr/lib/systemd/systemd"));
    assert!(!engine::can_isolate("relative/path/app"));
    #[cfg(not(windows))]
    assert!(engine::can_isolate("/usr/bin/curl"));
    #[cfg(windows)]
    assert!(engine::can_isolate(r"C:\Apps\demo.exe"));
}
#[test]
fn invalidate_clears_stale_path_ids_after_prune() {
    let db = setup();
    put(&db, "online", "0").unwrap();
    let mut e = engine::Engine::default();
    let old_ts = 10;
    e.step(
        &db,
        vec![
            (old_ts, Event::Net(net(true, "203.0.113.1", 100))),
            (old_ts, Event::File(0, "stale.txt".into(), 0)),
        ],
        false,
    )
    .unwrap();
    store::prune(&db).unwrap();
    e.invalidate();
    let t = now();
    e.step(
        &db,
        vec![
            (t, Event::Net(net(true, "203.0.113.1", 100))),
            (t, Event::File(0, "stale.txt".into(), 1)),
        ],
        false,
    )
    .unwrap();
    let r = store::report(&db, &json!({"period":"all","view":"files"})).unwrap();
    assert_eq!(r["files"].as_array().unwrap().len(), 1);
    assert_eq!(r["files"][0]["path"], "stale.txt");
    assert_eq!(r["files"][0]["op"], 1);
}
#[test]
fn report_supports_route_query_op_and_app_countries() {
    let db = setup();
    put(&db, "online", "0").unwrap();
    let mut e = engine::Engine::default();
    let t = now();
    e.step(
        &db,
        vec![
            (t, Event::Net(net(true, "203.0.113.10", 500))),
            (t, Event::Net(net(true, "192.168.1.50", 200))),
            (t, Event::File(0, "/tmp/alpha.log".into(), 0)),
            (t, Event::File(0, "/tmp/beta.log".into(), 2)),
        ],
        false,
    )
    .unwrap();
    let app_id = rows(&db, "SELECT id FROM apps LIMIT 1", []).unwrap()[0]["id"]
        .as_i64()
        .unwrap();
    let filtered = store::report(
        &db,
        &json!({"period":"all","view":"apps","app":app_id,"route":"Local","q":"192.168.1.50"}),
    )
    .unwrap();
    assert_eq!(filtered["flows"].as_array().unwrap().len(), 1);
    assert_eq!(filtered["flows"][0]["ip"], "192.168.1.50");
    assert!(filtered["countries"].is_array());
    let files = store::report(&db, &json!({"period":"all","view":"files","op":2})).unwrap();
    assert_eq!(files["files"].as_array().unwrap().len(), 1);
    assert_eq!(files["files"][0]["path"], "/tmp/beta.log");
}
#[test]
fn handle_validates_settings_refresh_and_prune() {
    let db = setup();
    let bus = Bus {
        events: bounded(8).0,
        files: bounded(8).0,
        drops: Default::default(),
    };
    assert!(handle(
        &db,
        &json!({"cmd":"settings","years":0,"notify":true,"online":false,"files":true,"protect":true}),
        &bus,
        None
    )
    .is_err());
    assert!(handle(
        &db,
        &json!({"cmd":"settings","years":101,"notify":true,"online":false,"files":true,"protect":true}),
        &bus,
        None
    )
    .is_err());
    assert!(handle(
        &db,
        &json!({"cmd":"settings","years":2,"custom":"0.0.0.0/0"}),
        &bus,
        None
    )
    .is_err());
    handle(
        &db,
        &json!({"cmd":"settings","years":3,"notify":true,"online":false,"files":true,"protect":true,"custom":"203.0.113.0/24"}),
        &bus,
        None
    )
    .unwrap();
    assert!(handle(&db, &json!({"cmd":"refresh"}), &bus, None).is_err());
    db.execute("INSERT INTO issues VALUES(10,'expired')", [])
        .unwrap();
    handle(&db, &json!({"cmd":"prune"}), &bus, None).unwrap();
    let issues = rows(&db, "SELECT * FROM issues", []).unwrap();
    assert!(issues.is_empty());
}
#[test]
fn is_tunnel_exe_identifies_vpn_daemons_without_false_positives() {
    assert!(engine::is_tunnel_exe("surfshark.wireguardservice.exe", &[]));
    assert!(engine::is_tunnel_exe("wireguard.exe", &[]));
    assert!(engine::is_tunnel_exe("openvpn.exe", &[]));
    assert!(engine::is_tunnel_exe("nordlynx.exe", &[]));
    assert!(engine::is_tunnel_exe("tailscaled", &[]));
    assert!(engine::is_tunnel_exe("custom-vpn.exe", &["custom-vpn.exe".into()]));
    assert!(!engine::is_tunnel_exe("chrome.exe", &[]));
    assert!(!engine::is_tunnel_exe("gh.exe", &[]));
    assert!(!engine::is_tunnel_exe("language_server.exe", &[]));
}
#[test]
fn mcp_serve_io_handles_protocol_and_tools() {
    use std::cell::RefCell;
    let calls: RefCell<Vec<Value>> = RefCell::new(vec![]);
    let input = concat!(
        r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05"}}"#, "\n",
        r#"{"jsonrpc":"2.0","method":"notifications/initialized"}"#, "\n",
        r#"{"jsonrpc":"2.0","id":2,"method":"ping"}"#, "\n",
        r#"{"jsonrpc":"2.0","id":3,"method":"tools/list"}"#, "\n",
        r#"{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"pulso_get_overview","arguments":{"period":"week"}}}"#, "\n",
        r#"{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"pulso_inspect_app","arguments":{"name":"Nube"}}}"#, "\n",
        r#"{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"pulso_block_app","arguments":{"app_id":3,"reason":"Tráfico anómalo"}}}"#, "\n",
        r#"{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"pulso_update_risk_rules","arguments":{"add_cidrs":["203.0.113.0/24"],"remove_cidrs":["198.51.100.1"],"protect":true}}}"#, "\n",
        r#"{"jsonrpc":"2.0","id":8,"method":"tools/call","params":{"name":"unknown_tool","arguments":{}}}"#, "\n"
    );
    let mut out = Vec::new();
    mcp::serve_io(input.as_bytes(), &mut out, |req| {
        calls.borrow_mut().push(req.clone());
        match req["cmd"].as_str().unwrap_or("") {
            "report" => Ok(json!({
                "now": 1000,
                "disk": 2048,
                "apps": [{"id": 3, "name": "Nube", "path": "/usr/bin/nube", "rx": 100, "tx": 200, "blocked": 0, "mode": 0}],
                "routes": [{"route": "VPN", "rx": 100, "tx": 200}],
                "countries": [{"country": "DE", "rx": 100, "tx": 200}],
                "interfaces": [],
                "alerts": [],
                "issues": [],
                "samples": [],
                "flows": [],
                "files": [],
                "packets": [],
                "settings": [
                    {"key": "years", "value": "5"},
                    {"key": "protect", "value": "1"},
                    {"key": "custom", "value": "198.51.100.1/32"},
                    {"key": "sensor", "value": "Test"}
                ]
            })),
            "block" | "settings" => Ok(json!({"ok": true})),
            other => Err(anyhow!("unexpected cmd: {other}")),
        }
    })
    .unwrap();
    let lines: Vec<Value> = String::from_utf8(out)
        .unwrap()
        .lines()
        .map(|l| serde_json::from_str(l).unwrap())
        .collect();
    assert_eq!(lines.len(), 8);
    assert_eq!(lines[0]["id"], 1);
    assert_eq!(lines[0]["result"]["serverInfo"]["name"], "pulso");
    assert_eq!(lines[1]["id"], 2);
    assert_eq!(lines[2]["result"]["tools"].as_array().unwrap().len(), 16);
    assert_eq!(lines[3]["result"]["isError"], false);
    assert_eq!(lines[4]["result"]["isError"], false);
    assert_eq!(lines[5]["result"]["isError"], false);
    assert_eq!(lines[6]["result"]["isError"], false);
    assert_eq!(lines[7]["error"]["code"], -32602);
    let recorded = calls.borrow();
    assert!(recorded.iter().any(|c| c["cmd"] == "block" && c["reason"] == "Tráfico anómalo"));
    assert!(recorded.iter().any(|c| c["cmd"] == "settings" && c["years"] == 5 && c["custom"] == "203.0.113.0/24"));
}
fn wrap_ipv4(proto: u8, sport: u16, dport: u16, payload: &[u8]) -> Vec<u8> {
    let l4_len = if proto == 6 { 20 } else { 8 } + payload.len();
    let tot_len = (20 + l4_len) as u16;
    let mut pkt = vec![
        0x45, 0x00, (tot_len >> 8) as u8, tot_len as u8,
        0x00, 0x01, 0x40, 0x00, 64, proto, 0x00, 0x00,
        192, 168, 1, 10, 203, 0, 113, 50,
    ];
    if proto == 6 {
        pkt.extend_from_slice(&sport.to_be_bytes());
        pkt.extend_from_slice(&dport.to_be_bytes());
        pkt.extend_from_slice(&[0; 8]);
        pkt.extend_from_slice(&[0x50, 0x18, 0x20, 0x00, 0x00, 0x00, 0x00, 0x00]);
    } else {
        pkt.extend_from_slice(&sport.to_be_bytes());
        pkt.extend_from_slice(&dport.to_be_bytes());
        pkt.extend_from_slice(&(l4_len as u16).to_be_bytes());
        pkt.extend_from_slice(&[0x00, 0x00]);
    }
    pkt.extend_from_slice(payload);
    pkt
}
#[test]
fn inspect_dissects_tls_sni_dns_and_http() {
    let http_pkt = wrap_ipv4(6, 51234, 80, b"GET /index.html HTTP/1.1\r\nHost: ejemplo.org\r\n\r\n");
    let http_info = inspect::dissect(&http_pkt);
    assert_eq!(http_info.l7, "HTTP");
    assert_eq!(http_info.host, "ejemplo.org");

    let dns_payload: &[u8] = &[
        0x12, 0x34, 0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
        3, b'a', b'p', b'i', 7, b'e', b'x', b'a', b'm', b'p', b'l', b'e', 3, b'c', b'o', b'm', 0,
        0x00, 0x01, 0x00, 0x01,
    ];
    let dns_pkt = wrap_ipv4(17, 54321, 53, dns_payload);
    let dns_info = inspect::dissect(&dns_pkt);
    assert_eq!(dns_info.l7, "DNS");
    assert_eq!(dns_info.host, "api.example.com");

    let sni_name = b"secure.example.net";
    let sni_len = sni_name.len();
    let mut ext = Vec::new();
    ext.extend_from_slice(&0u16.to_be_bytes());
    ext.extend_from_slice(&((sni_len + 5) as u16).to_be_bytes());
    ext.extend_from_slice(&((sni_len + 3) as u16).to_be_bytes());
    ext.push(0);
    ext.extend_from_slice(&(sni_len as u16).to_be_bytes());
    ext.extend_from_slice(sni_name);
    let mut ch = vec![0x03, 0x03];
    ch.extend_from_slice(&[0u8; 32]);
    ch.push(0);
    ch.extend_from_slice(&[0x00, 0x02, 0x13, 0x01, 0x01, 0x00]);
    ch.extend_from_slice(&(ext.len() as u16).to_be_bytes());
    ch.extend_from_slice(&ext);
    let mut hs = vec![0x01];
    let ch_len = ch.len();
    hs.extend_from_slice(&[(ch_len >> 16) as u8, (ch_len >> 8) as u8, ch_len as u8]);
    hs.extend_from_slice(&ch);
    let mut tls = vec![0x16, 0x03, 0x01];
    tls.extend_from_slice(&(hs.len() as u16).to_be_bytes());
    tls.extend_from_slice(&hs);
    let tls_pkt = wrap_ipv4(6, 55000, 443, &tls);
    let tls_info = inspect::dissect(&tls_pkt);
    assert_eq!(tls_info.l7, "TLS");
    assert_eq!(tls_info.host, "secure.example.net");
}
#[test]
fn analytics_detects_upload_ratio_and_cleartext() {
    let db = setup();
    put(&db, "online", "0").unwrap();
    let mut e = engine::Engine::default();
    let t = now();
    let mut http_net = net(true, "203.0.113.10", 3_000_000);
    http_net.port = 80;
    let mut rx_net = net(false, "203.0.113.10", 100_000);
    rx_net.port = 80;
    e.step(&db, vec![(t, Event::Net(http_net)), (t, Event::Net(rx_net))], false)
        .unwrap();
    let r = store::report(&db, &json!({"period":"all","view":"analysis"})).unwrap();
    let a = &r["analysis"];
    assert!(a["summary"]["cleartext_bytes"].as_i64().unwrap() > 0);
    let findings = a["findings"].as_array().unwrap();
    assert!(findings.iter().any(|f| f["kind"] == "upload_ratio"));
    assert!(findings.iter().any(|f| f["kind"] == "cleartext"));
    assert!(a["app_scores"][0]["risk_score"].as_i64().unwrap() >= 45);
}
#[test]
fn update_manifest_and_hash_verification() {
    use sha2::{Digest, Sha256};
    let payload = b"pulso-rolling-installer";
    let hash = hex::encode(Sha256::digest(payload));
    assert!(update::verify_sha256(payload, &hash).is_ok());
    assert!(update::verify_sha256(b"tampered", &hash).is_err());

    let valid_url = format!("{}latest/{}", update::ALLOWED_PREFIX, "Pulso-Linux-amd64.deb");
    assert!(update::validate_asset(&valid_url, &hash).is_ok());
    assert!(update::validate_asset("https://evil.example.com/pulso.deb", &hash).is_err());
    assert!(update::validate_asset(&valid_url, "not-a-sha256").is_err());

    assert!(update::is_newer("abcdef1234567", "1234567abcdef", "0.1.0", "0.1.0"));
    assert!(!update::is_newer("abcdef1234567", "abcdef1", "0.1.0", "0.1.0"));
    assert!(!update::is_newer("abcdef1234567", "dev", "0.1.0", "0.1.0"));

    let raw = serde_json::json!({
        "version": "0.1.0",
        "commit": "deadbeef1234567890",
        "short_commit": "deadbee",
        "published_at": "2026-12-18T00:00:00Z",
        "notes": "Rolling build",
        "assets": {
            "windows-x64": {
                "name": "Pulso-Windows-x64.exe",
                "url": format!("{}latest/Pulso-Windows-x64.exe", update::ALLOWED_PREFIX),
                "sha256": hash,
                "size": 1234
            },
            "linux-amd64": {
                "name": "Pulso-Linux-amd64.deb",
                "url": valid_url,
                "sha256": hash,
                "size": payload.len()
            }
        }
    })
    .to_string();

    let parsed = update::parse_manifest(&raw, update::target_key()).unwrap();
    assert_eq!(parsed.short_commit, "deadbee");
    assert_eq!(parsed.asset.sha256, hash);
}
#[test]
fn icons_png_and_base64_encoding() {
    assert_eq!(pulso::icons::base64_encode(b"Man"), "TWFu");
    assert_eq!(pulso::icons::base64_encode(b"Pulso"), "UHVsc28=");
    let rgba = [255u8, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255];
    let png = pulso::icons::encode_png(2, 2, &rgba).unwrap();
    assert!(png.starts_with(b"\x89PNG\r\n\x1a\n"));
    assert!(png.windows(4).any(|w| w == b"IHDR"));
    assert!(png.windows(4).any(|w| w == b"IDAT"));
    assert!(png.windows(4).any(|w| w == b"IEND"));
}
#[test]
fn file_events_coalesce_within_same_second_and_settings_view_is_lightweight() {
    let db = setup();
    put(&db, "online", "0").unwrap();
    let mut e = engine::Engine::default();
    let t = now();
    let mut events = vec![(t, Event::Net(net(true, "203.0.113.1", 100)))];
    for _ in 0..10 {
        events.push((t, Event::File(0, "/tmp/repeated.log".into(), 1)));
    }
    events.push((t, Event::File(9999, "/tmp/unnetworked.log".into(), 1)));
    e.step(&db, events, false).unwrap();
    let count: i64 = db.query_row("SELECT count(*) FROM files", [], |r| r.get(0)).unwrap();
    assert_eq!(count, 1);

    let settings_rep = store::report(&db, &json!({"view":"settings","period":"all"})).unwrap();
    assert!(settings_rep["settings"].is_array());
    assert!(settings_rep["issues"].is_array());
    assert_eq!(settings_rep["apps"].as_array().unwrap().len(), 0);
    assert_eq!(settings_rep["months"].as_array().unwrap().len(), 0);
}
#[test]
fn linux_multi_distro_target_selection() {
    assert_eq!(update::select_linux_target(true, false, false, true, true, true), "linux-amd64");
    assert_eq!(update::select_linux_target(false, true, false, true, true, true), "linux-rpm");
    assert_eq!(update::select_linux_target(false, false, true, true, true, true), "linux-arch");
    assert_eq!(update::select_linux_target(false, false, false, true, false, false), "linux-amd64");
    assert_eq!(update::select_linux_target(false, false, false, false, true, false), "linux-rpm");
    assert_eq!(update::select_linux_target(false, false, false, false, false, true), "linux-arch");
    assert_eq!(update::select_linux_target(false, false, false, false, false, false), "linux-tarball");

    let hash = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    let raw = serde_json::json!({
        "version": "0.3.0",
        "commit": "deadbeef1234567890",
        "short_commit": "deadbee",
        "assets": {
            "linux-rpm": {
                "name": "Pulso-Linux-x86_64.rpm",
                "url": format!("{}v0.3.0/Pulso-Linux-x86_64.rpm", update::ALLOWED_PREFIX),
                "sha256": hash,
                "size": 100
            },
            "linux-arch": {
                "name": "Pulso-Linux-x86_64.pkg.tar.zst",
                "url": format!("{}v0.3.0/Pulso-Linux-x86_64.pkg.tar.zst", update::ALLOWED_PREFIX),
                "sha256": hash,
                "size": 100
            },
            "linux-tarball": {
                "name": "Pulso-Linux-x86_64.tar.gz",
                "url": format!("{}v0.3.0/Pulso-Linux-x86_64.tar.gz", update::ALLOWED_PREFIX),
                "sha256": hash,
                "size": 100
            }
        }
    }).to_string();
    assert_eq!(update::parse_manifest(&raw, "linux-rpm").unwrap().asset.name, "Pulso-Linux-x86_64.rpm");
    assert_eq!(update::parse_manifest(&raw, "linux-arch").unwrap().asset.name, "Pulso-Linux-x86_64.pkg.tar.zst");
    assert_eq!(update::parse_manifest(&raw, "linux-tarball").unwrap().asset.name, "Pulso-Linux-x86_64.tar.gz");
}
#[test]
fn daily_country_aggregation_and_file_compaction() {
    let db = setup();
    put(&db, "online", "0").unwrap();
    let app_id = store::register(&db, "/usr/bin/demo-app").unwrap();
    let today = chrono::Local::now().date_naive().to_string();
    db.execute(
        "INSERT INTO daily_country VALUES(?,?,?,?,?)",
        params![today, app_id, "DE", 1200_i64, 300_i64],
    ).unwrap();
    let rep = store::report(&db, &json!({"view":"map","period":"today"})).unwrap();
    let countries = rep["countries"].as_array().unwrap();
    assert_eq!(countries.len(), 1);
    assert_eq!(countries[0]["country"], "DE");
    assert_eq!(countries[0]["rx"], 1200);

    let tmp_dir = std::env::temp_dir().join(format!("pulso-rebuild-{}", std::process::id()));
    let _ = fs::create_dir_all(&tmp_dir);
    let tmp_db = tmp_dir.join("test.db");
    {
        let conn = store::open(&tmp_db).unwrap();
        put(&conn, "years", "5").unwrap();
        let a = store::register(&conn, "/usr/bin/keep-me").unwrap();
        conn.execute(
            "INSERT INTO daily VALUES(?,?,?,?,?)",
            params![today, a, "Directo", 500_i64, 100_i64],
        ).unwrap();
    }
    assert!(!store::rebuild_if_bloated(&tmp_db).unwrap());
    let _ = fs::remove_dir_all(&tmp_dir);
}

#[test]
fn live_metrics_tracks_60s_samples_and_interfaces() {
    let mut live = store::LiveMetrics::default();
    let t = now();
    live.record_flow(t - 80, 1, "Directo", 999, 111);
    live.record_flow(t - 10, 1, "Directo", 1000, 200);
    live.record_flow(t - 10, 2, "VPN", 500, 50);
    live.record_flow(t - 5, 1, "Local", 5000, 5000);
    live.record_adapter("Wi-Fi", "Directo", 4000, 1000);
    live.record_adapter("wg0", "VPN", 2000, 500);
    live.record_adapter("Wi-Fi", "Directo", 1000, 500);

    let all_samples = live.samples(t, 0);
    assert_eq!(all_samples.len(), 1);
    assert_eq!(all_samples[0]["rx"], 1500);
    assert_eq!(all_samples[0]["tx"], 250);

    let app1_samples = live.samples(t, 1);
    assert_eq!(app1_samples.len(), 1);
    assert_eq!(app1_samples[0]["rx"], 1000);
    assert_eq!(app1_samples[0]["tx"], 200);

    let ifaces = live.interfaces();
    assert_eq!(ifaces.len(), 2);
    assert_eq!(ifaces[0]["name"], "Wi-Fi");
    assert_eq!(ifaces[0]["rx"], 5000);
    assert_eq!(ifaces[0]["tx"], 1500);
}

#[test]
fn rebuild_migrates_v1_bloated_db_to_compact_v2() {
    let tmp_dir = std::env::temp_dir().join(format!("pulso-migrate-{}", std::process::id()));
    let _ = fs::remove_dir_all(&tmp_dir);
    fs::create_dir_all(&tmp_dir).unwrap();
    let tmp_db = tmp_dir.join("history.db");
    let today = chrono::Local::now().date_naive().to_string();
    let t = now();
    {
        let conn = Connection::open(&tmp_db).unwrap();
        let sql = format!(
            "PRAGMA journal_mode=WAL;
            CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
            CREATE TABLE apps(id INTEGER PRIMARY KEY,path TEXT UNIQUE NOT NULL,name TEXT NOT NULL,mode INTEGER NOT NULL DEFAULT 0,blocked INTEGER NOT NULL DEFAULT 0,reason TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT '');
            CREATE TABLE flows(ts INTEGER NOT NULL,app INTEGER NOT NULL,pid INTEGER,service TEXT,local TEXT,src INTEGER,ip TEXT,port INTEGER,proto TEXT,route TEXT,country TEXT,rx INTEGER,tx INTEGER);
            CREATE TABLE daily(day TEXT,app INTEGER,route TEXT,rx INTEGER,tx INTEGER,PRIMARY KEY(day,app,route)) WITHOUT ROWID;
            CREATE TABLE daily_country(day TEXT,app INTEGER,country TEXT,rx INTEGER,tx INTEGER,PRIMARY KEY(day,app,country)) WITHOUT ROWID;
            CREATE TABLE adapters(ts INTEGER,name TEXT,route TEXT,rx INTEGER,tx INTEGER);
            CREATE TABLE paths(id INTEGER PRIMARY KEY,path TEXT NOT NULL UNIQUE);
            CREATE TABLE files(ts INTEGER,app INTEGER,pid INTEGER,file INTEGER,op INTEGER);
            CREATE TABLE alerts(id INTEGER PRIMARY KEY AUTOINCREMENT,ts INTEGER,app INTEGER,pid INTEGER,service TEXT,ip TEXT,port INTEGER,proto TEXT,route TEXT,source TEXT,bytes INTEGER,action TEXT);
            CREATE TABLE captures(ts INTEGER,app INTEGER,ip TEXT,data BLOB);
            CREATE TABLE exceptions(app INTEGER,ip TEXT,until INTEGER,PRIMARY KEY(app,ip));
            CREATE TABLE issues(ts INTEGER,note TEXT);
            INSERT INTO settings VALUES('years','3');
            INSERT INTO apps(id,path,name) VALUES(1,'C:\\Apps\\demo.exe','demo.exe');
            INSERT INTO daily VALUES('{today}',1,'Directo',12345,6789);
            INSERT INTO daily_country VALUES('{today}',1,'US',12345,6789);
            INSERT INTO paths VALUES(1,'C:\\noise\\huge.log');
            INSERT INTO files VALUES({t},1,100,1,1);
            INSERT INTO flows VALUES({t},1,100,'','192.168.1.2',50000,'1.1.1.1',443,'TCP','Directo','US',500,100);"
        );
        conn.execute_batch(&sql).unwrap();
    }

    assert!(store::rebuild_if_bloated(&tmp_db).unwrap());
    let conn = store::open(&tmp_db).unwrap();
    let ver: i64 = conn.query_row("PRAGMA user_version", [], |r| r.get(0)).unwrap();
    assert_eq!(ver, store::SCHEMA_VERSION);
    assert_eq!(get(&conn, "years", ""), "3");
    let daily_rx: i64 = conn.query_row("SELECT rx FROM daily WHERE app=1", [], |r| r.get(0)).unwrap();
    assert_eq!(daily_rx, 12345);
    let files_cnt: i64 = conn.query_row("SELECT count(*) FROM files", [], |r| r.get(0)).unwrap();
    assert_eq!(files_cnt, 0);
    let flows_cnt: i64 = conn.query_row("SELECT count(*) FROM flows", [], |r| r.get(0)).unwrap();
    assert_eq!(flows_cnt, 1);

    drop(conn);
    let _ = fs::remove_dir_all(&tmp_dir);
}

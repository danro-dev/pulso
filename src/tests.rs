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
fn splits_directions_excludes_lan_and_preserves_all_file_events() {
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
            (t, Event::File(0, "ejemplo.pdf".into(), 1)),
        ],
        false,
    )
    .unwrap();
    let r = store::report(&db, &json!({"period":"all","view":"files"})).unwrap();
    assert_eq!(r["months"][0]["rx"], 3400);
    assert_eq!(r["months"][0]["tx"], 800);
    assert_eq!(r["routes"].as_array().unwrap().len(), 2);
    assert_eq!(r["files"].as_array().unwrap().len(), 2);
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
    db.execute_batch("INSERT INTO paths VALUES(1,'old'),(2,'new'); INSERT INTO files VALUES(10,1,1,1,1),(unixepoch('now','-23 months'),1,1,2,1);").unwrap();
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
        drops: Default::default(),
    };
    handle(&db, &json!({"cmd":"capture","app":a,"mode":2}), &bus).unwrap();
    assert!(handle(&db, &json!({"cmd":"capture","app":b,"mode":3}), &bus).is_err());
    let data = rows(&db, "SELECT mode FROM apps ORDER BY id", []).unwrap();
    assert_eq!(data[0]["mode"], 2);
    assert_eq!(data[1]["mode"], 0);
}

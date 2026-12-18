//! Exercise our own traffic on a disposable CI host. No packets or paths are logged.
use super::*;
use network_interface::{NetworkInterface, NetworkInterfaceConfig};
use std::net::UdpSocket;

#[test]
#[ignore]
fn fixture() {
    let Ok(dest) = std::env::var("PULSO_LOCAL_FIXTURE") else {
        return;
    };
    let file = std::env::temp_dir().join("pulso-sensor-probe.txt");
    let sender = UdpSocket::bind("0.0.0.0:0").unwrap();
    for _ in 0..10 {
        fs::write(&file, "pulso").unwrap();
        assert_eq!(fs::read(&file).unwrap(), b"pulso");
        sender.send_to(&[7; 120], &dest).unwrap();
        thread::sleep(Duration::from_millis(100));
    }
    fs::remove_file(file).unwrap();
}
#[test]
#[ignore]
fn native_events() {
    assert_eq!(std::env::var("PULSO_SENSOR_PROBE").as_deref(), Ok("1"));
    let local = NetworkInterface::show()
        .unwrap()
        .into_iter()
        .flat_map(|dev| dev.addr)
        .map(|a| a.ip())
        .find(|ip| ip.is_ipv4() && !ip.is_loopback() && !ip.is_unspecified())
        .unwrap();
    let socket = UdpSocket::bind((local, 0)).unwrap();
    let addr = socket.local_addr().unwrap();
    let (events, rx) = bounded(131072);
    let (files_tx, file_rx) = bounded(16384);
    os::start(Bus {
        events,
        files: files_tx,
        drops: Default::default(),
    });
    thread::sleep(Duration::from_secs(2));
    let mut child = std::process::Command::new(std::env::current_exe().unwrap())
        .args(["--ignored", "--exact", "probe::fixture"])
        .env("PULSO_LOCAL_FIXTURE", addr.to_string())
        .spawn()
        .unwrap();
    let pid = child.id();
    let mut sent = 0;
    let mut received = 0;
    let mut files = 0;
    let mut net_count = 0;
    let mut file_count = 0;
    let start = Instant::now();
    while start.elapsed() < Duration::from_secs(6) {
        for (_, p, _, _) in file_rx.try_iter() {
            file_count += 1;
            if p == pid {
                files += 1;
            }
        }
        if let Ok((_, event)) = rx.recv_timeout(Duration::from_millis(100)) {
            match event {
                Event::Net(n) => {
                    net_count += 1;
                    if n.send && n.pid == pid && n.port == addr.port() {
                        sent += n.bytes
                    }
                    if !n.send && n.src == addr.port() {
                        received += n.bytes
                    }
                }
                Event::File(_, path, _) => {
                    file_count += 1;
                    if path.contains("pulso-sensor-probe.txt") {
                        files += 1
                    }
                }
                Event::Status(key, msg) => println!("{key} {msg}"),
                Event::Issue(note) => println!("Sensor issue: {note}"),
                _ => (),
            }
        }
    }
    assert!(child.wait().unwrap().success());
    println!("Synthetic traffic TX {sent} RX {received}. File events {files}. Total event counts {net_count}/{file_count}.");
    assert!(sent >= 120, "UDP process attribution failed");
    assert!(files > 0, "File attribution failed");
}

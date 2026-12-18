//! Optional Npcap capture. Only a short-lived, unambiguous ETW tuple may be persisted.
use super::*;
use std::{
    ffi::{c_char, c_void},
    sync::{atomic::AtomicBool, LazyLock, Mutex},
};
type Key = (IpAddr, u16, IpAddr, u16, u8);
type Owner = (i64, i64, bool);
static OWNERS: LazyLock<Mutex<HashMap<Key, Owner>>> = LazyLock::new(Default::default);
static ENABLED: AtomicBool = AtomicBool::new(false);
pub struct Packet {
    key: Key,
    pub ip: IpAddr,
    pub bytes: Vec<u8>,
}
pub fn configure(r: &Rules) -> Result<()> {
    let enabled = r.flags.values().any(|v| v & 2 != 0);
    ENABLED.store(enabled, Ordering::Release);
    let mut map = OWNERS.lock().unwrap();
    map.retain(|_, v| enabled && v.1 >= now() - 2);
    Ok(())
}
pub fn observe(n: &Net, id: i64, save: bool) {
    if !ENABLED.load(Ordering::Acquire) || n.src == 0 || n.port == 0 {
        return;
    }
    let key = (n.local, n.src, n.ip, n.port, n.proto);
    let mut m = OWNERS.lock().unwrap();
    let entry = m.entry(key).or_insert((id, now(), save));
    if entry.0 != id {
        entry.0 = 0;
    }
    entry.2 = save;
    entry.1 = now();
}
pub fn identified(p: &Packet) -> Option<i64> {
    let m = OWNERS.lock().ok()?;
    let (id, t, yes) = *m.get(&p.key)?;
    (yes && id > 0 && t >= now() - 2).then_some(id)
}
fn decode(bytes: &[u8], link: i32) -> Option<Packet> {
    let data = match link {
        1 => bytes.get(14..)?,
        0 => bytes.get(4..)?,
        12 | 101 => bytes,
        _ => return None,
    };
    let (s, d, proto, off) = match data.first()? >> 4 {
        4 if data.len() >= 20 && data[0] & 15 >= 5 && data[6] & 0x3f == 0 && data[7] == 0 => (
            IpAddr::from(<[u8; 4]>::try_from(&data[12..16]).ok()?),
            IpAddr::from(<[u8; 4]>::try_from(&data[16..20]).ok()?),
            data[9],
            (data[0] & 15) as usize * 4,
        ),
        6 if data.len() >= 40 => (
            IpAddr::from(<[u8; 16]>::try_from(&data[8..24]).ok()?),
            IpAddr::from(<[u8; 16]>::try_from(&data[24..40]).ok()?),
            data[6],
            40,
        ),
        _ => return None,
    };
    if !matches!(proto, 6 | 17) {
        return None;
    }
    let p = data.get(off..off + 4)?;
    let (a, b) = (
        u16::from_be_bytes([p[0], p[1]]),
        u16::from_be_bytes([p[2], p[3]]),
    );
    let m = OWNERS.lock().ok()?;
    let mut keys = [(s, a, d, b, proto), (d, b, s, a, proto)]
        .into_iter()
        .filter(|k| m.get(k).is_some_and(|v| v.0 > 0 && v.2 && v.1 >= now() - 2));
    let key = keys.next()?;
    if keys.next().is_some() {
        return None;
    }
    Some(Packet {
        ip: key.2,
        key,
        bytes: data.to_vec(),
    })
}
#[repr(C)]
struct Device {
    next: *mut Device,
    name: *const c_char,
}
#[repr(C)]
struct Header {
    seconds: i32,
    micros: i32,
    caplen: u32,
    len: u32,
}
pub fn start(bus: Bus) {
    thread::spawn(move || loop {
        if !ENABLED.load(Ordering::Acquire) {
            thread::sleep(Duration::from_secs(1));
            continue;
        }
        let outcome = unsafe { capture(&bus) };
        if let Err(err) = outcome {
            bus.send(Event::Status("pcap", format!("Npcap no disponible: {err}")));
            thread::sleep(Duration::from_secs(60))
        }
    });
}
// Load only from the system installation, never from a user-controlled search path.
unsafe fn capture(bus: &Bus) -> Result<()> {
    use libloading::os::windows::Library;
    let lib = unsafe {
        Library::load_with_flags(
            r"C:\Windows\System32\Npcap\wpcap.dll",
            0x00000100 | 0x00000800,
        )
    }?;
    type Handle = *mut c_void;
    macro_rules! func {
        ($name:literal,$t:ty) => {
            *unsafe { lib.get::<$t>($name) }?
        };
    }
    let find = func!(
        b"pcap_findalldevs",
        unsafe extern "C" fn(*mut *mut Device, *mut c_char) -> i32
    );
    let free = func!(b"pcap_freealldevs", unsafe extern "C" fn(*mut Device));
    let open = func!(
        b"pcap_open_live",
        unsafe extern "C" fn(*const c_char, i32, i32, i32, *mut c_char) -> Handle
    );
    let read = func!(
        b"pcap_next_ex",
        unsafe extern "C" fn(Handle, *mut *const Header, *mut *const u8) -> i32
    );
    let link = func!(b"pcap_datalink", unsafe extern "C" fn(Handle) -> i32);
    let nonblock = func!(
        b"pcap_setnonblock",
        unsafe extern "C" fn(Handle, i32, *mut c_char) -> i32
    );
    let close = func!(b"pcap_close", unsafe extern "C" fn(Handle));
    let mut err = [0i8; 512];
    let mut head = std::ptr::null_mut();
    ensure!(
        unsafe { find(&mut head, err.as_mut_ptr()) } == 0,
        "Sin adaptadores"
    );
    let mut handles = vec![];
    unsafe {
        let mut ptr = head;
        while !ptr.is_null() {
            let h = open((*ptr).name, 65535, 0, 50, err.as_mut_ptr());
            if !h.is_null() {
                if nonblock(h, 1, err.as_mut_ptr()) == 0 {
                    handles.push((h, link(h)))
                } else {
                    close(h)
                }
            }
            ptr = (*ptr).next;
        }
        free(head);
        ensure!(!handles.is_empty(), "Sin acceso al controlador");
        bus.send(Event::Status(
            "pcap",
            "Npcap activo · correlación parcial".into(),
        ));
        let start = Instant::now();
        while ENABLED.load(Ordering::Acquire) && start.elapsed().as_secs() < 60 {
            for &(h, l) in &handles {
                for _ in 0..512 {
                    let (mut hdr, mut buf) = (std::ptr::null(), std::ptr::null());
                    if read(h, &mut hdr, &mut buf) != 1 {
                        break;
                    }
                    if let Some(p) =
                        decode(std::slice::from_raw_parts(buf, (*hdr).caplen as usize), l)
                    {
                        bus.send(Event::Packet(p))
                    }
                }
            }
            thread::sleep(Duration::from_millis(20));
        }
        for (h, _) in handles {
            close(h);
        }
    }
    Ok(())
}

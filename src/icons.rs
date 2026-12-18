use anyhow::{ensure, Result};
use flate2::{write::ZlibEncoder, Compression};
use std::{
    collections::{HashMap, HashSet},
    io::Write,
    path::Path,
    sync::{Mutex, OnceLock},
};

const B64: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

static CACHE: OnceLock<Mutex<HashMap<String, Option<String>>>> = OnceLock::new();

pub fn base64_encode(data: &[u8]) -> String {
    let mut out = String::with_capacity(data.len().div_ceil(3) * 4);
    for chunk in data.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = chunk.get(1).copied().unwrap_or(0) as u32;
        let b2 = chunk.get(2).copied().unwrap_or(0) as u32;
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(B64[((n >> 18) & 63) as usize] as char);
        out.push(B64[((n >> 12) & 63) as usize] as char);
        out.push(if chunk.len() > 1 {
            B64[((n >> 6) & 63) as usize] as char
        } else {
            '='
        });
        out.push(if chunk.len() > 2 {
            B64[(n & 63) as usize] as char
        } else {
            '='
        });
    }
    out
}

fn crc32(data: &[u8]) -> u32 {
    let mut crc = 0xFFFF_FFFFu32;
    for &b in data {
        crc ^= b as u32;
        for _ in 0..8 {
            let mask = (crc & 1).wrapping_neg();
            crc = (crc >> 1) ^ (0xEDB8_8320 & mask);
        }
    }
    !crc
}

fn push_chunk(out: &mut Vec<u8>, tag: &[u8; 4], payload: &[u8]) {
    out.extend_from_slice(&(payload.len() as u32).to_be_bytes());
    let start = out.len();
    out.extend_from_slice(tag);
    out.extend_from_slice(payload);
    let crc = crc32(&out[start..]);
    out.extend_from_slice(&crc.to_be_bytes());
}

pub fn encode_png(width: u32, height: u32, rgba: &[u8]) -> Result<Vec<u8>> {
    ensure!(width > 0 && height > 0, "Dimensiones PNG inválidas");
    let expected = (width as usize)
        .checked_mul(height as usize)
        .and_then(|n| n.checked_mul(4))
        .ok_or_else(|| anyhow::anyhow!("Desbordamiento de tamaño PNG"))?;
    ensure!(rgba.len() == expected, "Longitud RGBA inválida");

    let stride = (width as usize) * 4;
    let mut raw = Vec::with_capacity((stride + 1) * (height as usize));
    for row in rgba.chunks_exact(stride) {
        raw.push(0);
        raw.extend_from_slice(row);
    }

    let mut enc = ZlibEncoder::new(Vec::new(), Compression::default());
    enc.write_all(&raw)?;
    let compressed = enc.finish()?;

    let mut png = Vec::with_capacity(64 + compressed.len());
    png.extend_from_slice(b"\x89PNG\r\n\x1a\n");

    let mut ihdr = Vec::with_capacity(13);
    ihdr.extend_from_slice(&width.to_be_bytes());
    ihdr.extend_from_slice(&height.to_be_bytes());
    ihdr.push(8); // bit depth
    ihdr.push(6); // RGBA
    ihdr.push(0); // compression
    ihdr.push(0); // filter
    ihdr.push(0); // interlace
    push_chunk(&mut png, b"IHDR", &ihdr);
    push_chunk(&mut png, b"IDAT", &compressed);
    push_chunk(&mut png, b"IEND", &[]);
    Ok(png)
}

pub fn extract_icon_data_uri(path: &str) -> Option<String> {
    #[cfg(windows)]
    {
        extract_windows_icon(path)
    }
    #[cfg(target_os = "linux")]
    {
        extract_linux_icon(path)
    }
}

#[cfg(windows)]
fn extract_windows_icon(path: &str) -> Option<String> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::{
        Graphics::Gdi::{
            DeleteObject, GetDC, GetDIBits, GetObjectW, ReleaseDC, BITMAP, BITMAPINFO,
            BITMAPINFOHEADER, BI_RGB, DIB_RGB_COLORS,
        },
        UI::{
            Shell::ExtractIconExW,
            WindowsAndMessaging::{DestroyIcon, GetIconInfo, ICONINFO},
        },
    };

    let p = Path::new(path);
    if !p.is_file() {
        return None;
    }
    let ext = p.extension().and_then(|e| e.to_str())?.to_ascii_lowercase();
    if !matches!(ext.as_str(), "exe" | "dll" | "ico" | "lnk") {
        return None;
    }

    let wide: Vec<u16> = p.as_os_str().encode_wide().chain(std::iter::once(0)).collect();
    let mut hicon = std::ptr::null_mut();
    let count = unsafe { ExtractIconExW(wide.as_ptr(), 0, &mut hicon, std::ptr::null_mut(), 1) };
    if count == 0 || hicon.is_null() {
        return None;
    }

    let result = (|| -> Option<String> {
        let mut info = ICONINFO::default();
        if unsafe { GetIconInfo(hicon, &mut info) } == 0 {
            return None;
        }
        let color = info.hbmColor;
        let mask = info.hbmMask;
        let res = if !color.is_null() {
            let mut bm = BITMAP::default();
            let got = unsafe {
                GetObjectW(
                    color,
                    std::mem::size_of::<BITMAP>() as i32,
                    (&mut bm as *mut BITMAP).cast(),
                )
            };
            if got == 0 || !(1..=256).contains(&bm.bmWidth) || !(1..=256).contains(&bm.bmHeight) {
                None
            } else {
                let w = bm.bmWidth as u32;
                let h = bm.bmHeight as u32;
                let hdc = unsafe { GetDC(std::ptr::null_mut()) };
                let mut bi = BITMAPINFO::default();
                bi.bmiHeader = BITMAPINFOHEADER {
                    biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
                    biWidth: w as i32,
                    biHeight: -(h as i32),
                    biPlanes: 1,
                    biBitCount: 32,
                    biCompression: BI_RGB,
                    ..Default::default()
                };
                let mut bgra = vec![0u8; (w as usize) * (h as usize) * 4];
                let lines = unsafe {
                    GetDIBits(
                        hdc,
                        color,
                        0,
                        h,
                        bgra.as_mut_ptr().cast(),
                        &mut bi,
                        DIB_RGB_COLORS,
                    )
                };
                if lines != 0 {
                    let all_zero_alpha = bgra.chunks_exact(4).all(|px| px[3] == 0);
                    if all_zero_alpha && !mask.is_null() {
                        let mut m_buf = vec![0u8; bgra.len()];
                        let m_lines = unsafe {
                            GetDIBits(
                                hdc,
                                mask,
                                0,
                                h,
                                m_buf.as_mut_ptr().cast(),
                                &mut bi,
                                DIB_RGB_COLORS,
                            )
                        };
                        if m_lines != 0 {
                            for (px, m) in bgra.chunks_exact_mut(4).zip(m_buf.chunks_exact(4)) {
                                px[3] = if m[0] == 0 && m[1] == 0 && m[2] == 0 {
                                    255
                                } else {
                                    0
                                };
                            }
                        } else {
                            for px in bgra.chunks_exact_mut(4) {
                                px[3] = 255;
                            }
                        }
                    }
                    unsafe { ReleaseDC(std::ptr::null_mut(), hdc) };
                    for px in bgra.chunks_exact_mut(4) {
                        px.swap(0, 2);
                    }
                    encode_png(w, h, &bgra)
                        .ok()
                        .map(|png| format!("data:image/png;base64,{}", base64_encode(&png)))
                } else {
                    unsafe { ReleaseDC(std::ptr::null_mut(), hdc) };
                    None
                }
            }
        } else {
            None
        };
        if !color.is_null() {
            unsafe { DeleteObject(color) };
        }
        if !mask.is_null() {
            unsafe { DeleteObject(mask) };
        }
        res
    })();

    unsafe { DestroyIcon(hicon) };
    result
}

#[cfg(target_os = "linux")]
fn extract_linux_icon(path: &str) -> Option<String> {
    if !path.contains('/') {
        return None;
    }
    let stem = Path::new(path)
        .file_stem()
        .and_then(|s| s.to_str())?
        .trim()
        .to_ascii_lowercase();
    if stem.is_empty() || stem.contains("..") || stem.contains('/') {
        return None;
    }
    for dir in [
        "/usr/share/icons/hicolor/48x48/apps",
        "/usr/share/icons/hicolor/32x32/apps",
        "/usr/share/pixmaps",
    ] {
        let candidate = Path::new(dir).join(format!("{stem}.png"));
        if let Ok(bytes) = std::fs::read(&candidate) {
            if !bytes.is_empty() && bytes.len() <= 65_536 {
                return Some(format!("data:image/png;base64,{}", base64_encode(&bytes)));
            }
        }
    }
    let svg = Path::new("/usr/share/icons/hicolor/scalable/apps").join(format!("{stem}.svg"));
    if let Ok(bytes) = std::fs::read(&svg) {
        if !bytes.is_empty() && bytes.len() <= 32_768 {
            return Some(format!("data:image/svg+xml;base64,{}", base64_encode(&bytes)));
        }
    }
    None
}

pub fn extract_batch(paths: &[String]) -> HashMap<String, String> {
    let cache = CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let mut seen = HashSet::new();
    let mut unique = Vec::new();
    for p in paths {
        let t = p.trim();
        if !t.is_empty() && seen.insert(t.to_string()) {
            unique.push(t.to_string());
            if unique.len() >= 64 {
                break;
            }
        }
    }

    let mut out = HashMap::new();
    let mut missing = Vec::new();
    if let Ok(guard) = cache.lock() {
        for p in &unique {
            match guard.get(p) {
                Some(Some(uri)) => {
                    out.insert(p.clone(), uri.clone());
                }
                Some(None) => {}
                None => missing.push(p.clone()),
            }
        }
    }

    for p in missing {
        let extracted = extract_icon_data_uri(&p);
        if let Some(uri) = &extracted {
            out.insert(p.clone(), uri.clone());
        }
        if let Ok(mut guard) = cache.lock() {
            if guard.len() >= 512 {
                guard.clear();
            }
            guard.insert(p, extracted);
        }
    }
    out
}

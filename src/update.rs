use super::*;
use sha2::{Digest, Sha256};
use std::{
    path::PathBuf,
    process::{Command, Stdio},
    sync::atomic::AtomicBool,
};

pub const MANIFEST_URL: &str =
    "https://github.com/danro-dev/pulso/releases/latest/download/latest.json";
pub const ALLOWED_PREFIX: &str = "https://github.com/danro-dev/pulso/releases/download/";

static CHECKING: AtomicBool = AtomicBool::new(false);
static APPLYING: AtomicBool = AtomicBool::new(false);
static LAST_CHECK_OK: AtomicBool = AtomicBool::new(false);

pub fn needs_retry() -> bool {
    !LAST_CHECK_OK.load(Ordering::Relaxed)
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AssetInfo {
    pub url: String,
    pub sha256: String,
    pub name: String,
    pub size: u64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Manifest {
    pub version: String,
    pub commit: String,
    pub short_commit: String,
    pub published_at: String,
    pub notes: String,
    pub asset: AssetInfo,
}

pub fn select_linux_target(
    has_dpkg_pkg: bool,
    has_rpm_pkg: bool,
    has_pacman_pkg: bool,
    has_dpkg: bool,
    has_rpm: bool,
    has_pacman: bool,
) -> &'static str {
    if has_dpkg_pkg {
        return "linux-amd64";
    }
    if has_rpm_pkg {
        return "linux-rpm";
    }
    if has_pacman_pkg {
        return "linux-arch";
    }
    if has_dpkg {
        "linux-amd64"
    } else if has_rpm {
        "linux-rpm"
    } else if has_pacman {
        "linux-arch"
    } else {
        "linux-tarball"
    }
}

pub fn target_key() -> &'static str {
    #[cfg(windows)]
    {
        "windows-x64"
    }
    #[cfg(target_os = "linux")]
    {
        let has_cmd = |bin: &str| {
            Command::new("sh")
                .args(["-c", &format!("command -v {bin} >/dev/null 2>&1")])
                .status()
                .is_ok_and(|s| s.success())
        };
        let has_pkg = |cmd: &str, args: &[&str]| {
            Command::new(cmd)
                .args(args)
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .status()
                .is_ok_and(|s| s.success())
        };
        select_linux_target(
            has_pkg("dpkg-query", &["-s", "pulso"]),
            has_pkg("rpm", &["-q", "pulso"]),
            has_pkg("pacman", &["-Q", "pulso"]),
            has_cmd("dpkg"),
            has_cmd("rpm"),
            has_cmd("pacman"),
        )
    }
}

pub fn is_newer(
    remote_commit: &str,
    local_commit: &str,
    remote_version: &str,
    local_version: &str,
) -> bool {
    let rc = remote_commit.trim();
    let lc = local_commit.trim();
    if rc.is_empty() || lc.is_empty() || rc.eq_ignore_ascii_case("dev") || lc.eq_ignore_ascii_case("dev") {
        return false;
    }
    let rl = rc.to_ascii_lowercase();
    let ll = lc.to_ascii_lowercase();
    if rl == ll || rl.starts_with(&ll) || ll.starts_with(&rl) {
        return remote_version.trim() != local_version.trim();
    }
    true
}

pub fn validate_asset(url: &str, sha256: &str) -> Result<()> {
    ensure!(
        url.starts_with(ALLOWED_PREFIX),
        "URL de actualización no permitida"
    );
    ensure!(
        sha256.len() == 64 && sha256.bytes().all(|b| b.is_ascii_hexdigit()),
        "Hash SHA-256 inválido"
    );
    Ok(())
}

pub fn verify_sha256(bytes: &[u8], expected_hex: &str) -> Result<()> {
    let actual = hex::encode(Sha256::digest(bytes));
    ensure!(
        actual.eq_ignore_ascii_case(expected_hex.trim()),
        "Verificación SHA-256 fallida"
    );
    Ok(())
}

pub fn parse_manifest(raw: &str, target: &str) -> Result<Manifest> {
    let v: Value = serde_json::from_str(raw)?;
    let version = v["version"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow!("Manifiesto sin versión"))?
        .to_string();
    let commit = v["commit"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow!("Manifiesto sin commit"))?
        .to_string();
    let short_commit = v["short_commit"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| commit.chars().take(7).collect());
    let published_at = v["published_at"].as_str().unwrap_or("").trim().to_string();
    let notes = v["notes"].as_str().unwrap_or("").trim().to_string();

    let asset = &v["assets"][target];
    let url = asset["url"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow!("Manifiesto sin URL para {target}"))?
        .to_string();
    let sha256 = asset["sha256"]
        .as_str()
        .map(str::trim)
        .ok_or_else(|| anyhow!("Manifiesto sin SHA-256 para {target}"))?
        .to_string();
    let name = asset["name"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty() && !s.contains('/') && !s.contains('\\') && !s.contains(".."))
        .ok_or_else(|| anyhow!("Nombre de instalador inválido"))?
        .to_string();
    let size = asset["size"].as_u64().unwrap_or(0);
    validate_asset(&url, &sha256)?;

    Ok(Manifest {
        version,
        commit,
        short_commit,
        published_at,
        notes,
        asset: AssetInfo {
            url,
            sha256,
            name,
            size,
        },
    })
}

pub fn stage_dir() -> PathBuf {
    pulso::home().join("updates")
}

fn fetch_bytes(url: &str, limit: u64) -> Result<Vec<u8>> {
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(120)))
        .build()
        .into();
    let mut response = agent
        .get(url)
        .header("User-Agent", concat!("Pulso/", env!("CARGO_PKG_VERSION")))
        .call()?;
    Ok(response
        .body_mut()
        .with_config()
        .limit(limit)
        .read_to_vec()?)
}

pub fn download_and_verify(manifest: &Manifest) -> Result<PathBuf> {
    validate_asset(&manifest.asset.url, &manifest.asset.sha256)?;
    let dir = stage_dir();
    fs::create_dir_all(&dir)?;
    let dest = dir.join(&manifest.asset.name);
    if let Ok(existing) = fs::read(&dest) {
        if verify_sha256(&existing, &manifest.asset.sha256).is_ok() {
            return Ok(dest);
        }
    }
    let bytes = fetch_bytes(&manifest.asset.url, 128 * 1024 * 1024)?;
    verify_sha256(&bytes, &manifest.asset.sha256)?;
    let tmp = dir.join(format!("{}.part", manifest.asset.name));
    fs::write(&tmp, &bytes)?;
    let _ = fs::remove_file(&dest);
    fs::rename(&tmp, &dest)?;
    Ok(dest)
}

pub fn spawn_installer(path: &Path) -> Result<()> {
    let dir = fs::canonicalize(stage_dir())?;
    let canon = fs::canonicalize(path)?;
    ensure!(canon.starts_with(&dir), "Ruta de instalador fuera del directorio seguro");

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        ensure!(
            canon.extension().and_then(|e| e.to_str()).map(|e| e.eq_ignore_ascii_case("exe")).unwrap_or(false),
            "Se esperaba un instalador .exe"
        );
        const DETACHED_PROCESS: u32 = 0x0000_0008;
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x0000_0200;
        Command::new(&canon)
            .arg("/S")
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .creation_flags(DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP)
            .spawn()?;
        return Ok(());
    }

    #[cfg(target_os = "linux")]
    {
        let name = canon
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        let script = if name.ends_with(".deb") {
            "sleep 2 && DEBIAN_FRONTEND=noninteractive apt-get install -y \"$1\""
        } else if name.ends_with(".rpm") {
            "sleep 2 && if command -v dnf >/dev/null 2>&1; then dnf install -y \"$1\"; elif command -v zypper >/dev/null 2>&1; then zypper --non-interactive install --allow-unsigned-rpm \"$1\"; else rpm -Uvh \"$1\"; fi"
        } else if name.ends_with(".pkg.tar.zst") {
            "sleep 2 && pacman -U --noconfirm \"$1\""
        } else if name.ends_with(".tar.gz") {
            "sleep 2 && d=$(mktemp -d) && tar -xzf \"$1\" -C \"$d\" && \"$d\"/pulso-*/install.sh --upgrade && rm -rf \"$d\""
        } else {
            return Err(anyhow!("Unsupported Linux installer format"));
        };
        Command::new("sh")
            .arg("-c")
            .arg(script)
            .arg("_")
            .arg(&canon)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()?;
        return Ok(());
    }
}

pub fn check(bus: Bus, auto_apply: bool, attempted_commit: String, force: bool) {
    if CHECKING.swap(true, Ordering::SeqCst) {
        return;
    }
    thread::spawn(move || {
        let res = (|| -> Result<Manifest> {
            bus.send(Event::Status(
                "updateStatus",
                "Checking for updates...".into(),
            ));
            let bytes = fetch_bytes(MANIFEST_URL, 256 * 1024)?;
            let text = std::str::from_utf8(&bytes)?;
            parse_manifest(text, target_key())
        })();

        match res {
            Ok(m) => {
                LAST_CHECK_OK.store(true, Ordering::Relaxed);
                bus.send(Event::Status("updateChecked", now().to_string()));
                bus.send(Event::Status("updateLatestVersion", m.version.clone()));
                bus.send(Event::Status("updateLatestCommit", m.short_commit.clone()));
                bus.send(Event::Status("updateLatestFullCommit", m.commit.clone()));
                bus.send(Event::Status("updateNotes", m.notes.clone()));
                bus.send(Event::Status("updateAssetUrl", m.asset.url.clone()));
                bus.send(Event::Status("updateAssetSha256", m.asset.sha256.clone()));
                bus.send(Event::Status("updateAssetName", m.asset.name.clone()));
                bus.send(Event::Status("updateError", String::new()));

                if is_newer(&m.commit, pulso::COMMIT, &m.version, pulso::VERSION) {
                    bus.send(Event::Status("updateAvailable", "1".into()));
                    if auto_apply && attempted_commit != m.commit {
                        bus.send(Event::Status("updateAttempted", m.commit.clone()));
                        bus.send(Event::Status(
                            "updateStatus",
                            format!("Downloading v{} ({})...", m.version, m.short_commit),
                        ));
                        match download_and_verify(&m) {
                            Ok(path) => {
                                bus.send(Event::Status(
                                    "updateStagedPath",
                                    path.to_string_lossy().into_owned(),
                                ));
                                bus.send(Event::Status(
                                    "updateStatus",
                                    format!("Installing v{} ({})...", m.version, m.short_commit),
                                ));
                                if let Err(e) = spawn_installer(&path) {
                                    bus.send(Event::Status("updateError", e.to_string()));
                                    bus.send(Event::Status(
                                        "updateStatus",
                                        "Failed to start installer".into(),
                                    ));
                                }
                            }
                            Err(e) => {
                                bus.send(Event::Status("updateError", e.to_string()));
                                bus.send(Event::Status(
                                    "updateStatus",
                                    "Failed to download update".into(),
                                ));
                            }
                        }
                    } else {
                        bus.send(Event::Status(
                            "updateStatus",
                            format!("Available: v{} ({})", m.version, m.short_commit),
                        ));
                    }
                } else {
                    bus.send(Event::Status("updateAvailable", "0".into()));
                    bus.send(Event::Status("updateStagedPath", String::new()));
                    bus.send(Event::Status("updateStatus", "Up to date".into()));
                }
            }
            Err(e) => {
                if force {
                    bus.send(Event::Status("updateError", e.to_string()));
                    bus.send(Event::Status(
                        "updateStatus",
                        "Update check failed".into(),
                    ));
                }
            }
        }
        CHECKING.store(false, Ordering::SeqCst);
        bus.send(Event::Refresh);
    });
}

pub fn apply(db: &Connection, bus: &Bus) -> Result<Value> {
    ensure!(!APPLYING.swap(true, Ordering::SeqCst), "Actualización en curso");
    let res = (|| -> Result<Value> {
        ensure!(
            get(db, "updateAvailable", "0") == "1",
            "No hay actualización disponible"
        );
        let url = get(db, "updateAssetUrl", "");
        let sha256 = get(db, "updateAssetSha256", "");
        let name = get(db, "updateAssetName", "");
        let version = get(db, "updateLatestVersion", pulso::VERSION);
        let short_commit = get(db, "updateLatestCommit", "");
        let commit = get(db, "updateLatestFullCommit", "");
        let notes = get(db, "updateNotes", "");
        ensure!(
            !name.is_empty() && !name.contains('/') && !name.contains('\\') && !name.contains(".."),
            "Nombre de instalador inválido"
        );
        validate_asset(&url, &sha256)?;
        let manifest = Manifest {
            version: version.clone(),
            commit: commit.clone(),
            short_commit: short_commit.clone(),
            published_at: String::new(),
            notes,
            asset: AssetInfo {
                url,
                sha256,
                name,
                size: 0,
            },
        };
        put(db, "updateAttempted", &commit)?;
        put(
            db,
            "updateStatus",
            &format!("Downloading v{} ({})...", version, short_commit),
        )?;
        let path = download_and_verify(&manifest)?;
        let path_str = path.to_string_lossy().into_owned();
        put(db, "updateStagedPath", &path_str)?;
        put(
            db,
            "updateStatus",
            &format!("Installing v{} ({})...", version, short_commit),
        )?;
        spawn_installer(&path)?;
        bus.send(Event::Refresh);
        Ok(json!({
            "ok": true,
            "version": version,
            "commit": short_commit,
            "path": path_str
        }))
    })();
    APPLYING.store(false, Ordering::SeqCst);
    res
}

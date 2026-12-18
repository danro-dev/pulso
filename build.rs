fn main() {
    println!("cargo:rerun-if-env-changed=GITHUB_SHA");
    println!("cargo:rerun-if-changed=.git/HEAD");
    let commit = std::env::var("GITHUB_SHA")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .or_else(|| {
            std::process::Command::new("git")
                .args(["rev-parse", "HEAD"])
                .output()
                .ok()
                .filter(|o| o.status.success())
                .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
                .filter(|s| !s.is_empty())
        })
        .unwrap_or_else(|| "dev".to_string());
    let short: String = commit.chars().take(7).collect();
    println!("cargo:rustc-env=PULSO_COMMIT={commit}");
    println!("cargo:rustc-env=PULSO_SHORT_COMMIT={short}");

    #[cfg(target_os = "linux")]
    {
        use std::{env, process::Command};
        let out = env::var("OUT_DIR").unwrap();
        for f in ["native/network.bpf.c", "native/loader.c"] {
            println!("cargo:rerun-if-changed={f}");
        }
        assert!(Command::new("/usr/bin/clang")
            .args([
                "-target",
                "bpf",
                "-O2",
                "-g",
                "-I/usr/include/x86_64-linux-gnu",
                "-c",
                "native/network.bpf.c",
                "-o",
                &format!("{out}/network.o")
            ])
            .status()
            .unwrap()
            .success());
        assert!(Command::new("cc")
            .args([
                "-c",
                "-O2",
                "-Wall",
                "native/loader.c",
                "-o",
                &format!("{out}/loader.o")
            ])
            .status()
            .unwrap()
            .success());
        assert!(Command::new("ar")
            .args([
                "rcs",
                &format!("{out}/libloader.a"),
                &format!("{out}/loader.o")
            ])
            .status()
            .unwrap()
            .success());
        println!("cargo:rustc-link-search=native={out}");
        println!("cargo:rustc-link-lib=static=loader");
        println!("cargo:rustc-link-lib=bpf");
    }
    #[cfg(feature = "desktop")]
    tauri_build::build()
}

fn main() {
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

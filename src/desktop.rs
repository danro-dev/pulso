#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use serde_json::Value;
use std::{
    io::{Read, Write},
    net::{TcpListener, TcpStream},
    path::PathBuf,
};
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, WindowEvent,
};
use tauri_plugin_notification::NotificationExt;

#[tauri::command]
async fn query(request: Value) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || pulso::call(request).map_err(|e| e.to_string()))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn apply_update(app: tauri::AppHandle) -> Result<Value, String> {
    let res = tauri::async_runtime::spawn_blocking(|| {
        pulso::call(serde_json::json!({"cmd": "apply_update"})).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())??;

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        if let Ok(exe) = std::env::current_exe() {
            const DETACHED_PROCESS: u32 = 0x0000_0008;
            const CREATE_NEW_PROCESS_GROUP: u32 = 0x0000_0200;
            let script = format!("timeout /t 8 /nobreak > nul && start \"\" \"{}\"", exe.display());
            let _ = std::process::Command::new("cmd.exe")
                .args(["/C", &script])
                .creation_flags(DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP)
                .spawn();
        }
        app.exit(0);
    }
    #[cfg(not(windows))]
    let _ = app;
    Ok(res)
}

#[tauri::command]
async fn app_icons(paths: Vec<String>) -> Result<std::collections::HashMap<String, String>, String> {
    tauri::async_runtime::spawn_blocking(move || pulso::icons::extract_batch(&paths))
        .await
        .map_err(|e| e.to_string())
}

fn show_main(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn gui_port_path() -> PathBuf {
    std::env::temp_dir().join("pulso-gui.port")
}

fn signal_existing_instance() {
    if let Ok(raw) = std::fs::read_to_string(gui_port_path()) {
        if let Ok(port) = raw.trim().parse::<u16>() {
            if let Ok(mut stream) = TcpStream::connect(("127.0.0.1", port)) {
                let _ = stream.write_all(b"SHOW\n");
            }
        }
    }
}

fn main() {
    let notify_only = std::env::args().any(|arg| arg == "--notify");
    let gui_lock_path = std::env::temp_dir().join("pulso-gui.lock");
    let gui_lock = match std::fs::OpenOptions::new()
        .write(true)
        .create(true)
        .truncate(false)
        .open(&gui_lock_path)
    {
        Ok(file) => {
            if file.try_lock().is_err() {
                if !notify_only {
                    signal_existing_instance();
                }
                return;
            }
            Some(file)
        }
        Err(_) => None,
    };

    let listener = TcpListener::bind(("127.0.0.1", 0)).ok();
    if let Some(ref l) = listener {
        if let Ok(addr) = l.local_addr() {
            let _ = std::fs::write(gui_port_path(), addr.port().to_string());
        }
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .setup(move |app| {
            let handle = app.handle().clone();

            if let Some(l) = listener {
                let h = handle.clone();
                std::thread::spawn(move || {
                    for mut stream in l.incoming().flatten() {
                        let mut buf = [0u8; 32];
                        if let Ok(n) = stream.read(&mut buf) {
                            if std::str::from_utf8(&buf[..n])
                                .unwrap_or("")
                                .contains("SHOW")
                            {
                                show_main(&h);
                            }
                        }
                    }
                });
            }

            let open_item = MenuItem::with_id(app, "open", "Abrir Pulso", true, None::<&str>)?;
            let status_item = MenuItem::with_id(
                app,
                "status",
                "Monitor activo en segundo plano",
                false,
                None::<&str>,
            )?;
            let sep = PredefinedMenuItem::separator(app)?;
            let update_item =
                MenuItem::with_id(app, "update", "Buscar actualizaciones", true, None::<&str>)?;
            let quit_item =
                MenuItem::with_id(app, "quit", "Salir de la bandeja", true, None::<&str>)?;
            let menu = Menu::with_items(
                app,
                &[&open_item, &status_item, &sep, &update_item, &quit_item],
            )?;

            let mut tray_builder = TrayIconBuilder::with_id("pulso-tray")
                .tooltip("Pulso · Monitor de red activo")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "open" => show_main(app),
                    "update" => {
                        std::thread::spawn(|| {
                            let _ = pulso::call(serde_json::json!({"cmd": "check_update"}));
                        });
                        show_main(app);
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| match event {
                    TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    }
                    | TrayIconEvent::DoubleClick {
                        button: MouseButton::Left,
                        ..
                    } => show_main(tray.app_handle()),
                    _ => {}
                });
            if let Some(ico) = app.default_window_icon().cloned() {
                tray_builder = tray_builder.icon(ico);
            }
            let tray = tray_builder.build(app)?;

            if !notify_only {
                show_main(&handle);
            }

            let status_menu = status_item.clone();
            std::thread::spawn(move || {
                let _keep_lock = gui_lock;
                let lock_path = std::env::temp_dir().join("pulso-notify.lock");
                let _lock = loop {
                    if let Ok(file) = std::fs::OpenOptions::new()
                        .write(true)
                        .create(true)
                        .truncate(false)
                        .open(&lock_path)
                    {
                        if file.try_lock().is_ok() {
                            break Some(file);
                        }
                    }
                    std::thread::sleep(std::time::Duration::from_secs(10));
                };
                let mut last = 0;
                let mut ticks = 0u64;
                loop {
                    if let Ok(v) = pulso::call(serde_json::json!({"cmd":"notifications"})) {
                        if let Some(id) = v["id"].as_i64() {
                            if id > last && v["enabled"] == true {
                                let _ = handle
                                    .notification()
                                    .builder()
                                    .title("Pulso · Actividad de riesgo")
                                    .body(v["text"].as_str().unwrap_or("Revisa la cuarentena"))
                                    .show();
                                let _ = pulso::call(serde_json::json!({"cmd":"seen","id":id}));
                            }
                            last = id;
                        }
                    }
                    if ticks % 3 == 0 {
                        let (tip, label) =
                            match pulso::call(serde_json::json!({"cmd":"report","view":"status"})) {
                                Ok(v) => {
                                    let apps = v["apps"].as_array().map_or(0, Vec::len);
                                    let blocked = v["apps"]
                                        .as_array()
                                        .map_or(0, |a| a.iter().filter(|x| x["blocked"] == 1).count());
                                    if blocked > 0 {
                                        (
                                            format!("Pulso · {apps} apps · {blocked} bloqueada(s)"),
                                            format!("Monitor activo · {apps} apps · {blocked} bloq."),
                                        )
                                    } else {
                                        (
                                            format!("Pulso · {apps} apps · Monitor activo"),
                                            format!("Monitor activo · {apps} apps"),
                                        )
                                    }
                                }
                                Err(_) => (
                                    "Pulso · Servicio sin conexión".to_string(),
                                    "Servicio sin conexión".to_string(),
                                ),
                            };
                        let _ = tray.set_tooltip(Some(tip));
                        let _ = status_menu.set_text(label);
                    }
                    ticks = ticks.wrapping_add(1);
                    std::thread::sleep(std::time::Duration::from_secs(4));
                }
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![query, apply_update, app_icons])
        .run(tauri::generate_context!())
        .expect("Pulso no pudo abrir la ventana");
}

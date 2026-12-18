#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use serde_json::Value;
use tauri::Manager;
use tauri_plugin_notification::NotificationExt;

#[tauri::command]
async fn query(request: Value) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || pulso::call(request).map_err(|e| e.to_string()))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn app_icons(paths: Vec<String>) -> Result<std::collections::HashMap<String, String>, String> {
    tauri::async_runtime::spawn_blocking(move || pulso::icons::extract_batch(&paths))
        .await
        .map_err(|e| e.to_string())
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

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let handle = app.handle().clone();
            let notify_only = std::env::args().any(|arg| arg == "--notify");
            if !notify_only {
                if let Some(window) = app.get_webview_window("main") {
                    window.show()?;
                    let _ = window.set_focus();
                }
            }
            std::thread::spawn(move || {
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
                    std::thread::sleep(std::time::Duration::from_secs(4));
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![query, apply_update, app_icons])
        .run(tauri::generate_context!())
        .expect("Pulso no pudo abrir la ventana");
}

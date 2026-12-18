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
        .invoke_handler(tauri::generate_handler![query])
        .run(tauri::generate_context!())
        .expect("Pulso no pudo abrir la ventana");
}

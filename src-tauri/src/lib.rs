mod db;

use db::Database;
use std::sync::Mutex;
use tauri::Manager;

#[derive(serde::Serialize, serde::Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Task {
    pub id: String,
    pub title: String,
    pub status: String,
    pub priority: String,
    pub due_date: Option<String>,
    pub created_at: String,
    pub category: Option<String>,
    pub estimated_minutes: Option<i64>,
}

#[derive(serde::Serialize, serde::Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Capture {
    pub id: String,
    pub kind: String,
    pub title: String,
    pub created_at: String,
}

#[tauri::command]
fn db_list_tasks(database: tauri::State<'_, Mutex<Database>>) -> Result<Vec<Task>, String> {
    database.lock().map_err(|_| "Database lock failed".to_string())?.list_tasks()
}

#[tauri::command]
fn db_save_tasks(database: tauri::State<'_, Mutex<Database>>, tasks: Vec<Task>) -> Result<(), String> {
    database.lock().map_err(|_| "Database lock failed".to_string())?.save_tasks(tasks)
}

#[tauri::command]
fn db_list_captures(database: tauri::State<'_, Mutex<Database>>) -> Result<Vec<Capture>, String> {
    database.lock().map_err(|_| "Database lock failed".to_string())?.list_captures()
}

#[tauri::command]
fn db_save_captures(database: tauri::State<'_, Mutex<Database>>, captures: Vec<Capture>) -> Result<(), String> {
    database.lock().map_err(|_| "Database lock failed".to_string())?.save_captures(captures)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .map_err(|error| std::io::Error::other(error.to_string()))?;
            let database = Database::open(app_data_dir)
                .map_err(std::io::Error::other)?;
            app.manage(Mutex::new(database));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler!(
            db_list_tasks,
            db_save_tasks,
            db_list_captures,
            db_save_captures
        ))
        .run(tauri::generate_context!())
        .expect("error while running DM STUDIO");
}

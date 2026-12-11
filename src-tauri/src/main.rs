// Prote — application de bureau (Tauri 2)
// Licence GPL 3. Orthographe et grammaire : Grammalecte © Olivier R. (GPL 3).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::ipc::{InvokeBody, Request, Response};

/// Lit un fichier et le renvoie tel quel (octets bruts).
#[tauri::command]
fn read_file(path: String) -> Result<Response, String> {
    std::fs::read(&path).map(Response::new).map_err(|e| e.to_string())
}

/// Écrit un fichier de façon sûre : fichier temporaire, puis remplacement.
/// Les octets arrivent dans le corps de la requête, le chemin dans l'en-tête « path ».
#[tauri::command]
fn write_file(request: Request<'_>) -> Result<(), String> {
    let data = match request.body() {
        InvokeBody::Raw(bytes) => bytes,
        _ => return Err("données invalides".to_string()),
    };
    let header = request
        .headers()
        .get("path")
        .ok_or_else(|| "chemin manquant".to_string())?
        .to_str()
        .map_err(|e| e.to_string())?;
    let path = urlencoding::decode(header).map_err(|e| e.to_string())?.into_owned();
    let tmp = format!("{}.prote-tmp", path);
    std::fs::write(&tmp, data).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, &path).map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        e.to_string()
    })
}

/// Copie de sécurité de l'original (nom.docx → nom.docx.bak) avant le premier « Enregistrer ».
#[tauri::command]
fn backup_file(path: String) -> Result<(), String> {
    std::fs::copy(&path, format!("{}.bak", path))
        .map(|_| ())
        .map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![read_file, write_file, backup_file])
        .run(tauri::generate_context!())
        .expect("erreur au lancement de Prote");
}

// Prote — application de bureau (Tauri 2)
// Licence GPL 3. Orthographe et grammaire : Grammalecte © Olivier R. (GPL 3).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, io, path::Path, thread, time::Duration};
use tauri::ipc::{InvokeBody, Request, Response};

/// Message d'erreur compréhensible pour les cas fréquents sous Windows et Linux.
fn friendly(e: &io::Error, path: &str) -> String {
    let name = Path::new(path)
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.to_string());
    let readonly = fs::metadata(path).map(|m| m.permissions().readonly()).unwrap_or(false);
    if readonly {
        return format!(
            "« {} » est en lecture seule. Retirez la lecture seule (clic droit > Propriétés) ou utilisez « Enregistrer sous ».",
            name
        );
    }
    match e.raw_os_error() {
        // 5 : accès refusé, 32 : fichier utilisé par un autre processus, 33 : verrouillé
        Some(5) | Some(32) | Some(33) => format!(
            "Impossible d’écrire « {} ».\n\nLe fichier est sans doute ouvert dans un autre logiciel (Word, LibreOffice, WordCraft…) : fermez-le puis réessayez.\n\nSinon, le dossier est peut-être protégé par Windows (« Accès contrôlé aux dossiers ») ou synchronisé (OneDrive). Vous pouvez aussi utiliser « Enregistrer sous ».\n\n(code Windows {})",
            name,
            e.raw_os_error().unwrap_or(0)
        ),
        _ if e.kind() == io::ErrorKind::PermissionDenied => format!(
            "Accès refusé pour « {} ». Le dossier n’est peut-être pas accessible en écriture : utilisez « Enregistrer sous ».",
            name
        ),
        _ => format!("Impossible d’écrire « {} » : {}", name, e),
    }
}

/// Lit un fichier et le renvoie tel quel (octets bruts).
#[tauri::command]
fn read_file(path: String) -> Result<Response, String> {
    fs::read(&path).map(Response::new).map_err(|e| e.to_string())
}

/// Écrit un fichier : d'abord un fichier temporaire puis remplacement (avec quelques
/// nouvelles tentatives, car un antivirus ou OneDrive peut bloquer brièvement le fichier),
/// et en dernier recours écriture directe dans le fichier.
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
    if fs::write(&tmp, data).is_ok() {
        for _ in 0..6 {
            if fs::rename(&tmp, &path).is_ok() {
                return Ok(());
            }
            thread::sleep(Duration::from_millis(250));
        }
        let _ = fs::remove_file(&tmp);
        // dernier recours : écrire directement dans le fichier existant
        return fs::write(&path, data).map_err(|e| friendly(&e, &path));
    }
    // le dossier refuse la création du fichier temporaire : écriture directe
    fs::write(&path, data).map_err(|e| friendly(&e, &path))
}

/// Copie de sécurité de l'original (nom.docx → nom.docx.bak) avant le premier « Enregistrer ».
/// Un échec de copie n'empêche pas l'enregistrement : il est simplement signalé.
#[tauri::command]
fn backup_file(path: String) -> Result<bool, String> {
    Ok(fs::copy(&path, format!("{}.bak", path)).is_ok())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![read_file, write_file, backup_file])
        .run(tauri::generate_context!())
        .expect("erreur au lancement de Prote");
}

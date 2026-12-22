//! Écriture prudente des documents : l'original ne doit jamais être perdu.
use std::{
    fs::{self, File},
    io::{self, Write},
    path::Path,
    thread,
    time::Duration,
};

/// Écrit d'abord un fichier temporaire complet, puis remplace l'original.
/// On n'écrit directement dans l'original que si le fichier temporaire ne peut pas être créé
/// (dossier protégé) ou mis en place (fichier bloqué) ; jamais si le disque est plein.
pub fn write_safely(path: &str, data: &[u8]) -> io::Result<()> {
    let tmp = format!("{}.prote-tmp", path);
    let mut f = match File::create(&tmp) {
        Ok(f) => f,
        Err(_) => return write_in_place(path, data),
    };
    if let Err(e) = f.write_all(data).and_then(|_| f.sync_all()) {
        drop(f);
        let _ = fs::remove_file(&tmp);
        return Err(e); // disque plein, clé retirée… : l'original n'a pas été touché
    }
    drop(f);
    #[cfg(unix)]
    if let Ok(m) = fs::metadata(path) {
        let _ = fs::set_permissions(&tmp, m.permissions());
    }
    // quelques nouvelles tentatives : un antivirus ou OneDrive peut bloquer brièvement le fichier
    for _ in 0..6 {
        if fs::rename(&tmp, path).is_ok() {
            return Ok(());
        }
        thread::sleep(Duration::from_millis(250));
    }
    let _ = fs::remove_file(&tmp);
    write_in_place(path, data)
}

/// Dernier recours. En cas d'échec en cours d'écriture, l'ancien contenu est remis en place.
fn write_in_place(path: &str, data: &[u8]) -> io::Result<()> {
    let old = match fs::read(path) {
        Ok(b) => Some(b),
        Err(e) if e.kind() == io::ErrorKind::NotFound => None,
        Err(e) => return Err(e), // on ne remplace pas un fichier qu'on ne saurait pas restaurer
    };
    fs::write(path, data).map_err(|e| {
        if let Some(b) = old {
            // seulement si le contenu a changé (fichier verrouillé : rien n'a été écrit)
            if fs::read(path).map(|now| now != b).unwrap_or(false) {
                let _ = fs::write(path, b);
            }
        }
        e
    })
}

/// Copie de l'original, faite une seule fois : une copie existante n'est jamais remplacée.
pub fn backup_once(path: &str) -> &'static str {
    let bak = format!("{}.bak", path);
    if Path::new(&bak).exists() {
        return "conservee";
    }
    if fs::copy(path, &bak).is_ok() {
        return "creee";
    }
    let _ = fs::remove_file(&bak); // pas de copie incomplète
    "echec"
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dir(n: &str) -> String {
        let d = std::env::temp_dir().join(format!("prote-test-{}-{}", n, std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d.to_string_lossy().into_owned()
    }

    #[test]
    fn remplace_le_fichier() {
        let p = format!("{}/a.docx", dir("w"));
        fs::write(&p, b"ancien").unwrap();
        write_safely(&p, b"nouveau").unwrap();
        assert_eq!(fs::read(&p).unwrap(), b"nouveau");
        assert!(!Path::new(&format!("{}.prote-tmp", p)).exists());
    }

    #[test]
    fn la_copie_reste_l_original() {
        let p = format!("{}/a.docx", dir("b"));
        fs::write(&p, b"original").unwrap();
        assert_eq!(backup_once(&p), "creee");
        write_safely(&p, b"corrige").unwrap();
        assert_eq!(backup_once(&p), "conservee");
        assert_eq!(fs::read(format!("{}.bak", p)).unwrap(), b"original");
    }

    /// PROTE_PETIT_DISQUE : dossier d'un disque de 1 Mo (test facultatif).
    #[test]
    fn disque_plein() {
        let Ok(d) = std::env::var("PROTE_PETIT_DISQUE") else { return };
        let p = format!("{}/a.docx", d);
        let old = vec![1u8; 600_000];
        fs::write(&p, &old).unwrap();
        assert!(write_safely(&p, &vec![7u8; 700_000]).is_err());
        assert!(fs::read(&p).unwrap() == old, "original abîmé");
        assert!(!Path::new(&format!("{}.prote-tmp", p)).exists());
    }
}

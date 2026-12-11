# Prote

Correcteur **typographique, orthographique et grammatical** pour le français, entièrement **hors ligne**.
Pensé pour les professionnels de l’édition (traduction, correction, BD, roman).

- Typographie selon des préréglages modifiables (Imprimerie nationale, Roman, BD…), inspirés des réglages d’Antidote.
- Rechercher-remplacer avec caractères spéciaux (espaces insécables et fines, tirets…).
- Orthographe et grammaire grâce à **Grammalecte 2.3** (© Olivier R., GPL 3, projet repris par Algoo).
- Formats : `.docx` (mise en forme préservée), `.txt`, `.md`.
- Interface façon Antidote : texte intégral, volet des corrections par catégorie, filtres, thème sombre.

## Utiliser Prote

- **Version installée (Windows)** : télécharger `Prote_x.y.z_x64-setup.exe` (installateur) ou `Prote-portable.exe`
  depuis l’onglet *Actions* (dernière compilation) ou *Releases* du dépôt.
- **Version navigateur** : ouvrir `dist/index.html` dans Edge, Chrome ou Firefox.

## Organisation du code

| Dossier | Contenu |
|---|---|
| `src/engine.js` | moteur typographique, lecture et écriture des fichiers |
| `src/index.html` | interface |
| `src/gl_worker.js` | passerelle vers Grammalecte (exécutée en arrière-plan) |
| `src/icons.js` | icônes Lucide (licence ISC) utilisées par l’interface |
| `grammalecte/` | fichiers de Grammalecte 2.3 utilisés par Prote (non modifiés) |
| `dist/index.html` | Prote assemblé en un seul fichier (produit par `build.py`) |
| `src-tauri/` | application de bureau (Tauri 2) |
| `.github/workflows/build.yml` | compilation automatique du `.exe` Windows |

## Assembler et compiler

```
npm install          # récupère JSZip
python3 build.py     # produit dist/index.html
```

La compilation Windows se fait automatiquement sur GitHub à chaque envoi sur la branche `main`
(onglet *Actions* → *Compilation Windows* → *Prote-Windows*). Une version taguée `v0.5.0` crée aussi une *Release*.

## Licence

GPL 3 (voir `LICENSE`). Grammalecte est distribué sous GPL 3 par ses auteurs.

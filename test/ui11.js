// Prote 0.7 (fin) : application installée simulée — ouvrir par-dessus un document non enregistré,
// fermer le document (Ctrl+W), fichiers récents, alerte de fermeture, mode sombre avec page blanche.
// PLAYWRIGHT_BROWSERS_PATH=… node test/ui11.js   (après python3 build.py)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), assert = require('assert');
const root = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1300, height: 760 }, colorScheme: 'dark' });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  const files = { 'C:\\Trad\\sample9.txt': [...fs.readFileSync(path.join(root, 'test/sample9.txt'))], 'C:\\Trad\\sample.txt': [...fs.readFileSync(path.join(root, 'test/sample.txt'))] };
  await pg.addInitScript(f => {
    const L = {}; window.__calls = []; window.__L = L;
    window.__TAURI__ = {
      core: { invoke: async (c, a) => { window.__calls.push(c);
        if (c === 'read_file') { await new Promise(r => setTimeout(r, 300)); if (!f[a.path]) throw 'introuvable'; return new Uint8Array(f[a.path]).buffer; }
        return null; } },
      event: { listen: async (n, cb) => { L[n] = cb; } },
      window: { getCurrentWindow: () => ({ setTitle: () => {} }) },
      dialog: { open: async () => window.__next },
    };
  }, files);
  const ev = js => pg.evaluate(js);
  const vis = sel => ev(`getComputedStyle(document.querySelector(${JSON.stringify(sel)})).display !== 'none'`);
  await pg.goto('file://' + path.join(root, 'dist/index.html'));
  await ev(`localStorage.setItem('prote.recent', JSON.stringify([{ path: 'C:\\\\Trad\\\\disparu.docx' }]))`);
  await pg.reload(); await pg.waitForTimeout(200);
  assert(await vis('#recentBox')); console.log('accueil :', (await pg.innerText('#recentBox')).replace(/\n/g, ' | '));
  // fichier récent introuvable : message, puis retiré de la liste
  await pg.click('#recentBox .ri'); await pg.waitForTimeout(500);
  assert((await pg.innerText('#askModal .card')).includes('Impossible')); await pg.click('#askBtns .primary');
  assert(!(await vis('#recentBox')));
  // ouvrir, modifier, puis ouvrir un autre fichier par glisser-déposer : la question est cliquable
  await ev(`window.__next = 'C:\\\\Trad\\\\sample9.txt'`); await pg.click('#openBtn'); await pg.waitForSelector('#pp0');
  await pg.waitForTimeout(600);
  await pg.dblclick('#pp1', { position: { x: 60, y: 12 } }); await pg.fill('#pp1 textarea', 'Modifié.'); await pg.click('#stats');
  await ev(`window.__L['tauri://drag-drop']({ payload: { paths: ['C:\\\\Trad\\\\sample.txt'] } })`); await pg.waitForTimeout(300);
  assert(!(await vis('#busy')), 'écran « Ouverture… » par-dessus la question');
  await pg.click('#askBtns button:has-text("Annuler")'); await pg.waitForTimeout(200);
  assert.strictEqual(await pg.title(), 'sample9.txt • — Prote 0.7.1');
  // Ctrl+W : question, Ne pas enregistrer → retour à l'accueil avec les récents
  await pg.mouse.click(5, 400); await pg.keyboard.press('Control+w'); await pg.waitForTimeout(200);
  console.log('question :', await pg.innerText('#askTitle'));
  await pg.click('#askBtns button:has-text("Ne pas enregistrer")'); await pg.waitForTimeout(200);
  assert(await vis('#drop')); assert(!(await vis('#page'))); assert.strictEqual(await pg.title(), 'Prote 0.7.1');
  assert(await ev(`document.querySelector('#saveBtn').disabled`));
  console.log('après fermeture :', (await pg.innerText('#recentBox')).replace(/\n/g, ' | '), '— volet :', await pg.innerText('#counts'));
  // récents dans le menu ☰ ; ouvrir depuis le menu
  await pg.click('#menuBtn'); assert(!(await pg.isVisible('#mRecent .subMenu')), 'sous-menu ouvert d’emblée');
  await pg.hover('#mRecent .subBtn'); await pg.waitForTimeout(150); assert(await pg.isVisible('#mRecent .subMenu'));
  console.log('sous-menu :', (await pg.innerText('#mRecent .subMenu')).replace(/\n/g, ' | '));
  await pg.screenshot({ path: '/tmp/shots/10-submenu.png' });
  await pg.hover('#mRecent [data-rp="0"]'); await pg.click('#mRecent [data-rp="0"]'); await pg.waitForSelector('#pp0'); await pg.waitForTimeout(500);
  assert.strictEqual(await pg.title(), 'sample9.txt — Prote 0.7.1');
  // fermeture de la fenêtre demandée par Rust
  await pg.dblclick('#pp0'); await pg.fill('#pp0 textarea', 'X'); await pg.click('#stats'); await pg.waitForTimeout(500);
  await ev(`(() => { window.__L['prote-close-requested'](); })()`); await pg.waitForTimeout(200);
  assert.strictEqual(await pg.innerText('#askTitle'), 'Fermer Prote');
  await pg.click('#askBtns button:has-text("Annuler")'); await pg.waitForTimeout(100);
  assert(!(await ev(`window.__calls.includes('quit_app')`)));
  await ev(`(() => { window.__L['prote-close-requested'](); })()`); await pg.waitForTimeout(200);
  await pg.click('#askBtns button:has-text("Ne pas enregistrer")'); await pg.waitForTimeout(100);
  assert(await ev(`window.__calls.includes('quit_app')`));
  // mode sombre avec page blanche
  await pg.click('#themeBtn'); console.log('menu thème :', (await pg.innerText('#ctx')).replace(/\n/g, ' | '));
  await pg.click('#ctx button:has-text("Page blanche")');
  const bg = await ev(`[getComputedStyle(document.querySelector('#page')).backgroundColor, getComputedStyle(document.querySelector('aside')).backgroundColor, getComputedStyle(document.querySelector('#pp0')).color]`);
  console.log('page / volet / texte :', bg.join(' / '));
  assert.strictEqual(bg[0], 'rgb(255, 255, 255)'); assert.notStrictEqual(bg[1], 'rgb(255, 255, 255)');
  await pg.reload(); await pg.waitForTimeout(200);
  assert(await ev(`document.documentElement.classList.contains('whitepage')`), 'page blanche non mémorisée');
  await ev(`window.__next = 'C:\\\\Trad\\\\sample9.txt'`); await pg.click('#openBtn'); await pg.waitForSelector('#pp0'); await pg.waitForTimeout(1500);
  await pg.screenshot({ path: '/tmp/shots/9-whitepage.png' });
  console.log('erreurs :', errs); assert(!errs.length);
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });

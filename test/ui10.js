// Prote 0.7 (suite) : préréglage Imprimerie nationale, mémoire du préréglage, fenêtres de question,
// titre •, volet allégé, barre d'état, menus déroulants, rechercher-remplacer.
// PLAYWRIGHT_BROWSERS_PATH=… node test/ui10.js   (après python3 build.py)
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const root = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(root, 'dist/index.html');
const NB = ' ', TH = ' ';
(async () => {
  const b = await chromium.launch();
  const ctxB = await b.newContext({ viewport: { width: 1440, height: 860 } });
  const pg = await ctxB.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  let nativeDialogs = 0; pg.on('dialog', d => { nativeDialogs++; d.accept(); });
  await pg.addInitScript('delete window.showSaveFilePicker; delete window.showOpenFilePicker');
  const ev = js => pg.evaluate(js);
  const count = sel => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
  const shot = n => pg.screenshot({ path: '/tmp/shots/' + n + '.png' });

  // --- migration d'un stockage 0.6 : « Roman (Imprimerie nationale) » modifié + BD courant
  await pg.goto(URL);
  await ev(`localStorage.clear(); localStorage.setItem('prote.v3', JSON.stringify({
    presets: { 'Roman (Imprimerie nationale)': Object.assign({}, Prote.BUILTIN_PRESETS.Roman, { thousands4: true }), BD: Prote.BUILTIN_PRESETS.BD, 'Perso': Prote.BUILTIN_PRESETS.BD },
    def: 'Roman (Imprimerie nationale)', current: 'BD', working: null, userDict: ['Kerbonara'] }))`);
  await pg.reload(); await pg.waitForTimeout(300);
  const st = await ev(`JSON.parse(localStorage.getItem('prote.v3'))`);
  console.log('préréglages :', Object.keys(st.presets).join(' | '), '— défaut :', st.def, '— courant :', st.current);
  assert.deepStrictEqual(Object.keys(st.presets), ['Imprimerie nationale', 'Roman', 'BD', 'Perso']);
  assert.strictEqual(st.def, 'Imprimerie nationale'); assert.strictEqual(st.current, 'BD');
  assert.strictEqual(st.presets.Roman.thousands4, true, 'réglages du Roman perdus');
  assert.strictEqual(await pg.$eval('#presetTop', s => s.value), 'BD', 'dernier préréglage non repris');
  // changer de préréglage puis recharger : il est mémorisé
  await pg.selectOption('#presetTop', 'Perso'); await pg.reload(); await pg.waitForTimeout(300);
  assert.strictEqual(await pg.$eval('#presetTop', s => s.value), 'Perso');
  // préréglage supprimé entre-temps : on retombe sur le défaut
  await ev(`(() => { const s = JSON.parse(localStorage.getItem('prote.v3')); delete s.presets.Perso; localStorage.setItem('prote.v3', JSON.stringify(s)); })()`);
  await pg.reload(); await pg.waitForTimeout(300);
  assert.strictEqual(await pg.$eval('#presetTop', s => s.value), 'Imprimerie nationale');
  assert.strictEqual(await ev(`document.querySelector('#presetTop').selectedOptions[0].textContent`), 'Imprimerie nationale');

  // --- nouvelle installation : Imprimerie nationale par défaut
  await ev('localStorage.clear()'); await pg.reload(); await pg.waitForTimeout(300);
  assert.strictEqual(await pg.$eval('#presetTop', s => s.value), 'Imprimerie nationale');
  await pg.click('#spBtn'); assert(await ev(`document.body.classList.contains('showsp')`));
  await pg.hover('#settingsBtn'); await pg.waitForTimeout(700); console.log('infobulle :', await pg.innerText('#tip'));
  assert(await ev(`document.querySelector('#tip').classList.contains('on')`));
  await shot('2-empty');

  // --- ouverture
  await pg.setInputFiles('#fileInput', path.join(root, 'test/sample9.txt')); await pg.waitForSelector('.para');
  await pg.waitForFunction(() => document.querySelector('#glStatus').textContent.includes('terminée'), null, { timeout: 90000 });
  await pg.waitForTimeout(500);
  assert.strictEqual(await pg.title(), 'sample9.txt — Prote 0.7.0');
  console.log('barre d’état :', (await pg.innerText('#status')).replace(/\n/g, ' ‖ '));
  console.log('pastilles :', (await pg.innerText('#counts')).replace(/\n/g, ' | '), '—', await pg.innerText('.progTxt'));
  // IN stricte : fine avant ? ! ;
  await pg.click('#sureBtn');
  const txt = await ev(`[...document.querySelectorAll('.para')].map(p => p.textContent).join('\\n')`);
  assert(/part‿?/.test(txt.replace(/ /g, '‿')), 'pas de fine avant ;');
  assert.strictEqual(await pg.title(), 'sample9.txt • — Prote 0.7.0', 'pas de • dans le titre');
  console.log('après typo sûre :', await pg.innerText('.progTxt'), '| nav', await pg.innerText('#navPos'));
  // filtre par le lien « acceptées »
  await pg.click('.progTxt a[data-f=accepted]'); assert(await count('.occ.accepted, .rule') > 0);
  assert(await ev(`document.querySelector('.progTxt a[data-f=accepted]').classList.contains('on')`));
  await pg.click('.progTxt a[data-f=accepted]'); assert(!(await ev(`document.querySelector('.progTxt a.on')`)));
  // pastille grammaire
  await pg.click('.chip.g'); const gram = await pg.innerText('#cats'); assert(gram.includes('Mots répétés') && !gram.includes('Guillemets'), gram);
  await pg.click('.chip.g');
  // extraits : fondu, pas de points de suspension ajoutés
  const nr = await count('.rule'); for (let k = 0; k < nr; k++) await pg.locator('.rule').nth(k).click();
  const occTxt = await ev(`[...document.querySelectorAll('.occ .tx')].map(x => x.textContent)`);
  assert(occTxt.every(t => !t.endsWith('…')), occTxt.join('\n'));
  console.log('fondus :', await count('.occ .tx.cl'), 'à gauche,', await count('.occ .tx.cr'), 'à droite, sur', occTxt.length);
  await shot('3-open');

  // --- menu ▾ : tout remettre à traiter (avec confirmation), puis Ctrl+Z
  await pg.click('#sureMore'); console.log('menu typo :', (await pg.innerText('#ctx')).replace(/\n/g, ' | '));
  await pg.click('#ctx button:has-text("Tout remettre")');
  assert.strictEqual(await ev(`getComputedStyle(document.querySelector('#askModal')).display`), 'flex');
  console.log('question :', (await pg.innerText('#askModal .card')).replace(/\n+/g, ' | '));
  await pg.click('#askBtns button:has-text("Annuler")'); assert(await count('.mk.accepted') > 0);
  await pg.click('#sureMore'); await pg.click('#ctx button:has-text("Tout remettre")'); await pg.click('#askBtns .primary');
  assert.strictEqual(await count('.mk.accepted'), 0);
  await pg.mouse.click(5, 400); await pg.keyboard.press('Control+z'); assert(await count('.mk.accepted') > 0);
  // menu ▾ d'Enregistrer
  await pg.click('#saveMore'); const sm = await pg.innerText('#ctx'); console.log('menu enregistrer :', sm.replace(/\n/g, ' | ')); assert(sm.includes('Enregistrer sous'));
  await pg.keyboard.press('Escape');
  // aide
  await pg.click('#helpBtn'); assert((await pg.innerText('#helpModal')).includes('insécable')); await shot('4-help'); await pg.keyboard.press('Escape');

  // --- rechercher-remplacer
  await pg.mouse.click(5, 400); await pg.keyboard.press('Control+f');
  assert(await ev(`document.querySelector('#find').classList.contains('on') && !document.querySelector('#find').classList.contains('rep')`));
  await pg.keyboard.type('chat'); await pg.waitForTimeout(100);
  console.log('recherche « chat » :', await pg.innerText('#fCnt'));
  assert.strictEqual(await pg.innerText('#fCnt'), '– / 2');           // « chat » et « chats »
  await pg.click('#fWord'); assert.strictEqual(await pg.innerText('#fCnt'), '– / 1');
  await pg.click('#fWord'); await pg.keyboard.press('Enter'); assert.strictEqual(await pg.innerText('#fCnt'), '1 / 2');
  const hl = await ev(`(() => { const h = CSS.highlights.get('prote-find-cur'); return h ? [...h][0].toString() : null; })()`);
  console.log('surbrillance :', hl); assert.strictEqual(hl, 'chat');
  await pg.click('#fCase'); await pg.fill('#fFind', 'CHAT'); assert.strictEqual(await pg.innerText('#fCnt'), 'aucun résultat'); await pg.click('#fCase');
  // Ctrl+H, remplacer une occurrence
  await pg.keyboard.press('Control+h'); assert(await ev(`document.querySelector('#find').classList.contains('rep')`));
  await pg.fill('#fFind', 'chat'); await pg.fill('#fRep', 'matou'); await pg.click('#fNext');
  await pg.click('#fRepOne'); await pg.waitForTimeout(100);
  let all = await ev(`[...document.querySelectorAll('.para')].map(p => p.textContent).join('\\n')`);
  assert(all.includes('Le le matou dort') && all.includes('chats'), all);
  console.log('après « Remplacer » :', await pg.innerText('#fCnt'));
  // caractères spéciaux : ^s (insécable, déjà présente après « Corriger la typo sûre ») → ^f (fine)
  await pg.fill('#fFind', 'a 3 chats'); assert.strictEqual(await pg.innerText('#fCnt'), 'aucun résultat');
  await pg.fill('#fFind', 'a 3^schats'); assert.strictEqual(await pg.innerText('#fCnt'), '– / 1');
  await pg.fill('#fRep', 'a 3^fchats'); await pg.click('#fRepAll'); await pg.waitForTimeout(150);
  const p4 = await ev(`document.querySelector('#pp4').textContent`);
  assert(p4.includes('3' + TH + 'chats') || /3.*fine.*chats/.test(p4), JSON.stringify(p4));
  // ^w : n'importe quelle espace ; menu des caractères spéciaux
  await pg.fill('#fRep', ''); await pg.fill('#fFind', '3'); await pg.click('#fSpec');
  const spec = await pg.innerText('#ctx'); console.log('caractères spéciaux :', spec.replace(/\n/g, ' | '));
  await pg.click('#ctx button:has-text("^w")'); assert.strictEqual(await pg.inputValue('#fFind'), '3^w');
  assert.strictEqual(await pg.innerText('#fCnt'), '– / 1');
  // « Tout remplacer » sur plusieurs paragraphes, avec confirmation, puis Ctrl+Z
  await pg.fill('#fFind', 'et'); await pg.click('#fWord'); await pg.fill('#fRep', 'ET');
  const nEt = (await pg.innerText('#fCnt')).split('/ ')[1]; console.log('« et » mot entier :', nEt);
  await pg.click('#fRepAll'); await pg.click('#askBtns .ok'); await pg.waitForTimeout(150);
  all = await ev(`[...document.querySelectorAll('.para')].map(p => p.textContent).join('\\n')`);
  assert(!/\bet\b/.test(all) && all.includes('ET'), all);
  await pg.click('#stats'); await pg.keyboard.press('Control+z');
  all = await ev(`[...document.querySelectorAll('.para')].map(p => p.textContent).join('\\n')`);
  assert(/\bet\b/.test(all) && !all.includes(' ET '), all);
  await pg.click('#fFind'); await shot('5-find');
  await pg.keyboard.press('Escape'); assert(!(await ev(`document.querySelector('#find').classList.contains('on')`)));

  // --- ouvrir un autre fichier avec des modifications non enregistrées : question à 3 boutons
  await pg.setInputFiles('#fileInput', path.join(root, 'test/sample.txt')); await pg.waitForTimeout(200);
  const q = await pg.innerText('#askModal .card'); console.log('question ouverture :', q.replace(/\n+/g, ' | '));
  assert(q.includes('Ne pas enregistrer') && q.includes('Annuler') && q.includes('Enregistrer'));
  await shot('6-ask');
  await pg.click('#askBtns button:has-text("Annuler")'); await pg.waitForTimeout(200);
  assert.strictEqual(await pg.title(), 'sample9.txt • — Prote 0.7.0');
  await pg.setInputFiles('#fileInput', path.join(root, 'test/sample.txt')); await pg.waitForTimeout(200);
  await pg.click('#askBtns button:has-text("Ne pas enregistrer")'); await pg.waitForSelector('#pp0');
  await pg.waitForTimeout(300);
  assert.strictEqual(await pg.title(), 'sample.txt — Prote 0.7.0');
  // alerte navigateur (version web)
  await pg.dblclick('#pp0'); await pg.fill('#pp0 textarea', 'Bonjour !'); await pg.click('#stats');
  assert(await ev("(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; })()"), 'pas d’alerte');

  console.log('fenêtres natives :', nativeDialogs, '— erreurs :', errs);
  assert.strictEqual(nativeDialogs, 0, 'une fenêtre confirm/alert/prompt du navigateur a été utilisée');
  assert(!errs.length);
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });

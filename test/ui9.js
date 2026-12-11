// Prote 0.7 : historique, menu contextuel, sélection multiple, navigation, statistiques, zoom, volet, validation automatique
// node test/ui9.js   (après python3 build.py)
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const root = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1400, height: 850 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  pg.on('dialog', d => d.accept());
  await pg.addInitScript('delete window.showSaveFilePicker; delete window.showOpenFilePicker');
  await pg.goto('file://' + path.join(root, 'dist/index.html'));
  await pg.setInputFiles('#fileInput', path.join(root, 'test/sample9.txt')); await pg.waitForSelector('.para');
  await pg.waitForFunction(() => document.querySelector('#glStatus').textContent.includes('terminée'), null, { timeout: 60000 });
  await pg.waitForTimeout(800);
  const ev = js => pg.evaluate(js);
  const count = sel => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
  const side = await pg.innerText('#cats');
  assert(!side.includes('notype'), side); assert(side.includes('Mots répétés'), side);
  console.log('stats:', await pg.innerText('#stats')); console.log('nav:', await pg.innerText('#navPos'));
  const nr = await count('.rule'); for (let k = 0; k < nr; k++) await pg.locator('.rule').nth(k).click();
  console.log('occ', await count('.occ'));
  // ✓ sur une ligne
  const first = await pg.$('.occ.pending:not(.gram):not(.spell)');
  await first.hover(); await (await first.$('[data-oa=accepted]')).click();
  assert.strictEqual(await count('.mk.accepted'), 1);
  // Ctrl+Z / Ctrl+Y
  await pg.mouse.click(5, 300);
  await pg.keyboard.press('Control+z'); assert.strictEqual(await count('.mk.accepted'), 0);
  await pg.keyboard.press('Control+y'); assert.strictEqual(await count('.mk.accepted'), 1);
  await pg.keyboard.press('Control+z');
  // clic-glisser sur 3 lignes puis clic droit > Refuser
  const occ = await pg.$$('.occ'); const b1 = await occ[0].boundingBox(), b3 = await occ[2].boundingBox();
  await pg.mouse.move(b1.x + 40, b1.y + 5); await pg.mouse.down();
  await pg.mouse.move(b1.x + 40, b3.y + 5, { steps: 8 }); await pg.mouse.up();
  assert.strictEqual(await count('.occ.chk'), 3);
  await pg.click('.occ.chk', { button: 'right' });
  console.log('ctx:', (await pg.innerText('#ctx')).replace(/\n/g, ' | '));
  await pg.click('#ctx button:has-text("Refuser"), #ctx button:has-text("Ignorer")');
  assert.strictEqual(await count('.occ.refused'), 3);
  await pg.keyboard.press('Control+z'); assert.strictEqual(await count('.occ.refused'), 0);
  // clic droit sur une catégorie
  await pg.click('.rule', { button: 'right' }); console.log('ctx rule:', (await pg.innerText('#ctx')).replace(/\n/g, ' | ')); await pg.keyboard.press('Escape');
  // bulle de grammaire
  await pg.click('.mk.gram'); console.log('pop gram:', (await pg.innerText('#pop')).replace(/\n/g, ' | '));
  await pg.keyboard.press('Escape');
  // « partout » : les guillemets droits
  await pg.click('.mk.pending:has-text("\\"")');
  assert(await pg.$('#every'), 'case « partout » absente');
  await pg.check('#every'); await pg.click('#pop [data-a=accepted]');
  const nAll = await count('.mk.accepted'); console.log('après partout, acceptées :', nAll); assert.strictEqual(nAll, 2);
  await pg.keyboard.press('Control+z'); assert.strictEqual(await count('.mk.accepted'), 0);
  // navigation
  await pg.click('#nextBtn'); await pg.click('#nextBtn'); console.log('nav after 2 next:', await pg.innerText('#navPos'));
  await pg.click('#prevBtn'); console.log('nav after prev:', await pg.innerText('#navPos'));
  await pg.keyboard.press('Escape');
  // validation automatique en cliquant ailleurs
  await pg.dblclick('#pp4'); await pg.fill('#pp4 textarea', 'Elle a 3 chats et 2 chiens.');
  await pg.click('#stats'); await pg.waitForTimeout(100);
  assert((await pg.textContent('#pp4')).includes('chiens')); assert(!(await pg.$('#pp4 textarea')));
  await pg.keyboard.press('Control+z'); assert(!(await pg.textContent('#pp4')).includes('chiens'));
  await pg.keyboard.press('Control+y'); assert((await pg.textContent('#pp4')).includes('chiens'));
  // Annuler ne valide pas
  await pg.dblclick('#pp4'); await pg.fill('#pp4 textarea', 'XXX'); await pg.click('#pp4 [data-e=cancel]');
  assert(!(await pg.textContent('#pp4')).includes('XXX'));
  // zoom
  await pg.mouse.click(700, 300); await pg.keyboard.press('Control+=');
  assert.strictEqual((await ev("getComputedStyle(document.documentElement).getPropertyValue('--zoom')")).trim(), '1.1');
  await pg.keyboard.press('Control+0');
  // volet
  const sb = await (await pg.$('#split')).boundingBox();
  await pg.mouse.move(sb.x + 2, 400); await pg.mouse.down(); await pg.mouse.move(sb.x - 200, 400, { steps: 5 }); await pg.mouse.up();
  const w = await ev("document.querySelector('aside').offsetWidth"); assert(w >= 600 && w <= 640, w);
  await pg.screenshot({ path: '/tmp/ui9.png' });
  // alerte avant de fermer
  assert(await ev("(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; })()"), 'pas d’alerte');
  console.log('ERR', errs); assert(!errs.length);
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });

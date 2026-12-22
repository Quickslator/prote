// Prote 0.7.1 : fiabilité (bulle, historique, refus, chevauchements, reprise de l'analyse après enregistrement)
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
const URL = 'file://' + path.join(path.resolve(__dirname, '..'), 'dist/index.html');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1440, height: 860 } });
  await c.addInitScript(() => {
    delete window.showOpenFilePicker;
    window.showSaveFilePicker = async o => ({ name: 'copie_' + o.suggestedName, createWritable: async () => ({ write: async x => { window.__saved = new TextDecoder().decode(x); }, close: async () => {} }) });
    const W = window.Worker; window.__sent = 0;
    window.Worker = class extends W { postMessage(m) { if (m.cmd === 'check') window.__sent += m.items.length; super.postMessage(m); } };
  });
  const pg = await c.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('dialog', d => d.accept());
  const st = re => pg.waitForFunction(r => new RegExp(r).test(document.querySelector('#glStatus').textContent), re, { timeout: 120000 });
  const start = async (t, wait = true) => { await pg.goto('about:blank'); await pg.goto(URL); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await st('prêt'); await pg.setInputFiles('#fileInput', { name: 't.txt', mimeType: 'text/plain', buffer: Buffer.from(t) }); await pg.waitForSelector('#pp0'); if (wait) { await st('terminée'); await pg.waitForTimeout(450); } };
  const marks = s => pg.evaluate(s => [...document.querySelectorAll(s + ' .mk')].map(m => m.classList[1]), s);
  const act = a => pg.click('#pop [data-a=' + a + ']');
  const nth = async (s, k) => (await pg.$$(s + ' .mk'))[k].click();
  const undo = async () => { await pg.mouse.click(5, 300); await pg.keyboard.press('Control+z'); await pg.waitForTimeout(100); };

  // 1. bulle ouverte pendant l'analyse : Accepter vise toujours la bonne correction
  const L = Array.from({ length: 1500 }, (_, i) => 'Les enfant courait vers la maison numéro ' + i + ', et leur mère les suivaient de loin.');
  L.push('Le mystérrieux voyageur entra. Vraiment? Oui.');
  await start(L.join('\n'), false); const Z = '#pp1500';
  await pg.evaluate(s => document.querySelector(s).scrollIntoView(), Z); await pg.click(Z + ' .mk'); assert.strictEqual((await marks(Z)).length, 1, 'analyse trop rapide pour ce test');
  await st('terminée'); await pg.waitForTimeout(450); assert.deepStrictEqual(await marks(Z), ['pending', 'pending']);
  assert.strictEqual(await pg.$$eval(Z + ' .mk.sel', x => x.length), 1);
  await act('accepted'); assert.deepStrictEqual(await marks(Z), ['pending', 'accepted']);

  // 2. Ctrl+Z après un changement de préréglage
  await start('C\'est l\'heure. L\'ami d\'Anne.');
  await nth('#pp0', 0); await act('accepted'); assert.strictEqual((await marks('#pp0'))[0], 'accepted');
  await pg.selectOption('#presetTop', 'Roman'); await pg.waitForTimeout(400); assert.strictEqual((await marks('#pp0'))[0], 'accepted');
  await undo(); assert.strictEqual((await marks('#pp0'))[0], 'pending', 'Ctrl+Z sans effet');
  // correction disparue avec les nouveaux réglages : on ne prétend pas l'avoir annulée
  await start('Vraiment? Oui.');
  await nth('#pp0', 0); await act('accepted'); await pg.selectOption('#presetTop', 'Roman'); await pg.waitForTimeout(400);
  await undo(); assert.strictEqual(await pg.innerText('#toastMsg'), 'Rien à annuler');

  // 3. refus conservé au bon endroit : modification à la main, annulation, enregistrement
  await start('Un: deux: trois: mystérrieux, mystérrieux.');
  await nth('#pp0', 2); await act('refused'); await nth('#pp0', 4); await act('refused');
  const want = ['pending', 'pending', 'refused', 'pending', 'refused']; assert.deepStrictEqual(await marks('#pp0'), want);
  await pg.dblclick('#pp0', { position: { x: 600, y: 12 } }); await pg.fill('#pp0 textarea', 'Un: deux: trois: mystérrieux, mystérrieux. Suite.'); await pg.keyboard.press('Control+Enter');
  await pg.waitForTimeout(900); assert.deepStrictEqual(await marks('#pp0'), want, 'refus déplacé après modification');
  await undo(); await pg.waitForTimeout(500); assert.deepStrictEqual(await marks('#pp0'), want); assert(!(await pg.innerText('#pp0')).includes('Suite'));
  await pg.keyboard.press('Control+y'); await pg.waitForTimeout(500); assert.deepStrictEqual(await marks('#pp0'), want); assert((await pg.innerText('#pp0')).includes('Suite'));
  await nth('#pp0', 0); await act('accepted');
  const save = async () => { await pg.mouse.click(5, 300); await pg.keyboard.press('Control+Shift+s'); await pg.waitForTimeout(200); await pg.evaluate(() => { if (document.querySelector('#askModal').style.display === 'flex') document.querySelector('#askBtns .ok, #askBtns .primary').click(); }); await pg.waitForFunction(() => /Copie enregistrée/.test(document.querySelector('#toastMsg').textContent)); };
  await save(); await st('terminée'); await pg.waitForTimeout(500);
  assert.strictEqual(await pg.evaluate(() => window.__saved), 'Un\u00a0: deux: trois: mystérrieux, mystérrieux. Suite.');
  assert.deepStrictEqual(await marks('#pp0'), want.slice(1), 'refus déplacé après enregistrement');

  // 4. corrections de Grammalecte qui se chevauchent
  await start('Il est alé alé au marché.');
  for (let k = 0; k < 6; k++) { await pg.evaluate(() => document.querySelector('#nextBtn').click()); if (await pg.isVisible('#pop')) await pg.evaluate(() => { const a = document.querySelector('#pop [data-alt]'); if (a) a.click(); }); }
  await save(); const out = await pg.evaluate(() => window.__saved); console.log('chevauchement :', out);
  assert(/^Il est \p{L}+( \p{L}+)? au marché\.$/u.test(out), out);

  // 5. après enregistrement, seuls les paragraphes modifiés sont revérifiés
  await start(L.slice(0, 300).join('\n') + '\nVraiment? Oui.');
  const before = await marks('#page'); await pg.evaluate(() => { document.querySelector('#pp300 .mk').click(); }); await act('accepted');
  await pg.evaluate(() => { window.__sent = 0; }); await save(); await st('terminée'); await pg.waitForTimeout(450);
  assert.strictEqual(await pg.evaluate(() => window.__sent), 1); assert.strictEqual((await marks('#page')).length, before.length - 1);
  // changer un réglage de grammaire relance bien tout
  await pg.evaluate(() => { window.__sent = 0; const l = [...document.querySelectorAll('#settings label')].find(x => /Vérifier l’orthographe/.test(x.textContent)); l.querySelector('input').click(); });
  await pg.waitForTimeout(100); assert.strictEqual(await pg.evaluate(() => window.__sent), 301);
  assert.deepStrictEqual(errs, []); await b.close(); console.log('ui12 OK');
})().catch(e => { console.error(e); process.exit(1); });

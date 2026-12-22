// Prote 0.7.1 : insécables injustifiées, 10 x 20, initiales et chiffres romains
const P = require('../src/engine.js'), assert = require('assert');
const N = '\u00a0', F = '\u202f', IN = P.BUILTIN_PRESETS['Imprimerie nationale'];
const an = (t, S) => P.analyzeParagraph(t, S || IN, {});
const stray = (t, S) => an(t, S).filter(e => e.rule === 'stray').map(e => (e.doubt ? '?' : '') + e.start).join(' ');
// fin de phrase : sûre
assert.strictEqual(stray(`Il était curieux.${N}C’est drôle.`), '17');
assert.strictEqual(stray(`Il était d’accord.${F}Elle aussi.`), '18');
// tout le reste : douteux
assert.strictEqual(stray(`Oswald${F}qui${F}marchait.`), '?6 ?10');
assert.strictEqual(stray(`Des pommes, etc.${N}Il partit.`), '?16');
assert.strictEqual(stray(`Voir Pr.${N}Martin.`), '?8');
assert.strictEqual(stray(`Vraiment !${N}Il partit.`), '?10');
// insécables voulues : jamais signalées, quel que soit le préréglage
const ok = [`M.${N}Dupont`, `Mme${N}Roy`, `L.${N}Roy`, `J.${N}R.${N}R.${N}Tolkien`, `Louis${N}XIV régna`, `la p.${N}12 et la page${N}27`, `le n°${N}5`, `1${F}000 euros`,
  `à 10${N}h et 14${N}h${N}30`, `le 2${N}mai${N}2050`, `50${N}% ou 3${N}km`, `Alphonse de${N}Lamartine`, `Vraiment${F}? Oui${F}! Voici${N}: tout`, `«${N}Oui${N}»`, `—${N}Oui.`,
  `Il vint –${N}hier${N}– chez nous.`, `06${N}12${N}34${N}56${N}78`, `10${N}×${N}20`];
for (const [n, S] of Object.entries(P.BUILTIN_PRESETS)) for (const t of ok) assert.strictEqual(stray(t, S), '', n + ' : ' + JSON.stringify(t));
// ce que Prote insère n'est jamais ensuite jugé injustifié
for (const [n, S] of Object.entries(P.BUILTIN_PRESETS)) for (const t of ['Mr Dupont, 2ème étage, n° 5 : 12000 F, à 14h30 !', 'Le 2 mai 2050, L. Roy lut p.12, 10 x 20 cm, -5 °C, 12 500 personnes.', '- Oui - dit-il - non ?', 'Louis XIV et Alphonse de Lamartine : « Quoi ? »']) {
  const x = P.applyText(t, an(t, S)); assert.strictEqual(stray(x, S), '', n + ' : ' + x);
}
assert.strictEqual(stray(`Oswald${F}qui`, Object.assign({}, IN, { strayNbsp: false })), '');
// 10 x 20 avec tous les préréglages
for (const S of Object.values(P.BUILTIN_PRESETS)) assert(P.applyText('de 10 x 20 cm', an('de 10 x 20 cm', S)).startsWith(`de 10${N}×${N}20`));
// faux positifs
const none = t => assert.deepStrictEqual(an(t).filter(e => ['names', 'nounnum'].includes(e.rule) && !e.doubt), [], t);
['Il prit le plan B. Marie partit.', 'Il relut le livre L’Étranger.', 'La bulle C’est moi.', 'Avec Malcolm X. Il partit.'].forEach(none);
for (const [t, r] of [['Avec L. Roy.', 1], ['Le livre I est lu.', 1], ['Le tome IV.', 1], ['Voir J.-P. Sartre.', 1]]) assert.strictEqual(an(t).filter(e => ['names', 'nounnum'].includes(e.rule)).length, r, t);
console.log('rules4 OK');

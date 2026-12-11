// Règles ajoutées en 0.7 : node test/rules3.js
const P = require('../src/engine.js'), assert = require('assert');
const R = P.BUILTIN_PRESETS['Roman (Imprimerie nationale)'];
const N = ' ';
const sure = t => P.applyText(t, P.analyzeParagraph(t, R, {}).filter(e => !e.doubt));
const doubts = t => P.analyzeParagraph(t, R, {}).filter(e => e.doubt).map(e => e.rule);
assert.strictEqual(sure('Voir p.12 et chap.3.'), 'Voir p.' + N + '12 et chap.' + N + '3.');
assert.strictEqual(sure('Elle mesure 10 x 20 cm.'), 'Elle mesure 10' + N + '×' + N + '20' + N + 'cm.');
assert.strictEqual(sure('Un écran 1920x1080.'), 'Un écran 1920x1080.');
assert.deepStrictEqual(doubts('Un écran 1920x1080.'), ['multiply']);
assert.strictEqual(sure('Il fait -5 °C (-2 la nuit).'), 'Il fait −5' + N + '°C (−2 la nuit).');
assert.deepStrictEqual(doubts('En 2020 -2021 il'), ['minus']);
assert.strictEqual(sure('A 18 h, il part.'), 'À 18' + N + 'h, il part.');
assert.strictEqual(sure('10 - 5'), '10 – 5');
console.log('OK');

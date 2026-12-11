/* Prote — passerelle vers Grammalecte (exécutée dans un Web Worker)
 * Grammalecte 2.3 © Olivier R. — GPL 3 — https://grammalecte.net (projet repris par Algoo)
 */
"use strict";
let ready = false, queue = [], timer = null, spellCache = new Map(), opts = {};
const OFF = ['typo', 'apos', 'esp', 'tab', 'nbsp', 'unit', 'num', 'liga', 'mapos', 'poncfin', 'html', 'latex', 'md', 'ocr', 'idrule'];

function init(pack) {
  for (const [name, code] of pack.scripts) {
    importScripts(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    if (name.endsWith('helpers.js')) {
      helpers.loadFile = p => { const k = String(p).split('/').pop(); return pack.data[k] !== undefined ? pack.data[k] : null; };
    }
  }
  conj.init(helpers.loadFile('conj_data.json'));
  phonet.init(helpers.loadFile('phonet_data.json'));
  mfsp.init(helpers.loadFile('mfsp_data.json'));
  gc_engine.load('JavaScript', 'aHSL', '_dictionaries');
  const labels = {};
  const L = gc_options.getOptionLabels('fr');
  for (const k of Object.keys(L)) labels[k] = L[k][0];
  ready = true;
  postMessage({ cmd: 'ready', labels, version: gc_engine.version });
}

function setOpts(o) {
  opts = o || {};
  const m = new Map();
  for (const k of OFF) m.set(k, false);
  for (const [k, v] of Object.entries(opts.gl || {})) m.set(k, v);
  gc_engine.setOptions(m);
}

function suggest(word) {
  if (spellCache.has(word)) return spellCache.get(word);
  let out = [];
  try { for (const l of gc_engine.getSpellChecker().suggest(word, 6)) { out = out.concat(l); if (out.length >= 6) break; } } catch (e) {}
  out = out.slice(0, 6);
  spellCache.set(word, out);
  return out;
}

function checkOne(item) {
  const res = { cmd: 'res', job: item.job, p: item.p, text: item.text, g: [], s: [] };
  try {
    if (opts.grammar !== false) {
      for (const e of gc_engine.parse(item.text, 'FR', false, null, false)) {
        res.g.push({ start: e.nStart, end: e.nEnd, type: e.sType, id: e.sRuleId, msg: e.sMessage, sugg: (e.aSuggestions || []).slice(0, 6), url: e.URL || null });
      }
    }
    if (opts.spell !== false) {
      for (const t of gc_engine.getSpellChecker().parseParagraph(item.text)) {
        res.s.push({ start: t.nStart, end: t.nEnd, word: t.sValue, sugg: suggest(t.sValue) });
      }
    }
  } catch (e) { res.error = String(e && e.message || e); }
  postMessage(res);
}

function pump() {
  timer = null;
  const t0 = Date.now();
  while (queue.length && Date.now() - t0 < 40) checkOne(queue.shift());
  if (queue.length) timer = setTimeout(pump, 0);
  else postMessage({ cmd: 'idle' });
}

onmessage = e => {
  const m = e.data;
  try {
    if (m.cmd === 'init') { init(m.pack); setOpts(m.opts); }
    else if (m.cmd === 'opts') setOpts(m.opts);
    else if (m.cmd === 'check') {
      if (!ready) return;
      if (m.replace) queue = [];
      if (m.front) queue.unshift(...m.items); else queue.push(...m.items);
      if (!timer) timer = setTimeout(pump, 0);
    }
  } catch (err) { postMessage({ cmd: 'error', msg: String(err && err.message || err) }); }
};

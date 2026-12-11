import pathlib, json, re
root = pathlib.Path(__file__).parent
VERSION = '0.7.0'
html = (root/'src/index.html').read_text(encoding='utf-8')
jszip = (root/'node_modules/jszip/dist/jszip.min.js').read_text(encoding='utf-8')
engine = (root/'src/engine.js').read_text(encoding='utf-8')
worker = (root/'src/gl_worker.js').read_text(encoding='utf-8')
icons = (root/'src/icons.js').read_text(encoding='utf-8')
G = root/'grammalecte'
order = ["graphspell/helpers.js","graphspell/str_transform.js","graphspell/char_player.js","graphspell/lexgraph_fr.js","graphspell/ibdawg.js",
  "graphspell/spellchecker.js","text.js","graphspell/tokenizer.js","fr/conj.js","fr/mfsp.js","fr/phonet.js","fr/cregex.js","fr/gc_options.js",
  "fr/gc_functions.js","fr/gc_rules.js","fr/gc_rules_graph.js","fr/gc_engine.js"]
data = {n: (G/p).read_text(encoding='utf-8') for n, p in [("conj_data.json","fr/conj_data.json"),("phonet_data.json","fr/phonet_data.json"),
  ("mfsp_data.json","fr/mfsp_data.json"),("fr-allvars.json","graphspell/_dictionaries/fr-allvars.json")]}
pack = {"scripts": [[o, (G/o).read_text(encoding='utf-8')] for o in order], "data": data}
packjs = json.dumps(pack, ensure_ascii=False).replace('</', '<\\/')
for name, code in [('JSZIP', jszip), ('ENGINE', engine), ('ICONS', icons)]:
    assert '</script' not in code.lower()
    html = html.replace('/*%s*/' % name, code)
html = html.replace('/*GLWORKER*/', json.dumps(worker).replace('</', '<\\/'))
html = html.replace('/*GLPACK*/', packjs)
html = html.replace('%VERSION%', VERSION)
(root/'dist').mkdir(exist_ok=True)
(root/'dist/index.html').write_text(html, encoding='utf-8')
print('ok', round(len(html)/1e6, 1), 'Mo')

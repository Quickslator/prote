const vm=require('vm'),fs=require('fs'),path=require('path');
const G=path.join(__dirname,'../grammalecte/');
const order=["graphspell/helpers.js","graphspell/str_transform.js","graphspell/char_player.js","graphspell/lexgraph_fr.js","graphspell/ibdawg.js","graphspell/spellchecker.js","text.js","graphspell/tokenizer.js","fr/conj.js","fr/mfsp.js","fr/phonet.js","fr/cregex.js","fr/gc_options.js","fr/gc_functions.js","fr/gc_rules.js","fr/gc_rules_graph.js","fr/gc_engine.js"];
const ctx={console,self:{}};ctx.self=ctx;vm.createContext(ctx);
for(const f of order){ vm.runInContext(fs.readFileSync(G+f,'utf8'),ctx,{filename:f}); if(f.endsWith('helpers.js')) vm.runInContext(`helpers.loadFile=function(p){return __load(p)}`,ctx); }
ctx.__load=p=>{const f=Object.keys({}).length; const name=p.split('/').pop(); const c=['fr/'+name,'graphspell/_dictionaries/'+name].find(x=>fs.existsSync(G+x)); return c?fs.readFileSync(G+c,'utf8'):null;};
let t=Date.now();
vm.runInContext(`conj.init(helpers.loadFile("conj_data.json")); phonet.init(helpers.loadFile("phonet_data.json")); mfsp.init(helpers.loadFile("mfsp_data.json")); gc_engine.load("JavaScript","aHSL","_dictionaries");
gc_engine.setOptions(new Map([["typo",false],["apos",false],["esp",false],["nbsp",false],["num",false],["unit",false],["liga",false],["mapos",false],["poncfin",false],["html",false],["md",false]]));`,ctx);
console.log('init ms',Date.now()-t);
const txt=["Les enfant mange des pomme et ils est content.","Il faut que tu vienne demain, a moins que il pleut.","Zira, que nous est-il arrivé ?!","Le commandant Grooot regarde Sue Storm."];
ctx.__t=txt;
t=Date.now();
const out=vm.runInContext(`__t.map(s=>({g:gc_engine.parse(s,"FR",false,null,false),s:gc_engine.getSpellChecker().parseParagraph(s)}))`,ctx);
console.log('parse ms',Date.now()-t);
out.forEach((o,i)=>{console.log(txt[i]);o.g.forEach(e=>console.log('  G',e.nStart,e.nEnd,e.sType,e.sRuleId,JSON.stringify(e.aSuggestions),e.sMessage));o.s.forEach(e=>console.log('  S',e.nStart,e.nEnd,e.sValue));});
t=Date.now(); const sg=vm.runInContext(`[...gc_engine.getSpellChecker().suggest("Grooot")]`,ctx); console.log('sugg',JSON.stringify(sg),Date.now()-t);
// vitesse
const big=fs.readFileSync('test/sample.txt','utf8').split('\n'); ctx.__b=big; t=Date.now();
vm.runInContext(`for(let k=0;k<50;k++) for(const s of __b){gc_engine.parse(s,"FR",false,null,false);gc_engine.getSpellChecker().parseParagraph(s);}`,ctx);
console.log('500 paragraphes ms',Date.now()-t, 'mots', big.join(' ').split(/\s+/).length*50);

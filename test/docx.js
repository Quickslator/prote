const fs=require('fs'), JSZip=require('jszip'), {DOMParser,XMLSerializer}=require('@xmldom/xmldom');
const P=require('../src/engine.js');
const env={JSZip, parse:s=>new DOMParser().parseFromString(s,'application/xml'), serialize:d=>new XMLSerializer().serializeToString(d), outType:'nodebuffer'};
(async()=>{
 const [inp,outp,preset]=process.argv.slice(2);
 const m=await P.load(inp, fs.readFileSync(inp), env);
 const S=P.BUILTIN_PRESETS[preset||'Roman (Imprimerie nationale)'];
 const sugg=P.analyze(m,S);
 const acc=sugg.map(l=>l.filter(e=>!e.doubt));
 console.log('paragraphes',sugg.length,'corrections',acc.flat().length);
 fs.writeFileSync(outp, await P.save(m,acc,env));
})();

const fs=require('fs'), JSZip=require('jszip'), {DOMParser,XMLSerializer}=require('@xmldom/xmldom');
const P=require('../src/engine.js');
const env={JSZip, parse:s=>new DOMParser().parseFromString(s,'application/xml'), serialize:d=>new XMLSerializer().serializeToString(d), outType:'nodebuffer'};
(async()=>{
 const buf=fs.readFileSync('test/in.docx');
 let m=await P.load('in.docx',buf,env); let paras=P.paragraphsOf(m);
 const S=P.BUILTIN_PRESETS['Roman (Imprimerie nationale)'];
 // modification manuelle du 3e paragraphe
 const t0=paras[2].text, base='Texte en italique à modifier à la main, vraiment!';
 const d=P.diff(t0,base); paras[2].base=base; paras[2].baseMap=d.map;
 const sugg=paras.map((p,i)=>P.analyzeOne(m,paras,i,S));
 const acc=sugg.map(l=>l.filter(e=>!e.doubt));
 const bases=paras.map(p=>p.base??null);
 const m2=await P.load('in.docx',buf,env);
 fs.writeFileSync('test/out.docx', await P.save(m2,acc,env,bases));
})();

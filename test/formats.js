const fs=require('fs'), JSZip=require('jszip'), {DOMParser,XMLSerializer}=require('@xmldom/xmldom');
const P=require('../src/engine.js');
const env={JSZip, parse:s=>new DOMParser().parseFromString(s,'application/xml'), serialize:d=>new XMLSerializer().serializeToString(d), outType:'nodebuffer'};
const vis=s=>s.replace(/ /g,'⍽').replace(/ /g,'‿');
(async()=>{
 for (const f of process.argv.slice(2)) {
  const buf=fs.readFileSync(f); const S=P.BUILTIN_PRESETS['Roman (Imprimerie nationale)'];
  const m=await P.load(f,buf,env); const paras=P.paragraphsOf(m); const sugg=P.analyze(m,S);
  const acc=sugg.map(l=>l.filter(e=>!e.doubt));
  console.log('==',f, paras.length,'paragraphes'); paras.forEach((p,i)=>console.log('  avant:',vis(p.text),'\n  après:',vis(P.applyText(p.text,acc[i]))));
  const out=await P.save(await P.load(f,buf,env),acc,env,null);
  const o=f.replace(/(\.[^.]+)$/,'_out$1'); fs.writeFileSync(o,out);
  const m2=await P.load(o,fs.readFileSync(o),env); console.log('  relu:',P.paragraphsOf(m2).map(p=>vis(p.text)).join(' | '));
 }
})().catch(e=>{console.error(e);process.exit(1)});

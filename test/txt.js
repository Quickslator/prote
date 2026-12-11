const fs=require('fs'),P=require('../src/engine.js');
(async()=>{for(const name of ['Roman (Imprimerie nationale)','BD']){
 const m=await P.load('sample.txt',fs.readFileSync('test/sample.txt'),{});
 const s=P.analyze(m,P.BUILTIN_PRESETS[name]);
 const out=new TextDecoder().decode(P.save? await P.save(m,s.map(l=>l.filter(e=>!e.doubt)),{}):'');
 console.log('=== '+name+'\n'+out.replace(/ /g,'⍽').replace(/ /g,'‿'));
 s.forEach((l,i)=>l.filter(e=>e.doubt).forEach(e=>console.log('  ?? §'+(i+1)+' '+JSON.stringify(m.paragraphs[i].text.slice(e.start,e.end))+'→'+JSON.stringify(e.rep)+' '+e.msg)));
}})();

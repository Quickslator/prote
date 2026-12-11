const P = require('../src/engine.js');
const R = P.BUILTIN_PRESETS['Roman (Imprimerie nationale)'], B = P.BUILTIN_PRESETS['BD'];
const vis = s => s.replace(/ /g,'⍽').replace(/ /g,'‿');
function run(t, S, all){ const e = P.analyzeParagraph(t, S, {canSup:false,isSup:()=>false}); const acc = all? e : e.filter(x=>!x.doubt); return {out:P.applyText(t, acc), e}; }
const cases = [
 ['R','Bonjour! Comment vas-tu? Bien; merci: oui.'],
 ['R','"Il a dit "non" hier", répondit-elle.'],
 ['R','- Bonjour, dit-il. Je suis là - enfin presque - pour toi.'],
 ['R','Attends... Quoi...! Vraiment...?'],
 ['B','Attends... Quoi... ! Vraiment ...?'],
 ['B','« Salut » l’ami, c’est l’heure!'],
 ['R',"C'est l'heure d'aujourd'hui, Mr Dupont et Mme Durand."],
 ['R','Au XIXème siècle, le 2ème et la 1ère fois, le 1e.'],
 ['R','Il fait 25km et 50%, soit 1250000 personnes, en 1914-1918, p. 12-15.'],
 ['R','Mon coeur et ma soeur, Oeuvre et ex aequo, la moelle et le coefficient.'],
 ['R','A Paris, l\'Etat et les Etats-Unis. Ca va. Ice Age.'],
 ['R','Je voulais--'],
 ['B','Je voulais-- Non!'],
 ['R','Voir https://exemple.fr/a?b=c ou moi@site.fr : ok.'],
 ['R','Il est 10:30 , et ( voilà )  le  texte .   '],
 ['R','etc... et un,deux trois ! ?'],
 ['R','« Bonjour ! » « Tu viens ? » fit-il.'],
 ['R','Il hurla. - Non ! - Si.'],
 ['R','Rendez-vous au 56400 Auray, 3 000 euros.'],
];
for (const [p,t] of cases){ const {out,e}=run(t, p==='R'?R:B); console.log(p+' IN : '+vis(t)+'\n  OUT: '+vis(out)); const d=e.filter(x=>x.doubt); if(d.length) console.log('  ?? '+d.map(x=>`[${vis(t.slice(x.start,x.end))}→${vis(x.rep)}] ${x.msg}`).join(' | ')); }

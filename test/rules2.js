const P = require('../src/engine.js');
const R = P.BUILTIN_PRESETS['Roman (Imprimerie nationale)'], B = P.BUILTIN_PRESETS['BD'];
const vis = s => s.replace(/ /g,'⍽').replace(/ /g,'‿');
function run(t,S,info){ const e=P.analyzeParagraph(t,S,Object.assign({canSup:false,isSup:()=>false},info||{})); return {out:P.applyText(t,e.filter(x=>!x.doubt)),e}; }
const cases=[
 ['B','Page 32'],['B','Zira, que nous est-il arrivé ?!'],['B',"C'est ce que je ne vois pas qui me perturbe ! Vous y croyez, vous ? Sue ? Reed ?"],
 ['B','Un  double  espace'],['R','Le lundi 2 mai 2050, au chapitre IV du tome 3, dossier F-12, j\'avais 2 cas.'],
 ['R','Louis XIV et Mme Roy, L. Roy, Alphonse de Lamartine et J.-P. Sartre.'],
 ['R','Rendez-vous à 14h30 ou 8h, puis 08h05, et 10:30 ; appelle le 06 12 34 56 78.'],
 ['R','Il vit au 51° 28\' 38" N. Pi vaut 3,14159 et le prix 12.95 euros, soit 1250000 F.'],
 ['R','Le texte (avec une note (secondaire) ici) et “citation « interne » fin”.'],
 ['R','Fin.Début de phrase!Et voilà...vraiment;oui:non.'],
 ['R','Chapitre 3 - Le retour'],
 ['R','Il hurla - Non - et partit.'],
 ['R','Voir le n° 5 et le N°12, 2 500 personnes.'],
 ['B','Dans la case 3 : "Il a dit \'non\'"'],
];
for(const [p,t] of cases){const {out,e}=run(t,p==='R'?R:B);console.log(p+' IN : '+vis(t)+'\n  OUT: '+vis(out));const d=e.filter(x=>x.doubt);if(d.length)console.log('  ?? '+d.map(x=>`[${vis(t.slice(x.start,x.end))}→${vis(x.rep)}] ${x.msg}`).join(' | '));}
// liste
const L=['- pommes','- poires','- abricots'];
L.forEach((t,i)=>{const e=P.analyzeParagraph(t,R,{prevText:L[i-1],nextText:L[i+1]});console.log('LIST',t,e.map(x=>x.rule+':'+vis(x.rep)+(x.doubt?'?':'')).join(','));});
// diff
const d=P.diff('Le chat dort sur le tapis.','Le gros chat dort sous le tapis !');console.log(JSON.stringify(d.edits));

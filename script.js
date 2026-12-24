const $=id=>document.getElementById(id),KEY='idea_section_v41_records',SET='idea_section_v41_settings';let lastCalc=null;
const ds=[8,9,10,12,14,16,18,20,22,25,28,30,32],
fmt=(x,n=2)=>Number(x).toLocaleString('fr-FR',{minimumFractionDigits:n,maximumFractionDigits:n}),
v=id=>{
 const el=$(id);
 return el ? (Number(el.value)||0) : 0;
};
function cfg(){try{return JSON.parse(localStorage.getItem(SET)||'{"fc":25,"fe":400,"gb":1.5,"gs":1.15}')}catch(e){return {fc:25,fe:400,gb:1.5,gs:1.15}}}
function fy(){let s=cfg();return s.fe/s.gs}
function snap(type,result,ids){
 let values={};
 ids.forEach(k=>{
  let el=$(k);
  values[k]=el ? el.value : '';
 });
 lastCalc={
  type,
  result,
  values,
  settings:cfg(),
  date:new Date().toISOString()
 };
}

function calcSteel(){
 let d=v('diam'),
 n=v('bars'),
 l=v('length'),
 e=v('elements'),
 kg=d*d/162;

 let out=`Section totale : ${fmt(Math.PI*d*d/4*n,1)} mm²
Masse linéique : ${fmt(kg,3)} kg/m
Longueur totale : ${fmt(n*l*e)} m
Masse totale : ${fmt(kg*n*l*e)} kg`;

 let result=$('steelResult');

 if(result){
  result.textContent=out;
 }

 snap('Aciers HA',out,['diam','bars','length','elements']);
}

function calcColumn(){

 let N=v('cn'),
 Mx=v('cmx'),
 My=v('cmy'),
 L0=v('cl0'),
 lcl=v('clc'),
 b0=v('cminb'),
 h0=v('cminh'),
 step=v('cstep'),
 rho=v('crho')/100,
 s=cfg(),
zone=$('czone').value,
combination=$('ccomb').value;

 let minSide=['IV','V','VI'].includes(zone)?30:25;

 let rpaSide=Math.max(minSide,lcl*100/20);

 let rpaRho=
 zone==='I'||zone==='II'?0.008:
 zone==='III'?0.009:0.01;

 let designRho=Math.max(rho,rpaRho);

 b0=Math.max(b0,rpaSide);
 h0=Math.max(h0,rpaSide);

 if(N<=0||L0<=0||lcl<=0||
 b0<=0||h0<=0||step<=0||
 rho<=0||s.fc<=0||fy()<=0){

  $('columnResult').textContent=
  'Vérifiez les efforts, dimensions, matériaux et pas.';

  return;
 }

 let found=null;

 // Recherche des sections candidates
 for(let b=b0;b<=100;b+=step){

  for(let h=h0;h<=120;h+=step){

   let A=b*h;

   let Ix=b*Math.pow(h,3)/12;
   let Iy=h*Math.pow(b,3)/12;

   let sigN=N*10/A;

   let sigX=Math.abs(Mx)*1e6*(h*10/2)/(Ix*1e4);
   let sigY=Math.abs(My)*1e6*(b*10/2)/(Iy*1e4);

   let sigMax=sigN+sigX+sigY;
   let sigMin=sigN-sigX-sigY;

   let slenderX=L0*100/(b*10);
   let slenderY=L0*100/(h*10);

   let As=designRho*A*100;

   let axialIndic=
   (0.35*s.fc*A*100+0.67*fy()*As)/1000;

   let ratio=sigMax/(0.6*s.fc);

   let shapeRatio=b/h;

   let shapeOK=
   shapeRatio>=0.40 &&
   shapeRatio<=2.50;

   if(
    shapeOK &&
    sigMin>=-0.2*s.fc &&
    sigMax<=0.6*s.fc &&
    axialIndic>=N*1.15 &&
    slenderX<=25 &&
    slenderY<=25
   ){

    // Critère de sélection :
    // aire minimale puis forme la plus compacte

    let compactness=
    Math.abs(Math.log(b/h));

    let candidate={
     b,h,A,
     sigN,sigX,sigY,
     sigMax,sigMin,
     As,axialIndic,
     slenderX,slenderY,
     ratio,designRho,rpaRho,
     compactness
    };

    if(
     !found ||
     candidate.A<found.A ||
     (
      candidate.A===found.A &&
      candidate.compactness<found.compactness
     )
    ){
     found=candidate;
    }
   }
  }
 }

 let out;

 if(found){

  let nbar=Math.max(
   4,
   Math.ceil(found.As/(Math.PI*16*16/4))
  );

  let asMaxCurrent=0.04*found.A*100;
  let asMaxLap=0.08*found.A*100;

  out=`SECTION PROPOSÉE (PRÉDIMENSIONNEMENT) : ${found.b} × ${found.h} cm
  Combinaison : ${combination}

Aire béton : ${fmt(found.A,1)} cm²

Zone sismique : ${zone}
Longueur libre : ${fmt(lcl)} m

Contrôle géométrique indicatif :
Dimension minimale recherchée : ${fmt(rpaSide,1)} cm
Rapport b/h : ${fmt(found.b/found.h,2)}

Armatures longitudinales :
Taux minimal utilisé : ${fmt(found.rpaRho*100,2)} %
As minimal indicatif : ${fmt(found.rpaRho*found.A,2)} cm²

Armatures retenues pour présélection :
As ≈ ${fmt(found.As,0)} mm²
Taux appliqué : ${fmt(found.designRho*100,2)} %

Limites indicatives utilisées :
4 % en zone courante : ${fmt(asMaxCurrent,0)} mm²
8 % en zone de recouvrement : ${fmt(asMaxLap,0)} mm²

Exemple de répartition :
${nbar} HA16 (à vérifier et adapter)

Sollicitations :
NEd = ${fmt(N)} kN
Mx,Ed = ${fmt(Mx)} kN.m
My,Ed = ${fmt(My)} kN.m

Contraintes élastiques simplifiées :
σN = ${fmt(found.sigN)} MPa
σMx = ${fmt(found.sigX)} MPa
σMy = ${fmt(found.sigY)} MPa
σmax = ${fmt(found.sigMax)} MPa
σmin = ${fmt(found.sigMin)} MPa

Élancements géométriques :
L0/b = ${fmt(found.slenderX)}
L0/h = ${fmt(found.slenderY)}

Capacité axiale indicative :
${fmt(found.axialIndic,0)} kN

ATTENTION :
Résultat de présélection uniquement.
Interaction complète N-M, effets du second ordre,
flambement et dispositions sismiques détaillées
à vérifier séparément.`;

 }else{

  out=`Aucune section n'a satisfait les filtres simplifiés.

Vérifiez les sollicitations, les dimensions minimales,
le pas de recherche et les paramètres matériaux.

Vous pouvez augmenter la plage de recherche
dans le code.

Une vérification réglementaire complète reste nécessaire.`;
 }

 $('columnResult').textContent=out;

 snap('Poteau',out,[
  'ccomb','czone','clc','cn','cmx','cmy',
  'cl0','cminb','cminh','cstep','crho'
 ]);

}



function chooseBars(AsRequired, width, cover){

 const diameters=[12,14,16,10,18,20,25,32];
 const cadreDia=8;
 const minClear=20;

 let best=null;

 // Largeur intérieure disponible entre les cadres
 let available=width*10-2*(cover*10+cadreDia);

 if(available<=0||AsRequired<=0)return null;

 for(let dia of diameters){

  for(let layers=1;layers<=2;layers++){

   for(let n=2;n<=12;n++){

    let n1,n2;

    if(layers===1){
     n1=n;
     n2=0;
    }else{
     n1=Math.ceil(n/2);
     n2=Math.floor(n/2);
     if(n2<2)continue;
    }

    let clear1=n1>1?
     (available-n1*dia)/(n1-1):available-dia;

    let clear2=n2>1?
     (available-n2*dia)/(n2-1):available-dia;

    let minSpacing=Math.max(minClear,dia);

    if(clear1<minSpacing)continue;
    if(layers===2&&clear2<minSpacing)continue;

    let AsProvided=n*Math.PI*dia*dia/4;

    if(AsProvided<AsRequired)continue;

    // Distance du centre de gravité des barres
    // à la face extérieure du béton
    let firstCenter=cover*10+cadreDia+dia/2;

    let secondCenter=firstCenter+dia+minSpacing;

    let centroidFromFace=layers===1?
     firstCenter:
     (n1*firstCenter+n2*secondCenter)/n;

    let candidate={
     n,
     dia,
     layers,
     n1,
     n2,
     AsProvided,
     clearSpacing:Math.min(clear1,clear2||clear1),
     centroidFromFace,
     excess:AsProvided-AsRequired
    };

    // Priorité HA12, HA14, HA16
    // Puis HA10, HA18 et diamètres supérieurs
    let rank={
     12:1,14:2,16:3,10:4,
     18:5,20:6,25:7,32:8
    };

    if(
     !best||
     rank[candidate.dia]<rank[best.dia]||
     (
      rank[candidate.dia]===rank[best.dia]&&
      candidate.layers<best.layers
     )||
     (
      rank[candidate.dia]===rank[best.dia]&&
      candidate.layers===best.layers&&
      candidate.excess<best.excess
     )
    ){
     best=candidate;
    }
   }
  }

  if(best&&best.dia===12)break;
 }

 return best;
}



function calcBeam(){

 let Mpos=Math.abs(v('bm'));
 let Mneg=Math.abs(v('bmneg'));
 let V=v('bv');
 let L=v('bl');
 let b0=v('bmin');
 let h0=v('bhmin');
 let step=v('bstep');
 let c=v('cover');
 let tau=v('btauc');

 let s=cfg();
 let zone=$('bzone').value;
 let combination=$('bcomb').value;
 let wall=$('bwall').value==='yes';

 const cadreDia=8;
 const muLim=0.186;

 let minWidth=['IV','V','VI'].includes(zone)?25:20;
 let minHeight=wall?20:30;

 b0=Math.max(b0,minWidth);
 h0=Math.max(h0,minHeight);

 let minWidthUsed=b0;
 let minHeightUsed=h0;

 if(
  (Mpos===0&&Mneg===0)||
  V<0||L<=0||
  b0<=0||h0<=0||step<=0||
  c<0||tau<=0||
  !Number.isFinite(Mpos)||
  !Number.isFinite(Mneg)||
  !Number.isFinite(V)||
  fy()<=0||s.fc<=0||s.gb<=0
 ){

  $('beamResult').textContent=
  'Vérifiez les données saisies.';

  return;
 }

 let fyd=fy();
 let fcd=s.fc/s.gb;

 let found=null;

 // Calcul des armatures d'une face
 function calculateFace(M,b,h){

  let firstD=h-(c+cadreDia/10+0.6);
  let d=firstD;
  let barsT=null;
  let barsC=null;
  let AsT=0;
  let AsC=0;
  let Mlim=0;

  let Ac=b*h*100;
  let AsMinFace=0.005*Ac/2;

  // Itérations pour tenir compte de la position réelle des barres
  for(let k=0;k<6;k++){

   let dp=barsC?
    barsC.centroidFromFace/10:
    c+cadreDia/10+0.6;

   if(d<=dp||d<=0)return null;

   let z=0.9*d;

   Mlim=muLim*b*10*Math.pow(d*10,2)*fcd;

   if(M<=Mlim){

    AsC=0;
    AsT=M/(0.87*fyd*z*10);

   }else{

    AsC=(M-Mlim)/(fyd*(d-dp)*10);

    AsT=
     Mlim/(0.87*fyd*z*10)+AsC;
   }

   AsT=Math.max(AsT,AsMinFace);

   barsT=chooseBars(AsT,b,c);

   if(!barsT)return null;

   if(AsC>0){

    barsC=chooseBars(AsC,b,c);

    if(!barsC)return null;

   }else{

    barsC=null;
   }

   let newD=h-barsT.centroidFromFace/10;

   if(Math.abs(newD-d)<0.01){
    d=newD;
    break;
   }

   d=newD;
  }

  if(!barsT)return null;

  let dp=barsC?
   barsC.centroidFromFace/10:
   c+cadreDia/10+0.6;

  let z=0.9*d;

  Mlim=muLim*b*10*Math.pow(d*10,2)*fcd;

  if(M<=Mlim){
   AsC=0;
   AsT=M/(0.87*fyd*z*10);
  }else{
   AsC=(M-Mlim)/(fyd*(d-dp)*10);
   AsT=Mlim/(0.87*fyd*z*10)+AsC;
  }

  AsT=Math.max(AsT,AsMinFace);

  barsT=chooseBars(AsT,b,c);

  if(!barsT)return null;

  if(AsC>0){
   barsC=chooseBars(AsC,b,c);
   if(!barsC)return null;
  }else{
   barsC=null;
  }

  return{
   d,dp,z,
   AsT,AsC,
   barsT,barsC,
   Mlim
  };
 }

 for(let b=b0;b<=80;b+=step){

  for(let h=h0;h<=120;h+=step){

   let minDepth=L*100/16;

   if(h<minDepth)continue;

   let pos=calculateFace(Mpos*1e6,b,h);
   let neg=calculateFace(Mneg*1e6,b,h);

   if(!pos||!neg)continue;

   let tauEd=V*1000/(b*10*Math.min(pos.d,neg.d)*10);

   let AswS=
    V*1000/(0.9*Math.min(pos.d,neg.d)*10*fyd);

   let Ac=b*h*100;

   let AsMinTotal=0.005*Ac;

   let AsTotal=
    pos.barsT.AsProvided+
    neg.barsT.AsProvided+
    (pos.barsC?pos.barsC.AsProvided:0)+
    (neg.barsC?neg.barsC.AsProvided:0);

   let rhoBrut=AsTotal/Ac;

   let shapeRatio=h/b;

   if(
    shapeRatio<1||
    shapeRatio>4||
    tauEd>tau||
    rhoBrut>0.04
   )continue;

   let candidate={
    b,h,Ac,
    pos,neg,
    AsMinTotal,
    AsTotal,
    rhoBrut,
    tauEd,
    AswS,
    area:b*h,
    compactness:Math.abs(Math.log(h/b))
   };

   if(
    !found||
    candidate.area<found.area||
    (
     candidate.area===found.area&&
     candidate.AsTotal<found.AsTotal
    )
   ){
    found=candidate;
   }
  }
 }

 function barText(bars){

  if(!bars)return 'Non nécessaires';

  let text=
   `${bars.n} HA${bars.dia} = ${fmt(bars.AsProvided/100,2)} cm²`;

  if(bars.layers===2){
   text+=`\n2 nappes : ${bars.n1}+${bars.n2} barres`;
  }else{
   text+='\n1 nappe';
  }

  text+=`\nEspacement libre horizontal : ${fmt(bars.clearSpacing,1)} mm`;

  return text;
 }

 let out;

 if(found){

  let spacing=found.AswS>0?
   Math.floor((2*Math.PI*8*8/4)/found.AswS/10):20;

  spacing=Math.max(5,Math.min(20,spacing));

  out=`SECTION PROPOSÉE (PRÉDIMENSIONNEMENT) :
${found.b} × ${found.h} cm

Combinaison : ${combination}
Zone sismique : ${zone}
Contreventement par voiles : ${wall?'oui':'non'}

AIRE BÉTON :
${fmt(found.Ac/100,1)} cm²

GÉOMÉTRIE :
Hauteur utile positive d+ : ${fmt(found.pos.d)} cm
Hauteur utile négative d- : ${fmt(found.neg.d)} cm

ARMATURES INFÉRIEURES :
Moment positif M+
As théorique : ${fmt(found.pos.AsT/100,2)} cm²
As fourni : ${fmt(found.pos.barsT.AsProvided/100,2)} cm²

Disposition :
${barText(found.pos.barsT)}

ARMATURES SUPÉRIEURES :
Moment négatif M-
As théorique : ${fmt(found.neg.AsT/100,2)} cm²
As fourni : ${fmt(found.neg.barsT.AsProvided/100,2)} cm²

Disposition :
${barText(found.neg.barsT)}

ARMATURES COMPRIMÉES :
Pour M+ :
As : ${fmt(found.pos.AsC/100,2)} cm²
${barText(found.pos.barsC)}

Pour M- :
As : ${fmt(found.neg.AsC/100,2)} cm²
${barText(found.neg.barsC)}

ARMATURES MINIMALES INDICATIVES :
As minimum total : ${fmt(found.AsMinTotal/100,2)} cm²

TAUX TOTAL :
${fmt(found.rhoBrut*100,2)} %

CISAILLEMENT :
τEd : ${fmt(found.tauEd)} MPa
Limite cible : ${fmt(tau)} MPa
Asw/s : ${fmt(found.AswS,3)} mm²/mm

Exemple indicatif :
2 HA8 espacés de ${spacing} cm

ATTENTION :
Prédimensionnement simplifié uniquement.
Vérifier la compatibilité des déformations,
la résistance en flexion, le cisaillement,
les espacements horizontaux et verticaux,
les ancrages, recouvrements, torsion,
flèche, fissuration et dispositions RPA 2024.

Ce résultat ne constitue pas une validation réglementaire.`;

 }else{

  out=`Aucune section n'a satisfait les filtres.

Augmentez les dimensions initiales ou vérifiez
les sollicitations, les paramètres et les
possibilités de disposition des armatures.`;
 }

 $('beamResult').textContent=out;

 snap('Poutre',out,[
  'bcomb','bzone','bwall',
  'bm','bmneg','bv','bl',
  'bmin','bhmin','bstep',
  'cover','btauc'
 ]);

}


function recs(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}}
function saveCurrent(type){
 if(type==='Aciers HA')calcSteel();if(type==='Poteau')calcColumn();if(type==='Poutre')calcBeam();
 if(!lastCalc){alert('Effectuez un calcul avant l’enregistrement.');return}
 let a=recs();a.unshift({id:Date.now(),project:$('projectName').value.trim()||'Projet sans nom',name:$('calcName').value.trim()||lastCalc.type+' — '+new Date().toLocaleString('fr-FR'),date:new Date().toISOString(),...lastCalc});
 localStorage.setItem(KEY,JSON.stringify(a));render();alert('Calcul enregistré localement.');
}
function render(){
 let a=recs(),box=$('historyList');
 if(!box)return;

 box.innerHTML='';

 if(a.length===0){
  box.textContent='Aucun calcul enregistré.';
  return;
 }

 a.forEach(r=>{
  let d=document.createElement('div');
  d.className='history-item';

  let t=document.createElement('strong');
  t.textContent=r.name;

  let m=document.createElement('p');
  m.className='small';
  m.textContent=r.project+' · '+new Date(r.date).toLocaleString('fr-FR')+' · '+r.type;

  let z=document.createElement('pre');
  z.style.whiteSpace='pre-wrap';
  z.textContent=r.result;

  let o=document.createElement('button');
  o.textContent='Rouvrir / modifier';
  o.onclick=()=>load(r.id);

  let p=document.createElement('button');
  p.className='action';
  p.textContent='PDF';
  p.onclick=()=>{load(r.id);printPDF()};

  let x=document.createElement('button');
  x.className='danger';
  x.textContent='Supprimer';
  x.onclick=()=>{
   if(confirm('Supprimer ce calcul ?')){
    localStorage.setItem(KEY,JSON.stringify(recs().filter(q=>q.id!==r.id)));
    render();
   }
  };

  d.append(t,m,z,o,p,x);
  box.append(d);
 });
}
function load(id){let r=recs().find(q=>q.id===id);if(!r)return;Object.entries(r.values||{}).forEach(([k,val])=>{if($(k))$(k).value=val});if(r.settings)localStorage.setItem(SET,JSON.stringify(r.settings));loadSettings();$('projectName').value=r.project;$('calcName').value=r.name;tab(r.type==='Poteau'?'column':r.type==='Poutre'?'beam':'steel');if(r.type==='Poteau')calcColumn();else if(r.type==='Poutre')calcBeam();else calcSteel()}

function saveSettings(){

 let s={
  fc:v('fc'),
  fe:v('fe'),
  gb:v('gb'),
  gs:v('gs')
 };

 if(
  !Number.isFinite(s.fc)||s.fc<=0||
  !Number.isFinite(s.fe)||s.fe<=0||
  !Number.isFinite(s.gb)||s.gb<=0||
  !Number.isFinite(s.gs)||s.gs<=0
 ){

  alert('Vérifiez les paramètres matériaux. Toutes les valeurs doivent être positives.');

  return;
 }

 localStorage.setItem(SET,JSON.stringify(s));

 $('settingsMsg').textContent=
 'Paramètres enregistrés. fcd = '+
 fmt(s.fc/s.gb,2)+
 ' MPa ; fyd = '+
 fmt(s.fe/s.gs,2)+
 ' MPa.';
}

async function printPDF(){

 if(!lastCalc){
  alert('Effectuez ou rouvrez un calcul avant de créer le PDF.');
  return;
 }

 if(!window.jspdf || !window.jspdf.jsPDF){
  alert('La bibliothèque PDF est introuvable. Vérifiez son chargement.');
  return;
 }

 const { jsPDF } = window.jspdf;
 const doc = new jsPDF({
  orientation:'portrait',
  unit:'mm',
  format:'a4'
 });

 const projectEl=$('projectName');
 const calcEl=$('calcName');

 const project=projectEl?.value.trim() || 'Projet sans nom';
 const name=calcEl?.value.trim() || lastCalc.type;
 const date=new Date(lastCalc.date || Date.now()).toLocaleString('fr-FR');

 const settings=lastCalc.settings || cfg();
 const params=lastCalc.values || {};

 const pageWidth=210;
 const margin=15;
 const contentWidth=pageWidth-margin*2;
 let y=20;

 function checkPage(height=10){
  if(y+height>280){
   doc.addPage();
   y=20;
  }
 }

 function addTitle(text){
  checkPage(12);
  doc.setFont('helvetica','bold');
  doc.setFontSize(13);
  doc.text(text,margin,y);
  y+=8;
 }

 function addText(text){
  doc.setFont('helvetica','normal');
  doc.setFontSize(10);

  const lines=doc.splitTextToSize(
   String(text ?? ''),
   contentWidth
  );

  lines.forEach(line=>{
   checkPage(6);
   doc.text(line,margin,y);
   y+=5;
  });

  y+=3;
 }

 // En-tête
 doc.setFillColor(18,52,90);
 doc.rect(0,0,pageWidth,35,'F');

 doc.setTextColor(255,255,255);
 doc.setFont('helvetica','bold');
 doc.setFontSize(19);
 doc.text('IDEA SECTION',margin,16);

 doc.setFont('helvetica','normal');
 doc.setFontSize(11);
 doc.text('FICHE DE CALCUL - VERSION 4.3',margin,25);

 doc.setTextColor(30,40,50);
 y=45;

 // Informations générales
 addTitle('1. INFORMATIONS GENERALES');
 addText('Projet : '+project);
 addText('Calcul : '+name);
 addText('Type : '+lastCalc.type);
 addText('Date : '+date);

 // Données saisies
 addTitle('2. DONNEES SAISIES');

 Object.entries(params).forEach(([key,value])=>{
  addText(key+' : '+value);
 });

 // Matériaux
 addTitle('3. PARAMETRES MATERIAUX');

 addText('fc28 = '+settings.fc+' MPa');
 addText('fe = '+settings.fe+' MPa');
 addText('Gamma beton = '+settings.gb);
 addText('Gamma acier = '+settings.gs);
 addText(
  'fyd indicatif = '+
  (settings.fe/settings.gs).toFixed(2)+' MPa'
 );

 // Résultats
 addTitle('4. RESULTATS DU CALCUL');
 addText(lastCalc.result || 'Aucun resultat disponible');

 // Réserve technique
 addTitle('5. RESERVE TECHNIQUE');

 addText(
  'Resultat de predimensionnement et d aide au calcul. '+
  'Ne constitue pas une note de calcul reglementaire certifiee. '+
  'Les hypotheses, combinaisons, stabilite, dispositions '+
  'constructives et textes applicables doivent etre verifies '+
  'par l ingenieur responsable.'
 );

 // Pied de page
 const totalPages=doc.internal.getNumberOfPages();

 for(let i=1;i<=totalPages;i++){
  doc.setPage(i);
  doc.setFontSize(8);
  doc.setTextColor(120,120,120);
  doc.text(
   'IDEA SECTION - Page '+i+'/'+totalPages,
   pageWidth/2,
   290,
   {align:'center'}
  );
 }

 const filename='IDEA_SECTION_'+
  project.replace(/[^a-z0-9]/gi,'_')+
  '.pdf';

if (window.Capacitor && window.Capacitor.isNativePlatform()) {
  if(typeof window.savePdfNative==='function'){
   await window.savePdfNative(doc,filename);
  }else{
   alert('Module PDF natif indisponible.');
  }
} else {
  doc.save(filename);
}
}
function exportJSON(){let data={app:'IDEA SECTION',version:'4.3',settings:cfg(),records:recs()},blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='idea_section_sauvegarde.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function importJSON(e){let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{try{let d=JSON.parse(r.result);if(!Array.isArray(d.records))throw 0;localStorage.setItem(KEY,JSON.stringify(d.records));if(d.settings)localStorage.setItem(SET,JSON.stringify(d.settings));loadSettings();render();alert('Sauvegarde importée.')}catch(_){alert('Fichier JSON invalide.')}};r.readAsText(f);e.target.value=''}
function clearAll(){if(confirm('Supprimer définitivement tout l’historique local ?')){localStorage.removeItem(KEY);render()}}
function tab(id){document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id===id));document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));if(id==='history')render()}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
function loadSettings(){let s=cfg();Object.keys(s).forEach(k=>{if($(k))$(k).value=s[k]})}
document.addEventListener('DOMContentLoaded',()=>{
 const steelTable=document.getElementById('steelTable');
 if(steelTable){
  steelTable.innerHTML='<table><tr><th>Ø (mm)</th><th>kg/m</th><th>Ø (mm)</th><th>kg/m</th></tr>'+Array.from({length:7},(_,i)=>`<tr><td>${ds[i]}</td><td>${fmt(ds[i]**2/162,3)}</td><td>${ds[i+7]}</td><td>${fmt(ds[i+7]**2/162,3)}</td></tr>`).join('')+'</table>';
 }
});
loadSettings();render();calcSteel();

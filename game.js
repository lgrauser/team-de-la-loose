/* Team de la Loose : logique, rendu, entrées, son et écrans.
   Unité de terrain : « u ». L'aire du terrain vaut toujours 360000 u². */
(()=>{'use strict';
const S=window.Sprites,$=i=>document.getElementById(i),TAU=Math.PI*2,H=Math.hypot;
if(!S){$('carte').innerHTML='<div class="corps"><h2>Il manque les combinaisons.</h2><p>Le fichier sprites.js ne s’est pas chargé. Rechargez la page.</p></div>';return}
const borne=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,fmt=n=>Math.round(n).toLocaleString('fr-FR'),plur=(n,un,des)=>n<2?un:des,signe=n=>(n<0?'−':'+')+fmt(Math.abs(n));
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mq=matchMedia('(prefers-reduced-motion:reduce)');let calme=mq.matches;mq.addEventListener?.('change',()=>{calme=mq.matches});
const memo={get(k,d){try{return JSON.parse(localStorage.getItem('loose-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('loose-'+k,JSON.stringify(v))}catch{}}};

/* ---------- Réglages ---------- */
const DT=1/120,RAYON=24,AIRE_MIN=5000,SLOW=.35,SLOW_MAX=2.5,MAX_MERG=12,MAX_MENACES=10,ESSOUFFLE=[2.6,1.6],SONNE=3,COUT_CACTUS=500;
const HEROS=[
 {id:'presque',nom:'Capitaine Presque',D:400,k:2.4,c:'#37a3ea',dit:['Quelqu’un a vu mes lunettes ?','J’ai glissé, mais avec style.','Presque !']},
 {id:'mouais',nom:'Lady Mouais',D:320,v:780,c:'#e0508f',dit:['C’était voulu.','Mouais.','J’ai vu pire. Hier.']},
 {id:'oups',nom:'Docteur Oups',D:240,v:660,c:'#a94fb0',dit:['Oups.','On avait dit à trois !','Atterrissage maîtrisé.']}
];
const DEPART=[[-120,40],[0,70],[120,40]],PAIRES=[[0,1],[1,2],[2,0]];
const R={pigeon:16,trot:18,cactus:20,crabe:18,impec:28};
const MANCHES=[
 {nom:'L’apéro',sous:'Protégez les merguez.',d:32,v:[[0,'pigeon',2],[5,'pigeon',3],[11,'pigeon',3],[16,'pigeon',2],[17.5,'pigeon',3],[23,'pigeon',4]]},
 {nom:'Le frein à main',sous:'Barbecue sans freins. Laissez les cactus dehors.',d:36,v:[[0,'pigeon',3],[4,'trot',1],[8,'pigeon',4],[10,'cactus',2],[14,'trot',2],[17,'pigeon',3],[20,'cactus',2],[22,'pigeon',4],[26,'trot',2],[28,'pigeon',3]]},
 {nom:'Le coup de feu',sous:'Des crabes à ciseaux. Pourquoi pas.',d:36,v:[[0,'pigeon',5],[3,'crabe',1],[7,'trot',2],[10,'pigeon',5],[12,'cactus',2],[15,'crabe',1],[18,'pigeon',4],[21,'trot',2],[25,'pigeon',5],[27,'cactus',2],[30,'trot',2]]},
 {nom:'Professeur Impec',sous:'Le Professeur Impec arrive. Coiffé.',d:32,v:[[2,'pigeon',4],[9,'pigeon',4],[16,'pigeon',5],[20,'trot',1],[23,'pigeon',4]]}
];
const T_PIGEON=[8,7,5.7,6],T_TROT=[4,4,3.4,3.4];
const BONUS={
 elastique:['Élastique de rechange','Les élastiques s’allongent. Le triangle aussi.'],
 merguez:['Merguez de secours','Deux merguez de plus, trouvées dans une poche.'],
 voix:['Grosse voix','ASSEMBLE attrape aussi ce qui traîne juste à côté.'],
 honte:['Mauvaise réputation','La jauge de Loose démarre à 60 %.']
};
const CHOIX=[null,['elastique','merguez'],['voix','merguez'],['honte','merguez']];
const RANGS=[[10000,'Loose régionale'],[21000,'Loose olympique'],[35000,'Presque compétents'],[1e9,'Ça suffit, vous allez réussir']];
const PHRASES=['Belle répétition.','C’est un début.','Mieux que d’habitude.','Attention, talent !','Qui les a formés ?!','QUI ÊTES-VOUS ?!'];

/* ---------- État ---------- */
let noms=memo.get('noms',[]);if(!Array.isArray(noms))noms=[];
let record=+memo.get('record',0)||0,mode='menu',avant='jeu',fige=false,surplus=0;
let alea=mulberry(1),G,claque=-9;const va=mulberry(Date.now()|0); // hasard du jeu, hasard des effets
const nom=k=>String(noms[k]||'').trim().slice(0,18)||HEROS[k].nom;
const T={haut:24,x:0,y:56,l:390,h:644,U:1,FW:600,FH:600,K:2,W:390,H:800,hud:56};

const parY=y=>borne(y,T.haut,T.FH-RAYON); // tête sous le bandeau, pieds dans le terrain
function partie(){
 G={manche:1,t:0,reel:0,score:0,merguez:10,perdues:0,loose:0,bonus:[],choix:[],B:{x:T.FW/2,y:T.FH/2},L:340,coupe:null,
  h:HEROS.map((p,k)=>({k,x:0,y:0,etat:'pret',dx:0,dy:0,reste:0,total:0,touches:new Set,repos:9})),m:[],boss:null,num:1,pose:atterrit,rebond:()=>son.rebond(),repare:(a,b)=>{claque=horloge;son.prise();flotte((a.x+b.x)/2,(a.y+b.y)/2-30,'Nœud refait !',18,'#86d6ff')},lent:SLOW_MAX,
  vague:0,annoncee:null,decale:0,bord:-1,froid:0,sonne:0,anim:null,arret:0,finT:0,hf:0,
  tuto:null,rang:null,victoire:null,nouveau:false,st:{meilleur:0,cactus:0,coupes:0,highfives:0,lancers:0,assembles:0}};
 placer()
}
function placer(){G.h.forEach((o,k)=>{o.x=borne(G.B.x+DEPART[k][0],RAYON,T.FW-RAYON);o.y=parY(G.B.y+DEPART[k][1]);o.etat='pret';o.reste=0;o.repos=9;o.file=null})}

/* ---------- Corps : héros et élastiques. La même fonction sert au jeu et à l'aperçu. ---------- */
function pasCorps(C,dt){
 const h=C.h;
 if(C.coupe){const a=h[C.coupe.i],b=h[C.coupe.j];C.coupe.reste-=dt;if(C.coupe.reste<=0||H(a.x-b.x,a.y-b.y)<60){C.coupe=null;C.repare?.(a,b)}}
 for(const o of h){
  if(o.etat!=='vol')continue;
  const p=HEROS[o.k],d=Math.min((p.k?p.k*o.reste:p.v)*dt,o.reste);o.reste-=d;o.x+=o.dx*d;o.y+=o.dy*d;
  let b=false;
  if(o.x<RAYON||o.x>T.FW-RAYON){o.dx*=-1;o.x=borne(o.x,RAYON,T.FW-RAYON);b=true}
  if(o.y<T.haut||o.y>T.FH-RAYON){o.dy*=-1;o.y=parY(o.y);b=true}
  if(b)C.rebond?.(o);
  if(o.reste<(p.k?8:.001)){o.reste=0;o.etat='pret';C.pose?.(o)}
 }
 for(let n=0;n<3;n++)for(const [i,j] of PAIRES){
  if(C.coupe&&(C.coupe.i===i&&C.coupe.j===j||C.coupe.i===j&&C.coupe.j===i))continue;
  const a=h[i],b=h[j],d=H(b.x-a.x,b.y-a.y);if(d<=C.L)continue;
  const e=d-C.L,ux=(b.x-a.x)/d,uy=(b.y-a.y)/d,va=a.etat==='vol',vb=b.etat==='vol',part=va===vb?.5:va?.25:.75;
  a.x+=ux*e*part;a.y+=uy*e*part;b.x-=ux*e*(1-part);b.y-=uy*e*(1-part)
 }
 for(const o of h){o.x=borne(o.x,RAYON,T.FW-RAYON);o.y=parY(o.y)}
}
// En apprentissage, un lancer correct est corrigé pour arriver pile au bon endroit.
function corrige(k,dx,dy){
 if(!G.tuto)return[dx,dy,true];
 const ok=k===1&&dy<0&&H(dx,dy)>=60&&Math.abs(dx)<=Math.tan(50*Math.PI/180)*-dy;
 return ok?[G.B.x-G.h[1].x,G.B.y-110-G.h[1].y,true]:[dx,dy,false]
}
function prepare(o,dx,dy){const d=H(dx,dy)||1,q=Math.min(d,HEROS[o.k].D);o.dx=dx/d;o.dy=dy/d;o.reste=o.total=q;o.etat='vol'}
function apercu(k,dx,dy){
 [dx,dy]=corrige(k,dx,dy);
 const C={L:G.L,coupe:G.coupe&&{...G.coupe},h:G.h.map(o=>({k:o.k,x:o.x,y:o.y,etat:o.etat==='vol'?'vol':'pret',dx:o.dx,dy:o.dy,reste:o.reste}))},o=C.h[k],pts=[];
 prepare(o,dx,dy);let x=o.x,y=o.y,s=0;
 for(let i=0;i<480&&C.h.some(a=>a.etat==='vol');i++){pasCorps(C,DT);s+=H(o.x-x,o.y-y);x=o.x;y=o.y;if(s>=24){s-=24;pts.push([x,y])}}
 return{pts,h:C.h.map(a=>[a.x,a.y])}
}

/* ---------- Lancer ---------- */
const enJeu=()=>mode==='jeu'||mode==='tuto';
const peutLancer=k=>enJeu()&&!G.anim&&G.sonne<=0&&!G.finT&&!!G.h[k]&&(G.h[k].etat==='pret'||G.h[k].etat==='vise')&&(!G.tuto||k===1&&G.tuto.phase===0);
function lance(k,dx,dy){
 if(!peutLancer(k)||!isFinite(dx)||!isFinite(dy)||H(dx,dy)<.15*HEROS[k].D-1e-6)return false;
 const o=G.h[k];let ok;[dx,dy,ok]=corrige(k,dx,dy);prepare(o,dx,dy);
 o.touches.clear();o.touche=0;o.x0=o.x;o.y0=o.y;o.file=null;if(G.tuto)G.tuto.ok=ok;
 G.lent=SLOW_MAX;G.st.lancers++;const p=o.total/HEROS[k].D;son.lacher(p);poussiere(o.x,o.y,5+p*8,-o.dx,-o.dy);return true
}
function atterrit(o){
 o.repos=0;if(clavier&&sel===o.k&&!rot&&!visee)angle=versCible(o.k);const p=HEROS[o.k];poussiere(o.x,o.y,6);
 if(o.k===2){
  son.plat();ajoute({t:'anneau',x:o.x,y:o.y,r:115,d:.35,c:'#ff93bd'});secoue(4,.18);
  if(!G.tuto)for(const e of G.m){
   const d=H(e.x-o.x,e.y-o.y);if(d>115||e.type==='impec')continue;
   o.touche++;const ux=d?(e.x-o.x)/d:o.dx,uy=d?(e.y-o.y)/d:o.dy;
   if(e.type==='crabe')retourne(e);pousse(e,ux,uy,e.type==='cactus'?90:60)
  }
 }else son.pas();
 if(G.tuto){if(G.tuto.ok){G.tuto.phase=1;dire(1,'Voilà. C’était voulu.',true)}else{G.tuto.retour=true;o.etat='assemble';G.tuto.msg='Vers le haut !'}return}
 if(!o.touche&&G.hf<=0&&H(o.x-o.x0,o.y-o.y0)>40){
  const c=G.h.find(a=>a!==o&&H(a.x-o.x,a.y-o.y)<60);
  if(c){G.hf=6;G.st.highfives++;G.score+=50;honte(5);flotte((c.x+o.x)/2,(c.y+o.y)/2-70,'High five raté +50',18,'#fff');son.clap();return}
 }
 if(va()<.22)dire(o.k,p.dit[va()*3|0])
}
function pousse(e,ux,uy,d,doux){e.px=ux*d;e.py=uy*d;e.pt=.2;if(e.type==='pigeon'&&e.etat==='pique'){e.etat='entre';e.repas=doux?e.p:0}}
function retourne(e){if(e.etat!=='retourne'){e.suite=e.etat;e.etat='retourne'}e.p=4}
function honte(n){const a=G.loose;G.loose=Math.min(100,a+n);if(a<100&&G.loose===100){son.jauge();dis('Jauge de Loose pleine : méga-loose prêt.')}}

/* ---------- Capture ---------- */
const aire=h=>Math.abs((h[1].x-h[0].x)*(h[2].y-h[0].y)-(h[2].x-h[0].x)*(h[1].y-h[0].y))/2;
function dedans(h,x,y,tol){
 let pos=0,neg=0,dm=1e9;
 for(const [i,j] of PAIRES){const a=h[i],b=h[j],ex=b.x-a.x,ey=b.y-a.y,c=ex*(y-a.y)-ey*(x-a.x);if(c>0)pos++;else if(c<0)neg++;
  const u=borne(((x-a.x)*ex+(y-a.y)*ey)/(ex*ex+ey*ey||1),0,1);dm=Math.min(dm,H(a.x+ex*u-x,a.y+ey*u-y))}
 return!(pos&&neg)&&pos+neg>0||dm<=tol
}
const centre=h=>({x:(h[0].x+h[1].x+h[2].x)/3,y:(h[0].y+h[1].y+h[2].y)/3});
function evalue(){
 const mega=G.loose>=100&&!G.tuto,c=centre(G.h),tri=mega?G.h.map(o=>({x:c.x+(o.x-c.x)*1.6,y:c.y+(o.y-c.y)*1.6})):G.h,tol=G.bonus.includes('voix')?14:0;
 const dans=G.m.filter(e=>e.etat!=='cache'&&e.x>=0&&e.x<=T.FW&&e.y>=0&&e.y<=T.FH&&dedans(tri,e.x,e.y,e.r/2+tol));
 return{mega,c,tri,aire:aire(G.h),dans,prises:dans.filter(e=>e.type!=='cactus'),cactus:dans.filter(e=>e.type==='cactus')}
}
function bouton(ev=evalue()){
 const mega=ev.mega,t=mega?'MÉGA-LOOSE !':'ASSEMBLE !';
 if(!enJeu()&&mode!=='pause')return[t,false,mega];
 if(G.coupe)return['Élastique coupé !',false,false];
 if(G.sonne>0)return['Aïe aïe aïe...',false,false];
 if(G.froid>0&&G.essouffle)return['On souffle...',false,false];
 if(G.anim||G.froid>0||G.finT||G.tuto&&(G.tuto.fin||!G.tuto.phase))return[t,false,mega];
 if(!mega&&ev.aire<AIRE_MIN)return['Écartez-vous !',false,false];
 return[t,mode!=='pause',mega]
}
const valeur=ev=>ev.cactus.length&&!ev.mega?-COUT_CACTUS*ev.cactus.length:100*ev.prises.length**2;
function assemble(){
 if(!enJeu())return false;
 const ev=evalue(),b=bouton(ev);if(!b[1]){son.non();return false}
 const cac=ev.cactus.length,puni=cac>0&&!ev.mega;
 if(puni){ev.dans=ev.cactus;ev.prises=[]} // piqués, ils lâchent tout : les voleurs continuent
 const n=ev.prises.length,vol=G.h.some(o=>o.etat==='vol');
 let pts=valeur(ev),imp=false;if(vol&&n&&!puni)pts+=100;
 G.st.assembles++;G.st.meilleur=Math.max(G.st.meilleur,n);G.essouffle=!puni&&n<2&&!ev.mega&&!G.tuto&&!ev.prises.some(e=>e.type==='impec');G.froid=G.essouffle?ESSOUFFLE[n]:.7;
 if(ev.mega)G.loose=0;else if(!n&&!cac)honte(10);
 for(const e of ev.dans){
  if(e.type==='impec'){
   imp=true;pts+=1000;e.vie--;e.a+=3;e.etat='cache';e.p=2.5;if(e.porte){e.porte--;rend()}
   if(!e.vie){while(e.porte){e.porte--;rend()}victoire()}
  }else{if(e.porte){e.porte=false;rend()}}
 }
 if(puni){G.sonne=SONNE;G.st.cactus+=cac;honte(10);if(G.merguez>0){G.merguez--;G.perdues++;bat('perd');flotte(ev.c.x,ev.c.y+82,'1 merguez piétinée',18,'#ff93bd',1.8,.5)}}
 G.score=Math.max(0,G.score+pts);const pris=ev.dans.map(e=>({type:e.type,x:e.x,y:e.y,x0:e.x,y0:e.y,vie:e.vie}));
 G.m=G.m.filter(e=>e.type==='impec'?e.vie>0:!ev.dans.includes(e));if(G.boss&&!G.boss.vie)G.boss=null;
 G.h.forEach(o=>{const d=H(o.x-ev.c.x,o.y-ev.c.y);o.ax=o.x;o.ay=o.y;o.ux=d>1?(o.x-ev.c.x)/d:Math.cos(o.k*2.1+2.6);o.uy=d>1?(o.y-ev.c.y)/d:Math.sin(o.k*2.1+2.6);o.etat='assemble';o.reste=0});
 titre=null;G.arret=calme?0:.08;G.anim={t:0,c:ev.c,pris,n,cac,puni,mega:ev.mega,imp,vol:vol&&n>0,pts,choc:false};
 son.assemble(ev.mega);ajoute({t:'cri',d:.7,x:ev.c.x,y:ev.c.y});if(G.tuto&&n===3)G.tuto.fin=1.1;return true
}
const rend=()=>{G.merguez=Math.min(MAX_MERG,G.merguez+1);bat('gagne')};
function choc(){
 const a=G.anim,c=a.c;a.choc=true;secoue(a.mega?10:6,.25);son.bonk();etoiles(c.x,c.y,6+a.n*2);
 ajoute({t:'bonk',x:c.x,y:c.y,d:.5});
 a.pris.forEach((e,i)=>{const g=TAU*(i+.5)/a.pris.length-Math.PI/2+.3;ajoute({t:'fier',type:e.type,vie:e.vie,x:c.x,y:c.y,vx:Math.cos(g)*420,vy:Math.sin(g)*300-60,d:1.2})});
 const ph=a.imp?'Décoiffé !':a.puni?'Câlin déconseillé.':a.mega?'MÉGA-LOOSE !':PHRASES[Math.min(5,a.n)];
 flotte(c.x,c.y-96,ph,a.n>2||a.imp?28:22,'#fff',1.6,.38);if(a.vol)flotte(c.x,c.y+82,'En plein vol !',19,'#86d6ff',1.4,.2);
 if(a.pts)flotte(c.x,c.y+50,signe(a.pts),a.n>2?40:30,a.pts<0?'#ff8f9b':'#ffd52e',1.4);
 if(a.n)son.arpege(a.n);if(a.puni)son.aie();dis(ph+(a.pts?(a.pts<0?' Moins ':' Plus ')+Math.abs(a.pts)+' points.':''))
}
function victoire(){
 G.finT=1.5;G.victoire=true;son.gagne();
 for(const e of G.m){if(e.type==='impec')continue;if(e.porte)rend();ajoute({t:'fier',type:e.type,x:e.x,y:e.y,vx:(e.x<T.FW/2?-1:1)*260,vy:-60,d:1.2})}
 G.m=G.m.filter(e=>e.type==='impec');annonce('','Décoiffé !','Il demande où acheter la combinaison.',1.5)
}

/* ---------- Menaces ---------- */
function naissance(type,x,y,plus){const e={id:G.num++,type,x,y,r:R[type],etat:'entre',porte:false,v:0,tx:0,ty:0,ox:0,oy:0,p:0,pt:0,dir:x>T.FW/2?-1:1,...plus};G.m.push(e);return e}
const sortie=(e,ux,uy)=>{const qx=ux?((ux>0?T.FW-e.x:-e.x)/ux):1e9,qy=uy?((uy>0?T.FH-e.y:-e.y)/uy):1e9,q=Math.max(1,Math.min(Math.max(0,qx),Math.max(0,qy)))+25;e.tx=e.x+ux*q;e.ty=e.y+uy*q;return q};
function envol(e){const o=[[-30,e.y],[T.FW+30,e.y],[e.x,-30],[e.x,T.FH+30]][alea()*4|0];[e.tx,e.ty]=o;e.etat='sort';e.v=Math.max(30,H(o[0]-e.x,o[1]-e.y)/5)}
function apparait(v){
 const {type,n,bord,p}=v,B=G.B;
 for(let j=0;j<n;j++){
  if(G.m.filter(e=>e.type!=='impec').length>=MAX_MENACES)break;
  if((type==='cactus'||type==='crabe')&&G.m.filter(e=>e.type===type).length>=2)break;
  const k=(j-(n-1)/2)*34;let x=bord===0?-20:bord===1?T.FW+20:borne(T.FW*p+k,10,T.FW-10),y=bord===2?-20:bord===3?T.FH+20:borne(T.FH*p+k,10,T.FH-10);
  if(type==='trot'&&j%2){x=T.FW-x;y=T.FH-y}
  const e=naissance(type,x,y,{ox:(j-(n-1)/2)*26,oy:j%2?11:-11});
  if(type==='pigeon')e.v=H(x-B.x-e.ox,y-B.y-e.oy)/T_PIGEON[G.manche-1];
  else if(type==='trot')e.v=H(x-B.x,y-B.y)/T_TROT[G.manche-1];
  else if(type==='cactus'){e.etat='traverse';const s=alea()<.5?90:-90,d=H(B.x-x,B.y-y)||1,px=B.x-(B.y-y)/d*s-x,py=B.y+(B.x-x)/d*s-y,q=H(px,py);e.x+=px/q*21;e.y+=py/q*21;e.v=(sortie(e,px/q,py/q)+21)/9;e.x=x;e.y=y}
  else if(type==='crabe')e.etat='coupe'
 }
}
function vagues(){
 const M=MANCHES[G.manche-1],w=M.v[G.vague];
 if(!w||G.t>=M.d)return;
 if(!G.annoncee&&G.t>=w[0]+G.decale-.8){
  if(G.vague&&G.merguez<=3&&G.clem!==G.vague){G.clem=G.vague;G.decale+=2;return}
  let b;do b=alea()*4|0;while(b===G.bord);G.bord=b;G.annoncee={type:w[1],n:w[2],bord:b,p:mix(.2,.8,alea())};
  ajoute({t:'fleche',...G.annoncee,d:Math.max(.8,w[0]+G.decale-G.t)});son.alerte()
 }
 if(G.annoncee&&G.t>=w[0]+G.decale){apparait(G.annoncee);G.annoncee=null;G.vague++}
}
const vers=(e,x,y,v,dt)=>{const d=H(x-e.x,y-e.y);if(Math.abs(x-e.x)>2)e.dir=x>e.x?1:-1;if(d<=v*dt+.01){e.x=x;e.y=y;return true}e.x+=(x-e.x)/d*v*dt;e.y+=(y-e.y)/d*v*dt;return false};
function prend(e){if(G.merguez>0){G.merguez--;e.porte=true;son.vole();bat('perd')}}
function perd(e){G.perdues++;honte(15);son.perdue();bat('perd');flotte(borne(e.x,60,T.FW-60),borne(e.y,60,T.FH-40),'Merguez perdue',18,'#ff93bd');dire(va()*3|0,'Elle était un peu cuite.')}
function bougeMenaces(dt){
 const B=G.B;
 for(const e of G.m){
  if(e.pt>0){const q=Math.min(dt,e.pt)/.2;e.pt-=dt;e.x=borne(e.x+e.px*q,-30,T.FW+30);e.y=borne(e.y+e.py*q,-30,T.FH+30);continue}
  if(e.etat==='retourne'){if((e.p-=dt)<=0)e.etat=e.suite;continue}
  if(e.type==='pigeon'){
   if(e.etat==='entre'){if(vers(e,B.x+e.ox,B.y+e.oy,e.v,dt)){e.etat='pique';e.p=e.repas||1.6;e.repas=0;e.dir=e.ox>0?-1:1}}
   else if(e.etat==='pique'){e.x=B.x+e.ox;e.y=B.y+e.oy;if((e.p-=dt)<=0){prend(e);envol(e)}}
   else if(vers(e,e.tx,e.ty,e.v,dt))e.parti=true
  }else if(e.type==='trot'){
   if(e.etat==='entre'){if(vers(e,B.x,B.y,e.v,dt)){prend(e);const a=alea()*TAU;e.etat='sort';e.v=sortie(e,Math.cos(a),Math.sin(a))/3.2}}
   else if(vers(e,e.tx,e.ty,e.v,dt))e.parti=true
  }else if(e.type==='cactus'){if(vers(e,e.tx,e.ty,e.v,dt))e.parti=true}
  else if(e.type==='crabe'){
   if(e.etat==='sort'){if(vers(e,e.tx,e.y,110,dt))e.parti=true;continue}
   let bd=1e9,bx,by,bp;
   for(const p of PAIRES){const a=G.h[p[0]],b=G.h[p[1]],ex=b.x-a.x,ey=b.y-a.y,u=borne(((e.x-a.x)*ex+(e.y-a.y)*ey)/(ex*ex+ey*ey||1),.15,.85),x=a.x+ex*u,y=a.y+ey*u,d=H(x-e.x,y-e.y);if(d<bd){bd=d;bx=x;by=y;bp=p}}
   vers(e,bx,by,48,dt);
   if(bd<14&&!G.anim&&!G.coupe){
    G.coupe={i:bp[0],j:bp[1],reste:3};G.st.coupes++;honte(15);son.clac();etoiles(bx,by,6);secoue(4,.15);
    flotte(bx,by-40,'CLAC !',26,'#ff93bd');e.etat='sort';e.tx=e.x<T.FW/2?-30:T.FW+30;dire(bp[0],'Ça tenait très bien.',true)
   }
  }else bougeBoss(e,dt)
 }
 for(const e of G.m)if(e.parti&&e.porte)perd(e);
 if(G.m.some(e=>e.parti))G.m=G.m.filter(e=>!e.parti)
}
function bougeBoss(e,dt){
 const B=G.B;e.a+=dt;e.age=(e.age||0)+dt;
 let x=B.x+Math.cos(.9*e.a)*Math.min(150,T.FW*.3),y=B.y+Math.sin(.9*e.a)*Math.min(130,T.FH*.32);
 if(e.age<1){x=mix(T.FW+40,x,e.age);y=mix(B.y,y,e.age)}
 e.dir=Math.sin(.9*e.a)>0?-1:1;e.x=x;e.y=y;
 if(e.etat==='cache'&&(e.p-=dt)<=0){e.etat='orbite';son.peigne();poussiere(e.x,e.y,8)}
 if((e.vole-=dt)<=0){e.vole=5;if(e.etat==='orbite'&&G.merguez>0){G.merguez--;e.porte++;bat('perd');son.aspire();ajoute({t:'rayon',d:.5});flotte(B.x,B.y-122,'Confisquée !',18,'#ff93bd')}}
 if((e.seme-=dt)<=0){e.seme=9;if(e.etat==='orbite'&&G.m.filter(c=>c.type==='cactus').length<2){const s=e.x<T.FW/2;G.semis={x:e.x,y:e.y,tx:s?T.FW+30:-30,ty:alea()*T.FH}}}
}

/* ---------- Monde ---------- */
function debutManche(n){
 mode='jeu';G.tuto=null;G.manche=n;G.t=0;G.m=[];G.boss=null;G.coupe=null;G.vague=0;G.annoncee=null;G.decale=0;G.clem=0;G.bord=-1;G.froid=0;G.sonne=0;G.anim=null;G.arret=0;G.finT=0;G.hf=0;G.semis=null;G.choix=[];
 annule();barbecue();placer();fx=fx.filter(f=>f.t!=='fleche');G.h.forEach(o=>poussiere(o.x,o.y,6));
 if(n===4)G.boss=naissance('impec',T.FW+40,G.B.y,{etat:'orbite',porte:0,vie:3,a:0,vole:5,seme:8});
 const M=MANCHES[n-1];annonce('MANCHE '+n,M.nom,M.sous,1.4);son.debut();ecran()
}
function barbecue(){const w=TAU*G.t/24,b=G.manche>1&&!G.tuto;G.B.x=T.FW/2+(b?Math.sin(w)*T.FW*.16:0);G.B.y=T.FH/2+(b?Math.sin(2*w)*T.FH*.1:0)}
const portees=()=>G.m.reduce((s,e)=>s+(e.type!=='impec'&&e.porte?1:0),0);
function monde(dt){
 G.froid-=dt;G.hf-=dt;if(!G.anim||G.anim.choc)G.sonne-=dt;
 pasCorps(G,dt);
 if(G.tuto){pasTuto(dt);return}
 for(const o of G.h){
  if(o.etat==='assemble')continue;if(G.sonne>0){if(o.etat!=='vol')o.etat='sonne'}else if(o.etat==='sonne')o.etat='pret';
  if(o.etat!=='vol')continue;
  for(const e of G.m)if(e.etat!=='cache'&&!o.touches.has(e.id)&&H(e.x-o.x,e.y-o.y)<RAYON+e.r){
   o.touches.add(e.id);o.touche++;etoiles(e.x,e.y,3);son.boing();if(e.type!=='impec'){pousse(e,o.dx,o.dy,40,true);if(e.type==='crabe')retourne(e)}
  }
 }
 if(G.finT)return;
 const M=MANCHES[G.manche-1];G.t+=dt;barbecue();vagues();bougeMenaces(dt);
 if(G.semis){const s=G.semis;G.semis=null;naissance('cactus',s.x,s.y,{etat:'traverse',tx:s.tx,ty:s.ty,v:55});flotte(s.x,s.y-60,'Un petit cadeau ?',16,'#fff')}
 const p=portees(),conf=G.boss?G.boss.porte:0;
 if(G.merguez<=0&&!p&&!conf){fin(false);return}
 if(G.anim)return;
 if(G.manche===4){if(G.t>=M.d){lacheTout();if(G.merguez<=0)fin(false);else fin(true)}return}
 if(G.t>=M.d&&(!G.m.some(e=>e.etat==='pique'||e.etat==='sort'&&e.porte)||G.t>=M.d+6)){
  lacheTout();if(G.merguez<=0){fin(false);return}
  annule();mode='bonus';titre=null;G.m=[];G.merguez=Math.min(MAX_MERG,G.merguez+1);G.choix=CHOIX[G.manche].slice();son.manche();ecran()
 }
}
function lacheTout(){for(const e of G.m){if(e.type==='impec'){G.perdues+=e.porte;e.porte=0}else if(e.porte){e.porte=false;G.perdues++;honte(15)}}}
function pasTuto(dt){
 const o=G.h[1],u=G.tuto,d=[G.B.x+DEPART[1][0],parY(G.B.y+DEPART[1][1])];
 for(const e of G.m){e.x=G.B.x+e.fixe[0];e.y=G.B.y+e.fixe[1]}
 if(u.retour){const k=Math.min(1,dt*9);o.x=mix(o.x,d[0],k);o.y=mix(o.y,d[1],k);if(H(o.x-d[0],o.y-d[1])<1.5){[o.x,o.y]=d;o.etat='pret';u.retour=false}}
}
function bonus(i){
 const id=G.choix[i];if(mode!=='bonus'||!id)return false;G.bonus.push(id);
 if(id==='elastique')G.L=400;if(id==='merguez')G.merguez=Math.min(MAX_MERG,G.merguez+2);if(id==='honte')G.loose=Math.max(G.loose,60);
 son.choix();debutManche(G.manche+1);return true
}
function fin(ok){
 G.victoire=!!G.victoire;G.termine=ok;annule();
 if(ok)G.score+=300*G.merguez+(G.victoire?1500:0);
 G.rang=RANGS.find(r=>G.score<r[0])[1];G.nouveau=G.score>record;if(G.nouveau){record=G.score;memo.set('record',record)}
 mode='fin';titre=null;G.arret=0;G.chapeau=va()*3|0;if(ok)son.gagne();else son.defaite();ecran()
}
function start({graine,tuto=true}={}){
 annule(); alea=mulberry(Number.isInteger(graine)?graine:Math.random()*2**32|0);surplus=0;fx=[];bulle=null;titre=null;partie();
 if(tuto){mode='tuto';G.tuto={phase:0,msg:'Tire, puis lâche !'};for(const f of [[-55,-20],[50,-25],[0,-62]])naissance('pigeon',G.B.x+f[0],G.B.y+f[1],{fixe:f,etat:'pique',dir:f[0]>0?-1:1});sel=1;ecran()}
 else debutManche(1);
 c.focus({preventScroll:true})
}

/* ---------- Horloges ---------- */
function tic(){
 if(mode==='pause')return;
 pasFx(DT);
 if(!enJeu())return;
 G.reel+=DT;pasVisee();
 for(const o of G.h)o.repos+=DT;
 if(G.arret>0){G.arret-=DT;return}
 const a=G.anim;
 if(a){
  a.t+=DT;const k=borne(a.t/.22,0,1),q=borne((a.t-.22)/.3,0,1);
  for(const o of G.h){
   if(k<1){const e=k*k*k;o.x=mix(o.ax,a.c.x+o.ux*9,e);o.y=mix(o.ay,a.c.y+o.uy*9,e)}
   else{const r=9+37*(1-(1-q)**3);o.x=borne(a.c.x+o.ux*r,RAYON,T.FW-RAYON);o.y=parY(a.c.y+o.uy*r)}
  }
  for(const e of a.pris){e.x=mix(e.x0,a.c.x,k*k*k);e.y=mix(e.y0,a.c.y,k*k*k)}
  if(k>=1&&!a.choc)choc();
  if(q>=1){G.anim=null;G.h.forEach(o=>{o.etat=G.sonne>0?'sonne':'pret';o.repos=0});if(clavier&&!rot&&!visee)angle=versCible(sel)}
 }
 for(const o of G.h)if(o.file&&peutLancer(o.k)){const f=o.file;o.file=null;lance(o.k,...f)}
 if(G.finT&&(G.finT-=DT)<=0){fin(true);return}
 if(G.tuto?.fin&&!G.anim&&(G.tuto.fin-=DT)<=0){G.st={meilleur:0,cactus:0,coupes:0,highfives:0,lancers:0,assembles:0};debutManche(1);return}
 const lent=visee&&visee.prise&&G.lent>0;G.lent=lent?G.lent-DT:visee?G.lent:Math.min(SLOW_MAX,G.lent+DT*.4);monde(DT*(lent?SLOW:1))
}
function avance(dt){surplus+=dt;let n=Math.floor(surplus/DT+1e-6);surplus=Math.max(0,surplus-n*DT);while(n-->0)tic()}

/* ---------- Visée ---------- */
let visee=null,sel=1,clavier=false,rot=0,angle=null;
const tirage=()=>T.H<480?90:120;
function vecteur(v=visee){
 if(v.clavier)return{dx:Math.cos(v.ang),dy:Math.sin(v.ang),p:v.p,l:tirage()};
 const x=v.x0-v.x,y=v.y0-v.y,d=H(x,y),dx=d?x/d:0,dy=d?y/d:0;
 // près d'un bord de l'écran, la pleine puissance s'atteint avec la place disponible
 const qx=dx>0?v.x0/dx:dx<0?(T.W-v.x0)/-dx:1e9,qy=dy>0?v.y0/dy:dy<0?(T.H-v.y0)/-dy:1e9,l=borne(Math.min(qx,qy)-6,30,tirage());
 return{dx,dy,p:Math.min(1,d/l),l}
}
function pasVisee(){
 if(angle!==null&&rot)angle+=rot*200*Math.PI/180*DT;
 const v=visee;if(!v)return;
 if(G.sonne>0&&!G.anim){annule();return}
 const ok=peutLancer(v.k);v.prise=ok;if(ok)G.h[v.k].etat='vise';
 if(v.clavier){v.ang=angle;v.p=Math.min(1,v.p+DT*.85/.9)}
 son.tension(vecteur().p)
}
function annule(){const v=visee;visee=null;son.tension(0);c.classList.remove('tire');if(v&&G.h[v.k].etat==='vise')G.h[v.k].etat='pret'}
function lache(){
 const v=visee,{dx,dy,p}=vecteur(v),D=HEROS[v.k].D*p;annule();if(p<.15)return;
 if(peutLancer(v.k))lance(v.k,dx*D,dy*D);else if(enJeu()&&!G.tuto)G.h[v.k].file=[dx*D,dy*D]
}
const lieu=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const versU=(x,y)=>[(x-T.x)/T.U,(y-T.y)/T.U];
let appui=null;
const c=$('c'),g=c.getContext('2d');
c.addEventListener('pointerdown',e=>{
 if(!enJeu()||visee||e.button>0)return;e.preventDefault();c.focus({preventScroll:true});clavier=false;
 const [x,y]=lieu(e);if(x>T.x+T.l||y>T.y+T.h||y<T.y)return;
 const [ux,uy]=versU(x,y);let k=-1,m=Math.max(44/T.U,60);
 G.h.forEach((o,i)=>{const d=H(o.x-ux,o.y-26-uy);if(d<m&&(!G.tuto||i===1)){m=d;k=i}});
 appui={x,y,ux,uy,t:performance.now(),libre:k<0};
 if(k<0||G.sonne>0||G.finT||G.tuto&&G.tuto.phase)return;
 visee={k,pid:e.pointerId,x0:x,y0:y,x,y,prise:false};sel=k;G.h[k].file=null;c.classList.add('tire');
 try{c.setPointerCapture(e.pointerId)}catch{}son.prise();pasVisee()
});
c.addEventListener('pointermove',e=>{if(visee&&visee.pid===e.pointerId){[visee.x,visee.y]=lieu(e)}});
c.addEventListener('pointerup',e=>{
 const [x,y]=lieu(e);
 if(visee&&visee.pid===e.pointerId){visee.x=x;visee.y=y;lache();return}
 if(appui&&appui.libre&&performance.now()-appui.t<250&&H(x-appui.x,y-appui.y)<10&&dedans(evalue().tri,appui.ux,appui.uy,0))crie();
 appui=null
});
c.addEventListener('pointercancel',e=>{if(visee&&visee.pid===e.pointerId)annule()});
c.addEventListener('contextmenu',e=>e.preventDefault());
const bt=$('assemble');
function crie(){const ok=assemble();bt.classList.remove('non','pousse');void bt.offsetWidth;bt.classList.add(ok?'pousse':'non');setTimeout(()=>bt.classList.remove('pousse','non'),260);return ok}
bt.addEventListener('mousedown',e=>e.preventDefault());
bt.addEventListener('pointerdown',e=>{if(e.button>0)return;son.reveil();crie()});
bt.addEventListener('click',e=>{if(e.detail===0)crie()});
addEventListener('pointerdown',()=>son.reveil(),true);
const versCible=k=>G.tuto?-Math.PI/2:Math.atan2(G.B.y-G.h[k].y,G.B.x-G.h[k].x);
function choisit(k){if(G.tuto)k=1;if(visee)annule();sel=k;angle=versCible(k);clavier=true;son.prise()}
const tenues=new Set;let bloquees=new Set;
const valide=e=>e.key==='Enter'||e.key===' ';
// Une touche déjà enfoncée, ou martelée, à l'ouverture d'un écran ne doit pas le valider.
addEventListener('keydown',e=>{
 if(!enJeu()&&valide(e)&&!e.target.matches?.('input')){
  if(e.repeat||bloquees.has(e.code)||performance.now()<garde){e.preventDefault();if(garde)garde=Math.max(garde,performance.now()+400);if(!e.repeat)tenues.add(e.code);bloquees.add(e.code);return}
 }
 if(!e.repeat)tenues.add(e.code);
 son.reveil();const cible=e.target,champ=cible.matches?.('input,textarea'),btn=cible.closest?.('button,summary');
 if(champ||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='KeyM'||e.key==='m'){if(!e.repeat)bascule();return}
 if(e.key==='p'||e.key==='P'||e.key==='Escape'){if(e.repeat)return;if(mode==='pause')reprend();else pause();return}
 if(!enJeu())return;
 const n=/^(Digit|Numpad)([123])$/.exec(e.code);if(n){choisit(n[2]-1);return}
 if(e.key==='Tab'&&cible===c){e.preventDefault();if(e.shiftKey)$('pause').focus();else choisit(clavier?(sel+1)%3:sel);return}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();if(!clavier)choisit(sel);rot=e.key==='ArrowLeft'?-1:1;return}
 if(e.key==='ArrowDown'){e.preventDefault();if(visee?.clavier)annule();return}
 if(btn&&(e.key==='Enter'||e.key===' '))return;
 if(e.key==='Enter'||e.key==='ArrowUp'){
  e.preventDefault();if(e.repeat||visee||G.sonne>0||G.finT||G.tuto&&G.tuto.phase)return;
  if(!clavier)choisit(sel);visee={k:sel,clavier:true,touche:e.key,ang:angle,p:.15,prise:false};G.h[sel].file=null;pasVisee();return
 }
 if(e.key===' '){e.preventDefault();if(!e.repeat)crie()}
});
addEventListener('keyup',e=>{tenues.delete(e.code);if(bloquees.delete(e.code)&&valide(e)&&!enJeu())e.preventDefault();if(e.key==='ArrowLeft'&&rot<0||e.key==='ArrowRight'&&rot>0)rot=0;if(visee?.clavier&&e.key===visee.touche)lache()});

/* ---------- Pause ---------- */
function pause(){if(!enJeu())return false;annule();rot=0;appui=null;avant=mode;mode='pause';surplus=0;son.dort();ecran();return true}
function reprend(){if(mode!=='pause')return false;mode=avant;son.reveil();ecran();c.focus({preventScroll:true});return true}
function menu(){annule();mode='menu';fx=[];bulle=null;titre=null;partie();son.reveil();ecran();return true}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();son.dort()}else if(mode!=='pause')son.eveil()});
addEventListener('blur',()=>{tenues.clear();bloquees.clear();pause()});

/* ---------- Son ---------- */
const son=(()=>{
 let ac,gen,bruitB,actif=memo.get('son',true)!==false,tens=null,pasM=0,proch=0;
 const pret=()=>ac&&actif&&ac.state==='running';
 function reveil(){
  if(!actif)return;
  if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A}catch{return}
   gen=ac.createGain();gen.gain.value=.5;const co=ac.createDynamicsCompressor();gen.connect(co).connect(ac.destination);
   bruitB=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=va()*2-1}
  if(ac.state!=='running'&&mode!=='pause')ac.resume().catch(()=>{})
 }
 function ton(f0,f1,d,type='triangle',v=.3,at=0){
  if(!pret())return;const t=ac.currentTime+at,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);
  a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(v,t+.008);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(gen);o.start(t);o.stop(t+d+.02)
 }
 function bruit(d,f,v=.3,at=0,q=1){
  if(!pret())return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=bruitB;b.type='bandpass';b.frequency.value=f;b.Q.value=q;
  a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(a).connect(gen);s.start(t);s.stop(t+d)
 }
 const suite=(fs,pas,d,type,v)=>fs.forEach((f,i)=>ton(f,f,d,type,v,i*pas));
 // Fanfare bancale : la basse trébuche une fois par tour.
 const BASSE=[131,0,98,0,131,0,98,104,117,0,87,0,98,0,123,0],ACC=[0,330,0,330,0,330,0,0,0,294,0,294,0,294,0,277];
 return{
  reveil,eveil(){if(ac&&actif)reveil()},dort(){this.tension(0);if(ac&&ac.state==='running')ac.suspend().catch(()=>{})},
  get actif(){return actif},bascule(){actif=!actif;memo.set('son',actif);if(actif)reveil();else this.dort()},
  musique(joue){
   if(!pret()||!joue){proch=0;return}
   if(!proch||proch<ac.currentTime-.3)proch=ac.currentTime+.05;
   while(proch<ac.currentTime+.12){const i=pasM++%16,at=proch-ac.currentTime;if(BASSE[i])ton(BASSE[i],BASSE[i]*.98,.2,'triangle',.13,at);if(ACC[i]){ton(ACC[i],ACC[i],.07,'square',.018,at);ton(ACC[i]*1.26,ACC[i]*1.26,.07,'square',.014,at)}proch+=.2+(i===7?.05:0)}
  },
  tension(p){
   if(!p||!pret()){if(tens){const t=ac.currentTime;tens.a.gain.cancelScheduledValues(t);tens.a.gain.setTargetAtTime(0,t,.02);tens.o.stop(t+.15);tens=null}return}
   if(!tens){const o=ac.createOscillator(),a=ac.createGain();o.type='sawtooth';a.gain.value=0;const f=ac.createBiquadFilter();f.frequency.value=700;o.connect(f).connect(a).connect(gen);o.start();tens={o,a}}
   tens.o.frequency.setTargetAtTime(180+340*p,ac.currentTime,.03);tens.a.gain.setTargetAtTime(.03+.06*p,ac.currentTime,.03)
  },
  prise(){ton(300,420,.06,'triangle',.18)},
  lacher(p){ton(520*(.6+p*.5),130,.16,'triangle',.4);[0,1,2].forEach(i=>ton(230+60*p,300-i*40,.09,'sine',.25/(i+1),.12+i*.08));bruit(.12,1800,.12)},
  rebond(){ton(180,420,.12,'square',.12)},boing(){ton(240,560,.13,'triangle',.3);ton(560,240,.1,'triangle',.18,.1)},
  pas(){bruit(.07,300,.25);ton(140,80,.07,'sine',.25)},plat(){ton(130,38,.3,'sine',.7);bruit(.18,220,.55)},
  clap(){bruit(.05,1500,.4);bruit(.04,1100,.2,.07)},
  assemble(m){bruit(.07,2600,.6);ton(900,120,.2,'sawtooth',.2);if(m)ton(60,240,.3,'sawtooth',.3)},
  bonk(){ton(210,70,.18,'square',.35);bruit(.1,700,.5);[262,330,392,466].forEach(f=>ton(f,f*.99,.5,'sawtooth',.075,.05))},
  arpege(n){for(let i=0;i<Math.min(8,n+1);i++){const f=523*2**([0,4,7,12,16,19,24,28][i]/12);ton(f,f,.16,'square',.09,.12+i*.07)}},
  cible(n){const f=440*2**(Math.min(n,7)*2/12);ton(f,f,.07,'square',.07)},
  vole(){ton(700,380,.12,'square',.13)},perdue(){ton(330,320,.22,'triangle',.35);ton(247,225,.45,'triangle',.35,.22)},
  clac(){bruit(.04,3800,.8);bruit(.06,1200,.5,.03);ton(700,90,.25,'sawtooth',.18,.03)},
  aie(){[0,1,2].forEach(i=>ton(620-i*60,480-i*60,.13,'square',.13,.1+i*.15))},
  non(){ton(150,120,.12,'square',.12)},alerte(){ton(880,880,.05,'square',.05);ton(1175,1175,.06,'square',.05,.09)},
  jauge(){suite([392,392,466,622],.09,.14,'sawtooth',.13)},aspire(){ton(200,900,.45,'sawtooth',.12);bruit(.4,1600,.18)},peigne(){suite([988,1319],.07,.1,'sine',.15)},
  debut(){suite([262,330,392,370],.11,.16,'sawtooth',.12)},manche(){suite([392,494,587,554,587],.12,.2,'square',.1)},choix(){suite([523,784],.07,.12,'square',.12)},
  gagne(){suite([392,392,392,523,659,784,740,784],.12,.24,'sawtooth',.13)},defaite(){suite([311,294,277,233],.26,.36,'sawtooth',.15)}
 }
})();
function bascule(){son.bascule();etatSon()}
function etatSon(){$('son').classList.toggle('coupe',!son.actif);$('son').setAttribute('aria-label',son.actif?'Couper le son':'Remettre le son')}

/* ---------- Effets (hasard séparé du jeu) ---------- */
let fx=[],bulle=null,derniereBulle=-9,horloge=0,titre=null,secousse={a:0,t:0,d:1};
function ajoute(f){f.a=0;f.d=f.d||1;if(fx.length<160)fx.push(f)}
function secoue(a,d){if(!calme)secousse={a,t:d,d}}
function poussiere(x,y,n,ux=0,uy=0){if(calme)return;for(let i=0;i<n;i++)ajoute({t:'poudre',x,y,vx:ux*90+(va()-.5)*130,vy:uy*70+(va()-.5)*70-15,r:3+va()*6,d:.3+va()*.3})}
function etoiles(x,y,n){if(calme)return;for(let i=0;i<n;i++){const a=va()*TAU,v=90+va()*230;ajoute({t:'etoile',x:x+Math.cos(a)*n*3,y:y-20+Math.sin(a)*n*2,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8-90,d:.45+va()*.45})}}
function flotte(x,y,s,taille=18,coul='#fff',d=1.2,attend=0){ajoute({t:'texte',x,y,s,taille,coul,d});if(attend)fx.at(-1).a=-attend}
function annonce(l1,l2,sous,d){titre={l1,l2,sous,a:0,d};dis([l1,l2,sous].filter(Boolean).join(' : '))}
function dire(k,s,force){if(horloge-derniereBulle<(force?1.7:5))return;derniereBulle=horloge;bulle={k,s,a:0}}
const dis=s=>{$('live').textContent=s};
function pasFx(dt){
 horloge+=dt;secousse.t-=dt;
 for(const f of fx){f.a+=dt;if(f.vx!==undefined&&!(calme&&f.t==='fier')){f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.t==='etoile'||f.t==='fier')f.vy+=(f.t==='fier'?-60:520)*dt}}
 fx=fx.filter(f=>f.a<f.d);
 if(bulle&&(bulle.a+=dt)>1.6)bulle=null;if(titre&&(titre.a+=dt)>titre.d)titre=null
}

/* ---------- Mise en page ---------- */
let fond=null,dpr=1;
function dispose(){
 const el=$('jeu'),W=el.clientWidth,Hh=el.clientHeight;if(!W||!Hh)return;
 const ow=T.FW,oh=T.FH,pay=W/Hh>=1.35,hud=Hh<480?48:56;dpr=Math.min(2,devicePixelRatio||1);
 T.W=W;T.H=Hh;T.hud=hud;T.x=0;T.y=hud;T.l=pay?W-168:W;T.h=pay?Hh-hud:Hh-hud-100;T.U=Math.sqrt(T.l*T.h)/600;T.FW=T.l/T.U;T.FH=T.h/T.U;T.pay=pay;
 T.K=Math.max(1,Math.round(1.6*T.U*dpr))/dpr;T.haut=36*T.K/T.U+4;c.width=Math.round(W*dpr);c.height=Math.round(Hh*dpr);
 el.className=pay?'paysage'+(Hh>480?' haut':''):'portrait';
 if(pay)$('commande').style.top=hud+'px';else $('commande').style.top='';
 $('trio').hidden=!(pay&&Hh>=350);$('trio').className=Hh>=740?'grand':Hh<=480?'grand seul':'';$('passer').style.top=hud+10+'px';if(pay)$('passer').style.right='180px';else $('passer').style.right='';
 fond=S.fond(Math.ceil(T.l/T.K),Math.ceil(T.h/T.K));
 if(G){
  const fx_=T.FW/ow,fy=T.FH/oh;annule();
  for(const o of G.h){for(const k of ['x','ax','x0'])if(o[k]!==undefined)o[k]*=fx_;for(const k of ['y','ay','y0'])if(o[k]!==undefined)o[k]*=fy;o.x=borne(o.x,RAYON,T.FW-RAYON);o.y=parY(o.y)}
  for(const e of G.m){e.x*=fx_;e.tx*=fx_;e.y*=fy;e.ty*=fy}
  if(G.anim){const a=G.anim;a.c={x:a.c.x*fx_,y:a.c.y*fy};a.pris.forEach(e=>{e.x*=fx_;e.x0*=fx_;e.y*=fy;e.y0*=fy})}
  for(const f of fx)if(f.x!==undefined){f.x*=fx_;f.y*=fy}
  barbecue()
 }
}

/* ---------- Rendu du terrain ---------- */
const X=x=>T.x+x*T.U,Y=y=>T.y+y*T.U,net=v=>Math.round(v*dpr)/dpr;
const ENCRE='#2a0d3a',TITRE="Bangers,Impact,'Arial Black',sans-serif",TEXTE='Nunito,system-ui,sans-serif';
const img=(v=6)=>calme?0:Math.floor(horloge*v)&1;
function texte(s,x,y,taille,coul='#fff',o={}){
 g.save();g.globalAlpha=o.alpha??1;g.font=(o.texte?'800 ':'')+Math.max(13,taille)+'px '+(o.texte?TEXTE:TITRE);
 let w=g.measureText(s).width;const mx=T.l-12;if(w>mx){g.font=(o.texte?'800 ':'')+Math.max(13,taille*mx/w)+'px '+(o.texte?TEXTE:TITRE);w=g.measureText(s).width}
 x=borne(x,T.x+w/2+6,T.x+T.l-w/2-6);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=o.trait??Math.max(4,taille*.22);g.strokeStyle=o.bord||ENCRE;
 if(o.zoom){g.translate(x,y);g.scale(o.zoom,o.zoom);x=y=0}
 g.strokeText(s,x,y);g.fillStyle=coul;g.fillText(s,x,y);g.restore();return w
}
const trace=pts=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(X(p.x??p[0]),Y(p.y??p[1])):g.moveTo(X(p.x??p[0]),Y(p.y??p[1])));g.closePath()};
const sprite=(n,p,i,x,y,o)=>S.draw(g,n,p,i,net(X(x)),net(Y(y)),T.K,o);
const ombre=(x,y,r)=>{g.fillStyle='#2a0d3a33';g.beginPath();g.ellipse(X(x),Y(y),r*T.U,r*.42*T.U,0,0,TAU);g.fill()};
const melange=(a,b,k)=>{const n=[a,b].map(s=>parseInt(s.slice(1),16)),q=s=>Math.round(mix(n[0]>>s&255,n[1]>>s&255,k));return`rgb(${q(16)},${q(8)},${q(0)})`};
function elastiques(){
 for(const [i,j] of PAIRES){
  const a=G.h[i],b=G.h[j],d=H(a.x-b.x,a.y-b.y),k=borne((d-60)/(G.L-60),0,1),cut=G.coupe&&(G.coupe.i===i&&G.coupe.j===j||G.coupe.i===j&&G.coupe.j===i);
  const ax=X(a.x),ay=Y(a.y)-9*T.U,bx=X(b.x),by=Y(b.y)-9*T.U,L=mix(10,4,k)*T.U;
  const trait=ch=>{g.lineCap='round';g.strokeStyle='#43124f';g.lineWidth=L+4;g.beginPath();ch();g.stroke();g.strokeStyle=melange('#8d3796','#ff4f9a',k);g.lineWidth=L;g.stroke();g.strokeStyle='#ffffff66';g.lineWidth=Math.max(1,L*.25);g.stroke()};
  if(cut){for(const [x,y,sx,sy] of [[ax,ay,bx-ax,by-ay],[bx,by,ax-bx,ay-by]]){const w=calme?0:Math.sin(horloge*22+x)*9*T.U;trait(()=>{g.moveTo(x,y);g.quadraticCurveTo(x+sx*.18,y+sy*.18+18*T.U,x+sx*.27+w,y+sy*.27+26*T.U+w*.5)})}continue}
  const on=horloge-claque<.2&&!calme?Math.sin((horloge-claque)*90)*12*T.U*(1-(horloge-claque)/.2):0,mou=(1-k)*12*T.U+on;
  trait(()=>{g.moveTo(ax,ay);g.quadraticCurveTo((ax+bx)/2,(ay+by)/2+mou,bx,by)})
 }
}
function triangle(ev){
 const act=ev.aire>=AIRE_MIN||ev.mega,cac=ev.cactus.length&&!ev.mega;if(G.anim)return;
 trace(ev.tri);g.fillStyle=ev.mega?'#ffd52e4d':act?'#37a3ea38':'#8c7a9430';g.fill();
 if(ev.mega){g.setLineDash([10,7]);g.lineWidth=4;g.strokeStyle='#ec4310';g.stroke();g.setLineDash([])}
 if(cac){g.save();g.clip();g.strokeStyle='#c81e3a88';g.lineWidth=4;g.beginPath();for(let x=-T.h;x<T.l;x+=22){g.moveTo(x,T.y+T.h);g.lineTo(x+T.h,T.y)}g.stroke();g.restore()}
}
function anneaux(){
 for(const o of G.h){
  const r=27*T.U,x=X(o.x),y=Y(o.y);ombre(o.x,o.y,20);g.beginPath();
  if(o.k===0)g.ellipse(x,y,r,r*.5,0,0,TAU);else if(o.k===1){g.moveTo(x-r*1.1,y);g.lineTo(x,y-r*.6);g.lineTo(x+r*1.1,y);g.lineTo(x,y+r*.6);g.closePath()}else{g.moveTo(x-r*1.1,y+r*.45);g.lineTo(x,y-r*.7);g.lineTo(x+r*1.1,y+r*.45);g.closePath()}
  g.lineJoin='round';g.lineWidth=6;g.strokeStyle=ENCRE;g.stroke();g.lineWidth=3;g.strokeStyle=clavier&&sel===o.k?'#fff':HEROS[o.k].c;g.stroke();
  if(clavier&&sel===o.k&&enJeu()){g.lineWidth=3;g.strokeStyle='#fff';g.beginPath();g.ellipse(x,y,r*1.35,r*.75,0,0,TAU);g.stroke()}
 }
}
function heros(o){
 let p='pret',i=img(),a=0,ex=1,ey=1,z=0,mi=o.mi||false,px=0,py=0;const n=HEROS[o.k].id;
 if(o.etat==='vol'){
  p='vol';mi=o.dx<0;const w=Math.atan2(o.dy,o.dx);a=mi?Math.atan2(-o.dy,-o.dx):w;a*=.6;const q=1-o.reste/(o.total||1);z=Math.sin(Math.PI*borne(q,0,1))*[6,14,46][o.k];
  if(!calme&&va()<.35)ajoute({t:'poudre',x:o.x-o.dx*14,y:o.y-14-z,vx:-o.dx*40,vy:-o.dy*40,r:4+va()*4,d:.28,c:HEROS[o.k].c})
 }else if(o.etat==='vise'&&visee){
  p='vise';const v=vecteur();mi=v.dx<0;px=-v.dx*v.p*13;py=-v.dy*v.p*9;ex=1+.12*v.p;ey=1-.16*v.p;if(!calme&&v.p>.85)px+=Math.sin(horloge*70)*1.5
 }else if(o.etat==='assemble'){const A=G.anim;mi=o.ux>0;if(A&&!A.choc){p='vol';mi=o.ux>0}else if(A){p='choc';const q=borne((A.t-.22)/.3,0,1);ex=1+.25*(1-q);ey=1-.25*(1-q);z=Math.sin(q*Math.PI)*16}else p='vol'}
 else if(o.etat==='sonne')p='sonne';
 else if(o.repos<.6){p='pose';if(!calme&&o.repos<.16){const q=1-o.repos/.16;ex=1+.22*q;ey=1-.25*q}}
 o.mi=mi;S.draw(g,n,p,i,net(X(o.x+px)),net(Y(o.y+py-z)),T.K,{miroir:mi,angle:a,ex,ey});
 if(o.etat==='sonne')for(let s=0;s<3;s++){const w=(calme?0:horloge*4)+s*TAU/3;sprite('etoile','or',0,o.x+Math.cos(w)*22,o.y-48+Math.sin(w)*7)}
 if(!G.anim){const x=X(o.x)-20*T.U-4,y=Y(o.y)+2;texte(String(o.k+1),x,y,15,'#fff',{texte:true,trait:4})}
}
function menace(e,ev){
 if(e.etat==='cache')return;const pris=!G.anim&&ev.dans.includes(e),mi=e.dir<0,i=img(e.type==='trot'?12:6);
 ombre(e.x,e.y,e.r);
 if(pris){const mal=e.type==='cactus'&&!ev.mega;g.beginPath();g.ellipse(X(e.x),Y(e.y),(e.r+9)*T.U,(e.r+9)*.55*T.U,0,0,TAU);g.lineWidth=6;g.strokeStyle=ENCRE;g.setLineDash(mal?[6,6]:[]);g.stroke();g.lineWidth=3.5;g.strokeStyle=mal?'#ff3b4f':ev.cactus.length&&!ev.mega?'#b9aebf':'#ffd52e';g.stroke();g.setLineDash([])}
 if(e.type==='impec'){
  sprite('impec','roule',i,e.x,e.y,{miroir:mi,variante:borne(3-e.vie,0,3)});if(e.porte)porteMerguez(e.x,e.y-88,e.porte);
  const w=X(e.x)-24;for(let k=0;k<3;k++){g.fillStyle=ENCRE;g.fillRect(w+k*17-1,Y(e.y)+8,14,9);g.fillStyle=k<e.vie?'#ffd52e':'#8c7a94';g.fillRect(w+k*17+1,Y(e.y)+10,10,5)}
 }else{
  const p=e.type==='crabe'?(e.etat==='retourne'?'retourne':'marche'):e.type==='trot'?(e.porte?'porte':'roule'):e.type==='cactus'?'roule':e.etat==='pique'?'pique':e.porte?'porte':'marche';
  sprite(e.type,p,e.etat==='retourne'&&calme?0:i,e.x,e.y,{miroir:mi});
  if(e.type==='pigeon'&&e.etat==='pique'&&!e.fixe){const x=X(e.x),y=Y(e.y-46),r=9;g.beginPath();g.arc(x,y,r+2,0,TAU);g.fillStyle=ENCRE;g.fill();g.beginPath();g.moveTo(x,y);g.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*(1-e.p/1.6));g.closePath();g.fillStyle='#ff5a3c';g.fill()}
  if(e.porte){const a=Math.atan2(e.ty-e.y,e.tx-e.x),x=X(e.x+Math.cos(a)*42),y=Y(e.y-12+Math.sin(a)*36);g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(11,0);g.lineTo(-6,-9);g.lineTo(-6,9);g.closePath();g.lineJoin='round';g.lineWidth=5;g.strokeStyle='#fff';g.stroke();g.fillStyle='#e01f3d';g.fill();g.restore()}
 }
 if(pris&&e.type==='cactus'&&!ev.mega){const x=X(e.x),y=Y(e.y-62),r=8;for(const [l,q] of [[8,ENCRE],[4,'#ff5a6c']]){g.lineWidth=l;g.strokeStyle=q;g.lineCap='round';g.beginPath();g.moveTo(x-r,y-r);g.lineTo(x+r,y+r);g.moveTo(x+r,y-r);g.lineTo(x-r,y+r);g.stroke()}}
}
function porteMerguez(x,y,n){sprite('merguez','cuite',0,x-(n>1?10:0),y);if(n>1)texte('×'+n,X(x+16),Y(y),15,'#fff',{texte:true})}
function barbe(){
 const B=G.B,vide=G.merguez<=0;ombre(B.x,B.y,32);sprite('bbq',vide?'vide':'feu',img(),B.x,B.y);
 if(!calme&&!vide&&va()<.05&&mode!=='pause')ajoute({t:'fumee',x:B.x+(va()-.5)*20,y:B.y-50,vx:8,vy:-28,r:5+va()*5,d:1.3});
 if(mode!=='menu'&&!G.anim&&!G.tuto)texte('×'+G.merguez,X(B.x),Y(B.y-(G.m.some(e=>e.etat==='pique')?100:76)),18,G.merguez<=3?'#ffb0a0':'#fff')
}
function lancePierre(){
 const o=G.h[visee.k],{dx,dy,p,l:lt}=vecteur(),oy=o.y-22;
 // élastique du lance-pierre
 const tx=X(o.x)-dx*p*lt*.6,ty=Y(oy)-dy*p*lt*.6;
 g.lineCap='round';for(const [l,q] of [[13-6*p,ENCRE],[9-6*p,melange('#ffd52e','#ec4310',p)]]){g.strokeStyle=q;g.lineWidth=l;g.beginPath();g.moveTo(X(o.x)-dy*12*T.U,Y(oy)+dx*12*T.U);g.lineTo(tx,ty);g.lineTo(X(o.x)+dy*12*T.U,Y(oy)-dx*12*T.U);g.stroke()}
 g.beginPath();g.arc(tx,ty,7,0,TAU);g.fillStyle=ENCRE;g.fill();
}
function dessineVisee(){
 const v=visee,o=G.h[v.k],{dx,dy,p}=vecteur(),D=HEROS[v.k].D*p;
 if(p<.15||!v.prise&&!v.clavier)return;
 const a=apercu(v.k,dx*D,dy*D),f=a.h[v.k];
 g.setLineDash([5,7]);trace(a.h);g.lineWidth=3;g.strokeStyle='#ffffffd0';g.stroke();g.setLineDash([]);
 a.pts.forEach(([x,y],i)=>{g.beginPath();g.arc(X(x),Y(y)-6*T.U,5,0,TAU);g.fillStyle=ENCRE;g.fill();g.beginPath();g.arc(X(x),Y(y)-6*T.U,3.2,0,TAU);g.fillStyle='#fff';g.fill()});
 if(v.k===2){g.beginPath();g.ellipse(X(f[0]),Y(f[1]),115*T.U,115*T.U,0,0,TAU);g.lineWidth=2.5;g.strokeStyle='#a92a6c';g.setLineDash([4,8]);g.stroke();g.setLineDash([])}
 a.h.forEach((q,k)=>{if(k===v.k||H(q[0]-G.h[k].x,q[1]-G.h[k].y)>12)sprite(HEROS[k].id,k===v.k?'pose':'pret',0,q[0],q[1],{alpha:k===v.k?.55:.3,miroir:dx<0})});
 texte(nom(v.k),X(o.x),Y(o.y)+20,15,'#fff',{texte:true})
}
function fleche(f){
 if(!calme&&Math.floor(f.a*7)&1)return;const l=f.type==='trot'&&f.n>1?[0,1]:[0];
 for(const s of l){let b=f.bord,p=f.p;if(s){b=b^1;p=1-p}const m=26,x=b===0?T.x+m:b===1?T.x+T.l-m:T.x+T.l*p,y=b===2?T.y+m:b===3?T.y+T.h-m:T.y+T.h*p,a=[0,Math.PI,Math.PI/2,-Math.PI/2][b];
  g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(16,0);g.lineTo(-12,-17);g.lineTo(-12,17);g.closePath();g.lineJoin='round';g.lineWidth=8;g.strokeStyle=ENCRE;g.stroke();g.fillStyle='#ff9a1f';g.fill();g.restore();
  if(f.n>1&&l.length<2)texte('×'+f.n,x+(b>1?32:b?-4:4),y+(b>1?0:32),17)}
}
function bonk(){
 // l'étoile reste derrière le trio, le mot au-dessus : on voit les têtes se cogner
 for(const f of fx)if(f.t==='bonk'){
  const k=f.a/f.d,x=X(f.x),y=Y(f.y-20),r=(calme?80:mix(50,92,1-(1-k)**4))*T.U;g.globalAlpha=k>.7?(1-k)/.3:1;g.beginPath();
  for(let i=0;i<24;i++){const a=i*TAU/24+.1,q=i%2?r*.66:r*(i%4?1.2:1);g.lineTo(x+Math.cos(a)*q*1.2,y+Math.sin(a)*q)}
  g.closePath();g.fillStyle='#fff3a0';g.strokeStyle=ENCRE;g.lineJoin='round';g.lineWidth=6;g.stroke();g.fill();g.globalAlpha=1
 }
}
function dessineFx(){
 for(const f of fx){
  const k=f.a/f.d;
  if(f.t==='poudre'||f.t==='fumee'){g.globalAlpha=(1-k)*(f.t==='fumee'?.35:.7);g.fillStyle=f.c||(f.t==='fumee'?'#6d6a78':'#fff4dc');const r=f.r*T.U*(1+k),q=T.K*2;g.fillRect(Math.round((X(f.x)-r/2)/q)*q,Math.round((Y(f.y)-r/2)/q)*q,Math.ceil(r/q)*q,Math.ceil(r/q)*q);g.globalAlpha=1}
  else if(f.t==='etoile')S.draw(g,'etoile','or',0,X(f.x),Y(f.y),T.K*(1.3-.6*k),{angle:f.a*7});
  else if(f.t==='anneau'){g.globalAlpha=1-k;g.lineWidth=(calme?5:12*(1-k)+3);g.strokeStyle='#fff';g.beginPath();g.arc(X(f.x),Y(f.y),f.r*T.U*(calme?1:1-(1-k)**3),0,TAU);g.stroke();g.lineWidth*=.5;g.strokeStyle=f.c;g.stroke();g.globalAlpha=1}
  else if(f.t==='rayon'&&G.boss){g.globalAlpha=(1-k)*.8;g.lineCap='round';for(const [l,q] of [[20,'#86d6ff'],[8,'#fff']]){g.lineWidth=l;g.strokeStyle=q;g.beginPath();g.moveTo(X(G.B.x),Y(G.B.y-34));g.lineTo(X(G.boss.x),Y(G.boss.y-44));g.stroke()}g.globalAlpha=1;sprite('merguez','cuite',0,mix(G.B.x,G.boss.x,k),mix(G.B.y-34,G.boss.y-60,k))}
  else if(f.t==='fier'){const p={pigeon:'heros',crabe:'retourne',impec:'choc'}[f.type]||'roule';sprite(f.type,p,img(8),f.x,f.y,{miroir:f.vx<0,alpha:calme?1-k:borne(3-3*k,0,1),angle:!calme&&f.type!=='pigeon'&&f.type!=='impec'?f.a*6:0,variante:3-(f.vie??3)})}
 }
}
function bandeau(){
 // textes au-dessus de tout, bornés au terrain
 for(const f of fx){
  const k=f.a/f.d;if(f.a<0)continue;
  if(f.t==='fleche')fleche(f);
  else if(f.t==='texte'){const q=calme?1:borne(f.a/.12,0,1);texte(f.s,X(f.x),borne(Y(f.y)-(calme?0:k*26),T.y+24,T.y+T.h-24),f.taille,f.coul,{alpha:k>.75?(1-k)*4:1,zoom:q<1?.6+.4*q+.25*Math.sin(q*Math.PI):0})}
  else if(f.t==='bonk')texte('BONK',X(f.x+62),Y(f.y-62),30*Math.max(.8,T.U),'#fff',{bord:'#ec4310',trait:8,alpha:k>.7?(1-k)/.3:1,zoom:calme?0:1+.6*(1-borne(f.a/.1,0,1))});
  else if(f.t==='cri'){const z=calme?1:1+.5*(1-borne(f.a/.12,0,1)),co=Math.min(84,T.l*.17,T.h*(T.h<400?.14:.2));S.feu(g,'ASSEMBLE !',T.x+T.l/2,borne(Y(f.y)-150*T.U-co*.3,T.y+co*1.1,T.y+T.h*.5),co*z,horloge,{calme,maxL:T.l-24,alpha:k>.8?(1-k)*5:1})}
 }
 if(bulle&&enJeu()&&!G.anim){
  const o=G.h[bulle.k];g.font='800 15px '+TEXTE;const mots=bulle.s.split(' '),lg=[''],mx=Math.min(190,T.l*.6);for(const m of mots){const s=(lg.at(-1)+' '+m).trim();if(g.measureText(s).width>mx&&lg.at(-1))lg.push(m);else lg[lg.length-1]=s}
  const w=Math.max(...lg.map(s=>g.measureText(s).width))+22,h=lg.length*18+14,cote=G.tuto&&T.pay,x=borne(X(o.x)+(cote?w/2+16*T.K+8:0),T.x+w/2+6,T.x+T.l-w/2-6);let y=Y(o.y)-40*T.K-14-h;const des=cote||y<T.y+6;if(cote)y=Y(o.y)-38*T.K;else if(des)y=Y(o.y)+22;
  g.beginPath();g.roundRect?g.roundRect(x-w/2,y,w,h,10):g.rect(x-w/2,y,w,h);g.fillStyle='#fff';g.strokeStyle=ENCRE;g.lineWidth=5;g.stroke();g.fill();
  if(!des){const q=borne(X(o.x),x-w/2+14,x+w/2-14);g.beginPath();g.moveTo(q-7,y+h-1);g.lineTo(q,y+h+10);g.lineTo(q+7,y+h-1);g.stroke();g.fill()}
  g.fillStyle=ENCRE;g.textAlign='center';g.textBaseline='middle';lg.forEach((s,i)=>g.fillText(s,x,y+16+i*18))
 }
 if(titre){
  const k=titre.a,q=calme?1:borne(k/.18,0,1),al=borne((titre.d-k)/.25,0,1),x=T.x+T.l/2+(1-q)*(1-q)*T.l*.6,bas=T.h<400,co=Math.min(76,T.l*.15,T.h*(bas?.13:.2)),y=T.y+Math.max(co*1.62,T.h*.2);
  S.feu(g,titre.l2.toUpperCase(),x,y,co,horloge,{calme,maxL:T.l-40,alpha:al});if(titre.l1)texte(titre.l1,x,y-co*1.22,Math.max(20,co*.45),'#fff',{alpha:al});
  if(titre.sous)texte(titre.sous,x,bas?T.y+T.h-58:y+co*.85,18,'#fff',{texte:true,alpha:al})
 }
 if(G.tuto&&mode==='tuto'&&!G.tuto.fin)tutoDessin()
}
function tutoDessin(){
 const u=G.tuto,o=G.h[1],ty=Math.max(T.y+19,Math.min(T.y+T.h*.16+20,Y(G.B.y-110)-38*T.K-26)),tc=T.h<400?26:30; // toujours au-dessus de l'arrivée de l'héroïne
 if(u.phase===1){texte('Crie ASSEMBLE !',T.x+T.l/2,ty,tc,'#ffd52e');return}
 texte(u.msg,T.x+T.l/2,ty,tc,'#ffd52e');
 if(visee||o.etat!=='pret')return;
 const k=calme?.6:(horloge%1.7)/1.7,q=k<.2?0:k<.7?(k-.2)/.5:1,L=Math.min(80,T.y+T.h-Y(o.y)-10),y=Y(o.y)-18*T.U+q*L;
 g.strokeStyle='#ffffffcc';g.lineWidth=5;g.lineCap='round';g.setLineDash([2,10]);g.beginPath();g.moveTo(X(o.x),Y(o.y)-18*T.U);g.lineTo(X(o.x),y);g.stroke();g.setLineDash([]);
 S.draw(g,'main',k<.12||k>.85?'ouverte':'tire',0,net(X(o.x)),net(y),Math.max(T.K,1.5))
}
let dernN=0;
function dessine(){
 g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingEnabled=false;g.globalAlpha=1;g.fillStyle='#43124f';g.fillRect(0,0,T.W,T.H);
 if(secousse.t>0&&!calme){const a=secousse.a*secousse.t/secousse.d;g.translate(net(Math.sin(horloge*95)*a),net(Math.cos(horloge*83)*a*.7))}
 g.drawImage(fond,T.x,T.y,fond.width*T.K,fond.height*T.K);
 const ev=evalue();triangle(ev);anneaux();elastiques();if(visee)lancePierre();bonk();
 const L=[{y:G.B.y,f:barbe},...G.h.map(o=>({y:o.y,f:()=>heros(o)})),...G.m.map(e=>({y:e.y,f:()=>menace(e,ev)}))];
 if(G.anim&&!G.anim.choc)for(const e of G.anim.pris)L.push({y:e.y,f:()=>sprite(e.type,{pigeon:'marche',crabe:'marche',impec:'choc'}[e.type]||'roule',0,e.x,e.y,{variante:3-(e.vie??3)})});
 L.sort((a,b)=>a.y-b.y).forEach(l=>l.f());
 if(mode!=='menu'&&!G.anim&&enJeu()){
  const n=ev.prises.length;if(n!==dernN){if(n>dernN&&mode==='jeu')son.cible(n);dernN=n;dessine.pop=horloge}
  if((n||ev.cactus.length)&&(ev.aire>=AIRE_MIN||ev.mega)){const q=calme?1:borne((horloge-dessine.pop)/.15,0,1),mal=ev.cactus.length&&!ev.mega;// sous le triangle : rien ne cache les prises
   const bas=G.h.reduce((a,o)=>o.y>a.y?o:a),y=Y(bas.y)+(visee?.k===bas.k?50:32),s=signe(valeur(ev));
   texte(mal?'Aïe ! '+s:s,X(ev.c.x),y<T.y+T.h-14?y:Y(Math.min(...G.h.map(o=>o.y)))-38*T.K-16,Math.min(36,22+n*2),mal?'#ff8f9b':'#ffd52e',{zoom:q<1?1.35-.35*q:0})}
 }
 if(visee)dessineVisee();
 else if(clavier&&enJeu()&&!G.anim&&angle!==null&&G.h[sel].etat==='pret'){const o=G.h[sel],x=X(o.x),y=Y(o.y-20),r=48*T.U;g.save();g.translate(x+Math.cos(angle)*r,y+Math.sin(angle)*r);g.rotate(angle);g.beginPath();g.moveTo(16,0);g.lineTo(-8,-12);g.lineTo(-3,0);g.lineTo(-8,12);g.closePath();g.lineWidth=6;g.lineJoin='round';g.strokeStyle=ENCRE;g.stroke();g.fillStyle='#fff';g.fill();g.restore()}
 dessineFx();g.setTransform(dpr,0,0,dpr,0,0);bandeau();interfaceJeu(ev)
}

/* ---------- Interface ---------- */
let polices=0;document.fonts?.addEventListener?.('loadingdone',()=>{polices++});
const vu={};const met=(k,v,f)=>{if(vu[k]!==v){vu[k]=v;f(v)}};
const txt=(id,v)=>met(id,v,s=>{$(id).textContent=s});
function bat(cl){const m=$('merg');m.classList.remove('perd','gagne');void m.offsetWidth;m.classList.add(cl)}
function interfaceJeu(ev){
 if(mode==='menu')return;
 met('m',G.merguez,n=>{$('merg').lastElementChild.textContent=n;$('merg').setAttribute('aria-label',n+' merguez')});
 txt('score',fmt(G.score));txt('manche',G.tuto?'Entraînement':'Manche '+G.manche+' / 4');
 txt('temps',G.tuto?'--':String(Math.max(0,Math.ceil(MANCHES[G.manche-1].d-G.t)))+' s');
 const [t,act,mega]=bouton(ev);
 met('bt',t+'|'+T.W+'|'+polices,()=>{
  const e=bt.children[1];e.textContent=t.replace(' !','\u00a0!');bt.style.fontSize='';
  // la police de repli est plus large que Bangers : on réduit jusqu'à ce que ça tienne
  for(let q=parseFloat(getComputedStyle(bt).fontSize);q>14&&(e.offsetWidth>bt.clientWidth-14||e.offsetHeight>bt.clientHeight-22);q--)bt.style.fontSize=q-1+'px'
 });met('bl',Math.round(G.loose),n=>{bt.children[0].style.transform=`scaleX(${n/100})`;bt.children[2].textContent='Loose '+n+' %'});
 met('ba',act+'|'+mega+'|'+(mega||G.tuto?.phase===1),()=>{bt.classList.toggle('actif',act);bt.classList.toggle('mega',mega);bt.classList.toggle('pulse',act&&(mega||G.tuto?.phase===1));bt.setAttribute('aria-disabled',!act)});
 if(!$('trio').hidden)met('vu',visee?visee.k:bulle?bulle.k:sel,n=>[...$('trio').children].forEach((d,k)=>d.classList.toggle('vu',k===n)));
 if(!$('trio').hidden)G.h.forEach((o,k)=>{const e=o.etat==='vol'||o.etat==='assemble'?'vol':G.sonne>0?'sonne':ev.prises.length>2||o.repos<.6?'coin':'fier';
  met('p'+k,e+nom(k),()=>{const d=$('trio').children[k],x=d.firstChild.getContext('2d');x.clearRect(0,0,64,64);x.drawImage(S.portrait(HEROS[k].id,e),0,0);d.lastChild.textContent=nom(k)})})
}
const mini=(w,h,f)=>{const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d');f(x);return k};
const ICONES=[
 x=>{x.strokeStyle='#7b2a82';x.lineWidth=3;x.beginPath();x.moveTo(24,22);x.lineTo(52,34);x.stroke();S.draw(x,'mouais','vise',0,24,45,1,{miroir:true});S.draw(x,'main','tire',0,52,24,1);},
 x=>{x.beginPath();x.moveTo(36,2);x.lineTo(69,44);x.lineTo(3,44);x.closePath();x.fillStyle='#37a3ea66';x.fill();x.strokeStyle='#e0508f';x.lineWidth=3;x.stroke();S.draw(x,'pigeon','porte',0,24,43,1);S.draw(x,'pigeon','marche',0,49,43,1,{miroir:true})},
 x=>{S.draw(x,'presque','choc',0,17,45,1);S.draw(x,'oups','choc',0,55,45,1,{miroir:true});S.draw(x,'mouais','pose',0,36,46,1);[[8,5],[64,5],[36,3]].forEach(p=>S.draw(x,'etoile','or',0,p[0],p[1],1))}];
const ICB={elastique:x=>{x.lineCap='round';for(const [l,q] of [[9,'#43124f'],[5,'#ff4f9a']]){x.lineWidth=l;x.strokeStyle=q;x.beginPath();x.moveTo(10,30);x.quadraticCurveTo(36,50,62,14);x.stroke()}},
 merguez:x=>{S.draw(x,'merguez','cuite',0,30,17,2);S.draw(x,'merguez','cuite',0,42,33,2)},
 voix:x=>{S.draw(x,'mouais','pose',0,20,45,1);x.strokeStyle='#ec4310';x.lineWidth=4;[12,20,28].forEach(r=>{x.beginPath();x.arc(32,22,r,-.6,.6);x.stroke()})},
 honte:x=>{x.fillStyle='#2a0d3a';x.fillRect(6,14,60,20);x.fillStyle='#8c7a94';x.fillRect(9,17,54,14);x.fillStyle='#ff9a1f';x.fillRect(9,17,32,14);x.fillStyle='#ffd52e';x.fillRect(9,17,32,4)}};
let garde=0;
// Un clic donné en plein jeu ne doit pas valider un écran qui vient d'apparaître.
const clic=(el,f)=>el.addEventListener('click',e=>{if(performance.now()<garde)return;f(e)});
function ecran(){
 const pn=$('panneau'),k=$('carte');$('hud').hidden=$('commande').hidden=mode==='menu';$('passer').hidden=mode!=='tuto';
 pn.hidden=enJeu();$('jeu').dataset.mode=mode;if(pn.hidden){k.innerHTML='';return}
 pn.className=mode+(mode==='fin'&&!G.termine?' gazette':'');garde=mode==='bonus'||mode==='fin'?performance.now()+(mode==='fin'?800:400):0;bloquees=new Set(tenues);
 k.style.animation='none';void k.offsetWidth;k.style.animation='';
 if(mode==='menu'){
  k.innerHTML=`<div class="corps"><div class="deux"><canvas id="affiche" role="img" aria-label="Trois héros en combinaison brillante, poing levé. Team de la loose : assemble !"></canvas><div class="t"><p>Leurs combinaisons ont rétréci au lavage. Les voilà attachés par des élastiques, et chargés du barbecue municipal.</p><ul class="consignes"><li>Tire un héros et lâche</li><li>Entoure les voleurs de merguez</li><li>Crie ASSEMBLE&nbsp;!</li></ul><details><summary>Baptiser les héros</summary><div id="noms"></div></details></div></div></div><div class="pied"><button id="go" class="b">Au secours !</button><span id="record"></span></div>`;
  k.querySelectorAll('.consignes li').forEach((li,i)=>li.prepend(mini(72,48,ICONES[i])));
  if(record)$('record').textContent='Record : '+fmt(record);
  const z=$('noms');HEROS.forEach((h,i)=>{const l=document.createElement('label'),n=document.createElement('input');l.textContent=['À gauche','Au centre','À droite'][i];n.maxLength=18;n.placeholder=h.nom;n.value=noms[i]||'';n.autocomplete='off';n.addEventListener('input',()=>{noms[i]=n.value.slice(0,18);memo.set('noms',noms)});l.append(n);z.append(l)});
  const r=document.createElement('button');r.textContent='Remettre les noms ridicules';r.onclick=()=>{noms=[];memo.set('noms',noms);z.querySelectorAll('input').forEach(n=>{n.value=''})};z.append(r);
  k.querySelector('details').addEventListener('toggle',e=>{if(e.target.open)e.target.scrollIntoView({block:'end'})});
  clic($('go'),()=>start())
 }else if(mode==='pause'){
  k.innerHTML='<div class="corps"><h2>Pause</h2><p>Les merguez refroidissent, les pigeons patientent.</p></div><div class="pied"><button id="go" class="b">Reprendre</button><button id="quitte" class="b">Abandonner avec panache</button></div>';
  clic($('go'),reprend);clic($('quitte'),menu)
 }else if(mode==='bonus'){
  k.innerHTML='<div class="corps"><h2>Manche tenue. On ne sait pas comment.</h2><p>La voisine offre 1 merguez. Et vous prenez quoi ?</p></div><div class="choix"></div>';
  G.choix.forEach((id,i)=>{const b=document.createElement('button');if(!i)b.id='go';b.append(mini(72,48,ICB[id]));const s=document.createElement('strong');s.textContent=BONUS[id][0];b.append(s,BONUS[id][1]);clic(b,()=>{bonus(i);c.focus({preventScroll:true})});k.lastChild.append(b)})
 }else{
  const ok=G.termine,s=G.st,t=!ok?'Barbecue perdu : les trois héros accusent le vent':G.victoire?'Le Professeur Impec décoiffé en public':`${G.merguez} ${plur(G.merguez,'merguez sauvée','merguez sauvées')}, ${G.perdues} ${plur(G.perdues,'regrettée','regrettées')}`;
  const ch=['La mairie parle d’un « succès au sens large ».','Les pigeons demandent une revanche.','Aucun témoin n’a compris la stratégie. Eux non plus.'][G.chapeau],li=(a,b)=>`<div><dt>${a}</dt><dd>${b}</dd></div>`;
  k.innerHTML=`<div class="corps"><header>La Gazette de la Loose</header><div class="deux"><div><h2>${t}</h2><canvas id="affiche" class="photo" role="img" aria-label="Photo de l’équipe"></canvas></div><div><p class="chapeau">${ch}${G.victoire?' Le Professeur demande s’il reste une place dans l’équipe.':''}</p><p class="total">${fmt(G.score)} points</p><p class="rang">${G.rang}</p><p>${G.nouveau?'Nouveau record. Même eux sont surpris.':'Record : '+fmt(record)}</p><dl>${li('Plus gros ASSEMBLE',s.meilleur)}${li(plur(s.cactus,'Cactus câliné','Cactus câlinés'),s.cactus)}${li(plur(s.coupes,'Élastique claqué','Élastiques claqués'),s.coupes)}${li(plur(s.highfives,'High five raté','High fives ratés'),s.highfives)}</dl></div></div></div><div class="pied"><button id="go" class="b">On remet ça</button><button id="quitte" class="b">Menu</button></div>`;
  clic($('go'),()=>start());clic($('quitte'),menu);dis(t+'. '+fmt(G.score)+' points. '+G.rang)
 }
 k.querySelector('.corps').scrollTop=0;if(mode!=='menu'||document.activeElement!==document.body)$('go')?.focus({preventScroll:true})
}

/* ---------- Affiche : trio pixel et lettres de feu ---------- */
function affiche(ts){
 const a=$('affiche');if(!a)return;const w=a.clientWidth,h=a.clientHeight,d=dpr;if(!w)return;
 if(a.width!==Math.round(w*d)||a.height!==Math.round(h*d)){a.width=Math.round(w*d);a.height=Math.round(h*d)}
 else if(calme&&a.dataset.ok>3)return;a.dataset.ok=+(a.dataset.ok||0)+(document.fonts?.status==='loading'?0:1);
 const x=a.getContext('2d'),m=mode==='menu',t=ts/1000%6,cx=w/2;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
 let poings=7,expr='fier',sy=0;
 if(m){
  x.fillStyle='#37a3ea';x.fillRect(0,0,w,h);x.fillStyle='#86d6ff';const n=14,an=calme?0:ts/9000;
  for(let i=0;i<n;i++){const q=an+i*TAU/n;x.beginPath();x.moveTo(cx,h*.5);x.lineTo(cx+Math.cos(q)*w*2,h*.5+Math.sin(q)*w*2);x.lineTo(cx+Math.cos(q+TAU/n/2)*w*2,h*.5+Math.sin(q+TAU/n/2)*w*2);x.fill()}
  if(!calme){poings=t<.5?0:t<1.3?5:7;expr=t>1.55&&t<2.3?'sonne':t>4&&t<4.7?'coin':'fier';if(t>1.55&&t<1.8)sy=Math.sin(t*90)*4*(1.8-t)/.25}
 }else if(!G.termine)expr='sonne';
 const I=S.affiche(expr,poings),s=m?Math.min(w*.96/192,h*.86/144):Math.min(w*.98/192,h*.98/144),dw=192*s,dh=144*s,z=Math.ceil(s*d-.01);
 // agrandissement entier puis réduction douce : pixels réguliers à toutes les tailles
 const big=affiche.cv||(affiche.cv=document.createElement('canvas'));if(affiche.cle!==I||big.width!==192*z){affiche.cle=I;big.width=192*z;big.height=144*z;const b=big.getContext('2d');b.imageSmoothingEnabled=false;b.drawImage(I,0,0,192*z,144*z)}
 x.imageSmoothingEnabled=Math.abs(s*d-z)>.01;x.imageSmoothingQuality='high';x.drawImage(big,Math.round(cx-dw/2),Math.round((m?h*.88:h)-dh+sy),dw,dh);
 if(m){
  if(!calme&&t>1.55&&t<2.2){const q=Math.min(1,(t-1.55)/.12);x.save();x.translate(cx+dw*.36,h*.13);x.rotate(.12);x.scale(1.5-.5*q,1.5-.5*q);x.font='40px '+TITRE;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=9;x.strokeStyle=ENCRE;x.strokeText('BONK !',0,0);x.fillStyle='#ffd52e';x.fillText('BONK !',0,0);x.restore();[-.42,-.25,.12,.42].forEach((p,i)=>S.draw(x,'etoile','or',0,cx+dw*p,h*(.1+.06*(i%2)),2,{angle:t*5}))}
  const co=Math.min(w*.135,h*.175);S.logo(x,cx,h-co*1.32,co,ts/1000,{calme,maxL:w*.95})
 }
}

/* ---------- Démarrage ---------- */
$('son').addEventListener('click',()=>bascule());$('pause').addEventListener('click',()=>pause());
for(const b of [$('son'),$('pause'),$('passer')])b.addEventListener('mousedown',e=>e.preventDefault());
clic($('passer'),()=>passer());
function passer(){if(mode!=='tuto'&&!(mode==='pause'&&avant==='tuto'))return false;annule();debutManche(1);return true}
S.draw($('merg').firstElementChild.getContext('2d'),'merguez','cuite',0,8,4,1);
HEROS.forEach(()=>{const d=document.createElement('div'),k=document.createElement('canvas'),s=document.createElement('span');k.width=k.height=64;d.append(k,s);$('trio').append(d)});
dispose();partie();etatSon();ecran();
addEventListener('resize',dispose);if(window.ResizeObserver)new ResizeObserver(()=>{if($('jeu').clientWidth!==T.W||$('jeu').clientHeight!==T.H)dispose()}).observe($('jeu'));
let av=0;
function image(ts){
 const dt=Math.min(.05,Math.max(0,(ts-av)/1000));av=ts;if(!fige)avance(dt);
 if(G.anim)claque=horloge;son.musique(mode==='jeu'&&!fige);dessine();affiche(ts);requestAnimationFrame(image)
}
requestAnimationFrame(image);

/* ---------- Contrat de test ---------- */
window.jeu={
 start(o){start(o||{})},step(dt){avance(+dt||0)},fige(b){fige=!!b;surplus=0},
 apercu:(k,dx,dy)=>apercu(k,dx,dy).h, // hors contrat : arrivée prévue des trois héros
 state(){
  const ev=evalue(),b=bouton(ev);
  return JSON.parse(JSON.stringify({mode,manche:G.manche,t:G.t,duree:MANCHES[G.manche-1].d,reel:G.reel,score:G.score,record,rang:G.rang,merguez:G.merguez,perdues:G.perdues,portees:portees(),loose:G.loose,bonus:G.bonus,choix:mode==='bonus'?G.choix:[],
   terrain:{x:T.x,y:T.y,l:T.l,h:T.h,U:T.U,FW:T.FW,FH:T.FH},bbq:G.B,heros:G.h.map((o,k)=>({id:HEROS[k].id,nom:nom(k),x:o.x,y:o.y,etat:o.etat})),coupe:G.coupe,
   menaces:G.m.map(e=>({id:e.id,type:e.type,x:e.x,y:e.y,etat:e.etat,porte:!!e.porte})),boss:G.boss?{vie:G.boss.vie,porte:G.boss.porte}:null,
   aire:ev.aire,prises:ev.prises.length,cactusDedans:ev.cactus.length,peutAssembler:b[1],bouton:b[0],stats:G.st,victoire:mode==='fin'?!!G.victoire:null}))
 },
 action(type,p={}){
  switch(type){
   case'lance':return lance(p.heros,+p.dx,+p.dy);
   case'assemble':return assemble();
   case'pause':return pause();case'reprendre':return reprend();case'menu':return menu();
   case'bonus':return bonus(p.i);case'passer':return passer();
   case'place':if(!Array.isArray(p.heros)||p.heros.length!==3)return false;annule();G.anim=null;G.arret=0;p.heros.forEach((q,k)=>Object.assign(G.h[k],{x:borne(+q[0],RAYON,T.FW-RAYON),y:parY(+q[1]),etat:'pret',reste:0,file:null}));return true;
   case'ajoute':{
    if(!R[p.menace])return false;const x=+p.x,y=+p.y;
    if(p.menace==='impec'){if(G.boss)return false;G.boss=naissance('impec',x,y,{etat:'orbite',porte:p.porte?1:0,vie:3,a:0,vole:5,seme:8,age:1});return true}
    const e=naissance(p.menace,x,y);e.v=60;
    if(p.menace==='pigeon'){e.oy=-11;if(p.porte){e.porte=true;envol(e)}}
    else if(p.menace==='trot'){e.v=110;if(p.porte){e.porte=true;e.etat='sort';const a=alea()*TAU;e.v=sortie(e,Math.cos(a),Math.sin(a))/3.2}}
    else if(p.menace==='cactus'){e.etat='traverse';sortie(e,x<T.FW/2?1:-1,0)}else e.etat='coupe';
    return true}
   case'vide':G.m=[];G.boss=null;return true;
   case'regle':
    if(p.manche>=1&&p.manche<=4)debutManche(p.manche|0);
    if(p.merguez!==undefined)G.merguez=borne(p.merguez|0,0,MAX_MERG);if(p.loose!==undefined)G.loose=borne(+p.loose,0,100);
    if(p.t!==undefined){G.t=+p.t;const v=MANCHES[G.manche-1].v;G.annoncee=null;G.vague=v.findIndex(w=>w[0]>=G.t);if(G.vague<0)G.vague=v.length;barbecue()}return true
  }return false
 }
};
})();

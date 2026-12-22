globalThis.TTTSilniki = {
psy: function (D) {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function rngOf(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function normal(r){let u=0,v=0;while(u===0)u=r();while(v===0)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
const Phi = z => 0.5*(1+erf(z/Math.SQRT2));
function erf(x){const s=Math.sign(x);x=Math.abs(x);const t=1/(1+0.3275911*x);const y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);return s*y}
function fromZ(z,[mn,ty,mx]){return z<0? ty+z*(ty-mn)/1.96 : ty+z*(mx-ty)/1.96}
function pct(v,[mn,ty,mx]){const s=v<ty?(ty-mn)/1.96:(mx-ty)/1.96;return s>0?Phi((v-ty)/s):(v<ty?0:v>ty?1:.5)}
const scisnij = z => 1.96*Math.tanh(z/1.96);
function pick(r,pairs){const tot=pairs.reduce((a,p)=>a+p[1],0);let x=r()*tot;for(const p of pairs){x-=p[1];if(x<=0)return p[0]}return pairs[pairs.length-1][0]}

let AL=null,ALERGIE_IDS={};
function ustawAlergie(){AL=D&&D.alergie||null;ALERGIE_IDS=AL?{[AL.pokarmowa.schorzenie]:'pokarmowa',[AL.srodowiskowa.schorzenie]:'srodowiskowa'}:{}}
ustawAlergie();
const bazaSchorzenia=s=>ALERGIE_IDS[s]?AL[ALERGIE_IDS[s]].baza:0;
function szansaAlergii(zdrowie,rodzaj){const A=AL[rodzaj],w=zdrowie.find(z=>z[0]===A.schorzenie),p=w?w[1]:A.baza;
  return Math.min(A.baza*A.przesuniecie_rasy[1],Math.max(A.baza*A.przesuniecie_rasy[0],p))}
function zKrzywej(r,pk){const u=r();for(let i=1;i<pk.length;i++){const a=pk[i-1],b=pk[i];
  if(u<=b.udzial)return b.udzial>a.udzial?a.wiek_lat+(b.wiek_lat-a.wiek_lat)*(u-a.udzial)/(b.udzial-a.udzial):a.wiek_lat}
  return pk[pk.length-1].wiek_lat}
function bezPowtorzen(r,pary,n){const pula=pary.filter(p=>p[1]>0),out=[];
  while(out.length<n&&pula.length){const x=pick(r,pula);out.push(x);pula.splice(pula.findIndex(p=>p[0]===x),1)}return out}
function poisson(r,l){const g=Math.exp(-l);let k=0,p=1;for(;;){p*=r();if(p<=g)return k;k++}}
function nasilenieAlergii(r){const poz=pick(r,AL.nasilenie.poziomy.map(x=>[x,x.udzial]));return Math.round((poz.pvas[0]+r()*(poz.pvas[1]-poz.pvas[0]))*10)/10}
function stanAlergii(r,A,lata){const R=AL.rozpoznanie;
  if(r()<R.dno+R.dodatek*Math.exp(-Math.max(0,lata)/R.tau_lat))return A.stany.find(s=>s.id==='nierozpoznana');
  return pick(r,A.stany.filter(s=>s.id!=='nierozpoznana').map(s=>[s,s.udzial]))}
const czynnikStanu=(r,s)=>s.skutecznosc==null||r()<s.skutecznosc?(s.czynnik_swiadu??1):1;
const stopienPvas=v=>v<4?1:v<6.5?2:3;
function losujAlergie(r,zdrowie,wiek){if(!AL)return null;
  const PS=AL.srodowiskowa,PP=AL.pokarmowa,pS=szansaAlergii(zdrowie,'srodowiskowa'),pP=szansaAlergii(zdrowie,'pokarmowa');
  const W={szansa:{srodowiskowa:pS,pokarmowa:pP},srodowiskowa:null,pokarmowa:null};
  if(r()<pS){const cal=r()<PS.caloroczna.udzial;
    const al=cal?PS.alergeny.filter(a=>r()<a.przy_calorocznej).map(a=>a.id)
      :bezPowtorzen(r,PS.alergeny.map(a=>[a.id,a.waga_sezonowa]),pick(r,PS.liczba_grup_sezonowych.map(x=>[x.liczba,x.udzial])));
    const poczatek=Math.round(zKrzywej(r,PS.poczatek.punkty)*10)/10,pvas=nasilenieAlergii(r),objawy=wiek>=poczatek;
    const e={caloroczna:cal,alergeny:al,poczatek_lat:poczatek,pvas,objawy,stan:null,klient_wie:false,czynnik:1,swiad_miesiace:Array(12).fill(0)};
    if(objawy){const s=stanAlergii(r,PS,wiek-poczatek);e.stan=s.id;e.klient_wie=s.id!=='nierozpoznana';e.czynnik=czynnikStanu(r,s);
      for(let m=0;m<12;m++){const nat=Math.max(0,...al.map(id=>PS.alergeny.find(a=>a.id===id).miesiace[m]));
        e.swiad_miesiace[m]=Math.round(pvas*PS.czynnik_miesiaca[nat]*e.czynnik*10)/10}}
    W.srodowiskowa=e}
  const pZnana=Math.min(PP.limit_szansy,pP*(W.srodowiskowa?PP.mnoznik_przy_srodowiskowej:1));
  if(r()<Math.min(1,pZnana*PP.mnoznik_podatnosci)){
    const lista=bezPowtorzen(r,PP.alergeny.map(a=>[a.skladnik,a.alergennosc]),pick(r,PP.liczba_alergenow.map(x=>[x.liczba,x.udzial])));
    for(const k of PP.krzyzowe)if(lista.includes(k.z)&&!lista.includes(k.na)&&lista.length<PP.limit_alergenow&&r()<k.szansa)lista.push(k.na);
    const eksp=Object.fromEntries(PP.alergeny.map(a=>[a.skladnik,a.ekspozycja])),uczulenia=[],utajone=[];
    for(const a of lista)(r()<eksp[a]?uczulenia:utajone).push(a);
    const pr=PP.dawka.prog_g_bialka_na_kg,hy=PP.dawka.reakcja_na_hydrolizat;
    const prog=Math.round(pr.mediana*Math.exp(pr.sigma*normal(r))*1000)/1000,hydro={czesciowa:r()<hy.czesciowa,pelna:r()<hy.pelna};
    const poczatek=Math.round(zKrzywej(r,PP.poczatek.punkty)*10)/10,pvas=nasilenieAlergii(r),objawy=uczulenia.length>0&&wiek>=poczatek;
    const e={podatnosc:lista,uczulenia,utajone,prog_g_bialka_na_kg:prog,reakcja_na_hydrolizat:hydro,poczatek_lat:poczatek,pvas,objawy,
      stan:null,klient_wie:false,lista_klienta:null,je_alergeny:false,czynnik:1,swiad:0};
    if(objawy){const s=stanAlergii(r,PP,wiek-poczatek);e.stan=s.id;e.klient_wie=s.id!=='nierozpoznana';e.czynnik=czynnikStanu(r,s);
      e.je_alergeny=r()<(s.jedzenie_alergenow??1);e.swiad=e.je_alergeny?Math.round(pvas*e.czynnik*10)/10:0;
      const L=PP.lista_klienta.find(x=>x.stan===s.id);
      if(L){const kl=uczulenia.filter(()=>r()<L.trafienie),inne=PP.alergeny.filter(a=>!uczulenia.includes(a.skladnik)).map(a=>[a.skladnik,a.alergennosc*a.ekspozycja]);
        for(let i=poisson(r,L.falszywe_srednio);i>0;i--){const x=pick(r,inne);if(!kl.includes(x))kl.push(x)}e.lista_klienta=kl}}
    W.pokarmowa=e}
  return W}

function wyglad(gt){
  const al={},dom={};for(const g of D.geny){al[g.id]=g.allele;dom[g.id]=g.domyslny}
  const p={};for(const g of D.geny)p[g.id]=gt[g.id]||[dom[g.id],dom[g.id]];
  const domin=g=>p[g].reduce((a,b)=>al[g].indexOf(a)<=al[g].indexOf(b)?a:b);
  const homo=(g,a)=>p[g][0]===a&&p[g][1]===a;
  const szata=homo('Cu','Cu')?'krecona':p.F.includes('F')?'szorstka':'gladka';
  const eu=(homo('B','b')||homo('Co','co'))?'czekoladowe':homo('D','d')?'szare':'czarne';
  let um;
  if(homo('S','sw'))um='biale';
  else if(homo('E','e'))um=homo('I','i')?'biale':'plowe';
  else if(domin('K')==='KB')um=eu;
  else if(domin('K')==='kbr')um='pregowane';
  else um={ay:'plowe',aw:'wilczaste',at:'podpalane',a:eu}[domin('A')];
  return{dlugosc_siersci:homo('L','l')?'dluga':'krotka',szata,umaszczenie:um,maska:p.E.includes('Em')&&!homo('E','e')?'tak':'nie',_eu:eu,_bialeLaty:domin('S'),_merle:p.M.includes('M')}
}
function klasyfikuj(f,k){
  if(!k)return null;
  for(const o of k.odmiany){let ok=true;for(const[c,w]of Object.entries(o.warunki)){const lst=Array.isArray(w)?w:[w];if(!lst.includes(f[c])){ok=false;break}}if(ok)return o.nazwa.pl}
  return k.poza_wzorcem.pl;
}

const CZYNNIKI={
  A:{nazwa:'sprawność ruchowa',l:{szybkosc:.8,przyspieszenie:.8,zwinnosc:.75,skocznosc:.75,koordynacja:.7,wytrzymalosc:.65,sila:.65,skakanie:.35,aktywnosc:.3}},
  M:{nazwa:'masa ciała',l:{sila:.4,szybkosc:-.25,przyspieszenie:-.3,zwinnosc:-.3,skocznosc:-.3}},
  P:{nazwa:'popęd łowiecki',l:{pogon:.8,polowanie:.8,tropienie:.55,aportowanie:.55,chwyt:.5,zaganianie:.45,motywacja_zabawa:.45,zucie:.3,kopanie:.25}},
  E:{nazwa:'pobudzenie',l:{pobudliwosc:.7,aktywnosc:.65,tolerancja_frustracji:-.5,reaktywnosc:.45,szczekliwosc:.45,motywacja_zabawa:.3}},
  L:{nazwa:'lękliwość',l:{odpornosc:-.7,wrazliwosc:.65,nieufnosc_obcych:.5,reaktywnosc:.45,tolerancja_frustracji:-.3,obrona:.3,towarzyskosc_psy:-.3}},
  W:{nazwa:'nastawienie na człowieka',l:{checia_wspolpracy:.7,motywacja_kontakt:.65,przywiazanie:.55,samodzielnosc:-.55,motywacja_jedzenie:.3,motywacja_zabawa:.3,aportowanie:.3}},
  O:{nazwa:'praca pyskiem',l:{pyskowanie:.65,noszenie:.65,zucie:.5,chwyt:.45,aportowanie:.35}},
};
const SZANSA_WYJATKU=0.12, CZYNNIKI_WYJATKU=['A','P','E','L','W'], Z_WYJATKU=2.55;
const MIESZANIEC='mieszaniec';

function losujCechy(r,S,zw){ // pies z profilu rasy: czynniki wspólne, reszta własna, rzadki wyjątek
  const F={};for(const k of Object.keys(CZYNNIKI))F[k]=k==='M'?Math.max(-2,Math.min(2,zw)):normal(r);
  let wyjatek=null;
  if(r()<SZANSA_WYJATKU){const k=CZYNNIKI_WYJATKU[Math.floor(r()*CZYNNIKI_WYJATKU.length)],znak=r()<.5?-1:1;
    F[k]=znak*(2.4+r()*0.8);wyjatek={czynnik:k,nazwa:CZYNNIKI[k].nazwa,kierunek:znak>0?'wyżej':'niżej'}}
  const cechy={};
  for(const c of D.cechy){const z=S.cechy[c.id]||[0,50,100,0];let wsp=0,var_=0,odWyj=false;
    for(const[k,cz]of Object.entries(CZYNNIKI)){const l=cz.l[c.id];if(!l)continue;wsp+=l*F[k];var_+=l*l;if(wyjatek&&k===wyjatek.czynnik)odWyj=true}
    const zz=wsp+Math.sqrt(Math.max(0,1-var_))*normal(r);
    const v=Math.max(0,Math.min(100,Math.round(fromZ(odWyj?Math.max(-Z_WYJATKU,Math.min(Z_WYJATKU,zz)):scisnij(zz),z))));
    cechy[c.id]={v,wyj:v<z[0]||v>z[2],z,p:pct(v,z)}}
  return{cechy,wyjatek}}

const D_PASMA=10, P_PASMA=[.005,.12,.75,.12,.005]; // 10 punktów osi = 2 w skali 1–20; szacunek do kalibracji
function wPasmie(u,a,b){const lo=Math.min(a,b),hi=Math.max(a,b),d=D_PASMA;
  const odc=[[lo-2*d,lo-d],[lo-d,lo],[lo,hi],[hi,hi+d],[hi+d,hi+2*d]];let acc=0;
  for(let i=0;i<5;i++){const p=P_PASMA[i];if(u<=acc+p||i===4){const t=Math.min(1,Math.max(0,(u-acc)/p)),[x0,x1]=odc[i];return x0+t*(x1-x0)}acc+=p}}
function dziecko(rd,A,B){const F={};for(const k of Object.keys(CZYNNIKI))F[k]=k==='M'?0:normal(rd);const out={};
  for(const c of D.cechy){let wsp=0,var_=0;for(const[k,cz]of Object.entries(CZYNNIKI)){const l=cz.l[c.id];if(!l||k==='M')continue;wsp+=l*F[k];var_+=l*l}
    const u=Phi(wsp+Math.sqrt(Math.max(0,1-var_))*normal(rd));
    out[c.id]=Math.max(0,Math.min(100,Math.round(wPasmie(u,A[c.id],B[c.id]))))}
  return out}
function dziedziczCechy(rd,ped,mix){const przodkowie=[];
  const wezel=(n,d)=>{if(n.lisc){const{cechy,wyjatek}=losujCechy(rd,sub(n.lisc),normal(rd));const v=Object.fromEntries(Object.entries(cechy).map(([k,x])=>[k,x.v]));
      przodkowie.push({pokolenie:d,rasa:nazwaSkladnika(n.lisc),wyjatek:wyjatek?.nazwa||null,cechy:v});n.zal=[v,v];return v}
    const a=wezel(n.c[0],d+1),b=wezel(n.c[1],d+1),x=dziecko(rd,a,b);n.rodzice=[a,b];
    const[la,ha]=n.c[0].zal,[lb,hb]=n.c[1].zal,lo={},hi={};
    for(const k in x){lo[k]=Math.min(la[k],lb[k]);hi[k]=Math.max(ha[k],hb[k]);x[k]=Math.max(lo[k]-2*D_PASMA,Math.min(hi[k]+2*D_PASMA,x[k]))}
    n.zal=[lo,hi];return x};
  const v=wezel(ped.tree,0),[A,B]=ped.tree.rodzice,nad=ped.X?.nadpisania?.cechy||{};
  const cechy={};for(const c of D.cechy){const lo=Math.min(A[c.id],B[c.id]),hi=Math.max(A[c.id],B[c.id]);
    const x=Math.max(0,Math.min(100,v[c.id]+(nad[c.id]||0))),z=[lo,(lo+hi)/2,hi,mix.S.cechy[c.id][3]];
    cechy[c.id]={v:x,wyj:x<lo-D_PASMA||x>hi+D_PASMA,z,p:pct(x,z),rodzice:[A[c.id],B[c.id]],rasa:mix.S.cechy[c.id]}}
  return{cechy,przodkowie}}

const GRUPY_GWIAZDEK=[
  ['Atletyczność',{szybkosc:1,przyspieszenie:1,zwinnosc:1,skocznosc:1,koordynacja:1,wytrzymalosc:1,sila:1}],
  ['Energia',{aktywnosc:1,pobudliwosc:1,wytrzymalosc:.5}],
  ['Opanowanie',{odpornosc:1,tolerancja_frustracji:1,reaktywnosc:-1,wrazliwosc:-.5,pobudliwosc:-.5}],
  ['Współpraca',{checia_wspolpracy:1,przywiazanie:.7,motywacja_kontakt:.5,samodzielnosc:-.5}],
  ['Łatwość motywowania',{motywacja_jedzenie:1,motywacja_zabawa:1,motywacja_kontakt:1}],
  ['Towarzyskość',{towarzyskosc_psy:1,nieufnosc_obcych:-1}],
  ['Instynkt łowiecki',{pogon:1,polowanie:1,tropienie:.7}],
  ['Czujność i obrona',{obrona:1,nieufnosc_obcych:.7,szczekliwosc:.5}],
  ['Praca pyskiem',{chwyt:1,zucie:.7,pyskowanie:.7,noszenie:.5,aportowanie:.5}],
];
const srW=(cechy,w)=>{let s=0,n=0;for(const[k,x]of Object.entries(w)){const v=cechy[k].v;s+=Math.abs(x)*(x<0?100-v:v);n+=Math.abs(x)}return s/n};
function gwiazdkiGrup(cechy){return GRUPY_GWIAZDEK.map(([nazwa,w])=>{const v=srW(cechy,w);return{nazwa,v:Math.round(v),g:Math.max(.5,Math.min(5,Math.round((v-20)/6)/2))}})}
const ZACHOWANIA=[
  ['Naskakiwanie na ludzi',{skakanie:.5,pobudliwosc:.3,motywacja_kontakt:.2},'szczeniece'],
  ['Gryzienie rąk i ubrań',{pyskowanie:.5,chwyt:.3,pobudliwosc:.2},'szczeniece'],
  ['Niszczenie i gryzienie przedmiotów',{zucie:.6,aktywnosc:.2,tolerancja_frustracji:-.2},'szczeniece'],
  ['Kopanie w ogrodzie',{kopanie:.7,aktywnosc:.15,tropienie:.15},'stale'],
  ['Szczekanie na przechodniów',{szczekliwosc:.4,reaktywnosc:.3,obrona:.3},'stale'],
  ['Ciągnięcie na smyczy',{aktywnosc:.3,pogon:.3,pobudliwosc:.2,samodzielnosc:.2},'stale'],
  ['Gonienie rowerów, kotów i aut',{pogon:.6,polowanie:.2,reaktywnosc:.2},'stale'],
];
const NASILENIE=['brak','łagodne','umiarkowane','silne'];
function wiekZach(w,typ){return typ==='szczeniece'?(w<1?1.25:w<2?1:.75):(w<1?.85:1)}
function zachowania(cechy,wiek,rb){
  const wych=Phi(normal(rb)); // 0 = zaniedbane, 1 = bardzo dobre wychowanie i trening dotąd
  const lista=ZACHOWANIA.map(([nazwa,w,typ])=>{const sk=srW(cechy,w);
    const v=Math.max(0,Math.min(100,Math.round(sk*wiekZach(wiek,typ)*(1.3-0.6*wych)+normal(rb)*8)));
    return{nazwa,v,sklonnosc:Math.round(sk),n:v<45?0:v<60?1:v<75?2:3}});
  return{wychowanie:Math.round(wych*100),lista}}
const ZABAWY=[
  ['Pogoń za piłką lub zabawką',{pogon:.6,motywacja_zabawa:.4}],
  ['Aportowanie',{aportowanie:.6,noszenie:.2,motywacja_zabawa:.2}],
  ['Szarpanie',{chwyt:.5,zucie:.2,motywacja_zabawa:.3}],
  ['Węszenie i szukanie jedzenia',{tropienie:.5,motywacja_jedzenie:.5}],
  ['Gryzak i rozszarpywanie',{zucie:.7,motywacja_jedzenie:.3}],
  ['Kopanie i rycie',{kopanie:.7,tropienie:.3}],
  ['Skoki i wspinanie',{skakanie:.6,skocznosc:.2,aktywnosc:.2}],
  ['Pieszczoty i wspólna zabawa',{motywacja_kontakt:.6,przywiazanie:.4}],
];
function preferowanaZabawa(cechy){return ZABAWY.map(([nazwa,w])=>({nazwa,v:Math.round(srW(cechy,w))})).sort((a,b)=>b.v-a.v)}

function mieszajZakresy(cz){ // [[ [mn,ty,mx,zm], w ], ...] → zakres sumaryczny, typowo średnio ważone
  const s=cz.reduce((a,c)=>a+c[1],0);
  return[Math.min(...cz.map(c=>c[0][0])),Math.round(cz.reduce((a,c)=>a+c[0][1]*c[1],0)/s*10)/10,Math.max(...cz.map(c=>c[0][2])),cz.every(c=>c[0][3])?1:0];
}
const idx=id=>D.rasy.findIndex(r=>r.id===id);
const sub=k=>D.rasy[k.ri].subpopulacje[k.si];
const masaK=k=>sub(k).biologia.waga_kg.pies[1];
function wybierzSub(sel,ri,warianty){const R=D.rasy[ri];let c=R.subpopulacje.map((s,i)=>[i,s.udzial||0,s]);
  if(warianty)c=c.filter(x=>warianty.includes(x[2].wariant));
  if(!c.some(x=>x[1]>0))c=c.map(x=>[x[0],1]);return pick(sel,c.map(x=>[x[0],x[1]]))}
function lisc(sel,ri,warianty){return{ri,si:wybierzSub(sel,ri,warianty)}}
function liscLosowy(sel,bezKundla){const M=D.mieszance;
  if(!bezKundla&&sel()<M.rodowod.kundel)return lisc(sel,idx('kundel'));
  const w=Object.entries(M.wagi).filter(([k,v])=>typeof v==='number'&&idx(k)>=0).map(([k,v])=>[idx(k),v]);
  return lisc(sel,pick(sel,w))}
function liscie(n,d=0,strona=-1,out=[]){if(n.lisc){out.push({k:n.lisc,u:2**-d,strona});return out}
  n.c.forEach((x,i)=>liscie(x,d+1,d===0?i:strona,out));return out}
function masaWezla(n){const l=liscie(n);const s=l.reduce((a,x)=>a+x.u,0);return Math.exp(l.reduce((a,x)=>a+x.u/s*Math.log(masaK(x.k)),0))}
const zgodne=(a,b)=>{const m1=masaWezla(a),m2=masaWezla(b);return Math.max(m1,m2)/Math.min(m1,m2)<=D.mieszance.rodowod.limit_masy};
function para(sel,fa,fb){const a=fa();let b;for(let t=0;t<40;t++){b=fb();if(zgodne(a,b))break}return{c:[a,b]}}
function drzewo(sel,d){const R=D.mieszance.rodowod;
  if(d>=R.pokolenia||(d>0&&sel()<R.czysty[d-1]))return{lisc:liscLosowy(sel)};
  return para(sel,()=>drzewo(sel,d+1),()=>drzewo(sel,d+1))}
function rodowodKrzyzowki(sel,X){
  const A=lisc(sel,idx(X.a.rasa),X.a.warianty),B=lisc(sel,idx(X.b.rasa),X.b.warianty);
  const pok=pick(sel,Object.entries(X.pokolenia));
  if(pok==='F1')return{tree:{c:[{lisc:A},{lisc:B}]},pok};
  if(pok==='F1b')return{tree:{c:[{c:[{lisc:A},{lisc:B}]},{lisc:B}]},pok};
  const t=d=>d===3?{lisc:sel()<.6?B:A}:{c:[t(d+1),t(d+1)]};
  for(;;){const tr=t(0),l=liscie(tr);if(l.some(x=>x.k===A)&&l.some(x=>x.k===B))return{tree:tr,pok:'wielopokoleniowy'}}
}
function rodowod(sel,kNazwana){
  for(let t=0;;t++){const p=rodowodRaz(sel,kNazwana),r=new Set(liscie(p.tree).map(x=>D.rasy[x.k.ri].id));
    if(r.size>1||r.has('kundel')||t>=40)return p}
}
function rodowodRaz(sel,kNazwana){
  const M=D.mieszance,kr=D.krzyzowki.filter(x=>idx(x.a.rasa)>=0&&idx(x.b.rasa)>=0);
  if(kNazwana!=null){const X=D.krzyzowki[kNazwana];return{...rodowodKrzyzowki(sel,X),X}}
  const kat=pick(sel,Object.entries(M.kategorie).filter(([k,v])=>typeof v==='number'));
  if(kat==='F1'||kat==='F1b'){
    if(sel()<M.rodowod.nazwane_wsrod_F1){const X=pick(sel,kr.map(x=>[x,x.waga]));return{...rodowodKrzyzowki(sel,X),X}}
    const a={lisc:liscLosowy(sel,true)};let b;
    for(let t=0;t<60;t++){b={lisc:liscLosowy(sel,true)};if(b.lisc.ri!==a.lisc.ri&&zgodne(a,b))break}
    const f1={c:[a,b]};
    return kat==='F1'?{tree:f1,pok:'F1'}:{tree:{c:[f1,{lisc:f1.c[sel()<.5?0:1].lisc}]},pok:'F1b'};
  }
  if(kat==='w_typie'){const X=liscLosowy(sel,true);return{tree:{c:[{lisc:X},{c:[{lisc:X},{c:[{lisc:X},{lisc:liscLosowy(sel)}]}]}]},pok:'w_typie'}}
  return{tree:drzewo(sel,0),pok:'wielopokoleniowy'};
}
function genyDrzewa(sel,tree,g){
  const wezel=(n)=>{if(n.lisc){const f=sub(n.lisc).geny[g.id]||{[g.domyslny]:1},pr=Object.entries(f);return[pick(sel,pr),pick(sel,pr)]}
    const a=wezel(n.c[0]),b=wezel(n.c[1]);return[a[sel()<.5?0:1],b[sel()<.5?0:1]]};
  for(let k=0;k<20;k++){const p=wezel(tree);if(!g.letalne.some(l=>l[0]===p[0]&&l[1]===p[1]))return p}
  return[g.domyslny,g.domyslny];
}
const krotkieNogi=k=>{const v=sub(k).wyglad.cechy.dlugosc_nog;return v==='krotkie'?1:v&&typeof v==='object'?(v.krotkie||0):0};
function cddy(sel,n){if(n.lisc){const p=krotkieNogi(n.lisc);return[sel()<p?'C':'n',sel()<p?'C':'n']}
  const a=cddy(sel,n.c[0]),b=cddy(sel,n.c[1]);return[a[sel()<.5?0:1],b[sel()<.5?0:1]]}
function zbudujMieszanca(sel,ped,plec){
  const M=D.mieszance,l=liscie(ped.tree),sk={};
  for(const x of l){const key=x.k.ri+'.'+x.k.si;(sk[key]??={k:x.k,w:0,s:[0,0]}).w+=x.u;sk[key].s[x.strona]+=x.u*2}
  const sklad=Object.values(sk).sort((a,b)=>b.w-a.w);
  const S={cechy:{},biologia:{},zdrowie:[],wyglad:null};
  for(const c of D.cechy)S.cechy[c.id]=mieszajZakresy(sklad.map(k=>[sub(k.k).cechy[c.id]||[0,50,100,0],k.w]));
  const nad=ped.X?.nadpisania;
  if(nad?.cechy)for(const[c,dz]of Object.entries(nad.cechy)){const z=S.cechy[c];z[1]=Math.max(z[0],Math.min(z[2],z[1]+dz))}
  const F1=ped.pok==='F1',rz=F1?M.cialo.rozrzut_F1:M.cialo.rozrzut;
  const sigS=M.cialo.segregacja,lnM=n=>{if(n.lisc){const w=sub(n.lisc).biologia.waga_kg.pies;return Math.log(w[1])+normal(sel)*Math.log(w[2]/w[1])/1.96}
    return(lnM(n.c[0])+lnM(n.c[1]))/2+normal(sel)*sigS};
  const geo=f=>Math.exp(sklad.reduce((a,k)=>a+k.w*Math.log(f(sub(k.k).biologia)),0));
  const wPies=Math.exp(lnM(ped.tree)),skala=wPies/geo(x=>x.waga_kg.pies[1]);
  for(const[b,rr,wyk]of[['waga_kg',rz,1],['wzrost_cm',rz/2,1/3]]){S.biologia[b]={};
    for(const pl of['pies','suka']){const ty=geo(x=>x[b][pl][1])*skala**wyk;S.biologia[b][pl]=[+(ty*(1-rr)).toFixed(1),+ty.toFixed(1),+(ty*(1+rr)).toFixed(1),0]}}
  for(const b of['wiek_dorastania_mies','wielkosc_miotu','dlugosc_zycia_lat'])S.biologia[b]=mieszajZakresy(sklad.map(k=>[sub(k.k).biologia[b],k.w]));
  const H=1-sklad.reduce((a,k)=>a+k.w*k.w,0),wgTy=S.biologia.waga_kg.pies[1];
  const premia=H*M.cialo.premia_zycia.find(([g])=>wgTy<=g)[1];
  const z=S.biologia.dlugosc_zycia_lat;S.biologia.dlugosc_zycia_lat=[z[0],+(z[1]+premia).toFixed(1),+(z[2]+premia).toFixed(1),0];
  const gt={};for(const g of D.geny)if(sklad.some(k=>sub(k.k).geny[g.id]))gt[g.id]=genyDrzewa(sel,ped.tree,g);
  const C=cddy(sel,ped.tree),krotkie=C.includes('C');
  const ids=[...new Set([...sklad.flatMap(k=>sub(k.k).zdrowie.map(z=>z[0])),...Object.keys(ALERGIE_IDS)])];
  const pDla=(k,s)=>(sub(k).zdrowie.find(z=>z[0]===s)||[0,bazaSchorzenia(s)])[1];
  for(const s of ids){const tryb=D.schorzenia[s]?.dziedziczenie||'zlozone';let p;
    if(tryb==='recesywne'){const q=i=>sklad.reduce((a,k)=>a+k.s[i]*Math.sqrt(pDla(k.k,s)),0);p=q(0)*q(1)}
    else if(tryb==='cddy'){const grupa=sklad.filter(k=>(krotkieNogi(k.k)>0)===krotkie);const g=grupa.length?grupa:sklad,sw=g.reduce((a,k)=>a+k.w,0);p=g.reduce((a,k)=>a+k.w*pDla(k.k,s),0)/sw}
    else p=sklad.reduce((a,k)=>a+k.w*pDla(k.k,s),0);
    const o=nad?.zdrowie?.[s];if(o){const ref=sklad.find(k=>D.rasy[k.k.ri].id===o.wzgledem);if(ref)p=Math.min(1,pDla(ref.k,s)*o.iloraz)}
    if(p>0.0005||ALERGIE_IDS[s])S.zdrowie.push([s,p])}
  for(const[s,o]of Object.entries(nad?.zdrowie||{}))if(!ids.includes(s)){const ref=sklad.find(k=>D.rasy[k.k.ri].id===o.wzgledem);if(ref)S.zdrowie.push([s,Math.min(1,pDla(ref.k,s)*o.iloraz)])}
  const kw={};for(const f of D.fenotyp){if(f.zrodlo!=='karta')continue;
    const zr=sub(pick(sel,sklad.map(k=>[k.k,k.w])));const v=zr.wyglad.cechy[f.id];kw[f.id]=typeof v==='string'?v:v?pick(sel,Object.entries(v)):null}
  if(krotkie)kw.dlugosc_nog='krotkie';else if(kw.dlugosc_nog==='krotkie')kw.dlugosc_nog='srednie';
  return{S,sklad,gt,kw,C};
}
const nazwaSkladnika=k=>{const R=D.rasy[k.ri],s=sub(k);const w=s.wariant&&R.warianty[s.wariant];return(w&&!w.toLowerCase().includes(R.nazwa.toLowerCase())?R.nazwa+' '+w:w||R.nazwa).toLowerCase()};
function etykietaWezla(n){const l=liscie(n),sk={};for(const x of l){const id=D.rasy[x.k.ri].id;sk[id]=(sk[id]||0)+x.u}
  const s=Object.values(sk).reduce((a,b)=>a+b,0),[top,u]=Object.entries(sk).sort((a,b)=>b[1]-a[1])[0];
  if(n.lisc)return nazwaSkladnika(n.lisc);
  const ile=Object.keys(sk).length;
  if(ile===2&&u/s<.6){const[a,b]=Object.keys(sk).map(id=>D.rasy[idx(id)].nazwa.toLowerCase());return`(${a} × ${b})`}
  if(top==='kundel'&&u/s>=.6)return'kundel';
  return u/s>=.6?`mieszaniec w typie: ${D.rasy[idx(top)].nazwa.toLowerCase()}`:'mieszaniec'}
const POK={F1:'F1',F1b:'F1b',w_typie:'w typie rasy',wielopokoleniowy:'wielopokoleniowy'};
function subLabel(r,s){if(r.id===MIESZANIEC)return r.opis;const p=[];if(s.wariant)p.push(r.warianty[s.wariant]?.replace(r.nazwa,'').trim()||s.wariant);if(s.linia)p.push('linia '+(D.linie[s.linia]||s.linia));if(s.typ)p.push('typ '+(r.typy[s.typ]||s.typ));return p.join(', ')||'cała rasa'}
const USTAW={opiekun:'',pochodzenie:''};
const wielk=wg=>wg<10?'mala':wg>30?'duza':'srednia';
function warunekImienia(k,w,c){const f=c.fen;
  switch(k){
    case'umaszczenie':return w.includes(f.umaszczenie);
    case'laty':case'plama':return(f._bialeLaty==='sp'||f._bialeLaty==='si'||!!f._merle)===!!w;
    case'wielkosc':return w.includes(wielk(c.wg));
    case'fci_grupa':return w.includes(c.fci);
    case'cecha_wysoka':return w.some(id=>c.cechy[id]?.v>=70);
    case'cecha_niska':return w.some(id=>c.cechy[id]?.v<=30);
    case'dlugosc_siersci':case'szata':case'budowa':case'dlugosc_nog':case'dlugosc_uszu':case'noszenie_uszu':case'proporcje':return w.includes(f[k]);
    default:return null}} // np. odcień: generator go nie ma, warunek pomijamy
function wartoscKontekstu(k,c){switch(k){case'opiekun':return c.opiekun;case'pochodzenie':return c.pochodzenie;case'linia':return c.S.linia;
  case'fci_grupa':return c.fci;case'wielkosc':return wielk(c.wg);case'rasa':return c.kundel?'kundel':c.R.id}}
function kontekstPasuje(gdy,c){return Object.entries(gdy).every(([k,w])=>{const v=wartoscKontekstu(k,c);return Array.isArray(w)?w.includes(v):w===v})}
const pickDod=(rn,pary)=>pick(rn,pary.filter(p=>p[1]>0));
function losujKontekst(rn,c){const K=D.imiona.konteksty;
  const op=Array.isArray(USTAW.opiekun)?USTAW.opiekun:pickDod(rn,Object.entries(K.opiekun.rozklad_domyslny).map(([k,p])=>{for(const m of K.opiekun.korekty)if(kontekstPasuje(m.gdy,c))p*=m.mnozniki[k]??1;return[k,p]}));
  const po=pickDod(rn,Object.entries(K.pochodzenie.rozklad_domyslny[c.kundel?'mieszaniec':'rasowy']));
  c.opiekun=USTAW.opiekun||op;c.pochodzenie=USTAW.pochodzenie||po;
  if(c.kundel&&c.pochodzenie==='hodowla')c.pochodzenie='prywatne'} // kundel nie ma rodowodu
function ocenImie(x,c){const M=D.imiona._meta,war=Object.entries(x.warunki||{}).map(([k,w])=>[k,warunekImienia(k,w,c)]).filter(([,v])=>v!==null);
  const ok=war.every(([,v])=>v);return{x,ok:war.length?ok:null,w:x.waga*(war.length?(ok?M.w_warunkach:M.poza_warunkami):1)}}
function mnoznikNazwy(id,c){
  const one=ctx=>D.imiona.mnozniki_kontekstu.reduce((v,m)=>kontekstPasuje(m.gdy,ctx)?v*(m.mnozniki[id]??1):v,1);
  if(!Array.isArray(c.opiekun))return one(c);
  if(!c.opiekun.length)throw Error('Missing client context');
  return c.opiekun.reduce((v,opiekun)=>v+one({...c,opiekun}),0)/c.opiekun.length;
}
function losujZListy(rn,c,o={}){const I=D.imiona,pl=c.plec,M=I._meta,uPop=o.tylko?0:(M.udzial_popularnych??0);
  const pas=x=>(x.plec==='oba'||x.plec===pl)&&(!o.litera||x.imie[0].toUpperCase()===o.litera);
  const mnoz=id=>(o.mnozKat?.[id]??1)*mnoznikNazwy(id,c);
  const pula=x=>uPop&&x.waga_zrodlo==='dane'?'popularne':x.kategoria;
  const Wp=I._wp??=(()=>{const s={pies:{},suka:{}},h={pies:{},suka:{}},ht={pies:0,suka:0};for(const x of I.imiona)for(const p of['pies','suka'])if(x.plec==='oba'||x.plec===p){
      if(x.waga_zrodlo==='dane'){h[p][x.kategoria]=(h[p][x.kategoria]||0)+x.waga;ht[p]+=x.waga}else s[p][x.kategoria]=(s[p][x.kategoria]||0)+x.waga}
    const u0=M.udzial_popularnych??0,ogon={pies:{},suka:{}};
    for(const p of['pies','suka']){let t=0;for(const[id,k]of Object.entries(I.kategorie)){const a=s.pies[id]||0,b=s.suka[id]||0,sp=a+b?2*(s[p][id]||0)/(a+b):0;
        const v=s[p][id]?Math.max(k.udzial/4,k.udzial-u0*(h[p][id]||0)/ht[p])*sp:0;ogon[p][id]=v;t+=v}
      for(const id in ogon[p])ogon[p][id]*=(1-u0)/t}
    return{ogon,bez:Object.fromEntries(['pies','suka'].map(p=>[p,Object.fromEntries(Object.entries(I.kategorie).map(([id,k])=>{const a=s.pies[id]||0,b=s.suka[id]||0;return[id,a+b?k.udzial*2*(s[p][id]||0)/(a+b):0]}))]))}})();
  const kand=id=>I.imiona.filter(x=>pula(x)===id&&pas(x)&&(id!=='popularne'||!o.tylko||o.tylko.includes(x.kategoria))).map(x=>{const q=ocenImie(x,c);if(id==='popularne')q.w*=mnoz(x.kategoria);return q});
  const kat=Object.entries(I.kategorie).filter(([id])=>!o.tylko||o.tylko.includes(id)).map(([id])=>{
    return[id,(uPop?Wp.ogon[pl][id]:Wp.bez[pl][id])*mnoz(id)]});
  if(uPop){const kp=kand('popularne'),wsr=kp.reduce((s,q)=>s+q.w,0)/Math.max(1,kp.reduce((s,q)=>s+q.x.waga,0));kat.push(['popularne',uPop*wsr])} // wsr: średni mnożnik kontekstu i warunków puli
  const dost=kat.filter(([id,u])=>u>0&&kand(id).length);if(!dost.length)return null;
  const id=pick(rn,dost),wyb=pick(rn,kand(id).map(q=>[q,q.w]));const k=wyb.x.kategoria;
  return{imie:wyb.x.imie,kategoria:k,nazwaKat:I.kategorie[k].nazwa,popularne:id==='popularne',warunki:wyb.x.warunki||null,pasuje:wyb.ok,zrodlo:wyb.x.waga_zrodlo}}
const losEl=(rn,a)=>a[Math.floor(rn()*a.length)];
function literaMiotu(rn){const L=D.imiona.rodowod.litera_miotu,[a,b]=L.numer_miotu,n=a+Math.floor(rn()*(b-a+1));
  const alf=L.alfabet.filter(x=>!L.rzadkie.includes(x)||rn()<L.p_uzycia_rzadkiej);return alf[(n-1)%alf.length]}
function przydomek(rn){const P=D.imiona.rodowod.przydomek,f=pick(rn,P.formy.map(x=>[x,x.udzial]));let t;
  switch(f.id){case'z_miejsca':t=`z ${losEl(rn,P.przym_dop)} ${losEl(rn,P.miejsce_dop)}`;break;case'znad_spod':t=losEl(rn,rn()<.6?P.znad_rzeki:P.spod_gory);break;
    case'fraza_pl':t=losEl(rn,P.fraza_pl);break;case'obcy':t=`${losEl(rn,P.obcy_przym)} ${losEl(rn,P.obcy_rzecz)}`;break;default:t=losEl(rn,P.kulturowy)}
  return{t,po:f.id==='z_miejsca'||f.id==='znad_spod'||rn()<.5}}
function zListyObcej(rn,pl,lit,bezSpacji){const l=D.imiona.imiona_rodowodowe.imiona.filter(x=>x.plec===pl&&(!lit||x.imie[0].toUpperCase()===lit)&&(!bezSpacji||!/\s/.test(x.imie)));return l.length?pick(rn,l.map(x=>[x,x.waga])):null}
function imieRodowodowe(rn,c){const R=D.imiona.rodowod,lit=literaMiotu(rn);let obca=rn()<R.imie_rodowodowe.p_lista_obca,imie=null,domowe=null,jezyk=null;
  if(!obca){const w=losujZListy(rn,c,{litera:lit,mnozKat:R.imie_rodowodowe.mnozniki_kategorii_listy_glownej});if(w)imie=w.imie;else obca=true}
  if(obca){const x=zListyObcej(rn,c.plec,lit);imie=x?.imie||lit;domowe=x?.domowe||null;jezyk=x?.jezyk||null}
  const p=przydomek(rn),DU=imie.toUpperCase();
  return{imie,pelne:p.po?`${DU} ${p.t}`:`${p.t} ${DU}`,litera:lit,przydomek:p.t,obca,domowe,jezyk}}
function literaRoku(rok){const S=D.imiona.sluzbowe.policja.litery_gra,n=S.lista.length,i=S.lista.indexOf(S.litera_bazowa);return S.lista[((i+rok-S.rok_bazowy)%n+n)%n]}
function imieSluzbowe(rn,c){const rok=(D.imiona.sluzbowe.rok_gry||2026)-Math.max(0,Math.floor(c.wiek-1.5)),lit=literaRoku(rok);
  const w=losujZListy(rn,c,{litera:lit,tylko:['mocne']})||losujZListy(rn,c,{litera:lit,tylko:['mitologia']});
  const imie=w?.imie||zListyObcej(rn,c.plec,lit,true)?.imie||lit;return{imie:imie.toUpperCase(),rok,litera:lit}}
function losujImie(rn,c){const I=D.imiona;if(!I)return{imie:c.plec==='pies'?'Burek':'Saba'};
  c.fci=c.mix?D.rasy[c.mix.sklad[0].k.ri].fci?.[0]:c.R.fci?.[0];c.kundel=!!c.mix||c.R.id==='kundel';
  losujKontekst(rn,c);
  const rod=c.pochodzenie==='hodowla'?imieRodowodowe(rn,c):null;
  const sl=c.opiekun==='sluzba'&&(I.sluzbowe?.wlaczone||USTAW.opiekun==='sluzba')?imieSluzbowe(rn,c):null;
  let dom=null;
  if(rod){const PT=I.rodowod.imie_domowe.p_takie_samo;
    if(rod.domowe&&rn()<(I.rodowod.imie_domowe.p_domowe_wieloczlonowe??1))dom={imie:rod.domowe,kategoria:'rodowod',nazwaKat:'skrót imienia z rodowodu'};
    else if(!/\s/.test(rod.imie)&&rn()<(rod.obca?PT.lista_obca:PT.lista_glowna))dom={imie:rod.imie,kategoria:'rodowod',nazwaKat:'imię z rodowodu'}}
  if(!dom&&rod&&rn()<(I.rodowod.imie_domowe.p_inne_z_listy_obcej??0)){const x=zListyObcej(rn,c.plec,null,true);if(x)dom={imie:x.imie,kategoria:'rodowod',nazwaKat:'imię obce nadane w domu (w paszporcie), inne niż rodowodowe'}}
  dom??=losujZListy(rn,c)||{imie:c.plec==='pies'?'Burek':'Saba'};
  return{...dom,rodowod:rod,sluzbowe:sl,opiekun:c.opiekun,pochodzenie:c.pochodzenie}}
function generuj(ri,si,plec,seed){
  const r=rngOf(seed),sel=rngOf((seed^0x5bd1e995)>>>0);
  if(ri===-3)ri=rngOf((seed^0x27d4eb2f)>>>0)()<D.mieszance.udzial_mieszancow.wartosc?-2:-1;
  let R,S,ped=null,mix=null;
  if(ri===-2||ri<=-100){
    const kN=ri<=-100?-100-ri:(si>0?si-1:null);
    ped=rodowod(sel,kN);mix=zbudujMieszanca(sel,ped,plec);S=mix.S;
    si=ped.X&&kN!=null?kN+1:0;
    const shares=new Map();
    for(const {k,w} of mix.sklad)shares.set(k.ri,(shares.get(k.ri)??0)+w);
    const [breed,share]=[...shares].filter(([ri])=>D.rasy[ri].id!=='kundel').reduce((best,next)=>next[1]>best[1]?next:best,[-1,0]);
    const nazwa=share>=.375?`Mieszaniec w typie: ${D.rasy[breed].nazwa.toLowerCase()}`:'Kundel';
    R={id:MIESZANIEC,nazwa,opis:mix.sklad.map(k=>`${Math.round(k.w*1000)/10}% ${nazwaSkladnika(k.k)}`).join(', '),fci:[],typy:{},warianty:{},klasyfikacja:null};
  }else{
    if(ri<0){const gr=D.rasy.map((x,i)=>[i,x.grywalna!==false?1:0]);ri=pick(sel,gr)}
    R=D.rasy[ri];
    if(si<0)si=pick(sel,R.subpopulacje.map((s,i)=>[i,s.udzial]));
    S=R.subpopulacje[si];
  }
  if(!plec)plec=sel()<.5?'pies':'suka';
  r(); // dawne losowanie imienia; zostaje, żeby nie przesunąć reszty psa. Imię losujemy na końcu z imiona.json.
  const b=S.biologia,zh=normal(r),zw=0.7*zh+0.714*normal(r);
  const wz=Math.round(fromZ(scisnij(zh),b.wzrost_cm[plec])*2)/2, wg=Math.round(fromZ(scisnij(zw),b.waga_kg[plec])*10)/10;
  const zycie=Math.max(2,Math.round(fromZ(scisnij(normal(r)),b.dlugosc_zycia_lat)*10)/10);
  const dor=Math.round(fromZ(scisnij(normal(r)),b.wiek_dorastania_mies));
  const miot=Math.max(1,Math.round(fromZ(scisnij(normal(r)),b.wielkosc_miotu)));
  const wiek=Math.round((0.5+r()*Math.min(8,zycie-1))*10)/10;
  let cechy,wyjatek=null,przodkowie=null;
  if(mix){({cechy,przodkowie}=dziedziczCechy(rngOf((seed^0x165667b1)>>>0),ped,mix))}
  else({cechy,wyjatek}=losujCechy(r,S,zw));
  const gt=mix?mix.gt:{};
  if(!mix)for(const g of D.geny){const f=S.geny[g.id];if(!f)continue;const pairs=Object.entries(f);
    for(let k=0;k<20;k++){const para=[pick(r,pairs),pick(r,pairs)];if(!g.letalne.some(l=>l[0]===para[0]&&l[1]===para[1])){gt[g.id]=para;break}}}
  const gw=wyglad(gt);
  const kw=mix?mix.kw:{};if(!mix)for(const f of D.fenotyp){if(f.zrodlo!=='karta')continue;
    const v=S.wyglad.cechy[f.id];kw[f.id]=typeof v==='string'?v:v?pick(r,Object.entries(v)):null}
  const fen={...gw,...kw};
  const odmiana=klasyfikuj(fen,R.klasyfikacja);
  const chore=[],ryzyka=[];
  for(const[s,p]of S.zdrowie){const d=D.schorzenia[s];if(!d||ALERGIE_IDS[s])continue;
    if(d.rodzaj==='nagle'){ryzyka.push([s,p]);continue}
    if(r()<p){const n=r();chore.push([s,p,n<.55?1:n<.88?2:3])}}
  const alergie=losujAlergie(rngOf((seed^0x3c6ef372)>>>0),S.zdrowie,wiek);
  if(alergie)for(const k of['srodowiskowa','pokarmowa']){const e=alergie[k];if(e?.objawy)chore.push([AL[k].schorzenie,alergie.szansa[k],stopienPvas(e.pvas)])}
  const rb=rngOf((seed^0x27d4eb2f)>>>0),zach=zachowania(cechy,wiek,rb),zabawa=preferowanaZabawa(cechy),gwiazdki=gwiazdkiGrup(cechy);
  const IM=losujImie(rngOf((seed^0x85ebca6b)>>>0),{plec,fen,wg,cechy,R,S,mix,wiek}),imie=IM.imie;
  return{kod:`${R.id}.${si}.${plec[0]}.${seed}`,imie,IM,plec,wiek,ri,si,R,S,ped,mix,wyjatek,cechy,przodkowie,zach,zabawa,gwiazdki,cialo:{wz,wg,zycie,dor,miot},gt,fen,odmiana,chore,ryzyka,alergie};
}

const KOL={plowe:'#c99a5b',szare:'#8b97a3',czarne:'#202226',czekoladowe:'#5b3621',biale:'#f1ece2',podpalane:'#202226',wilczaste:'#8a7a66',pregowane:'#6e4a2c'};
const TAN='#b8743a';
function svgPies(p){
  const f=p.fen,c=KOL[f.umaszczenie]||'#999',eu=KOL[f._eu]||'#202226';
  const pod=f.umaszczenie==='podpalane',dl=f.dlugosc_siersci==='dluga',kr=f.szata==='krecona',sz=f.szata==='szorstka';
  const uszy=f.noszenie_uszu||'opadajace',stoja=uszy==='stojace'||uszy==='polstojace';
  const nogi=f.dlugosc_nog==='krotkie'?0.55:f.dlugosc_nog==='dlugie'?1.15:1;
  const g=(f.budowa==='lekka'?0.9:f.budowa==='masywna'?1.12:f.budowa==='mocna'?1.05:1)*(f.proporcje==='wydluzone'?1.15:f.proporcje==='kwadratowe'?0.95:1);
  const legH=62*nogi,by=150-legH;
  const fur=(dl||kr)?`stroke="${c}" stroke-width="${kr?9:6}" stroke-linejoin="round" stroke-dasharray="${kr?'2 4':'0'}"`:'';
  const ogon={opuszczony:`M232,${by+8} q24,30 14,58`,szablasty:`M232,${by+6} q34,14 30,46`,w_linii_grzbietu:`M232,${by+4} q30,0 52,6`,sierpowaty:`M232,${by+4} q36,-14 30,-40`,uniesiony:`M232,${by+2} q30,-10 38,-36`,nad_grzbietem:`M232,${by} q20,-40 -12,-44`,zawiniety_na_grzbiecie:`M232,${by} q26,-46 -16,-34`}[f.noszenie_ogona]||`M232,${by+6} q30,14 30,44`;
  const krotki=f.dlugosc_ogona==='szczatkowy';
  const ear=stoja?`<path d="M64,${by-40} l8,-30 l14,28 z" fill="${pod?eu:c}"/>`:`<path d="M66,${by-38} q-12,4 -10,${f.dlugosc_uszu==='bardzo_dlugie'?44:f.dlugosc_uszu==='dlugie'?34:24} q12,4 18,-8 z" fill="${pod?eu:(f.umaszczenie==='biale'?'#d9cdb8':c)}"/>`;
  const tan=pod?`<g fill="${TAN}"><rect x="72" y="${by+40}" width="14" height="${legH-8}" rx="6"/><rect x="200" y="${by+40}" width="15" height="${legH-8}" rx="6"/><path d="M42,${by-22} q14,12 36,4 l-4,14 q-20,4 -34,-8 z"/><circle cx="74" cy="${by-34}" r="3"/></g>`:'';
  const mask=f.maska==='tak'?`<path d="M30,${by-30} q10,-10 26,-6 q6,14 -2,24 q-16,2 -26,-8 z" fill="#18181a" opacity=".85"/>`:'';
  const broda=sz?`<path d="M30,${by-18} q8,16 22,10 l-4,-12 z" fill="${pod?TAN:c}"/>`:'';
  const laty=(f._bialeLaty==='sp'||f._bialeLaty==='si')&&f.umaszczenie!=='biale'?`<g fill="#f1ece2" opacity=".95"><path d="M90,${by+6} q20,22 6,40 q-24,0 -22,-26 z"/><rect x="${f._bialeLaty==='sp'?120:200}" y="${by+50}" width="16" height="${legH-10}" rx="6"/></g>`:'';
  const merle=f._merle?`<g fill="#3b4048" opacity=".55"><circle cx="150" cy="${by+18}" r="12"/><circle cx="190" cy="${by+8}" r="8"/><circle cx="120" cy="${by+30}" r="7"/></g>`:'';
  const pregi=f.umaszczenie==='pregowane'?`<g stroke="#2a1a10" stroke-width="3" opacity=".6">${[110,130,150,170,190].map(x=>`<line x1="${x}" y1="${by+2}" x2="${x-8}" y2="${by+42}"/>`).join('')}</g>`:'';
  return `<svg viewBox="0 0 300 175" role="img" aria-label="Sylwetka psa, umaszczenie ${esc(f.umaszczenie)}">
  <ellipse cx="150" cy="158" rx="110" ry="9" fill="#000" opacity=".25"/>
  <g transform="translate(150 158) scale(${g} 1) translate(-150 -158)">
  ${krotki?'':`<path d="${ogon}" fill="none" stroke="${c}" stroke-width="${dl?11:7}" stroke-linecap="round"/>`}
  <g fill="${c}" ${fur}>
    <rect x="76" y="${by+20}" width="16" height="${legH}" rx="7"/><rect x="96" y="${by+24}" width="15" height="${legH-4}" rx="7"/>
    <rect x="196" y="${by+20}" width="17" height="${legH}" rx="7"/><rect x="214" y="${by+22}" width="15" height="${legH-2}" rx="7"/>
    <path d="M70,${by+10} q0,-26 40,-28 l110,0 q22,2 20,30 q-2,28 -30,30 l-110,0 q-30,-2 -30,-32 z"/>
    <path d="M70,${by+6} q-8,-30 6,-48 q22,-6 30,18 l-4,36 z"/>
    <path d="M30,${by-30} q8,-22 40,-20 q18,6 12,28 q-6,14 -30,12 q-18,-2 -22,-20 z"/>
  </g>
  ${pregi}${merle}${laty}${tan}${mask}${broda}
  <circle cx="58" cy="${by-30}" r="2.6" fill="#0b0b0b"/><circle cx="31" cy="${by-27}" r="3.6" fill="#0b0b0b"/>
  ${ear}
  </g></svg>`;
}
const MIES=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
const lp=x=>esc(String(x).replace('.',',')); // number for the card, escaped like any other data
const STANY_ALERGII={nierozpoznana:'nierozpoznana',podejrzenie:'podejrzenie, dieta zmieniona',potwierdzona:'potwierdzona prowokacją',leki:'leki na świąd',immunoterapia:'immunoterapia',pielegnacja:'tylko pielęgnacja'};
const nazwyAl=l=>l.length?l.map(x=>esc(String(x).replace(/_/g,' '))).join(', '):'—';
function alergieHTML(A){if(!A||(!A.srodowiskowa&&!A.pokarmowa))return'';const li=[],S=A.srodowiskowa,P=A.pokarmowa;
  const stan=e=>e.objawy?`${esc(STANY_ALERGII[e.stan]||e.stan)} · klient ${e.klient_wie?'wie':'nie wie'}`:'utajona, klient nie wie';
  if(S){const mies=S.swiad_miesiace.map((v,i)=>v>=AL.nasilenie.prog_objawow_pvas?MIES[i]:null).filter(Boolean);
    li.push(`<li>Alergia środowiskowa (${S.caloroczna?'całoroczna':'sezonowa'})<em>${nazwyAl(S.alergeny.map(id=>AL.srodowiskowa.alergeny.find(a=>a.id===id).nazwa))} · objawy od ${lp(S.poczatek_lat)} r. ż. · ${stan(S)}${S.objawy?` · świąd ${lp(S.pvas)}/10 bez leczenia; ponad normą w miesiącach: ${mies.join(', ')||'żadnych'}`:''}</em></li>`)}
  if(P){li.push(`<li>Alergia pokarmowa (${P.objawy?'z objawami':'utajona'})<em>podatny na: ${nazwyAl(P.podatnosc)} · uczulony (jadł regularnie): ${nazwyAl(P.uczulenia)}${P.utajone.length?` · utajone (nie jadł): ${nazwyAl(P.utajone)}`:''} · próg ${lp(P.prog_g_bialka_na_kg)} g białka/kg w ${esc(AL.pokarmowa.dawka.okno_dni)} dni · objawy od ${lp(P.poczatek_lat)} r. ż. · ${stan(P)}${P.lista_klienta?` · klient podaje: ${nazwyAl(P.lista_klienta)}`:''}${P.objawy?` · świąd teraz ${lp(P.swiad)}/10${P.je_alergeny?'':' (nie je alergenów)'}`:''}</em></li>`)}
  return`<h4>Alergie (szczegóły do kalibracji)</h4><ul class="hl">${li.join('')}</ul>`}

const zImieniem = losujImie;
return {mixedShare: D.mieszance.udzial_mieszancow.wartosc, breeds: D.rasy, draw: generuj, settings: USTAW, wariant: subLabel,
  bezImion(f) { losujImie = () => ({imie: '', pochodzenie: ''}); try { return f(); } finally { losujImie = zImieniem; } }};
},
ludzie: function (people, dogs) {
const rules = people.reguly;
const clamp = (x, lo = 0, hi = 100) =>
  Math.min(hi, Math.max(lo, Math.round(x)));
class Draw {
  constructor(seed, stream) {
    let x = seed ^ Math.imul(stream, 2654435761);
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    this.x = x ^ (x >>> 16);
  }
  next() {
    this.x = (Math.imul(1664525, this.x) + 1013904223) >>> 0;
    return this.x / 4294967296;
  }
  int(a, b) {
    return a + Math.floor(this.next() * (b - a + 1));
  }
  one(list) {
    return list[this.int(0, list.length - 1)];
  }
  weighted(pairs) {
    let n = this.next() * pairs.reduce((s, [, w]) => s + w, 0);
    for (const [k, w] of pairs) {
      n -= w;
      if (n < 0) return k;
    }
    throw Error("Empty distribution");
  }
  pick(map) {
    return this.weighted(Object.entries(map));
  }
  band(list) {
    return this.weighted(list.map(([a, b, w]) => [[a, b], w]));
  }
}
function client(ziarno) {
  if (!Number.isInteger(ziarno) || ziarno < 0 || ziarno > 4294967295)
    throw RangeError("Invalid seed");
  let l = new Draw(ziarno, 1);
  const plec = l.pick(rules.plec),
    wiek = l.int(...l.band(rules.wiek)),
    imie = l.weighted(people.imiona[plec]),
    nazwisko = l.one(people.nazwiska)[plec],
    styl = l.weighted(people.style.map((s) => [s.id, s.waga]));
  l = new Draw(ziarno, 2);
  const cechy = {};
  for (const [k, v] of Object.entries(people.profil)) {
    let z = 0;
    for (let i = 0; i < 12; i++) z += l.next();
    cechy[k] = clamp(
      v + (z - 6) * (rules.odchylenia[k] ?? people.cechy.rozrzut),
    );
  }
  const t = cechy.doswiadczenie_w_szkoleniu,
    o = cechy.doswiadczenie_w_opiece;
  for (const [k, x] of [
    ["timing", t],
    ["percepcja", (t + o) / 2],
  ])
    cechy[k] = clamp(cechy[k] + ((x - 50) * rules.wplyw_doswiadczenia) / 50);
  l = new Draw(ziarno, 3);
  const miejsce = l.pick(rules.miejsce),
    auto = l.next() < rules.szanse.auto,
    ogrod = l.next() < rules.szanse.ogrod,
    psy = +l.pick(rules.psy),
    mozliweDzieci = Object.entries(rules.wiek_dziecka).filter(
      ([k]) => rules.wiek_rodzica[k][0] <= wiek && wiek <= rules.wiek_rodzica[k][1],
    ),
    dzieci = Array.from({ length: +l.pick(rules.dzieci) }, () => {
      if (mozliweDzieci.some(([, w]) => w)) return l.weighted(mozliweDzieci);
      l.next();
    }).filter(Boolean),
    zawod = l.pick(rules.praca),
    praca =
      new Draw(ziarno, 10).next() <
      (rules.emerytura.find(([a, b]) => a <= wiek && wiek <= b)?.[2] ?? 0)
        ? "bez_pracy"
        : zawod,
    minuty = l.int(...l.band(rules.czas)),
    budzet = l.band(rules.budzet);
  l = new Draw(ziarno, 4);
  const aktywnosci = {};
  const mozliwe = Object.keys(rules.aktywnosci).filter(
    (k) => rules.aktywnosci[k][1] && (k !== "ogrod" || ogrod),
  );
  for (const k of mozliwe) {
    const p = rules.aktywnosci[k][1];
    if (l.next() < Math.min(1, p * (0.5 + cechy.aktywnosc_fizyczna / 100))) {
      const teraz = l.int(1, 100);
      aktywnosci[k] = { teraz, plan: teraz };
    }
  }
  const pl = rules.plany;
  if (l.next() < pl.szansa * (0.5 + cechy.wspolna_aktywnosc / 100)) {
    const zmiana = l.int(...l.band(pl.wielkosc)),
      nowe = mozliwe.filter((k) => !(k in aktywnosci)),
      obecne = Object.keys(aktywnosci);
    if (nowe.length && (!obecne.length || l.next() < pl.nowa)) {
      const k = l.weighted(nowe.map((k) => [k, rules.aktywnosci[k][1]]));
      aktywnosci[k] = { teraz: 0, plan: zmiana };
    } else if (obecne.length) {
      const a = aktywnosci[l.weighted(obecne.map((k) => [k, 1]))];
      const znak = l.next() < pl.spadek ? -1 : 1;
      a.plan = clamp(a.teraz + znak * zmiana);
    }
  }
  const konteksty = Object.keys(people.konteksty).filter((k) =>
    people.konteksty[k].aktywnosci.some((a) => aktywnosci[a]),
  );
  if (miejsce === "wies") konteksty.push("wies");
  if (l.next() < rules.szanse.rodzina || !konteksty.length)
    konteksty.push("rodzina");
  return {
    ziarno,
    plec,
    wiek,
    imie,
    nazwisko,
    styl,
    cechy,
    miejsce,
    auto,
    ogrod,
    psy,
    dzieci,
    praca,
    minuty,
    budzet,
    aktywnosci,
    konteksty,
  };
}
const limit = (cash, max, flex) =>
  Math.min(max, Math.floor((cash * (50 + flex)) / 50));
const practice = (daily, lesson) => Math.max(0, daily - lesson);

function month(c, year, number) {
  const id = year * 12 + number,
    l = new Draw(c.ziarno, 5),
    cash = new Draw(c.ziarno, id + 100);
  const budzet = cash.int(...c.budzet),
    pilny = limit(budzet, c.budzet[1], c.cechy.elastycznosc_wydatkow);
  const first = Date.UTC(year, number - 1, 1) / 86400000,
    count = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const shift = +l.pick(rules.start),
    hours = +l.pick(rules.godziny),
    weekend = l.next() < rules.szanse.weekend;
  const restDay = l.int(0, 4),
    extraDay = l.int(5, 6),
    phase = l.int(0, 5);
  const days = Array.from({ length: 7 }, (_, i) => ({
    i,
    rank: l.next(),
    fav: l.one(i >= 5 ? [9, 10, 11, 15] : [10, 17, 18, 19]),
  })).sort((a, b) => a.rank - b.rank);
  const n = clamp(
    7 -
      c.cechy.zajetosc * 0.06 -
      Math.min(
        2,
        c.dzieci.length * 0.45 + (c.dzieci.includes("niemowle") ? 0.8 : 0),
      ),
    1,
    7,
  );
  const praca = [],
    dni = [];
  for (let day = first - 2; day < first + count + 1; day++) {
    const r = new Draw(c.ziarno, day + 100000),
      weekday = (day + 3) % 7,
      week = Math.floor((day + 3) / 7);
    const work = weekend
      ? weekday === extraDay || (weekday < 5 && weekday !== restDay)
      : weekday < 5;
    let schedule;
    switch (c.praca) {
      case "stala":
        if (hours === 24 ? (day + phase) % 3 === 0 : work)
          schedule = [shift, hours];
        break;
      case "dwie_zmiany":
      case "trzy_zmiany":
        if (work)
          schedule =
            rules.zmiany[(week + phase) % (c.praca === "dwie_zmiany" ? 2 : 3)];
        break;
      case "elastyczna":
        if (r.next() < 0.65) schedule = [r.int(7, 13), r.int(4, 8)];
        break;
    }
    if (schedule) {
      const [a, h] = schedule,
        start = day * 24 + a;
      praca.push([
        start,
        start + h + (h <= 10 && r.next() < rules.szanse.nadgodziny ? 1 : 0),
      ]);
    }
  }
  for (let i = 0; i < count; i++) {
    const day = first + i,
      start = day * 24,
      r = new Draw(c.ziarno, day + 200000),
      rank = days.findIndex((d) => d.i === (day + 3) % 7);
    const change = r.next() < rules.szanse.wyjatek;
    const d = { dzien: i + 1, start, okno: false, wyjatek: change };
    dni.push(d);
    const usualDay = rank < n;
    if (usualDay === change) continue;
    let gaps = [[7, 22]];
    for (const [a, b] of praca) {
      const lo = a - start - 1,
        hi = b - start + (b - a >= 20 || b % 24 < 8 ? 8 : 1);
      if (hi <= 7 || lo >= 22) continue;
      gaps = gaps
        .flatMap(([u, v]) => [
          [u, Math.min(v, lo)],
          [Math.max(u, hi), v],
        ])
        .filter(([u, v]) => v - u >= 2);
    }
    if (!gaps.length) continue;
    const preferred = days[rank].fav;
    const cost = ([a, b]) => Math.abs(preferred - clamp(preferred, a, b - 1));
    const [a, b] = gaps.sort((x, y) => cost(x) - cost(y))[0];
    const preferowana = clamp(preferred, a, b - 1),
      len = Math.min(b - a, r.int(2, 6)),
      od = clamp(preferowana - 1, a, b - len);
    Object.assign(d, { okno: true, od, do: od + len, preferowana });
  }
  return { rok: year, miesiac: number, budzet, pilny, dni, praca };
}
function slots(d, travel, duration, trainerFrom = 0, trainerUntil = 1440) {
  if (d.okno === false) return [];
  const out = [];
  const first = Math.max(d.od * 60 + travel, trainerFrom),
    last = Math.min(d.do * 60 - travel, trainerUntil) - duration;
  for (let m = Math.ceil(first / 15) * 15; m <= last; m += 15) out.push(m);
  return out;
}
function equipment(c) {
  const l = new Draw(c.ziarno, 6),
    s = rules.sprzet;
  const zabrane = [l.pick(s.smycz), l.pick(s.prowadzenie)],
    posiadane = [...zabrane];
  for (const [k, p] of Object.entries(s.dodatki)) {
    const modifier = ["kolczatka", "obroza_elektryczna"].includes(k)
      ? Math.max(0, (65 - c.cechy.metody) / 25)
      : 1;
    if (!posiadane.includes(k) && l.next() < Math.min(1, p * modifier)) {
      posiadane.push(k);
      if (l.next() < 0.52) zabrane.push(k);
    }
  }
  return { posiadane, zabrane };
}
const P = rules.preferencje_ras;
const sizeOf = (kg) =>
  Object.keys(P.wielkosci).find(
    (k) => kg >= P.wielkosci[k][0] && kg < P.wielkosci[k][1],
  );
const typicalKg = (x) => x.subpopulacje[0].biologia.waga_kg.pies[1];
function looksOf(fen, kg) {
  const fluffy =
    fen.dlugosc_siersci === "dluga" ||
    (fen.dlugosc_siersci === "srednia" && fen.podszerstek === "gesty");
  const out = [fluffy ? "puszysty" : fen.dlugosc_siersci === "krotka" ? "krotkowlosy" : ""];
  if (
    fluffy &&
    (kg < 15 || ["nad_grzbietem", "zawiniety_na_grzbiecie"].includes(fen.noszenie_ogona))
  )
    out.push("slodki");
  return out.filter(Boolean);
}
let breedLooks;
const typicalLooks = (i) => {
  breedLooks ||= dogs.breeds.map((x, j) => {
    if (x.grywalna === false) return [];
    const p = dogs.draw(j, -1, "", 1);
    return looksOf(p.fen, p.cialo.wg);
  });
  return breedLooks[i];
};
function preferences(c) {
  const r = new Draw(c.ziarno, 7),
    rasy = {},
    grupy = {},
    wielkosci = {},
    wyglad = {},
    powody = [],
    cechy = {};
  const breeds = dogs.breeds.filter((x) => x.grywalna !== false && x.fci[0]);
  const groupIds = [...new Set(breeds.map((x) => x.fci[0]))].sort(
    (a, b) => a - b,
  );
  const likedGroups = () =>
    new Set(Object.keys(grupy).filter((g) => grupy[g] > 0).map(Number));
  for (const [id, e] of Object.entries(rules.zdarzenia_osobiste)) {
    if (e.kontekst && !c.konteksty.includes(e.kontekst)) continue;
    const chance = typeof e.szansa === "number" ? e.szansa : e.szansa[c.plec];
    if (r.next() >= chance) continue;
    const v = r.int(...e.sila);
    let cel;
    if (e.cel === "wielkosc") wielkosci[(cel = e.wartosc)] = v;
    else if (e.cel === "wyglad") {
      const pool = e.wartosc.filter((k) => !(k in wyglad));
      if (!pool.length) continue;
      wyglad[(cel = r.one(pool))] = v;
    } else if (e.cel === "grupa") {
      const pool = (e.wartosc || groupIds).filter((g) => !(g in grupy));
      if (!pool.length) continue;
      grupy[(cel = r.one(pool))] = v;
    } else {
      const liked = likedGroups(),
        pool = breeds.filter(
          (x) => !(x.id in rasy) && (v > 0 || !liked.has(x.fci[0])),
        );
      rasy[(cel = r.one(pool).id)] = v;
    }
    powody.push({ id, cel: e.cel, wartosc: cel, sila: v });
  }
  const reasonGroups = new Set([
    ...Object.keys(grupy).map(Number),
    ...breeds.filter((x) => x.id in rasy).map((x) => x.fci[0]),
  ]);
  const casual = (q) =>
    r.next() < q.przeciw
      ? -r.int(...r.band(q.sila_przeciw))
      : r.int(...r.band(q.sila));
  if (r.next() < P.grupa.szansa) {
    const pool = groupIds.filter((g) => !reasonGroups.has(g));
    if (pool.length) grupy[r.one(pool)] = casual(P.grupa);
  }
  if (r.next() < P.rasa.szansa) {
    const pool = breeds.filter((x) => !(x.id in rasy)),
      liked = pool.filter((x) => grupy[x.fci[0]] > 0),
      b = r.one(liked.length && r.next() < P.w_grupie ? liked : pool),
      g = grupy[b.fci[0]];
    rasy[b.id] =
      g > 0
        ? r.next() < P.rasa.przeciw
          ? -r.int(3, P.odchylenie)
          : Math.min(
              reasonGroups.has(b.fci[0]) ? 100 : P.limit,
              g + r.int(...r.band(P.rasa.sila)),
            )
        : casual(P.rasa);
  }
  if (r.next() < P.wyglad.szansa) {
    const pool = Object.keys(P.wyglady).filter((k) => !(k in wyglad));
    if (pool.length) wyglad[r.one(pool)] = casual(P.wyglad);
  }
  for (const k of Object.keys(rules.preferencje)) cechy[k] = r.int(5, 95);
  return { rasy, grupy, wielkosci, wyglad, powody, cechy };
}
const breedPreference = (pref, x) =>
  pref.rasy[x.id] ?? pref.grupy[x.fci[0]] ?? 0;
const attraction = (pref, x, kg, looks) =>
  clamp(
    50 +
      0.6 *
        (breedPreference(pref, x) +
          (pref.wielkosci[sizeOf(kg)] || 0) +
          looks.reduce((s, k) => s + (pref.wyglad[k] || 0), 0)),
  );
function dog(c, pref, breed) {
  const l = new Draw(c.ziarno, 8);
  let ri = breed;
  if (ri === -3) {
    ri =
      l.next() < dogs.mixedShare
        ? -2
        : l.weighted(
            dogs.breeds.map((x, i) => [
              i,
              x.grywalna === false
                ? 0
                : Math.max(
                    0.15,
                    attraction(pref, x, typicalKg(x), typicalLooks(i)) / 50,
                  ),
            ]),
          );
  }
  dogs.settings.opiekun = c.konteksty;
  try {
    const p = dogs.draw(ri, -1, "", l.int(1, 2147483647));
    return {
      kod: p.kod,
      imie: p.imie,
      rasa: p.R.nazwa,
      id: p.R.id,
      plec: p.plec,
      wiek: p.wiek,
      fen: p.fen,
      waga: p.cialo.wg,
      wielkosc: sizeOf(p.cialo.wg),
      wyglad: looksOf(p.fen, p.cialo.wg),
      pochodzenie: p.IM.pochodzenie,
      atrakcja: attraction(pref, p.R, p.cialo.wg, looksOf(p.fen, p.cialo.wg)),
      cechy: Object.fromEntries(
        Object.entries(p.cechy).map(([k, x]) => [k, x.v]),
      ),
    };
  } finally {
    dogs.settings.opiekun = "";
  }
}
function motivation(engagement, affinity, patience, events, progress) {
  return clamp(
    0.5 * engagement +
      0.5 * affinity +
      events +
      progress * 0.18 -
      (100 - patience) * Math.max(0, -progress) * 0.002,
  );
}
function pair(c, p, pref) {
  let key = c.ziarno;
  for (const ch of p.kod) key = Math.imul(key ^ ch.charCodeAt(0), 16777619);
  const r = new Draw(key, 9),
    h = c.cechy;
  const miesiace = r.int(1, Math.max(1, Math.floor(p.wiek * 12) - 2));
  const czas_razem = clamp((100 * miesiace) / Math.max(1, p.wiek * 12 - 2));
  const match = Object.entries(pref.cechy).map(([k, v]) =>
    Math.abs(p.cechy[k] - v),
  );
  const dopasowanie = clamp(
    100 - match.reduce((s, x) => s + x, 0) / match.length,
  );
  const weight = 0.5 + 0.2 * Math.min(1, miesiace / 24);
  const affinity = p.atrakcja * (1 - weight) + dopasowanie * weight;
  const events = Object.keys(rules.zdarzenia).filter(
    (k) =>
      k !== "incydent" ||
      r.next() < (rules.szanse.incydent * p.cechy.reaktywnosc) / 50,
  );
  const zdarzenia = [],
    count = Math.min(
      +r.pick(rules.liczba_zdarzen),
      Math.floor(miesiace / 2),
      events.length,
    );
  let confidence =
      0.5 * h.doswiadczenie_w_opiece +
      0.25 * h.kontrola_fizyczna_na_smyczy +
      0.25 * (100 - p.cechy.reaktywnosc) +
      r.int(-15, 15) +
      (pref.wielkosci[p.wielkosc] < 0 ? pref.wielkosci[p.wielkosc] / 4 : 0),
    delta = 0;
  for (let i = 0; i < count; i++) {
    const k = events.splice(r.int(0, events.length - 1), 1)[0];
    zdarzenia.push(k);
    confidence += rules.zdarzenia[k][2];
    delta += rules.zdarzenia[k][3];
  }
  const postep = miesiace < 2 ? 0 : r.int(-100, 100);
  const motywacja = motivation(
    h.zaangazowanie,
    affinity,
    h.cierpliwosc,
    delta,
    postep,
  );
  const metody = clamp(
    h.metody +
      (zdarzenia.includes("incydent") ? -6 : 0) +
      clamp((50 - p.cechy.reaktywnosc) / 6, -7, 7),
  );
  return {
    miesiace,
    zgodnosc: affinity,
    wplyw_zdarzen: delta,
    postep,
    zdarzenia,
    zgloszenie: r.one(Object.keys(rules.trudnosci)),
    oceny: {
      czas_razem,
      pewnosc_prowadzenia: clamp(confidence),
      motywacja,
      dopasowanie,
      metody,
    },
  };
}
function readiness(c, b, trust, safety) {
  return clamp(
    0.25 * c.cechy.otwartosc_na_zmiane_metod +
      0.2 * b.oceny.pewnosc_prowadzenia +
      0.2 * trust +
      0.35 * safety +
      0.1 * b.postep,
  );
}
function generate(seed, breed = -3) {
  const klient = client(seed),
    preferencje = preferences(klient),
    pies = dog(klient, preferencje, breed);
  return {
    klient,
    preferencje,
    pies,
    para: pair(klient, pies, preferencje),
    sprzet: equipment(klient),
  };
}

return {client, generate};
}};

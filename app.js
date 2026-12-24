(function(){
const G=window.GHANA,$=s=>document.querySelector(s);
const K=Math.cos(7.8*Math.PI/180);
const prj=(la,lo)=>[(lo+3.4)*K*100,(11.3-la)*100];
const RESERVE=[[6.62,-2.52],[6.62,-2.22],[6.36,-2.18],[6.30,-2.46]]; // invented "protected forest reserve" polygon (lat,lon)
function inPoly(la,lo,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[yi,xi]=poly[i],[yj,xj]=poly[j];if(((yi>la)!==(yj>la))&&(lo<(xj-xi)*(la-yi)/(yj-yi)+xi))c=!c}return c}
const fmt=n=>n.toLocaleString('en-GB',{maximumFractionDigits:1});
const sh=h=>h.slice(0,8)+'…'+h.slice(-6);
const MINERS=['Kwame Asante','Ama Serwaa','Yaw Boakye','Abena Owusu','Kofi Darko','Esi Mensimah','Issah Alhassan','Adjoa Nkrumah'];
const CONC={};
[['Prestea','Prestea Block C','Prestea-Huni Valley','Western','Small-scale licence','Authorised','2028-06-30',180],
['Tarkwa','Tarkwa North Block A','Tarkwa-Nsuaem','Western','Small-scale licence','Authorised','2028-03-31',240],
['Obuasi','Obuasi East Block B','Obuasi Municipal','Ashanti','Small-scale licence','Authorised','2027-11-30',150],
['Bibiani','Bibiani Block D','Bibiani-Anhwiaso-Bekwai','Western North','Small-scale licence','Authorised','2029-01-31',120],
['Konongo','Konongo Block A','Asante Akim Central','Ashanti','Small-scale licence','Authorised','2028-09-30',90],
['Dunkwa','Dunkwa-on-Offin Block F','Upper Denkyira East','Central','Small-scale licence','Authorised','2027-12-31',130],
['Akim Oda','Akim Oda Block B','Birim Central','Eastern','Small-scale licence','Authorised','2028-05-31',80],
['Kibi','Kibi Block A','Abuakwa South','Eastern','Small-scale licence','Authorised','2028-08-31',70],
['Talensi','Talensi Community Scheme','Talensi','Upper East','Community mining scheme','Authorised','2029-03-31',60],
['Nadowli','Nadowli Block C','Nadowli-Kaleo','Upper West','Small-scale licence','Suspended','2028-02-28',50],
['Damang','Damang Block E','Tarkwa-Nsuaem','Western','Small-scale licence','Authorised','2028-10-31',110],
['Wassa Akropong','Wassa Akropong Block B','Wassa Amenfi East','Western','Small-scale licence','Expired','2026-10-31',100]].forEach(([m,name,dist,reg,type,st,exp,q],i)=>{CONC[m]={id:'GH-ASM-'+String(101+i).padStart(4,'0'),name,district:dist,region:reg,type,status:st,expiry:exp,quota:q,holder:(type.startsWith('Community')?'Community Mining Scheme, ':'')+m+' '+(type.startsWith('Community')?'Assembly':'Miners Association')}});
const MBMIN=.96,MBMAX=.995;
const UNREG={id:'NOT FOUND',name:'Unregistered site',holder:'Unknown',type:'None',district:'-',region:'-',status:'Not registered',expiry:'-',quota:0};
const getC=m=>m==='__unreg'?UNREG:CONC[m];
const CPS={'Tarkwa checkpoint':[5.36,-1.95],'Kumasi depot':[6.72,-1.55],'Nkawkaw checkpoint':[6.55,-0.77],'Kintampo checkpoint':[8.06,-1.73],'Accra refinery':[5.58,-0.20]};
const ROUTE_S=['Tarkwa checkpoint','Kumasi depot','Nkawkaw checkpoint','Accra refinery'],ROUTE_N=['Kintampo checkpoint','Kumasi depot','Nkawkaw checkpoint','Accra refinery'];
const routeFor=m=>(m==='Talensi'||m==='Nadowli')?ROUTE_N:ROUTE_S;
const plate=()=>'G'+'WESN'[Math.floor(Math.random()*4)]+' '+(1000+Math.floor(Math.random()*8999))+'-26';
function classify(la,lo){
  let best=null;for(const m of Object.keys(CONC)){const[ml,mo]=G.mineLL[m];const dd=Math.hypot(la-ml,(lo-mo)*K);if(dd<=0.13&&(!best||dd<best.d))best={m,d:dd}}
  const res=inPoly(la,lo,RESERVE);
  if(res)return{kind:'illegal',label:'Illegal · protected forest reserve',conc:best?CONC[best.m]:null};
  if(!best)return{kind:'illegal',label:'Illegal · no concession',conc:null};
  const c=CONC[best.m];if(c.status!=='Authorised')return{kind:'illegal',label:'Illegal · concession '+c.status.toLowerCase(),conc:c};
  return{kind:'licensed',label:'Licensed site (monitor)',conc:c};
}
// ---- satellite scene (Ankobra basin, illustrative): 640x420 px, 25 m per pixel
const SC={w:640,h:420,m:25,lic:[[110,120],[300,95],[335,230],[262,335],[120,300]],river:[[0,300],[120,268],[230,300],[330,252],[440,272],[540,212],[640,232]]};
const sc2ll=(px,py)=>[+(5.4825-py/420*0.105).toFixed(4),+(-2.2125+px/640*0.145).toFixed(4)];
function inLic(px,py){return inPoly(py,px,SC.lic.map(([x,y])=>[y,x]))}
function dSeg(px,py,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(px-(a[0]+t*dx),py-(a[1]+t*dy))}
function dPoly(px,py,P,closed){let m=1e9;for(let i=0;i<P.length-(closed?0:1);i++)m=Math.min(m,dSeg(px,py,P[i],P[(i+1)%P.length]));return m}
function sceneClass(px,py){return inLic(px,py)?{kind:'licensed',label:'Licensed site (monitor)',conc:CONC.Prestea}:{kind:'illegal',label:'Illegal · outside licensed concession',conc:null}}
const hashN=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const SITES0=[[6.45,-2.30,41,'Ankobra headwaters'],[6.10,-2.12,18,'Offin river bank'],[10.08,-2.63,12,'Nadowli plateau'],[5.57,-2.02,26,'Wassa river bank'],[7.15,-2.25,33,'Tano river bank'],[5.80,-1.42,15,'Pra river bank'],[9.90,-1.05,9,'Talensi outskirts'],[5.31,-1.98,7,'Tarkwa pit edge']];
let L,backup=null,view='ops',tab={},liveOn=true,simT=null,simBusy=false,lastMine=null,siteN=0;
const NAV=[['ops','National command centre'],['dash','Live dashboard'],['live','Live tracker'],['track','Chain of custody'],['intel','Illegal activity map'],['sat','Satellite monitor'],['gmap','Google Maps live'],['agent','Buyer agent app'],['conc','Authorised concessions'],['bar','Gold bar tagging'],['mb','Mass balance'],['verify','Verify a bar'],['trace','Lot passport'],['alerts','Galamsey alerts'],['rev','Revenue model'],['chain','Blockchain explorer']];

function derive(){
  const ev=L.events(),lots={},bars={},alerts=[],exp=[],sites=[],icpt=[];
  for(const e of ev){const p=e.payload;
    if(e.type==='PURCHASE'){lots[p.lot]={...p,actor:e.actor,ts:e.ts,h:e.height,used:false,flag:p.flag};if(p.flag)alerts.push({...p,actor:e.actor,ts:e.ts,h:e.height,status:'OPEN'})}
    if(e.type==='MB_CLEARED'&&bars[p.bar]){bars[p.bar].mb={...bars[p.bar].mb,ok:true,cleared:true};bars[p.bar].hist.push({t:e.type,ts:e.ts,h:e.height,actor:e.actor})}
    if(e.type==='BAR_REGISTERED'){bars[p.bar]={...p,status:'REGISTERED',ts:e.ts,hist:[{t:'BAR_REGISTERED',ts:e.ts,h:e.height,actor:e.actor}]};p.lots.forEach(l=>{if(lots[l]){lots[l].used=true;lots[l].bar=p.bar}})}
    if(['VAULT_IN','ASSAYED','EXPORT_SEALED','EXPORT_CLEARED'].includes(e.type)&&bars[p.bar]){bars[p.bar].status=e.type;bars[p.bar].hist.push({t:e.type,ts:e.ts,h:e.height,actor:e.actor})}
    if(e.type==='DISPATCH'&&lots[p.lot]){lots[p.lot].dispatch={vehicle:p.vehicle,waybill:p.waybill,route:p.route,ts:e.ts};lots[p.lot].cp=0;lots[p.lot].lastCp=null}
    if(e.type==='CHECKPOINT'&&lots[p.lot]){lots[p.lot].cp=p.idx+1;lots[p.lot].lastCp=p.cp;lots[p.lot].cpTs=e.ts}
    if(e.type==='ARRIVE'&&lots[p.lot]){lots[p.lot].arrived=true;lots[p.lot].cp=99}
    if(e.type==='TRANSPORT_INTERCEPT')icpt.push({...p,ts:e.ts,h:e.height,status:'OPEN'});
    if(e.type==='INTERCEPT_ACTION'){const x=icpt.find(i=>i.id===p.id);if(x)x.status=p.action}
    if(e.type==='SITE_DETECTED')sites.push({...p,cls:p.scene?sceneClass(p.px,p.py):classify(p.lat,p.lon),ts:e.ts,h:e.height,status:'OPEN'});
    if(e.type==='SITE_ACTION'){const x=sites.find(i=>i.id===p.id);if(x)x.status=p.action}
    if(e.type==='ALERT_ACTION'){const a=alerts.find(x=>x.lot===p.lot);if(a)a.status=p.action}
  }
  return{lots,bars,alerts,ev,sites,icpt};
}
async function seed(){
  L=new SK.Ledger();await L.init();
  const mines=Object.keys(G.mineLL);let n=1000,now=Date.now()-86400000*6;
  for(let i=0;i<9;i++){
    const m=mines[i%mines.length],[la,lo]=G.mineLL[m];const g=[84,120,45,210,66,150,95,38,172][i];
    const lat=+(la+(Math.random()-.5)*.03).toFixed(4),lon=+(lo+(Math.random()-.5)*.03).toFixed(4);
    await L.submit('PURCHASE',{lot:'LOT-'+(n+i),miner:MINERS[i%MINERS.length],mine:m,grams:g,purity:+(88+Math.random()*7).toFixed(1),lat,lon,price:Math.round(g*(95+Math.random()*3)),flag:false,conc:CONC[m].id},i%2?'AGT-0231':'AGT-0417',now+i*3600000);
  }
  {const dd=derive(),ks=Object.keys(dd.lots);
   for(let i=0;i<ks.length;i++){const l=dd.lots[ks[i]];if(i>=7)continue;const route=routeFor(l.mine),v=plate();
     await L.submit('DISPATCH',{lot:l.lot,vehicle:v,waybill:'WB-'+(7000+i),route,from:l.mine,to:'Accra refinery'},'TRK-01',now+i*3600000+1800000);
     const stop=i<5?route.length-1:1;
     for(let k=0;k<stop;k++)await L.submit('CHECKPOINT',{lot:l.lot,cp:route[k],idx:k,ok:true},'TF-01',now+i*3600000+2400000+k*600000);
     if(i<5)await L.submit('ARRIVE',{lot:l.lot,at:'Accra refinery'},'REF-02',now+i*3600000+4000000)}
   for(const [la,lo,ha,nm] of SITES0){siteN++;await L.submit('SITE_DETECTED',{id:'GS-'+String(siteN).padStart(3,'0'),lat:la,lon:lo,ha,near:nm,ndvi:+(-(0.18+Math.random()*.2)).toFixed(2)},'SAT-01',now+5*86400000+siteN*3600000)}
   for(const [px,py,ha] of [[420,160,3.1],[185,215,1.4],[505,300,6.2],[250,380,2.2]]){siteN++;const[la,lo]=sc2ll(px,py);await L.submit('SITE_DETECTED',{id:'GS-'+String(siteN).padStart(3,'0'),lat:la,lon:lo,ha,near:'Ankobra basin',ndvi:+(-(0.2+Math.random()*.15)).toFixed(2),scene:true,px,py},'SAT-01',now+5*86400000+siteN*3600000)}
   await L.submit('TRANSPORT_INTERCEPT',{id:'IC-001',vehicle:'GE 5523-26',cp:'Kumasi depot',grams:640,reason:'No waybill on chain',lat:CPS['Kumasi depot'][0],lon:CPS['Kumasi depot'][1]},'TF-01',now+5.2*86400000);
   await L.submit('TRANSPORT_INTERCEPT',{id:'IC-002',vehicle:'GN 8801-26',cp:'Nkawkaw checkpoint',grams:320,reason:'Waybill signature invalid',lat:CPS['Nkawkaw checkpoint'][0],lon:CPS['Nkawkaw checkpoint'][1]},'TF-01',now+5.6*86400000)}
  const d=derive();const ids=Object.keys(d.lots).slice(0,3);
  await mintBar(ids,'REF-02',true);
  const b=Object.keys(derive().bars)[0];
  await L.submit('VAULT_IN',{bar:b},'GB-OPS');
  backup=JSON.stringify(L.blocks);
}
function mbCalc(input,out){const loss=input-out,lossPct=input?loss/input*100:0;let ok=true,note='Within tolerance';if(out>input){ok=false;note='Bar heavier than its traced inputs: untraced gold may have been added'}else if(out<input*MBMIN){ok=false;note='Unexplained loss above 4%: possible diversion'}else if(out>input*MBMAX){ok=false;note='Loss below 0.5%: implausibly high yield, re-assay'}return{input:+input.toFixed(1),output:+out.toFixed(1),lossPct:+lossPct.toFixed(2),ok,note}}
async function mintBar(lotIds,actor,quiet,outG){
  const d=derive(),sel=lotIds.map(i=>d.lots[i]);
  const total=sel.reduce((s,l)=>s+l.grams,0);
  const serial='GH-'+String(Object.keys(d.bars).length+1).padStart(5,'0')+'-'+new Date().getFullYear();
  const tag=await SK.newKey();
  const outW=outG!=null?outG:Math.round(total*.97*10)/10;const bar={bar:serial,grams:outW,purity:99.95,lots:lotIds,tagPub:tag.pub,hallmark:'GoldBod / Accra Refinery',mb:mbCalc(total,outW)};
  await L.submit('BAR_REGISTERED',bar,actor);
  window.TAGS=window.TAGS||{};window.TAGS[serial]=tag;
  return serial;
}
const CMINES=()=>Object.keys(CONC).filter(m=>CONC[m].status==='Authorised');
// ---------- UI helpers
function h(s){return s}
function nav(){$('#nav').innerHTML=NAV.map(([k,t])=>`<button data-v="${k}" class="${k===view?'on':''}">${t}</button>`).join('');
  document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>{view=b.dataset.v;render()})}
async function chainStat(){const r=await L.verifyChain();const el=$('#chainstat');el.className='pill '+(r.ok?'ok':'bad');el.textContent=r.ok?'Chain verified · '+L.blocks.length+' blocks':'CHAIN INTEGRITY FAILED';return r}
function mapSVG(d,opts={}){
  const LY=opts.layers||{};
  const flagged=new Set(d.alerts.filter(a=>a.status==='OPEN').map(a=>a.mine));
  const reg=G.regions.map(r=>`<path d="${r.d}" fill="#f1ede6" stroke="#b9b2a6" stroke-width=".8"/>`).join('');
  const rp=RESERVE.map(([la,lo])=>prj(la,lo).join(',')).join(' ');
  const ms=Object.entries(G.mines).map(([n,[x,y]])=>{const cnt=Object.values(d.lots).filter(l=>l.mine===n).length;const f=flagged.has(n);return`<g class="mine" data-m="${n}"><circle cx="${x}" cy="${y}" r="${f?9:5+Math.min(cnt,6)}" fill="${f?'#C00828':'#C0A030'}" fill-opacity=".85" stroke="#fff" stroke-width="1.5"/><text x="${x+10}" y="${y+3}" font-size="9" fill="#333">${n}</text></g>`}).join('');
  const cs=Object.entries(G.cities).map(([n,[x,y]])=>`<rect x="${x-3}" y="${y-3}" width="6" height="6" fill="#101018"/><text x="${x+7}" y="${y+3}" font-size="9" font-weight="700">${n}</text>`).join('');
  let extra='';
  if(LY.conc)extra+=Object.entries(CONC).map(([m,c])=>{const[x,y]=G.mines[m];return`<circle cx="${x}" cy="${y}" r="13" fill="${c.status==='Authorised'?'#287848':c.status==='Suspended'?'#C0A030':'#C00828'}" fill-opacity=".10" stroke="${c.status==='Authorised'?'#287848':c.status==='Suspended'?'#C0A030':'#C00828'}" stroke-dasharray="3 2" stroke-width="1"/>`}).join('');
  if(LY.cps)extra+=Object.entries(CPS).map(([n,[la,lo]])=>{const[x,y]=prj(la,lo);return`<path d="M${x} ${y-5}L${x+5} ${y}L${x} ${y+5}L${x-5} ${y}Z" fill="#386890" stroke="#fff"/><text x="${x+8}" y="${y+3}" font-size="8" fill="#2a5a86">${n}</text>`}).join('');
  if(LY.sites)extra+=(d.sites||[]).map(s=>{const[x,y]=prj(s.lat,s.lon);const bad=s.cls.kind==='illegal';const done=s.status!=='OPEN';return`<g><title>${s.id} ${s.cls.label} ${s.ha} ha</title>${bad&&!done?`<circle class="ping" cx="${x}" cy="${y}" r="5" fill="none" stroke="#C00828" stroke-width="1.5"/>`:''}<path d="M${x} ${y-7}L${x+6.5} ${y+5}L${x-6.5} ${y+5}Z" fill="${done?'#999':bad?'#C00828':'#287848'}" stroke="#fff" stroke-width="1"/></g>`}).join('');
  if(LY.veh)extra+=Object.values(d.lots).filter(l=>l.dispatch&&!l.arrived&&!l.used).map(l=>{const pos=l.lastCp?CPS[l.lastCp]:G.mineLL[l.mine];if(!pos)return'';const[x,y]=prj(pos[0],pos[1]);return`<g><title>${l.dispatch.vehicle} · ${l.lot} · ${l.grams} g</title><circle cx="${x+4}" cy="${y-4}" r="4.5" fill="#386890" stroke="#fff" stroke-width="1.5"/></g>`}).join('');
  if(LY.icpt)extra+=(d.icpt||[]).map(i=>{const[x,y]=prj(i.lat,i.lon);return`<g><title>${i.id} ${i.vehicle} ${i.grams} g: ${i.reason}</title><path d="M${x-5} ${y-5}L${x+5} ${y+5}M${x+5} ${y-5}L${x-5} ${y+5}" stroke="${i.status==='OPEN'?'#C00828':'#999'}" stroke-width="3"/></g>`}).join('');
  return`<svg viewBox="0 0 ${G.W} ${G.H}" style="width:100%;max-height:${opts.h||560}px">${reg}${extra}<polygon points="${rp}" fill="#287848" fill-opacity=".28" stroke="#287848" stroke-dasharray="4 3"/><text x="${prj(6.3,-2.5)[0]}" y="${prj(6.3,-2.5)[1]-70}" font-size="8" fill="#1d5c36">Protected forest reserve (illustrative)</text>${ms}${cs}</svg>`}
const BH=[[0.5391509247066226,-0.13279152245438616,292],[-0.16747305124051692,0.40763021834807506,303],[4.6497535281024596e-05,-0.00019698329274024694,1]];
function barQR(seed){let h=0;for(const c of String(seed))h=(h*31+c.charCodeAt(0))>>>0;let r='';const n=9,c=8;for(let i=0;i<n;i++)for(let j=0;j<n;j++){h=(h*1664525+1013904223)>>>0;const on=(i<3&&j<3)?(i===0||i===2||j===0||j===2||(i===1&&j===1)):(h>>>28)<8;if(on)r+=`<rect x="${5+i*c}" y="${5+j*c}" width="${c}" height="${c}"/>`}return`<svg viewBox="0 0 86 86" width="86" height="86" style="display:block"><rect width="86" height="86" fill="#fafafa"/><g fill="#101010">${r}</g></svg>`}
function bar3d(b,small,annot){
  const W=small?250:380,s=W/868,m=BH,Hh=Math.round(476*s);
  const mt=`matrix3d(${m[0][0]*s},${m[1][0]*s},0,${m[2][0]},${m[0][1]*s},${m[1][1]*s},0,${m[2][1]},0,0,1,0,${m[0][2]*s},${m[1][2]*s},0,1)`;
  const pr=(x,y)=>{const w=m[2][0]*x+m[2][1]*y+1;return[(m[0][0]*x+m[0][1]*y+m[0][2])/w*s,(m[1][0]*x+m[1][1]*y+m[1][2])/w*s]};
  const ink='color:#684808;text-shadow:2px 2px 0 rgba(255,240,170,.6);font-weight:700';
  const face=`<div class="bface" style="width:1100px;height:300px;transform-origin:0 0;transform:${mt}"><div style="left:470px;top:70px;transform:translate(-50%,-50%);font-size:78px;${ink}">GOLDBOD · GHANA</div><div style="left:470px;top:150px;transform:translate(-50%,-50%);font-size:40px;${ink}">${b.grams} g · Au ${b.purity}</div><div style="left:60px;top:250px;transform:translateY(-50%);font-size:32px;${ink}">${b.bar}</div><div style="left:700px;top:190px;width:86px;height:86px">${barQR(b.bar)}</div><div style="left:810px;top:190px;width:230px;height:86px;box-sizing:border-box;background:#101018;border:4px solid #BE9632;border-radius:10px;color:#D6AA3C;font-size:27px;font-weight:700;text-align:center;line-height:78px">NFC + UHF TAG</div><div style="left:888px;top:18px;width:84px;height:84px;border-radius:50%;border:4px solid #e6e6ff;background:conic-gradient(#78bedc,#ff78c8,#78ffc8,#ffe678,#78bedc);color:#fff;font-size:26px;font-weight:700;text-align:center;line-height:76px">GB</div></div>`;
  const mk=annot?[[1,25,250],[2,95,150],[3,925,292],[4,743,284],[5,930,60]].map(([n,x,y])=>{const[px,py]=pr(x,y);return`<span class="bmk" style="left:${px}px;top:${py}px">${n}</span>`}).join(''):'';
  const lg=annot?`<div class="blegend" style="width:${W+40}px;margin:6px auto 0"><span><b>1</b> Laser-engraved serial and hallmark</span><span><b>2</b> Fineness and weight, read by camera</span><span><b>3</b> Tamper-evident NFC + UHF tag (ECC key)</span><span><b>4</b> QR code for quick checks</span><span><b>5</b> Holographic seal; breaks if removed</span></div>`:'';
  return`<div class="barimg" style="width:${W}px;height:${Hh}px"><img src="goldbar.png" alt="Gold bar" width="${W}"><div class="bfwrap">${face}</div>${mk}</div>${lg}`}
function feedHTML(d,n=8){return d.ev.slice(-n).reverse().map(e=>`<div><span class="pill info">${e.type}</span> <b>${e.payload.lot||e.payload.bar||''}</b> <small>${e.actor} · block ${e.height} · <span class="hash">${e.txhash.slice(0,10)}</span></small></div>`).join('')}

// ---------- views
const V={};
V.ops=async d=>{
  const g=Object.values(d.lots).reduce((s,l)=>s+l.grams,0),val=Object.values(d.lots).reduce((s,l)=>s+l.price,0);
  const open=d.alerts.filter(a=>a.status==='OPEN').length;
  return`<div class="brandhead"><img src="logo.png" alt="SikaTrace Ghana"><div><h1>National command centre</h1><p class="sub" style="margin:0">Every transaction recorded on the SikaTrace ledger (demo data).</p></div></div>
  <div class="grid g4"><div class="card kpi"><div class="n">${Object.keys(d.lots).length}</div><div class="l">Verified purchase lots</div></div>
  <div class="card kpi"><div class="n">${fmt(g)} g</div><div class="l">Gold traced from mine to buyer</div></div>
  <div class="card kpi"><div class="n">${Object.keys(d.bars).length}</div><div class="l">Tagged bars</div></div>
  <div class="card kpi" style="border-color:${open?'#C00828':'#287848'}"><div class="n">${open}</div><div class="l">Open galamsey alerts</div></div></div>
  <div class="grid g12" style="margin-top:14px"><div class="card"><h2>Mines and protected areas</h2>${mapSVG(d)}<div class="tiny" style="color:#777">Gold dots: mines with recorded purchases. Red: open alert. Green area: invented reserve boundary for the demo.</div></div>
  <div class="card"><h2>Latest ledger events</h2><div class="feed">${feedHTML(d,12)}</div></div></div>`};
V.agent=async d=>{
  const mines=Object.keys(CONC);
  return`<h1>Buyer agent app</h1><p class="sub">A licensed buyer records a purchase at the mine gate. The record is signed by the agent's key and added to the chain.</p>
  <div class="grid g2"><div class="phone"><div class="top"><small>Agent AGT-0417</small><br><b>New purchase</b></div><div class="body">
  <label>Miner (registered)</label><select id="f_miner">${MINERS.map(m=>`<option>${m}</option>`).join('')}</select>
  <label>Mine site</label><select id="f_mine">${mines.map(m=>`<option value="${m}">${m}${CONC[m].status!=='Authorised'?' ('+CONC[m].status.toLowerCase()+' concession)':''}</option>`).join('')}<option value="__unreg">Unregistered site (licence not in registry)</option></select><div id="f_conc"></div>
  <label>Weight (g)</label><input id="f_g" type="number" value="80" min="1">
  <label>Purity (XRF %)</label><input id="f_p" type="number" value="92.5" step=".1">
  <label>Price per gram (GH₵)</label><input id="f_pr" type="number" value="1050">
  <label style="text-transform:none;display:flex;gap:8px;align-items:center"><input type="checkbox" id="f_geo" style="width:auto"> Simulate GPS inside the protected forest reserve</label>
  <div style="margin-top:14px"><button class="btn" id="f_go" style="width:100%">Sign and record purchase</button></div><div id="f_res"></div></div></div>
  <div class="card"><h2>What the system checks</h2>
  <div class="step"><i>1</i>Agent licence and key are known to the registry</div><div class="step"><i>2</i>Miner and mine concession are checked against the licence registry (authorised, suspended or expired)</div>
  <div class="step"><i>3</i>GPS point is tested against reserve polygons (ray-casting)</div><div class="step"><i>4</i>Transaction is hashed (SHA-256) and signed (ECDSA P-256)</div><div class="step"><i>5</i>Block is sealed with a Merkle root and linked to the previous block</div>
  <h2 style="margin-top:16px">Recent lots</h2><table><tr><th>Lot</th><th>Miner</th><th>g</th><th>Status</th></tr>${Object.values(d.lots).slice(-6).reverse().map(l=>`<tr><td>${l.lot}</td><td>${l.miner}</td><td>${l.grams}</td><td>${l.flag?'<span class="pill bad">FLAGGED</span>':l.used?'<span class="pill info">In bar</span>':'<span class="pill ok">Available</span>'}</td></tr>`).join('')}</table></div></div>`};
V.bar=async d=>{
  const avail=Object.values(d.lots).filter(l=>!l.used&&!l.flag);
  const bars=Object.values(d.bars);
  return`<h1>Gold bar tagging</h1><p class="sub">At the refinery, lots are combined into a bar. The bar gets an engraved serial, a hallmark and a secure NFC/UHF tag whose public key is written to the chain.</p>
  <div class="grid g2"><div class="card"><h2>1 · Select source lots</h2>${avail.length?`<table><tr><th></th><th>Lot</th><th>Mine</th><th>g</th></tr>${avail.map(l=>`<tr><td><input type="checkbox" class="lotsel" value="${l.lot}" style="width:auto"></td><td>${l.lot}</td><td>${l.mine}</td><td>${l.grams}</td></tr>`).join('')}</table><label>Refined bar weight from the scale (g)</label><input id="m_out" type="number" step="0.1"><div id="m_prev" style="margin-top:10px"></div><div style="margin-top:12px"><button class="btn" id="mint">Refine, engrave and tag bar</button> <button class="btn dk" id="mint_bad">Try: 8% heavier than inputs</button></div><div class="tiny" style="color:#777;margin-top:6px">Mass balance rule: refined weight must be 96.0% to 99.5% of the traced input. Anything else is held for investigation.</div>`:'<p>No unassigned lots. Record purchases in the Buyer agent app first.</p>'}</div>
  <div class="card"><h2>2 · Tagged bars</h2>${bars.length?bars.slice().reverse().map((b,bi)=>`<div style="margin-bottom:12px">${bar3d(b,false,bi===0)}<div style="text-align:center"><span class="pill ${b.status==='REGISTERED'?'warn':'ok'}">${b.status}</span> <span class="pill ${b.mb.ok?'ok':'bad'}">${b.mb.ok?'Mass balance '+(100-b.mb.lossPct).toFixed(1)+'% yield':'MASS BALANCE FAILED'}</span> <small>${b.lots.length} source lots</small>${b.mb.ok?'':'<div class="tiny" style="color:#a00620">'+b.mb.note+'</div>'}</div><div style="text-align:center;margin-top:6px">${!b.mb.ok?`<button class="btn gn" data-act="MB_CLEARED" data-bar="${b.bar}">Release after investigation</button>`:''}${b.mb.ok&&b.status==='REGISTERED'?`<button class="btn dk" data-act="VAULT_IN" data-bar="${b.bar}">Vault in</button>`:''} ${b.status==='VAULT_IN'?`<button class="btn dk" data-act="EXPORT_SEALED" data-bar="${b.bar}">Seal for export</button>`:''} ${b.status==='EXPORT_SEALED'?`<button class="btn gn" data-act="EXPORT_CLEARED" data-bar="${b.bar}">Customs clear</button>`:''}</div></div>`).join(''):'<p>No bars yet.</p>'}</div></div>`};
V.verify=async d=>{
  const bars=Object.values(d.bars);const sel=tab.vbar||(bars[0]&&bars[0].bar);
  return`<h1>Verify a bar</h1><p class="sub">A buyer, banker or customs officer scans the tag. The tag proves it holds the private key registered on the chain by signing a fresh random challenge.</p>
  <div class="grid g2"><div class="phone"><div class="top"><small>SikaTrace verify</small><br><b>Scan bar</b></div><div class="body">
  <label>Bar</label><select id="v_bar">${bars.map(b=>`<option ${b.bar===sel?'selected':''}>${b.bar}</option>`).join('')}</select>
  <label>Scenario</label><select id="v_sc"><option value="ok">Genuine tag</option><option value="clone">Cloned tag (copied serial, different key)</option><option value="wt">Genuine tag, but bar weighs less than recorded</option></select>
  <div style="margin-top:14px"><button class="btn" id="v_go" style="width:100%">Scan and verify</button></div><div id="v_res"></div></div></div>
  <div class="card"><h2>Challenge–response protocol</h2><div class="step"><i>1</i>Verifier creates a random 32-byte nonce</div><div class="step"><i>2</i>Tag signs the nonce with its private key (never leaves the chip)</div><div class="step"><i>3</i>Verifier looks up the tag public key on the ledger</div><div class="step"><i>4</i>Signature checked, weight compared, chain status and mass balance read</div><div id="v_bar3d" style="margin-top:14px">${bars.length?bar3d(bars.find(b=>b.bar===sel)||bars[0]):''}</div></div></div>`};
V.trace=async d=>{
  const bars=Object.values(d.bars);const sel=tab.tbar||(bars[0]&&bars[0].bar);const b=d.bars[sel];
  if(!b)return'<h1>Lot passport</h1><p>No bars yet.</p>';
  const lots=b.lots.map(l=>d.lots[l]);
  return`<h1>Lot passport · reverse trace</h1><p class="sub">From a bar back to the mine, miner and buyer for every gram.</p>
  <div class="card" style="margin-bottom:14px"><label>Bar</label><select id="t_bar">${bars.map(x=>`<option ${x.bar===sel?'selected':''}>${x.bar}</option>`).join('')}</select></div>
  <div class="grid g2"><div class="card"><h2>${b.bar}</h2><div class="tree">
  ${b.hist.slice().reverse().map(x=>`<div class="node"><span class="pill ok">${x.t}</span> <small>block ${x.h} · ${new Date(x.ts).toLocaleString('en-GB')}</small><br><small>${L.actors[x.actor].name}</small></div>`).join('')}
  ${lots.map(l=>`<div class="node"><span class="pill info">PURCHASE</span> <b>${l.lot}</b> ${l.grams} g @ ${l.purity}%<br><small>Miner ${l.miner} · ${l.mine} · GPS ${l.lat}, ${l.lon}<br>Agent ${l.actor} · block ${l.h}</small></div>`).join('')}</div></div>
  <div class="card"><h2>Origin map</h2>${mapSVG({alerts:[],lots:Object.fromEntries(lots.map(l=>[l.lot,l]))})}</div></div>`};
V.alerts=async d=>{
  return`<h1>Galamsey alerts</h1><p class="sub">Purchases whose GPS point falls inside a protected area are flagged automatically and routed to enforcement.</p>
  <div class="grid g2"><div class="card"><h2>Alert queue</h2>${d.alerts.length?`<table><tr><th>Lot</th><th>Mine</th><th>Reason</th><th>Agent</th><th>Status</th><th></th></tr>${d.alerts.map(a=>`<tr><td>${a.lot}</td><td>${a.mine}</td><td>${a.reason||'Inside protected area'}</td><td>${a.actor||'-'}</td><td><span class="pill ${a.status==='OPEN'?'bad':'ok'}">${a.status}</span></td><td>${a.status==='OPEN'?`<button class="btn dk" data-al="${a.lot}" data-ac="SUSPENDED_AGENT">Suspend</button> <button class="btn gn" data-al="${a.lot}" data-ac="DISPATCHED_PATROL">Patrol</button>`:''}</td></tr>`).join('')}</table>`:'<p>No alerts. In the Buyer agent app, tick the "inside forest reserve" box, or choose a mine whose concession is suspended or expired.</p>'}</div>
  <div class="card"><h2>Map</h2>${mapSVG(d)}</div></div>`};
V.rev=async()=>{
  const p=tab.p||{price:135,t:100,share:2.5,take:4};tab.p=p;
  const ramp=[.25,.7,1,1,1];let rows=[],tot=0;
  for(let i=0;i<5;i++){const base=p.t*(p.share/100)*ramp[i]; const gold=base*1000; const rev=(gold/1000)*p.price*p.take/100;rows.push({y:2027+i,t:+base.toFixed(2),rev:+rev.toFixed(2)});tot+=rev}
  const mx=Math.max(...rows.map(r=>r.rev),1);
  return`<h1>Revenue model</h1><p class="sub">Simple interactive model of extra Government revenue from gold pulled into the formal system. Illustrative inputs; the full model is in the proposal.</p>
  <div class="grid g12"><div class="card"><label>Gold price (US$ million per tonne): <b>${p.price}</b></label><input type="range" id="r_price" min="90" max="200" value="${p.price}">
  <label>Annual ASM gold output (tonnes): <b>${p.t}</b></label><input type="range" id="r_t" min="50" max="200" value="${p.t}">
  <label>Extra share formalised at full adoption (%): <b>${p.share}</b></label><input type="range" id="r_s" min="0.5" max="6" step=".5" value="${p.share}">
  <label>Government take (%): <b>${p.take}</b></label><input type="range" id="r_k" min="1" max="8" step=".5" value="${p.take}"></div>
  <div class="card"><h2>Extra Government revenue, US$ million</h2><svg viewBox="0 0 340 190">${rows.map((r,i)=>`<rect x="${20+i*62}" y="${150-r.rev/mx*120}" width="46" height="${r.rev/mx*120}" fill="#C00828"/><text x="${43+i*62}" y="${144-r.rev/mx*120}" font-size="10" text-anchor="middle">${r.rev}</text><text x="${43+i*62}" y="168" font-size="10" text-anchor="middle">${r.y}</text>`).join('')}</svg>
  <div class="kpi card" style="margin-top:8px"><div class="n">US$ ${tot.toFixed(1)}m</div><div class="l">5-year total (this simplified view covers the formalisation stream only)</div></div></div></div>`};
V.chain=async d=>{
  const r=await L.verifyChain();
  return`<h1>Blockchain explorer</h1><p class="sub">Every block links to the previous one by hash. Change any past record and the chain stops verifying.</p>
  <div class="card" style="margin-bottom:14px"><span class="pill ${r.ok?'ok':'bad'}">${r.ok?'All '+L.blocks.length+' blocks verified: links, Merkle roots, signatures':'Verification failed'}</span>
  ${r.issues.map(i=>`<div class="step no"><i>!</i>Block ${i.h}: ${i.why}</div>`).join('')}
  <div style="margin-top:12px"><button class="btn dk" id="tamper">Tamper: change a purchase weight in block 2</button> <button class="btn gn" id="restore">Restore chain</button></div></div>
  <div class="grid g2"><div>${L.blocks.slice().reverse().map(b=>`<div class="block ${r.issues.some(i=>i.h===b.height)?'bk':''}" data-b="${b.height}"><b>Block ${b.height}</b> <small>${b.txs.length?b.txs[0].type:'GENESIS'}</small><br><span class="mono">hash ${sh(b.hash)}<br>prev ${sh(b.prev)}</span></div>`).join('')}</div>
  <div class="card" id="bdetail"><h2>Block detail</h2><p class="sub">Select a block to inspect its transaction, signature and Merkle root.</p></div></div>`};


V.conc=async d=>{
  const rec={};Object.values(d.lots).forEach(l=>{rec[l.mine]=(rec[l.mine]||0)+l.grams});
  const list=Object.entries(CONC);const n=s=>list.filter(([,c])=>c.status===s).length;
  return`<h1>Authorised concessions</h1><p class="sub">Registry of mining licences that the buyer app checks on every purchase. Gold from a suspended or expired concession is quarantined automatically.</p>
  <div class="grid g4"><div class="card kpi" style="border-color:#287848"><div class="n">${n('Authorised')}</div><div class="l">Authorised</div></div><div class="card kpi" style="border-color:#C0A030"><div class="n">${n('Suspended')}</div><div class="l">Suspended</div></div><div class="card kpi"><div class="n">${n('Expired')}</div><div class="l">Expired</div></div><div class="card kpi" style="border-color:#386890"><div class="n">${list.reduce((s,[,c])=>s+c.quota,0)} kg</div><div class="l">Combined annual quota (demo)</div></div></div>
  <div class="card" style="margin-top:14px;overflow-x:auto"><table><tr><th>Licence no.</th><th>Concession</th><th>Holder</th><th>Type</th><th>District, region</th><th>Status</th><th>Expiry</th><th>Quota (kg/yr)</th><th>Recorded in demo (g)</th></tr>
  ${list.map(([m,c])=>`<tr><td><b>${c.id}</b></td><td>${c.name}</td><td>${c.holder}</td><td>${c.type}</td><td>${c.district}, ${c.region}</td><td><span class="pill ${c.status==='Authorised'?'ok':c.status==='Suspended'?'warn':'bad'}">${c.status}</span></td><td>${c.expiry}</td><td>${c.quota}</td><td>${fmt(rec[m]||0)}</td></tr>`).join('')}</table>
  <div class="tiny" style="color:#777;margin-top:10px">Licence numbers, concession names and holders are invented for this demonstration. In production this register is synchronised from the Minerals Commission licence registry and each licence is anchored on the ledger.</div></div>`};
V.mb=async d=>{
  const lots=Object.values(d.lots),bars=Object.values(d.bars);
  const purchased=lots.reduce((s,l)=>s+l.grams,0),quar=lots.filter(l=>l.flag).reduce((s,l)=>s+l.grams,0);
  const free=lots.filter(l=>!l.flag&&!l.used).reduce((s,l)=>s+l.grams,0);
  const inBars=bars.reduce((s,b)=>s+b.mb.input,0),outBars=bars.reduce((s,b)=>s+b.mb.output,0),loss=inBars-outBars;
  const vaulted=bars.filter(b=>['VAULT_IN','EXPORT_SEALED','EXPORT_CLEARED'].includes(b.status)).reduce((s,b)=>s+b.grams,0);
  const sealed=bars.filter(b=>['EXPORT_SEALED','EXPORT_CLEARED'].includes(b.status)).reduce((s,b)=>s+b.grams,0);
  const exported=bars.filter(b=>b.status==='EXPORT_CLEARED').reduce((s,b)=>s+b.grams,0);
  const c1=Math.abs(purchased-(quar+free+inBars))<0.5;
  const c2=bars.every(b=>b.mb.ok);
  const c3=bars.filter(b=>b.status!=='REGISTERED').every(b=>b.hist.some(x=>x.t==='VAULT_IN'));
  const c4=exported<=sealed&&sealed<=vaulted;
  const usedLots=bars.flatMap(b=>b.lots);const c5=new Set(usedLots).size===usedLots.length&&usedLots.every(l=>d.lots[l]&&!d.lots[l].flag);
  const chk=(ok,t,s)=>`<div class="step ${ok?'':'no'}"><i>${ok?'✓':'✗'}</i><div><b>${t}</b><br><small style="color:#777">${s}</small></div></div>`;
  const seg=(v,c,t)=>purchased&&v>0?`<div style="width:${v/purchased*100}%;background:${c}" title="${t}">${v/purchased>.07?fmt(v)+' g':''}</div>`:'';
  return`<h1>Mass balance verification</h1><p class="sub">Every gram bought must be accounted for: in a bar, still in stock, quarantined, or lost in refining within tolerance. Exports can never exceed what was vaulted.</p>
  <div class="card"><h2>Where the ${fmt(purchased)} g purchased has gone</h2><div class="flow">${seg(outBars,'#287848','Refined bars')}${seg(loss,'#C0A030','Refining loss')}${seg(free,'#386890','In stock, not yet refined')}${seg(quar,'#C00828','Quarantined')}</div>
  <div class="chips"><span class="pill ok">Refined bars ${fmt(outBars)} g</span><span class="pill warn">Refining loss ${fmt(loss)} g (${inBars?(loss/inBars*100).toFixed(1):'0.0'}%)</span><span class="pill info">In stock ${fmt(free)} g</span><span class="pill bad">Quarantined ${fmt(quar)} g</span></div></div>
  <div class="grid g12" style="margin-top:14px"><div class="card"><h2>Reconciliation</h2><table class="mb"><tr><th>Stage</th><th class="r">Grams</th></tr>
  <tr><td>Purchased and recorded on chain</td><td class="r">${fmt(purchased)}</td></tr><tr><td>less quarantined (flagged lots)</td><td class="r">${fmt(-quar)}</td></tr><tr><td>less in stock, not yet refined</td><td class="r">${fmt(-free)}</td></tr>
  <tr class="mbtotal"><td>= Input to refinery</td><td class="r">${fmt(inBars)}</td></tr><tr><td>less refining loss</td><td class="r">${fmt(-loss)}</td></tr><tr class="mbtotal"><td>= Tagged bars</td><td class="r">${fmt(outBars)}</td></tr>
  <tr><td>of which vaulted</td><td class="r">${fmt(vaulted)}</td></tr><tr><td>of which sealed for export</td><td class="r">${fmt(sealed)}</td></tr><tr><td>of which customs cleared and exported</td><td class="r">${fmt(exported)}</td></tr></table></div>
  <div class="card"><h2>Automatic checks</h2>${chk(c1,'Purchases = quarantine + stock + refinery input','Nothing appears or disappears between purchase and refinery')}${chk(c2,'Every bar within 96.0–99.5% yield','Heavier bars suggest untraced gold; lighter bars suggest diversion')}${chk(c3,'No bar leaves without being vaulted','Vault-in event exists for every sealed or exported bar')}${chk(c4,'Exported ≤ sealed ≤ vaulted','Customs cannot clear more than GoldBod sealed')}${chk(c5,'Each lot used once, no quarantined lot in a bar','No double counting and no gold from flagged sources')}</div></div>
  <div class="card" style="margin-top:14px"><h2>Bar by bar</h2><table><tr><th>Bar</th><th>Lots</th><th class="r">Input g</th><th class="r">Output g</th><th class="r">Loss</th><th>Result</th></tr>${bars.map(b=>`<tr><td><b>${b.bar}</b></td><td>${b.lots.length}</td><td class="r">${b.mb.input}</td><td class="r">${b.mb.output}</td><td class="r">${b.mb.lossPct}%</td><td>${b.mb.ok?'<span class="pill ok">PASS</span>'+(b.mb.cleared?' <small>released after investigation</small>':''):'<span class="pill bad">FAIL</span> <small>'+b.mb.note+'</small>'}</td></tr>`).join('')||'<tr><td colspan="6">No bars yet</td></tr>'}</table></div>`};

const STEPS=['Mine gate','In transit','At refinery','Bar tagged','In vault','Export sealed','Exported'];
function stageIdx(l,d){if(l.flag)return -1;if(l.used){const b=d.bars[l.bar];return b?({REGISTERED:3,VAULT_IN:4,EXPORT_SEALED:5,EXPORT_CLEARED:6}[b.status]||3):3}if(l.arrived)return 2;if(l.dispatch)return 1;return 0}
function stepBar(i){return`<div style="display:flex;gap:2px">${STEPS.map((s,k)=>`<div title="${s}" style="flex:1;height:8px;border-radius:2px;background:${i<0?'#C00828':k<=i?(k===i?'#C0A030':'#287848'):'#e3dfdb'}"></div>`).join('')}</div>`}
const hhmm=t=>new Date(t).toLocaleTimeString('en-GB');
function trackBody(d){
  const f=tab.tf||'all';const lots=Object.values(d.lots).slice().reverse();
  const rows=lots.filter(l=>{const i=stageIdx(l,d);return f==='all'||(f==='motion'&&i>=0&&i<6)||(f==='flag'&&i<0)}).slice(0,40);
  const c=CONC_OF=>CONC_OF;
  return`<div class="card" style="overflow-x:auto"><table><tr><th>Lot</th><th>Origin and concession</th><th class="r">g</th><th style="min-width:190px">Chain-of-custody progress</th><th>Stage</th><th>Vehicle and waybill</th><th>Last checkpoint</th></tr>
  ${rows.map(l=>{const i=stageIdx(l,d);const cn=Object.values(CONC).find(x=>x.id===l.conc);const st=i<0?'QUARANTINED':STEPS[i];
   return`<tr><td><b>${l.lot}</b><br><small>${l.bar||''}</small></td><td>${l.mine}<br><small>${l.conc||'-'} ${cn&&cn.status!=='Authorised'?'<span class="pill bad">'+cn.status+'</span>':''}</small></td><td>${l.grams}</td><td>${stepBar(i)}</td><td><span class="pill ${i<0?'bad':i>=3?'ok':i>=1?'info':'warn'}">${st}</span>${l.flag?'<br><small style="color:#a00620">'+(l.reason||'')+'</small>':''}</td><td>${l.dispatch?l.dispatch.vehicle+'<br><small>'+l.dispatch.waybill+'</small>':'<small>not dispatched</small>'}</td><td>${l.lastCp?l.lastCp+'<br><small>'+hhmm(l.cpTs)+'</small>':l.arrived?'Accra refinery':'-'}</td></tr>`}).join('')||'<tr><td colspan="7">No lots in this view</td></tr>'}</table></div>`}
V.track=async d=>{
  const f=tab.tf||'all';
  return`<h1>Chain of custody</h1><p class="sub">Every consignment of ASM gold from mine gate to GoldBod vault or export, with its vehicle, waybill and checkpoint scans. Gold stuck at a red step has been blocked from the chain.</p>
  <div class="row" style="margin-bottom:12px"><div class="chips"><span class="live" id="liveflag"><i></i>LIVE</span> <button class="btn ${f==='all'?'':'dk'}" data-tf="all">All</button> <button class="btn ${f==='motion'?'':'dk'}" data-tf="motion">In motion</button> <button class="btn ${f==='flag'?'':'dk'}" data-tf="flag">Blocked / quarantined</button> <button class="btn dk" id="livetoggle">${liveOn?'Pause':'Resume'}</button></div></div>
  <div class="grid g12"><div id="trackbody">${trackBody(d)}</div><div class="card"><h2>Vehicles and checkpoints</h2>${mapSVG(d,{layers:{veh:1,cps:1,icpt:1},h:520})}<div class="tiny" style="color:#777">Blue dots: vehicles carrying waybilled gold. Blue diamonds: checkpoints. Red crosses: intercepted untagged cargo.</div></div></div>`};
V.intel=async d=>`<h1>Illegal activity map</h1><p class="sub">Galamsey sites found by satellite change detection, concessions that are illegal (unregistered, suspended or expired) and vehicles carrying gold without a valid waybill.</p><div id="intelbody">${intelBody(d)}</div>`;
function intelBody(d){
  const sites=d.sites.slice().reverse(),ic=d.icpt.slice().reverse();
  const ill=d.sites.filter(s=>s.cls.kind==='illegal'&&s.status==='OPEN').length;
  return`<div class="grid g4"><div class="card kpi"><div class="n">${ill}</div><div class="l">Open illegal sites</div></div><div class="card kpi" style="border-color:#C0A030"><div class="n">${fmt(d.sites.reduce((s,x)=>s+(x.cls.kind==='illegal'?x.ha:0),0))} ha</div><div class="l">Illegal area detected</div></div><div class="card kpi" style="border-color:#386890"><div class="n">${d.icpt.filter(i=>i.status==='OPEN').length}</div><div class="l">Open intercepted vehicles</div></div><div class="card kpi"><div class="n">${fmt(d.icpt.reduce((s,i)=>s+i.grams,0)/1000)} kg</div><div class="l">Untraced gold intercepted</div></div></div>
  <div class="grid g12" style="margin-top:14px"><div class="card"><h2>Map</h2>${mapSVG(d,{layers:{conc:1,sites:1,cps:1,icpt:1},h:600})}<div class="tiny" style="color:#777">Red triangles: illegal sites. Green triangles: licensed sites. Dashed rings: concession areas (green authorised, gold suspended, red expired). Red crosses: intercepted vehicles.</div></div>
  <div><div class="card"><h2>Galamsey and illegal concession detections</h2><table><tr><th>Site</th><th>Finding</th><th>Area</th><th>Status</th><th></th></tr>${sites.slice(0,10).map(s=>`<tr><td><b>${s.id}</b><br><small>${s.near}<br>${s.lat}, ${s.lon}</small></td><td><span class="pill ${s.cls.kind==='illegal'?'bad':'ok'}">${s.cls.label}</span>${s.cls.conc?'<br><small>'+s.cls.conc.id+'</small>':''}<br><small>NDVI change ${s.ndvi}</small></td><td>${s.ha} ha</td><td><span class="pill ${s.status==='OPEN'?'warn':'ok'}">${s.status}</span></td><td>${s.status==='OPEN'&&s.cls.kind==='illegal'?`<button class="btn dk" data-site="${s.id}">Dispatch task force</button>`:''}</td></tr>`).join('')}</table></div>
  <div class="card" style="margin-top:14px"><h2>Illegal transport of gold</h2><table><tr><th>Case</th><th>Vehicle</th><th>Where</th><th>Finding</th><th></th></tr>${ic.slice(0,8).map(i=>`<tr><td><b>${i.id}</b><br><small>${hhmm(i.ts)}</small></td><td>${i.vehicle}<br><small>${i.grams} g est.</small></td><td>${i.cp}</td><td><span class="pill bad">${i.reason}</span></td><td>${i.status==='OPEN'?`<button class="btn dk" data-ic="${i.id}">Seize and refer</button>`:'<span class="pill ok">'+i.status+'</span>'}</td></tr>`).join('')}</table>
  <div style="margin-top:10px"><button class="btn" id="icsim">Simulate roadside check of an untagged vehicle</button></div></div></div></div>`}

// ----- dashboard charts
function lineSVG(vals,c){const w=440,h=180,n=vals.length,mx=Math.max(...vals,1);const px=i=>34+i*(w-48)/Math.max(n-1,1),py=v=>h-26-v/mx*(h-46);
  const grid=[0,.5,1].map(f=>`<line x1="34" x2="${w-14}" y1="${py(mx*f)}" y2="${py(mx*f)}" stroke="#eee"/><text x="30" y="${py(mx*f)+3}" font-size="9" text-anchor="end" fill="#888">${fmt(mx*f)}</text>`).join('');
  const pts=vals.map((v,i)=>px(i)+','+py(v)).join(' ');
  return`<svg viewBox="0 0 ${w} ${h}" style="width:100%">${grid}<polygon points="34,${py(0)} ${pts} ${px(n-1)},${py(0)}" fill="${c}" fill-opacity=".12"/><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2.5"/><circle cx="${px(n-1)}" cy="${py(vals[n-1]||0)}" r="4" fill="${c}"/><text x="${px(n-1)}" y="${py(vals[n-1]||0)-8}" font-size="10" text-anchor="end" font-weight="700">${fmt(vals[n-1]||0)}</text><text x="34" y="${h-6}" font-size="9" fill="#888">first transaction</text><text x="${w-14}" y="${h-6}" font-size="9" text-anchor="end" fill="#888">latest</text></svg>`}
function hbars(items,unit='',lw=104){const mx=Math.max(...items.map(i=>i[1]),1),bw=440-lw-60;return`<svg viewBox="0 0 440 ${items.length*24+6}" style="width:100%">${items.map(([t,v,c],i)=>`<text x="${lw-6}" y="${i*24+16}" font-size="11" text-anchor="end">${t}</text><rect x="${lw}" y="${i*24+5}" width="${Math.max(v/mx*bw,v>0?3:0)}" height="15" rx="3" fill="${c||'#C0A030'}"/><text x="${lw+6+v/mx*bw}" y="${i*24+17}" font-size="11" font-weight="700">${fmt(v)}${unit}</text>`).join('')}</svg>`}
function donut(items){const tot=items.reduce((s,i)=>s+i[1],0)||1;let off=0;const R=52,C=2*Math.PI*R;
  const arcs=items.map(([t,v,c])=>{const len=v/tot*C;const el=`<circle r="${R}" cx="70" cy="70" fill="none" stroke="${c}" stroke-width="22" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;off+=len;return el}).join('');
  return`<div style="display:flex;align-items:center;gap:14px"><svg viewBox="0 0 140 140" style="width:140px;flex-shrink:0">${arcs}<text x="70" y="68" text-anchor="middle" font-size="20" font-weight="800">${tot}</text><text x="70" y="84" text-anchor="middle" font-size="9" fill="#888">lots</text></svg><div style="font-size:12px">${items.map(([t,v,c])=>`<div><span style="display:inline-block;width:10px;height:10px;background:${c};border-radius:2px;margin-right:6px"></span>${t}: <b>${v}</b></div>`).join('')}</div></div>`}
function dashBody(d){
  const lots=Object.values(d.lots),bars=Object.values(d.bars);
  const g=lots.reduce((s,l)=>s+l.grams,0),val=lots.reduce((s,l)=>s+l.price,0);
  let cum=0;const cumv=lots.map(l=>cum+=l.grams);
  const byMine={};lots.forEach(l=>byMine[l.mine]=(byMine[l.mine]||0)+l.grams);
  const top=Object.entries(byMine).sort((x,y)=>y[1]-x[1]).slice(0,8).map(([m,v])=>[m,v,(CONC[m]&&CONC[m].status!=='Authorised')||m==='Unregistered site'?'#C00828':'#C0A030']);
  const st=[0,0,0,0];lots.forEach(l=>{const i=stageIdx(l,d);if(i<0)st[3]++;else if(i<2)st[0]++;else if(i<3)st[1]++;else st[2]++});
  const resN=lots.filter(l=>l.flag&&/reserve/i.test(l.reason||'')).length,conN=lots.filter(l=>l.flag&&/oncession|licen/i.test(l.reason||'')).length;
  const ill=d.sites.filter(s=>s.cls.kind==='illegal');
  const al=[['Gold bought in forest reserve',resN,'#C00828'],['Illegal / suspended concession',conN,'#C0A030'],['Illegal sites (satellite)',ill.length,'#C00828'],['Illegal transport stops',d.icpt.length,'#386890'],['Mass balance failures',bars.filter(b=>!b.mb.ok).length,'#7a6010']];
  const pass=bars.length?Math.round(bars.filter(b=>b.mb.ok).length/bars.length*100):100;
  const exp=bars.filter(b=>b.status==='EXPORT_CLEARED').reduce((s,b)=>s+b.grams,0);
  const kp=[[fmt(g)+' g','Gold traced',''],['GH₵ '+fmt(val/1000)+'k','Purchase value',''],['GH₵ '+fmt(val*.04/1000)+'k','Government take at 4% (illustrative)','#287848'],[fmt(exp)+' g','Exported with full chain','#287848'],[ill.filter(s=>s.status==='OPEN').length,'Open illegal sites','#C00828'],[pass+'%','Bars passing mass balance',pass<100?'#C00828':'#287848']];
  return`<div class="grid" style="grid-template-columns:repeat(6,1fr)">${kp.map(([n,l,c])=>`<div class="card kpi" ${c?`style="border-color:${c}"`:''}><div class="n" style="font-size:22px">${n}</div><div class="l">${l}</div></div>`).join('')}</div>
  <div class="grid g3" style="margin-top:14px"><div class="card"><h2>Cumulative gold traced (g)</h2>${lineSVG(cumv.length?cumv:[0],'#C00828')}</div><div class="card"><h2>Gold by mine (g)</h2>${hbars(top)}<div class="tiny" style="color:#777">Red: unregistered, suspended or expired concession</div></div><div class="card"><h2>Lots by status</h2>${donut([['At mine or in transit',st[0],'#386890'],['At refinery',st[1],'#C0A030'],['Tagged, vaulted or exported',st[2],'#287848'],['Blocked',st[3],'#C00828']])}</div></div>
  <div class="grid g3" style="margin-top:14px"><div class="card"><h2>Alerts by type</h2>${hbars(al,'',190)}</div><div class="card"><h2>Illegal activity map</h2>${mapSVG(d,{layers:{sites:1,icpt:1,conc:1},h:300})}</div><div class="card"><h2>Latest alerts</h2><div class="feed">${[...d.sites.filter(s=>s.cls.kind==='illegal').map(s=>({t:s.ts,h:`<span class="pill bad">GALAMSEY</span> ${s.id} · ${s.cls.label} · ${s.ha} ha`})),...d.icpt.map(i=>({t:i.ts,h:`<span class="pill info">TRANSPORT</span> ${i.vehicle} · ${i.grams} g · ${i.reason}`})),...d.alerts.map(x=>({t:x.ts,h:`<span class="pill warn">PURCHASE</span> ${x.lot} · ${x.reason||'Protected area'}`}))].sort((x,y)=>y.t-x.t).slice(0,8).map(x=>`<div>${x.h}<br><small>${hhmm(x.t)}</small></div>`).join('')}</div></div></div>`}
V.dash=async d=>`<div class="row" style="margin-bottom:10px"><div><h1 style="margin:0">Live dashboard</h1><p class="sub" style="margin:0">National picture, refreshed as transactions reach the chain.</p></div><div style="flex:0 0 auto;text-align:right"><span class="live" id="liveflag"><i></i>LIVE</span> <button class="btn dk" id="livetoggle" style="margin-left:10px">${liveOn?'Pause':'Resume'}</button></div></div><div id="dashbody">${dashBody(d)}</div>`;

let satD=null,satSel=null,satScan=0,satPass=14,satRAF=null,satBG=null;
function riverDist(px,py){return dPoly(px,py,SC.river,false)*SC.m}
function sceneSites(d){return d.sites.filter(s=>s.scene)}
function satLevel(s){if(s.cls.kind==='licensed')return'Low';const rd=riverDist(s.px,s.py);return(s.ha>=5||rd<250)?'High':'Medium'}
function satText(s){const lic=dPoly(s.px,s.py,SC.lic,true)*SC.m,rd=riverDist(s.px,s.py);return s.cls.kind==='licensed'?`${s.id}: ${s.ha} ha of disturbance inside licence ${CONC.Prestea.id}. Within the permitted area; held for periodic audit.`:`${s.id}: ${s.ha} ha of new disturbance outside any licence, ${Math.round(lic/10)*10} m from the nearest licensed concession and ${Math.round(rd/10)*10} m from the river.`}
function satSide(d){
  const ss=sceneSites(d).slice().reverse();const open=ss.filter(s=>s.cls.kind==='illegal'&&s.status==='OPEN').length,closed=ss.filter(s=>s.status!=='OPEN').length,held=ss.filter(s=>s.cls.kind==='licensed'&&s.status==='OPEN').length;
  const sel=ss.find(s=>s.id===satSel)||ss.find(s=>s.cls.kind==='illegal'&&s.status==='OPEN')||ss[0];satSel=sel?sel.id:null;
  return`<div class="grid g3" style="margin-bottom:12px"><div class="card kpi"><div class="n">${open}</div><div class="l">Open alerts</div></div><div class="card kpi" style="border-color:#287848"><div class="n">${closed}</div><div class="l">Closed this scan cycle</div></div><div class="card kpi" style="border-color:#C0A030"><div class="n">${held}</div><div class="l">Held for audit</div></div></div>
  <div class="card" style="padding:0;overflow:hidden"><table><tr><th>Level</th><th>Alert</th><th>Region</th><th>Action</th></tr>${ss.slice(0,7).map(s=>{const lv=satLevel(s);return`<tr data-sel="${s.id}" style="cursor:pointer;${s.id===satSel?'background:#fdeaee':''}"><td><span class="pill ${lv==='High'?'bad':lv==='Medium'?'warn':'info'}">${lv}</span></td><td><b>${s.cls.kind==='illegal'?'New disturbance outside licence':'Disturbance inside licence'}</b><br><small style="color:#777">${s.id} · ${s.ha} ha</small></td><td>Western</td><td>${s.status==='OPEN'&&s.cls.kind==='illegal'?`<button class="btn dk" data-satact="${s.id}">Dispatch field team</button>`:s.status==='OPEN'?'<small>Audit scheduled</small>':'<span class="pill ok">Field team dispatched</span>'}</td></tr>`}).join('')}</table></div>
  <div class="tiny" style="color:#a00620;margin-top:10px;font-size:12px">${sel?'<b>Alert '+sel.id+'.</b> '+satText(sel).replace(/^GS-\d+: /,''):''}</div>`}
V.sat=async d=>{satD=d;return`<div class="row" style="margin-bottom:10px"><div><h1 style="margin:0">Satellite monitor</h1><p class="sub" style="margin:0">Weekly satellite images are compared with the licensed polygon. New disturbance outside it raises an alert with location, size and distance to the river.</p></div><div style="flex:0 0 auto;text-align:right"><span class="live" id="liveflag"><i></i>LIVE</span> <button class="btn dk" id="livetoggle" style="margin-left:10px">${liveOn?'Pause':'Resume'}</button></div></div>
  <div class="grid g12"><div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">Change detection, Ankobra basin</h2><div id="satmeta" style="text-align:right;font-size:11px;color:#777"></div></div><canvas id="satcv" width="640" height="420" style="width:100%;cursor:crosshair"></canvas><div class="tiny" style="color:#555;margin-top:6px;font-size:12px"><span style="display:inline-block;width:12px;height:12px;background:#a06a45;border-radius:2px;vertical-align:middle"></span> new disturbance &nbsp; <span style="display:inline-block;width:14px;border-top:2px dashed #888;vertical-align:middle"></span> licensed concession &nbsp; <span style="display:inline-block;width:12px;height:12px;border:2px solid #d22;vertical-align:middle"></span> open alert &nbsp; <span style="display:inline-block;width:14px;height:5px;background:#6b5a3c;vertical-align:middle"></span> river</div></div><div id="satside">${satSide(d)}</div></div>`};
function satBuildBG(){
  const c=document.createElement('canvas');c.width=SC.w;c.height=SC.h;const x=c.getContext('2d');const r=rng(7);
  x.fillStyle='#2c6a2f';x.fillRect(0,0,SC.w,SC.h);
  const pal=['#25592a','#2f7033','#37803a','#2a6230','#3f8a40','#1f4f26'];
  for(let i=0;i<5200;i++){x.globalAlpha=.35+r()*.4;x.fillStyle=pal[Math.floor(r()*pal.length)];x.beginPath();x.arc(r()*SC.w,r()*SC.h,2+r()*8,0,7);x.fill()}
  x.globalAlpha=1;x.lineCap='round';x.lineJoin='round';
  const path=(w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();SC.river.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke()};
  path(14,'#5a4a30');path(9,'#7b6845');path(4,'#8f7d57');
  // old farm clearings (static)
  [[540,90,18],[90,370,14],[560,360,12]].forEach(([px,py,rr])=>{x.fillStyle='#6f8f3a';x.globalAlpha=.55;x.beginPath();x.arc(px,py,rr,0,7);x.fill()});x.globalAlpha=1;
  return c}
function satFrame(){
  const cv=document.getElementById('satcv');if(!cv||view!=='sat'){satRAF=null;return}
  const x=cv.getContext('2d'),d=satD;if(!satBG)satBG=satBuildBG();x.drawImage(satBG,0,0);
  // licence polygon
  x.setLineDash([7,5]);x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();SC.lic.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.stroke();x.setLineDash([]);
  x.fillStyle='rgba(255,255,255,.9)';x.font='bold 10px Arial';x.fillText('Licensed concession '+CONC.Prestea.id,SC.lic[0][0]+8,SC.lic[0][1]+16);
  const t=Date.now()/1000;
  if(d)sceneSites(d).forEach(s=>{
    const r0=Math.max(9,Math.sqrt(s.ha/0.0625/Math.PI)*2.3),rr=r0*(1+Math.min(.25,(Date.now()-s.ts)/600000)),R=rng(hashN(s.id));
    for(let k=0;k<7;k++){const a=R()*6.28,dd=R()*rr*.7,rad=rr*(.45+R()*.45);x.fillStyle=k%2?'#a8734a':'#8c5a3a';x.globalAlpha=.92;x.beginPath();x.arc(s.px+Math.cos(a)*dd,s.py+Math.sin(a)*dd,rad,0,7);x.fill()}
    x.globalAlpha=1;
    if(s.cls.kind==='illegal'&&s.status==='OPEN'){const p=(Math.sin(t*3)+1)/2;x.strokeStyle='rgba(220,30,40,'+(0.7+p*.3)+')';x.lineWidth=s.id===satSel?3.5:2;x.strokeRect(s.px-rr-6,s.py-rr-6,(rr+6)*2,(rr+6)*2);
      if(s.id===satSel){x.font='bold 11px Arial';x.fillStyle='#fff';x.fillRect(s.px-rr-6,s.py-rr-24,64,15);x.fillStyle='#c00';x.fillText(s.id,s.px-rr-2,s.py-rr-12)}}
    else if(s.status!=='OPEN'){x.strokeStyle='#ddd';x.lineWidth=2;x.setLineDash([3,3]);x.strokeRect(s.px-rr-6,s.py-rr-6,(rr+6)*2,(rr+6)*2);x.setLineDash([])}
  });
  // scan sweep
  satScan=(satScan+3)%(SC.w+60);const g=x.createLinearGradient(satScan-50,0,satScan,0);g.addColorStop(0,'rgba(120,255,160,0)');g.addColorStop(1,'rgba(120,255,160,.28)');x.fillStyle=g;x.fillRect(satScan-50,0,50,SC.h);x.fillStyle='rgba(160,255,190,.75)';x.fillRect(satScan,0,2,SC.h);
  const m=document.getElementById('satmeta');if(m)m.innerHTML='Satellite scan pass '+satPass+' · '+new Date().toLocaleTimeString('en-GB')+'<br>next scan in 5 days (simulated)';
  satRAF=requestAnimationFrame(satFrame)}
function satStart(d){satD=d;satBG=null;if(satRAF)cancelAnimationFrame(satRAF);satRAF=requestAnimationFrame(satFrame);
  const cv=document.getElementById('satcv');if(cv)cv.onclick=e=>{const b=cv.getBoundingClientRect(),px=(e.clientX-b.left)/b.width*SC.w,py=(e.clientY-b.top)/b.height*SC.h;let best=null;sceneSites(satD).forEach(s=>{const dd=Math.hypot(s.px-px,s.py-py);if(dd<30&&(!best||dd<best.dd))best={dd,id:s.id}});if(best){satSel=best.id;refreshLive()}};
  bindSat()}
function bindSat(){document.querySelectorAll('[data-sel]').forEach(r=>r.onclick=e=>{if(e.target.closest('button'))return;satSel=r.dataset.sel;refreshLive()});
  document.querySelectorAll('[data-satact]').forEach(b=>b.onclick=async()=>{await L.submit('SITE_ACTION',{id:b.dataset.satact,action:'FIELD_TEAM_DISPATCHED'},'GB-OPS');backup=JSON.stringify(L.blocks);refreshLive()})}

// ---------- Google Maps live
let gmSel='mine:Prestea',gmType='m',gmZ=13,gmFollow=false,gmLast='',gmTick=0,gmSig='';
const dms=(v,p,n)=>{const a=Math.abs(v),dg=Math.floor(a),mn=Math.floor((a-dg)*60),sc=((a-dg)*60-mn)*60;return dg+'° '+mn+'′ '+sc.toFixed(1)+'″ '+(v>=0?p:n)};
const gmNum=l=>parseInt(String(l.lot).replace(/\D/g,''))||0;
function gmObjs(d){const o=[];
  Object.keys(G.mineLL).forEach(m=>{const c=CONC[m];o.push({k:'mine:'+m,g:'Mines and concessions',n:m+(c?' · '+c.id:''),t:'Mine',lat:G.mineLL[m][0],lon:G.mineLL[m][1],note:c?c.name+' · '+c.status+' · '+c.region:''})});
  Object.keys(CPS).forEach(c=>o.push({k:'cp:'+c,g:'Checkpoints and depots',n:c,t:'Checkpoint',lat:CPS[c][0],lon:CPS[c][1],note:'Waybill scan point on the route to Accra'}));
  Object.values(d.lots).filter(l=>l.dispatch&&!l.arrived&&!l.used).forEach(l=>{const pos=l.lastCp?CPS[l.lastCp]:G.mineLL[l.mine];if(!pos)return;const t=Date.now()/1000,h=gmNum(l);
    o.push({k:'veh:'+l.lot,g:'Moving vehicles (simulated GPS)',n:l.dispatch.vehicle+' · '+l.lot,t:'Vehicle',lat:+(pos[0]+Math.sin(t/23+h)*.0012).toFixed(6),lon:+(pos[1]+Math.cos(t/29+h)*.0012).toFixed(6),note:l.grams+' g · from '+l.mine+' · last scan: '+(l.lastCp||'mine gate'),veh:1})});
  (d.sites||[]).slice(-14).reverse().forEach(x=>o.push({k:'site:'+x.id,g:'Satellite detections and galamsey sites',n:x.id+' · '+x.cls.label,t:'Detection',lat:+x.lat,lon:+x.lon,note:x.ha+' ha · '+x.status}));
  (d.icpt||[]).forEach(i=>o.push({k:'ic:'+i.id,g:'Intercepted vehicles',n:i.id+' · '+i.vehicle,t:'Interception',lat:+i.lat,lon:+i.lon,note:i.grams+' g · '+i.reason}));
  return o}
const gmUrl=(o)=>`https://www.google.com/maps?q=${o.lat},${o.lon}&z=${gmZ}&t=${gmType}&output=embed`;
function gmInfo(d,o,os){
  const q=`${o.lat},${o.lon}`,ns=o.lat>=0?'N':'S',ew=o.lon>=0?'E':'W';
  const row=(a,b)=>`<tr><td style="color:#777;width:38%">${a}</td><td><b>${b}</b></td></tr>`;
  const veh=os.filter(x=>x.veh);
  return`<table style="margin-bottom:8px">${row('Selected',o.n)}${row('Type',o.t)}${row('Latitude',o.lat.toFixed(6)+'° '+ns)}${row('Longitude',o.lon.toFixed(6)+'° '+ew)}${row('Degrees, minutes, seconds',dms(o.lat,'N','S')+'<br>'+dms(o.lon,'E','W'))}${row('Decimal pair',`<span id="gm_pair">${q}</span>`)}${row('Details',o.note||'-')}</table>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn dk" id="gm_copy">Copy coordinates</button><a class="btn lt" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">Open in Google Maps</a><a class="btn lt" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${q}">Directions</a><a class="btn lt" target="_blank" rel="noopener" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${q}">Street View</a></div>
  <h2 style="margin:6px 0 6px;font-size:14px">Live coordinates, moving vehicles</h2>
  ${veh.length?`<table><tr><th>Vehicle · lot</th><th class="r">Latitude</th><th class="r">Longitude</th></tr>${veh.map(v=>`<tr data-gm="${v.k}" style="cursor:pointer;${v.k===o.k?'background:#fdeaee':''}"><td>${v.n}</td><td class="r">${v.lat.toFixed(5)}</td><td class="r">${v.lon.toFixed(5)}</td></tr>`).join('')}</table>`:'<p class="sub">No vehicle is on the road at the moment. New dispatches appear here every few seconds.</p>'}`}
function gmOptions(os,sel){const gs={};os.forEach(o=>(gs[o.g]=gs[o.g]||[]).push(o));return Object.keys(gs).map(g=>`<optgroup label="${g}">${gs[g].map(o=>`<option value="${o.k}" ${o.k===sel?'selected':''}>${o.n}</option>`).join('')}</optgroup>`).join('')}
V.gmap=async d=>{const os=gmObjs(d);if(!os.find(o=>o.k===gmSel))gmSel=os[0].k;const o=os.find(x=>x.k===gmSel);gmLast=gmUrl(o);
  return`<div class="row" style="margin-bottom:10px"><div><h1 style="margin:0">Google Maps live</h1><p class="sub" style="margin:0">Live Google Maps view of any mine, checkpoint, satellite detection or moving vehicle, with its latitude and longitude.</p></div><div style="flex:0 0 auto;text-align:right"><span class="live" id="liveflag"><i></i>LIVE</span> <button class="btn dk" id="livetoggle" style="margin-left:10px">${liveOn?'Pause':'Resume'}</button></div></div>
  <div class="grid g12"><div class="card"><h2 style="margin:0 0 8px" id="gm_title">${o.n}</h2><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn ${gmType==='m'?'dk':'lt'}" data-gt="m">Map</button><button class="btn ${gmType==='k'?'dk':'lt'}" data-gt="k">Satellite</button><button class="btn ${gmType==='h'?'dk':'lt'}" data-gt="h">Hybrid</button><button class="btn lt" id="gm_zo">Zoom out −</button><button class="btn lt" id="gm_zi">Zoom in +</button></div>
  <iframe id="gmf" title="Google Maps" src="${gmLast}" style="width:100%;height:540px;border:0;border-radius:8px;background:#e8e4dc" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
  <div class="tiny" style="color:#777;font-size:12px;margin-top:6px">Map data © Google. Needs an internet connection. Positions of mines, checkpoints and detections come from the demo ledger; vehicle GPS is simulated.</div></div>
  <div class="card"><label>Choose a location</label><select id="gm_obj" style="margin-bottom:8px">${gmOptions(os,gmSel)}</select><div style="margin:2px 0 12px;font-weight:600;font-size:14px"><input type="checkbox" id="gm_follow" style="width:auto;margin-right:8px" ${gmFollow?'checked':''}>Follow moving vehicles live</div><div id="gminfo">${gmInfo(d,o,os)}</div></div></div>`}
function gmSelect(d,k,reload){const os=gmObjs(d),o=os.find(x=>x.k===k)||os[0];gmSel=o.k;const q=s=>document.querySelector(s);
  if(q('#gm_title'))q('#gm_title').textContent=o.n;const u=gmUrl(o);if(q('#gmf')&&(reload||u!==gmLast)){gmLast=u;q('#gmf').src=u}
  if(q('#gminfo')){q('#gminfo').innerHTML=gmInfo(d,o,os);bindGmInfo(d)}
  const sg=os.map(x=>x.k).join('|');if(q('#gm_obj')&&sg!==gmSig&&document.activeElement!==q('#gm_obj')){gmSig=sg;q('#gm_obj').innerHTML=gmOptions(os,gmSel)}else if(q('#gm_obj'))q('#gm_obj').value=gmSel}
function gmRefresh(d){const os=gmObjs(d);gmTick++;
  if(gmFollow){const vs=os.filter(x=>x.veh);if(vs.length){const cur=vs.find(x=>x.k===gmSel)||vs[gmTick%vs.length];if(gmTick%2===0||cur.k!==gmSel){gmSelect(d,cur.k,true);return}}}
  gmSelect(d,gmSel,false)}
function bindGmInfo(d){const q=s=>document.querySelector(s);
  if(q('#gm_copy'))q('#gm_copy').onclick=()=>{const t=q('#gm_pair').textContent;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).catch(()=>{}).finally(()=>{q('#gm_copy').textContent='Copied: '+t;setTimeout(()=>{if(q('#gm_copy'))q('#gm_copy').textContent='Copy coordinates'},1800)})};
  document.querySelectorAll('[data-gm]').forEach(r=>r.onclick=()=>{gmFollow=false;const c=q('#gm_follow');if(c)c.checked=false;gmSelect(derive(),r.dataset.gm,true)})}
function bindGm(d){const q=s=>document.querySelector(s);gmSig='';
  q('#gm_obj').onchange=e=>{gmFollow=false;q('#gm_follow').checked=false;gmSelect(derive(),e.target.value,true)};
  q('#gm_follow').onchange=e=>{gmFollow=e.target.checked;if(gmFollow)gmRefresh(derive())};
  document.querySelectorAll('[data-gt]').forEach(b=>b.onclick=()=>{gmType=b.dataset.gt;document.querySelectorAll('[data-gt]').forEach(x=>{x.classList.toggle('dk',x.dataset.gt===gmType);x.classList.toggle('lt',x.dataset.gt!==gmType)});gmSelect(derive(),gmSel,true)});
  q('#gm_zi').onclick=()=>{gmZ=Math.min(19,gmZ+1);gmSelect(derive(),gmSel,true)};q('#gm_zo').onclick=()=>{gmZ=Math.max(5,gmZ-1);gmSelect(derive(),gmSel,true)};
  bindGmInfo(d)}
async function addScenePatch(){
  const d=derive(),n=Math.max(siteN,d.sites.length)+1;siteN=n;let px,py;const inside=Math.random()<.22;
  for(let k=0;k<40;k++){px=40+Math.random()*560;py=30+Math.random()*360;if(inLic(px,py)===inside&&riverDist(px,py)>40)break}
  const ha=+(0.8+Math.random()*7).toFixed(1),[la,lo]=sc2ll(px,py);satPass++;
  await L.submit('SITE_DETECTED',{id:'GS-'+String(n).padStart(3,'0'),lat:la,lon:lo,ha,near:'Ankobra basin',ndvi:+(-(0.18+Math.random()*.2)).toFixed(2),scene:true,px:Math.round(px),py:Math.round(py)},'SAT-01');
  satSel='GS-'+String(n).padStart(3,'0')}
V.live=async d=>`<div class="row" style="margin-bottom:6px"><div><h1 style="margin:0">Live tracker</h1><p class="sub" style="margin:0">Gold moving from mine to export, updated as each transaction is added to the chain.</p></div><div style="flex:0 0 auto;text-align:right"><span class="live" id="liveflag"><i></i>LIVE</span> <button class="btn dk" id="livetoggle" style="margin-left:10px">${liveOn?'Pause':'Resume'}</button></div></div><div id="livebody">${liveBody(d)}</div>`;
function liveBody(d){
  const lots=Object.values(d.lots),bars=Object.values(d.bars);
  const g=(a,f)=>fmt(a.filter(f).reduce((s,x)=>s+x.grams,0));
  const st=[['At mine gate',g(lots,l=>!l.flag&&!l.used),'bought, awaiting refinery'],['In refinery',g(bars,b=>b.status==='REGISTERED'),'bars tagged'],['In vault',g(bars,b=>b.status==='VAULT_IN'),'GoldBod vault'],['Export sealed',g(bars,b=>b.status==='EXPORT_SEALED'),'awaiting customs'],['Exported',g(bars,b=>b.status==='EXPORT_CLEARED'),'customs cleared'],['Quarantined',g(lots,l=>l.flag),'flagged lots']];
  const last=d.ev[d.ev.length-1];const lm=lastMine&&G.mines[lastMine];
  let map=mapSVG(d,{layers:{veh:1,cps:1,sites:1,icpt:1}});if(lm)map=map.replace('</svg>',`<circle class="ping" cx="${lm[0]}" cy="${lm[1]}" r="8" fill="none" stroke="#C00828" stroke-width="2"/></svg>`);
  return`<div class="pipe">${st.map(([t,n,s],i)=>`<div class="stage ${last&&((i===0&&last.type==='PURCHASE')||(i===1&&last.type==='BAR_REGISTERED')||(i===2&&last.type==='VAULT_IN')||(i===3&&last.type==='EXPORT_SEALED')||(i===4&&last.type==='EXPORT_CLEARED'))?'hot':''}" ${i===5?'style="border-color:#C00828"':''}><div class="n">${n} g</div><div class="l"><b>${t}</b><br>${s}</div></div>`).join('')}</div>
  <div class="grid g12"><div class="card"><h2>Map</h2>${map}</div><div class="card"><h2>Event stream</h2><div class="feed">${d.ev.slice(-14).reverse().map(e=>`<div><span class="pill ${e.type==='PURCHASE'&&e.payload.flag?'bad':'info'}">${e.type}${e.type==='PURCHASE'&&e.payload.flag?' · FLAGGED':''}</span> <b>${e.payload.lot||e.payload.bar||''}</b> ${e.payload.grams?e.payload.grams+' g':''}${e.payload.mine?' · '+e.payload.mine:''}<br><small>${new Date(e.ts).toLocaleTimeString('en-GB')} · ${e.actor} · block ${e.height} · <span class="hash">${e.txhash.slice(0,10)}</span></small></div>`).join('')}</div></div></div>`}
async function addIntercept(){
  const cps=Object.keys(CPS).filter(c=>c!=='Accra refinery'),cp=cps[Math.floor(Math.random()*cps.length)],n=derive().icpt.length+1;
  const rs=['No waybill on chain','Waybill signature invalid','Gold without tagged lot QR','Waybill weight does not match scale'];
  await L.submit('TRANSPORT_INTERCEPT',{id:'IC-'+String(n).padStart(3,'0'),vehicle:plate(),cp,grams:Math.round(150+Math.random()*750),reason:rs[Math.floor(Math.random()*rs.length)],lat:CPS[cp][0],lon:CPS[cp][1]},'TF-01');
}
async function simStep(){
  if(simBusy||!['live','dash','track','intel','sat','gmap'].includes(view)||!liveOn)return;simBusy=true;
  try{
    if(view==='sat'&&Math.random()<.65){await addScenePatch();backup=JSON.stringify(L.blocks);refreshLive();return}
    const d=derive(),bars=Object.values(d.bars),next={REGISTERED:'VAULT_IN',VAULT_IN:'EXPORT_SEALED',EXPORT_SEALED:'EXPORT_CLEARED'};
    const adv=bars.find(b=>b.mb.ok&&next[b.status]);
    const avail=Object.values(d.lots).filter(l=>!l.used&&!l.flag&&l.arrived);
    const toDispatch=Object.values(d.lots).find(l=>!l.flag&&!l.dispatch);
    const moving=Object.values(d.lots).find(l=>l.dispatch&&!l.arrived&&!l.flag);
    const r=Math.random();
    if(avail.length>=3&&r<.2){await mintBar(avail.slice(0,3).map(l=>l.lot),'REF-02')}
    else if(adv&&r<.38){const t=next[adv.status];await L.submit(t,{bar:adv.bar},t==='EXPORT_CLEARED'?'CUS-01':'GB-OPS')}
    else if(moving&&r<.66){const rt=moving.dispatch.route,k=moving.cp||0;
      if(k<rt.length-1){await L.submit('CHECKPOINT',{lot:moving.lot,cp:rt[k],idx:k,ok:true},'TF-01')}else{await L.submit('ARRIVE',{lot:moving.lot,at:'Accra refinery'},'REF-02')}}
    else if(toDispatch&&r<.8){await L.submit('DISPATCH',{lot:toDispatch.lot,vehicle:plate(),waybill:'WB-'+(7000+Math.floor(Math.random()*2999)),route:routeFor(toDispatch.mine),from:toDispatch.mine,to:'Accra refinery'},'TRK-01')}
    else if(r<.86){await addIntercept()}
    else if(r<.9){siteN=Math.max(siteN,d.sites.length)+1;const pool=[[6.0,-2.2],[5.5,-2.4],[7.0,-2.0],[6.4,-1.1],[10.2,-2.8],[5.2,-1.3],[6.6,-2.45],[9.5,-1.0]];const[b0,b1]=pool[Math.floor(Math.random()*pool.length)];
      await L.submit('SITE_DETECTED',{id:'GS-'+String(siteN).padStart(3,'0'),lat:+(b0+(Math.random()-.5)*.2).toFixed(3),lon:+(b1+(Math.random()-.5)*.2).toFixed(3),ha:Math.round(5+Math.random()*40),near:'River or farmland edge',ndvi:+(-(0.15+Math.random()*.25)).toFixed(2)},'SAT-01')}
    else{
      const bad=Math.random()<.14;const pool=bad?Object.keys(CONC).filter(m=>CONC[m].status!=='Authorised'):CMINES();
      const m=pool[Math.floor(Math.random()*pool.length)],[la,lo]=G.mineLL[m],cc=CONC[m],gr=Math.round(30+Math.random()*170),n=Object.keys(d.lots).length;
      const reasons=cc.status!=='Authorised'?['Concession '+cc.id+' is '+cc.status.toLowerCase()]:[];
      await L.submit('PURCHASE',{lot:'LOT-'+(1000+n),miner:MINERS[n%MINERS.length],mine:m,grams:gr,purity:+(88+Math.random()*7).toFixed(1),lat:+(la+(Math.random()-.5)*.03).toFixed(4),lon:+(lo+(Math.random()-.5)*.03).toFixed(4),price:Math.round(gr*(1040+Math.random()*30)),flag:reasons.length>0,reason:reasons.join('; '),conc:cc.id},n%2?'AGT-0231':'AGT-0417');lastMine=m;
    }
    backup=JSON.stringify(L.blocks);
    refreshLive();
  }finally{simBusy=false}
}
function refreshLive(){const d=derive();const q=s=>document.querySelector(s);
  if(view==='sat'&&q('#satside')){satD=d;q('#satside').innerHTML=satSide(d);bindSat()}
  if(view==='gmap'&&q('#gminfo'))gmRefresh(d);
  if(view==='live'&&q('#livebody'))q('#livebody').innerHTML=liveBody(d);
  if(view==='dash'&&q('#dashbody'))q('#dashbody').innerHTML=dashBody(d);
  if(view==='track'&&q('#trackbody'))q('#trackbody').innerHTML=trackBody(d);
  if(view==='intel'&&q('#intelbody')){q('#intelbody').innerHTML=intelBody(d);bindIntel()}
  chainStat()}
function simCtl(){if(simT){clearInterval(simT);simT=null}if(['live','dash','track','intel','sat','gmap'].includes(view)&&liveOn)simT=setInterval(simStep,3000)}

// ---------- events

function bindIntel(){const q=s=>document.querySelector(s);
  document.querySelectorAll('[data-site]').forEach(b=>b.onclick=async()=>{await L.submit('SITE_ACTION',{id:b.dataset.site,action:'TASK_FORCE_DISPATCHED'},'GB-OPS');backup=JSON.stringify(L.blocks);refreshLive()});
  document.querySelectorAll('[data-ic]').forEach(b=>b.onclick=async()=>{await L.submit('INTERCEPT_ACTION',{id:b.dataset.ic,action:'SEIZED'},'TF-01');backup=JSON.stringify(L.blocks);refreshLive()});
  if(q('#icsim'))q('#icsim').onclick=async()=>{await addIntercept();backup=JSON.stringify(L.blocks);refreshLive()}}
async function bind(){
  const q=s=>document.querySelector(s);
  if(q('#f_go'))q('#f_go').onclick=async()=>{
    const m=q('#f_mine').value;let[la,lo]=m==='__unreg'?[6.05,-2.05]:G.mineLL[m];const geo=q('#f_geo').checked;
    if(geo){la=6.47;lo=-2.34}
    la=+(la+(Math.random()-.5)*.01).toFixed(4);lo=+(lo+(Math.random()-.5)*.01).toFixed(4);
    const inRes=inPoly(la,lo,RESERVE);const cc=getC(m);const reasons=[];if(inRes)reasons.push('GPS inside protected forest reserve');if(m==='__unreg')reasons.push('Licence number not found in registry: illegal concession');else if(cc.status!=='Authorised')reasons.push('Concession '+cc.id+' is '+cc.status.toLowerCase());const flag=reasons.length>0;const g=+q('#f_g').value,pu=+q('#f_p').value,pr=+q('#f_pr').value;
    const lot='LOT-'+(1000+Object.keys(derive().lots).length);
    q('#f_go').disabled=true;
    const b=await L.submit('PURCHASE',{lot,miner:q('#f_miner').value,mine:m==='__unreg'?'Unregistered site':m,grams:g,purity:pu,lat:la,lon:lo,price:Math.round(g*pr),flag,reason:reasons.join('; '),conc:cc.id},'AGT-0417');
    backup=JSON.stringify(L.blocks);
    q('#f_res').innerHTML=`<div class="res ${flag?'bad':'ok'}"><b>${flag?'RECORDED AND FLAGGED':'RECORDED'}</b> ${lot}<br>GPS ${la}, ${lo}${flag?'<br>'+reasons.join('<br>')+'<br>Lot quarantined: it cannot enter a bar. Alert sent to command centre.':'<br>Concession '+cc.id+' authorised'}<br>Block ${b.height}<br><span class="hash">${b.hash.slice(0,24)}…</span></div>`;
    chainStat();q('#f_go').disabled=false;setTimeout(render,1800);};

  bindIntel();document.querySelectorAll('[data-tf]').forEach(b=>b.onclick=()=>{tab.tf=b.dataset.tf;render()});
  if(q('#livetoggle'))q('#livetoggle').onclick=()=>{liveOn=!liveOn;q('#livetoggle').textContent=liveOn?'Pause':'Resume';q('#liveflag').style.opacity=liveOn?1:.35;simCtl()};
  if(q('#f_mine')){const sc=()=>{const c=getC(q('#f_mine').value);q('#f_conc').innerHTML=`<div class="res ${c.status==='Authorised'?'ok':'bad'}" style="margin-top:8px"><b>${c.id}</b> ${c.name}<br>${c.holder}<br>${c.type}${c.expiry!=='-'?' · expires '+c.expiry:''}<br><span class="pill ${c.status==='Authorised'?'ok':c.status==='Suspended'?'warn':'bad'}">${c.status}</span></div>`};q('#f_mine').onchange=sc;sc()}
  if(q('#m_out')){const upd=()=>{const d=derive();const ids=[...document.querySelectorAll('.lotsel:checked')].map(x=>x.value);const inp=ids.reduce((s,i)=>s+d.lots[i].grams,0);
      const out=+q('#m_out').value;if(!ids.length){q('#m_prev').innerHTML='<small style="color:#777">Select lots to see the mass balance check.</small>';return}
      const m=mbCalc(inp,out);q('#m_prev').innerHTML=`<div class="res ${m.ok?'ok':'bad'}"><b>${m.ok?'MASS BALANCE PASS':'MASS BALANCE FAIL'}</b><br>Input ${m.input} g · refined ${m.output} g · loss ${m.lossPct}%<br><small>${m.note}. Allowed refined weight: ${(inp*MBMIN).toFixed(1)} to ${(inp*MBMAX).toFixed(1)} g</small></div>`};
    document.querySelectorAll('.lotsel').forEach(c=>c.onchange=()=>{const d=derive();const ids=[...document.querySelectorAll('.lotsel:checked')].map(x=>x.value);const inp=ids.reduce((s,i)=>s+d.lots[i].grams,0);q('#m_out').value=ids.length?(inp*.97).toFixed(1):'';upd()});
    q('#m_out').oninput=upd;upd();
    q('#mint_bad').onclick=()=>{const ids=[...document.querySelectorAll('.lotsel:checked')].map(x=>x.value);if(!ids.length){alert('Select at least one lot first');return}const d=derive();const inp=ids.reduce((s,i)=>s+d.lots[i].grams,0);q('#m_out').value=(inp*1.08).toFixed(1);upd()}}
  if(q('#mint'))q('#mint').onclick=async()=>{
    const ids=[...document.querySelectorAll('.lotsel:checked')].map(x=>x.value);if(!ids.length){alert('Select at least one lot');return}
    const ow=+q('#m_out').value;await mintBar(ids,'REF-02',false,ow>0?ow:undefined);backup=JSON.stringify(L.blocks);render()};
  document.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{await L.submit(b.dataset.act,{bar:b.dataset.bar},b.dataset.act==='EXPORT_CLEARED'?'CUS-01':'GB-OPS');backup=JSON.stringify(L.blocks);render()});
  document.querySelectorAll('[data-al]').forEach(b=>b.onclick=async()=>{await L.submit('ALERT_ACTION',{lot:b.dataset.al,action:b.dataset.ac},'GB-OPS');backup=JSON.stringify(L.blocks);render()});
  if(q('#v_bar'))q('#v_bar').onchange=e=>{tab.vbar=e.target.value;render()};
  if(q('#t_bar'))q('#t_bar').onchange=e=>{tab.tbar=e.target.value;render()};
  if(q('#v_go'))q('#v_go').onclick=async()=>{
    const d=derive(),b=d.bars[q('#v_bar').value],sc=q('#v_sc').value;
    const nonce=SK.hex(crypto.getRandomValues(new Uint8Array(32)));
    let key=window.TAGS&&window.TAGS[b.bar];let steps=[];
    if(!key){key=await SK.newKey();window.TAGS=window.TAGS||{};window.TAGS[b.bar]=key;b.tagPub=key.pub} // seed bar: tag created lazily, but check against chain pub below
    const chainPub=b.tagPub;
    let signer=key;if(sc==='clone')signer=await SK.newKey();
    const sig=await SK.sign(signer.priv,nonce);
    const okSig=await SK.verify(chainPub,nonce,sig);
    const measured=sc==='wt'?+(b.grams*.93).toFixed(1):b.grams;const okW=Math.abs(measured-b.grams)/b.grams<=.005;
    const okSt=['VAULT_IN','EXPORT_SEALED','EXPORT_CLEARED','REGISTERED'].includes(b.status);
    const okMB=b.mb.ok;const ok=okSig&&okW&&okSt&&okMB;
    q('#v_res').innerHTML=`<div class="res ${ok?'ok':'bad'}"><b>${ok?'GENUINE':'DO NOT ACCEPT'}</b><br>${b.bar} · ${b.grams} g Au ${b.purity}
    <div class="step ${okSig?'':'no'}"><i>${okSig?'✓':'✗'}</i>Tag signature ${okSig?'matches key on ledger':'does NOT match key on ledger'}</div>
    <div class="step ${okW?'':'no'}"><i>${okW?'✓':'✗'}</i>Weight ${measured} g vs recorded ${b.grams} g</div>
    <div class="step ${okSt?'':'no'}"><i>${okSt?'✓':'✗'}</i>Chain status ${b.status}</div>
    <div class="step ${okMB?'':'no'}"><i>${okMB?'✓':'✗'}</i>Refinery mass balance ${okMB?'passed ('+b.mb.input+' g in, '+b.mb.output+' g out)':'FAILED'}</div>
    <div class="mono" style="margin-top:6px">nonce ${nonce.slice(0,20)}…<br>sig ${sig.slice(0,20)}…</div></div>`;};
  ['r_price','r_t','r_s','r_k'].forEach(id=>{const el=q('#'+id);if(el)el.oninput=e=>{const m={r_price:'price',r_t:'t',r_s:'share',r_k:'take'};tab.p[m[id]]=+e.target.value;render()}});
  if(q('#tamper'))q('#tamper').onclick=async()=>{const b=L.blocks[2];if(b&&b.txs[0]){b.txs[0].payload.grams=(b.txs[0].payload.grams||0)+500;}render()};
  if(q('#restore'))q('#restore').onclick=()=>{L.blocks=JSON.parse(backup);render()};
  document.querySelectorAll('.block').forEach(el=>el.onclick=()=>{const b=L.blocks[+el.dataset.b];const t=b.txs[0];
    q('#bdetail').innerHTML=`<h2>Block ${b.height}</h2><div class="mono">hash ${b.hash}<br>prev ${b.prev}<br>merkle ${b.merkle}</div>${t?`<h2 style="margin-top:12px">Transaction ${t.type}</h2><div class="mono">actor ${t.actor} (${L.actors[t.actor].name})<br>txhash ${t.txhash}<br>sig ${t.sig.slice(0,64)}…<br>payload ${SK.canon(t.payload)}</div>`:'<p>Genesis block.</p>'}`});
  document.querySelectorAll('.mine').forEach(el=>el.onclick=()=>{const m=el.dataset.m;view='agent';render();setTimeout(()=>{const s=document.querySelector('#f_mine');if(s)s.value=m},0)});
}
async function render(){nav();simCtl();const d=derive();$('#view').innerHTML=await V[view](d);bind();if(view==='sat')satStart(d);if(view==='gmap')bindGm(d);chainStat()}
$('#reset').onclick=async()=>{tab={};view='ops';await seed();render()};
document.addEventListener('DOMContentLoaded',async()=>{await seed();render()});
if(document.readyState!=='loading')(async()=>{await seed();render()})();
})();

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
let L,backup=null,view='ops',tab={},liveOn=true,simT=null,simBusy=false,lastMine=null;
const NAV=[['ops','National command centre'],['live','Live tracker'],['agent','Buyer agent app'],['conc','Authorised concessions'],['bar','Gold bar tagging'],['mb','Mass balance'],['verify','Verify a bar'],['trace','Lot passport'],['alerts','Galamsey alerts'],['rev','Revenue model'],['chain','Blockchain explorer']];

function derive(){
  const ev=L.events(),lots={},bars={},alerts=[],exp=[];
  for(const e of ev){const p=e.payload;
    if(e.type==='PURCHASE'){lots[p.lot]={...p,actor:e.actor,ts:e.ts,h:e.height,used:false,flag:p.flag};if(p.flag)alerts.push({...p,actor:e.actor,ts:e.ts,h:e.height,status:'OPEN'})}
    if(e.type==='MB_CLEARED'&&bars[p.bar]){bars[p.bar].mb={...bars[p.bar].mb,ok:true,cleared:true};bars[p.bar].hist.push({t:e.type,ts:e.ts,h:e.height,actor:e.actor})}
    if(e.type==='BAR_REGISTERED'){bars[p.bar]={...p,status:'REGISTERED',ts:e.ts,hist:[{t:'BAR_REGISTERED',ts:e.ts,h:e.height,actor:e.actor}]};p.lots.forEach(l=>{if(lots[l])lots[l].used=true})}
    if(['VAULT_IN','ASSAYED','EXPORT_SEALED','EXPORT_CLEARED'].includes(e.type)&&bars[p.bar]){bars[p.bar].status=e.type;bars[p.bar].hist.push({t:e.type,ts:e.ts,h:e.height,actor:e.actor})}
    if(e.type==='ALERT_ACTION'){const a=alerts.find(x=>x.lot===p.lot);if(a)a.status=p.action}
  }
  return{lots,bars,alerts,ev};
}
async function seed(){
  L=new SK.Ledger();await L.init();
  const mines=Object.keys(G.mineLL);let n=1000,now=Date.now()-86400000*6;
  for(let i=0;i<9;i++){
    const m=mines[i%mines.length],[la,lo]=G.mineLL[m];const g=[84,120,45,210,66,150,95,38,172][i];
    const lat=+(la+(Math.random()-.5)*.03).toFixed(4),lon=+(lo+(Math.random()-.5)*.03).toFixed(4);
    await L.submit('PURCHASE',{lot:'LOT-'+(n+i),miner:MINERS[i%MINERS.length],mine:m,grams:g,purity:+(88+Math.random()*7).toFixed(1),lat,lon,price:Math.round(g*(95+Math.random()*3)),flag:false,conc:CONC[m].id},i%2?'AGT-0231':'AGT-0417',now+i*3600000);
  }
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
  const flagged=new Set(d.alerts.filter(a=>a.status==='OPEN').map(a=>a.mine));
  const reg=G.regions.map(r=>`<path d="${r.d}" fill="#f1ede6" stroke="#b9b2a6" stroke-width=".8"/>`).join('');
  const rp=RESERVE.map(([la,lo])=>prj(la,lo).join(',')).join(' ');
  const ms=Object.entries(G.mines).map(([n,[x,y]])=>{const cnt=Object.values(d.lots).filter(l=>l.mine===n).length;const f=flagged.has(n);return`<g class="mine" data-m="${n}"><circle cx="${x}" cy="${y}" r="${f?9:5+Math.min(cnt,6)}" fill="${f?'#C00828':'#C0A030'}" fill-opacity=".85" stroke="#fff" stroke-width="1.5"/><text x="${x+10}" y="${y+3}" font-size="9" fill="#333">${n}</text></g>`}).join('');
  const cs=Object.entries(G.cities).map(([n,[x,y]])=>`<rect x="${x-3}" y="${y-3}" width="6" height="6" fill="#101018"/><text x="${x+7}" y="${y+3}" font-size="9" font-weight="700">${n}</text>`).join('');
  return`<svg viewBox="0 0 ${G.W} ${G.H}" style="width:100%;max-height:560px">${reg}<polygon points="${rp}" fill="#287848" fill-opacity=".28" stroke="#287848" stroke-dasharray="4 3"/><text x="${prj(6.3,-2.5)[0]}" y="${prj(6.3,-2.5)[1]-70}" font-size="8" fill="#1d5c36">Protected forest reserve (illustrative)</text>${ms}${cs}</svg>`}
function bar3d(b,small){return`<div class="bar3d"><div class="tp"></div><div class="fr">GOLDBOD · ACCRA<small>${b.grams} g · Au ${b.purity}</small><span class="sn">${b.bar}</span><span class="tag">NFC·UHF<br>SECURE TAG</span></div></div>`}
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
  const mines=Object.keys(G.mineLL);
  return`<h1>Buyer agent app</h1><p class="sub">A licensed buyer records a purchase at the mine gate. The record is signed by the agent's key and added to the chain.</p>
  <div class="grid g2"><div class="phone"><div class="top"><small>Agent AGT-0417</small><br><b>New purchase</b></div><div class="body">
  <label>Miner (registered)</label><select id="f_miner">${MINERS.map(m=>`<option>${m}</option>`).join('')}</select>
  <label>Mine site</label><select id="f_mine">${mines.map(m=>`<option value="${m}">${m}${CONC[m].status!=='Authorised'?' ('+CONC[m].status.toLowerCase()+' concession)':''}</option>`).join('')}</select><div id="f_conc"></div>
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
  <div class="card"><h2>2 · Tagged bars</h2>${bars.length?bars.slice().reverse().map(b=>`<div style="margin-bottom:12px">${bar3d(b)}<div style="text-align:center"><span class="pill ${b.status==='REGISTERED'?'warn':'ok'}">${b.status}</span> <span class="pill ${b.mb.ok?'ok':'bad'}">${b.mb.ok?'Mass balance '+(100-b.mb.lossPct).toFixed(1)+'% yield':'MASS BALANCE FAILED'}</span> <small>${b.lots.length} source lots</small>${b.mb.ok?'':'<div class="tiny" style="color:#a00620">'+b.mb.note+'</div>'}</div><div style="text-align:center;margin-top:6px">${!b.mb.ok?`<button class="btn gn" data-act="MB_CLEARED" data-bar="${b.bar}">Release after investigation</button>`:''}${b.mb.ok&&b.status==='REGISTERED'?`<button class="btn dk" data-act="VAULT_IN" data-bar="${b.bar}">Vault in</button>`:''} ${b.status==='VAULT_IN'?`<button class="btn dk" data-act="EXPORT_SEALED" data-bar="${b.bar}">Seal for export</button>`:''} ${b.status==='EXPORT_SEALED'?`<button class="btn gn" data-act="EXPORT_CLEARED" data-bar="${b.bar}">Customs clear</button>`:''}</div></div>`).join(''):'<p>No bars yet.</p>'}</div></div>`};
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
V.live=async d=>`<div class="row" style="margin-bottom:6px"><div><h1 style="margin:0">Live tracker</h1><p class="sub" style="margin:0">Gold moving from mine to export, updated as each transaction is added to the chain.</p></div><div style="flex:0 0 auto;text-align:right"><span class="live" id="liveflag"><i></i>LIVE</span> <button class="btn dk" id="livetoggle" style="margin-left:10px">${liveOn?'Pause':'Resume'}</button></div></div><div id="livebody">${liveBody(d)}</div>`;
function liveBody(d){
  const lots=Object.values(d.lots),bars=Object.values(d.bars);
  const g=(a,f)=>fmt(a.filter(f).reduce((s,x)=>s+x.grams,0));
  const st=[['At mine gate',g(lots,l=>!l.flag&&!l.used),'bought, awaiting refinery'],['In refinery',g(bars,b=>b.status==='REGISTERED'),'bars tagged'],['In vault',g(bars,b=>b.status==='VAULT_IN'),'GoldBod vault'],['Export sealed',g(bars,b=>b.status==='EXPORT_SEALED'),'awaiting customs'],['Exported',g(bars,b=>b.status==='EXPORT_CLEARED'),'customs cleared'],['Quarantined',g(lots,l=>l.flag),'flagged lots']];
  const last=d.ev[d.ev.length-1];const lm=lastMine&&G.mines[lastMine];
  let map=mapSVG(d);if(lm)map=map.replace('</svg>',`<circle class="ping" cx="${lm[0]}" cy="${lm[1]}" r="8" fill="none" stroke="#C00828" stroke-width="2"/></svg>`);
  return`<div class="pipe">${st.map(([t,n,s],i)=>`<div class="stage ${last&&((i===0&&last.type==='PURCHASE')||(i===1&&last.type==='BAR_REGISTERED')||(i===2&&last.type==='VAULT_IN')||(i===3&&last.type==='EXPORT_SEALED')||(i===4&&last.type==='EXPORT_CLEARED'))?'hot':''}" ${i===5?'style="border-color:#C00828"':''}><div class="n">${n} g</div><div class="l"><b>${t}</b><br>${s}</div></div>`).join('')}</div>
  <div class="grid g12"><div class="card"><h2>Map</h2>${map}</div><div class="card"><h2>Event stream</h2><div class="feed">${d.ev.slice(-14).reverse().map(e=>`<div><span class="pill ${e.type==='PURCHASE'&&e.payload.flag?'bad':'info'}">${e.type}${e.type==='PURCHASE'&&e.payload.flag?' · FLAGGED':''}</span> <b>${e.payload.lot||e.payload.bar||''}</b> ${e.payload.grams?e.payload.grams+' g':''}${e.payload.mine?' · '+e.payload.mine:''}<br><small>${new Date(e.ts).toLocaleTimeString('en-GB')} · ${e.actor} · block ${e.height} · <span class="hash">${e.txhash.slice(0,10)}</span></small></div>`).join('')}</div></div></div>`}
async function simStep(){
  if(simBusy||view!=='live'||!liveOn)return;simBusy=true;
  try{
    const d=derive(),bars=Object.values(d.bars),next={REGISTERED:'VAULT_IN',VAULT_IN:'EXPORT_SEALED',EXPORT_SEALED:'EXPORT_CLEARED'};
    const adv=bars.find(b=>b.mb.ok&&next[b.status]);const avail=Object.values(d.lots).filter(l=>!l.used&&!l.flag);const r=Math.random();
    if(avail.length>=3&&r<.3){await mintBar(avail.slice(0,3).map(l=>l.lot),'REF-02')}
    else if(adv&&r<.65){const t=next[adv.status];await L.submit(t,{bar:adv.bar},t==='EXPORT_CLEARED'?'CUS-01':'GB-OPS')}
    else{
      const bad=Math.random()<.12;const pool=bad?Object.keys(CONC).filter(m=>CONC[m].status!=='Authorised'):CMINES();
      const m=pool[Math.floor(Math.random()*pool.length)],[la,lo]=G.mineLL[m],cc=CONC[m],gr=Math.round(30+Math.random()*170),n=Object.keys(d.lots).length;
      const reasons=cc.status!=='Authorised'?['Concession '+cc.id+' is '+cc.status.toLowerCase()]:[];
      await L.submit('PURCHASE',{lot:'LOT-'+(1000+n),miner:MINERS[n%MINERS.length],mine:m,grams:gr,purity:+(88+Math.random()*7).toFixed(1),lat:+(la+(Math.random()-.5)*.03).toFixed(4),lon:+(lo+(Math.random()-.5)*.03).toFixed(4),price:Math.round(gr*(1040+Math.random()*30)),flag:reasons.length>0,reason:reasons.join('; '),conc:cc.id},n%2?'AGT-0231':'AGT-0417');lastMine=m;
    }
    backup=JSON.stringify(L.blocks);
    if(view==='live'){const lb=document.querySelector('#livebody');if(lb)lb.innerHTML=liveBody(derive());chainStat()}
  }finally{simBusy=false}
}
function simCtl(){if(simT){clearInterval(simT);simT=null}if(view==='live'&&liveOn)simT=setInterval(simStep,3200)}

// ---------- events
async function bind(){
  const q=s=>document.querySelector(s);
  if(q('#f_go'))q('#f_go').onclick=async()=>{
    const m=q('#f_mine').value;let[la,lo]=G.mineLL[m];const geo=q('#f_geo').checked;
    if(geo){la=6.47;lo=-2.34}
    la=+(la+(Math.random()-.5)*.01).toFixed(4);lo=+(lo+(Math.random()-.5)*.01).toFixed(4);
    const inRes=inPoly(la,lo,RESERVE);const cc=CONC[m];const reasons=[];if(inRes)reasons.push('GPS inside protected forest reserve');if(cc.status!=='Authorised')reasons.push('Concession '+cc.id+' is '+cc.status.toLowerCase());const flag=reasons.length>0;const g=+q('#f_g').value,pu=+q('#f_p').value,pr=+q('#f_pr').value;
    const lot='LOT-'+(1000+Object.keys(derive().lots).length);
    q('#f_go').disabled=true;
    const b=await L.submit('PURCHASE',{lot,miner:q('#f_miner').value,mine:m,grams:g,purity:pu,lat:la,lon:lo,price:Math.round(g*pr),flag,reason:reasons.join('; '),conc:cc.id},'AGT-0417');
    backup=JSON.stringify(L.blocks);
    q('#f_res').innerHTML=`<div class="res ${flag?'bad':'ok'}"><b>${flag?'RECORDED AND FLAGGED':'RECORDED'}</b> ${lot}<br>GPS ${la}, ${lo}${flag?'<br>'+reasons.join('<br>')+'<br>Lot quarantined: it cannot enter a bar. Alert sent to command centre.':'<br>Concession '+cc.id+' authorised'}<br>Block ${b.height}<br><span class="hash">${b.hash.slice(0,24)}…</span></div>`;
    chainStat();q('#f_go').disabled=false;setTimeout(render,1800);};

  if(q('#livetoggle'))q('#livetoggle').onclick=()=>{liveOn=!liveOn;q('#livetoggle').textContent=liveOn?'Pause':'Resume';q('#liveflag').style.opacity=liveOn?1:.35;simCtl()};
  if(q('#f_mine')){const sc=()=>{const c=CONC[q('#f_mine').value];q('#f_conc').innerHTML=`<div class="res ${c.status==='Authorised'?'ok':'bad'}" style="margin-top:8px"><b>${c.id}</b> ${c.name}<br>${c.holder}<br>${c.type} · expires ${c.expiry}<br><span class="pill ${c.status==='Authorised'?'ok':c.status==='Suspended'?'warn':'bad'}">${c.status}</span></div>`};q('#f_mine').onchange=sc;sc()}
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
async function render(){nav();simCtl();const d=derive();$('#view').innerHTML=await V[view](d);bind();chainStat()}
$('#reset').onclick=async()=>{tab={};view='ops';await seed();render()};
document.addEventListener('DOMContentLoaded',async()=>{await seed();render()});
if(document.readyState!=='loading')(async()=>{await seed();render()})();
})();

(function(){
const G=window.GHANA,$=s=>document.querySelector(s);
const K=Math.cos(7.8*Math.PI/180);
const prj=(la,lo)=>[(lo+3.4)*K*100,(11.3-la)*100];
const RESERVE=[[6.62,-2.52],[6.62,-2.22],[6.36,-2.18],[6.30,-2.46]]; // invented "protected forest reserve" polygon (lat,lon)
function inPoly(la,lo,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[yi,xi]=poly[i],[yj,xj]=poly[j];if(((yi>la)!==(yj>la))&&(lo<(xj-xi)*(la-yi)/(yj-yi)+xi))c=!c}return c}
const fmt=n=>n.toLocaleString('en-GB',{maximumFractionDigits:1});
const sh=h=>h.slice(0,8)+'…'+h.slice(-6);
const MINERS=['Kwame Asante','Ama Serwaa','Yaw Boakye','Abena Owusu','Kofi Darko','Esi Mensimah','Issah Alhassan','Adjoa Nkrumah'];
let L,backup=null,view='ops',tab={};
const NAV=[['ops','National command centre'],['agent','Buyer agent app'],['bar','Gold bar tagging'],['verify','Verify a bar'],['trace','Lot passport'],['alerts','Galamsey alerts'],['rev','Revenue model'],['chain','Blockchain explorer']];

function derive(){
  const ev=L.events(),lots={},bars={},alerts=[],exp=[];
  for(const e of ev){const p=e.payload;
    if(e.type==='PURCHASE'){lots[p.lot]={...p,actor:e.actor,ts:e.ts,h:e.height,used:false,flag:p.flag};if(p.flag)alerts.push({...p,ts:e.ts,h:e.height,status:'OPEN'})}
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
    await L.submit('PURCHASE',{lot:'LOT-'+(n+i),miner:MINERS[i%MINERS.length],mine:m,grams:g,purity:+(88+Math.random()*7).toFixed(1),lat,lon,price:Math.round(g*(95+Math.random()*3)),flag:false},i%2?'AGT-0231':'AGT-0417',now+i*3600000);
  }
  const d=derive();const ids=Object.keys(d.lots).slice(0,3);
  await mintBar(ids,'REF-02',true);
  const b=Object.keys(derive().bars)[0];
  await L.submit('VAULT_IN',{bar:b},'GB-OPS');
  backup=JSON.stringify(L.blocks);
}
async function mintBar(lotIds,actor,quiet){
  const d=derive(),sel=lotIds.map(i=>d.lots[i]);
  const total=sel.reduce((s,l)=>s+l.grams,0);
  const serial='GH-'+String(Object.keys(d.bars).length+1).padStart(5,'0')+'-'+new Date().getFullYear();
  const tag=await SK.newKey();
  const bar={bar:serial,grams:Math.round(total*.97*10)/10,purity:99.95,lots:lotIds,tagPub:tag.pub,hallmark:'GoldBod / Accra Refinery'};
  await L.submit('BAR_REGISTERED',bar,actor);
  window.TAGS=window.TAGS||{};window.TAGS[serial]=tag;
  return serial;
}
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
  return`<h1>National command centre</h1><p class="sub">Live view of every transaction recorded on the SikaTrace ledger (demo data).</p>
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
  <label>Mine site</label><select id="f_mine">${mines.map(m=>`<option>${m}</option>`).join('')}</select>
  <label>Weight (g)</label><input id="f_g" type="number" value="80" min="1">
  <label>Purity (XRF %)</label><input id="f_p" type="number" value="92.5" step=".1">
  <label>Price per gram (GH₵)</label><input id="f_pr" type="number" value="1050">
  <label style="text-transform:none;display:flex;gap:8px;align-items:center"><input type="checkbox" id="f_geo" style="width:auto"> Simulate GPS inside the protected forest reserve</label>
  <div style="margin-top:14px"><button class="btn" id="f_go" style="width:100%">Sign and record purchase</button></div><div id="f_res"></div></div></div>
  <div class="card"><h2>What the system checks</h2>
  <div class="step"><i>1</i>Agent licence and key are known to the registry</div><div class="step"><i>2</i>Miner is registered with the Minerals Commission registry</div>
  <div class="step"><i>3</i>GPS point is tested against reserve polygons (ray-casting)</div><div class="step"><i>4</i>Transaction is hashed (SHA-256) and signed (ECDSA P-256)</div><div class="step"><i>5</i>Block is sealed with a Merkle root and linked to the previous block</div>
  <h2 style="margin-top:16px">Recent lots</h2><table><tr><th>Lot</th><th>Miner</th><th>g</th><th>Status</th></tr>${Object.values(d.lots).slice(-6).reverse().map(l=>`<tr><td>${l.lot}</td><td>${l.miner}</td><td>${l.grams}</td><td>${l.flag?'<span class="pill bad">FLAGGED</span>':l.used?'<span class="pill info">In bar</span>':'<span class="pill ok">Available</span>'}</td></tr>`).join('')}</table></div></div>`};
V.bar=async d=>{
  const avail=Object.values(d.lots).filter(l=>!l.used&&!l.flag);
  const bars=Object.values(d.bars);
  return`<h1>Gold bar tagging</h1><p class="sub">At the refinery, lots are combined into a bar. The bar gets an engraved serial, a hallmark and a secure NFC/UHF tag whose public key is written to the chain.</p>
  <div class="grid g2"><div class="card"><h2>1 · Select source lots</h2>${avail.length?`<table><tr><th></th><th>Lot</th><th>Mine</th><th>g</th></tr>${avail.map(l=>`<tr><td><input type="checkbox" class="lotsel" value="${l.lot}" style="width:auto"></td><td>${l.lot}</td><td>${l.mine}</td><td>${l.grams}</td></tr>`).join('')}</table><div style="margin-top:12px"><button class="btn" id="mint">Refine, engrave and tag bar</button></div><div class="tiny" style="color:#777;margin-top:6px">Mass balance: bar weight cannot exceed 97% of the input (refining loss allowance).</div>`:'<p>No unassigned lots. Record purchases in the Buyer agent app first.</p>'}</div>
  <div class="card"><h2>2 · Tagged bars</h2>${bars.length?bars.slice().reverse().map(b=>`<div style="margin-bottom:12px">${bar3d(b)}<div style="text-align:center"><span class="pill ${b.status==='REGISTERED'?'warn':'ok'}">${b.status}</span> <small>${b.lots.length} source lots</small></div><div style="text-align:center;margin-top:6px">${['REGISTERED'].includes(b.status)?`<button class="btn dk" data-act="VAULT_IN" data-bar="${b.bar}">Vault in</button>`:''} ${b.status==='VAULT_IN'?`<button class="btn dk" data-act="EXPORT_SEALED" data-bar="${b.bar}">Seal for export</button>`:''} ${b.status==='EXPORT_SEALED'?`<button class="btn gn" data-act="EXPORT_CLEARED" data-bar="${b.bar}">Customs clear</button>`:''}</div></div>`).join(''):'<p>No bars yet.</p>'}</div></div>`};
V.verify=async d=>{
  const bars=Object.values(d.bars);const sel=tab.vbar||(bars[0]&&bars[0].bar);
  return`<h1>Verify a bar</h1><p class="sub">A buyer, banker or customs officer scans the tag. The tag proves it holds the private key registered on the chain by signing a fresh random challenge.</p>
  <div class="grid g2"><div class="phone"><div class="top"><small>SikaTrace verify</small><br><b>Scan bar</b></div><div class="body">
  <label>Bar</label><select id="v_bar">${bars.map(b=>`<option ${b.bar===sel?'selected':''}>${b.bar}</option>`).join('')}</select>
  <label>Scenario</label><select id="v_sc"><option value="ok">Genuine tag</option><option value="clone">Cloned tag (copied serial, different key)</option><option value="wt">Genuine tag, but bar weighs less than recorded</option></select>
  <div style="margin-top:14px"><button class="btn" id="v_go" style="width:100%">Scan and verify</button></div><div id="v_res"></div></div></div>
  <div class="card"><h2>Challenge–response protocol</h2><div class="step"><i>1</i>Verifier creates a random 32-byte nonce</div><div class="step"><i>2</i>Tag signs the nonce with its private key (never leaves the chip)</div><div class="step"><i>3</i>Verifier looks up the tag public key on the ledger</div><div class="step"><i>4</i>Signature checked, weight compared, chain status read</div><div id="v_bar3d" style="margin-top:14px">${bars.length?bar3d(bars.find(b=>b.bar===sel)||bars[0]):''}</div></div></div>`};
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
  <div class="grid g2"><div class="card"><h2>Alert queue</h2>${d.alerts.length?`<table><tr><th>Lot</th><th>Mine</th><th>Agent</th><th>Status</th><th></th></tr>${d.alerts.map(a=>`<tr><td>${a.lot}</td><td>${a.mine}</td><td>${a.actor||'-'}</td><td><span class="pill ${a.status==='OPEN'?'bad':'ok'}">${a.status}</span></td><td>${a.status==='OPEN'?`<button class="btn dk" data-al="${a.lot}" data-ac="SUSPENDED_AGENT">Suspend</button> <button class="btn gn" data-al="${a.lot}" data-ac="DISPATCHED_PATROL">Patrol</button>`:''}</td></tr>`).join('')}</table>`:'<p>No alerts. Record a purchase with the "inside forest reserve" box ticked in the Buyer agent app.</p>'}</div>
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

// ---------- events
async function bind(){
  const q=s=>document.querySelector(s);
  if(q('#f_go'))q('#f_go').onclick=async()=>{
    const m=q('#f_mine').value;let[la,lo]=G.mineLL[m];const geo=q('#f_geo').checked;
    if(geo){la=6.47;lo=-2.34}
    la=+(la+(Math.random()-.5)*.01).toFixed(4);lo=+(lo+(Math.random()-.5)*.01).toFixed(4);
    const flag=inPoly(la,lo,RESERVE);const g=+q('#f_g').value,pu=+q('#f_p').value,pr=+q('#f_pr').value;
    const lot='LOT-'+(1000+Object.keys(derive().lots).length);
    q('#f_go').disabled=true;
    const b=await L.submit('PURCHASE',{lot,miner:q('#f_miner').value,mine:m,grams:g,purity:pu,lat:la,lon:lo,price:Math.round(g*pr),flag},'AGT-0417');
    backup=JSON.stringify(L.blocks);
    q('#f_res').innerHTML=`<div class="res ${flag?'bad':'ok'}"><b>${flag?'RECORDED AND FLAGGED':'RECORDED'}</b> ${lot}<br>GPS ${la}, ${lo}${flag?'<br>Inside protected reserve: alert sent to command centre.':''}<br>Block ${b.height}<br><span class="hash">${b.hash.slice(0,24)}…</span></div>`;
    chainStat();q('#f_go').disabled=false;setTimeout(render,1800);};
  if(q('#mint'))q('#mint').onclick=async()=>{
    const ids=[...document.querySelectorAll('.lotsel:checked')].map(x=>x.value);if(!ids.length){alert('Select at least one lot');return}
    await mintBar(ids,'REF-02');backup=JSON.stringify(L.blocks);render()};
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
    const ok=okSig&&okW&&okSt;
    q('#v_res').innerHTML=`<div class="res ${ok?'ok':'bad'}"><b>${ok?'GENUINE':'DO NOT ACCEPT'}</b><br>${b.bar} · ${b.grams} g Au ${b.purity}
    <div class="step ${okSig?'':'no'}"><i>${okSig?'✓':'✗'}</i>Tag signature ${okSig?'matches key on ledger':'does NOT match key on ledger'}</div>
    <div class="step ${okW?'':'no'}"><i>${okW?'✓':'✗'}</i>Weight ${measured} g vs recorded ${b.grams} g</div>
    <div class="step ${okSt?'':'no'}"><i>${okSt?'✓':'✗'}</i>Chain status ${b.status}</div>
    <div class="mono" style="margin-top:6px">nonce ${nonce.slice(0,20)}…<br>sig ${sig.slice(0,20)}…</div></div>`;};
  ['r_price','r_t','r_s','r_k'].forEach(id=>{const el=q('#'+id);if(el)el.oninput=e=>{const m={r_price:'price',r_t:'t',r_s:'share',r_k:'take'};tab.p[m[id]]=+e.target.value;render()}});
  if(q('#tamper'))q('#tamper').onclick=async()=>{const b=L.blocks[2];if(b&&b.txs[0]){b.txs[0].payload.grams=(b.txs[0].payload.grams||0)+500;}render()};
  if(q('#restore'))q('#restore').onclick=()=>{L.blocks=JSON.parse(backup);render()};
  document.querySelectorAll('.block').forEach(el=>el.onclick=()=>{const b=L.blocks[+el.dataset.b];const t=b.txs[0];
    q('#bdetail').innerHTML=`<h2>Block ${b.height}</h2><div class="mono">hash ${b.hash}<br>prev ${b.prev}<br>merkle ${b.merkle}</div>${t?`<h2 style="margin-top:12px">Transaction ${t.type}</h2><div class="mono">actor ${t.actor} (${L.actors[t.actor].name})<br>txhash ${t.txhash}<br>sig ${t.sig.slice(0,64)}…<br>payload ${SK.canon(t.payload)}</div>`:'<p>Genesis block.</p>'}`});
  document.querySelectorAll('.mine').forEach(el=>el.onclick=()=>{const m=el.dataset.m;view='agent';render();setTimeout(()=>{const s=document.querySelector('#f_mine');if(s)s.value=m},0)});
}
async function render(){nav();const d=derive();$('#view').innerHTML=await V[view](d);bind();chainStat()}
$('#reset').onclick=async()=>{tab={};view='ops';await seed();render()};
document.addEventListener('DOMContentLoaded',async()=>{await seed();render()});
if(document.readyState!=='loading')(async()=>{await seed();render()})();
})();

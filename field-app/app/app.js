/* SikaTrace Field App · combined buyer, verifier and inspector app (demonstration build)
   All data is invented. Records are signed and hash-chained on the device; "Sync" talks to a simulated server. */
(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const unhex=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const canon=o=>JSON.stringify(o,Object.keys(o).sort());
const fmt=n=>(+n).toLocaleString('en-GB',{maximumFractionDigits:1});
const D=t=>new Date(t).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const OZ=31.1035,PM=3628.45,FX=11,PM_DATE='18 Dec 2026';
const VERIFY_BASE='https://qmacsghana-hash.github.io/sikatrace-ghana-demo/index.html';
const barURL=c=>VERIFY_BASE+'#verify='+c;
const {conc:CONC,lic:LIC}=window.SKD;const LICMAP=Object.fromEntries(LIC.map(l=>[l.no,l]));
const RESERVE=[[6.62,-2.52],[6.62,-2.22],[6.36,-2.18],[6.30,-2.46]];
const REG_AGG={'Western':'GB-AGG-0001','Western North':'GB-AGG-0001','Ashanti':'GB-AGG-0002','Eastern':'GB-SFA-0001','Central':'GB-SFA-0001','Upper East':'GB-AGG-0003','Upper West':'GB-AGG-0003'};

/* ---------- QR and Code 128 ---------- */
function qrSVG(text,px){const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let r='';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))r+=`<rect x="${j+4}" y="${i+4}" width="1.02" height="1.02"/>`;return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n+8} ${n+8}" width="${px}" height="${px}" shape-rendering="crispEdges" style="display:block"><rect width="100%" height="100%" fill="#fff"/><g fill="#101010">${r}</g></svg>`}
function c128bits(t){const codes=[104];let s=104;for(let i=0;i<t.length;i++){const v=t.charCodeAt(i)-32;codes.push(v);s+=v*(i+1)}codes.push(s%103);return codes.map(c=>C128[c]).join('')+'1100011101011'}
function code128SVG(t,w,h){const b=c128bits(t),q=10,n=b.length+2*q;let r='',i=0;while(i<b.length){if(b[i]==='1'){let j=i;while(j<b.length&&b[j]==='1')j++;r+=`<rect x="${q+i}" y="0" width="${j-i}" height="${h}"/>`;i=j}else i++}return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" style="display:block;max-width:100%"><rect width="100%" height="100%" fill="#fff"/><g fill="#101010">${r}</g></svg>`}
const CK='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function newCode(prefix,used){for(let t=0;t<50;t++){const a=new Uint8Array(8);crypto.getRandomValues(a);const b=[...a].map(x=>CK[x%32]).join('');let s=0;for(const ch of b)s=(s*31+CK.indexOf(ch))%32;const c=prefix+'-'+b.slice(0,4)+'-'+b.slice(4)+'-'+CK[s];if(!used.has(c))return c}throw Error('no unique code')}
function labelSVG(code,title,sub){const qr=qrSVG(barURL(code),200).replace('<svg ','<svg x="20" y="56" ');return`<svg xmlns="http://www.w3.org/2000/svg" width="560" height="300" viewBox="0 0 560 300"><rect width="560" height="300" fill="#fff" stroke="#222" stroke-width="2"/><text x="20" y="30" font-family="Arial" font-weight="700" font-size="18">${esc(title)}</text><text x="20" y="47" font-family="Arial" font-size="11" fill="#555">${esc(sub)}</text>${qr}<g transform="translate(240 74)">${code128SVG(code,300,90)}</g><text x="390" y="196" font-family="monospace" font-size="15" text-anchor="middle" font-weight="700">${code}</text><text x="240" y="242" font-family="Arial" font-size="11" fill="#555">Scan the QR code or the bar code to verify.</text><text x="240" y="260" font-family="Arial" font-size="11" fill="#555">${new Date().toISOString().slice(0,10)} · Demonstration label</text></svg>`}
function labelPNG(code,title,sub,name){const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=1120;c.height=600;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1120,600);x.drawImage(img,0,0,1120,600);const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download=name+'.png';a.click()};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(labelSVG(code,title,sub))}

/* ---------- storage and device key ---------- */
const KEY='skt.field.v1';
let S;
function load(){try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!S)S={user:null,recs:[],codes:[],lots:{},server:[],offline:false,seq:0};
  S.recs=S.recs||[];S.codes=S.codes||[];S.lots=S.lots||{};S.server=S.server||[]}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Storage is full. Sync and clear old records.',1)}}
let DEV=null;
async function devKey(){if(DEV)return DEV;let j=localStorage.getItem('skt.devkey');
  if(j){const o=JSON.parse(j);DEV={priv:await crypto.subtle.importKey('jwk',o.priv,{name:'ECDSA',namedCurve:'P-256'},false,['sign']),pub:o.pubHex}}
  else{const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);const priv=await crypto.subtle.exportKey('jwk',k.privateKey),pub=hex(await crypto.subtle.exportKey('raw',k.publicKey));localStorage.setItem('skt.devkey',JSON.stringify({priv,pubHex:pub}));DEV={priv:await crypto.subtle.importKey('jwk',priv,{name:'ECDSA',namedCurve:'P-256'},false,['sign']),pub}}
  return DEV}
const importPub=async h=>crypto.subtle.importKey('raw',unhex(h),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
const sigOk=async(pub,msg,sig)=>{try{return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},await importPub(pub),unhex(sig),enc.encode(msg))}catch(e){return false}};
async function addRec(type,payload){const k=await devKey();const prev=S.recs.length?S.recs[S.recs.length-1].hash:'0'.repeat(64);
  const r={id:'R'+String(++S.seq).padStart(4,'0'),type,payload,ts:Date.now(),user:S.user.id,role:S.user.role,prev,synced:false};
  r.hash=await sha(canon({type:r.type,payload:JSON.stringify(payload),ts:r.ts,prev,user:r.user}));
  r.sig=hex(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k.priv,enc.encode(r.hash)));r.pub=k.pub;
  S.recs.push(r);save();if(online())setTimeout(sync,600);return r}
async function verifyLocal(){let prev='0'.repeat(64),bad=[];for(const r of S.recs){const h=await sha(canon({type:r.type,payload:JSON.stringify(r.payload),ts:r.ts,prev:r.prev,user:r.user}));if(r.prev!==prev||h!==r.hash)bad.push(r.id);else if(!await sigOk(r.pub,r.hash,r.sig))bad.push(r.id);prev=r.hash}return bad}

/* ---------- registry (seed, all invented) ---------- */
const TAGS={};
async function tagKeys(){let j=localStorage.getItem('skt.tags');if(j){const o=JSON.parse(j);for(const c in o){TAGS[c]={pub:o[c].pub,priv:await crypto.subtle.importKey('jwk',o[c].priv,{name:'ECDSA',namedCurve:'P-256'},false,['sign'])};if(o[c].clonePriv)TAGS[c].clone=await crypto.subtle.importKey('jwk',o[c].clonePriv,{name:'ECDSA',namedCurve:'P-256'},false,['sign'])}return}
  const o={};for(const c of BARS_SEED.map(b=>b.code)){const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);o[c]={priv:await crypto.subtle.exportKey('jwk',k.privateKey),pub:hex(await crypto.subtle.exportKey('raw',k.publicKey))}}
  // a cloned tag carries a different key from the one registered on the chain
  const k2=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);o['GH-00004-2026'].clonePriv=await crypto.subtle.exportKey('jwk',k2.privateKey);
  localStorage.setItem('skt.tags',JSON.stringify(o));return tagKeys()}
const BARS_SEED=[
 {code:'GH-00001-2026',grams:241.5,purity:99.95,status:'VAULT_IN',refiner:'GB-REF-0002',exporter:'',lots:3,date:'2026-12-18',yield:97.0,note:''},
 {code:'GH-00002-2026',grams:498.2,purity:99.96,status:'EXPORT_SEALED',refiner:'GB-REF-0002',exporter:'GB-EXP-0001',lots:5,date:'2026-12-14',yield:97.4,note:''},
 {code:'GH-00003-2026',grams:612.0,purity:99.94,status:'REGISTERED',refiner:'GB-REF-0002',exporter:'',lots:6,date:'2026-12-20',yield:93.1,note:'Mass balance failed: refined weight 93.1% of input. Held for investigation.'},
 {code:'GH-00004-2026',grams:310.8,purity:99.95,status:'VAULT_IN',refiner:'GB-REF-0002',exporter:'',lots:4,date:'2026-12-19',yield:97.2,note:''}];
const LOTS_SEED={'LOT-1003':{mine:'Bibiani',grams:210,fine:94,status:'At refinery',buyer:'GB-BT1-0231',agg:'GB-AGG-0001'},'LOT-1004':{mine:'Konongo',grams:66,fine:90.1,status:'In transit',buyer:'GB-BT2-0418',agg:'GB-AGG-0002'},'LOT-1005':{mine:'Dunkwa',grams:150,fine:86.8,status:'At mine gate',buyer:'GB-BT2-0420',agg:'GB-SFA-0001'},'LOT-1007':{mine:'Wassa Akropong',grams:38,fine:91.7,status:'Blocked',buyer:'GB-BT2-0419',agg:'GB-SFA-0001'}};
const WAYBILLS={'WB-26-0711':{lot:'LOT-1004',veh:'GR 4410-26',ok:true},'WB-26-0712':{lot:'LOT-1005',veh:'AS 2086-25',ok:true},'WB-26-0713':{lot:'LOT-1003',veh:'GN 8801-26',ok:false,why:'Waybill signature invalid'}};
const lotsAll=()=>({...LOTS_SEED,...S.lots});
const barsAll=()=>BARS_SEED;

/* ---------- ui helpers ---------- */
let toastT;function toast(m,bad){const t=$('#toast');t.textContent=m;t.className='show'+(bad?' bad':'');clearTimeout(toastT);toastT=setTimeout(()=>t.className='',3200)}
const online=()=>navigator.onLine&&!S.offline;
const pill=(t,c)=>`<span class="pill ${c}">${esc(t)}</span>`;
const licOk=n=>LICMAP[n]&&LICMAP[n].status==='Active';
const lcls=s=>s==='Active'||s==='Authorised'?'ok':s==='Suspended'?'warn':'bad';
function haversine(a,b,c,d){const R=6371,r=x=>x*Math.PI/180,dl=r(c-a),dn=r(d-b);const h=Math.sin(dl/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function inPoly(la,lo,P){let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[yi,xi]=P[i],[yj,xj]=P[j];if(((yi>la)!==(yj>la))&&(lo<(xj-xi)*(la-yi)/(yj-yi)+xi))ins=!ins}return ins}
const ROLES={buyer:{t:'Buyer agent',d:'Check licences, buy gold at the mine gate, issue a lot label, dispatch to the aggregator.',ic:'⚖'},verifier:{t:'Verifier',d:'Scan any bar or lot with the camera and see at once whether it is genuine.',ic:'✔'},inspector:{t:'Inspector',d:'Check vehicles and waybills at checkpoints and report illegal mining sites with GPS and photo.',ic:'⛨'},command:{t:'Command centre',d:'GoldBod desk: receive alerts, message and call field staff.',ic:'⚑'}};
const TABS={command:[['chat','Messages','✉'],['more','More','☰']],buyer:[['home','Home','⌂'],['buy','Buy gold','＋'],['lots','My lots','▤'],['scan','Scan','◎'],['chat','Messages','✉'],['more','More','☰']],verifier:[['home','Home','⌂'],['scan','Scan','◎'],['hist','History','↺'],['chat','Messages','✉'],['more','More','☰']],inspector:[['home','Home','⌂'],['check','Check','⛨'],['report','Report','⚑'],['scan','Scan','◎'],['chat','Messages','✉'],['more','More','☰']]};
let tab='home',ST={};
function go(t){stopCam();tab=t;ST={};render()}

/* ---------- sign-in ---------- */
function viewLogin(){const buyers=LIC.filter(l=>l.cat==='Tier 2 Buyer'||l.cat==='Tier 1 Buyer');
  return`<div class="login"><img src="${ASSETS.logo}" class="lg" alt="SikaTrace Ghana"><h1>SikaTrace Field</h1><p class="sub">Gold traceability in your pocket. Works offline and syncs when there is a signal.</p>
  <label>Your role</label><div class="roles">${Object.entries(ROLES).map(([k,r])=>`<button class="role ${ST.role===k?'on':''}" data-role="${k}"><i>${r.ic}</i><b>${r.t}</b><small>${r.d}</small></button>`).join('')}</div>
  <label for="u_name">Full name</label><input id="u_name" autocomplete="off" value="${esc(ST.name||'')}" placeholder="e.g. Kofi Mensah">
  ${ST.role==='buyer'?`<label for="u_lic">Your GoldBod buyer licence</label><select id="u_lic">${buyers.map(l=>`<option value="${l.no}" ${ST.lic===l.no?'selected':''}>${l.no} · ${esc(l.name)} (${l.status})</option>`).join('')}</select>`:''}
  <label for="u_ph">Your mobile number (optional)</label><input id="u_ph" type="tel" inputmode="tel" autocomplete="tel" value="${esc(ST.phone||'')}" placeholder="024 123 4567"><label for="u_pin">PIN</label><input id="u_pin" type="password" inputmode="numeric" maxlength="4" placeholder="••••"><div class="tiny">Demonstration PIN: 2027. A real deployment uses GoldBod single sign-on and a hardware-backed key.</div>
  <button class="btn" id="u_go">Sign in</button><div id="u_err" class="err"></div><div class="tiny foot">Demonstration · all data invented · Midstrom – Technology Services for GoldBod</div></div>`}
function bindLogin(){$$('[data-role]').forEach(b=>b.onclick=()=>{ST.name=$('#u_name').value;ST.phone=$('#u_ph').value;ST.role=b.dataset.role;render()});
  if($('#u_lic'))$('#u_lic').onchange=e=>ST.lic=e.target.value;
  $('#u_go').onclick=async()=>{const name=$('#u_name').value.trim(),pin=$('#u_pin').value;const e=m=>$('#u_err').textContent=m;
    if(!ST.role)return e('Choose a role.');if(name.length<2)return e('Enter your name.');if(pin!=='2027')return e('Wrong PIN. The demonstration PIN is 2027.');
    const lic=ST.role==='buyer'?($('#u_lic').value):'';
    S.user={name,role:ST.role,id:ST.role[0].toUpperCase()+'-'+(1000+(name.length*37)%900)+'-'+name.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase(),lic,phone:$('#u_ph').value.trim()};save();await devKey();await addRec('SIGN_IN',{name,role:S.user.role,lic});tab=TABS[S.user.role][0][0];ST={};render();CH.connect()}}

/* ---------- home ---------- */
const mine=()=>S.recs.filter(r=>r.user===S.user.id);
function kpi(n,l,c){return`<div class="kpi" ${c?`style="border-top-color:${c}"`:''}><div class="n">${n}</div><div class="l">${l}</div></div>`}
function viewHome(){const u=S.user,m=mine(),today=m.filter(r=>new Date(r.ts).toDateString()===new Date().toDateString());let body='';
  if(u.role==='buyer'){const ps=m.filter(r=>r.type==='PURCHASE'),g=ps.reduce((s,r)=>s+r.payload.grams,0),fl=ps.filter(r=>r.payload.flag).length,l=LICMAP[u.lic];
    body=`<div class="card lic"><small>YOUR LICENCE</small><b>${u.lic}</b><div>${esc(l.name)} · ${l.cat}</div>${pill(l.status,lcls(l.status))} <small>valid to ${l.expiry}</small>${l.status!=='Active'?'<div class="res bad">This licence is not active. You cannot record purchases until it is reinstated.</div>':''}</div>
    <div class="kpis">${kpi(ps.length,'Purchases')}${kpi(fmt(g)+' g','Gold bought')}${kpi(fl,'Flagged and held',fl?'#C00828':'')}</div>
    <button class="btn" data-go="buy" ${l.status!=='Active'?'disabled':''}>Buy gold</button><button class="btn dk" data-go="scan">Scan a bar or lot</button>`}
  if(u.role==='verifier'){const vs=m.filter(r=>r.type==='VERIFY');body=`<div class="kpis">${kpi(vs.length,'Scans')}${kpi(vs.filter(r=>r.payload.result==='GENUINE').length,'Genuine','#287848')}${kpi(vs.filter(r=>r.payload.result!=='GENUINE').length,'Rejected','#C00828')}</div><button class="btn" data-go="scan">Scan a bar or lot</button><div class="card"><b>How verification works</b><ol class="steps"><li>Scan the QR code or the bar code on the bar.</li><li>The app sends a random challenge to the bar's secure tag.</li><li>Only the real tag can sign it. A copy cannot.</li><li>The signature, weight and chain status are checked against the ledger.</li></ol></div>`}
  if(u.role==='inspector'){const cs=m.filter(r=>r.type==='CHECKPOINT'),rp=m.filter(r=>r.type==='SITE_REPORT');body=`<div class="kpis">${kpi(cs.length,'Vehicles checked')}${kpi(cs.filter(r=>r.payload.outcome==='HOLD').length,'Held','#C00828')}${kpi(rp.length,'Sites reported','#C0A030')}</div><button class="btn" data-go="check">Check a vehicle</button><button class="btn dk" data-go="report">Report an illegal site</button>`}
  const rec=m.filter(r=>r.type!=='SIGN_IN').slice(-4).reverse();
  return`<h1>Hello, ${esc(u.name.split(' ')[0])}</h1><p class="sub">${ROLES[u.role].t} · ${u.id} · ${today.length} action${today.length===1?'':'s'} today</p>${body}
  <h2>Recent activity</h2>${rec.length?rec.map(recRow).join(''):'<p class="muted">Nothing yet. Your actions appear here and are signed on this device.</p>'}`}
function recRow(r){const p=r.payload,t={PURCHASE:`Bought ${p.grams} g at ${p.mine}`,DISPATCH:`Dispatched ${p.lot}`,VERIFY:`Scanned ${p.code}`,CHECKPOINT:`Checked ${p.vehicle}`,SITE_REPORT:`Reported site near ${p.near}`,SIGN_IN:'Signed in'}[r.type]||r.type;
  const flag=p.flag||p.outcome==='HOLD'||(p.result&&p.result!=='GENUINE');return`<div class="row ${flag?'bad':''}"><div><b>${esc(t)}</b><br><small>${D(r.ts)} · ${r.id}${p.reason?' · '+esc(p.reason):''}</small></div>${r.synced?pill('synced','ok'):pill('waiting','warn')}</div>`}

/* ---------- buyer: buy gold ---------- */
function viewBuy(){const l=LICMAP[S.user.lic];if(l.status!=='Active')return`<h1>Buy gold</h1><div class="res bad">Your licence ${l.no} is ${l.status.toLowerCase()}. Purchases are blocked.</div>`;
  if(ST.receipt)return viewReceipt(ST.receipt);
  const mines=Object.keys(CONC);const px=ST.mine||mines[0],c=CONC[px];
  const g=+ST.g||0,x=(ST.x||['','','']).map(Number).filter(v=>v>0),pur=x.length?x.reduce((a,b)=>a+b,0)/x.length:0;
  const val=g&&pur?g*pur/100*PM/OZ*FX:0;
  return`<h1>Buy gold</h1><p class="sub">Step 1: the licence checks run before the price is shown.</p>
  <label for="b_mine">Mine or site</label><select id="b_mine">${mines.map(m=>`<option ${m===px?'selected':''}>${m}</option>`).join('')}<option ${px==='__u'?'selected':''} value="__u">Unregistered site (not on the list)</option></select>
  ${px!=='__u'?`<div class="checks"><div class="ck ${c.status==='Authorised'?'ok':'no'}"><i>${c.status==='Authorised'?'✓':'✗'}</i><div><b>Concession ${c.id}</b><br><small>${esc(c.name)} · ${c.status} · expires ${c.expiry}</small></div></div>`:`<div class="checks"><div class="ck no"><i>✗</i><div><b>No concession on the registry</b><br><small>Gold from this site will be quarantined.</small></div></div>`}
  <div class="ck ok"><i>✓</i><div><b>Your buyer licence ${l.no}</b><br><small>${l.cat} · active to ${l.expiry}</small></div></div></div>
  <label for="b_miner">Seller (miner name or ID)</label><input id="b_miner" value="${esc(ST.miner||'')}" placeholder="e.g. Kwabena Asare / MN-2291">
  <label for="b_g">Weight on the scale (g)</label><input id="b_g" type="number" inputmode="decimal" step="0.1" value="${ST.g||''}">
  <label>XRF readings (% gold), three shots</label><div class="tri"><input class="b_x" inputmode="decimal" type="number" step="0.01" value="${(ST.x||[])[0]||''}"><input class="b_x" inputmode="decimal" type="number" step="0.01" value="${(ST.x||[])[1]||''}"><input class="b_x" inputmode="decimal" type="number" step="0.01" value="${(ST.x||[])[2]||''}"></div>
  <button class="btn ghost" id="b_demo">Fill example readings</button>
  <label>Location</label><div class="gps"><div id="b_gps">${ST.gps?`${ST.gps.la.toFixed(4)}, ${ST.gps.lo.toFixed(4)} ${pill(ST.gps.src,ST.gps.src==='GPS'?'ok':'warn')}`:'<span class="muted">Not captured</span>'}</div><button class="btn dk sm" id="b_loc">Capture GPS</button></div>
  <div class="card price"><small>PRICE · LBMA PM FIXING ${PM_DATE} (stored snapshot)</small><div class="big">${val?'GH₵ '+fmt(Math.round(val)):'—'}</div><small>${pur?`${pur.toFixed(2)}% fine · ${fmt(g*pur/100)} g fine gold · US$${fmt(g*pur/100*PM/OZ)} · GH₵${FX} per US$`:'Enter weight and XRF readings'}</small></div>
  <button class="btn" id="b_go">Record purchase and issue lot label</button><div id="b_res"></div>`}
function bindBuy(){const q=s=>$(s);if(!q('#b_go'))return;
  const keep=()=>{ST.mine=q('#b_mine').value;ST.miner=q('#b_miner').value;ST.g=q('#b_g').value;ST.x=$$('.b_x').map(i=>i.value)};
  q('#b_mine').onchange=()=>{keep();ST.gps=null;render()};
  q('#b_demo').onclick=()=>{keep();ST.g=ST.g||'84';const b=90+Math.random()*6;ST.x=[b,b+.2,b-.15].map(v=>v.toFixed(2));render()};
  [q('#b_g'),...$$('.b_x')].forEach(i=>i.onchange=()=>{keep();render()});
  q('#b_loc').onclick=()=>{keep();q('#b_loc').textContent='Locating…';const m=ST.mine,ll=m==='__u'?[6.05,-2.05]:CONC[m].ll;
    const fb=why=>{ST.gps={la:ll[0]+(Math.random()-.5)*.01,lo:ll[1]+(Math.random()-.5)*.01,src:'Simulated'};toast(why+' Using a simulated position near the site.');render()};
    if(!navigator.geolocation)return fb('GPS not available.');
    navigator.geolocation.getCurrentPosition(p=>{ST.gps={la:p.coords.latitude,lo:p.coords.longitude,src:'GPS'};render()},()=>fb('GPS not allowed or no fix.'),{enableHighAccuracy:true,timeout:8000})};
  q('#b_go').onclick=async()=>{keep();const err=m=>q('#b_res').innerHTML=`<div class="res bad">${m}</div>`;
    const g=+ST.g,x=ST.x.map(Number).filter(v=>v>0);if(!(g>0))return err('Enter the weight.');if(!x.length)return err('Enter at least one XRF reading.');if(!ST.miner.trim())return err('Enter the seller.');if(!ST.gps)return err('Capture the location first.');
    const pur=+(x.reduce((a,b)=>a+b,0)/x.length).toFixed(2),m=ST.mine,reasons=[];const c=m==='__u'?null:CONC[m];
    if(!c)reasons.push('Site not on the concession registry');else if(c.status!=='Authorised')reasons.push('Concession '+c.status.toLowerCase());
    if(inPoly(ST.gps.la,ST.gps.lo,RESERVE))reasons.push('GPS inside a protected forest reserve');
    if(c&&haversine(ST.gps.la,ST.gps.lo,c.ll[0],c.ll[1])>15)reasons.push('GPS is more than 15 km from the licensed site');
    if(x.length>1&&Math.max(...x)-Math.min(...x)>1.5)reasons.push('XRF readings differ by more than 1.5 points');
    const used=new Set([...S.codes,...Object.keys(lotsAll())]);const code=newCode('SKT',used);S.codes.push(code);
    const agg=c?REG_AGG[c.region]:'GB-AGG-0001';
    const p={lot:code,miner:ST.miner.trim(),mine:m==='__u'?'Unregistered site':m,conc:c?c.id:'',grams:g,purity:pur,xrf:x,price:Math.round(g*pur/100*PM/OZ*FX),lat:+ST.gps.la.toFixed(5),lon:+ST.gps.lo.toFixed(5),gps:ST.gps.src,buyerLic:S.user.lic,aggLic:agg,flag:reasons.length>0,reason:reasons.join('; ')};
    const r=await addRec('PURCHASE',p);S.lots[code]={mine:p.mine,grams:g,fine:pur,status:p.flag?'Blocked':'At mine gate',buyer:S.user.lic,agg,ts:r.ts,mineBought:true,flag:p.flag,reason:p.reason};save();ST={receipt:{code,p,r}};render()}}
function viewReceipt(R){const p=R.p;return`<h1>${p.flag?'Recorded and held':'Purchase recorded'}</h1>${p.flag?`<div class="res bad"><b>Lot quarantined.</b> ${esc(p.reason)}.<br>It cannot enter a bar and an alert has been queued for GoldBod.</div>`:`<div class="res ok"><b>Verified.</b> All licence and location checks passed.</div>`}
  <div class="card label"><small>UNIQUE LOT CODE</small><b class="code">${R.code}</b>${code128SVG(R.code,300,60)}<div class="qrc">${qrSVG(barURL(R.code),150)}</div>
  <div class="tiny">${fmt(p.grams)} g · ${p.purity}% · ${esc(p.mine)} · GH₵ ${fmt(p.price)}<br>Signed ${R.r.id} · ${D(R.r.ts)}</div></div>
  ${R.p.flag?CH.shareHTML('SikaTrace alert: lot '+R.code+' held. '+R.p.grams+' g from '+R.p.mine+'. '+R.p.reason+'. Buyer '+S.user.name+' ('+S.user.lic+').','Alert the command centre'):''}<button class="btn dk" id="r_png">Download label (PNG)</button><button class="btn dk" id="r_pr">Print label</button><button class="btn ghost" id="r_new">Record another purchase</button>`}
function bindReceipt(){if(!ST.receipt)return;const R=ST.receipt;$('#r_png').onclick=()=>labelPNG(R.code,'SikaTrace Ghana · gold lot label','Demonstration · '+R.p.mine+' · '+R.p.grams+' g',R.code);
  $('#r_pr').onclick=()=>{const w=window.open('','_blank');if(!w){toast('Allow pop-ups to print',1);return}w.document.write('<title>'+R.code+'</title><body style="margin:20px">'+labelSVG(R.code,'SikaTrace Ghana · gold lot label','Demonstration · '+R.p.mine)+'<script>setTimeout(()=>print(),300)<\/script>');w.document.close()};
  $('#r_new').onclick=()=>{ST={};render()}}
function viewLots(){const L=Object.entries(S.lots).reverse();return`<h1>My lots</h1><p class="sub">Lots you bought on this device.</p>${L.length?L.map(([c,l])=>`<div class="card"><div class="row nb"><div><b class="code sm">${c}</b><br><small>${esc(l.mine)} · ${l.grams} g · ${l.fine}%</small></div>${pill(l.status,l.status==='Blocked'?'bad':l.status==='Dispatched'?'info':'ok')}</div>${l.flag?`<div class="tiny bad-t">${esc(l.reason)}</div>`:''}${l.status==='At mine gate'?`<button class="btn dk sm" data-disp="${c}">Dispatch to aggregator ${l.agg}</button>`:''}<button class="btn ghost sm" data-show="${c}">Show label</button></div>`).join(''):'<p class="muted">No lots yet. Use Buy gold.</p>'}`}
function bindLots(){$$('[data-disp]').forEach(b=>b.onclick=async()=>{const c=b.dataset.disp,l=S.lots[c];if(!licOk(l.agg))return toast('Aggregator licence '+l.agg+' is not active. Dispatch blocked.',1);l.status='Dispatched';await addRec('DISPATCH',{lot:c,to:l.agg,grams:l.grams});save();toast('Dispatched to '+l.agg);render()});
  $$('[data-show]').forEach(b=>b.onclick=()=>{const c=b.dataset.show,l=S.lots[c];ST={receipt:{code:c,p:{grams:l.grams,purity:l.fine,mine:l.mine,price:Math.round(l.grams*l.fine/100*PM/OZ*FX),flag:l.flag,reason:l.reason},r:S.recs.find(r=>r.payload.lot===c&&r.type==='PURCHASE')||{id:'-',ts:Date.now()}}};tab='buy';render()})}

/* ---------- scanning and verification ---------- */
let cam=null;
function stopCam(){if(cam){cam.stop=true;if(cam.stream)cam.stream.getTracks().forEach(t=>t.stop());cam=null}}
function parseCode(t){t=String(t).trim();const m=t.match(/[#?&]verify=([^&#\s]+)/);return decodeURIComponent(m?m[1]:t).toUpperCase()}
async function startCam(onCode){const v=$('#cam');if(!v)return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$('#cam_msg').textContent='Camera not available in this browser. Use a photo or type the code.';return}
  try{const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});cam={stream,stop:false};v.srcObject=stream;await v.play();$('#cam_msg').textContent='Point the camera at the QR code or bar code.';
    const bd=window.BarcodeDetector?new BarcodeDetector({formats:['qr_code','code_128']}):null;const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});const me=cam;
    const tick=async()=>{if(me.stop)return;if(v.videoWidth){const w=Math.min(640,v.videoWidth),h=Math.round(w*v.videoHeight/v.videoWidth);cv.width=w;cv.height=h;cx.drawImage(v,0,0,w,h);let txt=null;
        try{if(bd){const r=await bd.detect(cv);if(r.length)txt=r[0].rawValue}}catch(e){}
        if(!txt){const id=cx.getImageData(0,0,w,h);const r=jsQR(id.data,w,h,{inversionAttempts:'dontInvert'});if(r)txt=r.data}
        if(txt&&!me.stop){stopCam();onCode(parseCode(txt));return}}
      setTimeout(tick,120)};tick()}
  catch(e){$('#cam_msg').textContent=(e.name==='NotAllowedError'?'Camera permission was refused. ':'No camera found. ')+'You can use a photo or type the code.'}}
async function decodePhoto(file,onCode){const img=new Image();img.onload=async()=>{const cv=document.createElement('canvas'),s=Math.min(1,1200/Math.max(img.width,img.height));cv.width=img.width*s;cv.height=img.height*s;const cx=cv.getContext('2d');cx.drawImage(img,0,0,cv.width,cv.height);let txt=null;
    try{if(window.BarcodeDetector){const r=await new BarcodeDetector({formats:['qr_code','code_128']}).detect(cv);if(r.length)txt=r[0].rawValue}}catch(e){}
    if(!txt){const id=cx.getImageData(0,0,cv.width,cv.height),r=jsQR(id.data,cv.width,cv.height);if(r)txt=r.data}
    if(txt)onCode(parseCode(txt));else toast('No QR code found in the photo. Try again or type the code.',1)};img.src=URL.createObjectURL(file)}
function viewScan(){if(ST.result)return ST.result;
  return`<h1>Scan</h1><p class="sub">${S.user.role==='inspector'?'Scan a bar, lot or waybill.':'Scan a gold bar or lot label.'}</p><div class="camwrap"><video id="cam" playsinline muted></video><div class="frame"></div></div><div class="tiny center" id="cam_msg">Starting camera…</div>
  <label for="s_code">Or type or paste the code</label><div class="gps"><input id="s_code" placeholder="e.g. GH-00001-2026" autocapitalize="characters"><button class="btn sm" id="s_go">Check</button></div>
  <label class="filebtn btn dk" for="s_file">Use a photo of the code</label><input id="s_file" type="file" accept="image/*" hidden>
  <div class="card"><b>Try these demo codes</b><div class="chips">${['GH-00001-2026','GH-00002-2026','GH-00003-2026','GH-00004-2026','LOT-1003','LOT-1007','WB-26-0713','GH-99999-2026'].map(c=>`<button class="chip" data-try="${c}">${c}</button>`).join('')}</div><div class="tiny">GH-00004 simulates a cloned tag, GH-00003 a failed mass balance, GH-99999 an unknown bar.</div></div>`}
function bindScan(){if(ST.result){$('#again')&&($('#again').onclick=()=>{ST={};render()});return}
  startCam(c=>doVerify(c));$('#s_go').onclick=()=>{const c=parseCode($('#s_code').value);if(c)doVerify(c)};$('#s_code').onkeydown=e=>{if(e.key==='Enter')$('#s_go').click()};
  $('#s_file').onchange=e=>e.target.files[0]&&decodePhoto(e.target.files[0],doVerify);$$('[data-try]').forEach(b=>b.onclick=()=>doVerify(b.dataset.try))}
async function doVerify(code){stopCam();ST={result:`<h1>Checking…</h1><div class="card"><div class="spin"></div><p class="center muted">Challenging the tag for ${esc(code)}</p></div>`};render();
  const steps=[];const add=(ok,t,s)=>steps.push({ok,t,s});let result='UNKNOWN',head='',sub='',extra='',rl=null;
  const bar=BARS_SEED.find(b=>b.code===code),lots=lotsAll(),lot=lots[code],wb=WAYBILLS[code];
  await new Promise(r=>setTimeout(r,700));
  let rb=null;if(!bar&&!lot&&!wb&&CH.live()){const rr=await CH.lookup(code);if(rr)rb=rr.bar||null,rl=rr.lot||null}
  if(bar){const tk=TAGS[code];const nonce=hex(crypto.getRandomValues(new Uint8Array(12)));add(true,'Bar found on the ledger','Serial '+code+' registered '+bar.date);
    const sk=code==='GH-00004-2026'&&tk.clone?tk.clone:tk.priv;const sig=hex(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},sk,enc.encode(nonce)));const ok=await sigOk(tk.pub,nonce,sig);
    add(true,'Random challenge sent','Nonce '+nonce.slice(0,12)+'…');add(ok,ok?'Tag signature matches the registered key':'Tag signature does NOT match the registered key',ok?'Only the original tag can produce this signature':'This tag is a copy. Do not accept the bar.');
    const w=ST.weight;add(true,'Registered weight '+bar.grams+' g · Au '+bar.purity+'%','Weigh the bar and compare with the weight above');
    const mbOk=!bar.note;add(mbOk,mbOk?'Mass balance cleared ('+bar.yield+'% yield)':'Mass balance not cleared',mbOk?'Refining loss inside tolerance':bar.note);
    const stOk=bar.status!=='REGISTERED';add(stOk,'Chain status: '+bar.status.replace('_',' ').toLowerCase(),stOk?'Vaulted or sealed by GoldBod':'Not yet vaulted. Not eligible for export.');
    add(licOk(bar.refiner),'Refiner '+bar.refiner+' '+LICMAP[bar.refiner].status.toLowerCase(),LICMAP[bar.refiner].name);
    if(bar.exporter)add(licOk(bar.exporter),'Export partner '+bar.exporter+' '+LICMAP[bar.exporter].status.toLowerCase(),LICMAP[bar.exporter].name);
    const good=steps.every(s=>s.ok);result=good?'GENUINE':!ok?'REJECT':'HOLD';head=good?'GENUINE':!ok?'DO NOT ACCEPT':'HOLD';sub=good?`${bar.grams} g · Au ${bar.purity}%`:(!ok?'Cloned or copied tag':'Failed a check');
    extra=`<div class="card"><label for="w_in">Optional: weigh the bar (g)</label><div class="gps"><input id="w_in" type="number" inputmode="decimal" step="0.1" placeholder="${bar.grams}"><button class="btn dk sm" id="w_go">Compare</button></div><div id="w_res"></div></div><div class="card"><small>BAR LABEL</small><div class="qrc">${qrSVG(barURL(code),120)}</div>${code128SVG(code,260,40)}</div>`}
  else if(lot){add(true,'Lot found on the ledger',code+' · '+lot.mine);add(licOk(lot.buyer),'Buyer licence '+lot.buyer+' '+LICMAP[lot.buyer].status.toLowerCase(),LICMAP[lot.buyer].name);add(licOk(lot.agg),'Aggregator licence '+lot.agg+' '+LICMAP[lot.agg].status.toLowerCase(),LICMAP[lot.agg].name);
    const c=CONC[lot.mine];add(!c||c.status==='Authorised',c?'Concession '+c.id+' '+c.status.toLowerCase():'Site not on the concession registry',c?c.name:'');add(!lot.flag&&lot.status!=='Blocked','Lot status: '+lot.status.toLowerCase(),lot.reason||'');
    const good=steps.every(s=>s.ok);result=good?'GENUINE':'HOLD';head=good?'VERIFIED LOT':'HOLD';sub=`${lot.grams} g · ${lot.fine}% · ${lot.mine}`}
  else if(wb){add(true,'Waybill found',code+' · '+wb.veh);add(wb.ok,wb.ok?'Waybill signature valid':wb.why,'Lot '+wb.lot);const l=lots[wb.lot];if(l)add(!l.flag&&l.status!=='Blocked','Lot '+wb.lot+': '+l.status.toLowerCase(),l.mine+' · '+l.grams+' g');result=steps.every(s=>s.ok)?'GENUINE':'HOLD';head=result==='GENUINE'?'VALID WAYBILL':'HOLD';sub=wb.veh}
  else if(rb){add(true,'Bar found on the SikaTrace Ghana ledger','Serial '+code+' registered '+(rb.date||''));
    add(true,'Registered weight '+rb.grams+' g · Au '+rb.purity+'%','Weigh the bar and compare');
    const mbOk=!rb.note;add(mbOk,mbOk?'Mass balance cleared':'Mass balance not cleared',rb.note||'Refining loss inside tolerance');
    const stOk=rb.status!=='REGISTERED';add(stOk,'Chain status: '+String(rb.status).replace('_',' ').toLowerCase(),stOk?'Vaulted or sealed by GoldBod':'Not yet vaulted. Not eligible for export.');
    add(true,'Tag challenge not run','The tag key stays with the physical bar. Check the tag on the bar itself.');
    const good=steps.every(s=>s.ok);result=good?'GENUINE':'HOLD';head=good?'FOUND ON LEDGER':'HOLD';sub=`${rb.grams} g · Au ${rb.purity}%`}
  else if(rl){add(true,'Lot found on the SikaTrace Ghana ledger',code+' · '+(rl.mine||''));add(!rl.flag,'Lot status: '+String(rl.status||'').toLowerCase(),rl.reason||'');
    const good=steps.every(s=>s.ok);result=good?'GENUINE':'HOLD';head=good?'VERIFIED LOT':'HOLD';sub=`${rl.grams} g · ${rl.mine||''}`}
  else{add(false,'Code not found on the ledger',code);add(false,'Not a registered bar, lot or waybill','It may be a forgery, a typing error or a record not yet synced');result='UNKNOWN';head='NOT FOUND';sub='Do not accept'}
  await addRec('VERIFY',{code,result,kind:bar||rb?'BAR':lot||rl?'LOT':wb?'WAYBILL':'NONE',via:rb||rl?'ledger':'device',grams:(bar||rb||{}).grams});
  const col=result==='GENUINE'?'ok':result==='HOLD'?'warn':'bad';
  ST={result:`<div class="verdict ${col}"><div class="vi">${result==='GENUINE'?'✓':result==='HOLD'?'!':'✗'}</div><div><b>${head}</b><br><small>${esc(sub)}</small></div></div><div class="card"><b class="code sm">${esc(code)}</b><div class="checks">${steps.map(s=>`<div class="ck ${s.ok?'ok':'no'}"><i>${s.ok?'✓':'✗'}</i><div><b>${esc(s.t)}</b><br><small>${esc(s.s)}</small></div></div>`).join('')}</div></div>${extra}${result!=='GENUINE'?CH.shareHTML('SikaTrace alert: '+head+' for '+code+' ('+sub+'). Scanned by '+S.user.name+'.','Report this result'):''}<button class="btn" id="again">Scan another</button><div class="tiny center">Result recorded and signed on this device (${S.recs[S.recs.length-1].id}).</div>`,bar};
  render();
  if(bar&&$('#w_go'))$('#w_go').onclick=()=>{const w=+$('#w_in').value;if(!w)return;const d=Math.abs(w-bar.grams);$('#w_res').innerHTML=`<div class="res ${d<=0.5?'ok':'bad'}">${d<=0.5?'Weight matches':'Weight differs by '+d.toFixed(1)+' g. Do not accept.'}</div>`}}
function viewHist(){const v=mine().filter(r=>r.type==='VERIFY').reverse();return`<h1>History</h1>${v.length?v.map(recRow).join(''):'<p class="muted">No scans yet.</p>'}`}

/* ---------- inspector ---------- */
function viewCheck(){if(ST.out)return ST.out;
  return`<h1>Check a vehicle</h1><p class="sub">Roadblock or checkpoint inspection.</p>
  <label for="c_veh">Vehicle plate</label><input id="c_veh" placeholder="GN 8801-26" autocapitalize="characters" value="${esc(ST.veh||'')}">
  <label for="c_wb">Waybill number</label><div class="gps"><input id="c_wb" placeholder="WB-26-0711" autocapitalize="characters" value="${esc(ST.wb||'')}"><button class="btn dk sm" data-go="scan">Scan</button></div>
  <label for="c_g">Gold declared on the load (g)</label><input id="c_g" type="number" inputmode="decimal" value="${ST.g||''}">
  <div class="card"><b>Examples</b><div class="chips"><button class="chip" data-ex="GR 4410-26|WB-26-0711|66">Valid load</button><button class="chip" data-ex="GN 8801-26|WB-26-0713|320">Bad signature</button><button class="chip" data-ex="AS 7710-24||150">No waybill</button></div></div>
  <button class="btn" id="c_go">Run checks</button>`}
function bindCheck(){if(!$('#c_go'))return;$$('[data-ex]').forEach(b=>b.onclick=()=>{const [v,w,g]=b.dataset.ex.split('|');ST.veh=v;ST.wb=w;ST.g=g;render()});
  $('#c_go').onclick=async()=>{const veh=$('#c_veh').value.trim().toUpperCase(),wbn=$('#c_wb').value.trim().toUpperCase(),g=+$('#c_g').value;if(!veh)return toast('Enter the plate',1);
    const steps=[],add=(ok,t,s)=>steps.push({ok,t,s});const wb=WAYBILLS[wbn];
    if(!wbn)add(false,'No waybill presented','Gold must move with a signed waybill');else if(!wb)add(false,'Waybill '+wbn+' not on the ledger','Possible forgery or not yet synced');else{add(true,'Waybill found','Lot '+wb.lot);add(wb.ok,wb.ok?'Waybill signature valid':wb.why,'Issued to '+wb.veh);add(wb.veh===veh,wb.veh===veh?'Plate matches the waybill':'Plate does not match the waybill','Waybill is for '+wb.veh+', vehicle is '+veh);
      const l=lotsAll()[wb.lot];if(l){add(!l.flag&&l.status!=='Blocked','Lot '+wb.lot+': '+l.status.toLowerCase(),l.mine);if(g)add(Math.abs(g-l.grams)<=l.grams*.02,Math.abs(g-l.grams)<=l.grams*.02?'Declared weight matches the lot ('+l.grams+' g)':'Declared weight '+g+' g differs from the lot ('+l.grams+' g)','Tolerance 2%')}}
    const ok=steps.every(s=>s.ok),reason=steps.filter(s=>!s.ok).map(s=>s.t).join('; ');
    await addRec('CHECKPOINT',{vehicle:veh,waybill:wbn,grams:g,outcome:ok?'PASS':'HOLD',reason});if(!ok)await addRec('INTERCEPT',{vehicle:veh,waybill:wbn,grams:g,reason});
    ST={out:`<div class="verdict ${ok?'ok':'bad'}"><div class="vi">${ok?'✓':'✗'}</div><div><b>${ok?'PASS':'HOLD THE LOAD'}</b><br><small>${esc(veh)}${wbn?' · '+esc(wbn):''}</small></div></div><div class="card"><div class="checks">${steps.map(s=>`<div class="ck ${s.ok?'ok':'no'}"><i>${s.ok?'✓':'✗'}</i><div><b>${esc(s.t)}</b><br><small>${esc(s.s)}</small></div></div>`).join('')}</div></div>${ok?'':'<div class="res bad">An interception alert has been queued for the GoldBod command centre.</div>'+CH.shareHTML('SikaTrace checkpoint HOLD: vehicle '+veh+', waybill '+(wbn||'none')+', '+g+' g declared. '+reason+'. Inspector '+S.user.name+'.','Alert the command centre')}<button class="btn" id="c_new">Check another vehicle</button>`};render()}
  }
function viewReport(){if(ST.done)return ST.done;
  return`<h1>Report an illegal site</h1><p class="sub">Photo and GPS go to the GoldBod command centre and the satellite team.</p>
  <label>Location</label><div class="gps"><div id="p_gps">${ST.gps?`${ST.gps.la.toFixed(4)}, ${ST.gps.lo.toFixed(4)} ${pill(ST.gps.src,ST.gps.src==='GPS'?'ok':'warn')}`:'<span class="muted">Not captured</span>'}</div><button class="btn dk sm" id="p_loc">Capture GPS</button></div>
  <label for="p_near">Nearest town or river</label><input id="p_near" value="${esc(ST.near||'')}" placeholder="e.g. Offin river near Dunkwa">
  <label for="p_ha">Estimated size (hectares)</label><input id="p_ha" type="number" inputmode="decimal" value="${ST.ha||''}">
  <label for="p_kind">What do you see?</label><select id="p_kind">${['Excavators and pits','Dredging in a river','Mining in a forest reserve','Processing site','Other'].map(k=>`<option ${ST.kind===k?'selected':''}>${k}</option>`).join('')}</select>
  <label for="p_note">Notes</label><textarea id="p_note" rows="3">${esc(ST.note||'')}</textarea>
  <label class="filebtn btn dk" for="p_img">${ST.img?'Replace photo':'Take or choose a photo'}</label><input id="p_img" type="file" accept="image/*" capture="environment" hidden>${ST.img?`<img class="thumb" src="${ST.img}" alt="Photo of the site">`:''}
  <button class="btn" id="p_go">Submit report</button><div id="p_err" class="err"></div>`}
function bindReport(){if(!$('#p_go'))return;const keep=()=>{ST.near=$('#p_near').value;ST.ha=$('#p_ha').value;ST.kind=$('#p_kind').value;ST.note=$('#p_note').value};
  $('#p_loc').onclick=()=>{keep();const fb=()=>{ST.gps={la:5.96+Math.random()*.02,lo:-1.78+Math.random()*.02,src:'Simulated'};toast('GPS not available. Using a simulated position.');render()};if(!navigator.geolocation)return fb();navigator.geolocation.getCurrentPosition(p=>{ST.gps={la:p.coords.latitude,lo:p.coords.longitude,src:'GPS'};render()},fb,{enableHighAccuracy:true,timeout:8000})};
  $('#p_img').onchange=e=>{keep();const f=e.target.files[0];if(!f)return;const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),s=Math.min(1,640/Math.max(im.width,im.height));c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);ST.img=c.toDataURL('image/jpeg',.6);render()};im.src=URL.createObjectURL(f)};
  $('#p_go').onclick=async()=>{keep();if(!ST.gps)return $('#p_err').textContent='Capture the location first.';if(!ST.near.trim())return $('#p_err').textContent='Enter the nearest town or river.';
    const inR=inPoly(ST.gps.la,ST.gps.lo,RESERVE);const r=await addRec('SITE_REPORT',{near:ST.near.trim(),ha:+ST.ha||0,kind:ST.kind,note:ST.note,lat:+ST.gps.la.toFixed(5),lon:+ST.gps.lo.toFixed(5),photo:ST.img?'attached':'none',inReserve:inR});
    ST={done:`<div class="verdict ok"><div class="vi">✓</div><div><b>Report queued</b><br><small>${r.id} · ${D(r.ts)}</small></div></div>${inR?'<div class="res bad">This position is inside the protected forest reserve. Marked high priority.</div>':''}<div class="card"><div class="tiny">${esc(ST.near)} · ${ST.gps.la.toFixed(4)}, ${ST.gps.lo.toFixed(4)}${ST.img?'<br><img class="thumb" src="'+ST.img+'" alt="Photo of the site">':''}</div></div>${CH.shareHTML('SikaTrace illegal site report: '+ST.kind+' near '+ST.near+', about '+(ST.ha||'?')+' ha. GPS '+ST.gps.la.toFixed(5)+','+ST.gps.lo.toFixed(5)+' https://maps.google.com/?q='+ST.gps.la.toFixed(5)+','+ST.gps.lo.toFixed(5)+(inR?' (inside forest reserve)':'')+'. '+S.user.name+'.','Send to the command centre now')}<button class="btn" id="p_new">Report another site</button>`};render()}}

/* ---------- more: queue, sync, ledger, install ---------- */
let deferredInstall=null;
function viewMore(){const q=S.recs.filter(r=>!r.synced),sy=S.recs.length-q.length;
  return`<h1>More</h1><div class="card"><div class="row nb"><div><b>Connection</b><br><small>${online()?'Online':'Offline'} ${S.offline?'(offline mode switched on)':''}</small></div><label class="sw"><input type="checkbox" id="m_off" ${S.offline?'checked':''}><span></span></label></div><div class="tiny">Switch on offline mode to try the app without a signal. Records wait on the device and are sent when you switch it off.</div></div>
  <div class="card"><div class="row nb"><div><b>Sync queue</b><br><small>${q.length} waiting · ${sy} synced</small></div><button class="btn sm" id="m_sync" ${q.length?'':'disabled'}>Sync now</button></div><div class="tiny">This build syncs to a simulated server stored on the device. A live deployment posts the signed records to the GoldBod ledger service.</div></div>
  <div class="card"><b>Ledger on this device</b><div class="tiny">${S.recs.length} signed records, hash-linked. Device key ${(S.recs[0]&&S.recs[0].pub||'').slice(0,16)}…</div><button class="btn dk sm" id="m_ver">Verify my records</button><div id="m_vres"></div></div>
  <div class="card"><b>Records</b>${S.recs.slice(-12).reverse().map(r=>`<div class="mini"><span class="mono">${r.id}</span> ${r.type} ${r.synced?pill('synced','ok'):pill('waiting','warn')}<br><span class="mono dim">${r.hash.slice(0,24)}…</span></div>`).join('')||'<p class="muted">None</p>'}</div>
  <div class="card"><div class="row nb"><b>Messaging service</b><span id="cstate"></span></div><label for="ms_url">Service address</label><input id="ms_url" placeholder="wss://your-service.example.com" value="${esc((CH.cfg().server)||'')}" autocapitalize="off"><label for="ms_code">Access code</label><input id="ms_code" type="password" value="${esc(CH.cfg().code||'')}"><label for="ms_ph">Your mobile number</label><input id="ms_ph" type="tel" value="${esc(S.user.phone||'')}" placeholder="024 123 4567"><button class="btn dk sm" id="ms_go">Save and connect</button><div class="tiny">Chat and in-app voice calls run through this service. Calls, SMS and WhatsApp to phone numbers do not need it.</div></div>
  <div class="card"><b>Install on your phone</b><div class="tiny">Android (Chrome): menu, then Install app. iPhone (Safari): Share, then Add to Home Screen.</div>${deferredInstall?'<button class="btn dk sm" id="m_inst">Install now</button>':''}</div>
  <button class="btn ghost" id="m_out">Sign out</button><button class="btn ghost danger" id="m_reset">Reset demo data on this device</button><div class="tiny center">SikaTrace Field 1.0 · demonstration · Midstrom – Technology Services</div>`}
function bindMore(){$('#cstate').innerHTML=({on:pill('connected','ok'),connecting:pill('connecting','info'),retry:pill('retrying','warn'),denied:pill('code refused','bad'),error:pill('unreachable','bad'),off:pill('not set','warn')}[CH.state()]||'');$('#ms_go').onclick=()=>{const c=CH.cfg();c.server=$('#ms_url').value.trim();c.code=$('#ms_code').value.trim();S.user.phone=$('#ms_ph').value.trim();save();CH.connect();toast(c.server?'Connecting…':'Messaging service cleared');render()};$('#m_off').onchange=e=>{S.offline=e.target.checked;save();if(!S.offline)sync();render()};$('#m_sync').onclick=sync;
  $('#m_ver').onclick=async()=>{const b=await verifyLocal();$('#m_vres').innerHTML=b.length?`<div class="res bad">Problem in ${b.join(', ')}</div>`:`<div class="res ok">All ${S.recs.length} records verified: hashes, links and signatures.</div>`};
  if($('#m_inst'))$('#m_inst').onclick=async()=>{deferredInstall.prompt();deferredInstall=null;render()};
  $('#m_out').onclick=()=>{CH.disconnect();S.user=null;save();ST={};render()};$('#m_reset').onclick=()=>{if(confirm('Delete all records on this device?')){localStorage.removeItem(KEY);localStorage.removeItem('skt.devkey');load();CH.disconnect();ST={};render()}}}
let syncing=false;
async function sync(){if(syncing||!online())return;const q=S.recs.filter(r=>!r.synced);if(!q.length)return;
  if(CH.hasServer()){ // real link to SikaTrace Ghana through the service
    if(!CH.live())return;syncing=true;setNet('Syncing…');
    const ok=CH.raw({t:'evt',recs:q.slice(0,50).map(r=>({id:r.id,type:r.type,payload:r.payload,ts:r.ts,user:r.user,role:r.role,prev:r.prev,hash:r.hash,sig:r.sig,pub:r.pub}))});
    if(!ok){syncing=false;return}setTimeout(()=>{if(syncing){syncing=false;setNet()}},6000);return}
  syncing=true;setNet('Syncing…');
  await new Promise(r=>setTimeout(r,900));q.forEach(r=>{r.synced=true;S.server.push({id:r.id,hash:r.hash,at:Date.now()})});save();syncing=false;setNet();toast(q.length+' record'+(q.length>1?'s':'')+' synced');if(tab==='more'||tab==='home'||tab==='hist'||tab==='lots')render()}
function onSrv(m){if(m.t==='welcome'){sync();return}
  if(m.t==='evtack'){const ids=new Set(m.ids||[]);let n=0;S.recs.forEach(r=>{if(ids.has(r.id)&&!r.synced){r.synced=true;n++;S.server.push({id:r.id,hash:r.hash,at:Date.now()})}});save();syncing=false;setNet();if(n)toast(n+' record'+(n>1?'s':'')+' sent to SikaTrace Ghana');if(S.recs.some(r=>!r.synced))setTimeout(sync,300);if(tab==='more'||tab==='home'||tab==='hist'||tab==='lots')render()}}
function updateBadge(){const b=$('nav [data-tab=chat]');if(!b)return;let e=b.querySelector('.bdg');const n=CH.unread();if(n){if(!e){e=document.createElement('b');e.className='bdg';b.appendChild(e)}e.textContent=n}else if(e)e.remove()}
function setNet(t){const n=$('#net');if(!n)return;const q=S.recs.filter(r=>!r.synced).length;n.className='pill '+(t?'info':online()?'ok':'warn');n.textContent=t||(online()?'Online'+(q?' · '+q+' waiting':''):'Offline'+(q?' · '+q+' saved':''))}

/* ---------- shell ---------- */
function render(){const app=$('#app');if(!S.user){app.innerHTML=viewLogin();bindLogin();return}
  const T=TABS[S.user.role];if(!T.some(t=>t[0]===tab))tab=T[0][0];
  const V={home:viewHome,buy:viewBuy,lots:viewLots,scan:viewScan,hist:viewHist,check:viewCheck,report:viewReport,more:viewMore,chat:()=>CH.view()}[tab];
  app.innerHTML=`<header><img src="${ASSETS.logo}" alt="SikaTrace"><div class="hd"><b>SikaTrace Field</b><small>${ROLES[S.user.role].t}</small></div><span id="net" class="pill ok">Online</span></header><main id="scr" class="${tab==='chat'?'chatmode':''}">${V()}</main><nav>${T.map(([k,t,i])=>`<button data-tab="${k}" class="${k===tab?'on':''}"><i>${i}</i>${t}${k==='chat'&&CH.unread()?`<b class="bdg">${CH.unread()}</b>`:''}</button>`).join('')}</nav>`;
  $$('[data-tab]').forEach(b=>b.onclick=()=>{if(b.dataset.tab==='chat')CH.reset();go(b.dataset.tab)});$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
  ({buy:()=>{bindBuy();bindReceipt()},lots:bindLots,scan:bindScan,check:()=>{bindCheck();$('#c_new')&&($('#c_new').onclick=()=>{ST={};render()})},report:()=>{bindReport();$('#p_new')&&($('#p_new').onclick=()=>{ST={};render()})},more:bindMore,chat:()=>CH.bind()}[tab]||(()=>{}))();CH.bindShare();
  if(tab==='check'&&ST.out)$('#c_new')&&($('#c_new').onclick=()=>{ST={};render()});setNet()}
window.addEventListener('online',()=>{setNet();sync()});window.addEventListener('offline',()=>setNet());
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;if(tab==='more')render()});
async function boot(){load();await tagKeys();
  const m=location.hash.match(/verify=([^&]+)/);render();
  if(S.user&&m){tab='scan';ST={};render();doVerify(parseCode(decodeURIComponent(m[1])))}
  if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
  if(online())sync();if(S.user)CH.connect()}
const CH=SKCHAT({getS:()=>S,save,render,toast,esc,D,pill,tab:()=>tab,net:()=>setNet(),badge:()=>updateBadge(),onSrv:m=>onSrv(m)});
window.SKT={boot,doVerify,addRec,CH,get S(){return S}};
boot();
})();

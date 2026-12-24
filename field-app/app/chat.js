/* SikaTrace Field · messages and calls
   - In-app chat with delivery ticks and an offline queue (needs the SikaTrace messaging service, see server/)
   - In-app voice calls (WebRTC, signalling through the same service)
   - Phone call, SMS and WhatsApp to any number through the phone's own dialer, SMS and WhatsApp apps */
window.SKCHAT=function(X){
const {save,render,toast,esc,D,pill}=X;
const S=new Proxy({},{get:(_,k)=>X.getS()[k],set:(_,k,v)=>{X.getS()[k]=v;return true}});
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const CFG=window.SK_CONFIG||{};
if(CFG.whatsapp===false)document.documentElement.classList.add('nowa');
const UI={sub:'chats',thread:null,q:''};
let ws=null,conn='off',roster=[],retryT=null,retryN=0,welcomed=false,pingT=null;
const hasServer=()=>!!(cfg().server||'').trim();
function cfg(){if(!S.chat)S.chat={threads:{},since:0,server:CFG.server||'',code:CFG.code||'2027',custom:[]};const c=S.chat;c.threads=c.threads||{};c.custom=c.custom||[];if(c.server==null)c.server=CFG.server||'';return c}
const me=()=>S.user&&S.user.id;
const uid=()=>'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);

/* ---------- phone numbers and native actions ---------- */
function e164(n){let d=String(n||'').replace(/[^\d+]/g,'');if(!d)return'';if(d.startsWith('+'))return d;if(d.startsWith('00'))return'+'+d.slice(2);if(d.startsWith('0'))return'+233'+d.slice(1);if(d.length===9)return'+233'+d;return'+'+d}
const prettyNum=n=>{const e=e164(n);return e.startsWith('+233')&&e.length===13?'+233 '+e.slice(4,6)+' '+e.slice(6,9)+' '+e.slice(9):e};
function openExt(url){const AL=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.AppLauncher;if(AL&&AL.openUrl){return AL.openUrl({url}).catch(()=>{throw 0})}location.href=url;return Promise.resolve()}
function phoneCall(n){const e=e164(n);if(!e)return toast('Enter a phone number',1);openExt('tel:'+e).catch(()=>toast('Could not open the dialer',1))}
function sendSms(n,text){const e=e164(n);if(!e)return toast('Enter a phone number',1);openExt('sms:'+e+'?body='+encodeURIComponent(text||'')).catch(()=>toast('Could not open messages',1))}
function whatsapp(n,text){const e=e164(n).replace('+','');if(!e)return toast('Enter a phone number',1);const t=encodeURIComponent(text||'');
  openExt('whatsapp://send?phone='+e+'&text='+t).catch(()=>{location.href='https://wa.me/'+e+'?text='+t})}
function whatsappCall(n){whatsapp(n,'')}

/* ---------- directory ---------- */
function directory(){const ph=CFG.phones||{};const out=[];
  out.push({key:'ch:COMMAND',name:'GoldBod Command Centre',sub:'Alerts and instructions · all field staff',phone:CFG.commandPhone||'+233 30 000 0100',channel:true,demo:!CFG.commandPhone});
  (window.SKD.lic||[]).filter(l=>l.status==='Active'&&l.cat!=='Tier 2 Buyer').forEach((l,i)=>out.push({key:'org:'+l.no,name:l.name,sub:l.cat+' · '+l.no,phone:ph[l.no]||'+233 30 000 '+String(200+i*7).padStart(4,'0'),demo:!ph[l.no]}));
  cfg().custom.forEach((c,i)=>out.push({key:'cust:'+i,name:c.name,sub:'Saved number',phone:c.phone,custom:true}));
  return out}
const userOf=id=>roster.find(u=>u.id===id);
function peerName(key){if(key==='ch:COMMAND')return'GoldBod Command Centre';const u=userOf(key.slice(2));const t=cfg().threads[key];return(u&&u.name)||(t&&t.name)||key.slice(2)}

/* ---------- connection ---------- */
function setConn(c){conn=c;X.net&&X.net();if(X.tab()==='chat')render()}
function connect(){disconnect(true);if(!S.user||!hasServer()){setConn('off');return}
  const c=cfg();let url=c.server.trim();if(!/^wss?:\/\//.test(url))url=(location.protocol==='https:'||/^[\w.-]+\.[a-z]{2,}/i.test(url)?'wss://':'ws://')+url.replace(/^https?:\/\//,'');
  setConn('connecting');try{ws=new WebSocket(url)}catch(e){setConn('error');return}
  const mine=ws;
  mine.onopen=()=>{retryN=0;mine.send(JSON.stringify({t:'hello',id:me(),name:S.user.name,role:S.user.role,phone:S.user.phone||'',code:c.code,since:c.since||0}));clearInterval(pingT);pingT=setInterval(()=>mine.readyState===1&&mine.send('{"t":"ping"}'),20000)};
  mine.onmessage=ev=>{let m;try{m=JSON.parse(ev.data)}catch(e){return}onServer(m)};
  mine.onclose=()=>{if(ws!==mine)return;welcomed=false;clearInterval(pingT);setConn(S.user?'retry':'off');if(S.user){clearTimeout(retryT);retryT=setTimeout(connect,Math.min(30000,1500*2**retryN++))}};
  mine.onerror=()=>{}}
window.addEventListener('online',()=>{if(S.user&&hasServer()&&!live()){retryN=0;connect()}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.user&&hasServer()&&!live()&&conn!=='connecting'&&conn!=='denied'){retryN=0;connect()}});
function disconnect(silent){clearTimeout(retryT);clearInterval(pingT);welcomed=false;if(ws){const w=ws;ws=null;try{w.close()}catch(e){}}if(!silent)setConn('off')}
const live=()=>ws&&ws.readyState===1&&welcomed;
const LK={};
function raw(o){if(!live())return false;ws.send(JSON.stringify(o));return true}
function lookup(code){return new Promise(res=>{if(!live())return res(null);const t=setTimeout(()=>{delete LK[code];res(null)},3500);LK[code]=m=>{clearTimeout(t);res(m)};ws.send(JSON.stringify({t:'lookup',code}))})}
function onServer(m){
  if(m.t==='evtack'||m.t==='lookup'){if(m.t==='lookup'&&LK[m.code]){LK[m.code](m);delete LK[m.code]}X.onSrv&&X.onSrv(m);return}
  if(m.t==='error'){toast(m.why||'Messaging error',1);welcomed=false;conn='denied';disconnect(true);setConn('denied');return}
  if(m.t==='welcome'){welcomed=true;setTimeout(()=>X.onSrv&&X.onSrv({t:'welcome'}),300);roster=m.users;(m.history||[]).forEach(x=>addMsg(x,true));cfg().since=m.now;save();setConn('on');flush();return}
  if(m.t==='roster'){roster=m.users;if(X.tab()==='chat'&&!inInput())rerender();return}
  if(m.t==='msg'){addMsg(m.msg,false,m.echo);return}
  if(m.t==='status'){const mm=findMsg(m.id);if(mm){const rank={queued:0,sending:0,sent:1,delivered:2,read:3,failed:-1};if(m.status==='failed'||rank[m.status]>rank[mm.status||'queued']){mm.status=m.status;save();if(X.tab()==='chat'&&!inInput())rerender()}}return}
  if(m.t==='call')onCallSignal(m);else if(m.t==='typing')onTyping(m.from)}
const inInput=()=>{const a=document.activeElement;return a&&a.id!=='t_in'&&/INPUT|TEXTAREA/.test(a.tagName)};
function rerender(){const a=document.activeElement,keep=a&&a.id==='t_in',p=keep?a.selectionStart:0;render();if(keep){const i=$('#t_in');if(i){i.focus();i.setSelectionRange(p,p);i.style.height='auto';i.style.height=Math.min(120,i.scrollHeight)+'px'}}}
function findMsg(id){for(const k in cfg().threads){const m=cfg().threads[k].msgs.find(x=>x.id===id);if(m)return m}return null}
function threadKey(msg){if(msg.to.startsWith('ch:'))return msg.to;return'u:'+(msg.from===me()?msg.to.slice(2):msg.from)}
function thread(key,name){const T=cfg().threads;if(!T[key])T[key]={msgs:[],unread:0,name:name||''};if(name&&!T[key].name)T[key].name=name;return T[key]}
function addMsg(msg,fromHistory,echo){const key=threadKey(msg),t=thread(key,msg.from!==me()?msg.fromName:'');if(t.msgs.some(x=>x.id===msg.id))return;
  const mine=msg.from===me();t.msgs.push({id:msg.id,from:msg.from,name:msg.fromName,text:msg.text,ts:msg.ts,meta:msg.meta,status:mine?(msg.read?'read':msg.delivered?'delivered':'sent'):undefined});t.msgs.sort((a,b)=>a.ts-b.ts);
  if(!mine){const viewing=X.tab()==='chat'&&UI.thread===key&&document.visibilityState==='visible';if(viewing)ackRead(msg);else if(!fromHistory||msg.ts>(cfg().lastRead||0)){t.unread=(t.unread||0)+1}
    if(!fromHistory){if(navigator.vibrate)navigator.vibrate(120);if(!viewing)toast((msg.fromName||'New message')+': '+msg.text.slice(0,60));}}
  pruneMedia();save();X.badge&&X.badge();if(X.tab()==='chat'&&!inInput())rerender()}
function ackRead(msg){if(live()&&msg.to&&msg.to.startsWith('u:'))ws.send(JSON.stringify({t:'read',id:msg.id}))}
function markRead(key){const t=cfg().threads[key];if(!t)return;t.unread=0;t.msgs.filter(m=>m.from!==me()&&key.startsWith('u:')&&!m.readSent).forEach(m=>{m.readSent=true;if(live())ws.send(JSON.stringify({t:'read',id:m.id}))});save();X.badge&&X.badge()}
function flush(){if(!live())return;for(const k in cfg().threads){cfg().threads[k].msgs.filter(m=>m.from===me()&&(m.status==='queued'||m.status==='sending')).forEach(m=>transmit(k,m))}}
function transmit(key,m){m.status='sending';ws.send(JSON.stringify({t:'msg',id:m.id,to:key,text:m.text,meta:m.meta}))}
function sendText(key,text,meta,name){text=String(text||'').trim();if(!text)return null;const t=thread(key,name);const m={id:uid(),from:me(),name:S.user.name,text,ts:Date.now(),meta,status:'queued'};t.msgs.push(m);save();if(live())transmit(key,m);if(X.tab()==='chat')render();
  if(!hasServer())demoReply(key,m);return m}
/* demonstration only: when no messaging service is set up, the command centre thread answers with a labelled simulated reply */
function demoReply(key,m){if(key!=='ch:COMMAND')return;setTimeout(()=>{const t=thread(key);m.status='delivered';t.msgs.push({id:uid(),from:'COMMAND',name:'Command Centre (simulated)',text:'Simulated reply: message received. Ref CC-'+(1000+Math.floor(Math.random()*9000))+'. Connect a messaging service in More to reach real staff.',ts:Date.now()});save();if(X.tab()==='chat'&&UI.thread===key){render()}else{t.unread=(t.unread||0)+1;X.badge&&X.badge()}},1500)}

/* ---------- calls (WebRTC, voice and video) ---------- */
let CALL=null,audioCtx=null,ringT=null;
const ICE=()=>({iceServers:CFG.ice||[{urls:'stun:stun.l.google.com:19302'}]});
function beep(on){clearInterval(ringT);if(!on)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();const play=()=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=CALL&&CALL.dir==='in'?740:440;o.connect(g);g.connect(audioCtx.destination);g.gain.setValueAtTime(.12,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.8);o.start();o.stop(audioCtx.currentTime+.8);if(CALL&&CALL.dir==='in'&&navigator.vibrate)navigator.vibrate([300,150,300])};play();ringT=setInterval(play,2200)}catch(e){}}
const sig=(k,data)=>ws&&ws.readyState===1&&CALL&&ws.send(JSON.stringify({t:'call',to:CALL.peer,k,cid:CALL.cid,data}));
async function media(video,facing){const base={audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:video?{facingMode:facing||'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}}:false};
  try{return await navigator.mediaDevices.getUserMedia(base)}catch(e){
    if(video){try{const st=await navigator.mediaDevices.getUserMedia({audio:base.audio,video:false});toast('Camera not available. Continuing with voice only.',1);return st}catch(e2){}}
    toast('Microphone not available or not allowed',1);return null}}
function mkPC(){const pc=new RTCPeerConnection(ICE());CALL.pc=pc;CALL.stream.getTracks().forEach(t=>pc.addTrack(t,CALL.stream));
  pc.onicecandidate=e=>{if(e.candidate)sig('ice',e.candidate)};
  pc.ontrack=e=>{CALL.remote=e.streams[0];attachRemote()};
  pc.onconnectionstatechange=()=>{if(!CALL)return;if(pc.connectionState==='connected'&&CALL.state!=='connected'){CALL.state='connected';CALL.t0=Date.now();beep(false);overlay()}if(['failed','closed'].includes(pc.connectionState))endCall('Connection lost')}}
function attachRemote(){const v=$('#remote');if(v&&CALL&&CALL.remote){if(v.srcObject!==CALL.remote)v.srcObject=CALL.remote;v.play&&v.play().catch(()=>{})}const l=$('#local');if(l&&CALL&&CALL.stream&&l.srcObject!==CALL.stream)l.srcObject=CALL.stream}
async function startCall(peerId,name,video){if(CALL)return toast('Already in a call',1);if(!live())return toast('Connect to the messaging service in More to make in-app calls. You can still use Phone or WhatsApp.',1);
  const st=await media(video);if(!st)return;const hasV=st.getVideoTracks().length>0;
  CALL={cid:uid(),peer:peerId,name,dir:'out',video:hasV,state:'ringing',stream:st,muted:false,camOff:false,facing:'user',cand:[]};beep(true);overlay();sig('invite',{video:hasV});
  CALL.to=setTimeout(()=>{if(CALL&&CALL.state==='ringing')endCall('No answer',true)},40000)}
async function acceptCall(){if(!CALL||CALL.state!=='incoming')return;const st=await media(CALL.video);if(!st)return rejectCall();CALL.stream=st;CALL.camOff=false;CALL.muted=false;CALL.facing='user';CALL.state='connecting';beep(false);mkPC();sig('accept',{});overlay();(CALL.cand||[]).forEach(c=>CALL.pc.addIceCandidate(c).catch(()=>{}));CALL.cand=[]}
function rejectCall(why){if(!CALL)return;sig('reject',{why:why||'declined'});logCall('Declined '+(CALL.video?'video':'voice')+' call');cleanup()}
let sigQ=Promise.resolve();
function onCallSignal(m){sigQ=sigQ.then(()=>onCallSignal1(m)).catch(e=>console.warn('call signal',e))}
const flushCand=()=>{if(CALL&&CALL.pc&&CALL.pc.remoteDescription){(CALL.cand||[]).forEach(c=>CALL.pc.addIceCandidate(c).catch(()=>{}));CALL.cand=[]}};
async function onCallSignal1(m){
  if(m.k==='invite'){if(CALL){ws.send(JSON.stringify({t:'call',to:m.from,k:'reject',cid:m.cid,data:{why:'busy'}}));return}
    CALL={cid:m.cid,peer:m.from,name:m.fromName||m.from,dir:'in',video:!!(m.data&&m.data.video),state:'incoming',cand:[]};beep(true);overlay();CALL.to=setTimeout(()=>{if(CALL&&CALL.state==='incoming'){logCall('Missed '+(CALL.video?'video':'voice')+' call',true);cleanup()}},40000);return}
  if(!CALL||m.cid!==CALL.cid)return;
  if(m.k==='accept'){clearTimeout(CALL.to);CALL.state='connecting';beep(false);mkPC();overlay();const off=await CALL.pc.createOffer();await CALL.pc.setLocalDescription(off);sig('offer',off)}
  else if(m.k==='offer'){await CALL.pc.setRemoteDescription(m.data);flushCand();const ans=await CALL.pc.createAnswer();await CALL.pc.setLocalDescription(ans);sig('answer',ans)}
  else if(m.k==='answer'){await CALL.pc.setRemoteDescription(m.data);flushCand()}
  else if(m.k==='ice'){if(CALL.pc&&CALL.pc.remoteDescription)CALL.pc.addIceCandidate(m.data).catch(()=>{});else(CALL.cand=CALL.cand||[]).push(m.data)}
  else if(m.k==='reject'){const busy=m.data&&m.data.why==='busy';logCall(busy?'Call: line busy':'Call declined');toast(busy?'Line busy':'Call declined',1);cleanup()}
  else if(m.k==='unavailable'){logCall('Call: not online');toast('That person is not online. Try Phone or WhatsApp.',1);cleanup()}
  else if(m.k==='end'){endCall('Call ended',false,true)}}
function endCall(why,notify,remote){if(!CALL)return;if(!remote)sig('end',{});const dur=CALL.t0?Math.round((Date.now()-CALL.t0)/1000):0,kind=CALL.video?'Video':'Voice';logCall(dur?kind+' call · '+fmtDur(dur):(CALL.dir==='in'&&CALL.state==='incoming'?'Missed '+kind.toLowerCase()+' call':kind+' call · '+(why||'ended')),!dur&&CALL.dir==='in');if(notify)toast(why);cleanup()}
const fmtDur=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function logCall(text,missed){if(!CALL)return;const key='u:'+CALL.peer;const t=thread(key,CALL.name);t.msgs.push({id:uid(),from:'SYS',text,ts:Date.now(),sys:true});if(missed)t.unread=(t.unread||0)+1;save();X.badge&&X.badge()}
function cleanup(){beep(false);if(CALL){clearTimeout(CALL.to);clearInterval(CALL.tick);try{CALL.pc&&CALL.pc.close()}catch(e){}CALL.stream&&CALL.stream.getTracks().forEach(t=>t.stop())}CALL=null;const o=$('#calloverlay');if(o)o.remove();if(X.tab()==='chat')render()}
async function flipCam(){if(!CALL||!CALL.video||!CALL.pc)return;CALL.facing=CALL.facing==='user'?'environment':'user';try{const ns=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:CALL.facing},width:{ideal:640},height:{ideal:480}},audio:false});const nt=ns.getVideoTracks()[0];const snd=CALL.pc.getSenders().find(x=>x.track&&x.track.kind==='video');if(snd)await snd.replaceTrack(nt);CALL.stream.getVideoTracks().forEach(t=>{t.stop();CALL.stream.removeTrack(t)});CALL.stream.addTrack(nt);nt.enabled=!CALL.camOff;attachRemote()}catch(e){toast('Could not switch camera',1)}}
function overlay(){let o=$('#calloverlay');if(!o){o=document.createElement('div');o.id='calloverlay';document.body.appendChild(o)}if(!CALL){o.remove();return}
  const st={ringing:'Calling…',incoming:'Incoming '+(CALL.video?'video':'voice')+' call',connecting:'Connecting…',connected:'Connected'}[CALL.state];
  const showVid=CALL.video&&(CALL.state==='connected'||CALL.state==='connecting'||CALL.state==='ringing');
  o.className=CALL.video&&CALL.state!=='incoming'?'vid':'';
  o.innerHTML=`${showVid?`<video id="remote" class="remote" autoplay playsinline></video><video id="local" class="local ${CALL.camOff?'off':''}" autoplay playsinline muted></video>`:''}${!CALL.video||CALL.state==='incoming'||CALL.state==='ringing'?'':''}<div class="callbox ${showVid&&(CALL.state==='connected'||CALL.state==='connecting')?'over':''}"><div class="av big">${esc((CALL.name||'?')[0].toUpperCase())}</div><h2>${esc(CALL.name)}</h2><div class="cst" id="cst">${st}</div>
  <div class="cbtns">${CALL.state==='incoming'?`<button class="cb red" id="c_dec" aria-label="Decline">✕</button><button class="cb green" id="c_acc" aria-label="Accept">${CALL.video?'▶':'✆'}</button>`:`<button class="cb ${CALL.muted?'on':''}" id="c_mute" aria-label="Mute">${CALL.muted?'Unmute':'Mute'}</button>${CALL.video?`<button class="cb ${CALL.camOff?'on':''}" id="c_cam" aria-label="Camera">${CALL.camOff?'Cam on':'Cam off'}</button><button class="cb" id="c_flip" aria-label="Switch camera">Flip</button>`:''}<button class="cb red" id="c_end" aria-label="End call">✕</button>`}</div></div>`;
  if($('#c_acc'))$('#c_acc').onclick=acceptCall;if($('#c_dec'))$('#c_dec').onclick=()=>rejectCall();if($('#c_end'))$('#c_end').onclick=()=>endCall('Call ended');
  if($('#c_mute'))$('#c_mute').onclick=()=>{CALL.muted=!CALL.muted;CALL.stream.getAudioTracks().forEach(t=>t.enabled=!CALL.muted);overlay()};
  if($('#c_cam'))$('#c_cam').onclick=()=>{CALL.camOff=!CALL.camOff;CALL.stream.getVideoTracks().forEach(t=>t.enabled=!CALL.camOff);overlay()};
  if($('#c_flip'))$('#c_flip').onclick=flipCam;
  attachRemote();clearInterval(CALL.tick);if(CALL.state==='connected'){CALL.tick=setInterval(()=>{const e=$('#cst');if(e&&CALL&&CALL.t0)e.textContent='Connected · '+fmtDur(Math.round((Date.now()-CALL.t0)/1000))},500)}}

/* ---------- photos, voice notes, typing ---------- */
const MEDIA_KEEP=24;
function pruneMedia(){const all=[];for(const k in cfg().threads)cfg().threads[k].msgs.forEach(m=>{if(m.meta&&m.meta.data)all.push(m)});all.sort((a,b)=>b.ts-a.ts);all.slice(MEDIA_KEEP).forEach(m=>{delete m.meta.data;m.meta.gone=true})}
function sendMedia(key,kind,data,extra,caption){const t=thread(key);const m={id:uid(),from:me(),name:S.user.name,text:caption||(kind==='image'?'Photo':'Voice note'),ts:Date.now(),meta:{kind,data,...extra},status:'queued'};t.msgs.push(m);pruneMedia();save();if(live())transmit(key,m);if(X.tab()==='chat')rerender();return m}
function pickImage(key){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>{const f=i.files[0];if(!f)return;const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,900/Math.max(im.width,im.height));c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);let q=.7,d=c.toDataURL('image/jpeg',q);while(d.length>230000&&q>.3){q-=.1;d=c.toDataURL('image/jpeg',q)}sendMedia(key,'image',d,{w:c.width,h:c.height})};im.src=URL.createObjectURL(f)};i.click()}
let REC=null;
async function recToggle(key){if(REC){REC.stop();return}
  if(!window.MediaRecorder)return toast('Voice notes are not supported on this device',1);
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return toast('Microphone not available or not allowed',1)}
  const chunks=[];const mr=new MediaRecorder(st);const t0=Date.now();REC={stop:()=>{if(mr.state!=='inactive')mr.stop()},key};
  mr.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  mr.onstop=()=>{st.getTracks().forEach(t=>t.stop());clearTimeout(REC&&REC.to);const dur=Math.round((Date.now()-t0)/1000),k=REC.key;REC=null;const blob=new Blob(chunks,{type:mr.mimeType||'audio/webm'});
    if(dur<1){rerender();return}const fr=new FileReader();fr.onload=()=>{if(fr.result.length>380000){toast('Voice note too long. Keep it under 45 seconds.',1);rerender();return}sendMedia(k,'audio',fr.result,{dur})};fr.readAsDataURL(blob)};
  mr.start();REC.to=setTimeout(()=>REC&&REC.stop(),45000);rerender()}
let typingT=null,lastTypingSent=0;const typingFrom={};
function sendTyping(key){if(!live()||!key.startsWith('u:')||Date.now()-lastTypingSent<2500)return;lastTypingSent=Date.now();ws.send(JSON.stringify({t:'typing',to:key}))}
function onTyping(from){typingFrom[from]=Date.now();setTimeout(()=>{if(UI.thread==='u:'+from&&X.tab()==='chat'){const e=$('#typing');if(e)e.style.display=Date.now()-typingFrom[from]<3000?'block':'none'}},3100);const e=$('#typing');if(e&&UI.thread==='u:'+from)e.style.display='block'}

/* ---------- views ---------- */
function mediaHTML(m){const x=m.meta;if(x&&x.kind==='image')return x.data?`<img class="mimg" src="${x.data}" alt="Photo"><div class="bt">${m.text&&m.text!=='Photo'?esc(m.text):''}</div>`:'<div class="bt muted">Photo (no longer stored on this device)</div>';if(x&&x.kind==='audio')return x.data?`<audio class="maud" controls preload="none" src="${x.data}"></audio><div class="bt" style="font-size:12px;color:#666">Voice note · ${fmtDur(x.dur||0)}</div>`:'<div class="bt muted">Voice note (no longer stored)</div>';return`<div class="bt">${esc(m.text).replace(/\n/g,'<br>')}</div>`}
const lastOf=t=>t.msgs.filter(m=>!m.sys).slice(-1)[0]||t.msgs.slice(-1)[0];
const tick=m=>m.from!==me()?'':({queued:'<span class="tk q" title="Waiting for a connection">⏱</span>',sending:'<span class="tk q">⏱</span>',sent:'<span class="tk">✓</span>',delivered:'<span class="tk">✓✓</span>',read:'<span class="tk rd">✓✓</span>',failed:'<span class="tk f">!</span>'}[m.status]||'');
const connPill=()=>({on:pill('Messaging connected','ok'),connecting:pill('Connecting…','info'),retry:pill('Reconnecting…','warn'),denied:pill('Access code refused','bad'),error:pill('Cannot reach service','bad'),off:hasServer()?pill('Not connected','warn'):pill('No messaging service set','warn')}[conn]||'');
function view(){const t=UI.thread;if(t)return viewThread(t);
  const seg=`<div class="seg">${[['chats','Chats'],['contacts','Contacts'],['dial','Dial']].map(([k,l])=>`<button data-csub="${k}" class="${UI.sub===k?'on':''}">${l}</button>`).join('')}</div>`;
  let b='';
  if(UI.sub==='chats')b=viewChats();else if(UI.sub==='contacts')b=viewContacts();else b=viewDial();
  return`<h1>Messages</h1><div class="row nb" style="margin:2px 0 10px">${connPill()}<small class="muted">Phone, SMS and WhatsApp always work</small></div>${seg}${b}`}
function viewChats(){const T=cfg().threads;if(!T['ch:COMMAND'])thread('ch:COMMAND','GoldBod Command Centre');
  const keys=Object.keys(T).sort((a,b)=>(a==='ch:COMMAND'?-1:b==='ch:COMMAND'?1:((lastOf(T[b])||{}).ts||0)-((lastOf(T[a])||{}).ts||0)));
  return`<div class="threads">${keys.map(k=>{const t=T[k],l=lastOf(t),nm=peerName(k),u=k.startsWith('u:')?userOf(k.slice(2)):null;return`<button class="thr" data-th="${k}"><div class="av">${k==='ch:COMMAND'?'⚑':esc(nm[0].toUpperCase())}${u&&u.online?'<i class="on"></i>':''}</div><div class="tb"><b>${esc(nm)}</b><small>${l?(l.from===me()?'You: ':'')+(l.meta&&l.meta.kind==='image'?'📷 Photo':l.meta&&l.meta.kind==='audio'?'🎤 Voice note':esc(l.text.slice(0,48))):'No messages yet'}</small></div><div class="tr"><small>${l?new Date(l.ts).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):''}</small>${t.unread?`<b class="bdg">${t.unread}</b>`:''}</div></button>`}).join('')}</div>
  ${!hasServer()?`<div class="card"><b>No messaging service set</b><div class="tiny">In-app chat and voice calls need the SikaTrace messaging service. Add its address in More, Messaging service. Until then you can call, text and WhatsApp any number from Contacts or Dial.</div></div>`:''}
  <button class="btn dk" data-csub="contacts">New message</button>`}
function actionBtns(c){const ph=c.phone;return`<div class="acts">${c.chat?`<button class="ab" data-chat="${c.chat}" data-nm="${esc(c.name)}">Chat</button>`:''}${c.voice&&c.online?`<button class="ab" data-vc="${c.voice}" data-nm="${esc(c.name)}">Voice</button><button class="ab" data-vv="${c.voice}" data-nm="${esc(c.name)}">Video</button>`:''}${ph?`<button class="ab" data-ph="${esc(ph)}">Call</button><button class="ab wa" data-wa="${esc(ph)}">WhatsApp</button><button class="ab" data-sms="${esc(ph)}">SMS</button>`:''}</div>`}
function viewContacts(){const dir=directory(),q=(UI.q||'').toLowerCase();
  const people=roster.filter(u=>u.id!==me()).map(u=>({key:'u:'+u.id,name:u.name,sub:u.role+' · '+(u.online?'online':'offline'),phone:u.phone,chat:'u:'+u.id,voice:u.id,online:u.online}));
  const all=[...people,...dir.map(d=>({...d,chat:d.channel?d.key:'',}))].filter(c=>!q||(c.name+c.sub).toLowerCase().includes(q));
  return`<input id="c_q" placeholder="Search name or role" value="${esc(UI.q||'')}">${all.length?all.map(c=>`<div class="card ct"><div class="row nb"><div class="av">${c.channel?'⚑':esc(c.name[0].toUpperCase())}${c.online?'<i class="on"></i>':''}</div><div style="flex:1"><b>${esc(c.name)}</b><br><small class="muted">${esc(c.sub)}${c.phone?' · '+esc(prettyNum(c.phone)):''}${c.demo?' · demo number':''}</small></div></div>${actionBtns(c)}</div>`).join(''):'<p class="muted">No matches.</p>'}
  <div class="card"><b>Save a number</b><div class="tiny">Add anyone you work with. You can then call, text or WhatsApp them from here.</div><input id="n_name" placeholder="Name"><input id="n_phone" type="tel" inputmode="tel" placeholder="024 123 4567" style="margin-top:8px"><button class="btn dk sm" id="n_save">Save</button></div>`}
function viewDial(){return`<div class="card"><label for="d_num">Phone number</label><input id="d_num" type="tel" inputmode="tel" placeholder="024 123 4567 or +233 24 123 4567" value="${esc(UI.num||'')}"><div class="tiny">Ghana numbers starting with 0 are sent as +233.</div>
  <label for="d_msg">Message (optional)</label><textarea id="d_msg" rows="3" placeholder="Type a message to send by SMS or WhatsApp">${esc(UI.msg||'')}</textarea>
  <div class="acts big"><button class="ab" id="d_call">Call</button><button class="ab wa" id="d_wa">WhatsApp</button><button class="ab" id="d_sms">SMS</button></div>
  <div class="tiny">Call, SMS and WhatsApp open your phone's own apps with the number and message filled in. Press send there.</div></div>`}
function viewThread(key){const t=thread(key),nm=peerName(key),u=key.startsWith('u:')?userOf(key.slice(2)):null,ph=key==='ch:COMMAND'?(CFG.commandPhone||'+233 30 000 0100'):(u&&u.phone)||(t.phone||'');
  setTimeout(()=>{const s=$('#msgs');if(s)s.scrollTop=s.scrollHeight},0);
  return`<div class="thead"><button class="back" id="t_back" aria-label="Back">‹</button><div class="av">${key==='ch:COMMAND'?'⚑':esc(nm[0].toUpperCase())}${u&&u.online?'<i class="on"></i>':''}</div><div style="flex:1"><b>${esc(nm)}</b><br><small class="muted">${key==='ch:COMMAND'?'All field staff and the command desk':u?(u.online?'online':'offline'):'Direct chat'}</small></div></div>
  <div class="acts tact">${key.startsWith('u:')?`<button class="ab" data-vc="${key.slice(2)}" data-nm="${esc(nm)}">Voice call</button><button class="ab" data-vv="${key.slice(2)}" data-nm="${esc(nm)}">Video call</button>`:''}${ph?`<button class="ab" data-ph="${esc(ph)}">Call</button><button class="ab wa" data-wa="${esc(ph)}">WhatsApp</button><button class="ab" data-sms="${esc(ph)}">SMS</button>`:''}</div>
  <div id="msgs" class="msgs">${t.msgs.length?t.msgs.map(m=>m.sys?`<div class="sysm">${esc(m.text)} · ${D(m.ts)}</div>`:`<div class="bub ${m.from===me()?'me':'them'}">${m.from!==me()&&key.startsWith('ch:')?`<b class="who">${esc(m.name||m.from)}</b>`:''}${mediaHTML(m)}<div class="bm">${new Date(m.ts).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})} ${tick(m)}</div></div>`).join(''):'<p class="muted center">No messages yet. Say hello.</p>'}</div>
  <div id="typing" class="typing" style="display:none">typing…</div><div class="compose"><button class="ab" id="t_img" aria-label="Send a photo">📷</button><button class="ab" id="t_loc" aria-label="Share my location">⌖</button><textarea id="t_in" rows="1" placeholder="Message">${esc(UI.draft||'')}</textarea><button class="send" id="t_send" aria-label="Send">➤</button><button class="send mic ${REC?'rec':''}" id="t_mic" aria-label="${REC?'Stop and send voice note':'Record voice note'}">${REC?'■':'🎤'}</button></div>`}

function bind(){
  $$('[data-csub]').forEach(b=>b.onclick=()=>{UI.sub=b.dataset.csub;render()});
  $$('[data-th]').forEach(b=>b.onclick=()=>{UI.thread=b.dataset.th;markRead(UI.thread);render()});
  $$('[data-chat]').forEach(b=>b.onclick=()=>{const k=b.dataset.chat;thread(k,b.dataset.nm);UI.thread=k;markRead(k);render()});
  $$('[data-ph]').forEach(b=>b.onclick=()=>phoneCall(b.dataset.ph));
  $$('[data-wa]').forEach(b=>b.onclick=()=>whatsapp(b.dataset.wa,''));
  $$('[data-sms]').forEach(b=>b.onclick=()=>sendSms(b.dataset.sms,''));
  $$('[data-vc]').forEach(b=>b.onclick=()=>startCall(b.dataset.vc,b.dataset.nm,false));$$('[data-vv]').forEach(b=>b.onclick=()=>startCall(b.dataset.vv,b.dataset.nm,true));
  if($('#c_q'))$('#c_q').oninput=e=>{UI.q=e.target.value;const p=e.target.selectionStart;render();const i=$('#c_q');i.focus();i.setSelectionRange(p,p)};
  if($('#n_save'))$('#n_save').onclick=()=>{const n=$('#n_name').value.trim(),p=$('#n_phone').value.trim();if(!n||e164(p).length<8)return toast('Enter a name and a valid number',1);cfg().custom.push({name:n,phone:p});save();render();toast('Saved')};
  if($('#d_call')){const v=()=>{UI.num=$('#d_num').value;UI.msg=$('#d_msg').value;return[UI.num,UI.msg]};$('#d_call').onclick=()=>phoneCall(v()[0]);$('#d_wa').onclick=()=>{const[a,b]=v();whatsapp(a,b)};$('#d_sms').onclick=()=>{const[a,b]=v();sendSms(a,b)}}
  if($('#t_back'))$('#t_back').onclick=()=>{UI.thread=null;render()};
  if($('#t_send')){const go=()=>{const i=$('#t_in'),v=i.value;if(!v.trim())return;i.value='';UI.draft='';sendText(UI.thread,v,undefined,peerName(UI.thread));setTimeout(()=>{const n=$('#t_in');n&&n.focus()},50)};$('#t_send').onclick=go;$('#t_in').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();go()}};
    $('#t_in').oninput=e=>{UI.draft=e.target.value;sendTyping(UI.thread);e.target.style.height='auto';e.target.style.height=Math.min(120,e.target.scrollHeight)+'px'};
    $('#t_img').onclick=()=>pickImage(UI.thread);$('#t_mic').onclick=()=>recToggle(UI.thread);$('#t_loc').onclick=()=>{const send=(la,lo,src)=>sendText(UI.thread,'My location ('+src+'): https://maps.google.com/?q='+la.toFixed(5)+','+lo.toFixed(5),{lat:la,lon:lo});if(!navigator.geolocation)return toast('No GPS',1);navigator.geolocation.getCurrentPosition(p=>send(p.coords.latitude,p.coords.longitude,'GPS'),()=>toast('Could not get your location',1),{enableHighAccuracy:true,timeout:8000})}}}

/* ---------- share bar used by other screens ---------- */
const SH={};let shn=0;
function shareHTML(text,title){const id='s'+(++shn);SH[id]=text;return`<div class="card sharebar"><b>${esc(title||'Alert and share')}</b><div class="acts big"><button class="ab" data-sh="${id}" data-via="chat">Command centre</button><button class="ab wa" data-sh="${id}" data-via="wa">WhatsApp</button><button class="ab" data-sh="${id}" data-via="sms">SMS</button></div></div>`}
function bindShare(){$$('[data-sh]').forEach(b=>b.onclick=()=>{const t=SH[b.dataset.sh],v=b.dataset.via,cp=CFG.commandPhone||'+233 30 000 0100';
  if(v==='chat'){sendText('ch:COMMAND',t,undefined,'GoldBod Command Centre');toast(live()?'Sent to the command centre':hasServer()?'Saved. Sends when you are online':'Saved in the demo thread')}
  else if(v==='wa')whatsapp(cp,t);else sendSms(cp,t)})}
const unread=()=>Object.values(cfg().threads).reduce((s,t)=>s+(t.unread||0),0);
function openThread(k){UI.thread=k;UI.sub='chats'}
return{raw,lookup,view,bind,connect,disconnect,unread,shareHTML,bindShare,sendText,phoneCall,sendSms,whatsapp,e164,state:()=>conn,live,cfg,hasServer,reset:()=>{UI.thread=null},openThread,call:startCall,dbg:()=>CALL&&CALL.pc?{c:CALL.pc.connectionState,i:CALL.pc.iceConnectionState,g:CALL.pc.iceGatheringState,s:CALL.pc.signalingState,st:CALL.state}:CALL?{st:CALL.state}:null,get callState(){return CALL&&CALL.state}}
};

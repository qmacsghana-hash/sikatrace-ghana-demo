// SikaTrace messaging service: chat, delivery receipts, offline delivery and call signalling (WebRTC).
// Run:  SIKA_CODE=2027 PORT=8080 node server.js     Put it behind HTTPS (wss://) for phones.
const {WebSocketServer}=require('ws'),http=require('http'),fs=require('fs'),path=require('path');
const PORT=+process.env.PORT||8080,CODE=process.env.SIKA_CODE||'2027',FILE=process.env.DATA_FILE||path.join(__dirname,'data.json');
let DB={users:{},msgs:[]};try{DB=JSON.parse(fs.readFileSync(FILE,'utf8'))}catch(e){}
let dirty=false;const persist=()=>{dirty=true};setInterval(()=>{if(dirty){dirty=false;try{fs.writeFileSync(FILE,JSON.stringify(DB))}catch(e){}}},2000);
const conns=new Map(); // id -> Set(ws)
const send=(ws,o)=>{if(ws.readyState===1)ws.send(JSON.stringify(o))};
const toUser=(id,o)=>{const s=conns.get(id);if(!s||!s.size)return false;s.forEach(w=>send(w,o));return true};
const roster=()=>Object.values(DB.users).map(u=>({id:u.id,name:u.name,role:u.role,phone:u.phone,online:conns.has(u.id)&&conns.get(u.id).size>0,seen:u.seen}));
const bcastRoster=()=>{const r=roster();for(const [,s] of conns)s.forEach(w=>send(w,{t:'roster',users:r}))};
// channel members: everyone (command channel)
const members=ch=>ch==='ch:COMMAND'?Object.keys(DB.users):[];
const server=http.createServer((req,res)=>{if(req.url==='/health'){res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({ok:true,users:Object.keys(DB.users).length,online:[...conns.keys()].length}))}res.writeHead(200,{'content-type':'text/plain'});res.end('SikaTrace messaging service\n')});
const wss=new WebSocketServer({server,maxPayload:1024*1024});
wss.on('connection',ws=>{let me=null;ws.isAlive=true;ws.on('pong',()=>ws.isAlive=true);
  ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}
    if(!me){if(m.t!=='hello')return;if(String(m.code)!==CODE){send(ws,{t:'error',why:'Wrong access code'});return ws.close()}
      if(!m.id||!/^[\w.-]{2,40}$/.test(m.id)){send(ws,{t:'error',why:'Bad user id'});return ws.close()}
      me=m.id;const u=DB.users[me]||(DB.users[me]={id:me});Object.assign(u,{name:String(m.name||me).slice(0,60),role:String(m.role||'').slice(0,20),phone:String(m.phone||'').slice(0,24),seen:Date.now()});persist();
      if(!conns.has(me))conns.set(me,new Set());conns.get(me).add(ws);
      // everything addressed to me or to channels since m.since, and my own sent messages (for a new device)
      const since=+m.since||0;const hist=DB.msgs.filter(x=>x.ts>since&&(x.to==='u:'+me||x.from===me||(x.to.startsWith('ch:')&&members(x.to).includes(me))));
      send(ws,{t:'welcome',id:me,users:roster(),history:hist.slice(-500),now:Date.now()});
      // mark pending direct messages delivered
      DB.msgs.filter(x=>x.to==='u:'+me&&!x.delivered).forEach(x=>{x.delivered=true;toUser(x.from,{t:'status',id:x.id,status:'delivered',by:me})});persist();bcastRoster();return}
    const u=DB.users[me];u.seen=Date.now();
    if(m.t==='msg'){const msg={id:String(m.id).slice(0,40),from:me,fromName:u.name,to:String(m.to),text:String(m.text||'').slice(0,4000),ts:Date.now(),meta:m.meta&&typeof m.meta==='object'&&JSON.stringify(m.meta).length<450000?m.meta:undefined};
      if(DB.msgs.some(x=>x.id===msg.id)){send(ws,{t:'status',id:msg.id,status:'sent'});return}
      if(msg.to.startsWith('u:')){const dst=msg.to.slice(2);if(!DB.users[dst]){send(ws,{t:'status',id:msg.id,status:'failed',why:'Unknown user'});return}
        const ok=toUser(dst,{t:'msg',msg});msg.delivered=ok;DB.msgs.push(msg);send(ws,{t:'status',id:msg.id,status:'sent',ts:msg.ts});if(ok)send(ws,{t:'status',id:msg.id,status:'delivered',by:dst});
        conns.get(me).forEach(w=>{if(w!==ws)send(w,{t:"msg",msg,echo:true})})}
      else if(msg.to.startsWith('ch:')){DB.msgs.push(msg);send(ws,{t:'status',id:msg.id,status:'sent',ts:msg.ts});members(msg.to).forEach(id=>{if(id!==me)toUser(id,{t:'msg',msg})})}
      persist();if(DB.msgs.length>3000)DB.msgs=DB.msgs.slice(-1500);DB.msgs.slice(0,-300).forEach(x=>{if(x.meta&&x.meta.data)delete x.meta.data})}
    else if(m.t==='read'){const x=DB.msgs.find(q=>q.id===m.id);if(x&&x.to==='u:'+me){x.read=true;toUser(x.from,{t:'status',id:x.id,status:'read',by:me});persist()}}
    else if(m.t==='call'){const dst=String(m.to||'').replace(/^u:/,'');const ok=toUser(dst,{t:'call',from:me,fromName:u.name,k:m.k,cid:m.cid,data:m.data});if(!ok&&m.k==='invite')send(ws,{t:'call',from:dst,k:'unavailable',cid:m.cid})}
    else if(m.t==='typing'){const dst=String(m.to||'').replace(/^u:/,'');toUser(dst,{t:'typing',from:me})}
    else if(m.t==='ping')send(ws,{t:'pong'})});
  ws.on('close',()=>{if(me&&conns.has(me)){conns.get(me).delete(ws);if(!conns.get(me).size){conns.delete(me);if(DB.users[me])DB.users[me].seen=Date.now();bcastRoster()}}})});
setInterval(()=>wss.clients.forEach(w=>{if(!w.isAlive)return w.terminate();w.isAlive=false;w.ping()}),25000);
server.listen(PORT,()=>console.log('SikaTrace messaging service on :'+PORT));

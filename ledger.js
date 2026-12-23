/* SikaTrace Ghana demo ledger: a small permissioned-style chain using the real Web Crypto API.
   Hash: SHA-256. Signatures: ECDSA P-256. All data is invented. */
(function(){
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const unhex=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
async function sha256(s){return hex(await crypto.subtle.digest('SHA-256',typeof s==='string'?enc.encode(s):s))}
function canon(o){if(o===null||typeof o!=='object')return JSON.stringify(o);if(Array.isArray(o))return'['+o.map(canon).join(',')+']';return'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'}
async function newKey(){const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);const pub=hex(await crypto.subtle.exportKey('raw',k.publicKey));return{priv:k.privateKey,pubKey:k.publicKey,pub}}
async function sign(priv,msg){return hex(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},priv,enc.encode(msg)))}
async function importPub(pubHex){return crypto.subtle.importKey('raw',unhex(pubHex),{name:'ECDSA',namedCurve:'P-256'},true,['verify'])}
async function verify(pubHex,msg,sigHex){try{return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},await importPub(pubHex),unhex(sigHex),enc.encode(msg))}catch(e){return false}}
async function merkle(hs){if(!hs.length)return await sha256('');let l=hs.slice();while(l.length>1){const n=[];for(let i=0;i<l.length;i+=2)n.push(await sha256(l[i]+(l[i+1]||l[i])));l=n}return l[0]}
class Ledger{
  constructor(){this.blocks=[];this.actors={};this.listeners=[]}
  async init(){
    const defs=[['AGT-0417','Agent K. Mensah (Tier 2 buyer)'],['AGT-0231','Agent A. Boateng (Tier 1 buyer)'],['REF-02','Accra Gold Refinery operator'],['GB-OPS','GoldBod operations'],['MC-REG','Minerals Commission registry'],['CUS-01','Customs officer, KIA'],['TRK-01','Transport operator system'],['TF-01','Joint task force checkpoint'],['SAT-01','Satellite analytics service']];
    for(const [id,name] of defs){const k=await newKey();this.actors[id]={id,name,key:k,pub:k.pub}}
    this.blocks=[];await this._append([],'GENESIS');
  }
  async _append(txs,note){
    const prev=this.blocks.length?this.blocks[this.blocks.length-1].hash:'0'.repeat(64);
    const m=await merkle(txs.map(t=>t.txhash));
    const b={height:this.blocks.length,prev,merkle:m,time:Date.now()+this.blocks.length,txs,note:note||''};
    b.hash=await sha256(canon({height:b.height,prev:b.prev,merkle:b.merkle,time:b.time}));
    this.blocks.push(b);this.listeners.forEach(f=>f(b));return b;
  }
  async submit(type,payload,actorId,now){
    const a=this.actors[actorId];const ts=now||Date.now();
    const body={type,payload,actor:actorId,ts};
    const txhash=await sha256(canon(body));
    const sig=await sign(a.key.priv,txhash);
    const tx={...body,txhash,sig,id:txhash.slice(0,10)};
    return this._append([tx]);
  }
  async verifyChain(){
    let prev='0'.repeat(64);const issues=[];
    for(const b of this.blocks){
      if(b.prev!==prev)issues.push({h:b.height,why:'Previous-hash link broken'});
      const hs=[];
      for(const t of b.txs){
        const th=await sha256(canon({type:t.type,payload:t.payload,actor:t.actor,ts:t.ts}));
        if(th!==t.txhash)issues.push({h:b.height,why:'Transaction content does not match its hash'});
        const ok=await verify(this.actors[t.actor].pub,t.txhash,t.sig);if(!ok)issues.push({h:b.height,why:'Signature invalid'});
        hs.push(t.txhash)}
      const m=await merkle(hs);if(m!==b.merkle)issues.push({h:b.height,why:'Merkle root mismatch'});
      const bh=await sha256(canon({height:b.height,prev:b.prev,merkle:b.merkle,time:b.time}));
      if(bh!==b.hash)issues.push({h:b.height,why:'Block hash mismatch'});
      prev=b.hash}
    return{ok:issues.length===0,issues};
  }
  events(){return this.blocks.flatMap(b=>b.txs.map(t=>({...t,height:b.height,bhash:b.hash})))}
}
window.SK={sha256,canon,newKey,sign,verify,hex,Ledger,merkle};
})();

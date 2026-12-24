// copies the web app (../app) into www/ for Capacitor
const fs=require('fs'),path=require('path');const src=path.join(__dirname,'..','..','app'),dst=path.join(__dirname,'..','www');
const skip=new Set(['node_modules','t.py','t2.py','package.json','package-lock.json','sw.js']);
fs.rmSync(dst,{recursive:true,force:true});fs.mkdirSync(dst,{recursive:true});
for(const f of fs.readdirSync(src)){if(skip.has(f)||/\.(png|mjpeg)$/.test(f)&&!/^icon-/.test(f)||/^(m_|c_|bcs|label|ref)/.test(f))continue;fs.copyFileSync(path.join(src,f),path.join(dst,f))}
console.log('www:',fs.readdirSync(dst).join(' '));

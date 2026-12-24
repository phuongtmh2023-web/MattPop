import {chromium} from 'playwright-core';
import http from 'http';import fs from 'fs';
const R=new URL('..',import.meta.url).pathname.replace(/\/$/,'');const mt={js:'text/javascript',html:'text/html',jpg:'image/jpeg',css:'text/css'};
export const srv=http.createServer((q,s)=>{const f=R+(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]);try{const b=fs.readFileSync(f);s.setHeader('content-type',mt[f.split('.').pop()]||'');s.end(b)}catch{s.statusCode=404;s.end()}}).listen(0);
export const url='http://localhost:'+srv.address().port+'/';
export const open=async(w,h)=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium',proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost'}:undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const c=await b.newContext({viewport:{width:w,height:h},ignoreHTTPSErrors:false});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|favicon|404/.test(m.text())&&console.log('CON',m.text().slice(0,600)));return[b,p]};

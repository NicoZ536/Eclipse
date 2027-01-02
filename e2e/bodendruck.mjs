/**
 * Vorabdruck des Bodens in Bewegung (src/render/environment/groundPrint.ts): geht denselben Weg einmal ohne und einmal mit ihm und legt die Bilder nach <ordner>/alt und <ordner>/neu. Uhr und Bewegung stehen, verschieden ist nur der Boden.
 * Mit Druck entsteht das Fenster am Anfang, danach kommen wie im Spiel je Bild höchstens zwei Kacheln dazu. Zum Vergleichen: Abstand beider Reihen und je Reihe die zweite Differenz über drei Bilder (Flimmern).
 *   node e2e/bodendruck.mjs <ordner außerhalb des Arbeitsbaums> <gebiet> [bilder 18] [schritt in m 0.18] [dichte 2.25] [stufe high] [schärfe 1]
 */
import { chromium, draussen } from './browser.mjs';
import { createServer } from 'vite'; import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
const [,, out, reg, N = '18', step = '0.18', dpr = '2.25', q = 'high', scharf = '1'] = process.argv; if (!reg || !draussen(out)) { console.log('Ordner außerhalb des Arbeitsbaums und Gebiet angeben'); process.exit(1); }
const cacheDir=`node_modules/.vite-gang-${process.pid}`, s=await createServer({configFile:'vite.config.ts',server:{port:0,host:'127.0.0.1',hmr:false,watch:null},cacheDir,logLevel:'error'}); await s.listen(); for(const k of ['alt','neu']) mkdirSync(`${out}/${k}`,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}), p=await b.newPage({viewport:{width:852,height:393},deviceScaleFactor:+dpr}); p.setDefaultTimeout(0); p.on('pageerror',(e)=>console.log('F',e.message.slice(0,300)));
await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/environment.html?region=${reg}&seed=7&real&q=${q}`); await p.waitForFunction(()=>window.__dev);
await p.evaluate(()=>{ const m=__dev.map, a=m.spawn, c=m.rooms[1]??{x:a.x+10,z:a.z+10}, d=Math.hypot(c.x-a.x,c.z-a.z)||1; window.__w={a,x:(c.x-a.x)/d,z:(c.z-a.z)/d}; __dev.look([a.x,a.z],1,0,40); });
for(const k of ['alt','neu']) for(let i=-1;i<+N;i++){ const u=await p.evaluate(([off,i,st,SCHARF])=>{ const r=__dev.render,g=r.env.print; g.off=off; if(i<0) g.forget(); if(SCHARF!==1){ r.gov.scale=SCHARF; r.resize(); } const d=2+Math.max(0,i)*st; __dev.look([__w.a.x+__w.x*d,__w.a.z+__w.z*d],1,0,0); r.u.uTime.value=50+i/60; if(i<0) g.print(r.gl,999); __dev.step(1,0); window.__fehlt=off?0:Math.max(window.__fehlt??0,g.missing); return document.getElementById('game').toDataURL('image/png'); },[k==='alt',i,+step,+scharf]); if(i>=0) writeFileSync(`${out}/${k}/${String(i).padStart(2,'0')}.png`,Buffer.from(u.slice(22),'base64')); }
console.log('höchstens fehlende Kacheln', await p.evaluate(()=>window.__fehlt)); await b.close(); await s.close(); rmSync(cacheDir,{recursive:true,force:true}); process.exit(0);

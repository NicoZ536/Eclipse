// Öffnet den Editor, führt Schritte aus und macht ein Bild: node e2e/editor-bild.mjs <ziel.png> [befehl …] (Adresse über URL=, Größe über W= und H=)
import { RUHIG } from './editor-adresse.mjs';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [ziel, ...befehle] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +(process.env.W ?? 1600), height: +(process.env.H ?? 950) } }); const msg = []; p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') msg.push(m.type() + ': ' + m.text().slice(0, 300)); }); p.on('pageerror', (e) => msg.push('PAGE ' + (e.stack ?? e.message).slice(0, 500)));
await p.goto(RUHIG); await p.waitForFunction(() => window.__editor?.game?.kit, null, { timeout: 120000 }).catch((e) => msg.push('WARTEN ' + e.message));
for (const c of befehle) { if (/^\d+$/.test(c)) await p.waitForTimeout(+c); else { const r = await p.evaluate(async (c) => { try { const f = c.startsWith('js:') ? await (0, eval)(`(async(e)=>{${c.slice(3)}})`)(window.__editor) : await window.__editor.commands.line(c); return JSON.stringify(f)?.slice(0, 1500); } catch (e) { return 'FEHLER ' + e.message; } }, c); console.log(c.slice(0, 80), '→', r); } }
await p.waitForTimeout(600); await p.screenshot({ path: ziel }); console.log([...new Set(msg)].slice(0, 15).join('\n')); await b.close();

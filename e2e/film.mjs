/**
 * Entwicklerwerkzeug: Standbilder des Films als Kontaktbogen.
 * node e2e/film.mjs <ziel.png> --t 1,2.5,4 [--film laterne|k_woods|…] [--size 852x393] [--dpr 1] [--q high] [--cls shade] [--gruppe 4] [--schrift 1.3] [--cols 5] [--tile 300] [--einzeln ordner (jedes Bild für sich, in voller Größe)] [--dicht 1 (statt --t: Anfang und Ende jeder Einstellung und dazwischen alle n Sekunden)] [--bogen 20 (so viele Bilder je Bogen: ziel-1.png, ziel-2.png …)]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const [width, height] = opt('size', '1280x720').split('x').map(Number), times = opt('t', '1').split(',').map(Number), cols = +opt('cols', Math.min(5, times.length)), tile = +opt('tile', Math.round(width / (width > height ? 2.6 : 1.2)));
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1') }); page.setDefaultTimeout(400000);
page.on('pageerror', (e) => console.log('Fehler:', e.message.slice(0, 600))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log(m.type(), m.text().slice(0, 1200)); });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/film.html?film=${opt('film', 'kette')}&q=${opt('q', 'high')}&cls=${opt('cls', 'guardian')}${opt('gruppe') ? '&gruppe=' + opt('gruppe') : ''}${opt('schrift') ? '&schrift=' + opt('schrift') : ''}`); await page.waitForFunction(() => window.__ready !== undefined, null, { timeout: 300000 }); console.log('Aufbau ms', await page.evaluate(() => window.__ready));
const each = opt('einzeln', ''); if (each) mkdirSync(each, { recursive: true });
if (opt('dicht')) { const cuts = await page.evaluate(async (id) => { const late = await import('/src/film/late.ts'), script = await import('/src/film/script.ts'); await late.whenScript(id); return script.SCRIPTS[id].cuts.map((c) => [c.at, c.dur]); }, opt('film', 'kette')), gap = +opt('dicht'); times.length = 0; for (const [at, dur] of cuts) { const n = Math.max(1, Math.round((dur - 0.2) / gap)); for (let i = 0; i <= n; i++) times.push(+(at + 0.1 + ((dur - 0.2) * i) / n).toFixed(2)); } }
const shots = []; for (const t of times) { const p = await page.evaluate((x) => window.__still(x), t); shots.push((await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')); if (each) writeFileSync(`${each}/${opt('film', 'kette')}-${t.toFixed(2).padStart(6, '0')}.jpg`, Buffer.from(shots.at(-1), 'base64')); console.log(t, JSON.stringify(p)); if (a.includes('--cost')) console.log((await page.evaluate(() => window.__cost())).join('\n')); }
const h = Math.round((tile * height) / width), per = +opt('bogen', shots.length);
for (let b = 0; b * per < shots.length; b++) {
  const part = shots.slice(b * per, (b + 1) * per), sheet = await browser.newPage({ viewport: { width: cols * (tile + 4), height: Math.ceil(part.length / cols) * (h + 4) } });
  await sheet.setContent(`<body style="margin:0;background:#888;display:flex;flex-wrap:wrap;font:12px monospace">${part.map((s, i) => `<div style="position:relative;margin:2px"><img src="data:image/jpeg;base64,${s}" width=${tile} height=${h} style="display:block"><b style="position:absolute;left:3px;top:2px;color:#fff;background:#0008">${times[b * per + i]}</b></div>`).join('')}</body>`); await sheet.waitForTimeout(200); await sheet.screenshot({ path: opt('bogen') ? a[0].replace(/(\.\w+)$/, `-${b + 1}$1`) : a[0] }); await sheet.close();
}
await browser.close(); await server.close();

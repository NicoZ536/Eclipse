/** Entwicklerwerkzeug: spielt den Film über die Adresse wirklich ab, misst Bildschritte und Ton, macht Bilder. node e2e/filmlauf.mjs <ordner> [--film laterne] [--size 393x852] [--skip 5] [--shots 5,10] [--q low] */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const [width, height] = opt('size', '393x852').split('x').map(Number), shots = opt('shots', '').split(',').filter(Boolean).map(Number), film = opt('film', 'kette');
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] });
const page = await browser.newPage({ viewport: { width, height } }); page.setDefaultTimeout(200000); page.on('pageerror', (e) => console.log('Fehler:', e.message.slice(0, 400))); page.on('console', (m) => { if (/Film|Fehler|fehlt/i.test(m.text()) || m.type() === 'error') console.log(m.type(), m.text().slice(0, 400)); });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug&film=${film}`); await page.evaluate((q) => window.__app?.updateSettings?.((s) => { s.quality = q; }), opt('q', 'low')); const b = page.getByRole('button', { name: 'Film starten' }); await b.waitFor(); await page.waitForTimeout(+opt('wait', 6000)); const t0 = Date.now(); await b.click({ force: true });
const info = () => page.evaluate(() => { const d = window.__deckNow?.(); return d && { t: +d.clock.t.toFixed(2), stage: d.stage, rolling: d.rolling, text: document.querySelector('.film-text')?.textContent }; });
for (const s of shots) { for (;;) { const i = await info(); if (!i || i.t >= s) break; await page.waitForTimeout(60); } console.log((Date.now() - t0) / 1000, JSON.stringify(await info())); await page.screenshot({ path: `${a[0]}/lauf_${film}_${s}.png` }); }
if (opt('skip')) { await page.waitForTimeout(+opt('skip') * 1000); console.log('vor dem Halten', JSON.stringify(await info())); await page.keyboard.down('Space'); }
await page.waitForFunction(() => window.__film, null, { timeout: +opt('max', 130) * 1000 }).catch(() => console.log('kein Ende')); console.log('Ende', await page.evaluate(() => window.__film), (Date.now() - t0) / 1000, JSON.stringify(await info()), 'Reste', await page.locator('.film').count());
await browser.close(); await server.close();

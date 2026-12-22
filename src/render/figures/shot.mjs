/** Bilder der Vorschauseite: node src/render/figures/shot.mjs <ziel.png> "<abfrage>" [ziel2.png "<abfrage2>" …] [--size 1280x800] [--dpr 3]. Nutzt einen laufenden Server aus FIG_URL oder startet Vite selbst. */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), i = a.indexOf('--size'), [width, height] = (i < 0 ? '1280x800' : a.splice(i, 2)[1]).split('x').map(Number);
const di = a.indexOf('--dpr'), dpr = di < 0 ? 1 : +a.splice(di, 2)[1];
let url = process.env.FIG_URL, server = null; if (!url) { server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen(); url = `http://127.0.0.1:${server.httpServer.address().port}`; }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (let k = 0; k < a.length; k += 2) { const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr }), err = []; page.on('pageerror', (e) => err.push(e.stack ?? e.message)); page.on('console', (m) => { if (m.type() === 'error') err.push(m.text().slice(0, 1500)); });
  await page.goto(`${url}/figures.html?dpr=${dpr}&${a[k + 1]}`); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }).catch(() => err.push('Zeitüberschreitung')); await page.evaluate(() => { document.getElementById('bar').style.display = document.getElementById('info').style.display = 'none'; }); await page.waitForTimeout(150); await page.screenshot({ path: a[k] }); console.log(a[k], JSON.stringify(await page.evaluate(() => window.__info ?? null)), err.length ? err.join('\n') : ''); bad += err.length; await page.close(); }
await browser.close(); await server?.close(); process.exit(bad ? 1 : 0);

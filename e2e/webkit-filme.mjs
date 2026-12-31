/**
 * Standbilder jedes Films in WebKit und in Chromium auf demselben Grafiktreiber, mit den Meldungen des Übersetzers. Danach lassen sich die Ordner vergleichen: node e2e/bildlast.mjs gegen <ordner>/cr <ordner>/wk
 *   [KERN=webkit SCHATTIERER=1] node e2e/webkit-filme.mjs <ordner> [film,film] [zeiten 2,6,10,14] [q medium]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
const src = readFileSync('src/contracts/film.ts', 'utf8'), ids = [...new Set([...src.slice(0, src.indexOf('export interface FilmCast')).matchAll(/'([a-z]+(?:_[a-z]+)?)'/g)].map((m) => m[1]))].concat(['kette', 'laterne']).filter((x, i, l) => l.indexOf(x) === i);
const [dir, want = 'alle', times = '2,6,10,14', q = 'medium'] = process.argv.slice(2), list = want === 'alle' ? ids : want.split(','); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: `node_modules/.vite-filme-${process.pid}`, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=' + (process.env.TREIBER ?? 'swiftshader'), '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (const film of list) {
  const page = await browser.newPage({ viewport: { width: 852, height: 393 } }), t0 = Date.now(), said = new Set(); page.on('pageerror', (e) => said.add('Fehler ' + e.message)); page.on('console', (m) => { if ((m.type() === 'error' || /Schattierer|WebGL/.test(m.text())) && !/GPU stall|GL Driver/.test(m.text())) said.add(m.text()); });
  try {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/film.html?film=${film}&q=${q}&cls=guardian`, { timeout: 120_000 }); await page.waitForFunction(() => window.__ready !== undefined, null, { timeout: 200_000 });
    for (const t of times.split(',')) { const url = await page.evaluate((x) => { window.__still(x); window.__still(x); return document.querySelector('canvas').toDataURL('image/png'); }, +t); writeFileSync(`${dir}/${film}-${t}.png`, Buffer.from(url.slice(22), 'base64')); }
  } catch (e) { said.add(e.message.slice(0, 300)); }
  if (said.size) bad++; console.log(`${said.size ? '✗' : '✓'} ${film} ${Math.round((Date.now() - t0) / 1000)} s ${[...said].slice(0, 3).join(' | ').slice(0, 500)}`); await page.close();
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);

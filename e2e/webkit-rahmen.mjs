/**
 * Doppelte Linien im Vergleich: Zellen legendärer Stücke und alle übrigen Doppelrahmen der Oberfläche, je Bildpunktdichte ein Bild.
 *   [KERN=webkit] node e2e/webkit-rahmen.mjs <ordner> [dichten, sonst 1,2,3]
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
const [dir, scales = '1,2,3'] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const k of scales.split(',').map(Number)) {
  const c = await browser.newContext({ viewport: { width: 700, height: 200 }, deviceScaleFactor: k }), p = await c.newPage(); await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 90_000 }); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60_000 });
  await p.evaluate(() => {
    const root = document.createElement('div'); root.style.cssText = 'position:fixed;inset:0;z-index:999999;background:#1d1928;display:flex;gap:14px;padding:14px;align-items:flex-start'; document.querySelector('#ui').append(root);
    root.innerHTML = ['epic', 'legendary', 'mythic', 'legendary sel'].map((q) => `<div class="cell it q-${q}" style="width:64px;height:64px;flex:none"></div>`).join('') + '<div class="hv" style="display:flex;gap:14px"><div class="won"><div class="road-mark">1</div></div></div><div class="gift epic" style="width:64px;height:64px;position:relative"></div><button class="char-row" style="width:90px;height:50px">A</button><button class="fo-line" style="width:90px">B</button><kbd class="keycap">W</kbd>';
  });
  await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${k}.png` }); await c.close();
}
await browser.close(); await server.close(); process.exit(0);

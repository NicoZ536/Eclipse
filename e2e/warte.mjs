/**
 * Wartezeichen vor dem Film: Es erscheint und dreht sich auch dann, wenn die Seite vier Sekunden lang rechnet, und ist weg, sobald der Film läuft.
 * node e2e/warte.mjs [bildordner]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Thumbs, wait } from './solo/kit.mjs';
const dir = process.argv[2]; if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let code = 0;
try {
  const c = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true }), p = await c.newPage(); await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120000 });
  await p.evaluate(() => window.__app.updateSettings((s) => { s.quality = 'low'; })); const t = await Thumbs.on(p); await t.tap('.menu-entry', 'Neues Spiel'); await t.tap('.class-row[data-fk="shade"]'); const pictures = [];
  t.cdp.on('Page.screencastFrame', (f) => { pictures.push({ at: Date.now(), data: f.data }); t.cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); }); await t.cdp.send('Page.startScreencast', { format: 'png' });
  await t.tap('.name-row button', 'Erstellen'); await p.waitForFunction(() => !!document.querySelector('.film-wait'), null, { timeout: 60000 }); const from = Date.now(); await p.evaluate(() => { const e = performance.now(); while (performance.now() - e < 4000); }); const to = Date.now(); await t.cdp.send('Page.stopScreencast');
  const seen = pictures.filter((q) => q.at > from + 1700 && q.at < to), kinds = new Set(seen.map((q) => q.data)); if (dir) for (const [n, q] of [['anfang', seen[0]], ['ende', seen.at(-1)]]) if (q) writeFileSync(`${dir}/warte-${n}.png`, Buffer.from(q.data, 'base64'));
  assert.ok(kinds.size > 5, `Während der Blockade nur ${kinds.size} verschiedene Bilder: Das Zeichen steht still oder fehlt`); await p.waitForFunction(() => !!document.querySelector('.film-text.on'), null, { timeout: 120000 }); assert.equal(await p.locator('.film-wait').count(), 0); console.log(`bestanden: ${kinds.size} verschiedene Bilder während der Blockade`); await wait(100);
} catch (e) { code = 1; console.log('✗', e.message); }
await browser.close(); await server.close(); process.exit(code);

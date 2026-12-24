/**
 * Prüft die Anzeige im Spiel: zu viert im Kampf kommen Bossansage, Funde, Aufstieg, Meldungen und Nachrichten zugleich. Nichts darf sich überdecken, jede Meldung muss zu lesen sein.
 *   node e2e/anzeige.mjs [größe,größe|alle] [bilderordner]      SCALE=1.3 große Schrift, NUR_MESSEN=1 meldet ohne zu scheitern
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { SAFE, SIZES } from '../src/ui/dev/scenes.mjs';
import { SAID, stage, surge } from '../src/ui/dev/scenes/rush.mjs';
import { fakeSocial } from '../src/ui/dev/socialplugin.mjs';

const USUAL = ['ip', 'lang', 'se', 'tab', 'pc'], [want = 'alle', dir] = process.argv.slice(2), sizes = want === 'alle' ? USUAL : want.split(','), scales = process.env.SCALE ? [+process.env.SCALE] : [1, 1.3]; if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error', plugins: [fakeSocial(), { name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (const size of sizes) for (const scale of scales) {
  const [width, height, touch] = SIZES[size], name = `${size}${scale > 1 ? '-gross' : ''}`, browser = await launch(), /* je Größe neu: Nach langen Läufen stockt die Software-Grafik */ ctx = await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: dir ? 1.5 : 1 }), p = await ctx.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message));
  // Die Welt wird nicht gezeichnet: Geprüft wird die Anzeige, und ohne Grafikkarte wäre jedes Bild zu langsam
  if (!process.env.WORLD) await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 }); const inset = SAFE[size]; if (inset) await p.addStyleTag({ content: `:root{${['l', 'r', 't', 'b'].map((k, i) => `--s${k}:${inset[i]}px`).join(';')}}` });
  await p.evaluate((k) => window.__app.updateSettings((s) => { s.quality = 'low'; s.uiScale = k; }), scale); await stage(p);
  const at = [2.6, 4.4, 7.4, 10.5], r = await surge(p, 45, dir ? async (t) => { if (at.length && t >= at[0]) await p.screenshot({ path: `${dir}/${name}-${at.shift()}.png` }); } : null);
  const short = SAID.map((t) => [t, r.read[t] ?? 0, t.length * 60]).filter(([, ms, need]) => ms < need).map(([t, ms, need]) => `„${t.slice(0, 40)}…“ stand ${(ms / 1000).toFixed(1)} s, gebraucht ${(need / 1000).toFixed(1)} s`), /** Einblenden überschneidet sich bis 0,3 s */ l = [...r.found.filter((x) => +x.match(/\((\d+)×\)$/)[1] > 2), ...short, ...errors];
  console.log(`${name}: ${l.length ? 'FEHLER' : 'ok'}`); for (const x of l) console.log('   ' + x); if (l.length) bad++; await browser.close();
}
await server.close(); process.exit(bad && !process.env.NUR_MESSEN ? 1 : 0);

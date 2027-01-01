/**
 * Entwicklerwerkzeug: viele Ansichten in vielen Größen mit einem Browserstart fotografieren.
 * Standard ist ohne 3D-Bild (Software-GL braucht dafür je Aufnahme 20–40 s statt 5 s). WORLD=1 zeichnet die Welt mit, QUALITY=high in voller Güte.
 * BG=bild.png legt ein stehendes Bild der Welt hinter die Oberfläche: Lesbarkeit prüfen ohne Wartezeit.
 * Telefongrößen tragen den sicheren Bereich ihres Geräts (Dynamic Island, Home-Leiste); SAFE=0 schaltet ihn ab, SCALE=0.85|1.3 setzt die Schriftgröße.
 * Gemeldet werden Knöpfe außerhalb des Bildes, von einem Rahmen abgeschnittene Knöpfe und Schrift unter 11,4 px in Fenstern.
 * DANACH=se,tab zieht dieselbe Ansicht danach auf weitere Größen, statt sie je Größe neu zu spielen (prüft zugleich den Wechsel).
 * TEIL=2/4 nimmt jedes vierte ab dem zweiten (mehrere kurze Läufe), Namen mit `*` am Ende nehmen alle, die so beginnen.
 * KERN=webkit zeigt alles im Kern von Safari, MASSE=1 schreibt die Anordnung neben die Bilder (Vergleich beider Kerne: e2e/webkit-gegen.mjs).
 * RUHEZEIT=1500 wartet vor der Aufnahme länger (WebKit ohne Grafikkarte braucht, bis Rollkanten stehen).
 * MORE=1 prüft dazu Überlagertes, Tippflächen unter 44 px und abgeschnittene Schrift.
 * node src/ui/dev/shots.mjs <zielordner> <szenario,szenario|alle> [größe,größe|alle] – Szenarien stehen in scenes.mjs.
 */
import { chromium } from '../../../e2e/browser.mjs';
import { createServer } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { measure } from '../../../e2e/webkit-gegen.mjs';
import { SAFE, SCENES, SIZES } from './scenes.mjs';
import { inspect } from './checks.mjs';
import { breaks } from '../../../e2e/umbruch.mjs';
import { fakeSocial } from './socialplugin.mjs';
process.env.VITE_ETAPPEN ??= 'alle'; // im Spiel noch abgeschaltet (data/stages)
const [dir, want = 'alle', sizes = 'pc'] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
// Hier gibt es keinen Dienst: Anfragen enden gleich, statt an einen fremden auf Port 8790 zu gehen. Echte Abläufe fährt live.mjs.
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error', plugins: [fakeSocial(), { name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_req, res) => { res.statusCode = 503; res.end(); }); } }] }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const then = process.env.DANACH?.split(',') ?? [];
const [part, parts] = (process.env.TEIL ?? '1/1').split('/').map(Number), names = (want === 'alle' ? Object.keys(SCENES) : want.split(',').flatMap((w) => (w.endsWith('*') ? Object.keys(SCENES).filter((k) => k.startsWith(w.slice(0, -1))) : [w]))).filter((_, i) => i % parts === part - 1);
for (const sz of sizes === 'alle' ? Object.keys(SIZES) : sizes.split(',')) {
  const [width, height, touch] = SIZES[sz];
  for (const name of names) {
    const t0 = Date.now(), ctx = await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: +(process.env.DPR ?? (touch ? 1.5 : 1)) }), page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.includes('/api/')) errors.push(m.text()); });
    try {
      if (!process.env.WORLD) await page.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
      await page.goto(url, { timeout: 120_000 }); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
      const inset = process.env.SAFE === '0' ? null : SAFE[sz]; if (inset) await page.addStyleTag({ content: `:root{${['l', 'r', 't', 'b'].map((k, i) => `--s${k}:${inset[i]}px`).join(';')}}` });
      await page.evaluate(([q, k]) => window.__app.updateSettings((s) => { s.quality = q; if (k) s.uiScale = k; }), [process.env.QUALITY ?? 'low', +(process.env.SCALE ?? 0)]);
      await SCENES[name](page, { width, height, touch: !!touch }); if (process.env.BG) await page.addStyleTag({ content: `#game{opacity:0!important}body{background:url(data:image/png;base64,${readFileSync(process.env.BG).toString('base64')}) center/cover!important}` });
      for (const now of [sz, ...then]) {
        if (now !== sz) { const [w, h] = SIZES[now]; await page.evaluate(() => { for (const k of ['--sl', '--sr', '--st', '--sb']) document.documentElement.style.removeProperty(k); }); await page.setViewportSize({ width: w, height: h }); await page.addStyleTag({ content: `:root{${['l', 'r', 't', 'b'].map((k, i) => `--s${k}:${(process.env.SAFE === '0' ? null : SAFE[now])?.[i] ?? 0}px`).join(';')}}` }); await page.waitForTimeout(400); }
        await page.waitForTimeout(+(process.env.RUHEZEIT ?? 350));
        const found = await inspect(page, !!process.env.MORE, !!process.env.MORE);
        if (process.env.UMBRUCH) for (const l of await page.evaluate(breaks)) console.log(`UMBRUCH ${name}-${now} ${l}`);
        await page.screenshot({ path: `${dir}/${name}-${now}.png` }); if (process.env.MASSE) writeFileSync(`${dir}/${name}-${now}.json`, JSON.stringify(await page.evaluate(measure))); console.log(`${name}-${now} ${((Date.now() - t0) / 1000).toFixed(1)} s`); for (const [what, where] of found) console.log(name, now, `${what}:`, where.join(' ; '));
      }
    } catch (e) { errors.push(String(e.message).slice(0, 300)); }
    if (errors.length) { bad++; console.log(name, sz, 'FEHLER', errors.slice(0, 3).join(' | ')); } await ctx.close();
  }
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);

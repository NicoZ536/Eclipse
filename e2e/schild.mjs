/**
 * Holzschild bei den Katern mit echten Fingertipps und mit der Maus: jedes der sechs Bilder abnehmen und zurückhängen, danach das Lesen beenden.
 * Ein Klick aus dem Programm genügt nicht: Er trifft den Knopf auch dann, wenn die Oberfläche Berührungen zum Spiel durchlässt.
 * node e2e/schild.mjs [bildordner]
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';

const dir = process.argv[2], wait = (ms) => new Promise((r) => setTimeout(r, ms)); if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), faults = [];
for (const [name, width, height, touch] of [['quer', 852, 393, true], ['maus', 1280, 720, false]]) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), has = (c, on = true) => page.waitForFunction(([k, v]) => document.querySelector('.reading')?.classList.contains(k) === v, [c, on], { timeout: 40_000 });
  const tap = (x, y) => (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)); page.on('pageerror', (e) => faults.push(`${name}: ${e.message}`));
  try {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 });
    await page.evaluate(() => { const app = window.__app; app.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; }); app.createCharacter('Test', 'guardian'); app.enterHub(); });
    await page.waitForFunction(() => window.__app.session?.world?.mem?.cats && window.__app.session.world.state.time > 2, null, { timeout: 100_000 });
    await page.evaluate(() => { const w = window.__app.session.world, me = w.players[0], s = w.state.interactables.find((i) => i.kind === 'keepsake'); w.mem.cats.meet = -1; w.mem.cats.hello = 99; me.x = s.x + Math.sin(s.rot ?? 0) * 1.4; me.z = s.z + Math.cos(s.rot ?? 0) * 1.4; });
    await wait(2500); await page.evaluate(() => window.__app.input.useOnce()); await has('ready');
    for (let i = 0; i < 6; i++) {
      await has('ready'); const [x, y] = await page.evaluate((k) => { const r = document.querySelectorAll('.rd-pick')[k].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i);
      await tap(x, y); await has('held').catch(() => { throw new Error(`Bild ${i + 1} lässt sich nicht abnehmen`); }); await wait(1200); if (dir) await page.screenshot({ path: `${dir}/${name}-${i + 1}.png` });
      await tap(20, height / 2); await has('held', false).catch(() => { throw new Error(`Bild ${i + 1} hängt nicht zurück`); });
    }
    await has('ready'); await tap(20, height / 2); await has('on', false).catch(() => { throw new Error('Tippen daneben beendet das Lesen nicht'); }); console.log(`✓ ${name}: alle sechs Bilder abgenommen und zurückgehängt`);
  } catch (e) { faults.push(`${name}: ${e.message.split('\n')[0]}`); // was gerade offen ist und ob das Bild noch läuft
    console.log(await page.evaluate(() => { const a = window.__app; return JSON.stringify({ ui: document.querySelector('#ui')?.className, lesen: document.querySelector('.reading')?.className, bild: a.system.lost ? 'verloren' : 'da', pause: a.paused, zeit: a.session?.world?.state.time, fenster: [...document.querySelectorAll('#ui [role=dialog]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 90)) }); }).catch((x) => x.message)); }
  await page.close();
}
await browser.close(); await server.close(); for (const f of faults) console.log('✗', f); process.exit(faults.length ? 1 : 0);

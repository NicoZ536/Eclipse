/**
 * Messblatt im gebauten Spiel: erscheint nur mit `?messen`, beginnt eingeklappt, kopiert mit einem Tipp; mit --probe auch die Grafikprobe samt Ansage, Hinweis, Abbruch und Bericht.
 *   npx vite build && node e2e/messblatt.mjs [--probe] [--bilder ordner]       KERN=webkit nimmt den Kern von Safari
 */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from './browser.mjs';

const args = process.argv.slice(2), probe = args.includes('--probe'), dir = args.includes('--bilder') ? args[args.indexOf('--bilder') + 1] : '', wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
if (dir) mkdirSync(dir, { recursive: true });
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), url = server.resolvedUrls.local[0], errors = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// Sichtfeld des iPhone 15 Pro quer in Safari, mit eingeblendeter Leiste
const ctx = await browser.newContext({ viewport: { width: 852, height: 283 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
// Was in die Zwischenablage ginge, landet hier: In WebKit lässt sie sich nicht auslesen
await ctx.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copied = t; } } }); });
const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name) => { if (dir) await page.screenshot({ path: `${dir}/${name}.png` }); };
const ready = () => page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 }), seen = (text) => page.getByText(text, { exact: false }).first().waitFor({ timeout: 5000 });
const fold = () => page.getByLabel('Messblatt ein- oder ausklappen').tap(), press = (text) => page.getByText(text, { exact: true }).first().tap();
/** Aus- oder einklappen. Sind die Bilder sehr schwer, wird aus einem Tipp ein langer Druck ohne Klick: dann noch einmal */
const until = async (act, open) => { for (let i = 0; i < 12; i++) { if (((await page.getByText('Messen', { exact: true }).count()) === 0) === open) return; await act(); await wait(400); } throw new Error(open ? 'klappt nicht auf' : 'klappt nicht ein'); };
const unfold = () => until(fold, true), askProbe = () => until(() => press('Grafikprobe'), false);
const report = async () => { await page.evaluate(() => { window.__copied = ''; }); await press('Bericht kopieren'); await page.waitForFunction(() => !!window.__copied, null, { timeout: 5000 }); return page.evaluate(() => window.__copied); };
/** Alles, was die Probe verstellen könnte */
const setup = () => page.evaluate(() => { const r = window.__app.render; return { odd: r.odd, plain: r.post?.plain ?? null, shadows: r.gl.shadowMap.autoUpdate, ratio: r.perf.pixelRatio, size: [r.gl.domElement.width, r.gl.domElement.height], tier: r.perf.tier, scale: r.gov.scale, every: r.pacer.every, settled: r.pacer.settled, hidden: [...r.stage.figs.values()].filter((f) => !f.root.visible).length, lights: r.scene.children.filter((o) => o.isLight).length, empty: r.scene.children.every((o) => !o.visible) }; });

await page.goto(`${url}?debug`); await ready();
assert.equal(await page.getByText('Messen').count(), 0); assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /messen/.test(e.name)).length), 0, 'ohne Verlangen nicht geladen');
assert.deepEqual(await page.evaluate(() => { const r = window.__app.render, c = r.gl.getContext(); return [r.laps, r.trace.causes, ['texStorage2D', 'texImage2D', 'createFramebuffer'].filter((k) => Object.hasOwn(c, k)), Object.hasOwn(r, 'pace')]; }), [null, null, [], false], 'ohne Verlangen rechnet nichts mit');
assert.match(await page.evaluate(() => window.__app.render.report()), /^ROGUE DUO – Leistungsbericht\n/, 'der Knopf in den Einstellungen hat weiter seinen Bericht');

await page.goto(`${url}?debug&messen`); await ready();
await page.evaluate(() => { const a = window.__app; a.createCharacter('Nyxa', 'shade'); a.profile.story.unlockedRegions = ['woods']; a.startExpedition('woods', 'wanderer'); });
await page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 120000 }); await wait(6000);
assert.equal(await page.getByText('Bericht kopieren').isVisible(), false, 'beginnt eingeklappt'); await shot('eingeklappt');
const area = await page.evaluate(() => { const b = document.querySelector('[aria-label="Messblatt ein- oder ausklappen"]').getBoundingClientRect(); return (b.width * b.height) / (innerWidth * innerHeight); }); console.log(`eingeklappt ${(area * 100).toFixed(2)} % der Fläche`); assert.ok(area < 0.01);
await unfold(); await wait(1500); await shot('ausgeklappt'); let text = await report(); console.log(process.env.LAUT ? text : text.slice(0, 1500));
for (const w of ['Leistungsbericht', 'Fassung: ', 'Geöffnet: im Browser-Tab', 'Einstellung Bildrate: Auto', 'Bilder/s', 'Karte woods', 'Weckrufe roh', 'längsten Hänger', 'Auslöser']) assert.ok(text.includes(w), w); assert.ok(!text.includes('Nyxa'), 'kein Name');

if (probe) {
  let before; // je Probe unmittelbar davor: Dazwischen darf der Schärferegler im gewöhnlichen Spiel nachstellen
  await askProbe(); await seen('absichtlich ausgeblendet'); await seen('kein Fehler'); await seen('Sekunden'); await shot('ansage'); await press('Abbrechen'); assert.equal(await page.getByText('Starten').count(), 0); assert.equal((await setup()).odd, null, 'nur angesagt');
  await unfold(); await askProbe(); before = await setup(); await press('Starten'); await seen('Probe läuft'); await wait(5000); await shot('hinweis');
  const taught = () => page.evaluate(() => window.__app.render.pacer.time), learned = await taught(); await wait(1500); assert.equal(await taught(), learned, 'der Bildtakt lernt nichts aus der Probe');
  const rest = await page.evaluate(() => /noch (\d+) s/.exec(document.body.textContent)?.[1]); assert.ok(+rest > 0 && +rest < 40, `Rest ${rest}`);
  await unfold(); await askProbe(); await wait(300); assert.equal(await page.getByText('Starten').count(), 0, 'keine zweite Probe'); // das Messblatt klappt dabei wieder ein
  await press('Abbrechen'); await seen('Alles wieder da'); await seen('abgebrochen'); await wait(700); assert.deepEqual(await setup(), before, 'nach dem Abbruch alles wie zuvor'); await shot('danach');
  await unfold(); assert.match(await report(), /abgebrochen nach \d+ s: von Hand/); await askProbe(); before = await setup(); await press('Starten'); const from = Date.now(); await page.getByText('Probe fertig').first().waitFor({ timeout: 70000 }); const took = (Date.now() - from) / 1000; console.log(`Probe ${took.toFixed(1)} s`); assert.ok(took <= 45, `${took} s`);
  await wait(700); assert.deepEqual(await setup(), before, 'nach der Probe alles wie zuvor'); await unfold(); text = await report(); const part = text.slice(text.indexOf('Grafikprobe: ')); console.log(part);
  for (const w of ['volles Bild', 'halb so viele Bildpunkte', 'ohne neue Schattenkarte', 'ohne Leuchthof', 'ohne Figuren', 'leere Szene']) assert.ok(part.includes(`\n${w}\t`), w); assert.ok(!part.includes('abgebrochen')); assert.match(text, /\tProbe\n/); assert.ok(!/\tProbe, woods\t/.test(text), 'kein Hänger aus der Probe'); assert.ok(!text.includes('Nyxa'));
}
await page.goto(`${url}?debug&messen=aus`); await ready(); assert.equal(await page.getByText('Messen').count(), 0); assert.deepEqual(errors, []); console.log('ok'); await browser.close(); await server.close(); process.exit(0);

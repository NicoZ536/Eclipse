/**
 * Arbeiten die Helfer (Worker) im gebauten Spiel? In Safari fielen sie einmal jedes Mal aus, ohne dass es auffiel: Die Seite baute Karten und Requisiten dann selbst, mitten im Bild.
 * npx vite build && KERN=webkit node e2e/helfer.mjs [--dist dist]        (ohne KERN in Chromium)
 */
import { preview } from 'vite';
import { chromium } from './browser.mjs';
const i = process.argv.indexOf('--dist'), server = await preview({ build: { outDir: i < 0 ? 'dist' : process.argv[i + 1] }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), browser = await chromium.launch(); let bad = 0;
const page = await browser.newPage({ viewport: { width: 852, height: 393 } }); page.on('pageerror', (e) => { bad++; console.log('✗ Fehler', e.message.slice(0, 200)); });
await page.addInitScript(() => { // zählt je Helfer Aufträge, Antworten und Ausfälle
  const W = window.Worker, log = (window.__helfer = {}); window.Worker = class extends W { constructor(url, o) { super(url, o); const name = /([\w.]+?)-[\w-]{8}\.js/.exec(String(url))?.[1] ?? String(url), q = (log[name] ??= { auftraege: 0, antworten: 0, ausfaelle: [] }), post = this.postMessage.bind(this); this.postMessage = (...a) => { q.auftraege++; post(...a); }; this.addEventListener('message', () => q.antworten++); this.addEventListener('error', (e) => q.ausfaelle.push(e.message)); } };
});
await page.goto(`${server.resolvedUrls.local[0]}?debug`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60_000 });
await page.evaluate(() => { const a = window.__app; a.updateSettings((s) => { s.quality = 'low'; }); a.createCharacter('Test', 'guardian'); a.enterHub(); }); await page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 90_000 });
/* am Feuer entsteht das nächste Gebiet samt Requisiten im Voraus */ await page.waitForFunction(() => window.__helfer['props.worker']?.antworten > 0 || Object.values(window.__helfer).some((q) => q.ausfaelle.length), null, { timeout: 40_000 }).catch(() => {});
await page.evaluate(() => window.__app.startExpedition('woods', 'wanderer')); await page.waitForFunction(() => window.__app.session?.state.run.phase === 'active' && window.__app.screen === 'game', null, { timeout: 90_000 }); await page.waitForTimeout(1500);
/* die Bodenstücke der Beute entstehen erst nach der Ankunft */ await page.waitForFunction(() => { const q = window.__helfer['gear.worker']; return q && (q.antworten > 0 || q.ausfaelle.length); }, null, { timeout: 30_000 }).catch(() => {});
const log = await page.evaluate(() => window.__helfer); for (const n of ['charts.worker', 'props.worker', 'gear.worker']) { const q = log[n], ok = q?.antworten > 0 && !q.ausfaelle.length; if (!ok) bad++; console.log(`${ok ? '✓' : '✗'} ${n}: ${JSON.stringify(q ?? 'nie gestartet')}`); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);

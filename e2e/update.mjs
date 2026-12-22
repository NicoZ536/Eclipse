// Prüft die Selbstaktualisierung im fertigen Build: node e2e/update.mjs <Wurzel mit Eclipse/> <Ordner der neuen Fassung>
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { cpSync, readFileSync, rmSync } from 'node:fs';
import { extname, join } from 'node:path';
const [root, next] = process.argv.slice(2), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
// Zwischenspeicher wie bei GitHub Pages: zehn Minuten
const server = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const b = readFileSync(join(root, p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/Eclipse/?debug`;
const browser = await chromium.launch(); let failed = 0; const step = (name, ok, more = '') => { console.log(`${ok ? '✓' : '✗'} ${name} ${more}`); if (!ok) failed++; };
try {
  const page = await browser.newPage({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const script = () => page.evaluate(() => document.querySelector('script[src]').getAttribute('src')), app = (fn) => page.evaluate(fn);
  await page.goto(url); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 }); const old = await script();
  await app(() => { const a = window.__app; a.createCharacter('Probe', 'guardian'); a.updateSettings((s) => { s.quality = 'low'; }); a.startExpedition('woods', 'wanderer'); }); await page.waitForTimeout(3000);
  rmSync(join(root, 'Eclipse'), { recursive: true }); cpSync(next, join(root, 'Eclipse'), { recursive: true });
  const wake = () => app(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(31000); await wake(); await page.waitForTimeout(12000);
  step('In der Expedition bleibt das Spiel ungestört', (await script()) === old && (await app(() => window.__app.session?.state.run.phase)) === 'active');
  await app(() => { window.__app.act((p) => { p.resources.gold = 777; return { ok: true }; }); window.__app.enterHub(); });
  await page.waitForFunction((o) => document.querySelector('script[src]')?.getAttribute('src') !== o && window.__app?.session?.state.run.phase === 'hub', old, { timeout: 90000 });
  step('In der Basis lädt die neue Fassung und es geht dort weiter', true, `${old} -> ${await script()}`);
  step('Spielstand ist erhalten', (await app(() => [window.__app.character?.name, window.__app.profile.resources.gold].join())) === 'Probe,777');
  await page.waitForTimeout(6000); step('Kein erneutes Laden, keine Fehler', (await app(() => window.__app.session?.state.run.phase)) === 'hub' && !errors.length, errors.join(' | '));
} catch (e) { step('Ablauf', false, e.message); } finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);

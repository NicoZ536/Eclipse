/**
 * Ladebild im fertigen Bau: npm run build && node e2e/laden.mjs [Bilderordner]   (wenige Minuten)
 * Steht es, bevor gerechnet wird, bewegt es sich bei blockiertem Hauptfaden weiter, und ist es danach wieder fort? Hochkant, quer und am PC.
 * Die Bilder liefert der Compositor selbst (Screencast), ein gewöhnliches Bildschirmfoto wartete auf den Hauptfaden.
 */
import { chromium } from './browser.mjs';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = fileURLToPath(new URL('../dist/', import.meta.url)), shots = process.argv[2], TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg' }; if (shots) mkdirSync(shots, { recursive: true });
const server = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = p === '/' ? 'index.html' : p; try { const b = readFileSync(join(dist, f)); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); } }); await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let failed = 0; const check = (ok, text) => { console.log(`${ok ? '✓' : '✗'} ${text}`); if (!ok) failed++; };
const phone = { hasTouch: true, isMobile: true }, VIEWS = { hoch: { viewport: { width: 393, height: 760 }, ...phone }, quer: { viewport: { width: 852, height: 393 }, ...phone }, pc: { viewport: { width: 1440, height: 900 } } };
try {
  for (const [name, view] of Object.entries(VIEWS)) {
    const c = await browser.newContext(view), p = await c.newPage(), errors = [], frames = []; p.on('pageerror', (e) => errors.push(e.message)); await p.goto(`http://127.0.0.1:${server.address().port}/?debug`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 });
    const cdp = await c.newCDPSession(p); cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp * 1000, d: f.data }); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    await p.evaluate(() => { const a = window.__app; a.updateSettings((s) => { s.quality = 'low'; }); a.createCharacter('Torvald', 'guardian'); a.profile.story.unlockedRegions = ['woods', 'citadel']; const r = a.render, build = r.raiseLevel; // eine Sekunde Stillstand mitten im Aufbau, auf jedem Rechner gleich
      r.raiseLevel = function* (m) { if (window.__break) throw new Error('Probe'); const now = () => performance.timeOrigin + performance.now(), from = now(); while (now() - from < 1000); window.__stood = [from, now()]; yield* build.call(this, m); }; });
    const leg = async (what, go, arg) => {
      frames.length = 0; await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 }); await p.evaluate(go, arg); await p.waitForFunction(() => window.__app.screen !== 'loading' && !window.__app.curtain.up, null, { timeout: 60000 }); await cdp.send('Page.stopScreencast');
      const [from, to] = await p.evaluate(() => window.__stood), seen = frames.filter((f) => f.t > from + 60 && f.t < to - 60), kinds = new Set(seen.map((f) => createHash('md5').update(f.d).digest('hex'))).size; if (shots && seen.length) writeFileSync(join(shots, `${name}-${what}.png`), Buffer.from(seen[seen.length >> 1].d, 'base64'));
      check(kinds > 5, `${name}, ${what}: ${kinds} verschiedene Bilder in einer Sekunde Stillstand`);
    };
    await leg('zuflucht', () => window.__app.enterHub()); await leg('gebiet', () => window.__app.startExpedition('citadel', 'wanderer')); check(await p.evaluate(() => window.__app.screen === 'game' && window.__app.session.map.regionId === 'citadel'), `${name}: angekommen`);
    await p.waitForTimeout(600); check(await p.evaluate(() => document.querySelector('.load-veil').hidden && ![...document.querySelectorAll('.layer')].some((e) => e.inert)), `${name}: Ladebild fort, alles bedienbar`);
    if (name === 'hoch') { await p.evaluate(() => { window.__break = true; window.__app.returnToHub(); }); await p.waitForFunction(() => window.__app.screen === 'title' && !window.__app.curtain.up, null, { timeout: 20000 }); check(await p.locator('.toast', { hasText: 'ließ sich nicht aufbauen' }).count() === 1, 'Fehler beim Aufbau: Titel mit Hinweis'); }
    check(!errors.length, `${name}: keine Fehler ${errors.join(' | ')}`); await c.close();
  }
} catch (e) { check(false, e.message); } finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);

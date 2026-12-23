/**
 * Störungen im echten Browser gegen den fertigen Build: verworfener Tab, Absturz, zweites Fenster, voller Speicher, Verlust des 3D-Bilds, fehlende Programmdatei, stummes IndexedDB.
 * npx vite build && node e2e/outage.mjs [Ordner für Bilder] [Teile, z. B. 1,3]   (ohne Grafikkarte dauert jeder Teil einige Minuten)
 */
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = fileURLToPath(new URL('../dist/', import.meta.url)), shots = process.argv[2] ?? '', parts = (process.argv[3] ?? '1,2,3,4,5,6').split(','), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
if (shots) mkdirSync(shots, { recursive: true });
let broken = false; const server = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/Eclipse\//, ''); if (!p) p = 'index.html'; if (broken && p.endsWith('.js')) { r.writeHead(404); return r.end(); } try { const b = readFileSync(join(dist, p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/Eclipse/?debug`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0; const step = (name, ok, more = '') => { console.log(`${ok ? '✓' : '✗'} ${name} ${more}`); if (!ok) failed++; }, errors = [];
const context = async () => { const c = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }); c.setDefaultTimeout(180000); return c; };
const open = async (ctx) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(url, { waitUntil: 'commit', timeout: 180000 }); await ready(p); return p; };
const ready = (p) => p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 180000 }), shot = (p, name) => (shots ? p.screenshot({ path: join(shots, `${name}.png`) }) : null);
const hero = (p) => p.evaluate(() => { const a = window.__app, c = a.character; return { level: c?.level, xp: c?.xp, runs: c?.stats.runs, kills: c?.stats.kills, bag: c?.inventory.length, gold: a.profile.resources.gold, open: !!a.profile.openRun }; });
const title = (p) => p.evaluate(() => document.querySelector('.sys-veil h3')?.textContent ?? null), press = (p, text) => p.locator('.layer-system button', { hasText: new RegExp(`^${text}$`) }).tap();
/** Expedition mit Beute: 900 Erfahrung, 1234 Gold, 40 Gegner, ein geräumter Ort, drei Funde */
const start = (p, cls = 'guardian') => p.evaluate(async (c) => {
  const a = window.__app; if (!a.character) a.createCharacter('Torvald', c); a.updateSettings((s) => { s.quality = 'low'; }); a.startExpedition('woods', 'wanderer'); while (a.screen === 'loading' || a.curtain?.up) await new Promise((ok) => setTimeout(ok, 50)); await new Promise((ok) => setTimeout(ok, 1000));
  const s = a.session, w = s.world, l = w.lootOf(s.localId), base = a.character.equipment.weapon; for (const x of w.state.actors) if (x.kind === 'enemy') x.dead = true; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true]));
  l.xp = 900; l.kills = 40; l.resources.gold = 1234; s.state.run.cleared.push(1); for (const [i, rarity] of ['legendary', 'epic', 'common'].entries()) l.items.push({ ...structuredClone(base), uid: 'fund' + i, name: ['Eid des Winters', 'Glutwacht', 'Alte Klinge'][i], rarity });
}, cls);
try {
  if (parts.includes('1')) { // ---- Neuladen mitten im Lauf
    const ctx = await context(), p = await open(ctx); await start(p); const before = await hero(p); await p.reload(); await ready(p); await p.waitForTimeout(600);
    const once = await hero(p), text = await p.evaluate(() => document.querySelector('.sys-veil .ask')?.innerText ?? ''); await shot(p, '1-geborgen');
    step('Neuladen im Lauf: Beute wird gutgeschrieben und gemeldet', once.runs === 1 && once.kills === before.kills + 40 && once.level > 1 && once.gold > 400 && once.gold < 1234 && once.bag >= 1 && /unterbrochen/.test(text) && /Erfahrung/.test(text) && /Gold/.test(text), JSON.stringify(once));
    const small = await p.evaluate(() => [...document.querySelectorAll('.sys-veil button')].filter((b) => b.getBoundingClientRect().height < 44).length); await press(p, 'Weiter'); step('Knopf mindestens 44 px, Fenster schließt', !small && !(await title(p)));
    for (let i = 0; i < 3; i++) { await p.reload(); await ready(p); } await p.waitForTimeout(400); const again = await hero(p); step('Erneut neu geladen: nichts doppelt, keine Meldung', JSON.stringify(again) === JSON.stringify(once) && !(await title(p)), JSON.stringify(again));
    // ---- Absturz im Vordergrund: weder pagehide noch visibilitychange. Seltene Funde sind nach kurzer Spielzeit gesichert.
    await start(p); await p.waitForFunction(() => JSON.parse(JSON.parse(localStorage.getItem('rogue-duo-eclipse:main')).data).openRun?.loot.items.length === 3); await p.waitForTimeout(300); const cdp = await ctx.newCDPSession(p); cdp.send('Page.crash').catch(() => {}); await p.waitForEvent('crash'); const q = await open(ctx); await q.waitForTimeout(400); const crash = await hero(q);
    step('Absturz im Lauf: Beute ist geborgen', crash.runs === 2 && crash.kills === 80 && /unterbrochen/.test((await title(q)) ?? ''), JSON.stringify(crash)); await press(q, 'Weiter');
    for (let i = 0; i < 6; i++) { await start(q); await q.reload(); await ready(q); await q.waitForTimeout(150); if (await title(q)) await press(q, 'Weiter'); } await q.evaluate(() => window.__app.updateSettings((s) => { s.shake = 0.5; })); await q.waitForTimeout(1500);
    const many = await hero(q); step('Sechsmal hintereinander: je einmal gezählt, kein falscher Fensterkonflikt', many.runs === 8 && many.kills === 320 && !(await q.evaluate(() => window.__app.system.conflict)), JSON.stringify(many)); await ctx.close();
  }
  if (parts.includes('2')) { // ---- Zwei Fenster
    const ctx = await context(), a = await open(ctx); await start(a); await a.evaluate(() => { window.__app.setPaused(true); return window.__app.flush(); }); await a.waitForTimeout(1000); /* ruht wie ein Tab im Hintergrund */ const b = await open(ctx); await b.waitForTimeout(300); if (await title(b)) await press(b, 'Weiter'); await b.evaluate(() => { window.__app.act((p) => { p.resources.shards = 77; return { ok: true }; }); return window.__app.flush(); });
    await a.bringToFront(); await a.evaluate(() => window.__app.updateSettings((s) => { s.volume.music = 0.3; })); await a.waitForFunction(() => window.__app.system.conflict, null, { timeout: 120000 }); await a.waitForTimeout(300); await shot(a, '2-konflikt');
    const t = await a.evaluate(() => window.__app.session.state.time); await a.waitForTimeout(700); step('Altes Fenster hält an und fragt', /Anderswo/.test((await title(a)) ?? '') && t === (await a.evaluate(() => window.__app.session.state.time)));
    await a.keyboard.press('Escape'); step('Fenster lässt sich nicht wegdrücken', !!(await title(a)));
    await press(a, 'Neu laden'); await a.waitForTimeout(500); await ready(a); await a.waitForTimeout(300); const s = await a.evaluate(() => [window.__app.profile.resources.shards, window.__app.character.stats.runs]); step('„Neu laden“ setzt den neueren Stand fort', s.join() === '77,1', s.join());
    await b.bringToFront(); await b.evaluate(() => { window.__app.act((p) => { p.resources.shards = 88; return { ok: true }; }); return window.__app.flush(); }); await a.bringToFront(); await a.evaluate(() => window.__app.act((p) => { p.resources.shards = 99; return { ok: true }; })); await a.waitForFunction(() => window.__app.system.conflict, null, { timeout: 120000 });
    await press(a, 'Hier weiterspielen'); await a.evaluate(() => window.__app.flush()); const kept = await a.evaluate(() => window.__app.backups().then((l) => l.length)); await a.reload(); await ready(a); step('„Hier weiterspielen“ behält diesen Stand und sichert den anderen', (await a.evaluate(() => window.__app.profile.resources.shards)) === 99 && kept > 0); await ctx.close();
  }
  if (parts.includes('3')) { // ---- Speichern scheitert dauerhaft
    const ctx = await context(), p = await open(ctx); await p.evaluate(() => { const a = window.__app; a.createCharacter('Torvald', 'guardian'); a.updateSettings((s) => { s.quality = 'low'; }); }); await p.waitForTimeout(1200);
    await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('voll', 'QuotaExceededError'); }; IDBObjectStore.prototype.put = () => { throw new DOMException('voll', 'QuotaExceededError'); }; window.__app.updateSettings((s) => { s.shake = 0.4; }); }); await p.waitForTimeout(5000);
    const sign = () => p.evaluate(() => { const r = document.querySelector('.sys-sign').getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }); step('Zeichen „Nicht gesichert“ bleibt stehen', await sign()); await shot(p, '3-zeichen-titel');
    for (const s of ['select', 'create', 'lobby']) { await p.evaluate((x) => window.__app.go(x), s); await p.waitForTimeout(500); await shot(p, `3-zeichen-${s}`); }
    await p.evaluate(() => window.__app.enterHub()); await p.waitForFunction(() => window.__app.screen !== 'loading' && !window.__app.curtain?.up, null, { timeout: 60000 }); await p.waitForTimeout(1500); await shot(p, '3-zeichen-basis'); await p.evaluate(() => window.__app.setPaused(true)); await p.waitForTimeout(400); await shot(p, '3-zeichen-rast');
    await p.locator('.sys-sign').tap(); await p.waitForTimeout(400); await shot(p, '3-export'); step('Zeichen führt zum Export', await p.evaluate(() => /Als Datei sichern/.test(document.querySelector('.settings')?.innerText ?? '')));
    await p.evaluate(() => { document.querySelector('.settings .window-tools button').click(); }); await start(p); await p.waitForTimeout(3000); await shot(p, '3-zeichen-kampf'); step('Im Kampf schluckt es keine Berührung', await p.evaluate(() => getComputedStyle(document.querySelector('.sys-sign')).pointerEvents === 'none')); await ctx.close();
  }
  if (parts.includes('4')) { // ---- 3D-Bild geht verloren
    const ctx = await context(), p = await open(ctx); await start(p); const lose = () => p.evaluate(() => { const g = document.getElementById('game').getContext('webgl2'); window.__ext ??= g.getExtension('WEBGL_lose_context'); window.__ext.loseContext(); }); await lose(); await p.waitForTimeout(700); await shot(p, '4-bild-weg');
    const time = () => p.evaluate(() => window.__app.session.state.time), t = await time(); step('Allein: Welt steht still, Hinweis erscheint', /wiederhergestellt/.test((await title(p)) ?? '')); await p.waitForTimeout(1000); step('Es vergeht keine Spielzeit', (await time()) === t && !(await p.locator('.sys-veil button').count()));
    await p.waitForFunction(() => document.querySelector('.sys-veil button'), null, { timeout: 120000 }); await shot(p, '4-bild-weg-lange'); await p.evaluate(() => window.__ext.restoreContext()); await p.waitForTimeout(1500); step('Bild zurück: Hinweis weg, das Spiel rastet', !(await title(p)) && (await p.evaluate(() => window.__app.paused))); await shot(p, '4-bild-da');
    await lose(); await p.waitForFunction(() => document.querySelector('.sys-veil button'), null, { timeout: 120000 }); await press(p, 'Neu laden'); await p.waitForTimeout(600); await ready(p); await p.waitForTimeout(400); const h = await hero(p); step('„Neu laden“ birgt den Lauf', h.runs === 1 && h.kills === 40, JSON.stringify(h)); await ctx.close();
  }
  if (parts.includes('5')) { // ---- Programmdatei fehlt
    broken = true; const ctx = await context(), p = await ctx.newPage(); await p.goto(url, { waitUntil: 'commit', timeout: 180000 }); await p.waitForFunction(() => document.querySelector('#boot button'), null, { timeout: 10000 }); await shot(p, '5-start-gescheitert');
    step('Fehlende Programmdatei: Klartext und Knopf', await p.evaluate(() => /nicht geladen/.test(document.getElementById('boot').innerText) && document.querySelector('#boot button').getBoundingClientRect().height >= 44));
    await ctx.setOffline(true); await p.locator('#boot button').tap(); await p.waitForFunction(() => /Noch keine Verbindung/.test(document.getElementById('boot')?.innerText ?? ''), null, { timeout: 5000 }); await ctx.setOffline(false); broken = false; await p.locator('#boot button').tap(); await ready(p); step('Erneuter Versuch gelingt, ohne Netz bleibt die Seite stehen', true); await ctx.close();
  }
  if (parts.includes('6')) { // ---- IndexedDB hängt zurück und schweigt beim Start; mehrere Importe mit offener Expedition
    const ctx = await context(), p = await open(ctx), shards = (n) => p.evaluate((v) => window.__app.act((s) => { s.resources.shards = v; return { ok: true }; }), n);
    const idb = () => p.evaluate(() => new Promise((ok) => { const r = window.__open.call(indexedDB, 'rogue-duo-eclipse'); r.onsuccess = () => { const g = r.result.transaction('saves').objectStore('saves').get('main'); g.onsuccess = () => { r.result.close(); ok(JSON.parse(g.result)); }; }; }));
    await ctx.addInitScript(() => { window.__open = IDBFactory.prototype.open; window.__silent = true; IDBFactory.prototype.open = function (...a) { return window.__silent ? {} : window.__open.apply(this, a); }; }); await p.evaluate(() => { window.__open = IDBFactory.prototype.open; window.__app.createCharacter('Torvald', 'guardian'); }); await shards(1); await p.evaluate(() => window.__app.flush());
    await p.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException('weg', 'AbortError'); }; }); await shards(70); await p.evaluate(() => window.__app.flush()); await p.reload(); await ready(p);
    const from = await idb(), s = await p.evaluate(() => window.__app.profile.resources.shards); await start(p); await p.evaluate(() => { window.__silent = false; }); step('Geladen ist der neuere Stand aus localStorage, IndexedDB liegt zurück', s === 70 && JSON.parse(from.data).resources.shards === 1, String(s));
    let now = from, asked = false; for (let i = 0; i < 90 && now.writer === from.writer && !asked; i++) { await p.waitForTimeout(2000); now = await idb(); asked = await p.evaluate(() => window.__app.system.conflict); } step('Erwacht IndexedDB mitten im Lauf: kein falscher Fensterkonflikt, der Stand kommt an', !asked && now.writer !== from.writer && !!JSON.parse(now.data).openRun, `Konflikt ${asked}`);
    const names = await p.evaluate(async () => { const a = window.__app, mid = a.exportSave(), wait = () => new Promise((ok) => setTimeout(ok, 1500)), l = async () => (await a.backups()).map((b) => b.summary), out = []; a.quitToTitle(); a.character.name = 'Eigen'; for (let i = 0; i < 3; i++) { a.importSave(mid); await wait(); out.push((await l()).some((n) => n.startsWith('Eigen'))); } return out; }); step('Drei Importe mit offener Expedition: Der eigene Stand bleibt', names.every(Boolean), names.join());
    await p.evaluate((cap) => { const a = window.__app, i = a.character.inventory; a.dismissRecovered(); while (i.length < cap) i.push({ ...structuredClone(a.character.equipment.weapon), uid: `voll${i.length}`, rarity: 'common' }); }, 120); await start(p); await p.reload(); await ready(p); await p.waitForTimeout(600); const text = await p.evaluate(() => document.querySelector('.sys-veil .ask')?.innerText ?? ''); await shot(p, '6-gepaeck-voll'); step('Volles Gepäck: Zerlegtes wird genannt', /Gepäck voll: .* zerlegt/.test(text), text.replace(/\n+/g, ' | ')); await ctx.close();
  }
  step('Keine Fehler auf der Seite', !errors.length, errors.join(' | '));
} catch (e) { step('Ablauf', false, e.stack); } finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);

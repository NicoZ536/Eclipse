/** Speicherprüfung im echten Browser: IndexedDB, Neuladen, Beschädigung, gelöschte und gesperrte Ablagen. node tests/meta.save.browser.mjs */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ok = (s) => console.log('✓', s), errors = [];
/** Kleine Seite ohne Spiel: nur das Speichermodul */
const bare = async (ctx) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); await p.route('**/leer', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>leer</title>' })); await p.goto(url + 'leer'); await p.evaluate(async () => { await import('/src/sim/content.ts'); window.S = await import('/src/meta/save.ts'); window.P = await import('/src/meta/profile.ts'); }); return p; };
const idb = (p, fn, arg) => p.evaluate(([src, a]) => new Promise((done, no) => { const r = indexedDB.open('rogue-duo-eclipse', 1); r.onerror = () => no(r.error); r.onsuccess = () => { const tx = r.result.transaction('saves', 'readwrite'), s = tx.objectStore('saves'); let out; new Function('s', 'a', 'set', src)(s, a, (v) => { out = v; }); tx.oncomplete = () => { r.result.close(); done(out); }; }; }), [fn, arg]);
const load = (p) => p.evaluate(async () => { const s = window.S.createSaveStore(), v = await s.load(); return { gold: v.resources.gold, names: v.characters.map((c) => c.name), report: s.report }; });
let code = 0;
/** Speichermodul allein */
async function modul() {
  const ctx = await browser.newContext(); let p = await bare(ctx); assert.equal((await load(p)).report.source, 'new');
  await p.evaluate(async () => { const s = window.S.createSaveStore(), v = await s.load(); v.characters.push(window.P.newCharacter('Ästrid', 'arcanist')); v.resources.gold = 111; await s.save(v); });
  await idb(p, "const g = s.get('main'); g.onsuccess = () => set(typeof g.result);").then((t) => assert.equal(t, 'string')); await p.evaluate(() => localStorage.clear()); await p.close();
  p = await bare(ctx); assert.deepEqual((({ gold, names }) => ({ gold, names }))(await load(p)), { gold: 111, names: ['Ästrid'] }); ok('IndexedDB übersteht Neuladen ohne localStorage');
  await p.evaluate(async () => { const s = window.S.createSaveStore(), v = await s.load(); v.resources.gold = 222; await s.save(v); localStorage.clear(); }); await idb(p, "const g = s.get('main'); g.onsuccess = () => s.put(g.result.slice(0, 300), 'main');");
  let r = await load(p); assert.equal(r.report.source, 'backup'); assert.equal(r.gold, 111); ok('Beschädigter Hauptstand: Sicherung greift');
  await p.evaluate(async () => { const s = window.S.createSaveStore(), v = await s.load(); v.resources.gold = 333; await s.save(v); }); assert.equal(await idb(p, "const g = s.get('broken'); g.onsuccess = () => set(g.result.length);"), 300); ok('Beschädigtes Original bleibt als Kopie erhalten');
  await idb(p, 's.clear();'); r = await load(p); assert.equal(r.gold, 333); ok('Geleerte IndexedDB: localStorage springt ein');
  await p.evaluate(async () => { const s = window.S.createSaveStore(), v = await s.load(); const all = []; for (let i = 0; i < 60; i++) { v.resources.gold = 1000 + i; all.push(s.save(v)); } await Promise.all(all); localStorage.clear(); }); assert.equal((await load(p)).gold, 1059); ok('60 überlappende Speicherungen: der neueste Stand gewinnt');
  const size = await p.evaluate(async () => { const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'); const s = window.S.createSaveStore(), v = await s.load(), g = new Rng(1); for (let c = 0; c < 6; c++) { const h = window.P.newCharacter('Voll' + c, 'shade'); for (let i = 0; i < 120; i++) h.inventory.push(generateItem(g, { itemLevel: 30, classId: 'shade', min: 'epic' })); v.characters.push(h); } const t = performance.now(); await s.save(v); const ms = performance.now() - t; const t2 = performance.now(); await s.load(); return { kb: Math.round(JSON.stringify(v).length / 1024), saveMs: Math.round(ms), loadMs: Math.round(performance.now() - t2) }; });
  assert.ok(size.saveMs < 1000 && size.loadMs < 1000); ok(`Sechs volle Charaktere: ${JSON.stringify(size)}`); await ctx.close();

  const blocked = await browser.newContext(); await blocked.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { value: { open() { throw new DOMException('gesperrt', 'SecurityError'); } } }); }); p = await bare(blocked);
  await p.evaluate(async () => { const s = window.S.createSaveStore(), v = await s.load(); v.resources.gold = 5; await s.save(v); }); assert.equal((await load(p)).gold, 5); ok('Gesperrte IndexedDB: Rückfall auf localStorage'); await blocked.close();
  const hung = await browser.newContext(); await hung.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { value: { open: () => ({}) } }); localStorage; }); p = await bare(hung);
  await p.evaluate(async () => { const s = window.S.createSaveStore(); const v = window.P.newProfile(); v.resources.gold = 6; void s.save(v); }); const t0 = Date.now(); r = await load(p); assert.equal(r.gold, 6); assert.ok(Date.now() - t0 < 4500, `Laden dauerte ${Date.now() - t0} ms`); ok('Hängende IndexedDB hält den Start nicht dauerhaft auf'); await hung.close();
  // Zusage des Browsers: Die gemeldete Antwort muss mit der des Browsers übereinstimmen
  const asked = await browser.newContext(); p = await bare(asked); r = await p.evaluate(async () => { const s = window.S.createSaveStore(), v = await s.load(), before = s.storage; v.characters.push(window.P.newCharacter('Boreas', 'guardian')); await s.save(v); for (let i = 0; i < 50 && s.storage.persistence === 'unknown'; i++) await new Promise((ok) => setTimeout(ok, 50)); return { before, after: s.storage, real: await navigator.storage.persisted() }; });
  assert.deepEqual(r.before, { persistence: 'unknown', mayExpire: false }); assert.deepEqual(r.after, { persistence: r.real ? 'granted' : 'denied', mayExpire: false }); ok(`Dauerhafter Speicher: Antwort des Browsers kommt an (${r.after.persistence})`); await asked.close();

}
/** Ganzes Spiel */
async function spiel() {
  // Charakter anlegen, Seite sofort verlassen, neu öffnen
  const game = await browser.newContext({ viewport: { width: 480, height: 270 } }), p = await game.newPage(); p.on('pageerror', (e) => errors.push(e.message)); const boot = () => p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120000 });
  await p.goto(url); await boot(); await p.evaluate(() => { window.__app.createCharacter('Boreas', 'guardian'); window.__app.updateSettings((s) => { s.volume.music = 0.25; }); }); await p.reload(); await boot();
  assert.deepEqual(await p.evaluate(() => [window.__app.character?.name, window.__app.settings.volume.music]), ['Boreas', 0.25]); ok('Spiel: Neuladen direkt nach einer Änderung verliert nichts');
  const text = await p.evaluate(() => window.__app.exportSave()); await game.close(); const other = await browser.newContext({ viewport: { width: 480, height: 270 } }); const q = await other.newPage(); await q.goto(url); await q.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120000 }); assert.equal(await q.evaluate((t) => window.__app.importSave(t).ok, text), true); await q.reload(); await q.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120000 }); assert.equal(await q.evaluate(() => window.__app.character?.name), 'Boreas'); ok('Export und Import zwischen zwei Browsern');
}
try {
  await Promise.all([modul(), spiel()]);
  assert.deepEqual(errors, []);
} catch (e) { console.error('✗', e); console.error(errors); code = 1; }
await browser.close(); await server.close(); process.exit(code);

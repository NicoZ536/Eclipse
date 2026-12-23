/**
 * Klang des Gepäcks, der Gesten und des Portals im laufenden Spiel: node e2e/audio.neu.mjs [gepaeck|gesten|portal]   ohne Angabe alles, zwei bis drei Minuten.
 * Spielt in der Basis: Gepäck auf, Stück nehmen, anlegen, sperren, ablegen, zu; dazu Gesten der Figuren und in einem Lauf der Fall des Bosses.
 * Verlangt: Jede Handlung hat genau ihren Klang, jede Datei ist da, das Portal klingt dort, wo es steht. Chromium, nicht Safari.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const what = process.argv.slice(2), on = (n) => !what.length || what.includes(n), server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}/`; let bad = 0; const check = (ok, text) => { if (!ok) bad++; console.log(ok ? '✓' : '✗', text); };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); page.setDefaultTimeout(15000); const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/Klang fehlt|Audio fehlt/.test(m.text())) errors.push(m.text()); }); await page.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
  await page.goto(url); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 }); await page.mouse.click(5, 5);
  await page.evaluate(async () => {
    const a = window.__app, { generateItem } = await import('/src/data/items/generate.ts').catch(() => ({})), { Rng } = await import('/src/core/rng.ts').catch(() => ({})); a.updateSettings((s) => { s.quality = 'low'; }); if (!a.profile.characters.length) a.createCharacter('Test', 'guardian'); const c = a.profile.characters[0]; c.level = 12; window.__made = !!generateItem && !!Rng;
    if (window.__made) { const rng = new Rng(7); c.inventory = ['weapon', 'chest', 'ring'].map((slot) => generateItem(rng, { slot, itemLevel: 10, classId: 'guardian', rarity: 'rare' })); }
    window.__heard = []; const p = a.audio.player, play = p.play.bind(p); p.play = (c2) => { const ok = play(c2); window.__heard.push({ name: c2.name, ok, at: c2.at, bus: c2.bus }); return ok; }; a.enterHub();
  });
  await page.waitForFunction(() => window.__app.screen === 'game', null, { timeout: 90000 }); await page.waitForFunction(() => ['ui_bag_open', 'ui_pick', 'ui_bag_close'].every((n) => window.__app.audio.bank.has(n)), null, { timeout: 60000 });
  const heard = async (act, wait = 700) => { await page.evaluate(() => { window.__heard.length = 0; }); await act(); await page.waitForTimeout(wait); return page.evaluate(() => window.__heard.filter((h) => h.bus === 'ui' && h.name !== 'hover').map((h) => h.name + (h.ok ? '' : '!'))); }, has = (l, n, what) => check(l.includes(n), `${what}: ${l.join(' ') || 'nichts'}`), press = (sel) => () => page.locator(sel).first().click();
  if (on('gepaeck')) {
  has(await heard(() => page.evaluate(() => window.__app.emit('panel', 'inventory')), 1500), 'ui_bag_open', 'Gepäck auf'); check(await page.evaluate(() => window.__made && window.__app.profile.characters[0].inventory.length === 3), 'drei Stücke im Gepäck'); await page.waitForTimeout(1500);
  const uid = (slot) => page.evaluate((s) => window.__app.profile.characters[0].inventory.find((i) => i.slot === s)?.uid, slot), id = await uid('chest'), kind = await page.evaluate(async (u) => (await import('/src/ui/core/gearSound.ts')).wearSound(window.__app.profile.characters[0].inventory.find((i) => i.uid === u)), id);
  has(await heard(press(`[data-fk="bag${id}"]`)), 'ui_pick', 'Stück genommen'); const lock = page.locator('.framed button, .panel button').filter({ hasText: /^Sperren$/ }).or(page.locator('button[aria-label*="perren"]')); if (await lock.count()) { has(await heard(() => lock.first().click()), 'ui_lock', 'gesperrt'); }
  has(await heard(press('[data-fk="act-main"]'), 900), kind, `angelegt (${kind})`); has(await heard(async () => { for (let i = 0; i < 4 && (await page.locator('.window').count()); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); } }), 'ui_bag_close', 'Gepäck zu');
  }
  if (on('gesten')) { // Ohne Grafikkarte läuft die Zeit der Figuren langsam: Eine Geste wird darum ausgelöst, von selbst kommende zählen mit.
    /* Beim ersten Mal wird der Klang erst geholt. */ await page.evaluate(() => window.__app.audio.preload.soon('ge_strap')); await page.waitForFunction(() => window.__app.audio.bank.has('ge_strap'), null, { timeout: 25000 });
    await page.evaluate(() => { window.__heard.length = 0; const a = window.__app; a.render.stage.figs.get(a.session.localId).emote('wear'); }); await page.waitForFunction(() => window.__heard.some((h) => h.name === 'ge_strap'), null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(300); const l = await page.evaluate(() => { const a = window.__app, me = a.session.state.actors.find((x) => x.id === a.session.localId); return window.__heard.filter((h) => /^(ge_|gear_)/.test(h.name) && h.at).map((h) => ({ ...h, d: Math.hypot(h.at.x - me.x, h.at.z - me.z) })); }), strap = l.find((h) => h.name === 'ge_strap'); check(!!strap && strap.ok && strap.d < 0.5, `Gurt festgezogen, an der Figur: ${l.map((h) => `${h.name}${h.ok ? '' : '!'} ${h.d.toFixed(1)} m`).join(', ') || 'nichts'}`); }
  if (on('portal')) { await page.evaluate(() => { const a = window.__app; a.profile.story.unlockedRegions = ['woods']; a.startExpedition('woods', 'wanderer'); }); await page.waitForFunction(() => window.__app.screen === 'game' && window.__app.session?.state.spec.regionId === 'woods', null, { timeout: 90000 }); await page.waitForTimeout(3000);
  const gate = await page.evaluate(async () => { const s = window.__app.session, w = s.world, me = s.state.actors.find((x) => x.id === s.localId); window.__heard.length = 0; const p = { x: me.x + 4, z: me.z }; w.addInteractable({ kind: 'exit_portal', ...p, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId: -1, data: {} }); w.state.run.bossDown = true; return p; }); await page.waitForTimeout(2500);
  const built = await page.evaluate(() => window.__heard.filter((h) => h.name === 'portal_build')); check(built.length === 1 && built[0].ok && Math.hypot(built[0].at.x - gate.x, built[0].at.z - gate.z) < 1, `Portal: ${built.length}-mal, ${built[0]?.ok ? 'hörbar' : 'stumm'}, am Portal`); }
  check(!errors.length, `Konsole: ${errors.slice(0, 3).join(' | ') || 'keine Fehler'}`);
} catch (e) { check(false, e.message); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);

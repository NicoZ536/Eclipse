/**
 * Beute im echten Browser: Gepäck mit altem und neuem Bestand, Händler, Schmiede und Bodenbeute in drei Formaten; dazu die längste Aufgabe beim ersten Öffnen eines Gepäcks mit 200 Stücken.
 * node e2e/beute.mjs <Bilderordner> [nur=quer|hoch|pc|messen]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const dir = process.argv[2] ?? '.', only = (process.argv.find((a) => a.startsWith('nur=')) ?? '').slice(4), kill = setTimeout(() => { console.error('✗ zu lange'); process.exit(1); }, 400_000); kill.unref();
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const VIEWS = { quer: { viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, hoch: { viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, pc: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } };
const errors = [];
async function start(view, mute) {
  const c = await browser.newContext(view), p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.message)); if (mute) await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  await p.goto(url); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
  await p.evaluate((q) => { const a = window.__app; a.updateSettings((s) => { s.quality = q; }); a.createCharacter('Torvald', 'guardian'); }, mute ? 'low' : 'medium'); return { c, p };
}
/** Füllt Gepäck und Körper: abwechselnd überall Bekanntes und Örtliches, dazu ein paar Einzelstücke */
const fill = (p, n) => p.evaluate(async (n) => {
  const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), { SOURCE_TEXT } = await import('/src/data/items/sources.ts'), a = window.__app, c = a.character, rng = new Rng(21), all = Object.keys(SOURCE_TEXT), R = ['common', 'uncommon', 'rare', 'epic', 'legendary'], S = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring'];
  c.level = 24; for (const b in a.profile.hub.buildings) a.profile.hub.buildings[b] = 3; const make = (i) => ({ ...generateItem(rng, { itemLevel: 22, classId: c.classId, rarity: R[Math.floor(i / 2) % 5], slot: S[Math.floor(i / 2) % 9], ...(i % 2 ? { at: all } : {}) }), isNew: false });
  for (const [i, s] of ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring'].entries()) c.equipment[s === 'ring' ? 'ring1' : s] = { ...generateItem(rng, { itemLevel: 22, classId: c.classId, rarity: 'epic', slot: s, at: all }), isNew: false }; c.inventory = Array.from({ length: n }, (_, i) => make(i)); return new Set(c.inventory.map((i) => i.baseId)).size;
}, n);
const inHub = async (p) => { await p.evaluate(() => { window.__app.enterHub(); }); await p.waitForFunction(() => window.__app.screen === 'game' && window.__app.session?.world && !window.__app.curtain?.up, null, { timeout: 90000 }); await p.waitForTimeout(800); };
const open = async (p, panel) => { await p.evaluate((x) => window.__app.emit('panel', x), panel); await p.waitForTimeout(2600); }, close = async (p) => { for (let i = 0; i < 4 && (await p.locator('.window').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(350); } };
try {
  for (const [name, view] of Object.entries(VIEWS)) {
    if (only && only !== name) continue; const { c, p } = await start(view); await fill(p, 40); await inHub(p);
    for (const panel of ['inventory', 'market', 'smithy']) { await open(p, panel); /* Keine leeren Zellen: Was zu sehen ist, hat sein Bild. */ const bare = await p.evaluate(() => [...document.querySelectorAll('.window .ware')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && q.top < innerHeight && q.bottom > 0 && getComputedStyle(e).backgroundImage === 'none'; }).length); if (bare) throw new Error(`${name} ${panel}: ${bare} Zellen ohne Bild`); await p.screenshot({ path: `${dir}/${name}-${panel}.png` }); await close(p); }
    // Bodenbeute: achtzehn örtliche Stücke in allen Seltenheiten rund um den Helden
    await p.evaluate(() => { const a = window.__app; a.profile.story.unlockedRegions = ['woods', 'sanctum']; a.startExpedition('sanctum', 'wanderer'); }); await p.waitForFunction(() => window.__app.screen === 'game' && window.__app.session?.map.regionId === 'sanctum' && !window.__app.curtain?.up, null, { timeout: 90000 }); await p.waitForTimeout(1500);
    await p.evaluate(async () => { const { ITEM_BASES } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), { generateItem } = await import('/src/data/items/generate.ts'), a = window.__app, s = a.session, w = s.world, me = w.actor(s.localId), rng = new Rng(5), R = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true]));
      ITEM_BASES.filter((b) => ['sanctum', 'drowned_oracle'].includes(b.from)).filter((_, k) => k % 4 === 0).slice(0, 18).forEach((b, i) => { const q = i % 6; w.spawnPickup({ kind: 'item', item: { ...generateItem(rng, { itemLevel: 20, classId: a.character.classId, slot: b.slot, rarity: R[q] }), baseId: b.id }, amount: 1, ownerId: s.localId, x: me.x + (q < 3 ? -1 : 1) * (q % 3 ? 2.4 + (q % 3) * 1.5 : 3.6), z: me.z + Math.floor(i / 6) * 1.9 - 2 + (q % 3 ? 0 : 0.9) }); }); });
    await p.addStyleTag({ content: '#ui{visibility:hidden}' }); await p.waitForTimeout(5000); await p.screenshot({ path: `${dir}/${name}-boden.png` });
    await c.close(); console.log('✓', name);
  }
  if (!only || only === 'messen') {
    const { c, p } = await start(VIEWS.quer, true), kinds = await fill(p, 200); await p.evaluate(() => { const a = window.__app; a.profile.story.unlockedRegions = ['woods']; a.startExpedition('woods', 'wanderer'); }); await p.waitForFunction(() => window.__app.screen === 'game' && window.__app.session?.world && !window.__app.curtain?.up, null, { timeout: 90000 }); await p.waitForTimeout(3000); // unterwegs wird nichts vorab gewärmt
    const cd = await c.newCDPSession(p), events = []; cd.on('Tracing.dataCollected', (e) => events.push(...e.value)); await cd.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cd.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'blink.user_timing', 'toplevel', 'disabled-by-default-devtools.timeline'] } });
    await p.evaluate(() => { performance.mark('auf'); window.__app.emit('panel', 'inventory'); }); await p.waitForTimeout(9000); const ready = new Promise((go) => cd.once('Tracing.tracingComplete', go)); await cd.send('Tracing.end'); await ready;
    // Aufgaben des Hauptfadens ab dem Öffnen; „Bilder“ sind Zeitmarken aus panels/wares und das Rastern der SVGs
    const mark = events.find((e) => e.name === 'auf'), main = events.filter((e) => e.pid === mark.pid && e.tid === mark.tid && e.ts + (e.dur ?? 0) >= mark.ts), tasks = main.filter((e) => e.name === 'RunTask' && e.dur > 20_000).sort((x, y) => x.ts - y.ts), art = main.filter((e) => e.cat.includes('user_timing') && e.name === 'bild' && e.ph === 'b').map((e) => [e.ts, main.find((x) => x.name === 'bild' && x.ph === 'e' && x.ts >= e.ts)?.ts ?? e.ts]);
    console.log(`Gepäck mit 200 Stücken, ${kinds} Formen, Rechner 4× gebremst. Aufgaben über 20 ms:`); for (const t of tasks) { const inside = main.filter((e) => e.ts >= t.ts && e.ts + (e.dur ?? 0) <= t.ts + t.dur), sum = (n) => Math.round(inside.filter((e) => e.name === n).reduce((v, e) => v + e.dur, 0) / 1000); console.log(`  +${Math.round((t.ts - mark.ts) / 1000)} ms: ${Math.round(t.dur / 1000)} ms, davon Bilder ${Math.round(art.filter(([x]) => x >= t.ts && x < t.ts + t.dur).reduce((v, [x, y]) => v + y - x, 0) / 1000)}, Skript ${sum('FunctionCall') + sum('EvaluateScript')}, Stil ${sum('UpdateLayoutTree')}, Aufbau ${sum('Layout')}, Malen ${sum('Paint') + sum('PrePaint')}`); }
    console.log('Bilder zusammen', Math.round(art.reduce((v, [x, y]) => v + y - x, 0) / 1000), 'ms, längstes', Math.round(Math.max(0, ...art.map(([x, y]) => y - x)) / 1000), 'ms'); await p.screenshot({ path: `${dir}/messung-gepaeck.png` }); await c.close();
  }
  if (errors.length) { console.error('✗', errors); process.exitCode = 1; }
} catch (e) { console.error('✗', e.message, errors); process.exitCode = 1; } finally { await browser.close(); await server.close(); process.exit(process.exitCode ?? 0); }

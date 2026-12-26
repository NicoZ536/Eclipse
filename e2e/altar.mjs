/**
 * Altar der vier Wege im echten Browser, nur mit echten Tipps, Klicks und Tasten: hingehen, wählen, bezahlen, verwandeln, eine Mission kämpfen, neu laden, zurückwechseln.
 *   node e2e/altar.mjs [quer,pc,taste] [Bilderordner]     Ohne Ordner zeichnet die Welt nichts, dann dauert ein Durchgang rund eine Minute
 */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
const [which = 'quer,pc', dir] = process.argv.slice(2); if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const home = (p) => p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up && window.__app.session?.state.run.phase === 'hub', null, { timeout: 180_000 });
/** Stand des Charakters, auf das Prüfbare verkürzt */
const state = (p) => p.evaluate(() => { const a = window.__app, c = a.character, s = a.session, me = s?.state.actors.find((x) => x.id === s.localId); return { cls: c.classId, gold: a.profile.resources.gold, level: c.level, worn: Object.fromEntries(Object.entries(c.equipment).map(([k, i]) => [k, i.uid])), all: [...Object.values(c.equipment), ...c.inventory].map((i) => i.uid).sort(), gifts: [...Object.values(c.equipment), ...c.inventory].filter((i) => i.gift).length, attributes: c.attributes, points: c.attributePoints, talents: c.talents, body: me?.defId, path: s?.state.interactables.find((i) => i.kind === 'path_altar')?.data.path }; });

async function run(kind) {
  const touch = kind === 'quer', errors = []; let p, browser = null;
  /** Öffnet das Spiel. War es schon offen, wird der Browser ganz geschlossen und mit dem gespeicherten Stand neu gestartet: Ein Neuladen wartet ohne Grafikkarte minutenlang auf die alte Welt. */
  const fresh = async () => {
    const kept = browser ? await p.context().storageState({ indexedDB: true }) : undefined; await browser?.close(); browser = await launch();
    const ctx = await browser.newContext({ viewport: touch ? { width: 852, height: 393 } : { width: 1280, height: 720 }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1, storageState: kept }); if (touch) await ctx.addInitScript(() => { document.documentElement.style.setProperty('--sal', '59px'); });
    // Ohne Grafikkarte kostet jedes Bild rund eine halbe Sekunde: Gezeichnet wird nur für Aufnahmen und das Standbild der Figur, Welt und Oberfläche laufen immer
    await ctx.addInitScript((shots) => { window.__draw = 0; window.__shots = shots; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const real = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { if (window.__draw > 0) real.apply(this, a); }; } }, !!dir);
    p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !m.location().url.includes('/api/')) errors.push(m.text()); }); await p.goto(url); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60_000 });
    await p.evaluate(() => { const r = window.__app.render, f = r.still; r.still = (...a) => { if (!window.__shots) return Promise.resolve(null); window.__draw++; return f.apply(r, a).finally(() => { window.__draw--; }); }; });
  };
  const t0 = Date.now(), shot = async (n, frames = 2) => { console.log(`${kind} ${((Date.now() - t0) / 1000).toFixed(1)} s: ${n}`); if (!dir) return; await p.evaluate((k) => new Promise((ok) => { window.__draw++; let i = 0; const f = () => (++i > k ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), frames); await p.screenshot({ path: `${dir}/${kind}-${n}.png` }); await p.evaluate(() => { window.__draw--; }); };
  /** Tippt auf die Mitte des sichtbaren Elements; vorher muss dort wirklich dieses Element liegen */
  const press = async (sel) => {
    const l = p.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 20_000 }); await p.waitForTimeout(350); const b = await l.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; const hit = await p.evaluate(([q, u, v]) => { const e = document.elementFromPoint(u, v); return !!e?.closest(q); }, [sel, x, y]); assert(hit, `${sel} ist verdeckt`);
    assert(b.width >= 44 && b.height >= 44, `${sel} ist zu klein: ${b.width}×${b.height}`); if (kind === 'taste') { await l.focus(); await p.keyboard.press('Enter'); } else if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(450);
  };
  /** Vor den Altar stellen und ihn mit dem Aktionsschild oder der Taste benutzen */
  const visit = async () => {
    await p.evaluate(() => { const w = window.__app.session.world, a = w.state.interactables.find((i) => i.kind === 'path_altar'), me = w.actor(window.__app.session.localId), at = w.freeSpot(a.x + 1.35, a.z + 1.35, me.radius); me.x = me.px = at.x; me.z = me.pz = at.z; me.facing = Math.PI * 1.25; }); await p.waitForTimeout(1500);
    for (let i = 0; i < 4 && !(await p.locator('.st-altar').count()); i++) { if (touch) await press('.t-pill.on'); else { await p.keyboard.press('KeyG'); await p.waitForTimeout(500); } } await p.locator('.pa-card').first().waitFor({ timeout: 15_000 });
  };
  const choose = async (id) => { await press(`[data-fk="path-${id}"]`); await p.waitForTimeout(1800); }, pay = async () => { await press('[data-fk="change"]'); await press('.ask .btn.primary'); };

  await fresh();
  await p.evaluate(async () => {
    const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), { learnTalent, spendAttribute, talentStatus } = await import('/src/meta/actions.ts'), { Talents } = await import('/src/sim/registry.ts'), a = window.__app, rng = new Rng(7);
    a.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_turn', 'tip_keep']; }); const c = a.createCharacter('Torvald', 'guardian'), q = a.profile; c.level = 12; c.attributePoints = 33; c.talentPoints = 11; q.resources.gold = 2400; q.story.flags.prolog_done = 1; q.story.flags.talk_veyra_first = 1;
    for (const s of ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring1', 'ring2']) c.equipment[s] = { ...generateItem(rng, { itemLevel: 12, classId: 'guardian', slot: s.replace(/\d/, ''), rarity: 'rare' }), isNew: false }; for (let i = 0; i < 9; i++) c.inventory.push(generateItem(rng, { itemLevel: 10, classId: 'guardian', rarity: 'uncommon' }));
    spendAttribute('strength', 20)(q, c); spendAttribute('vitality', 13)(q, c); for (let n = 0; n < 11; n++) { const t = Talents.all().find((x) => x.classId === 'guardian' && ['available', 'learned'].includes(talentStatus(c, x.id).state)); if (t) learnTalent(t.id)(q, c); } q.resources.gold = 2400; a.enterHub();
  }); await home(p); await p.waitForTimeout(3500);
  // Reesa spricht nach dem Aufwachen von selbst: wegtippen, was da ist
  for (let i = 0; i < 12 && (await p.locator('.layer-modal .dialog, .layer-modal button').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); }
  await shot('0-zuflucht'); await visit(); await shot('1-karten'); const before = await state(p); assert.equal(before.body, 'guardian');
  // Zu wenig Gold: Der Altar nennt die Lücke, der Knopf ruht
  await choose('arcanist'); assert.match(await p.locator('.st-sheet .bl-why').innerText(), /100\sGold/); assert(await p.locator('[data-fk="change"]').isDisabled()); await shot('2-zu-wenig'); if (touch) await press('.st-close');
  await p.evaluate(() => { const a = window.__app; a.profile.resources.gold = 6000; a.emit('profile'); }); await choose('arcanist'); await shot('3-uebersicht'); await press('[data-fk="change"]'); await shot('4-rueckfrage'); await press('.ask .btn:not(.primary)'); assert.equal((await state(p)).cls, 'guardian'); // abgebrochen kostet nichts
  await pay(); await p.waitForTimeout(500); await shot('5-licht'); await p.waitForFunction(() => { const s = window.__app.session; return s.state.actors.find((x) => x.id === s.localId).defId === 'arcanist'; }, null, { timeout: 30_000 }); await p.waitForTimeout(250); await shot('6-leuchten'); await p.waitForTimeout(2500); await shot('7-verwandelt');
  const after = await state(p); assert.deepEqual([after.cls, after.gold, after.level, after.path, after.points, after.gifts], ['arcanist', 3500, 12, 'arcanist', 33, 2]); for (const u of before.all) assert(after.all.includes(u), 'ein Gegenstand fehlt');
  // Mission mit der neuen Klasse: hinein, zuschlagen, zaubern
  await p.evaluate(() => window.__app.startExpedition('woods', 'wanderer')); await p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up && window.__app.session?.state.run.phase === 'active', null, { timeout: 240_000 });
  await p.evaluate(() => { const s = window.__app.session, w = s.world, me = w.actor(s.localId); for (let i = 0; i < 3; i++) w.spawnEnemy('lost', me.x + 3 + i, me.z + 2, { level: 3, roomId: w.room(me.x, me.z) }); me.stats.maxHp *= 1; }); await p.waitForTimeout(400);
  const cast = await p.evaluate(() => { const s = window.__app.session, me = s.world.actor(s.localId); return { cls: me.defId, abilities: me.setup.abilities, energy: me.energy }; }); assert.equal(cast.cls, 'arcanist'); assert.equal(cast.abilities[0], 'arcane_missiles');
  if (touch) { /* Alle sichtbaren Kampftasten der Reihe nach antippen: Angriff liegt am weitesten unten rechts */ const keys = await p.locator('.t-btn:visible').evaluateAll((l) => l.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 40).map((r) => [r.x + r.width / 2, r.y + r.height / 2]).sort((a, b) => b[0] + b[1] - a[0] - a[1])); assert(keys.length > 4); for (let i = 0; i < 3; i++) { for (const [x, y] of keys) { await p.touchscreen.tap(x, y); await p.waitForTimeout(180); } if (i === 1) await shot('8-kampf'); } }
  else { await p.mouse.move(760, 430); for (let i = 0; i < 6; i++) { await p.keyboard.press(['KeyQ', 'KeyE', 'KeyR', 'KeyF'][i % 4]); await p.mouse.down(); await p.waitForTimeout(350); await p.mouse.up(); if (i === 2) await shot('8-kampf'); } }
  await p.waitForTimeout(1200); const hit = await p.evaluate(() => { const s = window.__app.session, l = s.world.lootOf(s.localId); return l.damage; }); assert(hit > 0, 'die neue Klasse macht keinen Schaden'); assert.match(await p.evaluate(() => window.__app.classBlock), /Expedition/); assert.equal((await p.evaluate(() => window.__app.changeClass('shade'))).ok, false);
  await p.evaluate(() => window.__app.abandonRun()); await p.waitForFunction(() => window.__app.screen === 'result', null, { timeout: 60_000 }); await p.evaluate(() => window.__app.returnToHub()); await home(p); await p.waitForTimeout(1200);
  // Spiel zu und neu geöffnet: Der Stand hält, danach zurück auf den alten Weg
  const kept = await state(p); await p.evaluate(() => window.__app.quitToTitle()); await p.waitForTimeout(600); await fresh(); await p.evaluate(() => window.__app.enterHub()); await home(p); await p.waitForTimeout(2500); assert.deepEqual({ ...(await state(p)), gold: 0 }, { ...kept, gold: 0 });
  for (let i = 0; i < 8 && (await p.locator('.layer-modal button').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); }
  await visit(); await shot('9-karten-danach'); await choose('guardian'); await shot('10-zurueck'); await pay(); await p.waitForFunction(() => { const s = window.__app.session; return s.state.actors.find((x) => x.id === s.localId).defId === 'guardian'; }, null, { timeout: 30_000 }); await p.waitForTimeout(2500); await shot('11-wieder-da');
  const back = await state(p); assert.deepEqual([back.cls, back.worn, back.attributes, back.talents, back.points], ['guardian', before.worn, before.attributes, before.talents, before.points]); for (const u of kept.all) assert(back.all.includes(u), 'ein Gegenstand fehlt'); assert.equal(back.gold, kept.gold - 2500); assert.deepEqual(errors, []); await browser.close(); console.log(`${kind}: in Ordnung, ${Math.round((Date.now() - start) / 1000)} s`);
}
const start = Date.now(), done = await Promise.allSettled(which.split(',').map(run)); done.forEach((r, i) => { if (r.status === 'rejected') console.error(`${which.split(',')[i]}: ${r.reason?.stack ?? r.reason}`); });
await server.close(); process.exit(done.some((r) => r.status === 'rejected') ? 1 : 0);

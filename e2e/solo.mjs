/**
 * Durchspieltest über die echte Oberfläche: Touch am Telefon quer (852×393), nur Tippen, Wischen und Joystick auf sichtbare Stellen.
 * Kämpfe werden über window.__app verkürzt, Menüs und Wege nicht.
 * node e2e/solo.mjs [--shots ordner] [--nur teil,teil]   Teile: klassen, lauf, basis, stand, niederlage
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Thumbs, wait } from './solo/kit.mjs';
import { Quest, drops, foes, world } from './solo/play.mjs';

const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1]; }, shots = opt('shots'), only = opt('nur')?.split(','), LIMIT = 30 * 60_000;
if (shots) mkdirSync(shots, { recursive: true });
let current = 'Start'; const killOwn = () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)]); // nur eigene Kindprozesse
const abort = (why) => { console.error(`✗ abgebrochen: ${why}, bei: ${current}`); report(); killOwn(); process.exit(1); };
setTimeout(() => abort(`Zeitlimit ${LIMIT / 60_000} min`), LIMIT).unref(); process.on('SIGTERM', () => abort('SIGTERM')); process.on('SIGINT', () => abort('SIGINT'));

const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

// ---------------------------------------------------------------- Schritte
const results = [], passed = new Set(), t0 = Date.now(), secs = () => `${Math.round((Date.now() - t0) / 1000)} s`; let page = null, t = null, errors = [];
/** Ein Prüfschritt. Fehler werden gesammelt; Schritte, deren Voraussetzung (`needs`) fehlt, gelten als übersprungen. */
async function step(name, fn, needs = []) {
  const miss = needs.filter((n) => !passed.has(n)); if (miss.length) { results.push({ name, state: '–' }); console.log(`– ${name} (übersprungen, es fehlt: ${miss.join(', ')})`); return; }
  current = name; const before = errors.length;
  try { const note = await fn(); if (errors.length > before) throw new Error(`Fehler in der Seite: ${errors.slice(before).join(' | ')}`); passed.add(name); results.push({ name, state: '✓' }); console.log(`✓ ${name}${note ? ` – ${note}` : ''} (${secs()})`); }
  catch (e) {
    results.push({ name, state: '✗', why: e.message.split('\n')[0] }); console.log(`✗ ${name}: ${e.message.split('\n').slice(0, 6).join('\n  ')} (${secs()})`);
    if (shots) await page?.screenshot({ path: `${shots}/fehler-${results.length}.png` }).catch(() => {});
    await tidy().catch(() => {});
  }
}
/** Schließt nach einem Fehlschlag offene Fenster, damit er keine Folgefehler vortäuscht. */
async function tidy() { for (let i = 0; i < 4 && t; i++) { if (await t.find('.ask')) await t.tap('.ask button', undefined, { ms: 1500 }); else if (await t.find('.window')) await t.tap('.window-head button', 'Schließen', { ms: 1500 }); else break; } }
const shot = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${n}.png` }); };
function report() { const n = (s) => results.filter((r) => r.state === s).length; console.log(`\n${n('✓')} bestanden, ${n('✗')} fehlgeschlagen, ${n('–')} übersprungen in ${secs()}`); for (const r of results) if (r.state === '✗') console.log(`  ✗ ${r.name}: ${r.why}`); }

// ---------------------------------------------------------------- Handgriffe
const until = (fn, arg, ms = 60000) => page.waitForFunction(fn, arg, { timeout: ms, polling: 100 });
const get = (fn, arg) => page.evaluate(fn, arg), hero = () => get(() => structuredClone(window.__app.character)), titleReady = () => until(() => window.__app?.screen === 'title', null, 90000);
/** Neues Gerät: eigener Browserspeicher, wahlweise mit Berechtigungen */
async function device() {
  await page?.context().close(); const ctx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, acceptDownloads: true }); await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin });
  page = await ctx.newPage(); page.setDefaultNavigationTimeout(90000); errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text()); }); /* ohne Spielserver antwortet der Bau mit 502 */ t = await Thumbs.on(page); await page.goto(url); await titleReady(); await wait(600);
}
const inHub = () => until(() => window.__app.screen === 'game' && window.__app.session?.state.run.phase === 'hub'), menu = (name) => t.tap('.layer-hud .hud-btn', name), closeWindow = () => t.tap('.window-head button', 'Schließen');
const building = (id) => get((b) => { const i = window.__app.session.state.interactables.find((x) => x.kind === 'building' && x.data.building === b); return { x: i.x, z: i.z }; }, id);
/** Geht zu einem Gebäude und betritt es über das Aktionsschild. */
async function enter(id, title) { const r = await t.walk(await building(id), { near: 2, ms: 40000 }); assert.equal(r, 'da', `Weg unterbrochen: ${r}`); await t.tap('.t-pill.on', undefined, { ms: 5000 }); await t.see('.window-head', title); }
async function wake(cls, name) {
  await t.tap('.menu-entry', 'Neues Spiel'); await t.tap(`.class-row[data-fk="${cls}"]`); assert.equal((await t.find(`.class-row[data-fk="${cls}"][aria-checked="true"]`))?.inside, true, 'Klasse nicht ausgewählt');
  await t.tap('input.field'); await page.keyboard.type(name); await page.keyboard.press('Enter'); await get(() => { const a = window.__app, make = a.createCharacter.bind(a); a.createCharacter = (...x) => { const c = make(...x); a.profile.story.flags.prolog_done = 1; delete a.createCharacter; return c; }; }); /* Film und erste Mission prüft e2e/prolog.mjs */ await t.tap('.name-row button', 'Erstellen'); await inHub(); const c = await hero(); assert.deepEqual([c.name, c.classId], [name, cls]);
}
async function depart() { await enter('portal', 'Portal'); await t.tap('[data-fk="rg-woods"]'); await t.tap('.window button', 'Aufbrechen'); await until(() => window.__app.session?.state.run.phase === 'active' && window.__app.session.state.spec.regionId === 'woods'); }
async function toTitle() { await menu('Menü'); await t.tap('.window button', 'Zum Titel'); if (await t.find('.ask')) await t.tap('.ask button:last-child'); await until(() => window.__app.screen === 'title'); await wait(500); }
const settings = async (tab) => { await menu('Menü'); await t.tap('.window button', 'Einstellungen'); await t.tap('.folio-tab', tab); };

/** Nur für Teilläufe ohne „lauf“: ein echter Kampf, dann verkürzter Sieg, damit es etwas auszugeben gibt. */
async function quickHome() {
  await device(); await step('Spielheld erwacht in der Basis', async () => { await wake('shade', 'Nyxa'); });
  await step('Heimkehr und Ergebnis', async () => { await depart(); await new Quest(t, () => {}).run({ ms: 180000, stop: (q) => q.fought }); await world(page, (app, s, w, me) => { const b = w.spawnEnemy('hollow_stag', me.x, me.z, { level: 3 }); w.damage(me, b, { amount: 1e7, flat: true, element: 'arcane' }); const l = w.lootOf(me.id); l.xp += 900; Object.assign(l.resources, { gold: 700, moonwood: 40 }); w.endRun(true); }); await until(() => window.__app.screen === 'result'); await wait(2000); await t.tap('.screen.result button', 'Ans Feuer', { ms: 12000 }); await inHub(); return 'verkürzt für diesen Teillauf'; });
}
const PARTS = {
  async klassen() {
    await device();
    await step('Titelbild mit Hauptmenü', async () => { for (const e of ['Neues Spiel', 'Gemeinsam', 'Einstellungen']) await t.see('.menu-entry', e); await shot('titel'); });
    for (const [cls, name] of [['guardian', 'Torvald'], ['arcanist', 'Elowen'], ['soulcaller', 'Morwen'], ['shade', 'Nyxa']])
      await step(`Charakter anlegen: ${name} (${cls})`, async () => { if ((await get(() => window.__app.screen)) !== 'title') await toTitle(); await wake(cls, name); assert.equal(await get(() => window.__app.session.state.actors.find((a) => a.id === window.__app.session.localId).defId), cls); await shot(`basis-${cls}`); });
    await step('Vier Wanderer stehen zur Wahl', async () => { await toTitle(); await t.tap('.menu-entry[data-fk="Spielstände"]'); for (const n of ['Torvald', 'Elowen', 'Morwen', 'Nyxa']) await t.see('.char-row', n); await t.tap('.char-row', 'Elowen'); await t.see('.char-card', 'Elowen'); await t.tap('.char-card button', 'Ans Feuer'); await inHub(); assert.equal((await hero()).name, 'Elowen'); });
  },
  async lauf() {
    await device();
    await step('Spielheld erwacht in der Basis', async () => { await wake('shade', 'Nyxa'); });
    await step('Einstellungen: Bildqualität niedrig', async () => { await settings('Grafik'); await t.tap('.window button', 'Niedrig', { exact: true }); assert.equal(await get(() => window.__app.settings.quality), 'low'); await closeWindow(); await closeWindow(); }, ['Spielheld erwacht in der Basis']);
    await step('Pause hält die Welt an', async () => { await menu('Menü'); const a = await get(() => window.__app.session.state.tick); await wait(700); assert.equal(await get(() => window.__app.session.state.tick), a, 'Zeit läuft im Menü weiter'); await t.tap('.window button', 'Weiter'); await wait(500); assert.ok((await get(() => window.__app.session.state.tick)) > a, 'Zeit steht nach „Weiter“'); }, ['Spielheld erwacht in der Basis']);
    await step('Zum Portal laufen und aufbrechen', async () => { await depart(); await shot('wald'); }, ['Spielheld erwacht in der Basis']);
    const q = new Quest(t, (s) => console.log(`  · ${s}`));
    await step('Expedition: Wegweiser bis zum Boss folgen', async () => { await q.run({ ms: 330000, stop: () => q.seen.phases.size > 0 && get(() => !!window.__app.session.state.interactables.find((i) => i.kind === 'exit_portal')) }); assert.equal((await t.look()).phase, 'active', 'Lauf vorzeitig beendet'); await shot('boss-besiegt'); return `${q.seen.fights} Kämpfe, ${q.seen.pickups} Funde aufgehoben`; }, ['Zum Portal laufen und aufbrechen']);
    const EXP = ['Expedition: Wegweiser bis zum Boss folgen'];
    await step('Beute aufgehoben', async () => { const l = await world(page, (a, s, w, me) => s.state.run.loot[me.id].items.length); assert.ok(q.seen.pickups > 5 && l > 2, `nur ${q.seen.pickups} Funde, ${l} Gegenstände`); return `${l} Gegenstände`; }, EXP);
    await step('Lebensanzeige bleibt im Rahmen', async () => assert.equal(q.seen.overfull, '', 'zeigt mehr als das Maximum'), EXP);
    await step('Segen gewählt', async () => { assert.ok(q.seen.boons >= 2, `nur ${q.seen.boons}`); return String(q.seen.boons); }, EXP);
    await step('Boss durchläuft drei Phasen', async () => assert.deepEqual([...q.seen.phases].sort(), [1, 2, 3]), EXP);
    await step('Heimkehr und Ergebnis', async () => { await q.run({ ms: 60000 }); await until(() => window.__app.screen === 'result'); await wait(2500); await shot('ergebnis'); const s = await get(() => window.__app.summary); assert.equal(s.victory, true); await t.see('.screen.result', 'Heimgebracht'); await t.tap('.screen.result button', 'Ans Feuer', { ms: 12000 }); await inHub(); const c = await hero(); assert.ok(c.level > 1 && c.inventory.length === s.itemsKept.length); return `Level ${c.level}, ${c.inventory.length} Gegenstände`; }, EXP);
    if (t.snags.length) console.log(`  · Festgehakt an: ${t.snags.join('; ')}`);
  },
  async basis() {
    const HOME = ['Heimkehr und Ergebnis']; if (!passed.has(HOME[0])) await quickHome();
    await step('Fund im Inventar ausrüsten', async () => { await menu('Gepäck'); const uid = (await get(() => document.querySelector('[data-fk^="bag"]').dataset.fk)).slice(3); await t.tap(`[data-fk="bag${uid}"]`); await t.tap('.window button', 'Anlegen', { exact: true }); const c = await hero(); assert.ok(Object.values(c.equipment).some((i) => i.uid === uid), 'Fund ist nicht angelegt'); assert.ok(!c.inventory.some((i) => i.uid === uid)); assert.equal(await get((u) => window.__app.session.state.actors.find((a) => a.id === window.__app.session.localId).look.weaponTier >= 0 && !!u, uid), true); await shot('inventar'); await closeWindow(); }, HOME);
    await step('Attribut- und Talentpunkt verteilen', async () => {
      await menu('Charakter'); const a = await hero(); await t.tap('[data-fk="dexterity+1"]'); assert.equal((await hero()).attributes.dexterity, a.attributes.dexterity + 1); await t.tap('.window .tab', 'Talente'); await t.tap('.talent.can'); await t.tap('[data-fk="learn"]'); const b = await hero(); assert.equal(b.talentPoints, a.talentPoints - 1); assert.equal(Object.keys(b.talents).length, 1); await shot('talent'); await closeWindow();
    }, HOME);
    await step('Schmiede ausbauen', async () => { await enter('smithy', 'Schmiede'); await t.tap('.window .tab', 'Ausbau'); await t.tap('.window button', 'Ausbauen', { exact: true }); assert.equal(await get(() => window.__app.profile.hub.buildings.smithy), 1); }, HOME);
    await step('Fenster bleibt nach dem Ausbau offen', async () => { await wait(400); assert.ok(await t.find('.window'), 'Fenster schließt sich von selbst, das Ergebnis des Ausbaus ist nicht zu sehen'); }, ['Schmiede ausbauen']);
    await step('Ausbau ist in der Welt sichtbar', async () => { if (await t.find('.window')) await closeWindow(); assert.equal(await get(() => window.__app.session.state.interactables.find((i) => i.data.building === 'smithy').data.level), 1); }, ['Schmiede ausbauen']);
    await step('Neu laden: alles ist noch da', async () => { const a = await hero(), r = await get(() => structuredClone(window.__app.profile.resources)), built = await get(() => ({ ...window.__app.profile.hub.buildings })); await wait(1000); await page.reload(); await titleReady(); t.points.clear(); await t.see('.menu-entry[data-fk="Fortsetzen"]'); const b = await hero(); for (const k of ['name', 'level', 'xp', 'attributes', 'talents', 'equipment', 'inventory']) assert.deepEqual(b[k], a[k], k); assert.deepEqual(await get(() => window.__app.profile.resources), r); assert.deepEqual(await get(() => window.__app.profile.hub.buildings), built); await t.tap('.menu-entry[data-fk="Fortsetzen"]'); await inHub(); }, HOME);
  },
  async stand() {
    if (!page) { await device(); await step('Spielheld erwacht in der Basis', async () => { await wake('shade', 'Nyxa'); }); }
    const HOME = ['Spielheld erwacht in der Basis']; let text = '', copied = null;
    await step('Spielstand als Text kopieren', async () => { await settings('Spielstand'); await t.tap('.window button', 'Text kopieren'); text = await get(() => navigator.clipboard.readText()); copied = await hero(); assert.match(text, /^ECLIPSE1:/); }, HOME);
    await step('Spielstand als Datei sichern', async () => { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), t.tap('.window button', 'Als Datei sichern')]); assert.match(d.suggestedFilename(), /\.txt$/); }, ['Spielstand als Text kopieren']);
    await step('Unsinn wird beim Laden abgewiesen', async () => { await t.tap('textarea.field'); await page.keyboard.insertText('Das ist kein Spielstand'); await t.tap('.window button', 'Text laden'); await t.tap('.ask button', 'Ersetzen'); await t.see('.set-error', 'Spielstand'); assert.equal((await hero()).name, 'Nyxa'); }, ['Spielstand als Text kopieren']);
    await step('Sicherung wiederherstellen', async () => {
      // Eine Änderung über die Oberfläche löst ein weiteres Speichern aus; der vorige Stand wird dabei zur Sicherung
      await t.tap('.folio-tab', 'Grafik'); await t.tap('[data-fk="Bildrate anzeigen"]'); for (let i = 0; i < 20 && !(await get(async () => (await window.__app.backups()).length)); i++) await wait(1000); assert.ok(await get(async () => (await window.__app.backups()).length), 'keine Sicherung vorhanden');
      await t.tap('.folio-tab', 'Spielstand'); assert.equal(await get(() => window.__app.settings.showFps), true); await t.tap('.window button', 'Wiederherstellen', { ms: 4000 }); if (await t.find('.ask')) await t.tap('.ask button:last-child'); await until(() => window.__app.screen === 'title'); assert.equal((await hero())?.name, 'Nyxa'); assert.equal(await get(() => window.__app.settings.showFps), false, 'Die Sicherung vor der Änderung wurde nicht geladen');
      await wait(1200); await page.reload(); await titleReady(); assert.equal(await get(() => window.__app.settings.showFps), false, 'Wiederhergestellter Stand übersteht das Neuladen nicht'); assert.ok(await get(async () => (await window.__app.backups()).length), 'Der ersetzte Stand ist nicht gesichert');
    }, ['Spielstand als Text kopieren']);
    await step('Spielstand auf neuem Gerät laden', async () => { const old = copied; await device(); await t.tap('.menu-entry', 'Einstellungen'); await t.tap('.folio-tab', 'Spielstand'); await t.tap('textarea.field'); await page.keyboard.insertText(text); await t.tap('.window button', 'Text laden'); await t.tap('.ask button', 'Ersetzen'); await until((n) => window.__app.character?.name === n, 'Nyxa'); if (await t.find('.window')) await closeWindow(); await t.tap('.menu-entry[data-fk="Fortsetzen"]'); await inHub(); const c = await hero(); assert.equal(c.level, old.level); assert.equal(c.inventory.length, old.inventory.length); }, ['Spielstand als Text kopieren']);
  },
  async niederlage() {
    if (!page || !(await get(() => window.__app?.session?.state.run.phase === 'hub'))) { await device(); await step('Spielheld erwacht in der Basis', async () => { await wake('shade', 'Nyxa'); }); }
    await step('Zweite Expedition beginnen', async () => { await depart(); await wait(800); });
    await step('Niederlage: fallen, Ergebnis, zurück ans Feuer', async () => {
      const deaths = (await hero()).stats.deaths; await new Quest(t, () => {}).run({ ms: 180000, stop: async (q) => q.fought && (await foes(page)).length === 0 && (await drops(page)).filter((d) => d.d < 14).length === 0 });
      await world(page, (app, s, w, me) => { for (const a of w.heroes) { a.statuses = a.statuses.filter((x) => x.id !== 'invulnerable'); w.damage(null, a, { amount: 1e7, flat: true, element: 'shadow', unblockable: true }); } }); await wait(700); await shot('gefallen');
      await until(() => window.__app.screen === 'result', null, 180000); await wait(2500); await shot('niederlage'); const s = await get(() => window.__app.summary); assert.equal(s.victory, false); assert.ok(s.xpGained > 0, 'Erfahrung ging verloren'); await t.tap('.screen.result button', 'Ans Feuer', { ms: 12000 }); await inHub(); assert.equal((await hero()).stats.deaths, deaths + 1);
    }, ['Zweite Expedition beginnen']);
    await step('Expedition über das Menü abbrechen', async () => { await depart(); await menu('Menü'); await t.tap('.window button.risky'); await t.tap('.ask button:last-child'); await until(() => window.__app.screen === 'result', null, 120000); await t.tap('.screen.result button', 'Ans Feuer', { ms: 12000 }); await inHub(); }, ['Niederlage: fallen, Ergebnis, zurück ans Feuer']);
  },
};

let code = 0;
try { for (const [name, part] of Object.entries(PARTS)) if (!only || only.includes(name)) { console.log(`\n— ${name}`); await part(); } } catch (e) { code = 1; console.error(`✗ außerhalb eines Schritts, bei: ${current}\n`, e); }
report(); if (results.some((r) => r.state !== '✓')) code = 1;
await Promise.race([browser.close().then(() => server.close()), wait(5000)]); killOwn(); process.exit(code);

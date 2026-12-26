/**
 * Jedes neue Spiel ist ein eigener Spielstand: altes Konto mit zwei Wanderern laden, neues Spiel, Film, erste Mission, frische Zuflucht, zurück zum alten, neu laden, löschen.
 * Zwei Geräte zugleich, gegen den echten Dienst. node e2e/spielstand.mjs [--fertig: vorhandenen Bau benutzen] [--shots ordner]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { PASSWORD, buildAll, devices, game, launch, steps, until, wait } from './spielserver.mjs';
const args = process.argv.slice(2), shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (shots) mkdirSync(shots, { recursive: true });
const s = steps(900, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])), ok = s.ok; // nur eigene Kindprozesse
await buildAll(args.includes('--fertig')); const g = await game('/'); await g.start(); const browser = await launch(), d = devices(browser, g, '/', shots);
const scene = () => { const a = window.__app; return a.prolog.filming ? 'film' : a.screen === 'game' && !a.curtain?.up ? a.session.map.scene ?? a.session.map.regionId : a.screen; };
const at = async (p, want, ms = 240_000) => { for (const end = Date.now() + ms; ;) { const v = await p.evaluate(scene).catch(() => null); if (v === want) return; if (Date.now() > end) throw new Error(`erwartet ${want}, ist ${v}`); await wait(150); } };
/** Alles, was zu einem Spielstand gehört */
const look = (p) => p.evaluate(() => { const { profile: q, character: c } = window.__app; return structuredClone({ name: c.name, level: c.level, bag: c.inventory.map((i) => i.uid), resources: q.resources, buildings: q.hub.buildings, story: q.story, n: q.characters.length }); });
const saved = async (p) => { await p.evaluate(async () => { await window.__app.flush(); await window.__app.account.syncNow(); }); await until(p, () => window.__app.account.state.sync === 'saved' && !window.__app.account.state.choice); };
async function journey(tag, size) {
  const shot = (n) => (shots ? p.screenshot({ path: `${shots}/${tag}-${n}.png` }) : null), p = await d.device(tag, '', size), say = (t) => ok(`${tag}: ${t}`), entry = (t) => p.locator('.menu-entry', { hasText: t }).click(), row = (t) => p.locator('.char-row', { hasText: t }).click();
  const r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [`Konto_${tag}`, PASSWORD]); assert.ok(r.ok, r.message);
  // Aufbau der Fassung 32: zwei Wanderer, eine gemeinsame Zuflucht, keine Vermerke
  await p.evaluate(() => {
    const a = window.__app; a.go('select'); const [x, y] = [a.createCharacter('Torvald', 'guardian'), a.createCharacter('Elowen', 'arcanist')], q = a.profile; for (const c of [x, y]) { delete c.world; c.stats.runs = 9; c.level = 7; c.playTime = 5000; } delete q.world; delete q.worlds; q.version = 1; q.activeCharacter = x.id;
    q.resources.gold = 777; q.hub.buildings.smithy = 2; Object.assign(q.story, { flags: { prolog_done: 1 }, bosses: { hollow_stag: 'wanderer' }, unlockedRegions: ['woods', 'valtheris'], lore: ['veyra_1'] }); a.act(() => ({ ok: true }));
  }); await saved(p); await d.reload(p); await at(p, 'title'); await until(p, () => window.__app.account.state.sync === 'saved'); const before = await look(p), rev = await p.evaluate(() => window.__app.account.rev); assert.equal(before.resources.gold, 777); assert.equal(await p.evaluate(() => window.__app.profile.version), 1); await wait(800); await shot('1-titel'); say('altes Konto geladen, nichts umgeschrieben');

  await entry('Neues Spiel'); await p.locator('.class-row[data-fk="guardian"]').click(); await p.locator('.create-note').waitFor(); await wait(800); await shot('2-erstellen'); await p.locator('input.field').fill('Neubeginn'); await p.locator('.name-row .btn').click(); await at(p, 'film'); await until(p, () => !!document.querySelector('.film-text.on')); await shot('3-film'); say('neues Spiel beginnt mit dem Film');
  await p.keyboard.down('Space'); await until(p, () => !window.__app.prolog.filming); await p.keyboard.up('Space'); await at(p, 'prolog'); await wait(1200); await shot('4-mission'); assert.equal(await p.evaluate(() => window.__app.character.level), 1); say('erste Mission läuft');
  await p.keyboard.press('Escape'); await p.locator('[data-fk="rest-skip"]').click(); await wait(500); /* gleich nach dem Öffnen nimmt die Rückfrage keinen Tipp an (core/guard.ts) */ await p.locator('.ask').getByText('Überspringen', { exact: true }).click(); await at(p, 'hub'); await wait(1200); await shot('5-zuflucht'); const fresh = await look(p);
  assert.equal(fresh.name, 'Neubeginn'); assert.equal(fresh.level, 2); assert.equal(fresh.resources.gold, 360 /* src/data/pace.ts, prolog */); assert.ok(Object.values(fresh.buildings).every((n) => n === 0)); assert.deepEqual([fresh.story.bosses, fresh.story.lore, fresh.story.unlockedRegions], [{}, [], ['woods']]); say('Zuflucht steht auf Anfang');

  await p.evaluate(() => window.__app.quitToTitle()); await at(p, 'title'); await entry('Spielstände'); await p.locator('.char-row', { hasText: 'Neubeginn' }).waitFor(); await wait(800); await shot('6-spielstaende-neu'); assert.equal(await p.locator('.char-row').count(), 4); await row('Torvald'); await wait(800); await shot('7-spielstaende-alt'); assert.match(await p.locator('.sel-share').innerText(), /mit Elowen\./);
  assert.deepEqual(await look(p), { ...before, n: 3 }); await p.getByText('Ans Feuer', { exact: true }).click(); await at(p, 'hub'); assert.equal(await p.evaluate(() => window.__app.session.state.interactables.find((i) => i.data.building === 'smithy').data.level), 2); say('zurück beim alten Wanderer: alles da, kein Film');
  await p.evaluate(() => window.__app.quitToTitle()); await at(p, 'title'); await saved(p); assert.ok(await p.evaluate(() => window.__app.account.rev) > rev); await d.reload(p); await at(p, 'title'); await until(p, () => window.__app.account.state.sync === 'saved'); assert.equal(await p.evaluate(() => window.__app.account.state.choice), null);
  const old = await look(p); assert.deepEqual([old.resources, old.buildings, old.story.bosses, old.bag], [before.resources, before.buildings, before.story.bosses, before.bag]); await entry('Spielstände'); await row('Neubeginn'); assert.deepEqual(await look(p), fresh); say('neu geladen: beide Spielstände unverändert');

  await row('Torvald'); await p.getByText('Löschen', { exact: true }).click(); await wait(400); await shot('8-loeschen-geteilt'); assert.match(await p.locator('.ask').innerText(), /bleiben, weil Elowen sie auch nutzt/); await p.keyboard.press('Escape'); await p.locator('.ask').waitFor({ state: 'detached' });
  await row('Neubeginn'); await p.getByText('Löschen', { exact: true }).click(); await wait(400); await shot('9-loeschen-eigen'); assert.match(await p.locator('.ask').innerText(), /Dieser Spielstand wird endgültig gelöscht/); await p.locator('.ask .btn', { hasText: 'Löschen' }).click(); await until(p, () => window.__app.profile.characters.length === 2); assert.deepEqual((await look(p)).resources, before.resources); await saved(p); say('eigener Spielstand gelöscht, der alte bleibt');
  await d.close(tag);
}
let code = 0;
try { await Promise.all([journey('erstes', { width: 852, height: 393 }), journey('zweites', { width: 852, height: 393 })]); assert.deepEqual(d.errors, []); assert.deepEqual(d.outside, []); }
catch (e) { code = 1; console.error('✗ nach:', s.last, '\n', e, d.errors); if (shots) for (const [n, p] of d.pages) await p.screenshot({ path: `${shots}/fehler-${n}.png` }).catch(() => {}); await d.report(); } finally { await browser.close(); await g.close(); process.exit(code); }

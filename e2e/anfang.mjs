/**
 * Der Anfang rund um den geraden Weg: alter Spielstand, Neuladen mitten im Film und in der Mission, Einladung während beidem, gegen den echten Dienst.
 * node e2e/anfang.mjs [--fertig: vorhandenen Bau benutzen] [--shots ordner]   Den geraden Weg spielt e2e/prolog.mjs.
 */
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { PASSWORD, buildAll, devices, game, launch, steps, until, wait } from './spielserver.mjs';
const args = process.argv.slice(2), shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const s = steps(1700, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])), ok = s.ok; // nur eigene Kindprozesse
await buildAll(args.includes('--fertig')); const g = await game('/'); await g.start(); const browser = await launch(), d = devices(browser, g, '/', shots), { reload, visit, errors, outside } = d, size = { width: 393, height: 660 };
const scene = () => { const a = window.__app; return a.prolog.filming ? 'film' : a.screen === 'game' && !a.curtain?.up ? a.session.map.scene ?? a.session.map.regionId : a.screen; };
const at = async (p, want, ms = 150_000) => { for (const end = Date.now() + ms; ;) { const v = await p.evaluate(scene).catch(() => null); if (v === want) return; if (Date.now() > end) throw new Error(`erwartet ${want}, ist ${v}`); await wait(150); } };
const shot = (p, n) => shots && p.screenshot({ path: `${shots}/${n}.png` }), news = (p) => p.locator('.news-window').count(), out = (p) => p.evaluate(() => window.__app.setOut());
const hold = async (p) => { await p.keyboard.down('Space'); await until(p, () => !window.__app.prolog.filming); await p.keyboard.up('Space'); };
const born = async (p, name, cls) => { await p.evaluate(([n, k]) => { const a = window.__app; a.createCharacter(n, k); a.setOut(); }, [name, cls]); await at(p, 'film'); };
const rolling = (p) => until(p, () => !!document.querySelector('.film-text.on'));
const saved = (p, rest) => until(p, (r) => window.__app.profile.story.flags.prolog_rest === r, rest).then(() => p.evaluate(() => window.__app.flush?.())).then(() => wait(800));
let code = 0;
try {
  // ---- Neuer Spieler lädt mittendrin neu
  const N = await d.device('Neu', '', size); await wait(1500); assert.equal(await news(N), 0); await born(N, 'Nyx', 'shade'); await rolling(N); await shot(N, 'neu-film'); assert.equal(await news(N), 0); ok('Neuer Wanderer: Film, keine Patchnotes');
  await reload(N); await at(N, 'title'); await wait(2500); assert.equal(await news(N), 0); assert.equal(await N.evaluate(() => window.__app.profile.characters.length), 1); await out(N); await at(N, 'film'); await rolling(N); ok('Mitten im Film neu geladen: Wanderer da, der Film beginnt noch einmal');
  await hold(N); await at(N, 'prolog'); assert.equal(await news(N), 0); ok('Film durch Halten übersprungen, Mission läuft');
  await N.evaluate(() => { window.__app.session.state.run.prolog.rest = 2; }); await saved(N, 2); await reload(N); await at(N, 'title'); await wait(2500); assert.equal(await news(N), 0); await out(N); await at(N, 'prolog'); assert.equal(await N.evaluate(() => window.__app.session.state.run.prolog.rest), 2); ok('Mitten in der Mission neu geladen: weiter am Rastpunkt, ohne Film');
  await d.close('Neu');

  // ---- Bestehender Spielstand
  const O = await d.device('Alt', '', size); const before = await O.evaluate(() => { const a = window.__app; a.go('select'); /* auf dem Titel ginge das Fenster schon vor dem Neuladen auf */ const c = a.createCharacter('Torvald', 'guardian'); delete a.profile.story.flags.prolog_open; /* kennen Stände von davor nicht */ c.level = 6; c.stats.runs = 9; a.act((p) => { p.resources.gold = 777; return { ok: true }; }); a.updateSettings((x) => { delete x.notesSeen; }); return { items: c.inventory.length, level: c.level }; }); await O.evaluate(() => window.__app.flush?.()); await wait(1500); await reload(O); await at(O, 'title');
  await until(O, () => !!document.querySelector('.news-window')); await shot(O, 'alt-patchnotes'); await O.locator('.news-window').getByText('Alles klar').click(); await out(O); await at(O, 'hub'); const now = () => O.evaluate(() => { const a = window.__app, c = a.character; return { done: a.profile.story.flags.prolog_done, gold: a.profile.resources.gold, level: c.level, items: c.inventory.length }; });
  assert.deepEqual(await now(), { done: 1, gold: 777, level: before.level, items: before.items }); ok('Alter Spielstand: Patchnotes, dann ohne Film und Mission ans Feuer, nichts verändert');
  await O.keyboard.press('Escape'); await O.locator('.pause, .window').first().waitFor(); await O.getByText('Einstellungen', { exact: true }).first().click(); await O.locator('[data-fk="page-look"], [data-fk="page-display"]').first().click(); for (const k of await O.locator('[data-fk^="page-"]').all()) { if (await O.getByText('Anfangsfilm ansehen').count()) break; await k.click(); await wait(200); }
  const words = O.locator('[data-fk="Untertitel"]'); await words.click(); assert.equal(await O.evaluate(() => window.__app.settings.subtitles), false); await shot(O, 'alt-untertitel'); await words.click(); assert.equal(await O.evaluate(() => window.__app.settings.subtitles), true);
  await O.getByText('Anfangsfilm ansehen').click(); await at(O, 'film'); await rolling(O); await shot(O, 'alt-film'); await hold(O); await at(O, 'hub'); ok('Film aus den Einstellungen, zurück in die Zuflucht');
  await O.evaluate(() => window.__app.prolog.repeat()); await at(O, 'prolog'); await wait(1000); await O.keyboard.press('Escape'); await O.locator('[data-fk="rest-skip"]').click(); await wait(500); /* gleich nach dem Öffnen nimmt die Rückfrage keinen Tipp an (core/guard.ts) */ await O.locator('.ask').getByText('Überspringen', { exact: true }).click(); await at(O, 'hub'); assert.deepEqual(await now(), { done: 1, gold: 777, level: before.level, items: before.items }); ok('Mission wiederholt und übersprungen: kein zweiter Lohn, nichts verloren');
  await d.close('Alt');

  // ---- Einladung
  const reg = (p, n) => p.evaluate(([x, w]) => window.__app.account.register(x, w), [n, PASSWORD]).then((r) => assert.ok(r.ok, r.message));
  const A = await d.device('Astra'); await reg(A, 'Astra'); await A.evaluate(() => { const a = window.__app; a.createCharacter('Astra', 'guardian').stats.runs = 1; a.go('lobby'); a.hostCoop(); }); await until(A, () => window.__app.lobby.status === 'waiting'); const room = await A.evaluate(() => window.__app.lobby.code), seat = (p) => until(p, () => window.__app.screen === 'lobby' && window.__app.lobby.players.length === 2), free = async (p) => { await p.evaluate(() => { window.__app.leaveCoop(); }); await until(A, () => window.__app.lobby.players.length === 1); await p.evaluate(() => window.__app.go('title')); await at(p, 'title'); };
  const B = await d.device('Boreas', '', size); await reg(B, 'Boreas'); await born(B, 'Boreas', 'arcanist'); await rolling(B); await wait(1500);
  await visit(B, `&koop=${room}`); await at(B, 'title'); assert.equal(await B.evaluate(() => window.__app.invite), room); await wait(2000); assert.equal(await news(B), 0); await shot(B, 'einladung-titel'); await B.evaluate(() => window.__app.go('select')); await B.getByText('Einladung annehmen').click(); await seat(B); assert.equal(await B.evaluate(() => window.__app.prolog.filming), false); await shot(B, 'einladung-raum'); ok('Einladungslink während des Films: gleich in den Raum');
  await free(B); await out(B); await at(B, 'film'); await rolling(B); await B.evaluate((c) => window.__app.joinCoop(c), room); await until(B, () => !window.__app.prolog.filming && !document.querySelector('.film')); await B.evaluate(() => window.__app.go('lobby')); await seat(B); ok('Beitritt während des laufenden Films: Der Film räumt sofort das Bild');
  await free(B); await out(B); await at(B, 'film'); await rolling(B); await hold(B); await at(B, 'prolog'); await B.evaluate(() => { window.__app.session.state.run.prolog.rest = 1; }); await saved(B, 1);
  await visit(B, `&koop=${room}`); await at(B, 'title'); await B.evaluate(() => window.__app.go('select')); await B.getByText('Einladung annehmen').click(); await seat(B); ok('Einladungslink während der Mission: in den Raum');
  await B.evaluate(() => window.__app.setReady(true)); await until(A, () => window.__app.lobby.players.filter((p) => !p.local).every((p) => p.ready)); await A.evaluate(() => window.__app.enterHub()); for (const p of [A, B]) await until(p, () => window.__app.screen === 'game' && window.__app.session?.state.run.phase === 'hub' && window.__app.session.state.actors.filter((a) => a.kind === 'player').length === 2); assert.equal(await B.evaluate(() => !!window.__app.session.map.scene || window.__app.prolog.active), false); await wait(3000); assert.equal(await B.evaluate(() => window.__app.prolog.filming), false); ok('Gemeinsame Zuflucht ohne Film und Mission');
  await B.evaluate(() => window.__app.quitToTitle()); await at(B, 'title'); await out(B); await at(B, 'prolog'); assert.equal(await B.evaluate(() => window.__app.session.state.run.prolog.rest), 1); ok('Danach allein: Die Mission geht am Rastpunkt weiter');
  assert.deepEqual(errors, []); assert.deepEqual(outside, []);
} catch (e) { code = 1; console.error('✗ nach:', s.last, '\n', e, errors); if (shots) for (const [n, p] of d.pages) await p.screenshot({ path: `${shots}/fehler-${n}.png` }).catch(() => {}); await d.report(); } finally { await browser.close(); await g.close(); process.exit(code); }

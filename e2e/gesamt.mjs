/**
 * Der ganze Weg eines Spielers im fertigen Bau, unter einem Unterpfad: Konto anlegen, solo spielen, zweites Gerät, gleicher Stand, gemeinsamer Lauf,
 * Belohnung im Konto, Neustart mitten in der Expedition und in der Zuflucht, am Ende die ausgelieferte Fassung des Dienstes.
 * node e2e/gesamt.mjs [--base /Eclipse/] [--shots ordner] [--fertig: vorhandenen Bau benutzen]
 */
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { PASSWORD, buildAll, devices, game, launch, soon, steps, until, wait } from './spielserver.mjs';
const args = process.argv.slice(2), arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null), shots = arg('--shots'), base = arg('--base') ?? '/Eclipse/';
const s = steps(900, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])), ok = s.ok; // nur eigene Kindprozesse
await buildAll(args.includes('--fertig')); const g = await game(base); await g.start(); const browser = await launch(), d = devices(browser, g, base, shots), VIEW = { width: 844, height: 390 };
const snap = async (p, name) => { if (shots) await p.screenshot({ path: `${shots}/${name}.png` }); };

/** Anmelden oder registrieren, wie es ein Mensch tut: über das Blatt auf dem Titel. */
const enter = async (p, name, fresh) => {
  await p.locator('.acc-door').click(); await p.locator('.acc-sheet').waitFor(); if (fresh) await p.locator('.acc-sheet .tab', { hasText: 'Registrieren' }).click();
  await p.locator('.acc-sheet input[name="username"]').fill(name); await p.locator('.acc-sheet input[name="password"]').fill(PASSWORD); await p.locator('.acc-submit').click();
  if (fresh) { await p.locator('.acc-code').waitFor({ timeout: 60_000 }); await snap(p, `code-${name}`); await wait(700); /* Das Blatt überhört Tippen im ersten Augenblick */ await p.locator('.acc-check').click(); await p.locator('.acc-submit').click(); }
  await until(p, (n) => window.__app.account.state.status === 'active' && window.__app.account.state.name.toLowerCase() === n.toLowerCase() && !document.querySelector('.acc-sheet'), name);
};
const saved = (p) => until(p, () => window.__app.account.state.sync === 'saved');
/** Alles, was zählt: Charakter, Vorräte, Läufe, Geschichte */
const stand = (p) => p.evaluate(() => { const { characters, resources, story } = window.__app.profile; return { wanderer: characters.map((c) => ({ name: c.name, klasse: c.classId, level: c.level, xp: c.xp, laeufe: c.stats.runs, gepaeck: c.inventory.length })), resources, regionen: story.unlockedRegions }; });
/** Nach dem Neuladen oder Anmelden derselbe Stand; der Abgleich mit dem Konto braucht einen Augenblick. */
const same = async (p, want, what) => { await saved(p); const t = JSON.stringify(want); for (let i = 0; i < 80 && JSON.stringify(await stand(p)) !== t; i++) await wait(250); assert.deepEqual(await stand(p), want, what); await saved(p); };
const inRun = () => window.__app.screen === 'game' && window.__app.session?.state.spec.regionId === 'woods' && window.__app.session.state.actors.filter((a) => a.kind === 'player').length === 2, inHub = () => window.__app.screen === 'game' && window.__app.lobby.status === 'connected' && window.__app.lobby.phase === 'hub' && window.__app.session?.state.run.phase === 'hub' && window.__app.session.state.actors.filter((a) => a.kind === 'player').length === 2;
const depart = async (A, B) => { await until(A, () => window.__app.lobby.status === 'connected' && window.__app.lobby.players.length === 2 && window.__app.lobby.players.every((p) => p.inWorld)); assert.equal(await A.evaluate(() => window.__app.startExpedition('woods', 'wanderer').ok), true); for (const p of [A, B]) await until(p, inRun); await until(A, () => window.__app.lobby.phase === 'run' && window.__app.lobby.players.every((p) => p.inWorld)); await g.act({ do: 'calm' }); };

let code = 0;
try {
  // ---- Konto und Solo
  const phone = await d.device('Telefon', '', VIEW); assert.equal(await phone.evaluate(() => window.__app.account.state.status), 'guest'); await enter(phone, 'Mira', true); ok('Konto angelegt, Code gezeigt');
  await phone.evaluate(() => { const a = window.__app; a.createCharacter('Astra', 'guardian'); a.startExpedition('woods', 'wanderer'); }); await until(phone, () => window.__app.screen === 'game' && window.__app.session.role === 'solo' && window.__app.session.state.run.time > 0.5);
  await phone.evaluate(() => { const a = window.__app, w = a.session.world, l = w.lootOf(a.session.localId); l.xp += 900; l.resources.gold = (l.resources.gold ?? 0) + 250; w.endRun(true); }); await until(phone, () => window.__app.screen === 'result'); await phone.evaluate(() => window.__app.quitToTitle()); await saved(phone);
  const one = await stand(phone); assert.equal(one.wanderer[0].laeufe, 1); assert.ok(one.wanderer[0].level > 1 && one.resources.gold >= 250); ok(`Solo gespielt und im Konto gesichert (Level ${one.wanderer[0].level}, ${one.resources.gold} Gold)`);

  // ---- Zweites Gerät
  const desk = await d.device('Rechner', '', VIEW); assert.equal(await desk.evaluate(() => window.__app.profile.characters.length), 0); await enter(desk, 'Mira', false); await same(desk, one, 'zweites Gerät'); await snap(desk, 'zweites-geraet'); ok('Zweites Gerät zeigt nach dem Anmelden denselben Stand');

  // ---- Gemeinsamer Lauf
  const mate = await d.device('Freund', '', VIEW); await enter(mate, 'Nyx', true); await mate.evaluate(() => window.__app.createCharacter('Boreas', 'arcanist')); await saved(mate);
  await desk.evaluate(() => { window.__app.go('lobby'); window.__app.hostCoop(); }); await until(desk, () => window.__app.lobby.status === 'waiting'); const room = await desk.evaluate(() => window.__app.lobby.code);
  await mate.evaluate((c) => { window.__app.go('lobby'); window.__app.joinCoop(c); }, room); await until(mate, () => window.__app.lobby.players.length === 2); for (const p of [desk, mate]) await p.evaluate(() => window.__app.setReady(true)); for (const p of [desk, mate]) await until(p, inHub); await snap(desk, 'zuflucht'); ok('Zu zweit in der Zuflucht, von selbst, sobald beide bereit sind');
  await depart(desk, mate); await snap(mate, 'expedition'); await g.act({ do: 'end', victory: true }); for (const p of [desk, mate]) await until(p, () => window.__app.screen === 'result' && window.__app.summary.victory); await snap(desk, 'ergebnis');
  const two = await stand(desk), other = await stand(mate); assert.equal(two.wanderer[0].laeufe, 2); assert.ok(two.resources.gold > one.resources.gold, 'Gold aus dem gemeinsamen Lauf'); assert.equal(other.wanderer[0].laeufe, 1); assert.ok(other.resources.gold > 0); ok(`Gemeinsamer Sieg, der Server hat beiden gutgeschrieben (+${two.resources.gold - one.resources.gold} Gold)`);
  await d.reload(phone); await same(phone, two, 'erstes Gerät nach dem gemeinsamen Lauf'); ok('Die Belohnung steht im Konto: Das erste Gerät sieht sie auch');

  // ---- Neustart in der Zuflucht
  for (const p of [desk, mate]) await p.evaluate(() => window.__app.returnToHub()); for (const p of [desk, mate]) await until(p, inHub); await g.stop(); for (const p of [desk, mate]) await until(p, () => window.__app.lobby.status === 'reconnecting'); await g.start();
  for (const p of [desk, mate]) { await until(p, inHub); assert.equal(await p.evaluate(() => window.__app.lobby.code), room); } ok('Neustart: beide finden von selbst in denselben Raum und ans Feuer zurück');

  // ---- Neustart mitten in der Expedition
  await depart(desk, mate); await g.stop(); for (const p of [desk, mate]) await until(p, () => window.__app.screen === 'result' && window.__app.summary.disconnected); await g.start();
  for (const p of [desk, mate]) await until(p, () => window.__app.lobby.phase !== 'run' && ['connected', 'waiting'].includes(window.__app.lobby.status)); /* Das Ergebnis steht sofort da, der verbuchte Stand folgt mit der Abrechnung */ for (const [p, n] of [[desk, 3], [mate, 2]]) await until(p, (k) => window.__app.profile.characters[0].stats.runs === k, n); await wait(1000); const three = await stand(desk); assert.equal(three.wanderer[0].laeufe, 3); assert.ok(three.resources.gold > two.resources.gold); await soon('kein Rest offen', async () => (await desk.evaluate(async () => (await (await fetch('api/runs/unseen')).json()).length)) === 0); ok('Neustart mitten in der Expedition: Alles Gefundene bleibt, genau einmal verbucht');
  for (const p of [desk, mate]) await p.evaluate(() => window.__app.quitToTitle()); for (const p of [desk, mate]) await saved(p); const last = await stand(desk), lastMate = await stand(mate);

  // ---- Die ausgelieferte Fassung auf demselben Ordner
  await g.stop(); await g.start(true); await d.visit(desk); // nicht neu laden: Der Raum hat ?debug aus der Adresse genommen
  await until(desk, () => window.__app.account.state.status === 'active'); await same(desk, last, 'nach dem Neustart, noch angemeldet');
  const late = await d.device('Neues Gerät', '', VIEW); await enter(late, 'mira', false); await same(late, last, 'neues Gerät nach dem Neustart'); await d.visit(mate); await until(mate, () => window.__app.account.state.status === 'active'); await same(mate, lastMate, 'Freund nach dem Neustart'); ok('Neustart mit der ausgelieferten Fassung: Anmeldung und Stände sind noch da');
  await late.evaluate(() => { window.__app.go('lobby'); window.__app.hostCoop(); }); await until(late, () => window.__app.lobby.status === 'waiting'); ok('Auch sie öffnet Räume'); await wait(300);
  assert.deepEqual(d.errors, []); assert.deepEqual(d.outside, []);
} catch (e) { code = 1; console.error('✗ nach:', s.last, '\n', e, d.errors); await d.report(); } finally { await browser.close(); await g.close(); process.exit(code); }

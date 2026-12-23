import { char, go, need, party, play } from './util.mjs';
const on = async (p, want, what) => { const s = await p.evaluate(() => window.__app.screen); if (s !== want) throw new Error(`${what}: ${s} statt ${want}`); };
const back = (p) => p.locator('.screen-head .icon-btn').click();
const wait = (p, ms) => p.waitForTimeout(ms), ACCOUNTS = ['Astra', 'Nebelhorn_7', 'Käuzchen', 'Rabenmutter'];
/**
 * Raum auf dem Spielserver mit n besetzten Plätzen (phase, Kontonamen). opts wie party(); dazu `own`: weitere eigene Wanderer, `seat`: Änderungen je Platz { 1: { … } }.
 * window.__room ändert den Raum nachträglich und meldet es; window.__did hält fest, was die Oberfläche aufgerufen hat.
 */
const room = async (p, n, o = {}) => {
  for (const c of o.own ?? []) await char(p, c, 9); await char(p); await go(p, 'lobby');
  await p.evaluate(() => { const a = window.__app, did = (window.__did = []); for (const k of ['setReady', 'kickPlayer', 'coopHero', 'enterHub', 'joinCoop', 'hostCoop', 'leaveCoop']) a[k] = (...x) => { did.push([k, ...x].join(' ')); return { ok: true }; }; });
  await party(p, n, { states: [], ...o, lobby: { phase: 'lobby', code: 'GLUT42', link: 'https://example.org/?koop=GLUT42', ...o.lobby } });
  await p.evaluate(([names, seat]) => { const a = window.__app, l = a.lobby; l.players.forEach((x, i) => { x.account = names[i]; Object.assign(x, seat[x.slot]); }); window.__room = (f) => { new Function('l', `(${f})(l)`)(l); a.emit('lobby'); }; a.emit('lobby'); }, [ACCOUNTS, o.seat ?? {}]); await wait(p, 200);
};
const change = (p, fn) => p.evaluate((f) => window.__room(f), fn.toString()).then(() => wait(p, 150));
const did = (p) => p.evaluate(() => window.__did.join(', ')), text = (p, sel) => p.locator(sel).first().innerText(), count = (p, sel) => p.locator(sel).count(), off = (p, fk) => p.locator(`[data-fk="${fk}"]`).isDisabled();
/** Der erste Hinweis steht ganz im Bild, ohne zu rollen */
const hintSeen = async (p) => { if (await p.evaluate(() => { const r = document.querySelector('.lobby-hints p').getBoundingClientRect(); for (let e = document.querySelector('.lobby-hints'); e; e = e.parentElement) { const s = getComputedStyle(e), q = e.getBoundingClientRect(); if (s.display !== 'contents' && s.overflowY !== 'visible' && (r.top < q.top - 1 || r.bottom > q.bottom + 1)) return true; } return false; })) throw new Error('Hinweis steht unter dem Rollrand'); };
/** Knöpfe des Raums stehen ganz im Bild, ohne zu rollen */
const inSight = async (p, what = '') => { const bad = await p.evaluate(() => [...document.querySelectorAll('.lobby-acts .btn')].filter((b) => { const r = b.getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight || !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).map((b) => b.textContent)); need(!bad.length, `Knöpfe sichtbar ${what} ${bad.join()}`); };

export default {
  title: async (p) => { await go(p, 'title'); },
  titleSaved: async (p) => { await char(p); await go(p, 'title'); },
  create: async (p) => { await go(p, 'create'); await p.getByRole('radio', { name: /Arkanist/ }).click(); },
  /** „Zurück“ führt dorthin, woher man kam: Titel, Auswahl oder laufende Zuflucht */
  createBack: async (p) => {
    await char(p); await go(p, 'create'); await back(p); await on(p, 'title', 'vom Titel'); await go(p, 'select'); await p.getByRole('button', { name: 'Neues Spiel' }).click(); await on(p, 'create', 'Auswahl'); await back(p); await on(p, 'select', 'aus der Auswahl');
    await play(p, 'hub'); await go(p, 'create'); await back(p); await on(p, 'game', 'aus der Zuflucht'); if (!(await p.locator('.hud').count())) throw new Error('Anzeige fehlt nach der Rückkehr');
  },
  select: async (p) => { await char(p, 'shade', 12); await char(p, 'soulcaller', 4); await char(p, 'guardian', 21); await go(p, 'select'); },
  lobby: async (p) => { await char(p); await go(p, 'lobby'); },
  // ---- Raum: ein bis vier Plätze, Leitung und Übrige
  roomOne: async (p) => { await room(p, 1); need(!(await off(p, 'go')), 'allein geht es los'); need((await p.locator('.lobby-seat.free b').allInnerTexts()).join('|') === 'Frei. Hier ist Platz für vier.|Frei|Frei', 'der Satz steht einmal'); await inSight(p); },
  roomTwo: async (p) => { await room(p, 2, { ready: [false] }); need(await off(p, 'go') && /Warte auf Nyx/.test(await text(p, '.lobby-hints')), 'wartet auf Nyx'); await change(p, (l) => { l.players[1].ready = true; }); need(!(await off(p, 'go')), 'bereit, dann frei'); await inSight(p); },
  roomThree: async (p) => { await room(p, 3, { role: 'client', ready: [false, false], meReady: true }); need(/Warte auf Elowen/.test(await text(p, '.lobby-hints')) && !(await count(p, '[data-fk="go"]')), 'Übrige warten auf Elowen'); },
  roomFour: async (p) => { await room(p, 4, { role: 'client', ready: [false, true, true], meReady: true }); need((await text(p, '.lobby-hints')) === 'Warte auf Nyx.', 'nur noch die Leitung fehlt'); need(!(await count(p, '[data-fk="invite"]')), 'voll'); await inSight(p); },
  /** Raumleitung mit vollem Haus: ein Tipp meldet bereit und bricht auf */
  roomFourLead: async (p) => { await room(p, 4, { meReady: false }); await p.locator('[data-fk="go"]').click(); need((await did(p)) === 'setReady true, enterHub', 'Aufbruch: ' + (await did(p))); need(await off(p, 'go'), 'nicht doppelt'); },
  /** nur Getrennte fehlen */
  roomGone: async (p) => { await room(p, 3, { states: ['lost', 'lost'], ready: [false, false] }); need(!(await off(p, 'go')), 'geht auch ohne die Getrennten'); await inSight(p); await hintSeen(p); },
  /** lange Namen dürfen weder den Nachbarn noch die Marke verdrängen */
  roomLong: async (p) => {
    await room(p, 4, { names: ['Schattenwanderer', 'Morgendämmerung', 'MMMMMMMMMMMMMMMM'], role: 'client', seat: { 0: { account: 'Schattenspringer' } } });
    const out = await p.evaluate(() => [...document.querySelectorAll('.lobby-seat')].filter((s) => { const q = s.getBoundingClientRect(); return [...s.querySelectorAll('*')].some((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > q.right + 1 || r.left < q.left - 1 || r.bottom > q.bottom + 1 || r.top < q.top - 1); }); }).length); need(!out, 'alles bleibt im Platz'); await inSight(p);
  },
  /** eigene Klasse vergeben: Auswahl mit Besitzern, dann zurück in den Raum */
  roomTaken: async (p) => {
    await room(p, 3, { role: 'client', classes: ['guardian', 'shade'], names: ['Isolde', 'Nyx'], own: ['arcanist', 'shade', 'soulcaller'], lobby: { needClass: { taken: ['guardian', 'shade'] } } });
    need(/Isolde ist schon da/.test(await text(p, '.lobby-pick header')) && (await p.locator('.lobby-owner').allInnerTexts()).join().includes('spielt schon Nyx'), 'Besitzer genannt'); need(await count(p, '[data-fk="wake-arcanist"]') && !(await count(p, '[data-fk="wake-shade"]')), 'nur freie Klassen wecken');
  },
  /** Leitungswechsel: einmal als Hinweis, nicht beim Betreten */
  roomLeader: async (p) => {
    await room(p, 4, { role: 'client' }); const said = () => p.locator('.toast').allInnerTexts(); need(!(await said()).length, 'kein Hinweis beim Betreten');
    await change(p, (l) => { l.players[0].host = false; l.players[2].host = true; }); need((await said()).join() === 'Elowen leitet jetzt den Raum.', 'Wechsel: ' + (await said()).join()); await change(p, (l) => { l.players[2].ready = false; }); need((await said()).length === 1, 'nur einmal');
    await change(p, (l) => { l.players[2].host = false; l.players[1].host = true; l.role = 'host'; }); need((await said()).includes('Du leitest jetzt den Raum.') && await count(p, '[data-fk="go"]') && await count(p, '.lobby-more'), 'nun führe ich');
  },
  roomRun: async (p) => { await room(p, 3, { role: 'client', meReady: false, lobby: { phase: 'run', region: 'valtheris' }, seat: { 0: { inWorld: true }, 1: { inWorld: false }, 2: { inWorld: true } } }); need(/in den Ruinen von Valtheris\. Du stößt dazu/.test(await text(p, '.lobby-hints')), 'Gebiet genannt'); need(!(await count(p, '[data-fk="hero"]')), 'kein Wechsel im Lauf'); await hintSeen(p); need((await p.locator('.lobby-seat.away').count()) === 2, 'zwei unterwegs'); },
  roomRunBlind: async (p) => { await room(p, 2, { role: 'client', lobby: { phase: 'run' } }); need(/Die anderen sind unterwegs\. Du/.test(await text(p, '.lobby-hints')) && !(await count(p, '.lobby-seat.away')), 'ohne Angaben nichts behauptet'); },
  roomDrain: async (p) => { await room(p, 4, { lobby: { draining: true } }); need(/erneuert sich gleich/.test(await text(p, '.lobby-band')) && !(await off(p, 'go')), 'Band, die Zuflucht bleibt offen'); await inSight(p); },
  roomBarred: async (p) => { await room(p, 1, { role: 'client', lobby: { status: 'failed', refusal: 'barred', error: 'Die Raumleitung hat dich aus diesem Raum entfernt.' } }); need(!(await count(p, '[data-fk="again"]')), 'kein vergeblicher Versuch'); await p.locator('[data-fk="own"]').click(); need((await did(p)) === 'hostCoop', 'eigener Raum: ' + (await did(p))); },
  roomFailed: async (p) => { await room(p, 1, { role: 'client', lobby: { status: 'failed', error: 'Der Vermittlungsserver ist nicht erreichbar. Ihr könnt euch auch ohne Server per Kopiertext verbinden.' } }); need(!/Kopiertext|Vermittlung/.test(await text(p, '.lobby-lost')), 'keine Technik'); await p.locator('[data-fk="again"]').click(); need((await did(p)) === 'joinCoop GLUT42', 'erneut mit demselben Code'); },
  roomReconnect: async (p) => { await room(p, 3, { lobby: { status: 'reconnecting' } }); need((await text(p, '.lobby-hints')) === 'Das Spiel verbindet dich von selbst wieder. Dein Platz bleibt frei.' && await off(p, 'go'), 'sucht von selbst'); },
  roomConnecting: async (p) => { await room(p, 1, { role: 'client', lobby: { status: 'connecting', phase: null } }); need((await count(p, '.lobby-seat')) === 1 && !(await count(p, '.lobby-classes')), 'noch keine Behauptung über freie Plätze'); },
  /** Entfernen: Menü am Platz, Rückfrage, Ablehnung als Meldung */
  roomKick: async (p) => {
    await room(p, 4); await p.locator('[data-fk="more-2"]').click(); await p.locator('[data-fk="kick"]').click(); await wait(p, 300); need(/Elowen entfernen/.test(await text(p, '.ask')) && !(await did(p)), 'erst die Rückfrage'); await p.locator('.ask .btn').first().click(); await wait(p, 100); need(!(await did(p)), 'Behalten ändert nichts');
    await p.evaluate(() => { const k = window.__app.kickPlayer; window.__app.kickPlayer = (s) => { k(s); return { ok: false, message: 'Elowen ist gerade unterwegs.' }; }; }); await p.locator('[data-fk="more-2"]').click(); await p.locator('[data-fk="kick"]').click(); await wait(p, 300); await p.locator('.ask .btn').last().click(); await wait(p, 150); need((await did(p)) === 'kickPlayer 2' && /gerade unterwegs/.test(await text(p, '.toast')), 'Ablehnung gemeldet');
    await wait(p, 2700); await p.locator('[data-fk="more-1"]').click();
  },
  roomKickAsk: async (p) => { await room(p, 3); await p.locator('[data-fk="more-1"]').click(); await p.locator('[data-fk="kick"]').click(); await wait(p, 300); },
  /** Tastatur: Fokus und Rollstand nach jedem Wechsel der Ansicht */
  roomKeys: async (p) => {
    await room(p, 2, { own: ['soulcaller', 'arcanist'] }); const at = () => p.evaluate(() => document.activeElement?.dataset?.fk ?? 'nichts'); await p.locator('[data-fk="hero"]').focus(); await p.keyboard.press('Enter'); await wait(p, 100); need(/^hero-/.test(await at()), 'Auswahl: ' + (await at()));
    need(await p.evaluate(() => document.querySelector('.lobby-body').scrollTop === 0), 'Auswahl beginnt oben'); await p.keyboard.press('Escape'); await wait(p, 100); need((await at()) === 'hero', 'zurück: ' + (await at()));
    await p.locator('[data-fk="more-1"]').focus(); await p.keyboard.press('Enter'); await wait(p, 60); need((await at()) === 'kick', 'Menü: ' + (await at())); await p.keyboard.press('Escape'); await wait(p, 60); need((await at()) === 'more-1' && !(await did(p)).includes('leave'), 'Escape schließt nur das Menü');
  },
  /** Was sich im Raum tut, lässt den Fokus stehen; fällt sein Knopf weg, landet er nie auf dem Aufbruch. */
  roomFocus: async (p) => {
    const at = () => p.evaluate(() => document.activeElement?.dataset?.fk ?? 'nichts'); await room(p, 3, { ready: [false, true] }); await p.locator('[data-fk="back"]').focus(); await change(p, (l) => { l.players[1].ready = true; }); need((await at()) === 'back' && !(await off(p, 'go')), 'Fokus bleibt: ' + (await at()));
    await p.keyboard.press('Enter'); await wait(p, 300); need(/Raum verlassen/.test(await text(p, '.ask')) && !(await did(p)), 'Enter fragt nach'); await p.keyboard.press('Escape'); await wait(p, 150);
    await p.locator('[data-fk="go"]').focus(); await change(p, (l) => { l.players[1].ready = false; }); await p.keyboard.press('Enter'); need((await at()) === 'go' && !(await did(p)), 'gesperrt, doch ansteuerbar');
    await p.locator('[data-fk="more-2"]').focus(); await change(p, (l) => { l.players.pop(); l.players[1].ready = true; }); need((await at()) === 'invite', 'Platz fort: ' + (await at())); await p.locator('[data-fk="back"]').focus();
  },
  /** Doppeltes Enter auf „Ans Feuer“ bricht einmal auf und nimmt nichts zurück */
  roomTwice: async (p) => {
    await room(p, 3, { own: ['soulcaller'] }); await p.locator('[data-fk="go"]').focus(); await p.keyboard.press('Enter'); await wait(p, 60); await p.keyboard.press('Enter'); await wait(p, 100);
    need((await did(p)) === 'enterHub' && await count(p, '.lobby-seat') && await off(p, 'hero') && await p.evaluate(() => document.activeElement.dataset.fk === 'go'), 'nur ein Aufbruch: ' + (await did(p)));
  },
  /** Ablehnung: Das Netz hat Rolle und Code schon vergessen. Bekannter Code tritt erneut bei, sonst bleibt nur „Zurück“. */
  roomRefused: async (p) => {
    await room(p, 2, { role: 'client' }); const refuse = async () => { await change(p, (l) => Object.assign(l, { status: 'offline', role: null, code: '', link: '', players: [], phase: null })); await change(p, (l) => Object.assign(l, { status: 'failed', error: 'Der Raum ist bereits voll.' })); };
    await refuse(); await p.locator('[data-fk="again"]').click(); need((await did(p)) === 'joinCoop GLUT42', 'derselbe Code: ' + (await did(p))); await p.locator('.lobby-lost .btn', { hasText: 'Zurück' }).click(); await refuse(); need(!(await count(p, '[data-fk="again"]')), 'ohne Code kein Versprechen');
  },
  /** Zuflucht offen, die anderen getrennt: Bereitmelden führt trotzdem hinein */
  roomHubGone: async (p) => { await room(p, 2, { role: 'client', states: ['lost'], meReady: false, lobby: { phase: 'hub' } }); need(/Melde dich bereit, dann kommst du in die Zuflucht/.test(await text(p, '.lobby-hints')) && !(await off(p, 'ready')), 'Zuflucht steht offen'); await p.locator('[data-fk="ready"]').click(); need((await did(p)) === 'setReady true', 'gemeldet'); },
  /** Direktverbindung: Der Wechsel geht über den eigenen Spielstand, nicht über den Raum */
  roomDirectHero: async (p) => {
    await room(p, 2, { own: ['arcanist'], role: 'client', meReady: true, lobby: { phase: undefined } }); await p.locator('[data-fk="hero"]').click(); await p.locator('.lobby-heroes .lobby-hero:not(.now)').first().click(); await wait(p, 100);
    need((await did(p)) === 'setReady false' && (await p.evaluate(() => window.__app.character.classId)) === 'arcanist' && await count(p, '.lobby-seat'), 'gewechselt: ' + (await did(p)));
  },
  /** alte Direktverbindung: ohne Plätze und Phase; die Leitung bricht selbst auf, nie das Spiel */
  roomDirect: async (p) => {
    await char(p); await go(p, 'lobby'); await p.evaluate(() => { const a = window.__app, c = a.coop, me = a.character, row = (name, classId, o) => ({ name, classId, level: 6, ready: false, host: false, local: false, connected: true, ...o });
      window.__starts = 0; const hub = a.enterHub.bind(a); a.enterHub = () => { window.__starts++; hub(); }; c.partner = { setup: { name: 'Nyx', classId: 'shade', level: 6 }, ready: true, token: 'x' }; c.t = { open: true, sendReliable() {}, sendFast() {}, close() {} }; c.bind = () => {}; c.lobby = { ...c.lobby, status: 'connected', role: 'host', code: 'GLUT42', link: '', players: [row(me.name, me.classId, { local: true, host: true }), row('Nyx', 'shade', { ready: true })] }; a.emit('lobby'); }); await wait(p, 150);
    need(!(await count(p, '[data-fk="ready"]')) && !(await count(p, '.lobby-more')) && (await p.evaluate(() => window.__starts)) === 0, 'nichts bricht von selbst auf'); await p.locator('[data-fk="go"]').click(); await wait(p, 600); need((await p.evaluate(() => [window.__starts, window.__app.screen].join())) === '1,game', 'genau ein Aufbruch: ' + (await p.evaluate(() => [window.__starts, window.__app.screen].join())));
  },
  /** Startbildschirm, wenn das Spiel nicht geladen werden kann oder lange braucht */
  bootFailed: async (p) => { await p.route('**/src/main.ts*', (r) => r.abort()); await p.reload(); await p.locator('#boot.stuck button').waitFor({ timeout: 5000 }); await p.unroute('**/src/main.ts*'); },
  /** main.ts selbst scheitert und schreibt seinen Fehler: Der Knopf muss sofort da sein */
  bootThrows: async (p) => { await p.route('**/src/main.ts*', (r) => r.fulfill({ contentType: 'text/javascript', body: "document.getElementById('boot').textContent = 'Das Spiel konnte nicht gestartet werden: WebGL 2 fehlt.';" })); await p.reload(); await p.locator('#boot.stuck button').waitFor({ timeout: 5000 }); await p.unroute('**/src/main.ts*'); },
  bootSlow: async (p) => { await p.clock.install(); await p.route('**/src/main.ts*', () => {}); await p.reload({ waitUntil: 'commit' }); await p.locator('#boot').waitFor(); await p.clock.runFor(21000); await p.locator('#boot button').waitFor({ timeout: 5000 }); },
};

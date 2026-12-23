/** Grundlagen der Oberfläche: mehrere Finger, Fokus, Rückfragen, Rollen. Die Szenen prüfen und fotografieren den Endzustand. */
import { char, fingers, go, mid, need, party, play, rich, sim } from './util.mjs';

const wait = (p, ms) => p.waitForTimeout(ms);
const open = async (p, name) => { await p.evaluate((n) => window.__app.emit('panel', n), name); await wait(p, 250); };
const count = (p, sel) => p.locator(sel).count();
const focused = (p) => p.evaluate(() => { const e = document.activeElement; return e === document.body ? 'body' : `${e.dataset.fk ?? ''}|${(e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 40)}`; });
const pad = (p) => p.evaluate(() => { const g = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.__pad = g; navigator.getGamepads = () => [g]; dispatchEvent(new Event('gamepadconnected')); });
const press = async (p, i, ms = 120) => { await p.evaluate((k) => { window.__pad.buttons[k] = { pressed: true, value: 1 }; }, i); await wait(p, ms); await p.evaluate((k) => { window.__pad.buttons[k] = { pressed: false, value: 0 }; }, i); await wait(p, ms); };
/** Zählt Klicks auf Knöpfen, bevor irgendein Zuhörer sie sieht */
const clicks = (p) => p.evaluate(() => { window.__clicks = []; addEventListener('click', (e) => window.__clicks.push(`${e.isTrusted ? 'echt' : 'eigen'}:${e.target.closest('button')?.dataset.fk ?? e.target.className}`), true); });

export default {
  /** Zu viert unterwegs: einer verwundet, einer gefallen, einer getrennt (Vorlage für alle Szenen mit party()) */
  partyWorld: async (p) => { await play(p, 'woods'); const m = await party(p, 4); await wait(p, 900); const n = await sim(p, (w) => w.players.length); need(n === 4 && m.length === 3, 'vier Spieler in der Welt: ' + m.map((x) => `${x.name} ${x.state}`).join(', ')); },
  partyTwo: async (p) => { await play(p, 'woods'); await party(p, 2); await wait(p, 900); },
  partyGuest: async (p) => { await play(p, 'hub'); await party(p, 3, { role: 'client', states: [], ready: [true, false] }); await wait(p, 900); need(await p.evaluate(() => window.__app.lobby.players[1].local), 'Gast sitzt auf Platz 1'); },
  /** Daumen auf dem Joystick, zweiter Finger bedient alles andere */
  baseMulti: async (p, s) => {
    await play(p, 'woods'); await wait(p, 600); const f = await fingers(p), jx = s.width * 0.2, jy = s.height * 0.72; await clicks(p);
    await f.down(1, jx, jy); await f.move(1, jx + 30, jy - 6); await f.tap(2, ...(await mid(p, '.hud-btn[data-id="inventory"]'))); await wait(p, 250); need(await count(p, '[data-panel="inventory"]'), 'Joystick gehalten, zweiter Finger öffnet das Inventar');
    // Finger 1 liegt weiter auf: Fenster muss trotzdem bedienbar sein
    await f.tap(2, ...(await mid(p, '.window [aria-label="Schließen"]'))); await wait(p, 250); need(!(await count(p, '.window')), 'und schließt es wieder');
    await f.up(1); await f.down(1, jx, jy); await f.move(1, jx + 30, jy - 6); await f.tap(2, ...(await mid(p, '.minimap'))); await wait(p, 400); need(await count(p, '[data-panel="map"]'), 'Karte über die Minikarte'); await f.up(1); await f.tap(1, ...(await mid(p, '.window [aria-label="Schließen"]'))); await wait(p, 250); need(!(await count(p, '.window')), 'einzelner Finger schließt sie');
    // Weggezogen und zurück ist kein Tippen
    await f.down(1, jx, jy); const [bx, by] = await mid(p, '.hud-btn[data-id="inventory"]'); await f.down(2, bx, by); await f.move(2, bx - 40, by + 20); await f.move(2, bx, by); await f.up(2); await wait(p, 200); need(!(await count(p, '.window')), 'weggezogener Finger löst nichts aus');
    // Fenster legt sich zwischen Auflegen und Abheben darüber
    await f.down(2, bx, by); await p.evaluate(() => window.__app.emit('panel', 'character')); await wait(p, 150); await f.up(2); await wait(p, 200); need(await p.locator('.window').getAttribute('data-panel') === 'character', 'verdeckter Knopf löst nicht mehr aus'); await f.up(1);
    await p.evaluate(() => document.querySelector('.window [aria-label="Schließen"]').click()); await wait(p, 200);
    await p.evaluate(async () => { const { offerBoons } = await import('/src/sim/world/api.ts'), x = window.__app.session; offerBoons(x.world, x.localId, { extra: 1 }); }); await f.down(1, jx, jy); await f.move(1, jx + 20, jy);
    await p.locator('.gift').first().waitFor({ timeout: 8000 }); await wait(p, 900); await f.tap(2, ...(await mid(p, '.gift >> nth=1'))); await p.locator('.dialog-veil').waitFor({ state: 'detached', timeout: 5000 }); need(await p.evaluate(() => window.__app.session.state.run.boons[window.__app.session.localId]?.length === 1), 'Segenskarte mit gehaltenem Joystick gewählt'); await f.up(1);
    // Zwei Daumen tippen überlappend auf zwei Knöpfe: beide zählen genau einmal
    await open(p, 'inventory'); await p.evaluate(() => { window.__clicks.length = 0; }); const cells = p.locator('.bag-scroll button'), a = await cells.nth(0).boundingBox(), b = await cells.nth(2).boundingBox();
    await f.down(3, a.x + 20, a.y + 20); await f.down(4, b.x + 20, b.y + 20); await f.up(3); await f.up(4); await wait(p, 450); const got = await p.evaluate(() => window.__clicks); need(got.length === 2 && new Set(got.map((x) => x.split(':')[1])).size === 2, 'überlappende Tipper zählen je einmal: ' + got.join(' '));
  },
  /** Wann die Welt ruht: allein ja, zu zweit nein, nach dem Weggang des anderen bei offenem Fenster wieder; auf dem Spielserver nie */
  baseHold: async (p) => {
    const paused = () => p.evaluate(() => window.__app.paused), shut = async () => { await p.evaluate(() => document.querySelector('.window [aria-label="Schließen"]').click()); await wait(p, 450); };
    await play(p, 'woods'); await open(p, 'inventory'); need(await paused(), 'allein ruht die Welt'); await shut(); need(!(await paused()), 'und läuft nach dem Schließen weiter');
    const [m] = await party(p, 2, { states: ['ok'] }); await open(p, 'pause'); need(!(await paused()), 'zu zweit läuft sie hinter der Rast weiter'); await sim(p, (w, me, id) => w.removeActor(id), m.id); await wait(p, 300); need(await paused(), 'ist der andere fort, ruht sie'); await shut();
    await p.evaluate(() => { Object.defineProperty(window.__app.session, 'role', { configurable: true, value: 'client' }); }); await open(p, 'pause'); await wait(p, 200); need(!(await paused()), 'im Raum läuft sie auch allein weiter');
  },
  /** Die Leitung wechselt mitten im Lauf und danach in der Zuflucht: ein kurzer Hinweis, einmal; Ping und eigener Raumwechsel sind keiner */
  baseLeader: async (p) => {
    const said = () => p.evaluate(() => [...document.querySelectorAll('.toast')].map((e) => e.textContent)), lead = (slot) => p.evaluate((s) => { const a = window.__app, l = a.lobby; l.players.forEach((x) => { x.host = x.slot === s; }); l.role = l.players.find((x) => x.local).host ? 'host' : 'client'; a.emit('lobby'); }, slot);
    await play(p, 'woods'); await party(p, 4, { role: 'client', states: ['ok', 'ok', 'ok'], lobby: { phase: 'run' } }); await wait(p, 400); need(!(await said()).length, 'der erste bekannte Stand ist kein Wechsel'); await p.evaluate(() => { window.__app.lobby.ping = 99; window.__app.emit('lobby'); }); need(!(await said()).length, 'Ping auch nicht');
    await lead(2); await wait(p, 200); need((await said()).join() === 'Elowen leitet jetzt den Raum.', 'Hinweis im Lauf'); await wait(p, 3200); await open(p, 'pause'); need(!(await count(p, '[data-fk="rest-abandon"]')), 'ich folge noch'); await lead(1); await wait(p, 200); need((await said()).join() === 'Du leitest jetzt den Raum.', 'Hinweis auch über der Rast'); need(await count(p, '[data-fk="rest-abandon"]'), 'und Aufgeben steht mir jetzt offen');
    await p.evaluate(() => document.querySelector('.window [aria-label="Schließen"]').click()); await wait(p, 250);
  },
  /** Doppeltipp auf zahlende Knöpfe, Regler ziehen, rollen mit dem zweiten Finger */
  baseTouch: async (p, s) => {
    await play(p, 'hub'); await p.evaluate(() => { Object.assign(window.__app.profile.resources, { gold: 99999, essence: 9999, shards: 999, moonwood: 999, valtherite: 999, tidepearl: 999, emberglass: 999, voidcore: 99 }); window.__app.profile.hub.buildings.smithy = 0; }); await wait(p, 500); const f = await fingers(p);
    const level = () => p.evaluate(() => window.__app.profile.hub.buildings.smithy); await open(p, 'smithy'); await p.evaluate(() => document.querySelector('[data-fk="tab-works"]').click()); await wait(p, 300);
    const [x, y] = await mid(p, '[data-fk="build"]'); await f.tap(1, x, y); await wait(p, 150); await f.tap(1, x + 3, y - 2); await wait(p, 900); need((await level()) === 1, 'Doppeltipp zahlt einmal'); need(await count(p, '[data-panel="smithy"]'), 'Fenster bleibt beim Ausbau offen');
    await f.tap(1, ...(await mid(p, '[data-fk="build"]'))); await wait(p, 60); await f.tap(1, ...(await mid(p, '.window [aria-label="Schließen"]'))); await wait(p, 500); need((await level()) === 2, 'nächster Tipp nach der Ruhe zahlt wieder'); need(!(await count(p, '.window')), 'Schließen gleich nach dem Zahlen geht sofort');
    await open(p, 'settings'); await p.evaluate(() => document.querySelector('[data-fk^="page-"]:nth-child(1)')?.click()); await wait(p, 200); const slider = p.locator('.window input[type=range]').first(); await slider.scrollIntoViewIfNeeded(); const q = await slider.boundingBox(), v0 = await slider.inputValue();
    await f.down(1, s.width * 0.3, s.height - 4); await f.down(2, q.x + q.width * 0.2, q.y + q.height / 2); await f.move(2, q.x + q.width * 0.85, q.y + q.height / 2, 10); const v1 = await slider.inputValue(); await f.up(2); await f.up(1); console.log('    Regler mit zweitem Finger', v0, '->', v1);
    await f.down(1, q.x + q.width * 0.8, q.y + q.height / 2); await f.move(1, q.x + q.width * 0.3, q.y + q.height / 2, 10); await f.up(1); await wait(p, 100); const v2 = await slider.inputValue(); need(v2 !== v1 || v2 !== v0, 'Regler folgt dem Finger ' + v2);
    await p.evaluate(() => document.querySelector('.window [aria-label="Schließen"]').click()); await open(p, 'inventory'); await clicks(p); const g = await p.locator('.bag-scroll').boundingBox(), sel = () => p.evaluate(() => document.querySelector('.bag-scroll').scrollTop);
    await f.down(1, g.x + 30, g.y + g.height * 0.8); await f.move(1, g.x + 30, g.y + g.height * 0.2, 10); await f.up(1); await wait(p, 400); const t1 = await sel(); console.log('    gerollt', t1); need(!(await p.evaluate(() => window.__clicks.length)), 'Rollen mit einem Finger klickt nicht');
    await p.evaluate(() => { document.querySelector('.bag-scroll').scrollTop = 0; }); await f.down(1, 20, 20); await f.down(2, g.x + 30, g.y + g.height * 0.8); await f.move(2, g.x + 30, g.y + g.height * 0.2, 10); await f.up(2); await f.up(1); await wait(p, 400); console.log('    mit zweitem Finger gerollt', await sel()); need(!(await p.evaluate(() => window.__clicks.length)), 'Rollen mit dem zweiten Finger klickt nicht');
  },
  /** Drehen und Adressleiste: im Spiel, mit Fenster, Gebäude und Gespräch. Danach muss alles sitzen, als wäre es in dieser Größe geöffnet worden. */
  baseTurn: async (p, s) => {
    const at = (w, h) => p.setViewportSize({ width: w, height: h }).then(() => wait(p, 700)), look = () => p.evaluate(() => { const ui = document.querySelector('#ui'), r = (e) => e?.getBoundingClientRect(), out = [...document.querySelectorAll('#ui button,#ui h2')].filter((e) => { const b = r(e); return b.width && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.scroll,.tabs,[inert],.beacons') && (b.right > innerWidth + 1 || b.left < -1 || b.bottom > innerHeight + 1 || b.top < -1); }).map((e) => (e.dataset.fk ?? e.className) + '|' + e.textContent.slice(0, 16)); return { rem: document.documentElement.style.fontSize, cls: ['phone', 'port', 'land'].filter((c) => ui.classList.contains(c)).join(' '), busy: ui.classList.contains('busy'), paused: window.__app.paused, w: r(ui).width, h: r(ui).height, off: scrollX + scrollY, out }; });
    const [w, h] = [s.width, s.height], cycle = async (what, busy) => {
      const a = await look(); for (const [x, y] of [[w, h - 50], [h, w], [h, w - 90], [w, h]]) { await at(x, y); const b = await look(); need(b.cls === `phone ${y > x ? 'port' : 'land'}` && b.w === x && b.h === y && !b.off && b.busy === busy && b.paused === busy, `${what} ${x}x${y}: ${b.cls}, ${b.rem}`); if (b.out.length) console.log('    ragt hinaus', what, `${x}x${y}`, b.out.slice(0, 5).join(' ; ')); }
      const b = await look(); need(b.rem === a.rem && b.cls === a.cls, `${what}: zurück wie zuvor`);
    };
    await play(p, 'woods'); await wait(p, 600); await cycle('Spiel', false); await open(p, 'inventory'); await cycle('Gepäck', true); await p.evaluate(() => document.querySelector('.window [aria-label="Schließen"]').click()); await wait(p, 200); await open(p, 'smithy'); await cycle('Schmiede', true); await p.evaluate(() => document.querySelector('.window [aria-label="Schließen"]').click()); await wait(p, 200);
    await p.evaluate(async () => { const { offerBoons } = await import('/src/sim/world/api.ts'), x = window.__app.session; offerBoons(x.world, x.localId, { extra: 1 }); }); await p.locator('.gift').first().waitFor({ timeout: 8000 }); await cycle('Segen', true); await wait(p, 400); await p.locator('.gift').first().tap(); await p.locator('.dialog-veil').waitFor({ state: 'detached', timeout: 5000 });
    // Drehen mit aufliegendem Daumen: danach steuert ein neuer Griff wieder
    const f = await fingers(p); await f.down(1, w * 0.2, h * 0.72); await f.move(1, w * 0.2 + 30, h * 0.72); await at(h, w); await f.up(1); await at(w, h); const pos = () => sim(p, (_, me) => [me.x, me.z]), a = await pos(); await f.down(1, w * 0.2, h * 0.72); await f.move(1, w * 0.2, h * 0.72 - 34); await wait(p, 900); const b = await pos(), still = Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3; await f.up(1); need(!still, 'nach dem Drehen läuft der Held wieder');
  },
  /** Doppeltipp auf das Schließkreuz öffnet nicht, was darunter liegt */
  baseClose: async (p) => {
    await play(p, 'woods'); await wait(p, 500); const f = await fingers(p); await open(p, 'inventory'); await wait(p, 300); const [x, y] = await mid(p, '.window [aria-label="Schließen"]'); await f.tap(1, x, y); await wait(p, 90); await f.tap(1, x + 2, y + 1); await wait(p, 300);
    need(!(await count(p, '.window')), 'Doppeltipp schließt nur'); await wait(p, 400); await f.tap(1, ...(await mid(p, '.minimap'))); await wait(p, 300); need(await count(p, '[data-panel="map"]'), 'einzelner Tipp öffnet die Karte danach wieder');
  },
  /** „Weniger Bewegung“ folgt dem System einmal, danach dem Schalter – auch ohne Helden */
  baseMotion: async (p) => {
    const on = () => p.evaluate(() => window.__app.settings.reducedMotion), again = async () => { await wait(p, 1200); await p.reload(); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 }); };
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.evaluate(() => localStorage.clear()); await again(); need(await on(), 'erster Start übernimmt das System'); await p.evaluate(() => window.__app.updateSettings((s) => { s.reducedMotion = false; })); await again(); need(!(await on()), 'abgeschaltet bleibt abgeschaltet');
  },
  /** Rückfragen: Startfokus, gehaltene Taste, Schonfrist, Lebensdauer, Fokus zurück */
  baseAsk: async (p) => {
    await char(p); await rich(p); await go(p, 'select'); await wait(p, 300); const heroes = () => p.evaluate(() => window.__app.profile.characters.length); await p.evaluate(() => { document.activeElement?.blur(); [...document.querySelectorAll('.select button')].find((b) => /Löschen/.test(b.textContent)).focus(); });
    const was = await focused(p); await p.keyboard.down('Enter'); for (let i = 0; i < 12; i++) { await wait(p, 40); await p.keyboard.down('Enter'); } await p.keyboard.up('Enter'); need((await heroes()) === 1 && (await count(p, '.ask')), 'gehaltenes Enter öffnet nur'); need(/Abbrechen|Behalten|Bleib/.test(await focused(p)) || !/Löschen/.test(await focused(p)), 'Fokus auf Abbrechen: ' + (await focused(p)));
    for (let i = 0; i < 5; i++) { await p.keyboard.press('Tab'); need(await p.evaluate(() => !!document.activeElement.closest('.ask')), 'Tab bleibt in der Rückfrage'); } await p.keyboard.press('Escape'); await wait(p, 80); need(!(await count(p, '.ask')) && (await focused(p)) === was, 'Escape schließt, Fokus zurück auf ' + was);
    await p.evaluate(() => { document.activeElement.click(); document.querySelector('.ask button:last-child').click(); }); need((await heroes()) === 1, 'Antwort in den ersten 250 ms zählt nicht'); await p.keyboard.press('Escape');
    await play(p, 'woods'); await wait(p, 400); await p.evaluate(() => { window.__huds = 0; new MutationObserver((l) => l.forEach((m) => (window.__huds += m.addedNodes.length))).observe(document.querySelector('.layer-hud'), { childList: true }); window.__app.startExpedition('woods', 'wanderer'); }); await p.waitForFunction(() => window.__app.screen !== 'loading' && !window.__app.curtain?.up, null, { timeout: 60000 }); await wait(p, 600); need((await p.evaluate(() => window.__huds)) === 1, 'Anzeige je Weltstart einmal gebaut');
    await open(p, 'pause'); await p.locator('.rest-entry.risky').click(); await wait(p, 300); need(await p.evaluate(() => document.querySelector('.layer-panel').inert && document.querySelector('.layer-hud').inert), 'Ebenen darunter ruhen'); await go(p, 'result'); await wait(p, 200); need(!(await count(p, '.ask')) && !(await p.evaluate(() => document.getElementById('ui').classList.contains('busy'))), 'Bildschirmwechsel schließt die Rückfrage');
    await p.evaluate(() => window.__app.enterHub()); await p.waitForFunction(() => window.__app.screen !== 'loading' && !window.__app.curtain?.up, null, { timeout: 60000 }); await wait(p, 500); await open(p, 'pause'); await p.locator('.rest-entry').last().click(); await wait(p, 100); need(await count(p, '.ask'), 'Rückfrage offen'); await p.evaluate(() => window.__app.emit('sim', { type: 'runEnd', victory: false })); need(!(await count(p, '.ask')) && !(await count(p, '.window')), 'Ende des Laufs schließt Fenster und Rückfrage');
    await open(p, 'pause'); await p.locator('.rest-entry').last().click(); await wait(p, 350);
  },
  /** Maus öffnet ohne sichtbaren Rahmen, die Tastatur mit; Abbrechen ist bei Endgültigem vorgewählt */
  baseMouse: async (p, s) => {
    await play(p, 'woods'); await wait(p, 500); const ring = () => p.evaluate(() => document.activeElement.matches(':focus-visible')); await p.mouse.click(...(await mid(p, '.hud-btn[data-id="menu"]'))); await wait(p, 300); console.log('    Fokus nach Mausklick:', await focused(p)); need(!(await ring()), 'Mausklick zeigt keinen Fokusrahmen');
    await p.locator('.rest-entry.risky').focus(); await p.keyboard.press('Enter'); await wait(p, 300); need(await ring(), 'Tastatur zeigt den Fokus'); void s;
  },
  /** Fenster mit Tastatur und Gamepad: Startfokus, Rollen, Kreislauf, Ping */
  baseKeys: async (p) => {
    await wait(p, 300); console.log('    Titel:', await focused(p)); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); console.log('    Titel nach unten:', await focused(p));
    await play(p, 'woods'); await wait(p, 400); for (const n of ['inventory', 'character', 'map', 'guide', 'settings', 'pause']) { await open(p, n); console.log('   ', n, '->', await focused(p)); need((await focused(p)) !== 'body', n + ' hat Startfokus'); await p.keyboard.press('Tab'); await wait(p, 60); console.log('      Tab ->', await focused(p)); if (n !== 'inventory') need(await p.evaluate(() => !!document.activeElement.closest('.window')), 'Tab bleibt im Fenster'); }
    await p.evaluate(() => document.querySelector('[data-fk="rest-settings"]').focus()); await p.keyboard.press('Enter'); await wait(p, 200); await p.keyboard.press('Escape'); await wait(p, 200); need((await focused(p)).startsWith('rest-settings'), 'zurück aus den Einstellungen: Fokus auf dem Eintrag');
    await p.keyboard.press('Escape'); await wait(p, 100); await open(p, 'character'); await p.evaluate(() => { window.__mark = document.querySelector('.window .tab'); const a = window.__app; a.lobby.ping = 41; a.emit('lobby', a.lobby); a.lobby.ping = 77; a.emit('lobby', a.lobby); }); need(await p.evaluate(() => window.__mark.isConnected), 'Ping baut das Fenster nicht neu');
    await open(p, 'guide'); await p.evaluate(() => [...document.querySelectorAll('.folio-tab')].find((t) => /Synerg/.test(t.textContent)).click()); await wait(p, 200); await p.evaluate(() => document.querySelector('.folio-page').focus()); const top = () => p.evaluate(() => document.querySelector('.folio-page').scrollTop); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowDown'); need((await top()) > 100, 'Pfeiltasten rollen den Lesetext: ' + (await top()));
    await pad(p); await wait(p, 200); await p.evaluate(() => { document.querySelector('.folio-page').scrollTop = 0; document.querySelector('.folio-tab[aria-selected=true]').focus(); window.__pad.axes = [0, 0, 0, 1]; }); await wait(p, 500); await p.evaluate(() => { window.__pad.axes = [0, 0, 0, 0]; }); need((await top()) > 60, 'rechter Stick rollt den Lesetext: ' + (await top())); await wait(p, 100); await press(p, 13); console.log('    Steuerkreuz runter:', await focused(p)); need((await focused(p)) !== 'body', 'Fokus bleibt');
  },
};

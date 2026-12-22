/** Expedition zu viert: Aufbruch, Anzeige, Gefallene, Aufrichten, Funkloch und Rückkehr, Wechsel der Leitung, gemeinsames Ergebnis. */
import { soon } from './kit.mjs';

export default async function lauf(t) {
  const { all } = await t.room([['Astra', 'guardian'], ['Boreas', 'arcanist'], ['Cyra', 'shade'], ['Doran', 'soulcaller']]), [a, b, c, d] = all; await t.hub(all); t.ok('Zu viert in der Zuflucht');
  await t.depart(all, { before: () => a.shot('portal') }); await t.wait(1500); await a.shot('expedition'); await c.shot('expedition-gast'); t.ok('Alle vier in der Expedition');

  const spot = async (n) => (await t.act({ do: 'state' })).actors.find((x) => x.name === n), before = await spot('Astra'); await a.stick(0.2, 1); await soon('Astra läuft', async () => { const p = await spot('Astra'); return Math.hypot(p.x - before.x, p.z - before.z) > 1.5; }, 20_000); await a.shot('laufen', { calm: 100 }); await a.lift('stick'); t.ok('Der Stick bewegt die Figur beim Server');

  const downed = (g, v) => g.until((x) => window.__app.session.state.actors.find((q) => q.name === 'Boreas').downed === x, v);
  await t.act({ do: 'fell', name: 'Boreas' }); for (const g of all) await downed(g, true); await b.shot('am-boden'); await t.act({ do: 'gather', name: 'Boreas' }); await c.expectVisible('.t-pill.on'); await c.shot('aufrichten-angebot'); await a.shot('gefallener-gefaehrte'); t.ok('Einer am Boden');
  await c.hold('.t-pill.on'); await c.until(() => window.__app.session.state.actors.find((q) => q.name === 'Boreas').revive > 0.2); await c.shot('aufrichten', { calm: 0 }); for (const g of all) await downed(g, false); await c.lift(); await b.shot('wieder-auf', { calm: 150 }); t.ok('Von einem Gefährten aufgerichtet');

  d.cut(); await a.until(() => window.__app.lobby.players.some((p) => p.name === 'Doran' && !p.connected)); await d.until(() => window.__app.lobby.status === 'reconnecting'); await d.shot('funkloch'); await a.shot('gefaehrte-getrennt'); t.ok('Verbindung weg, der Platz bleibt');
  d.mend(); await d.until(() => window.__app.lobby.status === 'connected', null, 60_000); await d.world('woods', 4); await a.until(() => window.__app.lobby.players.every((p) => p.connected && p.inWorld)); await d.shot('rueckkehr'); t.ok('Von selbst zurück in dieselbe Figur');

  await a.tap('.hud-btn[data-id="menu"]'); await a.shot('rast'); await a.tap('[data-fk="rest-leave"]'); await a.find('.layer-ask .btn').waitFor(); await a.shot('gruppe-verlassen'); await a.tap(['.layer-ask .btn', 'Verlassen']); await a.screen('title'); await b.until(() => window.__app.lobby.role === 'host'); await b.said('Du führst jetzt.'); await b.shot('neue-leitung', { calm: 0 }); await a.shot('nach-dem-gehen'); t.ok('Die Leitung geht, der Nächste führt');

  await t.act({ do: 'end', victory: true }); await c.until(() => window.__app.session?.state.run.phase === 'victory'); await c.shot('sieg', { calm: 600 }); for (const g of [b, c, d]) await g.until(() => window.__app.screen === 'result' && window.__app.summary?.victory, null, 60_000); await b.until(() => !!document.querySelector('.result.done'), null, 20_000); await b.shot('ergebnis'); t.ok('Gemeinsamer Sieg, der Server hat abgerechnet');
  await b.tap('[data-fk="onward"]'); await c.shot('ergebnis-gast'); await c.tap('[data-fk="onward"]'); for (const g of [b, c]) await g.world('hub'); await b.shot('wieder-am-feuer'); t.ok('Zurück in der Zuflucht');
}

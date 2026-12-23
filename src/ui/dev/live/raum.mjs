/** Ein Raum füllt sich über die Oberfläche: öffnen, Einladung per Link und per Code, belegte Klasse, bereit melden, gemeinsam in die Zuflucht. */
export default async function raum(t) {
  const [a, b, c, d] = await Promise.all(['Astra', 'Boreas', 'Cyra', 'Doran'].map((n) => t.device(n)));
  await Promise.all([a.prepare('guardian', { level: 12 }), b.prepare('guardian', { level: 3 }), c.prepare('shade', { level: 8 }), d.prepare('soulcaller', { level: 5 })]); await a.shot('titel'); t.ok('Vier Konten mit Wanderern');
  const seats = (g, n) => g.until((k) => window.__app.lobby.players.length === k, n), ready = (g) => g.tap('.lobby-acts .btn.primary');

  await a.tap('Gemeinsam'); await a.expectVisible('Feuer entfachen'); await a.shot('eingang'); await a.tap('Raum öffnen'); await a.until(() => window.__app.lobby.status === 'waiting'); const code = (await a.text('.lobby-big')).trim(); await a.shot('raum-1'); t.ok('Raum offen, allein');

  // Einladung per Link, die Klasse ist schon da
  await b.visit(`?koop=${code}`); await b.expectVisible('Einladung annehmen'); await b.shot('einladung'); await b.tap('Einladung annehmen'); await b.screen('select'); await b.shot('wanderer-waehlen'); await b.tap('Einladung annehmen'); await b.until(() => !!window.__app.lobby.needClass); await b.expectVisible('Diese Klasse sitzt schon am Feuer'); await b.shot('klasse-belegt'); t.ok('Belegte Klasse wird erklärt');
  await b.tap('[data-fk="wake-arcanist"]'); await b.screen('create'); await b.shot('neuer-wanderer'); await b.type('.create input.field', 'Boreas'); await b.key('Enter'); await b.tap('Erstellen'); await seats(b, 2); await b.screen('lobby'); await seats(a, 2); await a.shot('raum-2'); await b.shot('raum-2-gast'); t.ok('Neuer Wanderer mit freier Klasse sitzt am Feuer');

  // Einladung per Code
  for (const [g, n] of [[c, 3], [d, 4]]) { await g.tap('Gemeinsam'); await g.type('.lobby-code', code); if (g === c) await g.shot('code-eingeben'); await g.tap('Beitreten'); await seats(g, n); await seats(a, n); await a.shot(`raum-${n}`); } t.ok('Zwei weitere mit dem Code, alle Plätze besetzt');

  await ready(b); await ready(c); await a.until(() => window.__app.lobby.players.filter((p) => p.ready).length === 2); await a.shot('zwei-bereit'); await c.shot('zwei-bereit-gast'); await ready(d); await a.until(() => window.__app.lobby.players.filter((p) => p.ready && !p.local).length === 3); await a.shot('alle-anderen-bereit'); await b.shot('warten-auf-leitung'); t.ok('Alle anderen sind bereit');
  await ready(a); await Promise.all([a, b, c, d].map((g) => g.world('hub', 4))); await a.until(() => window.__app.lobby.players.every((p) => p.inWorld)); await t.wait(1500); await a.shot('zuflucht'); await d.shot('zuflucht-gast'); t.ok('Alle vier in der Zuflucht');
  await a.tap('.hud-btn[data-id="menu"]'); await a.shot('rast-im-raum');
}

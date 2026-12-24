/** Gruppe aus dem laufenden Spiel: Link einlösen, in die Mission dazukommen, Unterhaltung, Schnellnachricht. Braucht die Umsetzung von SocialApi und den Dienst dazu. */
export default async function freunde(t) {
  const { all } = await t.group([['Astra', 'guardian'], ['Boreas', 'guardian']]), [a, b] = all; t.ok('Zwei Wächter in einer Gruppe');
  await a.tap('.hud-btn[data-id="friends"]'); await a.shot('freunde'); await a.tap('.soc-window [aria-label="Schließen"]');

  // Einer bricht allein auf, der andere kommt nach
  await a.app(() => window.__app.emit('panel', 'portal')); await a.tap('Aufbrechen'); await b.find('.soc-card').waitFor(); await b.shot('kommst-du-mit'); await b.tap('.soc-card .icon-btn'); await a.world('woods', 1, 60_000); await t.act({ do: 'calm' });
  await b.tap('.hud-btn[data-id="friends"]'); await b.expectVisible('Dazukommen'); await b.shot('dazukommen'); await b.tap('Dazukommen'); for (const g of all) await g.world('woods', 2, 60_000); await a.shot('dazugekommen'); t.ok('In die laufende Mission dazugekommen');

  await a.tap('.soc-key'); await a.shot('leiste'); await a.tap(['.soc-quick', 'Los!']); await b.until(() => window.__app.social.lines('party').some((l) => l.quick === 'go')); await b.shot('schnellnachricht', { calm: 0 });
  await b.tap('.soc-key'); await b.tap('.soc-strip .write'); await b.type('.soc-write .field', '<b>Hallo</b> Astra'); await b.key('Enter'); await a.until(() => window.__app.social.lines('party').some((l) => l.text === '<b>Hallo</b> Astra')); await a.shot('nachricht', { calm: 0 }); t.ok('Schnellnachricht und Text kommen an');
}

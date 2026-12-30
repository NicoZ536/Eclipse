// Abnahme K3 (Gameplay, Spielstände, Testzustände, Konsole, Aufzeichnung, Prüfungen, Verlauf) mit echter Maus und Tastatur.
// npm run dev, dann: node e2e/editor-abnahme-k3.mjs [verlauf|konsole|spielstaende|gameplay|probe|brueche …] · Adresse über URL=, Bilder nach BILDER=<ordner>
import { readFileSync } from 'node:fs'; import { launch, openEditor, serve } from './editor-dienst.mjs';
const wanted = process.argv.slice(2), failed = [], browser = await launch();
const HEAL = 'Shift+L', undo = (t) => t.p.keyboard.press('Control+z'), redo = (t) => t.p.keyboard.press('Control+Shift+z');

/** Alles, was das normale Spiel in diesem Browser abgelegt hat: jeder Schlüssel außer denen des Editors. */
const playerData = (p) => p.evaluate(async () => {
  const out = {}; for (const [n, s] of [['local', localStorage], ['session', sessionStorage]]) for (let i = 0; i < s.length; i++) { const k = s.key(i); if (!k.startsWith('eclipse-editor')) out[`${n}/${k}`] = s.getItem(k); }
  for (const { name } of await indexedDB.databases()) { if (/editor/.test(name)) continue; const db = await new Promise((ok, no) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); for (const st of db.objectStoreNames) { const s = db.transaction(st).objectStore(st), get = (q) => new Promise((ok) => { q.onsuccess = () => ok(q.result); }), [keys, values] = await Promise.all([get(s.getAllKeys()), get(s.getAll())]); keys.forEach((k, i) => { out[`${name}/${st}/${k}`] = values[i]; }); } db.close(); }
  return JSON.stringify(Object.entries(out).sort());
});
/** Legt Spielstände an, wie sie das normale Spiel schreibt: Gast und Konto, in beiden Ablagen. */
const seedPlayer = (t) => t.p.evaluate(async () => { const { browserBackends } = await import('/src/meta/saving/backends.ts'), s = window.__editor.game.kit.part('saves'), text = s.text(s.fresh('Unberührt', 'shade')); for (const owner of [null, 'konto-1']) for (const b of browserBackends(owner)) await b.commit(() => ({ main: text, backup1: text })); localStorage.setItem('eclipse-settings', '{"von":"Spiel"}'); return text; });
const plain = (text) => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/^ECLIPSE1:/, '').trim()), (c) => c.charCodeAt(0)));

const PARTS = {
  // ------------------------------------------------------------------ Abschnitt 23
  async verlauf(context, server) {
    const t = await openEditor(context, 'verlauf', failed), { p, ask, ok, until, panel } = t; await t.scene(); await t.open('gameplay', 'tests', 'history'); const g = panel('gameplay'), hist = panel('history'), rows = () => hist.locator('.ed-scroll > .ed-history li button span').allInnerTexts();
    ok('leerer Verlauf erklärt sich', /Jede Änderung/.test(await hist.innerText()) || (await rows()).length > 0);
    await ask(({ e }) => e.history.clear()); const start = await t.sum(), hp = await ask(({ me }) => me.hp);
    // Vier Fenster, ein Verlauf
    await t.number(g, 'Leben', 40); await t.until('Leben 40', ({ me }) => me.hp === 40); await g.locator('[data-tab=hub]').click(); await t.number(g, 'Gold', 777); await until('Gold 777', ({ app }) => app.profile.resources.gold === 777);
    await g.locator('[data-tab=lasting]').click(); await t.number(g, 'Startlevel', 7); await until('Startlevel steht im Projekt', ({ e }) => e.project.raw('gameplay').start.level === 7);
    await panel('tests').locator('[title="Neue Prüfung"]').click(); await until('Prüfung angelegt', ({ e }) => e.history.entries.some((x) => x.label.includes('anlegen'))); await g.locator('[data-tab=player]').click(); await g.locator('[data-cheat=god]').click(); await until('Unverwundbar', ({ k }) => k.part('gameplay').live.on.has('god'));
    const labels = await rows(); ok('alle Fenster schreiben in denselben Verlauf', labels.length === 5, labels); const chips = await hist.locator('.ed-history i').allInnerTexts(); ok('dauerhaft und vorübergehend sind gekennzeichnet', chips.includes('Projekt') && chips.includes('Sandkasten') && chips.includes('Ablage'), chips); await t.pic('verlauf');
    await hist.getByLabel('Art der Schritte').selectOption('project'); ok('nach Art filtern', (await rows()).join() === 'Startlevel', await rows()); await hist.getByLabel('Art der Schritte').selectOption(''); await hist.getByLabel('Schritte suchen').fill('gold'); ok('im Verlauf suchen', (await rows()).length === 1); await hist.getByLabel('Schritte suchen').fill('');
    // So schnell es geht zurück und wieder vor
    await t.blur(); for (let i = 0; i < 5; i++) await undo(t); await until('fünfmal schnell zurück nimmt alles zurück', ({ e, k, me, app, a }) => me.hp === a && app.profile.resources.gold === 0 && e.project.raw('gameplay').start.level === undefined && !k.part('gameplay').live.on.size && e.history.entries.every((x) => !x.done), hp); ok('die Welt ist Bit für Bit die alte', (await t.sum()) === start);
    for (let i = 0; i < 5; i++) await redo(t); await until('fünfmal schnell vor stellt alles wieder her', ({ e, k, me, app }) => me.hp === 40 && app.profile.resources.gold === 777 && e.project.raw('gameplay').start.level === 7 && k.part('gameplay').live.on.has('god'));
    // An eine Stelle springen, anders weitermachen, zurück auf den verlassenen Weg
    await hist.locator('li button', { hasText: 'Gold' }).click(); await until('Klick im Verlauf springt genau dorthin', ({ e, app }) => app.profile.resources.gold === 777 && e.project.raw('gameplay').start.level === undefined); await g.locator('[data-tab=player]').click(); await t.number(g, 'Leben', 99); await hist.locator('.ed-ways').getByText('Verlassene Wege').waitFor(); ok('der alte Weg steht noch da', (await hist.locator('.ed-ways li').count()) === 3); await t.pic('wege');
    await hist.locator('.ed-ways li button').last().click(); await until('und lässt sich wieder betreten', ({ e, k, me }) => me.hp === 40 && e.project.raw('gameplay').start.level === 7 && k.part('gameplay').live.on.has('god')); await run5(t, 'gameplay.reset');
    // Szenenwechsel mit offenen Fenstern
    await t.number(g, 'Leben', 55); const lage = await t.sum(); await t.blur(); await p.keyboard.press('Control+r'); await until('Strg+R beginnt die Szene neu', ({ me, w }) => me.hp !== 55 && w.state.tick < 200, null, 40_000); await t.run('game.pause'); await undo(t); await until('Rückgängig bringt die Lage davor zurück', ({ k, me, a }) => me?.hp === 55 && k.part('states').sum() === a, lage, 40_000);
    await t.run('scene.hub'); await until('Zuflucht', ({ w }) => w?.map.regionId === 'hub', null, 40_000); const spot = await ask(({ me }) => [me.x, me.z]); await ask(({ e }) => { const s = e.history.entries.filter((x) => x.done).pop(); e.history.record({ label: 'Platzhalter', undo() {}, redo() {} }); return s.label; }); await until('Schritte der alten Szene sind als solche erkennbar', ({ e }) => e.history.entries.some((x) => x.away)); ok('und die Zuflucht bleibt unberührt', JSON.stringify(await ask(({ me }) => [me.x, me.z])) === JSON.stringify(spot)); await undo(t); await undo(t); await until('zurück im Wald', ({ w, me }) => w?.map.regionId === 'woods' && me.hp === 55, null, 40_000);
    // Neuladen des Spiels mitten im Verlauf
    await t.run('combat.defeatAll'); await t.run('scene.reload'); await t.ready(); await p.waitForFunction(() => window.__editor.game.kit?.world, null, { timeout: 60_000 }); await t.run('game.pause'); await t.blur(); await undo(t); await until('auch nach „Spiel ganz neu laden“ führt Rückgängig zur Lage davor', ({ k, me, a }) => me?.hp === 55 && k.part('states').sum() === a, lage, 40_000); await undo(t); await until('und der Verlauf hängt nicht fest', ({ e }) => e.history.entries.filter((x) => x.done).length < 6);
    // Dauerhaft: Speichern und Neuladen der Seite; vorübergehend: danach fort
    await p.keyboard.press('Control+s'); await p.locator('.ed-dialog input').fill('Abnahme'); await p.keyboard.press('Enter'); await t.toast('gespeichert'); ok('Projekt liegt auf dem Server', server.of('project').some((d) => d.name === 'Abnahme' && d.body.sections.gameplay.start.level === 7));
    await p.reload(); await t.ready(); await until('nach dem Neuladen ist das Projekt wieder da', ({ e }) => e.project.name === 'Abnahme' && e.project.raw('gameplay').start.level === 7); await t.scene(); ok('Eingriffe in den Sandkasten sind fort', await ask(({ me, k }) => me.hp === me.stats.maxHp && !k.part('gameplay').live.on.size));
    // Stand festhalten, ändern, vergleichen, zurückkehren
    await t.open('gameplay', 'settings', 'history'); await hist.getByRole('button', { name: /Stände/ }).click(); await p.getByRole('menuitem', { name: /Stand des Projekts/ }).click(); await p.locator('.ed-dialog input').fill('Level sieben'); await p.keyboard.press('Enter'); await t.toast('festgehalten'); await g.locator('[data-tab=lasting]').click(); await t.number(g, 'Startlevel', 12); const s = panel('settings'); await s.getByRole('tab', { name: 'Stände und Vergleich' }).click(); await s.locator('li', { hasText: 'Level sieben' }).first().click(); await s.getByRole('button', { name: 'Ganz übernehmen' }).waitFor(); await t.pic('staende'); await s.getByRole('button', { name: 'Ganz übernehmen' }).click(); await until('Stand wiederhergestellt', ({ e }) => e.project.raw('gameplay').start.level === 7); await t.blur(); await undo(t); await until('auch das lässt sich zurücknehmen', ({ e }) => e.project.raw('gameplay').start.level === 12);
    // Unbrauchbare Dateien nehmen nichts mit
    for (const [name, text, why] of [['kaputt.json', '{', 'keine lesbare'], ['fremd.json', '{"a":1}', 'nicht aus dem Editor'], ['leer.json', '{"app":"eclipse-editor","name":"x"}', 'kein Projekt'], ['falsch.json', '{"app":"eclipse-editor","body":{"format":1,"sections":{"gameplay":{"start":{"level":"x"}}}}}', '']]) {
      await ask(({ e }) => { e.project.dirty = false; }); const [c] = await Promise.all([p.waitForEvent('filechooser'), t.p.evaluate(() => { void window.__editor.commands.run('project.import').catch((e) => window.__editor.log('error', e.message)); })]); await c.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) }); if (why) ok(`${name}: verständliche Meldung`, await t.toast(why)); ok(`${name}: das offene Projekt bleibt`, await ask(({ e }) => e.project.name === 'Abnahme') || !why); }
    await t.done();
  },
};
const run5 = async (t, c) => { const r = await t.run(c); if (r !== true) t.ok(c, false, r); };

const names = wanted.length ? wanted : Object.keys(PARTS);
await Promise.all(names.map(async (n) => {
  const context = await browser.newContext({ acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }), server = await serve(context);
  try { await PARTS[n](context, server); if (server.wrongs.length) failed.push(`${n}: verbotene Zugriffe ${server.wrongs.join()}`); }
  catch (e) { failed.push(`${n}: abgebrochen`); console.log(`✗ ${n}: abgebrochen`, e.stack.slice(0, 900)); const p = context.pages()[0]; if (process.env.BILDER && p) await p.screenshot({ path: `${process.env.BILDER}/${n}-abbruch.png` }).catch(() => {}); }
  await context.close();
}));
await browser.close(); console.log(failed.length ? `\n${failed.length} Mängel:\n${failed.join('\n')}` : '\nAlles in Ordnung.'); process.exit(failed.length ? 1 : 0);

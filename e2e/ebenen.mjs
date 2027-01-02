/**
 * Ebenen der Anzeige im Stehen und im Laufen, mit einem Finger am Joystick: Welche malt der Browser neu, wie oft und wie groß?
 *   node e2e/ebenen.mjs <bau> [--gebiet woods] [--sek 6] [--bild ziel.png]
 * Gezählt wird in Chromium (LayerTree). Mit `KERN=webkit` und `--bild` entsteht stattdessen eine Aufnahme mit den Umrissen aller Ebenen in WebKit (braucht `apt-get install imagemagick`); Zähler je Ebene zeigt WebKitGTK nicht.
 */
import { execFileSync } from 'node:child_process'; import { resolve } from 'node:path';
import { draussen } from './browser.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, AREA = take('gebiet', 'woods'), SEC = +take('sek', 6), SHOT = take('bild', ''), core = process.env.KERN === 'webkit' ? 'webkit' : 'chromium'; if (SHOT && !draussen(SHOT)) throw new Error('Prüfbilder gehören nicht in den Arbeitsbaum');
if (core === 'webkit') process.env.WEBKIT_ARGS = '--draw-compositing-indicators=true'; delete process.env.KERN; const { closeStage, FINISHED, openTitle } = await import('./hauptfaden/buehne.mjs');
const b = await openTitle(resolve(args[0] ?? 'dist'), 1, { core, scale: 2, steady: true });
await b.run(`const app = __app; app.updateSettings((s) => { s.quality = 'medium'; }); app.createCharacter('Torvald', 'guardian'); app.profile.characters[0].level = 16; (${FINISHED})(); const g = app.specOf; app.specOf = (a, b, _s, d) => g.call(app, a, b, 4711, d); if (args[0] === 'hub') app.enterHub(); else app.begin(args[0], 'wanderer');`, AREA);
await b.until(`__app.screen === 'game' && !__app.curtain?.up && !__app.loader.busy`, 'Welt'); await b.wait(9000);
/** Kreisbahn: So bleibt der Held im ersten Raum und deckt trotzdem Neues auf */
await b.run(`const app = __app, sample = app.input.sample.bind(app.input), c = document.getElementById('game'), Y = innerHeight - 110, say = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y })); let on = false; window.__n = 0;
  app.input.sample = (a, b) => { const i = sample(a, b); if (on) { const t = performance.now() / 1000; i.mx = Math.sin(t * 0.9); i.mz = Math.cos(t * 0.9); } return i; }; window.__geh = (v) => { on = v; say(v ? 'pointerdown' : 'pointerup', 120, Y); }; (function turn() { __n++; if (on) for (let k = 0; k < 2; k++) { const t = performance.now() / 1000; say('pointermove', 120 + Math.cos(t * 0.9) * 50 + k * 0.4, Y + Math.sin(t * 0.9) * 50); } requestAnimationFrame(turn); })();`);
if (core === 'webkit') { await b.run('__geh(true)'); await b.wait(3000); execFileSync('import', ['-display', b.display, '-window', 'root', SHOT]); console.log('Aufnahme', SHOT); }
else {
  const cdp = await b.page.context().newCDPSession(b.page), names = new Map(), paints = () => new Map([...names].map(([id, l]) => [id, l.paintCount ?? 0])); let changed = 0, tree = []; await cdp.send('DOM.enable'); await cdp.send('DOM.getDocument', { depth: 0 });
  cdp.on('LayerTree.layerTreeDidChange', ({ layers }) => { if (!layers) return; tree = layers; changed++; for (const l of layers) names.set(l.layerId, l); });
  await cdp.send('LayerTree.enable'); const title = new Map(), nameOf = async (id) => { if (title.has(id)) return title.get(id); let t = '?'; try { const { nodeIds } = await cdp.send('DOM.pushNodesByBackendIdsToFrontend', { backendNodeIds: [names.get(id).backendNodeId] }), { node } = await cdp.send('DOM.describeNode', { nodeId: nodeIds[0] }); t = `${node.localName}.${(node.attributes ?? [])[(node.attributes ?? []).indexOf('class') + 1] ?? ''}`; } catch { /* Ebene ist schon weg */ } title.set(id, t); return t; };
  for (const [what, on] of [['stehen', false], ['laufen', true]]) {
    await b.run('if (args[0]) __geh(true)', on); await b.wait(1500); const n0 = await b.run('return __n'), from = paints(); changed = 0; await b.wait(SEC * 1000); const n = (await b.run('return __n')) - n0; console.log(`\n== ${AREA}, ${what}: ${n} Bilder, ${tree.length} Ebenen, Ebenenbaum ${(changed / n).toFixed(2)}-mal je Bild geändert`);
    const rows = []; for (const [id, v] of paints()) { const k = v - (from.get(id) ?? 0), l = names.get(id); if (k) rows.push({ ebene: (await nameOf(id)).slice(0, 40), 'gemalt je Bild': +(k / n).toFixed(3), groesse: `${l.width}x${l.height}`, 'Punkte je Bild': Math.round((k * l.width * l.height) / n) }); } console.table(rows.sort((x, y) => y['Punkte je Bild'] - x['Punkte je Bild']).slice(0, 16));
  }
}
await b.end(); b.server.close(); await closeStage(); process.exit(0);

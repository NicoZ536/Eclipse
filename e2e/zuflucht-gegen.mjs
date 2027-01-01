/**
 * Die Zuflucht nach der Geschichte (alle Bewohner, Ecken, Jagdbrett, Hafen, auf Wunsch Besucher) in zwei Bauten, Bildpunkt für Bildpunkt. bildlast.mjs kennt nur die Karte, nicht, wer dort eingezogen ist.
 *   npx vite build --minify false --outDir <bau>;  node e2e/zuflucht-gegen.mjs <ordner> <alterBau> <neuerBau> [--kern webkit|chromium] [--szene spaet,gruppe] [--orte 0:0,8:-14,-14:2] [--dichte 2] [--bilder 90]
 * Gleicher Startwert, feste Schritte, ohne Oberfläche. `orte`: Versatz zum Feuer in Metern. Differenzbilder (verstärkt) liegen daneben.
 */
import { mkdirSync, writeFileSync } from 'node:fs'; import { join, resolve } from 'node:path';
import { chromium } from './browser.mjs'; import { closeStage, openStage } from './hauptfaden/buehne.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, core = take('kern', 'chromium'), scenes = take('szene', 'spaet').split(','), spots = take('orte', '0:0,8:-14,-14:2,0:20').split(','), scale = +take('dichte', 2), frames = +take('bilder', 90), [out, ...builds] = args; mkdirSync(out, { recursive: true });
const shots = new Map(); let bad = 0;
for (const scene of scenes) for (const [k, build] of builds.entries()) {
  const p = await openStage(resolve(build), scene, 0, { core, mute: 'zeichnen', scale, paint: true });
  for (const at of spots) {
    await p.run(`const [x, z] = args[0].split(':').map(Number), app = __app, w = app.session.world, c = w.map.rooms[0], me = w.players[0], q = w.freeSpot(c.x + x, c.z + z, 0.5) ?? me; document.getElementById('ui').style.visibility = 'hidden'; me.x = me.px = q.x; me.z = me.pz = q.z; me.facing = me.pf = Math.PI / 4; const st = app.render.stage; st.scouted = new Set(app.session.reach); await __haupt.run(args[1]);`, at, frames);
    const png = await p.picture(), name = `${scene}-${at.replace(':', '_')}`; writeFileSync(join(out, `${name}-${k ? 'neu' : 'alt'}.png`), png); shots.set(name + k, png.toString('base64'));
  } const err = await p.run('return [...new Set(__err)]'); if (err.length) console.log('Seitenfehler', err); await p.end(); p.server.close();
}
await closeStage(); const b = await chromium.launch(), page = await b.newPage();
for (const [name, a] of shots) { if (!name.endsWith('0')) continue; const key = name.slice(0, -1), r = await page.evaluate(async ([a, b]) => {
  const load = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height); }, p = await load(a), q = await load(b), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; const x = c.getContext('2d'), d = x.createImageData(p.width, p.height); let any = 0, over = 0, top = 0;
  for (let i = 0; i < p.data.length; i += 4) { const m = Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2])); if (m) any++; if (m > 8) over++; top = Math.max(top, m); d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.min(255, m * 6); d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return { any, over, top, all: p.width * p.height, png: c.toDataURL('image/png').split(',')[1] }; }, [a, shots.get(key + 1)]);
  writeFileSync(join(out, `${key}-unterschied.png`), Buffer.from(r.png, 'base64')); if (r.over) bad++; console.log(`${key} ${core}: ${r.any} von ${r.all} Punkten anders, ${r.over} um mehr als 8 von 255, größter ${r.top}`); }
await b.close(); process.exit(bad ? 1 : 0);

/**
 * Anzeige zweier Bauten Bildpunkt für Bildpunkt, mitten im Gefecht: derselbe Kampf mit festem Startwert, die Welt dahinter bleibt schwarz.
 *   node e2e/anzeige-gleich.mjs <bauAlt> <bauNeu> [--kern webkit|chromium] [--szene gefecht,hub,lauf,boss] [--bilder 8] [--ordner ziel] [--geraet quer|pc] [--karte 40] [--dichte 1]
 * Verglichen werden Aufnahmen der ganzen Anzeige (ohne Übergänge und Bewegungen des Stils, denn die laufen nach der Uhr) und in `--karte` weiteren Bildern die Leinwand der kleinen Karte.
 * Rechnen beide nicht mehr denselben Kampf (Fingerabdruck der Welt), sagt es das und wertet ab da nicht weiter.
 * Derselbe Bau gegen sich selbst muss überall 0 ergeben.
 */
import { mkdirSync, writeFileSync } from 'node:fs'; import { join, resolve } from 'node:path';
import { chromium } from './browser.mjs'; import { openStage, closeStage } from './hauptfaden/buehne.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const CORE = take('kern', 'webkit'), SCENES = take('szene', 'gefecht').split(','), SHOTS = +take('bilder', 8), DIR = take('ordner', ''), DEVICE = take('geraet', 'quer'), MAPS = +take('karte', 40), SCALE = +take('dichte', 1), builds = args.map((p) => resolve(p)); if (DIR) mkdirSync(DIR, { recursive: true });
/** Vergleich in einer eigenen Seite: Abweichende Bildpunkte, größter Unterschied einer Farbe, Umriss */
const judge = await chromium.launch(), table = await judge.newPage(); await table.goto('about:blank');
const compare = (a, b) => table.evaluate(async ([a, b]) => {
  const read = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); }, p = await read(a), q = await read(b); if (p.width !== q.width || p.height !== q.height) return { n: -1, max: 255, box: [p.width, p.height, q.width, q.height] };
  let n = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let i = 0; i < p.data.length; i += 4) { const u = p.data[i + 3] / 255, v = q.data[i + 3] / 255; let d = Math.abs(u - v) * 255; for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(p.data[i + k] * u - q.data[i + k] * v)); d = Math.round(d); /* mit der Deckkraft gewichtet: Fast durchsichtige Punkte haben beliebige Farben */ if (!d) continue; n++; max = Math.max(max, d); const x = (i / 4) % p.width, y = Math.floor(i / 4 / p.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { n, max, box: n ? [x0, y0, x1, y1] : [] };
}, [a, b]);
let bad = 0; const url = (b) => 'data:image/png;base64,' + b.toString('base64');
for (const scene of SCENES) {
  const pages = await Promise.all(builds.map((root, k) => openStage(root, scene, k, { core: CORE, device: DEVICE, scale: SCALE }))); await Promise.all(pages.map((b) => b.run(`const s = document.createElement('style'); s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.append(s); Element.prototype.animate = function () { return new Animation(); }; return __haupt.run(420)`)));
  for (let k = 0; k < SHOTS; k++) {
    const [a, b] = await Promise.all(pages.map(async (b) => { await b.run('return __haupt.run(37)'); await b.run(`await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));`); return b.picture(); })), r = await compare(url(a), url(b)); if (r.n) bad++;
    if (DIR) { writeFileSync(join(DIR, `${scene}-${CORE}-${k}-a.png`), a); writeFileSync(join(DIR, `${scene}-${CORE}-${k}-b.png`), b); } console.log(`${scene} (${CORE}) Bild ${k}: ${r.n ? `${r.n} Bildpunkte anders, höchstens ${r.max}, Bereich ${r.box}` : 'gleich'}`);
  }
  let n = 0, most = 0, worst = 0, apart = -1; for (let k = 0; k < MAPS; k++) { const [a, b] = await Promise.all(pages.map((b) => b.run(`const { hash } = await __haupt.run(5), me = __app.session?.state.actors.find((x) => x.id === __app.session.localId); return [document.querySelector('.minimap canvas').toDataURL(), hash, me && [me.x, me.z, me.action?.ability]]`))).then((l) => { if (l[0][1] !== l[1][1] && apart < 0) { apart = k; console.log(`   Welten laufen ab Bild ${k * 5} auseinander:`, JSON.stringify(l.map((x) => x[2]))); } return l.map((x) => x[0]); }), r = await compare(a, b); if (r.n && apart < 0) { n++; most = Math.max(most, r.n); worst = Math.max(worst, r.max); if (DIR && r.n === most) for (const [c, u] of [['a', a], ['b', b]]) writeFileSync(join(DIR, `${scene}-${CORE}-karte-${c}.png`), Buffer.from(u.split(',')[1], 'base64')); } }
  if (n || apart >= 0) bad++; if (MAPS) console.log(`${scene} (${CORE}) kleine Karte: ${n ? `${n} von ${MAPS} Bildern anders, höchstens ${most} Bildpunkte um ${worst}` : `${MAPS} von ${MAPS} gleich`}`);
  const errors = await Promise.all(pages.map((b) => b.run('return [...new Set(__err)].slice(0, 4)'))); if (errors.flat().length) console.log('Seitenfehler', JSON.stringify(errors)); for (const b of pages) { await b.end(); b.server.close(); }
}
await judge.close(); await closeStage(); process.exit(bad ? 1 : 0);

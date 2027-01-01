/**
 * Standbild des Helden (Fenster) und Bühne der Heldenwahl zweier Bauten, Bildpunkt für Bildpunkt. bildlast.mjs kennt beide nicht.
 *   node e2e/standbild-gegen.mjs <alterBau> <neuerBau> [--kern webkit|chromium] [--q high|medium|low] [--klassen guardian,shade,arcanist,soulcaller] [--bilder ordner]
 * Gezeichnet wird wirklich, der Zufall steht still. Kann der Bau die Bühne in Schritten bauen (`raiseBackdrop`), geht er diesen Weg wie im Spiel. Endet mit 1, wenn etwas abweicht.
 */
import { mkdirSync, writeFileSync } from 'node:fs'; import { resolve } from 'node:path';
import { openPage } from './hauptfaden/fenster.mjs'; import { serve } from './hauptfaden/seite.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, core = take('kern', process.env.KERN || 'webkit'), q = take('q', 'high'), classes = take('klassen', 'guardian,shade,arcanist,soulcaller').split(','), shots = take('bilder', ''), builds = args.map((p) => resolve(p));
/** Läuft in der Seite */
async function shoot(q, classes) {
  const app = window.__app, r = app.render, nap = () => new Promise((ok) => setTimeout(ok, 5)), WEAPON = { guardian: 'greatsword', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff' }; app.updateSettings((s) => { s.quality = q; }); app.frame = () => {}; Math.random = () => 0.5; r.gov.frame = () => 'none'; r.gov.idle = () => 'none';
  const sum = (d) => { let h = 2166136261; for (const v of d) h = Math.imul(h ^ v, 16777619) >>> 0; return h; }, text = (d) => { let s = ''; for (let i = 0; i < d.length; i += 8190) s += String.fromCharCode(...d.subarray(i, i + 8190)); return btoa(s); }, out = {}, put = (name, c) => { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const g = k.getContext('2d'); g.drawImage(c, 0, 0); const { data } = g.getImageData(0, 0, c.width, c.height); let n = 0; for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 60) n++; out[name] = { size: `${c.width}×${c.height}`, sum: sum(data), lit: n, data: text(data), png: k.toDataURL() }; };
  /* Erst einmal alles anfordern: Kommt eine Modelldatei mitten im Lauf, tauscht die Figur ihr Netz, und ihre Haltung beginnt von vorn */ for (const classId of classes) { const c = app.createCharacter('Vorlauf', classId); r.setBackdrop({ kind: 'select', classId, look: { weapon: WEAPON[classId], armorTier: 1, weaponTier: 1, tint: c.tint } }); r.frame(null, 1 / 60); for (let i = 0; i < 200; i++) await nap(); } r.setBackdrop({ kind: 'title' });
  for (const classId of classes) {
    const c = app.createCharacter('Probe', classId), look = { weapon: WEAPON[classId], armorTier: 1, weaponTier: 1, tint: c.tint };
    const b = { kind: 'select', classId, look }; if (r.raiseBackdrop) for (const g = r.raiseBackdrop(b); !g.next().done; ) await nap(); r.setBackdrop(b); for (let i = 0; i < 20; i++) { r.frame(null, 1 / 60); if (i % 5 === 0) await nap(); } r.frame(null, 1 / 60); put(`Wahl ${classId}`, r.gl.domElement);
    let got = null; const p = r.still(classId, look, 420, 560); void p.then((x) => { got = x ?? 'nichts'; }); for (let i = 0; i < 4000 && !got; i++) { r.stills.work(50); await nap(); } if (!got || got === 'nichts') throw new Error(`kein Standbild: ${classId}`); put(`Standbild ${classId}`, got);
  }
  return { out, error: r.gl.getContext().getError() };
}
const got = []; for (const root of builds) { const s = await serve(root), b = await openPage(core); try { await b.go(`http://127.0.0.1:${s.address().port}/?debug&zeichnet`); for (let i = 0; i < 600 && !(await b.run(`return window.__app?.screen === 'title'`)); i++) await new Promise((ok) => setTimeout(ok, 100)); got.push(await b.run(`return (${shoot})(args[0], args[1])`, q, classes)); const e = [...new Set(await b.run('return __err'))]; if (e.length || got.at(-1).error) console.log('Fehler', e.join(' | '), got.at(-1).error); } finally { await b.end(); s.close(); } }
if (shots) { mkdirSync(shots, { recursive: true }); got.forEach((g, i) => { for (const [k, v] of Object.entries(g.out)) writeFileSync(`${shots}/${k.replace(' ', '-')}-${i}.png`, Buffer.from(v.png.split(',')[1], 'base64')); }); }
let odd = 0; for (const [k, a] of Object.entries(got[0].out)) { const b = got[1].out[k]; if (a.sum === b.sum && a.size === b.size) { console.log(`${k.padEnd(22)} gleich (${a.size}, ${a.lit} helle Punkte)`); continue; } odd++; const x = Buffer.from(a.data, 'base64'), y = Buffer.from(b.data, 'base64'); let n = 0, most = 0; x.forEach((v, i) => { const d = Math.abs(v - (y[i] ?? 0)); if (d) n++; most = Math.max(most, d); }); console.log(`${k.padEnd(22)} ANDERS: ${a.size} gegen ${b.size}, ${n} von ${x.length} Werten, höchstens um ${most}`); }
process.exit(odd ? 1 : 0);

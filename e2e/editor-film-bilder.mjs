// Vorschaubilder der Filme des Spiels für die Startansicht (src/editor/modules/cutscene/simple/bilder): npm run dev, dann node e2e/editor-film-bilder.mjs [film …]. Nach Änderungen an einem Film neu laufen lassen.
// ALLE=<Ordner> legt stattdessen jede Einstellung einzeln ab, um eine auszusuchen und unten einzutragen.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import { RUHIG } from './editor-adresse.mjs';
/** Einstellung, die einen Film am besten zeigt; ohne Eintrag die längste */ const WAHL = { kette: 1, laterne: 2, k_woods: 2, k_valtheris: 3, k_sanctum: 2, k_ashlands: 2, k_citadel: 1, f_open: 3, f_close: 0, f_sands: 0, u_close: 0, m_close: 1, b_woods: 2, b_valtheris: 1, b_ashlands: 5, b_citadel: 7, c_close: 5, h_kater: 4, j_open: 0, n_close: 1, s_joren: 3 };
const alle = process.env.ALLE, ordner = alle ?? fileURLToPath(new URL('../src/editor/modules/cutscene/simple/bilder', import.meta.url)); mkdirSync(ordner, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1000, height: 640 } }); p.on('pageerror', (e) => console.log('FEHLER', e.message));
await p.addInitScript(() => localStorage.setItem('eclipse-editor-film', '{"look":"genau"}')); await p.goto(RUHIG); await p.waitForFunction(() => window.__editor?.game?.kit, null, { timeout: 60000 });
const ids = process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => window.__editor.game.kit.part('cutscene').films().map((f) => f.id)); let gut = 0;
for (const id of ids) {
  const t0 = Date.now(), bilder = await p.evaluate(async ([id, wahl, alle]) => {
    const q = window.__editor.game.kit.part('cutscene'), r = await q.load(id); q.sound = false; q.open(id, r); const ruhe = (f) => new Promise((ok, no) => { const ende = Date.now() + 90000, n = () => (f() ? ok() : Date.now() > ende ? no(new Error('zu lange')) : setTimeout(n, 60)); n(); }); await ruhe(() => !q.busy);
    let at = 0; const list = r.cuts.map((c) => { const t = at + c.dur / 2; at += c.dur; return { t, dur: c.dur }; }), i = wahl ?? list.reduce((a, c, n) => (c.dur > list[a].dur ? n : a), 0), out = {}; q.stills(list.flatMap((c, n) => (alle || n === i ? [{ key: String(n), t: c.t }] : [])), (k, bild) => { out[k] = bild; }); await ruhe(() => Object.keys(out).length === (alle ? list.length : 1)); q.close();
    for (const k of Object.keys(out)) { const img = new Image(); img.src = out[k]; await img.decode(); const c = document.createElement('canvas'); c.width = 256; c.height = 144; c.getContext('2d').drawImage(img, 0, 0); out[k] = c.toDataURL('image/webp', 0.8); } return out;
  }, [id, WAHL[id] ?? null, !!alle]).catch((e) => { console.log(id, 'ging nicht:', e.message.slice(0, 200)); return null; });
  if (!bilder) continue; gut++; for (const [k, d] of Object.entries(bilder)) writeFileSync(`${ordner}/${id}${alle ? `-${k}` : ''}.webp`, Buffer.from(d.split(',')[1], 'base64')); console.log(id, Object.keys(bilder).length, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
await b.close(); process.exit(gut === ids.length ? 0 : 1);

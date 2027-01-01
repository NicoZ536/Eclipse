/**
 * Geschlossene Grenzen (docs/debugging/e2-grenzen.md), mit echter Maus: node e2e/editor-e2.mjs [raeume,mimik,fassung,texte] [--bilder ordner]
 * Braucht `npm run dev`; andere Adresse über URL=.
 */
import { mkdirSync } from 'node:fs'; import { join, resolve } from 'node:path';
import { openEditor } from './editor-schritte.mjs';
const args = process.argv.slice(2), at = args.indexOf('--bilder'), shots = at >= 0 ? resolve(args[at + 1]) : null, parts = args[0] && !args[0].startsWith('--') ? args[0].split(',') : ['raeume', 'mimik', 'fassung', 'texte']; if (shots) mkdirSync(shots, { recursive: true });
let failed = 0, good = 0; const ok = (what, yes, more = '') => { console.log(`${yes ? 'ok  ' : 'FEHL'} ${what}${yes ? '' : ` ${typeof more === 'string' ? more : JSON.stringify(more)}`}`); if (yes) good++; else failed++; return yes; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const t = await openEditor({ w: +(process.env.W ?? 1440), h: +(process.env.H ?? 820) }), { page, js, cmd } = t; page.setDefaultTimeout(15_000);
const until = async (fn, a, ms = 30_000) => { const end = Date.now() + ms; for (;;) { const v = await js(fn, a); if (v || Date.now() > end) return v; await wait(100); } }, shot = async (n, clip) => { if (shots) await page.screenshot({ path: join(shots, `${n}.png`), ...(clip ? { clip } : {}) }); }, dlg = page.locator('dialog[open]'), btn = (name, root = page) => root.getByRole('button', { name, exact: true });

async function raeume() {
  const P = page.locator('[data-panel=story]'); await cmd('story.open regions'); await P.waitFor();
  const region = async (mold, name) => { await btn('Neues Gebiet', P).first().click(); await page.locator(`dialog[open] [data-temp=${mold}]`).click(); await wait(200); await dlg.locator('input[type=text]').fill(name); await btn('Anlegen', dlg).click(); await dlg.waitFor({ state: 'detached' }); await wait(300); }; await region('path', 'Nebelhain'); await btn('Fertig gezeichnet', P).click(); await wait(300); await region('rolled', 'Glutgrund');
  await cmd('window.open cutscene'); await cmd('cutscene.new'); await dlg.waitFor(); const tiles = () => page.evaluate(() => [...document.querySelectorAll('.sf-land')].map((x) => ({ cut: x.dataset.land, has: x.classList.contains('has'), url: x.style.backgroundImage }))), all = await tiles();
  ok('Räume beider Gebiete stehen zur Wahl', all.some((x) => x.cut.startsWith('x_nebelhain.')) && all.some((x) => x.cut.startsWith('x_glutgrund.')), all.map((x) => x.cut)); const end = Date.now() + 120_000; let l = all; while (Date.now() < end && !(l = await tiles()).every((x) => x.has)) await wait(500);
  ok('Jeder Raum bekommt ein Bild', l.every((x) => x.has), l.filter((x) => !x.has).map((x) => x.cut)); ok('Die Bilder zeigen Verschiedenes', new Set(l.map((x) => x.url)).size === l.length, [new Set(l.map((x) => x.url)).size, l.length]); await page.locator('.sf-places').evaluate((e) => { e.parentElement.scrollTop = 0; }); await wait(300); await shot('1-raeume');
  const map = dlg.locator('.sf-map input'); ok('Nur das gewürfelte Gebiet hat eine Karte zur Wahl', (await map.count()) === 1); const first = l.filter((x) => x.cut.startsWith('x_glutgrund')).map((x) => x.url); await map.fill('31'); await map.press('Tab'); await wait(300); const end2 = Date.now() + 120_000; while (Date.now() < end2 && !(l = await tiles()).every((x) => x.has)) await wait(500); const mine = l.filter((x) => x.cut.startsWith('x_glutgrund'));
  ok('Andere Zahl, andere Räume mit eigenen Bildern', mine.length > 1 && mine.every((x) => x.cut.endsWith('~31') && x.has && !first.includes(x.url)), mine.map((x) => [x.cut, x.has])); await shot('2-karte-31');
  await page.locator(`[data-place="${mine[1].cut}"]`).click(); await shot('2b-gewaehlt'); await btn('Film anlegen', dlg).click(); await dlg.waitFor({ state: 'detached', timeout: 60_000 }); const cut = await js((e) => Object.values(e.project.raw('cutscenes').films).at(-1).reel.cuts[0].cut); ok('Der Film spielt auf dieser Karte', cut === mine[1].cut, cut);
  ok('Der Film läuft dort', await until((_e, k) => { const p = k.part('cutscene'); return p.id && !p.busy && p.seen().length > 0; }, null, 90_000)); await js((_e, k) => k.part('cutscene').seek(2.5)); await wait(2500); await shot('3-film');
  await btn('Genau').first().click().catch(() => {}); await wait(500); await js((e) => { const r = Object.values(e.project.raw('cutscenes').films).at(-1).reel; return r.cuts[0].id; }); await shot('4-genau');
}
const PARTS = { raeume };
try { for (const p of parts) { console.log(`== ${p}`); await PARTS[p](); } const log = [...new Set(t.log)]; ok('Keine Fehler in der Konsole', !log.length, log.slice(0, 5).join('\n')); } catch (e) { ok('Lauf', false, String(e.stack ?? e)); await shot('fehler'); } finally { await t.b.close(); }
console.log(`${good} gut, ${failed} schlecht`); process.exit(failed ? 1 : 0);

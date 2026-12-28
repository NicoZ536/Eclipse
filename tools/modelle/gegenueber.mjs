/**
 * Bauplan (links) und Modell (rechts) nebeneinander: Zeichen im Gepäck, Figur aus der Spielkamera und schräg von vorn, dazu die Dreiecke der Spielansicht.
 *   node tools/modelle/gegenueber.mjs <ziel ohne Endung> [kennung …]     ohne Kennungen: alle Waffen und Nebenhände mit Modell
 * Je 12 Stücke ein Bild. Dreiecke des Modells aus der Datei. Paare zählen beide Hände.
 */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { ROOT } from './start.mjs';

const [target, ...only] = process.argv.slice(2), VIEWS = [[0.5, 0.96, 3.1, 1.15, 'near'], [0.7, 0.3, 3.1, 1.15, 'near']], CELL = 230, PER = 12;
const HERO = { sword_shield: 'guardian', hammer: 'guardian', greatsword: 'guardian', daggers: 'shade', shortsword: 'shade', shadowblades: 'shade', staff: 'arcanist', runefocus: 'arcanist', crystal: 'arcanist', soulstaff: 'soulcaller', totem: 'soulcaller', cursedbook: 'soulcaller' };
const OFF = [[/^o_(shield|banner|warhorn|relic)_|^u_(half_gate|living_bark|kings_promise)/, 'guardian', 'sword_shield'], [/^o_(poison|shroud|knives|tool|mask)_|^u_(smoke_mirror|venom_ledger)/, 'shade', 'daggers'], [/^o_(codex|wardstone|orb|device)_|^u_borrowed_hour/, 'arcanist', 'staff'], [/./, 'soulcaller', 'soulstaff']];
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: `node_modules/.vite-dev-${process.pid}`, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function open(plan) {
  const page = await browser.newPage({ viewport: { width: CELL * VIEWS.length, height: CELL * PER } }); page.on('pageerror', (e) => console.error(e.message.slice(0, 200)));
  if (plan) await page.addInitScript(() => { window.__imported = { items: new Proxy({}, { get: () => '', ownKeys: () => [] }) }; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/figures.html?worn=1`); await page.waitForFunction(() => window.__ready, null, { timeout: 200_000 }); return page;
}
const sides = await Promise.all([open(true), open(false)]);
const all = await sides[1].evaluate(async (only) => { const { importedName } = await import('/src/render/imported/table.ts'); return window.__bases.filter((b) => (only.length ? only.includes(b.id) : importedName('items', b.id)) && (b.slot === 'weapon' || b.slot === 'offhand')).map((b) => ({ id: b.id, name: b.name, weapon: b.weapon, slot: b.slot })); }, only);
const rows = all.map((b) => { const [, cls, weapon] = b.weapon ? [0, HERO[b.weapon], b.weapon] : OFF.find(([test]) => test.test(b.id)); return { ...b, cls, look: { weapon, armorTier: 2, weaponTier: 2, gear: { [b.slot]: b.id } } }; });
for (let at = 0; at < rows.length; at += PER) {
  const part = rows.slice(at, at + PER), shots = await Promise.all(sides.map(async (page, side) => {
    const art = await page.evaluate(async ([part, views, side, per]) => {
      const { wareArt } = await import('/src/ui/icons/ware.ts'), { allShapes } = await import('/src/ui/icons/outline.ts'); if (side) await allShapes(); /* ohne Umrisse zeichnet das Gepäck den Bauplan */
      window.__worn(Array.from({ length: per }, (_, i) => part[i % part.length]).map((r) => ({ cls: r.cls, look: r.look, clip: 'idle', t: 0.4 })), views);
      return part.map((r) => wareArt(r.id));
    }, [part, VIEWS, side, PER]);
    return { art, picture: (await page.screenshot()).toString('base64') };
  }));
  const tris = await sides[1].evaluate(async (ids) => {
    const { importedName } = await import('/src/render/imported/table.ts'), { loadModel } = await import('/src/render/imported/loader.ts'), { itemGeometry } = await import('/tools/modelle/vorbild.ts'), size = (g) => { const at = g.attributes.position, seen = g.index; return (g.userData.body ?? (seen ? seen.count : at.count)) / 3; };
    return Promise.all(ids.map(async (id) => {
      const pair = !!importedName('items', id + '#side'), look = window.__bases.find((b) => b.id === id).look(); let model = 0; for (const part of ['', '#side']) { const name = importedName('items', id + part); if (name) model += (await loadModel(name)).data.lists[1].length / 3; }
      return [size(itemGeometry(id)) + (look.side ? size(itemGeometry(id + '#side')) : pair ? size(itemGeometry(id)) : 0), model].map(Math.round);
    }));
  }, part.map((r) => r.id));
  const cell = (r, i) => `<div style="display:flex;align-items:center;gap:2px;background:#3a3346;color:#eee;font:12px sans-serif;position:relative">${[0, 1].map((s) => `<svg viewBox="0 0 96 96" width="150" height="150">${shots[s].art[i]}</svg><svg viewBox="0 0 96 96" width="44" height="44" style="margin-left:-30px;align-self:end">${shots[s].art[i]}</svg><div style="width:${CELL * VIEWS.length}px;height:${CELL}px;background:url(data:image/png;base64,${shots[s].picture}) 0 -${i * CELL}px"></div>`).join('')}<b style="position:absolute;left:4px;top:2px">${r.id} · ${r.name} · ${tris[i][0]} → ${tris[i][1]}</b></div>`;
  const sheet = await browser.newPage({ viewport: { width: 1270, height: 200 } }); await sheet.setContent(`<body style="margin:0;display:grid;gap:3px;background:#fff">${part.map(cell).join('')}`); writeFileSync(`${target}_${String(at / PER + 1).padStart(2, '0')}.png`, await sheet.screenshot({ fullPage: true })); await sheet.close();
  part.forEach((r, i) => console.log(`${r.id} | ${r.name} | ${tris[i][0]} | ${tris[i][1]}`));
}
await browser.close(); await server.close(); process.exit(0);

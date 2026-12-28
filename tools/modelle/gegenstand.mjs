/**
 * Handgriffe rund um Gegenstände aus dem Generator:
 *   node tools/modelle/gegenstand.mjs liste [art …]                Arten mit Anzahl bzw. Kennung und Name aller Stücke einer Art (offhand, staff, chest/heavy, ring …)
 *   … soll <kennung …>                                            Kasten im Bauplan: links, rechts, unten, oben (m); danach richten sich `height`, `drop`, `stretch`
 *   … mass <kennung …>                                            Kasten der fertigen Modelldatei
 *   … farben <glb> <kennung,kennung,-,…>                          Texturfarben je Stück eines Satzes, von links nach rechts; `-` = auslassen
 *   … zeichen <ziel.png> <kennung …>                              Zeichen im Gepäck, groß und in echter Größe (ohne Modelldatei: der Bauplan)
 *   … hand <ziel.png> <held;waffenart;stufe> <platz> <kennung …>  Helden nebeneinander mit je einem Stück am Platz (weapon, offhand, helm, chest …). Umgebung: ABFRAGE (figures.html), W, H
 *   … tabelle                                                     trägt alle Satzdateien in src/render/imported/table.ts ein; was keine Datei mehr hat, fällt heraus
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { ROOT, withTools } from './start.mjs';

const [task, ...args] = process.argv.slice(2), GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const short = (box) => box.map((v) => v.toFixed(2)).join(' ');
const bases = async (load) => (await load('../../src/data/items/index.ts')).ITEM_BASES;

async function list(load) {
  const by = new Map();
  for (const b of await bases(load)) { const kind = (b.weapon ?? b.offhand ?? b.slot) + (b.weight ? `/${b.weight}` : ''); by.set(kind, [...(by.get(kind) ?? []), b]); }
  if (!args.length) for (const [kind, all] of by) console.log(kind, all.length);
  for (const kind of args) for (const b of by.get(kind) ?? []) console.log(`${b.id} | ${b.name}`);
}

async function planned(load) {
  const all = await bases(load), { trace } = await load('../../src/ui/icons/trace.ts');
  for (const id of args) { const look = all.find((b) => b.id === id)?.look?.(); console.log(id, look ? short(trace({ main: look.main, tint: look.tint }, 0).box) : 'kein eigenes Aussehen'); }
}

async function measured(load) {
  const { decodeModel } = await load('../../src/render/imported/format.ts');
  for (const id of args) {
    const file = readFileSync(join(ROOT, 'src/render/imported/data', `${id.replace('#', '_')}.bin`)), at = decodeModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)).position;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < at.length; i++) { lo[i % 3] = Math.min(lo[i % 3], at[i]); hi[i % 3] = Math.max(hi[i % 3], at[i]); }
    console.log(id, 'x', short([lo[0], hi[0]]), 'y', short([lo[1], hi[1]]), 'z', short([lo[2], hi[2]]));
  }
}

async function colours(load) {
  const [glb, names] = args, ids = names.split(','), file = new Uint8Array(readFileSync(glb)), { convert } = await load('umwandler.ts');
  for (const [i, id] of ids.entries()) {
    if (id === '-') continue;
    try { console.log(id, (await convert(file, { kind: 'item', id, facing: '+x', piece: [i + 1, ids.length] })).report.texture.join(' ')); } catch (e) { console.log(id, e.message); }
  }
}

async function icons(load) {
  const [target, ...ids] = args; await bases(load);
  const { wareArt } = await load('../../src/ui/icons/ware.ts'); await (await load('../../src/ui/icons/outline.ts')).allShapes();
  const cell = (id) => { const art = wareArt(id); return `<div style="background:#3a3346;margin:6px;color:#eee;font:12px sans-serif"><svg viewBox="0 0 96 96" width="300" height="300">${art}</svg><svg viewBox="0 0 96 96" width="56" height="56">${art}</svg><br>${id}</div>`; };
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1120, height: 330 * Math.ceil(ids.length / 3) + 20 } });
  await page.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${ids.map(cell).join('')}`); writeFileSync(target, await page.screenshot()); await browser.close();
}

async function worn() {
  const [target, kit, slot, ...ids] = args, server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: `node_modules/.vite-dev-${process.pid}`, logLevel: 'error' }); await server.listen();
  const browser = await chromium.launch({ args: GL });
  try {
    const page = await browser.newPage({ viewport: { width: +(process.env.W ?? 1900), height: +(process.env.H ?? 620) } }); page.on('pageerror', (e) => console.log(e.message.slice(0, 200)));
    const kits = ids.map((id) => `${kit};${slot}:${id}`).join('|');
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/figures.html?kits=${encodeURIComponent(kits)}&${process.env.ABFRAGE ?? 'clip=idle&yaw=0.2&gap=1.5'}`);
    await page.waitForFunction(() => window.__ready, null, { timeout: 200_000 }); writeFileSync(target, await page.screenshot());
  } finally { await browser.close(); await server.close(); }
}

/** Waffenarten, die in beiden Händen dasselbe Stück führen; dazu Einzelstücke dieser Arten */
const PAIRED = /^w_(daggers|shadowblades)_/, PAIRED_SINGLES = new Set(['u_needle_thread', 'u_shuttle', 'u_second_moon']);
function register() {
  const path = join(ROOT, 'src/render/imported/table.ts'), text = readFileSync(path, 'utf8'), block = /(const FAMILIES[^{]*\{\n)([\s\S]*?)(\n\};)/, files = new Map(), folder = join(ROOT, 'tools/modelle/saetze'), there = (id) => existsSync(join(ROOT, 'src/render/imported/data', `${id.replace('#', '_')}.bin`));
  for (const [, family, names] of text.match(block)[2].matchAll(/^ {2}(\w+): '([^']*)',$/gm)) for (const word of names.split(' ')) {
    const name = family + word.replace(/=$/, ''); if (!there(name)) continue; files.set(name, name.replace('#', '_')); if (word.endsWith('=')) files.set(`${name}#side`, name);
  }
  for (const set of readdirSync(folder)) for (const { id } of JSON.parse(readFileSync(join(folder, set), 'utf8')).pieces) {
    if (!there(id)) continue;
    files.set(id, id.replace('#', '_')); if ((PAIRED.test(id) || PAIRED_SINGLES.has(id)) && !files.has(`${id}#side`)) files.set(`${id}#side`, id);
  }
  const families = new Map();
  for (const id of [...files.keys()].sort()) {
    if (id.endsWith('#side') && files.get(id) === id.slice(0, -5)) continue;
    const family = id.match(/^(w_sword_shield_|[woa]_[a-z]+_|u_|[a-z]+_)/)[0]; families.set(family, [...(families.get(family) ?? []), id.slice(family.length) + (files.get(`${id}#side`) === id ? '=' : '')]);
  }
  writeFileSync(path, text.replace(block, (_, head, __, foot) => `${head}${[...families].sort(([a], [b]) => (a < b ? -1 : 1)).map(([family, names]) => `  ${family}: '${names.join(' ')}',`).join('\n')}${foot}`));
  console.log(`${files.size} Einträge`);
}

const TASKS = { liste: list, soll: planned, mass: measured, farben: colours, zeichen: icons };
if (task === 'hand') await worn(); else if (task === 'tabelle') register(); else if (TASKS[task]) await withTools(TASKS[task]); else { console.error('Aufgaben: liste, soll, mass, farben, zeichen, hand, tabelle (Beschreibung im Kopf der Datei)'); process.exit(1); }
process.exit(0);

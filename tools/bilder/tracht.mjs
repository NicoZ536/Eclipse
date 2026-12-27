/**
 * Trachtenbogen: Wie sitzt die Ausrüstung? Je Zeile eine Tracht, je Spalte eine Ansicht (vorn, schräg, seitlich, hinten, Spielkamera im Spielnetz).
 *   node tools/bilder/tracht.mjs <ordner> [--held guardian,shade] [--ab 0] [--anzahl 12] [--zeilen 3] [--platz legs,boots] [--clip run] [--zeit 0.4] [--stufe 0..5] [--waffe …] [--stueck a_helm_bark,…] [--nah kopf|rumpf|beine]
 * Tracht n trägt an jedem Platz das n-te Stück; über alle Nummern kommt also jedes Stück mit eigener Gestalt an jedem Helden vor, der es tragen kann. Ohne `--stufe` wechselt die Rüstungsstufe reihum.
 * Läuft schon ein Entwicklungsserver, nennt FIG_URL seine Adresse.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const args = process.argv.slice(2), option = (name, standard) => { const i = args.indexOf(`--${name}`); return i < 0 ? standard : args.splice(i, 2)[1]; };
const heroes = option('held', 'guardian,shade,arcanist,soulcaller').split(','), from = +option('ab', '0'), amount = +option('anzahl', '0'), rowsPerPage = +option('zeilen', '3');
const slots = option('platz', 'helm,chest,gloves,legs,boots,weapon,offhand').split(','), clip = option('clip', 'idle'), time = +option('zeit', '0.5'), tier = option('stufe', ''), weapon = option('waffe', ''), only = option('stueck', '').split(',').filter(Boolean), near = option('nah', '');
const [folder] = args;
if (!folder) { console.error('Aufruf: node tools/bilder/tracht.mjs <ordner> [--held …] [--ab n] [--anzahl n] …'); process.exit(1); }

const [size, mid] = { kopf: [0.95, 1.72], rumpf: [1.15, 1.3], beine: [1.25, 0.55] }[near] ?? [2.5, 1.08];
/** Drehung, Höhe der Kamera, Ausschnitt, Mitte, Netzstufe */
const VIEWS = [[0.05, 0.12, size, mid, 'solid'], [0.75, 0.2, size, mid, 'solid'], [Math.PI / 2, 0.1, size, mid, 'solid'], [Math.PI - 0.5, 0.15, size, mid, 'solid'], [0.7, 0.96, size * 1.05, mid, 'near']];
const CELL = 400;
const WEAPONS = { guardian: ['sword_shield', 'hammer', 'greatsword'], shade: ['daggers', 'shortsword', 'shadowblades'], arcanist: ['staff', 'runefocus', 'crystal'], soulcaller: ['soulstaff', 'totem', 'cursedbook'] };

const root = fileURLToPath(new URL('../..', import.meta.url)), out = resolve(folder);
mkdirSync(out, { recursive: true });
let url = process.env.FIG_URL, server = null;
if (!url) { server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen(); url = `http://127.0.0.1:${server.httpServer.address().port}`; }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: CELL * VIEWS.length, height: CELL * rowsPerPage } });
let bad = 0;
page.on('pageerror', (e) => { bad++; console.error(e.stack ?? e.message); });
page.on('console', (m) => { if (/Modelldatei|Error/.test(m.text())) { bad++; console.error(m.text().slice(0, 400)); } });
await page.goto(`${url}/figures.html?worn=1&dpr=1&soft=1`);
await page.waitForFunction(() => window.__ready, null, { timeout: 240_000 });
await page.evaluate(() => { for (const n of ['bar', 'info']) document.getElementById(n)?.style.setProperty('display', 'none'); });
const bases = (await page.evaluate(() => window.__bases.map(({ id, slot, classId, weapon, look }) => ({ id, slot, classId, weapon, own: !!look })))).filter((b) => b.own);

for (const hero of heroes) {
  const lists = Object.fromEntries(['helm', 'chest', 'gloves', 'legs', 'boots', 'offhand', 'weapon'].map((slot) => [slot, bases.filter((b) => b.slot === slot && (!b.classId || b.classId === hero) && (!only.length || only.includes(b.id)))]));
  const count = Math.max(...slots.map((s) => lists[s].length)), end = amount ? Math.min(count, from + amount) : count, rows = [];
  for (let i = from; i < end; i++) {
    const kind = weapon || WEAPONS[hero][i % 3], gear = {};
    for (const slot of slots) { const list = slot === 'weapon' ? lists.weapon.filter((b) => b.weapon === kind) : lists[slot]; if (list.length) gear[slot] = list[(slot === 'weapon' ? Math.floor(i / 3) : i) % list.length].id; }
    const t = tier === '' ? i % 6 : +tier;
    rows.push({ cls: hero, look: { weapon: kind, armorTier: t, weaponTier: t, gear }, clip, t: time, name: `${i} · Stufe ${t} · ${Object.values(gear).join(' ')}` });
  }
  for (let i = 0; i < rows.length; i += rowsPerPage) {
    const part = rows.slice(i, i + rowsPerPage);
    await page.setViewportSize({ width: CELL * VIEWS.length, height: CELL * part.length });
    await page.evaluate(([list, views]) => { dispatchEvent(new Event('resize')); window.__worn(list, views); document.querySelectorAll('.name').forEach((e) => e.remove()); list.forEach((row, r) => { const e = document.createElement('b'); e.className = 'name'; e.textContent = row.name; e.style.cssText = `position:fixed;left:6px;top:${r * (innerHeight / list.length) + 3}px;color:#300;font:12px sans-serif`; document.body.append(e); }); }, [part, VIEWS]);
    const file = join(out, `${hero}_${String(from + i).padStart(2, '0')}${near ? `_${near}` : ''}${clip === 'idle' ? '' : `_${clip}`}.png`);
    writeFileSync(file, await page.screenshot({ timeout: 120_000 })); console.log(file);
  }
}
await browser.close(); await server?.close(); process.exit(bad ? 1 : 0);

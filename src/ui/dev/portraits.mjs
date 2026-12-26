/**
 * Zeichnet die Bildnisse der Stationen neu: Hüter, Begleiter, Klassen und jeden Gegner aus den Registern, freigestellt aus den Figuren des Spiels.
 *   node src/ui/dev/portraits.mjs [auswahl]      auswahl: Kennungen mit Komma (npc_corvin,lost), ohne Angabe alle
 * Nach neuen oder geänderten Figuren einmal laufen lassen. Fehlt ein Bild, zeigt das Archiv ein gestochenes Zeichen der Art.
 */
import { chromium } from '../../../e2e/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle'; // im Spiel noch abgeschaltet (data/stages)

const DIR = 'src/ui/panels/stations/portraits', want = process.argv[2]?.split(','); mkdirSync(DIR, { recursive: true });
const KEEPERS = { npc_ysolde: { yaw: 0.35 }, npc_maera: { yaw: 0.3 }, npc_corvin: { yaw: 0.35 }, npc_talla: { yaw: 0.35 }, npc_brannoc: { yaw: 0.35 }, npc_veyra: { yaw: 0.3 }, npc_swantje: { yaw: 0.35 }, npc_onno: { yaw: 0.35 }, ...Object.fromEntries(['lodge', 'mill', 'archive', 'belfry', 'bath', 'boathouse', 'chainforge', 'kiln'].map((d) => [`npc_guest_${d}`, { yaw: { /* sonst Dampf vor dem Gesicht */ bath: -0.5, /* sonst das Kettenglied */ chainforge: 0 }[d] ?? 0.35 }])) };
/** Wer sich hinter etwas verbirgt, wendet sich ab */ const TURN = { shutter_guard: 1.2 };
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage(); let bad = 0; page.on('pageerror', (e) => { bad++; console.error(e.message); });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/src/ui/dev/portraits/blank.html`);
const { enemies, mates, heroes } = await page.evaluate(async () => (await import('/src/ui/dev/portraits/page.ts')).lists());
const shots = [...Object.entries(KEEPERS).map(([id, o]) => ({ id, part: 0.56, h: 620, line: 1.5, ...o })), ...[...mates, ...heroes].map((id) => ({ id, yaw: 0.3, part: 1, h: 560, line: 1.3 })), ...enemies.map(({ id, boss }) => ({ id, yaw: TURN[id] ?? 0.5, part: 1, h: boss ? 440 : 340, line: 1.15 }))].filter((s) => !want || want.includes(s.id));
for (const s of shots) { const src = await page.evaluate(async (o) => (await import('/src/ui/dev/portraits/page.ts')).portrait(o), s), data = Buffer.from(src.slice(src.indexOf(',') + 1), 'base64'); writeFileSync(`${DIR}/${s.id}.webp`, data); console.log(s.id, `${(data.length / 1024).toFixed(0)} kB`); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);

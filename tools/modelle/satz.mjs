/**
 * Übernimmt einen Satz: eine GLB mit mehreren Gegenständen nebeneinander. Schreibt je Stück die Angaben nach tools/modelle/angaben und wandelt es um.
 *   node tools/modelle/satz.mjs tools/modelle/saetze/<satz>.json <ordner mit den GLB-Dateien> [kennung …]
 * Der Satz nennt `source`, `facing` und `pieces` von links nach rechts. Je Stück:
 *   `id`      Kennung wie in table.ts, "-" = auslassen
 *   `turn`    Drehung in der Bildebene in Grad, 180 = steht auf dem Kopf
 *   `tones`   Stoff → Texturfarben, wo die Automatik danebenliegt; `"#rrggbb"` als Stoff malt die Farben genau so
 *   alles andere (`triangles`, `areas`, `drop`, `height`, `rotate` …) geht unverändert in die Angaben
 * Was nicht zugeordnet ist, verteilt `sorted`: Stahl, Beschlag und Leuchtendes folgen der Farbtafel des Stücks (und damit der Seltenheit), alles Übrige behält die Farbe der Vorlage.
 * Danach: Kennungen in src/render/imported/table.ts eintragen, `node tools/modelle/umrisse.mjs` aufrufen, Bilder ansehen.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, withTools } from './start.mjs';

const [path, folder, ...only] = process.argv.slice(2);
if (!path || !folder) { console.error('Aufruf: node tools/modelle/satz.mjs <satz.json> <ordner mit GLB> [kennung …]'); process.exit(1); }
const set = JSON.parse(readFileSync(path, 'utf8')), glb = new Uint8Array(readFileSync(join(folder, `${set.source}.glb`)));

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
function hsl(hex) {
  const [r, g, b] = rgb(hex), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
  const h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l };
}
/** Stoff einer Texturfarbe oder der Name ihrer Farbfamilie */
function kindOf(hex) {
  const { h, s, l } = hsl(hex);
  if (s < 0.2 || (l < 0.2 && s < 0.4)) return l > 0.36 ? 'steel' : 'dark';
  if (h >= 28 && h < 58 && s > 0.45 && l > 0.3) return 'trim';
  if (h >= 40 && h < 75 && l > 0.68) return 'cream';
  if (h < 45 || h >= 345) return l < 0.42 ? 'leather' : 'tan';
  return `hue${Math.floor(h / 40)}${l < 0.3 ? 'deep' : ''}`;
}
const average = (list) => '#' + [0, 1, 2].map((k) => Math.round((list.reduce((sum, c) => sum + rgb(c)[k], 0) / list.length) * 255).toString(16).padStart(2, '0')).join('');
/** Bereiche für alle Texturfarben: erst die Vorgaben, der Rest nach Farbfamilien */
function sorted(texture, tones = {}) {
  const families = new Map(), given = new Set();
  for (const [kind, list] of Object.entries(tones)) for (const c of list.split(' ')) { given.add(c); families.set(kind, [...(families.get(kind) ?? []), c]); }
  for (const c of texture) if (!given.has(c)) { const kind = kindOf(c); families.set(kind, [...(families.get(kind) ?? []), c]); }
  return [...families].flatMap(([kind, list]) => {
    const look = ['steel', 'dark', 'trim', 'grip', 'wood', 'bone', 'cloth', 'stone', 'glow', 'edge'].includes(kind) ? { tone: kind } : { paint: kind.startsWith('#') ? kind : average(list) };
    return list.map((color) => ({ color, within: 0.09, ...look, tones: 1 }));
  });
}
const text = (o) => `{\n${Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${k === 'areas' ? `[\n${v.map((a) => `    ${JSON.stringify(a)}`).join(',\n')}\n  ]` : JSON.stringify(v)}`).join(',\n')}\n}\n`;

const previous = new Proxy({}, { get: () => '' }); globalThis.__imported = { figures: previous, items: previous, props: previous };
let bad = 0;
await withTools(async (load) => {
  const { convert } = await load('umwandler.ts');
  for (const [i, piece] of set.pieces.entries()) {
    const { id, turn, tones, areas = [], ...rest } = piece; if (id === '-' || (only.length && !only.includes(id))) continue;
    const [rx, ry, rz] = rest.rotate ?? [0, 0, 0], settings = { kind: 'item', id, facing: set.facing ?? '+z', piece: [i + 1, set.pieces.length], ...(turn || rest.rotate ? { rotate: [rx, ry, rz + (turn ?? 0)] } : {}), crease: 28, specks: 1.5, triangles: [1800, 900, 400], ...set.all, ...rest };
    if (turn || rest.rotate) settings.rotate = [rx, ry, rz + (turn ?? 0)];
    try {
      const { report: { texture } } = await convert(glb, settings); settings.areas = [...areas, ...sorted(texture, tones)];
      const { file, report } = await convert(glb, settings), name = id.replace('#', '_');
      writeFileSync(join(ROOT, 'tools/modelle/angaben', `${name}.json`), text(settings)); writeFileSync(join(ROOT, 'src/render/imported/data', `${name}.bin`), file);
      console.log(`${id}: ${report.triangles.join('/')} Dreiecke, ${(file.length / 1000).toFixed(1)} kB`);
      const kinds = {}; for (const a of settings.areas) if (a.color) (kinds[a.tone ?? a.paint] ??= []).push(a.color); for (const [k, l] of Object.entries(kinds)) console.log(`  ${k}: ${l.join(' ')}`);
    } catch (e) { bad++; console.error(`${id}: ${e.message}`); }
  }
});
process.exit(bad ? 1 : 0);

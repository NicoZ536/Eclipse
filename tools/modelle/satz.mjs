/**
 * Übernimmt einen Satz: eine GLB mit mehreren Gegenständen nebeneinander. Schreibt je Stück die Angaben nach tools/modelle/angaben und wandelt es um.
 *   node tools/modelle/satz.mjs tools/modelle/saetze/<satz>.json <ordner mit den GLB-Dateien> [kennung …]
 * Der Satz nennt `source`, `facing` und `pieces` von links nach rechts; `near` (0,1 bis 0,2) ordnet Texturfarben ohne Vorgabe der ähnlichsten in `tones` zu, denn nach jeder Änderung der Größe fallen sie etwas anders aus. Je Stück:
 *   `id`      Kennung wie in table.ts, "-" = auslassen
 *   `turn`    Drehung in der Bildebene in Grad, 180 = steht auf dem Kopf
 *   `tones`   Stoff → Texturfarben, wo die Automatik danebenliegt; `"#rrggbb"` als Stoff malt die Farben genau so (fertige Bildfarbe, ohne Aufhellen), `"#rrggbb·metal"` mit Metalloberfläche
 *   `base`    Requisiten: Stoff, aus dem das Stück im Wesentlichen besteht; er nimmt alles Graue, Braune und Helle
 *   `crop`    Kasten der GLB (Anteile 0 bis 1 je Achse) statt der Stelle in der Reihe, für Sätze in zwei Reihen
 *   `reach`   Requisiten: bis zu diesem Farbabstand gehört eine nicht genannte Farbe zur nächsten in `tones` (Standard 0,035)
 *   `sway`    Windbewegung der Stoffe Laub und Tuch (Requisiten)
 *   `near`    wie `nearest` (siehe unten), nur für dieses Stück; eine Zahl statt true = höchstens dieser Farbabstand
 *   `build`   setzt das Stück aus mehreren Teilen zusammen (siehe `Block` in angaben.ts); es zählt dann nicht als Platz in der Reihe
 *   alles andere (`triangles`, `areas`, `drop`, `height`, `rotate` …) geht unverändert in die Angaben
 * Steht im Satz `"nearest": true`, folgen alle übrigen Texturfarben dem Stoff der ähnlichsten genannten Farbe: `tones` darf dann knapp sein und hält, auch wenn sich die Farbliste nach einem Zuschnitt verschiebt.
 * Was nicht zugeordnet ist, verteilt `sorted`: Stahl, Beschlag und Leuchtendes folgen der Farbtafel des Stücks (und damit der Seltenheit), alles Übrige behält die Farbe der Vorlage.
 * Requisiten: `"kind": "prop"` im Satz, Kennungen wie `crate/0`. Stoffe sind dann die des Gebiets (stone, rock, wood, bark, metal, cloth, clothB, leafA, leafB, moss, bone, glow, warm); Graues gilt ohne Vorgabe als stone, Braunes als wood, Grünes als moss, an Stücken mit `sway` als Laub.
 * Danach: Kennungen in src/render/imported/table.ts eintragen, `node tools/modelle/umrisse.mjs` aufrufen, Bilder ansehen.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, withTools } from './start.mjs';

const [path, folder, ...only] = process.argv.slice(2);
if (!path || !folder) { console.error('Aufruf: node tools/modelle/satz.mjs <satz.json> <ordner mit GLB> [kennung …]'); process.exit(1); }
const set = JSON.parse(readFileSync(path, 'utf8')), load = (name) => new Uint8Array(readFileSync(join(folder, `${name}.glb`))), glb = load(set.source);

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
/** Höchstens so satt, wie das Spiel malt: Tripos Türkis, Violett und Orange stächen sonst heraus */
const CALM = 0.4, COOL = 0.27;
function calmed(hex) {
  const { h, s, l } = hsl(hex), most = h > 150 && h < 320 ? COOL : CALM; if (s <= most) return hex;
  const a = most * Math.min(l, 1 - l), part = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return '#' + [0, 8, 4].map((n) => Math.round(part(n) * 255).toString(16).padStart(2, '0')).join('');
}
/** Stoffe der Farbtafel (`Tone`) */
const prop = set.kind === 'prop', STUFF = prop ? ['stone', 'rock', 'wood', 'bark', 'metal', 'cloth', 'clothB', 'leafA', 'leafB', 'moss', 'bone', 'glow', 'warm'] : ['steel', 'dark', 'trim', 'grip', 'wood', 'bone', 'cloth', 'stone', 'glow', 'edge'];
/** Stoff des Gebiets, den eine Farbfamilie ohne Vorgabe bekommt */
const USUAL = { steel: 'stone', dark: 'stone', leather: 'wood', tan: 'wood', cream: 'bone' }, SWAYS = ['leafA', 'leafB', 'cloth', 'clothB'];
function propStuff(hex, base, sway) {
  const { h, s, l } = hsl(hex);
  if (h >= 52 && h < 170 && s > 0.25) return sway ? (l < 0.25 ? 'leafA' : 'leafB') : 'moss';
  if (h >= 170 && h < 345 && s > 0.25) return undefined;
  return base ?? USUAL[kindOf(hex)] ?? 'wood';
}
/** Bereiche für alle Texturfarben: erst die Vorgaben, der Rest nach Farbfamilien */
function sorted(texture, tones = {}, { sway = 0, base, nearest = false, reach = 0.035 } = {}) {
  const families = new Map(), given = new Set();
  for (const [kind, list] of Object.entries(tones)) for (const c of list.split(' ')) { given.add(c); families.set(kind, [...(families.get(kind) ?? []), c]); }
  // Ändern sich Maße oder Ausschnitt, verschieben sich die Texturfarben um ein, zwei Stufen: Die Vorgabe gilt weiter für die nächstliegende
  const named = [...given], close = (a, b) => Math.max(...rgb(a).map((v, k) => Math.abs(v - rgb(b)[k])));
  const dist = (a, b) => rgb(a).reduce((sum, v, k) => sum + (v - rgb(b)[k]) ** 2, 0);
  if (nearest && named.length) for (const c of texture) { if (given.has(c)) continue; const n = named.reduce((a, b) => (dist(b, c) < dist(a, c) ? b : a)); if (nearest !== true && Math.sqrt(dist(n, c)) >= nearest) continue; for (const list of families.values()) if (list.includes(n)) { list.push(c); break; } given.add(c); }
  if (prop) for (const c of texture) { if (given.has(c) || !named.length) continue; const n = named.reduce((a, b) => (close(c, b) < close(c, a) ? b : a)); if (close(c, n) > reach) continue; for (const list of families.values()) if (list.includes(n)) list.push(c); given.add(c); }
  const known = (c) => given.has(c) || (!prop && named.some((g) => close(c, g) < 0.02));
  for (const c of texture) if (!known(c)) { const kind = (prop && propStuff(c, base, sway)) || kindOf(c); families.set(kind, [...(families.get(kind) ?? []), c]); }
  // Ein Wappen im selben Holz wie sein Schild hebt sich nur durch die Helligkeit ab: Klafft dort eine Lücke, werden es zwei Farben
  for (const [kind, list] of [...families]) {
    if (list.length < 2 || kind.startsWith('#') || STUFF.includes(kind)) continue;
    const by = [...list].sort((a, b) => hsl(a).l - hsl(b).l), gaps = by.slice(1).map((c, i) => hsl(c).l - hsl(by[i]).l), wide = Math.max(...gaps), at = gaps.indexOf(wide) + 1;
    if (wide > 0.07) { families.set(kind, by.slice(at)); families.set(`${kind}low`, by.slice(0, at)); }
  }
  return [...families].flatMap(([kind, list]) => {
    const look = STUFF.includes(kind) ? (prop ? { stuff: kind, ...(sway && SWAYS.includes(kind) ? { sway } : {}) } : { tone: kind }) : { paint: kind.startsWith('#') ? kind.slice(0, 7) : calmed(average(list)), ...(/^#.{6} metal$/.test(kind.replace('·', ' ')) ? { surf: 'metal' } : {}) };
    return list.map((color) => ({ color, within: 0.09, ...look, tones: prop ? 2 : 1 }));
  });
}
const text = (o) => `{\n${Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${k === 'areas' ? `[\n${v.map((a) => `    ${JSON.stringify(a)}`).join(',\n')}\n  ]` : JSON.stringify(v)}`).join(',\n')}\n}\n`;

const previous = new Proxy({}, { get: () => '' }); globalThis.__imported = { figures: previous, items: previous, props: previous };
const others = Object.fromEntries([...new Set(set.pieces.flatMap((p) => (p.build ?? []).flatMap((b) => b.from ?? [])))].map((name) => [name, load(name)]));
const row = set.pieces.filter((p) => !p.build); let bad = 0;
await withTools(async (load) => {
  const { convert } = await load('umwandler.ts');
  for (const piece of set.pieces) {
    const { id, turn, tones, sway, base, reach, near = set.near ?? set.nearest, areas = [], ...rest } = piece; if (id === '-' || (only.length && !only.includes(id))) continue;
    const [rx, ry, rz] = rest.rotate ?? [0, 0, 0], settings = { kind: prop ? 'prop' : 'item', id, facing: set.facing ?? '+z', ...(rest.build || piece.crop || row.length === 1 ? {} : { piece: [row.indexOf(piece) + 1, row.length] }), ...(turn || rest.rotate ? { rotate: [rx, ry, rz + (turn ?? 0)] } : {}), ...(prop || set.loose || id.endsWith('#side') ? {} : { hold: true }), crease: 28, specks: 1.5, triangles: prop ? [2000, 950, 400] : [1800, 900, 400], ...set.all, ...rest };
    if (turn || rest.rotate) settings.rotate = [rx, ry, rz + (turn ?? 0)];
    try {
      const { report: { texture } } = await convert(glb, settings, others); settings.areas = [...areas, ...sorted(texture, tones, { sway, base, nearest: near, reach })];
      const { file, report } = await convert(glb, settings, others), name = id.replace(/[#/]/g, '_');
      writeFileSync(join(ROOT, 'tools/modelle/angaben', `${name}.json`), text(settings)); writeFileSync(join(ROOT, 'src/render/imported/data', `${name}.bin`), file);
      console.log(`${id}: ${report.triangles.join('/')} Dreiecke, ${(file.length / 1000).toFixed(1)} kB`);
      const kinds = {}; for (const a of settings.areas) if (a.color) (kinds[a.tone ?? a.stuff ?? a.paint] ??= []).push(a.color); for (const [k, l] of Object.entries(kinds)) console.log(`  ${k}: ${l.join(' ')}`);
    } catch (e) { bad++; console.error(`${id}: ${e.message}`); }
  }
});
process.exit(bad ? 1 : 0);

/** Lange Wörter brechen nur an der Wortfuge: jeder Name, den das Spiel zeigen kann, geht durch `fold` (docs/befunde/texte-u1.md). */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { ITEM_BASES } from '../src/data/items';
import { AFFIXES } from '../src/data/affixes';
import { RESOURCE_NAME } from '../src/contracts/ids';
import * as format from '../src/ui/core/format';
import { ATTRIBUTE_NAME } from '../src/contracts/meta';
import { fold } from '../src/ui/core/fold';
import { inflect, itemName } from '../src/data/items/names';
import { Rng } from '../src/core/rng';
import * as registry from '../src/sim/registry';
import { classWord } from '../src/ui/screens/classword';

const shown = (s: string) => fold(s).replaceAll('\u00ad', '|'), plain = (s: string) => s.replaceAll('\u00ad', '');
/** Felder, unter denen Inhalte ihre Namen führen; neue Dateien in src/data kommen von selbst dazu */
const NAMED = new Set(['name', 'names', 'title', 'subtitle', 'item', 'label', 'role', 'who', 'chief', 'region', 'suffix', 'reward', 'word']);
const names = (() => {
  const out = new Set<string>(), seen = new Set<unknown>(), texts = (v: unknown) => { for (const s of Object.values(v as object)) if (typeof s === 'string') out.add(s); };
  const walk = (v: unknown, key: string) => {
    if (typeof v === 'string') { if (NAMED.has(key)) out.add(v); return; }
    if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || v instanceof Set || seen.has(v)) return; seen.add(v);
    if (v instanceof Map) { for (const x of v.values()) walk(x, key); return; }
    for (const [k, x] of Object.entries(v)) walk(x, Array.isArray(v) ? key : k);
  };
  const data = import.meta.glob(['../src/data/**/*.ts', '!../src/data/{outlines,colliders,patchnotes,patchnotesOlder}.ts'], { eager: true }); for (const m of Object.values(data)) for (const [k, v] of Object.entries(m as object)) walk(v, k);
  for (const r of Object.values(registry)) if (r instanceof registry.Registry) walk(r.all(), 'registry');
  for (const t of [RESOURCE_NAME, ATTRIBUTE_NAME, format.SLOT_NAME, format.WEAPON_NAME, format.DIFFICULTY_NAME]) texts(t); for (const a of AFFIXES) out.add(format.statName(a.stat));
  /* Erwürfelte Namen: jedes Beiwort in jeder Beugung, alle epischen Eigennamen */
  for (const a of AFFIXES) for (const g of ['m', 'f', 'n', 'p'] as const) out.add(inflect(a.adj, g));
  const rng = new Rng(7); for (let i = 0; i < 6000; i++) out.add(itemName(rng, ITEM_BASES[i % ITEM_BASES.length]!, i % 3 ? 'epic' : 'common', [AFFIXES[0]!.stat]));
  return [...out];
})();
const words = [...new Set(names.flatMap((s) => s.match(/\p{L}+/gu) ?? []))];

describe('Wortfugen', () => {
  it('erfasst die Namen aller Arten', () => {
    expect(names.length).toBeGreaterThan(2400); expect(new Set(names.filter((n) => /^(Aschen|Mond|Nacht|Grab|Sturm|Dornen|Nebel|Eis|Blut|Raben|Schatten|Glut|Seelen|Wolfs|Stern|Klage)(schwur|wacht|zorn|lied|bann|hunger|ruf|trost|erbe|schrei|gelübde|fall|traum|mal|pakt|wende)$/.test(n))).size, '16 × 16 epische Namen').toBe(256);
    for (const n of ['Söldnerhelm', 'Nesrin, die Lichtwärterin', 'Verfluchter Ritter', 'Kerzenlöscher', 'Wüstengänger', 'Nebelbernstein', 'Karawanensäbel', 'Händlerkaftan', 'Sturmmöwe', 'Geschicklichkeit', 'Zweihandhammer']) expect(names.some((x) => x.includes(n)), n).toBe(true);
  });
  it('kein Name behält ein Stück von mehr als elf Buchstaben; fehlt eine Fuge, gehört der hintere Wortteil in die Liste von fold.ts', () => { expect(words.map(shown).filter((w) => w.split('|').some((p) => p.length > 11))).toEqual([]); });
  it('kein Stück ist kürzer als zwei Buchstaben oder ohne Selbstlaut', () => { expect(words.map(shown).filter((w) => w.includes('|') && w.split('|').some((p) => p.length < 2 || !/[aeiouyäöü]/i.test(p)))).toEqual([]); });
  it('trennt an der Fuge, nicht irgendwo', () => {
    for (const w of 'Händler|kaftan Söldner|helm Licht|wärterin Ver|fluchter Kerzen|löscher Wüsten|gänger Heraus|forderung Nebel|bernstein Karawanen|säbel Sturm|möwe Schatten|klingen Schatten|sturm Nebel|schritt Doppel|schritt Glut|rufer Nacht|wächter|laterne Beschwörungs|fokus Geschick|lichkeit Seelen|rufer Fallen|steller Runen|fokus Glocken|turm Austern|messer Mauer|brocken Salz|hering'.split(' ')) expect(shown(w.replaceAll('|', '')).replace(/^Be\|sch/, 'Besch')).toBe(w);
    expect(shown('Ring der Glut, Helm')).toBe('Ring der Glut, Helm'); expect(shown('Söldnerhelm des Bären +3')).toBe('Söldner|helm des Bären +3'); expect(classWord('shade')).toBe('Schatten\u00adläufer');
  });
  it('ändert nur Trennstellen, und zweimal ist wie einmal', () => { for (const n of names) { expect(plain(fold(n))).toBe(n); expect(fold(fold(n))).toBe(fold(n)); } });
});

describe('Trennstriche bleiben in der Anzeige', () => {
  const files = (dir: string, end: string): string[] => readdirSync(new URL(dir, import.meta.url), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith(end)).map((f) => dir + f), read = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
  it('kein Stil überlässt das Trennen dem Wörterbuch des Browsers', () => { for (const f of files('../src/ui/', '.css')) expect(/hyphens:\s*auto/.test(read(f)), f).toBe(false); });
  it('Inhalte, Spielstand, Netz und Simulation enthalten keine, und nur die Oberfläche setzt welche', () => {
    for (const dir of ['../src/data/', '../src/meta/', '../src/net/', '../src/sim/', '../src/app/', '../src/contracts/']) for (const f of files(dir, '.ts')) { const s = read(f); expect(/\u00ad|\\u00ad|&shy;|core\/fold/i.test(s), f).toBe(false); }
    for (const f of files('../src/ui/', '.ts')) if (!f.endsWith('core/fold.ts')) expect(/\u00ad|\\u00ad|&shy;/i.test(read(f)), f).toBe(false);
  });
  it('kein Vorlesetext, keine Kennung und kein Feldwert geht durch fold', () => { for (const f of files('../src/ui/', '.ts')) expect(read(f).match(/(?:'?(?:aria-[a-z]+|data-[a-z]+|value|placeholder|id)'?|h\('[^']*', \{[^}]*title): *(?:`[^`]*\$\{)?(?:fold|classWord)\([^\n]{0,40}/g) ?? [], f).toEqual([]); });
});

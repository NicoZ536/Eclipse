/** Requisiten aus Modelldateien (render/imported). Läuft nur auf dem Hauptfaden: Der Helfer baut weiter die bisherigen Modelle, sie springen ein, wenn eine Datei fehlt. */
import { hashString } from '../../core/rng';
import type { Theme } from '../environment/theme';
import type { Steps } from '../figures/core/tables';
import { awaitImported, importedFile, importedName, type ImportedModel } from '../imported';
import { keepParts, keptOf } from '../imported/keep';
import { noise3 } from '../core/noise';
import { Geo, SURF, washColor } from '../geo/Geo';
import { importedIds } from '../imported/table';
import { proven } from '../imported/proven';
import { blends, findDef, importedProps, propCache } from './index';
import { SNOW, soften } from './frost';
import { Kit } from './kit';
import { relight } from './stonework';

const nameOf = (kind: string, own: number, theme: string) => { const variant = blends[kind]?.as?.(own) ?? own; return importedName('props', `${theme}/${kind}/${variant}`, `${theme}/${kind}`, `${kind}/${variant}`, kind); };
/** nicht lesbare Dateien: Das bisherige Modell bleibt */
const broken = new Set<string>();

/** Der Generator setzt seine Modelle mittig in die Maße des Bauplans. Ragt dort etwas nur nach einer Seite (Grabhügel, abgebrochene Trommeln), stünde die Hauptsache neben ihrem Körper: so weit zurück, m */
const MOVED: Partial<Record<string, readonly [x: number, z: number]>> = { gravestone_0: [0, -0.8], pillar_broken_0: [-0.37, -0.24] };

function build(file: ImportedModel, kind: string, variant: number, theme: Theme, plan: () => Geo, cold: boolean) {
  const blend = blends[kind], t = blend?.dye ? { ...theme, ...blend.dye(theme, variant) } : theme, seed = hashString(kind) % 997, geo = new Geo(seed), kit = new Kit(geo, t, seed + variant * 101, variant), kept = keptOf(file.data), { light, snow } = file.data;
  const extra = () => { if (kept.length) keepParts(kept.some((k) => !k.what) ? plan().shaded() : plan() /* Leuchtendes und Bewegtes braucht keine Verdeckung */, kept, geo); blend?.extra?.(kit, variant); }, finish = () => { const by = MOVED[file.name]; if (by) for (let i = 0; i < geo.pos.length; i += 3) { geo.pos[i] = geo.pos[i]! + by[0]; geo.pos[i + 2] = geo.pos[i + 2]! + by[1]; } if (light) { relight(kit, light[0]); soften(kit, light[1]); } if (snow && cold) snowed(geo, snow, t.id === 'lightsands' ? SAND : SNOW); }; // was der Bauplan beisteuert, ist schon aufgehellt
  return file.make.propMesh(file.data, geo, (x, y, z, size) => void kit.flame(x, y, z, size), t, extra, finish);
}
/** Sand der Wüste, wie in Kit.add */
const SAND = '#dab77a';
/** Legt Schnee auf alles, was nach oben zeigt, mit unruhigem Rand; wie `snowy` im Baukasten */
function snowed(geo: Geo, amount: number, colour: string) {
  const c = washColor(colour);
  for (let i = 0; i < geo.pos.length; i += 3) {
    const at = (i / 3) * 4, spot = noise3(geo.pos[i]! * 2.1, geo.pos[i + 1]! * 2.1, geo.pos[i + 2]! * 2.1, geo.seed) - 0.5, over = amount * Math.min(1, Math.max(0, (geo.nor[i + 1]! - 0.45 + spot * 0.5) * 4));
    if (geo.mat[at]! > 0.5 || !over) continue;
    for (let k = 0; k < 3; k++) geo.col[i + k] = geo.col[i + k]! + (c[k]! - geo.col[i + k]!) * over;
    if (over > 0.5) geo.mat[at + 2] = SURF.leaf; // Schnee ohne Maserung und Quaderfugen
  }
}
/** Was jede Abfrage aus dem Kopf einer Datei wissen will: einmal gemerkt, sonst packte jeder Besuch alle Dateien neu aus */
const facts = new WeakMap<ImportedModel, { figure: boolean; keeps: boolean }>();
const factsOf = (file: ImportedModel) => { let f = facts.get(file); const told = proven.get(file.name); if (!f && told !== undefined) facts.set(file, (f = { figure: false, keeps: told })); /* der Helfer hat sie schon gelesen */ if (!f) facts.set(file, (f = { figure: file.data.kind === 'figure', keeps: keptOf(file.data).length > 0 || !!file.data.snow })); return f; };
importedProps.of = (kind, variant, t, cold) => {
  const name = nameOf(kind, variant, t.id), file = name && !broken.has(name) ? importedFile(name) : null;
  if (!file) return null;
  const { figure, keeps } = factsOf(file); if (figure) { broken.add(name); console.warn(`Modelldatei ${name} ist keine Requisite`); return null; }
  return { name, keeps, build: (plan) => build(file, kind, variant, t, plan, cold) };
};
/** wie in propGeometry: Randgelände zählt seine Spielarten beliebig hoch */
const variantOf = (kind: string, variant: number) => { const n = findDef(kind)?.n ?? 1; return ((variant % n) + n) % n; };
/** Vor dem Aufstellen: Dateien aller Dinge holen, die auf der Karte stehen */
export function* propFiles(items: Iterable<Item>, theme: string): Steps {
  const built = new Set<string>(); for (const k of propCache.keys()) if (k.startsWith(`${theme}/`)) built.add(k.slice(k.indexOf('#') + 1));
  yield* awaitImported(namesOf(items, theme), (name) => !built.has(name));
}
/** Die Netze stehen: ausgepackte Felder dieser Dateien nicht erst nach einer Weile loslassen, gleich nach der Ankunft ist der Speicher am vollsten */
export function closeFiles(items: Iterable<Item>, theme: string): void { for (const n of namesOf(items, theme)) importedFile(n)?.close?.(); }
export interface Item { kind: string; variant?: number }
/** Namen der Dateien dieser Dinge */ export function namesOf(items: Iterable<Item>, theme: string): string[] { const names = new Set<string>(); for (const { kind, variant } of items) { const name = nameOf(kind, variantOf(kind, variant ?? 0), theme); if (name) names.add(name); } return [...names]; }
/** Arten, die nur in einem Gebiet stehen, mit ihren Gebieten; was hier fehlt, kommt überall vor */
const HOME: Record<string, string> = { s_: 'mistsea hub', u_: 'undercity', k_: 'skychain' };
/** Vorsätze der benutzbaren Dinge: allgemein, Jagd, Rohstoffe, Nebelmeer, Unterstadt, Himmelskette */
const USED = /^[ihrsuk]_/;
/** Benutzbare Dinge wählen ihre Modelle selbst: Von ihnen kommt, was in der Tabelle steht und im Gebiet vorkommen kann. */
export function interactItems(theme: string, /** Rohstoffe der Karte */ resources: ReadonlySet<string>): Item[] {
  const kinds = importedIds('props').map((id) => id.split('/').find((part) => USED.test(part))).filter((k) => k !== undefined);
  const here = kinds.filter((kind) => (kind.startsWith('r_') ? resources.has(kind.replace(/^r_|_x$/g, '')) : HOME[kind.slice(0, 2)]?.split(' ').includes(theme) ?? true));
  return [...new Set(here)].flatMap((kind) => Array.from({ length: findDef(kind)?.n ?? 1 }, (_, variant) => ({ kind, variant })));
}
/** Im Helfer: Was er über eine Datei herausfand, schickt er der Seite mit */
export function told(name: string): boolean | undefined { const file = importedFile(name); return file ? factsOf(file).keeps : undefined; }

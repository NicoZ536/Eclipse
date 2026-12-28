/** Requisiten aus Modelldateien (render/imported). Läuft nur auf dem Hauptfaden: Der Helfer baut weiter die bisherigen Modelle, sie springen ein, wenn eine Datei fehlt. */
import { hashString } from '../../core/rng';
import type { Theme } from '../environment/theme';
import type { Steps } from '../figures/core/tables';
import { awaitImported, importedFile, importedName, type ImportedModel } from '../imported';
import { keepParts, keptOf } from '../imported/keep';
import { Geo } from '../geo/Geo';
import { importedIds } from '../imported/table';
import { blends, findDef, importedProps } from './index';
import { soften } from './frost';
import { Kit } from './kit';
import { relight } from './stonework';

const nameOf = (kind: string, own: number, theme: string) => { const variant = blends[kind]?.as?.(own) ?? own; return importedName('props', `${theme}/${kind}/${variant}`, `${theme}/${kind}`, `${kind}/${variant}`, kind); };
/** nicht lesbare Dateien: Das bisherige Modell bleibt */
const broken = new Set<string>();

function build(file: ImportedModel, kind: string, variant: number, theme: Theme, plan: () => Geo) {
  const blend = blends[kind], t = blend?.dye ? { ...theme, ...blend.dye(theme, variant) } : theme, seed = hashString(kind) % 997, geo = new Geo(seed), kit = new Kit(geo, t, seed + variant * 101, variant), kept = keptOf(file.data), { light } = file.data;
  const extra = () => { if (kept.length) keepParts(kept.some((k) => !k.what) ? plan().shaded() : plan() /* Leuchtendes und Bewegtes braucht keine Verdeckung */, kept, geo); blend?.extra?.(kit, variant); }, finish = () => { if (light) { relight(kit, light[0]); soften(kit, light[1]); } }; // was der Bauplan beisteuert, ist schon aufgehellt
  return file.make.propMesh(file.data, geo, (x, y, z, size) => void kit.flame(x, y, z, size), t, extra, finish);
}
importedProps.of = (kind, variant, t) => {
  const name = nameOf(kind, variant, t.id), file = name && !broken.has(name) ? importedFile(name) : null;
  if (!file) return null;
  if (file.data.kind === 'figure') { broken.add(name); console.warn(`Modelldatei ${name} ist keine Requisite`); return null; }
  return { name, keeps: keptOf(file.data).length > 0, build: (plan) => build(file, kind, variant, t, plan) };
};
/** wie in propGeometry: Randgelände zählt seine Spielarten beliebig hoch */
const variantOf = (kind: string, variant: number) => { const n = findDef(kind)?.n ?? 1; return ((variant % n) + n) % n; };
/** Vor dem Aufstellen: Dateien aller Dinge holen, die auf der Karte stehen */
export function* propFiles(items: Iterable<{ kind: string; variant?: number }>, theme: string): Steps {
  const names = new Set<string>();
  for (const { kind, variant } of items) { const name = nameOf(kind, variantOf(kind, variant ?? 0), theme); if (name) names.add(name); }
  yield* awaitImported([...names]);
}
/** Arten, die nur in einem Gebiet stehen, mit ihren Gebieten; was hier fehlt, kommt überall vor */
const HOME: Record<string, string> = { s_: 'mistsea hub', u_: 'undercity', k_: 'skychain' };
/** Vorsätze der benutzbaren Dinge: allgemein, Jagd, Rohstoffe, Nebelmeer, Unterstadt, Himmelskette */
const USED = /^[ihrsuk]_/;
/** Benutzbare Dinge wählen ihre Modelle selbst: Von ihnen kommt, was in der Tabelle steht und im Gebiet vorkommen kann. */
export function* interactFiles(theme: string, /** Rohstoffe der Karte */ resources: ReadonlySet<string>): Steps {
  const kinds = importedIds('props').map((id) => id.split('/').find((part) => USED.test(part))).filter((k) => k !== undefined);
  const here = kinds.filter((kind) => (kind.startsWith('r_') ? resources.has(kind.replace(/^r_|_x$/g, '')) : HOME[kind.slice(0, 2)]?.split(' ').includes(theme) ?? true));
  yield* propFiles([...new Set(here)].flatMap((kind) => Array.from({ length: findDef(kind)?.n ?? 1 }, (_, variant) => ({ kind, variant }))), theme);
}

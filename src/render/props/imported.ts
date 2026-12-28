/** Requisiten aus Modelldateien (render/imported). Läuft nur auf dem Hauptfaden: Der Helfer baut weiter die bisherigen Modelle, sie springen ein, wenn eine Datei fehlt. */
import { hashString } from '../../core/rng';
import type { Theme } from '../environment/theme';
import type { Steps } from '../figures/core/tables';
import { awaitImported, importedFile, importedName, type ImportedModel } from '../imported';
import { Geo, type Paint } from '../geo/Geo';
import type { Part } from '../geo/Part';
import type { Live } from '../imported/format';
import { importedIds } from '../imported/table';
import { blends, findDef, importedProps } from './index';
import { Kit } from './kit';

const nameOf = (kind: string, own: number, theme: string) => { const variant = blends[kind]?.as?.(own) ?? own; return importedName('props', `${theme}/${kind}/${variant}`, `${theme}/${kind}`, `${kind}/${variant}`, kind); };
/** nicht lesbare Dateien: Das bisherige Modell bleibt */
const broken = new Set<string>();

/** Nimmt vom Bauplan nur, was sich bewegt oder leuchtet wie verlangt: So bleiben Flammen, Rauch und Schwebendes genau dort, wo das Spiel sie kennt. */
class Lively extends Geo {
  constructor(seed: number, private readonly live: readonly Live[]) { super(seed); }
  override add(p: Part, k: Paint): this {
    const move = (k.move ?? this.motion)?.kind;
    return (move && this.live.includes(move)) || (this.live.includes('glow') && (k.glow ?? 0) > 0.5) ? super.add(p, k) : this;
  }
}
/** dieselben Zufallszahlen wie in propGeometry */
function lively(live: readonly Live[], kind: string, variant: number, t: Theme): Geo {
  const geo = new Lively(hashString(kind) % 997, live);
  findDef(kind)?.build(new Kit(geo, t, hashString(kind) + variant * 101, variant), variant);
  return geo;
}
function build(file: ImportedModel, kind: string, variant: number, t: Theme) {
  const seed = hashString(kind) % 997, geo = new Geo(seed), kit = new Kit(geo, t, seed + variant * 101, variant), blend = blends[kind];
  if (file.data.live) geo.merge(lively(file.data.live, kind, variant, t));
  return file.make.propMesh(file.data, geo, (x, y, z, size) => void kit.flame(x, y, z, size), blend?.dye ? { ...t, ...blend.dye(t, variant) } : t, () => blend?.extra?.(kit, variant));
}
importedProps.of = (kind, variant, t) => {
  const name = nameOf(kind, variant, t.id), file = name && !broken.has(name) ? importedFile(name) : null;
  if (!file) return null;
  if (file.data.kind === 'figure') { broken.add(name); console.warn(`Modelldatei ${name} ist keine Requisite`); return null; }
  return { name, build: () => build(file, kind, variant, t) };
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

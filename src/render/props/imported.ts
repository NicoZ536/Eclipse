/** Requisiten aus Modelldateien (render/imported). Läuft nur auf dem Hauptfaden: Der Helfer baut weiter die bisherigen Modelle, sie springen ein, wenn eine Datei fehlt. */
import { hashString } from '../../core/rng';
import type { Theme } from '../environment/theme';
import type { Steps } from '../figures/core/tables';
import { awaitImported, importedFile, importedName, type ImportedModel } from '../imported';
import { keepParts } from '../imported/keep';
import { Geo } from '../geo/Geo';
import { importedIds } from '../imported/table';
import { findDef, importedProps } from './index';
import { soften } from './frost';
import { Kit } from './kit';
import { relight } from './stonework';

const nameOf = (kind: string, variant: number, theme: string) => importedName('props', `${theme}/${kind}/${variant}`, `${theme}/${kind}`, `${kind}/${variant}`, kind);
/** nicht lesbare Dateien: Das bisherige Modell bleibt */
const broken = new Set<string>();

function build(file: ImportedModel, kind: string, t: Theme, plan: () => Geo) {
  const seed = hashString(kind) % 997, geo = new Geo(seed), kit = new Kit(geo, t, seed, 0);
  const { keep, light } = file.data, finish = () => {
    if (light) { relight(kit, light[0]); soften(kit, light[1]); }
    if (keep) keepParts(plan(), keep, geo);
  };
  return file.make.propMesh(file.data, geo, (x, y, z, size) => void kit.flame(x, y, z, size), t, finish);
}
importedProps.of = (kind, variant, t) => {
  const name = nameOf(kind, variant, t.id), file = name && !broken.has(name) ? importedFile(name) : null;
  if (!file) return null;
  if (file.data.kind === 'figure') { broken.add(name); console.warn(`Modelldatei ${name} ist keine Requisite`); return null; }
  return { name, keeps: !!file.data.keep, build: (plan) => build(file, kind, t, plan) };
};
/** wie in propGeometry: Randgelände zählt seine Spielarten beliebig hoch */
const variantOf = (kind: string, variant: number) => { const n = findDef(kind)?.n ?? 1; return ((variant % n) + n) % n; };
/** Vor dem Aufstellen: Dateien aller Dinge holen, die auf der Karte stehen */
export function* propFiles(items: Iterable<{ kind: string; variant?: number }>, theme: string): Steps {
  const names = new Set<string>();
  for (const { kind, variant } of items) { const name = nameOf(kind, variantOf(kind, variant ?? 0), theme); if (name) names.add(name); }
  yield* awaitImported([...names]);
}
/** Benutzbare Dinge (`i_…`) wählen ihre Modelle selbst: Von ihnen kommt, was in der Tabelle steht. */
export function* interactFiles(theme: string): Steps {
  const kinds = importedIds('props').map((id) => id.split('/').find((part) => part.startsWith('i_'))).filter((k) => k !== undefined);
  yield* propFiles([...new Set(kinds)].flatMap((kind) => Array.from({ length: findDef(kind)?.n ?? 1 }, (_, variant) => ({ kind, variant }))), theme);
}

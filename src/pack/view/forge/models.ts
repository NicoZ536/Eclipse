/** Eigene Modelle der Werkbank: Sie bekommen einen eigenen Namen in der Tabelle der Modelldateien und ersetzen darum nichts, was es im Spiel gibt. */
import { swaps } from '../../../core/swap';
import { BODIES, IMPORTED, type ImportedKind } from '../../../render/imported/table';
import { packFiles } from '../../files';
import type { ViewHost } from '../../section';
import { assetId, isAssetRef } from '../../shape/sounds';
import { rebuildLevel, reloadModels } from '../assets';

export interface OwnModel { ref: string; /** Figur, von der Knochen und Bewegungen kommen */ frame?: string }
/** Hält die Modelle einer Art auf dem Stand des Projekts; Dateien, die erst später eintreffen, rücken nach. */
export function lender(host: Pick<ViewHost, 'render' | 'app' | 'world'>, kind: ImportedKind): (want: ReadonlyMap<string, OwnModel>) => void {
  const shown = new Map<string, string>(), before = new Map<string, string | undefined>(); let last: ReadonlyMap<string, OwnModel> = new Map(), work = Promise.resolve();
  const set = (want: ReadonlyMap<string, OwnModel>) => {
    last = want; const table = IMPORTED[kind], names: string[] = [];
    for (const id of [...shown.keys()]) if (!want.has(id)) { const name = `eigen_${kind}_${id}`, was = before.get(id); if (was === undefined) delete table[id]; else table[id] = was; swaps.delete(`models/${name}`); BODIES.delete(id); shown.delete(id); names.push(name); }
    for (const [id, m] of want) {
      const url = isAssetRef(m.ref) ? packFiles.get(assetId(m.ref)) : undefined, key = `${url}|${m.frame ?? ''}`; if (!url || shown.get(id) === key) continue; const name = `eigen_${kind}_${id}`;
      if (!shown.has(id)) before.set(id, table[id]); table[id] = name; swaps.set(`models/${name}`, url); if (m.frame) BODIES.set(id, m.frame); shown.set(id, key); names.push(name);
    }
    if (names.length) work = work.then(async () => { await reloadModels(names); if (host.world) await rebuildLevel(host); }).catch((e) => console.error('Eigene Modelle', e));
  };
  packFiles.on((id) => { if ([...last.values()].some((m) => m.ref === `asset:${id}`)) set(last); }); return set;
}

/** Vorlagen der Werkstatt: das unveränderte Netz einer Requisite, eines Ausrüstungsstücks, einer eingeführten Datei oder eines eigenen Körpers. */
import type { RegionId } from '../../../contracts/ids';
import { THEMES, type Theme } from '../../../render/environment/theme';
import type { Steps } from '../../../render/figures/core/tables';
import { importedFile, importedSettled } from '../../../render/imported';
import { decodeModel, type MeshData } from '../../../render/imported/format';
import { IMPORTED } from '../../../render/imported/table';
import { findDef, propGeometry } from '../../../render/props';
import { propFiles } from '../../../render/props/imported';
import { plansOf, planSteps } from '../../../render/props/plans';
import { theWorld } from '../../../render/world';
import { packFiles } from '../../files';
import type { FormId } from '../../shape/objects';
import { assetId, isAssetRef } from '../../shape/sounds';
import { addressOfPath } from '../assets';
import { readGeometry } from './build';
import { formGeometry, inkGeometry } from './forms';
import { lookOfItem, readData, solidMesh } from './items';
import type { Mesh } from './mesh';

/** Modelltafel, wie sie das Spiel mitbringt: Die Werkstatt trägt später eigene Namen ein */ const ITEMS: Readonly<Record<string, string>> = { ...IMPORTED.items };
/** Solange > 0, liefert `propGeometry` die unveränderten Modelle */ export const plain = { on: 0 };
export function original<R>(work: () => R): R { plain.on++; try { return work(); } finally { plain.on--; } }
/** Rechnet Schritte des Spiels zwischen den Bildern ab */
function run<R>(s: Steps<R>): Promise<R> { return new Promise((ok, no) => { const go = () => { const end = performance.now() + 6; try { for (;;) { const r = s.next(); if (r.done) return ok(r.value); if (r.value === 'wait') { setTimeout(go, 30); return; } if (performance.now() > end) { setTimeout(go); return; } } } catch (e) { no(e instanceof Error ? e : new Error(String(e))); } }; go(); }); }
const split = (from: string) => { const cut = from.lastIndexOf('/'); return { kind: from.slice(5, cut), variant: Number(from.slice(cut + 1)) }; };

export class Sources {
  private files = new Map<string, MeshData>(); /** Teile von Figuren, schon als Netz */ private pieces = new Map<string, Mesh>(); private meshes = new Map<string, Mesh>(); private asked = new Map<string, Promise<void>>(); private loaded = new Set<string>();
  /** Schlüssel einer Vorlage: Requisiten sehen in jedem Gebiet anders aus, alles Übrige überall gleich */ private key(from: string, theme: Theme) { return from.startsWith('prop:') ? `${theme.id}|${from}` : /* Bauplan und Farben eigener Gegenstände ändern sich, während sie im Vorrat liegen */ from.startsWith('item:x_') ? `${JSON.stringify(lookOfItem(from.slice(5)))}|${from}` : from; }
  has(from: string, theme: Theme) { return /^(form:|text$)/.test(from) || this.loaded.has(this.key(from, theme)); }
  /** Lädt, was eine Vorlage braucht. Wirft verständlich, wenn es sie nicht gibt. */
  load(from: string, theme: Theme): Promise<void> {
    if (this.has(from, theme)) return Promise.resolve(); const key = this.key(from, theme); let p = this.asked.get(key); if (!p) this.asked.set(key, (p = this.fetch(from, theme).then(() => { this.loaded.add(key); }).catch((e) => { this.asked.delete(key); throw e; }))); return p;
  }
  private async fetch(from: string, theme: Theme): Promise<void> {
    if (from.startsWith('prop:')) { const q = split(from); await run((function* (): Steps { yield* planSteps(plansOf([q as never])); })()); /* Modelle benutzbarer Dinge kommen erst mit der Spielwelt */ if (!findDef(q.kind)) await theWorld.whole(); if (!findDef(q.kind)) throw new Error(`Die Requisite „${q.kind}“ gibt es nicht.`); await run((function* (): Steps { yield* propFiles([q], theme.id); })()); return; }
    if (from.startsWith('item:')) { const id = from.slice(5), name = ITEMS[id]; if (!lookOfItem(id)) throw new Error(`Das Ausrüstungsstück „${id}“ gibt es nicht.`); if (!name) return; for (const end = performance.now() + 20_000; !importedFile(name) && !importedSettled(name) && performance.now() < end; ) await new Promise((r) => setTimeout(r, 40)); return; }
    if (from.startsWith('figure:')) { const m = await import('../../motion/parts/models'); this.pieces.set(from, m.meshOfFigure(await m.modelOf(from))); return; }
    const url = isAssetRef(from) ? packFiles.get(assetId(from)) : addressOfPath(from); if (!url) throw new Error('Diese Modelldatei fehlt im Projekt.'); const r = await fetch(url); if (!r.ok) throw new Error(`Die Modelldatei ließ sich nicht laden (${r.status}).`); this.files.set(from, decodeModel(await r.arrayBuffer()));
  }
  /** Netz der Vorlage oder null, wenn sie noch lädt */
  get = (from: string, theme: Theme, ink?: readonly number[][]): Mesh | null => {
    const key = from === 'text' ? `text|${JSON.stringify(ink)}` : this.key(from, theme), had = this.meshes.get(key); if (had) return had; if (!this.has(from, theme)) return null; let m: Mesh | null = null;
    if (from === 'text') m = readGeometry(inkGeometry(ink ?? [])); else if (from.startsWith('form:')) m = readGeometry(formGeometry(from.slice(5) as FormId)); else if (from.startsWith('prop:')) { const q = split(from); m = original(() => (findDef(q.kind) ? readGeometry(propGeometry(q.kind, q.variant, theme)) : null)); }
    else if (from.startsWith('item:')) { const id = from.slice(5), name = ITEMS[id], file = name ? importedFile(name) : null; m = file ? readData(file.data, lookOfItem(id)) : solidMesh(id); } else if (from.startsWith('figure:')) m = this.pieces.get(from) ?? null; else { const d = this.files.get(from); m = d ? readData(d) : null; }
    if (m) this.meshes.set(key, m); return m;
  };
  /** Vergisst Vorlagen, deren Datei ausgetauscht wurde */
  forget(test: (from: string) => boolean = () => true) { for (const l of [this.meshes, this.asked, this.files]) for (const k of [...l.keys()]) if (test(k.slice(k.lastIndexOf('|') + 1))) l.delete(k); for (const k of [...this.loaded]) if (test(k.slice(k.lastIndexOf('|') + 1))) this.loaded.delete(k); }
}
export const themeFor = (region: string): Theme => THEMES[region as RegionId] ?? THEMES.woods;
/** gemeinsamer Vorrat von Spiel und Werkstatt */ export const sources = new Sources();

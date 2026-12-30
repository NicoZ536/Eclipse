import type { Shape } from '../section';
import { assetId, isAssetRef, type SoundsData } from './sounds';

/** Abschnitt `assets`: eingeführte Dateien und wofür sie im Spiel stehen. Die Bytes selbst liegen als Dokumente der Art `asset` in der Ablage (`AssetDoc`), hier steht nur der Verweis. */
export const ASSET_KINDS = ['image', 'sound', 'model', 'font'] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];
export interface AssetInfo { /** Bild: Maße in Punkten */ w?: number; h?: number; /** Klang: s, LUFS, Spitze in dB */ dur?: number; lufs?: number; peak?: number; channels?: number; /** Modell: Dreiecke, Knochen, Höhe in m */ tris?: number; bones?: number; height?: number }
export interface AssetEntry {
  name: string; kind: AssetKind; mime: string; /** Dateiendung ohne Punkt; `bin` = Modell im Format des Spiels */ ext: string; /** Größe der Datei */ bytes: number;
  /** Dokumente mit den Bytes, in dieser Reihenfolge; das erste trägt die Kennung des Eintrags */ parts: string[]; info: AssetInfo;
  /** umgerechnet aus dieser eingeführten Datei */ from?: string;
}
export interface AssetsData {
  files: Record<string, AssetEntry>;
  /** Datei des Projekts (`src/ui/fonts/x.woff2`, `public/icons/emblem.svg`, `src/render/imported/data/lost.bin`) → Ersatz: `asset:<Kennung>` oder eine andere Datei des Projekts gleicher Art */
  swaps: Record<string, string>;
}
/** Inhalt eines Dokuments der Art `asset`. Dateien über `ASSET_PART` verteilen sich auf mehrere: Das erste nennt alle in `parts`, die übrigen tragen nur Bytes. */
export interface AssetDoc { format: 1; /** Bytes in Base64 */ data: string; part?: { of: string; at: number }; entry?: AssetEntry }
/** So viele Bytes trägt ein Dokument: gepackt bleibt es unter der Grenze von 4 MB */ export const ASSET_PART = 2_900_000;
/** Größte Datei, die sich einführen lässt */ export const ASSET_MAX = 24_000_000;

const ID = /^[a-z0-9][a-z0-9_-]{2,47}$/, PATH = /^(src|public)\/[\w@./-]{1,160}$/;
const TARGET: [RegExp, AssetKind][] = [[/^src\/render\/imported\/data\/[\w#-]+\.bin$/, 'model'], [/\.woff2$/, 'font'], [/\.(png|webp|jpe?g|svg)$/, 'image']];
/** Private Aufnahmen aus der Zuflucht: Der Editor zeigt sie nicht, tauscht sie nicht, gibt sie nicht aus und nimmt sie in kein Projekt auf. */
export const isPrivatePath = (path: string): boolean => /^(public\/)?andenken(\/|$)/.test(path);
/** Welche Art von Datei gehört an diese Stelle? null = nicht austauschbar. Klänge tauscht der Abschnitt `sounds`, denn dort zählen Lautheit und Schleife mit. */
export const kindOfPath = (path: string): AssetKind | null => (PATH.test(path) && !path.includes('..') && !isPrivatePath(path) ? TARGET.find(([re]) => re.test(path))?.[1] ?? null : null);

export const shape: Shape<AssetsData> = {
  id: 'assets', title: 'Dateien', empty: () => ({ files: {}, swaps: {} }),
  check(raw) {
    const o = (raw ?? {}) as Partial<AssetsData>; if (typeof o !== 'object' || typeof (o.files ?? {}) !== 'object' || typeof (o.swaps ?? {}) !== 'object') throw new Error('Die Liste der Dateien ist unlesbar.'); const files: AssetsData['files'] = {}, swaps: AssetsData['swaps'] = {};
    for (const [id, e] of Object.entries(o.files ?? {})) {
      if (!ID.test(id) || !e || !ASSET_KINDS.includes(e.kind) || !Array.isArray(e.parts) || !e.parts.length || e.parts[0] !== id || !e.parts.every((p) => typeof p === 'string' && ID.test(p))) throw new Error(`Die eingeführte Datei „${id.slice(0, 40)}“ ist unlesbar.`);
      const info: AssetInfo = {}; for (const k of ['w', 'h', 'dur', 'lufs', 'peak', 'channels', 'tris', 'bones', 'height'] as const) { const v = e.info?.[k]; if (typeof v === 'number' && Number.isFinite(v)) info[k] = v; }
      files[id] = { name: String(e.name ?? id).slice(0, 80), kind: e.kind, mime: String(e.mime ?? '').slice(0, 60), ext: String(e.ext ?? '').replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase(), bytes: Number(e.bytes) || 0, parts: [...e.parts], info, ...(typeof e.from === 'string' && ID.test(e.from) ? { from: e.from } : {}) };
    }
    for (const [path, to] of Object.entries(o.swaps ?? {})) {
      const kind = kindOfPath(path), other = typeof to === 'string' ? (isAssetRef(to) ? files[assetId(to)]?.kind : kindOfPath(to)) : undefined; if (!kind) throw new Error(`„${path.slice(0, 80)}“ lässt sich nicht austauschen.`); if (!other) throw new Error(`Der Ersatz für „${path.slice(0, 80)}“ fehlt im Projekt.`); if (other !== kind) throw new Error(`Der Ersatz für „${path.slice(0, 80)}“ ist von anderer Art.`); if (to !== path) swaps[path] = to!;
    }
    return { files, swaps };
  },
  count: (d) => Object.keys(d.swaps).length + Object.keys(d.files).length,
};

/** Eine Datei, die ein eingespieltes Projekt braucht */ export interface NeededFile { id: string; entry: AssetEntry; /** Kennungen der Dokumente mit den Bytes, der Reihe nach aneinanderzuhängen */ docs: string[]; /** wofür: Klangkennungen und Projektdateien */ usedBy: string[] }
/**
 * Alle eingeführten Dateien, die ein Projekt wirklich benutzt; Unbenutztes bleibt draußen. Für das Inhaltspaket: Bytes je Eintrag aus `docs` holen (`joinAsset`), ablegen und vor dem Anwenden `packFiles.set(id, adresse)` rufen.
 * Fehlt eine Datei in `assets.files`, steht sie in `missing`.
 */
export function neededFiles(sections: Record<string, unknown>): { files: NeededFile[]; missing: { id: string; usedBy: string[] }[] } {
  const assets = (sections.assets ?? shape.empty()) as AssetsData, sounds = sections.sounds as SoundsData | undefined, uses = new Map<string, string[]>(), use = (ref: string, by: string) => { if (!isAssetRef(ref)) return; const id = assetId(ref), l = uses.get(id); if (!l) uses.set(id, [by]); else if (!l.includes(by)) l.push(by); };
  for (const [id, e] of Object.entries(sounds?.sounds ?? {})) for (const f of e.files ?? []) use(f.ref, id); for (const [path, to] of Object.entries(assets.swaps ?? {})) use(to, path);
  // Andere Abschnitte (Requisiten, Materialien, Oberfläche) verweisen mit derselben Schreibweise auf Dateien.
  const walk = (v: unknown, by: string, depth = 0): void => { if (typeof v === 'string') { if (/^asset:[a-z0-9_-]+$/.test(v)) use(v, by); } else if (v && typeof v === 'object' && depth < 24) for (const x of Object.values(v)) walk(x, by, depth + 1); }; for (const [id, data] of Object.entries(sections)) if (id !== 'assets' && id !== 'sounds') walk(data, id);
  const files: NeededFile[] = [], missing: { id: string; usedBy: string[] }[] = []; for (const [id, usedBy] of uses) { const entry = assets.files[id]; if (entry) files.push({ id, entry, docs: [...entry.parts], usedBy }); else missing.push({ id, usedBy }); } return { files, missing };
}
/** Setzt die Bytes einer Datei aus ihren Dokumenten zusammen. */
export function joinAsset(docs: readonly AssetDoc[]): Uint8Array<ArrayBuffer> {
  const parts = docs.map((d) => { const s = atob(d.data), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }), out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
/** Zerlegt eine Datei in Dokumente. Die Kennungen der Teile folgen aus der des ersten. */
export function splitAsset(id: string, bytes: Uint8Array, entry: Omit<AssetEntry, 'parts' | 'bytes'>): { entry: AssetEntry; docs: { id: string; body: AssetDoc }[] } {
  const n = Math.max(1, Math.ceil(bytes.length / ASSET_PART)), parts = Array.from({ length: n }, (_, i) => (i ? `${id}-${i}` : id)), full: AssetEntry = { ...entry, bytes: bytes.length, parts };
  return { entry: full, docs: parts.map((p, i) => ({ id: p, body: { format: 1, data: base64(bytes.subarray(i * ASSET_PART, (i + 1) * ASSET_PART)), ...(i ? { part: { of: id, at: i } } : { entry: full }) } })) };
}
function base64(b: Uint8Array): string { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }

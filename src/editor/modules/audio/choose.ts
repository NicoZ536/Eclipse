import type { AssetItem } from '../assets/transfer';
import type { Hub, SoundRow } from './hub';
import { hear, pickSound } from './sounds';

/** Klänge in Filmen und Animationen: überall dieselben Namen, dieselbe Auswahl und dasselbe Ziehen aus „Audio“ und „Dateien“. */
export type SoundUse = 'cue' | 'bed' | 'score' | 'voice';
/** Kennung, wie das Filmsystem sie nennt, bei eigenen Dateien samt gemessener Lautheit */
export interface SoundPick { id: string; /** Länge (s), falls bekannt */ dur?: number; lufs?: number }

/** Aufnahme des Filmsystems zu einer Datei: `voice/veyra/angry_1.mp3` → `../voice/veyra/angry_1`, `film/kette_1.mp3` → `kette_1` */
const voiceOf = (file: string) => { const s = file.replace(/#.*$/, '').replace(/\.mp3$/, ''); return s.startsWith('film/') ? s.slice(5) : `../${s}`; };
const rowId = (use: SoundUse, id: string): string => { if (use === 'score') return `musik/${id}`; if (use !== 'voice') return id; const m = /^\.\.\/voice\/([^/]+)\/(.+?)_?\d*$/.exec(id); return m ? `laut/${m[1]}/${m[2]}` : `film/${id}`; };
/** Angezeigter Name */
export function soundLabel(hub: Hub, use: SoundUse, id: string): string {
  if (id.startsWith('asset:')) return hub.store.files[id.slice(6)]?.name ?? 'Datei fehlt'; const row = rowId(use, id), name = hub.title(row), nr = use === 'voice' ? /^\.\..*_(\d+)$/.exec(id)?.[1] : undefined; return `${name === row ? id.replace(/^.*\//, '').replace(/_/g, ' ') : name}${nr ? ` ${nr}` : ''}`;
}
const asset = (hub: Hub, ref: string): SoundPick | null => { const f = hub.store.files[ref.slice(6)]; return f?.kind === 'sound' ? { id: ref, dur: f.info.dur, lufs: f.info.lufs } : null; };
/** Übersetzt eine Zeile der Klangliste für ihren Zweck; null = passt dort nicht hin */
export function useRow(r: Pick<SoundRow, 'id' | 'kind' | 'files'>, use: SoundUse): string | null {
  switch (use) { case 'score': return r.kind === 'music' ? r.id.slice(6) : null; case 'voice': return (r.kind === 'voice' || r.kind === 'film') && r.files[0] ? voiceOf(r.files[0]) : null; case 'bed': return r.kind === 'loop' || r.kind === 'bed' ? r.id : null; default: return r.kind === 'effect' || r.kind === 'loop' || r.kind === 'accent' ? r.id : null; }
}
/** Gezogenes aus „Audio“ oder „Dateien“. `null` = passt nicht zu diesem Zweck */
export function dropped(hub: Hub, i: AssetItem, use: SoundUse): SoundPick | null {
  if (i.ref.startsWith('asset:')) return asset(hub, i.ref); const file = i.ref.replace(/^public\/audio\//, ''), bare = (f: string) => f.replace(/#.*$/, ''), r = i.kind === 'soundname' ? hub.row(i.ref) : hub.rows.find((x) => x.files.some((f) => bare(f) === file)); if (!r) return null; const id = useRow(r, use); return id === null ? null : { id: use === 'voice' && i.kind === 'sound' ? voiceOf(file) : id };
}
/** Wofür passt ein gezogener Klang von sich aus? */
export function bestUse(hub: Hub, i: AssetItem): SoundUse { for (const u of ['score', 'voice', 'cue', 'bed'] as const) if (!i.ref.startsWith('asset:') && dropped(hub, i, u)) return u; return 'cue'; }
const TITLE: Record<SoundUse, string> = { cue: 'Geräusch wählen', bed: 'Klangbett wählen', score: 'Musik wählen', voice: 'Stimme wählen' };
/** Auswahl mit Suche und Anhören, auch mit eigener Datei */
export async function chooseSound(hub: Hub, use: SoundUse, o: { allowed?: readonly string[]; value?: string; own?: boolean } = {}): Promise<SoundPick | null> {
  await hub.start(); const ok = o.allowed && new Set(o.allowed), got = await pickSound(hub, TITLE[use], (r) => { const id = useRow(r, use); return id !== null && (!ok || ok.has(id)); }, { own: o.own ?? true, value: o.value && (o.value.startsWith('asset:') ? o.value : rowId(use, o.value)) }); if (!got) return null; if (got.startsWith('asset:')) return asset(hub, got); const r = hub.row(got), id = r && useRow(r, use); return id ? { id } : null;
}
export const hearSound = (hub: Hub, use: SoundUse, id: string) => hear(hub, id.startsWith('asset:') ? id : rowId(use, id));

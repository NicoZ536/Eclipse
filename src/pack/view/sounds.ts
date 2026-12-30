import '../../audio/standIns';
import { DUCKS, type DuckRow } from '../../audio/ducking';
import { MANIFEST, PIECES, SOUNDS, type Piece, type SoundInfo } from '../../audio/manifest';
import { SWAYS } from '../../audio/mix';
import { TRACKS } from '../../audio/music';
import { ROOMS, type RoomSound } from '../../audio/reverb';
import type { RoomClass } from '../../audio/rooms';
import { SHORES } from '../../audio/sources';
import { swaps } from '../../core/swap';
import { packFiles } from '../files';
import type { Applied, Applier } from '../section';
import { SQUEEZERS, type SoundEdit, type SoundFile, type SoundsData, assetId, isAssetRef, isCat, shape } from '../shape/sounds';
import { gripOf, semitones } from './sound/engine';

/** Stand des Spiels, einmal gemerkt, ehe sich etwas ändert */
const base = { sounds: { ...SOUNDS }, sfx: { ...MANIFEST.sfx }, pieces: { ...PIECES }, music: { ...MANIFEST.music }, ambience: { ...MANIFEST.ambience }, voice: Object.fromEntries(Object.entries(MANIFEST.voice).map(([who, t]) => [who, { ...t }])), rooms: { ...ROOMS }, ducks: structuredClone(DUCKS) as Record<string, DuckRow>, shores: structuredClone(SHORES) as unknown as Record<string, [string, number, number, number]> };
/** Zielpegel von Lauten und Filmaufnahmen, LUFS */ const SPOKEN = -18, FILM = -18.5, RATE = 48000;
const ROOT = `${import.meta.env?.BASE_URL ?? './'}audio/`;

/** Was über die Dateien des Spiels bekannt ist: Lautheit, Hauptton, Schleife, Rate */
const known = new Map<string, { lufs: number; tone: number | null; loop?: [number, number]; rate: number }>();
for (const [name, s] of Object.entries(base.sounds)) for (const [i, f] of (base.sfx[name] ?? []).entries()) if (!known.has(f)) known.set(f, { lufs: s.lufs[i] ?? -16, tone: s.tone?.[i] ?? null, loop: s.loop?.[i], rate: s.rate });
for (const [r, f] of Object.entries(base.ambience)) known.set(f, { lufs: base.sounds[`bed_${r}`]?.lufs[0] ?? -20, tone: null, rate: RATE });

/** Name einer eingeführten Datei in den Verzeichnissen des Spiels; ihre Adresse steht in `swaps`. */
const keyOf = (f: SoundFile): string | null => { if (!isAssetRef(f.ref)) return f.ref; const id = assetId(f.ref), url = packFiles.get(id); if (!url) return null; const key = `eigen/${id}`; swaps.set(`audio/${key}`, url); return key; };
const usable = (e: SoundEdit | undefined) => (e?.files ?? []).flatMap((f) => { const key = keyOf(f); return key ? [{ f, key }] : []; });

function changedSound(id: string, e: SoundEdit): { info: SoundInfo; files: string[] | null } | null {
  const s = base.sounds[id]; if (!s) return null; const own = isCat(id) ? [] : usable(e), info: SoundInfo = { ...s, level: s.level + (e.db ?? 0) }; let files = own.length ? own.map((o) => o.key) : null;
  if (files) { const at = own.map(({ f, key }) => ({ ...(known.get(key) ?? { lufs: f.lufs ?? -16, tone: null, rate: RATE }), dur: f.dur })); info.lufs = at.map((a) => a.lufs); info.rate = Math.max(...at.map((a) => a.rate)); if (at.some((a) => a.tone)) info.tone = at.map((a) => a.tone); else delete info.tone; if (s.loop) info.loop = at.map((a) => a.loop ?? [0, a.dur ?? 3600]); delete info.one; }
  if (info.loop && (e.from !== undefined || e.to !== undefined)) info.loop = info.loop.map(([a, b]) => [e.from ?? a, Math.max((e.from ?? a) + 0.02, e.to ?? b)]);
  return { info, files };
}
function changedPiece(name: string, e: SoundEdit): { piece: Piece; file: string } | null {
  const was = base.pieces[name]; if (!was) return null; const f = e.files?.[0], key = f && keyOf(f); let p: Piece = was, file = base.music[name] ?? was.files[0]!;
  if (f && key) { const other = isAssetRef(f.ref) ? undefined : Object.values(base.pieces).find((x) => x.files.includes(f.ref)); p = other ?? { files: [key], loops: was.loops.length ? [[0, Math.round((f.dur ?? 600) * RATE)]] : [], lufs: [f.lufs ?? -16], beats: [], bars: [] }; file = p.files[0]!; }
  const loops = e.loop === false ? [] : p.loops.length < 2 && (e.from !== undefined || e.to !== undefined) ? [[Math.round((e.from ?? (p.loops[0]?.[0] ?? 0) / RATE) * RATE), Math.round((e.to ?? (p.loops[0]?.[1] ?? 0) / RATE) * RATE)] as [number, number]].filter(([a, b]) => b > a) : p.loops;
  p = { ...p, loops, lufs: p.lufs.map((x) => x - (e.db ?? 0)) };
  // Andere Schleife: eigener Name derselben Datei, sonst gälte sie auch für jedes andere Stück, das sie benutzt
  if (loops !== base.pieces[name]!.loops && !file.startsWith('eigen/')) { const [first, ...rest] = p.files; file = `${first}#${name}`; p.files = [file, ...rest]; } return { piece: p, file };
}

export default {
  shape,
  mount(host): Applied<SoundsData> {
    const grip = gripOf(host.audio), { e: engine } = grip; let last: SoundsData = shape.empty(), touched = new Set<string>(); host.on('frame', () => grip.frame());
    /** Kennung je Datei: Laute, Filme und gestreamte Stücke kennen beim Abspielen nur ihre Datei. */
    const names = () => { grip.voiceOf.clear(); for (const [who, t] of Object.entries(MANIFEST.voice)) for (const [tone, l] of Object.entries(t)) for (const f of l) grip.voiceOf.set(f, `laut/${who}/${tone}`); for (const [r, f] of Object.entries(MANIFEST.ambience)) if (!grip.voiceOf.has(f) || grip.edits.has(`bed_${r}`)) grip.voiceOf.set(f, `bed_${r}`); for (const [n, f] of Object.entries(MANIFEST.music)) if (!grip.voiceOf.has(f) || grip.edits.has(`musik/${n}`)) grip.voiceOf.set(f, `musik/${n}`); };
    const restore = (id: string) => {
      const [kind, a, b] = id.split('/') as [string, string?, string?];
      if (kind === 'musik') { if (base.pieces[a!]) PIECES[a!] = base.pieces[a!]!; if (base.music[a!]) MANIFEST.music[a!] = base.music[a!]!; } else if (kind === 'laut') { const v = MANIFEST.voice[a!], was = base.voice[a!]; if (v && was) (v as Record<string, string[]>)[b!] = (was as Record<string, string[]>)[b!]!; } else if (kind === 'film') swaps.delete(`audio/film/${a}.mp3`);
      else { if (base.sounds[id]) SOUNDS[id] = base.sounds[id]!; if (base.sfx[id]) MANIFEST.sfx[id] = base.sfx[id]!; if (id.startsWith('bed_') && base.ambience[id.slice(4)]) MANIFEST.ambience[id.slice(4)] = base.ambience[id.slice(4)]!; SWAYS.delete(id); }
    };
    const put = (id: string, e: SoundEdit) => {
      const [kind, a, b] = id.split('/') as [string, string?, string?], own = isCat(id) ? [] : usable(e);
      if (kind === 'musik') { const c = changedPiece(a!, e); if (!c) return; PIECES[a!] = c.piece; MANIFEST.music[a!] = c.file; if (c.piece.files.every((f) => !f.startsWith('eigen/'))) TRACKS[c.file] = c.piece; return; }
      if (kind === 'laut') { const v = MANIFEST.voice[a!] as Record<string, string[]> | undefined; if (v?.[b!] && own.length) v[b!] = own.map((o) => o.key); }
      else if (kind === 'film') { const o = own[0]; if (o) swaps.set(`audio/film/${a}.mp3`, isAssetRef(o.f.ref) ? packFiles.get(assetId(o.f.ref))! : ROOT + o.key); }
      else { const c = changedSound(id, e); if (!c) return; SOUNDS[id] = c.info; if (c.files) { if (id.startsWith('bed_')) MANIFEST.ambience[id.slice(4)] = c.files[0]!; else MANIFEST.sfx[id] = c.files; } if (e.sway) SWAYS.set(id, [semitones(e.sway.pitch) - 1, e.sway.db]); return; }
      const goal = kind === 'film' ? FILM : SPOKEN; for (const o of own) if (o.f.lufs !== undefined) grip.even.set(kind === 'film' ? `film/${a}.mp3` : o.key, goal - o.f.lufs);
    };
    /** Hörweite fester Orte: Die Auswahl der Quellen kennt sie schon, ehe ein Klang entsteht. */
    const ranges = () => { for (const [k, was] of Object.entries(base.shores)) (SHORES as unknown as Record<string, [string, number, number, number]>)[k]![2] = grip.edits.get(was[0])?.range ?? was[2]; type Held = { sources?: { fixed: { name: string; range: number; own?: number }[]; learn(m: unknown): void; ranged?: boolean } }; for (const p of engine.parts as Held[]) { const s = p.sources; if (!s) continue; const fit = () => { for (const f of s.fixed) { f.own ??= f.range; f.range = grip.edits.get(f.name)?.range ?? f.own; } }; if (!s.ranged) { s.ranged = true; const learn = s.learn; s.learn = (m) => { learn.call(s, m); fit(); }; } fit(); } };
    const rooms = (d: SoundsData) => {
      const changed: string[] = []; for (const [id, was] of Object.entries(base.rooms) as [RoomClass, RoomSound][]) { const r = d.rooms[id], next: RoomSound = r && (r.length !== undefined || r.pre !== undefined) ? { ...was, pre: r.pre ?? was.pre, rt: was.rt.map((x) => x * (r.length ?? 1)) as unknown as RoomSound['rt'], taps: was.taps.map(([ms, ...t]) => [Math.max(0.5, ms + (r.pre ?? was.pre) - was.pre), ...t] as const) } : was; if (JSON.stringify(next) !== JSON.stringify(ROOMS[id])) { ROOMS[id] = next; changed.push(id); } }
      grip.roomDb = new Map(Object.entries(d.rooms).flatMap(([k, r]) => (r.db ? [[k, r.db] as const] : []))); if (!grip.wired) return; const r = engine.reverb;
      if (changed.length) { for (const h of r.halls) if (changed.includes(h.room)) { r.free(h); if (r.now === h) r.now = null; } r.halls = r.halls.filter((h) => !changed.includes(h.room)); r.done = r.done.filter((h) => !changed.includes(h.room)); r.map = null; } grip.halls();
    };
    const ducks = (d: SoundsData) => { for (const [k, was] of Object.entries(base.ducks)) { const e = d.ducks[k], row = (DUCKS as Record<string, DuckRow>)[k]!; row.db = { ...was.db, ...e?.db }; row.in = e?.in ?? was.in; row.hold = was.hold === null ? null : e?.hold ?? was.hold; row.out = e?.out ?? was.out; } };
    const set = (d: SoundsData) => {
      const before = last, running = grip.running(); last = d; for (const id of touched) restore(id); const now = new Set(Object.keys(d.sounds)); grip.edits = new Map(Object.entries(d.sounds)); grip.even.clear(); for (const [id, e] of grip.edits) put(id, e); names();
      const fresh = [...new Set([...touched, ...now])].filter((id) => JSON.stringify(before.sounds[id]?.files) !== JSON.stringify(d.sounds[id]?.files)); touched = now;
      grip.buses = d.buses; grip.music = d.music ?? {}; grip.mix(); grip.squeeze = SQUEEZERS.map((k) => d.dynamics[k] ?? {}); grip.press(); ranges(); rooms(d); ducks(d); grip.follow(running); if (fresh.length) grip.reload(fresh.filter((id) => base.sfx[id]));
    };
    grip.whenOpen(() => { rooms(last); }); packFiles.on((id) => { if (Object.values(last.sounds).some((s) => s.files?.some((f) => f.ref === `asset:${id}`))) { const d = last; last = shape.empty(); set(d); } });
    return { set };
  },
} satisfies Applier<SoundsData>;

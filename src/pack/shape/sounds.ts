import type { Shape } from '../section';

/**
 * Abschnitt `sounds`: Abweichungen vom Klang des Spiels. Kennungen:
 *   `slam`, `ak_welle_d`, `bed_woods`   Klänge, Akzente und Atmosphären (Namen aus src/audio/manifest.ts)
 *   `musik/woods`                        Musikstücke · `laut/talla/happy` Laute einer Person · `film/k_woods_1` Aufnahmen der Filme
 */
export const SOUND_BUSES = ['own', 'danger', 'boss', 'foe', 'ally', 'world', 'air', 'ui', 'score', 'music', 'voice', 'hall'] as const;
export type SoundBus = (typeof SOUND_BUSES)[number];
/** Zubringer, auf die sich ein einzelner Klang legen lässt */ export const CUE_BUSES = ['own', 'danger', 'boss', 'foe', 'ally', 'world', 'air', 'ui', 'score'] as const;
export type CueBus = (typeof CUE_BUSES)[number];
export const DUCKED = ['own', 'danger', 'boss', 'foe', 'ally', 'world', 'hall', 'music'] as const;
export const SQUEEZERS = ['close', 'rest', 'limit'] as const;

/** `ref`: Datei des Spiels unter public/audio (`sfx/slam_1.mp3`) oder eingeführte Datei (`asset:<Kennung>`), dann mit gemessener Lautheit und Dauer */
export interface SoundFile { ref: string; /** LUFS */ lufs?: number; /** s */ dur?: number }
export interface SoundEdit {
  /** Lautstärke, Zuschlag in dB */ db?: number; /** Tonhöhe in Halbtönen */ pitch?: number;
  /** zufällige Streuung je Anschlag: Halbtöne und dB nach oben und unten; ohne Angabe wie im Spiel */ sway?: { pitch: number; db: number };
  bus?: CueBus; /** Hörweite in m */ range?: number;
  /** Dauerklang oder Musik: false = nur einmal durch */ loop?: boolean; /** Einzelklang: so oft hintereinander */ repeat?: number;
  /** Schleife in s */ from?: number; to?: number;
  /** Fassungen statt der eigenen */ files?: SoundFile[];
}
export interface RoomEdit { /** Nachhallzeit, Faktor */ length?: number; /** bis zur ersten Reflexion, ms */ pre?: number; /** Pegel, dB */ db?: number }
export interface DuckEdit { /** dB je Bus */ db?: Partial<Record<(typeof DUCKED)[number], number>>; /** s */ in?: number; hold?: number; out?: number }
export interface SqueezeEdit { /** dB */ threshold?: number; ratio?: number; /** s */ attack?: number; release?: number }
/** Lagen, für die sich ein Stück festlegen lässt */ export const MOMENTS = ['calm', 'fight', 'boss', 'after'] as const; export type Moment = (typeof MOMENTS)[number];
/** Stück einer Lage; leer = Stille */ export interface MusicCue { piece: string; /** dB */ db?: number }
/** Musik eines Gebiets, auch `hub` und `title` */ export interface MusicPlan extends Partial<Record<Moment, MusicCue>> { /** So lange verklingt das alte Stück, s */ fade?: number }
export interface SoundsData { /** Musik je Gebiet und Lage; ohne Eintrag wählt das Spiel */ music?: Record<string, MusicPlan>; sounds: Record<string, SoundEdit>; /** dB je Bus */ buses: Partial<Record<SoundBus, number>>; rooms: Record<string, RoomEdit>; ducks: Record<string, DuckEdit>; dynamics: Partial<Record<(typeof SQUEEZERS)[number], SqueezeEdit>> }

/** Grenzen aller Regler, für Prüfung und Oberfläche */
export const LIMITS = { /** Übergang der Musik, s */ fade: [0.2, 12] as const,
  db: [-40, 24], pitch: [-24, 24], swayPitch: [0, 12], swayDb: [0, 12], range: [1, 200], repeat: [1, 50], seconds: [0, 600], busDb: [-60, 12], length: [0.25, 4], pre: [0, 250], roomDb: [-30, 12], duckDb: [-40, 0], duckTime: [0.001, 10], threshold: [-60, 0], ratio: [1, 20], attack: [0, 1], release: [0, 1],
} as const satisfies Record<string, readonly [number, number]>;
/** Aufnahmen der beiden Kater: Lautstärke darf sich ändern, die Aufnahmen selbst bleiben (docs/AUDIO.md) */
export const isCat = (id: string): boolean => /^cat_/.test(id);
export const isAssetRef = (ref: string): boolean => ref.startsWith('asset:');
export const assetId = (ref: string): string => ref.slice('asset:'.length);

const ID = /^[a-z0-9_]{1,60}(\/[a-z0-9_]{1,60}){0,2}$/i, PATH = /^(sfx|music|ambience|voice|film)\/[a-z0-9_/]{1,90}\.mp3$/i, ASSET = /^asset:[a-z0-9][a-z0-9_-]{2,47}$/;
type Raw = Record<string, unknown>;
const object = (v: unknown, what: string): Raw => { if (v === undefined) return {}; if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error(`${what} ist unlesbar.`); return v as Raw; };
const num = (v: unknown, [lo, hi]: readonly [number, number], what: string): number | undefined => { if (v === undefined || v === null) return undefined; if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${what} muss eine Zahl sein.`); return Math.min(hi, Math.max(lo, v)); };
/** Nur gesetzte Werte behalten */ const slim = <T extends object>(o: T): T => { for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k]; return o; };
const table = <T>(raw: unknown, what: string, known: ((k: string) => boolean) | null, make: (v: unknown, k: string) => T | undefined): Record<string, T> => { const out: Record<string, T> = {}; for (const [k, v] of Object.entries(object(raw, what))) { if (!ID.test(k) || (known && !known(k))) throw new Error(`${what}: „${k.slice(0, 40)}“ gibt es nicht.`); const x = make(v, k); if (x !== undefined && (typeof x !== 'object' || x === null || Object.keys(x).length)) out[k] = x; } return out; };

function edit(raw: unknown, id: string): SoundEdit {
  const o = object(raw, id), sway = o.sway === undefined ? undefined : object(o.sway, `${id}, Streuung`), files = o.files; if (files !== undefined && !Array.isArray(files)) throw new Error(`${id}: Die Liste der Dateien ist unlesbar.`); if (o.bus !== undefined && !(CUE_BUSES as readonly unknown[]).includes(o.bus)) throw new Error(`${id}: Den Bus „${String(o.bus)}“ gibt es nicht.`);
  const from = num(o.from, LIMITS.seconds, `${id}, Schleifenanfang`), to = num(o.to, LIMITS.seconds, `${id}, Schleifenende`); if (from !== undefined && to !== undefined && to - from < 0.02) throw new Error(`${id}: Die Schleife endet, ehe sie beginnt.`);
  return slim<SoundEdit>({
    db: num(o.db, LIMITS.db, `${id}, Lautstärke`), pitch: num(o.pitch, LIMITS.pitch, `${id}, Tonhöhe`), sway: sway && { pitch: num(sway.pitch, LIMITS.swayPitch, `${id}, Streuung`) ?? 0, db: num(sway.db, LIMITS.swayDb, `${id}, Streuung`) ?? 0 }, bus: o.bus as CueBus | undefined, range: num(o.range, LIMITS.range, `${id}, Hörweite`),
    loop: typeof o.loop === 'boolean' ? o.loop : undefined, repeat: num(o.repeat, LIMITS.repeat, `${id}, Wiederholung`), from, to,
    files: isCat(id) || !files?.length ? undefined : (files as unknown[]).slice(0, 24).map((f) => { const x = object(f, id), ref = String(x.ref ?? ''); if (!PATH.test(ref) && !ASSET.test(ref)) throw new Error(`${id}: Die Datei „${ref.slice(0, 60)}“ ist unzulässig.`); return slim<SoundFile>({ ref, lufs: num(x.lufs, [-90, 10], `${id}, Lautheit`), dur: num(x.dur, [0, 7200], `${id}, Dauer`) }); }),
  });
}
export const shape: Shape<SoundsData> = {
  id: 'sounds', title: 'Klang',
  empty: () => ({ sounds: {}, buses: {}, rooms: {}, ducks: {}, dynamics: {} }),
  check(raw) {
    const o = object(raw, 'Der Klang'), one = (list: readonly string[]) => (k: string) => list.includes(k);
    return {
      sounds: table(o.sounds, 'Klänge', null, edit), buses: table(o.buses, 'Mischpult', one(SOUND_BUSES), (v, k) => num(v, LIMITS.busDb, k) || undefined),
      rooms: table(o.rooms, 'Hallräume', null, (v, k) => { const r = object(v, k); return slim<RoomEdit>({ length: num(r.length, LIMITS.length, k), pre: num(r.pre, LIMITS.pre, k), db: num(r.db, LIMITS.roomDb, k) }); }),
      ducks: table(o.ducks, 'Absenkungen', null, (v, k) => { const r = object(v, k), db = r.db === undefined ? undefined : (table(r.db, k, one(DUCKED), (x) => num(x, LIMITS.duckDb, k)) as DuckEdit['db']); return slim<DuckEdit>({ db: db && Object.keys(db).length ? db : undefined, in: num(r.in, LIMITS.duckTime, k), hold: num(r.hold, LIMITS.duckTime, k), out: num(r.out, LIMITS.duckTime, k) }); }),
      ...(o.music === undefined ? {} : { music: table(o.music, 'Musik', null, (v, k) => { const r = object(v, k), out: MusicPlan = {}; for (const m of MOMENTS) if (r[m] !== undefined) { const c = object(r[m], k), piece = c.piece; if (typeof piece !== 'string' || (piece && !ID.test(piece))) throw new Error(`Musik „${k}“: Das Stück ist unlesbar.`); out[m] = slim<MusicCue>({ piece, db: num(c.db, LIMITS.db, `${k}, Lautstärke`) || undefined }); } const fade = num(r.fade, LIMITS.fade, `${k}, Übergang`); return fade === undefined ? out : { ...out, fade }; }) }),
      dynamics: table(o.dynamics, 'Verdichter', one(SQUEEZERS), (v, k) => { const r = object(v, k); return slim<SqueezeEdit>({ threshold: num(r.threshold, LIMITS.threshold, k), ratio: num(r.ratio, LIMITS.ratio, k), attack: num(r.attack, LIMITS.attack, k), release: num(r.release, LIMITS.release, k) }); }),
    };
  },
  count: (d) => Object.keys(d.sounds).length + Object.keys(d.buses).length + Object.keys(d.rooms).length + Object.keys(d.ducks).length + Object.keys(d.dynamics).length + Object.keys(d.music ?? {}).length,
};

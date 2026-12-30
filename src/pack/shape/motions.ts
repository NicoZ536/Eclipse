/**
 * Eigene Bewegungen in eigenen Spielen: ein paar Haltungen auf einer Zeitleiste, dazwischen gleitet die Figur. Jede Haltung nennt alle Glieder, die nicht in Ruhe sind.
 * Dinge ohne Glieder (Kugel, Kiste, Baum …) benutzen allein den Körper: neigen, drehen, heben.
 */
export const LIMBS = { body: 'Körper', head: 'Kopf', armL: 'Linker Arm', armR: 'Rechter Arm', legL: 'Linkes Bein', legR: 'Rechtes Bein' } as const;
export type Limb = keyof typeof LIMBS;
export type Turn = [number, number, number];
/** Eine Haltung: Drehung der Glieder in Grad (vor/zurück, um die Hochachse, zur Seite) und Höhe des Körpers in m */
export interface Pose { turn: Partial<Record<Limb, Turn>>; lift: number }
export interface MotionKey extends Pose { /** s ab Beginn */ t: number }
export interface Motion { id: string; name: string; /** s */ dur: number; loop: boolean; keys: MotionKey[] }
/** Wann eine Bewegung von selbst läuft */
export const OCCASIONS = { idle: 'Steht', walk: 'Läuft', air: 'In der Luft', strike: 'Schlägt zu', shoot: 'Schießt', hurt: 'Wird getroffen' } as const;
export type Occasion = keyof typeof OCCASIONS;
export const MOTION_LIMITS = { count: 60, keys: 40, dur: 20 } as const;
export const CLIP = 'clip:';

export const restPose = (): Pose => ({ turn: {}, lift: 0 });
const ZERO: Turn = [0, 0, 0], smooth = (k: number) => k * k * (3 - 2 * k), mix = (a: number, b: number, k: number) => a + (b - a) * k;
export function blend(a: Pose, b: Pose, k: number): Pose { const out: Pose = { turn: {}, lift: mix(a.lift, b.lift, k) }; for (const l of Object.keys(LIMBS) as Limb[]) { const x = a.turn[l], y = b.turn[l]; if (x || y) out.turn[l] = [0, 1, 2].map((i) => mix((x ?? ZERO)[i]!, (y ?? ZERO)[i]!, k)) as Turn; } return out; }
/** Haltung zu einem Zeitpunkt. Eine Schleife gleitet vom letzten Schlüssel zurück zum ersten. */
export function poseAt(m: Motion, time: number): Pose {
  const l = m.keys, n = l.length; if (!n) return restPose(); const t = m.loop ? ((time % m.dur) + m.dur) % m.dur : Math.min(m.dur, Math.max(0, time)); let i = -1; for (let k = 0; k < n; k++) if (l[k]!.t <= t + 1e-6) i = k;
  const from = l[i < 0 ? n - 1 : i]!, to = l[i + 1]; if (n === 1) return from; if (!to && !m.loop) return l[n - 1]!; if (i < 0 && !m.loop) return l[0]!;
  const a = i < 0 ? from.t - m.dur : from.t, b = to ? to.t : l[0]!.t + m.dur; return blend(from, to ?? l[0]!, b - a < 1e-6 ? 1 : smooth(Math.min(1, Math.max(0, (t - a) / (b - a)))));
}
export const sortKeys = (m: Motion): void => { m.keys.sort((a, b) => a.t - b.t); };

const key = (t: number, turn: Pose['turn'] = {}, lift = 0): MotionKey => ({ t, turn, lift });
/** Anfänge zum Verändern */
export const MOTION_STARTS: readonly { id: string; label: string; note: string; make(): Omit<Motion, 'id'> }[] = [
  { id: 'leer', label: 'Leere Bewegung', note: 'Beginnt in Ruhe, der Rest gehört dir', make: () => ({ name: 'Bewegung', dur: 1, loop: true, keys: [key(0)] }) },
  { id: 'gehen', label: 'Gehen', note: 'Arme und Beine im Wechsel', make: () => ({ name: 'Gehen', dur: 0.8, loop: true, keys: [key(0, { legL: [35, 0, 0], legR: [-35, 0, 0], armL: [-30, 0, 0], armR: [30, 0, 0] }), key(0.2, { body: [4, 0, 0] }, 0.05), key(0.4, { legL: [-35, 0, 0], legR: [35, 0, 0], armL: [30, 0, 0], armR: [-30, 0, 0] }), key(0.6, { body: [4, 0, 0] }, 0.05)] }) },
  { id: 'winken', label: 'Winken', note: 'Hebt den rechten Arm', make: () => ({ name: 'Winken', dur: 1.2, loop: false, keys: [key(0), key(0.3, { armR: [0, 0, 150], head: [0, 0, -8] }), key(0.5, { armR: [0, 0, 120], head: [0, 0, -8] }), key(0.7, { armR: [0, 0, 155], head: [0, 0, -8] }), key(0.9, { armR: [0, 0, 120] }), key(1.2)] }) },
  { id: 'schlagen', label: 'Schlagen', note: 'Holt aus und schlägt nach vorn', make: () => ({ name: 'Schlagen', dur: 0.4, loop: false, keys: [key(0, { armR: [60, 0, 20], body: [0, 20, 0] }), key(0.12, { armR: [-150, 0, 0], body: [10, -15, 0] }), key(0.25, { armR: [-40, 0, 0], body: [14, -25, 0] }), key(0.4)] }) },
  { id: 'jubeln', label: 'Jubeln', note: 'Springt mit erhobenen Armen', make: () => ({ name: 'Jubeln', dur: 0.8, loop: true, keys: [key(0, { armL: [0, 0, -150], armR: [0, 0, 150] }), key(0.4, { armL: [0, 0, -170], armR: [0, 0, 170], legL: [15, 0, 0], legR: [-15, 0, 0] }, 0.4)] }) },
  { id: 'schweben', label: 'Schweben und wiegen', note: 'Für alles, auch ohne Arme und Beine', make: () => ({ name: 'Schweben', dur: 1.6, loop: true, keys: [key(0, { body: [0, 0, 10] }, 0.2), key(0.4, {}, 0.4), key(0.8, { body: [0, 0, -10] }, 0.2), key(1.2, {}, 0.4)] }) },
];

type Raw = Record<string, unknown>;
const n = (v: unknown, or: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or), rec = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});
/** Prüft eine Bewegung aus fremder Hand; jede Zahl hat Grenzen, Unbekanntes fällt weg. */
export function checkMotion(r: Raw, id: string): Motion {
  const dur = n(r.dur, 1, 0.1, MOTION_LIMITS.dur), keys = (Array.isArray(r.keys) ? r.keys : []).slice(0, MOTION_LIMITS.keys).map((k): MotionKey => { const x = rec(k), t = rec(x.turn), turn: Pose['turn'] = {}; for (const l of Object.keys(LIMBS) as Limb[]) { const v = t[l]; if (Array.isArray(v)) turn[l] = [n(v[0], 0, -720, 720), n(v[1], 0, -720, 720), n(v[2], 0, -720, 720)]; } return { t: n(x.t, 0, 0, dur), turn, lift: n(x.lift, 0, -5, 20) }; });
  const m: Motion = { id, name: (typeof r.name === 'string' && r.name.trim().slice(0, 40)) || 'Bewegung', dur, loop: r.loop !== false, keys: keys.length ? keys : [{ t: 0, ...restPose() }] }; sortKeys(m); return m;
}
/** Zuordnung am Aussehen: eigene Bewegung oder `clip:<Name>` aus dem eingeführten Modell */
export function checkMoves(v: unknown): Partial<Record<Occasion, string>> | undefined { const r = rec(v), out: Partial<Record<Occasion, string>> = {}; for (const o of Object.keys(OCCASIONS) as Occasion[]) { const x = r[o]; if (typeof x === 'string' && (/^[a-z0-9][\w-]{0,39}$/i.test(x) || (x.startsWith(CLIP) && x.length <= 90))) out[o] = x; } return Object.keys(out).length ? out : undefined; }

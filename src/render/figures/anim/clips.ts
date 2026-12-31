/** Haltungen und Clips je Kampfstil. Alle Angaben in Armlängen (Hände) bzw. Beinlängen (Hüfte, Füße); rechts = -X. */
import type { AnimClip } from '../../../contracts/ids';
import { bakeClip, poseOf, type Clip, type ClipOpt, type Key, type Pose } from './pose';
import { heroic } from './heroes';
import { REPERTOIRE } from './repertoire';
import { DEATHS, DODGES, HITS, STAGGERS, STAGGERS2, INTERACT_COVERED, STATES, type Side } from './reactions';
import type { Move } from './strikes';

export type StyleId = 'sword' | 'shield' | 'great' | 'maul' | 'dual' | 'staff' | 'focus' | 'claw' | 'bow' | 'totem' | 'float';
type Base = Omit<Key, 'u'>;

export const STANCE: Record<StyleId, Base> = {
  sword: { hip: [0, -0.055, 0], hipR: [0.02, -0.22, 0], spine: [0.05, 0.06, 0], chest: [0.02, 0.1, 0], R: [-0.24, -0.74, 0.34], dR: [0.12, 0.38, 0.9], L: [0.3, -0.72, 0.3], dL: [0, 0.2, 1], fR: [-0.02, 0, -0.16], fL: [0.02, 0, 0.17] },
  shield: { hip: [0, -0.06, 0], hipR: [0.03, -0.3, 0], spine: [0.05, 0.08, 0], chest: [0.03, 0.12, 0], R: [-0.34, -0.74, 0.22], dR: [-0.12, 0.42, 0.88], L: [0.1, -0.5, 0.56], dL: [0.35, 0.02, 0.94], fR: [-0.03, 0, -0.18], fL: [0.03, 0, 0.2] },
  great: { hip: [0, -0.06, 0], hipR: [0.02, -0.2, 0], spine: [0.05, 0.05, 0], chest: [0.02, 0.05, 0], R: [-0.02, -0.52, 0.55], dR: [-0.42, 0.72, -0.5], L: [-0.2, -0.6, 0.5], dL: [0, 0.4, 1], two: 1, fR: [-0.04, 0, -0.18], fL: [0.04, 0, 0.2] },
  maul: { hip: [0, -0.06, 0], hipR: [0.02, -0.12, 0], spine: [0.06, 0, 0], chest: [0.02, 0.05, 0], R: [-0.02, -0.8, 0.34], dR: [0.62, 0.72, 0.28], L: [0, -0.4, 0.6], dL: [0, 0, 1], two: 1, fR: [-0.05, 0, -0.12], fL: [0.05, 0, 0.16] },
  dual: { hip: [0, -0.13, 0], hipR: [0.08, -0.3, 0], spine: [0.16, 0.1, 0], chest: [0.08, 0.15, 0], head: [-0.2, 0.06, 0], R: [-0.36, -0.56, 0.4], dR: [0.42, 0.42, 0.82], L: [0.28, -0.42, 0.56], dL: [-0.5, 0.36, 0.8], fR: [-0.03, 0, -0.25], fL: [0.02, 0, 0.24] },
  staff: { hip: [0, -0.035, 0], hipR: [0, -0.12, 0], spine: [0.03, 0.03, 0], chest: [0, 0.05, 0], R: [-0.3, -0.48, 0.5], dR: [0.06, 1, 0.06], L: [0.24, -0.72, 0.3], dL: [0, 0.3, 1], fR: [-0.01, 0, -0.08], fL: [0.02, 0, 0.14] },
  focus: { hip: [0, -0.035, 0], hipR: [0, 0.16, 0], spine: [0.03, -0.04, 0], chest: [0, -0.06, 0], R: [-0.2, -0.62, 0.44], dR: [0.1, 0.2, 1], L: [0.12, -0.42, 0.6], dL: [0.1, 0.05, 1], fR: [-0.02, 0, 0.12], fL: [0.02, 0, -0.1] },
  claw: { hip: [0, -0.08, 0], hipR: [0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.16, 0, 0], head: [-0.34, 0, 0], R: [-0.3, -0.72, 0.36], dR: [0.2, -0.2, 1], L: [0.3, -0.72, 0.36], dL: [-0.2, -0.2, 1], fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] },
  bow: { hip: [0, -0.05, 0], hipR: [0, -0.35, 0], spine: [0.04, 0.1, 0], chest: [0.02, 0.18, 0], R: [-0.18, -0.74, 0.3], dR: [0.2, 0.1, 1], L: [0.2, -0.62, 0.5], dL: [0.35, 0.55, 0.75], fR: [-0.03, 0, -0.14], fL: [0.03, 0, 0.16] },
  totem: { hip: [0, -0.05, 0], hipR: [0.02, -0.2, 0], spine: [0.05, 0.05, 0], chest: [0.02, 0.08, 0], R: [-0.32, -0.6, 0.42], dR: [-0.1, 0.8, 0.5], L: [0.22, -0.6, 0.44], dL: [0, 0.2, 1], fR: [-0.03, 0, -0.14], fL: [0.03, 0, 0.16] },
  float: { hip: [0, 0, 0], hipR: [0.05, 0, 0], spine: [0.04, 0, 0], chest: [0.02, 0, 0], head: [0.04, 0, 0], R: [-0.4, -0.55, 0.45], dR: [0, 0.3, 1], L: [0.4, -0.55, 0.45], dL: [0, 0.3, 1], fR: [0.03, 0, -0.05, 0.7], fL: [-0.03, 0, -0.14, 0.8] },
};

/** Zeitkarte für Clips, deren Schlüssel noch bei 1,2 und 1,55 stehen. Der Schlag sitzt auf der Auslösung: die Waffe geht bei u = 1,00–1,04 durchs Ziel, danach federt sie aus. Schlüssel bei 1,2 landen so auf 1,04, bei 1,55 auf 1,2. */
export const snapU = (u: number) => (u <= 0.92 || u >= 2.1 ? u : u <= 1.2 ? 0.92 + ((u - 0.92) / 0.28) * 0.12 : u <= 1.55 ? 1.04 + ((u - 1.2) / 0.35) * 0.18 : 1.22 + ((u - 1.55) / 0.55) * 0.88);

/** Deckung je Stil: eine gehaltene Haltung, Rückstoß und Atem legt body.ts darüber */
const GUARD: Partial<Record<StyleId, Base>> & { other: Base } = {
  shield: { hip: [0, -0.17, 0.02], hipR: [0.08, -0.35, 0], spine: [0.16, 0.12, 0], chest: [0.08, 0.2, 0], head: [-0.12, 0.05, 0], L: [-0.22, -0.16, 0.72], dL: [0, 0.03, 1], R: [-0.5, -0.42, -0.1], dR: [0.05, 0.45, 0.9], fR: [-0.05, 0, -0.28, 0.15], fL: [0.04, 0, 0.28] },
  great: { hip: [0, -0.14, 0], hipR: [0.05, -0.2, 0], spine: [0.1, 0, 0], R: [-0.1, -0.1, 0.62], dR: [0.88, 0.3, 0.25], fR: [-0.06, 0, -0.26, 0.1], fL: [0.05, 0, 0.26] },
  maul: { hip: [0, -0.14, 0], hipR: [0.05, -0.2, 0], spine: [0.1, 0, 0], R: [-0.1, -0.1, 0.62], dR: [0.88, 0.3, 0.25], fR: [-0.06, 0, -0.26, 0.1], fL: [0.05, 0, 0.26] },
  staff: { hip: [0, -0.1, 0], spine: [0.08, 0, 0], R: [0, -0.2, 0.7], dR: [0.75, 0.65, 0.05], L: [0.05, -0.1, 0.7], fR: [-0.05, 0, -0.2], fL: [0.05, 0, 0.22] },
  focus: { hip: [0, -0.09, 0], spine: [0.06, 0, 0], R: [0.05, -0.05, 0.75], L: [-0.05, -0.12, 0.75], dL: [0, 0.1, 1], fR: [-0.04, 0, 0.18], fL: [0.04, 0, -0.18] },
  other: { hip: [0, -0.13, 0], spine: [0.1, 0, 0], chest: [0.04, 0, 0], R: [-0.02, -0.2, 0.68], dR: [0.75, 0.62, 0.2], L: [0.05, -0.18, 0.62], dL: [-0.7, 0.6, 0.2], fR: [-0.05, 0, -0.24], fL: [0.05, 0, 0.24] },
};

const cache = new Map<string, Clip>(), stances = new Map<string, Pose>();
/** Grundhaltung eines Stils, optional mit figurspezifischen Abweichungen (Buckel, Krallen …). */
export function stancePose(style: StyleId, key = '', over?: Base): Pose { const k = style + key; let p = stances.get(k); if (!p) stances.set(k, (p = poseOf({ ...STANCE[style], ...over }))); return p; }
/** Deckung oder die erste Fassung aus dem Repertoire */
export function getClip(style: StyleId, clip: AnimClip, key = '', over?: Base): Clip | null {
  if (clip === 'idle' || clip === 'walk' || clip === 'run' || clip === 'sprint') return null;
  const k = `${style}|${key}|${clip}`; let c = cache.get(k); if (c) return c; const stance = stancePose(style, key, over);
  if (clip === 'guard') { const g = GUARD[style] ?? GUARD.other; c = bakeClip(stance, [{ u: 0, ...g }, { u: 1, ...g }], { phased: false, dur: 1.5, loop: true, blend: 0.07 }); }
  else { const m = variants(style, clip, 'front', 'other')[0]; if (!m) return null; c = bakeMove(m, stance); }
  cache.set(k, c); return c;
}
/** Alle Fassungen eines Clips im jeweiligen Stil, gerichtete nach der Seite; leer, wenn es nur die eine aus `getClip` gibt. `kind` = Ausweichart (Klasse) */
export function variants(style: StyleId, clip: AnimClip, side: Side, kind: string): readonly Move[] {
  const own = heroic(kind, style, clip, side); if (own) return own;
  switch (clip) { case 'dodge': return (DODGES[kind] ?? DODGES.other!)[side]; case 'hit': return HITS[side]; case 'stagger': return (STANCE[style].two ? STAGGERS2 : STAGGERS)[side]; case 'death': return DEATHS[side]; }
  if (clip === 'interact' && style === 'shield') return INTERACT_COVERED;
  if (clip === 'downed' && style === 'focus') return DOWNED_LADEN;
  if (clip === 'downed' && style === 'shield') return DOWNED_COVERED;
  if (clip === 'interact' && style === 'focus') return INTERACT_LADEN;
  if (clip === 'stun' && style === 'focus') return STUN_LADEN; // mit Buch oder Kristall in der Hand greift sich niemand an den Kopf
  return REPERTOIRE[style][clip] ?? REPERTOIRE.common[clip] ?? STATES[clip] ?? NONE;
}
/** Buch, Fokus oder Kristall in der Linken: Kniend und hockend bleibt sie über dem vorderen Knie statt am Schienbein */
const raised = (m: Move, L: [number, number, number]): Move => ({ ...m, k: m.k.map((q) => (q.L ? { ...q, L } : q)) }), DOWNED_LADEN = STATES.downed!.map((m) => raised(m, [0.3, -0.2, 0.6])), INTERACT_LADEN = STATES.interact!.map((m) => raised(m, [0.16, -0.2, 0.74]));
/** Der Schild steht kniend neben dem vorderen Knie: Die Hand am Boden zöge große Schilde quer in die Brust */ const DOWNED_COVERED = STATES.downed!.map((m) => raised(m, [0.42, -0.42, 0.62]));
const STUN_LADEN = STATES.stun!.slice(0, 1).map((m) => ({ ...m, k: m.k.map((q) => (q.L ? { ...q, L: [0.46, -0.62, 0.44] as [number, number, number] } : q)) })), NONE: readonly Move[] = [], /** je Haltung, damit eine Figur alles Ihre auf einmal loslassen kann */ baked = new WeakMap<Pose, Map<Move, Clip>>();
/** Benommen mit langem Stab: Er steht vor ihr und stützt sie. Schleifte sein Kopf am Boden, ragte das hintere Ende quer durch Rücken und Umhang */
export const STUN_STAFF: Own = (([a, b]) => ({ ...a!, more: [b!] }))(STATES.stun!.map((m) => ({ ...m, k: m.k.map((q) => (q.R ? { ...q, R: [-0.68, -0.4, 0.5] as [number, number, number], dR: [-0.3, 0.92, -0.2] as [number, number, number] } : q)) })));
/** Dieselben Fassungen je Seite mit anderer Waffenhand */
export const rehanded = (l: Record<Side, readonly Move[]>, to: (q: Key) => Partial<Key>): Own => { const one = (m: Move): Move => ({ ...m, k: m.k.map((q) => (q.R ? { ...q, ...to(q) } : q)) }), side = { front: l.front.map(one), back: l.back.map(one), left: l.left.map(one), right: l.right.map(one) }; return { ...side.front[0]!, side }; };
/** Bäckt eine Fassung über der Haltung der Figur, einmal je Haltung */
export function bakeMove(m: Move, stance: Pose, paws = false): Clip { let l = baked.get(stance); if (!l) baked.set(stance, (l = new Map())); let c = l.get(m); if (!c) l.set(m, (c = bakeClip(stance, m.k, m.o, paws))); return c; }
/** Gebackenes einer Figur loslassen, die gerade niemand trägt: Es entsteht bei ihrem nächsten Auftritt wieder, wie beim ersten Besuch in Scheiben (`rehearse`) */
export function forgetMoves(stance: Pose, style: StyleId, key: string): void { baked.delete(stance); for (const k of cache.keys()) if (k.startsWith(`${style}|${key}|`)) cache.delete(k); }
/** Eine eigene Bewegung */ export interface Own extends Move { /** weitere Fassungen davon */ more?: readonly Move[]; /** andere Fassungen je Kampfstil: Derselbe Schildstoß geht mit dem Hammer anders */ by?: Partial<Record<StyleId, Own>>; /** statt dessen Fassungen je Seite, von der der Stoß kommt */ side?: Record<Side, readonly Move[]> }
/** alle Fassungen einer eigenen Bewegung */ export const fan = (o: Own, side: Side = 'front'): readonly Move[] => o.side?.[side] ?? (o.more ? [o, ...o.more] : [o]);
/** die Bewegung für diesen Kampfstil */ export const suited = (o: Own, style: StyleId): Own => o.by?.[style] ?? o;
/** Eigene Bewegungen einer Figur je Aktionskennung (`at_hammer`), wahlweise je Clip darin (`at_forge:slam`) oder für Zustände (`intro`, `phase`, `stagger`). */
export type MoveSet = Record<string, Own>;
/** Eigene Clips eines Modells */ export type ClipSet = Partial<Record<AnimClip, Own>>;
export type { Base as StanceOverride };

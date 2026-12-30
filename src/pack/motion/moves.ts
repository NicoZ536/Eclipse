/** Verzeichnis der berechneten Bewegungen einer Figur: jede mit ihrer Kennung, wie Clips sie nennen, und allen Fassungen. */
import type { AnimClip } from '../../contracts/ids';
import type { Clip, Pose } from '../../render/figures/anim/pose';
import type { Side } from '../../render/figures/anim/reactions';
import type { Move } from '../../render/figures/anim/strikes';
import { bakeMove, fan, suited, variants } from '../../render/figures/anim/clips';
import { signatureOf } from '../../render/figures/anim/people';
import { nameOf } from '../../render/figures/anim/gaits';
import { quadVariants } from '../../render/figures/anim/quad';
import { actsOf, stirsFor, type Act } from '../../render/figures/anim/stir';
import type { FigureModel } from '../../render/figures/model';
import { Abilities } from '../../sim/registry';

/** `gait` und `idle` rechnet das Spiel laufend; alle übrigen haben Fassungen. */
export type MoveKind = 'gait' | 'act' | 'state' | 'strike' | 'gesture';
export interface MoveEntry { key: string; kind: MoveKind; takes: readonly Move[] }
const SIDES: readonly Side[] = ['front', 'back', 'left', 'right'], once = (l: readonly Move[]) => [...new Set(l)];
export const STATES: readonly AnimClip[] = ['dodge', 'guard', 'parry', 'hit', 'stagger', 'stun', 'downed', 'revive', 'death', 'spawn', 'interact', 'victory'], STRIKES: readonly AnimClip[] = ['attack1', 'attack2', 'attack3', 'heavy', 'thrust', 'sweep', 'slam', 'spin', 'leap', 'dash', 'cast', 'castUp', 'castGround', 'channel', 'summon', 'throw', 'bow', 'shout', 'roar'];
export const GAITS = ['idle', 'walk', 'run', 'sprint'] as const;
/** Handlungen außerhalb des Kampfs */ const ACTS: readonly Act[] = ['drink', 'wear', 'cheer', 'help', 'pet', 'greet', 'thank', 'relief', 'startle', 'flinch', 'lift'], FREE = { R: false, L: false };

/** Fassungen zu einer Kennung (`clip:attack1`, `act:at_gore`, `stir:calm`, `do:drink`); leer = die Figur hat dafür nur die eine gerechnete Haltung */
export function takesOf(m: FigureModel, key: string): readonly Move[] {
  const quad = m.rig.kind === 'quad', name = key.slice(key.indexOf(':') + 1);
  if (key.startsWith('clip:')) { const own = m.clips?.[name as AnimClip]; return once(SIDES.flatMap((s) => (own ? fan(own, s) : quad ? quadVariants(name as AnimClip, s) : variants(m.style, name as AnimClip, s, nameOf(m.key))))); }
  if (key.startsWith('act:')) { const set = m.moves ?? signatureOf(m.key) ?? {}, own = once([name, `${name}~`, `${name}@2`, `${name}@3`].flatMap((n) => { const o = set[n]; return o ? SIDES.flatMap((s) => fan(suited(o, m.style), s)) : []; })); /* Ohne eigene Bewegung spielt die Figur den Clip ihrer Fähigkeit, und der hat selbst mehrere Fassungen */ const clip = name.split(':')[1] ?? Abilities.find(name)?.anim; return own.length || !clip ? own : takesOf(m, `clip:${clip}`); }
  if (key.startsWith('stir:')) return m.rest && name === 'calm' ? m.rest : stirsFor(m)[name as 'calm' | 'alert' | 'talk'] ?? []; if (key.startsWith('do:') && !quad) return actsOf(nameOf(m.key), m.style, name as Act, FREE); return [];
}
/** Nummer der Fassung, die als dieser Clip läuft; −1 = keine davon */
export const takeIndex = (m: FigureModel, key: string, clip: Clip | null, stance: Pose): number => (clip ? takesOf(m, key).findIndex((v) => bakeMove(v, stance, m.rig.kind === 'quad') === clip) : -1);

/** Alles, was diese Figur kann. `abilities`: Kennungen ihrer Fähigkeiten aus den Regeln */
export function movesOf(m: FigureModel, abilities: readonly string[] = []): MoveEntry[] {
  const own = m.moves ?? signatureOf(m.key) ?? {}, ids = once_([...abilities, ...Object.keys(own).filter((k) => !/[~@]/.test(k))]), out: MoveEntry[] = GAITS.map((g) => ({ key: g, kind: 'gait' as const, takes: [] })); for (const id of ids) out.push({ key: `act:${id}`, kind: 'act', takes: takesOf(m, `act:${id}`) });
  for (const [l, kind] of [[STATES, 'state'], [STRIKES, 'strike']] as const) for (const c of l) { const takes = takesOf(m, `clip:${c}`); if (takes.length || (c === 'guard' && m.rig.kind === 'biped')) out.push({ key: `clip:${c}`, kind, takes }); }
  for (const k of ['stir:calm', 'stir:alert', 'stir:talk', ...ACTS.map((a) => `do:${a}`)]) { const takes = safe(() => takesOf(m, k)); if (takes.length) out.push({ key: k, kind: 'gesture', takes }); } return out;
}
const once_ = (l: string[]) => [...new Set(l)], safe = (f: () => readonly Move[]): readonly Move[] => { try { return f(); } catch { return []; } };

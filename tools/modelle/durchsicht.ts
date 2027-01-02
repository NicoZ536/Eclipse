/** Figuren in allen Netzstufen für tools/modelle/durchblick.mjs und den Dauertest tests/figures.durchblick.*.test.ts: wer gemessen wird und woraus eine offene Stelle besteht. */
import { madeOrder } from '../../src/render/figures/core/order';
import type { BufferGeometry } from 'three';
import type { Actor, FigureLook } from '../../src/contracts/sim';
import { CLASS_IDS, CLASS_WEAPONS, type AnimClip } from '../../src/contracts/ids';
import { ITEM_BASES } from '../../src/data/items';
import { createFigure, figureModel, kindOf, FAR } from '../../src/render/figures';
import { bakeNow } from '../../src/render/figures/core/sculpt';
import { finishSteps } from '../../src/render/figures/core/tables';
import { bodyFile, buildImported } from '../../src/render/figures/imported';
import { wide } from '../../src/render/figures/wide';
import { IDLE_ACTOR, RiggedFigure } from '../../src/render/figures/figure';
import type { FigureModel } from '../../src/render/figures/model';
import { HERO_MODELS, MODELS } from '../../src/render/figures/models';
import * as make from '../../src/render/imported/build';
import { decodeModel, type MeshData } from '../../src/render/imported/format';
import { qualityFor } from '../../src/render/quality';
import type { Pose } from './spannung';
import { FILM } from './vorbild';
import { gapOf, scan, type Gap } from '../durchblick';

export interface Subject { name: string; id: string; look: FigureLook | null }
export type StageName = 'close' | 'near' | 'mid' | 'far';
/** Liest eine Nahdatei; null, wenn es keine gibt */
export type ReadClose = (name: string) => Uint8Array | null;

const MATES: Record<string, string> = { c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' };
const heroLook = (weapon: string, tier: number): FigureLook => ({ weapon, armorTier: tier, weaponTier: tier, tint: '#5a3fa0' }) as FigureLook;
/** Alles, was im Spiel oder Film als Figur auftritt */
export function subjects(): Subject[] {
  const heroes = CLASS_IDS.flatMap((id) => CLASS_WEAPONS[id].flatMap((weapon) => [0, 3, 5].map((tier) => ({ name: `${id}/${weapon}/${tier}`, id, look: heroLook(weapon, tier) }))));
  const mates = Object.keys(HERO_MODELS).filter((id) => id.startsWith('c_')).map((id) => ({ name: id, id, look: heroLook(MATES[id] ?? 'none', 2) }));
  const rest = Object.keys(MODELS).filter((id) => !(id in HERO_MODELS)).sort().map((id) => ({ name: id, id, look: null }));
  return [...heroes, ...mates, ...rest, ...Object.keys(FILM).map((id) => ({ name: id, id, look: null }))];
}

/** Jeder Gegenstand mit eigener Gestalt, getragen von einem Helden seiner Klasse */
export const wares = (): Subject[] => ITEM_BASES.filter((b) => b.look).map((b) => {
  const id = b.classId ?? 'guardian', weapon = b.weapon ?? CLASS_WEAPONS[id][0]!;
  return { name: b.id, id, look: { ...heroLook(weapon, 3), gear: { [b.slot]: b.id } } as FigureLook };
});

/** Netz der Nahstufe, wie nearby.ts es baut; ohne eigene Nahdatei entsteht es aus der Spieldatei */
function closeModel({ id, look }: Subject, read: ReadClose): FigureModel | null {
  const film = FILM[id] as (() => FigureModel) | undefined; if (film && !read(id)) { const m = film(); bakeNow(m.geometry); return m; }
  const body = film ? null : bodyFile(id, look!), name = film ? id : body?.name; if (!name) return null;
  const file = read(name), data = file ? decodeModel(file.slice().buffer) : body!.data, plan = film ?? (() => (HERO_MODELS[id] ?? MODELS[id]!)(look!, 1)), o = FAR[film ? 'boss' : kindOf(id)];
  return finishSteps(buildImported({ name, data, make }, plan, 1, o, o));
}
export function* stagesOf(s: Subject, /** `null`: ohne die Nahstufe */ read: ReadClose | null, detail = s.look ? 0.78 : 0.65): Generator<[StageName, BufferGeometry, FigureModel, /** so viele Dreiecke stammen aus der Modelldatei */ number]> {
  const c = read && closeModel(s, read), fine = read?.(s.id in FILM ? s.id : bodyFile(s.id, s.look!)?.name ?? ''), data = s.id in FILM ? undefined : bodyFile(s.id, s.look!)?.data, size = (d: MeshData | undefined, k: 0 | 1 | 2) => (d ? (d.lists[k].length + (d.lining?.[k].length ?? 0)) / 3 : 0);
  if (c) yield ['close', c.geometry, c, size(fine ? decodeModel(fine.slice().buffer) : data, 0)];
  if (s.id in FILM) return;
  const m = figureModel(s.id, s.look, detail);
  if (m.solid) yield ['near', m.solid, m, size(data, 0)];
  /* Geister kennen nur ein Netz, das volle (figures/imported.ts) */ yield m.ghost ? ['near', m.geometry, m, size(data, 0)] : ['mid', m.geometry, m, size(data, 1)];
  if (m.far) yield ['far', m.far, m, size(data, 2)];
}

/** Bewegungen, in denen Säume aufschwingen; der Tod zeigt die Unterseite. Dazu die Bilder (1/60 s), in denen gemessen wird. */
const MOVES: readonly [AnimClip, readonly number[]][] = [['run', [30, 38, 46]], ['attack1', [18, 27]], ['heavy', [27]], ['cast', [20]], ['stagger', [20]], ['death', [30, 90]]];
const SETTLED = 40;
export interface Stand { /** wie die Figur im Spiel dasteht: Die Ruhelage des Netzes zeigt niemand, dort liegt manches Teil lose daneben */ idle: Pose; moves: Pose[] }
/** Haltungen des ganzen Skeletts aus dem laufenden Spielcode */
export function standOf({ id, look }: Subject, /** nur im Stand */ still = false, /** Startwert des Zufalls */ start = 7): Stand {
  const boss = !look && !id.startsWith('npc_') && !(id in FILM), film = FILM[id] as (() => FigureModel) | undefined, chance = Math.random; let seed = start, seq = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const a = { ...IDLE_ACTOR, kind: look ? 'player' : 'enemy', defId: id, look, stats: { maxHp: 100 }, hp: 100, boss: boss ? { id, phase: 1, phases: 3, transition: 0 } : null } as unknown as Actor;
  try {
    const filmed = film?.(); if (filmed) bakeNow(filmed.geometry);
    const f = (filmed ? new RiggedFigure(filmed, qualityFor('medium')) : createFigure(a, qualityFor('medium'))) as RiggedFigure, bones = f.model.rig.names.length * 12, poses: Pose[] = [];
    const play = (clip: AnimClip, frames: readonly number[]) => {
      a.anim = { clip, t: 0, dur: clip === 'idle' || clip === 'run' ? 0 : 0.7, seq: ++seq } as Actor['anim']; a.dead = clip === 'death';
      a.action = clip === 'idle' || clip === 'run' || a.dead ? null : ({ id: 'x', phase: 'windup', t: 0, windup: 0.3, active: 0.15, recover: 0.25, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']);
      for (let i = 1; i <= Math.max(...frames); i++) {
        a.anim.t += 1 / 60; if (a.action) { a.action.t += 1 / 60; a.action.phase = a.action.t < 0.3 ? 'windup' : a.action.t < 0.45 ? 'active' : 'recover'; } if (a.dead) a.deadT = (a.deadT ?? 0) + 1 / 60;
        if (clip === 'run') f.root.position.z += 5.5 / 60; f.update(a, 1 / 60, null);
        if (frames.includes(i)) poses.push((f as unknown as { skel: { boneMatrices: Float32Array } }).skel.boneMatrices.slice(0, bones));
      }
    };
    play('idle', [SETTLED]); if (!still) for (const [clip, frames] of MOVES) play(clip, frames);
    f.dispose(); return { idle: poses[0]!, moves: poses.slice(1) };
  } finally { Math.random = chance; }
}
/** Punkte eines Netzes in einer Haltung des ganzen Skeletts */
export function posed(g: BufferGeometry, M: Pose): Float32Array {
  const P = g.getAttribute('position').array, J = g.getAttribute('skinIndex').array, W = wide(g).getAttribute('skinWeight').array, out = new Float32Array(P.length);
  for (let v = 0; v < P.length / 3; v++) for (let k = 0; k < 4; k++) {
    const w = W[v * 4 + k]!; if (!w) continue;
    const o = J[v * 4 + k]! * 12, x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!;
    for (let a = 0; a < 3; a++) out[v * 3 + a]! += w * (M[o + a * 4]! * x + M[o + a * 4 + 1]! * y + M[o + a * 4 + 2]! * z + M[o + a * 4 + 3]!);
  }
  return out;
}
/** Blicke in Bewegung: weniger und gröber, dort fällt nur Großes auf */
export const MOVING = { cell: 0.014, yaws: 7, heights: [0.1, 0.9] };

/** In der Ferne ist ein Bildpunkt 2,5 cm groß */
const FAR_SLACK = 0.025;
export interface Found extends Gap { name: string; stage: StageName; /** größte offene Stelle in Bewegung, cm² */ moving: number; /** Dreiecke des Körpers */ tris: number; /** woran die Stelle hängt */ bone: string; /** Körper aus der Modelldatei; sonst vom Bauplan gezeichnet */ file: boolean; color: string }
export function measure(s: Subject, read: ReadClose, /** nur im Stand */ still = false, /** diese Stufe auslassen */ skip?: StageName): Found[] {
  const out: Found[] = [], stand = standOf(s, still);
  for (const [stage, g, m, own] of stagesOf(s, skip === 'close' ? null : read)) {
    if (stage === skip) continue;
    const slack = stage === 'far' ? FAR_SLACK : undefined, I = madeOrder(g), end = (g.userData.body as number | undefined) ?? I.length, gap = gapOf(posed(g, stand.idle), I, end, undefined, undefined, slack), v = gap.tri < 0 ? 0 : I[gap.tri * 3]!, c = g.getAttribute('color');
    let moving = 0; for (const M of stand.moves) scan(posed(g, M), I, end, (p) => { moving = Math.max(moving, p.area); }, { ...MOVING, ...(slack ? { slack } : {}) });
    out.push({ ...gap, moving, name: s.name, stage, tris: end / 3, file: gap.tri >= 0 && gap.tri < own, bone: m.rig.names[g.getAttribute('skinIndex').getX(v)] ?? '', color: [c.getX(v), c.getY(v), c.getZ(v)].map((x) => Math.round(Math.min(1, Math.max(0, x)) ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join('') });
  }
  return out;
}

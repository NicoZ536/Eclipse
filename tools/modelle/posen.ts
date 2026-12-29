/** Haltungen einer Figur aus dem laufenden Spielcode: alle Bewegungen, Lauf mit Kehren, Bossphasen, Stoff in Schwung. Grundlage für spannung.ts. */
import { readFile } from 'node:fs/promises';
import type { Actor, FigureLook } from '../../src/contracts/sim';
import type { AnimClip } from '../../src/contracts/ids';
import { CLASS_WEAPONS, type ClassId } from '../../src/contracts/ids';
import { createFigure, figureModel } from '../../src/render/figures';
import { IDLE_ACTOR, RiggedFigure } from '../../src/render/figures/figure';
import { bakeNow } from '../../src/render/figures/core/sculpt';
import { HERO_MODELS, MODELS } from '../../src/render/figures/models';
import { loadAllPacks } from '../../src/render/figures/packs';
import { loadAllImported } from '../../src/render/imported';
import { importedIds, importedName, heroTiers } from '../../src/render/imported/table';
import type { Grip, ModelHead } from '../../src/render/imported/format';
import { qualityFor } from '../../src/render/quality';
import type { Pose } from './spannung';
import { FILM } from './vorbild';

const DATA = new URL('../../src/render/imported/data/', import.meta.url);
/** Alles laden, was das Spiel sonst mit dem Gebiet holt; Modelldateien kommen von der Platte */
export async function loadFigures(): Promise<void> {
  const web = globalThis.fetch;
  globalThis.fetch = (async (from, init) => { const name = /\/([\w.@#-]+\.bin)(\?|$)/.exec(String(from))?.[1]; return name ? new Response(new Uint8Array(await readFile(new URL(name, DATA)))) : web(from, init); }) as typeof fetch;
  await loadAllPacks(); await loadAllImported(); globalThis.fetch = web;
}
const MATES: Record<string, string> = { c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' };
/** Figuren im Spiel, deren Körper aus dieser Datei kommt, samt Aussehen */
export function wearers(file: string): { id: string; look: FigureLook | null }[] {
  if (file in FILM) return [{ id: file, look: null }];
  const heroes = Object.keys(HERO_MODELS).flatMap((id) => Array.from({ length: 6 }, (_, tier) => tier).filter((tier) => importedName('figures', ...heroTiers(id, tier)) === file)
    .slice(0, 1).flatMap((tier) => (CLASS_WEAPONS[id as ClassId] ?? [MATES[id]]).map((weapon) => ({ id, look: { weapon, armorTier: tier, weaponTier: 2, tint: '#5a3fa0' } as unknown as FigureLook }))));
  return [...heroes, ...Object.keys(MODELS).filter((id) => !(id in HERO_MODELS) && importedName('figures', id) === file).map((id) => ({ id, look: null }))];
}
/** Darsteller des Films nach seinem Bauplan: Der Film baut ihn selbst, außerhalb des Vorrats der Figuren */
const actorOf = (id: string) => { const m = FILM[id]!(); bakeNow(m.geometry); return m; };
/** Alle Figurendateien samt den Darstellern des Films, außer den Katern: Deren Fell ist von Hand gebunden. */
export const figureFiles = () => [...new Set(importedIds('figures').map((id) => importedName('figures', id)))].filter((name) => name && !name.includes('cat_')).concat(Object.keys(FILM)).sort();

const CLIPS: AnimClip[] = ['idle', 'walk', 'run', 'sprint', 'dodge', 'attack1', 'attack2', 'attack3', 'heavy', 'thrust', 'sweep', 'slam', 'spin', 'leap', 'dash', 'cast', 'castUp', 'castGround', 'channel', 'summon', 'throw', 'bow', 'shout', 'roar', 'guard', 'parry', 'hit', 'stagger', 'stun', 'revive', 'interact', 'spawn', 'victory'];
const SPEED: Partial<Record<AnimClip, number>> = { walk: 2, run: 5.5, sprint: 7.5, dodge: 8 };
/** Bossphasen und die Lagen der Bewohner */
const folkOf = (id: string) => (id.startsWith('npc_') ? ['', 'freed', 'home', 'caged'] : ['']);

/** Haltungen aller Träger einer Datei in der Knochenfolge der Datei, dazu die Lage dieser Knochen im Skelett */
export function posesOf(file: string, head: Pick<ModelHead, 'bones'>, /** nur diese Bewegungen, ohne Bossphasen und Lagen der Bewohner */ brief?: readonly AnimClip[], /** dazu jede eigene Fähigkeit eines Gegners mit ihren echten Zeiten (vorher `src/sim/content` laden) */ own?: (id: string) => readonly { id: string; anim: AnimClip; windup: number; active: number; recover: number }[]): { poses: Pose[]; rig: Float32Array } {
  const poses: Pose[] = []; let rig = new Float32Array(0), seed = 7; const chance = Math.random; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try {
    for (const { id, look } of brief ? wearers(file).slice(0, 1) : wearers(file)) for (const phase of brief ? [1] : [1, 3]) for (const folk of brief ? [''] : folkOf(id)) {
      const boss = !id.startsWith('npc_') && !id.startsWith('film_') && !look, a = { ...IDLE_ACTOR, mem: { ...(IDLE_ACTOR as { mem?: object }).mem, ...(folk ? { folk } : {}) }, kind: look ? 'player' : 'enemy', defId: id, look, stats: { maxHp: 100 }, hp: 100, boss: boss ? { id, phase, phases: 3, transition: 0 } : null } as unknown as Actor;
      if (phase > 1 && !boss) continue;
      const f = (id in FILM ? new RiggedFigure(actorOf(id), qualityFor('medium')) : createFigure(a, qualityFor('medium'))) as unknown as { model: { rig: { names: string[]; pos: ArrayLike<number> } }; skel: { boneMatrices: Float32Array }; root: { position: { set(x: number, y: number, z: number): void }; rotation: { y: number } }; update(a: Actor, dt: number, s: null): void; dispose(): void };
      const names = f.model.rig.names, at = head.bones!.map((name) => names.indexOf(name)); if (at.some((b) => b < 0)) { f.dispose(); continue; }
      if (!rig.length) rig = Float32Array.from(at.flatMap((b) => [0, 1, 2].map((k) => f.model.rig.pos[b * 3 + k]!)));
      let seq = 1, x = 0, z = 0, yaw = 0;
      for (const clip of folk ? (['idle', 'walk', 'interact'] as const) : phase > 1 ? (['idle', 'run', 'heavy', 'cast'] as const) : brief ?? ([...CLIPS, 'downed', 'death'] as const)) {
        const loop = clip === 'idle' || clip in SPEED, last = clip === 'idle' && folk ? 420 : clip in SPEED && clip !== 'dodge' ? 96 : clip === 'idle' ? 150 : 48, every = clip === 'idle' ? 30 : loop ? 8 : 9;
        a.anim = { clip, t: 0, dur: loop && clip !== 'dodge' ? 0 : 0.7, seq: ++seq } as Actor['anim']; a.dead = clip === 'death'; (a as { downed: boolean }).downed = clip === 'downed';
        a.action = loop || a.dead || clip === 'downed' ? null : ({ id: 'x', phase: 'windup', t: 0, windup: 0.3, active: 0.15, recover: 0.25, aim: yaw, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']);
        for (let i = 1; i <= last; i++) {
          a.anim.t += 1 / 60; if (a.action) { a.action.t += 1 / 60; a.action.phase = a.action.t < 0.3 ? 'windup' : a.action.t < 0.45 ? 'active' : 'recover'; }
          if (SPEED[clip] && clip !== 'dodge') yaw += (i > 48 ? 3.2 : 0) / 60; const v = SPEED[clip] ?? 0; x += (Math.sin(yaw) * v) / 60; z += (Math.cos(yaw) * v) / 60; a.facing = yaw;
          f.root.position.set(x, 0, z); f.root.rotation.y = yaw; f.update(a, 1 / 60, null);
          if (i % every) continue;
          const M = f.skel.boneMatrices, pose = new Float32Array(at.length * 12); at.forEach((b, j) => pose.set(M.subarray(b * 12, b * 12 + 12), j * 12)); poses.push(pose);
        }
      }
      for (const d of phase === 1 && !folk && own ? own(id) : []) {
        const end = d.windup + d.active + d.recover; a.dead = false; (a as { downed: boolean }).downed = false; a.anim = { clip: d.anim, t: 0, dur: end, seq: ++seq } as Actor['anim'];
        a.action = { id: d.id, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: yaw, aimX: x, aimZ: z + 3, targetId: 0, hit: 0 } as unknown as Actor['action'];
        for (let i = 1; i <= Math.min(end, 5) * 60; i++) {
          a.anim.t += 1 / 60; a.action!.t += 1 / 60; const t = a.action!.t; a.action!.phase = t < d.windup ? 'windup' : t < d.windup + d.active ? 'active' : 'recover'; f.update(a, 1 / 60, null); if (i % (Math.abs(t - d.windup) < 0.2 ? 4 : 12)) continue;
          const M = f.skel.boneMatrices, pose = new Float32Array(at.length * 12); at.forEach((b, j) => pose.set(M.subarray(b * 12, b * 12 + 12), j * 12)); poses.push(pose);
        }
      }
      f.dispose();
    }
  } finally { Math.random = chance; }
  return { poses, rig };
}

/** Fertige Figur, wie sie im Spiel steht (Nahansicht) */
export function modelOf(id: string, look: FigureLook | null) { const m = id in FILM ? actorOf(id) : figureModel(id, look, 1); bakeNow(m.geometry); return m; }
/** Skelett der ersten Figur, die diese Datei trägt */
export function rigOf(file: string) { const first = wearers(file)[0]; return first ? (first.id in FILM ? actorOf(first.id) : figureModel(first.id, first.look, 1)).rig : null; }
/** Elternknochen darin */
export function skeletonOf(file: string): ((bone: string) => string | null) | null {
  const rig = rigOf(file); if (!rig) return null;
  return (bone) => { const p = rig.has(bone) ? rig.parent[rig.id(bone)]! : -1; return p < 0 ? null : rig.names[p]!; };
}

/** Was die Hände einer Figur halten: Faust um einen Stiel, sonst locker. Beidhändige Stile greifen mit beiden. */
export function gripsOf(file: string): { grip: Record<'L' | 'R', Grip | 'flat'>; at: (bone: string) => [number, number, number] } | null {
  const grip: Record<'L' | 'R', Grip | 'flat'> = { L: 'soft', R: 'soft' }; let at: ((bone: string) => [number, number, number]) | null = null;
  for (const { id, look } of wearers(file)) {
    const m = id in FILM ? actorOf(id) : figureModel(id, look, 1); if (m.rig.kind !== 'biped') return null; bakeNow(m.geometry); at ??= (bone) => m.rig.at(bone);
    if (m.style === 'great' || m.style === 'maul') grip.L = grip.R = 'fist'; const P = m.geometry.getAttribute('position'), J = m.geometry.getAttribute('skinIndex');
    for (const side of ['L', 'R'] as const) { // ein Stiel: Fläche dicht um die Achse des Waffenknochens, vor und hinter der Hand
      const b = m.rig.id('wpn' + side), [x, y, z] = m.rig.at('wpn' + side); let front = 0, back = 0;
      for (let i = 0; i < P.count; i++) if (J.getX(i) === b && Math.hypot(P.getX(i) - x, P.getY(i) - y) < 0.05) { const d = P.getZ(i) - z; if (d > 0.04 && d < 0.6) front++; if (d < -0.015 && d > -1.2) back++; }
      if (front && back) grip[side] = 'fist'; else if (m.style === 'claw') grip[side] = 'flat'; // Klauen bleiben gespreizt
    }
  }
  return at && { grip, at };
}

/** Gemeinsame Prüfungen für Figurenmodelle: Geometrie, Gewichte, Dreiecksgrenzen, alle Clips. */
import './packs.all';
import { describe, expect, it } from 'vitest';
import type { AnimClip, EnemyId } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { CAPTAIN_IDS, SMITH_IDS, CLASS_IDS, CLASS_WEAPONS, MIDBOSS_IDS, SEA_BOSS_IDS } from '../src/contracts/ids';
import { qualityFor } from '../src/render/quality';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { HERO_MODELS, MODELS } from '../src/render/figures/models';
import * as THREE from 'three';

const CLIPS: AnimClip[] = ['idle', 'walk', 'run', 'sprint', 'dodge', 'attack1', 'attack2', 'attack3', 'heavy', 'thrust', 'sweep', 'slam', 'spin', 'leap', 'dash', 'cast', 'castUp', 'castGround', 'channel', 'summon', 'throw', 'bow', 'shout', 'roar', 'guard', 'parry', 'hit', 'stagger', 'stun', 'downed', 'death', 'revive', 'interact', 'spawn', 'victory'];
const BOSSES = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'snow_warden', 'cloth_weaver', 'house_steward', 'councilman', 'town_crier', 'mill_warden', 'lodge_warden', 'archive_warden', 'belfry_warden', 'bath_warden', 'boat_warden', 'forge_warden', 'kiln_warden', 'light_keeper', 'chain_marshal', ...SEA_BOSS_IDS, 'fleet_captain', ...CAPTAIN_IDS, ...SMITH_IDS] as string[];
const PHASED = new Set<string>(CLIPS.slice(CLIPS.indexOf('attack1'), CLIPS.indexOf('guard')).concat('parry'));
const look = (weapon: string, armorTier = 2, weaponTier = 2) => ({ weapon, armorTier, weaponTier, tint: '#5a3fa0' }) as never;

function check(id: string, l: ReturnType<typeof look> | null, max: number) {
  const m = figureModel(id, l, 1), g = m.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color'), w = g.getAttribute('skinWeight'), si = g.getAttribute('skinIndex'); const bones = m.rig.names.length;
  expect(bones, 'Knochenzahl').toBeLessThan(256); const tris = (g.userData.body as number) / 3; expect(tris, `Dreiecke ${id}`).toBeLessThan(max); expect(tris).toBeGreaterThan(300);
  let bad = 0; for (let i = 0; i < p.count; i++) { if (![p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), c.getX(i)].every(Number.isFinite)) bad++; const s = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i); if (Math.abs(s - 1) > 0.01) bad++; if (Math.max(si.getX(i), si.getY(i), si.getZ(i), si.getW(i)) >= bones) bad++; } expect(bad, `fehlerhafte Vertices ${id}`).toBe(0);
}
/** Spielt jeden Clip ab und prüft alle Knochenlagen auf gültige, begrenzte Werte. */
function animate(id: string, l: ReturnType<typeof look> | null) {
  const boss = BOSSES.includes(id), a = { ...IDLE_ACTOR, kind: id in HERO_MODELS ? 'player' : 'enemy', defId: id as EnemyId, look: l, stats: { maxHp: 100 }, hp: 100, boss: boss ? { id, phase: 2, phases: 3, transition: 0 } : null, midboss: MIDBOSS_IDS.includes(id as never) ? { id, phase: 2, phases: 2, transition: 0 } : undefined } as unknown as Actor, f = createFigure(a, qualityFor('high')), S = (f as unknown as { S: { p: THREE.Vector3[]; q: THREE.Quaternion[] } }).S, limit = figureModel(id, l).height * 5; let seq = 0;
  for (const clip of CLIPS) {
    a.dead = clip === 'death'; a.downed = clip === 'downed'; a.anim = { clip, t: 0, dur: 0.8, seq: ++seq }; a.action = PHASED.has(clip) ? ({ id: 't', phase: 'windup', t: 0, windup: 0.3, active: 0.15, recover: 0.35, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as Actor['action']) : null;
    for (let i = 0; i < 50; i++) { a.anim.t += 1 / 60; if (clip === 'run') f.root.position.z += 0.08; f.update(a, 1 / 60, null); }
    for (let i = 0; i < S.p.length; i++) { const p = S.p[i]!, q = S.q[i]!; if (!(Number.isFinite(p.x + p.y + p.z + q.x + q.y + q.z + q.w) && p.length() < limit && Math.abs(q.length() - 1) < 0.01)) throw new Error(`${id}/${clip}: Knochen ${figureModel(id, l).rig.names[i]} ungültig (${p.toArray().map((v) => v.toFixed(2))}, |q|=${q.length().toFixed(3)})`); }
  }
  for (const s of ['hand', 'offhand', 'weaponTip', 'chest', 'head'] as const) expect(f.socket(s, new THREE.Vector3()).length()).toBeLessThan(200); f.dispose();
}
const COMPANION: Record<string, string> = { c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' };
export const isBoss = (id: string) => BOSSES.includes(id) || id === 'mirror_image' || id === 'twin_image';
export function testHeroes(ids: string[]) { describe('Helden', () => { for (const id of ids) { const ws = CLASS_IDS.includes(id as never) ? CLASS_WEAPONS[id as (typeof CLASS_IDS)[number]] : [COMPANION[id]!]; for (const w of ws) it(`${id}: ${w}`, () => { for (const t of [0, 3, 5]) check(id, look(w, t, t), 17000); animate(id, look(w)); }, 60000); } }); }
export function testModels(ids: string[]) { describe('Figuren', () => { for (const id of ids) it(`${id}: Geometrie und Clips`, () => { check(id, null, isBoss(id) ? 26000 : id.startsWith('npc_cat_') ? 55000 /* nur beim Streicheln, die Kamera ist dann auf gut einen Meter heran und zeigt sonst fast nichts; im Spiel gilt die Grenze in figures.cats */ : id.startsWith('npc_') || MIDBOSS_IDS.includes(id as never) /* steht immer allein im Feld */ ? 15000 : 9500); animate(id, null); }, 60000); }); }
export { HERO_MODELS, MODELS };

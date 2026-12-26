/** Die Zielanzeige verspricht, was die Simulation hält: Jede gezielte Fähigkeit wird gewirkt und mit ihrer gezeichneten Fläche verglichen. */
import { describe, expect, it } from 'vitest';
import type { AbilityDef } from '../src/contracts/defs';
import { CLASS_IDS } from '../src/contracts/ids';
import type { ClassId } from '../src/contracts/ids';
import type { Projectile, Zone } from '../src/contracts/sim';
import { angleDiff } from '../src/core/math';
import { alongDrag } from '../src/input/targeting';
import { aimParts, type AimPart } from '../src/render/fx/aimShapes';
import { openWay } from '../src/render/fx/aim';
import { tryCast } from '../src/sim/combat/actions';
import { shapeHits } from '../src/sim/combat/shapes';
import { Abilities, Classes } from '../src/sim/registry';
import { run, setupFor, world } from './helpers';

const chain = (first: string) => { const out: string[] = []; for (let id: string | undefined = first; id && !out.includes(id); id = Abilities.get(id).next) out.push(id); return out; };
const SPECIALS = ['sp_firebomb', 'sp_smoke', 'sp_frostflask', 'sp_lantern', 'sp_mirror'];
const aimed = (c: ClassId) => { const d = Classes.get(c); return [...d.weapons.flatMap((w) => [...chain(w.light), w.heavy].map((id) => ({ id, weapon: w.type }))), ...[...d.abilities, ...d.ultimates].map((a) => ({ id: a.id, weapon: d.weapons[0]!.type })), ...(c === 'guardian' ? SPECIALS.map((id) => ({ id, weapon: d.weapons[0]!.type })) : [])].filter((a) => Abilities.get(a.id).aim !== 'self'); };
const DIR = 0.7, FAR = 5;
/** Karte ohne Hindernisse, damit nur die Fähigkeit selbst zählt */
const worlds = new Map<string, ReturnType<typeof world>>();
function bare(cls: ClassId, weapon: string) {
  const key = cls + weapon; let o = worlds.get(key); if (!o) { worlds.set(key, (o = world({ cls, empty: true, setup: { ...setupFor(cls), weapon: weapon as never } }))); o.w.map.props.length = 0; }
  const { w, p } = o; for (const a of [...w.state.actors]) if (a !== p) w.removeActor(a.id); for (const k of ['spawnProjectile', 'spawnZone', 'damage'] as const) delete (w as Partial<typeof w>)[k];
  w.map.solid.fill(0); w.map.fill.fill(0); w.state.gates.length = 0; w.state.projectiles = []; w.state.zones = []; w.drain(); Object.assign(p, { x: w.map.w / 2, px: w.map.w / 2, z: w.map.h / 2, pz: w.map.h / 2, kx: 0, kz: 0, y: 0, action: null, cooldowns: {}, statuses: [], stamina: 100, ult: 100, energy: 500, facing: 0 }); p.stats.maxEnergy = 500; p.mem.lunge = p.mem.dash = undefined; return { w, p };
}
const inside = (parts: AimPart[], x: number, z: number, dir: number, far: number, tx: number, tz: number, r: number) => parts.some((q) => {
  const rot = dir + (q.turn ?? 0), s = q.side ?? 0, on = q.ahead ?? 0, bx = (q.at ? x + Math.sin(dir) * far : x + Math.sin(rot) * on) + Math.cos(rot) * s, bz = (q.at ? z + Math.cos(dir) * far : z + Math.cos(rot) * on) - Math.sin(rot) * s; return shapeHits(q.shape, bx, bz, rot, tx, tz, r);
});

describe('Zielform = Wirkung', () => {
  it('kennt alle vier Klassen', () => expect(CLASS_IDS.flatMap(aimed).length).toBeGreaterThan(60));
  for (const cls of CLASS_IDS) for (const { id, weapon } of aimed(cls)) {
    const d: AbilityDef = Abilities.get(id); if (d.aim === 'target') continue;
    it(`${cls}: ${id}`, () => {
      const { w, p } = bare(cls, weapon), x = p.x, z = p.z, far = Math.min(FAR, d.range), shots: Projectile[] = [], zones: Zone[] = [], parts = aimParts(d, p);
      const fire = w.spawnProjectile.bind(w), lay = w.spawnZone.bind(w); w.spawnProjectile = (o) => { const q = fire(o); shots.push({ ...q }); return q; }; w.spawnZone = (o) => { const q = lay(o); zones.push({ ...q }); return q; };
      expect(tryCast(w, p, id, x + Math.sin(DIR) * far, z + Math.cos(DIR) * far, 0)).toBe(true); run(w, d.windup + d.active + 0.3);
      expect(parts.length).toBeGreaterThan(0);
      if (shots.length && id !== 'arcane_missiles') {
        // Jedes Geschoss fliegt vollständig in einer gezeichneten Bahn, und keine Bahn ist länger als der Flug
        for (const q of shots) {
          const reach = q.life * q.speed, side = (q.x - x) * Math.cos(q.dir) - (q.z - z) * Math.sin(q.dir), lane = parts.find((l) => l.shape.k === 'rect' && Math.abs(angleDiff(DIR + (l.turn ?? 0), q.dir)) < 0.01 && Math.abs((l.side ?? 0) - side) + q.radius <= l.shape.w / 2 + 0.011);
          expect(lane, `Bahn für Geschoss ${q.look} (${side.toFixed(2)})`).toBeTruthy(); if (lane?.shape.k === 'rect') { expect(lane.shape.l).toBeCloseTo(reach + 0.4, 1); expect(lane.burst ?? 0).toBe((q.mem.explode as { r: number } | undefined)?.r ?? 0); }
        }
        for (const l of parts) if (l.shape.k === 'rect') { const width = l.shape.w, own = shots.filter((q) => Math.abs(angleDiff(DIR + (l.turn ?? 0), q.dir)) < 0.01).map((q) => (q.x - x) * Math.cos(q.dir) - (q.z - z) * Math.sin(q.dir)); expect(Math.max(...own) - Math.min(...own) + shots[0]!.radius * 2, 'Bahn nicht breiter als die Geschosse').toBeCloseTo(width, 1); }
      }
      if (d.aim === 'point' && zones.length) { const big = Math.max(...zones.map((q) => (q.shape.k === 'circle' ? q.shape.r : 0))), disc = parts[0]!.shape; if (disc.k === 'circle' && id !== 'shadow_snare' && id !== 'spirit_guardian') expect(disc.r).toBeCloseTo(big, 1); }
    });
  }
  // Was ohne Geschoss trifft: ein Gegner je Stelle, getroffen wird genau, wer in der Fläche steht (am Rand gilt eine Handbreit Spielraum)
  for (const [cls, id] of [['guardian', 'shield_bash'], ['guardian', 'earthsplitter'], ['guardian', 'iron_charge'], ['guardian', 'judgement_leap'], ['shade', 'deathblades'], ['soulcaller', 'lament'], ['soulcaller', 'spirit_guardian'], ['soulcaller', 'grave_grasp'], ['guardian', 'greatsword_h'], ['guardian', 'hammer_l1'], ['guardian', 'hammer_l3'], ['shade', 'daggers_h'], ['shade', 'shortsword_l1'], ['arcanist', 'staff_h'], ['soulcaller', 'cursedbook_h']] as [ClassId, string][])
    it(`getroffen wird, wer in der Fläche steht: ${id}`, () => {
      const d = Abilities.get(id), wrong: string[] = []; let hits = 0;
      for (let r = 1.2; r < 11; r += 0.8) for (const off of [0, 0.35, 0.7, 1.1, 1.7, 2.6, -0.7, -1.4]) {
        if (d.lunge && Math.abs(off) > 0 && Math.abs(off) < 0.65) continue; // dort dreht die Nahkampfhilfe ein
        const { w, p } = bare(cls, d.weapon ?? Classes.get(cls).weapons[0]!.type), x = p.x, z = p.z, far = Math.min(FAR, d.range), dir = DIR + off, e = w.spawnEnemy('training_dummy', x + Math.sin(dir) * r, z + Math.cos(dir) * r, {}); e.statuses = []; const ex = e.x, ez = e.z, parts = aimParts(d, p);
        let hit = false; const hurt = w.damage.bind(w); w.damage = (s, t, o) => { if (t === e && s === p) hit = true; return hurt(s, t, o); }; tryCast(w, p, id, x + Math.sin(DIR) * far, z + Math.cos(DIR) * far, 0); run(w, d.windup + d.active + 0.1); if (hit) hits++;
        const sure = inside(parts, x, z, DIR, far, ex, ez, e.radius - 0.55), maybe = inside(parts, x, z, DIR, far, ex, ez, e.radius + 0.55); if ((sure && !hit) || (hit && !maybe && !(d.lunge && r < 2.1) /* streift beim Vorstoß, wer dicht neben dem Helden steht */)) wrong.push(`${r.toFixed(1)} m, ${off}: ${hit ? 'getroffen' : 'verfehlt'}`);
      }
      expect(wrong).toEqual([]); expect(hits).toBeGreaterThan(0);
    });
});

describe('Zielhilfe beim Ziehen', () => {
  it('meint den Gegner in Zielrichtung, nicht den nächstbesten daneben', () => {
    const { w, p } = bare('guardian', 'hammer'), near = w.spawnEnemy('training_dummy', p.x + Math.sin(0.5) * 1.8, p.z + Math.cos(0.5) * 1.8, {}), meant = w.spawnEnemy('training_dummy', p.x, p.z + 2.8, {}); near.statuses = []; meant.statuses = [];
    const q = { actors: w.state.actors, me: p, mode: 'smart' as const, map: w.map, dirX: 0, dirZ: 0, current: 0 }, d = Abilities.get('hammer_l1'); expect(alongDrag(d, 0, 1, q)).toBe(meant.id); expect(alongDrag(d, 0, -1, q)).toBe(0);
    tryCast(w, p, 'hammer_l1', p.x, p.z + 3, meant.id); expect(Math.abs(p.facing)).toBeLessThan(0.05);
  });
});

describe('Bahn endet an der Wand', () => {
  it('Mauer kürzt, Wasser nicht', () => {
    const { w, p } = bare('arcanist', 'staff'), wall = (fill: number) => { const cz = Math.floor(p.z) + 5; for (let cx = 0; cx < w.map.w; cx++) { w.map.solid[cz * w.map.w + cx] = 1; w.map.fill[cz * w.map.w + cx] = fill; } }, s = { map: w.map, state: w.state };
    expect(openWay(s, p.x, p.z, 0, 12)).toBe(12); wall(1); expect(openWay(s, p.x, p.z, 0, 12)).toBe(12); wall(3); const l = openWay(s, p.x, p.z, 0, 12); expect(l).toBeGreaterThan(3.9); expect(l).toBeLessThan(5.3);
  });
});

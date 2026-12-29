/** Bosse und Zwischengegner im Kampf: Wo ein Schlag trifft, war vorher eine Warnfläche zu sehen. Ein Netz aus Fühlern steht in der ganzen Arena, jede Fähigkeit kommt in jeder Phase dran. */
import { describe, expect, it } from 'vitest';
import type { Actor, Shape, Zone } from '../src/contracts/sim';
import type { EnemyId, RegionId } from '../src/contracts/ids';
import { BOSS_IDS, MIDBOSS_IDS, MINI_BOSS_IDS } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { Abilities, Enemies } from '../src/sim/registry';
import { tryCast } from '../src/sim/combat/actions';
import { shapeHits } from '../src/sim/combat/shapes';
import { warnShapes } from '../src/render/fx/telegraphs';
import { arenaWorld, hero } from './ai.bot';

const REGION: Partial<Record<EnemyId, RegionId>> = { hollow_stag: 'woods', drowned_oracle: 'sanctum', ash_tyrant: 'ashlands', eclipse_heart: 'citadel', frost_nurse: 'frostcrown', snow_warden: 'frostcrown', light_keeper: 'lightsands', house_steward: 'morningland', cloth_weaver: 'morningland' };
const LORDS: EnemyId[] = [...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS];
const R = 0.45, /** so weit darf ein Treffer über den gezeichneten Rand reichen */ SLACK = 0.35;
interface Seen { s: Shape; x: number; z: number; rot: number }
type Probe = Actor & { probe: true; last: number };

/** Fühler stehen in keinem Verzeichnis: Nur Abfragen nach Flächen sehen sie, die Bosse nicht. */
function probes(w: World, like: Actor): Probe[] {
  const l: Probe[] = [], c = w.map.arena!; for (let x = -16; x <= 16; x += 1.3) for (let z = -16; z <= 16; z += 1.3) if (Math.hypot(x, z) < 16.4) l.push(Object.assign(Object.create(like) as Probe, { id: -1 - l.length, kind: 'summon', team: 'heroes', x: c.x + x, z: c.z + z, radius: R, statuses: [], action: null, probe: true, last: -9 }));
  const { query, status, push } = w; w.query = (x, z, r, f) => { const out = query.call(w, x, z, r, f); for (const o of l) if (Math.hypot(o.x - x, o.z - z) <= r + R && (!f || f(o))) out.push(o); return out; };
  w.status = (t, ...rest) => { if (!('probe' in t)) status.call(w, t, ...rest); }; w.push = (t, ...rest) => { if (!('probe' in t)) push.call(w, t, ...rest); }; return l;
}
/** Hieb ohne Sprung, dessen Fläche gerade angesagt ist, und wen er trifft */ interface Blow { id: string; s: Seen[]; hit: Set<number> }
/** Spielt eine Phase, in der jede Fähigkeit mindestens zweimal kommt; meldet Treffer außerhalb aller Warnflächen und Hiebe, die in ihrer Fläche nicht treffen. `party`: Helden, die mitkämpfen */
function audit(id: EnemyId, phase: number, party = 1) {
  const def = Enemies.get(id), w = arenaWorld({ region: REGION[id] ?? 'valtheris', seed: 3 + phase, r: 17 }), p = hero(w, 'guardian', 20), c = w.map.arena!, a = w.spawnEnemy(id, c.x, c.z - 4, { level: 20, roomId: 0 }); if (def.boss) w.state.run.bossId = a.id; a.mem.threat = {}; const others = (['shade', 'arcanist', 'soulcaller'] as const).slice(0, party - 1).map((cls) => hero(w, cls, 20)), group = [p, ...others];
  const field = probes(w, p), anchor = new Map<number, { x: number; z: number }>(), bad = new Set<string>(), cast = new Set<string>(), idle = new Set<string>(); let blow: Blow | null = null, seen: Seen[] = [], hits = 0, next = 0; const { damage } = w;
  w.damage = (src, t, s) => {
    if (!('probe' in t)) return group.includes(t) ? 0 : damage.call(w, src, t, s); if (!src || src.team === 'heroes' || Math.hypot(t.x - src.x, t.z - src.z) < src.radius + R - 0.1 /* hier steht der Boss selbst */) return 0; hits++; if (blow && src === a && a.action?.id === blow.id) blow.hit.add(t.id);
    if (w.state.time - (t as Probe).last > 0.12 && !seen.some((v) => shapeHits(v.s, v.x, v.z, v.rot, t.x, t.z, R + SLACK))) bad.add(`${src.defId} ${src.action?.id ?? '-'} bei ${Math.hypot(t.x - src.x, t.z - src.z).toFixed(1)} m`); return 1;
  };
  for (let i = 0; i < 60 * (10 + 7 * def.abilities.length); i++) {
    const an = i / 700, d = 5 + 3 * Math.sin(i / 400); p.hp = p.stats.maxHp; p.x = p.px = a.x + Math.sin(an) * d; p.z = p.pz = a.z + Math.cos(an) * d; const far = Math.hypot(p.x - c.x, p.z - c.z); if (far > 15) { p.x = p.px = c.x + ((p.x - c.x) / far) * 15; p.z = p.pz = c.z + ((p.z - c.z) / far) * 15; }
    others.forEach((h, k) => { const at = an + 1.6 * (k + 1); h.hp = h.stats.maxHp; h.x = h.px = c.x + Math.sin(at) * 9; h.z = h.pz = c.z + Math.cos(at) * 9; });
    if (a.boss) { a.mem.next = 1e9; const at = a.boss.phase - 1; if (i > 200) a.hp = a.stats.maxHp * (a.boss.phase < phase ? def.boss!.phases[at]! - (a.mem.transEnd ? 0 : 0.01) : (def.boss!.phases[at] ?? 0.05) + 0.03); } else { a.hp = a.stats.maxHp * (phase > 1 && i > 200 ? 0.45 : 1); }
    if (i > 420 * phase && !a.action && i % 24 === 0 && !a.mem.transEnd) { const what = def.abilities[next % def.abilities.length]!; a.cooldowns = {}; a.energy = 999; if (tryCast(w, a, what, p.x, p.z, p.id)) next++; }
    w.step(); for (const e of w.drain()) if (e.type === 'cast' && e.phase === 'active' && e.actorId === a.id) cast.add(e.ability);
    seen = w.state.zones.filter((z: Zone) => z.team === 'foes').map((z) => ({ s: z.shape, x: z.x, z: z.z, rot: z.rot }));
    for (const f of w.state.actors) { const act = f.action, q = act && f.team === 'foes' && !f.dead && act.phase !== 'recover' ? Abilities.find(act.id) : undefined; if (!q) continue; if (act!.phase === 'windup' || !anchor.has(f.id)) anchor.set(f.id, { x: f.x, z: f.z }); const from = q.lunge ? anchor.get(f.id)! : f, aim = act!.aim; for (const o of warnShapes(q)) seen.push({ s: o.shape, rot: aim, x: o.aim ? act!.aimX : from.x + Math.sin(aim) * o.ahead, z: o.aim ? act!.aimZ : from.z + Math.cos(aim) * o.ahead }); }
    { const act = a.action, q = act ? Abilities.find(act.id) : undefined;
      if (act?.phase === 'windup' && q?.hits?.length && !q.lunge && !q.hits.some((h) => h.origin === 'aim')) blow = { id: q.id, hit: new Set(), s: warnShapes(q).map((v) => ({ s: v.shape, rot: act.aim, x: a.x, z: a.z })) };
      else if (blow && (act?.id !== blow.id || act.phase === 'recover')) { const b = blow, inside = field.filter((o) => Math.hypot(o.x - b.s[0]!.x, o.z - b.s[0]!.z) > a.radius + R + 0.3 /* dichter steht der Boss selbst */ && Math.hypot(o.x - c.x, o.z - c.z) < 14 && b.s.some((v) => shapeHits(v.s, v.x, v.z, v.rot, o.x, o.z, 0))); if (inside.length > 2 && inside.filter((o) => b.hit.has(o.id)).length < inside.length * 0.8) idle.add(b.id); blow = null; } }
    for (const o of field) if (seen.some((v) => shapeHits(v.s, v.x, v.z, v.rot, o.x, o.z, R + 0.04))) o.last = w.state.time;
  }
  return { bad: [...bad], idle: [...idle], cast, hits };
}

/** auf mehrere Testdateien verteilt */
export function checkWarnings(part: number, of: number): void {
  describe.each(LORDS.filter((_, i) => i % of === part))('%s', (id) => {
    it('trifft nur, wo er es angekündigt hat', () => {
      const def = Enemies.get(id), last = def.boss ? def.boss.phases.length + 1 : 2, done = new Set<string>();
      for (let phase = 1; phase <= last; phase++) { const r = audit(id, phase); expect(r.bad, `Phase ${phase}`).toEqual([]); expect(r.idle, `Phase ${phase}, trifft in der eigenen Fläche nicht`).toEqual([]); expect(r.hits, `Phase ${phase}`).toBeGreaterThan(100); for (const x of r.cast) done.add(x); }
      expect(def.abilities.filter((x) => !done.has(x)), 'nie ausgelöst').toEqual([]);
    });
    it('auch zu viert, in der letzten Phase', () => { const def = Enemies.get(id), r = audit(id, def.boss ? def.boss.phases.length + 1 : 2, 4); expect(r.bad).toEqual([]); expect(r.idle).toEqual([]); });
  });
}

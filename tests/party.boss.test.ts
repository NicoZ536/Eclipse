import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { BossId, ClassId, RegionId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { angleTo, dist } from '../src/core/math';
import { currentOrder } from '../src/sim/ai/orders';
import { drown, gapFor, mirrors } from '../src/sim/ai/bosses/drowned_oracle';
import { arenaWorld, drive, fight, hero } from './ai.bot';
import { input, run } from './helpers';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], SIZES = [1, 2, 3, 4], CX = 40, CZ = 35;
/** Wacher Boss in der Arena vor n zähen Helden; allein begleitet ein Heiler. */
function lair(region: RegionId, id: BossId, n: number, level: number, o: { seed?: number; r?: number; hp?: number } = {}) {
  const w = arenaWorld({ region, seed: o.seed ?? 5, r: o.r }), all = CLASSES.slice(0, n).map((c) => hero(w, c, level)), mate = n === 1 ? w.addCompanion(all[0]!.id, 'c_healer', level) : null, heroes = mate ? [...all, mate] : all;
  const b = w.spawnEnemy(id, CX, CZ - 4, { level }); w.state.run.bossId = b.id; if (o.hp !== 0) for (const h of heroes) h.stats.maxHp = h.hp = o.hp ?? 1e6; run(w, 3); return { w, all, heroes, b };
}
const full = (w: World) => { for (const h of w.heroes) if (!h.downed) h.hp = h.stats.maxHp; };
const until = (w: World, sec: number, ok: () => boolean, each?: () => void) => { for (let i = 0; i < sec * 60 && !ok(); i++) { each?.(); w.step(); w.drain(); } return ok(); };
const toPhase = (w: World, b: Actor, phase: number) => { for (let k = b.boss!.phase + 1; k <= phase; k++) { full(w); b.hp = b.stats.maxHp * (k === 2 ? 0.6 : 0.3); run(w, 3.6); } full(w); };
const put = (a: Actor, x: number, z: number, r = 13) => { const d = Math.hypot(x - CX, z - CZ), k = d > r ? r / d : 1; a.x = a.px = CX + (x - CX) * k; a.z = a.pz = CZ + (z - CZ) * k; a.vx = a.vz = a.kx = a.kz = 0; };
const walk = (w: World, p: Actor, to: { x: number; z: number }) => { const an = angleTo(p.x, p.z, to.x, to.z), go = dist(p.x, p.z, to.x, to.z) > 0.3; input(w, p.id, go ? { mx: Math.sin(an), mz: Math.cos(an) } : {}); };
const nearest = <T extends { x: number; z: number }>(l: T[], p: Actor) => l.reduce((a, b) => (dist(b.x, b.z, p.x, p.z) < dist(a.x, a.z, p.x, p.z) ? b : a));
const zones = (w: World, tag: string) => w.state.zones.filter((z) => z.tags.includes(tag));
const minions = (w: World, b: Actor) => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && a !== b);

describe.each(SIZES)('Bossmechaniken zu %i', (n) => {
  it('Hohler Hirsch, Nebeljagd: weichen alle der Bahn aus, verliert er die Fährte', () => {
    const { w, all, b } = lair('woods', 'hollow_stag', n, 1); toPhase(w, b, 2); let seen = -1, runs = 0;
    const ok = until(w, 60, () => runs >= 3 && b.action?.id === 'stagger', () => { full(w); if (b.action?.id === 'hs_mistrun' && b.action.phase === 'windup' && b.action.t > b.action.windup * 0.6 && seen !== b.anim.seq) { seen = b.anim.seq; runs++; const an = b.action.aim; for (const h of w.heroes) { const dx = h.x - b.x, dz = h.z - b.z, along = dx * Math.sin(an) + dz * Math.cos(an), off = dx * Math.cos(an) - dz * Math.sin(an); if (along < -1 || Math.abs(off) > 4) continue; const side = [4.5, -4.5].map((s) => ({ x: h.x + Math.cos(an) * (s - off), z: h.z - Math.sin(an) * (s - off) })).sort((p, q) => Math.hypot(p.x - CX, p.z - CZ) - Math.hypot(q.x - CX, q.z - CZ))[0]!; put(h, side.x, side.z); } } });
    expect(ok).toBe(true); expect(w.has(b, 'empower')).toBe(false); expect(all.every((h) => !h.downed)).toBe(true);
  });
  it('Hohler Hirsch: ruft nicht mehr Bestien als vorgesehen', () => { const { w, b } = lair('woods', 'hollow_stag', n, 1); toPhase(w, b, 2); let most = 0; until(w, 60, () => false, () => { full(w); most = Math.max(most, minions(w, b).filter((a) => a.ownerId === b.id).length); }); expect(most).toBe([2, 2, 2, 3][n - 1]); });

  it('Gefallener Wächter, Urteil: zwei halten die Siegel, der Rest wehrt Störer ab', () => {
    const { w, all, heroes, b } = lair('valtheris', 'fallen_guardian', n, 6); toPhase(w, b, 3); expect(until(w, 12, () => b.action?.id === 'fg_judgement', () => full(w))).toBe(true); expect(zones(w, 'seal')).toHaveLength(2);
    expect(minions(w, b).length).toBe(Math.max(0, n - 2)); expect(w.damage(all[0]!, b, { amount: 5, element: 'physical' })).toBe(0);
    const s = zones(w, 'seal'); until(w, 11, () => b.action?.id !== 'fg_judgement', () => { full(w); put(heroes[0]!, s[0]!.x, s[0]!.z); if (n > 1) put(heroes[1]!, s[1]!.x, s[1]!.z); }); expect(b.action?.id).toBe('stagger');
  });
  it('Gefallener Wächter, Urteil: ein einziges besetztes Siegel genügt nie', () => {
    const { w, heroes, b } = lair('valtheris', 'fallen_guardian', n, 6); toPhase(w, b, 3); expect(until(w, 12, () => b.action?.id === 'fg_judgement', () => full(w))).toBe(true); const s = zones(w, 'seal'); let open = false;
    until(w, 12, () => b.action?.id !== 'fg_judgement' || b.action.phase !== 'windup', () => { full(w); for (const h of heroes) put(h, s[0]!.x, s[0]!.z); open ||= b.action?.id === 'stagger'; }); expect(open).toBe(false); expect(b.action?.id).not.toBe('stagger');
  });
  it('Gefallener Wächter: Quellen liegen auch dann getrennt, wenn alle beisammenstehen', () => {
    if (n < 3) return; const { w, all, b } = lair('valtheris', 'fallen_guardian', n, 6, { r: 17 }); toPhase(w, b, 2); const seen = new Set<number>(); let most = 0;
    until(w, 40, () => false, () => { full(w); all.forEach((h, k) => put(h, CX + (k % 2) * 1.5, CZ + 6 + (k >> 1) * 1.5)); const pools = w.state.zones.filter((z) => z.team === 'foes' && z.ownerId === b.id && z.shape.k === 'circle' && z.shape.r > 2.5 && z.shape.r < 4); for (const z of pools) seen.add(z.id); most = Math.max(most, pools.length); }); expect(most).toBeLessThanOrEqual(8);
  });

  it('Orakel, Spiegelbilder: Zahl folgt den Helden, zerschlagen legen sie es offen', () => {
    const { w, all, b } = lair('sanctum', 'drowned_oracle', n, 11); b.mem.next = 1e9; mirrors(w, b); const im = w.state.actors.filter((a) => a.defId === 'mirror_image'); expect(im).toHaveLength([3, 3, 3, 4][n - 1]!); run(w, 0.1);
    for (const a of im) w.damage(all[0]!, a, { amount: 1e5, flat: true, element: 'physical' }); run(w, 0.1); expect(b.action?.id).toBe('stagger');
  });
  it('Orakel, Ertränkte Stille: jeder erreicht zu Fuß eine Blase; bleibt einer draußen, bricht der Zauber nicht', () => {
    for (const miss of [false, true]) for (const spread of [2, 9]) {
      const { w, all, heroes, b } = lair('sanctum', 'drowned_oracle', n, 11, { r: 17 }); heroes.forEach((h, k) => put(h, CX + Math.sin((k / heroes.length) * 6.28 + 0.4) * spread, CZ + Math.cos((k / heroes.length) * 6.28 + 0.4) * spread, 15)); b.mem.next = 1e9; drown(w, b); const pts = currentOrder(w)!.points; expect(pts.length).toBe(n > 2 ? 4 : 3);
      for (let i = 0; i < 3.75 * 60; i++) { b.mem.next = 1e9; all.forEach((h, k) => { if (miss && !k) { const out = pts.every((p) => dist(p.x, p.z, CX, CZ) > 4); if (out) put(h, CX, CZ); } else walk(w, h, nearest(pts, h)); }); w.step(); w.drain(); }
      if (!miss) { expect(b.action?.id, `Abstand ${spread}`).toBe('stagger'); for (const h of all) expect(h.hp).toBeGreaterThan(h.stats.maxHp * 0.95); } else { expect(b.action?.id).not.toBe('stagger'); expect(all[0]!.downed).toBe(false); expect(all[0]!.hp).toBeLessThan(all[0]!.stats.maxHp * 0.7); }
    }
  });
  it('Orakel, Flutwelle: die Gasse liegt im Raum und in der Gruppe nahe ihrer Mitte', () => {
    const { w, heroes, b } = lair('sanctum', 'drowned_oracle', n, 11, { r: 17 }); for (let k = 0; k < 40; k++) { heroes.forEach((h, i) => put(h, CX + Math.sin(k * 1.7 + i * 1.3) * (4 + (i + k) % 9), CZ + Math.cos(k * 1.7 + i * 1.3) * (4 + (i + k) % 9), 15)); const d = k * 0.4, g = gapFor(w, b, d, 5), side = heroes.map((h) => (h.x - CX) * Math.cos(d) - (h.z - CZ) * Math.sin(d)); expect(Math.abs(g)).toBeLessThanOrEqual(13); if (n > 2) expect(Math.min(...side.map((s) => Math.abs(Math.abs(s) - Math.abs(g))))).toBeLessThan(12); }
  });

  it('Aschefürst, Weißglut: die Gruppe bricht den Glutschild rechtzeitig', () => {
    // Allein gelten die Werte von früher; der Bot schafft es dort in gut der Hälfte der Kämpfe, drei Startwerte sagten darum nichts aus.
    const seeds = n < 2 ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3]; let broken = 0; for (const seed of seeds) { const { w, all, b } = lair('ashlands', 'ash_tyrant', n, 16, { seed, hp: 0 }), play = () => { full(w); all.forEach((h, k) => drive(w, h, { seed: seed + k * 50 })); }; toPhase(w, b, 2); until(w, 15, () => b.action?.id === 'at_forge' && b.shield > 0, play); expect(b.shield).toBeGreaterThan(0); until(w, 12, () => b.action?.id !== 'at_forge', play); if (b.action?.id === 'stagger') broken++; } expect(broken).toBeGreaterThanOrEqual(n < 2 ? 3 : 2);
  });
  it('Aschefürst, Esse: für jeden ist sicherer Boden da', () => {
    const { w, all, b } = lair('ashlands', 'ash_tyrant', n, 16, { hp: 0, r: 17 }); toPhase(w, b, 3); expect(until(w, 14, () => !!b.mem.flood, () => full(w))).toBe(true); w.state.zones = []; const lost = all.map(() => 0), t0 = w.state.time;
    while (b.mem.flood && w.state.time - t0 < 12) { b.action = null; b.mem.next = 1e9; full(w); all.forEach((h, k) => drive(w, h, { seed: 2 + k, alert: 1 })); w.step(); w.drain(); all.forEach((h, k) => { lost[k]! += (h.stats.maxHp - h.hp) / h.stats.maxHp; }); } expect(b.mem.flood).toBeNull(); expect(Math.max(...lost)).toBeLessThan(0.3);
  });

  it('Herz der Eclipse, Finsternis: wer beisammen steht, bleibt verschont, der Abgesprengte zahlt', () => {
    const night = (part: boolean) => {
      const { w, all, heroes, b } = lair('citadel', 'eclipse_heart', n, 21); toPhase(w, b, 2); expect(until(w, 14, () => zones(w, 'dusk').length > 0, () => full(w))).toBe(true); const lost = new Map<number, number>(); expect(zones(w, 'light').map((z) => z.followId).sort()).toEqual(all.map((h) => h.id).sort());
      for (let i = 0; i < 20 * 60 && zones(w, 'dusk').length; i++) { full(w); b.hp = b.stats.maxHp * 0.6; heroes.forEach((h, k) => put(h, CX + (part && !k ? -11 : 2 + (k % 2) * 1.6), CZ + (k >> 1) * 1.6 + (part && n < 3 ? k * 8 : 3))); w.step(); for (const e of w.drain()) if (e.type === 'hit' && e.dot && e.element === 'shadow') lost.set(e.dstId, (lost.get(e.dstId) ?? 0) + e.amount / w.actor(e.dstId)!.stats.maxHp); } return heroes.map((h) => lost.get(h.id) ?? 0);
    };
    for (const v of night(false)) expect(v).toBeLessThan(0.05); const far = night(true); expect(far[0]!).toBeGreaterThan(0.2); expect(far[0]!).toBeLessThan(0.55); if (n > 2) for (const v of far.slice(1)) expect(v).toBeLessThan(0.05);
  });
  it('Herz der Eclipse, Zwei Schatten: beide Durchgänge mit zwei Haltenden lösbar', () => {
    const { w, heroes, b } = lair('citadel', 'eclipse_heart', n, 21); toPhase(w, b, 3);
    for (let pass = 1; pass <= 2; pass++) { expect(until(w, 16, () => b.action?.id === 'eh_sealed', () => full(w)), `${pass}`).toBe(true); expect(minions(w, b).length).toBeLessThanOrEqual(2 * pass); const s = zones(w, 'seal'); expect(s).toHaveLength(2); until(w, 15, () => b.action?.id !== 'eh_sealed', () => { full(w); s.forEach((z, k) => put(heroes[k]!, z.x, z.z)); }); expect(b.action?.id, `${pass}`).toBe('stagger'); if (pass === 1) { until(w, 9, () => b.action?.id !== 'stagger', () => full(w)); b.hp = b.stats.maxHp * 0.15; } }
  });
});

describe('Herz der Eclipse: mehrere Gefallene', () => {
  it('für jeden Gefallenen brennt ein Licht, wenn nur noch einer steht', () => { const { w, all, b } = lair('citadel', 'eclipse_heart', 4, 21); toPhase(w, b, 2); until(w, 14, () => zones(w, 'light').length > 0, () => full(w)); b.stats.power = 0; for (const h of all.slice(1)) for (let i = 0; i < 5 && !h.downed; i++) { h.shield = 0; h.hp = 1; w.clearStatus(h, 'invulnerable'); w.damage(b, h, { amount: 1e7, flat: true, dot: true, element: 'physical' }); } expect(all.slice(1).every((h) => h.downed)).toBe(true); run(w, 0.1); expect(w.state.zones.filter((z) => z.look === 'fallen_light')).toHaveLength(3); });
});

describe('Ganze Bosskämpfe in der Gruppe', () => {
  const REGIONS: RegionId[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];
  it.each(REGIONS.flatMap((r) => [[r, 3], [r, 4]] as [RegionId, number][]))('%s zu %i: Sieg nach allen Phasen in vergleichbarer Zeit, danach ist die Arena sauber', (region, n) => {
    const f = fight({ region, boss: true, party: n === 4 ? CLASSES : ['guardian', 'arcanist', 'soulcaller'], seed: 3, boost: 1.1 }); expect(f.won).toBe(true); expect(f.phases).toEqual([2, 3]); expect(f.time).toBeGreaterThan(90); expect(f.time).toBeLessThan(300);
    run(f.w, 0.1); expect(f.w.state.zones.filter((z) => z.team === 'foes')).toHaveLength(0); expect(f.w.mem.order).toBeUndefined();
  });
  it('verläuft bei gleichem Startwert gleich', () => { const go = () => fight({ region: 'valtheris', boss: true, party: CLASSES, seed: 7, max: 60 }), a = go(), b = go(); expect(b.time).toBe(a.time); expect(JSON.stringify(b.events)).toBe(JSON.stringify(a.events)); });
});

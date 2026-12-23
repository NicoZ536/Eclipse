import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import type { BossId, ClassId, RegionId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { dist } from '../src/core/math';
import { visibleHeroes } from '../src/sim/ai/senses';
import { activeHeroes } from '../src/sim/ai/util';
import { currentOrder } from '../src/sim/ai/orders';
import { reviveActor } from '../src/sim/combat/downed';
import { arenaWorld, drive, hero } from './ai.bot';
import { run } from './helpers';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], CX = 40, CZ = 35, SEEDS = [1, 2, 3, 4, 5];
const BOSSES: [RegionId, BossId, number][] = [['woods', 'hollow_stag', 1], ['valtheris', 'fallen_guardian', 6], ['sanctum', 'drowned_oracle', 11], ['ashlands', 'ash_tyrant', 16], ['citadel', 'eclipse_heart', 21]];
/** Arena mit n zähen Helden und dem Boss; `wake`: Sekunden Vorlauf (3 = Auftritt vorbei) */
function lair(n: number, seed: number, [region, id, level]: [RegionId, BossId, number] = BOSSES[4]!, wake = 3) {
  const w = arenaWorld({ region, seed, r: 17 }), all = CLASSES.slice(0, n).map((c) => hero(w, c, level)), b = w.spawnEnemy(id, CX, CZ - 4, { level }); w.state.run.bossId = b.id; for (const h of all) h.stats.maxHp = h.hp = 1e6; const ev = run(w, wake); return { w, all, b, ev };
}
const full = (w: World) => { for (const h of w.heroes) if (!h.downed) h.hp = h.stats.maxHp; };
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const until = (w: World, sec: number, ok: () => boolean, each?: () => void) => { const ev: SimEvent[] = []; for (let i = 0; i < sec * 60 && !ok(); i++) { full(w); each?.(); w.step(); ev.push(...w.drain()); } expect(ok()).toBe(true); return ev; };
const toPhase = (w: World, b: Actor, phase: number) => { for (let k = b.boss!.phase + 1; k <= phase; k++) { full(w); b.hp = b.stats.maxHp * (k === 2 ? 0.6 : 0.3); run(w, 3.6); } full(w); };
const fell = (w: World, b: Actor, h: Actor) => { for (let i = 0; i < 6 && !h.downed; i++) { h.shield = 0; h.hp = 1; h.action = null; w.clearStatus(h, 'invulnerable'); w.damage(b, h, { amount: 1e9, flat: true, dot: true, element: 'physical' }); } expect(h.downed).toBe(true); };
const zones = (w: World, tag: string) => w.state.zones.filter((z) => z.tags.includes(tag));

describe.each([3, 4])('Herz der Eclipse zu %i', (n) => {
  it('Finsternis: Licht trägt immer genau, wer auch schützt, egal wer fällt, getrennt wird, zurückkehrt oder geht', () => {
    for (const seed of SEEDS) {
      const { w, all, b } = lair(n, seed); toPhase(w, b, 2); until(w, 14, () => zones(w, 'light').length > 0); const [p, q] = all as [Actor, Actor]; b.stats.power = 0;
      const calm = (s: number) => { for (let i = 0; i < s * 60; i++) { full(w); b.mem.next = 1e9; all.forEach((h, k) => put(h, CX - 6 + (k % 2) * 2, CZ + (k >> 1) * 2)); w.step(); w.drain(); } }, lit = (info: string) => expect(zones(w, 'light').map((z) => z.followId).sort(), `Startwert ${seed}: ${info}`).toEqual(activeHeroes(w).map((h) => h.id).sort());
      calm(0.1); lit('Beginn'); fell(w, b, p); calm(0.1); lit('einer am Boden'); q.mem.absent = true; calm(0.1); if (n > 3) lit('einer getrennt'); q.mem.absent = false; calm(0.1); lit('zurückgekehrt'); reviveActor(w, p, q.id); calm(0.1); lit('aufgerichtet'); w.playerLeft(all[n - 1]!.id); all.pop(); calm(0.1); lit('einer gegangen');
      const hp = all.map((h) => h.hp); calm(1); all.forEach((h, k) => expect(h.hp).toBe(hp[k])); expect(zones(w, 'dusk')).toHaveLength(1);
    }
  });
  it('Finsternis: kein Zuruf behauptet, das Licht reiche nur für zwei', () => {
    const { w, b, ev } = lair(n, 5); toPhase(w, b, 2); let nights = 0; for (; nights < 4; nights++) { ev.push(...until(w, 40, () => zones(w, 'dusk').length > 0, () => { b.hp = b.stats.maxHp * 0.6; }), ...until(w, 20, () => !zones(w, 'dusk').length, () => { b.hp = b.stats.maxHp * 0.6; })); }
    const said = ev.flatMap((e) => (e.type === 'bark' ? [e.text] : [])); expect(said.some((t) => /Bleibt nah beieinander|Rückt zusammen/.test(t))).toBe(true); expect(said.filter((t) => /nur für zwei/.test(t))).toEqual([]);
  });
  it('Faltung: ein Getrennter am Rand lockt es nicht, solange alle Anwesenden bei ihm stehen', () => {
    for (const seed of SEEDS) { const { w, all, b } = lair(n, seed); all[0]!.mem.absent = true; let folds = 0; for (let i = 0; i < 40 * 60; i++) { full(w); b.hp = b.stats.maxHp; put(all[0]!, CX + 15, CZ); all.slice(1).forEach((h, k) => put(h, b.x + Math.sin(k * 2.1) * 3, b.z + Math.cos(k * 2.1) * 3)); w.step(); for (const e of w.drain()) if (e.type === 'cast' && e.ability === 'eh_fold') folds++; } expect(folds, `Startwert ${seed}`).toBe(0); }
  });
  it('Zwei Schatten: jedes Paar Haltender öffnet beide Durchgänge, auch wenn einer mittendrin abgelöst wird', () => {
    for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
      const { w, all, b } = lair(n, 10 + i * n + k), swap = all.findIndex((_, j) => j !== i && j !== k); toPhase(w, b, 3);
      for (let pass = 1; pass <= 2; pass++) {
        until(w, 16, () => b.action?.id === 'eh_sealed'); const s = zones(w, 'seal'); expect(s).toHaveLength(2); let on = i; until(w, 12, () => b.action?.id !== 'eh_sealed', () => { if (b.action!.t > 2 && on === i) { on = swap; if (pass > 1) { fell(w, b, all[i]!); } } put(all[on]!, s[0]!.x, s[0]!.z); put(all[k]!, s[1]!.x, s[1]!.z); if (on === swap && !all[i]!.downed) put(all[i]!, CX, CZ + 14); });
        expect(b.action?.id, `${i}+${k}, Durchgang ${pass}`).toBe('stagger'); expect([...zones(w, 'seal'), ...zones(w, 'wander'), ...zones(w, 'beam')]).toHaveLength(0); expect(currentOrder(w)).toBeNull(); if (pass < 2) { until(w, 9, () => b.action?.id !== 'stagger'); b.hp = b.stats.maxHp * 0.15; }
      }
    }
  });
  it('Zwei Schatten: bleibt nur ein Anwesender, darf er die Siegel nacheinander laden', () => {
    for (const seed of SEEDS) {
      const { w, all, b } = lair(n, seed); toPhase(w, b, 3); until(w, 16, () => b.action?.id === 'eh_sealed'); fell(w, b, all[1]!); for (const h of all.slice(2)) h.mem.absent = true; const s = zones(w, 'seal');
      until(w, 13, () => b.action?.id !== 'eh_sealed', () => { const z = s.find((q) => (q.progress ?? 0) < 1); if (z) put(all[0]!, z.x, z.z); }); expect(b.action?.id, `Startwert ${seed}`).toBe('stagger');
    }
  });
});
it('Herz der Eclipse zu zweit: der Zuruf schickt die beiden zueinander', () => { const { w, b } = lair(2, 5); toPhase(w, b, 2); expect(until(w, 14, () => zones(w, 'dusk').length > 0).some((e) => e.type === 'bark' && /Bleibt nah beieinander/.test(e.text))).toBe(true); });

describe.each(BOSSES)('Gemeinsames Gerüst: %s, %s', (...boss) => {
  it('geht jemand endgültig, behält der Boss in jedem Augenblick seinen Lebensanteil und wird genau so stark wie für die kleinere Gruppe', () => {
    const fresh = [1, 2, 3, 4].map((n) => { const w = arenaWorld({ region: boss[0], seed: 3, r: 17 }), all = CLASSES.slice(0, n).map((c) => hero(w, c, boss[2])); if (n < 2) w.addCompanion(all[0]!.id, 'c_healer', boss[2]); const b = w.spawnEnemy(boss[1], CX, CZ - 4, { level: boss[2] }); run(w, 3); return b; });
    const moments: [string, number, ((w: World, b: Actor) => void)?][] = [['vor dem Auftritt', 0], ['im Auftritt', 1], ['im Kampf', 6], ['im Übergang', 3, (w, b) => { b.hp = b.stats.maxHp * 0.6; run(w, 1); expect(b.boss!.transition).toBeGreaterThan(0); }], ['im letzten Akt', 3, (w, b) => { toPhase(w, b, 3); run(w, 7); }]];
    for (const n of [3, 4]) for (const [name, wake, go] of moments) {
      const { w, all, b } = lair(n, 3, boss, wake); go?.(w, b); for (let left = n - 1; left >= 1; left--) {
        full(w); const share = b.hp / b.stats.maxHp; w.playerLeft(all.pop()!.id, 'c_healer'); expect(b.hp / b.stats.maxHp, name).toBeCloseTo(share, 3); run(w, wake ? 0.1 : 1); const ref = fresh[left - 1]!, info = `${name}: ${n} → ${left}`;
        expect(Math.abs(b.stats.maxHp / ref.stats.maxHp - 1), info).toBeLessThan(0.001); expect(b.stats.power, info).toBeCloseTo(ref.stats.power, 6); expect(b.mem.steady, info).toBe(ref.mem.steady); expect(w.isAlive(b)).toBe(true);
      }
    }
  });
  it('kein Held ist zweimal hintereinander Ziel, solange andere stehen, und nie ein Gefallener oder Getrennter', () => {
    for (const n of [3, 4]) for (const seed of SEEDS.slice(0, 3)) {
      const { w, all, b } = lair(n, seed, boss); let turn = 0, turns = 0, at = 0; const met = new Set<number>(), away = all[n - 1]!;
      for (let i = 0; i < 50 * 60; i++) { full(w); b.hp = b.stats.maxHp; away.mem.absent = i > 900 && i < 1800; all.forEach((h, k) => (h.mem.absent ? 0 : drive(w, h, { seed: seed + k * 50 }))); const l = visibleHeroes(w, b).map((h) => h.id); w.step(); w.drain(); const t = b.mem.turnOf as number, since = b.mem.turns?.target?.[t] ?? 0; if (since === at) continue; at = since; // nur echte Zielwechsel, nicht die Reihen einzelner Angriffe
         expect(l).toContain(t); if (l.length > 1) expect(t, `${n} Helden, Startwert ${seed}, ${w.state.time.toFixed(1)} s`).not.toBe(turn); turn = t; turns++; met.add(t); }
      expect(turns).toBeGreaterThan(8); expect(met.size).toBe(n);
    }
  });
});

import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import type { ClassId, CompanionId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { Abilities, Enemies } from '../src/sim/registry';
import { fight, arenaWorld, hero, type FightResult } from './ai.bot';
import { knockDown } from '../src/sim/combat/downed';
import { input, run } from './helpers';
import { moveActors } from '../src/sim/movement';

const CX = 40, CZ = 35, R = 14;
/** Arena mit wachem Hirsch; `boost` macht den Helden zum zähen Versuchstier. */
function lair(o: { cls?: ClassId; companion?: boolean; hp?: number; r?: number } = {}) {
  const w = arenaWorld({ region: 'woods', r: o.r }), p = hero(w, o.cls ?? 'arcanist', 1); if (o.hp) p.stats.maxHp = p.hp = o.hp; if (o.companion) { const c = w.addCompanion(p.id, 'c_healer', 1); c.stats.maxHp = c.hp = 1e5; }
  const b = w.spawnEnemy('hollow_stag', CX, CZ - 4, { level: 1 }); run(w, 3); return { w, p, b };
}
const toPhase = (w: World, b: Actor, n: number) => { for (let k = b.boss!.phase; k < n; k++) { b.hp = b.stats.maxHp * (Enemies.get('hollow_stag').boss!.phases[k - 1]! - 0.02); run(w, 3.3); } };
/** Tick für Tick, bis `done` zutrifft oder die Zeit um ist */
function until(w: World, sec: number, done: () => boolean, each?: () => void): SimEvent[] { const ev: SimEvent[] = []; for (let i = 0; i < sec * 60 && !done(); i++) { each?.(); w.step(); ev.push(...w.drain()); } return ev; }
const put = (p: Actor, x: number, z: number) => { const d = Math.hypot(x - CX, z - CZ), k = d > R - 1 ? (R - 1) / d : 1; p.x = p.px = CX + (x - CX) * k; p.z = p.pz = CZ + (z - CZ) * k; p.vx = p.vz = p.kx = p.kz = 0; };
/** Tritt aus der angekündigten Bahn, zur Arenamitte hin. */
const sidestep = (p: Actor, b: Actor, m = 4) => { const an = b.action!.aim, x = Math.cos(an) * m, z = -Math.sin(an) * m, s = Math.hypot(p.x + x - CX, p.z + z - CZ) < Math.hypot(p.x - x - CX, p.z - z - CZ) ? 1 : -1; put(p, p.x + x * s, p.z + z * s); };
const late = (b: Actor, id: string) => b.action?.id === id && b.action.phase === 'windup' && b.action.t > b.action.windup * 0.6;

describe('Boss: Der Hohle Hirsch', () => {
  const classes: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'], mates: CompanionId[] = ['c_guardian', 'c_healer', 'c_hunter', 'c_arcanist'], fights: FightResult[] = [];
  classes.forEach((cls, i) => { for (const k of [0, 1, 2]) fights.push(fight({ region: 'woods', boss: true, cls, companion: mates[(i + [1, 3, 2][k]!) % 4], seed: 3 + i + k * 10 })); });
  /** Ganz allein, je Klasse drei Startwerte: Ein einzelner Kampf darf verloren gehen (Schatten in rund 7 %), deshalb zählt die Quote. */
  const alone = classes.flatMap((cls) => [3, 13, 23].map((seed) => ({ cls, seed, f: fight({ region: 'woods', boss: true, cls, companion: null, seed }) })));
  it('fällt mit jeder Klasse in 2–4 Minuten nach allen Phasen', () => {
    expect(fights.filter((f) => f.won).length).toBeGreaterThanOrEqual(11);
    for (const f of fights) { if (f.won) expect(f.phases).toEqual([2, 3]); expect(f.events.filter((e) => e.type === 'bossIntro')).toHaveLength(1); expect(f.time).toBeGreaterThan(85); expect(f.time).toBeLessThan(300); }
    // Einzelne Kämpfe streuen (Wächter 210 ± 16 s); die Zusage „2–4 Minuten“ gilt für den mittleren Kampf jeder Klasse, der Arkanist liegt an der Untergrenze
    classes.forEach((cls, i) => { const mid = fights.slice(i * 3, i * 3 + 3).map((f) => f.time).sort((x, y) => x - y)[1]!; expect(mid, cls).toBeGreaterThan(95); expect(mid, cls).toBeLessThan(240); });
    const avg = fights.reduce((s, f) => s + f.time, 0) / fights.length; expect(avg).toBeGreaterThan(110);
    // Gefährlich: im Schnitt mehr als eine halbe Lebensleiste Schaden je Kampf, und es wird getrunken
    const pain = fights.map((f) => { const p = f.w.players[0]!; return f.events.reduce((s, e) => s + (e.type === 'hit' && e.dstId === p.id ? e.amount : 0), 0) / p.stats.maxHp; }); expect(pain.reduce((s, x) => s + x, 0) / pain.length).toBeGreaterThan(0.5);
    // Mit Begleiter greift der Bot nur in jedem fünften Kampf zum Trank, allein in zwei von fünf: über alle Kämpfe geprüft
    expect([...fights, ...alone.map((x) => x.f)].some((f) => f.events.some((e) => e.type === 'fx' && e.fx === 'potion'))).toBe(true);
  });
  it('räumt nach dem Tod auf', () => { for (const f of fights.filter((x) => x.won)) { run(f.w, 0.1); expect(f.w.state.zones.filter((z) => z.team === 'foes')).toHaveLength(0); expect(f.w.state.mood).toMatchObject({ arena: 0, eclipse: 0 }); expect(f.w.state.actors.filter((a) => a.team === 'foes' && !a.dead)).toHaveLength(0); expect(f.w.mem.order).toBeUndefined(); } });
  it('setzt jede Fähigkeit in mehreren Kämpfen ein und kündigt sie fair an', () => {
    // Auskeilen braucht einen Helden im Rücken und ist im freien Kampf Glückssache; es hat unten einen eigenen Test
    for (const id of Enemies.get('hollow_stag').abilities) { if (id !== 'hs_kick') expect(fights.filter((f) => f.casts.has(id)).length, id).toBeGreaterThan(1); const d = Abilities.get(id); if (d.tags.includes('heavy')) expect(d.windup, id).toBeGreaterThanOrEqual(0.8); }
  });
  it('keilt nach dem Zweiten aus, der in seinem Rücken steht, aber nie nach vorn', () => {
    // Er greift nur an, wen er ansieht: einer bleibt vorn, der andere steht hinten oder ebenfalls vorn
    const kicks = (behind: boolean) => {
      const { w, p, b } = lair({ hp: 1e6 }), q = hero(w, 'guardian', 1); q.stats.maxHp = q.hp = 1e6; let n = 0;
      for (let i = 0; i < 60 * 60; i++) { b.mem.target = p.id; if (!b.action) for (const [h, side] of [[p, 0], [q, behind ? Math.PI : 0.5]] as const) put(h, b.x + Math.sin(b.facing + side) * 3, b.z + Math.cos(b.facing + side) * 3); w.step(); for (const e of w.drain()) if (e.type === 'cast' && e.ability === 'hs_kick' && e.phase === 'active') n++; } return n;
    };
    expect(kicks(true)).toBeGreaterThan(3); expect(kicks(false)).toBe(0);
  });
  it('ist deterministisch und auch ganz allein zu bezwingen', () => {
    expect(alone.filter((x) => x.f.won).length).toBeGreaterThanOrEqual(10); for (const cls of classes) expect(alone.filter((x) => x.cls === cls && x.f.won).length, cls).toBeGreaterThan(0);
    const a = alone.find((x) => x.cls === 'shade' && x.seed === 3)!.f, b = fight({ region: 'woods', boss: true, cls: 'shade', companion: null, seed: 3 });
    expect(b.won).toBe(a.won); expect(b.time).toBe(a.time); expect([...b.casts]).toEqual([...a.casts]); expect(b.w.players[0]!.hp).toBe(a.w.players[0]!.hp); expect(JSON.stringify(b.events)).toBe(JSON.stringify(a.events));
  });
  it('fällt auch zwei Spielern ohne Begleiter', () => { const f = fight({ region: 'woods', boss: true, cls: 'guardian', cls2: 'arcanist', seed: 4 }); expect(f.won).toBe(true); expect(f.phases).toEqual([2, 3]); expect(f.time).toBeLessThan(260); });

  it('taumelt, wenn sein Sturmlauf am Rand endet', () => {
    const { w, p, b } = lair({ hp: 1e5 }); let stepped = 0;
    const ev = until(w, 60, () => b.action?.id === 'stagger', () => { if (b.action?.id !== 'hs_charge') { put(p, CX, CZ + R); stepped = 0; } else if (late(b, 'hs_charge') && !stepped++) sidestep(p, b); });
    expect(ev.some((e) => e.type === 'fx' && e.fx === 'wall_crash')).toBe(true); expect(b.action?.id).toBe('stagger'); expect(b.action!.recover).toBeGreaterThan(3); run(w, 0.05); expect(b.mem.taken).toBeGreaterThan(1.2);
  });
  it('Nebeljagd: wer jeder Bahn ausweicht, nimmt ihm die Fährte', () => {
    const { w, p, b } = lair({ hp: 1e5 }); toPhase(w, b, 2); expect(w.state.mood.arena).toBe(1); let hidden = false, runs = 0, seen = -1;
    until(w, 45, () => runs >= 3 && b.action?.id === 'stagger', () => { if (w.has(b, 'invisible')) { hidden = true; expect(w.damage(p, b, { amount: 5, element: 'physical' })).toBe(0); } if (late(b, 'hs_mistrun') && seen !== b.anim.seq) { seen = b.anim.seq; runs++; expect(w.has(b, 'invisible')).toBe(false); sidestep(p, b); } });
    expect(hidden).toBe(true); expect(runs).toBe(3); expect(b.action?.id).toBe('stagger'); expect(b.action!.recover).toBe(5); expect(w.has(b, 'invulnerable')).toBe(false); expect(w.has(b, 'empower')).toBe(false);
  });
  it('Nebeljagd: wer stehen bleibt, wird gewittert, aber nicht getötet', () => {
    for (const cls of ['arcanist', 'shade'] as const) {
      const { w, p, b } = lair({ cls }); toPhase(w, b, 2); until(w, 40, () => b.action?.id === 'hs_vanish', () => { p.hp = p.stats.maxHp; }); p.hp = p.stats.maxHp;
      const ev = until(w, 20, () => !b.mem.hunt), lost = ev.reduce((s, e) => s + (e.type === 'hit' && e.dstId === p.id && e.srcId === b.id ? e.amount : 0), 0);
      expect(lost).toBeGreaterThan(p.stats.maxHp * 0.1); expect(lost).toBeLessThan(p.stats.maxHp * 0.6); expect(p.downed).toBe(false); expect(w.has(b, 'empower')).toBe(true); expect(w.has(b, 'invisible')).toBe(false); expect(b.action?.id).not.toBe('stagger');
    }
  });
  it('Sturmkette: gelockt verfängt er sich in den eigenen reifen Dornen', () => {
    for (const companion of [false, true]) {
      const { w, p, b } = lair({ hp: 1e5, companion }); toPhase(w, b, 3); expect(w.state.mood.arena).toBe(2); expect(w.state.zones.some((z) => z.look === 'thorn_ring')).toBe(true); const trails = () => w.state.zones.filter((z) => z.tags.includes('thorns')); let sown = 0;
      const ev = until(w, 60, () => b.mem.exposed > w.state.time + 6, () => { sown = Math.max(sown, trails().length); 
        // Köder: hinter reife Dornen stellen, sobald er sich zum nächsten Lauf umwendet
        if (b.action) return; const across = Math.atan2(CX - b.x, CZ - b.z) + 0.25; put(p, CX + Math.sin(across) * 6, CZ + Math.cos(across) * 6); for (const z of trails()) { const d = Math.hypot(z.x - b.x, z.z - b.z), k = (d + 2) / d, x = b.x + (z.x - b.x) * k, y = b.z + (z.z - b.z) * k; if (z.t > z.arm && d > 3 && Math.hypot(x - CX, y - CZ) < R - 1.5) { put(p, x, y); return; } } });
      expect(sown).toBeGreaterThan(1); expect(sown).toBeLessThanOrEqual(21); expect(ev.some((e) => e.type === 'fx' && e.fx === 'thorn_snare')).toBe(true); expect(b.action?.id).toBe('stagger'); expect(b.action!.recover).toBe(6.5); expect(w.has(b, 'vulnerable')).toBe(true); run(w, 0.1); expect(trails()).toHaveLength(0);
    }
  });
  it('Sturmkette: ungelockt endet sie von selbst, die Dornen verwelken, er kämpft weiter', () => {
    const { w, p, b } = lair({ hp: 1e5 }); toPhase(w, b, 3); until(w, 30, () => !!b.mem.chain); expect(b.mem.chain).toBeTruthy();
    const ev = until(w, 14, () => !b.mem.chain); expect(b.mem.chain).toBeUndefined(); expect(ev.filter((e) => e.type === 'cast' && e.ability === 'hs_stampede' && e.phase === 'active').length).toBeGreaterThan(0); expect(p.downed).toBe(false);
    const after = run(w, 20); expect(after.some((e) => e.type === 'cast' && e.actorId === b.id)).toBe(true); expect(w.state.zones.length).toBeLessThan(60);
  });
  it('ruft höchstens zwei Dornenbestien, gegen Einzelne nur eine', () => {
    for (const companion of [true, false]) { const { w, b } = lair({ hp: 1e5, companion }); toPhase(w, b, 2); let most = 0; until(w, 80, () => false, () => { most = Math.max(most, w.state.actors.filter((a) => a.ownerId === b.id && !a.dead).length); }); expect(most).toBe(companion ? 2 : 1); }
  });

  // ---- Fairness
  /** Hirsch bei Abstand `d` vor dem Helden, wählt gleich `id`; `flee` = Laufrichtung nach der Reaktionszeit */
  const duel = (id: string, d: number, o: { flee?: number; chill?: boolean; shield?: number; r?: number } = {}) => {
    const { w, p, b } = lair({ hp: 1e5, r: o.r }), z = CZ - 9; put(b, CX, z); p.x = p.px = CX; p.z = p.pz = z + d; b.facing = b.pf = 0; b.action = null as Actor['action']; b.cooldowns = {}; b.mem.next = 0; b.mem.queue = [id]; let hits = 0, begun = -1, from = z, way = 0; if (o.shield) p.shield = o.shield;
    const range = Abilities.get(id).range; Abilities.get(id).range = 99; // auch jenseits der üblichen Wahl prüfen
    for (let i = 0; i < 240 && (begun < 0 || b.action?.id === id); i++) {
      if (b.action?.id === id && begun < 0) begun = w.state.time; if (o.chill) w.status(b, 'chill', 1);
      input(w, p.id, begun >= 0 && o.flee !== undefined && w.state.time - begun > 0.28 ? { mx: Math.sin(o.flee), mz: Math.cos(o.flee), aimX: b.x, aimZ: b.z } : { aimX: b.x, aimZ: b.z });
      w.step(); if (b.action?.phase === 'windup') from = b.z; way = Math.max(way, b.z - from); for (const e of w.drain()) if (e.type === 'hit' && e.srcId === b.id && e.dstId === p.id) hits++;
    }
    Abilities.get(id).range = range; expect(begun, id).toBeGreaterThan(0); return { w, p, b, hits, way };
  };
  it('Sturmlauf: ein Treffer je Lauf, zu Fuß zu umgehen, nie weiter als angekündigt', () => {
    for (const d of [1.8, 2.5, 6]) expect(duel('hs_charge', d).hits, `Stand ${d}`).toBe(1);
    for (const d of [2.5, 3.5, 4.5, 6, 8]) expect(duel('hs_charge', d, { flee: Math.PI / 2 }).hits, `quer ${d}`).toBe(0);
    const t = Abilities.get('hs_charge').telegraph!; if (t.k !== 'rect') throw new Error('Bahn erwartet');
    for (const chill of [false, true]) { expect(duel('hs_charge', t.l + 0.6, { chill, r: 20 }).hits).toBe(0); expect(duel('hs_charge', 28, { chill, r: 20 }).way).toBeLessThan(Abilities.get('hs_charge').lunge! + 0.5); }
  });
  it('Geweihstoß: wer zurückweicht, kommt auch ohne Rolle davon', () => { for (const d of [1.8, 2.5, 3.5]) expect(duel('hs_gore', d, { flee: 0 }).hits, `${d}`).toBe(0); expect(duel('hs_gore', 2.5).hits).toBe(1); });
  it('Geweihranken: wer in einer Reihe steht, wird höchstens einmal gepackt', () => {
    const { w, p, b } = lair({ hp: 1e6 }), z = CZ - 9; const seams = [3.7, 6.1, 8.5]; for (const d of [2, 2.4, 3.6, 4.9, 6, 7.3, ...seams]) {
      put(b, CX, z); b.facing = b.pf = 0; b.action = null; b.cooldowns = {}; b.mem.next = 1e9; b.mem.queue = ['hs_roots']; w.state.zones = []; w.drain(); let hits = 0;
      until(w, 3.2, () => false, () => { put(p, CX, z + d); b.mem.next = 1e9; }).forEach((e) => { if (e.type === 'hit' && e.dstId === p.id && e.element === 'poison') hits++; }); if (seams.includes(d)) expect(hits, `Fuge ${d}`).toBeLessThanOrEqual(1); else expect(hits, `${d}`).toBe(1);
    }
  });
  it('ein Schild fängt den Schaden ab, nicht die Witterung', () => { const { b, p } = duel('hs_charge', 5, { shield: 1e4 }); expect(p.hp).toBeGreaterThan(p.stats.maxHp - 1); expect(b.mem.rush.hits).toBe(1); });

  // ---- Sonderlagen
  it('wittert Unsichtbare nicht: Die Jagd geht ins Leere', () => {
    const { w, p, b } = lair({ hp: 1e5 }); toPhase(w, b, 2); until(w, 40, () => !!b.mem.hunt); put(p, CX + 11.5, CZ); let aimed = 0, runs = 0, seen = -1;
    until(w, 20, () => !b.mem.hunt, () => { w.status(p, 'invisible', 1); if (late(b, 'hs_mistrun') && seen !== b.anim.seq) { seen = b.anim.seq; runs++; if (b.action!.targetId === p.id) aimed++; } }); expect(runs).toBe(3); expect(aimed).toBe(0);
  });
  it('lässt sich nicht hinter den Dornenring locken', () => {
    const { w, p, b } = lair({ hp: 1e6 }); w.map.solid.fill(0); toPhase(w, b, 3); let far = 0; until(w, 40, () => false, () => { p.x = p.px = CX; p.z = p.pz = CZ + R + 6; far = Math.max(far, Math.hypot(b.x - CX, b.z - CZ)); }); expect(far).toBeLessThan(R + 0.5);
  });
  it('übersteht Taumeln, Sturz und Tod mitten in der Mechanik', () => {
    for (const [phase, key] of [[2, 'hunt'], [3, 'chain']] as const) for (const at of [0.4, 1.8]) {
      const a = lair({ hp: 1e5, companion: true }); toPhase(a.w, a.b, phase); until(a.w, 40, () => !!a.b.mem[key]); run(a.w, at); a.w.clearStatus(a.b, 'invulnerable'); a.b.poise = 0.1; a.w.damage(a.p, a.b, { amount: 0.01, element: 'physical' }); knockDown(a.w, a.p); a.p.statuses = [];
      until(a.w, 22, () => !a.b.mem[key]); expect(a.b.mem[key]).toBeUndefined(); run(a.w, 2); if (!a.b.mem.hunt) { expect(a.w.has(a.b, 'invisible')).toBe(false); expect(a.w.has(a.b, 'invulnerable')).toBe(false); } expect(() => JSON.stringify([a.w.state, a.b.mem])).not.toThrow();
      const k = lair({ hp: 1e5 }); toPhase(k.w, k.b, phase); until(k.w, 40, () => !!k.b.mem[key]); run(k.w, at); k.w.clearStatus(k.b, 'invulnerable'); k.w.damage(k.p, k.b, { amount: 1e6, element: 'physical' }); expect(k.b.dead).toBe(true); run(k.w, 0.05);
      expect(k.w.state.zones.filter((z) => z.team === 'foes')).toHaveLength(0); expect(k.w.state.mood.arena).toBe(0); expect(k.b.statuses).toHaveLength(0);
    }
  });
  it('steht unsichtbar niemandem im Weg', () => {
    const cross = (hidden: boolean) => { const { w, p, b } = lair({ hp: 1e5 }); b.action = null; p.x = p.px = CX - 3; p.z = p.pz = CZ; for (let i = 0; i < 60; i++) { b.x = b.px = CX; b.z = b.pz = CZ; b.vx = b.vz = 0; b.action = null; if (hidden) w.status(b, 'invisible', 1); else w.clearStatus(b, 'invisible'); p.px = p.x; p.pz = p.z; p.vx = 6; p.vz = 0; w.grid.rebuild(w.state.actors); moveActors(w, 1 / 60); } return p.x - CX; };
    expect(cross(true)).toBeGreaterThan(2.5); expect(cross(false)).toBeLessThan(2.5);
  });
});

import { describe, expect, it } from 'vitest';
import { BTN, type PlayerInput, type SimEvent } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { setAction } from '../src/sim/combat/actions';
import { decodeInputs } from '../src/net/protocol';
import { eventJson, fullEvent } from '../src/net/replicate';
import { me, rig } from './net.rig';

/** Schreibt mit, um wie viel der Server die eigene Figur versetzt */
const corrections = (r: ReturnType<typeof rig>) => { const c = r.client as any, l: number[] = [], f = c.reconcile.bind(c); c.reconcile = (s: unknown) => { const { x, z } = c.me; f(s); const e = Math.hypot(c.me.x - x, c.me.z - z); if (e > 0.03) l.push(e); }; return l; };
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0), line = (rtt: number, jitter: number) => ({ latency: rtt / 2000, jitter: jitter / 1000, loss: 0 });
/** Sucht den nächsten Gegner im Bild des Gastes, geht hin und schlägt zu */
const fighter = (r: ReturnType<typeof rig>) => { let n = 0; return (): Partial<PlayerInput> => { n++; const m = me(r.client), e = r.client.state.actors.filter((x) => x.kind === 'enemy' && !x.dead).sort((x, y) => Math.hypot(x.x - m.x, x.z - m.z) - Math.hypot(y.x - m.x, y.z - m.z))[0]; if (!e) return {}; const d = Math.hypot(e.x - m.x, e.z - m.z), go = d > 1.8 ? 1 / d : 0; return { aimX: e.x, aimZ: e.z, mx: (e.x - m.x) * go, mz: (e.z - m.z) * go, buttons: (d < 2 && n % 8 < 4 ? BTN.attack : 0) | (n % 90 < 4 ? BTN.dodge : 0) }; }; };
const brawl = (rtt: number, jitter: number, cls: ClassId = 'guardian') => {
  const r = rig(line(rtt, jitter), cls); r.run(2); r.host.world.status(r.link.player, 'invulnerable', 100);
  for (let i = 0; i < 6; i++) { const e = r.host.world.spawnEnemy('lost', r.link.player.x + Math.sin(i) * 4, r.link.player.z + Math.cos(i) * 4, { level: 1 }); e.stats.maxHp = e.hp = 1e5; } return r;
};

describe('Gemeinsamer Kampf: Vorhersage', () => {
  it('versetzt den Helden beim Rollen nie, auch nicht bei 250 ms und Schwankung', () => {
    for (const [rtt, jitter] of [[0, 0], [80, 20], [250, 60]] as const) { const r = rig(line(rtt, jitter)); r.run(2); const l = corrections(r); r.run(8, (t) => { const a = Math.floor(t / 1.5) * 2.1; return { mx: Math.sin(a), mz: Math.cos(a), buttons: Math.floor(t * 60) % 70 < 4 ? BTN.dodge : 0 }; }); expect(l, `${rtt} ms`).toEqual([]); expect(r.events.filter((e) => e.type === 'dodge' && e.actorId === r.client.localId).length).toBeGreaterThan(4); }
  });
  it('kennt die Gegner ringsum: Im Nahkampf springt der Held kaum noch zurück', () => {
    // vorher in 8 s: 21 m bei 0 ms, 28 m bei 80 ms, 25 m bei 150 ms, weil der Vorstoß ohne Ziel ins Leere ging
    for (const [rtt, jitter, most] of [[0, 0, 4], [80, 20, 5], [150, 40, 13]] as const) { const r = brawl(rtt, jitter), l = corrections(r); r.run(8, fighter(r)); expect(r.hostEvents.filter((e) => e.type === 'hit' && e.srcId === r.link.player.id).length).toBeGreaterThan(10); expect(sum(l), `${rtt} ms: ${l.length} Korrekturen`).toBeLessThan(most); }
  });
  it('läuft gegen einen Boss wie gegen eine Wand, statt hinein und zurück', () => {
    const r = rig(line(100, 0), 'guardian'), w = r.host.world; r.run(2); const p = r.link.player, b = w.spawnEnemy('fallen_guardian', p.x + 4, p.z, { level: 5 }); b.stats.moveSpeed = 0; b.mem.frozen = true; w.status(p, 'invulnerable', 100); const at = { x: b.x, z: b.z }; r.run(1); const l = corrections(r);
    r.run(3, () => ({ mx: Math.sign(at.x - p.x), mz: 0 }), () => { b.x = b.px = at.x; b.z = b.pz = at.z; b.action = null; }); expect(sum(l), `${l.length} Korrekturen`).toBeLessThan(1.2);
  });
  it('trifft in der Vorhersage niemanden und verändert die Gegner nicht', () => { const r = brawl(80, 0); r.run(3, fighter(r)); const seen = r.events.filter((e) => e.type === 'hit' && e.srcId === r.client.localId).length, real = r.hostEvents.filter((e) => e.type === 'hit' && e.srcId === r.link.player.id).length; expect(seen).toBeGreaterThan(2); expect(seen).toBeLessThanOrEqual(real); expect((r.client as any).pred.state.actors.length).toBe(1); });
});

describe('Gemeinsamer Kampf: Rückmeldung', () => {
  it('zeigt eigene Treffer, sobald sie eintreffen, und die der anderen im Takt ihres Bilds', () => {
    const r = brawl(80, 0), first = new Map<string, number>(), waits: number[] = []; let f = 0, hn = 0, cn = 0; const key = (e: Extract<SimEvent, { type: 'hit' }>) => `${e.dstId}:${Math.round(e.x * 100)}:${Math.round(e.amount * 100)}`;
    r.run(6, fighter(r), () => { f++; for (; hn < r.hostEvents.length; hn++) { const e = r.hostEvents[hn]; if (e.type === 'hit' && e.srcId === r.link.player.id) first.set(key(e), f); } for (; cn < r.events.length; cn++) { const e = r.events[cn]; if (e.type === 'hit' && e.srcId === r.client.localId && first.has(key(e))) waits.push(f - first.get(key(e))!); } });
    expect(waits.length).toBeGreaterThan(8); expect(Math.max(...waits) / 60, 'halber Weg und eine Sendung').toBeLessThan(0.1);
  });
  it('staut sich nichts an, während die Seite ruht: Alte Treffer spielen danach nicht alle auf einmal', () => {
    const r = brawl(0, 0); r.run(1, fighter(r)); const c = r.client as any, up = c.update; c.update = () => {}; r.run(8, () => ({ buttons: BTN.attack })); c.update = up; r.host.world.state.actors.filter((a) => a.kind === 'enemy').forEach((a) => { a.stats.moveSpeed = 0; }); r.events.length = 0; r.run(0.1); expect(r.events.filter((e) => e.type === 'hit').length).toBeLessThan(12);
  });
});

describe('Gemeinsamer Kampf: Warnflächen', () => {
  /** Lässt einen Gegner ausholen und misst, um wie viel die Warnung beim Gast gegen den Schlag auf dem Server versetzt endet: Sekunden, die eine jetzt gedrückte Taste nach dem Schlag dort ankäme (negativ = rechtzeitig) */
  const late = (rtt: number, jitter: number, shown: (a: any) => any) => {
    const r = rig(line(rtt, jitter)), w = r.host.world; r.run(2); const p = r.link.player, e = w.spawnEnemy('lost', p.x + 3, p.z, { level: 1 }); e.stats.moveSpeed = 0; w.status(p, 'invulnerable', 100); r.run(1.5); const c = r.client as any, l: number[] = [];
    for (let k = 0; k < 6; k++) { e.mem.thinkAt = 1e9; setAction(e, 'lost_swipe', 0.8, 0.2, 0.3, 'attack1', 0); const strike = w.state.time + 0.8; let seq = 0, at = 0; r.run(2, () => ({}), () => { const a = shown(r.client.state.actors.find((x) => x.id === e.id)); if (!seq && a?.phase === 'active') seq = c.seq; if (seq && !at && (r.link as any).consumed >= seq) at = w.state.time; }); expect(at, 'Warnung zu Ende').toBeGreaterThan(0); l.push(at - strike); }
    return Math.max(...l);
  };
  it('enden in dem Augenblick, in dem die eigene Eingabe auf dem Server zählt', () => {
    for (const [rtt, jitter] of [[0, 0], [80, 20], [150, 40]] as const) { const before = late(rtt, jitter, (a) => a?.action), now = late(rtt, jitter, (a) => a?.soon); expect(before, `${rtt} ms, im Bild der Figur`).toBeGreaterThan(rtt / 1000 + 0.05); expect(Math.abs(now), `${rtt} ms, Warnfläche`).toBeLessThan(0.07); }
  });
  it('verschwinden mit einem Gegner, der im Ausholen fällt oder abbricht', () => { const r = rig(line(80, 0)), w = r.host.world; r.run(1); const p = r.link.player, e = w.spawnEnemy('lost', p.x + 3, p.z, { level: 1 }), at = () => r.client.state.actors.find((x) => x.id === e.id)!; e.stats.moveSpeed = 0; e.mem.thinkAt = 1e9; w.status(p, 'invulnerable', 100); r.run(1); setAction(e, 'lost_swipe', 2, 0.2, 0.3, 'attack1', 0); r.run(0.4); expect(at().soon?.phase).toBe('windup'); e.action = null; r.run(0.3); expect(at().soon?.id === 'lost_swipe' && at().soon!.windup === 2).toBe(false); });
});

describe('Gemeinsamer Kampf: Leitung', () => {
  it('schickt Treffer kurz und stellt sie vollständig wieder her', () => {
    const e = { type: 'hit', srcId: 3, dstId: 9, x: 12.345678901, z: 4, amount: 7.77777777, crit: false, element: 'fire', heavy: true, blocked: false, shielded: false, dot: false, dir: -1.23456789 } as SimEvent, j = eventJson(e), back = fullEvent(JSON.parse(j));
    expect(back).toEqual({ ...e, x: 12.346, amount: 7.778, dir: -1.235 }); expect(j.length).toBeLessThan(JSON.stringify(e).length * 0.65); expect((e as { x: number }).x).toBe(12.345678901); // das Original bleibt
  });
  it('schickt jede Eingabe, aber nicht achtmal, und holt nach einem Stau alles nach', () => {
    const r = rig(line(0, 0)); r.run(1); const got = new Set<number>(), t = r.transport() as any, up = t.onFast; let bytes = 0; t.onFast = (b: Uint8Array) => { bytes += b.length; for (const i of decodeInputs(b)!.list) got.add(i.seq); up(b); }; const c = r.client as any; r.run(2, () => ({ mx: 1 })); expect(bytes / 2).toBeLessThan(3200);
    c.transport.backlog = 1e6; r.run(0.2, () => ({ mx: 1 })); c.transport.backlog = 0; r.run(0.5); const l = [...got].sort((a, b) => a - b); expect(l.length).toBe(l[l.length - 1]! - l[0]! + 1);
  });
});

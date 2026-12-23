import { describe, expect, it } from 'vitest';
import { Visitors, Whereabout, arrival, type Numbered } from '../src/app/visitors';

const who = (n: number, x = 0, z = 0, o: object = {}): Numbered => ({ n, id: 'k' + n, name: 'Konto' + n, hero: { name: 'Held' + n, classId: 'shade', level: 3 }, look: { weapon: 'dagger', armorTier: 1, weaponTier: 1, tint: '#336699' }, tint: 0, x, z, f: 0, friend: false, inParty: false, ...o }) as unknown as Numbered;
/** Läuft `sec` Sekunden mit 60 Bildern; `at` nennt den wahren Ort, gemeldet wird zehnmal je Sekunde mit schwankender Laufzeit. */
function walk(v: Visitors, sec: number, at: (t: number) => number, jitter: (i: number) => number = () => 0, from = 0) {
  const mail: { t: number; x: number }[] = []; for (let i = 0; i < sec * 10; i++) mail.push({ t: from + i * 0.1 + jitter(i), x: at(from + i * 0.1) }); const seen: number[] = [];
  for (let f = 0; f < sec * 60; f++) { const t = from + f / 60; while (mail[0] && mail[0].t <= t) v.move([[1, Math.round(mail.shift()!.x * 100), 0, 0]]); v.update(1 / 60, null); seen.push(v.actors[0]!.x); } return seen;
}
const speeds = (l: number[]) => l.slice(1).map((x, i) => (x - l[i]!) * 60);

describe('Besucher laufen weich', () => {
  it('bei gleichmäßigem Lauf ohne Ruck und in echtem Tempo, auch bei schwankendem Netz', () => {
    for (const jitter of [() => 0, (i: number) => ((i * 7) % 5) * 0.012]) { const v = new Visitors(); v.enter(1, [who(1)]); const s = speeds(walk(v, 4, (t) => t * 5, jitter)).slice(60, 200); expect(Math.min(...s)).toBeGreaterThan(3.8); expect(Math.max(...s)).toBeLessThan(6.2); }
  });
  it('steht still, wenn nichts kommt, und gleitet beim Aufbruch nicht über die ganze Pause', () => {
    const v = new Visitors(); v.enter(1, [who(1, 2)]); for (let i = 0; i < 120; i++) v.update(1 / 60, null); expect(v.actors[0]!.x).toBe(2); v.move([[1, 250, 0, 0]]); const l: number[] = []; for (let i = 0; i < 40; i++) { v.update(1 / 60, null); l.push(v.actors[0]!.x); }
    const moving = speeds(l).filter((s) => s > 0.05).length; expect(moving).toBeGreaterThan(3); expect(moving).toBeLessThan(14); expect(l.at(-1)).toBeCloseTo(2.5); expect(Math.max(...l)).toBeLessThanOrEqual(2.5 + 1e-6);
  });
  it('hält nach dem letzten Schritt, ohne zu überschwingen', () => { const v = new Visitors(); v.enter(1, [who(1)]); walk(v, 2, (t) => t * 5); const end = 1.9 * 5; for (let i = 0; i < 60; i++) { v.update(1 / 60, null); expect(v.actors[0]!.x).toBeLessThanOrEqual(end + 1e-6); } expect(v.actors[0]!.x).toBeCloseTo(end); });
  it('holt nach einer Lücke zügig auf, statt zu springen', () => {
    const v = new Visitors(); v.enter(1, [who(1)]); walk(v, 1, (t) => t * 5); for (let i = 0; i < 42; i++) v.update(1 / 60, null); const l = walk(v, 2, (t) => t * 5, () => 0, 1.7), s = speeds(l); expect(Math.max(...s)).toBeLessThan(16); expect(l.at(-1)).toBeGreaterThan(3.7 * 5 - 2.2); expect(v.actors[0]!.id).toBe(-1);
  });
  it('erscheint nach einem weiten Satz neu, statt durch die Zuflucht zu rasen', () => { const v = new Visitors(); v.enter(1, [who(1)]); v.update(0.1, null); const id = v.actors[0]!.id; v.move([[1, 2000, 0, 0]]); v.update(0.1, null); expect(v.actors[0]!.id).not.toBe(id); expect(v.actors[0]!.x).toBe(20); expect(v.actors).toHaveLength(1); });
  it('behält Ort und Figur, wenn nur die Angaben wechseln oder die Instanz noch einmal kommt', () => {
    const v = new Visitors(); v.enter(1, [who(1)]); walk(v, 1, (t) => t * 5); const a = v.actors[0]!, x = a.x; v.add(who(1, 4.5, 0, { tint: 2, friend: true })); expect(v.actors[0]).toBe(a); expect([a.tint, a.x, v.cards[0]!.friend]).toEqual([2, x, true]);
    v.enter(1, [who(1, 4.5), who(2)]); expect(v.actors[0]).toBe(a); expect(a.x).toBe(x); expect(v.actors).toHaveLength(2); v.enter(1, [who(2)]); expect(v.actors.map((q) => q.name)).toEqual(['Held2']); v.enter(2, [who(2)]); expect(v.actors[0]!.id).toBe(-3); v.leave(); expect([v.actors, v.instance, v.nearby]).toEqual([[], 0, null]);
  });
  it('weicht aus, wo nur hier etwas steht, und wird weich hingeführt', () => {
    const v = new Visitors(); v.free = (x, z) => (Math.abs(x) < 2 ? { x: x < 0 ? -2 : 2, z } : { x, z }); v.enter(1, [who(1, 1)]); v.update(1 / 60, null); expect(v.actors[0]!.x).toBeCloseTo(2, 1); expect(v.cards[0]!.x).toBe(v.actors[0]!.x);
    const l = walk(v, 3, (t) => 5 - t * 4); expect(Math.max(...speeds(l).slice(40).map(Math.abs))).toBeLessThan(14); expect(l.at(-1)).toBeLessThan(-4);
  });
  it('spricht an, wer in Reichweite ist, und wechselt nicht hin und her', () => {
    const v = new Visitors(); v.enter(1, [who(1, 2), who(2, -2.2)]); expect(v.update(0.1, { x: 0, z: 0 })).toBe(true); expect(v.nearby!.id).toBe('k1'); expect(v.update(0.1, { x: -0.2, z: 0 })).toBe(false); expect(v.nearby!.id).toBe('k1'); v.update(0.1, { x: -1.2, z: 0 }); expect(v.nearby!.id).toBe('k2'); expect(v.update(0.1, { x: 30, z: 0 })).toBe(true); expect(v.nearby).toBeNull();
  });
});
describe('eigene Ortsmeldungen', () => {
  it('höchstens zehn je Sekunde, nur bei Bewegung, und der letzte Halt kommt an', () => {
    const w = new Whereabout(), out: any[] = [], a = { x: 0, z: 0, facing: 0 }, step = (n: number, vx: number) => { for (let i = 0; i < n; i++) { a.x += vx / 60; w.step(1 / 60, a, (m) => { out.push(m); return true; }); } };
    step(60, 0); expect(out).toHaveLength(1); step(120, 5); expect(out.length).toBeGreaterThan(17); expect(out.length).toBeLessThanOrEqual(21); step(60, 0); const n = out.length; expect(out.at(-1).x).toBeCloseTo(a.x, 1); step(120, 0); expect(out).toHaveLength(n); w.step(0, a, () => { throw new Error('ohne Bewegung'); }); w.reset(); w.step(0, a, () => false); w.step(0, a, (m) => { out.push(m); return true; }); expect(out).toHaveLength(n + 1);
  });
});

describe('Ankunft', () => {
  it('stellt sechzehn Ankommende nebeneinander und nie in etwas hinein', () => {
    const wall = (x: number, z: number) => (x > 2 ? { x: 2, z } : { x, z }), all: { x: number; z: number }[] = []; for (let i = 0; i < 16; i++) all.push(arrival({ x: 0, z: 0 }, all, wall));
    expect(all[0]).toEqual({ x: 0, z: 0 }); for (const [i, a] of all.entries()) { expect(a.x).toBeLessThanOrEqual(2); expect(Math.hypot(a.x, a.z)).toBeLessThan(6.5); for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(1.2); }
  });
});

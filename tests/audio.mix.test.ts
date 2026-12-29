import { describe, expect, it } from 'vitest';
import type { Cue } from '../src/audio/desk';
import { DUCKS, DUCK_BUSES, Ducking, FLOOR, OPEN_HZ, type DuckBus, type DuckName, type DuckRow } from '../src/audio/ducking';
import { Limits, SEND, limitsOf } from '../src/audio/mix';
import { CEILING, KNEE, clipCurve } from '../src/audio/mixer';
import { airHz, distanceGain, panOf, wetBoost } from '../src/audio/space';
import { SAFE, SLOTS, SLOTS_SMALL, admit, total, type Running } from '../src/audio/voices';

/** Regler, der die geplanten Punkte festhält und daraus den Wert zu jeder Zeit rechnet, wie es der Browser tut */
class Curve {
  points: { t: number; v: number; ramp: boolean }[] = [];
  cancelScheduledValues(t: number) { this.points = this.points.filter((p) => p.t < t); return this as any; }
  setValueAtTime(v: number, t: number) { this.points.push({ t, v, ramp: false }); return this as any; }
  exponentialRampToValueAtTime(v: number, t: number) { expect(v).toBeGreaterThan(0); expect(t).toBeGreaterThanOrEqual(this.points.at(-1)?.t ?? 0); this.points.push({ t, v, ramp: true }); return this as any; }
  at(t: number): number { let v = 1; for (const [i, p] of this.points.entries()) { if (p.t <= t) { v = p.v; continue; } if (p.ramp && i) { const a = this.points[i - 1]!; return a.v * (p.v / a.v) ** ((t - a.t) / (p.t - a.t)); } break; } return v; }
  db(t: number) { return 20 * Math.log10(this.at(t)); }
}
function desk() { let now = 1; const params = Object.fromEntries(DUCK_BUSES.map((b) => [b, new Curve()])) as Record<DuckBus, Curve>, filter = new Curve(); return { d: new Ducking(params, filter, () => now), params, filter, go: (t: number) => { now = t; } }; }

describe('Absenktabelle', () => {
  it.each(Object.keys(DUCKS) as DuckName[])('%s erreicht auf jedem Bus den Wert der Tabelle und kehrt rechtzeitig zurück', (name) => {
    const { d, params, filter, go } = desk(), row: DuckRow = DUCKS[name], hold = row.hold ?? 0.5, h = d.trigger(name); if (row.hold === null) { go(1 + row.in + hold); d.release(h); } const end = 1 + row.in + hold;
    for (const b of DUCK_BUSES) {
      const want = row.db[b] ?? 0, c = params[b]; if (!want) { expect(c.db(1 + row.in)).toBeCloseTo(0, 6); continue; }
      expect(Math.abs(c.db(1 + row.in) - want), b).toBeLessThan(0.5); expect(Math.abs(c.db(end - 0.001) - want), b).toBeLessThan(0.5); expect(c.db(end + row.out / 2), b).toBeCloseTo(want / 2, 1); expect(c.db(end + row.out + 0.001), b).toBeCloseTo(0, 3); expect(c.db(1 - 0.001)).toBe(0);
    }
    if (row.lowpass) { expect(filter.at(1 + row.in)).toBeCloseTo(row.lowpass, 0); expect(filter.at(end + row.out + 0.001)).toBeCloseTo(OPEN_HZ, 0); }
  });
  it('die stärkste gilt, nie die Summe, nie unter −14 dB, auch wenn alles zugleich kommt', () => {
    const { d, params } = desk(); d.trigger('heavyHit'); d.trigger('parry'); expect(params.world.db(1.05)).toBeCloseTo(-7, 1);
    for (const n of (Object.keys(DUCKS) as DuckName[]).filter((k) => k !== 'pet')) d.trigger(n); for (let t = 1; t < 6; t += 0.01) for (const b of DUCK_BUSES) expect(params[b].db(t)).toBeGreaterThanOrEqual(FLOOR - 1e-6);
  });
  it('folgt über viele zufällige Auslöser genau der Rechnung', () => {
    const { d, params, go } = desk(), names = Object.keys(DUCKS) as DuckName[]; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const open: any[] = [];
    for (let t = 1; t < 20; t += 0.1 + rnd() * 0.3) { go(t); const n = names[Math.floor(rnd() * names.length)]!, h = d.trigger(n); if ((DUCKS[n] as DuckRow).hold === null) open.push(h); if (open.length > 2) d.release(open.shift()); for (let k = 0.001; k < 0.1; k += 0.02) for (const b of DUCK_BUSES) expect(Math.abs(params[b].db(t + k) - d.level(b, t + k)), `${b} ${t}`).toBeLessThan(0.7); }
  });
  it('Gefahr senkt Eigenes höchstens um 3 dB, Eigenes senkt Gefahr nie', () => { for (const [n, r] of Object.entries(DUCKS) as [string, DuckRow][]) { expect(r.db.danger ?? 0, n).toBe(0); expect(r.db.own ?? 0, n).toBeGreaterThanOrEqual(-3); } expect(Object.keys(DUCKS)).not.toContain('lightHit'); });
  it('Dauerzeilen gehen mit der Lage an und aus, clear löst alles', () => {
    const { d, params, go } = desk(); d.hold('speech', true); d.hold('speech', true); go(3); expect(params.music.db(3)).toBeCloseTo(-6, 3); d.hold('speech', false); expect(params.music.db(3.7)).toBeCloseTo(0, 3); d.trigger('pause'); go(5); d.clear(); expect(params.world.db(5.3)).toBeCloseTo(0, 3);
  });
});

describe('Bündelung', () => {
  const rate = (name: string, limits: Cue['limits'], per: number, s = 10) => { const l = new Limits(); let n = 0; for (let t = 0; t < s; t += 1 / per) if (l.allow(limits ?? limitsOf(name), t)) n++; return n / s; };
  it('Partnertreffer höchstens sechsmal je Sekunde, schwere und leichte zusammen', () => { expect(rate('pt_light', undefined, 60)).toBeLessThanOrEqual(6.1); const l = new Limits(); let n = 0; for (let i = 0; i < 600; i++) if (l.allow(limitsOf(i % 2 ? 'pt_light' : 'pt_heavy'), i / 60)) n++; expect(n).toBeLessThanOrEqual(61); });
  it('ein Gegner schreit erst wieder nach 0,8 s Ruhe', () => { const l = new Limits(), hurt = [{ key: 'hurt', every: 0.25 }, { key: 'hurt:2', calm: 0.8 }]; const heard = [0, 0.3, 0.6, 1.3, 2.2].map((t) => l.allow(hurt, t)); expect(heard).toEqual([true, false, false, false, true]); });
});

describe('Vorrang: feste Plätze', () => {
  const v = (o: Partial<Running>): Running => ({ name: Math.random().toString(), group: 'own', prio: 1, vol: 0.5, dist: 5, start: 0, ...o });
  it('32 Plätze, auf dem Handy 24', () => { expect(total(SLOTS)).toBe(32); expect(total(SLOTS_SMALL)).toBe(24); });
  it('Eigenes ist von Fremdem nie zu verdrängen, auch nicht bei vollem Haus', () => {
    const full = (Object.keys(SLOTS) as (keyof typeof SLOTS)[]).flatMap((group) => Array.from({ length: SLOTS[group] }, () => v({ group, prio: 0, vol: 0.1 })));
    for (const group of Object.keys(SLOTS) as (keyof typeof SLOTS)[]) { const out = admit(full, v({ group, prio: 3, vol: 1, dist: 1 }), SLOTS, 1); expect(typeof out === 'object' ? out.group : out, group).toBe(group); }
  });
  it('füllt ein einziges Bild alle eigenen Plätze, weicht sein noch nicht erklungenes Beiwerk dem Treffer; Gleichwertiges und schon Erklungenes bleibt', () => {
    const now = 1, full = [...Array.from({ length: SLOTS_SMALL.own - 1 }, () => v({ start: now, prio: 2 })), v({ start: now, prio: 1 })], hit = v({ prio: 2 }); expect(admit(full, hit, SLOTS_SMALL, now)).toBe(full.at(-1)); expect(admit(full.map((x) => ({ ...x, prio: 2 as const })), hit, SLOTS_SMALL, now)).toBe(false);
    expect(admit(full.map((x) => ({ ...x, start: now - 0.02 })), hit, SLOTS_SMALL, now)).toBe(false);
  });
  it('nichts weicht in den ersten 80 ms', () => { const full = Array.from({ length: SLOTS.own }, () => v({ start: 1, prio: 0 })); expect(admit(full, v({ prio: 3 }), SLOTS, 1 + SAFE - 0.001)).toBe(false); expect(admit(full, v({ prio: 3 }), SLOTS, 1 + SAFE)).toBeTypeOf('object'); });
  it('bei Gefahr weicht die fernste, bei Fremdem die leiseste', () => {
    const d = Array.from({ length: SLOTS.danger }, (_, i) => v({ group: 'danger', prio: 3, dist: i })); expect(admit(d, v({ group: 'danger', prio: 3, dist: 2 }), SLOTS, 1)).toBe(d.at(-1)); expect(admit(d, v({ group: 'danger', prio: 3, dist: 20 }), SLOTS, 1)).toBe(false);
    const f = Array.from({ length: SLOTS.foe }, (_, i) => v({ group: 'foe', vol: 0.1 * (i + 1) })); expect(admit(f, v({ group: 'foe', vol: 0.4 }), SLOTS, 1)).toBe(f[0]); expect(admit(f, v({ group: 'foe', vol: 0.05 }), SLOTS, 1)).toBe(false);
  });
});

describe('Räumliches Hören und Ausgang', () => {
  it('Entfernung, Luft und Hall ändern sich stetig und in die richtige Richtung', () => { for (let d = 0; d < 40; d += 0.5) { expect(distanceGain(d + 0.5)).toBeLessThanOrEqual(distanceGain(d)); expect(airHz(d + 0.5)).toBeLessThanOrEqual(airHz(d)); expect(wetBoost(d + 0.5)).toBeGreaterThanOrEqual(wetBoost(d)); } expect(distanceGain(3)).toBe(1); expect(distanceGain(34)).toBe(0); expect(20 * Math.log10(distanceGain(8))).toBeCloseTo(-4.5, 1); });
  it('was im Bild links steht, klingt links, nie ganz außen', () => { const yaw = Math.PI * 1.25, left = { x: -Math.cos(yaw) * -10, z: Math.sin(yaw) * -10 }; expect(panOf(left, { x: 0, z: 0 }, yaw)).toBeLessThan(-0.5); expect(panOf({ x: left.x * 9, z: left.z * 9 }, { x: 0, z: 0 }, yaw)).toBe(-0.7); });
  it('die Kappung lässt Leises unverändert und bleibt unter der Decke', () => { const c = clipCurve(), n = c.length; let last = -9; for (let i = 0; i < n; i++) { const x = ((i / (n - 1)) * 2 - 1) * 4; expect(c[i]!).toBeGreaterThanOrEqual(last); last = c[i]!; if (Math.abs(x) <= KNEE) expect(c[i]).toBeCloseTo(x, 5); } expect(last).toBeLessThanOrEqual(CEILING); });
  it('Gefahr und Oberfläche bekommen keinen Hall', () => { expect([SEND.danger, SEND.ui]).toEqual([0, 0]); });
});

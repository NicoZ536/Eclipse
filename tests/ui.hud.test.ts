import { describe, expect, it } from 'vitest';
import type { LevelMap, MapRoom } from '../src/contracts/sim';
import { CooldownTrack, DamageTrail, clampToEdge, cooldownText, feedMerges, fromView, hitLabel, litRays, mergeable, phaseNotches, projectXp, rumoured, shapeOutline, toView } from '../src/ui/hud/logic';
import { HintGuide, type HintSense } from '../src/ui/hud/hintlogic';
import { traceContours, walkField } from '../src/ui/hud/contour';
import { Fog } from '../src/ui/hud/fog';

const room = (id: number, x: number, z: number, links: number[], type: MapRoom['type'] = 'combat'): MapRoom => ({ id, type, x, z, r: 5, name: type, links, depth: 0, tags: [] });
const map = (w: number, h: number, open: (x: number, z: number) => boolean, rooms: MapRoom[] = []): LevelMap => {
  const solid = new Uint8Array(w * h); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) solid[z * w + x] = open(x, z) ? 0 : 1;
  return { regionId: 'woods', seed: 1, w, h, solid, fill: new Uint8Array(w * h), ground: new Uint8Array(w * h), rooms, props: [], lights: [], spawn: { x: 0, z: 0, facing: 0 }, interactables: [], gates: [], arena: null };
};

describe('HUD: Richtungen', () => {
  it('Blickrichtung der Kamera zeigt auf der Karte nach oben, rechts bleibt rechts', () => {
    for (const yaw of [0, 0.7, Math.PI * 1.25, -2]) {
      const up = toView(Math.sin(yaw), Math.cos(yaw), yaw), right = toView(-Math.cos(yaw), Math.sin(yaw), yaw);
      expect(up.x).toBeCloseTo(0); expect(up.y).toBeCloseTo(-1); expect(right.x).toBeCloseTo(1); expect(right.y).toBeCloseTo(0);
    }
  });
  it('fromView kehrt toView um', () => { const v = toView(3, -7, 2.1), w = fromView(v.x, v.y, 2.1); expect(w.x).toBeCloseTo(3); expect(w.z).toBeCloseTo(-7); });
  it('Randpfeile bleiben auf dem Rahmen und zeigen nach außen', () => {
    const b = { x0: 0, y0: 0, x1: 200, y1: 100 }, o = { x: 0, y: 0, angle: 0, inside: false };
    clampToEdge(1100, 50, b, o); expect(o).toMatchObject({ x: 200, y: 50, angle: 0, inside: false });
    clampToEdge(100, -950, b, o); expect(o.y).toBeCloseTo(0); expect(o.x).toBeCloseTo(100); expect(o.angle).toBeCloseTo(-Math.PI / 2);
    clampToEdge(60, 40, b, o); expect(o).toMatchObject({ x: 60, y: 40, inside: true });
  });
});

describe('HUD: Werte', () => {
  it('letzter Strahl erst bei voller Ladung', () => { expect(litRays(0, 40)).toBe(0); expect(litRays(99.9, 40)).toBe(39); expect(litRays(100, 40)).toBe(40); });
  it('Abklingzeit: Anteil bezieht sich auf die gemessene Dauer', () => {
    const c = new CooldownTrack(); expect(c.step(8)).toBe(1); expect(c.step(4)).toBeCloseTo(0.5); expect(c.step(0)).toBe(0); expect(c.step(3)).toBe(1);
    expect(cooldownText(3.2)).toBe('4'); expect(cooldownText(0.43)).toBe('0,4'); expect(cooldownText(0)).toBe('');
  });
  it('Schadensspur hält kurz und schließt dann auf', () => {
    const t = new DamageTrail(); t.step(1, 0.1); expect(t.step(0.5, 0.1)).toBe(1); for (let i = 0; i < 60; i++) t.step(0.5, 0.05); expect(t.value).toBeCloseTo(0.5); expect(t.step(0.9, 0.1)).toBe(0.9);
  });
  it('Erfahrung läuft über mehrere Stufen und endet am Höchstlevel', () => {
    const need = (l: number) => l * 100; expect(projectXp({ level: 1, xp: 50 }, 300, need, 30)).toMatchObject({ level: 3, xp: 50, frac: 50 / 300 });
    expect(projectXp({ level: 2, xp: 0 }, 9999, need, 2).level).toBe(2);
  });
  it('Phasenmarken absteigend, ohne Ränder', () => { expect(phaseNotches([0.3, 0.7, 0, 1])).toEqual([0.7, 0.3]); expect(phaseNotches(undefined)).toEqual([]); });
  it('Schadenszahlen: Wörter, Vorzeichen, Zusammenfassung', () => {
    const e = { amount: 42, crit: true, blocked: false, shielded: false, heavy: false, dot: false }, f = String;
    expect(hitLabel(e, false, f)).toMatchObject({ text: '42!', cls: 'crit' }); expect(hitLabel(e, true, f).text).toBe('−42');
    expect(hitLabel({ ...e, amount: 0, blocked: true }, false, f).text).toBe('Geblockt'); expect(hitLabel({ ...e, amount: 0 }, false, f).text).toBe('Immun');
    expect(mergeable({ key: 'a', age: 0.5, dot: true }, 'a', true)).toBe(true); expect(mergeable({ key: 'a', age: 0.5, dot: false }, 'a', false)).toBe(false);
  });
  it('Funde sammeln sich nur gleichartig und zeitnah', () => {
    expect(feedMerges({ key: 'gold', amount: 1, t: 1 }, 'gold', 2)).toBe(true); expect(feedMerges({ key: 'gold', amount: 1, t: 1 }, 'gold', 9)).toBe(false); expect(feedMerges(undefined, 'gold', 1)).toBe(false); expect(feedMerges({ key: '', amount: 1, t: 1 }, '', 1)).toBe(false);
  });
});

describe('HUD: Zielanzeige', () => {
  it('Kegel, Rechteck, Kreis und Ring liegen in Blickrichtung', () => {
    const cone = shapeOutline({ k: 'cone', r: 4, arc: 1 }, 1, 2, 0).outer; expect(cone.slice(0, 2)).toEqual([1, 2]);
    for (let i = 2; i < cone.length; i += 2) { expect(Math.hypot(cone[i]! - 1, cone[i + 1]! - 2)).toBeCloseTo(4); expect(cone[i + 1]!).toBeGreaterThan(5); }
    const rect = shapeOutline({ k: 'rect', l: 6, w: 2 }, 0, 0, Math.PI / 2).outer; expect(Math.max(...rect.filter((_, i) => i % 2 === 0))).toBeCloseTo(6); expect(Math.max(...rect.filter((_, i) => i % 2))).toBeCloseTo(1);
    const c = shapeOutline({ k: 'circle', r: 2, offset: 3 }, 0, 0, 0).outer; expect(Math.max(...c.filter((_, i) => i % 2))).toBeCloseTo(5);
    expect(shapeOutline({ k: 'ring', r: 5, inner: 3 }, 0, 0, 0).inner).toBeTruthy();
  });
});

describe('Karte', () => {
  it('nennt unentdeckte Nachbarn, aber keine Geheimräume', () => {
    const m = { rooms: [room(0, 0, 0, [1, 2]), room(1, 9, 0, [0, 3]), room(2, 0, 9, [0], 'secret'), room(3, 18, 0, [1])] };
    expect(rumoured(m, [0]).map((r) => r.id)).toEqual([1]); expect(rumoured(m, [0, 1]).map((r) => r.id)).toEqual([3]);
  });
  it('Küstenlinien sind geschlossen und umschließen die begehbare Fläche', () => {
    const m = map(20, 20, (x, z) => Math.hypot(x + 0.5 - 10, z + 0.5 - 10) < 6 && Math.hypot(x + 0.5 - 10, z + 0.5 - 10) > 2), lines = traceContours(walkField(m), m.w, m.h);
    expect(lines.length).toBe(2);
    const area = (l: Float32Array) => { let a = 0; for (let i = 0; i < l.length; i += 2) { const j = (i + 2) % l.length; a += l[i]! * l[j + 1]! - l[j]! * l[i + 1]!; } return Math.abs(a / 2); };
    const [big, small] = lines.map(area).sort((a, b) => b - a); expect(big).toBeGreaterThan(90); expect(big).toBeLessThan(125); expect(small).toBeGreaterThan(4); expect(small).toBeLessThan(18);
  });
  it('Nebel weicht mit entdeckten Räumen und begangenen Wegen', () => {
    const m = map(60, 20, () => true, [room(0, 10, 10, [1]), room(1, 50, 10, [0])]), f = new Fog(m), v0 = f.version;
    expect(f.seen(10, 10)).toBe(false); f.sync([0]); expect(f.version).toBeGreaterThan(v0); expect(f.seen(10, 10)).toBe(true); expect(f.seen(50, 10)).toBe(false);
    const v1 = f.version; f.sync([0]); expect(f.version).toBe(v1); f.walk(30, 10); expect(f.seen(30, 10)).toBe(true); expect(f.version).toBeGreaterThan(v1);
  });
});

describe('Kartennebel', () => {
  it('verrät Geheimräume nicht im Vorbeigehen', () => {
    const m = map(60, 30, () => true, [room(0, 10, 10, []), room(1, 30, 22, [], 'secret')]), f = new Fog(m); f.sync([0]); f.walk(30, 12);
    expect(f.seen(30, 12)).toBe(true); expect(f.seen(30, 22)).toBe(false); f.sync([0, 1]); expect(f.seen(30, 22)).toBe(true);
  });
});

describe('Hinweise', () => {
  const base: HintSense = { foeNear: false, foeAttacking: false, abilityReady: false, lowLife: false, potions: 3, interact: false, hurt: 0, partnerDown: false, ult: false, items: 0, rooms: 1, kills: 0 };
  it('zeigt nie zwei zugleich, verschwindet bei Ausführung und bleibt dann aus', () => {
    const g = new HintGuide([]); let id = null as string | null; for (let i = 0; i < 40 && !id; i++) id = g.step(0.1, base); expect(id).toBe('move');
    g.done('move'); expect(g.step(0.1, base)).toBe(null); for (let i = 0; i < 100; i++) id = g.step(0.1, base); expect(id).toBe(null); expect(g.takeSeen()).toEqual(['move']); expect(g.takeSeen()).toEqual([]);
  });
  it('wählt das Dringendste, überspringt Gesehenes und läuft nach einigen Sekunden ab', () => {
    const g = new HintGuide(['move', 'attack']); let id = null as string | null; const s = { ...base, foeNear: true, lowLife: true };
    for (let i = 0; i < 40 && !id; i++) id = g.step(0.1, s); expect(id).toBe('potion'); for (let i = 0; i < 120; i++) id = g.step(0.1, base); expect(id).toBe(null); expect(g.takeSeen()).toEqual(['potion']);
  });
  it('was der Spieler schon kann, wird nicht mehr erklärt', () => { const g = new HintGuide([]); g.done('move'); g.done('attack'); let id = null as string | null; for (let i = 0; i < 100; i++) id = g.step(0.1, { ...base, foeNear: true }) ?? id; expect(id).toBe(null); });
});

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { Abilities, Synergies } from '../src/sim/registry';
import type { Zone } from '../src/contracts/sim';
import { hasShotLook } from '../src/render/fx/projectiles';
import { hasZoneLook } from '../src/render/fx/zonesLooks';
import { Steps } from '../src/render/fx/recipes/steps';
import * as THREE from 'three';
import { FxPool } from '../src/render/fx/pool';
import { MATE_COLORS, mateIndex } from '../src/render/fx/rings';
import { ALLY_COLORS } from '../src/ui/core/party';
import { ZoneMotion } from '../src/render/fx/zoneMotion';
import { hasRecipe, shapeOf } from '../src/render/fx/recipes/named';
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
/** alle Effektnamen, die Simulation und Inhalte senden */
function names() {
  const out = new Set<string>(), add = (s: string) => { for (const m of s.matchAll(/'([a-z]+(?:_[a-z]+)*)'/g)) out.add(m[1]!); };
  for (const f of [...files('src/sim'), ...files('src/data')]) {
    const t = readFileSync(f, 'utf8'); if (!/talents|affixes|items/.test(f)) for (const m of t.matchAll(/\bfx: ('[^,}\n]+|[a-z.]+ \? [^,}\n]+)/g)) add(m[1]!.replace(/^.*\?/, ''));
    for (const m of t.matchAll(/\b(?:burst|blast)\([^;\n]*?\}(?:\))?, '([a-z_]+)'/g)) out.add(m[1]!);
    for (const m of t.matchAll(/\b(?:beam|escapeBlink)\([^;\n]*?'([a-z_]+)'/g)) out.add(m[1]!);
    for (const m of t.matchAll(/\bblink\([^;\n]*?'([a-z_]+_step)'/g)) out.add(m[1]!);
    if (f.includes('/events/')) for (const m of t.matchAll(/\bfx\((?:[a-z]+\.)?w, [a-z.]+, ([^)]*)\)/g)) for (const q of (m[1]!.split(/, '(?:fire|ice|shadow|arcane|spirit)'|, [a-z]+ \?/)[0]!).matchAll(/'([a-z_]+)'/g)) out.add(q[1]!);
  }
  for (const d of Abilities.all()) for (const h of d.hits ?? []) if (h.fx) out.add(h.fx); return [...out].sort();
}
describe('Effektnamen', () => {
  it('jeder gesendete Name hat ein eigenes Rezept', () => { const l = names(); expect(l.length).toBeGreaterThan(110); expect(l.filter((n) => !hasRecipe(n))).toEqual([]); });
  it('jede Synergie hat eine eigene Geste', () => { expect(Synergies.ids().filter((id) => !hasRecipe(`syn_${id}`))).toEqual([]); });
  it('Kegel und Bahnen werden nie als Kreis gezeichnet', () => {
    const st = { s: null } as never, k = (fx: string, r: number) => shapeOf(st, { type: 'fx', fx, x: 0, z: 0, r, element: 'physical', dir: 0 }).k;
    expect(['earthsplitter', 'aftershock', 'lament', 'shield_bash', 'deathblades'].map((n) => k(n, 5))).toEqual(['rect', 'rect', 'cone', 'cone', 'cone']);
    for (const d of Abilities.all()) for (const h of d.hits ?? []) if (h.fx && (h.shape.k === 'rect' || h.shape.k === 'cone')) expect([h.fx, k(h.fx, h.shape.k === 'rect' ? h.shape.l : h.shape.r)]).toEqual([h.fx, h.shape.k]);
  });
});

/** Objektliteral um eine Fundstelle */
function literal(t: string, i: number) { let a = i, b = i, d = 0; while (a > 0) { a--; if (t[a] === '}') d++; else if (t[a] === '{' && d-- === 0) break; } d = 0; while (b < t.length) { if (t[b] === '{') d++; else if (t[b] === '}' && d-- === 0) break; b++; } return t.slice(a, b); }
/** Namen, die keine Zonen/Geschosse sind: Auftrittsarten, Tore, Waffen der Figuren */
const OTHER = new Set(['none', 'summon', 'emerge', 'portal', 'thorns', 'portcullis', 'veil', 'fire', 'sword_shield', 'staff', 'soulstaff', 'bow', 'look']);
describe('Darstellungsnamen', () => {
  it('jede Zone und jedes Geschoss hat eine eigene Zuordnung', () => {
    const zones = new Set<string>(), shots = new Set<string>(), either = new Set<string>();
    for (const f of [...files('src/sim'), ...files('src/data')]) { const t = readFileSync(f, 'utf8'); for (const m of t.matchAll(/\blook: ([^,}\n]+)/g)) for (const q of m[1]!.matchAll(/'([a-z_0-9]+)'/g)) { const x = literal(t, m.index), n = q[1]!; if (OTHER.has(n)) continue; (/\bshape\b/.test(x) ? zones : /\b(speed|pierce|homing|explode)\b/.test(x) ? shots : either).add(n); } }
    expect(zones.size).toBeGreaterThan(40); expect([...zones].filter((n) => !hasZoneLook(n)).sort()).toEqual([]); expect([...shots].filter((n) => !hasShotLook(n)).sort()).toEqual([]); expect([...either].filter((n) => !hasZoneLook(n) && !hasShotLook(n)).sort()).toEqual([]);
  });
  it('rotierende und wandernde Zonen laufen zwischen den Schritten weich, Sprünge bleiben Sprünge', () => {
    const m = new ZoneMotion(), z = { id: 1, x: 0, z: 0, rot: 3.1 } as Zone; m.at(z, 10, 1); z.rot = -3.1; z.x = 0.2; const a = { ...m.at(z, 11, 0.5) }; expect(Math.abs(Math.abs(a.rot) - Math.PI)).toBeLessThan(0.05); expect(a.x).toBeCloseTo(0.1); expect(m.at(z, 11, 1).x).toBeCloseTo(0.2); z.x = 9; expect(m.at(z, 12, 0.1).x).toBe(9);
  });
});

describe('Schritte aus der Strecke', () => {
  const setup = (n = 1, o: object = {}) => { const actors = Array.from({ length: n }, (_, i) => ({ id: (i + 1) * 5, x: 10, y: 0, z: 10, scale: 1, dead: false, action: null, ...o })), s = { state: { actors } } as never, st = new Steps(); let hits = 0, most = 0; return { actors, st, frame(dx = 0, skip = false) { for (const a of actors) a.x += dx; let k = 0; st.update(s, { x: 10, z: 10 }, () => skip, () => { hits++; k++; }); most = Math.max(most, k); }, get hits() { return hits; }, get most() { return most; } }; };
  it('ein Schritt je 2,1 m, im Stand keiner', () => { const t = setup(); for (let i = 0; i < 30; i++) t.frame(0); expect(t.hits).toBe(0); for (let i = 0; i < 105; i++) t.frame(0.1); expect(t.hits).toBeGreaterThanOrEqual(5); expect(t.hits).toBeLessThanOrEqual(6); });
  it('Sprünge, Aktionen, Höhe, Tote, Ferne und Unsichtbare zählen nicht', () => { const jump = setup(); for (let i = 0; i < 5; i++) { jump.frame(3); jump.frame(-3); } expect(jump.hits).toBe(0); for (const o of [{ action: {} }, { y: 1 }, { dead: true }, { x: 60 }]) { const t = setup(1, o); for (let i = 0; i < 60; i++) t.frame(0.1); expect(t.hits).toBe(0); } const h = setup(); for (let i = 0; i < 60; i++) h.frame(0.1, true); expect(h.hits).toBe(0); });
  it('höchstens drei Schritte je Bild', () => { const t = setup(20); for (let i = 0; i < 60; i++) t.frame(0.1); expect(t.hits).toBeGreaterThanOrEqual(6); expect(t.most).toBe(3); });
});

describe('Ringpuffer der Effekte', () => {
  const pool = (cap = 40, held = 0) => new FxPool(new THREE.Scene(), new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), cap, 4, ['a0'], 1, held);
  it('zeichnet im Dauerkampf nur, was noch läuft, statt den ganzen Vorrat', () => {
    const p = pool(200); let now = 1, most = 0; for (let i = 0; i < 600; i++) { now += 1 / 30; p.next(now + 0.3); p.flush(now); if (i > 60) most = Math.max(most, p.count); } expect(most).toBeLessThan(40); for (let i = 0; i < 20; i++) p.flush((now += 0.1)); expect(p.count).toBe(0);
  });
  it('überschreibt nichts Laufendes, solange Platz ist, und meldet jeden neuen Eintrag zum Hochladen an', () => {
    const p = pool(64, 2), live = new Map<number, number>(); let now = 1, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, buf = (p as unknown as { buf: THREE.InstancedInterleavedBuffer }).buf;
    for (let i = 0; i < 3000; i++) { now += 1 / 30; buf.clearUpdateRanges(); const fresh: number[] = []; for (const [o, t] of live) if (t <= now) live.delete(o); for (let n = Math.floor(rnd() * 3); n > 0; n--) { const until = now + 0.1 + rnd() * 0.8, o = p.next(until); expect(live.has(o), `Bild ${i}`).toBe(false); expect(o / 4).toBeGreaterThanOrEqual(2); live.set(o, until); fresh.push(o); }
      p.flush(now); for (const o of live.keys()) expect(o / 4).toBeLessThan(p.count); for (const o of fresh) expect(buf.updateRanges.some((r) => o >= r.start && o + 4 <= r.start + r.count), `Bild ${i}`).toBe(true); }
  });
});
describe('Platzfarben', () => {
  it('Bodenringe tragen dieselben Farben wie die Gruppenanzeige, der eigene Held zählt nicht mit', () => {
    expect([...MATE_COLORS]).toEqual([...ALLY_COLORS]); const l = [4, 9, 2, 7].map((id) => ({ id, kind: 'player' })).concat([{ id: 1, kind: 'enemy' }]) as never; expect([2, 7, 9].map((id) => mateIndex(l, 4, id))).toEqual([0, 1, 2]); expect(mateIndex(l, 2, 4)).toBe(0);
  });
});

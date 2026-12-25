/** Stimmen der beiden Kater: eigene Aufnahmen, am richtigen Ort, Gizmo schnurrt immer leiser als Kuschel. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Interactable } from '../src/contracts/sim';
import { CAT_SOUNDS, Cats } from '../src/audio/cats';
import { DUCKS } from '../src/audio/ducking';
import type { Cue, Desk, LoopCue, Scene } from '../src/audio/desk';
import { MANIFEST, SOUNDS } from '../src/audio/manifest';
import { CRY } from '../src/sim/world/cats';

const measured = JSON.parse(readFileSync(new URL('../tools/audio/messwerte.json', import.meta.url), 'utf8')) as Record<string, [number, number, number, null]>;
const stand = (speaker = false, regionId = 'hub') => {
  const cat = (id: string, x: number): Interactable => ({ id: x, kind: 'cat', x, z: 0, data: { cat: id, act: '', say: 0, take: 0, cry: 0, purr: 0, pat: [] } }) as any, k = cat('kuschel', 1), g = cat('gizmo', 2), plays: Cue[] = [], ready = new Set<string>(), quiet: boolean[] = []; let loops = new Map<string, LoopCue>(), here = true;
  const desk = { play: (c: Cue) => plays.push(c), loop: (id: string, c: LoopCue) => loops.set(id, c), ready: (n: string) => { ready.add(n); return here; }, stop() {}, retime() {}, duck: { hold: (n: string, on: boolean) => { expect(n).toBe('pet'); quiet.push(on); } } } as unknown as Desk, me = { x: 1.5, z: 1 }, s = { g: { localId: 7, map: { regionId }, state: { interactables: [k, g] } }, me, now: 10, dt: 1 / 60, speaker } as unknown as Scene, part = new Cats();
  const go = (sec: number) => { for (let i = 0; i < sec * 60; i++) { s.now += 1 / 60; loops = new Map(); part.update(s, desk); } return loops; }; go(0.1); return { k, g, me, s, plays, quiet, ready, go, load: (on: boolean) => { here = on; } };
};
/** So laut kommt eine Schleife an, dB */ const loud = (c: LoopCue) => SOUNDS[c.name]!.level + (c.db ?? 0);

describe('Kuschel und Gizmo', () => {
  it('jede Aufnahme liegt vor, und ihre Dauer stimmt mit dem offenen Maul überein', () => {
    for (const [id, list] of Object.entries(CRY)) { const files = [...MANIFEST.sfx[`cat_meow_${id}`]!, ...(id === 'gizmo' ? MANIFEST.sfx.cat_mew_gizmo! : [])]; expect(files).toHaveLength(3); files.forEach((f, n) => expect(Math.abs(measured[f]![0] - list[n]!), f).toBeLessThan(0.06)); }
    for (const n of CAT_SOUNDS) expect(MANIFEST.sfx[n], n).toBeTruthy();
  });
  it('ein Ruf klingt einmal, am Kater, in der Fassung, die die Simulation nennt; Gizmos dritter ist deutlich leiser', () => {
    const x = stand(); x.g.data = { ...x.g.data, say: 1, take: 1, cry: 0.6, act: 'meow' }; x.go(1); expect(x.plays).toMatchObject([{ name: 'cat_meow_gizmo', take: 1, at: { x: 2, z: 0 } }]); x.g.data = { ...x.g.data, say: 2, take: 2 }; x.go(0.1); x.k.data = { ...x.k.data, say: 1, take: 2 }; x.go(0.1);
    expect(x.plays.slice(1)).toMatchObject([{ name: 'cat_mew_gizmo', take: 0 }, { name: 'cat_meow_kuschel', take: 2, at: { x: 1 } }]); expect(SOUNDS.cat_mew_gizmo!.level).toBeLessThanOrEqual(SOUNDS.cat_meow_gizmo!.level - 6);
  });
  it('wer dazukommt, hört keinen alten Ruf, und außerhalb der Zuflucht ist nichts', () => { const x = stand(); expect(x.plays).toEqual([]); const y = stand(false, 'woods'); y.k.data = { ...y.k.data, say: 1, purr: 1 }; expect(y.go(1).size).toBe(0); expect(y.plays).toEqual([]); });
  it.each([[false, 6], [true, 10]] as const)('Gizmo schnurrt immer leiser als Kuschel (kleiner Lautsprecher: %s)', (speaker, less) => {
    // Kleine Lautsprecher nehmen Kuschel rund 5 dB, Gizmo unter 1 dB: Dort muss der Abstand im Auftrag größer sein
    const x = stand(speaker); for (const purr of [1, 0.65, 0.35]) { x.k.data = { ...x.k.data, purr }; x.g.data = { ...x.g.data, purr }; const l = x.go(6), k = l.get('cat:kuschel')!, g = l.get('cat:gizmo')!; expect(loud(k) - loud(g)).toBeGreaterThanOrEqual(less); expect([k.at!.x, g.at!.x]).toEqual([1, 2]); expect(k.name).toBe(speaker ? 'cat_purr_kuschel_small' : 'cat_purr_kuschel'); }
  });
  it('das Schnurren schwillt an und klingt aus, unter dem eigenen Ruf tritt es zurück', () => {
    const x = stand(), at = (l: Map<string, LoopCue>) => l.get('cat:kuschel')?.db ?? -99; x.k.data = { ...x.k.data, purr: 1 }; const a = at(x.go(0.15)), b = at(x.go(3)); expect(a).toBeLessThan(-6); expect(b).toBeCloseTo(0, 0); x.k.data = { ...x.k.data, say: 1, cry: 1 }; expect(at(x.go(0.5))).toBeLessThan(-6); expect(at(x.go(1))).toBeCloseTo(0, 0); x.k.data = { ...x.k.data, purr: 0 }; expect(at(x.go(0.5))).toBeGreaterThan(-20); expect(x.go(4).size).toBe(0);
  });
  it('fehlt die Aufnahme noch, kommt der Ruf gleich nach oder gar nicht, nie zu spät zum Maul', () => { const x = stand(), cry = (n: number, wait: number) => { x.load(false); x.k.data = { ...x.k.data, say: n, cry: 1 }; x.go(wait); x.load(true); x.go(0.1); return x.plays.length; }; expect(cry(1, 0.2)).toBe(1); expect(cry(2, 0.5)).toBe(1); });
  it('geladen wird es erst in ihrer Nähe', () => { const x = stand(); expect(x.ready.has('cat_purr_gizmo')).toBe(true); x.ready.clear(); x.me.x = 40; x.go(2); expect(x.ready.size).toBe(0); });
  it('blinzeln, treteln und dösen bleibt still: geschnurrt wird nur unter der Hand', () => { const x = stand(); for (const act of ['blink', 'knead', '', 'blink']) { for (const i of [x.k, x.g]) i.data = { ...i.data, act, doze: 1 }; expect(x.go(3).size).toBe(0); } expect(x.plays).toEqual([]); });
  it('solange ich selbst streichle, treten Musik und alles Übrige zurück, die Kater nicht', () => {
    const x = stand(); x.k.data = { ...x.k.data, pat: [3], purr: 1 }; x.go(1); expect(x.quiet, 'jemand anderes streichelt').toEqual([]); x.k.data = { ...x.k.data, pat: [3, 7] }; const l = x.go(1); expect(x.quiet).toEqual([true]); expect(l.get('cat:kuschel')!.bus).toBe('own'); x.k.data = { ...x.k.data, pat: [] }; x.go(1); expect(x.quiet).toEqual([true, false]);
    const row: { db: Record<string, number> } = DUCKS.pet; expect(row.db.music).toBeLessThanOrEqual(-12); expect(row.db.music, 'leise, nicht weg').toBeGreaterThanOrEqual(-16); for (const b of ['world', 'hall', 'ally', 'foe']) { expect(row.db[b], b).toBeLessThanOrEqual(row.db.music! - 3); expect(row.db[b], b).toBeGreaterThanOrEqual(-20); } expect(row.db.own).toBeUndefined();
  });
});

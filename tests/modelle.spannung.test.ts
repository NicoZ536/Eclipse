/** Hautgewichte der fertigen Figuren: In keiner Bewegung zieht sich etwas lang (tools/modelle/spannung.ts) */
import './packs.all';
import './modelle.dateien';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeModel } from '../src/render/imported/format';
import { figureFiles, posesOf } from '../tools/modelle/posen';
import { measure, relax, withWeights } from '../tools/modelle/spannung';

const SAMPLE = ['run', 'attack1', 'heavy', 'cast', 'hit', 'downed'] as const;
const read = (name: string) => ['data', 'close'].map((dir) => new URL(`../src/render/imported/${dir}/${name}.bin`, import.meta.url)).filter((url) => existsSync(url)).map((url) => new Uint8Array(readFileSync(url)));

describe('Hautgewichte', () => {
  it.each(figureFiles())('%s zieht sich in keiner Bewegung lang', (name) => {
    for (const file of read(name)) {
      const { poses, rig } = posesOf(name, decodeModel(file.slice().buffer), SAMPLE); expect(poses.length).toBeGreaterThan(10); const { most, sum } = measure(file, rig, poses);
      expect(most, `${name}: längste Dehnung; nach jeder Umwandlung „node tools/modelle/entspannen.mjs ${name}“`).toBeLessThan(0.45); expect(sum, `${name}: Summe`).toBeLessThan(100);
    }
  }, 60_000);
  it('gleicht falsch gebundene Orte aus und lässt gut gebundene in Ruhe', () => {
    const file = read('frost_nurse')[0]!, d = decodeModel(file.slice().buffer), { poses, rig } = posesOf('frost_nurse', d, SAMPLE), good = measure(file, rig, poses);
    const names = d.bones!, left = names.indexOf('legL'), right = names.indexOf('legR'), of = new Map<number, number[]>();
    for (let v = 0; v < d.n; v++) { const row = new Array<number>(names.length).fill(0); for (let j = 0; j < 4; j++) row[d.skinIndex[v * 4 + j]!]! += d.skinWeight[v * 4 + j]!; of.set(d.place[v]!, row); }
    // Der Rock hängt wieder abwechselnd an beiden Beinen
    const torn = withWeights(file, d, (place) => { const row = of.get(place)!; if (row[left]! + row[right]! + row.reduce((sum, w, b) => sum + (names[b]!.startsWith('gown') ? w : 0), 0) < 0.3) return row; const on = place % 2 ? left : right; return row.map((_, b) => (b === on ? 1 : 0)); });
    const bad = measure(torn, rig, poses); expect(bad.sum).toBeGreaterThan(good.sum * 3 + 5);
    const healed = relax(torn, rig, poses); expect(healed.before.sum).toBeCloseTo(bad.sum, 3); expect(healed.after.sum).toBeLessThan(bad.sum / 5); expect(measure(healed.file, rig, poses).sum).toBeLessThan(bad.sum / 4);
    const again = decodeModel(healed.file.slice().buffer); expect(again.n).toBe(d.n); expect([...again.position.slice(0, 300)]).toEqual([...d.position.slice(0, 300)]);
  }, 60_000);
});

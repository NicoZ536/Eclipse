/** Haut und Weg gezeichneter Lider (src/render/imported/lids.ts, tools/modelle/lidweg.mjs): Ton, Punktierung und Lidweg gehören zum Gesicht, geschlossen steht kein fremdes Plättchen vor dem Auge */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeModel } from '../src/render/imported/format';
import { lidSkin } from '../src/render/imported/lids';

const DIR = new URL('../src/render/imported/', import.meta.url), HEAD = 0.28;
/** wird gesondert gepflegt */ const APART = new Set(['npc_veyra']);

describe('Gezeichnete Lider', () => {
  for (const dir of ['data', 'close']) it(dir, () => {
    let seen = 0;
    for (const file of readdirSync(new URL(dir, DIR)).filter((f) => f.endsWith('.bin') && !/^[aswuo]_/.test(f) && !APART.has(f.slice(0, -4)))) {
      const d = decodeModel(new Uint8Array(readFileSync(new URL(`${dir}/${file}`, DIR))).slice().buffer), skin = lidSkin(d, HEAD); if (!skin) continue; seen++;
      expect(d.lidWay, `${file}: node tools/modelle/lidweg.mjs`).toHaveLength(2);
      // Der Ton kommt aus Farben, die im Gesicht wirklich vorkommen (die Lider selbst zählen nicht)
      const lids = new Set([...skin.points].map((v) => d.look[v]!)), tones = d.looks.filter((_, i) => !lids.has(i)).map((l) => l.c);
      for (let i = 0; i < skin.points.length; i += 7) { const c = skin.color.subarray(i * 3, i * 3 + 3); expect(Math.min(...tones.map((t) => Math.max(...t.map((x, k) => Math.abs(x - c[k]!))))), `${file}: Ton des Lids`).toBeLessThan(0.12); }
      // Strichlage in Metern vor dem Gesicht: geschlossen nirgends gedehnt
      if (skin.stipple) skin.points.forEach((v, i) => expect(skin.hatch[i * 2]).toBeCloseTo(d.position[v * 3]!, 5));
    }
    expect(seen).toBeGreaterThan(20);
  });
});

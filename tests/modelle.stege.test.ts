/** Stege: Keine grobe Netzstufe verbindet Hand oder Unterarm mit dem Leib, sonst spannt sich beim Heben des Arms eine schwarze Haut (tools/modelle/steg.ts) */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeModel } from '../src/render/imported/format';
import { bridges, KEEP } from '../tools/modelle/steg';

const DIR = new URL('../src/render/imported/', import.meta.url);

describe('Stege in groben Netzstufen', () => {
  for (const dir of ['data', 'close']) it(`${dir}: keine Figur hat einen (sonst: node tools/modelle/stege.mjs)`, () => {
    const found: string[] = [];
    for (const file of readdirSync(new URL(dir, DIR)).filter((f) => f.endsWith('.bin') && !/^[aswuo]_/.test(f) && !KEEP.has(f.slice(0, -4)))) {
      const d = decodeModel(new Uint8Array(readFileSync(new URL(`${dir}/${file}`, DIR))).slice().buffer);
      for (const level of [1, 2] as const) { const n = bridges(d, level, dir === 'close').length; if (n) found.push(`${file} Stufe ${level}: ${n}`); }
    }
    expect(found).toEqual([]);
  });
});

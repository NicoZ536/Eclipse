import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ORDER } from '../src/render/environment/types';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
describe('Verwerfen im Shader', () => {
  it('Was früh enden soll, endet mit einer eigenen Abfrage: ANGLE streicht alles, was unmittelbar hinter `discard` steht', () => {
    // `if(x){ discard; return; }` oder `discard; return;` käme auf dem iPhone ohne `return` an, der Shader liefe weiter (docs/befunde/opt6-p14.md)
    for (const f of files('src/render')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/discard;\s*return/);
  });
  it('Wasser und offene Sichtfenster kommen nach dem, was sie verdeckt, aber vor dem Boden unter ihnen', () => {
    for (const k of ['hole', 'water'] as const) { expect(ORDER[k]).toBeGreaterThan(ORDER.grass); expect(ORDER[k]).toBeGreaterThan(ORDER.tall); expect(ORDER[k] + 0.1).toBeLessThan(ORDER.ground); } expect(Math.max(...Object.values(ORDER))).toBeLessThan(0);
  });
});

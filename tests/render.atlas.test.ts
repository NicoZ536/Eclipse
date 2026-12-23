import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('meldet, wenn sich die Zeichnungen im Sprite-Atlas ändern: dann in fx/pool.ts die Tabelle SPRITE_HULL neu ausmessen und hier den Fingerabdruck nachtragen', () => {
  const src = readFileSync(new URL('../src/render/core/textures.ts', import.meta.url), 'utf8'), from = src.indexOf('const SPRITE ='), to = src.indexOf('`;', from), noise = src.slice(src.indexOf('const NOISE ='), src.indexOf('`;')); expect(from).toBeGreaterThan(0);
  expect(createHash('sha1').update((noise + src.slice(from, to)).replace(/\s+/g, ' ')).digest('hex').slice(0, 12)).toBe('447d9007519c');
});

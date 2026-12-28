import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HUB_NPCS } from '../src/data/npcs';
import { personOf } from '../src/audio/utter';
import { KEEPER } from '../src/ui/panels/buildings/keepers';
import { speakerGlyph } from '../src/ui/panels/dialog';

const root = resolve(__dirname, '..'), KEEP = [join('src', 'data', 'patchnotesOlder.ts')]; // alte Patchnotes bleiben, wie sie waren
const files = (dir: string): string[] => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.(ts|mjs|css|html|json|webmanifest)$/.test(e.name) ? [join(dir, e.name)] : []));

describe('Namen', () => {
  it('ihr früherer Name steht in keinem Text mehr; nur die kleingeschriebene Kennung bleibt', () => {
    const all = ['index.html', ...files('src'), ...files('server'), ...files('public')].filter((f) => !KEEP.includes(f)); expect(all.length).toBeGreaterThan(300);
    expect(all.filter((f) => /\bV(eyra|EYRA)/.test(readFileSync(join(root, f), 'utf8')))).toEqual([]);
  });
  it('die Portalwächterin heißt überall Reesa und behält Zeichen und Laut', () => { expect(HUB_NPCS.find((n) => n.id === 'veyra')!.name).toBe('Reesa'); expect(KEEPER.portal.name).toBe('Reesa'); expect(speakerGlyph('Reesa', 'talk')).toBe('portal'); expect(personOf(undefined, 'Reesa')).toBe('veyra'); });
});

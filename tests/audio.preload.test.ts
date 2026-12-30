import { expect, it } from 'vitest';
import '../src/sim/content';
import { MANIFEST } from '../src/audio/manifest';
import { bossSounds, midbossSounds, regionSounds, voicesOf } from '../src/audio/preload';
import { Enemies, Regions } from '../src/sim/registry';

/** Ein Name ohne Klang fällt sonst niemandem auf: Er lädt still nichts vor, und der erste Einsatz im Kampf kommt zu spät. */
it('Vorladelisten nennen nur Klänge, die es gibt', () => {
  const lost = new Set<string>(), check = (who: string, l: readonly string[]) => { for (const n of l) if (n && !MANIFEST.sfx[n]) lost.add(`${who}: ${n}`); };
  for (const e of Enemies.all()) { check(e.id, voicesOf(e.id)); if (e.boss) check(e.id, bossSounds(e.id as never, 4)); if (e.midboss) check(e.id, midbossSounds(e.id as never)); }
  for (const r of Regions.all()) check(r.id, regionSounds(r.id as never));
  expect([...lost]).toEqual([]);
});

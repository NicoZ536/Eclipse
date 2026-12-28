/** Umkehr aus dem Lauf, alle Gegner und Bosse: Hüfte und Brust springen auch bei 120 Bildern je Sekunde nicht. Ein Satz in einem einzigen Bild zeigt sich daran, dass der Ruck mit der Bildrate wächst. */
import './packs.all';
import './modelle.dateien';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FOES } from './figures.alle.kit';
import { REVERSALS, whip } from './figures.motion.kit';

/** Tief gebückt und lang: Kopf und Brust schwenken weit aus. Gemessen bei 60, 120 und 240 Bildern 192, 217 und 250, es ist also ein echter Schwenk und kein Sprung. */
const WIDE: Record<string, number> = { snow_lurker: 235 }, MOST = 125;

describe('Umkehr der Gegner und Bosse', () => {
  beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(0.5); }); afterEach(() => { vi.restoreAllMocks(); });
  it.each(FOES)('%s kehrt ohne Satz um', (id) => {
    for (const form of REVERSALS) for (const fps of [60, 120]) { const r = whip(id, null, form, fps); expect(r.push, `${id} ${form[0]} bei ${fps}`).toBeLessThan(WIDE[id] ?? MOST); }
  }, 60_000);
});

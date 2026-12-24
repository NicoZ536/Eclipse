/** Nichts bleibt liegen: Was je Umlauf entsteht, geht mit dem Umlauf. Gefunden mit e2e/umlauf.mjs. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { FigureLook, GearSlot } from '../src/contracts/sim';
import { ITEM_BASES as BASES } from '../src/data/items/bases';
import { cachedModels, createPreviewFigure, figureModel } from '../src/render/figures';
import { knownShadow } from '../src/render/figures/core/shadow';
import { qualityFor } from '../src/render/quality';

describe('Heldenmodelle', () => {
  it('was aus dem Vorrat fällt, geht auch von der Grafikkarte: gleich oder mit dem letzten Träger', () => {
    const q = qualityFor('low'), open = new Map<THREE.BufferGeometry, number>(), helms = BASES.filter((b) => b.slot === 'helm' && b.look).slice(0, 6), boots = BASES.filter((b) => b.slot === 'boots' && b.look).slice(0, 5), looks: FigureLook[] = helms.flatMap((h) => boots.map((b) => ({ weapon: 'daggers', armorTier: 1, weaponTier: 1, tint: '#5a3fa0', gear: { helm: h.id, boots: b.id } as Partial<Record<GearSlot, string>> })));
    expect(looks.length).toBeGreaterThan(20); const kept = createPreviewFigure('shade', looks[0]!, q), first = figureModel('shade', looks[0]!, 1);
    for (const [i, l] of looks.entries()) { const f = i ? createPreviewFigure('shade', l, q) : kept, m = figureModel('shade', l, 1); for (const g of [m.geometry, knownShadow(m.solid ?? m.geometry)]) if (g && !open.has(g)) { open.set(g, i); g.addEventListener('dispose', () => open.delete(g)); } if (i) f.dispose(); }
    const live = new Set([...cachedModels()].flatMap((m) => [m.geometry, knownShadow(m.solid ?? m.geometry)])); expect([...open].filter(([g]) => !live.has(g)).map(([, i]) => i).every((i) => i === 0)).toBe(true); expect(open.has(first.geometry)).toBe(true); // das getragene bleibt …
    kept.dispose(); expect(open.has(first.geometry)).toBe(false); // … bis es keiner mehr trägt
  });
});

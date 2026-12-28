/** Beinteile und Stiefel aus dem Generator: jede eingetragene Datei wird an jedem Helden angelegt und mit demselben Maß gemessen wie die Baupläne. */
import './modelle.dateien';
import { expect, it } from 'vitest';
import { CLASS_IDS } from '../src/contracts/ids';
import { ITEM_BASES } from '../src/data/items';
import { BUILDS } from '../src/render/figures/gear/wear';
import { importedFile, importedName } from '../src/render/imported';
import { body, Cloud, loosest, outside, PLACES, put, shows } from './figures.sitz.kit';

const LIMBS = PLACES.filter((p) => p.slot === 'legs' || p.slot === 'boots');
for (const detail of [0.95, 0.78]) for (const id of CLASS_IDS) it(`Dateien an Bein und Fuß: ${id}, Stufe ${detail}`, () => {
  const d = body(id), cloud = new Cloud(d), bad: string[] = [];
  for (const place of LIMBS) for (const base of ITEM_BASES.filter((b) => b.slot === place.slot && importedName('items', b.id))) {
    expect(importedFile(importedName('items', base.id)!), `${base.id} geladen`).toBeTruthy();
    const { piece, fit } = put(id, d, place.slot, base.id, place.draw, detail), skirt = place.limb === 'shin' ? BUILDS[id].skirt : undefined;
    if (!piece.tris) { bad.push(`${base.id} leer`); continue; }
    if (skirt) { const out = outside(piece, fit, skirt.hem); if (out) bad.push(`${base.id} ${out} Punkte durch den Rock`); continue; }
    const gap = loosest(piece, cloud, 0.028); if (gap) bad.push(`${base.id} schwebt ${(gap * 100).toFixed(1)} cm`);
    for (const side of [1, -1] as const) { const part = shows(piece, fit, place.limb, side, 0.002); if (part > 0.02) bad.push(`${base.id} Körper schaut hervor ${(part * 100).toFixed(1)} %`); }
  }
  expect(bad).toEqual([]);
}, 120_000);

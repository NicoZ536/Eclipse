/** Speicher im Vorrat: Gegner anderer Gebiete lassen ihr volles Netz los, Modelldateien ihre ausgepackten Felder. Beides muss Feld für Feld gleich wiederkommen. */
import './packs.all';
import './modelle.dateien';
import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { figureModel, shelve } from '../src/render/figures';
import { dropSolid, regainSolid } from '../src/render/figures/core/solid';
import { knownShadow, shadowGeometry } from '../src/render/figures/core/shadow';
import { finishSteps } from '../src/render/figures/core/tables';
import { castOf } from '../src/render/stage';
import { importedFile } from '../src/render/imported';

const copy = (g: THREE.BufferGeometry) => ({ index: g.index!.array.slice(), body: g.userData.body, unseen: g.userData.unseen, moved: g.userData.moved?.slice(), at: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, { array: (a as THREE.BufferAttribute).array.slice(), size: a.itemSize, normalized: a.normalized }])) });
const foes = [...new Set(EXPEDITION_REGIONS.flatMap((r) => castOf(r, null)))].sort();

describe('volles Netz auf Abruf', () => {
  it.each(foes)('%s', (id) => {
    const m = figureModel(id, null, 0.65); if (!m.solid) return; const was = copy(m.solid), shade = shadowGeometry(m.solid, m.height, 18);
    shelve(m); if (!m.again || /^cap_twins|^twin_image/.test(id)) return void expect(m.solid).toBeDefined();
    expect(m.solid).toBeUndefined(); expect(knownShadow(m.geometry)).toBe(shade);
    expect(figureModel(id, null, 0.65, true).solid, 'nebenher').toBeUndefined();
    finishSteps(regainSolid(m)); expect(copy(m.solid!)).toEqual(was); expect(knownShadow(m.solid!)).toBe(shade);
  });
  it('wer getragen wird, behält es', () => { const m = figureModel(foes.find((id) => figureModel(id, null, 0.65).again)!, null, 0.65); m.worn = 1; dropSolid(m); expect(m.solid).toBeDefined(); m.worn = 0; });
  it('wer das Modell sonst verlangt, bekommt es ganz', () => { const id = foes.find((x) => figureModel(x, null, 0.65).again)!, m = figureModel(id, null, 0.65); shadowGeometry(m.solid!, m.height, 18); shelve(m); expect(m.solid).toBeUndefined(); expect(figureModel(id, null, 0.65).solid).toBeDefined(); });
});
describe('Modelldateien', () => {
  it('freigegebene Felder kommen gleich wieder', () => {
    const f = importedFile(foes.find((id) => importedFile(id))!) as unknown as { data: object; close(): void }, was = f.data, same = structuredClone(was); f.close(); expect(f.data).not.toBe(was); expect(f.data).toEqual(same);
  });
});

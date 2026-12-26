/** Nur Ketten, die etwas bewegen, rechnen mit: Fällt der Umhang des Bauplans weg, läuft er nicht unsichtbar weiter. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import { createFigure } from '../src/render/figures';
import { wornChains } from '../src/render/figures/anim/worn';
import { bipedRig, body } from '../src/render/figures/core/rig';
import { bakeNow, Sculpt } from '../src/render/figures/core/sculpt';
import { cloth } from '../src/render/figures/parts/body';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { MODELS } from '../src/render/figures/models';
import { qualityFor } from '../src/render/quality';
import { importedFile } from '../src/render/imported';

function twoChains() {
  const rig = bipedRig(body({}));
  for (const [name, x] of [['links', -0.2], ['mitte', 0], ['rechts', 0.2]] as const) rig.chain(name, 'head', [[x, 1.5, -0.2], [x, 1.3, -0.2], [x, 1.1, -0.2]], name === 'rechts' ? { side: 'mitte' } : {});
  return rig;
}
const baked = (s: Sculpt) => { const g = s.finish(); bakeNow(g); return g; };
const strand = (s: Sculpt, x: number, skin: string) => s.tube([[x, 1.5, -0.2], [x, 1.2, -0.2]], 0.02, cloth('#ffffff'), { skin, seg: 5, steps: 2 });

describe('Ketten einer Figur', () => {
  it('fallen weg, wenn nichts an ihnen hängt, und Nachbarn verweisen weiter richtig', () => {
    const rig = twoChains(), s = new Sculpt(rig, 1);
    strand(s, 0, 'mitte1'); strand(s, 0.2, 'rechts0');
    const worn = wornChains(rig, baked(s));
    expect(worn.map((c) => c.name)).toEqual(['mitte', 'rechts']);
    expect(worn[1]!.side).toBe(0);
  });
  it('bleiben, wenn nur ein Anhängsel an ihnen hängt', () => {
    const rig = twoChains(); rig.bone('x_laterne', 'links1', [-0.2, 1.1, -0.2]);
    const s = new Sculpt(rig, 1); strand(s, -0.2, 'x_laterne');
    expect(wornChains(rig, baked(s)).map((c) => c.name)).toEqual(['links']);
  });
  it('rechnen bei Figuren aus Modelldateien nur, soweit das Modell sie nutzt', () => {
    const q = qualityFor('high'); let all = 0, run = 0;
    for (const id of Object.keys(MODELS)) {
      if (!importedFile(id)) continue;
      const f = createFigure({ ...IDLE_ACTOR, kind: 'enemy', defId: id, look: null } as never, q) as never as { chains: { sims: { def: { name: string; first: number; count: number } }[] }; model?: { rig: { chains: unknown[] } }; dispose(): void };
      const rig = f.model!.rig; all += rig.chains.length; run += f.chains.sims.length;
      f.dispose();
    }
    expect(run).toBeLessThan(all);
  }, 240_000);
});

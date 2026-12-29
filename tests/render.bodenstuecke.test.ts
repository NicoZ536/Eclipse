import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import '../src/sim/world/quests';
import { buildField, propY } from '../src/render/environment/field';
import { generateLevel } from '../src/sim/world/generator';
import { doorCases, questCases } from './overlap.maps';

/** Große flache Bodenstücke: Halbmesser und Höhe der niedrigsten breiten Fläche (m) */
const PIECES: Record<string, [r: number, top: number]> = { hammer_pad: [2.1, 0.03], plinth: [2, 0.075], straw_mat: [1.8, 0.02], fur_rug: [1.4, 0.03], rail_track: [1.9, 0.06] };

describe('Flache Bodenstücke', () => {
  it('der Boden stößt nirgends durch sie hindurch, und ihr Rand schwebt nicht', () => {
    const seen = new Set<string>(), bad: string[] = [];
    for (const { name, spec } of [...doorCases(), ...questCases().filter((c) => /^ash_(pay|giant|bricks)@/.test(c.name))]) {
      const m = generateLevel(spec), f = buildField(m);
      for (const p of m.props) {
        const piece = PIECES[p.kind]; if (!piece || p.scale === 0) continue; seen.add(p.kind); const s = p.scale ?? 1, y = propY(f, p);
        for (let a = 0; a < 24; a++) for (const part of [0, 0.35, 0.7, 1]) {
          const x = p.x + Math.sin(a) * piece[0] * s * part, z = p.z + Math.cos(a) * piece[0] * s * part, ground = f.heightAt(x, z);
          if (f.sdAt(x, z) > -0.7) continue; // Böschung: Dort steigt oder fällt der Boden mit Absicht
          if (ground > y + piece[1] * s - 0.008 || ground < y - 0.02) { bad.push(`${name} ${p.kind}: Boden ${ground.toFixed(3)}, Stück ${y.toFixed(3)} bei Größe ${s}`); break; }
        }
      }
    }
    expect([...seen].sort()).toEqual(Object.keys(PIECES).sort()); expect(bad).toEqual([]);
  }, 120000);
});

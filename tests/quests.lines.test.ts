/** Lichterketten, Wimpel und Wäsche spannen sich nicht durch ein Ziel: Ihr Umriss am Boden sind nur zwei Pfosten, darum merkt das die Prüfung auf Überschneidungen nicht. Im Bild liefe die Leine quer durch den Käfig. */
import { expect, it } from 'vitest';
import type { QuestSpec } from '../src/contracts/sim';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { HUNT_QUESTS } from '../src/data/hunts/quests';
import { generateLevel } from '../src/sim/world/generator';
import { siteOf } from '../src/sim/world/gen/sites';
import { spec } from './helpers';

/** halbe Länge der Leine, m */ const HALF: Partial<Record<string, number>> = { lamp_line: 4.5, bunting: 4.5, laundry: 3, cloth_line: 2.7 };
/** Hier ist die Leine selbst das Ziel */ const SELF = new Set(['lamp_line', 'cloth_line']);
it.each([0, 1, 2, 3])('keine Leine hängt durch ein Ziel (Teil %i von 4)', (part) => {
  const bad: string[] = []; [...Object.values(CHAPTERS).flatMap(questsOf), ...HUNT_QUESTS].forEach((t, n) => {
    if (n % 4 !== part) return; const site = t.sites[0]!, m = generateLevel({ ...spec(siteOf(site)!.region, 11), quest: { id: t.id, kind: t.kind, step: 'free', stage: 0, level: 10, site, have: 0 } as QuestSpec });
    for (const g of m.interactables) if (g.kind === 'quest' && !SELF.has(g.data.look as string)) for (const p of m.props) {
      const half = (HALF[p.kind] ?? 0) * p.scale; if (!half) continue; const dx = Math.cos(p.rot), dz = -Math.sin(p.rot), along = (g.x - p.x) * dx + (g.z - p.z) * dz, at = Math.max(-half, Math.min(half, along)), far = Math.hypot(g.x - p.x - dx * at, g.z - p.z - dz * at);
      if (far < 1.9) bad.push(`${t.id}: ${p.kind} ${far.toFixed(1)} m neben Ziel ${Number(g.data.n) + 1}`);
    }
  }); expect(bad).toEqual([]);
}, 90000);

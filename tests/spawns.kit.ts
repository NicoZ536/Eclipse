/** Startplätze der Gegner auf den fertigen Karten: Niemand steckt in einem gezeichneten Ding, jeder findet mit seinem Körper hinaus. */
import { expect } from 'vitest';
import '../src/sim/content';
import './packs.all';
import './modelle.dateien';
import { Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { startFight } from '../src/sim/world/encounters';
import { hasWayOut } from '../src/sim/world/footing';
import { loose } from '../src/sim/world/gen/mingle';
import { isTrapped } from '../src/sim/world/rescue';
import { BAND, C, FLOOR } from '../tools/solid';
import { setupFor } from './helpers';
import { thingsOf, type Thing } from './overlap.kit';
import type { Case } from './overlap.maps';

/** Steht die Körpermitte im Modell? Es zählt, was zwischen Knie und Kopf mindestens 40 cm hoch ist */
function within(t: Thing, x: number, z: number): boolean {
  const dx = x - t.x, dz = z - t.z, c = Math.cos(t.rot) / t.scale, s = Math.sin(t.rot) / t.scale, S = t.solid, i = Math.floor((dx * c - dz * s) / C) - S.x0, j = Math.floor((dx * s + dz * c) / C) - S.z0; if (i < 0 || j < 0 || i >= S.w || j >= S.h) return false;
  let high = 0; for (let b = 0; b < 32; b++) { const y = (FLOOR + (b + 0.5) * BAND) * t.sy; if ((S.full[j * S.w + i]! >>> b) & 1 && y > 0.35 && y < 1.4) high += BAND * t.sy; } return high > 0.4;
}
/** Setzt in jedem Raum jeder Karte Gegner jeder Art des Gebiets, als Wache und als Überfall */
export function checkSpawns(cases: Case[]) {
  const stuck: string[] = [], inside: string[] = []; let n = 0;
  for (const c of cases) {
    const w = new World(c.spec); w.addPlayer(setupFor('guardian')); const things = thingsOf(w.map, { borders: false }).things.filter((t) => t.group !== 'figur' && (t.group === 'ding' || !loose(t.kind)));
    for (const r of w.map.rooms) if (r.type !== 'start' && !r.tags.includes('annex')) for (const e of Regions.get(w.state.spec.regionId).enemies) for (const kind of ['ambush', 'guard'] as const) {
      const f = startFight(w, r.id, { waves: [[{ id: e.id }, { id: e.id }, { id: e.id }]], kind } as Parameters<typeof startFight>[2]);
      for (const id of f.ids) {
        const a = w.actor(id)!, at = `${c.name} Raum ${r.id} ${e.id} ${a.x.toFixed(1)}/${a.z.toFixed(1)}`; n++;
        if (isTrapped(w, a) || !hasWayOut(w, a.x, a.z, a.radius)) stuck.push(at); const t = things.find((o) => Math.abs(o.x - a.x) < 9 && Math.abs(o.z - a.z) < 9 && within(o, a.x, a.z)); if (t) inside.push(`${at} in ${t.kind}`); w.removeActor(id);
      }
      w.mem.fights = [];
    }
  }
  expect(n).toBeGreaterThan(cases.length * 60); expect(stuck).toEqual([]); expect(inside.length / n, inside.slice(0, 12).join('\n')).toBeLessThan(0.0005);
}

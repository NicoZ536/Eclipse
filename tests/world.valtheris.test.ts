/** Abschnitte von Valtheris: Jeder ist vollständig gezeichnet, mit jedem Raum. Dass nichts ineinandersteckt, prüft world.overlap.test.ts. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { VALTHERIS as OWN } from '../src/sim/world/gen/sections/valtheris';
import { MISTSEA } from '../src/sim/world/gen/sections/mistsea';
import { DOOR_SECTIONS } from '../src/sim/world/gen/sections/doors';
import { SKYCHAIN } from '../src/sim/world/gen/sections/skychain';
import { UNDERCITY } from '../src/sim/world/gen/sections/undercity';
import { HUNTS } from '../src/sim/world/gen/sections/hunts';
import { drawn } from '../src/sim/world/gen/regions/valtheris_draw';
import { LOOKS } from '../src/sim/world/gen/regions/valtheris_looks';
import { PropDefs } from '../src/render/props/kit';
import '../src/render/props';

/** samt den Abschnitten der Türen, der Kette, der Unterstadt und der Jagden, die hier liegen */ const VALTHERIS = [...OWN, ...[...DOOR_SECTIONS, ...SKYCHAIN, ...UNDERCITY, ...HUNTS].filter((s) => s.region === 'valtheris')];
describe('Valtheris', () => {
  it('hat zu jedem Abschnitt eine Zeichnung mit allen Räumen und nur bekannten Requisiten', () => {
    /* dazu der Rückweg aus dem Nebelmeer */ const own = [...VALTHERIS, ...MISTSEA.filter((s) => s.region === 'valtheris')]; expect(Object.keys(LOOKS).sort()).toEqual(own.map((s) => s.id).sort());
    for (const s of own) { const l = LOOKS[s.id]!; expect(Object.keys(l.rooms).sort(), s.id).toEqual(Object.keys(s.layout!.nodes).sort()); for (const r of Object.values(l.rooms)) expect(drawn(r.props ?? '').filter((k) => !(k in PropDefs)), `${s.id} ${r.name}`).toEqual([]); }
    const names = Object.values(LOOKS).flatMap((l) => Object.values(l.rooms).flatMap((r) => r.name ?? [])); expect(new Set(names).size).toBe(names.length);
  });
});

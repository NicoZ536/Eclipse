/** Begleiter und Bewohner am echten Modell: Gang, Gesten, Gespräch, Dank und Schreck, Tagwerk, dazu Kampf und Fähigkeiten der Begleiter. Was gemessen wird, steht in figures.griff.kit.ts. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import '../src/render/environment';
import type { FigureLook } from '../src/contracts/sim';
import { figureModel } from '../src/render/figures';
import { MODELS } from '../src/render/figures/models';
import { Abilities, Companions } from '../src/sim/registry';
import { MOVES, actsOfFolk, faults, type Task } from './figures.griff.kit';

const MATES: Record<string, FigureLook['weapon']> = { c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' };
const CALM = MOVES.filter((t) => ['idle', 'walk', 'run', 'hit'].includes(t.name)), folk = Object.keys(MODELS).filter((n) => /^npc_/.test(n) && !/cat|mule/.test(n) && figureModel(n, null, 1).rig.kind !== 'quad');
describe('Begleiter und Bewohner halten ihr Gerät richtig', () => {
  for (const [id, weapon] of Object.entries(MATES)) it(id, () => {
    const mate = Companions.all().find((c) => [c.id, (c as { defId?: string }).defId, `c_${c.id}`].includes(id)) as { abilities?: string[] } | undefined, own = Abilities.all().filter((d) => mate?.abilities?.includes(d.id)).map((d): Task => ({ name: '@' + d.id, clip: d.anim, act: d.id, time: [d.windup, Math.min(d.active, 2.5), d.recover] })); expect(own.length).toBeGreaterThan(0);
    expect(faults({ id, look: { weapon, armorTier: 3, weaponTier: 3, tint: '#5a3fa0' } }, [...MOVES, ...actsOfFolk(id), ...own])).toEqual([]);
  }, 60_000);
  for (const id of folk) it(id, () => { const seated = id === 'npc_joren'; // sitzt mit Absicht und läuft nie
    expect(faults({ id, look: null }, [...(seated ? CALM.filter((t) => !t.speed) : CALM), ...actsOfFolk(id).filter((t) => !t.name.startsWith('~'))])).toEqual([]); }, 60_000);
});

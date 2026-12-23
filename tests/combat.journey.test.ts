/** Stücke, die Sprint, Trank, Doppelrolle, Parade oder Gefährten brauchen, auf der Messreise. Alles ausgeben: `BALANCE=1 npx vitest run tests/combat.journey.test.ts` */
import { expect, it } from 'vitest';
import { CLASS_IDS } from '../src/contracts/ids';
import type { EffectRef } from '../src/contracts/sim';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { SETS } from '../src/data/legendaries';
import { journeyGain } from './combat.journey.bench';

const FULL = !!process.env.BALANCE, AID: Record<string, EffectRef[]> = { lg_venom_ledger: [{ id: 'tr_venom', value: 12 }], lg_mended_sky: [{ id: 'tr_vigil', value: 12 }], lg_frozen_tear: [{ id: 'tr_rime', value: 12 }] };
/** Was im stehenden Gefecht unsichtbar bleibt, samt Mindestwirkung (Schaden und Zähigkeit zusammen, in Prozent) */
const NEEDS: Record<string, number> = { lg_last_word: 8, lg_kings_promise: 15, lg_white_antlers: 4, lg_flood_crown: 5, lg_hare_leap: 2, lg_half_gate: 2, lg_clockwork: 4, lg_ashen_wreath: 2, lg_white_heart: 5, set_white_trail: 6, set_back_to_back: 8 };
const jobs = [...LEGENDARIES.filter((l) => l.from).map((l) => ({ id: l.id, classes: l.classes ?? CLASS_IDS, effects: [{ id: l.id, value: l.value }], top: l.mythic ? 35 : 28 })), ...SETS.map((s) => ({ id: `set_${s.id}`, classes: CLASS_IDS, effects: s.bonuses.map((b) => b.effect), top: 35 }))].filter((j) => FULL || j.id in NEEDS);
it('kennt jedes Stück der Liste', () => { for (const id in NEEDS) expect(jobs.some((j) => j.id === id), id).toBe(true); });
it.each(jobs)('$id ist auf der Reise spürbar und bleibt im Rahmen', ({ id, classes, effects, top }) => {
  const g = journeyGain(classes, effects, AID[id], classes.length > 1 ? 3 : 8); if (FULL) process.stdout.write(`REISE ${id.padEnd(22)} Schaden ${g.damage.toFixed(1).padStart(6)} % Zähigkeit ${g.toughness.toFixed(1).padStart(6)} %\n`);
  expect(g.damage).toBeLessThan(top); expect(g.toughness).toBeLessThan(top); expect(g.damage + g.toughness).toBeGreaterThan(NEEDS[id] ?? -8);
}, 60_000);

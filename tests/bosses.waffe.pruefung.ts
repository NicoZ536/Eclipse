/** Grenzen für `bosses.waffe.kit.ts`, auf zwei Testdateien verteilt */
import './packs.all';
import './modelle.dateien';
import '../src/sim/content';
import { expect, it } from 'vitest';
import { BOSS_IDS, MIDBOSS_IDS, MINI_BOSS_IDS, type EnemyId } from '../src/contracts/ids';
import { Abilities } from '../src/sim/registry';
import { weaponReach } from './bosses.waffe.kit';

/** So weit (m) darf eine schlagende Waffe neben oder hinter ihrer Warnfläche noch durch die Höhe eines Helden gehen: sein halber Leib (0,45 m), den auch der Treffer mitzählt, und eine Waffenbreite. Dazu ihr halber Weg in einem Bild. */
const LIMIT = 0.9;
/** Hier pendelt an der freien linken Hand ein kurzes Stück Kette, ein Haken oder das Bündel Fußangeln; geschlagen wird rechts */
const DANGLES = new Set(['rk_leash', 'rk_three', 'cm_lash', 'cs_back', 'cs_hammer2']);

export function checkWeapons(part: number, of: number): void {
  const all = [...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS] as EnemyId[];
  it.each(all.filter((_, i) => i % of === part))('%s: Die Waffe schlägt nur, wo die Warnfläche liegt', (id) => {
    const strikes = (act: string) => !!Abilities.get(act).hits?.length, found = weaponReach(id, strikes).filter((r) => !(r.part === 'links' && DANGLES.has(r.act)) && r.out - r.speed / 120 > LIMIT);
    expect(found.map((r) => `${r.act} Phase ${r.phase} Fassung ${r.nr}: ${r.out.toFixed(2)} m daneben, ${Math.round(r.at * 1000)} ms nach dem Auslösen, ${r.y.toFixed(1)} m hoch`)).toEqual([]);
  }, 60_000);
}

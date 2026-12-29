/** Grenzen für `bosses.waffe.kit.ts`, auf zwei Testdateien verteilt */
import './packs.all';
import './modelle.dateien';
import '../src/sim/content';
import { expect, it } from 'vitest';
import { BOSS_IDS, MIDBOSS_IDS, MINI_BOSS_IDS, type EnemyId } from '../src/contracts/ids';
import { Abilities } from '../src/sim/registry';
import { weaponReach } from './bosses.waffe.kit';

/** So weit (m) darf eine schlagende Waffe neben oder hinter ihrer Warnfläche bis zum Treffer durch die Höhe eines Helden gehen; was die Fläche schon durchschlagen hat, darf dahinter auslaufen. Es zählt sein halber Leib (0,45 m), den auch der Treffer mitzählt, und eine Waffenbreite. Dazu ihr halber Weg in einem Bild. */
const LIMIT = 0.9;
/** Diese Hand schlägt nicht: Links pendelt ein Stück Kette, ein Haken oder das Bündel Fußangeln, bei der Schöpfkelle rechts der Schlüsselbund als Gegengewicht */
const DANGLES: Record<string, string> = { rk_leash: 'links', rk_three: 'links', cm_lash: 'links', cs_back: 'links', cs_hammer2: 'links', ot_ladle: 'rechts' };

export function checkWeapons(part: number, of: number): void {
  const all = [...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS] as EnemyId[];
  it.each(all.filter((_, i) => i % of === part))('%s: Die Waffe trifft nur, wo die Warnfläche liegt', (id) => {
    const strikes = (act: string) => !!Abilities.get(act).hits?.length, found = weaponReach(id, strikes).filter((r) => DANGLES[r.act] !== r.part && r.out - r.speed / 120 > LIMIT);
    expect(found.map((r) => `${r.act} Phase ${r.phase} Fassung ${r.nr}: ${r.out.toFixed(2)} m daneben, ${Math.round(r.at * 1000)} ms nach dem Auslösen, ${r.y.toFixed(1)} m hoch`)).toEqual([]);
  }, 60_000);
}

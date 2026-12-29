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
/** So tief (m) kommt die Waffe im Treffer in die Fläche herab, sonst zöge sie über den Getroffenen hinweg: der Scheitel eines Helden. Gilt, wo die Bewegung selbst so tief schlägt */
const HEAD = 1.85;
/** Hier pendelt an der freien linken Hand ein kurzes Stück Kette, ein Haken oder das Bündel Fußangeln; geschlagen wird rechts */
const DANGLES = new Set(['rk_leash', 'rk_three', 'cm_lash', 'cs_back', 'cs_hammer2']);

export function checkWeapons(part: number, of: number): void {
  const all = [...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS] as EnemyId[];
  it.each(all.filter((_, i) => i % of === part))('%s: Die Waffe schlägt nur, wo die Warnfläche liegt', (id) => {
    const strikes = (act: string) => !!Abilities.get(act).hits?.length, found = weaponReach(id, strikes).filter((r) => !(r.part === 'links' && DANGLES.has(r.act)) && r.out - r.speed / 120 > LIMIT);
    expect(found.map((r) => `${r.act} Phase ${r.phase} Fassung ${r.nr}: ${r.out.toFixed(2)} m daneben, ${Math.round(r.at * 1000)} ms nach dem Auslösen, ${r.y.toFixed(1)} m hoch`)).toEqual([]);
  }, 60_000);  it.each(all.filter((_, i) => i % of === part))('%s: Im Treffer ist die Waffe unten in der Fläche', (id) => {
    const strikes = (act: string) => !!Abilities.get(act).hits?.length, key = (r: { act: string; phase: number; nr: number }) => `${r.act} Phase ${r.phase} Fassung ${r.nr}`, plain = new Map(weaponReach(id, strikes, true).map((r) => [key(r), r.low]));
    expect(weaponReach(id, strikes).filter((r) => r.low > HEAD && (plain.get(key(r)) ?? 9) < 1.4).map((r) => `${key(r)}: tiefster Punkt ${r.low.toFixed(2)} m`)).toEqual([]);
  }, 60_000);
}

/** Misst Karten am gezeichneten Modell und duldet nichts, was ineinandersteckt. Benutzt von world.overlap.test.ts und world.overlap.quests.*.test.ts. */
import { expect } from 'vitest';
import type { LevelMap } from '../src/contracts/sim';
import { generateLevel } from '../src/sim/world/generator';
import { buried, clashes, name, tell, thingsOf, type Clash } from './overlap.kit';
import type { Case } from './overlap.maps';

export const measure = (c: Case): { map: LevelMap; list: Clash[]; sunk: string[] } => { const map = generateLevel(c.spec), { things, field } = thingsOf(map); return { map, list: clashes(things), sunk: buried(things, field).map((b) => `${name(b.t)} bei ${b.t.x.toFixed(1)},${b.t.z.toFixed(1)}`) }; };
/** Grenze null: Neues, das irgendwo hineinragt, rückt gen/trim beiseite, die Ränder lassen es aus. Schlägt es hier an, fehlt meist ein Umriss oder eine Regel. */
export function check(cases: Case[]) {
  expect(cases.length, 'keine Karte gemessen').toBeGreaterThan(0); const all: string[] = [];
  for (const c of cases) { const { map, list, sunk } = measure(c); expect(sunk, `${c.name}: im Gelände`).toEqual([]); for (const q of list) all.push(`${c.name}: ${tell(map, q)}`); }
  expect(all).toEqual([]);
}
/** Teil `k` von `n`; alles außer „k/n“ mit k < n ist ein Fehler, sonst würde nichts gemessen und der Lauf trotzdem grün */
export function partOf(text: string): [number, number] {
  const m = /^(\d+)\/(\d+)$/.exec(text), k = Number(m?.[1]), n = Number(m?.[2]); if (!m || !(n > 0) || k >= n) throw new Error(`FREIRAUM="${text}": erwartet wird Teil/Anzahl, etwa 0/4. Für alle Karten: node e2e/freiraum.mjs`); return [k, n];
}

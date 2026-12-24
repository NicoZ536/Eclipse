/** Trägt die Beute über den ersten Durchgang? Ausführlich, vier statt drei Laufbahnen je Klasse: `PASSAGE=1 npx vitest run tests/meta.passage.test.ts` */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CLASS_IDS, type ClassId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import { drought, openWishes, passage, type Leg, type Passage } from './meta.passage';

const FULL = !!process.env.PASSAGE, runs: Passage[] = [], list: [ClassId, number][] = (FULL ? [1, 2, 3, 4] : [1, 2, 3]).flatMap((seed) => CLASS_IDS.map((cls) => [cls, seed] as [ClassId, number]));
/** Ein Lauf macht Freude, wenn man danach etwas Neues trägt, gekauft oder geschmiedet hat oder ein Einzelstück oder Set-Teil gefunden hat. */
const joy = (l: Leg) => l.wore > 0 || l.named.length > 0 || l.bought > 0 || l.crafted > 0 || l.ordered > 0;
/** Anteil der Läufe mit Freude. Je Laufbahn streut er um 6 bis 8 Punkte, darum zählt vor allem der Schnitt. */
const share = (r: Passage) => r.log.filter(joy).length / r.log.length;
const line = (r: Passage) => { const first = r.log.find((l) => l.named.length)!, half = r.log.find((l) => l.setParts >= 2), end = r.log.at(-1)!; return `${r.cls.padEnd(10)} ${r.log.length} Läufe ${end.h.toFixed(1)} Std Level ${end.level} | Freude in ${Math.round((100 * r.log.filter(joy).length) / r.log.length)} % der Läufe, längste Pause ${drought(r.log, joy)} | erstes Einzelstück Lauf ${first.n} | halbes Set Lauf ${half?.n ?? '–'} | benannt ${r.named.length} | nie aufgeräumt: voll nach Lauf ${r.log.find((l) => l.hoard >= 120)?.n} | übrig ${end.left.gold} Gold ${end.left.essence} Essenz ${end.left.shards} Splitter | offen ${JSON.stringify(openWishes(r.p, r.c))}`; };

describe('Beute über den ersten Durchgang', () => {
  beforeAll(() => { usePace(true); for (const [cls, seed] of list) runs.push(passage({ cls, seed })); }, 1_200_000); afterAll(() => { usePace(); if (FULL) process.stdout.write(`${runs.map(line).join('\n')}\n`); });
  it('führt jede Klasse in 105 bis 130 Läufen zum Herzen der Eclipse', () => { for (const r of runs) { expect(r.p.story.bosses.eclipse_heart, r.cls).toBeTruthy(); expect(r.log.length).toBeGreaterThanOrEqual(105); expect(r.log.length).toBeLessThanOrEqual(130); } });
  it('gibt spätestens mit dem ersten Boss ein Einzelstück und danach in jedem Kapitel mehrere', () => { for (const r of runs) { expect(r.log.find((l) => l.named.length)!.n).toBeLessThanOrEqual(14); for (const g of ['valtheris', 'sanctum', 'ashlands', 'citadel']) expect(r.log.filter((l) => l.region === g).flatMap((l) => l.named).length, `${r.cls} ${g}`).toBeGreaterThanOrEqual(2); expect(r.named.length).toBeLessThan(45); } });
  it('lässt niemanden lange leer ausgehen', () => { for (const r of runs) { expect(drought(r.log, joy), r.cls).toBeLessThanOrEqual(8); expect(share(r), r.cls).toBeGreaterThan(0.5); } expect(runs.reduce((n, r) => n + share(r), 0) / runs.length).toBeGreaterThan(0.65); const all = runs.map((r) => drought(r.log, joy)).sort((a, b) => a - b); expect(all[Math.floor(all.length / 2)]!).toBeLessThanOrEqual(6); });
  it('macht den Helden auch in der Zitadelle etwa in jedem vierten Lauf stärker, ohne ihn übermächtig zu machen', () => { const late = runs.flatMap((r) => r.log.filter((l) => l.region === 'citadel')), share = late.filter((l) => l.lift >= 3).length / late.length; expect(share).toBeGreaterThan(0.18); expect(share).toBeLessThan(0.4); for (const r of runs) expect(Math.sqrt(r.log.at(-1)!.damage * r.log.at(-1)!.toughness), r.cls).toBeLessThan(4.8); }); // `damage` kennt den Zuschlag auf das Leben in Aufträgen nicht (pace().quest)
  it('bringt ein halbes Set auf dem Weg', () => { expect(runs.filter((r) => r.log.some((l) => l.setParts >= 2)).length / runs.length).toBeGreaterThanOrEqual(0.75); });
  it('lässt am Ende noch Wünsche offen, ohne dass sich Gold ungenutzt stapelt', () => { for (const r of runs) { const open = openWishes(r.p, r.c); expect(open.gold!, r.cls).toBeGreaterThan(30_000); expect(r.log.at(-1)!.left.gold).toBeLessThan(15_000); expect(Object.values(r.p.hub.buildings).reduce((a, b) => a + b, 0)).toBeLessThan(18); } });
});

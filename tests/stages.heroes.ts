/**
 * Helden für tests/stages.groups.ts: spielen Kapitel und Etappen (meta.after.ts) und legen zu jeder Etappe ab, womit sie dort antreten. Bei Türen und Jagden, die viele Läufe dauern, gilt der Stand nach einem Drittel.
 * Von Hand: `VITE_ETAPPEN=alle DIR=ordner HELD=guardian_1,shade_2 npx vite-node tests/stages.heroes.ts`; schreibt je Held eine Datei. Dauert einige Minuten je Held.
 */
import { writeFileSync } from 'node:fs';
import type { ClassId } from '../src/contracts/ids';
import type { PlayerSetup } from '../src/contracts/sim';
import { usePace } from '../src/data/pace';
import { buildSetup } from '../src/meta/setup';
import { after } from './meta.after';
import { passage } from './meta.passage';

usePace(true);
/** Lauf innerhalb der Etappe, nach dem der Stand gilt */ const MIDWAY: Record<number, number> = { 2: 3, 3: 4 };
for (const name of (process.env.HELD ?? 'guardian_1').split(',')) {
  const [cls, seed] = [name.split('_')[0] as ClassId, Number(name.split('_')[1])], { p } = passage({ cls, seed }), who = () => p.characters.find((c) => c.id === p.activeCharacter)!, out: Record<number, PlayerSetup> = {}; let runs = 0, at = 1;
  const keep = (stage: number) => { out[stage] = structuredClone(buildSetup(p, who())); }; keep(1);
  after({ p, seed, onTrip: (t) => { if (t.stage !== at) { at = t.stage; runs = 0; } runs++; if (MIDWAY[at] === runs) keep(at); keep(at + 1); if (MIDWAY[at + 1]) delete out[at + 1]; } });
  writeFileSync(`${process.env.DIR}/${name}.json`, JSON.stringify(out)); console.log(name, Object.entries(out).map(([s, h]) => `${s}: Level ${h.level}`).join(' · '));
}

/**
 * Das Kapitel „Die Kette hinauf“ mit erspielten Helden messen: Ein Held entsteht in den Kapiteln, bekommt die Etappen 1 bis 4 im Schnelldurchlauf (tests/meta.after.ts) und spielt dann jeden Auftrag
 * mit der Übung eines durchschnittlichen Menschen. Zeiten rechnet tests/human.ts um.
 * `DIR=<ordner> CLS=guardian,shade PART=1/2 QUEST=chain_nail SEEDS=1 VITE_ETAPPEN=5 npx vite-node tests/chain.play.ts` — der Stand liegt danach als <klasse>_vor5.json im Ordner. `STAND=1` erzeugt nur die Stände, `STAND=2` die nach der Kette (<klasse>_vor6.json), `MATES=shade,arcanist` spielt in der Gruppe.
 */
import './helpers';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { ClassId } from '../src/contracts/ids';
import type { ProfileSave } from '../src/contracts/meta';
import type { SimEvent } from '../src/contracts/sim';
import { CHAPTERS } from '../src/data/chapters';
import { doneFlag } from '../src/data/chapters/flags';
import { usePace } from '../src/data/pace';
import { buildSetup } from '../src/meta/setup';
import type { World } from '../src/sim/World';
import { humanMinutes, NORMAL } from './human';
import { sketch } from './meta.after';
import { passage } from './meta.passage';
import { MISSIONS, specOf } from './missions.rules';
import { playRun } from './world.bot';

usePace(true); const env = process.env, dir = env.DIR!, [part, parts] = (env.PART ?? '1/1').split('/').map(Number) as [number, number], classes = (env.CLS ?? 'guardian,arcanist,shade,soulcaller').split(',') as ClassId[], c5 = CHAPTERS.skychain!, mates = (env.MATES ?? '').split(',').filter(Boolean); let job = 0;
for (const cls of classes) {
  if (env.STAND === '3') { const { p } = passage({ cls, seed: 1 }); sketch({ p, seed: 1, upTo: 6 }); writeFileSync(`${dir}/${cls}_vor7.json`, JSON.stringify(p)); continue; }
  if (env.STAND === '2') { const { p } = passage({ cls, seed: 1 }); sketch({ p, seed: 1, upTo: 5 }); writeFileSync(`${dir}/${cls}_vor6.json`, JSON.stringify(p)); continue; }
  const file = `${dir}/${cls}_vor5.json`; if (!existsSync(file)) { const { p } = passage({ cls, seed: 1 }); sketch({ p, seed: 1, upTo: 4 }); writeFileSync(file, JSON.stringify(p)); } if (env.STAND) continue;
  const p = JSON.parse(readFileSync(file, 'utf8')) as ProfileSave, c = p.characters.find((x) => x.id === p.activeCharacter)!;
  for (const seed of (env.SEEDS ?? '1').split(',').map(Number)) for (const m of MISSIONS.filter((q) => q.chapter === 'skychain')) {
    if ((env.QUEST && !env.QUEST.split(',').includes(m.id)) || job++ % parts !== part - 1) continue;
    const step = c5.stages.findIndex((s) => s.story.id === m.id), upto = m.rank === 'boss' ? 5 : step >= 0 ? step : 2, s = specOf(m, seed * 101 + classes.indexOf(cls)), setup = buildSetup(p, c);
    setup.story = [...(setup.story ?? []), ...c5.stages.slice(0, upto).map((g) => doneFlag(g.story.id))]; let pain = 0, boss = 0, peak = '';
    const r = playRun({ region: m.site.region, seed: s.seed, setups: [setup, ...mates.map((m2) => { const q = JSON.parse(readFileSync(`${dir}/${m2}_vor5.json`, 'utf8')) as ProfileSave, x = buildSetup(q, q.characters.find((o) => o.id === q.activeCharacter)!); x.story = setup.story; return x; })], companion: mates.length ? undefined : cls === 'guardian' ? 'c_healer' : 'c_guardian', bot: NORMAL, maxMin: 22, quest: s.quest, watch: (w: World, me, ev: SimEvent[]) => { for (const e of ev) { if (e.type === 'hit' && e.dstId === me.id && e.amount > 0) pain += e.amount / me.stats.maxHp; } if (w.state.actors.some((a) => a.boss && !a.dead)) boss += 1 / 60; const k = w.mem.moment; if (!peak && k && Object.keys(k).some((q) => !['seen', 't', 'over'].includes(q))) peak = `${Math.round(w.state.time)}s`; } }), h = humanMinutes(r);
    console.log([m.id.padEnd(15), cls.padEnd(10), `L${c.level}`, r.phase.padEnd(8), `Mensch ${h.min.toFixed(1)}`, `Bot ${r.minutes}`, `Leben/min ${(pain / r.minutes).toFixed(2)}`, `Boss ${Math.round(boss)}s`, `Stürze ${r.downs}`, `Höhepunkt ${peak || 'FEHLT'}`, r.stuck].join(' | '));
  }
}

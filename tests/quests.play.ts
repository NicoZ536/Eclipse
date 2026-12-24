/** Bot spielt Aufträge durch. `REGION=ashlands QUEST=ash_sled SEEDS=1,2 CLS=guardian npx vite-node tests/quests.play.ts`; `PARTY=guardian,shade` spielt als Gruppe, `PART=1/4` teilt die Arbeit auf, `OVER=-3` spielt drei Level unter dem Gebiet, `BOOST=1.2` mit besserer Ausrüstung. */
import './helpers';
import type { ClassId } from '../src/contracts/ids';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { siteOf } from '../src/sim/world/gen/sites';
import { playRun } from './world.bot';
usePace(true);
const region = process.env.REGION, party = process.env.PARTY?.split(',') as ClassId[] | undefined, [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number) as [number, number]; let n = 0;
const all = Object.values(CHAPTERS).filter((c) => !region || c.region === region).flatMap((c) => questsOf(c).map((t) => ({ t, level: c.stages.find((s) => s.story === t)?.level ?? (t === c.boss ? c.bossLevel : c.stages[1]!.level) })));
const want = process.env.QUEST?.split(','), seeds = (process.env.SEEDS ?? '1').split(',').map(Number), classes = (process.env.CLS ?? 'guardian,arcanist').split(',') as ClassId[];
for (const { t, level } of all) if (!want || want.includes(t.id)) for (const site of t.sites) for (const seed of seeds) {
  if (n++ % parts !== part - 1) continue;
  const cls = classes[(seed + t.sites.indexOf(site)) % classes.length]!, r = playRun({ region: siteOf(site)!.region, ...(party ? { party } : {}), seed: seed * 101, cls, level: level + Number(process.env.OVER ?? 1), boost: Number(process.env.BOOST ?? 1), full: process.env.FULL === '1', maxMin: 25, quest: { id: t.id, kind: t.kind, step: 'free', stage: 0, level, site, ...(t.foe ? { foe: t.foe } : {}) } }), q = r.w.state.run.quest!;
  if (process.env.WHY && r.phase !== 'victory') { const w = r.w, p = w.players[0]!; console.log(p.x, p.z, p.mem.botHold, w.mem.here, JSON.stringify((w.mem.fights ?? []).map((f: any) => [f.roomId, f.kind, f.active, f.locked, f.wave, f.waves.length, f.waiting.length, f.ids.map((i: number) => { const a = w.actor(i); return a && !a.dead ? [a.defId, Math.round(a.x), Math.round(a.z), !!a.mem.alert, a.hp] : 0; }).filter(Boolean)])), JSON.stringify(w.state.interactables.filter((i) => i.state === 0 && i.prompt && Math.hypot(i.x - p.x, i.z - p.z) < 6).map((i) => [i.kind, i.x, i.z, i.roomId, i.progress, i.data])), Object.keys(w.mem.dialogs ?? {}), w.mem.endingT, JSON.stringify(w.heroes.map((h) => [h.kind, h.downed, h.dead, h.bleedout, +h.x.toFixed(1), +h.z.toFixed(1)])), p.mem.interactLock, w.inputs.get(p.id)?.buttons); }
  console.log([t.id.padEnd(15), site.padEnd(11), cls.padEnd(9), r.phase.padEnd(8), `${r.minutes} min`, `Teile ${q.done}/${q.need}${q.complete ? ' fertig' : ''}`, `Räume ${r.rooms}`, `XP ${r.xp}`, `Funde ${r.items}`, `Segen ${r.boons}`, `Stürze ${r.downs}`, r.stuck].join(' | '));
}

/**
 * Verlauf der Jagden: wann der Bot die Spuren liest, das Lager stürmt, den Hauptmann stellt und gewinnt, dazu die Zeit eines Menschen.
 * `SAVE=<datei>` nimmt einen erspielten Helden (e2e/jagdkurve.mjs), `JOB` einen Auftrag dazu, `RAW` einen festen Startwert, `EXPERT=1` den geübten Bot.
 * `QUEST=hunt_banner,hunt_shield CLS=guardian,shade SEEDS=1,2 BOOST=1.6 PARTY=guardian,shade VITE_ETAPPEN=3 npx vite-node tests/hunts.play.ts`; `PART=1/3` teilt auf, `LINKS=5` gibt die Stücke der ersten fünf Glieder mit, `WHY=1` zeigt, woran ein Lauf hing.
 */
import './helpers';
import { CAPTAIN_IDS, type ClassId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import { World } from '../src/sim/World';
import { fightsOf } from '../src/sim/world/encounters';
import { hero } from './ai.bot';
import { humanMinutes, NORMAL } from './human';
import { spec } from './helpers';
import { MISSIONS, specOf } from './missions.rules';
import { playRun } from './world.bot';
import { readFileSync } from 'node:fs';
import type { ProfileSave } from '../src/contracts/meta';
import { buildSetup } from '../src/meta/setup';

usePace(true); const env = process.env, [part, parts] = (env.PART ?? '1/1').split('/').map(Number) as [number, number], classes = (env.CLS ?? 'guardian,arcanist,shade,soulcaller').split(',') as ClassId[], party = env.PARTY?.split(',') as ClassId[] | undefined, level = Number(env.LEVEL ?? 27); let job = 0;
for (const seed of (env.SEEDS ?? '1').split(',').map(Number)) for (const [k, m] of MISSIONS.filter((q) => q.chapter === 'hunts').entries()) {
  if ((env.QUEST && !env.QUEST.split(',').includes(m.id)) || job++ % parts !== part - 1) continue; const s = specOf(m, seed * 101), cls = classes[(k + seed) % classes.length]!, log: string[] = []; let was = '';
  const story = CAPTAIN_IDS.slice(0, Number(env.LINKS ?? 0)).map((id) => `hunt_${id}`), probe = new World(spec(m.site.region)), setups = (party ?? [cls]).map((c) => ({ ...hero(probe, c, level, Number(env.BOOST ?? 1.5)).setup!, story })), saved = env.SAVE ? (JSON.parse(readFileSync(env.SAVE, 'utf8')) as ProfileSave) : null, own = saved?.characters.find((c) => c.id === saved.activeCharacter); if (saved && own) setups.splice(0, 9, { ...buildSetup(saved, own), ...(env.JOB ? { board: { job: env.JOB } } : {}) } as never);
  const r = playRun({ region: m.site.region, seed: env.RAW ? Number(env.RAW) : s.seed, cls: own?.classId ?? cls, companion: (own?.classId ?? cls) === 'guardian' ? 'c_healer' : 'c_guardian', setups: setups as never, bot: env.EXPERT ? {} : NORMAL, maxMin: Number(env.MAX ?? 14), quest: s.quest, watch: (w) => {
    const h = w.mem.hunt, q = w.state.run.quest!, a = h && w.actor(h.captain), now = [q.done, h?.leg ?? '', w.state.run.hunt?.step ?? '', w.state.run.hunt?.read ?? '', w.mem.moment?.at !== undefined || w.mem.moment?.dogs ? 'Höhepunkt' : ''].join('/'); if (now === was) return; was = now; log.push(`${Math.round(w.state.run.time)}s ${now}${a ? ` ${Math.round((a.hp / a.stats.maxHp) * 100)}%` : ''}`);
  } });
  console.log(`${m.id.padEnd(17)} ${(party ? party.join('+') : cls).padEnd(10)} ${r.phase.padEnd(8)} Bot ${r.minutes} min, Mensch ${humanMinutes(r).min.toFixed(1)} min, Stürze ${r.downs}, Räume ${r.rooms} ${r.stuck}\n    ${log.join(' · ')}`);
  if (env.WHY && r.phase !== 'victory') { const w = r.w, p = w.players[0]!; console.log('   ', w.state.run.objective, JSON.stringify(w.state.run.goal), 'Held', Math.round(p.x), Math.round(p.z), 'Raum', w.room(p.x, p.z), JSON.stringify(w.mem.hunt && { ...w.mem.hunt, fight: undefined }), JSON.stringify(fightsOf(w).map((f) => [f.roomId, f.kind, f.active, f.locked, f.wave, f.waves.length, f.waiting.length, f.ids.map((i) => { const a = w.actor(i); return a && !a.dead ? [a.defId, Math.round(a.x), Math.round(a.z), !!a.mem.alert, Math.round(a.hp), a.stats.maxHp, a.mem.brain] : 0; }).filter(Boolean)])), JSON.stringify((w.mem.beats ?? []).map((b: any) => b && [b.id, b.phase, b.step])), JSON.stringify(w.map.rooms.map((q) => [q.id, q.name, q.tags.join()]))); }
}

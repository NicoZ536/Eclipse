import './helpers';
import { usePace } from '../src/data/pace';
import { questText } from '../src/data/chapters';
import { siteOf } from '../src/sim/world/gen/sites';
import { playRun } from './world.bot';
usePace(true);
const [id, site, cls, seed, level, min] = process.argv.slice(2) as any; const t = questText(id)!;
let n = 0; const r = playRun({ region: siteOf(site)!.region, seed: +seed, cls, level: +level + 1, maxMin: +min, quest: { id, kind: t.kind, step: 'free', stage: 0, level: +level, site, ...(t.foe ? { foe: t.foe } : {}) }, watch: (w, me) => { if (n++ % 1200 === 0) console.log((n / 3600).toFixed(1), me.x.toFixed(1), me.z.toFixed(1), me.hp | 0, me.downed, 'hier', w.mem.here, w.state.run.objective, 'Kisten', JSON.stringify(w.state.run.quest!.marks), 'Gegner', JSON.stringify(w.state.actors.filter((a) => a.team === 'foes' && !a.dead).map((a) => [a.defId, a.x | 0, a.z | 0, !!a.mem.alert, a.hp | 0, a.mem.roomId ?? ''])), w.inputs.get(me.id)?.buttons, w.inputs.get(me.id)?.mx.toFixed(1), me.mem.botHold, me.action?.id ?? '', w.state.interactables.find((i) => i.kind === 'quest' && i.data.n === 0)?.progress); } });
console.log(r.phase, r.minutes, r.stuck);

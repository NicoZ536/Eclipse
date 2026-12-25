/** Schützling eines Auftrags: eine Figur oder ein Feuer mit eigenem Leben. Gegner können ihn angreifen; fällt er zu oft, scheitert der Auftrag. */
import type { SummonId } from '../../contracts/ids';
import type { Actor, Interactable } from '../../contracts/sim';
import { questScale } from '../pace';
import { QUEST_GRIT } from '../stages';
import { Brains, Summons, reg } from '../../sim/registry';
import type { World } from '../../sim/World';
import { questOf, tell } from '../../sim/world/quests';

/** So oft darf er fallen; beim nächsten Mal ist der Auftrag verloren */ export const SPARE = 2;
reg(Summons,
  { id: 'ward_guest', name: 'Schützling', brain: 'ward', hp: 100, power: 0, speed: 5.4, radius: 0.45, scale: 1, life: 1e9, abilities: [] },
  { id: 'ward_site', name: 'Ort', brain: 'ward', hp: 100, power: 0, speed: 0, radius: 0.7, scale: 1, life: 1e9, abilities: [] },
  { id: 'ward_fire', name: 'Feuer', brain: 'ward', hp: 100, power: 0, speed: 0, radius: 0.7, scale: 1, life: 1e9, abilities: [] },
);
/** Wohin er geht, schreibt der Auftrag jeden Takt nach `mem.walk` */
Brains.add('ward', (w, a) => { a.mem.walk?.(w, a); });

export interface Ward { id: number; /** gefallen: Objekt zum Aufhelfen */ help: number; spare: number; share: number }
interface Look { def: SummonId; name: string; npc?: string; /** Leben als Vielfaches des mittleren Lebens der Helden */ hp: number; prompt: string; fell: string; lost: string }

/** Stellt ihn auf; Leben wächst mit Stufe, Ausrüstung und Zahl der Helden, dazu mit Zähigkeit und Zahl der Angreifer in Aufträgen. */
export function raiseWard(w: World, m: Ward, l: Look, x: number, z: number, share = 1): Actor {
  const ps = w.players, lead = ps[0]!, a = w.spawnSummon(l.def, lead, x, z); a.ownerId = 0; a.name = l.name; if (l.npc) a.npc = l.npc; if (l.def !== 'ward_guest') { a.x = a.px = x; a.z = a.pz = z; }
  a.stats.maxHp = Math.round((ps.reduce((s, p) => s + p.stats.maxHp, 0) / ps.length) * l.hp * (QUEST_GRIT[w.state.spec.regionId]?.ward ?? 1) * crowd(ps.length) * questScale('foeHp', w.state.spec.quest, ps.length) * questScale('foes', w.state.spec.quest, ps.length)); a.mem.crowd = ps.length; a.hp = a.stats.maxHp * share; a.stats.power = 0; a.maxPoise = a.poise = 1e6; m.id = a.id; m.help = 0; return a;
}
/** Mehr Helden, mehr Leben */ const crowd = (n: number) => 1 + (Math.max(1, n) - 1) * 0.3;
/** Kommt jemand dazu oder geht, wird sein Leben neu bemessen; der Anteil bleibt. */
function fit(a: Actor, n: number) { if (!n || a.mem.crowd === n) return; const share = a.hp / a.stats.maxHp; a.stats.maxHp = Math.round((a.stats.maxHp * crowd(n)) / crowd(a.mem.crowd ?? n)); a.hp = Math.max(1, a.stats.maxHp * share); a.mem.crowd = n; }
export const wardOf = (w: World, m: Ward): Actor | null => { const a = w.actor(m.id); return a && !a.dead ? a : null; };
/** Ein Takt: Anzeige, Sturz und Ende. Liefert den Schützling, solange er steht. */
export function tendWard(w: World, m: Ward, l: Look): Actor | null {
  const q = questOf(w), a = wardOf(w, m), body = w.actor(m.id); if (a) fit(a, w.players.length); q.guard = { name: l.name, share: a ? Math.round((a.hp / a.stats.maxHp) * 100) / 100 : 0, spare: m.spare }; if (a) return a;
  if (!m.id) return null;
  if (body) body.deadT = Math.min(body.deadT, 1.4); // bleibt liegen, bis jemand hilft
  if (!m.help) {
    if (m.spare <= 0) { tell(w, l.lost, 'bad'); w.endRun(false); return null; }
    m.spare--; const x = body?.x ?? 0, z = body?.z ?? 0; m.help = w.addInteractable({ kind: 'quest', x, z, rot: 0, radius: 1, state: 0, prompt: l.prompt, hold: 1.6, roomId: -1, data: { n: -1, help: true } }).id; tell(w, m.spare > 0 ? l.fell : `${l.fell} Beim nächsten Mal scheitert der Auftrag.`, 'bad');
  }
  return null;
}
/** Jemand hilft ihm auf: Er steht mit der Hälfte seines Lebens. */
export function helpUp(w: World, m: Ward, l: Look, i: Interactable): Actor { w.state.interactables = w.state.interactables.filter((o) => o !== i); w.removeActor(m.id); w.emit({ type: 'fx', fx: 'shrine_bless', x: i.x, z: i.z, r: 2, element: 'spirit' }); return raiseWard(w, m, l, i.x, i.z, 0.5); }
/** Ein Teil der Angreifer hat es auf den Schützling abgesehen, der Rest auf die Helden. */
export const lure = (a: Actor, m: Ward, k: number, every = 2) => { if (k % every === 0 && m.id) a.mem.threat = { [m.id]: 40 }; };
export const mend = (w: World, a: Actor, frac: number) => { w.heal(null, a, a.stats.maxHp * frac); };

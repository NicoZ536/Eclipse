/** Gemeinsames für die Prüfungen der Jagden: ein Lauf je Zettel, Abkürzungen zu seinen Stationen. */
import './helpers';
import type { HuntPick } from '../src/contracts/ids';
import type { Actor, BoardPick } from '../src/contracts/sim';
import { huntId } from '../src/data/hunts/quests';
import { World } from '../src/sim/World';
import { InteractableHandlers } from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';
import { markRooms } from '../src/sim/world/quests';
import { setupFor } from './helpers';
import { MISSIONS, specOf } from './missions.rules';

export const missionOf = (id: HuntPick) => MISSIONS.find((m) => m.id === huntId(id))!;
export const quick = (w: World, s: number) => { for (let i = 0; i < Math.round(s * 60); i++) w.step(); };
/** Eine Jagd mit `picks.length` Helden, die nichts umwirft */
export function hunt(id: HuntPick, picks: BoardPick[] = [{}], seed = 26, story: string[] = [], tough = 1e7) {
  const s = specOf(missionOf(id), seed), w = new World(s, generateLevel(s)), ps = picks.map((board, k) => w.addPlayer({ ...setupFor(k % 2 ? 'arcanist' : 'guardian', { story }), level: 27, board })); for (const p of ps) p.stats.maxHp = p.hp = tough; quick(w, 3); return { w, ps };
}
export const roomsOf = (w: World) => markRooms(w).map((r) => r!);
export const put = (w: World, ps: Actor[], x: number, z: number) => ps.forEach((p) => { const q = w.freeSpot(x, z, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; });
export const slay = (w: World, by: Actor) => { for (const a of w.state.actors.filter((b) => b.team === 'foes' && !b.dead)) { w.clearStatus(a, 'invulnerable'); w.damage(by, a, { amount: 1e9, flat: true, element: 'arcane' }); } };
export const firstTrack = (w: World) => w.state.interactables.find((i) => i.kind === 'quest' && i.data.captain)!;
export const nextTrack = (w: World) => w.state.interactables.find((i) => i.kind === 'hunt_track')!;
export const readOne = (w: World, p: Actor, i: ReturnType<typeof firstTrack>) => { InteractableHandlers.get(i.kind).use(w, i, p); quick(w, 0.2); };
export const captain = (w: World) => w.state.actors.find((a) => a.id === w.mem.hunt.captain && !a.dead);
/** Stürmt das Lager und schlägt den Hauptmann auf 40 %: Danach rennt er los. */
/** Beantwortet offene Fragen: Zu mehreren beginnt sonst kein Kampf. Der Segen rechnet die Werte neu, darum bekommen die Helden ihre Zähigkeit zurück. */
function answer(w: World, ps: Actor[]) { const life = ps.map((p) => p.stats.maxHp); for (let n = 0; n < 6; n++) { for (const k of Object.keys(w.mem.dialogs ?? {})) { const at = k.indexOf(':'); w.command(+k.slice(0, at), { cmd: 'dialog', dialogId: k.slice(at + 1), option: 'close' }); } quick(w, 0.4); } ps.forEach((p, k) => { p.stats.maxHp = p.hp = life[k]!; }); }
export function rout(w: World, ps: Actor[]) { const [, camp] = roomsOf(w); if (ps.length > 1) answer(w, ps); put(w, ps, camp!.x, camp!.z); quick(w, 5); const a = captain(w)!; w.clearStatus(a, 'invulnerable'); a.hp = a.stats.maxHp * 0.4; for (let k = 0; k < 12 && w.state.run.hunt!.step !== 'chase'; k++) quick(w, 1); return a; }
/** Bleibt ihm auf den Fersen, bis er im Versteck wartet, aber nie so dicht, dass er vor seinen Leuten wegläuft */
export function follow(w: World, ps: Actor[], a: Actor, secs = 60) { for (let k = 0; k < secs * 2 && w.mem.hunt.leg !== 'wait' && w.mem.hunt.leg !== 'last'; k++) { const den = roomsOf(w)[2]!, d = Math.max(1, Math.hypot(a.x - den.x, a.z - den.z)); put(w, ps, a.x + ((a.x - den.x) / d) * 6, a.z + ((a.z - den.z) / d) * 6); if (w.mem.hunt.leg === 'halt') for (const f of w.state.actors.filter((b) => b.team === 'foes' && !b.dead && b.id !== a.id)) w.damage(ps[0]!, f, { amount: 1e9, flat: true, element: 'arcane' }); quick(w, 0.5); } }
/** Der letzte Kampf bis zum Kettenglied */
export function finish(w: World, ps: Actor[]) { const den = roomsOf(w)[2]!; put(w, ps, den.x, den.z); quick(w, 2.5); for (let k = 0; k < 20 && w.state.run.hunt!.step !== 'done'; k++) { slay(w, ps[0]!); quick(w, 1); } }

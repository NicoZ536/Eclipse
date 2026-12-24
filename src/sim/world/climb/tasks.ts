/** Aufgaben auf den Kettengliedern: Bolzen lösen, glühende Platten, Nachtwache. Ohne Aufgabe ist es ein gewöhnlicher Kampf. */
import { exact as Math } from '../../../core/exact';
import type { Interactable, MapRoom } from '../../../contracts/sim';
import type { World } from '../../World';
import { Rng, hash2 } from '../../../core/rng';
import { InteractableHandlers } from '../../registry';
import { compose, eliteMods, waveBudget, type Spawn } from '../encounters';
import { partyOf } from '../../party';

export type Task = 'fight' | 'bolts' | 'heat' | 'watch';
export const TASK_TEXT: Record<Task, string> = { fight: 'Besiegt alle Gegner', bolts: 'Löst die Bolzen', heat: 'Besiegt alle Gegner und meidet die glühenden Platten', watch: 'Besiegt den Wachführer' };
/** Aufgabe des Glieds in dieser Höhe. Im selben Aufstieg stehen nie zwei gleiche hintereinander; ganz unten wird nur gekämpft. */
export function taskAt(seed: number, height: number): Task {
  if (height < 1) return 'fight'; const order: Task[] = ['bolts', 'heat', 'fight', 'watch'], block = Math.floor((height - 1) / 4), l = new Rng(hash2(seed, 0x7a51 + block)).shuffle([...order]);
  if (block > 0) { const last = new Rng(hash2(seed, 0x7a51 + block - 1)).shuffle([...order])[3]; if (l[0] === last) l.splice(0, 2, l[1]!, l[0]!); /* das letzte bleibt, sonst stimmt der nächste Vergleich nicht */ } return l[(height - 1) % 4]!;
}
/** Führt `fn` mit einem eigenen Würfel aus: Gleicher Startwert, gleiche Höhe, gleiche Gegner, egal wie bis dahin gekämpft wurde. */
export function dealt<T>(w: World, height: number, fn: () => T): T { const own = w.rng; w.rng = new Rng(hash2(w.state.spec.seed, 0xc4a1 + height)); try { return fn(); } finally { w.rng = own; } }

/** Tiefe im Sinn der Zusammenstellung: Ab dem zwanzigsten Glied ist alles dabei. */
export const depthOf = (height: number) => Math.min(1, 0.2 + height * 0.04);
export function wavesFor(w: World, height: number, task: Task, crowd: number, chiefs: number): Spawn[][] {
  const d = depthOf(height), more = crowd * (1 + Math.max(0, height - 20) * 0.01), wave = (k: number, elites = 0) => compose(w, waveBudget(w, d, k * more), d, elites);
  return dealt(w, height, () => {
    if (task === 'watch') { const team = wave(0.75, 0), lead = team[0]!; lead.elite = eliteMods(w, Math.max(0.5, d)); return [team, wave(0.7, chiefs + (partyOf(w).keyElites > 1 ? 1 : 0))]; }
    if (task === 'bolts') { const first = wave(0.7, chiefs); first.splice(1, 1, { id: 'link_mender' }); const second = wave(0.65); second.push({ id: 'link_mender' }); return [first, second]; }
    if (task === 'heat') return [wave(0.8, chiefs), wave(0.7)];
    return [wave(0.9, chiefs), wave(0.8, height > 8 ? 1 : 0)];
  });
}

// ------------------------------------------------------------ Bolzen
export const boltsOf = (w: World, roomId: number): Interactable[] => w.state.interactables.filter((i) => i.kind === 'chain_bolt' && i.roomId === roomId);
export const loose = (l: Interactable[]) => l.filter((b) => b.state === 2).length;
export function setBolt(w: World, i: Interactable, out: boolean) {
  i.state = out ? 2 : 0; i.prompt = out ? '' : 'Bolzen lösen'; i.progress = 0; delete i.data.fixing; w.emit({ type: 'fx', fx: out ? 'bolt_loose' : 'bolt_tight', x: i.x, z: i.z, r: 1.4, element: out ? 'physical' : 'fire' });
}
InteractableHandlers.add('chain_bolt', { canUse: (_w, i) => i.state === 0 && !!i.data.on, use(w, i) { setBolt(w, i, true); const l = boltsOf(w, i.roomId), n = loose(l); for (const p of w.players) w.toast(p.id, n < l.length ? `Bolzen gelöst (${n}/${l.length})` : 'Alle Bolzen sind gelöst!', n < l.length ? 'info' : 'good'); } });

// ------------------------------------------------------------ Glühende Platten
/** Radius einer Platte und Zeiten: aufglühen, glühen, Abstand der Runden */ export const PLATE = 3.1; const RISE = 1.8, GLOW = 4.2, ROUND = 5.2;
/** Lässt reihum Platten aufglühen; ein Drittel des Platzes bleibt immer kühl. */
export function updateHeat(w: World, room: MapRoom, m: Record<string, number>) {
  if (w.state.time < (m.heatAt ??= w.state.time + 2.5)) return; m.heatAt = w.state.time + ROUND; const k = (m.heatN = (m.heatN ?? 0) + 1), level = w.mem.level as number;
  for (let i = 0; i < 4; i++) { const a = k * 1.1 + (i / 4) * Math.PI * 2, d = room.r * (i % 2 ? 0.36 : 0.66); w.spawnZone({ look: 'glow_plate', element: 'fire', team: 'foes', ownerId: 0, x: room.x + Math.sin(a) * d, z: room.z + Math.cos(a) * d, shape: { k: 'circle', r: PLATE }, arm: RISE, life: GLOW, tags: ['aoe', 'heat'], mem: { every: 0.6, spec: { amount: 9 * (1 + (level - 1) * 0.12), flat: true, element: 'fire', unblockable: true, tags: ['aoe', 'zone'] } } }); }
}
export const coolDown = (w: World) => { w.state.zones = w.state.zones.filter((z) => !z.tags.includes('heat')); };

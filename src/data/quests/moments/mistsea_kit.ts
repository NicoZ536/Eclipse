/** Gemeinsames der Höhepunkte im Nebelmeer: Licht, Wellen, Boote als Bild und ein Auftritt im letzten Kampf. */
import { exact } from '../../../core/exact';
import type { Actor, Interactable, Zone } from '../../../contracts/sim';
import type { PropKind } from '../../../contracts/ids';
import { angleTo, dist } from '../../../core/math';
import { isFree } from '../../../sim/movement';
import type { World } from '../../../sim/World';
import { fightIn } from '../../../sim/world/api';
import { markRooms, questOf } from '../../../sim/world/quests';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';
import { fx } from '../../events/kit';
import { crush } from '../beats/kit';
import { sailing } from './mistsea_boat';

export type At = { x: number; z: number }; export type Room = At & { id: number; r: number };
export const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'good') => { for (const p of w.players) w.toast(p.id, text, tone); };
export const shake = (w: World, at: At, power = 0.5) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
export const foes = (w: World, at: At, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
export const up = (w: World): Actor[] => w.heroes.filter((h) => w.isAlive(h) && !h.mem.absent);
export const big = (a: Actor) => !!a.boss || !!a.midboss || a.elite.length > 0;
export const zone = (w: World, id: number | undefined): Zone | undefined => w.state.zones.find((z) => z.id === id);
export const drop = (w: World, ...ids: (number | undefined)[]) => { w.state.zones = w.state.zones.filter((z) => !ids.includes(z.id)); };
export const thing = (w: World, id: number | undefined): Interactable | undefined => w.state.interactables.find((i) => i.id === id);
export const clear = (w: World, ...ids: (number | undefined)[]) => { w.state.interactables = w.state.interactables.filter((i) => !ids.includes(i.id)); };
/** Alle `gap` Sekunden einmal, zum ersten Mal nach `first` */
export const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap) => { m[key] = (m[key] ?? first) - dt; if (m[key] > 0) return false; m[key] += gap; return true; };
export const swamped = (w: World, r: Room, n = 2) => foes(w, r, r.r + 2).filter((e) => e.mem.alert).length >= n;
export const third = (w: World): Room => markRooms(w)[2]!;
/** Trifft Gegner mit einem Anteil ihres Lebens, betäubt sie kurz und schiebt sie in Richtung `dir` */
export function knockOver(w: World, e: Actor, share: number, element: 'physical' | 'ice' | 'fire' | 'spirit' | 'lightning', dir?: number, push = 4, stun = 1.6) { crush(w, e, share, element, 0.05); if (e.dead) return; if (dir !== undefined) w.push(e, dir, big(e) ? push * 0.3 : push); if (stun) w.status(e, 'stun', big(e) ? Math.min(0.8, stun * 0.4) : stun); }
/** Laternenschein: in ihm sehen die Ertrunkenen schlecht (`inGlow`) */
export const glow = (w: World, at: At, r: number, life = 1e5) => w.spawnZone({ look: 'lamp_light', element: 'fire', team: 'heroes', ownerId: 0, x: at.x, z: at.z, shape: { k: 'circle', r }, life, tags: ['mark', 'light'] }).id;
export function inGlow(w: World, ids: number[]) { for (const id of ids) { const z = zone(w, id); if (z?.shape.k === 'circle') for (const e of foes(w, z, z.shape.r)) { w.status(e, 'vulnerable', 0.6); if (!big(e)) w.status(e, 'slow', 0.6); } } }
/** Requisite, die sich bewegen darf und niemandem im Weg steht */
export const prop = (w: World, look: PropKind, at: At, rot = 0, scale = 1, more: Record<string, unknown> = {}): number => w.addInteractable({ kind: 'beat', x: at.x, z: at.z, rot, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { look, scale, ...more } }).id;
/** Eine Welle läuft in Richtung `dir` durch den Raum und nimmt die Gegner mit */
export function wash(w: World, r: Room, dir: number, share: number) {
  const v = 9, sx = exact.sin(dir), cz = exact.cos(dir), seen: number[] = [];
  w.spawnZone({ look: 'tidal_wave', element: 'ice', team: 'heroes', ownerId: 0, x: r.x - sx * (r.r + 3), z: r.z - cz * (r.r + 3), rot: dir, shape: { k: 'rect', l: 2.4, w: r.r * 2 }, arm: 0.8, life: (2 * r.r + 6) / v, tags: ['tide'], mem: { onTick: (v2: World, z: At, dt: number) => {
    z.x += sx * v * dt; z.z += cz * v * dt; for (const a of foes(v2, r, r.r + 4)) { const on = (a.x - z.x) * sx + (a.z - z.z) * cz; if (seen.includes(a.id) || on < -1.5 || on > 1.8) continue; seen.push(a.id); knockOver(v2, a, share, 'ice', dir, 5, 1.8); }
  } } });
}
/** Rund um den vordersten Helden: Schauplatz auf der Flucht */
export const around = (w: World): Room => { const h = up(w)[0] ?? w.players[0] ?? { x: 0, z: 0 }; return { x: h.x, z: h.z, r: 12, id: -1 }; };
export interface Show { room(w: World): Room; /** läuft auf der Flucht nach dem letzten Ziel statt in einem Kampf */ flight?: boolean; /** läuft nach dem letzten Ziel auf dem ganzen Heimweg, sobald Gegner nahe sind: Am Ende eines Geleits wartet nicht immer ein Kampf */ homeward?: boolean; /** so lange nach Beginn des Kampfs, s: Erst die Meldung davor lesen lassen */ hush?: number; text: string; begin?(w: World, r: Room, m: MomentMem): void; tick?(w: World, r: Room, dt: number, m: MomentMem): void; end?(w: World, r: Room, m: MomentMem): void }
/** Läuft während des letzten Kampfs und räumt danach auf. Auf dem Weg dorthin gelten die Gefahren der Bootsstrecken. */
export const show = (quest: string, d: Show) => addMoment(quest, { always(w, dt, m) {
  sailing(quest, w, dt, m); const r = d.room(w), q = questOf(w), on = d.flight ? w.mem.chase !== undefined && !q.complete : d.homeward ? q.done >= q.need && !q.complete : q.done >= q.need && !!fightIn(w, r.id)?.active; if (m.show) { if (!on) { m.show = false; d.end?.(w, r, m); } else d.tick?.(w, r, dt, m); return; }
  if (!on || m.show === false || (!d.flight && !swamped(w, r, d.homeward ? 1 : 2)) || (m.hush = (m.hush ?? d.hush ?? 2.5) - dt) > 0) return; m.show = true; say(w, d.text, 'epic'); d.begin?.(w, r, m);
} });
/** Benannter Gegner im letzten Raum, sobald er nur noch so viel Leben hat */
export const cornered = (w: World, defId: string, share: number, r: Room): Actor | null => w.state.actors.find((a) => (a.defId === defId || a.mem.named === defId) && !a.dead && a.hp <= a.stats.maxHp * share && !a.boss?.transition && dist(a.x, a.z, r.x, r.z) < r.r + 2) ?? null;
/** Hält einen Gegner für einen Augenblick fest: Er steht da, tut nichts und ist verwundbar */
export function hold(w: World, a: Actor) { a.action = null; w.status(a, 'root', 0.2); w.status(a, 'silence', 0.2); w.status(a, 'vulnerable', 0.3); }
/** Führt ihn Schritt für Schritt hin, bis auf `stop` Meter: Starke lassen sich nicht schieben. true = er ist da */
export function walk(w: World, a: Actor, to: At, stop: number, v: number, dt: number): boolean { const d = dist(a.x, a.z, to.x, to.z); if (d <= stop) return true; const k = Math.min(v * dt, d - stop) / d, x = a.x + (to.x - a.x) * k, z = a.z + (to.z - a.z) * k; if (!isFree(w, x, z, Math.min(0.8, a.radius))) return true; a.x = x; a.z = z; a.facing = angleTo(a.x, a.z, to.x, to.z); return false; }
export { fx };

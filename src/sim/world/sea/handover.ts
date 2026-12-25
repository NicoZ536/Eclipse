/**
 * Umzug einer Fahrt auf den Server (world/handover): Feuer, Gezeiten und Boot. Geglaubt wird auch hier nur, was zum geräumten Weg passt:
 * Ein Feuer brennt nur, wo der Kampf darum gewonnen ist, und Runas Wacht betritt nur, wer zwei hat.
 */
import type { IsleId } from '../../../contracts/ids';
import type { Actor, MapRoom } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import type { World } from '../../World';
import type { Carry } from '../carry';
import { setRoomGates } from '../encounters';
import { flag, int, num, sift, some } from '../events/keep';
import { isleOf } from '../gen/sea/isle';
import { board, boatOf, float, waterOf } from './boat';
import { EBB, FLOOD, SPAN } from './tide';
import { NEED, fireFree } from './index';
import { firesOf, isLeg } from './legs';

/** Fahrt, wie sie über die Leitung geht; `at` = Anleger, an dem das Boot liegt, sonst fährt es */
export interface SeaTrip { flood: boolean; turn: number; lit: string[]; sunk: number; port: number; told?: boolean; /** Was dieser Gruppe schon erklärt wurde */ known?: string[]; /** schon verbrauchte Belohnungen des Kapitels (./perks) */ flask?: boolean; light?: boolean; boat: { x: number; z: number; rot: number; hull: number; at?: number } }
const SHAPE = { turn: num(0, 1e6), sunk: int(0, 999), port: int(0, 9), told: flag }, BOAT = { x: num(0, 1e4), z: num(0, 1e4), rot: num(-7, 7), hull: int(1, 100), at: int(0, 9) };
/** Merker der Reihe nach: Ebbe, Flut, Rücken erklärt, erstes Kentern verschont */ const LESSONS = ['ebb', 'flood', 'back', 'spared'];
const ISLES: IsleId[] = ['holm', 'reef', 'wrecks'];

function giveSea(w: World, a: Actor): SeaTrip | { flood: boolean; turn: number } | null {
  const sea = w.state.run.sea, b = boatOf(w); if (!sea) return null; const own = { ...(a.mem.seaFlask ? { flask: true } : null), ...(a.mem.seaLight ? { light: true } : null) }; if (!b) return { flood: sea.flood, turn: sea.turn, ...own }; const q = (v: number) => Math.round(v * 1000) / 1000;
  return { flood: sea.flood, turn: sea.turn, lit: [...sea.lit], sunk: sea.sunk, ...own, port: (w.mem.lastPort as number) ?? 0, ...(w.mem.rowTold ? { told: true } : null), known: LESSONS.filter((k) => (k === 'back' ? w.mem.backTold : k === 'spared' ? w.mem.seaSpared : w.mem.tides?.[k])), boat: { x: q(b.x), z: q(b.z), rot: q(b.rot), hull: b.data.hull as number, ...(b.state === 1 ? null : { at: b.data.at as number }) } };
}
/** Räume, die man ohne Landweg erreicht: an jedem Anleger und an den Enden der Sandbänke. Runas Wacht erst, wenn zwei Inseln gewonnen sind. */
export function seaDoors(w: World, cleared: readonly unknown[]): number[] {
  const m = w.map.sea; if (!m || m.quest /* dort hängen die Räume auch übers Wasser zusammen */) return []; const rooms = w.map.rooms, won = rooms.filter((r) => r.tags.includes('key') && cleared.includes(r.id)).length >= NEED, by = (p: { x: number; z: number }) => rooms.reduce((a, r) => (dist(r.x, r.z, p.x, p.z) - r.r < dist(a.x, a.z, p.x, p.z) - a.r ? r : a));
  return [...m.landings, ...m.bars.flatMap((b) => [b.a, b.b])].map(by).filter((r) => won || isleOf(r) !== 'watch').map((r) => r.id);
}
/** Läuft vor der Beute: Jedes Feuer hebt die Stufe der übrigen Inseln. */
function takeSea(w: World, a: Actor, raw: unknown): void {
  const run = w.state.run, sea = run.sea, b = boatOf(w); if (!sea) return; const time = w.state.time, o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, t = (sift(o, SHAPE) ?? {}) as Partial<SeaTrip>, at = (sift(o.boat, BOAT) ?? {}) as Partial<SeaTrip['boat']>, L = w.map.sea!.landings, leg = isLeg(w), long = leg ? [SPAN, SPAN] : [EBB, FLOOD];
  // ---- Gezeiten: Der nächste Wechsel liegt höchstens einen halben Umlauf voraus
  sea.flood = o.flood !== false; sea.turn = t.turn !== undefined && t.turn >= time && t.turn <= time + Math.max(...long) ? t.turn : time + (sea.flood ? long[1]! : long[0]!); for (const g of w.state.gates) if (g.look === 'tide') g.closed = sea.flood; w.mem.perkTide = sea.flood; if (o.flask === true) a.mem.seaFlask = 1; if (o.light === true) a.mem.seaLight = 1; if (leg) sea.lit = firesOf(w); if (!b) return; // ein Abschnitt ohne Boot
  // ---- Feuer
  if (!leg) {
  const lit = (some(ISLES)(o.lit) ?? []) as IsleId[], won = (r: MapRoom | undefined) => !!r && run.cleared.includes(r.id); sea.lit = [];
  for (const isle of [...lit, ...ISLES.filter((q) => !lit.includes(q))]) { const i = w.state.interactables.find((q) => q.kind === 'signal_fire' && q.data.isle === isle), r = i && w.map.rooms.find((q) => q.id === i.roomId); if (!i || !won(r)) continue; if (lit.includes(isle)) { i.state = 2; i.prompt = ''; sea.lit.push(isle); w.mem.level += 1; } else fireFree(w, r!); }
  w.mem.keysLeft = Math.max(0, NEED - sea.lit.length); const boss = w.map.rooms.find((r) => r.type === 'boss'); if (boss) setRoomGates(w, boss.id, sea.lit.length < NEED);
  }
  // ---- Boot
  sea.sunk = t.sunk ?? 0; sea.salvage = w.state.interactables.filter((i) => i.kind === 'flotsam' && i.state === 2).length;
  const free = (n: number | undefined) => n !== undefined && !!L[n] && (leg || L[n]!.isle !== 'watch' || sea.lit.length >= NEED), port = free(t.port) ? t.port! : 0; w.mem.lastPort = port; if (t.told) w.mem.rowTold = true; for (const k of (some(LESSONS)(o.known) ?? []) as string[]) if (k === 'back') w.mem.backTold = true; else if (k === 'spared') w.mem.seaSpared = true; else (w.mem.tides ??= {})[k] = true; b.data = { ...b.data, hull: at.hull ?? b.data.hull };
  const l = L[free(at.at) ? at.at! : port]!; b.x = l.bx; b.z = l.bz; b.rot = l.rot; b.data.at = L.indexOf(l);
  const wet = (x: number, z: number) => { const c = waterOf(w.map).cell[Math.floor(z) * w.map.w + Math.floor(x)]; return c === 1 || (c === 2 && sea.flood); }; // mitten an Land meldet `float` keinen Anstoß
  if (at.at === undefined && at.x !== undefined && at.z !== undefined && at.x < w.map.w && at.z < w.map.h && wet(at.x, at.z) && !float(w.map, sea.flood, at.x, at.z, 1).hit) { b.x = at.x; b.z = at.z; b.rot = at.rot ?? 0; board(w, b); }
}
/** Auf See zählt der Sitz, nicht der Ort, den der Browser nennt. */
export const seated = (w: World, a: Actor): boolean => { const b = boatOf(w); return b?.state === 1 && a.statuses.some((s) => s.id === 'aboard'); };
export const seaCarry: Carry = {
  id: 'sea', run: ['sea'], mem: ['lastPort', 'rowTold', 'tides', 'backTold', 'seaSpared', 'sail', 'seaSwift', 'seaTough', 'seaHold', 'perkTide'], hero: ['seaFlask', 'seaLight'], things: { boat: () => {}, landing: () => {}, signal_fire: () => {} }, /* richtet `take` selbst ein */
  give: (w, a) => giveSea(w, a) as Record<string, unknown> | null, take: (w, a, raw) => takeSea(w, a, raw),
};

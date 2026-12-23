/** Rätsel: Siegelplatten (gleichzeitig halten) und Runenfolgen (merken und nachgehen). */
import type { DoorId } from '../../contracts/ids';
import type { Actor, Interactable } from '../../contracts/sim';
import type { World } from '../World';
import { dist } from '../../core/math';
import { InteractableHandlers } from '../registry';
import { RULES } from './doors/rules';
import { compose, fightIn, startFight } from './encounters';
import { eventDef } from './events/registry';
import { freeCompanion, order } from './orders';

const group = (w: World, g: string, kind: Interactable['kind']) => w.state.interactables.filter((i) => i.kind === kind && i.data.group === g);
const on = (i: Interactable, a: Actor) => dist(i.x, i.z, a.x, a.z) < i.radius + 0.15;
export function openGate(w: World, gateId: number) { const g = w.state.gates.find((o) => o.id === gateId); if (g?.closed) { g.closed = false; w.emit({ type: 'gate', gateId, closed: false }); } }

// ------------------------------------------------------------ Siegelplatten
const HOLD = 1.2;
export function tickSeal(w: World, door: Interactable, dt: number) {
  if (door.state === 2) return; const plates = group(w, door.data.group, 'rune_plate'), heroes = w.heroes.filter((h) => w.isAlive(h)), holder = plates.map((p) => heroes.find((h) => on(p, h)));
  // Allein unterwegs: Der Begleiter übernimmt die freie Platte, sobald der Spieler eine hält.
  const mine = holder.findIndex((h) => h?.kind === 'player');
  if (mine >= 0 && w.players.filter((p) => w.isAlive(p)).length === 1) { const c = freeCompanion(w), free = plates.find((_, k) => k !== mine); if (c && free) order(c, free.x, free.z); }
  plates.forEach((p, k) => { const s = holder[k] ? 1 : 0; if (p.state !== s) { p.state = s; w.emit({ type: 'fx', fx: s ? 'rune_on' : 'rune_off', x: p.x, z: p.z, r: 1, element: 'arcane' }); } });
  const full = holder.every((h) => h) && new Set(holder.map((h) => h!.id)).size === plates.length; door.progress = Math.max(0, door.progress); const m = (w.mem.seal ??= {}) as Record<number, number>;
  m[door.id] = full ? (m[door.id] ?? 0) + dt : 0; if (m[door.id]! < HOLD) return;
  door.state = 2; for (const p of plates) p.state = 2; openGate(w, door.data.gate); w.emit({ type: 'shake', x: door.x, z: door.z, power: 0.5 }); w.state.run.secrets++;
  for (const p of w.players) w.toast(p.id, 'Die Tür ist offen!', 'good');
}

// ------------------------------------------------------------ Runenfolge
interface Runes { order: number[]; show: number; t: number; step: number; over: Set<number>; fails: number; phase: 'show' | 'input' | 'done' }
const runes = (w: World) => (w.mem.runes ??= {}) as Record<string, Runes>;
export function startRunes(w: World, lever: Interactable) {
  const g = lever.data.group as string, old = runes(w)[g], n = lever.data.runes as number;
  runes(w)[g] = { order: old?.order ?? w.rng.shuffle(Array.from({ length: n }, (_, k) => k)), show: -1, t: 0.5, step: 0, over: new Set(), fails: old?.fails ?? 0, phase: 'show' }; lever.state = 1; lever.prompt = '';
  for (const p of group(w, g, 'rune_plate')) p.state = 0; for (const p of w.players) w.toast(p.id, 'Merkt euch, in welcher Reihenfolge die Runen aufleuchten!', 'info');
}
export function tickRunes(w: World, lever: Interactable, dt: number) {
  const g = lever.data.group as string, r = runes(w)[g]; if (!r || r.phase === 'done') return; const plates = group(w, g, 'rune_plate'), plate = (k: number) => plates.find((p) => p.data.rune === k)!;
  if (r.phase === 'show') {
    if ((r.t -= dt) > 0) return; if (r.show >= 0) plate(r.order[r.show]!).state = 0; r.show++; r.t = 0.75;
    if (r.show >= r.order.length) { r.phase = 'input'; for (const p of plates) if (w.players.some((a) => w.isAlive(a) && dist(a.x, a.z, p.x, p.z) < p.radius * 0.8)) r.over.add(p.data.rune); // wer schon steht, zählt erst nach dem Verlassen
      for (const p of w.players) w.toast(p.id, 'Lauft jetzt in derselben Reihenfolge über die Runen!', 'info'); return; }
    const p = plate(r.order[r.show]!); p.state = 1; w.emit({ type: 'fx', fx: 'rune_on', x: p.x, z: p.z, r: 1.2, element: 'arcane' }); return;
  }
  for (const p of plates) {
    const k = p.data.rune as number, standing = p.state === 0 && w.players.some((a) => w.isAlive(a) && a.action?.id !== 'dodge' && dist(a.x, a.z, p.x, p.z) < p.radius * 0.8);
    if (!standing) { r.over.delete(k); continue; } if (r.over.has(k)) continue; r.over.add(k);
    if (k === r.order[r.step]) { p.state = 1; r.step++; w.emit({ type: 'fx', fx: 'rune_on', x: p.x, z: p.z, r: 1.2, element: 'arcane' }); if (r.step === r.order.length) solved(w, lever, plates, r); }
    else { failed(w, lever, plates, r); return; }
  }
}
function solved(w: World, lever: Interactable, plates: Interactable[], r: Runes) {
  r.phase = 'done'; lever.state = 2; for (const p of plates) p.state = 2; w.state.run.secrets++;
  for (const c of w.state.interactables) if (c.kind === 'chest' && c.data.sealed === lever.data.group) { delete c.data.sealed; c.prompt = 'Truhe öffnen'; c.hold = 0.6; w.emit({ type: 'fx', fx: 'seal_break', x: c.x, z: c.z, r: 2, element: 'arcane' }); }
  for (const p of w.players) w.toast(p.id, 'Richtig! Die Truhe ist offen.', 'good');
}
function failed(w: World, lever: Interactable, plates: Interactable[], r: Runes) {
  r.fails++; r.phase = 'done'; for (const p of plates) p.state = 0; lever.state = 0; lever.prompt = 'Reihenfolge noch einmal ansehen';
  w.emit({ type: 'shake', x: lever.x, z: lever.z, power: 0.35 }); for (const p of w.players) w.toast(p.id, r.fails < 3 ? 'Falsche Rune! Jetzt greifen Gegner an.' : 'Falsche Rune! Versucht es noch einmal, die Reihenfolge bleibt gleich.', 'bad');
  if (r.fails < 3 && !fightIn(w, lever.roomId)) startFight(w, lever.roomId, { kind: 'trial', waves: [compose(w, 3, 0)] });
}

InteractableHandlers.add('sealed_gate', { use(w, _i, by) { w.toast(by.id, w.players.length > 1 ? 'Hier sind zwei Platten. Auf beiden muss gleichzeitig jemand stehen, dann geht die Tür auf.' : 'Hier sind zwei Platten. Stell dich auf eine, dein Begleiter nimmt die andere. Dann geht die Tür auf.', 'info'); }, tick: tickSeal });
InteractableHandlers.add('rune_plate', { canUse: (w, i, by) => !!eventDef(i.data.event)?.canUse?.(w, i, by), use(w, i, by) { eventDef(i.data.event)?.use(w, i, by); }, tick(w, i, dt) { eventDef(i.data.event)?.tick?.(w, i, dt); } });
/** Hebel hinter einer vereisten Tür gehören der Regel des Ortes. */ const doorOf = (i: Interactable) => RULES[i.data.door as DoorId];
InteractableHandlers.add('lever', {
  canUse: (w, i, by) => i.data.door ? !!doorOf(i)?.ready?.(w, i) : i.data.event ? eventDef(i.data.event)?.canUse?.(w, i, by) ?? !fightIn(w, i.roomId) : i.state === 0 && !fightIn(w, i.roomId),
  use(w, i, by) { if (i.data.door) doorOf(i)?.pull?.(w, i, by); else if (i.data.event) eventDef(i.data.event)!.use(w, i, by); else startRunes(w, i); },
  tick(w, i, dt) { if (i.data.door) return; if (i.data.event) eventDef(i.data.event)?.tick?.(w, i, dt); else tickRunes(w, i, dt); },
});

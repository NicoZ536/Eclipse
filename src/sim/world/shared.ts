/**
 * Gemeinsame Tore: Liegen zwei Räume so dicht beieinander, dass zwischen ihren Toren kaum Platz ist, steht dort nur eines (gen/validate.ts `join`).
 * Es verhält sich wie zwei Tore hintereinander: offen erst, wenn keiner der beiden Räume es mehr geschlossen hält.
 */
import type { Gate } from '../../contracts/sim';
import type { World } from '../World';

/** Steht für den Ablauf, der einen Weg freigibt (`openWay`) */ export const WAY = -1;
/** Sperrt dieses Tor den Raum ab? */ export const bars = (g: Pick<Gate, 'roomId' | 'also'>, roomId: number): boolean => g.roomId === roomId || (g.also !== undefined && g.also === roomId);

/** Wer hält das Tor geschlossen? Von Anfang an nur der Boss und der Ablauf, dessen Weg es versperrt. */
function holders(w: World, g: Gate): Set<number> {
  const all = (w.mem.gateHeld ??= {}) as Record<number, Set<number>>; if (all[g.id]) return all[g.id]!;
  const held = new Set<number>(); if (w.map.gates[w.state.gates.indexOf(g)]?.closed) { for (const r of w.map.rooms) if (r.type === 'boss' && bars(g, r.id)) held.add(r.id); if (w.mem.keepGate?.[g.id]) held.add(WAY); }
  return (all[g.id] = held);
}
/** `who` (Raum oder WAY) hält das Tor zu oder lässt es los; `still` = ohne Klang und Staub. */
export function hold(w: World, g: Gate, who: number, closed: boolean, still = false): void {
  if (g.also !== undefined) { const h = holders(w, g); if (closed) h.add(who); else h.delete(who); closed = h.size > 0; }
  if (g.closed === closed) return; g.closed = closed; if (!still) w.emit({ type: 'gate', gateId: g.id, closed });
}

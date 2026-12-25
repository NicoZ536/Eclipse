/** Ebbe und Flut: Ein Umlauf dauert hundert Sekunden. Bei Ebbe liegen die Sandbänke trocken, bei Flut trägt das Wasser das Boot darüber. */
import type { Actor } from '../../../contracts/sim';
import { dist, hypot } from '../../../core/math';
import type { World } from '../../World';
import { fightsOf } from '../encounters';
import { storyAll, storyOf } from '../api';

/** Dauer von Ebbe und Flut, Ankündigung vor dem Wechsel */ export const EBB = 50, FLOOD = 50, WARN = 8;
/** Abschnitte der Aufträge sind kürzer, dort wechselt das Wasser schneller */ export const SPAN = 32;
/** Tempo, mit dem das Wasser jemanden ans Ufer trägt */ const WASH = 6;

const onBar = (w: World, x: number, z: number) => { const m = w.map; return m.sea!.bar[Math.floor(z) * m.w + Math.floor(x)] === 1; };
const gates = (w: World, closed: boolean) => { for (const g of w.state.gates) if (g.look === 'tide' && g.closed !== closed) { g.closed = closed; w.emit({ type: 'gate', gateId: g.id, closed }); } };
/** Nächstes Ende der Bank, auf der jemand steht */
function shore(w: World, a: { x: number; z: number }) { let best = { x: a.x, z: a.z }, bd = Infinity; for (const b of w.map.sea!.bars) for (const p of [b.a, b.b]) { const d = dist(p.x, p.z, a.x, a.z); if (d < bd) { bd = d; best = p; } } return best; }
/** Fester Boden neben dem Ende der Bank, vom Wasser weg */
function landing(w: World, a: Actor) {
  const p = shore(w, a), bar = w.map.sea!.bars.find((b) => b.a === p || b.b === p), o = bar ? (bar.a === p ? bar.b : bar.a) : p, d = Math.max(1, dist(p.x, p.z, o.x, o.z)), ux = (p.x - o.x) / d, uz = (p.z - o.z) / d;
  for (let k = 2; k < 9; k += 0.5) { const q = w.freeSpot(p.x + ux * k, p.z + uz * k, a.radius); if (!onBar(w, q.x, q.z) && dist(q.x, q.z, p.x + ux * k, p.z + uz * k) < 2) return q; } return w.freeSpot(p.x + ux * 5, p.z + uz * 5, a.radius);
}

export function startTide(w: World) { const run = w.state.run; run.sea = { flood: true, turn: w.map.sea?.quest ? SPAN : FLOOD, lit: [], sunk: 0, salvage: 0 }; w.mem.tideTold = false; for (const g of w.state.gates) if (g.look === 'tide') g.closed = true; }
/** Watt ohne Tore: Bei Flut steht das Wasser hüfthoch. Helden waten langsamer; wer tot und schwer ist, steckt bis zum Bauch fest und lässt sich leichter treffen. */
const SWIM = new Set<string>(['creek_eel', 'shell_crab', 'storm_gull', 'fog_singer', 'old_pincer']);
function wade(w: World, dt: number) {
  const sea = w.state.run.sea!, now = w.state.time, bars = (w.mem.watt ??= w.map.sea!.bar.includes(1)) as boolean;
  if (!w.mem.tideTold && now > sea.turn - WARN) {
    w.mem.tideTold = true; if (bars) { for (const p of w.players) w.emit({ type: 'fx', fx: sea.flood ? 'ebb_horn' : 'flood_horn', x: p.x, z: p.z, r: 1, element: 'physical' }); const known = sea.flood ? 'sea_ebb' : 'sea_flood', fresh = w.players.filter((p) => !storyOf(w, p.id).has(known)); for (const p of fresh) w.toast(p.id, sea.flood ? 'Gleich kommt die Ebbe. Dann ist das Watt wieder trocken.' : 'Gleich kommt die Flut! Im tiefen Wasser werdet ihr langsamer, aber die Ertrunkenen stecken dann fest. Lockt sie hinein!', 'info'); if (fresh.length) storyAll(w, known); }
  }
  if (now >= sea.turn) { sea.flood = !sea.flood; sea.turn += SPAN; w.mem.tideTold = false; }
  if (!sea.flood || !bars || (w.mem.wadeT = (w.mem.wadeT ?? 0) - dt) > 0) return; w.mem.wadeT = 0.4;
  for (const a of w.state.actors) { if (a.dead || a.y > 0.3 || a.boss || a.midboss || a.mem.named || a.kind === 'summon' || SWIM.has(a.defId) || !onBar(w, a.x, a.z) || a.statuses.some((s) => s.id === 'aboard')) continue; w.status(a, 'slow', 0.6); if (a.team === 'foes') w.status(a, 'vulnerable', 0.6); }
}
export function updateTide(w: World, dt: number) {
  if (w.map.sea?.quest) { wade(w, dt); return; } const sea = w.state.run.sea!, now = w.state.time;
  if (!w.mem.tideTold && now > sea.turn - WARN) { w.mem.tideTold = true; for (const p of w.players) w.emit({ type: 'fx', fx: sea.flood ? 'ebb_horn' : 'flood_horn', x: p.x, z: p.z, r: 1, element: 'physical' }); /* Danach sagen es Horn und Gezeitenleiste; gewarnt wird nur noch, wen die Flut erwischen würde. In einem verschlossenen Kampf steht niemand auf einer Sandbank, dann kommt die Erklärung beim nächsten Mal. */ const busy = !!w.state.run.bossId || fightsOf(w).some((f) => f.locked && f.active && !f.done), known = (w.mem.tides ??= {}) as Record<string, boolean>, kind = sea.flood ? 'ebb' : 'flood', told = known[kind]; if (!busy) known[kind] = true;
    if (!busy) for (const p of w.players) if (!told || (!sea.flood && onBar(w, p.x, p.z))) w.toast(p.id, sea.flood ? 'Gleich kommt die Ebbe. Dann liegen die Sandbänke trocken.' : 'Gleich kommt die Flut! Geht von den Sandbänken herunter.', sea.flood ? 'info' : 'bad'); }
  if (now >= sea.turn) { sea.flood = !sea.flood; sea.turn += sea.flood ? FLOOD : EBB; w.mem.tideTold = false; if (!sea.flood) gates(w, false); else w.mem.washT = 2.5; }
  if (!sea.flood) return;
  // Das Wasser trägt jeden ans Ufer; erst wenn die Bank leer ist, schließen sich die Tore.
  let left = false; for (const a of w.state.actors) {
    if (a.dead || a.y > 0.3 || a.defId === 'creek_eel' || !onBar(w, a.x, a.z)) continue; if (a.statuses.some((s) => s.id === 'aboard')) continue; left = true; const p = shore(w, a), d = Math.max(0.1, dist(p.x, p.z, a.x, a.z)); a.kx = ((p.x - a.x) / d) * WASH; a.kz = ((p.z - a.z) / d) * WASH;
    if (w.mem.washT <= 0 || d < 1.2) { const q = landing(w, a); a.x = a.px = q.x; a.z = a.pz = q.z; a.kx = a.kz = 0; w.emit({ type: 'fx', fx: 'washed', x: q.x, z: q.z, r: 1.4, element: 'physical' }); }
  }
  w.mem.washT = (w.mem.washT ?? 0) - dt; if (!left) gates(w, true);
}
/** Strömung für das Boot: Bei Flut drückt sie sanft zu den Inseln, bei Ebbe hinaus. */
export function current(w: World, x: number, z: number): { x: number; z: number } {
  let best: { bx: number; bz: number } | null = null, bd = Infinity; for (const l of w.map.sea!.landings) { const d = dist(l.bx, l.bz, x, z); if (d < bd) { bd = d; best = l; } } if (!best || bd < 7) return { x: 0, z: 0 };
  const k = (w.state.run.sea!.flood ? 0.45 : -0.45) / Math.max(1, hypot(best.bx - x, best.bz - z)); return { x: (best.bx - x) * k, z: (best.bz - z) * k };
}

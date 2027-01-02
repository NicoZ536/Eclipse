/**
 * Schalter: zwei oder drei, immer der leuchtende ist als Nächster dran. Mit dem ersten kommen Gegner; wer zu lange wartet, verliert den letzten Schritt wieder.
 * `mode: 'gate'` öffnet zusätzlich den Weg nach vorn.
 */
import type { World } from '../../../sim/World';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, targetOf, thingsOf, type Beat } from '../../../sim/world/quests/beats';
import { fx } from '../../events/kit';
import { battle, placeSnares, running, say, tendSnares, troops, useSnare } from './kit';

/** So lange hält ein Schalter, s */ const HOLD = 20;
/** Ohne Angabe entzündet man, was brennen kann; `mode: 'douse'` löscht es */ const FIRES = new Set<string>(['brazier', 'candle_wall', 'candles', 'fire_bowl', 'lantern']);
const all = (w: World, b: Beat) => thingsOf(w, b, 'lever').sort((x, y) => x.data.k - y.data.k);
function show(w: World, b: Beat) { for (const i of all(w, b)) { const next = i.data.k === b.step, down = i.data.k < b.step; i.state = down ? 1 : 0; i.prompt = next ? b.opts.prompt ?? 'Schalter umlegen' : ''; if (!!i.data.next !== next) i.data.next = next; } const t = targetOf(w, b); if (t?.data.hot !== undefined) t.data.hot = Math.max(0, 3 - b.step); }
addBeat('levers', {
  calm: true, way: (p) => (p.opts.mode === 'gate' ? p.looks.way : null), call: 'Legt die Schalter um. Der leuchtende ist als Nächster dran!',
  place(p) { const look = p.opts.look ?? 'chain_pillar', n = Math.max(2, Math.min(3, p.opts.count ?? 3)); if (p.hunt) { placeSnares(p, look, n); return; } spots(p, n, { from: 0.5, to: 0.78, gap: 7, mark: 3.5 }).forEach((at, k) => beatThing(p, 'lever', at, { look, k, hold: 0.6, body: true, radius: 1.2, ...(p.opts.look ? { scale: 0.8, ...(FIRES.has(look) ? { data: { fire: p.opts.mode === 'douse' ? 'out' : 'lit' } } : null) } : { like: 'barrel' as const, data: { arm: true } }) })); },
  start(w, b) { b.step = Math.min(b.step, Math.max(0, all(w, b).length - 1)); show(w, b); b.mem.until = Infinity; },
  update(w, b) {
    if (b.quarry) { tendSnares(w, b); return; } const n = all(w, b).length; if (b.step >= n) { if (!running(w, b)) endBeat(w, b); return; }
    if (b.t > b.mem.until && b.step > 0) { b.step--; b.mem.until = b.step ? b.t + HOLD : Infinity; show(w, b); say(w, b.opts.line ? 'Zu langsam! Der letzte Schritt gilt nicht mehr.' /* Ketten, Spiegel, Feuerschalen: nicht überall sind es Schalter */ : 'Zu langsam! Der letzte Schalter ist zurückgesprungen.', 'bad'); const i = all(w, b)[b.step]; if (i) fx(w, i, 'rune_off', 'arcane', 1.5); }
  },
  can: (_w, b, i) => (i.data.role === 'snare' ? !i.data.wait : i.data.k === b.step),
  use(w, b, i) {
    if (i.data.role === 'snare') { useSnare(w, b, i); return; } b.step++; b.mem.until = b.t + HOLD; show(w, b); fx(w, i, 'rune_on', 'arcane', 1.5); fx(w, i, 'crank_turn', 'physical', 1.2);
    if (!b.mem.on) { b.mem.on = true; battle(w, b, troops(w, b, 0.7, 0.65)); } if (b.step >= all(w, b).length) { w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.5 }); say(w, b.opts.line ? 'Geschafft!' : 'Alle Schalter sind umgelegt!', 'good'); }
  },
  aim(w, b) { if (b.quarry) return null; const l = all(w, b), i = l[b.step]; return i ? { text: `${b.opts.line ?? 'Legt den leuchtenden Schalter um'} (${b.step}/${l.length})${Number.isFinite(b.mem.until) ? ` · ${Math.max(0, Math.ceil(b.mem.until - b.t))} s` : ''}`, at: i } : { text: 'Besiegt die Übrigen', at: b.room }; },
});

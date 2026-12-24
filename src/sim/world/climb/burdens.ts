/** Lasten eines Aufstiegs: aufladen und abstellen. Lohn und Gegnerstufe rechnen sofort neu. */
import type { BurdenId } from '../../../contracts/sim';
import type { World } from '../../World';
import { Rng, hash2 } from '../../../core/rng';
import { BURDENS, burdenOf, CHAIN } from '../../../data/chain';

/** Stufe der Gegner und Lohn für die jetzige Höhe */
export function scale(w: World) { const c = w.state.run.climb!; w.mem.level = w.mem.climb.base + Math.min(CHAIN.most, Math.floor(c.height / CHAIN.perLevel)); w.mem.reward = w.mem.rewardBase * (1 + CHAIN.burden * c.burdens.length); }
export function take(w: World, b: BurdenId) { const c = w.state.run.climb!; if (c.burdens.includes(b)) return; c.burdens.push(b); scale(w); for (const p of w.players) w.toast(p.id, `Neue Last: ${burdenOf(b).name}. ${burdenOf(b).text}`, 'bad'); }
/** Lädt eine der freien Lasten auf */
export function addBurden(w: World) { const c = w.state.run.climb; if (!c) return; const free = BURDENS.filter((b) => !c.burdens.includes(b.id)); if (free.length) take(w, new Rng(hash2(w.state.spec.seed, 0x10ad + c.height)).pick(free).id); }
/** Stellt die älteste Last ab */
export function dropBurden(w: World): BurdenId | undefined { const c = w.state.run.climb, b = c?.burdens.shift(); if (b) scale(w); return b; }

/** Ein Mitspieler kommt mitten in der Mission dazu. Gegenstück zu leave.ts; wann er darf, steht in quiet.ts. */
import type { Actor } from '../../contracts/sim';
import { dist } from '../../core/math';
import type { World } from '../World';
import { isFree, pathClear } from '../movement';
import { partyScale } from '../party';
import { offerBoons } from './api';
import { growFights } from './encounters';

/** Für je so viele Segen des Einladenden wählt der Neue einen, höchstens `MOST`. */
const PER = 2, MOST = 3;
/** So viele Segen darf wählen, wer neben jemandem mit `boons` Segen einsteigt. */
export const giftFor = (boons: number) => Math.min(MOST, Math.floor(boons / PER));

export function welcomePlayer(w: World, a: Actor, beside: number, from: number) {
  const ask = w.actor(beside), up = w.players.filter((p) => p !== a && w.isAlive(p)), host = w.isAlive(ask) && ask.kind === 'player' ? ask : up.find((p) => !p.mem.absent) ?? up[0];
  // Der KI-Begleiter macht Platz, mit allem, was er gerufen hat.
  for (const c of w.state.actors.filter((o) => o.kind === 'companion')) { for (const s of w.state.actors.filter((o) => o.ownerId === c.id)) w.removeActor(s.id); w.emit({ type: 'fx', fx: 'blink', x: c.x, z: c.z, r: 1, element: 'arcane' }); w.removeActor(c.id); }
  if (host) { const p = spotBeside(w, a, host); a.x = a.px = p.x; a.z = a.pz = p.z; a.facing = a.pf = host.facing; }
  w.emit({ type: 'fx', fx: 'portal_pull', x: a.x, z: a.z, r: 1.5, element: 'spirit' }); if (w.state.run.phase !== 'active') return;
  w.status(a, 'invulnerable', 3); grow(w, from, from + 1);
  const n = giftFor((host && w.state.run.boons[host.id]?.length) || 0); for (let k = 0; k < n; k++) offerBoons(w, a.id, { title: 'Für den Weg', text: n > 1 ? `Die anderen sind schon weit gekommen. Wähle ${n} Segen, damit du mithalten kannst (${k + 1} von ${n}).` : 'Die anderen sind schon weit gekommen. Wähle einen Segen, damit du mithalten kannst.' });
}
/** Freier Platz in Armreichweite, zu dem nichts im Weg steht und an dem noch keiner ist. */
function spotBeside(w: World, a: Actor, host: Actor): { x: number; z: number } {
  let best: { x: number; z: number } | null = null, bd = 0.8;
  for (const r of [1.4, 1.9, 1]) for (let k = 0; k < 12; k++) {
    const an = host.facing + Math.PI / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 6), x = host.x + Math.sin(an) * r, z = host.z + Math.cos(an) * r; if (!isFree(w, x, z, a.radius) || !pathClear(w, host.x, host.z, x, z)) continue;
    const room = Math.min(1.3, ...w.heroes.filter((h) => h !== a && !h.dead).map((h) => dist(h.x, h.z, x, z))); if (room > bd + 1e-6) { bd = room; best = { x, z }; }
  }
  return best ?? w.freeSpot(host.x, host.z, a.radius, host);
}
/** Lebende Gegner werden für die größere Gruppe umgerechnet; ihr Lebensanteil bleibt. Wer noch für eine größere Gruppe bemessen ist, bleibt, wie er ist. */
function grow(w: World, from: number, to: number) {
  growFights(w, from, to); const p = partyScale(to);
  for (const a of w.state.actors) {
    if (a.kind !== 'enemy' || a.dead || a.boss || (a.midboss && a.mem.introAt) || !a.mem.partyHp || a.mem.partyHp >= p.foeHp) continue; const k = p.foeHp / a.mem.partyHp, share = a.hp / a.stats.maxHp;
    a.mem.partyHp = p.foeHp; a.stats.maxHp = Math.max(1, Math.round(a.stats.maxHp * k)); a.hp = a.hp > 0 ? Math.max(1, a.stats.maxHp * share) : a.hp; a.mem.lastHp = a.hp; a.shield *= k; if (!a.midboss) a.mem.steady = p.foePoise;
    a.stats.power *= p.foeDamage / ((a.mem.partyDmg as number | undefined) ?? 1); a.mem.partyDmg = p.foeDamage;
  }
}

import type { Actor, WorldState } from '../../../../contracts/sim';
import { TICK } from '../../../../contracts/sim';

/** Vergleicht, was ein Mitspieler sieht, mit dem, was beim Host zur selben Weltzeit galt. */
export interface Spot { x: number; z: number; hp: number; dead: boolean }
/** So viele Schritte zurück kennt der Vergleich */ const KEEP = 360;
export class Past {
  private ring: { tick: number; at: Map<number, Spot> }[] = [];
  note(s: WorldState) { const at = new Map<number, Spot>(); for (const a of s.actors) at.set(a.id, { x: a.x, z: a.z, hp: a.hp, dead: a.dead }); this.ring[s.tick % KEEP] = { tick: s.tick, at }; }
  at(tick: number): Map<number, Spot> | null { const r = this.ring[((tick % KEEP) + KEEP) % KEEP]; return r?.tick === tick ? r.at : null; }
  /** Ort zu einer Zeit zwischen zwei Schritten */
  spot(id: number, time: number): Spot | null { const f = time / TICK, i = Math.floor(f + 1e-6), a = this.at(i)?.get(id), b = this.at(i + 1)?.get(id) ?? a, k = Math.max(0, f - i); return a && b ? { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, hp: a.hp, dead: a.dead } : null; }
}
/** Weiter weg schickt der Host nur zweimal je Sekunde einen Ort (net/replicate, Interessensgebiet) */ export const NEAR = 45;
export interface Gap { id: number; name: string; kind: Actor['kind']; own: boolean; /** Abweichung zur selben Weltzeit, m */ off: number; /** Abstand zum Ort beim Host in diesem Augenblick, m */ now: number; hp: number; /** fehlt beim Mitspieler · steht nur noch dort */ state: 'both' | 'missing' | 'extra'; far: boolean; host: { x: number; z: number } | null; seen: { x: number; z: number } | null }
/** `own`: Abweichung der eigenen Figur, vom Prüfstand an derselben Eingabe gemessen */
export function compareWorlds(host: WorldState, client: WorldState, past: Past, me: number, own: number): Gap[] {
  const out: Gap[] = [], mine = client.actors.find((a) => a.id === me), there = new Map(client.actors.map((a) => [a.id, a])), then = past.at(Math.floor(client.time / TICK + 1e-6)); if (!mine) return out;
  for (const h of host.actors) {
    const c = there.get(h.id), far = Math.hypot(h.x - mine.x, h.z - mine.z) > NEAR; if (!c) { /* eben erst erschienen: Davon kann er noch nichts wissen */ if (then?.has(h.id)) out.push({ id: h.id, name: h.name, kind: h.kind, own: h.id === me, off: NaN, now: NaN, hp: 0, state: 'missing', far, host: { x: h.x, z: h.z }, seen: null }); continue; }
    const p = past.spot(h.id, client.time), isMe = h.id === me; out.push({ id: h.id, name: h.name, kind: h.kind, own: isMe, off: isMe ? own : p ? Math.hypot(p.x - c.x, p.z - c.z) : NaN, now: Math.hypot(h.x - c.x, h.z - c.z), hp: c.hp - (p?.hp ?? h.hp), state: 'both', far, host: { x: h.x, z: h.z }, seen: { x: c.x, z: c.z } });
  }
  const known = new Set(host.actors.map((a) => a.id)); for (const c of client.actors) if (!known.has(c.id) && !then?.has(c.id)) out.push({ id: c.id, name: c.name, kind: c.kind, own: false, off: NaN, now: NaN, hp: 0, state: 'extra', far: false, host: null, seen: { x: c.x, z: c.z } }); return out;
}
/** Steht am Ende überall dasselbe? Leere Liste = ja */
export function differences(host: WorldState, client: WorldState, me: number): string[] {
  const out: string[] = [], by = new Map(client.actors.map((a) => [a.id, a])), who = (a: Actor) => `${a.name} (${a.id})`; for (const h of host.actors) { const c = by.get(h.id); if (!c) { out.push(`${who(h)} fehlt beim Mitspieler`); continue; } const d = Math.hypot(h.x - c.x, h.z - c.z); if (d > 0.06) out.push(`${who(h)} steht ${d.toFixed(2).replace('.', ',')} m daneben`); if (Math.abs(h.hp - c.hp) > 1) out.push(`${who(h)}: Leben ${Math.round(c.hp)} statt ${Math.round(h.hp)}`); if (h.dead !== c.dead) out.push(`${who(h)}: ${h.dead ? 'beim Host besiegt, beim Mitspieler nicht' : 'nur beim Mitspieler besiegt'}`); if (h.level !== c.level) out.push(`${who(h)}: Level ${c.level} statt ${h.level}`); }
  const ids = new Set(host.actors.map((a) => a.id)); for (const c of client.actors) if (!ids.has(c.id)) out.push(`${who(c)} gibt es beim Host nicht mehr`);
  const same = <T extends { id: number }>(what: string, a: T[], b: T[], part: (x: T) => unknown) => { if (a.length !== b.length) out.push(`${what}: ${b.length} statt ${a.length}`); const m = new Map(b.map((x) => [x.id, x])); for (const x of a) { const y = m.get(x.id); if (y && JSON.stringify(part(x)) !== JSON.stringify(part(y))) out.push(`${what} ${x.id} ist in einem anderen Zustand`); } };
  same('Tore', host.gates, client.gates, (g) => g.closed); same('Objekte', host.interactables, client.interactables, (i) => i.state); same('Fundstücke', host.pickups.filter((p) => !p.ownerId || p.ownerId === me), client.pickups, (p) => p.kind);
  for (const k of ['phase', 'objective', 'enemiesLeft', 'secrets', 'bossId'] as const) if (host.run[k] !== client.run[k]) out.push(`Lauf: „${k}“ ist ${JSON.stringify(client.run[k])} statt ${JSON.stringify(host.run[k])}`); const a = host.run.loot[me], b = client.run.loot[me]; if (a && b && (a.xp !== b.xp || a.items.length !== b.items.length || a.kills !== b.kills)) out.push('Eigene Beute weicht ab'); return out;
}

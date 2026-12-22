/** Gemeinsame Auslöser für Segen und Legendäre. Registriert selbst nichts. */
import type { AbilityDef, EffectCtx, EffectDef } from '../../contracts/defs';
import type { ActionState, Actor, EffectRef } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { dist, dist2 } from '../../core/math';
import { effectsOf } from '../../sim/combat/effects';
import { partnerOf } from '../../sim/combat/kit';

/** Höchstens eine Auslösung je Sperrzeit (Standard: je Tick), damit Gruppentreffer nicht ausarten. */
export function gate(w: World, a: Actor, key: string, lock = 0): boolean {
  if ((a.mem[key] ?? -1) >= w.state.time) return false;
  a.mem[key] = w.state.time + Math.max(0, lock - 1e-6); return true;
}

/** Kettenblitz: trifft `first` und springt von dort auf bis zu `jumps` weitere Gegner. `amount` = Anteil der Kraft je Ziel. */
export function chainBolt(w: World, a: Actor, first: Actor, amount: number, jumps: number) {
  const seen = [first.id];
  let from = a, t: Actor | undefined = first;
  for (let i = 0; t && i <= jumps; i++) {
    const x: number = t.x, z: number = t.z;
    w.emit({ type: 'fx', fx: 'chain_lightning', x: from.x, z: from.z, x2: x, z2: z, r: 1, element: 'lightning' });
    w.damage(a, t, { amount, element: 'lightning', secondary: true, poise: 6, x: from.x, z: from.z });
    from = t; t = w.query(x, z, 6, (b) => b.team !== a.team && !seen.includes(b.id)).sort((p, q) => dist2(p.x, p.z, x, z) - dist2(q.x, q.z, x, z) || p.id - q.id)[0];
    if (t) seen.push(t.id);
  }
}

/** Lebender Partner im Umkreis oder null. */
export function partnerNear(w: World, a: Actor, r: number): Actor | null {
  const b = partnerOf(w, a);
  return b && w.isAlive(b) && dist(a.x, a.z, b.x, b.z) <= r ? b : null;
}

// ------------------------------------------------------------ Ausgeführte Fähigkeiten
/** In onCast aufrufen: merkt eine Fähigkeit vor, bis sie wirklich ausgeführt wird. */
export const announce = (a: Actor, key: string, d: AbilityDef) => { a.mem[key] = d.id; };
/** In onTick aufrufen: einmal true, sobald die vorgemerkte Fähigkeit das Ausholen hinter sich hat. Ein Abbruch vorher zählt nicht. */
export function performed(a: Actor, key: string): boolean {
  const id = a.mem[key]; if (!id) return false;
  if (a.action?.id === id && a.action!.phase === 'windup') return false;
  a.mem[key] = undefined; return a.action?.id === id;
}

// ------------------------------------------------------------ Aufgeladener nächster Angriff
interface Charge { until: number; act?: ActionState; /** Nahkampf: gilt für alle Treffer derselben Aktion */ multi?: boolean; tick?: number }
/** Lädt einen Bonus für den nächsten Angriff auf. */
export const charge = (w: World, a: Actor, key: string, dur: number) => { a.mem[key] = { until: w.state.time + dur } satisfies Charge; };
/** In onCast: bindet die Aufladung an diesen Angriff. Bereits verbrauchte Aufladungen verfallen. */
export function bindCharge(w: World, a: Actor, key: string, d: AbilityDef) {
  const c = a.mem[key] as Charge | undefined; if (!c || !a.action) return;
  if (c.tick !== undefined || c.until < w.state.time) { a.mem[key] = undefined; return; }
  c.act = a.action; c.multi = !d.tags.includes('ranged'); c.until = Math.max(c.until, w.state.time + 2.5);
}
/** In outgoing: true, solange der Treffer zum aufgeladenen Angriff gehört. */
export function spendCharge(w: World, a: Actor, key: string): boolean {
  const c = a.mem[key] as Charge | undefined; if (!c?.act) return false;
  if (c.tick === undefined) {
    if (c.until < w.state.time) { a.mem[key] = undefined; return false; }
    if (c.multi && a.action === c.act && c.act.phase === 'windup') return false; // Treffer älterer Zonen verbrauchen nichts
    c.tick = w.state.tick; return true;
  }
  return c.tick === w.state.tick || (!!c.multi && a.action === c.act);
}

// ------------------------------------------------------------ Weitergereichte Effekte
/** In onTick: legt Kennwerte (z. B. pow_burn) auf die eigene Wertetabelle, die das Kampfsystem mit `fv` liest. Nach jeder Neuberechnung einmal. */
export function grantFlags({ a }: EffectCtx, key: string, refs: EffectRef[]) {
  const m = a.mem.fxv as Map<string, number> | undefined; if (!m || m.has(key)) return;
  m.set(key, 1); for (const r of refs) m.set(r.id, (m.get(r.id) ?? 0) + r.value);
}
/** Hängt einem anderen Helden eine Aura an. Die Aura prüft selbst, ob sie noch gilt. */
export function lendAura(w: World, to: Actor, def: EffectDef, value: number) {
  const l = effectsOf(w, to), cur = l.find((e) => e.def === def);
  if (cur) cur.value = value; else l.push({ def, value });
}

/** Gemeinsame Auslöser für Segen und Legendäre. Registriert selbst nichts. */
import type { AbilityDef, EffectDef } from '../../contracts/defs';
import type { ActionState, Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { dist, dist2 } from '../../core/math';
import { effectsOf } from '../../sim/combat/effects';
import { partnerOf } from '../../sim/combat/kit';

/** Höchstens eine Auslösung je Sperrzeit (Standard: je Tick), damit Gruppentreffer nicht ausarten. */
export function gate(w: World, a: Actor, key: string, lock = 0): boolean {
  if ((a.mem[key] ?? -1) >= w.state.time) return false;
  a.mem[key] = w.state.time + Math.max(0, lock - 1e-6); return true;
}

/** Zählt Treffer bis zur nächsten Auslösung; ein Schwung durch mehrere Gegner zählt einmal. Der Aufrufer setzt `mem[key]` zurück. */
export function countHits(w: World, a: Actor, key: string): number {
  if (gate(w, a, `${key}Tick`)) a.mem[key] = (a.mem[key] ?? 0) + 1;
  return a.mem[key] ?? 0;
}

/** Kettenblitz: trifft `first` und springt von dort auf bis zu `jumps` weitere Gegner. `amount` = Anteil der Kraft, je Sprung mal `keep`. */
export function chainBolt(w: World, a: Actor, first: Actor, amount: number, jumps: number, keep = 1) {
  const seen = [first.id];
  let from = a, t: Actor | undefined = first;
  for (let i = 0; t && i <= jumps; i++) {
    const x: number = t.x, z: number = t.z;
    w.emit({ type: 'fx', fx: 'chain_lightning', x: from.x, z: from.z, x2: x, z2: z, r: 1, element: 'lightning' });
    w.damage(a, t, { amount: amount * keep ** i, element: 'lightning', secondary: true, poise: 6, x: from.x, z: from.z });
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
/** `at`: Angriffe, an denen der Bonus hängen kann. Der erste, der trifft, bekommt ihn für alle seine Treffer. */
interface Charge { until: number; at: { act: ActionState; tags: string[] }[]; spent?: boolean }
/** So lange nach dem ersten Treffer zählen Nachzügler desselben Angriffs (Geschosse, Zonen) noch mit. */
const TRAIL = 5;
/** Lädt einen Bonus für den nächsten Angriff auf. */
export const charge = (w: World, a: Actor, key: string, dur: number) => {
  a.mem[key] = { until: w.state.time + dur, at: [] } satisfies Charge;
  w.emit({ type: 'fx', fx: 'charge_ready', x: a.x, z: a.z, r: 0.9, element: 'physical' });
};
/** In onCast: merkt diesen Angriff für die Aufladung vor. Wer nicht trifft, verbraucht sie nicht. */
export function bindCharge(w: World, a: Actor, key: string, d: AbilityDef) {
  const c = a.mem[key] as Charge | undefined; if (!c || !a.action) return;
  // Verbraucht: Dieselbe Fähigkeit noch einmal ist bereits ein neuer Angriff.
  if (c.until < w.state.time || (c.spent && c.at[0]!.tags === d.tags)) { a.mem[key] = undefined; return; }
  if (c.spent) return;
  c.at.push({ act: a.action, tags: d.tags }); c.until = Math.max(c.until, w.state.time + 2.5);
}
/** In outgoing: true, solange der Treffer zum aufgeladenen Angriff gehört. Fähigkeiten reichen ihre `tags` unverändert an Geschosse und Zonen weiter. */
export function spendCharge(w: World, a: Actor, key: string, tags: string[]): boolean {
  const c = a.mem[key] as Charge | undefined; if (!c?.at.length) return false;
  if (c.until < w.state.time) { a.mem[key] = undefined; return false; }
  const own = c.at.find((b) => (a.action === b.act ? b.act.phase !== 'windup' && b.tags.every((t) => tags.includes(t)) : tags === b.tags));
  if (!own) return false;
  if (!c.spent) { c.spent = true; c.at = [own]; c.until = w.state.time + TRAIL; }
  return true;
}

// ------------------------------------------------------------ Weitergereichte Effekte
/** Hängt einem anderen Helden eine Aura an. Die Aura prüft selbst, ob sie noch gilt. */
export function lendAura(w: World, to: Actor, def: EffectDef, value: number) {
  const l = effectsOf(w, to), cur = l.find((e) => e.def === def);
  if (cur) cur.value = value; else l.push({ def, value });
}

import { angleDiff, lerpAngle } from '../core/math';
import type { Actor } from '../contracts/sim';
import { SOCIAL, type Visitor, type VisitorMove } from '../contracts/social';

/** So alt (s) ist, was man von anderen sieht: Zwei Meldungen lang, dann überbrückt die Bewegung auch eine verspätete. */ const DELAY = 0.2, /** gewöhnlicher Abstand zweier Meldungen */ STEP = 0.1;
/** Nach so langer Stille stand jemand; die nächste Meldung ist ein neuer Aufbruch und kein langsames Gleiten */ const STOOD = 0.26;
/** So schnell (m/s) holt jemand nach einer Lücke auf, */ const RUSH = 9, /** … und schneller als so läuft nie jemand; */ TOP = 14, /** weiter als so (m) wird nicht gelaufen: Er verschwindet hier und erscheint dort */ HOP = 7;
/** Radius einer Figur für freie Plätze */ const BODY = 0.45, /** So rasch (1/s) folgt das Ausweichen, */ YIELD = 5, /** … höchstens mit diesem Tempo (m/s) */ ASIDE = 6, /** Abstand (m) zu anderen beim Ankommen */ ROOM = 1.2, /** Vorsprung (m), den der schon Angesprochene behält */ STICKY = 0.6;

interface Sample { t: number; x: number; z: number; f: number }
/** Freier Platz in der eigenen Zuflucht, möglichst nah an (x, z) */ export type FreeSpot = (x: number, z: number, r: number) => { x: number; z: number };
export type Numbered = Visitor & { n: number };
/** Alles, was eine Figur im Bild braucht; Kampfwerte gibt es hier nicht. */
const figure = (id: number, v: Numbered): Actor => ({
  id, kind: 'player', team: 'heroes', defId: v.hero.classId, name: v.hero.name, level: v.hero.level, x: v.x, z: v.z, facing: v.f, px: v.x, pz: v.z, pf: v.f, vx: 0, vz: 0, kx: 0, kz: 0, y: 0, radius: BODY, scale: 1, hp: 1, shield: 0, energy: 0, stamina: 0, ult: 0,
  stats: { maxHp: 1 }, poise: 1, maxPoise: 1, action: null, statuses: [], cooldowns: {}, anim: { clip: 'idle', t: 0, dur: 0, seq: 0 }, guarding: false, downed: false, revive: 0, bleedout: 0, dead: false, deadT: 0, ownerId: 0, setup: null, potions: 0, elite: [], boss: null, look: v.look, tint: v.tint,
  intent: { targetId: 0, aimX: 0, aimZ: 0 }, mem: {},
}) as unknown as Actor;

/** Tempo im Punkt i: null an Halt und Umkehr, sonst so begrenzt, dass die Kurve nie über das Ziel schwingt */
function slope(l: readonly Sample[], i: number, c: 'x' | 'z'): number {
  const a = l[i - 1], b = l[i]!, d = l[i + 1], u = a && (b[c] - a[c]) / (b.t - a.t), v = d && (d[c] - b[c]) / (d.t - b.t); if (u === undefined || v === undefined) return u ?? v ?? 0;
  if (u * v <= 0) return 0; const m = (d![c] - a![c]) / (d!.t - a!.t); return Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(u), 3 * Math.abs(v));
}
/** Geglättet durch die Nachbarpunkte: Mit geraden Strecken knickte die Bewegung zehnmal in der Sekunde. */
function curve(l: readonly Sample[], i: number, c: 'x' | 'z', h: number, k: number): number {
  const k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * l[i]![c] + (k3 - 2 * k2 + k) * h * slope(l, i, c) + (3 * k2 - 2 * k3) * l[i + 1]![c] + (k3 - k2) * h * slope(l, i + 1, c);
}

class Guest {
  a: Actor; private s: Sample[]; /** Ausweichen vor dem, was nur in der eigenen Zuflucht steht: angezeigte und gewollte Verschiebung */ private ox = 0; private oz = 0; private wx = 0; private wz = 0; private askedX = NaN; private askedZ = NaN;
  constructor(public card: Numbered, id: number, now: number, free: FreeSpot | null) { this.a = figure(id, card); this.s = [{ t: now - DELAY, x: card.x, z: card.z, f: card.f }]; if (free) { this.yield(card.x, card.z, free); this.ox = this.wx; this.oz = this.wz; } this.show(card.x, card.z, card.f); }
  /** Neue Angaben zur selben Person: Ort und Bewegung laufen weiter. */
  update(v: Numbered) { const { x, z, f } = this.card; this.card = { ...v, x, z, f }; const a = this.a; a.name = v.hero.name; a.level = v.hero.level; a.defId = v.hero.classId; a.look = v.look; a.tint = v.tint; }
  /** true = zu weit für einen Weg, jemand muss neu erscheinen */
  move(now: number, x: number, z: number, f: number): boolean {
    const l = this.s, p = l[l.length - 1]!, d = Math.hypot(x - p.x, z - p.z); if (d > HOP) return true;
    // Das Netz bringt die Meldungen unregelmäßig; gesendet wurden sie im festen Takt. Darum gilt die erwartete Zeit und nur ein wenig die wirkliche.
    let t = now; const due = p.t + STEP; if (now - p.t < STOOD) t = due + (now - due) * 0.2;
    else { // Er stand oder die Leitung stockte: bis eben am alten Ort halten und dann in glaubhaftem Tempo aufholen
      const go = Math.max(now - DELAY, p.t, now - STEP); t = Math.max(now, go + d / RUSH); l.push({ t: go, x: p.x, z: p.z, f: p.f }); }
    l.push({ t: Math.max(t, l[l.length - 1]!.t + STEP * 0.6, l[l.length - 1]!.t + d / TOP), x, z, f }); if (l.length > 24) l.splice(0, l.length - 24); return false;
  }
  private yield(x: number, z: number, free: FreeSpot) { if (Math.abs(x - this.askedX) + Math.abs(z - this.askedZ) < 0.04) return; this.askedX = x; this.askedZ = z; const p = free(x, z, BODY); this.wx = p.x - x; this.wz = p.z - z; }
  step(now: number, dt: number, free: FreeSpot | null) {
    const l = this.s, at = now - DELAY; while (l.length > 2 && l[2]!.t <= at) l.shift(); let i = 0; while (i < l.length - 1 && l[i + 1]!.t <= at) i++;
    const p = l[i]!, q = l[i + 1]; let x = p.x, z = p.z, f = p.f;
    if (q && at > p.t) { const h = q.t - p.t, k = (at - p.t) / h; x = curve(l, i, 'x', h, k); z = curve(l, i, 'z', h, k); f = lerpAngle(p.f, q.f, k); }
    if (free) this.yield(x, z, free); const dx = this.wx - this.ox, dz = this.wz - this.oz, e = Math.min(1 - Math.exp(-YIELD * dt), (ASIDE * dt) / Math.max(1e-6, Math.hypot(dx, dz))); this.ox += dx * e; this.oz += dz * e; this.show(x + this.ox, z + this.oz, f);
  }
  private show(x: number, z: number, f: number) { const a = this.a, c = this.card; a.x = a.px = c.x = x; a.z = a.pz = c.z = z; a.facing = a.pf = c.f = f; }
}

/**
 * Die anderen in der eigenen Zuflucht: reine Bilder. Sie laufen den Meldungen des Servers weich hinterher und weichen dem aus, was nur hier steht.
 * Mit der Simulation haben sie nichts zu tun; sie bekommen negative Kennungen und stehen nie unter ihren Akteuren.
 */
export class Visitors {
  private all = new Map<number, Guest>(); private serial = 0; private now = 0; /** Figuren fürs Bild */ actors: Actor[] = []; /** dieselben Personen für die Oberfläche; Ort wie gezeigt */ cards: Visitor[] = []; nearby: Visitor | null = null; instance = 0; private near = 0;
  /** freier Platz in der Welt, die gerade gezeigt wird; null = keine */ free: FreeSpot | null = null;
  /** Betreten einer Instanz oder deren neuer Stand: Wer schon zu sehen ist, bleibt einfach stehen. */
  enter(instance: number, list: readonly Numbered[]) {
    const same = instance === this.instance, was = this.all; this.instance = instance; this.all = new Map(); if (!same) this.near = 0;
    for (const v of list) { const g = same ? was.get(v.n) : undefined; if (g && g.card.id === v.id) { this.all.set(v.n, g); g.update(v); this.place(g, v.n, v.x, v.z, v.f); } else this.put(v); } this.list();
  }
  add(v: Numbered) { const g = this.all.get(v.n); if (g && g.card.id === v.id) { g.update(v); this.place(g, v.n, v.x, v.z, v.f); } else this.put(v); this.list(); }
  drop(n: number) { if (this.all.delete(n)) this.list(); }
  leave() { this.instance = this.near = 0; if (this.all.size) { this.all.clear(); this.list(); } this.nearby = null; }
  move(m: readonly VisitorMove[]) { for (const [n, x, z, f] of m) { const g = this.all.get(n); if (g) this.place(g, n, x / 100, z / 100, f / 100); } }
  private put(v: Numbered) { const g = new Guest({ ...v }, -(++this.serial), this.now, this.free); this.all.set(v.n, g); }
  private place(g: Guest, n: number, x: number, z: number, f: number) { if (![x, z, f].every(Number.isFinite) || !g.move(this.now, x, z, f)) return; this.put({ ...g.card, n, x, z, f }); this.list(); }
  private list() { this.actors = [...this.all.values()].map((g) => g.a); this.cards = [...this.all.values()].map((g) => g.card); }
  /** `me`: eigener Held. true = wer in Reichweite steht, hat gewechselt */
  update(dt: number, me: { x: number; z: number } | null): boolean {
    this.now += dt; let best: Guest | null = null, bd = Infinity, id = 0;
    for (const [n, g] of this.all) { g.step(this.now, dt, this.free); if (!me) continue; const d = Math.hypot(g.a.x - me.x, g.a.z - me.z), kept = n === this.near; if (d < SOCIAL.reach + (kept ? STICKY : 0) && d - (kept ? STICKY : 0) < bd) { bd = d - (kept ? STICKY : 0); best = g; id = n; } }
    const was = this.nearby?.id; this.near = id; this.nearby = best?.card ?? null; return was !== this.nearby?.id;
  }
}

/** Platz zum Ankommen: Alle treten am selben Fleck ein. Steht dort schon jemand, der nächste freie Fleck ringsum, damit niemand im anderen steckt. */
export function arrival(at: { x: number; z: number }, taken: readonly { x: number; z: number }[], free: FreeSpot): { x: number; z: number } {
  const ok = (x: number, z: number) => { const p = free(x, z, BODY); return Math.hypot(p.x - x, p.z - z) < 0.01 && !taken.some((o) => Math.hypot(o.x - x, o.z - z) < ROOM); }; if (ok(at.x, at.z)) return { x: at.x, z: at.z };
  for (let ring = 1; ring < 5; ring++) for (let i = 0; i < ring * 6; i++) { const w = (i / (ring * 6)) * Math.PI * 2 + ring * 0.5, x = at.x + Math.sin(w) * ring * ROOM * 1.05, z = at.z + Math.cos(w) * ring * ROOM * 1.05; if (ok(x, z)) return { x, z }; } return { x: at.x, z: at.z };
}

/** Eigene Ortsmeldungen: höchstens zehn je Sekunde und nur, wenn sich etwas geändert hat; der letzte Halt kommt immer an. */
export class Whereabout {
  private x = NaN; private z = NaN; private f = NaN; private wait = 0;
  /** Beim nächsten Mal auf jeden Fall melden */ reset() { this.x = NaN; this.wait = 0; }
  step(dt: number, a: { x: number; z: number; facing: number }, send: (m: { t: 'move'; x: number; z: number; f: number }) => boolean) {
    this.wait -= dt; if (this.wait > 1e-4 || (Math.abs(a.x - this.x) < 0.02 && Math.abs(a.z - this.z) < 0.02 && Math.abs(angleDiff(this.f, a.facing)) < 0.06)) return;
    if (!send({ t: 'move', x: cut(a.x), z: cut(a.z), f: cut(a.facing) })) return; this.x = a.x; this.z = a.z; this.f = a.facing; this.wait = 1 / SOCIAL.moveRate;
  }
}
const cut = (v: number) => Math.round(v * 100) / 100;

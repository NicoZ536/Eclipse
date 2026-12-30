import { SOCIAL, type SocialServerMsg, type Tint, type Visitor, type VisitorMove } from '../../src/contracts/social';
import { F, H, W } from '../../src/sim/world/gen/hub_sites';
import { freeTint, type Person } from './Person';

/** Platz eines Spielers in einer Instanz */
export interface Spot { hub: Hub; /** Nummer innerhalb der Instanz */ n: number; x: number; z: number; f: number; tint: Tint; /** letzte angenommene Meldung (ms) */ at: number; /** seit dem Betreten kam noch keine: Wo er steht, weiß nur sein Browser */ fresh: boolean; moved: boolean; /** seit wann getrennt (ms), 0 = da */ lostAt: number }
export class Hub { readonly seats = new Map<number, Person>(); constructor(readonly no: number, /** nur für Testspieler */ readonly probing = false) {} get size() { return this.seats.size; } get people() { return [...this.seats.values()]; } }

const /** so schnell ist niemand auf Dauer unterwegs, auch nicht mit Sprüngen (m/s) */ PACE = 14, /** ein Sprung oder ein Stau in der Leitung (m) */ LEAP = 8, /** Wartende Bytes, ab denen Ortsmeldungen entfallen: Das Neueste zählt */ FULL = 65_536, TURN = Math.PI * 2;
/** Vorplatz, auf dem jeder erscheint, bis sein Browser den Ort meldet */ const START = { x: F.x + 4.35, z: F.z + 4.35, f: -Math.PI * 0.75 };
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Gemeinsame Zuflucht: Instanzen zu 16 Spielern. Geteilt wird nur, wer wo steht und wie er aussieht. */
export class Hubs {
  readonly list: Hub[] = [new Hub(1)];
  constructor(private now: () => number, /** Bewegung liegt an und muss gebündelt hinaus */ private wake: () => void = () => {}, /** jemand kam in eine Instanz oder ging */ private touched: (p: Person) => void = () => {}) {}
  get players() { return this.list.reduce((n, h) => n + h.size, 0); }

  // ------------------------------------------------------------ Kommen und gehen
  /** Gruppe zuerst, dann Freunde, dann die vollste mit Platz; sind alle voll, entsteht eine weitere. */
  private choose(p: Person): Hub {
    const score = (h: Hub) => { let mates = 0, friends = 0; for (const o of h.seats.values()) { if (p.party && o.party === p.party) mates++; if (p.friends.has(o.num)) friends++; } return mates * 1e6 + friends * 1e3 + h.size; };
    const open = this.list.filter((h) => h.size < SOCIAL.hubSize && h.probing === p.probing).map((h) => ({ h, s: score(h) })).sort((a, b) => b.s - a.s || a.h.no - b.h.no); if (open[0]) return open[0].h;
    let no = 1; while (this.list.some((h) => h.no === no)) no++; const h = new Hub(no, p.probing); this.list.push(h); this.list.sort((a, b) => a.no - b.no); return h;
  }
  /** Betritt die Zuflucht, oder meldet sich dort zurück: Dann bleibt der Platz. */
  enter(p: Person) { if (p.spot) { p.spot.lostAt = 0; p.spot.fresh = true; return this.welcome(p); } this.place(p, this.choose(p), START); }
  private place(p: Person, hub: Hub, at: { x: number; z: number; f: number }) {
    let n = 1; while (hub.seats.has(n)) n++; hub.seats.set(n, p); p.spot = { hub, n, x: at.x, z: at.z, f: at.f, tint: 0, at: this.now(), fresh: true, moved: false, lostAt: 0 }; p.spot.tint = this.tintFor(p); this.show(p); this.welcome(p); this.touched(p);
  }
  leave(p: Person) {
    const s = p.spot; if (!s) return; p.spot = null; s.hub.seats.delete(s.n); this.touched(p); for (const o of s.hub.seats.values()) if (!this.hides(o, p)) o.send({ t: 'hub.out', n: s.n });
    if (!s.hub.size && s.hub.no !== 1) this.list.splice(this.list.indexOf(s.hub), 1); // die erste bleibt immer stehen
  }
  /** Still zur Gruppe hinüber, wenn dort Platz ist: dorthin, wo die meisten von ihr stehen */
  follow(p: Person) {
    const s = p.spot, party = p.party; if (!s || !party) return; const mates = new Map<Hub, number>(); for (const m of party.members) if (m.p !== p && m.p.spot) mates.set(m.p.spot.hub, (mates.get(m.p.spot.hub) ?? 0) + 1);
    const best = [...mates].sort((a, b) => b[1] - a[1])[0]; if (!best || best[0] === s.hub || (mates.get(s.hub) ?? 0) >= best[1] || best[0].size >= SOCIAL.hubSize) return;
    const at = { x: s.x, z: s.z, f: s.f }; this.leave(p); this.place(p, best[0], at);
  }

  // ------------------------------------------------------------ Aussehen
  private tintFor(p: Person): Tint {
    const own = p.member?.tint; if (own !== undefined) return own; const cls = p.hero?.setup.classId; return freeTint(p.spot!.hub.people.filter((o) => o !== p && o.hero?.setup.classId === cls).map((o) => o.spot!.tint));
  }
  /** Wer jemanden blockiert, sieht ihn nicht mehr. Der andere merkt davon nichts und sieht ihn weiter. In derselben Gruppe bleiben beide sichtbar. */
  private hides(viewer: Person, p: Person) { return viewer.hasBlocked(p) && !(p.party && viewer.party === p.party); }
  private visitor(viewer: Person, p: Person): Visitor & { n: number } {
    const s = p.spot!, c = p.card; return { ...c, hero: c.hero ?? { name: p.name, classId: 'guardian', level: 1 }, look: p.hero!.setup.look, tint: s.tint, x: s.x, z: s.z, f: s.f, n: s.n, friend: viewer.friends.has(p.num), inParty: !!p.party && viewer.party === p.party };
  }
  private show(p: Person) { for (const o of p.spot!.hub.seats.values()) if (o !== p && !this.hides(o, p)) o.send({ t: 'hub.in', visitor: this.visitor(o, p) }); }
  private welcome(p: Person) { const s = p.spot!; p.send({ t: 'hub', instance: s.hub.no, you: s.n, tint: s.tint, visitors: s.hub.people.filter((o) => o !== p && !this.hides(p, o)).map((o) => this.visitor(p, o)) }); }
  /** Klasse, Stufe, Aussehen, Gruppe oder Freundschaft haben sich geändert. `cls`: Klasse gewechselt, der alte Farbsatz sagt nichts mehr. */
  refresh(p: Person, cls = false) { const s = p.spot; if (!s) return; const t = cls || p.member ? this.tintFor(p) : s.tint, own = t !== s.tint; s.tint = t; this.show(p); if (own) this.welcome(p); }
  /** Neue Sicht auf die anderen: nach Freundschaft, Blockieren, Gruppenwechsel */
  review(p: Person) { if (p.spot) this.welcome(p); }

  // ------------------------------------------------------------ Bewegung
  /** Verworfen wird, was außerhalb der Karte liegt oder schneller wäre, als jemand laufen kann. */
  move(p: Person, m: { x?: unknown; z?: unknown; f?: unknown }) {
    const s = p.spot; if (!s || !num(m.x) || !num(m.z) || !num(m.f) || m.x < 0 || m.z < 0 || m.x > W || m.z > H || Math.abs(m.f) > 100) return; const now = this.now();
    if (!s.fresh && Math.hypot(m.x - s.x, m.z - s.z) > LEAP + ((now - s.at) / 1000) * PACE) return;
    const f = m.f - TURN * Math.round(m.f / TURN), still = Math.abs(m.x - s.x) < 0.005 && Math.abs(m.z - s.z) < 0.005 && Math.abs(f - s.f) < 0.005; s.fresh = false; if (still) return; s.at = now; s.x = m.x; s.z = m.z; s.f = f; s.moved = true; this.wake();
  }
  /** Bündelt alle Bewegungen einer Instanz zu einer Nachricht; der eigene Eintrag ist dabei und wird im Browser übergangen. false = nichts bewegte sich */
  flush(): boolean {
    let any = false;
    for (const h of this.list) {
      const moved = h.people.filter((p) => p.spot!.moved); if (!moved.length) continue; any = true; for (const p of moved) p.spot!.moved = false; if (h.size < 2) continue;
      const line = (l: Person[]) => JSON.stringify({ t: 'hub.move', m: l.map((p): VisitorMove => { const s = p.spot!; return [s.n, Math.round(s.x * 100), Math.round(s.z * 100), Math.round(s.f * 100)]; }) } satisfies SocialServerMsg), all = line(moved);
      for (const o of h.seats.values()) { const t = o.line?.t; if (!t?.open || (t.backlog ?? 0) > FULL || (moved.length === 1 && moved[0] === o)) continue; const some = moved.some((p) => this.hides(o, p)) ? moved.filter((p) => !this.hides(o, p)) : moved; if (some.length) t.sendReliable(some === moved ? all : line(some)); }
    }
    return any;
  }
  lost(p: Person) { if (p.spot) p.spot.lostAt ||= this.now(); }
  back(p: Person) { if (p.spot) p.spot.lostAt = 0; }
  /** Wer nach der Frist nicht zurück ist, verschwindet. */
  care() { const now = this.now(); for (const h of [...this.list]) for (const p of h.people) if (p.spot!.lostAt && now - p.spot!.lostAt > SOCIAL.hubGrace * 1000) this.leave(p); }
}

import { SOCIAL, type FilmAt, type FilmVerdict, type SocialClientMsg, type SocialServerMsg } from '../../src/contracts/social';
import type { Person } from './Person';
import type { Party } from './Parties';

/** Wer mit in der Vorführung sitzt; `sent`: zuletzt gemeldeter Stand */
interface Seat { on: FilmAt; skip: boolean; sent: string }
/** Eine Vorführung: ein Film, den Mitglieder einer Gruppe zugleich sehen. Zeiten in ms der inneren Uhr, 0 = noch nicht. */
interface Reel { film: string; seats: Map<Person, Seat>; openAt: number; /** seit wann der Erste beginnen könnte */ readyAt: number; goAt: number; /** seit wann der Erste am Ende wartet */ endAt: number; /** wer schon erfuhr, dass auf ihn gewartet wird */ told: Set<Person> }
const AT: readonly FilmAt[] = ['soon', 'load', 'ready', 'run', 'end', 'away', 'out'], FILM = /^[a-z0-9_]{2,40}$/, s = (sec: number) => sec * 1000;
/** Sieht zu und zählt mit */ const watches = (x: Seat) => x.on !== 'soon' && x.on !== 'away';

/** Gemeinsame Filme der Gruppen: beginnen, wenn alle geladen haben, enden, wenn alle es wollen. Wer nicht zusieht, getrennt ist oder geht, zählt nicht. */
export class Reels {
  private all = new Map<Party, Reel[]>();
  constructor(private now: () => number) {}
  private of(party: Party) { let l = this.all.get(party); if (!l) this.all.set(party, (l = [])); return l; }

  /** Jede Meldung nennt den ganzen Stand des Geräts; darum darf sie sich wiederholen und nach einer Unterbrechung neu beginnen. */
  tell(p: Person, m: Extract<SocialClientMsg, { t: 'film' }>) {
    const party = p.party, on = AT.find((x) => x === m.on); if (!party || !on || typeof m.film !== 'string' || !FILM.test(m.film)) return; p.mission?.film?.(p.id, on === 'out' || on === 'soon' ? null : m.film); const l = this.of(party), now = this.now();
    let r = l.find((x) => x.seats.has(p)) ?? null; const was = r?.seats.get(p); if (r && (r.film !== m.film || on === 'out')) { this.rise(party, r, p); r = null; } if (on === 'out') return;
    // Wer erst lange nach dem Beginn so weit ist, sieht ihn für sich oder mit den anderen Nachzüglern: Bis zum gemeinsamen Ende müssten die Ersten sonst zu lange warten.
    const late = (x: Reel) => x.goAt > 0 && now - x.goAt > s(SOCIAL.filmLate), fresh = on === 'soon' || on === 'load' || on === 'ready'; if (r && fresh && late(r) && was && was.on !== 'run' && was.on !== 'end') { this.rise(party, r, p); r = null; }
    r ??= l.find((x) => x.film === m.film && !(fresh && late(x))) ?? null; if (!r) l.push((r = { film: m.film, seats: new Map(), openAt: now, readyAt: 0, goAt: 0, endAt: 0, told: new Set() }));
    const seat = r.seats.get(p); if (seat) { seat.on = on; seat.skip = m.skip === true; seat.sent = ''; } else r.seats.set(p, { on, skip: m.skip === true, sent: '' }); this.settle(party, r);
  }
  /** Getrennt, fort oder nicht mehr in der Gruppe */
  gone(p: Person, party: Party | null = p.party) { if (party) for (const r of [...(this.all.get(party) ?? [])]) if (r.seats.has(p)) this.rise(party, r, p); }
  /** Die Gruppe gibt es nicht mehr: Jeder sieht für sich weiter. */ drop(party: Party) { this.all.delete(party); }
  care() { for (const [party, l] of this.all) { for (const r of [...l]) this.settle(party, r); if (!l.length) this.all.delete(party); } }

  private rise(party: Party, r: Reel, p: Person) { r.seats.delete(p); this.settle(party, r); }
  private end(party: Party, r: Reel, who: readonly [Person, Seat][], over: FilmVerdict) { for (const [p] of who) { r.seats.delete(p); p.send({ t: 'film', film: r.film, n: 0, yes: 0, mine: false, over }); } if (over === 'skip') r.seats.clear(); else this.settle(party, r); }
  private settle(party: Party, r: Reel): void {
    const l = this.of(party); if (!r.seats.size) { const i = l.indexOf(r); if (i >= 0) l.splice(i, 1); return; }
    const now = this.now(), online = [...r.seats].filter(([p]) => p.online), here = online.filter(([, x]) => watches(x)), at = (on: FilmAt) => online.filter(([, x]) => x.on === on);
    if (here.length && here.some(([, x]) => x.skip) && here.every(([, x]) => x.skip || x.on === 'end')) { this.end(party, r, here, 'skip'); return this.settle(party, r); }
    const ready = at('ready'), slow = [...at('load'), ...at('soon')]; if (ready.length) r.readyAt ||= now; else if (!r.goAt) r.readyAt = 0;
    if (!r.goAt && (at('run').length || at('end').length || (ready.length && ((!slow.length && now - r.openAt >= s(SOCIAL.filmSettle)) || now - r.readyAt >= s(SOCIAL.filmStart))))) r.goAt = now;
    if (!r.goAt && ready.length) for (const [p] of at('soon')) if (!r.told.has(p)) { r.told.add(p); p.notice(`${ready[0]![0].name} wartet mit dem Film auf dich.`); }
    const done = at('end'); if (!done.length) r.endAt = 0; else { r.endAt ||= now; if (done.length === here.length || now - r.endAt >= s(SOCIAL.filmEnd)) { r.endAt = 0; return this.end(party, r, done, 'end'); } }
    const n = here.length, yes = here.filter(([, x]) => x.skip).length, wait = r.goAt ? [] : slow.map(([p]) => p.name);
    for (const [p, x] of here) { const m: SocialServerMsg = { t: 'film', film: r.film, n, yes, mine: x.skip, ...(r.goAt ? { go: true } : {}), ...(wait.length ? { wait: wait.filter((w) => w !== p.name) } : {}) }, json = JSON.stringify(m); if (x.sent !== json) { x.sent = json; p.send(m); } }
  }
}

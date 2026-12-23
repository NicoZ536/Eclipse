import { QUICK_IDS, type ChatChannel, type ChatLine, type QuickId, type SocialErrorCode } from '../../src/contracts/social';
import type { ReportLine, StoredLine } from '../worker/social';
import type { Limits } from './limits';
import type { People, Person } from './Person';
import { gist, links, mask, tidy } from './words';

/** Zeilen je Verfasser, die für eine Meldung bereitliegen, und wie lange (ms) */ const KEEP = 40, KEEP_MS = 1_800_000, /** Zeilen je Meldung */ REPORTED = 10, /** Wiederholt ist, was in dieser Zeit noch einmal kommt (ms), oder öfter als `TIMES` in einer Minute */ AGAIN = 10_000, MINUTE = 60_000, TIMES = 4, /** Links je Nachricht und je Minute */ LINKS = 2;
interface Said { at: number; ch: ChatChannel; text: string; /** innere Nummern derer, die es lesen konnten */ heard: Set<number> }
interface Habit { last: { at: number; gist: string; to: string }[]; links: number[] }

/** Umgebung und Gruppe: verteilen, prüfen, nichts aufheben außer dem, was eine Meldung belegt. Nachrichten unter Freunden legt die Datenbank ab. */
export class Chat {
  /** Verfasser (öffentliche Kennung) → seine Zeilen; sie bleiben auch, wenn er gleich danach verschwindet */ private said = new Map<string, Said[]>(); private habits = new Map<string, Habit>(); private serial = 0; private readonly boot = Date.now().toString(36);
  constructor(private d: { people: People; limits: Limits; now(): number; date(): number }) {}

  /** Wer eine Zeile auf diesem Kanal liest, der Verfasser eingeschlossen; null = dort ist gerade niemand. Zwischen Blockierten geht nichts, in keine Richtung. */
  audience(p: Person, ch: 'near' | 'party'): Person[] | null {
    const l = ch === 'party' ? p.party?.members.map((m) => m.p) : p.mission ? p.mission.members.map((id) => this.d.people.get(id)).filter((o): o is Person => !!o) : p.spot?.hub.people; return l ? l.filter((o) => o === p || !p.apart(o)) : null;
  }
  /** Prüft und säubert freien Text. Text = darf so hinaus. */
  check(p: Person, raw: unknown, to: string): { text: string } | { code: SocialErrorCode; message: string } | null {
    if (typeof raw !== 'string') return null; const until = p.social?.mutedUntil ?? 0; if (until > this.d.date()) return { code: 'muted', message: 'Du kannst gerade nichts schreiben. Schnellnachrichten gehen weiterhin.' };
    const text = tidy(raw); if (!text) return null; if (!this.d.limits.take('chat', p.id)) return { code: 'too_fast', message: 'Nicht so schnell. Warte einen Moment.' };
    const now = this.d.now(); let h = this.habits.get(p.id); if (!h) this.habits.set(p.id, (h = { last: [], links: [] })); h.last = h.last.filter((x) => now - x.at < MINUTE); h.links = h.links.filter((t) => now - t < MINUTE);
    const g = gist(text); if (h.last.some((x) => x.gist === g && x.to === to && now - x.at < AGAIN) || h.last.filter((x) => x.gist === g).length >= TIMES) return { code: 'too_fast', message: 'Das hast du gerade schon geschrieben.' };
    const n = links(text); if (h.links.length + n > LINKS) return { code: 'too_fast', message: 'Das sind zu viele Links auf einmal.' }; for (let i = 0; i < n; i++) h.links.push(now); h.last.push({ at: now, gist: g, to }); return { text: mask(text) };
  }
  private line(p: Person, ch: 'near' | 'party', text: string, quick?: QuickId) {
    const to = this.audience(p, ch); if (!to) return p.sorry('not_allowed', ch === 'party' ? 'Du bist in keiner Gruppe.' : 'Hier ist gerade niemand, der dich hören könnte.', quick ? 'quick' : 'chat');
    const line: ChatLine = { id: `${ch[0]}${this.boot}-${++this.serial}`, ch, from: { id: p.publicId, name: p.name }, text, ...(quick ? { quick } : null), at: this.d.date() }; for (const o of to) o.send({ t: 'chat', line }); if (!quick) this.note(p, ch, text, to);
  }
  say(p: Person, ch: 'near' | 'party', raw: unknown) { const r = this.check(p, raw, ch); if (!r) return; if ('code' in r) return p.sorry(r.code, r.message, 'chat'); this.line(p, ch, r.text); }
  /** Schnellnachrichten kann auch schicken, wer stummgeschaltet ist: Mit ihnen lässt sich niemand beschimpfen. */
  quick(p: Person, ch: unknown, id: unknown) { if ((ch !== 'near' && ch !== 'party') || !QUICK_IDS.includes(id as QuickId)) return; if (!this.d.limits.take('chat', p.id)) return p.sorry('too_fast', 'Nicht so schnell. Warte einen Moment.', 'quick'); this.line(p, ch, '', id as QuickId); }

  private note(p: Person, ch: ChatChannel, text: string, to: Person[]) { let l = this.said.get(p.publicId); if (!l) this.said.set(p.publicId, (l = [])); l.push({ at: this.d.date(), ch, text, heard: new Set(to.filter((o) => o !== p).map((o) => o.num)) }); if (l.length > KEEP) l.shift(); }
  /** Was der Meldende selbst gelesen hat; Gespräche anderer gehen in keine Meldung ein. */
  evidence(reader: number, author: string): ReportLine[] { return (this.said.get(author) ?? []).filter((x) => x.heard.has(reader)).slice(-REPORTED).map(({ at, ch, text }) => ({ at, ch, text })); }
  /** Zeile einer Unterhaltung aus der Sicht von `me` mit `peer` */
  static friend(me: { publicId: string; name: string }, num: number, peer: { publicId: string; name: string }, l: StoredLine): ChatLine { const by = l.from === num ? me : peer; return { id: `d${l.id}`, ch: 'friend', from: { id: by.publicId, name: by.name }, peer: peer.publicId, text: l.text, at: l.at }; }
  care() { const old = this.d.date() - KEEP_MS, now = this.d.now(); for (const [k, l] of this.said) { const r = l.filter((x) => x.at > old); if (r.length) this.said.set(k, r); else this.said.delete(k); } for (const [k, h] of this.habits) if (h.last.every((x) => now - x.at >= MINUTE) && h.links.every((t) => now - t >= MINUTE)) this.habits.delete(k); }
  forget(p: Person) { this.said.delete(p.publicId); this.habits.delete(p.id); }
}

/**
 * Die Gruppe aus Sicht des eigenen Helden: bis zu drei Mitspieler oder, allein, der Begleiter.
 * Gold bleibt immer „ich“. Gleiche Klassen sind erlaubt: Mitspieler unterscheiden sich durch Farbe und Namen, das Zeichen nennt nur die Klasse.
 */
import { MATE_COLORS } from '../../data/mates';
import type { PartyMember, PartyState } from '../../contracts/social';
import { SOCIAL } from '../../contracts/social';
import type { Actor } from '../../contracts/sim';
import { tintOf } from '../../data/tints';

export interface Member {
  actor: Actor; /** So kennt man ihn: der Name aus der Freundesliste, sonst der seiner Figur */ name: string; /** Zeichen: Klasse bzw. Begleiter-ID */ glyph: string; color: string;
  /** echter Mitspieler (sonst KI-Begleiter) */ human: boolean; /** false = Verbindung verloren */ connected: boolean;
}
/** Was die Anzeigen von einer Gruppe wissen müssen */
export type Crew = Pick<PartyState, 'you' | 'members'>;
/** Alle außer mir, nach Platz */
export const mates = (p: Crew | null): PartyMember[] => (p ? p.members.filter((m) => m.id !== p.you).sort((a, b) => a.slot - b.slot) : []);
/** Zu welchem Mitglied gehört diese Figur? Klasse und Farbsatz zusammen gibt es in einer Gruppe nur einmal. */
export function memberFor(p: Crew | null, a: Pick<Actor, 'defId' | 'tint' | 'name'>): PartyMember | undefined {
  if (!p) return undefined; let named: PartyMember | undefined;
  for (const m of p.members) { if (m.id === p.you || m.hero?.classId !== a.defId) continue; if (m.tint === (a.tint ?? 0)) return m; if (m.hero.name === a.name) named = m; }
  return named;
}
/** Farbe eines Mitglieds: Spielt noch jemand seine Klasse, die Farbe seiner Figur, sonst seine Stelle unter den Mitspielern, auch derer ohne Figur in der Welt. So tragen Freundesfenster, Chat und Spiel dieselben Farben. */
export function mateColor(p: Crew, id: string): string {
  if (id === p.you) return 'var(--gold)'; const own = p.members.find((m) => m.id === id); if (!own) return 'var(--moon)'; const dyed = own.hero && tintOf(own.hero.classId, own.tint); if (dyed) return dyed.badge;
  let i = 0; for (const m of p.members) if (m.id !== p.you && m !== own && m.slot < own.slot) i++; return MATE_COLORS[i % MATE_COLORS.length]!;
}

/** Schreibt die Gruppe in `out` (wird wiederverwendet, kein Müll je Bild). Menschen nach Platz; der Begleiter nur, wenn sonst niemand da ist. */
export function readParty(actors: readonly Actor[], ownId: number, crew: Crew | null, out: Member[] = []): Member[] {
  let n = 0; const put = (a: Actor, human: boolean, connected: boolean) => {
    const m = out[n] ?? (out[n] = { actor: a, name: '', glyph: '', color: '', human, connected }); m.actor = a; m.name = (human && memberFor(crew, a)?.name) || a.name; m.glyph = a.defId; m.human = human; m.connected = connected; n++;
  };
  for (const a of actors) if (a.kind === 'player' && a.id !== ownId) put(a, true, memberFor(crew, a)?.online ?? !a.away);
  if (!n) for (const a of actors) if (a.kind === 'companion') { put(a, false, true); break; }
  out.length = n; if (n > 1) { const rank = (m: Member) => memberFor(crew, m.actor)?.slot ?? 100 + m.actor.id; out.sort((x, y) => rank(x) - rank(y)); }
  const known = !!crew && out.every((m) => m.human && memberFor(crew, m.actor)); // ist einer unbekannt, zählt für alle die Reihenfolge
  for (let i = 0; i < n; i++) out[i]!.color = known ? mateColor(crew, memberFor(crew, out[i]!.actor)!.id) : MATE_COLORS[i % MATE_COLORS.length]!;
  for (const m of out) { const t = tintOf(m.actor.defId, m.actor.tint); if (t) m.color = t.badge; } // gleiche Klasse: Das Zeichen ist dasselbe, also trägt die Anzeige die Farbe der Figur
  return out;
}
/** Mitglieder ohne Figur in der laufenden Welt */
export const awayMates = (crew: Crew | null, party: readonly Member[]): PartyMember[] => { if (!crew) return []; const here = new Set(party.filter((m) => m.human).map((m) => memberFor(crew, m.actor)?.id)); return mates(crew).filter((m) => !here.has(m.id)); };

/** Wessen Sicht gilt: der eigene Held, nach seinem Tod der gewählte, sonst der erste lebende Mitspieler. Dieselbe Regel wie `viewActor` in render/stage.ts. */
export function watchedActor(actors: readonly Actor[], ownId: number, pick: number | null = null): Actor | undefined {
  let me: Actor | undefined, first: Actor | undefined, chosen: Actor | undefined; for (const a of actors) { if (a.id === ownId) me = a; else if (a.kind === 'player' && !a.dead) { first ??= a; if (a.id === pick) chosen = a; } }
  return me && !me.dead ? me : chosen ?? first ?? me;
}

/** Seit wann fehlt wer? Die Gruppe nennt keine Zeit, darum zählt nur ein miterlebter Abbruch; Anzeigen sagen „noch etwa“. Wer beim ersten Blick schon fehlt, bekommt keine Zeit. */
export class AbsenceClock {
  /** NaN = fehlt, seit wann ist unbekannt */ private since = new Map<string, number>(); private here = new Set<string>(); private crew = '';
  /** Bei jeder Änderung der Gruppe; `now` in Sekunden. Vergisst Wiedergekehrte, Gegangene und fremde Gruppen. `deaf`: Wir hören den Server gerade nicht, was derweil geschah, hat niemand gemessen. */
  watch(p: Pick<PartyState, 'id' | 'you' | 'members'> | null, now: number, deaf = false) {
    if ((p?.id ?? '') !== this.crew) { this.crew = p?.id ?? ''; this.since.clear(); this.here.clear(); } if (!p) return; if (deaf) return this.here.clear();
    for (const m of [this.since, this.here]) for (const id of m.keys()) if (!p.members.some((x) => x.id === id)) m.delete(id);
    for (const { id, online } of p.members) { if (id === p.you) continue; if (online) { this.here.add(id); this.since.delete(id); } else if (!this.since.has(id)) { this.since.set(id, this.here.has(id) ? now : NaN); this.here.delete(id); } }
  }
  /** Restzeit in Sekunden, bis der Platz verfällt; 0 = unbekannt */
  left(id: string, now: number): number { const t = this.since.get(id); return t === undefined || Number.isNaN(t) ? 0 : Math.max(0, SOCIAL.partyGrace - (now - t)); }
}
/** Eine Uhr für alle Ansichten: Die Spielanzeige entsteht mit jeder Welt neu, der Abbruch bleibt derselbe. */
export const absence = new AbsenceClock();
/** „3 min“, „40 s“ */
export const roughly = (sec: number) => (sec >= 90 ? `${Math.round(sec / 60)}\u00a0min` : `${Math.max(10, Math.ceil(sec / 10) * 10)}\u00a0s`);
export const memberOf = (party: readonly Member[], id: number) => party.find((m) => m.actor.id === id);
/** Nächster Gefallener, dem geholfen werden kann. */
export function nearestFallen(party: readonly Member[], x: number, z: number, reach = Infinity): Member | null {
  let best: Member | null = null, bd = reach; for (const m of party) { if (!m.actor.downed || m.actor.dead) continue; const d = Math.hypot(m.actor.x - x, m.actor.z - z); if (d < bd) { bd = d; best = m; } } return best;
}
/** „Nyx“, „Nyx und Elowen“, „Nyx, Elowen und Morwen“ */
export const names = (list: readonly string[]) => (list.length < 2 ? list[0] ?? '' : `${list.slice(0, -1).join(', ')} und ${list[list.length - 1]}`);
/** Meldungen, die nur unterwegs etwas sagen (`crewText`: gebildet, dazugekommen). Haben sie bis zum Ende der Mission auf einen Platz gewartet, entfallen sie auf der Abrechnung. */
export const onlyUnderway = (text: string): boolean => /^Du spielst jetzt mit |dazugekommen\.$/.test(text);

import type { ClassId, CompanionId, DifficultyId, RegionId } from '../../src/contracts/ids';
import type { PlayerCard, SocialClientMsg, SocialErrorCode, SocialServerMsg, Tint } from '../../src/contracts/social';
import type { RoomServerMsg } from '../../src/contracts/net';
import type { Hero, RoomAccount } from '../rooms/backend';
import type { StoredSocial } from '../worker/social';
import type { Member, Party } from './Parties';
import type { Expedition, Line, Traveler } from './ports';
import type { Spot } from './Hubs';
import { publicName } from './words';

export type Presence = Extract<SocialClientMsg, { t: 'presence' }>;
/** Ein Spieler, solange er verbunden ist oder noch irgendwo ein Platz auf ihn wartet. Alles Dauerhafte liegt in der Datenbank. */
export class Person {
  readonly id: string; /** innere Kontonummer, wie die Datenbank sie führt */ readonly num: number; readonly publicId: string; readonly name: string;
  /** null = getrennt */ line: Line | null = null; /** Die Leitung steht, es kommt nur nichts mehr */ quiet = false;
  hero: Hero | null = null; companion: CompanionId = 'c_guardian'; private shown: PlayerCard['hero'] = null;
  where: 'menu' | 'hub' | 'run' = 'menu'; /** Mission, die er allein im Browser spielt */ solo: { region: RegionId; difficulty: DifficultyId; quest?: string; since: number } | null = null;
  /** Mission auf dem Server, in der er steht */ mission: Expedition | null = null; /** seit wann, oder seit er dorthin zurückkam (ms) */ missionAt = 0; /** Leitung, die die Mission zuletzt von ihm bekam */ missionLine: Line | null = null; /** Meldung während der Mission: gilt, sobald sie endet */ later: Presence | null = null;
  /** letzter Platz in einer Mission; behält er in einer neuen Gruppe, solange die Mission läuft */ kept: { slot: number; tint: Tint; classId: ClassId | undefined } | null = null;
  party: Party | null = null; spot: Spot | null = null;
  /** null, bis die Datenbank geantwortet hat */ social: StoredSocial | null = null; friends = new Set<number>(); private shut = new Set<number>(); private shutBy = new Set<number>();
  /** Freundesliste muss neu hinaus; `sentAt` begrenzt, wie oft */ dirty = false; sentAt = -Infinity;
  constructor(public account: RoomAccount) { this.id = account.id; this.num = Number(account.id); this.publicId = account.publicId ?? account.id; this.name = account.name; }

  /** spielt die Testfassung: eigene Zuflucht, eigene Spielstände, kein Weg zu den anderen */ get probing() { return this.num < 0; }
  get online() { return !!this.line && !this.quiet; }
  send(m: SocialServerMsg | RoomServerMsg) { this.line?.send(m); }
  sorry(code: SocialErrorCode, message: string, re: SocialClientMsg['t']) { this.send({ t: 'sorry', code, message, re }); }
  notice(text: string, tone: 'info' | 'good' | 'bad' = 'info') { this.send({ t: 'notice', text, tone }); }
  setHero(h: Hero) { this.hero = h; this.shown = { name: publicName(h.setup.name), classId: h.setup.classId, level: h.setup.level }; }
  get card(): PlayerCard { return { id: this.publicId, name: this.name, hero: this.shown }; }
  setSocial(s: StoredSocial) { this.social = s; this.friends = new Set(s.friends.map((f) => f.id)); this.shut = new Set(s.blocked.map((b) => b.id)); this.shutBy = new Set(s.blockedBy); }
  hasBlocked(o: Person) { return this.shut.has(o.num); }
  /** Zwischen den beiden geht nichts hin und her, gleich wer blockiert hat */ apart(o: Person) { return this.shut.has(o.num) || this.shutBy.has(o.num) || o.shut.has(this.num) || o.shutBy.has(this.num); }
  get member(): Member | null { return this.party?.of(this) ?? null; }
  /** So tritt er in eine Mission ein */
  traveler(): Traveler | null { const m = this.member; return m && this.hero ? { account: this.account, hero: this.hero, companion: this.companion, slot: m.slot, tint: m.tint, line: (this.missionLine = this.online ? this.line : null) } : null; }
}

/** Alle, von denen der Dienst gerade etwas im Speicher hält */
export class People {
  readonly all = new Map<string, Person>(); private byPublic = new Map<string, Person>();
  get(id: string) { return this.all.get(id) ?? null; }
  num(n: number) { return this.all.get(String(n)) ?? null; }
  public(publicId: string) { return this.byPublic.get(publicId) ?? null; }
  ensure(a: RoomAccount) { let p = this.all.get(a.id); if (p) { p.account = a; return p; } p = new Person(a); this.all.set(p.id, p); this.byPublic.set(p.publicId, p); return p; }
  drop(p: Person) { this.all.delete(p.id); this.byPublic.delete(p.publicId); }
}

/** Kleinster Farbsatz, den hier noch niemand mit derselben Klasse trägt; sind alle vergeben, der seltenste */
export function freeTint(used: Tint[]): Tint { const n = [0, 0, 0, 0]; for (const t of used) n[t]!++; return n.indexOf(Math.min(...n)) as Tint; }

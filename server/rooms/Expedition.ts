import { randomInt } from 'node:crypto';
import { DAILY } from '../../src/data/chain';
import type { ClassId, CompanionId, DifficultyId, EquipSlot, RegionId } from '../../src/contracts/ids';
import { EQUIP_SLOTS } from '../../src/contracts/ids';
import { LIMITS, type LeaveReason, type RoomServerMsg, type RunReceipt, type RunResult } from '../../src/contracts/net';
import type { FigureLook, MapSpec } from '../../src/contracts/sim';
import { SOCIAL, type Tint } from '../../src/contracts/social';
import type { HostLink } from '../../src/net/HostLink';
import { sweep } from '../../src/sim/loot';
import { isWin, joinClosed, unrest } from '../../src/sim/world/quiet';
import { takeCarry, type Carry } from '../../src/sim/world/tunnel';
import type { Door, Expedition, ExpeditionEnv, Line, MissionMsg, Traveler } from '../social/ports';
import type { Hero, PreparedMap } from './backend';
import type { RoomWorld } from './RoomWorld';

/** Ein Platz in der Welt. Er bleibt nach einem Verbindungsverlust noch `LIMITS.rejoinRun` Sekunden stehen. */
interface Seat {
  account: { id: string; name: string }; hero: Hero; companion: CompanionId; slot: number; tint: Tint; /** null = getrennt */ line: Line | null; link: HostLink; /** Laufeintrag, auf den verbucht wird; wer geht und wiederkommt, bekommt einen neuen */ entry: string; /** Eintrag noch offen */ open: boolean;
  /** seit wann getrennt (ms) */ lostAt: number; /** seit wann seine Figur unbetreten und damit geschützt steht (ms) */ outAt: number; /** zuletzt bemerkte Eingabe (Schritt) */ activeAt: number; /** was er tragen darf (Fingerabdrücke): Mitgebrachtes und hier Angelegtes */ gear: Set<string>; /** so viel war geschafft, als er kam: Das haben andere getan */ from: { cleared: number; secrets: number; climb?: number; bells: number }; /** letzter Zwischenstand, falls die Welt später nichts mehr hergibt */ last: RunResult | null;
}
/** Wartet auf Ruhe. Der Laufeintrag entsteht, bevor er die Welt betritt: Was er findet, hat dann schon einen Platz. */
interface Guest { who: Traveler; beside: string; entry: string; state: 'new' | 'opening' | 'ready'; /** nach einem Fehler der Datenbank nicht vorher wieder versuchen (ms) */ after: number }
/** Weiterreise durch einen Gang: wohin, und was jeder mitnimmt (sim/world/tunnel) */ export interface Onward { region: RegionId; from: RegionId; difficulty: DifficultyId; /** Karte, die alle schon vorbauen, auch der Dienst; null = es misslang */ ahead?: { seed: number; map: Promise<PreparedMap | null> }; who: { who: Traveler; bag: Carry }[] }
export interface MissionOptions { id: string; region: RegionId; difficulty: DifficultyId; seed: number; world: RoomWorld; offset?: number; /** steht schon in einer anderen Mission, oder es entsteht gerade eine mit ihm */ elsewhere?(accountId: string): boolean; /** Alle sind verbucht, es geht gleich weiter */ onward?(o: Onward): void }
/** Sekunden zwischen Laufende und Abrechnung: Der Sieg klingt aus, Browser laden Offenes hoch */ const AFTER = 3, /** so lange darf jemand mit bestehender Verbindung die Mission nicht betreten; danach gilt er als fort */ ENTER = 90_000, CHECKPOINT = 30_000, /** kürzester Abstand der Zwischenstände, wenn etwas gefunden wurde */ FOUND = 5000, RETRY = 5000, /** Jedes Gehen kostet eine Buchung: Wer schon so oft hier war, wartet vor dem nächsten Mal (ms) */ VISITS = 5, AGAIN = 15_000;
const LEFT: Record<'left' | 'timeout' | 'stopped' | 'crash', string> = { left: 'Du hast die Mission verlassen.', timeout: 'Du warst zu lange weg. Dein Platz ist vergeben, deine Funde sind gesichert.', stopped: 'Der Server wird angehalten. Deine Funde sind gesichert.', crash: 'Das Spiel ist abgestürzt. Was ihr gefunden habt, behaltet ihr.' };

/** Eine Mission: bis zu vier Spieler in einer Welt, Beitritt bei Ruhe, Trennung und Wiederkehr, Zwischenstände und eine Abrechnung je Spieler. */
export class Mission implements Expedition {
  get quest() { const { spec } = this.world.world.state; return spec.climb ? DAILY : spec.quest?.id; }
  readonly id: string; readonly region: RegionId; readonly difficulty: DifficultyId; readonly world: RoomWorld; seats: Seat[] = []; private guests: Guest[] = []; private o: MissionOptions;
  /** Es gibt sie nicht mehr. */ closed = false; private settling = false; private endedAt = 0; /** Karte hinter dem Gang */ private ahead: Onward['ahead']; private savedAt: number; private cleared = 0; private found = 0; private activeAt: number; private entries = 1; private shown = '';
  /** alle, die dabei waren, auch wer inzwischen ging; wer wiederkam, hat mehrere Figuren */ private crew = new Map<string, { slot: number; name: string; classId: ClassId; tint?: number; ids: number[] }>(); private bookings = new Set<Promise<unknown>>();
  constructor(o: MissionOptions, private env: ExpeditionEnv, private gone: (m: Mission) => void) { this.o = o; this.id = o.id; this.region = o.region; this.difficulty = o.difficulty; this.world = o.world; this.savedAt = this.activeAt = env.now(); }

  // ------------------------------------------------------------ Zustand
  get members(): readonly string[] { return this.seats.map((s) => s.account.id); }
  /** offen heißt: Wer jetzt kommt, steht im nächsten Augenblick in der Welt. */
  get door(): Door { if (this.closed || this.settling || joinClosed(this.world.world)) return 'closed'; if (this.seats.length + this.guests.length >= SOCIAL.partySize) return 'full'; return this.quiet ? 'open' : 'quiet'; }
  /** Ohne jemanden, der wirklich dasteht, herrscht keine Ruhe: Die Welt ruht nur, und der Neue stünde allein vor den Gegnern der anderen. */ private get quiet() { return this.world.links.some((l) => l.connected && l.entered) && unrest(this.world.world) === null; }
  inside(accountId: string) { return !!this.seatOf(accountId)?.link.entered; }
  get connected() { return this.seats.some((s) => s.line); }
  seatOf(accountId: string) { return this.seats.find((s) => s.account.id === accountId) ?? null; }
  /** Meldet Mitglieder, Wartende, Tür und wer seine Karte gebaut hat, sobald sich etwas davon ändert. */
  private tell() { const now = JSON.stringify([this.door, this.members, this.guests.map((g) => g.who.account.id), this.seats.map((s) => s.link.entered)]); if (now === this.shown || this.closed) return; this.shown = now; this.env.events.changed(this); }
  private notice(text: string, tone: 'info' | 'good' | 'bad' = 'info', but?: Seat) { for (const s of this.seats) if (s !== but) s.line?.send({ t: 'notice', text, tone }); }

  // ------------------------------------------------------------ Kommen
  /** Stellt jemanden in die Welt; sein Laufeintrag muss schon offen sein. `beside`: mitten in der Mission neben dieses Mitglied */
  place(who: Traveler, entry: string, link: HostLink): Seat {
    const now = this.env.now(), { account, hero, companion, slot, tint } = who, line = who.line?.t.open ? who.line : null, was = this.crew.get(account.id), id = link.player.id;
    const seat: Seat = { account: { id: account.id, name: account.name || hero.setup.name }, hero, companion, slot, tint, line, link, entry, open: true, lostAt: now, outAt: now, activeAt: 0, gear: new Set(hero.gear.all), from: { cleared: 0, secrets: 0, bells: 0 }, last: null };
    link.player.mem.called = seat.account.name; this.seats.push(seat); this.crew.set(account.id, { slot, name: account.name || hero.setup.name, classId: hero.setup.classId, ...(tint ? { tint } : {}), ids: [...(was?.ids ?? []), id] }); return seat;
  }
  /** Nach dem Aufstellen aller: Begleiter für einen Einzelnen, dann bekommt jeder seine Welt gezeigt. */
  begin() { this.balance(); const crew = this.seats.map((s) => ({ classId: s.hero.setup.classId, look: s.hero.setup.look })); for (const s of this.seats) this.show(s, crew); this.tell(); }
  private show(s: Seat, crew?: { classId: ClassId; look: FigureLook }[]) { if (!s.line) return; s.link.attach(s.line.t); s.line.send({ t: 'start', session: s.link.session, spec: this.world.state.spec, playerId: s.link.player.id, ...(crew ? { crew } : {}) }); }
  private balance() { const [s, more] = this.seats; this.world.companion(s && !more ? s.link : null, s?.companion ?? 'c_guardian'); }

  join(who: Traveler, beside: string): boolean {
    const id = who.account.id, s = this.seatOf(id); if (s) { if (who.line) this.resume(id, who.line); return true; }
    const g = this.guests.find((x) => x.who.account.id === id); if (g) { this.hero(id, who.hero, who.companion, who.tint); g.who = who; g.beside = beside; return true; }
    const d = this.door; if (d === 'closed' || d === 'full') return false; const often = (this.crew.get(id)?.ids.length ?? 0) >= VISITS; this.guests.push({ who, beside, entry: '', state: 'new', after: often ? this.env.now() + AGAIN : 0 }); who.line?.send({ t: 'aim', region: this.region, spec: this.world.state.spec }); // solange er auf Ruhe wartet, kann sein Gerät die Karte schon bauen
    if (often) who.line?.send({ t: 'notice', text: `Du bist hier schon oft gegangen und wiedergekommen. In ${AGAIN / 1000} Sekunden kannst du wieder hinein.`, tone: 'info' }); this.tell(); return true;
  }
  unjoin(accountId: string) { const g = this.guests.find((x) => x.who.account.id === accountId); if (g) { this.drop(g); this.tell(); } }
  private drop(g: Guest) { this.guests = this.guests.filter((x) => x !== g); if (g.state === 'ready') this.cancel(g.entry, g.who.account.id); }
  private cancel(entry: string, accountId: string) { this.env.backend.cancelRun(entry, accountId).catch((e) => this.env.log(`Lauf ${entry}: Eintrag bleibt`, e)); }
  private entryOf(g: Guest) {
    const { account, hero } = g.who; g.state = 'opening'; g.entry = `${this.id}.${++this.entries}`; const { entry } = g, { region, difficulty, o } = this;
    this.env.backend.openRun({ runId: entry, region, difficulty, seed: o.seed, startedAt: Date.now(), players: [{ accountId: account.id, characterId: hero.characterId }] }).then(() => {
      if (this.guests.includes(g) && !this.closed && g.who.hero.characterId === hero.characterId) g.state = 'ready'; else { g.state = 'new'; this.cancel(entry, account.id); }
    }, (e) => { this.env.log(`Lauf ${entry}: Beitritt`, e); g.state = 'new'; g.after = this.env.now() + RETRY; });
  }
  /** Bei Ruhe kommen alle Wartenden im selben Augenblick: Der Segen des Ersten hielte sonst den Zweiten auf. */
  private admit() {
    for (const g of this.guests) if (g.state === 'ready' && !g.who.line?.t.open) { this.cancel(g.entry, g.who.account.id); g.state = 'new'; } // Leitung weg: Der Eintrag wartet nicht mit
    const ready = (g: Guest) => !!g.who.line?.t.open && (g.state !== 'new' || this.env.now() >= g.after) && !this.o.elsewhere?.(g.who.account.id), /** Wer noch nicht kann, hält die anderen nicht auf */ here = this.guests.filter(ready); if (!here.length || this.settling || this.world.over) return;
    if (joinClosed(this.world.world)) { const late = this.guests.map((g) => g.who.account.id); for (const g of [...this.guests]) { g.who.line?.send({ t: 'notice', text: 'Der Boss ist gefallen. Diese Mission ist gleich zu Ende.', tone: 'info' }); this.drop(g); } this.env.events.turned?.(this, late); return this.tell(); }
    if (!this.quiet) return; for (const g of here) if (g.state === 'new') this.entryOf(g); if (here.some((g) => g.state !== 'ready')) return;
    this.guests = this.guests.filter((g) => !here.includes(g)); this.enter(here.map((g) => ({ who: g.who, beside: g.beside, entry: g.entry })));
  }
  /** Stellt Wartende mitten in die laufende Welt. */
  enter(list: { who: Traveler; beside: string; entry: string }[]) {
    try { this.admitAll(list); } catch (e) { for (const { who, entry } of list) if (!this.seatOf(who.account.id)) this.cancel(entry, who.account.id); throw e; } // wer nicht mehr hineinkam, behält keinen offenen Eintrag
  }
  private admitAll(list: Parameters<Mission['enter']>[0]) {
    const now = this.env.now();
    for (const { who, beside, entry } of list) {
      const again = this.guests.find((g) => g.who.account.id === who.account.id); if (again) this.drop(again); // Beim Umzug reiht ihn die Gruppe schon ein, während die Welt entsteht: Er darf nicht zweimal darin stehen.
      const host = this.seatOf(beside), by = host?.line ? host : this.seats.find((s) => s.line) ?? host ?? this.seats[0]; const s = this.place(who, entry, this.world.add(who.hero.setup, { tint: who.tint, beside: by?.link.player.id ?? 0 })); const { run } = this.world.state; s.from = { cleared: run.cleared.length, secrets: run.secrets, ...(run.climb ? { climb: run.climb.height } : {}), bells: run.bells ?? 0 }; this.show(s); this.notice(`${who.account.name || who.hero.setup.name} ist jetzt dabei.`, 'good', s);
    }
    this.activeAt = now; this.save(); this.tell();
  }

  // ------------------------------------------------------------ Trennung und Wiederkehr
  lost(accountId: string) {
    const g = this.guests.find((x) => x.who.account.id === accountId); if (g) g.who = { ...g.who, line: null };
    const s = this.seatOf(accountId); if (!s?.line) return; s.line = null; s.lostAt = this.env.now(); if (s.link.entered) s.outAt = s.lostAt; s.link.detach();
    this.tell(); // Die anderen lesen es an ihrer Gruppenanzeige
  }
  resume(accountId: string, line: Line) {
    const g = this.guests.find((x) => x.who.account.id === accountId); if (g) g.who = { ...g.who, line };
    const s = this.seatOf(accountId); if (!s) return; const now = this.env.now();
    // Solange niemand da war, stand die Welt still und niemand hat gewartet: Diese Zeit zählt für die Fristen der übrigen nicht.
    if (!this.connected) { const from = Math.max(...this.seats.map((x) => x.lostAt)); for (const x of this.seats) x.lostAt += now - from; }
    if (s.line === line && s.link.connected) return; // steht schon darin: Die Leitung meldet sich nach jedem Aufbruch und Beitritt noch einmal
    if (s.link.entered) s.outAt = now; /* neues Fenster ohne Lücke */ s.line = line; this.show(s); this.tell();
  }
  /** Selbst gegangen: zählt wie ein Abbruch, die anderen spielen weiter. */
  leave(accountId: string) { this.unjoin(accountId); const s = this.seatOf(accountId); if (s) this.remove(s, 'left'); }
  private remove(s: Seat, why: 'left' | 'timeout') {
    const line = s.line; void this.book(s, this.share(s, why === 'left' ? 'failed' : 'lost')).then((r) => { if (r) line?.send({ t: 'booked', receipt: r }); }); line?.send({ t: 'left', reason: why satisfies LeaveReason, message: LEFT[why] });
    this.seats = this.seats.filter((x) => x !== s); s.line = null; this.world.remove(s.link); if (!this.seats.length) return this.finish(); this.balance();
    this.notice(`${s.account.name || s.hero.setup.name} ${why === 'timeout' ? 'ist nicht zurückgekehrt' : 'hat die Mission verlassen'}.`); this.tell();
  }

  // ------------------------------------------------------------ Wünsche der Spieler
  film(accountId: string, name: string | null) { const p = this.seatOf(accountId)?.link.player; if (p) p.mem.film = name ?? undefined; }
  input(accountId: string, data: Uint8Array) { this.seatOf(accountId)?.link.receive(data); }
  text(accountId: string, m: MissionMsg) {
    if (m.t === 'leave') return this.leave(accountId); const s = this.seatOf(accountId); if (!s) return;
    switch (m.t) {
      case 'ping': return s.link.acknowledge(m.seen);
      case 'entered': if (m.session === s.link.session && !s.link.entered) { s.link.entered = true; this.tell(); } return;
      case 'cmd': { const c = m.c as { cmd?: unknown } | null; if (s.link.entered && (c?.cmd === 'dialog' || c?.cmd === 'ping')) try { this.world.world.command(s.link.player.id, m.c); } catch (e) { this.env.log('Befehl verworfen', e); } return; }
      // Niemand bricht den anderen die Mission ab: In der Gruppe geht nur er, allein endet sie mit der üblichen Tafel.
      case 'abandon': if (this.seats.length > 1) this.remove(s, 'left'); else if (!this.world.over) this.world.world.endRun(isWin(this.world.state.run)); return;
      case 'wear': {
        const uid = String(m.uid), slot = EQUIP_SLOTS.find((x) => x === m.slot), rev = typeof m.rev === 'number' && Number.isFinite(m.rev) ? m.rev : 0;
        void this.wear(s, uid, slot, rev).catch((e): RoomServerMsg => { this.env.log('Fund anlegen', e); return { t: 'worn', uid, ok: false, message: 'Auf dem Server ist etwas schiefgegangen.' }; }).then((a) => s.line?.send(a)); return;
      }
    }
  }
  /**
   * Trägt dieser Stand etwas, das der Spieler weder mitbrachte noch über `wear` anlegte? Solange er nichts gefunden hat, gilt sein Stand wie in der Zuflucht:
   * Die letzte Änderung vor dem Aufbruch darf noch eintreffen.
   */
  private foreign(s: Seat, h: Hero): boolean { if (!this.world.world.lootOf(s.link.player.id).items.length) { for (const g of h.gear.all) s.gear.add(g); return false; } return h.gear.worn.some((g) => !s.gear.has(g)); }
  /** Einen eigenen Fund anlegen. Es zählt nur, was in der Welt des Servers in seiner Beute liegt. */
  private async wear(s: Seat, uid: string, slot: EquipSlot | undefined, rev: number): Promise<Extract<RoomServerMsg, { t: 'worn' }>> {
    const no = (message: string, stale = false) => ({ t: 'worn' as const, uid, ok: false, message, ...(stale ? { stale } : null) }), w = this.world.world; if (this.closed || this.settling || this.world.over || !s.open) return no('Diese Expedition ist schon zu Ende.');
    const loot = w.lootOf(s.link.player.id), item = loot.items.find((i) => i.uid === uid); if (!item) return no('Diesen Fund hast du nicht bei dir.'); if (loot.claimed?.includes(uid)) return { t: 'worn', uid, ok: true, rev: s.hero.rev };
    const r = await this.env.backend.wear(s.entry, s.account.id, { item: structuredClone(item), slot, rev }, { ...this.result(s), phase: this.outcome('lost') }); if ('stale' in r) return no('Dein Stand wird abgeglichen.', true); if ('error' in r) return no(r.error);
    if (!loot.claimed?.includes(uid)) loot.claimed = [...(loot.claimed ?? []), uid]; // neue Liste: Der Unterschied zum Gesendeten wird am Inhalt erkannt
    const mark = r.hero.gear.all.find((g) => g.startsWith(`${uid}:`)); if (mark) s.gear.add(mark); if (this.seats.includes(s) && !this.foreign(s, r.hero) && r.hero.rev >= s.hero.rev) { s.hero = r.hero; w.updateSetup(s.link.player.id, r.hero.setup); } return { t: 'worn', uid, ok: true, rev: r.hero.rev };
  }
  /** Neuer Stand. In der Mission bleibt der Charakter derselbe: Auf ihn lautet der Eintrag. Wer noch wartet, darf wechseln. */
  hero(accountId: string, hero: Hero, companion: CompanionId, tint?: Tint) {
    const g = this.guests.find((x) => x.who.account.id === accountId); if (g) { const other = g.who.hero.characterId !== hero.characterId; g.who = { ...g.who, hero, companion, tint: tint ?? g.who.tint }; if (other && g.state === 'ready') { this.cancel(g.entry, accountId); g.state = 'new'; } }
    const s = this.seatOf(accountId); if (!s) return; if (hero.characterId !== s.hero.characterId || this.foreign(s, hero)) return s.line?.send({ t: 'refuse', code: 'in_run', message: 'Das geht erst nach der Mission.' }); if (hero.rev < s.hero.rev || (hero === s.hero && companion === s.companion)) return;
    // Ein anderer Stand hat den mit dem angelegten Fund abgelöst: Der Fund liegt wieder lose in der Beute.
    if (hero.claims) { const loot = this.world.world.lootOf(s.link.player.id), left = loot.claimed?.filter((u) => hero.claims!.includes(u)); if (left && left.length < loot.claimed!.length) loot.claimed = left; }
    s.hero = hero; s.companion = companion; this.world.world.updateSetup(s.link.player.id, hero.setup);
  }

  // ------------------------------------------------------------ Abrechnung
  /** Verbucht einen Platz höchstens einmal. Scheitert es, bleibt der Eintrag beim Konto offen und wird dort nachgeholt. */
  private book(s: Seat, result: RunResult | null): Promise<RunReceipt | null> {
    if (!s.open || !result) return Promise.resolve(null); s.open = false;
    const work = this.env.backend.bookRun(s.entry, s.account.id, result).catch((e) => { this.env.log(`Lauf ${s.entry}: Abrechnung offen`, e); return null; }), late = new Promise<null>((ok) => setTimeout(() => ok(null), 10_000).unref?.());
    this.bookings.add(work); void work.finally(() => this.bookings.delete(work)); return Promise.race([work, late]);
  }
  /** Laufdaten eines Spielers; `phase` gilt, solange der Lauf nicht beendet ist. Gibt eine beschädigte Welt nichts mehr her, zählt sein letzter Zwischenstand. */
  private share(s: Seat, phase?: 'failed' | 'lost'): RunResult | null {
    try { if (phase && !this.world.over && isWin(this.world.state.run)) sweep(this.world.world, s.link.player.id); const r = { ...this.result(s), ...this.deeds(s) }; return phase && !this.world.over ? { ...r, phase: this.outcome(phase) } : r; } catch (e) { this.env.log(`Lauf ${s.entry}: Laufdaten unlesbar`, e); return s.last; }
  }
  /** Ist der Boss gefallen oder der Auftrag erfüllt, hat gewonnen, wer jetzt geht, fortbleibt oder hinausfällt: Bis das Portal erscheint, konnte er gar nicht heimkehren. */ private outcome = <T extends 'failed' | 'lost'>(phase: T) => (isWin(this.world.state.run) ? ('victory' as const) : phase);
  /** Wer dazukam, bekommt nur gezählt, was seitdem geschah: Sonst brächte jedes Gehen und Wiederkommen dieselben Geheimnisse und eine weitere Reise. */
  private result(s: Seat): RunResult { const r = s.link.result(), { run } = r; return { ...r, run: { ...run, secrets: Math.max(0, run.secrets - s.from.secrets), ...(run.bells ? { bells: Math.max(0, run.bells - s.from.bells) } : null), cleared: run.cleared.length > s.from.cleared || (run.climb && run.climb.height > (s.from.climb ?? 0)) ? run.cleared : [], ...(run.climb && s.from.climb ? { climb: { ...run.climb, height: run.climb.height - s.from.climb, from: s.from.climb } } : {}) } }; }
  /** Laufdaten für den Eintrag, mit dem eine übernommene Mission beginnt */ first(s: Seat): RunResult { return { ...s.link.result(), phase: 'lost' }; }
  /** Wer wie viel getan hat, für die Tafel „Eure Taten“. Die Zahlen bleiben in der Welt, auch wenn jemand geht. */
  private deeds(s: Seat): Pick<RunResult, 'party'> {
    const w = this.world; return this.crew.size < 2 ? {} : { party: [...this.crew].map(([account, { ids, ...who }]) => ({ ...who, damage: Math.round(ids.reduce((n, id) => n + w.world.lootOf(id).damage, 0)), revives: ids.reduce((n, id) => n + (w.revives.get(id) ?? 0), 0), own: account === s.account.id })) };
  }
  private async settle(force?: 'lost', why: 'crash' | 'stopped' | null = null) {
    const { run, spec } = this.world.state, to = force || run.phase !== 'victory' ? undefined : run.onward, on: Onward | null = to && this.o.onward ? { region: to, from: spec.regionId, difficulty: this.difficulty, ahead: this.ahead, who: [] } : null, bags = new Map(on ? this.seats.map((s) => [s, takeCarry(this.world.world, s.link.player)]) : []);
    this.settling = true; this.dismissGuests(); this.tell();
    await Promise.all(this.seats.map(async (s) => { const r = await this.book(s, this.share(s, force)); if (on && r) on.who.push({ who: await this.fresh(s, r.rev), bag: bags.get(s)! }); if (why) s.line?.send({ t: 'left', reason: 'stopped', message: LEFT[why] }); s.line?.send(r ? { t: 'booked', receipt: r } : { t: 'notice', text: 'Die Auswertung ist in deinem Konto gesichert.', tone: 'info' }); }));
    if (on) on.who = on.who.filter(({ who }) => this.seatOf(who.account.id)).sort((a, b) => a.who.slot - b.who.slot); /* wer inzwischen ging, bleibt daheim */ this.finish(); if (on?.who.length) this.o.onward!(on);
  }
  /** Der Reisende mit dem Stand nach seiner Abrechnung */
  private async fresh(s: Seat, rev: number): Promise<Traveler> {
    const h = await this.env.backend.hero(s.account.id, s.hero.characterId, rev).catch(() => 'no_save' as const), { line } = s; return { account: line?.account ?? { ...s.account, session: '' }, hero: typeof h === 'string' ? s.hero : h, companion: s.companion, slot: s.slot, tint: s.tint, line };
  }
  /** Der Lauf ist gewonnen, und es geht durch den Gang: Solange „Sieg“ im Bild steht, baut jedes Gerät die nächste Karte schon vor. Dafür muss ihr Startwert jetzt fallen statt erst nach der Abrechnung. */
  private foretell() {
    const { run, spec } = this.world.state, to = run.phase === 'victory' ? run.onward : undefined, first = this.seats.reduce<Seat | null>((a, s) => (!a || s.slot < a.slot ? s : a), null); if (!to || !this.o.onward || !first) return;
    const next: MapSpec = { regionId: to, seed: randomInt(2 ** 31 - 1), difficulty: this.difficulty, buildings: { ...first.hero.base.buildings }, tunnel: { from: spec.regionId } }; for (const s of this.seats) s.line?.send({ t: 'aim', region: to, spec: next }); this.ahead = { seed: next.seed, map: this.env.backend.map(next).catch(() => null) };
  }
  private dismissGuests() { for (const g of [...this.guests]) this.drop(g); }
  /** Erst wenn alles geschrieben ist, gilt die Mission als beendet. */
  private finish() { if (this.closed) return; this.closed = true; this.dismissGuests(); for (const s of this.seats) s.link.detach(); this.gone(this); void Promise.allSettled([...this.bookings]).then(() => this.env.events.ended(this)); }
  private get finds() { let n = 0; for (const s of this.seats) n += this.world.world.lootOf(s.link.player.id).items.length; return n; }
  private save() {
    this.savedAt = this.env.now(); this.cleared = this.world.state.run.cleared.length; this.found = this.finds; const by = new Map<string, { accountId: string; result: RunResult }[]>();
    for (const s of this.seats) { const r = s.open ? this.share(s) : null; if (!r) continue; s.last = { ...r, phase: this.outcome('lost') }; by.set(s.entry, [...(by.get(s.entry) ?? []), { accountId: s.account.id, result: s.last }]); }
    for (const [entry, l] of by) this.env.backend.checkpoint(entry, l).catch((e) => this.env.log(`Lauf ${entry}: Zwischenstand`, e));
  }
  /** Fristen verstrichen oder Fehler: Alles Gefundene bleibt. */
  private async stop(why: 'timeout' | 'crash') { if (this.settling) return; if (why === 'crash') this.world.step = () => {}; await this.settle('lost', why === 'crash' ? why : null).catch((e) => { this.env.log(`Mission ${this.id}: Abrechnung`, e); this.finish(); }); }
  /** Ein Fehler, den kein Schritt abfängt: Nur diese Mission endet. */
  crash(what: string, e: unknown) { this.env.log(`Mission ${this.id}: ${what} gescheitert`, e); void this.stop('crash'); }
  /** Der Dienst hält an: verbuchen, Quittungen verschicken, fertig. */
  async halt() { if (!this.settling && !this.closed) await this.settle('lost', this.world.over ? null : 'stopped'); /* mit `left`: Sonst wüsste der Browser nicht, dass seine Welt zu Ende ist */ await Promise.allSettled([...this.bookings]); }

  // ------------------------------------------------------------ Zeit
  /** Ein Simulationsschritt. Ohne Anwesende steht die Welt still. */
  step(): boolean { if (this.closed || !this.world.links.some((l) => l.connected)) return false; try { this.world.step(); } catch (e) { this.crash('Welt', e); } return true; }
  /** Mehrmals je Sekunde: Einlass, Laufende, Zwischenstand, Fristen */
  care() {
    if (this.closed || this.settling) return; const now = this.env.now(), w = this.world, { rejoinRun, idleRun } = LIMITS;
    for (const s of this.seats) { if (s.line && !s.line.t.open) this.lost(s.account.id); if (s.link.activeAt > s.activeAt) { s.activeAt = s.link.activeAt; this.activeAt = now; } }
    if (w.over) { if (!this.endedAt) { this.endedAt = now; this.foretell(); } if (w.state.run.endT >= AFTER || (now - this.endedAt > AFTER * 1000 && !w.links.some((l) => l.connected))) return void this.settle().catch((e) => this.crash('Abrechnung', e)); }
    else if (now - this.savedAt > CHECKPOINT || (this.cleared !== w.state.run.cleared.length && now - this.savedAt > 2000) || (now - this.savedAt > FOUND && this.found !== this.finds)) this.save();
    if (now - this.activeAt > idleRun * 1000 || (!this.connected && now - Math.max(...this.seats.map((s) => s.lostAt)) > rejoinRun * 1000)) return void this.stop('timeout');
    for (const s of [...this.seats]) if (s.line ? !s.link.entered && now - s.outAt > ENTER + rejoinRun * 1000 : now - s.lostAt > rejoinRun * 1000) this.remove(s, 'timeout');
    if (this.closed) return; this.admit(); this.tell();
  }
}

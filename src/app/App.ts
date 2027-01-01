import { DAILY, dayOf, daySeed } from '../data/chain';
import type { AccountApi, AppApi, LobbyPlayer, AppEvents, AudioApi, Curtain, GameSession, InputApi, LoadView, RenderApi, ScreenId, SystemState } from '../contracts/app';
import { CLASS_IDS, EXPEDITION_REGIONS, type ClassId, type CompanionId, type DifficultyId, type EquipSlot, type RegionId } from '../contracts/ids';
import type { MetaAction, OpenRun, ProfileSave, RunSummary, SettingsSave, ActionResult } from '../contracts/meta';
import { TICK, type GameCommand, type LevelMap, type MapSpec, type QuestSpec, type RunPlayerLoot, type RunState, type SimEvent } from '../contracts/sim';
import type { LeaveReason, RunReceipt } from '../contracts/net';
import { rank } from '../data/items';
import { StaleSaveError, type SaveStore } from '../meta/save';
import { NewerSaveError } from '../meta/saving/envelope';
import { newCharacter } from '../meta/profile';
import { buildSetup } from '../meta/setup';
import { FREE, atOnce, questFor } from '../meta/chapters';
import { doorFor } from '../meta/doors';
import { EARLY, earlyOpen } from '../meta/early';
import { giveCarry, takeCarry } from '../sim/world/tunnel';
import { homeOf } from '../meta/home';
import { BAG_FULL, applyRunResult, canEnter, changePath, equipFind } from '../meta/actions';
import { openRunRule } from '../meta/run';
import { recordStory } from '../meta/story';
import { emptyInput } from '../sim/World';
import { isFree, resolveAt } from '../sim/movement';
import { activate, inWorldOf, removeCharacter, startWorld } from '../meta/worlds';
import { LocalSession } from './LocalSession';
import { settleChart } from './chart';
import { MAKER_MS, chartReady, chartSoon, charts, folk, laterEvents, moments, outlines } from './charts';
import { PropsAhead, larder } from './props';
import { areaOf } from './propsJob';
import { meanwhile, waitFor } from '../render/figures/core/tables';
import { lending } from '../render/imported';
import { theWorld } from '../render/world';
import { swaps } from '../core/swap';
import { Loader, STILL, type LoadSteps } from './loading';
import { Line, browserLineEnv, type LineEnv } from '../net/Line';
import { ClientSession } from '../net/ClientSession';
import { noAccount } from './account';
import { SOCIAL, type Muster, type SocialClientMsg, type SocialServerMsg, type SocialStatus } from '../contracts/social';
import { NO_LINE, Social } from './social';
import { Whereabout, arrival } from './visitors';
import { giveHandover } from '../sim/world/handover';
import { sweep } from '../sim/loot';
import { isWin, joinClosed, quiet } from '../sim/world/quiet';
import type { RoomSave } from './roomSave';
import { Prolog, isProlog, type PrologHost } from './prolog';
import { filmFlag, type FilmApi, type FilmId, type LateFilmId } from '../contracts/film';
import { theDeck } from '../film/deck';
import { isLate } from '../film/live';
import { TALK_FILM, castOfCrew, departFilm, filmFresh, homeFilm, partyOf, resultFilm, talkFilm, type FilmDue } from './chapterFilm';
import { pageBuild } from './update';

/** Sekunden zwischen zwei Zwischenständen eines Laufs, falls nichts Wichtiges geschieht: So viel kostet ein Absturz im Vordergrund höchstens. */
const RUN_SAVE = 15;
/** Die Zuflucht sieht immer gleich aus, bis auf den Ausbau. */ const HUB_SEED = 7;
/** So lange (s) wartet die Übergabe einer Mission auf den Server, */ const HAND_OVER = 8, /** … danach noch auf Klarheit, ob er sie übernommen hat */ HAND_DOUBT = 12, /** … und nach einem Fehlschlag bis zum nächsten Versuch */ HAND_REST = 10;
/** Code eines Einladungslinks */ const linkCode = (t: string) => { const m = /[?&#]mit=([\w-]{4,40})/i.exec(t); return m ? m[1]! : /^[\w-]{4,40}$/.test(t.trim()) ? t.trim() : null; };
/** Jemand will zu einer allein begonnenen Mission (sim/world/quiet, sim/world/handover). `releaseRun` ruft nur der Server: Hier verschwindet der Lauf mit `settled` aus dem Stand; ein geänderter `lastRun` sähe wie eigener Fortschritt aus und widerspräche der Abrechnung.
 * wait: noch keine Ruhe · move: Die Welt steht, der Stand geht hinüber · start: Der Server hat sie, seine Welt fehlt noch · doubt: Antwort verloren, erst fragen */
interface Hand { ticket: string; stage: 'wait' | 'move' | 'start' | 'doubt'; /** Sekunden bis zum nächsten Entschluss */ left: number; ask: number; /** Der Server hat sie sicher */ known?: boolean; /** so lange steht die Welt schon */ held?: number; /** gescheiterte Versuche mit diesem Ticket */ tries?: number }
/** So lange (s) vor dem Ende eines Films probt die Welt dahinter ihr erstes Bild */ const OPENING = 1;
/** So lange wartet eine Ankunft allein höchstens auf die Klänge des ersten Kampfs, ms */ const ARRIVE_MS = 3000;
/** So lange wartet der Aufbau höchstens auf den Kartenhelfer, ehe die Karte im Hauptfaden entsteht, ms */ const CHART_MS = 3000; /** … und hinter einem Film auf die Requisiten */ const PROPS_MS = 12000; /** … und auf dessen eigene Bühne */ const STAGE_MS = 25000; /** So viele Sekunden steht der Spieler in der Zuflucht, ehe ein Helfer ihre Requisiten für den Vorrat nachholt */ const STOCK_AFTER = 20; /** … und hinter dem Ladebild auf den Vorrat an Requisiten */ const STOCK_MS = 2500; /** … und darauf, dass das Ladebild ganz aufgeblendet ist */ const COVER_MS = 1000;

/** Ablaufsteuerung: Bildschirme, Spielstand, Sitzungen. Einziger Ort, der alle Teilsysteme kennt. */
export class App implements AppApi {
  screen: ScreenId = 'loading'; session: GameSession | null = null; summary: RunSummary | null = null; paused = false;
  private ls = new Map<string, Set<(e: any) => void>>(); private saveT = 0; /** Sekunden bis zum gebündelten Speichern, 0 = keins vorgemerkt */ private saveIn = 0; private saveFailed = false; private dirty = false; private endT = 0;
  /** Nächste gemeinsame Welt, solange noch der Ergebnisbildschirm offen ist */ private nextWorld: ClientSession | null = null; private waiting = false;
  /** Ein gemeinsamer Lauf ist zu Ende, seine Abrechnung kommt vom Server. Bis dahin ruht der Spielstand, sonst widersprächen sich beide. `left`: Sekunden bis zur Aufgabe, `show`: danach das Ergebnis zeigen */ private awaiting: { left: number; show: boolean } | null = null; private receipts = new Set<string>();
  /** Eine Abrechnung oder der verbuchte Stand steht noch aus; alle paar Sekunden nachfragen. `stand`: Abrechnung, deren Stand noch fehlt; so lange nichts hochladen */ private owed: { stand: RunReceipt | null; in: number } | null = null; private asking = false; /** Konto, dessen ungesehene Abrechnungen seit dem Anmelden schon geholt wurden */ private greeted = '';
  /** Sekunden bis zum gebündelten Hochladen für die anderen, 0 = keins vorgemerkt */ private pushIn = 0; /** laufendes Hochladen dafür */ private syncing: Promise<void> | null = null;
  /** Fund, den der Server gerade anlegt */ wearing: string | null = null; /** Der Server hat diesen Stand vielleicht geändert, die Antwort fehlt: erst abgleichen, dann wieder etwas ändern. `in`: Sekunden bis zum nächsten Versuch */ private behind: { rev?: number; in: number } | null = null;
  /** bereits abgerechnete Welten */ private settled = new WeakSet<GameSession>(); /** zuletzt an Welt und Mitspieler gemeldeter Charakter */ private sentSetup = '';
  /** Laufzeit und Wegmarke (geräumte Orte, Boss, seltene Funde), die der letzte Zwischenstand enthält */ private runSaved = -1; private runMark = 0;
  system: SystemState = { lost: false, conflict: false, saveError: null, recovered: null };
  /** Code aus dem Einladungslink; er wartet, bis Konto, Leitung und Wanderer da sind, und bleibt so lange in der Adresse */ invite: string | null = linkCode(location.search);
  readonly line: Line; readonly social: Social; /** Anfangsfilm und erste Mission */ readonly prolog: Prolog | null;
  constructor(public profile: ProfileSave, private store: SaveStore, private render: RenderApi, private input: InputApi, private audio: AudioApi, readonly account: AccountApi & RoomSave = noAccount(), env: LineEnv = browserLineEnv(), /** Filmszenen; fehlt sie, beginnt jeder Wanderer am Feuer (Tests, Werkzeuge) */ film: FilmApi | null = null) {
    this.prolog = film && new Prolog(film, this.stagehand()); charts.landed = () => { if (this.lacking && this.screen !== 'loading') this.scoutIn ||= 0.1; };
    this.line = new Line({
      build: pageBuild(), setup: () => buildSetup(this.profile, this.character!), account: () => this.account.id ?? null,
      check: () => this.account.check(), changed: () => this.lineChanged(), up: (now) => this.lineUp(now), heard: (m) => this.heard(m), toast: (text, tone) => this.emit('toast', { text, tone }),
      world: (s) => this.roomWorld(s), gone: (why, text, run) => this.roomGone(why, text, run), booked: (r, here) => void this.booked(r, here), stay: () => { if (this.beyond) this.turnBack(); else this.noWay = true; }, wornLate: (uid, rev) => this.wornLate(uid, rev), aimed: (m) => this.aimed(m.region, m.spec), refused: (code, text) => { if (code === 'no_save' || code === 'no_character') { this.missed = this.told; this.told = this.knownHero = ''; this.tellIn = 30; } /* der Stand ist noch nicht oben: später noch einmal, ohne den Spieler damit zu behelligen */ else this.emit('toast', { text, tone: 'bad' }); }, outdated: () => this.inMenu && reloadOnce(() => this.flush()),
      soon: (spec) => this.roomSoon(spec), lapsed: () => this.unload(), map: (spec) => { if (this.continues(spec)) return this.session!.map; const c = charts.take(spec); return c ? settleChart(c) : undefined; }, // eine übergebene Mission behält ihre Karte, damit nichts neu gebaut wird
    }, env);
    this.social = new Social({ send: (m) => this.line.send(m), status: () => this.lineStatus, stale: () => this.line.stale, ping: () => this.line.ping, name: () => this.account.state.name ?? '', follow: (into, then, failed) => this.follow(into, then, failed), quit: () => { if (this.line.seated) this.abandonRun(); }, shows: () => this.settings.showOthers !== false, store: env.store });
    this.social.redeem = (code) => { this.invite = linkCode(code) ?? this.invite; this.useInvite(); };
    if (store.volatile) this.system.saveError = 'Dieser Browser speichert nichts. Wenn du die Seite schließt, ist dein Fortschritt weg.';
    this.recover(); this.applySettings(); render.onLost?.((v) => this.imageLost(v)); this.on('account', () => { this.syncLine(); this.greet(); });
    addEventListener('pagehide', () => this.saveNow());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.saveNow(); if (this.alone && this.screen === 'game') this.setPaused(true); return; }
      this.line.wake();
      if (this.openRun()) { this.dirty = true; this.saveT = RUN_SAVE; } // zeigt gleich, ob inzwischen ein anderes Fenster weitergespielt hat
    });
    addEventListener('online', () => this.line.wake());
    // Spielte zuletzt ein anderes Gerät mit diesem Konto, gilt wieder dieses, sobald hier jemand spielt; ein Rechner, der sichtbar blieb, meldet sonst nichts.
    for (const t of ['focus', 'pointerdown', 'keydown']) addEventListener(t, (e) => { if (this.line.status === 'resting' && (t !== 'focus' || e.target === e.currentTarget /* den Fokus auf Knöpfe setzt auch das Menü selbst, das ist niemand, der hier spielt */)) this.line.wake(); }, { passive: true, capture: true });
  }
  get character() { return this.profile.characters.find((c) => c.id === this.profile.activeCharacter) ?? null; }
  get settings() { return this.profile.settings; }
  on<K extends keyof AppEvents>(t: K, fn: (e: AppEvents[K]) => void) { let s = this.ls.get(t); if (!s) this.ls.set(t, (s = new Set())); s.add(fn); return () => { s!.delete(fn); }; }
  emit<K extends keyof AppEvents>(t: K, e: AppEvents[K]) { this.ls.get(t)?.forEach((f) => f(e)); }

  go(s: ScreenId) {
    this.prolog?.stop(); this.unload(); if (!this.loader.curtain || !this.builds(s)) return this.turn(s);
    this.load({ place: s as Exclude<ScreenId, 'film' | 'loading' | 'game' | 'result'> }, function* (this: App): LoadSteps { yield* this.staged(s); this.unveil(); this.turn(s); }.bind(this), (e) => { console.error('Laden', e); this.unveil(); this.screen = s; this.emit('screen', s); });
  }
  /** Bühnen der Menüs, deren Aufbau auf diesem Gerät spürbar dauert. Die Erschaffung baut beim ersten Mal ihre erste Figur. */ private heavy = new Set<ScreenId>(['create']); private shown = new Set<ScreenId>();
  /** Ihr Held steht schon fertig da, wenn die Seite aufgeht */ private *staged(s: ScreenId): LoadSteps { const c = s === 'create' ? newCharacter('', CLASS_IDS[0]!) : s === 'select' ? this.character : null; if (c) yield* this.render.raiseBackdrop?.({ kind: 'select', classId: c.classId, look: buildSetup(this.profile, c).look }) ?? []; }
  private builds(s: ScreenId) { return s !== 'game' && s !== 'result' && s !== this.screen && ((s === 'title' && (this.screen === 'game' || this.screen === 'result')) || this.heavy.has(s)); }
  private turn(s: ScreenId) {
    const from = performance.now(), again = this.shown.has(s); this.shown.add(s); this.screen = s;
    if (s === 'title') this.render.setBackdrop({ kind: 'title' }); else if (s === 'game') this.render.setBackdrop(null); this.scoutIn = s === 'title' ? 0.2 /* hier wartet niemand auf ruhige Bilder, und manche drücken sofort */ : 1.5; this.since = performance.now(); this.emit('screen', s);
    if (again && performance.now() - from > STILL) this.heavy.add(s); else this.heavy.delete(s); // das erste Mal sagt nichts über die nächsten
  }
  // ---- Laden
  private loader = new Loader(); /** Bildschirm, von dem aus geladen wird; `screen` heißt solange `loading` */ private before: ScreenId | null = null;
  get curtain() { return this.loader.curtain; } set curtain(c: Curtain | null) { this.loader.curtain = c; }
  private load(view: LoadView, steps: () => LoadSteps, fail: (e: unknown) => void, early = false) { this.veil(); this.loader.run(view, steps, fail, false, early); }
  private veil() { if (!this.loader.curtain) return; this.before ??= this.screen; this.screen = 'loading'; }
  private unveil() { if (this.before) { this.screen = this.before; this.before = null; } }
  /** Es kommt anders: Was gerade lädt, gilt nicht mehr. true = es lud etwas */
  private unload(): boolean { this.dropOpening(); if (!this.loader.busy) return false; this.loader.drop(); this.unveil(); return true; }
  /** Eine gemeinsame Welt ist angekündigt. Kommt zuerst noch eine Abrechnung, bleibt diese stehen; geht die eigene Mission nur um, bleibt alles, wie es ist. */
  private roomSoon(spec: MapSpec): Promise<void> | null { if (this.continues(spec)) return null; const map = chartSoon(spec); if (this.later || !this.loader.curtain) return map; this.makeWay(); this.veil(); const shown = this.loader.announce({ place: spec.regionId }); return map ? Promise.all([shown, map]).then(() => {}) : shown; }
  /** Zu Hause ankommen, wenn der Aufbau scheitert: Der Lauf davor ist verbucht, ein Platz im Raum bleibt bestehen. */
  private loadFailed(e: unknown, room: boolean) {
    console.error('Laden', e); this.unveil(); try { this.setSession(null); } catch { this.session = null; } this.turn('title');
    this.emit('toast', { text: room ? 'Die Welt ließ sich nicht aufbauen. Lade die Seite neu, dann kommst du zu den anderen zurück.' : 'Die Welt ließ sich nicht aufbauen. Dein Fortschritt ist gesichert, versuche es noch einmal.', tone: 'bad' });
  }
  // ---- Charaktere
  /** Mitten in einem Lauf steht der Charakter fest: Figur, Vorhersage und Beute gehören zu ihm. */
  private get locked() { const s = this.session; return !!this.awaiting || !!this.beyond || this.line.seated || (!!s && s.state.run.phase !== 'hub' && !this.isSettled(s)); }
  /** Neues Spiel: Jeder neue Wanderer bekommt einen eigenen Spielstand (meta/worlds.ts). */
  createCharacter(name: string, classId: ClassId) {
    const c = newCharacter(name.trim().slice(0, 16) || 'Wanderer', classId); startWorld(this.profile, c); if (!this.locked) this.play(c.id); this.touch(); this.save(); return c;
  }
  /** Wechselt den Wanderer und mit ihm Vorräte, Zuflucht und Geschichte. */
  private play(id: string) { activate(this.profile, id); this.goal = this.lastRegion = null; }
  selectCharacter(id: string) {
    if (this.locked) return this.denyChange(); if (!this.profile.characters.some((c) => c.id === id)) return; this.play(id); this.touch();
  }
  deleteCharacter(id: string) {
    const active = this.profile.activeCharacter === id; if (active && this.locked) return this.denyChange();
    removeCharacter(this.profile, id);
    if (!this.character && this.session) { this.setSession(null); this.go('title'); } this.touch(); this.save();
  }
  private denyChange() { this.emit('toast', { text: 'Während einer Expedition kannst du den Wanderer nicht wechseln.', tone: 'info' }); }
  // ---- Vorarbeit
  /** Sekunden bis zum Blick voraus nach einem Wechsel des Bildschirms, 0 = erledigt */ private scoutIn = 0;
  private specOf(regionId: RegionId, difficulty: DifficultyId, seed: number, quest: QuestSpec | null = null): MapSpec { return { regionId, seed, difficulty, buildings: { ...this.profile.hub.buildings }, ...(quest ? { quest } : this.wanted[regionId] === EARLY && earlyOpen(this.profile, regionId) ? { early: true as const } : {}), ...(regionId === 'hub' ? homeOf(this.profile) : doorFor([Object.keys(this.profile.story.flags)], regionId, seed, !!quest)) }; }
  /** Auftrag, mit dem es dorthin ginge: der am Portal gewählte, sonst der erste angebotene */ private questOf(r: RegionId, d: DifficultyId, id?: string) { return questFor(this.profile, r, d, id ?? this.wanted[r]); } /** was dem Raum als Auftrag genannt wird */ private choiceOf(r: RegionId, d: DifficultyId) { return this.daily(r) ? DAILY : this.wanted[r] === FREE ? FREE : this.questOf(r, d)?.id ?? (this.wanted[r] === EARLY && earlyOpen(this.profile, r) ? EARLY : undefined); } private wanted: Partial<Record<RegionId, string | undefined>> = {};
  /** Am Portal steht die Wahl auf „Kette des Tages“ */ private daily(r: RegionId) { return r === 'skychain' && this.wanted[r] === DAILY; }
  /** Offene Gebiete, das zuletzt erschlossene zuerst */
  private get open() { return EXPEDITION_REGIONS.filter((r) => this.profile.story.unlockedRegions.includes(r)).reverse(); }
  /** Dieselben, wohin es am ehesten geht zuerst: das am Portal gewählte, das neueste, das zuletzt besuchte */
  private get likely() { const l = this.open, was = this.lastRegion; return [...new Set([...(this.goal ? [this.goal] : []), ...l.slice(0, 1), ...(was && l.includes(was) ? [was] : []), ...l])]; }
  /** Lässt die Karten rechnen, die als Nächstes gebraucht werden.  */
  private scout() {
    if (this.screen === 'film' && this.prolog?.going) return; /* Hinter dem Film entsteht die nächste Welt schon und bestellt selbst (`furnished`). Was sie übernommen hat, baute der Helfer hier sonst ein zweites Mal, mitten im Film. */
    outlines.fetch(); folk.fetch(); const s = this.session, hub = this.specOf('hub', 'wanderer', HUB_SEED); if (this.screen !== 'game' || !s) { const first = this.prolog?.first; charts.plan(first ? [first, hub] : [hub], this.character && !this.loader.busy /* dann gehört die Leitung dem Ort, der gerade entsteht; am Feuer kommen sie sofort nach */ ? this.open.map((r) => this.nextOf(r)) : [] /* Am Feuer entstehen ihre Karten ohnehin alle; so liegen die Teile des Kartenbaus auch bei schnellem Aufbruch schon bereit */); if (this.loader.busy && !first) return; /* Die Zuflucht entsteht schon: Fertiges bleibt für sie liegen, neu begonnen würde es nur abgebrochen */ return this.furnish(first ? ['woods'] : this.hubSeen ? [] : ['hub'], first); }
    const on = s.state.run.phase === 'victory' && s.state.run.onward; if (on) { const spec = s instanceof LocalSession ? this.onwardSpec(s, on) : this.way?.regionId === on ? this.way : null; if (!spec) return; charts.plan([spec]); return this.furnish([on], spec, true); } // noch steht „Sieg“ im Bild
    if (s.state.run.phase !== 'hub') return; const goals = [this.way?.regionId, this.goal, this.open[0], this.lastRegion && this.open.includes(this.lastRegion) ? this.lastRegion : null].filter((r, i, l): r is RegionId => !!r && l.indexOf(r) === i).slice(0, 2);
    moments.fetch(); laterEvents.fetch(); charts.plan([...new Set([...goals, ...this.open])].map((r) => this.nextOf(r))); this.furnish(goals); if (goals.every((r) => this.props.has(r))) this.stockHub(hub);
  }
  /** Wer vom Titel sofort ans Feuer eilt, lässt dem Helfer keine Zeit, ihre Requisiten in den Vorrat zu legen, und zwar bei jedem Besuch. Ist hier alles andere getan, holt er es einmal nach, aber nicht in den ersten Sekunden: Da baut die Seite selbst noch Figuren, und jeder Helfer kostet Bilder. */
  private stockHub(spec: MapSpec) { const map = charts.packOf(spec); if (this.stocked || larder.shut || !map || this.props.off || this.props.busy || this.props.storing || !this.untouched) return; if (this.props.knows(areaOf(spec, this.finish))) { this.stocked = true; return; }
    const early = STOCK_AFTER - (performance.now() - this.since) / 1000; if (early > 0) { this.scoutIn ||= early; return; } this.stocked = true; this.props.build({ spec, map, q: this.finish, files: true, keep: true }, () => this.props.drop('hub'));
  }
  /** Seit wann (ms) dieser Bildschirm steht */ private since = 0; private stocked = false; /** Gelten die Modelldateien des Spiels? */ private get untouched() { return !swaps.size && !lending(); }
  /** Karte, mit der es dorthin ginge */ private nextOf(r: RegionId): MapSpec { if (this.way?.regionId === r) return this.way; return r === 'hub' ? this.specOf(r, 'wanderer', HUB_SEED) : this.specOf(r, 'wanderer', charts.seed(r), this.questOf(r, 'wanderer')); }
  /** Karte, die der Server schon genannt hat: Gang, Dazukommen. Sie gilt bis zur nächsten Welt oder Wahl. */ private way: MapSpec | null = null;
  /** am Portal gewähltes Gebiet */ private goal: RegionId | null = null;
  /** Ziel steht fest: Dieses Gebiet kommt bei Karte, Requisiten und Figuren zuerst. Kurz gewartet wird, falls jemand die Karte durchblättert. */
  private head(region: RegionId) { this.audio.prepare?.(region); const s = this.session; if (region === 'hub' || s?.state.run.phase !== 'hub') return; this.goal = region; s.reach = [...new Set([region, ...(s.reach ?? [])])]; this.scoutIn = 0.3; }
  /** Der Server nennt ein Ziel, mit `spec` die genaue Karte: durch den Gang oder in eine laufende Mission */
  private aimed(region: RegionId, spec?: MapSpec) {
    if (spec) { this.way = spec; this.render.expect?.(region); } this.head(region); if (spec) this.scoutIn = 0.02;
  }
  /** Danach die Requisiten: höchstens zwei Gebiete (das gewählte, das neueste, das zuletzt besuchte), sie belegen je rund 30 MB */
  private props = new PropsAhead(); private hubSeen = false; private lastRegion: RegionId | null = null;
  /** Den Requisiten fehlt noch ihre Karte */ private lacking = false;
  /** Güte, in der die Requisiten entstehen */ private get finish() { const { tier, detail } = this.render.perf; return { tier, shadows: tier !== 'low', detail: detail ?? 0.55 }; }
  private furnish(regions: RegionId[], /** Karte des ersten Gebiets, falls es keine gewöhnliche ist */ own?: MapSpec | null, /** Gleich wird geladen: aus dem Vorrat nehmen, aber nichts Neues hineinlegen, das kostete gerade jetzt Speicher */ light = false) {
    this.props.focus(regions); const left = regions.filter((r) => !this.props.has(r)); if (!left.length || this.props.off) return; const r = left[0]!;
    if (this.props.busy || (this.props.storing && !own && r !== this.goal) /* zwei Helfer zugleich nur, wenn das Ziel schon feststeht */) return; const spec = own ?? this.nextOf(r), map = charts.packOf(spec); this.lacking = !map; if (!map) { if (!charts.off) this.props.wake(areaOf(spec, this.finish)); return; } // Die Karte entsteht noch: Sobald sie da ist, meldet sich `charts.landed`
    const plain = this.untouched; this.props.build({ spec, map, q: this.finish, files: plain, keep: plain && (!light || this.props.knows(areaOf(spec, this.finish))) }, () => { this.scoutIn ||= 0.1; });
  }
  // ---- Sitzungen
  private setSession(s: null) { this.bound = this.way = null; this.closing = this.tale = null; this.talking = false; if (this.prolog?.filming) this.prolog.stop(); this.unload(); this.session?.dispose(); this.session = s; this.render.setLevel(s); this.emit('session', s); }
  /** Baut die Welt auf und wechselt erst dann hinein: Bis dahin gilt für alle anderen Teile die bisherige. */
  private *build(make: () => GameSession, spec?: MapSpec): LoadSteps { if (spec) yield* meanwhile(this.equipped(spec), this.expecting(spec.regionId)); const s = make(), sent = this.sentSetup; yield; yield* this.raise(s); this.enter(s, sent); }
  /** Karte holen. Kennt der Vorrat des Requisitenhelfers das Gebiet, liefert er es gleich dazu; sonst baut die Umgebung selbst, was noch fehlt. */
  private *equipped(spec: MapSpec): LoadSteps {
    const r = spec.regionId, area = this.props.off || this.props.has(r) || (r === 'hub' && this.hubSeen) ? '' : areaOf(spec, this.finish), stored = !!area && this.props.knows(area); if (stored) { this.props.focus([r]); this.props.wake(area); } yield* this.charted(spec);
    if (stored) this.furnish([r], spec);
  }
  /** Während die Karte entsteht: erst die Spielwelt, von der alles abhängt, dann Dateien, die dieser Ort sicher braucht. Alle zugleich nähmen dem Kartenhelfer die Leitung weg. */
  private *expecting(r: RegionId): LoadSteps { folk.fetch(); this.render.expect?.(r); if (this.render.prepare) yield* this.render.prepare(); }
  /** Fehlt die Karte noch, rechnet sie der Helfer zu Ende, statt dass der Hauptfaden dafür stillsteht. */
  private *charted(spec: MapSpec): LoadSteps { charts.want(spec); yield* waitFor(() => charts.has(spec) || charts.off, CHART_MS); yield* waitFor(() => chartReady(spec), MAKER_MS); }
  /** Solange ein Film läuft, eilt nichts: Erst steht seine eigene Bühne (beide teilen sich Probefiguren und Hauptfaden), dann baut der Helfer die Requisiten fertig. */
  private *furnished(spec: MapSpec): LoadSteps {
    const r = spec.regionId; this.furnish([r], spec); yield* waitFor(() => theDeck.now?.stage !== 'building' || !this.prolog?.filming, STAGE_MS);
    yield* waitFor(() => this.props.has(r) || !this.props.busy || !this.prolog?.filming, PROPS_MS);
  }
  /** Bild der neuen Welt aufbauen, noch ohne hineinzugehen */
  private *raise(s: GameSession): LoadSteps {
    if (this.render.prepare) yield* this.render.prepare(); const r = s.map.regionId; const world = theWorld.now; if (world && this.props.rich(r)) world.delivery.now = () => this.props.delivering(r, STOCK_MS); else { if (world) world.delivery.now = null; yield* this.props.settling(r); } if (r === 'hub') this.hubSeen = true; else { this.lastRegion = r; this.goal = null; }
    if (!this.loader.covered) yield* waitFor(() => this.loader.covered, COVER_MS); // ab hier verschwindet die bisherige Welt
    if (this.loader.covered) this.audio.surround?.(s.map);
    if (this.loader.curtain && s instanceof LocalSession) try { yield* s.foresee(); } catch (e) { console.error('Vorschau der Zuflucht', e); } // ohne sie entsteht alles im ersten Bild
    if (s.state.run.phase === 'hub') s.reach = this.likely; else charts.stop(); if (this.render.raiseLevel) yield* this.render.raiseLevel(s.map, s); else this.render.setLevel(s.map);
    if (this.draft) try { yield* this.draft(s.map); } catch (e) { console.error('Karte vorzeichnen', e); } // dann zeichnet die Anzeige selbst
    if (this.loader.curtain && s instanceof LocalSession) try { yield* s.rehearse(); } catch (e) { console.error('Probe der Welt', e); } // ohne sie ruckelt nur das erste Bild
  }
  /** Die Welt hinter dem Film steht. In dessen letzten Augenblicken tut die Zuflucht ihren ersten Schritt: Übungspuppen, Bewohner und Dinge entstehen nacheinander statt alle im ersten Bild nach dem Schnitt. */ private standby: LoadSteps | null = null;
  private *opening(s: LocalSession): LoadSteps { if (s.state.run.phase === 'hub') { s.update(TICK * 1.01, emptyInput()); yield; } yield* this.render.rehearse?.(s) ?? []; }
  private dropOpening() { const g = this.standby; this.standby = null; g?.return(); }
  /** je Bild ein Schritt davon, sobald das Ende des Films naht */
  private openSoon() { const g = this.standby, k = theDeck.now; if (!g || !k?.rolling || k.script.handover - k.clock.t > OPENING) return; try { if (g.next().done) this.standby = null; } catch (e) { console.error('Probe vor dem Schnitt', e); this.standby = null; } }
  /** `ready`: Alles Nötige lud schon hinter einem Film, die Ankunft wartet auf nichts mehr. */
  private enter(s: GameSession, sent: string, ready = false) {
    const r = s.map.regionId; this.dropOpening(); this.session?.dispose(); this.session = s; this.bound = this.way = null; this.unveil(); this.summary = null; this.endT = 0; this.emit('session', s); if (s.role === 'client') (s as ClientSession).enter();
    if (sent !== this.sentSetup) { this.sentSetup = ''; this.syncSetup(); } // der Wanderer änderte sich während des Aufbaus
    this.setPaused(false); this.arriving = s instanceof LocalSession && r !== 'hub' && !ready ? performance.now() + ARRIVE_MS : 0; this.turn('game');
    if (this.loader.curtain && s instanceof ClientSession && this.line.world !== s && !this.isSettled(s) && !this.awaiting) { this.setSession(null); this.go('title'); } // die Mission endete währenddessen
    else if (this.alone && document.hidden) this.setPaused(true);
  }
  /** Allein losspielen: beim ersten Mal in die erste Mission, sonst ans Feuer. */
  setOut() { if (this.loader.busy) return; if (this.line.seated || !this.prolog?.begin()) this.enterHub(); }
  /** Was der Anfang (prolog.ts) von der Ablaufsteuerung braucht */
  private stagehand(): PrologHost {
    const app = this; return {
      get profile() { return app.profile; }, get character() { return app.character; }, get session() { return app.session; }, get screen() { return app.before ?? app.screen; }, get roomed() { return app.line.seated; },
      spec: (seed) => ({ ...app.specOf('woods', 'wanderer', seed), scene: 'prolog' }), hubSpec: () => app.specOf('hub', 'wanderer', HUB_SEED), home: () => new LocalSession(app.specOf('hub', 'wanderer', HUB_SEED), buildSetup(app.profile, app.character!), app.settings.companion),
      clear: () => !app.loader.busy && app.leaveWorld(), turn: (s) => app.turn(s), failed: (e) => app.loadFailed(e, app.line.seated), changed: () => { app.touch(); app.save(); }, offer: () => { if (!app.ls.get('prologOffer')?.size) return false; app.emit('prologOffer', undefined); return true; }, filmed: (id) => app.filmed(id), enterHub: () => app.enterHub(), prepareSounds: () => app.audio.prepare?.('woods'),
      stage: (view, make, quiet, spec) => new Promise((ok, no) => {
        app.dropNext(); app.waiting = false; const steps = function* (this: App): LoadSteps { if (spec) yield* this.charted(spec); if (quiet) yield* this.furnished(spec ?? this.specOf('hub', 'wanderer', HUB_SEED)); const s = make(), sent = this.sentSetup; yield; yield* this.raise(s); this.standby = quiet && s instanceof LocalSession ? this.opening(s) : null; ok(() => this.enter(s, sent, quiet)); }.bind(app); if (quiet) app.loader.run(view, steps, no, true); else app.load(view, steps, no);
      }),
    };
  }
  /** Was gemeinsam gespielt wird, geht vor: Film und erste Mission räumen sofort das Bild, der Rastpunkt bleibt. */
  private makeWay() {
    const p = this.prolog; if (!p) return; const going = p.going; p.stop(); if (going) this.unload(); if (isProlog(this.session)) { this.settle(this.session!); this.setPaused(false); this.setSession(null); }
    if (this.screen === 'film' || (this.screen === 'game' && !this.session)) this.turn(this.session ? 'game' : 'title');
  }
  /** In die eigene Zuflucht. Aus einer gemeinsamen Mission heraus ist das ein Abschied von ihr. */
  enterHub() { if (this.loader.busy) return; if (this.line.seated && this.session instanceof ClientSession) return this.abandonRun(); this.prolog?.passed(); this.begin('hub', 'wanderer'); }
  /** Am Portal gewählt, noch nicht aufgebrochen: Der erste Kampf dieses Gebiets lädt schon. */
  aim(region: RegionId, quest?: string) { this.way = null; this.wanted[region] = quest; this.head(region); if (region !== 'hub' && this.session?.state.run.phase === 'hub') { const f = this.departDue(this.nextOf(region), null); if (f && !this.prolog!.filming) this.prolog!.ahead(f.id, f.cast); } }
  startExpedition(region: RegionId, difficulty: DifficultyId, quest?: string) {
    this.wanted[region] = quest; const r = this.depart(region, difficulty); if (r.ok) this.audio.prepare?.(region); return r;
  }
  private depart(region: RegionId, difficulty: DifficultyId): { ok: boolean; message?: string } {
    if (this.loader.busy) return { ok: false, message: 'Das Spiel lädt gerade noch. Einen Moment bitte.' };
    if (this.departing) return { ok: false, message: 'Deine Gruppe wird gerade gefragt. Einen Moment bitte.' };
    if (region !== 'hub' && this.bagFull) return { ok: false, message: this.bagFull };
    if (region !== 'hub' && !canEnter(this.profile, region, difficulty)) return { ok: false, message: 'Dieses Gebiet ist noch versiegelt.' };
    if (region !== 'hub' && this.session?.state.run.phase === 'hub' && this.line.online && !this.line.draining && this.social.mates.some((m) => m.online && !m.inRun)) this.askParty(region, difficulty); else this.begin(region, difficulty); return { ok: true };
  }
  /** Warum niemand so aufbrechen darf, leer = darf */ private get bagFull() { const n = this.character?.inventory.length ?? 0; return n >= BAG_FULL ? `Dein Gepäck ist randvoll: ${n} Gegenstände. Zerlege oder verkaufe zuerst etwas.` : ''; }
  /** Aufbruch, zu dem die Gruppe gerade gefragt wird; die Zuflucht läuft solange weiter */ departing: { readonly region: RegionId; readonly difficulty: DifficultyId; /** Serverzeit (ms) */ readonly until: number; /** Der Server weiß davon */ sent?: boolean; /** nicht mehr warten, sobald er gefragt hat */ hurry?: boolean } | null = null; private departIn = 0;
  private askParty(region: RegionId, difficulty: DifficultyId) {
    const quest = this.choiceOf(region, difficulty), q: NonNullable<App['departing']> = (this.departing = { region, difficulty, until: this.social.now() + SOCIAL.embarkTtl * 1000 }); this.departIn = SOCIAL.embarkTtl + 6; this.social.callCrew(region, difficulty, quest);
    void this.synced().then(() => this.upload()).then((r) => {
      if (this.departing !== q) return; if ('error' in r || !this.line.send({ t: 'embark', region, difficulty, ...(quest ? { quest } : {}) })) return this.departAlone(); q.sent = true; if (q.hurry) this.departNow();
    });
  }
  /** Der Aufbruch fällt aus; gefragt wird niemand mehr. */
  cancelDeparture() { this.calledOff(true); }
  /** Nicht länger warten: mit denen, die zugesagt haben, sonst allein */
  departNow() { const q = this.departing; if (!q) return; if (!q.sent) { q.hurry = true; return; } if (!this.line.send({ t: 'embark.now' })) this.departAlone(); }
  /** Niemand kommt mit, oder der Server antwortet nicht: allein los, wie immer. */
  private departAlone() { const q = this.departing; if (q && this.loader.busy) { this.departIn = 0.3; return; } /* die Zuflucht wird gerade umgebaut */ this.calledOff(); const s = this.session; if (q && s instanceof LocalSession && s.state.run.phase === 'hub' && this.screen === 'game' && !this.loader.busy) this.begin(q.region, q.difficulty); }
  /** `tell`: Der Spieler selbst will nicht mehr. Sonst holte ihn die Zusage der anderen später noch ab. */
  private calledOff(tell = false) { const q = this.departing; if (!q) return; this.departing = null; if (tell && q.sent) this.line.send({ t: 'embark.cancel' }); this.social.dropCrew(); this.social.changed(); }
  /** Ankunft allein: So lange (Zeitpunkt in ms) hält die Welt höchstens still, bis der erste Kampf zu hören ist. Der Name des Gebiets steht derweil im Bild. */ private arriving = 0;
  private arrives(s: GameSession): boolean {
    if (!this.arriving) return false; if (this.alone && !document.hidden && performance.now() < this.arriving && this.audio.settling?.(s)) return true; this.arriving = 0; return false;
  }
  /** Kein zweiter Mensch in dieser Welt: Sie darf anhalten. */ get alone() { return this.session instanceof LocalSession; }
  /** Vor jeder neuen Welt allein: gemeinsame und bisherige Welt abschließen. `home`: Es geht nur ans Feuer. false = gerade nicht möglich */
  private leaveWorld(home = false): boolean {
    if (this.awaiting) { this.emit('toast', { text: 'Deine Funde werden noch verbucht. Einen Moment bitte.', tone: 'info' }); return false; }
    if (this.line.seated) this.line.leave(); // eine Welt, die noch gar nicht stand
    if (!home) { this.calledOff(true); this.owed = this.behind = null; } // Wer jetzt allein weiterspielt, dessen Stand darf nicht mehr still ersetzt werden. Das Konto fragt dann nach.
    if (this.session) this.settle(this.session); return true; // vor dem Setup: Aufstieg und Beute gelten schon in der neuen Welt
  }
  /** `moved` stellt die Figuren um, bevor die Welt zu sehen ist. */
  private begin(regionId: RegionId, difficulty: DifficultyId, why?: LoadView['why'], moved?: (s: LocalSession) => void) {
    const c = this.character; if (!c) return this.go('create'); if (!this.leaveWorld(regionId === 'hub')) return;
    const day = this.daily(regionId) ? dayOf(Date.now()) : null, spec: MapSpec = day ? { ...this.specOf(regionId, 'wanderer', daySeed(day)), climb: { day } } : this.specOf(regionId, difficulty, regionId === 'hub' ? HUB_SEED : charts.seed(regionId), regionId === 'hub' ? null : this.questOf(regionId, difficulty));
    this.enterWorld({ place: regionId, why }, () => { const s = new LocalSession(spec, buildSetup(this.profile, c), this.settings.companion); moved?.(s); return s; }, null, spec);
  }
  /** Film, der auf das laufende Gespräch folgt */ private tale: FilmDue | null = null; /** Ein Gespräch ist offen */ private talking = false;
  /** Film, der vor der Heimkehr noch aussteht: Das Kapitel ist mit diesem Lauf zu Ende. */ private closing: FilmDue | null = null;
  /** Baut ihn schon hinter dem Ergebnis vor. Wer beim Boss nur mitgereist ist, sieht ihn erst nach seinem eigenen Bosskampf. */
  private announceFilm(s: GameSession) { this.closing = this.prolog && resultFilm(this.profile, s, this.seen); if (this.closing) this.prolog!.ahead(this.closing.id, this.closing.cast); }
  /** Gemeinsame Welt, die hinter dem Film zum Aufbruch entsteht */ private bound: ClientSession | null = null;
  // ---- Merker der einmaligen Filme
  /** Gesehen, aber noch nicht im Spielstand: Während einer gemeinsamen Mission führt ihn der Server. */ private watched = new Map<string, Set<LateFilmId>>();
  /** Eigener Film aus dem Editor, der vor diesem Gebiet läuft; setzt das Inhaltspaket (pack/motion/cues) */ ownDepart: ((region: RegionId, seen: (id: string) => boolean) => FilmId | null) | null = null;
  private readonly seen = (id: LateFilmId) => !!this.watched.get(this.profile.activeCharacter ?? '')?.has(id);
  private filmed(id: FilmId) { if (!isLate(id) && !id.startsWith('x_')) return; const who = this.profile.activeCharacter ?? '', l = this.watched.get(who) ?? new Set(); this.watched.set(who, l.add(id as LateFilmId)); this.noteFilms(); }
  /** Trägt sie ein, sobald der Spielstand wieder diesem Gerät gehört. */
  private noteFilms() {
    const who = this.profile.activeCharacter ?? '', l = this.watched.get(who); if (!l || this.line.seated || this.awaiting || this.owed || this.behind || this.wearing) return;
    this.watched.delete(who); for (const id of l) this.profile.story.flags[filmFlag(id)] = 1; this.touch(); this.save();
  }
  /** Film zum Aufbruch: allein mit der Gruppe aus der Zuflucht, gemeinsam mit allen, die der Server ansagt */
  private departDue(spec: MapSpec, s: GameSession | null): FilmDue | null {
    const own = () => (s instanceof ClientSession ? this.ownDepart?.(spec.regionId, (x) => this.seen(x as LateFilmId)) ?? null : null) /* allein läuft er nach der Ankunft (cues) */, id = this.prolog && (departFilm(this.profile, spec, this.seen) ?? own()), crew = id && (s instanceof ClientSession ? s.crew && castOfCrew(s.crew) : this.session && partyOf(this.session)); return id && crew ? { id, cast: crew } : null;
  }
  private enterWorld(view: LoadView, make: () => GameSession, room: ClientSession | null = null, spec?: MapSpec) {
    const home = view.place === 'hub' && !view.why, kater = home && !this.closing && this.prolog ? homeFilm(this.profile, this.session, this.seen) : null, cast = kater && partyOf(this.session!), due = home ? this.closing ?? (kater && cast ? { id: kater, cast } : null) : room ? this.departDue(room.state.spec, room) : spec ? this.departDue(spec, null) : null; this.closing = this.tale = null; this.talking = false; if (this.prolog?.filming) this.prolog.stop(); // ein Aufbruch der Gruppe geht vor, auch wenn hier noch der Film läuft
    if (due) { if (room) { this.unload(); /* sein Ladebild ist schon angesagt */ this.bound = room; } return void this.prolog!.closing(due, view, spec ?? null, make); }
    this.dropNext(); this.waiting = false; this.load(view, () => this.build(make, spec), (e) => this.loadFailed(e, !!room), true);
  }
  private enterRoom(s: ClientSession) { this.dropHand(); this.beyond = null; if (this.session && this.session !== s) this.settle(this.session); if (this.nextWorld === s) this.nextWorld = null; this.enterWorld({ place: s.map.regionId }, () => s, s); }
  private dropNext() { this.nextWorld?.dispose(); this.nextWorld = null; }
  returnToHub() { if (this.loader.busy) return; if (this.nextWorld) return this.enterRoom(this.nextWorld); this.enterHub(); }
  /** Allein entscheidet die Welt. Aus einer gemeinsamen Mission geht nur dieser Spieler; die anderen und die Gruppe bleiben. */
  abandonRun() { if (this.prolog?.active) return this.prolog.skip(); this.setPaused(false); if (!this.line.seated) return this.command({ cmd: 'abandon' }); this.leaveRoom(true); }
  /** Ein laufender Lauf zählt beim Verlassen als Abbruch, ein beendeter wird voll abgerechnet. */
  quitToTitle() { this.prolog?.stop(); this.calledOff(true); this.beyond = null; if (this.session) this.settle(this.session); this.save(); this.leaveRoom(false); this.setSession(null); this.go('title'); }

  // ---- Leitung
  private get lineStatus(): SocialStatus { const l = this.line.status; if (l === 'online' || l === 'connecting') return l; return l === 'off' ? (this.account.state.status === 'checking' || this.account.state.status === 'active' ? 'connecting' : 'guest') : 'offline'; }
  /** Die Leitung gehört zum angemeldeten Konto: Sie steht, solange es gilt, auf jedem Bildschirm. */
  private syncLine() {
    const a = this.account.state, who = a.status === 'active' && a.name ? this.account.id ?? a.name : ''; if (who === this.lineOf && this.line.running === !!who) return;
    if (who !== this.lineOf) { this.line.stop(); this.social.forget(); this.lineOf = who; } if (who) this.line.start(); else this.social.changed();
  }
  /** Konto, dem die Leitung gilt */ private lineOf = ''; private wasUp = false;
  private lineChanged() {
    const { status, seated } = this.line; if (this.wasUp && status !== 'online' && status !== 'connecting') { this.wasUp = false; this.social.lost(); if (this.departing) { this.emit('toast', { text: 'Keine Verbindung zu den anderen. Du brichst allein auf.', tone: 'info' }); this.departAlone(); } } if (!seated && !this.audience) this.pushIn = 0; this.account.setRoom(seated || !!this.social.party); this.social.changed();
  }
  private lineUp(now?: number) { this.wasUp = true; this.told = this.knownHero = ''; this.tellIn = 0; this.asked = ''; this.social.greeted(now); if (this.hand?.stage === 'wait') this.dropHand(); /* wer dazu will, fragt neu */ this.useInvite(); }
  /** Wie rasch (s) andere eine Änderung am eigenen Wanderer erfahren sollen; 0 = niemand da */
  private get audience() { return this.line.seated || this.social.party ? 1 : this.social.instance ? 3 : 0; }
  private heard(m: SocialServerMsg) {
    const fresh = m.t === 'hub' && m.instance !== this.social.guests.instance; this.social.hear(m); if (fresh) this.makeRoom();
    switch (m.t) {
      case 'party': this.account.setRoom(this.line.seated || !!m.party); return;
      case 'hub': this.tint = m.tint ?? 0; this.step.reset(); return;
      case 'embark': return this.head(m.region);
      case 'embark.gone': if (m.off) this.calledOff(); else if (m.alone || this.departing) this.departAlone(); return;
      case 'embark.muster': return this.mustered(m.muster);
      case 'sorry': if (m.re === 'embark' && this.departing) { if (m.code === 'busy' || m.code === 'too_fast') this.calledOff(); else this.departAlone(); } return;
      case 'handover': return this.offered(m.ticket);
      case 'handover.cancel': if (this.nextTicket === m.ticket) this.nextTicket = ''; if (this.hand?.ticket === m.ticket && this.hand.stage === 'wait') this.hand = null; return;
    }
  }
  /** Der Stand des eigenen Aufbruchs beim Server */
  private mustered(m: Muster | null) {
    const q = this.departing; if (m?.phase === 'load') { this.departIn = Math.max(this.departIn, 40); return; } // die Karte entsteht, jetzt hilft kein Alleingang mehr
    if (!m) this.promised = 0; // abgesagt oder vorbei
    if (!m && q?.sent) { this.calledOff(); this.emit('toast', { text: 'Die Verbindung war kurz weg, der Aufbruch fällt aus. Versuche es noch einmal.', tone: 'info' }); }
  }
  // ---- Wo ich bin
  /** zuletzt gemeldeter Aufenthalt; leer = neu melden */ private told = ''; /** Wanderer, dessen Stand oben und dessen Aufenthalt gemeldet ist */ private knownHero = ''; private telling = false; private tellIn = 0; /** was zuletzt nicht ankam: nur das wartet */ private missed = ''; private step = new Whereabout(); /** eigener Farbsatz in dieser Zuflucht-Instanz */ private tint: 0 | 1 | 2 | 3 = 0;
  /** null = gerade nichts zu melden: In der gemeinsamen Mission weiß es der Server, beim Laden steht es noch nicht fest. */
  private whereabouts(): Extract<SocialClientMsg, { t: 'presence' }> | null {
    if (this.line.seated || this.awaiting || this.beyond || this.loader.busy) return null; const c = this.character, s = this.session, r = s?.state.run, who = { t: 'presence' as const, characterId: c?.id ?? '', companion: this.settings.companion };
    if (!c || !r || !(s instanceof LocalSession) || isProlog(s) || this.screen !== 'game' || (r.phase !== 'hub' && r.phase !== 'active')) return { ...who, where: 'menu' }; return r.phase === 'hub' ? { ...who, where: 'hub' } : { ...who, where: 'run', region: r.regionId, difficulty: r.difficulty, ...(r.quest ? { quest: r.quest.id } : s.state.spec.early ? { quest: EARLY } : {}) };
  }
  private tell(dt: number) {
    this.tellIn = Math.max(0, this.tellIn - dt); if (!this.line.online || this.telling) return; const p = this.whereabouts(); if (!p) { if (this.line.seated) this.told = ''; return; } const key = JSON.stringify(p); if (key === this.told || (this.tellIn > 0 && key === this.missed)) return;
    // Der Server zeigt anderen nur, was er aus dem gespeicherten Stand kennt: Der muss vorher dort sein.
    const say = (rev?: number) => { if (JSON.stringify(this.whereabouts()) === key && this.line.send(rev === undefined ? p : { ...p, rev })) { this.told = key; this.step.reset(); } }, failed = () => { if (p.where === 'menu') say(); this.missed = key; this.tellIn = 5; }; // auf dem Titelbild genügt es, dass er davon weiß
    this.telling = true; void this.upload().then((r) => { if ('error' in r) return failed(); say(r.rev); if (this.told === key) this.knownHero = p.characterId; }, failed).finally(() => { this.telling = false; });
  }
  /** Gerade angekommen und noch keinen Schritt gegangen: nicht in jemandem stehen, der auch eben kam */
  private makeRoom() {
    const s = this.session, me = s instanceof LocalSession ? s.world.actor(s.localId) : undefined; if (!me || !(s instanceof LocalSession) || s.state.run.phase !== 'hub') return; const w = s.world, at = w.map.spawn; if (Math.hypot(me.x - at.x, me.z - at.z) > 0.1) return;
    const p = arrival(at, [...this.social.guests.actors, ...w.state.actors.filter((a) => a !== me && !a.dead)], (x, z, r) => (isFree(w, x, z, r) ? { x, z } : w.freeSpot(x, z, r))); me.x = me.px = p.x; me.z = me.pz = p.z;
  }
  /** Andere in der eigenen Zuflucht: Sie laufen auch weiter, wenn die eigene Welt hinter einem Fenster ruht. */
  private company(dt: number) {
    const s = this.session, g = this.social.guests, me = s instanceof LocalSession ? s.world.actor(s.localId) : undefined; if (me) me.tint = this.social.me?.tint ?? this.tint;
    if (!me || !(s instanceof LocalSession) || s.state.run.phase !== 'hub' || this.screen !== 'game') { if (g.instance && !this.loader.busy) { g.leave(); this.social.changed(); } return; }
    const w = s.world; g.free = (x, z, r) => { const p = resolveAt(w.map, w.state.gates, x, z, r); if (!p.hit) return { x, z }; const q = { x: p.x, z: p.z }; return isFree(w, q.x, q.z, r) ? q : w.freeSpot(x, z, r); };
    if (g.update(dt, me)) this.social.changed(); s.visitors = this.settings.showOthers === false ? undefined : g.actors; if (g.instance) this.step.step(dt, me, (m) => this.line.send(m));
  }
  /** Zusage zu einer Einladung oder einem Aufbruch: Die eigene Mission endet wie beim Abbrechen, Funde bleiben. Gewartet wird in der Zuflucht. */
  private follow(into: 'party' | 'run', then: () => void, failed?: () => void): boolean {
    if (!this.character) { this.go('create'); return false; } if (into === 'party') { then(); return true; } const full = this.bagFull; if (full) { this.emit('toast', { text: full, tone: 'bad' }); return false; } this.calledOff(true); this.promised = performance.now() + (SOCIAL.embarkTtl + 6) * 1000; this.makeWay();
    if (this.line.seated) this.leaveRoom(false); const s = this.session, home = s instanceof LocalSession && s.state.run.phase === 'hub' && this.screen === 'game'; this.waiting = true;
    void (this.awaiting ? this.upload() : Promise.resolve()).then(() => { if (!home && !this.loader.busy && !this.line.seated) this.begin('hub', 'wanderer'); this.waiting = true; return this.upload(); }).then((r) => { if ('error' in r) { this.emit('toast', { text: r.error, tone: 'bad' }); this.promised = 0; failed?.(); } else { this.introduce(); then(); } }); return true;
  }
  /** Stellt dem Server den gewählten Wanderer vor, dessen Stand eben hochgeladen wurde; er bearbeitet beides der Reihe nach. */
  private introduce() { const c = this.character; if (!c || this.line.seated || this.knownHero === c.id) return; if (this.line.send(this.whereabouts() ?? { t: 'presence', where: 'menu', characterId: c.id, companion: this.settings.companion })) this.knownHero = c.id; }
  /** Der Einladungslink aus der Adresse gilt, sobald der Server genau diesen Wanderer kennt: Mit einem frischen Konto käme man sonst in die Gruppe, aber nicht in deren laufende Mission. */
  private useInvite() { if (!this.invite || !this.character || !this.line.online || (this.knownHero !== this.character.id && !this.line.seated)) return; if (this.line.send({ t: 'invite.use', code: this.invite })) { this.invite = null; history.replaceState(null, '', location.pathname); } }
  /** Links der früheren Räume führen nirgends mehr hin. */
  private oldLink = /[?&]koop=/i.test(location.search);

  // ---- Jemand kommt in die eigene Mission
  private hand: Hand | null = null; /** Läufe, die vielleicht schon dem Server gehören, mit ihrem Ticket */ private handed = new WeakMap<GameSession, string>(); /** … und die Kennung, unter der er sie führt */ private takenAs = new WeakMap<GameSession, string>(); /** Dieselbe Mission vom Server, noch ohne vollständigen Stand */ private incoming: ClientSession | null = null; private incomingT = 0; private handRest = 0; /** Neues Ticket, das schon kam, während das alte noch unterwegs war */ private nextTicket = ''; /** Läufe, die je hinübergingen: Taucht ihre Welt doch noch auf, gilt sie */ private tried = new WeakSet<GameSession>(); /** Eine Übergabe ist unterwegs; bis dahin sagt keine Auskunft etwas */ private handing = false; private askIn = 0;
  /** Gehört diese Welt des Servers zur eigenen Mission, die er gerade übernimmt? */
  private continues(spec: MapSpec) { const s = this.session; return s instanceof LocalSession && s.state.run.phase === 'active' && this.tried.has(s) && !this.isSettled(s) && spec.seed === s.state.run.seed && spec.regionId === s.state.run.regionId; }
  private offered(ticket: string) { const s = this.session; if (!(s instanceof LocalSession) || isProlog(s) /* die erste Mission spielt jeder allein */ || s.state.run.phase !== 'active' || this.isSettled(s) ) return; if (this.hand && this.hand.stage !== 'wait') { this.nextTicket = ticket; return; } this.hand = { ticket, stage: 'wait', left: 0, ask: 0 }; }
  /** Die Welt steht still, während sie den Rechner wechselt. */ private get held() { return (!!this.hand && this.hand.stage !== 'wait') || !!this.incoming; }
  private dropHand() { this.hand = null; this.nextTicket = ''; if (this.incoming) { this.incoming.dispose(); this.incoming = null; } }
  /** Es bleibt bei der Welt im Browser, als wäre nichts gewesen. `sure`: Der Server hat sie nicht. Solange er das Ticket nicht zurücknimmt, schickt er kein neues: Es gilt weiter, sonst wartete der andere für immer. `spent`: Er kennt es nicht mehr. */
  private keepRun(sure: boolean, spent = false) {
    const s = this.session, h = this.hand, tries = (h?.tries ?? 0) + 1; if (sure && s) { this.handed.delete(s); this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8; } const next = this.nextTicket; this.dropHand(); this.handRest = spent ? 2 : HAND_REST * Math.min(tries, 6);
    if (next) this.offered(next); else if (h && !spent) { this.offered(h.ticket); if (this.hand) (this.hand as Hand).tries = tries; }
  }
  private async handOver(h: Hand, s: LocalSession) {
    const here = () => this.hand === h && this.session === s; h.stage = 'move'; this.handed.set(s, h.ticket); this.tried.add(s);
    try {
      // Der Vermerk muss auf dem Gerät liegen, bevor der Server etwas weiß: Nach einem Absturz fragt das Spiel dann erst ihn.
      this.dirty = true; this.save(); await this.writing; const kept = !this.saveFailed && !this.system.conflict; /* was seitdem dazukam, bringt `upload` mit */ const r = kept ? await this.upload() : null; if (!here()) return; if (!r || 'error' in r || !this.account.handOver) return this.keepRun(true);
      this.handing = true; const a = await this.account.handOver({ v: 1, ticket: h.ticket, characterId: this.character!.id, rev: r.rev, openRun: s.runId, ...giveHandover(s.world, s.localId) }).finally(() => { this.handing = false; this.doubtIn = 1.5; }); if (a.ok) this.takenAs.set(s, a.runId); if (!here()) return;
      if (a.ok) { h.stage = 'start'; h.left = HAND_OVER; } else if (a.code === 'offline' || a.code === 'internal') { h.stage = 'doubt'; h.left = HAND_DOUBT; h.ask = 1.5; } else this.keepRun(true, a.code === 'not_found');
    } catch (e) { console.error('Übergabe', e); if (here()) this.keepRun(true); }
  }
  private handTime(dt: number) {
    if (this.handRest > 0) this.handRest -= dt; const h = this.hand, s = this.session; if (this.incoming) return this.crossOver(dt); if (!h || h.stage === 'wait') this.askAgain(dt); if (!h) return; if (!(s instanceof LocalSession) || this.isSettled(s) || s.state.run.phase === 'hub') return this.dropHand();
    if (h.stage === 'wait') { if ((h.ask -= dt) > 0) return; h.ask = 0.25; if (joinClosed(s.world)) { this.hand = null; return; } if (this.line.online && this.handRest <= 0 && !this.doubt && !this.handed.has(s) && !this.wearing && !this.behind && quiet(s.world)) { h.ask = 0; void this.handOver(h, s); } return; }
    h.held = (h.held ?? 0) + dt; if (h.held > 3 && h.held - dt <= 3) this.emit('toast', { text: 'Deine Mission zieht auf den Spielserver um, damit andere dazukommen können. Einen Moment bitte.', tone: 'info' });
    if (h.stage === 'move') return; h.left -= dt; if (h.stage === 'start') { if (h.left <= 0) { h.stage = 'doubt'; h.left = HAND_DOUBT; } return; }
    if ((h.ask -= dt) <= 0) { h.ask = 2.5; void this.account.knows?.(h.ticket, s.runId).then((v) => { if (this.hand !== h) return; if (v === false) this.keepRun(true); else h.known ||= v === true; }); if (h.known) this.line.wake(); }
    if (h.left > 0 || this.hand !== h) return; if (!h.known) return this.keepRun(false);
    // Der Server hat die Mission, aber sie kommt hier nicht an: Er rechnet ab, sobald die Leitung wieder steht, geht es dort weiter.
    this.settled.add(s); this.dirty = true; this.save(); this.dropHand(); this.setSession(null); this.go('title'); this.emit('toast', { text: 'Deine Mission läuft jetzt auf dem Server. Sobald die Verbindung steht, bist du wieder dabei.', tone: 'info' });
  }
  /** Allein weitergespielt, ohne zu wissen, ob der Server die Mission hat: Sobald er antwortet, klärt sich das. Hat er sie, schickt er ihre Welt von selbst. */
  private askAgain(dt: number) { const s = this.session, t = s && this.handed.get(s); if (!(s instanceof LocalSession) || !t || this.handing || this.isSettled(s) || !this.line.online || (this.askIn -= dt) > 0) return; this.askIn = 5; void this.account.knows?.(t, s.runId).then((v) => { if (v === false && this.handed.get(s) === t && (!this.hand || this.hand.stage === 'wait')) { this.handed.delete(s); this.dirty = true; } }); }
  /** Der Spieler ging, während der Server die Mission schon übernahm: Startwert der Welt, die gleich wieder verlassen wird. */ private declined: number | null = null;
  /** Umstieg ohne Ladebild: Die alte Welt bleibt im Bild, bis die neue die eigene Figur kennt. */
  private crossOver(dt: number) {
    const n = this.incoming!, old = this.session; if (!(old instanceof LocalSession)) return this.dropHand(); n.update(dt, emptyInput()); this.incomingT += dt; const ready = n.ready; if (!ready && this.incomingT < 8) return;
    this.settled.add(old); this.incoming = null; this.hand = null; if (!ready) return this.enterRoom(n); old.dispose(); this.session = n; this.endT = 0; this.arriving = 0; this.dirty = true; this.save(); this.emit('session', n); n.enter(); this.sentSetup = ''; this.syncSetup(); this.setPaused(false);
  }

  // ---- Gemeinsame Mission
  /** Eine gemeinsame Welt ist da. Eine noch offene Abrechnung und ihr Ergebnis kommen zuerst. */
  private roomWorld(s: ClientSession) {
    const no = this.declined; this.declined = null; if (no !== null && no === s.state.spec.seed) { s.dispose(); return this.line.leave(this.account.ready()); }
    const old = this.session; if (old instanceof LocalSession && this.tried.has(old) && !this.isSettled(old) && old.state.run.phase !== 'active' && old.state.run.seed === s.state.spec.seed) { this.dropHand(); this.settleUp(true, 15); s.dispose(); return this.line.leave(); } // währenddessen hier abgebrochen: Der Server verbucht das
    this.calledOff(); if (this.continues(s.state.spec)) { this.incoming = s; this.incomingT = 0; return; }
    this.makeWay(); if (this.later) { this.unload(); this.dropNext(); this.nextWorld = s; } else this.enterRoom(s);
  }
  /** Verbucht, und durch den Gang soll es weitergehen: Bleibt die zweite Welt aus, kommt die Auswertung */ private beyond: { summary: RunReceipt['summary']; left: number } | null = null; /** Die Absage kam, bevor die Abrechnung übernommen war */ private noWay = false;
  private turnBack() { const b = this.beyond; if (!b) return; this.beyond = null; this.summary = b.summary; this.setPaused(false); this.waiting = false; this.go('result'); }
  private get later() { return !!this.awaiting || (this.screen === 'result' && !this.waiting); }
  /** Der Platz ist weg, ohne dass der Spieler gegangen ist. */
  private roomGone(why: LeaveReason | 'lost', text: string, inRun: boolean) {
    const s = this.session, moving = !!this.incoming, world = s instanceof ClientSession || moving || !!this.bound || (this.loader.busy && this.screen === 'loading'); if (moving && s) this.settled.add(s); this.dropHand(); if (world) this.unload(); this.dropNext(); this.waiting = false;
    if (inRun) this.settleUp(true); if (world) { this.setPaused(false); this.setSession(null); if (this.screen !== 'result') this.go('title'); } this.emit('toast', { text, tone: why === 'removed' || why === 'left' ? 'info' : 'bad' });
  }
  private leaveRoom(show: boolean) {
    if (!this.line.seated) return; const s = this.session, run = s instanceof ClientSession && !(this.settled.has(s) && !this.awaiting);
    // Eben noch umgezogen: Der Server soll mit diesem Stand abrechnen. `ready` wartet auch auf ein Hochladen, das schon läuft; ist nichts offen, kehrt es gleich zurück.
    const last = run && !this.awaiting && !this.behind ? this.account.ready() : undefined; if (last) this.pushIn = 0;
    this.dropNext(); this.waiting = false; if (run) this.settleUp(show, last ? 18 : 10); this.line.leave(last);
  }
  /** Bis zur Abrechnung ruht der Spielstand. */
  private settleUp(show: boolean, left = 10) { if (this.session) this.settled.add(this.session); this.awaiting = { left, show }; }
  /** Der Server hat einen Lauf verbucht: seinen Stand übernehmen, dann das Ergebnis zeigen. Kann mehrfach eintreffen. */
  private async booked(r: RunReceipt, here = false) {
    if (this.receipts.has(r.runId)) return; this.receipts.add(r.runId); for (let i = 0; this.handing && i < 60; i++) await new Promise((ok) => setTimeout(ok, 50));
    /** Die eigene Mission, schon beim Umzug abgerechnet: Ihre Welt kommt nicht mehr. */ const s = this.session, ended = s instanceof LocalSession && !this.isSettled(s) && this.takenAs.get(s) === r.runId; if (ended) this.dropHand();
    const world = ended || (s instanceof ClientSession && (here || this.isSettled(s))), /** Die Mission endete, während ihr Ladebild stand (neu geladen, spät dazugekommen): Auch dann gehört ihr Ergebnis gezeigt. `on`, durch den Gang: Gleich kommt die zweite Welt, erst danach zählt eine Auswertung */ early = here && this.loader.busy, on = world && s instanceof ClientSession && !!s.state.run.onward && !!r.summary.victory, show = this.awaiting ? this.awaiting.show : early || (!this.loader.busy && (world || this.screen !== 'game'));
    if (world && s) { this.settled.add(s); this.awaiting ??= { left: 10, show }; if (show) this.announceFilm(s); } // eine Welt, die währenddessen eintrifft, wartet in nextWorld
    await this.adoptBooked(r); this.awaiting = null; void this.account.seenRuns([r.runId]);
    const go = on && !this.noWay; this.noWay = false;
    if (go && show) { this.emit('toast', { text: 'Der erste Teil ist verbucht. Es geht gleich weiter!', tone: 'good' }); if (this.nextWorld) this.enterRoom(this.nextWorld); else this.beyond = { summary: r.summary, left: 10 }; return; }
    if (!show) { if (this.nextWorld) this.enterRoom(this.nextWorld); else if (!world && this.screen === 'game') this.emit('toast', { text: 'Eine gemeinsame Mission ist verbucht. Deine Funde liegen im Gepäck.', tone: 'good' }); return; } if (early) this.unload(); this.summary = r.summary; this.setPaused(false); this.waiting = false; this.go('result');
  }
  /** Stand mit der Abrechnung übernehmen (`useProfile`, still). Wurde hier inzwischen weitergespielt, ersetzt ihn das Konto nicht, sondern lässt den Spieler wählen. */
  private async adoptBooked(r: RunReceipt) { const q = await this.account.adoptBooked(r); this.owed = q.ok || q.code === 'save_conflict' ? null : { stand: r, in: 5 }; }
  /** Konto, dessen Abrechnungen seit der letzten Begrüßung schon erfragt wurden */ private asked = '-';
  /** Fragt nach Abrechnungen, die auf anderem Weg nicht ankamen. */
  private async collect() {
    if (this.asking) return; this.asking = true; this.asked = this.lineOf;
    try {
      const list = await this.account.unseenRuns(), shown = list.filter((r) => this.receipts.has(r.runId)).map((r) => r.runId); for (const r of list) await this.booked(r); if (this.owed?.stand) await this.adoptBooked(this.owed.stand);
      if (shown.length && !this.owed?.stand) void this.account.seenRuns(shown); // die Quittung ging verloren, sonst käme dasselbe Ergebnis beim nächsten Start wieder
    } finally { this.asking = false; }
  }
  /** Nach dem Anmelden: Abrechnungen zeigen, die in Abwesenheit entstanden. */
  private greet() {
    const a = this.account.state, who = a.status === 'active' && a.name ? a.name : ''; if (!who) { this.greeted = ''; return; } if (who === this.greeted || a.sync !== 'saved' || a.choice || !this.idle || !['title', 'select'].includes(this.screen)) return;
    this.greeted = who; void this.collect();
  }
  private roomTime(dt: number) {
    if (this.oldLink && this.screen === 'title' && !this.loader.busy) { this.oldLink = false; history.replaceState(null, '', location.pathname); this.emit('toast', { text: 'Dieser alte Link gilt nicht mehr. Spiel einfach los und lade Freunde unterwegs ein, oder bitte sie um einen neuen Link.', tone: 'info' }); }
    if (this.watched.size) this.noteFilms(); this.social.films.expect(this.closing?.id ?? null); this.social.tick(); if (this.invite) this.useInvite(); if (this.departing && (this.departIn -= dt) <= 0) this.departAlone(); this.handTime(dt); this.doubtTime(dt); this.company(dt); this.tell(dt);
    if (this.beyond && (this.beyond.left -= dt) <= 0) this.turnBack();
    const w = this.awaiting, o = this.owed; if (this.pushIn > 0 && (this.pushIn -= dt) <= 0) void this.syncRoom();
    if (this.behind && !this.wearing && (this.behind.in -= dt) <= 0) void this.catchUp().then(() => this.syncSetup());
    const world = this.session; if (o && (!world || this.isSettled(world) || (world instanceof LocalSession && world.state.run.phase === 'hub')) && (o.in -= dt) <= 0) { o.in = 5; void this.collect(); }
    if (!w || (this.line.seated && !this.line.online)) return; const before = w.left; w.left -= dt; if (Math.floor(before / 2) !== Math.floor(w.left / 2)) void this.collect(); if (w.left > 0 || this.awaiting !== w) return;
    this.awaiting = null; this.owed = { stand: null, in: 5 }; this.emit('toast', { text: 'Der Server antwortet nicht. Deine Auswertung ist in deinem Konto gesichert.', tone: 'info' });
    if (this.nextWorld) this.enterRoom(this.nextWorld); else if (this.session && this.isSettled(this.session)) { this.setSession(null); this.begin('hub', 'wanderer'); }
  }
  /** Lädt den Stand hoch; vorher muss eine ausstehende Abrechnung da sein. */
  private async upload(): Promise<{ rev: number } | { error: string }> {
    for (let i = 0; this.awaiting && i < 60; i++) await new Promise((ok) => setTimeout(ok, 200)); if (this.owed || this.asked !== this.lineOf) await this.collect();
    if (this.behind && !(await this.catchUp())) return { error: 'Deine Ausrüstung wird noch abgeglichen. Versuche es gleich noch einmal.' };
    if (this.awaiting || this.owed?.stand) return { error: 'Deine letzte Expedition wird noch verbucht. Versuche es gleich noch einmal.' }; const r = await this.account.ready(); return r.ok ? { rev: r.rev } : { error: r.message };
  }
  private syncRoom(): Promise<void> { const p = this.pushRoom().finally(() => { if (this.syncing === p) this.syncing = null; }); return (this.syncing = p); }
  private async pushRoom() { this.pushIn = 0; if (this.awaiting || !this.audience) return; const r = await this.upload(); if ('error' in r) { if (!this.awaiting && this.line.seated) this.emit('toast', { text: r.error, tone: 'bad' }); } else if (this.character) this.line.send({ t: 'hero', characterId: this.character.id, companion: this.settings.companion, rev: r.rev }); }
  /** Erst den eigenen Stand melden, dann handeln: Der Server rechnet mit dem, was er kennt. */
  private async synced() { await (this.pushIn > 0 ? this.syncRoom() : this.syncing); }
  setCompanion(id: CompanionId) { this.updateSettings((s) => { s.companion = id; }); if (this.audience) this.pushIn ||= this.audience; if (this.alone && this.session!.state.run.phase === 'hub') this.rebuildHub('mate'); }
  command(c: GameCommand) { this.session?.command(c); }
  setPaused(v: boolean) { if (this.paused === v) return; this.paused = v; this.emit('paused', v); }
  // ---- Spielstand
  act(a: MetaAction) {
    const c = this.character; if (!c) return { ok: false, message: 'Kein Wanderer gewählt' }; if (this.awaiting) return { ok: false, message: 'Deine Funde werden noch verbucht. Einen Moment bitte.' }; if (this.wearing || this.behind) return { ok: false, message: 'Deine Ausrüstung wird gerade abgeglichen. Einen Moment bitte.' };
    const before = JSON.stringify(this.profile.hub.buildings), r = a(this.profile, c); if (r.ok) this.touch();
    if (r.ok && before !== JSON.stringify(this.profile.hub.buildings)) this.rebuildHub(); return r;
  }
  /** Altar der vier Wege: Wer unterwegs ist, gleich aufbricht oder auf eine Abrechnung wartet, bleibt, wer er ist. Figur, Beute und Zusagen gehören dann zu ihm. */
  get classBlock(): string {
    const s = this.session, { social } = this; if (!(s instanceof LocalSession) || s.state.run.phase !== 'hub' || this.line.seated || this.beyond) return 'Das geht nur in der Zuflucht, nicht während einer Expedition.';
    if (this.departing || social.embark || social.muster || performance.now() < this.promised || social.waiting?.kind === 'you') return 'Deine Gruppe bricht gerade auf. Wechsle, wenn ihr wieder da seid.';
    return this.loader.busy || this.awaiting || this.owed?.stand || this.wearing || this.behind || this.doubt ? 'Deine letzte Expedition wird noch verbucht. Einen Moment bitte.' : '';
  }
  changeClass(id: ClassId): ActionResult {
    const no = this.classBlock; if (no) return { ok: false, message: no };
    this.turning = true; try { const r = this.act(changePath(id)); if (r.ok) this.save(); /* bezahlt heißt gesichert, auch wenn die Seite gleich zugeht */ return r; } finally { this.turning = false; }
  }
  /** Einem Aufbruch zugesagt: So lange (Zeitpunkt in ms) kann es jeden Augenblick losgehen. Läuft von selbst ab, der Altar bleibt nie gesperrt. */ private promised = 0;
  /** Der nächste gemeldete Stand ist eine Verwandlung */ private turning = false;
  /** Der Fund gehört danach dem Charakter und ist in der Beute als vergeben vermerkt. Beides liegt im selben Speichervorgang. */
  async wearFind(uid: string, slot?: EquipSlot): Promise<ActionResult> {
    const s = this.session, c = this.character, over = { ok: false, message: 'Diese Expedition ist schon abgerechnet.' }; if (!s || !c || s.state.run.phase === 'hub' || this.isSettled(s) || this.awaiting) return over;
    const loot = this.lootOf(s), item = loot.items.find((i) => i.uid === uid && !loot.claimed?.includes(uid)); if (!item) return { ok: false, message: 'Diesen Fund hast du nicht bei dir.' };
    if (this.wearing || this.behind) return { ok: false, message: 'Deine Ausrüstung wird gerade abgeglichen. Einen Moment bitte.' }; const put = equipFind(item, slot);
    if (s instanceof LocalSession) { const r = put(this.profile, c); if (r.ok) { (loot.claimed ??= []).push(uid); this.touch(); } return r; }
    if (!this.line.online) return { ok: false, message: NO_LINE };
    // Vorschau: Figur und Werte wechseln sofort, der Spielstand erst mit der Zusage des Servers.
    const p = structuredClone(this.profile), look = p.characters.find((x) => x.id === c.id)!, r = put(p, look); if (!r.ok) return r; this.wearing = uid; s.command({ cmd: 'setup', setup: buildSetup(p, look) }); this.emit('profile', undefined);
    try { return (await this.askWear(uid, slot)) ? r : { ok: false, message: this.refusal }; }
    finally { this.wearing = null; this.sentSetup = ''; if (this.session === s) this.syncSetup(); this.emit('profile', undefined); }
  }
  private refusal = '';
  private async askWear(uid: string, slot: EquipSlot | undefined): Promise<boolean> {
    this.refusal = 'Der Server antwortet nicht. Der Fund liegt weiter bei deiner Beute.';
    for (let again = false; ; again = true) {
      if (this.pushIn > 0) await this.syncRoom(); else await this.syncing; const u = await this.upload(); if ('error' in u) { this.refusal = u.error; return false; }
      const a = await this.line.wear(uid, slot, u.rev); if (!a) { this.behind = { in: 0 }; await this.catchUp(); return !!this.character?.equipment && Object.values(this.character.equipment).some((i) => i?.uid === uid); }
      if (a.ok) { const l = this.session && this.lootOf(this.session); if (l && !l.claimed?.includes(uid)) l.claimed = [...(l.claimed ?? []), uid]; this.behind = { rev: a.rev, in: 0 }; await this.catchUp(); return true; }
      this.refusal = a.message ?? this.refusal; if (!a.stale || again) return false; this.behind = { in: 0 }; await this.catchUp();
    }
  }
  /** Der Wunsch kam verspätet an und gilt doch: den Stand des Servers holen, bevor hier etwas darauf aufbaut. */
  private wornLate(uid: string, rev: number) { const l = this.session && this.lootOf(this.session); if (l && !l.claimed?.includes(uid)) l.claimed = [...(l.claimed ?? []), uid]; if (!this.wearing && !this.awaiting) this.behind ??= { rev, in: 0 }; }
  /** Holt den Stand, den der Server beim Anlegen geschrieben hat. false = noch nicht gelungen, `roomTime` versucht es weiter */
  private async catchUp(): Promise<boolean> { const b = this.behind; if (!b) return true; b.in = 3; const r = await this.account.catchUp(b.rev); if ((r.ok || r.code === 'save_conflict') && this.behind === b) this.behind = null; return !this.behind; }
  /** Ein Ausbau steht sofort in der Basis: Welt neu aufbauen, der Held bleibt an seinem Platz. */
  private rebuildHub(why: 'build' | 'mate' = 'build') {
    const old = this.session; if (!(old instanceof LocalSession) || old.state.run.phase !== 'hub') return;
    const at = old.world.players.map((p) => ({ own: p.id === old.localId, x: p.x, z: p.z, facing: p.facing }));
    this.begin('hub', 'wanderer', why, (s) => { for (const p of s.world.players) { const o = at.find((a) => a.own === (p.id === s.localId)); if (o) { const f = s.world.freeSpot(o.x, o.z, p.radius); p.x = p.px = f.x; p.z = p.pz = f.z; p.facing = o.facing; } } });
  }
  updateSettings(fn: (s: SettingsSave) => void, quiet = false) { fn(this.profile.settings); if (!quiet) this.applySettings(); this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8; if (!quiet) this.emit('settings', undefined); }
  private applySettings() { this.render.applySettings(this.settings); this.input.applySettings(this.settings); this.audio.applySettings(this.settings); }
  /** Änderungen werden kurz gebündelt und dann gespeichert. */
  private touch() { this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8; this.syncSetup(); if (this.audience) this.pushIn ||= this.audience; this.emit('profile', undefined); }
  /** Meldet einen geänderten Charakter an die eigene Welt, unveränderte Werte nicht erneut. */
  private syncSetup() {
    const c = this.character; if (!c) return; const setup = buildSetup(this.profile, c), j = JSON.stringify(setup); if (j === this.sentSetup) return; this.sentSetup = j;
    this.session?.command({ cmd: 'setup', setup, ...(this.turning ? { turn: true as const } : {}) });
  }
  private save() { this.saveIn = 0; if (this.dirty) { this.dirty = false; const p = this.snapshot(); if (p.openRun && p.openRun !== this.doubt) this.runSaved = p.openRun.time; this.write(p); } }
  /** Laufende, nicht abgerechnete Expedition dieses Geräts. Aus Räumen nicht: Die verbucht der Server. */
  private openRun(): OpenRun | null {
    const s = this.session, c = this.character; if (!(s instanceof LocalSession) || !c || this.isSettled(s) || isProlog(s)) return null; // die erste Mission merkt sich nur ihren Rastpunkt
    const { phase, regionId, difficulty, seed, time, cleared, secrets, bossDown, quest, climb, hunted } = s.state.run; return phase === 'hub' ? null : { id: s.runId, characterId: c.id, savedAt: Date.now(), phase, regionId, difficulty, seed, time, cleared, secrets, bossDown, ...(hunted ? { hunted } : {}), ...(quest ? { quest: { ...quest, marks: [] } } : {}), ...(climb ? { climb } : {}), loot: this.lootOf(s), ...(this.handed.has(s) ? { handed: this.handed.get(s)! } : {}) };
  }
  /** Spielstand, wie er auf das Gerät gehört: samt Zwischenstand. Nach der Abrechnung fehlt dieser, beides ändert sich also in einem Speichervorgang. */
  private snapshot(): ProfileSave { const r = this.openRun(), openRun = r && this.doubt ? { ...r, earlier: this.doubt } : r ?? this.doubt; return openRun ? { ...this.profile, openRun } : this.profile; }
  /** Merkt den Lauf zum Speichern vor, falls er seit dem letzten Zwischenstand weiterging. */
  private noteRun() { const r = this.openRun(); if (r && r.time !== this.runSaved) this.dirty = true; }
  /** Geräumte Orte, gefallener Boss, Laufende und seltene Funde werden sofort gesichert. */
  private watchRun() {
    const s = this.session; if (!(s instanceof LocalSession) || s.state.run.phase === 'hub' || isProlog(s)) return; const r = s.state.run; let m = r.cleared.length + (r.bossDown || r.quest?.complete ? 1e3 : 0) + (r.hunted ? 300 : 0) + (r.quest?.done ?? 0) * 40 + (r.climb?.height ?? 0) * 100 + (r.phase === 'active' ? 0 : 2e3);
    for (const i of this.lootOf(s).items) if (rank(i.rarity) >= rank('epic')) m += 1e4; if (m === this.runMark) return; this.runMark = m; if (this.isSettled(s)) return; this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8;
  }
  /** Die Seite wurde mitten in einer Expedition verworfen: genau einmal abrechnen wie beim Weg zum Titel. Erst auf einer Kopie, damit ein unbrauchbarer Zwischenstand nichts beschädigt. */
  private recover() {
    const r = this.profile.openRun; if (!r) return; delete this.profile.openRun; const old = r.earlier; delete r.earlier; const rule = (o: OpenRun) => openRunRule({ ...this.profile, openRun: o }, null), ask = (o: OpenRun) => rule(o) === 'ask' && !!this.account.state.name; if (old) { if (ask(old)) this.doubt = old; else this.recoverRun(old); }
    // Dieser Lauf war gerade auf dem Weg zum Server. Hat der ihn, gilt seine Abrechnung; bis das feststeht, bleibt der Zwischenstand liegen.
    if (this.account.knows && ask(r)) { this.doubt = r; return; } this.recoverRun(r);
  }
  /** Zwischenstand, von dem noch nicht feststeht, wer ihn abrechnet */ private doubt: OpenRun | null = null; private doubtIn = 0;
  /** `book`: Der Server hat ihn nicht, hier wird er verbucht. Wer noch auf die Auswertung wartet, sieht sie. */
  private ownDoubt(book: OpenRun | null) { this.doubt = null; if (!book) { this.dirty = true; return this.save(); } const w = this.awaiting; this.awaiting = null; this.recoverRun(book, w?.show); }
  private doubtTime(dt: number) {
    const r = this.doubt, a = this.account.state.status; if (!r || a === 'checking' || this.handing || (this.doubtIn -= dt) > 0) return; this.doubtIn = 3; if (!this.account.state.name) return this.ownDoubt(r); if (a !== 'active') return;
    void this.account.knows!(r.handed!, r.id).then((v) => { if (this.doubt !== r || v === null) return; this.ownDoubt(v ? null : r); if (v) void this.collect(); });
  }
  private recoverRun(r: OpenRun, show = false) {
    const p = structuredClone(this.profile), c = p.characters.find((x) => x.id === r.characterId);
    if (c && p.lastRun !== r.id) try {
      const summary = inWorldOf(p, c, () => applyRunResult(p, c, r as unknown as RunState, r.loot, isWin(r))); p.lastRun = r.id; this.profile = p; this.emit('profile', undefined); if (show) { this.dirty = true; this.save(); this.summary = summary; this.setPaused(false); this.go('result'); return; }
      if (summary.xpGained || summary.itemsKept.length || summary.unlocked.length || Object.keys(summary.kept).length) this.setSystem({ recovered: { hero: c.name, summary } });
    } catch (e) { console.error('Unterbrochene Expedition nicht abrechenbar', e); }
    this.dirty = true; this.save();
  }
  dismissRecovered() { this.setSystem({ recovered: null }); }
  private setSystem(p: Partial<SystemState>) { this.system = { ...this.system, ...p }; this.emit('system', this.system); }
  /** Bild weg oder wieder da. Ohne Bild steht eine Welt still, die niemand sonst teilt. */
  private imageLost(lost: boolean) { if (lost === this.system.lost) return; if (lost) { this.saveNow(); if (this.alone && this.screen === 'game') this.setPaused(true); } this.setSystem({ lost }); }
  /** Der Speicher hat angehalten: Ein anderes Fenster hat einen neueren Stand abgelegt. */
  conflict() { this.dirty = true; if (!this.system.conflict) this.setSystem({ conflict: true }); }
  takeOver() { if (!this.system.conflict) return; this.store.takeOver(); this.setSystem({ conflict: false }); this.dirty = true; this.save(); }
  async reload() { this.saveNow(); await Promise.race([this.writing, new Promise((ok) => setTimeout(ok, 1500))]); location.reload(); }
  /** Speichert Offenes und wartet darauf; false = der Stand liegt nicht sicher auf dem Gerät. */
  async flush() { this.save(); await this.writing; return !this.dirty && !this.saveFailed && !this.system.conflict; }
  /** Von der Oberfläche gesetzt: was sie für eine neue Karte vorzeichnet, in Schritten hinter dem Ladebild */ draft: ((map: LevelMap) => Generator<void, unknown, void>) | null = null;
  /** Von der Oberfläche gesetzt: Ein Fenster oder Gespräch ist offen (die Pause zählt nicht). */ uiBusy: () => boolean = () => false;
  /** Hauptmenü ohne offenes Fenster, ohne Störung und ohne Raum: Nur hier darf eine neue Fassung geladen werden. */
  get inMenu() { const { lost, conflict, recovered } = this.system; return this.screen === 'title' && !this.session && !this.nextWorld && !this.line.seated && !this.awaiting && !this.doubt && !lost && !conflict && !recovered && !this.uiBusy(); }
  private writing: Promise<void> = Promise.resolve();
  private write(p: ProfileSave) { if (this.system.conflict) { this.dirty = true; return; } p.updatedAt = this.profile.updatedAt = Date.now(); this.writing = this.store.save(p).then(() => { this.saveFailed = false; if (this.system.saveError && !this.store.volatile) this.setSystem({ saveError: null }); }, (e) => {
    this.dirty = true; if (e instanceof StaleSaveError) return this.conflict(); console.error('Speichern fehlgeschlagen', e);
    const saveError = e instanceof NewerSaveError ? e.message : 'Dein Fortschritt lässt sich auf diesem Gerät gerade nicht sichern.'; if (saveError !== this.system.saveError) this.setSystem({ saveError }); if (this.saveFailed) return; this.saveFailed = true; // nur einmal je Störung melden
    this.emit('toast', { text: 'Speichern fehlgeschlagen. Sichere deinen Spielstand in den Einstellungen unter „Spielstand“ als Datei.', tone: 'bad' });
  }); }
  /**
   * Seite verdeckt oder geschlossen: Der Browser kann den Tab ohne weitere Meldung verwerfen. Eine laufende Expedition geht als Zwischenstand mit
   * (`snapshot`), ein beendeter, noch nicht abgerechneter Lauf wird in einer Kopie verrechnet und gesichert. Geht es doch weiter, rechnet das Spiel normal ab und überschreibt sie.
   */
  private saveNow() {
    if (this.pushIn > 0) void this.syncRoom(); const s = this.session; if (!(s instanceof LocalSession) || this.isSettled(s) || isProlog(s)) return this.save(); this.noteRun();
    const r = s.state.run; if (r.phase !== 'victory' && r.phase !== 'failed') return this.save();
    if (this.handed.has(s)) { this.dirty = true; return this.save(); } const p = structuredClone(this.profile), c = p.characters.find((x) => x.id === p.activeCharacter); if (!c) return this.save(); if (this.doubt) p.openRun = this.doubt;
    applyRunResult(p, c, r, this.lootOf(s), r.phase === 'victory'); p.lastRun = s.runId; this.dirty = true; this.write(p);
  }
  exportSave() { return this.store.exportText(this.snapshot()); }
  importSave(t: string) {
    const old = this.profile; if (this.inRoomRun) return { ok: false, message: 'Beende zuerst die gemeinsame Expedition.' };
    try {
      const p = this.store.importText(t, this.snapshot()); if (!p || !Array.isArray(p.characters) || !p.settings || !p.hub || !p.story) throw new Error('Das ist kein Spielstand von Rogue Duo: Eclipse.');
      this.profile = p; this.applySettings();
    } catch (e) { if (this.profile !== old) { this.profile = old; this.applySettings(); } return { ok: false, message: e instanceof Error ? e.message : 'Ungültiger Spielstand' }; }
    this.adopted(); return { ok: true };
  }
  backups() { return this.store.backups(); }
  storage() { return this.store.storage; }
  async restoreBackup(id: string) {
    if (this.inRoomRun) return { ok: false, message: 'Beende zuerst die gemeinsame Expedition.' };
    // Kopie: Während des Lesens läuft die Welt weiter und darf den vorgemerkten Stand nicht nachträglich ändern
    try { this.profile = await this.store.restore(id, structuredClone(this.snapshot())); } catch (e) { console.error('Wiederherstellen', e); return { ok: false, message: 'Diese Sicherung lässt sich nicht wiederherstellen.' }; }
    this.applySettings(); this.adopted(); return { ok: true };
  }
  /** Die Abrechnung würde einen jetzt geladenen Stand wieder ersetzen. */ private get inRoomRun() { return !!this.awaiting || (this.locked && this.session instanceof ClientSession); }
  /** Das Konto setzt einen anderen Stand ein. `quiet`: Welt, Raum und Bildschirm bleiben (Abrechnung eines Raumlaufs, Abgleich vor dem Beitritt). */
  useProfile(p: ProfileSave, quiet = false) {
    this.profile = p; if (!quiet) { this.applySettings(); return this.adopted(); }
    this.owed = this.behind = null; this.pushIn = 0; this.sentSetup = ''; this.applySettings(); this.dirty = true; this.save(); this.emit('profile', undefined); this.emit('settings', undefined);
    // Kam die Abrechnung erst, als man schon am Feuer stand: Die Zuflucht zeigt sofort, was der Sieg gebracht hat
    const l = this.session; if (l instanceof LocalSession && l.state.run.phase === 'hub' && this.screen === 'game' && !this.loader.busy) { const at = l.state.spec, now = homeOf(p); if ((at.life ?? 0) !== now.life || !!at.dawn !== !!now.dawn) this.rebuildHub(); }
  }
  /** Keine Welt, kein Raum, nichts offen: Der Spielstand darf gewechselt werden. */
  get idle() { return !this.session && !this.nextWorld && !this.line.seated && !this.awaiting && !this.system.conflict; }
  /** Anderer Spielstand geladen: Welt und Raum gehören zum alten. */
  private adopted() {
    this.prolog?.stop(); this.leaveRoom(false); this.dropHand(); this.calledOff(true); this.owed = this.behind = this.doubt = null; this.waiting = false; this.summary = null; this.setPaused(false); this.setSession(null); this.setSystem({ recovered: null }); this.recover(); this.store.adjusted(this.profile); this.touch(); this.save(); this.emit('settings', undefined); this.go('title');
  }
  private crew: { of: unknown; list: readonly LobbyPlayer[] } = { of: null, list: [] };
  /** Plätze der Gruppe für das Bild (Ringfarben); wird in jedem Bild gelesen, darum gemerkt */
  get seats(): readonly LobbyPlayer[] {
    const p = this.social.party; if (this.crew.of !== p) this.crew = { of: p, list: (p?.members ?? []).flatMap((m) => (m.hero ? [{ name: m.hero.name, classId: m.hero.classId, level: m.hero.level, ready: true, host: m.id === p!.lead, local: m.id === p!.you, connected: m.online, slot: m.slot, account: m.name, inWorld: m.inRun, tint: m.tint }] : [])) }; return this.crew.list;
  }
  // ---- Bild
  /** Die Welt ruhte seit der Ankunft: Ihr erstes Bild macht einen gewöhnlichen Schritt. Früher holte es die Zeit hinter dem Ladebild nach, bis zu sieben Schritte auf einmal, genau wenn man zum ersten Mal hinsieht. */ private waking = false;
  frame(dt: number) {
    this.loader.tick(); const s = this.session;
    if (s && this.screen === 'game') {
      if (!this.held && !((this.paused || this.system.lost || this.system.conflict) && this.alone)) { if (this.arrives(s) || (this.alone && this.loader.veiled)) this.waking = true; else { const c = this.character; if (c) { c.playTime += dt; c.playedAt = Date.now(); } s.update(this.waking ? Math.min(dt, TICK) : dt, this.input.sample(s, this.render)); this.waking = false; } }
      for (const e of s.drain()) this.onSim(e, s);
      if (this.tale && !this.talking) { const f = this.tale; this.tale = null; this.prolog?.interlude(f.id, f.cast); }
      const r = s.state.run; if (isProlog(s)) this.prolog?.follow(dt); else if (r.phase === 'victory' || r.phase === 'failed') { if (!this.endT && r.onward) this.scoutIn = 0.05; /* durch den Gang: Der Kampf ist vorbei, das Ziel steht fest */ this.endT += dt; if (s instanceof LocalSession) { if (this.endT > 3) this.finishRun(s); } else if (s instanceof ClientSession && !this.isSettled(s)) { if (this.pushIn > 0) void this.syncRoom(); this.settleUp(true); } }
    }
    if (this.standby) this.openSoon(); this.roomTime(dt); this.watchRun(); if (!this.loader.busy || (this.loader.quiet && this.screen === 'film' && this.prolog?.filming)) { this.render.frame(this.session, dt); this.loader.drawn(this.whole); } // beim Aufbau stünde ein halbes Bild da
    this.audio.lend?.(this.loader.busy); this.audio.update(this.session, this.before ?? this.screen, dt); this.emit('frame', { dt });
    if (this.saveIn > 0 && (this.saveIn -= dt) <= 0) this.save(); if (this.scoutIn > 0 && (this.scoutIn -= dt) <= 0) { this.scoutIn = 0; /* unter null griffe `||=` nicht mehr */ atOnce(() => this.scout()); }
    if ((this.saveT += dt) > RUN_SAVE) { this.saveT = 0; this.noteRun(); this.save(); }
  }
  /** Zeigt das Bild schon alles? In einer Welt gehört die eigene Figur dazu, allein auch der Klang des ersten Kampfs: Vorher nähme die Welt nichts an. */
  private get whole(): boolean { const s = this.session; return !s || this.screen !== 'game' || ((!this.arriving || this.paused) && s.state.actors.some((a) => a.id === s.localId)); }
  private onSim(e: SimEvent, s: GameSession) {
    this.render.handle(e, s); this.audio.handle(e, s); this.emit('sim', e);
    if ('playerId' in e && e.playerId !== s.localId) return;
    if (e.type === 'dialog') { this.talking = true; const id = this.talkDue(talkFilm(e.dialog.id)), cast = id && this.prolog && partyOf(s); if (id && cast) this.prolog!.ahead(id, cast); /* baut vor, während man noch liest */ } else if (e.type === 'dialogClose') this.talking = false; else if (e.type === 'story' && s.state.run.phase === 'hub' && this.talkDue(TALK_FILM[e.flag]) && this.prolog) { const cast = partyOf(s); if (cast) { this.tale = { id: TALK_FILM[e.flag]!, cast }; this.prolog.ahead(this.tale.id, cast); } }
    if (e.type === 'dialog') this.emit('dialog', e.dialog); else if (e.type === 'panel') this.emit('panel', e.panel); else if (e.type === 'toast') this.emit('toast', e); else if (e.type === 'scene') this.rerun(e.scene);
    // Aus gemeinsamen Expeditionen verbucht der Server die Geschichte, aus der Zuflucht der Browser.
    else if (e.type === 'story' && s instanceof LocalSession) this.story(e.flag);
  }
  private talkDue(id: FilmId | undefined) { return id && filmFresh(id, this.profile.story, this.seen) ? id : undefined; }
  /** Am Feuer gewünscht: den Anfang noch einmal sehen oder spielen */
  private rerun(what: 'film' | 'prolog') { if (!this.prolog?.canWatch) return this.emit('toast', { text: 'Das geht nur, wenn du allein am Feuer sitzt.', tone: 'info' }); if (what === 'film') this.prolog.watch(); else this.prolog.repeat(); }
  private story(flag: string) { recordStory(this.profile, flag); this.touch(); }
  // ---- Abrechnung solo: je Welt genau einmal, unabhängig vom Bildschirm
  private isSettled(s: GameSession) { return this.settled.has(s); }
  private lootOf(s: GameSession): RunPlayerLoot { return s.state.run.loot[s.localId] ?? { xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }; }
  private settle(s: GameSession): boolean {
    if (!(s instanceof LocalSession) || s.state.run.phase === 'hub' || !this.character || this.isSettled(s)) return false;
    if (isProlog(s)) { for (const e of s.drain()) if (e.type === 'story' && e.playerId === s.localId) this.story(e.flag); this.settled.add(s); this.touch(); this.save(); return false; } // kein Lauf: ihr Lohn kommt aus prolog.ts
    if (this.tried.has(s)) this.declined = s.state.run.seed; // seine Welt kommt vielleicht noch, dann wird sie gleich wieder verlassen
    if (this.hand?.stage === 'start' || this.hand?.known) { this.settled.add(s); this.dropHand(); this.dirty = true; this.save(); return false; } // der Lauf gehört schon dem Server und zählt dort als Abbruch
    const unsure = this.handed.has(s) ? this.openRun() : null; for (const e of s.drain()) if (e.type === 'story' && e.playerId === s.localId) this.story(e.flag); // die Welt wird nicht mehr gezeigt, Geschichte bleibt
    if (unsure) { this.settled.add(s); this.dropHand(); this.doubt = unsure; this.doubtIn = 0; this.dirty = true; this.save(); return false; } // Vielleicht hat ihn der Server: erst fragen, dann verbuchen, sonst zählte er doppelt
    this.settled.add(s); this.profile.lastRun = s.runId; const r = s.state.run; if (r.phase === 'active' && isWin(r)) sweep(s.world, s.localId); this.summary = applyRunResult(this.profile, this.character, r, this.lootOf(s), isWin(r)); this.touch(); this.save(); return true;
  }
  private finishRun(s: GameSession) { const on = s.state.run.onward; if (this.settle(s)) { this.announceFilm(s); if (!on || !(s instanceof LocalSession) || !this.pushOn(s, on)) this.go('result'); } else if (!this.awaiting) this.settleUp(true, this.doubt ? 8 : 15); /* der Server hat den Lauf und verbucht ihn, oder das muss sich erst zeigen */ }
  /** Karte hinter dem Gang; der Startwert bleibt, sobald ein Helfer damit begonnen hat */ private onwardSpec(s: LocalSession, region: RegionId): MapSpec { const from = s.state.spec; return { ...this.specOf(region, from.difficulty, charts.seed(region)), tunnel: { from: from.regionId } }; }
  /** Durch den Gang ins zweite Gebiet: Der erste Lauf ist verbucht, der zweite beginnt sofort mit Segen, Tränken und Leben von eben. */
  private pushOn(s: LocalSession, region: RegionId): boolean {
    const c = this.character, from = s.state.spec, me = s.world.actor(s.localId); if (!c || !me || !canEnter(this.profile, region, from.difficulty)) return false; const own = takeCarry(s.world, me);
    if (c.inventory.length >= BAG_FULL) { this.emit('toast', { text: 'Dein Gepäck ist randvoll. Ihr kehrt erst einmal heim.', tone: 'info' }); return false; }
    const spec = this.onwardSpec(s, region), sum = this.summary; this.audio.prepare?.(region);
    this.enterWorld({ place: region }, () => { const n = new LocalSession(spec, buildSetup(this.profile, c), this.settings.companion); giveCarry(n.world, n.world.actor(n.localId)!, own); return n; }, null, spec);
    if (sum) this.emit('toast', { text: `Der erste Teil ist verbucht: ${sum.itemsKept.length} ${sum.itemsKept.length === 1 ? 'Fund' : 'Funde'} und ${sum.xpGained} Erfahrung.`, tone: 'good' }); return true;
  }
}

const RELOADED = 'rogue-duo-eclipse:neu-geladen';
/** Lädt die neue Fassung. Hat das binnen einer Minute schon einmal nicht geholfen, nicht in einer Schleife. */
function reloadOnce(flush: () => Promise<boolean>): boolean {
  try { if (Date.now() - Number(sessionStorage.getItem(RELOADED) ?? 0) < 60_000) return false; sessionStorage.setItem(RELOADED, String(Date.now())); } catch { return false; }
  void flush().finally(() => location.reload()); return true;
}

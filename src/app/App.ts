import type { AccountApi, AppApi, AppEvents, AudioApi, Curtain, GameSession, InputApi, LoadView, RenderApi, ScreenId, SystemState } from '../contracts/app';
import { EXPEDITION_REGIONS, type ClassId, type CompanionId, type DifficultyId, type EquipSlot, type RegionId } from '../contracts/ids';
import type { MetaAction, OpenRun, ProfileSave, RunSummary, SettingsSave, ActionResult } from '../contracts/meta';
import type { GameCommand, LevelMap, MapSpec, QuestSpec, RunPlayerLoot, RunState, SimEvent } from '../contracts/sim';
import type { LeaveReason, RunReceipt } from '../contracts/net';
import { rank } from '../data/items';
import { StaleSaveError, type SaveStore } from '../meta/save';
import { NewerSaveError } from '../meta/saving/envelope';
import { newCharacter } from '../meta/profile';
import { buildSetup } from '../meta/setup';
import { questFor } from '../meta/chapters';
import { homeOf, ownHome } from '../meta/home';
import { BAG_FULL, applyRunResult, canEnter, equipFind } from '../meta/actions';
import { recordStory } from '../meta/story';
import { activate, inWorldOf, removeCharacter, startWorld } from '../meta/worlds';
import { LocalSession } from './LocalSession';
import { chart, settleChart } from './chart';
import { charts } from './charts';
import { PropsAhead } from './props';
import { waitFor } from '../render/figures/core/tables';
import { Loader, STILL, type LoadSteps } from './loading';
import { RoomClient, browserRoomEnv, cleanCode, type RoomEnv } from '../net/RoomClient';
import { ClientSession } from '../net/ClientSession';
import { noAccount } from './account';
import type { RoomSave } from './roomSave';
import { Prolog, isProlog, type PrologHost } from './prolog';
import type { FilmApi } from '../contracts/film';
import { theDeck } from '../film/deck';
import { TALK_FILM, talkFilm, filmDue, partyOf, type FilmDue } from './chapterFilm';
import { pageBuild } from './update';

/** Sekunden zwischen zwei Zwischenständen eines Laufs, falls nichts Wichtiges geschieht: So viel kostet ein Absturz im Vordergrund höchstens. */
const RUN_SAVE = 15;
/** Die Zuflucht sieht immer gleich aus, bis auf den Ausbau. */ const HUB_SEED = 7;
/** So lange wartet eine Ankunft allein höchstens auf die Klänge des ersten Kampfs, ms */ const ARRIVE_MS = 3000;
/** So lange wartet der Aufbau höchstens auf den Kartenhelfer, ehe die Karte im Hauptfaden entsteht, ms */ const CHART_MS = 3000; /** … und hinter einem Film auf die Requisiten */ const PROPS_MS = 12000; /** … und auf dessen eigene Bühne */ const STAGE_MS = 25000;

/** Ablaufsteuerung: Bildschirme, Spielstand, Sitzungen. Einziger Ort, der alle Teilsysteme kennt. */
export class App implements AppApi {
  screen: ScreenId = 'loading'; session: GameSession | null = null; summary: RunSummary | null = null; paused = false;
  private ls = new Map<string, Set<(e: any) => void>>(); private saveT = 0; /** Sekunden bis zum gebündelten Speichern, 0 = keins vorgemerkt */ private saveIn = 0; private saveFailed = false; private dirty = false; private endT = 0;
  /** Raum: nächste Welt, solange noch der Ergebnisbildschirm offen ist */ private nextWorld: ClientSession | null = null; private waiting = false;
  /** Ein gemeinsamer Lauf ist zu Ende, seine Abrechnung kommt vom Server. Bis dahin ruht der Spielstand, sonst widersprächen sich beide. `left`: Sekunden bis zur Aufgabe, `show`: danach das Ergebnis zeigen */ private awaiting: { left: number; show: boolean } | null = null; private receipts = new Set<string>();
  /** Eine Abrechnung oder der verbuchte Stand steht noch aus; alle paar Sekunden nachfragen. `stand`: Abrechnung, deren Stand noch fehlt; so lange nichts hochladen */ private owed: { stand: RunReceipt | null; in: number } | null = null; private asking = false; /** Konto, dessen ungesehene Abrechnungen seit dem Anmelden schon geholt wurden */ private greeted = '';
  /** Sekunden bis zum gebündelten Hochladen für den Raum, 0 = keins vorgemerkt */ private pushIn = 0; /** Charakter, mit dem der Raum rechnet */ private seated: string | null = null; /** laufendes Hochladen für den Raum */ private syncing: Promise<void> | null = null;
  /** Fund, den der Server gerade anlegt */ wearing: string | null = null; /** Der Server hat diesen Stand vielleicht geändert, die Antwort fehlt: erst abgleichen, dann wieder etwas ändern. `in`: Sekunden bis zum nächsten Versuch */ private behind: { rev?: number; in: number } | null = null;
  /** bereits abgerechnete Welten */ private settled = new WeakSet<GameSession>(); /** zuletzt an Welt und Mitspieler gemeldeter Charakter */ private sentSetup = '';
  /** Laufzeit und Wegmarke (geräumte Orte, Boss, seltene Funde), die der letzte Zwischenstand enthält */ private runSaved = -1; private runMark = 0;
  system: SystemState = { lost: false, conflict: false, saveError: null, recovered: null };
  invite: string | null = /[?&]koop=/i.test(location.search) ? cleanCode(location.search) : null;
  readonly coop: RoomClient; /** Anfangsfilm und erste Mission */ readonly prolog: Prolog | null;
  constructor(public profile: ProfileSave, private store: SaveStore, private render: RenderApi, private input: InputApi, private audio: AudioApi, readonly account: AccountApi & RoomSave = noAccount(), env?: RoomEnv, /** Filmszenen; fehlt sie, beginnt jeder Wanderer am Feuer (Tests, Werkzeuge) */ film: FilmApi | null = null) {
    this.prolog = film && new Prolog(film, this.stagehand());
    this.coop = new RoomClient({
      build: pageBuild(), setup: () => buildSetup(this.profile, this.character!), hero: () => ({ characterId: this.character?.id ?? '', companion: this.settings.companion, classId: this.character?.classId ?? 'eclipse' as ClassId }),
      prepare: () => this.upload(), check: () => this.account.check(), changed: () => this.roomChanged(), toast: (text, tone) => this.emit('toast', { text, tone }),
      world: (s) => this.roomWorld(s), gone: (why, text, run) => this.roomGone(why, text, run), booked: (r) => void this.booked(r), heroRefused: () => this.heroRefused(), wornLate: (uid, rev) => this.wornLate(uid, rev), aimed: (region) => this.head(region), outdated: () => reloadOnce(() => this.flush()), soon: (spec) => this.roomSoon(spec.regionId), lapsed: () => this.unload(), map: (room) => { const spec = ownHome(room, this.profile), c = charts.take(spec) ?? (spec.life ? chart(spec) : null); return c ? settleChart(c) : undefined; },
    }, env ?? browserRoomEnv());
    if (store.volatile) this.system.saveError = 'Dieser Browser speichert nichts. Wenn du die Seite schließt, ist dein Fortschritt weg.';
    this.recover(); this.applySettings(); render.onLost?.((v) => this.imageLost(v)); this.on('account', () => this.greet());
    addEventListener('pagehide', () => this.saveNow());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.saveNow(); if (this.alone && this.screen === 'game') this.setPaused(true); return; }
      this.coop.wake();
      if (this.openRun()) { this.dirty = true; this.saveT = RUN_SAVE; } // zeigt gleich, ob inzwischen ein anderes Fenster weitergespielt hat
    });
  }
  get lobby() { return this.coop.lobby; }
  get character() { return this.profile.characters.find((c) => c.id === this.profile.activeCharacter) ?? null; }
  get settings() { return this.profile.settings; }
  on<K extends keyof AppEvents>(t: K, fn: (e: AppEvents[K]) => void) { let s = this.ls.get(t); if (!s) this.ls.set(t, (s = new Set())); s.add(fn); return () => { s!.delete(fn); }; }
  emit<K extends keyof AppEvents>(t: K, e: AppEvents[K]) { this.ls.get(t)?.forEach((f) => f(e)); }

  go(s: ScreenId) {
    this.prolog?.stop(); this.unload(); if (!this.loader.curtain || !this.builds(s)) return this.turn(s);
    this.load({ place: s as Exclude<ScreenId, 'film' | 'loading' | 'game' | 'result'> }, function* (this: App) { this.unveil(); this.turn(s); }.bind(this), (e) => { console.error('Laden', e); this.unveil(); this.screen = s; this.emit('screen', s); });
  }
  /** Bühnen der Menüs, deren Aufbau auf diesem Gerät spürbar dauert. Die Erschaffung baut beim ersten Mal ihre erste Figur. */ private heavy = new Set<ScreenId>(['create']); private shown = new Set<ScreenId>();
  private builds(s: ScreenId) { return s !== 'game' && s !== 'result' && s !== this.screen && (((s === 'title' || s === 'lobby') && (this.screen === 'game' || this.screen === 'result')) || this.heavy.has(s)); }
  private turn(s: ScreenId) {
    const from = performance.now(), again = this.shown.has(s); this.shown.add(s); this.screen = s;
    if (s === 'title') this.render.setBackdrop({ kind: 'title' }); else if (s === 'game') this.render.setBackdrop(null); this.scoutIn = 1.5; this.emit('screen', s);
    if (again && performance.now() - from > STILL) this.heavy.add(s); else this.heavy.delete(s); // das erste Mal sagt nichts über die nächsten
  }
  // ---- Laden
  private loader = new Loader(); /** Bildschirm, von dem aus geladen wird; `screen` heißt solange `loading` */ private before: ScreenId | null = null;
  get curtain() { return this.loader.curtain; } set curtain(c: Curtain | null) { this.loader.curtain = c; }
  private load(view: LoadView, steps: () => LoadSteps, fail: (e: unknown) => void) { this.veil(); this.loader.run(view, steps, fail); }
  private veil() { if (!this.loader.curtain) return; this.before ??= this.screen; this.screen = 'loading'; }
  private unveil() { if (this.before) { this.screen = this.before; this.before = null; } }
  /** Es kommt anders: Was gerade lädt, gilt nicht mehr. true = es lud etwas */
  private unload(): boolean { if (!this.loader.busy) return false; this.loader.drop(); this.unveil(); return true; }
  /** Die Welt eines Raums ist angekündigt. Kommt zuerst noch eine Abrechnung, bleibt diese stehen. */
  private roomSoon(place: RegionId): Promise<void> | null { if (this.later || !this.loader.curtain) return null; this.veil(); return this.loader.announce({ place }); }
  /** Zu Hause ankommen, wenn der Aufbau scheitert: Der Lauf davor ist verbucht, ein Platz im Raum bleibt bestehen. */
  private loadFailed(e: unknown, room: boolean) {
    console.error('Laden', e); this.unveil(); try { this.setSession(null); } catch { this.session = null; } this.turn(room ? 'lobby' : 'title');
    this.emit('toast', { text: room ? 'Die Welt ließ sich nicht aufbauen. Lade die Seite neu, dann kommst du zu den anderen zurück.' : 'Die Welt ließ sich nicht aufbauen. Dein Fortschritt ist gesichert, versuche es noch einmal.', tone: 'bad' });
  }
  // ---- Charaktere
  /** Mitten in einem Lauf steht der Charakter fest: Figur, Vorhersage und Beute gehören zu ihm. */
  private get locked() { const s = this.session; return !!this.awaiting || (!!s && s.state.run.phase !== 'hub' && !this.isSettled(s)); }
  /** Neues Spiel: Jeder neue Wanderer bekommt einen eigenen Spielstand (meta/worlds.ts). */
  createCharacter(name: string, classId: ClassId) {
    const c = newCharacter(name.trim().slice(0, 16) || 'Wanderer', classId); startWorld(this.profile, c); if (!this.locked && !(this.coop.seated && this.coop.taken.includes(classId))) this.play(c.id); this.touch(); this.save(); return c;
  }
  /** Wechselt den Wanderer und mit ihm Vorräte, Zuflucht und Geschichte. */
  private play(id: string) { activate(this.profile, id); this.goal = this.lastRegion = null; }
  selectCharacter(id: string) {
    if (this.coop.seated || this.lobby.needClass) { const r = this.coopHero(id); if (!r.ok) this.emit('toast', { text: r.message!, tone: 'bad' }); return; }
    if (this.locked) return this.denyChange(); if (!this.profile.characters.some((c) => c.id === id)) return; this.play(id); this.touch();
  }
  deleteCharacter(id: string) {
    const active = this.profile.activeCharacter === id; if (active && this.locked) return this.denyChange(); if (active && this.coop.active) this.leaveCoop();
    removeCharacter(this.profile, id);
    if (!this.character && this.session) { this.setSession(null); this.go('title'); } this.touch(); this.save();
  }
  private denyChange() { this.emit('toast', { text: 'Während einer Expedition kannst du den Wanderer nicht wechseln.', tone: 'info' }); }
  // ---- Vorarbeit
  /** Sekunden bis zum Blick voraus nach einem Wechsel des Bildschirms, 0 = erledigt */ private scoutIn = 0;
  private specOf(regionId: RegionId, difficulty: DifficultyId, seed: number, quest: QuestSpec | null = null): MapSpec { return { regionId, seed, difficulty, buildings: { ...this.profile.hub.buildings }, ...(quest ? { quest } : {}), ...(regionId === 'hub' ? homeOf(this.profile) : {}) }; }
  /** Auftrag, mit dem es dorthin ginge: der am Portal gewählte, sonst der erste angebotene */ private questOf(r: RegionId, d: DifficultyId, id?: string) { return questFor(this.profile, r, d, id ?? this.wanted[r]); } private wanted: Partial<Record<RegionId, string>> = {};
  /** Offene Gebiete, das zuletzt erschlossene zuerst */
  private get open() { return EXPEDITION_REGIONS.filter((r) => this.profile.story.unlockedRegions.includes(r)).reverse(); }
  /** Lässt die Karten rechnen, die als Nächstes gebraucht werden. Expeditionen eines Raums würfelt der Server, dort lohnt nur die Zuflucht. */
  private scout() {
    const s = this.session, hub = this.specOf('hub', 'wanderer', HUB_SEED); if (this.screen !== 'game' || !s) { const first = this.prolog?.first; charts.plan(first ? [first, hub] : [hub]); return this.furnish(first ? ['woods'] : this.hubSeen ? [] : ['hub'], first); }
    if (s.state.run.phase !== 'hub') return; const goals = [this.goal, this.open[0], this.lastRegion && this.open.includes(this.lastRegion) ? this.lastRegion : null].filter((r, i, l): r is RegionId => !!r && l.indexOf(r) === i).slice(0, 2);
    if (!this.coop.active) charts.plan([...new Set([...goals, ...this.open])].map((r) => this.specOf(r, 'wanderer', charts.seed(r), this.questOf(r, 'wanderer')))); this.furnish(goals); // Requisiten auch im Raum: Sie gleichen sich von Karte zu Karte fast ganz
  }
  /** am Portal gewähltes Gebiet */ private goal: RegionId | null = null;
  /** Ziel steht fest: Dieses Gebiet kommt bei Karte, Requisiten und Figuren zuerst. Kurz gewartet wird, falls jemand die Karte durchblättert. */
  private head(region: RegionId) { this.audio.prepare?.(region); const s = this.session; if (region === 'hub' || s?.state.run.phase !== 'hub') return; this.goal = region; s.reach = [...new Set([region, ...(s.reach ?? [])])]; this.scoutIn = 0.3; }
  /** Danach die Requisiten: höchstens zwei Gebiete (das gewählte, das neueste, das zuletzt besuchte), sie belegen je rund 30 MB */
  private props = new PropsAhead(); private hubSeen = false; private lastRegion: RegionId | null = null;
  private furnish(regions: RegionId[], /** Karte des ersten Gebiets, falls es keine gewöhnliche ist */ own?: MapSpec | null) {
    this.props.focus(regions); const left = regions.filter((r) => !this.props.has(r)); if (!left.length || this.props.off) return; const r = left[0]!, { tier, detail } = this.render.perf;
    if (!this.props.busy) this.props.build({ spec: own ?? this.specOf(r, 'wanderer', r === 'hub' ? HUB_SEED : charts.seed(r)), q: { tier, shadows: tier !== 'low', detail: detail ?? 0.55 } }, () => { this.scoutIn ||= 0.1; });
  }
  // ---- Sitzungen
  private setSession(s: null) { this.closing = this.told = null; this.talking = false; if (this.prolog?.filming) this.prolog.stop(); this.unload(); this.session?.dispose(); this.session = s; this.render.setLevel(s); this.emit('session', s); }
  /** Baut die Welt auf und wechselt erst dann hinein: Bis dahin gilt für alle anderen Teile die bisherige. */
  private *build(make: () => GameSession, spec?: MapSpec): LoadSteps { if (spec) yield* this.charted(spec); const s = make(), sent = this.sentSetup; yield; yield* this.raise(s); this.enter(s, sent); }
  /** Fehlt die Karte noch, rechnet sie der Helfer zu Ende, statt dass der Hauptfaden dafür stillsteht. */
  private *charted(spec: MapSpec): LoadSteps { charts.want(spec); yield* waitFor(() => charts.has(spec) || charts.off, CHART_MS); }
  /** Solange ein Film läuft, eilt nichts: Erst steht seine eigene Bühne (beide teilen sich Probefiguren und Hauptfaden), dann baut der Helfer die Requisiten fertig. */
  private *furnished(spec: MapSpec): LoadSteps {
    const r = spec.regionId; this.furnish([r], spec); yield* waitFor(() => theDeck.now?.stage !== 'building' || !this.prolog?.filming, STAGE_MS);
    yield* waitFor(() => this.props.has(r) || !this.props.busy || !this.prolog?.filming, PROPS_MS);
  }
  /** Bild der neuen Welt aufbauen, noch ohne hineinzugehen */
  private *raise(s: GameSession): LoadSteps {
    const r = s.map.regionId; this.props.settle(r); if (r === 'hub') this.hubSeen = true; else { this.lastRegion = r; this.goal = null; }
    if (s.state.run.phase === 'hub') s.reach = this.open; else charts.stop(); if (this.render.raiseLevel) yield* this.render.raiseLevel(s.map, s); else this.render.setLevel(s.map);
    if (this.draft) try { yield* this.draft(s.map); } catch (e) { console.error('Karte vorzeichnen', e); } // dann zeichnet die Anzeige selbst
  }
  /** `ready`: Alles Nötige lud schon hinter einem Film, die Ankunft wartet auf nichts mehr. */
  private enter(s: GameSession, sent: string, ready = false) {
    const r = s.map.regionId; this.session?.dispose(); this.session = s; this.unveil(); this.summary = null; this.endT = 0; this.emit('session', s); if (s.role === 'client') (s as ClientSession).enter();
    if (sent !== this.sentSetup) { this.sentSetup = ''; this.syncSetup(); } // der Wanderer änderte sich während des Aufbaus
    this.setPaused(false); this.arriving = s instanceof LocalSession && r !== 'hub' && !ready ? performance.now() + ARRIVE_MS : 0; this.turn('game');
    if (this.loader.curtain && s instanceof ClientSession && this.coop.world !== s) { this.setSession(null); this.go('lobby'); } // der Raum ist währenddessen weitergezogen
    else if (this.alone && document.hidden) this.setPaused(true);
  }
  /** Allein losspielen: beim ersten Mal in die erste Mission, sonst ans Feuer. */
  setOut() { if (this.loader.busy) return; if (this.lobby.needClass || !this.prolog?.begin()) this.enterHub(); }
  /** Was der Anfang (prolog.ts) von der Ablaufsteuerung braucht */
  private stagehand(): PrologHost {
    const app = this; return {
      get profile() { return app.profile; }, get character() { return app.character; }, get session() { return app.session; }, get screen() { return app.before ?? app.screen; }, get roomed() { return app.coop.seated; },
      spec: (seed) => ({ ...app.specOf('woods', 'wanderer', seed), scene: 'prolog' }), hubSpec: () => app.specOf('hub', 'wanderer', HUB_SEED), home: () => new LocalSession(app.specOf('hub', 'wanderer', HUB_SEED), buildSetup(app.profile, app.character!), app.settings.companion),
      clear: () => !app.loader.busy && app.leaveWorld(), turn: (s) => app.turn(s), failed: (e) => app.loadFailed(e, app.coop.seated), changed: () => { app.touch(); app.save(); }, offer: () => { if (!app.ls.get('prologOffer')?.size) return false; app.emit('prologOffer', undefined); return true; }, enterHub: () => app.enterHub(), prepareSounds: () => app.audio.prepare?.('woods'),
      stage: (view, make, quiet, spec) => new Promise((ok, no) => {
        app.dropNext(); app.waiting = false; const steps = function* (this: App): LoadSteps { if (spec) yield* this.charted(spec); if (quiet) yield* this.furnished(spec ?? this.specOf('hub', 'wanderer', HUB_SEED)); const s = make(), sent = this.sentSetup; yield; yield* this.raise(s); ok(() => this.enter(s, sent, quiet)); }.bind(app); if (quiet) app.loader.run(view, steps, no, true); else app.load(view, steps, no);
      }),
    };
  }
  /** Allein in die eigene Zuflucht; als Raumleitung alle Bereiten in die gemeinsame. */
  enterHub() {
    if (this.loader.busy) return;
    if (this.lobby.needClass) { this.coop.again(); return this.go('lobby'); }
    if (this.coop.seated) { if (!this.coop.isLeader) { this.coop.setReady(true); return this.go('lobby'); } return this.synced(() => this.coop.hub()); } this.begin('hub', 'wanderer');
  }
  /** Am Portal gewählt, noch nicht aufgebrochen: Der erste Kampf dieses Gebiets lädt schon, im Raum bei allen. */
  aim(region: RegionId, quest?: string) { if (quest) this.wanted[region] = quest; this.head(region); this.coop.aim(region); }
  startExpedition(region: RegionId, difficulty: DifficultyId, quest?: string) {
    if (quest) this.wanted[region] = quest; const r = this.depart(region, difficulty); if (r.ok) this.audio.prepare?.(region); return r;
  }
  private depart(region: RegionId, difficulty: DifficultyId): { ok: boolean; message?: string } {
    if (this.loader.busy) return { ok: false, message: 'Das Spiel lädt gerade noch. Einen Moment bitte.' };
    if (this.coop.seated && !this.coop.isLeader) return { ok: false, message: 'Die Raumleitung wählt das Ziel.' };
    if (region !== 'hub' && this.character && this.character.inventory.length >= BAG_FULL) return { ok: false, message: `Dein Gepäck ist randvoll: ${this.character.inventory.length} Gegenstände. Zerlege oder verkaufe zuerst etwas.` };
    if (region !== 'hub' && !canEnter(this.profile, region, difficulty)) return { ok: false, message: 'Dieses Gebiet ist noch versiegelt.' };
    if (this.coop.seated) { if (this.lobby.status === 'reconnecting') return { ok: false, message: 'Gerade fehlt die Verbindung zum Server. Einen Moment bitte.' }; if (this.lobby.draining) return { ok: false, message: 'Der Server startet gleich neu. Neue Expeditionen sind erst danach möglich.' }; this.synced(() => this.coop.start(region, difficulty, this.questOf(region, difficulty)?.id)); } else this.begin(region, difficulty); return { ok: true };
  }
  /** Ankunft allein: So lange (Zeitpunkt in ms) hält die Welt höchstens still, bis der erste Kampf zu hören ist. Der Name des Gebiets steht derweil im Bild. */ private arriving = 0;
  private arrives(s: GameSession): boolean {
    if (!this.arriving) return false; if (this.alone && !document.hidden && performance.now() < this.arriving && this.audio.settling?.(s)) return true; this.arriving = 0; return false;
  }
  /** Kein zweiter Mensch in dieser Welt: Sie darf anhalten. */ get alone() { return this.session instanceof LocalSession; }
  /** Vor jeder neuen Welt allein: Raum und bisherige Welt abschließen. false = gerade nicht möglich */
  private leaveWorld(): boolean {
    if (this.awaiting) { this.emit('toast', { text: 'Deine Funde werden noch verbucht. Einen Moment bitte.', tone: 'info' }); return false; }
    if (this.coop.active) this.coop.leave(); // Reste eines gescheiterten oder noch offenen Beitritts
    this.owed = this.behind = null; // Wer jetzt allein weiterspielt, dessen Stand darf nicht mehr still ersetzt werden. Das Konto fragt dann nach.
    if (this.session) this.settle(this.session); return true; // vor dem Setup: Aufstieg und Beute gelten schon in der neuen Welt
  }
  /** `moved` stellt die Figuren um, bevor die Welt zu sehen ist. */
  private begin(regionId: RegionId, difficulty: DifficultyId, why?: LoadView['why'], moved?: (s: LocalSession) => void) {
    const c = this.character; if (!c) return this.go('create'); if (!this.leaveWorld()) return;
    const spec = this.specOf(regionId, difficulty, regionId === 'hub' ? HUB_SEED : charts.seed(regionId), regionId === 'hub' ? null : this.questOf(regionId, difficulty));
    this.enterWorld({ place: regionId, why }, () => { const s = new LocalSession(spec, buildSetup(this.profile, c), this.settings.companion); moved?.(s); return s; }, false, spec);
  }
  /** Film, der auf das laufende Gespräch folgt */ private told: FilmDue | null = null; /** Ein Gespräch ist offen */ private talking = false;
  /** Film, der vor der Heimkehr noch aussteht: Das Kapitel ist mit diesem Lauf zu Ende. */ private closing: FilmDue | null = null;
  /** Baut ihn schon hinter dem Ergebnis vor. */
  private announceFilm(s: GameSession) { this.closing = this.prolog && filmDue(s); if (this.closing) this.prolog!.ahead(this.closing.id, this.closing.cast); }
  private enterWorld(view: LoadView, make: () => GameSession, room = false, spec?: MapSpec) {
    const due = view.place === 'hub' && !view.why ? this.closing : null; this.closing = this.told = null; this.talking = false; if (this.prolog?.filming) this.prolog.stop(); // im Raum geht es schon weiter, während hier noch der Film läuft
    if (due) return void this.prolog!.closing(due.id, due.cast, spec ?? null, make);
    this.dropNext(); this.waiting = false; this.load(view, () => this.build(make, spec), (e) => this.loadFailed(e, room));
  }
  private enterRoom(s: ClientSession) { if (this.session && this.session !== s) this.settle(this.session); if (this.nextWorld === s) this.nextWorld = null; this.enterWorld({ place: s.map.regionId }, () => s, true); }
  private dropNext() { this.nextWorld?.dispose(); this.nextWorld = null; }
  returnToHub() {
    if (this.loader.busy) return; if (!this.coop.seated) return this.enterHub(); if (this.nextWorld) return this.enterRoom(this.nextWorld);
    if (this.session === this.coop.world && this.session?.state.run.phase === 'hub') { this.waiting = false; this.summary = null; return this.go('game'); } // das Ergebnis kam erst, als das Feuer schon brannte
    if (!this.session || this.lobby.phase !== 'run' && this.lobby.phase !== 'hub') return this.go('lobby');
    this.waiting = true; this.emit('toast', { text: 'Gleich geht es zurück ans Feuer …', tone: 'info' });
  }
  abandonRun() { if (this.prolog?.active) return this.prolog.skip(); this.setPaused(false); if (!this.coop.seated) return this.command({ cmd: 'abandon' }); if (this.coop.isLeader) this.coop.abandon(); else this.emit('toast', { text: 'Nur die Raumleitung kann die Expedition abbrechen.', tone: 'info' }); }
  /** Ein laufender Lauf zählt beim Verlassen als Abbruch, ein beendeter wird voll abgerechnet. */
  quitToTitle() { this.prolog?.stop(); if (this.session) this.settle(this.session); this.save(); this.leaveRoom(false); this.setSession(null); this.go('title'); }

  // ---- Raum
  /** Eine Welt des Raums ist da. Eine noch offene Abrechnung und ihr Ergebnis kommen zuerst. */
  private roomWorld(s: ClientSession) { if (this.later) { this.unload(); this.dropNext(); this.nextWorld = s; } else this.enterRoom(s); }
  private get later() { return !!this.awaiting || (this.screen === 'result' && !this.waiting); }
  private roomChanged() {
    const me = this.lobby.players.find((p) => p.local), c = this.character; if (me && c && me.classId === c.classId) this.seated = c.id; if (!this.coop.seated) this.pushIn = 0; this.account.setRoom(this.coop.seated);
    // Die gemeinsame Welt gibt es nicht mehr (der Server hat sich erneuert). Eine Expedition darin ist verbucht, ihre Abrechnung liegt im Konto.
    const s = this.session; if (this.coop.phase === 'lobby' && s instanceof ClientSession && this.screen === 'game' && !this.awaiting && !this.isSettled(s)) { if (s.state.run.phase !== 'hub') this.settleUp(true); else { this.setSession(null); this.go('lobby'); } }
    this.emit('lobby', undefined);
  }
  private heroRefused() { const id = this.seated; if (!id || id === this.profile.activeCharacter || !this.profile.characters.some((c) => c.id === id)) return; this.play(id); this.touch(); }
  /** Der Platz ist weg, ohne dass der Spieler gegangen ist. */
  private roomGone(why: LeaveReason | 'lost', text: string, inRun: boolean) {
    const loading = this.unload(); this.dropNext(); this.waiting = false; const world = loading || this.session instanceof ClientSession; if (inRun) this.settleUp(true); this.setPaused(false); if (world) this.setSession(null);
    if (world && this.screen !== 'result') this.go(why === 'removed' || this.coop.active ? 'lobby' : 'title'); this.emit('toast', { text, tone: why === 'removed' || why === 'left' ? 'info' : 'bad' });
  }
  private leaveRoom(show: boolean) {
    if (!this.coop.active) return; const s = this.session, run = this.coop.phase === 'run' && s instanceof ClientSession && s.state.run.phase !== 'hub' && !(this.settled.has(s) && !this.awaiting);
    // Eben noch umgezogen: Der Server soll mit diesem Stand abrechnen. `ready` wartet auch auf ein Hochladen, das schon läuft; ist nichts offen, kehrt es gleich zurück.
    const last = run && this.coop.seated && !this.awaiting && !this.behind ? this.account.ready() : undefined; if (last) this.pushIn = 0;
    this.dropNext(); this.waiting = false; if (run) this.settleUp(show, last ? 18 : 10); this.coop.leave(last);
  }
  /** Bis zur Abrechnung ruht der Spielstand. */
  private settleUp(show: boolean, left = 10) { if (this.session) this.settled.add(this.session); this.awaiting = { left, show }; }
  /** Der Server hat einen Lauf verbucht: seinen Stand übernehmen, dann das Ergebnis zeigen. Kann mehrfach eintreffen. */
  private async booked(r: RunReceipt) {
    if (this.receipts.has(r.runId)) return; this.receipts.add(r.runId); const s = this.session, world = s instanceof ClientSession && s.state.run.phase !== 'hub', show = this.awaiting ? this.awaiting.show : !this.loader.busy && (world || this.screen !== 'game');
    if (world) { this.settled.add(s); if (show) this.announceFilm(s); } if (this.coop.seated) this.awaiting ??= { left: 10, show }; // eine Welt, die währenddessen eintrifft, wartet in nextWorld
    await this.adoptBooked(r); this.awaiting = null; void this.account.seenRuns([r.runId]);
    if (!show) { if (this.nextWorld) this.enterRoom(this.nextWorld); return; } this.summary = r.summary; this.setPaused(false); this.waiting = false; this.go('result');
  }
  /** Stand mit der Abrechnung übernehmen (`useProfile`, still). Wurde hier inzwischen weitergespielt, ersetzt ihn das Konto nicht, sondern lässt den Spieler wählen. */
  private async adoptBooked(r: RunReceipt) { const q = await this.account.adoptBooked(r); this.owed = q.ok || q.code === 'save_conflict' ? null : { stand: r, in: 5 }; }
  /** Fragt nach Abrechnungen, die auf anderem Weg nicht ankamen. */
  private async collect() {
    if (this.asking) return; this.asking = true;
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
    const w = this.awaiting, o = this.owed; if (this.pushIn > 0 && (this.pushIn -= dt) <= 0) void this.syncRoom();
    if (this.behind && !this.wearing && (this.behind.in -= dt) <= 0) void this.catchUp().then(() => this.syncSetup());
    const world = this.session; if (o && (!world || this.isSettled(world) || (world instanceof ClientSession && world.state.run.phase === 'hub')) && (o.in -= dt) <= 0) { o.in = 5; void this.collect(); }
    if (!w || this.lobby.status === 'reconnecting') return; const before = w.left; w.left -= dt; if (Math.floor(before / 2) !== Math.floor(w.left / 2)) void this.collect(); if (w.left > 0 || this.awaiting !== w) return;
    this.awaiting = null; this.owed = { stand: null, in: 5 }; this.emit('toast', { text: 'Der Server antwortet nicht. Deine Auswertung ist in deinem Konto gesichert.', tone: 'info' });
    if (this.nextWorld) this.enterRoom(this.nextWorld); else if (this.screen === 'game') { this.setSession(null); this.go(this.coop.active ? 'lobby' : 'title'); }
  }
  /** Lädt den Stand hoch; vorher muss eine ausstehende Abrechnung da sein. */
  private async upload(): Promise<{ rev: number } | { error: string }> {
    for (let i = 0; this.awaiting && i < 60; i++) await new Promise((ok) => setTimeout(ok, 200)); if (this.owed || !this.coop.seated) await this.collect();
    if (this.behind && !(await this.catchUp())) return { error: 'Deine Ausrüstung wird noch abgeglichen. Versuche es gleich noch einmal.' };
    if (this.awaiting || this.owed?.stand) return { error: 'Deine letzte Expedition wird noch verbucht. Versuche es gleich noch einmal.' }; const r = await this.account.ready(); return r.ok ? { rev: r.rev } : { error: r.message };
  }
  private syncRoom(): Promise<void> { const p = this.pushRoom().finally(() => { if (this.syncing === p) this.syncing = null; }); return (this.syncing = p); }
  private async pushRoom() { this.pushIn = 0; if (this.awaiting || !this.coop.seated) return; const r = await this.upload(); if ('error' in r) { if (!this.awaiting && this.coop.seated) this.emit('toast', { text: r.error, tone: 'bad' }); } else this.coop.hero(r.rev); }
  /** Erst den eigenen Stand melden, dann handeln: Der Server rechnet mit dem, was er kennt. */
  private synced(then: () => void) { const p = this.pushIn > 0 ? this.syncRoom() : this.syncing; if (p) void p.then(then); else then(); }
  setCompanion(id: CompanionId) { this.updateSettings((s) => { s.companion = id; }); if (this.coop.seated) this.pushIn ||= 1; else if (this.alone && this.session!.state.run.phase === 'hub') this.rebuildHub('mate'); }
  command(c: GameCommand) { this.session?.command(c); }
  setPaused(v: boolean) { if (this.paused === v) return; this.paused = v; this.emit('paused', v); }
  // ---- Spielstand
  act(a: MetaAction) {
    const c = this.character; if (!c) return { ok: false, message: 'Kein Wanderer gewählt' }; if (this.awaiting) return { ok: false, message: 'Deine Funde werden noch verbucht. Einen Moment bitte.' }; if (this.wearing || this.behind) return { ok: false, message: 'Deine Ausrüstung wird gerade abgeglichen. Einen Moment bitte.' };
    const before = JSON.stringify(this.profile.hub.buildings), r = a(this.profile, c); if (r.ok) this.touch();
    if (r.ok && before !== JSON.stringify(this.profile.hub.buildings)) this.rebuildHub(); return r;
  }
  /** Der Fund gehört danach dem Charakter und ist in der Beute als vergeben vermerkt. Beides liegt im selben Speichervorgang. */
  async wearFind(uid: string, slot?: EquipSlot): Promise<ActionResult> {
    const s = this.session, c = this.character, over = { ok: false, message: 'Diese Expedition ist schon abgerechnet.' }; if (!s || !c || s.state.run.phase === 'hub' || this.isSettled(s) || this.awaiting) return over;
    const loot = this.lootOf(s), item = loot.items.find((i) => i.uid === uid && !loot.claimed?.includes(uid)); if (!item) return { ok: false, message: 'Diesen Fund hast du nicht bei dir.' };
    if (this.wearing || this.behind) return { ok: false, message: 'Deine Ausrüstung wird gerade abgeglichen. Einen Moment bitte.' }; const put = equipFind(item, slot);
    if (s instanceof LocalSession) { const r = put(this.profile, c); if (r.ok) { (loot.claimed ??= []).push(uid); this.touch(); } return r; }
    if (this.lobby.status === 'reconnecting') return { ok: false, message: 'Die Verbindung zum Server fehlt gerade. Einen Moment bitte.' };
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
      const a = await this.coop.wear(uid, slot, u.rev); if (!a) { this.behind = { in: 0 }; await this.catchUp(); return !!this.character?.equipment && Object.values(this.character.equipment).some((i) => i?.uid === uid); }
      if (a.ok) { const l = this.session && this.lootOf(this.session); if (l && !l.claimed?.includes(uid)) l.claimed = [...(l.claimed ?? []), uid]; this.behind = { rev: a.rev, in: 0 }; await this.catchUp(); return true; }
      this.refusal = a.message ?? this.refusal; if (!a.stale || again) return false; this.behind = { in: 0 }; await this.catchUp();
    }
  }
  /** Der Wunsch kam verspätet an und gilt doch: den Stand des Servers holen, bevor hier etwas darauf aufbaut. */
  private wornLate(uid: string, rev: number) { const l = this.session && this.lootOf(this.session); if (l && !l.claimed?.includes(uid)) l.claimed = [...(l.claimed ?? []), uid]; if (!this.wearing && !this.awaiting) this.behind ??= { rev, in: 0 }; }
  /** Holt den Stand, den der Server beim Anlegen geschrieben hat. false = noch nicht gelungen, `roomTime` versucht es weiter */
  private async catchUp(): Promise<boolean> { const b = this.behind; if (!b) return true; b.in = 3; const r = await this.account.catchUp(b.rev); if ((r.ok || r.code === 'save_conflict') && this.behind === b) this.behind = null; return !this.behind; }
  /** Ein Ausbau steht sofort in der Basis: Welt neu aufbauen, der Held bleibt an seinem Platz. In Räumen tut das der Server. */
  private rebuildHub(why: 'build' | 'mate' = 'build') {
    const old = this.session; if (!(old instanceof LocalSession) || old.state.run.phase !== 'hub') return;
    const at = old.world.players.map((p) => ({ own: p.id === old.localId, x: p.x, z: p.z, facing: p.facing }));
    if (this.coop.seated) return this.enterHub(); this.begin('hub', 'wanderer', why, (s) => { for (const p of s.world.players) { const o = at.find((a) => a.own === (p.id === s.localId)); if (o) { const f = s.world.freeSpot(o.x, o.z, p.radius); p.x = p.px = f.x; p.z = p.pz = f.z; p.facing = o.facing; } } });
  }
  updateSettings(fn: (s: SettingsSave) => void, quiet = false) { fn(this.profile.settings); if (!quiet) this.applySettings(); this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8; if (!quiet) this.emit('settings', undefined); }
  private applySettings() { this.render.applySettings(this.settings); this.input.applySettings(this.settings); this.audio.applySettings(this.settings); }
  /** Änderungen werden kurz gebündelt und dann gespeichert. */
  private touch() { this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8; this.syncSetup(); if (this.coop.seated) this.pushIn ||= 1; this.emit('profile', undefined); }
  /** Meldet einen geänderten Charakter an die eigene Welt, unveränderte Werte nicht erneut. */
  private syncSetup() {
    const c = this.character; if (!c) return; const setup = buildSetup(this.profile, c), j = JSON.stringify(setup); if (j === this.sentSetup) return; this.sentSetup = j;
    this.session?.command({ cmd: 'setup', setup });
  }
  private save() { this.saveIn = 0; if (this.dirty) { this.dirty = false; const p = this.snapshot(); if (p.openRun) this.runSaved = p.openRun.time; this.write(p); } }
  /** Laufende, nicht abgerechnete Expedition dieses Geräts. Aus Räumen nicht: Die verbucht der Server. */
  private openRun(): OpenRun | null {
    const s = this.session, c = this.character; if (!(s instanceof LocalSession) || !c || this.isSettled(s) || isProlog(s)) return null; // die erste Mission merkt sich nur ihren Rastpunkt
    const { phase, regionId, difficulty, seed, time, cleared, secrets, bossDown, quest } = s.state.run; return phase === 'hub' ? null : { id: s.runId, characterId: c.id, savedAt: Date.now(), phase, regionId, difficulty, seed, time, cleared, secrets, bossDown, ...(quest ? { quest: { ...quest, marks: [] } } : {}), loot: this.lootOf(s) };
  }
  /** Spielstand, wie er auf das Gerät gehört: samt Zwischenstand. Nach der Abrechnung fehlt dieser, beides ändert sich also in einem Speichervorgang. */
  private snapshot(): ProfileSave { const openRun = this.openRun(); return openRun ? { ...this.profile, openRun } : this.profile; }
  /** Merkt den Lauf zum Speichern vor, falls er seit dem letzten Zwischenstand weiterging. */
  private noteRun() { const r = this.openRun(); if (r && r.time !== this.runSaved) this.dirty = true; }
  /** Geräumte Orte, gefallener Boss, Laufende und seltene Funde werden sofort gesichert. */
  private watchRun() {
    const s = this.session; if (!(s instanceof LocalSession) || s.state.run.phase === 'hub' || isProlog(s)) return; const r = s.state.run; let m = r.cleared.length + (r.bossDown || r.quest?.complete ? 1e3 : 0) + (r.quest?.done ?? 0) * 40 + (r.phase === 'active' ? 0 : 2e3);
    for (const i of this.lootOf(s).items) if (rank(i.rarity) >= rank('epic')) m += 1e4; if (m === this.runMark) return; this.runMark = m; if (this.isSettled(s)) return; this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8;
  }
  /** Die Seite wurde mitten in einer Expedition verworfen: genau einmal abrechnen wie beim Weg zum Titel. Erst auf einer Kopie, damit ein unbrauchbarer Zwischenstand nichts beschädigt. */
  private recover() {
    const r = this.profile.openRun; if (!r) return; delete this.profile.openRun; const p = structuredClone(this.profile), c = p.characters.find((x) => x.id === r.characterId);
    if (c && p.lastRun !== r.id) try {
      const summary = inWorldOf(p, c, () => applyRunResult(p, c, r as unknown as RunState, r.loot, r.phase === 'victory')); p.lastRun = r.id; this.profile = p;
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
  get inMenu() { const { lost, conflict, recovered } = this.system; return this.screen === 'title' && !this.session && !this.nextWorld && !this.coop.active && !this.awaiting && !lost && !conflict && !recovered && !this.uiBusy(); }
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
    const p = structuredClone(this.profile), c = p.characters.find((x) => x.id === p.activeCharacter); if (!c) return this.save();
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
  }
  /** Keine Welt, kein Raum, nichts offen: Der Spielstand darf gewechselt werden. */
  get idle() { return !this.session && !this.nextWorld && !this.coop.active && !this.awaiting && !this.system.conflict; }
  /** Anderer Spielstand geladen: Welt und Raum gehören zum alten. */
  private adopted() {
    this.prolog?.stop();    this.leaveRoom(false); this.owed = this.behind = null; this.waiting = false; this.summary = null; this.setPaused(false); this.setSession(null); this.setSystem({ recovered: null }); this.recover(); this.store.adjusted(this.profile); this.touch(); this.save(); this.emit('settings', undefined); this.go('title');
  }
  // ---- Koop
  /** Für den Raum braucht es einen Charakter; ein bestehender Platz wird vorher geräumt. */
  private openLobby(start: () => void) {
    if (!this.character) { this.emit('toast', { text: 'Wähle zuerst deinen Wanderer.', tone: 'info' }); this.go('create'); return false; }
    this.prolog?.stop(); if (this.session && isProlog(this.session)) { this.settle(this.session); this.setPaused(false); this.setSession(null); } // eine Einladung gilt sofort, der Rastpunkt bleibt
    if (this.coop.active) this.leaveCoop(); start(); return true;
  }
  /** Eigener Raum: Eine alte Einladung in der Adresse soll nach dem Neuladen nicht davor stehen. */
  hostCoop() { if (this.openLobby(() => this.coop.open())) history.replaceState(null, '', location.pathname); }
  /** Start der Seite: Saß dieses Gerät vor dem Neuladen in einem Raum, geht es dorthin zurück. */
  resumeCoop() { const code = this.coop.hint; if (!code || !this.character || (this.invite && this.invite !== code)) return false; if (this.invite) { this.invite = null; history.replaceState(null, '', location.pathname); } this.go('lobby'); this.openLobby(() => this.coop.resume()); return true; }
  joinCoop(c: string) { if (this.openLobby(() => this.coop.join(c))) { this.invite = null; history.replaceState(null, '', location.pathname); } else this.invite = cleanCode(c) || this.invite; }
  setReady(v: boolean) { this.synced(() => this.coop.setReady(v)); }
  coopHero(id: string): ActionResult {
    const c = this.profile.characters.find((x) => x.id === id); if (!c) return { ok: false, message: 'Diesen Wanderer gibt es nicht mehr.' }; if (this.locked) return { ok: false, message: 'Während einer Expedition kannst du den Wanderer nicht wechseln.' };
    if (this.coop.taken.includes(c.classId)) return { ok: false, message: 'Diese Klasse ist schon vergeben.' }; this.play(id); this.touch(); if (this.lobby.needClass) this.coop.again(); return { ok: true };
  }
  kickPlayer(slot: number): ActionResult { if (!this.coop.isLeader) return { ok: false, message: 'Das entscheidet die Raumleitung.' }; if (this.lobby.phase === 'run') return { ok: false, message: 'Während einer Expedition geht das nicht.' }; this.coop.kick(slot); return { ok: true }; }
  /** Raum verlassen. Die anderen spielen weiter; eine gemeinsame Expedition endet hier und wird abgerechnet. */
  leaveCoop() { const world = this.session instanceof ClientSession; this.leaveRoom(true); if (!world) return; this.setPaused(false); this.setSession(null); if (this.screen !== 'result') this.go('title'); }
  // ---- Bild
  frame(dt: number) {
    this.loader.tick(); const s = this.session;
    if (s && this.screen === 'game') {
      if (!((this.paused || this.system.lost || this.system.conflict) && this.alone) && !this.arrives(s) && !(this.alone && this.loader.veiled)) { const c = this.character; if (c) { c.playTime += dt; c.playedAt = Date.now(); } s.update(dt, this.input.sample(s, this.render)); }
      for (const e of s.drain()) this.onSim(e, s);
      if (this.told && !this.talking) { const f = this.told; this.told = null; this.prolog?.interlude(f.id, f.cast); }
      const r = s.state.run; if (isProlog(s)) this.prolog?.follow(dt); else if (r.phase === 'victory' || r.phase === 'failed') { this.endT += dt; if (s instanceof LocalSession) { if (this.endT > 3) this.finishRun(s); } else if (!this.isSettled(s)) { if (this.pushIn > 0) void this.syncRoom(); this.settleUp(true); } }
    }
    this.roomTime(dt); this.watchRun(); if (!this.loader.busy || (this.loader.quiet && this.screen === 'film' && this.prolog?.filming)) { this.render.frame(this.session, dt); this.loader.drawn(this.whole); } // beim Aufbau stünde ein halbes Bild da
    this.audio.update(this.session, this.before ?? this.screen, dt); this.emit('frame', { dt });
    if (this.saveIn > 0 && (this.saveIn -= dt) <= 0) this.save(); if (this.scoutIn > 0 && (this.scoutIn -= dt) <= 0) this.scout();
    if ((this.saveT += dt) > RUN_SAVE) { this.saveT = 0; this.noteRun(); this.save(); }
  }
  /** Zeigt das Bild schon alles? In einer Welt gehört die eigene Figur dazu, allein auch der Klang des ersten Kampfs: Vorher nähme die Welt nichts an. */
  private get whole(): boolean { const s = this.session; return !s || this.screen !== 'game' || ((!this.arriving || this.paused) && s.state.actors.some((a) => a.id === s.localId)); }
  private onSim(e: SimEvent, s: GameSession) {
    this.render.handle(e, s); this.audio.handle(e, s); this.emit('sim', e);
    if ('playerId' in e && e.playerId !== s.localId) return;
    if (e.type === 'dialog') { this.talking = true; const id = talkFilm(e.dialog.id), cast = id && this.prolog && partyOf(s); if (id && cast) this.prolog!.ahead(id, cast); /* baut vor, während man noch liest */ } else if (e.type === 'dialogClose') this.talking = false; else if (e.type === 'story' && s.state.run.phase === 'hub' && TALK_FILM[e.flag] && this.prolog) { const cast = partyOf(s); if (cast) { this.told = { id: TALK_FILM[e.flag]!, cast }; this.prolog.ahead(this.told.id, cast); } }
    if (e.type === 'dialog') this.emit('dialog', e.dialog); else if (e.type === 'panel') this.emit('panel', e.panel); else if (e.type === 'toast') this.emit('toast', e); else if (e.type === 'scene') this.rerun(e.scene);
    // Aus gemeinsamen Expeditionen verbucht der Server die Geschichte, aus der Zuflucht der Browser.
    else if (e.type === 'story' && (s instanceof LocalSession || s.state.run.phase === 'hub')) this.story(e.flag);
  }
  /** Am Feuer gewünscht: den Anfang noch einmal sehen oder spielen */
  private rerun(what: 'film' | 'prolog') { if (!this.prolog?.canWatch) return this.emit('toast', { text: 'Das geht nur, wenn du allein am Feuer sitzt.', tone: 'info' }); if (what === 'film') this.prolog.watch(); else this.prolog.repeat(); }
  private story(flag: string) { recordStory(this.profile, flag); this.touch(); }
  // ---- Abrechnung solo: je Welt genau einmal, unabhängig vom Bildschirm
  private isSettled(s: GameSession) { return this.settled.has(s); }
  private lootOf(s: GameSession): RunPlayerLoot { return s.state.run.loot[s.localId] ?? { xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }; }
  private settle(s: GameSession): boolean {
    if (!(s instanceof LocalSession) || s.state.run.phase === 'hub' || !this.character || this.isSettled(s)) return false;
    for (const e of s.drain()) if (e.type === 'story' && e.playerId === s.localId) this.story(e.flag); // die Welt wird nicht mehr gezeigt, Geschichte bleibt
    this.settled.add(s); if (isProlog(s)) { this.touch(); this.save(); return false; } this.profile.lastRun = s.runId; const r = s.state.run; this.summary = applyRunResult(this.profile, this.character, r, this.lootOf(s), r.phase === 'victory'); this.touch(); this.save(); return true;
  }
  private finishRun(s: GameSession) { if (!this.settle(s)) return; this.announceFilm(s); this.go('result'); }
}

const RELOADED = 'rogue-duo-eclipse:neu-geladen';
/** Lädt die neue Fassung. Hat das binnen einer Minute schon einmal nicht geholfen, nicht in einer Schleife. */
function reloadOnce(flush: () => Promise<boolean>): boolean {
  try { if (Date.now() - Number(sessionStorage.getItem(RELOADED) ?? 0) < 60_000) return false; sessionStorage.setItem(RELOADED, String(Date.now())); } catch { return false; }
  void flush().finally(() => location.reload()); return true;
}

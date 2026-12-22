import type { AccountApi, AppApi, AppEvents, AudioApi, GameSession, InputApi, RenderApi, ScreenId, SystemState } from '../contracts/app';
import type { ClassId, CompanionId, DifficultyId, RegionId } from '../contracts/ids';
import type { MetaAction, OpenRun, ProfileSave, RunSummary, SettingsSave, ActionResult } from '../contracts/meta';
import type { GameCommand, RunPlayerLoot, RunState, SimEvent } from '../contracts/sim';
import { rank } from '../data/items';
import { StaleSaveError, type SaveStore } from '../meta/save';
import { NewerSaveError } from '../meta/saving/envelope';
import { newCharacter } from '../meta/profile';
import { buildSetup } from '../meta/setup';
import { applyRunResult, canEnter, type RunOutcome } from '../meta/actions';
import { LocalSession } from './LocalSession';
import { Coop, cleanCode, type EndMsg } from '../net/Coop';
import { ClientSession } from '../net/ClientSession';
import { noAccount } from './account';
import { recordStory } from '../meta/story';

/** Sekunden zwischen zwei Zwischenständen eines Laufs, falls nichts Wichtiges geschieht: So viel kostet ein Absturz im Vordergrund höchstens. */
const RUN_SAVE = 15;

/** Ablaufsteuerung: Bildschirme, Spielstand, Sitzungen. Einziger Ort, der alle Teilsysteme kennt. */
export class App implements AppApi {
  screen: ScreenId = 'loading'; session: GameSession | null = null; summary: RunSummary | null = null; paused = false;
  private ls = new Map<string, Set<(e: any) => void>>(); private saveT = 0; /** Sekunden bis zum gebündelten Speichern, 0 = keins vorgemerkt */ private saveIn = 0; private saveFailed = false; private dirty = false; private endT = 0;
  /** Client: neue Welt des Hosts, solange noch der Ergebnisbildschirm offen ist */ private nextWorld: ClientSession | null = null; private waiting = false;
  /** bereits abgerechnete Welten */ private settled = new WeakSet<GameSession>(); /** zuletzt an Welt und Mitspieler gemeldeter Charakter */ private sentSetup = '';
  /** Laufzeit und Wegmarke (geräumte Orte, Boss, seltene Funde), die der letzte Zwischenstand enthält */ private runSaved = -1; private runMark = 0;
  system: SystemState = { lost: false, conflict: false, saveError: null, recovered: null };
  invite: string | null = /[?&]koop=/i.test(location.search) ? cleanCode(location.search) : null;
  readonly coop = new Coop({
    setup: () => buildSetup(this.profile, this.character!), signalingUrl: () => this.settings.signalingUrl, changed: () => this.emit('lobby', undefined),
    inWorld: () => !!this.session, allReady: () => this.partnerReady(), clientStart: (s) => this.clientStart(s), lostRun: (m) => this.lostRun(m),
    partnerGone: (inWorld) => this.partnerGone(inWorld), toast: (text, tone) => this.emit('toast', { text, tone }),
  });
  constructor(public profile: ProfileSave, private store: SaveStore, private render: RenderApi, private input: InputApi, private audio: AudioApi, readonly account: AccountApi = noAccount()) {
    if (store.volatile) this.system.saveError = 'Dieser Browser speichert nichts. Dein Fortschritt endet mit dem Schließen der Seite.';
    this.recover(); this.applySettings(); render.onLost?.((v) => this.imageLost(v));
    addEventListener('pagehide', () => this.saveNow());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.saveNow(); if (this.alone && this.screen === 'game') this.setPaused(true); return; }
      this.coop.wake();
      if (this.openRun()) { this.dirty = true; this.saveT = RUN_SAVE; } // zeigt gleich, ob inzwischen ein anderes Fenster weitergespielt hat
    });
  }
  get lobby() { return this.coop?.lobby ?? { status: 'offline' as const, role: null, code: '', link: '', error: null, ping: 0, players: [], manual: null }; }
  get character() { return this.profile.characters.find((c) => c.id === this.profile.activeCharacter) ?? null; }
  get settings() { return this.profile.settings; }
  on<K extends keyof AppEvents>(t: K, fn: (e: AppEvents[K]) => void) { let s = this.ls.get(t); if (!s) this.ls.set(t, (s = new Set())); s.add(fn); return () => { s!.delete(fn); }; }
  emit<K extends keyof AppEvents>(t: K, e: AppEvents[K]) { this.ls.get(t)?.forEach((f) => f(e)); }

  go(s: ScreenId) { this.screen = s; if (s === 'title') this.render.setBackdrop({ kind: 'title' }); else if (s === 'game') this.render.setBackdrop(null); this.emit('screen', s); }
  // ---- Charaktere
  /** Mitten in einem Lauf steht der Charakter fest: Figur, Vorhersage und Beute gehören zu ihm. */
  private get locked() { const s = this.session; return !!s && s.state.run.phase !== 'hub' && !this.isSettled(s); }
  createCharacter(name: string, classId: ClassId) { const c = newCharacter(name.trim().slice(0, 16) || 'Wanderer', classId); this.profile.characters.push(c); if (!this.locked) this.profile.activeCharacter = c.id; this.touch(); this.save(); return c; }
  selectCharacter(id: string) { if (this.locked) return this.denyChange(); if (!this.profile.characters.some((c) => c.id === id)) return; this.profile.activeCharacter = id; this.touch(); }
  deleteCharacter(id: string) {
    const active = this.profile.activeCharacter === id; if (active && this.locked) return this.denyChange();
    this.profile.characters = this.profile.characters.filter((c) => c.id !== id); if (active) this.profile.activeCharacter = this.profile.characters[0]?.id ?? null;
    if (!this.character) { this.leaveCoop(); if (this.session) { this.setSession(null); this.go('title'); } } this.touch(); this.save();
  }
  private denyChange() { this.emit('toast', { text: 'Während einer Expedition bleibt dein Wanderer derselbe.', tone: 'info' }); }
  // ---- Sitzungen
  private setSession(s: GameSession | null) { this.session?.dispose(); this.session = s; this.render.setLevel(s?.map ?? null); this.emit('session', s); }
  enterHub() { this.begin('hub', 'wanderer'); }
  startExpedition(region: RegionId, difficulty: DifficultyId) {
    if (this.isClient) return { ok: false, message: 'Der Host wählt das Ziel der Expedition.' };
    if (region !== 'hub' && !canEnter(this.profile, region, difficulty)) return { ok: false, message: 'Dieses Gebiet ist noch versiegelt.' };
    this.begin(region, difficulty); return { ok: true };
  }
  private get isClient() { return this.coop.isGuest; }
  /** Kein zweiter Mensch in dieser Welt: Sie darf anhalten. */ get alone() { return !!this.session && this.session.role !== 'client' && !this.coop.partnerInWorld; }
  private begin(regionId: RegionId, difficulty: DifficultyId) {
    const c = this.character; if (!c) return this.go('create'); if (this.isClient) return;
    // Reste eines gescheiterten oder noch offenen Beitritts dürfen den Solo-Start nicht blockieren.
    if (this.coop.active && (!this.coop.isHost || this.lobby.status === 'failed')) this.coop.leave();
    if (this.session) this.settle(this.session); // vor dem Setup: Aufstieg und Beute gelten schon in der neuen Welt
    const seed = regionId === 'hub' ? 7 : (Math.random() * 2 ** 31) | 0, duo = this.coop.isHost && this.coop.hasPartner;
    const s = new LocalSession({ regionId, seed, difficulty, buildings: { ...this.profile.hub.buildings } }, buildSetup(this.profile, c), duo ? null : this.settings.companion, this.coop.isHost ? 'host' : 'solo');
    if (duo) this.coop.bind(s); this.enterWorld(s);
  }
  private enterWorld(s: GameSession) {
    if (this.session && this.session !== s) this.settle(this.session); if (this.nextWorld === s) this.nextWorld = null; this.dropNext();
    this.waiting = false; this.summary = null; this.endT = 0; this.setSession(s); if (s.role === 'client') (s as ClientSession).enter(); this.setPaused(false); this.go('game');
  }
  /** Gast: Die wartende Welt entfällt. Lief darin ein ganzer Lauf, während er noch auf dem Ergebnisbildschirm stand, gehört ihm dessen Beute trotzdem. */
  private dropNext(): boolean {
    const n = this.nextWorld; this.nextWorld = null; if (!n) return false; this.finishRemote(n); const p = n.state.run.phase, done = (p === 'victory' || p === 'failed') && this.settle(n); n.dispose(); return done;
  }
  /** Gast: Der Host hat eine neue Welt gestartet. Ein noch offener Lauf wird erst abgerechnet und gezeigt. */
  private clientStart(s: ClientSession) {
    const old = this.session, ended = !!old && this.settle(old), skipped = this.dropNext(); if (ended || skipped) { this.setPaused(false); this.go('result'); this.waiting = false; }
    if (this.screen === 'result' && !this.waiting) this.nextWorld = s; else this.enterWorld(s);
  }
  /** Host: Der Mitspieler ist bereit. In der Zuflucht kommt er sofort dazu, im Lauf erst danach. */
  private partnerReady() {
    if (!this.session || this.session.state.run.phase === 'hub') return this.enterHub();
    this.emit('toast', { text: 'Dein Mitspieler ist bereit. Er stößt nach dieser Expedition zu dir.', tone: 'info' }); this.coop.notify('Der Gastgeber ist noch auf einer Expedition. Du stößt danach zu ihm.');
  }
  returnToHub() {
    if (!this.isClient) return this.enterHub();
    if (this.nextWorld) return this.enterWorld(this.nextWorld);
    if (!this.session) return this.go('lobby'); // Platz war weg oder Seite neu geladen: Bereit melden geht nur dort
    this.waiting = true; this.emit('toast', { text: 'Warte auf den Host …', tone: 'info' });
  }
  abandonRun() { this.setPaused(false); if (this.isClient) this.emit('toast', { text: 'Nur der Host kann die Expedition abbrechen.', tone: 'info' }); else this.command({ cmd: 'abandon' }); }
  /** Ein laufender Lauf zählt beim Verlassen als Abbruch, ein beendeter wird voll abgerechnet. */
  quitToTitle() { if (this.session) this.settle(this.session); this.dropNext(); this.save(); if (this.coop.active) this.coop.leave(); this.setSession(null); this.go('title'); }
  /** Mitspieler endgültig weg: Der Host spielt mit KI-Begleiter weiter, der Client rechnet ab und kehrt zurück. */
  private partnerGone(inWorld: boolean, own = false) {
    const s = this.session; this.waiting = false;
    if (s instanceof LocalSession) {
      const c = this.character, p = s.state.run.phase; if (!inWorld || !c || p === 'victory' || p === 'failed' || s.state.actors.some((a) => a.kind === 'companion' && a.ownerId === s.localId && !a.dead)) return;
      s.world.addCompanion(s.localId, this.settings.companion, c.level); return;
    }
    const ended = !!s && this.settle(s, { disconnected: !own && s.state.run.phase === 'active' }), skipped = this.dropNext(), done = ended || skipped; this.setPaused(false); this.setSession(null);
    if (done) this.go('result'); else if (this.screen !== 'result') this.go(this.isClient ? 'lobby' : 'title');
  }
  setCompanion(id: CompanionId) { this.updateSettings((s) => { s.companion = id; }); if (this.alone && this.session!.state.run.phase === 'hub') this.rebuildHub(); }
  command(c: GameCommand) { this.session?.command(c); }
  setPaused(v: boolean) { if (this.paused === v) return; this.paused = v; this.emit('paused', v); }
  // ---- Spielstand
  act(a: MetaAction) {
    const c = this.character; if (!c) return { ok: false, message: 'Kein Charakter' };
    const before = JSON.stringify(this.profile.hub.buildings), r = a(this.profile, c); if (r.ok) this.touch();
    if (r.ok && before !== JSON.stringify(this.profile.hub.buildings)) this.rebuildHub(); return r;
  }
  /** Ein Ausbau steht sofort in der Basis: Welt neu aufbauen, alle bleiben an ihrem Platz. */
  private rebuildHub() {
    const old = this.session; if (!(old instanceof LocalSession) || old.state.run.phase !== 'hub') return;
    const at = old.world.players.map((p) => ({ own: p.id === old.localId, x: p.x, z: p.z, facing: p.facing })); this.enterHub();
    const s = this.session; if (!(s instanceof LocalSession) || s === old) return;
    for (const p of s.world.players) { const o = at.find((a) => a.own === (p.id === s.localId)); if (o) { const f = s.world.freeSpot(o.x, o.z, p.radius); p.x = p.px = f.x; p.z = p.pz = f.z; p.facing = o.facing; } }
  }
  updateSettings(fn: (s: SettingsSave) => void) { fn(this.profile.settings); this.applySettings(); this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8; this.emit('settings', undefined); }
  private applySettings() { this.render.applySettings(this.settings); this.input.applySettings(this.settings); this.audio.applySettings(this.settings); }
  /** Änderungen werden kurz gebündelt und dann gespeichert. */
  private touch() { this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8; this.syncSetup(); this.emit('profile', undefined); }
  /** Meldet einen geänderten Charakter einheitlich an die eigene Welt und den Mitspieler, unveränderte Werte nicht erneut. */
  private syncSetup() {
    const c = this.character; if (!c) return; const setup = buildSetup(this.profile, c), j = JSON.stringify(setup); if (j === this.sentSetup) return; this.sentSetup = j;
    if (this.session instanceof LocalSession) this.session.command({ cmd: 'setup', setup }); this.coop.setupChanged();
  }
  private save() { this.saveIn = 0; if (this.dirty) { this.dirty = false; const p = this.snapshot(); if (p.openRun) this.runSaved = p.openRun.time; this.write(p); } }
  /** Laufende, nicht abgerechnete Expedition dieses Geräts. Gäste nicht: Sie kehren über ihren Platz beim Host zurück (Coop), sonst zählte ihr Lauf doppelt. */
  private openRun(): OpenRun | null {
    const s = this.session, c = this.character; if (!(s instanceof LocalSession) || !c || this.isSettled(s)) return null;
    const { phase, regionId, difficulty, seed, time, cleared, secrets, bossDown } = s.state.run; return phase === 'hub' ? null : { id: s.runId, characterId: c.id, savedAt: Date.now(), phase, regionId, difficulty, seed, time, cleared, secrets, bossDown, loot: this.lootOf(s) };
  }
  /** Spielstand, wie er auf das Gerät gehört: samt Zwischenstand. Nach der Abrechnung fehlt dieser, beides ändert sich also in einem Speichervorgang. */
  private snapshot(): ProfileSave { const openRun = this.openRun(); return openRun ? { ...this.profile, openRun } : this.profile; }
  /** Merkt den Lauf zum Speichern vor, falls er seit dem letzten Zwischenstand weiterging. */
  private noteRun() { const r = this.openRun(); if (r && r.time !== this.runSaved) this.dirty = true; }
  /** Geräumte Orte, gefallener Boss, Laufende und seltene Funde werden sofort gesichert. */
  private watchRun() {
    const s = this.session; if (!(s instanceof LocalSession) || s.state.run.phase === 'hub') return; const r = s.state.run; let m = r.cleared.length + (r.bossDown ? 1e3 : 0) + (r.phase === 'active' ? 0 : 2e3);
    for (const i of this.lootOf(s).items) if (rank(i.rarity) >= rank('epic')) m += 1e4; if (m === this.runMark) return; this.runMark = m; if (this.isSettled(s)) return; this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8;
  }
  /** Die Seite wurde mitten in einer Expedition verworfen: genau einmal abrechnen wie beim Weg zum Titel. Erst auf einer Kopie, damit ein unbrauchbarer Zwischenstand nichts beschädigt. */
  private recover() {
    const r = this.profile.openRun; if (!r) return; delete this.profile.openRun; const p = structuredClone(this.profile), c = p.characters.find((x) => x.id === r.characterId);
    if (c && p.lastRun !== r.id) try {
      const summary = applyRunResult(p, c, r as unknown as RunState, r.loot, r.phase === 'victory'); p.lastRun = r.id; this.profile = p;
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
  /** Von der Oberfläche gesetzt: Ein Fenster oder Gespräch ist offen (die Pause zählt nicht). */ uiBusy: () => boolean = () => false;
  /** Hauptmenü ohne offenes Fenster, ohne Störung und ohne Koop: Nur hier darf eine neue Fassung geladen werden. */
  get inMenu() { const { lost, conflict, recovered } = this.system; return this.screen === 'title' && !this.session && !this.nextWorld && !this.coop.active && !lost && !conflict && !recovered && !this.uiBusy(); }
  private writing: Promise<void> = Promise.resolve();
  private write(p: ProfileSave) { if (this.system.conflict) { this.dirty = true; return; } p.updatedAt = this.profile.updatedAt = Date.now(); this.writing = this.store.save(p).then(() => { this.saveFailed = false; if (this.system.saveError && !this.store.volatile) this.setSystem({ saveError: null }); }, (e) => {
    this.dirty = true; if (e instanceof StaleSaveError) return this.conflict(); console.error('Speichern fehlgeschlagen', e);
    const saveError = e instanceof NewerSaveError ? e.message : 'Dein Fortschritt lässt sich auf diesem Gerät gerade nicht sichern.'; if (saveError !== this.system.saveError) this.setSystem({ saveError }); if (this.saveFailed) return; this.saveFailed = true; // nur einmal je Störung melden
    this.emit('toast', { text: 'Speichern fehlgeschlagen. Sichere deinen Spielstand über den Export in den Einstellungen.', tone: 'bad' });
  }); }
  /**
   * Seite verdeckt oder geschlossen: Der Browser kann den Tab ohne weitere Meldung verwerfen. Eine laufende Expedition geht als Zwischenstand mit
   * (`snapshot`), ein beendeter, noch nicht abgerechneter Lauf wird in einer Kopie verrechnet und gesichert. Geht es doch weiter, rechnet das Spiel normal ab und überschreibt sie.
   */
  private saveNow() {
    const s = this.session; if (!s || this.isSettled(s)) return this.save(); this.noteRun();
    this.finishRemote(s); const r = s.state.run; if (r.phase !== 'victory' && r.phase !== 'failed') return this.save();
    const p = structuredClone(this.profile), c = p.characters.find((x) => x.id === p.activeCharacter); if (!c) return this.save();
    applyRunResult(p, c, r, this.lootOf(s), r.phase === 'victory'); if (s instanceof LocalSession) p.lastRun = s.runId; this.dirty = true; this.write(p); if (s instanceof ClientSession) this.coop.markSaved(s);
  }
  exportSave() { return this.store.exportText(this.snapshot()); }
  importSave(t: string) {
    const old = this.profile;
    try {
      const p = this.store.importText(t, this.snapshot()); if (!p || !Array.isArray(p.characters) || !p.settings || !p.hub || !p.story) throw new Error('Das ist kein Spielstand von Rogue Duo: Eclipse.');
      this.profile = p; this.applySettings();
    } catch (e) { if (this.profile !== old) { this.profile = old; this.applySettings(); } return { ok: false, message: e instanceof Error ? e.message : 'Ungültiger Spielstand' }; }
    this.adopted(); return { ok: true };
  }
  backups() { return this.store.backups(); }
  storage() { return this.store.storage; }
  async restoreBackup(id: string) {
    // Kopie: Im Duo läuft die Welt weiter und darf den vorgemerkten Stand nicht nachträglich ändern
    try { this.profile = await this.store.restore(id, structuredClone(this.snapshot())); } catch (e) { console.error('Wiederherstellen', e); return { ok: false, message: 'Diese Sicherung lässt sich nicht wiederherstellen.' }; }
    this.applySettings(); this.adopted(); return { ok: true };
  }
  /** Das Konto setzt einen anderen Stand ein. `quiet`: Welt und Bildschirm bleiben (Abrechnung eines Raumlaufs). */
  useProfile(p: ProfileSave, quiet = false) { this.profile = p; this.applySettings(); if (!quiet) return this.adopted(); this.touch(); this.save(); this.emit('settings', undefined); }
  /** Keine Welt, kein Raum: Der Spielstand darf gewechselt werden. */
  get idle() { return !this.session && !this.nextWorld && !this.coop.active && !this.system.conflict; }
  /** Anderer Spielstand geladen: Welt und Duo gehören zum alten. */
  private adopted() {
    if (this.coop.active) this.coop.leave(); this.nextWorld?.dispose(); this.nextWorld = null; this.waiting = false; this.summary = null; this.setPaused(false); this.setSession(null); this.setSystem({ recovered: null }); this.recover(); this.store.adjusted(this.profile); this.touch(); this.save(); this.emit('settings', undefined); this.go('title');
  }
  // ---- Koop
  /** Für die Lobby braucht es einen Charakter; ein bestehendes Duo wird vorher sauber beendet. */
  private openLobby(start: () => Promise<void>) {
    if (!this.character) { this.emit('toast', { text: 'Wähle zuerst deinen Wanderer.', tone: 'info' }); this.go('create'); return false; }
    if (this.coop.active) this.leaveCoop(); start().catch((e) => { console.error('Koop', e); this.emit('toast', { text: 'Die Verbindung konnte nicht vorbereitet werden.', tone: 'bad' }); }); return true;
  }
  /** Eigener Raum: Eine alte Einladung in der Adresse soll nach dem Neuladen nicht davor stehen. */
  hostCoop() { if (this.openLobby(() => this.coop.host())) history.replaceState(null, '', location.pathname); }
  /** Start der Seite: War hier vor dem Neuladen ein Raum offen, gilt seine Einladung weiter. */
  resumeCoop() { const code = this.coop.room; if (!code || !this.character || (this.invite && this.invite !== code)) return false; if (this.invite) { this.invite = null; history.replaceState(null, '', location.pathname); } this.openLobby(() => this.coop.resume()); this.go('lobby'); return true; }
  joinCoop(c: string) { if (this.openLobby(() => this.coop.join(c))) { this.invite = null; history.replaceState(null, '', location.pathname); } else this.invite = cleanCode(c) || this.invite; }
  hostManual() { this.openLobby(() => this.coop.hostManual()); } joinManual(o: string) { this.openLobby(() => this.coop.joinManual(o)); } acceptManual(a: string) { void this.coop.acceptManual(a); }
  setReady(v: boolean) { this.coop.setReady(v); }
  coopHero(_id: string): ActionResult { return { ok: false, message: 'Der Wechsel im Raum ist noch nicht möglich.' }; }
  kickPlayer(_slot: number): ActionResult { return { ok: false, message: 'Das geht erst mit dem Spielserver.' }; }
  /** Duo auflösen. Eine gemeinsame Welt läuft beim Host mit Begleiter weiter, beim Gast endet sie. */
  leaveCoop() { const inWorld = this.coop.partnerInWorld; this.coop.leave(); if (this.session || this.nextWorld) this.partnerGone(inWorld, true); }
  // ---- Bild
  frame(dt: number) {
    const s = this.session;
    if (s && this.screen === 'game') {
      if (!((this.paused || this.system.lost || this.system.conflict) && this.alone)) { const c = this.character; if (c) c.playTime += dt; s.update(dt, this.input.sample(s, this.render)); }
      for (const e of s.drain()) this.onSim(e, s);
      const r = s.state.run; if (r.phase === 'victory' || r.phase === 'failed') { this.endT += dt; if (this.endT > 3) this.finishRun(s); }
    }
    this.watchRun(); this.render.frame(this.session, dt); this.audio.update(this.session, this.screen, dt); this.emit('frame', { dt });
    if (this.saveIn > 0 && (this.saveIn -= dt) <= 0) this.save();
    if ((this.saveT += dt) > RUN_SAVE) { this.saveT = 0; this.noteRun(); this.save(); }
  }
  private onSim(e: SimEvent, s: GameSession) {
    this.render.handle(e, s); this.audio.handle(e, s); this.emit('sim', e);
    if ('playerId' in e && e.playerId !== s.localId) return;
    if (e.type === 'dialog') this.emit('dialog', e.dialog); else if (e.type === 'panel') this.emit('panel', e.panel); else if (e.type === 'toast') this.emit('toast', e);
    else if (e.type === 'story') this.story(e.flag);
  }
  private story(flag: string) {
    recordStory(this.profile, flag); this.touch();
  }
  // ---- Abrechnung: je Welt genau einmal, unabhängig vom Bildschirm
  private isSettled(s: GameSession) { return this.settled.has(s) || (s instanceof ClientSession && this.coop.isSettled(s)); }
  private finishRemote(s: GameSession) { if (s instanceof ClientSession) this.coop.complete(s); }
  private lootOf(s: GameSession): RunPlayerLoot { return s.state.run.loot[s.localId] ?? { xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }; }
  private settle(s: GameSession, outcome?: RunOutcome): boolean {
    if (s.state.run.phase === 'hub' || !this.character || this.isSettled(s)) return false; this.finishRemote(s);
    for (const e of s.drain()) if (e.type === 'story' && e.playerId === s.localId) this.story(e.flag); // die Welt wird nicht mehr gezeigt, Geschichte bleibt
    this.settled.add(s); if (s instanceof ClientSession) this.coop.markSettled(s); else if (s instanceof LocalSession) this.profile.lastRun = s.runId; this.book(s.state.run, this.lootOf(s), outcome); return true;
  }
  private book(r: RunState, loot: RunPlayerLoot, outcome?: RunOutcome) { this.summary = applyRunResult(this.profile, this.character!, r, loot, r.phase === 'victory', outcome); this.touch(); this.save(); }
  private finishRun(s: GameSession) {
    if (this.settle(s)) this.go('result');
    else if (!this.waiting) { this.waiting = true; this.emit('toast', { text: 'Warte auf den Host …', tone: 'info' }); } // nach Neuladen: schon abgerechnet
  }
  /** Gast: Das Ergebnis traf erst nach einem Neuladen der Seite ein, seine Welt gibt es hier nicht mehr. */
  private lostRun(m: EndMsg) { if (!m.run?.regionId || !m.phase || !this.character) return; for (const f of m.story ?? []) if (!this.profile.story.flags[f]) this.story(f);
    this.book({ ...m.run, phase: m.phase, loot: {} } as RunState, m.loot); this.go('result'); }
}

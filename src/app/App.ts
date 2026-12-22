import type { AppApi, AppEvents, AudioApi, GameSession, InputApi, RenderApi, ScreenId } from '../contracts/app';
import type { ClassId, CompanionId, DifficultyId, RegionId } from '../contracts/ids';
import type { MetaAction, ProfileSave, RunSummary, SettingsSave, ActionResult } from '../contracts/meta';
import type { GameCommand, RunPlayerLoot, SimEvent } from '../contracts/sim';
import type { LeaveReason, RunReceipt } from '../contracts/net';
import type { SaveStore } from '../meta/save';
import { newCharacter } from '../meta/profile';
import { buildSetup } from '../meta/setup';
import { applyRunResult, canEnter } from '../meta/actions';
import { recordStory } from '../meta/story';
import { LocalSession } from './LocalSession';
import { RoomClient, browserRoomEnv, cleanCode, type RoomEnv } from '../net/RoomClient';
import { ClientSession } from '../net/ClientSession';
import { noAccount } from './account';
import { httpRoomSave, type RoomSave } from './roomSave';
import { pageBuild } from './update';

/** Ablaufsteuerung: Bildschirme, Spielstand, Sitzungen. Einziger Ort, der alle Teilsysteme kennt. */
export class App implements AppApi {
  screen: ScreenId = 'loading'; session: GameSession | null = null; summary: RunSummary | null = null; paused = false;
  private ls = new Map<string, Set<(e: any) => void>>(); private saveT = 0; /** Sekunden bis zum gebündelten Speichern, 0 = keins vorgemerkt */ private saveIn = 0; private saveFailed = false; private dirty = false; private endT = 0;
  /** Raum: nächste Welt, solange noch der Ergebnisbildschirm offen ist */ private nextWorld: ClientSession | null = null; private waiting = false;
  /** Ein gemeinsamer Lauf ist zu Ende, seine Abrechnung kommt vom Server. Bis dahin ruht der Spielstand, sonst widersprächen sich beide. `left`: Sekunden bis zur Aufgabe, `show`: danach das Ergebnis zeigen */ private awaiting: { left: number; show: boolean } | null = null; private receipts = new Set<string>();
  /** Eine Abrechnung oder der verbuchte Stand steht noch aus; alle paar Sekunden nachfragen. `stand`: Solange er fehlt, nichts hochladen */ private owed: { stand: boolean; in: number } | null = null; private asking = false;
  /** Sekunden bis zum gebündelten Hochladen für den Raum, 0 = keins vorgemerkt */ private pushIn = 0; /** Charakter, mit dem der Raum rechnet */ private seated: string | null = null;
  /** bereits abgerechnete Welten */ private settled = new WeakSet<GameSession>(); /** zuletzt an Welt und Mitspieler gemeldeter Charakter */ private sentSetup = '';
  invite: string | null = /[?&]koop=/i.test(location.search) ? cleanCode(location.search) : null;
  /** Übergang: bis der Spielserver steht, gibt es keine Konten */ readonly account = noAccount();
  readonly coop: RoomClient;
  constructor(public profile: ProfileSave, private store: SaveStore, private render: RenderApi, private input: InputApi, private audio: AudioApi, private cloud: RoomSave = httpRoomSave(), env?: RoomEnv) {
    this.coop = new RoomClient({
      build: pageBuild(), setup: () => buildSetup(this.profile, this.character!), hero: () => ({ characterId: this.character?.id ?? '', companion: this.settings.companion, classId: this.character?.classId ?? 'eclipse' as ClassId }),
      prepare: () => this.upload(), check: () => this.cloud.check(), changed: () => this.roomChanged(), toast: (text, tone) => this.emit('toast', { text, tone }),
      world: (s) => this.roomWorld(s), gone: (why, text, run) => this.roomGone(why, text, run), booked: (r) => void this.booked(r), heroRefused: () => this.heroRefused(), outdated: () => reloadOnce(() => this.flush()),
    }, env ?? browserRoomEnv());
    this.applySettings();
    addEventListener('pagehide', () => this.saveNow()); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.saveNow(); if (this.alone && this.screen === 'game') this.setPaused(true); } else this.coop.wake(); });
  }
  get lobby() { return this.coop.lobby; }
  get character() { return this.profile.characters.find((c) => c.id === this.profile.activeCharacter) ?? null; }
  get settings() { return this.profile.settings; }
  on<K extends keyof AppEvents>(t: K, fn: (e: AppEvents[K]) => void) { let s = this.ls.get(t); if (!s) this.ls.set(t, (s = new Set())); s.add(fn); return () => { s!.delete(fn); }; }
  emit<K extends keyof AppEvents>(t: K, e: AppEvents[K]) { this.ls.get(t)?.forEach((f) => f(e)); }

  go(s: ScreenId) { this.screen = s; if (s === 'title') this.render.setBackdrop({ kind: 'title' }); else if (s === 'game') this.render.setBackdrop(null); this.emit('screen', s); }
  // ---- Charaktere
  /** Mitten in einem Lauf steht der Charakter fest: Figur, Vorhersage und Beute gehören zu ihm. */
  private get locked() { const s = this.session; return !!this.awaiting || (!!s && s.state.run.phase !== 'hub' && !this.isSettled(s)); }
  createCharacter(name: string, classId: ClassId) {
    const c = newCharacter(name.trim().slice(0, 16) || 'Wanderer', classId); this.profile.characters.push(c); if (!this.locked && !(this.coop.seated && this.coop.taken.includes(classId))) this.profile.activeCharacter = c.id; this.touch(); this.save(); return c;
  }
  selectCharacter(id: string) {
    if (this.coop.seated || this.lobby.needClass) { const r = this.coopHero(id); if (!r.ok) this.emit('toast', { text: r.message!, tone: 'bad' }); return; }
    if (this.locked) return this.denyChange(); if (!this.profile.characters.some((c) => c.id === id)) return; this.profile.activeCharacter = id; this.touch();
  }
  deleteCharacter(id: string) {
    const active = this.profile.activeCharacter === id; if (active && this.locked) return this.denyChange(); if (active && this.coop.active) this.leaveCoop();
    this.profile.characters = this.profile.characters.filter((c) => c.id !== id); if (active) this.profile.activeCharacter = this.profile.characters[0]?.id ?? null;
    if (!this.character && this.session) { this.setSession(null); this.go('title'); } this.touch(); this.save();
  }
  private denyChange() { this.emit('toast', { text: 'Während einer Expedition bleibt dein Wanderer derselbe.', tone: 'info' }); }
  // ---- Sitzungen
  private setSession(s: GameSession | null) { this.session?.dispose(); this.session = s; this.render.setLevel(s?.map ?? null); this.emit('session', s); }
  /** Allein in die eigene Zuflucht; als Raumleitung alle Bereiten in die gemeinsame. */
  enterHub() {
    if (this.lobby.needClass) { this.coop.again(); return this.go('lobby'); }
    if (this.coop.seated) { if (!this.coop.isLeader) { this.coop.setReady(true); return this.go('lobby'); } return this.synced(() => this.coop.hub()); } this.begin('hub', 'wanderer');
  }
  startExpedition(region: RegionId, difficulty: DifficultyId) {
    if (this.coop.seated && !this.coop.isLeader) return { ok: false, message: 'Die Raumleitung wählt das Ziel.' };
    if (region !== 'hub' && !canEnter(this.profile, region, difficulty)) return { ok: false, message: 'Dieses Gebiet ist noch versiegelt.' };
    if (this.coop.seated) { if (this.lobby.draining) return { ok: false, message: 'Der Server erneuert sich gleich. Neue Wege öffnen sich danach.' }; this.synced(() => this.coop.start(region, difficulty)); } else this.begin(region, difficulty); return { ok: true };
  }
  /** Kein zweiter Mensch in dieser Welt: Sie darf anhalten. */ private get alone() { return this.session instanceof LocalSession; }
  private begin(regionId: RegionId, difficulty: DifficultyId) {
    const c = this.character; if (!c) return this.go('create');
    if (this.awaiting) return this.emit('toast', { text: 'Deine Funde werden noch verbucht. Einen Augenblick.', tone: 'info' });
    if (this.coop.active) this.coop.leave(); // Reste eines gescheiterten oder noch offenen Beitritts
    this.owed = null; // Wer jetzt allein weiterspielt, dessen Stand darf nicht mehr still ersetzt werden. Das Konto fragt dann nach.
    if (this.session) this.settle(this.session); // vor dem Setup: Aufstieg und Beute gelten schon in der neuen Welt
    const seed = regionId === 'hub' ? 7 : (Math.random() * 2 ** 31) | 0; this.enterWorld(new LocalSession({ regionId, seed, difficulty, buildings: { ...this.profile.hub.buildings } }, buildSetup(this.profile, c), this.settings.companion));
  }
  private enterWorld(s: GameSession) {
    if (this.session && this.session !== s) this.settle(this.session); if (this.nextWorld === s) this.nextWorld = null; this.dropNext();
    this.waiting = false; this.summary = null; this.endT = 0; this.setSession(s); if (s.role === 'client') (s as ClientSession).enter(); this.setPaused(false); this.go('game');
  }
  private dropNext() { this.nextWorld?.dispose(); this.nextWorld = null; }
  returnToHub() {
    if (!this.coop.seated) return this.enterHub(); if (this.nextWorld) return this.enterWorld(this.nextWorld);
    if (!this.session || this.lobby.phase !== 'run' && this.lobby.phase !== 'hub') return this.go('lobby');
    this.waiting = true; this.emit('toast', { text: 'Gleich brennt das Feuer wieder …', tone: 'info' });
  }
  abandonRun() { this.setPaused(false); if (!this.coop.seated) return this.command({ cmd: 'abandon' }); if (this.coop.isLeader) this.coop.abandon(); else this.emit('toast', { text: 'Nur die Raumleitung kann die Expedition abbrechen.', tone: 'info' }); }
  /** Ein laufender Lauf zählt beim Verlassen als Abbruch, ein beendeter wird voll abgerechnet. */
  quitToTitle() { if (this.session) this.settle(this.session); this.save(); this.leaveRoom(false); this.setSession(null); this.go('title'); }

  // ---- Raum
  /** Eine Welt des Raums ist da. Eine noch offene Abrechnung und ihr Ergebnis kommen zuerst. */
  private roomWorld(s: ClientSession) { if (this.awaiting || (this.screen === 'result' && !this.waiting)) { this.dropNext(); this.nextWorld = s; } else this.enterWorld(s); }
  private roomChanged() {
    const me = this.lobby.players.find((p) => p.local), c = this.character; if (me && c && me.classId === c.classId) this.seated = c.id; if (!this.coop.seated) this.pushIn = 0; this.emit('lobby', undefined);
  }
  private heroRefused() { const id = this.seated; if (!id || id === this.profile.activeCharacter || !this.profile.characters.some((c) => c.id === id)) return; this.profile.activeCharacter = id; this.touch(); }
  /** Der Platz ist weg, ohne dass der Spieler gegangen ist. */
  private roomGone(why: LeaveReason | 'lost', text: string, inRun: boolean) {
    this.dropNext(); this.waiting = false; const world = this.session instanceof ClientSession; if (inRun) this.settleUp(true); this.setPaused(false); if (world) this.setSession(null);
    if (world && this.screen !== 'result') this.go(why === 'removed' || this.coop.active ? 'lobby' : 'title'); this.emit('toast', { text, tone: why === 'removed' || why === 'left' ? 'info' : 'bad' });
  }
  private leaveRoom(show: boolean) {
    if (!this.coop.active) return; const s = this.session, run = this.coop.phase === 'run' && s instanceof ClientSession && s.state.run.phase !== 'hub' && !(this.settled.has(s) && !this.awaiting);
    this.dropNext(); this.waiting = false; if (run) this.settleUp(show); this.coop.leave();
  }
  /** Bis zur Abrechnung ruht der Spielstand. */
  private settleUp(show: boolean) { if (this.session) this.settled.add(this.session); this.awaiting = { left: 10, show }; }
  /** Der Server hat einen Lauf verbucht: seinen Stand übernehmen, dann das Ergebnis zeigen. Kann mehrfach eintreffen. */
  private async booked(r: RunReceipt) {
    if (this.receipts.has(r.runId)) return; this.receipts.add(r.runId); const s = this.session, world = s instanceof ClientSession && s.state.run.phase !== 'hub', show = this.awaiting ? this.awaiting.show : world || this.screen !== 'game';
    if (world) this.settled.add(s); await this.adoptBooked(!!this.awaiting || world); this.awaiting = null; void this.cloud.seen([r.runId]);
    if (!show) return; this.summary = r.summary; this.setPaused(false); this.waiting = false; this.go('result');
  }
  private async adoptBooked(expected: boolean) {
    if (!expected && this.cloud.changed(this.profile)) { this.owed = null; return; } // hier wurde weitergespielt: Das Konto lässt den Spieler wählen
    try {
      const p = await this.cloud.pull(), old = this.profile; p.settings = old.settings; if (p.characters.some((c) => c.id === old.activeCharacter)) p.activeCharacter = old.activeCharacter;
      for (const c of p.characters) c.playTime = Math.max(c.playTime, old.characters.find((o) => o.id === c.id)?.playTime ?? 0); // zählt nur der Browser
      this.profile = p; this.owed = null; this.pushIn = 0; this.sentSetup = ''; this.dirty = true; this.save(); this.emit('profile', undefined);
    } catch (e) { console.warn('Verbuchter Stand nicht geladen', e); this.owed = { stand: true, in: 5 }; }
  }
  /** Fragt nach Abrechnungen, die auf anderem Weg nicht ankamen. */
  private async collect() {
    if (this.asking) return; this.asking = true;
    try { for (const r of await this.cloud.unseen()) await this.booked(r); if (this.owed?.stand) await this.adoptBooked(true); } finally { this.asking = false; }
  }
  private roomTime(dt: number) {
    const w = this.awaiting, o = this.owed; if (this.pushIn > 0 && (this.pushIn -= dt) <= 0) void this.syncRoom();
    if (o && !this.session && (o.in -= dt) <= 0) { o.in = 5; void this.collect(); }
    if (!w || this.lobby.status === 'reconnecting') return; const before = w.left; w.left -= dt; if (Math.floor(before / 2) !== Math.floor(w.left / 2)) void this.collect(); if (w.left > 0 || this.awaiting !== w) return;
    this.awaiting = null; this.owed = { stand: false, in: 5 }; this.emit('toast', { text: 'Der Server meldet sich nicht. Deine Abrechnung wartet in deinem Konto.', tone: 'info' });
    if (this.nextWorld) this.enterWorld(this.nextWorld); else if (this.screen === 'game') { this.setSession(null); this.go(this.coop.active ? 'lobby' : 'title'); }
  }
  /** Lädt den Stand hoch; vorher muss eine ausstehende Abrechnung da sein. */
  private async upload(): Promise<{ rev: number } | { error: string }> {
    for (let i = 0; this.awaiting && i < 60; i++) await new Promise((ok) => setTimeout(ok, 200)); if (this.owed || !this.coop.seated) await this.collect();
    if (this.awaiting || this.owed?.stand) return { error: 'Deine letzte Expedition wird noch verbucht. Versuche es gleich noch einmal.' }; this.save(); return this.cloud.push(this.profile);
  }
  private async syncRoom() { this.pushIn = 0; if (this.awaiting || !this.coop.seated) return; const r = await this.upload(); if ('error' in r) { if (!this.awaiting && this.coop.seated) this.emit('toast', { text: r.error, tone: 'bad' }); } else this.coop.hero(r.rev); }
  /** Erst den eigenen Stand melden, dann handeln: Der Server rechnet mit dem, was er kennt. */
  private synced(then: () => void) { if (this.pushIn > 0) void this.syncRoom().then(then); else then(); }
  setCompanion(id: CompanionId) { this.updateSettings((s) => { s.companion = id; }); if (this.coop.seated) this.pushIn ||= 1; else if (this.alone && this.session!.state.run.phase === 'hub') this.enterHub(); }
  command(c: GameCommand) { this.session?.command(c); }
  setPaused(v: boolean) { if (this.paused === v) return; this.paused = v; this.emit('paused', v); }
  // ---- Spielstand
  act(a: MetaAction) {
    const c = this.character; if (!c) return { ok: false, message: 'Kein Charakter' }; if (this.awaiting) return { ok: false, message: 'Deine Funde werden noch verbucht. Einen Augenblick.' };
    const before = JSON.stringify(this.profile.hub.buildings), r = a(this.profile, c); if (r.ok) this.touch();
    if (r.ok && before !== JSON.stringify(this.profile.hub.buildings)) this.rebuildHub(); return r;
  }
  /** Ein Ausbau steht sofort in der Basis: Welt neu aufbauen, der Held bleibt an seinem Platz. In Räumen tut das der Server. */
  private rebuildHub() {
    const old = this.session; if (!(old instanceof LocalSession) || old.state.run.phase !== 'hub') return;
    const at = old.world.players.map((p) => ({ own: p.id === old.localId, x: p.x, z: p.z, facing: p.facing })); this.enterHub();
    const s = this.session; if (!(s instanceof LocalSession) || s === old) return;
    for (const p of s.world.players) { const o = at.find((a) => a.own === (p.id === s.localId)); if (o) { const f = s.world.freeSpot(o.x, o.z, p.radius); p.x = p.px = f.x; p.z = p.pz = f.z; p.facing = o.facing; } }
  }
  updateSettings(fn: (s: SettingsSave) => void) { fn(this.profile.settings); this.applySettings(); this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8; this.emit('settings', undefined); }
  private applySettings() { this.render.applySettings(this.settings); this.input.applySettings(this.settings); this.audio.applySettings(this.settings); }
  /** Änderungen werden kurz gebündelt und dann gespeichert. */
  private touch() { this.dirty = true; if (this.saveIn <= 0) this.saveIn = 0.8; this.syncSetup(); if (this.coop.seated) this.pushIn ||= 1; this.emit('profile', undefined); }
  /** Meldet einen geänderten Charakter an die eigene Welt, unveränderte Werte nicht erneut. */
  private syncSetup() {
    const c = this.character; if (!c) return; const setup = buildSetup(this.profile, c), j = JSON.stringify(setup); if (j === this.sentSetup) return; this.sentSetup = j;
    this.session?.command({ cmd: 'setup', setup });
  }
  private save() { this.saveIn = 0; if (this.dirty) { this.dirty = false; this.write(this.profile); } }
  /** Speichert Offenes und wartet darauf; false = der Stand liegt nicht sicher auf dem Gerät. */
  async flush() { this.save(); await this.writing; return !this.dirty && !this.saveFailed; }
  /** Von der Oberfläche gesetzt: Ein Fenster oder Gespräch ist offen (die Pause zählt nicht). */ uiBusy: () => boolean = () => false;
  /** Hauptmenü ohne offenes Fenster und ohne Raum: Nur hier darf eine neue Fassung geladen werden. */
  get inMenu() { return this.screen === 'title' && !this.session && !this.nextWorld && !this.coop.active && !this.awaiting && !this.uiBusy(); }
  private writing: Promise<void> = Promise.resolve();
  private write(p: ProfileSave) { p.updatedAt = Date.now(); this.writing = this.store.save(p).then(() => { this.saveFailed = false; }, (e) => {
    this.dirty = true; console.error('Speichern fehlgeschlagen', e); if (this.saveFailed) return; this.saveFailed = true; // nur einmal je Störung melden
    this.emit('toast', { text: 'Speichern fehlgeschlagen. Sichere deinen Spielstand über den Export in den Einstellungen.', tone: 'bad' });
  }); }
  /**
   * Seite verdeckt oder geschlossen: Der Browser kann den Tab ohne weitere Meldung verwerfen. Ein beendeter, noch nicht abgerechneter Lauf
   * wird deshalb in einer Kopie verrechnet und gesichert. Geht es doch weiter, rechnet das Spiel normal ab und überschreibt sie.
   */
  private saveNow() {
    if (this.pushIn > 0) void this.syncRoom(); const s = this.session; if (!(s instanceof LocalSession) || this.isSettled(s)) return this.save();
    const r = s.state.run; if (r.phase !== 'victory' && r.phase !== 'failed') return this.save();
    const p = structuredClone(this.profile), c = p.characters.find((x) => x.id === p.activeCharacter); if (!c) return this.save();
    applyRunResult(p, c, r, this.lootOf(s), r.phase === 'victory'); this.dirty = true; this.write(p);
  }
  exportSave() { return this.store.exportText(this.profile); }
  importSave(t: string) {
    const old = this.profile; if (this.inRoomRun) return { ok: false, message: 'Beende zuerst die gemeinsame Expedition.' };
    try {
      const p = this.store.importText(t, this.profile); if (!p || !Array.isArray(p.characters) || !p.settings || !p.hub || !p.story) throw new Error('Das ist kein Spielstand von Rogue Duo: Eclipse.');
      this.profile = p; this.applySettings();
    } catch (e) { if (this.profile !== old) { this.profile = old; this.applySettings(); } return { ok: false, message: e instanceof Error ? e.message : 'Ungültiger Spielstand' }; }
    this.adopted(); return { ok: true };
  }
  backups() { return this.store.backups(); }
  storage() { return this.store.storage; }
  async restoreBackup(id: string) {
    if (this.inRoomRun) return { ok: false, message: 'Beende zuerst die gemeinsame Expedition.' };
    try { this.profile = await this.store.restore(id, this.profile); } catch (e) { console.error('Wiederherstellen', e); return { ok: false, message: 'Diese Sicherung lässt sich nicht wiederherstellen.' }; }
    this.applySettings(); this.adopted(); return { ok: true };
  }
  /** Die Abrechnung würde einen jetzt geladenen Stand wieder ersetzen. */ private get inRoomRun() { return !!this.awaiting || (this.locked && this.session instanceof ClientSession); }
  /** Anderer Spielstand geladen: Welt und Raum gehören zum alten. */
  private adopted() {
    this.leaveRoom(false); this.owed = null; this.waiting = false; this.summary = null; this.setPaused(false); this.setSession(null); this.touch(); this.save(); this.emit('settings', undefined); this.go('title');
  }
  // ---- Koop
  /** Für den Raum braucht es einen Charakter; ein bestehender Platz wird vorher geräumt. */
  private openLobby(start: () => void) {
    if (!this.character) { this.emit('toast', { text: 'Wähle zuerst deinen Wanderer.', tone: 'info' }); this.go('create'); return false; }
    if (this.coop.active) this.leaveCoop(); start(); return true;
  }
  /** Eigener Raum: Eine alte Einladung in der Adresse soll nach dem Neuladen nicht davor stehen. */
  hostCoop() { if (this.openLobby(() => this.coop.open())) history.replaceState(null, '', location.pathname); }
  /** Start der Seite: Saß dieses Gerät vor dem Neuladen in einem Raum, geht es dorthin zurück. */
  resumeCoop() { const code = this.coop.hint; if (!code || !this.character || (this.invite && this.invite !== code)) return false; if (this.invite) { this.invite = null; history.replaceState(null, '', location.pathname); } this.go('lobby'); this.openLobby(() => this.coop.resume()); return true; }
  joinCoop(c: string) { if (this.openLobby(() => this.coop.join(c))) { this.invite = null; history.replaceState(null, '', location.pathname); } else this.invite = cleanCode(c) || this.invite; }
  setReady(v: boolean) { this.synced(() => this.coop.setReady(v)); }
  coopHero(id: string): ActionResult {
    const c = this.profile.characters.find((x) => x.id === id); if (!c) return { ok: false, message: 'Diesen Wanderer gibt es nicht mehr.' }; if (this.locked) return { ok: false, message: 'Während einer Expedition bleibt dein Wanderer derselbe.' };
    if (this.coop.taken.includes(c.classId)) return { ok: false, message: 'Diese Klasse sitzt schon am Feuer.' }; this.profile.activeCharacter = id; this.touch(); if (this.lobby.needClass) this.coop.again(); return { ok: true };
  }
  kickPlayer(slot: number): ActionResult { if (!this.coop.isLeader) return { ok: false, message: 'Das entscheidet die Raumleitung.' }; if (this.lobby.phase === 'run') return { ok: false, message: 'Während einer Expedition geht das nicht.' }; this.coop.kick(slot); return { ok: true }; }
  /** Raum verlassen. Die anderen spielen weiter; eine gemeinsame Expedition endet hier und wird abgerechnet. */
  leaveCoop() { const world = this.session instanceof ClientSession; this.leaveRoom(true); if (!world) return; this.setPaused(false); this.setSession(null); if (this.screen !== 'result') this.go('title'); }
  // ---- Bild
  frame(dt: number) {
    const s = this.session;
    if (s && this.screen === 'game') {
      if (!(this.paused && this.alone)) { const c = this.character; if (c) c.playTime += dt; s.update(dt, this.input.sample(s, this.render)); }
      for (const e of s.drain()) this.onSim(e, s);
      const r = s.state.run; if (r.phase === 'victory' || r.phase === 'failed') { this.endT += dt; if (s instanceof LocalSession) { if (this.endT > 3) this.finishRun(s); } else if (!this.isSettled(s)) { if (this.pushIn > 0) void this.syncRoom(); this.settleUp(true); } }
    }
    this.roomTime(dt); this.render.frame(this.session, dt); this.audio.update(this.session, this.screen, dt); this.emit('frame', { dt });
    if (this.saveIn > 0 && (this.saveIn -= dt) <= 0) this.save();
    if ((this.saveT += dt) > 15) { this.saveT = 0; this.save(); }
  }
  private onSim(e: SimEvent, s: GameSession) {
    this.render.handle(e, s); this.audio.handle(e, s); this.emit('sim', e);
    if ('playerId' in e && e.playerId !== s.localId) return;
    if (e.type === 'dialog') this.emit('dialog', e.dialog); else if (e.type === 'panel') this.emit('panel', e.panel); else if (e.type === 'toast') this.emit('toast', e);
    // Aus gemeinsamen Expeditionen verbucht der Server die Geschichte, aus der Zuflucht der Browser.
    else if (e.type === 'story' && (s instanceof LocalSession || s.state.run.phase === 'hub')) this.story(e.flag);
  }
  private story(flag: string) { recordStory(this.profile, flag); this.touch(); }
  // ---- Abrechnung solo: je Welt genau einmal, unabhängig vom Bildschirm
  private isSettled(s: GameSession) { return this.settled.has(s); }
  private lootOf(s: GameSession): RunPlayerLoot { return s.state.run.loot[s.localId] ?? { xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }; }
  private settle(s: GameSession): boolean {
    if (!(s instanceof LocalSession) || s.state.run.phase === 'hub' || !this.character || this.isSettled(s)) return false;
    for (const e of s.drain()) if (e.type === 'story' && e.playerId === s.localId) this.story(e.flag); // die Welt wird nicht mehr gezeigt, Geschichte bleibt
    this.settled.add(s); const r = s.state.run; this.summary = applyRunResult(this.profile, this.character, r, this.lootOf(s), r.phase === 'victory'); this.touch(); this.save(); return true;
  }
  private finishRun(s: GameSession) { if (this.settle(s)) this.go('result'); }
}

const RELOADED = 'rogue-duo-eclipse:neu-geladen';
/** Lädt die neue Fassung. Hat das binnen einer Minute schon einmal nicht geholfen, nicht in einer Schleife. */
function reloadOnce(flush: () => Promise<boolean>): boolean {
  try { if (Date.now() - Number(sessionStorage.getItem(RELOADED) ?? 0) < 60_000) return false; sessionStorage.setItem(RELOADED, String(Date.now())); } catch { return false; }
  void flush().finally(() => location.reload()); return true;
}

import type { AppApi, AppEvents, AudioApi, GameSession, InputApi, LobbyState, RenderApi, ScreenId } from '../contracts/app';
import type { ClassId, CompanionId, DifficultyId, RegionId } from '../contracts/ids';
import type { MetaAction, ProfileSave, RunSummary, SettingsSave } from '../contracts/meta';
import type { GameCommand, SimEvent } from '../contracts/sim';
import type { SaveStore } from '../meta/save';
import { newCharacter } from '../meta/profile';
import { buildSetup } from '../meta/setup';
import { applyRunResult, canEnter } from '../meta/actions';
import { LocalSession } from './LocalSession';

const emptyLobby = (): LobbyState => ({ status: 'offline', role: null, code: '', link: '', error: null, ping: 0, players: [], manual: null });

/** Ablaufsteuerung: Bildschirme, Spielstand, Sitzungen. Einziger Ort, der alle Teilsysteme kennt. */
export class App implements AppApi {
  screen: ScreenId = 'loading'; session: GameSession | null = null; lobby = emptyLobby(); summary: RunSummary | null = null; paused = false;
  private ls = new Map<string, Set<(e: any) => void>>(); private saveT = 0; private dirty = false;
  constructor(public profile: ProfileSave, private store: SaveStore, private render: RenderApi, private input: InputApi, private audio: AudioApi) {
    this.applySettings();
    addEventListener('pagehide', () => this.save()); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.save(); if (this.session?.role === 'solo' && this.screen === 'game') this.setPaused(true); } });
  }
  get character() { return this.profile.characters.find((c) => c.id === this.profile.activeCharacter) ?? null; }
  get settings() { return this.profile.settings; }
  on<K extends keyof AppEvents>(t: K, fn: (e: AppEvents[K]) => void) { let s = this.ls.get(t); if (!s) this.ls.set(t, (s = new Set())); s.add(fn); return () => { s!.delete(fn); }; }
  emit<K extends keyof AppEvents>(t: K, e: AppEvents[K]) { this.ls.get(t)?.forEach((f) => f(e)); }

  go(s: ScreenId) { this.screen = s; if (s === 'title') this.render.setBackdrop({ kind: 'title' }); else if (s === 'game') this.render.setBackdrop(null); this.emit('screen', s); }
  // ---- Charaktere
  createCharacter(name: string, classId: ClassId) { const c = newCharacter(name.trim().slice(0, 16) || 'Wanderer', classId); this.profile.characters.push(c); this.profile.activeCharacter = c.id; this.touch(); return c; }
  selectCharacter(id: string) { this.profile.activeCharacter = id; this.touch(); }
  deleteCharacter(id: string) { this.profile.characters = this.profile.characters.filter((c) => c.id !== id); if (this.profile.activeCharacter === id) this.profile.activeCharacter = this.profile.characters[0]?.id ?? null; this.touch(); }
  // ---- Sitzungen
  private setSession(s: GameSession | null) { this.session?.dispose(); this.session = s; this.render.setLevel(s?.map ?? null); this.emit('session', s); }
  enterHub() { this.begin('hub', 'wanderer'); }
  startExpedition(region: RegionId, difficulty: DifficultyId) {
    if (region !== 'hub' && !canEnter(this.profile, region, difficulty)) return { ok: false, message: 'Dieses Gebiet ist noch versiegelt.' };
    this.begin(region, difficulty); return { ok: true };
  }
  private begin(regionId: RegionId, difficulty: DifficultyId) {
    const c = this.character; if (!c) return this.go('create');
    const seed = regionId === 'hub' ? 7 : (Math.random() * 2 ** 31) | 0;
    this.setSession(new LocalSession({ regionId, seed, difficulty, buildings: { ...this.profile.hub.buildings } }, buildSetup(this.profile, c), this.settings.companion));
    this.summary = null; this.setPaused(false); this.go('game');
  }
  returnToHub() { this.enterHub(); }
  abandonRun() { this.setPaused(false); this.command({ cmd: 'abandon' }); }
  quitToTitle() { this.save(); this.setSession(null); this.go('title'); }
  setCompanion(id: CompanionId) { this.updateSettings((s) => { s.companion = id; }); if (this.session?.state.run.phase === 'hub') this.enterHub(); }
  command(c: GameCommand) { this.session?.command(c); }
  setPaused(v: boolean) { if (this.paused === v) return; this.paused = v; this.emit('paused', v); }
  // ---- Spielstand
  act(a: MetaAction) {
    const c = this.character; if (!c) return { ok: false, message: 'Kein Charakter' };
    const r = a(this.profile, c); if (r.ok) { this.touch(); this.session?.command({ cmd: 'setup', setup: buildSetup(this.profile, c) }); } return r;
  }
  updateSettings(fn: (s: SettingsSave) => void) { fn(this.profile.settings); this.applySettings(); this.dirty = true; this.emit('settings', undefined); }
  private applySettings() { this.render.applySettings(this.settings); this.input.applySettings(this.settings); this.audio.applySettings(this.settings); }
  private touch() { this.dirty = true; this.emit('profile', undefined); }
  private save() { if (!this.dirty) return; this.dirty = false; this.profile.updatedAt = Date.now(); void this.store.save(this.profile).catch((e) => { this.dirty = true; console.error('Speichern fehlgeschlagen', e); }); }
  exportSave() { return this.store.exportText(this.profile); }
  importSave(t: string) { try { this.profile = this.store.importText(t); this.applySettings(); this.touch(); this.save(); this.go('title'); return { ok: true }; } catch (e) { return { ok: false, message: e instanceof Error ? e.message : 'Ungültiger Spielstand' }; } }
  // ---- Koop (Umsetzung in src/net, vom Lead verdrahtet)
  hostCoop() {} joinCoop(_c: string) {} hostManual() {} joinManual(_o: string) {} acceptManual(_a: string) {} setReady(_v: boolean) {} leaveCoop() {}
  // ---- Bild
  frame(dt: number) {
    const s = this.session;
    if (s && this.screen === 'game') {
      if (!(this.paused && s.role === 'solo')) { const c = this.character; if (c) c.playTime += dt; s.update(dt, this.input.sample(s, this.render)); }
      for (const e of s.drain()) this.onSim(e, s);
      const r = s.state.run; if ((r.phase === 'victory' || r.phase === 'failed') && r.endT > (r.phase === 'victory' ? 2.5 : 3)) this.finishRun(s);
    }
    this.render.frame(this.session, dt); this.audio.update(this.session, this.screen, dt); this.emit('frame', { dt });
    if ((this.saveT += dt) > 15) { this.saveT = 0; this.save(); }
  }
  private onSim(e: SimEvent, s: GameSession) {
    this.render.handle(e, s); this.audio.handle(e, s); this.emit('sim', e);
    if ('playerId' in e && e.playerId !== s.localId) return;
    if (e.type === 'dialog') this.emit('dialog', e.dialog); else if (e.type === 'panel') this.emit('panel', e.panel); else if (e.type === 'toast') this.emit('toast', e);
    else if (e.type === 'story') { this.profile.story.flags[e.flag] = (this.profile.story.flags[e.flag] ?? 0) + 1; this.touch(); }
  }
  private finishRun(s: GameSession) { const c = this.character!; const r = s.state.run, loot = r.loot[s.localId]; this.summary = applyRunResult(this.profile, c, r, loot ?? { xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }, r.phase === 'victory'); this.touch(); this.save(); this.go('result'); }
}

import type { AudioApi, GameSession, ScreenId } from '../contracts/app';
import type { SettingsSave } from '../contracts/meta';
import type { Actor, SimEvent } from '../contracts/sim';
import { cuesFor } from './cues';
import { DeckBus } from './decks';
import { MANIFEST } from './manifest';
import { MUSIC_TRIM } from './mix';
import { PRIO, Player, type Cue } from './player';
import { CORE, Preloader, RARE, bossSounds, kitSounds, regionSounds } from './preload';
import { Speech } from './speech';
import { Steps } from './steps';
import { ZoneWatch } from './zones';

export { voiceKey } from './speech';
const BASE = `${import.meta.env?.BASE_URL ?? './'}audio/`;
/** Ruhestellung der Kamera, siehe Renderer.applySettings */ const BASE_YAW = Math.PI * 1.25;
/** Umgebungsschleifen überblenden sich selbst, weil el.loop bei MP3 eine kleine Lücke lässt. */ const AMBIENCE_BLEND = 2.5;
type Bus = 'master' | 'music' | 'sfx' | 'voice' | 'ambience';

/** Klangausgabe: hält AudioContext und Busse am Leben und verteilt Ereignisse an Spieler, Stimmen, Musik und Umgebung. */
class AudioEngine implements AudioApi {
  private ctx: AudioContext | null = null; private bus!: Record<Bus, GainNode>; private s: SettingsSave | null = null;
  private player!: Player; private speech!: Speech; private preload!: Preloader; private zones = new ZoneWatch(); private steps = new Steps();
  private decks: { music?: DeckBus; ambience?: DeckBus } = {}; private duck = 1; private prevLevel = 0;
  /** zuletzt gesehene Sitzung */ private seen: GameSession | null = null; /** wofür zuletzt vorgeladen wurde */ private kit: Actor['setup'] | string = null;
  /** Kontext lief schon einmal */ private ran = false; private pulse = 0; private clock = -1;
  private play = (c: Cue) => this.player.play(c);
  /** yaw: aktueller Gierwinkel der Kamera für das Panorama; ohne Angabe gilt die gespeicherte Einstellung */
  constructor(private yaw?: () => number) {}

  /** In jeder Nutzergeste synchron aufrufen: legt den Kontext an, schaltet Audio-Elemente frei und setzt Unterbrochenes fort. */
  unlock() {
    if (!this.ctx) { const C = window.AudioContext ?? (window as any).webkitAudioContext; if (!C) return; this.open(new C({ latencyHint: 'interactive' })); }
    if (document.hidden) return; this.wake();
    for (const k of ['music', 'ambience'] as const) { if (!this.decks[k] && Object.keys(MANIFEST[k]).length) this.decks[k] = new DeckBus(this.ctx!, this.bus[k], BASE, k === 'ambience' ? AMBIENCE_BLEND : 0); this.decks[k]?.arm(); }
  }
  private open(c: AudioContext) {
    this.ctx = c; const g = () => c.createGain(), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    this.bus = { master: g(), music: g(), sfx: g(), voice: g(), ambience: g() }; for (const k of ['music', 'sfx', 'voice', 'ambience'] as const) this.bus[k].connect(this.bus.master); this.bus.master.connect(comp).connect(c.destination);
    this.player = new Player(c, this.bus.sfx, BASE, () => this.yaw?.() ?? BASE_YAW + (this.s?.cameraYaw ?? 0)); this.speech = new Speech(c, this.bus.voice, BASE); this.preload = new Preloader(this.player.cache);
    if (this.s) this.applySettings(this.s); for (const k of ['click', 'hit', 'swing_light', 'dodge']) this.player.load(k);
    const back = () => { if (document.hidden) return; this.wake(); this.eachDeck((d) => d.resume()); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) return back(); c.suspend().catch(() => {}); this.eachDeck((d) => d.pause()); });
    window.addEventListener('pageshow', back); window.addEventListener('focus', back);
    c.addEventListener('statechange', () => { if (c.state !== 'running') return; this.ran = true; if (!document.hidden) this.eachDeck((d) => d.resume()); });
  }
  private eachDeck(fn: (d: DeckBus) => void) { for (const d of Object.values(this.decks)) fn(d); }
  /** iOS kennt neben 'suspended' auch 'interrupted' (Anruf, Siri); während der Unterbrechung lehnt resume() ab, darum wiederholt watch(). */
  private wake() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }
  /** Prüft regelmäßig, ob der Ton nach Anruf oder Gerätewechsel wieder läuft. Ein "laufender" Kontext mit stehender Uhr wird neu angestoßen. */
  private watch(dt: number) {
    if (!this.ran || document.hidden || (this.pulse += dt) < 1.5) return; this.pulse = 0; const c = this.ctx!, stuck = c.state === 'running' && c.currentTime === this.clock; this.clock = c.currentTime;
    if (stuck) c.suspend().then(() => { if (!document.hidden) this.wake(); }, () => {}); else { this.wake(); this.eachDeck((d) => d.retryDenied()); }
  }
  applySettings(s: SettingsSave) {
    this.s = s; if (!this.ctx) return; const v = s.volume, set = (g: GainNode, x: number) => g.gain.setTargetAtTime(x, this.ctx!.currentTime, 0.05), sq = (x: number) => x * x;
    set(this.bus.master, s.muted ? 0 : sq(v.master)); set(this.bus.music, sq(v.music) * MUSIC_TRIM); set(this.bus.ambience, sq(v.sfx)); set(this.bus.sfx, sq(v.sfx)); set(this.bus.voice, sq(v.voice) * 1.2);
  }

  /** Sitzungswechsel erkennen; auch vor Ereignissen nötig, da diese im selben Bild vor update() eintreffen. */
  private sync(g: GameSession | null) {
    if (g === this.seen) return; this.seen = g; this.steps.reset(); this.zones.reset(); this.speech.reset(); const a = g?.state.actors.find((x) => x.id === g.localId); if (a) this.hear(a);
  }
  private hear(a: { x: number; z: number }) { this.player.ear.x = a.x; this.player.ear.z = a.z; }
  /** Eigene Fähigkeiten sofort (auch nach einem Wechsel im Lager), Häufiges und das Gebiet danach im Hintergrund. */
  private prepare(g: GameSession | null, a: Actor | undefined, boss: Actor | null) {
    if (a) { const key = a.setup ?? a.defId; if (key !== this.kit) { this.kit = key; for (const n of kitSounds(a)) this.player.load(n); } }
    const region = g?.state.spec.regionId, id = boss?.boss?.id; this.preload.want(`${region ?? ''}/${id ?? ''}`, () => [...(id ? bossSounds(id) : []), ...CORE, ...(region ? regionSounds(region) : []), ...RARE]);
    if (this.ctx!.state === 'running') this.preload.pump();
  }
  ui(n: Parameters<AudioApi['ui']>[0]) { if (this.ctx) this.play({ name: n, vol: 1, prio: PRIO.own, fallback: n === 'forge' ? 'equip' : n === 'trade' ? 'gold' : undefined }); }

  handle(e: SimEvent, g: GameSession) {
    if (!this.ctx) return; this.sync(g); cuesFor(e, g, this.play); const me = g.localId;
    if (e.type === 'dialog') { if (e.playerId === me) this.speech.say(e.dialog.text, e.dialog.id); }
    else if (e.type === 'dialogClose') { if (e.playerId === me && this.speech.dialog === e.id) this.speech.stop(); }
    else if (e.type === 'runEnd') { if (this.speech.dialog !== null) this.speech.stop(); }
    else if (e.type === 'bark') {
      const a = g.state.actors.find((x) => x.id === e.actorId), d = a ? Math.hypot(a.x - this.player.ear.x, a.z - this.player.ear.z) : 0;
      if (a?.boss || d < 40) this.speech.call(e.text, a?.boss || d < 12 ? 1 : 1 / (1 + ((d - 12) / 10) ** 2), !!a?.boss);
    }
  }
  update(g: GameSession | null, screen: ScreenId, dt: number) {
    if (!this.ctx) return; this.sync(g); this.watch(dt); let music = screen === 'loading' ? '' : 'title', amb = '', hero: Actor | undefined, boss: Actor | null = null; const s = g?.state;
    if (screen === 'title') this.prevLevel = 0; // nur über den Titel lässt sich der Charakter wechseln; Lauf -> Hub behält die Fanfare
    if (g && s && screen === 'game') {
      const a = hero = s.actors.find((x) => x.id === g.localId);
      if (a) { this.hear(a); if (this.prevLevel && a.level > this.prevLevel) this.play({ name: 'levelup', vol: 1, prio: PRIO.own }); this.prevLevel = a.level; const step = this.steps.update(a, g.map); if (step) this.play(step); }
      this.zones.update(s, this.play); boss = s.run.bossId ? s.actors.find((x) => x.id === s.run.bossId && !x.dead) ?? null : null;
      music = s.run.phase === 'victory' ? 'victory' : s.run.phase === 'failed' ? 'defeat' : boss ? `boss_${boss.defId}` : s.spec.regionId; amb = s.spec.regionId; if (boss && !this.decks.music?.usable(MANIFEST.music[music])) music = 'boss';
    } else if (screen === 'result') music = 'hub';
    this.prepare(g, hero, boss); const talk = this.speech.active; this.player.talk(talk); this.duck += ((talk ? 0.45 : 1) - this.duck) * Math.min(1, dt * (talk ? 6 : 2.5)); // rasch weg, sanft zurück
    this.decks.music?.want(MANIFEST.music[music], !/^(victory|defeat)$/.test(music), this.duck, dt); this.decks.ambience?.want(MANIFEST.ambience[amb], true, 0.4 + 0.6 * this.duck, dt);
  }
}
export const createAudio = (yaw?: () => number): AudioApi => new AudioEngine(yaw);

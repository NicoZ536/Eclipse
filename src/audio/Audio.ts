import type { AudioApi, GameSession, ScreenId } from '../contracts/app';
import type { Element } from '../contracts/ids';
import type { SettingsSave } from '../contracts/meta';
import type { Actor, SimEvent } from '../contracts/sim';
import { hashString } from '../core/rng';
import { Abilities, Classes } from '../sim/registry';
import { MANIFEST } from './manifest';
import { DeckBus } from './decks';
import { SoundCache } from './sounds';
import { RECIPES, renderRecipe } from './synth';

export const voiceKey = (text: string) => hashString(text).toString(36);
const BASE = `${import.meta.env?.BASE_URL ?? './'}audio/`, MAX_VOICES = 26;
/** Mindestabstand gleicher Klänge in Sekunden */ const THROTTLE: Record<string, number> = { hit: 0.035, step: 0.05, gold: 0.05, hover: 0.05, swing_light: 0.05 };
const ELEMENT_SOUND: Record<Element, string> = { physical: 'swing_heavy', fire: 'fire', ice: 'ice', lightning: 'lightning', shadow: 'shadow', arcane: 'arcane', poison: 'poison', spirit: 'spirit' };
/** Ruhestellung der Kamera, siehe Renderer.applySettings */ const BASE_YAW = Math.PI * 1.25;
/** höchstens so viele dekodierte Sprachzeilen im Speicher (rund 1 MB je 5 s) */ const VOICE_CACHE = 6;

/** Klangausgabe: vier Busse, begrenzte Stimmenzahl, räumliche Position relativ zum Helden, weiche Musikwechsel. */
class AudioEngine implements AudioApi {
  private ctx: AudioContext | null = null; private bus!: Record<'master' | 'music' | 'sfx' | 'voice' | 'ambience', GainNode>; private s: SettingsSave | null = null;
  private sfx!: SoundCache; private speech!: SoundCache; private synth = new Map<string, AudioBuffer>(); private last = new Map<string, number>(); private voices = 0;
  private decks: { music?: DeckBus; ambience?: DeckBus } = {}; private ear = { x: 0, z: 0 }; private duck = 1; private prevLevel = 0; private stepT = 0;
  /** zuletzt gesehene Sitzung und Position des Helden darin */ private seen: GameSession | null = null; private pos: { x: number; z: number } | null = null;
  /** wofür zuletzt vorgeladen wurde */ private loaded: Actor['setup'] | string = null;
  /** Nummer der jüngsten Sprachanfrage; ältere werden nach dem Laden verworfen */ private speechId = 0; private speaking: AudioBufferSourceNode | null = null;
  /** ID des Dialogs, dessen Stimme lädt oder läuft */ private talk: string | null = null;
  /** Kontext lief schon einmal */ private ran = false; private pulse = 0; private clock = -1;
  /** yaw: aktueller Gierwinkel der Kamera für das Panorama; ohne Angabe gilt die gespeicherte Einstellung */
  constructor(private yaw?: () => number) {}

  /** In jeder Nutzergeste synchron aufrufen: legt den Kontext an, schaltet Audio-Elemente frei und setzt Unterbrochenes fort. */
  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as any).webkitAudioContext; if (!C) return; const c: AudioContext = (this.ctx = new C({ latencyHint: 'interactive' })), g = () => c.createGain(), comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5; this.bus = { master: g(), music: g(), sfx: g(), voice: g(), ambience: g() }; for (const k of ['music', 'sfx', 'voice', 'ambience'] as const) this.bus[k].connect(this.bus.master); this.bus.master.connect(comp).connect(c.destination);
      this.sfx = new SoundCache(BASE, c); this.speech = new SoundCache(BASE, c, VOICE_CACHE);
      if (this.s) this.applySettings(this.s); for (const k of ['click', 'hit', 'swing_light', 'dodge']) this.buffer(k);
      const back = () => { if (document.hidden) return; this.wake(); this.eachDeck((d) => d.resume()); };
      document.addEventListener('visibilitychange', () => { if (!document.hidden) return back(); c.suspend().catch(() => {}); this.eachDeck((d) => d.pause()); });
      window.addEventListener('pageshow', back); window.addEventListener('focus', back);
      c.addEventListener('statechange', () => { if (c.state !== 'running') return; this.ran = true; if (!document.hidden) this.eachDeck((d) => d.resume()); });
    }
    if (document.hidden) return; this.wake();
    for (const k of ['music', 'ambience'] as const) { if (!this.decks[k] && Object.keys(MANIFEST[k]).length) this.decks[k] = new DeckBus(this.ctx, this.bus[k], BASE); this.decks[k]?.arm(); }
  }
  private eachDeck(fn: (d: DeckBus) => void) { for (const d of Object.values(this.decks)) fn(d); }
  /** iOS kennt neben 'suspended' auch 'interrupted' (Anruf, Siri); während der Unterbrechung lehnt resume() ab, darum wiederholt watch(). */
  private wake() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }
  /** Prüft regelmäßig, ob der Ton nach Anruf oder Gerätewechsel wieder läuft. Ein "laufender" Kontext mit stehender Uhr wird neu angestoßen. */
  private watch(dt: number) {
    if (!this.ran || document.hidden || (this.pulse += dt) < 1.5) return; this.pulse = 0; const c = this.ctx!, stuck = c.state === 'running' && c.currentTime === this.clock; this.clock = c.currentTime;
    if (stuck) c.suspend().then(() => { if (!document.hidden) this.wake(); }, () => {}); else { this.wake(); this.eachDeck((d) => d.retryDenied()); }
  }
  applySettings(s: SettingsSave) { this.s = s; if (!this.ctx) return; const v = s.volume, set = (g: GainNode, x: number) => g.gain.setTargetAtTime(x, this.ctx!.currentTime, 0.05), sq = (x: number) => x * x; set(this.bus.master, s.muted ? 0 : sq(v.master)); set(this.bus.music, sq(v.music) * 0.7); set(this.bus.ambience, sq(v.sfx) * 0.5); set(this.bus.sfx, sq(v.sfx)); set(this.bus.voice, sq(v.voice) * 1.2); }

  private buffer(name: string): AudioBuffer | null {
    const files = MANIFEST.sfx[name];
    if (files?.length) { const ready: AudioBuffer[] = []; for (const f of files) { const b = this.sfx.get(f); if (b) ready.push(b); else void this.sfx.load(f); } if (ready.length) return ready[Math.floor(Math.random() * ready.length)]!; }
    const r = RECIPES[name]; if (!r) return null; let b = this.synth.get(name); if (!b) this.synth.set(name, (b = renderRecipe(this.ctx!, r))); return b;
  }
  /** at = Weltposition; ohne Angabe mittig und voll. fallback = Ersatzklang, solange name nicht verfügbar ist. */
  play(name: string, vol = 1, at?: { x: number; z: number }, rate = 1, fallback?: string) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.voices >= MAX_VOICES) return; const now = c.currentTime; if (now - (this.last.get(name) ?? -1) < (THROTTLE[name] ?? 0.02)) return;
    let pan = 0; if (at) { const dx = at.x - this.ear.x, dz = at.z - this.ear.z, d = Math.hypot(dx, dz); if (d > 34) return; vol *= 1 / (1 + (d / 11) ** 2); const y = this.yaw?.() ?? BASE_YAW + (this.s?.cameraYaw ?? 0); pan = Math.max(-0.8, Math.min(0.8, (Math.sin(y) * dz - Math.cos(y) * dx) / 16)); }
    const b = this.buffer(name) ?? (fallback ? this.buffer(fallback) : null); if (!b || vol < 0.01) return; this.last.set(name, now); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = vol; s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(this.bus.sfx); } else g.connect(this.bus.sfx);
    this.voices++; s.onended = () => { this.voices--; g.disconnect(); }; s.start();
  }
  /** dialog = ID des Dialogs, null = Zuruf. Eine neue Dialogzeile beendet jede Stimme, auch wenn sie selbst nicht vertont ist. */
  private async speak(text: string, dialog: string | null) {
    if (dialog !== null) this.stopSpeech(); else if (this.talk !== null) return;
    const f = MANIFEST.voice[voiceKey(text)], c = this.ctx; if (!f || !c) return;
    const id = ++this.speechId; this.talk = dialog; const b = await this.speech.load(f); if (id !== this.speechId) return; if (!b) { this.talk = null; return; }
    this.speaking?.stop(); const s = c.createBufferSource(); s.buffer = b; s.connect(this.bus.voice); this.speaking = s; s.onended = () => { if (this.speaking === s) { this.speaking = null; this.talk = null; } }; s.start();
  }
  private stopSpeech() { this.speechId++; this.talk = null; this.speaking?.stop(); this.speaking = null; }
  /** Sitzungswechsel erkennen; auch vor Ereignissen nötig, da diese im selben Bild vor update() eintreffen. */
  private sync(g: GameSession | null) {
    if (g === this.seen) return; this.seen = g; this.pos = null; this.stopSpeech(); const a = g?.state.actors.find((x) => x.id === g.localId); if (!a) return;
    this.ear.x = a.x; this.ear.z = a.z;
  }
  /** Lädt eigene Fähigkeitsklänge vor, auch nach einem Wechsel im Lager. Beim Koop-Gast fehlt setup (nicht übertragen) und der Held erscheint erst mit dem ersten Paket; dort gelten alle freigeschalteten der Klasse. */
  private preload(a: Actor) {
    const key = a.setup ?? a.defId; if (key === this.loaded) return; this.loaded = key;
    const c = Classes.find(a.defId);
    for (const id of a.setup ? [...a.setup.abilities, a.setup.ultimate] : c ? [...c.abilities, ...c.ultimates].filter((x) => x.level <= a.level).map((x) => x.id) : []) this.buffer(`ab_${id}`);
  }
  ui(n: Parameters<AudioApi['ui']>[0]) { this.play(n, 0.6); }

  handle(e: SimEvent, g: GameSession) {
    if (!this.ctx) return; this.sync(g); const A = (id: number) => g.state.actors.find((a) => a.id === id), me = g.localId;
    switch (e.type) {
      case 'hit': if (e.dot) break; if (e.dstId === me) this.play(e.blocked ? 'block' : 'hurt', 0.8); else { const mine = e.srcId === me ? 1 : 0.55; if (e.crit) this.play('crit', 0.7 * mine, e); this.play(e.heavy ? 'hit_heavy' : e.blocked || A(e.dstId)?.defId === 'cursed_knight' ? 'hit_metal' : 'hit', 0.75 * mine, e); if (e.element !== 'physical') this.play(ELEMENT_SOUND[e.element], 0.3 * mine, e, 1.25); } break;
      case 'cast': { const a = A(e.actorId), d = Abilities.find(e.ability); if (!a || !d) break; const own = a.id === me ? 1 : 0.55; if (e.phase === 'windup') { if (a.kind === 'enemy' && d.unblockable) this.play('warn', 0.7, a); break; } const n = d.slot === 'ultimate' ? 'ult' : d.anim === 'bow' ? 'bow' : d.slot === 'light' ? (d.element === 'physical' ? 'swing_light' : ELEMENT_SOUND[d.element]) : d.slot === 'heavy' ? 'swing_heavy' : d.anim === 'roar' ? 'roar' : d.anim === 'slam' ? 'slam' : ELEMENT_SOUND[d.element]; this.play(MANIFEST.sfx[`ab_${d.id}`] ? `ab_${d.id}` : n, (d.slot === 'light' ? 0.4 : 0.7) * own, a, a.boss ? 0.75 : 1, n); break; }
      case 'heal': if (e.amount >= 5) this.play('heal', 0.4, A(e.dstId)); break; case 'parry': this.play('parry', 1, e); break; case 'dodge': this.play('dodge', e.actorId === me ? 0.6 : 0.3, A(e.actorId)); break;
      case 'stagger': this.play('stagger', 0.7, A(e.actorId)); break; case 'death': this.play(e.boss ? 'roar' : 'death', e.boss ? 1 : 0.55, e, e.boss ? 0.6 : 1); break; case 'downed': this.play('downed', 0.9); break; case 'revived': this.play('revive', 0.9); break;
      case 'spawn': if (e.look !== 'none') this.play('spawn', 0.5, A(e.actorId)); break; case 'fx': if (/slam|shock|explo|impact_/.test(e.fx)) this.play(/slam|shock/.test(e.fx) ? 'slam' : ELEMENT_SOUND[e.element], 0.5, e); break; case 'synergy': this.play('synergy', 0.9, e); break;
      case 'bossIntro': case 'bossPhase': this.play('roar', 1, undefined, 0.7); break; case 'bark': if (Math.hypot((A(e.actorId)?.x ?? this.ear.x) - this.ear.x, (A(e.actorId)?.z ?? this.ear.z) - this.ear.z) < 40) void this.speak(e.text, null); break; case 'dialog': if (e.playerId === me) { this.play('open', 0.5); void this.speak(e.dialog.text, e.dialog.id); } break; case 'dialogClose': if (e.playerId === me && this.talk === e.id) this.stopSpeech(); break;
      case 'pickup': if (e.playerId === me) this.play(e.kind === 'item' ? (e.item && (e.item.rarity === 'legendary' || e.item.rarity === 'mythic') ? 'legendary' : 'item') : e.kind === 'resource' ? 'gold' : 'heal', 0.5); break; case 'boon': if (e.playerId === me) this.play('shrine', 0.7); break;
      case 'interact': this.play(e.kind === 'chest' ? 'chest' : /portal/.test(e.kind) ? 'portal' : /shrine|altar|soul|lore/.test(e.kind) ? 'shrine' : 'item', 0.7, A(e.actorId)); break; case 'gate': this.play('gate', 0.8); break; case 'ping': this.play('success', 0.6); break; case 'denied': if (e.playerId === me && e.reason !== 'cooldown') this.play('error', 0.35); break; case 'runEnd': if (this.talk !== null) this.stopSpeech(); this.play(e.victory ? 'levelup' : 'downed', 1); break;
    }
  }
  update(g: GameSession | null, screen: ScreenId, dt: number) {
    if (!this.ctx) return; this.sync(g); this.watch(dt); let music = screen === 'loading' ? '' : 'title', amb = ''; const s = g?.state;
    if (screen === 'title') this.prevLevel = 0; // nur über den Titel lässt sich der Charakter wechseln; Lauf -> Hub behält die Fanfare
    if (g && s && screen === 'game') {
      const a = s.actors.find((x) => x.id === g.localId); if (a) { this.ear.x = a.x; this.ear.z = a.z; if (this.prevLevel && a.level > this.prevLevel) this.play('levelup', 0.9); this.prevLevel = a.level; this.preload(a); this.steps(a); }
      const boss = s.run.bossId ? s.actors.find((x) => x.id === s.run.bossId && !x.dead) : null; music = s.run.phase === 'victory' ? 'victory' : s.run.phase === 'failed' ? 'defeat' : boss ? `boss_${boss.defId}` : s.spec.regionId; amb = s.spec.regionId; if (boss && !this.decks.music?.usable(MANIFEST.music[music])) music = 'boss';
    } else if (screen === 'result') music = 'hub';
    this.duck += ((this.speaking ? 0.45 : 1) - this.duck) * Math.min(1, dt * 5);
    this.decks.music?.want(MANIFEST.music[music], !/^(victory|defeat)$/.test(music), this.duck, dt); this.decks.ambience?.want(MANIFEST.ambience[amb], true, 1, dt);
  }
  /** Schritte aus der wirklich zurückgelegten Strecke: vx/vz bleiben in der Pause und an Wänden stehen. */
  private steps(a: Actor) {
    const p = this.pos, d = p ? Math.hypot(a.x - p.x, a.z - p.z) : 0; this.pos = { x: a.x, z: a.z };
    if (!d || d > 2 || a.action || Math.hypot(a.vx, a.vz) <= 1.5) return; if ((this.stepT -= d) <= 0) { this.stepT = 2.1; this.play('step', 0.45); }
  }
}
export const createAudio = (yaw?: () => number): AudioApi => new AudioEngine(yaw);

import type { AudioApi, GameSession, ScreenId } from '../contracts/app';
import type { Element } from '../contracts/ids';
import type { SettingsSave } from '../contracts/meta';
import type { SimEvent } from '../contracts/sim';
import { hashString } from '../core/rng';
import { Abilities } from '../sim/registry';
import { MANIFEST } from './manifest';
import { RECIPES, renderRecipe } from './synth';

export const voiceKey = (text: string) => hashString(text).toString(36);
const BASE = `${import.meta.env?.BASE_URL ?? './'}audio/`, MAX_VOICES = 26;
/** Mindestabstand gleicher Klänge in Sekunden */ const THROTTLE: Record<string, number> = { hit: 0.035, step: 0.05, gold: 0.05, hover: 0.05, swing_light: 0.05 };
const ELEMENT_SOUND: Record<Element, string> = { physical: 'swing_heavy', fire: 'fire', ice: 'ice', lightning: 'lightning', shadow: 'shadow', arcane: 'arcane', poison: 'poison', spirit: 'spirit' };
interface Track { name: string; el: HTMLAudioElement; gain: GainNode; target: number }

/** Klangausgabe: vier Busse, begrenzte Stimmenzahl, räumliche Position relativ zum Helden, weiche Musikwechsel. */
class AudioEngine implements AudioApi {
  private ctx: AudioContext | null = null; private bus!: Record<'master' | 'music' | 'sfx' | 'voice' | 'ambience', GainNode>; private s: SettingsSave | null = null;
  private buffers = new Map<string, AudioBuffer>(); private loading = new Set<string>(); private last = new Map<string, number>(); private voices = 0; private tracks = new Map<string, Track>(); private ear = { x: 0, z: 0 }; private speaking: AudioBufferSourceNode | null = null; private duck = 1; private prevLevel = 0; private stepT = 0;
  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as any).webkitAudioContext; if (!C) return; const c: AudioContext = (this.ctx = new C({ latencyHint: 'interactive' })), g = () => c.createGain(), comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5; this.bus = { master: g(), music: g(), sfx: g(), voice: g(), ambience: g() }; for (const k of ['music', 'sfx', 'voice', 'ambience'] as const) this.bus[k].connect(this.bus.master); this.bus.master.connect(comp).connect(c.destination);
      if (this.s) this.applySettings(this.s); for (const k of ['click', 'hit', 'swing_light', 'dodge']) this.buffer(k);
      document.addEventListener('visibilitychange', () => { if (document.hidden) void c.suspend(); else void c.resume(); for (const t of this.tracks.values()) document.hidden ? t.el.pause() : void t.el.play().catch(() => {}); });
    }
    if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume();
  }
  applySettings(s: SettingsSave) { this.s = s; if (!this.ctx) return; const v = s.volume, set = (g: GainNode, x: number) => g.gain.setTargetAtTime(x, this.ctx!.currentTime, 0.05), sq = (x: number) => x * x; set(this.bus.master, s.muted ? 0 : sq(v.master)); set(this.bus.music, sq(v.music) * 0.7); set(this.bus.ambience, sq(v.sfx) * 0.5); set(this.bus.sfx, sq(v.sfx)); set(this.bus.voice, sq(v.voice) * 1.2); }

  private async load(url: string) { if (this.buffers.has(url) || this.loading.has(url)) return; this.loading.add(url); try { const r = await fetch(BASE + url); if (!r.ok) throw new Error(String(r.status)); this.buffers.set(url, await this.ctx!.decodeAudioData(await r.arrayBuffer())); } catch (e) { console.warn('Audio fehlt:', url, e); } finally { this.loading.delete(url); } }
  private buffer(name: string): AudioBuffer | null {
    const files = MANIFEST.sfx[name]; if (files?.length) { const f = files[Math.floor(Math.random() * files.length)]!, b = this.buffers.get(f); if (b) return b; for (const x of files) void this.load(x); }
    const r = RECIPES[name]; if (!r) return null; let b = this.buffers.get('~' + name); if (!b) this.buffers.set('~' + name, (b = renderRecipe(this.ctx!, r))); return b;
  }
  /** at = Weltposition; ohne Angabe mittig und voll. */
  play(name: string, vol = 1, at?: { x: number; z: number }, rate = 1) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.voices >= MAX_VOICES) return; const now = c.currentTime; if (now - (this.last.get(name) ?? -1) < (THROTTLE[name] ?? 0.02)) return;
    let pan = 0; if (at) { const dx = at.x - this.ear.x, dz = at.z - this.ear.z, d = Math.hypot(dx, dz); if (d > 34) return; vol *= 1 / (1 + (d / 11) ** 2); pan = Math.max(-0.8, Math.min(0.8, (dz * 0.7 - dx * 0.7) / -16)); }
    const b = this.buffer(name); if (!b || vol < 0.01) return; this.last.set(name, now); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = vol; s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(this.bus.sfx); } else g.connect(this.bus.sfx);
    this.voices++; s.onended = () => { this.voices--; g.disconnect(); }; s.start();
  }
  private async speak(text: string) { const f = MANIFEST.voice[voiceKey(text)], c = this.ctx; if (!f || !c) return; await this.load(f); const b = this.buffers.get(f); if (!b) return; try { this.speaking?.stop(); } catch { /* bereits beendet */ } const s = c.createBufferSource(); s.buffer = b; s.connect(this.bus.voice); this.speaking = s; s.onended = () => { if (this.speaking === s) this.speaking = null; }; s.start(); }
  ui(n: Parameters<AudioApi['ui']>[0]) { this.play(n, 0.6); }

  handle(e: SimEvent, g: GameSession) {
    if (!this.ctx) return; const A = (id: number) => g.state.actors.find((a) => a.id === id), me = g.localId;
    switch (e.type) {
      case 'hit': if (e.dot) break; if (e.dstId === me) this.play(e.blocked ? 'block' : 'hurt', 0.8); else { const mine = e.srcId === me ? 1 : 0.55; if (e.crit) this.play('crit', 0.7 * mine, e); this.play(e.heavy ? 'hit_heavy' : e.blocked || A(e.dstId)?.defId === 'cursed_knight' ? 'hit_metal' : 'hit', 0.75 * mine, e); if (e.element !== 'physical') this.play(ELEMENT_SOUND[e.element], 0.3 * mine, e, 1.25); } break;
      case 'cast': { const a = A(e.actorId), d = Abilities.find(e.ability); if (!a || !d) break; const own = a.id === me ? 1 : 0.55; if (e.phase === 'windup') { if (a.kind === 'enemy' && d.unblockable) this.play('warn', 0.7, a); break; } const n = d.slot === 'ultimate' ? 'ult' : MANIFEST.sfx[`ab_${d.id}`] ? `ab_${d.id}` : d.anim === 'bow' ? 'bow' : d.slot === 'light' ? (d.element === 'physical' ? 'swing_light' : ELEMENT_SOUND[d.element]) : d.slot === 'heavy' ? 'swing_heavy' : d.anim === 'roar' ? 'roar' : d.anim === 'slam' ? 'slam' : ELEMENT_SOUND[d.element]; this.play(n, (d.slot === 'light' ? 0.4 : 0.7) * own, a, a.boss ? 0.75 : 1); break; }
      case 'heal': if (e.amount >= 5) this.play('heal', 0.4, A(e.dstId)); break; case 'parry': this.play('parry', 1, e); break; case 'dodge': this.play('dodge', e.actorId === me ? 0.6 : 0.3, A(e.actorId)); break;
      case 'stagger': this.play('stagger', 0.7, A(e.actorId)); break; case 'death': this.play(e.boss ? 'roar' : 'death', e.boss ? 1 : 0.55, e, e.boss ? 0.6 : 1); break; case 'downed': this.play('downed', 0.9); break; case 'revived': this.play('revive', 0.9); break;
      case 'spawn': if (e.look !== 'none') this.play('spawn', 0.5, A(e.actorId)); break; case 'fx': if (/slam|shock|explo|impact_/.test(e.fx)) this.play(/slam|shock/.test(e.fx) ? 'slam' : ELEMENT_SOUND[e.element], 0.5, e); break; case 'synergy': this.play('synergy', 0.9, e); break;
      case 'bossIntro': case 'bossPhase': this.play('roar', 1, undefined, 0.7); break; case 'bark': if (Math.hypot((A(e.actorId)?.x ?? this.ear.x) - this.ear.x, (A(e.actorId)?.z ?? this.ear.z) - this.ear.z) < 40) void this.speak(e.text); break; case 'dialog': if (e.playerId === me) { this.play('open', 0.5); void this.speak(e.dialog.text); } break;
      case 'pickup': if (e.playerId === me) this.play(e.kind === 'item' ? (e.item && (e.item.rarity === 'legendary' || e.item.rarity === 'mythic') ? 'legendary' : 'item') : e.kind === 'resource' ? 'gold' : 'heal', 0.5); break; case 'boon': if (e.playerId === me) this.play('shrine', 0.7); break;
      case 'interact': this.play(e.kind === 'chest' ? 'chest' : /portal/.test(e.kind) ? 'portal' : /shrine|altar|soul|lore/.test(e.kind) ? 'shrine' : 'item', 0.7, A(e.actorId)); break; case 'gate': this.play('gate', 0.8); break; case 'ping': this.play('success', 0.6); break; case 'denied': if (e.playerId === me && e.reason !== 'cooldown') this.play('error', 0.35); break; case 'runEnd': this.play(e.victory ? 'levelup' : 'downed', 1); break;
    }
  }
  update(g: GameSession | null, screen: ScreenId, dt: number) {
    const c = this.ctx; if (!c) return; let music = screen === 'loading' ? '' : 'title', amb = ''; const s = g?.state;
    if (g && s && screen === 'game') {
      const a = s.actors.find((x) => x.id === g.localId); if (a) { this.ear.x = a.x; this.ear.z = a.z; if (this.prevLevel && a.level > this.prevLevel) this.play('levelup', 0.9); this.prevLevel = a.level; const v = Math.hypot(a.vx, a.vz); if (v > 1.5 && !a.action && (this.stepT -= dt * v) <= 0) { this.stepT = 2.1; this.play('step', 0.45); } }
      const boss = s.run.bossId ? s.actors.find((x) => x.id === s.run.bossId && !x.dead) : null; music = s.run.phase === 'victory' ? 'victory' : s.run.phase === 'failed' ? 'defeat' : boss ? `boss_${boss.defId}` : s.spec.regionId; amb = s.spec.regionId; if (boss && !MANIFEST.music[music]) music = 'boss';
    } else if (screen === 'result') music = 'hub';
    this.duck += ((this.speaking ? 0.45 : 1) - this.duck) * Math.min(1, dt * 5); this.want('music', music, MANIFEST.music[music], dt); this.want('ambience', amb, MANIFEST.ambience[amb], dt);
  }
  /** Blendet zum gewünschten Titel; Wiedergabe über <audio>, damit lange Stücke auf dem iPhone keinen Speicher belegen. */
  private want(kind: 'music' | 'ambience', name: string, file: string | undefined, dt: number) {
    const key = `${kind}:${name}`; if (file && !this.tracks.has(key) && this.ctx!.state === 'running') { const el = new window.Audio(BASE + file); el.loop = !/^(victory|defeat)$/.test(name); el.preload = 'auto'; const gain = this.ctx!.createGain(); gain.gain.value = 0; this.ctx!.createMediaElementSource(el).connect(gain).connect(this.bus[kind]); void el.play().catch(() => {}); this.tracks.set(key, { name, el, gain, target: 0 }); }
    for (const [k, t] of this.tracks) { if (!k.startsWith(kind)) continue; const on = k === key; t.target += ((on ? 1 : 0) - t.target) * Math.min(1, dt * (on ? 1 : 1.8)); t.gain.gain.value = t.target * (kind === 'music' ? this.duck : 1); if (!on && t.target < 0.01) { t.el.pause(); t.el.removeAttribute('src'); t.el.load(); t.gain.disconnect(); this.tracks.delete(k); } }
  }
}
export const createAudio = (): AudioApi => new AudioEngine();

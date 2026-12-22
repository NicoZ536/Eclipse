import { Bank } from './bank';
import { PRIO, type Cue, type Point } from './desk';
import { MANIFEST } from './manifest';
import { Limits, SEND, infoOf, levelOf, limitsOf } from './mix';
import type { Mixer } from './mixer';
import { shadeOf, shaded } from './occlusion';
import { onset } from './sounds';
import { FAR_RANGE, RANGE, airHz, dbToGain, distanceGain, panOf, wetBoost } from './space';
import { RECIPES, renderRecipe } from './synth';
import { FADE, GROUP_OF, SLOTS, SLOTS_SMALL, admit, type Running } from './voices';

export { PRIO, type Cue, type Point, type Prio } from './desk';
/** Mono aus beiden Lautsprechern wäre 3 dB lauter als über den Panoramaregler. */ const CENTER = Math.SQRT1_2;
/** Streuung je Anschlag */ const RATE = 0.04, LEVEL = 1.5;

interface Voice extends Running { id?: string; src: AudioBufferSourceNode; gain: GainNode; nodes: AudioNode[]; until: number }
/** Spielt kurze Klänge: räumlich zum Helden, mit festen Plätzen je Gruppe und Bündelung. */
export class Player {
  readonly ear: Point = { x: 0, z: 0 }; /** weniger Plätze auf dem Handy */ small = false;
  /** Holt einen Klang, der beim Erklingen fehlt. Audio.ts stellt ihn im Kampf hinten an, statt sofort zu dekodieren. */ fetch = (name: string): void => { void this.bank.load(name); };
  /** Material in m zwischen Ohr und Quelle; Audio.ts verbindet es mit der Karte */ blocked: ((at: Point) => number) | null = null;
  private synth = new Map<string, AudioBuffer>(); private limits = new Limits(); private voices: Voice[] = []; private told = new Set<string>();
  constructor(private ctx: BaseAudioContext, private mixer: Mixer, readonly bank: Bank, private yaw: () => number) {}
  /** laufende Stimmen */ get active(): readonly Running[] { return this.voices; }

  /** Fassung aus der Bank; fehlende werden nachgeladen. Bis dahin und ohne Datei der prozedurale Klang, sofern es einen gibt. */
  private take(name: string, take?: number): { buffer: AudioBuffer; db: number } | null {
    const files = MANIFEST.sfx[name], got = this.bank.pick(name, take); if (got) return { buffer: got.buffer, db: levelOf(name, got.take) }; if (take !== undefined) return null;
    if (files?.length) this.fetch(name); const r = RECIPES[name];
    if (r) { let b = this.synth.get(name); if (!b) this.synth.set(name, (b = renderRecipe(this.ctx, r))); return { buffer: b, db: levelOf(name) }; }
    if (!files?.length && !this.told.has(name)) { this.told.add(name); console.warn('Klang fehlt im Verzeichnis:', name); }
    return null;
  }
  /** true, wenn der Klang erklingt */
  play(c: Cue): boolean {
    const { ctx, mixer } = this, now = ctx.currentTime; if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') return false;
    let dist = 0, near = 1; if (c.at) { dist = Math.hypot(c.at.x - this.ear.x, c.at.z - this.ear.z); near = c.level ? 1 : distanceGain(dist, c.far ? FAR_RANGE : RANGE); if (near < 0.01) return false; }
    if (!this.limits.allow(c.limits ?? limitsOf(c.name), now)) return false;
    const got = this.take(c.name, c.take) ?? (c.fallback ? this.take(c.fallback) : null); if (!got) return false;
    const shade = this.blocked && c.at && !c.level && dist > 5 && shaded(c.bus) ? shadeOf(this.blocked(c.at)) : null, hz = Math.min(c.hz ?? 18000, c.level ? 18000 : airHz(dist), shade?.hz ?? 18000);
    const tonal = !!infoOf(c.name).tone, vol = dbToGain(got.db + (c.db ?? 0) + (shade?.db ?? 0) + (Math.random() * 2 - 1) * LEVEL) * near, start = now + (c.when ?? 0);
    this.sweep(now); const wish = { name: c.name, group: GROUP_OF[c.bus], prio: c.prio, vol, dist }, room = admit(this.voices, wish, this.small ? SLOTS_SMALL : SLOTS, now);
    if (room === false) return false; if (room !== true) this.cut(room, now);

    const src = ctx.createBufferSource(), gain = ctx.createGain(), nodes: AudioNode[] = [gain], rate = (c.rate ?? 1) * (tonal ? 1 : 1 + (Math.random() * 2 - 1) * RATE), out = mixer.input(c.bus);
    src.buffer = c.reverse ? this.backwards(got.buffer) : got.buffer; src.playbackRate.value = rate; let tail: AudioNode = gain; src.connect(gain); gain.gain.value = vol;
    if (hz < 16000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = 0; tail = tail.connect(f); nodes.push(f); }
    const wet = c.send ?? SEND[c.bus]; if (wet > 0) { const s = ctx.createGain(); s.gain.value = mixer.wet(wet, c.level ? 0 : wetBoost(dist)); tail.connect(s).connect(mixer.hall); nodes.push(s); }
    if (c.at && got.buffer.numberOfChannels < 2) { const p = ctx.createStereoPanner(); p.pan.value = panOf(c.at, this.ear, this.yaw()); tail.connect(p).connect(out); nodes.push(p); }
    else { const p = ctx.createGain(); p.gain.value = got.buffer.numberOfChannels < 2 ? CENTER : 1; tail.connect(p).connect(out); nodes.push(p); }
    const v: Voice = { ...wish, id: c.id, start, src, gain, nodes, until: start + (got.buffer.duration || 0.5) / rate + 0.2 }; this.voices.push(v);
    src.onended = () => this.drop(v); src.start(c.when ? start : 0, c.reverse ? 0 : onset(got.buffer)); return true;
  }
  private drop(v: Voice) { const i = this.voices.indexOf(v); if (i >= 0) this.voices.splice(i, 1); for (const n of v.nodes) n.disconnect(); }
  /** Sicherheitsnetz, falls onended ausbleibt */
  private sweep(now: number) { for (let i = this.voices.length - 1; i >= 0; i--) if (this.voices[i]!.until < now) this.drop(this.voices[i]!); }
  /** Weicht einem wichtigeren Klang; kurz ausgeblendet, damit es nicht knackt. */
  private cut(v: Voice, now: number, fade = FADE) { this.voices.splice(this.voices.indexOf(v), 1); const g = v.gain.gain; g.cancelScheduledValues(now); g.setValueAtTime(v.vol, now); g.linearRampToValueAtTime(0, now + fade); v.src.stop(now + fade + 0.005); }
  /** Alles mit dieser Kennung endet in `fade` s; Geplantes erklingt gar nicht erst. */
  stop(id: string, fade = FADE) {
    const now = this.ctx.currentTime;
    for (let i = this.voices.length - 1; i >= 0; i--) { const v = this.voices[i]!; if (v.id !== id) continue; if (v.start <= now) this.cut(v, now, fade); else { v.src.onended = null; v.src.stop(); this.drop(v); } }
  }
  /** Gespiegelte Fassung, je Klang einmal gerechnet (höchstens rund 0,2 MiB) */ private turned = new WeakMap<AudioBuffer, AudioBuffer>();
  private backwards(b: AudioBuffer): AudioBuffer {
    let r = this.turned.get(b); if (r) return r; r = this.ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) r.getChannelData(c).set(b.getChannelData(c)); for (let c = 0; c < b.numberOfChannels; c++) r.getChannelData(c).reverse(); this.turned.set(b, r); return r;
  }
  /** Alles Laufende verstummt in `s` Sekunden, etwa beim Tod des Bosses. Schon Geplantes bleibt. */
  silence(s: number) { const now = this.ctx.currentTime; for (const v of this.voices) { if (v.start > now) continue; const g = v.gain.gain; g.cancelScheduledValues(now); g.setValueAtTime(v.vol, now); g.linearRampToValueAtTime(0, now + s); v.src.stop(now + s + 0.005); } }
}

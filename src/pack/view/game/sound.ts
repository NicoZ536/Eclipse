/** Klänge eines eigenen Spiels: ein kleiner eingebauter Satz, im Browser gerechnet, dazu eingeführte Dateien. Keine Datei von Eclipse. */
type Wave = OscillatorType; interface Note { /** Hz */ f: number; /** Hz am Ende */ to?: number; /** s */ at?: number; d: number; v?: number; w?: Wave } interface Tone { notes?: Note[]; /** Rauschen: Dauer, Filter in Hz */ noise?: { d: number; f: number; to?: number; v: number } }
const T: Record<string, Tone> = {
  coin: { notes: [{ f: 988, d: 0.07, w: 'square', v: 0.25 }, { f: 1319, at: 0.07, d: 0.22, w: 'square', v: 0.25 }] }, heal: { notes: [{ f: 523, d: 0.12 }, { f: 659, at: 0.09, d: 0.12 }, { f: 784, at: 0.18, d: 0.25 }] }, jump: { notes: [{ f: 260, to: 620, d: 0.18, w: 'triangle', v: 0.6 }] }, click: { notes: [{ f: 720, to: 540, d: 0.05, w: 'triangle', v: 0.5 }] },
  door: { notes: [{ f: 130, to: 80, d: 0.35, w: 'sawtooth', v: 0.3 }], noise: { d: 0.3, f: 500, v: 0.3 } }, build: { notes: [{ f: 196, d: 0.08, w: 'square', v: 0.3 }, { f: 294, at: 0.1, d: 0.14, w: 'square', v: 0.3 }], noise: { d: 0.12, f: 1400, v: 0.3 } }, pop: { notes: [{ f: 420, to: 90, d: 0.14, w: 'triangle', v: 0.7 }] }, hit: { noise: { d: 0.09, f: 2200, to: 500, v: 0.5 }, notes: [{ f: 210, to: 110, d: 0.09, w: 'square', v: 0.25 }] },
  hurt: { notes: [{ f: 300, to: 120, d: 0.25, w: 'sawtooth', v: 0.35 }] }, shoot: { notes: [{ f: 880, to: 260, d: 0.1, w: 'square', v: 0.2 }] }, strike: { noise: { d: 0.14, f: 3200, to: 700, v: 0.4 } }, step: { noise: { d: 0.05, f: 700, v: 0.15 } }, magic: { notes: [{ f: 440, to: 1320, d: 0.4, v: 0.4 }, { f: 554, to: 1660, at: 0.05, d: 0.4, v: 0.3 }] }, alarm: { notes: [{ f: 660, d: 0.14, w: 'square', v: 0.25 }, { f: 440, at: 0.16, d: 0.14, w: 'square', v: 0.25 }] },
  win: { notes: [{ f: 523, d: 0.14 }, { f: 659, at: 0.13, d: 0.14 }, { f: 784, at: 0.26, d: 0.14 }, { f: 1047, at: 0.39, d: 0.5 }] }, lose: { notes: [{ f: 392, d: 0.2 }, { f: 330, at: 0.2, d: 0.2 }, { f: 262, at: 0.4, d: 0.55 }] },
};
/** Einfache Begleitung: Grundtöne je Takt und ein Muster darüber, in Halbtönen über A2 */
const SONGS: Record<string, { beat: number; roots: number[]; steps: (number | null)[]; wave: Wave }> = { ruhig: { beat: 0.42, roots: [0, -4, 3, -2], steps: [12, null, 19, null, 24, null, 19, null], wave: 'sine' }, flott: { beat: 0.17, roots: [0, 5, -2, 3], steps: [12, 16, 19, 24, 19, 16, 19, 12], wave: 'triangle' }, spannung: { beat: 0.21, roots: [0, 0, 1, -2], steps: [0, null, 0, 12, null, 0, 7, null], wave: 'sawtooth' } };
export interface Loud { volume: number; music: number; sfx: number }
/** So lange klingt ein Stück aus, während das nächste kommt (s) */ export const FADE = 1.4;
/** Ein Stück mit eigenem Lautstärkeweg, damit zwei sich überblenden können */ interface Voice { gain: GainNode; track: AudioBufferSourceNode | null }

export class OwnSound {
  private ctx: AudioContext | null = null; private out!: GainNode; private fx!: GainNode; private tune!: GainNode; private noise: AudioBuffer | null = null; private files = new Map<string, Promise<AudioBuffer | null>>(); private song = ''; private next = 0; private step = 0; private voice: Voice | null = null; private last = new Map<string, number>(); private loud: Loud = { volume: 0.8, music: 0.5, sfx: 0.8 };
  /** `file` liefert die Bytes eines eingeführten Klangs */
  constructor(private file: (id: string) => Promise<ArrayBuffer | null>) {}
  /** Erst nach einer Geste erlaubt der Browser Ton */
  unlock() { if (!this.ctx) { try { const c = new AudioContext(); this.ctx = c; this.out = c.createGain(); this.fx = c.createGain(); this.tune = c.createGain(); this.fx.connect(this.out); this.tune.connect(this.out); this.out.connect(c.destination); const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823 - 1; } this.noise = b; this.set(this.loud); const m = this.song; this.song = ''; this.music(m); } catch { return; } } if (this.ctx.state === 'suspended') void this.ctx.resume(); }
  set(l: Loud) { this.loud = l; if (!this.ctx) return; this.out.gain.value = l.volume; this.fx.gain.value = l.sfx; this.tune.gain.value = l.music * 0.6; }
  private load(id: string): Promise<AudioBuffer | null> { let p = this.files.get(id); if (!p) this.files.set(id, (p = this.file(id).then((b) => (b && this.ctx ? this.ctx.decodeAudioData(b) : null)).catch(() => null))); return p; }
  play(name: string) {
    const c = this.ctx; if (!c || !name) return; const now = c.currentTime; if (now - (this.last.get(name) ?? -1) < 0.03) return; this.last.set(name, now);
    if (name.startsWith('asset:')) { void this.load(name.slice(6)).then((b) => { if (!b) return; const s = c.createBufferSource(); s.buffer = b; s.connect(this.fx); s.start(); }); return; } const t = T[name]; if (!t) return;
    for (const n of t.notes ?? []) this.note(n, now, this.fx, 0.35); if (t.noise && this.noise) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), { d, v } = t.noise; s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(t.noise.f, now); if (t.noise.to) f.frequency.exponentialRampToValueAtTime(t.noise.to, now + d); g.gain.setValueAtTime(v, now); g.gain.exponentialRampToValueAtTime(0.001, now + d); s.connect(f).connect(g).connect(this.fx); s.start(now, 0, d + 0.02); }
  }
  private note(n: Note, now: number, to: AudioNode, gain: number) { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(), at = now + (n.at ?? 0), v = (n.v ?? 0.5) * gain; o.type = n.w ?? 'sine'; o.frequency.setValueAtTime(n.f, at); if (n.to) o.frequency.exponentialRampToValueAtTime(n.to, at + n.d); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + n.d); o.connect(g).connect(to); o.start(at); o.stop(at + n.d + 0.03); }
  get playing(): string { return this.song; }
  /** Wechselt weich: Das alte Stück klingt aus, das neue kommt. Dasselbe Stück läuft ungestört weiter. */
  music(name: string) {
    if (name === this.song) return; const old = this.voice, c = this.ctx; this.song = name; this.step = 0; this.next = 0; this.voice = null; if (!c) return; const now = c.currentTime;
    if (old) { old.gain.gain.cancelScheduledValues(now); old.gain.gain.setValueAtTime(old.gain.gain.value, now); old.gain.gain.linearRampToValueAtTime(0, now + FADE); old.track?.stop(now + FADE); setTimeout(() => old.gain.disconnect(), (FADE + 0.4) * 1000); }
    if (!name) return; const v: Voice = { gain: c.createGain(), track: null }; this.voice = v; v.gain.connect(this.tune); const rise = () => { const t = c.currentTime; v.gain.gain.setValueAtTime(old ? 0 : 1, t); if (old) v.gain.gain.linearRampToValueAtTime(1, t + FADE); };
    if (!name.startsWith('asset:')) { rise(); return; } void this.load(name.slice(6)).then((b) => { if (!b || this.voice !== v) return; const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(v.gain); rise(); s.start(); v.track = s; });
  }
  /** Je Bild: legt die nächsten Töne der eingebauten Begleitung bereit */
  frame() { const c = this.ctx, s = SONGS[this.song], to = this.voice?.gain; if (!c || !s || !to || c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + 0.05; while (this.next < c.currentTime + 0.25) { const bar = Math.floor(this.step / 16) % s.roots.length, k = this.step % s.steps.length, root = s.roots[bar]!, n = s.steps[k]!; if (this.step % 8 === 0) this.note({ f: 110 * 2 ** (root / 12), d: s.beat * 7, w: 'triangle', v: 0.5 }, this.next, to, 0.3); if (n !== null) this.note({ f: 110 * 2 ** ((root + n) / 12), d: s.beat * 1.6, w: s.wave, v: s.wave === 'sawtooth' ? 0.14 : 0.35 }, this.next, to, 0.3); this.next += s.beat; this.step++; } }
  dispose() { this.voice?.track?.stop(); void this.ctx?.close(); this.ctx = null; }
}

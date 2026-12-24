import type { Bank } from './bank';
import { levelOf, infoOf } from './mix';
import { dbToGain } from './space';

/** Blende an der Naht und beim Kommen und Gehen in s */ const SEAM = 0.03, IN = 0.5, OUT = 0.8;
/** So früh wird die nächste Runde eingeplant */ const AHEAD = 0.4;
interface Round { src: AudioBufferSourceNode; gain: GainNode; end: number }

/**
 * Leise Flächen unter der Musik (docs/SOUNDDESIGN.md, 8.2): der Puls der Spannung und der Ton vor dem Tor.
 * Der Puls dauert genau zwei Takte. Er wird auf jedem zweiten Takt neu angesetzt statt endlos wiederholt, damit er gespielten Schwankungen des Stücks folgt.
 */
export class Under {
  private name = ''; private out: GainNode | null = null; private live: Round[] = []; private next = 0;
  constructor(private ctx: BaseAudioContext, private to: AudioNode, private bank: Bank) {}
  get playing() { return this.name; }
  /** Je Bild: `name` soll klingen ('' = nichts). `mark`: Sekunden bis zum nächsten zweiten Takt frühestens in `lead` s, null = ohne Raster. */
  want(name: string, mark: ((lead: number) => number | null) | null, hold: boolean) {
    const now = this.ctx.currentTime; if (name !== this.name) this.fade(); if (!name) return;
    if (!this.name) { if (!this.bank.has(name)) { if (!hold) void this.bank.load(name); return; } this.name = name; this.out = this.ctx.createGain(); const g = this.out.gain; g.setValueAtTime(0, now); g.linearRampToValueAtTime(1, now + IN); this.out.connect(this.to); this.next = 0; }
    if (this.next && this.next - now > AHEAD) return;
    const got = this.bank.pick(name); if (!got) return; const [from, to] = infoOf(name).loop?.[got.take] ?? [0, got.buffer.duration], lead = Math.max(SEAM + 0.02, this.next - now - 0.25), wait = mark?.(lead) ?? null, at = wait !== null ? now + wait : Math.max(this.next, now + SEAM + 0.02); // nach einem Aussetzer liegt `next` in der Vergangenheit
    const src = this.ctx.createBufferSource(), gain = this.ctx.createGain(), g = gain.gain, vol = dbToGain(levelOf(name, got.take)) * Math.SQRT1_2, start = Math.max(now, at - SEAM), end = at + to - from; for (const r of this.live) if (r.end > at) this.leave(r, at);
    src.buffer = got.buffer; g.setValueAtTime(0, start); g.linearRampToValueAtTime(vol, at); g.setValueAtTime(vol, end); g.linearRampToValueAtTime(0, end + SEAM); src.connect(gain).connect(this.out!); src.start(start, Math.max(0, from - (at - start)), end + SEAM - start);
    const r: Round = { src, gain, end }; this.live.push(r); this.next = end; src.onended = () => { src.disconnect(); gain.disconnect(); this.live.splice(this.live.indexOf(r) >>> 0, 1); };
  }
  /** Vorzeitige Eins: Die laufende Runde weicht dort, wo die neue beginnt. */
  private leave(r: Round, at: number) { const g = r.gain.gain; g.cancelScheduledValues(at - SEAM); g.setTargetAtTime(0, at, SEAM / 3); r.src.stop(at + SEAM * 2); r.end = at; }
  private fade() {
    const { out } = this, now = this.ctx.currentTime; this.name = ''; this.next = 0; if (!out) return; this.out = null; out.gain.cancelScheduledValues(now); out.gain.setTargetAtTime(0, now, OUT / 4);
    const last = this.live.at(-1); for (const r of this.live) { r.src.stop(now + OUT); r.src.onended = () => { r.src.disconnect(); r.gain.disconnect(); if (r === last) out.disconnect(); }; } if (!last) out.disconnect(); this.live = [];
  }
}

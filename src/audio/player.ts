import { MANIFEST } from './manifest';
import { fileGain, synthGain, throttleOf } from './mix';
import { SoundCache, onset } from './sounds';
import { RECIPES, renderRecipe } from './synth';

/** Vorrang: Beiwerk (Schritte, fremde Hiebe) · Normales · Eigenes und Boss · Lebenswichtiges (Warnung, eigener Treffer, Parade) */
export const PRIO = { back: 0, normal: 1, own: 2, key: 3 } as const;
export type Prio = (typeof PRIO)[keyof typeof PRIO];
export interface Point { x: number; z: number }
/** Ein Klangauftrag. at = Weltposition, ohne Angabe mittig und voll. fallback = Ersatzklang, solange name nicht verfügbar ist. */
export interface Cue { name: string; vol: number; prio: Prio; at?: Point; rate?: number; fallback?: string }

export const MAX_VOICES = 26;
/** Beiwerk und Normales unter Sprache: rund −5 dB */ export const TALK_DUCK = 0.56;
/** So viele Stimmen darf eine Stufe höchstens belegen, damit Beiwerk nie alles füllt. */
const SHARE: Record<Prio, number> = { 0: 7, 1: 14, 2: 22, 3: MAX_VOICES };
/** gleicher Klang höchstens so oft zugleich */ const SAME = 4;
/** Obergrenze für dekodierte Klänge (rund 0,19 MB je Sekunde bei 48 kHz); auf dem iPhone beendet Safari sonst den Tab. */
export const SFX_BYTES = 24 * 1024 * 1024;

export interface Running { name: string; prio: Prio; vol: number; start: number }
/** Darf ein neuer Klang spielen? Liefert true, false oder die Stimme, die dafür weichen muss. */
export function admit<T extends Running>(running: readonly T[], c: { name: string; prio: Prio; vol: number }): T | boolean {
  const oldest = (l: readonly T[]) => l.reduce<T | null>((m, v) => (!m || v.start < m.start ? v : m), null);
  const same = running.filter((v) => v.name === c.name); if (same.length >= SAME) { const v = oldest(same)!; return v.prio <= c.prio && v.vol <= c.vol * 1.5 ? v : false; }
  if (running.filter((v) => v.prio <= c.prio).length < SHARE[c.prio] && running.length < MAX_VOICES) return true;
  const low = running.reduce<T | null>((m, v) => (!m || v.prio < m.prio || (v.prio === m.prio && v.vol < m.vol) ? v : m), null)!;
  if (low.prio < c.prio) return low; if (low.prio > c.prio || c.prio === PRIO.back) return false;
  return low.vol < c.vol ? low : c.prio === PRIO.key ? oldest(running.filter((v) => v.prio === low.prio)) ?? false : false;
}

interface Voice extends Running { src: AudioBufferSourceNode; gain: GainNode; until: number }
/** Spielt kurze Klänge: räumlich zum Helden, mit begrenzter Stimmenzahl und Vorrang. */
export class Player {
  readonly cache: SoundCache; readonly ear: Point = { x: 0, z: 0 };
  private synth = new Map<string, AudioBuffer>(); private last = new Map<string, number>(); private voices: Voice[] = [];
  /** Beiwerk und Normales; taucht für einen Augenblick ab, wenn Lebenswichtiges erklingt */ private back: GainNode;
  /** derselbe Zweig unter einer Sprechstimme; eigener Regler, damit sich beide Absenkungen nicht stören */ private under: GainNode; private talking = false;
  constructor(private ctx: AudioContext, private out: AudioNode, base: string, private yaw: () => number) { this.cache = new SoundCache(base, ctx, Infinity, SFX_BYTES); this.back = ctx.createGain(); this.under = ctx.createGain(); this.back.connect(this.under); this.under.connect(out); }
  /** Solange jemand spricht, treten Beiwerk und Normales zurück. Eigenes, Boss, Warnung und Parade bleiben voll. */
  talk(on: boolean) { if (on === this.talking) return; this.talking = on; this.under.gain.setTargetAtTime(on ? TALK_DUCK : 1, this.ctx.currentTime, on ? 0.08 : 0.35); }

  /** Holt nur die Dateien. Der Ersatzklang entsteht erst, wenn er wirklich gebraucht wird; für eine ganze Ausrüstung auf einmal stünde das Bild. */
  load(name: string) { for (const f of MANIFEST.sfx[name] ?? []) if (!this.cache.has(f)) void this.cache.load(f); }
  /** Zufällige geladene Variante; fehlende werden nachgeladen. Ohne Datei der prozedurale Klang. */
  buffer(name: string): { b: AudioBuffer; gain: number } | null {
    const files = MANIFEST.sfx[name];
    if (files?.length) { const ready = files.filter((f) => this.cache.has(f) || (void this.cache.load(f), false)); if (ready.length) { const f = ready[Math.floor(Math.random() * ready.length)]!; return { b: this.cache.get(f)!, gain: fileGain(f) }; } }
    const r = RECIPES[name]; if (!r) return null; let b = this.synth.get(name); if (!b) this.synth.set(name, (b = renderRecipe(this.ctx, r))); return { b, gain: synthGain(name) };
  }
  play(c: Cue) {
    const { ctx } = this; if (ctx.state !== 'running') return; const now = ctx.currentTime; if (now - (this.last.get(c.name) ?? -9) < throttleOf(c.name)) return;
    let vol = c.vol, pan = 0;
    if (c.at) { const dx = c.at.x - this.ear.x, dz = c.at.z - this.ear.z, d = Math.hypot(dx, dz); if (d > 34) return; vol *= 1 / (1 + (d / 11) ** 2); const y = this.yaw(); pan = Math.max(-0.8, Math.min(0.8, (Math.sin(y) * dz - Math.cos(y) * dx) / 16)); }
    if (vol < 0.01) return; const take = this.buffer(c.name) ?? (c.fallback ? this.buffer(c.fallback) : null); if (!take) return; const { b } = take; vol *= take.gain; // Pegel gehört zur Datei, die wirklich erklingt
    this.voices = this.voices.filter((v) => v.until > now); // Sicherheitsnetz, falls onended ausbleibt
    const pick = admit(this.voices, { name: c.name, prio: c.prio, vol }); if (pick === false) return; if (pick !== true) this.cut(pick);
    this.last.set(c.name, now); const src = ctx.createBufferSource(), gain = ctx.createGain(), rate = (c.rate ?? 1) * (0.94 + Math.random() * 0.12), bus = c.prio >= PRIO.own ? this.out : this.back;
    src.buffer = b; src.playbackRate.value = rate; gain.gain.value = vol; src.connect(gain);
    const side = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (side) { side.pan.value = pan; gain.connect(side).connect(bus); } else gain.connect(bus);
    const v: Voice = { name: c.name, prio: c.prio, vol, start: now, src, gain, until: now + (b.duration || 0.5) / rate + 0.2 }; this.voices.push(v);
    // Alles abhängen, auch das Panorama: Was am Bus hängen bleibt, rechnet der Tonfaden bis zur nächsten Speicherbereinigung weiter, im Kampf nach Minuten mehrere hundert Knoten
    src.onended = () => { this.voices = this.voices.filter((x) => x !== v); src.disconnect(); gain.disconnect(); side?.disconnect(); }; src.start(0, onset(b));
    if (c.prio === PRIO.key) { this.back.gain.setTargetAtTime(0.5, now, 0.01); this.back.gain.setTargetAtTime(1, now + 0.22, 0.12); }
  }
  /** Weicht einem wichtigeren Klang; kurz ausgeblendet, damit es nicht knackt. */
  private cut(v: Voice) { const now = this.ctx.currentTime; this.voices = this.voices.filter((x) => x !== v); v.gain.gain.setTargetAtTime(0, now, 0.012); v.src.stop(now + 0.06); }
}

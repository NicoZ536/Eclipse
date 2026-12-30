/** Tonspur des Films: Stimme, Geräusche, Klangbetten und Musik auf einer festen Zeitachse. Alles Gesetzte ist auf der Uhr des AudioContext geplant, das Bild folgt ihr. */
import type { FilmId, FilmTone } from '../contracts/film';
import { SCRIPTS, type Script } from '../film/script';
import type { DeckBus } from './decks';
import type { BusName } from './desk';
import { MANIFEST } from './manifest';
import { infoOf } from './mix';
import { trimOf } from './music';
import { onset, SoundCache } from './sounds';
import { dbToGain } from './space';

/** Was die Klangausgabe hergibt, sobald sie läuft */
export interface ToneDesk { ctx: AudioContext; base: string; voice: AudioNode; hall: AudioNode; input(b: BusName): AudioNode; decks: { music?: DeckBus; ambience?: DeckBus } }
export const voiceFile = (name: string) => `film/${name}.mp3`;
/** Jede Sprachdatei aller Filme, für Prüfungen */ export const FILM_FILES = Object.values(SCRIPTS).flatMap((s) => s.voice.map((v) => voiceFile(v.name)));
/** Aufnahmen liegen bei −18,5 LUFS, Ziel sind −19; mono aus beiden Lautsprechern zählt doppelt. */ const VOICE_GAIN = dbToGain(-0.5) * Math.SQRT1_2;
/** Geräusche liegen bei Stärke 1 auf der Lautheit der Stimme (LUFS) */ const LEVEL = -19;
/** Vorlauf bis zum ersten Ton; bis zu so viel vorher steht das nächste Stück bereit (s) */ const LEAD = 0.12, LAY = 2.6;
/** Stimme: 24 kHz genügen. Hall unter ihr, damit sie im Raum steht (dB) */ const RATE = 24000, ROOM = -24;
/** Obergrenze für alles Dekodierte: rund 45 s Sprache und die Geräusche */ const BYTES = 14 * 1024 * 1024;

interface Piece { file: string; rate: number; at: number; gain: number; speed: number; /** Länge auf der Filmzeit, null = ganz */ dur: number | null; loop: [number, number] | null; fade: number; bus: 'voice' | BusName }
/** Fassung je Einsatz: reihum, damit sich nichts wiederholt und jeder Lauf gleich klingt */
export function plan(s: Script): Piece[] {
  const turn = new Map<string, number>(), next = (n: string) => { const files = MANIFEST.sfx[n] ?? [], i = turn.get(n) ?? 0; turn.set(n, i + 1); const take = files.length ? i % files.length : 0; return { file: files[take], gain: dbToGain(LEVEL - (infoOf(n).lufs[take] ?? LEVEL)) }; };
  const out: Piece[] = s.voice.map((v) => ({ file: voiceFile(v.name), rate: RATE, at: v.at, gain: VOICE_GAIN * (v.gain ?? 1), speed: 1, dur: null, loop: null, fade: 0, bus: 'voice' }));
  for (const c of s.cues) { const n = next(c.snd); if (n.file) out.push({ file: n.file, rate: infoOf(c.snd).rate, at: c.at, gain: n.gain * (c.gain ?? 1), speed: c.rate ?? 1, dur: c.dur ?? null, loop: null, fade: c.dur ? 0.25 : 0, bus: 'world' }); }
  for (const b of s.beds) { if (!MANIFEST.sfx[b.snd]) continue; const n = next(b.snd); if (n.file) out.push({ file: n.file, rate: infoOf(b.snd).rate, at: b.at, gain: n.gain * b.gain, speed: 1, dur: b.to - b.at, loop: (infoOf(b.snd).loop?.[0] as [number, number] | undefined) ?? null, fade: b.fade ?? 0.8, bus: 'world' }); }
  return out.sort((a, b) => a.at - b.at);
}
interface Voice { src: AudioBufferSourceNode; out: GainNode; more: AudioNode[] }

export class FilmSound implements FilmTone {
  private s: Script | null = null; private pieces: Piece[] = []; private cache: SoundCache | null = null; private desk: ToneDesk | null = null;
  /** Kontextzeit des Filmanfangs; NaN = läuft nicht */ private zero = NaN; private live = new Set<Voice>(); /** zählt Ansätze: Späteres verfällt */ private nr = 0; private loaded = 0; /** eine Aufnahme ließ sich nicht laden */ private lost = false; private piece = ''; private laid = 0;
  constructor(private open: () => ToneDesk | null) {}
  /** Der Film führt gerade Musik und Betten */ get on() { return !!this.s && !Number.isNaN(this.zero); } /** angehalten: Die Musik läuft weiter, sonst schweigt alles */ private held = false;
  /** Filmzeit, wie sie der Kontext zählt; ohne laufenden Kontext null */
  private get at() { return this.on && !this.held && this.desk!.ctx.state === 'running' ? this.desk!.ctx.currentTime - this.zero : null; }
  /** Es spricht jemand: Musik und Geräusche weichen */ get speaking() { const t = this.at; return t !== null && this.s!.voice.some((v) => t > v.at - 0.15 && t < v.at + v.dur + 0.1); }
  prepare(id: FilmId) {
    if (!SCRIPTS[id]) return; // lädt noch; die Steuerung ruft wieder
    if (this.s?.id !== id) { this.stop(0); this.s = SCRIPTS[id]; this.pieces = plan(this.s); this.loaded = 0; } const d = (this.desk = this.open()); if (!d || this.loaded || !this.s) return; this.cache ??= new SoundCache(d.base, d.ctx, Infinity, BYTES);
    const nr = ++this.nr, files = new Map(this.pieces.map((p) => [p.file, p.rate])), want = this.pieces; let left = files.size; this.loaded = 0.001; this.lost = false; const keep = this.cache;
    for (const [f, rate] of files) void keep.load(f, rate, true).then((b) => { if (!b && want === this.pieces && want.some((p) => p.file === f && p.bus === 'voice')) this.lost = true; if (nr === this.nr && want === this.pieces) this.loaded = --left ? 1 - left / files.size : 1; });
  }
  /** Alles liegt bereit, oder es gibt nichts, worauf man warten könnte */ get ready() { if (!this.desk) this.desk = this.open(); return !this.desk || this.desk.ctx.state !== 'running' || this.loaded >= 1; }
  get audible() { return this.at !== null && this.loaded >= 1 && !this.lost; }
  start(t = 0) { if (!this.s) return; this.desk ??= this.open(); if (!this.desk) return; if (!this.loaded) this.prepare(this.s.id); this.seek(t); }
  time() { const t = this.at; if (t === null) return null; const c = this.desk!.ctx as AudioContext & { outputLatency?: number }; return t - Math.min(0.25, c.outputLatency || c.baseLatency || 0); }
  /** Neu ansetzen: Laufendes endet kurz ausgeblendet, das Übrige wird von `t` an geplant. */
  seek(t: number) {
    if (!this.s || !this.desk) return; const { ctx } = this.desk; this.held = false; this.hush(0.08); this.zero = ctx.currentTime + LEAD - t; const nr = ++this.nr;
    for (const p of this.pieces) { const b = this.cache?.get(p.file); if (b) this.place(p, b); else void this.cache?.load(p.file, p.rate, true).then((x) => { if (x && nr === this.nr && this.on) this.place(p, x); }); }
  }
  hold(t: number | null) { if (t !== null) return this.seek(t); if (!this.on) return; this.held = true; this.nr++; this.hush(0.15); }
  private place(p: Piece, b: AudioBuffer) {
    const { ctx, voice, hall, input } = this.desk!, now = ctx.currentTime, lead = onset(b), len = p.dur ?? (b.duration - lead) / p.speed; let when = this.zero + p.at, skip = 0; if (when < now) { skip = now - when; when = now; } if (skip > len - 0.05 || (skip > 0.3 && !p.loop && p.bus !== 'voice' && len < 3)) return;
    const src = ctx.createBufferSource(), out = ctx.createGain(), g = out.gain, end = when + len - skip, v: Voice = { src, out, more: [] }; src.buffer = b; src.playbackRate.value = p.speed; src.connect(out); out.connect(p.bus === 'voice' ? voice : input.call(null, p.bus));
    if (p.loop) { src.loop = true; src.loopStart = p.loop[0]; src.loopEnd = p.loop[1]; }
    if (p.bus === 'voice') { const wet = ctx.createGain(); wet.gain.value = dbToGain(ROOM); out.connect(wet).connect(hall); v.more.push(wet); }
    if (p.fade && p.loop) { g.setValueAtTime(0.0001, when); g.linearRampToValueAtTime(p.gain, when + p.fade); } else g.setValueAtTime(p.gain, when); if (p.fade) { const from = Math.max(when + (p.loop ? p.fade : 0) + 0.01, end - p.fade); if (end > from) { g.setValueAtTime(p.gain, from); g.linearRampToValueAtTime(0.0001, end); } }
    src.start(when, (p.loop ? p.loop[0] : lead) + skip * p.speed); if (p.dur !== null) src.stop(end + 0.02); this.live.add(v); src.onended = () => this.drop(v);
  }
  private drop(v: Voice) { if (!this.live.delete(v)) return; v.src.disconnect(); v.out.disconnect(); for (const n of v.more) n.disconnect(); }
  private hush(fade: number) { const now = this.desk?.ctx.currentTime ?? 0; for (const v of this.live) { const g = v.out.gain; try { g.cancelScheduledValues(now); g.setTargetAtTime(0, now, Math.max(0.005, fade / 4)); v.src.stop(now + fade); } catch { this.drop(v); } } }
  /** Je Bild: Musik und Weltgrund führen */
  background(dt: number) {
    const { music, ambience } = this.desk!.decks, t = this.at, s = this.s!; if (t === null) return; let row = s.score.filter((x) => t >= x.at && t < x.to).pop(); const soon = s.score.find((x) => x.sharp && t < x.at && t > x.at - LAY && (!row || row.to >= x.at - LAY)); let cue: { section: number; start: number; jump: number; dip: boolean } | undefined;
    if (soon) row = soon; if (row?.sharp) { const key = `${row.at}`; if (this.piece !== key) { this.piece = key; this.laid = this.zero + row.at; } cue = { section: 0, start: Math.max(this.laid, this.desk!.ctx.currentTime + 0.05), jump: 0, dip: false }; } else this.piece = '';
    const last = s.score.filter((x) => x.to <= t).pop(), out = row ? (soon ? LAY : row.fade) : last?.out ?? 1.5;
    music?.want(row ? MANIFEST.music[row.track] : undefined, true, row ? dbToGain(trimOf(row.track)) * row.gain : 1, dt, cue, 3 / Math.max(0.05, out)); music?.voice({ level: 0, bed: 0, at: 0 });
    const bed = s.beds.find((b) => t >= b.at && t < b.to && MANIFEST.ambience[b.snd.slice(4)] && b.snd.startsWith('bed_')); ambience?.want(bed ? MANIFEST.ambience[bed.snd.slice(4)] : undefined, true, bed ? dbToGain(LEVEL - (infoOf(bed.snd).lufs[0] ?? LEVEL)) * bed.gain : 1, dt, undefined, 2.4);
  }
  /** Ende: ausblenden und alles freigeben */
  stop(fade = 0.4) { this.nr++; this.held = false; this.hush(fade); this.zero = NaN; this.s = null; this.pieces = []; this.loaded = 0; this.cache = null; this.piece = ''; }
}

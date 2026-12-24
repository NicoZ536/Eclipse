import type { SettingsSave } from '../contracts/meta';
import type { BusName } from './desk';
import { DUCK_BUSES, Ducking, OPEN_HZ, type DuckBus } from './ducking';
import type { RoomClass } from './rooms';
import { dbToGain } from './space';

/**
 * Mischpult nach docs/SOUNDDESIGN.md, 5.1:
 *   own, danger ─ Hochpass ─ Verdichter 1 ───────────────────────────────┐
 *   boss, foe(breit) ─ Hochpass ─┐                                       │
 *   world, ally(breit), Hall(breit) ─ Hochpass ─ Tiefpass ─ Verdichter 2 ┤ Hauptregler ─ Begrenzer ─ Kappung ─ Ausgang
 *   music ───────────────────────────────────────┘                       │
 *   voice, ui, score ────────────────────────────────────────────────────┘
 */
interface Squeeze { threshold: number; ratio: number; knee: number; attack: number; release: number; /** Eigenverstärkung des Browserknotens in dB, an Sinustönen gemessen (e2e/audio.mjs); wird zurückgenommen */ makeup: number }
export const CLOSE: Squeeze = { threshold: -16, ratio: 3, knee: 8, attack: 0.015, release: 0.12, makeup: 4.92 };
export const REST: Squeeze = { threshold: -18, ratio: 2.5, knee: 6, attack: 0.008, release: 0.16, makeup: 5.49 };
export const LIMIT: Squeeze = { threshold: -4, ratio: 20, knee: 0, attack: 0.001, release: 0.07, makeup: 2.28 };
/** Kappung: bis KNEE unverändert, darüber weich gegen CEILING. Die Decke liegt unter −1 dBFS, weil Spitzen zwischen zwei Abtastwerten höher steigen. */
export const KNEE = 0.6, CEILING = 0.84;
/** Der Seitenanteil von Gegner und Partner tritt vor, Eigenes bleibt schmal in der Mitte. */ const WIDE = 4, HALL_WIDE = 2;
/** Bosse sind auch ohne Vorsprung groß genug */ const BOSS = -2;
/** Hallweg: Grundpegel und Zuschlag für große Zubringer in Räumen, die selbst wenig nachhallen */ const WET = -16, WET_MAX = dbToGain(-3);
const WET_LIFT: Partial<Record<RoomClass, number>> = { platz: 13, hof: 5, wald: 4, wasserhalle: 3, wasserflaeche: 4, schlucht: 2, halle: 1, arena_woods: 3, arena_valtheris: 2, arena_sanctum: 2, arena_ashlands: 4 };
/** Standardstellung der Regler: Hier stimmen die Pegel aus den Listen. */ export const DEFAULTS = { master: 0.8, music: 0.7, sfx: 0.8, voice: 0.9, ambience: 0.7 };
/** Finsternis: Der Weltgrund wird dumpf, der Hall wächst um ein Viertel. */ const DUSK_HZ: [clear: number, dark: number] = [18000, 3500], DUSK_HALL = 0.25;
/** Unter Sprache, dB bei 2 kHz */ const NOTCH = { own: -8, rest: -8 }; /** Um so viel dB wird die Stimme im Kampf lauter: gegen Bosse mehr, dort ist die Mischung sonst leiser */ export const SHOUT = { fight: 2, boss: 3.5 };
/** Vorrang der Warnzeichen: So lange (s) macht alles andere nur dort Platz, wo sie liegen (rund 0,5–2,5 kHz). Alles übrige Spektrum bleibt, darum pumpt es nicht. dB in Eigenem und im Übrigen */
export const ALERT = { hz: 1200, q: 0.6, own: -4, rest: -9, hold: 0.35, in: 0.006, out: 0.07 };
/** Dem Handylautsprecher fehlt der tiefe Anteil der Warnzeichen, dafür sind sie dort lauter */ const WARN_SMALL = 2;
/** Eigenes und Gefahr treten hinter ihrer Verdichtung etwas zurück, damit die Musik im Kampf Platz hat und die Summe unter −16 LUFS bleibt */ export const CLOSE_TRIM = -0.8;
const slider = (v: number, standard: number) => (v / standard) ** 2;

export function clipCurve(n = 4097): Float32Array<ArrayBuffer> {
  const c = new Float32Array(n), room = CEILING - KNEE;
  for (let i = 0; i < n; i++) { const x = ((i / (n - 1)) * 2 - 1) * CLIP_RANGE, a = Math.abs(x); c[i] = a <= KNEE ? x : Math.sign(x) * (KNEE + room * Math.tanh((a - KNEE) / room)); } return c;
}
/** Die Kurve gilt für −1..1; davor wird entsprechend abgeschwächt, damit auch +12 dBFS noch weich gekappt werden. */ const CLIP_RANGE = 4;

/** Im Gedränge weicht die Musik so vielen Klängen, dass sie um CROWD.db zurückfiele: Von so vielen bis so vielen Klängen je Sekunde kommt sie um so viel nach; Folgen in s */ export const CROWD = { db: 1.5, from: 6, to: 14, up: 1.5, down: 4 };

export class Mixer {
  /** Stellung des Reglers; Gedränge 0..1, zuletzt gesetzt */ private tune = 1; private press = 0; private pressed = 0;
  /** Zubringer für den Hall und Rückweg aus ihm */ readonly hall: GainNode; readonly hallReturn: GainNode; readonly music: GainNode; readonly voice: GainNode;
  readonly duck: Ducking; private inputs: Record<BusName, GainNode>; private sliders: Record<'close' | 'rest' | 'music' | 'voice' | 'ui' | 'master' | 'air', GainNode>; private low: BiquadFilterNode[] = []; private hallTrim: GainNode; private lift = 0;
  constructor(private ctx: BaseAudioContext, out: AudioNode) {
    const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; }, low = () => { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 10; f.Q.value = -3; this.low.push(f); return f; };
    const ducks = Object.fromEntries(DUCK_BUSES.map((b) => [b, g()])) as Record<DuckBus, GainNode>, slide = (this.sliders = { close: g(), rest: g(), music: g(), voice: g(), ui: g(), master: g(), air: g() });
    const dark = ctx.createBiquadFilter(); dark.type = 'lowpass'; dark.frequency.value = OPEN_HZ; dark.Q.value = -3;
    this.duck = new Ducking(Object.fromEntries(DUCK_BUSES.map((b) => [b, ducks[b].gain])), dark.frequency, () => ctx.currentTime);
    // Eigenes und Gefahr
    const notch = (hz = 2000, q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = 'peaking'; f.frequency.value = hz; f.Q.value = q; f.gain.value = 0; return f; }; this.notches = [notch(), notch()]; this.gaps = [notch(ALERT.hz, ALERT.q), notch(ALERT.hz, ALERT.q)];
    const close = low(); ducks.own.connect(this.notches[0]).connect(this.gaps[0]).connect(close); ducks.danger.connect((this.warn = g())).connect(close); (this.close = this.squeeze(close.connect(slide.close), CLOSE).connect(g(dbToGain(CLOSE_TRIM)))).connect(slide.master);
    // Übriges
    const front = low(), behind = low(), rest = g(); slide.rest.connect(rest); front.connect(slide.rest); dark.connect(rest);
    ducks.boss.gain.value = 1; const boss = g(dbToGain(BOSS)); boss.connect(ducks.boss).connect(front); this.widen(ducks.foe, WIDE).connect(front);
    this.bedFilter = ctx.createBiquadFilter(); this.bedFilter.type = 'lowpass'; this.bedFilter.frequency.value = DUSK_HZ[0]; this.bedFilter.Q.value = -3; this.bed = this.bedFilter; this.bedFilter.connect(slide.air); slide.air.connect(ducks.world);
    // Der Regler „Klänge“ sitzt vor der Welt, damit er die Umgebung nicht mitnimmt.
    const world = (this.world = g()), dim = (this.dim = g()); world.connect(ducks.world).connect(behind); this.widen(ducks.ally, WIDE).connect(dim).connect(behind); behind.connect(dark);
    this.hall = g(); this.hallReturn = g(); this.hallTrim = g(); const cut = ctx.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 200; cut.Q.value = -3;
    this.widen(this.hallReturn.connect(cut).connect(this.hallTrim).connect(ducks.hall), HALL_WIDE).connect(dim);
    this.music = g(); this.music.connect(ducks.music).connect(slide.music).connect(dark); this.rest = this.squeeze(rest.connect(this.notches[1]), REST); this.rest.connect(this.gaps[1]).connect(slide.master);
    // Stimme, Oberfläche, Akzente: weder verdichtet noch abgesenkt
    this.voice = g(); this.said = g(); this.voice.connect(this.said).connect(slide.voice).connect(slide.master); const ui = g(), score = g(); ui.connect(slide.ui).connect(slide.master); this.score = g(); score.connect(this.score).connect(slide.master);
    const shaper = ctx.createWaveShaper(); shaper.curve = clipCurve(); this.squeeze(slide.master, LIMIT).connect(g(1 / CLIP_RANGE)).connect(shaper).connect(out);
    this.inputs = { own: ducks.own, danger: ducks.danger, boss, foe: ducks.foe, ally: ducks.ally, world, air: slide.air, ui, score };
  }
  /** Eingang des gestreamten Weltgrunds */ readonly bed: AudioNode; private bedFilter: BiquadFilterNode; private hallBase = 1; private dark = -1; /** Sprachmitte in Eigenem und in allem Übrigen */ private notches: [own: BiquadFilterNode, rest: BiquadFilterNode]; private cleared = false;
  /** Lücke für Warnzeichen in Eigenem und in allem Übrigen, dort hinter der Verdichtung: Sonst höbe die den Rest wieder an */ private gaps: [own: BiquadFilterNode, rest: BiquadFilterNode]; private alerted = 0;
  /** Gefahr hinter ihrer Absenkung */ private warn: GainNode; /** Eigenes und Gefahr, Übriges hinter ihrer Verdichtung */ private close: AudioNode; private rest: AudioNode; /** Partner und Hall; Welt */ private dim: GainNode; private world: GainNode; private score: GainNode; /** Stimme im Kampf lauter */ private said: GainNode;
  input(b: BusName): AudioNode { return this.inputs[b]; }
  private squeeze(from: AudioNode, s: Squeeze): AudioNode {
    const c = this.ctx.createDynamicsCompressor(), back = this.ctx.createGain(); for (const k of ['threshold', 'ratio', 'knee', 'attack', 'release'] as const) c[k].value = s[k];
    back.gain.value = dbToGain(-s.makeup); from.connect(c).connect(back); return back;
  }
  /** Hebt den Unterschied zwischen links und rechts; was in der Mitte steht, bleibt gleich laut. */
  private widen(from: AudioNode, db: number): AudioNode {
    const { ctx } = this, side = dbToGain(db), stereo = ctx.createGain(), split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2); stereo.channelCount = 2; stereo.channelCountMode = 'explicit'; from.connect(stereo).connect(split);
    for (const c of [0, 1]) for (const o of [0, 1]) { const n = ctx.createGain(); n.gain.value = c === o ? (1 + side) / 2 : (1 - side) / 2; split.connect(n, c); n.connect(merge, 0, o); } return merge;
  }
  apply(s: Pick<SettingsSave, 'volume' | 'muted'>) {
    const t = this.ctx.currentTime, v = s.volume, set = (g: GainNode, x: number) => g.gain.setTargetAtTime(x, t, 0.05), fx = slider(v.sfx, DEFAULTS.sfx), music = slider(v.music, DEFAULTS.music), { sliders: n } = this;
    set(n.master, s.muted ? 0 : slider(v.master, DEFAULTS.master)); set(n.close, fx); set(n.rest, fx); set(this.dim, fx); set(this.world, fx); set(n.air, slider(v.ambience ?? DEFAULTS.ambience, DEFAULTS.ambience)); set(n.ui, fx); this.tune = music; set(n.music, music * dbToGain(CROWD.db * this.pressed)); set(this.score, music); set(n.voice, slider(v.voice, DEFAULTS.voice));
  }
  /** Der Handylautsprecher gibt unter 120 Hz nichts wieder, die Tiefen kosten dort nur Aussteuerung. */
  setOutput(speaker: boolean) {
    const t = this.ctx.currentTime, set = (p: AudioParam, x: number) => { if (t > 0) p.setTargetAtTime(x, t, 0.05); else p.value = x; };
    set(this.warn.gain, dbToGain(speaker ? WARN_SMALL : 0)); this.hallBase = dbToGain(speaker ? -3 : 0); for (const f of this.low) set(f.frequency, speaker ? 120 : 10); set(this.hallTrim.gain, this.hallBase * (1 + DUSK_HALL * Math.max(0, this.dark)));
  }
  /** Je Bild: `n` Klänge in der letzten Sekunde. Musik hält mit vielen gleichzeitigen Klängen Schritt; Bosskämpfe sind von sich aus laut genug (n = 0). */
  crowd(n: number, dt: number) {
    const want = Math.max(0, Math.min(1, (n - CROWD.from) / (CROWD.to - CROWD.from))); this.press += (want - this.press) * (1 - Math.exp(-dt / (want > this.press ? CROWD.up : CROWD.down)));
    if (Math.abs(this.press - this.pressed) < 0.04) return; this.pressed = this.press; this.sliders.music.gain.setTargetAtTime(this.tune * dbToGain(CROWD.db * this.pressed), this.ctx.currentTime, 0.2);
  }
  /** 0..1: wie weit die Finsternis den Ort verändert (eclipseShare) */
  dusk(share: number) {
    if (Math.abs(share - this.dark) < 0.01) return; this.dark = share; const t = this.ctx.currentTime, [clear, dark] = DUSK_HZ;
    this.bedFilter.frequency.setTargetAtTime(clear * (dark / clear) ** share, t, 0.5); this.hallTrim.gain.setTargetAtTime(this.hallBase * (1 + DUSK_HALL * share), t, 0.5);
  }
  /** Spricht jemand, macht alles außer Gefahr zwischen 1 und 4 kHz Platz; im Kampf wird die Stimme dazu lauter. */
  clear(on: boolean, shout = 0) {
    /* Mitten im Satz ändert sich nichts. */ if (on === this.cleared) return; this.cleared = on; const t = this.ctx.currentTime, tau = on ? 0.04 : 0.2;
    this.notches[0].gain.setTargetAtTime(on ? NOTCH.own : 0, t, tau); this.notches[1].gain.setTargetAtTime(on ? NOTCH.rest : 0, t, tau); if (on) this.said.gain.setTargetAtTime(dbToGain(shout), t, 0.02);
  }
  /** Zur Zeit `at` setzt ein Warnzeichen ein. Folgt gleich das nächste, bleibt die Lücke offen. */
  alert(at: number) {
    const end = (this.alerted = Math.max(this.alerted, at + ALERT.hold)); for (const [i, db] of [ALERT.own, ALERT.rest].entries()) { const g = this.gaps[i]!.gain; g.cancelScheduledValues(at); g.setTargetAtTime(db, at, ALERT.in); g.setTargetAtTime(0, end, ALERT.out); }
  }
  setRoom(c: RoomClass) { this.lift = WET_LIFT[c] ?? 0; }
  /** Pegel am Hallzubringer: `send` aus der Tabelle, `boost` dB aus der Entfernung */
  wet(send: number, boost = 0) { return Math.min(WET_MAX, send * dbToGain(WET + boost + (send >= 0.9 ? this.lift : 0))); }
}

import './standIns';
import { Bank } from './bank';
import { PRIO, type Cue, type Point } from './desk';
import { MANIFEST } from './manifest';
import { Limits, SEND, infoOf, levelOf, limitsOf } from './mix';
import { OLD, tuned } from './tuning';
import type { Mixer } from './mixer';
import { shadeOf, shaded } from './occlusion';
import { onset, tail as endOf } from './sounds';
import { FAR_RANGE, RANGE, airHz, dbToGain, distanceGain, panOf, wetBoost } from './space';
import { RECIPES, renderRecipe } from './synth';
import { BUSES, FADE, GROUP_OF, SLOTS, SLOTS_SMALL, admit, type Running } from './voices';

export { PRIO, type Cue, type Point, type Prio } from './desk';
/** Mono aus beiden Lautsprechern wäre 3 dB lauter als über den Panoramaregler. */ const CENTER = Math.SQRT1_2;
/** Material liegt weiter außen */ const WIDE = 2.2, WIDE_MAX = 0.8;
/** So weit darf Nachstimmen gehen */ const BEND = [0.6, 1.5] as const;
/** Streuung je Anschlag */ const RATE = 0.04, LEVEL = 1.5;

/**
 * Dichte: Ab so vielen Klängen je Sekunde schweigt fremdes Beiwerk, etwas später auch fremdes Normales. Nahe Angriffe weichen erst ganz
 * zuletzt; Eigenes, Gefahr, Boss, Tod und Schildbruch nie. Schichten eines Ereignisses zählen als ein Anschlag; `sounds` begrenzt zusätzlich die Zahl der Stimmen.
 */
export interface Density { /** Anschläge je s */ events: number; /** Klänge je s */ sounds: number }
export const BUDGET: Record<'full' | 'calm', Density> = { full: { events: 16, sounds: 20 }, calm: { events: 8, sounds: 12 } };
/** So viel früher schweigt Beiwerk */ const EARLIER = 3; /** So viele Klänge mehr dürfen nahe Angriffe und eigene Geister noch, dann halten auch sie sich zurück */ const NEAR_MORE = 6; /** Näher beieinander ist es dasselbe Ereignis, m */ const TOGETHER = 1.5;

/** Leisere Warnzeichen gelten anderen und bekommen keinen Vorrang, dB */ const AIMED = -3.01;
/** So lange wartet ein Auftrag auf seinen Klang, s: Eigenes und Gefahr müssen sitzen, ein Fund darf einen Wimpernschlag später klingen. */
const WAIT: Record<Cue['bus'], number> = { own: 0.12, danger: 0.15, boss: 0.3, foe: 0.25, ally: 0.25, world: 0.5, air: 0, ui: 0.5, score: 0.5 }, WAITING = 12;
interface Late { c: Cue; at: number }
interface Voice extends Running { src: AudioBufferSourceNode; gain: GainNode; nodes: AudioNode[]; until: number; id?: string; /** noch zu spielende Länge der Datei ab `since`, für `retime` */ rest: number; since: number; rate: number; /** Regler des Panoramas */ pan?: AudioParam; /** Urheber, dem der Klang folgt, und seine Hörweite */ follow?: number; range: number; /** Pegel ohne Entfernung */ base: number; /** wird bis zu dieser Zeit ausgeblendet */ fade?: number }
/** Nachführen im Lauf (Zeitkonstante) und Anheben (Dauer) in s */ const TRACK = 0.03, LIFT = 0.05;
/** Spielt kurze Klänge: räumlich zum Helden, mit festen Plätzen je Gruppe und Bündelung. */
export class Player {
  readonly ear: Point = { x: 0, z: 0 }; /** weniger Plätze auf dem Handy */ small = false; /** Tonart des laufenden Stücks */ key = 'd';
  /** Holt einen Klang, der beim Erklingen fehlt. Im Kampf kommt er einzeln an die Reihe; Unwichtiges wartet dessen Ende ab. */ fetch = (name: string, _vital: boolean): void => { void this.bank.load(name); };
  /** Material in m zwischen Ohr und Quelle; Audio.ts verbindet es mit der Karte */ blocked: ((at: Point) => number) | null = null;
  private synth = new Map<string, AudioBuffer>(); private limits = new Limits(); private voices: Voice[] = []; private told = new Set<string>();
  /** Klänge der letzten Sekunde als Ring; `heads` gilt nur für den ersten jedes Ereignisses */ private starts = new Float64Array(64).fill(-9); private heads = new Float64Array(64).fill(-9); private places = new Float64Array(192); private turn = 0; budget = BUDGET.full;
  private crowded(now: number, prio: Cue['prio']) {
    let n = 0, m = 0; for (let i = 0; i < this.starts.length; i++) if (now - this.starts[i]! < 1) { n++; if (now - this.heads[i]! < 1) m++; } if (prio === PRIO.own) return n >= this.budget.sounds + NEAR_MORE; const less = prio === PRIO.back ? EARLIER : 0; return m >= this.budget.events - less || n >= this.budget.sounds - less;
  }
  /** Trägt einen Klang ein. Gleicher Augenblick, gleicher Bus, gleicher Ort: weitere Schicht desselben Anschlags. */
  private count(c: Cue, now: number) {
    const { starts, heads, places, turn: k } = this, bus = BUSES.indexOf(c.bus), x = c.at?.x ?? this.ear.x, z = c.at?.z ?? this.ear.z; let layer = false;
    for (let i = 0; i < starts.length && !layer; i++) layer = now - starts[i]! < 1e-3 && places[i * 3] === bus && Math.abs(places[i * 3 + 1]! - x) + Math.abs(places[i * 3 + 2]! - z) < TOGETHER;
    starts[k] = now; heads[k] = layer ? -9 : now; places[k * 3] = bus; places[k * 3 + 1] = x; places[k * 3 + 2] = z; this.turn = (k + 1) % starts.length;
  }
  private late: Late[] = []; private again = false; /** Aufträge; davon kurz verspätet, durch Ersatz vertreten und stumm, weil die Datei fehlte */ readonly tally = { asked: 0, late: 0, stand: 0, mute: 0 };
  constructor(private ctx: BaseAudioContext, private mixer: Mixer, readonly bank: Bank, private yaw: () => number) {}
  /** Klänge in der letzten Sekunde */ get density(): number { const now = this.ctx.currentTime; let n = 0; for (let i = 0; i < this.starts.length; i++) if (now - this.starts[i]! < 1) n++; return n; }
  /** laufende Stimmen */ get active(): readonly Running[] { return this.voices; }

  /** Fassung aus der Bank; fehlende werden nachgeladen. Bis dahin und ohne Datei der prozedurale Klang, sofern es einen gibt. */
  private take(name: string, take?: number, vital = true): { buffer: AudioBuffer; db: number; name: string; take: number } | null {
    const files = MANIFEST.sfx[name], got = this.bank.pick(name, take); if (got) return { buffer: got.buffer, db: levelOf(name, got.take), name, take: got.take }; if (take !== undefined) return null;
    if (files?.length) this.fetch(name, vital); const r = RECIPES[name];
    if (r) { let b = this.synth.get(name); if (!b) this.synth.set(name, (b = renderRecipe(this.ctx, r))); return { buffer: b, db: levelOf(name, -1), name, take: -1 }; }
    if (!files?.length && !this.told.has(name)) { this.told.add(name); console.warn('Klang fehlt im Verzeichnis:', name); }
    return null;
  }
  /** true, wenn der Klang erklingt */
  play(c: Cue): boolean {
    const { ctx, mixer } = this, now = ctx.currentTime; if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') return false;
    const range = c.far ? FAR_RANGE : RANGE; let dist = 0, near = 1; if (c.at) { dist = Math.hypot(c.at.x - this.ear.x, c.at.z - this.ear.z); near = c.level ? 1 : distanceGain(dist, range); if (near < 0.01) return false; }
    if (c.prio < PRIO.key && (c.bus === 'foe' || c.bus === 'ally') && this.crowded(now, c.prio)) return false;
    const limits = c.limits ?? limitsOf(c.name); if (!this.limits.free(limits, now)) return false;
    const vital = c.prio >= PRIO.own && c.bus !== 'ally' && (c.bus !== 'world' || c.prio === PRIO.key); if (!this.again) this.tally.asked++;
    if (!this.again && c.take === undefined && !this.bank.has(c.name) && this.close(c.name)) { this.fetch(c.name, vital); if (this.hold(c, now)) return false; }
    const got = this.take(c.name, c.take, vital) ?? (c.fallback ? this.take(c.fallback, undefined, vital) : null); if (!got) { if (!this.again && MANIFEST.sfx[c.name]?.length && !this.hold(c, now)) this.tally.mute++; return false; } const { buffer } = got;
    const shade = this.blocked && c.at && !c.level && dist > 5 && shaded(c.bus) ? shadeOf(this.blocked(c.at)) : null, hz = Math.min(c.hz ?? 18000, c.level ? 18000 : airHz(dist), shade?.hz ?? 18000);
    const tonal = !!infoOf(got.name).tone || got.name in OLD, vol = dbToGain(got.db + (c.db ?? 0) + (shade?.db ?? 0) + (Math.random() * 2 - 1) * LEVEL) * near, rate = tonal ? tuned(got.name, got.take, this.key, c.rate) : (c.rate ?? 1) * (1 + (Math.random() * 2 - 1) * RATE);
    // `end`: rückwärts gerechnet, damit der Klang genau dort aufhört; fehlt Zeit, beginnt er mittendrin. Gespiegelt liegt der Ausklang vorn und der Anschlag am Ende.
    const back = !!c.reverse, from = back ? (c.end === undefined ? 0 : Math.max(0, buffer.duration - endOf(buffer))) : onset(buffer), stop = back ? buffer.duration - onset(buffer) : endOf(buffer), span = c.end === undefined ? 0 : (stop - from) / rate, late = c.end === undefined ? 0 : Math.max(0, span - c.end), start = now + (c.end === undefined ? c.when ?? 0 : Math.max(0, c.end - span)), offset = from + late * rate;
    if (late > span * 0.8) return false; // nur noch ein Knacks
    this.sweep(now); const wish = { name: c.name, group: c.slot ?? GROUP_OF[c.bus], prio: c.prio, vol, dist }, room = admit(this.voices, wish, this.small ? SLOTS_SMALL : SLOTS, now);
    if (room === false) return false; if (room !== true) this.cut(room, now);

    if ((got.take < 0 || got.name !== c.name) && MANIFEST.sfx[c.name]?.length) this.tally.stand++; this.limits.take(limits, now); this.count(c, now); // erst jetzt: Was nicht erklingt, sperrt auch nichts
    const src = ctx.createBufferSource(), gain = ctx.createGain(), nodes: AudioNode[] = [gain], out = mixer.input(c.bus), mono = buffer.numberOfChannels < 2;
    src.buffer = c.reverse ? this.backwards(buffer) : buffer; src.playbackRate.value = rate; let tail: AudioNode = gain; src.connect(gain); gain.gain.value = vol; if (late > 0) { gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(vol, now + 0.008); }
    if (hz < 16000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = 0; tail = tail.connect(f); nodes.push(f); }
    const wet = c.send ?? SEND[c.bus]; if (wet > 0) { const s = ctx.createGain(); s.gain.value = mixer.wet(wet, c.level ? 0 : wetBoost(dist)); tail.connect(s).connect(mixer.hall); nodes.push(s); }
    let pan: AudioParam | undefined; if (c.at && mono) { const p = ctx.createStereoPanner(), x = panOf(c.at, this.ear, this.yaw()); p.pan.value = c.wide ? Math.max(-WIDE_MAX, Math.min(WIDE_MAX, x * WIDE)) : x; pan = p.pan; tail.connect(p).connect(out); nodes.push(p); }
    else { const p = ctx.createGain(); p.gain.value = mono ? CENTER : 1; tail.connect(p).connect(out); nodes.push(p); }
    const v: Voice = { ...wish, id: c.id, start, src, gain, nodes, until: start + ((buffer.duration || 0.5) - offset + from) / rate + 0.2, rest: (c.end === undefined ? buffer.duration : stop) - offset, since: start, rate, pan, follow: pan && near > 0 ? c.follow : undefined, range, base: vol / near }; this.voices.push(v); if (v.follow !== undefined) this.moving++;
    if (c.bus === 'danger' && c.prio >= PRIO.key && (c.db ?? 0) >= AIMED && c.name.startsWith('dg_')) mixer.alert?.(start);
    src.onended = () => this.drop(v); src.start(start > now ? start : 0, offset);
    if (c.len !== undefined && c.len < (buffer.duration - offset) / rate) { const end = start + Math.max(c.len, 2 * FADE); gain.gain.setValueAtTime(vol, end - FADE); gain.gain.linearRampToValueAtTime(0, end); src.stop(end + 0.005); v.fade = end; }
    return true;
  }
  /** Liegt schon im Vorrat: Gleich ist er dekodiert, das ist besser als jeder Ersatz. */
  private close(name: string) { return !!MANIFEST.sfx[name]?.some((f) => this.bank.weight(f) > 0); }
  /** Die Datei fehlt noch: Der Auftrag wartet kurz auf sie. */
  private hold(c: Cue, now: number): boolean { if (!WAIT[c.bus] || this.late.length >= WAITING || c.take !== undefined) return false; this.late.push({ c, at: now }); return true; }
  /** Einmal je Bild: spielt, was inzwischen da ist, um die verstrichene Zeit gekürzt; sonst nach der Frist den Ersatz, falls es einen gibt. */
  catchUp() {
    if (!this.late.length) return; const now = this.ctx.currentTime;
    for (let i = this.late.length - 1; i >= 0; i--) {
      const { c, at } = this.late[i]!, d = now - at, here = this.bank.has(c.name); if (!here && d < WAIT[c.bus]) continue; this.late.splice(i, 1); const less = (x: number | undefined) => (x === undefined ? undefined : x - d), len = less(c.len), end = less(c.end);
      if ((len !== undefined && len < 0.1) || (end !== undefined && end < 0.05)) { this.tally.mute++; continue; } this.again = true; const done = this.play({ ...c, when: c.when === undefined ? undefined : Math.max(0, c.when - d), len, end }); this.again = false; if (here) this.tally.late++; else if (!done) this.tally.mute++;
    }
  }
  private drop(v: Voice) { const i = this.voices.indexOf(v); if (i >= 0) { this.voices.splice(i, 1); this.halt(v); } this.unhook(v); }
  /** So viele Stimmen folgen gerade ihrem Urheber */ private moving = 0; private halt(v: Voice) { if (v.follow !== undefined) { v.follow = undefined; this.moving--; } }
  /** Einmal je Bild: Der Sturm wandert mit dem, der stürmt. */
  follow(actors: readonly { id: number; x: number; z: number }[]) {
    if (!this.moving) return; const now = this.ctx.currentTime;
    for (const v of this.voices) { if (v.follow === undefined) continue; let a: Point | undefined; for (const x of actors) if (x.id === v.follow) { a = x; break; } if (!a) continue; v.dist = Math.hypot(a.x - this.ear.x, a.z - this.ear.z); v.vol = v.base * distanceGain(v.dist, v.range); v.pan!.setTargetAtTime(panOf(a, this.ear, this.yaw()), now, TRACK); v.gain.gain.setTargetAtTime(v.vol, now, TRACK); }
  }
  /** Laufendes mit dieser Kennung wird um `db` lauter. */
  lift(id: string, db: number) {
    const now = this.ctx.currentTime, k = dbToGain(db); for (const l of this.late) if (l.c.id === id) l.c = { ...l.c, db: (l.c.db ?? 0) + db };
    for (const v of this.voices) { if (v.id !== id) continue; const g = v.gain.gain, from = Math.max(now, v.start), top = from + LIFT; g.cancelScheduledValues(now); g.setValueAtTime(v.vol, from); v.vol *= k; v.base *= k; if (!v.fade || v.fade - FADE > top) g.linearRampToValueAtTime(v.vol, top);
      if (v.fade) { if (v.fade - FADE > top) g.setValueAtTime(v.vol, v.fade - FADE); g.linearRampToValueAtTime(0, Math.max(v.fade, now + 0.005)); } }
  }
  /** Alles abhängen, auch die Quelle: Was am Bus hängen bleibt, rechnet der Tonfaden bis zur nächsten Speicherbereinigung weiter. */
  private unhook(v: Voice) { v.src.disconnect(); for (const n of v.nodes) n.disconnect(); }
  /** Sicherheitsnetz, falls onended ausbleibt */
  private sweep(now: number) { for (let i = this.voices.length - 1; i >= 0; i--) if (this.voices[i]!.until < now) this.drop(this.voices[i]!); }
  /** Weicht einem wichtigeren Klang; kurz ausgeblendet, damit es nicht knackt. */
  private cut(v: Voice, now: number, fade = FADE) { this.voices.splice(this.voices.indexOf(v), 1); this.halt(v); const g = v.gain.gain; g.cancelScheduledValues(now); if (v.start >= now) g.setValueAtTime(0, now); /* noch nicht erklungen */ else { g.setValueAtTime(v.vol, now); g.linearRampToValueAtTime(0, now + fade); } v.src.stop(now + fade + 0.005); }
  /** Alles mit dieser Kennung endet in `fade` s; Geplantes erklingt gar nicht erst. */
  stop(id: string, fade = FADE) {
    for (let i = this.late.length - 1; i >= 0; i--) if (this.late[i]!.c.id === id) this.late.splice(i, 1);
    const now = this.ctx.currentTime;
    for (let i = this.voices.length - 1; i >= 0; i--) { const v = this.voices[i]!; if (v.id !== id) continue; if (v.start <= now) this.cut(v, now, fade); else { v.src.onended = null; v.src.stop(); this.drop(v); } }
  }
  /** Gespiegelte Fassung, je Klang einmal gerechnet (höchstens rund 0,2 MiB) */ private turned = new WeakMap<AudioBuffer, AudioBuffer>();
  private backwards(b: AudioBuffer): AudioBuffer {
    let r = this.turned.get(b); if (r) return r; r = this.ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) r.getChannelData(c).set(b.getChannelData(c)); for (let c = 0; c < b.numberOfChannels; c++) r.getChannelData(c).reverse(); this.turned.set(b, r); return r;
  }
  /** Laufendes mit dieser Kennung endet nun in `end` s: Die Rate gleicht den Unterschied aus. */
  retime(id: string, end: number) {
    const now = this.ctx.currentTime;
    for (const v of this.voices) {
      if (v.id !== id) continue; if (now > v.since) { v.rest -= (now - v.since) * v.rate; v.since = now; } const left = now + end - v.since; if (v.rest <= 0 || left <= 0.01) continue;
      v.rate = Math.min(v.rate * BEND[1], Math.max(v.rate * BEND[0], v.rest / left)); v.src.playbackRate.setValueAtTime(v.rate, now); v.until = Math.max(v.until, now + end + 0.4);
    }
  }
  /** Alles Laufende verstummt in `s` Sekunden, etwa beim Tod des Bosses. Schon Geplantes bleibt. */
  silence(s: number) { this.late.length = 0; const now = this.ctx.currentTime; for (const v of this.voices) { if (v.start > now) continue; this.halt(v); const g = v.gain.gain; g.cancelScheduledValues(now); g.setValueAtTime(v.vol, now); g.linearRampToValueAtTime(0, now + s); v.src.stop(now + s + 0.005); } }
}

import './standIns';
import type { Bank } from './bank';
import type { LoopCue, Point } from './desk';
import { MANIFEST } from './manifest';
import { SEND, infoOf, levelOf } from './mix';
import type { Mixer } from './mixer';
import { shadeOf, shaded } from './occlusion';
import { airHz, dbToGain, distanceGain, panOf, wetBoost } from './space';

/** Schleifen zählen getrennt von Einzelklängen (docs/SOUNDDESIGN.md, 5.3). Kampf: alles, was keine Welt ist. */
export const LOOPS_MAX = { all: 8, fight: 4, world: 6, worldInFight: 3 }, LOOPS_SMALL = { all: 5, fight: 3, world: 4, worldInFight: 3 };
/** Auswahl alle 0,25 s, laufende haben 2 dB Vorsprung */ const PICK = 0.25, STAY = dbToGain(2), /** Boss und eigene Lage vor fremden Flächen */ FIRST = dbToGain(12), FADE = 0.6; /** Verdeckung je Auswahl höchstens so oft prüfen */ const RAYS = 12; /** Blende, wenn ein Tor auf- oder zugeht: 95 % nach 0,2 s */ const CLEAR = 0.065;

const worldly = (c: LoopCue) => c.bus === 'world' || c.bus === 'air';

interface Loop { id: string; cue: LoopCue; wanted: number; loud: number; /** Material zum Ohr in m */ wall: number; /** ausgewählt */ on: boolean; live: Live | null }
interface Live { src: AudioBufferSourceNode; gain: GainNode; air: BiquadFilterNode; pan: StereoPannerNode | null; wet: GainNode; base: number }
/** Dauerquellen mit begrenzter Zahl: Die lautesten klingen, der Rest wartet stumm. */
export class Loops {
  private all = new Map<string, Loop>(); private frame = 0; private next = 0; private quick = false; /** Namen der ausgewählten Schleifen */ private near = new Set<string>(); small = false; /** Holt eine fehlende Schleife des Kampfes auch dann, wenn sonst nichts lädt */ fetch: (name: string) => void = (n) => { void this.bank.load(n); }; /** Material in m zwischen Ohr und Quelle */ blocked: ((at: Point) => number) | null = null;
  constructor(private ctx: BaseAudioContext, private mixer: Mixer, private bank: Bank, private ear: Point, private yaw: () => number) {}
  /** klingende Schleifen */ get active() { let n = 0; for (const l of this.all.values()) if (l.live) n++; return n; }
  /** Ein Tor hat sich bewegt: Verdeckung im selben Bild neu bestimmen und rasch angleichen. */ refresh() { this.next = 0; this.quick = true; }
  /** In jedem Bild wünschen; `id` hält die Quelle zusammen. */
  want(id: string, cue: LoopCue) { const l = this.all.get(id); if (l && l.cue.name === cue.name) { l.cue = cue; l.wanted = this.frame; return; } if (l?.live) this.stop(l); this.all.set(id, { id, cue, wanted: this.frame, loud: 0, wall: 0, on: false, live: null }); if (!worldly(cue)) this.next = 0; /* Kampf wartet nicht auf die nächste Auswahl */ }
  /** Nach allen Wünschen eines Bildes. `hold`: Im Kampf lädt nichts für die Welt nach. */
  update(fight: boolean, hold: boolean) {
    const now = this.ctx.currentTime, frame = this.frame++;
    for (const l of this.all.values()) if (l.wanted !== frame) { if (l.live) this.stop(l); this.all.delete(l.id); }
    if (now < this.next) return; this.next = now + PICK; const max = this.small ? LOOPS_SMALL : LOOPS_MAX, room = { all: max.all, fight: max.fight, world: fight ? max.worldInFight : max.world };
    const list = [...this.all.values()].filter((l) => l.wanted === frame);
    for (const l of list) l.loud = dbToGain(infoOf(l.cue.name).level + (l.cue.db ?? 0)) * this.nearness(l.cue) * (l.live ? STAY : 1) * (l.cue.bus === 'boss' || l.cue.bus === 'own' ? FIRST : 1);
    list.sort((a, b) => b.loud - a.loud); let rays = RAYS;
    for (const l of list) { l.wall = this.blocked && l.cue.at && shaded(l.cue.bus) && l.loud > 0.003 && rays > 0 ? (rays--, this.blocked(l.cue.at)) : 0; if (l.wall) l.loud *= dbToGain(shadeOf(l.wall).db); }
    const quick = this.quick; this.quick = false; this.near.clear();
    for (const l of list.sort((a, b) => b.loud - a.loud)) { const kind = worldly(l.cue) ? 'world' : 'fight'; l.on = l.loud > 0.003 && room.all > 0 && room[kind] > 0; if (l.on) { room.all--; room[kind]--; this.near.add(l.cue.name); } else if (l.live) this.stop(l); }
    this.bank.hold(this.near); // erst merken, was bleibt, dann laden
    for (const l of list) { if (l.on && !l.live) this.start(l, hold); if (l.live) this.place(l, l.live, now, quick); }
  }
  private dist(c: LoopCue) { return c.at ? Math.hypot(c.at.x - this.ear.x, c.at.z - this.ear.z) : 0; }
  private nearness(c: LoopCue) { return distanceGain(this.dist(c), c.range); }
  private start(l: Loop, hold: boolean) {
    const { ctx, mixer } = this, { cue } = l, got = this.bank.pick(cue.name); if (!got) { if (MANIFEST.sfx[cue.name]) { if (!hold) void this.bank.load(cue.name); else if (!worldly(cue)) this.fetch(cue.name); } return; }
    const [from, to] = infoOf(cue.name).loop?.[got.take] ?? [0, got.buffer.duration], src = ctx.createBufferSource(), gain = ctx.createGain(), air = ctx.createBiquadFilter(), wet = ctx.createGain(); air.type = 'lowpass'; air.Q.value = 0; gain.gain.value = 0;
    src.buffer = got.buffer; src.loop = true; src.loopStart = from; src.loopEnd = to; src.playbackRate.value = cue.rate ?? 1; src.connect(gain).connect(air); air.connect(wet).connect(mixer.hall);
    let pan: StereoPannerNode | null = null; if (cue.at && got.buffer.numberOfChannels < 2) { pan = ctx.createStereoPanner(); air.connect(pan).connect(mixer.input(cue.bus)); } else air.connect(mixer.input(cue.bus));
    l.live = { src, gain, air, pan, wet, base: dbToGain(levelOf(cue.name, got.take)) * (pan || got.buffer.numberOfChannels > 1 ? 1 : Math.SQRT1_2) }; src.start(0, from + Math.random() * (to - from));
  }
  private place(l: Loop, v: Live, now: number, quick: boolean) {
    const { cue } = l, d = this.dist(cue), shade = shadeOf(l.wall), set = (p: AudioParam, x: number, t = PICK / 2) => p.setTargetAtTime(x, now, t); set(v.gain.gain, v.base * dbToGain((cue.db ?? 0) + shade.db) * this.nearness(cue), quick ? CLEAR : Math.min(FADE, cue.fade ?? FADE) / 4); set(v.air.frequency, Math.min(airHz(d), shade.hz), quick ? CLEAR : PICK / 2);
    set(v.wet.gain, this.mixer.wet(cue.send ?? Math.min(0.5, SEND[cue.bus]), wetBoost(d))); if (cue.rate) set(v.src.playbackRate, cue.rate); if (v.pan) set(v.pan.pan, panOf(cue.at!, this.ear, this.yaw()));
  }
  private stop(l: Loop) {
    const v = l.live!, fade = l.cue.fade ?? FADE; l.live = null; const now = this.ctx.currentTime; v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, fade / 4); v.src.stop(now + fade); v.src.onended = () => { v.src.disconnect(); v.gain.disconnect(); v.air.disconnect(); v.wet.disconnect(); v.pan?.disconnect(); };
  }
  clear() { for (const l of this.all.values()) if (l.live) this.stop(l); this.all.clear(); }
}

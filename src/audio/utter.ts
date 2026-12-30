import { voiceOf } from '../data/npcs/book';
import { BOSS_IDS, EXPEDITION_REGIONS, STORY_BOSSES, type RegionId } from '../contracts/ids';
import type { Tone } from '../contracts/sim';
import { Regions } from '../sim/registry';
import type { Point } from './desk';
import { LENT_VOICE } from './standIns';
import { MANIFEST } from './manifest';
import { Larder, SoundCache, onset } from './sounds';
import { airHz, dbToGain, distanceGain, panOf, wetBoost } from './space';

/**
 * Laute statt Sprache (docs/AUDIO.md): Zu jeder Zeile macht die Person genau einen kurzen, wortlosen Laut in der Stimmung der Zeile.
 * Eine Stimme zugleich, der neue Laut löst den alten weich ab. Gespräch vor Boss vor Begleiter.
 */
/** Ist eine Stimmung nicht aufgenommen, kommt die nächstliegende; danach irgendeine. */
export const NEAREST: Record<Tone, Tone[]> = {
  neutral: ['think', 'happy', 'sad', 'threat'], happy: ['laugh', 'triumph', 'neutral'], laugh: ['happy', 'triumph'], sad: ['think', 'hurt', 'neutral'], surprised: ['hurt', 'angry', 'happy'],
  angry: ['threat', 'hurt'], think: ['neutral', 'sad'], hurt: ['angry', 'sad'], threat: ['angry', 'neutral'], triumph: ['laugh', 'happy', 'angry'],
};
/** Alle Dateien sind gleich laut (tools/audio/laute.py). Was die Stimmung wiegt, in dB: Ein Seufzer tritt zurück, ein Ruf vor. */
export const WEIGHT: Record<Tone, number> = { neutral: 0, happy: 0, laugh: 0, sad: -2, surprised: -0.5, angry: 1, think: -1.5, hurt: 0, threat: 0.5, triumph: 1 };
/** Dateien liegen bei −18 LUFS, Ziel sind −19; mono aus beiden Lautsprechern zählt doppelt. */ export const VOICE_GAIN = dbToGain(-1) * Math.SQRT1_2;
/** dB für Bosse, und für alle, solange gekämpft wird */ export const BOSS_UP = 2.5, FIGHT_UP = 2.5;
/** Tonhöhe schwankt so weit nach oben und unten */ const SWAY = 0.035;
/** Mindestabstand zweier Laute in s: Wer schnell weiterklickt, hört nur den letzten. */ export const GAP = 0.35;
/** Dieselbe Dialogzeile macht so lange keinen zweiten Laut (der Händler bietet nach jedem Kauf neu an). */ const FRESH = 12;
/** Nach so vielen s ohne neue Zeile gilt ein Gespräch nicht mehr als laufend */ const TALK = 30;
/** Später geladen passt der Laut nicht mehr zur Zeile. */ const STALE = 1;
/** So lange wartet der jüngste Zuruf auf das Ende des laufenden Lauts; ein Begleiter halb so lange. */ const WAIT = 2;
/** Zurufe trägt es weiter als Schritte, m */ const REACH = 40; /** ein Boss bleibt auch aus der Ferne hörbar */ const BOSS_MIN = 0.6;
/** Zubringer zum Hall in dB: im Gespräch nah, im Feld im Raum des Gebiets; Vorlauf des Raums in s */ const SEND = { talk: -22, call: -14, boss: -11 }, PRE = 0.025;
/** dekodiert, der Rest liegt klein im Vorrat */ const TAKES = 24, BYTES = 1024 * 1024, RATE = 24000; /** Abrufe zugleich */ const LANES = 2;

/** Sprechernamen aus der Zeit vor `DialogSpec.who`. Obelisk, Bücher und Erzähler bleiben stumm. */
const NAMES: Record<string, string> = { Reesa: 'veyra', Brannoc: 'brannoc', Talla: 'talla', Maera: 'maera', Corvin: 'corvin', Ysolde: 'ysolde', Wanderhändler: 'merchant', 'Händler ohne Gesicht': 'merchant', 'Verlorene Seele': 'lost_soul', Aldric: 'c_guardian', Ilvara: 'c_arcanist', Renn: 'c_hunter', Seraphe: 'c_healer', 'Eure eigenen Stimmen': 'eclipse_heart', 'Die Sonnenhüter': 'eclipse_heart' };
/** Wer den Laut macht; null = niemand */
export const personOf = (id: string | undefined, speaker?: string): string | null => { const who = id && voiceOf(id); return who && MANIFEST.voice[who] ? who : who && LENT_VOICE[who] ? LENT_VOICE[who]! : speaker !== undefined && NAMES[speaker] ? NAMES[speaker]! : null; };
/** Fassungen einer Stimmung, notfalls der nächstliegenden */
export function takesOf(person: string, tone: Tone): readonly string[] {
  const own = MANIFEST.voice[person]; if (!own) return []; for (const t of [tone, ...NEAREST[tone]]) if (own[t]?.length) return own[t]!; return Object.values(own)[0] ?? [];
}
/** Wen eine Lage braucht, das Nächstliegende zuerst. In der Basis liegt am Ende jeder bereit, denn dort ist Zeit. */
export function peopleFor(region: RegionId, party: readonly string[], boss: string | null, /** offene Gebiete: Bosse hinter verschlossenen warten */ reach: readonly RegionId[] = EXPEDITION_REGIONS): string[] {
  const open = new Set(reach.flatMap((r) => { const b = Regions.find(r)?.boss as string | undefined; return b ? [b, LENT_VOICE[b] ?? b] : []; })), all = Object.keys(MANIFEST.voice).filter((p) => !(STORY_BOSSES as readonly string[]).includes(p) || open.has(p) || p === boss), road = ['merchant', 'lost_soul'], names = region === 'hub' ? [...all.filter((p) => !p.startsWith('c_') && !(BOSS_IDS as readonly string[]).includes(p)), ...party, ...all] : [...party, ...(boss ? [MANIFEST.voice[boss] ? boss : LENT_VOICE[boss] ?? boss] : []), ...road]; return [...new Set(names)].filter((p) => MANIFEST.voice[p]);
}
interface Wish { person: string; tone: Tone; rank: number; /** Ort und Entfernung im Feld */ at?: Point; dist: number; /** dB im Kampf */ up: number }
interface Playing { src: AudioBufferSourceNode; gain: GainNode; at: number; before: number }
const TALKING = 3, BOSS = 2, MATE = 1;

export class Utter {
  private larder: Larder; private cache: SoundCache; private playing: Playing | null = null; private store: string[] = []; private busy = 0; private planned = '';
  /** Nummer der jüngsten Anfrage; ältere werden nach dem Laden verworfen */ private id = 0; /** Rang des ladenden oder laufenden Lauts */ private rank = 0; /** wann der letzte hörbar begann */ private begun = -9;
  /** offenes Gespräch und wann seine letzte Zeile kam */ private talk: { id: string; at: number } | null = null; private said = { text: '', at: -99 };
  /** wartet auf das Ende des laufenden */ private next: { wish: Wish; until: number } | null = null; /** zuletzt gehörte Fassung je Person und Stimmung */ private last = new Map<string, string>();
  /** `ear`, `yaw`: Hörer und Kamera wie beim Player; `hall`: Raum, in dem der Laut steht */
  constructor(private ctx: AudioContext, private out: AudioNode, base: string, private hall: AudioNode | null = null, private ear: Point = { x: 0, z: 0 }, private yaw: () => number = () => 0) { this.larder = new Larder(base); this.cache = new SoundCache(base, ctx, TAKES, BYTES, this.larder); this.cache.lasting = true; }
  get bytes() { return this.cache.bytes + this.larder.bytes; }
  /** Es ist gerade ein Laut zu hören. */ get active() { return !!this.playing; }
  get dialog() { return this.talk?.id ?? null; }

  /** Dialogzeile: Der alte Laut weicht, auch wenn sie selbst keinen hat. */
  say(person: string | null, tone: Tone, text: string, dialog: string) {
    const now = this.ctx.currentTime, again = text === this.said.text && now - this.said.at < FRESH; this.talk = { id: dialog, at: now }; if (again) return; this.stop(); this.said = { text, at: now };
    if (person) void this.start({ person, tone, rank: TALKING, dist: 0, up: 0 });
  }
  /** Begrüßung ohne Gespräch */ greet(person: string | null, tone: Tone, text: string) { this.say(person, tone, text, 'greet'); this.close('greet'); }
  /** Gespräch zu Ende; sein letzter Laut klingt aus. */
  close(dialog?: string) { if (dialog === undefined || this.talk?.id === dialog) this.talk = null; }
  /** Zuruf im Feld: schweigt im Gespräch. Der jüngste wartet, bis der laufende ausklingt, ein Boss verdrängt Begleiter; `urgent` wartet nicht. */
  call(person: string | null, tone: Tone, at: Point, boss: boolean, urgent = false, fight = false) {
    const now = this.ctx.currentTime, dist = Math.hypot(at.x - this.ear.x, at.z - this.ear.z), rank = boss ? BOSS : MATE; if (!person || (!boss && dist >= REACH) || (this.talk && now - this.talk.at < TALK)) return;
    const wish: Wish = { person, tone, rank, at: { x: at.x, z: at.z }, dist, up: (boss ? BOSS_UP : 0) + (fight ? FIGHT_UP : 0) };
    if (this.rank >= rank && !urgent) { if (!this.next || this.next.wish.rank <= rank) this.next = { wish, until: now + (boss ? WAIT : WAIT / 2) }; return; } this.stop(); void this.start(wish);
  }
  stop() {
    this.id++; this.rank = 0; this.next = null; const p = this.playing; this.playing = null; if (!p) return; const t = this.ctx.currentTime;
    if (p.at > t) this.begun = p.before; /* kam nie zu Gehör */ p.gain.gain.setTargetAtTime(0, t, 0.03); p.src.stop(t + 0.15);
  }
  /** Neue Sitzung */ reset() { this.stop(); this.talk = null; this.said = { text: '', at: -99 }; }

  /** Vorrat: `people` der Reihe nach, je Stimmung zuerst eine Fassung. Zusammen rund 2 MB, darum bleibt alles liegen. */
  want(people: readonly string[]) {
    const key = people.join(); if (key === this.planned) return; this.planned = key; const files: string[] = [];
    for (const p of people) { const tones = Object.values(MANIFEST.voice[p] ?? {}); for (let i = 0; tones.some((t) => t.length > i); i++) for (const t of tones) if (t[i]) files.push(t[i]!); } this.store = [...new Set(files)].filter((f) => !this.larder.has(f));
  }
  /** Lädt weiter, im Kampf nicht */
  pump(hold: boolean) { while (!hold && this.busy < LANES && this.store.length) { this.busy++; void this.larder.stock(this.store.shift()!).finally(() => { this.busy--; this.pump(hold); }); } }

  private pick(w: Wish): string | undefined { const all = takesOf(w.person, w.tone), key = `${w.person}/${w.tone}`, old = this.last.get(key), list = all.length > 1 ? all.filter((f) => f !== old) : all, f = list[Math.floor(Math.random() * list.length)]; if (f) this.last.set(key, f); return f; }
  private async start(w: Wish) {
    const f = this.pick(w); if (!f) return; const { ctx } = this, id = ++this.id, asked = ctx.currentTime; this.rank = w.rank; const b = await this.cache.load(f, RATE); if (id !== this.id) return;
    const now = ctx.currentTime; if (!b || now - asked > STALE) { this.rank = 0; return this.follow(); }
    const src = ctx.createBufferSource(), gain = ctx.createGain(), chain: AudioNode[] = [src, gain], at = Math.max(now, this.begun + GAP), boss = w.rank === BOSS, near = !w.at ? 1 : boss ? Math.max(BOSS_MIN, distanceGain(w.dist, 60)) : distanceGain(w.dist, REACH);
    src.buffer = b; src.playbackRate.value = 1 + (Math.random() * 2 - 1) * SWAY; gain.gain.value = VOICE_GAIN * dbToGain(WEIGHT[w.tone] + w.up) * near; let tail: AudioNode = src.connect(gain) && gain;
    if (w.at) { const hz = airHz(w.dist), pan = ctx.createStereoPanner(); if (hz < 16000) { const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = hz; air.Q.value = 0; tail.connect(air); chain.push((tail = air)); } pan.pan.value = panOf(w.at, this.ear, this.yaw()); tail.connect(pan); pan.connect(this.out); chain.push(pan); /* der Panoramaregler gibt aus der Mitte je Seite −3 dB, wie VOICE_GAIN ohne ihn */ gain.gain.value *= Math.SQRT2; }
    else tail.connect(this.out);
    if (this.hall) { const wet = ctx.createGain(), late = ctx.createDelay(0.1); late.delayTime.value = PRE; wet.gain.value = dbToGain(w.at ? (boss ? SEND.boss : SEND.call) + wetBoost(w.dist) : SEND.talk); tail.connect(wet); wet.connect(late); late.connect(this.hall); chain.push(wet, late); }
    const p: Playing = (this.playing = { src, gain, at, before: this.begun }); this.begun = at;
    src.onended = () => { for (const n of chain) n.disconnect(); /* auch der Weg zum Hall, sonst rechnet der Tonfaden ihn weiter */ if (this.playing === p) { this.playing = null; this.rank = 0; this.follow(); } }; src.start(at, onset(b));
  }
  private follow() { const n = this.next; this.next = null; if (n && this.ctx.currentTime <= n.until) void this.start(n.wish); }
}

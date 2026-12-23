import './standIns';
import { hashString } from '../core/rng';
import { MANIFEST, VOICE_SEND } from './manifest';
import { SoundCache } from './sounds';

export const voiceKey = (text: string) => hashString(text).toString(36);
/** höchstens so viele dekodierte Zeilen und Bytes im Speicher; Sprache kommt mit 24 kHz aus (rund 0,5 MB je 5 s) */ const LINES = 6, BYTES = 3 * 1024 * 1024, RATE = 24000;
/** Aufnahmen liegen bei −18,5 LUFS, Ziel sind −19; mono aus beiden Lautsprechern zählt doppelt. */ export const VOICE_GAIN = 10 ** (-0.5 / 20) * Math.SQRT1_2;
/** Hall unter laufender Sprache tritt um 6 dB zurück; Vorlauf des Raums in s */ const UNDER = -6, PRE = 0.025, SEND = -20;
/** So lange nach dem Ende wiederholt sich dieselbe Dialogzeile nicht (der Händler bietet nach jedem Kauf neu an). */ const FRESH = 12;
/** Ein Zuruf, der erst nach dieser Zeit geladen ist, passt nicht mehr zur Lage. */ const STALE = 4;

/** So lange wartet der jüngste Satz eines Bosses, bis der vorige zu Ende ist; danach gilt er nicht mehr. */ const WAIT = 2;

/** Stimmen: genau eine zugleich. Gespräche gehen vor Zurufen, Bosse vor Begleitern; ein laufender Zuruf wird sonst nicht unterbrochen. */
export class Speech {
  private cache: SoundCache; private playing: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** Nummer der jüngsten Anfrage; ältere werden nach dem Laden verworfen */ private id = 0;
  /** ID des Dialogs, dessen Stimme lädt oder läuft */ private talk: string | null = null;
  /** Rang des ladenden oder laufenden Zurufs, 0 = keiner */ private rank = 0;
  /** Satz, der auf das Ende des laufenden wartet */ private next: { text: string; vol: number; until: number } | null = null;
  /** zuletzt gesprochene Dialogzeile und wann sie verklang */ private said = { text: '', at: 0 };
  /** `hall`: Zubringer für den Raum, in dem gesprochen wird */
  constructor(private ctx: AudioContext, private out: AudioNode, base: string, private hall: AudioNode | null = null) { this.cache = new SoundCache(base, ctx, LINES, BYTES); }
  get bytes() { return this.cache.bytes; }
  /** Es ist gerade eine Stimme zu hören. */ get active() { return !!this.playing; }
  get dialog() { return this.talk; }

  /** Dialogzeile: beendet jede Stimme, auch wenn sie selbst nicht vertont ist. */
  say(text: string, dialog: string) {
    if (text === this.said.text) { if (this.talk !== null) { this.talk = dialog; return; } if (this.ctx.currentTime - this.said.at < FRESH) return this.stop(); } // dieselbe Zeile läuft weiter oder war eben zu hören
    this.stop(); this.said = { text, at: this.ctx.currentTime }; void this.start(text, 1, dialog, 0);
  }
  /** Neue Sitzung: nichts gilt mehr als eben gesagt. */
  reset() { this.stop(); this.said = { text: '', at: 0 }; }
  /** Zuruf, nur wenn kein Gespräch läuft. Ein Boss redet aus, sein jüngster Satz wartet so lange; `urgent` (Takthinweis) wartet nicht. */
  call(text: string, vol: number, boss: boolean, urgent = false) {
    if (this.talk !== null || !MANIFEST.voice[voiceKey(text)]) return; const rank = boss ? 2 : 1; if (this.rank && this.rank >= rank && !boss) return;
    if (this.rank === 2 && !urgent) { this.next = { text, vol, until: this.ctx.currentTime + WAIT }; return; } this.stop(); void this.start(text, vol, null, rank);
  }
  stop() {
    if (this.talk !== null) this.said.at = this.ctx.currentTime; this.id++; this.talk = null; this.rank = 0; this.next = null; const p = this.playing; this.playing = null; if (!p) return;
    const t = this.ctx.currentTime; p.gain.gain.setTargetAtTime(0, t, 0.018); p.src.stop(t + 0.09); // kurz ausblenden statt abhacken
  }
  private async start(text: string, vol: number, dialog: string | null, rank: number) {
    const f = MANIFEST.voice[voiceKey(text)]; if (!f) return; const id = ++this.id, asked = this.ctx.currentTime; this.talk = dialog; this.rank = rank;
    const b = await this.cache.load(f, RATE); if (id !== this.id) return;
    if (!b || (rank && this.ctx.currentTime - asked > STALE)) { this.talk = null; this.rank = 0; return this.follow(); }
    const src = this.ctx.createBufferSource(), gain = this.ctx.createGain(), p = { src, gain }, chain: AudioNode[] = [src, gain]; gain.gain.value = vol * VOICE_GAIN; src.buffer = b; src.connect(gain); gain.connect(this.out);
    if (this.hall) { const wet = this.ctx.createGain(), late = this.ctx.createDelay(0.1); late.delayTime.value = PRE; wet.gain.value = 10 ** (((VOICE_SEND[voiceKey(text)] ?? SEND) + UNDER) / 20); gain.connect(wet).connect(late).connect(this.hall); chain.push(wet, late); } this.playing = p;
    src.onended = () => { for (const n of chain) n.disconnect(); /* auch der Weg zum Hall, sonst rechnet der Tonfaden ihn weiter */ if (this.playing === p) { if (this.talk !== null) this.said.at = this.ctx.currentTime; this.playing = null; this.talk = null; this.rank = 0; this.follow(); } }; src.start();
  }
  private follow() { const n = this.next; this.next = null; if (n && this.ctx.currentTime <= n.until) void this.start(n.text, n.vol, null, 2); }
}

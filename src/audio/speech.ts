import { hashString } from '../core/rng';
import { MANIFEST } from './manifest';
import { SoundCache } from './sounds';

export const voiceKey = (text: string) => hashString(text).toString(36);
/** höchstens so viele dekodierte Zeilen und Bytes im Speicher (rund 1 MB je 5 s) */ const LINES = 6, BYTES = 12 * 1024 * 1024;
/** So lange nach dem Ende wiederholt sich dieselbe Dialogzeile nicht (der Händler bietet nach jedem Kauf neu an). */ const FRESH = 12;
/** Ein Zuruf, der erst nach dieser Zeit geladen ist, passt nicht mehr zur Lage. */ const STALE = 4;

/** Stimmen: genau eine zugleich. Gespräche gehen vor Zurufen, Bosse vor Begleitern; ein laufender Zuruf wird sonst nicht unterbrochen. */
export class Speech {
  private cache: SoundCache; private playing: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** Nummer der jüngsten Anfrage; ältere werden nach dem Laden verworfen */ private id = 0;
  /** ID des Dialogs, dessen Stimme lädt oder läuft */ private talk: string | null = null;
  /** Rang des ladenden oder laufenden Zurufs, 0 = keiner */ private rank = 0;
  /** zuletzt gesprochene Dialogzeile und wann sie verklang */ private said = { text: '', at: 0 };
  constructor(private ctx: AudioContext, private out: AudioNode, base: string) { this.cache = new SoundCache(base, ctx, LINES, BYTES); }
  /** Es ist gerade eine Stimme zu hören. */ get active() { return !!this.playing; }
  get dialog() { return this.talk; }

  /** Dialogzeile: beendet jede Stimme, auch wenn sie selbst nicht vertont ist. */
  say(text: string, dialog: string) {
    if (text === this.said.text) { if (this.talk !== null) { this.talk = dialog; return; } if (this.ctx.currentTime - this.said.at < FRESH) return this.stop(); } // dieselbe Zeile läuft weiter oder war eben zu hören
    this.stop(); this.said = { text, at: this.ctx.currentTime }; void this.start(text, 1, dialog, 0);
  }
  /** Neue Sitzung: nichts gilt mehr als eben gesagt. */
  reset() { this.stop(); this.said = { text: '', at: 0 }; }
  /** Zuruf, nur wenn kein Gespräch läuft. */
  call(text: string, vol: number, boss: boolean) {
    if (this.talk !== null || !MANIFEST.voice[voiceKey(text)]) return; const rank = boss ? 2 : 1; if (this.rank && this.rank >= rank && !boss) return;
    this.stop(); void this.start(text, vol, null, rank);
  }
  stop() {
    if (this.talk !== null) this.said.at = this.ctx.currentTime; this.id++; this.talk = null; this.rank = 0; const p = this.playing; this.playing = null; if (!p) return;
    const t = this.ctx.currentTime; p.gain.gain.setTargetAtTime(0, t, 0.018); p.src.stop(t + 0.09); // kurz ausblenden statt abhacken
  }
  private async start(text: string, vol: number, dialog: string | null, rank: number) {
    const f = MANIFEST.voice[voiceKey(text)]; if (!f) return; const id = ++this.id, asked = this.ctx.currentTime; this.talk = dialog; this.rank = rank;
    const b = await this.cache.load(f); if (id !== this.id) return;
    if (!b || (rank && this.ctx.currentTime - asked > STALE)) { this.talk = null; this.rank = 0; return; }
    const src = this.ctx.createBufferSource(), gain = this.ctx.createGain(), p = { src, gain }; gain.gain.value = vol; src.buffer = b; src.connect(gain); gain.connect(this.out); this.playing = p;
    src.onended = () => { gain.disconnect(); if (this.playing === p) { if (this.talk !== null) this.said.at = this.ctx.currentTime; this.playing = null; this.talk = null; this.rank = 0; } }; src.start();
  }
}

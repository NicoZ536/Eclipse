import type { AnimClip, ClassId } from '../contracts/ids';
import type { FigureLook, MapSpec, PlayerInput, RunPlayerLoot, RunState, SimEvent } from '../contracts/sim';
import type { MorningBrief } from './morning';
import type { SlowPatch } from './replicate';

/** Schnappschuss alle N Simulationsschritte (3 = 20 Hz); bei Überlast seltener */ export const SNAP_EVERY = 3;

/** Kurzdaten eines beendeten Laufs: alles, was `applyRunResult` außer der Beute braucht. */
export type RunBrief = Pick<RunState, 'regionId' | 'difficulty' | 'seed' | 'time' | 'cleared' | 'secrets' | 'bossDown' | 'fires' | 'frozen' | 'doors' | 'doorsClean' | 'tricked' | 'quest' | 'tracks' | 'hunted' | 'cranks' | 'scorched' | 'climb' | 'sea' | keyof MorningBrief | 'bells' | 'heard' | 'through'>;

/** Weltnachrichten des Spielservers. Raum und Anmeldung stehen in contracts/net. */
export type HostMsg =
  | { t: 'start'; session: number; spec: MapSpec; playerId: number; /** nur beim Aufbruch: alle, die mitgehen, in fester Reihenfolge. Fehlt nach einer Unterbrechung und beim Dazukommen. */ crew?: { classId: ClassId; look: FigureLook }[] }
  /** `all`: Änderungen für alle, einmal kodiert · `patch`: was nur diesen Spieler angeht */
  | { t: 'tick'; session: number; tick: number; all?: SlowPatch | null; patch: SlowPatch | null; ev: SimEvent[]; /** letzte vom Server verarbeitete Eingabe */ ack?: number }
  /** Abschluss des Laufs. `tick`: Reihenfolge gegenüber 'tick'-Nachrichten; `story`: alle Geschichts-Flags des Spielers aus dieser Welt */
  | { t: 'end'; session: number; phase: 'victory' | 'failed'; run: RunBrief; loot: RunPlayerLoot; tick?: number; story?: string[] }
  | { t: 'pong'; at: number };

// Vollständigkeit wird vom Compiler erzwungen, sobald neue Clips hinzukommen.
const CLIP_INDEX: Record<AnimClip, number> = {
  idle: 0, walk: 1, run: 2, sprint: 3, dodge: 4, attack1: 5, attack2: 6, attack3: 7, heavy: 8, thrust: 9, sweep: 10, slam: 11, spin: 12, leap: 13, dash: 14, cast: 15, castUp: 16, castGround: 17,
  channel: 18, summon: 19, throw: 20, bow: 21, shout: 22, roar: 23, guard: 24, parry: 25, hit: 26, stagger: 27, stun: 28, downed: 29, death: 30, revive: 31, interact: 32, spawn: 33, victory: 34,
};
const CLIPS = Object.entries(CLIP_INDEX).sort((a, b) => a[1] - b[1]).map((e) => e[0] as AnimClip);
export const clipIndex = (c: AnimClip) => CLIP_INDEX[c];
export const clipName = (i: number): AnimClip => CLIPS[i] ?? 'idle';

/** Sequentieller Schreiber/Leser mit quantisierten Feldern. */
export class Writer {
  private v: DataView; private o = 0; constructor(private buf = new Uint8Array(32768)) { this.v = new DataView(buf.buffer); }
  private need(n: number) { if (this.o + n > this.buf.length) { const b = new Uint8Array(this.buf.length * 2); b.set(this.buf); this.buf = b; this.v = new DataView(b.buffer); } }
  reset() { this.o = 0; return this; }
  u8(x: number) { this.need(1); this.v.setUint8(this.o++, Math.max(0, Math.min(255, Math.round(x)))); } u16(x: number) { this.need(2); this.v.setUint16(this.o, Math.max(0, Math.min(65535, Math.round(x)))); this.o += 2; } i16(x: number) { this.need(2); this.v.setInt16(this.o, Math.max(-32768, Math.min(32767, Math.round(x)))); this.o += 2; } u32(x: number) { this.need(4); this.v.setUint32(this.o, x >>> 0); this.o += 4; } f32(x: number) { this.need(4); this.v.setFloat32(this.o, x); this.o += 4; }
  /** Position in 1-cm-Schritten bis 655 m */ pos(x: number) { this.u16(x * 100); } angle(a: number) { this.u16((((a / (Math.PI * 2)) % 1) + 1) % 1 * 65535); } frac(x: number) { this.u8(x * 255); }
  done() { return this.buf.subarray(0, this.o); }
}
export class Reader {
  private v: DataView; o = 0; constructor(b: Uint8Array) { this.v = new DataView(b.buffer, b.byteOffset, b.byteLength); }
  get left() { return this.v.byteLength - this.o; }
  u8() { return this.v.getUint8(this.o++); } u16() { const r = this.v.getUint16(this.o); this.o += 2; return r; } i16() { const r = this.v.getInt16(this.o); this.o += 2; return r; } u32() { const r = this.v.getUint32(this.o); this.o += 4; return r; } f32() { const r = this.v.getFloat32(this.o); this.o += 4; return r; }
  pos() { return this.u16() / 100; } angle() { return (this.u16() / 65535) * Math.PI * 2; } frac() { return this.u8() / 255; }
}

/** `seen`: Schritt des neuesten erhaltenen Schnappschusses. Daran erkennt der Server eine stockende Leitung auch hinter einem Webserver, der zwischenspeichert. */
export function encodeInputs(w: Writer, session: number, seen: number, list: PlayerInput[]): Uint8Array {
  w.reset(); w.u8(3); w.u8(session & 255); w.u32(seen); w.u8(list.length);
  for (const i of list) { w.u32(i.seq); w.i16(i.mx * 1000); w.i16(i.mz * 1000); w.f32(i.aimX); w.f32(i.aimZ); w.u16(i.buttons); w.u32(i.targetId); }
  return w.done();
}
/** Die Eingabe, wie sie nach der Leitung aussieht. Das Gerät rechnet damit statt mit der ungerundeten: Schon ein halber Zentimeter Unterschied führt an einer Ecke manchmal auf die andere Seite, und dann springt der Held um Meter. */
export function asSent(i: PlayerInput): PlayerInput { return { ...i, mx: Math.round(i.mx * 1000) / 1000, mz: Math.round(i.mz * 1000) / 1000, aimX: Math.fround(i.aimX), aimZ: Math.fround(i.aimZ), buttons: i.buttons & 0xffff }; }
export function decodeInputs(b: Uint8Array): { session: number; seen: number; list: PlayerInput[] } | null {
  const r = new Reader(b); if (r.left < 7 || r.u8() !== 3) return null; const session = r.u8(), seen = r.u32(), n = r.u8(); if (n > 32 || r.left !== n * 22) return null;
  const list: PlayerInput[] = []; for (let k = 0; k < n; k++) list.push({ seq: r.u32(), mx: r.i16() / 1000, mz: r.i16() / 1000, aimX: r.f32(), aimZ: r.f32(), buttons: r.u16(), targetId: r.u32() }); return { session, seen, list };
}

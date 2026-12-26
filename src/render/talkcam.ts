/**
 * Gespräch: Die Kamera fährt an den heran, mit dem der eigene Held spricht, und sieht ihn von etwas über Augenhöhe an.
 * Die Bühne meldet Beginn und Ende (`hear`), hier steht, wer es ist und von welcher Seite man ihn am besten sieht. Die Fahrt selbst macht camera.ts.
 */
import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor, Interactable, LevelMap, SimEvent } from '../contracts/sim';
import { SOLID } from '../contracts/ids';
import { angleDiff, clamp } from '../core/math';

/** Abstand der Kamera (m), Höhe über dem Kopfgelenk, wie weit unter dem Kopf ihre Mitte liegt (Anteil der halben Bildhöhe: Unten steht die Gesprächstafel), und wie viel seitlich mindestens zu sehen ist (m) */
export const TALK = { far: 2.3, up: 0.4, low: 0.42, half: 0.5 };
/** Länger wartet die Kamera nicht auf das feinste Netz (s) */ export const HOLD = 0.8;
/** Gewöhnliche Seite der Kamera: im Südosten (+x+z), so weit darf sie höchstens herumgehen */ const HOME = Math.PI / 4, SWING = 1.05;
/** Weiter weg spricht niemand; so breit ist der eigene Held im Weg (m) */ const EAR = 9, BODY = 0.75;
/** So lange nach einem Treffer bleibt die Kamera beim Helden (ms) */ const CALM = 3500;
/** Kopfhöhe, solange die Figur noch nichts gemeldet hat (m) */ const HEAD = 1.5;

type Partner = Interactable | Actor;
export const talk = {
  /** Wer spricht (DialogSpec.who) und in welchem Gespräch; leer = niemand */ who: '', id: '', /** sein Name in Kennungsform: Wer keine eigene Stimme hat, leiht sich eine, und dann steht er unter seinem Namen da (Berta, Greta, Albrecht) */ name: '',
  /** Gegenüber in der Welt */ with: null as Partner | null, /** sein Kopf */ head: new THREE.Vector3(),
  /** Richtung vom Gegenüber zur Kamera, 0 = +z */ side: HOME, /** 0..1: Die Kamera muss höher bleiben, weil ringsum Fels oder Wald steht */ rise: 0,
  /** 0..1: Weg der Kamera */ k: 0, /** Das Gegenüber trägt sein feinstes Netz; vorher fährt die Kamera nicht los (höchstens `HOLD`) */ ready: false, /** so lange wartet sie schon (s) */ held: 0, /** Zu mehreren hält die Welt nicht an: Wer beim Reden getroffen wird, sieht bis dahin (ms) wieder den Kampf */ hurt: 0, /** Kennung, falls das Gegenüber ein Akteur ist */ actor: 0,
};
export function hear(e: SimEvent, me: number) {
  if (e.type === 'hit' && e.dstId === me && !e.dot) talk.hurt = performance.now() + CALM;
  if (e.type === 'dialog' && e.playerId === me) { talk.who = e.dialog.who ?? ''; talk.id = e.dialog.id; talk.name = (e.dialog.speaker ?? '').split(' ').at(-1)!.toLowerCase(); }
  else if (e.type === 'dialogClose' && e.playerId === me && e.id === talk.id) talk.who = '';
}
export const hush = () => { talk.who = ''; talk.with = null; talk.k = talk.actor = talk.held = 0; talk.ready = false; };

const isActor = (p: Partner): p is Actor => 'hp' in p;
const speaks = (i: Interactable, id: string) => !!id && (i.data.npc ?? (i.kind === 'merchant' ? i.kind : '')) === id;
/** Sucht das Gegenüber und legt beim ersten Mal die Seite fest, von der man es sieht. false = niemand da */
export function meet(s: GameSession, me: Actor): boolean {
  if (!talk.who || me.dead || me.downed || (s.role === 'client' && performance.now() < talk.hurt)) return false; const away = (p: { x: number; z: number }) => Math.hypot(p.x - me.x, p.z - me.z); let best: Partner | null = null, near = EAR;
  for (const id of [talk.name, talk.who]) if (!best) for (const i of s.state.interactables) if (speaks(i, id) && away(i) < near) { near = away(i); best = i; }
  if (!best) for (const a of s.state.actors) if ((a.defId === talk.who || a.npc === talk.who) && !a.dead && a.id !== me.id && away(a) < near) { near = away(a); best = a; }
  if (!best) return false;
  // Netzstände ersetzen die Objekte laufend: Dasselbe Gegenüber behält seine Seite
  if (talk.with?.id !== best.id || talk.k === 0) { talk.head.set(best.x, HEAD * (isActor(best) ? best.scale || 1 : 1), best.z); chooseSide(s.map, best, me); }
  talk.with = best; talk.actor = isActor(best) ? best.id : 0; return true;
}
/** Wohin das Gegenüber sieht: zum Helden, aber nie so weit weg von der Kamera, dass man sein Gesicht verliert. null = nicht im Gespräch */
export function faceFor(i: Interactable, s: GameSession): number | null {
  if (talk.k <= 0 || !talk.who || talk.with?.id !== i.id) return null; const me = s.state.actors.find((a) => a.id === s.localId); if (!me) return null;
  return talk.side + clamp(angleDiff(talk.side, Math.atan2(me.x - i.x, me.z - i.z)), -0.4, 0.4);
}
/** Wohin der Kopf sieht: fast in die Kamera, eine Spur zum Helden hin */
export function gazeFor(p: { x: number; z: number }, s: GameSession): number | null {
  if (talk.k <= 0 || !talk.who) return null; const me = s.state.actors.find((a) => a.id === s.localId);
  return me ? talk.side + clamp(angleDiff(talk.side, Math.atan2(me.x - p.x, me.z - p.z)), -0.22, 0.22) : null;
}
const LOW_GROUND: readonly number[] = [SOLID.void, SOLID.water, SOLID.lava];
/** Fels, Wald und Mauern auf dem Weg von `p` in Richtung `t`: Anzahl der Stellen, an denen sie der Kamera im Weg stünden */
function walls(m: LevelMap, p: { x: number; z: number }, t: number): number {
  let n = 0; for (let d = 0.9; d <= TALK.far + 0.5; d += 0.4) { const x = Math.floor(p.x + Math.sin(t) * d), z = Math.floor(p.z + Math.cos(t) * d), c = z * m.w + x; if (x < 0 || z < 0 || x >= m.w || z >= m.h || (m.solid[c] && !LOW_GROUND.includes(m.fill[c]!))) n++; } return n;
}
/** Beste Seite: frei von Fels, der Held steht seitlich statt davor, und möglichst nah an der gewohnten Richtung. Kleineres räumt die Nahaufnahme ohnehin weg (`uClear`). */
function chooseSide(m: LevelMap, p: Partner, me: Actor) {
  const hx = me.x - p.x, hz = me.z - p.z; let best = Infinity;
  for (let o = -SWING; o <= SWING + 1e-6; o += SWING / 6) {
    const t = HOME + o, ahead = hx * Math.sin(t) + hz * Math.cos(t), beside = Math.abs(hx * Math.cos(t) - hz * Math.sin(t)), n = walls(m, p, t);
    const cost = Math.abs(o) * 0.5 + n * 1.2 + (ahead > 0 ? Math.max(0, BODY - beside) * 3 : 0) + (isActor(p) ? (1 - Math.cos(p.facing - t)) * 1.5 : 0);
    if (cost < best) { best = cost; talk.side = t; talk.rise = Math.min(1, n * 0.3); }
  }
}

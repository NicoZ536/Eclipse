/**
 * Nachgestelltes Gerät für die Regler von Bildtakt und Schärfe: Anzeige, Grafikeinheit und Zeitgeber laufen auf einer gerechneten Uhr, die Regler und die Messung sind die echten Klassen.
 * Verdrahtet wie in Renderer.ts (pace, frame, measure). Die Zahlen sind gerechnet, nicht am iPhone gemessen; belegt sind nur die Regeln dahinter:
 * - Zeitgeber rasten bei Wärme und im Stromsparmodus auf 30 ms ein (WebKit: Page.cpp, DOMTimer.h), sonst mindestens 4 ms; `performance.now()` liefert ganze Millisekunden.
 * - Der Stand eines fenceSync ändert sich nur einmal je Aufgabe.
 */
import type { GpuMeter } from '../src/render/meter';
import type { Pacer } from '../src/render/pacing';
import type { Governor } from '../src/render/quality';

/** Die Klassen kommen von außen, damit derselbe Lauf auch mit einer früheren Fassung geht */
export interface Parts { GpuMeter: typeof GpuMeter; Pacer: typeof Pacer; Governor: typeof Governor }
export interface Case {
  /** Takt der Anzeige */ hz?: (t: number) => number;
  /** Arbeit der Grafikeinheit in ms bei voller Schärfe */ gpu: (t: number) => number; /** Anteil davon, der mit den Bildpunkten sinkt */ share?: number;
  /** eigene Rechenzeit in ms */ cpu?: number; fight?: (t: number) => boolean;
  /** Raster der Zeitgeber in ms, 0 = keines */ raster?: (t: number) => number;
  /** Aussetzer: mittlerer Abstand in Sekunden und Dauer in ms */ stall?: (t: number) => { every: number; from: number; to: number } | null;
  /** Aussetzer treffen das Warten auf die Grafikeinheit ('gpu') oder den Hauptfaden außerhalb der gemessenen Rechenzeit ('main') */ where?: 'gpu' | 'main';
  /** Schwankung von Last und Wecken, 0..1 */ noise?: number;
}
export interface Out { /** je Sekunde */ fps: number[]; scale: number[]; every: number[]; /** Wechsel der Schärfe */ changes: number; /** Sekunden mit gesenkter Schärfe */ soft: number; low: number; /** Nachfragen an die Grafikeinheit */ asked: number; /** Messungen */ meant: number; p: Pacer; g: Governor; /** gemeldete Grafikzeiten */ told: { t: number; ms: number }[] }
/** So viele fertige Bilder dürfen warten, ehe der Browser nicht mehr weckt */ const QUEUE = 2; /** ms, die ein Umbau der Bildziele das Bild anhält (Annahme) */ const REBUILD = 30;
interface Timer { at: number; run: () => void }

export function device(parts: Parts, c: Case, secs: number, seed = 1, start?: { scale: number }): Out {
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, noise = c.noise ?? 0.5, cpu = c.cpu ?? 4, hz = c.hz ?? (() => 60);
  const p = new parts.Pacer(), g = new parts.Governor(true, 'medium', 'medium'); p.phone = p.steady = true; p.onLevel(true); g.min = 0.75; g.cool = 0.875; g.enter('world'); g.onLevel(); if (start) g.scale = start.scale;
  const fps = new Array<number>(secs).fill(0), scale = new Array<number>(secs).fill(1), every = new Array<number>(secs).fill(1), told: Out['told'] = []; const timers: Timer[] = [];
  let now = 0, /** Zeit innerhalb der laufenden Aufgabe */ task = 0, idle = 0, free = 0, asked = 0, meant = 0, changes = 0, soft = 0, low = 1, last = 0, frameMs = 16, spent = cpu, nextStall = 2, fight = false; const queue: number[] = [];
  const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, fenceSync: () => { meant++; return { done: idle }; }, flush() {}, isContextLost: () => false, deleteSync() {}, getSyncParameter: (s: { done: number }) => { asked++; return s.done <= now ? 3 : 0; } };
  const real = { now: performance.now, later: globalThis.setTimeout, stop: globalThis.clearTimeout };
  performance.now = () => Math.round(now + task); globalThis.clearTimeout = ((x?: Timer) => { const i = timers.indexOf(x!); if (i >= 0) timers.splice(i, 1); }) as unknown as typeof clearTimeout;
  globalThis.setTimeout = ((run: () => void, ms = 0) => { const due = now + task + Math.max(4, ms), r = c.raster?.(now / 1000) ?? 0, x = { at: r ? Math.ceil(due / r) * r : due, run }; timers.push(x); return x; }) as unknown as typeof setTimeout;
  /** Zeitgeber bis zum Zeitpunkt `till`; ist der Hauptfaden beschäftigt, kommen sie danach dran */
  const ring = (till: number) => { for (;;) { const x = timers.reduce<Timer | null>((a, b) => (!a || b.at < a.at ? b : a), null); if (!x || Math.max(x.at, free) >= till) break; timers.splice(timers.indexOf(x), 1); now = Math.max(now, x.at, free); x.run(); } };
  try {
    const meter: GpuMeter = new parts.GpuMeter(gl as unknown as WebGL2RenderingContext, (ms: number, least = ms) => { told.push({ t: now / 1000, ms }); g.drawn(ms, least); p.drawn(ms, fight, fight ? 90 : 45, least, meter.coarse); });
    for (let wake = 0; wake < secs * 1000; ) {
      const t = wake / 1000, T = 1000 / hz(t), s = Math.floor(t); wake += T; if (wake < free) continue; const at = wake + rnd() * noise; ring(at); now = Math.max(now, at); task = 0;
      while (queue.length && queue[0]! <= now) queue.shift(); if (queue.length >= QUEUE) continue;
      fight = !!c.fight?.(t); const stamp = Math.round(now); meter.wake?.(); if (p.step(stamp, spent, fight) <= 0) continue;
      const ms = stamp - last, was = g.scale; last = stamp; g.busy = fight; g.frame(ms, spent); if (ms < 250) frameMs += (ms - frameMs) * 0.05; let hang = 0; if (g.scale !== was) { changes++; hang += REBUILD; }
      const stall = c.stall?.(t); let wait = 0; if (stall && t >= nextStall) { nextStall = t + stall.every * (0.4 + 1.2 * rnd()); const len = stall.from + rnd() * (stall.to - stall.from); if (c.where === 'main') hang += len; else wait = len; }
      const share = c.share ?? 0.65, work = c.gpu(t) * (1 - share + share * g.scale ** 2) * (1 + (rnd() - 0.5) * 0.4 * noise); idle = Math.max(idle, now) + work + wait; queue.push(idle);
      task = spent = cpu * (1 + (rnd() - 0.5) * 0.4 * noise); if (frameMs > 21 || p.asks || g.scale < 1 || g.asks) meter.after(performance.now()); free = now + task + hang; task = 0;
      if (s < secs) { fps[s]!++; scale[s] = g.scale; every[s] = p.every; } low = Math.min(low, g.scale); if (g.scale < 1) soft += ms / 1000;
    }
  } finally { performance.now = real.now; globalThis.setTimeout = real.later; globalThis.clearTimeout = real.stop; }
  return { fps, scale, every, changes, soft, low, asked, meant, p, g, told };
}
export const mean = (l: readonly number[], from = 0, to = l.length) => l.slice(from, to).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(to, l.length) - from);
/** Sekunden ab `from`, bis volle Schärfe zurück ist und zwanzig Sekunden bleibt; Infinity = nie */
export const sharpAfter = (o: Out, from: number) => { for (let s = from; s + 20 <= o.scale.length; s++) if (o.scale.slice(s, s + 20).every((x) => x === 1)) return s - from; return Infinity; };

/** Freies Spiel aus docs/befunde/iphone-messung-1.md: Sekunde von, bis, Bilder je Sekunde, längstes Bild, Grafikzeit (0 = nicht gemessen), Kampf */
export const IPHONE: readonly (readonly [number, number, number, number, number, boolean])[] = [
  [107, 124, 60, 58, 15, false], [125, 125, 50, 65, 19, false], [126, 127, 45, 26, 24, false], [128, 128, 40, 73, 26, false], [129, 129, 45, 32, 22, false], [130, 130, 43, 30, 24, false], [131, 131, 47, 29, 21, false], [132, 133, 55, 21, 21, false], [134, 136, 50, 31, 18, false],
  [137, 141, 54, 50, 17, false], [143, 144, 54, 31, 21, false], [145, 147, 57, 23, 17, false], [148, 153, 59, 59, 15, false], [154, 154, 49, 26, 21, false], [155, 155, 42, 119, 24, false], [156, 156, 47, 51, 23, false], [157, 157, 25, 537, 18, false], [158, 161, 58, 49, 23, false],
];
/** Spielt die gemessenen Sekunden ab. Die Bildfolge steht fest, der Regler kann sie nicht ändern: Gezeigt wird nur, was er aus ihr schließt */
export function replay(parts: Parts, rows = IPHONE, seed = 1) {
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, g = new parts.Governor(true, 'medium', 'medium'), p = new parts.Pacer(); p.phone = p.steady = true; p.onLevel(true); g.min = 0.75; g.cool = 0.875; g.enter('world'); g.onLevel(); const scale: [number, number][] = []; let now = 0, changes = 0;
  for (const [from, to, fps, worst, gpu, fight] of rows) for (let s = from; s <= to; s++) {
    const rest = (1000 - worst) / (fps - 1), at = Math.floor(rnd() * fps); for (let i = 0; i < fps; i++) { const ms = Math.round(i === at ? worst : rest * (0.92 + rnd() * 0.16)); now += ms; const was = g.scale; if (p.step(now, 3, fight) > 0) { g.busy = fight; g.frame(ms, 3); } if (g.scale !== was) changes++; } if (gpu) g.drawn(gpu); scale.push([s, g.scale]);
  }
  return { scale, changes, g, p };
}

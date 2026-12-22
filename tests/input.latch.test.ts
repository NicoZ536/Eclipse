import { describe, expect, it } from 'vitest';
import { ButtonLatch } from '../src/input/latch';
import { BTN } from '../src/contracts/sim';

/** Bildet die Flankenerkennung der Simulation nach: Bilder mit `hz`, Ticks mit 60 Hz. */
function drive(hz: number, events: [ms: number, fn: (l: ButtonLatch) => void][], until = 600, phase = 0) {
  const l = new ButtonLatch(), rest = [...events]; let edges = 0, prev = 0, acc = phase, heldTicks = 0; const firstEdge: number[] = [];
  for (let t = 0; t < until; t += 1000 / hz) {
    while (rest.length && rest[0]![0] <= t) rest.shift()![1](l); const b = l.sample(t); acc += 1000 / hz;
    while (acc >= 1000 / 60) { acc -= 1000 / 60; if (b & ~prev & BTN.a1) { edges++; firstEdge.push(t); } if (b & BTN.a1) heldTicks++; prev = b; }
  }
  return { edges, heldTicks, firstEdge };
}
const tap = (at: number, len: number): [number, (l: ButtonLatch) => void][] => [[at, (l) => l.press(BTN.a1, 'k')], [at + len, (l) => l.release(BTN.a1, 'k')]];

describe('Tastenspeicher', () => {
  it('liefert jeden kurzen Druck genau einmal an die Simulation, bei jeder Bildrate', () => {
    for (const hz of [30, 60, 90, 120, 144, 240]) for (const phase of [0, 5, 11, 16]) expect(drive(hz, tap(101, 3), 600, phase).edges, `${hz} Hz`).toBe(1);
  });
  it('trennt zwei schnelle Drücke', () => { for (const hz of [60, 120, 240]) for (const phase of [0, 9]) expect(drive(hz, [...tap(100, 10), ...tap(130, 10)], 600, phase).edges, `${hz} Hz`).toBe(2); });
  it('verzögert nicht: Druck wirkt im nächsten Bild', () => { expect(drive(120, tap(100, 200)).firstEdge[0]!).toBeLessThan(125); });
  it('hält, solange irgendeine Quelle hält', () => {
    const l = new ButtonLatch(); l.press(BTN.guard, 'a'); l.sample(0); l.press(BTN.sprint, 'x'); l.release(BTN.guard, 'a'); l.press(BTN.guard, 'a'); for (let t = 10; t < 400; t += 10) l.sample(t); expect(l.sample(400) & BTN.guard).toBe(BTN.guard);
    l.release(BTN.guard, 'a'); l.sample(410); expect(l.sample(480)).toBe(BTN.sprint); l.clear(); expect(l.sample(490)).toBe(0);
  });
  it('vergisst nach dem Sperren auch vorgemerkte Drücke', () => { const l = new ButtonLatch(); l.press(BTN.attack, 'a'); l.clear(); expect(l.sample(20)).toBe(0); });
});

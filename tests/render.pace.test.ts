/**
 * Erholung nach Überlast: Takt (pacing.ts) und Schärfe (quality.ts) zusammen, über alle Anzeigen, die ein Handy zeigt. Maßstab ist dasselbe Gerät ohne den Kampf davor:
 * Was es in Ruhe halten kann, muss es auch danach wieder halten. `TAKT=1 npx vitest run tests/render.pace.test.ts --silent=false` rechnet 1728 Fälle und druckt die ganze Tabelle.
 */
import { describe, expect, it } from 'vitest';
import { Pacer } from '../src/render/pacing';
import { Governor } from '../src/render/quality';

interface Case { /** Takt der Anzeige */ hz: (t: number) => number; /** Arbeit der Grafikeinheit bei voller Schärfe in ms */ gpu: (t: number) => number; /** eigene Rechenzeit in ms */ cpu: (t: number) => number; fight: (t: number) => boolean; /** Safari hält das Skript an, bis die Grafikeinheit nachkommt; das Warten zählt dann als Rechenzeit */ waits: boolean; /** Schwankung von Last und Wecken, 0..1 */ noise: number }
/** So viele fertige Bilder dürfen auf die Anzeige warten, ehe der Browser nicht mehr weckt */ const QUEUE = 2;
function play(c: Case, secs: number, seed = 1) {
  const p = new Pacer(), g = new Governor(true, 'medium', 'medium'); g.min = 0.75; g.cool = 0.875; g.enter('world'); p.onLevel(); g.onLevel(); let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const done: number[] = [], fps = new Array<number>(Math.ceil(secs)).fill(0), scale = new Array<number>(Math.ceil(secs)).fill(1), uneven = new Array<number>(Math.ceil(secs)).fill(0); let now = 0, free = 0, idle = 0, spent = 5, last = 0, gap = 0;
  while (now < secs * 1000) {
    const t = now / 1000, T = 1000 / c.hz(t); now += T; if (now < free) continue; while (done.length && done[0]! <= now) done.shift(); if (!c.waits && done.length >= QUEUE) continue;
    const wake = now + rnd() * c.noise * 3, fight = c.fight(t); if (p.step(Math.round(wake), spent, fight) <= 0) continue; g.busy = fight; const ms = now - last; last = now; g.frame(ms, spent);
    const s = Math.floor(t), work = c.gpu(t) * (0.15 + 0.85 * g.scale ** 2) * (1 + (rnd() - 0.5) * c.noise * 0.4), own = c.cpu(t) * (1 + (rnd() - 0.5) * c.noise * 0.4); idle = Math.max(idle, now) + work; done.push(idle);
    const wait = c.waits ? Math.max(0, idle - now - own - QUEUE * T) : 0; spent = own + wait; free = now + spent; fps[s]!++; scale[s] = g.scale; if (Math.abs(ms - gap) > T * 0.6) uneven[s]!++; gap = ms;
  }
  return { fps, scale, uneven, p, g };
}
const mean = (l: number[], a: number, b: number) => l.slice(a, b).reduce((x, y) => x + y, 0) / (b - a), HZ = [30, 60, 80, 120];
/** Kampf von Sekunde 30 bis 60; gibt an, nach wie vielen Sekunden die Ruhe wieder so läuft wie ohne ihn (über zehn Sekunden gemittelt), -1 = nie */
function recovery(hz: Case['hz'], calm: number, wild: { gpu: number; cpu: number }, cpu: number, waits: boolean, noise: number, long = 90) {
  const fight = (t: number) => t >= 30 && t < 30 + 30, base = { hz, waits, noise }, still = play({ ...base, gpu: () => calm, cpu: () => cpu, fight: () => false }, 60 + long), r = play({ ...base, gpu: (t) => (fight(t) ? wild.gpu : calm), cpu: (t) => (fight(t) ? wild.cpu : cpu), fight }, 60 + long);
  let at = -1; for (let s = 60; s + 10 <= 60 + long; s++) if (mean(r.fps, s, s + 10) >= mean(still.fps, 60, 60 + long) * 0.95) { at = s - 60; break; } return { at, was: mean(still.fps, 60, 60 + long), end: mean(r.fps, 50 + long, 60 + long), scale: r.scale.at(-2)!, sharp: r.scale[90]!, sharpCalm: still.scale[90]!, calm: still.scale.at(-2)!, during: mean(r.fps, 40, 60) };
}
describe('Erholung nach Überlast', () => {
  it('erreicht auf jeder Anzeige wieder die Rate der Ruhe', () => {
    const lines: string[] = [], slow: string[] = [], all = !!process.env.TAKT;
    for (const hz of HZ) for (const waits of [false, true]) for (const noise of all ? [0, 0.5, 1] : [0, 0.5]) for (const calm of all ? [4, 7, 10, 14, 18, 24] : [6, 14, 24]) for (const wild of [{ gpu: 14, cpu: 5 }, { gpu: 25, cpu: 6 }, { gpu: 33, cpu: 8 }, { gpu: 50, cpu: 12 }, { gpu: 10, cpu: 22 }, { gpu: 30, cpu: 34 }]) for (const cpu of all ? [3, 6] : [5]) {
      const r = recovery(() => hz, calm, wild, cpu, waits, noise), name = `${hz} Hz ${waits ? 'wartet' : 'frei'} Unruhe ${noise} Ruhe ${calm}/${cpu} ms Kampf ${wild.gpu}/${wild.cpu} ms: ${r.was.toFixed(0)} -> ${r.during.toFixed(0)} -> ${r.end.toFixed(0)} nach ${r.at} s, Schärfe ${r.calm} -> ${r.scale}`; lines.push(name);
      // Passt die Ruhe ins Budget, zählt jede Sekunde. Ist sie selbst zu schwer (24 ms), sucht der Regler die Schärfe neu und darf dafür länger brauchen
      if (calm < 24 ? r.at < 0 || r.at > 10 : r.end < r.was * 0.85) slow.push(name); if (calm <= 10 && r.sharp < r.sharpCalm) slow.push(name + ` (nach 30 s noch ${r.sharp})`);
    }
    if (process.env.TAKT) console.log(`${lines.length} Fälle, ${slow.length} langsam\n` + slow.join('\n')); expect(slow).toEqual([]);
  });
  it('erholt sich nach langen und nach vielen Kämpfen genauso schnell wie nach einem kurzen', () => {
    // Früher zählte jede schwere halbe Sekunde auf die Wartezeit danach: Fünf Minuten Kampf kosteten fünf Minuten halben Takt
    for (const len of [10, 60, 300]) for (const waits of [false, true]) { const fight = (t: number) => t >= 20 && t < 20 + len, r = play({ hz: () => 120, gpu: (t) => (fight(t) ? 30 : 5), cpu: () => 4, fight, waits, noise: 0.5 }, 60 + len); expect(mean(r.fps, 26 + len, 56 + len), `${len} s Kampf, wartet ${waits}`).toBeGreaterThan(115); expect(r.scale[50 + len]).toBe(1); }
    const fight = (t: number) => t % 40 >= 20, r = play({ hz: () => 120, gpu: (t) => (fight(t) ? 34 : 6), cpu: () => 5, fight, waits: true, noise: 0.5 }, 800); for (let k = 1; k < 20; k++) expect(mean(r.fps, k * 40 + 5, k * 40 + 19), `Ruhe ${k}`).toBeGreaterThan(112);
  });
  it('schont ein wirklich gebremstes Gerät: Stromsparmodus und Wärme gelten weiter, danach kommt der volle Takt zurück', () => {
    const none = () => false, save = play({ hz: (t) => (t > 30 && t < 120 ? 30 : 120), gpu: () => 5, cpu: () => 4, fight: none, waits: false, noise: 0.5 }, 260); expect(mean(save.fps, 40, 118)).toBeGreaterThan(29); expect(mean(save.fps, 126, 176)).toBeLessThan(66); expect(mean(save.fps, 190, 258)).toBeGreaterThan(117); expect(save.scale[250]).toBe(1);
    // Wärme: Das Gerät wird im Kampf langsamer, die Anzeige fällt auf 60 und bleibt nach dem Kampf dort
    const fight = (t: number) => t > 20 && t < 80, hot = play({ hz: (t) => (t > 50 && t < 140 ? 60 : 120), gpu: (t) => (fight(t) ? 12 + t / 10 : t < 140 ? 11 : 5), cpu: () => 5, fight, waits: true, noise: 0.5 }, 280); expect(mean(hot.fps, 90, 138)).toBeGreaterThan(57); expect(mean(hot.fps, 146, 195)).toBeLessThan(66); expect(mean(hot.fps, 215, 278)).toBeGreaterThan(117);
  });
});

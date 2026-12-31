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

/** Weckrufe wie in Safari auf dem iPhone 15 Pro (docs/befunde/iphone-messung-1.md): Die Grafikeinheit braucht 17 bis 26 ms, geweckt wird, wenn sie fertig ist, gemeldet in ganzen Millisekunden. */
describe('Weckrufe ohne Raster', () => {
  const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** nächster Weckruf nach dem Zeitpunkt `at`; `base` = gedachter Termin ohne Verspätung */ type Wake = (base: number, at: number, rnd: () => number) => [base: number, at: number];
  const late = (every: number, by: number): Wake => (base, _at, rnd) => [base + every, base + every + rnd() * by], loose = (from: number, to: number): Wake => (_base, at, rnd) => { const next = at + from + rnd() * (to - from); return [next, next]; };
  const KINDS: Record<string, Wake> = { 'alle 21,5 ms, bis 8 ms spät': late(21.5, 8), 'alle 21,5 ms, bis 5 ms spät': late(21.5, 5), 'alle 19 ms, bis 8 ms spät': late(19, 8), 'frei 17 bis 26 ms': loose(17, 26), 'frei 19 bis 23 ms': loose(19, 23), 'frei 20 bis 22 ms': loose(20, 22), 'frei 17 bis 20 ms': loose(17, 20) };
  /** Erst `calm` Sekunden mit `hz` geweckt, dann eine Minute ohne Raster, alle zehn Sekunden Kampf oder Ruhe */
  function safari(wake: Wake, hz: number, seed: number, settled = false) {
    const p = new Pacer(), rnd = dice(seed); p.phone = p.steady = true; p.onLevel(true); let at = rnd() * 1000; for (let i = 0; i < hz * 5; i++) p.step(Math.round((at += 1000 / hz)), 3); if (settled) p.settled = true;
    const from = at, rates = new Set<number>(), known = p.tick; let base = at, skipped = 0, sum = 0, last = Math.round(at); while (at < from + 60000) { [base, at] = wake(base, at, rnd); const dt = p.step(Math.round(at), 3, (at - from) % 20000 > 10000); if (dt <= 0) skipped += +(at > from + 1000) /* eine halbe Sekunde braucht das Urteil */; else last = Math.round(at); sum += dt * 1000; if (p.tick && p.tick !== known) rates.add(Math.round(1000 / p.tick)); }
    return { skipped, rates: [...rates], drift: Math.abs(sum - (last - Math.round(from))) };
  }
  for (const [name, wake] of Object.entries(KINDS)) it(`${name}: keine erfundene Rate, kein ausgelassener Weckruf`, () => {
    for (const hz of [0, 60, 120]) for (const settled of [false, true]) for (let seed = 1; seed <= 12; seed++) { const r = safari(wake, hz, seed * 7919, settled), what = `Start ${hz} Hz${settled ? ', für diese Karte 60' : ''}, Folge ${seed}`; expect(r.rates.filter((x) => x > 60), what).toEqual([]); expect(r.skipped, what).toBe(0); expect(r.drift, what).toBeLessThan(40); }
  });
  it('bewegt die Welt trotzdem gleichmäßig: Der Schritt schwankt höchstens ein Viertel so stark wie die Weckrufe und bleibt auf der Uhr', () => {
    for (const [from, to] of [[17, 26], [19, 23], [17, 20]] as const) for (let seed = 1; seed <= 8; seed++) {
      const p = new Pacer(), rnd = dice(seed * 7919); p.phone = p.steady = true; p.onLevel(true); let at = 0, now = 0, sum = 0, step = 0, gap = 0, uneven = 0, wild = 0; for (let i = 0; i < 3000; i++) { at += from + rnd() * (to - from); const ms = Math.round(at) - now, dt = p.step((now = Math.round(at)), 3) * 1000; if (i > 60) { uneven += Math.abs(dt - step); wild += Math.abs(ms - gap); expect(Math.abs(sum - now)).toBeLessThan(40); } sum = i ? sum + dt : now; /* der erste Weckruf hat keinen Vorgänger */ step = dt; gap = ms; }
      expect(uneven, `${from} bis ${to} ms, Folge ${seed}`).toBeLessThan(wild / 4);
    }
  });
  it('holt einen Hänger sofort ganz nach', () => { const p = new Pacer(), rnd = dice(3); p.phone = true; let at = 0; for (let i = 0; i < 200; i++) p.step(Math.round((at += 17 + rnd() * 9)), 3); const dt = p.step(Math.round((at += 80)), 3) * 1000; expect(dt).toBeGreaterThan(70); expect(dt).toBeLessThan(100); });
  it('lässt auf einer 60-Hz-Anzeige auch mit „für diese Karte 60“ nie einen Weckruf aus, gleich wie unruhig sie weckt', () => {
    for (const jitter of [0, 2, 5, 8]) for (const load of [5, 14, 20, 26]) for (let seed = 1; seed <= 6; seed++) {
      const p = new Pacer(), rnd = dice(seed * 104729); p.phone = p.steady = true; p.onLevel(true); p.settled = true; let k = 0, free = 0, skipped = 0; while (k < 60 * 60) { const real = (k * 1000) / 60; if (p.step(Math.round(real + rnd() * jitter), 3) <= 0) skipped++; free = Math.max(free, real) + load * (0.9 + rnd() * 0.2); do k++; while ((k * 1000) / 60 < free - 17); }
      expect(skipped, `${jitter} ms Unruhe, ${load} ms Last, Folge ${seed}`).toBe(0); expect(p.tick).toBeCloseTo(1000 / 60, 5);
    }
  });
  it('erkennt am Rechner 60, 120, 144, 165 und 240 Hz, das Telefon höchstens 120', () => {
    const tell = (hz: number, phone: boolean, whole: boolean) => { const p = new Pacer(), rnd = dice(hz); p.phone = phone; for (let i = 0; i < hz * 4; i++) { const at = (i * 1000) / hz + rnd() * 0.8; p.step(whole ? Math.round(at) : at, 2); } return p.tick ? Math.round(1000 / p.tick) : 0; };
    for (const whole of [false, true]) { for (const hz of [60, 120, 144, 165, 240]) expect(tell(hz, false, whole)).toBe(hz); for (const hz of [60, 120]) expect(tell(hz, true, whole)).toBe(hz); for (const hz of [144, 165, 180, 240]) expect(tell(hz, true, whole)).toBeLessThanOrEqual(120); }
  });
  it('übernimmt nach der Last sofort wieder den vollen Takt einer Anzeige, die er schon kennt', () => {
    const p = new Pacer(), rnd = dice(5); p.phone = true; let at = 0; const steady = (hz: number, secs: number) => { let drawn = 0; for (let i = 0; i < hz * secs; i++) if (p.step(Math.round((at += 1000 / hz)), 3) > 0) drawn++; return drawn / secs; };
    steady(120, 5); for (const end = at + 30000; at < end; ) p.step(Math.round((at += 17 + rnd() * 9)), 3); expect(p.tick).toBeCloseTo(1000 / 120, 5); steady(120, 3); expect(steady(120, 5)).toBeGreaterThan(118);
  });
});

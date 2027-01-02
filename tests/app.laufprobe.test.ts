import { describe, expect, it } from 'vitest';
import type { GameSession } from '../src/contracts/app';
import type { Actor } from '../src/contracts/sim';
import { MapTap, UploadHold, restore, same, snapshot } from '../src/app/holds';
import { Pace, findPath, refusal } from '../src/app/walker';
import { Motion, Spread, blame, skipped, throttle, timersHeld } from '../src/render/motion';
import { Pacer } from '../src/render/pacing';
import { Governor } from '../src/render/quality';
import { Course, PARTS, effects, legs, saverVerdict, verdict, walkSeconds, walkText, type Part, type Tally } from '../src/render/walk';

/** Spielt die Probe mit fester Kostentabelle durch: `cost` = ms Bildabstand je Abschnitt, `gpu` ebenso */
function play(cost: (p: Part, t: number) => number, { touch = true, noise = 0.6, gpu = (_: Part): number => 9, seed = 1, finger = true } = {}): Tally[] {
  let t = 0, part = 'laufen' as Part, s = seed; const random = () => (s = (s * 48271) % 2147483647) / 2147483647, c = new Course(touch, 0, (l) => { part = l.part; }); let bias = 0, leg: unknown = null;
  while (c.step(t)) { if (c.leg !== leg) { leg = c.leg; bias = (random() - 0.5) * 2 * noise; } const ms = cost(part, t) + bias + (random() - 0.5) * 3; t += ms / 1000; if (part === 'finger' && finger) c.touched(); c.wake(ms); if (random() < 0.15) c.gpu(Math.round(gpu(part) + bias + random())); c.frame({ ms, cpu: 4, goal: 16.7, why: '', scale: 1, px: 2, sendBytes: 2048, kind: '' }); }
  return c.tallies;
}
describe('Laufprobe, Ablauf', () => {
  it('dauert höchstens 75 s und bringt jeden Teil mindestens zweimal, das normale Laufen am häufigsten', () => {
    expect(walkSeconds(true)).toBeLessThanOrEqual(75); expect(walkSeconds(false)).toBeLessThan(65); const n = (p: Part) => legs(true).filter((l) => l.part === p).length; for (const p of Object.keys(PARTS) as Part[]) expect(n(p), p).toBeGreaterThanOrEqual(2); expect(n('laufen')).toBe(8); expect(legs(false).some((l) => l.part === 'finger')).toBe(false);
  });
  it('verschiebt die Folge: Kein Teil steht in zwei Runden an derselben Stelle, und jeder kommt je Runde dran', () => {
    const l = legs(false), round = (r: number) => l.filter((x) => x.round === r).map((x) => x.part); for (const p of ['stehen', 'karte', 'anzeige', 'uploads', 'schatten', 'boden', 'rand', 'punkte', 'regler'] as const) { const at = [0, 1, 2].map((r) => round(r).indexOf(p)); expect(Math.min(...at), p).toBeGreaterThanOrEqual(0); expect(new Set(at).size, `${p} ${at}`).toBeGreaterThan(1); }
  });
  it('lässt Bilder vor dem Zählen weg', () => { const c = new Course(false, 0, () => {}); for (let t = 0; t < 2.7; t += 0.016) { c.step(t); c.frame({ ms: 500, cpu: 1, goal: 16.7, why: '', scale: 1, px: 1, sendBytes: 0, kind: '' }); } expect(c.tallies).toHaveLength(0); });
});
describe('Laufprobe, Auswertung', () => {
  for (const culprit of ['karte', 'uploads', 'schatten', 'boden', 'rand', 'punkte', 'regler'] as const) it(`nennt ${culprit} als Ursache`, () => { const text = verdict(play((p) => (p === culprit || (culprit === 'karte' && p === 'anzeige') || p === 'stehen' ? 17 : 23))).join('\n'); expect(text).toContain(`Am meisten kostet beim Laufen ${PARTS[culprit][1]}`); expect(text).toContain('Laufen ist langsamer als Stehen'); });
  it('nennt die Regler und nicht die Bildpunkte, bei denen sie mitruhen', () => { const t = verdict(play((p) => (p === 'regler' || p === 'punkte' ? 17 : 23))).join(); expect(t).toContain(PARTS.regler[1]); expect(t).not.toContain(PARTS.punkte[1]); });
  it('nennt die Oberfläche, wenn das Malen der Karte allein nicht hilft', () => { expect(verdict(play((p) => (p === 'anzeige' ? 17 : 23))).join()).toContain(PARTS.anzeige[1]); });
  it('nennt den Finger, wenn es mit ihm langsamer ist, und misst nicht ohne ihn', () => { const cost = (p: Part) => (p === 'finger' ? 25 : 17); expect(verdict(play(cost)).join()).toContain(`${PARTS.finger[1]} (`); expect(walkText(play(cost, { finger: false }))).toContain('nicht gemessen, kein bewegter Finger'); });
  it('weicht auf die Grafikzeit aus, wenn die Bildrate am Takt hängt', () => { const t = verdict(play(() => 16.7, { noise: 0.05, gpu: (p) => (p === 'punkte' ? 7 : 13) })).join(); expect(t).toContain('ms Grafikzeit'); expect(t).toContain(PARTS.punkte[1]); expect(t).toContain('Dass Laufen langsamer ist als Stehen, ist auf dieser Strecke nicht belegt'); });
  it('behauptet bei gleichen Teilen höchstens in einer von zehn Proben etwas, auch wenn das Gerät warm und langsamer wird', () => { let wrong = 0; const n = 200; for (let i = 0; i < n; i++) if (!verdict(play((_, t) => 18 + t * 0.06, { seed: 77 + i * 131, noise: 1.5, gpu: () => 9 })).join().includes('ist nicht belegt: Kein')) wrong++; expect(wrong / n).toBeLessThan(0.1); });
  it('rechnet den Unterschied richtig aus, samt Unsicherheit', () => { const e = effects(play((p) => (p === 'schatten' ? 18 : 22), { noise: 0.5 }), 'bild').get('schatten')!; expect(Math.abs(e.diff + 4)).toBeLessThan(e.err); expect(e.err).toBeLessThan(1.5); expect(e.n).toBe(3); });
  it('findet die Ursache auch auf einem Gerät, das weit unter dem Takt bleibt, und lässt einzelne Hänger nicht entscheiden', () => { expect(verdict(play((p) => (p === 'punkte' ? 90 : 140), { noise: 4 })).join()).toContain(PARTS.punkte[1]); let n = 0; expect(verdict(play((p) => (p === 'laufen' && ++n === 90 ? 900 : 18), { noise: 0.3 })).join()).toContain('ist nicht belegt: Kein'); });
  it('sagt nach frühem Abbruch, dass es nicht reicht', () => { const c = new Course(false, 0, () => {}); for (let t = 0; t < 6; t += 0.0167) { c.step(t); c.frame({ ms: 16.7, cpu: 1, goal: 16.7, why: '', scale: 1, px: 1, sendBytes: 0, kind: '' }); } const text = walkText(c.tallies, [], 'abgebrochen nach 6 s: von Hand'); expect(text).toContain('abgebrochen nach 6 s'); expect(text).toContain('Zu wenige Messungen'); expect(text).not.toMatch(/NaN|Infinity|undefined/); });
  it('nennt beim Vorabdruck des Bodens das Vorzeichen: hilft, schadet oder nicht belegt', () => {
    const slow = play((p) => (p === 'boden' ? 23 : 18)), fast = play((p) => (p === 'boden' ? 18 : 23)); expect(saverVerdict(slow, 'boden')).toMatch(/^Boden ohne Vorabdruck langsamer: je Bild \+\d,\d ± \d,\d ms Bildabstand.*Der Vorabdruck hilft/); expect(saverVerdict(fast, 'boden')).toMatch(/^Boden ohne Vorabdruck schneller: je Bild −\d,\d ± \d,\d ms Bildabstand.*Der Vorabdruck schadet/);
    expect(saverVerdict(play(() => 18), 'boden')).toMatch(/weder schneller noch langsamer belegt/); expect(verdict(slow).join()).not.toContain(PARTS.boden[1]); // hilft er, ist er kein Kostenpunkt
    expect(saverVerdict(play(() => 16.7, { noise: 0.05, gpu: (p) => (p === 'boden' ? 13 : 9) }), 'boden')).toMatch(/langsamer: je Bild \+\d,\d ± \d,\d ms Grafikzeit.*An der Bildrate ändert das hier nichts Belegbares/); for (const t of [slow, fast]) expect(walkText(t).split('\n')).toContain(saverVerdict(t, 'boden')); expect(saverVerdict([], 'boden')).toContain('zu wenige Messungen');
    const whole = play((p) => (p === 'rand' ? 18 : 23)); expect(saverVerdict(whole, 'rand')).toMatch(/^Dinge am Bildrand ganz schneller: .*Das Zuschneiden schadet hier beim Laufen/); expect(saverVerdict(play((p) => (p === 'rand' ? 23 : 18)), 'rand')).toMatch(/langsamer: .*Das Zuschneiden hilft/); expect(walkText(whole).split('\n')).toContain(saverVerdict(whole, 'rand'));
  });
  it('enthält nie NaN oder Ähnliches', () => { expect(walkText(play(() => 17, { gpu: () => NaN }))).not.toMatch(/NaN|Infinity|undefined/); });
});
describe('Was ruht, wird danach wieder wie zuvor', () => {
  it('Regler: gleicher Stand, auch mit Listen, Tabellen und eingebetteten Teilen', () => {
    const g = new Governor(true, 'medium', 'high'), p = new Pacer(); let t = 0; p.phone = p.steady = true; for (let i = 0; i < 400; i++) { g.frame(17, 4); p.step((t += 1000 / 120), 3); } g.enter('world'); const a = snapshot(g), b = snapshot(p); expect(same(a, snapshot(g))).toBe(true);
    for (let i = 0; i < 900; i++) { g.frame(40, 30); p.step((t += 40), 30); } expect(same(a, snapshot(g))).toBe(false); expect(same(b, snapshot(p))).toBe(false); restore(g, a); restore(p, b); expect(same(a, snapshot(g))).toBe(true); expect(same(b, snapshot(p))).toBe(true); expect(p.step(t + 8.3, 3), 'die Uhr lief weiter, es gibt keinen Sprung').toBeLessThan(0.02);
  });
  const context = () => {
    const sent: unknown[][] = [], log = (n: string) => (...a: unknown[]) => { sent.push([n, ...a]); }; let array: object | null = null, copy: object | null = null, tex: object | null = null; const store: Record<number, number> = { 4: 4 };
    const c = { ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, ARRAY_BUFFER_BINDING: 11, ELEMENT_ARRAY_BUFFER_BINDING: 12, UNIFORM_BUFFER_BINDING: 13, COPY_WRITE_BUFFER: 3, TEXTURE_2D: 21, TEXTURE_BINDING_2D: 22, UNPACK_ROW_LENGTH: 1, UNPACK_SKIP_PIXELS: 2, UNPACK_SKIP_ROWS: 3, UNPACK_ALIGNMENT: 4, UNPACK_FLIP_Y_WEBGL: 5, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 6,
      createBuffer: () => ({}), createTexture: () => ({}), isBuffer: () => true, isTexture: () => true, isContextLost: () => false, pixelStorei: (k: number, v: number) => { store[k] = v; }, getParameter: (k: number) => (k === 11 ? array : k === 22 ? tex : k < 10 ? store[k] ?? 0 : null), bindBuffer: (t: number, b: object | null) => { if (t === 1) array = b; else copy = b; }, bindTexture: (_: number, x: object | null) => { tex = x; }, bufferSubData: (...a: unknown[]) => { sent.push(['b', a[0] === 3 ? copy : array, ...a]); }, texSubImage2D: (...a: unknown[]) => { sent.push(['t', tex, store[1] ?? 0, ...a]); }, log };
    return { c, gl: c as unknown as WebGL2RenderingContext, sent };
  };
  it('Uploads: holt am Ende den neuesten Inhalt nach, lässt Neues immer durch und verschwindet spurlos', () => {
    const { c, gl, sent } = context(), own = c.bufferSubData, old = {}, hold = new UploadHold(gl), data = new Float32Array(64), bones = new Float32Array(16), t = {}; gl.bindBuffer(1, old); gl.bufferSubData(1, 0, data, 0, 4); expect(sent).toHaveLength(1);
    hold.set(true); gl.bufferSubData(1, 16, data, 4, 8); gl.bufferSubData(1, 80, data, 20, 4); gl.bindTexture(21, t); gl.pixelStorei(1, 7); for (let i = 0; i < 2; i++) gl.texSubImage2D(21, 0, 0, 1, 4, 1, 6408, 5126, bones); gl.pixelStorei(1, 0); expect(sent, 'zurückgehalten').toHaveLength(1); expect(hold.held).toBe(4);
    const fresh = gl.createBuffer(); gl.bindBuffer(1, fresh); gl.bufferSubData(1, 0, data, 0, 4); expect(sent, 'neuer Puffer geht durch').toHaveLength(2);
    hold.end(); expect(sent.slice(2)).toEqual([['b', old, 3, 16, data, 4, 20], ['t', t, 7, 21, 0, 0, 1, 4, 1, 6408, 5126, bones]]); expect(c.getParameter(11), 'Bindungen unverändert').toBe(fresh); expect(c.getParameter(22)).toBe(t); expect(c.getParameter(1)).toBe(0); expect(c.bufferSubData).toBe(own);
  });
  it('kleine Karte: zählt Bilder statt Striche und malt angehalten nichts', () => {
    let painted = 0; const done: string[] = [], g: Record<string, unknown> = {}; for (const k of ['clearRect', 'drawImage', 'fill', 'stroke']) g[k] = () => { done.push(k); }; const cv = { getContext: () => g } as unknown as HTMLCanvasElement, tap = new MapTap(() => painted++, () => cv), draw = () => { (g.clearRect as () => void)(); (g.fill as () => void)(); tap.frame(); };
    tap.look(); tap.look(); draw(); draw(); expect(painted).toBe(2); expect(done).toHaveLength(4); tap.hold = true; draw(); expect(painted).toBe(2); expect(done).toHaveLength(4); tap.hold = false; draw(); expect(painted).toBe(3);
  });
});
const world = (o: { foes?: [number, number][]; drops?: [number, number][]; wall?: boolean; rooms?: unknown[] } = {}) => {
  const W = 40, solid = new Uint8Array(W * W); if (o.wall) for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) if (Math.hypot(x + 0.5 - 20, z + 0.5 - 20) > 3) solid[z * W + x] = 1;
  const me = { id: 1, x: 20, z: 20, px: 20, pz: 20, facing: 0, radius: 0.45, team: 'heroes', kind: 'player', hp: 100, statuses: [], dead: false, downed: false } as unknown as Actor, foe = ([x, z]: [number, number], i: number) => ({ ...me, id: 50 + i, team: 'foes', kind: 'enemy', defId: 'lost', x, z }) as unknown as Actor;
  const s = { role: 'solo', localId: 1, map: { w: W, h: W, solid, props: [], rooms: o.rooms ?? [] }, state: { actors: [me, ...(o.foes ?? []).map(foe)], gates: [], interactables: [], pickups: (o.drops ?? []).map(([x, z]) => ({ x, z })), run: { phase: 'active', discovered: [], goal: null }, mood: { danger: 0 } } } as unknown as GameSession; return { s, me, app: { screen: 'game', session: s, alone: true, paused: false, social: { party: null } } as never };
};
describe('Weg der Figur', () => {
  it('findet freie Strecke, meidet Liegendes, unbetretene Räume und enge Stellen', () => {
    const free = world(); expect(findPath(free.s, free.me)).toMatchObject({ ax: 20, az: 20, bx: 20 }); const away = world({ drops: [[20, 25]] }), p = findPath(away.s, away.me)!; expect(Math.hypot(p.bx - 20, p.bz - 25)).toBeGreaterThan(4); expect(findPath(world({ wall: true }).s, free.me)).toBeNull();
    const room = world({ rooms: [{ id: 3, x: 20, z: 27, r: 3 }] }); expect(findPath(room.s, room.me)!.bz).toBeLessThan(25);
  });
  it('sagt höflich ab: Gegner, gemeinsames Spiel, kein Platz', () => {
    expect(refusal(world().app)).toBe(''); expect(refusal(world({ foes: [[28, 20]] }).app)).toContain('Gegner in der Nähe'.slice(0, 6)); expect(refusal(world({ wall: true }).app)).toContain('zu wenig Platz'); const w = world(); expect(refusal({ ...(w.app as object), alone: false } as never)).toContain('nur allein'); expect(refusal({ ...(w.app as object), session: null } as never)).toContain('braucht eine Karte');
  });
  it('läuft hin und zurück, bleibt auf dem Weg und endet am Anfang, auch wenn sie langsam ist', () => {
    for (const speed of [6, 2.5]) { const at = { x: 0, z: 0 }, pace = new Pace({ ax: 0, az: 0, bx: 0, bz: 7.1 }); let far = 0, t = 0, still = 0; const walk = (sec: number) => { for (const end = t + sec; t < end; t += 1 / 60) { const d = pace.steer(t, at); if (!d.x && !d.z) still++; at.x += (d.x * speed) / 60; at.z += (d.z * speed) / 60; far = Math.max(far, at.z); expect(Math.abs(at.x)).toBeLessThan(0.1); } };
      for (let i = 0; i < 4; i++) { pace.begin(t, 2.2, false); walk(2.2); expect(at.z, `Tempo ${speed}`).toBeLessThan(1.5); } expect(still).toBe(0); expect(far).toBeGreaterThan(2); pace.begin(t, 2.2, true); walk(0.5); expect(still).toBeGreaterThan(25); pace.goHome(); walk(1.5); expect(at.z).toBeLessThan(0.4); }
  });
});
describe('Stehen, Laufen und Kampf', () => {
  const counts = { programs: ['Nebel'], textures: 1, textureBytes: 0, vague: false, targets: 0, nets: 2, netBytes: 0, sends: 3, sendBytes: 3072, paints: 1, paintBytes: 1024, notes: [], away: new Map(), asleep: 0 };
  it('trennt die Zeit, zählt Strecke, Auslassungen und Auslöser', () => {
    let kind = ''; const m = new Motion({ counts, kind: () => kind } as never); let t = 0, x = 0; const run = (sec: number, speed: number, fight: boolean, ms: number, cpu = 3) => { for (const end = t + sec * 1000; t < end; ) { const px = x; x += (speed * ms) / 1000; t += ms; m.place(t, true, fight, { x, z: 0, px, pz: 0 }); m.wake(t); m.frame({ ms, cpu, goal: 1000 / 60, why: '', scale: 1 }); } };
    run(10, 0, false, 1000 / 60); run(10, 6, false, 1000 / 30); run(5, 6, true, 20); kind = 'neue Netze'; m.frame({ ms: 120, cpu: 100, goal: 16.7, why: 'Zeichnen 90', scale: 0.75 }); m.painted(); m.touch(false);
    const rows = new Map(m.text().map((l) => l.split('\t')).filter((l) => l.length === 4).map((l) => [l[0]!, l.slice(1)])), at = (k: string) => rows.get(k)!; expect(Number(at('Bilder/s')[0])).toBeCloseTo(60, -1); expect(Number(at('Bilder/s')[1])).toBeCloseTo(30, 0); expect(Number(at('ausgelassene Bilder')[1]!.split(' ')[0])).toBeCloseTo(50, -1); expect(Number(at('gelaufene Strecke m')[1])).toBeGreaterThan(52); expect(at('Wechsel: Schärfe / Takt')[2]).toBe('1 / 0'); expect(at('Grafik ms: Mitte / 95 %')[0]).toBe('nicht messbar');
    const text = m.text().join('\n'); expect(text).toContain('Stillstand ohne Rechenzeit (Browser oder Grafik)'); expect(text).toContain('1× neue Netze, Rechnen in Zeichnen'); expect(text).not.toMatch(/NaN|undefined/);
  });
  it('zählt nichts im Menü und während einer Probe', () => { const m = new Motion({ counts, kind: () => '' } as never); m.place(0, false, false, undefined); m.frame({ ms: 500, cpu: 1, goal: 16, why: '', scale: 1 }); m.touch(true); expect(m.text().find((l) => l.startsWith('Sekunden'))).toBe('Sekunden\t0\t0\t0'); });
  it('erkennt gleichmäßige 30 Weckrufe bei wenig Last als Bremse des Systems, schwere Last nicht', () => { const s = (ms: number) => { const q = new Spread(); for (let i = 0; i < 100; i++) q.add(ms + (i % 3)); return q; }; expect(throttle(s(33), 4, 9)).toContain('Stromsparmodus an oder Gerät zu warm'); expect(throttle(s(33), 4, 31)).toContain('aber auch die Last selbst'); expect(throttle(s(16), 4, 9)).toBe(''); expect(throttle(s(24), 4, 9)).toBe(''); });
  it('erkennt Wärme am 30-ms-Raster der Zeitgeber und trennt sie vom Stromsparmodus', () => { const late = (f: (i: number) => number) => { const q = new Spread(); for (let i = 0; i < 60; i++) q.add(f(i)); return q; }, grid = late((i) => i % 31), sixty = late(() => 16.7), thirty = late(() => 33.3); expect(timersHeld(grid, sixty)).toContain('zu warmem Gerät'); expect(timersHeld(grid, thirty)).toContain('im Stromsparmodus (dazu'); expect(timersHeld(late((i) => i % 6), sixty)).toBe(''); expect(timersHeld(new Spread(), sixty)).toBe(''); expect(timersHeld(late((i) => 14 + (i % 9)), sixty), 'das Zeichnen hält auf').toBe(''); });
  it('rechnet Auslassungen und Ursachen', () => { expect(skipped(33, 16.7)).toBe(1); expect(skipped(17, 16.7)).toBe(0); expect(skipped(50, 8.3)).toBe(5); expect(blame(80, 3, '', '')).toMatch(/^Stillstand/); expect(blame(80, 3, '', 'neue Programme')).toBe('neue Programme, ohne Rechenzeit'); expect(blame(80, 70, 'Zeichnen 60, Ton 2', '')).toBe('Rechnen in Zeichnen'); });
});

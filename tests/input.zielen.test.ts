/** Zielen mit dem Daumen, vom Finger bis zur Simulation: echte Eingabe und echte Welt, nur Leinwand und Knöpfe sind nachgebildet. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameSession, RenderApi } from '../src/contracts/app';
import type { ClassId, RegionId } from '../src/contracts/ids';
import { BTN, type Actor, type PlayerInput } from '../src/contracts/sim';
import { defaultSettings } from '../src/meta/profile';
import { Abilities } from '../src/sim/registry';
import type { World } from '../src/sim/World';
import { setupFor, world } from './helpers';

type Fn = (e: Record<string, unknown>) => void;
/** Kleinster Knoten, mit dem die Tasten auskommen */
class El {
  kids: El[] = []; l: Record<string, Fn[]> = {}; className = ''; innerHTML = ''; textContent = ''; dataset: Record<string, string> = {}; attrs: Record<string, string> = {}; parentElement = null;
  style: Record<string, unknown> = { setProperty(k: string, v: string) { (this as Record<string, unknown>)[k] = v; } };
  get classList() { const all = () => this.className.split(' ').filter(Boolean), set = (c: string[]) => { this.className = c.join(' '); }; return { contains: (c: string) => all().includes(c), add: (c: string) => { if (!all().includes(c)) set([...all(), c]); }, remove: (c: string) => set(all().filter((x) => x !== c)), toggle: (c: string, on: boolean) => set([...all().filter((x) => x !== c), ...(on ? [c] : [])]) }; }
  get lastElementChild() { return this.kids.at(-1); }
  appendChild(k: El) { this.kids.push(k); return k; } prepend(...k: El[]) { this.kids.unshift(...k); } setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener(t: string, f: Fn) { (this.l[t] ??= []).push(f); } fire(t: string, e: Record<string, unknown>) { for (const f of this.l[t] ?? []) f({ preventDefault() {}, stopPropagation() {}, pointerType: 'touch', timeStamp: now, ...e }); }
  setPointerCapture() {} contains() { return false; } getBoundingClientRect() { return { left: 0, top: 0, right: innerWidth, bottom: innerHeight }; }
  find(c: string): El | null { if (this.classList.contains(c)) return this; for (const k of this.kids) { const e = k.find?.(c); if (e) return e; } return null; } querySelector(s: string) { return this.find(s.slice(1)); }
}
let now = 1000; const YAW = Math.PI * 1.25, glass = { w: 852, h: 393 };

async function rig(cls: ClassId, weapon: string, region: RegionId = 'woods') {
  const win = new El(), canvas = new El(), ui = new El(), { w, p } = world({ cls, region, empty: true, setup: { ...setupFor(cls), weapon: weapon as never } });
  for (const [k, v] of Object.entries({ Node: El, HTMLElement: El, HTMLInputElement: class {}, HTMLTextAreaElement: class {}, HTMLSelectElement: class {}, innerWidth: glass.w, innerHeight: glass.h, scrollX: 0, scrollY: 0, matchMedia: () => ({ matches: true }), ResizeObserver: class { observe() {} }, requestAnimationFrame: () => 0, setTimeout: () => 0, addEventListener: (t: string, f: Fn) => win.addEventListener(t, f),
    window: { addEventListener: () => {}, setTimeout: () => 0 }, document: Object.assign(new El(), { createElement: () => new El(), createTextNode: () => new El(), hidden: false, activeElement: null, body: null, documentElement: new El() }), navigator: { getGamepads: () => [] } })) vi.stubGlobal(k, v);
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const { createInput } = await import('../src/input/Input'), input = createInput(canvas as never, ui as never), set = defaultSettings(); input.applySettings(set); input.setEnabled(true);
  for (const a of [...w.state.actors]) if (a !== p) w.removeActor(a.id); w.map.props.length = 0; w.map.solid.fill(0); w.map.fill.fill(0); p.x = p.px = w.map.w / 2; p.z = p.pz = w.map.h / 2; p.energy = 100; p.ult = 100;
  const s = { state: w.state, map: w.map, localId: p.id, alpha: 1, command() {} } as unknown as GameSession, r = { yaw: YAW, zoomCamera() {}, worldToScreen: () => ({ x: 0, y: 0, visible: false }), screenToGround: () => ({ x: 0, z: 0 }) } as unknown as RenderApi, casts: { id: string; aim: number; x: number; z: number }[] = []; let last: PlayerInput;
  const btn = (id: string) => ui.find('t-' + id)!, mid = (id: string): [number, number] => { const st = btn(id).style, n = (k: string) => parseFloat(String(st[k])); return [n('left') + n('width') / 2, n('top') + n('height') / 2]; }, at = new Map<number, [string, number, number]>();
  const finger = { down(n: number, id: string) { const [x, y] = mid(id); at.set(n, [id, x, y]); btn(id).fire('pointerdown', { pointerId: n, clientX: x, clientY: y }); }, drag(n: number, dx: number, dy: number) { const [id, x, y] = at.get(n)!; btn(id).fire('pointermove', { pointerId: n, clientX: x + dx, clientY: y + dy }); at.set(n, [id, x, y]); lastAt = [x + dx, y + dy]; }, up(n: number) { const [id, x, y] = at.get(n)!; btn(id).fire('pointerup', { pointerId: n, clientX: lastAt?.[0] ?? x, clientY: lastAt?.[1] ?? y }); lastAt = null; }, cancel(n: number) { btn(at.get(n)![0]).fire('pointercancel', { pointerId: n }); lastAt = null; } }; let lastAt: [number, number] | null = null;
  const pump = (ms: number) => { for (let t = 0; t < ms; t += 1000 / 60) { now += 1000 / 60; w.inputs.set(p.id, (last = input.sample(s, r))); w.step(); for (const e of w.drain()) if (e.type === 'cast' && e.actorId === p.id && e.phase === 'windup') casts.push({ id: e.ability, aim: p.action!.aim, x: p.action!.aimX, z: p.action!.aimZ }); } };
  pump(50); return { w, p, input, set, finger, pump, casts, canvas, ui, win, btn, mid, last: () => last };
}
/** Weltrichtung eines Zugs auf dem Glas (x nach rechts, y nach unten) */
const dirOf = (dx: number, dy: number) => { const c = Math.cos(YAW), s = Math.sin(YAW); return Math.atan2(s * -dy - c * dx, c * -dy + s * dx); }, apart = (a: number, b: number) => Math.abs(((a - b + Math.PI * 5) % (Math.PI * 2)) - Math.PI);
const foe = (w: World, p: Actor, dir: number, d: number) => { const e = w.spawnEnemy('training_dummy', p.x + Math.sin(dir) * d, p.z + Math.cos(dir) * d, {}); e.statuses = []; return e; };

beforeEach(() => { now = 1000; Object.assign(glass, { w: 852, h: 393 }); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Angriff durch Ziehen', () => {
  it('ist Standard, auch für Spielstände, die die Wahl noch nicht kennen', async () => { expect(defaultSettings().touch.attackAim ?? 'drag').toBe('drag'); const g = await rig('arcanist', 'staff'); g.finger.down(1, 'attack'); g.pump(100); expect(g.casts).toEqual([]); });
  it('zeigt beim Ziehen das Ziel und greift erst beim Loslassen in genau diese Richtung an, auch wenn näher ein Gegner steht', async () => {
    const g = await rig('arcanist', 'staff'), want = dirOf(-40, -30); foe(g.w, g.p, want + 2, 3); g.pump(50); g.finger.down(1, 'attack'); g.finger.drag(1, -40, -30); g.pump(500);
    expect(g.casts).toEqual([]); expect(g.input.aiming).toMatchObject({ ability: 'staff_l1', cancel: false }); expect(apart(g.input.aiming!.dir, want)).toBeLessThan(0.01); expect(g.input.aiming!.far).toBeCloseTo(11, 1);
    g.finger.up(1); g.pump(400); expect(g.input.aiming).toBeNull(); expect(g.casts.map((c) => c.id)).toEqual(['staff_l1']); expect(apart(g.casts[0]!.aim, want)).toBeLessThan(0.01);
  });
  it('Antippen zielt weiter von selbst auf den Gegner', async () => {
    const g = await rig('arcanist', 'staff'); foe(g.w, g.p, 2, 5); g.pump(50); g.finger.down(1, 'attack'); g.finger.drag(1, 6, 5); g.pump(80); g.finger.up(1); g.pump(300); expect(g.casts).toHaveLength(1); expect(apart(g.casts[0]!.aim, 2)).toBeLessThan(0.05);
  });
  it('zurück in die Mitte bricht ab: sichtbar und ohne Angriff; erneut hinaus zielt wieder', async () => {
    const g = await rig('guardian', 'hammer'); g.finger.down(1, 'attack'); g.finger.drag(1, -50, 0); g.pump(60); expect(g.btn('attack').classList.contains('cancel')).toBe(false); g.finger.drag(1, -5, 3); g.pump(60);
    expect(g.input.aiming!.cancel).toBe(true); expect(g.btn('attack').classList.contains('cancel')).toBe(true); expect(g.ui.find('t-aim')!.classList.contains('cancel')).toBe(true); g.pump(600); g.finger.up(1); g.pump(400); expect(g.casts).toEqual([]);
    g.finger.down(1, 'attack'); g.finger.drag(1, -50, 0); g.finger.drag(1, 0, 0); g.finger.drag(1, 0, -50); g.pump(60); g.finger.up(1); g.pump(300); expect(g.casts).toHaveLength(1); expect(apart(g.casts[0]!.aim, dirOf(0, -50))).toBeLessThan(0.01);
  });
  it('die Richtung gilt vom Helden aus, auch wenn er nach dem Loslassen weiterläuft', async () => {
    const g = await rig('guardian', 'greatsword'), [sx, sy] = [150, 290], c = (t: string, x: number, y: number) => g.canvas.fire(t, { pointerId: 9, clientX: x, clientY: y }); c('pointerdown', sx, sy); c('pointermove', sx, sy + 60); g.pump(200); const z0 = g.p.z, x0 = g.p.x;
    g.finger.down(1, 'attack'); g.finger.drag(1, -60, 0); g.pump(300); expect(Math.hypot(g.p.x - x0, g.p.z - z0), 'läuft beim Zielen').toBeGreaterThan(1); expect(Math.hypot(g.last().mx, g.last().mz)).toBeGreaterThan(0.9); expect(apart(Math.atan2(g.last().mx, g.last().mz), dirOf(0, 60))).toBeLessThan(0.01);
    g.finger.up(1); g.pump(60); g.finger.down(1, 'attack'); g.finger.drag(1, -60, 0); g.pump(30); g.finger.up(1); g.pump(900); expect(g.casts.map((q) => q.id)).toEqual(['greatsword_l1', 'greatsword_l2']); for (const q of g.casts) expect(apart(q.aim, dirOf(-60, 0))).toBeLessThan(0.02);
  });
  it('zeigt den nächsten Schlag der Kette', async () => { const g = await rig('guardian', 'greatsword'); for (const id of ['greatsword_l1', 'greatsword_l2', 'greatsword_l3']) { g.finger.down(1, 'attack'); g.finger.drag(1, -60, 0); g.pump(40); expect(g.input.aiming!.ability).toBe(id); g.finger.up(1); g.pump(Abilities.get(id).windup * 1000 + 300); } });
  it('weit hinausgezogen und gehalten greift fortlaufend an und folgt dem Daumen; Loslassen beendet es ohne Zugabe', async () => {
    const g = await rig('shade', 'shortsword'); g.finger.down(1, 'attack'); g.finger.drag(1, -110, 0); g.pump(200); expect(g.casts).toEqual([]); g.pump(1100); expect(g.casts.length).toBeGreaterThan(2); expect(new Set(g.casts.map((c) => c.id)).size, 'die Kette läuft weiter').toBeGreaterThan(1);
    g.finger.drag(1, 0, -110); const n = g.casts.length; g.pump(900); expect(g.casts.length).toBeGreaterThan(n); expect(apart(g.casts.at(-1)!.aim, dirOf(0, -110))).toBeLessThan(0.05); g.finger.up(1); const m = g.casts.length; g.pump(900); expect(g.casts.length - m).toBeLessThanOrEqual(1); expect(g.last().buttons & BTN.attack).toBe(0);
  });
  it('auch laufender Dauerangriff endet in der Mitte', async () => { const g = await rig('shade', 'shortsword'); g.finger.down(1, 'attack'); g.finger.drag(1, -110, 0); g.pump(700); g.finger.drag(1, 2, 2); g.pump(500); const n = g.casts.length; expect(n).toBeGreaterThan(0); g.pump(600); expect(g.casts.length).toBe(n); g.finger.up(1); g.pump(400); expect(g.casts.length).toBe(n); });
  it('stillhalten lädt den schweren Angriff: loslassen zielt von selbst, ziehen gibt die Richtung vor', async () => {
    const g = await rig('guardian', 'hammer'); foe(g.w, g.p, 1, 2.6); g.pump(50); g.finger.down(1, 'attack'); g.pump(400); expect(g.casts).toEqual([]); expect(g.btn('attack').classList.contains('full')).toBe(true); g.finger.up(1); g.pump(300); expect(g.casts.map((c) => c.id)).toEqual(['hammer_h']); expect(apart(g.casts[0]!.aim, 1)).toBeLessThan(0.05); g.pump(2500);
    const want = dirOf(-60, 20); g.finger.down(1, 'attack'); g.pump(400); g.finger.drag(1, -60, 20); g.pump(50); expect(g.input.aiming!.ability).toBe('hammer_h'); g.finger.up(1); g.pump(300); expect(g.casts.map((c) => c.id)).toEqual(['hammer_h', 'hammer_h']); expect(apart(g.casts[1]!.aim, want)).toBeLessThan(0.7 /* Nahkampfhilfe */);
  });
  it('hängt das Bild kurz nach dem Auflegen, wird aus schnellem Ziehen kein schwerer Angriff', async () => {
    const g = await rig('guardian', 'hammer'), [x, y] = g.mid('attack'), t = now; g.finger.down(1, 'attack'); now += 500; g.pump(10); g.btn('attack').fire('pointermove', { pointerId: 1, clientX: x - 60, clientY: y, timeStamp: t + 60 }); g.btn('attack').fire('pointerup', { pointerId: 1, clientX: x - 60, clientY: y, timeStamp: t + 90 }); g.pump(300); expect(g.casts.map((c) => c.id)).toEqual(['hammer_l1']);
  });
  it('ein gezielter schwerer Angriff geht nicht im laufenden Schlag unter', async () => { const g = await rig('guardian', 'hammer'); g.finger.down(1, 'attack'); g.pump(50); g.finger.up(1); g.pump(100); g.finger.down(1, 'attack'); g.pump(340); g.finger.drag(1, 0, 60); g.finger.up(1); g.pump(1500); expect(g.casts.map((c) => c.id)).toEqual(['hammer_l1', 'hammer_h']); expect(apart(g.casts[1]!.aim, dirOf(0, 60))).toBeLessThan(0.02); });
  it('schwere Bodenangriffe liegen so weit weg, wie der Daumen zieht', async () => {
    const g = await rig('arcanist', 'crystal'), far = async (d: number) => { g.finger.down(1, 'attack'); g.pump(400); g.finger.drag(1, -d, 0); g.pump(40); const f = g.input.aiming!.far; g.finger.up(1); g.pump(1600); const c = g.casts.at(-1)!; expect(c.id).toBe('crystal_h'); return f; }; const near = await far(40), wide = await far(300); expect(near).toBeLessThan(5); expect(wide).toBeCloseTo(10, 1);
  });
  it('„Angriff halten: Dauerangriff“ tauscht beides: still = dauernd, weit draußen = laden', async () => {
    const g = await rig('guardian', 'hammer'); g.set.touch.attackHold = 'repeat'; g.input.applySettings(g.set); g.finger.down(1, 'attack'); g.pump(1800); expect(g.casts.length).toBeGreaterThan(1); expect(g.casts.every((c) => /_l\d$/.test(c.id))).toBe(true); g.finger.up(1); g.pump(1500); const n = g.casts.length;
    g.finger.down(1, 'attack'); g.finger.drag(1, -110, 0); g.pump(600); expect(g.casts.length).toBe(n); g.finger.up(1); g.pump(400); expect(g.casts.at(-1)!.id).toBe('hammer_h'); expect(g.casts.length).toBe(n + 1);
  });
  it('„Tippen“ in den Einstellungen bringt die frühere Bedienung zurück', async () => {
    const g = await rig('guardian', 'hammer'); g.set.touch.attackAim = 'classic'; g.input.applySettings(g.set); g.finger.down(1, 'attack'); g.pump(60); expect(g.casts.map((c) => c.id)).toEqual(['hammer_l1']); g.finger.drag(1, -60, 0); g.pump(900); expect(g.input.aiming).toBeNull(); expect(g.casts[1]!.id).toBe('hammer_h'); g.finger.up(1); g.pump(1500); expect(g.casts).toHaveLength(2);
  });
});

describe('Fähigkeiten durch Ziehen', () => {
  it('Bodenfähigkeit: Abstand folgt der Ziehweite, höchstens die Reichweite, und bleibt am Boden liegen, während der Held läuft', async () => {
    const g = await rig('arcanist', 'staff'); g.p.setup!.abilities[2] = 'void_rift'; g.pump(30); g.finger.down(1, 'a3'); g.finger.drag(1, -36, 0); g.pump(30); const near = g.input.aiming!.far; g.finger.drag(1, -400, 0); g.pump(30); expect(near).toBeLessThan(6); expect(g.input.aiming!.far).toBeCloseTo(10, 1); const { x, z } = g.input.aiming!; g.finger.up(1); g.pump(300); expect(g.casts[0]).toMatchObject({ id: 'void_rift' }); expect(Math.hypot(g.casts[0]!.x - x, g.casts[0]!.z - z)).toBeLessThan(0.2);
  });
  it('Phasenschritt springt dorthin, wohin der Daumen zieht, auch im Lauf', async () => {
    const g = await rig('arcanist', 'staff'); g.p.setup!.abilities[0] = 'phase_step'; const c = (t: string, x: number, y: number) => g.canvas.fire(t, { pointerId: 9, clientX: x, clientY: y }); c('pointerdown', 150, 290); c('pointermove', 150, 350); g.pump(200); g.finger.down(1, 'a1'); g.finger.drag(1, -70, 0); g.pump(50); const x = g.p.x, z = g.p.z; g.finger.up(1); g.pump(260); expect(g.casts[0]!.id).toBe('phase_step'); expect(Math.hypot(g.p.x - x, g.p.z - z)).toBeGreaterThan(5); expect(apart(Math.atan2(g.p.x - x, g.p.z - z), dirOf(-70, 0))).toBeLessThan(0.2);
    g.pump(200); expect(apart(Math.atan2(g.last().mx, g.last().mz), dirOf(0, 60)), 'danach lenkt wieder der Joystick').toBeLessThan(0.01);
  });
  it('„Ferner Frost“ macht die Frostnova zielbar, ohne das Talent wirkt sie beim Auflegen', async () => {
    const g = await rig('arcanist', 'staff'); g.p.setup!.abilities[1] = 'frost_nova'; g.pump(30); g.finger.down(1, 'a2'); g.pump(60); expect(g.casts.map((c) => c.id)).toEqual(['frost_nova']); g.finger.up(1); g.pump(600); g.p.cooldowns = {}; (g.p.mem.fxv as Map<string, number>).set('a_nova_far', 1); g.p.energy = 100; g.pump(30); g.finger.down(1, 'a2'); g.pump(60); expect(g.casts).toHaveLength(1); g.finger.drag(1, -400, 0); g.pump(30); expect(g.input.aiming!.far).toBeCloseTo(9, 1); g.finger.up(1); g.pump(200); expect(g.casts).toHaveLength(2);
  });
});

describe('Störungen beim Zielen', () => {
  const start = async () => { const g = await rig('guardian', 'hammer'); g.finger.down(1, 'attack'); g.finger.drag(1, -110, 0); g.pump(100); expect(g.input.aiming).not.toBeNull(); return g; }, still = (g: Awaited<ReturnType<typeof rig>>) => { g.pump(600); expect(g.input.aiming).toBeNull(); expect(g.casts).toEqual([]); expect(g.last().buttons).toBe(0); };
  it('touchcancel (Finger verlässt den Bildschirm, Systemgeste): kein Angriff', async () => { const g = await start(); g.finger.cancel(1); still(g); });
  it('Fenster geht auf: kein Angriff, auch nicht beim späteren Loslassen', async () => { const g = await start(); g.input.setEnabled(false); expect(g.input.aiming).toBeNull(); g.finger.up(1); g.input.setEnabled(true); still(g); });
  it('Gerät wird gedreht: kein Angriff, danach zielt der nächste Finger richtig', async () => { const g = await start(); vi.stubGlobal('innerWidth', 393); vi.stubGlobal('innerHeight', 852); g.win.fire('resize', {}); g.finger.up(1); still(g); g.finger.down(2, 'attack'); g.finger.drag(2, 0, -60); g.pump(40); g.finger.up(2); g.pump(300); expect(g.casts).toHaveLength(1); expect(apart(g.casts[0]!.aim, dirOf(0, -60))).toBeLessThan(0.02); });
  it('Ausweichen mit einem weiteren Finger geht, während gezielt wird', async () => { const g = await start(); g.btn('dodge').fire('pointerdown', { pointerId: 5, clientX: 0, clientY: 0 }); g.pump(60); expect(g.p.action?.id).toBe('dodge'); });
  it('am Boden liegend wird nichts angezeigt', async () => { const g = await start(); g.p.downed = true; g.pump(20); expect(g.input.aiming).toBeNull(); });
});

describe('Zuflucht', () => {
  it('Richtung Kater und in ihrer Nähe zeigt die Anzeige, dass Loslassen nichts bewirkt, und es geschieht auch nichts', async () => {
    const g = await rig('arcanist', 'staff', 'hub'), dir = dirOf(-60, 0), cat = g.w.state.interactables.find((i) => i.kind === 'cat' && i.data.cat)!; expect(g.w.state.run.phase).toBe('hub'); g.w.state.interactables = [cat]; cat.x = g.p.x + Math.sin(dir) * 8; cat.z = g.p.z + Math.cos(dir) * 8;
    g.finger.down(1, 'attack'); g.finger.drag(1, -60, 0); g.pump(40); expect(g.input.aiming!.cancel).toBe(true); g.finger.up(1); g.pump(400); expect(g.casts).toEqual([]);
    g.finger.down(1, 'attack'); g.finger.drag(1, 60, 0); g.pump(40); expect(g.input.aiming!.cancel).toBe(false); g.finger.up(1); g.pump(400); expect(g.casts).toHaveLength(1); g.finger.down(1, 'a1'); g.finger.drag(1, 60, 0); g.pump(40); expect(g.input.aiming!.cancel, 'Fähigkeiten nur auf dem Trainingsplatz').toBe(true); g.finger.up(1); g.pump(400); expect(g.casts).toHaveLength(1);
  });
});

/** Die Tafel des Bossauftritts ist ausgeblendet, bevor Bossleiste und Ortstitel erscheinen: Oben angebracht läge sie sonst kurz auf beiden. */
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { INTRO_FADE } from '../src/ui/hud/logic';
import { Space } from '../src/ui/hud/space';
import '../src/sim/content';
import { Boons } from '../src/sim/registry';
import { Herald } from '../src/ui/hud/herald';
import type { HudFrame } from '../src/ui/hud/frame';
import type { BossIntro as Intro } from '../src/ui/hud/moments';
import { Prompt } from '../src/ui/hud/prompt';

class Node { }
const node = (): any => { const on = new Set<string>(); return Object.assign(new Node(), { on, style: {}, textContent: '', animate() {}, classList: { contains: (k: string) => on.has(k), toggle: (k: string, v: boolean) => (v ? on.add(k) : on.delete(k)), add: (k: string) => on.add(k), remove: (k: string) => on.delete(k) }, setAttribute() {}, addEventListener() {}, append() {}, replaceChildren() {}, cloneNode: () => node(), offsetWidth: 200, offsetHeight: 70, appendChild() {}, set className(_: string) {} }); };
let BossIntro: typeof Intro, Titles: any, Feed: any, Barks: any, pill: { left: number; top: number; width: number; height: number; bottom: number } | null = null;
beforeAll(async () => { vi.stubGlobal('Node', Node); vi.stubGlobal('Element', Node); vi.stubGlobal('document', { createElement: node, createTextNode: (t: string) => t, documentElement: {}, querySelector: () => (pill ? { getBoundingClientRect: () => pill } : null) }); vi.stubGlobal('addEventListener', () => {}); ({ BossIntro, Titles } = await import('../src/ui/hud/moments')); ({ Feed } = await import('../src/ui/hud/feed')); ({ Barks } = await import('../src/ui/hud/barks')); });
afterAll(() => { vi.unstubAllGlobals(); });
it('blendet innerhalb ihrer eigenen Zeit aus', () => { const css = readFileSync('src/ui/styles/hud.css', 'utf8'), sec = Number(/\.intro\{[^}]*transition:opacity (\.?[\d.]+)s/.exec(css)![1]); expect(sec).toBeGreaterThan(0); expect(INTRO_FADE).toBeGreaterThanOrEqual(sec); });
/** Bild 852 × 393, Held in der Mitte, Boss oben; die Tafel steht oben oder unten */
function placed(at: typeof pill, bossY: number) {
  pill = at;  const intro = new BossIntro() as any, high = () => intro.el.on.has('at-top'); intro.band.getBoundingClientRect = () => (high() ? { left: 170, right: 560, top: 20, bottom: 66 } : { left: 170, right: 560, top: 325, bottom: 372 });
  const actor = (y: number) => ({ id: y, x: 0, y: 0, z: y, px: 0, pz: y, scale: 1, state: {}, radius: 0.5, stats: { maxHp: 1 } }), boss = actor(bossY), me = actor(200);
  const f = { dt: 0.1, busy: false, boss, eye: me, me, s: { alpha: 1, state: { actors: [] } }, cam: { at: (_x: number, y: number, z: number, p: any) => Object.assign(p ?? {}, { x: 426, y: z - y * 20, visible: true }) } } as unknown as HudFrame;
  intro.event({ type: 'bossIntro', bossId: 'mill_warden' }); intro.frame(f); return high();
}
it('deckt weder den Boss noch die Taste zum Ansprechen zu', () => {
  expect(placed(null, 60)).toBe(false); expect(placed({ left: 350, top: 330, width: 200, height: 48, bottom: 378 }, 60)).toBe(true); expect(placed(null, 350)).toBe(true);
});
it('meldet „Alle Gegner besiegt“ nicht, solange ein Zwischengegner steht oder gerade antritt', () => {
  const says = new Herald<any>(), t = new Titles({ says }), cleared = { type: 'room', roomId: 1, what: 'cleared' }, f = (boss: unknown) => ({ busy: false, boss, s: { map: { rooms: [] } } }), boss = { hp: 10, dead: false, downed: false };
  t.event(cleared, f(boss)); expect(says.waiting).toHaveLength(0); t.event(cleared, f({ ...boss, dead: true })); expect(says.waiting).toHaveLength(1);
  t.event({ type: 'midboss', midboss: 'raven_hunter', what: 'intro' }, f(null)); expect(says.waiting).toHaveLength(0);
});
it('Funde, die neben den Joystick rücken, gehen auch dort unter die Meldung', () => {
  const feed = new Feed({}, 3) as any, box = { left: 10, right: 210, top: 110, bottom: 140 }; feed.el = { style: {}, getBoundingClientRect: () => box }; feed.rows = [{ el: { style: {}, offsetHeight: 30, getBoundingClientRect: () => box } }];
  feed.trim({ rects: [{ x0: 240, y0: 90, x1: 560, y1: 130, text: true }], discs: [{ x: 60, y: 170, r: 52 }], thumbs: [{ x0: 0, x1: 130, y0: 118, y1: 283 }], talk: null, w: 852, h: 283, safe: { l: 0, r: 0, t: 0, b: 0 } });
  expect(feed.dx).toBeGreaterThan(40); expect(box.top + feed.dy).toBeGreaterThanOrEqual(130);
});
it('neben dem Joystick endet die Spalte der Funde vor dem unteren Bildrand', () => {
  const feed = new Feed({}, 3) as any, box = { left: 210, right: 360, top: 100, bottom: 260 }, row = () => ({ rank: 1, t: 0, el: { style: {}, offsetHeight: 60, classList: { add() {} }, remove() {}, getBoundingClientRect: () => ({ ...box, bottom: 160 }) } }); feed.el = { style: {}, getBoundingClientRect: () => box }; feed.rows = [row(), row(), row()];
  feed.trim({ rects: [], discs: [], thumbs: [{ x0: 0, x1: 130, y0: 150, y1: 283 }], talk: null, w: 852, h: 283, safe: { l: 0, r: 0, t: 0, b: 21 } }); expect(feed.rows).toHaveLength(2);
});
it('letzte Worte machen dem Nachruf sofort Platz und blenden daneben neu ein', () => {
  const barks = new Barks({ phone: true }) as any, space = new Space(); space.w = 852; space.h = 393; const at = (x: number, y: number) => ({ id: 7, name: 'Der Kettenmeister', team: 'foes', x, y: 0, z: y, px: x, pz: y, scale: 1, midboss: { phase: 2 }, hp: 0, dead: true, radius: 0.5, stats: { maxHp: 1 }, state: {} }), a = at(400, 200);
  const f = { dt: 1 / 30, now: 1, busy: false, stage: false, veiled: false, boss: a, eye: a, me: { id: 1 }, party: [], byId: new Map([[7, a]]), space, s: { alpha: 1, state: { actors: [a], run: {} } }, cam: { at: (x: number, y: number, z: number, p: any) => Object.assign(p ?? {}, { x, y: z - y * 20, visible: true }) } } as any;
  barks.event({ type: 'bark', actorId: 7, text: 'Vielleicht verbrennt sie uns ja gar nicht.' }, f); const c = barks.list[0]; c.w = 200; c.h = 70; for (let i = 0; i < 20; i++) { space.begin(); barks.frame(f); } expect(c.at.seen).toBe(1);
  const title = { x0: c.x - 140, x1: c.x + 140, y0: c.y - 50, y1: c.y + 10, text: true }, over = () => title.x0 < c.x + c.w / 2 && title.x1 > c.x - c.w / 2 && title.y0 < c.y && title.y1 > c.y - c.h; expect(over()).toBe(true);
  space.rects.push(title); f.stage = true; for (let i = 0; i < 3; i++) { space.begin(); barks.frame(f); expect(over() && c.at.seen > 0.3).toBe(false); } for (let i = 0; i < 20; i++) { space.begin(); barks.frame(f); } expect(over()).toBe(false); expect(c.at.seen).toBe(1);
});
it('kehren die Worte eines Bosses von der Leiste zu ihm zurück, tragen sie wieder Tafel und Namen', () => {
  const barks = new Barks({ phone: true }) as any, space = new Space(); space.w = 852; space.h = 393; const a = { id: 7, name: 'Imke, die Flößerin', team: 'foes', x: 420, y: 0, z: 240, px: 420, pz: 240, scale: 1, midboss: { phase: 1 }, hp: 5, dead: false, radius: 0.5, stats: { maxHp: 9 }, state: {} };
  const f = { dt: 1 / 30, now: 1, busy: false, stage: false, veiled: false, boss: a, eye: a, me: { id: 1 }, party: [], byId: new Map([[7, a]]), space, s: { alpha: 1, state: { actors: [a], run: {} } }, cam: { at: (x: number, y: number, z: number, p: any) => Object.assign(p ?? {}, { x, y: z - y * 20, visible: true }) } } as any;
  barks.event({ type: 'bark', actorId: 7, text: 'Ich bin Imke, die Flößerin. Eins gehört mir, und das ist jetzt mein Anker!' }, f); const c = barks.list[0], box = () => { c.w = 200; c.h = 70; }, run = (n: number) => { for (let i = 0; i < n; i++) { space.begin(); box(); barks.frame(f); } };
  barks.dock(c, true); expect(c.docked).toBe(true); c.bar = null; run(3); expect(c.at.seen).toBeGreaterThan(0); expect(c.docked).toBe(false);
});
it('kein Ruf bleibt unter dem Tastenschild liegen', () => {
  const space = new Space(), sign = new Prompt({ app: { settings: { keys: { interact: 'KeyG' } } }, input: { device: 'mouse' } } as any) as any; space.w = 1280; space.h = 720; sign.w = 180; sign.ht = 36; sign.said = 'Arzneiregal umstoßen'; for (const e of [sign.el, sign.ring]) e.style.setProperty = () => {}; sign.thing = { x: 600, z: 400, state: 0, hold: 1, prompt: 'Arzneiregal umstoßen', progress: 0 };
  const cam = { at: (x: number, y: number, z: number, p: any) => Object.assign(p ?? {}, { x, y: z - y * 20, visible: true }) }; space.begin(); sign.frame({ touch: false, party: [], me: { x: 600, z: 410, id: 1 }, space, cam, s: { state: { run: { phase: 'active' }, actors: [] } } });
  expect(space.clash(660, 380, 220, 70, [])).toBe(2); expect(space.clash(900, 200, 220, 70, [])).toBe(0);
});
it('ein Segen mit zwei Rängen steht einmal bei den Funden', () => {
  const feed = new Feed({}, 3) as any, f = { me: { id: 1 }, now: 1, space: {} }; for (const rank of [1, 2]) feed.event({ type: 'boon', playerId: 1, boon: { id: Boons.all()[0]!.id, rank } }, f); expect(feed.rows).toHaveLength(1);
});
it('der Hinweis steht über der Aktionstaste, auch wenn sie bei großer Schrift zweizeilig ist', () => {
  const css = readFileSync('src/ui/styles/hud.css', 'utf8'); expect(css).toContain('.pilled .hint{bottom:calc(var(--sb)*.6 + 20px + var(--pill-h,50px))}'); expect(readFileSync('src/ui/hud/hud.ts', 'utf8')).toMatch(/setVar\(el, '--pill-h', `\$\{tall\}px`\)/);
});
it('taucht der Gejagte ohne zweiten Auftritt wieder auf, entfällt eine wartende Siegesmeldung', () => {
  const says = new Herald<any>(), t = new Titles({ says }) as any, boss = { hp: 10, dead: false, downed: false }, f = (b: unknown) => ({ busy: false, boss: b, s: { map: { rooms: [] } } });
  says.push({ key: 'Warnung', rank: 2, hold: 4, least: 3, wait: 40 }); t.event({ type: 'room', roomId: 1, what: 'cleared' }, f(null)); t.face(f(null)); expect(says.waiting).toHaveLength(2);
  t.face(f(boss)); expect(says.waiting.map((n: any) => n.key)).toEqual(['Warnung']);
  t.face(f({ ...boss, dead: true })); t.event({ type: 'room', roomId: 1, what: 'cleared' }, f({ ...boss, dead: true })); t.face(f({ ...boss, dead: true })); expect(says.waiting).toHaveLength(2);
});
it('ist ein Boss besiegt, entfallen die Hinweise zu seinem Kampf; Warnungen und Neues bleiben', () => {
  const says = new Herald<any>(), t = new Titles({ says } as never), f = { busy: false, s: { map: { rooms: [] } } } as never, say = (key: string, tone: string, rank: 1 | 2) => says.push({ key, rank, hold: 5, least: 3, wait: 40, world: true, tone, make: () => null });
  say('Vorsicht!', 'bad', 2); say('Seine Axt steckt fest', 'info', 1); for (let i = 0; i < 20; i++) says.step(0.1); say('Runa hört euch zu', 'info', 1);
  t.event({ type: 'death', actorId: 2, killerId: 1, kind: 'enemy', defId: 'wreck_bosun', x: 0, z: 0, elite: false, boss: true }, f); expect(says.current?.key).toBe('Vorsicht!'); expect(says.waiting.map((n) => n.key)).toEqual(['Runa hört euch zu']);
});
it('steht ein großer Titel, wird der Platz vor dem nächsten Bild neu gemessen: Die letzten Worte eines Gejagten kennen ihn sofort', () => {
  const root = { classList: { contains: () => false } }, says = new Herald<any>(), t = new Titles({ says, root }) as any, space = new Space(), f = { dt: 0.1, boss: null, me: {}, s: { state: { run: {} } }, space };
  t.settle = () => { space.stale = false; /* beim Einpassen misst der Titel ohne sich selbst */ return true; }; t.show('fallen', 3.2, 4); t.frame(f); expect(says.current).not.toBeNull(); expect(space.stale).toBe(true);
});
it('findet ein Boss nur vor dem eigenen Helden Platz, rücken seine Worte nach einer Sekunde lesbar unter die Leisten', () => {
  const barks = new Barks({ phone: true }) as any, space = new Space(); space.w = 852; space.h = 283; const a = { id: 7, name: 'Der Kettenschmied', team: 'foes', x: 420, y: 0, z: 200, px: 420, pz: 200, scale: 1, midboss: { phase: 1 }, hp: 5, dead: false, radius: 0.5, stats: { maxHp: 9 }, state: {} };
  const f = { dt: 1 / 30, now: 1, busy: false, stage: false, veiled: false, boss: a, eye: a, me: { id: 1 }, party: [], byId: new Map([[7, a]]), space, s: { alpha: 1, state: { actors: [a], run: {} } }, cam: { at: (x: number, y: number, z: number, p: any) => Object.assign(p ?? {}, { x, y: z - y * 20, visible: true }) } } as any;
  barks.event({ type: 'bark', actorId: 7, text: 'Ich bin der Kettenschmied. Jedes Glied, das die Sonne sprengt, schmiede ich neu.' }, f); const c = barks.list[0], run = (n: number) => { for (let i = 0; i < n; i++) { space.begin(); space.own = { x: 426, y: 283, w: 852, h: 283 }; c.w = 200; c.h = 70; barks.frame(f); } };
  run(25); expect(c.at.thin).toBeLessThan(0.5); expect(c.bar).toBeNull(); run(30); expect(c.docked).toBe(true); expect(c.lit).toBe(1);
});

import { describe, expect, it } from 'vitest';
import { World } from '../src/sim/World';
import { resolveAt, solidAt } from '../src/sim/movement';
import { act } from './world.bot';
import { setupFor, spec } from './helpers';
import { PARTS, Tape, print, timeText } from '../src/editor/modules/recorder/tape';
import { Watcher, valueAt } from '../src/editor/modules/recorder/watch';
import { Guards, isMissing } from '../src/editor/modules/recorder/guards';
import { OUTSIDE, within } from '../src/editor/modules/recorder/deck';
import { Recorder } from '../src/editor/modules/states/game/trace';
import { type SimPack, putSim } from '../src/editor/modules/states/game/sim';
import { readFile, reportHtml } from '../src/editor/modules/recorder/report';

const seed = (w: World) => (w.rng as unknown as { s: number }).s, made = { build: 'x', browser: 'b', screen: 's', gpu: 'g', at: 0 };
const fresh = () => { const w = new World(spec('woods', 9)), p = w.addPlayer(setupFor('guardian')); w.addCompanion(p.id, 'c_healer', 1); w.drain(); return { w, p }; };
function record(ticks: number) {
  const { w, p } = fresh(), tape = new Tape({ start: { place: 'run', region: 'woods', seed: 9 }, spec: w.state.spec, profile: null, project: {}, hero: { id: p.id, name: p.name, cls: 'guardian', level: 1 } }, made), feel = { touch: (a: typeof p) => (resolveAt(w.map, [], a.x, a.z, a.radius + 0.03).hit ? ('wall' as const) : null) }, watch = new Watcher(tape, p.id, feel), skip = new Set<number>();
  tape.begin(w.state, seed(w)); w.spawnEnemy('lost', p.x + 6, p.z, { level: 1, roomId: 0 }); w.drain(); tape.tools.push({ t: 1, id: 'entity.spawn', args: ['lost', p.x + 6, null, p.z] });
  for (let i = 0; i < ticks; i++) {
    act(w, p, true, false, false, skip); if (i === 200) { w.command(p.id, { cmd: 'ping', x: p.x, z: p.z }); tape.orders.push({ t: 201, c: { cmd: 'ping', x: p.x, z: p.z } }); }
    w.step(); tape.step(w.inputs.get(p.id)!, w.state, seed(w)); watch.look(w.state, w.inputs.get(p.id)!, w.drain());
  }
  return { w, p, tape };
}
function replay(tape: Tape, spoil?: (w: World, t: number) => void): number {
  const { w, p } = fresh(), first = tape.tools[0]!; expect(tape.differs(0, w.state, seed(w))).toEqual([]); w.spawnEnemy('lost', first.args[1] as number, first.args[3] as number, { level: 1, roomId: 0 });
  for (let t = 1; t <= tape.ticks; t++) { for (const o of within(tape.orders, t)) w.command(p.id, o.c); spoil?.(w, t); w.inputs.set(p.id, tape.input(t)); w.step(); w.drain(); if (tape.differs(t, w.state, seed(w)).length) return t; } return 0;
}
const run = record(2400);

describe('Band', () => {
  it('spielt einen Kampf Schritt für Schritt gleich nach, auch nach Sichern und Laden', () => { expect(replay(run.tape)).toBe(0); const file = JSON.parse(JSON.stringify(run.tape.toFile())), back = Tape.fromFile(file); expect(back.ticks).toBe(2400); expect(replay(back)).toBe(0); expect(back.toFile()).toEqual(file); });
  it('nennt den ersten Schritt, der abweicht, und den Bereich', () => { expect(replay(run.tape, (w, t) => { if (t === 500) w.players[0]!.x += 0.001; })).toBe(500); const { w } = fresh(); const a: number[] = [], b: number[] = []; print(w.state, 1, a, 0); w.state.interactables[0]!.state = 2; print(w.state, 1, b, 0); expect(PARTS.filter((_p, i) => a[i] !== b[i])).toEqual(['Objekte und Auftrag']); });
  it('schreibt auf, was geschah', () => { const kinds = new Set(run.tape.events.map((e) => e.k)); for (const k of ['input', 'move', 'anim', 'ai', 'game']) expect(kinds, k).toContain(k); expect(run.tape.events.some((e) => /nimmt .* ins Ziel/.test(e.text))).toBe(true); expect(run.tape.frames).toHaveLength(400); expect(run.tape.frameAt(601)!.t).toBe(600); });
  it('vergisst Altes, aber keine Eingaben', () => { const t = Tape.fromFile(run.tape.toFile()); t.forget(1800); expect(t.from).toBe(1800); expect(t.events.every((e) => e.t >= 1800)).toBe(true); expect(replay(t)).toBe(0); expect(t.toFile(2000).events.every((e) => e.t >= 2000)).toBe(true); });
  it('spult zurück und nimmt von dort weiter auf', () => { const t = Tape.fromFile(run.tape.toFile()); t.rewind(900); expect(t.ticks).toBe(900); expect(t.events.every((e) => e.t <= 900)).toBe(true); expect(replay(t)).toBe(0); });
  it('weist Beschädigtes ab', () => { const f = () => JSON.parse(JSON.stringify(run.tape.toFile())); expect(() => Tape.fromFile(null)).toThrow(); expect(() => Tape.fromFile({ ...f(), format: 2 })).toThrow(/neueren/); const short = f(); short.inputs.pop(); expect(() => Tape.fromFile(short)).toThrow(/Eingaben/); const broken = f(); broken.inputs[0][1] = 'x'; expect(() => Tape.fromFile(broken)).toThrow(/beschädigt/); expect(() => Tape.fromFile({ ...f(), prints: '' })).toThrow(/Prüfwerte/); });
  it('steckt im Fehlerbericht und kommt daraus zurück', () => { const f = run.tape.toFile(); f.name = '</script><b>x'; f.marks = [{ t: 10, why: 'fault', text: 'a < b', stack: 'at </script>' }]; f.logs = []; const html = reportHtml(f); expect(html).not.toContain('<b>x'); expect(html.match(/<\/script>/g)).toHaveLength(1); expect(readFile(html)).toEqual(f); expect(() => readFile('Unsinn')).toThrow(/keine lesbare/); });
  it('kostet im Schritt fast nichts und bleibt klein', () => { expect(JSON.stringify(run.tape.toFile()).length).toBeLessThan(1_500_000); expect(timeText(3930)).toBe('1:05,5'); });
});
it('liest Werte über Pfade', () => { const { w, p } = run; expect(valueAt(w.state, p, 'player.hp')).toBe(p.hp); expect(valueAt(w.state, p, 'run.phase')).toBe(w.state.run.phase); expect(valueAt(w.state, p, `actors.${p.id}.name`)).toBe(p.name); expect(valueAt(w.state, p, 'gibt.es.nicht')).toBeUndefined(); });
describe('Wächter', () => {
  const guard = () => { const got: string[] = [], g = new Guards((id) => void got.push(id)); return { got, g }; };
  const body = (w: World) => ({ buried: (a: { x: number; z: number }) => (a.x < 0 || a.z < 0 || a.x > w.map.w || a.z > w.map.h ? ('outside' as const) : solidAt(w.map, a.x, a.z) ? ('wall' as const) : null) });
  it('schweigen in einem gewöhnlichen Kampf', () => { const { w, p } = fresh(), { got, g } = guard(), skip = new Set<number>(); for (let i = 0; i < 3600; i++) { act(w, p, true, false, false, skip); w.step(); w.drain(); if (i % 12 === 0) g.look(w.state, body(w)); } expect(got).toEqual([]); });
  it('finden Figuren in der Wand, außerhalb, mit ungültigen Zahlen und stehende Gegner', () => {
    const { w, p } = fresh(), { got, g } = guard(), i = w.map.solid.findIndex((v) => v === 1), wall = { x: (i % w.map.w) + 0.5, z: Math.floor(i / w.map.w) + 0.5 }, e = w.spawnEnemy('lost', p.x + 3, p.z, { roomId: 0 }); const look = (n: number) => { for (let k = 0; k < n; k++) { w.state.tick += 12; g.look(w.state, body(w)); } };
    const at = { x: p.x, z: p.z }; Object.assign(p, wall); look(4); expect(got).toEqual([]); look(1); expect(got).toEqual(['wall']); Object.assign(p, at); look(1); p.x = -5; look(1); expect(got).toContain('outside'); Object.assign(p, at); p.hp = NaN; look(1); expect(got).toContain('nan'); p.hp = 10; e.mem.alert = true; e.action = null; look(70); expect(got.filter((x) => x === 'still')).toHaveLength(1);
  });
  it('erkennen fehlende Dateien an der Meldung', () => { for (const t of ['Audio fehlt: a.mp3 Error', 'Klang fehlt im Verzeichnis: x', 'Modelldatei a passt nicht, es bleibt', 'Datei fehlt: http://x/y.png']) expect(isMissing(t), t).toBe(true); expect(isMissing('Alles gut')).toBe(false); });
});
describe('Eingriffe von Hand', () => {
  it('stehen als Stand im Band und laufen nach, auch aus einer Datei und mitten im Kampf', () => {
    const { w, p } = fresh(), rec = new Recorder(w), tape = new Tape({ start: { place: 'run', region: 'woods', seed: 9 }, spec: w.state.spec, profile: null, project: {}, hero: { id: p.id, name: p.name, cls: 'guardian', level: 1 } }, made), skip = new Set<number>(); tape.begin(w.state, seed(w));
    for (let t = 1; t <= 900; t++) {
      if (t === 40) for (const x of [3, 5]) w.spawnEnemy('lost', p.x + x, p.z, { level: 1, roomId: 0 }); if (t === 300) { p.hp = 77; p.stats.moveSpeed = 9; } if (t === 450) { const foe = w.state.actors.find((a) => a.kind === 'enemy' && !a.dead)!; foe.x = foe.px = p.x + 2; foe.z = foe.pz = p.z; }
      act(w, p, true, false, false, skip); rec.before(); if (rec.patch) tape.patches.push({ t, sim: structuredClone(rec.patch) }); w.step(); rec.after(); tape.step(w.inputs.get(p.id)!, w.state, seed(w)); w.drain();
    }
    expect(tape.patches.map((x) => x.t)).toEqual(expect.arrayContaining([40, 300, 450]));
    const back = Tape.fromFile(JSON.parse(JSON.stringify(tape.toFile()))), again = fresh(), off: number[] = [];
    for (let t = 1; t <= back.ticks; t++) { const cut = within(back.patches, t)[0]; if (cut) putSim(again.w, cut.sim as SimPack); again.w.inputs.set(again.p.id, back.input(t)); again.w.step(); again.w.drain(); if (back.differs(t, again.w.state, seed(again.w)).length) off.push(t); }
    expect(off).toEqual([]); expect(again.w.actor(p.id)!.stats.moveSpeed).toBe(9);
  });
  it('kommen aus einer beschädigten Datei nicht in die Welt', () => { const { w, p } = fresh(), tape = new Tape({ start: { place: 'hub' }, spec: w.state.spec, profile: null, project: {}, hero: { id: p.id, name: '', cls: 'guardian', level: 1 } }, made); tape.begin(w.state, 1); const f = { ...tape.toFile(), patches: [{ t: 1 }, { t: 2, sim: 5 }, { t: 3, sim: { graph: {} } }, null] }; expect(Tape.fromFile(f).patches).toEqual([]); });
});
describe('Wiederholte Befehle', () => {
  it('fassen nur die Welt an, nie Gesichertes oder die Bedienung', () => {
    for (const id of ['state.save1', 'state.quickSave', 'state.restore', 'save.create', 'save.delete', 'project.save', 'tests.run', 'recorder.catch', 'player.teleportTool', 'window.open']) expect(OUTSIDE.test(id), id).toBe(true);
    for (const id of ['player.teleport', 'player.teleportTo', 'player.setHealth', 'entity.spawn', 'combat.defeatAll', 'quest.complete', 'ability.setBoon', 'thing.use', 'gameplay.reset']) expect(OUTSIDE.test(id), id).toBe(false);
  });
});

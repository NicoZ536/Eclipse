/** Eigene Spiele: Jede Vorlage lässt sich allein mit Eingaben eines Spielers bis zum Ende spielen, mit denselben Karten und Blaupausen wie im Editor. */
import { describe, expect, it } from 'vitest';
import { runGame } from '../src/pack/game/blueprints';
import { OWN_NODES } from '../src/pack/game/nodes';
import { type Body, OwnWorld, type PlayerIn, noInput } from '../src/pack/game/world';
import { shape as controls } from '../src/pack/shape/controls';
import { type GameData, shape } from '../src/pack/shape/game';
import { compileGame } from '../src/pack/shape/game/cards';
import { TEMPLATES, templateById } from '../src/pack/shape/game/templates';
import { shape as menus } from '../src/pack/shape/menus';
import { checkScript } from '../src/pack/shape/scripts';
import { stateOf } from '../src/pack/scripting/state';

const world = (id: string, players = 1, change?: (g: GameData) => void): OwnWorld => { const g = structuredClone(templateById(id)!.make('Probe').game); change?.(g); const w = new OwnWorld(shape.check(g), players, 7); runGame(w, w.game); return w; };
const dead = (w: OwnWorld) => Object.entries(stateOf(w as never).state).filter(([, s]) => s.dead).map(([k, s]) => `${k}: ${s.dead}`);
/** Prüfspieler: läuft auf ein Ziel zu und drückt, was man ihm sagt */
class Bot {
  t = 0; constructor(readonly w: OwnWorld) {} get me(): Body { return this.w.heroes[0]!; }
  step(i: Partial<PlayerIn> = {}) { this.w.inputs = [{ ...noInput(), ...i }]; this.w.step(); this.t++; }
  /** false = nicht angekommen */
  go(x: number, z: number, o: { near?: number; max?: number; jump?: (b: Body) => boolean; stop?: () => boolean; also?: () => Partial<PlayerIn> } = {}): boolean { for (let n = 0; n < (o.max ?? 900); n++) { const b = this.me, dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz); if (l < (o.near ?? 0.3)) return true; if (o.stop?.() || this.w.phase !== 'play') return true; const j = o.jump?.(b); this.step({ mx: dx / Math.max(l, 0.4), mz: dz / Math.max(l, 0.4), ...(j ? { down: ['jump'] } : {}), ...o.also?.() }); } return false; }
  /** Schritt für Schritt nach eigenem Kopf, bis das Spiel zu Ende ist */ play(turn: () => Partial<PlayerIn>, max: number) { for (let n = 0; n < max && this.w.phase === 'play'; n++) this.step(turn()); }
  wait(done: () => boolean, max = 3000): boolean { for (let n = 0; n < max; n++) { if (done()) return true; this.step(); } return done(); }
}

describe('Vorlagen', () => {
  it('bestehen ihre eigene Prüfung unverändert und benutzen nur Bausteine, die es gibt', () => {
    for (const t of TEMPLATES) {
      const s = t.make('Probe'); expect(shape.check(structuredClone(s.game)), t.id).toEqual(s.game); expect(menus.check(structuredClone(s.menus)), t.id).toEqual(s.menus); expect(controls.check(structuredClone(s.controls)), t.id).toEqual(s.controls);
      for (const c of compileGame(s.game)) { expect(checkScript(structuredClone(c)), c.name).toEqual(c); for (const n of c.nodes) { const d = OWN_NODES.get(n.type); expect(d, `${c.name}: ${n.type}`).toBeDefined(); for (const k of Object.keys(n.values ?? {})) expect(d!.in.some((p) => p.id === k), `${c.name}: ${n.type}.${k}`).toBe(true); } for (const w of c.wires) { const a = c.nodes.find((n) => n.id === w.a)!, b = c.nodes.find((n) => n.id === w.b)!; expect(OWN_NODES.get(a.type)!.out.some((p) => p.id === w.ap), `${c.name}: ${a.type}.${w.ap}`).toBe(true); expect(OWN_NODES.get(b.type)!.in.some((p) => p.id === w.bp), `${c.name}: ${b.type}.${w.bp}`).toBe(true); } }
    }
  });
  it('Leer: Die Figur läuft und bleibt am Rand stehen', () => { const b = new Bot(world('leer')); b.go(40, 0, { max: 300 }); expect(b.me.x).toBeCloseTo(12 - 0.4, 1); expect(b.w.phase).toBe('play'); });
  it('Sammelspiel: alle Münzen, gewonnen, Restzeit gemerkt', () => {
    const b = new Bot(world('sammeln')); for (const [x, z] of [[0, -7], [5, -7], [10, -7], [10, 0], [10, 7], [5, 7], [0, 7], [-5, 7], [-10, 7], [-10, 0], [-10, -7], [-5, -7]] as const) for (let k = 0; k < 4 && b.w.phase === 'play' && b.w.state.actors.some((a) => a.thing === 'x_muenze' && !a.dead && Math.hypot(a.x - x, a.z - z) < 0.5); k++) b.go(x, z, { max: 400 });
    b.wait(() => b.w.phase !== 'play', 30); expect([b.w.phase, b.w.get('punkte')], JSON.stringify(b.w.values)).toEqual(['won', 12]); b.wait(() => false, 10); expect(Number(b.w.get('restzeit'))).toBeGreaterThan(10); expect(b.w.keep()).toEqual({ restzeit: b.w.get('restzeit') }); expect(dead(b.w)).toEqual([]);
  });
  it('Sammelspiel: Wer wartet, verliert, wenn die Zeit um ist', () => { const b = new Bot(world('sammeln')); b.wait(() => b.w.phase !== 'play', 60 * 62); expect(b.w.phase).toBe('lost'); expect(b.w.verdict).toBe('Die Zeit ist um'); });
  it('Action: beide Felder geräumt', () => {
    const b = new Bot(world('action')); let n = 0;
    b.play(() => { const f = b.w.state.actors.filter((a) => a.team === 'foes' && !a.dead).sort((p, q) => Math.hypot(p.x - b.me.x, p.z - b.me.z) - Math.hypot(q.x - b.me.x, q.z - b.me.z))[0]; if (f && !b.me.dead) { const dx = f.x - b.me.x, dz = f.z - b.me.z, l = Math.hypot(dx, dz) || 1, hit = l < 1.9 && ++n % 24 === 0; return { mx: l > 1.5 ? dx / l : 0, mz: l > 1.5 ? dz / l : 0, aim: { x: f.x, z: f.z }, ...(hit ? { down: ['attack'] } : {}) }; } return {}; }, 60 * 90);
    expect([b.w.phase, b.w.level.id], JSON.stringify([b.w.values, dead(b.w)])).toEqual(['won', 'halle']); b.wait(() => false, 5); expect(Number(b.w.get('punkte'))).toBeGreaterThanOrEqual(130); expect(b.w.get('bestwert')).toBe(b.w.get('punkte'));
  });
  it('Hindernislauf: beide Strecken bis zur Fahne, mit Sprüngen, Platte und Feder', () => {
    const b = new Bot(world('lauf')), w = b.w, solid = (x: number, y: number) => w.state.actors.some((a) => a.solid && Math.abs(a.x - x) < a.w / 2 && a.y + a.h <= y + 0.2 && a.y + a.h > y - 1.2), spike = (x: number, y: number) => w.state.actors.some((a) => a.thing === 'x_stacheln' && Math.abs(a.x - x) < a.w / 2 + 0.3 && Math.abs(a.y - y) < 1); let last = 0;
    b.play(() => { const m = b.me, goal = w.level.id === 'strecke2' ? 29.5 : 99, up = w.state.time - last > 0.28 && ((m.ground >= 0 && (!solid(m.x + 0.9, m.y) || spike(m.x + 1.1, m.y))) || (m.ground < 0 && m.vy < 0 && m.hops < 2 && !w.state.actors.some((a) => a.solid && Math.abs(a.x - m.x) < a.w / 2 && a.y + a.h <= m.y + 0.3 && a.y + a.h > m.y - 2.5))); if (up) last = w.state.time; const p = w.state.actors.find((a) => a.thing === 'x_platte'); const hold = !!p && m.ground >= 0 && m.x > 15 && m.x < 16.2 && p.x > 18.5; return { mx: hold ? 0 : Math.sign(goal - m.x), ...(up && !hold ? { down: ['jump'] } : {}) }; }, 60 * 120);
    expect([w.phase, w.level.id], JSON.stringify([w.values, b.me.x, dead(w)])).toEqual(['won', 'strecke2']); expect(Number(w.get('zeit'))).toBeGreaterThan(5);
  });
  it('Rätselraum: Kiste auf die Platte, Hebel, Schlüssel, Tür', () => {
    const b = new Bot(world('raetsel')), w = b.w, open = (id: string) => w.itemBody(id)!.open; expect(open('tor1')).toBe(false);
    b.go(0, 5); b.go(6, 5, { stop: () => open('tor1') }); expect(open('tor1'), 'Kiste liegt auf der Platte').toBe(true); b.go(0, 5); b.go(0, -8); b.wait(() => w.level.id === 'raum2', 20); expect(w.level.id).toBe('raum2');
    b.go(-5.6, 7); b.step({ down: ['use'] }); b.wait(() => open('tor2'), 10); expect(open('tor2')).toBe(true); b.go(0, 5); b.go(0, -1); b.go(7, -1); b.wait(() => w.get('schluessel') === 1, 10); expect(w.get('schluessel')).toBe(1); b.go(0, -1); b.go(0, -8); b.wait(() => w.phase !== 'play', 30); expect([w.phase, w.get('schluessel')]).toEqual(['won', 0]); expect(dead(w)).toEqual([]);
  });
  it('Turmverteidigung: Ohne Türme fällt die Burg, mit Türmen hält sie', () => {
    const idle = new Bot(world('turm')); idle.wait(() => idle.w.phase !== 'play', 60 * 60); expect(idle.w.phase).toBe('lost');
    const b = new Bot(world('turm')), w = b.w, sites = [[-1.5, -1], [2.5, 1.2], [-7, -3.5], [7.5, 1.5], [-1.5, 6.5], [8, -6.5]] as const; let i = 0;
    for (let guard = 0; guard < 400 && w.phase === 'play'; guard++) { if (i < sites.length && Number(w.get('gold')) >= 20) { const [x, z] = sites[i]!; b.go(x, z, { near: 1.2, max: 600 }); b.step({ down: ['use'] }); b.wait(() => false, 4); i++; } else b.wait(() => false, 60); }
    expect([w.phase, w.get('runde')], JSON.stringify([w.values, dead(w)])).toEqual(['won', 5]); expect(w.state.actors.filter((a) => a.thing === 'x_turm').length).toBeGreaterThan(2);
  });
  it('gleiche Eingaben ergeben gleiche Welten, auch zu zweit', () => { const run = () => { const w = world('action', 2); for (let n = 0; n < 900; n++) { w.inputs = [{ ...noInput(), mx: Math.sin(n / 40), mz: -0.5, down: n % 30 === 0 ? ['attack'] : [] }, { ...noInput(), mx: -Math.sin(n / 50), mz: -0.4 }]; w.step(); } return w.digest(); }; expect(run()).toBe(run()); });
});

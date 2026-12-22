/** Hirsch, Wächter, Orakel: jede Aktion hat eigene Bewegung und eigenes Effektrezept, der Schlag sitzt im aktiven Fenster. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import { Abilities, Enemies } from '../src/sim/registry';
import type { Actor } from '../src/contracts/sim';
import { qualityFor } from '../src/render/quality';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { Forms } from '../src/render/fx/forms';
import { BOSSES_A, bossCast, bossDown, bossIntro, bossPhase, bossStagger, hasBossRecipe } from '../src/render/fx/recipes/bossesA';
import { Stage } from '../src/render/fx/recipes/util';

const abilities = BOSSES_A.flatMap((b) => Enemies.get(b).abilities.map((id) => [b, id] as const));
const EXTRA = ['intro', 'phase', 'stagger'];
const actor = (boss: string, id = '', phase = 3) => { const d = id ? Abilities.get(id) : null; return { ...IDLE_ACTOR, id: 1, kind: 'enemy', defId: boss, team: 'foes', stats: { maxHp: 100 }, hp: 100, statuses: [], boss: { id: boss, phase, phases: 3, transition: 0 }, action: d ? { id, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 5, targetId: 0, hit: 0 } : null } as unknown as Actor; };

describe('Bosse A: Bewegung', () => {
  it('jede Aktion samt Auftritt, Phasenwechsel und Taumeln hat eine eigene Bewegung, keine zwei sind gleich', () => {
    for (const b of BOSSES_A) {
      const mv = figureModel(b, null, 1).moves!, ids = [...Enemies.get(b).abilities, ...EXTRA]; expect(ids.filter((i) => !mv[i]), b).toEqual([]);
      const forms = ids.map((i) => JSON.stringify(mv[i]!.k)); expect(new Set(forms).size, b).toBe(ids.length); for (const i of ids) expect(mv[i]!.k.length, `${b}/${i}`).toBeGreaterThanOrEqual(4);
    }
  });
  // Nahschläge: die schnellste Bewegung von Waffe, Händen und Kopf liegt am Treffer, davor steht eine ruhige Vorspannung
  const strikes = abilities.filter(([, id]) => { const d = Abilities.get(id); return (d.hits ?? []).length > 0 && d.active < 0.5 && d.windup > 0.4; });
  it('es gibt Schläge zu prüfen', () => expect(strikes.length).toBeGreaterThanOrEqual(8));
  it.each(strikes)('%s %s: der Schlag fällt auf den Trefferzeitpunkt', (boss, id) => {
    const d = Abilities.get(id), a = actor(boss, id), f = createFigure(a, qualityFor('medium')), v = new THREE.Vector3(), last = new Map<string, THREE.Vector3>(), S = ['weaponTip', 'hand', 'offhand', 'head'] as const, end = d.windup + d.active, dt = 1 / 120; let best = 0, at = 0;
    const idle = { ...a, action: null } as Actor; for (let i = 0; i < 60; i++) f.update(idle, dt, null);
    a.anim = { clip: d.anim, t: 0, dur: end + d.recover, seq: 7 } as Actor['anim'];
    for (let t = 0; t < end + d.recover * 0.5; t += dt) { a.anim.t = t; a.action!.t = t; a.action!.phase = t < d.windup ? 'windup' : t < end ? 'active' : 'recover'; f.update(a, dt, null); let sum = 0; for (const s of S) { f.socket(s, v); const l = last.get(s); if (l) sum = Math.max(sum, l.distanceTo(v)); last.set(s, v.clone()); } if (t > 0.15 && sum > best) { best = sum; at = t; } }
    f.dispose(); expect(best / dt, 'Schlagtempo m/s').toBeGreaterThan(6); expect(at, 'nicht zu früh').toBeGreaterThan(d.windup - 0.1); expect(at, 'nicht zu spät').toBeLessThan(end + 0.03);
  });
});

/** Werkzeugkasten, der nur mitzählt */
function counter() {
  let n = 0; const forms = new Forms(() => 0), any = (): unknown => new Proxy(() => {}, { get: (_t, p) => (p === Symbol.toPrimitive ? () => 0 : p === 'heightAt' ? () => 0 : p === 'figure' ? () => null : p === 'state' ? undefined : any()), apply: () => { n++; return 0; } });
  const kit = new Proxy({}, { get: (_t, p) => (p === 'forms' ? forms : any()) }), st = new Stage(kit as never); return { st, forms, count: () => n + forms.count, zero: () => { n = 0; forms.clear(); } };
}
describe('Bosse A: Effekte', () => {
  it('jede Aktion hat ein Rezept, das beim Ausholen oder beim Treffer zeichnet', () => {
    expect(abilities.filter(([, id]) => !hasBossRecipe(id))).toEqual([]);
    for (const [boss, id] of abilities) { const c = counter(), a = actor(boss, id); c.st.s = { state: { actors: [a], zones: [], run: { bossId: 1 } } } as never; for (const ph of ['windup', 'active'] as const) { bossCast(c.st, a, id, ph); for (let i = 0; i < 90; i++) c.st.update(1 / 30); } expect(c.count(), `${boss}/${id}`).toBeGreaterThanOrEqual(2); expect(c.forms.count).toBeLessThanOrEqual(c.forms.cap); }
  });
  it('Auftritt, Phasenwechsel, Taumeln und Tod sind eigene Szenen, fremde Bosse bleiben unberührt', () => {
    for (const boss of BOSSES_A) for (const [n, run] of [['Auftritt', (s: Stage, a: Actor) => bossIntro(s, a)], ['Phase', (s: Stage, a: Actor) => bossPhase(s, a, 2)], ['Taumeln', (s: Stage, a: Actor) => bossStagger(s, a)], ['Tod', (s: Stage, a: Actor) => bossDown(s, a.defId, 0, 0, a.scale)]] as const) {
      const c = counter(), a = actor(boss); a.anim = { ...a.anim, dur: 3 }; if (n === 'Taumeln') a.action = { id: 'stagger', phase: 'recover', t: 0, windup: 0, active: 0, recover: 3 } as Actor['action']; c.st.s = { state: { actors: [a], zones: [], run: { bossId: 1 } } } as never; expect(run(c.st, a), `${boss} ${n}`).toBe(true); for (let i = 0; i < 90; i++) c.st.update(1 / 30); expect(c.count(), `${boss} ${n}`).toBeGreaterThan(5);
    }
    const c = counter(); expect(bossIntro(c.st, actor('ash_tyrant')) || bossDown(c.st, 'eclipse_heart', 0, 0, 1)).toBe(false);
  });
  it('der Vorrat großer Formen ist begrenzt, läuft leer und hält Helden frei', () => {
    const f = new Forms(() => 0), drawn: number[] = []; for (let i = 0; i < 400; i++) f.add({ kind: 'swath', x: 0, z: 0, w: 3, h: 1, pal: 'spirit', life: 1 }); expect(f.count).toBe(f.cap);
    const run = (hero: boolean) => { f.clear(); f.add({ kind: 'swath', x: 0, z: 0, w: 3, h: 1, pal: 'spirit', life: 1 }); f.spare(hero ? [{ kind: 'player', dead: false, x: 0.5, z: 0 }] : []); drawn.length = 0; f.update(0.4, (_k, _x, _y, _z, _w, h, _s, al) => drawn.push(h, al), () => {}); return [...drawn]; };
    const free = run(false), near = run(true); expect(near[0]!).toBeLessThan(free[0]! * 0.6); expect(near[1]!).toBeLessThan(free[1]! * 0.5); f.update(2, () => {}, () => {}); expect(f.count).toBe(0);
  });
});

/** Farbsätze für gleiche Klassen: Satz 0 unverändert, alle Sätze am selben Netz und Programm, Farben auseinanderzuhalten – auch bei Farbfehlsichtigkeit. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import '../src/data/classes';
import { CLASS_IDS, CLASS_WEAPONS, type ClassId } from '../src/contracts/ids';
import { Classes } from '../src/sim/registry';
import { MATE_COLORS } from '../src/data/mates';
import { HERO_TINTS, tintOf } from '../src/data/tints';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { tintColor } from '../src/render/figures/core/sculpt';
import { qualityFor } from '../src/render/quality';
import { readParty } from '../src/ui/core/party';

const hero = (id: string, tint?: Actor['tint'], armorTier = 2) => ({ ...IDLE_ACTOR, kind: 'player', team: 'heroes', defId: id, stats: { maxHp: 1 }, look: { weapon: CLASS_WEAPONS[id as 'shade'][0], armorTier, weaponTier: 2, tint: '#5a3fa0' }, ...(tint === undefined ? {} : { tint }) }) as unknown as Actor;
const figure = (a: Actor) => { const f = createFigure(a, qualityFor('medium')) as RiggedFigure; f.update(a, 1 / 60, null); return f; }, state = (f: RiggedFigure) => JSON.stringify([f.mat.u.uTint.value.getHexString(), f.mat.u.uDye.value.map((v) => v.w)]);

/** Machado 2009, volle Ausprägung, auf linearem Licht */
const EYES = { normal: [1, 0, 0, 0, 1, 0, 0, 0, 1], protan: [0.152, 1.053, -0.205, 0.115, 0.786, 0.099, -0.004, -0.048, 1.052], deutan: [0.367, 0.861, -0.228, 0.28, 0.673, 0.047, -0.012, 0.043, 0.969], tritan: [1.256, -0.077, -0.179, -0.078, 0.931, 0.148, 0.005, 0.691, 0.304] } as const;
/** Abstand in CIELAB */
function apart(p: THREE.Color, q: THREE.Color, m: readonly number[]): number {
  const lab = (c: THREE.Color) => { const [r, g, b] = [0, 3, 6].map((i) => Math.max(0, m[i]! * c.r + m[i + 1]! * c.g + m[i + 2]! * c.b)) as [number, number, number], f = (x: number) => (x > 0.00886 ? Math.cbrt(x) : 7.787 * x + 16 / 116), x = f((0.4125 * r + 0.3576 * g + 0.1804 * b) / 0.9505), y = f(0.2127 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9503 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)] as const; };
  const a = lab(p), b = lab(q); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
const CLOAK0 = (id: string) => Classes.get(id as ClassId).color;

describe('Farbsätze', () => {
  for (const id of CLASS_IDS) {
    it(`${id}: Satz 0 und fehlende Angabe lassen alles, wie es ist`, () => { const a = figure(hero(id)), b = figure(hero(id, 0)); expect(state(b)).toBe(state(a)); expect(a.mat.u.uDye.value.every((v) => v.w === 0)).toBe(true); expect(a.mat.u.uTint.value.getHexString()).toBe(tintColor('#5a3fa0').getHexString()); });
    it(`${id}: vier Sätze teilen Netz und Programm und lassen sich im Lauf wechseln`, () => {
      const figs = ([0, 1, 2, 3] as const).map((t) => figure(hero(id, t))); expect(new Set(figs.map((f) => f.mesh.geometry)).size).toBe(1); expect(new Set(figs.map((f) => f.mat.material.customProgramCacheKey())).size).toBe(1); expect(new Set(figs.map(state)).size).toBe(4);
      const f = figs[0]!, before = state(f); f.update(hero(id, 2), 1 / 60, null); expect(state(f)).toBe(state(figs[2]!)); f.update(hero(id), 1 / 60, null); expect(state(f)).toBe(before); for (const x of figs) x.dispose();
    });
    it(`${id}: bessere Ausrüstung ändert den Satz nicht`, () => { expect(state(figure(hero(id, 1, 0)))).toBe(state(figure(hero(id, 1, 5)))); });
    it(`${id}: Umhänge und Ringe unterscheiden sich für jedes Auge`, () => {
      const cloaks = [tintColor(CLOAK0(id)), ...HERO_TINTS[id].map((t) => new THREE.Color(t.cloak))], badges = HERO_TINTS[id].map((t) => new THREE.Color(t.badge)), rings = [...MATE_COLORS, '#ffd58a', '#ff2f14'].map((c) => new THREE.Color(c));
      for (const [eye, m] of Object.entries(EYES)) { for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) expect(apart(cloaks[i]!, cloaks[j]!, m), `Umhang ${j}/${i}, ${eye}`).toBeGreaterThan(14); for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) expect(apart(badges[i]!, badges[j]!, m), `Ring ${j + 1}/${i + 1}, ${eye}`).toBeGreaterThan(14); }
      for (const b of badges) for (const r of rings) expect(apart(b, r, EYES.normal)).toBeGreaterThan(20);
    });
  }
  it('Anzeige trägt die Farbe der Figur, sonst die des Platzes', () => {
    const l = [hero('shade', 0), hero('shade', 1), hero('arcanist')].map((a, i) => ({ ...a, id: i + 1 })), g = readParty(l, 1, null); expect(g.map((m) => m.color)).toEqual([HERO_TINTS.shade[0].badge, MATE_COLORS[1]]);
  });
  it('fremde Werte und Begleiter bleiben ohne Farbsatz', () => { expect(tintOf('shade', 7)).toBeNull(); expect(tintOf('c_guardian', 1)).toBeNull(); expect(tintOf('shade', undefined)).toBeNull(); });
});

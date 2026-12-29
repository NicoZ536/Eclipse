/** Regeln, die den Karten nach dem Bau den letzten Schliff geben (gen/trim, firm, shore, regions/free_kit): was sich an fertigen Karten messen lässt. */
import { buildField, slim } from '../src/render/environment/field';
import { describe, expect, it } from 'vitest';
import './helpers';
import { GROUND, SOLID, type RegionId } from '../src/contracts/ids';
import type { LevelMap, PropPlacement } from '../src/contracts/sim';
import { bodiesOf } from '../src/sim/colliders';
import { propSpot, type Spot } from '../src/sim/world/gen/outline';
import { generateLevel } from '../src/sim/world/generator';
import { questCases, regionCases } from './overlap.maps';

const HERE: RegionId[] = ['woods', 'valtheris', 'undercity', 'sanctum', 'mistsea', 'skychain'];
/** Je Gebiet zwei freie Karten und jeder sechste Auftrag */
const cases = [...regionCases([3, 21], HERE), ...questCases(7).filter((c) => HERE.includes(c.spec.regionId)).filter((_, i) => i % 6 === 0)];
let built: { name: string; m: LevelMap }[] | undefined; const maps = () => (built ??= cases.map((c) => ({ name: c.name, m: generateLevel(c.spec) })));
/** Mitten der Zellen, mit denen ein Umriss den Boden berührt */
const feet = (s: Spot) => { const c = Math.cos(s.rot) * s.scale, n = Math.sin(s.rot) * s.scale, S = s.shape, out: [number, number][] = []; for (let i = 0; i < S.bits.length; i++) if (S.bits[i]! & 1) out.push([s.x + S.xs[i]! * c + S.zs[i]! * n, s.z + S.zs[i]! * c - S.xs[i]! * n]); return out; };
const at = (p: { kind: string; x: number; z: number }) => `${p.kind} ${p.x.toFixed(1)},${p.z.toFixed(1)}`, cell = (m: LevelMap, x: number, z: number) => Math.floor(z) * m.w + Math.floor(x);
const open = (m: LevelMap, p: PropPlacement) => !p.hidden && !m.solid[cell(m, p.x, p.z)];

describe('Kartenregeln', () => {
  it('was fest aussieht, hält auch auf: Holzstapel, Säcke, Boote, Festtafeln', () => {
    let solid = 0; const air: string[] = [];
    for (const { name, m } of maps()) for (const p of m.props) if (open(m, p) && /^(woodpile|sacks|blocks|boat|easel|feast)$/.test(p.kind)) { if (bodiesOf(p).length) solid++; else air.push(`${name}: ${at(p)}`); }
    /* Ohne Körper bleibt nur, was sonst einen Weg sperrte */ expect(solid).toBeGreaterThan(40); expect(air.length / (air.length + solid), air.join('\n')).toBeLessThan(0.25);
  }, 240000);
  it('nichts Festes hängt zu mehr als einem guten Viertel über einem Abbruch', () => {
    const bad: string[] = []; let seen = 0;
    for (const { name, m } of maps()) for (const p of m.props) {
      if (p.hidden || p.collide <= 0 || /^(chain_link|bridge_rail|jetty|boat|rail_track|lamp_line|bunting|cloth_line|laundry|nets|rift|great_nail|cargo_basket)$/.test(p.kind) || m.interactables.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3)) continue;
      const s = propSpot(p, true); if (!s) continue; const q = feet(s), over = (x: number, z: number) => { const i = cell(m, x, z); return !!m.solid[i] && m.fill[i] === SOLID.void; }, n = q.filter(([x, z]) => over(x, z) && over(x + 0.15, z) && over(x - 0.15, z) && over(x, z + 0.15) && over(x, z - 0.15)).length; seen++;
      if (q.length && n / q.length > 0.27) bad.push(`${name}: ${at(p)} ${((n / q.length) * 100).toFixed(0)} %`);
    }
    expect(seen).toBeGreaterThan(1000); expect(bad).toEqual([]);
  }, 240000);
  it('Beete, Bottiche und Betten stehen nie im Flachwasser, Brunnen nie quer auf dessen Kante', () => {
    const bad: string[] = []; let seen = 0;
    for (const { name, m } of maps()) if (m.regionId !== 'skychain' && m.regionId !== 'sanctum') for (const p of m.props) {
      if (!open(m, p) || !/^(well|flower_bed|bath_tub|bunk|haystack|loom|bookshelf|hearth)$/.test(p.kind)) continue; seen++;
      const q = feet(propSpot(p)!), wet = q.filter(([x, z]) => { const i = cell(m, x, z); return !m.solid[i] && m.ground[i] === GROUND.shallow; }).length; if (p.kind === 'well' ? wet > 0 && wet < q.length * 0.88 : wet) bad.push(`${name}: ${at(p)}`);
    }
    expect(seen).toBeGreaterThan(40); expect(bad).toEqual([]);
  }, 240000);
  it('Zäune, Kisten, Fässer und Tafeln stehen an Land, und es bleiben keine Pfützenreste', () => {
    const bad: string[] = [], crumbs: string[] = []; let seen = 0, things = 0, wetThings = 0;
    const dry = regionCases([1, 5, 9], ['ashlands', 'citadel', 'frostcrown', 'lightsands', 'morningland']).map((c) => ({ name: c.name, m: generateLevel(c.spec) }));
    for (const { name, m } of [...maps(), ...dry]) {
      if (m.regionId === 'sanctum' || m.regionId === 'mistsea') continue; const wet = (x: number, z: number) => { const i = cell(m, x, z); return !m.solid[i] && m.ground[i] === GROUND.shallow; };
      for (const p of m.props) if (open(m, p) && /^(fence|crate|barrel|urn|table|sacks|garden_bench)$/.test(p.kind) && !m.interactables.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3)) { seen++; if (feet(propSpot(p)!).some(([x, z]) => wet(x, z))) bad.push(`${name}: ${at(p)}`); }
      for (const i of m.interactables) if ((i.kind === 'lore' || i.kind === 'breakable') && !i.data.event) { things++; if (wet(i.x, i.z)) wetThings++; }
      const done = new Uint8Array(m.ground.length), pool = (i: number) => m.ground[i] === GROUND.shallow && !m.solid[i];
      for (let s = 0; s < done.length; s++) { if (done[s] || !pool(s)) continue; const part = [s]; let lake = false; done[s] = 1; for (let k = 0; k < part.length; k++) for (const d of [1, -1, m.w, -m.w]) { const j = part[k]! + d; if (m.solid[j] && m.fill[j] === SOLID.water) lake = true; if (!done[j] && pool(j)) { done[j] = 1; part.push(j); } } if (part.length < 7 && !lake) crumbs.push(`${name}: ${s % m.w},${Math.floor(s / m.w)} ${part.length} Felder`); }
    }
    expect(seen).toBeGreaterThan(300); expect(bad).toEqual([]); expect(crumbs).toEqual([]); /* Mitten in einem weiten Becken gibt es keine trockene Stelle in der Nähe */ expect(wetThings / things).toBeLessThan(0.02);
  }, 240000);
  it('Feuer und Lager der Jagd brennen nie im Wasser', () => {
    const bad: string[] = []; let seen = 0;
    for (const c of questCases(11).filter((o) => /^(hunt|sanctum|woods)_/.test(o.name))) { const m = generateLevel(c.spec); for (const i of m.interactables) if (i.kind === 'campfire' || i.kind === 'hunt_camp') { seen++; if (open(m, i as never) && m.ground[cell(m, i.x, i.z)] === GROUND.shallow) bad.push(`${c.name}: ${i.kind} ${i.x.toFixed(1)},${i.z.toFixed(1)}`); } }
    expect(seen).toBeGreaterThan(15); expect(bad).toEqual([]);
  }, 60000);
  it('schmale Kanäle behalten ihr Bett: Ihr Grund liegt überall unter dem Wasserspiegel', () => {
    const m = generateLevel(questCases(11).find((c) => c.name.startsWith('sanctum_oracle@'))!.spec), f = buildField(m), lane = slim(m.w, m.h, (i) => !!m.solid[i] && f.near[i] === SOLID.water), bad: string[] = []; let seen = 0;
    lane.forEach((v, i) => { if (!v) return; seen++; const x = (i % m.w) + 0.5, z = Math.floor(i / m.w) + 0.5; if (f.heightAt(x, z) > -0.3) bad.push(`${x},${z}`); }); expect(seen).toBeGreaterThan(60); expect(bad).toEqual([]);
  });
  it('Gleise brechen nicht: Zwei Stücke in einer Flucht liegen nie knapp nebeneinander', () => {
    const bad: string[] = []; let pairs = 0;
    for (const { name, m } of maps().concat(questCases(7).filter((c) => /^(chain_rivets|doors_links|ash_pay)@/.test(c.name)).map((c) => ({ name: c.name, m: generateLevel(c.spec) })))) {
      const r = m.props.filter((p) => p.kind === 'rail_track' && p.scale > 0.1);
      for (let i = 1; i < r.length; i++) { const a = r[i - 1]!, b = r[i]!, dx = b.x - a.x, dz = b.z - a.z, c = Math.cos(a.rot), s = Math.sin(a.rot); if (Math.abs(Math.sin(a.rot - b.rot)) > 0.03 || Math.abs(dx * s + dz * c) > 5) continue; pairs++; const side = Math.abs(dx * c - dz * s); if (side > 0.25 && side < 1.6) bad.push(`${name}: ${at(b)} ${side.toFixed(2)} m daneben`); }
    }
    expect(pairs).toBeGreaterThan(10); expect(bad).toEqual([]);
  }, 240000);
  it('freie Karten: Wo ein Bogen den Ort trägt, ist seine Öffnung frei', () => {
    const bad: string[] = []; let seen = 0;
    for (const c of regionCases([1, 2, 3, 4, 5, 6, 7, 13, 15, 20], ['valtheris'])) { const m = generateLevel(c.spec);
      for (const a of m.props) if (a.kind === 'arch' && a.scale === 1.1 && open(m, a)) { seen++; for (const p of m.props) if (p !== a && !p.hidden && p.collide > 0.3 && Math.hypot(p.x - a.x, p.z - a.z) < 1.1) bad.push(`${c.name}: ${at(p)}`); } }
    expect(seen).toBeGreaterThan(5); expect(bad).toEqual([]);
  }, 240000);
});

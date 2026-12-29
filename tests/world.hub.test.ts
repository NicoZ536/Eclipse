import { describe, expect, it, vi } from 'vitest';
import { spec, setupFor, run } from './helpers';
import { BUILDING_IDS, GROUND, SOLID } from '../src/contracts/ids';
import type { BuildingId } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { SITES, TRAILS, mouth } from '../src/sim/world/gen/hub_sites';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { CAT_SPOTS } from '../src/sim/world/cats';
import { SIGN_SPOT } from '../src/data/keepsake';
import * as talk from '../src/sim/world/talk';
import { NPCS as FOLK } from '../src/data/npcs';
import { storyOf } from '../src/sim/world/api';
import { use } from '../src/sim/world/interactables';

const hubSpec = (levels: number | Partial<Record<BuildingId, number>>, seed = 7) => ({ ...spec('hub', seed), buildings: Object.fromEntries(BUILDING_IDS.map((b) => [b, typeof levels === 'number' ? levels : levels[b] ?? 0])) as Record<BuildingId, number> });
const hub = (levels: number | Partial<Record<BuildingId, number>>, seed = 7) => generateLevel(hubSpec(levels, seed));
const pack = (m: LevelMap) => JSON.stringify({ ...m, seed: 0, solid: [...m.solid].join(''), ground: [...m.ground].join(''), fill: [...m.fill].join('') });
const NPCS = ['brannoc', 'corvin', 'maera', 'talla', 'veyra', 'ysolde'], HOST: Record<BuildingId, string> = { portal: 'veyra', smithy: 'brannoc', archive: 'ysolde', sanctuary: 'maera', market: 'corvin', training: 'talla' };
/** Weglänge zu Fuß in Metern (Halbmeterraster, acht Richtungen) */
function steps(m: LevelMap, r = 0.55) {
  const mask = walkMask(m, r), W2 = m.w * 2, d = new Float32Array(mask.length).fill(Infinity), s = Math.floor(m.spawn.z * 2) * W2 + Math.floor(m.spawn.x * 2), q: number[][] = [[s]]; d[s] = 0;
  for (let k = 0; k < q.length; k++) for (const i of q[k] ?? []) { if (Math.round(d[i]! * 4) !== k) continue; for (const [o, c] of [[1, 0.5], [-1, 0.5], [W2, 0.5], [-W2, 0.5], [W2 + 1, 0.71], [W2 - 1, 0.71], [1 - W2, 0.71], [-W2 - 1, 0.71]] as const) { const n = i + o, v = d[i]! + c; if (!mask[n] && v < d[n]! - 1e-6) { d[n] = v; (q[Math.round(v * 4)] ??= []).push(n); } } }
  return (x: number, z: number, rad: number) => { let best = Infinity; for (let j = Math.floor((z - rad) * 2); j <= (z + rad) * 2; j++) for (let i = Math.floor((x - rad) * 2); i <= (x + rad) * 2; i++) if (Math.hypot((i + 0.5) / 2 - x, (j + 0.5) / 2 - z) <= rad) best = Math.min(best, d[j * W2 + i]!); return best; };
}

const levels = [0, 1, 2, 3, { smithy: 3, portal: 1 }, { archive: 3, market: 2 }, { sanctuary: 1, training: 3, portal: 3 }], maps = levels.map((l) => hub(l));

describe('Heimatbasis: Karte', () => {
  it('ist deterministisch und unabhängig vom Startwert', () => { expect(pack(hub(2))).toBe(pack(hub(2))); expect(pack(hub(1, 7))).toBe(pack(hub(1, 99))); });
  it('hat sechs Gebäude und sechs Bewohner mit passenden Aktionen', () => {
    maps.forEach((m, k) => {
      const b = m.interactables.filter((i) => i.kind === 'building'), n = m.interactables.filter((i) => i.kind === 'npc');
      expect(b.map((i) => i.data.building).sort()).toEqual([...BUILDING_IDS].sort()); expect(n.map((i) => i.data.npc).sort()).toEqual(NPCS);
      for (const id of BUILDING_IDS) {
        const l = levels[k]!, want = typeof l === 'number' ? l : (l as Partial<Record<BuildingId, number>>)[id] ?? 0, prop = m.props.filter((p) => p.kind === `b_${id}`), door = b.find((i) => i.data.building === id)!, host = n.find((i) => i.data.npc === HOST[id])!;
        expect(prop).toHaveLength(1); expect([prop[0]!.variant, prop[0]!.scale, door.data.level]).toEqual([want, 1, want]);
        expect(Math.hypot(door.x - host.x, door.z - host.z), id).toBeGreaterThanOrEqual(3); expect(Math.hypot(door.x - host.x, door.z - host.z), id).toBeLessThan(6); expect(door.prompt).toMatch(/ betreten$/); expect(host.prompt).toMatch(/^Mit .+ sprechen$/);
        // Tür liegt auf der Vorderseite
        expect((door.x - prop[0]!.x) * Math.sin(prop[0]!.rot) + (door.z - prop[0]!.z) * Math.cos(prop[0]!.rot)).toBeGreaterThan(2.5);
      }
      expect(m.interactables.filter((i) => i.kind === 'campfire')).toHaveLength(1); expect(m.interactables.filter((i) => i.kind === 'lore')).toHaveLength(3); expect(m.interactables.filter((i) => i.kind === 'breakable').length).toBeGreaterThan(5);
    });
  });
  it('macht jeden Ort und jedes Objekt auf allen Stufen erreichbar', () => {
    maps.forEach((m, k) => {
      const seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z);
      for (const r of m.rooms) expect(reached(seen, m.w, r.x, r.z, 3), `${k} ${r.name}`).toBe(true);
      for (const i of m.interactables) expect(reached(seen, m.w, i.x, i.z, i.kind === 'campfire' ? 2.6 : i.kind === 'building' ? 0.5 : 0.9), `${k} ${i.kind} ${i.prompt} ${i.x},${i.z}`).toBe(true);
    });
  });
  it('behält Gelände, Gebäude und Objekte über alle Stufen', () => {
    const fixed = (m: LevelMap) => JSON.stringify([[...m.solid].join(''), m.props.filter((p) => p.kind.startsWith('b_')).map((p) => [p.kind, p.x, p.z, p.rot, p.collide]), m.interactables.map((i) => [i.kind, i.x, i.z, i.rot, i.radius]), m.rooms, m.spawn]);
    for (const m of maps) expect(fixed(m)).toBe(fixed(maps[0]!));
  });
  it('wird mit jeder Stufe lebendiger, ohne die Nachbarn zu verändern', () => {
    const lights = [0, 1, 2, 3].map((l) => maps[l]!.lights.length), junk = [0, 1, 2, 3].map((l) => maps[l]!.props.filter((p) => /rubble|broken|torn|bones/.test(p.kind)).length);
    for (let l = 1; l < 4; l++) { expect(lights[l]).toBeGreaterThan(lights[l - 1]!); expect(junk[l]).toBeLessThan(junk[l - 1]!); }
    const near = (m: LevelMap, b: BuildingId) => { const o = m.props.find((p) => p.kind === `b_${b}`)!; return JSON.stringify(m.props.filter((p) => Math.hypot(p.x - o.x, p.z - o.z) < 7)); }, a = hub(0), s = hub({ smithy: 3 }); expect(near(s, 'smithy')).not.toBe(near(a, 'smithy')); for (const b of BUILDING_IDS) if (b !== 'smithy') expect(near(s, b), b).toBe(near(a, b));
  });
  it('hält den Startplatz frei, blickt zum Feuer und dahinter zum Portal', () => {
    for (const m of maps) {
      const mask = walkMask(m, 0.5); for (let a = 0; a < 6.28; a += 0.2) for (const d of [0, 1, 2, 3, 4]) expect(mask[Math.floor((m.spawn.z + Math.cos(a) * d) * 2) * m.w * 2 + Math.floor((m.spawn.x + Math.sin(a) * d) * 2)], `${a} ${d}`).toBe(0);
      const fire = m.props.find((p) => p.kind === 'campfire')!, gate = m.props.find((p) => p.kind === 'b_portal')!; expect(Math.hypot(fire.x - m.spawn.x, fire.z - m.spawn.z)).toBeLessThan(7);
      for (const q of [fire, gate]) expect(Math.cos(Math.atan2(q.x - m.spawn.x, q.z - m.spawn.z) - m.spawn.facing)).toBeGreaterThan(0.99);
      // Sichtachse Feuer – Portal
      for (let t = 0.12; t < 0.85; t += 0.02) { const x = fire.x + (gate.x - fire.x) * t, z = fire.z + (gate.z - fire.z) * t; expect(m.solid[Math.floor(z) * m.w + Math.floor(x)]).toBe(0); expect(m.props.some((p) => p.collide > 0 && p !== fire && p !== gate && Math.hypot(p.x - x, p.z - z) < p.collide + 1.2), `${x},${z}`).toBe(false); }
    }
  });
  it('hält Mengen und Leuchtfarben ein', () => { for (const m of maps) { expect(m.props.length).toBeGreaterThanOrEqual(350); expect(m.props.length).toBeLessThanOrEqual(1200); expect(m.lights.length).toBeLessThanOrEqual(90); expect(new Set(m.lights.map((l) => l.color)).size).toBeLessThanOrEqual(2); } });
  it('pflastert einen runden Platz mit freier Mitte und ungleich verteilten Wegen', () => {
    const built = (m: LevelMap, x: number, z: number) => [GROUND.stone, GROUND.tile].some((g) => g === m.ground[Math.floor(z) * m.w + Math.floor(x)]);
    for (const m of maps) {
      const f = m.props.find((p) => p.kind === 'campfire')!, ring = (d: number) => { let n = 0; for (let i = 0; i < 72; i++) if (built(m, f.x + Math.sin(i / 11.46) * d, f.z + Math.cos(i / 11.46) * d)) n++; return n / 72; };
      expect(ring(8.1)).toBeGreaterThan(0.75); expect(ring(12)).toBeLessThan(0.45);
      expect(m.props.filter((p) => p !== f && p.collide > 0 && Math.hypot(p.x - f.x, p.z - f.z) < 8 && !/log|stump|crate/.test(p.kind)).map((p) => p.kind)).toEqual([]);
    }
    const w = SITES.map(mouth).sort((a, b) => a - b), gaps = w.map((a, i) => (i + 1 < w.length ? w[i + 1]! : w[0]! + Math.PI * 2) - a); expect(Math.min(...gaps)).toBeGreaterThan(0.6); expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(0.3);
  });
  it('lässt die Bühne vor Feuer und Helden offen', () => {
    const tall = /^(tree_|b_|tent|pillar$|statue$|statue_giant|wall_ruin|house_ruin|tower_ruin|gatehouse|bookshelf|banner|arch)/;
    for (const m of maps) {
      const f = m.props.find((p) => p.kind === 'campfire')!, front = (x: number, z: number) => ({ s: (x - f.x + z - f.z) * 0.7071, t: (x - f.x - z + f.z) * 0.7071 });
      expect(m.props.filter((p) => { const q = front(p.x, p.z); return tall.test(p.kind) && q.s > 3 && q.s < 16 && Math.abs(q.t) < 7; }).map((p) => `${p.kind} ${p.x},${p.z}`)).toEqual([]);
      for (let z = 0; z < m.h; z++) for (let x = 0; x < m.w; x++) { const q = front(x + 0.5, z + 0.5), i = z * m.w + x; if (q.s > 4 && q.s < 24 && Math.abs(q.t) < 12) expect(m.solid[i] === 1 && m.fill[i] === SOLID.forest, `${x},${z}`).toBe(false); }
      // Hohe Häuser stehen hinten oder seitlich, nur der flache Trainingsplatz liegt vorn
      for (const b of BUILDING_IDS) { const p = m.props.find((q) => q.kind === `b_${b}`)!, q = front(p.x, p.z); if (b !== 'training') expect(q.s < 0 || Math.abs(q.t) > 20, b).toBe(true); }
    }
  });
  it('verdeckt weder Bewohner, Eingänge und Aufzeichnungen noch Wege', () => {
    // Höhe und halbe Breite der Modelle; ein Punkt der Höhe h verdeckt den Boden 0,7 h dahinter
    const size: Record<string, [number, number]> = { pillar: [4.5, 0.8], statue: [4, 1], bookshelf: [2.7, 1], tent: [2.5, 1.6], wall_ruin: [2.8, 1.8], tree_pine: [7, 1.6], tree_twisted: [5.7, 3], tree_dead: [6, 0.5], chain_pillar: [3.8, 0.7] };
    const hides = (p: { kind: string; x: number; z: number; scale: number }, x: number, z: number) => { const d = size[p.kind]; if (!d) return false; const s = (p.x - x + p.z - z) * 0.7071, t = (p.x - x - p.z + z) * 0.7071; return s > 0.2 && s < d[0] * 0.7 * p.scale && Math.abs(t) < d[1] * p.scale; };
    maps.forEach((m, k) => {
      for (const i of m.interactables) if (/npc|building|lore/.test(i.kind)) expect(m.props.filter((p) => hides(p, i.x, i.z)).map((p) => p.kind), `${k} ${i.prompt}`).toEqual([]);
      // Krone der Linde: Mitte etwa 6 m über und damit hinter dem Stamm
      for (const p of m.props.filter((q) => q.kind === 'tree_giant')) for (const w of [...TRAILS, ...SITES.map((s) => s.way)]) for (const q of w) expect(Math.hypot(q.x - p.x + 4.3 * p.scale, q.z - p.z + 4.3 * p.scale)).toBeGreaterThan(6 * p.scale);
    });
  });
  it('Wahrzeichen und Einrichtung stehen wirklich da: Was keinen Platz findet, fällt sonst ohne Meldung weg', () => {
    const count = (l: number, kind: string) => maps[l]!.props.filter((p) => !p.hidden && p.kind === kind).length;
    for (const l of [0, 1, 2, 3]) { expect(count(l, 'well'), `Brunnen ${l}`).toBe(1); expect(count(l, 'tent'), `Zelte ${l}`).toBeGreaterThanOrEqual([3, 4, 5, 5][l]!); expect(count(l, 'campfire'), `Kessel ${l}`).toBe(l ? 2 : 1); expect(count(l, 'swing'), `Schaukel ${l}`).toBe(l ? 1 : 0); expect(count(l, 'long_table'), `Tafel ${l}`).toBe(l > 1 ? 1 : 0); expect(count(l, 'grand_lectern'), `Lesepult ${l}`).toBe(l > 1 ? 1 : 0); }
    for (const kind of ['garden_bench', 'flower_bed']) { expect(count(1, kind), kind).toBe(0); expect(count(2, kind), kind).toBeGreaterThan(4); } expect(count(3, 'flower_bed')).toBeGreaterThan(count(2, 'flower_bed') + 3);
  });
  it('lässt den Platz der beiden Kater und ihres Schilds auf jeder Stufe und nach jedem Kapitel, wie er ist', () => {
    const own = [...CAT_SPOTS, SIGN_SPOT], first = maps[0]!, near = (x: number, z: number) => Math.min(...own.map(([a, b]) => Math.hypot(x - 48 - a, z - 50 - b))), floor = (m: LevelMap) => [...m.ground].filter((_, i) => near((i % m.w) + 0.5, Math.floor(i / m.w) + 0.5) < 2).join();
    for (const l of [0, 1, 2, 3]) for (const life of [0, 1, 2, 3, 4, 5]) {
      const m = generateLevel({ ...hubSpec(l), life, ...(life === 5 ? { dawn: true as const } : {}) }), at = `${l}/${life}`; expect(floor(m), at).toBe(floor(first));
      // nur die beiden Stämme am Feuer, wie von Anfang an
      expect(m.props.filter((p) => !p.hidden && near(p.x, p.z) < 3).map((p) => p.kind).filter((k) => k !== 'log' && k !== 'campfire'), at).toEqual([]); expect(m.lights.filter((q) => Math.hypot(q.x - 48, q.z - 50) > 1 && near(q.x, q.z) < Math.min(q.range, 3.5)), at).toEqual([]);
      // die Sonne steht im Bild links oben: Von dort fällt kein hoher Schatten auf sie
      expect(m.props.filter((p) => !p.hidden && /^(tree_|b_|tent|pillar|statue|banner|lamp_line|bunting|laundry)/.test(p.kind) && own.some(([a, b]) => { const dx = 48 + a - p.x; return dx > 0 && dx < 6 && Math.abs(50 + b - p.z) < 2.5; })).map((p) => p.kind), at).toEqual([]);
    }
  });
  it('ist in kurzer Zeit zu Fuß zu durchqueren', () => { const far = steps(maps[3]!), m = maps[3]!; for (const i of m.interactables.filter((q) => q.kind === 'building' || q.kind === 'npc')) expect(far(i.x, i.z, 1) / 5.4, i.prompt).toBeLessThan(10); });
  it('ordnet Räume um den Platz', () => { const m = maps[0]!; expect(m.rooms[0]!.name).toBe('Die Letzte Glut'); expect(m.rooms.every((r, i) => r.id === i && r.type === 'hub' && r.links.every((l) => m.rooms[l]!.links.includes(i)))).toBe(true); for (const b of BUILDING_IDS) expect(m.rooms.find((r) => r.tags.includes(b))!.links).toContain(0); });
});

describe('Heimatbasis: Laufzeit', () => {
  const start = (l: number) => { const w = new World(hubSpec(l)); const p = w.addPlayer(setupFor()); return { w, p }; }, dummies = (w: World) => w.state.actors.filter((a) => a.defId === 'training_dummy');
  it('zeigt mit der Ankunft den Weg: Neulingen zu Reesa, danach zum Portal', () => {
    const { w, p } = start(0); w.step(); const reesa = w.state.interactables.find((i) => i.kind === 'npc' && i.data.npc === 'veyra')!, gate = w.state.interactables.find((i) => i.data.building === 'portal')!;
    expect(w.state.run.objective).toContain('Portal'); expect(w.state.run.goal).toEqual({ x: reesa.x, z: reesa.z });
    for (const t of FOLK.find((n) => n.id === 'veyra')!.talks) storyOf(w, p.id).add(t.id); run(w, 1); expect(w.state.run.objective).toContain('Portal'); expect(w.state.run.goal).toEqual({ x: gate.x, z: gate.z });
  });
  it('am Portal spricht Reesa zuerst, wenn sie etwas Neues weiß, aber nur einmal je Besuch', () => {
    const { w, p } = start(0); w.step(); const gate = w.state.interactables.find((i) => i.data.building === 'portal')!, press = () => { w.drain(); use(w, gate, p); return w.drain().flatMap((e) => (e.type === 'dialog' ? [e.dialog.speaker] : e.type === 'panel' ? [e.panel] : [])); };
    expect(press()).toEqual(['Reesa']); expect(press()).toEqual(['portal']);
  });
  it('stellt drei bis fünf Puppen auf, die nicht verschwinden', () => {
    for (const [l, n] of [[0, 3], [1, 3], [2, 4], [3, 5]] as const) { const { w } = start(l), room = w.map.rooms.find((r) => r.tags.includes('training'))!; expect(dummies(w)).toHaveLength(0); w.step(); expect(dummies(w)).toHaveLength(n); for (const d of dummies(w)) expect(Math.hypot(d.x - room.x, d.z - room.z)).toBeLessThan(room.r); }
    const { w, p } = start(0); w.step(); const d = dummies(w)[0]!, at = [d.x, d.z];
    d.x += 2; w.damage(p, d, { amount: 1, element: 'physical' }); d.hp = d.stats.maxHp * 0.5; run(w, 6); expect(d.hp).toBe(d.stats.maxHp); expect(Math.hypot(d.x - at[0]!, d.z - at[1]!)).toBeLessThan(0.1);
    w.removeActor(d.id); run(w, 0.1); expect(dummies(w)).toHaveLength(3);
  });
  it('meldet Neuigkeiten der Bewohner und des Feuers', () => {
    const spy = vi.spyOn(talk, 'hasNews').mockImplementation((_w, _p, id) => id === 'maera' || id === 'fire'); const { w, p } = start(0); run(w, 0.6); const of = (f: (d: Record<string, unknown>) => boolean) => w.state.interactables.find((i) => f(i.data))!.data.news;
    expect([of((d) => d.npc === 'maera'), of((d) => d.npc === 'talla'), of((d) => !!d.hub)]).toEqual([[p.id], [], [p.id]]); spy.mockImplementation(() => false); run(w, 0.6); expect([of((d) => d.npc === 'maera'), of((d) => !!d.hub)]).toEqual([[], []]); spy.mockRestore();
  });
});

describe('Der Hof, seit die Sonne wieder scheint', () => {
  it('ist hell und neu eingerichtet, bei jedem Ausbau überall erreichbar und auf jedem Gerät gleich', () => {
    for (const l of [0, 1, 2, 3]) {
      const s = { ...spec('hub', 1), buildings: { smithy: l, archive: l, sanctuary: l, market: l, training: l, portal: l } }, night = generateLevel(s), day = generateLevel({ ...s, dawn: true }), seen = flood(walkMask(day, 0.55), day.w, day.spawn.x, day.spawn.z);
      expect([night.dawn, day.dawn]).toEqual([undefined, true]); expect(JSON.stringify(generateLevel({ ...s, dawn: true }).props)).toBe(JSON.stringify(day.props)); for (const i of day.interactables) expect(reached(seen, day.w, i.x, i.z, i.radius + 1.3), `${l} ${i.kind}`).toBe(true);
      const count = (m: typeof day, k: RegExp) => m.props.filter((p) => !p.hidden && k.test(p.kind)).length; expect(count(day, /^(table|feast)$/)).toBe(count(night, /^(table|feast)$/) + 2); expect(count(day, /^gravestone$/)).toBe(count(night, /^gravestone$/) + 1); // Festtafel, Jorens Grab
    }
  });
});

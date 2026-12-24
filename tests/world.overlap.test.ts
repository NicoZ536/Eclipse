/**
 * Nichts steckt ineinander. Gemessen wird am gezeichneten Modell (overlap.kit), Ausnahmen stehen begründet in sim/world/gen/mingle und overlap.rules.
 * Jeder Lauf prüft eine Stichprobe am Modell und jeden Auftrag an den Umrissen; alle Karten am Modell misst `node e2e/freiraum.mjs`.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { LevelMap } from '../src/contracts/sim';
import { OUTLINES, THINGS } from '../src/data/outlines';
import { THEMES } from '../src/render/environment/theme';
import { propGeometry } from '../src/render/props';
import { PropDefs } from '../src/render/props/kit';
import { generateLevel } from '../src/sim/world/generator';
import { jammed, propSpot, thingSpot, type Spot } from '../src/sim/world/gen/outline';
import { Taken, takenOf } from '../src/sim/world/gen/room';
import { allBodies, bodyDist } from '../src/sim/colliders';
import { solidAt } from '../src/sim/movement';
import type { World } from '../src/sim/World';
import { run, world } from './helpers';
import { outline, shareOf, table, thingRows } from '../tools/outlines';
import { buried, clashes, name, tell, thingsOf, type Clash } from './overlap.kit';
import { allCases, hubCases, prologCases, questCases, regionCases, type Case } from './overlap.maps';

/** Tiefer als das darf auf keiner Karte etwas stecken (gemeinsame Fläche, m²) */ const DEEP = 0.4;
/** So viele knappe Berührungen je Karte sind hinzunehmen: Das Raster des Kartenbaus ist gröber als das Modell */ const FEW = 0.6;
const measure = (c: Case): { map: LevelMap; list: Clash[]; sunk: string[] } => { const map = generateLevel(c.spec), { things, field } = thingsOf(map); return { map, list: clashes(things), sunk: buried(things, field).map((b) => `${name(b.t)} bei ${b.t.x.toFixed(1)},${b.t.z.toFixed(1)}`) }; };
function check(cases: Case[]) {
  const all: string[] = [], deep: string[] = []; for (const c of cases) { const { map, list, sunk } = measure(c); expect(sunk, `${c.name}: im Gelände`).toEqual([]); for (const q of list) { const t = `${c.name}: ${tell(map, q)}`; all.push(t); if (q.area > DEEP) deep.push(t); } }
  expect(deep).toEqual([]); expect(all.length, all.join('\n')).toBeLessThanOrEqual(cases.length * FEW);
}

describe('Nichts steckt ineinander', () => {
  it('Zuflucht in allen Ausbaustufen und Kapiteln', () => check(hubCases()), 120000);
  it('erste Mission', () => check(prologCases()), 60000);
  it('alle Gebiete, auch die noch nicht freigegebenen', () => check(regionCases([101, 7])), 240000);
  it('Aufträge, Bosse eingeschlossen: jeder fünfte am Modell', () => check(questCases().filter((c, i, l) => l.findIndex((o) => o.name.split('@')[0] === c.name.split('@')[0]) === i).filter((_, i) => i % 5 === 0)), 240000);
  it('jeder Auftrag auf seinem Schauplatz: Umrisse der Requisiten und Objekte', () => {
    const bad: string[] = [], once = questCases(11).filter((c, _, l) => l.filter((o) => o.name.split('@')[0] === c.name.split('@')[0]).at(-1) === c);
    for (const c of once) {
      const m = generateLevel(c.spec), taken = new Taken(), put = (s: Spot | null, what: string) => { if (!s) return; const o = taken.hit(s); if (o) bad.push(`${c.name}: ${what} in ${o.kind} bei ${s.x.toFixed(1)},${s.z.toFixed(1)}`); taken.add(s); };
      for (const i of m.interactables) put(thingSpot(i), i.kind); for (const p of m.props) if (!p.hidden && !m.interactables.some((i) => (i.kind === 'event' || i.kind === 'lost_soul') && Math.hypot(i.x - p.x, i.z - p.z) < 0.3)) put(propSpot(p), p.kind);
    }
    expect(bad.length, bad.slice(0, 40).join('\n')).toBeLessThanOrEqual(once.length * FEW);
  }, 240000);
  it('die Messung schlägt an: Kiste im Baum, Truhe in der Statue', () => {
    const { map } = measure(regionCases([101], ['woods'])[0]!), tree = map.props.find((p) => p.kind === 'tree_pine')!, chest = map.interactables.find((i) => i.kind === 'chest')!, before = clashes(thingsOf(map, { borders: false }).things).length;
    map.props.push({ ...tree, kind: 'crate', x: tree.x + 0.2, scale: 1, variant: 0 }, { ...tree, kind: 'statue', x: chest.x + 0.3, z: chest.z, scale: 1, variant: 0 });
    const names = clashes(thingsOf(map, { borders: false }).things).map((c) => [name(c.a), name(c.b)].sort().join(' ')); expect(names.length).toBeGreaterThanOrEqual(before + 2); expect(names).toContain('crate tree_pine'); expect(names).toContain('ding:chest statue');
    expect(jammed(propSpot(map.props.at(-1)!)!, thingSpot(chest)!)).toBe(true);
  }, 60000);
});

describe('Umrisstabelle', () => {
  it('kennt jede Requisite und passt zu den Modellen', () => {
    const cells = (s: string) => [...s].filter((c) => c !== 'A').length, off: string[] = [];
    for (const kind of Object.keys(PropDefs) as (keyof typeof PropDefs)[]) { const rows = OUTLINES[kind]; if (!rows || rows.length !== PropDefs[kind].n) { off.push(`${kind} fehlt`); continue; }
      rows.forEach((r, v) => { const now = outline([propGeometry(kind, v, THEMES.woods)], 1, shareOf(kind)), [x0, z0, w] = now, own = [...now[3]]; let miss = 0; own.forEach((ch, i) => { if (ch === 'A') return; const x = (i % w) + x0 - r[0], z = Math.floor(i / w) + z0 - r[1]; if (x < 0 || x >= r[2] || z < 0 || (r[3][z * r[2] + x] ?? 'A') === 'A') miss++; }); if (miss > 0 || cells(r[3]) > cells(now[3]) * 1.9 + 24) off.push(`${kind} ${v}: ${miss} Zellen fehlen, ${cells(r[3])} statt ${cells(now[3])}`); }); }
    expect(off, 'Modell geändert? OUTLINES=neu npx vitest run tests/world.overlap.test.ts -t erzeugt').toEqual([]);
  }, 120000);
  it('kennt die Objekte', () => { expect(JSON.parse(JSON.stringify(THINGS))).toEqual(thingRows()); }, 60000);
  it.runIf(process.env.OUTLINES)('erzeugt die Tabelle neu', () => { writeFileSync('src/data/outlines.ts', table()); }, 1800000);
});

/** Vollmessung für e2e/freiraum.mjs: FREIRAUM=Teil/Anzahl, FREIRAUM_ZIEL=Datei */
it.runIf(process.env.FREIRAUM)('alle Karten', () => {
  const [k, n] = process.env.FREIRAUM!.split('/').map(Number) as [number, number], out = (t: object) => appendFileSync(process.env.FREIRAUM_ZIEL!, JSON.stringify(t) + '\n');
  for (const c of allCases().filter((_, i) => i % n === k)) { const { map, list } = measure(c); out({ group: c.group, name: c.name, props: map.props.length, hits: list.map((q) => ({ pair: [name(q.a), name(q.b)].sort().join(' + '), at: tell(map, q), area: +q.area.toFixed(3) })) }); }
}, 1800000);
/** Was im Lauf dazukommt: Lohn, Portal, Gegner, Beute */
describe('Im Lauf', () => {
  const stuck = (w: World, a: { x: number; z: number }, r: number) => solidAt(w.map, a.x, a.z) || allBodies(w.map).some((b) => bodyDist(b, a.x, a.z) < r);
  /** Festes auf begehbarem Grund in den Räumen */ const inside = (w: World) => w.map.props.filter((p) => p.collide > 0.35 && !solidAt(w.map, p.x, p.z) && w.room(p.x, p.z) >= 0);
  it('Truhen, Portale und Gänge erscheinen frei, auch wenn sie in einem Baum entstehen sollen', () => {
    for (const region of ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const) {
      const { w } = world({ region, seed: 11, empty: true }), big = inside(w).filter((_, i) => i % 9 === 0).slice(0, 24), was = w.state.interactables.length; let jam = 0;
      const props = takenOf({ props: w.map.props, interactables: [], gates: [], lights: [] });
      big.forEach((p, n) => { const kind = (['chest', 'exit_portal', 'tunnel'] as const)[n % 3]!, q = w.freeSpot(p.x, p.z, 1), i = w.addInteractable({ kind, x: q.x, z: q.z, rot: 0, radius: 1, state: 0, prompt: '', hold: 0, roomId: 0, data: { tier: 1 } }); if (props.hit(thingSpot(i)!)) jam++; expect(stuck(w, i, 0.3), `${region} ${kind}`).toBe(false); });
      expect(w.state.interactables.length).toBe(was + big.length); expect(jam, region).toBeLessThanOrEqual(1);
    }
  }, 60000);
  it('Gegner, Beute und Zurückgestoßene stehen nie in einem Körper', () => {
    const { w, p } = world({ region: 'woods', seed: 11, empty: true }); p.stats.maxHp = p.hp = 1e7; const trees = inside(w).slice(0, 40), foes = trees.map((t, i) => w.spawnEnemy(i % 5 ? 'lost' : 'colossus', t.x, t.z)), drops = trees.map((t) => w.spawnPickup({ kind: 'health', x: t.x, z: t.z, amount: 1 }));
    for (const a of foes) expect(stuck(w, a, a.radius - 0.02), `${a.name} ${a.x.toFixed(1)},${a.z.toFixed(1)}`).toBe(false); for (const d of drops) expect(stuck(w, d, 0.1)).toBe(false);
    foes.forEach((a, i) => { a.kx = Math.sin(i) * 22; a.kz = Math.cos(i) * 22; }); run(w, 0.7); for (const a of foes) if (!a.dead) expect(stuck(w, a, a.radius - 0.12), `nach dem Stoß: ${a.name}`).toBe(false);
  }, 60000);
});

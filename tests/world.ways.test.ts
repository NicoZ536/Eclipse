/**
 * Wege, die ein Mensch laufen muss: vom Start zu beiden Siegeln, zum Boss und zum Portal, mit echter Kollision statt nur auf dem Raster.
 * Dazu jede Verbindung und jeder Durchgangsraum ohne Umweg, weil der Wegweiser immer nur bis zum nächsten Raum zeigt.
 * Standard sind die Startwerte 1 bis 30 je Gebiet und frühere Problemfälle; WAYS=200 oder WAYS=1000-1200 prüft andere Bereiche (200 Karten: rund eine halbe Minute je Gebiet).
 */
import { bars } from '../src/sim/world/shared';
import { describe, expect, it } from 'vitest';
import { spec } from './helpers';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import type { LevelMap, MapRoom } from '../src/contracts/sim';
import { integrate } from '../src/sim/movement';
import { generateLevel } from '../src/sim/world/generator';
import { flood, walkMask } from '../src/sim/world/gen/validate';
import { bars } from '../src/sim/world/shared';

/** Helden messen 0,45 m; etwas Luft, damit niemand schrammen muss */
const BODY = 0.5;
/** So nah an der Raummitte gilt ein Raum bei der Umwegprüfung als erreicht; dort stehen oft Wahrzeichen */
const ARRIVED = 6;
/** Zulässige Mehrstrecke in Metern gegenüber der achsparallelen Luftlinie von Mitte zu Mitte. Freie Wege liegen klar darunter, weil sie schon ARRIVED vor der Mitte enden. */
const DETOUR = 4;

type Pt = { x: number; z: number };
type Gates = LevelMap['gates'];

/** 223: eingeschnürter Geheimgang. 2032: Lager, das nur im Raster geteilt wirkt. */
const KNOWN = [223, 2032];
function seeds(range = '30'): number[] {
  const m = /^(?:(\d+)-)?(\d+)$/.exec(range), from = Number(m?.[1] ?? 1), to = Number(m?.[2] ?? 0);
  if (!m || to < from) throw new Error(`WAYS erwartet eine Anzahl oder einen Bereich wie 1000-1200, nicht „${range}“`);
  const list = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return [...list, ...KNOWN.filter((s) => !list.includes(s))];
}
const SEEDS = seeds(process.env.WAYS), LIMIT = 60_000 + SEEDS.length * 1000;

/** Begehbare Halbmeterzellen einer Karte, von denen der Start erreichbar ist */
class Ground {
  readonly row: number;
  readonly open: Uint8Array;
  constructor(readonly map: LevelMap, readonly gates: Gates) {
    this.row = map.w * 2;
    const mask = walkMask(map, BODY, gates); this.open = Uint8Array.from(flood(mask, map.w, map.spawn.x, map.spawn.z));
    for (const l of map.sea?.landings ?? []) flood(mask, map.w, l.x, l.z).forEach((v, i) => { if (v) this.open[i] = 1; });
  }
  cell(p: Pt) { return Math.floor(p.z * 2) * this.row + Math.floor(p.x * 2); }
  middle(cell: number): Pt { return { x: ((cell % this.row) + 0.5) / 2, z: (Math.floor(cell / this.row) + 0.5) / 2 }; }
  /** Erreichbare Zellen im Umkreis `d` Meter */
  around(p: Pt, d: number): number[] {
    const out: number[] = [], at = this.cell(p), n = Math.ceil(d * 2);
    for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) {
      const c = at + dz * this.row + dx;
      if (this.open[c] === 1 && distance(this.middle(c), p) <= d) out.push(c);
    }
    return out;
  }
  /** Schritte von jeder Zelle zur nächsten der Zellen `from`; -1 = nicht erreichbar */
  steps(from: number[]): Int32Array {
    const steps = new Int32Array(this.open.length).fill(-1), queue = [...from];
    for (const c of from) steps[c] = 0;
    for (let k = 0; k < queue.length; k++) for (const o of [1, -1, this.row, -this.row]) {
      const n = queue[k]! + o;
      if (this.open[n] === 1 && steps[n] === -1) { steps[n] = steps[queue[k]!]! + 1; queue.push(n); }
    }
    return steps;
  }
}
const distance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
const airline = (a: Pt, b: Pt) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);

/** Wo man losläuft: am Start, im Nebelmeer auch an jedem Anleger, denn dorthin fährt das Boot */
const starts = (m: LevelMap): Pt[] => [m.spawn, ...(m.sea?.landings ?? [])];

/** Läuft mit echter Kollision vom Start in den Umkreis `d` eines Ziels. Liefert, was daran hindert, sonst null. */
function walk(g: Ground, to: Pt, d: number): string | null {
  const goals = g.around(to, d); if (!goals.length) return 'kein Weg ab Start';
  const steps = g.steps(goals), gates = g.gates.map((q, id) => ({ ...q, id })), from = starts(g.map).flatMap((p) => (p === g.map.spawn ? [p] : g.around(p, 2).map((c) => g.middle(c)))).filter((p) => steps[g.cell(p)]! >= 0).sort((p, q) => steps[g.cell(p)]! - steps[g.cell(q)]!)[0] ?? g.map.spawn, body = { x: from.x, z: from.z, vx: 0, vz: 0, kx: 0, kz: 0, radius: BODY };
  let at = g.cell(body); if (steps[at]! < 0) return 'Start liegt neben dem Weg';
  while (steps[at]! > 0) {
    at = [1, -1, g.row, -g.row].map((o) => at + o).find((n) => steps[n] === steps[at]! - 1)!;
    const next = g.middle(at); let left = distance(body, next);
    for (let t = 0; t < 30 && left > 0.06; t++) {
      const speed = Math.min(5, left * 60);
      body.vx = ((next.x - body.x) / left) * speed; body.vz = ((next.z - body.z) / left) * speed;
      integrate(g.map, gates, body, 1 / 60); left = distance(body, next);
    }
    if (left > 0.06) return `steckt bei ${body.x.toFixed(1)},${body.z.toFixed(1)}`;
  }
  return null;
}

/** Pflichtziele: Siegel bei verschlossenem Bosstor, danach Boss und Portal. Geheimwände bleiben zu. */
function duties(m: LevelMap): string[] {
  const boss = m.rooms.find((r) => r.type === 'boss')!, keys = m.rooms.filter((r) => r.tags.includes('key')), closed = m.gates.filter((g) => g.closed), bad: string[] = [];
  const before = new Ground(m, closed), after = new Ground(m, closed.filter((g) => !bars(g, boss.id)));
  const check = (g: Ground, name: string, to: Pt, d: number) => { const why = walk(g, to, d); if (why) bad.push(`${m.seed} ${name}: ${why}`); };
  if (keys.length !== (m.sea ? 3 : 2)) bad.push(`${m.seed}: ${keys.length} Siegelräume`);
  // Aufstellung wie World.addPlayer: zwei Reihen zu zwei, die zweite hinter der ersten
  const back = Math.cos(m.spawn.facing) > 0 ? -1.4 : 1.4;
  for (const [i, x, z] of [[2, 1.4, 0], [3, 0, back], [4, 1.4, back]] as const) check(before, `Startplatz ${i}`, { x: m.spawn.x + x, z: m.spawn.z + z }, 1);
  for (const r of keys) check(before, r.name, r, 5);
  check(after, boss.name, boss, 3);
  check(after, 'Portal', { x: boss.x + 2.5, z: boss.z + 1 }, 2);
  return bad;
}

/** Verbindungen und Durchgangsräume: Bosstor und Geheimwand gelten als geöffnet, jedes andere geschlossene Tor als Sperre. */
function detours(m: LevelMap): string[] {
  const boss = m.rooms.find((r) => r.type === 'boss')!, g = new Ground(m, m.gates.filter((q) => q.closed && q.look !== 'hidden' && !bars(q, boss.id))), bad: string[] = [];
  const near = new Map(m.rooms.map((r) => [r.id, g.around(r, ARRIVED)])), room = (id: number) => m.rooms.find((r) => r.id === id)!;
  for (const a of m.rooms) {
    const steps = g.steps(near.get(a.id)!), length = (b: MapRoom) => near.get(b.id)!.reduce((best, c) => (steps[c]! >= 0 ? Math.min(best, steps[c]! / 2) : best), Infinity);
    const check = (b: MapRoom, air: number, name: string) => { const l = length(b); if (l > air + DETOUR) bad.push(`${m.seed} ${name}: ${l === Infinity ? 'kein Weg' : `${l} m`} statt ${air.toFixed(0)} m`); };
    for (const b of a.links.map(room)) {
      if (b.id > a.id) check(b, airline(a, b), `${a.name} – ${b.name}`);
      for (const c of b.links.map(room)) if (c.id > a.id) check(c, airline(a, b) + airline(b, c), `${a.name} – durch ${b.name} – ${c.name}`);
    }
  }
  return bad;
}

describe.each(EXPEDITION_REGIONS)('Wege %s', (region) => {
  const maps: LevelMap[] = [], all = () => { if (!maps.length) maps.push(...SEEDS.map((s) => generateLevel(spec(region, s)))); return maps; };
  /* Auf der Kette gibt es weder Siegel noch Boss am Ende; dort läuft der Bot in world.climb.play.test.ts */ if (region !== 'skychain') it('führen mit echter Bewegung zu Siegeln, Boss und Portal, auch für vier Helden', () => { expect(all().flatMap(duties)).toEqual([]); }, LIMIT);
  it('sind zwischen Räumen und durch Räume hindurch direkt', () => { expect(all().flatMap(detours)).toEqual([]); }, LIMIT);
});

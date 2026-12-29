/**
 * Vollmessung einzelner Gebiete über viele Startwerte: was ineinandersteckt, im Gelände steckt, schwebt, unsichtbar im Weg steht, sich durchlaufen lässt, verdeckt oder unerreichbar ist.
 * `WAS=ashlands,frei:citadel,hub VON=1 BIS=30 [NAME=ash_sled] npx vite-node tests/karten.masse.ts` · Gebiet = seine Auftragskarten, `frei:` = freie Karten, `hub` = Zuflucht in jedem Stand. Eine Zeile je Fund: Prüfung, Karte, Stelle.
 */
import './helpers';
import * as THREE from 'three';
import { SOLID, type RegionId } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { Cover, SOFT } from '../src/render/environment/cover';
import type { Field } from '../src/render/environment/field';
import { themeOf } from '../src/render/environment/theme';
import { generateLevel } from '../src/sim/world/generator';
import { allBodies, bodyDist } from '../src/sim/colliders';
import { resolveCircle } from '../src/sim/movement';
import { rooted } from '../src/sim/world/gen/mingle';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { BAND, C, FLOOR } from '../tools/solid';
import { buried, clashes, name, tell, thingsOf, type Thing } from './overlap.kit';
import { hubCases, questCases, regionCases, type Case } from './overlap.maps';
import { blockedRoads } from './helpers';

const HERO = 0.45, OPEN = new Set<number>([SOLID.void, SOLID.water, SOLID.lava]);
type Out = (check: string, x: number, z: number, text: string) => void;

/** Jede Zelle eines Dings in Weltmaß */
const cellsOf = (t: Thing, f: (x: number, z: number, bits: number) => void) => { const S = t.solid, c = Math.cos(t.rot) * t.scale, s = Math.sin(t.rot) * t.scale; for (const i of S.cells) { const lx = ((i % S.w) + S.x0 + 0.5) * C, lz = (Math.floor(i / S.w) + S.z0 + 0.5) * C; f(t.x + lx * c + lz * s, t.z + lz * c - lx * s, S.full[i]!); } };
const lowest = (bits: number) => FLOOR + (31 - Math.clz32(bits & -bits)) * BAND;

/** Schwebt: Unterkante des Dings über dem Boden, oder ein großer Teil des Fußes ragt über eine Kante hinaus */
function hanging(things: Thing[], field: Field, out: Out) {
  for (const t of things) {
    if (t.group === 'rand' || t.group === 'tor' || t.kind === 'boat' || t.kind === 'flotsam' || t.kind === 'sealed_gate' /* Siegel am Tor */ || t.kind === 'eclipse_shard') continue; let foot = 99; cellsOf(t, (_, __, b) => { foot = Math.min(foot, t.y + lowest(b) * t.sy); }); let all = 0, bare = 0, near = 99;
    cellsOf(t, (x, z, b) => { const low = t.y + lowest(b) * t.sy; if (low > Math.max(foot, t.y) + 0.25) return; all++; const f = field.fillAt(x, z), gap = low - (field.solidAt(x, z) && (f === SOLID.water || f === SOLID.lava) ? Math.max(-0.2, field.heightAt(x, z)) /* unter dem Spiegel sieht man nichts */ : field.heightAt(x, z)); near = Math.min(near, gap); if (gap > 0.45) bare++; });
    if (near > 0.12) out('schwebt', t.x, t.z, `${name(t)} ${near.toFixed(2)} m über dem Boden`); else if (all && bare / all > 0.3 && field.sdAt(t.x, t.z) < 0.6 && t.kind !== 'bridge_rail' && !rooted(t.kind)) out('ragt über', t.x, t.z, `${name(t)} ${Math.round((bare / all) * 100)} % ohne Boden`);
  }
}
/** Verdeckt: Strahl vom Ding zur Kamera (aus +x +z, 55° steil) läuft durch Fremdes. Der Held bekommt ein Sichtfenster, die Truhe nicht. */
function veiled(things: Thing[], out: Out) {
  const tall = things.filter((t) => t.group !== 'figur' && t.solid.reach * t.scale > 0.2), D = Math.cos((55 * Math.PI) / 180) * Math.SQRT1_2, UP = Math.sin((55 * Math.PI) / 180);
  for (const t of things) {
    if ((t.group !== 'ding' && t.group !== 'figur') || t.kind === 'breakable' || t.kind === 'secret_wall' || t.kind === 'hazard' || t.kind === 'beat' && !t.note) continue; const near = tall.filter((o) => o !== t && Math.hypot(o.x - t.x, o.z - t.z) < 7 + o.solid.reach * o.scale && Math.hypot(o.x - t.x, o.z - t.z) > 0.25); let hit = 0, n = 0; const by = new Map<string, number>();
    for (const ox of [-0.35, 0, 0.35]) for (const h of [0.25, 0.7, 1.1]) { n++; let found = ''; for (let s = 0.4; s < 9 && !found; s += 0.12) { const x = t.x + ox * Math.SQRT1_2 + D * s, z = t.z - ox * Math.SQRT1_2 + D * s, y = h + UP * s; if (y > 7) break; for (const o of near) { const c = Math.cos(o.rot), q = Math.sin(o.rot), dx = (x - o.x) / o.scale, dz = (z - o.z) / o.scale, u = Math.floor((dx * c - dz * q) / C) - o.solid.x0, v = Math.floor((dx * q + dz * c) / C) - o.solid.z0; if (u < 0 || v < 0 || u >= o.solid.w || v >= o.solid.h) continue; const b = Math.floor(((y - o.y) / o.sy - FLOOR) / BAND); if (b >= 0 && b < 32 && (o.solid.full[v * o.solid.w + u]! >>> b) & 1) { found = name(o); break; } } } if (found) { hit++; by.set(found, (by.get(found) ?? 0) + 1); } }
    if (hit / n > 0.6) out('verdeckt', t.x, t.z, `${name(t)} zu ${Math.round((hit / n) * 100)} % hinter ${[...by].sort((a, b) => b[1] - a[1])[0]![0]}`);
  }
}
/** Unsichtbares im Weg und Sichtbares ohne Widerstand */
function bumps(map: LevelMap, things: Thing[], field: Field, out: Out) {
  const cover = new Cover(map, field, themeOf(map)), { w, h, solid } = map; for (const t of things) if (t.group === 'rand' || t.group === 'prop') cover.add({ kind: t.kind as never, variant: t.variant ?? 0, x: t.x, z: t.z, rot: t.rot, scale: t.scale, y: t.y, sy: t.sy });
  const own = new Map<number, string>(); for (const t of things) if (t.group === 'ding' || t.group === 'figur' || t.group === 'tor') { let k = 0; cellsOf(t, (x, z, b) => { k++; void b; own.set(Math.floor(z * 5) * 4096 + Math.floor(x * 5), name(t)); }); void k; }
  const dist = (x: number, z: number) => { let d = cover.dist(x, z, 3); if (d > 0.6) for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) if (own.has((Math.floor(z * 5) + j) * 4096 + Math.floor(x * 5) + i)) d = Math.min(d, Math.max(0, Math.hypot(i, j) * 0.2 - 0.1)); return d; };
  const seen = flood(walkMask(map, HERO), w, map.spawn.x, map.spawn.z), stands = (x: number, z: number) => { const p = resolveCircle(map, [], x, z, HERO - 0.03); return !p.hit && reached(seen, w, x, z, 0.6); }, said = new Set<string>(), once = (check: string, x: number, z: number, key: string, text: string) => { const k = `${check} ${key}`; if (!said.has(k)) { said.add(k); out(check, x, z, text); } };
  for (const b of allBodies(map)) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, t = (i % 3) / 2, x = b.x + b.dx * t + Math.sin(a) * (b.r + HERO), z = b.z + b.dz * t + Math.cos(a) * (b.r + HERO); if (bodyDist(b, x, z) < HERO - 0.01 || !stands(x, z)) continue; const gap = dist(x, z) - HERO; if (gap > 0.5) once('unsichtbar', x, z, `${b.prop.x},${b.prop.z}`, `${b.prop.kind}${b.prop.variant} Luft ${gap.toFixed(2)} m`); }
  for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const i = z * w + x, j = i + dx + dz * w; if (solid[i] || !solid[j]) continue; const ex = x + 0.5 + dx * 0.5, ez = z + 0.5 + dz * 0.5, px = ex - dx * HERO, pz = ez - dz * HERO; if (!stands(px, pz)) continue; const key = `${x >> 2},${z >> 2}`;
    if (OPEN.has(field.near[j]!)) { let s = 0; while (s < 3 && field.heightAt(ex + dx * s, ez + dz * s) > -0.14) s += 0.05; const gap = Math.min(s, Math.max(0, dist(px, pz) - HERO)); if (gap > 0.7) once('Kante unsichtbar', ex, ez, key, `Tiefe ${field.near[j]} erst nach ${gap.toFixed(2)} m`); }
    else { const gap = dist(px, pz) - HERO; if (gap > 0.35) once('Kante unsichtbar', ex, ez, key, `Rand ${field.near[j]} Luft ${gap.toFixed(2)} m`); }
  }
  // Der Held steht mitten in etwas Festem: Es sieht nach Hindernis aus, hält aber nicht auf
  for (const t of things) { if (SOFT.has(t.kind) || t.kind === 'vines' || (t.group !== 'prop' && t.group !== 'rand')) continue; let n = 0, all = 0, px = 0, pz = 0; const lo = Math.max(0, Math.ceil(((0.5 - t.y) / t.sy - FLOOR) / BAND)), hi = Math.min(31, Math.floor(((1.4 - t.y) / t.sy - FLOOR) / BAND)); let band = 0; for (let b = lo; b <= hi; b++) band |= 1 << b; if (!band) continue; cellsOf(t, (x, z, b) => { if (!(b & band)) return; all++; const c = Math.floor(z) * w + Math.floor(x); if (x < 1 || z < 1 || x >= w - 1 || z >= h - 1 || solid[c] || !seen[c === c ? Math.floor(z * 2) * w * 2 + Math.floor(x * 2) : 0]) return; if (stands(x, z)) { n++; px += x; pz += z; } }); const area = n * (C * t.scale) ** 2; if (area > 0.12) once('durchlaufen', px / n, pz / n, `${t.x},${t.z}`, `${name(t)} ${area.toFixed(2)} m² (${Math.round((n / all) * 100)} %)`); }
}
function reach(m: LevelMap, out: Out) {
  const mask = walkMask(m, 0.55), seen = flood(mask, m.w, m.spawn.x, m.spawn.z); for (const l of m.sea?.landings ?? []) flood(mask, m.w, l.x, l.z).forEach((v, i) => { if (v) (seen as Uint8Array)[i] = v; });
  for (const r of m.rooms) { if (r.tags.includes('annex')) continue; /* hinter der vereisten Tür */ if (!reached(seen, m.w, r.x, r.z, 6)) out('unerreichbar', r.x, r.z, `Raum ${r.name}`); if (r.tags.includes('leaky')) out('undicht', r.x, r.z, r.name); }
  const shut = new Set(m.rooms.filter((r) => r.tags.includes('annex')).map((r) => r.id)); for (const i of m.interactables) if (i.kind !== 'flotsam' && i.kind !== 'boat' && !shut.has(i.roomId) && !reached(seen, m.w, i.x, i.z, i.radius + 1.3)) out('unerreichbar', i.x, i.z, i.kind); if (!m.sea && m.regionId !== 'hub') for (const b of blockedRoads(m)) out('Weg eng', 0, 0, JSON.stringify(b));
  for (const l of m.lights) if (![...m.props, ...m.interactables].some((p) => Math.hypot(p.x - l.x, p.z - l.z) < 2.2) && !(m.fill[Math.floor(l.z) * m.w + Math.floor(l.x)] === SOLID.lava)) out('Licht ohne Quelle', l.x, l.z, `${l.color} ${l.range} m`);
  for (const i of m.interactables) if (i.x < 1 || i.z < 1 || i.x > m.w - 1 || i.z > m.h - 1) out('außerhalb', i.x, i.z, i.kind);
}

const env = process.env, from = Number(env.VON ?? 7), to = Number(env.BIS ?? from), seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i), only = env.NAME?.split(','), pruef = env.PRUEF?.split(',');
const cases: Case[] = env.WAS!.split(',').flatMap((k) => (k === 'hub' ? hubCases() : k.startsWith('frei:') ? regionCases(seeds, [k.slice(5) as RegionId]) : seeds.flatMap((s) => questCases(s).filter((c) => (k === 'hunts' ? c.name.startsWith('hunt_') : c.spec.regionId === k || c.name.startsWith(k)))))).filter((c) => !only || only.some((n) => c.name.startsWith(n)));
const sum = new Map<string, number>(); let done = 0;
for (const c of cases) {
  const map = generateLevel(c.spec), { things, field } = thingsOf(map), out: Out = (check, x, z, text) => { if (pruef && !pruef.includes(check)) return; sum.set(check, (sum.get(check) ?? 0) + 1); const r = [...map.rooms].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; console.log([check, `${c.name}#${map.seed}`, `${x.toFixed(1)},${z.toFixed(1)}`, r?.name, text].join('\t')); };
  for (const q of clashes(things)) out('steckt', q.a.x, q.a.z, tell(map, q)); for (const b of buried(things, field)) out('im Gelände', b.t.x, b.t.z, `${name(b.t)} ${b.area.toFixed(2)} m²`);
  hanging(things, field, out); veiled(things, out); bumps(map, things, field, out); reach(map, out); done++;
}
void THREE; void rooted; console.log(`${done} Karten`, JSON.stringify(Object.fromEntries(sum)));

/**
 * Messlatte für docs/MISSIONEN.md, Regeln 1 bis 6: prüft den eigenen Abschnitt `q_<auftrag>` jedes Auftrags. Jede Prüfung nennt Mängel in Klartext.
 * Benutzt von tests/missions.shape.test.ts, vom Kartenbogen (e2e/missionen.mjs) und von der Spielzeitmessung (tests/missions.play.ts).
 */
import { CHAPTERS, questsOf, type QuestText } from '../src/data/chapters';
import { HUNT_QUESTS } from '../src/data/hunts/quests';
import { FROST, HUNTS_READY } from '../src/data/stages';
import type { ChapterId } from '../src/contracts/ids';
import { courseLength } from '../src/sim/world/sea/course';
import type { LevelMap, MapSpec, QuestSpec } from '../src/contracts/sim';
import type { Layout } from '../src/sim/world/gen/layouts';
import { SECTIONS } from '../src/sim/world/gen/sections';
import { siteOf, type Site } from '../src/sim/world/gen/sites';
import { walkMask } from '../src/sim/world/gen/validate';

export type Rank = 'free' | 'story' | 'boss';
export interface Mission { id: string; text: QuestText; /** Kapitel, zu dem er gehört; Jagden gehören zum Brett */ chapter: ChapterId | 'hunts'; rank: Rank; level: number; /** eigener Abschnitt, sobald es ihn gibt */ own?: Site; /** Schauplatz, auf dem er zurzeit spielt */ site: Site }
export const MISSIONS: Mission[] = Object.values(CHAPTERS).flatMap((c) => questsOf(c).map((t) => {
  const stage = c.stages.find((s) => s.story === t), own = siteOf(`q_${t.id}`);
  return { id: t.id, text: t, chapter: c.region, rank: (t.kind === 'boss' ? 'boss' : stage || t === c.boss ? 'story' : 'free') as Rank, level: stage?.level ?? (t === c.boss ? c.bossLevel : c.stages[1]!.level), ...(own ? { own } : {}), site: own ?? siteOf(t.sites[0]!)! };
}));
// Jagden sind Schritte der Geschichte: drei verschiedene Abläufe, der längere Weg
if (HUNTS_READY) for (const t of HUNT_QUESTS) { const own = siteOf(`q_${t.id}`)!; MISSIONS.push({ id: t.id, text: t, chapter: 'hunts', rank: 'story', level: FROST.level, own, site: own }); }
/** Abschnitte, zu denen kein Auftrag gehört: meist ein Tippfehler in der Kennung */
export const ORPHANS = SECTIONS.filter((s) => !MISSIONS.some((m) => m.own === s)).map((s) => s.id);
export const specOf = (m: Mission, seed: number, site = m.site): MapSpec & { quest: QuestSpec } => ({
  regionId: site.region, seed, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 },
  quest: { id: m.id, kind: m.text.kind, step: m.chapter !== 'hunts' && m.text === CHAPTERS[m.chapter]?.boss ? 'boss' : m.rank, stage: 0, level: m.level, site: site.id, ...(m.text.foe ? { foe: m.text.foe } : {}), ...(m.chapter !== 'hunts' && site.region !== m.chapter ? { chapter: m.chapter } : {}) },
});

/** Regel 3: Weg vom Start über alle Ziele bis zum Ende in Metern */ export const LENGTH: Record<Rank, [number, number]> = { free: [120, 240], story: [160, 320], boss: [120, 260] };
/** Regel 3: so weit höchstens ohne Kampf, Fund oder Ereignis */ export const GAP = 40; /** „etwa 90–170 m je Seite“ */ export const SIDE: [number, number] = [85, 178]; export const ROOMS: [number, number] = [5, 9];
/** Regel 4 */ export const CARRY = 25;
/** Regel 1: Ab dieser Deckung gelten zwei Umrisse als derselbe, auch gespiegelt, gedreht, verschoben oder vergrößert. Von den alten Ausschnitten lagen verschiedene Grundrisse unter 0,43, Ausschnitte desselben oft über 0,5 */ export const SAME = 0.6; /** Grenze zwischen zwei Gebieten: Dort sehen Boden, Bauten und Licht schon verschieden aus, und zwei gerade Wege dürfen sich gleichen */ export const APART = 0.7;
/** So viel darf der Weg auf der fertigen Karte vom Grundriss abweichen: Er schlängelt sich, und Räume streuen um ihren Platz. */ const REAL: [number, number] = [0.88, 1.2];

const node = (l: Layout, k: string) => l.nodes[k]!, far = (l: Layout, a: string, b: string) => Math.hypot(node(l, a)[1] - node(l, b)[1], node(l, a)[2] - node(l, b)[2]);
const links = (l: Layout) => l.links.split(' ').filter(Boolean).map((s) => ({ a: s[0]!, b: s[2]!, kind: s[1]! }));
/** Kürzester Weg im Grundriss, Geheimgänge ausgenommen; `null`, wenn es keinen gibt */
function shortest(l: Layout, from: string, to: string): string[] | null {
  const d: Record<string, number> = { [from]: 0 }, prev: Record<string, string> = {}, open = new Set([from]), roads = links(l).filter((r) => r.kind !== '?');
  while (open.size) { const k = [...open].reduce((a, b) => (d[b]! < d[a]! ? b : a)); open.delete(k); if (k === to) break; for (const r of roads) { const n = r.a === k ? r.b : r.b === k ? r.a : ''; if (!n) continue; const v = d[k]! + far(l, k, n); if (v < (d[n] ?? Infinity) - 1e-6) { d[n] = v; prev[n] = k; open.add(n); } } }
  if (d[to] === undefined) return null; const way = [to]; while (way[0] !== from) way.unshift(prev[way[0]!]!); return way;
}
/** Der Weg durch den Grundriss: Start, alle Ziele der Reihe nach, beim Boss der Bossraum, Ende */
export function routeOf(s: Site): string[] | null {
  const l = s.layout; if (!l) return null; const boss = Object.keys(l.nodes).find((k) => l.nodes[k]![0] === 'boss'), stops = [l.start ?? 'S', ...(s.marks.length || !boss ? s.marks : [boss]), ...(boss && !s.marks.length && s.end === (l.start ?? 'S') ? [] : [s.end])], way = [stops[0]!];
  for (let i = 1; i < stops.length; i++) { const leg = shortest(l, stops[i - 1]!, stops[i]!); if (!leg) return null; way.push(...leg.slice(1)); } return way;
}
export const lengthOf = (l: Layout, way: string[]) => way.slice(1).reduce((n, k, i) => n + far(l, way[i]!, k), 0);
/** Längstes Stück des Wegs zwischen zwei Räumen, in denen etwas geschieht, gemessen vom Rand des einen zum Rand des anderen */
export function gapOf(l: Layout, way: string[]): { m: number; from: string; to: string } {
  let run = 0, from = way[0]!, worst = { m: 0, from, to: from };
  way.slice(1).forEach((k, i) => { const [slot, , , r] = node(l, k), busy = slot !== 'start' && slot !== 'secret', last = i === way.length - 2; run += far(l, way[i]!, k); const m = run - (busy ? r : 0); if ((busy || last) && m > worst.m) worst = { m, from, to: k }; if (busy) { run = -r; from = k; } });
  return worst;
}

// ---- Umriss als Raster: Räume und Wege, auf gleiche Größe gebracht und auf den Schwerpunkt gelegt
const N = 44, prints = new WeakMap<Layout, Uint8Array[]>();
function print(l: Layout): Uint8Array[] {
  const had = prints.get(l); if (had) return had; const discs = Object.values(l.nodes).map(([, x, z, r]) => ({ x, z, r })), dots: { x: number; z: number }[] = [];
  for (const { a, b, kind } of links(l)) if (kind !== '?') { const n = Math.ceil(far(l, a, b) / 2); for (let i = 0; i <= n; i++) discs.push({ x: node(l, a)[1] + ((node(l, b)[1] - node(l, a)[1]) * i) / n, z: node(l, a)[2] + ((node(l, b)[2] - node(l, a)[2]) * i) / n, r: 3 }); }
  for (let z = 0; z < l.h; z += 2) for (let x = 0; x < l.w; x += 2) if (discs.some((d) => (d.x - x) ** 2 + (d.z - z) ** 2 < d.r ** 2)) dots.push({ x, z });
  const mx = dots.reduce((n, d) => n + d.x, 0) / dots.length, mz = dots.reduce((n, d) => n + d.z, 0) / dots.length, rms = Math.sqrt(dots.reduce((n, d) => n + (d.x - mx) ** 2 + (d.z - mz) ** 2, 0) / dots.length), step = (rms * 2.4 * 2) / N;
  const inside = (x: number, z: number) => discs.some((d) => (d.x - x) ** 2 + (d.z - z) ** 2 < d.r ** 2);
  const all = [0, 1, 2, 3, 4, 5, 6, 7].map((t) => { const g = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let x = (i - N / 2 + 0.5) * step, z = (j - N / 2 + 0.5) * step; if (t & 1) x = -x; if (t & 2) z = -z; if (t & 4) [x, z] = [z, x]; g[j * N + i] = inside(mx + x, mz + z) ? 1 : 0; } return g; });
  prints.set(l, all); return all;
}
/** Deckung zweier Umrisse von 0 bis 1 in der ähnlichsten von acht Lagen */
export function likeness(a: Layout, b: Layout): number {
  const p = print(a)[0]!; let best = 0;
  for (const q of print(b)) for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) { let both = 0, any = 0; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const u = p[j * N + i]!, v = q[(j + dz) * N + i + dx]!; both += u & v; any += u | v; } if (any && both / any > best) best = both / any; if (!dx && !dz && best < SAME * 0.75) break; }
  return best;
}

/** Alles, was sich am Grundriss selbst prüfen lässt */
export function flaws(m: Mission, highlights: string): string[] {
  const s = m.own!, l = s.layout!, out: string[] = [], t = m.text, keys = Object.keys(l.nodes), bad = (rule: number, what: string) => out.push(`Regel ${rule}: ${what}`), whole = Math.round;
  // 1 eigener Abschnitt
  if (t.sites.length !== 1 || t.sites[0] !== s.id) bad(1, `sites muss ['${s.id}'] sein, ist [${t.sites}]`);
  for (const o of MISSIONS) if (o !== m && o.own) { if (o.own.place === s.place) bad(1, `Ort „${s.place}“ gibt es auch in ${o.own.id}`); if (o.own.region !== s.region && o.id > m.id) continue; const like = likeness(l, o.own.layout!); if (like >= (o.own.region === s.region ? SAME : APART)) bad(1, `Grundriss deckt sich zu ${whole(like * 100)} % mit ${o.own.id}`); }
  // Zeichen und Verbindungen
  const lost = [...new Set([l.start ?? 'S', ...s.marks, s.end, ...links(l).flatMap((r) => [r.a, r.b])])].filter((k) => !l.nodes[k]); if (lost.length) { bad(2, `unbekannte Räume ${lost.join(' ')}`); return out; }
  const boss = m.rank === 'boss'; if (boss ? !keys.some((k) => l.nodes[k]![0] === 'boss') : s.marks.length !== 3) bad(2, boss ? 'kein Bossraum' : `${s.marks.length} Ziele statt drei`); if (new Set(s.marks).size !== s.marks.length) bad(2, 'zwei Ziele im selben Raum');
  // 2 nach vorn
  if (s.end === (l.start ?? 'S') && t.kind !== 'dark') bad(2, 'das Ende liegt am Start');
  const way = routeOf(s); if (!way) { bad(2, 'vom Start führt kein Weg über alle Ziele zum Ende'); return out; }
  const walked = new Map<string, number>(); way.slice(1).forEach((k, i) => { const id = [way[i]!, k].sort().join('-'); walked.set(id, (walked.get(id) ?? 0) + 1); }); const twice = [...walked].filter(([, n]) => n > 1).map(([k]) => k); if (twice.length) bad(2, `zweimal gelaufen: ${twice.join(' ')} (Weg ${way.join('')})`);
  // 3 kurz und dicht
  const len = lengthOf(l, way), [lo, hi] = LENGTH[m.rank]; if (len < lo || len > hi) bad(3, `Weg ${whole(len)} m statt ${lo} bis ${hi} m (${way.join('')})`);
  const gap = gapOf(l, way); if (gap.m > GAP) bad(3, `${whole(gap.m)} m ohne Ereignis zwischen ${gap.from} und ${gap.to}`);
  if (Math.min(l.w, l.h) < SIDE[0] || Math.max(l.w, l.h) > SIDE[1]) bad(3, `Karte ${l.w}×${l.h} m statt etwa 90 bis 170 m je Seite`);
  const rooms = keys.filter((k) => l.nodes[k]![0] !== 'secret').length; if (rooms < ROOMS[0] || rooms > ROOMS[1]) bad(3, `${rooms} Räume statt ${ROOMS.join(' bis ')}`);
  // 5 Abläufe; beim Boss gibt es keine Ziele, dort nur, wenn der Auftrag welche nennt
  const beats = t.beats ?? []; if (!boss || beats.length) {
    if (beats.length !== s.marks.length) bad(5, `${beats.length} Abläufe für ${s.marks.length} Ziele`); const want = m.rank === 'story' ? 3 : 2, kinds = new Set(beats).size; if (!boss && kinds < want) bad(5, `${kinds} verschiedene Abläufe statt ${want}`);
    for (const o of MISSIONS) if (o !== m && o.chapter === m.chapter && o.text.kind === t.kind && o.text.beats?.join() === beats.join() && beats.length) bad(5, `gleiche Folge wie ${o.id} (${beats.join(', ')})`);
  }
  // 6 Höhepunkt: steht als Zeile in docs/MISSIONEN.md
  if (!highlights.split('\n').some((z) => new RegExp(`\\b${m.id}\\b`).test(z) || z.includes(t.name))) bad(6, 'kein Höhepunkt in docs/MISSIONEN.md');
  return out;
}

/** Fußweg über die fertige Karte: Entfernung in Metern je Halbmeterfeld, acht Richtungen */
export function field(mask: Uint8Array, W: number, x: number, z: number, core: number): Float32Array {
  const d = new Float32Array(mask.length).fill(Infinity), steps: number[][] = [], put = (i: number, v: number) => { if (i < 0 || i >= d.length || mask[i] || v >= d[i]! - 1e-4) return; d[i] = v; (steps[Math.floor(v * 2)] ??= []).push(i); }, R = Math.ceil(core * 2), at = Math.floor(z * 2) * W + Math.floor(x * 2);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R) put(at + j * W + i, 0);
  for (let k = 0; k < steps.length; k++) for (let q = 0; q < (steps[k]?.length ?? 0); q++) { const i = steps[k]![q]!, v = d[i]!; if (Math.floor(v * 2) < k) continue; for (const [o, c] of [[1, 0.5], [-1, 0.5], [W, 0.5], [-W, 0.5]] as const) put(i + o, v + c); for (const [a, b] of [[1, W], [1, -W], [-1, W], [-1, -W]] as const) if (!mask[i + a] && !mask[i + b]) put(i + a + b, v + Math.SQRT1_2); }
  return d;
}
export interface Walk { legs: number[]; total: number; /** die Strecke als Linienzug, für den Bogen */ line: { x: number; z: number }[]; stops: { x: number; z: number; label: string }[]; lost: string[] }
/** Der Weg auf der fertigen Karte: Start, Ziele, Boss, Ende */
export function walkOf(map: LevelMap): Walk {
  const mask = walkMask(map, 0.55), W = map.w * 2, tag = (t: string) => map.rooms.find((r) => r.tags.includes(t)), marks = map.rooms.filter((r) => r.tags.some((v) => v.startsWith('mark:'))).sort((a, b) => mark(a.tags) - mark(b.tags)), boss = map.rooms.find((r) => r.type === 'boss'), end = tag('end');
  const goal = (r: { id: number; x: number; z: number }) => map.interactables.find((i) => i.kind === 'quest' && i.roomId === r.id && i.data.n >= 0) ?? r, stops: Walk['stops'] = [{ ...map.spawn, label: 'S' }, ...marks.map((r, n) => ({ x: goal(r).x, z: goal(r).z, label: String(n + 1) })), ...(boss && !marks.length ? [{ x: boss.x, z: boss.z, label: 'B' }] : []), ...(end && end.type !== 'start' ? [{ x: end.x, z: end.z, label: 'E' }] : [])];
  const out: Walk = { legs: [], total: 0, line: [], stops, lost: [] }, near = (d: Float32Array, p: { x: number; z: number }) => { let best = -1; const R = 7; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const k = (Math.floor(p.z * 2) + j) * W + Math.floor(p.x * 2) + i, v = d[k] ?? Infinity; if (v < Infinity && (best < 0 || Math.hypot(i, j) * 0.5 + v < out.legs.at(-1)!)) { best = k; out.legs[out.legs.length - 1] = Math.hypot(i, j) * 0.5 + v; } } return best; };
  // Nebelmeer: Liegt das nächste Ziel auf einer anderen Insel, zählt der Fußweg zum Anleger, der Kurs übers Wasser und der Weg vom nächsten Anleger
  const L = map.sea?.landings ?? [], legs = map.sea?.quest?.legs ?? [], foot = (p: { x: number; z: number }, q: { x: number; z: number }) => { const d = field(mask, W, q.x, q.z, 3); out.legs.push(Infinity); const at = near(d, p), v = out.legs.pop()!; return at < 0 ? Infinity : v; };
  const wade = (n: number): boolean => { let at: { x: number; z: number } = stops[n - 1]!, sum = 0; const to = stops[n]!; for (let k = 0; k <= legs.length; k++) { const direct = foot(at, to); if (direct < Infinity) { out.legs.push(sum + direct); return true; } const leg = legs.find(([i]) => foot(at, L[i]!) < Infinity); if (!leg) return false; const c = courseLength(map, false, { x: L[leg[0]]!.bx, z: L[leg[0]]!.bz }, leg[1]); if (c === Infinity) return false; sum += foot(at, L[leg[0]]!) + c; at = L[leg[1]]!; } return false; };
  for (let n = 1; n < stops.length; n++) {
    if (legs.length) { if (!wade(n)) { out.lost.push(`${stops[n - 1]!.label}→${stops[n]!.label}`); out.legs.push(0); } continue; }
    const d = field(mask, W, stops[n]!.x, stops[n]!.z, 3), a = stops[n - 1]!; out.legs.push(Infinity); let at = near(d, a); if (at < 0) { out.lost.push(`${a.label}→${stops[n]!.label}`); out.legs[n - 1] = 0; continue; }
    for (let guard = 0; guard < 4000 && d[at]! > 0; guard++) { out.line.push({ x: ((at % W) + 0.5) / 2, z: (Math.floor(at / W) + 0.5) / 2 }); let to = at; for (const o of [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) if (d[at + o]! < d[to]!) to = at + o; if (to === at) break; at = to; } out.line.push(stops[n]!);
  }
  out.total = out.legs.reduce((a, b) => a + b, 0); return out;
}
const mark = (tags: string[]) => Number(tags.find((t) => t.startsWith('mark:'))!.slice(5));
/** Was sich erst auf der fertigen Karte zeigt: alles erreichbar, Weg so lang wie gezeichnet, Lasten nah am Weg */
export function mapFlaws(m: Mission, map: LevelMap): string[] {
  const out: string[] = [], w = walkOf(map), [lo, hi] = LENGTH[m.rank]; if (w.lost.length) out.push(`Regel 2: kein Fußweg ${w.lost.join(', ')}`);
  else if (w.total < lo * REAL[0] || w.total > hi * REAL[1]) out.push(`Regel 3: Fußweg ${Math.round(w.total)} m statt ${lo} bis ${hi} m (${w.legs.map(Math.round).join(' + ')})`);
  if (m.text.kind === 'salvage') { const s = m.site, way = routeOf(s) ?? [], l = s.layout!; for (const [n, k] of s.marks.entries()) { const r = map.rooms.find((q) => q.tags.includes(`mark:${n}`)), i = map.interactables.find((q) => q.kind === 'quest' && q.data.n === n); if (!r || !i || !way.includes(k)) continue; const d = Math.hypot(i.x - r.x, i.z - r.z); if (d > CARRY) out.push(`Regel 4: Last ${n + 1} liegt ${Math.round(d)} m vom Hauptweg in ${l.nodes[k]![0]} ${k}`); } }
  return out;
}

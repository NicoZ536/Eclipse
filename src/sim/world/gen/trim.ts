/**
 * Nachlese auf der fertigen Karte. Das Raster der Umrisse ist gröber als die Modelle: Was sich nach strengem Maß (`close`) noch berührt, rückt eine Handbreit, Kleines ohne Platz entfällt.
 * Verändert nur Zierrat, dazu Fundstücke, an die sonst niemand herankäme oder die niemand sähe (`atHand`). Was Hohes verdeckt, das man finden soll, macht `reveal` frei. Gelände, Wege, Tore, Ziele und Bauten bleiben, wie sie sind, und es wird nicht gewürfelt: Ein gespeicherter Lauf findet dieselbe Karte vor.
 */
import { exact } from '../../../core/exact';
import { GROUND, SOLID } from '../../../contracts/ids';
import type { LevelMap, PropPlacement } from '../../../contracts/sim';
import { hypot } from '../../../core/math';
import { bodiesOf, bodyDist } from '../../colliders';
import { loose, rooted } from './mingle';
import { COLLIDE, LOW, OPENWORK } from './canvas';
import { SIZE, apart, close, jammed, propSpot, slab, thingSpot, veil, veiled, type Spot } from './outline';
import { FIXED, LANDMARKS, gateSpot, inWall } from './room';
import { offRoad } from './firm';
import { flood, overhang, reached, walkMask } from './validate';

const BUCKET = 4, /** ab hier (m²) gilt es als Berührung */ TOUCH = 0.015, /** und so wenig bleibt, wenn schon gerückt wird: Auf einer Böschung reicht ein Hauch, damit sich die Modelle doch treffen */ HINT = 0.004, /** Schritte in Metern */ INCHES = [0.12, 0.25, 0.4, 0.6, 0.85, 1.2, 1.6, 2.1], /** Windsteine dürfen weiter: An ihrem Schatten hängt eine Regel, sie entfallen nie */ STRIDES = [...INCHES, 2.7, 3.4, 4.2], TURNS = 16;
export class Around {
  private cells = new Map<number, Spot[]>();
  private each(s: Spot, fn: (k: number, l?: Spot[]) => void) { const r = s.shape.reach * s.scale + SIZE; for (let x = Math.floor((s.x - r) / BUCKET); x <= Math.floor((s.x + r) / BUCKET); x++) for (let z = Math.floor((s.z - r) / BUCKET); z <= Math.floor((s.z + r) / BUCKET); z++) { const k = (x + 64) * 4096 + z + 64; fn(k, this.cells.get(k)); } }
  add(s: Spot) { this.each(s, (k, l) => { if (l) l.push(s); else this.cells.set(k, [s]); }); }
  /** frei nach strengem Maß und nach dem des Kartenbaus */
  free(s: Spot, touch = TOUCH): boolean { let ok = true; this.each(s, (_, l) => { for (const o of l ?? []) if (ok && apart(s, o) && (close(s, o) > touch || jammed(s, o))) ok = false; }); return ok; }
  /** größte Berührung */
  worst(s: Spot): number { let w = 0; this.each(s, (_, l) => { for (const o of l ?? []) if (apart(s, o)) w = Math.max(w, close(s, o)); }); return w; }
}
interface Limits { /** unverrückbar */ keep?: (p: PropPlacement) => boolean; /** höchstens so weit */ reach?: number; /** nur diese dürfen weichen */ only?: (p: { x: number; z: number }) => boolean; /** schon aufgeräumt und unverändert: weicht nur Neuem und dem, was dafür rückt */ settled?: (q: { kind: string; x: number; z: number }) => boolean }
/** Wohin man vom Start aus zu Fuß kommt; auf See wird jede Insel von ihrem Anleger aus betreten */
function walked(m: LevelMap): Uint8Array {
  const mask = walkMask(m, 0.55), seen = flood(mask, m.w, m.spawn.x, m.spawn.z);
  for (const l of m.sea?.landings ?? []) { const isle = flood(mask, m.w, l.x, l.z); for (let i = 0; i < isle.length; i++) if (isle[i]) seen[i] = 1; }
  return seen;
}
/** Kommt man bis auf Armlänge (1,75 m) an den Ort heran? */
const nearby = (m: LevelMap, seen: Uint8Array, g: { x: number; z: number }) => { for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (hypot(dx, dz) <= 3.5 && seen[(Math.floor(g.z * 2) + dz) * m.w * 2 + Math.floor(g.x * 2) + dx]) return true; return false; };
/** Ab diesem verdeckten Anteil übersieht man ein Ding: Das Sichtfenster öffnet sich nur um Figuren */ const LOST = 0.5;
/** Muss man es finden? Zerbrechliches ist Beiwerk, Geheimwände sind versteckt, Fußspuren haben kein eigenes Bild. */
const sought = (i: LevelMap['interactables'][number]) => i.kind !== 'breakable' && i.kind !== 'secret_wall' && (i.kind !== 'beat' || !!i.data.look);
const loot = (i: LevelMap['interactables'][number]) => (i.kind === 'resource' || i.kind === 'lore') && !i.data.event;
/** Steht Hohes zwischen der Kamera und einem Ziel, tritt seine niedrige Fassung an die Stelle, ohne Platz dafür entfällt es. Bauten bleiben, Wahrzeichen weichen nur dem, was man bedienen muss; Fundstücke rücken in `atHand` selbst beiseite. */
const worked = (i: LevelMap['interactables'][number]) => i.kind === 'beat' || i.kind === 'quest' || i.kind === 'sealed_gate';
function reveal(m: LevelMap, only: Limits['only'] = () => true): LevelMap {
  const goals = m.interactables.filter(sought), to = new Map<PropPlacement, PropPlacement | null>();
  for (const g of goals) {
    const by: { p: PropPlacement; bits: number }[] = []; let all = 0;
    for (const p of m.props) { if (p.hidden || !(p.kind in LOW || (p.kind === 'lantern' && worked(g))) || Math.abs(p.x - g.x) > 9 || Math.abs(p.z - g.z) > 9 || (Math.abs(p.x - g.x) < 0.3 && Math.abs(p.z - g.z) < 0.3)) continue; const q = to.has(p) ? to.get(p) : p, s = q && propSpot(q), bits = s ? veil(g, s) : 0; if (bits) { by.push({ p, bits }); all |= bits; } }
    if (veiled(all) <= LOST) continue;
    for (const { p } of by.sort((a, b) => veiled(b.bits) - veiled(a.bits))) {
      if (!only(p) || FIXED.test(p.kind) || (LANDMARKS.has(p) && !worked(g)) || goals.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3)) continue;
      /* Laternen werden schlank statt niedrig */ const slim = p.kind === 'lantern', kind = slim ? p.kind : LOW[p.kind], scale = Math.min(1.1, p.scale), low = kind ? { ...p, kind, scale, ...(slim ? { variant: 0 } : {}), collide: p.collide > 0 ? (COLLIDE[kind] ?? 0) * scale : 0 } : null, s = low && propSpot(low);
      to.set(p, s && veiled(veil(g, s)) <= LOST && !m.interactables.some((i) => { const t = thingSpot(i); return !!t && close(s, t) > TOUCH; }) && !m.props.some((o) => { if (o === p || o.hidden || Math.abs(o.x - p.x) > 8 || Math.abs(o.z - p.z) > 8) return false; const t = propSpot(o, true); return !!t && apart(s, t) && close(s, t) > TOUCH; }) ? low : null);
      all = 0; for (const o of by) { const q = to.has(o.p) ? to.get(o.p) : o.p, t = q && propSpot(q); if (t) all |= veil(g, t); } if (veiled(all) <= LOST) break;
    }
  }
  if (!to.size) return m; const dark = [...to.keys()].filter((p) => !to.get(p));
  return { ...m, props: m.props.flatMap((p) => { const q = to.get(p); return q === undefined ? [p] : q ? [q] : []; }), lights: m.lights.filter((l) => !dark.some((p) => p.x === l.x && p.z === l.z)) };
}
/** Abbaustellen, Aufzeichnungen und Zerbrechliches, an die niemand herankommt oder die ganz hinter Hohem liegen, rücken an die nächste freie Stelle. Hinter einer vereisten Tür ist alles nur durch sie zu erreichen, dort bleibt es. */
function atHand(m: LevelMap): LevelMap {
  const shut = new Set(m.rooms.filter((r) => r.tags.includes('annex')).map((r) => r.id)), seen = walked(m), high = m.props.flatMap((p) => { const s = p.hidden || loose(p.kind) ? null : propSpot(p); return s ? [s] : []; }),
    /* samt der Pfosten an beiden Enden */ grids = m.gates.filter((g) => g.look !== 'tide' && g.look !== 'hidden').map((g) => ({ ...gateSpot(g), shape: slab(g.len + 1.9, 0.9) })),
    dim = (g: { x: number; z: number }) => { let bits = 0; for (const l of [high, grids]) for (const s of l) if (Math.abs(s.x - g.x) < 12 && Math.abs(s.z - g.z) < 12) bits |= veil(g, s); return veiled(bits) > LOST; },
    all = new Around(), to = new Map<LevelMap['interactables'][number], { x: number; z: number }>();
  /** Kurbeln, die in einem anderen Ding stecken, und Fallen der Abläufe hinter einem Bau (Bühne, Haus) */
  const stuck = (i: LevelMap['interactables'][number]) => { if (i.kind !== 'crank') return false; const s = thingSpot(i); return !!s && (m.gates.some((g) => g.look !== 'tide' && close(gateSpot(g), s) > TOUCH) || m.interactables.some((o) => { const t = o === i ? null : thingSpot(o); return !!t && close(t, s) > TOUCH; })); };
  const off = m.interactables.filter((i) => !shut.has(i.roomId) && (loot(i) ? !nearby(m, seen, i) || dim(i) : i.kind === 'breakable' ? !i.data.event && !reached(seen, m.w, i.x, i.z, i.radius + 1.15) /* so weit schlägt man */ : stuck(i) || (i.kind === 'beat' && i.data.role === 'snare' && dim(i)))); if (!off.length) return m;
  /** Der feste Körper unter dem Bild geht mit */ const body = new Map<PropPlacement, LevelMap['interactables'][number]>(); for (const i of off) if (i.kind === 'beat') for (const p of m.props) if (p.hidden && p.x === i.x && p.z === i.z) body.set(p, i);
  for (const g of m.gates) if (g.look !== 'tide') all.add(gateSpot(g));
  for (const p of m.props) { const s = p.hidden ? null : propSpot(p, true); if (s) all.add(s); }
  for (const i of m.interactables) { const s = off.includes(i) ? null : thingSpot(i); if (s) all.add(s); }
  for (const i of off) {
    let at: { x: number; z: number } | null = null;
    for (let r = 0.5; r <= 6 && !at; r += 0.5) for (let k = 0; k < TURNS && !at; k++) {
      const a = (k / TURNS) * Math.PI * 2, x = i.x + exact.sin(a) * r, z = i.z + exact.cos(a) * r, s = thingSpot({ ...i, x, z });
      if (seen[Math.floor(z * 2) * m.w * 2 + Math.floor(x * 2)] && (!s || all.free(s)) && !dim({ x, z })) at = { x, z };
    }
    if (!at) continue;
    to.set(i, at); const s = thingSpot({ ...i, ...at }); if (s) all.add(s);
  }
  return to.size ? { ...m, ...(body.size ? { props: m.props.map((p) => { const i = body.get(p), at = i && to.get(i); return at ? { ...p, ...at } : p; }) } : {}), interactables: m.interactables.map((i) => ({ ...i, ...to.get(i) })) } : m;
}
export const trim = (m: LevelMap, o: Limits = {}): LevelMap => { const next = tidy(m, o); return o.keep ? next : atHand(moored(beds(poles(brim(foothold(reveal(next, o.only), o.only), o.only), o.only), o.only), o.only)); };

/** An der Kette läuft um jede Plattform ein Geländer. Was auf der Kante steht, drängt es hinaus in die Luft oder reißt eine Lücke: Kleines Gut rückt bis hinter die Schiene. */
const RAIL = 0.5, CURB = [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]] as const;
/** Gehört ans Ufer oder wächst dort */ const SHORE = /^(boat|boat_wreck|reeds|kelp|coral|arch|arch_broken|sun_gate|stilt_hut|ship_stern|ship_rib|mooring|sea_stack|driftwood|rock|rubble|bones|shells|vines|fern|bush|roots|fence|wall_ruin|portcullis|tree_.*|crystal_.*)$/;
function brim(m: LevelMap, only: Limits['only'] = () => true): LevelMap {
  const pools = m.regionId === 'sanctum' || m.regionId === 'mistsea'; const rails = m.regionId === 'skychain', /** Die gezeichnete Kante fällt eine Handbreit vor der Zelle ab */ gap = rails ? RAIL : 0.3; const abyss = (x: number, z: number) => { const i = Math.floor(z) * m.w + Math.floor(x); return !!m.solid[i] && m.fill[i] === SOLID.void; };
  /** Becken haben eine gemauerte Schwelle: Dort steht etwas ganz drinnen oder ganz draußen */ const wet = (x: number, z: number) => { const i = Math.floor(z) * m.w + Math.floor(x); return m.solid[i] ? (m.fill[i] === SOLID.water ? 1 : 0) : m.ground[i] === GROUND.shallow ? 1 : 2; };
  const astride = (s: Spot) => { const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, S = s.shape; let seen = 0; for (let i = 0; i < S.bits.length && seen !== 3; i++) if (S.bits[i]! & 1) { const x = s.x + S.xs[i]! * c + S.zs[i]! * n, z = s.z + S.zs[i]! * c - S.xs[i]! * n; for (const [a, b] of CURB) seen |= wet(x + a, z + b); } return seen === 3; };
  const near = pools ? astride : (s: Spot) => { const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, S = s.shape; for (let i = 0; i < S.bits.length; i++) { if (!(S.bits[i]! & 3)) continue; const x = s.x + S.xs[i]! * c + S.zs[i]! * n, z = s.z + S.zs[i]! * c - S.xs[i]! * n; for (const [a, b] of [[0, 0], [gap, 0], [-gap, 0], [0, gap], [0, -gap]] as const) if (abyss(x + a, z + b)) return true; } return false; };
  const home = (p: { x: number; z: number }) => !m.solid[Math.floor(p.z) * m.w + Math.floor(p.x)], props = m.props.map((p) => (p.hidden ? null : propSpot(p, true))), things = m.interactables.map((i) => thingSpot(i)), all = new Around(), late: { s: Spot; put: (x: number, z: number) => void; fine?: (x: number, z: number) => boolean }[] = []; let ways: ((p: PropPlacement) => boolean) | null = null;
  const to = new Map<number, PropPlacement | null>(), moved = new Map<LevelMap['interactables'][number], { x: number; z: number }>(), used = m.interactables.filter((i) => i.kind !== 'breakable');
  /* Ohne Geländer rücken nur Krüge und Fundstücke, um Requisiten kümmert sich `foothold` */ props.forEach((s, n) => { const p = m.props[n]!; if (!s) return; if ((rails || pools) && only(p) && home(p) && !SPANS.test(p.kind) && s.shape.reach * s.scale < (pools ? 2.4 : 1.7) && !(pools && SHORE.test(p.kind)) && !used.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3) && near(s)) late.push({ s, put: (x, z) => to.set(n, { ...p, x, z }), fine: (x, z) => p.collide <= 0 || (ways ??= offRoad(m))({ ...p, x, z }) }); else all.add(s); });
  /** Zwei Fässer ineinander: Das spätere rückt */ const twin = (s: Spot, n: number) => m.interactables[n]!.kind === 'breakable' && !m.interactables[n]!.data.stack && things.some((o, k) => k < n && !!o && m.interactables[k]!.kind === 'breakable' && !m.interactables[k]!.data.stack && hypot(o.x - s.x, o.z - s.z) < 1.6 && close(o, s) > TOUCH);
  things.forEach((s, n) => { const i = m.interactables[n]!; if (!s) return; if ((i.kind === 'breakable' || i.kind === 'resource' || i.kind === 'lore') && !i.data.event && home(i) && (near(s) || twin(s, n) || used.some((o) => o !== i && o.kind === 'landing' && jammed(s, thingSpot(o)!)))) late.push({ s, put: (x, z) => moved.set(i, { x, z }) }); else all.add(s); }); if (!late.length) return m;
  for (const { s, put, fine } of late) { const { x, z } = s; let ok = false; for (const r of s.thing ? [...INCHES, 1.7, 2.3, 3] : INCHES) { for (let k = 0; k < TURNS && !ok; k++) { const a = (k / TURNS) * Math.PI * 2; s.x = x + exact.sin(a) * r; s.z = z + exact.cos(a) * r; ok = home(s) && !near(s) && all.free(s, HINT) && (!fine || fine(s.x, s.z)); } if (ok) break; } if (ok) put(s.x, s.z); else { s.x = x; s.z = z; } all.add(s); }
  /* Kein Stück darf beim Rücken einen Durchgang zustellen: Dann bleibt alles Feste, wo es stand */ if ([...to].some(([n]) => m.props[n]!.collide > 0)) {
    const seen = walked(m), after = walked(swap(m, to)), shut = [...m.interactables, ...m.rooms].filter((g) => nearby(m, seen, g) && !nearby(m, after, g)); let cut = 0; for (let i = 0; i < seen.length; i++) if (seen[i] && !after[i]) cut++;
    if (shut.length || cut > 60) for (const n of [...to.keys()]) if (m.props[n]!.collide > 0) to.delete(n);
  }
  const next = to.size ? swap(m, to) : m; return moved.size ? { ...next, interactables: next.interactables.map((i) => ({ ...i, ...moved.get(i) })) } : next;
}
/** Bewuchs darf ineinander wachsen, eingefasste Beete nicht: Ein verstreutes, das in ein anderes ragt, entfällt. Schilf wächst nicht mitten aus Dielen. */
function beds(m: LevelMap, only: Limits['only'] = () => true): LevelMap {
  const kept: Spot[] = [], gone = new Map<number, null>(), planks = (x: number, z: number) => { const i = Math.floor(z) * m.w + Math.floor(x); return !m.solid[i] && m.ground[i] === GROUND.wood; };
  m.props.forEach((p, n) => { if ((p.kind === 'reeds' || p.kind === 'kelp') && !p.hidden && only(p) && [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([a, b]) => planks(p.x + a!, p.z + b!))) { gone.set(n, null); return; } const s = p.kind === 'flower_bed' && !p.hidden ? propSpot(p, true) : null; if (!s) return; if (only(p) && kept.some((o) => close(o, s) > 0.12)) gone.set(n, null); else kept.push(s); });
  return gone.size ? swap(m, gone) : m;
}
/** Ein Boot, das im Becken schwimmt, liegt nicht mit dem Rumpf auf dessen Kante: Es rückt ganz ins Wasser, in kleinen Becken ist es ein kleineres. */
const CURBS = 0.35;
function moored(m: LevelMap, only: Limits['only'] = () => true): LevelMap {
  if (m.regionId !== 'sanctum' && m.regionId !== 'mistsea') return m;
  const deep = (x: number, z: number) => { const i = Math.floor(z) * m.w + Math.floor(x); return !!m.solid[i] && m.fill[i] === SOLID.water; }, to = new Map<number, PropPlacement>(), others = m.props.flatMap((p) => (p.kind === 'boat' || p.hidden || loose(p.kind) ? [] : propSpot(p, true) ?? []));
  const dry = (s: Spot) => { const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, S = s.shape; let on = 0; for (let i = 0; i < S.bits.length; i++) if (S.bits[i]! & 7) { const x = s.x + S.xs[i]! * c + S.zs[i]! * n, z = s.z + S.zs[i]! * c - S.xs[i]! * n; /* samt der gemauerten Einfassung */ if (!deep(x - CURBS, z) || !deep(x + CURBS, z) || !deep(x, z - CURBS) || !deep(x, z + CURBS)) on++; } return on / S.bits.length; };
  m.props.forEach((p, n) => {
    if (p.kind !== 'boat' || p.hidden || !only(p) || !deep(p.x, p.z)) return; const s = propSpot(p, true); if (!s || dry(s) < 0.02) return; const near = others.filter((o) => hypot(o.x - p.x, o.z - p.z) < 9);
    for (const k of [1, 0.85, 0.72, 0.6]) for (const r of [0, 0.4, 0.8, 1.2, 1.7, 2.3]) for (let t = 0; t < (r ? TURNS : 1); t++) {
      const a = (t / TURNS) * Math.PI * 2; s.scale = p.scale * k; s.x = p.x + exact.sin(a) * r; s.z = p.z + exact.cos(a) * r; if (s.scale < 0.6 || dry(s) >= 0.02 || near.some((o) => jammed(o, s))) continue;
      to.set(n, { ...p, x: s.x, z: s.z, scale: s.scale, collide: p.collide * k }); return;
    }
  });
  return to.size ? swap(m, to) : m;
}
/** Leinen und Wimpel stehen auf zwei dünnen Pfosten. Die Umrisse sind dafür zu grob: Hier darf kein Pfosten in einem Tisch, Bogen oder Bottich stecken, sonst rückt die ganze Leine oder entfällt. */
const LINE = /^(bunting|laundry|lamp_line|cloth_line)$/;
function poles(m: LevelMap, only: Limits['only'] = () => true): LevelMap {
  const lines = m.props.flatMap((p, n) => (LINE.test(p.kind) && !p.hidden && only(p) ? [n] : [])); if (!lines.length) return m;
  const spots = m.props.map((p) => (p.hidden || loose(p.kind) || p.kind === 'fur_rug' || p.kind === 'straw_mat' || p.kind === 'plinth' ? null : propSpot(p, true))), things = m.interactables.flatMap((i) => thingSpot(i) ?? []), to = new Map<number, PropPlacement | null>();
  const inside = (s: Spot, x: number, z: number) => { const c = exact.cos(s.rot) / (s.scale * SIZE), n = exact.sin(s.rot) / (s.scale * SIZE), dx = x - s.x, dz = z - s.z, u = Math.floor(dx * c - dz * n) - s.shape.x0, v = Math.floor(dx * n + dz * c) - s.shape.z0; return u >= 0 && v >= 0 && u < s.shape.w && v < s.shape.h && (s.shape.grid[v * s.shape.w + u]! & 7) > 0; };
  const feet = (s: Spot, all = 1) => { const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, S = s.shape, out: { x: number; z: number }[] = []; for (let i = 0; i < S.bits.length; i++) if (S.bits[i]! & all) out.push({ x: s.x + S.xs[i]! * c + S.zs[i]! * n, z: s.z + S.zs[i]! * c - S.xs[i]! * n }); return out; };
  for (const n of lines) {
    const p = m.props[n]!, s = spots[n]; if (!s) continue; const far = (o: Spot) => hypot(o.x - p.x, o.z - p.z) > o.shape.reach * o.scale + s.shape.reach * s.scale + 1.5, near = [...spots.flatMap((o, k) => (o && k !== n && to.get(k) !== null && !far(o) ? [o] : [])), ...things.filter((o) => !far(o))], home = m.solid[Math.floor(p.z) * m.w + Math.floor(p.x)];
    /* über Bottiche, Käfige und Ziele hängt auch die Leine nicht */ const bad = () => feet(s).some((q) => near.some((o) => inside(o, q.x, q.z))) || feet(s, 63).some((q) => near.some((o) => (o.thing || o.kind === 'bath_tub' || o.kind === 'cage') && inside(o, q.x, q.z))); if (!bad()) continue; const { x, z } = s, round = new Around(); m.props.forEach((o, k) => { const q = k === n || o.hidden || to.get(k) === null || hypot(o.x - p.x, o.z - p.z) > 14 ? null : propSpot({ ...o, ...to.get(k) }, true); if (q) round.add(q); }); for (const o of things) if (!far(o)) round.add(o); let ok = false;
    for (const r of INCHES) { for (let k = 0; k < TURNS && !ok; k++) { const a = (k / TURNS) * Math.PI * 2; s.x = x + exact.sin(a) * r; s.z = z + exact.cos(a) * r; ok = m.solid[Math.floor(s.z) * m.w + Math.floor(s.x)] === home && !bad() && round.free(s, HINT); } if (ok) break; }
    to.set(n, ok ? { ...p, x: s.x, z: s.z } : null);
  }
  return to.size ? swap(m, to) : m;
}
/** Überspannt Löcher und Kanten mit Absicht oder hängt */ const SPANS = /^(chain_link|bridge_rail|jetty|boat|rail_track|lamp_line|bunting|cloth_line|laundry|nets|rift|great_nail|cargo_basket)$/;
/** Vor der Kante fällt der gezeichnete Grund schon ab: So weit bleibt Gerücktes davon weg */ const BRINK = [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]] as const;
/** Lagergut, das auf ebenem Grund steht */ const GOODS = /^(crate|barrel|urn|sacks|cart|sled|table|weapon_rack|brazier|torch|lantern|book_pile|garden_bench|firewood)$/;
/** So viel seiner Standfläche darf über dem Abgrund liegen; wer weiter hinausragt, rückt bis hierhin auf festen Grund */ const HANG = 0.25, FIRM = 0.08;
/** Festes, das zu einem guten Teil über einer Abbruchkante stünde, schwebte im Bild neben der Plattform: Es rückt auf den Grund oder entfällt. */
function foothold(m: LevelMap, only: Limits['only'] = () => true): LevelMap {
  const abyss = (x: number, z: number) => { const i = Math.floor(z) * m.w + Math.floor(x); return !!m.solid[i] && m.fill[i] === SOLID.void; }, open = (x: number, z: number) => abyss(x, z) && abyss(x + 0.15, z) && abyss(x - 0.15, z) && abyss(x, z + 0.15) && abyss(x, z - 0.15);
  const hang = (s: Spot) => { const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, S = s.shape; let all = 0, over = 0; for (let i = 0; i < S.bits.length; i++) { if (!(S.bits[i]! & 1)) continue; all++; const a = S.xs[i]!, b = S.zs[i]!; if (open(s.x + a * c + b * n, s.z + b * c - a * n)) over++; } return all ? over / all : 0; };
  /** Neben dem Abgrund fällt auch gesperrter Grund steil ab: Eine Tonne dort versänke an der Kante */ const slides = (p: PropPlacement) => { const i = Math.floor(p.z) * m.w + Math.floor(p.x); if (!GOODS.test(p.kind) || !m.solid[i]) return false; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (Math.abs(a) + Math.abs(b) < 3 && m.solid[i + a + b * m.w] && m.fill[i + a + b * m.w] === SOLID.void) return true; return false; };
  const loosely: number[] = [], spots = m.props.map((p, n) => { const s = p.hidden ? null : propSpot(p, true); if (s && only(p) && p.collide > 0 && !SPANS.test(p.kind) && (slides(p) || hang(s) > (p.kind in OPENWORK ? HANG / 2 : HANG)) /* ein Bogen steht nur auf zwei Füßen */ && !m.interactables.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3)) loosely.push(n); return s; }); if (!loosely.length) return m;
  const all = new Around(); spots.forEach((s, n) => { if (s && !loosely.includes(n)) all.add(s); }); for (const i of m.interactables) { const s = thingSpot(i); if (s) all.add(s); } for (const g of m.gates) if (g.look !== 'tide') { const s = gateSpot(g); all.add({ ...s, shape: slab(s.shape.w * SIZE + 0.6, s.shape.h * SIZE + 0.6) }); }
  const to = new Map<number, PropPlacement | null>(), before = walked(m), used = m.interactables.filter((i) => nearby(m, before, i));
  for (const n of loosely) {
    const p = m.props[n]!, s = spots[n]!, x = s.x, z = s.z; to.set(n, null);
    search: for (let r = 0.3; r <= 3.6; r += 0.3) for (let k = 0; k < TURNS; k++) {
      const a = (k / TURNS) * Math.PI * 2 + s.rot; s.x = x + exact.sin(a) * r; s.z = z + exact.cos(a) * r; if (abyss(s.x, s.z) || (GOODS.test(p.kind) && (!!m.solid[Math.floor(s.z) * m.w + Math.floor(s.x)] || BRINK.some(([a, b]) => abyss(s.x + a, s.z + b)))) || hang(s) > FIRM || !all.free(s, HINT)) continue;
      // Kein Weg darf dadurch enger werden: Was an Laufwegen läge, sucht weiter
      const q = { ...p, x: s.x, z: s.z }, own = bodiesOf(q); if (own.some((b) => bodyDist(b, m.spawn.x, m.spawn.z) < 3 || used.some((i) => bodyDist(b, i.x, i.z) < 2.1)) || !passable(m, to, q, n, before, used)) continue;
      to.set(n, q); all.add(s); break search;
    }
  }
  return swap(m, to);
}
/** Bleibt mit diesem Stück alles erreichbar, was vorher erreichbar war? */
function passable(m: LevelMap, to: ReadonlyMap<number, PropPlacement | null>, q: PropPlacement, n: number, before: Uint8Array, used: LevelMap['interactables']): boolean {
  const next = swap(m, new Map([...to, [n, q]])), after = walked(next); let cut = 0; for (let i = 0; i < before.length; i++) if (before[i] && !after[i]) cut++; return cut < 60 && [...used, ...m.rooms].every((g) => !nearby(m, before, g) || nearby(m, after, g));
}
/** Tauscht Requisiten nach Platz in der Liste aus, `null` entfällt; ihr Licht geht mit */
function swap(m: LevelMap, list: ReadonlyMap<number, PropPlacement | null>): LevelMap {
  const moved = new Map([...list].map(([n, p]) => [`${m.props[n]!.x},${m.props[n]!.z}`, p] as const));
  return { ...m, props: m.props.flatMap((p, n) => { const q = list.get(n); return q === undefined ? [p] : q ? [q] : []; }), lights: m.lights.flatMap((l) => { const q = moved.get(`${l.x},${l.z}`); return q === undefined ? [l] : q ? [{ ...l, x: q.x, z: q.z }] : []; }) };
}
/** Gleise rücken nie zur Seite, sonst bricht der Strang: Ein Stück wird etwas kürzer oder rutscht auf seiner eigenen Linie */
const RAILS = /^rail_track$/, SLIDE = [0, 0.15, -0.15, 0.3, -0.3, 0.5, -0.5], SHRINK = [1, 0.96, 0.92, 0.88, 0.82];
function inLine(s: Spot, free: (s: Spot) => boolean): boolean {
  const { x, z, scale } = s; for (const k of SHRINK) for (const d of SLIDE) { s.scale = scale * k; s.x = x + exact.sin(s.rot) * d; s.z = z + exact.cos(s.rot) * d; if (free(s)) return true; }
  s.x = x; s.z = z; s.scale = scale; return false;
}
function tidy(m: LevelMap, o: Limits): LevelMap {
  const all = new Around(), things = m.interactables, cell = (x: number, z: number) => Math.floor(z) * m.w + Math.floor(x), rest: { s: Spot; n: number; rank: number }[] = [];
  for (const g of m.gates) if (g.look !== 'tide') { const s = gateSpot(g); all.add({ ...s, shape: slab(s.shape.w * SIZE + 0.6, s.shape.h * SIZE + 0.6) }); }
  const news = new Around(), /** Dinge, die seit dem ersten Gang dazukamen */ add = (q: { kind: string; x: number; z: number }, s: Spot) => { all.add(s); if (o.settled && !o.settled(q)) news.add(s); };
  for (const i of things) { const s = thingSpot(i); if (s) add(i, s); /* Kurbeln und Hebel der Abläufe brauchen Platz für den Arm */ if (i.kind === 'beat' && (i.data.hand || i.data.arm)) all.add({ kind: 'griff', x: i.x, z: i.z, rot: 0, scale: 1, shape: slab(1.8, 1.8, true), thing: true }); }
  for (const f of m.folk ?? []) if (!f.path && !f.model.endsWith('_sit')) all.add(thingSpot({ kind: 'npc', data: {}, x: f.x, z: f.z, rot: f.rot })!);
  const stand = things.filter((i) => i.kind !== 'breakable'), own = (p: PropPlacement) => !loose(p.kind) && stand.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3);
  m.props.forEach((p, n) => { const s = p.hidden ? null : propSpot(p, true); if (!s) return; if (p.collide <= 0 && m.solid[cell(p.x, p.z)]) s.sag = true; if ((FIXED.test(p.kind) && p.kind !== 'wind_stone') || o.keep?.(p) || (o.only && !o.only(p)) || own(p)) add(p, s); else rest.push({ s, n, rank: loose(p.kind) ? 0 : s.shape.foot * p.scale * p.scale * (p.collide > 0 ? 1 : 0.4) }); });
  /** Festes darf keiner Arena den Kampfplatz nehmen: Dort weicht es nur nach außen */ const arenas = m.rooms.filter((r) => r.type === 'boss' || r.type === 'elite'), inward = (x: number, z: number, t: { x: number; z: number }) => arenas.some((r) => { const d = hypot(t.x - r.x, t.z - r.z); return d < r.r + 2 && d < hypot(x - r.x, z - r.z) - 0.01; });
  /** Hinter einer vereisten Tür steht eine gemauerte Halle, die der Kartenbau nicht kennt: Dort rückt nichts nach außen in die Wand */ const halls = m.rooms.filter((r) => r.tags.includes('annex')), walled = (x: number, z: number, t: { x: number; z: number }) => halls.some((r) => { const d = hypot(x - r.x, z - r.z); return d < r.r + 4 && hypot(t.x - r.x, t.z - r.z) > d + 0.02; });
  rest.sort((a, b) => b.rank - a.rank || a.n - b.n); const to = new Map<number, PropPlacement | null>(); let firm = false, /** nur wenn wirklich Festes rückt */ ways: ((p: PropPlacement) => boolean) | null = null;
  for (const { s, n } of rest) {
    if (o.settled?.(m.props[n]!) && news.free(s)) { all.add(s); continue; }
    const p = m.props[n]!, /* Farnwedel ragen feiner aus, als das Raster zeigt */ free = (t: number) => all.free(p.kind === 'fern' ? { ...s, scale: s.scale * 1.25 } : s, t), /* Bewuchs, Fels und Bäume haben ringsum Platz und rücken schon bei weniger */ touch = rooted(p.kind) && !p.soft /* Bild über einem festen Körper: Rückte es, stieße man daneben an */ ? 0.01 : TOUCH; if (!free(touch) && RAILS.test(p.kind)) {
      if (inLine(s, (q) => all.free(q))) to.set(n, { ...p, x: s.x, z: s.z, scale: s.scale }); else if (all.worst(s) > 0.03) { to.set(n, null); continue; }
    } else if (!free(touch)) {
      const x = s.x, z = s.z, i = cell(x, z), wild = rooted(p.kind) || !!m.solid[i], air = (ax: number, az: number, t: { x: number; z: number }) => Math.min(9, ...bodiesOf({ ...p, x: ax, z: az }).map((b) => bodyDist(b, t.x, t.z))); let ok = false;
      const room = () => p.collide <= 0 || (p.kind === 'wind_stone' /* steckt sonst im Tor fest; ob alle Wege bleiben, prüft der Schluss */ || (ways ??= offRoad(m))({ ...p, x: s.x, z: s.z })) && !stand.some((t) => { if (Math.abs(t.x - s.x) > 6 || Math.abs(t.z - s.z) > 6) return false; const d = air(s.x, s.z, t); return d < 1.3 && d < air(x, z, t); });
      for (const r of p.kind === 'wind_stone' ? STRIDES : INCHES) { if (ok || r > (o.reach ?? 9)) break; for (let k = 0; k < TURNS && !ok; k++) { const a = (k / TURNS) * Math.PI * 2 + s.rot; s.x = x + exact.sin(a) * r; s.z = z + exact.cos(a) * r; const j = cell(s.x, s.z); ok = m.solid[j] === m.solid[i] && m.fill[j] === m.fill[i] && free(HINT) && (wild || (!inWall(m, s) && overhang(m, s) < 0.28)) && !walled(x, z, s) && (p.collide <= 0 || !inward(x, z, s)) && room(); } }
      if (ok) { to.set(n, { ...p, x: s.x, z: s.z }); if (p.collide > 0) firm = true; if (o.settled) news.add(s); }
      else { s.x = x; s.z = z; if (!o.keep && p.kind !== 'wind_stone' && all.worst(s) > (loose(p.kind) || p.collide < 0.45 ? 0.03 : 0.07)) { to.set(n, null); continue; } }
    }
    all.add(s);
  }
  if (!to.size) return m;
  const build = (list: ReadonlyMap<number, PropPlacement | null>) => swap(m, list);
  const next = build(to); if (!firm) return next;
  // Kein Schritt darf jemandem den Weg nehmen: Im Zweifel bleibt Festes stehen, wo es war
  const goals = [...things, ...m.rooms];
  const before = walked(m), shut = (after: Uint8Array) => goals.filter((g) => nearby(m, before, g) && !nearby(m, after, g)), lost = (after: Uint8Array) => { let cut = 0; for (let i = 0; i < before.length; i++) if (before[i] && !after[i]) cut++; return cut; };
  const good = (after: Uint8Array) => lost(after) < 400 && !shut(after).length, after = walked(next); if (good(after)) return next;
  // zuerst nur, was den versperrten Zielen nahe steht, sonst alles
  const barred = shut(after), stays = (near: boolean) => build(new Map([...to].filter(([n, p]) => { const was = m.props[n]!; return !p || was.collide <= 0 || (near && !barred.some((g) => hypot(g.x - was.x, g.z - was.z) < 8)); }))), some = barred.length ? stays(true) : null;
  return some && good(walked(some)) ? some : stays(false);
}

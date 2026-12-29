/**
 * Nachlese auf der fertigen Karte. Das Raster der Umrisse ist gröber als die Modelle: Was sich nach strengem Maß (`close`) noch berührt, rückt eine Handbreit, Kleines ohne Platz entfällt.
 * Verändert nur Zierrat, dazu Fundstücke, an die sonst niemand herankäme oder die niemand sähe (`atHand`). Was Hohes verdeckt, das man finden soll, macht `reveal` frei. Gelände, Wege, Tore, Ziele und Bauten bleiben, wie sie sind, und es wird nicht gewürfelt: Ein gespeicherter Lauf findet dieselbe Karte vor.
 */
import { exact } from '../../../core/exact';
import type { LevelMap, PropPlacement } from '../../../contracts/sim';
import { hypot } from '../../../core/math';
import { bodiesOf, bodyDist } from '../../colliders';
import { loose, rooted } from './mingle';
import { COLLIDE, LOW } from './canvas';
import { SIZE, apart, close, jammed, propSpot, slab, thingSpot, veil, veiled, type Spot } from './outline';
import { FIXED, LANDMARKS, gateSpot, inWall } from './room';
import { flood, overhang, walkMask } from './validate';

const BUCKET = 4, /** ab hier (m²) gilt es als Berührung */ TOUCH = 0.015, /** und so wenig bleibt, wenn schon gerückt wird: Auf einer Böschung reicht ein Hauch, damit sich die Modelle doch treffen */ HINT = 0.004, /** Schritte in Metern */ INCHES = [0.12, 0.25, 0.4, 0.6, 0.85, 1.2, 1.6, 2.1], /** Windsteine dürfen weiter: An ihrem Schatten hängt eine Regel, sie entfallen nie */ STRIDES = [...INCHES, 2.7, 3.4, 4.2], TURNS = 16;
class Around {
  private cells = new Map<number, Spot[]>();
  private each(s: Spot, fn: (k: number, l?: Spot[]) => void) { const r = s.shape.reach * s.scale + SIZE; for (let x = Math.floor((s.x - r) / BUCKET); x <= Math.floor((s.x + r) / BUCKET); x++) for (let z = Math.floor((s.z - r) / BUCKET); z <= Math.floor((s.z + r) / BUCKET); z++) { const k = (x + 64) * 4096 + z + 64; fn(k, this.cells.get(k)); } }
  add(s: Spot) { this.each(s, (k, l) => { if (l) l.push(s); else this.cells.set(k, [s]); }); }
  /** frei nach strengem Maß und nach dem des Kartenbaus */
  free(s: Spot, touch = TOUCH): boolean { let ok = true; this.each(s, (_, l) => { for (const o of l ?? []) if (ok && apart(s, o) && (close(s, o) > touch || jammed(s, o))) ok = false; }); return ok; }
  /** größte Berührung */
  worst(s: Spot): number { let w = 0; this.each(s, (_, l) => { for (const o of l ?? []) if (apart(s, o)) w = Math.max(w, close(s, o)); }); return w; }
}
interface Limits { /** unverrückbar */ keep?: (p: PropPlacement) => boolean; /** höchstens so weit */ reach?: number; /** nur diese dürfen weichen */ only?: (p: PropPlacement) => boolean }
/** Wohin man vom Start aus zu Fuß kommt; auf See wird jede Insel von ihrem Anleger aus betreten */
function walked(m: LevelMap): Uint8Array {
  const mask = walkMask(m, 0.55), seen = flood(mask, m.w, m.spawn.x, m.spawn.z);
  for (const l of m.sea?.landings ?? []) flood(mask, m.w, l.x, l.z).forEach((v, i) => { if (v) seen[i] = 1; });
  return seen;
}
/** Kommt man bis auf Armlänge (1,75 m) an den Ort heran? */
const open = (m: LevelMap, seen: Uint8Array, g: { x: number; z: number }) => { for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (hypot(dx, dz) <= 3.5 && seen[(Math.floor(g.z * 2) + dz) * m.w * 2 + Math.floor(g.x * 2) + dx]) return true; return false; };
/** Ab diesem verdeckten Anteil übersieht man ein Ding: Das Sichtfenster öffnet sich nur um Figuren */ const LOST = 0.5;
/** Muss man es finden? Zerbrechliches ist Beiwerk, Geheimwände sind versteckt, Fußspuren haben kein eigenes Bild. */
const sought = (i: LevelMap['interactables'][number]) => i.kind !== 'breakable' && i.kind !== 'secret_wall' && (i.kind !== 'beat' || !!i.data.look);
const loot = (i: LevelMap['interactables'][number]) => (i.kind === 'resource' || i.kind === 'lore') && !i.data.event;
/** Steht Hohes zwischen der Kamera und einem Ziel, tritt seine niedrige Fassung an die Stelle, ohne Platz dafür entfällt es. Bauten bleiben, Wahrzeichen weichen nur dem, was man bedienen muss; Fundstücke rücken in `atHand` selbst beiseite. */
const worked = (i: LevelMap['interactables'][number]) => i.kind === 'beat' || i.kind === 'quest';
function reveal(m: LevelMap): LevelMap {
  const goals = m.interactables.filter(sought), to = new Map<PropPlacement, PropPlacement | null>();
  for (const g of goals) {
    const by: { p: PropPlacement; bits: number }[] = []; let all = 0;
    for (const p of m.props) { if (p.hidden || !(p.kind in LOW) || Math.abs(p.x - g.x) > 9 || Math.abs(p.z - g.z) > 9 || (Math.abs(p.x - g.x) < 0.3 && Math.abs(p.z - g.z) < 0.3)) continue; const q = to.has(p) ? to.get(p) : p, s = q && propSpot(q), bits = s ? veil(g, s) : 0; if (bits) { by.push({ p, bits }); all |= bits; } }
    if (veiled(all) <= LOST) continue;
    for (const { p } of by.sort((a, b) => veiled(b.bits) - veiled(a.bits))) {
      if (FIXED.test(p.kind) || (LANDMARKS.has(p) && !worked(g)) || goals.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3)) continue;
      const kind = LOW[p.kind], scale = Math.min(1.1, p.scale), low = kind ? { ...p, kind, scale, collide: p.collide > 0 ? (COLLIDE[kind] ?? 0) * scale : 0 } : null, s = low && propSpot(low);
      to.set(p, s && veiled(veil(g, s)) <= LOST && !m.interactables.some((i) => { const t = thingSpot(i); return !!t && close(s, t) > TOUCH; }) && !m.props.some((o) => { if (o === p || o.hidden || Math.abs(o.x - p.x) > 8 || Math.abs(o.z - p.z) > 8) return false; const t = propSpot(o, true); return !!t && apart(s, t) && close(s, t) > TOUCH; }) ? low : null);
      all = 0; for (const o of by) { const q = to.has(o.p) ? to.get(o.p) : o.p, t = q && propSpot(q); if (t) all |= veil(g, t); } if (veiled(all) <= LOST) break;
    }
  }
  if (!to.size) return m; const dark = [...to.keys()].filter((p) => !to.get(p));
  return { ...m, props: m.props.flatMap((p) => { const q = to.get(p); return q === undefined ? [p] : q ? [q] : []; }), lights: m.lights.filter((l) => !dark.some((p) => p.x === l.x && p.z === l.z)) };
}
/** Abbaustellen und Aufzeichnungen, an die niemand herankommt oder die ganz hinter Hohem liegen, rücken an die nächste freie Stelle. Hinter einer vereisten Tür ist alles nur durch sie zu erreichen, dort bleibt es. */
function atHand(m: LevelMap): LevelMap {
  const shut = new Set(m.rooms.filter((r) => r.tags.includes('annex')).map((r) => r.id)), seen = walked(m), high = m.props.flatMap((p) => { const s = p.hidden || loose(p.kind) ? null : propSpot(p); return s ? [s] : []; }),
    grids = m.gates.filter((g) => g.look !== 'tide' && g.look !== 'hidden').map((g) => ({ ...gateSpot(g), shape: slab(g.len, 0.6) })),
    dim = (g: { x: number; z: number }) => { let bits = 0; for (const l of [high, grids]) for (const s of l) if (Math.abs(s.x - g.x) < 12 && Math.abs(s.z - g.z) < 12) bits |= veil(g, s); return veiled(bits) > LOST; },
    all = new Around(), to = new Map<LevelMap['interactables'][number], { x: number; z: number }>();
  /** Kurbeln, die in einem anderen Ding stecken, und Fallen der Abläufe hinter einem Bau (Bühne, Haus) */
  const stuck = (i: LevelMap['interactables'][number]) => { if (i.kind !== 'crank') return false; const s = thingSpot(i); return !!s && (m.gates.some((g) => g.look !== 'tide' && close(gateSpot(g), s) > TOUCH) || m.interactables.some((o) => { const t = o === i ? null : thingSpot(o); return !!t && close(t, s) > TOUCH; })); };
  const off = m.interactables.filter((i) => !shut.has(i.roomId) && (loot(i) ? !open(m, seen, i) || dim(i) : stuck(i) || (i.kind === 'beat' && i.data.role === 'snare' && dim(i)))); if (!off.length) return m;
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
export const trim = (m: LevelMap, o: Limits = {}): LevelMap => { const next = tidy(m, o); return o.keep ? next : atHand(reveal(next)); };
function tidy(m: LevelMap, o: Limits): LevelMap {
  const all = new Around(), things = m.interactables, cell = (x: number, z: number) => Math.floor(z) * m.w + Math.floor(x), rest: { s: Spot; n: number; rank: number }[] = [];
  for (const g of m.gates) if (g.look !== 'tide') { const s = gateSpot(g); all.add({ ...s, shape: slab(s.shape.w * SIZE + 0.6, s.shape.h * SIZE + 0.6) }); }
  for (const i of things) { const s = thingSpot(i); if (s) all.add(s); /* Kurbeln und Hebel der Abläufe brauchen Platz für den Arm */ if (i.kind === 'beat' && (i.data.hand || i.data.arm)) all.add({ kind: 'griff', x: i.x, z: i.z, rot: 0, scale: 1, shape: slab(1.8, 1.8, true), thing: true }); }
  for (const f of m.folk ?? []) if (!f.path && !f.model.endsWith('_sit')) all.add(thingSpot({ kind: 'npc', data: {}, x: f.x, z: f.z, rot: f.rot })!);
  const stand = things.filter((i) => i.kind !== 'breakable'), own = (p: PropPlacement) => !loose(p.kind) && stand.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3);
  m.props.forEach((p, n) => { const s = p.hidden ? null : propSpot(p, true); if (!s) return; if (p.collide <= 0 && m.solid[cell(p.x, p.z)]) s.sag = true; if ((FIXED.test(p.kind) && p.kind !== 'wind_stone') || o.keep?.(p) || (o.only && !o.only(p)) || own(p)) all.add(s); else rest.push({ s, n, rank: loose(p.kind) ? 0 : s.shape.foot * p.scale * p.scale * (p.collide > 0 ? 1 : 0.4) }); });
  /** Festes darf keiner Arena den Kampfplatz nehmen: Dort weicht es nur nach außen */ const arenas = m.rooms.filter((r) => r.type === 'boss' || r.type === 'elite'), inward = (x: number, z: number, t: { x: number; z: number }) => arenas.some((r) => { const d = hypot(t.x - r.x, t.z - r.z); return d < r.r + 2 && d < hypot(x - r.x, z - r.z) - 0.01; });
  rest.sort((a, b) => b.rank - a.rank || a.n - b.n); const to = new Map<number, PropPlacement | null>(); let firm = false;
  for (const { s, n } of rest) {
    const p = m.props[n]!; if (!all.free(s)) {
      const x = s.x, z = s.z, i = cell(x, z), wild = rooted(p.kind) || !!m.solid[i], air = (ax: number, az: number, t: { x: number; z: number }) => Math.min(9, ...bodiesOf({ ...p, x: ax, z: az }).map((b) => bodyDist(b, t.x, t.z))); let ok = false;
      const room = () => p.collide <= 0 || !stand.some((t) => { if (Math.abs(t.x - s.x) > 6 || Math.abs(t.z - s.z) > 6) return false; const d = air(s.x, s.z, t); return d < 1.3 && d < air(x, z, t); });
      for (const r of p.kind === 'wind_stone' ? STRIDES : INCHES) { if (ok || r > (o.reach ?? 9)) break; for (let k = 0; k < TURNS && !ok; k++) { const a = (k / TURNS) * Math.PI * 2 + s.rot; s.x = x + exact.sin(a) * r; s.z = z + exact.cos(a) * r; const j = cell(s.x, s.z); ok = m.solid[j] === m.solid[i] && m.fill[j] === m.fill[i] && all.free(s, HINT) && (wild || (!inWall(m, s) && overhang(m, s) < 0.28)) && (p.collide <= 0 || !inward(x, z, s)) && room(); } }
      if (ok) { to.set(n, { ...p, x: s.x, z: s.z }); if (p.collide > 0) firm = true; }
      else { s.x = x; s.z = z; if (!o.keep && p.kind !== 'wind_stone' && all.worst(s) > (loose(p.kind) || p.collide < 0.45 ? 0.03 : 0.07)) { to.set(n, null); continue; } }
    }
    all.add(s);
  }
  if (!to.size) return m;
  const build = (list: ReadonlyMap<number, PropPlacement | null>): LevelMap => {
    const moved = new Map([...list].map(([n, p]) => [`${m.props[n]!.x},${m.props[n]!.z}`, p] as const)); // Ihr Licht geht mit
    return { ...m, props: m.props.flatMap((p, n) => { const q = list.get(n); return q === undefined ? [p] : q ? [q] : []; }), lights: m.lights.flatMap((l) => { const q = moved.get(`${l.x},${l.z}`); return q === undefined ? [l] : q ? [{ ...l, x: q.x, z: q.z }] : []; }) };
  };
  const next = build(to); if (!firm) return next;
  // Kein Schritt darf jemandem den Weg nehmen: Im Zweifel bleibt Festes stehen, wo es war
  const goals = [...things, ...m.rooms];
  const before = walked(m), shut = (after: Uint8Array) => goals.filter((g) => open(m, before, g) && !open(m, after, g)), lost = (after: Uint8Array) => { let cut = 0; for (let i = 0; i < before.length; i++) if (before[i] && !after[i]) cut++; return cut; };
  const good = (after: Uint8Array) => lost(after) < 400 && !shut(after).length, after = walked(next); if (good(after)) return next;
  // zuerst nur, was den versperrten Zielen nahe steht, sonst alles
  const barred = shut(after), stays = (near: boolean) => build(new Map([...to].filter(([n, p]) => { const was = m.props[n]!; return !p || was.collide <= 0 || (near && !barred.some((g) => hypot(g.x - was.x, g.z - was.z) < 8)); }))), some = barred.length ? stays(true) : null;
  return some && good(walked(some)) ? some : stays(false);
}

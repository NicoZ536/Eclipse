/**
 * Kolorierte Motive der Beute auf dem 96er-Raster, abgeleitet aus dem Bauplan: Tuschekontur, je Stoff ein Licht- und ein Schattenton, Schraffur in der Schattenseite.
 * Ohne Rahmen und Hintergrund, beides liefern Zelle und Seltenheit. Alles sind reine Pfade ohne Kennungen, sie dürfen also beliebig oft im Dokument stehen.
 */
import { weaponKin } from '../../contracts/ids';
import type { ItemBase } from '../../data/items/bases';
import { findBase } from '../../data/items';
import { LEGENDARIES } from '../../data/legendaryIds';
import { mark } from '../../data/items/looks/marks';
import { FAMILIES } from '../../data/items/wardrobe';
import { colorsOf, disc, mirror, type ItemLook, type Palette, type P2, type Solid, type Tone } from '../../data/items/looks/solids';
import { INK } from './engraving';
import { outlined, settled } from './outline';
import { limits, trace, traceSolids, type Shape } from './trace';
import { STUDIES, type Study } from './wareStudies';
import { CORONA, PAPER, center, mix, shadeOf, star, type Patch } from './wareTools';
export type { Patch } from './wareTools';

export const WARE_BOX = 96;
/** Grundformen, die es nur mythisch gibt */
export const MYTHIC_BASES: ReadonlySet<string> = new Set(LEGENDARIES.flatMap((l) => (l.mythic && l.base ? [l.base] : [])));
/** Abstand der Stichellinien */
const HATCH = 3.8;
const num = (v: number) => String(+v.toFixed(1));
export const path = (l: readonly P2[]): string => `M${l.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}Z`;
const reach = (l: readonly P2[]) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const [x, y] of l) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return { a, b, c, d, size: Math.max(b - a, d - c) }; };
/** Nimmt aus den Strecken `cut` (Anfang, Ende, Anfang …) alles heraus, was in einem der Durchbrüche liegt */
function without(cut: readonly number[], gaps: readonly (readonly number[])[]): number[] {
  let list: [number, number][] = []; for (let i = 0; i + 1 < cut.length; i += 2) list.push([cut[i]!, cut[i + 1]!]);
  for (const gap of gaps) for (let i = 0; i + 1 < gap.length; i += 2) { const [from, to] = [gap[i]!, gap[i + 1]!]; list = list.flatMap(([a, b]): [number, number][] => (to <= a || from >= b ? [[a, b]] : [...(from > a ? [[a, from] as [number, number]] : []), ...(to < b ? [[to, b] as [number, number]] : [])])); }
  return list.flat();
}
/** Stichellinien quer durch eine Fläche: Schnitt der Linienschar x − y = const mit dem Umriss */
function hatch(l: readonly P2[], step: number, hole?: readonly P2[], more?: readonly (readonly P2[])[]): string {
  let lo = Infinity, hi = -Infinity, d = ''; for (const [x, y] of l) { lo = Math.min(lo, x + y); hi = Math.max(hi, x + y); }
  for (let c = Math.ceil(lo / step) * step; c < hi; c += step) {
    const across = (ring: readonly P2[]) => { const o: number[] = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]!, a = p[0] + p[1] - c, b = q[0] + q[1] - c; if (a < 0 !== b < 0) o.push(p[0] + ((q[0] - p[0]) * a) / (a - b)); }); return o.sort((a, b) => a - b); };
    let cut = across(l); const gap = hole && !more ? across(hole) : []; if (hole && more) cut = without(cut, [hole, ...more].map(across)); else if (gap.length > 1 && cut.length > 1) { const [g0, g1] = [gap[0]!, gap[gap.length - 1]!]; cut = [cut[0]!, Math.min(cut[cut.length - 1]!, Math.max(cut[0]!, g0)), Math.max(cut[0]!, Math.min(cut[cut.length - 1]!, g1)), cut[cut.length - 1]!]; }
    for (let i = 0; i + 1 < cut.length; i += 2) if (cut[i + 1]! - cut[i]! > 1) d += `M${num(cut[i]!)} ${num(c - cut[i]!)}L${num(cut[i + 1]!)} ${num(c - cut[i + 1]!)}`;
  } return d;
}

const tones = (c: Palette, m: Tone): [light: string, shade: string] => (m === 'glow' ? [mix(c.glow, '#ffffff', 0.28), mix(c.glow, INK, 0.16)] : [mix(c[m], PAPER, m === 'dark' ? 0.24 : 0.32), mix(c[m], INK, 0.34)]);
/** Ragt eine Komposition über den Rand, rückt sie als Ganzes zusammen, statt abgeschnitten zu werden */
function inside(l: Patch[]): Patch[] {
  const { a, b, c, d } = reach(l.flatMap((p) => p.pts)), M = 2, W = WARE_BOX - M; if (a >= M && c >= M && b <= W && d <= W) return l;
  const k = Math.min(1, (W - M) / (b - a), (W - M) / (d - c)), slide = (lo: number, hi: number) => Math.min(Math.max(48 - 48 * k, M - lo * k), W - hi * k), dx = slide(a, b), dy = slide(c, d), to = (q: P2[]): P2[] => q.map(([x, y]) => [x * k + dx, y * k + dy]);
  return l.map((p) => ({ ...p, pts: to(p.pts), dark: to(p.dark), ...(p.hole ? { hole: to(p.hole) } : {}), ...(p.more ? { more: p.more.map(to) } : {}) }));
}
const bases = new Map<string, Patch[]>(), PAIRS = new Set(['daggers', 'shadowblades']);
/** Neigung der Teile, damit Nachbarfamilien verschieden dastehen */
const LEAN: Partial<Record<ItemBase['slot'], number>> = { gloves: 0.42, boots: 0.2, helm: 0.13 };
/** Ecken des Wappens */
const BADGE = [8, 4, 6, 12, 5], SIGN_AT: Partial<Record<ItemBase['slot'], readonly [x: number, y: number, size: number]>> = { gloves: [48, 66, 21], legs: [48, 31, 21], boots: [40, 39, 20] };
function patchOf(s: Shape, to: (p: P2) => P2, c: Palette): Patch {
  const pts = s.pts.map(to), [light, shade] = s.c ? [mix(s.c, PAPER, 0.24), mix(s.c, INK, 0.34)] : tones(c, s.m); let dark: P2[];
  if (s.halves) { const [a, d] = s.halves.map((h) => h.map(to)) as [P2[], P2[]], [ax, ay] = center(a), [dx, dy] = center(d); dark = ax * 0.62 + ay * 0.78 > dx * 0.62 + dy * 0.78 ? a : d; } else { const [x, y] = center(pts); dark = shadeOf(pts, [x + 1, y + 1]); }
  return { pts, ...(s.hole ? { hole: s.hole.map(to) } : {}), ...(s.more ? { more: s.more.map((h) => h.map(to)) } : {}), light, shade, dark, tone: s.m };
}
/** Die Datei eines Beinteils zeigt nur das linke Bein; im Gepäck sitzt es zweimal an der Hose mit Gürtel, die der Bauplan mitbringt */
function trousers(look: ItemLook, one: Shape[]): Shape[] {
  const [left, , ...belt] = look.item!, bare = (s: Solid): Solid => (s.k === 'group' ? { ...s, items: s.items.filter((q) => !look.main.includes(q)) } : s), shift = left!.k === 'group' ? left!.at[0] : 0;
  const leg = bare(left!), at = (side: 1 | -1) => { const to = (l: P2[]): P2[] => l.map(([x, y]) => [(x + shift) * side, y]); return one.map((s): Shape => ({ ...s, pts: to(s.pts), ...(s.hole ? { hole: to(s.hole) } : {}), ...(s.more ? { more: s.more.map(to) } : {}), ...(s.halves ? { halves: [to(s.halves[0]), to(s.halves[1])] as [P2[], P2[]] } : {}) })); };
  return [...traceSolids([leg, mirror(leg)], 0, 1), ...at(1), ...at(-1), ...traceSolids(belt, 0, 1)];
}
/** Alle Flächen eines Bauplans, ins Feld eingepasst. Bei Einzelstücken und Set-Teilen kommt die Handarbeit aus wareStudies.ts dazu. */
export function patches(b: ItemBase): Patch[] {
  const known = bases.get(b.id); if (known) return known;
  /** Ein fertiges Modell zeigt schon alles, was die Handarbeit am Stück selbst hinzufügt; was darum schwebt, bleibt */
  const shaped = !!outlined(b.id), own = STUDIES[b.id], study: Study | undefined = shaped && !own?.under && !own?.over ? undefined : own;
  const look = b.look!(), c = colorsOf(look), out: Patch[] = [], zoom = study?.zoom ?? 1, [ox, oy] = study?.at ?? [0, 0], sign = SIGN_AT[b.slot], nth = b.id.startsWith('a_') ? FAMILIES.findIndex((f) => b.id.endsWith(`_${f.id}`)) : -1, turn = (nth + Math.floor(nth / 9)) % 3;
  /** Nachbarn aus demselben Gebiet zeigen in verschiedene Richtungen und tragen anderen Grundstoff */
  const lean = nth >= 0 && turn ? LEAN[b.slot] : undefined; let flip = lean && turn === 2 ? -1 : 1;
  if (sign && nth >= 0 && turn) c.grip = turn === 1 ? mix(c.wood, c.trim, 0.25) : mix(c.stone, c.cloth, 0.4);
  const add = (list: Shape[], span: number, x: number, y: number) => {
    const [x0, x1, y0, y1] = limits(list), k = (span * zoom) / Math.max(x1 - x0, y1 - y0), px = x + ox - ((x0 + x1) / 2) * k * flip, py = y + oy + ((y0 + y1) / 2) * k, to = ([a, d]: P2): P2 => [px + a * k * flip, py - d * k];
    for (const s of list) out.push(patchOf(s, to, c));
  };
  // Paare und Schwert samt Schild werden eigens angeordnet: Im Bauplan liegen sie für das Zeichen zu eng beieinander
  if (look.side && look.item && PAIRS.has(b.weapon ?? '')) { add(traceSolids(look.side, -0.72, 2.1, outlined(b.id, '#side')), 84, 48, 48); add(traceSolids(look.main, 0.72, 2.1, outlined(b.id)), 84, 48, 48); }
  else if (look.side && weaponKin(b.weapon ?? '') === 'sword_shield') { add(traceSolids(look.main, 0.79, 2.3, outlined(b.id)), 88, 50, 46); add(traceSolids(look.side, 0, 1, outlined(b.id, '#side')), 64, 38, 57); }
  else if (b.slot === 'boots' && outlined(b.id)) add(traceSolids(look.main, lean ?? 0, 1, outlined(b.id)), 86, 48, 48); // schon gedreht und samt Schuh
  else if (b.slot === 'legs' && look.item && outlined(b.id)) add(trousers(look, outlined(b.id)!), 86, 48, 48);
  else add(trace(look, study?.tilt ?? lean ?? (weaponKin(b.weapon ?? '') === 'totem' ? 0.79 : (b.slot === 'amulet' || b.slot === 'ring') && shaped ? 0 /* hängt oder steht; schräg stieße die Öse an den Stärker-Pfeil */ : undefined), 1.4, outlined(b.id)).list, 86, 48, 48);
  flip = 1;
  if (sign && nth >= 0) { // Hände, Beine und Füße zeigen das Wappen ihrer Familie, sonst glichen sie einander zu sehr
    const x = sign[0] + (lean ? (turn === 2 ? -1 : 1) * (b.slot === 'gloves' ? -7 : 2) : 0); add([{ pts: disc(0.055, BADGE[nth % BADGE.length]!, 1, nth % 2 ? 0 : Math.PI / BADGE[nth % BADGE.length]!), m: nth % 2 ? 'trim' : 'dark', z: 1 }], sign[2] + 5, x, sign[1]); add(traceSolids([mark(FAMILIES[nth]!.mark, 0.05, [0, 0, 0], nth % 2 ? 'dark' : 'trim')], 0, 1), sign[2] - 1.5, x, sign[1]);
  }
  const part = (l?: () => Patch[]) => l?.() ?? [], body = out.filter((p) => reach(p.pts).size > 3.4), done = [...part(study?.under), ...(shaped ? body : [...part(study?.behind), ...body, ...part(study?.work)]), ...part(study?.over)]; // Kleineres verschwimmt nur
  const fit = inside(done); if (settled(b.id)) bases.set(b.id, fit); return fit;
}
/** Güte in Formen: ab Gegenstandslevel 10 ein Glanzstern und eine Koronakante, Einzelstücke und Sets ein größerer Stern, Mythisches eine kleine schwarze Sonne */
export type Grade = 0 | 1 | 2 | 3;
export const gradeOf = (b: ItemBase, mythic = false): Grade => (mythic ? 3 : b.unique ? 2 : b.minLevel >= 10 ? 1 : 0);

function paint(l: readonly Patch[], grade: Grade): string {
  const whole = l.map((p) => path(p.pts)).join(''); let s = `<path d="${whole}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`; if (grade) s += `<path d="${whole}" fill="none" stroke="${CORONA}" stroke-width="1.3" stroke-linejoin="round" transform="translate(-1.5 -1.7)"/>`;
  for (const p of l) {
    const hole = p.hole ? [p.hole, ...(p.more ?? [])].map(path).join('') : '', size = reach(p.pts).size;
    s += `<path d="${path(p.pts)}${hole}" fill="${p.light}" fill-rule="evenodd" stroke="${INK}" stroke-width="${size > 14 ? 1.7 : 1.2}" stroke-linejoin="round"/>`;
    if (p.hole) { s += `<path d="${hatch(p.dark, HATCH, p.hole, p.more)}" stroke="${INK}" stroke-width="1" fill="none" opacity=".55"/>`; continue; }
    if (p.dark.length > 2) { s += `<path d="${path(p.dark)}" fill="${p.shade}"/>`; if (p.tone !== 'glow' && size > 9) { const h = hatch(p.dark, HATCH); if (h) s += `<path d="${h}" stroke="${INK}" stroke-width=".9" fill="none" opacity=".6"/>`; } }
  }
  return s;
}
const GLINTS: Record<Grade, readonly (readonly [number, number, number])[]> = { 0: [], 1: [[11, 85, 7]], 2: [[11, 85, 9]], 3: [] }; // oben rechts steht im Gepäck der Stärker-Pfeil
const cache = new Map<string, string>();
/** Inhalt eines 96er-SVG für eine Grundform mit Bauplan; `undefined` für den alten Bestand */
export function wareArt(baseId: string, mythic = false): string | undefined {
  const b = findBase(baseId); if (!b?.look) return undefined; const key = `${baseId}|${mythic}`; let s = cache.get(key); if (s) return s;
  const grade = gradeOf(b, mythic); s = paint(patches(b), grade);
  for (const [x, y, r] of GLINTS[grade]) s += `<path d="${path(star(x, y, r)[0]!.pts)}" fill="${PAPER}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
  if (grade === 3) { s += `<path d="${Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, r = i % 2 ? 10.5 : 13; return `M${num(14 + Math.cos(a - 0.2) * 7)} ${num(82 + Math.sin(a - 0.2) * 7)}L${num(14 + Math.cos(a) * r)} ${num(82 + Math.sin(a) * r)}L${num(14 + Math.cos(a + 0.2) * 7)} ${num(82 + Math.sin(a + 0.2) * 7)}Z`; }).join('')}" fill="${CORONA}" stroke="${INK}" stroke-width=".8"/><circle cx="14" cy="82" r="6.4" fill="${INK}" stroke="${CORONA}" stroke-width="1.5"/>`; }
  if (settled(baseId)) cache.set(key, s); return s;
}

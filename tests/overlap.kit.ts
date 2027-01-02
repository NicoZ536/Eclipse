/**
 * Misst, was auf einer fertigen Karte ineinandersteckt: am gezeichneten Modell, nicht an den Kollisionskreisen.
 * Jedes Modell wird zu gefüllten Würfeln von 10 cm; zwei Dinge stecken ineinander, wenn sich ihre Würfel um mehr als eine Handbreit decken.
 * Regeln und Ausnahmen: `ALLOWED`. Benutzt von tests/world.overlap.test.ts (Stichprobe) und e2e/freiraum.mjs (alle Karten).
 */
import * as THREE from 'three';
import '../src/sim/content';
import type { LevelMap } from '../src/contracts/sim';
import { createWorldUniforms } from '../src/render/core/world';
import { createBorders } from '../src/render/environment/borders';
import { buildField, propY, type Field } from '../src/render/environment/field';
import { buildGate } from '../src/render/environment/objects/gateModels';
import { createView } from '../src/render/environment/objects/kinds';
import { createMaterials } from '../src/render/environment/objects/materials';
import { Occluders } from '../src/render/environment/occluders';
import { themeOf } from '../src/render/environment/theme';
import type { EnvCtx, Placed } from '../src/render/environment/types';
import { findDef, propGeometry } from '../src/render/props';
import { qualityFor } from '../src/render/quality';
import { crowns, rooted } from '../src/sim/world/gen/mingle';
import { BAND, C, FLOOR, PERSON, solidOf, weld, type Solid } from '../tools/solid';
import { allowed } from './overlap.rules';

/** Weltbänder */ const WB = 0.2, W0 = -1.2;
export type Group = 'prop' | 'rand' | 'ding' | 'tor' | 'figur';
export interface Thing { group: Group; kind: string; variant?: number; x: number; z: number; y: number; rot: number; scale: number; sy: number; solid: Solid; /** steht auf gesperrtem Grund */ off: boolean; /** hängt mit Seil an einem Kran oder kommt von unten herauf */ held?: true; note?: string; bits?: { full: Uint32Array; core: Uint32Array } }
export interface Clash { a: Thing; b: Thing; /** gemeinsame Fläche in m² */ area: number; /** gemeinsamer Rauminhalt in m³ */ vol: number }

const merged = new Map<string, THREE.BufferGeometry>();
/** Alles Sichtbare einer Karte, wie das Spiel es zeichnet. */
export function thingsOf(map: LevelMap, o: { borders?: boolean } = {}): { things: Thing[]; field: Field } {
  const field = buildField(map), theme = themeOf(map), out: Thing[] = [], off = (x: number, z: number) => field.solidAt(x, z);
  const add = (group: Group, p: Placed, g: THREE.BufferGeometry, note?: string) => out.push({ group, kind: p.kind, variant: p.variant, x: p.x, z: p.z, y: p.y ?? field.heightAt(p.x, p.z) - 0.03, rot: p.rot, scale: p.scale ?? 1, sy: p.sy ?? p.scale ?? 1, solid: solidOf(g), off: off(p.x, p.z), ...(note ? { note } : {}) });
  const ctx = { root: new THREE.Group(), map, field, theme, q: qualityFor('low'), u: createWorldUniforms(), occluders: new Occluders(), place: (p: Placed) => { if (findDef(p.kind)) add('rand', p, propGeometry(p.kind, p.variant, theme)); }, light() {}, material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx;
  for (const p of map.props) if (!p.hidden) add('prop', { ...p, y: propY(field, p) }, propGeometry(p.kind, p.variant, theme));
  if (o.borders !== false) createBorders(ctx);
  const M = createMaterials(ctx);
  map.interactables.forEach((i, n) => {
    const full = { progress: 0, ...i, id: n + 1 }, v = createView(ctx, M, full); if (!v) return; const person = i.kind === 'npc';
    const key = `${theme.id}/${i.kind}/${JSON.stringify(i.data)}/${i.state}/${i.kind === 'lore' ? (n + 1) % 3 : i.kind === 'breakable' ? (n + 1) % 3 : i.kind === 'quest' ? i.rot.toFixed(2) : ''}`;
    let g = merged.get(key); if (!g) { try { v.root.visible = true; v.draw(full, 0.016, 0, { state: { interactables: [], actors: [] } } as never, new THREE.PerspectiveCamera()); } catch { /* Bewegung braucht die Welt; die Teile stehen trotzdem */ } const rot = v.root.rotation.y; void rot; const w = person ? PERSON : weld(v.root); if (!w) { v.dispose(); return; } g = w; merged.set(key, g); }
    add(person ? 'figur' : 'ding', { kind: i.kind, variant: 0, x: i.x, z: i.z, rot: v.root.rotation.y, scale: v.root.scale.x }, g, i.kind === 'quest' ? String(i.data.look ?? '') : i.kind === 'breakable' || i.kind === 'beat' ? String(i.data.look ?? '') : undefined); v.dispose();
    const high = i.kind === 'quest' ? Number(i.data.high ?? 0) : 0; if (high < 0 || (high > 0 && map.interactables.some((h) => h.data.role === 'hoist' && Math.hypot(h.x - i.x, h.z - i.z) < 0.01))) out.at(-1)!.held = true;
  });
  for (const g of map.gates) { if (g.look === 'hidden' || g.look === 'tide') continue; const len = Math.max(1.5, g.len), key = `${theme.id}/tor/${g.look}/${len.toFixed(1)}`; let q = merged.get(key);
    if (!q) { const b = buildGate(g.look, theme, len), root = new THREE.Group(), side = g.look === 'trunk' || g.look === 'cross' ? -len / 2 : 0; for (const part of [b.frame, b.move]) if (part) { const m = new THREE.Mesh(part.build(), new THREE.MeshBasicMaterial()); m.position.x = side; root.add(m); } const w = weld(root); if (!w) continue; q = w; merged.set(key, q); }
    add('tor', { kind: g.look, variant: 0, x: g.x, z: g.z, rot: g.rot }, q); }
  for (const f of map.folk ?? []) if (!f.path) add('figur', { kind: 'folk', variant: 0, x: f.x, z: f.z, rot: f.rot }, PERSON, f.model);
  M.dispose(); return { things: out, field };
}

/** Bitfelder über die Höhe der Welt statt des Modells */
function lift(t: Thing) {
  if (t.bits) return t.bits; const to = new Uint32Array(32); for (let b = 0; b < 32; b++) { const lo = t.y + (FLOOR + b * BAND) * t.sy, hi = lo + BAND * t.sy; for (let k = Math.max(0, Math.floor((lo - W0) / WB + 0.25)); k <= Math.min(31, Math.floor((hi - W0) / WB - 0.25)); k++) to[b] = to[b]! | (1 << k); }
  const map = (a: Uint32Array) => a.map((v) => { let r = 0; for (let b = 0; v; b++, v >>>= 1) if (v & 1) r |= to[b]!; return r; }); return (t.bits = { full: map(t.solid.full), core: map(t.solid.core) });
}
const ones = (v: number) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
export function clash(a: Thing, b: Thing): Clash | null {
  if (a.solid.cells.length * a.scale > b.solid.cells.length * b.scale) [a, b] = [b, a]; const A = lift(a), B = lift(b), S = a.solid, T = b.solid, ca = Math.cos(a.rot) * a.scale, sa = Math.sin(a.rot) * a.scale, cb = Math.cos(b.rot) / b.scale, sb = Math.sin(b.rot) / b.scale;
  // Was flach am Boden liegt, darf unter anderem liegen
  const from = Math.max(0, Math.min(31, Math.ceil((Math.max(a.y, b.y) + (crowns(a.kind, b.kind) ? 0.35 /* Wurzelteller wachsen zusammen */ : 0.14) - W0) / WB))), top = crowns(a.kind, b.kind) ? Math.min(32, from + 7) : 32, high = ((top > 31 ? 0xffffffff : 2 ** top - 1) & (0xffffffff << from)) >>> 0, cell = (C * a.scale) ** 2; let area = 0, vol = 0;
  for (const i of S.cells) {
    const f = A.full[i]! & high; if (!f) continue; const lx = ((i % S.w) + S.x0 + 0.5) * C, lz = (Math.floor(i / S.w) + S.z0 + 0.5) * C, dx = a.x + lx * ca + lz * sa - b.x, dz = a.z + lz * ca - lx * sa - b.z, u = Math.floor((dx * cb - dz * sb) / C) - T.x0, v = Math.floor((dx * sb + dz * cb) / C) - T.z0;
    if (u < 0 || v < 0 || u >= T.w || v >= T.h) continue; const j = v * T.w + u, n = ones((f & B.core[j]!) | (A.core[i]! & high & B.full[j]!)); if (n) { area += cell; vol += n * WB * cell; }
  }
  return area ? { a, b, area, vol } : null;
}
/** Ab hier sieht man es: eine Handbreit Tiefe auf einer Handbreit Breite */
export const LIMIT = { area: 0.05, vol: 0.012 };
/** Alle Paare, die ineinanderstecken; `raw` lässt auch die erlaubten stehen. Randstücke untereinander bilden eine geschlossene Kulisse und zählen nicht. */
export function clashes(things: Thing[], raw = false): Clash[] {
  const B = 4, grid = new Map<number, number[]>(), out: Clash[] = [], seen = new Set<number>(), n = things.length;
  things.forEach((t, k) => { const r = t.solid.reach * t.scale; for (let x = Math.floor((t.x - r) / B); x <= Math.floor((t.x + r) / B); x++) for (let z = Math.floor((t.z - r) / B); z <= Math.floor((t.z + r) / B); z++) { const q = (x + 64) * 4096 + z + 64, l = grid.get(q); if (l) l.push(k); else grid.set(q, [k]); } });
  for (const l of grid.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = things[l[i]!]!, b = things[l[j]!]!; if (a.group === 'rand' && b.group === 'rand') continue; const r = (a.solid.reach * a.scale + b.solid.reach * b.scale); if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > r * r) continue;
    const key = Math.min(l[i]!, l[j]!) * n + Math.max(l[i]!, l[j]!); if (seen.has(key)) continue; seen.add(key); const c = clash(a, b); if (c && c.area >= LIMIT.area && c.vol >= LIMIT.vol && (raw || !allowed(c))) out.push(c);
  }
  return out;
}
export const tell = (m: LevelMap, c: Clash) => `${m.regionId}/${m.seed} ${name(c.a)} in ${name(c.b)} bei ${c.a.x.toFixed(1)},${c.a.z.toFixed(1)}: ${c.area.toFixed(2)} m², ${(c.vol * 1000).toFixed(0)} l`;
export const name = (t: Thing) => `${t.group === 'prop' ? '' : t.group + ':'}${t.kind}${t.note ? '(' + t.note + ')' : ''}`;
/** Was im Gelände steckt: Fläche, auf der Boden, Hang oder Düne mehr als kniehoch im Modell steht. Was in Fels und Wand gehört (`rooted`) oder dort hingestellt wurde, zählt nicht. */
export function buried(things: Thing[], field: Field): { t: Thing; area: number }[] {
  const out: { t: Thing; area: number }[] = []; for (const t of things) {
    if (t.off || (t.group !== 'prop' && t.group !== 'ding' && t.group !== 'figur') || t.kind === 'secret_wall' || t.kind === 'sun_shutter' || t.kind === 'ice_door' || rooted(t.kind)) continue; const S = t.solid, c = Math.cos(t.rot) * t.scale, s = Math.sin(t.rot) * t.scale, y = Math.max(0, t.y), k = Math.min(31, Math.floor((0.35 / t.sy - FLOOR) / BAND)); let area = 0;
    for (const i of S.cells) { if (!((S.full[i]! >>> k) & 1)) continue; const lx = ((i % S.w) + S.x0 + 0.5) * C, lz = (Math.floor(i / S.w) + S.z0 + 0.5) * C; if (field.heightAt(t.x + lx * c + lz * s, t.z + lz * c - lx * s) > y + 0.4) area += (C * t.scale) ** 2; }
    if (area > LIMIT.area) out.push({ t, area });
  } return out;
}

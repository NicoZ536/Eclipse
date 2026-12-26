/** Nichts bleibt liegen: Was je Umlauf entsteht, geht mit dem Umlauf. Gefunden mit e2e/umlauf.mjs. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import './modelle.dateien';
import '../src/sim/content';
import type { FigureLook, GearSlot } from '../src/contracts/sim';
import { ITEM_BASES as BASES } from '../src/data/items/bases';
import { cachedModels, createPreviewFigure, figureModel } from '../src/render/figures';
import { createLoot } from '../src/render/fx/loot';
import { createWorldUniforms } from '../src/render/core/world';
import { rollItem, sourcesOf } from '../src/sim/loot';
import { knownShadow } from '../src/render/figures/core/shadow';
import { qualityFor } from '../src/render/quality';
import { navOf } from '../src/sim/ai/nav';
import { World } from '../src/sim/World';
import { Space } from '../src/ui/hud/space';
import { setupFor, spec } from './helpers';

describe('Heldenmodelle', () => {
  it('was aus dem Vorrat fällt, geht auch von der Grafikkarte: gleich oder mit dem letzten Träger', () => {
    const q = qualityFor('low'), open = new Map<THREE.BufferGeometry, number>(), helms = BASES.filter((b) => b.slot === 'helm' && b.look).slice(0, 6), boots = BASES.filter((b) => b.slot === 'boots' && b.look).slice(0, 5), looks: FigureLook[] = helms.flatMap((h) => boots.map((b) => ({ weapon: 'daggers', armorTier: 1, weaponTier: 1, tint: '#5a3fa0', gear: { helm: h.id, boots: b.id } as Partial<Record<GearSlot, string>> })));
    expect(looks.length).toBeGreaterThan(20); const kept = createPreviewFigure('shade', looks[0]!, q), first = figureModel('shade', looks[0]!, 1);
    for (const [i, l] of looks.entries()) { const f = i ? createPreviewFigure('shade', l, q) : kept, m = figureModel('shade', l, 1); for (const g of [m.geometry, knownShadow(m.solid ?? m.geometry)]) if (g && !open.has(g)) { open.set(g, i); g.addEventListener('dispose', () => open.delete(g)); } if (i) f.dispose(); }
    const live = new Set([...cachedModels()].flatMap((m) => [m.geometry, knownShadow(m.solid ?? m.geometry)])); expect([...open].filter(([g]) => !live.has(g)).map(([, i]) => i).every((i) => i === 0)).toBe(true); expect(open.has(first.geometry)).toBe(true); // das getragene bleibt …
    kept.dispose(); expect(open.has(first.geometry)).toBe(false); // … bis es keiner mehr trägt
  });
});

/** Wie oft greift `fn` zu Listenfunktionen, die eine Funktion oder eine neue Liste brauchen? Der Speicherstand selbst taugt hier nicht: V8 legt für jede Kommazahl ein Kästchen an, Safari nicht. */
function helpers(fn: () => void): Record<string, number> {
  const P = Array.prototype as unknown as Record<string, (...x: unknown[]) => unknown>, seen: Record<string, number> = {}, was = { ...Object.fromEntries(['some', 'every', 'filter', 'map', 'sort', 'push', 'find', 'reduce', 'slice'].map((k) => [k, P[k]!])) };
  try { for (const k in was) P[k] = function (...x) { seen[k] = (seen[k] ?? 0) + 1; return was[k]!.apply(this, x); }; fn(); } finally { for (const k in was) P[k] = was[k]!; } return seen;
}
describe('Müll je Bild', () => {
  it('die Platzsuche der Anzeige legt nichts an, auch wenn sie lange sucht', () => {
    const s = new Space(); s.w = 852; s.h = 393; s.discs.push({ x: 426, y: 196, r: 150 }, { x: 120, y: 300, r: 90 }, { x: 760, y: 300, r: 90 }); const o = { x: 426, y: 196 };
    expect(helpers(() => { s.nearest(o, 18, 0.9); })).toEqual({}); expect(Math.hypot(o.x - 426, o.y - 196)).toBeGreaterThan(150);
  });
  it('ein Wegpunkt kostet einen Punkt, nicht eine Liste', () => {
    const w = new World(spec('woods', 3)), n = navOf(w), r = w.map.rooms, a = w.freeSpot(r[0]!.x, r[0]!.z, 0.5), b = w.freeSpot(r[1]!.x, r[1]!.z, 0.5); w.addPlayer(setupFor('guardian')); w.step(); let p: { x: number; z: number } | null | undefined; n.waypoint(a.x, a.z, b.x, b.z, 0.5); // beim ersten Mal entsteht das Wegenetz
    expect(helpers(() => { p = n.waypoint(a.x, a.z, b.x, b.z, 0.5); })).toEqual({}); expect(p).toBeTruthy(); expect(Math.hypot(p!.x - b.x, p!.z - b.z)).toBeLessThan(Math.hypot(a.x - b.x, a.z - b.z));
  });
});

describe('Beute am Boden', () => {
  it('die Stücke eines Gebiets sind auf der Grafikkarte, bevor das erste fällt, und gehen einzeln je Bild hinüber', () => {
    const noop = () => {}, scene = new THREE.Scene(), tex = { texture: new THREE.Texture() }, w = new World(spec('woods', 3)), me = w.addPlayer(setupFor('guardian')); w.step(); w.state.pickups.length = 0;
    const m = createLoot({ ctx: { scene, u: createWorldUniforms(), q: qualityFor('medium'), tex: { sprites: tex, detail: tex }, heightAt: () => 0, lights: { hold: noop, flash: noop, skip: { value: 0 } } }, emit: noop, decal: noop, debris: noop, rise: noop } as never), s = { state: w.state, map: w.map, localId: me.id, alpha: 1 } as never;
    /** Three.js lädt hoch, was an sichtbaren Netzen hängt. Zurück kommt, wie viel in diesem Bild neu ist (KB). */
    const sent = new WeakSet<object>(), draw = (): number[] => { const out: number[] = []; scene.traverseVisible((o) => { const g = (o as THREE.Mesh).geometry; if (!g) return; const drawn = ((o as THREE.Mesh).material as THREE.Material).visible; /* halbe Netze bekämen ein eigenes Programm */ if (drawn && (o as THREE.BatchedMesh).isBatchedMesh) expect(Object.keys(g.attributes)).toHaveLength(8); for (const a of [...Object.values(g.attributes), drawn ? g.index : null]) if (a && !sent.has(a)) { sent.add(a); out.push(((a as THREE.BufferAttribute).array?.byteLength ?? 0) / 1024); } }); return out; };
    let fields = 0; for (let i = 0; i < 1500; i++) { m.update!(1 / 60, s, null as never); const big = draw().filter((k) => k > 48); expect(big.length).toBeLessThan(2); fields += big.length; if (fields > 8) break; } expect(fields).toBe(9);
    for (let i = 0; i < 3; i++) m.update!(1 / 60, s, null as never); let item = rollItem(w, me, { at: sourcesOf('woods'), fit: true }); for (let i = 0; i < 200 && !BASES.find((b) => b.id === item.baseId)?.look; i++) item = rollItem(w, me, { at: sourcesOf('woods'), fit: true });
    w.spawnPickup({ kind: 'item', item, ownerId: me.id, amount: 1, x: me.x, z: me.z }); m.update!(1 / 60, s, null as never); expect(draw().filter((k) => k > 48)).toEqual([]);
    let shown = 0; scene.traverseVisible((o) => { if ((o as THREE.BatchedMesh).isBatchedMesh) shown++; }); expect(shown).toBe(1); m.dispose();
  });
});

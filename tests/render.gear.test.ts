/** Bodenstücke der Beute: Der Helfer (render/fx/gear.worker.ts) liefert dieselben Netze wie der Bau in der Seite, und ohne ihn baut die Seite selbst. */
import { afterEach, describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import './modelle.dateien';
import '../src/sim/content';
import { swaps } from '../src/core/swap';
import { localBases } from '../src/data/items';
import { gear, GearHelper, type GearJob, type GearNote } from '../src/render/fx/gear';
import { pieceOf, seedOf, type Piece } from '../src/render/fx/lootPieces';
import { stagedGeometry, stagePlan } from '../src/render/geo/stages';
import { sourcesOf } from '../src/sim/loot';

const pieces: Piece[] = localBases(sourcesOf('woods'), 'guardian').map((b) => ({ id: b.id, look: b.look!() })).slice(0, 12), real = gear.spawn, wait = () => new Promise((ok) => setTimeout(ok, 5));
/** Der echte Helfer im selben Faden; wie über die Fadengrenze kommt alles als Kopie an, übergebene Puffer sind danach leer */
async function helper() {
  const port = {} as { onmessage: (e: { data: GearJob }) => void; postMessage: (m: GearNote, hand?: ArrayBuffer[]) => void }; (globalThis as { self?: unknown }).self = port; await import('../src/render/fx/gear.worker');
  gear.spawn = () => { const w = { onmessage: null as ((e: { data: GearNote }) => void) | null, onerror: null, terminate() {}, postMessage: (m: GearJob) => { port.postMessage = (n, hand = []) => { const copy = structuredClone(n, { transfer: hand }); setTimeout(() => w.onmessage?.({ data: copy })); }; port.onmessage({ data: structuredClone(m) }); } }; return w; };
}
const fields = (g: THREE.BufferGeometry) => ({ ...Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, [a.itemSize, a.normalized, a.array]])), index: g.index!.array, stages: g.userData.stages, range: g.drawRange, ball: g.boundingSphere!.radius, box: [...g.boundingBox!.min, ...g.boundingBox!.max] });

describe('Bodenstücke im Helfer', () => {
  afterEach(() => { gear.spawn = real; swaps.clear(); });
  it('liefert Feld für Feld dieselben Netze in derselben Reihenfolge, genau einmal', async () => {
    await helper(); const h = new GearHelper(); expect(h.order(pieces, 'medium')).toBe(true); expect(h.take()).toBeNull(); for (let i = 0; i < 400 && h.busy; i++) await wait(); const got = h.take()!; expect(got.map((p) => p.id)).toEqual(pieces.map((p) => p.id)); expect(h.take()).toBeNull();
    got.forEach((p, i) => expect(fields(p.g), p.id).toEqual(fields(stagedGeometry(pieceOf(pieces[i]!, seedOf(i)), stagePlan('medium')))));
  });
  it('ohne Helfer, bei ausgetauschten Dateien oder nach einem Fehler ist die Seite an der Reihe', () => {
    const h = new GearHelper(); gear.spawn = () => null; expect(h.order(pieces, 'medium')).toBe(false); expect(h.busy).toBe(false); let fail: ((e: unknown) => void) | null = null, ended = 0;
    gear.spawn = () => ({ postMessage() {}, terminate() { ended++; }, onmessage: null, set onerror(f: ((e: unknown) => void) | null) { fail = f ?? fail; } }); swaps.set('models/x', 'y'); expect(h.order(pieces, 'medium')).toBe(false); swaps.clear();
    expect(h.order(pieces, 'medium')).toBe(true); expect(h.busy).toBe(true); fail!(0); expect([h.busy, h.take(), ended]).toEqual([false, null, 1]); expect(h.order([], 'medium')).toBe(false);
  });
});

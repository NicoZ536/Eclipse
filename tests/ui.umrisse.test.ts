/** Umrisse der Gegenstände kommen nach Art getrennt und erst auf Verlangen; Zeichen, die darauf warten, erscheinen von selbst. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Outlines } from '../src/data/items/looks/outlines';
import { allOutlines } from '../tools/modelle/umriss';

const SWORD = 'w_greatsword_judge', RING = 'j_ring', SHAPE: Outlines = { [SWORD]: [{ m: 'steel', z: 0, pts: [0, 0, 100, 0, 0, 900] }] };
/** Frischer Stand je Test: Einmal Geladenes bleibt sonst liegen */
async function fresh() {
  vi.resetModules(); const { IMPORTED } = await import('../src/render/imported/table'), shapes = await import('../src/ui/icons/outline'), { ITEM_BASES } = await import('../src/data/items');
  const ring = ITEM_BASES.find((b) => b.slot === 'ring' && b.look)!.id; IMPORTED.items[SWORD] = SWORD; IMPORTED.items[ring] = RING; return { ...shapes, ring };
}
/** Ersetzt den Abruf einer Art */
const loads = (late: unknown, load: () => Promise<Outlines>) => { (late as { load: () => Promise<Outlines> }).load = load; };
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Umrisse der Gegenstände', () => {
  it('eine Klinge holt nur die Waffen, und ihr Zeichen wartet auf sie', async () => {
    const m = await fresh(), asked: string[] = [], drawn: string[] = []; let give: (o: Outlines) => void = () => {};
    for (const [kind, late] of Object.entries(m.gearShapes)) loads(late, () => { asked.push(kind); return new Promise((ok) => { give = ok; }); });
    m.whenSettled('gibt es nicht', () => drawn.push('fremd')); m.whenSettled('a_helm_heavy_1', () => drawn.push('helm')); expect(drawn, 'ohne Modell sofort').toEqual(['fremd', 'helm']); expect(asked).toEqual([]);
    m.whenSettled(SWORD, () => drawn.push('sword')); expect(asked).toEqual(['weapons']); expect([drawn.includes('sword'), m.settled(SWORD), m.outlined(SWORD)]).toEqual([false, false, undefined]);
    give(SHAPE); await vi.advanceTimersByTimeAsync(200); expect(drawn).toEqual(['fremd', 'helm', 'sword']); expect(m.settled(SWORD)).toBe(true); expect(m.outlined(SWORD)![0]!.pts).toEqual([[0, 0], [0.1, 0], [0.1, 0.9]]);
    expect([m.settled(m.ring), asked]).toEqual([false, ['weapons']]); m.whenSettled(m.ring, () => {}); expect(asked).toEqual(['weapons', 'jewels']); await vi.advanceTimersByTimeAsync(5000); expect(drawn).toHaveLength(3);
  });
  it('eigene Sachen holen ihre Arten voraus, jede einmal', async () => {
    const m = await fresh(), asked: string[] = []; for (const [kind, late] of Object.entries(m.gearShapes)) loads(late, () => { asked.push(kind); return Promise.resolve(SHAPE); });
    m.fetchShapes([SWORD, SWORD, 'a_helm_heavy_1', 'gibt es nicht']); expect(asked).toEqual(['weapons']); await vi.advanceTimersByTimeAsync(0); expect(m.settled(SWORD)).toBe(true);
  });
  it('scheitert der Abruf, erscheint der Bauplan und später genau einmal das Richtige', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {}); const m = await fresh(); let n = 0; loads(m.gearShapes.weapons, async () => { if (++n < 5) throw new Error('Netz weg'); return SHAPE; });
    const states: boolean[] = []; m.whenSettled(SWORD, () => states.push(m.settled(SWORD))); await vi.advanceTimersByTimeAsync(8000); expect(states).toEqual([false]);
    await vi.advanceTimersByTimeAsync(60_000); expect([states, n]).toEqual([[false, true], 5]);
  });
  it('mit Modelldatei bleibt am Zeichen, was um das Stück schwebt; die Arbeit am Stück selbst entfällt', async () => {
    const m = await fresh(), { IMPORTED } = await import('../src/render/imported/table'), { findBase } = await import('../src/data/items'), { patches } = await import('../src/ui/icons/ware'), { STUDIES } = await import('../src/ui/icons/wareStudies');
    const ids = ['u_tyrants_chain', 'u_lullaby', 'u_empty_locket']; for (const id of ids) IMPORTED.items[id] = id;
    m.gearShapes.jewels.now = Object.fromEntries(ids.map((id) => [id, [{ m: 'trim' as const, z: 0, pts: [0, 0, 300, 0, 0, 300] }]]));
    for (const id of ids) {
      const { over, work } = STUDIES[id]!, floats = over?.() ?? [], drawn = patches(findBase(id)!), has = (p: { light: string }) => drawn.some((q) => q.light === p.light);
      expect(drawn, id).toHaveLength(1 + floats.length); expect(floats.every(has), id).toBe(true); if (work) expect(work().some((p) => has(p) && !floats.some((f) => f.light === p.light)), id).toBe(false);
    }
  });
  it('mehrere Durchbrüche bleiben offen, etwa zwischen den Speichen eines Rads', async () => {
    const m = await fresh(), { patches, wareArt } = await import('../src/ui/icons/ware'), { findBase } = await import('../src/data/items'), square = (x: number) => [x, 100, 100, 0, 0, 100, -100, 0];
    const shape = (more?: number[][]) => { m.gearShapes.jewels.now = { [RING]: [{ m: 'trim' as const, z: 0, pts: [0, 0, 900, 0, 0, 300, -900, 0], hole: square(100), ...(more ? { more } : {}) }] }; return m.outlined(m.ring)![0]!; };
    expect(shape().more).toBeUndefined(); expect(shape([square(400), square(700)]).more!.map((h) => h[0]![0])).toEqual([0.4, 0.7]);
    const drawn = patches(findBase(m.ring)!); expect(drawn).toHaveLength(1); expect(drawn[0]!.more).toHaveLength(2); const first = /<path d="([^"]*)" fill="#/.exec(wareArt(m.ring)!)![1]!; expect(first.match(/M/g), 'Umriss und drei Löcher').toHaveLength(4);
  });
  it('ein offenes Ringloch bekommt keinen dunklen Grund', () => {
    const rings = Object.entries(allOutlines().jewels).filter(([name]) => name.startsWith('j_ring_')); expect(rings.length).toBeGreaterThan(20);
    const covered = rings.filter(([, list]) => { const band = [...list].sort((a, b) => (b.hole?.length ?? 0) - (a.hole?.length ?? 0))[0]!, wide = (l: number[]) => { const x = l.filter((_, i) => i % 2 === 0); return Math.max(...x) - Math.min(...x); }; return !!band.hole && list.some((o) => o.c === '#2a2436' && wide(o.pts) > wide(band.hole!) * 0.7); });
    expect(covered.map(([name]) => name)).toEqual([]);
  });
});

/** Getragenes aus Modelldateien: Das Gepäckzeichen zeigt weiter Rumpf oder Hand, und die Form der Datei liegt an der Stelle des Bauplans. */
import { describe, expect, it } from 'vitest';
import { ITEM_BASES } from '../src/data/items';
import { gearGeometry, inBody } from '../src/render/fx/lootGear';
import type { MeshData } from '../src/render/imported/format';
import { trace, traceSolids, type Shape } from '../src/ui/icons/trace';

const key = (l: readonly Shape[]) => l.map((s) => `${s.m} ${s.pts.map((p) => p.map((v) => v.toFixed(4)).join()).join(' ')}`).sort();
describe('Zeichen getragener Stücke', () => {
  for (const slot of ['chest', 'gloves', 'legs', 'boots'] as const) it(slot, () => {
    let seen = 0;
    for (const b of ITEM_BASES) {
      const look = b.slot === slot ? b.look?.() : undefined; if (!look) continue; seen++;
      const plain = trace(look), dressed = trace(look, undefined, 1, traceSolids(look.main, 0, 1));
      expect(dressed.list.length, b.id).toBeGreaterThanOrEqual(plain.list.length); // Zier von Einzelstücken steht nur in `main`
      if (!b.unique) { const gap = plain.box.map((v, i) => Math.abs(v - dressed.box[i]!)); expect(Math.max(...gap), b.id).toBeLessThan(slot === 'boots' ? 0.05 : 0.02); } // Stiefel stehen im Zeichen schräg, ihre Umrisse kommen von vorn
      const own = key(plain.list), same = key(dressed.list).filter((k) => own.includes(k)); expect(same.length, b.id).toBeGreaterThan(0); // Rumpf und Hand unverändert
    }
    expect(seen).toBeGreaterThan(40);
  });
});
it('Beschläge eines Horns sind Reifen, keine Kugeln', () => {
  const horns = ITEM_BASES.filter((b) => b.slot === 'offhand' && /horn$/.test(b.name) && b.look); expect(horns.length).toBeGreaterThan(3);
  const round = (l: Shape['pts']) => { const [x, y] = [0, 1].map((k) => l.reduce((n, p) => n + p[k]!, 0) / l.length) as [number, number], r = l.map((p) => Math.hypot(p[0] - x, p[1] - y)); return Math.min(...r) > Math.max(...r) * 0.97 ? r[0]! : 0; };
  for (const b of horns) for (const s of trace(b.look!()).list) if (s.pts.length > 12) expect(round(s.pts), b.name).toBeLessThan(0.03); // nur die Kugel am Mundstück
});
/** Datei aus `n` gleichen Dreiecken in der Größe des Stücks */
const sheet = (n: number): MeshData => { const list = Array.from({ length: n * 3 }, (_, i) => i % 3); return { position: Float32Array.from([-0.1, -0.1, 0.02, 0.1, -0.1, 0.02, 0, 0.1, 0.02]), look: Uint8Array.from([0, 0, 0]), looks: [{ c: [1, 1, 1], chart: 0, tone: 'steel' }], lists: [[], list, list] } as unknown as MeshData; };
describe('Bodenstück getragener Stücke', () => {
  it('liegt mit Modelldatei an Rumpf und Hand, Beinschutz an beiden Beinen', () => {
    for (const slot of ['chest', 'gloves', 'legs', 'boots']) for (const b of ITEM_BASES.filter((e) => e.slot === slot && e.look)) {
      const look = b.look!(); expect(inBody(look), b.id).toBe(true);
      const [one, two] = [1, 2].map((n) => gearGeometry(look, 1, { main: sheet(n) }).index!.count); expect((two! - one!) / 3, b.id).toBe(slot === 'legs' ? 2 : 1);
    }
  });
});
describe('Bodenstück mit Gegenstück', () => {
  const count = (g: { index: { count: number } | null }) => g.index!.count / 3, paired = ITEM_BASES.filter((b) => b.look?.().side);
  it('zeichnet jedes Paar, Schild und jeden Ring genau einmal', () => {
    expect(paired.length).toBeGreaterThan(60);
    for (const b of paired) { const look = b.look!(); expect(count(gearGeometry(look)), b.id).toBe(count(gearGeometry({ ...look, item: look.item ?? [...look.main, ...look.side!], side: undefined }))); }
  });
  it('setzt bei Modelldateien beide Hände ein', () => {
    for (const b of ITEM_BASES.filter((e) => ['sword_shield', 'daggers', 'shadowblades'].includes(e.weapon ?? '') && e.look)) {
      const look = b.look!(), [one, two] = [1, 2].map((n) => count(gearGeometry(look, 1, { main: sheet(n), side: sheet(n) }))); expect(two! - one!, b.id).toBe(2);
    }
  });
  it('trägt die Zierde einer Datei am Helm, nicht lose', () => {
    for (const b of ITEM_BASES.filter((e) => e.slot === 'helm' && e.look)) { const look = b.look!(); expect(count(gearGeometry(look, 1, { main: sheet(1) })), b.id).toBeGreaterThan(20); }
  });
});

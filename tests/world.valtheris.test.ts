/** Abschnitte von Valtheris: Jeder ist vollständig gezeichnet, und keine zwei Requisiten stecken ineinander. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { bodiesOf, bodyDist, type Body } from '../src/sim/colliders';
import { mingles } from '../src/sim/world/gen/mingle';
import { jammed, propSpot } from '../src/sim/world/gen/outline';
import { VALTHERIS } from '../src/sim/world/gen/sections/valtheris';
import { drawn } from '../src/sim/world/gen/regions/valtheris_draw';
import { LOOKS } from '../src/sim/world/gen/regions/valtheris_looks';
import { generateLevel } from '../src/sim/world/generator';
import { PropDefs } from '../src/render/props/kit';
import '../src/render/props';
import { MISSIONS, specOf } from './missions.rules';

/** Häuserzeilen und Regalwände stehen Wand an Wand */ const ROW = new Set(['house_ruin+house_ruin', 'archive_shelf+archive_shelf', 'bookshelf+bookshelf']);
const gap = (a: Body, b: Body) => { let d = Infinity; for (let i = 0; i <= 8; i++) d = Math.min(d, bodyDist(b, a.x + (a.dx * i) / 8, a.z + (a.dz * i) / 8) - a.r, bodyDist(a, b.x + (b.dx * i) / 8, b.z + (b.dz * i) / 8) - b.r); return d; };

describe('Valtheris', () => {
  it('hat zu jedem Abschnitt eine Zeichnung mit allen Räumen und nur bekannten Requisiten', () => {
    expect(Object.keys(LOOKS).sort()).toEqual(VALTHERIS.map((s) => s.id).sort());
    for (const s of VALTHERIS) { const l = LOOKS[s.id]!; expect(Object.keys(l.rooms).sort(), s.id).toEqual(Object.keys(s.layout!.nodes).sort()); for (const r of Object.values(l.rooms)) expect(drawn(r.props ?? '').filter((k) => !(k in PropDefs)), `${s.id} ${r.name}`).toEqual([]); }
    const names = Object.values(LOOKS).flatMap((l) => Object.values(l.rooms).flatMap((r) => r.name ?? [])); expect(new Set(names).size).toBe(names.length);
  });
  it.each(MISSIONS.filter((m) => m.own?.region === 'valtheris').map((m) => [m.id, m] as const))('%s: nichts steckt ineinander', (_id, m) => {
    const map = generateLevel(specOf(m, 31)), b = map.props.flatMap(bodiesOf), bad: string[] = [];
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const p = b[i]!, q = b[j]!; if (p.prop === q.prop || Math.abs(p.x - q.x) > 9 || Math.abs(p.z - q.z) > 9 || gap(p, q) > -0.2) continue; const k = [p.prop.kind, q.prop.kind].sort().join('+'); if (!ROW.has(k) && !mingles(p.prop.kind, q.prop.kind) /* was sich berühren darf, steht für alle Karten in gen/mingle */ && jammed(propSpot(p.prop)!, propSpot(q.prop)!) /* Körper sind gröber als die Modelle: Es zählt, was man sieht */) bad.push(`${k} bei ${p.x.toFixed(0)},${p.z.toFixed(0)}`); }
    expect(bad).toEqual([]);
  });
});

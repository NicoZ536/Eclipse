/**
 * Jeder Auftrag hat seinen eigenen, kurzen Abschnitt, der nach vorn führt: docs/MISSIONEN.md, Regeln 1 bis 6.
 * Geprüft wird jeder Auftrag mit Abschnitt `q_<auftrag>`. Der letzte Test verlangt ihn für alle. Bild dazu: `node e2e/missionen.mjs bogen.png`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { generateLevel } from '../src/sim/world/generator';
import type { Layout } from '../src/sim/world/gen/layouts';
import { SITES } from '../src/sim/world/gen/sites';
import { flaws, gapOf, likeness, mapFlaws, MISSIONS, ORPHANS, routeOf, SAME, specOf } from './missions.rules';

const text = readFileSync(new URL('../docs/MISSIONEN.md', import.meta.url), 'utf8'), highlights = text.slice(text.indexOf('## Aufträge und ihr eigener Höhepunkt'));
const own = MISSIONS.filter((m) => m.own);

describe('Messlatte der Aufträge', () => {
  const l = (o: Partial<Layout>): Layout => ({ name: 'x', w: 120, h: 100, nodes: { S: ['start', 20, 20, 10], A: ['fight', 50, 25, 12], B: ['key', 85, 30, 13], C: ['side', 60, 70, 8] }, links: 'S-A A-B A~C', start: 'S', ...o });
  it('erkennt denselben Grundriss auch gespiegelt, gedreht, vergrößert und umbenannt', () => {
    const a = l({}), turned = l({ w: 100, h: 120, nodes: { T: ['start', 80, 20, 10], X: ['fight', 75, 50, 12], Y: ['key', 70, 85, 13], Z: ['side', 30, 60, 8] }, links: 'T-X X-Y X~Z', start: 'T' }), big = l({ w: 156, h: 130, nodes: Object.fromEntries(Object.entries(a.nodes).map(([k, [s, x, z, r]]) => [k, [s, x * 1.3, z * 1.3, r * 1.3]])) as Layout['nodes'] });
    expect(likeness(a, a)).toBe(1); expect(likeness(a, turned)).toBeGreaterThan(SAME); expect(likeness(a, big)).toBeGreaterThan(SAME);
    expect(likeness(a, l({ nodes: { ...a.nodes, C: ['side', 20, 80, 8], B: ['key', 60, 75, 13] }, links: 'S-A A-B S~C' }))).toBeLessThan(SAME);
  });
  it('findet Rückwege und Leerlauf', () => {
    const s = { ...SITES[0]!, marks: ['C', 'B'], end: 'B', layout: l({}) }; expect(routeOf(s)!.join('')).toBe('SACAB');
    expect(gapOf(l({ nodes: { S: ['start', 0, 0, 10], A: ['fight', 70, 0, 12] }, links: 'S-A' }), ['S', 'A']).m).toBe(58);
  });
});
describe('Eigener Abschnitt je Auftrag', () => {
  it('kein Abschnitt ohne Auftrag', () => { expect(ORPHANS).toEqual([]); expect(new Set(SITES.map((s) => s.id)).size).toBe(SITES.length); });
  if (own.length) it.each(own.map((m) => [m.id, m] as const))('%s', (_id, m) => {
    const bad = flaws(m, highlights); if (routeOf(m.own!)) for (let seed = 1; seed <= 3; seed++) {
      const map = generateLevel(specOf(m, seed * 7919)), annex = new Set(map.rooms.filter((r) => r.tags.includes('annex')).map((r) => r.id)) /* hinter einer vereisten Tür: hinein führt nur sie */, mask = walkMask(map, 0.55), seen = flood(mask, map.w, map.spawn.x, map.spawn.z), ashore = (map.sea?.landings ?? []).map((l) => flood(mask, map.w, l.x, l.z)); for (const m2 of ashore) for (let k = 0; k < seen.length; k++) if (m2[k]) seen[k] = m2[k]!; // Nebelmeer: weitere Inseln erreicht man vom Anleger aus
      for (const i of map.interactables) if (i.kind !== 'flotsam' /* treibt im Wasser */ && !i.data?.trail /* nur ein Bild am Boden */ && !annex.has(i.roomId) && !reached(seen, map.w, i.x, i.z, i.radius + 1.2)) bad.push(`Regel 2: ${i.kind} nicht erreichbar (Startwert ${seed})`); for (const r of map.rooms) if (!annex.has(r.id) && !reached(seen, map.w, r.x, r.z, 6)) bad.push(`Regel 2: Raum ${r.name} nicht erreichbar (Startwert ${seed})`);
      bad.push(...mapFlaws(m, map).map((b) => `${b} (Startwert ${seed})`));
    }
    if (bad.length) throw new Error(`${m.id}:\n${bad.join('\n')}`); // expect kürzt lange Listen
  });
  const left = MISSIONS.filter((m) => !m.own); /* steht im Namen, damit man den Stand in jedem Lauf sieht */
  it(`${own.length} von ${MISSIONS.length} Aufträgen haben einen eigenen Abschnitt`, () => {
    const regions = [...new Set(left.map((m) => m.site.region))]; for (const r of regions) { const l = left.filter((m) => m.site.region === r); console.log(`Noch ohne Abschnitt, ${r} ${l.length}: ${l.map((m) => m.id).join(' ')}`); }
    expect(MISSIONS.length).toBeGreaterThanOrEqual(117); expect(left.map((m) => m.id)).toEqual([]);
  });
});

/** Funde der Unterstadt: Jedes Stück ist vollständig, einmalig und fair, liegt in einer Truhe und tut, was sein Text sagt. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), UNDERCITY_READY: true }));
import { CLASS_IDS } from '../src/contracts/ids';
import { RARITY_DEF, findBase, generateItem, ITEM_BASES } from '../src/data/items';
import { SOURCE_LEVEL } from '../src/data/items/sources';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { Rng } from '../src/core/rng';
import { gearGeometry } from '../src/render/fx/lootGear';
import { Effects } from '../src/sim/registry';
import { dinOf } from '../src/sim/world/noise';
import { itemIcon } from '../src/ui/core/format';
import { gearGlyph } from '../src/ui/icons/gear';
import { cast, foe, has, run } from './combat.kit';
import { about, power, stage, walk } from './combat.relics.kit';

const own = ITEM_BASES.filter((b) => b.from === 'undercity' || b.from === 'councilman'), old = ITEM_BASES.filter((b) => !own.includes(b)), spec = (id: string) => LEGENDARIES.find((l) => l.id === id)!, IDS = ['lg_felt_soles', 'lg_crier_hat', 'lg_key_ring'], HEAVY = 'sword_shield_h', FIRST = 'sword_shield_l1';
const gear = (id: string | null) => stage(id ? [{ id, value: spec(id).value }] : []);

describe('Funde der Unterstadt', () => {
  it('haben eigenen Namen, eigene Gestalt und eigenes Zeichen', () => {
    expect(own.length).toBeGreaterThanOrEqual(17); const form = (b: (typeof own)[number]) => { const l = b.look!(); return JSON.stringify([l.main, l.side ?? 0, l.spots ?? 0]); }, names = new Set(old.map((b) => b.name)), forms = new Set(old.filter((b) => b.look).map(form));
    for (const b of own) { expect(names.has(b.name), b.name).toBe(false); names.add(b.name); expect(forms.has(form(b)), `Form ${b.id}`).toBe(false); forms.add(form(b)); expect(b.minLevel).toBe(SOURCE_LEVEL[b.from!]); for (const s of b.stats) expect(s.k, b.id).toBeGreaterThan(0); const g = gearGeometry(b.look!()); expect(g && g.getAttribute('position').count / 3, b.id).toBeGreaterThan(20); expect(gearGlyph(b.look!()), b.id).toBeTruthy(); }
  });
  it('sind nicht stärker als die Funde der Frostkrone auf demselben Platz', () => {
    const sum = (b: (typeof own)[number]) => b.stats.reduce((n, s) => n + s.k, 0); for (const b of own) { const like = old.filter((o) => o.slot === b.slot && o.weight === b.weight && (o.from === 'frostcrown' || o.from === 'frost_nurse')).map(sum); if (like.length) expect(sum(b), b.id).toBeLessThan(Math.max(...like) * 1.35); }
  });
  it('fallen für jede Klasse in der Unterstadt und nur dort', () => {
    const drop = (at: never[], n = 4000) => { const seen = new Set<string>(); for (const classId of CLASS_IDS) { const rng = new Rng(7); for (let i = 0; i < n; i++) seen.add(generateItem(rng, { itemLevel: 27, classId, luck: 1, at }).baseId); } return own.filter((b) => seen.has(b.id)).map((b) => b.id); };
    expect(drop(['undercity', 'councilman'] as never[]).sort()).toEqual(own.map((b) => b.id).sort()); expect(drop(['woods'] as never[], 400)).toEqual([]);
  });
  it('die drei Einzelstücke haben Text, Wirkung und Grundform', () => { for (const id of IDS) { const l = spec(id); expect(l.text).toContain('{v}'); expect(Effects.find(id)).toBeTruthy(); expect(findBase(l.base!)?.unique).toBe(id); } void RARITY_DEF; void itemIcon; });
  it('Filzsohlen: Wer still stand, trifft härter; wer läuft, nicht, und die Schritte sind halb so laut', () => {
    const blow = (id: string | null, rest: number) => { const s = gear(id), t = foe(s.w, s.p, 2); walk(s, 0.4); s.p.x = s.p.px = t.x - 2; s.p.z = s.p.pz = t.z; run(s.w, rest); cast(s.w, s.p, FIRST, t, 1); return power(s, t); };
    expect(blow('lg_felt_soles', 1.3) / blow(null, 1.3)).toBeCloseTo(1.6, 1); expect(blow('lg_felt_soles', 0.2) / blow(null, 0.2)).toBeCloseTo(1, 1);
    const din = (id: string | null) => { const { w, p } = gear(id); p.vx = 4; return dinOf(w, p); }; expect(din('lg_felt_soles')).toBeCloseTo(din(null) / 2);
  });
  it('Schlüsselbund: Der schwere Treffer sperrt ein, höchstens alle 6 s', () => {
    const s = gear('lg_key_ring'), t = foe(s.w, s.p, 2); const n = gear(null), u = foe(n.w, n.p, 2), both = (skill: string) => { cast(s.w, s.p, skill, t, 1); cast(n.w, n.p, skill, u, 1); return power(s, t) - power(n, u); }, want = spec('lg_key_ring').value / 100; expect(both(FIRST)).toBeCloseTo(0, 0); expect(has(t, 'root')).toBe(false); expect(both(HEAVY)).toBeGreaterThan(want * 0.75); expect(has(t, 'root')).toBe(true); expect(both(HEAVY)).toBeLessThan(want * 1.3);
  });
});

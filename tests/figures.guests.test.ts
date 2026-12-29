/** Die acht Geretteten: Umfang, eigene Gesten, Kinder mit eigenem Skelett, ruckelfreies Dazukommen. */
import './modelle.dateien'; // geprüft wird die Figur, die im Spiel steht, nicht ihr Bauplan
import './packs.all';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import type { Actor } from '../src/contracts/sim';
import { DOOR_IDS } from '../src/contracts/ids';
import { createWorldUniforms } from '../src/render/core/world';
import { createNpcFigure, figureModel, hasNpc } from '../src/render/figures';
import { B } from '../src/render/figures/core/rig';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { GUEST_MODELS } from '../src/render/figures/models/guests';
import '../src/render/environment'; // trägt die Figuren ein
import { npcFigure } from '../src/render/environment/objects/npc';
import { qualityFor } from '../src/render/quality';
import { FigureStage } from '../src/render/stage';
import { world } from './helpers';

const IDS = Object.keys(GUEST_MODELS), OLD = ['npc_brannoc', 'npc_ysolde', 'npc_maera', 'npc_corvin', 'npc_talla', 'npc_veyra'], KIDS = ['npc_guest_mill', 'npc_guest_kiln'], tris = (id: string) => (figureModel(id, null, 1).geometry.userData.body as number) / 3;
type Inner = Pick<RiggedFigure, 'model' | 'tick' | 'dispose'> & { S: { p: THREE.Vector3[] }; gesture: unknown; gestAt: number; time: number };
const live = (id: string): Inner => { const f = createNpcFigure(id.slice(4), qualityFor('high')); f.tick(1 / 60); return (f as unknown as { f?: Inner }).f ?? (f as unknown as Inner); };

describe('Gerettete', () => {
  it('zu jedem Ort gehört eine Figur', () => { expect(IDS.sort()).toEqual(DOOR_IDS.map((d) => `npc_guest_${d}`).sort()); for (const id of IDS) expect(figureModel(id, null, 1).key).toBe(id); });
  it('Umfang wie die übrigen Bewohner, mit Kind höchstens ein Drittel mehr', () => { const most = Math.max(...OLD.map(tris)); for (const id of IDS) { expect(tris(id), id).toBeLessThan(most * (KIDS.includes(id) ? 4 / 3 : 1.05)); expect(tris(id), id).toBeGreaterThan(4000); expect(figureModel(id, null, 1).rig.names.length, id).toBeLessThan(128); } });
  it('jede Figur hat drei eigene Ruhegesten, die Hände oder Kopf bewegen und wieder in die Haltung führen', () => {
    const seen = new Set<unknown>(); for (const id of IDS) { const rest = figureModel(id, null, 1).rest!; expect(rest.length, id).toBeGreaterThanOrEqual(3); for (const m of rest) { expect(seen.has(m)).toBe(false); seen.add(m); expect(m.o!.dur!).toBeGreaterThan(2); expect((['head', 'chest', 'spine', 'hip', 'R', 'L', 'dR', 'dL'] as const).every((n) => { const u = m.k.filter((k) => k[n]).map((k) => k.u); return u.every((x, i) => x >= 0 && x <= 1 && (!i || x > u[i - 1]!)); }), `${id}: Schlüssel in Reihenfolge`).toBe(true); expect(m.k.some((k) => k.R || k.L || k.head)).toBe(true); } }
  });
  it('die Gesten laufen im Stand auch wirklich ab', () => {
    for (const id of IDS) { const f = live(id); f.tick(0.05); f.gestAt = f.time; let n = 0; const low = new THREE.Vector3(1e9, 1e9, 1e9), high = low.clone().negate(); for (let i = 0; i < 400; i++) { f.tick(1 / 60); if (f.gesture) n++; for (const b of [B.head, B.handL, B.handR]) { const q = f.S.p[b]!; expect(Number.isFinite(q.x + q.y + q.z)).toBe(true); if (b === B.handR) { low.min(q); high.max(q); } } } expect(n, id).toBeGreaterThan(60); f.dispose(); }
  });
  it('Svea und Finn blinzeln selbst, das Lid schließt ganz und geht wieder auf', () => {
    for (const id of KIDS) { const f = live(id), r = f.model.rig, H = r.at('k_head'), rest = r.at('k_x_lid').map((v, k) => v - H[k]!), full = new THREE.Vector3(...(rest as [number, number, number])).length(); let shut = 0, open = 0, was = false; for (let i = 0; i < 1500; i++) { f.tick(1 / 60); const d = f.S.p[r.id('k_x_lid')]!.distanceTo(f.S.p[r.id('k_head')]!), on = full - d > 0.006; if (on && !was) shut++; if (!on) open++; was = on; } expect(shut, id).toBeGreaterThan(3); expect(open, id).toBeGreaterThan(1200); }
  });
  it('Kinder stehen auf dem Boden, Finn hält die Hand seiner Großmutter', () => {
    for (const id of KIDS) { const f = live(id), r = f.model.rig, at = (n: string) => f.S.p[r.id(n)]!; for (let i = 0; i < 900; i++) { f.tick(1 / 60); if (i < 60 || i % 30) continue; expect(Math.min(at('k_footL').y, at('k_footR').y), id).toBeLessThan(0.13); expect(at('k_head').y).toBeLessThan(at('head').y - 0.25); if (id === 'npc_guest_kiln') expect(at('k_handR').distanceTo(at('wpnL'))).toBeLessThan(0.07); } f.dispose(); }
  });
});

describe('Gerettete im Hof', () => {
  const hub = (tier: 'low' | 'medium', story: string[] = []) => { const { w, p } = world({ region: 'hub', empty: true }), q = qualityFor(tier); if (p.setup) p.setup.story = story; const s = { localId: p.id, state: w.state, map: w.map, alpha: 1, role: 'solo' } as unknown as GameSession, stage = new FigureStage(new THREE.Scene(), createWorldUniforms(), () => q); return { w, p, q, s, stage }; };
  const seat = (w: ReturnType<typeof hub>['w'], p: Actor, npc: string) => w.addInteractable({ kind: 'npc', x: p.x + 2, z: p.z, rot: 0, radius: 0.7, state: 0, prompt: '', hold: 0, roomId: 0, data: { npc } });
  it('wer später dazukommt, entsteht in Scheiben und erscheint, sobald er fertig ist', () => {
    const { w, p, q, s, stage } = hub('low'); stage.sync(s, 1 / 60); expect(hasNpc('guest_mill', q)).toBe(false); seat(w, p, 'guest_mill');
    stage.sync(s, 1 / 60); const f = npcFigure('guest_mill', q)!; f.update(IDLE_ACTOR as Actor, 1 / 60, s); expect(f.root.children.length).toBe(0); expect(hasNpc('guest_mill', q)).toBe(false);
    let n = 0; while (!f.root.children.length && n++ < 4000) { stage.sync(s, 1 / 60); f.update(IDLE_ACTOR as Actor, 1 / 60, s); } expect(n).toBeGreaterThan(1); expect(f.root.children.length).toBe(1); f.dispose!();
  });
  it('wen der Spielstand schon kennt, der steht vom ersten Bild an bereit; alle anderen baut niemand', () => { const { q, s, stage } = hub('low', ['door_kiln', 'door_bath']); stage.sync(s, 1 / 60); expect(hasNpc('guest_kiln', q)).toBe(true); expect(hasNpc('guest_bath', q)).toBe(true); expect(hasNpc('guest_belfry', q)).toBe(false); });
});

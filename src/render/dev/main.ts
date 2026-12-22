/** Entwicklungsseite (nicht Teil des Builds): `environment.html?region=woods`. Steuerung über window.__dev, siehe shot.mjs. */
import '../../sim/content';
import type { Backdrop, GameSession } from '../../contracts/app';
import type { RegionId } from '../../contracts/ids';
import type { LevelMap, SimEvent, WorldState } from '../../contracts/sim';
import { LocalSession } from '../../app/LocalSession';
import { defaultSettings, newCharacter, newProfile } from '../../meta/profile';
import { buildSetup } from '../../meta/setup';
import { createRenderer } from '../Renderer';
import { testMap } from './testmap';
import { combatLoad, switchLoad } from './measure';
import { createFxGallery } from './fxgallery';

const p = new URLSearchParams(location.search), region = (p.get('region') ?? 'woods') as RegionId, real = p.has('real');
const spec = { regionId: region, seed: Number(p.get('seed') ?? 7), difficulty: 'wanderer' as const, buildings: { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 } };
const s = new LocalSession(spec, buildSetup(newProfile(), newCharacter('Test', 'guardian')), null), st: WorldState = s.world.state;
const test = testMap(region); if (!real) { Object.assign(s.world.map, test); st.interactables = []; st.gates = []; st.actors = st.actors.filter((a) => a.id === s.localId); }
const map: LevelMap = s.world.map, r = createRenderer(document.getElementById('game') as HTMLCanvasElement), set = defaultSettings(); set.quality = (p.get('q') ?? 'high') as typeof set.quality; r.applySettings(set); (r as any).gov.frame = () => 'none'; const t0 = performance.now(); r.setLevel(map); const buildMs = performance.now() - t0;
const me = st.actors.find((a) => a.id === s.localId)!;
const view: GameSession = { role: 'solo', state: st, map, localId: s.localId, alpha: 1, update() {}, drain: () => [], command() {}, dispose() {} };
const go = (x: number, z: number) => { me.x = me.px = x; me.z = me.pz = z; };
(window as any).__dev = {
  index: test.index, map, state: st, session: s, render: r, buildMs, go,
  /** Sprung zu Kartenpunkt oder Namen (Requisite, g_<boden>, s_<rand>) und n Bilder rechnen */
  look(at: string | [number, number], zoom = 1, yaw = 0, frames = 30, dt = 0.033) { const q = typeof at === 'string' ? (/^r\d+$/.test(at) ? map.rooms.find((q) => q.id === +at.slice(1)) : at === 'boss' ? map.arena ?? undefined : test.index[at]) ?? { x: map.spawn.x, z: map.spawn.z } : { x: at[0], z: at[1] }; go(q.x, q.z); set.cameraZoom = zoom; set.cameraYaw = yaw; r.applySettings(set); me.vx = me.vz = 0; for (let i = 0; i < frames; i++) { r.frame(view, i ? dt : 0.5); } return r.perf; },
  /** Ereignis an die Effekte geben */ emit(e: SimEvent) { r.handle(e, view); },
  /** Menühintergrund setzen, null = Spielwelt; Ergebnis: Aufbauzeit in ms */ backdrop(b: Backdrop | null) { const t = performance.now(); r.setBackdrop(b); return performance.now() - t; },
  /** Messungen, siehe measure.ts */ combatLoad: (kind: 'boss' | 'crowd', n?: number) => combatLoad(s, view, r, kind, n), switchLoad: (n?: number) => switchLoad(r, n),
  /** Bilder ohne Ortswechsel */ step(n = 1, dt = 0.033) { for (let i = 0; i < n; i++) r.frame(view, dt); },
  /** n echte Simulationsschritte samt Ereignissen */ sim(n = 60) { for (let i = 0; i < n; i++) { s.world.step(1 / 60); for (const e of s.world.drain()) r.handle(e, view); r.frame(view, 1 / 60); } },
};
(window as any).__dev.fx = createFxGallery((window as any).__dev);
if (p.has('live')) { let last = performance.now(); const f = (n: number) => { requestAnimationFrame(f); r.frame(view, Math.min(0.1, (n - last) / 1000)); last = n; }; requestAnimationFrame(f); }

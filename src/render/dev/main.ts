/** Entwicklungsseite (nicht Teil des Builds): `environment.html?region=woods`. Steuerung über window.__dev, siehe shot.mjs. */
import './all';
import * as THREE from 'three';
import '../../sim/content';
import type { Backdrop, GameSession } from '../../contracts/app';
import { BOSS_IDS, CAPTAIN_IDS, DOOR_IDS, MINI_BOSS_IDS, type DoorId, type RegionId } from '../../contracts/ids';
import type { LevelMap, SimEvent, WorldState } from '../../contracts/sim';
import { LocalSession } from '../../app/LocalSession';
import { defaultSettings, newCharacter, newProfile } from '../../meta/profile';
import { homeOf } from '../../meta/home';
import { buildSetup } from '../../meta/setup';
import { createRenderer } from '../Renderer';
import { leanByAddress } from '../core/context';
import { bareLevel } from '../../sim/world/generator';
import { withDoor } from '../../sim/world/gen/annex';
import { RULES } from '../../sim/world/doors/rules';
import { questText } from '../../data/chapters';
import { testMap } from './testmap';
import { addParty, combatLoad, partyLoad, switchLoad, switchTo } from './measure';
import { createFxGallery } from './fxgallery';
import { Regions } from '../../sim/registry';
import { watchCost } from './cost';
import { measureCover } from './cover';
import { measureDetail } from './detail';
import { worldView } from '../core/size';
import { aimStages, PLANS, stagePlan } from '../geo/stages';
import { BLEND } from '../figures/core/blend';
import { figureView, fixed } from '../figures/core/stages';
import { createStocker } from './stockplan';

const p = new URLSearchParams(location.search), region = (p.get('region') ?? 'woods') as RegionId, real = p.has('real'), /** &quest=woods_fog: Abschnitt eines Auftrags */ quest = questText(p.get('quest') ?? '');
/** &raster=0.05,0.1,40,20: Rasterweiten und Grenzen der Detailstufen erproben */ if (p.has('raster')) { const [mid, far, near, away] = p.get('raster')!.split(',').map(Number) as [number, number, number, number]; for (const t of Object.values(PLANS)) Object.assign(t, { mid, far, near, away }); }
const spec = { regionId: region, seed: Number(p.get('seed') ?? 7), difficulty: 'wanderer' as const, buildings: { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 }, /** &scene=prolog: die erste Mission */ ...(p.get('scene') === 'prolog' ? { scene: 'prolog' as const } : {}), ...(quest ? { quest: { id: quest.id, kind: quest.kind, step: 'free' as const, stage: 0, level: 1, site: quest.sites[0]!, ...(quest.foe ? { foe: quest.foe } : {}) } } : {}) };
/** &alles: Zuflucht mit allem, was sich im Spiel je ansammelt */ const full = p.has('alles'), save = newProfile(); if (full) { const st = save.story, f = st.flags as Record<string, number>; for (const b of BOSS_IDS) { st.bosses[b] = 'wanderer'; f[`boss_${b}`] = 1; } for (const b of MINI_BOSS_IDS) f[`boss_${b}`] = 1; for (const d of DOOR_IDS) f[`door_${d}`] = f[`talk_guest_${d}`] = 1; for (let i = 1; i <= 12; i++) f[`links_${i}`] = 1; f.talk_brannoc_links_12 = 1; for (const k in spec.buildings) (spec.buildings as Record<string, number>)[k] = 3; Object.assign(spec, homeOf(save)); }
const s = new LocalSession(spec, buildSetup(save, newCharacter('Test', 'guardian')), null), st: WorldState = s.world.state;
const test = testMap(region); if (!real) { Object.assign(s.world.map, test); st.interactables = []; st.gates = []; st.actors = st.actors.filter((a) => a.id === s.localId); }
// Ort hinter einer vereisten Tür (Ansichten „annex“, „door“, „exit“), auch solange DOORS_READY aus ist
const door = p.get('door') as DoorId | null; if (door && real) { const m = withDoor(bareLevel(spec), door), q = m.rooms.find((r) => r.tags.includes('annex')); Object.assign(s.world.map, m); st.interactables = m.interactables.map((i, n) => ({ ...i, id: n + 1, progress: 0 })); if (q) test.index.annex = { x: q.x, z: q.z }; for (const i of m.interactables) if (i.kind === 'ice_door') test.index[i.data.exit ? 'exit' : 'door'] = { x: i.x + Math.sin(i.rot) * 3, z: i.z + Math.cos(i.rot) * 3 };
  if (q) RULES[door]?.enter?.({ w: s.world, room: q, dt: 0, t: 0, warden: null, m: {} }); /* Hebel, Lampen, Fallen stellt die Regel hin */ }
// Dinge der Jagd auf dem Streifen der Bodenarten: &hunts[=gelesen] stellt je Hauptmann Lager und Spuren auf (Ansichten „camp0“…„camp10“, „track0“…), dazu Funde („finds“) und das Brett mit &links=n („board“)
if (p.has('hunts')) { const used = p.get('hunts') === 'gelesen' ? 2 : 0, put = (kind: 'hunt_camp' | 'hunt_track' | 'hunt_find' | 'hunt_board', x: number, z: number, data: Record<string, unknown>, state = used) => st.interactables.push({ id: 900 + st.interactables.length, kind, x, z, rot: Math.PI / 4, radius: 1, state, prompt: 'x', hold: 0, roomId: 0, progress: 0, data });
  CAPTAIN_IDS.forEach((captain, i) => { const x = 9.5 + i * 7; put('hunt_camp', x, 10, { captain }); test.index['camp' + i] = { x: x + 1.7, z: 13.2 }; for (const k of [0, 1]) put('hunt_track', x - 2 + k * 2.4, 16.2 - k * 2.2, { captain, k }); test.index['track' + i] = { x: x + 1.3, z: 17.2 }; });
  ['gather_bertil', 'gather_maera', 'gather_bruna', 'pages_henrike', 'pages_anselm'].forEach((job, i) => put('hunt_find', 88 + i * 1.5, 14 - i * 1.5, { job })); test.index.finds = { x: 92.2, z: 12.6 }; put('hunt_board', 92, 7.6, { links: Number(p.get('links') ?? 5) }, 0); test.index.board = { x: 93.4, z: 10.2 }; }
// Land im Morgen: &sun=0..1 stellt die Sonne, &covers auf den Streifen der Bodenarten Tücher und Läden zu (Ansichten „shut0“, „shut1“) und offen mit hellem Platz („open0“, „open1“)
if (p.has('sun')) st.run.sun = Number(p.get('sun')); if (p.has('early')) { st.spec.early = true; s.world.map.early = true; }
if (p.has('covers')) (['sun_cloth', 'sun_shutter'] as const).forEach((kind, v) => [0, 1].forEach((on) => { const x = 14 + v * 22 + on * 44, z = 11, sun = st.run.sun ?? 0; st.interactables.push({ id: 960 + v * 2 + on, kind, x, z, rot: v ? Math.PI / 2 : 0.5, radius: 0.9, state: on, prompt: on ? '' : 'x', hold: 0.8, roomId: 0, progress: 0, data: {} }); test.index[(on ? 'open' : 'shut') + v] = { x: x + (v && on ? 5 : 2), z: z + 2 };
  if (on) st.zones.push({ id: 970 + v, look: v ? 'daylight_beam' : 'daylight_pool', element: 'fire', team: 'heroes', ownerId: 0, x, z, rot: v ? Math.PI / 2 : 0.5, shape: v ? { k: 'rect', l: 12 + 4 * sun, w: 4 } : { k: 'circle', r: 5.5 + 2.5 * sun }, t: 1, arm: 0, life: 1e6, tags: ['mark', 'daylight'], mem: {} } as unknown as (typeof st.zones)[number]); }));
if (p.has('party')) addParty(s);
await leanByAddress(); const map: LevelMap = s.world.map, r = createRenderer(document.getElementById('game') as HTMLCanvasElement), set = defaultSettings(); set.quality = (p.get('q') ?? 'high') as typeof set.quality; r.applySettings(set); (r as any).gov.frame = () => 'none'; const t0 = performance.now(); r.setLevel(map); const buildMs = performance.now() - t0;
const me = st.actors.find((a) => a.id === s.localId)!;
const view: GameSession = { role: 'solo', state: st, map, localId: s.localId, alpha: 1, update() {}, drain: () => [], command() {}, dispose() {} };
const go = (x: number, z: number) => { me.x = me.px = x; me.z = me.pz = z; };
/** Form gröber, Listen fein */ let form = false; const env0 = (r as any).env, upd = env0?.update; if (upd) env0.update = (...a: any[]) => { upd.apply(env0, a); if (form) { worldView.full = false; aimStages((r as any).u.uStage.value, a[3], stagePlan((r as any).q.tier)); worldView.full = true; } };
(window as any).__dev = {
  /** Kosten je Zeichner und späte Übersetzungen, siehe cost.ts: c = __dev.cost(); … c.take() */ cost: (timed = false) => { const c = watchCost(r, timed), f = r.frame.bind(r); r.frame = (a, b) => { f(a, b); c.frame(); }; return { ...c, stop() { c.stop(); r.frame = f; } }; },
  /** gerechnete und sichtbare Bildflächen je Effektnetz, siehe cover.ts */ cover: (repeat = 0) => measureCover(r, repeat),
  /** Zeichenlast je Gruppe samt sichtbarem Anteil, siehe detail.ts */ detail: (ids = true) => measureDetail(r, () => r.frame(view, 1 / 30), ids),
  /** Vergleich der Detailstufen, siehe stufen.mjs: 'auto' = wie im Spiel, 'voll' = alles in voller Feinheit, 'listen' = Form wie im Spiel, aber überall die feinste Dreiecksliste (was bliebe beim Wechsel sichtbar?) */
  stages(mode: 'auto' | 'voll' | 'listen', figures = true) { worldView.full = mode !== 'auto'; figureView.full = mode === 'voll' && figures; form = mode === 'listen'; },
  /** Funde um den Helden: je Platz einige Stücke des Gebiets */ async loot(n = 14) { const [{ rollItem, sourcesOf }] = await Promise.all([import('../../sim/loot')]); for (let i = 0; i < n; i++) s.world.spawnPickup({ kind: 'item', item: rollItem(s.world, me, { at: sourcesOf(region), fit: true }), ownerId: me.id, amount: 1, x: me.x + Math.sin(i * 2.4) * (1.5 + i * 0.3), z: me.z + Math.cos(i * 2.4) * (1.5 + i * 0.3) }); },
  /** Figuren für figurenwechsel.mjs: eine allein in die Bildmitte stellen; liefert ihre Grenzen */ figure: { fixed, blend: BLEND, sizeAt: (q: { x: number; y: number; z: number }, scale: number) => worldView.at(q.x, q.y, q.z) * scale, add(id: string, kind: 'hero' | 'mate' | 'foe') { const x = me.x, z = me.z; st.actors = st.actors.filter((a) => a === me); let a = me; if (kind === 'foe') { a = s.world.spawnEnemy(id as never, x, z, { level: 5, roomId: -1 }); } else if (kind === 'mate') { a = s.world.addCompanion(me.id, id as never, 5) as typeof me; } a.x = a.px = a === me ? x : x + 1.6; a.z = a.pz = a === me ? z : z - 1.6; a.facing = a.pf = 0.6; return a.id; }, /** foe0, foe1 … und boss des Gebiets */ name(n: string) { const g = Regions.get(region); return n === 'boss' ? g.boss : g.enemies[+n.slice(3) % g.enemies.length]!.id; } },
  /** zu den Katern hinab (nur Zuflucht mit &real) */ pet() { const k = st.interactables.find((i) => i.kind === 'cat' && i.data.cat)!; go(k.x - 0.6, k.z + 0.35); k.data = { ...k.data, pat: [me.id] }; for (let i = 0; i < 70; i++) r.frame(view, 1 / 30); },
  index: test.index, map, state: st, session: s, render: r, buildMs, go,
  /** Sprung zu Kartenpunkt oder Namen (Requisite, g_<boden>, s_<rand>; „tree_giant@2“ = 2 m dahinter) und n Bilder rechnen */
  look(at: string | [number, number], zoom = 1, yaw = 0, frames = 30, dt = 0.033) { const [name, back] = typeof at === 'string' ? at.split('@') : [at, 0]; if (typeof at === 'string') at = name as string; const q = typeof at === 'string' ? (/^r\d+$/.test(at) ? map.rooms.find((q) => q.id === +at.slice(1)) : at === 'boss' ? map.arena ?? undefined : test.index[at]) ?? { x: map.spawn.x, z: map.spawn.z } : { x: at[0], z: at[1] }, b = Number(back ?? 0) * Math.SQRT1_2; go(q.x - b, q.z - b); set.cameraZoom = zoom; set.cameraYaw = yaw; r.applySettings(set); me.vx = me.vz = 0; for (let i = 0; i < frames; i++) { r.frame(view, i ? dt : 0.5); } return r.perf; },
  /** Begehbare Stellen, an denen der Held verdeckt ist: [x, z, nächstes hohes Modell], je Modellart höchstens `per` */
  hidden(per = 1, only = /./) {
    const env = (r as any).env, occ = env.occluders, o = new THREE.Vector3(), d = new THREE.Vector3(0.7071 * 0.5736, 0.8192, 0.7071 * 0.5736).normalize(), out: [number, number, string][] = [], n: Record<string, number> = {};
    for (let z = 2; z < map.h - 2; z += 0.75) for (let x = 2; x < map.w - 2; x += 0.75) {
      if (env.field.sdAt(x, z) > -0.5 || map.props.some((q) => q.collide > 0 && Math.hypot(q.x - x, q.z - z) < q.collide + 0.5)) continue; occ.focus(x, z); if (![0.3, 0.9, 1.6].every((y) => occ.blocked(o.set(x, y, z), d))) continue;
      const hit = [...occ.near].sort((a: any, b: any) => a.box.distanceToPoint(o.set(x + 1, 1.5, z + 1)) - b.box.distanceToPoint(o))[0], k = `${hit?.name ?? '?'}`; if (!only.test(k) || (n[k] = (n[k] ?? 0) + 1) > per) continue; out.push([+x.toFixed(2), +z.toFixed(2), k]);
    } return out;
  },
  /** Ereignis an die Effekte geben */ emit(e: SimEvent) { r.handle(e, view); },
  /** Menühintergrund setzen, null = Spielwelt; Ergebnis: Aufbauzeit in ms */ backdrop(b: Backdrop | null) { const t = performance.now(); r.setBackdrop(b); return performance.now() - t; },
  /** Messungen, siehe measure.ts */ combatLoad: (kind: 'boss' | 'crowd', n?: number) => combatLoad(s, view, r, kind, n), /** nur mit &party (shot.mjs --party) */ partyLoad: (kind: 'boss' | 'crowd', o?: Parameters<typeof partyLoad>[4]) => partyLoad(s, view, r, kind, o), switchLoad: (n?: number) => switchLoad(r, n), switchTo: (id: RegionId) => switchTo(r, id),
  /** Bilder ohne Ortswechsel */ step(n = 1, dt = 0.033) { for (let i = 0; i < n; i++) r.frame(view, dt); },
  /** n echte Simulationsschritte samt Ereignissen */ sim(n = 60) { for (let i = 0; i < n; i++) { s.world.step(1 / 60); for (const e of s.world.drain()) r.handle(e, view); r.frame(view, 1 / 60); } },
};
/** Ruckelsuche, siehe stocker.mjs */ (window as any).__dev.stocker = () => createStocker(s, view, r, (n) => (window as any).__dev.hidden(n));
(window as any).__dev.fx = createFxGallery((window as any).__dev);
if (p.has('live')) { let last = performance.now(); const f = (n: number) => { requestAnimationFrame(f); r.frame(view, Math.min(0.1, (n - last) / 1000)); last = n; }; requestAnimationFrame(f); }

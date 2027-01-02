import { WATER_Y } from '../liquids';
import * as THREE from 'three';
import { ICED, THAWED } from '../../../sim/world/gen/canvas';
import { takenBy } from '../../../sim/world/taken';
import { RARITIES, RARITY_COLOR, REGION_RESOURCE, type ResourceId } from '../../../contracts/ids';
import type { GameSession } from '../../../contracts/app';
import type { Interactable, InteractableKind } from '../../../contracts/sim';
import { angleDiff, clamp, damp, smoothstep } from '../../../core/math';
import { faceFor, gazeFor, talk } from '../../talkcam';
import { hashString } from '../../../core/rng';
import { propGeometry, propStages } from '../../props';
import { stageOnDraw } from '../../geo/stages';
import type { EnvCtx } from '../types';
import { trackSolid, type FxKind, type FxMat, type Materials, type Solid, type SolidOpts } from './materials';
import { CURSE, MOON } from './models';
import './models2';
import { HUB, glide, rolling } from './wagonView';
import { loadFor, loadOf, ringWidth, ropeEnd } from './hoist';
import { buried, capped, coldModel, cover, ovenFire, ruinOf, sunk } from './aftermath';
import type { After } from '../../../data/quests/afterKinds';
import { DOOR_LOOK, DW, DZ } from './doorModels';
import { LIGHT_KINDS } from './lightKinds';
import { CHAIN_KINDS } from './chainKinds';
import { HUNT_KINDS } from './huntKinds';
import { SEA_KINDS } from './seaKinds';
import { MORNING_KINDS, bigCloth, lanternVeil } from './morningKinds';
import { UNDER_KINDS } from './underKinds';
import { CAT_KINDS } from './catKinds';
import { KEEPSAKE_KINDS } from './keepsakeKinds';
import { PATH_KINDS } from './pathKinds';
import { beatSpec } from './beatKinds';
import { idleActor, nameOf, npcFigure, whoIs } from './npc';
import type { Part } from './stock';

/** Darstellung eines Interaktionsobjekts. */
export interface View { root: THREE.Group; /** getragen: 0 = liegt am Boden, 1 = in den Händen */ up?: number; /** Radius des Bodenrings, 0 = keiner */ ring: number; /** eigene Farbe des Bodenrings */ hue?: THREE.Color; /** noch benutzbar */ usable(i: Interactable): boolean; draw(i: Interactable, dt: number, t: number, s: GameSession, cam: THREE.Camera): void; /** Nähe des Helden 0..1, setzt die Verwaltung */ near: number; /** Feuer, das an- und ausgeht */ heat?: Heat; /** Modellteile für den gemeinsamen Stapel */ parts: Part[]; /** Modelle, in die sich Teile im Spiel verwandeln */ spare: THREE.BufferGeometry[]; dispose(): void }
/** `k` = Stärke des Feuers und seines Lichts, `ring` = Deckung des Wärmekreises mit Radius `r` */ export interface Heat { r: number; k: number; ring: number }
const QUAD = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), DISC = new THREE.PlaneGeometry(1, 1); for (const g of [QUAD, DISC]) g.deleteAttribute('normal'); // siehe createMaterials

/** Setzt ein Objekt aus Modellteilen und Effektflächen zusammen und räumt sie wieder auf. */
export class Rig {
  root = new THREE.Group(); parts: Part[] = []; spare: THREE.BufferGeometry[] = []; mats: (Solid | FxMat)[] = []; private high = new Set<Solid>(); private shades: THREE.Mesh[] = [];
  constructor(public ctx: EnvCtx, public M: Materials) {}
  solid(o?: SolidOpts) { const m = this.M.solid(o); this.mats.push(m); if (o?.tall) this.high.add(m); return m; }
  /** Modell mit allen Detailstufen */ model(kind: string, v: number) { return propStages(propGeometry(kind, v, this.ctx.theme), this.ctx.q.tier); }
  part(kind: string, v: number, m: Solid, parent: THREE.Object3D = this.root) { const q = stageOnDraw(new THREE.Mesh(this.model(kind, v), m.mat)); q.castShadow = this.ctx.q.shadows; q.receiveShadow = true; parent.add(q); this.parts.push({ mesh: q, solid: m }); if (this.high.has(m)) { trackSolid(this.ctx, q, m); this.shades.push(q); } return q; }
  /** Modell, das ein Teil später annimmt: schon jetzt bauen, damit es im Stapel liegt */ later(kind: string, v: number) { const g = this.model(kind, v); this.spare.push(g); return g; }
  fx(kind: FxKind, a: string, b: string, w: number, h: number, y: number, z = 0) { const f = this.M.fx(kind, a, b), q = new THREE.Mesh(kind === 'portal' ? DISC : QUAD, f.mat); this.mats.push(f); q.scale.set(w, h, 1); q.position.set(0, y, z); q.renderOrder = 3; this.root.add(q); return { f, q }; }
  free() { for (const m of this.mats) this.M.free(m); for (const q of this.shades) this.ctx.occluders.untrack(q); }
}
/** weicher Übergang 0..1, beim ersten Bild sofort am Ziel */
class Ease { v = -1; vel = 0; constructor(private rate: number) {} to(t: number, dt: number) { return (this.v = this.v < 0 ? t : damp(this.v, t, this.rate, dt)); } /** federnd, mit leichtem Überschwingen */ spring(t: number, dt: number) { if (this.v < 0) this.v = t; else for (let q = 0; q < 2; q++) { this.vel += ((t - this.v) * 130 - this.vel * 13) * dt * 0.5; this.v = Math.max(0, this.v + this.vel * dt * 0.5); } return this.v; } }
type Draw = (i: Interactable, dt: number, t: number, s: GameSession, cam: THREE.Camera) => void;
export interface Spec { /** Bodenring in dieser Farbe statt Koronagold */ ringTint?: string; /** Schimmer am Objekt; der Bodenring ist immer Koronagold */ tint: string; ring: number; draw: Draw; usable?: (i: Interactable) => boolean; heat?: Heat; dispose?: () => void }
type Builder = (r: Rig, i: Interactable) => Spec;
/** Eigene Modelle für Ziele mit Spielart (`data.form`) */ const FORMS: Partial<Record<string, string>> = { toy_dog: 'i_toy', urn: 'i_bottle', bush: 'i_rose' };
/** Richtung zur Kamera */ const CAM = Math.PI / 4; /** Dicke des Käfigbodens, m */ const FLOOR = 0.13;
const used = (i: Interactable) => (i.state >= 2 ? 1 : 0), on = (i: Interactable) => (i.state >= 1 ? 1 : 0), num = (v: unknown, d: number) => (typeof v === 'number' ? v : typeof v === 'string' ? hashString(v) : d);

const RES: Record<string, { model: string; tint: string }> = { seaamber: { model: 'r_seaamber', tint: '#ffc774' }, moonwood: { model: 'r_moonwood', tint: '#8fdcff' }, valtherite: { model: 'r_valtherite', tint: '#b46bff' }, tidepearl: { model: 'r_tidepearl', tint: '#7ff5dc' }, emberglass: { model: 'r_emberglass', tint: '#ff8a34' }, voidcore: { model: 'r_voidcore', tint: '#c04bff' }, wintersilver: { model: 'r_wintersilver', tint: '#bfe8ff' }, sunglass: { model: 'r_sunglass', tint: '#ffe08a' }, dawnamber: { model: 'r_dawnamber', tint: '#ffd27a' }, bellbrass: { model: 'r_bellbrass', tint: '#ffd58a' } };
export const resourceOf = (i: { data: Record<string, unknown> }, region: string): ResourceId => { const r = i.data?.resource as ResourceId | undefined; return r && RES[r] ? r : REGION_RESOURCE[region as keyof typeof REGION_RESOURCE] ?? 'moonwood'; };
export const BREAK = ['urn', 'crate', 'barrel'];

const KINDS: Partial<Record<InteractableKind, Builder>> = {
  ...HUNT_KINDS, ...LIGHT_KINDS, ...CHAIN_KINDS, ...SEA_KINDS, ...MORNING_KINDS,
  ...UNDER_KINDS, ...CAT_KINDS, ...KEEPSAKE_KINDS, ...PATH_KINDS,
  chest(r, i) {
    const tier = clamp(Math.round(num(i.data?.tier, 0)), 0, 5), col = RARITY_COLOR[RARITIES[tier]!], m = r.solid(), lid = new THREE.Group(), open = new Ease(4), glow = new Ease(1.6); r.part('i_chest', tier, m); lid.position.set(0, 0.62, -0.4); r.root.add(lid); r.part('i_chest_lid', tier, m, lid); const ray = r.fx('rays', '#fff2cc', tier > 4 ? '#ffd58a' : col, 3.4, 2.7, 0.5); r.root.scale.setScalar(1.12); let since = i.state ? 99 : 0;
    return { tint: col, ring: 1.05, draw(q, dt, t) { const o = open.spring(on(q), dt); lid.rotation.x = -1.95 * o; since = q.state ? since + dt : 0; const burst = q.state ? Math.exp(-since * 0.45) * smoothstep(since * 3) : 0; m.k.x = glow.to(q.state ? 0.25 + burst * 1.4 : 1, dt); ray.f.k.x = burst * (1 + 0.06 * Math.sin(t * 5)); ray.q.visible = burst > 0.03; if (q.progress > 0 && !q.state) lid.rotation.x = -0.09 * q.progress - Math.abs(Math.sin(t * 22)) * 0.035; } };
  },
  shrine(r) {
    const m = r.solid({ tall: true }), m2 = r.solid({ tall: true }), life = new Ease(1.6), orb = r.part('i_shrine_orb', 0, m2), ray = r.fx('rays', '#e8f8ff', MOON, 2.6, 1.9, 1.05); r.part('i_shrine', 0, m); /* aufsummiert: Laufzeit mal Tempo ließe die Kugel bei jedem Wechsel wild wirbeln */ let turn = -1;
    return { tint: MOON, ring: 1.5, draw(q, dt, t) { const l = life.to(1 - used(q), dt), a = on(q) * (1 - used(q)); orb.position.y = 1.32 + 0.5 * l + Math.sin(t * 1.3) * 0.06 * l; orb.rotation.set((1 - l) * 0.5, (turn = turn < 0 ? t * (0.5 + a) * l : turn + dt * (0.5 + a) * l), (1 - l) * 0.9); m.k.x = m2.k.x = l * (1 + a * 0.5); ray.f.k.x = l * (0.62 + a * 0.3 + q.progress * 0.4); ray.q.visible = l > 0.05; } };
  },
  cursed_shrine(r) {
    const m = r.solid({ tall: true }), m2 = r.solid({ tall: true }), life = new Ease(1.4), orb = r.part('i_cursed_orb', 0, m2), fire = r.fx('flame', '#a03cff', '#4a10b0', 1.15, 1.5, 0.88); r.part('i_cursed', 0, m); let turn = -1;
    return { tint: CURSE, ring: 1.5, draw(q, dt, t) { const l = life.to(1 - used(q), dt), a = on(q) * (1 - used(q)); orb.position.y = 1.0 + 0.72 * l + Math.sin(t * 1.7) * 0.07 * l; orb.rotation.set((1 - l) * 1.1, (turn = turn < 0 ? t * (0.8 + a * 2 + q.progress * 5) * l : turn + dt * (0.8 + a * 2 + q.progress * 5) * l), Math.sin(t * 2.3) * 0.08 * l + (1 - l) * 0.5); m.k.x = m2.k.x = l * (1 + 0.15 * Math.sin(t * 3)); m2.k.w = 0.7 + 0.3 * l; fire.f.k.x = l * (0.8 + q.progress * 0.3); fire.q.visible = l > 0.05; } };
  },
  blood_altar(r) { const m = r.solid({ tall: true }), life = new Ease(1.4), ray = r.fx('rays', '#fff2cc', '#ffd58a', 2.4, 1.5, 1.05); r.part('i_blood', 0, m); return { tint: '#ffd58a', ring: 1.6, draw(q, dt, t) { const l = life.to(1 - used(q), dt); m.k.x = l * (0.92 + 0.22 * Math.max(0, Math.sin(t * 2.1)) ** 6); ray.f.k.x = l * q.progress; ray.q.visible = q.progress > 0.03; } }; },
  lever(r, i) { if (i.data?.bellows || i.data?.door === 'kiln') return bellows(r); const m = r.solid(), a = new THREE.Group(), e = new Ease(5); a.position.y = 0.56; r.root.add(a); r.part('i_lever', 0, m); r.part('i_lever_arm', 0, m, a); return { tint: '#ffb648', ring: 0.95, usable: (i) => i.state === 0, draw(q, dt) { a.rotation.x = -0.72 + 1.44 * e.spring(on(q), dt) + (q.state ? 0 : q.progress * 0.3); m.k.x = 1 - 0.7 * on(q); } }; },
  sealed_gate(r, i) { if (i.data?.gate !== undefined) return floatingSeal(r); const m = r.solid({ tall: true }), f = r.solid({ tall: true }), e = new Ease(1.1), w = [-1, 1].map((s, j) => { const g = new THREE.Group(); r.root.add(g); r.part('i_seal_wing', j, m, g); return { g, s }; }); r.part('i_seal_frame', 0, f); return { tint: r.ctx.theme.glow, ring: 0, usable: (i) => i.state === 0, draw(q, dt, t) { const o = e.to(on(q), dt), k = smoothstep(o); for (const { g, s } of w) { g.position.set(s * 1.5 * k, 0, 0); g.visible = k < 0.985; } f.k.x = m.k.x = q.state ? 1.6 * (1 - k) + 0.15 : 0.75 + 0.2 * Math.sin(t * 1.8) + q.progress; } }; },
  rune_plate(r, i) { const m = r.solid(), m2 = r.solid(), e = new Ease(6), g = Math.abs(num(i.data?.rune ?? i.data?.symbol ?? i.data?.index ?? i.data?.order, i.id)) % 8, p = r.part('i_plate', g, m), ray = r.fx('rays', '#ffffff', r.ctx.theme.glow, 2.5, 1.5, 0.12); r.part('i_plate_rim', 0, m2); return { tint: r.ctx.theme.glow, ring: 0, usable: (q) => q.state === 0, draw(q, dt, t) { const o = e.spring(on(q), dt); p.position.y = -0.075 * Math.min(1.2, o); m.k.x = 0.16 + 0.06 * Math.sin(t * 2 + i.id) + 1.1 * o; ray.f.k.x = Math.min(1, o) * 0.6; ray.f.k.z = 0; ray.q.visible = o > 0.05; } }; },
  lore(r, i) { const m = r.solid(), v = i.data?.form === 'tablet' ? 1 : i.data?.form === 'book' ? 2 : i.data?.form === 'page' ? 0 : i.id % 3, e = new Ease(4), b = new Ease(1.6), p = r.part('i_lore', v, m), base = r.part('i_lore_base', 0, m); let gone = false; return { tint: '#ffb648', ring: 0.8, usable: () => !gone, draw(q, dt, t, s, cam) { /* Eingesteckt: Das Blatt geht an den Leser, der Sockel sinkt ein */ gone = takenBy(q, s.localId); if (s.state.time < 1) dt = 9; const l = e.to(gone ? 0 : 1, dt), up = b.to(gone ? 0 : 1, dt); p.visible = l > 0.02; base.visible = up > 0.02; p.scale.setScalar(Math.max(0.001, l)); base.position.y = (up - 1) * 0.85; p.position.y = 1.35 + (1 - l) * 0.35 + Math.sin(t * 1.4 + i.id) * 0.07; if (v < 2) { p.rotation.y = Math.atan2(cam.position.x - r.root.position.x, cam.position.z - r.root.position.z) - r.root.rotation.y + Math.sin(t * 0.8) * 0.3; p.rotation.x = -0.35; } else { p.rotation.y = Math.atan2(cam.position.x - r.root.position.x, cam.position.z - r.root.position.z) - r.root.rotation.y + Math.sin(t * 0.7) * 0.4; p.rotation.x = 0.5; } m.k.x = 0.25 + 0.75 * up; } }; },
  resource(r, i) { const d = RES[resourceOf(i, r.ctx.theme.id)]!, m = r.solid({ tall: true }), m2 = r.solid({ tall: true }), e = new Ease(5), p = r.part(d.model + '_x', 0, m2); r.part(d.model, 0, m); const floaty = d.model === 'r_voidcore'; return { tint: d.tint, ring: 0.95, usable: (q) => q.state === 0, draw(q, dt, t) { const l = 1 - e.to(on(q), dt), s = Math.max(0.001, l); p.visible = l > 0.02; p.scale.set(s, s * (0.6 + 0.4 * l), s); p.position.y = (1 - l) * 0.9 + (floaty ? Math.sin(t * 1.5) * 0.07 : 0); p.rotation.y = (1 - l) * 4 + (floaty ? t * 0.6 : 0); if (q.progress > 0 && !q.state) p.rotation.z = Math.sin(t * 38) * 0.025; else p.rotation.z = 0; m2.k.x = 1 + (1 - l) * 1.2; m.k.x = 0.2 + 0.8 * l; } }; },
  campfire(r, i) { if (i.data?.prop) return { tint: '#ffb648', ring: 1.45, usable: (q) => q.state < 2, draw() {} }; /* Feuer steht dort als Requisit */ const m = r.solid(), e = new Ease(1.8), f = r.fx('flame', '#ff9a2c', '#e23c0e', 1.7, 2.1, 0.06); r.part('i_fire', 0, m); return { tint: '#ffb648', ring: 1.35, usable: (i) => i.state < 2, draw(q, dt, t) { const l = e.to(q.state >= 2 ? 0 : q.state ? 1 : 0.78, dt); f.f.k.x = l; f.q.visible = l > 0.06; m.k.x = 0.16 + 0.84 * l + 0.05 * Math.sin(t * 9); } }; },
  /** Feuerschale: kalt mit Raureif auf dem Holz oder brennend; der Reif taut, sobald jemand zündelt */
  firebowl(r) {
    const m = r.solid(), w = r.solid(), e = new Ease(2.4), rime = r.part('i_firebowl_rime', 0, m), wood = r.part('i_firebowl_wood', 0, w), air = r.part('i_firebowl_air', 0, w), f = r.fx('flame', '#ff9f30', '#f0700f', 1.5, 1.85, 0.98), heat: Heat = { r: 5, k: 0, ring: 0 }; r.part('i_firebowl', 0, m); rime.position.y = 0.98; wood.castShadow = rime.castShadow = false;
    return { tint: '#ffc873', ring: 1.05, heat, usable: (q) => q.state === 0, draw(q, dt, t) { const l = (heat.k = e.to(q.state === 1 ? 1 : 0.4 * clamp(q.progress, 0, 1), dt)), c = Math.max(0.001, 1 - l * 1.6); heat.ring = q.state === 1 ? smoothstep((l - 0.4) / 0.6) : Math.min(heat.ring, smoothstep((l - 0.4) / 0.6));
      f.f.k.x = l; f.q.visible = l > 0.04; air.visible = l > 0.12; rime.visible = c > 0.01; rime.scale.set(0.8 + 0.2 * c, c, 0.8 + 0.2 * c); w.k.x = l * (1 + 0.05 * Math.sin(t * 9)); w.k.w = 1 - 0.2 * l; } };
  },
  /** Vereiste Tür: 0 zugefroren, 1 aufgetaut und offen, 2 offen und dunkel. `data.exit` = von innen, ohne Eis */
  ice_door(r, i) {
    const v = DOOR_LOOK[r.ctx.theme.id] ?? 0, leaf = new THREE.Group(), o = r.solid({ tall: true }); r.root.add(leaf);
    if (i.data?.exit) { r.part('i_door_in', v, o); r.part('i_door_leaf', v, o, leaf); leaf.position.set(-DW + 0.03, 0, 0); const e = new Ease(4), heat: Heat = { r: 0, k: 0.2, ring: 0 }; return { tint: '#ffd58a', ring: 1.2, heat, usable: (q) => q.state === 0, draw(q, dt) { leaf.rotation.y = 0.3 + 0.9 * e.to(clamp(q.progress, 0, 1), dt); } }; }
    const m = r.solid({ tall: true }), g = r.solid(), e = new Ease(1.3), lit = new Ease(1.6), heat: Heat = { r: 0, k: 0.5, ring: 0 }, ice = r.part('i_door_ice', v, m), glow = r.part('i_door_glow', v, g); r.part('i_door_house', v, o); r.part('i_door_leaf', v, o, leaf); leaf.position.set(-DW + 0.03, 0, DZ - 0.02); glow.castShadow = false;
    // Erst rutscht das Eis ab, dann schwingt die Tür nach innen
    return { tint: '#dff0ff', ring: 1.35, heat, usable: (q) => q.state === 0, draw(q, dt, t) { const p = q.state ? 0 : clamp(q.progress, 0, 1), a = e.to(on(q), dt), melt = smoothstep(a * 1.7), swing = smoothstep((a - 0.45) / 0.55), k = lit.to(q.state >= 2 ? 0 : q.state ? 1 : 0.72 + 0.28 * p, dt);
      leaf.rotation.y = 0.05 + 1.75 * swing + (p > 0 ? Math.sin(t * 30) * 0.008 : 0); m.k.z = 1; const c = 1 - melt; ice.visible = c > 0.02; ice.scale.set(0.9 + 0.1 * c, Math.max(0.001, c * (1 - 0.06 * p)), 0.6 + 0.4 * c); g.k.x = heat.k = k; g.k.w = 0.3 + 0.7 * Math.min(1, k * 1.4); } };
  },
  exit_portal(r, i) {
    const m = r.solid({ tall: true }), m2 = r.solid({ tall: true }), g = new THREE.Group(), born = { t: i.data?.instant ? 9 : 0 }; /* Front zur Kamera, die sich nie dreht. Nach ihrem Ort beim Entstehen gerichtet, stand das Portal von der Seite her gesehen später auf der Kante */ if (Math.abs(i.rot) < 0.01) r.root.rotation.y = Math.PI / 4; r.part('i_portal', 0, m); g.position.y = 2.02; r.root.add(g); const ring = r.part('i_portal_ring', 0, m2, g), disc = r.fx('portal', '#7cc6ff', '#8a35f0', 2.72, 2.72, 2.02);
    return { tint: '#b48cff', ring: 2.3, usable: () => true, draw(q, dt, t) { born.t += dt; const a = smoothstep(born.t / 1.4), b = smoothstep((born.t - 0.7) / 1.2); m.k.z = Math.min(0.9999, a); if (a >= 1) m.k.z = 1;
      g.scale.setScalar(Math.max(0.001, b)); g.position.y = disc.q.position.y = 2.02 + Math.sin(t * 0.9) * 0.05; ring.rotation.z = t * 0.14 + (1 - b) * 3; disc.f.k.x = b * (1 + q.progress * 0.06); m2.k.x = 1 + 0.25 * Math.sin(t * 2) + q.progress; } };
  },
  secret_wall(r, i) { const m = r.solid({ tall: true }), e = new Ease(1.3), len = num(i.data?.len, 3), n = clamp(Math.round(len / 3), 1, 5), p = r.part('i_secret', n - 1, m); r.parts[0]!.wall = true; p.scale.x = clamp(len / (3 * n), 0.6, 1.5); return { tint: r.ctx.theme.glow, ring: 0, usable: (i) => i.state === 0, draw(q, dt, t) { const o = e.to(on(q), dt); p.position.set(o > 0.02 && o < 0.97 ? Math.sin(t * 47) * 0.025 : 0, -3.1 * o * o, 0); p.visible = o < 0.985; m.k.x = q.state ? 1.2 : 0.2 + 0.2 * Math.max(0, Math.sin(t * 1.6)); } }; },
  breakable(r, i) { const kind = BREAK.indexOf(String(i.data?.look ?? i.data?.kind ?? '')), v = kind >= 0 ? kind : i.id % 3, m = r.solid(), a = r.part('i_break', v, m); let was = -1, pop = 1; const whole = a.geometry, shards = r.later('i_break_x', v); r.root.rotation.y += (i.id * 1.7) % 6; return { tint: '#ffd890', ring: 0, usable: (q) => q.state === 0, draw(q, dt) { const now = on(q); if (now !== was) { a.geometry = now ? shards : whole; if (was >= 0) pop = 0; was = now; } if (pop < 1) { pop = Math.min(1, pop + dt * 6); a.scale.set(0.45 + 0.55 * pop, 1 + (1 - pop) * 1.4, 0.45 + 0.55 * pop); } } }; },
  quest(r, i) {
    if (i.data?.sled) return stoveSled(r, i); if (i.data?.dusk) return bigCloth(r, i); if (i.data?.veil) return lanternVeil(r); if (i.data?.bell) return handBell(r, i); if (i.data?.captain && i.data.look === 'bones') return KINDS.hunt_track!(r, i); // erste Spur einer Jagd; zwischen falschen sieht sie aus wie diese
    const look = String(i.data?.look ?? 'rune_stone'), cage = look === 'cage', lit = !!i.data?.lit, picked = look === 'mushroom_glow', m = r.solid({ tall: !i.data?.lift /* Lasten sind kniehoch und werden getragen: Vor dem Träger dürfen sie nicht durchsichtig werden */ }), form = ICED.has(look) && r.ctx.map.regionId !== 'frostcrown' ? THAWED : 0, own = i.data?.form !== undefined ? FORMS[look] : undefined, p = own ? r.part(own, Number(i.data.form), m) : r.part(cage ? 'i_cage' : look, form, m), e = new Ease(2.2), size = num(i.data?.scale, 1), shut = p.geometry; let high = Number(i.data?.high ?? 0), broken: THREE.BufferGeometry | null = cage ? r.later('i_cage', 1) : null, burst = 0, was = -1; p.scale.setScalar(size); if (i.data?.help) p.visible = false; /* hier liegt schon jemand, nur der Schein lädt zum Helfen ein */ if (cage) p.rotation.y = CAM - i.rot; // die Lücke zwischen den Stäben zeigt zur Kamera, die sich nie dreht
    // Was noch zu tun ist, trägt einen Schein: Gold lädt ein, Violett heißt versiegelt. Entzündetes leuchtet erst danach.
    const goal = !!i.data?.goal /* hierher soll etwas gebracht werden */, sealed = !i.prompt && i.kind !== 'beat' && !goal && !i.data?.lift && !i.data?.pile, ray = r.fx('rays', lit || !sealed ? '#fff2cc' : '#e0c0ff', lit ? r.ctx.theme.glow : sealed ? CURSE : '#ffd58a', 2.6, 2.2, 0.3);
    if (look === 'arch') r.part('i_bell', 0, m); if (i.data?.roll !== undefined) return rolling(r, i, look, m, p, ray);
    // Danach: Zerschlagenes liegt in Trümmern, Mitgenommenes ist weg, Ausgelöschtes kalt (data/quests/after). Nester und Fallen der Abläufe sagen es mit ihrem Zustand, Schalter mit Feuer mit `fire`
    const role = i.kind === 'beat' ? (i.data.role as string | undefined) : undefined, fire = i.data?.fire as 'lit' | 'out' | undefined, after = (): After | undefined => (role === 'nest' || role === 'trap' ? 'broken' : role === 'hive' ? 'down' : (i.data?.after as After | undefined)), ruin = after() === 'broken' && !cage ? ruinOf(look) : null, wreck = ruin && r.later(ruin[0], ruin[1]);
    const cold = lit || fire || after() === 'out' ? coldModel(r, look, form) : null, chest = look === 'crate' && (after() === 'open' || role === 'decoy') ? r.later('i_crate_open', 0) : look === 'cellar_door' && after() === 'open' ? r.later('i_cellar_open', 0) : null, hollow = look === 'giant_clam' && i.data?.after === 'stays' ? r.later('giant_clam', 1) : null; /** Übergang zum Zustand danach, 0..1 */ const fell = new Ease(5), turned = p.rotation.y;
    const settle = (q: Interactable, dt: number) => {
      if (i.data?.raise && i.data.high === undefined) p.rotation.set(1.42 * (1 - fell.to(q.state >= 2 ? 1 : 0, dt)), turned, 0, 'YXZ'); // liegt am Boden, bis man es aufstellt
      const how = after(), now = role === 'trap' ? !!q.data?.spent : role === 'cap' ? q.state >= 1 : q.state >= 2, k = fell.to(now ? 1 : 0, dt), burns = fire === 'lit' ? q.state >= 1 : fire === 'out' ? q.state < 1 : lit ? q.state >= 2 : how !== 'out' || q.state < 2; if (cold) p.geometry = burns ? shut : cold;
      if (role === 'cap') { const s = size * (1 - 0.65 * k); p.scale.set(s, size * (1 - 0.85 * k), s); return; } if (!how || how === 'stays' || how === 'out') { if (hollow) p.geometry = now ? hollow : shut; return; }
      if (how === 'open') { if (chest) p.geometry = now ? chest : shut; if (now) p.scale.setScalar(size * (1 + 0.12 * Math.sin(Math.PI * k))); return; }
      if (how === 'down') { p.rotation.set(1.42 * k * k, turned, 0, 'YXZ'); p.position.y = 0.12 * k; return; }
      if (how === 'gone') { const thin = look === 'rift', flat = look === 'snow_drift'; p.visible = k < 0.97; p.scale.set(size * (flat ? 1 + 0.15 * k : 1 - k), size * (thin ? 1 - 0.3 * k : 1 - k), size * (flat ? 1 + 0.15 * k : 1 - k)); p.position.y = thin || flat ? 0 : 0.5 * k; return; }
      if (wreck) { p.geometry = now ? wreck : shut; const pop = now ? 0.7 + 0.3 * k : 1, s = now ? size * ruin![2] * pop : size * (1 - 0.3 * k); p.scale.set(s, now ? s * (1 + 0.5 * (1 - k)) : s, s); } else p.scale.set(size * (1 + 0.12 * k), size * (1 - 0.78 * k), size * (1 + 0.12 * k)); // sackt zusammen
    };
    const guard = i.data?.cover ? cover(r, i, shut, size) : i.data?.buried ? buried(r, size) : i.data?.sunk ? sunk(r, Math.min(1.3, size)) : look === 'charcoal_kiln' && after() === 'out' ? capped(r, shut, size) : lit ? ovenFire(r, look, size) : null;
    /* Glühendes, auf das erst Wasser muss (Ablauf `quench`): Glutlicht und Flammen, die mit jedem Guss kleiner werden */ const hot = i.data?.hot !== undefined ? [r.fx('flame', '#ff9a2c', '#e23c0e', 1.9, 1.5, 0.05), r.fx('rays', '#ffd08a', '#ff6a14', 3, 1.7, 0.2)] : null, heat = new Ease(3);
    const at = glide(i), load = i.kind === 'quest' && i.data?.n !== undefined ? loadFor(r.ctx, i.data.n as number) : null, peak = load ? ropeEnd(shut, cage) * size : 0; if (load && look === 'sun_link') { load.wide = ringWidth(shut) * size; load.rot = i.rot; }
    return { tint: sealed ? CURSE : '#ffd58a', ring: cage ? 1.7 : sealed || goal ? 1.9 : 1.35, ...(i.data?.lift ? { usable: (q: Interactable) => q.state === 0 && !!q.prompt && !q.data?.wait } : goal ? { usable: (q: Interactable) => q.state < 2 } : sealed ? { ringTint: '#c58cff', usable: (q: Interactable) => q.state < 2 && !q.data?.out } : {}), draw(q, dt, t) {
      const o = e.to(used(q), dt); if (was >= 0 && q.state >= 2 && was < 2) burst = 1; was = q.state; burst = Math.max(0, burst - dt * 0.9); if (cage && q.state >= 2 && (role !== 'decoy' || q.data?.after) /* falsche Käfige nur, wenn sie jemand geöffnet hat */ && p.geometry === shut) p.geometry = broken ??= r.model('i_cage', 1);
      if (q.data?.stolen) { r.root.visible = false; return; } settle(q, dt); guard?.(q, dt, t); if (hot) { const k = heat.to(Number(q.data?.hot ?? 0) / 3, dt); hot[0]!.f.k.x = 0.9 * k; hot[0]!.q.scale.set(1.9 * (0.6 + 0.4 * k), 0.4 + 1.1 * k, 1); hot[1]!.f.k.x = 0.9 * k * (0.9 + 0.1 * Math.sin(t * 7)); for (const h of hot) h.q.visible = k > 0.03; } if (i.data?.shovel) p.scale.set(size * (1 - 0.2 * o), size * Math.max(0.02, 1 - 0.45 * q.progress) * (1 - 0.9 * o), size * (1 - 0.2 * o)); // wird Schaufel für Schaufel flacher
      const glow = fire ? (fire === 'lit' ? Math.min(1, q.state) : 1 - Math.min(1, q.state)) : 0; m.k.x = fire ? 0.12 + 0.88 * glow + burst * 0.5 : lit ? 0.12 + 1.7 * o + burst : picked ? 1.2 * (1 - o) + 0.1 : 1 - 0.6 * o; if (picked) p.scale.set(size * (1 - 0.35 * o), size * (1 - 0.7 * o), size * (1 - 0.35 * o));
      if (q.data?.y) { at.to(q, dt); p.position.y = Number(q.data.y) + HUB; p.scale.setScalar(size * 0.7); at.put(r); /* verladen: liegt oben auf und fährt mit */ } else { at.at(q); if (high || q.data?.high) { high = damp(high, q.state >= 2 && after() === 'broken' ? 0 /* fällt herunter */ : Number(q.data?.high ?? 0), 6, dt); if (Math.abs(high) < 0.005) high = 0; p.position.y = high; } } // eine Kurbel hebt es herauf oder lässt es herab
      if (i.data?.high !== undefined) ray.q.position.y = 0.3 + high;
      if (load) { load.high = high; load.floor = high + (cage ? FLOOR * size : 0); load.top = p.position.y + peak; load.x = q.state >= 2 && (after() === 'gone' || after() === 'broken') ? Infinity /* mitgenommen oder zersprungen: Das Seil ist frei */ : q.x; load.z = q.z; }
      // Galopp: setzt im Takt auf, hebt mit der Nase voran ab und kommt vorn herunter. `high` ist dafür zu träge geglättet, das Pferd schwebte
      if (look === 'i_horse') { const g = t * 9 + i.id; p.position.y = 0.42 * Math.abs(Math.sin(g)) - 0.3; p.rotation.x = -0.13 * Math.sin(2 * g); }
      const a = goal ? (q.state >= 2 ? 0 : q.data?.call ? 0.8 : 0.3) : lit ? 0.75 * o : 0.45 * (1 - o); ray.f.k.x = (a + q.progress * 0.5 + burst) * (0.9 + 0.1 * Math.sin(t * 2.2)); ray.q.visible = ray.f.k.x > 0.03; } };
  },
  npc: (r, i) => person(r, i, 0), merchant: (r, i) => person(r, i, 1), lost_soul: (r, i) => person(r, i, 2),
};
/** Handglocke: liegt am Boden oder hängt am Gürtel dessen, der sie trägt, und schwingt, solange er läuft */
function handBell(r: Rig, i: Interactable): Spec {
  const m = r.solid(), body = new THREE.Group(), b = r.part('i_handbell', 0, m, body); r.root.add(body); let swing = 0, phase = 0;
  return { tint: '#ffd58a', ring: 0.9, usable: (q) => q.state === 0 && !!q.prompt, draw(q, dt, t, s) {
    const a = q.data?.holder ? s.state.actors.find((o) => o.id === q.data.holder) : undefined; r.root.visible &&= !!a || !s.state.run.quest?.complete;
    if (!a) { r.root.position.set(q.x, r.ctx.field.heightAt(q.x, q.z), q.z); body.position.set(0, 0.02, 0); body.rotation.set(0, i.rot, 0); b.rotation.set(0, t * 0.4, 0); b.scale.setScalar(1.5); return; }
    const x = a.px + (a.x - a.px) * s.alpha, z = a.pz + (a.z - a.pz) * s.alpha, go = Math.hypot(a.vx, a.vz) > 2.4 ? 1 : 0; swing += (go - swing) * Math.min(1, dt * 5); phase += dt * 11;
    r.root.position.set(x, r.ctx.field.heightAt(x, z), z); r.root.rotation.y = 0; body.rotation.set(0, a.facing, 0); body.position.set(Math.cos(a.facing) * 0.34, 0.72, -Math.sin(a.facing) * 0.34); b.scale.setScalar(1.45); b.rotation.set(Math.sin(phase) * 0.55 * swing, 0, 0.12 + Math.cos(phase * 0.5) * 0.2 * swing); } };
}
/** Länge des Schlittens bis zum Bug, Höhe der Hand am Seil */ const BOW = 1.5, GRIP = 0.95;
/** Schlitten mit Ofen: hinten die kleine Feuerschale, vorn die Ladung und das Holz, das noch da ist. Das Seil spannt sich zu dem, der zieht. Gleitet zwischen den Takten weich weiter. */
function stoveSled(r: Rig, i: Interactable): Spec {
  const look = String(i.data?.look ?? 'sled'), big = look === 'sledge', bed = big ? 0.6 : 0.5, m = r.solid(), w = r.solid(), body = new THREE.Group(), at = { x: i.x, z: i.z, rot: i.rot }, heat = new Ease(2.2), put = (kind: string, v: number, mat: Solid, x: number, y: number, z: number, s: number, ry = 0) => { const q = r.part(kind, v, mat, body); q.position.set(x, y, z); q.scale.setScalar(s); q.rotation.y = ry; return q; };
  r.root.add(body); put(look, 0, m, 0, 0, 0, big ? 1.1 : 1.25); put('i_firebowl', 0, m, 0, bed - 0.12, -0.72, 0.62); const coals = put('i_firebowl_wood', 0, w, 0, bed - 0.12, -0.72, 0.62); put('crate', 0, m, -0.12, bed + 0.12, 0.3, 0.55, 0.2); const logs = [0, 1, 2, 3].map((n) => put('log', 0, m, 0.02, bed + 0.1 + (n >> 1) * 0.15, 0.82 + (n % 2) * 0.2, 0.24, 0.08 * n));
  const fire = r.fx('flame', '#ff9f30', '#f0700f', 1, 1.25, bed + 0.5), rope = r.part('i_rope', 0, m); coals.castShadow = false;
  return { tint: '#ffc873', ring: 1.5, usable: (q) => q.state === 0 && !!q.prompt, draw(q, dt, t, s) {
    const k = Math.min(1, dt * 12); if (Math.hypot(q.x - at.x, q.z - at.z) > 5) { at.x = q.x; at.z = q.z; at.rot = q.rot; } const go = Math.hypot(q.x - at.x, q.z - at.z); at.x += (q.x - at.x) * k; at.z += (q.z - at.z) * k; at.rot += Math.atan2(Math.sin(q.rot - at.rot), Math.cos(q.rot - at.rot)) * k;
    const y = r.ctx.field.heightAt(at.x, at.z) - 0.02; r.root.position.set(at.x, y, at.z); r.root.rotation.y = 0; body.rotation.y = at.rot; body.rotation.z = Math.sin(t * 9) * Math.min(0.02, go * 0.12);
    const l = heat.to(num(q.data?.heat, 0) / 10, dt); fire.f.k.x = l > 0.02 ? 0.45 + 0.55 * l : 0; fire.q.visible = l > 0.02; fire.q.position.set(Math.sin(at.rot) * -0.72, bed + 0.58, Math.cos(at.rot) * -0.72); fire.q.scale.set(0.6 + 0.4 * l, 0.6 + 0.65 * l, 1); w.k.x = l; w.k.w = 1 - 0.2 * l; logs.forEach((o, n) => (o.visible = n < num(q.data?.wood, 0)));
    const a = q.data?.pull ? s.state.actors.find((o) => o.id === q.data.pull) : undefined; rope.visible = !!a; if (!a) return;
    const bx = Math.sin(at.rot) * BOW, bz = Math.cos(at.rot) * BOW, hx = a.px + (a.x - a.px) * s.alpha - at.x, hz = a.pz + (a.z - a.pz) * s.alpha - at.z, dx = hx - bx, dz = hz - bz, flat = Math.hypot(dx, dz), up = GRIP - bed; rope.position.set(bx, bed, bz); rope.scale.set(1, 1, Math.max(0.05, Math.hypot(flat, up))); rope.rotation.set(-Math.atan2(up, flat), Math.atan2(dx, dz), 0, 'YXZ'); } };
}
/** Blasebalg am Rand der Köhlerhütte: Wer tritt, drückt ihn zusammen, danach füllt er sich wieder */
function bellows(r: Rig): Spec { const m = r.solid(), b = r.part('bellows', 0, m), e = new Ease(4); return { tint: '#ffb648', ring: 1.15, usable: (i) => i.state === 0, draw(q, dt, t) { b.scale.y = 1 - 0.24 * e.to(q.state ? 0.5 + 0.5 * Math.sin(t * 6) : clamp(q.progress, 0, 1), dt); } }; }
/** Siegel eines Sperrgitters: Ringhälften, zerspringt beim Lösen */
function floatingSeal(r: Rig): Spec {
  const m = r.solid({ tall: true }), e = new Ease(1.5), w = [-1, 1].map((s, j) => { const g = new THREE.Group(); r.root.add(g); r.part('i_seal_half', j, m, g); return { g, s }; });
  return { tint: r.ctx.theme.glow, ring: 1.3, draw(q, dt, t) { const o = e.to(on(q), dt), k = smoothstep(o), z = Math.max(0.001, 1 - k * k); r.root.visible &&= o < 0.985; for (const { g, s } of w) { g.position.set(s * k * 1.4, 1.62 + Math.sin(t * 1.1) * 0.06 + k * 0.5, 0); g.rotation.z = -s * k * 0.9; g.scale.setScalar(z); } m.k.x = q.state ? 1.8 * (1 - k) : 0.9 + 0.2 * Math.sin(t * 1.8) + q.progress; } };
}
/** Der eigene Held steht so nah, dass er bald sprechen könnte: Zeit, die Nahstufe zu bauen */
const heroNear = (i: Interactable, s: GameSession): boolean => { const me = s.state.actors.find((a) => a.id === s.localId); return !!me && Math.hypot(me.x - i.x, me.z - i.z) < 8; };
/** Ansässige: echte Figur, falls vorhanden, sonst verhüllte Gestalt; Händler mit Auslage, Seele schwebend */
function person(r: Rig, i: Interactable, v: number): Spec {
  const who = whoIs(i, r.ctx.map.interactables), fig = who ? npcFigure(who, r.ctx.q) : null, walks = i.data?.n !== undefined, m = r.solid(), act = fig ? idleActor(nameOf(i)!) : null, e = new Ease(1.5), body = new THREE.Group(), at = { x: i.x, z: i.z }; let turn = i.data?.caged ? CAM : i.rot, /** im Gespräch dem Helden zugewandt */ lean = 0, /** Licht von vorn im Gespräch, damit das Gesicht auch nachts zu lesen ist */ lit = 0, /** Höhe im Käfig, der an der Kurbel hängt */ up = -1; r.root.add(body); if (fig) body.add(fig.root); else r.part('i_figure', v, m, body);
  if (v === 1) { const st = r.part('i_stall', 0, r.solid({ tall: true })); st.position.set(0.25, 0, -1.55); }
  return { tint: v === 2 ? '#7ff5dc' : v === 1 ? '#ffb648' : '#ffe2a8', ring: v === 1 ? 0 : 0.75, usable: (q) => q.state < 2 && !q.data?.caged /* am Käfig selbst steht schon ein Ring */ && !q.data?.pull /* das Zugtier spricht nicht */ && q.data?.g === undefined /* in der Schlange der Unterstadt lädt niemand zum Benutzen ein */, dispose: () => fig?.dispose?.(), draw(q, dt, t, s) {
    if (q.data?.band && q.data.caged) r.root.visible = false; // hinter dem Tuch: Schaufel und Laterne ragten sonst hindurch
    if (fig && act) { act.anim.t += dt; act.x = act.px = q.x; act.z = act.pz = q.z; const meets = s ? faceFor(q, s) : null, rest = q.data?.caged ? CAM : q.rot, look = rest + (lean = damp(lean, meets === null ? 0 : angleDiff(rest, meets), 4, dt)); if (!walks) body.rotation.y = lean; act.facing = act.pf = look; if (walks) act.mem.folk = q.data?.caged ? 'caged' : q.state === 1 ? 'home' : 'freed'; // danach richtet sich die Haltung (figures/anim/folk.ts)
      // Wer mitläuft: Die Figur liest ihr Tempo aus der eigenen Lage. Darum steht sie in Weltkoordinaten, der Rahmen gleicht es aus.
      if (walks) { r.root.rotation.y = 0; r.root.position.y = r.ctx.field.heightAt(q.x, q.z) - 0.02; at.x += (q.x - at.x) * Math.min(1, dt * 12); at.z += (q.z - at.z) * Math.min(1, dt * 12); if (Math.abs(q.x - at.x) + Math.abs(q.z - at.z) > 6) { at.x = q.x; at.z = q.z; } const box = q.data?.caged && q.data.g === undefined ? loadOf(r.ctx, q.data.n as number) : undefined, inside = box && Math.abs(box.x - q.x) + Math.abs(box.z - q.z) < 0.1 ? box.floor : 0; up = up < 0 || q.data?.caged ? inside : damp(up, 0, 9, dt); body.position.set(-q.x, up, -q.z); fig.root.position.set(at.x, 0, at.z); fig.root.rotation.y = turn = turn + Math.atan2(Math.sin(look - turn), Math.cos(look - turn)) * Math.min(1, dt * 9); r.root.visible &&= !(q.state >= 2 && !q.data?.freed); }
      if (s && fig.prepare) { if (talk.k > 0 && talk.with?.id === q.id) talk.ready = fig.prepare(true); else if (heroNear(q, s)) fig.prepare(); } if (s) fig.face?.(meets === null ? null : gazeFor(q, s)); fig.update(act, dt, s); if (meets !== null) fig.bone?.('head', talk.head); if (lit > 0 || meets !== null) { lit = damp(lit, meets === null ? 0 : 1, 3, dt); if (lit < 0.004) lit = 0; fig.soften?.(0.3 * lit, 1 - 0.3 * lit); } } else { body.scale.set(1, 1 + Math.sin(t * 1.6 + i.id) * 0.008, 1); body.rotation.z = Math.sin(t * 0.7 + i.id) * 0.015; }
    if (v === 2) { const l = e.to(1 - used(q), dt); body.position.y = 0.16 + Math.sin(t * 1.2) * 0.07 + (1 - l) * 1.6; body.scale.setScalar(Math.max(0.001, l)); body.visible = l > 0.03; m.k.x = 1 + (1 - l) + 0.12 * Math.sin(t * 1.9); } } };
}
export function createView(ctx: EnvCtx, M: Materials, i: Interactable): View | null {
  const b = i.kind === 'beat' ? (i.data?.look || i.data?.trail ? (r: Rig, i: Interactable) => beatSpec(r, i, KINDS.quest!, KINDS.lever!)! : undefined) : KINDS[i.kind]; if (!b) return null; const r = new Rig(ctx, M); const y = ctx.field.heightAt(i.x, i.z); r.root.position.set(i.x, (i.kind === 'beat' && i.data.look === 'boat' && y < WATER_Y ? -0.28 /* schwimmt */ : y) - 0.02, i.z); r.root.rotation.y = i.rot; const q = b(r, i), solids = r.mats.filter((m): m is Solid => 'hi' in m); for (const m of solids) m.hi.set(q.tint);
  const v: View = { root: r.root, parts: r.parts, spare: r.spare, ring: q.ring, ...(q.ringTint ? { hue: new THREE.Color(q.ringTint) } : {}), near: 0, heat: q.heat, usable: ((own) => (x: Interactable) => !x.data?.stolen && own(x))(q.usable ?? ((x: Interactable) => x.state === 0 && x.prompt !== '' && !x.data?.wait)), draw(x, dt, t, s, cam) { for (const m of solids) m.k.y = v.near; q.draw(x, dt, t, s, cam); }, dispose() { q.dispose?.(); r.free(); } }; return v;
}

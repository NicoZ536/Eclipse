/** Darstellung der Auftragsdinge aus den neuen Kapiteln. Die Regeln kennen nur den Platzhalter (`data.look`); welches Ding daraus wird, entscheidet hier der Auftrag der Karte. */
import * as THREE from 'three';
import type { GameSession } from '../../../contracts/app';
import type { Interactable } from '../../../contracts/sim';
import { clamp, damp, smoothstep } from '../../../core/math';
import type { Rig, Spec } from './kinds';
import type { Solid } from './materials';
import './questModels';

const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d), GOLD = '#ffd58a';
/** Auftrag und Platzhalter → Modell, Spielart je Ziel, Größe gegenüber dem Platzhalter */
type Swap = readonly [model: string, variant: (n: number) => number, size: number];
const SWAP: Record<string, Partial<Record<string, Swap>>> = {
  frost_things: { crate: ['q_trunk', (n) => n % 3, 1.05] }, frost_ice: { crate: ['q_trunk', () => 3, 1.1] }, frost_stones: { crate: ['q_trunk', () => 4, 1.1] },
  sands_trail: { crate: ['q_camp', () => 0, 1.05] }, sands_lamps: { brass_lamp: ['q_lamp', () => 0, 0.72] }, sands_handles: { firewood: ['q_handles', () => 0, 1.05] }, sands_colors: { urn: ['q_pigment', (n) => n % 3, 0.8] },
  sea_bottles: { urn: ['q_bottle', () => 0, 0.85] }, sea_keel: { log: ['q_keel', () => 0, 1] }, sea_amber: { crate: ['q_amberbox', () => 0, 1] },
  cellar_files: { crate: ['q_files', (n) => n % 3, 1] }, cellar_moss: { sacks: ['q_moss', () => 0, 1.05] },
  morning_apples: { crate: ['q_apples', () => 0, 1] }, morning_glass: { crate: ['q_glass', () => 0, 1] },
};
/** Ersatz für einen Platzhalter, der sich sonst wie bisher verhält (auch getragen und verladen) */
export const swapOf = (quest: string | undefined, i: Pick<Interactable, 'data'>): { model: string; v: number; size: number } | null => { const s = quest ? SWAP[quest]?.[String(i.data?.look)] : undefined; return s ? { model: s[0], v: s[1](Math.max(0, num(i.data?.n, 0))), size: s[2] } : null; };

/** Eigene Darstellung für dieses Ding, sonst null */
export function questView(r: Rig, i: Interactable): Spec | null {
  const quest = r.ctx.map.quest, look = i.data?.look; if (i.data?.sled) return stoveSled(r, i); if (i.data?.shovel) return drift(r, i, 0);
  if (quest === 'frost_pass' && look === 'snow_drift') return drift(r, i, 1); if (quest === 'frost_bells' && look === 'snow_drift') return gather(r, 'q_bells', 1.35); if (quest === 'frost_flags' && look === 'banner_torn') return flag(r, i);
  if (look === 'blind_mirror' && r.ctx.map.regionId === 'lightsands' && i.data?.lit) return mirror(r, i); if (quest === 'sands_polishing' && look === 'coral') return gather(r, 'q_shells', 1.25);
  if (quest === 'morning_roses' && look === 'roots') return gather(r, 'q_rose', 1.35); return null;
}

/** Länge des Schlittens bis zum Bug, Höhe der Hand am Seil */ const BOW = 1.5, GRIP = 0.95;
/** Linns Schlitten mit Kanonenofen: hinten der Ofen, davor die Ladung, vorn das Holz, das noch da ist. Das Seil spannt sich zu dem, der zieht. Gleitet zwischen den Takten weich weiter, wirft Schnee auf und klingelt sichtbar. */
function stoveSled(r: Rig, i: Interactable): Spec {
  const big = i.data?.look === 'sledge', soup = r.ctx.map.quest === 'frost_soup', bed = big ? 0.66 : 0.6, m = r.solid(), w = r.solid(), body = new THREE.Group(), at = { x: i.x, z: i.z, rot: i.rot }; let heat = -1, pace = 0;
  const put = (kind: string, v: number, mat: Solid, x: number, y: number, z: number, s: number, ry = 0) => { const q = r.part(kind, v, mat, body); q.position.set(x, y, z); q.scale.setScalar(s); q.rotation.y = ry; return q; }, bare = (q: THREE.Mesh) => { q.castShadow = false; return q; };
  r.root.add(body); put(big ? 'sledge' : 'q_sled', 0, m, 0, 0, 0, big ? 1.1 : 1.25); put('q_stove', 0, m, 0, bed, -0.78, 1.05); bare(put('q_stove_glow', 0, w, 0, bed, -0.78, 1.05)); const smoke = bare(put('q_stove_smoke', 0, m, 0, bed, -0.78, 1.05)); put('q_load', soup ? 1 : 0, m, 0, bed, 0.12, 1); const steam = soup ? bare(put('q_steam', 0, m, 0, bed, 0.12, 1)) : null, logs = [0, 1, 2, 3].map((n) => put('q_billet', n % 2, m, 0, bed + (n >> 1) * 0.17, (soup ? 0.98 : 0.8) + (n % 2) * 0.2 - (n >> 1) * 0.02, 0.95, 0.05 * n - 0.06)), spray = bare(put('q_spray', 0, m, 0, 0, 0, 1.15)); if (!big) put('q_bellstrap', 0, m, 0, 0, 0, 1.25);
  const fire = r.fx('flame', '#ff9f30', '#f0700f', 0.5, 0.55, bed + 0.5), rope = r.part('i_rope', 0, m);
  return { tint: '#ffc873', ring: 1.5, usable: (q) => q.state === 0 && !!q.prompt, draw(q, dt, t, s) {
    const k = Math.min(1, dt * 12); if (Math.hypot(q.x - at.x, q.z - at.z) > 5) { at.x = q.x; at.z = q.z; at.rot = q.rot; } const go = Math.hypot(q.x - at.x, q.z - at.z); at.x += (q.x - at.x) * k; at.z += (q.z - at.z) * k; at.rot += Math.atan2(Math.sin(q.rot - at.rot), Math.cos(q.rot - at.rot)) * k; pace = damp(pace, Math.min(1, go * 12), 6, dt);
    const y = r.ctx.field.heightAt(at.x, at.z) - 0.02; r.root.position.set(at.x, y, at.z); r.root.rotation.y = 0; body.rotation.y = at.rot; body.rotation.z = Math.sin(t * 9) * 0.02 * pace; spray.visible = pace > 0.12;
    const want = num(q.data?.heat, 0) / 10; heat = heat < 0 ? want : damp(heat, want, 2.2, dt); w.k.x = heat * (1 + 0.06 * Math.sin(t * 9)); smoke.visible = heat > 0.12; if (steam) steam.visible = heat > 0.3; logs.forEach((o, n) => (o.visible = n < num(q.data?.wood, 0)));
    // Die Flamme züngelt vor der Klappe; die Scheibe blickt immer zur Kamera
    fire.f.k.x = heat > 0.02 ? 0.45 + 0.55 * heat : 0; fire.q.visible = heat > 0.02; fire.q.position.set(Math.sin(at.rot) * -0.36, bed + 0.36, Math.cos(at.rot) * -0.36); fire.q.scale.set(0.34 + 0.16 * heat, 0.3 + 0.28 * heat, 1);
    pull(rope, q, s, at, bed); } };
}
/** Seil vom Bug zur Hand dessen, der zieht; niemand zieht: kein Seil */
function pull(rope: THREE.Mesh, q: Interactable, s: GameSession, at: { x: number; z: number; rot: number }, bed: number) {
  const a = q.data?.pull ? s.state.actors.find((o) => o.id === q.data.pull) : undefined; rope.visible = !!a; if (!a) return;
  const bx = Math.sin(at.rot) * BOW, bz = Math.cos(at.rot) * BOW, hx = a.px + (a.x - a.px) * s.alpha - at.x, hz = a.pz + (a.z - a.pz) * s.alpha - at.z, dx = hx - bx, dz = hz - bz, flat = Math.hypot(dx, dz), up = GRIP - bed; rope.position.set(bx, bed, bz); rope.scale.set(1, 1, Math.max(0.05, Math.hypot(flat, up))); rope.rotation.set(-Math.atan2(up, flat), Math.atan2(dx, dz), 0, 'YXZ');
}
/** Schneewehe (v = 0) oder gestochener Wall (1): sinkt beim Schaufeln, dabei fliegt Schnee; danach liegen zwei Haufen am Wegrand */
function drift(r: Rig, i: Interactable, v: number): Spec {
  const m = r.solid(), wall = r.part('q_drift', v, m), dug = r.part('q_drift_dug', 0, m), fly = r.part('q_drift_fly', 0, m), ray = r.fx('rays', '#fff2cc', GOLD, 2.6, 2.2, 0.5), size = num(i.data?.scale, 1.7) / (v ? 1.55 : 1.75); let open = -1, last = 0, stir = 0; fly.castShadow = false; for (const p of [wall, dug, fly]) p.scale.setScalar(size); const goal = !!i.data?.goal;
  return { tint: GOLD, ring: goal ? 1.9 : 1.6, usable: (q) => q.state < 2 && (goal || !!q.prompt), draw(q, dt, t) {
    const done = q.state >= 2 ? 1 : 0; open = open < 0 ? done : damp(open, done, 2.4, dt); const p = clamp(q.progress, 0, 1); stir = p > last ? 0.4 : Math.max(0, stir - dt); last = p; fly.visible = stir > 0 || (done > 0 && open < 0.85); fly.position.y = 0.2 - 0.15 * p;
    const h = (1 - 0.5 * p) * (1 - open); wall.visible = h > 0.03; wall.scale.set(size * (1 - 0.1 * p), size * Math.max(0.02, h), size); dug.visible = open > 0.02 || p > 0.25; dug.scale.set(size, size * Math.max(0.02, Math.max(open, smoothstep((p - 0.25) / 0.75) * 0.6)), size);
    const a = done ? 0 : goal ? (q.data?.call ? 0.8 : 0.3) : 0.35; ray.f.k.x = (a + p * 0.4) * (0.9 + 0.1 * Math.sin(t * 2.2)); ray.q.visible = ray.f.k.x > 0.03; } };
}
/** Etwas zum Ausgraben oder Einsammeln: Spielart 0 davor, 1 = was am Boden zurückbleibt */
function gather(r: Rig, model: string, size: number): Spec {
  const m = r.solid(), full = r.part(model, 0, m), pit = r.part(model, 1, m), ray = r.fx('rays', '#fff2cc', GOLD, 2.4, 2, 0.35); for (const p of [full, pit]) p.scale.setScalar(size);
  return { tint: GOLD, ring: 1.35, draw(q, _dt, t) { const got = q.state >= 2; full.visible = !got; pit.visible = got; full.rotation.z = q.progress > 0 && !got ? Math.sin(t * 24) * 0.03 : 0; ray.f.k.x = got ? 0 : (0.45 + q.progress * 0.5) * (0.9 + 0.1 * Math.sin(t * 2.2)); ray.q.visible = !got; } };
}
/** Fahne der Boten: liegt im Schnee, richtet sich beim Benutzen auf und weht dann über dem Hügel */
function flag(r: Rig, i: Interactable): Spec {
  const m = r.solid({ tall: true }), foot = r.solid(), pole = r.part('q_flag', 0, m), hole = r.part('q_flag_hole', 0, foot), ray = r.fx('rays', '#fff2cc', GOLD, 2.6, 2.2, 0.3), lie = 1.36; let up = -1; hole.scale.setScalar(1.25); pole.rotation.order = 'YXZ'; pole.rotation.y = Math.PI / 4 - i.rot; // das Tuch zeigt der Kamera seine Fläche
  return { tint: GOLD, ring: 1.35, draw(q, dt, t) { const want = q.state >= 2 ? 1 : 0.3 * clamp(q.progress, 0, 1); up = up < 0 ? want : damp(up, want, want > up ? 3.2 : 5, dt); const o = smoothstep(up); pole.rotation.z = -lie * (1 - o) + Math.sin(t * 7) * 0.02 * (q.state >= 2 ? Math.max(0, 1 - o) : 0); pole.position.set(0.55 * (o - 1), 0.12 + 0.1 * (1 - o), 0); ray.f.k.x = (q.state >= 2 ? 0.5 * o : 0.45) * (0.9 + 0.1 * Math.sin(t * 2.2)); ray.q.visible = true; } };
}
/** Großer Spiegel der Wüste: Auf der blinden Scheibe wächst das gefangene Turmlicht; voll strahlt er selbst. Den Stand des Spiegels, an dem gerade gearbeitet wird, meldet der Auftrag (`run.quest.glow`) */
function mirror(r: Rig, i: Interactable): Spec {
  const m = r.solid({ tall: true }), g = r.solid(), base = r.part('q_mirror', 0, m), sun = r.part('q_mirror_lit', 0, g), motes = r.part('q_mirror_motes', 0, g), ray = r.fx('rays', '#fff6dc', GOLD, 3.4, 3.2, 1.0), size = num(i.data?.scale, 1.35) * 0.84; let full = -1; sun.castShadow = motes.castShadow = false; for (const p of [base, sun, motes]) p.scale.setScalar(size); motes.position.y = 1.0 * size;
  return { tint: GOLD, ring: 1.6, usable: (q) => q.state < 2 && !!q.prompt, draw(q, dt, t, s) {
    const run = s?.state.run.quest as { glow?: number; marks?: { x: number; z: number; done: boolean }[] } | undefined, mine = run?.glow !== undefined && run.marks?.filter((k) => !k.done).every((k) => Math.hypot(k.x - q.x, k.z - q.z) <= 0.6 || !nearer(k, q, s)) ? run.glow : 0, want = q.state >= 2 ? 1 : mine; full = full < 0 ? want : damp(full, want, 4, dt);
    const o = Math.max(0.001, full); sun.visible = full > 0.02; sun.scale.set(size * (0.25 + 0.75 * o), size * (0.25 + 0.75 * o), size); sun.position.y = 1.42 * size; g.k.x = 0.42 + 0.3 * full + 0.05 * Math.sin(t * 2.6); motes.visible = full > 0.5; ray.f.k.x = Math.max(0, full - 0.35) * 1.2 * (0.9 + 0.1 * Math.sin(t * 1.7)); ray.q.visible = ray.f.k.x > 0.03; } };
}
/** Steht der Held näher an Ziel `k` als an diesem Spiegel? Dann gilt der gemeldete Stand nicht ihm */
const nearer = (k: { x: number; z: number }, q: { x: number; z: number }, s: GameSession): boolean => { const me = s.state.actors.find((a) => a.id === s.localId); return !!me && Math.hypot(k.x - me.x, k.z - me.z) < Math.hypot(q.x - me.x, q.z - me.z); };
/** Zutaten für Dinge, die ein anderes Modul baut. Lotsenfahrt: Jedes Fischerboot bekommt Mast, Netz und Fangkorb, je Boot in eigener Segelfarbe */
export function dressUp(r: Rig, i: Interactable) {
  if ((i.kind as string) !== 'convoy') return; const hull = r.parts[0]; if (hull?.mesh.parent) r.part('q_fishgear', Math.max(0, num(i.data?.n, 0)) % 3, hull.solid, hull.mesh.parent);
}

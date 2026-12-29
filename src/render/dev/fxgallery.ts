/** Effektgalerie der Entwicklungsseite: löst benannte Effekte nebeneinander aus. Aufruf: __dev.fx.atlas(), __dev.fx.row(['hit:fire', …]) usw. */
import * as THREE from 'three';
import type { SimEvent, WorldState } from '../../contracts/sim';
import type { Element } from '../../contracts/ids';
import { ELEMENTS } from '../../contracts/ids';
import { createKit, type FxKitImpl } from '../fx/kit';
import { ELEM } from '../fx/palette';
import { SPR } from '../fx/types';

interface Dev { state: WorldState; render: any; session: any; emit(e: SimEvent): void; step(n?: number, dt?: number): void }
export function createFxGallery(dev: Dev) {
  let kit: FxKitImpl | null = null;
  const me = () => dev.state.actors.find((a) => a.id === dev.session.localId)!;
  /** eigener Baukasten auf der Szene des Renderers, wird mit dessen Effekten fortgeschrieben */
  const k = () => { if (kit) return kit; const r = dev.render; kit = createKit({ scene: r.scene, q: r.q, u: r.u, tex: r.tex, lights: r.lights, figure: (i: number) => r.figs.get(i), shake() {}, kick() {}, flash() {}, shock() {}, hitstop() {}, heightAt: (x: number, z: number) => r.env?.field.heightAt(x, z) ?? 0 }); const f = r.fx, up = f.update.bind(f); f.update = (dt: number, s: any, cam: any) => { up(dt, s, cam); kit!.update(dt, cam); }; return kit; };
  /** Bildschirmraster um den Helden: i nach rechts, j nach unten (Kamera-Gierwinkel 225°) */
  const at = (i: number, j: number) => { const m = me(), y = Math.PI * 1.25, rx = -Math.cos(y), rz = Math.sin(y); return { x: m.x + rx * i - Math.sin(y) * j, z: m.z + rz * i - Math.cos(y) * j }; };
  const clone = (id: number, x: number, z: number, o: any = {}) => { const m = me(), a = structuredClone({ ...m, mem: {} }); Object.assign(a, { id, x, z, px: x, pz: z, kind: 'enemy', team: 'foes', defId: 'lost', statuses: [], action: null, setup: null, look: null, boss: null, elite: [], ...o }); dev.state.actors.push(a); return a; };
  let shot = 0;
  return {
    /** je Ansicht der nächste Zeitpunkt (in 60stel) derselben Szene */ seq(times: number[], fn: () => void) { this.clear(); fn(); dev.step(times[shot++ % times.length]!, 1 / 60); },
    kit: k, at, clone, clear() { const id = dev.session.localId; dev.state.actors = dev.state.actors.filter((a) => a.id === id); },
    atlas() { const K = k(); Object.values(SPR).forEach((s, n) => { const p = at((n % 8 - 3.5) * 1.35, n < 8 ? -2.2 : 2.6); K.emit({ sprite: s, n: 1, x: p.x, y: 1.1, z: p.z, life: 60, size: 1.25, spin: 0, color: ['#ff7a24', '#7ad4ff', '#8a35e8', '#7ed63a'][n % 4]!, hdr: 1.6, add: 0.3 }); }); },
    decals() { const K = k(); [SPR.ring, SPR.rune, SPR.cracks, SPR.impact, SPR.splat, SPR.star].forEach((s, n) => { const p = at((n % 3 - 1) * 4.4, n < 3 ? -2.8 : 3); K.decal({ sprite: s, x: p.x, z: p.z, r: 2, color: ['#7ad4ff', '#8a35e8', '#ff7a24', '#ffd9a0', '#1a0630', '#3fe8b4'][n]!, life: 1.6, hdr: 2, from: s === SPR.ring ? 0.3 : 1 }); }); },
    tools() { const K = k(), a = at(-5, -3), b = at(-1, -3); K.beam(a.x, 1, a.z, b.x, 1, b.z, '#8fc4ff', 0.16, 0.8, 0.8); const c = at(-5, -1.4), d = at(-1, -1.4); K.beam(c.x, 1, c.z, d.x, 1, d.z, '#3fe8b4', 0.14, 0.8);
      const e = at(2, -2.4); K.slash(e.x, 1, e.z, Math.PI * 1.25, 2.7, 2.2, '#ffd9a0', 0.4); const f = at(5.5, -2.4); K.slash(f.x, 1, f.z, 0, 2, Math.PI * 2, '#8a35e8', 0.5); const g = at(-4, 2.6); K.slash(g.x, 1, g.z, Math.PI * 1.75, 2.4, 2.6, '#7ad4ff', 0.4, { tilt: 1.2 });
      const h = at(-1, 3.4); K.lance(h.x, 1, h.z, Math.PI * 1.75, 4.5, 0.4, '#ffd9a0', 0.4); const i = at(5.6, 3.4); K.pillar(i.x, i.z, 4, 0.9, '#3fe8b4', 1); },
    /** Treffer aller Elemente im Raster */ hits(o: Partial<Extract<SimEvent, { type: 'hit' }>> = {}, els: Element[] = ELEMENTS) { els.forEach((el, n) => { const p = at((n % 4 - 1.5) * 3.4, n < 4 ? -2.3 : 2.6); clone(900 + n, p.x, p.z); dev.emit({ type: 'hit', srcId: me().id, dstId: 900 + n, x: p.x, z: p.z, amount: 20, crit: false, element: el, heavy: false, blocked: false, shielded: false, dot: false, dir: Math.PI * 1.75, ...o }); }); },
    /** fx-Ereignisse nebeneinander: Namen, Element, Radius */ named(list: [string, Element, number?, number?][], gap = 4.6) { const c = Math.ceil(Math.sqrt(list.length * 1.8)), rows = Math.ceil(list.length / c); list.forEach(([fx, element, r = 2, span = 0], n) => { const p = at((n % c - (c - 1) / 2) * gap, (Math.floor(n / c) - (rows - 1) / 2) * gap * 1.25), q = at((n % c - (c - 1) / 2) * gap + span, (Math.floor(n / c) - (rows - 1) / 2) * gap * 1.25); dev.emit({ type: 'fx', fx, x: p.x, z: p.z, r, element, dir: Math.PI * 1.75, ...(span ? { x2: q.x, z2: q.z } : {}) }); }); },
    /** Fähigkeit des Helden oder einer Gegnerkopie */ cast(ability: string, phase: 'windup' | 'active' = 'active', i = 0, j = 0, dir = Math.PI * 1.75, o: any = {}) { const p = at(i, j), id = 700 + Math.round(i * 10 + j * 100), a = clone(id, p.x, p.z, { kind: 'player', team: 'heroes', defId: 'guardian', facing: dir, pf: dir, ...o }); a.action = { id: ability, phase, t: 0.1, windup: 0.3, active: 0.15, recover: 0.3, aim: dir, aimX: p.x + Math.sin(dir) * 4, aimZ: p.z + Math.cos(dir) * 4, targetId: 0, hit: 0 }; dev.emit({ type: 'cast', actorId: id, ability, phase }); },
    /** Bodenstücke (tools/bilder/stuecke.mjs): je Kennung eine Zelle des Bilds, darin dasselbe Stück in den Drehungen `yaws`, gezeichnet wie im Spiel. Liefert die Dreiecke je Stück. */
    async ground(ids: string[], cols: number, rows: number, yaws = [0.35, 2]) {
      const [{ pieceOf }, { SolidBatch }, { findBase }, { loadAllImported }] = await Promise.all([import('../fx/loot'), import('../fx/zonesGl'), import('../../data/items'), import('../imported')]); await loadAllImported();
      const r = dev.render, cam = r.rig.cam as THREE.PerspectiveCamera, geos = ids.map((id, i) => pieceOf({ id, look: findBase(id)!.look!() }, 40 + i)), sizes = geos.map((g) => g.index!.count / 3), ctx = { scene: r.scene, q: r.q, u: r.u, lights: r.lights }, batch = new SolidBatch(ctx as never, geos, ids.length * yaws.length, false), tint = new THREE.Color('#8fb4ff'), p = new THREE.Vector3();
      me().scale = 0.01; /* der Held soll nichts verdecken */ dev.step(1, 1 / 60); cam.updateMatrixWorld(); batch.begin();
      ids.forEach((_, n) => yaws.forEach((yaw, k) => { p.set((((n % cols) + (k + 0.5) / yaws.length) / cols) * 2 - 1, 1 - ((Math.floor(n / cols) + 0.56) / rows) * 2, 0.5).unproject(cam).sub(cam.position); p.multiplyScalar((cam.position.y - 1.5) / -p.y).add(cam.position); batch.put(n, p.x, p.y, p.z, yaw, 0, 0.16, 0.97, tint); }));
      batch.end(); dev.step(1, 1 / 1000); batch.dispose(); return sizes;
    },
    ELEM,
  };
}

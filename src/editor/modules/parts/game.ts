/** Spielteil von „Teile bewegen“: Teile im Bild anklicken, am gemeinsamen Anfasser ziehen, Lagen messen. Welche Figur gemeint ist, sagt der Besitzer: Bewegung, Film, Werkstatt oder Szene. */
import * as THREE from 'three';
import type { Motion } from '../../../pack/motion/clips';
import { type FoundPart, partsOf } from '../../../pack/motion/parts/find';
import { modelOf, modelOfFigure } from '../../../pack/motion/parts/models';
import { type Frame, against, frame, nearRel, toRel } from '../../../pack/motion/parts/frame';
import type { PartRig } from '../../../pack/motion/parts/play';
import type { Hand, Hold, PartKey, PartTrack, Rel } from '../../../pack/shape/parts';
import { keyAt, untouchable } from '../../../pack/shape/parts';
import type { RiggedFigure } from '../../../render/figures/figure';
import type { Kit } from '../../game/kit';
import { Grip, type GripPart, type GripSeat, type GripShape, type Pulled, type Space, toward } from '../../game/grip';
import type { ViewPointer, ViewTool } from '../../game/view';
import { nowKey } from './model';
import { Touch } from './game/touch';
import { nameParts } from './names';
import type { PartsShelf } from './stock';

export type PartTool = 'pos' | 'rot' | 'size';
export type PartsNews = 'pick' | 'edit' | 'shape';
/** Wen und wie bearbeitet wird */
export interface Target {
  /** unterscheidet Besitzer und Figur */ key: string; fig(): RiggedFigure | null; motion: Motion; /** freie Lagen zählen im Raum der Bühne (Film) */ fixed: boolean; /** Spuren, wie sie jetzt gelten, und ihre Zeit */ tracks(): readonly PartTrack[] | undefined; time(): number; /** Name der Quelle in der Rechnung */ source: string;
  /** Gehört die Stelle einem anderen Werkzeug (Gelenk, Ring)? */ taken?(x: number, y: number): boolean; editable(): boolean; /** Mitte, um die leeres Ziehen kreist; null = nichts */ hub?(): THREE.Vector3 | null; /** etwas gewählt: Knochen loslassen */ picked?(): void; /** Klick neben alle Teile */ missed?(): void; /** nur Teile zählen, auch Klicks auf den Leib bleiben hier */ alone?: boolean;
}
export interface PartsPart extends PartsShelf {
  attach(t: Target | null): void; readonly target: Target | null; readonly found: readonly FoundPart[]; readonly model: string; /** … samt dem, was ein Held trägt */ readonly modelKey: string; readonly chosen: string | null; choose(id: string | null): void; tool: PartTool; on(fn: (n: PartsNews) => void): () => void; readonly hover: string | null;
  /** letzte Änderung aus dem Bild */ readonly edits: { rel: Rel; phase: 'begin' | 'live' | 'end' | 'cancel' };
  /** jetzige Lage gegen einen Halt */ rel(id: string, h: Hold): Rel | null; /** passende Lage in der Faust oder am Boden */ snug(id: string, how: 'fist' | 'stick' | 'lay', hand?: Hand): Rel | null; /** Lage der Hand am Teil, wenn sie es hier anfasst */ grip(id: string, hand: Hand): { p: Rel['p']; r: Rel['r'] } | null; /** Hände, die das Teil gerade halten, sonst die nächste */ holding(id: string): Hand[]; hands(): Hand[];
  picture(id: string): string | null; /** Abstand, um den eine folgende Hand ihr Teil verfehlt (m) */ missed(): number; place(id: string): { x: number; y: number } | null; refresh(): void; /** Knochen, an denen etwas hängen kann */ bones(): string[]; /** Sitz des Anfassers in der Ruhelage */ pivot(id: string): [number, number, number]; readonly dragging: boolean; /** So passt ein fremdes Modell an die Stelle dieses Teils; ohne Teil in die Hand */ fitFor(id: string | null, from: string): Promise<Rel>;
}
const ALL = ['x', 'y', 'z'] as const, SHAPES: Record<PartTool, GripShape> = { pos: { move: ALL, turn: [], size: 'none', free: 'view' }, rot: { move: [], turn: ALL, size: 'none' }, size: { move: [], turn: [], size: 'uniform' } }, UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion();
/** So tief (m) steckt eine Spitze im Boden, so weit neigt sie sich (rad) */ const DEEP = 0.1, LEAN = 0.1, /** Abstand vom Leib (m), in dem ein Teil in den Boden kommt: weit genug für die Füße, nah genug für die Hand */ OUT = 0.34;

export default (kit: Kit): PartsPart => {
  const ears = new Set<(n: PartsNews) => void>(), tell = (n: PartsNews) => { for (const f of [...ears]) f(n); }, touch = new Touch(kit), edits: PartsPart['edits'] = { rel: { p: [0, 0, 0], r: [0, 0, 0], s: 1 }, phase: 'end' };
  let target: Target | null = null, chosen: string | null = null, hover: string | null = null, tool: PartTool = 'pos', known: unknown = null, hoverAt = 0, shape = '';
  const fig = () => target?.fig() ?? null, rigOf = (): PartRig | null => { const f = fig(); return f && !untouchable(f.model.key) ? target!.motion.partsOf(f, true) : null; };
  /** Lagen gibt es erst, wenn die Figur einmal mit ihnen gerechnet hat */ const wake = (id: string | null) => { const r = rigOf(); if (!r) return; r.wanted.clear(); if (id && r.index(id) >= 0 && r.found.parts[r.index(id)]!.way === 'bone') r.wanted.add(id); };
  const course = (id: string): { id: string; keys: readonly PartKey[]; i: number } | undefined => { const keys = target?.tracks()?.find((t) => t.part === id)?.keys; return keys ? { id: target!.source, keys, i: keyAt(keys, target!.time() + 1e-4) } : undefined; };
  const seat = (id: string, h: Hold): Frame | null => rigOf()?.holdOf(id, h, !!target?.fixed, course(id)) ?? null, hold = (id: string): Hold => nowKey(target?.tracks() as PartTrack[] | undefined, id, target?.time() ?? 0).to;
  const rel = (id: string, h: Hold): Rel | null => { const r = rigOf(), now = r?.worldOf(id), at = r && seat(id, h); return now && at ? toRel(against(at, now)) : null; };

  // ---- Anfasser
  /** Mitte des Anfassers gegen das Teil: Eine Waffe dreht sich um ihren Griff, geschoben wird sie an ihrer Mitte. Dort liegt der Anfasser nicht auf der Hand. */
  const heart = (id: string): THREE.Vector3 => { const r = rigOf(), i = r?.index(id) ?? -1, p = r?.found.parts[i], f = fig(); if (!p || !f || p.way !== 'bone' || tool === 'rot') return new THREE.Vector3(); return new THREE.Vector3(...p.at).sub(f.S.rest[f.S.rig.id(p.bone)]!); }, spot = (id: string, w: Frame) => heart(id).multiplyScalar(w.s).applyQuaternion(w.q).add(w.p);
  const grip = new Grip(kit, () => kit.view.layer('parts'), () => 'bone'); let start: { now: Frame; at: Frame; near: Rel; moved: boolean; first: ViewPointer } | null = null, turned: 'x' | 'y' | 'z' | null = null, press: { x: number; y: number; id: string | null; moved: boolean; hub: THREE.Vector3 | null } | null = null;
  const send = (phase: PartsPart['edits']['phase'], r?: Rel) => { if (r) edits.rel = r; edits.phase = phase; tell('edit'); };
  const begin = (p: ViewPointer | null): boolean => { const r = rigOf(), id = chosen; if (!r || !id) return false; const now = r.worldOf(id), at = seat(id, hold(id)); if (!now || !at) return false; start = { now, at, near: toRel(against(at, now)), moved: false, first: p ?? (null as never) }; return true; };
  const give = (x: Pulled) => { const s = start!, w: Frame = { p: s.now.p.clone(), q: s.now.q.clone(), s: s.now.s }; if (x.kind === 'move') w.p.add(x.by); else if (x.kind === 'turn') w.q.premultiply(q.setFromAxisAngle(x.dir, (x.deg * Math.PI) / 180)); else { const mid = spot(chosen!, s.now); w.s = Math.max(0.01, w.s * x.size.x); w.p.sub(mid).multiplyScalar(w.s / s.now.s).add(mid); } /* Was nicht bewegt wurde, behält seine Zahl ganz genau */ const n = nearRel(toRel(against(s.at, w)), s.near.r); send('live', { p: x.kind === 'turn' ? s.near.p : n.p, r: x.kind === 'turn' ? n.r : s.near.r, s: x.kind === 'size' ? n.s : s.near.s }); };
  const seatOfGrip: GripSeat = {
    kind: 'bone', get spaces(): readonly Space[] { return ['own', 'world', 'view']; }, get at() { return grip.frame?.p ?? new THREE.Vector3(); }, get dragging() { return !!start?.moved; },
    key(e) { const k = start ? grip.key(e) : null; if (k === 'typed' && start) tools.move!(grip.last ?? start.first, true); return k; },
    nudge(right, up, fine) {
      if (!chosen || start || !target?.editable() || !begin(null)) return false; const { view } = kit, rules = view.rules('bone'), axes = grip.axes(start!.now.q), k = fine ? 0.1 : 1, base = { part: { kind: 'free' } as GripPart, by: new THREE.Vector3(), dir: new THREE.Vector3(), deg: 0, size: { x: 1, y: 1, z: 1 } }; let x: Pulled | null = null;
      if (tool === 'pos') { const t = toward(view, start!.now.p, axes, ALL, right, up); if (t) x = { ...base, kind: 'move', by: t.dir.multiplyScalar(t.sign * (rules.snap ? rules.grid : 0.01) * k) }; } else if (tool === 'rot') { const eye = view.camera.position.clone().sub(start!.now.p).normalize(), dirs = ALL.map((a) => ({ a, dir: new THREE.Vector3(a === 'x' ? 1 : 0, a === 'y' ? 1 : 0, a === 'z' ? 1 : 0).applyQuaternion(axes) })), d = dirs.find((y) => y.a === turned) ?? dirs.reduce((b, y) => (Math.abs(y.dir.dot(eye)) > Math.abs(b.dir.dot(eye)) ? y : b)); x = { ...base, kind: 'turn', dir: d.dir, deg: -(right || up) * (Math.sign(d.dir.dot(eye)) || 1) * (rules.snap ? rules.turn : 1) * k }; } else { const f = 1 + (right || up) * 0.02 * k; x = { ...base, kind: 'size', size: { x: f, y: f, z: f } }; }
      if (x) { send('begin'); give(x); send('end'); } start = null; return !!x;
    },
  };
  const under2 = (p: ViewPointer): { id: string | null } | null => { const f = fig(), r = rigOf(); return f && r && f.mesh.visible ? touch.under(f, r, (kit.view.rayAt(p.raw?.x ?? p.x, p.raw?.y ?? p.y))) : null; };
  const tools: ViewTool = {
    down(p) {
      if (!target || !fig()) return false; const part = chosen ? grip.probe(p.x, p.y)?.part ?? null : null; if (part && target.editable() && begin(p)) { grip.grab(part, p); if (part.kind === 'turn') turned = part.axis; return true; } if (target.taken?.(p.x, p.y)) return false;
      const at = under2(p); if (!at?.id && !target.alone) { /* Ein Klick neben das Teil lässt es los; das Übrige macht, wer sonst zuständig ist */ if (chosen) choose(null); return false; } press = { x: p.x, y: p.y, id: at?.id ?? null, moved: false, hub: target.hub?.() ?? null }; return true;
    },
    move(p, dragging) {
      if (!target) return; if (start && dragging) { const r = grip.pull(p); if (!r) return; if (!start.moved) { start.moved = true; send('begin'); } give(r); grip.say(p, r); return; }
      if (press && dragging) { const at = p.raw ?? p; if (!press.moved && press.hub) kit.view.remember(); press.moved = true; if (press.hub) kit.view.orbit(press.hub, -(at.x - press.x) * 0.007, (at.y - press.y) * 0.007); press.x = at.x; press.y = at.y; return; } if (dragging) return;
      grip.hot = chosen ? grip.probe(p.x, p.y)?.part ?? null : null; const t = performance.now(), free = !grip.hot && !target.taken?.(p.x, p.y); if (!free) hover = null; else if (t - hoverAt > 45) { hoverAt = t; hover = under2(p)?.id ?? null; } if (grip.hot || hover) kit.window.document.body.style.cursor = grip.hot ? 'grab' : 'pointer'; else if (free && target.alone) kit.window.document.body.style.cursor = '';
    },
    up() { grip.release(); const s = start, c = press; start = press = null; if (s?.moved) send('end'); if (c && !c.moved) { if (c.id) choose(c.id); else { choose(null); target?.missed?.(); } } }, cancel() { grip.cancel(); const s = start; start = press = null; if (s?.moved) send('cancel'); },
  };
  function choose(id: string | null) { if (id === chosen) { if (id) target?.picked?.(); return; } chosen = id; hover = null; wake(id); if (id) target?.picked?.(); part.refresh(); tell('pick'); }
  /** nach jedem Bild */
  kit.on('frame', () => {
    if (!target) return; const f = fig(), r = rigOf(); if ((r?.found ?? null) !== known) { known = r?.found ?? null; if (chosen && r && r.index(chosen) < 0 && !r.at(chosen)) chosen = null; wake(chosen); tell('shape'); } if (!f || !r || !f.root.parent) { grip.hide(); touch.show(null, null, []); if (kit.view.grip === seatOfGrip) kit.view.grip = null; return; }
    touch.show(f, r, [...(chosen ? [{ id: chosen, k: start ? 0.08 : 0.2 }] : []), ...(hover && hover !== chosen ? [{ id: hover, k: 0.16 }] : [])]); const now = chosen ? r.worldOf(chosen) : null; if (!now || !target.editable()) { grip.hide(); if (kit.view.grip === seatOfGrip) kit.view.grip = null; } else { grip.show(spot(chosen!, now), now.q, SHAPES[tool]); kit.view.grip = seatOfGrip; }
    const s = r.loose().length + '|' + Object.keys(r.missed).length; if (s !== shape) { shape = s; tell('shape'); }
  });

  // ---- Messen
  /** Punkte des Teils um seinen Anfasser, in seinen eigenen Achsen */
  const cloud = (r: PartRig, n: number): THREE.Vector3[] => { const p = r.found.parts[n]!, g = r.found.geometry, P = g.getAttribute('position').array, ix = g.index!.array, at = p.way === 'bone' ? fig()!.S.rest[fig()!.S.rig.id(p.bone)]!.toArray() : p.at, seen = new Set<number>(), out: THREE.Vector3[] = []; r.found.of.forEach((w, t) => { if (w !== n) return; for (let k = 0; k < 3; k++) { const i = ix[t * 3 + k]!; if (seen.has(i)) continue; seen.add(i); out.push(new THREE.Vector3(P[i * 3]! - at[0]!, P[i * 3 + 1]! - at[1]!, P[i * 3 + 2]! - at[2]!)); } }); return out; };
  const handFrame = (h: Hand, name = `wpn${h}`): Frame | null => { const f = fig(); if (!f) return null; const i = f.S.rig.index.get(name); if (i === undefined) return null; f.root.updateWorldMatrix(true, false); const m = new THREE.Matrix4().compose(f.S.p[i]!, f.S.q[i]!, new THREE.Vector3().setScalar(f.S.s[i]!)).premultiply(f.root.matrixWorld), out = frame(), s = new THREE.Vector3(); m.decompose(out.p, out.q, s); out.s = s.x; return out; };
  const part: PartsPart = {
    attach(t) { if (t?.key === target?.key && t && target) { target = t; return; } const old = rigOf(); if (old) old.wanted.clear(); if (target) { try { target.fig(); } catch { /* fort */ } } target = t; chosen = hover = null; start = press = null; known = null; touch.clear(); grip.hide(); if (kit.view.grip === seatOfGrip) kit.view.grip = null; /* Zuoberst: Der Anfasser eines gewählten Teils geht vor */ const i = kit.view.tools.indexOf(tools); if (i >= 0) kit.view.tools.splice(i, 1); if (t) kit.view.tools.unshift(tools); tell('shape'); tell('pick'); },
    get target() { return target; }, get found() { return rigOf()?.found.parts ?? []; }, get model() { return fig()?.model.key.split('|')[0] ?? ''; }, get modelKey() { return fig()?.model.key ?? ''; }, get chosen() { return chosen; }, choose, get hover() { return hover; }, get tool() { return tool; }, set tool(x) { tool = x; }, on(fn) { ears.add(fn); return () => { ears.delete(fn); }; }, edits, rel, get dragging() { return !!start?.moved; },
    snug(id, how, hand = 'R') {
      const r = rigOf(), n = r?.index(id) ?? -1; if (!r || n < 0) return null; const p = r.found.parts[n]!, now = r.worldOf(id)!; if (how === 'fist') { if (p.kind === 'weapon') return { p: [0, 0, 0], r: [0, 0, 0], s: 1 }; const w = handFrame(hand); if (!w) return null; /* Anderes fasst sie dort, wo es ihr am nächsten ist, und lässt ihm seine Richtung */ const c = p.hi.map((x, i) => (x + p.lo[i]!) / 2 - p.at[i]!), half = p.hi.map((x, i) => (x - p.lo[i]!) / 2), l = against(now, w).p.toArray().map((x, i) => Math.min(c[i]! + half[i]!, Math.max(c[i]! - half[i]!, x))), to = { ...now, p: w.p.clone().sub(v.set(l[0]!, l[1]!, l[2]!).multiplyScalar(now.s).applyQuaternion(now.q)) }; return toRel(against(w, to)); }
      const at = seat(id, { k: 'ground' }), f = fig()!; if (!at) return null; const pts = cloud(r, n), floor = target?.fixed ? f.root.getWorldPosition(new THREE.Vector3()).y : at.p.y, turn = now.q.clone(); if (how === 'stick') { const tip = pts.reduce((b, x) => (x.lengthSq() > b.lengthSq() ? x : b), new THREE.Vector3()), long = tip.length() * now.s, dir = tip.clone().normalize().applyQuaternion(turn), out = now.p.clone().sub(f.root.getWorldPosition(new THREE.Vector3())).setY(0); if (out.lengthSq() < 1e-4) out.set(0, 0, 1).applyQuaternion(f.root.getWorldQuaternion(q)); const far = out.length(); out.normalize(); /* leicht nach außen geneigt, die Spitze im Boden */ const down = UP.clone().negate().addScaledVector(out, -LEAN).normalize(); turn.premultiply(q.setFromUnitVectors(dir, down)); const end = f.root.getWorldPosition(new THREE.Vector3()).addScaledVector(out, Math.max(OUT * f.root.scale.x, Math.min(far, 0.45 * f.root.scale.x))); end.y = floor - Math.min(DEEP, long * 0.15); return toRel(against(at, { p: end.addScaledVector(down, -long), q: turn, s: now.s })); }
      const size = [0, 1, 2].map((k) => Math.max(...pts.map((x) => x.getComponent(k))) - Math.min(...pts.map((x) => x.getComponent(k)))), thin = size.indexOf(Math.min(...size)), axis = new THREE.Vector3().setComponent(thin, 1).applyQuaternion(turn); if (axis.y < 0) axis.negate(); turn.premultiply(q.setFromUnitVectors(axis, UP)); const low = Math.min(...pts.map((x) => v.copy(x).multiplyScalar(now.s).applyQuaternion(turn).y)); return toRel(against(at, { p: new THREE.Vector3(now.p.x, floor - low + 0.004, now.p.z), q: turn, s: now.s }));
    },
    grip(id, hand) { const r = rigOf(), n = r?.index(id) ?? -1; if (!r || n < 0) return null; const p = r.found.parts[n]!; if (p.kind === 'weapon') return null; const f = fig()!, now = r.at(id)?.now ?? r.natural(p), g = toRel(r.gripOf(p, hand, now, r.at(id)?.home ?? now)); void f; return { p: g.p, r: g.r }; },
    holding(id) { const r = rigOf(), now = r?.worldOf(id); if (!r || !now) return []; const l = part.hands().map((h) => { const w = handFrame(h)!, x = against(now, w).p, i = r.index(id), p = i < 0 ? null : r.found.parts[i]!; /* Am Schaft zählt der Abstand zur Achse, sonst der zum Stück */ const far = p?.kind === 'weapon' ? Math.hypot(x.x, x.y, Math.max(0, Math.abs(x.z) - 0.35)) : Math.hypot(...x.toArray().map((q2, k) => (p ? Math.max(0, p.lo[k]! - p.at[k]! - q2, q2 - p.hi[k]! + p.at[k]!) : q2))); return { h, far: far * now.s }; }).sort((a, b) => a.far - b.far); const near = l.filter((x) => x.far < 0.07).map((x) => x.h); return near.length ? near : l.slice(0, 1).map((x) => x.h); },
    hands() { const f = fig(); return f && f.S.rig.kind === 'biped' && f.S.rig.index.has('handR') ? ['R', 'L'] : []; }, picture(id) { const r = rigOf(); return r ? touch.picture(r, id) : null; }, missed() { const m = rigOf()?.missed ?? {}; return Math.max(0, m.R ?? 0, m.L ?? 0); },
    place(id) { const w = rigOf()?.worldOf(id); if (!w) return null; const s = kit.view.project(w.p.x, w.p.y, w.p.z); return s.visible ? { x: s.x, y: s.y } : null; }, refresh() { /* rechnet der Besitzer */ tell('shape'); }, bones() { const f = fig(); return f ? f.S.rig.names : []; },
    pivot(id) { const r = rigOf(), p = r?.found.parts[r.index(id)], f = fig(); return !p ? [0, 0, 0] : p.way === 'bone' ? (f!.S.rest[f!.S.rig.id(p.bone)]!.toArray() as [number, number, number]) : p.at; },
    async fitFor(id, from) {
      const g = await modelOf(from); g.computeBoundingBox(); const b = g.boundingBox!, size = b.getSize(new THREE.Vector3()), long = Math.max(size.x, size.y, size.z, 1e-3), f = fig(), p = id === null ? null : rigOf()?.found.parts[rigOf()!.index(id)], own = p ? Math.max(...p.hi.map((x, i) => x - p.lo[i]!)) : (f?.model.height ?? 1.8) * 0.45, cut = (x: number) => Math.round(x * 1e4) / 1e4; /* Was zu groß ist, schrumpft auf das Maß des Teils; Kleineres bleibt, wie es ist */ const s = Math.max(0.02, cut(Math.min(1, own / long)));
      if (!p || p.kind === 'weapon') { /* Ausrüstung und Dinge stehen aufrecht, eine Waffe zeigt nach vorn; Teile anderer Figuren liegen schon richtig */ const held = from.startsWith('figure:'), gear = from.startsWith('item:'); return { p: held || gear ? [0, 0, 0] : [cut((-(b.min.x + b.max.x) / 2) * s), cut(((b.min.z + b.max.z) / 2) * s), cut(-b.min.y * s)], r: held ? [0, 0, 0] : [90, 0, 0], s: gear || held ? 1 : s }; }
      const c = b.getCenter(new THREE.Vector3()).multiplyScalar(s); return { p: p.at.map((x, i) => cut((p.lo[i]! + p.hi[i]!) / 2 - x - c.getComponent(i))) as Rel['p'], r: [0, 0, 0], s };
    },
    async shelfOf(id) { const m = await modelOfFigure(id), l = partsOf(m).parts.filter((p) => p.kind !== 'piece' || p.area >= 0.03), names = nameParts(m.key, l); return l.map((p) => ({ id: p.id, name: names.get(p.id)! })); },
  };
  return part;
};

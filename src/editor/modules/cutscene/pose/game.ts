/** Spielteil von „Figur animieren“: Körperteile im Filmbild anfassen, Figur freistellen, um sie herum schauen, eingebaute Filme ablesen, Bewegungen und Gegenstände vermessen. */
import * as THREE from 'three';
import type { FilmCast, FilmId } from '../../../../contracts/film';
import { SCRIPTS } from '../../../../film/script';
import { faceOf, newBefore } from '../../../../pack/motion/limbs';
import type { Reels } from '../../../../pack/motion/reels';
import { type Local, limbOf as chainOf, reach, turnOf } from '../../../../pack/motion/skeleton';
import { Subject } from '../../../../pack/motion/subject';
import type { Troupe } from '../../../../pack/motion/troupe';
import type { Track } from '../../../../pack/shape/clips';
import { type Reel, type RoleDoc, starts } from '../../../../pack/shape/cutscenes';
import { type Key, valuesAt } from '../../../../pack/shape/keys';
import { type Hand, type PoseMode, wayOf } from '../../../../pack/shape/poses';
import type { Steps } from '../../../../render/figures/core/tables';
import { RiggedFigure } from '../../../../render/figures/figure';
import type { Deps, FilmStage } from '../../../../render/film/stage';
import type { Kit } from '../../../game/kit';
import type { ViewTool } from '../../../game/view';
import { angles } from '../../animation/game';
import { Handles, type Tool } from '../../animation/game/handles';
import { boneName } from '../../animation/game/names';
import * as P from './model';
import { bodyBones, cutSig, poses as fewPoses, scanFilm } from './scan';

export type PoseNews = 'edit' | 'pick' | 'scan' | 'view' | 'closed';
export type Solo = 'off' | 'pale' | 'alone';
export interface Poser {
  /** Darsteller, der gerade bewegt wird: Kennung der Rolle oder Verweis in den Schauplatz */ readonly who: string | null; enter(who: string): void; exit(): void; on(fn: (n: PoseNews) => void): () => void;
  /** welche Lage die Anfasser ändern */ kind: P.Kind; tool: Tool; readonly bone: string | null; pick(bone: string | null): void; readonly edits: { list: P.Edit[]; phase: 'begin' | 'live' | 'end' | 'cancel' }; /** Ist die Figur im jetzigen Bild? */ readonly here: boolean; /** wird gerade gezogen? */ readonly dragging: boolean; /** Bild steht, nichts rechnet nach */ readonly settled: boolean; /** Figur hinter einem Darsteller */ rig(who: string): RiggedFigure | null; /** Beginn einer Einstellung */ begins(cut: string): number;
  /** Haltung des ganzen Körpers an dieser Stelle, als Schlüssel der gewählten Lage */ whole(kind?: P.Kind): P.Edit[]; /** rechnet einen Schlüssel zwischen Zusatz und eigener Haltung um */ turn(e: P.Edit, to: PoseMode): number[]; bones(): { name: string; label: string; limb: string }[]; face(who?: string): P.FaceCan | null; quad(who?: string): boolean;
  solo: Solo; /** Kamera frei um die Figur */ around(): void; film(): void; readonly free: boolean;
  readonly scan: P.FilmScan; /** noch nicht abgelesene Einstellungen */ readonly left: number; /** liest eine Einstellung sofort */ need(cut: string): P.CutScan | null;
  /** Bewegung des Spiels als Haltungen dieser Figur */ bake(who: string, move: string, take: number): { dur: number; tracks: Track[] }; /** alles, was die Figur in dieser Zeit tut, als Haltungen */ record(who: string, from: number, to: number): Track[];
  /** Ort und Drehung eines Gegenstands jetzt */ placeOf(who: string): { p: number[]; rot: number[] } | null; /** Lage gegen eine Hand, so dass er bleibt, wo er ist */ gripFor(item: string, by: string, hand: Hand): { off: [number, number, number]; rot: [number, number, number] } | null; /** Abstand des Gegenstands zur Hand (m) */ far(item: string, by: string, hand: Hand): number; hands(who: string): Hand[]; /** Ort und Drehung der ganzen Figur auf ihrem Weg */ way(prop: 'pos' | 'rot'): number[];
}
/** Was der Film-Teil des Editors dafür bereitstellt */
export interface PoseHost { reel(): Reel | null; id(): string | null; t(): number; stage(): FilmStage | null; crew(): Troupe | null; cast(): FilmCast; deps(): Deps; reels: Reels; figure(who: string): RiggedFigure | null; object(who: string): THREE.Object3D | null; /** Zeit steht, Bild fertig */ still(): boolean; /** … und auch nichts steht an */ calm(): boolean; stop(): void; /** spielt bis `to` durch und ruft nach jedem Bild ab `from` */ run(from: number, to: number, each: (t: number) => void): void; sky(): THREE.Object3D | null }
interface Zone { bone: string; from: number; to: number; tip?: THREE.Vector3; r: number; /** Griff: Kugel (dreht das Teil), Ziel (Arm oder Bein folgt), Schwung (um das Gelenk) oder das ganze Becken */ how: 'ball' | 'reach' | 'swing' | 'hips'; joint: string }
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), round = (x: number) => Math.round(x * 1000) / 1000, UP = new THREE.Vector3(0, 1, 0);

export function createPoser(kit: Kit, h: PoseHost): Poser & { readonly tools: ViewTool; /** nach jedem Bild des Films */ frame(): void; /** nach dem Zeichnen: alles Ausgeblendete ist wieder da */ shown(): void; /** Leerlauf: ein Stück ablesen */ idle(ms: number): void; reset(): void } {
  const ears = new Set<(n: PoseNews) => void>(), tell = (n: PoseNews) => { for (const f of [...ears]) f(n); }, edits: Poser['edits'] = { list: [], phase: 'end' }, motion = h.reels.motion;
  let who: string | null = null, kind: P.Kind = 'layer', solo: Solo = 'off', scan: P.FilmScan = { cuts: {} }, scanOf = '', work: Steps | null = null, failed = false, hoverZone: Zone | null = null, cage: THREE.Mesh | null = null, floor: THREE.GridHelper | null = null; const hidden: (() => void)[] = [];
  const fig = (x = who): RiggedFigure | null => (x ? h.figure(x) : null), L = (f: RiggedFigure): Local => motion.localOf(f), role = (x = who): RoleDoc | null => { const r = h.reel(); return !r || !x ? null : x.includes('|') ? P.partRole(r, x, h.t()) ?? null : r.roles.find((y) => y.id === x) ?? null; };
  const block = (k = kind) => { const x = role(); return x ? P.blockOf(x, h.t(), k) ?? null : null; }, cutScan = (): { s: P.CutScan; at: number } | null => { const r = h.reel(), c = r && P.cutOf(r, h.t()), s = c && scan.cuts[c.cut.id]; return s && s.sig === cutSig(c.cut) ? { s, at: c.at } : null; };
  /** Verlauf des Schauplatzes für einen Knochen an dieser Stelle; null = er hat keinen */
  const course = (bone: string, prop: string): number[] | null => { const d = block('film'), t = h.t(), own = d?.base?.find((x) => x.bone === bone && x.prop === prop); if (d) return own ? valuesAt(own.keys, t - d.at).slice() : null; const c = cutScan(), f = who?.includes('|') ? c?.s.figs.find((x) => x.nr === Number(who!.slice(who!.lastIndexOf('|') + 2))) : null, k = f?.tracks.find((x) => x.bone === bone && x.prop === prop); return k && c ? valuesAt(k.keys, t - c.at).slice() : null; };
  /** Haltung vor und nach der bearbeiteten Lage. Ohne Rolle gibt es noch nichts darüber: Dann ist beides die jetzige. */
  const layers = (f: RiggedFigure) => { const p = h.crew()?.probe, l = L(f), x = role(); return x && p?.id === x.id && p.before.q.length === f.S.n ? { b: p.before, a: p.after } : { b: l, a: l }; };
  const modeOf = (bone: string, k = kind): PoseMode => { const d = block(k), m = d ? wayOf(d, bone).mode : k === 'full' ? 'full' : 'layer'; return m === 'off' ? 'layer' : m; };

  // ---- Vom gewünschten Stand zum Schlüssel
  let start: { q: THREE.Quaternion[]; p: THREE.Vector3[]; s: Float32Array; lq: THREE.Quaternion[]; lp: THREE.Vector3[]; bq: THREE.Quaternion[]; bp: THREE.Vector3[]; aq: THREE.Quaternion[]; ap: THREE.Vector3[]; was: Map<string, number[] | null> } | null = null;
  const trackNow = (bone: string, prop: string, k = kind) => { const d = block(k), x = d?.tracks.find((y) => y.bone === bone && y.prop === prop); return d && x?.keys.length ? valuesAt(x.keys, h.t() - d.at).slice() : null; };
  function begin(f: RiggedFigure) { const l = L(f), S = f.S; l.read(); const { b, a } = layers(f), cp = (x: readonly THREE.Quaternion[]) => x.map((y) => y.clone()), vp = (x: readonly THREE.Vector3[]) => x.map((y) => y.clone()); return (start = { q: cp(S.q), p: vp(S.p), s: S.s.slice(), lq: cp(l.q), lp: vp(l.p), bq: cp(b.q), bp: vp(b.p), aq: cp(a.q), ap: vp(a.p), was: new Map() }); }
  /** Schlüssel für eine gewünschte örtliche Drehung; was in höheren Lagen darüberliegt, wird herausgerechnet */
  function turned(f: RiggedFigure, i: number, want: THREE.Quaternion, k = kind): P.Edit {
    const s = start!, bone = f.S.rig.names[i]!, goal = want.clone().multiply(qa.copy(s.lq[i]!).invert()).multiply(s.aq[i]!), from = k === 'film' ? course(bone, 'rot') : null, key = `${k}/${bone}`; if (!s.was.has(key)) s.was.set(key, trackNow(bone, 'rot', k) ?? from); const near = s.was.get(key) ?? undefined;
    if (from) return { bone, prop: 'rot', v: angles(turnOf(from[0]!, from[1]!, from[2]!, new THREE.Quaternion()).multiply(qa.copy(s.bq[i]!).invert()).multiply(goal), near).map(round) }; return { bone, prop: 'rot', v: angles(modeOf(bone, k) === 'full' ? goal : qa.copy(s.bq[i]!).invert().multiply(goal), near).map(round) };
  }
  function moved(f: RiggedFigure, i: number, want: THREE.Vector3, k = kind): P.Edit { const s = start!, bone = f.S.rig.names[i]!, goal = want.clone().sub(s.lp[i]!).add(s.ap[i]!), from = k === 'film' ? course(bone, 'pos') : null, o = from ? goal.sub(s.bp[i]!).add(v.set(from[0]!, from[1]!, from[2]!)) : modeOf(bone, k) === 'full' ? goal.sub(L(f).rel[i]!) : goal.sub(s.bp[i]!); return { bone, prop: 'pos', v: o.toArray().map(round) }; }
  const send = (l: P.Edit[], phase: Poser['edits']['phase']) => { edits.list = l; edits.phase = phase; tell('edit'); };
  /** Stellt den Stand vom Beginn des Ziehens her, damit sich nichts aufsummiert */ const restore = (f: RiggedFigure) => { const S = f.S, s = start!, l = L(f); S.q.forEach((x, i) => x.copy(s.q[i]!)); S.p.forEach((x, i) => x.copy(s.p[i]!)); S.s.set(s.s); l.read(); return l; };
  function toward(f: RiggedFigure, bone: string, to: THREE.Vector3) {
    const l = restore(f), S = f.S, i = S.rig.index.get(bone)!, s = start!, up = S.rig.parent[i]!; if (up < 0) return send([moved(f, i, s.lp[i]!.clone().add(to).sub(s.p[i]!))], 'live'); if (Handles.ends.test(bone) && chainOf(S, bone)) { const c = chainOf(S, bone)!; if (reach(l, bone, to, s.q[i]!)) return send([c.up, c.low, c.end].map((k) => turned(f, k, l.q[k]!)), 'live'); }
    const a = s.p[i]!.clone().sub(s.p[up]!), b = to.clone().sub(s.p[up]!); if (a.lengthSq() < 1e-8 || b.lengthSq() < 1e-8) return; swing(f, up, a, b);
  }
  /** Dreht einen Knochen so, dass die Richtung `a` nach `b` zeigt (Raum der Figur) */
  function swing(f: RiggedFigure, i: number, a: THREE.Vector3, b: THREE.Vector3) { const s = start!, up = f.S.rig.parent[i]!, g = new THREE.Quaternion().setFromUnitVectors(a.normalize(), b.normalize()).multiply(s.q[i]!); send([turned(f, i, up < 0 ? g : qa.copy(s.q[up]!).invert().multiply(g).clone())], 'live'); }
  /** Ort oder Drehung der ganzen Figur, wie ihr Weg sie hier angibt */
  const wayNow = (prop: 'pos' | 'rot'): number[] => { const x = role(), t = h.t(), keys = x?.kind === 'part' ? x.way?.keys.find((k) => k.prop === prop)?.keys : x?.tracks.find((k) => k.prop === prop)?.keys; if (keys?.length) return valuesAt(keys, t).slice(); const c = cutScan(), f = who?.includes('|') ? c?.s.figs.find((y) => y.nr === Number(who!.slice(who!.lastIndexOf('|') + 2))) : null; return f && c ? valuesAt(f[prop], t - c.at).slice() : [0, 0, 0]; }; let ground0: [number[], number[]] = [[0, 0, 0], [0, 0, 0]];
  const handles = new Handles(kit, {
    rig: () => { const f = here() ? fig() : null; return f ? { root: f.root, L: L(f) } : null; }, edits: () => h.still(), pick: (b) => { handles.bone = b; tell('pick'); }, orbit: () => (kit.view.free ? centre() : null), frame: () => null,
    begin() { const f = fig(); if (!f) return; ground0 = [wayNow('pos'), wayNow('rot')]; begin(f); send([], 'begin'); },
    turn(bone, by) { const f = fig(); if (!start || !f) return; if (!bone) return send([{ bone: '', prop: 'rot', v: angles(turnOf(ground0[1][0]!, ground0[1][1]!, ground0[1][2]!, new THREE.Quaternion()).multiply(by), ground0[1]).map(round) }], 'live'); const i = f.S.rig.index.get(bone)!; send([turned(f, i, start.lq[i]!.clone().multiply(by))], 'live'); },
    move(bone, by) { const f = fig(); if (!start || !f) return; if (!bone) return send([{ bone: '', prop: 'pos', v: ground0[0].map((x, i) => round(x + by.getComponent(i))) }], 'live'); const i = f.S.rig.index.get(bone)!, d = v.copy(by).applyQuaternion(f.root.getWorldQuaternion(q).invert()).divideScalar(f.root.scale.x || 1).clone(); /* Der Pfeil führt Hände und Füße, sonst das Becken oder das Gelenk selbst */ toward(f, bone, start.p[i]!.clone().add(d)); },
    reach(bone, to) { const f = fig(); if (start && f) toward(f, bone, to); }, end(canceled) { start = null; send(edits.list, canceled ? 'cancel' : 'end'); },
  }, 'cutscene-pose');
  const here = () => { const o = who ? h.object(who) : null; if (!o) return false; for (let x: THREE.Object3D | null = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const centre = (): THREE.Vector3 | null => { const f = fig(); if (!f) return null; f.root.updateWorldMatrix(true, false); const i = f.S.rig.index.get('chest') ?? 0; return new THREE.Vector3().copy(f.S.p[i]!).applyMatrix4(f.root.matrixWorld); };

  // ---- Körperteile direkt anfassen
  let zones: Zone[] = [], zonesOf: RiggedFigure | null = null;
  function zone(f: RiggedFigure): Zone[] {
    if (zonesOf === f) return zones; zonesOf = f; const r = f.S.rig, B = r.body, id = (n: string) => r.index.get(n) ?? -1, out: Zone[] = [], put = (bone: string, to: string, rad: number, how: Zone['how'], joint = bone) => { const a = id(bone), b = id(to); if (a >= 0 && b >= 0 && id(joint) >= 0) out.push({ bone, from: a, to: b, r: rad, how, joint }); }, size = B.head;
    if (id('head') >= 0) out.push({ bone: 'head', from: id('head'), to: -1, tip: new THREE.Vector3(0, size * (r.kind === 'quad' ? 0.35 : 0.72), r.kind === 'quad' ? size * 0.8 : 0), r: size * 0.52, how: 'ball', joint: 'head' });
    if (r.kind === 'quad') { put('chest', 'neck', size * 0.9, 'ball'); put('hips', 'chest', size * 0.95, 'hips'); put('neck', 'head', size * 0.45, 'ball'); for (const s of ['L', 'R']) for (const p of ['front', 'back']) { put(`${p}${s}U`, `${p}${s}M`, size * 0.35, 'swing', `${p}${s}M`); put(`${p}${s}M`, `${p}${s}F`, size * 0.25, 'reach', `${p}${s}F`); const e = id(`${p}${s}F`); if (e >= 0) out.push({ bone: `${p}${s}F`, from: e, to: -1, tip: new THREE.Vector3(0, -0.01, size * 0.25), r: size * 0.25, how: 'reach', joint: `${p}${s}F` }); } return (zones = out); }
    put('neck', 'head', size * 0.3, 'ball'); put('chest', 'neck', size * 0.62, 'ball'); put('spine', 'chest', size * 0.6, 'ball'); put('hips', 'spine', size * 0.62, 'hips');
    for (const s of ['L', 'R']) { put(`arm${s}`, `fore${s}`, size * 0.26, 'swing', `fore${s}`); put(`fore${s}`, `hand${s}`, size * 0.24, 'reach', `hand${s}`); put(`hand${s}`, `wpn${s}`, size * 0.32, 'reach', `hand${s}`); put(`leg${s}`, `shin${s}`, size * 0.36, 'swing', `shin${s}`); put(`shin${s}`, `foot${s}`, size * 0.3, 'reach', `foot${s}`); put(`foot${s}`, `toe${s}`, size * 0.32, 'reach', `foot${s}`); }
    const tip = f.model.tip, wpn = id('wpnR'); if (tip && wpn >= 0) out.push({ bone: 'wpnR', from: wpn, to: -1, tip: new THREE.Vector3(...tip), r: size * 0.2, how: 'swing', joint: 'wpnR' }); return (zones = out);
  }
  const ends = (f: RiggedFigure, z: Zone): [THREE.Vector3, THREE.Vector3] => { const S = f.S, a = S.p[z.from]!.clone(), b = z.to >= 0 ? S.p[z.to]!.clone() : z.tip!.clone().applyQuaternion(S.q[z.from]!).add(a); return [a.applyMatrix4(f.root.matrixWorld), b.applyMatrix4(f.root.matrixWorld)]; };
  function under(x: number, y: number): { z: Zone; at: THREE.Vector3; /** 0 = mittig, 1 = Rand */ rim: number } | null {
    const f = here() ? fig() : null; if (!f) return null; f.root.updateWorldMatrix(true, false); const eye = kit.view.camera.position; let best: { z: Zone; at: THREE.Vector3; rim: number } | null = null, low = Infinity;
    for (const z of zone(f)) { const [a, b] = ends(f, z), sa = kit.view.project(a.x, a.y, a.z), sb = kit.view.project(b.x, b.y, b.z); if (!sa.visible || !sb.visible) continue; const dx = sb.x - sa.x, dy = sb.y - sa.y, l = dx * dx + dy * dy, k = l > 1 ? Math.min(1, Math.max(0, ((x - sa.x) * dx + (y - sa.y) * dy) / l)) : 0, at = a.clone().lerp(b, k), px = (z.r * f.root.scale.x) / kit.view.scaleAt(at.x, at.y, at.z), d = Math.hypot(x - sa.x - dx * k, y - sa.y - dy * k); if (d > Math.max(px, 5)) continue; /* Was näher liegt, verdeckt das andere; mittig getroffen zählt mehr */ const score = eye.distanceTo(at) - z.r * f.root.scale.x * (1 - (d / Math.max(px, 5)) ** 2) + (z.how === 'ball' || z.how === 'hips' ? 0.04 : 0); if (score < low) { low = score; best = { z, at, rim: d / Math.max(px, 5) }; } } return best;
  }
  /** Ringe und Pfeile des Gewählten ragen über den Körper. Mitten auf einem anderen Körperteil ist dieses gemeint, nicht der Ring. */
  const griped = (x: number, y: number) => { if (!handles.over(x, y)) return false; const hit = under(x, y); return !hit || hit.rim > 0.7 || handles.bone === null || P.limbOf(hit.z.bone).id === P.limbOf(handles.bone).id; };
  let grab: { z: Zone; plane: THREE.Plane; from: THREE.Vector3; /** Mitte der Drehung und Radius (Welt) */ mid: THREE.Vector3; joint: THREE.Vector3; moved: boolean; x: number; y: number; r: number } | null = null, passed = false;
  const inside = (f: RiggedFigure, p: THREE.Vector3) => f.root.worldToLocal(p.clone());
  const tools: ViewTool = {
    down(p) {
      if (!h.still()) { h.stop(); } passed = false; if (griped(p.x, p.y)) { passed = true; return handles.down(p); } const f = fig(), hit = under(p.x, p.y); if (!f || !hit) { /* daneben: mit freier Kamera um die Figur drehen, sonst darf eine andere Figur gemeint sein */ passed = handles.down(p); if (!passed && handles.bone !== null) { handles.bone = null; tell('pick'); } return passed; }
      const view = kit.view.camera.getWorldDirection(new THREE.Vector3()), plane = new THREE.Plane().setFromNormalAndCoplanarPoint(view, hit.at), j = f.S.rig.index.get(hit.z.joint)!; handles.bone = hit.z.how === 'swing' && hit.z.bone !== 'wpnR' ? hit.z.bone : hit.z.joint; tell('pick'); grab = { z: hit.z, plane, from: p.ray.intersectPlane(plane, new THREE.Vector3()) ?? hit.at.clone(), mid: hit.at.clone(), joint: f.S.p[j]!.clone().applyMatrix4(f.root.matrixWorld), moved: false, x: p.x, y: p.y, r: hit.z.r * f.root.scale.x }; return true;
    },
    move(p, dragging) {
      if (passed || (!dragging && griped(p.x, p.y))) { hoverZone = null; handles.move(p, dragging && passed); return; } if (!dragging) { hoverZone = under(p.x, p.y)?.z ?? null; document.body.style.cursor = hoverZone ? 'grab' : ''; return; }
      const g = grab, f = fig(); if (!g || !f || !h.still()) return; if (!g.moved) { g.moved = true; begin(f); send([], 'begin'); } const to = p.ray.intersectPlane(g.plane, new THREE.Vector3()); if (!to || !start) return; const by = to.clone().sub(g.from);
      if (g.z.how === 'reach') return toward(f, g.z.joint, inside(f, g.joint.clone().add(by))); if (g.z.how === 'swing' && g.z.bone !== 'wpnR') return toward(f, g.z.joint, inside(f, g.joint.clone().add(by)));
      if (g.z.how === 'hips') return toward(f, 'hips', inside(f, g.joint.clone().add(by))); if (g.z.how === 'swing') { restore(f); const i = g.z.from, base = start.p[i]!; return swing(f, i, inside(f, g.from).sub(base), inside(f, to).sub(base)); }
      /* Kopf und Rumpf drehen sich unter der Maus wie eine Kugel: seitlich ziehen dreht, hoch und runter nickt */ restore(f); const i = g.z.from, up = f.S.rig.parent[i]!, right = new THREE.Vector3().crossVectors(kit.view.camera.getWorldDirection(new THREE.Vector3()), UP).normalize(), side = by.dot(right), rise = by.y, k = 1 / Math.max(0.08, g.r * 1.15), inv = f.root.getWorldQuaternion(new THREE.Quaternion()).invert(), turn = new THREE.Quaternion().setFromAxisAngle(UP.clone().applyQuaternion(inv), side * k).multiply(new THREE.Quaternion().setFromAxisAngle(right.clone().applyQuaternion(inv), -rise * k)), goal = turn.multiply(start.q[i]!); send([turned(f, i, up < 0 ? goal : qa.copy(start.q[up]!).invert().multiply(goal).clone())], 'live');
    },
    up() { if (passed) { passed = false; handles.up(); return; } const g = grab; grab = null; start = null; if (g?.moved) send(edits.list, 'end'); }, cancel() { if (passed) { passed = false; handles.cancel(); return; } const g = grab; grab = null; start = null; if (g?.moved) send([], 'cancel'); },
  };
  /** Hebt das Teil unter der Maus hervor */
  function glow() { const f = fig(), z = grab?.z ?? hoverZone, layer = kit.view.layer('cutscene-pose'); if (!cage) { cage = new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 4, 12), new THREE.MeshBasicMaterial({ color: 0xf2c766, depthTest: false, transparent: true, opacity: 0.2 })); cage.renderOrder = 0; cage.frustumCulled = false; layer.add(cage); } cage.visible = !!f && !!z && here(); if (!f || !z || !cage.visible) return; const [a, b] = ends(f, z), d = a.distanceTo(b), r = z.r * f.root.scale.x * 0.9; cage.position.copy(a).lerp(b, 0.5); cage.quaternion.setFromUnitVectors(UP, d > 1e-4 ? w.copy(b).sub(a).normalize() : UP); cage.scale.set(r, d / 1.0 > 0 ? Math.max(r, (d + 2 * r) / 3) : r, r); }

  // ---- Freistellen
  function hide() {
    const st = h.stage(), f = fig(); if (!st || !f || solo === 'off' || !here()) return; const keep = new Set<THREE.Object3D>(), mine = new Set<THREE.Object3D>([f.root]), r = h.reel(), x = role(), t = h.t(); /* Was die Figur trägt, bleibt mit ihr zu sehen */ for (const y of r?.roles ?? []) if (x && y.holds?.some((q2) => q2.by === x.id && t >= q2.at && t < q2.to)) { const o = h.object(y.kind === 'part' ? y.ref : y.id); if (o) mine.add(o); } for (const m of mine) for (let o: THREE.Object3D | null = m; o; o = o.parent) keep.add(o); const sky = h.sky();
    const off = (o: THREE.Object3D) => { if (!o.visible) return; o.visible = false; hidden.push(() => { o.visible = true; }); }, walk = (o: THREE.Object3D) => { for (const c of o.children) { if (mine.has(c) || (c as THREE.Light).isLight || c === floor || c === sky) continue; if (keep.has(c)) walk(c); else off(c); } };
    if (solo === 'alone') { walk(st.scene); const u = st.sky, was = [u.uZen, u.uMid, u.uHor, u.uLineC].map((k) => k.value.clone()), a = u.uA.value.clone(), b = u.uB.value.clone(); for (const k of [u.uZen, u.uMid, u.uHor]) k.value.set('#2c2b33'); u.uLineC.value.set('#2c2b33'); u.uA.value.set(0, 0, 0, 0); u.uB.value.set(0, 0, 0, 0); hidden.push(() => { [u.uZen, u.uMid, u.uHor, u.uLineC].forEach((k, i) => k.value.copy(was[i]!)); u.uA.value.copy(a); u.uB.value.copy(b); }); }
    else { const m = st.mat, was = { t: m.transparent, o: m.opacity, d: m.depthWrite }; m.transparent = true; m.opacity = 0.22; m.depthWrite = false; m.needsUpdate = m.transparent !== was.t; hidden.push(() => { m.transparent = was.t; m.opacity = was.o; m.depthWrite = was.d; m.needsUpdate = true; }); st.scene.traverse((o) => { const y = o as THREE.SkinnedMesh; if (y.isSkinnedMesh && !under2(y, f.root)) off(y); }); }
    if (!floor) { floor = new THREE.GridHelper(6, 12, 0xffdf8f, 0xc9c4dc); (floor.material as THREE.Material).transparent = true; (floor.material as THREE.Material).opacity = 0.9; } f.root.getWorldPosition(v); floor.position.set(v.x, v.y + 0.004, v.z); if (solo === 'alone') { st.scene.add(floor); hidden.push(() => { floor?.removeFromParent(); }); }
  }
  const under2 = (o: THREE.Object3D, top: THREE.Object3D) => { for (let x: THREE.Object3D | null = o; x; x = x.parent) if (x === top) return true; return false; }, shown = () => { for (const f of hidden.splice(0)) f(); };

  // ---- Ablesen
  const wants = () => { const r = h.reel(); return r ? r.cuts.filter((c) => c.film !== 'stage' && scan.cuts[c.id]?.sig !== cutSig(c)) : []; };
  function idle(ms: number) {
    const id = h.id(), r = h.reel(); if (!id || !r || failed) return; if (scanOf !== id) { scanOf = id; work = null; scan = { cuts: {} }; } if (!work) { if (!wants().length || !SCRIPTS[id as FilmId]) return; work = scanFilm(h.reels, id, SCRIPTS[id as FilmId]!, r, h.cast(), h.deps(), scan, () => tell('scan')); }
    const end = performance.now() + ms; try { do { const x = work.next(); if (x.done) { work = null; tell('scan'); return; } if (x.value === 'wait') return; } while (performance.now() < end); } catch (x) { console.warn('Film ablesen', x); work = null; failed = true; tell('scan'); }
  }
  function need(cut: string): P.CutScan | null { const r = h.reel(), c = r?.cuts.find((x) => x.id === cut), good = () => { const s = scan.cuts[cut]; return s && c && s.sig === cutSig(c) ? s : null; }; if (!c || c.film === 'stage') return null; const until = performance.now() + 20_000; while (!good() && !failed && performance.now() < until) { const had = work; idle(200); if (!had && !work) break; } return good(); }

  // ---- Vermessen
  const full = (f: RiggedFigure, l: Local, rows: Map<string, Key[]>, t: number) => { l.read(); const n = bodyBones(f); for (let i = 0; i < n; i++) { const name = f.S.rig.names[i]!, k = rows.get(name) ?? rows.set(name, []).get(name)!; k.push({ t: round(t), v: angles(l.q[i]!, k[k.length - 1]?.v).map(round) }); } const p = rows.get('') ?? rows.set('', []).get('')!; p.push({ t: round(t), v: l.p[0]!.clone().sub(l.rel[0]!).toArray().map(round) }); };
  const few = (rows: Map<string, Key[]>, dur: number): Track[] => { const l: Track[] = [...rows].map(([bone, keys]) => (bone ? { bone, prop: 'rot' as const, keys } : { bone: 'hips', prop: 'pos' as const, keys })), g = fewPoses(l, dur); for (;;) { const r = g.next(); if (r.done) return r.value; } };
  const handBone = (f: RiggedFigure, hand: Hand) => f.S.rig.index.get(hand === 'head' || f.S.rig.kind === 'quad' ? 'head' : `wpn${hand}`) ?? f.S.rig.index.get(`hand${hand}`);
  const handAt = (by: string, hand: Hand): THREE.Matrix4 | null => { const f = fig(by), i = f ? handBone(f, hand) : undefined; if (!f || i === undefined) return null; f.root.updateWorldMatrix(true, false); return new THREE.Matrix4().compose(f.boneWorld(i, new THREE.Vector3()), f.root.getWorldQuaternion(new THREE.Quaternion()).multiply(f.S.q[i]!), new THREE.Vector3().setScalar(f.S.s[i]! * f.root.scale.x)); };

  const self: ReturnType<typeof createPoser> = {
    get who() { return who; }, enter(x) { who = x; handles.bone = null; hoverZone = null; zonesOf = null; self.frame(); tell('pick'); }, exit() { if (!who) return; who = null; solo = 'off'; hoverZone = null; grab = null; start = null; shown(); handles.dispose(); if (cage) { cage.removeFromParent(); cage.geometry.dispose(); (cage.material as THREE.Material).dispose(); cage = null; } floor?.dispose(); floor = null; const c = h.crew(); if (c) c.probe = null; document.body.style.cursor = ''; tell('closed'); }, on(fn) { ears.add(fn); return () => { ears.delete(fn); }; },
    get kind() { return kind; }, set kind(k) { kind = k; self.frame(); }, get tool() { return handles.tool; }, set tool(x) { handles.tool = x; }, get bone() { return handles.bone; }, pick(b) { handles.bone = b; tell('pick'); }, edits, get here() { return here(); }, get dragging() { return start !== null; }, get settled() { return start === null && h.calm(); }, rig: (x) => fig(x), begins(cut) { const r = h.reel(), i = r?.cuts.findIndex((c) => c.id === cut) ?? -1; return i < 0 ? 0 : starts(r!.cuts)[i]!; },
    whole(k = kind) { const f = fig(); if (!f) return []; const own = start; begin(f); const out: P.Edit[] = []; for (let i = 0; i < bodyBones(f); i++) out.push(turned(f, i, start!.lq[i]!, k)); out.push(moved(f, 0, start!.lp[0]!, k)); start = own; return out; },
    turn(e, to) { const f = fig(); if (!f) return e.v; const i = f.S.rig.index.get(e.bone); if (i === undefined) return e.v; const { b } = layers(f), l = L(f); if (e.prop === 'rot') { const x = turnOf(e.v[0]!, e.v[1]!, e.v[2]!, new THREE.Quaternion()); return angles(to === 'full' ? b.q[i]!.clone().multiply(x) : qa.copy(b.q[i]!).invert().multiply(x), to === 'full' ? angles(b.q[i]!) : [0, 0, 0]).map(round); } if (e.prop === 'pos') { const d = b.p[i]!.clone().sub(l.rel[i]!).toArray(); return e.v.map((x, c) => round(to === 'full' ? x + d[c]! : x - d[c]!)); } return e.v; },
    bones() { const f = fig(); if (!f) return []; const r = f.S.rig, n = bodyBones(f); return r.names.flatMap((name, i) => (i < n ? [{ name, label: boneName(name), limb: P.limbOf(name).id }] : [])); }, face(x) { const f = fig(x ?? who); return f ? faceOf(f) : null; }, quad(x) { return fig(x ?? who)?.S.rig.kind === 'quad'; },
    get solo() { return solo; }, set solo(x) { solo = x; tell('view'); }, around() { const c = centre(); if (!c) return; const f = fig()!, tall = f.model.height * f.root.scale.y; if (!kit.view.free) kit.view.takeOver(); kit.view.pose.fov = Math.min(45, Math.max(26, kit.view.pose.fov)); kit.view.pose.pitch = Math.min(0.5, Math.max(-0.1, kit.view.pose.pitch)); kit.view.focus(c.x, c.y - tall * 0.12, c.z, tall * 0.5); tell('view'); }, film() { kit.view.free = false; tell('view'); }, get free() { return kit.view.free; },
    get scan() { return scan; }, get left() { return failed ? 0 : wants().length; }, need,
    bake(x, move, take) { const src = fig(x), st = h.stage(); if (!src || !st) throw new Error('Diese Figur ist gerade nicht im Bild.'); const f = new RiggedFigure(src.model, st.d.q, src.model.tint ?? ''), act = new Subject(f, {}, motion), rows = new Map<string, Key[]>(); motion.hook(true, 'film-abtasten'); try { const { dur } = act.show(move, take), n = Math.max(2, Math.round(dur * 15)); for (let i = 0; i <= n; i++) { const t = (i / n) * dur; act.seek(t, i === 0); full(f, L(f), rows, t); } return { dur: round(dur), tracks: few(rows, dur) }; } finally { motion.hook(false, 'film-abtasten'); act.dispose(); f.dispose(); } },
    record(x, from, to) { const rows = new Map<string, Key[]>(); let n = 0; h.run(from, to, (t) => { const f = fig(x); if (f && n++ % 2 === 0) full(f, L(f), rows, t - from); }); if (!rows.size) throw new Error('In dieser Zeit ist die Figur nicht zu sehen.'); return few(rows, to - from); },
    placeOf(x) { const o = h.object(x); if (!o) return null; const at = o.position.clone(); return { p: at.toArray().map(round), rot: angles(o.quaternion).map(round) }; },
    gripFor(item, by, hand) { const o = h.object(item), m = handAt(by, hand); if (!o || !m) return null; o.updateWorldMatrix(true, false); const p = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(), hp = new THREE.Vector3(), hq = new THREE.Quaternion(), hs = new THREE.Vector3(); o.matrixWorld.decompose(p, r, s); m.decompose(hp, hq, hs); hq.invert(); const off = p.sub(hp).applyQuaternion(hq).divideScalar(hs.x || 1); return { off: off.toArray().map(round) as [number, number, number], rot: angles(hq.multiply(r)).map(round) as [number, number, number] }; },
    far(item, by, hand) { const o = h.object(item), m = handAt(by, hand); return o && m ? o.getWorldPosition(v).distanceTo(w.setFromMatrixPosition(m)) : Infinity; }, hands(x) { const f = fig(x); if (!f) return []; return f.S.rig.kind === 'quad' ? ['head'] : (['R', 'L'] as const).filter((s) => handBone(f, s) !== undefined); },
    way: wayNow, tools, shown, idle, reset() { failed = false; work = null; },
    frame() {
      shown(); const c = h.crew(), f = fig(), x = role(); if (!who || !c) return; if (f) { const id = x?.id ?? '', rank = P.RANK[kind]; if (!c.probe || c.probe.id !== id || c.probe.rank !== rank || c.probe.before.q.length !== f.S.n) c.probe = { id, rank, before: newBefore(f.S.n), after: newBefore(f.S.n) }; } handles.visible = !!f && h.still(); handles.update(); glow(); hide();
    },
  }; return self;
}

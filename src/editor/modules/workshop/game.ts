import type * as T from 'three';
import type { RegionId } from '../../../contracts/ids';
import type { GearSlot } from '../../../contracts/sim';
import { LIGHT } from '../../../sim/world/gen/canvas';
import { ITEM_BASES } from '../../../data/items';
import { COLLIDERS } from '../../../data/colliders';
import { type ObjectDoc, type PartDoc, type Source, type V3, FORMS, PARAMS, isOwnKind, layAt, locked, pack, unpack } from '../../../pack/shape/objects';
import { type Live, compile, footing, lampsOf, lineage, noisesOf, rawPart, shapePart, toGeometry, visible } from '../../../pack/view/objects/build';
import { liveGeometry, pictureMaterial, pictureOf } from '../../../pack/view/objects/live';
import { type WorldUniforms, worldMaterial } from '../../../render/core/world';
import type { Field } from '../../../render/environment/field';
import type { Theme } from '../../../render/environment/theme';
import { sidesOf } from '../../../pack/view/objects/items';
import { type Box, type Mesh, type Piece, areas, boxOf, faces, joinMesh, layMatrix, middle, pieces, points, through } from '../../../pack/view/objects/mesh';
import { sources, themeFor } from '../../../pack/view/objects/sources';
import { objectsView } from '../../../pack/view/objects';
import { createFigure, createNpcFigure } from '../../../render/figures';
import type { RiggedFigure } from '../../../render/figures/figure';
import { filesOfFigure } from '../../../render/figures/imported';
import { fetchFigures, figureReady, packFailed } from '../../../render/figures/packs';
import { importedFile, importedSettled } from '../../../render/imported';
import { ExtraDefs, findDef } from '../../../render/props';
import { theWorld } from '../../../render/world';
import { qualityFor } from '../../../render/quality';
import type { Kit } from '../../game/kit';
import { Bench, heroActor } from './game/bench';
import { lettersOf } from './game/letters';
import { numbered, pieceName, stuffName } from './names';

export type { Bench, BenchHost, Brush, Tool } from './game/bench';
export type WorkshopPart = ReturnType<typeof create>;
export interface Facts { tris: number; points: number; size: V3; /** Dreiecke des ganzen Gegenstands */ all: number }
/** Mehr Stücke stehen erst einmal nach Material zusammen; „Zerlegen“ holt sie einzeln */ const SINGLE = 26, /** so viele Teile entstehen höchstens auf einmal */ MANY = 60;
const id = () => `t${Math.random().toString(36).slice(2, 9).padEnd(7, '0')}`, r4 = (x: number) => Math.round(x * 1e4) / 1e4;
/** Drehpunkt eines Teils: unten in der Mitte, so wächst es vom Boden aus */ const foot = (b: Box): V3 => { const m = middle(b); return [r4(m[0]), r4(Number.isFinite(b.min[1]) ? b.min[1] : 0), r4(m[2])]; };
const look = (p: Piece) => ({ surf: p.surf, move: p.move, glow: p.glow, min: p.box.min, max: p.box.max });

/** Waffe, die eine Klasse von Haus aus führt */ const WEAPON: Record<string, string> = { guardian: 'sword_shield', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff', c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' };

function create(kit: Kit) {
  const bench = new Bench(kit); let making = 0;
  const load = async (from: string, region: string) => { if (locked(from)) throw new Error('Dieses Modell ist gesperrt. Es bleibt, wie es ist.'); await sources.load(from, themeFor(region)); const m = sources.get(from, themeFor(region)); if (!m) throw new Error('Dieses Modell ließ sich nicht lesen.'); if (!faces(m)) throw new Error('Dieses Modell hat keine Flächen.'); return m; };
  /** Teile aus Stücken: wenige einzeln, viele nach Material gebündelt */
  const partsOf = (from: string, list: Piece[], whole: Box, n: number, single = SINGLE): [string, PartDoc][] => {
    let sets: { name: string; tris: number[]; box: Box }[]; 
    if (list.length <= single) sets = list.map((p) => ({ name: pieceName(look(p), whole), tris: p.tris, box: p.box })).sort((a, b) => b.tris.length - a.tris.length);
    else { const by = new Map<string, Piece[]>(); for (const p of list) { const k = stuffName(p), l = by.get(k); if (l) l.push(p); else by.set(k, [p]); } sets = [...by].map(([k, l]) => ({ name: l.length > 1 ? k : pieceName(look(l[0]!), whole), tris: l.flatMap((p) => p.tris), box: l.reduce<Box>((b, p) => ({ min: b.min.map((x, i) => Math.min(x, p.box.min[i]!)) as V3, max: b.max.map((x, i) => Math.max(x, p.box.max[i]!)) as V3 }), { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }) })); }
    const names = numbered(sets.map((s) => s.name)), all = sets.length === 1 && sets[0]!.tris.length === n; return sets.map((s, i) => [id(), { kind: 'mesh', name: names[i]!, ...layAt(foot(s.box)), src: { from, n, ...(all ? {} : { tris: pack(s.tris) }) } satisfies Source }]);
  };
  const native = (from: string): PartDoc | null => { if (!from.startsWith('prop:')) return null; const l = LIGHT[from.slice(5, from.lastIndexOf('/')) as keyof typeof LIGHT]; if (!l) return null; const at: V3 = [0, l.y, 0]; return { kind: 'light', name: 'Eigenes Licht', ...layAt(at), p: { color: l.color, intensity: l.intensity, range: l.range, flicker: l.flicker } }; };
  /** Frisches Rezept: der Gegenstand, wie er im Spiel steht, in Teile gegliedert */
  const begin = async (from: string, name: string, region: string, of: string | null): Promise<ObjectDoc> => {
    const m = await load(from, region), n = faces(m), list = partsOf(from, pieces(m), boxOf(m), n), lamp = of ? native(from) : null; if (lamp) list.push([id(), lamp]); if (list.length - (lamp ? 1 : 0) === 1) list[0]![1].name = name; const kind = from.startsWith('prop:') ? from.slice(5, from.lastIndexOf('/')) : '', tall = kind ? !!findDef(kind)?.tall : boxOf(m).max[1] > 2.4; return { name, of, from, region, order: list.map(([k]) => k), parts: Object.fromEntries(list), ...(tall ? { tall } : {}) };
  };
  const meshOf = (d: ObjectDoc, p: string): { raw: Mesh; own: Mesh } | null => { const q = d.parts[p]; if (q?.kind !== 'mesh') return null; const t = themeFor(d.region), raw = rawPart(q, sources.get, t, t); return raw && { raw, own: shapePart(raw, q) }; };
  /** Kleinste Einheiten, in die ein Teil zerfällt; `why` sagt, warum es nicht geht */
  const split = (d: ObjectDoc, key: string, by: 'piece' | 'colour'): { parts: [string, PartDoc][] } | { why: string } => {
    const p = d.parts[key]; if (p?.kind !== 'mesh') return { why: 'Nur Teile mit einem Netz lassen sich zerlegen.' }; if (p.src!.from === 'text') return { why: 'Schrift bleibt beisammen. Setze für einzelne Buchstaben eigene Schriften.' }; if (p.ops?.length || p.bend) return { why: 'An diesem Teil wurde schon die Form geändert. Nimm die Formschritte zurück („Form zurücksetzen“), dann lässt es sich zerlegen.' };
    const t = themeFor(d.region), m = sources.get(p.src!.from, t); if (!m) return { why: 'Die Vorlage lädt noch.' }; const only = p.src!.tris === undefined ? undefined : unpack(p.src!.tris, faces(m)); let list = by === 'piece' ? pieces(m, only) : areas(m, only); if (list.length < 2) return { why: by === 'piece' ? 'Dieses Teil ist aus einem Stück. „Nach Farbflächen zerlegen“ trennt es an seinen Farben.' : 'Dieses Teil hat nur eine Farbe und lässt sich nicht weiter trennen.' };
    if (list.length > MANY) { list.sort((a, b) => b.area - a.area); const rest = list.slice(MANY - 1); list = [...list.slice(0, MANY - 1), { ...rest[0]!, tris: rest.flatMap((q) => q.tris), box: rest.reduce<Box>((b, q) => ({ min: b.min.map((x, i) => Math.min(x, q.box.min[i]!)) as V3, max: b.max.map((x, i) => Math.max(x, q.box.max[i]!)) as V3 }), rest[0]!.box) }]; }
    const whole = boxOf(m), names = numbered(list.map((q) => pieceName(look(q), whole)), Object.values(d.parts).map((q) => q.name));
    // Drehpunkt und Lage der Stücke so, dass sich nichts bewegt: Alle behalten die Lage des Teils, nur um einen eigenen Punkt gerechnet
    return { parts: list.map((q, i) => { const pin = foot(q.box), at = throughLay(p, pin); return [id(), { ...structuredClone(p), name: names[i]!, at, pin, src: { from: p.src!.from, n: faces(m), tris: pack(q.tris) } }]; }) };
  };
  const throughLay = (p: PartDoc, q: V3): V3 => through(layMatrix(p, p.flip), q).map(r4) as V3;
  /** Körper am Boden, Lichter und Klänge neu ausrechnen; der Körper nur, wenn ihn niemand von Hand gezeichnet hat */
  const finish = (d: ObjectDoc, shapeChanged: boolean): ObjectDoc => {
    const out = structuredClone(d), item = !!d.of?.startsWith('item:'); if (item) { delete out.body; delete out.lamps; delete out.noises; return out; } const hasLight = Object.values(d.parts).some((p) => p.kind === 'light'), lampChanged = hasLight || (d.of ? !!native(d.of) : false); if (lampChanged) out.lamps = lampsOf(out).slice(0, 8); else delete out.lamps; const noises = noisesOf(out).slice(0, 6); if (noises.length) out.noises = noises; else delete out.noises;
    if (out.body ? out.body.auto && shapeChanged : !d.of || shapeChanged) { const t = themeFor(d.region), c = compile(d, sources.get, t, t); if (!c.missing.length) out.body = { auto: true, forms: footing(whole(c)), cover: out.body?.cover ?? true }; } return out;
  };
  const whole = (c: ReturnType<typeof compile>) => (c.live.length ? joinMesh([c.mesh, ...c.live.map((l) => l.mesh)]) : c.mesh);
  /** Körper am Boden, die das Spiel für die Vorlage kennt */ const usualFloor = (d: ObjectDoc): number[][] | null => { if (!d.of?.startsWith('prop:')) return null; const cut = d.of.lastIndexOf('/'), l = (COLLIDERS as Record<string, number[][][] | undefined>)[d.of.slice(5, cut)]; return l ? l[Number(d.of.slice(cut + 1)) % l.length] ?? null : null; };
  const autoFloor = (d: ObjectDoc) => { const t = themeFor(d.region); return footing(whole(compile(d, sources.get, t, t))); };
  const facts = (d: ObjectDoc, key: string | null): Facts => { const list = d.order.filter((k) => visible(d, k) && (!key || lineage(d, k).includes(key))), own = list.flatMap((k) => { const m = meshOf(d, k); return m ? [m.own] : []; }), b = bench.box(key ? [key] : undefined), s = b.min[0] > b.max[0] ? [0, 0, 0] : b.max.map((x, i) => x - b.min[i]!); return { tris: own.reduce((n, m) => n + faces(m), 0), points: own.reduce((n, m) => n + points(m), 0), size: s.map((x) => Math.round(x * 1000) / 1000) as V3, all: d.order.reduce((n, k) => { if (!visible(d, k)) return n; const m = meshOf(d, k); return n + (m ? faces(m.own) : 0); }, 0) }; };
  /** Punkt der Weltfläche unter einem neuen Teil: neben dem Gegenstand, auf dem Boden */
  const beside = (size: number): V3 => { const b = bench.box(); return b.min[0] > b.max[0] ? [0, 0, 0] : [r4(b.max[0] + size * 0.6), 0, 0]; };
  const formSize = () => { const s = Math.max(0.12, bench.size * 0.3); return Math.round(s * 20) / 20 || 0.1; };
  const make = {
    form(form: string, empty: boolean): [string, PartDoc] { const from = `form:${form}`, m = sources.get(from, themeFor('woods'))!, s = empty ? 1 : formSize(); return [id(), { kind: 'mesh', name: FORMS[form as keyof typeof FORMS] ?? 'Körper', at: empty ? [0, 0, 0] : beside(s), rot: [0, 0, 0], size: [s, s, s], pin: [0, 0, 0], src: { from, n: faces(m) } }]; },
    air(kind: 'light' | 'fire' | 'smoke' | 'sparks' | 'sound', p: Record<string, number | string> = {}): [string, PartDoc] { const b = bench.box(undefined, true), top = b.min[0] > b.max[0] ? 0.5 : b.max[1], c: V3 = b.min[0] > b.max[0] ? [0, 0, 0] : middle(b), at: V3 = [r4(c[0]), r4(kind === 'light' ? top + 0.2 : kind === 'sound' ? c[1] : kind === 'smoke' ? top : b.min[0] > b.max[0] ? 0 : Math.max(c[1], top - 0.12 * bench.size)), r4(c[2])], own = Object.fromEntries(PARAMS[kind].map((q) => [q.key, q.of])); if (kind === 'fire' || kind === 'sparks') own.size = Math.max(0.05, Math.min(kind === 'fire' ? 0.6 : 0.12, Number(own.size) * Math.max(0.3, Math.min(1.5, bench.size)))); return [id(), { kind, name: { light: 'Licht', fire: 'Flamme', smoke: 'Rauch', sparks: 'Funken', sound: 'Klang' }[kind], ...layAt(at), p: { ...own, ...p } }]; },
    text(text: string, font: string): [string, PartDoc] { const ink = lettersOf(kit.window.document, text, font); if (!ink.length) throw new Error('Aus diesem Text ergibt sich keine Form.'); const m = sources.get('text', themeFor('woods'), ink)!, s = formSize() * 0.6; return [id(), { kind: 'mesh', name: `Schrift „${text.slice(0, 24)}“`, at: beside(s * 2), rot: [0, 0, 0], size: [s, s, s], pin: [0, 0, 0], src: { from: 'text', n: faces(m), ink } }]; },
    /** Alles von einem anderen Gegenstand, als Gruppe */
    async other(from: string, name: string, region: string): Promise<[string, PartDoc][]> { const m = await load(from, region), b = boxOf(m), n = faces(m), g = id(), kids = partsOf(from, pieces(m), b, n), size = Math.max(...b.max.map((x, k) => x - b.min[k]!)), at = beside(size); if (kids.length === 1) { const [k, p] = kids[0]!; return [[k, { ...p, name, at: [r4(p.pin[0] + at[0] - middle(b)[0]), p.at[1], p.at[2]] }]]; } return [[g, { kind: 'group', name, at: [r4(at[0]), 0, 0], rot: [0, 0, 0], size: [1, 1, 1], pin: [r4(middle(b)[0]), 0, 0] }], ...kids.map(([k, p]): [string, PartDoc] => [k, { ...p, up: g }])]; },
  };
  /** Figur auf der Bühne: Aussehen, Größe, angelegte Stücke. Ihr Bewegen bleibt im Animation Editor. */
  let worn: RiggedFigure | null = null; const figure = async (fid: string, o: { gear: Partial<Record<GearSlot, string>>; tier: number; tint: string; scale: number }): Promise<{ height: number }> => {
    const nr = ++making; if (/^(npc_)?cat_/.test(fid)) throw new Error('Diese Figur ist gesperrt.'); fetchFigures([fid]); for (const end = performance.now() + 20_000; !figureReady(fid) && !packFailed(fid) && performance.now() < end; ) await new Promise((r) => setTimeout(r, 40)); const hero = ['guardian', 'shade', 'arcanist', 'soulcaller'].includes(fid) || fid.startsWith('c_'), a = heroActor(fid), weapon = WEAPON[fid] ?? 'staff'; a.look = hero ? { weapon, armorTier: o.tier as 2, weaponTier: o.tier as 2, tint: o.tint, gear: o.gear } as never : null; if (!hero) { a.kind = 'enemy'; a.team = 'foes'; }
    const files = filesOfFigure(fid, a.look ?? { weapon: 'none', armorTier: 1, weaponTier: 1, tint: '#5a3fa0' } as never); for (const end = performance.now() + 15_000; !files.every((f) => (importedFile(f), importedSettled(f))) && performance.now() < end; ) await new Promise((r) => setTimeout(r, 40)); if (nr !== making) return { height: 0 };
    const q = { ...qualityFor('high'), outline: 'hull' as const }, f = fid.startsWith('npc_') ? createNpcFigure(fid.slice(4), q, 1) : createFigure(a, q), rig = f as unknown as RiggedFigure, group = new kit.THREE.Group(), height = rig.model.height * (rig.model.size ?? 1) * o.scale; group.add(f.root); bench.showFigure({ root: group, step(dt) { a.anim.t += dt; f.update(a, dt, null); f.root.position.set(0, 0, 0); group.scale.setScalar(o.scale); }, dispose() { f.dispose(); if (worn === rig) worn = null; } }, height); worn = rig; return { height };
  };
  /** Zum Ansehen neben dem Helden, ohne etwas zu speichern: ein Netz mit dem Material der laufenden Welt */
  let trial: T.Object3D | null = null; const untry = () => { trial?.removeFromParent(); trial = null; };
  const tryOut = async (d: ObjectDoc) => {
    untry(); const w = kit.world, r = kit.render as unknown as { u: WorldUniforms; lights: { skip: { value: number } }; env: { theme: Theme; field: Field } | null; scene: T.Scene }, me = w?.state.actors.find((a) => a.id === kit.session!.localId); if (!w || !r.env || !me) throw new Error('Dafür muss eine Szene laufen.'); const theme = r.env.theme; await Promise.all(Object.values(d.parts).flatMap((q) => (q.src ? [sources.load(q.src.from, theme)] : [])));
    const c = compile(d, sources.get, theme, themeFor(d.region)), { THREE } = kit, g = new THREE.Group(), b = boxOf(whole(c)), wide = Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]) / 2, x = me.x + wide + 1.1, z = me.z; for (const l of [{ mesh: c.mesh, live: null as Live | null }, ...c.live.map((q) => ({ mesh: q.mesh, live: q as Live | null }))]) { const o = new THREE.Mesh(l.live ? liveGeometry(l.live) : toGeometry(l.mesh), l.live?.picture ? pictureMaterial(r.u, r.lights.skip, pictureOf(l.live.picture.ref, l.live.picture.tile > 0 || l.live.picture.side === 'all')) : worldMaterial(r.u, r.lights.skip, { firm: true, dim: true, side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; o.renderOrder = -5; g.add(o); }
    const mid = middle(b); g.position.set(x - mid[0], r.env.field.heightAt(x, z) - Math.min(0, b.min[1]), z - mid[2]); r.scene.add(g); trial = g; return { x, z, size: Math.max(wide * 2, b.max[1]) };
  };
  kit.on('world', untry);
  return {
    /** Auch die Modelle benutzbarer Dinge holen; das Spiel lädt sie sonst erst mit der ersten Szene */ whole: () => theWorld.whole().then(() => {}), tryOut, untry, bench, begin, split, finish, facts, make, figure, /** Figur, die gerade auf der Bühne steht (modules/parts) */ rig: () => worn, usualFloor, autoFloor, load: (from: string, region: string) => load(from, region).then(() => {}), newId: id,
    /** Kennung und Spielarten einer Requisite */ variants: (kind: string) => findDef(kind)?.n ?? 1, /** Gehört es zu einem benutzbaren Ding? Das zeichnet das Spiel selbst, ohne eigene Bewegung, Licht oder Körper. */ usable: (kind: string) => kind in ExtraDefs, known: (kind: string) => { try { return !!findDef(kind) || isOwnKind(kind); } catch { return true; } }, sides: sidesOf,
    items: () => ITEM_BASES.filter((b) => b.look).map((b) => ({ id: b.id, name: b.name, slot: b.slot as string, kind: b.kind as string })), regions: () => [{ id: 'hub', name: 'Zuflucht' }, ...kit.catalog.regions] as { id: RegionId; name: string }[],
    /** Welt hinter der Bühne ruhen lassen */ hold: (on: boolean) => objectsView.now?.hold(on), settled: () => objectsView.now?.settled() ?? Promise.resolve(), get live() { return objectsView.now?.live ?? 0; },
    /** Farbe, die ein Teil jetzt im Mittel hat */ meanColour: (d: ObjectDoc, key: string): string => { const m = meshOf(d, key)?.own; if (!m) return '#8a7a66'; const c = [0, 0, 0], n = points(m); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k]! += m.col[i * 4 + k]! ** 2 / n; return `#${new kit.THREE.Color(...(c as V3)).getHexString()}`; },
    /** gebautes Netz des ganzen Gegenstands, für Prüfungen */ compiled: (d: ObjectDoc) => { const t = themeFor(d.region), c = compile(d, sources.get, t, t); return { tris: faces(whole(c)), live: c.live.length, box: boxOf(whole(c)), missing: c.missing }; },
  };
}
export default create;

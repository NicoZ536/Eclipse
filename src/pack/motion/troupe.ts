/**
 * Was ein Film über seine Schauplätze hinaus zeigt: zusätzliche Figuren, Kulissenteile und Lampen, Versatz für vorhandene Darsteller, Lichtstimmung und Treiben.
 * Eine Truppe gehört zu einer Filmbühne. Sie rechnet nach dem Schauplatz und lässt ihn sonst, wie er ist.
 */
import * as THREE from 'three';
import type { FilmCast } from '../../contracts/film';
import type { FigureLook } from '../../contracts/sim';
import { THEMES, type Theme } from '../../render/environment/theme';
import { figureModelSteps } from '../../render/figures';
import type { Steps } from '../../render/figures/core/tables';
import { RiggedFigure } from '../../render/figures/figure';
import { hasFigure } from '../../render/figures/packs';
import type { Drift } from '../../render/film/bits';
import * as MOODS from '../../render/film/moods';
import type { FilmSet } from '../../render/film/sets/common';
import type { FilmStage, Mood } from '../../render/film/stage';
import { propGeometry } from '../../render/props';
import { planOf, planSteps } from '../../render/props/plans';
import { Classes, Companions } from '../../sim/registry';
import { isCat } from '../shape/clips';
import { type LightId, type Reel, type RoleDoc, forbiddenRole, levelAt, saying, weightAt } from '../shape/cutscenes';
import { valuesAt } from '../shape/keys';
import type { Motion } from './clips';
import { type Doll, Lead, leadFrom } from './lead';
import { Speech } from './speech';
import { Subject } from './subject';

const DEG = Math.PI / 180, LOOK: FigureLook = { weapon: 'none', armorTier: 1, weaponTier: 1, tint: '#5a3fa0' };
/** Arten des Treibens */
export const DRIFTS: Record<string, { label: string; d: Drift }> = {
  snow: { label: 'Schnee', d: { vel: [0.35, -0.9, 0.2], size: 0.02, color: '#f4f8ff', box: 8, sway: 0.25, light: 0, k: 0.95, long: 1, n: 0.8 } }, ash: { label: 'Asche', d: { vel: [0.3, -0.35, 0.1], size: 0.018, color: '#8f8494', box: 7, sway: 0.35, light: 0, k: 0.8, long: 1.1, n: 0.6 } },
  sparks: { label: 'Funken', d: { vel: [0.2, 1.1, 0.1], size: 0.012, color: '#ffab4a', box: 6, sway: 0.4, light: 1, k: 1, long: 1.8, n: 0.5 } }, pollen: { label: 'Pollen', d: { vel: [0.12, 0.05, 0.06], size: 0.012, color: '#ffe9a8', box: 5, sway: 0.5, light: 1, k: 0.7, long: 1, n: 0.4 } },
  rain: { label: 'Regen', d: { vel: [0.6, -9, 0.2], size: 0.008, color: '#b8c8e8', box: 8, sway: 0, light: 0, k: 0.55, long: 22, n: 1 } }, leaves: { label: 'Blätter', d: { vel: [0.9, -0.5, 0.3], size: 0.035, color: '#b9703a', box: 8, sway: 0.7, light: 0, k: 0.95, long: 1.5, n: 0.25 } }, motes: { label: 'Seelenlicht', d: { vel: [0.02, 0.35, 0.02], size: 0.014, color: '#8fe0ff', box: 6, sway: 0.45, light: 1, k: 0.9, long: 1.2, n: 0.4 } },
};
/** Stimmungen des Films und ihre Namen */
const MOOD_NAMES: Record<string, string> = { DAWN: 'Goldener Morgen', DUSK: 'Abend', WINTER: 'Winter', WINTER_SUN: 'Wintersonne', FORGE: 'Schmiede', HEAVEN: 'Über den Wolken', TOWER: 'Turm im Glutlicht', BREAK: 'Sonnenbruch', BLACK: 'Schwärze', NEEDLES: 'Nadelwald', FIELD: 'Nachtfeld', GLADE: 'Lichtung', GATE: 'Tor bei Nacht', DEEP: 'Unter Wasser', THRONE: 'Thronsaal', DARK: 'Dunkel', ROAD: 'Straße bei Nacht', COURT: 'Hof bei Nacht', MORNING: 'Morgen im Hof', FROST_NIGHT: 'Frostnacht', FROST_DAY: 'Frosttag', SANDS_NIGHT: 'Wüstennacht', SANDS_DAWN: 'Wüstenmorgen', CELLAR_NIGHT: 'Keller bei Nacht', CELLAR_DAY: 'Keller bei Tag' };
/** Farben eines Himmels für die Vorschau: oben, Mitte, Horizont, Hauptlicht */ export type SkyColours = readonly [string, string, string, string];
export const moods = (): { id: string; name: string; colours: SkyColours }[] => Object.keys(MOODS).filter((k) => typeof (MOODS as Record<string, unknown>)[k] === 'object' && 'sky' in (MOODS as unknown as Record<string, object>)[k]!).map((k) => { const m = (MOODS as unknown as Record<string, Mood>)[k]!; return { id: k, name: MOOD_NAMES[k] ?? k, colours: [m.sky.zen, m.sky.mid, m.sky.hor, m.keyC] as const }; });
export const moodOf = (id: string): Mood | null => (Object.hasOwn(MOODS, id) ? (MOODS as unknown as Record<string, Mood>)[id]! : null);

const ca = new THREE.Color(), cb = new THREE.Color();
/** Mischt zwei Stimmungen Wert für Wert */
export function blend(a: Mood, b: Mood, k: number): Mood {
  if (k <= 0) return a; if (k >= 1) return b; const mix = (x: unknown, y: unknown): unknown => (typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : typeof x === 'string' && typeof y === 'string' ? `#${ca.set(x).lerp(cb.set(y), k).getHexString()}` : Array.isArray(x) && Array.isArray(y) ? x.map((v, i) => mix(v, y[i])) : x && y && typeof x === 'object' && typeof y === 'object' ? Object.fromEntries(Object.keys(x).map((q) => [q, mix((x as Record<string, unknown>)[q], (y as Record<string, unknown>)[q])])) : k < 0.5 ? x : y);
  const { drift: da, ...ra } = a, { drift: db, ...rb } = b; return { ...(mix(ra, rb) as Omit<Mood, 'drift'>), drift: k < 0.5 ? da ?? null : db ?? null };
}

interface Part { o: THREE.Object3D; fig: RiggedFigure | null; key: string; name: string; /** was die Figur in Händen hält; die Bühne stellt es für sich hin */ held: THREE.Object3D[]; doll?: Doll }
/** Figuren eines Schauplatzes stehen in seiner Besetzung, alles Übrige hängt an seiner Gruppe. */
export function partsOf(s: FilmSet): { figures: Part[]; things: Part[] } {
  const cast = (s as unknown as { cast?: { root: THREE.Object3D; fig: RiggedFigure; held?: { o: THREE.Object3D }[] }[] }).cast ?? [], figures = cast.map((p): Part => ({ o: p.root, fig: p.fig, key: p.fig.model.key.split('|')[0]!, name: '', held: (p.held ?? []).map((h) => h.o), doll: p as unknown as Doll })), roots = new Set(figures.map((f) => f.o)); return { figures, things: s.group.children.filter((o) => !roots.has(o) && !(o as THREE.Light).isLight).map((o): Part => ({ o, fig: null, key: '', name: o.name, held: [] })) };
}
interface Live { doc: RoleDoc; sig: string; root: THREE.Object3D; fig: RiggedFigure | null; act: Subject | null; lamp: THREE.PointLight | null; doing: number; seen: boolean; at: number; cat: boolean; free(): void }
interface Shift { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; visible: boolean; fig: RiggedFigure | null }
const e = new THREE.Euler(), q = new THREE.Quaternion(), tint = new THREE.Color();

export class Troupe {
  private live = new Map<string, Live>(); private lent: Shift[] = []; private asked: [Mood, Mood, number] | null = null; private told = false; private plain: FilmStage['mood']; private outs = new Map<string, { base: number; out: number }>(); private t = NaN; /** Rollen, die sich nicht bauen ließen, mit dem Grund */ readonly failed = new Map<string, string>(); private speech = new Speech(); gone = false; /** geführte Darsteller des Schauplatzes, je Schauplatz und Nummer */ private leads = new Map<string, Lead>(); /** Probe im Editor: Diese Figur (Rolle oder Verweis) zeigt eine Bewegung, während der Film steht. `dt` = seit dem letzten Bild, `fresh` = von vorn */ trial: { who: string; move: string; take: number; dt: number; fresh: boolean } | null = null;
  constructor(readonly st: FilmStage, private cast: FilmCast, private motion: Motion) {
    this.plain = st.mood.bind(st); st.mood = (a, b = a, k = 0) => { this.asked = [a, b, k]; this.told = true; this.plain(a, b, k); }; st.own(this);
  }
  /** Baut, was die Rollen brauchen, und räumt weg, was keine mehr braucht. */
  *build(roles: readonly RoleDoc[]): Steps {
    for (const [id, l] of this.live) { const r = roles.find((x) => x.id === id); if (!r || sigOf(r) !== l.sig) this.drop(id); }
    for (const r of roles) { if (r.kind === 'part' || this.live.has(r.id) || this.gone) continue; try { const l = yield* this.raise(r); if (this.gone) { l.free(); return; } this.live.set(r.id, l); this.failed.delete(r.id); this.t = NaN; } catch (x) { this.failed.set(r.id, x instanceof Error ? x.message : String(x)); console.warn('Film: Darsteller', r.name, x); } yield; }
  }
  /** Fehlt noch etwas? */ lacks(roles: readonly RoleDoc[]) { return roles.some((r) => r.kind !== 'part' && this.live.get(r.id)?.sig !== sigOf(r) && !this.failed.has(r.id)) || [...this.live.keys()].some((id) => !roles.some((r) => r.id === id)); }
  private *raise(r: RoleDoc): Steps<Live> {
    const { st } = this, base = { doc: r, sig: sigOf(r), doing: -2, seen: false, at: NaN, cat: false };
    if (r.kind === 'lamp') { const lamp = new THREE.PointLight('#ffb35c', 0, r.reach ?? 9, 1.7); st.scene.add(lamp); return { ...base, root: lamp, fig: null, act: null, lamp, free: () => { st.scene.remove(lamp); lamp.dispose(); } }; }
    if (r.kind === 'prop') { const part = planOf(r.ref); if (part) yield* planSteps([part]); const m = new THREE.Mesh(propGeometry(r.ref, r.variant ?? 0, themeOf(r.theme)), st.mat); m.castShadow = m.receiveShadow = true; m.visible = false; st.scene.add(m); return { ...base, root: m, fig: null, act: null, lamp: null, free: () => { st.scene.remove(m); } }; }
    const c = this.cast, who = r.ref === 'hero' ? { id: c.hero.classId as string, look: c.hero.look } : r.ref === 'mate' ? (c.mate ? { id: c.mate.defId, look: c.mate.look } : null) : { id: r.ref, look: lookOf(r.ref) }; if (!who) throw new Error('In dieser Gruppe geht niemand mit.'); if (!hasFigure(who.id)) throw new Error(`Die Figur „${who.id}“ gibt es nicht.`);
    const fig = new RiggedFigure(this.speech.model(r.id, yield* figureModelSteps(who.id, who.look, 1)), st.d.q, who.look?.tint ?? ''), act = new Subject(fig, {}, this.motion); fig.root.matrixAutoUpdate = true; fig.root.rotation.order = 'YXZ'; /* sonst läse sie ihre Richtung jenseits von 90° falsch und ginge seitwärts */ fig.root.visible = false; st.scene.add(fig.root); return { ...base, root: fig.root, fig, act, lamp: null, cat: isCat(who.id), free: () => { act.dispose(); st.scene.remove(fig.root); fig.dispose(); } };
  }
  private drop(id: string) { const l = this.live.get(id); if (!l) return; l.free(); this.live.delete(id); }
  /** Darsteller einer Rolle, solange er im Bild ist */ rootOf(id: string): THREE.Object3D | null { const l = this.live.get(id); return l?.seen ? l.root : null; }
  figureOf(id: string): RiggedFigure | null { return this.live.get(id)?.fig ?? null; }

  /** Vor dem Schauplatz: alles Verschobene steht wieder dort, wo er es kennt. */
  before() { this.told = false; for (const s of this.lent.splice(0).reverse()) { s.o.position.copy(s.p); s.o.quaternion.copy(s.q); s.o.scale.copy(s.s); s.o.visible = s.visible; if (s.fig) this.motion.forced.delete(s.fig); } }
  /** Unmittelbar vor dem Schauplatz `key`: Wen führt der Film zur Zeit `t` selbst? */
  guide(r: Reel, key: string, set: FilmSet, t: number) {
    const want = new Map<string, number>(), nr = (ref: string) => (ref.slice(0, ref.lastIndexOf('|')) === key && ref[ref.lastIndexOf('|') + 1] === 'p' ? Number(ref.slice(ref.lastIndexOf('|') + 2)) : -1); for (const d of r.roles) if (d.kind === 'part' && !d.mute && t >= d.at && t < d.to && t >= leadFrom(d) && nr(d.ref) >= 0) want.set(d.ref, nr(d.ref)); if (this.trial && nr(this.trial.who) >= 0) want.set(this.trial.who, nr(this.trial.who));
    for (const [ref, l] of this.leads) if (!want.has(ref)) { l.free(); this.leads.delete(ref); } if (!want.size) return; const { figures } = partsOf(set); for (const [ref, i] of want) { const doll = figures[i]?.doll; if (!doll) continue; const l = this.leads.get(ref); if (l) l.hold(); else this.leads.set(ref, new Lead(doll, this.motion)); }
  }
  /** Nach dem Schauplatz `key`. `t` = Filmzeit, `live` = immer laufende Zeit, `bare` = leere Kulisse ohne diese Teile */
  after(r: Reel, key: string, set: FilmSet, t: number, dt: number, live: number, bare?: readonly number[]) {
    if (bare) this.clear(set, bare); for (const c of r.captions) if (c.role) this.speech.say(c.role, saying(r, c.role, t));
    const jump = !(t >= this.t - 1e-6 && t - this.t < 0.4), step = jump ? 0 : t - this.t; this.t = t; void dt; this.light(r, t); let halo = 0; const { st } = this;
    for (const l of this.live.values()) { const d = r.roles.find((x) => x.id === l.doc.id); if (d) l.doc = d; const on = !!d && !d.mute && t >= d.at && t < d.to && !(l.cat && forbiddenRole(d, true)); if (!on) { l.root.visible = false; l.seen = false; continue; } const was = l.seen; l.seen = true; this.stand(l, t); if (l.act) this.play(l, t, jump || !was ? null : step); if (l.lamp) { const [cr, cg, cb2] = value(d, 'color', t, [1, 0.7, 0.36, 1]), k = value(d, 'opacity', t, [1])[0]!, size = value(d, 'scale', t, [1])[0]!; l.lamp.color.setRGB(cr!, cg!, cb2!, THREE.SRGBColorSpace); l.lamp.intensity = 14 * k; l.lamp.distance = d.reach ?? 9; if (halo < 12) st.lights.set(25 - halo++, l.root.position.x, l.root.position.y, l.root.position.z, 0.45 * size, `#${tint.copy(l.lamp.color).getHexString()}`, Math.min(1.4, k)); } }
    const extra: RoleDoc[] = this.trial && this.leads.has(this.trial.who) && !r.roles.some((d) => d.ref === this.trial!.who && t >= d.at && t < d.to) ? [{ id: '', kind: 'part', ref: this.trial.who, name: '', at: 0, to: Infinity, tracks: [], acts: [] }] : []; let parts: ReturnType<typeof partsOf> | null = null; for (const d of [...r.roles, ...extra]) {
      if (d.kind !== 'part' || d.mute || t < d.at || t >= d.to) continue; const cutAt = d.ref.lastIndexOf('|'), of = d.ref.slice(0, cutAt), nr = Number(d.ref.slice(cutAt + 2)); if (of !== key) continue; parts ??= partsOf(set); const p = (d.ref[cutAt + 1] === 'p' ? parts.figures : parts.things)[nr]; if (!p || (isCat(p.key) && forbiddenRole(d, true))) continue; const { o } = p, lend = this.lend; lend(o, p.fig); o.updateMatrix(); const back = o.matrix.clone().invert();
      const pos = value(d, 'pos', t, [0, 0, 0]), rot = value(d, 'rot', t, [0, 0, 0]), size = value(d, 'scale', t, [1])[0]!; o.position.x += pos[0]!; o.position.y += pos[1]!; o.position.z += pos[2]!; o.quaternion.multiply(q.setFromEuler(e.set(rot[0]! * DEG, rot[1]! * DEG, rot[2]! * DEG, 'YXZ'))); o.scale.multiplyScalar(Math.max(0.001, size)); if (value(d, 'visible', t, [1])[0]! < 0.5) o.visible = false; o.updateMatrix(); const lead = this.leads.get(d.ref); if (lead && p.fig) { for (const h of p.held) lend(h, null); lead.size(Math.max(0.001, size)); this.play({ doc: d, fig: p.fig, act: lead.act, cat: isCat(p.key), get doing() { return lead.doing; }, set doing(x) { lead.doing = x; } }, t, jump || lead.doing === -2 ? null : step); lead.carry(); if (!o.visible) for (const h of p.held) h.visible = false; continue; } if (p.held.length) { const by = back.premultiply(o.matrix); for (const h of p.held) { if (h.parent !== o.parent) continue; lend(h, null); h.updateMatrix(); h.matrix.premultiply(by).decompose(h.position, h.quaternion, h.scale); if (!o.visible) h.visible = false; } } if (p.fig) this.force(p.fig, d, t, isCat(p.key));
    }
    /* Auch wer schon zum Schauplatz gehört, bewegt beim Sprechen den Mund */ for (const c of r.captions) if (c.role?.startsWith(`${key}|p`)) { const fig = (parts ??= partsOf(set)).figures[Number(c.role.slice(key.length + 2))]?.fig; if (fig) this.speech.teach(c.role, fig); }
  }
  private lend = (x: THREE.Object3D, fig: RiggedFigure | null) => { this.lent.push({ o: x, p: x.position.clone(), q: x.quaternion.clone(), s: x.scale.clone(), visible: x.visible, fig }); };
  /** Leere Kulisse: Ihre Darsteller samt dem, was sie tragen, treten ab. Die Kater nicht. */
  private clear(set: FilmSet, without: readonly number[]) { const l = partsOf(set), off = (o: THREE.Object3D | undefined) => { if (!o) return; this.lend(o, null); o.visible = false; }; for (const p of l.figures) if (!isCat(p.key)) { off(p.o); p.held.forEach(off); } for (const n of without) off(l.things[n]?.o); }
  private stand(l: Live, t: number) {
    const { doc: d, root: o } = l, p = value(d, 'pos', t, [0, 0, 0]), r = value(d, 'rot', t, [0, 0, 0]), s = value(d, 'scale', t, [1])[0]!; o.position.set(p[0]!, p[1]!, p[2]!); o.quaternion.setFromEuler(e.set(r[0]! * DEG, r[1]! * DEG, r[2]! * DEG, 'YXZ')); if (!l.lamp) o.scale.setScalar(Math.max(0.001, s)); /* Die Figur setzt ihren Maßstab beim Bewegen selbst */ if (l.act) l.act.actor.scale = Math.max(0.001, s); o.visible = value(d, 'visible', t, [1])[0]! >= 0.5;
  }
  /** `step` null = frisch hinstellen, sonst so viel weiter */
  private play(l: Pick<Live, 'doc' | 'fig' | 'act' | 'cat' | 'doing'>, t: number, step: number | null) {
    const { trial } = this; if (trial && trial.who === (l.doc.kind === 'part' ? l.doc.ref : l.doc.id)) { const act = l.act!; this.motion.forced.delete(l.fig!); if (trial.fresh || step === null) { trial.fresh = false; act.place(trial.move, trial.take, 0); } else if (trial.dt > 0) act.advance(trial.dt); trial.dt = 0; l.doing = -1; return; }
    const { doc: d } = l, act = l.act!, i = activeAct(d, t, (a) => !!a.move), a = i < 0 ? null : d.acts[i]!, move = a?.move ?? 'idle'; const known = move; this.force(l.fig!, d, t, l.cat);
    if (step === null) act.place(known, a?.take ?? 0, a ? t - a.at : Math.min(1, t - d.at)); else { if (i !== l.doing) act.go(known, a?.take ?? 0); if (step > 0) act.advance(step); else act.refresh(); } l.doing = i;
  }
  /** Eigene Clips über der Haltung; an den Rändern des Blocks blenden sie ein und aus */
  private force(fig: RiggedFigure, d: RoleDoc, t: number, cat: boolean) {
    const l = d.acts.flatMap((a) => { const c = a.clip ? this.motion.docs[a.clip] : null; if (!c || t < a.at || t >= a.at + a.dur || (cat && (c.target.kind !== 'figure' || !isCat(c.target.figure)))) return []; const own = t - a.at, u = c.clock === 'sec' ? own : (own / a.dur) * c.dur, w = Math.min(1, c.fadeIn > 0 ? own / c.fadeIn : 1, c.fadeOut > 0 ? (a.dur - own) / c.fadeOut : 1); return [{ doc: c, t: c.loop ? u % c.dur : Math.min(u, c.dur), w: Math.max(0, w) }]; }); if (l.length) this.motion.forced.set(fig, l); else this.motion.forced.delete(fig);
  }
  private light(r: Reel, t: number) {
    const { st } = this, m = r.moods.filter((x) => t >= x.at && t < x.to), last = this.asked, on = !!last && m.length > 0, dim = (Object.keys(r.light) as LightId[]).some((k) => r.light[k].length); if (!on && !dim && !this.outs.size && !r.drifts.length) return; if (last && (!this.told || on)) { let now = blend(last[0], last[1], last[2]); for (const x of m) { const to = moodOf(x.mood); if (to) now = blend(now, to, weightAt(x, t)); } if (on) this.plain(now); else this.plain(...last); }
    const f = (k: LightId) => Math.max(0, levelAt(r.light[k], t, 1)), set = (o: object, key: string, id: string, k: number) => { const x = o as Record<string, number>, had = this.outs.get(id), base = had && x[key] === had.out ? had.base : x[key]!; if (k === 1) { if (had) { x[key] = base; this.outs.delete(id); } return; } this.outs.set(id, { base, out: (x[key] = base * k) }); };
    set(st.sun, 'intensity', 'sun', f('sun')); set(st.hemi, 'intensity', 'hemi', f('amb')); set(st.lampA, 'intensity', 'lampA', f('lamps')); set(st.lampB, 'intensity', 'lampB', f('lamps')); set(st.theme, 'exposure', 'exposure', f('exposure'));
    const d = r.drifts.filter((x) => t >= x.at && t < x.to).pop(), kind = d && DRIFTS[d.kind]?.d; if (d && kind) st.flakes.set(d.k <= 0 ? null : { ...kind, vel: kind.vel.map((v) => v * d.speed) as Drift['vel'], color: d.color ?? kind.color, n: Math.min(1, kind.n * d.k), k: Math.min(1, kind.k * Math.min(1, 0.4 + d.k * 0.6)) }); else if (r.drifts.length && last && !this.told && !on) this.plain(...last);
  }
  /** Nächstes Bild stellt alle frisch hin */ rewind() { this.t = NaN; }
  dispose() { this.gone = true; for (const id of [...this.live.keys()]) this.drop(id); for (const l of this.leads.values()) l.free(); this.leads.clear(); this.lent.length = 0; }
}
const sigOf = (r: RoleDoc) => JSON.stringify([r.kind, r.ref, r.variant ?? 0, r.theme ?? '']);
const themeOf = (id: string | undefined): Theme => (id && Object.hasOwn(THEMES, id) ? THEMES[id as keyof typeof THEMES] : THEMES.woods);
function lookOf(id: string): FigureLook { const c = Classes.find(id); if (c) return { ...LOOK, weapon: c.weapons[0]!.type, armorTier: 2, weaponTier: 2, tint: c.color } as FigureLook; return Companions.find(id)?.look ?? LOOK; }
/** letzter Block, der `t` deckt */
export function activeAct(d: RoleDoc, t: number, fits: (a: RoleDoc['acts'][number]) => boolean): number { let at = -1; d.acts.forEach((a, i) => { if (fits(a) && t >= a.at && t < a.at + a.dur && (at < 0 || a.at >= d.acts[at]!.at)) at = i; }); return at; }
const buf: number[] = [];
function value(d: RoleDoc, prop: string, t: number, rest: number[]): number[] { const k = d.tracks.find((x) => x.prop === prop); return k && !k.mute && k.keys.length ? valuesAt(k.keys, t, k.keys[0]!.v.length, prop === 'pos' ? [] : buf).slice() : rest; }
